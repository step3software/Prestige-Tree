const {openNodeMap, selectNode} = require('../support/node-map.cjs');
const {test, expect} = require('@playwright/test');

async function startProgressedSettlement(page) {
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(() => {
        const s = gameUI.session, p = s.saveState.player, rules = s.modRules.civilization;
        s.runtimeServices.gameRuntime.stop();
        p.organization.points = p.organization.best = p.organization.total = new Decimal(10);
        p.money.points = new Decimal(1120);
        rules.buyUpgrade('supply-slots'); rules.buyUpgrade('supply-speed');
        rules.buySupply('slots');
        rules.buySupply('speed');
        rules.prestige('money');
        p.organization.points = p.organization.best = p.organization.total = new Decimal(10);
        p.money.points = new Decimal(5);
        rules.buySupply('speed');
        p.civ.festival.runs = 1; p.civ.festival.levels.spring = 1;
        p.freeTime.points = new Decimal(100);
        rules.prestige('freeTime');
    });
}

for (const width of [1280, 390, 320]) {
    test(`Money and Time show active benefits while hiding unavailable run actions at ${width}px`, async ({page}) => {
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.setViewportSize({width, height: width === 1280 ? 800 : 844});
        await startProgressedSettlement(page);
        for (const name of ['Money', 'Time']) {
            const node = page.getByRole('button', {name: new RegExp(`^${name},`)});
            await openNodeMap(page);
            await node.focus();
            await page.keyboard.press('Enter');
            const requirement = page.getByTestId('tier-three-locked');
            await expect(requirement).toHaveCount(0);
            await expect(page.getByRole('button', {name: name === 'Money' ? /^Send caravan/ : 'Hold festival · all Time'})).toHaveCount(0);
            const benefit = page.getByTestId(name === 'Money' ? 'active-supplies' : 'festival-bonus');
            await expect(benefit).toContainText(name === 'Money' ? 'Buyable cap +1 · Worker speed 1.25×' : 'Growth 3×');
            if (name === 'Money') await expect(page.getByTestId('pending-supplies')).toHaveText('Next-run supplies: Worker speed 1.25×');
            const before = await benefit.boundingBox();
            await page.evaluate(() => { gameUI.session.saveState.player.civ.message = 'Your population has grown to 11.'; });
            await expect(requirement).toHaveCount(0);
            expect(await benefit.boundingBox()).toEqual(before);
            await selectNode(page, 'Food');
            await selectNode(page, name);
            await expect(requirement).toHaveCount(0);
            await page.evaluate(() => gameUI.commands.save());
            await page.reload();
            await page.evaluate(() => gameUI.session.runtimeServices.gameRuntime.stop());
            await expect(page.getByRole('heading', {name, exact: true})).toBeVisible();
            await expect(requirement).toHaveCount(0);
            await expect(benefit).toBeVisible();
            const box = await benefit.boundingBox();
            expect(box.y).toBeGreaterThanOrEqual(0);
            expect(box.y + box.height).toBeLessThan(width === 1280 ? 800 : 844);
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
            await page.screenshot({path: `test-results/unlock-${name.toLowerCase()}-${width}.png`, fullPage: true});
            await page.evaluate(() => {
                const p = gameUI.session.saveState.player;
                p.organization.best = p.organization.points = new Decimal(9);
            });
            await expect(requirement).toHaveCount(0);
            await page.evaluate(() => {
                const p = gameUI.session.saveState.player;
                p.organization.best = p.organization.points = new Decimal(10);
            });
            await expect(requirement).toHaveCount(0);
            await expect(page.getByRole('button', {name: name === 'Money' ? /^Send caravan/ : 'Hold festival · all Time'})).toBeVisible();
            await page.evaluate(() => {
                const p = gameUI.session.saveState.player;
                p.organization.best = p.organization.points = new Decimal(0);
            });
        }
        expect(errors).toEqual([]);
    });
}
