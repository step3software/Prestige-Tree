const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function setup(t, save) {
    const game = createBalanceEngine(save, {migrationMode: 'prod'});
    t.after(game.dispose);
    return {game, p: game.player, D: game.player.points.constructor, rules: game.session.modRules.civilization};
}

test('Communal labor upgrades spend Organization and multiply the work of assigned workers', t => {
    const {game, p, D, rules} = setup(t);
    p.organization.points = p.organization.best = new D(7);
    for (const id of ['workSongs', 'builderCrews', 'workQueue']) assert.equal(rules.buyUpgrade(id), false);
    p.organization.points = p.organization.best = new D(8);
    assert.equal(rules.buyUpgrade('builderCrews'), true);
    assert.equal(p.organization.points.toNumber(), 7);
    assert.equal(rules.buyUpgrade('workSongs'), false);
    p.organization.points = p.organization.best = new D(8);
    assert.equal(rules.buyUpgrade('workSongs'), true);
    assert.equal(p.organization.points.toNumber(), 6);
    assert.equal(rules.startProject('shelter-home'), true);
    assert.equal(rules.setProjectWorkers(6), false);
    assert.equal(rules.setProjectWorkers(3), true);
    const work = p.civ.projectRequiredWork;
    game.advance(1);
    assert.ok(Math.abs(p.civ.projectWork - 7.125) < 1e-9);
    assert.equal(p.civ.projectRequiredWork, work);
    assert.equal(rules.setProjectWorkers(0), true);
    const previous = p.civ.projectWork;
    game.advance(1);
    assert.equal(p.civ.projectWork, previous);
    const loaded = setup(t, game.exportPlayer());
    assert.equal(loaded.p.civ.projectWorkers, 0);
    assert.equal(loaded.rules.setProjectWorkers(4), true);
});

test('the buyable queue survives reload, waits for payment and starts in order', t => {
    const {game, p, D, rules} = setup(t);
    p.organization.points = p.organization.best = new D(8);
    p.civ.improvements.crafting = true;
    p.food.points = p.water.points = new D(100);
    assert.equal(rules.buyUpgrade('workQueue'), true);
    assert.equal(p.organization.points.toNumber(), 5);
    assert.equal(rules.queueProject('roofs'), false);
    assert.equal(rules.queueProject('hunting'), true);
    assert.equal(rules.queueProject('digging'), true);
    assert.equal(rules.queueProject('shelter-home'), true);
    assert.equal(rules.removeQueuedProject(2), true);
    assert.equal(p.craft.points.toNumber(), 0);
    game.advance(1);
    assert.equal(p.civ.project, '');
    const loaded = setup(t, game.exportPlayer());
    assert.deepEqual([...loaded.p.civ.projectQueue], ['hunting', 'digging']);
    loaded.p.craft.points = new D(2);
    loaded.game.advance(1);
    assert.equal(loaded.p.civ.project, 'hunting');
    assert.equal(loaded.p.craft.points.toNumber(), 1);
    loaded.game.advance(10);
    assert.equal(loaded.p.civ.equipment.hunting, 1);
    assert.equal(loaded.p.civ.project, 'digging');
    assert.equal(loaded.p.craft.points.toNumber(), 0);
    assert.equal(loaded.p.civ.projectQueue.length, 0);
});

test('pending buyables respect the five-job limit and clear without charging on prestige', t => {
    const {p, D, rules} = setup(t);
    p.organization.points = p.organization.best = new D(8);
    p.points = new D(12);
    p.civ.improvements.crafting = true;
    assert.equal(rules.buyUpgrade('workQueue'), true);
    for (const id of ['hunting', 'digging', 'shelter-home', 'gather-tools', 'hunt-tools']) {
        assert.equal(rules.queueProject(id), true, id);
    }
    assert.equal(rules.queueProject('hunting'), false);
    assert.equal(rules.prestigePreview('craft').resetText.includes('queued buyables'), true);
    assert.equal(rules.prestige('craft'), true);
    assert.equal(p.civ.projectQueue.length, 0);
    assert.equal(p.civ.equipment.hunting, 0);
    assert.equal(p.civ.improvements.workQueue, true);
});

test('general Work speed applies to tools while construction modifiers apply only to housing', t => {
    const {game, p, D, rules} = setup(t);
    p.organization.points = p.organization.best = new D(12);
    p.craft.points = new D(30);
    p.food.points = p.water.points = new D(100);
    p.civ.improvements.crafting = p.civ.improvements.copper = true;
    p.civ.improvements.workSongs = p.civ.improvements.builderTools = true;
    p.civ.equipment.copperAxes = 1;
    p.civ.festival.challenge = 'spring';
    const cases = [
        ['hunting', 12, 1],
        ['shelter-home', 32, 4],
        ['longhouse', 240, 4],
    ];
    for (const [id, work, constructionMultiplier] of cases) {
        assert.equal(rules.startProject(id), true);
        assert.equal(p.civ.projectRequiredWork, work, id + ' quoted Work');
        game.advance(1);
        const workSpeed = (1 + 0.15 * p.organization.points.toNumber()) * 1.25;
        assert.equal(p.civ.projectWork, workSpeed * constructionMultiplier, id + ' Work per second');
        rules.cancelProject();
    }
});
