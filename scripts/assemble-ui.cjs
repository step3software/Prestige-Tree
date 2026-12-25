const fs = require('node:fs');
const path = require('node:path');

const nodeFiles = [
  'energy', 'food', 'water', 'shelter', 'craft', 'organization', 'money', 'time',
  'school', 'writing', 'math', 'science', 'statecraft', 'religion', 'innovation', 'philosophy', 'chrono', 'dimensions', 'education', 'culture',
];

const pad = (text, prefix) => text.split('\n').map(row => row ? prefix + row : '').join('\n');

// Expand local, whole-line directives before Vue compiles the single root.
// Both syntaxes deliberately accept only files inside ui/nodes or ui/shared.
function assembleUI(root) {
  const registered = new Set();

  function expand(file, parents = []) {
    const chain = [...parents, file];
    if (parents.includes(file)) throw new Error('Circular include: ' + chain.join(' -> '));
    const css = file.endsWith('.css');
    const directive = css
      ? /^( *)\/\* @include ((?:nodes|shared)\/[a-z-]+\.css) \*\/$/
      : /^( *)<!-- @(node|include) ([a-z./-]+) -->$/;
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    return source.trimEnd().split(/\r?\n/).map((line, index) => {
      if (!/@(?:include|node)\b/.test(line)) return line;
      const location = file + ':' + (index + 1);
      const match = directive.exec(line);
      if (!match) throw new Error(location + ' invalid directive: ' + line);
      const [, spaces, kind, name] = match;

      if (css) return pad(expand('ui/' + kind, chain), spaces);
      if (kind === 'include') {
        if (!/^shared\/[a-z-]+\.html$/.test(name)) throw new Error(location + ' invalid include ' + name);
        return pad(expand('ui/' + name, chain), spaces);
      }
      if (file !== 'index.html' || !nodeFiles.includes(name) || registered.has(name)) {
        throw new Error(location + ' unexpected or duplicate node ' + name);
      }
      registered.add(name);
      const id = name === 'time' ? 'freeTime' : name;
      const body = expand('ui/nodes/' + name + '.html', chain);
      return spaces + `<template v-if="selected.id === '${id}'">\n` +
        pad(body, spaces + '    ') + '\n' + spaces + '</template>';
    }).join('\n');
  }

  const html = expand('index.html');
  for (const name of nodeFiles) {
    if (!registered.has(name)) throw new Error('index.html missing node ' + name);
  }
  return {'index.html': html + '\n', 'civ.css': expand('civ.css') + '\n'};
}

module.exports = {assembleUI};
