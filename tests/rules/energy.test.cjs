const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createBalanceEngine}=require('../../scripts/balance/engine.cjs');

test('Energy appears first when Fire unlocks and derives its amount from the existing Fire owner',t=>{
 const engine=createBalanceEngine(undefined, {migrationMode:'prod'});t.after(engine.dispose);const p=engine.player,e=engine.session.modRules.civilization;
 const D=p.points.constructor;
 for (const held of [0,2]) {
  p.organization.points=new D(held);
  assert.equal(e.node('energy').unlocked,false);
  assert.deepEqual(e.summary().nodes.filter(n=>n.tier===0).map(n=>n.id),['food','water','shelter']);
 }
 p.organization.points=new D(3);
 assert.deepEqual(e.summary().nodes.filter(n=>n.tier===0).map(n=>n.id),['energy','food','water','shelter']);
 const energy=e.node('energy');assert.equal(energy.symbol,'E');assert.equal(energy.color,'#e34b42');assert.equal(engine.session.layerRegistry.layers.energy.color,energy.color);assert.equal(energy.unlocked,true);
 assert.equal(engine.session.layerRegistry.layers.energy.isLayer,false);assert.equal(Object.hasOwn(p.energy,'points'),false);
 p.civ.fire=3;assert.equal(e.node('energy').value.toNumber(),3);assert.equal(e.prestigeGain('energy'),0);
});

test('A locked Energy save opens Food and a retained Fire milestone keeps Energy visible',t=>{
 const engine=createBalanceEngine();t.after(engine.dispose);
 const p=engine.player,e=engine.session.modRules.civilization;
 const old=JSON.parse(atob(engine.exportPlayer()));old.tab='energy';
 const loaded=createBalanceEngine(btoa(JSON.stringify(old)));t.after(loaded.dispose);
 assert.equal(loaded.player.tab,'food');
 p.civ.school.writing.kept['reservoir-records']=true;
 assert.ok(e.summary().nodes.some(n=>n.id==='energy' && n.unlocked));
 p.tab='energy';
 delete p.civ.school.writing.kept['reservoir-records'];
 engine.advance(1);
 assert.equal(p.tab,'food');
});

test('Energy selection round-trips while old saves gain only navigation defaults and invalid tabs remain atomic',t=>{
 const engine=createBalanceEngine(undefined, {migrationMode:'prod'});t.after(engine.dispose);const p=engine.player,D=p.points.constructor;
 p.organization.points=p.organization.best=new D(4);p.civ.fire=3;p.tab='energy';
 const saved=engine.exportPlayer(),loaded=createBalanceEngine(saved, {migrationMode:'prod'});t.after(loaded.dispose);
 assert.equal(loaded.player.tab,'energy');assert.equal(loaded.player.civ.fire,3);
 const old=JSON.parse(atob(saved));delete old.energy;old.tab='food';
 assert.equal(loaded.session.loadPlayer(btoa(JSON.stringify(old))).ok,true);assert.equal(loaded.player.civ.fire,3);
 const before=loaded.exportPlayer();old.tab='unknown-energy';assert.equal(loaded.session.loadPlayer(btoa(JSON.stringify(old))).ok,false);assert.equal(loaded.exportPlayer(),before);
});
