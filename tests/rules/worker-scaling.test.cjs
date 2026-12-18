const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t, save) {
    const engine = createBalanceEngine(save); t.after(engine.dispose);
    const p = engine.player, D = p.points.constructor;
    return {engine, p, D, rules: engine.session.modRules.civilization};
}

test('Council cap follows each five held Organization and zero reserves no workers', t => {
    const {p, D, rules} = game(t);
    p.points = new D(100);
    for (const [held, cap] of [[9,1],[10,2],[14,2],[15,3],[24,4],[25,5],[30,6]]) {
        p.organization.points = new D(held);
        assert.equal(rules.summary().councilWorkerCap, cap);
        assert.equal(rules.setCouncilScale(cap), true);
        assert.equal(rules.setCouncilScale(cap + 1), false);
        assert.equal(rules.supply().councilWorkers, cap);
    }
    assert.equal(rules.setCouncilScale(0), true);
    assert.equal(rules.supply().councilWorkers, 0);
    assert.equal(rules.workerLimit(), 5);
});

test('Council and Cooking share the zero, one, two and higher worker multiplier curve', t => {
    const {p, D, rules} = game(t);
    p.points = new D(100); p.organization.points = new D(60); p.civ.fire = 10;
    for (const [workers, multiplier] of [[0,1],[1,1.5],[2,2],[3,3],[4,4],[5,5]]) {
        assert.equal(rules.setCouncilScale(workers), true);
        assert.equal(rules.summary().councilMultiplier, multiplier);
        assert.equal(rules.workerLimit(), Math.floor(5 * multiplier));
        assert.equal(rules.setCooks(workers), true);
        assert.equal(rules.fireStatus().cookingMultiplier, multiplier);
    }
});

test('zero overseers clear queues and survive codec round trips', t => {
    const {engine, p, D, rules} = game(t);
    p.organization.points = new D(7); p.points = new D(20);
    assert.equal(rules.setRepeat('gather', 5), true);
    assert.equal(rules.setOverseers('food', 0), true);
    assert.equal(p.civ.actions.gather.repeat,0);
    assert.equal(rules.setRepeat('gather', 0), true);
    assert.equal(rules.setOverseers('food', 0), true);
    assert.equal(rules.setOverseers('huts', 0), true);
    assert.equal(rules.summary().foodRepeatCap, 0);
    assert.equal(rules.setRepeat('gather', 1), false);
    const loaded = game(t, engine.exportPlayer());
    assert.deepEqual(loaded.p.civ.overseers, {food:0, huts:0});
    assert.equal(loaded.p.civ.councilScale, 0);
});

test('spending below a Council staffing cap releases excess workers without losing paid work', t => {
    const {engine, p, D, rules} = game(t);
    p.organization.points = new D(10); p.points = new D(50); p.craft.points = new D(3);
    assert.equal(rules.setCouncilScale(2), true);
    assert.equal(rules.setOverseers('food', 10), true);
    assert.equal(rules.setRepeat('gather', 50), true);
    assert.equal(rules.dispatch('gather'), true);
    const trip = structuredClone(p.civ.actions.gather);
    assert.equal(rules.buyUpgrade('joinery'), true);
    assert.equal(rules.workerLimit(), 7);
    assert.equal(rules.supply().councilWorkers, 1);
    assert.equal(rules.supply().overseerWorkers, 7);
    assert.deepEqual(p.civ.actions.gather, {...trip,repeat:35});
    const loaded = game(t, engine.exportPlayer());
    assert.equal(loaded.p.civ.councilScale, 1);
    loaded.p.organization.points = new D(20);
    assert.equal(loaded.rules.workerLimit(), 7);
    assert.equal(loaded.rules.supply().overseerWorkers, 7);
});

test('milestones three through seven advance Fire, Overseers, spring and Farming before Abundance', t => {
    const {p, D, rules} = game(t);
    assert.deepEqual(rules.organizationMilestones().slice(2,7).map(m=>m.name),
        ['Fire','Overseers','Gravity-fed spring','Farming','Abundance']);
    p.organization.points = new D(3);
    assert.equal(rules.summary().foodOrdersAvailable, false);
    assert.equal(rules.setRepeat('gather', 1), false);
    assert.equal(rules.summary().rostersAvailable, false);
    p.organization.points = new D(4);
    assert.equal(rules.summary().foodOrdersAvailable, true);
    assert.equal(rules.summary().rostersAvailable, true);
});


test('Council scales every staffed job and preserves paid Merchants when limits fall', t => {
    const {engine,p,D,rules} = game(t);
    p.points = new D(100); p.organization.points = p.organization.best = new D(10);
    p.food.points = p.water.points = new D(10000); p.civ.fire = 10;
    for (const [elders, limit] of [[1,7],[2,10]]) {
        assert.equal(rules.setCouncilScale(elders), true);
        for (const assign of [n => rules.setFireTenders(n), n => rules.setCooks(n), n => rules.setMerchants(n),
            n => rules.setOverseers('food',n), n => rules.setOverseers('huts',n)]) {
            assert.equal(assign(limit),true);
            assert.equal(assign(limit+1),false);
        }
    }
    assert.equal(rules.fireStatus().level,10);
    assert.equal(rules.sendCaravan(),true);
    const paid = {...p.civ.trade.caravan};
    assert.equal(paid.workers,10); assert.equal(paid.reward,50); assert.equal(paid.duration,300);
    assert.equal(rules.setCouncilScale(1),true);
    assert.equal(p.civ.trade.merchants,7);
    p.organization.points = new D(9);
    assert.equal(rules.supply().cooks,7); assert.equal(rules.fireStatus().level,7);
    assert.equal(rules.workerLimit(),7); assert.equal(rules.supply().merchants,10);
    let loaded = game(t,engine.exportPlayer());
    assert.deepEqual(loaded.p.civ.trade.caravan,paid);
    loaded.p.organization.points = new loaded.D(10);
    assert.equal(loaded.rules.supply().cooks,7);
    p.organization.points = new D(10);
    for (const assign of [n => rules.setFireTenders(n), n => rules.setCooks(n), n => rules.setMerchants(n),
        n => rules.setOverseers('food',n), n => rules.setOverseers('huts',n)]) assert.equal(assign(0),true);
    p.organization.points = new D(10);
    assert.equal(rules.setCouncilScale(0),true);
    loaded = game(t,engine.exportPlayer());
    assert.deepEqual(loaded.p.civ.trade.caravan,paid);
    loaded.rules.advance(300);
    assert.equal(loaded.p.money.points.toNumber(),50);
});

test('Council caps Laborers and Water selections independently of paid trips, queue size and seats', t => {
    const {engine, p, D, rules} = game(t);
    p.points = new D(60);
    p.organization.points = new D(25);
    p.water.points = new D(0);
    assert.equal(rules.buyUpgrade('laborerCrews'), true);
    for (const [elders, cap] of [[0,5], [1,7], [2,10], [4,20]]) {
        assert.equal(rules.setCouncilScale(elders), true);
        assert.equal(rules.summary().construction.workerLimit, cap);
        assert.equal(rules.summary().construction.queueLimit, 5);
        assert.equal(rules.classQuote(1,6).valid, false);
        assert.equal(rules.setWaterWorkers(cap), true);
        assert.equal(rules.setWaterWorkers(cap + 1), false);
        assert.equal(rules.setLaborers(cap), true);
        assert.equal(rules.setLaborers(cap + 1), false);
        assert.equal(rules.supply().availableWorkers, 60 - elders - cap);
    }
    assert.equal(rules.dispatch('water'), true);
    const trip = {...p.civ.actions.water};
    assert.equal(trip.workers, 20);
    assert.equal(trip.reward, 280);
    p.civ.improvements.crafting = true;
    p.craft.points = new D(10);
    assert.equal(rules.startProject('water-storage'), true);
    rules.setLaborers(1);
    engine.advance(1);
    rules.setLaborers(20);
    const active = game(t, engine.exportPlayer());
    assert.equal(active.p.civ.laborers, 20);
    assert.equal(active.p.civ.waterWorkers, 20);
    const rate = rules.summary().tracker.buildingRate;
    assert.equal(rules.setCouncilScale(2), true);
    assert.equal(rules.summary().tracker.buildingRate, rate / 2);
    const work = p.civ.projectWork;
    assert.ok(work > 0);
    assert.equal(rules.setCouncilScale(0), true);
    assert.equal(p.civ.projectWork, work);
    assert.equal(p.civ.laborers, 5);
    assert.equal(p.civ.waterWorkers, 5);
    const loaded = game(t, engine.exportPlayer());
    assert.equal(loaded.p.civ.actions.water.workers, trip.workers);
    assert.equal(loaded.p.civ.actions.water.reward, trip.reward);
    assert.equal(loaded.rules.setCouncilScale(2), true);
    assert.equal(loaded.p.civ.laborers, 5);
    assert.equal(loaded.p.civ.waterWorkers, 5);
    for (const key of ['laborers', 'waterWorkers']) {
        const raw = JSON.parse(atob(engine.exportPlayer()));
        raw.civ[key] = 6;
        assert.equal(engine.session.saveCommands.saveCodec().decodePlayer(raw).ok, false);
    }
});

test('1.11 saves keep Laborers and upgrade ownership before either mode cleans up retired fields', t => {
    const {engine, p, D} = game(t);
    p.points = new D(10);
    const raw = JSON.parse(atob(engine.exportPlayer()));
    raw.version = '1.11';
    raw.shelter.points = '0';
    const upgrades = raw.civ.improvements;
    delete raw.civ.laborers;
    delete upgrades.laborerCrews;
    delete upgrades.constructionTools;
    raw.civ.projectWorkers = 4;
    upgrades.builderCrews = upgrades.builderTools = true;
    for (const migrationMode of ['dev', 'prod']) {
        const loaded = createBalanceEngine(btoa(JSON.stringify(raw)), {migrationMode});
        t.after(loaded.dispose);
        const civ = loaded.player.civ;
        assert.equal(civ.laborers, 4);
        assert.equal(civ.improvements.laborerCrews, true);
        assert.equal(civ.improvements.constructionTools, true);
        assert.equal(loaded.session.modRules.civilization.supply().availableWorkers, 6);
        assert.ok(!Object.hasOwn(civ, 'projectWorkers'));
    }
});
