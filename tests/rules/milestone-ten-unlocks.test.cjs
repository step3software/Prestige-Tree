const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t, save, migrationMode) {
    const engine = createBalanceEngine(save, {migrationMode});
    t.after(engine.dispose);
    return {engine, p: engine.player, e: engine.session.modRules.civilization, D: engine.player.points.constructor};
}

test('the actual tenth Organization prestige automatically reveals both nodes, with no selection command', t => {
    const {p, e, D} = game(t);
    p.organization.points = p.organization.best = new D(9);
    p.organization.total = new D(100);
    for (const id of ['money', 'freeTime']) assert.equal(e.node(id).unlocked, false);
    assert.equal(e.chooseBranch, undefined);
    assert.equal(Object.hasOwn(p.civ, 'tierThreeChoice'), false);
    p.points = new D(44);
    assert.equal(e.prestige('organization'), true);
    assert.equal(p.organization.points.toNumber(), 10);
    for (const id of ['money', 'freeTime']) assert.equal(e.node(id).unlocked, true);
    assert.equal(e.node('education').unlocked, false);
    assert.equal(e.node('culture').unlocked, false);
});

for (const first of ['money', 'freeTime']) {
    test(`${first} stays unlocked after prestige; the other requires earning milestone ten again`, t => {
        const {engine, p, e, D} = game(t);
        p.organization.points = p.organization.best = p.organization.total = new D(9);
        p.points = new D(44);
        assert.equal(e.prestige('organization'), true);
        p.organization.points = new D(0);
        p.points = new D(12);
        assert.equal(e.prestige('craft'), true);
        p.money.points = new D(20);
        p.freeTime.points = new D(4);
        assert.equal(e.buySupply('speed'), true);
        const other = first === 'money' ? 'freeTime' : 'money';
        assert.equal(e.prestige(first), true);
        assert.equal(p.organization.best.toNumber(), 0);
        assert.equal(e.node(first).unlocked, true);
        assert.equal(e.node(other).unlocked, false);
        const loaded = game(t, engine.exportPlayer());
        assert.equal(loaded.e.node(first).unlocked, true);
        assert.equal(loaded.e.node(other).unlocked, false);
        if (other === 'freeTime') {
            const time = loaded.p.freeTime.points.toString();
            loaded.e.advance(1);
            assert.equal(loaded.p.freeTime.points.toString(), time, 'inaccessible Time does not accrue');
        } else {
            assert.equal(loaded.e.sendCaravan(), false);
            assert.equal(loaded.e.buySupply('speed'), false);
        }
        const locked = JSON.stringify(loaded.p);
        assert.equal(loaded.e.prestige(other), false);
        assert.equal(JSON.stringify(loaded.p), locked);
        loaded.p.organization.points = loaded.p.organization.best = loaded.p.organization.total = new loaded.D(9);
        loaded.p.points = new loaded.D(44);
        assert.equal(loaded.e.prestige('organization'), true);
        assert.equal(loaded.e.node(other).unlocked, true);
        assert.equal(loaded.e.prestige(other), true);
        for (const id of ['money', 'freeTime']) assert.equal(loaded.e.node(id).unlocked, true);
        assert.equal(loaded.p.civ.trade.runs, 1);
        assert.equal(loaded.p.civ.festival.runs, 1);
        assert.equal(Object.hasOwn(loaded.p.civ, 'tierThreeChoice'), false);
    });
}

test('historical saves derive access from earned milestone ten and actual prestige counts under either save policy', t => {
    const {engine} = game(t);
    const base = JSON.parse(Buffer.from(engine.exportPlayer(), 'base64').toString());
    for (const migrationMode of ['dev', 'prod']) for (const source of ['earned', 'money', 'freeTime', 'unprestiged']) {
        const raw = structuredClone(base);
        raw.version = '0.98';
        raw.civ.tierThreeChoice = source === 'earned' ? '' : source === 'unprestiged' ? 'money' : source;
        raw.civ.tierThreeUnlocked = {money: ['money', 'unprestiged'].includes(source), freeTime: source === 'freeTime'};
        raw.money.unlocked = source === 'money';
        raw.freeTime.unlocked = source === 'freeTime';
        if (source === 'earned') raw.organization.best = '10';
        if (source === 'money') raw.civ.trade.runs = 1;
        if (source === 'freeTime') raw.civ.festival.runs = 1;
        const loaded = game(t, Buffer.from(JSON.stringify(raw)).toString('base64'), migrationMode);
        for (const id of ['money', 'freeTime']) assert.equal(loaded.e.node(id).unlocked, source === 'earned' || source === id);
        assert.equal(loaded.p.civ.trade.runs, source === 'money' ? 1 : 0);
        assert.equal(loaded.p.civ.festival.bonus, 1);
        assert.equal(Object.hasOwn(loaded.p.civ, 'tierThreeChoice'), false);
    }
});

test('hidden historical balances do not unlock early and malformed current discovery rejects atomically', t => {
    const {engine, p} = game(t);
    const before = engine.exportPlayer();
    const raw = JSON.parse(Buffer.from(before, 'base64').toString());
    raw.version = '0.97';
    delete raw.civ.tierThreeUnlocked;
    raw.money.points = '50';
    raw.money.unlocked = true;
    const loaded = game(t, Buffer.from(JSON.stringify(raw)).toString('base64'));
    assert.equal(loaded.e.node('money').unlocked, false);
    assert.equal(loaded.p.money.points.toNumber(), 50);
    for (const mutation of [r => r.civ.trade.runs = -1, r => r.civ.festival.runs = 0.5]) {
        const invalid = JSON.parse(Buffer.from(before, 'base64').toString());
        mutation(invalid);
        assert.equal(engine.session.saveCommands.saveCodec().decodePlayer(invalid).ok, false);
    }
    assert.equal(engine.player, p);
    assert.equal(engine.exportPlayer(), before);
});

test('challenges require a first Festival without consuming Time on rejected entry', t => {
    const {p, e, D} = game(t);
    p.organization.points = p.organization.best = p.organization.total = new D(9);
    p.points = new D(44);
    e.prestige('organization');
    p.freeTime.points = new D(4);
    const before = JSON.stringify(p);
    assert.equal(e.startFestivalChallenge('spring'), false);
    assert.equal(JSON.stringify(p), before);
    assert.equal(e.summary().festival.targets[0].requirement, 'Hold a first Festival');
    assert.equal(e.prestige('freeTime'), true);
    assert.equal(e.startFestivalChallenge('spring'), true);
});
