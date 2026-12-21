const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t, save, migrationMode = 'prod') {
    const engine = createBalanceEngine(save, {migrationMode});
    t.after(engine.dispose);
    const p = engine.player;
    return {engine, p, D: p.points.constructor, rules: engine.session.modRules.civilization};
}
const schoolIds = ['school', 'math', 'writing', 'science'];
const schoolNodes = rules => rules.summary().nodes.filter(node => schoolIds.includes(node.id)).map(node => node.id);

function fund(t, people = 12) {
    const state = game(t);
    const {p, D} = state;
    p.organization.points = new D(20);
    p.money.points = new D(50000);
    p.freeTime.points = new D(25000);
    p.food.points = p.water.points = new D(100);
    p.points = new D(people);
    return state;
}

test('Organization 20 reveals one $10,000 School and three subjects and classrooms cost $100, then $10,000', t => {
    const {engine, p, D, rules} = fund(t);
    p.organization.points = new D(19);
    p.organization.best = new D(100);
    assert.deepEqual(schoolNodes(rules), []);
    assert.equal(rules.foundSchool('school'), false);
    assert.equal(rules.buyUpgrade('school-administration'), false);

    p.organization.points = new D(20);
    assert.deepEqual(schoolNodes(rules), schoolIds);
    p.money.points = new D(9999);
    assert.equal(rules.foundSchool('school'), false);
    p.money.points = new D(20100);
    assert.equal(rules.foundSchool('writing'), false);
    assert.equal(rules.foundSchool('school'), true);
    assert.equal(rules.foundSchool('school'), false);
    assert.equal(rules.buildClassroom('science'), false);
    assert.equal(p.money.points.toNumber(), 10100);
    assert.equal(Object.hasOwn(p.math, 'points'), false);
    assert.equal(rules.buildClassroom('school'), true);
    assert.equal(p.money.points.toNumber(), 10000);
    assert.equal(rules.buildClassroom('school'), true);
    assert.equal(p.money.points.toNumber(), 0);
    assert.equal(rules.node('school').nextClassroomCost, 1000000);
    assert.equal(rules.node('writing').classrooms, undefined);
    const before = engine.exportPlayer();
    assert.equal(rules.buildClassroom('school'), false);
    assert.equal(engine.exportPlayer(), before);
});

test('unfounded School and unused subjects disappear together when milestone 20 lapses', t => {
    const {p, rules} = fund(t);
    p.tab = 'school';
    assert.ok(rules.buyUpgrade('laborerCrews'));
    assert.deepEqual(schoolNodes(rules), []);
    assert.equal(p.tab, 'food');
});

for (const subject of schoolIds.slice(1)) test('first prestige keeps only School and ' + subject + ' visible', t => {
    const {engine, p, rules} = fund(t);
    assert.ok(rules.foundSchool('school'));
    p.civ.school.study = 5;
    p.tab = subject;
    assert.ok(rules.prestigeSubject(subject));
    assert.deepEqual(schoolNodes(rules), ['school', subject]);
    const loaded = game(t, engine.exportPlayer());
    assert.equal(loaded.p.tab, subject);
    assert.deepEqual(schoolNodes(loaded.rules), ['school', subject]);
    assert.equal(loaded.rules.node(subject).available, false);
    loaded.p.organization.points = new loaded.D(20);
    assert.deepEqual(schoolNodes(loaded.rules), schoolIds);
});

test('spending below 20 hides Math and Science while Writing still equips and applies scrolls', t => {
    const {p,rules}=fund(t);
    assert.ok(rules.foundSchool('school'));
    p.civ.school.writing.knowledge=20;
    assert.ok(rules.composeScroll('01'));
    p.tab='science';
    assert.ok(rules.buyUpgrade('laborerCrews'));
    assert.equal(p.organization.points.toNumber(),19);
    assert.equal(p.tab,'school');
    assert.deepEqual(schoolNodes(rules),['school','writing']);
    p.tab='writing';
    assert.ok(rules.equipScroll('01'));
    assert.equal(rules.summary().tracker.schoolFactors.hearth,1.05);
    assert.ok(rules.equipScroll(''));
    assert.equal(rules.summary().tracker.schoolFactors.hearth,1);
});

test('class charges $1,000 and 5,000 Time once, reserves six workers, and pays five Study on second 60', t => {
    const {engine, p, D, rules} = fund(t, 6);
    assert.equal(rules.foundSchool('school'), true);
    assert.equal(rules.buildClassroom('school'), true);
    assert.equal(rules.buildClassroom('school'), true);
    p.money.points = new D(1000);
    p.freeTime.points = new D(4999);
    const before = engine.exportPlayer();
    assert.equal(rules.startClass('school', '1'), false);
    assert.equal(engine.exportPlayer(), before);

    p.freeTime.points = new D(5000);
    p.civ.festival.earned = 5000;
    assert.equal(rules.startClass('school', '1'), true);
    assert.equal(p.money.points.toNumber(), 0);
    assert.equal(p.freeTime.points.toNumber(), 0);
    assert.equal(p.civ.festival.earned, 0);
    assert.equal(rules.supply().availableWorkers, 0);
    p.money.points = new D(1000);
    p.freeTime.points = new D(5000);
    assert.equal(rules.startClass('school', '1'), false);
    assert.equal(rules.startClass('school', '2'), false);

    engine.advance(59);
    assert.equal(p.civ.school.study, 0);
    assert.equal(p.freeTime.points.toNumber(), 5000);
    const loaded = game(t, engine.exportPlayer());
    loaded.engine.advance(1);
    engine.advance(1);
    assert.equal(engine.exportPlayer(), loaded.engine.exportPlayer());
    assert.equal(p.civ.school.study, 5);
    assert.equal(p.civ.school.math.knowledge, 0);
    assert.equal(rules.supply().availableWorkers, 6);
    engine.advance(1);
    assert.equal(p.civ.school.study, 5);
});

test('shared classrooms release crews independently and add to the same Study balance', t => {
    const {engine,p,D,rules} = fund(t,12);
    assert.ok(rules.foundSchool('school'));
    assert.ok(rules.buildClassroom('school'));
    assert.ok(rules.buildClassroom('school'));
    assert.ok(rules.startSemester('school', [
        {id: '1', teachers: 1, students: 5},
        {id: '2', teachers: 1, students: 5},
    ]));
    assert.equal(rules.supply().availableWorkers,0);
    p.points=new D(11);
    engine.advance(1);
    assert.deepEqual(rules.node('school').classrooms.map(room=>room.remaining),[59,0]);
    engine.advance(59);
    assert.equal(p.civ.school.study,5);
    assert.ok(rules.startClass('school','2'));
    engine.advance(60);
    assert.equal(p.civ.school.study,10);
});

for (const subject of ['math','writing','science']) test('Tier 4 converts all Study only into '+subject, t=>{
    const {engine,p,rules}=fund(t);
    rules.foundSchool('school');
    p.tab=subject;
    p.civ.school.study=13;
    for(const id of schoolIds.slice(1)) p.civ.school[id].knowledge=2;
    const before=engine.exportPlayer();
    assert.equal(rules.prestigeSubject('school'),false);
    assert.equal(rules.prestigeSubject('unknown'),false);
    assert.equal(engine.exportPlayer(),before);
    assert.ok(rules.prestigeSubject(subject));
    assert.equal(p.tab,subject);
    assert.deepEqual(schoolNodes(rules),schoolIds);
    assert.equal(p.civ.school.study,0);
    for(const id of schoolIds.slice(1)) assert.equal(p.civ.school[id].knowledge,id===subject?15:2);
    assert.equal(rules.prestigeSubject(subject),false);
});

test('Tier 4 clears Money, Time, rewards and lower progress', t => {
    const {engine, p, D, rules} = fund(t);
    assert.ok(rules.foundSchool('school'));
    assert.ok(rules.buildClassroom('school'));
    assert.ok(rules.buildClassroom('school'));
    assert.equal(rules.prestigeSubject('writing'), false);
    assert.ok(rules.startSemester('school', [
        {id: '1', teachers: 1, students: 5},
        {id: '2', teachers: 1, students: 5},
    ]));
    engine.advance(60);
    assert.ok(rules.startClass('school','1'));
    assert.equal(rules.schoolPrestigePreview('writing').gain,10);
    assert.equal(rules.buyUpgrade('market-contacts'), true);
    p.civ.trade.runs = 1;
    p.civ.trade.active.food = 1;
    p.civ.festival.runs = 1;
    p.civ.festival.bonus = 2;
    p.civ.festival.started.spring = true;
    p.civ.festival.levels.spring = 1;
    p.money.best = p.money.total = p.freeTime.best = p.freeTime.total = new D(100000);
    assert.equal(rules.prestigeSubject('writing'), true);
    assert.equal(rules.prestigeSubject('writing'), false);
    assert.deepEqual(schoolIds.slice(1).map(id => p.civ.school[id].knowledge), [0, 10, 0]);
    assert.equal(p.civ.school.study, 0);
    assert.deepEqual(schoolNodes(rules), ['school','writing']);
    assert.equal(rules.node('school').classrooms[0].remaining, 0);
    assert.equal(rules.node('school').canBuild, false);
    assert.equal(p.points.toNumber(), 2);
    assert.equal(p.shelter.points.toNumber(), 2);
    assert.equal(p.food.points.toNumber(), 10);
    assert.equal(p.organization.points.toNumber(), 0);
    for (const currency of [p.money, p.freeTime]) {
        for (const value of [currency.points, currency.best, currency.total]) assert.equal(value.toNumber(), 0);
    }
    assert.equal(p.civ.trade.upgrades['market-contacts'], false);
    assert.equal(p.civ.trade.active.food, 0);
    assert.equal(p.civ.trade.runs, 0);
    assert.equal(p.civ.festival.runs, 0);
    assert.equal(p.civ.festival.bonus, 1);
    assert.equal(p.civ.festival.levels.spring, 0);
    p.tab = 'math';
    assert.equal(game(t, engine.exportPlayer()).p.tab, 'school');
});

test('lower prestiges preserve Study and classrooms while releasing running classes', t => {
    const {engine, p, D, rules} = fund(t);
    assert.equal(rules.foundSchool('school'), true);
    assert.equal(rules.buildClassroom('school'), true);
    assert.equal(rules.startClass('school', '1'), true);
    engine.advance(60);
    assert.equal(rules.startClass('school', '1'), true);
    assert.match(rules.prestigePreview('craft').resetText, /running classes end/);
    assert.equal(rules.node('school').classrooms[0].remaining, 60, 'preview leaves the running class alone');
    assert.equal(rules.prestige('craft'), true);
    assert.equal(rules.node('school').classrooms[0].remaining, 0);
    assert.equal(p.civ.school.study, 5);
    assert.equal(rules.startClass('school', '1'), false, 'only two Population are available');

    p.points = new D(6);
    assert.equal(rules.startClass('school', '1'), true);
    p.civ.festival.runs = 1; p.civ.festival.levels.spring = 1;
    assert.equal(rules.prestige('freeTime'), true);
    assert.equal(rules.node('school').classrooms[0].remaining, 0);
    assert.equal(p.civ.school.study, 5);
    assert.equal(rules.node('school').canBuild, false);
});

test('earlier School of Math ownership migrates without giving access below Organization 20', t => {
    const {engine} = game(t);
    const raw = JSON.parse(atob(engine.exportPlayer()));
    raw.version = '1.08';
    raw.shelter.points = '0';
    raw.civ.school = {math: true};
    raw.civ.trade.upgrades['school-administration'] = true;
    for (const migrationMode of ['dev', 'prod']) {
        const loaded = game(t, btoa(JSON.stringify(raw)), migrationMode);
        assert.equal(loaded.rules.node('school').founded, true);
        assert.equal(loaded.rules.node('school').canBuild, false);
        assert.deepEqual(schoolNodes(loaded.rules), ['school']);
        assert.equal(Object.hasOwn(loaded.p.civ.trade.upgrades, 'school-administration'), false);
        assert.equal(loaded.p.civ.school.math.knowledge, 0);
    }
});

test('semester starts selected partial classes atomically and preserves paid crews through save/load', t => {
    const {engine, p, D, rules} = fund(t, 7);
    rules.foundSchool('school');
    rules.buildClassroom('school');
    rules.buildClassroom('school');
    const selections = [{id: '1', teachers: 1, students: 3}, {id: '2', teachers: 1, students: 2}];
    p.money.points = new D(2000);
    p.freeTime.points = new D(4999);
    const unchanged = engine.exportPlayer();
    assert.equal(rules.startSemester('school', selections), false);
    assert.equal(engine.exportPlayer(), unchanged, 'insufficient total Time starts no rooms and charges nothing');
    p.freeTime.points = new D(5000);
    p.points = new D(6);
    const understaffed = engine.exportPlayer();
    assert.equal(rules.startSemester('school', selections), false);
    assert.equal(engine.exportPlayer(), understaffed, 'insufficient total workers starts no rooms');
    p.points = new D(7);
    assert.equal(rules.semesterPreview('school', selections).workers, 7);
    assert.equal(rules.startSemester('school', selections), true);
    assert.equal(p.money.points.toNumber(), 0);
    assert.equal(p.freeTime.points.toNumber(), 0);
    assert.equal(rules.supply().availableWorkers, 0);
    selections[0].students = 5;
    const loaded = game(t, engine.exportPlayer());
    assert.equal(loaded.rules.supply().availableWorkers, 0);
    engine.advance(60);
    loaded.engine.advance(60);
    assert.equal(engine.exportPlayer(), loaded.engine.exportPlayer());
    assert.equal(p.civ.school.study, 5);
    assert.equal(rules.supply().availableWorkers, 7);
});

test('semester blocks late starts until the last active room finishes and validates the next selection', t => {
    const {engine, p, D, rules} = fund(t, 12);
    rules.foundSchool('school');
    rules.buildClassroom('school');
    rules.buildClassroom('school');
    const selections = [{id: '1', teachers: 0, students: 5}, {id: '2', teachers: 1, students: 2}];
    assert.equal(rules.startSemester('school', selections), true);
    assert.equal(p.civ.school.classrooms['1'].remaining, 0);
    engine.advance(10);
    selections[0].teachers = 1;
    const active = engine.exportPlayer();
    assert.equal(rules.semesterPreview('school', selections).canStart, false);
    assert.equal(rules.startSemester('school', selections), false);
    assert.equal(rules.startClass('school', '1'), false);
    assert.equal(engine.exportPlayer(), active);
    engine.advance(49);
    assert.equal(rules.startSemester('school', [selections[0]]), false);
    engine.advance(1);
    assert.equal(p.civ.school.study, 2);
    assert.ok(rules.semesterPreview('school', selections).canStart);
    const unchanged = engine.exportPlayer();
    for (const selection of [null, {}, [{id: 'missing', teachers: 1, students: 5}],
        [{id: '1', teachers: 1, students: 6}], [{id: '1', teachers: 2, students: 2}],
        [{id: '1', teachers: 1, students: 1.5}], [selections[0], selections[0]]]) {
        assert.equal(rules.startSemester('school', selection), false);
        assert.equal(engine.exportPlayer(), unchanged);
    }
    assert.equal(rules.startSemester('unknown', selections), false);
    assert.ok(rules.startSemester('school', selections));
    engine.advance(60);
    assert.equal(p.civ.school.study, 9);
    p.organization.points = new D(19);
    assert.equal(rules.startSemester('school', selections), false);
});
