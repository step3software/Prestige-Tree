const {test,expect}=require('@playwright/test');
const {installPausedClock}=require('../support/paused-clock.cjs');
test('school nodes show matching Knowledge rather than Study before and after conversion and reload',async({page})=>{
    await installPausedClock(page);await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player;s.runtimeServices.gameRuntime.stop();
        p.organization.points=new Decimal(20);p.money.points=new Decimal(30000);
        s.modRules.civilization.foundSchool('school');
        p.civ.school.study=6;
        for(const [index,id] of ['math','writing','science'].entries()) {
            p.civ.school[id].knowledge=2+index;
        }
    });
    const amount=name=>page.locator('.node-cell').filter({has:page.getByRole('button',{name,exact:true})}).locator('.node-value');
    for(const [index,name] of ['Math','Writing','Science'].entries())await expect(amount(name)).toHaveText(String(2+index));
    await expect(amount('School')).toHaveText('6');
    await page.getByRole('button',{name:'Writing',exact:true}).click();
    await expect(page.getByText('6 Study',{exact:true})).toBeVisible();
    await expect(page.getByText('3 Written Knowledge',{exact:true})).toBeVisible();
    page.once('dialog',dialog=>dialog.accept());
    await page.getByRole('button',{name:'Tier 4 prestige +6 Written Knowledge',exact:true}).click();
    const checkRebuilding=async()=>{
        await expect(amount('School')).toHaveText('0');
        await expect(amount('Writing')).toHaveText('9');
        for(const name of ['Math','Science'])await expect(page.getByRole('button',{name,exact:true})).toHaveCount(0);
    };
    await checkRebuilding();
    await expect(page.getByText('0 Study',{exact:true})).toBeVisible();
    await page.evaluate(()=>gameUI.commands.save());await page.reload();
    await checkRebuilding();
    await page.evaluate(()=>{gameUI.session.saveState.player.organization.points=new Decimal(19);});
    await checkRebuilding();
    await page.evaluate(()=>{gameUI.session.saveState.player.organization.points=new Decimal(20);});
    for(const [index,name] of ['Math','Writing','Science'].entries())await expect(amount(name)).toHaveText(String([2,9,4][index]));
});
