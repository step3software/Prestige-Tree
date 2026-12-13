const {test, expect} = require('@playwright/test');

for (const width of [1280, 320]) {
    test(`School can be founded and advanced from Time at ${width}px`, async ({page}) => {
        await page.setViewportSize({width, height: 800});
        await page.goto('/');
        await expect(page.getByTestId('population')).toBeVisible();
        await page.evaluate(() => {
            const session = gameUI.session;
            session.runtimeServices.gameRuntime.stop();
            session.saveState.player.organization.points = new Decimal(10);
        });
        await page.getByRole('button', {name: /^Time,/}).press('Enter');
        const school = page.getByRole('region', {name: 'School'});
        const found = school.getByRole('button', {name: /^Found School/});
        await expect(found).toBeDisabled();
        await expect(found).toBeInViewport();
        const before = await found.boundingBox();
        await page.evaluate(() => { gameUI.session.saveState.player.money.points = new Decimal(1000); });
        await expect(found).toBeEnabled();
        expect(await found.boundingBox()).toEqual(before);
        await found.press('Enter');

        const advance = school.getByRole('button', {name: /^Advance School/});
        await expect(advance).toBeDisabled();
        await expect(advance).toBeInViewport();
        await page.evaluate(() => { gameUI.session.saveState.player.freeTime.points = new Decimal(100); });
        await advance.press('Enter');
        await expect(school.getByRole('status')).toHaveText('First advance complete');
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await page.evaluate(() => gameUI.commands.save());
        await page.reload();
        await expect(school.getByRole('status')).toHaveText('First advance complete');
    });
}
