const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
const previous=require('../fixtures/retention-supplies-parent-v100.json');
function game(t,save,mode='prod') {
 const engine=createBalanceEngine(save,{migrationMode:mode});t.after(engine.dispose);
 const p=engine.player,e=engine.session.modRules.civilization,D=p.points.constructor;
 return {engine,p,e,D};
}
function funded(t,level) {
 const g=game(t),{p,e,D}=g;p.organization.points=new D(10);p.money.points=new D(10);
 assert.equal(e.buyUpgrade('supply-retention'),true);
 p.money.points=new D(11111);assert.equal(e.prestige('money',{retention:level}),true);
 return g;
}
const baseEquipment = ['roofs','bricks','hunting','water-storage','digging','jars','clayPots','pipes',
 'copperPipes','copperAxes','butchery','copperPots','sickles','foodBaskets','foodJars','bellows','copperFoodVessels','copperWaterVessels'];
function built(g,{organization=1,timber=false}={}) {
 const {p,D}=g;p.organization.points=new D(organization);p.points=new D(60);
 for(const id of ['crafting','clay','copper','farming'])p.civ.improvements[id]=true;
 p.civ.improvements.dryStone=timber;
 for(const id of baseEquipment)p.civ.equipment[id]=3;
 p.shelter.homes=9;p.shelter.points=new D(47);p.food.routes.gather=p.food.routes.hunt=3;
 p.food.points=p.water.points=new D(1000);
}
test('retention unlock costs ten, is inactive while pending and uses the five-level Money curve',t=>{
 const {engine,p,e,D}=game(t);p.organization.points=new D(10);p.money.points=new D(9);
 let before=engine.exportPlayer();assert.equal(e.buyUpgrade('supply-retention'),false);assert.equal(engine.exportPlayer(),before);
 p.money.points=new D(10);assert.equal(e.buyUpgrade('supply-retention'),true);assert.equal(p.money.points.toNumber(),0);
 assert.equal(e.buyUpgrade('supply-retention'),false);
 for(const price of [1,10,100,1000,10000]) {
  p.money.points=new D(price-1);before=engine.exportPlayer();assert.equal(e.buySupply('retention'),false);assert.equal(engine.exportPlayer(),before);
  p.money.points=new D(price);assert.equal(e.buySupply('retention'),true);assert.equal(p.civ.trade.active.retention,0);assert.equal(p.money.points.toNumber(),0);
 }
 assert.equal(p.civ.trade.pending.retention,5);assert.equal(e.buySupply('retention'),false);
 p.points=new D(12);p.civ.improvements.crafting=true;p.civ.equipment.hunting=3;
 assert.equal(e.prestige('craft'),true);assert.equal(p.civ.equipment.hunting,0,'Pending retention never protects completed items');
 assert.equal(e.prestige('money'),true);assert.equal(p.civ.trade.active.retention,5);
 assert.equal(p.civ.trade.pending.retention,0);
});
test('each active retention level keeps up to X completed copies of every tier and route on both lower prestiges',t=>{
 for(const prestige of ['craft','organization'])for(const level of [1,2,5]) {
  const g=funded(t,level),{engine,p,e,D}=g;built(g);
  // Constructed expanded-cap inventory checks the five-of-six boundary.
  const owned=level===5?6:3;
  if(owned===6) {
   p.civ.trade.unlocks.slots=true;p.civ.trade.active.slots=5;
   for(const id of baseEquipment)p.civ.equipment[id]=owned;
   p.shelter.homes=3*owned;p.shelter.points=new D(2+15*owned);p.food.routes.gather=p.food.routes.hunt=owned;
  }
  const expected=Math.min(level,owned),before=engine.exportPlayer();
  const plan=e.prestigePreview(prestige);assert.equal(engine.exportPlayer(),before,'Preview is pure');
  assert.equal(plan.retainedHuts,3*expected);assert.equal(plan.retainedEquipment.roofs,expected);assert.equal(plan.retainedEquipment.bricks,expected);
  assert.ok(plan.keepText.includes('up to '+level+' of each buyable'));
  assert.equal(e.prestige(prestige),true);
  for(const [id,count] of Object.entries(p.civ.equipment))assert.equal(count,baseEquipment.includes(id)?expected:0,id);
  assert.equal(p.food.routes.gather,expected);assert.equal(p.food.routes.hunt,expected);
  assert.equal(p.shelter.homes,3*expected);assert.equal(p.shelter.points.toNumber(),2+15*expected);
  assert.equal(p.civ.trade.active.retention,level);assert.equal(p.civ.trade.unlocks.retention,true);
  const saved=engine.exportPlayer(),loaded=game(t,saved);assert.equal(loaded.engine.exportPlayer(),saved);
 }
});
test('Dry stone walls adds its prospective Organization allowance after per-tier retention, capped by real huts',t=>{
 for(const prestige of ['craft','organization'])for(const level of [1,2,5]) {
  const g=funded(t,level),{p,e}=g;built(g,{organization:7,timber:true});
  const supplyHuts=3*Math.min(level,3),timber=Math.floor((7+(prestige==='organization'?1:0))/2);
  const expected=Math.min(9,supplyHuts+timber),plan=e.prestigePreview(prestige);
  assert.equal(plan.retainedHuts,expected);assert.equal(e.prestige(prestige),true);assert.equal(p.shelter.homes,expected);
  assert.equal(p.civ.equipment.roofs,plan.retainedEquipment.roofs);assert.equal(p.civ.equipment.bricks,plan.retainedEquipment.bricks);
  assert.equal(p.shelter.points.toNumber(),2+4*expected+p.civ.equipment.roofs+2*p.civ.equipment.bricks);
 }
 const g=funded(t,5);built(g,{organization:10,timber:true});g.p.shelter.homes=1;g.p.civ.equipment.roofs=g.p.civ.equipment.bricks=0;g.p.shelter.points=new g.D(6);
 assert.equal(g.e.prestige('craft'),true);assert.equal(g.p.shelter.homes,1,'No unbuilt hut is created');
});
test('milestone route protection can retain more than supplies and still uses the prospective held balance',t=>{
 for(const prestige of ['craft','organization']) {
  const g=funded(t,1);built(g,{organization:7});assert.equal(g.e.prestige(prestige),true);
  assert.equal(g.p.food.routes.gather,3);assert.equal(g.p.food.routes.hunt,prestige==='organization'?3:1);
 }
});
test('retained snapshots survive only while their modifiers and founder labor remain valid; unprotected work resets',t=>{
 for(const level of [1,3]) {
  const g=funded(t,level),{p,e}=g;built(g,{organization:2});p.food.points=new g.D(100);
  assert.equal(e.dispatch('gather'),true);const trip={...p.civ.actions.gather};
  assert.equal(e.startProject('gather-tools'),false,'At its tier cap');
  assert.equal(e.startProject('shelter-home'),false,'All hut tiers are full');
  p.craft.points=p.craft.points.add(1);p.civ.equipment.hunting=2;assert.equal(e.startProject('hunting'),true);
  assert.equal(e.prestige('craft'),true);assert.equal(p.civ.project,'','Unfinished equipment is not a completed copy');
  if(level===1)assert.equal(p.civ.actions.gather.remaining,0,'Losing modifiers recalls the trip without yield');
  else {assert.equal(p.civ.actions.gather.remaining,trip.remaining);assert.equal(p.civ.actions.gather.reward,trip.reward);}
  assert.ok(e.supply().laborUsed<=p.points.toNumber());
 }
});
test('retention cannot protect lower inventory from Money, Time or challenge resets and failed resets are atomic',t=>{
 for(const higher of ['money','freeTime','challenge']) {
  const g=funded(t,2),{engine,p,e,D}=g;built(g,{organization:10,timber:true});
  if(higher==='money'){p.money.points=new D(1);assert.equal(e.prestige('money',{retention:1}),true);}
  else if(higher==='freeTime'){p.civ.festival.runs = 1; p.civ.festival.levels.spring = 1;
    p.freeTime.points=new D(1);assert.equal(e.prestige('freeTime'),true);}
  else {p.civ.festival.runs=1;assert.equal(e.startFestivalChallenge('spring'),true);}
  assert.equal(p.shelter.homes,0);assert.ok(Object.values(p.civ.equipment).every(count=>count===0));assert.equal(p.food.routes.gather,0);
  assert.equal(p.civ.trade.unlocks.retention,true);assert.equal(p.civ.trade.active.retention,higher==='money'?1:2);
  p.points=new D(1);p.organization.points=new D(1);const before=engine.exportPlayer();assert.equal(e.prestige('money'),false);assert.equal(e.prestige('organization'),false);assert.equal(engine.exportPlayer(),before);
 }
});
test('actual 1.0 codec migrates with retention unowned and zero, preserves paid state and rejects malformed new values',t=>{
 const raw=JSON.parse(atob(previous.encoded));assert.equal(raw.version,'1.0');assert.equal(Object.hasOwn(raw.civ.trade.active,'retention'),false);
 for(const mode of ['dev','prod']) {
  const {engine,p}=game(t,previous.encoded,mode);assert.equal(p.version,engine.session.modRules.VERSION.num);
  assert.deepEqual(p.civ.trade.unlocks,{depot: false, retention: false,slots:true,speed:true});
  assert.equal(p.civ.trade.active.retention,0);assert.equal(p.civ.trade.pending.retention,0);
  for(const id of ['money','food','water','craft'])assert.equal(p[id].points.toString(),String(raw[id].points));
  assert.equal(p.civ.project,raw.civ.project);assert.equal(p.civ.projectRequiredWork,raw.civ.projectRequiredWork);
  const saved=engine.exportPlayer(),loaded=game(t,saved,mode);assert.equal(loaded.engine.exportPlayer(),saved);
  for(const change of [r=>r.civ.trade.unlocks.retention=1,r=>r.civ.trade.active.retention=1,r=>r.civ.trade.pending.retention=-1,r=>r.civ.trade.pending.retention=6,r=>r.civ.trade.pending.retention=1.5]) {
   const invalid=JSON.parse(atob(saved));change(invalid);assert.equal(engine.session.saveCommands.saveCodec().decodePlayer(invalid).ok,false);assert.equal(engine.exportPlayer(),saved);
  }
 }
});
