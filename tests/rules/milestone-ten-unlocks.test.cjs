const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t, save, migrationMode) {
    const engine = createBalanceEngine(save, {migrationMode});
    t.after(engine.dispose);
    if (!save) engine.player.civ.trade.unlocks = {depot: false, retention: false, slots: true, speed: true};
    return {engine, p: engine.player, e: engine.session.modRules.civilization, D: engine.player.points.constructor};
}

test('the actual tenth Organization prestige automatically reveals both nodes, with no selection command', t => {
    const {p, e, D} = game(t);
    p.organization.points = p.organization.best = new D(9);
    p.organization.total = new D(100);
    for (const id of ['money', 'freeTime']) assert.equal(e.node(id).runAvailable, false);
    assert.equal(e.startFestivalChallenge('spring'), false, 'Time is still hidden');
    assert.equal(e.chooseBranch, undefined);
    assert.equal(Object.hasOwn(p.civ, 'tierThreeChoice'), false);
    p.points = new D(44);
    assert.equal(e.prestige('organization'), true);
    assert.equal(p.organization.points.toNumber(), 10);
    for (const id of ['money', 'freeTime']) assert.equal(e.node(id).runAvailable, true);
    assert.equal(e.node('education').unlocked, false);
    assert.equal(e.node('culture').unlocked, false);
});

function visibleBranches(e) {
    return e.summary().nodes.map(node => node.id).filter(id => id === 'money' || id === 'freeTime');
}

for (const selected of ['money', 'freeTime']) {
    test('balances alone cannot keep ' + selected + ' open below milestone ten', t => {
        const {engine, p, e, D} = game(t);
        p.organization.points = new D(10);
        p.money.points = new D(7);
        e.advance(1);
        const time = p.freeTime.points.toNumber();
        assert.ok(time > 0 && time < 1);
        p.tab = selected;
        assert.ok(e.buyUpgrade('laborerCrews'));
        assert.equal(p.organization.points.toNumber(), 9);
        assert.deepEqual(visibleBranches(e), []);
        assert.equal(p.tab, 'food');
        const loaded = game(t, engine.exportPlayer());
        assert.deepEqual(visibleBranches(loaded.e), []);
        loaded.p.organization.points = new loaded.D(10);
        assert.deepEqual(visibleBranches(loaded.e), ['money', 'freeTime']);
        assert.equal(loaded.p.money.points.toNumber(), 7);
        assert.equal(loaded.p.freeTime.points.toNumber(), time);
    });
}

test('only the active branch remains visible during rebuilding', t => {
    const {p, e, D} = game(t);
    p.organization.points = new D(10);
    p.food.points = new D(300);
    assert.ok(e.sendCaravan());
    p.tab = 'money';
    assert.ok(e.buyUpgrade('laborerCrews'));
    assert.deepEqual(visibleBranches(e), ['money']);
    e.advance(30);
    assert.ok(p.money.points.gt(0));
    assert.deepEqual(visibleBranches(e), []);
    assert.equal(p.tab, 'food');
    p.organization.points = new D(10);
    assert.ok(e.startFestivalChallenge('spring'));
    assert.deepEqual(visibleBranches(e), ['freeTime']);
});

for (const first of ['money', 'freeTime']) {
    test(`${first} prestige relocks both actions while retained progress remains visible`, t => {
        const {engine, p, e, D} = game(t);
        p.organization.points = p.organization.best = p.organization.total = new D(9);
        p.points = new D(44);
        assert.equal(e.prestige('organization'), true);
        p.organization.points = new D(10);
        p.points = new D(12);
        assert.equal(e.prestige('craft'), true);
        p.money.points = new D(20);
        p.civ.festival.runs = 1;
        p.civ.festival.levels.spring = 1;
        p.freeTime.points = new D(4);
        assert.equal(e.buySupply('speed'), true);
        const other = first === 'money' ? 'freeTime' : 'money';
        assert.equal(e.prestige(first), true);
        assert.equal(p.organization.best.toNumber(), 0);
        assert.equal(e.node(first).runAvailable, false);
        assert.equal(e.node(other).runAvailable, false);
        for (const id of ['money', 'freeTime']) assert.ok(e.summary().nodes.some(node => node.id === id));
        p.tab = first;
        const loaded = game(t, engine.exportPlayer());
        assert.equal(loaded.e.node(first).runAvailable, false);
        assert.equal(loaded.e.node(other).runAvailable, false);
        assert.equal(loaded.p.tab, first, 'reload keeps a selected locked node with retained progress');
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
        assert.equal(loaded.e.node(other).runAvailable, true);
        assert.equal(loaded.e.prestige(other), true);
        for (const id of ['money', 'freeTime']) assert.equal(loaded.e.node(id).runAvailable, false);
        assert.equal(loaded.p.civ.trade.runs, 1);
        assert.equal(loaded.p.civ.festival.runs, 2);
        assert.equal(Object.hasOwn(loaded.p.civ, 'tierThreeChoice'), false);
    });
}

test('historical saves require milestone ten for actions and retain prestiged nodes under either save policy', t => {
    const {engine} = game(t);
    const base = JSON.parse(Buffer.from(engine.exportPlayer(), 'base64').toString());
    for (const migrationMode of ['dev', 'prod']) for (const source of ['earned', 'money', 'freeTime', 'unprestiged']) {
        const raw = structuredClone(base);
        raw.shelter.points=String(Number(raw.shelter.points)-2+8);raw.version = '0.98';raw.civ.trade.repeat=false;
        raw.civ.tierThreeChoice = source === 'earned' ? '' : source === 'unprestiged' ? 'money' : source;
        raw.civ.tierThreeUnlocked = {money: ['money', 'unprestiged'].includes(source), freeTime: source === 'freeTime'};
        raw.money.unlocked = source === 'money';
        raw.freeTime.unlocked = source === 'freeTime';
        if (source === 'earned') raw.organization.points = raw.organization.best = '10';
        if (source === 'money') raw.civ.trade.runs = 1;
        if (source === 'freeTime') raw.civ.festival.runs = 1;
        const loaded = game(t, Buffer.from(JSON.stringify(raw)).toString('base64'), migrationMode);
        for (const id of ['money', 'freeTime']) {
            assert.equal(loaded.e.node(id).runAvailable, source === 'earned');
            assert.equal(loaded.e.summary().nodes.some(node => node.id === id), source === 'earned' || source === id);
        }
        assert.equal(loaded.p.civ.trade.runs, source === 'money' ? 1 : 0);
        assert.equal(loaded.p.civ.festival.bonus, 1);
        assert.equal(Object.hasOwn(loaded.p.civ, 'tierThreeChoice'), false);
    }
});

test('hidden historical balances do not unlock early and malformed current discovery rejects atomically', t => {
    const {engine, p} = game(t);
    const before = engine.exportPlayer();
    const raw = JSON.parse(Buffer.from(before, 'base64').toString());
    raw.shelter.points=String(Number(raw.shelter.points)-2+8);raw.version = '0.97';raw.civ.trade.repeat=false;
    delete raw.civ.tierThreeUnlocked;
    raw.money.points = '50';
    raw.money.unlocked = true;
    const loaded = game(t, Buffer.from(JSON.stringify(raw)).toString('base64'));
    assert.equal(loaded.e.node('money').runAvailable, false);
    assert.equal(loaded.p.money.points.toNumber(), 50);
    for (const mutation of [r => r.civ.trade.runs = -1, r => r.civ.festival.runs = 0.5]) {
        const invalid = JSON.parse(Buffer.from(before, 'base64').toString());
        mutation(invalid);
        assert.equal(engine.session.saveCommands.saveCodec().decodePlayer(invalid).ok, false);
    }
    assert.equal(engine.player, p);
    assert.equal(engine.exportPlayer(), before);
});

test('Spring is available immediately and unprepared Festivals cannot spend Time', t => {
    const {p, e, D} = game(t);
    p.organization.points = p.organization.best = p.organization.total = new D(9);
    p.points = new D(44);
    e.prestige('organization');
    p.freeTime.points = new D(4);
    const before = JSON.stringify(p);
    assert.equal(e.prestige('freeTime'), false);
    assert.equal(e.summary().festival.nextEffects.growth, 1);
    assert.equal(JSON.stringify(p), before);
    assert.equal(e.startFestivalChallenge('spring'), true);
    assert.equal(e.summary().festival.targets[0].requirement, '');
    assert.equal(e.node('freeTime').runAvailable, false);
    e.advance(3);
    assert.equal(e.startFestivalChallenge('spring'), true);
    assert.equal(p.civ.festival.elapsed, 0);
    const locked = JSON.stringify(p);
    assert.equal(e.startFestivalChallenge('summer'), false);
    assert.equal(e.prestige('freeTime'), false);
    assert.equal(JSON.stringify(p), locked);
    e.advance(1);
    assert.equal(p.freeTime.points.toNumber(), 0);
    assert.equal(p.civ.festival.elapsed, 1, 'challenge deadline continues while rebuilding Organization');
});

test('completed runs allow seasonal preparation but preserve income and prestige gates; active bonuses and pending supplies survive its boundary', t => {
    const {engine, p, e, D} = game(t);
    p.civ.trade.runs = p.civ.festival.runs = 1;
    p.civ.trade.active = {depot: 0, food: 0, water: 0, retention: 0, slots: 2, speed: 2};
    p.civ.trade.pending = {depot: 0, food: 0, water: 0, retention: 0, slots: 1, speed: 1};
    p.civ.festival.bonus = 3;
    p.money.points = new D(50);
    p.freeTime.points = new D(4);
    p.tab = 'money';
    for (const threshold of [0, 9]) {
        p.organization.best = p.organization.points = new D(threshold);
        const before = JSON.stringify(p);
        for (const id of ['money', 'freeTime']) assert.equal(e.node(id).runAvailable, false);
        assert.equal(e.setMerchants(1), false);
        assert.equal(e.sendCaravan(), false);
        assert.equal(e.buySupply('speed'), false);
        assert.equal(e.prestige('money'), false);
        assert.equal(e.prestige('freeTime'), false);
        assert.equal(e.summary().festival.targets.find(target => target.id === 'spring').canStart, true);
        assert.equal(JSON.stringify(p), before);
        assert.equal(e.summary().trade.speed, 1.5);
        assert.equal(e.summary().trade.cap, 5);
        assert.equal(e.summary().festival.currentBonus, 3);
    }
    const loaded = game(t, engine.exportPlayer());
    assert.equal(loaded.p.tab, 'money');
    assert.equal(loaded.p.civ.trade.pending.speed, 1);
    loaded.p.organization.points = loaded.p.organization.best = new loaded.D(10);
    for (const id of ['money', 'freeTime']) assert.equal(loaded.e.node(id).runAvailable, true);
    assert.equal(loaded.e.buySupply('speed'), true);
    assert.equal(loaded.e.prestige('money'), true);
    for (const id of ['money', 'freeTime']) assert.equal(loaded.e.node(id).runAvailable, false);
});
