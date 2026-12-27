const {hold} = require('../support/touch-help.cjs');
const {selectNode} = require('../support/node-map.cjs');
const {test,expect}=require('@playwright/test');
const {installPausedClock}=require('../support/paused-clock.cjs');

for (const width of [1280,320]) test('tracker details show effective flows and stay usable at '+width+'px',async({browser})=>{
    // This test visits all resource panels and opens each tooltip on touch and desktop.
    test.setTimeout(60000);
    const context=await browser.newContext({viewport:{width,height:800},hasTouch:width===320});
    try {
        const page=await context.newPage(),errors=[];
        page.on('pageerror',error=>errors.push(error.message));
        await installPausedClock(page);await page.goto('/');
        await expect(page.getByTestId('population')).toBeVisible();
        await page.evaluate(()=>{
            const s=gameUI.session,p=s.saveState.player;s.runtimeServices.gameRuntime.stop();
            p.points=new Decimal(20);p.organization.points=p.organization.best=new Decimal(10);
            p.civ.improvements.farming=true;
            p.civ.improvements.hearth=p.civ.improvements.gravity=true;p.civ.fire=5;
            p.civ.equipment.foodBaskets=2;p.civ.equipment.foodJars=1;
            p.civ.festival.bonus=3;p.civ.festival.levels.autumn=1;
            p.food.points=new Decimal(312);p.water.points=new Decimal(60);
        });
        const tab=name=>{
            return selectNode(page, name, width === 320 ? 'tap' : 'click');
        };
        const tracker=page.getByTestId('resource-tracker');
        const tip=width===320?page.locator('.help-body'):tracker.getByRole('tooltip');
        async function inspect(name,detail){
            await tab(name);
            await tracker.scrollIntoViewIfNeeded();
            if(width===320)await hold(page,tracker,true);
            else await tracker.focus();
            await expect(tip).toBeVisible();
            await expect(tip).toContainText(detail);
            await expect(tip).not.toContainText(/Next caravan|Per Merchant|Food supplies|Water supplies|Selected for funding|Irrigation −20|Fund expedition/);
            await expect(tip).not.toContainText(/One-time costs|Basic crafting per copy|Carrying yokes|Civic administration/);
            expect(await tip.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth;})).toBe(true);
        }
        await inspect('Food','Autumn Festival');
        await expect(tracker.locator('.storage-line')).toContainText('312 / 312');
        await expect(tip).not.toContainText('Full · paused');
        await expect(tip).toContainText('Automated production +0/min');
        await expect(tip).toContainText('Net change −15.6/min');
        await expect(tip).toContainText('Starting Food 10');
        await page.evaluate(()=>{const s=gameUI.session;s.saveState.player.food.points=new Decimal(300);s.modRules.civilization.dispatch('gather');});
        await expect(tip).toContainText('Automated production +0/min');
        await expect(tip).toContainText('Net change −15.6/min');
        await expect(tip).not.toContainText('Gather');
        if(width===1280){
            await page.setViewportSize({width,height:540});
            await expect.poll(()=>tip.evaluate(el=>el.scrollHeight>el.clientHeight)).toBe(true);
            await page.keyboard.press('PageDown');
            expect(await tip.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
            await page.setViewportSize({width,height:800});
        }
        await page.keyboard.press('Escape');await expect(tip).toBeHidden();
        async function actionHelp(anchor,detail){
            await anchor.scrollIntoViewIfNeeded();
            if(width===320)await hold(page,anchor,true);
            else {await anchor.blur();await anchor.focus();}
            const help=width===320?tip:anchor.getByRole('tooltip');
            await expect(help).toContainText(detail);
            await page.keyboard.press('Escape');
        }
        const button=id=>page.locator('[data-job="'+id+'"] .action-controls .help-anchor');
        await actionHelp(button('gather'),'+36 Food/min');
        await page.evaluate(()=>{gameUI.session.saveState.player.civ.equipment.digging=1;});
        await actionHelp(button('gather'),'Next trip +9 Food');
        for(const [name,detail] of [['Water','Seepage'],['Energy','Burnout'],['Shelter','Kept on prestige'],
            ['Craft',null],['Organization','Upkeep divisor bonus'],['Money',null],['Time','Food crews']]){
            if(!detail){await tab(name);await expect(tracker.getByRole('tooltip',{includeHidden:true})).toHaveCount(0);}else{
        await inspect(name,detail);
            await expect(tip).not.toContainText(/Base load per worker|Caravan average|Base per Merchant|Next caravan|On prestige|Population required|Base work/);
            await page.keyboard.press('Escape');
        }
            if(name==='Water')await actionHelp(button('water'),'+84 Water/min');
            if(name==='Money'){
                await actionHelp(button('caravan'),'Base per Merchant');
                await page.locator('#supply-food input[value="1"]').click();
                await page.locator('#supply-water input[value="1"]').click();
                const fund=page.getByRole('button',{name:/^Fund expedition ·/});
                await expect(fund).toContainText('100 Food · 100 Water');
                await actionHelp(fund.locator('..'),'1 × Water supplies 1 Money + 100 Water');
            }
            if(name==='Shelter')await actionHelp(page.getByTestId('buyable-shelter-home').locator('..'),'Base work');
            if(name==='Craft'||name==='Organization')await actionHelp(page.getByTestId('prestige-preview'),name==='Craft'?'Base +1 Craft':'Population required');
        }
        await page.getByLabel('Population details',{exact:true}).focus();
        await expect(page.getByLabel('Population details',{exact:true}).getByRole('tooltip')).toContainText('Free places');
        expect(errors).toEqual([]);
    }finally{await context.close();}
});
