const { test } = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const lib = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'library', f), 'utf8'));
test('library data files are present and well formed', () => {
  const d = lib('dictionary.json'), n = lib('numbers.json');
  assert.ok(d.length > 3000 && d.every(e => e.edo && typeof e.en === 'string'));
  for (let i = 1; i <= 100; i++) assert.ok(n.some(x => x.num === i && x.edo && x.en), 'number ' + i);
  assert.ok([140, 200, 1000, 2000].every(i => n.some(x => x.num === i)));
});
