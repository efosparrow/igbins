// Edits, pictures and recordings for library entries and game words.
const fs = require('fs'), path = require('path');
module.exports = ({ DATA, DICT, store, save, send, body, jbody, str, addLog, audioExt, sendFile, core }) => {
  const DIR = path.join(DATA, 'media'); fs.mkdirSync(DIR, { recursive: true });
  store.media = store.media || {}; store.dict = store.dict || {};
  DICT.forEach((e, i) => { if (e.id === 'eNone') e.id = 'z' + i; });
  const byId = new Map(DICT.map(e => [e.id, e]));
  const TYPE = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav', webm: 'audio/webm' };
  const imageExt = b => b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b.slice(1, 4).toString() === 'PNG' ? 'png' : b.slice(8, 12).toString() === 'WEBP' ? 'webp' : null;
  const entry = e => { const o = store.dict[e.id] || {}, md = store.media[e.id] || {};
    return { id: e.id, orig: { edo: e.edo, en: e.en }, edited: !!(o.edo || o.en), edo: o.edo || e.edo, en: o.en || e.en, hidden: !!o.hidden, more: e.more, ex: o.ex !== undefined ? o.ex : e.ex,
      img: md.img !== undefined ? (md.img ? '/media/' + md.img : null) : e.img ? '/img/words/' + e.img : null,
      audio: md.audio !== undefined ? (md.audio ? '/media/' + md.audio : null) : e.audio ? '/audio-lib/' + e.audio : null }; };
  // library picture for a game word: same spelling AND the English appears in the meaning (avoids homographs)
  const libHit = (w, k) => { const en = new RegExp('\\b' + String(w.en).replace(/[^\w ]/g, '') + '\\b', 'i');
    const e = DICT.find(x => x[k] && x.edo.toLowerCase() === w.edo.toLowerCase() && en.test(x.en)); return e ? entry(e)[k] : null; };
  const wordImg = w => { const md = store.media[w.id] || {}; return md.img !== undefined ? (md.img ? '/media/' + md.img : null) : libHit(w, 'img'); };
  const wordAudio = w => libHit(w, 'audio');
  // every library entry with a meaning becomes a Bini Words item. ADULT terms stay in the Library but out of the games.
  const ADULT = /\b(penis|vagina|vulva|testic\w*|scrotum|semen|sex\w*|copulat\w*|prostitut\w*|harlot|rape\w*|genital\w*|clitoris)\b/i;
  const short = t => t.replace(/^((n|vb|v|adj|adv|pron|prep|conj|interj|num|idim|id|int)\.\s*)+/i, '').replace(/^\d+\.\s*/, '').split(/[;:.(]/)[0].trim().slice(0, 60);
  const gameBank = used => { const seen = new Set(used), out = [];
    for (const e of DICT.map(entry)) { const k = e.edo.toLowerCase(), en = short(e.en);
      if (e.hidden || !en || seen.has(k) || ADULT.test(e.en)) continue; seen.add(k);
      out.push({ lib: 1, dict: 1, id: e.id, edo: e.edo, en, icon: 'hello', review: 'pending', img: e.img || undefined, audio: e.audio }); }
    return out; };
  const search = (q, pg, all, N, pics, sort) => { const t = q.toLowerCase(), hit = DICT.map(entry).filter(e => (all || !e.hidden) && (!pics || e.img) && (!t || e.edo.toLowerCase().includes(t) || e.en.toLowerCase().includes(t)));
    if (t) hit.sort((a, b) => (b.edo.toLowerCase() === t) - (a.edo.toLowerCase() === t));
    else if (all) hit.sort((a, b) => !!b.img - !!a.img);
    const gloss = e => e.en.replace(/^((n|vb|v|adj|adv|pron|prep|conj|interj|num|idim|id|int)\.\s*|\d+\.\s*)+/i, '').replace(/^[^a-z]+/i, '') || '\uffff';
    if (sort === 'edo') hit.sort((a, b) => a.edo.localeCompare(b.edo, 'en'));
    if (sort === 'en') hit.sort((a, b) => gloss(a).localeCompare(gloss(b), 'en'));
    return { total: DICT.length, found: hit.length, page: pg, size: N, items: hit.slice(pg * N, pg * N + N) }; };
  const drop = f => f && fs.rmSync(path.join(DIR, f), { force: true });
  async function route(req, res, u, seg) { // signed-in admin only
    const [, key, kind] = seg, m = req.method;
    if (!key) return send(res, 200, search(str(u.searchParams.get('q'), 60), Math.max(0, +u.searchParams.get('page') || 0), true, 20, u.searchParams.get('pics') === '1', u.searchParams.get('sort')));
    const w = store.words.find(x => x.id === key), e = byId.get(key);
    if (!w && !e) return send(res, 404, { error: 'not_found' });
    if (!kind && m === 'PATCH') {
      const b = await jbody(req);
      if (w) { if (b.hidden && core.has(w.id)) return send(res, 400, { error: 'The mission needs this word, so it cannot be removed.' }); if (b.hidden !== undefined) w.hidden = !!b.hidden; }
      else { const o = store.dict[key] = store.dict[key] || {}; for (const k of ['edo', 'en']) if (str(b[k], 2000)) o[k] = str(b[k], 2000); if (typeof b.ex === 'string') o.ex = str(b.ex, 2000); if (b.hidden !== undefined) o.hidden = !!b.hidden; }
      addLog('admin', 'library edit', key, Object.keys(b).join(',')); save(); return send(res, 200, { ok: true });
    }
    if (kind !== 'image' && !(kind === 'audio' && e)) return send(res, 404, { error: 'not_found' }); // game word audio keeps its own reviewed route
    const slot = kind === 'image' ? 'img' : 'audio', md = store.media[key] = store.media[key] || {};
    if (m === 'DELETE') { drop(md[slot]); md[slot] = ''; }
    else if (m === 'PUT') {
      if (kind === 'audio' && (u.searchParams.get('consent') !== '1' || str(u.searchParams.get('speaker'), 80).length < 2)) return send(res, 400, { error: 'speaker_and_consent_required' });
      const buf = await body(req, 8e6), ext = (kind === 'image' ? imageExt : audioExt)(buf);
      if (!ext) return send(res, 400, { error: 'unsupported_file' });
      drop(md[slot]); md[slot] = `${key}-${Date.now()}.${ext}`; fs.writeFileSync(path.join(DIR, md[slot]), buf);
      if (kind === 'audio') md.speaker = str(u.searchParams.get('speaker'), 80);
    } else return send(res, 404, { error: 'not_found' });
    addLog('admin', `${kind} ${m === 'PUT' ? 'saved' : 'removed'}`, key, md.speaker || ''); save(); send(res, 200, { ok: true });
  }
  const serve = (res, p) => { const f = path.basename(p), t = TYPE[f.split('.').pop()]; return sendFile(res, path.join(DIR, f), t || 'application/octet-stream', 'no-cache'); };
  return { route, serve, search, wordImg, wordAudio, gameBank };
};
