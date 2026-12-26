const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t) {
    const engine = createBalanceEngine();
    engine.player.civ.trade.unlocks = {depot: false, retention: false, slots: true, speed: true};
    t.after(engine.dispose);
    const p = engine.player;
    p.civ.fire = 1;
    p.craft.points = new (p.points.constructor)(3);
    return {engine, p, e: engine.session.modRules.civilization, D: p.points.constructor};
}
function huts(p, D, homes, roofs = 0, bricks = 0) {
    p.shelter.homes = homes;
    p.civ.equipment.roofs = roofs;
    p.civ.equipment.bricks = bricks;
    p.shelter.points = new D(2 + 4 * homes + roofs + 2 * bricks);
}

test('completed huts add a square-root bonus independently of population and housing capacity', t => {
    const {p,e,D} = game(t);
    huts(p,D,3);
    assert.equal(e.supply().hutGrowth.multiplier, 1);
    p.organization.points = new D(3);
    assert.equal(e.buyUpgrade('chimneys'), true);
    for (const [homes,roofs,bricks] of [[0,0,0],[1,0,0],[2,0,0],[3,0,0],[3,3,0],[3,0,3],[6,3,0],[9,3,3]]) {
        huts(p,D,homes,roofs,bricks);
        assert.ok(Math.abs(e.supply().hutGrowth.multiplier - (1 + 0.2 * Math.sqrt(homes))) < 1e-9);
        p.points = new D(7);
        assert.ok(Math.abs(e.supply().hutGrowth.multiplier - (1 + 0.2 * Math.sqrt(homes))) < 1e-9, 'not spare housing or population');
    }
    huts(p,D,3); const firstHutBonus = e.supply().hutGrowth.multiplier - 1;
    huts(p,D,2); const secondHutBonus = e.supply().hutGrowth.multiplier - 1 - firstHutBonus;
    assert.ok(secondHutBonus < firstHutBonus, 'additional huts have diminishing growth returns');
});

test('growth stacks multiplicatively with Abundance and Festival but pauses at supply and housing limits', t => {
    const {engine,p,e,D} = game(t);
    p.organization.points = new D(3);
    assert.equal(e.buyUpgrade('chimneys'), true);
    huts(p,D,3);
    p.food.points = new D(3.5); p.water.points = new D(3.5);
    p.organization.points=p.organization.best = new D(5); p.civ.festival.bonus = 2;
    const abundance = e.supply().abundance.multiplier;
    engine.advance(1);
    assert.ok(Math.abs(p.civ.growth - 1.5 * abundance * (1 + 0.2 * Math.sqrt(3)) * 2 / 12) < 1e-9);
    for (const resource of ['food','water']) {
        p[resource].points = new D(0); p.civ.growth = 0.25;
        engine.advance(1);
        assert.equal(p.civ.growth, 0.25, resource + ' pauses growth');
        p[resource].points = new D(50);
    }
    p.points = new D(13); p.civ.growth = 0.9;
    engine.advance(5);
    assert.equal(p.points.toNumber(), 14);
    assert.equal(p.civ.growth, 0);
    engine.advance(3);
    assert.equal(p.points.toNumber(), 14, 'never exceeds housing');
});

test('upgrade survives both lower prestiges while its bonus follows retained housing; higher resets clear it', t => {
    for (const resource of ['craft','organization']) {
        const {p,e,D} = game(t);
        p.organization.points = new D(3);
        assert.equal(e.buyUpgrade('chimneys'), true);
        huts(p,D,3); p.points = new D(e.organizationPopulationRequirement());
        assert.equal(e.prestige(resource), true);
        assert.equal(p.civ.improvements.chimneys, true);
        assert.equal(e.supply().hutGrowth.multiplier, 1);
        assert.equal(e.startProject('shelter-home'), true);
    }
    for (const resource of ['money','freeTime']) {
        const {p,e,D} = game(t);
        p.organization.points = p.organization.best = new D(10);
        assert.equal(e.buyUpgrade('chimneys'), true);
        p[resource].points = new D(resource === 'money' ? 100 : 1);
        if (resource === 'freeTime') p.civ.festival.runs=1;
        if (resource === 'money') assert.equal(e.buySupply('speed',1), true);
        assert.equal(e.prestige(resource), true);
        assert.equal(p.civ.improvements.chimneys, false);
    }
});

test('codec supplies the unowned default to prior saves and preserves purchased growth across reload/chunks', t => {
    const {engine,p,e,D} = game(t);
    delete p.civ.improvements.chimneys;
    const previous = engine.exportPlayer();
    const old = createBalanceEngine(previous); t.after(old.dispose);
    assert.equal(old.player.civ.improvements.chimneys, false);
    p.civ.improvements.chimneys = false; p.organization.points = new D(3);
    assert.equal(e.buyUpgrade('chimneys'), true);
    huts(p,D,3); p.food.points = new D(100); p.water.points = new D(50);
    const loaded = createBalanceEngine(engine.exportPlayer()); t.after(loaded.dispose);
    engine.advance(24);
    for (let second = 0; second < 24; second++) loaded.advance(1);
    assert.equal(p.points.toNumber(), 6);
    assert.ok(Math.abs(p.civ.growth - (0.6 * Math.sqrt(3) - 1)) < 1e-9);
    assert.equal(engine.exportPlayer(), loaded.exportPlayer());
});
