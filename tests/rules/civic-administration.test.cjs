const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
function game(t,save,mode='prod') {
    const engine=createBalanceEngine(save,{migrationMode:mode});t.after(engine.dispose);
    const p=engine.player,D=p.points.constructor,r=engine.session.modRules.civilization;
    if(!save){p.organization.points=p.organization.best=new D(25);p.points=new D(8);}
    return {engine,p,D,r};
}
function funds(g,money=1e15) {
    g.p.organization.points=g.p.organization.best=new g.D(10);
    g.p.money.points=new g.D(money);g.p.food.points=g.p.water.points=new g.D(100000);
}
const supplies=['food','water','retention','slots','speed','depot'];

test('Crafting Guild pays the live Craft prestige rate without resetting or interrupting work',t=>{
    const {p,D,r,engine}=game(t);
    p.money.points=new D(1499);
    assert.equal(r.buyUpgrade('crafting-guild'),false);
    p.money.points=new D(1500);
    p.organization.points=new D(9);
    assert.equal(r.buyUpgrade('crafting-guild'),false);
    r.advance(1);
    assert.ok(p.craft.points.eq(0));
    p.organization.points=new D(25);
    assert.ok(r.buyUpgrade('crafting-guild'));
    assert.ok(p.money.points.eq(0));
    assert.ok(r.startProject('shelter-home'));
    r.advance(1);
    assert.equal(r.node('craft').guildRate,0.05);
    assert.ok(p.craft.points.eq(0.05));
    assert.equal(p.civ.project,'shelter-home');
    assert.ok(p.civ.projectWork>0);
    assert.ok(p.points.eq(8));
    p.points=new D(48);
    r.advance(1);
    assert.equal(r.node('craft').guildRate,0.25);
    for(const field of ['points','best','total'])assert.ok(p.craft[field].eq(0.3));
    const loaded=game(t,engine.exportPlayer());
    assert.ok(loaded.p.craft.points.eq(0.3));
    assert.ok(loaded.p.civ.trade.upgrades['crafting-guild']);
    loaded.p.money.points=new D(1500);
    assert.equal(loaded.r.buyUpgrade('crafting-guild'),false);
    assert.ok(loaded.r.prestige('craft'));
    assert.ok(loaded.p.craft.points.eq(25.3));
    assert.equal(loaded.r.node('craft').guildRate,0);
    loaded.r.advance(1);
    assert.ok(loaded.p.craft.points.eq(25.3));
});

test('Crafting Guild clips the last payout and resumes after spending or a higher prestige value',t=>{
    const {p,D,r}=game(t);
    p.money.points=new D(1500);
    assert.ok(r.buyUpgrade('crafting-guild'));
    p.craft.points=p.craft.best=p.craft.total=new D(9.99);
    assert.equal(r.node('craft').guildCap,10);
    r.advance(1);
    for(const field of ['points','best','total'])assert.ok(p.craft[field].eq(10));
    assert.equal(r.node('craft').guildRate,0);
    r.advance(2);
    assert.ok(p.craft.total.eq(10));
    p.craft.points=p.craft.points.sub(1);
    r.advance(1);
    assert.ok(p.craft.points.eq(9.05));
    p.points=new D(2);
    r.advance(1);
    assert.ok(p.craft.points.eq(9.05));
    p.points=new D(10);
    r.advance(1);
    assert.ok(p.craft.points.eq(9.11));
});

test('Crafting Guild matches offline and split ticks after a Festival, and survives subject prestige',t=>{
    const {p,D,r,engine}=game(t);
    p.money.points=new D(1500);
    assert.ok(r.buyUpgrade('crafting-guild'));
    p.civ.festival.runs=1;
    p.civ.festival.levels.spring=1;
    p.freeTime.points=new D(1);
    assert.ok(r.prestige('freeTime'));
    assert.ok(p.organization.points.eq(0));
    const other=game(t,engine.exportPlayer());
    engine.advance(100);
    for(let i=0;i<200;i++)other.engine.advance(0.5);
    assert.ok(p.craft.points.eq(0));
    assert.ok(other.p.craft.points.eq(0));
    for (const settlement of [p,other.p]) {
        settlement.points=new D(4);
        settlement.food.points=settlement.water.points=new D(100);
    }
    engine.advance(150);
    for(let i=0;i<300;i++)other.engine.advance(0.5);
    assert.ok(Math.abs(p.craft.points.toNumber()-4.5)<1e-8);
    assert.ok(other.p.craft.points.eq(p.craft.points));
    p.organization.points=new D(20);
    p.money.points=new D(10000);
    assert.ok(r.foundSchool('school'));
    p.civ.school.study=1;
    assert.ok(r.prestigeSubject('writing'));
    p.points=new D(4);
    r.advance(10);
    assert.equal(p.civ.trade.upgrades['crafting-guild'],true);
    assert.ok(p.craft.points.gt(0));
});

test('Civic administration keeps current thresholds and applies one prospective multi-gain reset',t=>{
    const g=game(t),{p,D,r,engine}=g;
    p.organization.points=new D(10);p.money.points=new D(499);const before=engine.exportPlayer();
    assert.equal(r.buyUpgrade('civic-administration'),false);assert.equal(engine.exportPlayer(),before);
    for(const [population,gain] of [[39,0],[40,1],[43,1],[44,1],[48,1]]){p.points=new D(population);assert.equal(r.prestigeGain('organization'),gain);}
    p.money.points=new D(500);assert.equal(r.buyUpgrade('civic-administration'),false);
    p.organization.points=new D(25);assert.equal(r.buyUpgrade('civic-administration'),true);p.organization.points=new D(10);assert.equal(p.money.points.toNumber(),0);
    assert.equal(r.buyUpgrade('civic-administration'),false);
    for(const [population,gain] of [[39,0],[40,1],[43,1],[44,2],[48,3]]){p.points=new D(population);assert.equal(r.prestigeGain('organization'),gain);assert.equal(r.prestigePreview('organization').gain,gain);}
    p.organization.points=new D(3);p.points=new D(36);p.shelter.homes=6;p.shelter.points=new D(27);p.civ.equipment.roofs=3;
    p.civ.improvements.joinery=p.civ.improvements.dryStone=p.civ.improvements.crafting=true;
    const plan=r.prestigePreview('organization');assert.equal(plan.gain,7);assert.equal(plan.retainedHuts,5);
    assert.equal(r.prestige('organization'),true);assert.equal(p.organization.points.toNumber(),10);assert.equal(p.points.toNumber(),2);
    assert.equal(p.shelter.homes,5);assert.equal(r.organizationPopulationRequirement(),40);
    assert.ok(r.organizationMilestones().filter(row=>row.requirement<=10).every(row=>row.earned));assert.equal(r.summary().councilWorkerCap,2);
    assert.equal(r.node('money').runAvailable,true);assert.equal(r.node('freeTime').runAvailable,true);
    const loaded=game(t,engine.exportPlayer());assert.equal(loaded.p.civ.trade.upgrades['civic-administration'],true);
    p.civ.festival.runs = 1; p.civ.festival.levels.spring = 1;
    p.freeTime.points=new D(1);assert.equal(r.prestige('freeTime'),true);assert.equal(p.civ.trade.upgrades['civic-administration'],true);
    p.points=new D(4);
    assert.equal(r.prestige('craft'),true);assert.equal(p.civ.trade.upgrades['civic-administration'],true);
});

test('Supply depots unlock only; consecutive funded manifests extend all six caps then may shrink them',t=>{
    const g=game(t),{p,D,r,engine}=g;funds(g,9999);const before=engine.exportPlayer();
    assert.equal(r.buyUpgrade('supply-depots'),false);assert.equal(engine.exportPlayer(),before);
    p.money.points=new D(10000);assert.equal(r.buyUpgrade('supply-depots'),true);assert.equal(p.money.points.toNumber(),0);
    assert.equal(p.civ.trade.unlocks.depot,true);assert.equal(r.buyUpgrade('supply-depots'),false);
    funds(g);for(const id of ['supply-retention','supply-slots','supply-speed'])assert.equal(r.buyUpgrade(id),true);
    for(const id of supplies)assert.equal(r.supplyPurchase(id,0).max,5);
    assert.equal(r.tierThreePreview('money',{depot:3}).price,111);
    assert.equal(r.tierThreePreview('money',{depot:3,speed:8}).canPrestige,false);
    assert.equal(r.buySupply('depot',3),true);for(const id of supplies)assert.equal(r.supplyPurchase(id,0).max,5);
    assert.equal(r.prestige('money'),true);for(const id of supplies)assert.equal(r.supplyPurchase(id,0).max,8);
    funds(g);assert.equal(r.prestige('money',Object.fromEntries(supplies.map(id=>[id,8]))),true);
    for(const id of supplies)assert.equal(r.supplyPurchase(id,0).max,13);
    funds(g);assert.equal(r.prestige('money',{depot:1,speed:13,slots:13,retention:13,food:13,water:13}),true);
    for(const id of supplies)assert.equal(r.supplyPurchase(id,0).max,6);
    assert.equal(r.supplyPurchase('speed',10).valid,false);assert.equal(p.civ.trade.active.speed,13);assert.equal(r.supplyPurchase('depot',7).valid,false);
    let loaded=game(t,engine.exportPlayer());assert.deepEqual(loaded.p.civ.trade.active,p.civ.trade.active);
    funds(g);assert.equal(r.sendCaravan(),true);const paid={...p.civ.trade.caravan};
    p.food.points=new D(100);assert.equal(r.dispatch('gather'),true);const expedition={...p.civ.actions.gather};
    assert.equal(r.buySupply('depot',2),true);assert.deepEqual(p.civ.trade.caravan,paid);assert.deepEqual(p.civ.actions.gather,expedition);
    loaded=game(t,engine.exportPlayer());assert.deepEqual(loaded.p.civ.trade.caravan,paid);assert.deepEqual(loaded.p.civ.actions.gather,expedition);
    p.civ.festival.runs = 1; p.civ.festival.levels.spring = 1;
    p.freeTime.points=new D(1);assert.equal(r.prestige('freeTime'),true);assert.equal(p.civ.trade.active.depot,1);assert.equal(p.civ.trade.pending.depot,2);
    p.points=new D(4);
    assert.equal(r.prestige('craft'),true);assert.equal(p.civ.trade.active.depot,1);
    funds(g);assert.equal(r.prestige('money',{food:1}),true);assert.equal(p.civ.trade.active.depot,2,'Already-paid pending depots join the replacement manifest');
    funds(g);assert.equal(r.prestige('money',{food:1}),true);assert.equal(p.civ.trade.active.depot,0);for(const id of supplies)assert.equal(r.supplyPurchase(id,0).max,5);
});

test('extreme supply quotes are finite and invalid or unaffordable funding is atomic',t=>{
    const g=game(t),{p,D,r,engine}=g;funds(g,1e308);p.civ.trade.unlocks.depot=true;p.civ.trade.runs=1;p.civ.trade.active.depot=309;
    for(const amount of [-1,1.5,NaN,Infinity,Number.MAX_SAFE_INTEGER,310]){
        const before=engine.exportPlayer();const quote=r.supplyPurchase('depot',amount);
        assert.equal(quote.valid,false);assert.ok(Number.isFinite(quote.price));assert.equal(r.prestige('money',{depot:amount}),false);assert.equal(engine.exportPlayer(),before);
    }
    const quote=r.supplyPurchase('depot',309);assert.equal(quote.valid,true);assert.ok(Number.isFinite(quote.price));assert.equal(quote.canBuy,false);
    p.money.points=new D(1.7e308);p.civ.trade.unlocks.speed=true;
    const before=engine.exportPlayer(),plan=r.tierThreePreview('money',{depot:309,speed:309});
    assert.equal(plan.canPrestige,false);assert.ok(Number.isFinite(plan.price));assert.equal(r.prestige('money',{depot:309,speed:309}),false);assert.equal(engine.exportPlayer(),before);
});

test('real 1.06 depot saves retire only the old dev unlock and preserve paid manifests and trips',t=>{
    const fixture=require('../fixtures/civic-parent-v106.json');const original=JSON.parse(atob(fixture.save));
    const {engine,p,r}=game(t,fixture.save,'dev');assert.equal(p.version,engine.session.modRules.VERSION.num);
    assert.equal(p.civ.trade.upgrades['civic-administration'],false);assert.equal(Object.hasOwn(p.civ.trade.upgrades,'supply-depots'),false);
    assert.equal(p.civ.trade.unlocks.depot,false);assert.equal(p.civ.trade.active.depot,0);
    assert.equal(p.civ.trade.active.speed,10);assert.equal(r.supplyPurchase('speed',0).max,5);
    assert.deepEqual(p.civ.trade.caravan,{...original.civ.trade.caravan,economics:0,quality:1});
    const loaded=game(t,engine.exportPlayer());assert.equal(loaded.engine.exportPlayer(),engine.exportPlayer());
    const codec=loaded.engine.session.saveCommands.saveCodec(),before=loaded.engine.exportPlayer();
    assert.equal(codec.decodePlayer(original).ok,false,'Prod has no invented conversion for retired paid upgrade');assert.equal(loaded.engine.exportPlayer(),before);
    const malformed=structuredClone(original);malformed.civ.trade.active.speed=11;
    assert.equal(engine.session.saveCommands.saveCodec().decodePlayer(malformed).ok,false);
});
