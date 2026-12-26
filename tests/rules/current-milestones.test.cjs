const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');
function game(t, save) {
    const engine = createBalanceEngine(save); t.after(engine.dispose);
    return {engine, p: engine.player, e: engine.session.modRules.civilization, D: engine.player.points.constructor};
}
test('every Organization milestone uses current held currency, independently of best and lifetime totals', t => {
    const {engine,p,e,D} = game(t);
    for (let held=0; held<=21; held++) {
        p.organization.points = new D(held); p.organization.best = new D(100); p.organization.total = new D(1000);
        const expected = [...Array.from({length:10},(_,i)=>held>=i+1), ...[15,20,25,30,40,50,60,80,100].map(level=>held>=level)];
        assert.deepEqual(e.organizationMilestones().map(m=>m.earned),expected);
        assert.equal(e.councilAvailable(),held>=9);
        assert.equal(e.resourceAvailable('money'),held>=10);
        assert.equal(e.resourceAvailable('freeTime'),held>=10);
        assert.equal(e.resourceAvailable('math'),held>=20);
        const loaded=game(t,engine.exportPlayer());
        assert.deepEqual(loaded.e.organizationMilestones().map(m=>m.earned),expected);
    }
});
test('Organization payment deactivates Council and re-earning current nine restores it without unlocking ten', t => {
    const {engine,p,e,D}=game(t);
    p.organization.points=new D(9);p.organization.best=new D(10);p.organization.total=new D(100);
    p.craft.points=new D(3);
    assert.equal(e.buyUpgrade('joinery'),true);
    assert.equal(p.organization.points.toNumber(),8);
    assert.equal(e.councilAvailable(),false);
    assert.equal(e.organizationMilestones()[8].earned,false);
    const loaded=game(t,engine.exportPlayer());
    loaded.p.points=new D(40);
    assert.equal(loaded.e.prestige('organization'),true);
    assert.equal(loaded.e.councilAvailable(),true);
    assert.equal(loaded.e.organizationMilestones()[9].earned,false);
});
test('paid work survives a falling threshold while lower staffing and queues persist on reload', t => {
    const {engine,p,e,D}=game(t);
    p.organization.points=p.organization.best=new D(10);p.organization.total=new D(100);
    p.points=new D(60);p.craft.points=new D(10);p.shelter.homes=3;p.shelter.points=new D(14);
    assert.equal(e.setCouncilScale(2),true);
    assert.equal(e.setOverseers('food',10),true);
    assert.equal(e.setRepeat('gather',50),true);
    assert.equal(e.dispatch('gather'),true);
    const trip=structuredClone(p.civ.actions.gather);
    assert.equal(e.buyUpgrade('joinery'),true);
    assert.equal(e.workerLimit(),7);
    assert.equal(e.supply().overseerWorkers,7);
    assert.deepEqual(p.civ.actions.gather,{...trip,repeat:35});
    const loaded=game(t,engine.exportPlayer());
    assert.equal(loaded.p.civ.actions.gather.repeat,35);
    assert.equal(loaded.p.civ.councilScale,1);
    loaded.p.points=new D(8);
    loaded.e.advance(1);
    assert.equal(loaded.p.civ.councilScale,0);
    assert.equal(loaded.p.civ.actions.gather.repeat,25);
    assert.equal(loaded.p.civ.actions.gather.remaining,9);
});
test('automatic benefits, Fire, orders and prospective hut retention follow current Organization', t => {
    const {engine,p,e,D}=game(t);
    p.organization.points=new D(2);p.organization.best=p.organization.total=new D(10);
    p.civ.improvements.dryStone=true;p.civ.improvements.crafting=true;
    p.civ.equipment.jars=1;p.civ.improvements.clay=true;
    p.shelter.homes=4;p.shelter.points=new D(18);
    p.points=new D(16);
    p.civ.routeLevels.gather=0;p.civ.overseers.food=5;p.civ.actions.gather.repeat=25;
    p.civ.fireTenders=2;p.civ.cooks=2;p.civ.fire=5;
    assert.equal(e.summary().foodOrdersAvailable,false);
    assert.equal(e.summary().rostersAvailable,false);
    assert.equal(e.supply().abundance.enabled,false);
    assert.equal(e.fireStatus().available,false);
    assert.equal(e.fireStatus().quality,1);
    assert.equal(e.actionDefinition('gather').level,0);
    assert.equal(e.prestigePreview('craft').retainedHuts,1);
    assert.equal(e.prestigePreview('organization').retainedHuts,1);
    const loaded=game(t,engine.exportPlayer());
    assert.equal(loaded.e.supply().overseerWorkers,0);
    assert.equal(loaded.p.civ.actions.gather.repeat,0);
    assert.equal(loaded.p.civ.cooks,0);
    assert.equal(loaded.p.civ.fireTenders,0);
});
