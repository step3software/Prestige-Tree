const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t, save, migrationMode='prod') {
    const engine = createBalanceEngine(save, {migrationMode});
    t.after(engine.dispose);
    const p = engine.player, D = p.points.constructor, rules = engine.session.modRules.civilization;
    if (!save) {
        p.points = new D(20);
        p.organization.points = new D(20);
        p.money.points = new D(30000);
        p.food.points = new D(100);
        p.water.points = new D(40);
        p.craft.points = new D(100);
        assert.ok(rules.foundSchool('school'));
        for (const id of ['writing','math','science']) {
            p.civ.school[id].knowledge = 40;
        }
    }
    return {p, D, rules, engine, ...p.civ.school};
}
const close = (value, expected) => assert.ok(Math.abs(value-expected)<1e-8, value+' vs '+expected);

test('Only an earned parent reveals the next discovery, including Study previews', t => {
    const {p, rules:r, engine, science:s} = game(t);
    const visible = id => r.scienceView().find(item => item.id === id);
    s.knowledge = 5;
    p.civ.school.study = 35;
    assert.equal(visible('milling'), undefined);
    s.progress.meat = 50000;
    s.progress.fuel = 1000;
    engine.advance(1);
    assert.ok(visible('milling').preview);
    assert.ok(visible('fermentation').preview);
    assert.equal(visible('baking'), undefined);
    s.knowledge = 40;
    assert.equal(visible('baking'), undefined);
    s.progress.grain = 250000;
    engine.advance(1);
    assert.ok(visible('milling').earned);
    assert.match(visible('baking').detail, /Needs Kilns/);
    assert.equal(visible('fermentation').earned, false);
});

test('Preservation opens Beer without Milling and Baking separately enables bread', t => {
    const {p, rules:r, science:s, engine, D} = game(t);
    s.knowledge = 10;
    s.progress.water = 250000;
    engine.advance(1);
    assert.equal(s.earned.fermentation, false);
    Object.assign(s.progress, {meat:50000, fuel:1000});
    engine.advance(1);
    assert.ok(s.earned.fermentation);
    assert.equal(s.earned.milling, false);
    p.civ.fire = 30;
    assert.ok(r.buyUpgrade('vats'));
    assert.equal(r.summary().fermentationLabel, 'Beer');
    assert.ok(r.setCooks(2));
    p.civ.ingredients = {grain:1, meat:0, produce:0};
    engine.advance(1);
    assert.ok(p.civ.ingredients.beer > 0);
    assert.equal(game(t, engine.exportPlayer()).p.civ.fermentationTarget, 'beer');
    s.progress.grain = 250000;
    engine.advance(1);
    assert.ok(r.buyUpgrade('mills'));
    assert.ok(r.toggleBrewing());
    assert.equal(r.summary().fermentationLabel, 'Wine');
    assert.ok(r.toggleBrewing());
    assert.equal(r.summary().fermentationLabel, 'Beer');
    p.food.points = new D(100);
    p.civ.ingredients = {grain:0.01, meat:0, produce:0.99};
    engine.advance(1);
    close(p.civ.ingredients.beer, 0.005);
    close(p.civ.ingredients.flour, 0.005);
    close(p.civ.ingredients.grain, 0);
    s.knowledge = 20;
    Object.assign(s.progress, {flour:250000, fuel:5000, fire:15000, construction:100});
    engine.advance(1);
    assert.ok(s.earned.baking);
    assert.equal(p.civ.fermentationTarget, 'beer');
    assert.ok(r.toggleBrewing());
    assert.equal(r.summary().fermentationLabel, 'Wine');
    assert.ok(r.toggleBrewing());
    p.civ.ingredients = {flatbread:1, grain:0, meat:0, produce:0};
    engine.advance(1);
    assert.ok(p.civ.ingredients.bread > 0);
});

test('Grain grown counts gross harvest including seed, exactly once', t => {
    const {p, rules:r, engine, science:s} = game(t);
    s.progress.grain = 99970;
    p.civ.improvements.farming = true;
    p.civ.field = {elapsed:40, plots:1, plan:[1], irrigated:false, tended:0};
    assert.ok(r.setFarmers(1));
    engine.advance(19);
    assert.equal(s.earned.seeds, false);
    engine.advance(1);
    close(s.progress.grain, 100000);
    assert.ok(s.earned.seeds);
    close(r.summary().seedFactor, 1.1);
    assert.ok(r.prestige('craft'));
    close(p.civ.school.science.progress.grain, 100000);
});

test('Cooks convert stored Meat into persistent Smoked Meat, independent of temperature', t => {
    const {p, rules:r, science:s, engine} = game(t);
    Object.assign(s.progress,{meat:50000, fuel:1000});
    engine.advance(1);
    p.civ.ingredients = {produce:0,meat:1,grain:0};
    p.civ.fire = 25;
    engine.advance(1);
    close(r.fireStatus().tradeValue,0);
    assert.ok(r.setCooks(2));
    const stock = p.food.points.toNumber();
    engine.advance(1);
    close(p.civ.ingredients.smoked,2 / stock);
    close(p.civ.ingredients.meat,1 - 2 / stock);
    assert.ok(r.toggleProcessing('smoke'));
    engine.advance(2);
    close(p.civ.ingredients.smoked,2 / stock);
    assert.ok(r.setCooks(0));
    for (const fire of [0,5,10,20]) {
        p.civ.fire = fire;
        close(r.fireStatus().preservation,0);
        close(r.fireStatus().tradeValue,0);
        close(r.fireStatus().foodWork,0);
    }
    const loaded = game(t,engine.exportPlayer()).p;
    close(loaded.civ.ingredients.smoked,2 / stock);
    assert.ok(loaded.civ.pausedStages.smoke);
});

test('Ranching replaces Hunt, requires Grain and persists assigned workers', t => {
    const {p, rules:r, science:s, engine} = game(t);
    Object.assign(s.progress,{grain:200000, meat:250000});
    engine.advance(1);
    assert.equal(r.dispatch('hunt'), false);
    assert.ok(r.configureRanch('workers',1));
    assert.equal(r.configureRanch('breed','goats'),false);
    engine.advance(1);
    close(p.civ.ranch.herd, 2);
    p.civ.ingredients = {grain:1, produce:0, meat:0};
    p.civ.ranch.herd = 7;
    engine.advance(1);
    close(p.civ.ranch.herd, 7);
    assert.ok(s.progress.livestock > 0 && s.progress.meat > 250000);
    assert.equal(game(t,engine.exportPlayer()).p.civ.ranch.workers,1);
});

test('Calendar entry needs both Solar Calendar and the current Winter', t => {
    const {p, rules:r, science:s, engine} = game(t);
    const festival = p.civ.festival;
    festival.runs = 1;
    Object.assign(festival.levels,{spring:1,summer:1,autumn:1,winter:1});
    const yearVisible = () => r.summary().festival.targets.find(row => row.id === 'year').visible;
    s.knowledge = 29;
    engine.advance(1);
    assert.equal(r.startFestivalChallenge('year'),false);
    assert.equal(yearVisible(),false);
    s.knowledge++;
    engine.advance(1);
    assert.ok(s.earned.solar);
    assert.equal(yearVisible(),true);
    festival.levels.winter = 0;
    assert.equal(r.startFestivalChallenge('year'),false);
    festival.levels.winter = 1;
    assert.ok(r.startFestivalChallenge('year'));
});

test('All six families resolve cross-chain dependencies and unlock Craft projects', t => {
    const {p, rules:r, science:s, engine,D} = game(t);
    s.knowledge = 1000;
    assert.equal(r.buyUpgrade('bronze'),false);
    for (const key of Object.keys(s.progress)) s.progress[key] = 3000000;
    p.civ.festival.runs = 1;
    for (const key of Object.keys(p.civ.festival.levels)) p.civ.festival.levels[key] = 1;
    engine.advance(1);
    assert.equal(new Set(r.scienceView().map(row => row.family)).size,6);
    assert.equal(r.scienceView().filter(row=>row.earned).length,28);
    p.craft.points = new D(1000);
    p.civ.fire = 100;
    assert.ok(r.buyUpgrade('bronze'));
    assert.ok(r.buyUpgrade('bronzeAxes'));
    assert.equal(r.buyUpgrade('bronzeAxes'),false);
    assert.equal(r.buyProject('bronzeAxes'),false);
    assert.ok(r.upgrades('freeTime').some(item=>item.id==='monument'));
    for(const resource of ['food','fire','water','shelter','freeTime']) {
        for(const upgrade of r.upgrades(resource).filter(item=>item.scaling)) assert.match(upgrade.effect,/Currently /);
    }
});

test('Wine uses Berries and Water before Baking, preserves growth and adds trade value', t => {
    const {p, rules:r, science:s, engine, D} = game(t);
    s.knowledge = 10;
    Object.assign(s.progress, {meat:50000, fuel:1000, water:250000});
    engine.advance(1);
    p.civ.fire = 30;
    assert.ok(r.buyUpgrade('vats'));
    assert.ok(r.toggleBrewing());
    assert.ok(r.setCooks(2));
    p.water.points = new D(0);
    engine.advance(1);
    assert.equal(p.civ.ingredients.wine, undefined);
    p.water.points = new D(40);
    const stock = p.food.points.toNumber();
    close(r.summary().tracker.processWater, 12);
    engine.advance(1);
    const share = 2 / stock;
    close(p.civ.ingredients.wine, share);
    close(p.civ.ingredients.produce, 1 - share);
    const facts = r.fireStatus();
    close(facts.foodGrowth, 0.5 * facts.cooking);
    close(facts.tradeValue, 2 * share * facts.cooking);
    close(facts.beerTime, 0);
    const restored = game(t, engine.exportPlayer());
    assert.equal(restored.rules.summary().fermentationLabel, 'Wine');
    close(restored.p.civ.ingredients.wine, share);
});

test('Old fermentation switches migrate once and preserve their selected recipe', t => {
    const {engine, rules:r} = developed(t);
    assert.ok(r.buyUpgrade('vats'));
    for (const brew of [true, false]) {
        const raw = JSON.parse(atob(engine.exportPlayer()));
        delete raw.civ.fermentationTarget;
        raw.civ.brew = brew;
        const restored = game(t, btoa(JSON.stringify(raw)));
        assert.equal(restored.rules.summary().fermentationLabel, brew ? 'Beer' : 'Leavened bread');
        assert.equal(Object.hasOwn(restored.p.civ, 'brew'), false);
        assert.equal(game(t, restored.engine.exportPlayer()).p.civ.fermentationTarget, brew ? 'beer' : 'bread');
    }
});

test('Baking alone enables Flatbread but cannot unlock Leavened bread', t => {
    const {p, rules:r, engine, science:s} = game(t);
    Object.assign(s.progress, {meat:50000, grain:250000, flour:250000, fuel:5000, fire:15000, construction:100});
    engine.advance(1);
    assert.ok(s.earned.baking);
    assert.equal(s.earned.fermentation, false);
    p.civ.fire = 30;
    assert.ok(r.buyUpgrade('ovens'));
    assert.equal(r.buyUpgrade('vats'), false);
    assert.equal(r.summary().processing.some(stage => stage.id === 'vats'), false);
    assert.equal(r.toggleBrewing(), false);
});

test('Stored Grain advances one stage per tick with one shared crew and separate final foods', t => {
    const {p,rules:r,science:s,engine} = game(t);
    for (const key of Object.keys(s.progress)) s.progress[key] = 1000000;
    engine.advance(1);
    p.civ.improvements.farming = true;
    p.civ.fire = 20;
    for (const id of ['mills','ovens','vats']) assert.ok(r.buyUpgrade(id),id);
    p.civ.ingredients = {grain:1,meat:0,produce:0};
    engine.advance(1);
    close(p.civ.ingredients.grain,1);
    assert.ok(r.setCooks(2));
    const stock = p.food.points.toNumber();
    engine.advance(1);
    close(p.civ.ingredients.flour,2 / stock);
    close(s.progress.flour,1000002);
    close(s.progress.flatbread,1000000);
    engine.advance(1);
    close(s.progress.flour,1000003);
    close(s.progress.flatbread,1000001);
    engine.advance(1);
    assert.ok(p.civ.ingredients.bread > 0);
    const bread = p.civ.ingredients.bread;
    assert.ok(r.toggleBrewing());
    assert.ok(r.toggleProcessing('mills'));
    const before = s.progress.flour;
    engine.advance(1);
    close(p.civ.ingredients.bread,bread);
    assert.ok(p.civ.ingredients.beer > 0);
    close(s.progress.flour,before);
    close(Object.values(p.civ.ingredients).reduce((sum,x)=>sum+x),1);
    const loaded = game(t,engine.exportPlayer());
    assert.ok(loaded.p.civ.pausedStages.mills);
    assert.deepEqual(loaded.p.civ.ingredients,p.civ.ingredients);
    assert.ok(r.fireStatus().tradeValue>0);
});

test('Processing shares the crew and fuel, conserves Food and cannot spend missing Water', t => {
    const {p,rules:r,engine,D} = developed(t);
    for (const id of ['mills','ovens','vats']) assert.ok(r.buyUpgrade(id));
    p.civ.ingredients = {produce:0,meat:0.25,grain:0.25,flour:0.25,flatbread:0.25};
    p.food.points = new D(80);
    assert.ok(r.setCooks(4));
    const status = r.summary();
    for (const stage of status.processing) close(stage.quantity,1);
    close(status.tracker.processWater,6);
    close(status.tracker.processFire,1.2);
    engine.advance(1);
    close(p.food.points.toNumber(),80 - status.fire.foodDemand / 60);
    close(p.civ.ingredients.smoked,1/80);
    close(p.civ.ingredients.bread,1/80);
    close(p.civ.ingredients.flour,0.25);
    close(p.civ.ingredients.flatbread,0.25);
    p.civ.fire = 0;
    p.water.points = new D(0);
    const before = {...p.civ.ingredients};
    engine.advance(1);
    for (const id of ['smoked','meat','bread','flatbread']) close(p.civ.ingredients[id],before[id]);
    assert.ok(p.civ.ingredients.flour > before.flour);
});

test('Ranch feed removes only raw Grain and never consumes processed products', t => {
    const {p,rules:r,engine} = developed(t);
    p.civ.ingredients = {produce:0,meat:0,grain:0.5,flour:0.3,smoked:0.2};
    assert.ok(r.configureRanch('workers',1));
    const stock = p.food.points.toNumber();
    const feed = r.summary().ranch.feed / 60;
    assert.ok(feed > 0);
    engine.advance(1);
    close(p.civ.ingredients.grain,(0.5 * stock - feed) / (stock - feed));
    close(p.civ.ingredients.flour,0.3 * stock / (stock - feed));
    close(p.civ.ingredients.smoked,0.2 * stock / (stock - feed));
    p.civ.ingredients = {produce:0,meat:0,grain:0,flour:1};
    close(r.summary().ranch.feed,0);
});

test('Processed Food survives development exports and multi-save round trips without changing live shares', t => {
    const {p, engine} = game(t, undefined, 'dev');
    const codec = engine.session.saveCommands.saveCodec();
    const mix = {produce:0.125, meat:0, grain:0.125, smoked:0.125, flour:0.125,
        flatbread:0.125, bread:0.125, beer:0.125, wine:0.125};
    p.civ.ingredients = {...mix};
    const snapshot = btoa(JSON.stringify(p));
    const saved = codec.encodeCollection({set:'active', active:p, other:p});
    assert.ok(saved.ok, saved.error);
    const loaded = codec.decodeCollection(saved.text);
    assert.ok(loaded.ok, loaded.error);
    for (const slot of ['active','other']) assert.deepEqual(loaded.value[slot].civ.ingredients, mix);
    for (const raw of [snapshot, engine.exportPlayer()]) {
        assert.deepEqual(game(t, raw, 'dev').p.civ.ingredients, mix);
    }
    assert.deepEqual(p.civ.ingredients, mix);
    p.civ.ingredients.retired = 0;
    assert.deepEqual(codec.encodePlayer(p).value.civ.ingredients, mix);
    assert.equal(p.civ.ingredients.retired, 0);
    p.civ.ingredients.wine = 0.25;
    assert.match(codec.encodePlayer(p).error, /Invalid Food composition/);
    p.civ.ingredients.wine = -0.125;
    p.civ.ingredients.beer = 0.375;
    assert.match(codec.encodePlayer(p).error, /Invalid Food composition/);
});

test('Earlier Grain fractions convert once to shares of total Food', t => {
    const raw = JSON.parse(atob(game(t).engine.exportPlayer()));
    raw.civ.ingredients = {produce:0.25,meat:0.25,grain:0.5};
    raw.civ.processing = {flour:0.25,flatbread:0,bread:0.25,beer:0.25};
    delete raw.civ.pausedStages.smoke;
    const restored = game(t,btoa(JSON.stringify(raw)));
    const mix = restored.p.civ.ingredients;
    for (const id of ['grain','flour','bread','beer']) close(mix[id],0.125);
    assert.deepEqual(game(t,restored.engine.exportPlayer()).p.civ.ingredients,mix);
});

test('Historical Science saves retain Knowledge and start new counters at zero', t => {
    const raw = JSON.parse(atob(game(t).engine.exportPlayer()));
    delete raw.civ.school.science.progress;
    raw.civ.school.science.earned = {combustion:true,hydraulics:true,steam:true};
    for (const id of ['processing','ranch','harvests','fermentationTarget']) delete raw.civ[id];
    delete raw.civ.equipment.mills;
    for (const mode of ['dev','prod']) {
        const {science:s} = game(t,btoa(JSON.stringify(raw)),mode);
        assert.equal(s.knowledge,40);
        assert.equal(s.progress.grain,0);
        assert.equal(Object.values(s.earned).some(Boolean),false);
    }
});

const firing = ['fireFoodJars','fireWaterJars','fireClayPipes'];
const working = ['bronzeGranaries','bronzeCisterns','bronzePipes'];

test('High-temperature firing scales only earthenware storage and clay pipe flow with Fire capacity', t => {
    const {p, D, rules:r, engine, science:s} = game(t);
    Object.assign(p.civ.improvements, {crafting:true, clay:true, copper:true, gravity:true});
    Object.assign(p.civ.equipment, {foodJars:2, jars:1, pipes:3, copperPipes:1});
    p.civ.fire = 10;
    for (const id of firing) assert.equal(r.buyUpgrade(id), false);
    Object.assign(s.progress, {fire:15000, construction:100});
    engine.advance(1);
    assert.ok(s.earned.kilns);
    const base = r.summary();
    const water = r.actionDefinition('water').reward;
    const flow = r.supply().passiveProduction.water;
    p.civ.fire = 8;
    p.craft.points = new D(5);
    assert.ok(r.buyUpgrade('fireFoodJars'));
    close(r.summary().storage.food,base.storage.food + 80);
    close(r.summary().storage.water,base.storage.water);
    close(r.supply().passiveProduction.water,flow);
    const partial = game(t,engine.exportPlayer()).p.civ.improvements;
    assert.deepEqual(firing.map(id=>partial[id]),[true,false,false]);
    assert.ok(r.buyUpgrade('fireWaterJars'));
    close(r.summary().storage.water,base.storage.water + 20);
    close(r.supply().passiveProduction.water,flow);
    assert.ok(r.buyUpgrade('fireClayPipes'));
    assert.equal(p.civ.fire, 0);
    assert.equal(p.craft.points.toNumber(), 0);
    for (const id of firing) assert.equal(r.buyUpgrade(id), false);
    function check(bonus) {
        const view = r.summary();
        close(view.storage.food, base.storage.food + 160 * bonus);
        close(view.storage.water, base.storage.water + 40 * bonus);
        close(r.supply().passiveProduction.water, flow + 15 * bonus);
        assert.equal(r.actionDefinition('water').reward, water);
    }
    check(0.5);
    const restored = game(t,engine.exportPlayer());
    for (const id of firing) assert.ok(restored.p.civ.improvements[id]);
    p.shelter.homes = 3;
    check(0.65);
    p.civ.improvements.hearth = true;
    check(0.8);
    s.knowledge = 125;
    Object.assign(s.progress, {fire:50000, water:1000000});
    engine.advance(1);
    assert.ok(s.earned.glazing);
    check(1.6);
});

test('legacy bundles grant every corresponding equipment upgrade', t => {
    const {p,engine,science:s} = game(t);
    s.knowledge = 500;
    for (const key of Object.keys(s.progress)) s.progress[key] = 3000000;
    engine.advance(1);
    p.civ.improvements.bronze = true;
    const raw = JSON.parse(atob(engine.exportPlayer()));
    for (const id of [...firing,...working]) delete raw.civ.improvements[id];
    for (const mode of ['dev','prod']) {
        for (const highFiring of [true,false]) {
            Object.assign(raw.civ.improvements,{highFiring,bronzeWorking:!highFiring});
            const upgrades = game(t,btoa(JSON.stringify(raw)),mode).p.civ.improvements;
            for (const id of firing) assert.equal(upgrades[id],highFiring);
            for (const id of working) assert.equal(upgrades[id],!highFiring);
            assert.equal('highFiring' in upgrades || 'bronzeWorking' in upgrades,false);
        }
    }
});

test('retired vessel purchases grant all firing upgrades and leave unrelated queued work intact', t => {
    const {engine, science:s} = game(t);
    Object.assign(s.progress, {fire:15000, construction:100});
    engine.advance(1);
    const raw = JSON.parse(atob(engine.exportPlayer()));
    for (const id of firing) delete raw.civ.improvements[id];
    Object.assign(raw.civ.equipment, {firedFood:0, firedWater:0, glazedFood:0, glazedWater:0});
    for (const mode of ['prod', 'dev']) {
        const load = () => game(t,btoa(JSON.stringify(raw)),mode).p.civ;
        for (const id of firing) assert.equal(load().improvements[id],false);
        raw.civ.equipment.firedFood = 1;
        for (const id of firing) assert.equal(load().improvements[id],true);
        raw.civ.equipment.firedFood = 0;
        Object.assign(raw.civ.improvements,{workQueue:true, crafting:true});
        Object.assign(raw.civ,{project:'firedWater', projectWork:3, projectRequiredWork:16, projectQueue:['firedFood','digging']});
        const civ = load();
        for (const id of firing) assert.equal(civ.improvements[id],true);
        assert.equal(civ.project,'');
        assert.equal(civ.projectQueue.join(),'digging');
        assert.equal(Object.hasOwn(civ.equipment,'firedFood'),false);
        Object.assign(raw.civ,{project:'', projectWork:0, projectRequiredWork:0, projectQueue:[]});
    }
});

test('Bronze working scales copper storage and pipes with metal builds until subject prestige', t => {
    const {p, D, rules:r, engine, science:s} = game(t);
    s.knowledge = 500;
    for (const key of Object.keys(s.progress)) s.progress[key] = 3000000;
    s.progress.metal = 750;
    s.progress.bronzeTools = 745;
    engine.advance(1);
    assert.ok(s.earned.alloying);
    for (const id of working) assert.equal(r.buyUpgrade(id),false);
    p.civ.fire = 60;
    assert.ok(r.buyUpgrade('bronze'));
    Object.assign(p.civ.improvements,{crafting:true, clay:true, copper:true, gravity:true, workQueue:true});
    Object.assign(p.civ.equipment,{foodJars:3, jars:3, pipes:3, foodBaskets:3, 'water-storage':3,
        copperFoodVessels:1, copperWaterVessels:2, copperPipes:2});
    const base = r.summary().storage;
    const hauling = r.actionDefinition('water').reward;
    const flow = r.supply().passiveProduction.water;
    assert.ok(r.queueProject('copperPipes'));
    assert.ok(r.buyUpgrade('bronzePipes'));
    close(r.summary().storage.food,base.food);
    close(r.summary().storage.water,base.water);
    close(r.supply().passiveProduction.water,flow + 20 * 0.2 * Math.sqrt(150));
    assert.ok(r.buyUpgrade('bronzeCisterns'));
    close(r.summary().storage.food,base.food);
    close(r.summary().storage.water,base.water + 120 * 0.2 * Math.sqrt(150));
    assert.ok(r.buyUpgrade('bronzeGranaries'));
    assert.equal(p.craft.points.toNumber(),0);
    assert.equal(p.civ.fire,0);
    for (const id of working) assert.equal(r.buyUpgrade(id),false);
    assert.equal(r.summary().construction.queue[0],'Bronze pipes');
    function check(bonus) {
        const storage = r.summary().storage;
        close(storage.food, base.food + 120 * bonus);
        close(storage.water, base.water + 120 * bonus);
        close(r.supply().passiveProduction.water, flow + 20 * bonus);
        assert.equal(r.actionDefinition('water').reward, hauling);
    }
    check(0.2 * Math.sqrt(150));
    assert.ok(r.removeQueuedProject(0));
    p.craft.points = new D(10);
    p.civ.fire = 5;
    assert.ok(r.startProject('copperAxes'));
    engine.advance(20);
    assert.equal(s.progress.metal,755);
    assert.ok(s.earned.annealing);
    check(0.4 * Math.sqrt(151));
    assert.equal(r.projects('water').find(item=>item.id==='copperPipes').name,'Tempered bronze pipes');
    const loaded = game(t,engine.exportPlayer());
    close(loaded.rules.summary().storage.food,r.summary().storage.food);
    assert.ok(r.prestige('craft'));
    assert.equal(s.progress.metal,755);
    p.civ.school.study = 1;
    assert.ok(r.prestigeSubject('science'));
    assert.equal(s.progress.metal,0);
    assert.equal(s.earned.annealing,true);
});

function developed(t) {
    const state = game(t);
    const {p, D, science, engine} = state;
    science.knowledge = 1000;
    for (const key of Object.keys(science.progress)) science.progress[key] = 3000000;
    engine.advance(1);
    Object.assign(p.civ.improvements,{crafting:true,clay:true,copper:true,farming:true,gravity:true});
    p.craft.points = new D(2000);
    p.civ.fire = 500;
    return state;
}

test('Charcoal strengthens cold fires only and lining moves the burnout threshold', t => {
    const {p,rules:r} = developed(t);
    p.shelter.homes=40;
    assert.ok(r.buyUpgrade('pits'));
    assert.ok(r.buyUpgrade('firebricks'));
    assert.ok(r.buyUpgrade('insulation'));
    p.civ.fire=0;
    close(r.fireStatus().tenderBase,0.5+0.1*Math.sqrt(50));
    p.civ.fire=50;
    close(r.fireStatus().tenderBase,2);
    close(r.fireStatus().burnout,2500/60+0.035*12**2);
    assert.equal(r.projects('fire').some(item=>item.id==='pits'),false);
});

test('Housing upgrades use houses built, house type and held Organization, including after reload', t => {
    const {p,science:s,rules:r,engine,D} = developed(t);
    s.progress.houses=250;
    p.organization.points=new D(25);
    p.civ.improvements.masonry=true;
    Object.assign(p.civ.equipment,{longhouse:1,roundhouse:1,domus:1});
    assert.equal(r.buyUpgrade('courtyards'),false);
    assert.ok(r.buyUpgrade('storeys'));
    close(r.summary().housing,62);
    assert.ok(r.buyUpgrade('courtyards'));
    close(r.summary().housing,79);
    assert.ok(r.buyUpgrade('districts'));
    close(r.summary().housing,94);
    assert.ok(r.buyUpgrade('foundations'));
    close(r.summary().tracker.toolSpeed,1+0.15*Math.sqrt(3));
    close(game(t,engine.exportPlayer()).rules.summary().housing,94);
    assert.ok(r.startProject('longhouse'));
    close(r.summary().housing,2+Math.floor(77*(1+0.04*Math.sqrt(24))));
});

test('Copper builds grant only the highest learned metal XP and molds scale future equipment work', t => {
    const {p,science:s,rules:r,engine} = developed(t);
    s.progress.metal=100;
    assert.equal(r.buyUpgrade('molds'),false);
    assert.ok(r.buyUpgrade('castMetal'));
    assert.ok(r.buyUpgrade('molds'));
    p.civ.equipment.copperAxes=1;
    close(r.projects('shelter').find(x=>x.id==='copperAxes').work,15);
    assert.ok(r.startProject('copperAxes'));
    engine.advance(10);
    close(s.progress.metal,103);
    p.civ.fire=100;
    assert.ok(r.buyUpgrade('iron'));
    assert.ok(r.startProject('copperAxes'));
    engine.advance(10);
    close(s.progress.metal,115);
    close(s.progress.bronzeTools,3000012);
});

test('Spring fittings multiply only base flow, Monuments multiply Time and tool bonuses use existing levels', t => {
    const {p,rules:r,science:s} = developed(t);
    for(const id of ['refined','bronze','annealed','iron']) assert.ok(r.buyUpgrade(id),id);
    const base=r.supply().passiveProduction.water;
    Object.assign(p.civ.equipment,{pipes:3,copperPipes:3,bellows:1,copperAxes:1,sickles:1,butchery:1});
    assert.ok(r.buyUpgrade('fittings'));
    close(r.supply().passiveProduction.water,base*1.9+45);
    s.progress.construction=1600;
    const time=r.summary().festival.rate;
    assert.ok(time>0);
    assert.ok(r.buyUpgrade('monument'));
    close(r.summary().festival.rate,time*2);
    const meat=r.summary().ranch.meat;
    for(const id of ['bronzeKnives','bronzeAxes','bronzeSickles','bronzeBellows','ironAxes','ironSickles','ironBellows']) assert.ok(r.buyUpgrade(id),id);
    close(r.summary().ranch.meat,meat*1.25);
    close(r.summary().tracker.axeSpeed,2**1.5);
    close(r.summary().tracker.toolSpeed,1.1);
    close(r.fireStatus().bellowsFactor,(1.5+0.05*Math.sqrt(10))*1.1);
    p.civ.field={elapsed:40,plots:1,plan:[1],irrigated:false,tended:0};
    assert.ok(r.setFarmers(1));
    close(r.summary().field.speed,1.25*1.1/0.75);
});

test('Grazing and breed specializations scale with active plots and births', t => {
    const {p,rules:r,science:s} = developed(t);
    s.progress.livestock=10000;
    p.civ.equipment.hunting=3;
    p.civ.field={elapsed:15,plots:4,plan:[1,1,1,1],irrigated:false,tended:0};
    assert.ok(r.buyUpgrade('pastures'));
    assert.ok(r.configureRanch('workers',1));
    close(r.summary().ranch.capacity,60);
    close(r.summary().ranch.meat,24);
    assert.ok(r.configureRanch('breed','goats'));
    close(r.summary().ranch.demand,0.2);
});

test('Retired Science levels and paid work convert once without blocking other orders', t => {
    const {p,engine,science:s} = developed(t);
    s.progress.metal=10;
    p.civ.improvements.workQueue=true;
    const raw=JSON.parse(atob(engine.exportPlayer()));
    Object.assign(raw.civ.equipment,{pits:2,foundations:0,storeys:1});
    Object.assign(raw.civ,{project:'foundations',projectWork:2,projectRequiredWork:16,projectQueue:['pits','digging']});
    delete raw.civ.pausedStages;
    for (const mode of ['dev','prod']) {
        const loaded=game(t,btoa(JSON.stringify(raw)),mode);
        const civ=loaded.p.civ;
        assert.ok(civ.improvements.pits && civ.improvements.foundations && civ.improvements.storeys);
        assert.equal(civ.project,'');
        assert.equal(civ.projectQueue.join(),'digging');
        assert.equal(civ.pausedStages.mills,false);
        assert.equal(game(t,loaded.engine.exportPlayer(),mode).science.progress.metal,50);
    }
});

test('Each final Grain stage adds its own effects and retains base Grain efficiency', t => {
    const {p, rules:r} = developed(t);
    p.civ.ingredients={produce:0,meat:0,grain:1};
    p.civ.fire = 10;
    assert.ok(r.setCooks(1));
    for(const [stage,growth,trade] of [['flour',0,0.25],['flatbread',0.25,0.5],['bread',0.5,1],['beer',0,2]]) {
        p.civ.ingredients = {grain:0,meat:0,produce:0,[stage]:1};
        const f = r.fireStatus();
        close(f.quality,1.2);
        close(f.efficiency,0.1);
        close(f.foodGrowth,0.2*growth);
        close(f.beerTime,stage==='beer'?0.1:0);
        close(f.tradeValue,0.2*trade);
    }
});

test('Each metal milestone waits for its own XP goal', t => {
    const {science:s,engine} = game(t);
    s.knowledge=1000;
    for(const key of Object.keys(s.progress)) s.progress[key]=3000000;
    s.progress.bronzeTools=0;
    for(const [discovery,counter,goal] of [['casting','metal',100],['alloying','metal',450],
        ['annealing','bronzeTools',750],['ironworking','metal',1800]]) {
        s.progress[counter]=goal-1;
        engine.advance(1);
        assert.equal(s.earned[discovery],false);
        s.progress[counter]=goal;
        engine.advance(1);
        assert.equal(s.earned[discovery],true);
    }
});
