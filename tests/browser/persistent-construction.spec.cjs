const {test,expect}=require('@playwright/test');
const {installPausedClock}=require('../support/paused-clock.cjs');
test.use({hasTouch:true});
for(const width of [1280,320])test('assigned Laborers persist and the main buyable stays queueable at '+width+'px',async({page})=>{
    await page.setViewportSize({width,height:900});await installPausedClock(page);await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player;s.runtimeServices.gameRuntime.stop();
        p.organization.points=new Decimal(16);p.points=new Decimal(8);
        p.food.points=p.water.points=new Decimal(100);
        s.modRules.civilization.buyUpgrade('laborerCrews');s.modRules.civilization.buyUpgrade('workQueue');
    });
    await page.getByRole('button',{name:/^Shelter,/}).click();
    const workers=page.locator('#laborers');
    await expect(workers).toBeVisible();
    await workers.getByRole('checkbox',{name:'Laborers: set 3',exact:true}).press('Space');
    await expect(workers.getByRole('checkbox',{checked:true})).toHaveCount(3);
    const hut=page.getByTestId('buyable-shelter-home');
    await expect(hut.locator('.project-cost')).toContainText('work');
    await expect(hut).not.toContainText('Laborer');
    await expect(hut).toBeEnabled();await hut.click();
    await expect(hut).toBeEnabled();await expect(hut).toContainText('Queue');
    await hut.click();
    const queue=page.getByTestId('construction-queue');
    const trigger=page.getByRole('button',{name:'Show Work queue',exact:true});
    await expect(queue).toBeHidden();
    await page.locator('.work-bar').hover();
    await expect(queue).toBeVisible();
    await expect(queue).toContainText('Work queue 1 / 5');
    await queue.hover();
    await expect(queue).toBeVisible();
    expect(await queue.evaluate(el=>el.getBoundingClientRect().right<=innerWidth)).toBe(true);
    await page.mouse.move(0,0);
    await expect(queue).toBeHidden();
    await trigger.press('Enter');
    await expect(queue).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(queue).toBeHidden();
    await trigger.tap();
    await expect(queue).toBeVisible();
    await page.getByTestId('population').tap();
    await expect(queue).toBeHidden();
    await page.evaluate(()=>gameUI.session.advance(30));
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.project)).toBe('');
    await expect(workers.getByRole('checkbox',{checked:true})).toHaveCount(3);
    expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().laborers)).toBe(3);
    await page.evaluate(()=>gameUI.commands.save());await page.reload();
    await expect(workers.getByRole('checkbox',{checked:true})).toHaveCount(3);
    await expect(workers).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('clicking off the automatic Laborer pauses only this job', async ({page}) => {
    await installPausedClock(page);
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(() => {
        const s = gameUI.session;
        s.runtimeServices.gameRuntime.stop();
        s.saveState.player.organization.points = new Decimal(16);
        s.modRules.civilization.buyUpgrade('laborerCrews');
        s.modRules.civilization.buyUpgrade('workQueue');
    });
    await page.getByRole('button', {name: /^Shelter,/}).click();
    const worker = page.getByRole('checkbox', {name: 'Laborers: set 1', exact: true});
    const hut = page.getByTestId('buyable-shelter-home');
    await worker.uncheck();
    await hut.click();
    await expect(worker).toBeChecked();
    await worker.uncheck();
    await hut.click();
    await page.evaluate(() => gameUI.session.advance(5));
    await expect(worker).not.toBeChecked();
    expect(await page.evaluate(() => gameUI.session.saveState.player.civ.projectWork)).toBe(0);
    await page.getByRole('button', {name: 'Cancel project', exact: true}).click();
    await page.evaluate(() => gameUI.session.advance(2));
    await expect(worker).toBeChecked();
    expect(await page.evaluate(() => gameUI.session.saveState.player.civ.projectWork)).toBeGreaterThan(0);
});

for (const width of [320,1280]) test('Council scales Laborers and Water collectors at '+width+'px', async ({page}) => {
    await page.setViewportSize({width,height:900});
    await installPausedClock(page);
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(() => {
        const s=gameUI.session,p=s.saveState.player,r=s.modRules.civilization;
        s.runtimeServices.gameRuntime.stop();
        p.organization.points=new Decimal(15);
        p.points=new Decimal(30);
        p.water.points=new Decimal(0);
        r.buyUpgrade('laborerCrews');
        r.setCouncilScale(2);
    });
    for (const [node,label] of [['Shelter','Laborers'],['Water','Collectors']]) {
        await page.getByRole('button',{name:new RegExp('^'+node+',')}).click();
        const slider=page.getByRole('slider',{name:label,exact:true});
        await expect(slider).toHaveAttribute('max','10');
        await slider.press('End');
        await expect(slider).toHaveValue('10');
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    }
    await page.getByRole('button',{name:'Collect water',exact:true}).click();
    await page.evaluate(()=>gameUI.session.modRules.civilization.setCouncilScale(1));
    await expect(page.locator('#water-workers input:checked')).toHaveCount(7);
    await expect(page.locator('[data-job=water] .action-stats')).toContainText('10 > 7');
    await page.getByRole('button',{name:/^Shelter,/}).click();
    await expect(page.locator('#laborers input:checked')).toHaveCount(7);
});
