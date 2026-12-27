const {selectNode} = require('../support/node-map.cjs');
const {test, expect} = require('@playwright/test');

test('milestone ten has manual equipment controls after reloading the old automatic equipment setting', async ({page}) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/');
    await expect(page.getByRole('heading', {name: 'Population', exact: false})).toBeVisible();
    await page.evaluate(() => {
        gameUI.session.runtimeServices.gameRuntime.stop();
        const p = gameUI.session.saveState.player;
        p.organization.points=new Decimal(10);p.organization.best=new Decimal(10);
        p.organization.total = new Decimal(10);
        p.civ.improvements.crafting = true;
        p.craft.points = new Decimal(20);
        p.civ.autoBuild = true;
        gameUI.commands.save();
    });
    await page.reload();
    await expect(page.getByRole('heading', {name: 'Population', exact: false})).toBeVisible();
    await page.evaluate(() => gameUI.session.runtimeServices.gameRuntime.stop());
    expect(await page.evaluate(() => Object.hasOwn(gameUI.session.saveState.player.civ, 'autoBuild'))).toBe(false);
    for (const width of [1280, 390]) {
        await page.setViewportSize({width, height: 844});
        await selectNode(page, 'Food');
        await expect(page.getByRole('combobox', {name: 'Order priority'})).toBeVisible();
        await expect(page.getByRole('button', {name: /^Auto-build:/})).toHaveCount(0);
        await expect(page.getByRole('button', {name: /^Woven food baskets/})).toBeEnabled();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await page.screenshot({path: `test-results/remove-auto-build-${width}.png`, fullPage: true});
    }
    await page.getByRole('button', {name: /^Woven food baskets/}).click();
    expect(await page.evaluate(() => gameUI.session.saveState.player.civ.project)).toBe('foodBaskets');
    await page.evaluate(() => gameUI.session.modRules.civilization.advance(30));
    expect(await page.evaluate(() => gameUI.session.saveState.player.civ.equipment.foodBaskets)).toBe(1);
    expect(await page.evaluate(() => gameUI.session.saveState.player.civ.project)).toBe('');
    await selectNode(page, 'Organization');
    await page.getByRole('button',{name:'Rewards',exact:true}).click();
    await expect(page.locator('.rules-pages details[open]')).toContainText('Unlock Money and Time.');await page.keyboard.press('Escape');
    await expect(page.getByText('Unlock auto-building. Keep huts.', {exact: true})).toHaveCount(0);
    expect(errors).toEqual([]);
});
