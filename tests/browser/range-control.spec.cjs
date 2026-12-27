const {selectNode} = require('../support/node-map.cjs');
const {test,expect}=require('@playwright/test');

test('shared range fills checkboxes, preserves bounds and switches at eight with caller color',async({page})=>{
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
    await page.goto('/');await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(()=>{
        gameUI.session.runtimeServices.gameRuntime.stop();
        const host=document.createElement('div');document.querySelector('main').append(host);
        window.rangeExample=Vue.reactive({value:0,min:0,max:5,color:'#0088cc',disabled:false,accept:true});
        Vue.createApp({
            components:{'range-control':createRangeControl()},
            data:()=>({example:window.rangeExample}),
            template:`<range-control id="example-range" label="Example selection with a long visible label" :value="example.value" :min="example.min" :max="example.max" :color="example.color" :disabled="example.disabled" @change="example.accept && (example.value = $event)"></range-control>`,
        }).mount(host);
    });
    const control=page.locator('#example-range'),checked=control.getByRole('checkbox',{checked:true});
    const box=level=>control.locator(`input[value="${level}"]`);
    await expect(control.getByRole('checkbox')).toHaveCount(5);
    await expect(control.getByRole('slider')).toHaveCount(0);
    await expect(control.locator('.range-step span')).toHaveCount(0);
    await expect(box(1)).toHaveAccessibleName('Example selection with a long visible label: set 1');
    await expect(box(1)).toHaveCSS('border-radius','50%');
    await expect(box(1)).toHaveCSS('border-top-color','rgb(0, 136, 204)');
    await expect(box(1)).toHaveCSS('accent-color','rgb(0, 136, 204)');
    await box(4).click();await expect(checked).toHaveCount(4);await expect(box(5)).not.toBeChecked();
    await expect(box(4)).not.toHaveCSS('background-image','none');
    await expect(box(4)).not.toHaveCSS('box-shadow','none');
    await expect(box(5)).toHaveCSS('background-image','none');
    await box(2).focus();await page.keyboard.press('Space');await expect(checked).toHaveCount(2);
    await expect(box(2)).toBeFocused();
    expect(await box(2).evaluate(el=>getComputedStyle(el).outlineStyle)).toBe('solid');
    await box(2).click();await expect(checked).toHaveCount(1);
    await box(1).click();await expect(checked).toHaveCount(0);
    await page.evaluate(()=>window.rangeExample.min=1);
    await box(1).click();await box(1).click();await expect(checked).toHaveCount(1);
    await page.evaluate(()=>{window.rangeExample.min=3;window.rangeExample.value=3;});
    await expect(box(2)).toBeDisabled();await box(3).click();await expect(checked).toHaveCount(3);
    await page.evaluate(()=>window.rangeExample.accept=false);
    await box(5).click();await expect(checked).toHaveCount(3);await expect(box(5)).not.toBeChecked();
    await page.evaluate(()=>window.rangeExample.disabled=true);
    for(const input of await control.locator('input').all()) await expect(input).toBeDisabled();
    for(const maximum of [6,7]) {
        await page.evaluate(maximum=>{window.rangeExample.max=maximum;window.rangeExample.disabled=false;window.rangeExample.accept=true;},maximum);
        await expect(control.getByRole('checkbox')).toHaveCount(maximum);
        await expect(control.getByRole('slider')).toHaveCount(0);
        await box(maximum).focus();await page.keyboard.press('Space');await expect(checked).toHaveCount(maximum);
    }
    await page.evaluate(()=>window.rangeExample.value=3);
    await page.evaluate(()=>{window.rangeExample.max=8;window.rangeExample.disabled=false;window.rangeExample.accept=true;});
    const slider=control.getByRole('slider',{name:'Example selection with a long visible label'});
    await expect(control.getByRole('checkbox')).toHaveCount(0);
    await expect(slider).toHaveAttribute('max','8');await expect(slider).toHaveAttribute('min','0');
    await expect(slider).toHaveValue('3');await slider.focus();await page.keyboard.press('End');await expect(slider).toHaveValue('8');
    await page.evaluate(()=>window.rangeExample.accept=false);
    await page.keyboard.press('Home');await expect(slider).toHaveValue('8');
    await page.evaluate(()=>window.rangeExample.accept=true);
    await page.keyboard.press('Home');await expect(slider).toHaveValue('3');
    await page.keyboard.press('ArrowLeft');await expect(slider).toHaveValue('3');
    await page.evaluate(()=>window.rangeExample.value=2);
    await expect(slider).toHaveValue('2');
    await page.evaluate(()=>window.rangeExample.value=3);
    await page.evaluate(()=>{window.rangeExample.disabled=true;window.rangeExample.color='#e34b42';});
    await expect(slider).toBeDisabled();
    await expect(slider).toHaveCSS('accent-color','rgb(227, 75, 66)');
    await page.evaluate(()=>{window.rangeExample.value=3;window.rangeExample.max=5;window.rangeExample.disabled=false;});
    await expect(checked).toHaveCount(3);
    await expect(box(3)).toHaveCSS('accent-color','rgb(227, 75, 66)');
    await expect(box(3)).toHaveCSS('border-top-color','rgb(227, 75, 66)');
    for(const width of [1280,768,320]){
        await page.setViewportSize({width,height:900});await expect(control).toBeVisible();
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    }
    await control.screenshot({path:'test-results/range-round-320.png'});
    await page.emulateMedia({forcedColors:'active'});
    await expect(box(3)).toHaveCSS('appearance','auto');await expect(box(3)).toBeChecked();
    await box(3).hover();await expect(box(3)).toHaveCSS('box-shadow','none');
    expect(errors).toEqual([]);
});

test('wrapped checkbox groups and native sliders stay at the trailing edge', async ({page}) => {
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(() => {
        gameUI.session.runtimeServices.gameRuntime.stop();
        const host = document.createElement('div');
        host.style.width = '200px';
        document.querySelector('main').append(host);
        window.wrapExample = Vue.reactive({max: 5});
        Vue.createApp({components: {'range-control': createRangeControl()}, data: () => ({example: window.wrapExample}),
            template: `<range-control id="wrap-example" label="Student selection" :value="3" :max="example.max"></range-control>`}).mount(host);
    });
    const control = page.locator('#wrap-example'), label = control.locator('.range-label');
    for (const maximum of [5, 7, 8]) {
        await page.evaluate(maximum => window.wrapExample.max = maximum, maximum);
        const selection = maximum <= 7 ? control.locator('.range-steps') : control.getByRole('slider');
        await expect(selection).toBeVisible();
        const bounds = await selection.boundingBox(), parent = await control.boundingBox(), labelBounds = await label.boundingBox();
        expect(bounds.y).toBeGreaterThan(labelBounds.y);
        expect(Math.abs(bounds.x + bounds.width - parent.x - parent.width)).toBeLessThan(1);
    }
    await page.evaluate(() => {
        window.wrapExample.max = 7;
        document.querySelector('#wrap-example').parentElement.style.width = '120px';
    });
    const last = control.locator('.range-step').last();
    await expect(last).toBeVisible();
    const lastBounds = await last.boundingBox(), bounds = await control.boundingBox();
    expect(Math.abs(lastBounds.x + lastBounds.width - bounds.x - bounds.width)).toBeLessThan(1);
});

test('dragging previews costs, active jobs and staffing without committing until release',async({page})=>{
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto('/');await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player;s.runtimeServices.gameRuntime.stop();
        p.organization.points=p.organization.best=new Decimal(10);p.points=new Decimal(50);
        p.food.points=new Decimal(2000);p.civ.fire=10;p.civ.councilScale=2;
        p.civ.trade.active.slots=5;p.food.routes.gather=8;p.civ.routeLevels.gather=0;
    });
    const tab=name=>selectNode(page, name);
    async function drag(id,fraction){
        const slider=page.locator('#'+id+' input[type=range]');
        await slider.scrollIntoViewIfNeeded();
        const box=await slider.boundingBox();
        await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
        await page.mouse.down();
        await page.mouse.move(box.x+box.width*fraction,box.y+box.height/2,{steps:3});
    }
    await tab('Money');
    const caravan=page.locator('[data-job=caravan]');
    await drag('merchants',0.99);
    await expect(caravan.locator('.action-stats')).toHaveText('30s · 50 Money');
    await expect(caravan.getByRole('button',{name:/Send caravan/})).toContainText('1000 Food');
    const merchants=()=>page.evaluate(()=>gameUI.session.saveState.player.civ.trade.merchants);
    expect(await merchants()).toBe(1);
    await page.mouse.up();expect(await merchants()).toBe(10);
    await caravan.getByRole('button',{name:/Send caravan/}).click();
    await drag('merchants',0.5);
    await expect(caravan.locator('.action-stats')).toHaveText('10 > 5 workers · 30s · 50 > 25 Money');
    await expect(page.getByText(/Caravan traveling/)).toContainText('500 Food');
    expect(await merchants()).toBe(10);
    await page.mouse.up();expect(await merchants()).toBe(5);
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.trade.caravan.workers)).toBe(10);
    await tab('Food');
    await page.evaluate(()=>{gameUI.session.saveState.player.food.points=new Decimal(10);});
    await page.getByRole('button',{name:'Send Gather',exact:true}).click();
    await drag('route-level-gather',0.5);
    await expect(page.locator('[data-job=gather] .action-stats')).toContainText('10 > 20.7s · 6 > 30.4 Food');
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.routeLevels.gather)).toBe(0);
    await page.mouse.up();
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.routeLevels.gather)).toBe(4);
    await drag('overseer-workers-food',0.5);
    await expect(page.locator('#repeat-gather input[type=range]')).toHaveAttribute('max','25');
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.overseers.food)).toBe(1);
    await page.mouse.up();
    await drag('repeat-gather',0.99);
    await expect(page.locator('[data-job=gather] .repeat-count')).toHaveText('25/25');
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.actions.gather.repeat)).toBe(0);
    await page.mouse.up();
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.actions.gather.repeat)).toBe(25);
    await tab('Energy');
    await drag('cooks',0.5);
    await expect(page.getByTestId('cooking-status')).toContainText('Cooking +63% quality · Cooking fuel 8.333/min');
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.cooks)).toBe(0);
    await page.mouse.up();
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.cooks)).toBe(5);
    expect(errors).toEqual([]);
});
