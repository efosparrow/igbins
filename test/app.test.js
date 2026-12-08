const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'igbins-'));
process.env.ADMIN_PASSWORD = 'test-password-123';
const { server } = require('../server');
let base, cookie = '';
const call = (p, o = {}) => fetch(base + p, { ...o, headers: { ...(o.headers || {}), cookie } });
const J = (m, b) => ({ method: m, headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
const word = async () => (await (await call('/content.json')).json()).words.find(w => w.id === 'koyo');
const mp3 = () => ({ method: 'PUT', headers: { 'content-type': 'application/octet-stream' }, body: Buffer.concat([Buffer.from('ID3'), Buffer.alloc(40)]) });
test.before(async () => { await new Promise(r => server.listen(0, r)); base = 'http://127.0.0.1:' + server.address().port; });
test.after(() => server.close());

test('seed: five words, all pending, no audio', async () => {
  const seed = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/content.json'), 'utf8'));
  assert.equal(seed.words.length, 5);
  for (const w of (await (await call('/content.json')).json()).words) { assert.equal(w.review, 'pending'); assert.equal(w.audio, null); }
});
test('pages, health, 404 and traversal', async () => {
  for (const p of ['/', '/healthz', '/sw.js', '/admin']) assert.equal((await call(p)).status, 200);
  assert.equal((await call('/nope')).status, 404);
  assert.notEqual((await call('/..%2fserver.js')).status, 200);
});
test('admin API needs sign-in; wrong password refused', async () => {
  assert.equal((await call('/api/admin/words')).status, 401);
  assert.equal((await call('/api/admin/login', J('POST', { password: 'nope' }))).status, 401);
  const r = await call('/api/admin/login', J('POST', { password: 'test-password-123' }));
  assert.equal(r.status, 200); cookie = r.headers.getSetCookie()[0].split(';')[0];
  assert.equal((await call('/api/admin/words')).status, 200);
});
test('review needs reviewer, variety and source; then goes public', async () => {
  assert.equal((await call('/api/admin/word/koyo/review', J('POST', { status: 'reviewed', reviewer: 'Ada Test' }))).status, 400);
  await call('/api/admin/word/koyo', J('PATCH', { variety: 'Benin City', source: 'Teacher check' }));
  assert.equal((await call('/api/admin/word/koyo/review', J('POST', { status: 'reviewed', reviewer: '' }))).status, 400);
  assert.equal((await call('/api/admin/word/koyo/review', J('POST', { status: 'reviewed', reviewer: 'Ada Test' }))).status, 200);
  assert.equal((await word()).review, 'reviewed');
});
test('changing the spelling sends the word back to pending', async () => {
  await call('/api/admin/word/koyo', J('PATCH', { edo: 'Kóyo!' }));
  assert.equal((await word()).review, 'pending');
});
test('recordings: consent and real audio required; hidden until reviewed', async () => {
  assert.equal((await call('/api/admin/word/koyo/audio?speaker=Ada', mp3())).status, 400);
  const bad = { method: 'PUT', headers: { 'content-type': 'application/octet-stream' }, body: Buffer.from('this is not audio at all') };
  assert.equal((await call('/api/admin/word/koyo/audio?speaker=Ada&consent=1', bad)).status, 400);
  assert.equal((await call('/api/admin/word/koyo/audio?speaker=Ada&consent=1', mp3())).status, 200);
  assert.equal((await call('/audio/koyo.mp3')).status, 404);
  assert.equal((await word()).audio, null);
  await call('/api/admin/word/koyo/review', J('POST', { status: 'reviewed', reviewer: 'Ada Test' }));
  const w = await word(); assert.ok(w.audio);
  const a = await call(w.audio); assert.equal(a.status, 200); assert.equal(a.headers.get('content-type'), 'audio/mpeg');
});
test('change log and backup', async () => {
  const log = await (await call('/api/admin/log')).json();
  assert.ok(log.some(l => l.action === 'reviewed' && l.who === 'Ada Test'));
  assert.ok(!JSON.stringify(log).includes('test-password-123'));
  assert.equal((await call('/api/admin/backup')).status, 200);
});
test('five wrong passwords lock the login', async () => {
  cookie = '';
  for (let i = 0; i < 5; i++) assert.equal((await call('/api/admin/login', J('POST', { password: 'x' }))).status, 401);
  assert.equal((await call('/api/admin/login', J('POST', { password: 'test-password-123' }))).status, 429);
});
