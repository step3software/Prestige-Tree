const {selectNode} = require('../support/node-map.cjs');
const {test, expect} = require('@playwright/test');
const {installPausedClock} = require('../support/paused-clock.cjs');

async function openFundedGame(page, width) {
    await page.setViewportSize({width, height: 1000});
    await installPausedClock(page);
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(() => {
        const s = gameUI.session, p = s.saveState.player;
        s.runtimeServices.gameRuntime.stop();
        p.organization.points = new Decimal(20);
        p.points = new Decimal(24);
        p.craft.points = new Decimal(100);
        p.money.points = new Decimal(1000000000);
        p.civ.festival.runs=1; p.freeTime.points = new Decimal(50000);
        p.food.points = p.water.points = new Decimal(100);
        p.civ.fire = 10;
        s.modRules.civilization.foundSchool('school');
        s.modRules.civilization.buildClassroom('school');
    });
}

for (const width of [1280, 320]) {
    test('classroom progress fills upward from empty and preserves controls at ' + width + 'px', async ({page}) => {
        await openFundedGame(page, width);
        await selectNode(page, 'School');
        const room = page.getByRole('article', {name: 'Classroom 1'});
        const progress = room.getByRole('progressbar', {name: 'Classroom 1 semester completion'});
        await expect(progress).toHaveCount(0);
        await page.getByRole('button', {name: 'Start semester'}).click();
        await expect(progress).toHaveAttribute('aria-valuenow', '0');
        await expect(progress).toHaveAttribute('aria-orientation', 'vertical');
        const fill = room.locator('.classroom-fill');
        expect((await fill.boundingBox()).height).toBe(0);
        const bounds = await room.evaluate(el => ({top: el.offsetTop, height: el.offsetHeight, width: el.offsetWidth}));
        await page.evaluate(() => gameUI.session.advance(30));
        await expect(progress).toHaveAttribute('aria-valuenow', '30');
        await expect(progress).toHaveAttribute('aria-valuetext', '50% complete');
        const half = await fill.boundingBox(), meter = await progress.boundingBox();
        expect(Math.abs(half.height - meter.height / 2)).toBeLessThan(1);
        expect(Math.abs(half.y + half.height - meter.y - meter.height)).toBeLessThan(1);
        await expect(fill).toHaveCSS('--node-color', '#dfdfdf');
        const fillColor = await fill.evaluate(el => getComputedStyle(el).backgroundColor);
        expect(fillColor).not.toBe('rgba(0, 0, 0, 0)');
        expect(await room.evaluate(el => ({top: el.offsetTop, height: el.offsetHeight, width: el.offsetWidth}))).toEqual(bounds);
        await page.evaluate(() => gameUI.commands.save());
        await page.reload();
        await expect(progress).toHaveAttribute('aria-valuenow', '30');
        await page.evaluate(() => { gameUI.session.runtimeServices.gameRuntime.stop(); gameUI.session.advance(29); });
        await expect(progress).toHaveAttribute('aria-valuenow', '59');
        await page.evaluate(() => gameUI.session.advance(1));
        await expect(progress).toHaveCount(0);
        await expect(page.getByText('5 Study', {exact: true})).toBeVisible();
    });

    test('primary resource prestiges share the centered square and preserve labels at ' + width + 'px', async ({page}) => {
        await openFundedGame(page, width);
        const panel = page.locator('#resource-panel');
        for (const name of ['Craft', 'Organization', 'Money', 'Time', 'Math', 'Writing', 'Science']) {
            await selectNode(page, name);
            // The closed dialog can leave the pointer over the button's hover zoom.
            await page.mouse.move(0, 0);
            const button = panel.locator('button.prestige-button');
            await expect(button).toHaveCount(1);
            const bounds = await button.boundingBox(), parent = await panel.boundingBox();
            expect(bounds.width).toBe(140);
            expect(bounds.height).toBe(140);
            expect(Math.abs(bounds.x + bounds.width / 2 - parent.x - parent.width / 2)).toBeLessThan(1);
            await expect(button).toHaveCSS('border-radius', '4px');
            expect(await button.evaluate(el => el.scrollHeight <= el.clientHeight)).toBe(true);
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        }
    });
}

test('Shelter separates shelter improvements from work improvements and keeps purchases functional', async ({page}) => {
    await openFundedGame(page, 390);
    await selectNode(page, 'Shelter');
    const groups = page.locator('#resource-panel .projects.upgrades');
    const shelter = groups.filter({has: page.getByRole('heading', {name: 'Shelter upgrades', exact: true})});
    const work = groups.filter({has: page.getByRole('heading', {name: 'Work upgrades', exact: true})});
    await expect(shelter).toHaveCount(1);
    await expect(work).toHaveCount(1);
    for (const name of ['Work songs', 'Laborers', 'Work queue']) {
        await expect(work.getByRole('button', {name: new RegExp('^' + name)})).toHaveCount(1);
        await expect(shelter.getByRole('button', {name: new RegExp('^' + name)})).toHaveCount(0);
    }
    await expect(shelter.getByRole('button', {name: /^Wattle and daub/})).toHaveCount(1);
    await work.getByRole('button', {name: /^Work songs/}).click();
    expect(await page.evaluate(() => gameUI.session.saveState.player.civ.improvements.workSongs)).toBe(true);
    expect(await page.evaluate(() => gameUI.session.saveState.player.organization.points.toNumber())).toBe(18);
    await expect(work.getByRole('button', {name: /^Work songs · Owned/})).toBeDisabled();
});
