const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {assembleUI} = require('../../scripts/assemble-ui.cjs');
const {createBalanceEngine} = require('../../scripts/balance/engine.cjs');

const root = path.resolve(__dirname, '../..');

test('every game node has one assembled layout in the Vue root', t => {
  const engine = createBalanceEngine();
  t.after(engine.dispose);
  const ui = assembleUI(root);
  const views = [...ui['index.html'].matchAll(/<template v-if="selected.id === '(\w+)'">/g)];
  assert.deepEqual(views.map(match => match[1]).sort(), Object.keys(engine.session.layerRegistry.layers).sort());
  for (const text of Object.values(ui)) assert.doesNotMatch(text, /@(node|include)\b/);
});

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prestige-ui-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  for (const file of ['index.html', 'civ.css', 'ui']) {
    fs.cpSync(path.join(root, file), path.join(dir, file), {recursive: true});
  }
  return dir;
}

test('rebuilding reads node HTML and CSS edits without a server or cache', t => {
  const dir = fixture(t);
  const before = assembleUI(dir);
  fs.appendFileSync(path.join(dir, 'ui/nodes/money.html'), '<p>Edited supplies</p>');
  fs.appendFileSync(path.join(dir, 'ui/nodes/money.css'), '.edited-supplies { margin: 0; }');
  const after = assembleUI(dir);
  assert.ok(!before['index.html'].includes('Edited supplies') && after['index.html'].includes('Edited supplies'));
  assert.ok(!before['civ.css'].includes('.edited-supplies') && after['civ.css'].includes('.edited-supplies'));
});

test('assembly identifies invalid registrations and includes at their source', t => {
  const dir = fixture(t);
  const shell = path.join(dir, 'index.html');
  const original = fs.readFileSync(shell, 'utf8');
  const money = '<!-- @node money -->';
  fs.writeFileSync(shell, original.replace(money, ''));
  assert.throws(() => assembleUI(dir), /index.html missing node money/);
  fs.writeFileSync(shell, original + '\n' + money);
  assert.throws(() => assembleUI(dir), /index.html:\d+ .*duplicate node money/);
  fs.writeFileSync(shell, original);
  const shared = path.join(dir, 'ui/shared/upgrades.html');
  fs.writeFileSync(shared, '<!-- @include shared/upgrades.html -->');
  assert.throws(() => assembleUI(dir), /Circular include: .*upgrades.html -> ui\/shared\/upgrades.html/);
  fs.writeFileSync(shared, '<!-- @include ../outside.html -->');
  assert.throws(() => assembleUI(dir), /upgrades.html:1 invalid include/);
  fs.writeFileSync(shared, '<!-- @include broken');
  assert.throws(() => assembleUI(dir), /upgrades.html:1 invalid directive/);
  fs.writeFileSync(shared, '<!-- @include shared/missing.html -->');
  assert.throws(() => assembleUI(dir), /missing.html/);
});
