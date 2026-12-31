const {selectNode} = require('../support/node-map.cjs');
const { test, expect } = require('@playwright/test');

for (const width of [1280, 320]) {
    test(`buyable titles stay at the top across purchase states at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto('/');
        await expect(page.locator('#app')).toBeVisible();
        await page.evaluate(() => {
            gameUI.session.runtimeServices.gameRuntime.stop();
            const p = gameUI.session.saveState.player;
            p.organization.points = new Decimal(10);
            p.organization.best = new Decimal(10);
            p.craft.points = new Decimal(500);
            p.civ.fire = 10;
            p.civ.improvements.crafting = true;
            p.civ.improvements.clay = true;
            p.civ.improvements.gravity = true;
            p.civ.trade.active.slots = 3;
            p.civ.equipment['water-storage'] = 6;
            p.civ.equipment.jars = 2;
        });

        if (width === 320) {
            for (const node of ['Food', 'Shelter', 'Energy', 'Water']) {
                await selectNode(page, node);
                for (const phoneWidth of [320, 390, 600]) {
                    await page.setViewportSize({width: phoneWidth, height: 800});
                    const cards = await page.locator('.project-button.buyable').evaluateAll(buttons =>
                        buttons.map(button => {
                            const {left, right, top, bottom} = button.getBoundingClientRect();
                            const fits = button.scrollHeight <= button.clientHeight && button.scrollWidth <= button.clientWidth;
                            return {left, right, top, bottom, fits};
                        }));
                    const context = node + ' at ' + phoneWidth + 'px';
                    expect(cards.length, context).toBeGreaterThanOrEqual(2);
                    for (const [index, card] of cards.entries()) {
                        expect(card.fits, context + ' card ' + index).toBe(true);
                        expect(card.right, context).toBeLessThanOrEqual(phoneWidth);
                        if (index % 2) {
                            expect(card.top, context).toBe(cards[index - 1].top);
                            expect(card.left, context).toBeGreaterThan(cards[index - 1].right);
                        } else if (index) {
                            expect(card.top, context).toBeGreaterThan(cards[index - 2].bottom);
                        }
                    }
                }
            }
            await page.setViewportSize({width, height: 800});
        }

        async function expectTop(id) {
            const card = page.getByTestId('buyable-' + id);
            await card.scrollIntoViewIfNeeded();
            const geometry = await card.evaluate(el => {
                const box = el.getBoundingClientRect();
                const title = el.querySelector('strong').getBoundingClientRect();
                const css = getComputedStyle(el);
                return {
                    inset: title.top - box.top,
                    expected: parseFloat(css.borderTopWidth) + parseFloat(css.paddingTop),
                    height: box.height,
                    fits: el.scrollHeight <= el.clientHeight,
                };
            });
            expect(geometry.inset).toBeCloseTo(geometry.expected, 0);
            expect(geometry.height).toBe(200);
            expect(geometry.fits).toBe(true);
            return card;
        }

        await selectNode(page, 'Water');
        const pipes = page.getByTestId('buyable-pipes');
        await expect(pipes).toBeEnabled();
        await expectTop('pipes');
        await expectTop('jars'); // The tier-count small element used to absorb vertical space.
        await page.evaluate(() => { gameUI.session.saveState.player.civ.fire = 0; });
        await expect(pipes).toBeDisabled();
        await expectTop('pipes');
        await page.evaluate(() => { gameUI.session.saveState.player.civ.fire = 10; });
        await pipes.click();
        await expect(pipes).toBeDisabled();
        await expectTop('pipes');
        await page.evaluate(() => {
            gameUI.session.advance(30);
            gameUI.session.saveState.player.civ.equipment.pipes = 6;
        });
        await expect(pipes).toContainText('Maxed');
        await expect(pipes.locator('.project-cost')).toHaveCount(0);
        await expectTop('pipes');
        await pipes.scrollIntoViewIfNeeded();
        await page.screenshot({ path: `test-results/buyable-titles-water-${width}.png`, fullPage: true });

        await selectNode(page, 'Energy');
        await expectTop('clayPots');
        await page.evaluate(() => { gameUI.session.saveState.player.civ.equipment.clayPots = 6; });
        await expect(page.getByTestId('buyable-clayPots')).toContainText('Maxed');
        await expectTop('clayPots');
        await page.screenshot({ path: `test-results/buyable-titles-energy-${width}.png`, fullPage: true });
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
}
