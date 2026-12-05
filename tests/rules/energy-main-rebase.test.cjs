const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');
const fixtures=require('../fixtures/energy-main-v094.json');

for(const name of ['main','energy'])for(const migrationMode of ['dev','prod']) {
    test(`actual ${name} 0.94 save becomes staffed 0.95 under ${migrationMode} without losing paid work`,t=>{
        const raw=JSON.parse(atob(fixtures[name].encoded));
        assert.equal(raw.version,'0.94');
        const engine=createBalanceEngine(fixtures[name].encoded,{migrationMode});t.after(engine.dispose);
        const p=engine.player;
        assert.equal(p.version,'0.99');assert.equal(p.civ.cooks,name==='energy'?3:0);
        assert.equal(Object.hasOwn(p.civ,'cookingLevel'),false);
        assert.equal(Object.hasOwn(p.civ.improvements,'cooking'),false);
        for(const id of ['food','water','craft','organization'])assert.equal(p[id].points.toString(),String(raw[id].points));
        for(const id of ['gather','water']){const expected={...raw.civ.actions[id],reward:raw.civ.actions[id].reward+(migrationMode==='prod'?(raw.civ.actions[id].cookingBonus||0):0)};delete expected.cookingBonus;assert.deepEqual(p.civ.actions[id],expected);}
        assert.equal(p.civ.project,raw.civ.project);assert.equal(p.civ.projectWork,raw.civ.projectWork);
        assert.equal(p.civ.fire,raw.civ.fire);assert.equal(p.civ.projectTier,'');
        assert.equal(p.civ.projectRequiredWork,12);
        if(name==='main')assert.equal(p.civ.projectRequiredWork,raw.civ.projectRequiredWork);
        const saved=engine.exportPlayer(),loaded=createBalanceEngine(saved,{migrationMode});t.after(loaded.dispose);
        assert.equal(loaded.exportPlayer(),saved,'Reload cannot repeat conversion or payments');
        const broken=JSON.parse(atob(saved));broken.civ.cooks=9;
        assert.equal(engine.session.loadPlayer(btoa(JSON.stringify(broken))).ok,false);
        assert.equal(engine.exportPlayer(),saved,'A bad current assignment cannot replace the live settlement');
        const missingWork=JSON.parse(atob(saved));delete missingWork.civ.projectRequiredWork;
        assert.equal(engine.session.loadPlayer(btoa(JSON.stringify(missingWork))).ok,false,'Current paid work cannot masquerade as the old Energy layout');
        assert.equal(engine.exportPlayer(),saved);
    });
}
