const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');
const Decimal = require('../../js/technical/break_eternity.js');
function game(t) {
    const engine = createBalanceEngine(); t.after(engine.dispose);
    const p = engine.player, e = engine.session.modRules.civilization;
    // Current milestone 7 enables the curves and determines actual upkeep.
    p.points=new Decimal(5); p.organization.points=p.organization.best=new Decimal(7);
    p.food.points = new Decimal(3); p.water.points = new Decimal(3);
    return {engine,p,e};
}
function housing(p, homes) { p.shelter.homes=homes; p.shelter.points=new Decimal(2+4*homes); }
function close(actual, expected) { assert.ok(Math.abs(actual-expected)<1e-9, actual+' != '+expected); }

test('Food, Water and Shelter independently add zero to one to the growth multiplier', t => {
    const {p,e} = game(t);
    close(e.supply().abundance.multiplier,1);
    p.food.points=new Decimal(100);
    close(e.supply().abundance.food.bonus,1);
    close(e.supply().abundance.water.bonus,0);
    close(e.supply().abundance.shelter.bonus,0);
    close(e.supply().abundance.multiplier,2);
    p.food.points=new Decimal(3);p.water.points=new Decimal(50);
    close(e.supply().abundance.food.bonus,0);
    close(e.supply().abundance.water.bonus,1);
    close(e.supply().abundance.multiplier,2);
    p.water.points=new Decimal(3);housing(p,8);
    close(e.supply().abundance.shelter.bonus,1);
    close(e.supply().abundance.multiplier,2);
    p.food.points=new Decimal(100);p.water.points=new Decimal(50);
    close(e.supply().abundance.multiplier,4);
    p.food.points=new Decimal(3);
    close(e.supply().abundance.water.bonus,1);
    close(e.supply().abundance.shelter.bonus,1);
    close(e.supply().abundance.multiplier,3,'No multiplication or weakest-input gate');
});

test('reserve curves are zero through sixty seconds of actual upkeep and full near capacity', t => {
    const {p,e} = game(t);
    const threshold=e.supply().abundance.food.threshold;
    for(const value of [0,threshold-1,threshold]) {
        p.food.points=new Decimal(value);
        close(e.supply().abundance.food.bonus,0);
    }
    p.food.points=new Decimal(threshold+0.01);
    assert.ok(e.supply().abundance.food.bonus>0);
    for(const [stock, bonus] of [[26.375,0.46875],[47.75,1.5],[69.125,2.53125],[90.5,3],[100,3]]) {
        p.food.points=new Decimal(threshold+(stock-5)/95*(100-threshold));
        close(e.supply().abundance.food.bonus,bonus/3);
    }
    p.points=new Decimal(8);housing(p,1);p.organization.points=new Decimal(10);
    p.food.points=new Decimal(6.25);p.water.points=new Decimal(5);
    close(e.supply().abundance.food.threshold,6.25,'Eight people at 1.25 Food divided by 1.6');
    close(e.supply().abundance.water.threshold,5);
    close(e.supply().abundance.food.coverageSeconds,60);
    close(e.supply().abundance.multiplier,1);
});

test('small full stores cannot claim abundance when they cannot hold sixty seconds of upkeep', t => {
    const {p,e} = game(t);
    p.points=new Decimal(160);housing(p,40);
    p.food.points=new Decimal(100);p.water.points=new Decimal(50);
    close(e.supply().abundance.food.bonus,0);
    close(e.supply().abundance.water.bonus,0);
    assert.ok(Number.isFinite(e.supply().abundance.multiplier));
});

test('housing curve uses unbuffed fill time, tapers at sixty seconds and accounts for partial growth', t => {
    const {p,e} = game(t);
    p.points=new Decimal(5);housing(p,2);
    close(e.supply().abundance.shelter.fillSeconds,60);
    close(e.supply().abundance.shelter.bonus,0);
    housing(p,7);
    close(e.supply().abundance.shelter.fillSeconds,300);
    close(e.supply().abundance.shelter.bonus,1);
    p.points=new Decimal(3);housing(p,4);
    close(e.supply().abundance.shelter.fillSeconds,180);
    close(e.supply().abundance.shelter.bonus,0.5);
    p.food.points=new Decimal(100);p.water.points=new Decimal(50);
    close(e.supply().abundance.shelter.bonus,0.5,'Supply bonuses do not change the housing input');
    p.civ.growth=0.5;
    close(e.supply().abundance.shelter.fillSeconds,174);
    assert.ok(e.supply().abundance.shelter.bonus<0.5);
});

test('normal growth remains twelve seconds per person while full abundance reaches four times that rate', t => {
    const baseline=game(t);housing(baseline.p,3);
    baseline.p.organization.points=new Decimal(0);baseline.p.points=new Decimal(7);baseline.p.food.points=new Decimal(7);baseline.p.water.points=new Decimal(7);
    baseline.engine.advance(12);
    assert.equal(baseline.p.points.toNumber(),8);
    close(baseline.p.civ.growth,0);
    const rich=game(t);housing(rich.p,11);
    rich.p.civ.improvements.hearth=true;rich.p.civ.improvements.crafting=true;rich.p.civ.equipment["water-storage"]=2;
    rich.p.food.points=new Decimal(260);rich.p.water.points=new Decimal(130);
    rich.engine.advance(12);
    assert.equal(rich.p.points.toNumber(),9);
    close(rich.p.civ.growth,0);
    close(rich.e.supply().abundance.multiplier,4);
});

test('abundance never bypasses empty supplies or housing capacity', t => {
    const {engine,p,e} = game(t);housing(p,11);
    p.food.points=new Decimal(0);p.water.points=new Decimal(50);
    assert.ok(e.supply().abundance.multiplier>1);
    assert.equal(e.supply().growing,false);
    engine.advance(1);
    assert.equal(p.points.toNumber(),5);close(p.civ.growth,0);
    p.points=new Decimal(8);housing(p,0);
    p.food.points=new Decimal(100);p.water.points=new Decimal(50);
    engine.advance(30);
    assert.equal(p.points.toNumber(),8);close(p.civ.growth,0);
});

test('raising only curve weights can produce multiple births per second without invalid progress or excess housing', t => {
    const {engine,p} = game(t);housing(p,11);
    p.civ.improvements.hearth=true;p.civ.improvements.crafting=true;p.civ.equipment["water-storage"]=2;
    p.food.points=new Decimal(260);p.water.points=new Decimal(130);
    // A source-only tuning experiment in memory; the actual game is unchanged.
    const fs=require('node:fs'),path=require('node:path');
    const source=['progression-data','progression','civilization'].map(id => fs.readFileSync(path.join(__dirname,'../../js/'+id+'.js'),'utf8')).join('\n').replaceAll('maxBonus: 1','maxBonus: 9');
    const createTunedRules=new Function('Decimal',source+'\nreturn createCivilizationRules;')(Decimal);
    const tuned=createTunedRules({saveState:{player:p}});
    close(tuned.supply().abundance.multiplier,28);
    tuned.advance(3);
    assert.equal(p.points.toNumber(),12);
    assert.ok(p.civ.growth>=0&&p.civ.growth<1);
    assert.equal(engine.session.saveCommands.saveCodec().encodePlayer(p).ok,true);
    housing(p,3);p.points=new Decimal(13);p.civ.growth=0.7;
    tuned.advance(1);
    assert.equal(p.points.toNumber(),14,'Stop at capacity during a multi-birth step');
    close(p.civ.growth,0);
    assert.equal(engine.session.saveCommands.saveCodec().encodePlayer(p).ok,true);
});

test('abundance and partial growth stay deterministic across offline chunks and save/load', t => {
    const a=game(t);housing(a.p,11);
    a.p.civ.improvements.hearth=true;a.p.civ.improvements.crafting=true;a.p.civ.equipment["water-storage"]=2;
    a.p.food.points=new Decimal(260);a.p.water.points=new Decimal(130);a.p.civ.growth=0.37;
    const seed=a.engine.exportPlayer();
    const b=createBalanceEngine(seed);t.after(b.dispose);
    const c=createBalanceEngine(seed);t.after(c.dispose);
    a.engine.advance(17.5);
    for(let step=0;step<350;step++)b.advance(0.05);
    c.advance(10);
    const restored=createBalanceEngine(c.exportPlayer());t.after(restored.dispose);restored.advance(7.5);
    for(const p of [b.player,restored.player]) {
        assert.equal(p.points.toString(),a.p.points.toString());
        assert.equal(p.food.points.toString(),a.p.food.points.toString());
        assert.equal(p.water.points.toString(),a.p.water.points.toString());
        close(p.civ.growth,a.p.civ.growth);
        assert.ok(p.civ.growth>=0&&p.civ.growth<1);
    }
});
