const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');
function game(t) {
    const engine = createBalanceEngine(); t.after(engine.dispose);
    const p = engine.player, D = p.points.constructor, e = engine.session.modRules.civilization;
    p.organization.points = p.organization.best = p.organization.total = new D(10);
    e.chooseBranch('money');
    return {engine, p, D, e};
}
test('caravan pays Food once, snapshots actual crew and returns Money exactly once', t => {
    const {p, D, e} = game(t);
    p.points = new D(8); p.food.points = p.water.points = new D(100);
    assert.equal(e.setMerchants(2), true);
    assert.equal(e.sendCaravan(), true);
    assert.equal(p.food.points.toNumber(), 96);
    assert.equal(e.supply().merchants, 2);
    const before = JSON.stringify(p);
    assert.equal(e.sendCaravan(), false); assert.equal(JSON.stringify(p), before);
    e.setMerchants(5); assert.equal(p.civ.trade.caravan.workers, 2);
    e.advance(29); assert.equal(p.money.points.toNumber(), 0);
    e.advance(1); assert.equal(p.money.points.toNumber(), 10);
    assert.equal(e.supply().merchants, 0);
    e.advance(30); assert.equal(p.money.points.toNumber(), 10);
});
test('invalid, unaffordable, overstaffed dispatch and purchases mutate nothing; recall pays nothing', t => {
    const {p, D, e} = game(t);
    for (const value of [-1, 6, 1.5, NaN]) {
        const before = JSON.stringify(p); assert.equal(e.setMerchants(value), false); assert.equal(JSON.stringify(p), before);
    }
    e.setMerchants(5); p.food.points = new D(1);
    let before = JSON.stringify(p); assert.equal(e.sendCaravan(), false); assert.equal(JSON.stringify(p), before);
    p.food.points = new D(20); e.dispatch('gather');
    before = JSON.stringify(p); assert.equal(e.sendCaravan(), false); assert.equal(JSON.stringify(p), before);
    e.recall('gather'); e.setMerchants(1); assert.equal(e.sendCaravan(), true);
    const paid = p.food.points.toNumber(); e.recallCaravan();
    assert.equal(p.food.points.toNumber(), paid); assert.equal(p.money.points.toNumber(), 0);
    for (const [id, count] of [['speed',0], ['slots',4], ['speed',1.5], ['unknown',1], ['speed',1]]) {
        before = JSON.stringify(p); assert.equal(e.buySupply(id,count), false); assert.equal(JSON.stringify(p), before);
    }
});
test('paid pending supplies do nothing until Fund expedition; full reset overrides lower retention', t => {
    const {p, D, e} = game(t);
    p.money.points = new D(100); p.craft.points = new D(50);
    p.civ.improvements.crafting = p.civ.improvements.joinery = true;
    p.shelter.homes = 3; p.shelter.points = new D(20);
    p.civ.equipment.digging = 3;
    assert.equal(e.startProject('shelter-home'), true);
    assert.equal(e.buySupply('slots',1), true); assert.equal(e.buySupply('speed',2), true);
    assert.equal(p.money.points.toNumber(), 75);
    assert.equal(e.summary().trade.cap, 3); assert.equal(e.summary().trade.speed, 1);
    const old = JSON.stringify(p); e.prestigePreview('money'); assert.equal(JSON.stringify(p), old);
    assert.equal(e.prestige('money'), true);
    assert.equal(p.money.points.toNumber(), 0); assert.equal(p.points.toNumber(), 5);
    assert.equal(p.craft.points.toNumber(), 0); assert.equal(p.organization.best.toNumber(), 0); assert.equal(p.organization.total.toNumber(), 0);
    assert.equal(p.shelter.homes, 0); assert.equal(p.shelter.points.toNumber(), 8);
    assert.equal(p.civ.improvements.crafting, false); assert.equal(p.civ.project, ''); assert.equal(p.civ.equipment.digging, 0);
    assert.equal(e.councilAvailable(), false); assert.equal(e.summary().branchChoice.available, false);
    assert.equal(e.summary().trade.cap, 4); assert.equal(e.summary().trade.speed, 1.5);
    assert.ok(Math.abs(e.actionDefinition('gather').duration - 10 / 1.5) < 1e-10);
    p.organization.best = p.organization.points = new D(10);
    assert.equal(e.chooseBranch('freeTime'), true);
    assert.equal(e.node('money').unlocked, true); assert.equal(e.node('freeTime').unlocked, true);
});
test('active supply cap gates each tier, and later pending speed cannot reprice an active trip', t => {
    const {p, D, e} = game(t);
    p.money.points = new D(100); e.buySupply('slots'); e.buySupply('speed'); e.prestige('money');
    p.civ.improvements.crafting = true; p.civ.equipment.digging = 3;
    assert.equal(e.projects('food').find(row=>row.id==='digging').available, true);
    p.civ.equipment.digging = 4;
    assert.equal(e.projects('food').find(row=>row.id==='digging').available, false);
    e.dispatch('gather'); const duration = p.civ.actions.gather.duration;
    p.money.points = new D(100); e.buySupply('speed',4);
    assert.equal(p.civ.actions.gather.duration, duration);
});
test('Population loss recalls an overcommitted Merchant crew without refund or payout', t => {
    const {p,D,e}=game(t);p.points=new D(6);p.food.points=p.water.points=new D(100);
    e.setMerchants(5);assert.equal(e.sendCaravan(),true);assert.equal(e.dispatch('gather'),true);
    p.food.points=p.water.points=new D(0);e.advance(26);
    assert.equal(e.supply().merchants,0);assert.equal(p.money.points.toNumber(),0);
    assert.ok(e.supply().laborUsed<=p.points.toNumber());
    e.advance(30);assert.equal(p.money.points.toNumber(),0);
});
test('lower prestige preview and command agree on caravan recall versus founder staffing retention', t=>{
    for(const merchants of [1,5]){
        const {p,D,e}=game(t);p.points=new D(12);p.shelter.homes=1;p.shelter.points=new D(12);p.food.points=p.water.points=new D(100);
        e.setMerchants(merchants);assert.equal(e.sendCaravan(),true);assert.equal(e.dispatch('water'),true);
        const plan=e.prestigePreview('craft');
        assert.equal(plan.recallTradeCaravan,merchants===5);
        assert.equal(plan.resetText.includes('Trade caravan returns without Money payout or Food refund'),merchants===5);
        assert.equal(e.prestige('craft'),true);
        assert.equal(p.civ.trade.caravan.workers,merchants===5?0:1);
        assert.equal(p.money.points.toNumber(),0);
        assert.ok(e.supply().laborUsed<=p.points.toNumber());
    }
});
