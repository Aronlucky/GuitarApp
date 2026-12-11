// Run with: node tests/song-migration.cjs
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

function boot(html, memory) {
  const script = html.match(/<script>\s*'use strict';[\s\S]*?<\/script>/)[0].slice(8, -9);
  const nodes = new Map();
  const document = {
    querySelector(selector) {
      if (!nodes.has(selector)) nodes.set(selector, {
        addEventListener() {}, classList: { toggle() {} }, style: {},
        querySelectorAll() { return []; }
      });
      return nodes.get(selector);
    },
    querySelectorAll() { return []; },
    addEventListener() {}
  };
  const sandbox = {
    document, window: { addEventListener() {} }, navigator: {},
    location: { protocol: 'https:' }, history: { replaceState() {} },
    localStorage: {
      getItem(key) { return memory.get(key) ?? null; },
      setItem(key, value) { memory.set(key, value); }
    },
    setTimeout() {}, clearTimeout() {}
  };
  vm.runInNewContext(script, sandbox);
  return nodes;
}

for (const file of ['index.html', 'guitar-app.html']) {
  const html = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const memory = new Map();
  assert.match(boot(html, memory).get('#songList').innerHTML, /Wonderwall/);
  const songs = JSON.parse(memory.get('ga.songs.v1'));
  const witness = songs.find(s => s.id === 'witness');
  witness.ver = 1;
  witness.offset = 1.25;
  witness.chart = '[Am]';
  const custom = { ...songs[0], id: 'custom', title: 'My song', chart: '[C] Hello' };
  songs.push(custom);
  memory.set('ga.songs.v1', JSON.stringify(songs));
  const nodes = boot(html, memory);
  const migrated = JSON.parse(memory.get('ga.songs.v1'));
  const updated = migrated.find(s => s.id === 'witness');
  assert.equal(updated.ver, 2);
  assert.equal(updated.offset, 1.25);
  assert.notEqual(updated.chart, '[Am]');
  assert.deepEqual(migrated.find(s => s.id === 'custom'), custom);
  assert.match(nodes.get('#songList').innerHTML, /My song/);
  assert.equal(typeof nodes.get('#addSongBtn').onclick, 'function');
  // User-edited lyrics must not be overwritten during migration.
  updated.ver = 1;
  updated.chart = '[Am] My lyrics';
  memory.set('ga.songs.v1', JSON.stringify(migrated));
  boot(html, memory);
  const edited = JSON.parse(memory.get('ga.songs.v1')).find(s => s.id === 'witness');
  assert.equal(edited.ver, 2);
  assert.equal(edited.chart, '[Am] My lyrics');
  console.log(`${file}: song migration OK`);
}
