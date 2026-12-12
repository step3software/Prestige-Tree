const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t, save, mode = 'prod') {
    const engine = createBalanceEngine(save, {migrationMode: mode}); t.after(engine.dispose);
    const p = engine.player, D = p.points.constructor;
    return {engine, p, D, e: engine.session.modRules.civilization};
}

test('Shelter order, exact prices, Fire unlock and atomic rejected purchases', t => {
    const {p,D,e} = game(t);
    p.organization.points = new D(1); p.craft.points = new D(20);
    assert.deepEqual(e.upgrades('shelter').map(u => u.id), ['wattleDaub','dryStone','joinery']);
    assert.equal(e.buyUpgrade('chimneys'), false);
    p.organization.points = new D(3);
    const upgrades = e.upgrades('shelter');
    assert.deepEqual(upgrades.map(u => u.id), ['wattleDaub','dryStone','chimneys','joinery']);
    assert.deepEqual(upgrades.map(u => u.costText), ['1 Craft','2 Craft','3 Craft · 1 Fire','3 Craft · 1 Organization']);
    assert.equal(e.buyUpgrade('relief'), false);
    assert.equal(e.buyUpgrade('wattleDaub'), true); assert.equal(p.craft.points.toNumber(), 19);
    assert.equal(e.buyUpgrade('dryStone'), true); assert.equal(p.craft.points.toNumber(), 17);
    p.craft.points = new D(2.99);
    assert.equal(e.buyUpgrade('joinery'), false); assert.equal(p.organization.points.toNumber(), 3);
    p.craft.points = new D(3);
    assert.equal(e.buyUpgrade('joinery'), true); assert.equal(p.organization.points.toNumber(), 2);
    assert.equal(p.craft.points.toNumber(), 0);
    p.organization.points = new D(3); p.craft.points = new D(3); p.civ.fire = 0.99;
    assert.equal(e.buyUpgrade('chimneys'), false); assert.equal(p.craft.points.toNumber(), 3);
    p.civ.fire = 1;
    assert.equal(e.buyUpgrade('chimneys'), true); assert.equal(p.craft.points.toNumber(), 0); assert.equal(p.civ.fire, 0);
    assert.equal(e.buyUpgrade('chimneys'), false);
});

test('Wattle and daub reduces base hut work before scaling and never reprices paid work', t => {
    const {engine,p,D,e} = game(t);
    p.organization.points = new D(1); p.craft.points = new D(1);
    assert.equal(e.projects('shelter').find(x => x.id === 'shelter-home').work, 16);
    assert.equal(e.startProject('shelter-home'), true);
    assert.equal(e.buyUpgrade('wattleDaub'), true);
    assert.equal(p.civ.projectRequiredWork, 16);
    const loaded = game(t, engine.exportPlayer()); assert.equal(loaded.p.civ.projectRequiredWork,16);
    engine.advance(16); assert.equal(p.shelter.homes,1);
    assert.equal(e.supply().hutGrowth.multiplier,1, 'work upgrade no longer grants growth');
    p.civ.trade.active.slots = 3; p.civ.improvements.crafting = p.civ.improvements.clay = true;
    for (let homes=0;homes<18;homes++) {
        p.shelter.homes=homes; p.civ.equipment.roofs=Math.min(6,Math.max(0,homes-6)); p.civ.equipment.bricks=Math.max(0,homes-12);
        p.shelter.points = new D(8+4*homes+p.civ.equipment.roofs+2*p.civ.equipment.bricks);
        assert.ok(Math.abs(e.projects('shelter').find(x=>x.id==='shelter-home').work - 12.8*1.35**homes) < 1e-8);
    }
});

test('Dry stone and Timber allowances add after supply retention and use prospective Organization', t => {
    for (const id of ['craft','organization']) for (const org of [0,1,2,3,4,5,7,8,12,18]) for (const stone of [false,true]) for (const timber of [false,true]) {
        const {engine,p,D,e} = game(t);
        p.organization.points = new D(org); p.organization.total = new D(100);
        p.civ.improvements.dryStone = stone; p.civ.improvements.joinery = timber;
        p.shelter.homes = 18; p.civ.equipment.roofs = p.civ.equipment.bricks = 6; p.shelter.points = new D(98);
        p.civ.trade.runs = 1; p.civ.trade.unlocks.slots = p.civ.trade.unlocks.retention = true;
        p.civ.trade.active.slots = 3; p.civ.trade.active.retention = 1;
        p.civ.improvements.crafting = p.civ.improvements.clay = true;
        p.points = new D(id==='organization' ? e.organizationPopulationRequirement() : 12);
        const held=org+(id==='organization'?1:0);
        const kept=Math.min(18,3+(stone?Math.floor(held/4):0)+(timber?Math.floor(held/2):0));
        assert.equal(e.prestigePreview(id).retainedHuts,kept);
        assert.equal(e.prestige(id),true); assert.equal(p.shelter.homes,kept);
        const loaded=game(t,engine.exportPlayer());assert.equal(loaded.p.shelter.homes,kept);
    }
});

test('actual prior saves retire Mutual aid, preserve paid work and default new purchases unowned', t => {
    const previous=require('../fixtures/shelter-upgrades-parent-v102.json');
    for (const mode of ['dev','prod']) {
        const {engine,p,e}=game(t,previous.save,mode);
        assert.equal(Object.hasOwn(p.civ.improvements,'relief'),false);
        assert.equal(p.civ.improvements.wattleDaub,true); assert.equal(p.civ.improvements.joinery,true);
        assert.equal(p.civ.improvements.dryStone,false); assert.equal(p.civ.improvements.chimneys,false);
        assert.equal(p.civ.projectRequiredWork,16); assert.equal(e.supply().hutGrowth.multiplier,1);
        assert.equal(p.craft.points.toNumber(),44); // Old prices remain paid; no refunds or new charges.
        const loaded=game(t,engine.exportPlayer(),mode);assert.equal(loaded.engine.exportPlayer(),engine.exportPlayer());
        const raw=JSON.parse(atob(previous.save)); raw.civ.improvements.relief='yes';
        assert.equal(engine.session.saveCommands.saveCodec().decodePlayer(raw).ok,mode==='dev');
    }
});
