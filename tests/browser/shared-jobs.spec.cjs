const {test,expect}=require('@playwright/test');
const {installPausedClock}=require('../support/paused-clock.cjs');
for(const width of [1280,320])test(`caravans, expeditions and Water share job rows and preserve active quotes at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});await installPausedClock(page);await page.goto('/');await expect(page.getByTestId('population')).toBeVisible();
 await page.evaluate(()=>{const s=gameUI.session,p=s.saveState.player;s.runtimeServices.gameRuntime.stop();p.organization.points=new Decimal(10);p.points=new Decimal(8);p.food.points=new Decimal(200);p.water.points=new Decimal(50);p.civ.trade.upgrades['caravan-office']=true;});
 async function checkBars(){
  const color=await page.locator('#resource-title').evaluate(el=>getComputedStyle(el).color);
  for(const bar of await page.locator('progress:visible').all())await expect(bar).toHaveCSS('accent-color',color);
 }
 await page.getByRole('button',{name:/^Money,/}).click();
 const caravan=page.locator('[data-job=caravan]'),stats=caravan.locator('.action-stats');await expect(caravan.locator('h4')).toHaveText('Caravan');await expect(stats).toHaveText('30s · 5 Money');
 await caravan.getByRole('button',{name:/^Send caravan/}).click();
 await caravan.locator('#merchants input[value="2"]').click();
 await expect(stats).toHaveText('1 > 2 workers · 30s · 5 > 10 Money');
 await page.evaluate(()=>{gameUI.session.saveState.player.civ.trade.upgrades['mapped-trade-routes']=true;gameUI.session.advance(1);});
 await expect(stats).toHaveText('1 > 2 workers · 30 > 24s · 5 > 10 Money');await expect(caravan.getByRole('progressbar')).toBeVisible();
 await checkBars();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.trade.caravan.duration)).toBe(30);
 await caravan.getByRole('button',{name:'Recall caravan · no payout',exact:true}).click();
 await page.getByRole('button',{name:/^Food,/}).click();const gather=page.locator('[data-job=gather]');await expect(gather.locator('.action-stats')).toBeVisible();await expect(gather.locator('.route-controls')).toBeVisible();await expect(gather.locator('.action-controls')).toBeVisible();
 await checkBars();
 await page.getByRole('button',{name:/^Water,/}).click();const water=page.locator('[data-job=water]');await expect(water.locator('h4')).toHaveText('Collect water');await expect(water.locator('#water-workers')).toBeVisible();
 await water.locator('#water-workers input[value="2"]').click();await water.getByRole('button',{name:'Collect water',exact:true}).click();await water.locator('#water-workers input[value="1"]').click();await expect(water.locator('.action-stats')).toHaveText('2 > 1 workers · 10s · 28 > 14 Water');await expect(water.getByRole('progressbar')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:`test-results/shared-jobs-${width}.png`,fullPage:true});
});

for(const width of [1280,320])test(`shared queues precede job controls with semantic colors at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});await installPausedClock(page);await page.goto('/');await expect(page.getByTestId('population')).toBeVisible();
 await page.evaluate(()=>{const s=gameUI.session,p=s.saveState.player;s.runtimeServices.gameRuntime.stop();p.organization.points=p.organization.best=new Decimal(10);p.points=new Decimal(20);p.food.routes.gather=p.food.routes.hunt=7;p.civ.trade.active.slots=4;p.civ.trade.upgrades['caravan-office']=true;});
 async function check(job,ids){
  const row=page.locator('[data-job='+job+']');
  expect(await row.locator('.route-controls .range-control').evaluateAll(nodes=>nodes.map(node=>node.id))).toEqual(ids);
  await expect(row.locator('#'+ids[0])).toHaveCSS('--range-color','white');
  const boxes=await row.locator('.route-controls .range-control').evaluateAll(nodes=>nodes.map(node=>{const b=node.getBoundingClientRect();return {x:b.x,y:b.y,right:b.right};}));
  expect(boxes[0].y<=boxes[1].y).toBe(true);if(boxes[0].y===boxes[1].y)expect(boxes[0].right<=boxes[1].x).toBe(true);
  await row.scrollIntoViewIfNeeded();await page.screenshot({path:`test-results/queue-${job}-${width}.png`,fullPage:true});
 }
 await page.getByRole('button',{name:/^Money,/}).click();await check('caravan',['repeat-caravan','merchants']);
 await expect(page.locator('#merchants')).toHaveCSS('--range-color','#f2cf54');
 await page.getByRole('button',{name:/^Food,/}).click();
 for(const id of ['gather','hunt']){
  await check(id,['repeat-'+id,'route-level-'+id]);
  await expect(page.locator('#route-level-'+id)).toHaveCSS('--range-color','#4BDC13');
  await expect(page.locator('#route-level-'+id+' input[type=checkbox]')).toHaveCount(7);
 }
 await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.civ.trade.active.slots=5;p.food.routes.gather=8;});
 await expect(page.locator('#route-level-gather input[type=range]')).toBeVisible();
 await page.getByRole('button',{name:/^Water,/}).click();await expect(page.locator('[data-job=water] .route-controls .range-control')).toHaveAttribute('id','water-workers');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('enabled action buttons show a pointer and unavailable actions stay marked', async ({page}) => {
    await installPausedClock(page);
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player;
        s.runtimeServices.gameRuntime.stop();
        p.organization.points=new Decimal(20);
        p.money.points=new Decimal(50000);
        s.modRules.civilization.foundSchool('school');
    });
    await page.getByRole('button',{name:'School',exact:true}).click();
    const build=page.getByRole('button',{name:/^Build classroom/});
    await build.hover();
    await expect(build).toHaveCSS('cursor','pointer');
    await page.getByRole('button',{name:/^Water,/}).click();
    const send=page.getByRole('button',{name:'Collect water',exact:true});
    await send.hover();
    await expect(send).toHaveCSS('cursor','pointer');
    await send.click();
    const recall=page.getByRole('button',{name:'Recall Collect water',exact:true});
    await recall.hover();
    await expect(recall).toHaveCSS('cursor','pointer');
    await recall.click();
    await page.evaluate(()=>{gameUI.session.saveState.player.water.points=new Decimal(51);});
    await expect(send).toBeDisabled();
    await send.hover();
    await expect(send).toHaveCSS('cursor','not-allowed');
    await page.getByRole('button',{name:/^Shelter,/}).click();
    const hut=page.getByTestId('buyable-shelter-home');
    await expect(hut).toBeEnabled();
    await hut.locator('strong').hover();
    await expect(hut.locator('strong')).toHaveCSS('cursor','pointer');
    await hut.click();
    const cancel=page.getByRole('button',{name:'Cancel project',exact:true});
    await cancel.hover();
    await expect(cancel).toHaveCSS('cursor','pointer');
});
