const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');
function game(t) {
    const engine = createBalanceEngine();
    engine.player.civ.trade.unlocks = {depot: false, retention: false, slots: true, speed: true}; t.after(engine.dispose);
    const p=engine.player, D=p.points.constructor, e=engine.session.modRules.civilization;
    p.organization.points=p.organization.best=p.organization.total=new D(10);p.points=new D(48);e.prestige('organization');
    return {p,D,e,engine};
}
// Isolate calendar clocks and the predecessor gate after research.
function unlockAstronomy(p) {
    p.civ.school.founded=true;
    p.civ.school.science.knowledge=1000;
    for (const key of ['charcoal','kilns','glazing','solar','lunar','divisions','gnomon','shadows','waterClock','precision'])
        p.civ.school.science.earned[key]=true;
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
    const {p,D,e}=game(t);p.civ.festival.runs=1;p.freeTime.points=new D(400);
    p.civ.trade.runs=1;p.money.unlocked=true;p.money.points=new D(77);p.civ.trade.active={depot: 0, food: 0, water: 0, retention: 0, slots: 2, speed: 1};p.civ.trade.pending={depot: 0, food: 0, water: 0, retention: 0, slots: 1, speed: 0};
    assert.equal(e.festivalMultiplier(100),2);assert.equal(e.festivalMultiplier(400),3);
    assert.equal(e.prestigePreview('freeTime').spent,400);assert.equal(e.prestige('freeTime'),true);
    assert.equal(p.freeTime.points.toNumber(),0);assert.equal(p.civ.festival.bonus,3);
    assert.equal(p.money.points.toNumber(),77);assert.equal(p.civ.trade.active.slots,2);assert.equal(p.civ.trade.pending.slots,1);
    p.freeTime.points=new D(25);assert.equal(e.prestige('freeTime'),false);assert.equal(p.civ.festival.bonus,3);
    regainMilestoneTen(p,D);e.prestige('freeTime');assert.equal(p.civ.festival.bonus,1.5);
    assert.equal(e.prestige('freeTime'),false);
    p.food.points=new D(0);const population=p.points.toNumber();e.advance(1);assert.equal(p.points.toNumber(),population,'bonus cannot bypass supplies');
});
test('challenge start clears Time/lower layers, seasonal completion rewards once and rejects replay', t=>{
    const {p,D,e}=game(t);p.freeTime.points=new D(400);
    regainMilestoneTen(p,D);
    assert.equal(e.startFestivalChallenge('summer'),false);assert.equal(e.startFestivalChallenge('spring'),true);
    assert.equal(p.freeTime.points.toNumber(),0);assert.equal(p.organization.best.toNumber(),0);assert.equal(p.civ.festival.bonus,1);
    const requirement=e.summary().festival.target.required;
    assert.equal(e.node('freeTime').runAvailable,false);regainMilestoneTen(p,D);
    p.freeTime.points=new D(requirement);
    assert.equal(e.prestige('freeTime'),false,'banked Time cannot grant the first Festival');
    assert.equal(p.freeTime.points.toNumber(),requirement);
    p.civ.festival.earned=requirement;p.civ.festival.elapsed=900;
    assert.equal(e.summary().festival.qualifies,true);assert.equal(e.prestige('freeTime'),true);
    assert.equal(p.civ.festival.levels.spring,1);assert.equal(p.civ.festival.challenge,'');
    const bonus=p.civ.festival.bonus;assert.equal(e.prestige('freeTime'),false);assert.equal(p.civ.festival.bonus,bonus);
    regainMilestoneTen(p,D);assert.equal(e.startFestivalChallenge('spring'),false);assert.equal(e.summary().festival.targets.find(row=>row.id==='spring').completed,true);
    regainMilestoneTen(p,D);
    assert.equal(e.summary().festival.targets.find(row=>row.id==='summer').canStart,true);
});
test('either tier-three prestige restarts attempt clocks and banked Time cannot qualify', t=>{
    const {p,D,e}=game(t);p.civ.trade.runs=1;p.money.unlocked=true;p.civ.festival.runs=1;regainMilestoneTen(p,D);e.startFestivalChallenge('spring');p.freeTime.points=new D(80);p.civ.festival.earned=40;p.civ.festival.elapsed=20;
    regainMilestoneTen(p,D);
    p.money.points=new D(10);e.buySupply('speed');
    assert.equal(e.prestige('money'),true);assert.equal(p.freeTime.points.toNumber(),80);
    assert.equal(p.civ.festival.elapsed,0);assert.equal(p.civ.festival.earned,0);assert.equal(e.summary().festival.qualifies,false);
    p.civ.festival.earned=0;assert.equal(e.summary().festival.qualifies,false);
    assert.equal(e.prestige('freeTime'),false);regainMilestoneTen(p,D);
    e.prestige('freeTime');assert.equal(p.civ.festival.levels.spring,0);assert.equal(p.civ.festival.challenge,'spring');assert.equal(p.civ.festival.elapsed,0);
});

test('seasons apply relevant constraints, award permanent effects and have no deadline', t => {
    const {p, D, e, engine} = game(t);
    const baselineFood = e.actionDefinition('gather').reward;
    const baselineWater = e.actionDefinition('water').reward;
    const baselineDuration = e.actionDefinition('gather').duration;
    for (const id of ['spring', 'summer', 'autumn', 'winter']) {
        regainMilestoneTen(p, D);
        assert.equal(e.startFestivalChallenge(id), true);
        regainMilestoneTen(p, D);
        assert.equal(e.summary().festival.target.deadline, null);
        if (id === 'spring') {
            assert.match(e.summary().festival.target.constraint, /Rain/);
            assert.equal(e.startProject('shelter-home'), true);
            const wetWork = p.civ.projectRequiredWork;
            e.cancelProject();
            p.civ.festival.challenge = '';
            e.startProject('shelter-home');
            assert.equal(wetWork, 2 * p.civ.projectRequiredWork);
            e.cancelProject(); p.civ.festival.challenge = 'spring';
        }
        if (id === 'summer') assert.equal(e.actionDefinition('water').reward, baselineWater / 2);
        if (id === 'autumn' || id === 'winter') assert.equal(e.actionDefinition('gather').reward, baselineFood / 2);
        if (id === 'winter') {
            assert.equal(e.actionDefinition('gather').duration, baselineDuration * 2);
            p.food.points = new D(100); assert.equal(e.sendCaravan(), true);
            assert.equal(p.civ.trade.caravan.duration, 60);
            assert.doesNotThrow(() => engine.exportPlayer(), 'slow caravan snapshots survive the codec');
        }
        p.freeTime.points = new D(1); p.civ.festival.earned = 1;
        p.civ.festival.elapsed = 365 * 86400 + 1;
        assert.equal(e.summary().festival.qualifies, true, 'seasonal attempts have no speed deadline');
        assert.equal(e.prestige('freeTime'), true);
        assert.equal(p.civ.festival.levels[id], 1);
        assert.equal(e.actionDefinition('water').reward, baselineWater, 'Summer output returns to normal');
        assert.equal(e.actionDefinition('gather').duration, baselineDuration, 'Winter speed returns to normal');
    }
    assert.equal(e.supply().storage.food, 101);
    assert.ok(Math.abs(e.supply().consumption.water - 2 / 1.01) < 1e-10);
    assert.ok(Math.abs(e.supply().consumption.food - 2.5 / 1.01) < 1e-10);
    assert.equal(e.festivalMultiplier(100), 2, 'seasonal rewards do not also award calendar growth');
    const loaded = createBalanceEngine(engine.exportPlayer()); t.after(loaded.dispose);
    assert.deepEqual(loaded.player.civ.festival.levels, p.civ.festival.levels);
    assert.equal(loaded.session.modRules.civilization.supply().storage.food, 101);
});
test('Second target resolves on saved one-second boundary, and lower resets do not restart a clock', t=>{
    const {p,D,e}=game(t);
    unlockAstronomy(p);
    p.civ.festival.runs=1;
    for(const id of ['year','month','week','day','hour','minute'])p.civ.festival.levels[id]=1;
    regainMilestoneTen(p,D);e.startFestivalChallenge('second');regainMilestoneTen(p,D);p.points=new D(60);e.advance(.5);assert.equal(p.civ.festival.elapsed,0);e.advance(.5);
    assert.equal(p.civ.festival.elapsed,1);assert.equal(e.summary().festival.qualifies,true);e.prestige('freeTime');assert.equal(p.civ.festival.levels.second,1);
    regainMilestoneTen(p,D);e.startFestivalChallenge('spring');p.points=new D(12);e.advance(1);const elapsed=p.civ.festival.elapsed;e.prestige('craft');assert.equal(p.civ.festival.elapsed,elapsed);
});

test('calendar targets use literal deadlines, finite levels and one completion of the larger interval', t => {
    const {p, D, e} = game(t);
    unlockAstronomy(p);
    const expected = [
        ['year', 365 * 86400, 1, 'winter'], ['month', 30 * 86400, 12, 'year'],
        ['week', 7 * 86400, 4, 'month'], ['day', 86400, 7, 'week'],
        ['hour', 3600, 24, 'day'], ['minute', 60, 60, 'hour'], ['second', 1, 60, 'minute'],
    ];
    p.civ.festival.runs = 1;
    for (const id of ['spring', 'summer', 'autumn', 'winter']) p.civ.festival.levels[id] = 1;
    for (const [id, deadline, maxLevels, predecessor] of expected) {
        let target = e.summary().festival.targets.find(row => row.id === id);
        assert.ok(target, id + ' exists');
        assert.equal(target.deadline, deadline, id + ' deadline');
        assert.equal(target.maxLevels, maxLevels, id + ' cap');
        assert.equal(target.required, 1, id + ' first Festival');
        if (predecessor) assert.equal(p.civ.festival.levels[predecessor], 1, 'one completion unlocks entry');
        assert.equal(e.startFestivalChallenge(id), true);
        regainMilestoneTen(p, D);
        p.freeTime.points = new D(1); p.civ.festival.earned = 1;
        assert.equal(e.prestige('freeTime'), true);
        regainMilestoneTen(p, D);
    }
    assert.equal(p.civ.festival.levels.winter, 1, 'Winter completion gates Year');
});

test('Month spends one quadratic Festival at the inclusive deadline and stops after twelve levels', t => {
    const {p, D, e} = game(t);
    unlockAstronomy(p);
    p.civ.festival.runs = 1;
    p.civ.festival.levels.year = 1;
    for (let level = 1; level <= 12; level++) {
        regainMilestoneTen(p, D);
        assert.equal(e.startFestivalChallenge('month'), true);
        regainMilestoneTen(p, D);
        const target = e.summary().festival.target;
        assert.equal(target.required, level * level);
        p.civ.festival.elapsed = target.deadline;
        p.freeTime.points = new D(level * level);
        p.civ.festival.earned = level * level - 0.01;
        assert.equal(e.summary().festival.qualifies, false, 'banked Time cannot fill the fresh-run goal');
        p.civ.festival.earned = level * level;
        p.civ.festival.elapsed = target.deadline + 1;
        assert.equal(e.summary().festival.qualifies, false, 'late Festival does not earn a level');
        p.civ.festival.elapsed = target.deadline;
        assert.equal(e.summary().festival.qualifies, true);
        assert.equal(e.prestige('freeTime'), true);
        assert.equal(p.civ.festival.levels.month, level);
        assert.equal(p.freeTime.points.toNumber(), 0);
    }
    regainMilestoneTen(p, D);
    const before = JSON.stringify(p);
    assert.equal(e.startFestivalChallenge('month'), false);
    assert.equal(JSON.stringify(p), before, 'capped entry is atomic');
    assert.equal(e.summary().festival.targets.find(row => row.id === 'month').completed, true);
});

test('every calendar cap rejects replay and over-cap saves, and uses the final squared goal', t => {
    const {engine, p, D, e} = game(t);
    unlockAstronomy(p);
    p.civ.festival.runs = 1;
    const targets = e.summary().festival.targets.filter(target => target.maxLevels !== null);
    for (const target of targets) p.civ.festival.levels[target.id] = target.maxLevels;
    for (const target of targets) {
        const row = e.summary().festival.targets.find(item => item.id === target.id);
        assert.equal(row.required, target.maxLevels ** 2);
        assert.equal(row.completed, true);
        const before = JSON.stringify(p);
        assert.equal(e.startFestivalChallenge(target.id), false);
        assert.equal(JSON.stringify(p), before);
        const saved = JSON.parse(Buffer.from(engine.exportPlayer(), 'base64').toString());
        saved.civ.festival.levels[target.id]++;
        assert.equal(engine.session.saveCommands.saveCodec().decodePlayer(saved).ok, false);
    }
    p.civ.festival.levels.minute = 59;
    assert.equal(e.startFestivalChallenge('minute'), true);
    regainMilestoneTen(p, D);
    p.freeTime.points = new D(3600);
    p.civ.festival.earned = 3600;
    p.civ.festival.elapsed = 60;
    assert.equal(e.prestige('freeTime'), true);
    assert.equal(p.civ.festival.levels.minute, 60);
});

test('seasons appear together and calendar challenges appear on entry, with completion required to advance', t => {
    const {p, D, e, engine} = game(t);
    unlockAstronomy(p);
    const visible = rules => rules.summary().festival.targets.filter(row => row.visible).map(row => row.id);
    const seasons = ['spring', 'summer', 'autumn', 'winter'];
    assert.deepEqual(visible(e), seasons);
    for (const chain of [[...seasons, 'year', 'month', 'week', 'day', 'hour', 'minute', 'second']]) {
        for (let index = 0; index < chain.length; index++) {
            const id = chain[index], next = chain[index + 1];
            if (index === 0 || !seasons.includes(id)) regainMilestoneTen(p, D);
            else assert.equal(p.organization.points.toNumber(), 0);
            if (next) {
                assert.equal(visible(e).includes(next), seasons.includes(next));
                const unchanged = JSON.stringify(p);
                assert.equal(e.startFestivalChallenge(next), false);
                assert.equal(JSON.stringify(p), unchanged);
            }
            assert.equal(e.startFestivalChallenge(id), true);
            assert.equal(p.organization.points.toNumber(), 0);
            if (next) {
                assert.equal(visible(e).includes(next), true, 'visible during Organization rebuild');
                assert.equal(e.startFestivalChallenge(next), false, 'visibility does not bypass the preceding challenge');
            }
            assert.equal(p.civ.festival.levels[id], 0, 'entry does not award completion');
            regainMilestoneTen(p, D);
            if (next) {
                const unchanged = JSON.stringify(p);
                assert.equal(e.startFestivalChallenge(next), false, 'revealed does not mean startable');
                assert.equal(JSON.stringify(p), unchanged, 'rejected entry preserves the active challenge');
                const row = e.summary().festival.targets.find(item => item.id === next);
                assert.equal(row.visible, true);
                assert.equal(row.unlocked, false);
                assert.match(row.requirement, /Complete a level of/);
            }
            const loaded = createBalanceEngine(engine.exportPlayer()); t.after(loaded.dispose);
            assert.deepEqual(visible(loaded.session.modRules.civilization), visible(e));
            if (next) assert.equal(loaded.session.modRules.civilization.startFestivalChallenge(next), false);
            p.freeTime.points = new D(1); p.civ.festival.earned = 1;
            assert.equal(e.prestige('freeTime'), true);
            assert.equal(p.civ.festival.levels[id], 1);
            if (next) {
                const canPrepare = seasons.includes(next);
                assert.equal(e.summary().festival.targets.find(item => item.id === next).canStart, canPrepare);
                if (!canPrepare) assert.equal(e.startFestivalChallenge(next), false);
            }

        }
    }
    regainMilestoneTen(p, D);
    assert.equal(e.startFestivalChallenge('spring'), false);
    assert.equal(visible(e).length, 11, 'capped Spring never hides later entries');
    regainMilestoneTen(p, D);
    p.money.points = new D(5); e.buySupply('speed');
    assert.equal(e.prestige('money'), true);
    assert.equal(visible(e).length, 11);
});

test('older saves retain active and completed entry evidence; malformed start history rejects', t => {
    const {p, engine} = game(t);
    p.civ.festival.runs = 1;
    p.civ.festival.levels.spring = 1;
    p.civ.festival.challenge = 'summer';
    const saved = JSON.parse(Buffer.from(engine.exportPlayer(), 'base64').toString());
    delete saved.civ.festival.started;
    for (const migrationMode of ['dev', 'prod']) {
        const loaded = createBalanceEngine(saved, {migrationMode}); t.after(loaded.dispose);
        const rows = loaded.session.modRules.civilization.summary().festival.targets;
        assert.equal(rows.find(row => row.id === 'autumn').visible, true);
        const winter = rows.find(row => row.id === 'winter');
        assert.equal(winter.visible, true);
        assert.equal(winter.unlocked, false);
        assert.equal(rows.find(row => row.id === 'year').visible, false);
        assert.equal(loaded.player.civ.festival.started.summer, true);
        loaded.player.organization.points = new loaded.player.points.constructor(10);
        assert.equal(loaded.session.modRules.civilization.startFestivalChallenge('spring'), false);
        assert.equal(loaded.session.modRules.civilization.summary().festival.targets.find(row => row.id === 'autumn').visible, true);
        const roundTrip = createBalanceEngine(loaded.exportPlayer(), {migrationMode}); t.after(roundTrip.dispose);
        assert.deepEqual(roundTrip.player.civ.festival, loaded.player.civ.festival);
    }
    const codec = engine.session.saveCommands.saveCodec();
    for (const change of [
        data => { data.civ.festival.started.spring = 'yes'; },
        data => { data.civ.festival.started.winter = true; },
        data => { data.civ.festival.runs = 0; data.civ.festival.levels.spring = 0; data.civ.festival.challenge = ''; data.civ.festival.started.spring = true; },
    ]) {
        const malformed = JSON.parse(Buffer.from(engine.exportPlayer(), 'base64').toString());
        change(malformed);
        assert.equal(codec.decodePlayer(malformed).ok, false);
    }
});


test('retained Year history stays hidden before Solar Calendar without blocking existing attempts', t => {
    const {p, engine} = game(t);
    p.civ.festival.runs = 1;
    p.civ.festival.started.year = true;
    for (const migrationMode of ['dev', 'prod']) {
        const loaded = createBalanceEngine(engine.exportPlayer(), {migrationMode}); t.after(loaded.dispose);
        const rules = loaded.session.modRules.civilization;
        const year = rules.summary().festival.targets.find(row => row.id === 'year');
        assert.equal(year.visible, false);
        assert.equal(year.canStart, false);
        assert.equal(rules.startFestivalChallenge('year'), false);
        assert.equal(loaded.player.civ.festival.levels.winter, 0);
        assert.equal(loaded.player.civ.festival.started.winter, false);
        // Existing attempts can still finish; the new gate applies to new starts.
        loaded.player.civ.festival.challenge = 'year';
        const active = createBalanceEngine(loaded.exportPlayer(), {migrationMode}); t.after(active.dispose);
        const D = active.player.points.constructor;
        active.player.freeTime.points = new D(1); active.player.civ.festival.earned = 1;
        assert.equal(active.session.modRules.civilization.prestige('freeTime'), true);
        const completed = createBalanceEngine(active.exportPlayer(), {migrationMode}); t.after(completed.dispose);
        assert.equal(completed.player.civ.festival.levels.year, 1);
        assert.equal(completed.player.civ.festival.levels.winter, 0);
        assert.equal(completed.session.modRules.civilization.summary().festival.targets.find(row => row.id === 'year').visible, false);
    }
});

test('Spring doubles the Festival growth bonus without accelerating construction and survives lower resets', t => {
    const {p,D,e,engine}=game(t);
    p.organization.points=new D(1); p.shelter.homes=2;p.shelter.points=new D(10);p.food.points=p.water.points=new D(50);
    p.civ.festival.runs=1;p.civ.festival.bonus=1.5; p.civ.festival.levels.spring=1;
    assert.equal(e.startProject('shelter-home'),true);
    assert.equal(p.civ.projectRequiredWork,16*Math.pow(1.35,2));
    engine.advance(1); assert.ok(Math.abs(p.civ.growth-1.5*2/12)<1e-9);
    p.points=new D(12); assert.equal(e.prestige('craft'),true);
    assert.equal(e.supply().festivalGrowth,2);
    p.food.points=new D(0); const before=p.civ.growth;
    engine.advance(1); assert.equal(p.civ.growth,before);
    const loaded=createBalanceEngine(engine.exportPlayer());t.after(loaded.dispose);
    assert.equal(loaded.session.modRules.civilization.supply().festivalGrowth,2);
});

test('pre-1.03 repeated seasons become one completion, preserving banked Time and Festival bonus', t => {
    // Synthetic historical seasonal fields atop an actual prior-codec fixture.
    const prior=require('../fixtures/shelter-upgrades-parent-v102.json');
    const raw=JSON.parse(Buffer.from(prior.save,'base64').toString());
    raw.civ.festival.runs=2; raw.civ.festival.bonus=3;
    Object.assign(raw.civ.festival.levels,{spring:4,summer:3,autumn:2,winter:1});
    raw.civ.festival.challenge='spring'; raw.civ.festival.elapsed=120; raw.civ.festival.earned=8;
    raw.freeTime.points='8';
    for(const migrationMode of ['dev','prod']) {
        const engine=createBalanceEngine(raw,{migrationMode});t.after(engine.dispose);
        const p=engine.player;
        for(const id of ['spring','summer','autumn','winter'])assert.equal(p.civ.festival.levels[id],1);
        assert.equal(p.civ.festival.challenge,'');assert.equal(p.civ.festival.bonus,3);
        assert.equal(p.freeTime.points.toNumber(),8);
        const loaded=createBalanceEngine(engine.exportPlayer(),{migrationMode});t.after(loaded.dispose);
        assert.equal(loaded.exportPlayer(),engine.exportPlayer());
        const invalid=structuredClone(raw);invalid.civ.festival.levels.spring=-1;
        assert.equal(engine.session.saveCommands.saveCodec().decodePlayer(invalid).ok,false);
    }
});

test('Season effects scale with the active Festival base bonus and are shown in the next Festival preview', t=>{
    const {p,e,D,engine}=game(t);p.civ.festival.runs=1;
    Object.assign(p.civ.festival.levels,{spring:1,summer:1,autumn:1,winter:1});
    for(const strength of [1,1.1,1.5,2,5,10]){
        p.civ.festival.bonus=strength;const effects=e.summary().festival.effects,b=strength-1;
        assert.equal(effects.growth,1+2*b);
        assert.equal(effects.waterConsumption,1/(1+0.1*b));
        assert.equal(effects.foodStorage,1+0.1*b);
        assert.equal(effects.foodConsumption,1/(1+0.1*b));
    }
    p.freeTime.points=new D(100);const preview=e.summary().festival;
    assert.equal(preview.bonus,2);assert.equal(preview.nextEffects.growth,3);
    assert.equal(e.prestige('freeTime'),true);
    assert.deepEqual(e.summary().festival.effects,preview.nextEffects);
    assert.equal(e.node('freeTime').unlocked,true);assert.equal(e.node('freeTime').runAvailable,false);
    assert.equal(e.prestige('freeTime'),false);
    const loaded=createBalanceEngine(engine.exportPlayer());t.after(loaded.dispose);
    assert.deepEqual(loaded.session.modRules.civilization.summary().festival.effects,preview.nextEffects);
});

test('calendar levels increase Festival Time production exactly once, including the qualifying level', t => {
    const {p,D,e,engine}=game(t);
    unlockAstronomy(p);
    const festival=p.civ.festival;
    festival.runs=1;
    Object.assign(festival.levels,{spring:1,summer:1,autumn:1,winter:1});
    assert.ok(e.startFestivalChallenge('year'));
    regainMilestoneTen(p,D);
    p.freeTime.points=new D(100);
    assert.equal(e.summary().festival.nextEffects.timeProduction,1);
    festival.earned=100;
    const preview=e.summary().festival;
    assert.equal(preview.effects.timeProduction,1);
    assert.equal(preview.nextEffects.timeProduction,1.11);
    assert.ok(e.prestige('freeTime'));
    assert.equal(e.summary().festival.rate,0);
    regainMilestoneTen(p,D);
    const rate=e.supply().availableWorkers*1.11;
    assert.equal(e.summary().festival.rate,rate);
    e.advance(1);
    assert.ok(Math.abs(p.freeTime.points.toNumber()-rate/60)<1e-10);
    const loaded=createBalanceEngine(engine.exportPlayer());
    t.after(loaded.dispose);
    assert.equal(loaded.session.modRules.civilization.summary().festival.effects.timeProduction,1.11);
    assert.ok(e.startFestivalChallenge('month'));
    regainMilestoneTen(p,D);
    p.freeTime.points=new D(100);
    festival.earned=100;
    assert.equal(e.summary().festival.nextEffects.timeProduction,1.12**2);
    assert.ok(e.prestige('freeTime'));
    assert.equal(e.summary().festival.effects.timeProduction,1.12**2);
    regainMilestoneTen(p,D);
    p.freeTime.points=new D(400);
    assert.ok(e.prestige('freeTime'));
    assert.equal(e.summary().festival.effects.timeProduction,1.24**2);
});

test('each interval multiplies Time independently while its own levels add', t => {
    const {p,e}=game(t);
    const festival=p.civ.festival;
    festival.runs=1;
    festival.bonus=2;
    const base=e.supply().availableWorkers;
    assert.ok(base>0);
    let product=1;
    for(const [id,level] of Object.entries({year:1,month:2,week:3,day:4,hour:5,minute:6,second:7})) {
        festival.levels[id]=level;
        product*=1+level/10;
        const view=e.summary().festival;
        assert.ok(Math.abs(view.targets.find(target=>target.id===id).timeMultiplier-(1+level/10))<1e-10);
        assert.ok(Math.abs(view.effects.timeProduction-product)<1e-10);
        assert.ok(Math.abs(view.rate-base*product)<1e-10);
    }
});
