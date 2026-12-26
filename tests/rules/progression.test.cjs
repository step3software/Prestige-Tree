const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t,save) {
    const engine = createBalanceEngine(save);
    t.after(engine.dispose);
    const p = engine.player, rules = engine.session.modRules.civilization;
    const set = (id,n) => p[id].points = new p.points.constructor(n);
    const tree = rules.progression;
    return {p, rules, set, tree, act:tree.act, e:p.empire, save:() => engine.exportPlayer()};
}
function educate(p,n) {
    p.civ.school.founded = true;
    for (const id of ['math','science','writing']) p.civ.school[id].knowledge = n;
    p.civ.school.study = n;
}
const law = {action:'gather',when:'always',threshold:0,and:'always',second:0,amount:1};

test('Statecraft needs 100 held Organization even with all three subjects',t=>{
    const {p,rules,e,set} = game(t);
    educate(p,50);
    set('organization',99);
    rules.advance(1);
    assert.equal(e.authority,0);
    p.points = new p.points.constructor(396);
    assert.ok(rules.prestige('organization'));
    assert.equal(p.organization.points.toNumber(),100);
    assert.ok(e.authority > 0);
});

test('Loading a save at 100 Organization unlocks Statecraft before the first tick',t=>{
    const {set,save} = game(t);
    set('organization',100);
    assert.ok(game(t,save()).e.authority > 0);
});

test('Statecraft without School records a simultaneous score and budgets persistent Laws',t=>{
    const {p,tree,rules,act,e,save,set} = game(t);
    set('organization',100);
    rules.advance(1);
    assert.equal(e.authority,1);
    assert.equal(act('add',law),true);
    assert.equal(act('add',law),false);
    assert.equal(act('add',{...law,action:'craft'}),false);
    rules.advance(1);
    assert.ok(p.civ.actions.gather.remaining);
    assert.ok(act('toggle',0));
    assert.equal(tree.view().used,0);
    set('money',1e5);
    set('freeTime',1e5);
    rules.advance(1);
    const best = e.authority;
    assert.ok(best > 1);
    set('money',0);
    set('organization',0);
    rules.advance(1);
    assert.equal(e.authority,best);
    const loaded=game(t,save());
    assert.equal(loaded.e.authority,best);
    assert.equal(loaded.e.laws[0].enabled,false);
});

test('Parallel towns run separate Laws, trade, pool sacrifices, and survive switching and export',t=>{
    const {act,p,e,rules,set,save} = game(t);
    e.authority = 1000;
    assert.ok(act('add',law));
    assert.ok(act('save','Port'));
    assert.ok(act('found','Village'));
    assert.ok(act('visit','Village'));
    assert.equal(e.laws.length,0);
    assert.ok(act('apply','Port'));
    rules.advance(1);
    assert.ok(p.civ.actions.gather.remaining && e.colonies.Capital.civ.actions.gather.remaining);
    set('food',100000);
    assert.ok(act('transfer','Capital','food'));
    const loaded = game(t,save());
    assert.equal(loaded.e.active,'Village');
    assert.ok(loaded.act('summon','harvest'));
    assert.equal(loaded.p.food.points.toNumber(),0);
    assert.ok(loaded.act('visit','Capital'));
    assert.ok(loaded.p.food.points.lt(11));
    assert.ok(loaded.act('choose','harvest'));
    loaded.rules.advance(12);
    assert.ok(loaded.p.food.points.gt(10));
    assert.equal(game(t,loaded.save()).e.active,'Capital');
});

test('Family unlocks persist, active combination affects Growing, trial locks the Pantheon',t=>{
    const {act,p,e,rules,set,save} = game(t);
    e.authority = 100;
    p.civ.fire = 40;
    set('food',1100000);
    assert.equal(act('summon','fertility'),false);
    for (const god of ['sun','harvest','fertility']) assert.ok(act('summon',god));
    assert.ok(act('choose','sun'));
    assert.ok(act('choose','harvest'));
    p.civ.improvements.farming = true;
    p.civ.farmers = 1;
    p.civ.field.plots = 1;
    p.civ.field.plan = [1];
    p.civ.field.elapsed = 15;
    assert.equal(rules.summary().field.speed,2);
    assert.ok(act('choose','harvest'));
    assert.equal(rules.summary().field.speed,1);
    assert.ok(act('trial'));
    assert.equal(act('choose','sun'),false);
    assert.ok(act('trial'));
    assert.equal(game(t,save()).e.gods.length,3);
});

test('Advance Time, reflect once, crystallize, buy breakthroughs and open a persistent alternate world',t=>{
    const {p,act,e,rules,set,tree,save} = game(t);
    e.authority = 250;
    set('craft',3000);
    assert.equal(act('advance','shelter'),false);
    assert.ok(act('summon','earth'));
    assert.equal(act('advance','food'),false);
    assert.ok(act('advance','shelter'));
    set('freeTime',2e12);
    assert.ok(act('advance','freeTime'));
    assert.ok(act('advance','freeTime'));
    assert.equal(act('advance','freeTime'),false);
    educate(p,500);
    assert.equal(act('reflect',{...e.axes,matter:2}),false);
    assert.ok(act('reflect',{...e.axes,matter:1}));
    assert.equal(e.wisdom,1);
    assert.equal(tree.factor('Study'),4);
    assert.equal(tree.factor('Production'),.5);
    assert.equal(p.civ.school.founded,false);
    assert.equal(act('reflect',e.axes),false);
    set('freeTime',1e12);
    assert.ok(act('advance','freeTime'));
    set('freeTime',9e29);
    assert.equal(act('crystallize'),false);
    set('freeTime',1e34);
    assert.ok(act('crystallize'));
    assert.equal(e.crystals,100);
    assert.equal(p.freeTime.points.toNumber(),0);
    for (const id of Object.keys(tree.view().breakthroughs)) {
        assert.ok(act('buy',id));
        assert.equal(act('buy',id),false);
    }
    educate(p,100);
    assert.equal(act('open','bananas','dense'),false);
    assert.ok(act('core'));
    assert.ok(act('open','bananas','dense'));
    assert.ok(act('visit','Everyone is a banana'));
    rules.advance(1);
    assert.ok(p.food.points.gt(10));
    assert.ok(p.organization.points.gte(2));
    const loaded = game(t,save());
    assert.equal(loaded.tree.worldFactor('Storage'),10);
    assert.ok(loaded.act('visit','Capital'));
    assert.ok(loaded.p.civ.school.founded);
    assert.ok(loaded.save());
});

test('All calendar intervals with continuous Festivals remain finite and saveable', t=>{
    const {p,e,set,rules,save} = game(t);
    e.authority=300;
    e.gods=['time'];
    e.wisdom=1;
    e.ages.freeTime=3;
    e.breakthroughs=['prosperity'];
    set('organization',25);
    const {trade,festival}=p.civ;
    trade.unlocks.depot=true;
    for (const id of Object.keys(festival.levels)) {
        festival.levels[id]=1;
        festival.started[id]=true;
    }
    festival.runs=11;
    rules.advance(180);
    assert.ok(p.freeTime.points.gte(1e30));
    assert.ok(Number.isFinite(p.freeTime.points.toNumber()));
    assert.equal(trade.active.depot,5);
    assert.ok(game(t,save()).p.freeTime.points.eq(p.freeTime.points));
});

test('Government can rebuild from founding through an automated semester and subject reset',t=>{
    const {p,e,rules,act,set,save} = game(t);
    e.authority=200;
    function order(action,when='always',threshold=1) {
        assert.ok(act('add',{...law,action,when,threshold}));
    }
    order('organization','full');
    order('build:shelter-home');
    rules.advance(1);
    assert.equal(p.organization.points.toNumber(),1);
    rules.advance(1);
    assert.equal(p.civ.project,'shelter-home');
    assert.ok(act('remove',0));
    assert.ok(act('remove',0));
    set('organization',20);
    set('money',12000);
    set('freeTime',5000);
    set('food',100);
    set('water',100);
    p.points=new p.points.constructor(10);
    order('school');
    order('room');
    order('semester');
    order('science','study',5);
    rules.advance(1);
    assert.ok(p.civ.school.classrooms['1'].remaining);
    rules.advance(60);
    assert.equal(p.civ.school.science.knowledge,5);
    assert.equal(p.organization.points.toNumber(),0);
    assert.equal(game(t,save()).e.laws.length,4);
});

test('Writing Laws wait for the recipe and budget. Wisdom multiplies only the appropriate conversion',t=>{
    const {p,e,rules,act,save,set} = game(t);
    e.authority = 200;
    educate(p,25);
    assert.equal(act('add',{...law,action:'publish',work:'11'}),false);
    assert.ok(act('add',{...law,action:'publish',work:'01'}));
    rules.advance(1);
    assert.equal(p.civ.school.writing.equipped,'01');
    rules.advance(1);
    assert.equal(p.civ.school.writing.knowledge,5);
    e.gods=['time','wisdom'];
    assert.ok(act('choose','wisdom'));
    e.ages.math=1;
    set('organization',20);
    assert.ok(rules.prestigeSubject('science'));
    const loaded=game(t,save());
    assert.equal(loaded.p.civ.school.math.knowledge,75);
    assert.equal(loaded.p.civ.school.science.knowledge,50);
    assert.equal(loaded.p.civ.school.writing.knowledge,30);
});

test('Old saves start with no new nodes. Bad laws and overspent axes are rejected',t=>{
    const {save}=game(t);
    const raw=JSON.parse(atob(save()));
    const next=raw.empire;
    delete raw.empire;
    const loaded=game(t,btoa(JSON.stringify(raw)));
    assert.equal(loaded.e.authority,0);
    assert.equal(loaded.rules.summary().nodes.some(n=>n.advanced),false);
    raw.empire=next;
    raw.empire.laws=[{...law,enabled:true}];
    assert.throws(()=>game(t,btoa(JSON.stringify(raw))),/progression/);
    raw.empire.laws=[];
    raw.empire.axes.liberty=-1;
    assert.throws(()=>game(t,btoa(JSON.stringify(raw))),/progression/);
});
