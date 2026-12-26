const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
function game(t,save){
    const engine=createBalanceEngine(save,{migrationMode:"prod"});t.after(engine.dispose);
    const p=engine.player,e=engine.session.modRules.civilization,D=p.points.constructor;
    return {engine,p,e,D};
}
function fund(g){
    const {p,D}=g;p.points=new D(48);p.organization.points=new D(10);p.organization.best=new D(10);
    p.craft.points=new D(1000);p.food.points=new D(1000000);p.water.points=new D(1000000);p.civ.fire=10;
}
function finish(g,id){
    g.p.civ.fire=10; // Fund this isolated construction; payment boundaries are covered in material-prices.
    assert.equal(g.e.startProject(id),true,id);
    for(let tick=0;g.p.civ.project&&tick<10000;tick++)g.engine.advance(1);
    assert.equal(g.p.civ.project,'',id+' completed');
}
test('housing builds three of each future-only tier for 53 capacity and nine Craft in copy costs',t=>{
    const g=game(t);fund(g);const {p,e,D}=g;
    p.craft.points=new D(0);
    for(let i=0;i<3;i++)finish(g,'shelter-home');
    assert.equal(p.shelter.points.toNumber(),14);p.points=new D(20);assert.equal(e.prestigeGain('craft'),11);
    assert.equal(e.startProject('shelter-home'),false);p.craft.points=new D(11);assert.equal(e.buyUpgrade('crafting'),true);
    assert.equal(p.shelter.points.toNumber(),14);assert.equal(e.startProject('shelter-home'),true);e.cancelProject();
    p.craft.points=new D(3);for(let i=0;i<3;i++)finish(g,'shelter-home');
    assert.equal(p.craft.points.toNumber(),0);assert.equal(p.shelter.points.toNumber(),29);
    p.points=new D(35);assert.equal(e.prestigeGain('craft'),18);
    p.craft.points=new D(20);assert.equal((p.civ.fire=20,e.buyUpgrade('clay')),true);assert.equal(p.shelter.points.toNumber(),29);
    p.craft.points=new D(6);for(let i=0;i<3;i++)finish(g,'shelter-home');
    assert.equal(p.craft.points.toNumber(),0);assert.equal(p.shelter.homes,9);assert.equal(p.shelter.points.toNumber(),47);
    assert.equal(p.civ.equipment.roofs,3);assert.equal(p.civ.equipment.bricks,3);
    p.points=new D(53);assert.equal(e.prestigeGain('craft'),27);assert.equal(e.startProject('shelter-home'),false);
    assert.equal(e.projects('shelter')[0].requirement,'All tiers complete.');g.engine.exportPlayer();
});
test('materials reveal nine resource stacks and copies use their material prices with exact three-copy caps',t=>{
    const g=game(t);fund(g);const {e,p}=g;
    for(const material of ['crafting','clay','copper']){p.civ.fire={crafting:0,clay:20,copper:30}[material];assert.equal(e.buyUpgrade(material),true);}p.civ.fire=10;
    p.civ.improvements.gravity=true;
    assert.equal(e.equipmentProjects().length,9);assert.equal(e.projects('craft').length,0);
    assert.equal(e.projects('water').length,2);assert.equal(e.projects('shelter').length,3);assert.equal(e.projects('fire').length,2);
    for(const id of ['hunting','digging','pipes','copperAxes','butchery']){
        const craft=p.craft.points.toNumber(),fire=10;
        for(let i=0;i<3;i++)finish(g,id);
        assert.equal(p.craft.points.toNumber(),craft-3*({hunting:1,digging:1,pipes:2,copperAxes:3,butchery:3}[id]),id);assert.ok(p.civ.fire<fire&&p.civ.fire>=0,id+" pays natural burnout during construction");assert.equal(e.startProject(id),false,id);
    }
    assert.equal(e.startProject('sickles'),false);
    p.civ.improvements.farming=true;
    const gather=e.actionDefinition('gather').reward;
    finish(g,'sickles');
    assert.equal(e.actionDefinition('gather').reward,gather);
    assert.equal(e.startProject('roofs'),false);assert.equal(e.startProject('bricks'),false);g.engine.exportPlayer();
});
test('water stack keeps three baskets and then adds three jars without upgrading the earlier carrying or storage',t=>{
    const g=game(t);fund(g);const {p,e}=g;e.buyUpgrade('crafting');
    assert.equal(e.startProject('jars'),false);
    for(let i=0;i<3;i++)finish(g,'water-storage');
    assert.equal(e.actionDefinition('water').reward,34);assert.equal(e.supply().storage.water,110);
    assert.equal(e.projects('water')[0].id,'water-storage');assert.equal(e.startProject('water-storage'),false);assert.equal(e.startProject('jars'),false);
    (p.civ.fire=20,e.buyUpgrade('clay'));assert.equal(e.actionDefinition('water').reward,34);assert.equal(e.supply().storage.water,110);
    const craft=p.craft.points.toNumber();for(let i=0;i<3;i++)finish(g,'jars');
    assert.equal(p.craft.points.toNumber(),craft-6);assert.equal(e.actionDefinition('water').reward,74);
    assert.equal(e.supply().storage.water,230);assert.equal(e.startProject('jars'),false);g.engine.exportPlayer();
});
test('new copper vessels retain their own fuel discount while old clay vessels keep their original effect',t=>{
    const g=game(t);fund(g);const {p,e}=g;(p.civ.fire=20,e.buyUpgrade('clay'));e.buyUpgrade('cooking');
    for(let i=0;i<3;i++)finish(g,'clayPots');e.setCooks(3);e.dispatch('gather');
    const before=e.fireStatus().consumption;(p.civ.fire=30,e.buyUpgrade('copper'));assert.equal(e.fireStatus().consumption,before);
    finish(g,'copperPots');assert.equal(p.civ.equipment.clayPots,3);assert.equal(p.civ.equipment.copperPots,1);
    if(p.civ.actions.gather.remaining)e.recall('gather');p.civ.fire=10;p.food.points=new g.D(50);assert.equal(e.dispatch('gather'),true);
    assert.ok(Math.abs(e.fireStatus().consumption-before*.75)<1e-10);
    assert.equal(e.fireStatus().quality,1+0.47*1.25);
    assert.equal(e.projects('fire')[0].id,'copperPots');g.engine.exportPlayer();
});
test('material learning during a build preserves its paid tier and required work across save and chunks',t=>{
    const g=game(t);fund(g);const {p,e}=g;
    assert.equal(e.startProject('shelter-home'),true);g.engine.advance(1);
    const work=p.civ.projectRequiredWork;e.buyUpgrade('crafting');(p.civ.fire=20,e.buyUpgrade('clay'));
    assert.equal(p.civ.projectTier,'basic');assert.equal(p.civ.projectRequiredWork,work);
    const loaded=game(t,g.engine.exportPlayer());g.engine.advance(12);for(let i=0;i<24;i++)loaded.engine.advance(.5);
    assert.equal(p.shelter.points.toNumber(),6);assert.equal(p.civ.equipment.roofs,0);
    assert.equal(g.engine.exportPlayer(),loaded.engine.exportPlayer());
});
test('prestige resets ordinary stack slots and retains material prices while retained huts keep exact tiers',t=>{
    for(const prestige of ['craft','organization']){
        const g=game(t);fund(g);const {p,e,D}=g;
        for(const material of ['crafting','clay','copper']){p.civ.fire={crafting:0,clay:20,copper:30}[material];assert.equal(e.buyUpgrade(material),true);}
        p.civ.improvements.dryStone=true;
        p.shelter.homes=9;p.civ.equipment.roofs=3;p.civ.equipment.bricks=3;p.shelter.points=new D(47);
        p.civ.equipment['water-storage']=3;p.civ.equipment.jars=3;p.points=new D(53);
        assert.equal(e.prestige(prestige),true);assert.equal(p.shelter.points.toNumber(),24);
        assert.equal(p.civ.equipment.roofs,2);assert.equal(p.civ.equipment.bricks,0);
        assert.equal(e.projects('water')[0].id,'water-storage');assert.equal(e.projects('water')[0].craftCost,1);
        assert.equal(p.civ.equipment.jars,0);const loaded=game(t,g.engine.exportPlayer());assert.equal(loaded.e.projects('water')[0].craftCost,1);
    }
});
test('Dry stone walls retains oldest hut tiers and preview matches the resulting capacity',t=>{
    const g=game(t);fund(g);const {p,e,D}=g;p.organization.best=new D(5);p.organization.points=new D(5);
    p.civ.improvements.dryStone=true;p.civ.improvements.crafting=true;p.civ.improvements.clay=true;
    p.shelter.homes=9;p.civ.equipment.roofs=3;p.civ.equipment.bricks=3;p.shelter.points=new D(47);
    assert.match(e.prestigePreview('craft').keepText,/2 built huts \(8 housing\)/);
    e.prestige('craft');assert.equal(p.shelter.homes,2);assert.equal(p.civ.equipment.roofs,0);assert.equal(p.civ.equipment.bricks,0);
    assert.equal(p.shelter.points.toNumber(),10);assert.equal(e.projects('shelter')[0].craftCost,0);g.engine.exportPlayer();
});
test('0.93 conversion preserves exact housing and over-cap historical equipment without another purchase path',t=>{
    const source=game(t);fund(source);const raw=JSON.parse(atob(source.engine.exportPlayer()));
    raw.shelter.points=String(Number(raw.shelter.points)+8);raw.version='0.93';raw.civ.trade.repeat=false;raw.civ.improvements.crafting=true;raw.shelter.homes=3;raw.shelter.points='26';raw.civ.equipment.roofs=2;
    raw.civ.equipment['water-storage']=7;raw.civ.project='water-storage';raw.civ.projectWork=2;raw.civ.projectRequiredWork=0;
    const loaded=game(t,btoa(JSON.stringify(raw)));assert.equal(loaded.p.version,'1.14');assert.equal(loaded.p.shelter.points.toNumber(),20);
    assert.equal(loaded.p.civ.equipment['water-storage'],7);assert.equal(loaded.e.canStartProject('water-storage'),false);
    assert.equal(loaded.p.civ.projectRequiredWork,12*1.35**7);loaded.engine.advance(100);assert.equal(loaded.p.civ.equipment['water-storage'],8);
    loaded.engine.exportPlayer();
});
test('current saves reject malformed hut cohorts and construction snapshots without replacing live state',t=>{
    const g=game(t);fund(g);const before=g.engine.exportPlayer();
    for(const mutate of [raw=>raw.civ.equipment.roofs=1,raw=>raw.civ.projectTier='bricks',raw=>raw.civ.projectRequiredWork=-1]){
        const raw=JSON.parse(atob(before));mutate(raw);assert.equal(g.engine.session.loadPlayer(btoa(JSON.stringify(raw))).ok,false);
        assert.equal(g.engine.exportPlayer(),before);
    }
});
test('old housing conversion rejects excess original Fire before additional converted huts could hide it',t=>{
    const g=game(t);fund(g);const before=g.engine.exportPlayer(),raw=JSON.parse(atob(before));
    raw.shelter.points=String(Number(raw.shelter.points)+8);raw.version='0.93';raw.civ.trade.repeat=false;raw.civ.improvements.crafting=true;raw.shelter.homes=3;raw.shelter.points='26';raw.civ.equipment.roofs=2;
    raw.civ.fire=17; // Three original huts allowed 16, even though conversion creates four huts.
    const original=JSON.stringify(raw);assert.equal(g.engine.session.loadPlayer(raw).ok,false);
    assert.equal(JSON.stringify(raw),original);assert.equal(g.engine.exportPlayer(),before);
});

test('knives require a full spear tier and Copper working, while owned knives survive a larger cap', t => {
    const g = game(t);
    fund(g);
    const {p, e} = g;
    p.civ.improvements.crafting = true;
    for (let i = 0; i < 3; i++) finish(g, 'hunting');
    assert.equal(e.startProject('butchery'), false);
    p.civ.improvements.copper = true;
    const hunt = e.actionDefinition('hunt');
    finish(g, 'butchery');
    p.civ.trade.unlocks.slots = true;
    p.civ.trade.runs = 1;
    p.civ.trade.active.slots = 1;
    const loaded = game(t, g.engine.exportPlayer());
    assert.equal(loaded.e.actionDefinition('hunt').reward, hunt.reward * 1.5);
    assert.equal(loaded.e.startProject('butchery'), false);
    finish(loaded, 'hunting');
    finish(loaded, 'butchery');
    assert.equal(loaded.p.civ.equipment.butchery, 2);
});
