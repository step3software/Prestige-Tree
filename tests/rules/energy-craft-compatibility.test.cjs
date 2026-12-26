const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
const fixtures=require('../fixtures/energy-craft-v093.json');

for(const name of ['energy','craft'])test('actual '+name+' 0.93 save migrates once into Energy with repeatable Craft equipment',t=>{
 const raw=JSON.parse(atob(fixtures[name].encoded));assert.equal(raw.version,'0.93');
 const engine=createBalanceEngine(fixtures[name].encoded, {migrationMode:'prod'});t.after(engine.dispose);const p=engine.player,e=engine.session.modRules.civilization,D=p.points.constructor;
 assert.equal(p.version,engine.session.modRules.VERSION.num);assert.equal(Object.hasOwn(p.civ,'fireBuyables'),false);assert.equal(Object.hasOwn(p.civ,'cookingLevel'),false);
 assert.equal(Object.hasOwn(p.civ.improvements,'cooking'),false);assert.equal(p.points.toString(),String(raw.points));
 for(const id of ['gather','water']){const expected={...raw.civ.actions[id],reward:raw.civ.actions[id].reward+(raw.civ.actions[id].cookingBonus||0)};delete expected.cookingBonus;assert.deepEqual(p.civ.actions[id],expected);}assert.equal(p.shelter.points.toString(),String(Number(raw.shelter.points)-6));
 assert.equal(p.food.points.toString(),String(raw.food.points));assert.equal(p.water.points.toString(),String(raw.water.points));
 assert.equal(p.civ.equipment.copperFoodVessels,0);assert.equal(p.civ.equipment.copperWaterVessels,0);
 if(name==='energy'){
  assert.equal(p.civ.cooks,3);assert.equal(p.tab,'energy');assert.equal(p.civ.project,'');assert.equal(e.supply().laborers,0);
  assert.equal(p.civ.equipment.roofs,0);assert.equal(p.civ.equipment.bricks,4);
  assert.equal(p.civ.equipment['water-storage'],raw.water.storage);assert.equal(p.civ.equipment.jars,1);
  assert.equal(e.supply().storage.water,90+20*raw.water.storage);assert.equal(e.actionDefinition('water').reward,14+20*Math.min(1,raw.water.storage)+40);assert.equal(p.civ.equipment.copperPots,1);
  assert.ok(p.craft.points.eq(new D(raw.craft.points).add(6)),'Known Food/Fire recipe refunds occur once; Cooking grants no refund');
  assert.equal(p.civ.fire,10+2*p.shelter.homes);assert.equal(p.food.storage,0);
 }else{
  assert.equal(p.civ.cooks,0);assert.deepEqual(p.civ.equipment,{...Object.fromEntries(Object.keys(p.civ.equipment).map(key=>[key,0])),...raw.civ.equipment,roofs:0,bricks:4,foodBaskets:0,foodJars:0,copperPipes:0,bellows:0,copperFoodVessels:0,copperWaterVessels:0,longhouse:0,roundhouse:0,domus:0});
  assert.equal(p.civ.project,'shelter-home');assert.equal(p.civ.projectTier,'roofs');assert.ok(p.civ.projectRequiredWork>p.civ.projectWork);assert.equal(p.civ.projectWork,raw.civ.projectWork);assert.equal(e.supply().laborers,1);
  assert.equal(p.craft.points.toString(),String(raw.craft.points));assert.equal(p.civ.fire,raw.civ.fire);
 }
 const saved=engine.exportPlayer(),again=createBalanceEngine(saved, {migrationMode:'prod'});t.after(again.dispose);
 assert.equal(again.exportPlayer(),saved,'Reload does not replay conversion, refunds, staffing or work');
 assert.equal(again.session.modRules.civilization.setCooks(0),true);assert.equal(again.player.civ.cooks,0);
});

test('damaged, mixed and overbooked 0.93 saves reject before any refund or live replacement',t=>{
 const engine=createBalanceEngine(undefined, {migrationMode:'prod'});t.after(engine.dispose);const before=engine.exportPlayer();
 const legacy=JSON.parse(atob(fixtures.energy.encoded)),current=JSON.parse(atob(fixtures.craft.encoded));
 for(const [source,change]of [
  [legacy,x=>x.civ.projectWork=-1],
  [legacy,x=>x.civ.cooks=6],
  [legacy,x=>x.points='6'],
  [legacy,x=>x.civ.improvements.copperPots='yes'],
  [current,x=>x.civ.equipment.roofs=1.5],
  [current,x=>delete x.civ.equipment],
  [current,x=>x.civ.fireBuyables={fuel:1,hearths:0,charcoal:0}],
 ]){
  const bad=structuredClone(source);change(bad);assert.equal(engine.session.loadPlayer(btoa(JSON.stringify(bad))).ok,false);
  assert.equal(engine.exportPlayer(),before);
 }
});
