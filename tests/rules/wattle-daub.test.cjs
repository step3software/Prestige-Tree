const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t) {
    const engine = createBalanceEngine();
    engine.player.civ.trade.unlocks = {retention: false, slots: true, speed: true};
    t.after(engine.dispose);
    const p = engine.player;
    p.craft.points = new (p.points.constructor)(1);
    return {engine, p, e: engine.session.modRules.civilization, D: p.points.constructor};
}
function huts(p, D, homes, roofs = 0, bricks = 0) {
    p.shelter.homes = homes;
    p.civ.equipment.roofs = roofs;
    p.civ.equipment.bricks = bricks;
    p.shelter.points = new D(8 + 4 * homes + roofs + 2 * bricks);
}

test('milestone one reveals a one-time Shelter upgrade costing one Craft without spending Organization', t => {
    const {p,e,D} = game(t);
    assert.equal(e.buyUpgrade('wattleDaub'), false);
    assert.equal(e.upgrades('shelter').some(item => item.id === 'wattleDaub'), false);
    p.organization.best=new D(1);p.organization.points=new D(1);
    p.craft.points = new D(0.99);
    assert.equal(e.upgrades('shelter').find(item => item.id === 'wattleDaub').canBuy, false);
    assert.equal(e.buyUpgrade('wattleDaub'), false);
    assert.equal(p.craft.points.toNumber(), 0.99);
    p.craft.points = new D(1);
    assert.equal(e.buyUpgrade('wattleDaub'), true);
    assert.equal(p.craft.points.toNumber(), 0);
    assert.equal(p.organization.points.toNumber(), 1);
    assert.equal(e.organizationMilestones()[0].earned, true);
    assert.equal(e.buyUpgrade('wattleDaub'), false);
    assert.equal(e.startProject('shelter-home'), true, 'spending retains hut access');
});

test('completed huts add a linear bonus independently of population and housing capacity', t => {
    const {p,e,D} = game(t);
    huts(p,D,3);
    assert.equal(e.supply().hutGrowth.multiplier, 1);
    p.organization.points = new D(1);
    assert.equal(e.buyUpgrade('wattleDaub'), true);
    for (const [homes,roofs,bricks,expected] of [[0,0,0,1],[1,0,0,1.2],[2,0,0,1.4],[3,0,0,1.6],[3,3,0,1.6],[3,0,3,1.6],[6,3,0,2.2],[9,3,3,2.8]]) {
        huts(p,D,homes,roofs,bricks);
        assert.ok(Math.abs(e.supply().hutGrowth.multiplier - expected) < 1e-9);
        p.points = new D(7);
        assert.ok(Math.abs(e.supply().hutGrowth.multiplier - expected) < 1e-9, 'not spare housing or population');
    }
    huts(p,D,1); const firstHutBonus = e.supply().hutGrowth.multiplier - 1;
    huts(p,D,2); const secondHutBonus = e.supply().hutGrowth.multiplier - 1 - firstHutBonus;
    assert.ok(Math.abs(secondHutBonus - firstHutBonus) < 1e-9, 'each hut adds the same 20%');
});

test('growth stacks multiplicatively with Abundance and Festival but pauses at supply and housing limits', t => {
    const {engine,p,e,D} = game(t);
    p.organization.points = new D(1);
    assert.equal(e.buyUpgrade('wattleDaub'), true);
    huts(p,D,1);
    p.food.points = new D(3.5); p.water.points = new D(3.5);
    p.organization.points=p.organization.best = new D(5); p.civ.festival.bonus = 2;
    const abundance = e.supply().abundance.multiplier;
    engine.advance(1);
    assert.ok(Math.abs(p.civ.growth - abundance * 1.2 * 2 / 12) < 1e-9);
    for (const resource of ['food','water']) {
        p[resource].points = new D(0); p.civ.growth = 0.25;
        engine.advance(1);
        assert.equal(p.civ.growth, 0.25, resource + ' pauses growth');
        p[resource].points = new D(50);
    }
    p.points = new D(11); p.civ.growth = 0.9;
    engine.advance(5);
    assert.equal(p.points.toNumber(), 12);
    assert.equal(p.civ.growth, 0);
    engine.advance(3);
    assert.equal(p.points.toNumber(), 12, 'never exceeds housing');
});

test('upgrade survives both lower prestiges while its bonus follows retained housing; higher resets clear it', t => {
    for (const resource of ['craft','organization']) {
        const {p,e,D} = game(t);
        p.organization.points = new D(1);
        assert.equal(e.buyUpgrade('wattleDaub'), true);
        huts(p,D,3); p.points = new D(16);
        assert.equal(e.prestige(resource), true);
        assert.equal(p.civ.improvements.wattleDaub, true);
        assert.equal(e.supply().hutGrowth.multiplier, 1);
        assert.equal(e.startProject('shelter-home'), true);
    }
    for (const resource of ['money','freeTime']) {
        const {p,e,D} = game(t);
        p.organization.points = p.organization.best = new D(10);
        assert.equal(e.buyUpgrade('wattleDaub'), true);
        p[resource].points = new D(resource === 'money' ? 100 : 1);
        if (resource === 'money') assert.equal(e.buySupply('speed',1), true);
        assert.equal(e.prestige(resource), true);
        assert.equal(p.civ.improvements.wattleDaub, false);
    }
});

test('codec supplies the unowned default to prior saves and preserves purchased growth across reload/chunks', t => {
    const {engine,p,e,D} = game(t);
    delete p.civ.improvements.wattleDaub;
    const previous = engine.exportPlayer();
    const old = createBalanceEngine(previous); t.after(old.dispose);
    assert.equal(old.player.civ.improvements.wattleDaub, false);
    p.civ.improvements.wattleDaub = false; p.organization.points = new D(1);
    assert.equal(e.buyUpgrade('wattleDaub'), true);
    huts(p,D,1); p.food.points = new D(100); p.water.points = new D(50);
    const loaded = createBalanceEngine(engine.exportPlayer()); t.after(loaded.dispose);
    engine.advance(24);
    for (let second = 0; second < 24; second++) loaded.advance(1);
    assert.equal(p.points.toNumber(), 7);
    assert.ok(Math.abs(p.civ.growth - 0.4) < 1e-9);
    assert.equal(engine.exportPlayer(), loaded.exportPlayer());
});
