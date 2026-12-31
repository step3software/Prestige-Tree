const {openNodeMap, selectNode} = require('../support/node-map.cjs');
const {test, expect} = require('@playwright/test');

for (const width of [1280, 320]) {
    test('School classrooms start together and prestige converts Study at ' + width + 'px', async ({page}) => {
        await page.setViewportSize({width, height: 800});
        await page.goto('/');
        await expect(page.getByTestId('population')).toBeVisible();
        await page.evaluate(() => {
            const session = gameUI.session, p = session.saveState.player;
            session.runtimeServices.gameRuntime.stop();
            p.organization.points = new Decimal(19);
            p.money.points = new Decimal(22100);
            p.freeTime.points = new Decimal(5000);
            p.points = new Decimal(12);
            p.food.points = p.water.points = new Decimal(100);
        });
        await openNodeMap(page);
        const math = page.getByRole('button', {name: 'Math', exact: true});
        await expect(math).toHaveCount(0);
        await page.evaluate(() => { gameUI.session.saveState.player.organization.points = new Decimal(20); });
        await expect(page.getByRole('button', {name: 'Writing', exact: true})).toBeVisible();
        await expect(page.getByRole('button', {name: 'Science', exact: true})).toBeVisible();
        const school = page.getByRole('button', {name:'School', exact:true});
        await school.press('Enter');
        const panel = page.locator('#resource-panel');
        await expect(panel.getByRole('button')).toHaveCount(1);
        await panel.getByRole('button', {name: 'Found School $10,000'}).press('Enter');
        await panel.getByRole('button', {name: 'Build classroom · $100', exact: true}).press('Enter');
        await panel.getByRole('button', {name: 'Build classroom · $10,000', exact: true}).press('Enter');

        const first = panel.getByRole('article', {name: 'Classroom 1'});
        const second = panel.getByRole('article', {name: 'Classroom 2'});
        await expect(first).toContainText('$1,000 · 5,000 Time');
        await first.getByRole('checkbox', {name: 'Students: set 3', exact: true}).press('Space');
        await second.getByRole('checkbox', {name: 'Students: set 2', exact: true}).press('Space');
        await expect(first).toContainText('$1,000 · 3,000 Time');
        await expect(second).toContainText('$1,000 · 2,000 Time');
        const start = panel.getByRole('button', {name: 'Start semester', exact: true});
        await expect(start).toBeEnabled();
        const startBounds = await start.boundingBox();
        expect(startBounds.y + startBounds.height).toBeLessThanOrEqual((await first.boundingBox()).y);
        const secondBounds = await second.evaluate(el => ({top: el.getBoundingClientRect().top + scrollY, width: el.offsetWidth, height: el.offsetHeight}));
        await start.press('Enter');
        await expect(first.getByRole('status')).toHaveText('60s left');
        await expect(second.getByRole('status')).toHaveText('60s left');
        await expect(start).toBeDisabled();
        for (const checkbox of await first.getByRole('checkbox').all()) await expect(checkbox).toBeDisabled();
        expect(await second.evaluate(el => ({top: el.getBoundingClientRect().top + scrollY, width: el.offsetWidth, height: el.offsetHeight}))).toEqual(secondBounds);
        await page.evaluate(() => gameUI.session.advance(59));
        await expect(first.getByRole('status')).toHaveText('1s left');
        await expect(panel.getByText('0 Study', {exact: true})).toBeVisible();
        await page.evaluate(() => gameUI.session.advance(1));
        await expect(panel.getByText('5 Study', {exact: true})).toBeVisible();

        await expect(panel.locator('.prestige-button')).toHaveCount(0);
        await openNodeMap(page);
        await math.press('Enter');
        await expect(panel.locator('.classroom-grid')).toHaveCount(0);
        const prestige = panel.getByRole('button', {name: 'Tier 4 prestige +5 Mathematical Knowledge'});
        page.once('dialog', async dialog => {
            expect(dialog.message()).toContain('5 Study → 5 Mathematical Knowledge');
            expect(dialog.message()).toContain('Clear all Money and Time progress');
            await dialog.dismiss();
        });
        await prestige.press('Enter');
        await expect(panel.getByText('5 Study', {exact: true})).toBeVisible();
        page.once('dialog', dialog => dialog.accept());
        await prestige.press('Enter');
        await expect(panel.getByText('0 Study', {exact: true})).toBeVisible();
        await expect(panel.getByText('5 Mathematical Knowledge', {exact: true})).toBeVisible();
        await expect(second).toHaveCount(0);
        await openNodeMap(page);
        for (const name of ['Writing', 'Science']) {
            await expect(page.getByRole('button', {name, exact: true})).toHaveCount(0);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

        await page.evaluate(() => gameUI.commands.save());
        await page.reload();
        await expect(panel.getByRole('heading', {name: 'Math', exact: true})).toBeVisible();
        await expect(panel.getByText('5 Mathematical Knowledge', {exact: true})).toBeVisible();
        await selectNode(page, 'School');
        await expect(second).toBeVisible();
    });
}

test('semester shortage keeps controls stable and changing selection recovers without a partial start', async ({page}) => {
    await page.setViewportSize({width: 390, height: 900});
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(() => {
        const s = gameUI.session, p = s.saveState.player, rules = s.modRules.civilization;
        s.runtimeServices.gameRuntime.stop();
        p.organization.points = new Decimal(20);
        p.money.points = new Decimal(50000);
        p.freeTime.points = new Decimal(5000);
        p.points = new Decimal(12);
        rules.foundSchool('school');
        rules.buildClassroom('school');
        rules.buildClassroom('school');
        p.money.points = new Decimal(1000);
    });
    await selectNode(page, 'School');
    const panel = page.locator('#resource-panel'), start = panel.getByRole('button', {name: 'Start semester'});
    await expect(start).toBeDisabled();
    await expect(panel.locator('.school-feedback')).toContainText('Needs 2000 Money and 10000 Time');
    const buttonBounds = await start.boundingBox();
    await panel.getByRole('article', {name: 'Classroom 2'}).getByRole('checkbox', {name: 'Teachers: set 1'}).uncheck();
    await expect(start).toBeEnabled();
    expect(await start.boundingBox()).toEqual(buttonBounds);
    await start.click();
    await expect(panel.getByRole('article', {name: 'Classroom 1'}).getByRole('status')).toHaveText('60s left');
    await expect(panel.getByRole('article', {name: 'Classroom 2'}).getByRole('status')).toHaveText('Not selected');
    await page.evaluate(() => {
        const p = gameUI.session.saveState.player;
        p.money.points = new Decimal(5000);
        p.freeTime.points = new Decimal(20000);
    });
    await panel.getByRole('article', {name: 'Classroom 2'}).getByRole('checkbox', {name: 'Teachers: set 1'}).check();
    await expect(start).toBeDisabled();
    await expect(panel.locator('.school-feedback')).toContainText('Semester in progress');
    await page.evaluate(() => gameUI.commands.save());
    await page.reload();
    await expect(panel.getByRole('article', {name: 'Classroom 1'}).getByRole('checkbox', {name: 'Students: set 5'})).toBeDisabled();
    await expect(start).toBeDisabled();
    await page.evaluate(() => gameUI.session.advance(60));
    await expect(start).toBeEnabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
