const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');
const equipment = ['roofs','hunting','water-storage','digging','jars','bricks','clayPots','pipes','copperPipes','copperAxes','butchery','copperPots','sickles','foodBaskets','foodJars'];
function game(t, save) {
    const engine = createBalanceEngine(save,{migrationMode:"prod"}); t.after(engine.dispose);
    const p = engine.player, e = engine.session.modRules.civilization, D = p.points.constructor;
    return {engine,p,e,D};
}
function fund(g) {
    const {p,e,D} = g;
    p.organization.points = new D(10); p.organization.best = new D(10);
    p.craft.points = new D(10000); p.civ.fire = 10;
    p.civ.improvements.gravity = true; p.civ.improvements.farming = true;
    for (const id of ['crafting','clay','copper']) { p.civ.fire = {crafting:0, clay:20, copper:30}[id]; assert.equal(e.buyUpgrade(id),true); }
    p.civ.fire = 10;
}
function finish(g,id) {
    // Keep the Laborer supplied across consecutive projects so starvation cannot pause construction.
    const storage = g.e.supply().storage;
    g.p.food.points = new g.D(storage.food);
    g.p.water.points = new g.D(storage.water);
    g.p.civ.fire = 10;
    assert.equal(g.e.startProject(id),true,id);
    const work = g.e.summary().project.work;
    g.engine.advance(Math.ceil(work));
    assert.equal(g.p.civ.project,'',id+' completed');
}
test('material knowledge stays on Craft and resource tabs consolidate equipment into nine stacks',t=>{
    const g=game(t);fund(g);
    assert.deepEqual(g.e.materialRows().map(row=>row.id),['crafting','clay','copper','masonry']);
    assert.equal(g.e.equipmentProjects().length,9);assert.deepEqual(g.e.projects('craft'),[]);
    assert.deepEqual(g.e.projects('water').map(item=>item.id),['water-storage','pipes']);
    assert.deepEqual(g.e.projects('fire').map(item=>item.id),['clayPots','bellows']);
    assert.deepEqual(g.e.projects('shelter').map(item=>item.id),['shelter-home','longhouse','copperAxes']);
});

test('both prestiges reset every equipment cost even at milestone ten, then survive reload',t=>{
    for (const prestige of ['craft','organization']) {
        const g=game(t); fund(g);
        for (const id of equipment) g.p.civ.equipment[id]=3;
        g.p.civ.improvements.dryStone=true;g.p.shelter.homes=9;g.p.shelter.points=new g.D(47);g.p.points=new g.D(48);
        const plan=g.e.prestigePreview(prestige);
        assert.ok(equipment.filter(id=>!['roofs','bricks'].includes(id)).every(id=>plan.resetBuyables.includes(id)),prestige);
        assert.ok(equipment.every(id=>!plan.kept[id]),prestige);
        assert.equal(g.e.prestige(prestige),true);
        assert.equal(g.p.shelter.homes,5);assert.equal(g.p.shelter.points.toNumber(),24);
        assert.ok(equipment.filter(id=>!['roofs','bricks'].includes(id)).every(id=>g.p.civ.equipment[id]===0));
        const loaded=game(t,g.engine.exportPlayer());
        assert.deepEqual(loaded.e.equipmentProjects(true).map(item=>item.craftCost),[4,1,1,2,1,1,1,2,3]);
        assert.ok(['crafting','clay','copper'].every(id=>loaded.p.civ.improvements[id]));
        finish(loaded,'water-storage');assert.equal(loaded.p.civ.equipment['water-storage'],1);
    }
});
test('only expedition exceptions unlock at milestone two; huts remain at one and current Organization guards levels',t=>{
    const {p,e,D}=game(t);
    for(const id of ['food-site','food-storage','water-site','fish-tools','farm-tools']) assert.equal(e.startProject(id),false,id);
    assert.deepEqual(e.projects('water'),[]);assert.deepEqual(e.projects('food'),[]);
    p.organization.points=new D(1);assert.equal(e.startProject('shelter-home'),true);e.cancelProject();
    assert.deepEqual(e.projects('food'),[]);
    p.organization.points=new D(2);
    assert.deepEqual(e.projects('food').map(x=>x.id),['gather-tools','hunt-tools']);
    assert.equal(e.startProject('gather-tools'),true);e.cancelProject();
    p.food.routes.gather=1;assert.equal(e.startProject('gather-tools'),false);
    p.organization.points=new D(3);assert.equal(e.startProject('gather-tools'),true);e.cancelProject();
    p.organization.points=p.organization.best=new D(3);p.organization.points=new D(0);
    assert.equal(e.projects('food').length,0);assert.equal(e.startProject('hunt-tools'),false);
});
test('denied and busy purchases never charge; canceled paid jar work loses payment without raising its count',t=>{
    const g=game(t);fund(g);g.p.civ.equipment['water-storage']=3;g.p.craft.points=new g.D(0);
    const before=g.engine.exportPlayer();assert.equal(g.e.startProject('jars'),false);assert.equal(g.engine.exportPlayer(),before);
    g.p.craft.points=new g.D(2);assert.equal(g.e.startProject('jars'),true);assert.equal(g.p.craft.points.toNumber(),0);
    assert.equal(g.e.startProject('jars'),false);assert.equal(g.p.civ.equipment.jars,0);
    g.e.cancelProject();assert.equal(g.p.civ.equipment.jars,0);assert.equal(g.p.craft.points.toNumber(),0);
    g.p.craft.points=new g.D(100);g.p.civ.fire=.49;
    const noFuel=g.engine.exportPlayer();assert.equal(g.e.startProject('jars'),false);assert.equal(g.engine.exportPlayer(),noFuel);
});

test('prestige cancels paid equipment work and recalls boosted Food snapshots without stale costs',t=>{
    const g=game(t);fund(g);finish(g,'digging');finish(g,'water-storage');g.e.dispatch('gather');
    assert.equal(g.e.startProject('water-storage'),true);g.engine.advance(1);g.p.points=new g.D(12);
    const plan=g.e.prestigePreview('craft');assert.ok(plan.resetConstruction);assert.ok(plan.recalledActions.includes('gather'));
    assert.equal(g.e.prestige('craft'),true);assert.equal(g.p.civ.project,'');assert.equal(g.p.civ.actions.gather.remaining,0);
    assert.equal(g.e.equipmentProjects(true).find(x=>x.id==='water-storage').craftCost,1);
    g.engine.exportPlayer();
});
test('current saves reject malformed levels, obsolete ownership and retired projects atomically',t=>{
    const g=game(t);fund(g);const before=g.engine.exportPlayer();
    for(const mutate of [raw=>raw.civ.equipment.roofs=-1,raw=>raw.civ.equipment.jars=1.5,raw=>raw.civ.equipment.extra=1,
        raw=>raw.civ.improvements.roofs=true,raw=>raw.civ.project='water-site',raw=>raw.water.sites=1]) {
        const raw=JSON.parse(atob(before));mutate(raw);
        assert.equal(g.engine.session.loadPlayer(btoa(JSON.stringify(raw))).ok,false);
        assert.equal(g.engine.exportPlayer(),before);
    }
});
test('material and predecessor guards apply to every new purchase and imported project',t=>{
    const g=game(t);g.p.craft.points=new g.D(100);
    assert.ok(equipment.every(id=>!g.e.startProject(id)));
    g.e.buyUpgrade('clay');assert.equal(g.e.startProject('bricks'),false);assert.equal(g.e.startProject('jars'),false);
    const before=g.engine.exportPlayer(),raw=JSON.parse(atob(before));raw.civ.project='digging';
    assert.equal(g.engine.session.loadPlayer(btoa(JSON.stringify(raw))).ok,false);assert.equal(g.engine.exportPlayer(),before);
});
test('equipment effects compound, preserve dispatched snapshots and keep chunk/save parity',t=>{
    const g=game(t);fund(g);const base=g.e.actionDefinition('gather').reward;
    finish(g,'digging');assert.equal(g.e.actionDefinition('gather').reward,base*1.25);
    g.e.dispatch('gather');const snapshot=g.p.civ.actions.gather.reward;finish(g,'digging');
    assert.equal(g.e.actionDefinition('gather').reward,base*1.25**2);
    assert.equal(snapshot,base*1.25);
    g.e.dispatch('gather');g.e.startProject('shelter-home');
    const clone=game(t,g.engine.exportPlayer());g.engine.advance(5);for(let n=0;n<10;n++)clone.engine.advance(.5);
    assert.equal(g.engine.exportPlayer(),clone.engine.exportPlayer());
});
test('retired base and Fire purchases migrate once, refund known Craft and preserve Water levels, stocks and housing',t=>{
    const fixture=require('../fixtures/civ-pre-repeatables-v091.json');const g=game(t,fixture.player);
    assert.equal(g.p.version,g.engine.session.modRules.VERSION.num);assert.equal(g.p.craft.points.toNumber(),29);
    assert.equal(g.p.civ.equipment['water-storage'],2);assert.equal(g.p.civ.equipment.jars,1);
    assert.equal(g.e.supply().storage.water,130);assert.equal(g.p.shelter.points.toNumber(),8);
    assert.equal(g.p.civ.equipment.roofs,0);assert.equal(g.p.civ.equipment.bricks,1);
    assert.equal(g.p.civ.fire,12);assert.equal(g.p.civ.project,'');assert.equal(Object.hasOwn(g.p.civ,'fireBuyables'),false);
    for(const resource of ['water','food']) {assert.equal(g.p[resource].sites,0);assert.equal(g.p[resource].storage,0);}
    assert.equal(Object.hasOwn(g.p.food.routes,'fish'),false);assert.equal(g.p.food.routes.farm,0);
    const loaded=game(t,g.engine.exportPlayer());assert.equal(loaded.engine.exportPlayer(),g.engine.exportPlayer());
    assert.deepEqual(g.e.projects('fire').map(item=>item.id),['clayPots','bellows']);
    for(const id of ['fire-fuel','fire-hearths','fire-charcoal','water-site','food-storage','fish-tools'])assert.equal(g.e.startProject(id),false);
});
test('malformed historical purchases reject before refunds or replacement of live state',t=>{
    const fixture=require('../fixtures/civ-pre-repeatables-v091.json'),g=game(t),before=g.engine.exportPlayer();
    for(const mutate of [raw=>raw.civ.fireBuyables=null,raw=>raw.civ.fireBuyables.fuel=-1,raw=>raw.water.storage='2',
        raw=>raw.civ.improvements.roofs=1,raw=>raw.shelter.points='999',raw=>raw.civ.fire=1000,
        raw=>raw.civ.projectWork=-1,raw=>raw.civ.projectWork=null,raw=>raw.civ.laborers=2,
        raw=>raw.civ.projectJobs=2,raw=>{raw.civ.project='water-site';raw.civ.projectWork=-1;}]) {
        const raw=JSON.parse(atob(fixture.player));mutate(raw);const original=JSON.stringify(raw);
        assert.equal(g.engine.session.loadPlayer(raw).ok,false,mutate.toString());assert.equal(JSON.stringify(raw),original);
        assert.equal(g.engine.exportPlayer(),before);
    }
});
test('the published fishing-free 0.92 model migrates into repeatable equipment without restoring fishing',t=>{
    const fixture=require('../fixtures/civ-pre-repeatables-v092.json'),g=game(t,fixture.save);
    assert.equal(g.p.version,g.engine.session.modRules.VERSION.num);assert.equal(g.p.civ.equipment['water-storage'],2);
    assert.equal(g.e.supply().storage.water,90);assert.equal(g.p.craft.points.toNumber(),100);
    assert.equal(g.e.actionDefinition('fish'),null);assert.equal(Object.hasOwn(g.p.civ.actions,'fish'),false);
    const loaded=game(t,g.engine.exportPlayer());assert.equal(loaded.engine.exportPlayer(),g.engine.exportPlayer());
});
test('repeatable tools, housing, pipes and vessels apply real effects after construction',t=>{
    const g=game(t);fund(g);
    finish(g,'shelter-home');assert.equal(g.p.shelter.points.toNumber(),6);
    for(let i=0;i<3;i++)finish(g,'water-storage');assert.equal(g.e.supply().storage.water,110);finish(g,'jars');assert.equal(g.e.supply().storage.water,150);
    const flow=g.e.supply().passiveProduction.water;finish(g,'pipes');assert.ok(Math.abs(g.e.supply().passiveProduction.water-flow-5)<1e-8);
    for(let i=0;i<3;i++)finish(g,'digging');
    finish(g,'sickles');finish(g,'sickles');g.e.changePlots(1);g.p.civ.field.plots=1;g.p.civ.field.elapsed=40;g.e.setFarmers(1);assert.equal(g.e.summary().field.speed,1/.75**2);g.e.setFarmers(0);
    for(let i=0;i<3;i++)finish(g,'hunting');const hunt=g.e.actionDefinition('hunt');finish(g,'butchery');assert.equal(g.e.actionDefinition('hunt').workers,hunt.workers);assert.equal(g.e.actionDefinition('hunt').reward,hunt.reward*1.5);
    for(let i=0;i<3;i++)finish(g,'clayPots');finish(g,'copperPots');g.p.points=new g.D(8);g.p.food.points=new g.D(50);g.p.water.points=new g.D(50);assert.equal(g.e.setCooks(3),true);g.p.civ.fire=10;g.e.dispatch('gather');assert.equal(g.e.fireStatus().quality,1+0.47*1.25);
    const rate=g.e.fireStatus().consumption+g.e.fireStatus().burnout;g.engine.advance(1);assert.ok(Math.abs(g.p.civ.fire-(10-rate/60))<1e-8);g.engine.exportPlayer();
});
