const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
const previous=require('../fixtures/food-storage-parent-v094.json');

function game(t,encoded,mode='prod') {
    const engine=createBalanceEngine(encoded,{migrationMode:mode});t.after(engine.dispose);
    const p=engine.player;
    return {engine,p,e:engine.session.modRules.civilization,D:p.points.constructor};
}
function finish(g,id) {
    assert.equal(g.e.startProject(id),true,id);
    for(let tick=0;g.p.civ.project && tick<1000;tick++)g.engine.advance(1);
    assert.equal(g.p.civ.project,'',id+' completes');
}
function funded(t) {
    const g=game(t),{p,e,D}=g;
    p.organization.points=new D(4);p.organization.best=new D(4);p.craft.points=new D(100);
    p.food.points=new D(50);p.water.points=new D(50);p.civ.fire=10;
    assert.equal(e.buyUpgrade('crafting'),true);
    return g;
}

test('Food containers double their bonuses while base storage, hearths and saved stocks stay unchanged',t=>{
    const {engine,p,e,D}=funded(t);
    assert.equal(e.supply().storage.food,100);
    p.civ.improvements.clay=true;p.civ.improvements.hearth=true;
    p.civ.equipment.foodBaskets=3;p.civ.equipment.foodJars=3;p.points=new D(25);p.civ.fire=0;
    assert.equal(e.supply().storage.food,560,'100 base + 120 baskets + 240 jars + 100 hearths');
    assert.equal(e.supply().hearth.foodStorage,100);
    assert.equal(e.supply().passiveProduction.food,0,'Storage does not multiply hearth income');
    const food=p.food.points.toString(),water=p.water.points.toString();
    const restored=game(t,engine.exportPlayer());
    assert.equal(restored.e.supply().storage.food,560);
    assert.equal(restored.p.food.points.toString(),food);
    assert.equal(restored.p.water.points.toString(),water);
});

test('Food containers add completed capacity through three woven and three earthenware copies',t=>{
    const g=funded(t),{p,e,engine}=g;
    const originalWater=e.actionDefinition('water').reward;
    const craft=p.craft.points.toNumber();
    for(let copy=1;copy<=3;copy++) {
        assert.equal(e.supply().storage.food,100+40*(copy-1));
        assert.equal(e.startProject('foodBaskets'),true);
        assert.equal(e.supply().storage.food,100+40*(copy-1),'work in progress adds no capacity');
        for(let tick=0;p.civ.project&&tick<1000;tick++)engine.advance(1);
        assert.equal(e.supply().storage.food,100+40*copy);
    }
    assert.equal(p.craft.points.toNumber(),craft-3,'three woven copies each cost one Craft');
    assert.equal(e.startProject('foodBaskets'),false);
    const locked=e.projects('food').find(project=>project.id==='foodBaskets');
    assert.equal(locked.available,false);assert.equal(locked.completed,true);assert.equal(locked.level,3);
    p.civ.fire=20;assert.equal(e.buyUpgrade('clay'),true);p.civ.fire=10;assert.equal(e.supply().storage.food,220);
    const clayCraft=p.craft.points.toNumber();
    for(let copy=1;copy<=3;copy++) {
        const project=e.projects('food').find(item=>item.id==='foodJars');
        assert.equal(project.craftCost,2);assert.equal(project.fireCost,2);
        finish(g,'foodJars');assert.equal(e.supply().storage.food,220+80*copy);
    }
    assert.equal(p.craft.points.toNumber(),clayCraft-6);
    assert.equal(e.startProject('foodJars'),false);assert.equal(e.supply().storage.water,50);
    assert.equal(e.actionDefinition('water').reward,originalWater);
    const restored=game(t,engine.exportPlayer());assert.equal(restored.e.supply().storage.food,460);
    assert.equal(restored.p.civ.equipment.foodBaskets,3);assert.equal(restored.p.civ.equipment.foodJars,3);
});

test('Food jars guard predecessor, Fire access and payment; canceled work does not add storage',t=>{
    const g=funded(t),{p,e,D,engine}=g;p.civ.fire=20;assert.equal(e.buyUpgrade('clay'),true);
    assert.equal(e.startProject('foodJars'),false);
    assert.equal(e.equipmentProjects(true).find(item=>item.id==='foodBaskets').tierCounts.includes('Earthenware'),false);
    p.civ.equipment.foodBaskets=3;p.organization.points=new D(2);p.organization.best=new D(2);
    const locked=e.projects('food').find(item=>item.id==='foodBaskets');
    assert.equal(locked.completed,true);assert.equal(locked.available,false);
    assert.equal(e.startProject('foodJars'),false);
    p.organization.points=p.organization.best=new D(4);p.civ.fire=0;
    const before=engine.exportPlayer();assert.equal(e.startProject('foodJars'),false);assert.equal(engine.exportPlayer(),before);
    p.civ.fire=3;const craft=p.craft.points.toNumber();
    assert.equal(e.startProject('foodJars'),true);assert.equal(p.civ.fire,1);assert.equal(p.craft.points.toNumber(),craft-2);
    assert.equal(e.startProject('foodJars'),false);e.cancelProject();
    assert.equal(e.supply().storage.food,220);assert.equal(p.civ.equipment.foodJars,0);
    assert.equal(p.civ.fire,1);assert.equal(p.craft.points.toNumber(),craft-2);
});

test('Copper vessels add separate storage only after completion and retain paid work on reload', t => {
    for (const [resource, id, basket, jar, base, bonus] of [
        ['food', 'copperFoodVessels', 'foodBaskets', 'foodJars', 460, 120],
        ['water', 'copperWaterVessels', 'water-storage', 'jars', 230, 60],
    ]) {
        const {engine, p, e, D} = funded(t);
        p.civ.improvements.clay = true;
        p.civ.equipment[basket] = 3;
        p.civ.equipment[jar] = 3;
        const other = resource === 'food' ? 'water' : 'food';
        const otherCapacity = e.supply().storage[other], load = e.actionDefinition('water').reward;
        assert.equal(e.startProject(id), false, 'Copper working is required');
        assert.ok(e.node(resource).projects.some(item => item.id === jar && item.completed));
        p.civ.improvements.copper = true;
        p.civ.equipment[jar] = 2;
        assert.equal(e.startProject(id), false, 'every Clay copy must finish first');
        p.civ.equipment[jar] = 3;
        p.organization.points = new D(2);
        assert.equal(e.startProject(id), false, 'Fire is required');
        p.organization.points = new D(4);
        assert.equal(e.supply().storage[resource], base);
        assert.equal(e.startProject(id), true);
        assert.equal(e.supply().storage[resource], base);
        engine.advance(1);
        const paid = p.civ.projectRequiredWork, craft = p.craft.points.toNumber();
        const loaded = game(t, engine.exportPlayer());
        assert.equal(loaded.p.civ.project, id);
        assert.equal(loaded.p.civ.projectRequiredWork, paid);
        loaded.p.civ.projectWork = paid - 1;
        if (resource === 'water') assert.equal(loaded.e.dispatch('water'), true);
        loaded.engine.advance(1);
        assert.equal(loaded.p.craft.points.toNumber(), craft);
        assert.equal(loaded.e.supply().storage[resource], base + bonus);
        assert.equal(loaded.e.supply().storage[other], otherCapacity);
        assert.equal(loaded.e.actionDefinition('water').reward, load + (resource === 'water' ? 60 : 0));
        if (resource === 'water') {
            assert.equal(loaded.p.civ.actions.water.reward, load, 'the paid trip keeps its pre-Copper load');
            loaded.p.civ.fire = 3;
            finish(loaded, id);
            assert.equal(loaded.e.supply().storage.water, base + 2 * bonus);
            assert.equal(loaded.e.actionDefinition('water').reward, load + 60, 'later vessels only add storage');
        }

        loaded.p.civ.trade.runs = 1;
        loaded.p.civ.trade.unlocks.retention = true;
        loaded.p.civ.trade.active.retention = 1;
        assert.equal(loaded.e.prestige('craft'), true);
        assert.equal(loaded.p.civ.equipment[id], 1, 'retention protects the Copper tier independently');
    }
});

test('the actual old 0.94 save gains zero Food counters without changing paid work, stocks or trips',t=>{
    const old=JSON.parse(atob(previous.encoded));
    assert.equal(Object.hasOwn(old.civ.equipment,'foodBaskets'),false);
    for(const mode of ['dev','prod']) {
        const {engine,p}=game(t,previous.encoded,mode);
        assert.equal(p.civ.equipment.foodBaskets,0);assert.equal(p.civ.equipment.foodJars,0);
        assert.equal(p.civ.equipment.copperFoodVessels,0);assert.equal(p.civ.equipment.copperWaterVessels,0);
        for(const id of ['food','water','craft','organization'])assert.equal(p[id].points.toString(),String(old[id].points),mode+' '+id);
        for(const key of ['project','projectWork','projectTier','projectRequiredWork'])assert.equal(p.civ[key],old.civ[key],mode+' '+key);
        const expected={...old.civ.actions.hunt};delete expected.cookingBonus;assert.deepEqual(p.civ.actions.hunt,expected);
        const encoded=engine.exportPlayer(),restored=game(t,encoded,mode);
        assert.equal(restored.engine.exportPlayer(),encoded);
    }
});

test('malformed new counters reject atomically and hearth storage remains additive',t=>{
    const {engine,p,e,D}=funded(t),before=engine.exportPlayer();
    for(const id of ['foodBaskets','foodJars','copperFoodVessels','copperWaterVessels'])for(const value of [-1,0.5,'invalid',null]) {
        const raw=JSON.parse(atob(before));raw.civ.equipment[id]=value;
        assert.equal(engine.session.loadPlayer(btoa(JSON.stringify(raw))).ok,false,id+' '+value);
        assert.equal(engine.exportPlayer(),before);
    }
    p.civ.equipment.foodBaskets=3;p.civ.equipment.foodJars=3;p.civ.improvements.clay=true;
    p.civ.improvements.hearth=true;p.points=new D(10);p.civ.fire=0;
    assert.equal(e.supply().storage.food,510,'physical containers and hearth storage add together');
});
