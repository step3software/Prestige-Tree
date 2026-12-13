const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
const Decimal=require('../../js/technical/break_eternity.js');
const fixtures=require('../fixtures/civ-v08-migration.json');
function game(t,input){const engine=createBalanceEngine(input);t.after(engine.dispose);return {engine,p:engine.player,e:engine.session.modRules.civilization};}

test('Abundance activates at milestone seven without a purchase or currency payment',t=>{
    const {p,e}=game(t);
    p.organization.points=p.organization.best=new Decimal(6);
    assert.equal(e.supply().abundance.enabled,false);
    p.organization.points=p.organization.best=new Decimal(7);
    const before=JSON.stringify(p);
    assert.equal(e.supply().abundance.enabled,true);
    assert.equal(e.upgrades('shelter').some(u=>u.id==='abundance'),false);
    assert.equal(e.buyUpgrade('abundance'),false);
    assert.equal(JSON.stringify(p),before);
});

test('stock and housing cannot accelerate growth until its Abundance milestone is earned',t=>{
    const {engine,p,e}=game(t);
    p.civ.improvements.hearth=true;p.civ.improvements.crafting=true;p.civ.equipment["water-storage"]=2;p.food.points=new Decimal(260);p.water.points=new Decimal(130);
    p.shelter.homes=11;p.shelter.points=new Decimal(44);
    assert.equal(e.supply().abundance.enabled,false);assert.equal(e.supply().abundance.multiplier,1);
    engine.advance(12);assert.equal(p.points.toNumber(),6);
    p.organization.total=new Decimal(8);p.organization.points=new Decimal(8);assert.equal(e.supply().abundance.enabled,true);
    assert.equal(e.supply().abundance.multiplier,4);
    engine.advance(12);assert.equal(p.points.toNumber(),10);
    assert.equal(e.prestige('craft'),true);
    assert.equal(e.supply().abundance.enabled,true);
});

test('both overseers unlock with milestone four without an extra purchase',t=>{
 const {p,e}=game(t);p.organization.total=new Decimal(2);p.organization.points=new Decimal(2);assert.equal(e.setRepeat('gather',5),false);assert.equal(e.setHutRepeat(5),false);
 p.organization.total=new Decimal(4);p.organization.points=new Decimal(4);assert.equal(e.setRepeat('gather',5),true);assert.equal(e.setHutRepeat(5),true);
 assert.equal(p.craft.points.toNumber(),0);assert.equal(p.organization.points.toNumber(),4);
 assert.equal(e.supply().overseerWorkers,1);assert.equal(e.supply().foremanWorkers,1);
});

test('actual v0.6 save loads into v0.9 without losing stocks, paid construction or active crews',t=>{
    const {engine,p,e}=game(t,fixtures.v06);
    const original=JSON.parse(atob(fixtures.v06));
    assert.equal(p.version,'1.08');assert.equal(p.points.toString(),original.points);
    assert.equal(p.craft.points.toString(),original.craft.points);
    assert.equal(p.civ.project,'water-storage');assert.equal(p.civ.projectWork,original.civ.projectWork);
    assert.equal(Object.hasOwn(p.civ.actions),false,'Retired trips are cancelled without compensation');
    assert.equal('fishing' in p.civ.improvements,false);assert.equal('wellLining' in p.civ.improvements,false);
    assert.equal('waterOrders' in p.civ.improvements,false);
    assert.equal(e.actionDefinition('fish'),null);
    assert.equal(Object.hasOwn(p.civ.improvements,'abundance'),false);
    engine.exportPlayer();
});

test('v0.7 save keeps the paid trip and clears unsupported orders through reload',t=>{
    const {engine,p}=game(t,fixtures.v07);
    const original=JSON.parse(atob(fixtures.v07));
    assert.equal(p.version,'1.08');
    assert.equal(original.civ.actions.gather.repeat,4);
    assert.equal(p.organization.points.toNumber(),1);
    assert.equal(p.civ.overseers.food,0);
    assert.equal(p.civ.actions.gather.repeat,0);
    assert.equal(p.civ.actions.gather.remaining,original.civ.actions.gather.remaining);
    assert.equal(p.civ.actions.gather.reward,original.civ.actions.gather.reward);
    assert.equal(p.civ.improvements.overseer,true);
    const restored=game(t,engine.exportPlayer());restored.engine.advance(1);
    assert.equal(restored.p.civ.actions.gather.repeat,0);
    assert.equal(restored.p.civ.actions.gather.remaining,original.civ.actions.gather.remaining-1);
    assert.equal(restored.p.civ.actions.gather.reward,original.civ.actions.gather.reward);
});

test('malformed retired upgrade data is rejected before replacing the current save',t=>{
    const {engine,p}=game(t);
    engine.session.modRules.saveMigrationMode='prod';
    const old=JSON.parse(atob(fixtures.v07));old.civ.improvements.fishing='yes';
    const before=JSON.stringify(p);
    assert.equal(engine.session.loadPlayer(btoa(JSON.stringify(old))).ok,false);
    assert.equal(JSON.stringify(engine.player),before);
});
