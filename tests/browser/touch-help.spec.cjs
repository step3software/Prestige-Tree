const {installPausedClock} = require('../support/paused-clock.cjs');
const {test, expect} = require('@playwright/test');
const {hold} = require('../support/touch-help.cjs');

test.use({hasTouch:true, isMobile:true, viewport:{width:390, height:844}});

test.beforeEach(async ({page}) => {
    await installPausedClock(page);
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(() => gameUI.session.runtimeServices.gameRuntime.stop());
});

test('hold help consumes release and the dismissal tap without dispatching', async ({page}) => {
    const action = page.getByRole('button', {name:'Send Gather', exact:true});
    const remaining = () => page.evaluate(() => gameUI.session.saveState.player.civ.actions.gather.remaining);
    const dialog = await hold(page, action, true);
    await expect(dialog).toHaveAccessibleName('Send Gather');
    const box = await action.boundingBox();
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await expect(dialog).toBeHidden();
    expect(await remaining()).toBe(0);
    await hold(page, action, true);
    await dialog.locator('.help-body').tap();
    await expect(dialog).toBeHidden();
    expect(await remaining()).toBe(0);

    await hold(page, page.locator('.growth-help'), true);
    await page.touchscreen.tap(10, 10);
    await expect(dialog).toBeHidden();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    expect(await remaining()).toBe(0);
    await action.tap();
    expect(await remaining()).toBeGreaterThan(0);
    await expect(page.getByRole('tooltip')).toHaveCount(0);
});

test('hold help has a tap alternative and ordinary touches leave details closed', async ({page}) => {
    await page.getByTestId('resource-tracker').tap();
    await page.locator('.growth-help').tap();
    await expect(page.getByRole('tooltip')).toHaveCount(0);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await page.getByRole('button', {name:'Help', exact:true}).tap();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', {name:'Growth', exact:true}).tap();
    await expect(dialog).toHaveAccessibleName('Growth');
    await expect(dialog).toContainText('Shelter limits growth');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('tooltip')).toHaveCount(0);
});

test('hold help waits for a stationary finger and cancels on movement', async ({page}) => {
    const session = await page.context().newCDPSession(page);
    const box = await page.getByTestId('resource-tracker').boundingBox();
    const start = {x:box.x + box.width / 2, y:box.y + box.height / 2};
    try {
        await session.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[start]});
        await page.clock.runFor(400);
        await expect(page.locator('dialog[open]')).toHaveCount(0);
        await session.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[{...start, x:start.x - 25}]});
        await page.clock.runFor(500);
        await expect(page.locator('dialog[open]')).toHaveCount(0);
    } finally {
        await session.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
        await session.detach();
    }
});
