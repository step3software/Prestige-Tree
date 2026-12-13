const {test,expect}=require('@playwright/test');
const {installPausedClock}=require('../support/paused-clock.cjs');

for (const width of [1280,320]) test('tracker details show effective flows and stay usable at '+width+'px',async({browser})=>{
    const context=await browser.newContext({viewport:{width,height:800},hasTouch:width===320});
    try {
        const page=await context.newPage(),errors=[];
        page.on('pageerror',error=>errors.push(error.message));
        await installPausedClock(page);await page.goto('/');
        await expect(page.getByTestId('population')).toBeVisible();
        await page.evaluate(()=>{
            const s=gameUI.session,p=s.saveState.player;s.runtimeServices.gameRuntime.stop();
            p.points=new Decimal(20);p.organization.points=p.organization.best=new Decimal(10);
            p.civ.improvements.hearth=p.civ.improvements.gravity=true;p.civ.fire=5;
            p.civ.equipment.foodBaskets=2;p.civ.equipment.foodJars=1;
            p.civ.festival.bonus=2;p.civ.festival.levels.autumn=1;
            p.food.points=new Decimal(432);p.water.points=new Decimal(60);
        });
        const tab=name=>page.getByRole('button',{name:new RegExp('^'+name+',')}).click();
        const tracker=page.getByTestId('resource-tracker');
        const tip=tracker.getByRole('tooltip');
        async function inspect(name,detail){
            await tab(name);
            await tracker.scrollIntoViewIfNeeded();
            if(width===320)await tracker.locator('.touch-help').tap();
            else await tracker.focus();
            await expect(tip).toBeVisible();
            await expect(tip).toContainText(detail);
            expect(await tip.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth;})).toBe(true);
        }
        await inspect('Food','Autumn Festival');
        await expect(tracker.locator('.storage-line')).toContainText('432 / 432');
        await expect(tip).toContainText('Full · paused');
        await expect(tip).toContainText('Net change −12.5/min');
        await expect(tip).toContainText('Per Merchant 100 Food');
        await expect(tip).toContainText('Starting Food 10');
        await page.evaluate(()=>{const s=gameUI.session;s.saveState.player.food.points=new Decimal(400);s.modRules.civilization.dispatch('gather');});
        await expect(tip).toContainText('Net average +27.5/min');
        await expect(tip).toContainText('Between deliveries −8.5/min');
        if(width===1280){
            await page.keyboard.press('PageDown');
            expect(await tip.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
        }
        await page.keyboard.press('Escape');await expect(tip).toBeHidden();
        for(const [name,detail] of [['Water','Seepage'],['Energy','Burnout'],['Shelter','Kept on prestige'],
            ['Craft','On prestige'],['Organization','Population required'],['Money','Next caravan'],['Time','Food crews']]){
            await inspect(name,detail);await page.keyboard.press('Escape');
        }
        await page.getByLabel('Population details',{exact:true}).focus();
        await expect(page.getByLabel('Population details',{exact:true}).getByRole('tooltip')).toContainText('Free places');
        expect(errors).toEqual([]);
    }finally{await context.close();}
});
