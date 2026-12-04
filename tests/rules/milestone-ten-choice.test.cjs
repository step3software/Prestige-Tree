const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');
const {simulate} = require('../../scripts/balance/simulate.cjs');

function game(t, save, migrationMode) {
    const engine = createBalanceEngine(save, {migrationMode});
    t.after(engine.dispose);
    return {engine, p: engine.player, e: engine.session.modRules.civilization, D: engine.player.points.constructor};
}

test('only earned milestone ten offers a choice; rejected and repeated choices change nothing', t => {
    const {p, e, D} = game(t);
    p.organization.total = new D(100);
    p.organization.points = new D(9);
    assert.equal(e.summary().branchChoice.available, false);
    for (const id of ['money', 'freeTime', 'education', '', null]) {
        const before = JSON.stringify(p);
        assert.equal(e.chooseBranch(id), false);
        assert.equal(JSON.stringify(p), before);
    }
    p.organization.best = new D(10);
    p.organization.points = new D(2);
    assert.equal(e.summary().branchChoice.available, true, 'spending does not remove the earned opportunity');
    assert.equal(e.chooseBranch('money'), true);
    assert.equal(e.node('money').name, 'Trade');
    assert.equal(e.node('money').unit, 'Money');
    assert.equal(e.node('money').unlocked, true);
    assert.equal(e.node('freeTime').unlocked, false);
    assert.equal(p.organization.points.toNumber(), 2, 'choosing does not spend Organization');
    const selected = JSON.stringify(p);
    for (const id of ['money', 'freeTime']) {
        assert.equal(e.chooseBranch(id), false);
        assert.equal(JSON.stringify(p), selected);
    }
});

test('earning milestone ten offers both branches without selecting one automatically', t => {
    const {p, e, D} = game(t);
    p.organization.points = new D(9);
    p.organization.best = new D(9);
    p.organization.total = new D(9);
    p.points = new D(44);
    assert.equal(e.prestige('organization'), true);
    assert.equal(p.civ.tierThreeChoice, '');
    assert.equal(e.summary().branchChoice.available, true);
    for (const id of ['money', 'freeTime']) assert.equal(e.node(id).unlocked, false);
});

test('each choice and its selected tab survive both lower prestiges, spending, reload and offline advancement', t => {
    for (const choice of ['money', 'freeTime']) {
        const {engine, p, e, D} = game(t);
        p.organization.points = p.organization.best = p.organization.total = new D(10);
        p.points = new D(48);
        assert.equal(e.chooseBranch(choice), true);
        p.tab = choice;
        const loaded = game(t, engine.exportPlayer());
        assert.equal(loaded.p.tab, choice, 'candidate visibility uses the candidate save, not the old live player');
        assert.equal(loaded.p.civ.tierThreeChoice, choice);
        assert.deepEqual(loaded.e.summary().nodes.filter(n => n.tier === 2).map(n => n.id), [choice]);
        for (const prestige of ['craft', 'organization']) {
            loaded.p.points = new D(48);
            assert.equal(loaded.e.prestige(prestige), true);
            assert.equal(loaded.p.civ.tierThreeChoice, choice);
        }
        loaded.p.organization.points = new D(0);
        loaded.engine.advance(60);
        assert.equal(loaded.e.summary().branchChoice.available, false);
        assert.equal(loaded.e.chooseBranch(choice === 'money' ? 'freeTime' : 'money'), false);
        game(t, loaded.engine.exportPlayer());
    }
});

test('older milestone-ten saves receive an unchosen opportunity without converting hidden balances or unlock flags', t => {
    const {engine, p, D} = game(t);
    p.organization.points = p.organization.best = p.organization.total = new D(10);
    const raw = JSON.parse(atob(engine.exportPlayer()));
    delete raw.civ.tierThreeChoice;
    raw.money.unlocked = raw.freeTime.unlocked = true;
    raw.money.points = '7'; raw.freeTime.points = '4'; raw.tab = 'money';
    for (const mode of ['dev', 'prod']) {
        const {engine: loaded, p: restored, e} = game(t, btoa(JSON.stringify(raw)), mode);
        assert.equal(restored.civ.tierThreeChoice, '');
        assert.equal(restored.money.points.toNumber(), 7);
        assert.equal(restored.freeTime.points.toNumber(), 4);
        assert.equal(restored.tab, 'food');
        assert.equal(e.summary().branchChoice.available, true);
        assert.deepEqual(e.summary().nodes.filter(n => n.tier === 2), []);
        const malformed = structuredClone(raw);
        malformed.money.unlocked = 'yes';
        const saved = loaded.exportPlayer();
        const rejected = loaded.session.loadPlayer(btoa(JSON.stringify(malformed)));
        assert.equal(rejected.ok, false, 'the cutover must not conceal malformed historical flags');
        assert.equal(loaded.player, restored);
        assert.equal(loaded.exportPlayer(), saved);
    }
});

test('malformed choices reject atomically and a fresh settlement has no selection', t => {
    const {engine, p} = game(t);
    assert.equal(p.civ.tierThreeChoice, '');
    const original = engine.exportPlayer();
    for (const choice of ['education', 'money', 'freeTime', 1, null]) {
        const raw = JSON.parse(atob(original));
        raw.civ.tierThreeChoice = choice;
        if (choice === 'money' || choice === 'freeTime') raw[choice].unlocked = true;
        const result = engine.session.loadPlayer(btoa(JSON.stringify(raw)));
        assert.equal(result.ok, false, 'unknown choice or choice before milestone ten');
        assert.equal(engine.player, p);
        assert.equal(engine.exportPlayer(), original);
    }
});

test('legal fresh active and regular settlements reach the choice and can select either branch without grants', t => {
    for (const strategy of ['active-balanced', 'regular']) {
        const run = simulate({strategy, horizonSeconds: 14400});
        assert.equal(run.status, 'endgame');
        for (const id of ['money', 'freeTime']) {
            const {engine, e} = game(t, run.checkpoint);
            assert.equal(e.summary().branchChoice.available, true);
            assert.equal(e.chooseBranch(id), true);
            assert.deepEqual(e.summary().nodes.filter(n => n.tier === 2).map(n => n.id), [id]);
            engine.exportPlayer();
        }
    }
});
