const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

test('Houses use their own paid stack and preserve paid progress when Organization falls below eight', t => {
    const game = createBalanceEngine(undefined, {migrationMode: 'prod'});
    t.after(game.dispose);
    const p = game.player;
    const e = game.session.modRules.civilization;
    const D = p.points.constructor;
    p.civ.improvements.crafting = true;
    p.craft.points = new D(20);
    p.organization.points = p.organization.best = new D(7);
    assert.equal(e.startProject('longhouse'), false);
    p.organization.points = p.organization.best = new D(8);
    assert.equal(e.startProject('roundhouse'), false);
    assert.equal(e.projects('shelter').find(project => project.id === 'longhouse').work, 120);
    assert.equal(e.startProject('longhouse'), true);
    assert.equal(p.organization.points.toNumber(), 7);
    assert.equal(p.craft.points.toNumber(), 16);
    assert.equal(p.civ.project, 'longhouse');
    p.food.points = p.water.points = new D(100);
    game.advance(20);
    assert.equal(p.civ.equipment.longhouse, 0);
    const loaded = createBalanceEngine(game.exportPlayer(), {migrationMode: 'prod'});
    t.after(loaded.dispose);
    loaded.player.food.points = loaded.player.water.points = new D(100);
    loaded.advance(90);
    assert.equal(loaded.player.civ.equipment.longhouse, 1);
    assert.equal(loaded.player.shelter.homes, 0);
    assert.equal(loaded.player.shelter.points.toNumber(), 10);
});

test('Masonry requires Copper and irrigation unlocks at fifteen held Organization', t => {
    const game = createBalanceEngine();
    t.after(game.dispose);
    const p = game.player;
    const e = game.session.modRules.civilization;
    const D = p.points.constructor;
    p.craft.points = new D(40);
    assert.equal(e.buyUpgrade('masonry'), false);
    p.civ.improvements.copper = true;
    assert.equal(e.buyUpgrade('masonry'), true);
    assert.equal(p.craft.points.toNumber(), 0);
    p.civ.improvements.farming = true;
    p.water.points = new D(100);
    p.organization.points = new D(14); e.changePlots(1);e.setFarmers(1);e.advance(15);
    assert.equal(e.irrigate(), false);
    p.organization.points = new D(15);
    assert.equal(e.irrigate(), true);
});

test('Dry stone walls protects huts and Timber frames independently protects Houses', t => {
    const game = createBalanceEngine();
    t.after(game.dispose);
    const p = game.player;
    const e = game.session.modRules.civilization;
    const D = p.points.constructor;
    p.organization.points = p.organization.best = new D(4);
    p.points = new D(12);
    p.shelter.homes = 4;
    p.civ.equipment.longhouse = 3;
    p.shelter.points = new D(42);
    p.civ.improvements.crafting = p.civ.improvements.dryStone = true;
    assert.equal(e.prestigePreview('craft').retainedHuts, 2);
    assert.equal(e.prestigePreview('craft').retainedEquipment.longhouse, 0);
    p.civ.improvements.joinery = true;
    assert.equal(e.prestigePreview('craft').retainedEquipment.longhouse, 2);
    assert.equal(e.prestige('craft'), true);
    assert.equal(p.shelter.homes, 2);
    assert.equal(p.civ.equipment.longhouse, 2);
    assert.equal(p.shelter.points.toNumber(), 26);
});

test('Roundhouse and Domus require completed earlier tiers and their own materials', t => {
    const game = createBalanceEngine();
    t.after(game.dispose);
    const p = game.player;
    const e = game.session.modRules.civilization;
    const D = p.points.constructor;
    p.organization.points = p.organization.best = new D(12);
    p.craft.points = new D(40);
    p.civ.improvements.crafting = p.civ.improvements.copper = true;
    assert.equal(e.startProject('roundhouse'), false);
    p.civ.equipment.longhouse = 3;
    p.shelter.points = new D(26);
    assert.equal(e.startProject('roundhouse'), true);
    assert.equal(p.organization.points.toNumber(), 10);
    assert.equal(p.craft.points.toNumber(), 34);
    e.cancelProject();
    p.civ.equipment.roundhouse = 3;
    p.shelter.points = new D(56);
    assert.equal(e.startProject('domus'), false);
    p.civ.improvements.masonry = true;
    assert.equal(e.startProject('domus'), true);
    assert.equal(p.organization.points.toNumber(), 7);
    assert.equal(p.craft.points.toNumber(), 26);
    p.food.points = p.water.points = new D(100);
    game.advance(100);
    assert.equal(p.civ.equipment.domus, 1);
    assert.equal(p.shelter.points.toNumber(), 68);
});

test('Copper axes double construction speed per copy for both Huts and Houses', t => {
    const game = createBalanceEngine();
    t.after(game.dispose);
    const p = game.player;
    const e = game.session.modRules.civilization;
    const D = p.points.constructor;
    p.organization.points = p.organization.best = new D(12);
    p.craft.points = new D(20);
    p.food.points = p.water.points = new D(100);
    p.civ.improvements.crafting = p.civ.improvements.copper = true;
    p.civ.equipment.copperAxes = 2;
    for (const [id, multiplier] of [['shelter-home', 4], ['longhouse', 4], ['hunting', 1]]) {
        assert.equal(e.startProject(id), true);
        const work = p.civ.projectRequiredWork;
        game.advance(1);
        assert.equal(p.civ.projectWork, multiplier * (1 + 0.15 * p.organization.points.toNumber()), id);
        assert.equal(p.civ.projectRequiredWork, work, id + ' keeps its quoted work');
        e.cancelProject();
    }
});
