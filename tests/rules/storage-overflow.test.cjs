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
        p[resource].points=new D(cap+0.01);
        const before=engine.exportPlayer();assert.equal(e.canDispatch(id),false);assert.equal(e.dispatch(id),false);assert.equal(engine.exportPlayer(),before);
        p[resource].points=new D(cap);assert.equal(e.canDispatch(id),true);assert.equal(e.dispatch(id),true);
    }
});
test('automatic expeditions require room for the entire current return and keep blocked repeats',t=>{
    const {engine,p,e,D}=game(t);const reward=e.actionDefinition('gather').reward,cap=e.supply().storage.food;
    assert.equal(e.setRepeat('gather',1),true);
    p.food.points=new D(cap-reward+1);engine.advance(1);
    assert.equal(p.civ.actions.gather.remaining,0);assert.equal(p.civ.actions.gather.repeat,1);
    p.food.points=new D(cap-reward);engine.advance(1);
    assert.ok(p.civ.actions.gather.remaining>0);assert.equal(p.civ.actions.gather.repeat,0);
});
test('returning expeditions deliver their full paid yield even when storage fills while away',t=>{
    for(const id of ['gather','hunt','water']){
        const {engine,p,e,D}=game(t),resource=e.actionDefinition(id).resource;
        if(id==='water')e.setWaterWorkers(5);
        assert.equal(e.dispatch(id),true);const state=p.civ.actions[id],reward=state.reward;
        engine.advance(Math.ceil(state.duration)-1);
        const cap=e.supply().storage[resource];p[resource].points=new D(cap+20);
        const total=p[resource].total.toNumber();engine.advance(1);
        assert.equal(state.remaining,0);assert.equal(p[resource].total.toNumber()-total,reward);
        assert.ok(p[resource].points.gt(cap+20),'Overflow is retained, then ordinary upkeep/spoilage applies');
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
