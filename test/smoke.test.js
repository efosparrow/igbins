const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const { server } = require('../server');
const content = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/content.json'), 'utf8'));

test('five words, each flagged pending review', () => {
  assert.equal(content.words.length, 5);
  for (const w of content.words) {
    assert.ok(w.id && w.edo && w.en && w.icon);
    assert.equal(w.review, 'pending');
  }
});

test('server serves pages, health check, 404s and blocks traversal', async () => {
  await new Promise(r => server.listen(0, r));
  const get = p => fetch('http://127.0.0.1:' + server.address().port + p);
  assert.equal((await get('/')).status, 200);
  assert.equal((await get('/healthz')).status, 200);
  assert.equal((await get('/content.json')).status, 200);
  assert.equal((await get('/sw.js')).status, 200);
  assert.equal((await get('/nope')).status, 404);
  assert.notEqual((await get('/..%2fserver.js')).status, 200);
  server.close();
});

test('/api/words lists words and hides audio until reviewed', async () => {
  await new Promise(r => server.listen(0, r));
  const r = await fetch('http://127.0.0.1:' + server.address().port + '/api/words');
  assert.equal(r.status, 200);
  const { words } = await r.json();
  assert.ok(words.length >= 5);
  for (const w of words) {
    assert.ok(w.key && w.edo && w.english);
    if (!w.reviewed) assert.equal(w.audioUrl, '');
  }
  server.close();
});
