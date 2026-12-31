const {selectNode} = require('../support/node-map.cjs');
const {test, expect} = require('@playwright/test');

for (const width of [1280, 320]) test(`route buyables share count, card and active Money cap at ${width}px`, async ({page}) => {
    await page.setViewportSize({width, height:900});
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto('/'); await expect(page.locator('#app')).toBeVisible();
    await page.evaluate(() => {
        const s = gameUI.session, p = s.saveState.player;
        s.runtimeServices.gameRuntime.stop();
        p.organization.points = new Decimal(10);
        p.points = new Decimal(8);
        p.civ.improvements.crafting = true;
        p.food.routes.gather = p.food.routes.hunt = 2;
        p.food.points = p.water.points = new Decimal(100);
    });
    await selectNode(page, 'Food');
    const equipment = page.getByTestId('buyable-digging');
    for (const [id, name] of [['gather-tools','Explore farther afield'], ['hunt-tools','Hunt bigger game']]) {
        const card = page.getByTestId('buyable-' + id);
        await expect(card).not.toContainText('Level');
        await expect(card).toContainText(name + ': 2/3');
        await expect(card.locator('.effect-line')).toHaveText(id==='hunt-tools' ? ['Crew 1.5×','yield 2× / level'] : ['Time 1.2×','yield 1.5× / level']);
        const lines=await card.locator('.effect-line').evaluateAll(elements=>elements.map(el=>{const r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom};}));
        expect(lines[1].top).toBeGreaterThanOrEqual(lines[0].bottom);
        await expect(card.locator('.project-cost')).toHaveText(/^\d+ work · Requires 4 Organization$/);
        const style = element => {
            const s = getComputedStyle(element);
            return {width:s.width,height:s.height,radius:s.borderRadius,font:s.fontSize,align:s.textAlign};
        };
        expect(await card.evaluate(style)).toEqual(await equipment.evaluate(style));
        await card.focus(); await page.keyboard.press('Enter');
        await expect(card).toBeDisabled();
        await page.evaluate(() => gameUI.session.advance(30));
        await expect(card).toContainText(name + ': 3/3');
        await expect(card).toBeDisabled();
        await expect(card).not.toContainText('Requires');
    }
    await page.screenshot({path:test.info().outputPath('purchase-effects-'+width+'.png'),fullPage:true});
    await page.evaluate(() => gameUI.commands.save()); await page.reload();
    await page.evaluate(() => gameUI.session.runtimeServices.gameRuntime.stop());
    await expect(page.getByTestId('buyable-gather-tools')).toContainText('3/3');
    await expect(page.getByTestId('buyable-hunt-tools')).toBeDisabled();
    await page.evaluate(() => {
        const s = gameUI.session, p = s.saveState.player, e = s.modRules.civilization;
        p.money.points = new Decimal(111);
        if (!e.buyUpgrade('supply-slots')) throw Error('Cap supply unlock failed');
        if (!e.buySupply('slots', 2) || !e.prestige('money')) throw Error('Funded cap fixture failed');
        p.organization.points = new Decimal(10);
        p.civ.improvements.crafting = true;
    });
    for (const id of ['gather-tools', 'hunt-tools']) {
        await expect(page.getByTestId('buyable-' + id)).toContainText('0/5');
        await expect(page.getByTestId('buyable-' + id)).toBeEnabled();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
});
