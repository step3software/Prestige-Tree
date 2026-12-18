const {test,expect} = require('@playwright/test');
const node = (page,name) => page.getByRole('button',{name:new RegExp('^'+name+',')});

for (const width of [1280,390]) {
    test('housing growth unlock, purchase, build, reload and recovery at '+width+'px', async ({page}) => {
        await page.setViewportSize({width,height:800});
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto('/');
        await expect(page.getByTestId('population')).toBeVisible();
        await page.evaluate(() => gameUI.session.runtimeServices.gameRuntime.stop());
        await node(page,'Shelter').click();
        const upgrade = page.getByRole('button',{name:/^Wattle and daub/});
        await expect(upgrade).toHaveCount(0);
        await page.evaluate(() => {
            const p = gameUI.session.saveState.player;
            p.organization.points=p.organization.best = new Decimal(1);
            p.food.points = new Decimal(100); p.water.points = new Decimal(50);
        });
        await expect(upgrade).toBeDisabled();
        await expect(upgrade).toContainText('1 Craft');
        await expect(upgrade).toContainText('Base hut work −20%');
        await page.evaluate(() => {gameUI.session.saveState.player.craft.points = new Decimal(1);});
        const bounds = () => page.locator('.population-banner').evaluate(el => {
            const r = el.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height};
        });
        await upgrade.focus();
        await expect(upgrade).toBeFocused();
        const before = await bounds();
        await page.keyboard.press('Enter');
        await expect(upgrade).toContainText('Owned'); await expect(upgrade).toBeDisabled();
        expect(await bounds()).toEqual(before);
        expect(await page.evaluate(() => gameUI.session.saveState.player.craft.points.toNumber())).toBe(0);
        const build = page.getByTestId('buyable-shelter-home');
        await build.click();
        await page.evaluate(() => gameUI.session.advance(20));
        expect(await page.evaluate(() => gameUI.session.saveState.player.shelter.points.toNumber())).toBe(6);
        await build.click();await page.evaluate(() => gameUI.session.advance(20));
        expect(await page.evaluate(() => gameUI.session.saveState.player.shelter.points.toNumber())).toBe(10);
        await page.evaluate(() => {
            const p = gameUI.session.saveState.player;
            p.organization.points = new Decimal(3); p.craft.points = new Decimal(3); p.civ.fire = 6;
            gameUI.session.modRules.civilization.buyUpgrade('chimneys');
            gameUI.session.modRules.civilization.buyUpgrade('dancingFirelight');
        });
        const growth = page.locator('.growth-help');
        await growth.focus();
        await expect(growth.getByRole('tooltip')).toContainText('Chimneys: 1.28× growth');
        await page.keyboard.press('Escape');
        await page.evaluate(() => {gameUI.commands.save();});
        await page.reload();
        await page.evaluate(() => gameUI.session.runtimeServices.gameRuntime.stop());
        await expect(upgrade).toContainText('Owned');
        await page.evaluate(() => {gameUI.session.saveState.player.food.points = new Decimal(0);});
        await expect(page.getByTestId('shortage-warning')).toContainText('Food empty');
        await growth.focus(); await expect(growth.getByRole('tooltip')).toContainText('Food reserves limits growth');
        await page.keyboard.press('Escape');
        await page.evaluate(() => {gameUI.session.saveState.player.food.points = new Decimal(50);});
        await expect(page.getByTestId('shortage-warning')).toHaveCount(0);
        await expect(page.locator('.growth-blocker')).toHaveCount(0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        expect(await upgrade.evaluate(el => el.scrollHeight <= el.clientHeight)).toBe(true);
        expect((await upgrade.boundingBox()).height).toBe(200);
        if (width >= 1024) {
            expect((await bounds()).height).toBeLessThanOrEqual(40);
            expect((await build.boundingBox()).y + (await build.boundingBox()).height).toBeLessThanOrEqual(800);
        }
        await page.screenshot({path:'test-results/wattle-daub-'+width+'.png',fullPage:true});
        expect(errors).toEqual([]);
    });
}
