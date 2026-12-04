const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
function game(t,save){const engine=createBalanceEngine(save);t.after(engine.dispose);return {engine,p:engine.player,e:engine.session.modRules.civilization,D:engine.player.points.constructor};}
test('in-flight caravan and Time/challenge counters survive codec and chunked offline advancement once',t=>{
    const {engine,p,e,D}=game(t);p.organization.points=p.organization.best=p.organization.total=new D(10);e.chooseBranch('money');
    p.civ.tierThreeUnlocked.freeTime=p.freeTime.unlocked=true;p.points=new D(8);p.food.points=p.water.points=new D(100);e.setMerchants(2);e.sendCaravan();e.advance(4.5);
    const loaded=game(t,engine.exportPlayer());e.advance(25.5);for(let n=0;n<51;n++)loaded.e.advance(.5);
    assert.equal(loaded.p.money.points.toString(),p.money.points.toString());assert.equal(p.money.points.toNumber(),10);
    assert.equal(loaded.p.freeTime.points.toString(),p.freeTime.points.toString());assert.deepEqual(loaded.p.civ.festival,p.civ.festival);
});
test('old selected-branch saves default new state without fabricating other branch or rewards',t=>{
    const {engine,p,e,D}=game(t);p.organization.best=p.organization.points=p.organization.total=new D(10);e.chooseBranch('freeTime');
    const raw=JSON.parse(Buffer.from(engine.exportPlayer(),'base64').toString());raw.version='0.97';delete raw.civ.tierThreeUnlocked;delete raw.civ.trade;delete raw.civ.festival;
    const loaded=game(t,Buffer.from(JSON.stringify(raw)).toString('base64'));
    assert.equal(loaded.p.civ.tierThreeUnlocked.freeTime,true);assert.equal(loaded.p.civ.tierThreeUnlocked.money,false);assert.equal(loaded.p.civ.festival.bonus,1);assert.equal(loaded.p.civ.trade.runs,0);
});
test('malformed manifests, crews, clocks, locked levels and discoveries reject without replacing live state',t=>{
    const {engine,p}=game(t);const codec=engine.session.saveCommands.saveCodec();const original=engine.exportPlayer();
    const mutations=[r=>r.civ.trade.pending.slots=4,r=>r.civ.trade.active.speed=-1,r=>r.civ.trade.caravan={remaining:20,duration:30,workers:6,reward:30},r=>r.civ.festival.elapsed=-1,r=>r.civ.festival.levels.second=1,r=>r.civ.tierThreeUnlocked.money='yes',r=>r.civ.festival.earned=1];
    for(const mutate of mutations){const raw=JSON.parse(Buffer.from(original,'base64').toString());mutate(raw);assert.equal(codec.decodePlayer(raw).ok,false);assert.equal(engine.player,p);assert.equal(engine.exportPlayer(),original);}
});
test('storage denial preserves durable Trade state and original ptr; saving recovers with the same active manifest',t=>{
    const {createRuntime}=require('../support/game-runtime.cjs');
    const runtime=createRuntime({bridge:false,storage:{ptr:'untouched-old-game'}});t.after(runtime.dispose);
    runtime.run('gameUI.commands.load();var s=gameUI.session,p=s.saveState.player,e=s.modRules.civilization;p.organization.points=p.organization.best=p.organization.total=new Decimal(10);e.chooseBranch("money");p.money.points=new Decimal(5);e.buySupply("speed");e.prestige("money");gameUI.commands.save();');
    const before=runtime.data.get('civ-prestige-tree');runtime.io.storageError=true;
    runtime.run('s.advance(1)');assert.equal(runtime.run('gameUI.commands.save()'),false);
    assert.equal(runtime.data.get('civ-prestige-tree'),before);assert.equal(runtime.data.get('ptr'),'untouched-old-game');
    runtime.io.storageError=false;assert.equal(runtime.run('gameUI.commands.save()'),true);
    assert.equal(runtime.run('p.civ.trade.active.speed'),1);runtime.run('s.dispose()');
});
