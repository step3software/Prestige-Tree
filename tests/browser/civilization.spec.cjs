const {openNodeMap, selectNode} = require('../support/node-map.cjs');
const {test,expect}=require('@playwright/test');
const {installPausedClock}=require('../support/paused-clock.cjs');
async function open(page,established=true){
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
    await page.goto('/');await expect(page.getByRole('heading',{name:'Population',exact:false})).toBeVisible();
    await page.evaluate(established=>{gameUI.session.runtimeServices.gameRuntime.stop();if(established){Object.assign(gameUI.session.saveState.player.civ.features,{huts:true,hunting:true,buyables:false});gameUI.session.saveState.player.civ.improvements.crafting=true;gameUI.session.saveState.player.organization.points=new Decimal(7);}},established);
    return errors;
}
const node=(page,name)=>page.getByRole('button',{name:new RegExp('^'+name+',')});

test('Dry stone walls previews exact retained huts and cancel, confirm and reload agree',async({page})=>{
 const errors=await open(page,false);
 await page.evaluate(()=>{
  const p=gameUI.session.saveState.player;
  p.points=new Decimal(52);p.organization.points=new Decimal(11);p.organization.best=new Decimal(100);p.organization.total=new Decimal(100);
  p.shelter.homes=9;p.civ.equipment.roofs=3;p.civ.equipment.bricks=3;p.shelter.points=new Decimal(47);p.civ.improvements.crafting=true;p.civ.improvements.clay=true;p.craft.points=new Decimal(2);
 });
 await selectNode(page, 'Shelter');
 const timber=page.getByRole('button',{name:/^Dry stone walls/});
 await expect(timber).toContainText('Keep 1 hut per 2 Organization');
 await expect(timber).toContainText('2 Craft');
 await timber.focus();await page.keyboard.press('Enter');
 await expect(timber).toBeDisabled();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.craft.points.toNumber())).toBe(0);
 await selectNode(page, 'Organization');
 await expect(page.getByText('11 Organization held',{exact:true})).toBeVisible();
 await expect(page.getByText(/Coordination/)).toHaveCount(0);
 await expect(page.locator('.prestige-box details')).toContainText('6 built huts (27 housing)');
 await expect(page.locator('.prestige-box details')).toContainText('housing capacity becomes 29');
 await page.getByRole('button',{name:'Develop Organization',exact:true}).click();
 await expect(page.getByRole('dialog')).toContainText('6 built huts (27 housing)');
 await page.getByRole('button',{name:'Cancel',exact:true}).click();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.homes)).toBe(9);
 await page.getByRole('button',{name:'Develop Organization',exact:true}).click();
 await page.getByRole('button',{name:'Confirm development',exact:true}).click();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.homes)).toBe(6);
 expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.points.toNumber())).toBe(29);
 await page.evaluate(()=>gameUI.commands.save());await page.reload();
 await expect(page.getByRole('heading',{name:'Population',exact:false})).toBeVisible();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.homes)).toBe(6);
 expect(errors).toEqual([]);
});

test('buyables require Organization while upgrades spend it and current milestones update through reload',async({page})=>{
 const errors=await open(page,false);
 await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.organization.total=new Decimal(50);p.organization.best=new Decimal(7);p.organization.points=new Decimal(7);p.points=new Decimal(20);p.shelter.homes=3;p.shelter.points=new Decimal(14);p.food.points=new Decimal(50);p.water.points=new Decimal(50);p.craft.points=new Decimal(3);});
 await selectNode(page, 'Food');
 const explore=page.getByRole('button',{name:/^Explore farther afield/});
 const farming=page.getByRole('button',{name:/^Cultivated fields/});
 await expect(explore).toContainText('Requires 2 Organization');
 await expect(explore).not.toContainText('(not spent)');
 await expect(farming).toContainText('2 Organization');await expect(farming).not.toContainText('Requires');
 for(const width of [1280,320]){
  await page.setViewportSize({width,height:900});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/organization-prices-'+width+'.png',fullPage:true});
 }
 await explore.click();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.organization.points.toNumber())).toBe(7);
 await farming.click();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.organization.points.toNumber())).toBe(5);
 await selectNode(page, 'Organization');
 await expect(page.getByText(/20 Population; gain exactly 1 Organization/)).toBeVisible();
 await expect(page.getByText('7 Organization · Abundance · Locked',{exact:true})).toBeVisible();
 await expect(page.getByText(/5 Organization held/)).toBeVisible();
 await expect(page.getByRole('button',{name:/^Work rosters/})).toHaveCount(0);
 expect(await page.evaluate(()=>gameUI.session.modRules.civilization.summary().rostersAvailable)).toBe(true);
 await page.getByRole('button',{name:'Save',exact:true}).click();await page.reload();await page.evaluate(()=>gameUI.session.runtimeServices.gameRuntime.stop());
 await expect(page.getByText(/20 Population; gain exactly 1 Organization/)).toBeVisible();
 await expect(page.getByText(/5 Organization held/)).toBeVisible();
 await expect(page.getByText('7 Organization · Abundance · Locked',{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.organization.total.toNumber())).toBe(50);
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.project)).toBe('gather-tools');
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.improvements.farming)).toBe(true);
 expect(errors).toEqual([]);
});

test('Automatic milestone benefits enable separate 25/10 overseer caps through reload',async({page})=>{
 const errors=await open(page,false);
 await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.organization.total=new Decimal(4);p.organization.points=new Decimal(4);p.points=new Decimal(30);p.shelter.homes=6;p.shelter.points=new Decimal(26);p.civ.improvements.crafting=true;p.craft.points=new Decimal(10);p.food.points=new Decimal(50);p.water.points=new Decimal(50);});
 await expect(page.getByRole('button',{name:/^Extended expeditions/})).toHaveCount(0);
 await selectNode(page, 'Organization');await expect(page.getByRole('button',{name:/^Work rosters/})).toHaveCount(0);
 await selectNode(page, 'Shelter');await expect(page.getByRole('button',{name:/^Prepared materials/})).toHaveCount(0);
 expect(await page.evaluate(()=>gameUI.session.saveState.player.organization.points.toNumber())).toBe(4);
 const foreman=page.locator('#overseer-workers-shelter');
 await expect(foreman.getByRole('checkbox')).toHaveCount(5);
 await foreman.locator('input[value="2"]').focus();await page.keyboard.press('Space');
 await expect(foreman.getByRole('checkbox',{checked:true})).toHaveCount(2);
 await page.locator('#repeat-huts input[type="range"]').focus();await page.keyboard.press('End');
 await expect(page.locator('#repeat-huts input[type="range"]')).toHaveAttribute('max','10');
 await selectNode(page, 'Food');
 const planner=page.locator('#overseer-workers-food');
 await planner.locator('input[value="5"]').click();await expect(planner.getByRole('checkbox',{checked:true})).toHaveCount(5);
 await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.food.routes.gather=3;gameUI.session.modRules.civilization.setRouteLevel('gather',2);});
 const slider=page.locator('#repeat-gather').getByRole('slider');await slider.focus();await page.keyboard.press('End');
 await expect(slider).toHaveValue('25');await expect(slider).toHaveAttribute('max','25');
 await page.evaluate(()=>{gameUI.session.saveState.player.food.points=new Decimal(10);gameUI.session.advance(1);gameUI.commands.save();});
 await expect(slider).toHaveValue('24');
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.actions.gather.duration)).toBeCloseTo(14.4,8);
 expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().overseerWorkers)).toBe(5);
 expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().foremanWorkers)).toBe(2);
 expect(await page.evaluate(()=>gameUI.session.modRules.civilization.summary().project.work)).toBeCloseTo(16*1.35**6*.75,8);
 await page.reload();await page.evaluate(()=>gameUI.session.runtimeServices.gameRuntime.stop());
 await expect(planner.getByRole('checkbox',{checked:true})).toHaveCount(5);
 await expect(page.locator('#route-level-gather').getByRole('checkbox',{checked:true})).toHaveCount(2);
 await expect(slider).toHaveAttribute('max','25');
 await planner.locator('input[value="4"]').click();
 await expect(planner.getByRole('checkbox',{checked:true})).toHaveCount(4);
 await expect(slider).toHaveValue('20');
 await planner.locator('input[value="5"]').click();
 await expect(slider).toHaveAttribute('max','25');
 await expect(slider).toHaveValue('20');
 await slider.focus();await page.keyboard.press('Home');
 await planner.locator('input[value="1"]').click();await expect(planner.getByRole('checkbox',{checked:true})).toHaveCount(1);
 await expect(page.locator('#repeat-gather').getByRole('slider')).toHaveCount(0);
 await expect(page.locator('#repeat-gather').getByRole('checkbox')).toHaveCount(5);
 // Active queues cannot increase staffing beyond the shared free labor budget.
 await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.civ.actions.gather.repeat=1;p.points=new Decimal(6);});
 await expect(planner.getByRole('checkbox')).toHaveCount(5);
 await planner.locator('input[value="2"]').click();await expect(planner.getByRole('checkbox',{checked:true})).toHaveCount(2);
 expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().availableWorkers)).toBe(0);
 await planner.locator('input[value="3"]').click();await expect(planner.getByRole('checkbox',{checked:true})).toHaveCount(2);
 await selectNode(page, 'Shelter');await expect(foreman.getByRole('checkbox',{checked:true})).toHaveCount(2);
 await expect(foreman.getByRole('checkbox')).toHaveCount(5);
 await foreman.locator('input[value="1"]').click();
 await expect(foreman.getByRole('checkbox',{checked:true})).toHaveCount(1);
 await expect(page.locator('#repeat-huts input:checked')).toHaveCount(5);
 expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().availableWorkers)).toBe(1);
 for(const panel of ['Food','Shelter']){
  await selectNode(page, panel);
  for(const width of [1280,320]){
   await page.setViewportSize({width,height:900});
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   await expect(panel==='Food'?planner:foreman).toBeVisible();
   await page.screenshot({path:`test-results/staffing-${panel}-${width}.png`,fullPage:true});
  }
 }
 expect(errors).toEqual([]);
});

test('abundance shows independent supply and Shelter bonuses and still pauses for shortages',async({page})=>{
    const errors=await open(page,false);
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player;
        p.points=new Decimal(5);p.shelter.homes=11;p.shelter.points=new Decimal(46);
        p.food.points=new Decimal(100);p.water.points=new Decimal(50);
        s.derivedState.updateTemp();
    });
    const growth=page.locator('.growth-help');
    const growthHelp=growth.getByRole('tooltip');
    await growth.focus();
    await expect(growthHelp).not.toContainText('Abundance:');
    await page.keyboard.press('Escape');
    await selectNode(page, 'Shelter');
    await expect(page.getByRole('button',{name:/^Abundance/})).toHaveCount(0);
    await page.evaluate(()=>{gameUI.session.saveState.player.organization.total=new Decimal(8);gameUI.session.saveState.player.organization.points=new Decimal(8);gameUI.session.derivedState.updateTemp();});
    await expect(page.getByRole('button',{name:/^Abundance/})).toHaveCount(0);
    expect(await page.evaluate(()=>gameUI.session.saveState.player.craft.points.toNumber())).toBe(0);
    await growth.hover();
    await expect(growthHelp).toContainText('Abundance: 4× growth');
    await expect(growthHelp).toContainText('Food: +100%');
    await expect(growthHelp).toContainText('Water: +100%');
    await expect(growthHelp).toContainText('Shelter: +100%');
    await page.evaluate(()=>{const s=gameUI.session;s.saveState.player.food.points=new Decimal(s.modRules.civilization.supply().demand);s.derivedState.updateTemp();});
    await expect(growthHelp).toContainText('Abundance: 3× growth');
    await expect(growthHelp).toContainText('Food: +0%');
    await expect(growthHelp).toContainText('Water: +100%');
    await page.evaluate(()=>{const s=gameUI.session;s.saveState.player.food.points=new Decimal(0);s.advance(1);});
    await expect(growthHelp).toContainText('Abundance: 3× growth · paused');
    await expect(growth.locator('.growth-overview')).toContainText('Growth paused');
    await expect(page.getByTestId('population')).toHaveText('5');
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player;
        p.food.points=new Decimal(100);p.water.points=new Decimal(50);p.civ.growth=0;
        s.advance(12);
    });
    // At 100Q only Abundance accelerates growth, giving four births in 12 seconds.
    await expect(page.getByTestId('population')).toHaveText('9');
    await growth.focus();
    await expect(growthHelp).toContainText('Abundance: 4× growth');
    await expect(growthHelp).not.toContainText('Food · ');
    for(const width of [1280,320]){
        await page.setViewportSize({width,height:800});
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
        await page.screenshot({path:'test-results/abundance-'+width+'.png',fullPage:true});
    }
    expect(errors).toEqual([]);
});

test('Shared hearths only adds Fire storage',async({page})=>{
    const errors=await open(page);
    await page.evaluate(()=>{gameUI.session.saveState.player.organization.total=new Decimal(4);gameUI.session.saveState.player.organization.points=new Decimal(4);});
    await selectNode(page, 'Energy');
    const hearths=page.getByRole('button',{name:/^Shared hearths/});
    await expect(hearths).toBeDisabled();
    await expect(hearths).toContainText('+1 Fire storage per hut');
    await expect(hearths).not.toContainText('growth');
    await expect(hearths).toContainText('3 Fire');
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player;
        p.points=new Decimal(9);p.shelter.homes=3;p.shelter.points=new Decimal(14);
        p.food.points=new Decimal(50);p.water.points=new Decimal(50);p.civ.fire=12;
    });
    await expect(page.locator('#fire-title')).toContainText('12 / 13');
    await hearths.focus();await page.keyboard.press('Enter');
    await expect(page.locator('#fire-title')).toContainText('9 / 16');
    await expect(hearths).toContainText('Owned');
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.fire)).toBe(9);
    const tracker=page.getByTestId('resource-tracker'),tip=tracker.getByRole('tooltip');
    await tracker.focus();
    await expect(tip).toContainText('Shared hearths · storage +3');
    await page.keyboard.press('Escape');
    await page.getByLabel('Growth',{exact:true}).focus();
    await expect(page.getByLabel('Growth',{exact:true}).getByRole('tooltip')).not.toContainText('Shared hearths');
    await page.keyboard.press('Escape');
    await selectNode(page, 'Food');
    await tracker.focus();
    await expect(tip).not.toContainText('Shared hearths');
    expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().storage.food)).toBe(100);
    await page.keyboard.press('Escape');
    await page.evaluate(()=>{gameUI.session.saveState.player.craft.points=new Decimal(2);});
    await page.getByRole('button',{name:/^Root cellars/}).click();
    await tracker.focus();
    await expect(tip).toContainText('Root cellars · storage +15');
    expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().storage.food)).toBe(115);
    for(const width of [1280,320]){
        await page.setViewportSize({width,height:800});
        await tracker.blur();await tracker.focus();await expect(tip).toBeVisible();await page.keyboard.press('Escape');
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    }
    expect(errors).toEqual([]);
});

test('fresh game renders the resource tree, shared labor and current growth constraint',async({page})=>{
    const errors=await open(page);
    await expect(page.getByTestId('population')).toHaveText('2');
    for(const name of ['Money','Time','Education','Culture'])await expect(node(page,name)).toHaveCount(0);
    await selectNode(page, 'Water');
    await expect(page.locator('#resource-title')).toHaveText('Water');
    await page.getByTestId('resource-tracker').focus();await expect(page.getByTestId('resource-tracker').getByRole('tooltip')).toContainText('Population upkeep');await page.keyboard.press('Escape');
    await page.evaluate(()=>gameUI.session.advance(60));
    await expect(page.getByTestId('population')).toHaveText('2');
    await expect(page.locator('.growth-overview').getByText(/Growth paused/)).toBeVisible();
    await expect(page.locator('.population-banner .growth-blocker')).toHaveCount(0);
    const growth=page.locator('.growth-help');
    await growth.hover();
    await expect(growth.getByRole('tooltip')).toContainText('Shelter limits growth.');
    await page.keyboard.press('Escape');
    await selectNode(page, 'Shelter');
    await expect(page.locator('#resource-title')).toHaveText('Shelter');
    expect(errors).toEqual([]);
});
test('construction and timely supply crews grow a settlement without exhausting reserves',async({page})=>{
    const errors=await open(page);await page.evaluate(()=>{gameUI.session.saveState.player.points=new Decimal(5);});
    await page.getByRole('button',{name:'Send Gather',exact:true}).click();
    await selectNode(page, 'Shelter');await page.getByRole('button',{name:/Build a new hut/}).click();
    await selectNode(page, 'Water');await page.getByRole('button',{name:'Collect water',exact:true}).click();
    await page.evaluate(()=>gameUI.session.advance(20));
    await selectNode(page, 'Shelter');await page.getByRole('button',{name:/Build a new hut/}).click();
    await selectNode(page, 'Water');

    await page.getByRole('button',{name:'Collect water',exact:true}).click();
    await selectNode(page, 'Food');await page.getByRole('button',{name:'Send Gather',exact:true}).click();
    await page.evaluate(()=>gameUI.session.advance(20));
    await selectNode(page, 'Shelter');
    await page.evaluate(()=>gameUI.session.advance(40));
    expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.points.toNumber())).toBe(10);
    expect(await page.evaluate(()=>gameUI.session.saveState.player.points.toNumber())).toBeGreaterThan(5);
    await expect(page.getByTestId('shortage-warning')).toHaveCount(0);
    expect(errors).toEqual([]);
});

test('prestige preview, cancellation and confirmation match retained game state',async({page})=>{
    await page.addInitScript(() => { window.confirm = () => false; });
    const errors=await open(page);
    // Synthetic prepared economy isolates the destructive-action UI contract.
    await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.organization.points=new Decimal(0);p.points=new Decimal(12);p.food.points=new Decimal(50);p.water.points=new Decimal(50);p.food.routes.gather=2;p.shelter.homes=1;p.shelter.points=new Decimal(6);});
    await selectNode(page, 'Craft');
    await expect(page.locator('.prestige-box details')).toContainText('Explore farther afield');
    await expect(page.locator('.prestige-box details')).toContainText('permanent upgrades; Craft, Organization');
    await page.getByRole('button',{name:'Develop Craft',exact:true}).click();
    await page.getByRole('button',{name:'Cancel',exact:true}).click();
    expect(await page.evaluate(()=>gameUI.session.saveState.player.food.points.toNumber())).toBe(50);
    expect(await page.evaluate(()=>gameUI.session.saveState.player.food.routes.gather)).toBe(2);
    await page.getByRole('button',{name:'Develop Craft',exact:true}).click();
    await expect(page.getByRole('dialog')).toContainText('Population returns to 2');
    await page.getByRole('button',{name:'Confirm development',exact:true}).click();
    expect(await page.evaluate(()=>gameUI.session.saveState.player.points.toNumber())).toBe(2);
    expect(await page.evaluate(()=>gameUI.session.saveState.player.food.points.toNumber())).toBe(10);
    expect(await page.evaluate(()=>gameUI.session.saveState.player.food.routes.gather)).toBe(0);
    expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.homes)).toBe(0);
    await expect(page.getByRole('button',{name:'Develop Craft',exact:true})).toBeDisabled();
    expect(errors).toEqual([]);
});

test('Organization previews exact buyable protection earned by the next milestone',async({page})=>{
    await page.addInitScript(() => { window.confirm = () => false; });
    const errors=await open(page);
    await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.points=new Decimal(32);p.shelter.homes=6;p.shelter.points=new Decimal(26);p.food.routes.gather=2;p.civ.equipment["water-storage"]=2;p.organization.total=new Decimal(6);p.organization.points=new Decimal(6);p.food.points=new Decimal(50);p.water.points=new Decimal(50);});
    await selectNode(page, 'Organization');
    await expect(page.getByRole('heading',{name:/^Organization milestones/})).toBeVisible();
    await expect(page.locator('.prestige-box details')).toContainText('Tightly woven baskets');
    await expect(page.locator('.prestige-box details')).not.toContainText('Well improvements');
    await expect(page.locator('.prestige-box details')).toContainText('Explore farther afield');
    await expect(page.getByText('7 Organization · Abundance · Locked',{exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Develop Organization',exact:true}).click();
    await page.getByRole('button',{name:'Confirm development',exact:true}).click();
    await expect(page.getByText('7 Organization · Abundance · Active',{exact:true})).toBeVisible();
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.equipment["water-storage"])).toBe(0);
    expect(await page.evaluate(()=>gameUI.session.saveState.player.water.sites)).toBe(0);
    expect(await page.evaluate(()=>gameUI.session.saveState.player.food.routes.gather)).toBe(2);
    await page.evaluate(()=>{gameUI.session.saveState.player.organization.points=new Decimal(0);});
    await expect(page.getByText('7 Organization · Abundance · Locked',{exact:true})).toBeVisible();
    await expect(page.getByRole('button',{name:/^Auto-build:/})).toHaveCount(0);
    expect(errors).toEqual([]);
});

test('Hunt unlocks at Organization two without Craft and route work leaves Organization intact',async({page})=>{
 const errors=await open(page,false);await selectNode(page, 'Shelter');await expect(page.getByRole('button',{name:/Build a new hut/})).toHaveCount(0);
 await page.evaluate(()=>{gameUI.session.saveState.player.points=new Decimal(5);gameUI.session.saveState.player.organization.total=new Decimal(1);gameUI.session.saveState.player.organization.points=new Decimal(1);});
 await expect(page.getByRole('button',{name:/Build a new hut/})).toBeVisible();
 await selectNode(page, 'Food');await expect(page.getByRole('button',{name:'Send Hunt',exact:true})).toHaveCount(0);await page.evaluate(()=>{gameUI.session.saveState.player.organization.total=new Decimal(2);gameUI.session.saveState.player.organization.points=new Decimal(2);gameUI.session.saveState.player.organization.points=gameUI.session.saveState.player.organization.best=new Decimal(2);});
 await expect(page.getByRole('button',{name:'Send Hunt',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.craft.points.toNumber())).toBe(0);
 await page.getByRole('button',{name:'Send Hunt',exact:true}).click();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.actions.hunt.workers)).toBe(3);
 await page.getByRole('button',{name:/^Explore farther afield/}).click();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.organization.points.toNumber())).toBe(2);
 await page.evaluate(()=>gameUI.commands.save());await page.reload();await page.evaluate(()=>gameUI.session.runtimeServices.gameRuntime.stop());
 await expect(page.getByRole('button',{name:'Recall Hunt',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>gameUI.session.saveState.player.organization.best.toNumber())).toBe(2);
 await page.getByRole('button',{name:'Recall Hunt',exact:true}).click();
 await expect(page.getByRole('button',{name:'Send Hunt',exact:true})).toBeVisible();
 await page.evaluate(()=>{gameUI.session.saveState.player.organization.total=new Decimal(7);gameUI.session.saveState.player.organization.points=new Decimal(7);});
 await expect(page.locator('#repeat-gather')).toBeVisible();await expect(page.getByRole('button',{name:/^Extended expeditions/})).toHaveCount(0);await expect(page.getByLabel('Gather expedition length')).toHaveCount(0);
 await selectNode(page, 'Shelter');await expect(page.locator('#repeat-huts')).toBeVisible();await expect(page.getByRole('button',{name:/^Prepared materials/})).toHaveCount(0);
 await selectNode(page, 'Organization');await expect(page.getByRole('button',{name:/^Work rosters/})).toHaveCount(0);expect(errors).toEqual([]);
});

test('save, reload, native save dialog and denied import preserve progress',async({page})=>{
    await installPausedClock(page);
    const errors=await open(page);
    await page.evaluate(()=>{gameUI.session.advance(30);localStorage.setItem('ptr','keep-original');});
    await page.getByRole('button',{name:'Save',exact:true}).click();
    await expect(page.locator('#save-status')).toContainText('Saved');
    const population=await page.getByTestId('population').textContent();
    await page.reload();await expect(page.getByTestId('population')).toHaveText(population);
    expect(await page.evaluate(()=>localStorage.getItem('ptr'))).toBe('keep-original');
    await page.getByRole('button',{name:'Settlements',exact:true}).click();
    const dialog=page.getByRole('dialog',{name:'Your settlements'});await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();
    await expect(page.getByRole('button',{name:'Settlements',exact:true})).toBeFocused();
    await page.getByRole('button',{name:'Settings',exact:true}).click();
    page.once('dialog',dialog=>dialog.accept('invalid-save'));
    page.on('dialog',dialog=>{if(dialog.type()==='alert')dialog.accept();});
    await page.getByRole('button',{name:'Import save',exact:true}).click();
    await expect(page.getByTestId('population')).toHaveText(population);
    expect(errors).toEqual([]);
});
test('keyboard navigation and narrow reflow retain named, usable controls',async({page})=>{
    const errors=await open(page);
    for(const width of [1280,768,375,320]){
        await page.setViewportSize({width,height:900});
        await openNodeMap(page);
        await node(page,'Water').focus();await page.keyboard.press('Enter');
        await expect(page.locator('#resource-title')).toHaveText('Water');
        await expect(page.getByRole('button',{name:'Collect water',exact:true})).toBeVisible();
        expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
    }
    await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.organization.points=p.organization.best=new Decimal(7);});
    await selectNode(page, 'Food');await page.selectOption('#priority','food');await selectNode(page, 'Water');
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.priority)).toBe('food');
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(page.getByRole('button',{name:'Collect water',exact:true})).toBeVisible();
    expect(errors).toEqual([]);
});
test('corrupt Civ storage shows recovery while preserving original bytes',async({page})=>{
    await page.addInitScript(()=>localStorage.setItem('civ-prestige-tree','damaged-civ-save'));
    await page.goto('/');await expect(page.getByRole('heading',{name:'Recover your settlement'})).toBeVisible();
    expect(await page.evaluate(()=>localStorage.getItem('civ-prestige-tree'))).toBe('damaged-civ-save');
    await expect(page.locator('#save-original')).toHaveValue('damaged-civ-save');
});

test('Civ retains the actual base theme and component styling',async({page})=>{
    await open(page);
    const styles=await page.evaluate(()=>({
        background:getComputedStyle(document.body).backgroundColor,
        family:getComputedStyle(document.body).fontFamily,
        radius:getComputedStyle(document.querySelector('.treeNode')).borderRadius,
        style:document.querySelector('#styleStuff').getAttribute('href'),
    }));
    expect(styles.background).toBe('rgb(15, 15, 15)');
    expect(styles.family).toContain('monospace');
    expect(styles.radius).toBe('50%');
    expect(styles.style).toBe('style.css');
    await expect(page.getByRole('button',{name:/Explore farther afield/})).toHaveClass(/buyable/);
});

test('reloading the selected player invalidates every derived UI summary',async({page})=>{
    const errors=await open(page);
    await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.points=new Decimal(5);p.shelter.homes=2;p.shelter.points=new Decimal(10);});
    await page.getByRole('button',{name:'Save',exact:true}).click();
    await page.evaluate(()=>gameUI.session.advance(60));
    await expect(page.getByTestId('population')).toHaveText('10');
    await page.evaluate(()=>{gameUI.commands.load();gameUI.session.runtimeServices.gameRuntime.stop();});
    await expect(page.getByTestId('population')).toHaveText('5');
    await page.evaluate(()=>gameUI.session.advance(12));
    await expect(page.getByTestId('population')).toHaveText('6');
    expect(errors).toEqual([]);
});

test('runtime faults disable the visible economy and retain the last durable save',async({page})=>{
    await open(page);
    await page.getByRole('button',{name:'Save',exact:true}).click();
    const durable=await page.evaluate(()=>localStorage.getItem('civ-prestige-tree'));
    page.on('dialog',dialog=>dialog.accept());
    await page.evaluate(()=>{
        const s=gameUI.session;
        s.layerRegistry.layers.food.update=()=>{throw new Error('Synthetic rule fault');};
        s.runtimeServices.gameRuntime.start();
    });
    await expect(page.locator('#save-status')).toHaveText('Unsaved');
    await expect(page.getByRole('alert').filter({hasText:/Reload/i})).toBeVisible();
    await expect(page.locator('main')).toHaveAttribute('inert','');
    expect(await page.evaluate(()=>localStorage.getItem('civ-prestige-tree'))).toBe(durable);
});

test('expedition controls reserve parallel crews, block overbooking and release workers',async({page})=>{
    const errors=await open(page);
    await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.points=new Decimal(5);gameUI.session.modRules.civilization.setWaterWorkers(2);});
    await page.getByRole('button',{name:'Send Gather',exact:true}).click();
    await page.getByRole('button',{name:'Send Hunt',exact:true}).click();
    await expect(page.getByRole('button',{name:'Send Fish',exact:true})).toHaveCount(0);
    await expect(page.getByRole('button',{name:'Recall Gather',exact:true})).toBeVisible();
    await selectNode(page, 'Water');
    await expect(page.getByRole('button',{name:'Collect water',exact:true})).toBeEnabled();
    await page.getByRole('button',{name:'Collect water',exact:true}).click();
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.actions.hunt.remaining)).toBe(0);
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.actions.gather.remaining)).toBeGreaterThan(0);
    await page.evaluate(()=>gameUI.session.advance(10));
    await expect(page.getByRole('button',{name:'Collect water',exact:true})).toBeEnabled();
    await page.getByRole('button',{name:'Collect water',exact:true}).click();
    await expect(page.getByRole('button',{name:'Recall Collect water',exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Recall Collect water',exact:true}).click();
    expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().workers.water)).toBe(0);
    expect(errors).toEqual([]);
});

test('overseer controls repeat staffed trips and Water upgrades remove hauling work',async({page})=>{
    const errors=await open(page);
    // Prepared resources isolate actual purchase/repeat controls; fresh legal
    // reachability and pacing are covered by the balance policy tests.
    await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.points=new Decimal(5);p.craft.points=new Decimal(10);p.organization.points=new Decimal(3);p.organization.total=new Decimal(7);p.organization.points=new Decimal(7);p.food.points=new Decimal(50);p.water.points=new Decimal(50);});
    await expect(page.getByRole('button',{name:/^Expedition overseer/})).toHaveCount(0);
    await page.locator('#repeat-gather input[value="5"]').click();
    await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.craft.points=new Decimal(0);p.food.points=new Decimal(0);gameUI.session.advance(22);});
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.actions.gather.completed)).toBeGreaterThanOrEqual(2);
    expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().workers.food)).toBe(2);
    await selectNode(page, 'Water');
    await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.food.points=new Decimal(50);p.craft.points=new Decimal(2);});
    await page.getByRole('button',{name:/^Gravity-fed spring/}).click();
    await expect(page.getByRole('button',{name:'Collect water',exact:true})).toBeVisible();
    expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().workers.water)).toBe(0);
    expect(errors).toEqual([]);
});

test('shortage warning counts down grace, shows accelerating loss and clears on resupply',async({page})=>{
    const errors=await open(page);
    await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.points=new Decimal(10);p.food.points=new Decimal(0);p.water.points=new Decimal(50);gameUI.session.advance(9);});
    await expect(page.getByTestId('shortage-warning')).toContainText('1s · 0 lost');
    await page.evaluate(()=>gameUI.session.advance(1));
    await expect(page.getByTestId('population')).toHaveText('9');
    await expect(page.getByTestId('shortage-warning')).toContainText('8s · 1 lost');
    await page.evaluate(()=>{gameUI.session.saveState.player.food.points=new Decimal(50);gameUI.session.advance(1);});
    await expect(page.getByTestId('shortage-warning')).toHaveCount(0);
    expect(errors).toEqual([]);
});

test('Hut foreman replaces Water keeper and repeats staffed construction with keyboard checkboxes',async({page})=>{
    const errors=await open(page);
    await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.points=new Decimal(12);p.craft.points=new Decimal(1);p.organization.total=new Decimal(7);p.organization.points=new Decimal(7);p.food.points=new Decimal(50);p.water.points=new Decimal(50);gameUI.session.derivedState.updateTemp();});
    await selectNode(page, 'Water');
    await expect(page.getByRole('button',{name:/Water keeper/i})).toHaveCount(0);
    await expect(page.locator('#resource-panel').getByRole('slider')).toHaveCount(0);
    await selectNode(page, 'Shelter');
    await expect(page.getByRole('button',{name:/^Hut foreman/})).toHaveCount(0);
    const control=page.locator('#repeat-huts');
    await control.locator('input[value="2"]').focus();await page.keyboard.press('Space');
    await expect(control.getByRole('checkbox',{checked:true})).toHaveCount(2);
    await page.evaluate(()=>gameUI.session.advance(1));
    expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().foremanWorkers)).toBe(1);
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.laborers)).toBe(1);
    await expect(control.getByRole('checkbox',{checked:true})).toHaveCount(1);
    await page.evaluate(()=>gameUI.session.advance(40));
    await expect(control.getByRole('checkbox',{checked:true})).toHaveCount(0);
    expect(await page.evaluate(()=>gameUI.session.saveState.player.shelter.homes)).toBe(2);
    expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().foremanWorkers)).toBe(0);
    await selectNode(page, 'Craft');
    await expect(page.locator('.prestige-box details')).toContainText('Food and hut repeat orders switch off');
    await page.getByRole('button',{name:'Develop Craft',exact:true}).click();
    await page.getByRole('button',{name:'Confirm development',exact:true}).click();
    await expect(page.getByTestId('population')).toHaveText('2');
    expect(errors).toEqual([]);
});


test('Food checkboxes count down queued repeats, finish current jobs and stop at zero',async({page})=>{
    const errors=await open(page);
    await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.points=new Decimal(30);p.civ.improvements.overseer=true;p.civ.improvements.farming=true;p.civ.improvements.gravity=true;p.food.points=new Decimal(10);p.water.points=new Decimal(50);gameUI.session.derivedState.updateTemp();});
    for(const name of ['Gather','Hunt']){
        const control=page.locator('#repeat-'+name.toLowerCase());
        await control.locator('input[value="5"]').focus();await page.keyboard.press('Space');
        await expect(control.getByRole('checkbox',{checked:true})).toHaveCount(5);
    }
    await page.evaluate(()=>gameUI.session.advance(1));
    expect(await page.evaluate(()=>gameUI.session.modRules.civilization.supply().overseerWorkers)).toBe(1);
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.actions.gather.jobs)).toBe(1);
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.actions.hunt.workers)).toBe(3);
    await expect(page.locator('#repeat-gather input:checked')).toHaveCount(4);
    await expect(page.locator('#repeat-hunt input:checked')).toHaveCount(4);
    await page.evaluate(()=>gameUI.session.advance(1));
    await expect(page.locator('#repeat-gather input:checked')).toHaveCount(4);
    const gather=page.locator('#repeat-gather input[value="1"]');
    await gather.click();await gather.click();
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.actions.gather.jobs)).toBe(1);
    await expect(page.locator('#repeat-fish')).toHaveCount(0);
    await expect(page.locator('#repeat-farm input:checked')).toHaveCount(0);
    for(const width of [1280,320]){
        await page.setViewportSize({width,height:800});
        await expect(page.locator('#repeat-hunt')).toBeVisible();
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
        await page.screenshot({path:'test-results/food-orders-'+width+'.png',fullPage:true});
    }
    await page.evaluate(()=>gameUI.session.advance(160));
    await expect(page.locator('#repeat-hunt input:checked')).toHaveCount(0);
    await page.evaluate(()=>{const s=gameUI.session;for(let i=0;i<100&&s.saveState.player.civ.actions.hunt.completed<5;i++)s.advance(1);});
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.actions.hunt.completed)).toBe(5);
    await page.evaluate(()=>gameUI.session.advance(30));
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.actions.hunt.completed)).toBe(5);
    expect(errors).toEqual([]);
});

test('Organization uses Population in its requirement, eligibility and exact next milestone',async({page})=>{
    const errors=await open(page,false);
    await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.points=new Decimal(7);p.organization.points=p.organization.total=new Decimal(2);p.shelter.homes=10;p.shelter.points=new Decimal(42);gameUI.session.derivedState.updateTemp();});
    await selectNode(page, 'Organization');
    const develop=page.getByRole('button',{name:'Develop Organization',exact:true});
    await expect(develop).toBeDisabled();
    await expect(page.getByText(/8 Population; gain exactly 1 Organization/)).toBeVisible();
    await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.points=new Decimal(8);p.shelter.homes=0;p.shelter.points=new Decimal(2);gameUI.session.derivedState.updateTemp();});
    await expect(develop).toBeEnabled();
    await develop.click();
    await page.getByRole('button',{name:'Confirm development',exact:true}).click();
    await expect(page.getByTestId('population')).toHaveText('2');
    await expect(page.getByText(/12 Population; gain exactly 1 Organization/)).toBeVisible();
    expect(await page.evaluate(()=>gameUI.session.saveState.player.organization.total.toNumber())).toBe(3);
    expect(errors).toEqual([]);
});


test('Craft panel describes spending without an automatic production bonus',async({page})=>{
    const errors=await open(page);
    await selectNode(page, 'Craft');
    await page.getByRole('button',{name:'Rules',exact:true}).click();await expect(page.locator('.rules-pages details[open]')).toContainText('Holding it gives no production bonus');await page.keyboard.press('Escape');
    await expect(page.getByText(/Each Craft adds 18%/)).toHaveCount(0);
    expect(errors).toEqual([]);
});


for(const version of ['v06','v07']){
 test('current browser startup accepts the historical '+version+' save',async({page})=>{
    const input=require('../fixtures/civ-v08-migration.json')[version];
    await page.addInitScript(encoded=>localStorage.setItem('civ-prestige-tree',encoded),input);
    const errors=await open(page);
    await page.getByRole('button',{name:'About & credits'}).click();await expect(page.locator('.chapter')).toContainText('v1.14');
    await expect(page.locator('#save-recovery')).toBeHidden();
    expect(await page.evaluate(()=>gameUI.session.saveState.player.version)).toBe('1.14');
    expect(await page.evaluate(()=>Object.hasOwn(gameUI.session.saveState.player.civ.improvements,'fishing'))).toBe(false);
    expect(await page.evaluate(()=>Object.hasOwn(gameUI.session.saveState.player.civ.improvements,'wellLining'))).toBe(false);
    expect(errors).toEqual([]);
 });
}

test('tree nodes show a name and a bare primary balance with prestige in the glow', async ({page}) => {
    await open(page, false);
    await page.evaluate(() => {
        const p = gameUI.session.saveState.player;
        p.organization.points = p.organization.best = new Decimal(20);
        p.points = new Decimal(16);
        p.civ.fire = 5;
        p.civ.school.founded = true;
        p.civ.school.study = 5;
    });
    const tree = page.locator('.resource-tree');
    for (const [name, balance] of [['Energy', '5'], ['Organization', '20'], ['School', '5'], ['Math', '0']]) {
        const cell = tree.locator('.node-cell').filter({has: page.getByText(name, {exact: true})});
        await expect(cell.locator('.node-value')).toHaveText(balance);
    }
    await expect(tree.getByRole('button', {name: /^Craft,/})).toHaveClass(/resetNotify/);
    await expect(tree.getByText('Prestige available', {exact: true})).toHaveCount(0);
});

test('Communal labor purchases show their Organization prices and unlock Laborer and queue controls', async ({page}) => {
    const errors = await open(page, false);
    await page.evaluate(() => {
        const p = gameUI.session.saveState.player;
        p.organization.points = p.organization.best = new Decimal(16);
        p.civ.improvements.crafting = true;
        p.craft.points = new Decimal(12);
    });
    await selectNode(page, 'Shelter');
    for (const [name, cost] of [['Laborers', 1], ['Work songs', 2], ['Work queue', 3]]) {
        const upgrade = page.getByRole('button', {name: new RegExp('^' + name)});
        await expect(upgrade).toContainText(cost + ' Organization');
        await upgrade.click();
        await expect(upgrade).toContainText('Owned');
    }
    expect(await page.evaluate(() => gameUI.session.saveState.player.organization.points.toNumber())).toBe(10);
    await page.getByTestId('buyable-shelter-home').click();
    const oneLaborer = page.getByRole('checkbox', {name: 'Laborers: set 1'});
    const twoLaborers = page.getByRole('checkbox', {name: 'Laborers: set 2'});
    await expect(oneLaborer).toBeChecked();
    await expect(twoLaborers).not.toBeChecked();
    await twoLaborers.press('Space');
    await expect(twoLaborers).toBeChecked();
    await page.getByRole('button', {name: 'Queue Longhouse', exact: true}).click();
    const queue = page.getByTestId('construction-queue');
    await expect(queue).toBeHidden();
    await page.locator('.work-bar').hover();
    await expect(queue).toBeVisible();
    await expect(queue).toContainText('Work queue 1 / 5');
    await queue.getByRole('button', {name: 'Remove Longhouse from queue', exact: true}).click();
    await expect(queue).toContainText('Work queue 0 / 5');
    expect(errors).toEqual([]);
});
