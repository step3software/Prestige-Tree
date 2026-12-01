const {test, expect} = require('@playwright/test');

for (const width of [1280, 640, 320]) {
    test(`Abundance disclosure has visible keyboard focus at ${width}px`, async ({page}) => {
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.setViewportSize({width, height: 900});
        await page.goto('/');
        await expect(page.getByTestId('population')).toBeVisible();
        await page.evaluate(() => gameUI.session.runtimeServices.gameRuntime.stop());

        async function expectFocusRing(button) {
            await expect(button).toBeFocused();
            await expect(button).toHaveCSS('outline-style', 'solid');
            await expect(button).toHaveCSS('outline-width', '3px');
            await expect(button).toHaveCSS('outline-color', 'rgb(255, 255, 255)');
        }

        await page.keyboard.press('Tab'); // Skip link.
        await page.keyboard.press('Tab');
        await expectFocusRing(page.getByRole('button', {name: 'Save', exact: true}));
        await page.keyboard.press('Tab');
        await expectFocusRing(page.getByRole('button', {name: 'Settlements', exact: true}));
        await page.keyboard.press('Tab');
        await expectFocusRing(page.getByRole('button', {name: 'Settings', exact: true}));
        await page.keyboard.press('Enter');
        await expect(page.getByRole('heading', {name: 'Settlement settings'})).toBeVisible();
        await page.keyboard.press('Tab');
        await expectFocusRing(page.getByRole('button', {name: 'Export save', exact: true}));

        await page.evaluate(() => {
            const player = gameUI.session.saveState.player;
            player.organization.points = new Decimal(7);
            gameUI.session.modRules.civilization.buyUpgrade('abundance');
        });
        const details = page.getByTestId('abundance-details');
        const summary = details.locator('summary');
        await summary.scrollIntoViewIfNeeded();
        const summaryBounds = await summary.boundingBox();
        await summary.focus();
        await expectFocusRing(summary);
        expect(await summary.boundingBox()).toEqual(summaryBounds);
        await page.keyboard.press('Enter');
        await expect(details).toHaveAttribute('open', '');
        await expect(details.getByText(/^Food:/)).toBeVisible();
        await page.keyboard.press('Space');
        await expect(details).not.toHaveAttribute('open');
        await expectFocusRing(summary);
        await page.screenshot({path: `test-results/abundance-focus-${width}.png`, fullPage: true});

        const water = page.getByRole('button', {name: /^Water,/});
        await water.focus();
        await expectFocusRing(water);
        await page.keyboard.press('Enter');
        await expect(page.locator('#resource-title')).toHaveText('Water');
        const send = page.getByRole('button', {name: 'Send Collect water', exact: true});
        await send.scrollIntoViewIfNeeded();
        const bounds = await send.boundingBox();
        await send.focus();
        await expectFocusRing(send);
        expect(await send.boundingBox()).toEqual(bounds);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await page.screenshot({path: `test-results/keyboard-focus-${width}.png`, fullPage: true});
        await page.keyboard.press('Enter');
        await expect(page.getByRole('button', {name: 'Recall Collect water', exact: true})).toBeVisible();
        expect(errors).toEqual([]);
    });
}
