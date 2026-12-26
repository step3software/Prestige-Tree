const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t) {
    const engine = createBalanceEngine(undefined, {migrationMode: 'prod'}); t.after(engine.dispose);
    const p = engine.player, D = p.points.constructor, rules = engine.session.modRules.civilization;
    p.organization.points = new D(10); p.organization.best = new D(10);
    p.food.points = new D(10000); p.water.points = new D(10000);
    for (const id of ['crafting', 'clay', 'copper', 'farming', 'gravity']) p.civ.improvements[id] = true;
    return {engine, p, D, rules};
}

test('all three copies cost their material price, even the initial buyable in a family', t => {
    const groups = [
        [1, ['foodBaskets', 'water-storage', 'hunting', 'digging']],
        [2, ['foodJars', 'jars', 'clayPots', 'pipes']],
        [3, ['copperPots', 'copperPipes', 'copperAxes', 'butchery', 'sickles', 'copperFoodVessels', 'copperWaterVessels']],
    ];
    for (const [price, ids] of groups) for (const id of ids) {
        const {engine, p, D, rules} = game(t);
        if (id === 'sickles') p.civ.equipment.digging = 3;
        if (id === 'butchery') p.civ.equipment.hunting = 3;
        if (id === 'foodJars') p.civ.equipment.foodBaskets = 3;
        if (id === 'jars') p.civ.equipment['water-storage'] = 3;
        if (id === 'copperPots') p.civ.equipment.clayPots = 3;
        if (id === 'copperPipes') p.civ.equipment.pipes = 3;
        if (id === 'copperFoodVessels') p.civ.equipment.foodBaskets = p.civ.equipment.foodJars = 3;
        if (id === 'copperWaterVessels') p.civ.equipment['water-storage'] = p.civ.equipment.jars = 3;
        for (let copy = 1; copy <= 3; copy++) {
            p.civ.fire = 10;
            const firePrice = price >= 2 ? price : 0;
            const project = rules.equipmentProjects(true).find(item => item.id === id);
            assert.equal(project.fireCost, firePrice, id + ' flat Fire price');
            assert.equal(project.craftCost, price, id + ' copy ' + copy);
            if (price > 0) {
                p.craft.points = new D(price - 1);
                const before = engine.exportPlayer();
                assert.equal(rules.startProject(id), false, id + ' rejects insufficient Craft');
                assert.equal(engine.exportPlayer(), before, 'Rejected purchases have no effects');
            }
            p.craft.points = new D(price);
            if (firePrice) {
                p.civ.fire = firePrice - 0.01;
                const before = engine.exportPlayer();
                assert.equal(rules.startProject(id), false);
                assert.equal(engine.exportPlayer(), before, 'Insufficient Fire rejects atomically');
            }
            p.civ.fire = firePrice;
            assert.equal(rules.startProject(id), true);
            assert.equal(p.civ.fire, 0, 'Exact flat Fire payment');
            assert.equal(p.craft.points.toNumber(), 0, id + ' charges exactly once at start');
            engine.advance(Math.ceil(p.civ.projectRequiredWork));
            assert.equal(p.civ.project, '');
            assert.equal(p.civ.equipment[id], copy);
            assert.equal(p.craft.points.toNumber(), 0, 'Completion does not charge again');
        }
        assert.equal(rules.startProject(id), false, 'Fourth copies remain capped');
    }
});

test('housing follows material prices while preserving 4/5/6 capacity and existing paid work', t => {
    const {engine, p, D, rules} = game(t);
    for (const [price, expectedHousing] of [[0, 14], [1, 29], [2, 47]]) {
        for (let copy = 0; copy < 3; copy++) {
            p.craft.points = new D(price); p.civ.fire = price === 2 ? 2 : 0;
            assert.equal(rules.projects('shelter')[0].craftCost, price);
            assert.equal(rules.startProject('shelter-home'), true);
            assert.equal(p.craft.points.toNumber(), 0);
            engine.advance(Math.ceil(p.civ.projectRequiredWork));
        }
        assert.equal(p.shelter.points.toNumber(), expectedHousing);
    }
    p.craft.points = new D(3); p.civ.fire = 3; assert.equal(rules.startProject('copperAxes'), true);
    const paidWork = p.civ.projectRequiredWork, saved = engine.exportPlayer();
    const loaded = createBalanceEngine(saved, {migrationMode: 'prod'}); t.after(loaded.dispose);
    assert.equal(loaded.player.civ.projectRequiredWork, paidWork);
    assert.equal(loaded.player.craft.points.toNumber(), 0);
    loaded.advance(Math.ceil(paidWork));
    assert.equal(loaded.player.civ.equipment.copperAxes, 1);
    assert.equal(loaded.player.craft.points.toNumber(), 0, 'Saved paid construction is not repriced');
});

test('each Fired-clay pipe pays two Fire once, rejects shortages atomically and retains paid work on reload', t => {
    const {engine, p, D, rules} = game(t);
    p.craft.points = new D(10);
    for (let copy = 1; copy <= 3; copy++) {
        assert.equal(rules.projects('water').find(item => item.id === 'pipes').fireCost, 2);
        p.civ.fire = 1.99;
        const before = engine.exportPlayer();
        assert.equal(rules.canStartProject('pipes'), false);
        assert.equal(rules.startProject('pipes'), false);
        assert.equal(engine.exportPlayer(), before, 'Insufficient Fire spends nothing and reserves no Laborer');
        p.civ.fire = 2;
        const craft = p.craft.points.toNumber();
        assert.equal(rules.startProject('pipes'), true);
        assert.equal(p.civ.fire, 0);
        assert.equal(p.craft.points.toNumber(), craft - 2);
        if (copy === 1) {
            const loaded = createBalanceEngine(engine.exportPlayer(), {migrationMode: 'prod'}); t.after(loaded.dispose);
            assert.equal(loaded.player.civ.fire, 0);
            loaded.advance(Math.ceil(loaded.player.civ.projectRequiredWork));
            assert.equal(loaded.player.civ.equipment.pipes, 1, 'Paid work completes with no Fire remaining');
            assert.equal(loaded.player.craft.points.toNumber(), craft - 2);
            assert.equal(loaded.player.civ.fire, 0);
        }
        engine.advance(Math.ceil(p.civ.projectRequiredWork));
        assert.equal(p.civ.equipment.pipes, copy);
        assert.equal(p.civ.fire, 0);
        assert.equal(p.craft.points.toNumber(), craft - 2);
    }
    assert.equal(rules.startProject('pipes'), false, 'Three-copy cap is unchanged');

    p.civ.equipment.pipes = 0; p.civ.fire = 2;
    assert.equal(rules.startProject('pipes'), true);
    const paidCraft = p.craft.points.toNumber();
    rules.cancelProject();
    assert.equal(p.civ.fire, 0, 'Cancellation does not refund firing');
    assert.equal(p.craft.points.toNumber(), paidCraft);
});
