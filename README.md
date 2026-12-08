# Igbins (Phase 1 prototype)

One mission ("The Missing Royal Drum"), Junior (3–7) and Explorer (8–15) paths, five draft Edo words, locally saved badge, installable and offline after a first visit. No accounts, no tracking, no data collected.

## Run and test
    npm test
    npm start        # http://localhost:3000

## Deploy on Railway
1. Push this folder to a GitHub repo.
2. Railway → New Project → Deploy from GitHub repo. It detects Node and runs `npm start` (the server uses Railway's `PORT`).
3. Settings → Healthcheck path: `/healthz`.
4. Settings → Networking → Custom Domain → add `igbins.com` and create the DNS record Railway shows you.

## Content rules
- Edit words and story in `public/content.json`.
- Keep `"review": "pending"` until a fluent speaker has checked spelling and tone marks.
- Add recordings as `public/audio/<id>.mp3` and set `"audio": "/audio/<id>.mp3"`. Do not use AI voices for Edo.
- If you change any file, bump `CACHE` in `public/sw.js` so devices refresh.
