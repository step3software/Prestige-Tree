const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t, save, mode = 'prod') {
    const engine = createBalanceEngine(save, {migrationMode: mode});
    t.after(engine.dispose);
    const p = engine.player, rules = engine.session.modRules.civilization, D = p.points.constructor;
    return {engine, p, rules, D};
}

test('both pipe tiers require a purchased Gravity-fed spring to build or queue', t => {
    for (const id of ['pipes', 'copperPipes']) {
        const {engine, p, rules, D} = game(t);
        p.organization.points = new D(10);
        p.craft.points = new D(30);
        p.civ.fire = 10;
        Object.assign(p.civ.improvements, {crafting: true, clay: true, copper: true, workQueue: true});
        if (id === 'copperPipes') p.civ.equipment.pipes = 3;
        const before = engine.exportPlayer();
        assert.equal(rules.startProject(id), false);
        assert.equal(rules.queueProject(id), false);
        assert.equal(engine.exportPlayer(), before);
        assert.equal(rules.buyUpgrade('gravity'), true);
        assert.equal(rules.canStartProject(id), true);
        assert.equal(rules.queueProject(id), true);
    }
});

test('each clay and copper pipe adds fixed Water per minute, independently of Knowledge and upkeep', t => {
    const {p, rules, D} = game(t);
    p.civ.improvements.clay = true; p.civ.improvements.copper = true;
    p.civ.improvements.gravity = true;
    for (const organization of [0, 10]) for (const education of [0, 4]) {
        p.organization.points = new D(organization); p.education.points = new D(education);
        p.civ.equipment.pipes = 0; p.civ.equipment.copperPipes = 0;
        const base = rules.supply().passiveProduction.water;
        for (let clay = 0; clay <= 3; clay++) for (let copper = 0; copper <= 3; copper++) {
            p.civ.equipment.pipes = clay; p.civ.equipment.copperPipes = copper;
            assert.ok(Math.abs(rules.supply().passiveProduction.water - base - 5 * clay - 10 * copper) < 1e-8);
        }
    }
    const hauling = rules.actionDefinition('water').reward;
    p.civ.improvements.gravity = false;
    assert.equal(rules.supply().passiveProduction.water, 0, 'Pipes require a purchased spring to produce Water');
    assert.equal(rules.actionDefinition('water').reward, hauling, 'Pipes do not alter hauling');
});

test('copper pipe construction requires Copper and three clay pipes, charges once and caps at three', t => {
    const {engine, p, rules, D} = game(t);
    p.civ.improvements.gravity = p.civ.improvements.clay = true; p.craft.points = new D(30);
    p.civ.equipment.pipes = 3;
    assert.equal(rules.startProject('copperPipes'), false);
    assert.equal(rules.projects('water').some(item => item.id === 'copperPipes'), false);
    assert.equal(rules.projects('water').find(item => item.id === 'pipes').completed, true);
    p.civ.improvements.copper = true; p.civ.equipment.pipes = 2;
    assert.equal(rules.startProject('copperPipes'), false);
    p.civ.equipment.pipes = 3; p.craft.points = new D(2.99);
    const before = engine.exportPlayer();
    assert.equal(rules.startProject('copperPipes'), false);
    assert.equal(engine.exportPlayer(), before, 'Rejected purchase changes no resources or workers');
    p.craft.points = new D(9);
    for (let copy = 1; copy <= 3; copy++) {
        p.civ.fire = 3;
        assert.equal(rules.startProject('copperPipes'), true);
        assert.equal(p.craft.points.toNumber(), 9 - 3 * copy);
        assert.equal(p.civ.fire, 0, 'Copper pipes spend exactly 3 Fire');
        const loaded = game(t, engine.exportPlayer());
        const work = Math.ceil(p.civ.projectRequiredWork);
        engine.advance(work); loaded.engine.advance(work);
        assert.equal(p.civ.equipment.copperPipes, copy);
        assert.equal(engine.exportPlayer(), loaded.engine.exportPlayer(), 'Paid work survives reload without a second charge');
    }
    assert.equal(rules.startProject('copperPipes'), false);
});

test('missing copper pipe counters hydrate to zero while existing clay and paid work survive both policies', t => {
    const {engine, p, rules, D} = game(t);
    p.organization.points = new D(5); p.civ.improvements.gravity = p.civ.improvements.clay = true;
    p.civ.equipment.pipes = 2; p.craft.points = new D(2); p.civ.fire = 2;
    assert.equal(rules.startProject('pipes'), true);
    const raw = JSON.parse(atob(engine.exportPlayer()));
    delete raw.civ.equipment.copperPipes;
    const prior = btoa(JSON.stringify(raw));
    for (const mode of ['dev', 'prod']) {
        const loaded = game(t, prior, mode);
        assert.equal(loaded.p.civ.equipment.copperPipes, 0);
        assert.equal(loaded.p.civ.equipment.pipes, 2);
        assert.equal(loaded.p.civ.projectRequiredWork, p.civ.projectRequiredWork);
        assert.equal(loaded.p.craft.points.toNumber(), 0);
        loaded.engine.advance(Math.ceil(p.civ.projectRequiredWork));
        assert.equal(loaded.p.civ.equipment.pipes, 3);
        assert.equal(loaded.p.civ.equipment.copperPipes, 0);
        assert.equal(loaded.p.craft.points.toNumber(), 0);
    }
    raw.civ.equipment.copperPipes = -1;
    for (const mode of ['dev', 'prod']) assert.throws(() => createBalanceEngine(btoa(JSON.stringify(raw)), {migrationMode: mode}));
});
