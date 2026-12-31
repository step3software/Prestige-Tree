const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
function game(t,save){const engine=createBalanceEngine(save,{migrationMode:"prod"});t.after(engine.dispose);const p=engine.player;return {engine,p,e:engine.session.modRules.civilization,D:p.points.constructor};}
function stage(p,D,total=4){p.civ.features.hunting=true;p.civ.improvements.crafting=true;p.civ.improvements.clay=true;p.organization.total=new D(total);p.organization.points=new D(total);p.points=new D(8);p.shelter.homes=0;p.shelter.points=new D(2);p.civ.improvements.gravity=true;p.food.points=new D(50);p.water.points=new D(50);}
const near=(a,b,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<tolerance,`${a} expected ${b}`);

test('Fire unlocks at three with Cooking/hearths while jar access moves to Clay',t=>{
 const {p,e,D}=game(t);p.civ.fire=10;assert.equal(e.fireStatus().available,false);assert.equal(e.buyUpgrade('cooking'),false);
 p.organization.total=new D(4);p.organization.points=new D(4);assert.deepEqual(e.upgrades('fire').map(x=>[x.id,x.costs.fire]),[['dancingFirelight',1],['hearth',3]]);
 assert.equal(e.buyUpgrade('jars'),false);
 for(const [id,cost] of [['dancingFirelight',1],['hearth',3]]){p.civ.fire=cost;assert.equal(e.buyUpgrade(id),true);assert.equal(p.civ.fire,0);assert.equal(e.buyUpgrade(id),false);}
 assert.deepEqual(e.projects('water'),[]);p.craft.points=new D(10);assert.equal(e.buyUpgrade('crafting'),true);assert.ok(e.projects('water').length>0);
 p.organization.points=new D(3);assert.equal(e.supply().abundance.enabled,false);p.organization.total=new D(8);p.organization.points=new D(8);assert.equal(e.supply().abundance.enabled,true);
});

test('tending uses shared whole workers, accepts zero and preserves hut-based Fire capacity',t=>{
 const {p,e,D}=game(t);stage(p,D);p.shelter.homes=2;p.shelter.points=new D(10);
 for(const bad of [-1,6,1.5,NaN,Infinity])assert.equal(e.setFireTenders(bad),false);
 assert.equal(e.fireStatus().maximum,12);p.civ.fire=7;
 assert.equal(e.setFireTenders(5),true);assert.equal(e.supply().availableWorkers,3);
 assert.equal(e.dispatch('hunt'),true);assert.equal(e.supply().availableWorkers,0);
 assert.ok(e.dispatch('water'));assert.equal(p.civ.fireTenders,4);assert.equal(e.startProject('shelter-home'),false);
 assert.ok(e.recall('water'));
 assert.equal(e.setFireTenders(0),true);assert.equal(e.supply().availableWorkers,5);assert.equal(p.civ.fire,7);assert.equal(e.fireStatus().maximum,12);
});

test('empty, half and full Fire use the gain formula and tending can exceed capacity',t=>{
 const {engine,p,e,D}=game(t);stage(p,D);
 for(const workers of [1,2,3,5])for(const fill of [0,.5,1]){
  assert.equal(e.setFireTenders(workers),true);p.civ.fire=10*fill;
  near(e.fireStatus().gain,workers*(.5+1.5*fill*fill));
 }
 p.civ.fire=0;e.setFireTenders(3);engine.advance(1);near(p.civ.fire,.025);
 p.civ.fire=10;engine.advance(1);near(p.civ.fire,10+(6-100/60)/60);
});

test('both prestiges clear Fire and tenders, retaining upgrades and safe accumulated active Food',t=>{
 for(const id of ['craft','organization']){
  const {engine,p,e,D}=game(t);stage(p,D);p.points=new D(28);p.civ.fire=10;
  for(const key of ['hearth'])p.civ.improvements[key]=true;
  e.setFireTenders(3);e.setCooks(5);e.dispatch('gather');engine.advance(2);
  assert.match(e.prestigePreview(id).resetText,/stored Fire resets to 0/);assert.equal(e.prestige(id),true);
  assert.equal(p.civ.fire,0);assert.equal(p.civ.fireTenders,0);assert.equal(p.civ.cooks,0);assert.equal(e.fireStatus().maximum,10);
  for(const key of ['hearth'])assert.equal(p.civ.improvements[key],true);
  assert.equal(e.supply().storage.water,50);engine.exportPlayer();
 }
});

test('Population loss releases tenders before survival crews and leaves a valid save',t=>{
 const {engine,p,e,D}=game(t);stage(p,D);p.food.points=new D(0);p.water.points=new D(0);p.civ.improvements.gravity=false;
 e.setFireTenders(5);e.dispatch('hunt');engine.advance(10);
 assert.equal(p.points.toNumber(),7);assert.equal(p.civ.fireTenders,4);assert.equal(p.civ.actions.hunt.workers,3);assert.equal(e.supply().laborUsed,7);engine.exportPlayer();
});

test('actual PR12 codec export migrates once without retroactive fuel charges or changes to paid work',t=>{
 const fixture=require('../fixtures/civ-pre-fire-v08.json'),raw=JSON.parse(atob(fixture.player));
 const {engine,p,e}=game(t,fixture.player);
 assert.equal(p.civ.fire,0);assert.equal(p.civ.fireTenders,0);assert.equal(p.civ.cooks,0);
 assert.equal(p.civ.project,'water-storage');assert.equal(p.civ.projectWork,raw.civ.projectWork);
 assert.equal(p.civ.actions.gather.reward,raw.civ.actions.gather.reward);assert.equal(p.civ.actions.gather.remaining,raw.civ.actions.gather.remaining);assert.equal(Object.hasOwn(p.civ.actions.gather,'cookingBonus'),false);
 assert.equal(p.civ.improvements.hearth,true);assert.equal(e.supply().storage.food,100);assert.equal(e.supply().passiveProduction.food,0);
 engine.advance(10);assert.equal(p.civ.equipment["water-storage"],1);assert.equal(p.civ.fire,0);game(t,engine.exportPlayer());
});

test('invalid Fire and cooked snapshots reject without changing live state; chunks and reloads stay identical',t=>{
 const {engine,p,e,D}=game(t);stage(p,D);p.points=new D(12);p.shelter.homes=1;p.shelter.points=new D(6);p.civ.fire=1;e.setFireTenders(2);e.setCooks(5);e.dispatch('gather');engine.advance(2.25);
 const encoded=engine.exportPlayer();
 for(const change of [x=>x.civ.fire=-1,x=>x.civ.fire=1e200,x=>x.civ.fireTenders=6,x=>x.civ.fireTenders=2.5,x=>x.civ.cooks=6,x=>x.civ.actions.water.cookingBonus=1,x=>x.civ.actions.gather.cookingBonus=25,x=>x.points='2']){
  const raw=JSON.parse(atob(encoded));change(raw);assert.equal(engine.session.loadPlayer(btoa(JSON.stringify(raw))).ok,false);assert.equal(engine.exportPlayer(),encoded);
 }
 const one=game(t,encoded),chunks=game(t,encoded);one.engine.advance(70.75);
 for(const seconds of [.25,.5,3,7,60])chunks.engine.advance(seconds);
 assert.equal(one.engine.exportPlayer(),chunks.engine.exportPlayer());
});

test('two huts and three tenders fill Fire and buy hearths under quadratic burnout without Cooking spend',t=>{
 for(const spend of [false,true]){
  const {engine,p,e,D}=game(t);stage(p,D);p.points=new D(16);p.shelter.homes=2;p.shelter.points=new D(10);p.food.points=new D(1000);p.water.points=new D(1000);e.setFireTenders(3);
  let elapsed=0;
  while(elapsed<600){
   engine.advance(1);elapsed++;
   if(spend)for(const id of ['hearth']){if(!p.civ.improvements[id]){e.buyUpgrade(id);break;}}
   if(spend?p.civ.improvements.hearth:p.civ.fire>=e.fireStatus().maximum)break;
  }
  assert.ok(spend?elapsed>0&&elapsed<338:elapsed>341&&elapsed<600);
  console.log(`Synthetic two-hut/three-tender ${spend?'Shared hearths purchase':'full Fire'}: ${elapsed}s; 1× Cooking, one-second simulation.`);
 }
});

test('fullness boosts tending up to capacity and only surplus Fire adds extra burnout',t=>{
 const {p,e,D}=game(t);stage(p,D);
 assert.equal(e.setFireTenders(2),true);
 for(const [fire,gain,extra] of [[0,1,0],[5,1.75,0],[10,4,0],[10.5,4,0.5],[12,4,2]]){
  p.civ.fire=fire;
  const status=e.fireStatus();
  near(status.gain,gain);
  near(status.burnout,fire**2/60+extra);
  near(status.net,gain-fire**2/60-extra);
 }
 p.shelter.homes=2;
 near(e.fireStatus().burnout,12**2/60);
});

test('surplus burnout follows current capacity with exact debits and reload/chunk parity',t=>{
 const {engine,p,e,D}=game(t);stage(p,D);
 p.civ.trade.runs=1;p.civ.trade.unlocks.slots=true;p.civ.trade.active.slots=3;
 p.shelter.homes=18;p.civ.equipment.roofs=p.civ.equipment.bricks=6;p.shelter.points=new D(92);
 p.civ.fire=30;
 assert.equal(e.fireStatus().burnout,17);
 engine.advance(1);near(p.civ.fire,30-17/60);
 const save=engine.exportPlayer(),one=game(t,save),chunks=game(t,save);
 one.engine.advance(60);
 for(const seconds of [0.5,0.5,4,5,20,30])chunks.engine.advance(seconds);
 assert.equal(one.engine.exportPlayer(),chunks.engine.exportPlayer());
 for(const homes of [10,18]) {
  p.shelter.homes=homes;p.civ.fire=30;
  assert.equal(e.fireStatus().burnout,15 + (30 - (10 + homes)));
 }
});
