// Practice voice shared by every page: used only when a word has no recording. Not true Edo tones.
(() => {
const VOWEL = { a: 'ah', e: 'eh', 'ẹ': 'eh', i: 'ee', o: 'oh', 'ọ': 'aw', u: 'oo' };
// respellings from the owner's pronunciation guide, keyed without tone marks
const SAY = { owo: 'oh-woh', 'ọkpa': 'oh-kpah', eva: 'eh-vah', eha: 'eh-hah', 'enẹ': 'eh-neh', 'isẹn': 'ee-sehn', ehan: 'eh-hahn', 'ihinrọn': 'ee-heen-rohn', 'erẹnrẹn': 'eh-rehn-rehn', ihinrin: 'ee-heen-reen', igbe: 'ee-gbeh', 'owọọrọ': 'oh-woh-oh-roh', iweeva: 'ee-weh-eh-vah', iweeha: 'ee-weh-eh-hah', 'iweenẹ': 'ee-weh-eh-neh', ekesugie: 'eh-keh-soo-gyeh', ugie: 'oo-gyeh',
  'kọyọ': 'core-yor', 'kọọ': 'core', 'ọbowiẹ': 'or-bow-we-yeah', 'ọbavan': 'or-bar-van',
  'erha': 'eh-rah', 'iye': 'ee-yeh', 'ọmọ': 'oh-moh', 'ọkpa': 'oh-kpah', 'ọmọkpa': 'oh-moh-kpah', 'ọkhuọ': 'oh-khwoh', 'okpia': 'oh-kpyah', 'ọdion': 'oh-dyohn', 'ovbokhan': 'oh-vboh-khahn', 'ọmwẹ': 'oh-mweh', 'ogo': 'oh-goh', 'ọrẹ': 'oh-reh', 're': 'reh', 'wọ': 'woh', 'rhiẹ': 'rhyeh', 'gbe': 'gbeh', 'ta': 'tah', 'wẹ': 'weh', 'rhiọ': 'rhyoh', 'vbiẹ': 'vbyeh', 'gha': 'ghah', 'zẹ': 'zeh', 'dẹ': 'deh', 'khia': 'khyah', 'rhiẹre': 'rhyeh-reh', 'ede': 'eh-deh', 'asọn': 'ah-sohn', 'ọre': 'oh-reh', 'ọsẹ': 'oh-seh', 'amẹ': 'ah-meh', 'ehe': 'eh-heh', 'owọ': 'oh-woh', 'oghọ': 'oh-ghoh', 'evbọ': 'eh-vboh', 'ọdẹ': 'oh-deh', 'uro': 'oo-roh', 'ọsa': 'oh-sah', 'i rẹ evbọ': 'ee reh eh-vboh', 'waa khia': 'wah-ah khyah', 'ọba gha tọ kpẹ': 'oh-bah ghah toh kpeh', 'oba o': 'oh-bah oh', 'u sẹ': 'oo seh', 'ẹvbo mẹn wẹrẹ': 'eh-vboh mehn weh-reh' };
const plain = t => t.normalize('NFD').replace(/[\u0300-\u0302]/g, '').normalize('NFC').toLowerCase().replace(/[.,!?]/g, '').trim();
// other words: soften the consonants an English voice cannot say, then spell each vowel
const respell = t => SAY[plain(t)] || plain(t).split(' ').map(x => SAY[x] || x.replace(/kh/g, 'k').replace(/gh/g, 'g').replace(/vb/g, 'v').replace(/rh/g, 'r')
  .replace(/[aeẹioọu]/g, c => VOWEL[c] + '-').replace(/-n(?=$|[^aeẹioọu])/g, 'n-').replace(/-$/, '')).join(' ');
const ok = !!(window.speechSynthesis && window.SpeechSynthesisUtterance);
// a comma pauses between syllables, a full stop pauses longer between words
const syllables = t => respell(t).split(' ').map(w => w.split('-').join(', ')).join('. ');
function say(text){
  if (!ok || !text) return;
  const all = speechSynthesis.getVoices(), v = all.find(x => /^en[-_]NG/i.test(x.lang)) || all.find(x => /^en[-_]GB/i.test(x.lang)) || all.find(x => /^en/i.test(x.lang));
  const u = new SpeechSynthesisUtterance(syllables(text.replace(' (draft)', ''))); if (v) u.voice = v; u.lang = v ? v.lang : 'en-GB'; u.rate = 0.55;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
window.IgVoice = { ok, say, respell, syllables };
})();
