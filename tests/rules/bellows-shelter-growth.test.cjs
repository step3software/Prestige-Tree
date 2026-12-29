const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
function game(t) {
    const engine=createBalanceEngine();t.after(engine.dispose);
    const p=engine.player;
    return {engine,p,D:p.points.constructor,r:engine.session.modRules.civilization};
}
function finish(g,id) {
    assert.equal(g.r.startProject(id),true);
    for(let tick=0;g.p.civ.project&&tick<500;tick++)g.engine.advance(1);
    assert.equal(g.p.civ.project,'');
}
test('fresh population builds its own housing after the first Organization prestige',t=>{
    const g=game(t),{p,r,D,engine}=g;
    assert.equal(p.points.toNumber(),2);assert.equal(p.shelter.points.toNumber(),2);
    engine.advance(12);assert.equal(p.points.toNumber(),2);assert.equal(r.supply().growing,false);
    assert.equal(r.prestige('craft'),false);
    assert.equal(r.prestige('organization'),true);
    finish(g,'shelter-home');assert.equal(p.shelter.points.toNumber(),6);
    p.food.points=p.water.points=new D(40);
    for(let i=0;i<120 && p.points.lt(4);i++) engine.advance(1);
    assert.equal(p.points.toNumber(),4);
    assert.equal(r.prestigeGain('craft'),3);
    assert.equal(r.prestige('craft'),true);assert.equal(p.shelter.points.toNumber(),2);
    const loaded=createBalanceEngine(engine.exportPlayer());t.after(loaded.dispose);
    assert.equal(loaded.player.shelter.points.toNumber(),2);
});
test('starvation stops at 1/2 and supplies restore 2/2 without a hut', t => {
    const {p,r,D,engine} = game(t);
    p.food.points = p.water.points = new D(0);
    engine.advance(120);
    assert.equal(p.points.toNumber(), 1);
    assert.equal(r.summary().housing, 2);
    assert.equal(r.supply().availableWorkers, 1);
    p.food.points = p.water.points = new D(10);
    engine.advance(60);
    assert.equal(p.points.toNumber(), 2);
    assert.equal(p.shelter.homes, 0);
    assert.equal(r.supply().growing, false);
});

test('existing settlements gain base shelter exactly once and keep their population', t => {
    const {engine} = game(t);
    const raw = JSON.parse(atob(engine.exportPlayer()));
    raw.version = '1.13';
    raw.points = '5';
    raw.shelter.homes = 1;
    raw.shelter.points = '4';
    const loaded = createBalanceEngine(raw);
    t.after(loaded.dispose);
    assert.equal(loaded.player.points.toNumber(), 5);
    assert.equal(loaded.player.shelter.points.toNumber(), 6);
    const again = createBalanceEngine(loaded.exportPlayer());
    t.after(again.dispose);
    assert.equal(again.player.shelter.points.toNumber(), 6);
});

test('bellows uses Basic crafting, flat Craft prices and additive output without extra tenders',t=>{
    const g=game(t),{p,r,D,engine}=g;
    p.organization.points=p.organization.best=new D(10);p.craft.points=new D(100);
    assert.equal(r.startProject('bellows'),false);assert.equal(r.summary().cookingVessels.some(row=>row.id==='bellows'),false);
    assert.equal(r.buyUpgrade('crafting'),true);
    assert.equal(r.summary().cookingVessels.find(row=>row.id==='bellows').description,'Feed the flames with a steady draft.');
    p.food.points=p.water.points=new D(100);assert.equal(r.setFireTenders(1),true);
    const output=[];
    for(let level=0;level<=3;level++) {
        p.civ.fire=5;const fire=r.fireStatus();output.push(fire.gain);
        assert.equal(p.civ.fireTenders,1);
        if(level<3) {
            const quote=r.projects('fire').find(row=>row.id==='bellows');
            assert.equal(quote.craftCost,1);assert.equal(quote.fireCost,0);assert.equal(quote.work,12*Math.pow(1.35,level));
            const craft=p.craft.points.toNumber();finish(g,'bellows');assert.equal(p.craft.points.toNumber(),craft-1);
        }
    }
    for(let level=0;level<=3;level++)assert.equal(output[level],output[0]*(1+0.5*level));
    assert.equal(r.startProject('bellows'),false);assert.equal(r.summary().cookingVessels.find(row=>row.id==='bellows').completed,true);
    p.civ.trade.runs=1;p.civ.trade.unlocks.slots=true;p.civ.trade.active.slots=1;assert.equal(r.startProject('bellows'),true);
    const loaded=createBalanceEngine(engine.exportPlayer());t.after(loaded.dispose);
    assert.equal(loaded.player.civ.equipment.bellows,3);assert.equal(loaded.player.civ.project,'bellows');
    p.points=new D(4);
    p.civ.trade.unlocks.retention=true;p.civ.trade.active.retention=2;assert.equal(r.prestige('craft'),true);assert.equal(p.civ.equipment.bellows,2);
});
test('Civic administration copy keeps its price and Festival still multiplies growth independently',t=>{
    const {p,r,D}=game(t);p.organization.points=p.organization.best=new D(25);
    const civic=r.upgrades('money').find(row=>row.id==='civic-administration');
    assert.equal(civic.description,'Gain the maximum available Organization on each prestige.');assert.equal(civic.costText,'500 Money');
    p.civ.festival.bonus=3;p.civ.festival.levels.spring=1;
    assert.equal(r.supply().festivalGrowth,5);assert.equal(r.supply().abundance.maximumMultiplier,4);
});
