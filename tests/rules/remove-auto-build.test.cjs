const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t, save) {
    const engine = createBalanceEngine(save);
    t.after(engine.dispose);
    return {engine, p: engine.player, e: engine.session.modRules.civilization, D: engine.player.points.constructor};
}

test('milestone ten never spends Craft or starts equipment from a retired enabled auto-build toggle', t => {
    const {engine, p, e, D} = game(t);
    p.civ.improvements.crafting = true;
    p.civ.autoBuild = true;
    p.craft.points = new D(20);
    p.organization.points = new D(10);
    p.organization.best = new D(10);
    p.organization.total = new D(10);
    const equipment = {...p.civ.equipment};
    engine.advance(10);
    assert.equal(p.civ.project, '');
    assert.equal(p.craft.points.toNumber(), 20);
    assert.deepEqual(p.civ.equipment, equipment);
    assert.equal(Object.hasOwn(e.summary(), 'autoAvailable'), false);
    assert.doesNotMatch(e.organizationMilestones().at(-1).reward, /auto.build/i);
    assert.equal(e.prestigePreview('craft').kept['shelter-home'], true);
});

test('dev save reload drops the retired toggle while preserving paid construction and manual control', t => {
    const {engine, p, e, D} = game(t);
    p.civ.improvements.crafting = true;
    p.craft.points = new D(20);
    p.organization.points = new D(10);
    p.organization.best = new D(10);
    assert.equal(e.startProject('foodBaskets'), true);
    const raw = JSON.parse(atob(engine.exportPlayer()));
    raw.civ.autoBuild = true;
    const {engine: loaded, p: restored, e: rules} = game(t, btoa(JSON.stringify(raw)));
    assert.equal(Object.hasOwn(restored.civ, 'autoBuild'), false);
    assert.equal(restored.civ.project, p.civ.project);
    assert.equal(restored.civ.projectWork, p.civ.projectWork);
    assert.equal(restored.craft.points.toString(), p.craft.points.toString());
    loaded.advance(30);
    assert.equal(restored.civ.equipment.foodBaskets, 1);
    assert.equal(restored.civ.project, '');
    assert.equal(rules.startProject('foodBaskets'), true);
    assert.equal(Object.hasOwn(JSON.parse(atob(loaded.exportPlayer())).civ, 'autoBuild'), false);
});
