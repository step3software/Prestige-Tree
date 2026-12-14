const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

function game(t, save, migrationMode = 'prod') {
    const engine = createBalanceEngine(save, {migrationMode});
    t.after(engine.dispose);
    const p = engine.player;
    return {engine, p, D: p.points.constructor, rules: engine.session.modRules.civilization};
}
const schoolIds = ['math', 'writing', 'science'];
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

test('Organization 20 reveals three $10,000 schools and classrooms cost $100, then $10,000', t => {
    const {engine, p, D, rules} = fund(t);
    p.organization.points = new D(19);
    p.organization.best = new D(100);
    assert.deepEqual(schoolNodes(rules), []);
    assert.equal(rules.foundSchool('math'), false);
    assert.equal(rules.buyUpgrade('school-administration'), false);

    p.organization.points = new D(20);
    assert.deepEqual(schoolNodes(rules), schoolIds);
    p.money.points = new D(9999);
    assert.equal(rules.foundSchool('math'), false);
    p.money.points = new D(40100);
    for (const id of schoolIds) {
        assert.equal(rules.foundSchool(id), true);
        assert.equal(rules.foundSchool(id), false);
    }
    assert.equal(p.money.points.toNumber(), 10100);
    assert.equal(Object.hasOwn(p.math, 'points'), false);
    assert.equal(rules.buildClassroom('math'), true);
    assert.equal(p.money.points.toNumber(), 10000);
    assert.equal(rules.buildClassroom('math'), true);
    assert.equal(p.money.points.toNumber(), 0);
    assert.equal(rules.node('math').nextClassroomCost, 1000000);
    assert.equal(rules.node('writing').nextClassroomCost, 100);
    const before = engine.exportPlayer();
    assert.equal(rules.buildClassroom('math'), false);
    assert.equal(engine.exportPlayer(), before);
});

test('class charges $1,000 and 5,000 Time once, reserves six workers, and pays five Study on second 60', t => {
    const {engine, p, D, rules} = fund(t, 6);
    assert.equal(rules.foundSchool('math'), true);
    assert.equal(rules.buildClassroom('math'), true);
    assert.equal(rules.buildClassroom('math'), true);
    p.money.points = new D(1000);
    p.freeTime.points = new D(4999);
    const before = engine.exportPlayer();
    assert.equal(rules.startClass('math', '1'), false);
    assert.equal(engine.exportPlayer(), before);

    p.freeTime.points = new D(5000);
    p.civ.festival.earned = 5000;
    assert.equal(rules.startClass('math', '1'), true);
    assert.equal(p.money.points.toNumber(), 0);
    assert.equal(p.freeTime.points.toNumber(), 0);
    assert.equal(p.civ.festival.earned, 0);
    assert.equal(rules.supply().availableWorkers, 0);
    p.money.points = new D(1000);
    p.freeTime.points = new D(5000);
    assert.equal(rules.startClass('math', '1'), false);
    assert.equal(rules.startClass('math', '2'), false);

    engine.advance(59);
    assert.equal(p.civ.school.math.study, 0);
    assert.equal(p.freeTime.points.toNumber(), 5000);
    const loaded = game(t, engine.exportPlayer());
    loaded.engine.advance(1);
    engine.advance(1);
    assert.equal(engine.exportPlayer(), loaded.engine.exportPlayer());
    assert.equal(p.civ.school.math.study, 5);
    assert.equal(p.civ.school.math.knowledge, 0);
    assert.equal(rules.supply().availableWorkers, 6);
    engine.advance(1);
    assert.equal(p.civ.school.math.study, 5);
});

test('independent classrooms and schools share workers and pay their own Study', t => {
    const {engine, p, D, rules} = fund(t, 18);
    for (const id of ['math', 'science']) {
        assert.equal(rules.foundSchool(id), true);
        assert.equal(rules.buildClassroom(id), true);
        assert.equal(rules.startClass(id, '1'), true);
    }
    assert.equal(rules.buildClassroom('math'), true);
    assert.equal(rules.startClass('math', '2'), true);
    assert.equal(rules.supply().availableWorkers, 0);
    p.points = new D(17);
    engine.advance(1);
    assert.equal(rules.node('math').classrooms[0].remaining, 59);
    assert.equal(rules.node('math').classrooms[1].remaining, 59);
    assert.equal(rules.node('science').classrooms[0].remaining, 0);
    assert.equal(rules.supply().availableWorkers, 5);
    engine.advance(59);
    assert.equal(p.civ.school.math.study, 10);
    assert.equal(p.civ.school.science.study, 0);
    assert.equal(rules.startClass('science', '1'), true);
    engine.advance(60);
    assert.equal(p.civ.school.math.study, 10);
    assert.equal(p.civ.school.science.study, 5);
});

test('Tier 4 converts all subjects and clears Money, Time, rewards and lower progress', t => {
    const {engine, p, D, rules} = fund(t);
    for (const id of ['math', 'writing', 'science']) {
        assert.equal(rules.foundSchool(id), true);
        assert.equal(rules.buildClassroom(id), true);
    }
    assert.equal(rules.prestigeSchools(), false);
    assert.equal(rules.startClass('math', '1'), true);
    assert.equal(rules.startClass('writing', '1'), true);
    engine.advance(60);
    assert.equal(rules.startClass('science', '1'), true);
    assert.deepEqual(rules.schoolPrestigePreview().conversions.map(({id, gain}) => [id, gain]), [['math', 5], ['writing', 5]]);
    assert.equal(rules.buyUpgrade('market-contacts'), true);
    p.civ.trade.runs = 1;
    p.civ.trade.active.food = 1;
    p.civ.festival.runs = 1;
    p.civ.festival.bonus = 2;
    p.civ.festival.started.spring = true;
    p.civ.festival.levels.spring = 1;
    p.money.best = p.money.total = p.freeTime.best = p.freeTime.total = new D(100000);
    assert.equal(rules.prestigeSchools(), true);
    assert.equal(rules.prestigeSchools(), false);
    assert.deepEqual(schoolIds.map(id => p.civ.school[id].knowledge), [5, 5, 0]);
    assert.deepEqual(schoolIds.map(id => p.civ.school[id].study), [0, 0, 0]);
    assert.deepEqual(schoolNodes(rules), schoolIds);
    assert.equal(rules.node('science').classrooms[0].remaining, 0);
    assert.equal(rules.node('science').canBuild, false);
    assert.equal(p.points.toNumber(), 5);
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
    assert.equal(game(t, engine.exportPlayer()).p.tab, 'math');
});

test('lower prestiges preserve Study and classrooms while releasing running classes', t => {
    const {engine, p, D, rules} = fund(t);
    assert.equal(rules.foundSchool('math'), true);
    assert.equal(rules.buildClassroom('math'), true);
    assert.equal(rules.startClass('math', '1'), true);
    engine.advance(60);
    assert.equal(rules.startClass('math', '1'), true);
    assert.match(rules.prestigePreview('craft').resetText, /running classes end/);
    assert.equal(rules.node('math').classrooms[0].remaining, 60, 'preview leaves the running class alone');
    assert.equal(rules.prestige('craft'), true);
    assert.equal(rules.node('math').classrooms[0].remaining, 0);
    assert.equal(p.civ.school.math.study, 5);
    assert.equal(rules.startClass('math', '1'), false, 'only five Population are available');

    p.points = new D(6);
    assert.equal(rules.startClass('math', '1'), true);
    assert.equal(rules.prestige('freeTime'), true);
    assert.equal(rules.node('math').classrooms[0].remaining, 0);
    assert.equal(p.civ.school.math.study, 5);
    assert.equal(rules.node('math').canBuild, false);
});

test('earlier School of Math ownership migrates without giving access below Organization 20', t => {
    const {engine} = game(t);
    const raw = JSON.parse(atob(engine.exportPlayer()));
    raw.civ.school = {math: true};
    raw.civ.trade.upgrades['school-administration'] = true;
    for (const migrationMode of ['dev', 'prod']) {
        const loaded = game(t, btoa(JSON.stringify(raw)), migrationMode);
        assert.equal(loaded.rules.node('math').founded, true);
        assert.equal(loaded.rules.node('math').canBuild, false);
        assert.deepEqual(schoolNodes(loaded.rules), ['math']);
        assert.equal(Object.hasOwn(loaded.p.civ.trade.upgrades, 'school-administration'), false);
        assert.equal(loaded.p.civ.school.math.knowledge, 0);
    }
});

test('semester starts selected partial classes atomically and preserves paid crews through save/load', t => {
    const {engine, p, D, rules} = fund(t, 7);
    rules.foundSchool('math');
    rules.buildClassroom('math');
    rules.buildClassroom('math');
    const selections = [{id: '1', teachers: 1, students: 3}, {id: '2', teachers: 1, students: 2}];
    p.money.points = new D(2000);
    p.freeTime.points = new D(4999);
    const unchanged = engine.exportPlayer();
    assert.equal(rules.startSemester('math', selections), false);
    assert.equal(engine.exportPlayer(), unchanged, 'insufficient total Time starts no rooms and charges nothing');
    p.freeTime.points = new D(5000);
    p.points = new D(6);
    const understaffed = engine.exportPlayer();
    assert.equal(rules.startSemester('math', selections), false);
    assert.equal(engine.exportPlayer(), understaffed, 'insufficient total workers starts no rooms');
    p.points = new D(7);
    assert.equal(rules.semesterPreview('math', selections).workers, 7);
    assert.equal(rules.startSemester('math', selections), true);
    assert.equal(p.money.points.toNumber(), 0);
    assert.equal(p.freeTime.points.toNumber(), 0);
    assert.equal(rules.supply().availableWorkers, 0);
    selections[0].students = 5;
    const loaded = game(t, engine.exportPlayer());
    assert.equal(loaded.rules.supply().availableWorkers, 0);
    engine.advance(60);
    loaded.engine.advance(60);
    assert.equal(engine.exportPlayer(), loaded.engine.exportPlayer());
    assert.equal(p.civ.school.math.study, 5);
    assert.equal(rules.supply().availableWorkers, 7);
});

test('semester skips unselected and running rooms and rejects malformed or duplicate selections', t => {
    const {engine, p, D, rules} = fund(t, 12);
    rules.foundSchool('math');
    rules.buildClassroom('math');
    rules.buildClassroom('math');
    const selections = [{id: '1', teachers: 0, students: 5}, {id: '2', teachers: 1, students: 2}];
    assert.equal(rules.startSemester('math', selections), true);
    assert.equal(p.civ.school.math.classrooms['1'].remaining, 0);
    engine.advance(10);
    selections[0].teachers = 1;
    const money = p.money.points.toNumber(), time = p.freeTime.points.toNumber();
    assert.equal(rules.startSemester('math', selections), true);
    assert.equal(p.civ.school.math.classrooms['2'].remaining, 50);
    assert.equal(p.money.points.toNumber(), money - 1000);
    assert.equal(p.freeTime.points.toNumber(), time - 5000);
    const unchanged = engine.exportPlayer();
    for (const selection of [null, {}, [{id: 'missing', teachers: 1, students: 5}],
        [{id: '1', teachers: 1, students: 6}], [{id: '1', teachers: 2, students: 2}],
        [{id: '1', teachers: 1, students: 1.5}], [selections[0], selections[0]]]) {
        assert.equal(rules.startSemester('math', selection), false);
        assert.equal(engine.exportPlayer(), unchanged);
    }
    assert.equal(rules.startSemester('unknown', selections), false);
    p.organization.points = new D(19);
    assert.equal(rules.startSemester('math', selections), false);
});
