const test=require('node:test');
const assert=require('node:assert/strict');
const Decimal=require('../../js/technical/break_eternity.js');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
function game(t){
    const engine=createBalanceEngine();
    // Established-settlement fixture: retain activities already discovered before this test.
    Object.assign(engine.player.civ.features,{huts:true,hunting:true,buyables:false}); engine.player.civ.improvements.crafting=true; engine.player.organization.points=new Decimal(7);t.after(engine.dispose);
    return {engine,p:engine.player,e:engine.session.modRules.civilization};
}
function shortage(p,resource='food',population=10){
    p.points=new Decimal(population);
    p.food.points=new Decimal(resource==='food'||resource==='both'?0:50);
    p.water.points=new Decimal(resource==='water'||resource==='both'?0:50);
}

test('Food or Water exhaustion grants ten seconds then accelerates population loss',t=>{
    for(const resource of ['food','water','both']){
        const {engine,p}=game(t);shortage(p,resource);
        engine.advance(9);assert.equal(p.points.toNumber(),10,resource+' grace');
        engine.advance(1);assert.equal(p.points.toNumber(),9,resource+' first loss');
        engine.advance(7);assert.equal(p.points.toNumber(),9);
        engine.advance(1);assert.equal(p.points.toNumber(),8,resource+' second loss after eight seconds');
        engine.advance(6);assert.equal(p.points.toNumber(),8);
        engine.advance(1);assert.equal(p.points.toNumber(),7,resource+' third loss on the next one-second step');
    }
});

test('the crisis resets only when both supplies return, without double losses for two missing supplies',t=>{
    const {engine,p}=game(t);shortage(p,'both');
    engine.advance(10);assert.equal(p.points.toNumber(),9);
    p.food.points=new Decimal(50);
    engine.advance(8);assert.equal(p.points.toNumber(),8);
    p.water.points=new Decimal(50);
    engine.advance(1);assert.deepEqual(p.civ.shortage,{elapsed:0,losses:0});
    p.food.points=new Decimal(0);
    engine.advance(9);assert.equal(p.points.toNumber(),8);
    engine.advance(1);assert.equal(p.points.toNumber(),7);
});

test('a supply crew returning at the grace deadline prevents the loss',t=>{
    const {engine,p,e}=game(t);shortage(p);
    assert.equal(e.dispatch('gather'),true);
    engine.advance(10);
    assert.equal(p.points.toNumber(),10);
    assert.ok(p.food.points.gt(0));
    assert.deepEqual(p.civ.shortage,{elapsed:0,losses:0});
});

test('emergency upgrades protect their own supply and the unprepared shortage still controls the deadline',t=>{
    for(const [resource,upgrade,total] of [['food','rationing',8],['water','waterReserves',6]]){
        const {engine,p,e}=game(t);
        p.points=new Decimal(10);p.organization.total=new Decimal(total);p.organization.points=new Decimal(total);p.craft.points=new Decimal(2);
        p.food.points=new Decimal(resource==='food'?20:50);p.water.points=new Decimal(resource==='water'?100:50);
        assert.equal(e.buyUpgrade(upgrade),true);
        engine.advance(19);assert.equal(p.points.toNumber(),10);
        engine.advance(1);assert.equal(p.points.toNumber(),9);
        assert.equal(e.shortageStatus().grace,20);
    }
    const {engine,p,e}=game(t);shortage(p,'both');
    p.civ.improvements.rationing=true;
    engine.advance(10);assert.equal(p.points.toNumber(),9,'Water is still unprotected');
    assert.equal(e.shortageStatus().grace,10);
});

test('removed Mutual aid cannot be bought or slow accelerating losses',t=>{
    const {engine,p,e}=game(t);shortage(p);
    p.organization.total=new Decimal(8);p.organization.points=new Decimal(8);p.craft.points=new Decimal(3);
    assert.equal(e.buyUpgrade('relief'),false);
    engine.advance(10);assert.equal(p.points.toNumber(),9);
    engine.advance(8);assert.equal(p.points.toNumber(),8);
});

test('the last survivor can gather after tending Fire, while a solo delivery stays underway',t=>{
    for (const trip of [false,true]) {
        const {engine,p,e}=game(t);
        shortage(p,'food',2);
        assert.ok(e.setFireTenders(1));
        if(trip)assert.ok(e.dispatch('gather'));
        p.civ.shortage.elapsed=9;
        engine.advance(1);
        assert.equal(p.points.toNumber(),1);
        assert.equal(p.civ.fireTenders,0);
        if(trip)assert.equal(p.civ.actions.gather.remaining,9);
        else assert.ok(e.dispatch('gather'));
        engine.advance(10);
        assert.ok(p.food.points.gt(0));
        assert.equal(p.civ.fireTenders,0);
    }
});

test('a starving sole survivor stays free from Fire tending across commands and reload', t => {
    for (const missing of ['food', 'water']) {
        const {engine, p, e} = game(t);
        shortage(p, missing, 1);
        assert.equal(e.setFireTenders(1), false);
        assert.equal(e.supply().availableWorkers, 1);

        const raw = JSON.parse(atob(engine.exportPlayer()));
        raw.civ.fireTenders = 1;
        const loaded = createBalanceEngine(btoa(JSON.stringify(raw)));
        t.after(loaded.dispose);
        const rules = loaded.session.modRules.civilization;
        assert.equal(loaded.player.civ.fireTenders, 0);
        assert.equal(rules.supply().availableWorkers, 1);
        assert.equal(rules.dispatch(missing === 'food' ? 'gather' : 'water'), true);

        p[missing].points = new Decimal(20);
        assert.equal(e.setFireTenders(1), true);
        p[missing].points = new Decimal(0);
        engine.advance(1);
        assert.equal(p.civ.fireTenders, 0);
        assert.equal(e.supply().availableWorkers, 1);
    }
});

test('one survivor retains solo recovery actions and can grow again',t=>{
    const {engine,p,e}=game(t);p.shelter.homes=2;p.shelter.points=new (p.points.constructor)(10);shortage(p,'both');
    engine.advance(120);
    assert.equal(p.points.toNumber(),1);
    assert.equal(e.supply().availableWorkers,1);
    assert.equal(e.actionDefinition('water').workers,1);
    assert.equal(e.dispatch('water'),true);
    engine.advance(16);
    assert.equal(p.civ.actions.water.completed,1);
    assert.equal(e.dispatch('gather'),true);
    engine.advance(10);
    assert.ok(p.food.points.gt(0)&&p.water.points.gt(0));
    engine.advance(12);
    assert.ok(p.points.gte(2));
    assert.equal(engine.session.saveCommands.saveCodec().encodePlayer(p).ok,true);
});

test('population losses pause construction without losing work until explicitly resumed',t=>{
    const {engine,p,e}=game(t);shortage(p,'food',4);
    p.civ.equipment["water-storage"]=2;p.craft.points=new Decimal(16);
    assert.equal(e.startProject('water-storage'),true);
    assert.equal(e.dispatch('hunt'),true);
    engine.advance(9);const work=p.civ.projectWork;
    engine.advance(1);
    assert.equal(p.points.toNumber(),3);
    assert.equal(p.civ.laborers,0);
    assert.equal(p.civ.projectWork,work);
    assert.ok(e.supply().laborUsed<=3);
    p.food.points=new Decimal(50);p.water.points=new Decimal(50);
    assert.equal(e.resumeConstruction(),false);
    e.recall('hunt');engine.advance(1);
    assert.equal(p.civ.laborers,0);
    assert.equal(e.resumeConstruction(),true);
    assert.equal(p.civ.laborers,1);
    assert.equal(p.civ.projectWork,work);
    engine.advance(1);assert.ok(p.civ.projectWork>work);
});

test('Overseer reserves one worker for all enabled Food sliders and cannot overbook',t=>{
    const {engine,p,e}=game(t);
    p.points=new Decimal(5);
    p.civ.improvements.overseer=true;p.organization.points=p.organization.points.max(3);p.food.points=new Decimal(101); // Keep orders waiting above capacity.
    assert.equal(e.setRepeat('gather',5),true);
    assert.equal(e.supply().overseerWorkers,1);
    assert.equal(e.supply().availableWorkers,4);
    assert.equal(e.setRepeat('hunt',3),true);
    assert.equal(e.supply().overseerWorkers,1);
    engine.advance(1);assert.equal(p.civ.actions.gather.remaining,0);
    assert.equal(e.setRepeat('gather',0),true);
    assert.equal(e.supply().overseerWorkers,1);
    assert.equal(e.setRepeat('hunt',0),true);
    assert.equal(e.supply().overseerWorkers,0);
    p.food.points=new Decimal(99);
    assert.ok(e.dispatch('hunt'));
    assert.ok(e.dispatch('gather'));
    p.craft.points=new Decimal(1);
    assert.ok(e.startProject('water-storage'));
    assert.equal(e.setRepeat('gather',1),false);
});

test('a shortage releases the Overseer before recalling a critical Food crew',t=>{
    const {engine,p,e}=game(t);shortage(p,'food',5);
    p.civ.improvements.overseer=true;p.organization.points=p.organization.points.max(3);
    p.food.routes.gather=1;e.setRouteLevel('gather',1);
    e.setRepeat('hunt',1);e.dispatch('hunt');e.dispatch('gather');
    engine.advance(10);
    assert.equal(p.points.toNumber(),4);
    assert.equal(p.civ.actions.hunt.repeat,0);
    assert.ok(p.civ.actions.hunt.remaining>0);
    assert.ok(e.supply().laborUsed<=4);
});

test('both prestiges reset Population to two, seed ten supplies and switch Food and hut orders off',t=>{
    for(const id of ['craft','organization']){
        const {engine,p,e}=game(t);
        p.points=new Decimal(52);p.food.points=new Decimal(0);p.water.points=new Decimal(0);
        p.shelter.homes=11;p.shelter.points=new Decimal(46);
        p.organization.total=new Decimal(10);p.organization.points=new Decimal(10);
        p.civ.improvements.overseer=true;p.organization.points=p.organization.points.max(3);p.civ.actions.gather.repeat=1;p.civ.improvements.hutForeman=true;p.organization.points=p.organization.points.max(3);p.civ.hutRepeat=1;
        p.civ.shortage={elapsed:9,losses:2};p.civ.growth=0.5;
        assert.equal(e.prestige(id),true);
        assert.equal(p.points.toNumber(),2);
        assert.equal(p.shelter.points.toNumber(),2);
        assert.equal(p.food.points.toNumber(),10);assert.equal(p.water.points.toNumber(),10);
        assert.equal(p.civ.actions.gather.repeat,0);assert.equal(p.civ.hutRepeat,0);
        assert.deepEqual(p.civ.shortage,{elapsed:0,losses:0});
        assert.equal(e.prestigeGain('craft'),0);
        assert.equal(e.prestige('craft'),false);
        assert.equal(e.prestige('organization'),false);
        assert.equal(engine.session.saveCommands.saveCodec().encodePlayer(p).ok,true);
    }
});

test('Craft grants one plus one per two Population, starting at four people',t=>{
    const {p,e}=game(t);p.food.points=new Decimal(0);p.water.points=new Decimal(0);
    for(const [population,gain] of [[1,0],[2,0],[3,0],[4,3],[5,3],[11,6],[12,7],[13,7],[14,8],[15,8],[16,9],[20,11]]){
        p.points=new Decimal(population);
        assert.equal(e.prestigeGain('craft'),gain);
        assert.equal(e.prestigePreview('craft').gain,gain);
        if (population<4) {
            assert.equal(e.prestige('craft'),false);
            assert.equal(p.points.toNumber(),population);
            assert.equal(p.craft.points.toNumber(),0);
        }
    }
});

test('Organization requires only Population, scales with currently held Organization and never grants bulk',t=>{
    const {p,e}=game(t);shortage(p,'both',1);
    for(let earned=0;earned<3;earned++){
        p.organization.points=new Decimal(earned);
        const required=4*earned;
        assert.equal(e.organizationPopulationRequirement(),required);
        p.shelter.homes=248;p.shelter.points=new Decimal(994);
        if(required>0){p.points=new Decimal(required-1);assert.equal(e.prestigeGain('organization'),0);}
        p.shelter.homes=0;p.shelter.points=new Decimal(2);
        p.points=new Decimal(Math.max(1,required));assert.equal(e.prestigeGain('organization'),1);
        p.points=new Decimal(1000);assert.equal(e.prestigeGain('organization'),1);
        assert.equal(e.prestige('organization'),true);
        assert.equal(p.organization.total.toNumber(),earned+1);
        p.points=new Decimal(1);p.food.points=new Decimal(0);p.water.points=new Decimal(0);
    }
});

test('shortage countdown and paused construction survive the current codec',t=>{
    const {engine,p,e}=game(t);shortage(p,'food',4);
    p.civ.equipment["water-storage"]=2;p.craft.points=new Decimal(16);e.startProject('water-storage');e.dispatch('hunt');engine.advance(10);
    const restored=createBalanceEngine(engine.exportPlayer());t.after(restored.dispose);
    assert.equal(restored.player.civ.laborers,0);
    assert.equal(restored.player.civ.projectWork,p.civ.projectWork);
    assert.deepEqual(restored.player.civ.shortage,p.civ.shortage);
    const second=game(t);shortage(second.p);second.engine.advance(9);
    const countdown=createBalanceEngine(second.engine.exportPlayer());t.after(countdown.dispose);
    countdown.advance(1);assert.equal(countdown.player.points.toNumber(),9);
});

test('historical Water keeper purchases become Hut foreman without starting new jobs',t=>{
    const {engine}=game(t);
    engine.session.modRules.saveMigrationMode='prod';
    const raw=JSON.parse(atob(engine.exportPlayer()));raw.shelter.points=String(Number(raw.shelter.points)-2+8);raw.version='0.6';raw.civ.trade.repeat=false; delete raw.civ.equipment;raw.points='5';
    raw.civ.improvements.waterOrders=true;raw.civ.actions.water.repeat=true;
    raw.civ.actions.hunt={remaining:15,duration:25,workers:3,reward:24,completed:0,repeat:false};
    raw.civ.actions.gather={remaining:5,duration:10,workers:1,reward:6,completed:0,repeat:false};
    assert.equal(engine.session.loadPlayer(btoa(JSON.stringify(raw))).ok,true);
    assert.equal(engine.player.civ.improvements.hutForeman,true);
    assert.equal('waterOrders' in engine.player.civ.improvements,false);
    assert.equal(engine.player.civ.hutRepeat,0);
    assert.equal(engine.player.civ.actions.water.repeat,0);
    assert.equal(engine.player.civ.actions.hunt.remaining,15);
    assert.equal(engine.player.civ.actions.hunt.jobs,1);
    raw.shelter.points=String(Number(raw.shelter.points)-2+8);raw.version='0.7';raw.civ.trade.repeat=false; delete raw.civ.equipment;
    assert.equal(engine.session.loadPlayer(btoa(JSON.stringify(raw))).ok,false);
    assert.equal(engine.player.civ.actions.hunt.remaining,15);
});

test('one-second shortage simulation is identical across online and offline-like chunks',t=>{
    const a=game(t),b=game(t);
    for(const current of [a,b]){shortage(current.p,'both',10);current.e.startProject('water-site');current.e.dispatch('hunt');}
    a.engine.advance(40.5);
    for(let step=0;step<810;step++)b.engine.advance(0.05);
    assert.equal(a.p.points.toString(),b.p.points.toString());
    assert.deepEqual(a.p.civ.shortage,b.p.civ.shortage);
    assert.deepEqual(a.p.civ.actions,b.p.civ.actions);
    assert.equal(a.p.civ.projectWork,b.p.civ.projectWork);
    assert.equal(a.p.civ.laborers,b.p.civ.laborers);
});
