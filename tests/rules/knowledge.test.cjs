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

test('Math separates historical discovery charges and allocations on load',t=>{
    const {engine}=game(t);
    for(const version of [1,2]) for(const mode of ['dev','prod']) {
        const raw=JSON.parse(atob(engine.exportPlayer())),math=raw.civ.school.math;
        delete math.invested;
        if(version===1) delete math.pricingVersion;
        else math.pricingVersion=2;
        math.spent={arithmetic:8,statistics:36,algebra:32,economics:40,calculus:64,geometry:0,numberTheory:0};
        const loaded=game(t,btoa(JSON.stringify(raw)),mode);
        for(const save of [loaded,game(t,loaded.engine.exportPlayer(),mode)]){
            assert.equal(save.math.invested.arithmetic,version===1?21:3);
            assert.equal(save.math.invested.statistics,version===1?3:11);
            assert.ok(save.rules.investMath('statistics','All',true));
            assert.equal(save.math.knowledge,version===1?163:196);
        }
    }
});

test('old paid disciplines refund once and keep their highest unlock',t=>{
    const raw=JSON.parse(atob(game(t).engine.exportPlayer()));
    const math=raw.civ.school.math;
    delete math.unlockedThrough;
    math.pricingVersion=3;
    math.spent={geometry:10,algebra:25,calculus:150};
    math.invested.geometry=7;
    for(const mode of ['prod','dev']){
        const loaded=game(t,btoa(JSON.stringify(raw)),mode);
        const saved=game(t,loaded.engine.exportPlayer(),mode);
        assert.equal(saved.math.knowledge,225);
        assert.equal(saved.math.invested.geometry,7);
        assert.equal(saved.math.unlockedThrough,150);
        assert.ok(saved.rules.investMath('calculus','1'));
    }
});

test('10 in Arithmetic then 15 in Geometry permanently unlocks Algebra even after withdrawal',t=>{
    const {rules:r,math,engine}=game(t);
    assert.ok(r.investMath('arithmetic','25%'));
    assert.equal(math.unlockedThrough,10);
    assert.ok(r.investMath('arithmetic','All',true));
    assert.ok(r.investMath('arithmetic','25%'));
    assert.equal(math.unlockedThrough,10);
    assert.ok(r.investMath('geometry','50%'));
    assert.equal(math.unlockedThrough,25);
    assert.equal(math.knowledge,15);
    for (const id of ['geometry','arithmetic']) assert.ok(r.investMath(id,'All',true));
    const loaded=game(t,engine.exportPlayer());
    assert.equal(loaded.math.knowledge,40);
    assert.ok(loaded.rules.investMath('algebra','1'));
    assert.equal(loaded.rules.investMath('statistics','1'),false);
});

function reachMilestones(r){
    assert.ok(r.investMath('arithmetic','All'));
    assert.ok(r.investMath('arithmetic','All',true));
}

test('Math investments cross thresholds both ways without fees',t=>{
    const {math,rules:r,engine,p,D}=game(t);
    const buy=(label,minus=false)=>r.investMath('arithmetic',label,minus);
    assert.deepEqual(Array.from(r.mathView(),x=>x.unlockAt),[0,10,25,50,75,150,250,400,600,1000]);
    assert.equal(buy('Unlock'),false);
    assert.equal(r.investMath('statistics','Unlock'),false);
    assert.equal(r.investMath('geometry','All'),false);
    assert.equal(r.investMath(['geometry'],'Unlock'),false);
    assert.equal(buy('100%'),false);
    assert.deepEqual(Array.from(r.mathView()[0].shares,x=>x.amount),[1,4,10,20,40]);
    const base=r.actionDefinition('gather').reward;
    assert.ok(buy('50%'));
    close(r.actionDefinition('gather').reward,(base+5)*1.2);
    assert.equal(r.mathView()[0].active.length,2);
    assert.ok(buy('1',true));
    close(r.actionDefinition('gather').reward,base*1.19);
    assert.ok(buy('25%',true));
    assert.equal(math.knowledge,25);
    assert.equal(r.investMath('algebra','1'),false);
    assert.ok(buy('All',true));
    assert.equal(math.knowledge,40);
    assert.equal(buy('All',true),false);
    math.knowledge=80;
    reachMilestones(r);
    assert.ok(r.investMath('statistics','50%'));
    close(r.prestigeGain('craft'),15.4);
    p.organization.points=new D(0);
    const loaded=game(t,engine.exportPlayer());
    assert.ok(loaded.rules.summary().nodes.some(n=>n.id==='math'));
    assert.equal(loaded.math.invested.statistics,40);
    assert.ok(loaded.rules.prestige('craft'));
    close(loaded.p.craft.points.toNumber(),115.4);
});

test('all ten disciplines scale, survive reload and unwind without losing discoveries',t=>{
    const {rules:r,math,p,engine}=game(t);
    math.knowledge=20000;
    const initial=r.summary(),base=r.actionDefinition('gather').reward;
    for(const row of r.mathView()){
        assert.ok(r.mathKnown(math,row.id));
        assert.ok(r.investMath(row.id,'10%'));
    }
    assert.ok(r.mathView().every(row=>!row.next));
    const s=r.summary();
    assert.ok(s.trade.cap>initial.trade.cap && s.storage.food>initial.storage.food);
    assert.ok(s.availableWorkers>initial.availableWorkers);
    assert.ok(s.trade.caravan.nextDuration<initial.trade.caravan.nextDuration);
    assert.ok(r.organizationPopulationRequirement()<80);
    assert.ok(r.classQuote(1,5).study>5);
    assert.ok(r.actionDefinition('gather').reward>base);
    const loaded=game(t,engine.exportPlayer());
    for(const row of loaded.rules.mathView()) assert.ok(loaded.rules.investMath(row.id,'All',true));
    assert.equal(loaded.math.knowledge,20000);
    assert.equal(loaded.rules.summary().trade.cap,initial.trade.cap);
    close(loaded.rules.actionDefinition('gather').reward,base);
    assert.equal(loaded.p.shelter.points.toNumber(),2);
});

test('Math remains spendable during a rebuild and survives another subject prestige',t=>{
    const {p,D,rules:r,engine}=game(t);
    p.civ.school.study=5;
    assert.ok(r.prestigeSubject('math'));
    assert.equal(r.node('math').available,false);
    assert.ok(r.investMath('arithmetic','All'));
    p.organization.points=new D(20);
    p.civ.school.study=5;
    assert.ok(r.prestigeSubject('writing'));
    const loaded=game(t,engine.exportPlayer());
    assert.equal(loaded.math.knowledge,0);
    assert.equal(loaded.math.invested.arithmetic,45);
    assert.ok(loaded.rules.summary().nodes.some(n=>n.id==='math'));
});

test('Science previews only reachable discoveries and resets counters on subject conversion', t => {
    const {p,science:s,rules:r,engine}=game(t);
    s.knowledge=0;
    p.civ.school.study=4;
    assert.equal(r.scienceView().length,0);
    p.civ.school.study=5;
    assert.equal(r.scienceView().length,3);
    assert.ok(r.scienceView().every(item=>item.preview && !item.detail));
    assert.ok(r.prestigeSubject('science'));
    assert.ok(r.scienceView().every(item=>!item.preview && !item.earned));
    s.progress.grain=100000;
    s.progress.meat=49999;
    engine.advance(1);
    assert.ok(s.earned.seeds);
    const loaded=game(t,engine.exportPlayer());
    assert.equal(loaded.science.progress.meat,49999);
    loaded.p.organization.points=new loaded.D(20);
    loaded.p.civ.school.study=1;
    assert.ok(loaded.rules.prestigeSubject('writing'));
    assert.equal(loaded.science.progress.meat,0);
    assert.ok(loaded.science.earned.seeds);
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
        invalid.civ.school.math.invested.geometry=1;
        assert.throws(()=>game(t,btoa(JSON.stringify(invalid)),mode));
    }
});

test('Geometry and Calculus multiply live work and passive rates, Algebra multiplies growth',t=>{
    const {math,rules:r,p,D}=game(t);
    math.knowledge=200;
    reachMilestones(r);
    p.civ.improvements.gravity=true;
    p.civ.trade.upgrades['crafting-guild']=true;
    p.points=new D(8);
    p.shelter.homes=2;
    p.shelter.points=new D(10);
    assert.ok(r.setFireTenders(2));
    assert.ok(r.startProject('shelter-home'));
    const before=r.summary(),fire=r.fireStatus().gain;
    assert.ok(before.tracker.growthRate>0 && before.tracker.buildingRate>0 && fire>0);
    for(const id of ['geometry','algebra','calculus']) {
        assert.ok(r.investMath(id,'1'));
    }
    const after=r.summary();
    close(after.tracker.buildingRate,before.tracker.buildingRate*1.01);
    close(after.tracker.growthRate,before.tracker.growthRate*1.005);
    close(after.passiveProduction.water,before.passiveProduction.water*1.005);
    close(after.festival.rate,before.festival.rate*1.005);
    close(r.fireStatus().gain,fire*1.005);
    assert.equal(r.node('craft').guildRate,0);
    p.craft.points=new D(9.99);
    close(r.node('craft').guildRate,0.05*1.005);
    r.advance(1);
    assert.ok(p.craft.points.eq(10));
    assert.equal(r.node('craft').guildRate,0);
});

test('Arithmetic and Economics leave paid trips intact across save and reload',t=>{
    const {rules:r,p,D,engine}=game(t);
    p.civ.school.math.knowledge=200;
    p.food.points=new D(1000);
    assert.ok(r.setMerchants(2));
    reachMilestones(r);
    assert.ok(r.investMath('economics','All'));
    assert.ok(r.sendCaravan());
    assert.ok(r.dispatch('water'));
    const reward=r.actionDefinition('water').reward;
    assert.ok(r.investMath('economics','All',true));
    assert.ok(r.investMath('arithmetic','All'));
    const loaded=game(t,engine.exportPlayer());
    close(loaded.p.civ.actions.water.reward,reward);
    close(loaded.p.civ.trade.caravan.reward,20);
    close(loaded.rules.summary().trade.caravan.nextReward,10);
    assert.ok(loaded.rules.actionDefinition('water').reward>reward);
});

test('Number Theory banks fractions only when the Organization reset succeeds',t=>{
    const {rules:r,p,D,math,engine}=game(t);
    math.knowledge=250;
    reachMilestones(r);
    math.knowledge=150;
    assert.ok(r.investMath('numberTheory','All'));
    p.organization.points=new D(0);
    p.points=new D(40);
    p.civ.trade.upgrades['civic-administration']=true;
    assert.equal(r.prestigePreview('organization').gain,12);
    assert.equal(r.prestigeGain('organization'),12);
    assert.equal(math.carry,0);
    assert.ok(r.prestige('organization'));
    assert.equal(p.organization.points.toNumber(),12);
    assert.equal(r.prestige('organization'),false);
    const loaded=game(t,engine.exportPlayer());
    assert.equal(loaded.math.carry,650);
    loaded.p.points=new loaded.D(53);
    assert.ok(loaded.rules.prestige('organization'));
    assert.equal(loaded.p.organization.points.toNumber(),16);
    assert.equal(loaded.math.carry,100);
});

test('the 36 original pairs require distinct subjects and unlock at 2, 4 and 6 real purchases',t=>{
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

test('Solar Calendar unlocks nine pairs independently of library milestones',t=>{
    const {rules:r,p,engine,writing,science}=game(t);
    assert.equal(r.composeScroll('09'),false);
    assert.equal(r.writingView('09').draft,null);
    Object.assign(p.civ.festival.levels,{spring:1,summer:1,autumn:1,winter:1});
    p.civ.festival.runs=4;
    engine.advance(1);
    assert.ok(science.earned.solar);
    assert.equal(r.writingView().components.length,6);
    assert.equal(r.writingView().total,136);
    writing.knowledge=180;
    for(let i=0;i<9;i++)assert.ok(r.composeScroll(i+'9'));
    const save=engine.exportPlayer();
    assert.equal(game(t,save).rules.writingView().library.length,9);
    const raw=JSON.parse(atob(save));
    raw.civ.school.science.earned.solar=false;
    assert.throws(()=>game(t,btoa(JSON.stringify(raw))),/Missing research|invalid|save/i);
});

test('Seasonal Rites protects only finished seasons on each subject prestige while equipped',t=>{
    for(const id of ['writing','math','science']){
        const {rules:r,p,engine,science}=game(t);
        science.earned.solar=true;
        const festival=p.civ.festival;
        Object.assign(festival.levels,{spring:1,summer:1,autumn:1,winter:1,year:1,month:2});
        festival.runs=8;
        festival.bonus=7;
        festival.challenge='week';
        assert.ok(r.composeScroll('49'));
        assert.ok(r.equipScroll('49'));
        p.civ.school.study=1;
        assert.match(r.schoolPrestigePreview(id).keepText,/Spring, Summer, Autumn, Winter/);
        assert.ok(r.prestigeSubject(id));
        const view=r.summary().festival;
        assert.equal(p.organization.points.toNumber(),3);
        assert.equal(view.hasFestival,true);
        assert.equal(view.effects.growth,1);
        assert.equal(view.effects.timeProduction,1);
        assert.equal(view.time,0);
        assert.equal(view.target,null);
        assert.deepEqual(Array.from(view.targets.filter(x=>x.level),x=>x.id),['spring','summer','autumn','winter']);
        const loaded=game(t,engine.exportPlayer());
        assert.ok(loaded.rules.equipScroll(''));
        assert.equal(loaded.p.civ.festival.levels.winter,1);
        loaded.p.organization.points=new loaded.D(20);
        loaded.p.civ.school.study=1;
        assert.ok(loaded.rules.prestigeSubject(id));
        assert.equal(loaded.p.civ.festival.levels.spring,0);
        assert.equal(loaded.rules.summary().festival.hasFestival,false);
    }
});

test('Seasonal Rites cannot finish an active or unearned season',t=>{
    const {rules:r,p,science}=game(t);
    science.earned.solar=true;
    assert.ok(r.composeScroll('09'));
    assert.ok(r.equipScroll('09'));
    const festival=p.civ.festival;
    festival.runs=1;
    festival.levels.spring=1;
    festival.challenge='summer';
    festival.started.summer=true;
    p.civ.school.study=1;
    assert.ok(r.prestigeSubject('math'));
    assert.deepEqual(Array.from(r.summary().festival.targets.filter(x=>x.level),x=>x.id),['spring']);
    assert.equal(p.civ.festival.started.summer,false);
    assert.equal(p.civ.festival.challenge,'');
});

function libraryGame(t) {
    const state=game(t);
    const {rules:r,writing}=state;
    writing.knowledge=1000;
    for(const id of ['14','02','46']) assert.ok(r.composeScroll(id),id);
    assert.equal(r.writingView().formats.length,2);
    return state;
}

test('Formats count distinct works, rebind once for the difference and keep the equipped slot',t=>{
    const {rules:r,writing,engine}=libraryGame(t);
    assert.equal(writing.knowledge,940);
    assert.ok(r.equipScroll('14'));
    for(const id of ['024','144','1246','416','1x4']) assert.equal(r.composeScroll(id,'14'),false);
    assert.equal(r.writingView().formats.length,2);
    assert.equal(r.composeScroll('0146'),false);
    assert.equal(writing.knowledge,940);
    assert.ok(r.composeScroll('146','14'));
    assert.equal(writing.knowledge,910);
    assert.equal(writing.equipped,'146');
    assert.equal(r.equipScroll('14'),false);
    assert.equal(r.composeScroll('146','46'),false);
    assert.equal(r.writingView().library.length,3);
    assert.ok(r.composeScroll('024'));
    assert.ok(r.composeScroll('026'));
    assert.equal(writing.knowledge,810);
    assert.equal(r.writingView().formats.length,3);
    assert.ok(r.composeScroll('0146','146'));
    assert.equal(writing.equipped,'0146');
    assert.equal(writing.knowledge,760);
    assert.ok(r.composeScroll('0246'));
    assert.equal(writing.knowledge,660);
    const loaded=game(t,engine.exportPlayer());
    assert.equal(loaded.writing.equipped,'0146');
    assert.equal(loaded.rules.writingView().formats.length,3);
    assert.equal(loaded.rules.equipScroll('146'),false);
    assert.equal(loaded.rules.writingView().library.length,6);
    assert.ok(loaded.rules.composeScroll('14'));
    assert.equal(loaded.rules.writingView().components.length,7);
});

test('Writing keeps full library value, unlocks formats without fees and refunds old saves once',t=>{
    const {rules:r,writing,engine}=game(t);
    writing.knowledge=270;
    for(const id of ['14','02','46']) assert.ok(r.composeScroll(id));
    assert.equal(writing.knowledge,210);
    assert.ok(r.upgradeEdition('4'));
    assert.ok(r.composeScroll('146','14'));
    assert.ok(r.upgradeEdition('4'));
    for(const id of ['024','026']) assert.ok(r.composeScroll(id));
    assert.equal(writing.knowledge,10);
    assert.equal(r.writingView().formats.length,3);
    assert.equal(r.node('writing').value,270);
    assert.equal(r.node('writing').library.works,190);
    assert.equal(r.node('writing').library.editions,70);
    writing.knowledge+=50;
    assert.ok(r.composeScroll('0146','146'));
    assert.equal(r.node('writing').value,320);
    const raw=JSON.parse(atob(engine.exportPlayer()));
    raw.civ.school.writing.format=2;
    for(const mode of ['prod','dev']){
        const loaded=game(t,btoa(JSON.stringify(raw)),mode);
        const saved=game(t,loaded.engine.exportPlayer(),mode);
        assert.equal(saved.writing.knowledge,115);
        assert.equal(saved.rules.node('writing').value,425);
        assert.equal(saved.rules.writingView().formats.length,3);
    }
});

test('Edition prices, Codex requirements and global Keeps apply to old and new works',t=>{
    const {rules:r,writing,p,engine}=libraryGame(t);
    assert.equal(r.upgradeEdition('3'),false);
    assert.ok(r.upgradeEdition('4'));
    assert.equal(r.upgradeEdition('4'),false);
    assert.ok(r.equipScroll('14'));
    assert.equal(r.scrollKeep().organization,5);
    assert.ok(r.composeScroll('146'));
    assert.ok(r.upgradeEdition('4'));
    assert.equal(r.upgradeEdition('4'),false);
    assert.equal(writing.knowledge,820);
    assert.equal(r.scrollKeep().organization,7);
    assert.ok(r.equipScroll('146'));
    for(const id of ['1','6']) {
        assert.ok(r.upgradeEdition(id));
        assert.ok(r.upgradeEdition(id));
    }
    p.civ.improvements.crafting=true;
    Object.assign(p.civ.equipment,{bellows:5,digging:3});
    p.civ.school.study=1;
    assert.ok(r.prestigeSubject('science'));
    assert.equal(p.organization.points.toNumber(),7);
    assert.equal(p.civ.equipment.bellows,5);
    assert.equal(p.civ.equipment.digging,3);
    const state=game(t,engine.exportPlayer());
    assert.equal(state.writing.editions['4'],2);
    assert.equal(state.rules.writingView().library.filter(book=>book.labels.includes('Civic Charter III')).length,3);
});

test('Seed Selection unlocks the Almanac and editions retain only paid plots, huts and pipes',t=>{
    const {rules:r,science,p,engine,D}=libraryGame(t);
    assert.equal(r.composeScroll('23a'),false);
    science.earned.seeds=true;
    assert.ok(r.composeScroll('23a'));
    assert.ok(r.equipScroll('23a'));
    for(const key of '23a') {
        assert.ok(r.upgradeEdition(key));
        assert.ok(r.upgradeEdition(key));
    }
    Object.assign(p.civ.improvements,{clay:true,farming:true,gravity:true});
    p.civ.equipment.bricks=2;
    p.civ.equipment.pipes=2;
    p.shelter.homes=6;
    p.shelter.points=new D(30);
    p.civ.field.plan=[1,0,1];
    p.civ.school.study=1;
    assert.ok(r.prestigeSubject('math'));
    assert.equal(p.civ.field.plots,2);
    assert.equal(p.shelter.homes,5);
    assert.equal(p.civ.equipment.pipes,2);
    assert.ok(p.civ.improvements.clay && p.civ.improvements.farming);
    assert.equal(game(t,engine.exportPlayer()).p.shelter.homes,5);
});

test('Seasonal Rites editions keep limited calendar progress and Guild Customs keeps staff',t=>{
    const {rules:r,science,p,engine}=libraryGame(t);
    science.earned.solar=true;
    science.earned.lunar=true;
    science.knowledge=100;
    assert.ok(r.composeScroll('049'));
    assert.ok(r.equipScroll('049'));
    for(const key of '09') {
        assert.ok(r.upgradeEdition(key));
        assert.ok(r.upgradeEdition(key));
    }
    p.civ.improvements.laborerCrews=true;
    assert.ok(r.setLaborers(2));
    p.civ.festival.runs=10;
    Object.assign(p.civ.festival.levels,{spring:1,summer:1,autumn:1,winter:1,year:1,month:5});
    p.civ.school.study=1;
    assert.ok(r.prestigeSubject('writing'));
    assert.equal(p.civ.laborers,2);
    assert.equal(p.civ.festival.levels.year,1);
    assert.equal(p.civ.festival.levels.month,2);
    assert.equal(game(t,engine.exportPlayer()).p.civ.laborers,2);
});

test('A legacy library loads without editions and purchases reject insufficient funds',t=>{
    const {rules:r,engine,writing}=game(t);
    assert.ok(r.composeScroll('01'));
    writing.knowledge=19;
    assert.equal(r.upgradeEdition('0'),false);
    const raw=JSON.parse(atob(engine.exportPlayer()));
    const w=raw.civ.school.writing;
    for(const key of ['format','books','editions','rebound']) delete w[key];
    for(const key of Object.keys(w.library)) if(key.includes('a'))delete w.library[key];
    for(const mode of ['prod','dev']) {
        const state=game(t,btoa(JSON.stringify(raw)),mode);
        assert.equal(state.rules.writingView().library.length,1);
        assert.equal(state.writing.knowledge,19);
        assert.equal(state.rules.writingView().formats.length,1);
    }
});

test('occupied bonus workers prevent Algebra withdrawals until freed',t=>{
    const {rules:r,math,p,D,engine}=game(t);
    math.knowledge=100;
    p.points=new D(2);
    reachMilestones(r);
    assert.ok(r.investMath('algebra','All'));
    assert.equal(r.summary().availableWorkers,4);
    assert.ok(r.setWaterWorkers(3));
    assert.ok(r.dispatch('water'));
    assert.equal(r.investMath('algebra','1',true),false);
    const loaded=game(t,engine.exportPlayer());
    assert.equal(loaded.rules.summary().availableWorkers,1);
    loaded.rules.advance(60);
    assert.ok(loaded.rules.investMath('algebra','All',true));
    assert.equal(loaded.math.knowledge,100);
});

test('Study bonus retains fractional credit without increasing classroom staffing',t=>{
    const {rules:r,math,p,D,engine}=game(t);
    math.knowledge=300;
    reachMilestones(r);
    assert.ok(r.investMath('numberTheory','All'));
    p.freeTime.points=new D(10000);
    assert.ok(r.buildClassroom('school'));
    assert.ok(r.startClass('school','1'));
    assert.equal(r.summary().schoolWorkers,6);
    r.advance(60);
    assert.equal(p.civ.school.study,6);
    const loaded=game(t,engine.exportPlayer());
    assert.equal(loaded.math.studyCarry,500000);
    assert.ok(loaded.rules.startClass('school','1'));
    loaded.rules.advance(60);
    assert.equal(loaded.p.civ.school.study,13);
});
