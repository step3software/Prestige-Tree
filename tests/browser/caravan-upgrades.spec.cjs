const {test,expect}=require('@playwright/test');
const {installPausedClock}=require('../support/paused-clock.cjs');
test.use({hasTouch:true});
for(const width of [1280,390,320]) test(`Money upgrades, repeat control and save recovery at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:900});await installPausedClock(page);
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto('/');await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player;s.runtimeServices.gameRuntime.stop();
        p.organization.points=p.organization.best=new Decimal(10);p.points=new Decimal(8);
        p.food.points=p.water.points=new Decimal(10000);
    });
    await page.getByRole('button',{name:/^Money,/}).tap();
    const send=page.getByRole('button',{name:/^Send caravan/});
    const baseline=await send.boundingBox();expect(baseline.y+baseline.height).toBeLessThan(900);
    const contacts=page.getByRole('button',{name:/^Market contacts/});
    await page.evaluate(()=>{gameUI.session.saveState.player.money.points=new Decimal(24);});
    await expect(contacts).toBeDisabled();
    for(const [name,cost] of [['Market contacts',25],['Bigger wagons',50],['Trade delegation',100],['Mapped trade routes',250],['Civil administration',500],['Caravan office',1000]]) {
        await page.evaluate(cost=>{gameUI.session.saveState.player.money.points=new Decimal(cost);},cost);
        const upgrade=page.getByRole('button',{name:new RegExp('^'+name)});
        await upgrade.focus();await page.keyboard.press('Enter');await expect(upgrade).toContainText('Owned');
        expect(await page.evaluate(()=>gameUI.session.saveState.player.money.points.toNumber())).toBe(0);
    }
    await expect(send).toHaveText('Send caravan · 200 Food');
    await expect(page.locator('[data-job=caravan] .action-stats')).toContainText('24s · 14 Money');
    await expect(page.locator('#supply-food').getByRole('checkbox')).toHaveCount(5);
    await expect(page.locator('#supply-water').getByRole('checkbox')).toHaveCount(5);
    const merchants=page.locator('#merchants').getByRole('checkbox');
    await merchants.nth(2).press('Space');
    await expect(page.locator('[data-job=caravan] .action-stats')).toContainText('68s · 54 Money');
    await expect(send).toHaveText('Send caravan · 600 Food');
    await merchants.first().press('Space');
    const repeat=page.locator('#repeat-caravan').getByRole('checkbox').nth(1);
    const first=page.locator('#repeat-caravan').getByRole('checkbox').first();
    await expect(page.locator('#repeat-caravan').getByRole('checkbox')).toHaveCount(5);
    await repeat.scrollIntoViewIfNeeded();await repeat.focus();await page.keyboard.press('Space');
    await expect(first).toBeChecked();await expect(repeat).not.toBeChecked();await expect(send).toHaveCount(0);
    const recall=page.getByRole('button',{name:'Recall caravan · no payout',exact:true});const bounds=await recall.boundingBox();
    await page.evaluate(()=>gameUI.session.modRules.civilization.advance(24));
    expect(await page.evaluate(()=>gameUI.session.saveState.player.money.points.toNumber())).toBe(14);
    expect(await recall.boundingBox()).toEqual(bounds);
    await expect(first).not.toBeChecked(); // Both queued departures have started.
    await page.evaluate(()=>gameUI.session.modRules.civilization.advance(24));
    expect(await page.evaluate(()=>gameUI.session.saveState.player.money.points.toNumber())).toBe(28);
    await expect(send).toBeEnabled();
    await page.evaluate(()=>{gameUI.session.saveState.player.food.points=new Decimal(199);});
    await repeat.tap();await expect(repeat).toBeChecked();await expect(send).toBeDisabled();
    await expect(page.getByRole('status').filter({hasText:'Needs 200 Food provisions.'})).toBeVisible();
    await page.evaluate(()=>gameUI.commands.save());await page.reload();
    await page.evaluate(()=>gameUI.session.runtimeServices.gameRuntime.stop());
    await expect(repeat).toBeChecked();await expect(contacts).toContainText('Owned');
    await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.organization.points=new Decimal(15);p.food.points=new Decimal(1000);gameUI.session.modRules.civilization.advance(1);});
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.trade.caravan.reward)).toBe(16);
    await page.getByRole('button',{name:'Recall caravan · no payout',exact:true}).tap();
    await expect(repeat).not.toBeChecked();
    // Reset preserves learned upgrades and lets the player stop repeats while Money is locked.
    await repeat.tap();
    await page.evaluate(()=>{const s=gameUI.session,p=s.saveState.player;p.civ.festival.runs=1;p.civ.festival.levels.spring=1;p.freeTime.points=new Decimal(1);s.modRules.civilization.prestige('freeTime');});
    await expect(page.getByTestId('tier-three-locked')).toHaveCount(0);
    await expect(first).toBeChecked();await first.tap();await expect(first).not.toBeChecked();
    await page.evaluate(()=>{gameUI.session.saveState.player.organization.points=new Decimal(10);});
    await expect(page.locator('#supply-food').getByRole('checkbox')).toHaveCount(5);
    await expect(contacts).toContainText('Owned');
    await send.scrollIntoViewIfNeeded();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.screenshot({path:`test-results/caravan-upgrades-${width}.png`,fullPage:true});expect(errors).toEqual([]);
});
