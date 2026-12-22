const {test,expect}=require('@playwright/test');
const {installPausedClock}=require('../support/paused-clock.cjs');
test.use({hasTouch:true});
for(const width of [1280,320])test(`bellows purchase and Festival help remain usable at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:900});await installPausedClock(page);
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto('/');await expect(page.locator('#population-title')).toHaveText('Population 2/ 2');
    await page.evaluate(()=>gameUI.session.runtimeServices.gameRuntime.stop());
    expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.points.toNumber())).toBe(2);
    await page.getByLabel('Growth',{exact:true}).focus();
    await expect(page.getByRole('tooltip').filter({hasText:'Shelter limits growth.'})).toBeVisible();await page.keyboard.press('Escape');
    await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.organization.points=p.organization.best=new Decimal(4);p.craft.points=new Decimal(10);p.food.points=p.water.points=new Decimal(50);});
    await page.getByRole('button',{name:/^Energy,/}).click();await expect(page.getByTestId('buyable-bellows')).toHaveCount(0);
    await page.getByRole('button',{name:/^Craft,/}).click();await page.getByRole('button',{name:/^Crafting/}).press('Enter');
    await page.getByRole('button',{name:/^Energy,/}).click();const bellows=page.getByTestId('buyable-bellows');
    await expect(bellows).toContainText("+50% per level");
    await expect(bellows).toBeVisible();await expect(bellows).toBeDisabled();
    await page.getByRole('button',{name:'Rules',exact:true}).click();await expect(page.locator('.rules-pages details[open]')).toContainText('Feed the flames with a steady draft.');await page.keyboard.press('Escape');
    await page.evaluate(()=>{gameUI.session.saveState.player.craft.points=new Decimal(3);});
    await page.locator('#fire-tenders input[value="1"]').press('Space');
    const costAlignment=await bellows.evaluate(el=>{const box=el.getBoundingClientRect(),cost=el.querySelector('.project-cost').getBoundingClientRect(),css=getComputedStyle(el);return {inset:box.bottom-cost.bottom,expected:parseFloat(css.paddingBottom)+parseFloat(css.borderBottomWidth)};});
    expect(costAlignment.inset).toBeCloseTo(costAlignment.expected,0);

    for(let level=1;level<=3;level++){
        await expect(bellows).toBeEnabled();await expect(bellows).toContainText('1 Craft');await bellows.press('Enter');await expect(bellows).toBeDisabled();
        await page.evaluate(()=>{const s=gameUI.session;for(let i=0;s.saveState.player.civ.project&&i<100;i++)s.advance(1);});
        await expect(bellows).toContainText('Leather bellows: '+level+'/3');
    }
    await expect(bellows).toBeDisabled();await expect(bellows).toContainText('Maxed');await expect(bellows.locator('.project-cost')).toHaveCount(0);
    const alignment=await bellows.evaluate(el=>{const box=el.getBoundingClientRect(),title=el.querySelector('strong').getBoundingClientRect(),css=getComputedStyle(el);return {inset:title.top-box.top,expected:parseFloat(css.paddingTop)+parseFloat(css.borderTopWidth),fits:el.scrollHeight<=el.clientHeight};});
    expect(alignment.inset).toBeCloseTo(alignment.expected,0);expect(alignment.fits).toBe(true);
    expect(await page.evaluate(()=>{const s=gameUI.session;s.saveState.player.civ.fire=5;return s.modRules.civilization.fireStatus().gain;})).toBe(2.1875);
    await bellows.scrollIntoViewIfNeeded();await page.screenshot({path:`test-results/bellows-${width}.png`,fullPage:true});
    await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.civ.festival.bonus=2;p.civ.festival.runs=1;});
    const growth=page.getByLabel('Growth',{exact:true});await growth.focus();await expect(page.getByRole('tooltip').filter({hasText:'Festival: 2× growth'})).toBeVisible();
    await page.evaluate(()=>{gameUI.session.saveState.player.civ.festival.levels.spring=1;});await expect(page.getByRole('tooltip').filter({hasText:'Festival: 3× growth'})).toBeVisible();
    await page.keyboard.press('Escape');await page.getByRole('button',{name:'Help: Growth',exact:true}).tap();await expect(page.getByRole('tooltip').filter({hasText:'Festival: 3× growth'})).toBeVisible();await page.keyboard.press('Escape');
    await page.evaluate(()=>gameUI.commands.save());await page.reload();await page.evaluate(()=>gameUI.session.runtimeServices.gameRuntime.stop());
    await expect(bellows).toContainText('Leather bellows: 3/3');await growth.focus();await expect(page.getByRole('tooltip').filter({hasText:'Festival: 3× growth'})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
});
