const {test, expect} = require('@playwright/test');

test.use({hasTouch:true, isMobile:true, viewport:{width:390, height:844}});

async function open(page) {
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(() => gameUI.session.runtimeServices.gameRuntime.stop());
    return page.locator('.current-node');
}

async function swipe(page, target, dx, dy) {
    const box = await target.boundingBox();
    const session = await page.context().newCDPSession(page);
    const point = fraction => ({
        x: box.x + box.width / 2 + dx * fraction,
        y: box.y + box.height / 2 + dy * fraction,
    });
    try {
        await session.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[point(0)]});
        for (const fraction of [0.25, 0.5, 0.75, 1]) {
            await session.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[point(fraction)]});
        }
        await session.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
    } finally { await session.detach(); }
}

test('mobile swipes follow live map order without firing actions or opening the map', async ({page}) => {
    const icon = await open(page);
    const summary = page.locator('.resource-summary');
    await expect(icon).toHaveText('F');
    await swipe(page, summary, -100, 5);
    await expect(icon).toHaveText('F');
    await swipe(page, summary, 110, 4);
    await expect(icon).toHaveText('W');
    await expect(page.locator('#resource-title')).toHaveText('Water');
    await icon.tap();
    const map = page.getByRole('dialog',{name:'Resource tree'});
    await map.getByRole('button',{name:/^Water,/}).tap();
    await expect(map).toHaveCount(0);
    await swipe(page, icon, 0, 70);
    await expect(icon).toHaveText('S');
    await swipe(page, summary, 100, 0);
    await expect(icon).toHaveText('C');
    await swipe(page, icon, 0, -22);
    await expect(icon).toHaveText('S');
    await swipe(page, summary, -100, 0);
    await expect(icon).toHaveText('W');
    await swipe(page, summary, -100, 0);
    await page.evaluate(() => { gameUI.session.saveState.player.organization.points = new Decimal(3); });
    await expect(page.locator('section.tree-section')).toBeHidden();
    await swipe(page, page.getByRole('button',{name:'Send Gather',exact:true}), -110, 0);
    await expect(icon).toHaveText('E');
    expect(await page.evaluate(() => gameUI.session.saveState.player.civ.actions.gather.remaining)).toBe(0);
    await expect(page.locator('dialog.tree-section')).toHaveCount(0);
});

test('swipes follow visual neighbors across uneven rows and skip hidden nodes', async ({page}) => {
    const icon = await open(page);
    await icon.tap();
    const map = page.locator('dialog.tree-section');
    const positions = await map.locator('.resource-node').evaluateAll(buttons => buttons.map(button => {
        const {x, y} = button.getBoundingClientRect();
        return {symbol:button.textContent, x, y};
    }));
    const shelter = positions.find(node => node.symbol === 'S');
    const craft = positions.find(node => node.symbol === 'C');
    const organization = positions.find(node => node.symbol === 'O');
    expect(craft.y).toBeGreaterThan(shelter.y);
    expect(organization.x).toBeGreaterThan(craft.x);
    await map.getByRole('button',{name:/^Shelter,/}).tap();
    for (const [direction, target] of [[1,craft], [1,organization], [-1,craft], [-1,shelter]]) {
        await swipe(page, page.locator('.resource-summary'), 100 * direction, 0);
        await expect(icon).toHaveText(target.symbol);
    }
});

test('phone map shows the current node, restores focus on dismissal and jumps to a selection', async ({page}) => {
    await page.setViewportSize({width:320,height:640});
    const icon = await open(page);
    await expect(icon).toHaveAccessibleName(/Open node map.*Food/);
    await expect(page.getByRole('heading',{name:'Resource tree'})).toHaveCount(0);
    await icon.tap();
    const map = page.getByRole('dialog',{name:'Resource tree'});
    await expect(map).toBeVisible();
    await expect(map.getByRole('button',{name:/^Food,/})).toBeFocused();
    await expect(map.getByRole('button',{name:/^Energy,/})).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(map).toHaveCount(0);
    await expect(icon).toBeFocused();
    await icon.tap();
    await map.getByRole('button',{name:/^Water,/}).tap();
    await expect(icon).toHaveText('W');
    await expect(map).toHaveCount(0);
    await expect(page.locator('#resource-panel')).toBeFocused();
    await expect(page.locator('#resource-title')).toBeInViewport();
    await icon.tap();
    await map.getByRole('button',{name:'Close node map'}).tap();
    await expect(icon).toHaveText('W');
    await page.evaluate(() => { gameUI.session.saveState.player.organization.points = new Decimal(20); });
    await icon.tap();
    await expect(map.getByRole('button',{name:/^Energy,/})).toBeVisible();
    expect(await map.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await map.getByRole('button',{name:/^Organization,/}).tap();
    await expect(icon).toHaveText('O');
    await expect(page.locator('.tree-section')).toBeHidden();
    await page.setViewportSize({width:601,height:740});
    expect((await page.locator('.masthead').boundingBox()).height).toBeLessThanOrEqual(44);
    await page.setViewportSize({width:1280,height:800});
    await expect(icon).toBeHidden();
    await expect(page.locator('section.tree-section')).toBeVisible();
});

test('vertical scrolling and range gestures leave the selected node unchanged', async ({page}) => {
    const icon = await open(page);
    await page.evaluate(() => {
        const p = gameUI.session.saveState.player;
        p.organization.points = new Decimal(10);
        p.points = new Decimal(12);
    });
    await swipe(page, page.locator('#repeat-gather'), 85, 0);
    await expect(icon).toHaveText('F');
    await swipe(page, page.locator('.resource-summary'), 4, -120);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    await expect(icon).toHaveText('F');
});
