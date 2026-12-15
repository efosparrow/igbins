// Builds library/edo-dictionary-words.json: a child-friendly word pool mined from library/edo-dictionary.json
// (Agheyisi 1986, OCR, unproofread). Run:  node tools/mine-dictionary.js
// Only the headword spelling, our own one-word English label, the topic and the page number are kept; the dictionary's
// definitions and example sentences are NOT copied. Every word is pending until a fluent reviewer checks it in /admin.
const fs = require('fs'), path = require('path');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../library/edo-dictionary.json'), 'utf8')).entries;
const TOPICS = {
  animals: 'chicken goat dog cat crocodile snake fish monkey elephant leopard tortoise bird cow sheep pig rat frog lizard hen duck antelope bat bee ant fly mosquito spider cricket parrot eagle vulture lion horse donkey squirrel tiger hippopotamus buffalo owl fowl cockroach termite butterfly',
  food_drink: 'yam rice beans plantain banana orange mango pepper tomato onion salt egg bread water oil palm-oil groundnut maize cassava pawpaw pineapple coconut sugar honey meat soup palm-wine melon okra pumpkin cucumber garlic ginger',
  body: 'head eye ear nose mouth hand leg foot finger tooth tongue hair neck arm belly back knee chin heart bone skin face shoulder chest toe lip cheek elbow waist forehead blood',
  family_people: 'mother father child brother sister grandmother grandfather husband wife baby friend king queen chief boy girl man woman teacher doctor farmer hunter blacksmith elder twin',
  home_things: 'house door chair bed pot mat room roof window table broom knife spoon plate cup basket bag cloth box rope mirror lamp stool bucket calabash drum bell bowl bottle comb umbrella',
  nature_places: 'river tree sun moon rain star road market sky cloud wind fire stone sand hill forest farm town village sea mountain leaf flower grass bush path bridge land stream lake wall',
  colours_shapes: 'red white black green yellow blue round square big small long short'
};
const WANT = {}; for (const [t, ws] of Object.entries(TOPICS)) ws.split(' ').forEach(w => { WANT[w.replace('-', ' ')] = t; });
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const clean = e => {            // first sense only, no cross-references, no numbering, trailing full stop removed
  let g = e.en.replace(/\(.*?\)/g, ' ').replace(/^\s*1\.\s*/, '').split(/[;.]/)[0].trim().toLowerCase();
  return g.replace(/^(a|an|the)\s+/, '').replace(/\s+/g, ' ');
};
const out = {}, seen = {};
for (const e of D) {
  if (e.pos !== 'noun' && e.pos !== 'adjective') continue;
  if (e.rv && /possible_ocr/.test(e.rv)) continue;
  const g = clean(e), topic = WANT[g]; if (!topic) continue;
  if (e.en.length > 70) continue;                                  // long entries are usually a different sense
  const edo = e.edo.replace(/[!’']+$/, '').trim();                  // "!" at the end is an OCR artefact
  if (!/^[a-zA-Z\u1eb9\u1ecd\u1eb8\u1ecc\u0300-\u036f ]+$/.test(edo) || edo.length < 2 || edo.length > 14) continue;
  const key = g + '|' + fold(edo); if (seen[key]) continue; seen[key] = 1;
  (out[g] = out[g] || []).push({ e, edo, topic });
}
const words = [], notes = {};
for (const [g, list] of Object.entries(out)) {
  list.sort((a, b) => a.e.en.length - b.e.en.length);              // shortest gloss = cleanest entry first
  list.slice(0, 2).forEach((x, i) => {
    const id = 'dx-' + x.e.id.slice(4), label = g.replace(/\b\w/, c => c.toUpperCase());
    words.push({ id, edo: x.edo[0].toUpperCase() + x.edo.slice(1), en: label, icon: 'hello', review: 'pending', lib: true, audio: null, topic: x.topic });
    notes[id] = { status: 'from_dictionary', label: 'From the dictionary (OCR)', agheyisi: x.e.edo, page: x.e.pg, wikivoyage: '', src: 'Agheyisi 1986 headword',
      note: `Dictionary headword "${x.e.edo}", pronunciation as read by OCR: "${x.e.pron}". ` + (list.length > 1 ? `Another headword also matches "${label}"; reviewer to choose${i ? ' (this is the second candidate)' : ''}. ` : '') +
        'Spelling has no underdots or tone marks here: reviewer to add them. Check the printed page.', category: x.topic };
  });
}
fs.writeFileSync(path.join(__dirname, '../library/edo-dictionary-words.json'), JSON.stringify({ about: 'Mined from edo-dictionary.json by tools/mine-dictionary.js. Pending until reviewed.', words, notes }, null, 1));
const by = {}; words.forEach(w => by[w.topic] = (by[w.topic] || 0) + 1);
console.log(words.length + ' candidate words from ' + Object.keys(out).length + ' English labels', by);
