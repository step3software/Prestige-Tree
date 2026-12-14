const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t, organization, homes, purchased = true) {
    const engine = createBalanceEngine(undefined,{migrationMode:"prod"}); t.after(engine.dispose);
    const p = engine.player, D = p.points.constructor;
    p.organization.points = p.organization.best = new D(organization);
    p.organization.total = new D(100); // Lifetime earnings must not set the cap.
    p.shelter.homes = homes; p.shelter.points = new D(homes * 4);
    p.civ.improvements.dryStone = purchased;
    p.civ.improvements.crafting=true;p.civ.improvements.clay=true;p.craft.points=new D(100);
    p.points = new D(12);
    return {engine, p, D, e: engine.session.modRules.civilization};
}

test('Dry stone walls keeps one hut per two current Organization on both tier 2 resets', t => {
    for (const id of ['craft', 'organization']) {
        for (const organization of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 19, 20, 24]) {
            for (const homes of [0, 1, 4, 12]) {
                const {engine,p,e,D} = game(t, organization, homes);
                if (id === 'organization') p.points = new D(e.organizationPopulationRequirement());
                const heldAfterReset = organization + (id === 'organization' ? 1 : 0);
                const expected = Math.min(homes, Math.floor(heldAfterReset / 2));
                const plan = e.prestigePreview(id);
                assert.equal(plan.retainedHuts, expected);
                if (expected) assert.ok(plan.keepText.includes(expected + ' built huts'));
                if (homes > expected) assert.ok(plan.resetText.includes((homes - expected) + ' built huts'));
                assert.equal(p.shelter.homes, homes, 'Preview is read-only');
                assert.equal(e.prestige(id), true);
                assert.equal(p.shelter.homes, expected);
                assert.equal(p.shelter.points.toNumber(), 4 * expected);
                assert.equal(p.points.toNumber(), 5);
                assert.equal(p.civ.improvements.dryStone, true);
                const loaded = createBalanceEngine(engine.exportPlayer()); t.after(loaded.dispose);
                assert.equal(loaded.player.shelter.homes, expected);
                assert.equal(loaded.exportPlayer(), engine.exportPlayer());
            }
        }
    }
});

test('Timber frames is purchasable once in Shelter for three Craft and one Organization after milestone eight', t => {
    const {p,e,D} = game(t, 0, 0, false);
    p.craft.points = new D(3);
    assert.equal(e.upgrades('shelter').some(upgrade => upgrade.id === 'joinery'), false);
    assert.equal(e.buyUpgrade('joinery'), false);
    assert.equal(p.craft.points.toNumber(), 3);
    p.organization.points = p.organization.best = new D(8); p.craft.points = new D(1);
    assert.equal(e.buyUpgrade('joinery'), false);
    assert.equal(p.craft.points.toNumber(), 1);
    p.craft.points = new D(3);
    assert.equal(e.upgrades('shelter').find(upgrade => upgrade.id === 'joinery').canBuy, true);
    assert.equal(e.buyUpgrade('joinery'), true);
    assert.equal(p.craft.points.toNumber(), 0);
    assert.equal(p.shelter.points.toNumber(), 0);
    assert.equal(p.organization.points.toNumber(),7);
    assert.equal(e.buyUpgrade('joinery'), false);
});

test('roof levels reset while Dry stone walls retains completed huts', t => {
    const {engine,p,e,D}=game(t,3,5);
    p.civ.improvements.crafting=true;p.civ.improvements.clay=true;
    p.civ.equipment.roofs=1;p.civ.equipment.bricks=1;p.shelter.points=new D(23);
    assert.ok(e.prestigePreview('craft').keepText.includes('1 built huts (4 housing)'));
    assert.equal(e.prestige('craft'),true);assert.equal(p.shelter.homes,1);assert.equal(p.shelter.points.toNumber(),4);
    assert.equal(p.civ.equipment.roofs,0);assert.equal(p.civ.equipment.bricks,0);engine.exportPlayer();
});

test('prospective current Organization counts immediately and spending reduces the cap', t => {
    const {p,e,D} = game(t, 3, 8);
    p.organization.points = new D(3); p.points = new D(20);
    assert.equal(e.prestigePreview('organization').retainedHuts, 2);
    assert.equal(e.prestige('organization'), true);
    assert.equal(p.shelter.homes, 2);
    p.organization.points = new D(0); p.points = new D(12);
    assert.equal(e.prestigePreview('craft').retainedHuts, 0);
    assert.equal(e.prestige('craft'), true);
    assert.equal(p.shelter.homes, 0, 'Spending removes current hut protection at the next reset');
});

test('unfinished hut work resets at milestone ten with or without Dry stone walls', t => {
    for (const purchased of [false, true]) {
        const {engine,p,e,D} = game(t, 3, 4, purchased);
        assert.equal(e.startProject('shelter-home'), true);
        engine.advance(1);
        assert.equal(e.prestigePreview('craft').resetConstruction, true);
        assert.equal(e.prestige('craft'), true);
        assert.equal(p.shelter.homes, purchased ? 1 : 0);
        assert.equal(p.civ.project, '');
        p.organization.points = p.organization.best = new D(10); p.points = new D(12);
        assert.equal(e.startProject('shelter-home'), true);
        engine.advance(1);
        assert.equal(e.prestigePreview('craft').resetConstruction, true);
        assert.equal(e.prestige('craft'), true);
        assert.equal(p.civ.project, '');
        assert.equal(p.civ.projectWork, 0);
        assert.equal(p.shelter.homes, purchased ? 1 : 0);
    }
});

test('invalid resets preserve built huts and active work', t => {
    const {engine,p,e,D} = game(t, 3, 4);
    assert.equal(e.startProject('shelter-home'), true); engine.advance(1);
    p.points = new D(5);
    const before = engine.exportPlayer();
    assert.equal(e.prestige('freeTime'), false);
    assert.equal(e.prestige('organization'), false);
    assert.equal(e.prestige('money'), false);
    assert.equal(engine.exportPlayer(), before);
});

test('v0.8 Timber frames housing converts once without changing huts, Population or paid work', t => {
    const {engine,p,e} = game(t, 3, 4);
    assert.equal(e.startProject('shelter-home'), true); engine.advance(1);
    const raw = JSON.parse(Buffer.from(engine.exportPlayer(), 'base64').toString());
    raw.civ.improvements.joinery=true;raw.shelter.points=String(Number(raw.shelter.points)+8);raw.version = '0.8';raw.civ.trade.repeat=false; delete raw.civ.equipment; raw.shelter.points = '32';
    const original = JSON.stringify(raw);
    const codec = engine.session.saveCommands.saveCodec();
    const result = codec.decodePlayer(raw);
    assert.equal(result.ok, true, result.error);
    assert.equal(JSON.stringify(raw), original, 'Detached conversion preserves the original');
    const loaded = createBalanceEngine(codec.encodePlayer(result.value).text); t.after(loaded.dispose);
    assert.equal(loaded.player.version, '1.08');
    assert.equal(loaded.player.shelter.homes, 4);
    assert.equal(loaded.player.shelter.points.toNumber(), 16);
    assert.equal(loaded.player.points.toNumber(), p.points.toNumber());
    assert.equal(loaded.player.civ.projectWork, p.civ.projectWork);
    const again = createBalanceEngine(loaded.exportPlayer()); t.after(again.dispose);
    assert.equal(again.exportPlayer(), loaded.exportPlayer());
    raw.shelter.points = '999';
    assert.equal(codec.decodePlayer(raw).ok, false);
    assert.equal(p.shelter.homes, 4);
    assert.equal(p.shelter.points.toNumber(), 16);
});

test('milestone ten without Dry stone walls clears completed huts on both resets', t => {
    for (const id of ['craft', 'organization']) {
        const {p, e, D} = game(t, 10, 9, false);
        p.points = new D(id === 'organization' ? e.organizationPopulationRequirement() : 12);
        const plan = e.prestigePreview(id);
        assert.equal(plan.kept['shelter-home'], false);
        assert.equal(plan.retainedHuts, 0);
        assert.equal(e.prestige(id), true);
        assert.equal(p.shelter.homes, 0);
        assert.equal(p.shelter.points.toNumber(), 0);
    }
});
