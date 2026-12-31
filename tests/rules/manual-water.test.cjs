const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
function game(t,save){
    const engine=createBalanceEngine(save);t.after(engine.dispose);
    const p=engine.player,e=engine.session.modRules.civilization,D=p.points.constructor;
    p.civ.improvements.crafting=true;p.craft.points=new D(100);
    return {engine,p,e,D};
}
test('only the first basket adds twenty manual Water; all three add storage',t=>{
    const {p,e}=game(t);
    for(let level=0;level<=3;level++){
        p.civ.equipment['water-storage']=level;
        const water=e.actionDefinition('water');
        assert.equal(water.reward,14+20*Math.min(1,level));assert.equal(water.workers,1);assert.equal(water.duration,10);
        assert.equal(e.supply().storage.water,50+20*level);
    }
});
test('completing a basket preserves a dispatched Water load and improves the next trip',t=>{
    const {engine,p,e}=game(t);
    assert.equal(e.startProject('water-storage'),true);engine.advance(7);assert.equal(e.dispatch('water'),true);
    assert.equal(p.civ.actions.water.reward,14);engine.advance(5);
    assert.equal(p.civ.equipment['water-storage'],1);assert.equal(p.civ.actions.water.reward,14);
    assert.equal(e.actionDefinition('water').reward,34);
});
test('only the first jar adds carrying; each capped level adds forty storage',t=>{
    const {p,e}=game(t);p.civ.improvements.clay=true;
    for(const baskets of [1,2,3])for(const jars of [0,1,2,3]){
        p.civ.equipment['water-storage']=baskets;p.civ.equipment.jars=jars;
        assert.equal(e.actionDefinition('water').reward,14+20+40*Math.min(1,jars));
        assert.equal(e.supply().storage.water,50+20*baskets+40*jars);
    }
});
test('manual Water rewards deliver through the real trip and round-trip with their independent levels',t=>{
    const {engine,p,e,D}=game(t);p.civ.improvements.clay=true;
    p.civ.equipment['water-storage']=1;p.civ.equipment.jars=1;p.water.points=new D(0);
    const total=p.water.total.toNumber();assert.equal(e.dispatch('water'),true);assert.equal(p.civ.actions.water.reward,74);
    const loaded=createBalanceEngine(engine.exportPlayer());t.after(loaded.dispose);
    engine.advance(10);loaded.advance(10);
    assert.equal(p.water.total.toNumber()-total,74);assert.equal(engine.exportPlayer(),loaded.exportPlayer());
});
test('both prestiges reset carrying bonuses and prices while preserving an already dispatched load',t=>{
    for(const prestige of ['craft','organization']){
        const {engine,p,e,D}=game(t);p.civ.improvements.clay=true;
        p.civ.equipment['water-storage']=2;p.civ.equipment.jars=2;p.points=new D(12);
        assert.equal(e.dispatch('water'),true);assert.equal(p.civ.actions.water.reward,74);
        assert.equal(e.prestige(prestige),true);assert.equal(e.actionDefinition('water').reward,14);
        assert.equal(p.civ.actions.water.reward,74);assert.equal(e.supply().storage.water,50);
        assert.equal(e.projects('water').find(item=>item.id==='water-storage').craftCost,1);
        engine.exportPlayer();
    }
});
test('stored Water above the revised capacity survives load and is consumed normally',t=>{
    const {engine,p,D}=game(t);p.civ.equipment['water-storage']=3;p.water.points=new D(150);
    const loaded=createBalanceEngine(engine.exportPlayer());t.after(loaded.dispose);
    assert.equal(loaded.player.water.points.toNumber(),150);
    assert.equal(loaded.session.modRules.civilization.supply().storage.water,110);
    loaded.advance(1);assert.ok(loaded.player.water.points.gt(149));assert.ok(loaded.player.water.points.lt(150));
});

test('one to five collectors deliver their full quoted loads with exact shared labor',t=>{
    for (const workers of [1,2,3,4,5]) {
        const {engine,p,e,D}=game(t);
        p.points=new D(8);p.food.points=new D(50);p.water.points=new D(0);
        p.civ.equipment['water-storage']=3;
        assert.equal(e.setWaterWorkers(workers),true);
        assert.equal(e.actionDefinition('water').duration,10);
        assert.equal(e.actionDefinition('water').reward,34*workers);
        assert.equal(e.dispatch('water'),true);
        assert.equal(e.supply().workers.water,workers);
        engine.advance(9);assert.equal(p.civ.actions.water.completed,0);
        engine.advance(1);assert.equal(p.civ.actions.water.completed,1);
        assert.equal(e.supply().workers.water,0);
        const load=34*workers;
        assert.equal(p.water.best.toNumber(),load);
        assert.ok(p.water.points.toNumber()>load-2);
        assert.ok(p.water.points.toNumber()<=load);
    }
});

test('yokes are visible at one Craft and double every collector including container bonuses',t=>{
    const {p,e,D}=game(t);p.points=new D(3);p.craft.points=new D(0);
    const card=e.upgrades('water').find(u=>u.id==='buckets');
    assert.ok(card);assert.equal(card.costText,'1 Craft');assert.equal(card.canBuy,false);
    assert.equal(e.buyUpgrade('buckets'),false);p.craft.points=new D(1);
    p.civ.equipment['water-storage']=1;p.civ.equipment.jars=1;p.civ.improvements.clay=true;
    assert.equal(e.setWaterWorkers(3),true);
    assert.equal(e.dispatch('water'),true);const trip={...p.civ.actions.water};
    assert.equal(e.buyUpgrade('buckets'),true);assert.equal(p.craft.points.toNumber(),0);
    assert.deepEqual(p.civ.actions.water,trip);
    assert.equal(e.actionDefinition('water').reward,444);
    assert.equal(e.actionDefinition('water').duration,10);
    assert.equal(e.buyUpgrade('buckets'),false);
});

test('crew selection rejects invalid values and overstaffed trips without changing active contracts',t=>{
    const {engine,p,e,D}=game(t);p.points=new D(4);
    for(const value of [0,6,1.5,NaN,'2',null])assert.equal(e.setWaterWorkers(value),false);
    assert.equal(p.civ.waterWorkers,1);
    assert.equal(e.setWaterWorkers(5),true);assert.equal(e.dispatch('gather'),true);
    const before=engine.exportPlayer();assert.equal(e.dispatch('water'),false);assert.equal(engine.exportPlayer(),before);
    p.points=new D(5);
    assert.equal(e.canDispatch('water'),true);
    assert.equal(e.dispatch('water'),true);
    assert.equal(p.civ.actions.gather.remaining,0);
    const trip={...p.civ.actions.water};
    e.setWaterWorkers(1);assert.deepEqual(p.civ.actions.water,trip);
    assert.equal(e.recall('water'),true);assert.equal(e.supply().availableWorkers,5);
    p.points=new D(1);assert.equal(e.dispatch('water'),true);assert.equal(p.civ.actions.water.duration,10);
});

test('manual Food can reassign an overseer, but automatic orders must wait',t=>{
    const {engine,p,e,D}=game(t);
    p.points=new D(2);
    p.organization.points=new D(4);
    assert.ok(e.setRepeat('gather',1));
    assert.ok(e.dispatch('water'));
    engine.advance(1);
    assert.equal(p.civ.actions.gather.repeat,1);
    assert.equal(p.civ.actions.gather.remaining,0);
    assert.ok(p.civ.actions.water.remaining);
    assert.ok(e.dispatch('gather'));
    assert.equal(e.supply().laborUsed,2);
    assert.equal(e.supply().overseerWorkers,0);
    assert.ok(p.civ.actions.water.remaining);
    assert.ok(p.civ.actions.gather.remaining);
    assert.ok(engine.exportPlayer());
});

test('one survivor can change supply trips without an extra worker or duplicate payout',t=>{
    const {engine,p,e,D}=game(t);
    p.points=new D(1);
    assert.ok(e.dispatch('water'));
    engine.advance(3);
    assert.ok(e.dispatch('gather'));
    assert.equal(p.civ.actions.water.remaining,0);
    assert.equal(e.supply().laborUsed,1);
    const before=engine.exportPlayer();
    assert.equal(e.dispatch('gather'),false);
    assert.equal(engine.exportPlayer(),before);
    engine.advance(10);
    assert.equal(p.civ.actions.water.completed,0);
    assert.equal(p.civ.actions.gather.completed,1);
});

test('manual collection pauses construction without cancelling its paid work',t=>{
    const {engine,p,e,D}=game(t);
    p.points=new D(1);
    assert.ok(e.startProject('water-storage'));
    engine.advance(2);
    const progress=p.civ.projectWork;
    assert.ok(progress>0);
    assert.ok(e.dispatch('water'));
    assert.equal(p.civ.laborers,0);
    engine.advance(1);
    assert.equal(p.civ.projectWork,progress);
    assert.equal(p.civ.project,'water-storage');
    assert.ok(engine.exportPlayer());
});

test('manual supplies release adjustable staff before a paid class or caravan',t=>{
    const {engine,p,e,D}=game(t);
    p.points=new D(8);
    p.organization.points=new D(20);
    p.money.points=new D(50000);
    p.freeTime.points=new D(25000);
    p.food.points=new D(100);
    assert.ok(e.foundSchool('school'));
    assert.ok(e.buildClassroom('school'));
    assert.ok(e.startClass('school','1'));
    assert.ok(e.sendCaravan());
    assert.ok(e.setCooks(1));
    assert.ok(e.dispatch('water'));
    assert.equal(p.civ.cooks,0);
    assert.equal(e.supply().schoolWorkers,6);
    assert.equal(e.supply().merchants,1);
    assert.ok(e.dispatch('gather'));
    assert.equal(p.civ.actions.water.remaining,0);
    assert.equal(e.supply().schoolWorkers,6);
    assert.equal(e.supply().merchants,1);
    e.recall('gather');
    e.setWaterWorkers(2);
    assert.ok(e.dispatch('water'));
    assert.equal(e.supply().schoolWorkers,0);
    assert.equal(e.supply().merchants,1);
    assert.ok(engine.exportPlayer());
});

test('a paid caravan is recalled only when it holds the last worker',t=>{
    const {engine,p,e,D}=game(t);
    p.points=new D(1);
    p.organization.points=new D(10);
    p.food.points=new D(100);
    assert.ok(e.sendCaravan());
    assert.ok(e.dispatch('gather'));
    assert.equal(e.supply().laborUsed,1);
    assert.equal(e.supply().merchants,0);
    assert.equal(p.civ.trade.caravan.remaining,0);
    assert.equal(p.food.points.toNumber(),0);
    assert.ok(engine.exportPlayer());
});

test('parent Water trip migrates intact and new crews preserve reload and fractional chunk parity',t=>{
    const fixture=require('../fixtures/water-crew-parent-v103.json');
    for(const mode of ['dev','prod']) {
        const engine=createBalanceEngine(fixture.save,{migrationMode:mode});t.after(engine.dispose);
        const p=engine.player,e=engine.session.modRules.civilization;
        assert.equal(p.civ.waterWorkers,1);assert.equal(p.civ.actions.water.workers,2);
        assert.equal(p.civ.actions.water.duration,8);assert.equal(p.civ.actions.water.remaining,7);
        assert.equal(p.civ.actions.water.reward,14);assert.equal(p.version,engine.session.modRules.VERSION.num);
        engine.advance(7);assert.equal(p.civ.actions.water.completed,1);
        e.setWaterWorkers(5);e.dispatch('water');
        const loaded=createBalanceEngine(engine.exportPlayer());t.after(loaded.dispose);
        engine.advance(10);for(const seconds of [.5,.5,4,5])loaded.advance(seconds);
        assert.equal(engine.exportPlayer(),loaded.exportPlayer());
        const raw=JSON.parse(atob(engine.exportPlayer()));raw.civ.waterWorkers=6;
        assert.equal(engine.session.saveCommands.saveCodec().decodePlayer(raw).ok,false);
    }
});

test('container cards show carrying only before their first completed copy',t=>{
    const {p,e,D}=game(t);p.civ.improvements.clay=true;p.organization.points=new D(3);
    for(const [id,amount] of [['water-storage',20],['jars',40]])for(const level of [0,1,2,3]) {
        p.civ.equipment['water-storage']=id==='jars'?3:level;p.civ.equipment.jars=id==='jars'?level:0;
        const card=e.equipmentProjects(true).find(x=>x.id===id);
        if(id==='water-storage' && level===3)continue; // The completed basket tier advances to jars.
        assert.ok(card,id+' level '+level);
        assert.equal(card.effect,'+'+amount+' storage'+(level===0?' · +'+amount+' carrying capacity':''));
    }
});
