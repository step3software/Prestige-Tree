const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');
const previous = require('../fixtures/supply-unlocks-parent-v099.json');

function game(t, save, mode = 'prod') {
    const engine = createBalanceEngine(save, {migrationMode: mode}); t.after(engine.dispose);
    const p = engine.player, rules = engine.session.modRules.civilization, D = p.points.constructor;
    if (!save) { p.organization.points = new D(10); p.craft.points = new D(50); }
    return {engine, p, rules, D};
}

test('Food and Water start unlocked and Money upgrades gate cap and speed supplies', t => {
    const {engine, p, rules, D} = game(t);
    assert.deepEqual(rules.summary().trade.supplies.map(supply => supply.id), ['food', 'water']);
    p.money.points = new D(1000);
    const before = engine.exportPlayer();
    for (const id of ['retention', 'slots', 'speed']) {
        assert.equal(rules.buySupply(id), false);
        assert.equal(rules.tierThreePreview('money', {[id]: 1}).canPrestige, false);
    }
    assert.equal(engine.exportPlayer(), before);
    for (const [id, kind, cost] of [['supply-retention', 'retention', 10], ['supply-slots', 'slots', 100], ['supply-speed', 'speed', 1000]]) {
        p.money.points = new D(cost - 1);
        const snapshot = engine.exportPlayer();
        assert.equal(rules.buyUpgrade(id), false); assert.equal(engine.exportPlayer(), snapshot);
        p.money.points = new D(cost);
        assert.equal(rules.buyUpgrade(id), true); assert.equal(p.money.points.toNumber(), 0);
        assert.equal(p.civ.trade.unlocks[kind], true);
        p.money.points = new D(1000);
        assert.equal(rules.buyUpgrade(id), false); assert.equal(p.money.points.toNumber(), 1000);
    }
    assert.deepEqual(rules.summary().trade.supplies.map(supply => supply.id), ['food', 'water', 'retention', 'slots', 'speed']);
    const loaded = game(t, engine.exportPlayer());
    assert.deepEqual(loaded.p.civ.trade.unlocks, {depot: false, retention: true, slots: true, speed: true});
});

test('each Food and Water level pays its geometric Money price and 100 resource, without premature effects', t => {
    for (const id of ['food', 'water']) {
        const {engine, p, rules, D} = game(t);
        for (const [index, price] of [1, 10, 100, 1000, 10000].entries()) {
            p.money.points = new D(price); p[id].points = new D(99);
            const before = engine.exportPlayer();
            assert.equal(rules.buySupply(id), false); assert.equal(engine.exportPlayer(), before);
            p[id].points = new D(100);
            assert.equal(rules.supplyPurchase(id).price, price);
            assert.equal(rules.buySupply(id), true);
            assert.equal(p.money.points.toNumber(), 0); assert.equal(p[id].points.toNumber(), 0);
            assert.equal(p.civ.trade.pending[id], index + 1); assert.equal(p.civ.trade.active[id], 0);
        }
        assert.equal(rules.buySupply(id), false);
        assert.equal(rules.prestige('money'), true, 'Paid pending supplies require no second resource payment');
        assert.equal(p[id].points.toNumber(), 510);
        assert.equal(p.civ.trade.active[id], 5); assert.equal(p.civ.trade.pending[id], 0);
        const loaded = game(t, engine.exportPlayer());
        assert.equal(loaded.p[id].points.toNumber(), 510);
        assert.equal(loaded.p.civ.trade.active[id], 5);
    }
});

test('combined funding quotes resource costs and rejects every shortage without changing the settlement', t => {
    const {engine, p, rules, D} = game(t);
    p.money.points = new D(100); assert.equal(rules.buyUpgrade('supply-slots'), true);
    const selected = {food: 2, water: 1, slots: 1};
    p.money.points = new D(13); p.food.points = new D(199); p.water.points = new D(100);
    const quote = rules.tierThreePreview('money', selected);
    assert.equal(quote.price, 13); assert.deepEqual(quote.resourceCosts, {food: 200, water: 100});
    for (const shortage of ['food', 'water', 'money']) {
        p.money.points = new D(13); p.food.points = new D(200); p.water.points = new D(100);
        p[shortage].points = p[shortage].points.sub(1);
        const before = engine.exportPlayer();
        assert.equal(rules.prestige('money', selected), false); assert.equal(engine.exportPlayer(), before);
    }
    p.money.points = new D(13); p.food.points = new D(200); p.water.points = new D(100);
    const before = engine.exportPlayer(); rules.tierThreePreview('money', selected);
    assert.equal(engine.exportPlayer(), before, 'Selection/preview spends nothing');
    assert.equal(rules.prestige('money', selected), true);
    assert.deepEqual(p.civ.trade.active, {depot: 0, food: 2, water: 1, retention: 0, slots: 1, speed: 0});
    assert.equal(p.food.points.toNumber(), 210); assert.equal(p.water.points.toNumber(), 110);
    assert.equal(p.money.points.toNumber(), 0); assert.equal(p.civ.trade.unlocks.slots, true);
    assert.equal(rules.prestige('money', selected), false);
});

test('active stock bonuses and learned supply types persist through lower and Time resets', t => {
    const {engine, p, rules, D} = game(t);
    p.money.points = new D(1101); p.food.points = p.water.points = new D(100);
    assert.equal(rules.buyUpgrade('supply-slots'), true); assert.equal(rules.buyUpgrade('supply-speed'), true);
    assert.equal(rules.prestige('money', {food: 1}), true);
    for (const id of ['craft', 'organization']) {
        p.points = new D(12);
        const preview = rules.prestigePreview(id);
        assert.equal(preview.startingSettlement.food, 110);
        assert.equal(rules.prestige(id), true); assert.equal(p.food.points.toNumber(), 110);
        assert.deepEqual(p.civ.trade.unlocks, {depot: false, retention: false, slots: true, speed: true});
    }
    p.organization.points = new D(10); p.freeTime.points = new D(1);
    p.civ.festival.runs = 1; p.civ.festival.levels.spring = 1;
    assert.equal(rules.prestige('freeTime'), true); assert.equal(p.food.points.toNumber(), 110);
    assert.deepEqual(p.civ.trade.unlocks, {depot: false, retention: false, slots: true, speed: true});
    const loaded = game(t, engine.exportPlayer());
    assert.equal(loaded.p.food.points.toNumber(), 110);
});

test('new saves reject malformed unlocks, unknown supplies and unpaid locked levels atomically', t => {
    const {engine, p} = game(t), codec = engine.session.saveCommands.saveCodec();
    const before = engine.exportPlayer();
    for (const change of [raw => raw.civ.trade.unlocks.speed = 1, raw => raw.civ.trade.pending.food = 310,
        raw => raw.civ.trade.pending.food = -1, raw => raw.civ.trade.pending.extra = 1,
        raw => raw.civ.trade.pending.slots = 1]) {
        const raw = JSON.parse(atob(before)); change(raw);
        assert.equal(codec.decodePlayer(raw).ok, false); assert.equal(engine.player, p); assert.equal(engine.exportPlayer(), before);
    }
});

test('the actual old codec preserves paid supplies and work while adding zero-stock counters and learned types', t => {
    const raw = JSON.parse(atob(previous.encoded));
    assert.equal(raw.version, '0.99'); assert.equal(Object.hasOwn(raw.civ.trade, 'unlocks'), false);
    for (const mode of ['dev', 'prod']) {
        const {engine, p} = game(t, previous.encoded, mode);
        assert.equal(p.version, engine.session.modRules.VERSION.num);
        assert.deepEqual(p.civ.trade.unlocks, {depot: false, retention: false, slots: true, speed: true});
        assert.deepEqual(p.civ.trade.pending, {depot: 0, food: 0, water: 0, retention: 0, slots: 1, speed: 0});
        assert.deepEqual(p.civ.trade.active, {depot: 0, food: 0, water: 0, retention: 0, slots: 2, speed: 1});
        for (const id of ['money', 'food', 'water', 'craft']) assert.equal(p[id].points.toString(), String(raw[id].points));
        assert.equal(p.civ.project, raw.civ.project); assert.equal(p.civ.projectRequiredWork, raw.civ.projectRequiredWork);
        const saved = engine.exportPlayer(), loaded = game(t, saved, mode);
        assert.equal(loaded.engine.exportPlayer(), saved, 'No repeated conversion, charges or starting-stock refill');
    }
});
