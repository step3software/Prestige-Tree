const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');
function game(t) {
    const engine = createBalanceEngine();
    engine.player.civ.trade.unlocks = {retention: false, slots: true, speed: true}; t.after(engine.dispose);
    const p=engine.player, D=p.points.constructor, e=engine.session.modRules.civilization;
    p.organization.points=p.organization.best=p.organization.total=new D(10);p.points=new D(48);e.prestige('organization');
    return {p,D,e,engine};
}
function regainMilestoneTen(p, D) {
    p.organization.points=p.organization.best = new D(10);
}
test('Time uses truly free workers once and excludes all actual caravan labor', t=>{
    const {p,D,e}=game(t);p.points=new D(8);p.food.points=new D(300);p.water.points=new D(100);
    e.dispatch('gather');e.dispatch('water');
    const free=e.supply().availableWorkers;e.advance(1);
    assert.ok(Math.abs(p.freeTime.points.toNumber()-free/60)<1e-10);
    e.setMerchants(2);e.sendCaravan();
    const before=p.freeTime.points.toNumber(),available=e.supply().availableWorkers;e.advance(1);
    assert.ok(Math.abs(p.freeTime.points.toNumber()-before-available/60)<1e-10);
});
test('Festival consumes every held Time, replaces bonus, preserves Money and clears all lower progress', t=>{
    const {p,D,e}=game(t);p.freeTime.points=new D(400);
    p.civ.trade.runs=1;p.money.unlocked=true;p.money.points=new D(77);p.civ.trade.active={food:0,water:0,retention: 0, slots: 2, speed: 1};p.civ.trade.pending={food:0,water:0,retention: 0, slots: 1, speed: 0};
    assert.equal(e.festivalMultiplier(100),2);assert.equal(e.festivalMultiplier(400),3);
    assert.equal(e.prestigePreview('freeTime').spent,400);assert.equal(e.prestige('freeTime'),true);
    assert.equal(p.freeTime.points.toNumber(),0);assert.equal(p.civ.festival.bonus,3);
    assert.equal(p.money.points.toNumber(),77);assert.equal(p.civ.trade.active.slots,2);assert.equal(p.civ.trade.pending.slots,1);
    p.freeTime.points=new D(25);assert.equal(e.prestige('freeTime'),false);assert.equal(p.civ.festival.bonus,3);
    regainMilestoneTen(p,D);e.prestige('freeTime');assert.equal(p.civ.festival.bonus,1.5);
    assert.equal(e.prestige('freeTime'),false);
    p.food.points=new D(0);const population=p.points.toNumber();e.advance(1);assert.equal(p.points.toNumber(),population,'bonus cannot bypass supplies');
});
test('challenge start clears Time/lower layers, each level rewards once and next level costs more', t=>{
    const {p,D,e}=game(t);p.freeTime.points=new D(400);e.prestige('freeTime');p.freeTime.points=new D(400);
    regainMilestoneTen(p,D);
    assert.equal(e.startFestivalChallenge('summer'),false);assert.equal(e.startFestivalChallenge('spring'),true);
    assert.equal(p.freeTime.points.toNumber(),0);assert.equal(p.organization.best.toNumber(),0);assert.equal(p.civ.festival.bonus,3);
    const requirement=e.summary().festival.target.required;
    assert.equal(e.node('freeTime').unlocked,false);regainMilestoneTen(p,D);
    p.freeTime.points=new D(requirement);p.civ.festival.earned=requirement;p.civ.festival.elapsed=900;
    assert.equal(e.summary().festival.qualifies,true);assert.equal(e.prestige('freeTime'),true);
    assert.equal(p.civ.festival.levels.spring,1);assert.equal(p.civ.festival.challenge,'');
    const bonus=p.civ.festival.bonus;assert.equal(e.prestige('freeTime'),false);assert.equal(p.civ.festival.bonus,bonus);
    regainMilestoneTen(p,D);e.startFestivalChallenge('spring');assert.equal(e.summary().festival.target.required,requirement*1.5);
    regainMilestoneTen(p,D);
    assert.equal(e.summary().festival.targets.find(row=>row.id==='summer').canStart,true);
});
test('either tier-three prestige restarts attempt clocks and banked Time cannot qualify', t=>{
    const {p,D,e}=game(t);p.civ.trade.runs=1;p.money.unlocked=true;p.freeTime.points=new D(1);e.prestige('freeTime');regainMilestoneTen(p,D);e.startFestivalChallenge('spring');p.freeTime.points=new D(80);p.civ.festival.earned=40;p.civ.festival.elapsed=20;
    regainMilestoneTen(p,D);
    p.money.points=new D(10);e.buySupply('speed');
    assert.equal(e.prestige('money'),true);assert.equal(p.freeTime.points.toNumber(),80);
    assert.equal(p.civ.festival.elapsed,0);assert.equal(p.civ.festival.earned,0);assert.equal(e.summary().festival.qualifies,false);
    p.civ.festival.elapsed=901;p.civ.festival.earned=30;assert.equal(e.summary().festival.qualifies,false);
    assert.equal(e.prestige('freeTime'),false);regainMilestoneTen(p,D);
    e.prestige('freeTime');assert.equal(p.civ.festival.levels.spring,0);assert.equal(p.civ.festival.challenge,'spring');assert.equal(p.civ.festival.elapsed,0);
});
test('Second target resolves on saved one-second boundary, and lower resets do not restart a clock', t=>{
    const {p,D,e}=game(t);
    p.freeTime.points=new D(1);e.prestige('freeTime');
    for(const id of ['spring','summer','autumn','winter','month','week','day','hour','minute'])p.civ.festival.levels[id]=1;
    regainMilestoneTen(p,D);e.startFestivalChallenge('second');regainMilestoneTen(p,D);e.advance(.5);assert.equal(p.civ.festival.elapsed,0);e.advance(.5);
    assert.equal(p.civ.festival.elapsed,1);assert.equal(e.summary().festival.qualifies,true);e.prestige('freeTime');assert.equal(p.civ.festival.levels.second,1);
    regainMilestoneTen(p,D);e.startFestivalChallenge('spring');p.points=new D(12);e.advance(1);const elapsed=p.civ.festival.elapsed;e.prestige('craft');assert.equal(p.civ.festival.elapsed,elapsed);
});
