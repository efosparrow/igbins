const { test } = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const lib = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'library', f), 'utf8'));
test('library data files are present and well formed', () => {
  const d = lib('dictionary.json'), n = lib('numbers.json');
  assert.ok(d.length > 3000 && d.every(e => e.edo && typeof e.en === 'string'));
  for (let i = 1; i <= 100; i++) assert.ok(n.some(x => x.num === i && x.edo && x.en), 'number ' + i);
  assert.ok([140, 200, 1000, 2000].every(i => n.some(x => x.num === i)));
});

test('master library v1.5 dictionary: media names point at real files, no flipped English headwords', () => {
  const d = lib('dictionary.json'), pub = f => path.join(__dirname, '..', 'public', f);
  assert.ok(d.length > 5000);
  for (const e of d.filter(x => x.audio).slice(0, 400)) assert.ok(fs.existsSync(pub('audio-lib/' + e.audio)), 'audio ' + e.audio);
  for (const e of d.filter(x => x.img)) assert.ok(fs.existsSync(pub('img/words/' + e.img)), 'image ' + e.img);
  assert.ok(d.some(e => e.edo === 'osikpalo' && e.en === 'Agama lizard' && e.img && e.audio));
  assert.ok(!d.some(e => e.edo === 'Agama lizard'));
});

test('master library v2.0: no duplicates, no index numbers on headwords, proverbs shipped', () => {
  const d = lib('dictionary.json'), flat = t => t.normalize('NFD').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  assert.ok(d.length > 5000);
  assert.ok(!d.some(e => /\d/.test(e.edo)), 'headword with a number');
  const keys = d.map(e => flat(e.edo) + '|' + flat(e.en));
  assert.strictEqual(new Set(keys).size, keys.length, 'duplicate headword + meaning');
  assert.ok(!d.some(e => e.id === 'e1029_1028'), 'removed numbered OCR record is back');
  const p = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'proverbs.json'), 'utf8'));
  assert.ok(p.length >= 90 && p.every(x => x.edo && x.literal)); // meaning is optional: V2.5 has none for some
});
