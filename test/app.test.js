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
test('storykeeper: every card labelled; history and oral cards are sourced drafts; no placeholder text', async () => {
  const c = await (await call('/content.json')).json(), cards = c.story.keeper.cards;
  assert.equal(c.story.history, undefined);
  assert.equal(new Set(cards.map(x => x.id)).size, cards.length);
  for (const x of cards) {
    assert.ok(['history', 'oral', 'fiction', 'think'].includes(x.kind), x.id);
    assert.ok(['all', 'explorer'].includes(x.for), x.id);
    assert.ok(x.text.length > 5, x.id);
    if (x.kind === 'history' || x.kind === 'oral') { assert.equal(x.review, 'pending', x.id + ' must stay pending until reviewed'); assert.ok(x.source, x.id + ' needs a source'); }
  }
  assert.ok(cards.filter(x => x.for === 'all').length >= 3);
  assert.ok(cards.some(x => x.kind === 'fiction' && x.for === 'all'), 'junior must see a made-up label');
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
test('reference art is private; scene art is public', async () => {
  assert.equal((await fetch(base + '/api/admin/ref')).status, 401);
  assert.equal((await fetch(base + '/api/admin/ref/ref-01.jpg')).status, 401);
  assert.equal((await fetch(base + '/reference/ref-01.jpg')).status, 404);
  assert.equal((await call('/api/admin/ref')).status, 200);
  assert.equal((await call('/api/admin/ref/ref-20.jpg')).status, 200);
  assert.equal((await call('/api/admin/ref/..%2fserver.js')).status, 404);
  assert.equal((await fetch(base + '/art/scene-4.jpg')).status, 200);
});
test('word library: in admin with dictionary notes; hidden from children until reviewed (when drafts are off)', async () => {
  process.env.SHOW_DRAFT_WORDS = '0';
  const words = await (await call('/api/admin/words')).json(), lib = words.filter(w => w.lib);
  assert.ok(lib.length > 100, 'library words: ' + lib.length);
  assert.ok(lib.every(w => w.review === 'pending' && w.dict && w.edo));
  assert.ok(words.find(w => w.id === 'koyo').dict, 'existing words carry their dictionary note');
  const pubIds = () => call('/content.json').then(r => r.json()).then(c => c.words.concat(c.bank).map(w => w.id));
  const id = lib[0].id;
  assert.ok(!(await pubIds()).includes(id));
  await call('/api/admin/word/' + id, J('PATCH', { variety: 'Benin City', source: 'Agheyisi 1986' }));
  assert.equal((await call('/api/admin/word/' + id + '/review', J('POST', { status: 'reviewed', reviewer: 'Ada Test' }))).status, 200);
  assert.ok((await pubIds()).includes(id));
  delete process.env.SHOW_DRAFT_WORDS;
});
test('library v2: numbers 1-100 are in admin, hidden from children; dictionary search is reviewers only', async () => {
  const words = await (await call('/api/admin/words')).json(), n = w => w.num || ['n1', 'eva', 'eha', 'n4', 'n5', 'n6', 'n7', 'n8', 'n9', 'n10'].indexOf(w.id) + 1;
  const got = new Set(words.filter(n).map(n));
  for (let i = 1; i <= 100; i++) assert.ok(got.has(i), 'number ' + i + ' missing');
  assert.ok(words.filter(w => w.id.startsWith('num-')).every(w => w.lib && w.dict && w.dict.category === 'numbers'));
  process.env.SHOW_DRAFT_WORDS = '0';
  const pub = await (await call('/content.json')).json();
  delete process.env.SHOW_DRAFT_WORDS;
  assert.ok(!pub.bank.some(w => w.id.startsWith('num-')), 'unreviewed numbers stay hidden when drafts are off');
  const r = await (await call('/api/admin/dictionary?q=eva')).json();
  assert.ok(r.total > 0 && r.entries.length <= 40 && r.entries[0].pg);
  assert.ok((await call('/api/admin/orthography').then(x => x.json())).oral_vowels.length === 7);
  assert.equal((await fetch(base + '/api/admin/dictionary?q=eva')).status, 401);
  assert.notEqual((await fetch(base + '/library/edo-dictionary.json')).status, 200, 'dictionary file must not be public');
});
test('recording studio: voice label is stored with the recording', async () => {
  assert.equal((await call('/api/admin/word/iye/audio?speaker=Ada&consent=1&voice=female', mp3())).status, 200);
  assert.equal((await call('/api/admin/word/eva/audio?speaker=Ada&consent=1&voice=robot', mp3())).status, 200);
  const ws = await (await call('/api/admin/words')).json();
  assert.equal(ws.find(w => w.id === 'iye').audioMeta.voice, 'female');
  assert.equal(ws.find(w => w.id === 'eva').audioMeta.voice, '', 'unknown voice values are ignored');
});
test('drafts on (default): library numbers reach the games as pending words, with no audio', async () => {
  const pub = await (await call('/content.json')).json(), nums = pub.bank.filter(w => w.id.startsWith('num-'));
  assert.ok(nums.length >= 60, 'library numbers in games: ' + nums.length);
  assert.ok(nums.every(w => w.review === 'pending' && w.audio === null && w.num));
});
test('games: admin can change settings, hide and reorder; children get them; counters are anonymous', async () => {
  const g = await (await call('/api/admin/games')).json();
  assert.ok(g.schema.binum.params.length >= 5 && g.cfg.market.hearts === 3);
  assert.equal((await call('/api/admin/game/market', J('PUT', { hearts: 99, speed: 5, t: 'Edo Market!' }))).status, 200);
  let c = (await (await call('/content.json')).json()).gcfg.market;
  assert.equal(c.hearts, 9, 'clamped to max'); assert.equal(c.speed, 40, 'clamped to min'); assert.equal(c.t, 'Edo Market!');
  await call('/api/admin/game/drum', J('PUT', { off: true }));
  assert.equal((await (await call('/content.json')).json()).gcfg.drum.off, true);
  await call('/api/admin/games/order', J('POST', { order: ['drum', 'market', 'nonsense'] }));
  assert.deepEqual((await (await call('/content.json')).json()).gorder, ['drum', 'market']);
  await call('/api/admin/game/market', J('PUT', { reset: true })); await call('/api/admin/game/drum', J('PUT', { off: false }));
  assert.equal((await (await call('/content.json')).json()).gcfg.market.hearts, 3);
  assert.equal((await fetch(base + '/api/admin/games')).status, 401);
  assert.equal((await fetch(base + '/api/play', J('POST', { g: 'market', ev: 'start', lv: 'junior' }))).status, 200);
  assert.equal((await fetch(base + '/api/play', J('POST', { g: 'market', ev: 'done', lv: 'junior', st: 3 }))).status, 200);
  assert.equal((await fetch(base + '/api/play', J('POST', { g: 'hack', ev: 'start' }))).status, 400);
  const pl = await (await call('/api/admin/plays')).json();
  assert.equal(pl.totals.market.start, 1); assert.equal(pl.totals.market.done, 1);
  assert.ok(!JSON.stringify(pl).match(/127\.0\.0\.1|::1/), 'no IP address is stored');
});
test('adding a number from admin puts it in the game', async () => {
  const r = await (await call('/api/admin/words', J('POST', { text: 'testbini, 1000, 1000' }))).json();
  assert.equal(r.added, 1);
  const pub = await (await call('/content.json')).json();
  assert.ok(pub.bank.some(w => w.num === 1000 && w.edo === 'testbini'));
});
test('voice collection page: server says clearly when the invite code is not set', async () => {
  assert.equal((await call('/api/voice?word=x', { method: 'PUT', body: 'x' })).status, 503);
});
test('five wrong passwords lock the login', async () => {
  cookie = '';
  for (let i = 0; i < 5; i++) assert.equal((await call('/api/admin/login', J('POST', { password: 'x' }))).status, 401);
  assert.equal((await call('/api/admin/login', J('POST', { password: 'test-password-123' }))).status, 429);
});

test('app shell: every data-act has a handler and the game-app screens exist', () => {
  const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');
  const block = html.slice(html.indexOf('const acts = {'), html.indexOf('const SCENES'));
  const handlers = new Set([...block.matchAll(/^ {2}(\w+)\(/gm)].map(m => m[1]));
  const used = [...new Set([...html.matchAll(/data-act="(\w+)"/g)].map(m => m[1]))];
  for (const a of used) assert.ok(handlers.has(a), 'no handler for ' + a);
  for (const v of ['games', 'rewards', 'profile', 'settings', 'help', 'parent']) assert.match(html, new RegExp('^ {2}' + v + '\\(\\)\\{', 'm'), v);
  assert.match(html, /function pauseGame/); assert.match(html, /function parentCheck/);
});

test('art: every /img, icon and splash file the app and service worker use exists and is served as an image', async () => {
  const fs = require('fs'), path = require('path');
  const files = new Set();
  for (const f of ['public/index.html', 'public/sw.js', 'public/manifest.webmanifest'])
    for (const m of fs.readFileSync(path.join(__dirname, '..', f), 'utf8').matchAll(/['"(=](\/(?:img\/[\w\/.-]+|[\w-]+\.(?:png|webp|svg)))/g)) files.add(m[1]);
  assert.ok(files.size >= 12, 'found ' + files.size);
  for (const f of files) {
    const r = await fetch(base + f);
    assert.equal(r.status, 200, f);
    assert.match(r.headers.get('content-type'), /^image\//, f);
  }
});

test('playable mission: script is served, cached offline, and the story still has its three clues and number words', async () => {
  const r = await call('/mission-play.js');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /javascript/);
  assert.match(await r.text(), /Sneak & Follow/);
  assert.match(fs.readFileSync(path.join(__dirname, '../public/sw.js'), 'utf8'), /\/mission-play\.js/);
  assert.match(fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8'), /<script src="\/mission-play\.js"><\/script>/);
  const c = await (await call('/content.json')).json(), ids = [...c.words, ...(c.bank || [])].map(w => w.id);
  ['koyo', 'iye', 'erha', 'eva', 'eha'].forEach(i => assert.ok(ids.includes(i), 'word ' + i));
  assert.deepEqual(c.story.clues.map(x => x.id), ['c1', 'c2', 'c3']);
});
