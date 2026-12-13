const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t, save) {
    const engine = createBalanceEngine(save, {migrationMode: 'prod'});
    t.after(engine.dispose);
    const p = engine.player;
    return {engine, p, D: p.points.constructor, rules: engine.session.modRules.civilization};
}

test('School founding and first advance each charge only their quoted currency, once', t => {
    const {engine, p, D, rules} = game(t);
    const {foundingCost, advanceCost} = rules.schoolView();
    p.money.points = new D(foundingCost);
    p.freeTime.points = new D(advanceCost);
    const locked = engine.exportPlayer();
    assert.equal(rules.foundSchool(), false);
    assert.equal(rules.advanceSchool(), false);
    assert.equal(engine.exportPlayer(), locked);

    p.organization.points = new D(10);
    assert.equal(rules.advanceSchool(), false);
    p.money.points = new D(foundingCost - 1);
    assert.equal(rules.foundSchool(), false);
    assert.equal(p.money.points.toNumber(), foundingCost - 1);
    p.money.points = new D(foundingCost);
    assert.equal(rules.foundSchool(), true);
    assert.equal(rules.foundSchool(), false);
    assert.equal(p.money.points.toNumber(), 0);
    assert.equal(p.freeTime.points.toNumber(), advanceCost);

    p.freeTime.points = new D(advanceCost - 1);
    assert.equal(rules.advanceSchool(), false);
    assert.equal(p.freeTime.points.toNumber(), advanceCost - 1);
    p.freeTime.points = new D(advanceCost);
    assert.equal(rules.advanceSchool(), true);
    assert.equal(rules.advanceSchool(), false);
    assert.equal(p.freeTime.points.toNumber(), 0);
    assert.equal(game(t, engine.exportPlayer()).rules.schoolView().advanced, true);
});

test('School advances spend banked Time first and leave valid Festival progress', t => {
    const {engine, p, D, rules} = game(t);
    p.organization.points = new D(10);
    const {foundingCost, advanceCost} = rules.schoolView();
    p.money.points = new D(foundingCost);
    assert.equal(rules.foundSchool(), true);
    p.freeTime.points = new D(advanceCost + 15);
    p.civ.festival.earned = 25;
    assert.equal(rules.advanceSchool(), true);
    assert.equal(p.civ.festival.earned, 15);
    assert.equal(game(t, engine.exportPlayer()).p.civ.festival.earned, 15);
});

test('School and its advance survive expeditions, Festivals and challenge starts', t => {
    const {engine, p, D, rules} = game(t);
    const unlockTime = () => { p.organization.points = new D(10); };
    const {foundingCost, advanceCost} = rules.schoolView();
    unlockTime();
    p.money.points = new D(foundingCost + 1);
    p.food.points = new D(100);
    assert.equal(rules.foundSchool(), true);
    assert.equal(rules.prestige('money', {food: 1}), true);
    assert.equal(rules.schoolView().founded, true);
    assert.equal(rules.node('freeTime').unlocked, true);
    assert.equal(rules.node('freeTime').runAvailable, false);
    p.freeTime.points = new D(advanceCost + 1);
    assert.equal(rules.advanceSchool(), false);
    unlockTime();
    assert.equal(rules.advanceSchool(), true);
    assert.equal(rules.prestige('freeTime'), true);
    assert.equal(rules.schoolView().advanced, true);
    unlockTime();
    assert.equal(rules.startFestivalChallenge('spring'), true);
    const loaded = game(t, engine.exportPlayer());
    assert.equal(loaded.rules.schoolView().available, false);
    assert.equal(loaded.rules.schoolView().advanced, true);
});

test('School defaults to unfounded in older saves and rejects unknown saved stages', t => {
    const {engine} = game(t);
    const raw = JSON.parse(atob(engine.exportPlayer()));
    delete raw.civ.school;
    assert.equal(game(t, btoa(JSON.stringify(raw))).rules.schoolView().founded, false);
    raw.civ.school = 'unknown';
    assert.throws(() => createBalanceEngine(btoa(JSON.stringify(raw)), {migrationMode: 'prod'}), /Invalid School progress/);
});
