const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t, save, migrationMode='prod') {
    const engine = createBalanceEngine(save, {migrationMode});
    t.after(engine.dispose);
    const p = engine.player, D = p.points.constructor, rules = engine.session.modRules.civilization;
    if (!save) {
        p.points = new D(20);
        p.organization.points = new D(20);
        p.money.points = new D(30000);
        p.food.points = new D(100);
        p.water.points = new D(40);
        p.craft.points = new D(100);
        for (const id of ['writing','math','science']) {
            assert.ok(rules.foundSchool(id));
            p.civ.school[id].knowledge = 40;
        }
    }
    return {p, D, rules, engine, ...p.civ.school};
}
const close = (value, expected) => assert.ok(Math.abs(value-expected)<1e-8, value+' vs '+expected);

test('scrolls debit once, activate only when equipped, swap both rates and persist', t => {
    const {rules:r,writing:w,engine,p} = game(t);
    assert.ok(r.setCooks(2));
    assert.ok(r.setFireTenders(2));
    p.civ.fire = 5;
    const fire = r.fireStatus(), work = r.summary().tracker.buildingRate;
    assert.equal(r.writingView('10').draft.id,'01');
    assert.ok(r.composeScroll('01'));
    for (const id of ['01','10','11','constructor',null]) assert.equal(r.composeScroll(id),false);
    assert.equal(w.knowledge,20);
    assert.equal(r.fireStatus().gain,fire.gain);
    assert.ok(r.equipScroll('01'));
    close(r.fireStatus().gain,fire.gain*1.15);
    close(r.summary().tracker.buildingRate,work*1.1);
    assert.equal(r.equipScroll('23'),false);
    assert.ok(r.composeScroll('23'));
    assert.equal(r.composeScroll('03'),false);
    assert.ok(r.equipScroll('23'));
    assert.equal(r.fireStatus().gain,fire.gain);
    close(r.fireStatus().consumption,fire.consumption*0.85);
    close(r.fireStatus().foodDemand,fire.foodDemand*0.9);
    const loaded = game(t,engine.exportPlayer());
    assert.equal(loaded.writing.equipped,'23');
    assert.equal(loaded.rules.writingView('').library.length,2);
    assert.ok(loaded.rules.equipScroll(''));
    close(loaded.rules.fireStatus().consumption,fire.consumption);
});

test('attempts reject paid work, fail only on committed violations and persist across ticks and reload', t => {
    const {p,math:m,rules:r,engine} = game(t);
    p.civ.improvements.builderCrews = true;
    p.civ.improvements.gravity = true;
    assert.ok(r.startProject('shelter-home'));
    assert.equal(r.startLemma('construction'),false);
    r.cancelProject();
    assert.ok(r.startLemma('construction'));
    assert.equal(r.setProjectWorkers(8),false);
    assert.equal(m.active,'construction');
    assert.ok(r.setProjectWorkers(3));
    assert.equal(m.failed,'construction');
    assert.ok(r.startLemma('supply'));
    assert.equal(r.startLemma('construction'),false);
    assert.equal(r.completeProof('sufficiency'),false);
    engine.advance(5);
    close(m.progress,r.supply().passiveProduction.water*5/60);
    const loaded = game(t,engine.exportPlayer());
    close(loaded.math.progress,m.progress);
    assert.ok(loaded.rules.dispatch('water'));
    assert.equal(loaded.math.progress,0);
    assert.equal(loaded.math.failed,'supply');
    assert.equal(loaded.rules.startLemma('supply'),false);
    loaded.rules.recall('water');
    assert.ok(loaded.rules.startLemma('supply'));
    loaded.engine.advance(1800);
    assert.ok(loaded.math.established.supply);
    assert.equal(loaded.math.knowledge,40);
});

test('Science checks concurrent stocks once, keeps resources, never uses pre-reset stocks for new gates', t => {
    const {p,D,science:s,rules:r,engine} = game(t);
    s.knowledge=9;
    s.study=31;
    p.civ.fire=52;
    p.water.points=new D(1200);
    assert.equal(r.scienceView().length,0);
    assert.ok(r.prestigeSchools());
    assert.equal(r.scienceView().length,3);
    assert.equal(r.scienceView().some(item=>item.earned),false);
    p.civ.fire=51;
    engine.advance(1);
    assert.ok(s.earned.combustion);
    close(p.civ.fire,51-51*51/3600);
    close(r.fireStatus().burnout,p.civ.fire**2/60*0.9);
    p.civ.fire=0;
    p.water.points=new D(1100);
    engine.advance(1);
    assert.ok(s.earned.hydraulics);
    assert.equal(s.earned.steam,false);
    const work=r.summary().tracker.buildingRate;
    p.civ.fire=51;
    engine.advance(1);
    assert.ok(s.earned.steam);
    assert.ok(p.water.points.gte(1000));
    assert.equal(s.knowledge,40);
    close(r.summary().tracker.buildingRate,work*1.15);
    p.water.points=new D(10);
    assert.ok(game(t,engine.exportPlayer()).science.earned.steam);
});

test('old school saves default cleanly and inconsistent grants reject in both modes', t => {
    const {engine}=game(t);
    const raw=JSON.parse(atob(engine.exportPlayer()));
    raw.version='1.09';
    for (const school of Object.values(raw.civ.school)) {
        for (const key of Object.keys(school)) if (!['founded','study','knowledge','classrooms'].includes(key)) delete school[key];
    }
    for(const mode of ['dev','prod']) {
        const loaded=game(t,btoa(JSON.stringify(raw)),mode);
        assert.equal(loaded.writing.knowledge,40);
        assert.equal(loaded.writing.equipped,'');
        const invalid=JSON.parse(atob(loaded.engine.exportPlayer()));
        invalid.civ.school.writing.equipped='12';
        assert.throws(()=>game(t,btoa(JSON.stringify(invalid)),mode));
        invalid.civ.school.writing.equipped='';
        invalid.civ.school.math.proven.conservation=true;
        assert.throws(()=>game(t,btoa(JSON.stringify(invalid)),mode));
    }
});

test('queued construction counts at completion and prestige keeps rewards while ending the attempt',t=>{
    const {p,rules:r,engine,math,writing,science}=game(t);
    p.civ.improvements.workQueue=true;
    assert.ok(r.composeScroll('01'));
    assert.ok(r.equipScroll('01'));
    assert.ok(r.queueProject('shelter-home'));
    assert.ok(r.queueProject('shelter-home'));
    assert.ok(r.startLemma('construction'));
    assert.equal(math.progress,0);
    engine.advance(30);
    assert.ok(math.established.construction);
    assert.ok(r.startLemma('supply'));
    p.civ.improvements.gravity=true;
    engine.advance(1);
    assert.ok(math.progress>0);
    p.civ.festival.runs=1;
    assert.equal(r.startFestivalChallenge('year'),false);
    science.study=1;
    p.civ.fire=52;
    engine.advance(1);
    assert.ok(science.earned.combustion);
    assert.ok(r.prestigeSchools());
    assert.equal(p.civ.school.math.active,'');
    assert.equal(p.civ.school.math.progress,0);
    assert.ok(p.civ.school.math.established.construction);
    assert.ok(p.civ.school.science.earned.combustion);
    assert.equal(p.civ.school.writing.equipped,writing.equipped);
    const loaded=game(t,engine.exportPlayer());
    assert.equal(loaded.writing.equipped,'01');
    assert.ok(loaded.math.established.construction);
});

test('Math gates, conservation upkeep and housing-only speed stack with scroll effects',t=>{
    const {p,rules:r,math}=game(t);
    math.knowledge=9;
    assert.equal(r.startLemma('supply'),false);
    math.knowledge=10;
    math.established.supply=math.established.construction=true;
    assert.ok(r.startProject('shelter-home'));
    const work=r.summary().tracker.buildingRate;
    assert.ok(r.completeProof('sufficiency'));
    assert.equal(r.completeProof('sufficiency'),false);
    assert.ok(r.composeScroll('01'));
    assert.ok(r.equipScroll('01'));
    close(r.summary().tracker.buildingRate,work*1.21);
    r.cancelProject();
    assert.equal(r.startLemma('reserves'),false);
    math.knowledge=30;
    p.civ.equipment['water-storage']=2;
    assert.equal(r.startLemma('reserves'),false);
    const upkeep=r.supply().consumption.water;
    math.established.reserves=true;
    assert.ok(r.completeProof('conservation'));
    close(r.supply().consumption.water,upkeep*0.9);
    close(r.summary().tracker.buildingRate,work*1.1);
    assert.equal(math.knowledge,30);
});

test('Tradition pairs with each other component, costs one slot and preserves the six original pairs',t=>{
    const {rules:r,writing}=game(t);
    writing.knowledge=200;
    for (let a=0;a<5;a++) for(let b=a+1;b<5;b++){
        const id=String(a)+b;
        const draft=r.writingView(String(b)+a).draft;
        assert.equal(draft.id,id);
        assert.equal(draft.effects.length,2);
        assert.ok(r.composeScroll(id));
        assert.ok(r.equipScroll(id));
        assert.equal(r.keepsOrganizationMilestones(),b===4);
    }
    assert.equal(writing.knowledge,0);
    assert.equal(r.writingView().library.length,10);
});

test('Tradition preserves unlocks through every prestige, challenge entry and reload without granting currency',t=>{
    const {rules:r,p,D,engine,writing}=game(t);
    assert.ok(r.composeScroll('04'));
    assert.ok(r.composeScroll('23'));
    assert.ok(r.equipScroll('04'));
    function check(){
        assert.equal(r.organizationMilestones().length,12);
        assert.ok(r.organizationMilestones().every(item=>item.earned));
        for(const id of ['money','freeTime','fire','writing','math','science'])assert.ok(r.resourceAvailable(id),id);
        assert.ok(r.summary().rostersAvailable);
        assert.ok(r.councilAvailable());
    }
    assert.ok(r.prestige('craft'));
    check();
    p.points=new D(80);
    assert.ok(r.prestige('organization'));
    check();
    p.money.points=new D(1000);
    p.food.points=new D(100);
    assert.ok(r.prestige('money',{food:1}));
    check();
    p.freeTime.points=new D(5);
    assert.ok(r.prestige('freeTime'));
    check();
    assert.ok(r.startFestivalChallenge('spring'));
    check();
    writing.study=1;
    assert.ok(r.prestigeSchools());
    check();
    assert.ok(p.organization.points.eq(0));
    assert.ok(p.organization.best.eq(0));
    assert.equal(r.summary().councilWorkerCap,0);
    assert.equal(r.buyUpgrade('builderCrews'),false);
    assert.equal(r.organizationPopulationRequirement(),0);
    assert.ok(r.setFireTenders(1));
    const loaded=game(t,engine.exportPlayer());
    assert.ok(loaded.rules.organizationMilestones().every(item=>item.earned));
    assert.ok(r.equipScroll('23'));
    assert.equal(p.civ.fireTenders,0);
    assert.ok(r.organizationMilestones().every(item=>!item.earned));
    assert.equal(r.resourceAvailable('money'),false);
    assert.equal(p.freeTime.unlocked,false);
    assert.ok(r.equipScroll('04'));
    check();
    assert.ok(r.equipScroll(''));
    assert.equal(r.resourceAvailable('writing'),false);
});

test('a paid caravan survives removing Tradition after School prestige',t=>{
    const {rules:r,writing,engine,p,D}=game(t);
    assert.ok(r.composeScroll('14'));
    assert.ok(r.equipScroll('14'));
    writing.study=1;
    assert.ok(r.prestigeSchools());
    p.food.points=new D(150);
    assert.ok(r.sendCaravan());
    assert.ok(r.equipScroll(''));
    const loaded=game(t,engine.exportPlayer());
    assert.equal(loaded.rules.resourceAvailable('money'),false);
    loaded.engine.advance(30);
    assert.ok(loaded.p.money.points.gt(0));
    assert.equal(loaded.rules.sendCaravan(),false);
});
