const {openNodeMap, closeNodeMap} = require('../support/node-map.cjs');
const {test, expect} = require('@playwright/test');
const {installPausedClock} = require('../support/paused-clock.cjs');

for (const width of [1280, 320]) test('edit, cancel and reload settlement resources at ' + width, async ({page}) => {
    await page.setViewportSize({width, height: 800});
    await installPausedClock(page);
    await page.goto('/');
    const button = name => page.getByRole('button', {name, exact:true});
    const dialog = page.getByRole('dialog', {name:'Save editor'});
    const field = name => dialog.getByRole('spinbutton', {name, exact:true});
    await button('Settings').click();
    await button('Save editor').click();
    await expect(field('Population')).toHaveValue('2');
    await field('Food').fill('300');
    await button('Cancel').click();
    await button('Save editor').click();
    await expect(field('Food')).toHaveValue('10');
    await field('Organization').fill('10.5');
    await button('Apply and reload').click();
    await expect(dialog.getByRole('alert')).toContainText('whole number');
    await field('Organization').fill('10');
    await field('Longhouses').fill('1');
    await field('Written Knowledge').fill('20');
    await field('Food').fill('400');
    await expect(dialog).toContainText('10 housing');
    expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.screenshot({path:'test-results/editor-' + width + '.png'});
    await Promise.all([page.waitForEvent('load'), button('Apply and reload').click()]);
    await openNodeMap(page);
    await expect(page.getByRole('button', {name:/^Time,/})).toBeVisible();
    await closeNodeMap(page);
    await button('Settings').click();
    await button('Save editor').click();
    for (const [name,value] of [['Food','400'],['Organization','10'],['Longhouses','1'],['Written Knowledge','20']]) {
        await expect(field(name)).toHaveValue(value);
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
});
