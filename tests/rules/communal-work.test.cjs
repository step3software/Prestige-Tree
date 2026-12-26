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
    p.points = new D(5);
    p.organization.points = p.organization.best = new D(7);
    for (const id of ['workSongs', 'laborerCrews', 'workQueue']) assert.equal(rules.buyUpgrade(id), false);
    p.organization.points = p.organization.best = new D(8);
    assert.equal(rules.buyUpgrade('laborerCrews'), true);
    assert.equal(p.organization.points.toNumber(), 7);
    assert.equal(rules.buyUpgrade('workSongs'), false);
    p.organization.points = p.organization.best = new D(8);
    assert.equal(rules.buyUpgrade('workSongs'), true);
    assert.equal(p.organization.points.toNumber(), 6);
    assert.equal(rules.startProject('shelter-home'), true);
    assert.equal(rules.setLaborers(6), false);
    assert.equal(rules.setLaborers(3), true);
    const work = p.civ.projectRequiredWork;
    game.advance(1);
    assert.ok(Math.abs(p.civ.projectWork - 7.125) < 1e-9);
    assert.equal(p.civ.projectRequiredWork, work);
    assert.equal(rules.setLaborers(0), true);
    const previous = p.civ.projectWork;
    game.advance(1);
    assert.equal(p.civ.projectWork, previous);
    const loaded = setup(t, game.exportPlayer());
    assert.equal(loaded.p.civ.laborers, 0);
    assert.equal(loaded.rules.setLaborers(4), true);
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

test('route upgrades reserve active and queued levels up to the current cap', t => {
    for (const id of ['gather-tools','hunt-tools']) {
        const {p, D, rules} = setup(t);
        p.organization.points = new D(12);
        assert.ok(rules.buyUpgrade('workQueue'));
        assert.ok(rules.buyProject(id));
        assert.ok(rules.buyProject(id));
        assert.ok(rules.buyProject(id));
        assert.equal(rules.buyProject(id), false);
        assert.equal(rules.node('food').projects.find(item => item.id === id).canBuild, false);
        assert.deepEqual([...p.civ.projectQueue], [id,id]);
    }
});

test('stale capped entries in a saved queue cannot block the next valid job', t => {
    const {game,p,D,rules} = setup(t);
    p.organization.points = p.organization.best = new D(12);
    assert.ok(rules.buyUpgrade('laborerCrews'));
    assert.ok(rules.buyUpgrade('workQueue'));
    p.civ.improvements.crafting = true;
    p.food.routes.gather = 3;
    p.civ.equipment['water-storage'] = 3;
    p.civ.projectQueue = ['gather-tools','gather-tools','water-storage','shelter-home'];
    assert.ok(rules.setLaborers(0));
    const loaded = setup(t, game.exportPlayer());
    loaded.game.advance(1);
    assert.equal(loaded.p.civ.project, 'shelter-home');
    assert.equal(loaded.p.civ.laborers, 1);
    assert.equal(loaded.p.food.routes.gather, 3);
    assert.equal(loaded.p.civ.equipment['water-storage'], 3);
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
    p.civ.improvements.workSongs = p.civ.improvements.constructionTools = true;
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

test('assigned Laborers stay reserved while idle, through queued jobs, completion, cancellation and reload', t => {
    const {game, p, D, rules} = setup(t);
    p.points = new D(3);p.organization.points = new D(16);
    p.food.points = p.water.points = new D(100);
    rules.buyUpgrade('laborerCrews');rules.buyUpgrade('workQueue');
    assert.equal(rules.setLaborers(3), true);
    assert.equal(rules.supply().availableWorkers, 0);
    assert.equal(rules.dispatchIfFree('gather'), false);
    assert.ok(rules.dispatch('gather'));
    assert.equal(p.civ.laborers, 2);
    assert.ok(rules.recall('gather'));
    assert.ok(rules.setLaborers(3));
    assert.equal(rules.canStartProject('shelter-home'), true, 'The job reuses its already-reserved crew');
    assert.equal(rules.buyProject('shelter-home'), true);
    assert.equal(p.civ.laborers, 3);
    const card = rules.node('shelter').projects.find(project => project.id === 'shelter-home');
    assert.equal(card.canStart, false);assert.equal(card.canBuild, true);assert.equal(card.willQueue, true);
    assert.equal(rules.buyProject('shelter-home'), true);
    assert.deepEqual([...p.civ.projectQueue], ['shelter-home']);
    for (let second = 0; second < 30; second++) {
        game.advance(1);
        assert.equal(p.civ.laborers, 3);
        assert.equal(rules.supply().availableWorkers, p.points.toNumber() - 3);
    }
    assert.equal(p.shelter.homes, 2);assert.equal(p.civ.project, '');
    const loaded = setup(t, game.exportPlayer());
    assert.equal(loaded.p.civ.laborers, 3);
    assert.equal(loaded.rules.supply().availableWorkers, loaded.p.points.toNumber() - 3);
    assert.equal(loaded.rules.startProject('shelter-home'), true);
    loaded.rules.cancelProject();
    assert.equal(loaded.p.civ.laborers, 3);
    assert.equal(loaded.rules.setLaborers(0), true);
    assert.equal(loaded.rules.supply().availableWorkers, loaded.p.points.toNumber());
});

test('main buyable queue stays FIFO, does not pay early, and respects a manual pause before payment', t => {
    const {game, p, D, rules} = setup(t);
    p.organization.points = new D(16);p.civ.improvements.crafting = true;
    rules.buyUpgrade('laborerCrews');rules.buyUpgrade('workQueue');rules.setLaborers(0);
    for (const invalid of [null, 1, {}, 'missing']) assert.equal(rules.buyProject(invalid), false);
    assert.equal(rules.buyProject('hunting'), true);
    assert.equal(rules.buyProject('digging'), true);
    assert.equal(p.craft.points.toNumber(), 0);
    game.advance(1);assert.equal(p.civ.project, '');
    assert.equal(p.civ.laborers,1);
    assert.ok(rules.setLaborers(0));
    p.craft.points = new D(2);game.advance(1);assert.equal(p.civ.project, '', 'Zero workers keeps the queue waiting');
    rules.setLaborers(2);game.advance(1);
    assert.equal(p.civ.project, 'hunting');assert.equal(p.craft.points.toNumber(), 1);
    assert.equal(p.civ.laborers, 2);
    game.advance(20);
    assert.equal(p.civ.equipment.hunting, 1);assert.equal(p.civ.equipment.digging, 1);
    assert.equal(p.craft.points.toNumber(), 0);assert.equal(p.civ.laborers, 2);
});

test('a queued job takes one returning worker and a paused active job stays paused until canceled', t => {
    const {game, p, D, rules} = setup(t);
    p.organization.points = new D(16);
    rules.buyUpgrade('laborerCrews');
    rules.buyUpgrade('workQueue');
    rules.setLaborers(0);
    assert.ok(rules.setWaterWorkers(2));
    assert.ok(rules.dispatch('water'));
    assert.ok(rules.buyProject('shelter-home'));
    game.advance(1);
    assert.equal(p.civ.laborers, 0);
    assert.equal(p.civ.project, '');
    game.advance(9);
    assert.equal(p.civ.project, 'shelter-home');
    assert.equal(p.civ.laborers, 1);
    assert.ok(rules.setLaborers(0));
    assert.ok(rules.buyProject('shelter-home'));
    game.advance(2);
    assert.equal(p.civ.projectWork, 0);
    assert.equal(p.civ.laborers, 0);
    rules.cancelProject();
    game.advance(1);
    assert.equal(p.civ.project, 'shelter-home');
    assert.equal(p.civ.laborers, 1);
});

test('a manual zero follows the unpaid queue head across reload, even with identical jobs', t => {
    const {game, p, D, rules} = setup(t);
    p.organization.points = new D(16);
    rules.buyUpgrade('laborerCrews');
    rules.buyUpgrade('workQueue');
    rules.setLaborers(0);
    assert.ok(rules.queueProject('shelter-home'));
    assert.equal(p.civ.laborers, 1);
    assert.ok(rules.setLaborers(0));
    assert.ok(rules.queueProject('shelter-home'));
    assert.ok(rules.queueProject('shelter-home'));
    assert.ok(rules.removeQueuedProject(2));
    const loaded = setup(t, game.exportPlayer());
    loaded.game.advance(2);
    assert.equal(loaded.p.civ.project, '');
    assert.equal(loaded.p.civ.laborers, 0);
    assert.ok(loaded.rules.removeQueuedProject(0));
    assert.equal(loaded.p.civ.laborers, 1);
    loaded.game.advance(1);
    assert.equal(loaded.p.civ.project, 'shelter-home');
});

test('1.08 idle placeholders migrate without stealing workers from paid jobs; active Laborers survive', t => {
    const {game, p, D, rules} = setup(t);
    p.points = new D(1);p.civ.improvements.laborerCrews = true;p.civ.laborers = 0;
    rules.dispatch('water');
    const raw = JSON.parse(atob(game.exportPlayer()));raw.version = '1.08';raw.shelter.points = '0';raw.civ.laborers = 1;
    const loaded = setup(t, btoa(JSON.stringify(raw)));
    assert.equal(loaded.p.civ.laborers, 0);
    assert.equal(loaded.p.civ.actions.water.workers, 1);
    assert.equal(loaded.p.civ.actions.water.remaining, 10);
    assert.equal(loaded.rules.supply().availableWorkers, 0);

    const active = setup(t);active.p.points = new active.D(3);active.p.organization.points = new active.D(16);
    active.p.civ.improvements.laborerCrews = true;active.p.civ.laborers = 3;
    active.rules.startProject('shelter-home');
    const paid = JSON.parse(atob(active.game.exportPlayer()));paid.version = '1.08';paid.shelter.points = '0';
    const restored = setup(t, btoa(JSON.stringify(paid)));
    assert.equal(restored.p.civ.laborers, 3);
    assert.equal(restored.p.civ.projectRequiredWork, active.p.civ.projectRequiredWork);
    restored.game.advance(10);assert.equal(restored.p.civ.laborers, 3);
});
