const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');
function game(t, save, migrationMode = 'prod') {
    const engine = createBalanceEngine(save, {migrationMode}); t.after(engine.dispose);
    const p = engine.player, D = p.points.constructor, rules = engine.session.modRules.civilization;
    if (!save) { p.organization.points = p.organization.best = new D(10); p.points = new D(8); }
    return {engine, p, D, rules};
}
const upgrades = [['market-contacts',25],['bigger-wagons',50],['mapped-trade-routes',250],['civic-administration',500],['caravan-office',1000]];
test('Money upgrades charge once at exact affordability and survive resets and reload', t => {
    const {engine,p,D,rules} = game(t);
    p.organization.points = new D(25);
    for (const [id,cost] of upgrades) {
        p.money.points = new D(cost - 1); const before = engine.exportPlayer();
        assert.equal(rules.buyUpgrade(id),false); assert.equal(engine.exportPlayer(),before);
        p.money.points = new D(cost); assert.equal(rules.buyUpgrade(id),true,id);
        assert.equal(p.money.points.toNumber(),0); assert.equal(rules.buyUpgrade(id),false);
    }
    p.civ.festival.runs = 1; p.civ.festival.levels.spring = 1;
    p.freeTime.points = new D(1); assert.equal(rules.prestige('freeTime'),true);
    const loaded = game(t,engine.exportPlayer());
    for (const [id] of upgrades) assert.equal(loaded.p.civ.trade.upgrades[id],true);
});


test('caravan quotes combine upgrades, preserve paid contracts and pay once', t => {
    const {engine,p,D,rules} = game(t);
    p.money.points = new D(1000); p.food.points = new D(1000);
    assert.equal(rules.sendCaravan(),true); const trip = {...p.civ.trade.caravan};
    for (const [id] of upgrades.slice(0,3)) assert.equal(rules.buyUpgrade(id),true);
    assert.deepEqual(p.civ.trade.caravan,trip);
    let loaded = game(t,engine.exportPlayer());
    assert.deepEqual(loaded.p.civ.trade.caravan,trip);
    for (const merchants of [1,2,5]) {
        rules.setMerchants(merchants); const quote = rules.summary().trade.caravan;
        assert.equal(quote.cost,200*merchants); assert.equal(quote.nextReward,14*merchants);
        assert.equal(quote.nextDuration,24);
    }
    rules.setMerchants(1); const money = p.money.points.toNumber(); rules.advance(30);
    assert.equal(p.money.points.toNumber(),money+5); rules.advance(1);
    assert.equal(p.money.points.toNumber(),money+5);
    p.food.points = new D(199); const before = engine.exportPlayer();
    assert.equal(rules.sendCaravan(),false); assert.equal(engine.exportPlayer(),before);
    p.food.points = new D(200); assert.equal(rules.sendCaravan(),true);
    assert.equal(p.food.points.toNumber(),0); assert.equal(p.civ.trade.caravan.reward,14);
    loaded = game(t,engine.exportPlayer()); assert.equal(loaded.p.civ.trade.caravan.duration,24);
});

test('Trade delegation cannot be bought and existing ownership gives no bonus', t => {
    const {engine,p,D,rules} = game(t);
    p.money.points = new D(200);
    p.food.points = new D(2000);
    const before = engine.exportPlayer();
    assert.equal(rules.buyUpgrade('trade-delegation'),false);
    assert.equal(engine.exportPlayer(),before);
    p.civ.trade.upgrades['trade-delegation'] = true;
    const loaded = game(t,engine.exportPlayer());
    assert.equal(loaded.p.civ.trade.upgrades['trade-delegation'],true);
    assert.ok(loaded.rules.setCouncilScale(2));
    for (const size of [1,2,3,4,5,6,10]) {
        assert.ok(loaded.rules.setMerchants(size));
        const quote = loaded.rules.summary().trade.caravan;
        assert.equal(quote.nextReward,5*size);
        assert.equal(quote.cost,100*size);
        assert.equal(quote.nextDuration,30);
    }
    loaded.rules.setMerchants(3);
    assert.ok(loaded.rules.buyUpgrade('bigger-wagons'));
    assert.ok(loaded.rules.buyUpgrade('market-contacts'));
    assert.equal(loaded.rules.summary().trade.caravan.nextReward,42);
});

test('even crews save whole payouts and earlier paid trips keep their original bonus', t => {
    const {engine,p,D,rules}=game(t);
    p.money.points=new D(200);
    p.food.points=new D(500);
    p.civ.trade.upgrades['trade-delegation'] = true;
    rules.setMerchants(4);
    assert.ok(rules.sendCaravan());
    const raw=JSON.parse(atob(engine.exportPlayer()));
    for (const reward of [26,32]) {
        raw.civ.trade.caravan.reward=reward;
        raw.civ.trade.caravan.duration=raw.civ.trade.caravan.remaining=99;
        const loaded=game(t,btoa(JSON.stringify(raw)));
        assert.equal(loaded.p.civ.trade.caravan.reward,reward);
        assert.equal(loaded.rules.summary().trade.caravan.nextReward,20);
        assert.equal(loaded.rules.summary().trade.caravan.nextDuration,30);
        loaded.rules.advance(99);
        assert.equal(loaded.p.money.points.toNumber(),200+reward);
    }
    raw.civ.trade.caravan.reward=27;
    assert.equal(engine.session.saveCommands.saveCodec().decodePlayer(raw).ok,false);
});

test('a fast mapped delegation reloads with the original departure time and reward', t => {
    const {engine,p,D,rules} = game(t);
    p.money.points = new D(500);
    p.food.points = new D(1000);
    assert.ok(rules.buyUpgrade('mapped-trade-routes'));
    p.civ.trade.upgrades['trade-delegation'] = true;
    assert.ok(rules.buyUpgrade('bigger-wagons'));
    p.civ.trade.runs = 1;
    p.civ.trade.unlocks.speed = true;
    p.civ.trade.active.speed = 10;
    rules.setMerchants(2);
    assert.ok(rules.sendCaravan());
    const loaded = game(t,engine.exportPlayer());
    assert.equal(loaded.p.civ.trade.caravan.duration,24/3.5);
    assert.equal(loaded.p.civ.trade.caravan.reward,20);
});

test('Caravan office waits, uses selected crew, stops without losing a paid trip, and recalls safely', t => {
    const {engine,p,D,rules} = game(t);
    assert.equal(rules.setCaravanRepeat(5),false);
    p.money.points = new D(1000); assert.equal(rules.buyUpgrade('caravan-office'),true);
    for(const value of [-1,6,1.5,true,'2',NaN]) {const before=engine.exportPlayer();assert.equal(rules.setCaravanRepeat(value),false);assert.equal(engine.exportPlayer(),before);}
    p.food.points = new D(99); assert.equal(rules.setCaravanRepeat(5),true);
    rules.advance(1); assert.equal(p.civ.trade.caravan.remaining,0);
    p.food.points = new D(1000); p.organization.points = new D(9);
    rules.advance(1); assert.equal(p.civ.trade.caravan.remaining,0);
    p.organization.points = new D(10); rules.setMerchants(5); p.points = new D(4);
    rules.advance(1); assert.equal(p.civ.trade.caravan.remaining,0);
    p.points = new D(8); rules.setMerchants(1); rules.advance(1);
    assert.equal(p.civ.trade.caravan.remaining,30);
    rules.setMerchants(2); rules.advance(30);
    assert.equal(p.money.points.toNumber(),5); assert.equal(p.civ.trade.caravan.workers,2);
    const trip = {...p.civ.trade.caravan}; assert.equal(rules.setCaravanRepeat(0),true);
    assert.deepEqual(p.civ.trade.caravan,trip); rules.advance(60);
    assert.equal(p.money.points.toNumber(),15); assert.equal(p.civ.trade.caravan.remaining,0);
    p.food.points=new D(200);rules.setCaravanRepeat(5); assert.equal(p.civ.trade.caravan.workers,2);
    assert.equal(rules.recallCaravan(),true); assert.equal(p.civ.trade.repeat,0);
    rules.advance(1); assert.equal(p.civ.trade.caravan.remaining,0);
    assert.doesNotThrow(()=>engine.exportPlayer());
});

test('repeat caravans have identical offline, fractional and reload outcomes', t => {
    const {engine,p,D,rules} = game(t);
    p.money.points = new D(2000); p.food.points = p.water.points = new D(10000);
    for (const id of ['market-contacts','bigger-wagons','mapped-trade-routes','caravan-office']) rules.buyUpgrade(id);
    rules.setCaravanRepeat(5); const save = engine.exportPlayer(), outcomes=[];
    for (const chunk of [0.5,1,20]) {
        let run=createBalanceEngine(save); t.after(()=>run.dispose());
        for(let elapsed=0;elapsed<240;elapsed+=chunk) {
            if(elapsed===120) {const snapshot=run.exportPlayer();run.dispose();run=createBalanceEngine(snapshot);}
            run.advance(chunk);
        }
        outcomes.push(run.exportPlayer());
        assert.equal(run.player.civ.trade.repeat,0);
        assert.equal(run.player.civ.trade.caravan.remaining,0);
        assert.equal(run.player.money.points.toNumber(),745, '675 after upgrades + exactly five 14-Money returns');
    }
    assert.equal(outcomes[0],outcomes[1]); assert.equal(outcomes[1],outcomes[2]);
});

test('actual parent saves add unowned upgrades without repricing a paid caravan; invalid imports stay atomic', t => {
    const previous=require('../fixtures/caravan-upgrades-parent-v101.json');
    for(const mode of ['dev','prod']) {
        const {engine,p,rules}=game(t,previous.save,mode);
        assert.equal(p.money.points.toNumber(),100);assert.equal(p.food.points.toNumber(),300);
        assert.equal(p.civ.trade.repeat,0);assert.ok(Object.values(p.civ.trade.upgrades).every(value=>value===false));
        assert.equal(p.civ.trade.caravan.reward,5);assert.equal(p.civ.trade.caravan.duration,30);
        const loaded=game(t,engine.exportPlayer(),mode);assert.deepEqual(loaded.p.civ.trade,p.civ.trade);
        const before=engine.exportPlayer(),codec=engine.session.saveCommands.saveCodec();
        for(const change of [raw=>raw.civ.trade.upgrades['bigger-wagons']=1,raw=>raw.civ.trade.repeat=true,raw=>raw.civ.trade.pending.food=310,raw=>raw.civ.trade.caravan.reward=12]) {
            const raw=JSON.parse(atob(before));change(raw);assert.equal(codec.decodePlayer(raw).ok,false);
            assert.equal(engine.exportPlayer(),before);
        }
        rules.advance(30);assert.equal(p.money.points.toNumber(),105);
    }
});


test('Market contacts scales every five held Organization per Merchant and keeps departure rewards', t => {
    const {engine,p,D,rules}=game(t);p.money.points=new D(100);p.food.points=new D(1000);
    assert.equal(rules.buyUpgrade('market-contacts'),true);rules.setMerchants(2);
    for(const [held,reward] of [[10,14],[14,14],[15,16],[19,16],[20,18]]) {
        p.organization.points=new D(held);assert.equal(rules.summary().trade.caravan.nextReward,reward);
    }
    assert.equal(rules.buyUpgrade('bigger-wagons'),true);
    assert.equal(rules.summary().trade.caravan.nextReward,36);assert.equal(rules.sendCaravan(),true);
    p.organization.points=new D(10);assert.equal(rules.summary().trade.caravan.nextReward,28);
    assert.equal(p.civ.trade.caravan.reward,36);
    const loaded=game(t,engine.exportPlayer());assert.equal(loaded.p.civ.trade.caravan.reward,36);
    const money=loaded.p.money.points.toNumber();loaded.rules.advance(60);
    assert.equal(loaded.p.money.points.toNumber(),money+36);
});

test('v1.05 caravan toggle migrates once to five queued trips without changing paid work', t => {
    const previous=require('../fixtures/caravan-repeat-parent-v105.json');
    const raw=JSON.parse(atob(previous.save));
    for(const mode of ['dev','prod'])for(const enabled of [false,true]){
        const old=structuredClone(raw);old.civ.trade.repeat=enabled;
        const {engine,p}=game(t,btoa(JSON.stringify(old)),mode);
        assert.equal(p.civ.trade.repeat,enabled?5:0);
        assert.deepEqual(p.civ.trade.caravan,{...old.civ.trade.caravan,economics:0,quality:1});
        assert.equal(p.food.points.toString(),String(old.food.points));
        const loaded=game(t,engine.exportPlayer(),mode);
        assert.equal(loaded.engine.exportPlayer(),engine.exportPlayer());
        for(const invalid of [-1,6,1.5,true,'2',null]){
            const current=JSON.parse(atob(engine.exportPlayer()));current.civ.trade.repeat=invalid;
            assert.equal(engine.session.loadPlayer(btoa(JSON.stringify(current))).ok,false);
        }
        for(const invalid of [1,'true',null]){
            const historical=structuredClone(raw);historical.civ.trade.repeat=invalid;
            assert.equal(engine.session.loadPlayer(btoa(JSON.stringify(historical))).ok,false);
        }
    }
});
