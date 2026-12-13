const {test, expect} = require('@playwright/test');

for (const width of [1280, 320]) {
    test('School administration unlocks Math, Writing and Science at ' + width + 'px', async ({page}) => {
        await page.setViewportSize({width, height: 800});
        await page.goto('/');
        await expect(page.getByTestId('population')).toBeVisible();
        await page.evaluate(() => {
            const session = gameUI.session;
            session.runtimeServices.gameRuntime.stop();
            session.saveState.player.organization.points = new Decimal(10);
            session.saveState.player.money.points = new Decimal(999);
        });
        const math = page.getByRole('button', {name: 'Math', exact: true});
        await expect(math).toHaveCount(0);
        await page.getByRole('button', {name: /^Time,/}).press('Enter');
        await expect(page.getByRole('button', {name: /^Found School/})).toHaveCount(0);

        await page.getByRole('button', {name: /^Money,/}).press('Enter');
        const group = title => page.locator('.upgrades').filter({has: page.getByRole('heading', {name: title, exact: true})});
        await expect(group('Trade upgrades').getByRole('button', {name: /^Market contacts/})).toBeVisible();
        await expect(group('Trade upgrades').getByRole('button', {name: /administration/})).toHaveCount(0);
        const administration = group('Administrative upgrades');
        await expect(administration.getByRole('button')).toHaveCount(2);
        await expect(administration.getByRole('button', {name: /^Civil administration/})).toBeVisible();
        const schoolAdministration = administration.getByRole('button', {name: /^School administration/});
        await expect(schoolAdministration).toBeDisabled();
        await page.evaluate(() => { gameUI.session.saveState.player.money.points = new Decimal(1000); });
        await schoolAdministration.press('Enter');
        await expect(math).toBeVisible();

        const panel = page.locator('#resource-panel');
        for (const name of ['Writing', 'Science']) {
            await page.getByRole('button', {name, exact: true}).press('Enter');
            await expect(panel.getByRole('button')).toHaveCount(1);
            await expect(panel.getByRole('button', {name: 'Found School of ' + name})).toBeDisabled();
        }
        await math.press('Enter');
        await expect(panel.getByRole('button')).toHaveCount(1);
        const found = panel.getByRole('button', {name: 'Found School of Math · $10,000'});
        await expect(found).toBeDisabled();
        await expect(found).toBeInViewport();
        const before = await found.boundingBox();
        await page.evaluate(() => { gameUI.session.saveState.player.money.points = new Decimal(10000); });
        await expect(found).toBeEnabled();
        expect(await found.boundingBox()).toEqual(before);
        await found.press('Enter');
        await expect(panel.getByRole('button', {name: 'School of Math founded'})).toBeDisabled();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await page.evaluate(() => gameUI.commands.save());
        await page.reload();
        await expect(panel.getByRole('heading', {name: 'Math'})).toBeVisible();
        await expect(panel.getByRole('button', {name: 'School of Math founded'})).toBeDisabled();
    });
}
