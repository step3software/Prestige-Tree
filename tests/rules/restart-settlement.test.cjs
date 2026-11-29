const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createRuntime}=require('../support/game-runtime.cjs');
function game(t){
    const r=createRuntime({bridge:false});t.after(()=>{r.run('gameUI.session.dispose()');r.dispose();});
    r.run(`gameUI.commands.load();var s=gameUI.session,p=s.saveState.player;
        p.craft.points=new Decimal(100);p.civ.improvements.crafting=true;p.civ.equipment['water-storage']=2;
        s.saveState.allSaves.spare=s.saveCommands.getStartPlayer();s.saveState.allSaves.spare.points=new Decimal(8);
        gameUI.commands.save();var original=p;`);
    return r;
}
test('both restart presets replace only the selected settlement, persist and reload with exact milestone ownership',t=>{
    for(const milestones of [0,7]){
        const r=game(t),saved=JSON.parse(atob(r.data.get('civ-prestige-tree')));r.io.confirm=true;
        assert.equal(r.run(`s.saveCommands.restartSettlement(${milestones})`),true);
        assert.equal(r.io.reloads,1);assert.equal(r.run('s.saveState.player===original'),false);
        const stored=JSON.parse(atob(r.data.get('civ-prestige-tree'))),p=stored[stored.set];
        assert.deepEqual(stored.spare,saved.spare);assert.equal(p.points,'5');assert.equal(p.food.points,'10');assert.equal(p.water.points,'10');
        for(const field of ['points','best','total'])assert.equal(p.organization[field],String(milestones));
        assert.equal(p.craft.points,'0');assert.equal(p.shelter.homes,0);assert.equal(p.shelter.points,'8');
        assert.ok(Object.values(p.civ.equipment).every(value=>value===0));assert.equal(p.civ.improvements.crafting,false);
        assert.equal(p.civ.improvements.overseer,milestones===7);assert.equal(p.civ.improvements.hutForeman,milestones===7);
        assert.equal(r.run('s.modRules.civilization.organizationMilestones().filter(m=>m.earned).length'),milestones);
        assert.equal(r.run('s.saveCommands.saveCodec().decodePlayer(s.saveState.player).ok'),true);
        assert.equal(r.intervals.size,0,'Old drivers are disposed before reload');
    }
});
test('canceled and unsupported restarts leave live identity, saved bytes and drivers unchanged',t=>{
    const r=game(t),before=r.data.get('civ-prestige-tree'),writes=r.io.writes,timers=r.intervals.size;
    for(const value of ['0','7','1','-1','"7"','NaN'])assert.equal(r.run(`s.saveCommands.restartSettlement(${value})`),false);
    assert.equal(r.data.get('civ-prestige-tree'),before);assert.equal(r.io.writes,writes);assert.equal(r.io.reloads,0);
    assert.equal(r.intervals.size,timers);assert.equal(r.run('s.saveState.player===original'),true);
});
test('failed restart persistence keeps the prior settlement, collection, saved bytes and drivers',t=>{
    for(const milestones of [0,7]){
        const r=game(t),before=r.data.get('civ-prestige-tree'),timers=r.intervals.size;
        r.io.confirm=true;r.io.storageError=true;
        assert.equal(r.run(`s.saveCommands.restartSettlement(${milestones})`),false);
        assert.equal(r.data.get('civ-prestige-tree'),before);assert.equal(r.io.reloads,0);assert.equal(r.intervals.size,timers);
        assert.equal(r.run('s.saveState.player===original'),true);assert.equal(r.run('s.saveState.player.craft.points.toNumber()'),100);
        assert.equal(r.run('s.saveCommands.saveStatus.state'),'error');
    }
});
test('restart buttons retain the existing recovery and runtime-fault write protection',t=>{
    for(const guard of ['s.gameRules.tickFaulted=true','s.saveCommands.saveRecovery.required=true']){
        const r=game(t),before=r.data.get('civ-prestige-tree');r.io.confirm=true;r.run(guard);
        for(const milestones of [0,7])assert.equal(r.run(`s.saveCommands.restartSettlement(${milestones})`),false);
        assert.equal(r.run('s.saveState.player===original'),true);assert.equal(r.data.get('civ-prestige-tree'),before);assert.equal(r.io.reloads,0);
    }
});
test('the existing hard-reset entry point uses the zero-milestone restart',t=>{
    const r=game(t);r.io.confirm=true;assert.equal(r.run('s.gameRules.hardReset()'),true);
    assert.equal(r.run('s.saveState.player.organization.points.toNumber()'),0);assert.equal(r.io.reloads,1);
});
