const {test,expect}=require('@playwright/test');
const node=(page,name)=>page.getByRole('button',{name:new RegExp('^'+name+',')});
async function settlement(page){
 await page.goto('/');await expect(page.locator('#app')).toBeVisible();
 await page.evaluate(()=>{
  gameUI.session.runtimeServices.gameRuntime.stop();const p=gameUI.session.saveState.player;
  p.craft.points=new Decimal(500);p.organization.points=new Decimal(10);p.organization.best=new Decimal(10);
  p.civ.fire=10;p.food.points=new Decimal(50);p.water.points=new Decimal(50);
 });
 await node(page,'Craft').click();
}

// Explicit funding isolates rendering/payment tests from the progression prefix.
async function learnMaterial(page,id){
 await page.evaluate(id=>{gameUI.session.saveState.player.civ.fire={crafting:0,clay:20,copper:30}[id];},id);
 await page.getByTestId('material-'+id).locator('.material-unlock').press('Enter');
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.fire)).toBe(0);
 await page.evaluate(()=>{gameUI.session.saveState.player.civ.fire=10;});
}

for (const width of [1280,320]) test(`buyables hide unbuilt locks and keep disabled built levels at ${width}px`, async ({page}) => {
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.setViewportSize({width,height:800});await settlement(page);
 await learnMaterial(page,'clay');
 await node(page,'Water').click();
 await expect(page.getByTestId('buyable-water-storage')).toHaveCount(0);
 // Clay alone unlocks neither the first basket nor pipes without the spring.
 await expect(page.getByTestId('water-buyables')).toHaveCount(0);
 await expect(page.getByTestId('buyable-pipes')).toHaveCount(0);
 await page.evaluate(()=>{gameUI.session.saveState.player.civ.improvements.clay=false;});
 await expect(page.getByTestId('water-buyables')).toHaveCount(0);
 await node(page,'Craft').click();await page.getByTestId('material-crafting').locator('.material-unlock').press('Enter');
 await node(page,'Water').click();
 const baskets=page.getByTestId('buyable-water-storage');
 for(let copy=1;copy<=3;copy++){await baskets.press('Enter');await page.evaluate(()=>gameUI.session.advance(30));}
 await expect(baskets).toBeDisabled();await expect(baskets).toContainText('Tightly woven baskets: 3/3');
 await expect(page.getByTestId('buyable-jars')).toHaveCount(0);
 await expect(page.getByTestId('water-buyables')).not.toContainText('Learn');
 expect((await baskets.boundingBox()).height).toBe(200);
 await page.evaluate(()=>gameUI.commands.save());await page.reload();
 await page.evaluate(()=>gameUI.session.runtimeServices.gameRuntime.stop());
 await expect(baskets).toBeDisabled();await expect(baskets).toContainText('Tightly woven baskets: 3/3');
 await node(page,'Craft').click();await learnMaterial(page,'clay');
 await node(page,'Water').click();await expect(baskets).toHaveCount(0);
 const jars=page.getByTestId('buyable-jars');await expect(jars).toBeEnabled();
 await jars.press('Enter');await page.evaluate(()=>gameUI.session.advance(30));
 await expect(jars).toContainText('Earthenware water jars: 1/3');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(errors).toEqual([]);
});

test('Clay pipes show and charge Fire, blocking construction below the price',async({page})=>{
 await settlement(page);
 await page.getByTestId('material-crafting').locator('.material-unlock').click();
 await learnMaterial(page,'clay');
 await node(page,'Water').click();
 const pipes=page.getByTestId('buyable-pipes');
 await expect(pipes).toHaveCount(0);
 await page.getByRole('button',{name:/^Gravity-fed spring/}).click();
 await expect(pipes).toContainText('2 Craft');await expect(pipes).toContainText('2 Fire');
 await page.evaluate(()=>{gameUI.session.saveState.player.civ.fire=1.99;});
 await expect(pipes).toBeDisabled();
 await page.evaluate(()=>{gameUI.session.saveState.player.civ.fire=2;});
 await expect(pipes).toBeEnabled();await pipes.click();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.fire)).toBe(0);
 await page.evaluate(()=>{gameUI.commands.save();});await page.reload();
 await page.evaluate(()=>{gameUI.session.runtimeServices.gameRuntime.stop();gameUI.session.advance(30);});
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.equipment.pipes)).toBe(1);
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.fire)).toBe(0);
 await expect(pipes).toContainText('2 Fire');await expect(pipes).toBeDisabled();
});

for (const width of [1280, 320]) test(`pipe tiers add flow and retain one purchase button at ${width}px`, async ({page}) => {
 await page.setViewportSize({width, height:800});await settlement(page);
 await learnMaterial(page,'clay');
 await page.evaluate(()=>{gameUI.session.saveState.player.civ.improvements.gravity=true;});
 await node(page,'Water').click();
 const clay=page.getByTestId('buyable-pipes');
 await expect(clay).toContainText('Spring flow +5 Water/min per pipe.');
 const headerBefore=await page.locator('.masthead').boundingBox();
 const base=await page.evaluate(()=>gameUI.session.modRules.civilization.supply().passiveProduction.water);
 for(let copy=1;copy<=3;copy++){
  await page.evaluate(()=>{gameUI.session.saveState.player.civ.fire=2;});
  await clay.press('Enter');await page.evaluate(()=>gameUI.session.advance(30));
  expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().passiveProduction.water)).toBeCloseTo(base+5*copy);
 }
 const copper=page.getByTestId('buyable-copperPipes');
 await expect(copper).toHaveCount(0);await expect(clay).toBeDisabled();await expect(clay).toContainText('Clay pipes: 3/3');
 await node(page,'Craft').click();await learnMaterial(page,'copper');
 await node(page,'Water').click();
 await expect(clay).toHaveCount(0);await expect(copper).toBeEnabled();
 await expect(copper).toContainText('Spring flow +10 Water/min per pipe');await expect(copper).toContainText('3 Craft');
 await expect(copper).toContainText('Clay pipes: 3/3');
 expect((await copper.boundingBox()).height).toBe(200);
 expect(await copper.evaluate(el=>el.scrollHeight<=el.clientHeight)).toBe(true);
 const headerAfter=await page.locator('.masthead').boundingBox();
 expect(headerAfter.height).toBe(headerBefore.height);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await copper.press('Enter');await page.evaluate(()=>gameUI.session.advance(45));
 expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().passiveProduction.water)).toBeCloseTo(base+25);
 await page.evaluate(()=>gameUI.commands.save());await page.reload();
 await page.evaluate(()=>gameUI.session.runtimeServices.gameRuntime.stop());
 await expect(copper).toContainText('Copper pipes: 1/3');
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.equipment.copperPipes)).toBe(1);
 await copper.scrollIntoViewIfNeeded();
 await page.screenshot({path:`test-results/pipes-${width}.png`,fullPage:true});
});
test('Craft sells materials while Water equipment repeats and resets its displayed price through reload',async({page})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));await settlement(page);
 await page.getByTestId('material-crafting').locator('.material-unlock').press('Enter');
 await expect(page.getByTestId('material-rows').getByRole('button')).toHaveCount(4);
 await expect(page.getByTestId('craft-buyables')).toHaveCount(0);
 await node(page,'Water').click();const baskets=page.getByTestId('water-buyables').getByRole('button',{name:/^Tightly woven baskets/});
 await expect(baskets).toContainText('1 Craft');await baskets.press('Enter');await expect(baskets).toBeDisabled();
 await page.evaluate(()=>gameUI.session.advance(12));await expect(baskets).toContainText('Tightly woven baskets: 1/3');await expect(baskets).toContainText('1 Craft');
 await expect(page.locator('.action-stats').filter({hasText:/34 Water/})).toBeVisible();await expect(page.locator('.storage-line')).toContainText('/ 70');
 await expect(baskets).toBeEnabled();await baskets.click();await page.evaluate(()=>gameUI.session.advance(17));
 await expect(baskets).toContainText('Tightly woven baskets: 2/3');await expect(baskets).toContainText('1 Craft');
 await expect(page.locator('.action-stats').filter({hasText:/34 Water/})).toBeVisible();await expect(page.locator('.storage-line')).toContainText('/ 90');
 await page.evaluate(()=>{gameUI.session.saveState.player.points=new Decimal(48);});await node(page,'Organization').click();
 await expect(page.locator('.prestige-box details')).toContainText('Tightly woven baskets');await page.getByRole('button',{name:'Develop Organization',exact:true}).click();
 await page.getByRole('button',{name:'Confirm development',exact:true}).click();await node(page,'Water').click();
 await expect(baskets).toContainText('Tightly woven baskets: 0/3');await expect(baskets).toContainText('1 Craft');await expect(page.locator('.action-stats').filter({hasText:/14 Water/})).toBeVisible();
 await page.evaluate(()=>gameUI.commands.save());await page.reload();await expect(baskets).toContainText('Tightly woven baskets: 0/3');expect(errors).toEqual([]);
});
test('equipment families stay as resource stacks and material knowledge never upgrades existing copies',async({page})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));await settlement(page);
 for(const id of ['crafting','clay','copper'])await learnMaterial(page,id);
 await expect(page.getByTestId('material-rows').getByRole('button')).toHaveCount(4);await expect(page.locator('.material-items')).toHaveCount(0);
 await page.evaluate(()=>{gameUI.session.saveState.player.civ.improvements.gravity=true;});
 const groups={Food:['Woven food baskets','Wooden spears','Digging sticks'],Water:['Tightly woven baskets','Clay pipes'],Shelter:['Build a new hut','Copper axes']};
 for(const [tab,names] of Object.entries(groups)){
  await node(page,tab).click();const panel=page.getByTestId(tab.toLowerCase()+'-buyables');
  for(const name of names){const button=panel.getByRole('button',{name:new RegExp('^'+name)});await expect(button).toBeVisible();if(name.startsWith('Copper'))await expect(button).toContainText('3 Craft');if(name==='Clay pipes')await expect(button).toContainText('2 Craft');}
  for(const width of [1280,390]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:'test-results/equipment-'+tab+'-'+width+'.png',fullPage:true});}
 }
 await node(page,'Food').click();
 const spears=page.getByTestId('buyable-hunting'),knives=page.getByTestId('buyable-butchery');
 await expect(knives).toHaveCount(0);
 for(let i=0;i<3;i++){
  await spears.press('Enter');
  await page.evaluate(()=>gameUI.session.advance(12));
 }
 await expect(spears).toHaveCount(0);
 await expect(knives).toContainText('Wooden spears: 3/3');
 await expect(knives).toContainText('3 Craft');
 await expect(knives).toContainText('3 Fire');
 const sticks=page.getByTestId('buyable-digging'),sickles=page.getByTestId('buyable-sickles');
 await page.evaluate(()=>{gameUI.session.saveState.player.civ.improvements.farming=true;});
 for(let i=0;i<3;i++){
  await expect(sickles).toHaveCount(0);
  await expect(sticks).toContainText('Gather yield ×1.5 per level');
  await sticks.press('Enter');
  await page.evaluate(()=>gameUI.session.advance(12));
 }
 await expect(sticks).toHaveCount(0);
 await expect(sickles).toContainText('Digging sticks: 3/3');
 await expect(sickles).toContainText('Harvest time −25%');
 await expect(sickles).toContainText('3 Craft');
 await expect(sickles).toContainText('3 Fire');
 await node(page,'Energy').click();const vessels=page.getByTestId('cooking-vessels');await expect(vessels.getByRole('button')).toHaveCount(2);
 const clay=page.getByTestId('buyable-clayPots');await expect(clay).toBeEnabled();await expect(clay).toContainText('2 Craft');
 await expect(clay.locator('.project-cost')).toContainText('work');
 await expect(vessels).not.toContainText('Laborer');
 for(let i=0;i<3;i++){await page.evaluate(()=>{gameUI.session.saveState.player.civ.fire=10;});await clay.press('Enter');await page.evaluate(()=>gameUI.session.advance(30));}
 await page.evaluate(()=>{gameUI.session.saveState.player.civ.fire=3;});
 const copper=vessels.getByRole('button',{name:/^Copper pots/});await expect(copper).toBeEnabled();
 await expect(copper).toContainText('Clay cooking pots: 3/3');await expect(copper).toContainText('3 Craft');
 await expect(page.getByRole('button',{name:/^Fuel stores|^Improved hearths|^Charcoal clamps/})).toHaveCount(0);expect(errors).toEqual([]);
});

test('housing advances through three work-only, three thatched and three brick huts without retroactive upgrades',async({page})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));await settlement(page);
 await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.food.points=new Decimal(1000000);p.water.points=new Decimal(1000000);});
 const buildThree=async(name)=>{
  for(let i=0;i<3;i++){
   await page.evaluate(()=>{gameUI.session.saveState.player.civ.fire=10;});
   const button=page.getByTestId('shelter-buyables').getByRole('button',{name:new RegExp('^'+name)});
   await expect(button).toBeEnabled();await button.press('Enter');
   await page.evaluate(()=>gameUI.session.advance(Math.ceil(gameUI.session.saveState.player.civ.projectRequiredWork/2.5)+1));
  }
 };
 await node(page,'Shelter').click();await expect(page.getByTestId('buyable-shelter-home').locator('.project-cost')).toHaveText(/^\d+ work$/);
 await buildThree('Build a new hut');expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.points.toNumber())).toBe(14);
 const thatch=page.getByTestId('buyable-shelter-home');await expect(thatch).toBeDisabled();await expect(thatch).toContainText('Basic huts: 3/3');await expect(thatch).toContainText('Maxed');await expect(thatch).not.toContainText('Learn');
 await node(page,'Craft').click();await page.getByTestId('material-crafting').locator('.material-unlock').click();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.points.toNumber())).toBe(14);
 await node(page,'Shelter').click();await expect(thatch).toContainText('1 Craft');await buildThree('Build a thatched hut');
 expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.points.toNumber())).toBe(29);
 await node(page,'Craft').click();await learnMaterial(page,'clay');
 expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.points.toNumber())).toBe(29);
 await node(page,'Shelter').click();await buildThree('Build a brick hut');
 const brick=page.getByTestId('buyable-shelter-home');await expect(brick).toBeDisabled();await expect(brick).toContainText('Brick huts: 3/3');await expect(brick).toContainText('Maxed');
 expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.points.toNumber())).toBe(47);
 await page.evaluate(()=>gameUI.commands.save());await page.reload();await expect(brick).toBeDisabled();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.points.toNumber())).toBe(47);
 await page.setViewportSize({width:390,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:'test-results/housing-stacks-390.png',fullPage:true});expect(errors).toEqual([]);
});


test('Food containers keep the maxed current tier until the next material unlocks',async({page})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));await settlement(page);
 await page.getByTestId('material-crafting').locator('.material-unlock').click();
 await node(page,'Food').click();
 const baskets=page.getByTestId('buyable-foodBaskets');
 await expect(baskets).toContainText('1 Craft');await expect(baskets).not.toContainText('Earthenware');
 const waterBefore=await page.evaluate(()=>gameUI.session.modRules.civilization.supply().storage.water);
 for(let copy=1;copy<=3;copy++){
  await baskets.click();await page.evaluate(()=>gameUI.session.advance(30));
  expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().storage.food)).toBe(100+40*copy);
 }
 await expect(baskets).toBeDisabled();await expect(baskets).toContainText('Woven food baskets: 3/3');await expect(baskets).toContainText('Maxed');
 await expect(baskets).not.toContainText('Learn');
 const jars=page.getByTestId('buyable-foodJars');
 await expect(page.getByRole('button',{name:/Earthenware food jars/})).toHaveCount(0);
 await expect(page.getByTestId('food-buyables')).not.toContainText('Earthenware food jars');
 await node(page,'Craft').click();await learnMaterial(page,'clay');
 await node(page,'Food').click();await expect(jars).toBeEnabled();await expect(jars).toContainText('Earthenware food jars');
 await expect(jars).toContainText('2 Craft');await expect(jars).toContainText('2 Fire');
 await jars.click();await page.evaluate(()=>gameUI.session.advance(30));
 expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().storage.food)).toBe(300);
 expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().storage.water)).toBe(waterBefore);
 await page.evaluate(()=>gameUI.commands.save());await page.reload();await page.evaluate(()=>gameUI.session.runtimeServices.gameRuntime.stop());
 await expect(jars).toContainText('Earthenware food jars: 1/3');
 expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().storage.food)).toBe(300);
 const sickles=page.getByTestId('buyable-sickles');
 await node(page,'Craft').click();await learnMaterial(page,'copper');await node(page,'Food').click();
 await expect(sickles).toHaveCount(0);
 for(const width of [1280,320]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:'test-results/food-storage-'+width+'.png',fullPage:true});}
 expect(errors).toEqual([]);
});

for (const width of [1280, 320]) test(`Copper vessels complete the Food and Water storage stacks at ${width}px`, async ({page}) => {
    await page.setViewportSize({width, height: 900});
    await settlement(page);
    await learnMaterial(page, 'crafting');
    await learnMaterial(page, 'clay');
    await page.evaluate(() => {
        const p = gameUI.session.saveState.player;
        Object.assign(p.civ.equipment, {foodBaskets: 3, foodJars: 3, 'water-storage': 3, jars: 3});
    });
    await node(page, 'Water').click();
    await expect(page.getByTestId('buyable-jars')).toBeDisabled();
    await expect(page.getByTestId('buyable-copperWaterVessels')).toHaveCount(0);
    await node(page, 'Craft').click();
    await learnMaterial(page, 'copper');

    for (const [resource, id, storage, baseline] of [
        ['Food', 'copperFoodVessels', 580, 460],
        ['Water', 'copperWaterVessels', 290, 230],
    ]) {
        await node(page, resource).click();
        const vessel = page.getByTestId('buyable-' + id);
        await expect(vessel).toBeEnabled();
        const title = resource === 'Food' ? 'Copper granaries' : 'Copper cisterns';
        await expect(vessel).toContainText(title);
        await expect(vessel).toContainText('3 Craft');
        await expect(vessel).toContainText('3 Fire');
        if (resource === 'Water') await expect(vessel).toContainText('+60 carrying capacity');
        const before = await page.evaluate(() => ({
            craft: gameUI.session.saveState.player.craft.points.toNumber(),
            fire: gameUI.session.saveState.player.civ.fire,
        }));
        await vessel.click();
        const during = await page.evaluate(resource => {
            const session = gameUI.session, p = session.saveState.player;
            return {craft: p.craft.points.toNumber(), fire: p.civ.fire,
                storage: session.modRules.civilization.supply().storage[resource.toLowerCase()]};
        }, resource);
        expect(during).toEqual({craft: before.craft - 3, fire: before.fire - 3, storage: baseline});
        await page.evaluate(() => {
            const session = gameUI.session;
            session.advance(Math.ceil(session.saveState.player.civ.projectRequiredWork));
        });
        await expect(vessel).toContainText(title + ': 1/3');
        expect(await page.evaluate(resource => gameUI.session.modRules.civilization.supply().storage[resource.toLowerCase()], resource)).toBe(storage);
        if (resource === 'Water') {
            await expect(vessel).not.toContainText('carrying capacity');
            expect(await page.evaluate(() => gameUI.session.modRules.civilization.actionDefinition('water').reward)).toBe(134);
        }
    }
    await page.evaluate(() => gameUI.commands.save());
    await page.reload();
    await expect(page.getByTestId('buyable-copperWaterVessels')).toContainText('Copper cisterns: 1/3');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

for (const width of [1280,320]) test('High-temperature firing upgrades existing clay equipment at '+width+'px', async ({page}) => {
    await page.setViewportSize({width,height:850});
    await settlement(page);
    await node(page,'Energy').click();
    const upgrade = page.getByRole('button',{name:/^Kiln-fired food jars/});
    await expect(upgrade).toHaveCount(0);
    await page.evaluate(()=>{
        const p=gameUI.session.saveState.player;
        Object.assign(p.civ.school.science.earned,{charcoal:true,kilns:true});
        Object.assign(p.civ.improvements,{crafting:true,clay:true,gravity:true});
        Object.assign(p.civ.equipment,{foodBaskets:3,'water-storage':3,jars:1,foodJars:1,pipes:1});
    });
    await expect(upgrade).toContainText('2 Craft · 3 Fire');
    await expect(upgrade).toContainText('Upgrades clay food jars based on maximum achievable firing temperature.');
    await expect(upgrade).toContainText('+5% per Fire capacity.');
    await expect(upgrade).toContainText('Currently 50%.');
    await page.evaluate(()=>{gameUI.session.saveState.player.shelter.homes=36;});
    await expect(upgrade).toContainText('Currently 230%.');
    await page.evaluate(()=>{gameUI.session.saveState.player.shelter.homes=0;});
    await upgrade.click();
    await expect(upgrade).toBeDisabled();
    expect(await upgrade.evaluate(el=>el.scrollHeight<=el.clientHeight && el.scrollWidth<=el.clientWidth)).toBe(true);
    await node(page,'Food').click();
    await expect(page.getByTestId('buyable-foodJars')).toContainText('Kiln-fired food jars: 1/3');
    await expect(page.getByTestId('buyable-foodJars')).toContainText('+120 Food storage');
    await node(page,'Water').click();
    await expect(page.getByTestId('buyable-jars')).toContainText('Earthenware water jars: 1/3');
    await expect(page.getByTestId('buyable-pipes')).toContainText('Clay pipes: 1/3');
    await node(page,'Energy').click();
    await page.getByRole('button',{name:/^Kiln-fired water jars/}).click();
    await page.getByRole('button',{name:/^Kiln-fired pipes/}).click();
    await node(page,'Water').click();
    await expect(page.getByTestId('buyable-jars')).toContainText('Kiln-fired water jars: 1/3');
    await expect(page.getByTestId('buyable-jars')).toContainText('+60 storage');
    await expect(page.getByTestId('buyable-pipes')).toContainText('+7.5 Water/min');
    const tracker=page.getByTestId('resource-tracker');
    await tracker.focus();
    await expect(tracker.getByRole('tooltip')).toContainText('Kiln-fired water jars (+50%)');
    await expect(tracker.getByRole('tooltip')).toContainText('Kiln-fired pipes (+50%) +7.5/min');
});

for (const width of [1280, 320]) test('Bronze working updates the existing stacks at '+width+'px', async ({page}) => {
    await page.setViewportSize({width,height:850});
    await settlement(page);
    await page.evaluate(()=>{
        const p=gameUI.session.saveState.player;
        Object.assign(p.civ.school.science.earned,{alloying:true, kilns:true, glazing:true});
        p.civ.school.science.progress.metal=2000;
        Object.assign(p.civ.improvements,{crafting:true,clay:true,copper:true,gravity:true,fireFoodJars:true,fireWaterJars:true,fireClayPipes:true});
        Object.assign(p.civ.equipment,{foodBaskets:3, 'water-storage':3, jars:3, foodJars:3, pipes:3,
            copperFoodVessels:1, copperWaterVessels:1, copperPipes:1});
        p.civ.fire=60;
    });
    await page.getByTestId('material-bronze').locator('button').click();
    await node(page,'Energy').click();
    const upgrade=page.getByRole('button',{name:/^Bronze pipes/});
    await expect(upgrade).toContainText('9 Craft · 10 Fire');
    await expect(upgrade).toContainText('Upgrades copper pipes based on metalworking experience.');
    await expect(upgrade).toContainText('+20% × √(metal XP this Tier 4 reset ÷ 5).');
    await expect(upgrade).toContainText('Currently 400%.');
    await upgrade.click();
    await expect(upgrade).toBeDisabled();
    await node(page,'Water').click();
    const pipes=page.getByTestId('buyable-copperPipes');
    await expect(pipes).toContainText('Bronze pipes: 1/3');
    await expect(pipes).toContainText('Glazed pipes: 3/3');
    await expect(page.getByTestId('buyable-copperWaterVessels')).toContainText('Copper cisterns: 1/3');
    await node(page,'Energy').click();
    await page.getByRole('button',{name:/^Bronze cisterns/}).click();
    await page.getByRole('button',{name:/^Bronze granaries/}).click();
    await node(page,'Water').click();
    await page.evaluate(()=>{gameUI.session.saveState.player.civ.school.science.earned.annealing=true;});
    await node(page,'Energy').click();
    await expect(upgrade).toContainText('+40% ×');
    await expect(upgrade).toContainText('Currently 800%.');
    const jars=page.getByRole('button',{name:/^Kiln-fired water jars/});
    await expect(jars).toContainText('+10% per Fire capacity.');
    await expect(jars).toContainText('Currently 100%.');
    await node(page,'Water').click();
    await expect(pipes).toContainText('Tempered bronze pipes: 1/3');
    await expect(pipes).toContainText('+90 Water/min');
    const cisterns=page.getByTestId('buyable-copperWaterVessels');
    await expect(cisterns).toContainText('Tempered bronze cisterns: 1/3');
    await expect(cisterns).toContainText('Glazed water jars: 3/3');
    for(const card of [pipes,cisterns]) expect(await card.evaluate(el=>el.scrollHeight<=el.clientHeight)).toBe(true);
    await node(page,'Food').click();
    const granaries=page.getByTestId('buyable-copperFoodVessels');
    await expect(granaries).toContainText('Tempered bronze granaries: 1/3');
    await expect(granaries).toContainText('Glazed food jars: 3/3');
    expect(await granaries.evaluate(el=>el.scrollHeight<=el.clientHeight)).toBe(true);
});
