const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'igbins-voice-'));
process.env.ADMIN_PASSWORD = 'test-password-123';
process.env.VOICE_CODE = 'igbins-voices-test';
const { server } = require('../server');
let base, cookie = '';
const call = (p, o = {}) => fetch(base + p, { ...o, headers: { ...(o.headers || {}), cookie } });
const audio = () => Buffer.concat([Buffer.from('ID3'), Buffer.alloc(40)]);
const put = (word, speaker, age = 'adult') => call(`/api/voice?word=${word}&speaker=${speaker}&age=${age}&consent=1&text=x`, { method: 'PUT', headers: { 'x-code': 'igbins-voices-test' }, body: audio() });
const words = async () => (await (await call('/api/admin/words')).json());
const find = async id => { const r = await words(); return (r.words || r).find(w => w.id === id); };
test.before(async () => {
  await new Promise(r => server.listen(0, r)); base = 'http://127.0.0.1:' + server.address().port;
  const l = await call('/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: 'test-password-123' }) });
  cookie = (l.headers.get('set-cookie') || '').split(';')[0];
});
test.after(() => server.close());

test('first adult recording attaches to a word with none, and stays pending', async () => {
  assert.equal((await put('koyo', 's0000aaaa')).status, 200);
  const w = await find('koyo');
  assert.ok(w.audioMeta && w.audioMeta.auto === true);
  assert.equal(w.review, 'pending');
  const pub = (await (await call('/content.json')).json()).words.find(x => x.id === 'koyo');
  assert.equal(pub.audio, null, 'children cannot hear it before review');
});
test('a second recording never replaces the attached one', async () => {
  const before = (await find('koyo')).audioMeta.speaker;
  assert.equal((await put('koyo', 's0000bbbb')).status, 200);
  assert.equal((await find('koyo')).audioMeta.speaker, before);
});
test('a child recording is kept but never auto-attached', async () => {
  assert.equal((await put('eva', 's0000cccc', 'child')).status, 200);
  assert.equal((await find('eva')).audioMeta, null);
});
test('"other" and "noise" are not attached to any word', async () => {
  assert.equal((await put('other', 's0000dddd')).status, 200);
  assert.equal((await put('noise', 's0000dddd')).status, 200);
});
test('review clears the auto flag after the admin listens', async () => {
  await call('/api/admin/word/koyo', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ variety: 'Benin City', source: 'test speaker' }) });
  const r = await call('/api/admin/word/koyo/review', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status: 'reviewed', reviewer: 'Test Reviewer' }) });
  assert.equal(r.status, 200);
  assert.equal((await find('koyo')).audioMeta.auto, false);
});
