const {test,expect}=require('@playwright/test');

async function open(page, established=false) {
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(established=>{
        const s=gameUI.session,p=s.saveState.player;
        s.runtimeServices.gameRuntime.stop();
        if(established){
            p.points=new Decimal(20);p.shelter.homes=4;p.shelter.points=new Decimal(17);
            p.civ.equipment.roofs=1;p.civ.improvements.crafting=true;
            p.food.points=new Decimal(50);p.water.points=new Decimal(50);
            p.organization.points=new Decimal(10);p.organization.total=new Decimal(10);
            p.craft.points=new Decimal(30);
            for(const id of ['overseer','hutForeman'])p.civ.improvements[id]=true;
        }
        s.derivedState.updateTemp();
    },established);
    return errors;
}
const node=(page,name)=>page.getByRole('button',{name:new RegExp('^'+name+',')});

test('Escape keeps focused help dismissed when hover arrives and closes pointer-only help',async({page})=>{
    const errors=await open(page,true);
    for(const width of [1280,390,320]){
        await page.setViewportSize({width,height:800});
        await node(page,'Food').click();
        const spears=page.getByTestId('buyable-hunting');
        const tip=spears.locator('..').getByRole('tooltip');
        const save=page.getByRole('button',{name:'Save',exact:true});
        await page.mouse.move(0,0);
        await spears.focus();await expect(tip).toBeVisible();
        const before=await spears.boundingBox();
        await page.keyboard.press('Escape');await expect(tip).toBeHidden();
        // Focus/scroll can deliver pointer entry after the Escape event.
        await spears.locator('..').dispatchEvent('pointerenter',{pointerType:'mouse'});
        await expect(tip).toBeHidden();
        expect(await spears.boundingBox()).toEqual(before);
        await spears.hover();await expect(tip).toBeVisible();
        await page.keyboard.press('Escape');await expect(tip).toBeHidden();
        await page.mouse.move(0,0);await save.focus();
        await spears.hover();await expect(tip).toBeVisible();
        await page.keyboard.press('Escape');await expect(tip).toBeHidden();
        await page.mouse.move(0,0);await spears.hover();await expect(tip).toBeVisible();
        await page.mouse.move(0,0);
        const growth=page.locator('.growth-help');
        await growth.focus();await expect(growth.getByRole('tooltip')).toBeVisible();
        await spears.hover();await expect(tip).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(tip).toBeHidden();await expect(growth.getByRole('tooltip')).toBeHidden();
        await page.mouse.move(0,0);
    }
    expect(errors).toEqual([]);
});

test('purchase mechanics stay in help and supply names appear once beside their selections',async({page})=>{
    const errors=await open(page,true);
    await page.evaluate(()=>{
        const p=gameUI.session.saveState.player;
        p.civ.improvements.clay=true;p.civ.equipment['water-storage']=3;
        p.civ.trade.unlocks={retention:true,slots:true,speed:true};
        p.civ.trade.pending.food=1;p.money.points=new Decimal(2000);
    });
    for(const width of [1280,390,320]){
        await page.setViewportSize({width,height:800});
        await node(page,'Food').click();
        const spears=page.getByTestId('buyable-hunting');
        await expect(spears).toContainText('Wooden spears: 0/3');
        await expect(spears.locator('.effect-line')).toHaveText(['Hunt speed ×1.1','crew ÷1.2 per level']);
        const effectRects=await spears.locator('.effect-line').evaluateAll(lines=>lines.map(line=>{const r=line.getBoundingClientRect();return {top:r.top,bottom:r.bottom};}));
        expect(effectRects[1].top).toBeGreaterThanOrEqual(effectRects[0].bottom);
        await expect(spears).not.toContainText('yield');
        expect((await spears.innerText()).match(/Wooden spears/g)).toHaveLength(1);
        await expect(spears).not.toContainText('Crew size');
        await expect(spears).not.toContainText('Hunt unlocks');
        await spears.focus();
        await expect(spears.locator('..').getByRole('tooltip')).toContainText('Round up to whole workers, minimum one');
        await page.keyboard.press('Escape');
        await expect(spears.locator('..').getByRole('tooltip')).toBeHidden();
        await expect(page.locator('.expeditions .section-description')).toHaveCount(0);
        await expect(page.getByTestId('food-buyables').locator('.section-description')).toHaveCount(0);
        await node(page,'Water').click();
        const jars=page.getByTestId('buyable-jars');
        await expect(jars).toContainText('Earthenware jars: 0/3');
        await expect(jars).toContainText('Tightly woven baskets: 3/3');
        expect((await jars.innerText()).match(/Earthenware jars/g)).toHaveLength(1);
        await node(page,'Energy').click();
        await expect(page.locator('.fire-panel > .section-heading .section-description')).toHaveCount(0);
        await node(page,'Money').click();
        const supplies=page.locator('.supply-row');
        await expect(supplies).toHaveCount(5);
        const food=supplies.filter({has:page.locator('#supply-food')});
        await page.locator('#supply-food input').nth(1).press('Space');
        await expect(food.locator('.supply-status')).toHaveText('Pending 1 / 5');
        await expect(food.locator('.supply-selection')).toHaveText('Selected 2');
        await expect(food.locator('strong')).toHaveText('Food supplies');
        await expect(page.locator('#supply-food').getByRole('checkbox',{name:'Food supplies: 2: set 2',exact:true})).toBeChecked();
        expect(await food.locator('.range-label').evaluate(el=>el.getBoundingClientRect().width)).toBeLessThanOrEqual(1);
        const fund=page.getByRole('button',{name:/^Fund expedition ·/});
        await expect(fund).toContainText('200 Food');
        const selected=await food.locator('#supply-food').boundingBox();
        if(width===1280){
            const row=await food.boundingBox();
            expect(row.height).toBeLessThanOrEqual(60);
            expect(selected.y+selected.height).toBeLessThanOrEqual(row.y+row.height);
        }
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
        await page.locator('#supply-food input').first().press('Space');
        await page.locator('#supply-food input').first().press('Space');
    }
    expect(errors).toEqual([]);
});

test('prestige inventories stay off the page until the Develop action needs help',async({page})=>{
    const errors=await open(page,true);
    await page.evaluate(()=>{gameUI.session.saveState.player.points=new Decimal(60);});
    for(const width of [1280,390,320]){
        await page.setViewportSize({width,height:800});
        for(const name of ['Craft','Organization']){
            await node(page,name).click();
            await page.getByRole('button',{name:'Save',exact:true}).focus();
            await page.mouse.move(0,0);
            const help=page.getByTestId('prestige-preview');
            const tip=help.getByRole('tooltip',{includeHidden:true});
            const action=help.getByRole('button',{name:'Develop '+name,exact:true});
            await expect(tip).toBeHidden();
            await expect(page.locator('.reset-preview')).toHaveCount(0);
            await expect(page.locator('.prestige-box')).not.toContainText('14 gives 2');
            await page.evaluate(()=>scrollTo(0,0));
            const before=await action.boundingBox();
            if(width===1280) expect(before.y+before.height).toBeLessThan(800);
            await action.hover();
            await expect(tip).toBeVisible();
            await expect(tip).toContainText('Restart: Population returns to 5');
            await expect(tip).toContainText('Keep: material knowledge and permanent upgrades');
            const descriptionId=await action.getAttribute('aria-describedby');
            expect(descriptionId).toBe(await tip.getAttribute('id'));
            const bounds=await tip.boundingBox();
            expect(bounds.x).toBeGreaterThanOrEqual(0);
            expect(bounds.x+bounds.width).toBeLessThanOrEqual(width);
            expect(bounds.y).toBeGreaterThanOrEqual(0);
            expect(bounds.y+bounds.height).toBeLessThanOrEqual(800);
            const readingPoint = await tip.evaluate(element => {
                const {left, top, width, height} = element.getBoundingClientRect();
                for (const fraction of [0.5, 0.1, 0.9]) {
                    const x = left + width * fraction, y = top + height * fraction;
                    if (!document.elementFromPoint(x, y)?.closest('button, input, select, textarea, a[href], summary, [role="button"]')) return {x, y};
                }
            });
            expect(readingPoint).toBeDefined();
            await page.mouse.move(readingPoint.x, readingPoint.y);
            await expect(tip).toHaveCSS('pointer-events', 'auto');
            await expect(tip).toBeVisible();
            expect(await action.boundingBox()).toEqual(before);
            await page.mouse.move(0,0);
            await action.focus();await expect(tip).toBeVisible();
            await page.keyboard.press('Escape');await expect(tip).toBeHidden();
            expect(await action.boundingBox()).toEqual(before);
        }
    }
    // An unavailable prestige retains reachable details without enabling the action.
    await page.evaluate(()=>{gameUI.session.saveState.player.points=new Decimal(5);});
    await node(page,'Organization').click();
    const help=page.getByTestId('prestige-preview');
    await expect(help.getByRole('button',{name:'Develop Organization',exact:true})).toBeDisabled();
    await help.focus();await expect(help.getByRole('tooltip')).toBeVisible();
    await page.keyboard.press('Escape');await expect(help.getByRole('tooltip')).toBeHidden();
    expect(errors).toEqual([]);
});

test('game controls and population stay pinned while both panes scroll below them',async({page})=>{
    const errors=await open(page,true);
    for(const width of [1280,320]){
        await page.setViewportSize({width,height:600});
        await node(page,'Food').click();
        await page.evaluate(()=>scrollTo(0,0));
        const header=page.locator('.game-header');
        const before=await header.boundingBox();
        const panes=()=>page.locator('.tree-section, .resource-panel').evaluateAll(rows=>rows.map(el=>el.getBoundingClientRect().top));
        const positions=await panes();
        await page.evaluate(()=>scrollBy(0,260));
        await expect.poll(panes).toEqual(positions.map(y=>y-260));
        expect(await header.boundingBox()).toEqual(before);
        await expect(header.getByTestId('header-work')).toBeInViewport();
        await page.screenshot({path:'test-results/pinned-'+width+'.png'});
        const settings=page.getByRole('button',{name:'Settings',exact:true});
        await settings.click();
        await expect(page.locator('#settings h2')).toBeInViewport();
        expect((await page.locator('#settings').boundingBox()).y).toBeGreaterThanOrEqual(before.height-1);
        await settings.click();
        await node(page,'Money').click();
        await expect(page.locator('#resource-title')).toBeInViewport();
        expect((await page.locator('#resource-title').boundingBox()).y).toBeGreaterThanOrEqual(before.height-1);
    }
    expect(errors).toEqual([]);
});

test('long prestige help leaves Develop clickable through scroll, resize and content changes',async({page})=>{
    const errors=await open(page,true);
    await page.evaluate(()=>{gameUI.session.saveState.player.points=new Decimal(60);});
    await node(page,'Organization').click();
    const help=page.getByTestId('prestige-preview');
    const action=help.getByRole('button',{name:'Develop Organization',exact:true});
    const tip=help.getByRole('tooltip');
    await page.setViewportSize({width:390,height:260});
    await action.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    await action.focus();
    async function checkPlacement(){
        await expect(tip).toBeVisible();
        await expect.poll(()=>help.evaluate(anchor=>{
            const box=anchor.getBoundingClientRect(),popup=anchor.querySelector('[role=tooltip]').getBoundingClientRect();
            return popup.top>=0 && popup.bottom<=innerHeight && popup.left>=0 && popup.right<=innerWidth &&
                (popup.bottom<=box.top-8 || popup.top>=box.bottom+8 || popup.right<=box.left-8 || popup.left>=box.right+8);
        })).toBe(true);
        await expect.poll(()=>action.evaluate(el=>{
            const r=el.getBoundingClientRect();
            return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
        })).toBe(true);
    }
    await checkPlacement();
    expect(await tip.evaluate(el=>el.scrollHeight>el.clientHeight)).toBe(true);
    await tip.evaluate(el=>{el.scrollTop=24;});
    await page.evaluate(()=>window.scrollBy(0,35));
    await checkPlacement();
    expect(await tip.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
    await page.setViewportSize({width:400,height:420});
    await page.evaluate(()=>{gameUI.session.saveState.player.civ.trade.active.retention=3;});
    await expect(tip).toContainText('retention supplies');
    await checkPlacement();
    await action.click({timeout:2000});
    const dialog=page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    expect(errors).toEqual([]);
});

test('prestige reset help opens on touch without activating or moving Develop',async({browser})=>{
    const context=await browser.newContext({viewport:{width:320,height:800},hasTouch:true,isMobile:true});
    try{
        const page=await context.newPage();const errors=await open(page,true);
        for(const name of ['Craft','Organization']){
            await node(page,name).tap();
            const help=page.getByTestId('prestige-preview');
            const action=help.getByRole('button',{name:'Develop '+name,exact:true});
            const toggle=help.getByRole('button',{name:'Help: Develop '+name,exact:true});
            const population=await page.getByTestId('population').textContent();
            await toggle.scrollIntoViewIfNeeded();
            const before=await action.boundingBox();
            await toggle.tap();await expect(help.getByRole('tooltip')).toBeVisible();
            await expect(help.getByRole('tooltip')).toContainText('Keep:');
            expect(await action.boundingBox()).toEqual(before);
            await toggle.tap();await expect(help.getByRole('tooltip')).toBeHidden();
            expect(await page.getByTestId('population').textContent()).toBe(population);
        }
        expect(errors).toEqual([]);
    }finally{await context.close();}
});

test('population row keeps pause reasons in Growth help and retains stable work progress',async({page})=>{
    const errors=await open(page,true);
    const work=page.getByTestId('header-work');
    const bar=work.getByRole('progressbar',{name:'Work progress'});
    const workHelp=work.locator('.help-anchor').first();
    const cancel=work.getByRole('button',{name:'Cancel project',exact:true});
    await expect(page.locator('.masthead [data-testid="header-work"]')).toHaveCount(0);
    await expect(page.locator('.population-banner > [data-testid="header-work"]')).toBeVisible();
    for(const width of [1280,320]) {
        await page.setViewportSize({width,height:800});
        for(const reason of ['Shelter','Food reserves','Water reserves']) {
            await page.evaluate(reason=>{
                const s=gameUI.session,p=s.saveState.player;
                p.shelter.homes=7;p.shelter.points=new Decimal(28);
                p.points=new Decimal(reason==='Shelter'?s.modRules.civilization.summary().housing:20);
                p.food.points=new Decimal(reason==='Food reserves'?1:50);
                p.water.points=new Decimal(reason==='Water reserves'?1:50);
            },reason);
            await expect(page.locator('.population-banner .growth-blocker')).toHaveCount(0);
            const paused=page.locator('.growth-help');
            await expect(paused).toContainText('Growth paused');
            await paused.hover();
            await expect(paused.getByRole('tooltip')).toContainText(reason+' limits growth.');
            await page.keyboard.press('Escape');await page.mouse.move(0,0);
        }
    }
    await page.setViewportSize({width:1280,height:800});
    await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.food.points=new Decimal(50);p.water.points=new Decimal(50);});
    const aligned=await page.evaluate(()=>['.population-banner h1','.growth-overview','[data-testid=worker-ledger]','.header-work'].map(selector=>{const r=document.querySelector(selector).getBoundingClientRect();return {center:r.y+r.height/2,left:r.x,right:r.right};}));
    expect(Math.max(...aligned.map(r=>r.center))-Math.min(...aligned.map(r=>r.center))).toBeLessThanOrEqual(2);
    expect(aligned[3].left).toBeGreaterThan(aligned[2].right);
    await page.evaluate(()=>{gameUI.session.saveState.player.points=new Decimal(20);});
    const geometry=()=>page.evaluate(()=>['.masthead','.masthead nav','.population-banner','.game-layout','.header-work progress'].map(selector=>{
        const {x,y,width,height}=document.querySelector(selector).getBoundingClientRect();return {x,y,width,height};
    }));
    for(const width of [1920,1280,1024,640,390,320]){
        await page.setViewportSize({width,height:800});
        await node(page,'Food').click();await page.evaluate(()=>scrollTo(0,0));
        await expect(cancel).toBeDisabled();
        const idle=await geometry();
        expect(await page.evaluate(()=>gameUI.session.modRules.civilization.startProject('shelter-home'))).toBe(true);
        await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.civ.projectWork=p.civ.projectRequiredWork*.42;});
        await expect(work.locator('.work-overview')).toContainText('42%');
        expect(await bar.evaluate(el=>el.value)).toBeCloseTo(.42);
        expect(await geometry()).toEqual(idle);
        await expect(page.locator('#resource-panel progress[aria-label="Work progress"]')).toHaveCount(0);
        await expect(workHelp.getByRole('tooltip')).toBeHidden();
        await workHelp.focus();
        await expect(workHelp.getByRole('tooltip')).toContainText('Laborer');
        await expect(workHelp.getByRole('tooltip')).toContainText('Canceling loses work and paid resources');
        expect(await geometry()).toEqual(idle);
        await page.keyboard.press('Escape');
        await page.evaluate(()=>{gameUI.session.saveState.player.civ.laborers=0;});
        await workHelp.hover();await expect(workHelp.getByRole('tooltip')).toContainText('Paused: needs Laborers');
        expect(await geometry()).toEqual(idle);
        await cancel.focus();
        await expect(cancel.locator('..').getByRole('tooltip')).toContainText('Work and paid resources are lost');
        await page.keyboard.press('Enter');await page.keyboard.press('Escape');await page.mouse.move(0,0);
        await expect(cancel).toBeDisabled();
        await expect(work.locator('.work-overview')).toContainText('Idle');
        expect(await geometry()).toEqual(idle);
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
        if(width>=1024){expect(idle[0].height).toBeLessThanOrEqual(44);expect(idle[3].y).toBeLessThanOrEqual(96);}
        await page.getByRole('button',{name:'Save',exact:true}).focus();
    }
    await page.setViewportSize({width:1280,height:800});
    const beforeCompletion=await geometry();
    expect(await page.evaluate(()=>gameUI.session.modRules.civilization.startProject('shelter-home'))).toBe(true);
    await node(page,'Energy').click();await expect(bar).toBeVisible();
    await node(page,'Food').click();
    await page.evaluate(()=>{const s=gameUI.session,p=s.saveState.player;p.civ.projectWork=p.civ.projectRequiredWork-1;s.advance(1);});
    await expect(cancel).toBeDisabled();await expect(work.locator('.work-overview')).toContainText('Idle');
    expect(await geometry()).toEqual(beforeCompletion);
    const growth=page.locator('.growth-help');
    await growth.focus();await expect(growth.getByRole('tooltip')).toContainText('Abundance:');
    await page.keyboard.press('Escape');await expect(growth.getByRole('tooltip')).toBeHidden();
    await expect(page.locator('.population-banner details')).toHaveCount(0);
    expect(errors).toEqual([]);
});

test('header work and growth details open on touch without moving the bars',async({browser})=>{
    const context=await browser.newContext({viewport:{width:320,height:800},hasTouch:true,isMobile:true});
    const page=await context.newPage();const errors=await open(page,true);
    await page.evaluate(()=>{const s=gameUI.session,p=s.saveState.player;s.modRules.civilization.startProject('shelter-home');p.civ.projectWork=p.civ.projectRequiredWork*.42;});
    for(const [label,content] of [['Work progress','Laborer'],['Growth','Abundance:']]){
        const help=page.getByRole('button',{name:'Help: '+label,exact:true});
        const wrapper=help.locator('..');const bar=wrapper.getByRole('progressbar');
        const before=await bar.boundingBox();await help.tap();
        await expect(wrapper.getByRole('tooltip')).toContainText(content);
        expect(await bar.boundingBox()).toEqual(before);
        const tip=await wrapper.getByRole('tooltip').boundingBox();expect(tip.x).toBeGreaterThanOrEqual(0);expect(tip.x+tip.width).toBeLessThanOrEqual(320);
        await help.tap();await expect(wrapper.getByRole('tooltip')).toBeHidden();
    }
    await expect(page.getByTestId('header-work').getByRole('button',{name:'Cancel project',exact:true})).toBeInViewport({ratio:1});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    expect(errors).toEqual([]);await context.close();
});

test('desktop expeditions align repeat controls with stats and dispatch without redundant copy',async({page})=>{
    const errors=await open(page,true);
    for(const width of [1024,1280,1920]){
        await page.setViewportSize({width,height:800});
        for(const overseers of [1,5]){
            await page.evaluate(overseers=>{
                const p=gameUI.session.saveState.player;
                p.points=new Decimal(50);p.civ.overseers.food=overseers;
                p.food.routes.gather=3;p.food.routes.hunt=3;

            },overseers);
            const rows=page.locator('.expeditions .action-row').filter({has:page.locator('.action-stats')});
            for(const row of await rows.all()){
                const placement=await row.evaluate(el=>{
                    const selectors=['h4','.action-stats','.route-controls','.action-controls button'];
                    return selectors.map(selector=>{const r=el.querySelector(selector).getBoundingClientRect();return {x:r.x,right:r.right,center:r.y+r.height/2};});
                });
                expect(Math.max(...placement.map(r=>r.center))-Math.min(...placement.map(r=>r.center))).toBeLessThanOrEqual(2);
                for(let i=1;i<placement.length;i++)expect(placement[i].x).toBeGreaterThanOrEqual(placement[i-1].right);
                await expect(row.locator('.action-stats')).not.toContainText('cooked');
                for(const label of await row.locator('.range-label').all())expect(await label.evaluate(el=>el.getBoundingClientRect().width)).toBeLessThanOrEqual(1);
            }
            const repeat=page.locator('#repeat-gather');
            if(overseers===1){await repeat.locator('input[value="2"]').press('Space');await expect(repeat.getByRole('checkbox',{checked:true})).toHaveCount(2);await repeat.locator('input[value="1"]').press('Space');await repeat.locator('input[value="1"]').press('Space');}
            else {const slider=repeat.getByRole('slider',{name:/Gather repeats remaining/});await slider.focus();await page.keyboard.press('End');await expect(slider).toHaveValue('25');await expect(repeat.locator('..').locator('.repeat-count')).toHaveText('25/25');await page.keyboard.press('Home');}
            await page.keyboard.press('Escape');
        }
        const gatherRow=page.locator('.action-row').filter({has:page.getByRole('heading',{name:/^Gather/})});
        const idleHeight=(await gatherRow.boundingBox()).height;
        await page.getByRole('button',{name:'Send Gather',exact:true}).click();
        await expect(gatherRow.getByRole('progressbar')).toBeVisible();
        expect((await gatherRow.boundingBox()).height).toBe(idleHeight);
        await page.getByRole('button',{name:'Recall Gather',exact:true}).click();
        await page.keyboard.press('Escape');await page.mouse.move(0,0);
        await page.evaluate(()=>scrollTo(0,0));
        await page.screenshot({path:'test-results/expedition-row-'+width+'.png'});
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    }
    expect(errors).toEqual([]);
});

test('resource panes retain clear section headers and brief orientation at desktop and narrow widths',async({page})=>{
    const errors=await open(page,true);
    await page.evaluate(()=>{
        const p=gameUI.session.saveState.player;
        for(const id of ['clay','copper','farming'])p.civ.improvements[id]=true;
    });
    for(const width of [1280,390,320]){
        await page.setViewportSize({width,height:844});
        for(const name of ['Food','Water','Shelter','Craft','Organization','Energy']){
            await node(page,name).click();
            await expect(page.locator('.resource-description')).toBeVisible();
            expect((await page.locator('.resource-description').textContent()).length).toBeLessThanOrEqual(90);
            expect(await page.locator('.resource-description').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(14);
            expect(await page.locator('#resource-title').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThan(20);
            const purposeFits=await page.locator('.section-description').evaluateAll(rows=>rows.every(el=>el.textContent.length<=90&&el.getBoundingClientRect().height<=parseFloat(getComputedStyle(el).lineHeight)*2+1));
            expect(purposeFits).toBe(true);
            expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
            const purchases=await page.locator('.project-button').evaluateAll(buttons=>buttons.map(el=>{
                const r=el.getBoundingClientRect();
                return {name:el.textContent,height:r.height,radius:getComputedStyle(el).borderRadius,
                    upgrade:el.classList.contains('upg'),fits:el.scrollHeight<=el.clientHeight&&el.scrollWidth<=el.clientWidth&&[...el.children].every(child=>{const c=child.getBoundingClientRect();return c.top>=r.top&&c.bottom<=r.bottom;})};
            }));
            for(const purchase of purchases){
                expect(purchase.height,purchase.name).toBe(200);
                expect(purchase.fits,purchase.name).toBe(true);
                expect(purchase.radius,purchase.name).toBe(purchase.upgrade?'0px':'25%');
            }
            if(name==='Food'){
                await expect(page.getByRole('heading',{name:'Expeditions',exact:true})).toBeVisible();
                await expect(page.locator('.work-orders')).toHaveCount(0);
                const planner=page.locator('.expeditions #overseer-workers-food');
                await expect(planner).toBeVisible();
                expect(await planner.evaluate(el=>el.getBoundingClientRect().bottom<=document.querySelector('.expeditions .action-row').getBoundingClientRect().top)).toBe(true);
            }
            if(['Food','Shelter','Craft','Energy'].includes(name)){
                await page.evaluate(()=>scrollTo(0,0));
                await page.screenshot({path:'test-results/clarity-'+name+'-'+width+'.png',fullPage:true});
            }
        }
    }
    expect(errors).toEqual([]);
});

test('square upgrades and rounded buyables share one height and retain base state colors',async({page})=>{
    const errors=await open(page,true);
    await page.evaluate(()=>{
        const p=gameUI.session.saveState.player;
        p.civ.improvements.crafting=false;p.craft.points=new Decimal(10);
    });
    await node(page,'Craft').click();
    const upgrade=page.getByTestId('material-crafting').locator('.material-unlock');
    await expect(upgrade).toHaveClass(/upg/);await upgrade.press('Enter');
    await expect(upgrade).toHaveClass(/bought/);
    const comparison=await upgrade.evaluate(el=>{
        const reference=document.createElement('button');reference.className='upg bought';document.body.append(reference);
        const actual=getComputedStyle(el),base=getComputedStyle(reference);
        const result={radius:actual.borderRadius,baseRadius:base.borderRadius,border:actual.borderWidth,baseBorder:base.borderWidth,owned:actual.backgroundColor,baseOwned:base.backgroundColor};
        reference.remove();return result;
    });
    expect(comparison.radius).toBe('0px');expect(comparison.border).toBe(comparison.baseBorder);
    await expect(upgrade).toHaveCSS('background-color',comparison.baseOwned);
    await expect(page.getByTestId('material-clay').locator('.material-unlock')).toHaveCSS('background-color','rgb(191, 143, 143)');
    const upgradeSize=await upgrade.boundingBox();
    await page.screenshot({path:'test-results/base-upgrades-1280.png'});
    await node(page,'Shelter').click();
    const buyable=page.getByRole('button',{name:/^Build a thatched hut/});
    await expect(buyable).toHaveClass(/buyable/);await expect(buyable).toHaveCSS('border-radius',comparison.baseRadius);
    const buyableSize=await buyable.boundingBox();expect(buyableSize.width).toBeGreaterThan(upgradeSize.width);expect(buyableSize.height).toBe(upgradeSize.height);
    for(const width of [1280,768,390,320]){
        await page.setViewportSize({width,height:800});
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
        expect(await page.locator('.project-button').evaluateAll(buttons=>buttons.every(el=>el.scrollHeight<=el.clientHeight&&el.scrollWidth<=el.clientWidth))).toBe(true);
        await page.screenshot({path:'test-results/base-buyables-'+width+'.png',fullPage:true});
    }
    expect(errors).toEqual([]);
});

test('desktop keeps all population status in one compact row and primary actions in view',async({page})=>{
    const errors=await open(page,true);
    for(const viewport of [{width:1280,height:720},{width:1280,height:800},{width:1920,height:1080}]){
        await page.setViewportSize(viewport);
        for(const shortage of [false,true]){
            await page.evaluate(shortage=>{
                const p=gameUI.session.saveState.player;
                p.points=new Decimal(shortage?1:20);p.food.points=new Decimal(shortage?0:50);
                gameUI.session.derivedState.updateTemp();
            },shortage);
            await node(page,'Food').click();await page.evaluate(()=>scrollTo(0,0));
            const geometry=await page.evaluate(()=>{
                const bounds=s=>document.querySelector(s).getBoundingClientRect();
                const row=bounds('.population-banner');
                return {populationHeight:row.height,mastheadHeight:bounds('.masthead').height,
                    gameTop:bounds('.game-layout').top,overflow:document.documentElement.scrollWidth>innerWidth,
                    rowChildren:[...document.querySelector('.population-banner').children].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return r.top>=row.top&&r.bottom<=row.bottom;})};
            });
            expect(geometry.populationHeight).toBeLessThanOrEqual(40);
            expect(geometry.mastheadHeight).toBeLessThanOrEqual(44);
            expect(geometry.gameTop).toBeLessThanOrEqual(96);
            expect(geometry.overflow).toBe(false);
            expect(geometry.rowChildren.every(Boolean)).toBe(true);
            await expect(page.getByRole('button',{name:'Send Gather',exact:true})).toBeInViewport({ratio:1});
            await node(page,'Shelter').click();await page.evaluate(()=>scrollTo(0,0));
            await expect(page.getByRole('button',{name:/^Build a thatched hut/})).toBeInViewport({ratio:1});
        }
        await page.evaluate(()=>{gameUI.session.saveState.player.points=new Decimal(20);});
        await node(page,'Craft').click();
        expect((await page.getByRole('button',{name:'Develop Craft',exact:true}).boundingBox()).height).toBeLessThanOrEqual(40);
    }
    expect(errors).toEqual([]);
});

test('save success and storage failure reuse the header without shifting gameplay',async({page})=>{
    const errors=await open(page);
    const top=()=>page.locator('.game-layout').evaluate(e=>e.getBoundingClientRect().top);
    const before=await top();
    await page.getByRole('button',{name:'Save',exact:true}).click();
    await expect(page.locator('#save-status')).toHaveText('Saved');
    expect(await top()).toBe(before);
    const original=await page.evaluate(()=>localStorage.getItem('civ-prestige-tree'));
    await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('Denied','SecurityError');};});
    await page.getByRole('button',{name:'Save',exact:true}).click();
    await expect(page.locator('#save-status')).toHaveText('Unsaved');
    await page.getByLabel('Save status',{exact:true}).focus();
    await expect(page.getByRole('tooltip').filter({hasText:'unsaved'})).toBeVisible();
    expect(await top()).toBe(before);
    expect(await page.evaluate(()=>localStorage.getItem('civ-prestige-tree'))).toBe(original);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('tooltip')).toBeHidden();
    expect(errors).toEqual([]);
});

test('disabled worker help and Recall warning stay out of flow without displacing controls',async({page})=>{
    const errors=await open(page);
    await page.evaluate(()=>{gameUI.session.modRules.civilization.setWaterWorkers(2);gameUI.session.modRules.civilization.dispatch('gather');});
    await node(page,'Water').click();
    const button=page.getByRole('button',{name:'Collect water',exact:true});
    const row=page.locator('.action-row').first();
    for(const width of [1280,390,320]){
        await page.setViewportSize({width,height:844});
        await page.getByRole('button',{name:'Save',exact:true}).focus();
        await page.evaluate(()=>{gameUI.session.saveState.player.points=new Decimal(5);});
        const before={button:await button.boundingBox(),stats:await row.locator('.action-stats').boundingBox()};
        await page.evaluate(()=>{gameUI.session.saveState.player.points=new Decimal(2);});
        await expect(button).toBeDisabled();
        const help=row.locator('.action-controls .help-anchor');
        await help.hover();
        await expect(page.getByRole('tooltip').filter({hasText:'Requires 2 free workers'})).toBeVisible();
        await page.keyboard.press('Escape');
        await help.focus();
        await expect(page.getByRole('tooltip').filter({hasText:'Requires 2 free workers'})).toBeVisible();
        await expect(row.locator('.current-blocker')).toHaveCount(0);
        const during={button:await button.boundingBox(),stats:await row.locator('.action-stats').boundingBox()};
        expect(during).toEqual(before);
        await page.keyboard.press('Escape');
        await page.evaluate(()=>{gameUI.session.saveState.player.points=new Decimal(5);});
        await expect(button).toBeEnabled();
        await expect(page.getByRole('tooltip')).toBeHidden();
        expect({button:await button.boundingBox(),stats:await row.locator('.action-stats').boundingBox()}).toEqual(before);
    }
    await button.click();
    const recall=page.getByRole('button',{name:'Recall Collect water',exact:true});
    await recall.focus();
    await expect(page.getByRole('tooltip').filter({hasText:'forfeits the unfinished yield'})).toBeVisible();
    await expect(row.locator('.current-blocker')).toHaveCount(0);
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.actions.water.remaining)).toBeGreaterThan(0);
    expect(errors).toEqual([]);
});

test('repeat help is attached, dismissible and does not change the finite-queue command',async({page})=>{
    const errors=await open(page,true);await node(page,'Shelter').click();
    const slider=page.locator('#repeat-huts input[value="5"]');
    const before=await page.locator('.game-layout').evaluate(e=>e.getBoundingClientRect().top);
    await slider.focus();
    await expect(page.getByRole('tooltip').filter({hasText:'0 stops new huts'})).toBeVisible();
    expect(await page.locator('.game-layout').evaluate(e=>e.getBoundingClientRect().top)).toBe(before);
    await page.keyboard.press('Escape');await expect(page.getByRole('tooltip')).toBeHidden();
    await page.keyboard.press('Space');await expect(page.locator('#repeat-huts').getByRole('checkbox',{checked:true})).toHaveCount(5);
    await page.evaluate(()=>gameUI.session.advance(1));
    await expect(page.locator('#repeat-huts').getByRole('checkbox',{checked:true})).toHaveCount(4);
    await page.locator('#repeat-huts input[value="1"]').press('Space');await page.locator('#repeat-huts input[value="1"]').press('Space');await expect(page.locator('#repeat-huts').getByRole('checkbox',{checked:true})).toHaveCount(0);
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.project)).toBe('shelter-home');
    expect(errors).toEqual([]);
});

test('touch help and narrow reflow preserve controls without accidental orders',async({browser})=>{
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    try{
        const page=await context.newPage();const errors=await open(page,true);
        await node(page,'Shelter').tap();
        await page.getByRole('button',{name:'Help: Hut repeats',exact:true}).tap();
        await expect(page.getByRole('tooltip').filter({hasText:'0 stops new huts'})).toBeVisible();
        expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.hutRepeat)).toBe(0);
        expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.project)).toBe('');
        for(const width of [390,320]){
            await page.setViewportSize({width,height:844});
            expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
            await expect(page.locator('#repeat-huts').getByRole('checkbox').first()).toBeVisible();
            await expect(page.getByRole('button',{name:/^Build a thatched hut/})).toBeVisible();
        }
        await page.evaluate(()=>{
            const p=gameUI.session.saveState.player;
            p.organization.points=new Decimal(20);p.civ.councilScale=2;
            p.civ.overseers.food=8;p.civ.actions.gather.repeat=40;
        });
        await node(page,'Organization').tap();
        await page.locator('#worker-scale input[value="1"]').tap();
        await page.keyboard.press('Escape');
        await page.getByRole('button',{name:'Help: Worker scale',exact:true}).tap();
        await expect(page.getByRole('tooltip').filter({hasText:'Current effect: 1.5×'})).toBeVisible();
        expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.councilScale)).toBe(1);
        await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.points=new Decimal(2);p.civ.actions.gather.repeat=0;p.civ.overseers.food=1;});
        await node(page,'Food').tap();
        await expect(page.getByRole('button',{name:'Send Hunt',exact:true})).toBeDisabled();
        await page.getByRole('button',{name:'Help: Send Hunt',exact:true}).tap();
        await expect(page.getByRole('tooltip').filter({hasText:'Requires 3 free workers'})).toBeVisible();
        expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.actions.hunt.remaining)).toBe(0);
        await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.points=new Decimal(5);gameUI.session.modRules.civilization.setWaterWorkers(2);gameUI.session.modRules.civilization.dispatch('gather');});
        await node(page,'Water').tap();
        const water=page.getByRole('button',{name:'Collect water',exact:true});
        await water.scrollIntoViewIfNeeded();
        const before=await water.boundingBox();
        await page.evaluate(()=>gameUI.session.saveState.player.points=new Decimal(2));
        await expect(water).toBeDisabled();expect(await water.boundingBox()).toEqual(before);
        await page.getByRole('button',{name:'Help: Collect water',exact:true}).tap();
        await expect(page.getByRole('tooltip').filter({hasText:'Requires 2 free workers'})).toBeVisible();
        expect(await water.boundingBox()).toEqual(before);
        expect(errors).toEqual([]);
    }finally{await context.close();}
});

test('Energy and Council reuse compact rows and rejected staffing never moves controls',async({page})=>{
    const errors=await open(page,true);
    await page.evaluate(()=>{
        const p=gameUI.session.saveState.player;
        p.organization.total=new Decimal(9);p.organization.points=p.organization.best=new Decimal(8);
        p.organization.points=new Decimal(20);p.points=new Decimal(50);
    });
    await node(page,'Energy').click();
    await expect(page.getByTestId('council-panel').locator('p')).toHaveCount(0);
    await expect(page.getByTestId('fire-panel').locator('.small-note')).toHaveCount(0);
    const bounds=async()=>{
        await page.evaluate(()=>scrollTo(0,0));
        return page.evaluate(()=>['.population-banner','#resource-title','#worker-scale','#fire-tenders','#cooks'].map(selector=>{
            const element=document.querySelector(selector);if(!element)return null;
            const {x,y,width,height}=element.getBoundingClientRect();
            return {x,y,width,height};
        }));
    };
    for(const width of [1280,390,320]){
        await page.setViewportSize({width,height:844});
        await page.evaluate(()=>{
            const p=gameUI.session.saveState.player;
            p.points=new Decimal(50);p.civ.councilScale=2;
            p.civ.overseers.food=8;p.civ.actions.gather.repeat=40;
        });
        await node(page,'Organization').click();
        const before=await bounds();
        await page.locator('#worker-scale input[value="1"]').press('Space');
        expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.actions.gather.repeat)).toBe(35);
        await expect(page.getByRole('tooltip').filter({hasText:'Current effect: 1.5×'})).toBeVisible();
        expect(await bounds()).toEqual(before);
        await page.keyboard.press('Escape');
        await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.civ.actions.gather.repeat=0;p.civ.overseers.food=1;});
        await page.locator('#worker-scale input[value="1"]').press('Space');
        await expect(page.locator('#worker-scale input:checked')).toHaveCount(0);
        expect(await bounds()).toEqual(before);
        await node(page,'Energy').click();
        for(const [id,key] of [['fire-tenders','fireTenders'],['cooks','cooks']]){
            await page.evaluate(()=>{const p=gameUI.session.saveState.player;p.points=new Decimal(2);p.civ.councilScale=0;p.civ.fireTenders=0;p.civ.cooks=0;});
            const initial=await bounds();
            await page.locator('#'+id+' input[value="5"]').press('Space');
            await expect(page.locator('#'+id).locator('input:checked')).toHaveCount(0);
            const feedback=page.locator('#'+id).locator('..').locator('..').locator('.control-feedback').filter({hasText:'Needs free workers'});
            await expect(feedback).toBeVisible();
            expect(await bounds()).toEqual(initial);
            await page.evaluate(()=>gameUI.session.saveState.player.points=new Decimal(50));
            // A population change can reflow real header facts on narrow screens.
            // Compare feedback clearing against that state, not the old population.
            const recovery=await bounds();
            await page.locator('#'+id+' input[value="1"]').press('Space');
            expect(await page.evaluate(key=>gameUI.session.saveState.player.civ[key],key)).toBe(1);
            expect(await bounds()).toEqual(recovery);
        }
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    }
    expect(errors).toEqual([]);
});

test('worker task names and details keep a minimum gap at every responsive breakpoint',async({page})=>{
    const errors=await open(page,true);
    await page.evaluate(()=>{
        const p=gameUI.session.saveState.player;
        p.food.routes.gather=3;p.food.routes.hunt=3;

    });
    for(const width of [1920,1280,1150,1024,901,900,640,390,320]){
        await page.setViewportSize({width,height:900});
        for(const resource of ['Water','Food']){
            await node(page,resource).click();
            const rows=page.locator('.expeditions .action-row').filter({has:page.locator('.action-stats')});
            for(const row of await rows.all()){
                const boxes=await row.evaluate(el=>{
                    const textBox=selector=>{
                        const range=document.createRange();range.selectNodeContents(el.querySelector(selector));
                        const r=range.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom};
                    };
                    const action=el.querySelector('.action-controls').getBoundingClientRect();
                    return [textBox('h4'),textBox('.action-stats'),{left:action.left,right:action.right,top:action.top,bottom:action.bottom}];
                });
                for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
                    const a=boxes[i],b=boxes[j];
                    const horizontalGap=Math.max(b.left-a.right,a.left-b.right);
                    const verticalGap=Math.max(b.top-a.bottom,a.top-b.bottom);
                    expect(horizontalGap>=12-0.5||verticalGap>=8-0.5,`${resource} at ${width}px: ${JSON.stringify({a,b})}`).toBe(true);
                }
            }
            expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
            if(resource==='Water'&&[1280,1024,320].includes(width))await page.screenshot({path:`test-results/task-spacing-${width}.png`,fullPage:true});
        }
    }
    expect(errors).toEqual([]);
});

test('an open tooltip leaves a different button clickable when their bounds overlap', async ({page}) => {
    await page.setViewportSize({width: 390, height: 650});
    await open(page, true);
    await node(page, 'Organization').click();
    const trigger = page.getByTestId('prestige-preview');
    await trigger.focus();
    const tip = page.getByTestId('prestige-preview').getByRole('tooltip');
    await expect(tip).toBeVisible();
    const settings = page.getByRole('button', {name: 'Settings', exact: true});
    const center = await settings.evaluate(button => {
        const bounds = button.getBoundingClientRect();
        return {x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2};
    });
    // Force the overlap so the click-through contract is independent of page layout.
    await tip.evaluate((element, point) => {
        element.style.setProperty('left', point.x - 12 + 'px', 'important');
        element.style.setProperty('top', point.y - 12 + 'px', 'important');
    }, center);
    await page.mouse.move(center.x, center.y);
    await page.mouse.click(center.x, center.y);
    await expect(page.locator('#settings h2')).toBeVisible();
});

test('Craft prestige help caps its height and scrolls independently with keyboard and wheel', async ({page}) => {
    await page.setViewportSize({width:1280,height:800});
    const errors=await open(page,true);
    await node(page,'Craft').click();
    const help=page.getByTestId('prestige-preview'), tip=help.getByRole('tooltip');
    const button=help.getByRole('button',{name:'Develop Craft',exact:true});
    await button.focus();
    await expect(tip).toBeVisible();
    const box=await tip.boundingBox();
    expect(box.height).toBeLessThanOrEqual(320);
    expect(await tip.evaluate(el=>el.scrollHeight>el.clientHeight)).toBe(true);
    const y=await page.evaluate(()=>scrollY);
    await button.press('End');
    await expect.poll(()=>tip.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(2);
    await button.press('Home');
    await expect.poll(()=>tip.evaluate(el=>el.scrollTop)).toBe(0);
    await tip.hover();
    await page.mouse.wheel(0,1800);
    await expect.poll(()=>tip.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThan(2);
    expect(await page.evaluate(()=>scrollY)).toBe(y);
    await button.press('Escape');
    await expect(tip).toBeHidden();
    expect(errors).toEqual([]);
});

test('Craft help accepts touch scrolling without scrolling the page', async ({browser}) => {
    const context=await browser.newContext({viewport:{width:320,height:740},hasTouch:true,isMobile:true});
    try {
        const page=await context.newPage(), errors=await open(page,true);
        await node(page,'Craft').tap();
        const help=page.getByTestId('prestige-preview'), tip=help.getByRole('tooltip');
        await help.getByRole('button',{name:'Help: Develop Craft',exact:true}).tap();
        await expect(tip).toBeVisible();
        const box=await tip.boundingBox(), y=await page.evaluate(()=>scrollY);
        expect(box.height).toBeLessThanOrEqual(320);
        expect(box.y+box.height).toBeLessThanOrEqual(740);
        const session=await context.newCDPSession(page);
        const swipe=(type,fraction)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[
            {x:box.x+box.width/2,y:box.y+box.height*fraction}
        ]});
        await swipe('touchStart',.9);
        for(const fraction of [.75,.5,.25,.1]) await swipe('touchMove',fraction);
        await swipe('touchEnd');
        await expect.poll(()=>tip.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
        expect(await page.evaluate(()=>scrollY)).toBe(y);
        expect(errors).toEqual([]);
    } finally {await context.close();}
});
