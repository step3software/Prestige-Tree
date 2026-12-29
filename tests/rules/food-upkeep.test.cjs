const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t, save) {
    const engine = createBalanceEngine(save, {migrationMode: "prod"}); t.after(engine.dispose);
    const p = engine.player, D = p.points.constructor, rules = engine.session.modRules.civilization;
    if (!save) {
        p.organization.best = new D(4); p.organization.points = new D(4);
        p.points = new D(8); p.food.points = new D(40); p.water.points = new D(40);
        p.civ.fire = 10;
        p.civ.ingredients = {produce:0,grain:1,meat:0};
    }
    return {engine, p, D, rules};
}
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);

test('Cooking boosts Grain efficiency and reduces Food upkeep by its funded divisor while Water and trip yields stay unchanged', t => {
    const {engine, p, rules} = game(t);
    const baseDemand = rules.supply().demand, reward = rules.actionDefinition('gather').reward;
    for (let cooks = 0; cooks <= 5; cooks++) {
        assert.equal(rules.setCooks(cooks), true);
        near(rules.supply().consumption.food, 1.25 * baseDemand / (1 + 0.5 * [0,0.2,0.35,0.47,0.56,0.63][cooks]));
        near(rules.supply().consumption.water, baseDemand);
        assert.equal(rules.actionDefinition('gather').reward, reward);
    }
    assert.equal(rules.dispatch('gather'), true);
    near(rules.supply().production.food, 36);
    const food = p.food.points.toNumber(), water = p.water.points.toNumber(), total = p.food.total.toNumber();
    engine.advance(10);
    near(p.food.total.toNumber() - total, reward);
    near(p.food.points.toNumber(), food + reward - 1.25 * baseDemand / 1.315 / 6);
    near(p.water.points.toNumber(), water - baseDemand / 6);
});

test('Cooking uses fuel between expeditions; switching off immediately restores normal upkeep', t => {
    const {engine, p, rules} = game(t);
    rules.setCooks(3);
    const food = p.food.points.toNumber(), base = 1.25 * rules.supply().demand;
    engine.advance(1);
    near(p.food.points.toNumber(), food - base / 1.235 / 60);
    assert.ok(p.civ.fire < 10 - 1 / 60, 'Fuel pays burnout and Cooking without an expedition');
    rules.setCooks(0);
    const before = p.food.points.toNumber(); engine.advance(1);
    near(p.food.points.toNumber(), before - base / 60);
});

test('partial fuel funds the quoted saving for exactly one tick, then empty Fire removes Grain efficiency', t => {
    const {engine, p, rules} = game(t);
    rules.setCooks(5); p.civ.fire = 0.002;
    const status = rules.fireStatus(), before = p.food.points.toNumber();
    assert.equal(status.fuelLimited, true);
    assert.ok(status.quality > 1 && status.quality < 1.63);
    engine.advance(1);
    near(p.food.points.toNumber(), before - status.foodDemand / 60);
    near(p.civ.fire, 0);
    near(rules.fireStatus().quality, 1);
    const empty = p.food.points.toNumber(); engine.advance(1);
    near(p.food.points.toNumber(), empty - 1.25 * rules.supply().demand / 60);
});

test('Clay pots reduce Cooking fuel and Copper pots improve the upkeep divisor without adding Food', t => {
    const {p, rules} = game(t);
    rules.setCooks(3); const consumption = rules.fireStatus().consumption;
    p.civ.improvements.clay = true; p.civ.improvements.copper = true;
    p.civ.equipment.clayPots = 2; p.civ.equipment.copperPots = 2;
    near(rules.fireStatus().consumption, consumption * 0.75 ** 4);
    near(rules.fireStatus().quality, 1.705);
    near(rules.supply().consumption.food, 1.25 * rules.supply().demand / 1.3525);
    near(rules.supply().production.food, 0);
});

test('quadratic and surplus burnout follow actual Fire and tending can restart from zero', t => {
    const {engine, p, rules} = game(t);
    for (const [stock, base] of [[60, 91.5], [50, 167 / 3], [40, 181 / 6], [30, 15], [10, 5 / 3], [5, 5 / 12], [1, 1 / 60], [0, 0]]) {
        const rate = base + Math.max(0, stock - 10);
        p.civ.fire = stock; near(rules.fireStatus().burnout, rate);
        engine.advance(1); near(p.civ.fire, stock - rate / 60);
    }
    p.civ.fire = 0.0001; engine.advance(1);
    assert.ok(p.civ.fire > 0 && p.civ.fire < 0.0001, 'natural decay has no artificial extinction floor');
    p.civ.fire = 0;
    engine.advance(60); near(p.civ.fire, 0);
    assert.equal(rules.setFireTenders(1), true); engine.advance(1);
    assert.ok(p.civ.fire > 0);
});

test('Food savings participate in abundance coverage; offline chunks and reload preserve the same result', t => {
    const {engine, p, rules} = game(t);
    rules.setCooks(5); rules.setFireTenders(1);
    near(rules.supply().abundance.food.coverageSeconds, 1.315 / 1.25 * rules.supply().abundance.water.coverageSeconds);
    const encoded = engine.exportPlayer(), one = game(t, encoded), chunks = game(t, encoded);
    one.engine.advance(120.75);
    for (const seconds of [0.25, 0.5, 20, 40, 60]) chunks.engine.advance(seconds);
    assert.equal(one.engine.exportPlayer(), chunks.engine.exportPlayer());
});

test('Water buyables cap at three completed purchases, with a single carrying bonus and additive storage', t => {
    const {engine, p, D, rules} = game(t);
    p.civ.improvements.crafting = true; p.civ.improvements.clay = true; p.craft.points = new D(100);
    for (const id of ['water-storage', 'jars']) {
        for (let level = 1; level <= 3; level++) {
            assert.equal(rules.startProject(id), true);
            engine.advance(Math.ceil(rules.summary().project.work));
            assert.equal(p.civ.equipment[id], level);
            assert.equal(rules.actionDefinition('water').reward, id === 'jars' ? 74 : 34);
            near(rules.supply().storage.water, 50 + 20 * p.civ.equipment['water-storage'] + 40 * p.civ.equipment.jars);
        }
        const before = engine.exportPlayer();
        assert.equal(rules.startProject(id), false);
        assert.equal(engine.exportPlayer(), before, 'A fourth purchase changes no work or balance');
    }
    near(rules.supply().storage.water, 230);
});

test('pre-0.96 bonuses fold into paid snapshots once; historical paid Water copies remain valid', t => {
    const {engine, p, rules} = game(t);
    p.civ.improvements.crafting = true; rules.dispatch('gather');
    const raw = JSON.parse(atob(engine.exportPlayer())); raw.shelter.points=String(Number(raw.shelter.points)+6);raw.version = '0.95';raw.civ.trade.repeat=false;
    raw.civ.actions.gather.cookingBonus = 3; raw.civ.equipment['water-storage'] = 5;
    const migrated = game(t, btoa(JSON.stringify(raw)));
    assert.equal(migrated.p.civ.actions.gather.reward, 9);
    assert.equal(Object.hasOwn(migrated.p.civ.actions.gather, 'cookingBonus'), false);
    assert.equal(migrated.p.civ.equipment['water-storage'], 5);
    const saved = migrated.engine.exportPlayer(), again = game(t, saved);
    assert.equal(again.engine.exportPlayer(), saved);
    for (const corrupt of [r => r.civ.actions.gather.cookingBonus = -1, r => r.civ.equipment['water-storage'] = 1.5]) {
        const invalid = structuredClone(raw); corrupt(invalid);
        assert.equal(migrated.engine.session.loadPlayer(btoa(JSON.stringify(invalid))).ok, false);
        assert.equal(migrated.engine.exportPlayer(), saved);
    }
});

test('Overseers are at four, spring at five, farming at six and later milestones stay at eight through ten', t => {
    const {p, D, rules} = game(t);
    assert.deepEqual(rules.organizationMilestones().map(row => [row.requirement, row.name]), [
        [1, 'Build huts'], [2, 'Hunting'], [3, 'Fire'], [4, 'Overseers'], [5, 'Gravity-fed spring'],
        [6, 'Farming'], [7, 'Abundance'], [8, 'Communal labor'], [9, 'Village leadership'], [10, 'Money and Time'], [15, 'Irrigation'], [20, 'School'],
        [25, 'Public administration'], [30, 'Trade administration'], [40, 'Academic administration'], [50, 'Public works'],
        [60, 'Civil service'], [80, 'Standing orders'], [100, 'Statecraft'],
    ]);
    p.organization.points = new D(3); assert.equal(rules.supply().abundance.enabled, false);
    p.organization.points=p.organization.best = new D(4); assert.equal(rules.supply().abundance.enabled, false);
    p.craft.points = new D(10); assert.equal(rules.buyUpgrade('gravity'), false);
    p.organization.points=p.organization.best = new D(5); assert.equal(rules.buyUpgrade('gravity'), true);
    p.craft.points = new D(10); assert.equal(rules.buyUpgrade('farming'), false);
    p.food.points = new D(50); p.organization.points=p.organization.best = new D(6); assert.equal(rules.buyUpgrade('farming'), true);
});
