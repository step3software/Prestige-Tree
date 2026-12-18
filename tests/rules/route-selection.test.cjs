const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
function game(t, save, mode='prod') {
    const engine=createBalanceEngine(save,{migrationMode:mode});t.after(engine.dispose);
    const p=engine.player, D=p.points.constructor, e=engine.session.modRules.civilization;
    return {engine,p,D,e};
}
test('route choices apply purchased levels, follow maximum purchases, clamp retention and reject invalid commands',t=>{
    const {engine,p,D,e}=game(t);p.organization.points=new D(7);p.points=new D(20);
    p.food.routes.gather=p.food.routes.hunt=3;
    for(const id of ['gather','hunt']) {
        assert.equal(e.actionDefinition(id).level,3);
        for(const bad of [-1,4,1.5,NaN,Infinity]) assert.equal(e.setRouteLevel(id,bad),false);
        assert.equal(e.setRouteLevel(id,0),true);assert.equal(e.actionDefinition(id).level,0);
        assert.equal(e.setRouteLevel(id,2),true);p.food.routes[id]=4;
        assert.equal(e.actionDefinition(id).level,2);
        assert.equal(e.setRouteLevel(id,4),true);p.food.routes[id]=5;
        assert.equal(e.actionDefinition(id).level,5);
        e.setRouteLevel(id,3);p.food.routes[id]=1;
        assert.equal(e.actionDefinition(id).level,1);
    }
    assert.equal(e.setRouteLevel('water',1),false);assert.equal(e.setRouteLevel('farm',0),false);
    const loaded=game(t,engine.exportPlayer());assert.equal(loaded.e.actionDefinition('hunt').level,1);
});
test('40-second Hunt and selected levels snapshot crew, speed and reward across upgrades, repeats and reload',t=>{
    const {engine,p,D,e}=game(t);p.organization.points=new D(7);p.points=new D(20);
    p.food.routes.hunt=3;p.civ.improvements.crafting=true;
    assert.equal(e.setRouteLevel('hunt',1),true);assert.equal(e.dispatch('hunt'),true);
    const snapshot=structuredClone(p.civ.actions.hunt);
    assert.equal(snapshot.duration,40);assert.equal(snapshot.workers,5);assert.equal(snapshot.reward,48);
    e.setRouteLevel('hunt',0);p.civ.equipment.hunting=3;p.civ.equipment.butchery=1;p.civ.improvements.copper=true;
    assert.deepEqual(p.civ.actions.hunt,snapshot);
    const next=e.actionDefinition('hunt');assert.equal(next.workers,2);assert.equal(next.reward,36);
    assert.ok(Math.abs(next.duration-40/1.1**3)<1e-8);
    const loaded=game(t,engine.exportPlayer());assert.deepEqual(loaded.p.civ.actions.hunt,snapshot);
    assert.equal(loaded.e.actionDefinition('hunt').workers,2);
    e.recall('hunt');assert.equal(e.setRepeat('hunt',1),true);engine.advance(1);
    assert.equal(p.civ.actions.hunt.workers,2);assert.equal(p.civ.actions.hunt.reward,36);
    assert.equal(p.civ.actions.hunt.repeat,0);
});
test('retired length settings migrate once and preserve active contracts in both modes; malformed inputs are atomic',t=>{
    for(const mode of ['prod','dev']) {
        const {engine,p,D,e}=game(t,undefined,mode);p.organization.points=new D(7);
        e.dispatch('gather');const raw=JSON.parse(atob(engine.exportPlayer()));raw.shelter.points=String(Number(raw.shelter.points)+6);raw.version='1.04';raw.civ.trade.repeat=false;
        raw.civ.expeditionMultipliers={gather:5,hunt:2,farm:1};delete raw.civ.routeLevels;
        Object.assign(raw.civ.actions.gather,{duration:50,remaining:47,reward:30});
        const loaded=game(t,btoa(JSON.stringify(raw)),mode);
        assert.deepEqual(loaded.p.civ.actions.gather,raw.civ.actions.gather);
        assert.equal('expeditionMultipliers' in loaded.p.civ,false);
        assert.equal(loaded.e.actionDefinition('gather').duration,10);
        assert.deepEqual(loaded.p.civ.routeLevels,{gather:null,hunt:null});
        const current=loaded.engine.exportPlayer();assert.equal(game(t,current,mode).engine.exportPlayer(),current);
    }
    const {engine}=game(t), before=engine.exportPlayer();
    for(const selection of [-1,1.5,'1',{},Infinity]) {
        const raw=JSON.parse(atob(before));raw.civ.routeLevels.gather=selection;
        // JSON cannot represent infinity; test a too-large integer instead.
        if(selection===Infinity)raw.civ.routeLevels.gather=Number.MAX_SAFE_INTEGER+1;
        assert.equal(engine.session.loadPlayer(btoa(JSON.stringify(raw))).ok,false);
        assert.equal(engine.exportPlayer(),before);
    }
    const old=JSON.parse(atob(before));old.version='1.04';old.civ.trade.repeat=false;old.civ.expeditionMultipliers={gather:6,hunt:1,farm:1};
    assert.equal(engine.session.loadPlayer(btoa(JSON.stringify(old))).ok,false);assert.equal(engine.exportPlayer(),before);
});
