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
    assert.equal(visible('baking'), undefined);
    s.knowledge = 40;
    assert.equal(visible('baking'), undefined);
    s.progress.grain = 250000;
    engine.advance(1);
    assert.ok(visible('milling').earned);
    assert.match(visible('baking').detail, /Needs Kilns/);
    assert.equal(visible('fermentation'), undefined);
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

test('Smoking peaks at ten Fire and doubles its bonus for trade', t => {
    const {p, rules:r, science:s, engine} = game(t);
    Object.assign(s.progress,{meat:50000, fuel:1000});
    engine.advance(1);
    for (const [fire, bonus] of [[0,0],[5,0.1],[10,0.2],[20,0]]) {
        p.civ.fire = fire;
        close(r.fireStatus().quality, 1 + bonus);
        close(r.fireStatus().caravanQuality, 1 + 2 * bonus);
    }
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
    s.knowledge = 29;
    engine.advance(1);
    assert.equal(r.startFestivalChallenge('year'),false);
    s.knowledge++;
    engine.advance(1);
    assert.ok(s.earned.solar);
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
    assert.ok(r.buyProject('bronzeValves'));
    engine.advance(60);
    assert.equal(p.civ.equipment.bronzeValves,1);
    assert.equal(s.progress.bronzeTools,3000001);
});

test('Processing applies once to fresh Grain and switches only future batches to Beer', t => {
    const {p,rules:r,science:s,engine} = game(t);
    for (const key of Object.keys(s.progress)) s.progress[key] = 1000000;
    engine.advance(1);
    p.civ.improvements.farming = true;
    Object.assign(p.civ.equipment,{mills:5,ovens:5,vats:5});
    p.civ.fire = 10;
    const harvest = () => {
        p.civ.field = {elapsed:40,plots:1,plan:[1],irrigated:false,tended:0};
        assert.ok(r.setFarmers(1));
        engine.advance(20);
    };
    harvest();
    close(p.civ.processing.bread,1);
    close(s.progress.flour,1000025);
    close(s.progress.flatbread,1000025);
    assert.ok(r.toggleBrewing());
    harvest();
    assert.ok(p.civ.processing.bread>0 && p.civ.processing.beer>0);
    close(p.civ.processing.beer+p.civ.processing.bread,1);
    assert.ok(r.fireStatus().caravanQuality>r.fireStatus().quality);
    close(game(t,engine.exportPlayer()).p.civ.processing.bread,p.civ.processing.bread);
});

test('Historical Science saves retain Knowledge and start new counters at zero', t => {
    const raw = JSON.parse(atob(game(t).engine.exportPlayer()));
    delete raw.civ.school.science.progress;
    raw.civ.school.science.earned = {combustion:true,hydraulics:true,steam:true};
    for (const id of ['processing','ranch','harvests','brew']) delete raw.civ[id];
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
    s.progress.metal = 150;
    s.progress.bronzeTools = 149;
    engine.advance(1);
    assert.ok(s.earned.alloying);
    for (const id of working) assert.equal(r.buyUpgrade(id),false);
    p.civ.fire = 60;
    assert.ok(r.buyUpgrade('bronze'));
    Object.assign(p.civ.improvements,{crafting:true, clay:true, copper:true, gravity:true, workQueue:true});
    Object.assign(p.civ.equipment,{foodJars:3, jars:3, pipes:3, foodBaskets:3, 'water-storage':3,
        copperFoodVessels:1, copperWaterVessels:2, copperPipes:2, bronzeValves:1});
    const base = r.summary().storage;
    const hauling = r.actionDefinition('water').reward;
    const flow = r.supply().passiveProduction.water;
    assert.ok(r.queueProject('copperPipes'));
    assert.ok(r.buyUpgrade('bronzePipes'));
    close(r.summary().storage.food,base.food);
    close(r.summary().storage.water,base.water);
    close(r.supply().passiveProduction.water,flow + 25 * 0.2 * Math.sqrt(150));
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
        close(r.supply().passiveProduction.water, flow + 20 * bonus * 1.25);
        assert.equal(r.actionDefinition('water').reward, hauling);
    }
    check(0.2 * Math.sqrt(150));
    assert.ok(r.removeQueuedProject(0));
    p.craft.points = new D(10);
    assert.ok(r.startProject('bronzeAxes'));
    engine.advance(20);
    assert.equal(s.progress.metal,151);
    assert.ok(s.earned.annealing);
    check(0.4 * Math.sqrt(151));
    assert.equal(r.projects('water').find(item=>item.id==='copperPipes').name,'Tempered bronze pipes');
    const loaded = game(t,engine.exportPlayer());
    close(loaded.rules.summary().storage.food,r.summary().storage.food);
    assert.ok(r.prestige('craft'));
    assert.equal(s.progress.metal,151);
    p.civ.school.study = 1;
    assert.ok(r.prestigeSubject('science'));
    assert.equal(s.progress.metal,0);
    assert.equal(s.earned.annealing,true);
});
