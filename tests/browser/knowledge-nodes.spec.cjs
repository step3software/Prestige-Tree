const {test,expect}=require('@playwright/test');
const {installPausedClock}=require('../support/paused-clock.cjs');
test('school nodes show matching Knowledge rather than Study before and after conversion and reload',async({page})=>{
    await installPausedClock(page);await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player;s.runtimeServices.gameRuntime.stop();
        p.organization.points=new Decimal(20);p.money.points=new Decimal(30000);
        for(const [index,id] of ['math','writing','science'].entries()) {
            s.modRules.civilization.foundSchool(id);
            p.civ.school[id].study=5+index;p.civ.school[id].knowledge=2+index;
        }
    });
    const amount=name=>page.locator('.node-cell').filter({has:page.getByRole('button',{name,exact:true})}).locator('.node-value');
    for(const [index,name] of ['Math','Writing','Science'].entries())await expect(amount(name)).toHaveText(String(2+index));
    await page.getByRole('button',{name:'Writing',exact:true}).click();
    await expect(page.getByText('6 Written Study',{exact:true})).toBeVisible();
    await expect(page.getByText('3 Written Knowledge',{exact:true})).toBeVisible();
    page.once('dialog',dialog=>dialog.accept());
    await page.getByRole('button',{name:'Tier 4 prestige Convert Study',exact:true}).click();
    for(const [index,name] of ['Math','Writing','Science'].entries())await expect(amount(name)).toHaveText(String(7+2*index));
    await expect(page.getByText('0 Written Study',{exact:true})).toBeVisible();
    await page.evaluate(()=>gameUI.commands.save());await page.reload();
    for(const [index,name] of ['Math','Writing','Science'].entries())await expect(amount(name)).toHaveText(String(7+2*index));
});
