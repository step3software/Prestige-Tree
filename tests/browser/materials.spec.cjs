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
test('Craft sells materials while Water equipment repeats and resets its displayed price through reload',async({page})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));await settlement(page);
 await page.getByTestId('material-crafting').locator('.material-unlock').press('Enter');
 await expect(page.getByTestId('material-rows').getByRole('button')).toHaveCount(3);
 await expect(page.getByTestId('craft-buyables')).toHaveCount(0);
 await node(page,'Water').click();const baskets=page.getByTestId('water-buyables').getByRole('button',{name:/^Tightly woven baskets/});
 await expect(baskets).toContainText('Work only');await baskets.press('Enter');await expect(baskets).toBeDisabled();
 await page.evaluate(()=>gameUI.session.advance(12));await expect(baskets).toContainText('Owned level: 1');await expect(baskets).toContainText('Work only');
 await expect(page.getByText(/24 base Water/)).toBeVisible();await expect(page.locator('.storage-line')).toContainText('/ 50');
 await expect(baskets).toBeEnabled();await baskets.click();await page.evaluate(()=>gameUI.session.advance(17));
 await expect(baskets).toContainText('Owned level: 2');await expect(baskets).toContainText('Work only');
 await expect(page.getByText(/34 base Water/)).toBeVisible();await expect(page.locator('.storage-line')).toContainText('/ 50');
 await page.evaluate(()=>{gameUI.session.saveState.player.points=new Decimal(48);});await node(page,'Organization').click();
 await expect(page.getByTestId('prestige-reset-preview')).toContainText('Tightly woven baskets');page.once('dialog',dialog=>dialog.accept());
 await page.getByRole('button',{name:'Develop Organization',exact:true}).click();await node(page,'Water').click();
 await expect(baskets).toContainText('Owned level: 0');await expect(baskets).toContainText('Work only');await expect(page.getByText(/14 base Water/)).toBeVisible();
 await page.evaluate(()=>gameUI.commands.save());await page.reload();await expect(baskets).toContainText('Owned level: 0');expect(errors).toEqual([]);
});
test('equipment families stay as resource stacks and material knowledge never upgrades existing copies',async({page})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));await settlement(page);
 for(const id of ['crafting','clay','copper'])await page.getByTestId('material-'+id).locator('.material-unlock').click();
 await expect(page.getByTestId('material-rows').getByRole('button')).toHaveCount(3);await expect(page.locator('.material-items')).toHaveCount(0);
 const groups={Food:['Wooden spears','Digging sticks','Copper knives','Copper sickles'],Water:['Tightly woven baskets','Fired-clay pipes'],Shelter:['Build a new hut','Copper axes']};
 for(const [tab,names] of Object.entries(groups)){
  await node(page,tab).click();const panel=page.getByTestId(tab.toLowerCase()+'-buyables');
  for(const name of names)await expect(panel.getByRole('button',{name:new RegExp('^'+name)})).toBeVisible();
  for(const width of [1280,390]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:'test-results/equipment-'+tab+'-'+width+'.png',fullPage:true});}
 }
 const vessels=page.getByTestId('cooking-vessels');await expect(vessels.getByRole('button')).toHaveCount(1);
 const clay=vessels.getByRole('button',{name:/^Clay cooking pots/});await expect(clay).toBeDisabled();
 await page.locator('.fire-upgrades').getByRole('button',{name:/^Cooking /}).click();
 for(let i=0;i<3;i++){await clay.press('Enter');await page.evaluate(()=>gameUI.session.advance(30));}
 const copper=vessels.getByRole('button',{name:/^Copper pots/});await expect(copper).toBeEnabled();
 await expect(copper).toContainText('Clay cooking pots: 3/3');await expect(copper).toContainText('1 Craft');
 await expect(page.getByRole('button',{name:/^Fuel stores|^Improved hearths|^Charcoal clamps/})).toHaveCount(0);expect(errors).toEqual([]);
});

test('housing advances through three work-only, three thatched and three brick huts without retroactive upgrades',async({page})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));await settlement(page);
 await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.food.points=new Decimal(1000000);p.water.points=new Decimal(1000000);});
 const buildThree=async(name)=>{
  for(let i=0;i<3;i++){
   const button=page.getByTestId('shelter-buyables').getByRole('button',{name:new RegExp('^'+name)});
   await expect(button).toBeEnabled();await button.press('Enter');
   await page.evaluate(()=>gameUI.session.advance(Math.ceil(gameUI.session.saveState.player.civ.projectRequiredWork/2.5)+1));
  }
 };
 await node(page,'Shelter').click();await expect(page.getByTestId('shelter-buyables')).toContainText('Work only');
 await buildThree('Build a new hut');expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.points.toNumber())).toBe(20);
 const thatch=page.getByRole('button',{name:/^Build a thatched hut/});await expect(thatch).toBeDisabled();
 await node(page,'Craft').click();await page.getByTestId('material-crafting').locator('.material-unlock').click();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.points.toNumber())).toBe(20);
 await node(page,'Shelter').click();await expect(thatch).toContainText('1 Craft');await buildThree('Build a thatched hut');
 expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.points.toNumber())).toBe(35);
 await node(page,'Craft').click();await page.getByTestId('material-clay').locator('.material-unlock').click();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.points.toNumber())).toBe(35);
 await node(page,'Shelter').click();await buildThree('Build a brick hut');
 const brick=page.getByRole('button',{name:/^Build a brick hut/});await expect(brick).toBeDisabled();await expect(brick).toContainText('All tiers complete');
 expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.points.toNumber())).toBe(53);
 await page.evaluate(()=>gameUI.commands.save());await page.reload();await expect(brick).toBeDisabled();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.points.toNumber())).toBe(53);
 await page.setViewportSize({width:390,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:'test-results/housing-stacks-390.png',fullPage:true});expect(errors).toEqual([]);
});
