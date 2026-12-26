const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

test('Dancing firelight unlocks with Fire, charges exactly one Fire and follows live fuel', t => {
    const engine = createBalanceEngine(); t.after(engine.dispose);
    const p = engine.player, D = p.points.constructor, e = engine.session.modRules.civilization;
    p.civ.fire = 1; p.organization.points = new D(2);
    assert.equal(e.buyUpgrade('dancingFirelight'), false);
    p.organization.points = new D(3); p.civ.fire = 0.99;
    assert.equal(e.buyUpgrade('dancingFirelight'), false);
    assert.equal(p.civ.fire, 0.99);
    p.civ.fire = 1;
    assert.equal(e.buyUpgrade('dancingFirelight'), true);
    assert.equal(p.civ.fire, 0);
    assert.equal(e.buyUpgrade('dancingFirelight'), false);
    for (const [fire, expected] of [[0,1],[1,1.25],[4,1.5],[9,1.75],[25,1+0.25*Math.sqrt(10)]]) {
        p.civ.fire = fire;
        assert.equal(e.supply().firelightGrowth.multiplier, expected);
    }
    p.civ.fire = 4;
    const loaded = createBalanceEngine(engine.exportPlayer()); t.after(loaded.dispose);
    assert.equal(loaded.player.civ.improvements.dancingFirelight, true);
    assert.equal(loaded.session.modRules.civilization.supply().firelightGrowth.multiplier, 1.5);
});

test('both growth upgrades multiply and Fire spending lowers only the firelight bonus', t => {
    const engine = createBalanceEngine(); t.after(engine.dispose);
    const p = engine.player, D = p.points.constructor, e = engine.session.modRules.civilization;
    p.organization.points = new D(3); p.craft.points = new D(3); p.civ.fire = 6;
    assert.equal(e.buyUpgrade('chimneys'), true);
    assert.equal(e.buyUpgrade('dancingFirelight'), true);
    p.shelter.homes = 2; p.shelter.points = new D(8);
    p.food.points = p.water.points = new D(50);
    engine.advance(1);
    assert.ok(Math.abs(p.civ.growth - 1.5 * (1 + 0.2 * Math.sqrt(2)) * (1 + 0.25 * Math.sqrt(4 - 16 / 3600)) / 12) < 1e-9);
    assert.ok(e.supply().firelightGrowth.multiplier < 1.5, 'natural burnout updates the next tick');
    p.civ.fire = 3;
    assert.equal(e.buyUpgrade('hearth'), true);
    assert.equal(e.supply().firelightGrowth.multiplier, 1);
    assert.equal(e.supply().hutGrowth.multiplier, 1 + 0.2 * Math.sqrt(2));
    p.food.points = new D(0); const progress = p.civ.growth;
    engine.advance(1); assert.equal(p.civ.growth, progress);
    p.points = new D(e.organizationPopulationRequirement());
    assert.equal(e.prestige('organization'), true);
    assert.equal(p.civ.improvements.dancingFirelight, true);
    assert.equal(e.supply().firelightGrowth.multiplier, 1);
});
