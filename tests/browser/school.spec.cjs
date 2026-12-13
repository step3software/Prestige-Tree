const {test, expect} = require('@playwright/test');

for (const width of [1280, 320]) {
    test('School classrooms run independently and prestige converts Study at ' + width + 'px', async ({page}) => {
        await page.setViewportSize({width, height: 800});
        await page.goto('/');
        await expect(page.getByTestId('population')).toBeVisible();
        await page.evaluate(() => {
            const session = gameUI.session, p = session.saveState.player;
            session.runtimeServices.gameRuntime.stop();
            p.organization.points = new Decimal(19);
            p.money.points = new Decimal(21100);
            p.freeTime.points = new Decimal(5000);
            p.points = new Decimal(12);
            p.food.points = p.water.points = new Decimal(100);
        });
        const math = page.getByRole('button', {name: 'Math', exact: true});
        await expect(math).toHaveCount(0);
        await page.evaluate(() => { gameUI.session.saveState.player.organization.points = new Decimal(20); });
        await expect(page.getByRole('button', {name: 'Writing', exact: true})).toBeVisible();
        await expect(page.getByRole('button', {name: 'Science', exact: true})).toBeVisible();
        await math.press('Enter');
        const panel = page.locator('#resource-panel');
        await expect(panel.getByRole('button')).toHaveCount(1);
        await panel.getByRole('button', {name: 'Found School of Math · $10,000'}).press('Enter');
        await panel.getByRole('button', {name: 'Build classroom · $100', exact: true}).press('Enter');
        await panel.getByRole('button', {name: 'Build classroom · $10,000', exact: true}).press('Enter');

        const first = panel.getByRole('article', {name: 'Classroom 1'});
        const second = panel.getByRole('article', {name: 'Classroom 2'});
        await expect(first).toContainText('$1,000 · 5,000 Time');
        const start = first.getByRole('button', {name: 'Start class'});
        await expect(start).toBeInViewport();
        const secondBounds = await second.boundingBox();
        await start.press('Enter');
        await expect(first.getByRole('button', {name: '60s left'})).toBeDisabled();
        await expect(second.getByRole('button', {name: 'Start class'})).toBeDisabled();
        expect(await second.boundingBox()).toEqual(secondBounds);
        await page.evaluate(() => gameUI.session.advance(59));
        await expect(first.getByRole('button', {name: '1s left'})).toBeDisabled();
        await expect(panel.getByText('0 Mathematical Study', {exact: true})).toBeVisible();
        await page.evaluate(() => gameUI.session.advance(1));
        await expect(panel.getByText('5 Mathematical Study', {exact: true})).toBeVisible();

        const prestige = panel.getByRole('button', {name: 'Tier 4 prestige · Convert Study'});
        page.once('dialog', async dialog => {
            expect(dialog.message()).toContain('5 Mathematical Study → 5 Mathematical Knowledge');
            expect(dialog.message()).toContain('Clear all Money and Time progress');
            await dialog.dismiss();
        });
        await prestige.press('Enter');
        await expect(panel.getByText('5 Mathematical Study', {exact: true})).toBeVisible();
        page.once('dialog', dialog => dialog.accept());
        await prestige.press('Enter');
        await expect(panel.getByText('0 Mathematical Study', {exact: true})).toBeVisible();
        await expect(panel.getByText('5 Mathematical Knowledge', {exact: true})).toBeVisible();
        await expect(second).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

        await page.evaluate(() => gameUI.commands.save());
        await page.reload();
        await expect(panel.getByRole('heading', {name: 'Math'})).toBeVisible();
        await expect(second).toBeVisible();
        await expect(panel.getByText('5 Mathematical Knowledge', {exact: true})).toBeVisible();
    });
}
