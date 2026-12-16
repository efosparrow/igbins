// One set of dictionary rules for the server and offline use. Source records are never changed; duplicates are merged for display only.
(function (root) {
  const flat = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const head = t => String(t).replace(/\s+\d+$/, '').trim(); // "la 2" is the headword "la"
  const PRE = /^[\s.]*(n|vb|vi|vt|v|adj|adv|pron|prep|conj|interj|inter|int|num|idiom|aux|dem|cop|quant)\b(\s*[.,;:]+|\s+(?!t\b))\s*/i;
  const NAME = { n: 'Noun', v: 'Verb', vb: 'Verb', vi: 'Verb', vt: 'Verb', adj: 'Adjective', adv: 'Adverb', pron: 'Pronoun', prep: 'Preposition', conj: 'Conjunction', int: 'Interjection', inter: 'Interrogative', interj: 'Interjection', num: 'Numeral', idiom: 'Idiom', aux: 'Auxiliary', dem: 'Demonstrative', cop: 'Copula', quant: 'Quantifier' };
  const CODE = { n: 'Noun', v: 'Verb', adj: 'Adjective', adv: 'Adverb' };
  const posOf = en => { const out = [], re = /(?:^[\s.]*|\b\d\.\s*)(n|vb|vi|vt|v|adj|adv|pron|prep|conj|interj|inter|int|num|idiom|aux|dem|cop|quant)\b(?=[.,;:]|\s)/gi; let m; while ((m = re.exec(en))) { const p = NAME[m[1].toLowerCase()]; if (!out.includes(p)) out.push(p); } return out; };
  const bare = en => en.replace(PRE, '').replace(/\([^)]*\)/g, ' ');
  const key = en => flat(bare(en)).replace(/\b\d\./g, ' ').replace(/\b(a|an|the)\b/g, ' ').replace(/[^a-z]+/g, ' ').trim();
  // short English phrases from the definition part only (example sentences are left out)
  function glosses(en) {
    const out = [];
    for (const sense of bare(en).split(/\b\d\.\s*/)) {
      const def = sense.replace(PRE, '').replace(/^t\.\s*/, '').split(/\be\.\s?g\./)[0].split(/\s[—–-]+\s|—|\.\s+(?=[A-Z])/)[0];
      def.split(/[;:]/).forEach((part, i) => {
        if (i && !/^\s*[“"]?to\s/i.test(part) && !(part.trim().split(/\s+/).length < 3 && !/[“"]/.test(part))) return;
        for (const g of part.split(',')) { const c = flat(g).replace(/[^a-z' -]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(to|a|an|the) /, ''); if (c && !out.includes(c)) out.push(c); }
      });
    }
    return out;
  }
  function build(records, notes) {
    const by = new Map();
    for (const r of records) {
      const o = r.orig || r, k = flat(head(o.edo)) === flat(head(r.edo)) ? head(o.edo).normalize('NFC').toLowerCase() : head(r.edo).toLowerCase();
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(r);
    }
    const out = [];
    for (const list of by.values()) {
      const groups = [];
      const score = r => (r.edited ? 1e6 : 0) + (posOf((r.orig || r).en).length ? 1e4 : 0) + (r.en === r.en.toUpperCase() ? 0 : 100) + Math.min(r.en.length, 99);
      for (const r of [...list].sort((a, b) => score(b) - score(a))) {
        const en = (r.orig || r).en, k = key(en), p = posOf(en), untagged = !p.length;
        const g = groups.find(g => (g.key === k && (untagged || !g.pos.length || g.pos.join() === p.join())) || (untagged && g.glosses.includes(k)));
        if (g) g.all.push(r); else groups.push({ key: k, pos: p, glosses: glosses(en), all: [r] });
      }
      for (const g of groups) {
        const r = g.all[0], pick = f => (g.all.find(x => x[f]) || {})[f], edo = head(r.edo), o = (r.orig || r).en;
        const note = notes[flat(edo) + '|' + g.glosses[0]] || {};
        out.push({ id: r.id, ids: g.all.map(x => x.id), edo: edo === edo.toUpperCase() && edo.length > 1 ? edo.toLowerCase() : edo, en: r.en, original: o,
          pos: g.pos.length ? g.pos : posOf(r.en), glosses: r.edited ? glosses(r.en) : g.glosses, img: pick('img') || null, audio: pick('audio') || null,
          more: pick('more') || note.more || '', ex: pick('ex') || note.ex || '' });
      }
    }
    // reversed records ("Chair" = "aga") belong to the Edo entry they point to
    const at = new Map(); for (const e of out) { const k = flat(e.edo); if (!at.has(k)) at.set(k, []); at.get(k).push(e); }
    return link(out.filter(e => {
      const t = e.pos.length ? null : (at.get(e.glosses[0]) || []).find(x => x !== e && x.glosses.includes(flat(e.edo)));
      if (!t) return true;
      t.ids.push(...e.ids); t.img = t.img || e.img; t.audio = t.audio || e.audio; return false;
    }));
  }
  // Edo examples already printed in the dictionary, plus related words
  function link(list) {
    const words = new Map(), same = new Map(), add = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
    const re = /(?:^|[:;.]\s+)([^:;.“”"—–()0-9]{5,90}?)\s*(?:[—–:]|\s-)\s*[“"]([^”"]{4,140})[”"]/g;
    for (const e of list) {
      let m; re.lastIndex = 0;
      while ((m = re.exec(e.original))) { const edo = m[1].replace(/^a opposed to /, '').trim(), t = flat(edo).split(/[^a-z']+/); if (t.length > 2) for (const w of new Set(t)) add(words, w, { edo, en: m[2].trim() }); }
      for (const g of e.glosses) add(same, g, e);
      for (const part of flat(e.edo).split('-').slice(e.edo.includes('-') ? 0 : 1)) add(same, '~' + part, e);
    }
    for (const e of list) {
      const stems = e.glosses.filter(g => !g.includes(' ') && g.length > 2);
      e.examples = [...new Map((words.get(flat(e.edo)) || []).filter(x => stems.some(s => new RegExp('\\b' + s + '(s|es|ed|ing)?\\b', 'i').test(x.en))).map(x => [x.edo, x])).values()].slice(0, 3);
      const rel = [...(same.get('~' + flat(e.edo)) || []), ...e.glosses.flatMap(g => same.get(g) || [])].filter(x => flat(x.edo) !== flat(e.edo));
      e.related = [...new Map(rel.map(x => [x.edo, { edo: x.edo, en: x.glosses[0] || x.en }])).values()].slice(0, 6);
    }
    return list;
  }
  // q: text, d: 'both' | 'edo' | 'en', l: first letter, p: n | v | adj | adv | other
  function search(list, { q = '', d = 'both', l = '', p = '' }) {
    const t = flat(q), et = t.replace(/^(to|a|an|the) /, ''), word = new RegExp('(^|[^a-z])' + et.replace(/[^a-z0-9' -]/g, '') + '(s|es)?($|[^a-z])');
    const out = [];
    for (const e of list) {
      if (l && !flat(e.edo).startsWith(l)) continue;
      if (p && !(p === 'other' ? e.pos.some(x => !Object.values(CODE).includes(x)) : e.pos.includes(CODE[p]))) continue;
      if (!t) { out.push({ ...e, rank: 0 }); continue; }
      let rank = 99, via = '';
      const w = flat(e.edo);
      if (d !== 'en') rank = w === t ? 0 : w.startsWith(t) ? 3 : w.includes(t) ? 5 : 99;
      if (d !== 'edo' && /[a-z]/.test(et)) {
        const i = e.glosses.indexOf(et), g = i >= 0 ? et : e.glosses.find(x => word.test(x)), r = i === 0 ? 1 : i > 0 ? 2 : g ? 4 : 99;
        if (r < rank) { rank = r; via = g; }
      }
      if (rank < 99) out.push({ ...e, rank, via });
    }
    return out.sort((a, b) => a.rank - b.rank || (a.via || '').length - (b.via || '').length || (a.via || '').localeCompare(b.via || '') || a.edo.localeCompare(b.edo, 'en'));
  }
  const api = { build, search, flat, glosses, posOf };
  if (typeof module !== 'undefined') module.exports = api; else root.DICTIONARY = api;
})(this);
