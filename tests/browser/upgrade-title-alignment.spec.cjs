const {selectNode} = require('../support/node-map.cjs');
const { test, expect } = require('@playwright/test');

for (const width of [1280, 320]) {
    test(`upgrade titles and costs stay anchored across purchase states at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto('/');
        await expect(page.locator('#app')).toBeVisible();
        await page.evaluate(() => {
            gameUI.session.runtimeServices.gameRuntime.stop();
            const p = gameUI.session.saveState.player;
            p.organization.points = new Decimal(10);
            p.organization.best = new Decimal(10);
            p.craft.points = new Decimal(500);
            p.food.points = p.water.points = new Decimal(50);
            p.civ.fire = 10;
        });

        async function expectAnchored(card, hasCost) {
            await card.scrollIntoViewIfNeeded();
            await expect(card.locator('.project-cost')).toHaveCount(hasCost ? 1 : 0);
            const bounds = await card.evaluate(el => {
                const box = el.getBoundingClientRect();
                const css = getComputedStyle(el);
                const title = el.querySelector('strong').getBoundingClientRect();
                const effect = el.querySelector('strong').nextElementSibling.getBoundingClientRect();
                const cost = el.querySelector('.project-cost');
                return {
                    top: el.querySelector('strong').getBoundingClientRect().top - box.top,
                    effectGap: effect.top - title.bottom,
                    topInset: parseFloat(css.borderTopWidth) + parseFloat(css.paddingTop),
                    bottom: cost ? box.bottom - cost.getBoundingClientRect().bottom : null,
                    bottomInset: parseFloat(css.borderBottomWidth) + parseFloat(css.paddingBottom),
                    height: box.height,
                    fits: el.scrollHeight <= el.clientHeight,
                };
            });
            expect(bounds.top).toBeCloseTo(bounds.topInset, 0);
            if (hasCost) expect(bounds.bottom).toBeCloseTo(bounds.bottomInset, 0);
            expect(bounds.effectGap).toBeGreaterThanOrEqual(0);
            expect(bounds.effectGap).toBeLessThanOrEqual(4.5);
            expect(bounds.height).toBe(200);
            expect(bounds.fits).toBe(true);
        }

        const expectedNames = {Water: ['Carrying yokes', 'Gravity-fed spring', 'Emergency cistern'], Energy: ['Dancing firelight', 'Shared hearths'], Shelter: ['Wattle and daub', 'Dry stone walls', 'Chimneys', 'Timber frames', 'Laborers', 'Work songs', 'Work queue'], Craft: ['Crafting', 'Clay', 'Copper working', 'Masonry']};
        for (const resource of ['Water', 'Energy', 'Shelter', 'Craft']) {
            await selectNode(page, resource);
            const titles = page.locator('.project-button.upg strong');
            await expect(titles).toHaveText(expectedNames[resource].map(name => new RegExp('^' + name)));
            if (resource === 'Water') {
                await expect(page.getByRole('button', {name: /^Gravity-fed spring/})).not.toContainText('Organization');
                await expect(page.getByRole('button', {name: /^Gravity-fed spring/})).not.toContainText('Food');
                await expect(page.getByRole('button', {name: /^Emergency cistern/})).toContainText('100 Water · 2 Craft · 1 Organization');
            }
            const card = page.locator('.project-button.upg').first();
            await expect(card).toBeEnabled();
            await expectAnchored(card, true);
            await page.evaluate(() => {
                const p = gameUI.session.saveState.player;
                p.craft.points = new Decimal(0);
                p.civ.fire = 0;
            });
            await expect(card).toBeDisabled();
            await expectAnchored(card, true);
            await page.evaluate(() => {
                const p = gameUI.session.saveState.player;
                p.craft.points = new Decimal(500);
                p.civ.fire = 10;
            });
            await card.press('Enter');
            await expect(card).toContainText(resource === 'Craft' ? 'Learned' : 'Owned');
            await expect(card).toBeDisabled();
            await expectAnchored(card, false);
            await expect(titles).toHaveText(expectedNames[resource].map(name => new RegExp('^' + name)));
            await page.screenshot({ path: `test-results/upgrade-titles-${resource}-${width}.png`, fullPage: true });
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
}
