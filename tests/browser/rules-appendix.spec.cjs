const {selectNode} = require('../support/node-map.cjs');
const {test, expect} = require('@playwright/test');

for (const width of [1280, 320]) test('Rules opens on the selected topic and searches across nodes at ' + width, async ({browser}) => {
    const page = await browser.newPage({viewport: {width, height: 750}, hasTouch: width === 320});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
        await page.goto('/');
        await expect(page.getByTestId('population')).toBeVisible();
        await page.evaluate(() => gameUI.session.runtimeServices.gameRuntime.stop());
        await selectNode(page, 'Food');
        const rules = page.getByRole('button', {name: 'Rules', exact: true});
        if (width === 320) await rules.tap();
        else await rules.press('Enter');
        const dialog = page.getByRole('dialog', {name: 'Rules'});
        const search = dialog.getByRole('searchbox');
        const topic = dialog.locator('details[open]');
        await expect(search).toBeFocused();
        await expect(dialog.locator('details')).toHaveCount(15);
        await expect(dialog.locator('summary')).toContainText(['Statecraft and settlements','Pantheon and Innovation','Wisdom and Time Crystals']);
        await expect(topic.locator('summary')).toHaveText('Food');
        await expect(topic).toContainText('Seed plots');
        await page.screenshot({path: 'test-results/rules-' + width + '.png'});
        expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth)).toBe(true);
        await search.fill('bELLoWs energy');
        await expect(topic.locator('dt')).toHaveText('Leather bellows');
        await expect(topic).toContainText('+50%');
        await search.fill('foreman');
        await expect(dialog.getByText('Automation and queues')).toBeVisible();
        await search.fill('unknownxyz');
        await expect(dialog.getByRole('status')).toHaveText('No matching rules.');
        await search.clear();
        await expect(topic.locator('summary')).toHaveText('Food');
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(rules).toBeFocused();
        await expect(page.locator('#resource-title')).toHaveText('Food');
        await selectNode(page, 'Organization');
        await page.getByRole('button', {name: 'Rewards', exact: true}).click();
        await expect(topic).toContainText('Unlock Money and Time.');
        await dialog.getByRole('button', {name: 'Close'}).click();
        await expect(dialog).toBeHidden();
        expect(errors).toEqual([]);
    } finally {
        await page.close();
    }
});
