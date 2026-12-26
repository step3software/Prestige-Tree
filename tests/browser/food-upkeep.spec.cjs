const {test, expect} = require('@playwright/test');
const {installPausedClock} = require('../support/paused-clock.cjs');
const resource = (page, name) => page.getByRole('button', {name: new RegExp('^' + name + ',')});

async function open(page) {
    await installPausedClock(page);
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto('/'); await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(() => {
        const s = gameUI.session, p = s.saveState.player;
        s.runtimeServices.gameRuntime.stop(); p.points = new Decimal(8);
        p.organization.best = new Decimal(4); p.organization.points = new Decimal(4);
        p.organization.total = new Decimal(4); p.civ.fire = 10;
        p.food.points = new Decimal(40); p.water.points = new Decimal(40);
    });
    return errors;
}

test('keyboard cooks improve Grain efficiency and reduce visible Food upkeep while base expedition yield and Water upkeep stay unchanged', async ({page}) => {
    const errors = await open(page);
    await page.evaluate(()=>{gameUI.session.saveState.player.civ.ingredients={produce:0,meat:0,grain:1};});
    await resource(page, 'Energy').click();
    await page.locator('#cooks input[value="3"]').press('Space');
    await expect(page.getByTestId('cooking-status')).toContainText('Cooking +47% quality');
    await page.getByTestId('resource-tracker').focus();await expect(page.getByTestId('resource-tracker').getByRole('tooltip')).toContainText('Burnout');await page.keyboard.press('Escape');
    await resource(page, 'Food').click();
    const tracker = page.getByTestId('resource-tracker'), foodRate = tracker.getByRole('tooltip');
    await tracker.focus();
    await expect(foodRate).toContainText('Population upkeep −4.6/min');await page.keyboard.press('Escape');
    await expect(page.locator('.action-stats').first()).toContainText('6 Food');
    await page.getByRole('button', {name: 'Send Gather', exact: true}).click();
    await page.evaluate(() => gameUI.session.advance(10));
    expect(await page.evaluate(() => gameUI.session.saveState.player.food.total.toNumber())).toBe(16);
    await resource(page, 'Water').click(); await tracker.focus();await expect(foodRate).toContainText('Population upkeep −6.5/min');await page.keyboard.press('Escape');
    await page.getByRole('button', {name: 'Save', exact: true}).click();
    await page.reload(); await page.evaluate(() => gameUI.session.runtimeServices.gameRuntime.stop());
    await resource(page, 'Energy').click();
    await expect(page.locator('#cooks').getByRole('checkbox', {checked: true})).toHaveCount(3);
    for (const width of [1280, 390, 320]) {
        await page.setViewportSize({width, height: 900});
        await expect(page.getByTestId('cooking-status')).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        await page.screenshot({path: `test-results/food-upkeep-${width}.png`, fullPage: true});
    }
    expect(errors).toEqual([]);
});

test('fuel depletion reduces quality and leaves berry-only consumption unchanged', async ({page}) => {
    const errors = await open(page);
    await resource(page, 'Energy').click();
    await page.locator('#cooks input[value="5"]').press('Space');
    await page.evaluate(() => { gameUI.session.saveState.player.civ.fire = 0.002; });
    await expect(page.getByTestId('cooking-status')).toContainText('Fuel limited');
    await page.evaluate(() => gameUI.session.advance(1));
    await expect(page.getByTestId('cooking-status')).toContainText('Cooking +0% quality');
    expect(await page.evaluate(() => gameUI.session.saveState.player.civ.fire)).toBe(0);
    await page.locator('#fire-tenders input[value="1"]').press('Space');
    await page.locator('#cooks input[value="5"]').press('Space');
    await page.locator('#cooks input[value="1"]').press('Space');
    await page.locator('#cooks input[value="1"]').press('Space');
    await page.evaluate(() => gameUI.session.advance(1));
    expect(await page.evaluate(() => gameUI.session.saveState.player.civ.fire)).toBeGreaterThan(0);
    expect(errors).toEqual([]);
});

test('three Water purchases add storage each time and only the first of each family improves collection', async ({page}) => {
    const errors = await open(page);
    await page.evaluate(() => {
        const p = gameUI.session.saveState.player;
        p.civ.improvements.crafting = true; p.civ.improvements.clay = true; p.craft.points = new Decimal(100);
    });
    await resource(page, 'Water').click();
    for (const [name, key, reward] of [['Tightly woven baskets', 'water-storage', 34], ['Earthenware water jars', 'jars', 74]]) {
        const button = page.getByTestId('water-buyables').getByRole('button', {name: new RegExp('^' + name)});
        for (let level = 1; level <= 3; level++) {
            await button.click(); await page.evaluate(() => gameUI.session.advance(40));
            if (level < 3) await expect(button).toContainText(`${name}: ${level}/3`);
            const status = await page.evaluate(() => {
                const s = gameUI.session, r = s.modRules.civilization;
                return {reward: r.actionDefinition('water').reward, storage: r.supply().storage.water, levels: {...s.saveState.player.civ.equipment}};
            });
            expect(status.reward).toBe(reward);
            expect(status.storage).toBe(50 + 20 * status.levels['water-storage'] + 40 * status.levels.jars);
        }
        if (key === 'jars') { await expect(button).toBeDisabled(); await expect(button).toContainText('Maxed'); }
        expect(await page.evaluate(key => gameUI.session.modRules.civilization.startProject(key), key)).toBe(false);
    }
    await expect(page.locator('.storage-line')).toContainText('/ 230');
    expect(errors).toEqual([]);
});

test('milestone ordering and the Dry stone preview show the revised gates and one hut per two current Organization', async ({page}) => {
    const errors = await open(page);
    await resource(page, 'Organization').click();
    for (const row of ['4 Organization · Overseers', '5 Organization · Gravity-fed spring', '6 Organization · Farming', '7 Organization · Abundance', '8 Organization · Communal labor', '9 Organization · Village leadership', '10 Organization · Money and Time', '15 Organization · Irrigation']) {
        await expect(page.locator('.organization-milestones')).toContainText(row);
    }
    await page.evaluate(() => {
        const p = gameUI.session.saveState.player;
        p.organization.best = new Decimal(3); p.organization.points = new Decimal(3); p.organization.total = new Decimal(3);
        p.craft.points = new Decimal(3); p.points = new Decimal(12); p.shelter.homes = 5; p.shelter.points = new Decimal(20);
    });
    await resource(page, 'Shelter').click();
    const timber = page.getByRole('button', {name: /^Dry stone walls/});
    await expect(timber).toContainText('per 2 Organization'); await timber.click();
    await resource(page, 'Craft').click(); await expect(page.locator('.prestige-box details')).toContainText('1 built huts');
    await page.getByRole('button', {name: 'Develop Craft', exact: true}).click();
    await page.getByRole('button',{name:'Confirm development',exact:true}).click();
    expect(await page.evaluate(() => gameUI.session.saveState.player.shelter.homes)).toBe(1);
    expect(errors).toEqual([]);
});
