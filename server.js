const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, 'public');
const ON_RAILWAY = !!process.env.RAILWAY_ENVIRONMENT, VOL = process.env.RAILWAY_VOLUME_MOUNT_PATH || '';
const DATA = process.env.DATA_DIR || VOL || path.join(__dirname, 'data');
const PERSISTENT = !ON_RAILWAY || !!(VOL && path.resolve(DATA).startsWith(path.resolve(VOL)));
const ADMIN_PW = process.env.ADMIN_PASSWORD || '';
if (ON_RAILWAY && !ADMIN_PW && require.main === module) { console.error('ADMIN_PASSWORD is required on Railway'); process.exit(1); }
fs.mkdirSync(path.join(DATA, 'audio'), { recursive: true }); fs.mkdirSync(path.join(DATA, 'backups'), { recursive: true });

// ---- store: one JSON file on the volume (written atomically) ----
const SEED = JSON.parse(fs.readFileSync(path.join(ROOT, 'content.json'), 'utf8'));
const FILE = path.join(DATA, 'store.json');
const ALL = SEED.words.concat(SEED.bank || []);
const fresh = w => ({ ...w, variety: '', source: '', reviewer: '', reviewedAt: '', audioMeta: null });
let store;
const save = () => { fs.writeFileSync(FILE + '.tmp', JSON.stringify(store)); fs.renameSync(FILE + '.tmp', FILE); };
try { store = JSON.parse(fs.readFileSync(FILE, 'utf8')); }
catch { store = { words: ALL.map(fresh), log: [] }; save(); }
{ // one-time clean-up: drop words that came from the removed word library (a copy of the old store is kept first; audio files are not deleted)
  const keep = store.words.filter(w => !w.lib);
  if (keep.length !== store.words.length) {
    const bak = path.join(DATA, 'store-before-library-removal.json');
    if (!fs.existsSync(bak)) fs.writeFileSync(bak, JSON.stringify(store));
    store.words = keep; save();
  }
}
const missing = ALL.filter(w => !store.words.some(x => x.id === w.id)); // words added in a later version
if (missing.length) { store.words.push(...missing.map(fresh)); save(); }
// ---- Edo-Bini learning library (library/): numbers go into the game, the dictionary stays a searchable reference ----
const readLib = f => { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'library', f), 'utf8')); } catch { return []; } };
const DICT = readLib('dictionary.json'), LIBNUMS = readLib('numbers.json'), LIBWORDS = readLib('game-words.json');
{ // link pictures at startup: a file in public/img/words named as in library/image-plan.json joins its word
  const plan = readLib('image-plan.json'), byKey = new Map([...(plan.to_create || []), ...(plan.done || [])].map(x => [x.id + '|' + x.word, x.file]));
  let n = 0;
  for (const e of DICT) { const f = byKey.get(e.id + '|' + e.edo); if (f && !e.img && fs.existsSync(path.join(ROOT, 'img', 'words', f))) { e.img = f; n++; } }
  if (n) console.log('Linked ' + n + ' new pictures');
}
{ // add library numbers the store does not have yet; never touches existing words, spellings, reviews or recordings
  const have = new Set(store.words.map(w => w.num || (/^n(\d+)$/.exec(w.id) || [])[1] * 1 || 0).filter(Boolean)); ['eva', 'eha'].forEach((id, i) => store.words.some(w => w.id === id) && have.add(i + 2));
  const add = LIBNUMS.filter(n => !have.has(n.num)).map(n => fresh({ id: 'n' + n.num, edo: n.edo, en: n.en, num: n.num, icon: 'hello', audio: null, review: 'pending', libnum: true }));
  const ids = new Set(store.words.map(w => w.id)), fin = add.filter(w => !ids.has(w.id));
  if (fin.length) { store.words.push(...fin); save(); }
}
{ // library v1.3 spelling correction (initial e -> ẹ) for library drafts already saved; reviewed words are never changed
  let n = 0;
  for (const w of store.words) if (w.src === 'library' && w.review !== 'reviewed' && /^e/i.test(w.edo) && LIBWORDS.some(x => x.edo.toLowerCase() === 'ẹ' + w.edo.slice(1).toLowerCase())) { w.edo = (w.edo[0] === 'E' ? 'Ẹ' : 'ẹ') + w.edo.slice(1); n++; }
  if (n) save();
}
{ // curated everyday words from the dictionary go into Bini Words as drafts (admin can switch them off in Games > Bini Words)
  const ids = new Set(store.words.map(w => w.id)), has = w => store.words.some(x => x.edo.toLowerCase() === w.edo.toLowerCase() || x.en.toLowerCase() === w.en.toLowerCase());
  const add = LIBWORDS.filter(w => !ids.has('l-' + w.edo) && !has(w)).map(w => fresh({ id: 'l-' + w.edo, edo: w.edo, en: w.en, icon: 'hello', audio: null, review: 'pending', src: 'library', source: 'Agheyisi Edo-Bini dictionary (library)' }));
  if (add.length) { store.words.push(...add); save(); }
}
// ---- game settings (admin can change every game) and anonymous play counters ----
const P = (k, label, def, min, max, help) => ({ k, label, def, min, max, help });
const GAME_SCHEMA = {
  binum: { name: 'Bini Numbers', params: [P('start', 'Numbers in stage 1 (1 up to this)', 10, 3, 200, 'Stage 1 asks numbers from 1 up to this value.'), P('step', 'Add this many numbers each stage', 10, 0, 100, 'Stage 2 reaches start + step, and so on, until every number is in.'), P('questions', 'Questions per stage', 8, 3, 20), P('pass', 'Right answers needed to pass', 6, 1, 20), P('choices', 'Answer choices on screen', 3, 2, 4), P('tries', 'Tries before practice is required', 3, 1, 9), P('allFrom', 'From this stage use every number (0 = never)', 0, 0, 50)] },
  biword: { name: 'Bini Words', params: [P('questions', 'Questions per stage', 8, 3, 20), P('pass', 'Right answers needed to pass', 6, 1, 20), P('choices', 'Answer choices on screen', 3, 2, 4), P('tries', 'Tries before practice is required', 3, 1, 9), P('lib', 'Use the dictionary library words (1 = yes, 0 = no)', 1, 0, 1)] },
  market: { name: 'The Great Edo Market', params: [P('goalJ', 'Junior: items to catch, stage 1', 6, 2, 30), P('goalStepJ', 'Junior: extra items each stage', 2, 0, 10), P('goalE', 'Explorer: coin target, stage 1', 14, 5, 60), P('goalStepE', 'Explorer: extra coins each stage', 5, 0, 20), P('hearts', 'Hearts (mistakes allowed)', 3, 1, 9), P('speed', 'Fall speed (pixels per second)', 110, 40, 400), P('speedStep', 'Faster each stage by', 12, 0, 60), P('spawn', 'Seconds between falling items', 1, .3, 3), P('wanted', 'Junior: how often a needed item falls (%)', 50, 20, 100), P('timeE', 'Explorer: time limit in seconds (0 = none)', 75, 0, 300)] },
  catch: { name: 'Word Catch', params: [P('goalJ', 'Junior: bubbles to catch', 10, 3, 40), P('goalE', 'Explorer: bubbles to catch', 16, 3, 60), P('livesJ', 'Junior: lives (0 = no lives)', 5, 0, 9), P('livesE', 'Explorer: lives', 3, 1, 9), P('speedJ', 'Junior: bubble speed', 55, 20, 300), P('speedE', 'Explorer: bubble speed', 100, 20, 400), P('gapJ', 'Junior: seconds between bubbles', 1.2, .3, 4), P('gapE', 'Explorer: seconds between bubbles', .8, .3, 4)] },
  drum: { name: 'Rhythm Lock', params: [P('roundsJ', 'Junior: rounds to open the door', 4, 1, 12), P('roundsE', 'Explorer: rounds to open the door', 6, 1, 12), P('lenJ', 'Junior: beats in round 1', 3, 2, 8), P('lenE', 'Explorer: beats in round 1', 4, 2, 8), P('gap', 'Milliseconds between beats', 600, 250, 1200)] },
};
const gdef = id => Object.fromEntries((GAME_SCHEMA[id] ? GAME_SCHEMA[id].params : []).map(p => [p.k, p.def]));
store.gcfg = store.gcfg && typeof store.gcfg === 'object' ? store.gcfg : {};
store.gorder = Array.isArray(store.gorder) ? store.gorder : [];
store.plays = store.plays && typeof store.plays === 'object' ? store.plays : {};
const gcfgFor = id => { const o = store.gcfg[id] || {}, v = { ...gdef(id) }; for (const k of Object.keys(v)) if (typeof o[k] === 'number') v[k] = o[k]; return { ...v, off: !!o.off, t: o.t || '', d: o.d || '' }; };
const gcfgPublic = () => Object.fromEntries(Object.keys(GAME_SCHEMA).map(id => [id, gcfgFor(id)]));
const GAME_IDS = ['binum', 'biword', 'market', 'catch', 'drum'];
const dayOf = () => new Date().toISOString().slice(0, 10);
function countPlay(b, ip) { // anonymous: game, event, level only. No name, no IP, no device id is stored.
  const g = str(b.g, 12), ev = str(b.ev, 8), lv = b.lv === 'explorer' ? 'explorer' : 'junior';
  if (!GAME_IDS.includes(g) || !['start', 'done', 'lost'].includes(ev)) return false;
  const now = Date.now(), r = plays.get(ip) || { n: 0, t: now }; if (now - r.t > 6e4) { r.n = 0; r.t = now; } if (++r.n > 120) return false; plays.set(ip, r);
  const d = store.plays[dayOf()] = store.plays[dayOf()] || {}, x = d[g] = d[g] || { start: 0, done: 0, lost: 0, junior: 0, explorer: 0, secs: 0, stage: 0 };
  x[ev]++; if (ev === 'start') x[lv]++;
  if (ev !== 'start') { x.secs += Math.min(3600, Math.max(0, +b.s || 0)); x.stage += Math.min(999, Math.max(0, +b.st || 0)); }
  Object.keys(store.plays).sort().slice(0, -90).forEach(k => delete store.plays[k]);
  return true;
}
const plays = new Map();
let playSave = null;
const addLog = (who, action, id, detail) => { store.log.unshift({ t: new Date().toISOString(), who, action, id, detail }); store.log = store.log.slice(0, 500); };
const pub = w => ({ img: MEDIA.wordImg(w) || undefined, lib: w.src === 'library' ? 1 : undefined, num: w.num || undefined, id: w.id, edo: w.edo, en: w.en, icon: (ALL.find(x => x.id === w.id) || w).icon, review: w.review,
  audio: w.review === 'reviewed' && w.audioMeta ? `/audio/${w.id}.${w.audioMeta.ext}?v=${w.audioMeta.v}` : MEDIA.wordAudio(w) });
const inBank = w => !SEED.words.some(x => x.id === w.id);
const publicContent = () => ({ ...SEED, gcfg: gcfgPublic(), gorder: store.gorder, words: store.words.filter(w => !inBank(w)).map(pub), bank: store.words.filter(w => inBank(w) && !w.hidden).map(pub).concat(MEDIA.gameBank(store.words.map(w => w.edo.toLowerCase()))) });
function backup() { // daily copy, last 7 kept
  const f = path.join(DATA, 'backups', 'store-' + new Date().toISOString().slice(0, 10) + '.json');
  if (!fs.existsSync(f)) fs.writeFileSync(f, JSON.stringify(store));
  fs.readdirSync(path.join(DATA, 'backups')).sort().slice(0, -7).forEach(x => fs.unlinkSync(path.join(DATA, 'backups', x)));
}

// ---- admin sessions (cookie, idle 60 min, max 12 h) and login lockout (5 wrong = 15 min) ----
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const safeEq = (a, b) => crypto.timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
const sessions = new Map(), fails = new Map();
const ipOf = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
function sessionOf(req) {
  const m = /(?:^|;\s*)igbins_admin=([^;]+)/.exec(req.headers.cookie || ''); if (!m) return null;
  const h = sha(m[1]), s = sessions.get(h), now = Date.now();
  if (!s) return null;
  if (now - s.last > 3600e3 || now - s.created > 12 * 3600e3) { sessions.delete(h); return null; }
  s.last = now; return h;
}

// ---- helpers ----
const MIME = { mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav', webm: 'audio/webm' };
const TYPES = { '.mp3': 'audio/mpeg', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.css': 'text/css; charset=utf-8' };
const send = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };
function body(req, limit) {
  return new Promise((ok, no) => { const c = []; let n = 0, big = false;
    req.on('data', d => { n += d.length; if (n > limit) big = true; else c.push(d); });
    req.on('end', () => big ? no(Object.assign(new Error('too_large'), { code: 413 })) : ok(Buffer.concat(c)));
    req.on('error', no); });
}
const jbody = async req => { try { return JSON.parse((await body(req, 20000)).toString() || '{}'); } catch (e) { if (e.code === 413) throw e; return {}; } };
const str = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
function audioExt(b) {
  if (b.length < 12) return null; const s = (a, z) => b.slice(a, z).toString('latin1');
  if (s(0, 3) === 'ID3' || (b[0] === 0xFF && (b[1] & 0xE0) === 0xE0)) return 'mp3';
  if (s(4, 8) === 'ftyp') return 'm4a'; if (s(0, 4) === 'OggS') return 'ogg';
  if (s(0, 4) === 'RIFF' && s(8, 12) === 'WAVE') return 'wav';
  if (b[0] === 0x1A && b[1] === 0x45 && b[2] === 0xDF && b[3] === 0xA3) return 'webm';
  return null;
}
const audioFile = w => path.join(DATA, 'audio', w.id + '.' + w.audioMeta.ext);
function sendFile(res, file, type, cache) {
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, { 'content-type': type, 'cache-control': cache, 'x-content-type-options': 'nosniff' }); res.end(data);
  });
}

const MEDIA = require('./media')({ DATA, DICT, store, save, send, body, jbody, str, addLog, audioExt, sendFile, core: new Set(SEED.words.map(w => w.id)) });

// ---- public dictionary: hide scan errors (the data file is not changed) and forgive typos ----
const DX = require('./public/dictionary.js');
const NOTES = (() => { const n = readLib('dictionary-notes.json'); return Array.isArray(n) ? {} : n; })(); // added explanations, kept apart from source text
const dictList = () => DX.build(cleanList(MEDIA.search('', 0, false, 1e5).items), NOTES);
const plain = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '');
function cleanList(list) {
  const good = new Set(list.filter(e => !/^z\d+$/.test(e.id)).map(e => plain(e.edo)));
  return list.filter(e => e.en.trim() && !/^error$/i.test(e.en.trim()) && !/\d|!/.test(e.edo.replace(/\s+\d+$/, '')) && plain(e.edo) && !(/^z\d+$/.test(e.id) && good.has(plain(e.edo))));
}
function near(a, b, max) { // edit distance, stops mattering above max
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(c[j - 1] + 1, p[j] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[b.length];
}
function suggest(t, list) {
  const q = plain(t); if (q.length < 4) return ''; let best = '', d = q.length > 7 ? 3 : 2;
  for (const e of list) for (const w of [plain(e.edo), ...e.en.toLowerCase().match(/[a-z]{3,}/g) || []]) { const n = near(q, w, d); if (n < d) { d = n; best = w; } }
  return best;
}

// ---- admin API ----
async function adminRoute(req, res, u, seg) {
  const m = req.method;
  if (seg[0] === 'login' && m === 'POST') {
    const k = ipOf(req), f = fails.get(k) || { n: 0, until: 0 };
    if (f.until > Date.now()) return send(res, 429, { error: 'locked' });
    const pw = str((await jbody(req)).password, 200);
    if (!ADMIN_PW || !safeEq(pw, ADMIN_PW)) { if (++f.n >= 5) { f.until = Date.now() + 15 * 60e3; f.n = 0; } fails.set(k, f); return send(res, 401, { error: 'bad_login' }); }
    fails.delete(k);
    const tok = crypto.randomBytes(24).toString('base64url'); sessions.set(sha(tok), { created: Date.now(), last: Date.now() });
    res.setHeader('Set-Cookie', `igbins_admin=${tok}; Path=/; HttpOnly; SameSite=Strict` + (req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''));
    addLog('admin', 'sign-in', '', ''); save(); return send(res, 200, { ok: true });
  }
  const sid = sessionOf(req); if (!sid) return send(res, 401, { error: 'auth' });
  if (seg[0] === 'logout' && m === 'POST') { sessions.delete(sid); res.setHeader('Set-Cookie', 'igbins_admin=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'); return send(res, 200, { ok: true }); }
  if (seg[0] === 'me') return send(res, 200, { ok: true, persistent: PERSISTENT });
  if (seg[0] === 'words' && m === 'POST') { // bulk add, one per line: Bini, English, number (optional)
    let added = 0, skipped = 0;
    for (const line of str((await jbody(req)).text, 8000).split('\n').slice(0, 100)) {
      const [edo, en, n] = line.split(',').map(x => str(x, 60));
      if (!edo || !en || store.words.some(w => w.edo.toLowerCase() === edo.toLowerCase() && w.en.toLowerCase() === en.toLowerCase())) { if (line.trim()) skipped++; continue; }
      store.words.push({ id: 'w-' + crypto.randomBytes(4).toString('hex'), edo, en, num: /^\d+$/.test(n || '') ? +n : null, review: 'pending', variety: '', source: '', reviewer: '', reviewedAt: '', audioMeta: null }); added++;
    }
    if (added) { addLog('admin', 'words added', '', String(added)); save(); }
    return send(res, 200, { added, skipped });
  }
  if (seg[0] === 'media') return MEDIA.route(req, res, u, seg);
  if (seg[0] === 'library' && m === 'GET') { // browse or search the Edo-Bini dictionary (reference only, not shown to children)
    const q = str(u.searchParams.get('q'), 60).toLowerCase(), L = str(u.searchParams.get('l'), 1).toLowerCase(), pg = Math.max(0, +u.searchParams.get('page') || 0), N = 50;
    const hit = []; DICT.forEach((e, i) => { if ((!L || e.edo.toLowerCase().startsWith(L)) && (!P || new RegExp('^' + (P === 'v' ? 'vb?' : P) + '\\.', 'i').test(e.en)) && (!q || e.edo.toLowerCase().includes(q) || e.en.toLowerCase().includes(q))) hit.push({ i, edo: e.edo, en: e.en, used: store.words.some(w => w.src === 'dict:' + i) }); });
    hit.sort((x, y) => x.edo.localeCompare(y.edo, 'en') || x.i - y.i);
    return send(res, 200, { total: DICT.length, found: hit.length, page: pg, size: N, items: hit.slice(pg * N, pg * N + N) });
  }
  if (seg[0] === 'library' && seg[1] === 'use' && m === 'POST') { // turn one dictionary entry into a game word (draft, needs review)
    const b = await jbody(req), e = DICT[+b.i], edo = str(b.edo, 60), en = str(b.en, 60);
    if (!e || !edo || !en) return send(res, 400, { error: 'empty' });
    if (store.words.some(w => w.src === 'dict:' + (+b.i) || (w.edo.toLowerCase() === edo.toLowerCase() && w.en.toLowerCase() === en.toLowerCase()))) return send(res, 200, { added: 0 });
    const n = str(b.num, 8), w = { id: 'w-' + crypto.randomBytes(4).toString('hex'), edo, en, num: /^\d+$/.test(n) ? +n : null, review: 'pending', variety: '', source: 'Agheyisi Edo-Bini dictionary (library)', reviewer: '', reviewedAt: '', audioMeta: null, src: 'dict:' + (+b.i) };
    store.words.push(w); addLog('admin', 'word from library', w.id, `${edo} = ${en}`); save(); return send(res, 200, { added: 1 });
  }
  if (seg[0] === 'words') return send(res, 200, store.words);
  if (seg[0] === 'games' && m === 'GET') return send(res, 200, { schema: GAME_SCHEMA, cfg: gcfgPublic(), order: store.gorder, ids: GAME_IDS });
  if (seg[0] === 'games' && seg[1] === 'order' && m === 'POST') {
    const o = (await jbody(req)).order; if (!Array.isArray(o)) return send(res, 400, { error: 'bad_request' });
    store.gorder = o.filter(x => GAME_IDS.includes(x)).slice(0, 20); addLog('admin', 'games order', '', store.gorder.join(',')); save(); return send(res, 200, { order: store.gorder });
  }
  if (seg[0] === 'game' && GAME_IDS.includes(seg[1]) && m === 'PUT') {
    const b = await jbody(req), id = seg[1], cur = store.gcfg[id] = store.gcfg[id] || {}, ch = [];
    for (const p of (GAME_SCHEMA[id] ? GAME_SCHEMA[id].params : [])) if (b[p.k] !== undefined) { const v = Math.min(p.max, Math.max(p.min, +b[p.k])); if (Number.isFinite(v) && v !== (cur[p.k] ?? p.def)) { ch.push(`${p.k}: ${cur[p.k] ?? p.def} -> ${v}`); cur[p.k] = v; } }
    if (b.off !== undefined && !!b.off !== !!cur.off) { cur.off = !!b.off; ch.push(cur.off ? 'hidden' : 'shown'); }
    for (const [k, n] of [['t', 40], ['d', 140]]) if (b[k] !== undefined && str(b[k], n) !== (cur[k] || '')) { cur[k] = str(b[k], n); ch.push(k + ' changed'); }
    if (b.reset === true) { delete store.gcfg[id]; ch.push('reset to defaults'); }
    if (ch.length) { addLog('admin', 'game settings', id, ch.join('; ')); save(); }
    return send(res, 200, gcfgFor(id));
  }
  if (seg[0] === 'plays') { // totals and the last 14 days per game, from anonymous counters
    const days = Object.keys(store.plays).sort().slice(-14), tot = {};
    for (const d of days) for (const [g, x] of Object.entries(store.plays[d])) { const t = tot[g] = tot[g] || { start: 0, done: 0, lost: 0, junior: 0, explorer: 0, secs: 0, stage: 0 }; for (const k of Object.keys(t)) t[k] += x[k] || 0; }
    return send(res, 200, { days, totals: tot, perDay: days.map(d => ({ day: d, start: Object.values(store.plays[d]).reduce((a, x) => a + x.start, 0) })) });
  }
  if (seg[0] === 'voices') return sendTar(res);
  if (seg[0] === 'log') return send(res, 200, store.log.slice(0, 100));
  if (seg[0] === 'backup') { res.writeHead(200, { 'content-type': 'application/json', 'content-disposition': 'attachment; filename="igbins-backup.json"', 'cache-control': 'no-store' }); return res.end(JSON.stringify(store, null, 1)); }
  if (seg[0] === 'ref') { // private reference art, only for signed-in reviewers
    const idx = JSON.parse(fs.readFileSync(path.join(__dirname, 'reference', 'index.json'), 'utf8'));
    if (!seg[1]) return send(res, 200, idx);
    const it = idx.find(x => x.file === seg[1]);
    return it ? sendFile(res, path.join(__dirname, 'reference', it.file), 'image/jpeg', 'private, max-age=3600') : send(res, 404, { error: 'not_found' });
  }
  const w = seg[0] === 'word' && store.words.find(x => x.id === seg[1]);
  if (!w) return send(res, 404, { error: 'not_found' });
  if (seg[2] === 'audio' && m === 'GET') return w.audioMeta ? sendFile(res, audioFile(w), MIME[w.audioMeta.ext], 'no-store') : send(res, 404, { error: 'no_audio' });
  const reset = why => { if (w.review === 'reviewed') { w.review = 'pending'; w.reviewer = ''; w.reviewedAt = ''; addLog('admin', 'back to pending', w.id, why); } };
  if (!seg[2] && m === 'PATCH') {
    const b = await jbody(req), ch = [];
    for (const [k, n] of [['edo', 60], ['en', 60], ['variety', 80], ['source', 300]]) {
      if (b[k] === undefined) continue; const v = str(b[k], n);
      if (k === 'edo' && !v || k === 'en' && !v) return send(res, 400, { error: 'empty' });
      if (v !== w[k]) { ch.push(`${k}: ${w[k]} -> ${v}`); if (k === 'edo' || k === 'en') reset(k + ' changed'); w[k] = v; }
    }
    if (ch.length) { addLog('admin', 'edit', w.id, ch.join('; ')); save(); }
    return send(res, 200, w);
  }
  if (seg[2] === 'review' && m === 'POST') {
    const b = await jbody(req);
    if (b.status === 'pending') { reset('set by admin'); save(); return send(res, 200, w); }
    const rv = str(b.reviewer, 80);
    if (b.status !== 'reviewed' || rv.length < 2 || !w.variety || !w.source) return send(res, 400, { error: 'need_reviewer_variety_source' });
    w.review = 'reviewed'; w.reviewer = rv; w.reviewedAt = new Date().toISOString();
    if (w.audioMeta && w.audioMeta.auto) w.audioMeta.auto = false; // reviewer has now listened
    addLog(rv, 'reviewed', w.id, `${w.edo} = ${w.en}; variety: ${w.variety}`); save(); return send(res, 200, w);
  }
  if (seg[2] === 'audio' && m === 'DELETE') {
    if (w.audioMeta) { fs.rmSync(audioFile(w), { force: true }); w.audioMeta = null; reset('recording removed'); addLog('admin', 'recording removed', w.id, ''); save(); }
    return send(res, 200, w);
  }
  if (seg[2] === 'audio' && m === 'PUT') {
    const speaker = str(u.searchParams.get('speaker'), 80);
    if (u.searchParams.get('consent') !== '1') return send(res, 400, { error: 'consent_required' });
    if (speaker.length < 2) return send(res, 400, { error: 'speaker_required' });
    const buf = await body(req, 8e6), ext = audioExt(buf);
    if (!ext) return send(res, 400, { error: 'not_audio' });
    if (w.audioMeta && w.audioMeta.ext !== ext) fs.rmSync(audioFile(w), { force: true });
    fs.writeFileSync(path.join(DATA, 'audio', w.id + '.' + ext), buf);
    const voice = ['male', 'female'].includes(u.searchParams.get('voice')) ? u.searchParams.get('voice') : '';
    w.audioMeta = { ext, speaker, voice, consent: true, at: new Date().toISOString(), v: Date.now() };
    reset('new recording'); addLog('admin', 'recording added', w.id, `speaker: ${speaker}${voice ? ' (' + voice + ')' : ''}, consent confirmed`); save();
    return send(res, 200, w);
  }
  return send(res, 404, { error: 'not_found' });
}

// ---- player accounts: nickname + password only, no email or real names ----
const UFILE = path.join(DATA, 'users.json');
let users = {}; try { users = JSON.parse(fs.readFileSync(UFILE, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
const saveUsers = () => { fs.writeFileSync(UFILE + '.tmp', JSON.stringify(users)); fs.renameSync(UFILE + '.tmp', UFILE); };
const tries = new Map();
async function userRoute(req, res, what) {
  if (req.method !== 'POST') return send(res, 404, { error: 'not_found' });
  let b; try { b = JSON.parse((await body(req, 200000)).toString()); } catch (e) { return send(res, 400, { error: 'bad_request' }); }
  const name = str(b.name, 20).toLowerCase(), pass = String(b.pass || '').slice(0, 100), u = Object.hasOwn(users, name) ? users[name] : null;
  const hash = salt => crypto.scryptSync(pass, salt, 32).toString('hex');
  const signIn = (x, created) => { const token = crypto.randomBytes(24).toString('base64url'); x.tokens = [...(x.tokens || []), sha(token)].slice(-5); saveUsers(); return send(res, 200, { name, token, data: x.data, age: x.age || 0, created: !!created }); };
  const parseAge = v => { const n = Math.round(+v); return n >= 3 && n <= 16 ? n : 0; };
  if (what === 'sync') {
    if (!u || !u.tokens.includes(sha(String(b.token)))) return send(res, 401, { error: 'auth' });
    u.data = b.data || {}; const ag = parseAge(u.data['igbins:age']); if (ag) u.age = ag; saveUsers(); return send(res, 200, { ok: true });
  }
  const k = ipOf(req), t = tries.get(k) && tries.get(k).until > Date.now() ? tries.get(k) : { n: 0, until: Date.now() + 15 * 60e3 };
  if (t.n >= 10) return send(res, 429, { error: 'Too many tries. Wait 15 minutes.' });
  if (what === 'enter') {   // one form: sign in if the nickname exists, otherwise create it
    if (u) { if (safeEq(hash(u.salt), u.hash)) return signIn(u); t.n++; tries.set(k, t); return send(res, 401, { error: 'That nickname is taken or the password is wrong. Try again, or pick a different nickname.' }); }
    if (!/^[a-z0-9_-]{2,20}$/.test(name) || pass.length < 6) return send(res, 400, { error: 'Use a nickname of 2–20 letters or numbers and a password of 6 or more.' });
    const age = parseAge(b.age); if (!age) return send(res, 400, { error: 'Choose your age to make a new account.', code: 'need_age' });
    t.n++; tries.set(k, t);
    const salt = crypto.randomBytes(16).toString('hex'), data = Object.assign({}, b.data, { 'igbins:age': String(age) });
    return signIn(users[name] = { salt, hash: hash(salt), age, data }, true);
  }
  if (what === 'signup') {
    if (!/^[a-z0-9_-]{2,20}$/.test(name) || pass.length < 6) return send(res, 400, { error: 'Use a nickname of 2–20 letters or numbers and a password of 6 or more.' });
    t.n++; tries.set(k, t);
    if (u) return send(res, 409, { error: 'That nickname is taken.' });
    const salt = crypto.randomBytes(16).toString('hex');
    return signIn(users[name] = { salt, hash: hash(salt), data: b.data || {} });
  }
  if (what === 'login' && u && safeEq(hash(u.salt), u.hash)) return signIn(u);
  t.n++; tries.set(k, t); return send(res, 401, { error: 'Wrong nickname or password.' });
}

// ---- voice collection: invite code + consent; files are private to signed-in reviewers ----
const VOICES = path.join(DATA, 'voices'), VOICE_CODE = process.env.VOICE_CODE || '';
fs.mkdirSync(VOICES, { recursive: true });
const badCode = new Map();
async function voiceRoute(req, res, q) {
  if (req.method !== 'PUT') return send(res, 404, { error: 'not_found' });
  if (!VOICE_CODE) return send(res, 503, { error: 'no_voice_code' });
  const k = ipOf(req), f = badCode.get(k) && badCode.get(k).until > Date.now() ? badCode.get(k) : { n: 0, until: Date.now() + 15 * 60e3 };
  if (f.n >= 10) return send(res, 429, { error: 'locked' });
  if (!safeEq(String(req.headers['x-code'] || ''), encodeURIComponent(VOICE_CODE))) { f.n++; badCode.set(k, f); return send(res, 401, { error: 'bad_code' }); }
  const word = str(q.get('word'), 40), speaker = str(q.get('speaker'), 12);
  if (q.get('consent') !== '1' || !/^[a-z0-9-]+$/.test(word) || !/^s[0-9a-f]{8}$/.test(speaker)) return send(res, 400, { error: 'bad_request' });
  const buf = await body(req, 6e5), ext = audioExt(buf);
  if (!ext) return send(res, 400, { error: 'not_audio' });
  if (fs.readdirSync(VOICES).length > 20000) return send(res, 507, { error: 'full' });
  const name = `${word}__${speaker}.${ext}`;
  fs.writeFileSync(path.join(VOICES, name), buf);
  const isChild = q.get('age') === 'child';
  fs.appendFileSync(path.join(VOICES, 'consent.jsonl'), JSON.stringify({ file: name, text: str(q.get('text'), 60), age: isChild ? 'child' : 'adult', consent: true, at: new Date().toISOString() }) + '\n');
  // Auto-attach: the first ADULT recording of a word that has no recording yet goes onto that word, still PENDING.
  // Never replaces an existing recording, never uses a child's recording; an admin must still listen and review.
  const w = !isChild && word !== 'other' && word !== 'noise' && store.words.find(x => x.id === word);
  if (w && !w.audioMeta) {
    fs.writeFileSync(path.join(DATA, 'audio', w.id + '.' + ext), buf);
    w.audioMeta = { ext, speaker, voice: '', consent: true, at: new Date().toISOString(), v: Date.now(), auto: true };
    if (w.review === 'reviewed') { w.review = 'pending'; w.reviewer = ''; w.reviewedAt = ''; }
    addLog('voice-collection', 'auto-attached recording', w.id, `speaker: ${speaker}, adult, consent confirmed; needs a listening check`); save();
  }
  return send(res, 200, { ok: true });
}
function sendTar(res) { // all recordings and the consent list in one download
  res.writeHead(200, { 'content-type': 'application/x-tar', 'content-disposition': 'attachment; filename="igbins-voices.tar"', 'cache-control': 'no-store' });
  for (const n of fs.readdirSync(VOICES)) {
    const d = fs.readFileSync(path.join(VOICES, n)), h = Buffer.alloc(512), oct = (v, len) => v.toString(8).padStart(len - 1, '0') + '\0';
    h.write(n, 0, 100); h.write(oct(0o600, 8), 100); h.write(oct(0, 8), 108); h.write(oct(0, 8), 116); h.write(oct(d.length, 12), 124); h.write(oct(Math.floor(Date.now() / 1000), 12), 136);
    h.write('        0', 148); h.write('ustar\u000000', 257);
    h.write(oct(h.reduce((a, b) => a + b, 0), 7) + ' ', 148);
    res.write(h); res.write(d); res.write(Buffer.alloc((512 - d.length % 512) % 512));
  }
  res.end(Buffer.alloc(1024));
}

// ---- server ----
const server = http.createServer(async (req, res) => {
  try {
    let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return send(res, 400, { error: 'bad_request' }); }
    if (p === '/healthz') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
    if (p === '/content.json') { res.writeHead(200, { 'content-type': TYPES['.json'], 'cache-control': 'no-cache' }); return res.end(JSON.stringify(publicContent())); }
    let a = /^\/audio\/([a-z0-9-]+)\.(mp3|m4a|ogg|wav|webm)$/.exec(p);
    if (a) { const w = store.words.find(x => x.id === a[1]); // only reviewed recordings are public
      return w && w.review === 'reviewed' && w.audioMeta && w.audioMeta.ext === a[2] ? sendFile(res, audioFile(w), MIME[a[2]], 'no-cache') : send(res, 404, { error: 'not_found' }); }
    if (p === '/admin/media') return sendFile(res, path.join(__dirname, 'views', 'media.html'), TYPES['.html'], 'no-store');
    if (p === '/admin' || p === '/admin/') return sendFile(res, path.join(__dirname, 'views', 'admin.html'), TYPES['.html'], 'no-store');
    if (p === '/api/library') { // public browse and search for the Library tab
      const q = new URL(req.url, 'http://x').searchParams, L = str(q.get('l'), 1).toLowerCase(), t = str(q.get('q'), 60), P = ['n', 'v', 'adj', 'adv'].find(k => k === q.get('p'));
      const d = ['edo', 'en'].find(k => k === q.get('d')) || 'both', p2 = P || (q.get('p') === 'other' ? 'other' : ''), list = dictList();
      const find = x => DX.search(list, { q: x, d, l: L, p: p2 });
      const pg = Math.max(0, +q.get('page') || 0); let all = find(t), meant = '';
      if (t && !all.length && (meant = suggest(t, list))) all = find(meant);
      return send(res, 200, { total: list.length, found: all.length, page: pg, size: 40, meant, items: all.slice(pg * 40, pg * 40 + 40) });
    }
    if (p.startsWith('/media/')) return MEDIA.serve(res, p);
    if (p === '/library-offline.json') return send(res, 200, dictList());
    if (p === '/api/play') { if (req.method !== 'POST') return send(res, 404, { error: 'not_found' }); const ok = countPlay(await jbody(req), ipOf(req)); if (ok) { clearTimeout(playSave); playSave = setTimeout(save, 5000); playSave.unref(); } return send(res, ok ? 200 : 400, { ok }); }
    if (p.startsWith('/api/user/')) return await userRoute(req, res, p.slice(10));
    if (p === '/api/voice') return await voiceRoute(req, res, new URL(req.url, 'http://x').searchParams);
    if (p.startsWith('/api/admin/')) return await adminRoute(req, res, new URL(req.url, 'http://x'), p.slice(11).split('/'));
    if (p.endsWith('/')) p += 'index.html';
    const file = path.normalize(path.join(ROOT, p));
    if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
    const ext = path.extname(file), fresh = ext === '.html' || path.basename(file) === 'sw.js';
    return sendFile(res, file, TYPES[ext] || 'application/octet-stream', fresh ? 'no-cache' : 'public, max-age=86400');
  } catch (e) { if (!res.headersSent) send(res, e.code === 413 ? 413 : 500, { error: e.code === 413 ? 'too_large' : 'server_error' }); }
});
if (require.main === module) {
  backup(); setInterval(backup, 6 * 3600e3).unref();
  const port = process.env.PORT || 3000;
  process.on('SIGTERM', () => { server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 5000).unref(); }); // Railway stops the old copy on every deploy
  server.listen(port, '0.0.0.0', () => console.log('Igbins listening on ' + port + (PERSISTENT ? '' : ' (WARNING: no Railway volume, data is erased on deploy)')));
}
module.exports = { server };
