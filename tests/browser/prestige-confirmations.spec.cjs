const {selectNode} = require('../support/node-map.cjs');
const {test, expect} = require('@playwright/test');
const {installPausedClock} = require('../support/paused-clock.cjs');

const settings = page => page.getByRole('button', {name: 'Settings', exact: true});
const option = (page, name) => page.getByRole('checkbox', {name, exact: true});

test.beforeEach(async ({page}) => {
    await installPausedClock(page);
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(() => gameUI.session.runtimeServices.gameRuntime.stop());
    await settings(page).click();
});

test('All reflects individual choices, survives reload and can restore warnings', async ({page}) => {
    await page.setViewportSize({width: 320, height: 720});
    const all = option(page, 'All');
    await expect(all).toBeChecked();
    await all.uncheck();
    await expect(page.locator('.prestige-confirmations input:checked')).toHaveCount(0);
    await option(page, 'Organization').check();
    await expect(all).toHaveJSProperty('indeterminate', true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.evaluate(() => gameUI.commands.save());
    await page.reload();
    await settings(page).click();
    await expect(all).toHaveJSProperty('indeterminate', true);
    await expect(option(page, 'Organization')).toBeChecked();
    await expect(option(page, 'Craft')).not.toBeChecked();
    await all.check();
    await expect(page.locator('.prestige-confirmations input:not(:checked)')).toHaveCount(0);
});

test('Craft needs four people even without confirmation and Organization still works at two', async ({page}) => {
    await option(page, 'Craft').uncheck();
    await settings(page).click();
    await selectNode(page, 'Craft');
    const develop = page.getByRole('button', {name: 'Develop Craft', exact: true});
    await expect(develop).toBeDisabled();
    await expect(page.getByText(/4 Population minimum/)).toBeVisible();
    await page.getByTestId('prestige-preview').focus();
    await expect(page.getByRole('tooltip')).toContainText('Reach 4 Population');
    await page.keyboard.press('Escape');
    await page.evaluate(() => { gameUI.session.saveState.player.points = new Decimal(3); });
    await expect(develop).toBeDisabled();
    await page.evaluate(() => { gameUI.session.saveState.player.points = new Decimal(4); });
    await expect(develop).toBeEnabled();
    await develop.press('Enter');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await page.evaluate(() => gameUI.session.saveState.player.craft.points.toNumber())).toBe(3);
    await expect(develop).toBeDisabled();
    await expect(page.getByTestId('population')).toHaveText('2');
    await selectNode(page, 'Organization');
    await page.getByRole('button', {name: 'Develop Organization', exact: true}).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await settings(page).click();
    await option(page, 'Organization').uncheck();
    await settings(page).click();
    await page.getByRole('button', {name: 'Develop Organization', exact: true}).click();
    expect(await page.evaluate(() => gameUI.session.saveState.player.organization.points.toNumber())).toBe(1);
});

test('All off also skips browser prompts on higher prestiges', async ({page}) => {
    await option(page, 'All').uncheck();
    await settings(page).click();
    await page.evaluate(() => {
        window.confirm = () => { throw Error('Unexpected confirmation'); };
        const p = gameUI.session.saveState.player;
        p.organization.points = new Decimal(20);
        p.money.points = new Decimal(30000);
        gameUI.session.modRules.civilization.foundSchool('school');
        p.civ.school.study = 6;
        p.civ.school.writing.knowledge = 3;
    });
    await selectNode(page, 'Writing');
    await page.getByRole('button', {name: 'Tier 4 prestige +6 Written Knowledge', exact: true}).click();
    expect(await page.evaluate(() => gameUI.session.saveState.player.civ.school.writing.knowledge)).toBe(9);
    await page.evaluate(() => {
        const p = gameUI.session.saveState.player;
        p.organization.points = new Decimal(10);
        p.money.points = new Decimal(21);
    });
    await selectNode(page, 'Money');
    await page.getByRole('button', {name: /^Buyable-retention supplies/}).click();
    await page.locator('#supply-retention input').nth(1).press('Space');
    await page.getByRole('button', {name: /^Fund expedition/}).click();
    expect(await page.evaluate(() => gameUI.session.saveState.player.civ.trade.runs)).toBe(1);
    expect(await page.evaluate(() => gameUI.session.saveState.player.money.points.toNumber())).toBe(0);
});

test('Time and challenge starts have independent warnings', async ({page}) => {
    await option(page, 'Time (festivals)').uncheck();
    await settings(page).click();
    await page.evaluate(() => {
        const p = gameUI.session.saveState.player;
        p.organization.points = new Decimal(10);
        p.freeTime.points = new Decimal(400);
        p.civ.festival.runs = 1;
        p.civ.festival.levels.spring = 1;
        window.confirm = () => false;
    });
    await selectNode(page, 'Time');
    await page.getByRole('button', {name: 'Hold festival · all Time', exact: true}).click();
    expect(await page.evaluate(() => gameUI.session.saveState.player.civ.festival.runs)).toBe(2);
    await page.evaluate(() => { gameUI.session.saveState.player.organization.points = new Decimal(10); });
    const start = page.getByRole('button', {name: 'Start Summer festival preparation', exact: true});
    await start.click();
    expect(await page.evaluate(() => gameUI.session.saveState.player.civ.festival.challenge)).toBeFalsy();
    await settings(page).click();
    await option(page, 'Festival challenges').uncheck();
    await settings(page).click();
    await start.click();
    expect(await page.evaluate(() => gameUI.session.saveState.player.civ.festival.challenge)).toBe('summer');
});
