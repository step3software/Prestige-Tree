const {test, expect} = require('@playwright/test');

async function open(page, organization = 10) {
    await page.goto('/');
    await expect(page.getByRole('heading', {name: 'Population', exact: false})).toBeVisible();
    await page.evaluate(organization => {
        gameUI.session.runtimeServices.gameRuntime.stop();
        const p = gameUI.session.saveState.player;
        p.organization.points = p.organization.best = p.organization.total = new Decimal(organization);
    }, organization);
    await page.getByRole('button', {name: /^Organization,/}).click();
}

for (const [name, id, other] of [['Trade', 'money', 'Time'], ['Time', 'freeTime', 'Trade']]) {
    test(`milestone ten offers both choices and ${name} selection survives reload and lower reset`, async ({page}) => {
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await open(page);
        const group = page.getByRole('group', {name: 'Milestone 10 branch choice'});
        await expect(group).toContainText('Choose one for this run');
        for (const width of [1280, 390, 320]) {
            await page.setViewportSize({width, height: 844});
            for (const branch of ['Trade', 'Time']) {
                const button = group.getByRole('button', {name: `Choose ${branch}`, exact: true});
                await expect(button).toBeEnabled();
                const bounds = await button.boundingBox();
                expect(bounds.y).toBeGreaterThanOrEqual(0);
                expect(bounds.y + bounds.height).toBeLessThanOrEqual(844);
            }
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
            await page.screenshot({path: `test-results/milestone-ten-choice-${name}-${width}.png`, fullPage: true});
        }
        await group.getByRole('button', {name: `Choose ${name}`, exact: true}).focus();
        await page.keyboard.press('Enter');
        await expect(page.getByRole('heading', {name, exact: true})).toBeVisible();
        await expect(page.locator('#resource-panel')).toBeFocused();
        await expect(page.getByRole('button', {name: new RegExp(`^${other},`)})).toHaveCount(0);
        expect(await page.evaluate(() => gameUI.session.saveState.player.civ.tierThreeChoice)).toBe(id);
        await page.evaluate(() => gameUI.commands.save());
        await page.reload();
        await expect(page.getByRole('heading', {name, exact: true})).toBeVisible();
        await page.evaluate(() => gameUI.session.runtimeServices.gameRuntime.stop());
        await page.getByRole('button', {name: /^Organization,/}).click();
        await expect(group.getByRole('button', {name: `${name} selected`, exact: true})).toBeDisabled();
        await expect(group.getByRole('button', {name: `Choose ${other}`, exact: true})).toBeDisabled();
        expect(await page.evaluate(id => gameUI.session.gameView.app.chooseBranch(id), id === 'money' ? 'freeTime' : 'money')).toBe(false);
        await page.evaluate(() => {gameUI.session.saveState.player.points = new Decimal(48);});
        page.once('dialog', dialog => dialog.accept());
        await page.getByRole('button', {name: 'Develop Organization', exact: true}).click();
        expect(await page.evaluate(() => gameUI.session.saveState.player.civ.tierThreeChoice)).toBe(id);
        expect(errors).toEqual([]);
    });
}

test('milestone nine has no choice and a frozen game cannot select through the UI command', async ({page}) => {
    await open(page, 9);
    await expect(page.getByRole('group', {name: 'Milestone 10 branch choice'})).toHaveCount(0);
    expect(await page.evaluate(() => gameUI.session.gameView.app.chooseBranch('money'))).toBe(false);
    await page.evaluate(() => {
        const p = gameUI.session.saveState.player;
        p.organization.points = p.organization.best = new Decimal(10);
        gameUI.session.gameRules.tickFaulted = true;
    });
    await expect(page.getByRole('button', {name: 'Choose Trade', exact: true})).toBeDisabled();
    expect(await page.evaluate(() => gameUI.session.gameView.app.chooseBranch('money'))).toBe(false);
    expect(await page.evaluate(() => gameUI.session.saveState.player.civ.tierThreeChoice)).toBe('');
});
