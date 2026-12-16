# Igbins (Phase 1 + reviewer area)

One mission ("The Missing Royal Drum"), Junior (3–7) and Explorer (8–15) paths, five Edo words, locally saved badge, installable and offline after a first visit. No child accounts, no tracking. No npm dependencies.

## Run and test
    npm test
    ADMIN_PASSWORD=choose-one npm start     # http://localhost:3000  and  /admin

## Reviewer area: /admin
Sign in with `ADMIN_PASSWORD`. For each word a fluent reviewer can: correct the spelling and tone marks, record the Edo variety and source, upload a recording (speaker name and consent box required), and mark it reviewed with their name. Children see "✔ reviewed" and hear the recording only after that. Changing the spelling, English or recording sends the word back to pending. Every change is in the change log (passwords are never logged). Five wrong passwords lock sign-in for 15 minutes; sessions end after 60 idle minutes.

Share the password only with the reviewer. They type their own name when marking a word reviewed.

## Deploy on Railway
1. Push to GitHub, then Railway → Deploy from GitHub repo.
2. **Add a Volume** mounted at `/data`. Without it Railway erases reviews and recordings on every deploy. `/admin` shows a red warning if the volume is missing.
3. Variables: `ADMIN_PASSWORD` (required; the app refuses to start on Railway without it). `DATA_DIR` is optional when a volume is attached.
4. Healthcheck path `/healthz`. Networking → Custom Domain → `igbins.com`.

## Backups
A daily copy of the review data is kept in `/data/backups` (last 7). `/admin` has **Download backup** (review data and log; recordings live in `/data/audio`). Off-site backup is not built yet; download a backup before updates.

## The Storykeeper
After the drum is found, the Storykeeper tells short cards, one at a time. Every card carries a label: **History**, **Told in stories**, **Made up for this game** or **Think about it**. History and Told-in-stories cards are drafts (`"review": "pending"`, shown to children as "draft, waiting for review") with a `source` for the reviewer. Edit them in `public/content.json` under `story.keeper.cards`; there is no admin screen for them yet. Junior sees cards marked `"for": "all"`, Explorer sees all. The Storykeeper's picture is an original drawing in the app (not AI art). The wording of cards k4 and k5 (dates and the exile tradition) must be confirmed by an Edo history reviewer before launch.

## Notes
- Story text lives in `public/content.json`. The mission uses its first five words.
- Bump `CACHE` in `public/sw.js` when you change public files.

## Art
`public/art/scene-1…8.jpg` are the game backdrops (AI concept art, preview only). All 20 concept images are in `reference/` and are shown only in `/admin` under Reference art, with notes on what to check. The art is not approved and its licence is unknown, so confirm both before launch. Replace a backdrop by overwriting its file and bumping `CACHE` in `public/sw.js`.

## Game app shell (v0.3)
Neon multi-colour theme: a theme layer at the end of the CSS in `public/index.html` (change the `--cy --gr --ye --or --pk --pu` variables to recolour). Added in `public/index.html`, all on-device (no accounts, no new dependencies):
- **Navigation:** bottom bar (Home, Games, Rewards, Me); Help and Settings in the header.
- **Games:** library with Favourites and a Junior/Explorer switch. The mission, **Word Catch** and **Rhythm Lock** each play on their own.
- **Pause / Resume / Restart / Quit** in every mission step and game (Esc also pauses). The mission saves at each step; **Continue** is on Home and in Games.
- **Rewards:** points plus four badges (Drum Finder, Word Catcher, Beat Keeper, Story Listener). Add badges in the `BADGES` list.
- **Profile:** nickname and avatar only (no real names), level, statistics.
- **Settings:** sound, reduced motion, background pictures, text size, reset.
- **Parent Area** (behind a multiplication check): progress report, level, play-time reminder (15/30/60 min, pauses and needs the check to continue), reset all progress.
- **Help:** how to play, controls, privacy.
Not built: leaderboards, store, notifications, cloud sync, downloads manager, language lessons. Bumped `CACHE` to `igbins-v7`.

To add a game: add an entry in `view.games` and a step in `go()`/`acts.gplay`; `pauseGame`/`resumeGame` handle pausing.

## v0.4 additions (Stage 1 gaps)
All in `public/index.html`, on-device, no new dependencies. Cache is now `igbins-v10`.
- **Games:** search box, type filter (Adventure / Words / Music), sort (A–Z, Easiest first), and a **Details** screen per game with How to Play, difficulty, age and the badge it earns. Game data is the `GAMES` list.
- **In-mission help:** **Objectives** and **Hint** buttons under every mission step and mini-game (`OBJ`, `HINT`). Games pause while they are open.
- **Settings:** background music (simple on-device notes, no audio files), music volume and sound volume (Off / Low / Medium / High).
- **Tutorial:** shown once on first visit; **Tutorial / Replay Tutorial** in Help (`TUT`).
- **Saved Games:** list with Continue and **Delete Save** (from Games and Me).
- **Learn** (new nav tab): Language (the five draft Edo words) and History & Heritage (Storykeeper cards, drafts labelled).
Still not built: Age Groups filter, change difficulty, notifications, daily challenges, leaderboard, downloads manager, FAQ, Report Issue, Contact, Terms, admin CMS for games, and the other checklist sections (Adventure, Entertainment, Creative Studio, Challenge Arena, Explore the World).

## v0.5 additions
Cache `igbins-v11`. All on-device.
- **What's New:** in-app messages (`NEWS`) with Mark as Read, Mark all and Clear All; unread count on Home.
- **Challenges:** Daily (play 2 games) and Weekly (play 5 games) in Rewards, with Claim, completed count and Reward History (`CH`).
- **Game History** (from Me) lists recent plays.
- **Help:** FAQ, Terms and Privacy Policy (both DRAFT, need legal review before launch).
- **Settings:** Full Screen button.
Needs a decision or a backend, so not built: Report Issue / Contact (needs an email or inbox), notifications that arrive when the app is closed, cloud sync, admin CMS for games, leaderboard (children's safety), store (you chose to skip), accounts/login (by design).

## v0.8 art wiring
Cache `igbins-v12`. See `ASSETS.md` for the full list of images, their status and the notes for the cultural reviewer. Full-size originals are in `art-originals/` (not served).
- **App icon:** `public/icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `favicon-32.png` (manifest and head updated; `icon.svg` kept as a fallback).
- **Logo:** `public/img/brand/logo.webp` on Home (the page keeps a hidden `h1`). The header uses the app icon.
- **Loading screen:** `#splash` shows `img/brand/loading.webp`, the logo and a progress bar once per browser session (about 1.5 s, no animation when Reduce motion is on). Phones in portrait show the picture letterboxed so all four friends are visible. Home also uses it as the hero picture.
- **Characters:** `public/img/characters/` (explorer, inventor, wise-guide, trickster). They appear in Home "Meet the friends", as profile avatar choices (the Explorer is the default avatar), and the Wise Guide is the Storykeeper's picture. Edit `CHARS` in `index.html` to change them.
- **Badges:** `public/img/rewards/badge-explorer.webp` is used for Drum Finder and `badge-language.webp` for Word Catcher (`BIMG` in `index.html`). Beat Keeper and Story Listener still use the old drawn badge until their art exists. Swap Drum Finder to the royal-drum badge (prompt 57) when it is made.
- **Game covers:** add `img: '/img/...'` to a game in `GAMES` to override its backdrop picture. The mission uses `missing-royal-drum-cover.webp`.
- **Not wired yet:** `img/brand/welcome.webp` (placeholder in the wrong 2D style, to be regenerated). The mission still has Igbin the leopard as narrator; the Explorer is a different character, so decide whether they should be the same.
- The older README line that the Storykeeper picture is not AI art no longer applies. All art is AI-generated; confirm approval and licence before launch.
- The server now sends the right content type for `.webp`, `.jpg` and `.jpeg`.

- The prompt library with progress and next steps is in `docs/Igbins_Image_Generation_Prompt_Library.docx`.

## Word library (dictionary check)
`library/dictionary-check.json` holds 128 Bini words from the Wikivoyage Bini phrasebook (CC BY-SA: credit Wikivoyage and keep the same licence when sharing the word list), each checked against Agheyisi, *An Edo-English Dictionary* (1986). They appear in `/admin` under **Word library**, grouped by topic, with the dictionary spelling, page and a note. A red **check** tag means the dictionary disagrees with the phrasebook or has no entry.
- Library words are hidden from children until a reviewer marks them reviewed; then they join the word bank used by the games.
- Existing words (Hello, Mother, Father, One to Ten) show their dictionary note too; their spelling is not changed.
- The dictionary itself is not copied into the app: only spellings and page numbers for checking. `igbins_dictionary_check.csv` (delivered alongside) is the full check table.

## Edo/Bini library v2 (numbers, dictionary lookup, alphabet)
Files in `library/`: `edo-numbers-1-100.json`, `edo-dictionary.json` (3,808 entries), `edo-orthography.json`. None of them is served to children.
- **Numbers 1-100:** every number the app did not already have is added as a pending library word (`num-NN`) in `/admin` under Word library: Numbers, sorted by value. Numbers that were already there keep their spelling; where the new list spells it differently, the difference is added to the dictionary note. Each shows its dictionary check; 62 of the 100 are pattern-based and unverified. A number joins the Bini Numbers game only after a reviewer marks it reviewed.
- **Dictionary lookup:** `/admin` has a search box (Edo or English, accents ignored) over Agheyisi 1986. It is an unproofread OCR extraction: check the printed page. Reviewers only (`/api/admin/dictionary?q=`).
- **Alphabet and tone guide:** shown in `/admin` for reviewers (`/api/admin/orthography`). Not yet in the child Learn tab.
- **Rights:** the dictionary is copyrighted (Ethiope, 1986). It stays server-side and reviewer-only. Get the publisher's permission before showing its text to the public or shipping it in the app.
- Not built yet: age bands for words (the library leaves them blank until an educator assigns them), and a child-facing numbers lesson beyond the existing game.

## Recording studio (in /admin)
`/admin` has a **Recording studio: numbers** panel for phones and computers. Pick a number, choose Male or Female, enter the speaker's name, tick the consent box, record, listen, and **Save to this number**. It uploads straight to that word (the same recording slot as the per-word upload), then moves to the next number that has no recording. A new recording sends the word back to pending; children hear it only after it is reviewed. Chrome and Firefox record WebM or OGG, Safari records M4A; all are accepted and played back by the app. The studio lists every word that has a number (1-100 from the library, plus 200 and any you add; add 1000, 2000 and others with **Add words**: `Bini, English, 1000`). Each word keeps one recording, with the voice label stored beside it; two voices per word is not built yet. The microphone needs https (Railway) or localhost.

## Draft words in the games (SHOW_DRAFT_WORDS)
By default library words, including the new numbers 1-100, reach the games straight away as **draft** words (the games already show the banner "Bini spellings are drafts waiting for a fluent speaker's review"). Review is a separate step in `/admin`: it adds the "reviewed" tag and unlocks recordings. Recordings never play before the word is reviewed. **Before launch** set the Railway variable `SHOW_DRAFT_WORDS=0` to hide every library word from children until it is reviewed.

## Games tab, usage counters, sound and voice fixes (v0.9)
- **/admin → Games: settings and activity:** for every game you can show or hide it, rename it, change its description, move it up or down, and set its difficulty numbers (targets, lives, speed, time limit, rounds, how many numbers Bini Numbers asks, and so on). Ranges are clamped, **Back to defaults** resets one game. Children get the change the next time the app loads. The defaults live in `GAME_SCHEMA` in `server.js`; the games read them through `gv()` in `public/index.html`.
- **Harder by default:** Market stage 1 now needs 6 items (was 3), faster falling, Explorer has a 75 s time limit; Word Catch needs 10 or 16 bubbles and Junior now has 5 lives; Rhythm Lock needs 4 or 6 rounds from 3 or 4 beats; the Bini quizzes ask 8 questions, need 6 right, offer 3 choices, and Bini Numbers grows from 1-10 by 10 each stage until every number is in.
- **Usage counters:** the app sends `POST /api/play` (game, start/done/lost, Junior or Explorer, stage). Only counts per day and game are kept for 90 days: no name, no IP address, no device id. `/admin` shows the last 14 days. Mission starts and completions are counted; Word Catch and Rhythm Lock only when played on their own.
- **/admin → Bini numbers in the game:** a chip for every number 1-100, 200, 1000 and 2000 (green reviewed, amber draft, red missing, 🔊 recorded) and an **Add a number** form. Added numbers join the game as drafts at once.
- **Sound:** volume buttons now play a sample; the music is louder and higher (small phone speakers). Phones on silent mode, or Settings behind the sign-in, can still hide it. Settings needs a signed-in account.
- **Voice collection page:** it now says exactly what is wrong (not https, inside another app's browser, permission denied, no microphone, word list not loaded, invite code missing on the server). `VOICE_CODE` must be set as a Railway variable. Tap Record again to stop early (6 s maximum).
- **Admin uploads:** up to 8 MB, errors shown as a pop-up, `.m4a .mp3 .wav .ogg .opus .webm` accepted.
- Bumped `CACHE` to `igbins-v25`.

## Voice collection: automatic attach
When someone records on `/record.html`, the file is always kept in the `voices` folder. In addition, if the word has **no recording yet** and the speaker said they are an **adult**, the first recording is also attached to that word automatically. The word stays **pending**, so children cannot hear it until an admin listens and marks it reviewed (the word card shows "Auto-attached from the voice collection page"). A word that already has a recording is never replaced, and a child's recording is never attached automatically.

## Playable mission (v1.0): replaces the quiz steps
New file `public/mission-play.js` (loaded at the end of `index.html`, cache `igbins-v26`). The mission is now **welcome → trail → fix → finale → discover → keeper → reward**. The old quiz steps (`explore`, `listen`, `solve`) are no longer in the flow; `play` (Word Catch) and `drum` (Rhythm Lock) still work as their own games from the Games tab.
- **Sneak & Follow (`trail`)**: steer Igbin (touch-drag or arrow keys/WASD) along glowing footprints, say the greeting to Iye and Érhá to open the gate, then choose the path whose sign shows the right number of drumsticks. Junior: tap-to-walk, sleeping guards are harmless, the right path glows. Explorer: hold to walk and let go to freeze; guards open their eyes in turn and send you back to a safe spot if you move; you are asked for Eva (two) or Eha (three) at random and the wrong path is a dead end.
- **Drag & Fix (`fix`)**: rub dust off the Trickster's note, rebuild the drum stand (snap-to-target), pack the right number of drumsticks (Junior sees the number; Explorer gets the Edo word). Extra sticks jump back out.
- **Play the Royal Drum (`finale`)**: falling glowing balls on three drums. Junior: free play, wide timing, no penalty, every tap makes music. Explorer: tighter timing, the Trickster calls "Eva!" or "Eha!" before groups of two or three balls, misses lower the Festival Meter a little. Keys A/S/D or 1/2/3 also work.
- **Edo audio**: each moment calls `sayWord(id)`. A reviewed word with a recording plays it; otherwise a simple tone plays. Nothing was added to the word store.
- **Tuning**: speeds, timing windows and sizes are constants at the top of each function in `mission-play.js` (field is 300 x 420 logical units). Pause, Objectives and Hint work in the mission steps.
- Saved games from the old flow restart at the first new step.
- **Not done**: no new art (Igbin, the parents and props are drawn in code; the Trickster uses `img/characters/trickster.webp`), no sound files, and the Iye/Érhá people are simple placeholders to be replaced with approved art. Game settings in `/admin` do not control these three steps yet.

## Dictionary word pool (v1.1)
The dictionary (`library/edo-dictionary.json`, 3,808 entries, Agheyisi 1986, OCR) is now the main source of vocabulary, not just the 128-word phrasebook list.
- `node tools/mine-dictionary.js` mines it into `library/edo-dictionary-words.json`: nouns and adjectives whose first meaning is a simple everyday word (animals, food and drink, body, family and people, home things, nature and places, colours and sizes). Only the headword, our own one-word English label, the topic and the page number are kept; the dictionary's definitions and example sentences are not copied. Edit the word lists at the top of the script to widen or narrow the pool, then run it again and restart the server.
- On start the server adds them (`dx-NNNNN`) as pending library words, skipping any word the app already has (82 added in the first run, 14 duplicates skipped). They show in `/admin` under **Word library: ... (dictionary)** with the headword, OCR pronunciation and page. Headwords have **no underdots or tone marks**, and OCR has mangled some (for example "Omomg"): the reviewer must correct each one against the printed page.
- They reach the Bini Words game as draft words while `SHOW_DRAFT_WORDS` is on. **Set `SHOW_DRAFT_WORDS=0` before launch** so children only see reviewed words.
- Explorer now counts one to five in the mission (the trail signs and the satchel use the number words from the numbers library).
- Rights: the dictionary is copyrighted. This pool uses single headwords only, but get the publisher's permission before launch and keep the reviewer-only rule for its text.

## Dictionary v1.5 and the new Library screen
- `library/dictionary.json` is rebuilt from the Edo/Bini Master Library v1.5 with `python3 tools-build-library.py path/to/MASTER_LIBRARY_V1`. It has 5,412 entries (was 5,017), including 873 cleaned entries with proper Ẹ/Ọ and tone marks. Source meanings are kept exactly; trailing OCR marks (`! ? * ®` and quotes) are removed from imported headwords for display only, and the original is kept in the `ocr` field. 193 picture-library records that were stored English-first (word "Chair", meaning "aga") are flipped so the Edo word is the headword; the original text is kept in `variants` when the name list had other names.
- The script also copies the 308 recordings into `public/audio-lib/` and the 122 pictures into `public/img/words/`. Existing files are never overwritten. `audio` and `img` are only set when the file exists. 941 indexed recordings are not available locally and are not linked.
- Library screen redesign (all in `public/index.html`, classes `dx-*`): search with clear button, one-row direction switch, scrolling A-Z strip, picture thumbnails, a full-screen entry sheet on phones (side panel from 900px wide), previous/next word, meaning split into numbered senses, simple-words explanation, related-word chips, and a card layout for Numbers and Categories. Esc or the back arrow closes the sheet. Cache is `igbins-v39`.
- Numbers 1-100 in the master library match `library/numbers.json`, so that file is unchanged.

## Master Library v2.0 and Proverbs
- `library/dictionary.json` is rebuilt from Master Library V2.0 (5,189 master records) with `python3 tools-build-library.py path/to/MASTER_LIBRARY_V1`: 5,050 entries are shown. The 202 numbered OCR records removed in V2.0 are gone; 145 headwords that still end in an index number ("ibie 1", "sin2") are shown without it (original kept in `ocr`); 138 exact duplicates (same headword and meaning, ignoring case, tone marks and punctuation) are shown once with their audio, picture and sources merged. The master library is not changed.
- New **Proverbs** tab in the Library (`public/proverbs.json`, 90 itan from Master Library V2.5 (originally 11), written by the build script). Each proverb is folded by default; open it for the word-for-word and plain meaning. Marked draft until a fluent reviewer approves the Edo spelling. The remote audio links in the master are not used.
- Cache is `igbins-v40`.
- Rebuilt from Master Library V2.4 (grammar draft): same 5,050 entries as V2.0; no new audio or pictures; the V2.4 part-of-speech labels and draft notes are not shown in the app.

## Proverb card and tap-to-description (cache igbins-v41)
- A random proverb card (Itan) shows on Home and at the top of the Library. Only the proverb line is visible; **Meaning** is folded. **Another** shows a different one. Data: `public/proverbs.json`.
- Tapping a word in the dictionary now always brings its description into view (`dictReveal`): top of the full-screen sheet on phones, scrolled into view in the side panel on wider screens. Previous/Next and related-word chips do the same; a related word now opens its entry directly. If a search has no results the page is never left locked.
