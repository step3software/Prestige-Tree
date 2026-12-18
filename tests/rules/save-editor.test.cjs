const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createRuntime} = require('../support/game-runtime.cjs');

function game(t) {
    const r = createRuntime({bridge:false});
    t.after(() => { r.run('gameUI.session.dispose()'); r.dispose(); });
    r.run(`gameUI.commands.load();
        var s = gameUI.session, p = s.saveState.player, commands = s.saveCommands;
        s.saveState.allSaves.spare = commands.getStartPlayer();
        p.civ.festival.earned = 2;
        p.freeTime.points = new Decimal(3);
        gameUI.commands.save();`);
    return r;
}

test('editor updates only the current settlement and preserves unrelated progress', t => {
    const r = game(t);
    const read = () => JSON.parse(atob(r.data.get('civ-prestige-tree')));
    const before = read();
    r.run('p.food.points = new Decimal(71)');
    const changes = {population: 44, water: 1200, craft: 11, organization: 20, fire: 5.5,
        money: 10000, freeTime: 1, study: 30, math: 10, writing: 20, science: 5,
        basic: 2, roofs: 1, bricks: 1, longhouse: 1, roundhouse: 1, domus: 1, education: 3, culture: 4};
    assert.equal(r.run('commands.saveResourceEdits(' + JSON.stringify(changes) + ')'), '');
    assert.equal(r.io.reloads, 1);
    const saved = read();
    assert.deepEqual(saved.spare, before.spare);
    assert.equal(saved.set, before.set);
    const p = saved[saved.set];
    assert.equal(p.food.points, '71');
    assert.equal(p.organization.best, '20');
    assert.equal(p.organization.total, '20');
    assert.equal(p.shelter.points, '51');
    assert.equal(p.civ.school.founded, true);
    assert.equal(p.civ.festival.earned, 1);
    assert.equal(p.civ.improvements.crafting, true);
    assert.equal(p.civ.improvements.masonry, true);
    assert.equal(r.run('commands.saveCodec().decodePlayer(s.saveState.player).ok'), true);
    const values = JSON.parse(r.run('JSON.stringify(s.modRules.civilization.resourceEditor().values)'));
    assert.deepEqual(values, {...changes, food:71});
});

test('invalid changes and failed writes leave the live game and storage untouched', t => {
    const r = game(t), bytes = r.data.get('civ-prestige-tree');
    for (const edits of ['{}', '{food:123, water:-1}', '{fire:Infinity}', '{craft:NaN}', '{food:""}',
        '{study:0.5}', '{population:0}', '{organization:1.1}', '{bogus:10}', '{shelter:20}']) {
        assert.ok(r.run('commands.saveResourceEdits(' + edits + ')'));
    }
    r.io.storageError = true;
    assert.ok(r.run('commands.saveResourceEdits({population:100})'));
    assert.equal(r.run('p === s.saveState.player && p.points.eq(2) && p.food.points.eq(10)'), true);
    assert.equal(r.io.reloads, 0);
    assert.equal(r.data.get('civ-prestige-tree'), bytes);
});

test('granting Time cannot complete a Festival and lowering a balance keeps its history', t => {
    const r = game(t);
    assert.equal(r.run('commands.saveResourceEdits({freeTime:100, food:0})'), '');
    assert.equal(r.run('s.saveState.player.civ.festival.earned'), 2);
    assert.equal(r.run('s.saveState.player.food.points.toNumber()'), 0);
});
