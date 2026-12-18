const {test,expect}=require('@playwright/test');
const {installPausedClock}=require('../support/paused-clock.cjs');
async function open(page){
 await installPausedClock(page);const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await page.goto('/');await expect(page.getByTestId('population')).toBeVisible();
 await page.evaluate(()=>gameUI.session.runtimeServices.gameRuntime.stop());return errors;
}
async function stage(page){await page.evaluate(()=>{
 const p=gameUI.session.saveState.player;p.organization.total=new Decimal(9);p.organization.points=p.organization.best=new Decimal(8);p.organization.points=new Decimal(25);
 p.points=new Decimal(100);p.shelter.homes=23;p.shelter.points=new Decimal(94);
 p.civ.improvements.crafting=true;
 });}
const resource=(page,name)=>page.getByRole('button',{name:new RegExp('^'+name+',')});
const slider=(page,id)=>page.locator('#'+id).getByRole('slider');
async function keyboardStep(page,id,value){if(id==='worker-scale')await resource(page,'Organization').click();await page.locator('#'+id+' input[value="'+value+'"]').focus();await page.keyboard.press('Space');}
async function end(page,control){await control.focus();await page.keyboard.press('End');}
async function home(page,control){await control.focus();await page.keyboard.press('Home');}

test('Council of Elders lives in Organization, keeps independent staffing and reloads 125-repeat queues',async({page})=>{
 const errors=await open(page);await expect(page.getByTestId('council-panel')).toHaveCount(0);
 await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.organization.total=new Decimal(8);p.organization.points=p.organization.best=new Decimal(8);});
 await expect(page.getByTestId('council-panel')).toHaveCount(0);await stage(page);await expect(page.getByTestId('council-panel')).toHaveCount(0);await resource(page,'Organization').click();
 await expect(page.getByRole('heading',{name:'Council of Elders',exact:true})).toBeVisible();
 const scale=page.locator('#worker-scale'),checked=scale.getByRole('checkbox',{checked:true});
 await expect(scale.getByRole('checkbox')).toHaveCount(5);await expect(checked).toHaveCount(0);
 await keyboardStep(page,'worker-scale',2);await expect(checked).toHaveCount(2);
 await resource(page,'Energy').click();await expect(slider(page,'fire-tenders')).toHaveAttribute('max','10');await expect(page.getByTestId('council-panel')).toHaveCount(0);
 await keyboardStep(page,'worker-scale',5);await expect(checked).toHaveCount(5);
 await expect(page.getByTestId('council-staffing')).toHaveCount(0);
 await resource(page,'Food').click();const food=slider(page,'overseer-workers-food');await end(page,food);await expect(food).toHaveValue('25');
 const gather=slider(page,'repeat-gather');await end(page,gather);await expect(gather).toHaveValue('125');
 await resource(page,'Shelter').click();const huts=slider(page,'overseer-workers-shelter');await expect(huts).toHaveValue('1');await end(page,huts);
 const hutRepeats=slider(page,'repeat-huts');await end(page,hutRepeats);await expect(hutRepeats).toHaveValue('125');
 await resource(page,'Energy').click();const fire=slider(page,'fire-tenders');await end(page,fire);await expect(fire).toHaveValue('25');
 await expect(page.getByTestId('worker-ledger')).toContainText('20 workers available');
 await expect(slider(page,'cooks')).toHaveAttribute('max','25');await home(page,slider(page,'cooks'));await slider(page,'cooks').press('ArrowRight');await slider(page,'cooks').press('ArrowRight');
 await expect(page.getByTestId('worker-ledger')).toContainText('18 workers available');await page.getByLabel('Workers',{exact:true}).focus();await expect(page.getByRole('tooltip').filter({hasText:'2 Cooks'})).toBeVisible();await page.keyboard.press('Escape');
 await resource(page,'Food').click();await expect(page.getByLabel('Gather expedition length')).toHaveCount(0);
 await page.getByRole('button',{name:'Save',exact:true}).click();await page.reload();await page.evaluate(()=>gameUI.session.runtimeServices.gameRuntime.stop());
 await resource(page,'Organization').click();await expect(checked).toHaveCount(5);await resource(page,'Food').click();await expect(food).toHaveValue('25');await expect(gather).toHaveValue('125');
 await resource(page,'Energy').click();await expect(fire).toHaveValue('25');await expect(slider(page,'cooks')).toHaveValue('2');
 await resource(page,'Organization').click();
 for(const width of [1280,320]){await page.setViewportSize({width,height:900});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);const box=await scale.boundingBox();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width);await page.screenshot({path:'test-results/council-'+width+'.png',fullPage:true});}
 await keyboardStep(page,'worker-scale',1);await expect(checked).toHaveCount(1);
 await expect(page.getByRole('tooltip').filter({hasText:'Current effect: 1.5× staffing limits (7 per job)'})).toBeVisible();
 await resource(page,'Food').click();await expect(gather).toHaveValue('35');await expect(food).not.toBeVisible();
 await keyboardStep(page,'worker-scale',5);
 await resource(page,'Food').click();await expect(food).toHaveValue('7');await home(page,gather);await home(page,food);
 await resource(page,'Shelter').click();await home(page,hutRepeats);await home(page,huts);
 await resource(page,'Energy').click();await home(page,fire);await home(page,slider(page,'cooks'));
 await keyboardStep(page,'worker-scale',1);await expect(checked).toHaveCount(1);expect(errors).toEqual([]);
});

test('Council reductions preserve work and rejected locked imports keep the current Energy save',async({page})=>{
 const errors=await open(page);await stage(page);await keyboardStep(page,'worker-scale',5);
 await page.evaluate(()=>{const s=gameUI.session,p=s.saveState.player;s.modRules.civilization.dispatch('gather');p.points=new Decimal(5);s.advance(1);});
 await expect(page.locator('#worker-scale input:checked')).toHaveCount(4);
 const result=await page.evaluate(()=>{const s=gameUI.session,codec=s.saveCommands.saveCodec(),p=s.saveState.player;const before=codec.encodePlayer(p).text,raw=JSON.parse(atob(before));raw.civ.councilScale=-1;const loaded=s.loadPlayer(btoa(JSON.stringify(raw)));return {ok:loaded.ok,same:codec.encodePlayer(s.saveState.player).text===before,remaining:p.civ.actions.gather.remaining};});
 expect(result.ok).toBe(false);expect(result.same).toBe(true);expect(result.remaining).toBe(9);expect(errors).toEqual([]);
});

test('overseer scale permits zero with a queue and rejects increases beyond free labor',async({page})=>{
 const errors=await open(page);await stage(page);await keyboardStep(page,'worker-scale',5);
 await page.evaluate(()=>{
  const s=gameUI.session,p=s.saveState.player,e=s.modRules.civilization;
  p.points=new Decimal(20);e.setOverseers('food',10);e.setRepeat('gather',50);
 });
 await resource(page,'Food').click();const food=slider(page,'overseer-workers-food');
 await expect(food).toHaveAttribute('min','0');await expect(food).toHaveAttribute('max','25');
 await expect(food).toHaveValue('10');
 await end(page,food);await expect(food).toHaveValue('10');
 await page.evaluate(()=>gameUI.session.modRules.civilization.setFireTenders(2));
 await expect(food).toHaveAttribute('max','25');await expect(food).toHaveValue('10');
 await page.getByRole('button',{name:'Save',exact:true}).click();await page.reload();
 await page.evaluate(()=>gameUI.session.runtimeServices.gameRuntime.stop());
 await expect(food).toHaveValue('10');await expect(food).toHaveAttribute('max','25');
 await page.evaluate(()=>gameUI.session.modRules.civilization.setRepeat('gather',5));
 await expect(food).toHaveValue('10');await home(page,food);await expect(food).toHaveValue('0');
 await expect(page.locator('#repeat-gather input')).toHaveCount(0);
 await food.press('ArrowRight');await page.evaluate(()=>gameUI.session.modRules.civilization.setRepeat('gather',5));
 await end(page,food);await expect(food).toHaveValue('1');
 expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.overseers.food)).toBe(1);
 expect(errors).toEqual([]);
});
test('Council and hut controls show effects in help and Laborers need explicit Resume', async ({page})=>{
 const errors=await open(page);await stage(page);
 await page.evaluate(()=>{
  const s=gameUI.session,p=s.saveState.player;
  p.shelter.homes=2;p.shelter.points=new Decimal(10);p.points=new Decimal(4);
  const e=s.modRules.civilization;
  e.startProject('shelter-home');e.dispatch('hunt');
  p.food.points=new Decimal(0);p.civ.shortage.elapsed=9;s.advance(1);
 });
 const resume=page.getByRole('button',{name:'Resume',exact:true});
 await expect(resume).toBeDisabled();
 await page.evaluate(()=>{const s=gameUI.session;s.modRules.civilization.recall('hunt');s.saveState.player.food.points=new Decimal(50);s.advance(1);});
 await expect(resume).toBeEnabled();await resume.click();
 await expect(resume).toHaveCount(0);
 await resource(page,'Shelter').click();
 const staff=page.locator('#overseer-workers-shelter');
 await expect(staff.locator('.range-label')).toHaveText('Hut foreman');
 await staff.locator('input[value="2"]').press('Space');
 await expect(page.getByRole('tooltip').filter({hasText:'Current capacity: 10 hut repeats'})).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(page.locator('#repeat-huts .range-label')).toHaveText('Hut repeats');
 await resource(page,'Organization').click();
 await expect(page.locator('#worker-scale .range-label')).toHaveCSS('clip-path','inset(50%)');
 await expect(page.getByTestId('council-panel')).not.toContainText('reserved');
 expect(errors).toEqual([]);
});
