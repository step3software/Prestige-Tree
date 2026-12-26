const {test,expect}=require('@playwright/test');
const {installPausedClock}=require('../support/paused-clock.cjs');
for(const width of [1280,320])test(`earned run effects remain visible and Seasons scale with Festival strength at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});await installPausedClock(page);await page.goto('/');await expect(page.getByTestId('population')).toBeVisible();
 await page.evaluate(()=>{
  const s=gameUI.session,p=s.saveState.player;s.runtimeServices.gameRuntime.stop();
  p.civ.festival.runs=1;p.civ.festival.bonus=2;Object.assign(p.civ.festival.levels,{spring:1,summer:1,autumn:1,winter:1});
  p.civ.trade.runs=1;p.civ.trade.active.food=1;
 });
 await page.getByRole('button',{name:/^Time,/}).click();
 await expect(page.getByTestId('tier-three-locked')).toHaveCount(0);await expect(page.getByRole('button',{name:'Hold festival · all Time',exact:true})).toHaveCount(0);
 const effects=page.getByTestId('festival-bonus');await expect(effects).not.toContainText('→');await expect(effects).toContainText('Growth 3×');await expect(effects).toContainText('Water upkeep 0.909×');await expect(effects).toContainText('Food storage 1.1×');await expect(effects).toContainText('Food upkeep 0.909×');
 await page.getByRole('button',{name:/^Money,/}).click();await expect(page.getByTestId('active-supplies')).toBeVisible();await expect(page.getByTestId('tier-three-locked')).toHaveCount(0);await expect(page.getByRole('button',{name:/^Send caravan/})).toHaveCount(0);
 await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.organization.points=new Decimal(10);p.freeTime.points=new Decimal(400);});
 await expect(page.getByRole('button',{name:/^Send caravan/})).toBeVisible();await page.getByRole('button',{name:/^Time,/}).click();
 await expect(effects).toContainText('Spend all 400 Time');
 await expect(effects.locator('p')).toHaveText([
  'Growth 3× → 5×', 'Water upkeep 0.909× → 0.833×', 'Food storage 1.1× → 1.2×', 'Food upkeep 0.909× → 0.833×',
 ]);
 await effects.screenshot({path:'test-results/festival-preview-'+width+'.png'});
 page.once('dialog',dialog=>dialog.accept());await page.getByRole('button',{name:'Hold festival · all Time',exact:true}).click();
 await expect(effects).toContainText('Growth 5×');await expect(effects).toContainText('Food storage 1.2×');await expect(page.getByTestId('tier-three-locked')).toHaveCount(0);
 await page.evaluate(()=>gameUI.commands.save());await page.reload();await expect(effects).toContainText('Growth 5×');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('Year shows active and next Festival Time income on mobile',async({page})=>{
    await page.setViewportSize({width:320,height:900});
    await installPausedClock(page);
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player;
        s.runtimeServices.gameRuntime.stop();
        p.organization.points=new Decimal(10);
        p.freeTime.points=new Decimal(400);
        p.civ.festival.runs=1;
        p.civ.festival.bonus=2.1;
        Object.assign(p.civ.festival.levels,{spring:1,summer:1,autumn:1,winter:1,year:1});
    });
    await page.getByRole('button',{name:/^Time,/}).click();
    await expect(page.getByTestId('festival-bonus')).toContainText('Time production 1.11×');
    await expect(page.getByText('Time production 1.11× → 1.22×')).toBeVisible();
    await expect(page.getByText(/Year · 1.11× Time production/)).toHaveCount(0);
    await page.evaluate(()=>{gameUI.session.saveState.player.civ.school.science.earned.solar=true;});
    await expect(page.getByText(/Year · 1.11× Time production/)).toBeVisible();
    await page.evaluate(()=>{gameUI.session.saveState.player.civ.festival.levels.month=2;});
    await expect(page.getByText(/Month · 1.22× Time production/)).toBeVisible();
    await expect(page.getByTestId('festival-bonus')).toContainText('Time production 1.354×');
    await expect(page.getByText('Time production 1.354× → 1.915×')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
