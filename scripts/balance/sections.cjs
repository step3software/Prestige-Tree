// Resource checkpoints are observed through the actual shipped state. Separate
// branch entries retain their timings; the final checkpoint covers the staffed opening.
const sections = [
  {id:'supported-eight',name:'8 supported people',test:p=>p.points.gte(8)},
  ...Array.from({length:10},(_,index)=>({id:'organization-'+(index+1),name:'Organization milestone '+(index+1),test:p=>p.organization.points.gte(index+1)})),
  {id:'overseer',name:'Food repeat orders earned',test:p=>p.civ.improvements.overseer},
  {id:'water-flow',name:'Worker-free Water',test:p=>p.civ.improvements.gravity},
  {id:'farming',name:'Farming cycles',test:p=>p.civ.improvements.farming},
  {id:'craft',name:'First Craft',test:p=>p.craft.total.gte(1)},
  {id:'organization',name:'First Organization',test:p=>p.organization.points.gte(1)},
  {id:'wattle-daub',name:'Hut work reduction purchased',test:p=>p.civ.improvements.wattleDaub},
  {id:'dancing-firelight',name:'Fire growth upgrade purchased',test:p=>p.civ.improvements.dancingFirelight},
  {id:'dry-stone',name:'Dry stone retention purchased',test:p=>p.civ.improvements.dryStone},
  {id:'chimneys',name:'Hut growth upgrade purchased',test:p=>p.civ.improvements.chimneys},
  ...['crafting','clay','copper'].map(id=>({id:'material-'+id,name:id+' learned',test:p=>p.civ.improvements[id]})),
  {id:'council',name:'Council of Elders unlocked',test:p=>p.organization.points.gte(9)},
  {id:'council-staffed',name:'Council scale raised with actual workers',test:p=>p.organization.points.gte(9)&&p.civ.councilScale>=1},
  {id:'food-storage-woven',name:'Woven Food storage',test:p=>p.civ.equipment.foodBaskets>0},
  {id:'food-storage-earthenware',name:'Earthenware Food storage',test:p=>p.civ.equipment.foodJars>0},
  {id:'food-storage-copper',name:'Copper Food vessels completed',test:p=>p.civ.equipment.copperFoodVessels>0},
  {id:'water-storage-copper',name:'Copper Water vessels completed',test:p=>p.civ.equipment.copperWaterVessels>0},
  {id:'copper-pipes',name:'Copper spring pipes completed',test:p=>p.civ.equipment.copperPipes>0},
  {id:'endgame',name:'Opening chapter complete',test:p=>p.civ.improvements.overseer && p.civ.improvements.gravity && p.civ.improvements.farming && p.organization.points.gte(10) && p.civ.improvements.copper &&
    ['roofs','bricks','hunting','digging','jars','clayPots','pipes','copperPipes','copperAxes','butchery','copperPots','sickles','foodBaskets','foodJars','bellows'].every(id=>p.civ.equipment[id]>0)},
  {id:'trade-discovered',name:'Money unlocked',test:(p,s)=>s.modRules.civilization.resourceAvailable('money')},
  {id:'time-discovered',name:'Time unlocked',test:(p,s)=>s.modRules.civilization.resourceAvailable('freeTime')},
  {id:'school-tier',name:'School tier unlocked',test:(p,s)=>s.modRules.civilization.resourceAvailable('math')},
  ...['math','writing','science'].flatMap(id=>[
    {id:id+'-school',name:id+' school founded',test:p=>p.civ.school[id].founded},
    {id:id+'-study',name:id+' Study earned',test:p=>p.civ.school[id].study>0},
    {id:id+'-knowledge',name:id+' Knowledge earned',test:p=>p.civ.school[id].knowledge>0},
  ]),
  {id:'money-prestige',name:'First funded expedition',test:p=>p.civ.trade.runs>0},
  {id:'food-supplies',name:'Food expedition supplies active',test:p=>p.civ.trade.active.food>0},
  {id:'water-supplies',name:'Water expedition supplies active',test:p=>p.civ.trade.active.water>0},
  {id:'retention-supplies-unlocked',name:'Buyable retention supplies learned',test:p=>p.civ.trade.unlocks.retention},
  {id:'retention-supplies',name:'Buyable retention supplies active',test:p=>p.civ.trade.active.retention>0},
  {id:'cap-supplies-unlocked',name:'Buyable-cap supplies learned',test:p=>p.civ.trade.unlocks.slots},
  {id:'speed-supplies-unlocked',name:'Worker-speed supplies learned',test:p=>p.civ.trade.unlocks.speed},
  ...['market-contacts','bigger-wagons','mapped-trade-routes','civic-administration','caravan-office'].map(id=>({id,name:id+' purchased',test:p=>p.civ.trade.upgrades[id]})),
  {id:'depot-unlocked',name:'Supply depot learned',test:p=>p.civ.trade.unlocks.depot},
  {id:'depot-active',name:'Supply depots active',test:p=>p.civ.trade.active.depot>0},
  {id:'time-prestige',name:'First Festival',test:p=>p.civ.festival.runs>0},
  {id:'tier-three-cycle',name:'Both tier-three runs complete',test:p=>p.civ.trade.runs>0&&p.civ.festival.runs>0},
  ...['spring','summer','autumn','winter','year','month','week','day','hour','minute','second'].map(id=>({
    id:'festival-'+id,name:id+' challenge level completed',test:p=>p.civ.festival.levels[id]>0})),
];
const progressionLayers=['food','water','shelter','craft','organization'];
module.exports={sections,progressionLayers};
