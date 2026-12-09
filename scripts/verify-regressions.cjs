const assert = require('node:assert/strict');
const fs = require('node:fs');
const {createRuntime,root} = require('../tests/support/game-runtime.cjs');
const path = require('node:path');
const source=fs.readFileSync(path.join(root,'js/civilization.js'),'utf8');
function observation(text, higher=false){
    const r=createRuntime({bridge:false,sources:{'js/civilization.js':text}});
    try{
        r.run('gameUI.commands.load();var s=gameUI.session,p=s.saveState.player,e=s.modRules.civilization;');
        if(higher)return r.run(`p.organization.points=p.organization.best=p.organization.total=new Decimal(10);p.points=new Decimal(48);e.prestige('organization');p.money.points=new Decimal(1005);e.buyUpgrade('supply-speed');p.points=new Decimal(12);e.prestige('money',{slots:0,speed:1});p.points.toNumber()`);
        return r.run(`p.points=new Decimal(12);p.shelter.homes=1;p.shelter.points=new Decimal(12);p.food.sites=2;p.water.sites=2;p.food.points=new Decimal(50);p.water.points=new Decimal(50);e.prestige('craft');p.points.toNumber()`);
    }finally{r.run('gameUI.session.dispose()');r.dispose();}
}
const needle='p.points = new Decimal(startingSettlement.population);';
for(const [startMarker,endMarker,higher] of [['    function prestige(','    function investments(id)',false],['    function resetLowerLayers() {','    function tierThreePrestige(',true]]){
    assert.equal(observation(source,higher),5,'Baseline must reset Population to the founding five');
    const start=source.indexOf(startMarker),end=source.indexOf(endMarker,start);
    assert.ok(start>=0&&end>start,'Real reset owner must exist');
    const reset=source.slice(start,end);
    assert.equal(reset.split(needle).length,2,'Mutation must target exactly one reset in its owning function');
    const mutant=source.slice(0,start)+reset.replace(needle,'/* Missing Population reset */')+source.slice(end);
    assert.notEqual(observation(mutant,higher),5,'Keeping Population through prestige must be detected');
}
console.log('Both real lower/higher prestige mutations detected: missing Population resets fail their founding-settlement contracts.');
