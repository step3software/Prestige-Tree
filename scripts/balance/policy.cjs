// Policies use only real content commands at the named manual cadence.
const strategies={
  'active-trade-first':{decisionSeconds:5,first:'craft',tierThree:true,firstBranch:'money'},
  'regular-trade-first':{decisionSeconds:300,earlyDecisionSeconds:20,first:'craft',tierThree:true,firstBranch:'money'},
  'active-time-first':{decisionSeconds:5,first:'craft',tierThree:true,firstBranch:'freeTime'},
  'regular-time-first':{decisionSeconds:300,earlyDecisionSeconds:20,first:'craft',tierThree:true,firstBranch:'freeTime'},
  'active-balanced':{decisionSeconds:5,first:'craft'},
  'active-organization':{decisionSeconds:5,first:'organization'},
  regular:{decisionSeconds:300,earlyDecisionSeconds:20,first:'craft'},
};
function seedFields(economy,p) {
  if (!p.civ.improvements.farming || !p.civ.farmers) return;
  while (p.civ.field.plan.length < 3 && p.food.points.gte(20 + 5 * 2 ** p.civ.field.plan.length)) {
    if (!economy.changePlots(1)) break;
  }
}
function createPolicy(engine,settings,onAction=()=>{}){
  const economy=engine.session.modRules.civilization;
  const counts={},recent=[];
  function record(type,layer,time,id){
    counts[type]=(counts[type]||0)+1;
    recent.push({time,type,layer,...(id?{id}:{})});
    if(recent.length>50)recent.shift();
    onAction(time);
  }
  function act(time){
    const p=engine.player;
    // House retention is purchased; milestone ten no longer preserves huts.
    for(const id of ['wattleDaub','buckets','dryStone','rootCellars','joinery','chimneys','dancingFirelight','crafting','clay','copper','gravity','waterReserves','rationing','farming','hearth','sluice','autonomousFood']){
      // Keep Craft for progression until extra storage can provision caravans.
      if(id==='rootCellars' && !economy.resourceAvailable('money'))continue;
      if(economy.buyUpgrade(id))record('upgrade',id,time);
    }
    const finishedEquipment=['roofs','hunting','digging','jars','bricks','clayPots','pipes','copperPipes','copperAxes','butchery','copperPots','sickles','foodBaskets','foodJars','bellows'].every(id=>p.civ.equipment[id]>0);
    // Early Bellows alone must not end the Craft saving phase after Copper.
    const developingEquipment=p.organization.points.gte(10)&&p.civ.improvements.copper&&['clayPots','hunting','digging','pipes','copperAxes','butchery','sickles'].some(id=>p.civ.equipment[id]>0);
    // Bank for one of every final tier and all predecessor copies at the current slot cap.
    // Spending Organization on upgrades changes which Craft batches reach this point.
    // Final tiers and bellows cost 20 Craft; each predecessor slot adds 8 Craft.
    // Food/Water storage bought before Copper must not end this banking phase.
    const slotCap=3+p.civ.trade.active.slots;
    const equipmentCraftReserve=20+8*slotCap;
    const nextMaterial=!p.civ.improvements.crafting?12:!p.civ.improvements.clay?25:!p.civ.improvements.copper?35:finishedEquipment?0:equipmentCraftReserve;
    // Before staffed orders, retain the original legal Organization/Craft bootstrap.
    // Later bank material purchases in bounded population cycles rather than
    // spending every earned Craft on optional storage.
    if(p.organization.points.lt(1)){
      if(economy.prestigeGain('organization')&&economy.prestige('organization'))record('prestige','organization',time);
    }else if(p.craft.total.lt(1)){
      const first=settings.first==='organization'&&p.organization.points.lt(2)?'organization':'craft';
      if(economy.prestigeGain(first)&&economy.prestige(first))record('prestige',first,time);
    }else if(p.organization.points.lt(3)){
      if(economy.prestigeGain('organization')&&economy.prestige('organization'))record('prestige','organization',time);
    }else{
      const saving=!developingEquipment&&p.craft.points.lt(nextMaterial);
      const craftPopulation=Math.min(p.shelter.points.toNumber(),24,economy.organizationPopulationRequirement()+4);
      if(saving && p.points.gte(craftPopulation)){
        if(economy.prestige('craft'))record('prestige','craft',time);
      }else if(p.organization.points.lt(10)&&(!saving||p.civ.improvements.crafting&&p.organization.points.lt(10))&&economy.prestigeGain('organization')){
        if(economy.prestige('organization'))record('prestige','organization',time);
      }
    }
    for(const id of ['education','culture']){
      const target=id==='education'?8:1;
      const held=id==='education'?p[id].points:p[id].total;
      if(held.lt(target) && economy.canInvest(id) && economy.invest(id))record('investment',id,time);
    }
    if(economy.fireStatus().available){
      const fire=economy.fireStatus(), material=economy.materialRows().find(row=>!row.owned);
      const goal=Math.min(fire.maximum,material?.costs.fire || 0);
      const tendingNeeded=Math.max(3,Math.ceil((goal*goal/60)/(0.5+1.5*(goal/fire.maximum)**2))+1);
      const target=Math.max(0,Math.min(tendingNeeded,economy.workerLimit(),p.points.toNumber()-7,economy.supply().availableWorkers+p.civ.fireTenders));
      if(target!==p.civ.fireTenders && economy.setFireTenders(target))record('fire-tending','fire',time);
    }
    if(economy.councilAvailable()){
      const scale=Math.min(economy.summary().councilWorkerCap,1+Math.floor(p.points.toNumber()/15));
      if(scale>p.civ.councilScale && economy.setCouncilScale(scale))record('council-scale','organization',time);
    }
    if(economy.summary().rostersAvailable){
      const workers=Math.max(1,Math.min(economy.workerLimit(),Math.floor(p.points.toNumber()/6)));
      if(economy.setOverseers('food',workers))record('staffing','food',time);
    }
    if (p.civ.improvements.farming && !p.civ.farmers && economy.supply().availableWorkers >= 5 &&
        economy.setFarmers(3)) record('staffing','food',time);
    seedFields(economy,p);
    for(const id of ['gather','hunt']){
      const action=economy.actionDefinition(id);
      const cap=economy.summary().foodRepeatCap;
      if(action.unlocked && action.repeatAvailable && action.repeat<cap && economy.setRepeat(id,cap))record('automation',id,time);
    }
    if(!p.civ.project){
      const material=economy.materialRows().find(row=>!row.owned);
      const fireNeeded=material ? material.costs?.fire || 0 : 0;
      const needsFireCapacity=p.shelter.homes<Math.ceil((fireNeeded-10)/2);
      const targetHousing=p.organization.points.lt(10)?Math.max(12,economy.organizationPopulationRequirement(),p.craft.points.lt(nextMaterial)?24:0):24;
      // Save for permanent knowledge before optional physical equipment, which
      // resets on prestige. After milestone ten build one of each family.
      const equipment=economy.equipmentProjects().find(item=>!item.organizationCost&&(item.level<1||['foodBaskets','water-storage','clayPots','pipes','hunting','digging'].includes(item.id)&&item.level<slotCap)&&economy.canStartProject(item.id));
      // The equipment checkpoint needs a brick hut; rebuild its predecessors
      // after prestige instead of relying on the removed milestone-ten retention.
      const needsBrickHut=p.organization.points.gte(10)&&p.civ.improvements.clay&&p.civ.equipment.bricks<1;
      const needsTradeStorage=!p.civ.improvements.copper && p.organization.points.gte(10) && p.civ.equipment.foodBaskets<1;
      const earlyBellows=p.civ.improvements.crafting && !p.civ.improvements.copper &&
        !p.civ.equipment.bellows && p.shelter.points.gte(12) && economy.canStartProject('bellows');
      const next=earlyBellows?'bellows':needsTradeStorage?'foodBaskets':p.shelter.points.lt(targetHousing)||needsBrickHut||needsFireCapacity?'shelter-home':
        p.organization.points.gte(10)&&p.civ.improvements.copper&&(p.craft.points.gte(equipmentCraftReserve)||developingEquipment)&&equipment?equipment.id:null;
      if(next && economy.startProject(next))record('construction',next.split('-')[0],time,next);
    }
    for(const id of ['water','gather','hunt']){
      if(id==='water') {
        // Fill the missing storage with full loads while keeping one Food worker free.
        economy.setWaterWorkers(1);
        const load=economy.actionDefinition('water').reward;
        const needed=Math.ceil((economy.supply().storage.water-p.water.points.toNumber())/load);
        economy.setWaterWorkers(Math.max(1,Math.min(5,needed,economy.supply().availableWorkers-1)));
      }
      const action=economy.actionDefinition(id);
      if(p[action.resource].points.lt(economy.supply().storage[action.resource]-1) && economy.dispatchIfFree(id))record('dispatch',action.resource,time,id);
    }
    const needsCopperSlots=!p.civ.improvements.copper && p.civ.trade.active.slots<1;
    const mayTrade=!settings.tierThree || settings.firstBranch==='money' || p.civ.festival.runs>0;
    if(needsCopperSlots && mayTrade && economy.resourceAvailable('money')) {
      economy.setMerchants(1);
      if(economy.sendCaravan())record('caravan','money',time);
      if(economy.buyUpgrade('supply-slots'))record('upgrade','supply-slots',time);
      if(economy.buySupply('slots',1))record('supplies','money',time);
      if(p.civ.trade.pending.slots>=1&&economy.prestige('money'))record('tier-prestige','money',time);
    }
    if(settings.tierThree){
      const tradeFirst = settings.firstBranch === 'money';
      const canTrade = tradeFirst || p.civ.festival.runs > 0;
      const canFestival = !tradeFirst || p.civ.trade.runs > 0;
      if(!needsCopperSlots&&canTrade&&economy.resourceAvailable('money')&&p.civ.trade.runs===0){
        economy.setMerchants(1);
        if(economy.sendCaravan())record('caravan','money',time);
        if(economy.buySupply('food',1))record('supplies','money',time);
        if(economy.prestige('money'))record('tier-prestige','money',time);
      }
      if (canFestival && economy.resourceAvailable('freeTime') && !p.civ.festival.runs) {
        if (!p.civ.festival.challenge) {
          if (economy.startFestivalChallenge('spring')) record('challenge', 'spring', time);
        } else if (economy.prestige('freeTime')) record('tier-prestige', 'freeTime', time);
      }
    }
    engine.refresh();
  }
  return {act,counts,recent};
}
/** Bounded caravan section: earn upgrades in price order using the real guards. */
function createCaravanUpgradePolicy(engine, foodReserve = 0) {
  const economy=engine.session.modRules.civilization,p=engine.player;
  const order=['market-contacts','bigger-wagons','mapped-trade-routes','civic-administration','caravan-office'];
  return {act() {
    const next=order.find(id=>!p.civ.trade.upgrades[id] && (id!=="civic-administration" || p.organization.points.gte(25)));
    if(next)economy.buyUpgrade(next);
    economy.setMerchants(1);
    if (foodReserve) {
      // A queued repeat can spend the last Food between decisions.
      const {cost} = economy.summary().trade.caravan;
      if (p.food.points.gte(cost + foodReserve)) economy.sendCaravan();
    } else if(p.civ.trade.upgrades['caravan-office'])economy.setCaravanRepeat(5);
    else economy.sendCaravan();
    if (!p.civ.farmers && economy.supply().availableWorkers >= 5) economy.setFarmers(3);
    seedFields(economy,p);
    for(const id of ['water','gather','hunt'])economy.dispatchIfFree(id);
  }};
}
/** Continue staffed trade through the depot unlock and a three-depot funded run. */
function createDepotPolicy(engine) {
  const caravan=createCaravanUpgradePolicy(engine, 20),economy=engine.session.modRules.civilization,p=engine.player;
  return {act() {
    caravan.act();
    if(!p.civ.trade.unlocks.depot)economy.buyUpgrade('supply-depots');
    if(p.civ.trade.unlocks.depot && p.civ.trade.active.depot===0)economy.prestige('money',{depot:3});
  }};
}
function createSchoolPolicy(engine) {
  const economy = engine.session.modRules.civilization;
  const p = engine.player;
  return {act() {
    if (p.civ.school.study) return;
    economy.foundSchool('school');
    if (Object.keys(p.civ.school.classrooms).length < 2) economy.buildClassroom('school');
    const school = economy.node('school');
    if (school.classrooms.length === 2) economy.startClass('school', '1');
    const needMoney = !school.founded || school.classrooms.length < 2 ||
      (!school.classrooms[0].remaining && p.money.points.lt(school.startCost.money));
    if (needMoney) {
      economy.setMerchants(1);
      economy.sendCaravan();
    }
    if (p.food.points.lt(25)) economy.dispatchIfFree('gather');
    if (p.water.points.lt(25)) economy.dispatchIfFree('water');
  }};
}
function createCopperStoragePolicy(engine) {
  const economy = engine.session.modRules.civilization;
  const p = engine.player;
  return {act() {
    const unfinished = [['copperFoodVessels', 'Food storage'], ['copperWaterVessels', 'Water containers']]
      .find(([id]) => !p.civ.equipment[id]);
    if (!unfinished) return;
    const next = economy.equipmentProjects().find(project => project.stackName === unfinished[1]);
    if (next) economy.startProject(next.id);
  }};
}
function createKnowledgePolicy(engine) {
  const rules = engine.session.modRules.civilization;
  const {writing, math} = engine.player.civ.school;
  return {act() {
    if (!writing.library['01']) rules.composeScroll('01');
    if (!writing.equipped) rules.equipScroll('01');
    rules.setCouncilScale(3);
    rules.setFireTenders(14);
    if (!rules.mathKnown(math,'geometry')) rules.investMath('arithmetic','25%');
    else if (math.knowledge) rules.investMath('geometry','All');
  }};
}
module.exports={createKnowledgePolicy,strategies,createPolicy,createCaravanUpgradePolicy,createDepotPolicy,createSchoolPolicy,createCopperStoragePolicy};
