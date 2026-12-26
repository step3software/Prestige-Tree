const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
const Decimal=require('../../js/technical/break_eternity.js');
function game(t,save){const engine=createBalanceEngine(save);t.after(engine.dispose);const p=engine.player;Object.assign(p.civ.features,{huts:true,hunting:true,buyables:false});p.civ.improvements.crafting=true;return {engine,p,e:engine.session.modRules.civilization};}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} expected ${b}`);

test('Shared hearths adds one extra Fire storage per hut without multiplying tending', t => {
    const {p,e,engine} = game(t);
    p.organization.points = new Decimal(3);
    p.points = new Decimal(10);
    p.civ.equipment.bellows = 2;
    p.civ.equipment.longhouse = 1;
    assert.ok(e.setFireTenders(2));
    p.civ.fire = 8;
    assert.ok(e.buyUpgrade('hearth'));
    near(p.civ.fire, 5);
    for (const huts of [0, 1, 3, 5]) {
        p.shelter.homes = huts;
        p.shelter.points = new Decimal(10 + 4 * huts);
        const s = e.supply();
        near(s.fire.gain, 2 * (0.5 + 1.5 * s.fire.fill ** 2) * 2);
        near(s.fire.maximum,10 + 2 * huts);
        near(s.fire.burnout, 25 / 60);
        assert.equal(s.storage.food, 100);
        assert.equal(s.passiveProduction.food, 0);
    }
    const before = e.fireStatus();
    const food = p.food.total.toNumber();
    engine.advance(1);
    near(p.civ.fire, 5 + (before.gain - before.burnout) / 60);
    near(p.food.total.toNumber(), food);
});

test('growth follows current Fire including fractional and over-cap Fire, stacking with other bonuses', t => {
    const {p,e,engine} = game(t);
    p.organization.points = new Decimal(3);
    p.shelter.homes = 1;
    p.shelter.points = new Decimal(6);
    p.civ.fire = 5;
    near(e.summary().tracker.growthRate, 1.5 * 1 / 12);
    p.civ.improvements.hearth = true;
    for (const fire of [0, 0.5, 5, 14]) {
        p.civ.fire = fire;
        near(e.summary().tracker.growthRate, 1.5 * (1 + Math.min(12,fire) * 0.1) / 12);
    }
    assert.ok(e.buyUpgrade('dancingFirelight'));
    near(p.civ.fire, 13);
    near(e.summary().tracker.growthRate, 1.5 * 2.2 * (1 + 0.2 * Math.sqrt(12)) / 12);
    engine.advance(1);
    near(p.civ.growth, e.summary().tracker.growthRate);
    p.food.points = new Decimal(0);
    assert.equal(e.supply().growing, false);
});

test('both prestiges retain hearth ownership and derive neutral multipliers after Fire and huts reset',t=>{
 for(const id of ['craft','organization']){
  const {p,e}=game(t);p.points=new Decimal(48);p.organization.total=new Decimal(9);p.organization.points=new Decimal(9);p.shelter.homes=10;p.shelter.points=new Decimal(42);p.civ.improvements.hearth=true;p.civ.fire=10;
  assert.equal(e.prestige(id),true);assert.equal(p.civ.improvements.hearth,true);assert.equal(p.civ.fire,0);near(e.supply().hearth.storage,0);near(e.supply().hearth.growth,1);assert.equal(e.supply().storage.food,100);assert.equal(e.supply().passiveProduction.food,0);
 }
});

test('hearths and partial Cooking remain deterministic across save and offline chunks',t=>{
 const {engine,p,e}=game(t);p.points=new Decimal(19);p.shelter.homes=5;p.shelter.points=new Decimal(22);p.organization.total=new Decimal(4);p.organization.points=new Decimal(4);p.food.points=new Decimal(55);p.water.points=new Decimal(50);
 p.civ.improvements.hearth=true;p.civ.fire=5;e.setFireTenders(2);e.setCooks(5);e.dispatch('gather');
 const one=game(t,engine.exportPlayer()),chunks=game(t,engine.exportPlayer());one.engine.advance(180);
 for(const seconds of [.25,11.75,6,12,30,60,60])chunks.engine.advance(seconds);
 assert.equal(one.engine.exportPlayer(),chunks.engine.exportPlayer());
});

test('Root cellars and Shared hearths independently scale storage with completed huts', t => {
    const {p,e,engine} = game(t);
    p.shelter.homes = 3;
    p.shelter.points = new Decimal(14);
    p.craft.points = new Decimal(2);
    assert.equal(e.buyUpgrade('rootCellars'),false);
    p.organization.points = new Decimal(1);
    assert.ok(e.buyUpgrade('rootCellars'));
    assert.equal(p.craft.points.toNumber(),0);
    assert.equal(e.supply().storage.food,115);
    assert.equal(e.fireStatus().maximum,13);
    p.organization.points = new Decimal(3);
    p.civ.fire = 3;
    assert.ok(e.buyUpgrade('hearth'));
    assert.equal(e.fireStatus().maximum,16);
    const loaded = game(t,engine.exportPlayer());
    assert.equal(loaded.e.supply().storage.food,115);
    assert.equal(loaded.e.fireStatus().maximum,16);
    loaded.p.shelter.homes = 0;
    assert.equal(loaded.e.supply().storage.food,100);
    assert.equal(loaded.e.fireStatus().maximum,10);
});
