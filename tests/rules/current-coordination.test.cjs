const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');
function game(t) {
    const engine = createBalanceEngine(); t.after(engine.dispose);
    const p = engine.player;
    return {engine, p, e: engine.session.modRules.civilization, D: p.points.constructor};
}
test('upgrade spending lowers Population requirements while retaining milestones and orders through reload', t => {
    const {engine,p,e,D} = game(t);
    p.organization.total = new D(50); p.organization.points = new D(3); p.organization.best = new D(8); p.craft.points = new D(3);
    p.points = new D(20); p.shelter.homes = 2; p.shelter.points = new D(16);
    assert.equal(e.organizationPopulationRequirement(),20);
    assert.equal(e.startProject('gather-tools'),true);
    assert.equal(p.organization.points.toNumber(),3);
    assert.equal(e.buyUpgrade('relief'),true);
    assert.equal(p.organization.points.toNumber(),2);
    assert.equal(p.organization.total.toNumber(),50);
    assert.equal(e.organizationPopulationRequirement(),16);
    assert.equal(e.organizationMilestones()[2].earned,true);
    assert.equal(e.summary().foodOrdersAvailable,true);
    assert.equal(e.summary().hutRepeatAvailable,true);
    assert.equal(e.setRepeat('gather',5),true);
    assert.equal(e.setHutRepeat(5),true);
    assert.equal(e.startProject('hunt-tools'),false,'busy construction preserves held Organization');
    assert.equal(p.organization.points.toNumber(),2);
    e.cancelProject();
    assert.equal(p.organization.points.toNumber(),2,'cancelling keeps Organization');
    const loaded = createBalanceEngine(engine.exportPlayer()); t.after(loaded.dispose);
    assert.equal(loaded.session.modRules.civilization.organizationMilestones()[2].earned,true);
    engine.advance(1); loaded.advance(1);
    assert.equal(p.civ.actions.gather.repeat,4);
    assert.equal(p.civ.hutRepeat,4);
    assert.equal(engine.exportPlayer(),loaded.exportPlayer());
});
test('lifetime earnings unlock only Council while discovery flags cannot unlock other never-held milestones', t => {
    const {p,e,D} = game(t);
    p.organization.total = new D(100); p.organization.points = new D(0); p.craft.points = new D(100);
    Object.assign(p.civ.features,{huts:true,hunting:true,buyables:true});
    assert.deepEqual(e.organizationMilestones().filter(m=>m.earned).map(m=>m.requirement),[9]);
    assert.equal(e.startProject('shelter-home'),false);
    assert.equal(e.dispatch('hunt'),false);
    assert.equal(e.buyUpgrade('lashings'),false);
    assert.equal(e.setRepeat('gather',1),false);
    assert.equal(e.summary().autoAvailable,false);
    p.organization.best = new D(2);
    assert.deepEqual(e.organizationMilestones().filter(m=>m.earned).map(m=>m.requirement),[1,2,9]);
    assert.equal(e.setRepeat('gather',1),false);
});
test('peak-held unlocks and lifetime Council survive spending, both prestiges and codec reload', t => {
    for(let threshold=1;threshold<=10;threshold++) {
        const {engine,p,e,D} = game(t);
        p.organization.best = new D(threshold); p.organization.points = new D(0); p.organization.total = new D(100);
        const expected = e.organizationMilestones().map(m=>m.requirement===9 || m.requirement<=threshold);
        assert.deepEqual(e.organizationMilestones().map(m=>m.earned),expected);
        p.points = new D(12); assert.equal(e.prestige('craft'),true);
        assert.deepEqual(e.organizationMilestones().map(m=>m.earned),expected);
        p.points = new D(8); assert.equal(e.prestige('organization'),true);
        assert.deepEqual(e.organizationMilestones().map(m=>m.earned),expected);
        assert.equal(e.organizationPopulationRequirement(),12);
        const loaded = createBalanceEngine(engine.exportPlayer()); t.after(loaded.dispose);
        assert.deepEqual(loaded.session.modRules.civilization.organizationMilestones().map(m=>m.earned),expected);
    }
});
test('retention, upgrades, irrigation and auto-building remain unlocked after spending', t => {
    const {engine,p,e,D} = game(t);
    p.organization.best = new D(10); p.organization.points = new D(0); p.organization.total = new D(100);
    p.craft.points = new D(15); p.food.points = new D(50); p.water.points = new D(50);
    assert.equal(e.buyUpgrade('crafting'),true);
    assert.equal(e.buyUpgrade('hunting'),true);engine.advance(12);
    assert.equal(e.summary().rostersAvailable,true,'earned free benefits do not require held Organization');
    assert.equal(e.supply().abundance.enabled,true);
    assert.equal(e.startProject('shelter-home'),true);
    assert.equal(e.dispatch('hunt'),true);
    assert.equal(e.summary().autoAvailable,true);
    p.civ.improvements.farming = true;
    assert.equal(e.irrigate(),true);
    const plan = e.prestigePreview('craft');
    for(const id of ['gather-tools','hunt-tools','shelter-home']) assert.equal(plan.kept[id],true,id);
    assert.equal(plan.kept['water-storage'],false); assert.equal(plan.kept['digging'],false);
    const loaded = createBalanceEngine(engine.exportPlayer()); t.after(loaded.dispose);
    assert.equal(loaded.session.modRules.civilization.summary().autoAvailable,true);
});
test('previously paused orders wait for supervisors without discarding paid crews or pending counts', t => {
    const {engine,p,e,D} = game(t);
    p.organization.best = new D(3); p.organization.points = new D(2);
    p.civ.improvements.crafting=true;p.civ.features.hunting=true;
    p.food.points = new D(10); p.water.points = new D(20);
    assert.equal(e.dispatch('hunt'),true); assert.equal(e.dispatch('water'),true);
    p.civ.actions.gather.repeat = 4; p.civ.hutRepeat = 4;
    const saved=engine.exportPlayer();
    const loaded=createBalanceEngine(saved); t.after(loaded.dispose);
    assert.equal(loaded.player.civ.actions.hunt.workers,3);
    assert.equal(loaded.player.civ.actions.water.workers,2);
    assert.equal(e.supply().overseerWorkers,0);
    assert.equal(e.summary().foodOrdersPaused,true);
    engine.advance(1); loaded.advance(1);
    assert.equal(p.civ.actions.gather.repeat,4); assert.equal(p.civ.hutRepeat,4);
    assert.equal(engine.exportPlayer(),loaded.exportPlayer());
    engine.advance(7); loaded.advance(7);
    assert.equal(p.civ.actions.gather.repeat,4,'reserved managers need a separate free crew');
    engine.advance(17); loaded.advance(17);
    assert.ok(p.civ.actions.gather.repeat<4);
    assert.equal(engine.exportPlayer(),loaded.exportPlayer());
    engine.exportPlayer();
});

test('permanent upgrades spend Organization once without bypassing other prices', t => {
    const cases = [
        ['gravity','water',6,1,{food:30,craft:2}],
        ['relief','shelter',8,1,{craft:3}], ['farming','food',7,2,{food:45,water:25,craft:3}],
    ];
    for (const [id,resource,milestone,required,costs] of cases) {
        const {engine,p,e,D} = game(t);
        p.organization.best = new D(milestone); p.organization.total = new D(50);
        p.organization.points = new D(required-1);
        p.food.points = new D(50); p.water.points = new D(50); p.craft.points = new D(50);
        const before = engine.exportPlayer();
        const view = e.upgrades(resource).find(upgrade=>upgrade.id===id);
        assert.equal(view.organizationRequired,undefined,id);
        assert.equal(view.costs.organization,required,id);
        assert.equal(view.canBuy,false,id);
        assert.equal(e.buyUpgrade(id),false,id);
        assert.equal(engine.exportPlayer(),before,id+' denial preserves state');
        p.organization.points = new D(required);
        for (const [currency,price] of Object.entries(costs)) {
            p[currency].points = new D(price-1);
            const unfunded=engine.exportPlayer();
            assert.equal(e.buyUpgrade(id),false,id+' still requires '+currency);
            assert.equal(engine.exportPlayer(),unfunded,id+' unfunded purchase is atomic');
            p[currency].points = new D(50);
        }
        assert.equal(e.buyUpgrade(id),true,id);
        assert.equal(p.organization.points.toNumber(),0,id);
        assert.equal(p.organization.total.toNumber(),50,id);
        for (const currency of ['food','water','craft']) assert.equal(p[currency].points.toNumber(),50-(costs[currency]||0),id);
        assert.equal(e.buyUpgrade(id),false,id+' owned upgrade cannot be rebought');
        const restored = createBalanceEngine(engine.exportPlayer()); t.after(restored.dispose);
        assert.equal(restored.player.civ.improvements[id],true,id);
        assert.equal(restored.player.organization.points.toNumber(),0,id);
    }
});
