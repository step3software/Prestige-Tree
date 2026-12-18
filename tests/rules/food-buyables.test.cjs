const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');
const Decimal = require('../../js/technical/break_eternity.js');

function game(t) {
    const engine = createBalanceEngine();
    engine.player.civ.trade.unlocks = {depot: false, retention: false, slots: true, speed: true};
    // Established-settlement fixture: retain activities already discovered before this test.
    Object.assign(engine.player.civ.features,{huts:true,hunting:true,buyables:false}); engine.player.civ.improvements.crafting=true; engine.player.organization.points=new Decimal(7);
    t.after(engine.dispose);
    return {engine, p: engine.player, e: engine.session.modRules.civilization};
}
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, actual + ' != ' + expected);

test('both route buyables stop at three plus active Money slots and keep their completed count visible', t => {
    for (const slots of [0, 2, 5]) for (const [id, route] of [['gather-tools', 'gather'], ['hunt-tools', 'hunt']]) {
        const {engine, p, e} = game(t);
        p.organization.points = new Decimal(20);
        if (slots) {
            p.money.points = new Decimal(11111);
            assert.equal(e.buySupply('slots', slots), true);
            assert.equal(e.prestige('money'), true);
            p.organization.points = new Decimal(20);
        }
        const cap = 3 + slots;
        p.food.routes[route] = cap - 1;
        // Pending supplies do not extend the current run's purchase cap.
        p.civ.trade.pending.slots = 5;
        assert.equal(e.startProject(id), true);
        p.food.points = p.water.points = new Decimal(1000);
        e.advance(p.civ.projectRequiredWork + 1);
        assert.equal(p.food.routes[route], cap);
        const card = e.node('food').projects.find(project => project.id === id);
        assert.equal(card.level, cap);
        assert.equal(card.maxLevel, cap);
        assert.equal(card.tierCounts, '');
        assert.equal(card.canStart, false);
        const before = engine.exportPlayer();
        assert.equal(e.startProject(id), false);
        assert.equal(engine.exportPlayer(), before);
        const loaded = createBalanceEngine(before); t.after(loaded.dispose);
        assert.equal(loaded.player.food.routes[route], cap);
        assert.equal(loaded.session.modRules.civilization.canStartProject(id), false);
    }
});

test('pre-cap saves keep over-cap routes and paid construction without allowing another purchase', t => {
    const {engine, p, e} = game(t);
    p.organization.points = new Decimal(20);
    p.food.routes.gather = 2;
    assert.equal(e.startProject('gather-tools'), true);
    const requiredWork = p.civ.projectRequiredWork;
    p.food.routes.gather = 4;
    p.food.routes.hunt = 5;
    const loaded = createBalanceEngine(engine.exportPlayer()); t.after(loaded.dispose);
    assert.equal(loaded.player.civ.projectRequiredWork, requiredWork);
    loaded.player.food.points = loaded.player.water.points = new Decimal(1000);
    loaded.session.modRules.civilization.advance(requiredWork + 1);
    assert.equal(loaded.player.food.routes.gather, 5);
    assert.equal(loaded.player.food.routes.hunt, 5);
    for (const project of loaded.session.modRules.civilization.node('food').projects.filter(project => project.id.endsWith('-tools'))) {
        assert.equal(project.level, 5);
        assert.equal(project.maxLevel, 3);
        assert.equal(project.canStart, false);
    }
});

test('exploring farther trades longer trips for compounded yields and rising work', t => {
    const {engine, p, e} = game(t);
    assert.equal(e.startProject('gather-tools'), true);
    assert.equal(e.dispatch('gather'), true);
    engine.advance(14);
    assert.equal(p.food.routes.gather, 1);
    assert.equal(e.actionDefinition('gather').workers, 1);
    close(e.actionDefinition('gather').duration, 12);
    close(e.actionDefinition('gather').reward, 9);
    close(e.projects('food').find(item => item.id === 'gather-tools').work, 18.9);
    assert.equal(e.startProject('gather-tools'), true);
    engine.advance(19);
    assert.equal(p.food.routes.gather, 2);
    close(e.actionDefinition('gather').duration, 14.4);
    close(e.actionDefinition('gather').reward, 13.5);
    assert.equal(e.actionDefinition('hunt').reward, 24);
});

test('bigger game requires current Organization and rounds each successive crew', t => {
 const {p,e}=game(t);
 assert.equal(p.organization.total.toNumber(),0);assert.equal(e.startProject('hunt-tools'),true);e.cancelProject();
 for(const [level,workers] of [[0,3],[1,5],[2,8],[3,12]]){p.food.routes.hunt=level;assert.equal(e.actionDefinition('hunt').workers,workers);assert.equal(e.actionDefinition('hunt').reward,24*2**level);}
 p.food.routes.hunt=1;assert.equal(e.startProject('hunt-tools'),true);e.cancelProject();e.dispatch('gather');assert.equal(e.dispatch('hunt'),false);
 e.recall('gather');p.civ.equipment.hunting=1;
 for(const [level,workers] of [[0,3],[1,5],[2,7],[3,10]]){p.food.routes.hunt=level;assert.equal(e.actionDefinition('hunt').workers,workers);}
 p.civ.improvements.autonomousFood=true;assert.equal(e.actionDefinition('hunt').workers,0);
});

test('both route buyables require held Organization without spending and keep work across reload', t => {
    for (const [id,route] of [['gather-tools','gather'],['hunt-tools','hunt']]) {
        const {engine,p,e} = game(t);
        p.organization.points=p.organization.best = new Decimal(10);
        p.organization.points = new Decimal(2);
        assert.equal(e.projects('food').find(project=>project.id===id).organizationRequired,2);
        assert.equal(e.startProject(id),true);
        assert.equal(p.organization.points.toNumber(),2);
        assert.equal(e.startProject(id),false,'busy starts preserve Organization');
        const paid = createBalanceEngine(engine.exportPlayer()); t.after(paid.dispose);
        paid.player.organization.points = new Decimal(0);
        const resumed = createBalanceEngine(paid.exportPlayer()); t.after(resumed.dispose);
        resumed.advance(14);
        assert.equal(resumed.player.food.routes[route],1,'Existing construction finishes below the new start requirement');
        assert.equal(resumed.player.organization.points.toNumber(),0,'No payment or refund on reload/completion');
        const loaded = createBalanceEngine(engine.exportPlayer()); t.after(loaded.dispose);
        const restored = loaded.session.modRules.civilization;
        assert.equal(loaded.player.organization.points.toNumber(),2);
        assert.equal(loaded.player.civ.project,id);
        loaded.advance(14);
        assert.equal(loaded.player.food.routes[route],1);
        assert.equal(restored.projects('food').find(project=>project.id===id).organizationRequired,3);
        assert.equal(restored.startProject(id),false,'a saved peak cannot satisfy the next held requirement');
        loaded.player.organization.points = new Decimal(2);
        assert.equal(restored.startProject(id),false,'insufficient held Organization');
        assert.equal(loaded.player.organization.points.toNumber(),2);
        loaded.player.organization.points = new Decimal(3);
        assert.equal(restored.startProject(id),true);
        assert.equal(loaded.player.organization.points.toNumber(),3);
        restored.cancelProject();
        assert.equal(loaded.player.organization.points.toNumber(),3,'cancel does not change Organization');
        assert.equal(loaded.player.food.routes[route],1,'cancel does not grant a level');
    }
});

test('larger hunting crews round-trip, retain active contracts and wait safely on repeat', t => {
    const {engine, p, e} = game(t);
    p.points = new Decimal(12);
    p.shelter.homes = 1; p.shelter.points = new Decimal(6);
    p.food.points = new Decimal(50); p.water.points = new Decimal(50);
    p.organization.total=new Decimal(7);p.organization.points=new Decimal(7);
    p.food.routes.hunt = 1;
    p.civ.improvements.overseer = true;
    assert.equal(e.dispatch('hunt'), true);
    assert.equal(p.civ.actions.hunt.workers, 5);
    assert.equal(e.startProject('hunt-tools'), true);
    engine.advance(19);
    assert.equal(p.food.routes.hunt, 2);
    assert.equal(p.civ.actions.hunt.workers, 5);
    assert.equal(p.civ.actions.hunt.reward, 48);
    const codec = engine.session.saveCommands.saveCodec();
    const encoded = codec.encodePlayer(p);
    assert.equal(encoded.ok, true);
    const restored = createBalanceEngine(encoded.text); t.after(restored.dispose);
    assert.equal(restored.player.civ.actions.hunt.workers, 5);
    e.recall('hunt');
    p.points = new Decimal(5);
    assert.equal(e.setRepeat('hunt',1), true);
    engine.advance(1);
    assert.equal(p.civ.actions.hunt.repeat, 1);
    assert.equal(p.civ.actions.hunt.remaining, 0);
    p.points = new Decimal(12);p.food.points=new Decimal(0);
    engine.advance(1);
    assert.equal(p.civ.actions.hunt.workers, 8);
    const plan = e.prestigePreview('craft');
    assert.ok(plan.recalledActions.includes('hunt'));
});


test('Hunt is a permanent Organization-two unlock, independent of Craft and discovery flags', t => {
    const {engine,p,e} = game(t);
    p.points=new Decimal(5);p.organization.points = new Decimal(1); p.organization.best = new Decimal(1);
    p.organization.total = new Decimal(100); p.craft.points = new Decimal(0);
    p.civ.features.hunting = true; p.civ.equipment.hunting = 1;
    assert.equal(e.actionDefinition('hunt').unlocked,false);
    assert.equal(e.dispatch('hunt'),false);
    p.civ.equipment.hunting = 0; p.civ.improvements.crafting = false; p.civ.features.hunting = false;
    p.organization.points = new Decimal(2);
    assert.equal(e.actionDefinition('hunt').unlocked,true);
    assert.equal(e.dispatch('hunt'),true);
    assert.equal(p.civ.actions.hunt.workers,3);
    e.recall('hunt');
    assert.equal(e.startProject('gather-tools'),true);
    assert.equal(p.organization.points.toNumber(),2);
    assert.equal(e.actionDefinition('hunt').unlocked,true);
    const loaded=createBalanceEngine(engine.exportPlayer());t.after(loaded.dispose);
    assert.equal(loaded.session.modRules.civilization.actionDefinition('hunt').unlocked,true);
    assert.equal(loaded.player.craft.points.toNumber(),0);
});


test('Wooden spears compound speed and reduce rounded crews without changing yield or active snapshots', t => {
    const {engine,p,e}=game(t);
    p.points=new Decimal(5);p.food.points=new Decimal(50);p.water.points=new Decimal(50);
    assert.equal(e.dispatch('hunt'),true);
    const snapshot=JSON.stringify(p.civ.actions.hunt);
    for(let copies=1;copies<=3;copies++) {
        p.civ.equipment.hunting=copies;
        const action=e.actionDefinition('hunt');
        assert.equal(action.workers,[3,3,2][copies-1]);
        close(action.duration,40/(1.1**copies));
        close(action.reward,24);
        assert.equal(JSON.stringify(p.civ.actions.hunt),snapshot);
    }
    p.civ.improvements.copper=true;p.civ.equipment.butchery=1;p.food.routes.hunt=1;
    close(e.actionDefinition('hunt').reward,24*2*1.5);
    assert.equal(e.actionDefinition('hunt').workers,3);
    const loaded=createBalanceEngine(engine.exportPlayer());t.after(loaded.dispose);
    assert.equal(JSON.stringify(loaded.player.civ.actions.hunt),snapshot);
    close(loaded.session.modRules.civilization.actionDefinition('hunt').duration,40/(1.1**3));
    e.recall('hunt');p.food.routes.hunt=0;
    assert.equal(e.dispatch('hunt'),true);
    assert.equal(p.civ.actions.hunt.workers,2);
    close(p.civ.actions.hunt.duration,40/(1.1**3));
    close(p.civ.actions.hunt.reward,24*1.5);
});

test('spear crew reduction follows bigger-game rounding, stays at one minimum and gates dispatch',t=>{
 const {engine,p,e}=game(t);p.points=new Decimal(4);
 for(const [route,spears,expected] of [[0,0,3],[0,1,3],[0,2,3],[0,3,2],[1,1,5],[1,2,4],[1,3,3],[2,3,5],[3,3,7],[0,8,1]]){
  p.food.routes.hunt=route;p.civ.equipment.hunting=spears;
  assert.equal(e.actionDefinition('hunt').workers,expected);
  close(e.actionDefinition('hunt').reward,24*2**route);
 }
 p.food.routes.hunt=1;p.civ.equipment.hunting=1;
 assert.equal(e.dispatch('hunt'),false);
 p.civ.equipment.hunting=2;assert.equal(e.dispatch('hunt'),true);
 assert.equal(p.civ.actions.hunt.workers,4);assert.equal(e.supply().availableWorkers,0);
 const loaded=createBalanceEngine(engine.exportPlayer());t.after(loaded.dispose);
 assert.equal(loaded.player.civ.actions.hunt.workers,4);
});
