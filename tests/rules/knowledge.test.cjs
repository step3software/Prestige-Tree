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
        assert.ok(rules.foundSchool('school'));
        for (const id of ['writing','math','science']) {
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
    close(r.fireStatus().gain,fire.gain*1.05);
    close(r.summary().tracker.buildingRate,work*1.03);
    assert.equal(r.equipScroll('23'),false);
    assert.ok(r.composeScroll('23'));
    assert.equal(r.composeScroll('03'),false);
    assert.ok(r.equipScroll('23'));
    assert.equal(r.fireStatus().gain,fire.gain);
    close(r.fireStatus().consumption,fire.consumption);
    close(r.fireStatus().foodDemand,fire.foodDemand);
    const loaded = game(t,engine.exportPlayer());
    assert.equal(loaded.writing.equipped,'23');
    assert.equal(loaded.rules.writingView('').library.length,2);
    assert.ok(loaded.rules.equipScroll(''));
    close(loaded.rules.fireStatus().consumption,fire.consumption);
});

test('attempts reject paid work, fail only on committed violations and persist across ticks and reload', t => {
    const {p,math:m,rules:r,engine} = game(t);
    p.civ.improvements.laborerCrews = true;
    p.civ.improvements.gravity = true;
    assert.ok(r.startProject('shelter-home'));
    assert.equal(r.startLemma('construction'),false);
    r.cancelProject();
    assert.ok(r.startLemma('construction'));
    assert.equal(r.setLaborers(8),false);
    assert.equal(m.active,'construction');
    assert.ok(r.setLaborers(3));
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
    p.civ.school.study=31;
    p.civ.fire=52;
    p.water.points=new D(1200);
    assert.equal(r.scienceView().length,0);
    assert.ok(r.prestigeSubject('science'));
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
    raw.shelter.points='0';
    raw.version='1.09';
    for (const id of ['math','writing','science']) raw.civ.school[id]={knowledge:40};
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
    p.civ.school.study=1;
    p.civ.fire=52;
    engine.advance(1);
    assert.ok(science.earned.combustion);
    assert.ok(r.prestigeSubject('science'));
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
    close(r.summary().tracker.buildingRate,work*1.1*1.03);
    r.cancelProject();
    assert.equal(r.startLemma('reserves'),false);
    math.knowledge=30;
    p.civ.equipment['water-storage']=2;
    assert.equal(r.startLemma('reserves'),false);
    const upkeep=r.supply().consumption.water;
    math.established.reserves=true;
    assert.ok(r.completeProof('conservation'));
    close(r.supply().consumption.water,upkeep*0.9);
    close(r.summary().tracker.buildingRate,work*1.03);
    assert.equal(math.knowledge,30);
});

test('all 36 pairs require distinct subjects and unlock at 2, 4 and 6 real purchases',t=>{
    const {rules:r,writing,engine}=game(t);
    writing.knowledge=720;
    const unlocked=()=>r.writingView().components.length;
    assert.equal(unlocked(),5);
    for(const [i,id] of ['01','02','05','06','07','17'].entries()){
        assert.equal(r.composeScroll('08'),false);
        assert.equal(r.composeScroll(id),true);
        assert.equal(unlocked(),[5,7,7,8,8,9][i]);
    }
    for(let a=0;a<9;a++) for(let b=a+1;b<9;b++){
        const id=String(a)+b;
        const draft=r.writingView(String(b)+a).draft;
        assert.equal(draft.id,id);
        assert.equal(draft.effects.length,2);
        if(!draft.owned)assert.ok(r.composeScroll(id));
        assert.equal(r.composeScroll(id),false);
        assert.ok(r.equipScroll(id));
    }
    assert.equal(writing.knowledge,0);
    assert.equal(game(t,engine.exportPlayer()).rules.writingView().library.length,36);
});

test('Charter retains spendable Organization up to three without protecting its milestones',t=>{
    const {rules:r,p,D,engine}=game(t);
    assert.ok(r.composeScroll('04'));
    assert.ok(r.equipScroll('04'));
    for(const held of [0,2,3,20]){
        p.organization.points=new D(held);
        assert.equal(r.scrollKeep().organization,Math.min(3,held));
        assert.equal(r.prestigeSubject('writing'),false);
        assert.ok(p.organization.points.eq(held));
    }
    p.civ.school.study=1;
    assert.match(r.schoolPrestigePreview('writing').keepText,/3 Organization/);
    assert.ok(r.prestigeSubject('writing'));
    assert.ok(r.equipScroll(''));
    const loaded=game(t,engine.exportPlayer());
    for(const key of ['points','best','total'])assert.ok(loaded.p.organization[key].eq(3));
    assert.equal(loaded.rules.organizationPopulationRequirement(),12);
    assert.deepEqual(loaded.rules.organizationMilestones().filter(m=>m.retained).map(m=>m.requirement),[8]);
    assert.deepEqual(loaded.rules.organizationMilestones().filter(m=>m.earned).map(m=>m.requirement),[1,2,3,8]);
    loaded.p.organization.points=new D(0);
    assert.equal(loaded.rules.fireStatus().available,false);
});

test('previous Charter flags load and expire on the next higher reset',t=>{
    const {rules:r,engine,writing}=game(t);
    assert.ok(r.composeScroll('04'));
    assert.ok(r.equipScroll('04'));
    for(const entry of r.organizationMilestones()){
        writing.kept[entry.id]=entry.requirement<=5 || entry.requirement===8;
    }
    const loaded=game(t,engine.exportPlayer());
    assert.equal(loaded.rules.organizationMilestones().filter(m=>m.retained).length,6);
    loaded.p.civ.school.study=1;
    assert.ok(loaded.rules.prestigeSubject('writing'));
    assert.deepEqual(loaded.rules.organizationMilestones().filter(m=>m.retained).map(m=>m.requirement),[8]);
    assert.ok(loaded.p.organization.points.eq(3));
});

test('Charter leaves lower prestiges alone and keeps three on expedition, festival and challenge resets',t=>{
    const {rules:r,p,D}=game(t);
    assert.ok(r.composeScroll('14'));
    assert.ok(r.equipScroll('14'));
    assert.ok(r.prestige('craft'));
    assert.ok(p.organization.points.eq(20));
    p.points=new D(80);
    assert.ok(r.prestige('organization'));
    assert.ok(p.organization.points.eq(21));
    p.food.points=new D(100);
    p.money.points=new D(1000);
    assert.ok(r.prestige('money',{food:1}));
    assert.ok(p.organization.points.eq(3));
    p.organization.points=new D(10);
    p.freeTime.points=new D(5);
    p.civ.festival.runs=1;
    p.civ.festival.levels.spring=1;
    assert.ok(r.prestige('freeTime'));
    assert.ok(p.organization.points.eq(3));
    p.organization.points=new D(10);
    assert.ok(r.startFestivalChallenge('summer'));
    assert.ok(p.organization.points.eq(3));
});

test('Festival, challenge start/retry and Money use purchased upgrade groups without staffing, fuel or queue',t=>{
    const {rules:r,p,D,engine}=game(t);
    r.composeScroll('01');
    r.equipScroll('01');
    const seed=()=>{
        p.organization.points=new D(20);
        p.civ.fire=5;
        Object.assign(p.civ.improvements,{hearth:true,chimneys:true,workQueue:true,laborerCrews:true,wattleDaub:true});
        p.civ.projectQueue=['shelter-home'];
    };
    const check=()=>{
        const c=p.civ;
        assert.ok(c.improvements.hearth&&c.improvements.chimneys&&c.improvements.laborerCrews&&c.improvements.workQueue);
        assert.ok(!c.improvements.workSongs&&!c.improvements.dancingFirelight&&!c.improvements.wattleDaub);
        assert.equal(c.fire,0);
        assert.equal(c.laborers,0);
        assert.equal(c.projectQueue.length,0);
        assert.equal(r.fireStatus().available,true);
        assert.equal(r.resourceAvailable('money'),false);
    };
    seed();
    p.money.points=new D(1000);
    assert.match(r.tierThreePreview('money',{food:1}).keepText,/Shared hearths.*Chimneys/);
    assert.ok(r.prestige('money',{food:1}));check();
    seed();p.freeTime.points=new D(5);
    p.civ.festival.runs = 1; p.civ.festival.levels.spring = 1;
    assert.ok(r.prestige('freeTime'));check();
    for(let i=0;i<2;i++){seed();assert.ok(r.startFestivalChallenge('summer'));check();}
    assert.ok(game(t,engine.exportPlayer()).p.civ.improvements.hearth);
});

function unlockMaterials(state,id){
    state.writing.knowledge=140;
    for(const pair of ['01','02','05','06','07','17',id])assert.ok(state.rules.composeScroll(pair));
    assert.ok(state.rules.equipScroll(id));
}
test('material Keeps add after supply and House allowances and rebuild only owned tiers on higher reset',t=>{
    const state=game(t),{p,engine,rules:r,writing}=state;
    unlockMaterials(state,'78');
    const c=p.civ;
    Object.assign(c.improvements,{crafting:true,clay:true,copper:true,joinery:true});
    c.trade.unlocks.retention=true;
    c.trade.runs=1;
    c.trade.active.retention=1;
    Object.assign(c.equipment,{pipes:3,copperPipes:3,copperAxes:1,bricks:3,roofs:3,roundhouse:2});
    p.shelter.homes=9;
    p.shelter.points=new state.D(67);
    const plan=r.prestigePreview('craft');
    assert.equal(plan.retainedEquipment.pipes,2);
    assert.equal(plan.retainedEquipment.copperPipes,2);
    assert.equal(plan.retainedEquipment.roundhouse,2);
    assert.equal(plan.retainedEquipment.copperAxes,1);
    assert.equal(plan.retainedEquipment.sickles,0);
    assert.equal(plan.retainedHuts,4);
    assert.equal(plan.retainedBuyables.bricks,2);
    assert.ok(r.prestige('craft'));
    assert.equal(p.shelter.points.toNumber(),plan.retainedHousing);
    assert.equal(c.equipment.bricks,2);
    p.civ.school.study=1;
    assert.ok(r.prestigeSubject('writing'));
    const loaded=game(t,engine.exportPlayer());
    const next=loaded.p.civ;
    assert.ok(next.improvements.clay&&next.improvements.copper&&!next.improvements.crafting);
    assert.equal(next.equipment.pipes,1);
    assert.equal(next.equipment.copperPipes,1);
    assert.equal(next.equipment.roundhouse,1);
    assert.equal(next.equipment.roofs,0);
    assert.equal(loaded.p.shelter.homes,1);
    assert.equal(loaded.p.shelter.points.toNumber(),18);
    assert.equal(loaded.rules.canStartProject('copperPipes'),false);
});
test('live bonuses use paid hut tier and additive writing speed, then multiply external effects',t=>{
    const state=game(t),{p,rules:r,writing}=state;
    unlockMaterials(state,'38');
    writing.knowledge=80;
    for(const id of ['03','36','34','23'])r.composeScroll(id);
    const c=p.civ;
    Object.assign(c.improvements,{crafting:true,clay:true,copper:true});
    c.equipment.longhouse=3;
    p.shelter.points=new state.D(26);
    c.fire=20;
    assert.ok(r.startProject('roundhouse'));
    const rate=()=>r.summary().tracker.buildingRate;
    const speed=rate();
    r.equipScroll('');
    close(speed,rate()*1.10);
    r.cancelProject();
    assert.ok(r.startProject('shelter-home'));
    const base=rate();
    r.equipScroll('03');
    close(rate(),base*1.08);
    r.cancelProject();
    p.shelter.homes=3;
    p.shelter.points=new state.D(38);
    assert.ok(r.startProject('shelter-home'));
    assert.equal(c.projectTier,'roofs');
    r.equipScroll('36');
    close(rate(),base*1.10);
    const growth=r.summary().tracker.growthRate;
    assert.ok(growth>0);
    r.equipScroll('34');
    close(r.summary().tracker.growthRate,growth*1.05);
});
test('Waterworks and Fieldcraft preserve their separate groups and only new expeditions receive the yield bonus',t=>{
    const {rules:r,p,engine,writing}=game(t);
    writing.knowledge=60;
    for(const id of ['01','02','25'])r.composeScroll(id);
    Object.assign(p.civ.improvements,{gravity:true,farming:true,waterReserves:true,crafting:true,wattleDaub:true});
    const flow=r.supply().passiveProduction.water;
    const reward=r.actionDefinition('gather').reward;
    const manual=r.actionDefinition('water').reward;
    r.equipScroll('25');
    close(r.supply().passiveProduction.water,flow*1.05);
    close(r.actionDefinition('water').reward,manual);
    assert.ok(r.dispatch('gather'));
    r.equipScroll('');
    close(p.civ.actions.gather.reward,reward*1.05);
    close(r.actionDefinition('gather').reward,reward);
    r.equipScroll('25');
    p.civ.school.study=1;
    assert.ok(r.prestigeSubject('writing'));
    const imp=game(t,engine.exportPlayer()).p.civ.improvements;
    assert.ok(imp.gravity&&imp.farming&&imp.waterReserves);
    assert.ok(!imp.crafting&&!imp.wattleDaub&&!imp.autonomousFood);
});
test('1.10 library maps old pair IDs without replaying a prestige or losing paid trips',t=>{
    const {p,D,rules:r,engine}=game(t);
    r.composeScroll('14');r.equipScroll('14');
    p.food.points=new D(150);
    assert.ok(r.sendCaravan());
    const raw=JSON.parse(atob(engine.exportPlayer()));
    raw.shelter.points='0';
    raw.version='1.10';
    raw.organization.points=raw.organization.best='0';
    const w=raw.civ.school.writing;
    delete w.kept;
    for(const id in w.library)if(+id[1]>4)delete w.library[id];
    for(const mode of ['dev','prod']){
        const loaded=game(t,btoa(JSON.stringify(raw)),mode);
        assert.equal(loaded.writing.equipped,'14');
        assert.equal(loaded.rules.writingView().library[0].title,'The Oath of the First Flame');
        assert.ok(!loaded.rules.resourceAvailable('money'));
        assert.ok(loaded.p.civ.trade.caravan.remaining>0);
        loaded.engine.advance(30);
        assert.ok(loaded.p.money.points.gt(0));
    }
});

test('named milestones retain only their own bought upgrades, without earlier milestones or Organization',t=>{
    for(const [pair,requirements] of [['01',[3,8]],['23',[1,5]],['25',[5,6]]]){
        const {rules:r,p,engine,writing}=game(t);
        writing.knowledge=80;
        if(pair==='25')for(const id of ['01','02'])assert.ok(r.composeScroll(id));
        assert.ok(r.composeScroll(pair));
        assert.ok(r.equipScroll(pair));
        const entries=r.organizationMilestones();
        const upgrades=entries.flatMap(entry=>entry.upgrades);
        for(const id of upgrades)p.civ.improvements[id]=true;
        const expected=entries.filter(entry=>requirements.includes(entry.requirement)).flatMap(entry=>entry.upgrades);
        p.civ.school.study=1;
        const preview=r.schoolPrestigePreview('writing').keep;
        assert.deepEqual(Object.keys(preview.upgrades).sort(),expected.sort());
        assert.ok(r.prestigeSubject('writing'));
        assert.ok(p.organization.points.eq(0));
        assert.ok(r.equipScroll(''));
        const loaded=game(t,engine.exportPlayer());
        assert.deepEqual(loaded.rules.organizationMilestones().filter(entry=>entry.earned).map(entry=>entry.requirement),requirements);
        for(const id of upgrades)assert.equal(loaded.p.civ.improvements[id],expected.includes(id),id);
    }
});
test('a milestone scroll cannot grant unearned milestones or upgrades on another reset',t=>{
    const {rules:r,p,D,engine}=game(t);
    assert.ok(r.composeScroll('01'));
    assert.ok(r.equipScroll('01'));
    p.organization.points=new D(3);
    const keep=r.scrollKeep();
    assert.deepEqual(Object.keys(keep.upgrades),[]);
    assert.equal(Object.values(keep.milestones).filter(Boolean).length,1);
    const raw=JSON.parse(atob(engine.exportPlayer()));
    raw.civ.school.writing.library['04']=true;
    raw.civ.school.writing.kept.schools=true;
    assert.equal(engine.session.saveCommands.saveCodec().decodePlayer(raw).ok,false);
});

test('Charter keeps Organization while only Waterworks keeps its milestone and purchases',t=>{
    const {rules:r,p,engine}=game(t);
    assert.ok(r.composeScroll('24'));
    assert.ok(r.equipScroll('24'));
    Object.assign(p.civ.improvements,{gravity:true,hearth:true,farming:true,wattleDaub:true});
    p.civ.school.study=1;
    const preview=r.schoolPrestigePreview('writing');
    assert.deepEqual(preview.keep.upgrades,{gravity:true});
    assert.doesNotMatch(preview.keepText,/Shared hearths|Cultivated fields|Wattle and daub/);
    assert.ok(r.prestigeSubject('writing'));
    const loaded=game(t,engine.exportPlayer());
    assert.deepEqual(loaded.rules.organizationMilestones().filter(entry=>entry.retained).map(entry=>entry.requirement),[5]);
    const imp=loaded.p.civ.improvements;
    assert.ok(imp.gravity);
    assert.ok(!imp.hearth&&!imp.farming&&!imp.wattleDaub);
    assert.ok(loaded.rules.fireStatus().available);
});
