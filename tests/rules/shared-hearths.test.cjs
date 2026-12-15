const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
const Decimal=require('../../js/technical/break_eternity.js');
function game(t,save){const engine=createBalanceEngine(save);t.after(engine.dispose);const p=engine.player;Object.assign(p.civ.features,{huts:true,hunting:true,buyables:false});p.civ.improvements.crafting=true;return {engine,p,e:engine.session.modRules.civilization};}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} expected ${b}`);

test('hearth storage uses current whole tens and income uses Fire fullness, without housing or labor changes',t=>{
 const {p,e}=game(t);p.shelter.homes=3;p.shelter.points=new Decimal(12);
 for(const population of [1,5,9,10,19,20,29,30,49,50,100,19,9])for(const fill of [0,.5,1]){
  p.points=new Decimal(population);p.civ.fire=16*fill;p.civ.improvements.hearth=true;
  const groups=Math.floor(population/10),s=e.supply();
  assert.equal(s.storage.food,100+50*groups);near(s.passiveProduction.food,4*groups*fill);
  assert.equal(s.support,12);assert.equal(s.availableWorkers,population);
 }
});

test('spending Fire reduces hearth income immediately while its storage stays',t=>{
 const {p,e}=game(t);p.points=new Decimal(20);p.organization.total=new Decimal(4);p.organization.points=new Decimal(4);
 p.civ.improvements.clay=true;p.civ.improvements.hearth=true;p.craft.points=new Decimal(2);p.civ.fire=10;
 assert.equal(e.supply().storage.food,200);near(e.supply().passiveProduction.food,8);
 p.civ.equipment['water-storage']=3;assert.equal(e.startProject('jars'),true);assert.equal(p.civ.fire,8);assert.equal(p.craft.points.toNumber(),0);near(e.supply().passiveProduction.food,6.4);assert.equal(e.supply().storage.food,200);
 e.setCooks(5);near(e.supply().passiveProduction.food,6.4);
 p.civ.fire=0;near(e.supply().passiveProduction.food,0);assert.equal(e.supply().storage.food,200);
});

test('hearths deliver real Food above storage and stay outside Cooking',t=>{
 const {engine,p,e}=game(t);p.points=new Decimal(10);p.civ.improvements.hearth=true;p.civ.fire=10;p.food.points=new Decimal(40);p.water.points=new Decimal(50);
 engine.advance(60);const earned=p.food.total.toNumber()-10;assert.ok(earned>3&&earned<4);near(p.food.points.toNumber(),30+earned);
 p.food.points=new Decimal(150);const total=p.food.total.toNumber();engine.advance(1);const gain=p.food.total.toNumber()-total;assert.ok(gain>0);near(p.food.points.toNumber(),150+gain-10/60);
 p.food.points=new Decimal(10);e.setCooks(5);e.dispatch('gather');
 assert.ok(e.supply().production.food>36&&e.supply().production.food<40);engine.advance(10);
 assert.equal(p.civ.actions.gather.completed,1);assert.ok(e.supply().passiveProduction.food>0&&e.supply().passiveProduction.food<4);
 assert.ok(p.food.total.toNumber()>total+6&&p.food.total.toNumber()<total+6+4/6);
});

test('shortage population loss lowers storage without erasing excess stored Food',t=>{
 const {engine,p,e}=game(t);p.points=new Decimal(20);p.civ.improvements.hearth=true;p.civ.fire=10;p.food.points=new Decimal(200);p.water.points=new Decimal(0);
 // Ten quadratic-burnout ticks leave 9.729006335987602 Fire; one population group earns 40% of that per minute.
 engine.advance(10);assert.equal(p.points.toNumber(),19);assert.equal(e.supply().storage.food,150);near(e.supply().passiveProduction.food,3.891602534395041);assert.ok(p.food.points.gt(150));
});

test('both prestiges retain hearth ownership and derive zero benefits at five people',t=>{
 for(const id of ['craft','organization']){
  const {p,e}=game(t);p.points=new Decimal(48);p.organization.total=new Decimal(9);p.organization.points=new Decimal(9);p.shelter.homes=10;p.shelter.points=new Decimal(40);p.civ.improvements.hearth=true;p.civ.fire=10;
  assert.equal(e.prestige(id),true);assert.equal(p.civ.improvements.hearth,true);assert.equal(p.civ.fire,0);assert.equal(e.supply().storage.food,100);assert.equal(e.supply().passiveProduction.food,0);
 }
});

test('hearths and partial Cooking remain deterministic across save and offline chunks',t=>{
 const {engine,p,e}=game(t);p.points=new Decimal(19);p.shelter.homes=5;p.shelter.points=new Decimal(20);p.organization.total=new Decimal(4);p.organization.points=new Decimal(4);p.food.points=new Decimal(55);p.water.points=new Decimal(50);
 p.civ.improvements.hearth=true;p.civ.fire=5;e.setFireTenders(2);e.setCooks(5);e.dispatch('gather');
 const one=game(t,engine.exportPlayer()),chunks=game(t,engine.exportPlayer());one.engine.advance(180);
 for(const seconds of [.25,11.75,6,12,30,60,60])chunks.engine.advance(seconds);
 assert.equal(one.engine.exportPlayer(),chunks.engine.exportPlayer());
});

test('hearth-adjusted Food capacity changes only its abundance curve and cannot fake stored reserves',t=>{
 const {p,e}=game(t);p.organization.total=new Decimal(8);p.organization.points=new Decimal(8);p.points=new Decimal(20);p.food.points=new Decimal(50);p.water.points=new Decimal(50);p.shelter.homes=12;p.shelter.points=new Decimal(48);p.civ.fire=34;
 const before=e.supply().abundance;p.civ.improvements.hearth=true;const after=e.supply();
 assert.equal(after.storage.food,200);near(after.passiveProduction.food,8);assert.equal(after.abundance.water.bonus,before.water.bonus);assert.equal(after.abundance.shelter.bonus,before.shelter.bonus);assert.ok(after.abundance.food.bonus<before.food.bonus);
 p.food.points=new Decimal(0);assert.equal(e.supply().abundance.food.bonus,0);assert.equal(e.supply().growing,false);near(e.supply().passiveProduction.food,8);
});
