const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
function game(t,save){const engine=createBalanceEngine(save);t.after(engine.dispose);if(!save)engine.player.civ.trade.unlocks={depot: false, retention: false, slots: true, speed: true};return {engine,p:engine.player,e:engine.session.modRules.civilization,D:engine.player.points.constructor};}
test('in-flight caravan and Time/challenge counters survive codec and chunked offline advancement once',t=>{
    const {engine,p,e,D}=game(t);p.organization.points=p.organization.best=p.organization.total=new D(10);p.points=new D(48);e.prestige('organization');
    p.points=new D(8);p.food.points=new D(300);p.water.points=new D(100);e.setMerchants(2);e.sendCaravan();e.advance(4.5);
    const loaded=game(t,engine.exportPlayer());e.advance(55.5);for(let n=0;n<111;n++)loaded.e.advance(.5);
    assert.equal(loaded.p.money.points.toString(),p.money.points.toString());assert.equal(p.money.points.toNumber(),10);
    assert.equal(loaded.p.freeTime.points.toString(),p.freeTime.points.toString());assert.deepEqual(loaded.p.civ.festival,p.civ.festival);
});
test('old milestone-ten saves reveal both nodes without fabricating prestige counts or rewards',t=>{
    const {engine,p,e,D}=game(t);p.organization.best=p.organization.points=p.organization.total=new D(10);p.points=new D(48);e.prestige('organization');
    const raw=JSON.parse(Buffer.from(engine.exportPlayer(),'base64').toString());raw.shelter.points=String(Number(raw.shelter.points)-2+8);raw.version='0.97';raw.civ.trade.repeat=false;raw.civ.tierThreeChoice='freeTime';delete raw.civ.trade;delete raw.civ.festival;
    const loaded=game(t,Buffer.from(JSON.stringify(raw)).toString('base64'));
    assert.equal(loaded.e.node('freeTime').runAvailable,true);assert.equal(loaded.e.node('money').runAvailable,true);assert.equal(loaded.p.civ.festival.bonus,1);assert.equal(loaded.p.civ.trade.runs,0);
});
test('malformed manifests, crews, clocks, locked levels and discoveries reject without replacing live state',t=>{
    const {engine,p}=game(t);const codec=engine.session.saveCommands.saveCodec();const original=engine.exportPlayer();
    const mutations=[r=>r.civ.trade.pending.slots=310,r=>r.civ.trade.active.speed=-1,r=>r.civ.trade.caravan={remaining:20,duration:30,workers:6,reward:30},r=>r.civ.festival.elapsed=-1,r=>r.civ.festival.levels.second=1,r=>r.civ.trade.runs=-1,r=>r.civ.festival.earned=1];
    for(const mutate of mutations){const raw=JSON.parse(Buffer.from(original,'base64').toString());mutate(raw);assert.equal(codec.decodePlayer(raw).ok,false);assert.equal(engine.player,p);assert.equal(engine.exportPlayer(),original);}
});
test('storage denial preserves durable Money state and original ptr; saving recovers with the same active manifest',t=>{
    const {createRuntime}=require('../support/game-runtime.cjs');
    const runtime=createRuntime({bridge:false,storage:{ptr:'untouched-old-game'}});t.after(runtime.dispose);
    runtime.run('gameUI.commands.load();var s=gameUI.session,p=s.saveState.player,e=s.modRules.civilization;p.organization.points=p.organization.best=p.organization.total=new Decimal(10);p.points=new Decimal(48);e.prestige("organization");p.money.points=new Decimal(1005);e.buyUpgrade("supply-speed");e.buySupply("speed");e.prestige("money");gameUI.commands.save();');
    const before=runtime.data.get('civ-prestige-tree');runtime.io.storageError=true;
    runtime.run('s.advance(1)');assert.equal(runtime.run('gameUI.commands.save()'),false);
    assert.equal(runtime.data.get('civ-prestige-tree'),before);assert.equal(runtime.data.get('ptr'),'untouched-old-game');
    runtime.io.storageError=false;assert.equal(runtime.run('gameUI.commands.save()'),true);
    assert.equal(runtime.run('p.civ.trade.active.speed'),1);runtime.run('s.dispose()');
});

test('an already-paid caravan from the permanent-access candidate survives the new action gate',t=>{
    const {engine,p,e,D}=game(t);
    p.organization.points=p.organization.best=new D(10);p.civ.trade.runs=1;
    p.food.points=new D(110);
    assert.equal(e.sendCaravan(),true);
    const raw=JSON.parse(Buffer.from(engine.exportPlayer(),'base64').toString());
    raw.organization.points=raw.organization.best=raw.organization.total='0';
    raw.money.unlocked=true;raw.tab='money';
    const loaded=game(t,Buffer.from(JSON.stringify(raw)).toString('base64'));
    assert.equal(loaded.e.node('money').runAvailable,false);
    assert.equal(loaded.p.tab,'money');
    const before=JSON.stringify(loaded.p);
    assert.equal(loaded.e.sendCaravan(),false);
    assert.equal(JSON.stringify(loaded.p),before);
    loaded.e.advance(30);
    assert.equal(loaded.p.money.points.toNumber(),5);
    assert.equal(loaded.p.civ.trade.caravan.remaining,0);
    assert.equal(loaded.e.sendCaravan(),false);
});

test('dev retires replaced calendar levels without granting Year or losing seasonal rewards and balances', t => {
    const {engine} = game(t);
    const {save} = require('../fixtures/calendar-parent-949de3f.json');
    const migrated = game(t, save);
    assert.equal(migrated.p.civ.festival.levels.year, 0);
    assert.equal(migrated.p.civ.festival.levels.month, 0);
    assert.equal(migrated.p.civ.festival.levels.winter, 1);
    assert.equal(migrated.p.civ.festival.bonus, 3);
    assert.equal(migrated.p.civ.festival.runs, 5);
    assert.equal(migrated.p.civ.festival.challenge, '');
    assert.equal(migrated.p.freeTime.points.toNumber(), 9);
    assert.equal(migrated.p.money.points.toNumber(), 27);
    assert.equal(migrated.p.civ.festival.earned, 0);
    const again = game(t, migrated.engine.exportPlayer());
    assert.deepEqual(again.p.civ.festival, migrated.p.civ.festival);
    const original = engine.exportPlayer();
    const prod = createBalanceEngine(undefined, {migrationMode: 'prod'}); t.after(prod.dispose);
    assert.equal(prod.session.saveCommands.saveCodec().decodePlayer(save).ok, false, 'unhandled prod conversion preserves original');
    assert.equal(engine.exportPlayer(), original);
    const raw = JSON.parse(Buffer.from(save, 'base64').toString());
    raw.civ.festival.levels.month = -1;
    assert.equal(engine.session.saveCommands.saveCodec().decodePlayer(raw).ok, false, 'migration rejects malformed surviving data');
});

test('new calendar clocks and fresh-Time counters survive reload and game-time chunks at the minute deadline', t => {
    const {engine, p, e, D} = game(t);
    p.organization.points = p.organization.best = new D(10);
    p.civ.festival.runs = 1;
    for (const id of ['year', 'month', 'week', 'day', 'hour']) p.civ.festival.levels[id] = 1;
    p.civ.school.founded=true;
    p.civ.school.science.knowledge=700;
    for(const key of ['charcoal','kilns','glazing','solar','lunar','divisions','gnomon','shadows','waterClock'])
        p.civ.school.science.earned[key]=true;
    assert.equal(e.startFestivalChallenge('minute'), true);
    // Constructed section: grant restored access and paid supplies to isolate
    // the last two seconds. This does not prove the reset/rebuild prefix.
    p.organization.points = p.organization.best = new D(10);
    p.points = new D(3); // Three free workers earn the last 0.1 Time in two seconds.
    p.civ.festival.elapsed = 58;
    p.civ.festival.earned = 0.9; p.freeTime.points = new D(0.9);
    p.food.points = p.water.points = new D(100);
    const loaded = game(t, engine.exportPlayer());
    e.advance(2);
    for (let i = 0; i < 8; i++) loaded.e.advance(0.25);
    assert.equal(engine.exportPlayer(), loaded.engine.exportPlayer());
    assert.equal(e.summary().festival.elapsed, 60);
    assert.equal(e.summary().festival.qualifies, true);
    e.advance(1);
    assert.equal(e.summary().festival.qualifies, false);
});
