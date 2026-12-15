const {test,expect}=require('@playwright/test');
const {installPausedClock}=require('../support/paused-clock.cjs');
for(const width of [1280,320])test('assigned builders persist and the main buyable stays queueable at '+width+'px',async({page})=>{
    await page.setViewportSize({width,height:900});await installPausedClock(page);await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player;s.runtimeServices.gameRuntime.stop();
        p.organization.points=new Decimal(16);p.points=new Decimal(8);
        p.food.points=p.water.points=new Decimal(100);
        s.modRules.civilization.buyUpgrade('builderCrews');s.modRules.civilization.buyUpgrade('workQueue');
    });
    await page.getByRole('button',{name:/^Shelter,/}).click();
    const workers=page.locator('#project-workers');
    await expect(workers).toBeVisible();
    await workers.getByRole('checkbox',{name:'Workers: set 3',exact:true}).press('Space');
    await expect(workers.getByRole('checkbox',{checked:true})).toHaveCount(3);
    const hut=page.getByTestId('buyable-shelter-home');
    await expect(hut).toBeEnabled();await hut.click();
    await expect(hut).toBeEnabled();await expect(hut).toContainText('Queue');
    await hut.click();await expect(page.getByTestId('construction-queue')).toContainText('Work queue 1 / 5');
    await page.evaluate(()=>gameUI.session.advance(30));
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.project)).toBe('');
    await expect(workers.getByRole('checkbox',{checked:true})).toHaveCount(3);
    expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().projectWorkers)).toBe(3);
    await page.evaluate(()=>gameUI.commands.save());await page.reload();
    await expect(workers.getByRole('checkbox',{checked:true})).toHaveCount(3);
    await expect(workers).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
