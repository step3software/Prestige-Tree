const {test,expect}=require('@playwright/test');
const {installPausedClock}=require('../support/paused-clock.cjs');

for (const width of [1280,390,320]) test('Knowledge in school panels at '+width,async({page})=>{
    await page.setViewportSize({width,height:900});
    await installPausedClock(page);
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player,r=s.modRules.civilization;
        s.runtimeServices.gameRuntime.stop();
        p.organization.points=new Decimal(20);
        p.money.points=new Decimal(30000);
        for(const id of ['math','writing','science']){
            r.foundSchool(id);
            p.civ.school[id].knowledge=30;
        }
        p.civ.improvements.gravity=true;
        p.water.points=new Decimal(40);
    });
    const choose=name=>page.getByRole('button',{name,exact:true}).click();
    const check=async()=>{
        await expect(page.locator('.knowledge')).toBeVisible();
        expect(await page.locator('.knowledge').evaluate(panel=>
            panel.getBoundingClientRect().right<=innerWidth &&
            [...panel.querySelectorAll('button')].every(el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1))).toBe(true);
    };
    await choose('Writing');
    await check();
    await page.locator('#scroll-2 input').click();
    await page.locator('#scroll-3 input').click();
    const compose=page.locator('.composer .project-button');
    await expect(compose).toContainText('Recipe for Roast Lamb');
    await compose.click();
    await expect(compose).toBeDisabled();
    await expect(page.locator('.school-balances')).toContainText('10 Written Knowledge');
    await choose('Equip Recipe for Roast Lamb');
    await check();
    await choose('Math');
    await check();
    await choose('Start Supply lemma');
    await page.evaluate(()=>gameUI.session.advance(5));
    await expect(page.locator('.knowledge .running')).toContainText('No collection trips');
    await page.evaluate(()=>gameUI.session.modRules.civilization.dispatch('water'));
    await expect(page.locator('.knowledge .missed')).toContainText('Retry lemma');
    await choose('Science');
    await check();
    await expect(page.locator('.knowledge .milestone')).toHaveCount(2);
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player;
        p.civ.school.science.knowledge=40;
        p.civ.fire=52;
        p.water.points=new Decimal(1100);
        s.advance(1);
    });
    await expect(page.locator('.knowledge .milestoneDone')).toHaveCount(3);
    await page.evaluate(()=>gameUI.commands.save());
    await page.reload();
    await expect(page.locator('.knowledge .milestoneDone')).toHaveCount(3);
    await choose('Writing');
    await expect(page.getByRole('button',{name:'Unequip Recipe for Roast Lamb'})).toBeVisible();
});
