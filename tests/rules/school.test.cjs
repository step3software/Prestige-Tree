const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t, save, migrationMode = 'prod') {
    const engine = createBalanceEngine(save, {migrationMode});
    t.after(engine.dispose);
    const p = engine.player;
    return {engine, p, D: p.points.constructor, rules: engine.session.modRules.civilization};
}

const schoolIds = ['math', 'writing', 'science'];
function schoolNodes(rules) {
    return rules.summary().nodes.filter(node => schoolIds.includes(node.id)).map(node => node.id);
}

test('School administration unlocks three nodes and only Math can be founded for $10,000', t => {
    const {engine, p, D, rules} = game(t);
    p.money.points = new D(11000);
    p.freeTime.points = new D(200);
    assert.deepEqual(schoolNodes(rules), []);
    assert.equal(rules.buyUpgrade('school-administration'), false);
    assert.equal(rules.foundSchool('math'), false);

    p.organization.points = new D(10);
    p.money.points = new D(999);
    assert.equal(rules.buyUpgrade('school-administration'), false);
    assert.deepEqual(schoolNodes(rules), []);
    p.money.points = new D(1000);
    assert.equal(rules.buyUpgrade('school-administration'), true);
    assert.equal(p.money.points.toNumber(), 0);
    assert.deepEqual(schoolNodes(rules), schoolIds);
    assert.equal(Object.hasOwn(p.math, 'points'), false);

    p.money.points = new D(9999);
    assert.equal(rules.foundSchool('math'), false);
    p.money.points = new D(10000);
    const before = engine.exportPlayer();
    for (const id of ['writing', 'science', 'unknown']) assert.equal(rules.foundSchool(id), false);
    assert.equal(engine.exportPlayer(), before);
    assert.equal(rules.foundSchool('math'), true);
    assert.equal(rules.foundSchool('math'), false);
    assert.equal(p.money.points.toNumber(), 0);
    assert.equal(p.freeTime.points.toNumber(), 200);
    assert.equal(game(t, engine.exportPlayer()).rules.node('math').founded, true);
});

test('The school tier and founded Math school survive Festivals, expeditions and challenge starts', t => {
    const {engine, p, D, rules} = game(t);
    const restoreOrganization = () => { p.organization.points = new D(10); };
    restoreOrganization();
    p.money.points = new D(11000);
    p.freeTime.points = new D(1);
    assert.equal(rules.buyUpgrade('school-administration'), true);
    assert.equal(rules.prestige('freeTime'), true);
    assert.deepEqual(schoolNodes(rules), schoolIds);
    assert.equal(rules.foundSchool('math'), true);

    restoreOrganization();
    p.money.points = new D(1);
    p.food.points = new D(100);
    assert.equal(rules.prestige('money', {food: 1}), true);
    restoreOrganization();
    assert.equal(rules.startFestivalChallenge('spring'), true);
    p.tab = 'math';
    const loaded = game(t, engine.exportPlayer());
    assert.deepEqual(schoolNodes(loaded.rules), schoolIds);
    assert.equal(loaded.rules.node('math').founded, true);
    assert.equal(loaded.p.tab, 'math');
});

test('Previously paid School founding becomes School administration in both save modes', t => {
    const {engine} = game(t);
    const raw = JSON.parse(atob(engine.exportPlayer()));
    delete raw.civ.trade.upgrades['school-administration'];
    for (const migrationMode of ['prod', 'dev']) {
        raw.civ.school = 'unfounded';
        assert.deepEqual(schoolNodes(game(t, btoa(JSON.stringify(raw)), migrationMode).rules), []);
        for (const stage of ['founded', 'advanced']) {
            raw.civ.school = stage;
            const loaded = game(t, btoa(JSON.stringify(raw)), migrationMode);
            assert.deepEqual(schoolNodes(loaded.rules), schoolIds);
            assert.equal(loaded.rules.node('math').founded, false);
            assert.equal(loaded.p.money.points.toNumber(), 0);
        }
        raw.civ.school = {math: true};
        assert.throws(() => createBalanceEngine(btoa(JSON.stringify(raw)), {migrationMode}), /Invalid School ownership/);
    }
});
