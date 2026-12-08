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

## Notes
- Story text lives in `public/content.json`. The mission uses its first five words.
- Bump `CACHE` in `public/sw.js` when you change public files.
