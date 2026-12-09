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
