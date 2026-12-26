const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
function game(t,save){const engine=createBalanceEngine(save);t.after(engine.dispose);const p=engine.player;return {engine,p,e:engine.session.modRules.civilization,D:p.points.constructor};}
function stage(p,D){
 p.organization.total=new D(9);p.organization.points=p.organization.best=new D(8);p.organization.points=new D(25);
 p.points=new D(100);p.shelter.homes=23;p.shelter.points=new D(94);
 p.civ.improvements.crafting=true;
}
test('Council uses current nine Organization and ignores lifetime and peak history',t=>{
 const {p,e,D}=game(t);p.organization.total=new D(100);p.organization.points=p.organization.best=new D(100);
 p.organization.points=new D(8);assert.equal(e.councilAvailable(),false);assert.equal(e.setCouncilScale(2),false);
 p.organization.points=new D(9);assert.equal(e.councilAvailable(),true);assert.equal(e.organizationMilestones()[8].earned,true);
 assert.equal(e.supply().councilWorkers,0);assert.equal(e.supply().availableWorkers,2);assert.equal(e.workerLimit(),5);
});

test('every scale raises real-worker limits without assigning staff or changing multiplier controls',t=>{
 const {p,e,D}=game(t);stage(p,D);
 for(let scale=1;scale<=5;scale++){
  assert.equal(e.setCouncilScale(scale),true);assert.equal(e.workerLimit(),Math.floor((scale===1?1.5:scale)*5));
  assert.equal(e.summary().workerLimit,Math.floor((scale===1?1.5:scale)*5));assert.equal(e.supply().councilWorkers,scale);
  assert.deepEqual(p.civ.overseers,{food:1,huts:1});assert.equal(p.civ.fireTenders,0);
  assert.equal(e.setOverseers('food',scale*5),true);assert.equal(e.setOverseers('huts',scale*5),true);
  assert.equal(e.setFireTenders(scale*5),true);assert.equal(e.setFireTenders(Math.floor((scale===1?1.5:scale)*5)+1),false);
  assert.equal(e.setRepeat('gather',scale*25),true);assert.equal(e.setHutRepeat(scale*25),true);
  assert.equal(e.summary().foodRepeatCap,scale*25);assert.equal(e.summary().hutRepeatCap,scale*25);
  assert.equal(e.supply().availableWorkers,100-scale*16);
  assert.equal(e.setRepeat('gather',scale*25+1),false);
  assert.equal(e.setHutRepeat(scale*25+1),false);
  assert.equal(e.setRouteLevel('gather',6),false);assert.equal(e.setCooks(e.workerLimit()+1),false);
  e.setRepeat('gather',0);e.setHutRepeat(0);e.setOverseers('food',1);e.setOverseers('huts',1);e.setFireTenders(0);
 }
 assert.equal(e.summary().rostersAvailable,true);assert.equal(e.setOverseers('food',2),true);
 assert.equal(e.summary().foodRepeatCap,10);assert.equal(e.setCouncilScale(6),false);
});
test('Council reductions trim settings and queues without changing paid snapshots',t=>{
 const {engine,p,e,D}=game(t);stage(p,D);e.setCouncilScale(5);
 e.setOverseers('food',25);e.setOverseers('huts',20);e.setFireTenders(15);
 p.craft.points=new D(1);e.setRepeat('gather',125);e.setHutRepeat(100);assert.equal(e.dispatch('gather'),true);assert.equal(e.startProject('digging'),true);
 const snapshot=JSON.stringify({action:p.civ.actions.gather,work:p.civ.projectWork,project:p.civ.project});
 assert.equal(e.setCouncilScale(2),true);
 assert.deepEqual(p.civ.overseers,{food:10,huts:10});
 assert.equal(p.civ.fireTenders,10);
 assert.equal(e.setCouncilScale(5),true);
 assert.equal(p.civ.fireTenders,10);
 assert.equal(JSON.stringify({action:{...p.civ.actions.gather,repeat:125},work:p.civ.projectWork,project:p.civ.project}),snapshot);
 assert.equal(p.civ.actions.gather.repeat,50);assert.equal(p.civ.hutRepeat,50);
});
test('Council and independent supervisors spend the shared workforce, and increases need real free labor',t=>{
 const {p,e,D}=game(t);stage(p,D);p.points=new D(16);assert.equal(e.setCouncilScale(2),true);
 e.setOverseers('food',5);e.setOverseers('huts',4);e.setRepeat('gather',25);e.setHutRepeat(20);e.setFireTenders(3);
 assert.equal(e.supply().laborUsed,14);assert.equal(e.supply().availableWorkers,2);
 assert.equal(e.setCouncilScale(5),false);assert.equal(e.setOverseers('huts',7),false);
 assert.equal(e.setFireTenders(6),false);
 assert.ok(e.dispatch('hunt'));assert.equal(p.civ.fireTenders,2);
 assert.ok(e.dispatch('water'));assert.equal(p.civ.fireTenders,1);
 assert.equal(p.civ.councilScale,2);assert.equal(p.civ.actions.gather.repeat,25);
 assert.ok(e.supply().laborUsed<=16);
});
test('Council reductions persist after returning crews, prestige and reload',t=>{
 const {engine,p,e,D}=game(t);stage(p,D);
 assert.equal(e.setCouncilScale(5),true);assert.equal(e.dispatch('gather'),true);
 assert.equal(e.prestige('craft'),true);
 assert.equal(p.civ.councilScale,1);assert.equal(e.supply().availableWorkers,0);
 assert.equal(e.recall('gather'),true);
 p.points=new D(12);assert.equal(e.supply().councilWorkers,1);
 assert.equal(game(t,engine.exportPlayer()).p.civ.councilScale,1);
});

test('shortages release higher tiers, managers, then Fire, Laborers, Food and Water in order',t=>{
 const {p,e,D}=game(t);stage(p,D);p.points=new D(11);p.shelter.homes=2;p.shelter.points=new D(10);
 p.food.points=new D(100);p.water.points=new D(10);
 assert.ok(e.sendCaravan());assert.ok(e.setCouncilScale(1));
 assert.ok(e.setHutRepeat(5));assert.ok(e.setRepeat('gather',5));
 assert.ok(e.setCooks(1));assert.ok(e.setFireTenders(1));
 assert.ok(e.startProject('shelter-home'));assert.ok(e.dispatch('hunt'));assert.ok(e.dispatch('water'));
 assert.equal(e.supply().availableWorkers,0);
 const c=p.civ;
 // Force the next shortage loss without allowing trips to finish.
 function loseOne(){
  c.shortage.elapsed=9;c.shortage.losses=0;
  e.advance(1);assert.ok(e.supply().laborUsed<=p.points.toNumber());
 }
 loseOne();assert.equal(c.trade.caravan.workers,0);assert.equal(c.trade.merchants,0);assert.equal(c.councilScale,1);
 loseOne();assert.equal(c.councilScale,0);assert.equal(c.hutRepeat,5);
 loseOne();assert.equal(c.overseers.huts,0);assert.equal(c.hutRepeat,0);assert.equal(c.overseers.food,1);
 loseOne();assert.equal(c.overseers.food,0);assert.equal(c.actions.gather.repeat,0);assert.equal(c.cooks,1);
 loseOne();assert.equal(c.cooks,0);assert.equal(c.fireTenders,1);
 loseOne();assert.equal(c.fireTenders,0);assert.equal(c.laborers,1);
 loseOne();assert.equal(c.laborers,0);assert.equal(c.actions.hunt.workers,3);
 loseOne();assert.equal(c.actions.hunt.workers,0);assert.equal(c.actions.water.workers,1);
 p.points=new D(20);e.advance(1);assert.equal(e.supply().laborUsed,1);
});

test('a partial loss trims only the displaced foreman and excess hut orders',t=>{
 const {engine,p,e,D}=game(t);stage(p,D);
 p.points=new D(5);p.food.points=new D(0);p.water.points=new D(10);
 assert.ok(e.setOverseers('huts',3));assert.ok(e.setOverseers('food',2));
 assert.ok(e.setHutRepeat(15));assert.ok(e.setRepeat('gather',10));
 p.civ.shortage.elapsed=9;e.advance(1);
 assert.deepEqual(p.civ.overseers,{huts:2,food:2});
 assert.equal(p.civ.hutRepeat,10);assert.equal(p.civ.actions.gather.repeat,10);
 const loaded=game(t,engine.exportPlayer());loaded.p.points=new D(10);
 assert.deepEqual(loaded.p.civ.overseers,{huts:2,food:2});
 assert.equal(loaded.p.civ.hutRepeat,10);
});

test('missing Council field migrates to zero; scaled staffing, queues and work reload through the normal codec',t=>{
 const {engine,p,e,D}=game(t);stage(p,D);
 const old=JSON.parse(atob(engine.exportPlayer()));delete old.civ.councilScale;
 const migrated=game(t,btoa(JSON.stringify(old)));assert.equal(migrated.p.civ.councilScale,0);
 assert.equal(migrated.p.organization.total.toString(),p.organization.total.toString());
 e.setCouncilScale(5);e.setOverseers('food',25);e.setOverseers('huts',25);e.setRepeat('gather',125);e.setHutRepeat(125);e.setFireTenders(25);e.dispatch('gather');e.startProject('shelter-home');
 const save=engine.exportPlayer(),loaded=game(t,save);assert.equal(loaded.engine.exportPlayer(),save);
 assert.equal(loaded.e.summary().foodRepeatCap,125);assert.equal(loaded.e.supply().councilWorkers,5);
 for(const change of [r=>r.civ.councilScale=0,r=>r.civ.councilScale=-1,r=>r.civ.councilScale=1.5,r=>r.civ.councilScale='2',r=>r.civ.councilScale=null,r=>r.civ.overseers.food=26,r=>r.civ.fireTenders=26,r=>r.civ.actions.gather.repeat=126,r=>r.civ.hutRepeat=126]){
  const candidate=JSON.parse(atob(save));change(candidate);assert.equal(engine.session.loadPlayer(btoa(JSON.stringify(candidate))).ok,false);assert.equal(engine.exportPlayer(),save);
 }
 for(const bad of [-1,6,1.5,NaN,Infinity,'2',null,undefined]){assert.equal(e.setCouncilScale(bad),false);assert.equal(engine.exportPlayer(),save);}
});
test('progression exposes Farming, Abundance, Irrigation and Council at the planned thresholds',t=>{
 const {p,e,D}=game(t);
 p.organization.points=p.organization.best=new D(5);assert.equal(e.upgrades('food').some(x=>x.id==='farming'),false);
 p.organization.points=p.organization.best=new D(7);assert.equal(e.upgrades('food').some(x=>x.id==='farming'),true);
 assert.equal(e.supply().abundance.enabled,true);
 p.civ.improvements.farming=true;
 p.organization.points=p.organization.best=new D(7);assert.equal(e.supply().abundance.enabled,true);assert.equal(e.summary().irrigationAvailable,false);
 p.organization.points=p.organization.best=new D(8);assert.equal(e.summary().irrigationAvailable,false);assert.equal(e.councilAvailable(),false);
 p.organization.points=new D(9);assert.equal(e.councilAvailable(),true);
 assert.deepEqual(e.organizationMilestones().slice(3,9).map(x=>x.name),['Overseers','Gravity-fed spring','Farming','Abundance','Communal labor','Village leadership']);
});

test('historical Council cannot bypass current Fire gates; unavailable assignments clear on reload',t=>{
 const {engine,p,e,D}=game(t);p.organization.total=new D(100);p.organization.best=new D(100);p.organization.points=new D(0);
 assert.equal(e.setCouncilScale(2),false);assert.equal(e.setFireTenders(1),false);
 p.civ.councilScale=2;p.civ.fireTenders=1;
 const loaded=game(t,engine.exportPlayer());assert.equal(loaded.e.councilAvailable(),false);assert.equal(loaded.e.supply().fireTenders,0);assert.equal(loaded.p.civ.councilScale,0);assert.equal(loaded.p.civ.fireTenders,0);
});
