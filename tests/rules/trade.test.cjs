const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');
function game(t) {
    const engine = createBalanceEngine(); t.after(engine.dispose);
    const p = engine.player, D = p.points.constructor, e = engine.session.modRules.civilization;
    p.civ.trade.unlocks = {depot: false, retention: false, slots: true, speed: true};
    p.organization.points = p.organization.best = p.organization.total = new D(10);
    p.points=new D(48);e.prestige('organization');
    return {engine, p, D, e};
}

test('both supplies cost 1, 10, 100, 1000 and 10000 Money and stop after five levels', t => {
    for (const id of ['slots', 'speed']) {
        const {p, D, e, engine} = game(t);
        assert.equal(e.supplyPurchase(id, 5).price, 11111);
        for (const [level, price] of [1, 10, 100, 1000, 10000].entries()) {
            assert.equal(e.supplyPurchase(id).max, 5);
            assert.equal(e.supplyPurchase(id).price, price);
            p.money.points = new D(price - 1);
            const before = engine.exportPlayer();
            assert.equal(e.buySupply(id), false);
            assert.equal(engine.exportPlayer(), before);
            p.money.points = new D(price);
            assert.equal(e.buySupply(id), true);
            assert.equal(p.civ.trade.pending[id], level + 1);
            assert.equal(p.money.points.toNumber(), 0);
        }
        assert.equal(e.buySupply(id), false);
        assert.equal(e.supplyPurchase(id, 1).valid, false);
        assert.equal(e.prestige('money'), true, 'Already paid supplies need no second payment');
        assert.equal(p.civ.trade.active[id], 5);
        const loaded = createBalanceEngine(engine.exportPlayer()); t.after(loaded.dispose);
        const summary = loaded.session.modRules.civilization.summary();
        assert.equal(summary.trade.cap, id === 'slots' ? 8 : 3);
        assert.equal(summary.trade.speed, id === 'speed' ? 2.25 : 1);
        assert.equal(loaded.player.civ.trade.active[id], 5);
    }
});
test('caravan pays Food once, snapshots actual crew and returns Money exactly once', t => {
    const {p, D, e} = game(t);
    p.points = new D(8); p.food.points = new D(300); p.water.points = new D(100);
    assert.equal(e.setMerchants(2), true);
    assert.equal(e.sendCaravan(), true);
    assert.equal(p.food.points.toNumber(), 100);
    assert.equal(e.supply().merchants, 2);
    const before = JSON.stringify(p);
    assert.equal(e.sendCaravan(), false); assert.equal(JSON.stringify(p), before);
    e.setMerchants(5); assert.equal(p.civ.trade.caravan.workers, 2);
    e.advance(57); assert.equal(p.money.points.toNumber(), 0);
    e.advance(1); assert.equal(p.money.points.toNumber(), 10);
    assert.equal(e.supply().merchants, 0);
    e.advance(30); assert.equal(p.money.points.toNumber(), 10);
});

test('each Merchant costs 100 Food and larger crews travel faster per Merchant; one Food short never launches', t => {
    for (const merchants of [1, 2, 3, 4, 5]) {
        const {engine, p, D, e} = game(t);
        p.points = new D(8);
        e.setMerchants(merchants);
        const cost = 100 * merchants;
        p.food.points = new D(cost - 1);
        const before = JSON.stringify(p);
        assert.equal(e.summary().trade.caravan.cost, cost);
        assert.equal(e.summary().trade.caravan.nextDuration, [0,30,58,85,112,138][merchants]);
        assert.equal(e.sendCaravan(), false);
        assert.equal(JSON.stringify(p), before);
        p.food.points = new D(cost);
        assert.equal(e.sendCaravan(), true);
        assert.equal(p.food.points.toNumber(), 0);
        assert.equal(p.civ.trade.caravan.duration, [0,30,58,85,112,138][merchants]);
        assert.equal(p.civ.trade.caravan.workers, merchants);
        const loaded = createBalanceEngine(engine.exportPlayer());
        t.after(loaded.dispose);
        assert.equal(loaded.player.civ.trade.caravan.duration, [0,30,58,85,112,138][merchants]);
    }
    const {p, D, e} = game(t);
    p.money.points = new D(5);
    e.buySupply('speed');
    e.prestige('money');
    p.organization.points=p.organization.best = new D(10);
    p.food.points = new D(300);
    e.setMerchants(2);
    assert.equal(e.summary().trade.caravan.nextDuration, 46.4);
    assert.equal(e.sendCaravan(), true);
    e.setMerchants(1);
    assert.equal(p.civ.trade.caravan.duration, 46.4, 'changing the next crew does not reprice the trip');
});

test('a previously paid fixed-duration caravan keeps its saved contract after reload', t => {
    const {engine, p, D, e} = game(t);
    p.food.points = new D(300);
    e.setMerchants(2);
    assert.equal(e.sendCaravan(), true);
    // Construct the old two-Merchant, 30-second contract; its provisions are paid.
    p.civ.trade.caravan.duration = p.civ.trade.caravan.remaining = 30;
    const loaded = createBalanceEngine(engine.exportPlayer());
    t.after(loaded.dispose);
    assert.equal(loaded.player.civ.trade.caravan.duration, 30);
    assert.equal(loaded.player.food.points.toNumber(), 100, 'loading never charges provisions again');
    loaded.advance(29);
    assert.equal(loaded.player.money.points.toNumber(), 0);
    loaded.advance(1);
    assert.equal(loaded.player.money.points.toNumber(), 10);
    assert.equal(loaded.player.civ.trade.caravan.remaining, 0);
});
test('invalid, unaffordable, overstaffed dispatch and purchases mutate nothing; recall pays nothing', t => {
    const {p, D, e} = game(t);
    for (const value of [-1, 6, 1.5, NaN]) {
        const before = JSON.stringify(p); assert.equal(e.setMerchants(value), false); assert.equal(JSON.stringify(p), before);
    }
    e.setMerchants(5); p.food.points = new D(1);
    let before = JSON.stringify(p); assert.equal(e.sendCaravan(), false); assert.equal(JSON.stringify(p), before);
    p.food.points = new D(100); assert.equal(e.dispatch('gather'),true); p.food.points = new D(600);
    before = JSON.stringify(p); assert.equal(e.sendCaravan(), false); assert.equal(JSON.stringify(p), before);
    e.recall('gather'); e.setMerchants(1); assert.equal(e.sendCaravan(), true);
    const paid = p.food.points.toNumber(); e.recallCaravan();
    assert.equal(p.food.points.toNumber(), paid); assert.equal(p.money.points.toNumber(), 0);
    for (const [id, count] of [['speed',0], ['slots',6], ['speed',1.5], ['unknown',1], ['speed',1]]) {
        before = JSON.stringify(p); assert.equal(e.buySupply(id,count), false); assert.equal(JSON.stringify(p), before);
    }
});
test('paid pending supplies do nothing until Fund expedition; full reset overrides lower retention', t => {
    const {p, D, e} = game(t);
    p.money.points = new D(100); p.craft.points = new D(50);
    p.civ.improvements.crafting = p.civ.improvements.joinery = true;
    p.shelter.homes = 3; p.shelter.points = new D(12);
    p.civ.equipment.digging = 3;
    assert.equal(e.startProject('shelter-home'), true);
    assert.equal(e.buySupply('slots',1), true); assert.equal(e.buySupply('speed',2), true);
    assert.equal(p.money.points.toNumber(), 88);
    assert.equal(e.summary().trade.cap, 3); assert.equal(e.summary().trade.speed, 1);
    const old = JSON.stringify(p); e.prestigePreview('money'); assert.equal(JSON.stringify(p), old);
    assert.equal(e.prestige('money'), true);
    assert.equal(p.money.points.toNumber(), 0); assert.equal(p.points.toNumber(), 2);
    assert.equal(p.craft.points.toNumber(), 0); assert.equal(p.organization.best.toNumber(), 0); assert.equal(p.organization.total.toNumber(), 0);
    assert.equal(p.shelter.homes, 0); assert.equal(p.shelter.points.toNumber(), 2);
    assert.equal(p.civ.improvements.crafting, false); assert.equal(p.civ.project, ''); assert.equal(p.civ.equipment.digging, 0);
    assert.equal(e.councilAvailable(), false); assert.equal(e.node('freeTime').runAvailable, false);
    assert.equal(e.summary().trade.cap, 4); assert.equal(e.summary().trade.speed, 1.5);
    assert.ok(Math.abs(e.actionDefinition('gather').duration - 10 / 1.5) < 1e-10);
    assert.equal(e.node('money').runAvailable, false); assert.equal(e.node('freeTime').runAvailable, false);
    assert.ok(e.summary().nodes.some(node => node.id === 'money'));
});
test('selected supplies quote a combined price without spending and fund atomically', t => {
    const {p, D, e} = game(t);
    const quantities = {depot: 0, food: 0, water: 0, retention: 0, slots: 1, speed: 2};
    p.money.points = new D(11);
    const before = JSON.stringify(p);
    const plan = e.tierThreePreview('money', quantities);
    assert.equal(plan.price, 12);
    assert.deepEqual(plan.incoming, quantities);
    assert.equal(plan.canPrestige, false);
    assert.equal(e.prestige('money', quantities), false);
    assert.equal(JSON.stringify(p), before);
    assert.equal(e.tierThreePreview('money', {retention: 0, slots: 0, speed: 0}).canPrestige, false);
    assert.equal(e.tierThreePreview('money', {retention: 0, slots: 0, speed: 1}).price, 1);
    for (const invalid of [null, {}, {retention: 0, slots: -1, speed: 1}, {retention: 0, slots: 6, speed: 1}, {retention: 0, slots: 0, speed: 6}, {retention: 0, slots: 0, speed: 1.5}, {retention: 0, slots: 0, speed: NaN}]) {
        assert.equal(e.prestige('money', invalid), false);
        assert.equal(JSON.stringify(p), before);
    }
    p.money.points = new D(12);
    assert.equal(e.tierThreePreview('money', quantities).canPrestige, true);
    assert.equal(e.prestige('money', quantities), true);
    assert.deepEqual(p.civ.trade.active, quantities);
    assert.deepEqual(p.civ.trade.pending, {depot: 0, food: 0, water: 0, retention: 0, slots: 0, speed: 0});
    assert.equal(p.money.points.toNumber(), 0);
    assert.equal(p.civ.trade.runs, 1);
    assert.equal(e.prestige('money', quantities), false);
    assert.equal(p.civ.trade.runs, 1);
});
test('funding credits already paid supplies and prices only additional selected levels', t => {
    const {p, D, e} = game(t);
    p.money.points = new D(110);
    assert.equal(e.buySupply('speed', 1), true);
    const quantities = {retention: 0, slots: 0, speed: 2};
    const before = JSON.stringify(p);
    assert.equal(e.tierThreePreview('money', quantities).price, 110);
    assert.deepEqual(e.tierThreePreview('money', quantities).incoming, {depot: 0, food: 0, water: 0, retention: 0, slots: 0, speed: 3});
    assert.equal(e.prestige('money', quantities), false);
    assert.equal(JSON.stringify(p), before);
    p.money.points = new D(110);
    assert.equal(e.prestige('money', quantities), true);
    assert.deepEqual(p.civ.trade.active, {depot: 0, food: 0, water: 0, retention: 0, slots: 0, speed: 3});
});
test('active supply cap gates each tier, and later pending speed cannot reprice an active trip', t => {
    const {p, D, e} = game(t);
    p.money.points = new D(100); e.buySupply('slots'); e.buySupply('speed'); e.prestige('money');
    p.civ.improvements.crafting = true; p.civ.equipment.digging = 3;
    assert.equal(e.projects('food').find(row=>row.id==='digging').available, true);
    p.civ.equipment.digging = 4;
    assert.equal(e.projects('food').find(row=>row.id==='digging').available, false);
    e.dispatch('gather'); const duration = p.civ.actions.gather.duration;
    p.organization.points=p.organization.best = new D(10);
    p.money.points = new D(1111); assert.equal(e.buySupply('speed',4), true);
    assert.equal(p.civ.actions.gather.duration, duration);
});
test('Population loss recalls an overcommitted Merchant crew without refund or payout', t => {
    const {p,D,e}=game(t);p.points=new D(6);p.food.points=new D(600);p.water.points=new D(50);
    e.setMerchants(5);assert.equal(e.sendCaravan(),true);assert.equal(e.dispatch('gather'),true);
    p.food.points=p.water.points=new D(0);e.advance(26);
    assert.equal(e.supply().merchants,0);assert.equal(p.money.points.toNumber(),0);
    assert.ok(e.supply().laborUsed<=p.points.toNumber());
    e.advance(30);assert.equal(p.money.points.toNumber(),0);
});
test('lower prestige preview and command agree on caravan recall versus founder staffing retention', t=>{
    for(const merchants of [1,5]){
        const {p,D,e}=game(t);p.points=new D(12);p.shelter.homes=1;p.shelter.points=new D(4);p.food.points=new D(600);p.water.points=new D(50);
        e.setMerchants(merchants);assert.equal(e.sendCaravan(),true);assert.equal(e.dispatch('water'),true);
        const plan=e.prestigePreview('craft');
        assert.equal(plan.recallTradeCaravan,merchants===5);
        assert.equal(plan.resetText.includes('Money caravan returns without Money payout or Food refund'),merchants===5);
        assert.equal(e.prestige('craft'),true);
        assert.equal(p.civ.trade.caravan.workers,merchants===5?0:1);
        assert.equal(p.money.points.toNumber(),0);
        assert.ok(e.supply().laborUsed<=p.points.toNumber());
    }
});
