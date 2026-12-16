#!/usr/bin/env python3
"""Rebuild library/dictionary.json from the Edo/Bini Master Library (v1.5 to v2.0).

    python3 tools-build-library.py /path/to/MASTER_LIBRARY_V1

- Output keeps the schema the app already reads: id, edo, en, word_id, sources, audio, img, more, ex.
- Source text is never rewritten. The master meaning goes to `en` as it is. Trailing OCR marks
  (! ? * ® quotes) on imported headwords are removed for display only; the original is kept in `ocr`.
- A trailing homograph/index number on a headword ("ibie 1", "sin2") is removed for display only; the original is kept in `ocr`.
- Exact duplicates (same headword and same meaning once case, tone marks and punctuation are ignored) are shown once; their audio, picture and sources are merged into the kept entry. The master library is not changed.
- Proverbs (data/proverbs.json) are written to public/proverbs.json for the Library "Proverbs" tab.
- Audio and image names are only set when the file really exists in the master library's assets.
- Copies the audio and image files into public/audio-lib and public/img/words (existing files are kept).
"""
import json, os, re, shutil, sys, unicodedata

src = sys.argv[1] if len(sys.argv) > 1 else 'MASTER_LIBRARY_V1'
here = os.path.dirname(os.path.abspath(__file__))
D = lambda *p: os.path.join(src, *p)
master = json.load(open(D('data', 'dictionary.json'), encoding='utf8'))['value']
enrich = {r['entry_id']: r for r in json.load(open(D('data', 'dictionary_enrichment.json'), encoding='utf8'))['value']}
old_path = os.path.join(here, 'library', 'dictionary.json')
old = {e['id']: e for e in json.load(open(old_path, encoding='utf8'))} if os.path.exists(old_path) else {}

have_audio = set(os.listdir(D('assets', 'audio'))); have_img = set(os.listdir(D('assets', 'images')))
junk = re.compile(r"^[\s!?*®'‘’ʼ”“\"<>«»]+|[\s!?*®'‘’ʼ”“\"<>«»]+$")
flat = lambda t: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', t).encode('ascii', 'ignore').decode().lower())
def reversed_record(e):
    # picture/audio-library records are stored English-first (word "Chair", meaning "aga").
    # Recognised when the media file name is the meaning and the headword is a different, capitalised word.
    urls = (e.get('audio') or []) + (e.get('images') or [])
    stems = {flat(os.path.splitext(os.path.basename(u))[0]) for u in urls}
    return bool(stems) and flat(e['meaning']) in stems and flat(e['word']) != flat(e['meaning']) and e['word'][:1].isupper() and len(e['meaning'].split()) <= 3
out, stats = [], dict(cleaned=0, audio=0, img=0, more=0, swapped=0)
for e in master:
    word = e['word'].strip(); meaning = e['meaning'].strip()
    if not word or not meaning or meaning.lower() == 'error':
        continue
    rec = {'id': 'e' + e['entry_id'], 'edo': word, 'en': meaning}
    if reversed_record(e):
        parts = [x.strip() for x in re.split(r'\s+-\s+|-\s', word) if x.strip()]
        rec = {'id': rec['id'], 'edo': meaning[:1].lower() + meaning[1:], 'en': parts[0]}
        if len(parts) > 1: rec['variants'] = word
        stats['swapped'] += 1; word = rec['edo']
    if e.get('word_id') is not None: rec['word_id'] = e['word_id']
    rec['sources'] = e.get('sources', [])
    clean = junk.sub('', word)
    nm = re.match(r'^(.*[^\W\d_])\s*\d{1,2}$', clean)  # "ibie 1", "sin2": index number, not part of the word
    if nm: clean = nm.group(1).strip(); stats['indexed'] = stats.get('indexed', 0) + 1
    if clean and clean != word:
        rec['edo'] = clean; rec['ocr'] = word; stats['cleaned'] += 1
    audio = next((os.path.basename(a['local_asset']) for a in e.get('audio_assets', []) if a.get('local_asset') and os.path.basename(a['local_asset']) in have_audio), None)
    img = next((i['filename'] for i in e.get('image_assets', []) if i.get('filename') in have_img), None)
    if audio: rec['audio'] = audio; stats['audio'] += 1
    if img: rec['img'] = img; stats['img'] += 1
    r = enrich.get(e['entry_id']); o = old.get('e' + e['entry_id'], {})
    more = (r or {}).get('english_explanation') or o.get('more')
    ex = ' '.join(x['text'] for x in (r or {}).get('example_sentences', [])) or o.get('ex')
    if more: rec['more'] = more; stats['more'] += 1
    if ex: rec['ex'] = ex
    out.append(rec)

# Show exact duplicates once. Key = headword + meaning, ignoring case, tone marks and punctuation.
kept, seen = [], {}
for rec in out:
    key = (flat(rec['edo']), flat(rec['en']))
    k = seen.get(key)
    if k is None: seen[key] = rec; kept.append(rec); continue
    for f in ('audio', 'img', 'more', 'ex'):
        if f in rec and f not in k: k[f] = rec[f]
    k['sources'] = list(dict.fromkeys(k.get('sources', []) + rec.get('sources', [])))
    stats['duplicates_merged'] = stats.get('duplicates_merged', 0) + 1
out = kept
json.dump(out, open(old_path, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
pj = D('data', 'proverbs.json')
if os.path.exists(pj):
    pv = [{'id': p['proverb_id'], 'edo': p['edo_text'].strip(), 'literal': (p.get('literal_translation') or '').strip(), 'meaning': (p.get('meaning') or '').strip()}
          for p in json.load(open(pj, encoding='utf8'))['value'] if p.get('edo_text')]
    json.dump(pv, open(os.path.join(here, 'public', 'proverbs.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    stats['proverbs'] = len(pv)
for sub, dest in (('audio', 'public/audio-lib'), ('images', 'public/img/words')):
    os.makedirs(os.path.join(here, dest), exist_ok=True)
    for f in os.listdir(D('assets', sub)):
        t = os.path.join(here, dest, f)
        if not os.path.exists(t): shutil.copy2(D('assets', sub, f), t)
print(len(out), 'entries written', stats)
