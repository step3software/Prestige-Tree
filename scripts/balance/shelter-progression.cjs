const fs=require('node:fs');
const root=require('node:path').resolve(__dirname,'../..');
const {createBalanceEngine}=require(root+'/scripts/balance/engine.cjs');
const engine=createBalanceEngine(),p=engine.player,D=p.points.constructor,e=engine.session.modRules.civilization;
// Constructed timing-only input: learned techniques and three cap supplies.
// No growth wait or resource-gathering prefix is represented.
p.organization.points=new D(1);
for(const id of ['wattleDaub','dryStone','joinery','crafting','clay'])p.civ.improvements[id]=true;
p.civ.trade.unlocks.slots=true;p.civ.trade.runs=1;p.civ.trade.active.slots=3;
p.craft.points=new D(10000);
const rows=[];
while(p.shelter.homes<18 && p.organization.points.lt(30)) {
 const org=p.organization.points.toNumber(),target=e.organizationPopulationRequirement(),start=p.shelter.homes;
 let seconds=0,newHuts=0;
 while(p.shelter.points.lt(target)) {
  p.civ.fire=e.fireStatus().maximum;
  if(!e.startProject('shelter-home'))throw Error('Blocked housing at '+org);
  while(p.civ.project) {
   p.food.points=new D(100);p.water.points=new D(50);
   engine.advance(1);seconds++;
  }
  newHuts++;
 }
 const homes=p.shelter.homes,capacity=p.shelter.points.toNumber();
 p.points=new D(target);
 const keep=e.prestigePreview('organization').retainedHuts;
 if(!e.prestige('organization'))throw Error('Blocked prestige');
 rows.push([org+' → '+p.organization.points.toNumber(),target,start,homes,newHuts,seconds,keep]);
 if(homes===18)break;
}
const header=['Organization','Population needed','Huts at start','Huts before prestige','New huts','Build seconds','Huts kept'];
const text='# Hut construction and Organization loop\n\nAssumptions: Wattle and daub, Dry stone walls and Timber frames already purchased; Organization starts at 1 after those purchases. One manual builder, innate Organization speed, no other construction-speed bonuses. Three active buyable-cap supplies allow six basic, six thatched and six brick huts (18 total); Crafting and Clay learned, enough Craft and Fire available. No retention supplies. First Organization from 0 to 1 needs no huts and is omitted. Fire is replenished before construction; Food and Water are replenished only to isolate construction time; population is set to the exact threshold at prestige, so gathering and growth waits are excluded. This is a constructed comparison, not a fresh-game reachability claim. Without cap supplies the current limit is nine huts.\n\nThe actual commands build only enough housing for the next Organization, then prestige. Some consecutive resets need the same total hut count because thatched/brick huts hold more than four people. Times include rebuilding lost huts and one-second completion rounding.\n\n| '+header.join(' | ')+' |\n| '+header.map(()=> '---').join(' | ')+' |\n'+rows.map(r=>'| '+r.join(' | ')+' |').join('\n')+'\n';
fs.writeFileSync(root+'/docs/shelter-progression.md',text);
console.log(text);engine.dispose();
