const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
function game(t,save){
    const engine=createBalanceEngine(save);t.after(engine.dispose);
    const p=engine.player,e=engine.session.modRules.civilization,D=p.points.constructor;
    if(!save){p.points=new D(8);p.organization.points=new D(7);p.food.points=new D(100);p.water.points=new D(50);}
    return {engine,p,e,D};
}
test('manual Food and Water dispatch is allowed at capacity, blocked atomically only above it',t=>{
    for(const id of ['gather','hunt','water']){
        const {engine,p,e,D}=game(t),resource=e.actionDefinition(id).resource,cap=e.supply().storage[resource];
        p.civ.improvements.farming=true;
        p[resource].points=new D(cap+0.01);
        const before=engine.exportPlayer();assert.equal(e.canDispatch(id),false);assert.equal(e.dispatch(id),false);assert.equal(engine.exportPlayer(),before);
        p[resource].points=new D(cap);assert.equal(e.canDispatch(id),true);assert.equal(e.dispatch(id),true);
    }
});
test('Food repeats preserve the queue until the entire reward fits',t=>{
    for(const id of ['gather','hunt']){
        const {engine,p,e,D}=game(t);
        p.civ.improvements.farming=true;
        const cap=e.supply().storage.food, action=p.civ.actions[id];
        assert.equal(e.setRepeat(id,1),true);
        p.food.points=new D(cap+10);
        engine.advance(1);
        assert.equal(action.remaining,0);
        assert.equal(action.repeat,1);
        const reward=e.actionDefinition(id).reward;
        p.food.points=new D(cap-reward+1);
        engine.advance(1);
        assert.equal(action.remaining,0);
        assert.equal(action.repeat,1);
        p.food.points=new D(cap-reward);
        engine.advance(1);
        assert.ok(action.remaining>0);
        assert.equal(action.repeat,0);
    }
});
test('queued routes share space and a blocked Hunt does not prevent a smaller Gather',t=>{
    for(const [stock,expected] of [[75,'hunt'],[90,'gather']]){
        const {engine,p,e,D}=game(t);
        p.civ.priority='food';
        p.food.points=new D(stock);
        for(const id of ['hunt','gather']) assert.equal(e.setRepeat(id,1),true);
        engine.advance(1);
        for(const id of ['hunt','gather']){
            assert.equal(p.civ.actions[id].remaining>0,id===expected);
            assert.equal(p.civ.actions[id].repeat,id===expected?0:1);
        }
    }
});
test('queued Hunt counts the entire manual Gather batch until recall',t=>{
    const {engine,p,e,D}=game(t);
    p.food.points=new D(65);
    assert.equal(e.dispatch('gather',2),true);
    assert.equal(e.setRepeat('hunt',1),true);
    engine.advance(1);
    assert.equal(p.civ.actions.hunt.repeat,1);
    assert.equal(e.recall('gather'),true);
    engine.advance(1);
    assert.equal(p.civ.actions.hunt.repeat,0);
});
test('all crews deliver their full quotes when storage overflows during the trip',t=>{
    for(const id of ['gather','hunt','water']){
        const {engine,p,e,D}=game(t);
        p.civ.improvements.farming=true;
        const {resource,reward,duration}=e.actionDefinition(id);
        const cap=e.supply().storage[resource];
        p[resource==='food'?'water':'food'].points=new D(150);
        assert.equal(e.dispatch(id),true);
        engine.advance(Math.ceil(duration)-1);
        p[resource].points=new D(cap+20);
        const total=p[resource].total.toNumber(), upkeep=e.supply().consumption[resource];
        engine.advance(1);
        assert.equal(p.civ.actions[id].remaining,0);
        assert.equal(p[resource].total.toNumber()-total,reward);
        const expected=cap+20+reward-(upkeep+20+reward)/60;
        assert.ok(Math.abs(p[resource].points.toNumber()-expected)<1e-8,id);
        assert.equal(e.canDispatch(id),false);
    }
});
test('spoilage equals current overflow per minute, stacks with upkeep, and falls with the excess',t=>{
    const {engine,p,e,D}=game(t);p.food.points=new D(200);p.water.points=new D(150);
    for(let second=0;second<10;second++){
        const before=e.supply(),stocks={food:p.food.points.toNumber(),water:p.water.points.toNumber()};
        for(const id of ['food','water'])assert.equal(before.spoilage[id],Math.max(0,stocks[id]-before.storage[id]));
        engine.advance(1);
        for(const id of ['food','water']){
            assert.ok(Math.abs(p[id].points.toNumber()-(stocks[id]-(before.consumption[id]+before.spoilage[id])/60))<1e-8);
            assert.ok(e.supply().spoilage[id]<before.spoilage[id]);
        }
    }
    p.food.points=new D(100);p.water.points=new D(50);assert.deepEqual(e.supply().spoilage,{food:0,water:0});
});
test('overflow and paid returns survive reload with exact fractional and offline step parity',t=>{
    const {engine,p,e,D}=game(t);e.setWaterWorkers(5);e.dispatch('water');p.food.points=new D(150);
    p.civ.improvements.gravity=p.civ.improvements.crafting=p.civ.improvements.clay=true;p.civ.equipment.pipes=3;
    const start=engine.exportPlayer(),outcomes=[];
    for(const step of [0.5,1,5]){
        let run=createBalanceEngine(start);t.after(()=>run.dispose());
        for(let elapsed=0;elapsed<60;elapsed+=step){
            if(elapsed===20){const saved=run.exportPlayer();run.dispose();run=createBalanceEngine(saved);}
            run.advance(step);
        }
        outcomes.push(run.exportPlayer());
    }
    assert.equal(outcomes[0],outcomes[1]);assert.equal(outcomes[1],outcomes[2]);
});

test('pipes and Fire tending continue above capacity and retain their overflow through reload',t=>{
    const {engine,p,e,D}=game(t);
    p.points=new D(20);p.civ.improvements.gravity=p.civ.improvements.hearth=true;
    p.civ.improvements.crafting=p.civ.improvements.clay=true;p.civ.equipment.pipes=3;
    p.civ.fire=10;e.setFireTenders(1);
    const cap=e.supply().storage;
    p.food.points=new D(cap.food+10);p.water.points=new D(cap.water+10);
    const totals={food:p.food.total.toNumber(),water:p.water.total.toNumber()};
    const flow=e.summary().tracker.flows.water;
    assert.equal(flow.passive,e.supply().passiveProduction.water);
    assert.equal(flow.net,flow.passive-e.supply().consumption.water-10);
    engine.advance(1);
    assert.ok(p.civ.fire>10,'Continuous tending can cross the displayed Fire capacity');
    for(const id of ['food','water']) {
        assert.ok(p[id].points.gt(cap[id]));
        if (id === 'water') assert.ok(p.water.total.toNumber() > totals.water);
        else assert.equal(p.food.total.toNumber(), totals.food);
    }
    const loaded=game(t,engine.exportPlayer());
    assert.equal(loaded.p.civ.fire,p.civ.fire);
    engine.advance(30);loaded.engine.advance(30);
    assert.equal(engine.exportPlayer(),loaded.engine.exportPlayer());
});

test('Water collection near capacity credits the entire load',t=>{
    const {engine,p,e,D}=game(t);p.water.points=new D(1);e.dispatch('water');
    const state=p.civ.actions.water;engine.advance(Math.ceil(state.duration)-1);
    p.water.points=new D(49);const total=p.water.total.toNumber();
    engine.advance(1);
    assert.equal(p.water.total.toNumber()-total,14);
    assert.ok(p.water.points.gt(62));
});

test('Hunt credits the entire saved haul before spoilage even if stores filled in transit',t=>{
    for(const stock of [90,100,120]){
        const {engine,p,e,D}=game(t);
        p.points=new D(20);
        p.food.routes.hunt=3;
        assert.equal(e.dispatch('hunt'),true);
        assert.equal(p.civ.actions.hunt.reward,192);
        engine.advance(39);
        p.food.points=new D(stock);
        const loaded=game(t,engine.exportPlayer());
        const prior=loaded.p.food.total.toNumber(), upkeep=loaded.e.supply().consumption.food;
        loaded.engine.advance(1);
        const gross=stock+192;
        assert.equal(loaded.p.food.total.toNumber()-prior,192);
        assert.equal(loaded.p.food.best.toNumber(),gross);
        assert.ok(Math.abs(loaded.p.food.points.toNumber()-(gross-(gross-100+upkeep)/60))<1e-8);
        assert.equal(loaded.e.canDispatch('hunt'),false);
        assert.ok(loaded.e.supply().spoilage.food>0);
    }
});

test('oversized Hunt waits even near empty, permits manual overflow and resumes after storage expands',t=>{
    const {engine,p,e,D}=game(t);
    p.points=new D(20);
    p.food.routes.hunt=3;
    p.food.points=new D(5);
    assert.ok(e.setRepeat('hunt',2));
    engine.advance(1);
    const hunt=p.civ.actions.hunt;
    assert.equal(hunt.remaining,0);
    assert.equal(hunt.repeat,2);
    assert.ok(e.dispatch('hunt'));
    assert.equal(hunt.reward,192);
    p.food.points=new D(100);
    engine.advance(40);
    assert.ok(p.food.points.gt(100));
    assert.equal(hunt.remaining,0);
    assert.equal(hunt.repeat,2);
    p.civ.equipment.foodBaskets=3;
    p.food.points=new D(25);
    engine.advance(1);
    assert.equal(hunt.repeat,1);
    assert.equal(hunt.reward,192);
});
