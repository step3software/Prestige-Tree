const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
function game(t,save){const engine=createBalanceEngine(save,{migrationMode:"prod"});t.after(engine.dispose);const p=engine.player;return {engine,p,e:engine.session.modRules.civilization,D:p.points.constructor};}
function funded(g){const {p,e,D}=g;p.craft.points=new D(500);p.organization.total=new D(10);p.organization.points=new D(10);p.points=new D(8);p.civ.improvements.gravity=true;p.food.points=new D(50);p.water.points=new D(50);for(const id of ['crafting','clay','copper']){p.civ.fire={crafting:0,clay:20,copper:30}[id];assert.equal(e.buyUpgrade(id),true);}}
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);

test('material unlocks cost 10/20/30 and reveal equipment in resource tabs without buying it',t=>{
 const g=game(t),{p,e,D}=g;
 assert.deepEqual(e.equipmentProjects(),[]);
 p.organization.points=new D(3);
 assert.equal(e.buyUpgrade('hunting'),false);
 for(const [id,cost] of [['crafting',10],['clay',20],['copper',30]]){
  p.civ.fire=id==='crafting'?0:cost;
  p.craft.points=new D(cost-1);const before=JSON.stringify(p);assert.equal(e.buyUpgrade(id),false);assert.equal(JSON.stringify(p),before);
  p.craft.points=new D(cost);
  if(id!=='crafting'){p.civ.fire=cost-0.01;const insufficient=JSON.stringify(p);assert.equal(e.buyUpgrade(id),false);assert.equal(JSON.stringify(p),insufficient);p.civ.fire=cost;}
  assert.equal(e.buyUpgrade(id),true);assert.equal(p.civ.fire,0);assert.equal(p.craft.points.toNumber(),0);assert.equal(e.buyUpgrade(id),false);
 }
 assert.equal(e.equipmentProjects().length,10);assert.deepEqual(e.projects("craft"),[]);assert.equal(p.civ.equipment.hunting,0);
});
test('historical malformed discovery flags reject before migration and preserve the live settlement',t=>{
 const g=game(t),{engine}=g;funded(g);const encoded=engine.exportPlayer();
 for(const field of ['buyables','hunting']){
  const raw=JSON.parse(atob(encoded));raw.shelter.points=String(Number(raw.shelter.points)+8);raw.version='0.8';raw.civ.trade.repeat=false; delete raw.civ.equipment;raw.civ.features[field]='invalid';
  const result=engine.session.loadPlayer(btoa(JSON.stringify(raw)));
  assert.equal(result.ok,false,field+' must be validated before conversion');
  assert.equal(engine.exportPlayer(),encoded);
 }
});
test('saved pending supervisors share Fire and active crews without overbooking with current unlocks',t=>{
 const g=game(t),{p,e,engine,D}=g;funded(g);p.shelter.homes=2;p.shelter.points=new D(8);p.organization.points=p.organization.total=new D(8);p.points=new D(7);p.civ.features.hunting=true;
 e.setWaterWorkers(2);assert.equal(e.setFireTenders(2),true);assert.equal(e.dispatch('hunt'),true);assert.equal(e.dispatch('water'),true);
 p.organization.points=p.organization.total=new D(9);p.food.points=new D(10);p.civ.actions.gather.repeat=4;p.civ.hutRepeat=4;
 assert.equal(e.supply().councilWorkers,0,'Newly unlocked Council yields to existing paid crews');
 const loaded=game(t,engine.exportPlayer());assert.equal(loaded.e.supply().overseerWorkers,0);assert.equal(loaded.e.supply().foremanWorkers,0);
 for(let i=0;i<30;i++){loaded.engine.advance(1);assert.ok(loaded.e.supply().laborUsed<=loaded.p.points.toNumber());}
 assert.equal(loaded.p.civ.actions.gather.repeat,0);assert.deepEqual(loaded.p.civ.overseers,{food:0,huts:0});loaded.engine.exportPlayer();
});
