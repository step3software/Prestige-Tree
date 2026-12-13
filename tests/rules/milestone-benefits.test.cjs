const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t, save, migrationMode = 'prod') {
    const engine = createBalanceEngine(save, {migrationMode}); t.after(engine.dispose);
    const p = engine.player;
    return {engine, p, rules: engine.session.modRules.civilization, D: p.points.constructor};
}
const benefits = ['preparedMaterials', 'extendedExpeditions', 'workRosters', 'abundance'];

test('free milestone benefits activate immediately, follow current balances and cannot be purchased', t => {
    const {engine, p, rules, D} = game(t);
    p.organization.points=p.organization.best = new D(2);
    assert.equal(rules.summary().rostersAvailable, false);
    assert.equal(rules.setRouteLevel('gather', 2), false);
    p.organization.points=p.organization.best = new D(7);
    assert.equal(rules.summary().rostersAvailable, true);
    assert.equal(rules.setOverseers('food', 3), true);
    assert.equal(rules.setRouteLevel('gather', 0), true);
    assert.equal(rules.supply().abundance.enabled, true);
    assert.equal(p.organization.points.toNumber(), 7, 'Milestone benefits charge no currency');
    const before = engine.exportPlayer();
    for (const id of benefits) {
        assert.equal(rules.buyUpgrade(id), false);
        assert.equal(Object.hasOwn(p.civ.improvements, id), false);
        for (const resource of ['food', 'shelter', 'organization']) assert.equal(rules.upgrades(resource).some(u => u.id === id), false);
    }
    assert.equal(engine.exportPlayer(), before, 'No purchase commands or view reads mutate state');
    p.points = new D(12);
    assert.equal(rules.startProject('shelter-home'), true);
    const manualWork = rules.summary().project.work;
    rules.cancelProject(); rules.setHutRepeat(1); engine.advance(1);
    assert.equal(p.civ.preparedHut, true);
    assert.equal(rules.summary().project.work, manualWork * 0.75);
    const loaded = game(t, engine.exportPlayer());
    assert.equal(loaded.rules.summary().rostersAvailable, true);
    assert.equal(loaded.rules.supply().abundance.enabled, true);
    assert.equal(loaded.p.civ.projectRequiredWork, p.civ.projectRequiredWork);
    assert.equal(rules.prestige('craft'), true);
    assert.equal(rules.supply().abundance.enabled, true);
});

test('0.96 benefit purchase flags retire once while milestones, stocks and paid work survive', t => {
    for (const mode of ['prod', 'dev']) for (const purchased of [false, true]) {
        const {engine, p, rules, D} = game(t);
        p.organization.points=p.organization.best = new D(7); p.civ.improvements.crafting = true;p.craft.points=new D(1);
        assert.equal(rules.startProject('foodBaskets'), true); engine.advance(2);
        const raw = JSON.parse(atob(engine.exportPlayer())); raw.shelter.points=String(Number(raw.shelter.points)+8);raw.version = '0.96';raw.civ.trade.repeat=false;
        for (const id of benefits) raw.civ.improvements[id] = purchased;
        const loaded = game(t, btoa(JSON.stringify(raw)), mode);
        for (const id of benefits) assert.equal(Object.hasOwn(loaded.p.civ.improvements, id), false);
        assert.equal(loaded.rules.summary().rostersAvailable, true);
        assert.equal(loaded.rules.supply().abundance.enabled, true);
        assert.equal(loaded.p.food.points.toString(), p.food.points.toString());
        assert.equal(loaded.p.craft.points.toString(), p.craft.points.toString());
        assert.equal(loaded.p.civ.projectWork, p.civ.projectWork);
        assert.equal(loaded.p.civ.projectRequiredWork, p.civ.projectRequiredWork);
        const current = loaded.engine.exportPlayer();
        assert.equal(game(t, current, mode).engine.exportPlayer(), current);
    }
});

test('malformed historical benefit flags and current retired keys reject atomically in prod', t => {
    const {engine, p} = game(t);
    const before = engine.exportPlayer();
    for (const [version, value] of [['0.96', 1], ['0.97', true]]) {
        const raw = JSON.parse(atob(before)); raw.version = version;
        raw.civ.improvements.abundance = value;
        assert.equal(engine.session.loadPlayer(btoa(JSON.stringify(raw))).ok, false);
        assert.equal(engine.exportPlayer(), before);
        assert.equal(engine.player, p);
    }
});


test('Overseers unlock at four and Abundance plus exploration retention at seven using held balances', t => {
    const {engine,p,rules,D}=game(t);
    p.points=new D(40);p.organization.best=p.organization.total=new D(100);
    for(const held of [3,4,6,7]) {
        p.organization.points=new D(held);
        assert.equal(rules.summary().foodOrdersAvailable,held>=4);
        assert.equal(rules.summary().hutRepeatAvailable,held>=4);
        assert.equal(rules.setRouteLevel('gather',0),true);
        assert.equal(rules.summary().rostersAvailable,held>=4);
        assert.equal(rules.supply().abundance.enabled,held>=7);
        assert.equal(rules.organizationMilestones().find(m=>m.retains==='gather-tools').earned,held>=7);
    }
    p.organization.points=new D(4);
    assert.equal(rules.setRepeat('gather',5),true);
    assert.equal(rules.dispatch('gather'),true);
    const paid={...p.civ.actions.gather};
    p.organization.points=new D(3);
    assert.equal(rules.summary().foodOrdersAvailable,false);
    const loaded=game(t,engine.exportPlayer());
    assert.deepEqual(loaded.p.civ.actions.gather,{...paid,repeat:0});
    assert.equal(loaded.rules.summary().foodOrdersAvailable,false);
    loaded.p.organization.points=new D(4);
    assert.equal(loaded.rules.summary().foodOrdersAvailable,true);
    assert.equal(loaded.p.civ.overseers.food,0);
    assert.equal(loaded.p.civ.actions.gather.repeat,0);
    assert.equal(loaded.rules.supply().abundance.enabled,false);
});
