const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');
function game(t,save) {
    const engine=createBalanceEngine(save);t.after(engine.dispose);
    return {engine,p:engine.player,e:engine.session.modRules.civilization,D:engine.player.points.constructor};
}
test('spending lowers the next Population requirement and deactivates current thresholds',t=>{
    const {engine,p,e,D}=game(t);
    p.organization.points=new D(8);p.organization.best=new D(10);p.organization.total=new D(50);p.craft.points=new D(3);
    assert.equal(e.organizationPopulationRequirement(),32);
    assert.equal(e.buyUpgrade('joinery'),true);
    assert.equal(p.organization.points.toNumber(),7);
    assert.equal(p.organization.total.toNumber(),50);
    assert.equal(e.organizationPopulationRequirement(),28);
    assert.deepEqual(e.organizationMilestones().map(m=>m.earned),[true,true,true,true,true,true,true,false,false,false,false,false]);
    const loaded=game(t,engine.exportPlayer());
    assert.equal(loaded.e.organizationMilestones()[7].earned,false);
    assert.equal(loaded.p.civ.improvements.joinery,true);
});
test('historical earnings and discovery flags cannot activate any current milestone',t=>{
    const {p,e,D}=game(t);p.organization.total=new D(100);p.organization.best=new D(100);p.craft.points=new D(100);
    Object.assign(p.civ.features,{huts:true,hunting:true,buyables:true});
    assert.deepEqual(e.organizationMilestones().filter(m=>m.earned),[]);
    assert.equal(e.startProject('shelter-home'),false);assert.equal(e.dispatch('hunt'),false);
    assert.equal(e.buyUpgrade('lashings'),false);assert.equal(e.setRepeat('gather',1),false);
});
test('lost roster access clears orders and keeps paid crews',t=>{
    const {engine,p,e,D}=game(t);
    p.points=new D(5);p.organization.points=new D(7);p.civ.improvements.crafting=true;p.shelter.homes=2;p.shelter.points=new D(10);
    assert.equal(e.setRepeat('gather',5),true);assert.equal(e.setHutRepeat(5),true);assert.equal(e.dispatch('hunt'),true);
    const trip=structuredClone(p.civ.actions.hunt);p.organization.points=new D(2);
    assert.equal(e.summary().foodOrdersAvailable,false);assert.equal(e.supply().overseerWorkers,0);
    const loaded=game(t,engine.exportPlayer());loaded.e.advance(1);
    assert.equal(loaded.p.civ.actions.gather.repeat,0);assert.equal(loaded.p.civ.hutRepeat,0);
    assert.equal(loaded.p.civ.actions.hunt.remaining,trip.remaining-1);
    loaded.p.organization.points=new D(7);loaded.p.food.points=new D(10);loaded.p.water.points=new D(20);
    loaded.e.advance(30);assert.equal(loaded.p.civ.actions.gather.completed,0);
});
test('permanent upgrade guards require the current milestone and every price, then spend once',t=>{
    for(const [id,resource,milestone,cost,currencies] of [
        ['waterReserves','water',5,1,{water:100,craft:2}],['joinery','shelter',8,1,{craft:3}],['farming','food',6,2,{food:45,water:25,craft:3}],
    ]){
        const {engine,p,e,D}=game(t);p.organization.best=new D(100);p.organization.total=new D(100);
        p.organization.points=new D(milestone-1);p.food.points=p.water.points=p.craft.points=new D(50);
        let before=engine.exportPlayer();assert.equal(e.buyUpgrade(id),false);assert.equal(engine.exportPlayer(),before);
        p.organization.points=new D(milestone);
        assert.equal(e.upgrades(resource).find(x=>x.id===id).costs.organization,cost);
        for(const [currency,price] of Object.entries(currencies)){
            p[currency].points=new D(price-1);before=engine.exportPlayer();
            assert.equal(e.buyUpgrade(id),false);assert.equal(engine.exportPlayer(),before);p[currency].points=new D(price);
        }
        assert.equal(e.buyUpgrade(id),true);assert.equal(p.organization.points.toNumber(),milestone-cost);
        assert.equal(p.organization.total.toNumber(),100);assert.equal(e.buyUpgrade(id),false);
        const loaded=game(t,engine.exportPlayer());assert.equal(loaded.p.civ.improvements[id],true);
        assert.equal(loaded.p.organization.points.toNumber(),milestone-cost);
    }
});

test('spring keeps Organization while cistern spends it once, with atomic guards and reload',t=>{
    const {engine,p,e,D}=game(t);
    p.organization.points=new D(4);p.food.points=new D(0);p.water.points=new D(100);p.craft.points=new D(4);
    assert.equal(e.buyUpgrade('gravity'),false);assert.equal(e.buyUpgrade('waterReserves'),false);
    p.organization.points=new D(5);
    assert.equal(e.buyUpgrade('gravity'),true);
    assert.equal(p.organization.points.toNumber(),5);
    assert.equal(p.food.points.toNumber(),0);assert.equal(p.craft.points.toNumber(),2);
    p.water.points=new D(99.99);const before=engine.exportPlayer();
    assert.equal(e.buyUpgrade('waterReserves'),false);assert.equal(engine.exportPlayer(),before);
    p.water.points=new D(100);
    assert.equal(e.buyUpgrade('waterReserves'),true);
    assert.equal(p.organization.points.toNumber(),4);assert.equal(p.water.points.toNumber(),0);assert.equal(p.craft.points.toNumber(),0);
    assert.equal(e.organizationMilestones()[4].earned,false);
    assert.equal(e.buyUpgrade('waterReserves'),false);assert.equal(e.buyUpgrade('gravity'),false);
    assert.ok(e.supply().passiveProduction.water>0,'learned spring still works below its unlock');
    p.food.points=new D(10);assert.equal(e.shortageStatus().grace,20);
    const loaded=game(t,engine.exportPlayer());
    assert.equal(loaded.p.organization.points.toNumber(),4);
    assert.equal(loaded.p.civ.improvements.gravity,true);assert.equal(loaded.p.civ.improvements.waterReserves,true);
    assert.deepEqual(loaded.e.upgrades('water').map(row=>row.id),['buckets','gravity','waterReserves']);
});
