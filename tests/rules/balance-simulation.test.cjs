const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
const {createPolicy,strategies}=require('../../scripts/balance/policy.cjs');
const {simulate}=require('../../scripts/balance/simulate.cjs');
const {compareReference,markdown}=require('../../scripts/balance/report.cjs');
const {createRuntime}=require('../support/game-runtime.cjs');

test('active and regular policies finish both Copper storage stacks with fixed and rough parity', t => {
 const {createCopperStoragePolicy}=require('../../scripts/balance/policy.cjs');
 const {roughSchedule}=require('../../scripts/balance/rough.cjs');
 const seed=createBalanceEngine();t.after(seed.dispose);
 const p=seed.player,D=p.points.constructor;
 // Constructed Copper-working checkpoint, with one Clay copy still due in each stack.
 p.organization.points=new D(10);p.points=new D(12);
 p.food.points=p.water.points=new D(1000);p.craft.points=new D(10);
 for (const id of ['crafting','clay','copper']) p.civ.improvements[id]=true;
 Object.assign(p.civ.equipment,{foodBaskets:3,'water-storage':3,foodJars:2,jars:2,roofs:3,bricks:3});
 p.shelter.homes=9;p.shelter.points=new D(47);p.civ.fire=28;p.civ.fireTenders=3;
 const start=seed.exportPlayer();
 for (const cadence of [5,20]) {
  const completion=[];
  for (const mode of ['fixed','rough']) {
   const engine=createBalanceEngine(start);t.after(engine.dispose);
   const policy=createCopperStoragePolicy(engine);
   const complete=()=>engine.player.civ.equipment.copperFoodVessels===1&&engine.player.civ.equipment.copperWaterVessels===1;
   let time=0;
   while (time<360&&!complete()) {
    if (time%cadence===0) policy.act();
    const scheduled=mode==='fixed'?1:roughSchedule(engine,{decisionSeconds:cadence},null,cadence).stepSeconds;
    const step=Math.min(scheduled,cadence-time%cadence,360-time);
    engine.advance(step);time+=step;
   }
   assert.ok(complete(),'Both Copper storage purchases complete within the bounded section');
   assert.deepEqual(engine.session.modRules.civilization.supply().storage,{food:580,water:290});
   assert.equal(engine.player.craft.points.toNumber(),0);
   completion.push(time);
  }
  assert.ok(Math.abs(completion[0]-completion[1])<=cadence);
  console.log(`Copper storage at a ${cadence}s decision cadence: fixed ${completion[0]}s / rough ${completion[1]}s.`);
 }
});

test('three funded equipment slots support a legal 19-to-20 Organization prestige', t => {
 const seed=createBalanceEngine();t.after(seed.dispose);
 const p=seed.player,D=p.points.constructor,e=seed.session.modRules.civilization;
 p.organization.points=new D(10);
 p.money.points=new D(1000);
 assert.equal(e.buyUpgrade('supply-slots'),true);
 assert.equal(e.prestige('money',{slots:3}),true);
 // Construct the late checkpoint after rebuilding with the funded cap and materials.
 p.organization.points=new D(19);
 p.points=new D(75);
 p.shelter.homes=18;
 p.shelter.points=new D(92);
 p.civ.equipment.roofs=p.civ.equipment.bricks=6;
 p.civ.improvements.crafting=p.civ.improvements.clay=true;
 p.food.points=p.water.points=new D(100);
 const engine=createBalanceEngine(seed.exportPlayer());t.after(engine.dispose);
 const rules=engine.session.modRules.civilization;
 assert.equal(rules.resourceAvailable('math'),false);
 assert.equal(rules.prestige('organization'),false);
 engine.advance(12);
 assert.ok(engine.player.points.gte(76));
 assert.equal(rules.prestige('organization'),true);
 assert.equal(rules.resourceAvailable('math'),true);
});

test('School section completes a paid class and converts its first Study', t => {
 const {createSchoolPolicy}=require('../../scripts/balance/policy.cjs');
 const {sections}=require('../../scripts/balance/sections.cjs');
 const {roughSchedule}=require('../../scripts/balance/rough.cjs');
 const schoolComplete=sections.find(section=>section.id==='school-study');
 const seed=createBalanceEngine();t.after(seed.dispose);
 const p=seed.player,D=p.points.constructor;
 // Constructed post-unlock settlement skips prior earning except one caravan and five Time.
 p.organization.points=new D(20);
 p.points=new D(12);
 p.food.points=new D(100);
 p.water.points=new D(100);
 p.money.points=new D(21095);
 p.freeTime.points=new D(4995);
 const start=seed.exportPlayer();
 for (const cadence of [5,20]) {
  const completion=[];
  for (const mode of ['fixed','rough']) {
   const engine=createBalanceEngine(start);t.after(engine.dispose);
   const policy=createSchoolPolicy(engine);
   let time=0;
   while(time<120) {
    if(time%cadence===0)policy.act();
    if(schoolComplete.test(engine.player))break;
    const scheduledStep=mode==='fixed' ? 1 : roughSchedule(engine,{decisionSeconds:cadence},null,cadence).stepSeconds;
    const step=Math.min(scheduledStep,cadence-time%cadence,120-time);
    engine.advance(step);
    time+=step;
   }
   assert.ok(schoolComplete.test(engine.player),'School pays Study within the bounded section');
   assert.equal(engine.player.money.points.toNumber(),0);
   assert.equal(engine.player.civ.school.study,5);
   assert.equal(engine.session.modRules.civilization.prestigeSubject('math'),true);
   assert.equal(engine.player.civ.school.math.knowledge,5);
   completion.push(time);
  }
  assert.equal(completion[0],completion[1]);
  console.log(`School section at a ${cadence}s decision cadence: fixed ${completion[0]}s / rough ${completion[1]}s.`);
 }
});

test('active and regular checks complete each final route level then respect the shared cap', t => {
 // Constructed section skips the prefix: held MS10, two levels of both routes,
 // full founding stores. This measures final construction, not prefix pacing.
 for (const cadence of [5, 20]) {
  const seed=createBalanceEngine();t.after(seed.dispose);
  const p=seed.player,D=p.points.constructor;
  p.organization.points=p.organization.best=new D(10);
  p.food.routes.gather=p.food.routes.hunt=2;
  p.food.points=p.water.points=new D(100);
  const engine=createBalanceEngine(seed.exportPlayer());t.after(engine.dispose);
  const e=engine.session.modRules.civilization;
  let time=0;
  for (;time<120;time+=cadence) {
   for (const id of ['gather-tools','hunt-tools']) e.startProject(id);
   engine.advance(cadence);
   if (engine.player.food.routes.gather===3&&engine.player.food.routes.hunt===3) break;
  }
  assert.ok(time<120,'Both final route levels complete within the bounded section');
  assert.equal(e.canStartProject('gather-tools'),false);
  assert.equal(e.canStartProject('hunt-tools'),false);
  assert.equal(engine.player.organization.points.toNumber(),10);
 }
});

test('Copper pipe section completes through active and regular policies with matched fixed/rough observations', t => {
 // Constructed section skips the prefix: MS10, Copper knowledge, three clay
 // pipes, an already-paid Emergency cistern and funded equipment/housing.
 // It isolates the next pipe-tier purchase, after the cistern Organization payment.
 const seed=createBalanceEngine();t.after(seed.dispose);
 const p=seed.player,D=p.points.constructor;
 p.organization.points=p.organization.best=new D(10);
 p.craft.points=p.craft.total=new D(100);p.food.points=new D(10000);p.water.points=new D(10000);
 for(const id of ['crafting','clay','copper','gravity','waterReserves','farming','joinery','wattleDaub','dryStone','chimneys'])p.civ.improvements[id]=true;
 for(const id of Object.keys(p.civ.equipment))if(!["longhouse","roundhouse","domus"].includes(id))p.civ.equipment[id]=3;
 p.civ.fire=4;p.civ.equipment.copperPipes=0;p.shelter.homes=9;p.shelter.points=new D(47);
 const encodedPlayer=seed.exportPlayer();
 for(const strategy of ['active-balanced','regular']){
  const runs=['fixed','rough'].map(mode=>simulate({strategy,mode,encodedPlayer,stopAt:'copper-pipes',horizonSeconds:300,stepSeconds:1}));
  for(const run of runs){
   assert.equal(run.status,'checkpoint');
   const loaded=createBalanceEngine(run.checkpoint);t.after(loaded.dispose);
   assert.equal(loaded.player.civ.equipment.copperPipes,1);
   assert.equal(loaded.player.civ.equipment.pipes,3);
   assert.ok(loaded.session.modRules.civilization.supply().passiveProduction.water>25);
  }
  assert.ok(Math.abs(runs[0].simulatedSeconds-runs[1].simulatedSeconds)<=15);
  assert.deepEqual(runs[0].actions,runs[1].actions);
  console.log(`${strategy} copper pipe section: fixed ${runs[0].simulatedSeconds}s / rough ${runs[1].simulatedSeconds}s.`);
 }
});

test('Chimneys section buys legally and matches active/regular checks across fixed/rough chunks', t => {
 // Constructed MS3 section: three completed basic huts, 100 Food/50 Water,
 // five people, MS3, three Craft and one Fire. No prefix reachability claim. Buy once at
 // the first 5s/20s manual check; observe the same 24 supported game seconds.
 const seed=createBalanceEngine();t.after(seed.dispose);
 const p=seed.player,D=p.points.constructor;
 p.organization.points=p.organization.best=new D(3);
 p.shelter.homes=3;p.shelter.points=new D(14);p.craft.points=new D(3);p.civ.fire=1;
 p.food.points=new D(100);p.water.points=new D(50);
 const start=seed.exportPlayer(),results=[];
 for(const cadence of [5,20])for(const step of [1,5,20]){
  const engine=createBalanceEngine(start);t.after(engine.dispose);
  const economy=engine.session.modRules.civilization;
  assert.equal(economy.buyUpgrade('chimneys'),true);
  for(let seconds=0;seconds<24;){
   if(seconds>0&&seconds%cadence===0)assert.equal(economy.buyUpgrade('chimneys'),false);
   const elapsed=Math.min(step,cadence-seconds%cadence,24-seconds);
   engine.advance(elapsed);seconds+=elapsed;
  }
  assert.equal(engine.player.points.toNumber(),4);
  assert.ok(Math.abs(engine.player.civ.growth-0.4*Math.sqrt(3))<1e-9);
  assert.equal(engine.player.craft.points.toNumber(),0);
  assert.equal(engine.player.organization.points.toNumber(),3);
  results.push(engine.exportPlayer());engine.assertIsolated();
 }
 for(const result of results)assert.equal(result,results[0]);
 console.log('Chimneys: 24s with three huts gives 2.693 people of growth at 100Q (baseline 2); 5s/20s checks, 1s/5s/20s chunks, exact codec parity.');
});

test('fresh active/regular campaigns complete both tier-three prestiges in either prestige order with rough/fixed parity',t=>{
 for(const strategy of ['active-trade-first','regular-trade-first','active-time-first','regular-time-first']){
  const fixed=simulate({strategy,horizonSeconds:18000,mode:'fixed'});
  const rough=simulate({strategy,horizonSeconds:18000,mode:'rough'});
  for(const run of [fixed,rough]){
   assert.equal(run.status,'endgame',strategy+' '+run.mode+' '+run.status);
   assert.equal(run.sections.find(row=>row.id==='tier-three-cycle').status,'reached');
   assert.equal(run.sections.find(row=>row.id==='money-and-time').entrySeconds,run.sections.find(row=>row.id==='organization-10').entrySeconds);assert.equal(run.actions['tier-prestige'],2);
   assert.ok(run.actions.caravan>0&&run.actions.supplies>0);
   const engine=createBalanceEngine(run.checkpoint);t.after(engine.dispose);
   assert.equal(engine.player.civ.trade.runs,1);assert.equal(engine.player.civ.festival.runs,1);
   for(const id of ['money','freeTime']){
    assert.equal(engine.session.modRules.civilization.node(id).runAvailable,false);
    assert.ok(engine.session.modRules.civilization.summary().nodes.some(node=>node.id===id));
   }
   assert.equal(engine.player.organization.best.toNumber(),0,'last higher prestige clears lower milestones again');
  }
  assert.ok(Math.abs(fixed.simulatedSeconds-rough.simulatedSeconds)<=15,strategy+' checkpoint drift');
  assert.deepEqual(rough.actions,fixed.actions);
  console.log(strategy+': fixed '+fixed.simulatedSeconds+'s / rough '+rough.simulatedSeconds+'s; both branches completed legally.');
 }
});

test('Spring rebuilding policies keep Time gated and seasonal elapsed time running, with deterministic reload',t=>{
 // Start Spring directly at the first Time unlock.
 for(const cadence of [5,20]){
  const engine=createBalanceEngine();t.after(engine.dispose);const p=engine.player,e=engine.session.modRules.civilization,D=p.points.constructor;
  p.organization.points=p.organization.best=p.organization.total=new D(10);p.points=new D(48);assert.equal(e.prestige('organization'),true);
  assert.equal(e.startFestivalChallenge('spring'),true);
  const policy=createPolicy(engine,{...strategies['active-balanced'],decisionSeconds:cadence});
  for(let time=0;time<900;time+=cadence){policy.act(time);engine.advance(cadence);}
  assert.equal(e.node('freeTime').runAvailable,false);
  assert.equal(p.freeTime.points.toNumber(),0);
  assert.equal(p.civ.festival.earned,0);
  assert.equal(p.civ.festival.elapsed,900);
  assert.equal(e.summary().festival.qualifies,false);
  const saved=engine.exportPlayer(),loaded=createBalanceEngine(saved);t.after(loaded.dispose);
  assert.equal(e.prestige('freeTime'),false);assert.equal(loaded.session.modRules.civilization.prestige('freeTime'),false);
  assert.equal(engine.exportPlayer(),loaded.exportPlayer());assert.equal(p.civ.festival.levels.spring,0);
  engine.advance(1);loaded.advance(1);
  assert.equal(p.civ.festival.elapsed,901);
  assert.equal(engine.exportPlayer(),loaded.exportPlayer());
 }
});

test('seasonal Festival sections finish through legal commands at active and regular cadence with reload/chunk parity', t => {
 // Constructed post-entry sections grant five workers, restored MS10 and 100 Food/50 Water.
 // Prior seasonal levels are granted only to select each section. These
 // bounded runs prove earning/spending under the constraint, not its prefix.
 const ids = ['spring', 'summer', 'autumn', 'winter'];
 for (const [index, id] of ids.entries()) for (const cadence of [5, 20]) {
  const seed = createBalanceEngine(); t.after(seed.dispose);
  const p = seed.player, D = p.points.constructor, rules = seed.session.modRules.civilization;
  p.civ.festival.runs = 1;
  for (const previous of ids.slice(0, index)) p.civ.festival.levels[previous] = 1;
  p.organization.points = p.organization.best = new D(10);
  assert.equal(rules.startFestivalChallenge(id), true);
  p.organization.points = p.organization.best = new D(10);
  p.points = new D(5); p.food.points = new D(100);p.water.points = new D(50);
  const input = seed.exportPlayer(), outcomes = [];
  for (const chunk of [0.5, 1, 5]) {
   let engine = createBalanceEngine(input); t.after(() => engine.dispose());
   let economy = engine.session.modRules.civilization;
   assert.equal(economy.startProject('shelter-home'), true);
   assert.equal(economy.dispatch('gather'), true);
   assert.equal(economy.dispatch('water'), true);
   let elapsed = 0, finished = false;
   while (elapsed <= 120) {
    if (elapsed % cadence === 0 && economy.summary().festival.qualifies) {
     assert.equal(economy.prestige('freeTime'), true); finished = true; break;
    }
    if (elapsed === 20) {
     const saved = engine.exportPlayer(); engine.dispose();
     engine = createBalanceEngine(saved); economy = engine.session.modRules.civilization;
    }
    engine.advance(chunk); elapsed += chunk;
   }
   assert.equal(finished, true, id + ' at ' + cadence + 's cadence');
   assert.equal(engine.player.civ.festival.levels[id], 1);
   const section = require('../../scripts/balance/sections.cjs').sections.find(item => item.id === 'festival-' + id);
   assert.equal(section.test(seed.player), false, 'started attempts do not count as completions');
   assert.equal(section.test(engine.player), true);
   assert.equal(engine.player.freeTime.points.toNumber(), 0);
   outcomes.push([elapsed, engine.exportPlayer()]); engine.assertIsolated();
  }
  assert.deepEqual(outcomes[1], outcomes[0]); assert.deepEqual(outcomes[2], outcomes[0]);
  console.log(id + ': ' + cadence + 's checks finish at ' + outcomes[0][0] + 's; exact 0.5s/1s/5s and codec parity.');
 }
});

test('Cooking and burnout section agrees across active/regular checks, rough/fixed steps and reload',t=>{
 // Constructed section: grant MS4, eight people, full Fire and 40 Food/Water.
 // Five cooks improve Grain efficiency without expeditions. At 20s assign one tender; at 40s
 // release cooks. Real commands exercise idle upkeep, recovery and worker release.
 const seed=createBalanceEngine();t.after(seed.dispose);
 const p=seed.player,D=p.points.constructor,e=seed.session.modRules.civilization;
 p.organization.best=new D(4);p.organization.points=new D(4);p.points=new D(8);
 p.food.points=new D(40);p.water.points=new D(40);p.civ.fire=10;
 p.civ.ingredients={produce:0,meat:0,grain:1};
 assert.equal(e.setCooks(5),true);
 const start=seed.exportPlayer(),outcomes=[];
 for(const cadence of [5,20])for(const step of [1,5]){
  let engine=createBalanceEngine(start);t.after(()=>engine.dispose());
  for(let elapsed=0;elapsed<60;elapsed+=cadence){
   const rules=engine.session.modRules.civilization;
   if(elapsed===20)assert.equal(rules.setFireTenders(1),true);
   if(elapsed===40)assert.equal(rules.setCooks(0),true);
   for(let part=0;part<cadence;part+=step)engine.advance(Math.min(step,cadence-part));
   if(elapsed+cadence===40){const saved=engine.exportPlayer();engine.dispose();engine=createBalanceEngine(saved);}
  }
  // Forty seconds of 163Q Grain, then twenty at neutral 100Q.
  const upkeep = engine.session.modRules.civilization.supply().demand;
  const spent = 1.25 * upkeep * (40 / 1.315 + 20) / 60;
  assert.ok(Math.abs(engine.player.food.points.toNumber() - (40 - spent)) < 1e-8);
  assert.ok(Math.abs(engine.player.water.points.toNumber() - (40 - upkeep)) < 1e-8);
  assert.equal(engine.player.civ.actions.gather.completed,0);
  assert.equal(engine.player.civ.cooks,0);engine.assertIsolated();
  outcomes.push(engine.exportPlayer());
 }
 for(const result of outcomes)assert.equal(result,outcomes[0]);
});

test('Dry stone walls rebuilds below and above Organization ten on active/regular checks with fixed-step parity',t=>{
 // Synthetic starts skip the prefix: Organization 3/five basic huts and
 // Organization 12/nine huts (three of each tier). No accepted pacing target.
 for(const scenario of [
  {organization:3,homes:5,roofs:0,bricks:0,housing:22,retained:1,rebuiltHousing:10},
  {organization:12,homes:9,roofs:3,bricks:3,housing:47,retained:6,rebuiltHousing:35},
 ]){
  const seed=createBalanceEngine();t.after(seed.dispose);
  const p=seed.player,D=p.points.constructor,e=seed.session.modRules.civilization;
  p.organization.points=p.organization.best=new D(scenario.organization);
  p.craft.points=new D(3);p.civ.improvements.crafting=true;
  p.civ.improvements.clay=scenario.bricks>0;
  p.shelter.homes=scenario.homes;p.civ.equipment.roofs=scenario.roofs;p.civ.equipment.bricks=scenario.bricks;
  p.shelter.points=new D(scenario.housing);p.points=new D(12);
  assert.equal(e.buyUpgrade('dryStone'),true);
  const start=seed.exportPlayer();
  for(const [profile,cadence] of [['active',5],['regular',20]]){
   const outcomes=[];
   for(const step of [1,5]){
    const engine=createBalanceEngine(start);t.after(engine.dispose);
    const rules=engine.session.modRules.civilization;
    assert.equal(rules.prestige('craft'),true);
    assert.equal(engine.player.shelter.homes,scenario.retained);
    if(scenario.bricks)engine.player.civ.fire=2;
    assert.equal(rules.startProject('shelter-home'),true);
    let elapsed=0;
    while(engine.player.shelter.homes===scenario.retained&&elapsed<120){
     for(let time=0;time<cadence;time+=step)engine.advance(Math.min(step,cadence-time));
     elapsed+=cadence;
    }
    assert.equal(engine.player.shelter.homes,scenario.retained+1);
    assert.equal(engine.player.shelter.points.toNumber(),scenario.rebuiltHousing);
    assert.ok(elapsed<=120,'Rebuild finishes before the bounded section horizon');
    outcomes.push([elapsed,engine.exportPlayer()]);engine.assertIsolated();
   }
   assert.deepEqual(outcomes[0],outcomes[1]);
   console.log(profile+' Dry stone walls at '+scenario.organization+' Organization: keep '+scenario.retained+'/'+scenario.homes+' huts, rebuild in '+outcomes[0][0]+'s; 1s/5s identical (synthetic).');
  }
 }
});

test('abundance rebuilds legally reached high shelter after actual starvation with recovery staffing and short repeat orders',t=>{
 for(const strategy of ['active-balanced','regular']){
  const run=simulate({strategy,horizonSeconds:14400});
  assert.equal(run.status,'endgame');
  const engine=createBalanceEngine(run.checkpoint);t.after(engine.dispose);
  const p=engine.player,e=engine.session.modRules.civilization;
  if(p.civ.project)e.cancelProject();
  // Build the high-capacity recovery fixture legally; the opening no longer
  // inherits every pre-prestige hut from milestone ten.
  const cadence=strategy==='regular'?20:5;
  for(let time=0;p.shelter.points.lt(44)&&time<300;time+=cadence){
   if(!p.civ.project)e.startProject('shelter-home');
   for(const id of ['water','gather','hunt'])e.dispatch(id);
   engine.advance(cadence);
  }
  assert.ok(p.shelter.points.gte(44),'Legal construction establishes the high-Shelter recovery fixture');
  for(const id of ['gather','hunt']){
   if(p.civ.actions[id].remaining)e.recall(id);
   e.setRepeat(id,0);
  }
  e.setFarmers(0);
  let shortageSeconds=0;
  while(p.points.gt(1)&&shortageSeconds<7200){engine.advance(1);shortageSeconds++;}
  assert.equal(p.points.toNumber(),1,'Actual Food depletion reaches one survivor without state grants');
  assert.ok(p.food.points.lte(0));
  const target=p.shelter.points.toNumber();
  const baselineMinimum=(target-p.points.toNumber()-p.civ.growth)*e.growthSettings.secondsPerPerson;
  assert.ok(target>=44);
  assert.equal(e.setRepeat('gather',1),false,'One survivor cannot staff both Overseer and a crew');
  assert.equal(e.setOverseers('food',1),true);
  for(const id of ['gather','hunt'])e.setRouteLevel(id,0);
  assert.equal(e.dispatch('gather'),true);
  let manualRecoverySeconds=0;
  while(p.points.lt(2)&&manualRecoverySeconds<60){engine.advance(1);manualRecoverySeconds++;}
  assert.ok(p.points.gte(2),'One manual Gather restores room for an Overseer');
  let orders=0;
  for(const id of ['gather','hunt']){
   const action=e.actionDefinition(id);
   if(action.unlocked&&action.repeatAvailable&&!action.repeat&&e.setRepeat(id,1))orders++;
  }
  assert.equal(orders,2,'Gather and Hunt each accept a short order');
  assert.ok(e.setFarmers(1),'Assign the remaining worker to the field');
  let recoverySeconds=manualRecoverySeconds,peak=1;
  while(p.points.lt(target)&&recoverySeconds<300){
   if(recoverySeconds%5===0)e.dispatch('water');engine.advance(1);recoverySeconds++;
   peak=Math.max(peak,e.supply().abundance.multiplier);
  }
  assert.equal(p.points.toNumber(),target);
  assert.ok(recoverySeconds<baselineMinimum/3,'Recovery is materially quicker than even uninterrupted old growth');
  assert.ok(peak>1&&peak<=4, "Recovery must beat one-third of unbuffed time");
  assert.ok(p.food.points.gt(0)&&p.water.points.gt(0));
  console.log(strategy+' actual-starvation recovery: 1 -> '+target+' in '+recoverySeconds+'s after '+orders+' repeat orders; old unbuffed minimum '+baselineMinimum+'s; peak '+peak.toFixed(2)+'x (synthetic).');
 }
});

test('legal active and regular play drain Food queues and stop hut orders at the tier cap',t=>{
 for(const strategy of ['active-balanced','regular']){
  const run=simulate({strategy,horizonSeconds:14400});
  assert.equal(run.status,'endgame');
  const engine=createBalanceEngine(run.checkpoint);t.after(engine.dispose);
  const p=engine.player,e=engine.session.modRules.civilization;
  const cadence=strategy==='regular'?20:5;
  const routes=['gather','hunt'];
  const support=except=>{e.dispatch('water');for(const id of routes)if(id!==except)e.setRepeat(id,except?0:5);};
  for(let time=0;time<3600&&p.points.lt(20);time+=cadence){support();engine.advance(cadence);}
  assert.ok(p.points.gte(20));
  // Let upkeep make space for queued expeditions without a competing harvest.
  e.setFarmers(0);
  for(const id of routes){
   const completed=p.civ.actions[id].completed;
   assert.equal(e.setRepeat(id,5),true);
   for(let wait=0;wait<1800;wait+=cadence){
    support(id);engine.advance(cadence);
    const state=p.civ.actions[id];
    assert.ok(state.jobs<=1,'Automatic queues start one job at a time');
    if(state.repeat===0&&state.remaining===0)break;
   }
   assert.equal(p.civ.actions[id].repeat,0,id+' queue drained');
   assert.equal(p.civ.actions[id].remaining,0,id+' final job finished');
   assert.ok(p.civ.actions[id].completed>=completed+5,id+' completed five queued repeats');
  }
  const huts=p.shelter.homes,additionalHuts=Math.min(5,3*e.summary().trade.cap-huts);
  assert.ok(p.civ.equipment.copperPipes>=1,'Opening already built copper pipes; reserve Craft for the remaining huts');
  assert.equal(e.setHutRepeat(5),true);
  for(let wait=0;wait<3600&&p.shelter.homes<huts+additionalHuts;wait+=cadence){support();engine.advance(cadence);}
  assert.equal(p.shelter.homes,huts+additionalHuts);
  assert.equal(p.civ.hutRepeat,5-additionalHuts);
  support();engine.advance(cadence);
  assert.equal(p.shelter.homes,huts+additionalHuts,'No sixth hut after the queue stops');
  assert.ok(p.food.points.gt(0)&&p.water.points.gt(0));
  assert.ok(e.supply().laborUsed<=p.points.toNumber());
  engine.exportPlayer();engine.assertIsolated();
  console.log(strategy+' legal finite Food/hut queues: five Food repeats each; hut cap stops blocked orders without consuming them; opening '+run.simulatedSeconds+'s.');
 }
});

test('legal active and regular play earn hearths and grow to twenty people',t=>{
 for(const strategy of ['active-balanced','regular']){
  const engine=createBalanceEngine();t.after(engine.dispose);
  const p=engine.player,e=engine.session.modRules.civilization;
  const policy=createPolicy(engine,strategies[strategy]);
  const cadence=strategy==='regular'?20:5;
  let time=0;
  for(;time<7200;time+=cadence){
   policy.act(time);
   if(p.civ.improvements.hearth && p.points.gte(10))break;
   engine.advance(cadence);
  }
  assert.ok(time<7200,'Purchased hearths and reached ten people without grants');
  for(const id of ['hearth'])assert.equal(p.civ.improvements[id],true, 'Fire upgrades are bought through real commands');
  const enteredAt=time;
  // Keep this earned settlement instead of prestiging: build housing and send
  // real crews at the same manual cadence to check growth with Shared hearths.
  for(;time<enteredAt+1800;time+=cadence){
   if(!p.civ.project && e.supply().support<24)e.startProject('shelter-home');
   for(const id of ['water','gather','hunt'])e.dispatch(id);
   engine.advance(cadence);
   if(p.points.gte(20))break;
  }
  assert.ok(p.points.gte(20));
  const {hearth, passiveProduction}=e.supply();
  assert.equal(hearth.storage,p.shelter.homes);
  assert.equal(e.fireStatus().maximum, 10 + 2 * p.shelter.homes);
  assert.equal(passiveProduction.food, 0);
  assert.ok(p.food.points.gt(0)&&p.water.points.gt(0));
  assert.ok(p.civ.actions.gather.completed>0);
  engine.assertIsolated();
  console.log(strategy+' legal hearths: ten people by '+enteredAt+'s, twenty by '+(time+cadence)+'s.');
  // Use this legally earned settlement to staff Cooks through real commands.
  for(const id of ['water','gather','hunt'])e.recall(id);
  e.setHutRepeat(0);e.cancelProject();e.setFireTenders(0);e.setFarmers(0);
  for (const id of ['gather','hunt']) e.setRepeat(id,0);
  // A completed trip can leave excess stock. Wait for upkeep before another dispatch.
  for (let seconds=0; seconds<900 && p.food.points.gt(e.supply().storage.food); seconds++) {
   if(seconds%cadence===0)e.dispatch("water");
   engine.advance(1);
  }
  e.recall("water");
  assert.equal(e.setCooks(5),true);assert.equal(e.setFireTenders(3),true);assert.equal(e.dispatch('gather'),true);
  assert.equal(e.supply().cooks,5);assert.ok(e.supply().laborUsed<=p.points.toNumber());
  const meals=e.fireStatus();
  assert.ok(meals.quality>1);
  assert.ok(Math.abs(meals.foodDemand-meals.baseFoodDemand/(1+0.5*p.civ.ingredients.grain*meals.cooking))<1e-8);
  assert.ok(Math.abs(meals.foodGrowth+meals.foodWork+meals.efficiency-0.5*meals.cooking)<1e-8);
  engine.advance(1);
  assert.equal(p.civ.actions.gather.reward,e.actionDefinition("gather").reward);
  assert.equal(e.setCooks(0),true);engine.exportPlayer();
  console.log(strategy+' legal Cooks: 5 cooks + 3 tenders + Gather crew staffed at '+time+'s; ingredient effects improved, then cooks released (synthetic).');
 }
});

test('legal active and regular play can fund and complete earthenware storage after the opening',t=>{
 for(const strategy of ['active-balanced','regular']){
  const run=simulate({strategy,horizonSeconds:14400});
  assert.equal(run.status,'endgame');
  const engine=createBalanceEngine(run.checkpoint);t.after(engine.dispose);
  const p=engine.player,e=engine.session.modRules.civilization;
  const policy=createPolicy(engine,strategies[strategy]);
  const cadence=strategy==='regular'?20:5;
  const startingStorage=p.civ.equipment.jars;
  let started=false,time=0;
  for(;time<3600;time+=cadence){
   if(!started && e.canStartProject('jars'))started=e.startProject('jars');
   policy.act(time);
   engine.advance(cadence);
   if(p.civ.equipment.jars>startingStorage)break;
  }
  assert.ok(p.civ.equipment.jars>startingStorage,'Manual construction must finish a paid jar purchase');
  assert.ok(p.points.gte(5));
  assert.ok(e.supply().storage.water>=90);
  console.log(strategy+' legal earthenware jars: opening '+run.simulatedSeconds+'s; crafted within '+(time+cadence)+' additional seconds ('+(started?'direct start':'manual policy')+', synthetic).');
 }
});

test('legal active and regular settlements can develop gathering, hunting and farming buyables after their unlocks',t=>{
 for(const strategy of ['active-balanced','regular']){
  const engine=createBalanceEngine();t.after(engine.dispose);
  const economy=engine.session.modRules.civilization,p=engine.player;
  const policy=createPolicy(engine,strategies[strategy]);
  const cadence=strategy==='regular'?20:5;
  let time=0;
  // Reach the scenario by ordinary play; no granted currencies or route levels.
  for(;time<14400;time+=cadence){
   policy.act(time);
   if(p.organization.points.gte(10)&&p.civ.equipment.copperPots&&p.civ.improvements.farming&&p.craft.points.gte(2)&&p.points.gte(20)&&!p.civ.project)break;
   engine.advance(cadence);
  }
  assert.ok(time<14400,'Legally reached pre-buyable settlement');
  const enteredAt=time;
  const builds=['gather-tools','hunt-tools','sickles'];
  const level=id=>id==='sickles'?p.civ.equipment.sickles:p.food.routes[id.split('-')[0]];
  const initial=Object.fromEntries(builds.map(id=>[id,level(id)]));
  const started=new Set();
  for(;time<enteredAt+600;time+=cadence){
   if(!p.civ.project){
    const next=builds.find(id=>!started.has(id));
    if(next&&economy.startProject(next))started.add(next);
   }
   for(const id of ['water','gather','hunt'])economy.dispatch(id);
   engine.advance(cadence);
   if(builds.every(id=>level(id)>initial[id]))break;
  }
  assert.equal(started.size,3);
  assert.ok(builds.every(id=>level(id)>initial[id]));
  assert.ok(p.points.gte(8),'Supplies sustain the settlement through the investment');
  assert.ok(economy.actionDefinition('gather').duration>=12);
  assert.equal(p.civ.equipment.hunting,3+p.civ.trade.active.slots,'the policy fills the spear tier before knives');
  assert.equal(economy.actionDefinition('hunt').workers,3,'completed spears reduce the five-person bigger-game crew');
  assert.equal(economy.actionDefinition('fish'),null);
  console.log(strategy+' legal Food route scenario: entered '+enteredAt+'s; all three completed by '+(time+cadence)+'s (synthetic, no pacing target).');
 }
});

test('native balance loader matches the VM through real construction, growth and prestige',t=>{
 const native=createBalanceEngine();t.after(native.dispose);
 const r=createRuntime({bridge:false});t.after(r.dispose);
 const session=r.run('createGameSession({now:0,effects:{Vue,confirm:()=>true}})');t.after(()=>session.dispose());
 const vm={session,get player(){return session.saveState.player;},get tmp(){return session.derivedState.tmp;},refresh(){session.derivedState.updateTemp();}};
 const policies=[createPolicy(native,strategies['active-balanced']),createPolicy(vm,strategies['active-balanced'])];
 for(let time=0;time<=900;time+=5){
  policies[0].act(time);policies[1].act(time);
  assert.equal(JSON.stringify(native.player),JSON.stringify(vm.player),'at '+time);
  native.advance(5);session.advance(5);
 }
 assert.ok(native.player.craft.total.gte(1)&&native.player.organization.total.gte(1));
 native.assertIsolated();assert.equal(r.io.writes,0);assert.equal(r.intervals.size,0);
});
test('regular policy keeps 20-second hauling checks when spring supply cannot sustain full housing',()=>{
 const run=simulate({strategy:'regular',horizonSeconds:14400,stepSeconds:5});
 assert.equal(run.status,'endgame');
 assert.deepEqual(run.cadenceChanges.map(row=>row.seconds),[20]);
 const transition=Infinity;
 assert.ok(run.recentActions.every(action=>action.time<=transition?action.time%20===0:(action.time-transition)%300===0));
 assert.ok(run.actions.construction>=4);
});
test('both active branch orders and regular play unlock Money and Time before establishing Copper industry',t=>{
 for(const strategy of ['active-balanced','active-organization','regular']){
  const run=simulate({strategy,horizonSeconds:14400,wallBudgetSeconds:45});
  assert.equal(run.status,'endgame',strategy);
  const checkpoint=createBalanceEngine(run.checkpoint);t.after(checkpoint.dispose);
  assert.equal(checkpoint.player.civ.improvements.dryStone,true,'Legal play buys Dry stone walls');
  assert.ok(checkpoint.player.civ.equipment.bricks>=1,'Legal play rebuilds a brick hut after prestige');
  const unlock=run.sections.find(row=>row.id==='money-and-time');
  const industry=run.sections.find(row=>row.id==='copper-industry');
  assert.equal(unlock.entrySeconds,run.sections.find(row=>row.id==='organization-10').entrySeconds);
  const bellows=run.sections.find(row=>row.id==='first-bellows');
  const cellars=run.sections.find(row=>row.id==='root-cellars');
  assert.equal(bellows.status,'reached');
  assert.ok(bellows.entrySeconds<unlock.entrySeconds);
  assert.equal(cellars.status,'reached');
  assert.ok(cellars.entrySeconds>=unlock.entrySeconds);
  assert.equal(unlock.targetSeconds,3600);
  assert.equal(unlock.deltaSeconds,unlock.entrySeconds-3600);
  assert.equal(industry.entrySeconds,run.simulatedSeconds);
  assert.ok(industry.entrySeconds>unlock.entrySeconds);
  assert.equal(industry.targetSeconds,null);
  const report=markdown({runs:[run],calibration:[]});
  assert.match(report,/Money and Time unlocked · 60 minute regular-play target/);
  assert.match(report,/Copper industry established/);
  assert.ok(run.actions.prestige>=2&&run.actions.construction>=3);
  assert.ok(run.actions.automation>=1);
  assert.ok(run.actions['council-scale']>=1,'Legal policy assigns Council workers');
  assert.equal(run.sections.find(row=>row.id==='council-staffed').status,'reached');
  for(const id of Array.from({length:10},(_,index)=>'organization-'+(index+1)))assert.equal(run.sections.find(row=>row.id===id).status,'reached',strategy+' '+id);
  assert.ok(run.sections.every(row=>row.sectionSeconds===null||row.sectionSeconds>=0));
  console.log(strategy+' Money and Time unlocked at '+unlock.entrySeconds+'s, Copper industry established at '+industry.entrySeconds+'s');
 }
});

test('legal developed settlements need hauling above sustainable spring supply and recover Water through real crews',t=>{
 const run=simulate({strategy:'active-balanced',horizonSeconds:14400});assert.equal(run.status,'endgame');
 const engine=createBalanceEngine(run.checkpoint);t.after(engine.dispose);const p=engine.player,e=engine.session.modRules.civilization;
 // With two base Shelter, the opening now fits three copies per tier.
 // At 47 people the spring still covers demand. Build a Longhouse to exceed it.
 const maximumHuts=3*e.summary().trade.cap;
 assert.ok(e.startProject('longhouse'),'Build a Longhouse with earned Craft: '+p.craft.points);
 for(let time=0;time<600&&(p.shelter.homes<maximumHuts||p.points.lt(e.supply().support));time+=5){
  for(const id of ['gather','hunt'])e.setRepeat(id,5);
  if(!p.civ.project&&p.shelter.homes<maximumHuts)e.startProject('shelter-home');
  e.dispatch('water');engine.advance(5);
 }
 assert.equal(p.shelter.homes,maximumHuts);
 assert.ok(e.supply().passiveProduction.water<e.supply().demand,'The finite additive pipe supply needs hauling above its supported Population');
 for(const id of ['gather','hunt'])e.setRepeat(id,0);
 // Finish a real haul before measuring drawdown. No in-flight delivery may
 // mask passive insufficiency, and the shorter window avoids a population
 // collapse changing upkeep into a surplus during the measurement itself.
 e.setFireTenders(0);if(p.civ.actions.water.remaining>0)e.recall('water');
 const waitForRoom=()=>{for(let wait=0;p.water.points.gte(e.supply().storage.water)&&wait<600;wait++)engine.advance(1);};
 waitForRoom();assert.equal(e.dispatch('water'),true);
 engine.advance(Math.ceil(e.actionDefinition('water').duration)+1);
 assert.equal(p.civ.actions.water.remaining,0);
 const before=p.water.points.toNumber();assert.ok(before>0);engine.advance(10);assert.ok(p.water.points.toNumber()<before);
 waitForRoom();assert.equal(e.dispatch('water'),true);
 const returning=p.civ.actions.water.reward;engine.advance(Math.ceil(e.actionDefinition('water').duration)+1);assert.ok(returning>0);assert.ok(p.water.points.gt(0));
 engine.exportPlayer();
});

test('continuous legal play keeps Food staffed and unlocks Money and Time after the opening',t=>{
 const run=simulate({strategy:'active-balanced',horizonSeconds:14400});
 assert.equal(run.status,'endgame');
 const engine=createBalanceEngine(run.checkpoint);t.after(engine.dispose);
 const p=engine.player,e=engine.session.modRules.civilization;
 assert.ok(p.civ.improvements.gravity&&p.civ.improvements.farming);
 assert.ok(p.civ.farmers>0);
 assert.equal(p.civ.improvements.autonomousFood,false);
 engine.advance(300);
 for(const id of ['education','culture']){
  assert.equal(p[id].unlocked,false);
  assert.equal(p[id].points.toNumber(),0);
  assert.equal(e.summary().nodes.some(node=>node.id===id),false);
 }
});

test('rough and fixed runs have matching progression coverage and bounded observation drift',()=>{
 for(const strategy of ['active-balanced','regular']){
  const options={strategy,horizonSeconds:14400,wallBudgetSeconds:45};
  const rough=simulate({...options,mode:'rough'}),fixed=simulate({...options,mode:'fixed'});
  assert.equal(rough.status,'endgame');assert.equal(fixed.status,'endgame');
  const calibration=compareReference(rough,fixed);
  assert.ok(calibration.rows.every(row=>!row.coverageMismatch));
  for(const row of calibration.rows)if(row.fixedSeconds!==null)assert.ok(Math.abs(row.roughSeconds-row.fixedSeconds)<=15,row.id);
  assert.deepEqual(rough.actions,fixed.actions);
 }
});
test('Money and Time pacing excludes resumed saves and reports an unfinished fresh run',()=>{
 const fresh=simulate({strategy:'regular',horizonSeconds:5});
 const resumed=simulate({strategy:'regular',horizonSeconds:5,encodedPlayer:fresh.checkpoint});
 const unlock=run=>run.sections.find(row=>row.id==='money-and-time');
 const render=run=>markdown({runs:[run],calibration:[]});
 assert.equal(unlock(fresh).targetSeconds,3600);
 assert.equal(unlock(fresh).deltaSeconds,null);
 assert.match(render(fresh),/regular \| — \| not reached/);
 assert.equal(unlock(resumed).targetSeconds,null);
 assert.equal(unlock(resumed).deltaSeconds,null);
 assert.doesNotMatch(render(resumed),/regular-play target/);
});

test('saved checkpoints are validated, isolated and cannot inject development speed',t=>{
 const a=createBalanceEngine();t.after(a.dispose);const b=createBalanceEngine(a.exportPlayer());t.after(b.dispose);
 a.advance(60);assert.equal(b.player.points.toNumber(),2);a.assertIsolated();b.assertIsolated();
 assert.throws(()=>createBalanceEngine('invalid'));
 const raw=JSON.parse(atob(a.exportPlayer()));raw.devSpeed=2;
 assert.throws(()=>createBalanceEngine(btoa(JSON.stringify(raw))),/devSpeed 1/);
});

test('Council supports exactly 125 finite repeats with 25 paid supervisors across active/regular cadences and reload',t=>{
 // Constructed section fixture holds fifty current Organization, granting Council and rosters,
 // 40 people, eight huts, Clay/Copper, a spring, three clay pipes and one copper pipe. This isolates capacity/exhaustion;
 // the fresh-game policy test above establishes legal Council reachability.
 const seed=createBalanceEngine();t.after(seed.dispose);
 const p=seed.player,D=p.points.constructor,e=seed.session.modRules.civilization;
 p.organization.total=new D(9);p.organization.points=p.organization.best=new D(8);p.organization.points=new D(50);
 p.points=new D(40);p.shelter.homes=8;p.shelter.points=new D(34);
 p.civ.improvements.crafting=true;p.civ.improvements.clay=true;p.civ.improvements.copper=true;p.civ.improvements.gravity=true;p.civ.equipment.pipes=3;p.civ.equipment.copperPipes=1;p.food.points=new D(6);p.water.points=new D(50);
 assert.equal(e.setCouncilScale(5),true);assert.equal(e.setOverseers('food',25),true);
 assert.equal(e.setRepeat('gather',125),true);assert.equal(e.setRepeat('gather',126),false);
 assert.equal(e.supply().overseerWorkers,25);assert.equal(e.supply().councilWorkers,5);assert.equal(e.supply().availableWorkers,10);
 const start=seed.exportPlayer();
 for(const cadence of [5,20]){
  const outcomes=[];
  for(const step of [1,5]){
   let engine=createBalanceEngine(start);t.after(()=>engine.dispose());
   // Fifty held Organization is required for five Council workers and lowers upkeep.
   // Allow Food-capacity backpressure to drain all 125 finite repeats.
   for(let elapsed=0;elapsed<4600;elapsed+=cadence){
    for(let time=0;time<cadence;time+=step)engine.advance(Math.min(step,cadence-time));
    if(elapsed+cadence===700){const save=engine.exportPlayer();engine.dispose();engine=createBalanceEngine(save);}
    if(engine.player.civ.actions.gather.completed===125 && engine.player.civ.actions.gather.remaining===0)break;
   }
   assert.equal(engine.player.civ.actions.gather.completed,125);assert.equal(engine.player.civ.actions.gather.repeat,0);
   assert.equal(engine.player.civ.actions.gather.remaining,0);assert.equal(engine.player.points.toNumber(),40);
   assert.equal(engine.session.modRules.civilization.supply().overseerWorkers,0);
   outcomes.push(engine.exportPlayer());engine.assertIsolated();
  }
  assert.equal(outcomes[0],outcomes[1]);
 }
});

test('completed calibration keeps a delayed terminal observation instead of falsely censoring coverage',()=>{
 const rough={strategy:'regular',status:'endgame',horizonSeconds:7200,simulatedSeconds:5755,sections:[{id:'copper-industry',entrySeconds:5755}]};
 const fixed={...rough,simulatedSeconds:5745,sections:[{id:'copper-industry',entrySeconds:5745}]};
 const row=compareReference(rough,fixed).rows[0];assert.equal(row.coverageMismatch,false);assert.equal(row.roughSeconds-row.fixedSeconds,10);
 const incomplete=compareReference(rough,{...fixed,status:'wall-budget'}).rows[0];assert.equal(incomplete.roughSeconds,null);assert.equal(incomplete.coverageMismatch,true);
});


test('active and regular legal policies reach woven and earthenware Food storage checkpoints',t=>{
 for(const strategy of ['active-balanced','regular']){
  const engine=createBalanceEngine();t.after(engine.dispose);
  const policy=createPolicy(engine,strategies[strategy]),p=engine.player,e=engine.session.modRules.civilization;
  const cadence=strategy==='regular'?20:5;let time=0;
  for(;time<14400;time+=cadence){
   policy.act(time);if(p.civ.equipment.foodJars>0)break;engine.advance(cadence);
  }
  assert.ok(time<14400,strategy+' reaches Food jars through ordinary play');
  assert.equal(p.civ.equipment.foodBaskets,e.summary().trade.cap);assert.ok(p.civ.equipment.foodJars>0);
  assert.ok(e.supply().storage.food>=200);
  const restored=createBalanceEngine(engine.exportPlayer());t.after(restored.dispose);
  assert.equal(restored.session.modRules.civilization.supply().storage.food,e.supply().storage.food);
  engine.assertIsolated();
  console.log(strategy+' legal Food storage: '+p.civ.equipment.foodBaskets+' woven baskets and first earthenware jar by '+time+' simulated seconds; capacity '+e.supply().storage.food+' (no accepted pacing target).');
 }
});

test('earned caravan income unlocks the five base supply types and retention survives legal rebuilding', t => {
 // Prefixes are legally played from new games. No continuation grants; an
 // extra Water jar enables the 100 Water price after upkeep. Manual checks
 // stay at 5s/20s and compare exact 1s/5s saves through funding and rebuilding.
 for (const strategy of ['active-balanced', 'regular']) {
  const prefix=simulate({strategy,horizonSeconds:14400});assert.equal(prefix.status,'endgame');
  const cadence=strategy==='regular'?20:5,outcomes=[];
  for (const step of [1,5]) {
   const engine=createBalanceEngine(prefix.checkpoint);t.after(engine.dispose);
   const p=engine.player,e=engine.session.modRules.civilization,policy=createPolicy(engine,strategies[strategy]);
   const needsSlots = !p.civ.trade.unlocks.slots;
   const learned=needsSlots?{}:{slots:0},startingMoney=p.money.points.toNumber();let elapsed=0,caravans=0,quotedIncome=0;
   for (;elapsed<14400;elapsed+=cadence) {
    if(e.supply().storage.water<=100)e.startProject('jars');policy.act(elapsed);e.setMerchants(1);
    if(e.sendCaravan()){caravans++;quotedIncome+=p.civ.trade.caravan.reward;}
    for(const [kind,id,cost] of [['retention','supply-retention',10],['slots','supply-slots',100],['speed','supply-speed',1000]]) {
     if(!p.civ.trade.unlocks[kind]&&p.money.points.lt(cost))assert.equal(e.buyUpgrade(id),false);
     if(e.buyUpgrade(id))learned[kind]=elapsed;
    }
    if(['retention','slots','speed'].every(id=>p.civ.trade.unlocks[id])&&e.prestige('money',{depot: 0, food: 1, water: 1, retention:1,slots:1,speed:1}))break;
    for(let part=0;part<cadence;part+=step)engine.advance(Math.min(step,cadence-part));
   }
   assert.ok(elapsed<14400,'Actual caravan earnings fund every unlock and the manifest');
   assert.ok(learned.speed>learned.retention && learned.speed>learned.slots);
   assert.ok(startingMoney+quotedIncome>=1015+(needsSlots?100:0),'Caravan earnings cover all remaining unlocks and five supplies');
   assert.deepEqual(p.civ.trade.active,{depot: 0, food: 1, water: 1, retention:1,slots:1,speed:1});
   assert.equal(p.food.points.toNumber(),110);assert.equal(p.water.points.toNumber(),110);
   const retained={};let rebuild=0;
   for(;rebuild<1800;rebuild+=cadence) {
    const before={homes:p.shelter.homes,craft:p.craft.total.toNumber(),organization:p.organization.total.toNumber()};
    policy.act(rebuild);
    for(const kind of ['craft','organization'])if(before.homes>0&&p[kind].total.gt(before[kind])) {
     assert.ok(p.shelter.homes>=1,'A real lower prestige keeps the completed hut');retained[kind]=rebuild;
    }
    if(retained.craft!==undefined&&retained.organization!==undefined)break;
    for(let part=0;part<cadence;part+=step)engine.advance(Math.min(step,cadence-part));
   }
   assert.ok(rebuild<1800,'Legal rebuilding exercises both lower retention resets');
   outcomes.push({elapsed,learned,caravans,rebuild,retained,save:engine.exportPlayer()});engine.assertIsolated();
  }
  assert.deepEqual(outcomes[0],outcomes[1]);
  const o=outcomes[0];console.log(strategy+' supplies: retention/cap/speed at '+o.learned.retention+'/'+o.learned.slots+'/'+o.learned.speed+'s; fund '+o.elapsed+'s ('+o.caravans+' caravans); both retained lower resets by '+o.rebuild+'s of rebuilding; exact 1s/5s parity (synthetic).');
 }
});


test('Trade delegation ownership leaves time to 1,000 Money unchanged while disabled', t => {
    // Constructed trade settlement. Earn all Money through departures, including
    // provisions replenished by the same expedition orders in each comparison.
    function timeToThousand(crew, ownsDelegation) {
        const engine = createBalanceEngine();
        t.after(engine.dispose);
        const p = engine.player, D = p.points.constructor, rules = engine.session.modRules.civilization;
        p.organization.points = p.organization.best = new D(10);
        p.points = new D(16);
        p.civ.trade.active.slots = 2;
        p.civ.trade.runs = 1;
        p.civ.trade.unlocks.slots = true;
        for (const id of ['crafting','clay','copper','farming','gravity']) p.civ.improvements[id] = true;
        for (const id of ['foodBaskets','foodJars','copperFoodVessels','water-storage','jars','digging','hunting']) p.civ.equipment[id] = 5;
        p.food.points = new D(1300);
        p.water.points = new D(350);
        const order = ['market-contacts','bigger-wagons'];
        p.civ.trade.upgrades['trade-delegation'] = ownsDelegation;
        order.push('mapped-trade-routes');
        assert.ok(rules.setMerchants(crew));
        for (let seconds = 0; seconds < 12000; seconds += 5) {
            if (p.money.points.gte(1000)) {
                assert.equal(p.civ.trade.upgrades['trade-delegation'],ownsDelegation);
                return seconds;
            }
            const next = order.find(id => !p.civ.trade.upgrades[id]);
            if (next) rules.buyUpgrade(next);
            rules.sendCaravan();
            for (const id of ['water','gather','hunt']) rules.dispatch(id);
            engine.advance(5);
        }
        assert.fail('Caravans did not reach 1,000 Money');
    }
    for (const crew of [2,3,5]) {
        const baseline = timeToThousand(crew,false), upgraded = timeToThousand(crew,true);
        assert.equal(upgraded,baseline);
        console.log(crew + ' Merchants to 1,000 Money, seconds without/with Trade delegation',baseline,upgraded);
    }
});

test('earned caravan upgrades progress at active and regular cadence with fixed/rough and reload parity', t => {
 // Constructed entry: Organization 10, eight people, full 460/230 stores,
 // completed containers/tools, farming and a spring. Staffed jobs replenish trade provisions.
 // No Money or upgrades granted. This isolates trade purchases, not the supply-building prefix.
 const {createCaravanUpgradePolicy}=require('../../scripts/balance/policy.cjs');
 const {sections}=require('../../scripts/balance/sections.cjs');
 for(const cadence of [5,20]) {
  const seed=createBalanceEngine();t.after(seed.dispose);
  const p=seed.player,D=p.points.constructor;p.organization.points=p.organization.best=new D(10);
  p.points=new D(8);p.food.points=new D(460);p.water.points=new D(230);
  for(const id of ['crafting','clay','farming','gravity'])p.civ.improvements[id]=true;
  for(const id of ['foodBaskets','foodJars','water-storage','jars','digging','hunting'])p.civ.equipment[id]=3;
  const input=seed.exportPlayer(),outcomes=[];
  for(const chunk of [1,5]) {
   let engine=createBalanceEngine(input);t.after(()=>engine.dispose());
   let policy=createCaravanUpgradePolicy(engine),elapsed=0;const learned={};
   for(;elapsed<12000;elapsed+=cadence) {
    policy.act();
    for(const [id,owned] of Object.entries(engine.player.civ.trade.upgrades))if(owned&&learned[id]===undefined)learned[id]=elapsed;
    if(engine.player.civ.trade.repeat)break;
    for(let part=0;part<cadence;part+=chunk)engine.advance(Math.min(chunk,cadence-part));
    if(elapsed+cadence===1000){const save=engine.exportPlayer();engine.dispose();engine=createBalanceEngine(save);policy=createCaravanUpgradePolicy(engine);}
   }
   assert.ok(elapsed<12000);assert.equal(Object.keys(learned).length,4);assert.equal(learned["civic-administration"],undefined);
   for(const id of Object.keys(learned))assert.equal(sections.find(row=>row.id===id).test(engine.player),true);
   const money=engine.player.money.points.toNumber();let returns=0,paid=0,expected=money;
   for(;returns<600&&paid<2;returns+=cadence){
    policy.act();
    for(let part=0;part<cadence;part+=chunk){
     const trip=engine.player.civ.trade.caravan,seconds=Math.min(chunk,cadence-part);
     if(trip.remaining>0 && trip.remaining<=seconds){
      expected+=Math.round(14000*trip.quality)/1000;
      paid++;
     }
     engine.advance(seconds);
    }
   }
   assert.equal(paid,2,'Real replenishment funds two queued returns');
   assert.ok(Math.abs(engine.player.money.points.toNumber()-expected)<1e-8,'Both upgraded payouts include departure quality');
   assert.ok(engine.player.civ.trade.repeat>0,'Remaining queued trips wait for provisions without disappearing');
   outcomes.push({elapsed,learned,returns,save:engine.exportPlayer()});engine.assertIsolated();
  }
  assert.deepEqual(outcomes[0],outcomes[1]);
  console.log('Caravan upgrades at '+cadence+'s checks: '+JSON.stringify(outcomes[0].learned)+'; exact 1s/5s parity (constructed supply stock, no accepted pacing target).');
 }
});

test('Firelight and Chimneys grow together at active/regular cadence with reload and chunk parity', t => {
 // Constructed entry skips the prefix: MS3, three huts, 3 Craft, 6 Fire, full stores.
 const seed=createBalanceEngine();t.after(seed.dispose);
 const p=seed.player,D=p.points.constructor;
 p.points=new D(5);p.organization.points=new D(3);p.shelter.homes=3;p.shelter.points=new D(14);
 p.craft.points=new D(3);p.civ.fire=6;p.food.points=new D(100);p.water.points=new D(50);
 const saved=seed.exportPlayer(),outcomes=[];
 for(const cadence of [5,20])for(const chunk of [0.5,1,5]) {
  let engine=createBalanceEngine(saved);t.after(()=>engine.dispose());
  const e=engine.session.modRules.civilization;
  assert.equal(e.buyUpgrade('chimneys'),true);assert.equal(e.buyUpgrade('dancingFirelight'),true);
  for(let seconds=0;seconds<40;seconds+=cadence) {
   assert.equal(engine.session.modRules.civilization.buyUpgrade('dancingFirelight'),false);
   for(let part=0;part<cadence;part+=chunk)engine.advance(chunk);
   if(seconds+cadence===20){const save=engine.exportPlayer();engine.dispose();engine=createBalanceEngine(save);}
  }
  assert.ok(engine.player.points.gt(9),'combined growth beats the unbuffed three births');
  assert.ok(engine.player.civ.fire<4,'burnout changes the live reward');
  outcomes.push(engine.exportPlayer());
 }
 for(const save of outcomes)assert.equal(save,outcomes[0]);
 console.log('Firelight + Chimneys: 40 supported seconds, 5s/20s purchase checks, exact 0.5s/1s/5s chunks and reload parity; no accepted pacing target.');
});

test('Water crews and yokes retain overflow and block another haul above capacity with exact step and reload parity',t=>{
 // Constructed section: eight people, three baskets, Crafting and one spendable Craft.
 // Skips acquisition; tests the 10-second trip, purchase, next-trip selection and refill.
 const seed=createBalanceEngine();t.after(seed.dispose);
 const p=seed.player,D=p.points.constructor;
 p.points=new D(8);p.food.points=new D(50);p.water.points=new D(1);
 p.civ.improvements.crafting=true;p.civ.equipment['water-storage']=3;p.craft.points=new D(1);
 const saved=seed.exportPlayer();
 for(const cadence of [5,20]) {
  const results=[];
  for(const step of [.5,1,5]) {
   let engine=createBalanceEngine(saved);t.after(()=>engine.dispose());
   for(let time=0;time<40;time+=cadence) {
    const e=engine.session.modRules.civilization;
    if(time===0) {assert.equal(e.buyUpgrade('buckets'),true);e.setWaterWorkers(3);assert.equal(e.dispatch('water'),true);}
    if(time===20) {e.setWaterWorkers(1);assert.equal(e.dispatch('water'),false,'Overflow blocks another manual collection');}
    for(let part=0;part<cadence;part+=step)engine.advance(step);
    if(time+cadence===20) {const next=engine.exportPlayer();engine.dispose();engine=createBalanceEngine(next);}
   }
   assert.equal(engine.player.civ.actions.water.completed,1);
   assert.equal(engine.player.craft.points.toNumber(),0);
   assert.ok(engine.player.water.points.gt(110),'Full delivery remains above capacity while excess spoils');
   assert.ok(engine.session.modRules.civilization.supply().spoilage.water>0);
   results.push(engine.exportPlayer());
  }
  for(const result of results)assert.equal(result,results[0]);
 }
});

test('Civic administration rebuilds early milestones through the existing active and regular policies',t=>{
 for(const strategy of ['active-balanced','regular']){
  const times=[];
  for(const owned of [false,true]){
   const seed=createBalanceEngine();t.after(seed.dispose);seed.player.civ.trade.upgrades['civic-administration']=owned;
   const result=simulate({strategy,encodedPlayer:seed.exportPlayer(),stopAt:'organization-4',horizonSeconds:3600,wallBudgetSeconds:60});
   assert.equal(result.status,'checkpoint');times.push(result.simulatedSeconds);
  }
  assert.ok(times[1]<=times[0]);console.log(strategy+' rebuild to Organization 4: baseline '+times[0]+'s; Civic '+times[1]+'s (constructed ownership, unchanged policy).');
 }
});

test('staffed trade earns the depot unlock and funds a next-run cap with step and reload parity',t=>{
 const {createDepotPolicy}=require('../../scripts/balance/policy.cjs');
 const seed=createBalanceEngine();t.after(seed.dispose);const p=seed.player,D=p.points.constructor;
 // Constructed developed trading section; all Money for the new unlock and levels is earned.
 p.organization.points=p.organization.best=new D(10);p.points=new D(8);p.food.points=new D(460);p.water.points=new D(230);
 for(const id of ['crafting','clay','farming','gravity'])p.civ.improvements[id]=true;
 for(const id of ['foodBaskets','foodJars','water-storage','jars','digging','hunting'])p.civ.equipment[id]=3;
 for(const id of Object.keys(p.civ.trade.upgrades))p.civ.trade.upgrades[id]=true;
 const input=seed.exportPlayer(),outcomes=[];
 for(const chunk of [1,5]){
  let engine=createBalanceEngine(input);t.after(()=>engine.dispose());let policy=createDepotPolicy(engine),elapsed=0,unlock=null;
  for(;elapsed<100000;elapsed+=20){
   policy.act();if(engine.player.civ.trade.unlocks.depot&&unlock===null)unlock=elapsed;
   if(engine.player.civ.trade.active.depot===3)break;
   assert.equal(engine.player.points.toNumber(),8,'Trade keeps the settlement staffed until prestige');
   for(let part=0;part<20;part+=chunk)engine.advance(chunk);
   if(elapsed+20===1000){const save=engine.exportPlayer();engine.dispose();engine=createBalanceEngine(save);policy=createDepotPolicy(engine);}
  }
  assert.ok(elapsed<100000);assert.ok(unlock>0);assert.equal(engine.player.money.points.toNumber(),0);
  for(const id of ['food','water','retention','slots','speed','depot'])assert.equal(engine.session.modRules.civilization.supplyPurchase(id,0).max,8);
  outcomes.push({elapsed,unlock,save:engine.exportPlayer()});
 }
 assert.deepEqual(outcomes[0],outcomes[1]);console.log('Constructed depot trade: unlock '+outcomes[0].unlock+'s, three depots funded '+outcomes[0].elapsed+'s; exact 1s/5s + reload parity.');
});

test('partial-class semester pays the same Study at active and regular decision cadences', t => {
 const {roughSchedule}=require('../../scripts/balance/rough.cjs');
 const seed=createBalanceEngine(); t.after(seed.dispose);
 const p=seed.player,D=p.points.constructor,e=seed.session.modRules.civilization;
 // Constructed School entry isolates the semester: prior currency earning is skipped.
 p.organization.points=new D(20);p.points=new D(7);
 p.food.points=p.water.points=new D(100);
 p.money.points=new D(22100);p.freeTime.points=new D(5000);
 e.foundSchool('school');e.buildClassroom('school');e.buildClassroom('school');
 const start=seed.exportPlayer();
 for (const cadence of [5,20]) {
  const completion=[];
  for (const mode of ['fixed','rough']) {
   const engine=createBalanceEngine(start);t.after(engine.dispose);
   const rules=engine.session.modRules.civilization;
   assert.equal(rules.startSemester('school',[{id:'1',teachers:1,students:3},{id:'2',teachers:1,students:2}]),true);
   let time=0;
   while(time<60) {
    const step=mode==='fixed'?1:Math.min(roughSchedule(engine,{decisionSeconds:cadence},null,cadence).stepSeconds,cadence-time%cadence,60-time);
    engine.advance(step);time+=step;
    if(time<60)assert.equal(engine.player.civ.school.study,0);
   }
   assert.equal(engine.player.civ.school.study,5);
   assert.equal(engine.player.money.points.toNumber(),0);
   assert.equal(engine.player.freeTime.points.toNumber(),0);
   assert.equal(rules.supply().availableWorkers,7);
   completion.push(time);
  }
  assert.deepEqual(completion,[60,60]);
 }
});

test('Knowledge section uses scrolls, invests in Geometry and finishes Charcoal research at both cadences',t=>{
 const {createKnowledgePolicy}=require('../../scripts/balance/policy.cjs');
 const {sections}=require('../../scripts/balance/sections.cjs');
 const {roughSchedule}=require('../../scripts/balance/rough.cjs');
 const seed=createBalanceEngine();t.after(seed.dispose);
 const p=seed.player,D=p.points.constructor,rules=seed.session.modRules.civilization;
 // Start after conversion and rebuilding. The Science scenario funds five extra slots
 // and grants the corresponding completed equipment, just below both thresholds.
 p.organization.points=new D(20);
 p.money.points=new D(100000);
 assert.ok(rules.buyUpgrade('supply-slots'));
 assert.ok(rules.prestige('money',{slots:5}));
 p.organization.points=new D(20);
 p.money.points=new D(30000);
 p.points=new D(20);
 p.craft.points=new D(10);
 p.food.points=new D(100);
 p.water.points=new D(40);
 assert.ok(rules.foundSchool('school'));
 for(const id of ['writing','math','science']){
  p.civ.school[id].knowledge=40;
 }
 Object.assign(p.civ.improvements,{gravity:true,crafting:true,clay:true,copper:true});
 Object.assign(p.civ.equipment,{bellows:3,pipes:8,copperPipes:8});
 const mathStart=seed.exportPlayer();
 Object.assign(p.civ.equipment,{'water-storage':8,jars:8,copperWaterVessels:8});
 p.water.points=new D(990);
 p.civ.fire=49;
 // Isolate the final Fire production boundary in the current Tier 4 run.
 p.civ.school.science.progress.fire=4999;
 const scienceStart=seed.exportPlayer();
 for(const [goal,start] of [['math-invested',mathStart],['discovery-charcoal',scienceStart]]){
  const checkpoint=sections.find(section=>section.id===goal);
  for(const cadence of [5,20]){
   const results=[];
   for(const mode of ['fixed','rough']){
    const engine=createBalanceEngine(start);t.after(engine.dispose);
    const policy=createKnowledgePolicy(engine);
    assert.ok(!checkpoint.test(engine.player));
    let time=0;
    while(time<300){
     if(time%cadence===0)policy.act();
     if(checkpoint.test(engine.player))break;
     const step=mode==='fixed'?1:roughSchedule(engine,{decisionSeconds:cadence},null,cadence).stepSeconds;
     const dt=Math.min(step,cadence-time%cadence,300-time);
     engine.advance(dt);time+=dt;
    }
    assert.ok(checkpoint.test(engine.player),goal+' stalled '+JSON.stringify(engine.player.civ.school));
    const {writing,math,science}=engine.player.civ.school;
    assert.equal(writing.equipped,'01');
    assert.equal(writing.knowledge,20);
    if(goal==='math-invested'){
     assert.equal(math.invested.arithmetic,10);
     assert.equal(math.invested.geometry,30);
     assert.equal(math.knowledge,0);
     assert.equal(engine.session.modRules.civilization.investMath('geometry','All'),false);
    }else{
     assert.ok(science.earned.charcoal);
     assert.ok(science.progress.fire>=5000);
    }
    engine.assertIsolated();
    results.push(time);
   }
   assert.ok(Math.abs(results[0]-results[1])<=cadence);
   console.log(goal,cadence,'second cadence, fixed / rough',results);
  }
 }
});

test('Writing Keep rebuilds after a Festival with matching active and regular decision windows',t=>{
 const {roughSchedule}=require('../../scripts/balance/rough.cjs');
 const seed=createBalanceEngine();t.after(seed.dispose);
 const p=seed.player,D=p.points.constructor,r=seed.session.modRules.civilization;
 p.civ.festival.runs=1;p.civ.festival.levels.spring=1;
 // Seed a post-school settlement. Buy the supply slot through the normal Money reset.
 p.organization.points=new D(20);
 p.money.points=new D(100000);
 assert.ok(r.buyUpgrade('supply-slots'));
 assert.ok(r.prestige('money',{slots:1}));
 p.organization.points=new D(20);
 p.money.points=new D(10000);
 p.freeTime.points=new D(10);
 assert.ok(r.foundSchool('school'));
 p.civ.school.writing.knowledge=160;
 for(const id of ['01','24','05','06','07','17','28'])assert.ok(r.composeScroll(id));
 Object.assign(p.civ.improvements,{gravity:true,crafting:true,clay:true,copper:true});
 Object.assign(p.civ.equipment,{pipes:4,copperPipes:2});
 const start=seed.exportPlayer();
 for(const cadence of [5,20])for(const pair of ['','24','28']){
  const times=[];
  for(const mode of ['fixed','rough']){
   const engine=createBalanceEngine(start);
   try{
    const rules=engine.session.modRules.civilization;
    if(pair)assert.ok(rules.equipScroll(pair));
    assert.ok(rules.prestige('freeTime'));
    const policy=createPolicy(engine,strategies[cadence===5?'active-balanced':'regular']);
    const seen={};
    let time=0;
    while(time<=7200){
     const civ=engine.player.civ;
     if(rules.fireStatus().available)seen.fire??=time;
     if(civ.improvements.gravity)seen.spring??=time;
     if(rules.resourceAvailable('money')&&rules.resourceAvailable('freeTime'))seen.trade??=time;
     if(civ.improvements.gravity&&civ.equipment.copperPipes)seen.copperFlow??=time;
     if(Object.keys(seen).length===4)break;
     if(time%cadence===0)policy.act(time);
     const step=mode==='fixed'?5:roughSchedule(engine,{decisionSeconds:cadence},null,cadence).stepSeconds;
     const dt=Math.min(step,cadence-time%cadence);
     engine.advance(dt);time+=dt;
    }
    if(pair)assert.equal(seen.spring,0);
    if(pair==='24')assert.equal(seen.fire,0);
    if(pair==='28')assert.equal(seen.copperFlow,0);
    assert.ok(seen.trade>0);
    engine.assertIsolated();
    times.push(seen);
   }finally{engine.dispose();}
  }
  console.log('Writing',cadence,pair||'control',times);
  for(const key of ['fire','spring','trade','copperFlow'])assert.ok(Math.abs(times[0][key]-times[1][key])<=15,key);
 }
});
