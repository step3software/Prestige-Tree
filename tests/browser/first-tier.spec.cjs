const {test,expect} = require('@playwright/test');
const {installPausedClock} = require('../support/paused-clock.cjs');

for (const width of [1280,390,320]) {
    test('Farm staffing, irrigation, quality and Fire warning at '+width+'px', async ({page})=>{
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await installPausedClock(page);
        await page.setViewportSize({width,height:900});
        await page.goto('/');
        await expect(page.getByTestId('population')).toBeVisible();
        await page.evaluate(()=>{
            const s = gameUI.session, p = s.saveState.player;
            s.runtimeServices.gameRuntime.stop();
            p.points = new Decimal(12);
            p.food.points = new Decimal(60);
            p.water.points = new Decimal(50);
            p.organization.points = p.organization.best = new Decimal(15);
            p.civ.improvements.farming = true;
            p.civ.ingredients = {produce:0.3, meat:0.3, grain:0.4};
            p.civ.fire = 8;
            p.civ.cooks = 3;
        });
        const tab = name=>page.getByRole('button',{name:new RegExp('^'+name+',')}).click();
        const advance = seconds=>page.evaluate(n=>gameUI.session.advance(n),seconds);
        const fits = async()=>expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await tab('Food');
        await expect(page.getByRole('heading',{name:'Food quality 200.5%'})).toBeVisible();
        await expect(page.locator('[data-job=farm]')).toHaveCount(0);
        await page.locator('#farmers input[value="3"]').press('Space');
        await expect(page.locator('.fields')).toContainText('75 Grain');
        const irrigate = page.getByRole('button',{name:'Irrigate · 20 Water'});
        await expect(irrigate).toBeDisabled();
        await advance(15);
        await irrigate.click();
        await expect(page.locator('.fields')).toContainText('112.5 Grain');
        await fits();
        await page.locator('.fields').screenshot({path:'test-results/fields-'+width+'.png'});
        await tab('Water');
        await expect(page.getByRole('button',{name:'Irrigated',exact:true})).toBeDisabled();
        await tab('Food');
        await advance(25);
        await expect(page.locator('.fields')).toContainText('5.63/s');
        await tab('Energy');
        await page.evaluate(()=>{gameUI.session.saveState.player.civ.fire=16;});
        await page.locator('#fire-tenders input[value="1"]').press('Space');
        await expect(page.locator('.fire-warning')).toContainText('Tender death in 3s');
        await fits();
        await advance(3);
        await expect(page.getByTestId('population')).toHaveText('11');
        await expect(page.locator('#fire-tenders input:checked')).toHaveCount(0);
        expect(errors).toEqual([]);
    });
}
