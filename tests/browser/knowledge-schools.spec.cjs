const {test,expect}=require('@playwright/test');
const {installPausedClock}=require('../support/paused-clock.cjs');

for (const width of [1280,390,320]) test('Knowledge in school panels at '+width,async({page})=>{
    await page.setViewportSize({width,height:900});
    await installPausedClock(page);
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player,r=s.modRules.civilization;
        s.runtimeServices.gameRuntime.stop();
        p.organization.points=new Decimal(20);
        p.money.points=new Decimal(30000);
        r.foundSchool('school');
        for(const id of ['math','writing','science']){
            p.civ.school[id].knowledge=30;
        }
        p.civ.improvements.gravity=true;
        p.water.points=new Decimal(40);
    });
    const choose=name=>page.getByRole('button',{name,exact:true}).click();
    const check=async()=>{
        await expect(page.locator('.knowledge')).toBeVisible();
        expect(await page.locator('.knowledge').evaluate(panel=>
            panel.getBoundingClientRect().right<=innerWidth &&
            [...panel.querySelectorAll('button')].every(el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1))).toBe(true);
    };
    await choose('Writing');
    await check();
    await page.locator('#scroll-2 input').click();
    await page.locator('#scroll-3 input').click();
    const compose=page.locator('.composer .project-button');
    await expect(compose).toContainText('Bridges, Mills and Aqueducts');
    await compose.click();
    await expect(compose).toBeDisabled();
    await expect(page.locator('.school-balances')).toContainText('10 Written Knowledge');
    await choose('Equip Bridges, Mills and Aqueducts');
    await check();
    await choose('Math');
    await check();
    const toggle=page.getByRole('button',{name:'Arithmetic withdrawal mode'});
    await expect(toggle).toHaveText('+');
    await expect(page.locator('.math-next')).toContainText('Geometry');
    await expect(page.locator('.math-ledger')).not.toContainText('Spent');
    const fraction=page.getByRole('button',{name:'Arithmetic · 25% · Invest 7 Knowledge',exact:true});
    await fraction.hover();
    await expect(page.locator('.math-quote')).toContainText('Invest 7 · 0 → 7');
    await fraction.press('Enter');
    await expect(page.locator('.math-stats strong').first()).toHaveText('+7%');
    await choose('Arithmetic · All · Invest 23 Knowledge');
    await expect(page.locator('.math-stats')).toContainText('Base yield per expedition');
    await toggle.click();
    await expect(toggle).toHaveText('−');
    await choose('Arithmetic · 50% · Withdraw 15 Knowledge');
    await expect(page.locator('.math-stats')).not.toContainText('Base yield per expedition');
    await expect(page.locator('.math-next')).toContainText('Statistics');
    await expect(page.locator('.math-next')).toContainText('15 / 50 invested');
    await choose('Geometry · All · Invest 15 Knowledge');
    await expect(page.locator('.math-ledger')).toContainText('30Invested');
    await expect(page.locator('.math-shares .toggle')).toHaveText(['−','+','+']);
    await check();
    await page.locator('.math-disciplines').screenshot({path:'test-results/math-'+width+'.png'});
    await choose('Science');
    await check();
    await expect(page.locator('.knowledge .milestone')).toHaveCount(5);
    await expect(page.locator('.research-dots i')).toHaveCount(5);
    await expect(page.getByText(/Animal Husbandry/)).toHaveCount(0);
    await expect(page.getByText('Complete Winter festival',{exact:true})).toBeVisible();
    await page.evaluate(()=>{gameUI.session.saveState.player.civ.school.study=10;});
    await expect(page.locator('.knowledge .undiscovered')).toHaveCount(0);
    await expect(page.getByText(/Brew Beer from Grain/)).toHaveCount(0);
    await check();
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player;
        Object.assign(p.civ.school.science.progress,{grain:100000,meat:50000,fuel:1000,fire:5000});
        s.advance(1);
    });
    await expect(page.locator('.knowledge .milestoneDone')).toHaveCount(3);
    await expect(page.locator('.research-dots i')).toHaveCount(9);
    await expect(page.getByText(/Animal Husbandry/)).toBeVisible();
    await expect(page.locator('.discoveries article strong').filter({hasText:/^Baking/})).toHaveCount(0);
    const foodScience = page.locator('.research-family').filter({hasText:'Food Science'});
    await expect(foodScience.locator('article')).toHaveCount(3);
    expect(await foodScience.locator('article').evaluateAll(rows =>
        rows.map(row => row.style.getPropertyValue('--depth')))).toEqual(['0','1','1']);
    await page.getByLabel('Hide earned').check();
    await expect(page.locator('.knowledge .milestoneDone')).toHaveCount(0);
    await page.getByLabel('Hide earned').uncheck();
    await page.getByRole('button',{name:/Agriculture/}).click();
    await expect(page.getByText('Seed Selection',{exact:false}).first()).toHaveCount(0);
    await page.getByRole('button',{name:/Agriculture/}).click();
    await page.evaluate(()=>{
        const s=gameUI.session;
        Object.assign(s.saveState.player.civ.school.science.progress,
            {grain:250000,flour:250000,fuel:5000,fire:15000,construction:100});
        s.advance(1);
    });
    const fermentation=foodScience.locator('article').filter({hasText:'Brew Beer from Grain'});
    await expect(fermentation).toContainText('Wine from Berries');
    await expect(fermentation).toContainText('Leavened bread');
    await expect(fermentation).toContainText('250,000');
    await check();
    await page.locator('.discoveries').screenshot({path:'test-results/discoveries-'+width+'.png'});
    await page.evaluate(()=>gameUI.commands.save());
    await page.reload();
    await expect(fermentation).toContainText('Fermentation');
    await page.evaluate(()=>{ gameUI.session.saveState.player.civ.school.study = 125; });
    const glazing = page.locator('.discoveries article').filter({hasText:'Glazing'});
    await expect(glazing).toContainText('Doubles the bonuses from High-temperature firing.');
    await expect(glazing.locator('strong').last()).toHaveText('High-temperature firing');
    await choose('Writing');
    await expect(page.getByRole('button',{name:'Unequip Bridges, Mills and Aqueducts'})).toBeVisible();
});

test('Civic Charter keeps three Organization through prestige, reload and unequip',async({page})=>{
    await page.setViewportSize({width:320,height:850});
    await installPausedClock(page);
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player;
        s.runtimeServices.gameRuntime.stop();
        p.organization.points=new Decimal(20);
        p.money.points=new Decimal(10000);
        s.modRules.civilization.foundSchool('school');
        p.civ.school.writing.knowledge=20;
        p.civ.school.study=1;
    });
    const choose=name=>page.getByRole('button',{name,exact:true}).click();
    await choose('Writing');
    await page.locator('#scroll-1 input').click();
    await page.locator('#scroll-4 input').click();
    const compose=page.locator('.composer .project-button');
    await expect(compose).toContainText('Articles of the Free Guilds');
    await expect(compose).toContainText('Keep 3 Organization');
    await expect(compose).not.toContainText('additional Organization milestones');
    await expect(compose).toContainText('Keep Communal labor milestone and related upgrades');
    expect(await compose.evaluate(b=>b.scrollHeight<=b.clientHeight)).toBe(true);
    await compose.click();
    await choose('Equip Articles of the Free Guilds');
    page.once('dialog',dialog=>dialog.dismiss());
    await choose('Tier 4 prestige +1 Written Knowledge');
    await expect(page.locator('.school-balances')).toContainText('1 Study');
    page.once('dialog',async dialog=>{
        expect(dialog.message()).toContain('3 Organization');
        await dialog.accept();
    });
    await choose('Tier 4 prestige +1 Written Knowledge');
    await page.evaluate(()=>gameUI.commands.save());
    await page.reload();
    await expect(page.getByRole('button',{name:'Unequip Articles of the Free Guilds'})).toBeVisible();
    await page.getByRole('button',{name:/^Organization,/}).click();
    await expect(page.locator('.organization-milestones h3')).toContainText('3 Organization held');
    await expect(page.locator('.organization-milestones .milestoneDone')).toHaveCount(4);
    await choose('Writing');
    await choose('Unequip Articles of the Free Guilds');
    await page.getByRole('button',{name:/^Organization,/}).click();
    await expect(page.locator('.organization-milestones .milestoneDone')).toHaveCount(4);
});

for(const width of [320,390,1280])test('Writing late components and Keep preview at '+width,async({page})=>{
    await page.setViewportSize({width,height:900});
    await installPausedClock(page);
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player,r=s.modRules.civilization;
        s.runtimeServices.gameRuntime.stop();
        p.organization.points=new Decimal(20);
        p.money.points=new Decimal(10000);
        r.foundSchool('school');
        p.civ.school.writing.knowledge=140;
        p.civ.school.study=1;
        Object.assign(p.civ.improvements,{crafting:true,clay:true,copper:true});
        Object.assign(p.civ.equipment,{pipes:3,copperPipes:2,bricks:2,roofs:3});
        p.shelter.homes=8;
        p.shelter.points=new Decimal(39);
        for(const id of ['01','02','05','06','07','17'])r.composeScroll(id);
    });
    await page.getByRole('button',{name:'Writing',exact:true}).click();
    await expect(page.locator('.composer input')).toHaveCount(9);
    await expect(page.getByText('Solar Calendar unlocks Seasonal Rites')).toBeVisible();
    await page.evaluate(()=>{
        const science=gameUI.session.saveState.player.civ.school.science;
        science.knowledge=30;
        science.earned.solar=true;
    });
    await expect(page.locator('#scroll-9 input')).toBeVisible();
    const button=page.locator('.composer button');
    for(const id of ['02','24','04','68','48','89','78']){
        while(await page.locator('.composer input:checked').count())await page.locator('.composer input:checked').first().press('Space');
        for(const key of id)await page.locator('#scroll-'+key+' input').press('Space');
        expect(await button.evaluate(el=>el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1)).toBe(true);
    }
    await expect(button).toContainText('Copper working');
    await button.click();
    await page.getByRole('button',{name:'Equip On Kilncraft and Coppersmithing'}).click();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    page.once('dialog',async d=>{
        const message=d.message();
        await d.accept();
        expect(message).toContain('Copper pipes 0 → 1');
        expect(message).not.toContain('undefined');
    });
    await page.locator('.prestige-button').click();
    await page.evaluate(()=>gameUI.commands.save());
    await page.reload();
    await expect(page.getByRole('button',{name:'Unequip On Kilncraft and Coppersmithing'})).toBeVisible();
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.equipment.copperPipes)).toBe(1);
});

test('Fermentation switches between Beer and Wine before Baking', async ({page}) => {
    await page.setViewportSize({width:320,height:900});
    await installPausedClock(page);
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player,r=s.modRules.civilization;
        s.runtimeServices.gameRuntime.stop();
        p.organization.points=new Decimal(20);
        p.money.points=new Decimal(30000);
        r.foundSchool('school');
        p.civ.school.science.knowledge=10;
        Object.assign(p.civ.school.science.progress,{meat:50000,fuel:1000,water:250000});
        s.advance(1);
        p.civ.fire=30;
        p.craft.points=new Decimal(100);
        r.buyUpgrade('vats');
    });
    await page.getByRole('button',{name:/^Food(?:,|$)/}).click();
    const recipe=page.getByRole('button',{name:/Ferment into/});
    await expect(recipe).toContainText('Beer');
    await recipe.click();
    await expect(recipe).toContainText('Wine');
    await expect(recipe).toBeInViewport();
    const wine = await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player,r=s.modRules.civilization;
        p.food.points=new Decimal(50);
        p.water.points=new Decimal(40);
        p.points=new Decimal(10);
        r.setCooks(1);
        s.advance(1);
        return {share:p.civ.ingredients.wine, saved:gameUI.commands.save()};
    });
    expect(wine.share).toBeGreaterThan(0);
    expect(wine.saved).toBe(true);
    await page.reload();
    await expect(recipe).toContainText('Wine');
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.ingredients.wine)).toBeGreaterThan(0);
    await recipe.press('Enter');
    await expect(recipe).toContainText('Beer');
});

test('Science unlocks live Ranching, processing and Craft controls on mobile', async ({page}) => {
    await page.setViewportSize({width:320,height:900});
    await installPausedClock(page);
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player,r=s.modRules.civilization;
        s.runtimeServices.gameRuntime.stop();
        p.organization.points=new Decimal(20);
        p.money.points=new Decimal(30000);
        r.foundSchool('school');
        p.civ.school.science.knowledge=1000;
        for(const key of Object.keys(p.civ.school.science.progress)) p.civ.school.science.progress[key]=3000000;
        s.advance(1);
        p.civ.fire=500;
        p.craft.points=new Decimal(1000);
        for(const id of ['mills','ovens','vats','refined','castMetal','firebricks','annealed','iron']) r.buyUpgrade(id);
    });
    await page.getByRole('button',{name:/^Food(?:,|$)/}).click();
    await expect(page.locator('.ranch')).toBeVisible();
    await page.locator('.ranch select').selectOption('goats');
    await page.evaluate(()=>{
        const p=gameUI.session.saveState.player;
        p.food.points=new Decimal(100);
        p.civ.ingredients={produce:0,grain:0.2,flour:0.1,flatbread:0.1,bread:0.1,beer:0.1,meat:0.2,smoked:0.2};
    });
    const mix=page.locator('.ingredients');
    await expect(mix.locator('.food-share')).toHaveCount(7);
    await mix.hover();
    const tip=page.locator('.food-quality').getByRole('tooltip');
    await expect(tip.locator('.ledger-heading')).toHaveText([/^Grain/,/^Flour/,/^Flatbread/,/^Leavened bread/,/^Beer/,/^Meat/,/^Smoked Meat/]);
    const quality = page.locator('.quality-number');
    await expect(quality).toHaveText('100Q');
    await expect(tip).not.toContainText(/Spoilage|Growth|Work|Food efficiency|Trade value|Time production/);
    await page.evaluate(()=>gameUI.session.modRules.civilization.setCooks(1));
    await expect(quality).toHaveText('120Q');
    await expect(tip).toContainText('Spoilage −2%');
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:/^Smoke · On/}).click();
    await expect(page.getByRole('button',{name:/^Smoke · Off/})).toBeVisible();
    await page.locator('.food-quality').screenshot({path:'test-results/processed-food.png'});
    await page.getByRole('button',{name:/^Mill · On/}).click();
    await expect(page.getByRole('button',{name:/^Mill · Off/})).toBeVisible();
    await page.getByRole('button',{name:/Ferment into/}).click();
    await page.getByRole('button',{name:/Ferment into Beer/}).click();
    await page.getByRole('button',{name:/Ferment into Wine/}).click();
    await expect(page.getByRole('button',{name:/Ferment into Leavened bread/})).toBeVisible();
    expect(await page.evaluate(()=>gameUI.session.saveState.player.civ.ranch.breed)).toBe('goats');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.getByRole('button',{name:/^Craft(?:,|$)/}).click();
    await page.getByTestId('material-bronze').locator('.material-unlock').click();
    await expect(page.getByTestId('material-bronze')).toContainText('Learned');
    await page.getByRole('button',{name:/^Water(?:,|$)/}).click();
    await expect(page.getByRole('button',{name:/^Bronze pipes/})).toHaveCount(0);
    await page.getByRole('button',{name:/^Energy(?:,|$)/}).click();
    await expect(page.getByRole('button',{name:/^Bronze pipes/})).toBeVisible();
    await page.getByRole('button',{name:/^Shelter(?:,|$)/}).click();
    await expect(page.getByRole('button',{name:/^Mortared foundations/})).toContainText('Currently');
    await page.getByRole('button',{name:/^Time(?:,|$)/}).click();
    await expect(page.getByRole('button',{name:/^Monuments/})).toContainText('Currently');
    let total=0;
    for(const name of ['Energy','Food','Water','Shelter','Time','Craft']) {
        await page.getByRole('button',{name:new RegExp('^'+name+'(?:,|$)')}).click();
        if(name==='Shelter') await page.getByRole('button',{name:/^Upper storeys/}).click();
        const cards=page.locator('.material-upgrade');
        const measurements=await cards.evaluateAll(items=>items.map(el=>({
            label:el.innerText, fits:el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1
        })));
        for (const {label,fits} of measurements) {
            expect(fits,label).toBe(true);
            if(name!=='Craft') expect(label).toContain('Currently');
        }
        if(name!=='Craft') total+=measurements.length;
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    }
    expect(total).toBe(26);
});

for(const width of [320,1280]) test('Writing editions, Codex rebinding and Bound Books at '+width, async({page})=>{
    await page.setViewportSize({width,height:900});
    await installPausedClock(page);
    await page.goto('/');
    await expect(page.getByTestId('population')).toBeVisible();
    await page.evaluate(()=>{
        const s=gameUI.session,p=s.saveState.player,r=s.modRules.civilization;
        s.runtimeServices.gameRuntime.stop();
        p.organization.points=new Decimal(20);
        p.money.points=new Decimal(10000);
        r.foundSchool('school');
        p.civ.school.writing.knowledge=500;
        for(const id of ['14','02','46'])r.composeScroll(id);
        r.equipScroll('14');
    });
    const click=name=>page.getByRole('button',{name,exact:true}).click();
    await click('Writing');
    await click('Civic Charter Edition II · 20');
    await expect(page.getByRole('button',{name:/^Codex · 3/})).toBeVisible();
    await expect(page.locator('.school-balances')).toContainText('80 in library');
    await click('Rebind The Oath of the First Flame · 30');
    await expect(page.locator('#scroll-1 input')).toBeDisabled();
    await click('Cancel rebinding');
    await click('Rebind The Oath of the First Flame · 30');
    await page.locator('#scroll-6 input').press('Space');
    const draft=page.locator('.composer .project-button');
    await expect(draft).toContainText('The Founders’ Codex');
    await draft.click();
    await click('Civic Charter Edition III · 50');
    await expect(page.locator('.library-entry.equipped')).toContainText('Civic Charter III');
    await page.evaluate(()=>{
        const r=gameUI.session.modRules.civilization;
        r.composeScroll('024');
        r.composeScroll('026');
    });
    await page.locator('.writing-library').screenshot({path:'test-results/codex-'+width+'.png'});
    await expect(page.getByRole('button',{name:/^Bound Book · 4/})).toBeVisible();
    await click('Rebind The Founders’ Codex · 50');
    await page.locator('#scroll-0 input').press('Space');
    await expect(draft).toContainText('Keep 7 Organization');
    await draft.click();
    await expect(page.locator('.library-entry.equipped')).toContainText('Bound Book');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.evaluate(()=>gameUI.commands.save());
    await page.reload();
    await expect(page.locator('.library-entry.equipped')).toContainText('The Book of the First City');
    await expect(page.locator('.school-balances')).toContainText('190 Written Knowledge available · 310 in library');
    await expect(page.locator('.node-cell').filter({has:page.getByRole('button',{name:'Writing',exact:true})}).locator('.node-value')).toHaveText('500');
    await expect(page.locator('.library-entry.equipped')).toContainText('Civic Charter III');
    await expect(page.getByRole('button',{name:/^Bound Book · 4/})).toBeVisible();
});
