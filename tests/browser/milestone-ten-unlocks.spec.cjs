const {test, expect} = require('@playwright/test');

test('the tenth Organization prestige reveals both nodes without selection controls at desktop and narrow widths', async ({page}) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(() => {
        const s = gameUI.session, p = s.saveState.player;
        s.runtimeServices.gameRuntime.stop();
        p.organization.points = p.organization.best = p.organization.total = new Decimal(9);
        p.points = new Decimal(44);
    });
    await expect(page.getByRole('button', {name: /^Money,/})).toHaveCount(0);
    await expect(page.getByRole('button', {name: /^Time,/})).toHaveCount(0);
    await page.getByRole('button', {name: /^Organization,/}).click();
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('button', {name: 'Develop Organization', exact: true}).click();
    for (const width of [1280, 390, 320]) {
        await page.setViewportSize({width, height: width === 1280 ? 800 : 844});
        await expect(page.getByRole('button', {name: /^choose/i})).toHaveCount(0);
        await expect(page.locator('.branch-choice')).toHaveCount(0);
        for (const name of ['Money', 'Time']) {
            const node = page.getByRole('button', {name: new RegExp(`^${name},`)});
            await expect(node).toBeEnabled();
            await node.focus();
            await page.keyboard.press('Enter');
            await expect(page.getByRole('heading', {name, exact: true})).toBeVisible();
            const action = page.getByRole('button', {name: name === 'Money' ? /^Send caravan/ : 'Hold festival · all Time'});
            const box = await action.boundingBox();
            expect(box.y).toBeGreaterThanOrEqual(0);
            expect(box.y + box.height).toBeLessThan(width === 1280 ? 800 : 844);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await page.screenshot({path: `test-results/milestone-ten-unlocks-${width}.png`, fullPage: true});
    }
    await page.evaluate(() => gameUI.commands.save());
    await page.reload();
    for (const name of ['Money', 'Time']) await expect(page.getByRole('button', {name: new RegExp(`^${name},`)})).toBeEnabled();
    expect(await page.evaluate(() => Object.hasOwn(gameUI.session.saveState.player.civ, 'tierThreeChoice'))).toBe(false);
    expect(errors).toEqual([]);
});

for (const [first, id, other, otherId] of [['Money', 'money', 'Time', 'freeTime'], ['Time', 'freeTime', 'Money', 'money']]) {
    test(`${first} prestige keeps both progressed nodes visible and relocks actions until milestone ten`, async ({page}) => {
        await page.setViewportSize({width: 390, height: 844});
        await page.goto('/');
        await expect(page.getByTestId('population')).toBeVisible();
        await page.evaluate(() => {
            const s = gameUI.session, p = s.saveState.player;
            s.runtimeServices.gameRuntime.stop();
            p.organization.points = p.organization.best = p.organization.total = new Decimal(9);
            p.points = new Decimal(44);
            s.modRules.civilization.prestige('organization');
            p.money.points = new Decimal(1020);
            s.modRules.civilization.buyUpgrade('supply-speed');
            p.freeTime.points = new Decimal(4);
            s.modRules.civilization.buySupply('speed');
        });
        await page.getByRole('button', {name: new RegExp(`^${first},`)}).click();
        if (id === 'freeTime') {
            const spring = page.getByRole('article', {name: 'Spring', exact: true});
            await expect(spring.getByRole('button', {name: 'Locked · Spring', exact: true})).toBeDisabled();
            await expect(spring).toContainText('Hold a first Festival');
        }
        page.once('dialog', dialog => dialog.accept());
        await page.getByRole('button', {name: id === 'money' ? /^Fund expedition ·/ : 'Hold festival · all Time', exact: true}).click();
        await expect(page.getByRole('button', {name: new RegExp(`^${first},`)})).toBeEnabled();
        await expect(page.getByRole('button', {name: new RegExp(`^${first}, locked`)})).toBeVisible();
        await expect(page.getByRole('button', {name: new RegExp(`^${other}, locked`)})).toBeVisible();
        await expect(page.getByTestId('tier-three-locked')).toHaveText(`Reach Organization 10 to unlock ${first}.`);
        expect(await page.evaluate(otherId => gameUI.session.modRules.civilization.prestige(otherId), otherId)).toBe(false);
        await page.evaluate(() => gameUI.commands.save());
        await page.reload();
        await expect(page.getByRole('button', {name: new RegExp(`^${first},`)})).toBeEnabled();
        await expect(page.getByRole('button', {name: new RegExp(`^${other}, locked`)})).toBeVisible();
        await expect(page.getByTestId('tier-three-locked')).toHaveText(`Reach Organization 10 to unlock ${first}.`);
        await page.evaluate(() => {
            const s = gameUI.session, p = s.saveState.player;
            s.runtimeServices.gameRuntime.stop();
            p.organization.points = p.organization.best = p.organization.total = new Decimal(9);
            p.points = new Decimal(44);
        });
        await page.getByRole('button', {name: /^Organization,/}).click();
        page.once('dialog', dialog => dialog.accept());
        await page.getByRole('button', {name: 'Develop Organization', exact: true}).click();
        await page.getByRole('button', {name: new RegExp(`^${other},`)}).click();
        page.once('dialog', dialog => dialog.accept());
        await page.getByRole('button', {name: otherId === 'money' ? /^Fund expedition ·/ : 'Hold festival · all Time', exact: true}).click();
        for (const name of ['Money', 'Time']) await expect(page.getByRole('button', {name: new RegExp(`^${name}, locked`)})).toBeEnabled();
    });
}
