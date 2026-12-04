const {test, expect}=require('@playwright/test');
test.use({hasTouch:true});
async function open(page, branch){
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto('/');await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player;s.runtimeServices.gameRuntime.stop();
        p.organization.points=p.organization.best=p.organization.total=new Decimal(10);
        p.points=new Decimal(8);p.food.points=new Decimal(100);p.water.points=new Decimal(50);
    });
    await page.getByRole('button',{name:/^Organization,/}).tap();
    await page.getByRole('button',{name:`Choose ${branch}`,exact:true}).tap();
    await expect(page.locator('#resource-panel')).toBeFocused();return errors;
}
for(const width of [1280,390,320]){
    test(`Trade purchase, cancel, full prestige and reload at ${width}px`,async({page})=>{
        await page.setViewportSize({width,height:width===1280?800:844});const errors=await open(page,'Trade');
        const send=page.getByRole('button',{name:/^Send caravan/});
        await page.evaluate(()=>{gameUI.session.saveState.player.civ.trade.merchants=5;});
        const box=await send.boundingBox();expect(box.y).toBeGreaterThanOrEqual(0);expect(box.y+box.height).toBeLessThan(width===1280?800:844);
        const suppliesHeading=page.getByRole('heading',{name:'Next-run supplies',exact:true});
        const headingBefore=await suppliesHeading.boundingBox();
        await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.points=new Decimal(1);});
        await expect(page.getByText('Needs free workers. Choose fewer Merchants.',{exact:true})).toBeVisible();
        expect(await suppliesHeading.boundingBox()).toEqual(headingBefore);
        expect(await send.boundingBox()).toEqual(box);
        await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.points=new Decimal(8);});
        expect(await suppliesHeading.boundingBox()).toEqual(headingBefore);
        expect(await send.boundingBox()).toEqual(box);
        await page.evaluate(()=>{gameUI.session.saveState.player.civ.trade.merchants=1;});
        await send.focus();await page.keyboard.press('Enter');
        await expect(page.getByText('1 Merchants traveling',{exact:true})).toBeVisible();
        await page.evaluate(()=>gameUI.session.modRules.civilization.advance(30));
        await expect(page.getByRole('button',{name:'Buy Worker speed · 5 Money',exact:true})).toBeEnabled();
        await page.getByRole('button',{name:'Buy Worker speed · 5 Money',exact:true}).tap();
        await expect(page.locator('.supply-row').filter({hasText:'Worker speed'})).toContainText('Active 0 · Pending 1');
        const fund=page.getByRole('button',{name:'Fund expedition',exact:true});
        const before=await page.evaluate(()=>JSON.stringify(gameUI.session.saveState.player));
        page.once('dialog',dialog=>dialog.dismiss());await fund.tap();
        expect(await page.evaluate(()=>JSON.stringify(gameUI.session.saveState.player))).toBe(before);
        page.once('dialog',dialog=>{expect(dialog.message()).toContain('upgrades, materials, milestones, equipment, huts');return dialog.accept();});
        await fund.tap();
        expect(await page.evaluate(()=>({money:gameUI.session.saveState.player.money.points.toNumber(),craft:gameUI.session.saveState.player.craft.points.toNumber(),org:gameUI.session.saveState.player.organization.best.toNumber(),pending:gameUI.session.saveState.player.civ.trade.pending.speed,active:gameUI.session.saveState.player.civ.trade.active.speed}))).toEqual({money:0,craft:0,org:0,pending:0,active:1});
        await page.evaluate(()=>gameUI.commands.save());await page.reload();
        await expect(page.getByRole('heading',{name:'Trade',exact:true})).toBeVisible();
        await expect(page.locator('.supply-row').filter({hasText:'Worker speed'})).toContainText('Active 1 · Pending 0');
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
        await page.screenshot({path:`test-results/trade-run-${width}.png`,fullPage:true});expect(errors).toEqual([]);
    });
    test(`Time spends entire balance, starts fresh leveled challenge and keeps feedback fixed at ${width}px`,async({page})=>{
        await page.setViewportSize({width,height:width===1280?800:844});const errors=await open(page,'Time');
        const hold=page.getByRole('button',{name:'Hold festival · all Time',exact:true});
        const box=await hold.boundingBox();expect(box.y+box.height).toBeLessThan(width===1280?800:844);
        expect(await hold.isDisabled()).toBe(true);
        const before=await hold.boundingBox();
        await page.evaluate(()=>{gameUI.session.saveState.player.freeTime.points=new Decimal(400);});
        await expect(page.getByText('Spend all 400 Time → 3× growth',{exact:true})).toBeVisible();
        expect(await hold.boundingBox()).toEqual(before);
        page.once('dialog',dialog=>dialog.accept());await hold.focus();await page.keyboard.press('Enter');
        expect(await page.evaluate(()=>gameUI.session.saveState.player.freeTime.points.toNumber())).toBe(0);
        expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.festival.bonus)).toBe(3);
        page.once('dialog',dialog=>dialog.accept());await page.getByRole('button',{name:'Start Spring level 1',exact:true}).tap();
        await expect(page.getByTestId('challenge-progress')).toContainText('Spring level 1 · 0 / 900s');
        await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.freeTime.points=new Decimal(30);p.civ.festival.earned=30;p.civ.festival.elapsed=900;});
        page.once('dialog',dialog=>dialog.accept());await hold.tap();
        await expect(page.getByRole('button',{name:'Start Spring level 2',exact:true})).toBeEnabled();
        page.once('dialog',dialog=>dialog.accept());await page.getByRole('button',{name:'Start Spring level 2',exact:true}).tap();
        await expect(page.getByTestId('challenge-progress')).toContainText('0 / 45 new Time');
        page.once('dialog',dialog=>dialog.accept());await page.getByRole('button',{name:'Retry Spring level 2',exact:true}).tap();
        await expect(page.getByTestId('challenge-progress')).toContainText('0 / 900s');
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
        await page.screenshot({path:`test-results/time-run-${width}.png`,fullPage:true});expect(errors).toEqual([]);
    });
}
