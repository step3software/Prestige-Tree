const {test,expect}=require('@playwright/test');
const {installPausedClock}=require('../support/paused-clock.cjs');
async function open(page){
 await installPausedClock(page);
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await page.goto('/');await expect(page.getByTestId('population')).toBeVisible();
 await page.evaluate(()=>gameUI.session.runtimeServices.gameRuntime.stop());return errors;
}
async function stage(page,total=4){await page.evaluate(total=>{const p=gameUI.session.saveState.player;p.organization.total=new Decimal(total);p.organization.points=new Decimal(total);p.points=new Decimal(12);p.shelter.homes=2;p.shelter.points=new Decimal(10);p.food.points=new Decimal(50);p.water.points=new Decimal(50);p.craft.points=new Decimal(10);},total);await page.getByRole('button',{name:/^Energy,/}).click();}

test('a starving sole survivor is released from Fire tending and can gather after reload', async ({page}) => {
    const errors = await open(page);
    await stage(page);
    await page.evaluate(() => {
        const session = gameUI.session, p = session.saveState.player;
        session.modRules.civilization.setFireTenders(1);
        p.points = new Decimal(1);
        p.food.points = new Decimal(0);
    });
    const tender = page.getByRole('checkbox', {name: 'Fire tenders: set 1'});
    await expect(tender).toBeDisabled();
    await expect(tender).not.toBeChecked();
    await expect(page.getByTestId('available-workers')).toHaveText('1 workers available');
    await page.evaluate(() => gameUI.commands.save());
    await page.reload();
    await page.evaluate(() => gameUI.session.runtimeServices.gameRuntime.stop());
    await expect(tender).toBeDisabled();
    expect(await page.evaluate(() => gameUI.session.saveState.player.civ.fireTenders)).toBe(0);
    await page.getByRole('button', {name: /^Food,/}).click();
    await expect(page.getByRole('button', {name: 'Send Gather', exact: true})).toBeEnabled();
    await page.getByRole('button', {name: 'Send Gather', exact: true}).click();
    expect(errors).toEqual([]);
});

test('Fire has separate keyboard tending and Cooking controls that persist with expedition settings',async({page})=>{
 // Exact codec comparisons exclude wall-clock offline work while reloading.
 await page.clock.setFixedTime(new Date('2026-11-28T05:00:00Z'));
 const errors=await open(page);await expect(page.getByTestId('fire-panel')).toHaveCount(0);await stage(page);
 const panel=page.getByTestId('fire-panel'),tenders=page.locator('#fire-tenders');
 await expect(panel).toContainText('Fire: 0 / 12');await expect(page.locator('#cooks').getByRole('checkbox',{checked:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:/^Cooking/})).toHaveCount(0);
 await tenders.locator('input[value="3"]').press('Space');
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.fireTenders)).toBe(3);
 await page.evaluate(()=>gameUI.session.advance(40));
 await page.getByLabel('Workers',{exact:true}).focus();await expect(page.getByRole('tooltip').filter({hasText:'3 Fire tenders'})).toBeVisible();await page.keyboard.press('Escape');
 const cooking=page.locator('#cooks');await cooking.locator('input[value="5"]').press('Space');await expect(cooking.getByRole('checkbox',{checked:true})).toHaveCount(5);
 await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.organization.points=new Decimal(7);});
 await page.getByRole('button',{name:/^Food,/}).click();await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.food.routes.gather=3;gameUI.session.modRules.civilization.setRouteLevel('gather',2);});
 await page.getByRole('button',{name:'Send Gather',exact:true}).click();await page.evaluate(()=>gameUI.session.advance(2));
 await page.getByRole('button',{name:/^Energy,/}).click();
 await page.getByTestId('resource-tracker').focus();await expect(page.getByTestId('resource-tracker').getByRole('tooltip')).toContainText('Burnout');await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'Save',exact:true}).click();
 const saved=await page.evaluate(()=>({fire:gameUI.session.saveState.player.civ.fire,reward:gameUI.session.saveState.player.civ.actions.gather.reward}));
 await page.reload();await page.evaluate(()=>gameUI.session.runtimeServices.gameRuntime.stop());
 await expect(tenders.getByRole('checkbox',{checked:true})).toHaveCount(3);await expect(cooking.getByRole('checkbox',{checked:true})).toHaveCount(5);await page.getByRole('button',{name:/^Food,/}).click();await expect(page.locator('#route-level-gather').getByRole('checkbox',{checked:true})).toHaveCount(2);await page.getByRole('button',{name:/^Energy,/}).click();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.fire)).toBeCloseTo(saved.fire,8);
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.actions.gather.reward)).toBeCloseTo(saved.reward,8);
 for(const width of [1280,320]){
  await page.setViewportSize({width,height:900});await expect(panel).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  for(const slider of [tenders,cooking]){const box=await slider.boundingBox();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width);}
  await page.screenshot({path:'test-results/fire-'+width+'.png',fullPage:true});
 }
 await tenders.locator('input[value="1"]').click();await tenders.locator('input[value="1"]').click();expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.fireTenders)).toBe(0);
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.fire)).toBeCloseTo(saved.fire,8);
 expect(errors).toEqual([]);
});

test('Clay jars are repeatable Craft equipment with upfront Fire and a Laborer',async({page})=>{
 const errors=await open(page);await stage(page);await page.evaluate(()=>{
  const p=gameUI.session.saveState.player;p.civ.improvements.crafting=true;p.civ.improvements.clay=true;
  p.civ.equipment['water-storage']=3;p.civ.fire=10;
 });
 await page.getByRole('button',{name:/^Water,/}).click();
 const jar=page.getByTestId('water-buyables').getByRole('button',{name:/^Earthenware jars/});
 await expect(jar).toContainText('2 Craft');await expect(jar).toContainText('2 Fire');await jar.click();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.fire)).toBe(8);
 await page.evaluate(()=>gameUI.session.advance(20));await expect(jar).toContainText('Earthenware jars: 1/3');await expect(jar).toContainText('2 Craft');
 await expect(page.locator('.storage-line')).toContainText('/ 150');await expect(page.locator('.action-stats').filter({hasText:/74 Water/})).toBeVisible();
 await jar.click();await page.evaluate(()=>gameUI.session.advance(25));await expect(jar).toContainText('Earthenware jars: 2/3');
 await expect(page.locator('.storage-line')).toContainText('/ 190');await expect(page.locator('.action-stats').filter({hasText:/74 Water/})).toBeVisible();expect(errors).toEqual([]);
});

test('empty Fire leaves Food running, rejected staffing restores the indicators and prestige explains its reset',async({page})=>{
 const errors=await open(page);await stage(page,3);await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.points=new Decimal(8);p.civ.cooks=5;p.civ.fire=0;});
 await page.getByRole('button',{name:/^Food,/}).click();await page.getByRole('button',{name:'Send Gather',exact:true}).click();
 await page.getByRole('button',{name:/^Energy,/}).click();
 await expect(page.getByTestId('cooking-status')).toContainText('Fuel limited');await page.evaluate(()=>gameUI.session.advance(10));
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.actions.gather.completed)).toBe(1);
 await page.evaluate(()=>{const e=gameUI.session.modRules.civilization;e.dispatch('gather',5);});
 const tenders=page.locator('#fire-tenders');await tenders.locator('input[value="5"]').click();await expect(tenders.getByRole('checkbox',{checked:true})).toHaveCount(0);
 await expect(page.locator('.event-log')).toContainText('needs available workers');
 await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.points=new Decimal(28);});await page.getByRole('button',{name:/^Organization,/}).click();
 await expect(page.getByTestId('prestige-preview').getByRole('tooltip', {includeHidden:true})).toContainText('Fire tenders and Cooks released (0 assigned)');
 await page.getByRole('button',{name:'Develop Organization'}).click();
 await page.getByRole('button',{name:'Confirm development',exact:true}).click();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.fire)).toBe(0);expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.cooks)).toBe(0);
 await page.getByRole('button',{name:/^Energy,/}).click();
 const cooks=page.locator('#cooks');await expect(cooks.getByRole('checkbox',{checked:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Save',exact:true}).click();await page.reload();await page.evaluate(()=>gameUI.session.runtimeServices.gameRuntime.stop());
 await expect(cooks.getByRole('checkbox',{checked:true})).toHaveCount(0);await page.getByLabel('Workers',{exact:true}).focus();await expect(page.getByRole('tooltip').filter({hasText:'0 Cooks'})).toBeVisible();await page.keyboard.press('Escape');
 expect(errors).toEqual([]);
});

test('Cooks reject unavailable staffing visibly and release before survival crews after Population loss',async({page})=>{
 const errors=await open(page);await stage(page);expect(await page.evaluate(()=>{
  const p=gameUI.session.saveState.player,e=gameUI.session.modRules.civilization;p.points=new Decimal(8);p.civ.features.hunting=true;p.civ.improvements.crafting=true;
  return e.setCooks(4)&&e.setFireTenders(1)&&e.dispatch('hunt');
 })).toBe(true);
 const cooks=page.locator('#cooks');await expect(cooks.getByRole('checkbox',{checked:true})).toHaveCount(4);await cooks.locator('input[value="5"]').press('Space');await expect(cooks.getByRole('checkbox',{checked:true})).toHaveCount(4);
 await expect(page.locator('.event-log')).toContainText('Cooks need available workers');
 await page.getByLabel('Workers',{exact:true}).focus();await expect(page.getByRole('tooltip').filter({hasText:'4 Cooks'})).toBeVisible();await page.keyboard.press('Escape');
 await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.food.points=new Decimal(0);p.water.points=new Decimal(0);gameUI.session.advance(10);});
 await expect(cooks.getByRole('checkbox',{checked:true})).toHaveCount(3);await expect(page.locator('#fire-tenders').getByRole('checkbox',{checked:true})).toHaveCount(1);
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.actions.hunt.workers)).toBe(3);expect(errors).toEqual([]);
});

test('dev startup drops retired Cooking and Boolean vessels without refund and current Cooks reload',async({page})=>{
 const fixture=require('../fixtures/cooks-v091.json'),raw=JSON.parse(atob(fixture.encoded));
 await page.addInitScript(encoded=>{
  if(!localStorage.getItem('civ-prestige-tree')){
   const player=JSON.parse(atob(encoded));player.time=Date.now();
   localStorage.setItem('civ-prestige-tree',btoa(JSON.stringify(player)));
  }
 },fixture.encoded);
 const errors=await open(page);await page.getByRole('button',{name:/^Energy,/}).click();
 const cooks=page.locator('#cooks');await expect(cooks.getByRole('checkbox',{checked:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:/^Cooking/})).toHaveCount(0);
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.fire)).toBe(raw.civ.fire);
 expect(await page.evaluate(()=>Object.hasOwn(gameUI.session.saveState.player.civ.improvements,'cooking'))).toBe(false);
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.equipment.copperPots)).toBe(0);
 await cooks.locator('input[value="2"]').press('Space');await expect(cooks.getByRole('checkbox',{checked:true})).toHaveCount(2);
 await page.getByRole('button',{name:'Save',exact:true}).click();await page.reload();await page.evaluate(()=>gameUI.session.runtimeServices.gameRuntime.stop());
 await expect(cooks.getByRole('checkbox',{checked:true})).toHaveCount(2);expect(errors).toEqual([]);
});

test('Dancing firelight costs one Fire and keeps its title at the top after purchase and reload',async({page})=>{
 const errors=await open(page);await stage(page,3);
 const card=page.getByRole('button',{name:/^Dancing firelight/});
 await expect(card).toBeDisabled();await expect(card).toContainText('1 Fire');
 await expect(card).toContainText('Growth +20% × √Fire');
 await page.evaluate(()=>{gameUI.session.saveState.player.civ.fire=5;});
 for(const width of [1280,390]) {
  await page.setViewportSize({width,height:800});
  const top=await card.locator('strong').evaluate(el=>el.getBoundingClientRect().top-el.parentElement.getBoundingClientRect().top);
  expect(top).toBeLessThan(35);
  expect(await card.evaluate(el=>el.scrollHeight<=el.clientHeight)).toBe(true);
 }
 await card.focus();await page.keyboard.press('Enter');await expect(card).toContainText('Owned');
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.fire)).toBe(4);
 const growth=page.locator('.growth-help');await growth.focus();
 await expect(growth.getByRole('tooltip')).toContainText('Dancing firelight: 1.4× growth');
 await page.keyboard.press('Escape');await page.getByRole('button',{name:'Save',exact:true}).click();
 await page.reload();await page.evaluate(()=>gameUI.session.runtimeServices.gameRuntime.stop());
 await expect(card).toContainText('Owned');await expect(card).toBeDisabled();
 expect(errors).toEqual([]);
});

test('Energy displays quadratic burnout at 30 Fire and consumes the quoted amount',async({page})=>{
 const errors=await open(page);await stage(page,3);
 await page.evaluate(()=>{
  const p=gameUI.session.saveState.player;
  p.shelter.homes=18;p.civ.equipment.roofs=p.civ.equipment.bricks=6;p.shelter.points=new Decimal(92);
  p.civ.improvements.crafting=p.civ.improvements.clay=true;
  p.civ.trade.runs=1;p.civ.trade.unlocks.slots=true;p.civ.trade.active.slots=3;
  p.civ.fire=30;
 });
 for(const width of [1280,320]) {
  await page.setViewportSize({width,height:900});
  await page.getByTestId('resource-tracker').focus();await expect(page.getByTestId('resource-tracker').getByRole('tooltip')).toContainText('Burnout −15/min');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 await page.evaluate(()=>gameUI.session.advance(1));
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.fire)).toBe(29.75);
 await expect(page.getByTestId('resource-tracker').getByRole('tooltip')).toContainText('Burnout −14.751/min');
 await page.evaluate(()=>{gameUI.session.saveState.player.civ.fire=60;});
 await expect(page.getByTestId('resource-tracker').getByRole('tooltip')).toContainText('Burnout −91.5/min');
 await page.evaluate(()=>gameUI.session.advance(1));
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.fire)).toBeCloseTo(58.475,6);
 expect(errors).toEqual([]);
});
