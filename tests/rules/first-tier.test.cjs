const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function settlement(t, save) {
    const engine = createBalanceEngine(save, {migrationMode: 'prod'});
    t.after(engine.dispose);
    const p = engine.player, D = p.points.constructor;
    if (!save) {
        p.points = new D(12);
        p.organization.points = p.organization.best = new D(15);
        p.food.points = new D(90);
        p.water.points = new D(50);
        p.civ.improvements.farming = true;
    }
    return {engine, p, D, rules: engine.session.modRules.civilization};
}

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' vs ' + b);

test('Fire danger kills assigned tenders only, carries across reload, and spares the last person', t => {
    const {engine,p,rules} = settlement(t);
    p.civ.fire = 20;
    assert.ok(rules.setFireTenders(2));
    assert.equal(rules.fireStatus().risk.countdown,3);
    engine.advance(2);
    const other = settlement(t,engine.exportPlayer());
    assert.equal(other.rules.fireStatus().risk.countdown,1);
    other.engine.advance(1);
    assert.equal(other.p.points.toNumber(),11);
    assert.equal(other.p.civ.fireTenders,1);
    other.engine.advance(10);
    assert.equal(other.p.points.toNumber(),10);
    assert.equal(other.p.civ.fireTenders,0);
    p.points = new p.points.constructor(1);
    p.food.points = new p.points.constructor(0); // Isolate the last survivor from births.
    rules.setFireTenders(1);
    engine.advance(10);
    assert.equal(p.points.toNumber(),1);
});

test('Fire exposure scales by band and ends when the Fire cools', t => {
    const {p,rules} = settlement(t);
    rules.setFireTenders(1);
    for (const [heat,state,countdown] of [[10,'Controlled',0],[10.5,'Overheating',0],
        [11,'Dangerous',30],[12.5,'Raging',10],[15,'Inferno',3]]) {
        p.civ.fire = heat;
        const risk = rules.fireStatus().risk;
        assert.equal(risk.state,state);
        assert.equal(risk.countdown,countdown);
    }
    rules.advance(2);
    p.civ.fire = 5;
    rules.advance(1);
    assert.equal(p.civ.fireExposure,0);
});

test('Ingredients mix by weight and caravan contracts keep their paid quality after reload', t => {
    const {engine,p,rules,D} = settlement(t);
    p.food.points = new D(40);
    assert.ok(rules.dispatch('hunt'));
    rules.advance(40);
    const mix = p.civ.ingredients;
    close(mix.meat,24/(p.food.points.toNumber()+rules.supply().demand*1.25/60));
    close(mix.produce+mix.meat,1);
    close(rules.fireStatus().quality,1);
    p.civ.ingredients = {produce:0.2,meat:0.2,grain:0.6};
    p.food.points = new D(300);
    p.civ.fire = 8;
    rules.setCooks(3);
    close(rules.fireStatus().quality,1.47);
    p.civ.ingredients.grain = 0; p.civ.ingredients.beer = 0.6;
    assert.ok(rules.sendCaravan());
    close(p.civ.trade.caravan.reward,7.82);
    rules.setCooks(0);
    const loaded = settlement(t,engine.exportPlayer());
    loaded.engine.advance(30);
    close(loaded.p.money.points.toNumber(),7.82);
    assert.deepEqual(loaded.p.civ.ingredients,p.civ.ingredients);
});

test('Farmers continuously harvest through overflow, pause at zero and keep partial work on reload', t => {
    const {engine,p,rules,D} = settlement(t);
    assert.equal(rules.dispatch('farm'),false);
    assert.equal(rules.setRepeat('farm',1),false);
    p.food.points = new D(200);
    for(let i=0;i<3;i++) assert.ok(rules.changePlots(1));
    const total = p.food.total.toNumber();
    assert.ok(rules.setFarmers(3));
    assert.equal(rules.supply().availableWorkers,9);
    engine.advance(40);
    close(p.food.total.toNumber(),total);
    engine.advance(1);
    close(p.food.total.toNumber(),total+3.75);
    assert.ok(p.food.points.gt(100));
    assert.ok(rules.setFarmers(0));
    engine.advance(5);
    assert.equal(p.civ.field.elapsed,41);
    assert.ok(rules.setFarmers(3));
    const other = settlement(t,engine.exportPlayer());
    engine.advance(79);
    for (let tick=0;tick<158;tick++) other.engine.advance(0.5);
    close(p.food.total.toNumber(),total+150);
    assert.equal(p.civ.farmers,3);
    assert.equal(p.civ.field.elapsed,0);
    assert.equal(engine.exportPlayer(),other.engine.exportPlayer());
});

test('Late Farmers cannot backfill earlier work and irrigation is once per growing crop at 15', t => {
    const {p,rules,D} = settlement(t);
    rules.changePlots(1);
    rules.setFarmers(1);
    assert.equal(rules.irrigate(),false);
    rules.advance(15);
    p.organization.points = new D(14);
    assert.equal(rules.irrigate(),false);
    p.organization.points = new D(15);
    p.water.points = new D(21);
    assert.equal(rules.irrigate(),false);
    p.water.points = new D(50);
    assert.ok(rules.irrigate());
    assert.equal(rules.irrigate(),false);
    close(p.water.points.toNumber(),30);
    rules.advance(25);
    rules.setFarmers(5);
    assert.equal(rules.irrigate(),false);
    const total = p.food.total.toNumber();
    rules.advance(4);
    close(p.food.total.toNumber()-total,40);
    assert.equal(p.civ.field.irrigated,false);
    assert.equal(rules.summary().field.harvest,30);
});

test('Automatic sluice buys with available currencies and respects the reserve and milestone', t => {
    const {p,rules,D} = settlement(t);
    p.craft.points = new D(3);
    p.money.points = new D(8);
    assert.ok(rules.buyUpgrade('sluice'));
    p.civ.autoIrrigate = true;
    for(let i=0;i<3;i++) assert.ok(rules.changePlots(1));
    rules.setFarmers(3);
    p.water.points = new D(20);
    rules.advance(15);
    assert.equal(p.civ.field.irrigated,false);
    p.water.points = new D(50);
    rules.advance(1);
    assert.ok(p.civ.field.irrigated);
    rules.advance(44);
    close(p.food.total.toNumber(),130);
    assert.equal(p.civ.field.irrigated,false);
});

test('Manual seed charges scale, cancellation refunds only unplanted additions and changes wait for Planting', t => {
    const {p,rules,engine,D} = settlement(t);
    rules.setFarmers(2);
    engine.advance(5);
    assert.equal(p.civ.field.elapsed,0);
    p.food.points = new D(15);
    assert.ok(rules.changePlots(1));
    assert.ok(rules.changePlots(1));
    assert.equal(p.food.points.toNumber(),0);
    assert.equal(rules.changePlots(1),false);
    assert.equal(rules.changePlots(2),false);
    assert.ok(rules.changePlots(-1));
    assert.equal(p.food.points.toNumber(),10);
    assert.ok(rules.changePlots(1));
    p.food.points = new D(100);
    engine.advance(15);
    assert.equal(p.civ.field.plots,2);
    assert.equal(rules.summary().field.phase,'Growing');
    const food = p.food.points.toNumber();
    assert.ok(rules.changePlots(1));
    close(p.food.points.toNumber(),food-20);
    assert.equal(rules.summary().field.harvest,60);
    const other = settlement(t,engine.exportPlayer());
    const total = other.p.food.total.toNumber();
    other.engine.advance(45);
    assert.equal(other.p.civ.field.plots,3);
    close(other.p.food.total.toNumber()-total,50);
    assert.equal(other.rules.summary().field.harvest,90);
});

test('Deselecting during Harvest releases seed only at the boundary and can stop all plots', t => {
    const {p,rules,engine} = settlement(t);
    rules.changePlots(1);
    rules.setFarmers(1);
    const total = p.food.total.toNumber();
    engine.advance(59);
    const stock = p.food.points.toNumber();
    assert.ok(rules.changePlots(-1));
    assert.equal(rules.changePlots(-1),false);
    assert.ok(rules.changePlots(1));
    close(p.food.points.toNumber(),stock);
    assert.ok(rules.changePlots(-1));
    engine.advance(61);
    close(p.food.total.toNumber()-total,30);
    assert.equal(p.civ.field.plots,0);
    assert.equal(p.civ.farmers,1);
});

test('Growing takes 25 seconds unattended and Crop tending pays only for staffed growth time', t => {
    const {p,rules,engine,D} = settlement(t);
    p.craft.points = new D(5);
    p.food.points = new D(200);
    p.civ.improvements.farming = false;
    assert.equal(rules.buyUpgrade('cropTending'),false);
    assert.equal(rules.changePlots(1),false);
    p.civ.improvements.farming = true;
    assert.ok(rules.buyUpgrade('cropTending'));
    assert.equal(rules.buyUpgrade('cropTending'),false);
    assert.equal(p.craft.points.toNumber(),0);
    close(p.food.points.toNumber(),125);
    rules.changePlots(1);
    rules.setFarmers(3);
    engine.advance(5);
    assert.equal(rules.summary().field.phase,'Growing');
    engine.advance(10);
    rules.setFarmers(0);
    const other = settlement(t,engine.exportPlayer());
    other.engine.advance(15);
    assert.equal(other.rules.summary().field.phase,'Harvest');
    close(other.rules.summary().field.harvest,30*1.12);
    other.engine.advance(5);
    assert.equal(other.p.civ.field.elapsed,40);
    const total = other.p.food.total.toNumber();
    other.rules.setFarmers(5);
    other.engine.advance(4);
    close(other.p.food.total.toNumber()-total,30*1.12-5);
    assert.equal(other.p.civ.field.tended,0);
});

test('Independent plot selections survive reload and change timing only on the next cycle', t => {
    const {rules,engine} = settlement(t);
    rules.setFarmers(1);
    for (let i=0; i<3; i++) assert.ok(rules.changePlots(1));
    assert.equal(rules.summary().field.remaining,45);
    engine.advance(45);
    assert.equal(rules.summary().field.remaining,25);
    assert.ok(rules.togglePlot(1));
    assert.equal(rules.togglePlot(3),false);
    const loaded = settlement(t,engine.exportPlayer());
    assert.deepEqual(Array.from(loaded.rules.summary().field.plan),[true,false,true]);
    loaded.engine.advance(25);
    assert.equal(loaded.rules.summary().field.remaining,60);
    loaded.engine.advance(60);
    assert.equal(loaded.rules.summary().field.plots,2);
    assert.equal(loaded.rules.summary().field.remaining,30);
    loaded.engine.advance(30);
    assert.equal(loaded.rules.summary().field.remaining,25);
    loaded.engine.advance(25);
    assert.equal(loaded.rules.summary().field.remaining,40);
});

test('Paid seed toggles refund and recharge independently of standing plots', t => {
    const {p,rules,engine} = settlement(t);
    rules.changePlots(1);
    rules.setFarmers(1);
    engine.advance(1);
    const food = p.food.points.toNumber();
    rules.changePlots(1);
    rules.togglePlot(0);
    close(p.food.points.toNumber(),food-10);
    assert.equal(rules.summary().field.seeds,0);
    rules.togglePlot(1);
    close(p.food.points.toNumber(),food);
    rules.togglePlot(0);
    rules.togglePlot(1);
    close(p.food.points.toNumber(),food-10);
    assert.equal(rules.summary().field.seeds,5);
});

test('Copper sickles save progressively less time without changing Grain yield', t => {
    const {rules,p} = settlement(t);
    rules.changePlots(1);
    rules.setFarmers(1);
    rules.advance(40);
    const times = [];
    for (let level=0; level<=10; level++) {
        p.civ.equipment.sickles = level;
        const field = rules.summary().field;
        close(field.harvest,30);
        const duration = 20 / field.speed;
        close(duration * field.rate,25);
        assert.ok(duration > 10);
        if (level > 0) assert.ok(duration < times[level-1]);
        if (level > 1) assert.ok(times[level-1]-duration < times[level-2]-times[level-1]);
        times.push(duration);
    }
    close(times[1],15);
    close(times[2],40/3);
    close(times[3],12.5);
});

test('A mixed diet scales each bonus exactly once and empty stores provide none', t => {
    const {p,rules:r,D} = settlement(t);
    p.civ.fire = 10;
    p.civ.school.science.earned.preservation = true;
    p.civ.ingredients = {produce:0.2,meat:0,grain:0,smoked:0.3,bread:0.3,beer:0.2};
    const baseline = r.summary();
    close(baseline.fire.quality,1);
    for (const key of ['foodGrowth','foodWork','efficiency','tradeValue','beerTime','preservation']) close(baseline.fire[key],0);
    for (const item of baseline.foodMix) for (const value of Object.values(item.effects)) close(value,0);
    assert.ok(r.setCooks(3));
    const f = r.fireStatus();
    close(f.quality,1.47);
    close(f.foodGrowth,0.25 * 0.47);
    close(f.foodWork,0.15 * 0.47);
    close(f.efficiency,0.25 * 0.47);
    close(f.tradeValue,0.47);
    close(f.beerTime,0.1 * 0.47);
    close(f.preservation,0.15 * 0.47);
    p.food.points = new D(0);
    const empty = r.fireStatus();
    for (const key of ['foodGrowth','foodWork','efficiency','tradeValue','beerTime','preservation']) close(empty[key],0);
});

test('Meat accelerates actual construction, Beer generates Time, and preservation cannot create Food', t => {
    const {p,rules:r,D} = settlement(t);
    p.civ.ingredients = {produce:0,meat:1,grain:0};
    p.civ.fire = 10;
    assert.ok(r.setCooks(1));
    assert.ok(r.startProject('shelter-home'));
    const base = 1 + 0.15 * 15;
    r.advance(1);
    close(p.civ.projectWork,base * 1.1);
    p.civ.ingredients = {produce:0,meat:0,grain:1};
    const rate = r.summary().festival.rate;
    p.civ.ingredients.grain = 0; p.civ.ingredients.beer = 1;
    const before = p.freeTime.points.toNumber();
    r.advance(1);
    close(p.freeTime.points.toNumber()-before,1.1 * rate / 60);
    p.civ.ingredients = {produce:0,meat:0,grain:0,smoked:1};
    p.civ.school.science.earned.preservation = true;
    p.civ.fire = 10;
    p.food.points = new D(200);
    close(r.supply().spoilage.food,(200-r.supply().storage.food)*0.9);
    p.civ.equipment.copperPots = 9;
    assert.ok(r.setCooks(5));
    assert.ok(r.fireStatus().quality>2);
    close(r.supply().spoilage.food,0);
});

test('A pre-rework paid caravan keeps its former quality multiplier until return', t => {
    const {p,rules:r,engine,D} = settlement(t);
    p.food.points = new D(300);
    assert.ok(r.sendCaravan());
    Object.assign(p.civ.trade.caravan,{quality:2.005,reward:10.025});
    const loaded = settlement(t,engine.exportPlayer());
    loaded.engine.advance(30);
    close(loaded.p.money.points.toNumber(),10.025);
});
