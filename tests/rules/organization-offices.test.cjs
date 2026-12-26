const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function town(t, save) {
    const engine = createBalanceEngine(save);
    t.after(engine.dispose);
    const p = engine.player, D = p.points.constructor;
    const set = (key,n)=>{p[key].points = new D(n);};
    if (!save) {
        p.points = new D(30);
        set('organization',80);
        for (const key of ['money','food','water','freeTime']) set(key,50000);
    }
    return {p, set, r:engine.session.modRules.civilization, save:()=>engine.exportPlayer()};
}

test('Administration requires held milestones and Civil servants extend all five queues',t=>{
    const {p,r,set,save} = town(t);
    for (const [key,level] of Object.entries({quartermasters:30,registrars:40,architects:50,servants:60})) {
        set('organization',level-1);
        assert.equal(r.configure(key,1),false);
        set('organization',level);
        assert.ok(r.configure(key,1));
    }
    assert.ok(r.buyUpgrade('caravan-office'));
    assert.equal(r.summary().foodRepeatCap,10);
    assert.equal(r.summary().hutRepeatCap,10);
    assert.equal(r.summary().construction.queueLimit,15);
    assert.equal(r.administration().semesters,10);
    assert.equal(r.summary().trade.caravan.repeatCap,15);
    set('food',0);
    assert.ok(r.setCaravanRepeat(15));
    assert.equal(r.setCaravanRepeat(16),false);
    assert.equal(town(t,save()).p.civ.trade.repeat,15);
    assert.equal(p.civ.trade.repeat,15);
});

test('Semester repeats wait for the entire cohort, funding, and treasury reserve',t=>{
    const {p,r,set,save} = town(t);
    assert.ok(r.foundSchool('school'));
    assert.ok(r.buildClassroom('school'));
    assert.ok(r.buildClassroom('school'));
    assert.ok(r.buyUpgrade('treasury'));
    assert.ok(r.configure('reserve',500));
    assert.ok(r.configure('registrars',1));
    const rooms = ['1','2'].map(id=>({id,teachers:1,students:2}));
    set('money',2499);
    assert.ok(r.setSemesterOrders(5,rooms));
    r.advance(1);
    assert.equal(p.civ.offices.semesters,5);
    set('money',2500);
    r.advance(1);
    assert.equal(p.civ.offices.semesters,4);
    assert.equal(p.money.points.toNumber(),500);
    set('money',2500);
    const loaded = town(t,save());
    loaded.r.advance(59);
    assert.equal(loaded.p.civ.offices.semesters,4);
    loaded.r.advance(1);
    assert.equal(loaded.p.civ.school.study,4);
    assert.equal(loaded.p.civ.offices.semesters,3);
    assert.equal(loaded.p.money.points.toNumber(),500);
});

test('Standing orders wait for administrators and enforce the Food floor',t=>{
    const {p,r,set} = town(t);
    assert.ok(r.buyUpgrade('caravan-office'));
    set('organization',79);
    assert.equal(r.configure('caravan',1),false);
    set('organization',80);
    assert.ok(r.configure('caravan',1));
    assert.ok(r.configure('foodReserve',500));
    r.advance(1);
    assert.equal(p.civ.trade.caravan.remaining,0);
    assert.ok(r.configure('servants',1));
    set('food',590);
    r.advance(1);
    assert.equal(p.civ.trade.caravan.remaining,0);
    set('food',900);
    r.advance(1);
    assert.ok(p.civ.trade.caravan.remaining>0);
    assert.ok(r.recallCaravan());
    assert.equal(p.civ.offices.caravan,0);
});

test('Bulk commissions are atomic and respect both staffing and remaining copies',t=>{
    const {p,r} = town(t);
    p.civ.improvements.workQueue = true;
    p.civ.trade.active.slots = 3;
    assert.equal(r.queueProject('shelter-home',6),false);
    assert.ok(r.configure('architects',1));
    assert.ok(r.queueProject('shelter-home',6));
    assert.equal(r.queueProject('shelter-home',5),false);
    assert.equal(p.civ.projectQueue.length,6);
});

test('Census restores partial teams and respects turning them off',t=>{
    const {p,r,save} = town(t);
    assert.ok(r.buyUpgrade('census'));
    assert.ok(r.configure('registrars',3));
    assert.ok(r.prestige('craft'));
    r.advance(1);
    assert.equal(p.civ.offices.registrars,1);
    const loaded = town(t,save());
    loaded.p.points = new loaded.p.points.constructor(10);
    loaded.r.advance(1);
    assert.equal(loaded.p.civ.offices.registrars,3);
    assert.ok(r.configure('registrars',0));
    p.points = new p.points.constructor(10);
    r.advance(1);
    assert.equal(p.civ.offices.registrars,0);
});

test('Merchant Ledger keeps its earned milestone and Caravan office across School prestige',t=>{
    const {p,r,save} = town(t);
    assert.ok(r.buyUpgrade('caravan-office'));
    assert.ok(r.foundSchool('school'));
    p.civ.school.writing.knowledge = 500;
    for (const pair of ['01','02','03','04','05','06','07','08','0c']) assert.ok(r.composeScroll(pair),pair);
    assert.ok(r.equipScroll('0c'));
    p.civ.school.study = 1;
    assert.ok(r.prestigeSubject('math'));
    const loaded = town(t,save());
    assert.ok(loaded.p.civ.trade.upgrades['caravan-office']);
    assert.ok(loaded.r.administration().roles.includes('quartermasters'));
    assert.ok(!loaded.r.administration().roles.includes('registrars'));
});
