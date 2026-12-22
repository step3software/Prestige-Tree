const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t) {
    const engine = createBalanceEngine(); t.after(engine.dispose);
    const p = engine.player, rules = engine.session.modRules.civilization, D = p.points.constructor;
    p.organization.points = new D(10); p.craft.points = new D(100); p.civ.fire = 10;
    const views = resource => resource === 'fire' ? rules.summary().cookingVessels : rules.node(resource).projects;
    return {engine, p, rules, D, views};
}

test('locked unbuilt families are hidden even when a later material has been learned', t => {
    const {p, rules, views} = game(t);
    p.civ.improvements.clay = true;
    assert.equal(views('water').some(project => project.id === 'water-storage'), false);
    assert.equal(views('food').some(project => project.id === 'foodBaskets'), false);
    assert.equal(rules.startProject('water-storage'), false);
    p.civ.improvements.clay = false; p.civ.improvements.copper = true;
    assert.deepEqual(views('fire'), []);
    assert.equal(views('water').some(project => ['pipes', 'copperPipes'].includes(project.id)), false);
    assert.equal(views('food').some(project => project.id === 'sickles'), false);
    p.civ.improvements.crafting = true; p.civ.trade.active.slots = 2;
    p.civ.equipment['water-storage'] = 3;
    const expanded = views('water').find(project => project.id === 'water-storage');
    assert.equal(expanded.level, 3); assert.equal(expanded.maxLevel, 5); assert.equal(expanded.canStart, true);
});

test('locked next equipment tiers retain built levels until an available purchase replaces them', t => {
    for (const [resource, built, next, material] of [
        ['food', 'foodBaskets', 'foodJars', 'clay'],
        ['water', 'water-storage', 'jars', 'clay'],
        ['fire', 'clayPots', 'copperPots', 'copper'],
        ['water', 'pipes', 'copperPipes', 'copper'],
    ]) {
        const {engine, p, rules, views} = game(t);
        p.civ.improvements.crafting = true;
        if (material === 'copper') p.civ.improvements.clay = true;
        p.civ.equipment[built] = 3;
        const before = engine.exportPlayer();
        const retained = views(resource).find(project => project.id === built);
        assert.equal(retained.level, 3); assert.equal(retained.canStart, false);
        assert.equal(views(resource).some(project => project.id === next), false);
        assert.equal(engine.exportPlayer(), before, 'Reading display state does not change the saved settlement');
        assert.equal(rules.startProject(next), false);
        p.civ.improvements[material] = true;
        if (next === 'copperPipes') {
            assert.equal(views(resource).some(project => project.id === next), false);
            assert.equal(views(resource).find(project => project.id === built).level, 3);
            p.civ.improvements.gravity = true;
        }
        assert.equal(views(resource).some(project => project.id === built), false);
        assert.equal(views(resource).find(project => project.id === next).canStart, true);
        assert.equal(rules.startProject(next), true);
        assert.equal(views(resource).find(project => project.id === next).canStart, false, 'Busy purchases stay visible');
        engine.advance(Math.ceil(p.civ.projectRequiredWork));
        assert.equal(views(resource).find(project => project.id === next).level, 1);
        p.civ.equipment[next] = 3;
        assert.equal(views(resource).find(project => project.id === next).canStart, false);
        assert.equal(views(resource).find(project => project.id === next).level, 3);
    }
});

test('housing retains the current built tier and hides the next material requirement', t => {
    const {p, rules, views, D} = game(t);
    p.shelter.homes = 3; p.shelter.points = new D(12);
    let housing = views('shelter').find(project => project.id === 'shelter-home');
    assert.equal(housing.tier, 'basic'); assert.equal(housing.level, 3); assert.equal(housing.canStart, false);
    p.civ.improvements.crafting = true;
    housing = views('shelter').find(project => project.id === 'shelter-home');
    assert.equal(housing.tier, 'roofs'); assert.equal(housing.canStart, true);
    p.shelter.homes = 6; p.shelter.points = new D(27); p.civ.equipment.roofs = 3;
    housing = views('shelter').find(project => project.id === 'shelter-home');
    assert.equal(housing.tier, 'roofs'); assert.equal(housing.level, 3); assert.equal(housing.canStart, false);
    assert.equal(rules.startProject('shelter-home'), false);
});
