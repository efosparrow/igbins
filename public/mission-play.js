/* Igbins: playable mission steps (loaded by index.html after the main script).
   Replaces the quiz-style steps with three things the child DOES:
     1. trail   - Sneak & Follow: steer Igbin along glowing footprints, greet Iye and Erha, pick a path by counting.
     2. fix     - Drag & Fix: sweep dust off the note, rebuild the drum stand, pack the right number of drumsticks.
     3. finale  - Play the Royal Drum: tap falling orbs on three drums with the Trickster.
   No libraries, no new network calls. Edo words are used as controls; recordings play only when a word has one
   (reviewed), otherwise a simple tone is played. Uses the app's globals: S, C, ST, ART, view, acts, G, later, beep ... */
(function () {
  'use strict';
  const W = 300, H = 420; // logical field size for all three steps (aspect 5:7)
  const NUMW = ['n1', 'eva', 'eha', 'n4', 'n5']; // Edo number words 1-5 (from the word bank / numbers library)

  const CSS = `
.mp-wrap{width:100%;max-width:430px;margin:6px auto}
.mp-bar{display:flex;gap:8px;justify-content:center;align-items:center;min-height:48px}
.mp-slot{width:46px;height:46px;border:2px dashed var(--line);border-radius:12px;display:grid;place-items:center;background:#0f1626;opacity:.6}
.mp-slot.on{border:2px solid var(--ye);box-shadow:0 0 12px var(--ye);opacity:1;animation:mppop .4s}
.mp-slot .art{width:34px;height:34px}
.mp-msg{min-height:3.1em;text-align:center;font-weight:700;color:var(--ye);margin:6px 4px;line-height:1.25}
.mp-help{text-align:center;margin:4px}
.mp-f{position:relative;width:100%;aspect-ratio:5/7;container-type:inline-size;overflow:hidden;border:2px solid var(--cy);border-radius:18px;
  background:radial-gradient(circle at 50% 0,#1a2a4d 0,#0a1020 70%);touch-action:none;user-select:none;-webkit-user-select:none;box-shadow:inset 0 0 40px rgba(34,211,238,.12)}
.mp-f.trail{background:linear-gradient(#0a1020,#10233a 55%,#17361f)}
.mp-f.fix{background:linear-gradient(#1b1020,#2a1a14)}
.mp-e{position:absolute;transform:translate(-50%,-50%);pointer-events:none}
.mp-e .art{width:100%;height:auto;aspect-ratio:1}
.mp-r{position:absolute;pointer-events:none;border-radius:10px}
.mp-r.hedge{background:repeating-linear-gradient(45deg,#1f6b34 0 6px,#17542a 6px 12px);border:2px solid #0d3a1c}
.mp-r.gate{background:repeating-linear-gradient(90deg,#8a5a2a 0 8px,#5d3a18 8px 12px);border:2px solid #2b1608;transition:opacity .6s,transform .6s}
.mp-r.gate.open{opacity:0;transform:scaleY(.1)}
.mp-p{z-index:5;transition:none}.mp-p.walk{animation:mpbob .3s infinite alternate}
.mp-print{font-size:6cqw;filter:grayscale(.3);animation:mpglow 1.2s infinite alternate}
.mp-print.got{animation:none;opacity:.18;filter:grayscale(1)}
.mp-guard{font-size:9cqw;text-align:center;width:14%}
.mp-guard .ring{position:absolute;left:50%;top:50%;width:53cqw;height:53cqw;margin:-26.5cqw 0 0 -26.5cqw;border:2px dashed transparent;border-radius:50%}
.mp-guard.warn .ring{border-color:#ffd23f}.mp-guard.awake .ring{border-color:#ff4d6d;background:rgba(255,77,109,.12)}
.mp-npc{width:15%;transition:left .8s}.mp-npc b{display:block;font-size:4cqw;color:#fff;text-align:center;text-shadow:0 1px 3px #000;margin-top:-2px}
.mp-say{position:absolute;left:50%;top:-30%;transform:translateX(-50%);background:#fff;color:#0b1020;border-radius:12px;padding:2px 8px;font-size:4.4cqw;font-weight:800;white-space:nowrap}
.mp-sign{width:19%;background:#5d3a18;border:2px solid #2b1608;border-radius:8px;padding:4px 2px;display:flex;gap:3px;justify-content:center;transform:translate(-50%,-50%)}
.mp-sign.glow{box-shadow:0 0 18px 4px var(--ye);border-color:var(--ye)}
.mp-stk{display:block;width:6px;height:34px;background:#e0a85a;border-radius:3px;border:1px solid #2b1608;transform:rotate(14deg)}
.mp-door{width:22%}
.mp-greet{position:absolute;left:50%;bottom:4%;transform:translateX(-50%);z-index:9;font-size:6.5cqw;padding:10px 22px;border-radius:99px;border:3px solid #fff;background:var(--pk);color:#fff;font-weight:800;box-shadow:0 0 18px var(--pk);cursor:pointer;animation:mppulse 1s infinite alternate}
.mp-note{background:#f3e6c8;color:#2b1608;border-radius:10px;padding:2.5cqw;font-size:4.3cqw;font-weight:700;text-align:center;width:78%!important;min-height:22%;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 16px #000a}
.mp-dust{position:absolute;inset:0;display:grid;grid-template-columns:repeat(10,1fr);grid-template-rows:repeat(4,1fr);border-radius:10px;overflow:hidden;pointer-events:none}
.mp-dust i{background:#8d8070;opacity:.96;transition:opacity .35s}.mp-dust i.c{opacity:0}
.mp-broom{font-size:9cqw;z-index:6}
.mp-slotbox{border:3px dashed #ffd23f88;border-radius:8px;background:#ffd23f14}
.mp-slotbox.ok{border-color:transparent;background:none}
.mp-leg{background:linear-gradient(90deg,#b4741f,#e0a85a,#b4741f);border:2px solid #2b1608;border-radius:6px}
.mp-ring{border:5px solid #e0a85a;border-radius:50%;box-shadow:0 0 0 2px #2b1608 inset,0 0 0 2px #2b1608}
.mp-drag{pointer-events:auto!important;cursor:grab;touch-action:none;z-index:4}
.mp-drag.lift{z-index:8;filter:drop-shadow(0 8px 6px #000a)}
.mp-drag.snapped{pointer-events:none!important;z-index:2}
.mp-sat{background:linear-gradient(#a8692a,#7a4617);border:3px solid #2b1608;border-radius:12px 12px 40px 40px;height:21%;width:40%!important;display:flex;align-items:flex-end;justify-content:center;gap:2px;padding-bottom:3%}
.mp-sat.bounce{animation:mpbounce .45s}
.mp-sat .in{width:7px;height:38px;background:#e0a85a;border:1px solid #2b1608;border-radius:3px;transform:rotate(10deg)}
.mp-want{display:flex;gap:6px;justify-content:center;margin-top:4px}.mp-want i{width:8px;height:28px;border:2px dashed #ffd23f;border-radius:4px}
.mp-pop{position:absolute;transform:translate(-50%,-100%);font-weight:900;color:var(--ye);font-size:8cqw;text-shadow:0 2px 6px #000;animation:mpfloat 1s forwards;pointer-events:none;z-index:9}
.mp-meter{position:absolute;left:5%;right:5%;top:2.5%;height:3.2cqw;min-height:12px;border:2px solid var(--ye);border-radius:99px;overflow:hidden;background:#0b1020;z-index:3}
.mp-meter i{display:block;height:100%;width:0;background:var(--rb);transition:width .25s}
.mp-lane{position:absolute;top:22%;bottom:0;width:20%;transform:translateX(-50%);background:linear-gradient(rgba(255,255,255,0),rgba(255,255,255,.07));border-left:1px dashed #ffffff22;border-right:1px dashed #ffffff22;pointer-events:none}
.mp-orb{width:13.5%;aspect-ratio:1;border-radius:50%;box-shadow:0 0 16px 4px currentColor;border:3px solid #fff;background:radial-gradient(circle at 35% 30%,#fff,currentColor 65%)}
.mp-orb.fade{animation:mpfade .35s forwards}
.mp-drum{position:absolute;transform:translate(-50%,-50%);width:26%;aspect-ratio:1;padding:0;border-radius:50%;border:3px solid;background:#111a2e;cursor:pointer;touch-action:none;z-index:6}
.mp-drum .art{pointer-events:none}.mp-drum.lit{background:#2a3a63;transform:translate(-50%,-50%) scale(1.12)}
.mp-char{width:26%;z-index:2}.mp-char img{width:100%;display:block}
.mp-char.dance{animation:mpdance .45s}
.mp-bub{background:#fff;color:#0b1020;border-radius:14px;padding:3px 12px;font-weight:900;font-size:6cqw;white-space:nowrap;z-index:4;transform:translate(-50%,-50%) scale(1);transition:transform .2s}
.mp-bub:empty{transform:translate(-50%,-50%) scale(0)}
@keyframes mpbob{to{transform:translate(-50%,-56%)}}
@keyframes mpglow{to{opacity:.55;transform:translate(-50%,-50%) scale(1.25)}}
@keyframes mppop{50%{transform:scale(1.3)}}
@keyframes mppulse{to{transform:translateX(-50%) scale(1.07)}}
@keyframes mpbounce{40%{transform:translate(-50%,-50%) scale(1.15,.85)}70%{transform:translate(-50%,-50%) scale(.92,1.08)}}
@keyframes mpfloat{to{transform:translate(-50%,-220%);opacity:0}}
@keyframes mpfade{to{transform:translate(-50%,-50%) scale(1.8);opacity:0}}
@keyframes mpdance{25%{transform:translate(-50%,-62%) rotate(-8deg)}75%{transform:translate(-50%,-62%) rotate(8deg)}}
@keyframes mpshake{25%{margin-left:-6px}75%{margin-left:6px}}
.mp-f.shake{animation:mpshake .3s}
html.calm .mp-f *,html.calm .mp-f{animation:none!important;transition:none!important}`;
  const sty = document.createElement('style'); sty.textContent = CSS; document.head.appendChild(sty);

  // ---------- helpers ----------
  const pc = (v, t) => (v / t * 100).toFixed(2) + '%';
  const box = (cls, x, y, w, html, extra) => `<div class="mp-e ${cls}" style="left:${pc(x, W)};top:${pc(y, H)};width:${pc(w, W)};${extra || ''}">${html || ''}</div>`;
  const rect = (cls, r) => `<div class="mp-r ${cls}" style="left:${pc(r[0], W)};top:${pc(r[1], H)};width:${pc(r[2] - r[0], W)};height:${pc(r[3] - r[1], H)}"></div>`;
  const place = (el, x, y) => { el.style.left = pc(x, W); el.style.top = pc(y, H); };
  const wd = id => (C.words || []).concat(C.bank || []).find(w => w.id === id) || { id, edo: id, en: id, review: 'pending' };
  const plain = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
  const junior = () => S.level === 'junior';
  const prm = () => ST.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fieldPt = (f, e) => { const r = f.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };

  // Say an Edo word: plays the reviewed recording if there is one, otherwise a simple tone.
  function sayWord(id, tone) {
    const w = wd(id);
    if (w.audio && ST.snd && SVOL[ST.sv]) { try { const a = new Audio(w.audio); a.volume = SVOL[ST.sv]; a.play().catch(() => {}); return; } catch (e) {} }
    if (ST.snd && window.IgVoice && IgVoice.ok) return IgVoice.say(w.edo);
    beep(tone == null ? 1 : Math.max(0, Math.min(2, tone)));
  }
  function msg(h, speakIt) {
    const m = $('#mpm'); if (m) m.innerHTML = h;
    if (speakIt && junior()) tell(typeof speakIt === 'string' ? speakIt : plain(h)); // pre-readers get everything read aloud (English only)
  }
  function bar() {
    const b = $('#mpbar'); if (!b) return;
    b.innerHTML = C.story.clues.map(c => `<span class="mp-slot ${S.mc.includes(c.id) ? 'on' : ''}" title="${esc(c.label)}">${icon(c.icon)}</span>`).join('');
  }
  function addClue(id, quiet) {
    if (S.mc.includes(id)) return; S.mc.push(id); bar();
    const c = C.story.clues.find(x => x.id === id);
    if (c && !quiet) msg(`<b>${esc(c.label)}:</b> ${esc(c.text)}`, c.text);
    beep(2);
  }
  const draftNote = ids => ids.some(i => wd(i).review !== 'reviewed') ? '<p class="small mp-help">Edo spellings are drafts waiting for a fluent speaker’s review. Recordings play once a word is reviewed.</p>' : '';
  const shell = (cls, ids) => `<div class="mp-wrap"><div class="mp-bar" id="mpbar"></div><p class="mp-msg" id="mpm" role="status"></p><div id="mpf" class="mp-f ${cls}"></div>${draftNote(ids)}</div>`;

  let cleanups = [];
  const listen = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); cleanups.push(() => t.removeEventListener(ev, fn, o)); };
  let TS = null; // trail state

  // ======================================================================
  // 1. SNEAK & FOLLOW
  // ======================================================================
  const PR = [[150, 360], [178, 325], [192, 292], [165, 262], [140, 236]]; // glowing footprints
  const person = c => `<svg class="art" viewBox="0 0 60 80" aria-hidden="true"><ellipse cx="30" cy="62" rx="22" ry="16" fill="${c}" stroke="#2b1608" stroke-width="3"/><circle cx="30" cy="28" r="15" fill="#8a5a3a" stroke="#2b1608" stroke-width="3"/><path d="M15 24q15-16 30 0" fill="${c}" stroke="#2b1608" stroke-width="3"/><circle cx="25" cy="30" r="1.8" fill="#2b1608"/><circle cx="35" cy="30" r="1.8" fill="#2b1608"/><path d="M25 37q5 4 10 0" stroke="#2b1608" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;

  function trailStart() {
    S.mc = []; const f = $('#mpf'); if (!f) return;
    const ex = !junior(), n = ex ? 2 + (Math.random() * 3 | 0) : 2, ask = NUMW[n - 1], wn = n === 2 ? 3 : Math.random() < .5 ? n - 1 : n + 1, lane = Math.random() < .5 ? 'L' : 'R';
    const divider = [140, 70, 160, 142], dead = lane === 'L' ? [160, 70, 260, 82] : [40, 70, 140, 82], gate = [40, 194, 260, 206];
    const sticks = k => '<i class="mp-stk"></i>'.repeat(k);
    const T = TS = { ex, ask, n, wn, lane, x: 150, y: 392, tx: 0, ty: 0, hasT: false, down: false, keys: {}, open: false, done: false, got: 0,
      cp: { x: 150, y: 392 }, grace: 0, stuck: 0, deadAt: 0, hinted: 0, flip: 1, rects: [divider, dead], gate,
      guards: [{ x: 70, y: 330, t: 0, c: 3.6, s: -1 }, { x: 232, y: 272, t: 1.9, c: 3.6, s: -1 }] };
    f.innerHTML =
      rect('hedge', [0, 0, 40, H]) + rect('hedge', [260, 0, W, H]) + rect('hedge', divider) + rect('hedge', dead) + rect('gate', gate).replace('class="mp-r gate"', 'class="mp-r gate" id="mpgate"') +
      box('mp-door', 150, 38, 66, ART.door()) +
      box('mp-sign' + (ex ? '' : (lane === 'L' ? ' glow' : '')), 92, 154, 57, sticks(lane === 'L' ? n : wn)) +
      box('mp-sign' + (ex ? '' : (lane === 'R' ? ' glow' : '')), 208, 154, 57, sticks(lane === 'R' ? n : wn)) +
      PR.map((p, i) => box('mp-print', p[0], p[1], 24, '🐾', '', i).replace('class="mp-e mp-print"', `class="mp-e mp-print" data-i="${i}"`)).join('') +
      T.guards.map((g, i) => box('mp-guard', g.x, g.y, 42, `<span class="face">😴</span><span class="ring"></span>`).replace('class="mp-e mp-guard"', `class="mp-e mp-guard" id="mpg${i}"`)).join('') +
      box('mp-npc', 112, 198, 45, person('#ff9f2e') + `<b>${esc(wd('iye').edo)}</b>`, '').replace('class="mp-e mp-npc"', 'class="mp-e mp-npc" id="mpiye"') +
      box('mp-npc', 188, 198, 45, person('#a66bff') + `<b>${esc(wd('erha').edo)}</b>`, '').replace('class="mp-e mp-npc"', 'class="mp-e mp-npc" id="mperha"') +
      box('mp-p', T.x, T.y, 34, ART.igbin()).replace('class="mp-e mp-p"', 'class="mp-e mp-p" id="mpp"') +
      `<button class="mp-greet" id="mpgreet" data-act="mpgreet" hidden>${esc(wd('koyo').edo)}!</button>`;
    bar();
    msg(ex ? 'Follow the glowing footprints. Hold and drag to walk, let go to freeze.' : 'Touch the screen to walk. Follow the glowing footprints!', ex ? '' : 'Touch the screen to walk. Follow the glowing footprints!');

    const f2 = f, setT = e => { const [x, y] = fieldPt(f2, e); T.tx = x; T.ty = y; T.hasT = true; };
    listen(f, 'pointerdown', e => { if (e.target.closest('button')) return; if (S.paused) return; T.down = true; try { f.setPointerCapture(e.pointerId); } catch (x) {} setT(e); });
    listen(f, 'pointermove', e => { if (T.down) setT(e); });
    const up = () => { T.down = false; if (T.ex) T.hasT = false; }; // Explorer: let go = freeze
    listen(f, 'pointerup', up); listen(f, 'pointercancel', up);
    const kmap = { arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r', arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd' };
    listen(document, 'keydown', e => { const k = kmap[e.key.toLowerCase()]; if (!k || $('#ov')) return; T.keys[k] = 1; e.preventDefault(); });
    listen(document, 'keyup', e => { const k = kmap[e.key.toLowerCase()]; if (k) T.keys[k] = 0; });

    const blocked = (x, y) => x < 48 || x > 252 || y < 16 || y > 404 ||
      (T.open ? T.rects : T.rects.concat([T.gate])).some(r => x + 8 > r[0] && x - 8 < r[2] && y + 8 > r[1] && y - 8 < r[3]);
    const player = $('#mpp'), greet = $('#mpgreet');
    const g = G = { raf: 0, last: performance.now(), paused: false, over: false, won: false, tick: null };
    g.tick = t => {
      if (G !== g) return;
      const dt = Math.min(.05, (t - g.last) / 1000); g.last = t;
      if (!T.done) {
        let dx = (T.keys.r || 0) - (T.keys.l || 0), dy = (T.keys.d || 0) - (T.keys.u || 0), usedKeys = dx || dy;
        if (!usedKeys && T.hasT) { const vx = T.tx - T.x, vy = T.ty - T.y, d = Math.hypot(vx, vy); if (d < 5) T.hasT = false; else { dx = vx / d; dy = vy / d; } }
        else if (usedKeys) { T.hasT = false; const d = Math.hypot(dx, dy); dx /= d; dy /= d; }
        const sp = T.ex ? 112 : 96, ox = T.x, oy = T.y;
        let nx = T.x + dx * sp * dt, ny = T.y + dy * sp * dt;
        if (!blocked(nx, T.y)) T.x = nx; if (!blocked(T.x, ny)) T.y = ny;
        const moved = Math.abs(T.x - ox) + Math.abs(T.y - oy) > .01;
        if ((dx || dy) && !moved) { T.stuck += dt; if (T.stuck > .4) { T.hasT = false; T.stuck = 0; } } else T.stuck = 0;
        if (dx) T.flip = dx < 0 ? -1 : 1;
        place(player, T.x, T.y); player.firstElementChild.style.transform = `scaleX(${T.flip})`; player.classList.toggle('walk', moved && !prm());

        // footprints
        PR.forEach((p, i) => { const el = f.querySelector(`.mp-print[data-i="${i}"]`); if (el && !el.classList.contains('got') && Math.hypot(T.x - p[0], T.y - p[1]) < 22) { el.classList.add('got'); T.got++; beep(i % 3); if (T.got === PR.length) { addClue('c1'); T.cp = { x: 140, y: 238 }; } } });
        // sleeping guards (Explorer: freeze while their eyes are open)
        T.grace = Math.max(0, T.grace - dt);
        T.guards.forEach((gd, i) => {
          gd.t += dt; const c = gd.t % gd.c, s = !T.ex ? 0 : c < 2.1 ? 0 : c < 2.6 ? 1 : 2, el = $('#mpg' + i);
          if (s !== gd.s) { gd.s = s; el.classList.toggle('warn', s === 1); el.classList.toggle('awake', s === 2); el.querySelector('.face').textContent = s === 0 ? '😴' : s === 1 ? '😳' : '👀'; if (s === 2) beep(0); }
          if (T.ex && s === 2 && moved && !T.grace && Math.hypot(T.x - gd.x, T.y - gd.y) < 80) {
            T.x = T.cp.x; T.y = T.cp.y; T.hasT = false; T.grace = 1.2; f.classList.add('shake'); later(() => f.classList.remove('shake'), 320);
            msg('Shh! The guard saw you. Back to the safe spot — freeze when the eyes open!', 'Shh! Back to the safe spot.');
          }
        });
        // gate with Iye and Erha
        const prints = T.got === PR.length, nearGate = Math.hypot(T.x - 150, T.y - 215) < 90;
        greet.hidden = !(prints && !T.open && nearGate);
        if (!prints && !T.open && nearGate && Date.now() - T.hinted > 3500) { T.hinted = Date.now(); msg('Follow every glowing footprint first.', 'Follow every glowing footprint first.'); }
        // wrong path
        if (T.open && T.y < 120 && T.y > 84 && ((T.lane === 'L' && T.x > 160) || (T.lane === 'R' && T.x < 140)) && Date.now() - T.deadAt > 3000) {
          T.deadAt = Date.now();
          msg(T.ex ? `Dead end! Count the sticks again: <b>${esc(wd(T.ask).edo)}</b> means <b>${esc(wd(T.ask).en.toLowerCase())}</b>.` : 'Dead end! Take the glowing path.', T.ex ? false : 'Dead end! Take the glowing path.');
        }
        // door
        if (T.open && Math.hypot(T.x - 150, T.y - 40) < 30) {
          T.done = true; g.won = true; beep(2); player.classList.remove('walk');
          msg('You made it to the music room!', true); later(() => { if (G === g) next(); }, 1400);
        }
      }
      if (!g.paused) g.raf = requestAnimationFrame(g.tick);
    };
    g.raf = requestAnimationFrame(g.tick);
  }

  function greetGate() {
    const T = TS; if (!T || T.open || S.paused) return;
    T.open = true; sayWord('koyo', 1);
    $('#mpgreet').hidden = true; $('#mpgate').classList.add('open');
    ['mpiye', 'mperha'].forEach((id, i) => { const el = $('#' + id); el.insertAdjacentHTML('beforeend', `<span class="mp-say">${esc(wd('koyo').edo)}!</span>`); later(() => { el.style.left = pc(i ? 238 : 62, W); const s = el.querySelector('.mp-say'); if (s) s.remove(); }, 900); });
    T.cp = { x: 150, y: 185 };
    msg(T.ex ? `<b>${esc(wd('iye').edo)}</b> and <b>${esc(wd('erha').edo)}</b> smile and step aside. Now follow the path with <b>${esc(wd(T.ask).edo)}</b> drumsticks!`
      : `They say hello back and step aside. Follow the glowing path!`, T.ex ? false : 'They say hello back and step aside. Follow the glowing path!');
    if (T.ex) later(() => sayWord(T.ask, 0), 700);
  }

  // ======================================================================
  // 2. DRAG & FIX
  // ======================================================================
  function drag(el, onDrop, onLift) {
    let off = null, home = null;
    el.classList.add('mp-drag');
    el.addEventListener('pointerdown', e => {
      if (S.paused) return; e.preventDefault(); const f = $('#mpf'), [x, y] = fieldPt(f, e);
      off = [parseFloat(el.dataset.x) - x, parseFloat(el.dataset.y) - y]; home = [parseFloat(el.dataset.x), parseFloat(el.dataset.y)];
      el.classList.add('lift'); try { el.setPointerCapture(e.pointerId); } catch (x2) {} if (onLift) onLift();
    });
    el.addEventListener('pointermove', e => {
      if (!off) return; const [x, y] = fieldPt($('#mpf'), e), nx = Math.max(20, Math.min(W - 20, x + off[0])), ny = Math.max(20, Math.min(H - 20, y + off[1]));
      el.dataset.x = nx; el.dataset.y = ny; place(el, nx, ny);
    });
    const end = () => { if (!off) return; off = null; el.classList.remove('lift'); onDrop(parseFloat(el.dataset.x), parseFloat(el.dataset.y), home); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  const mkDrag = (cls, x, y, w, h, html) => { const d = document.createElement('div'); d.className = 'mp-e ' + cls; d.dataset.x = x; d.dataset.y = y; d.style.cssText = `left:${pc(x, W)};top:${pc(y, H)};width:${pc(w, W)};${h ? 'height:' + pc(h, H) + ';' : ''}`; d.innerHTML = html || ''; return d; };
  const moveTo = (el, x, y) => { el.dataset.x = x; el.dataset.y = y; el.style.transition = prm() ? 'none' : 'left .25s,top .25s'; place(el, x, y); setTimeout(() => { el.style.transition = ''; }, 300); };
  const pop = (f, x, y, t) => { const p = document.createElement('div'); p.className = 'mp-pop'; p.style.left = pc(x, W); p.style.top = pc(y, H); p.textContent = t; f.appendChild(p); setTimeout(() => p.remove(), 1000); };

  function fixStart() {
    S.mc = ['c1']; const f = $('#mpf'); if (!f) return; bar();
    f.innerHTML = ''; G = null;
    dust(f);
  }
  // Step 1: rub the dust off the Trickster's note
  function dust(f) {
    const c2 = C.story.clues.find(c => c.id === 'c2');
    msg('1 of 3 · Rub the dust off the note with your finger.', 'Rub the dust off the note with your finger.');
    f.innerHTML = box('mp-note', 150, 130, 234, `<span>${esc(c2.text)}</span><div class="mp-dust" id="mpd">${'<i></i>'.repeat(40)}</div>`) + box('mp-broom', -50, -50, 30, '🧹').replace('class="mp-e mp-broom"', 'class="mp-e mp-broom" id="mpbr"');
    const d = $('#mpd'), cells = [...d.children], br = $('#mpbr'); let down = false, done = false;
    const clear = e => {
      if (done) return; const r = d.getBoundingClientRect(), cx = (e.clientX - r.left) / r.width * 10, cy = (e.clientY - r.top) / r.height * 4;
      const [x, y] = fieldPt(f, e); place(br, x, y - 14);
      if (cy < -.8 || cy > 4.8 || cx < -.8 || cx > 10.8) return;
      cells.forEach((el, i) => { if (Math.hypot((i % 10) + .5 - cx, ((i / 10) | 0) + .5 - cy) < 1.15) el.classList.add('c'); });
      if (cells.filter(el => el.classList.contains('c')).length >= 34) { done = true; cells.forEach(el => el.classList.add('c')); addClue('c2'); br.remove(); later(() => stand(f), 2200); }
    };
    listen(f, 'pointerdown', e => { down = true; try { f.setPointerCapture(e.pointerId); } catch (x) {} clear(e); });
    listen(f, 'pointermove', e => { if (down) clear(e); });
    listen(f, 'pointerup', () => { down = false; }); listen(f, 'pointercancel', () => { down = false; });
  }
  // Step 2: rebuild the broken drum stand (snap-to-target)
  function stand(f) {
    cleanups.forEach(c => c()); cleanups = [];
    msg('2 of 3 · The festival drum stand is broken. Drag the pieces to the dotted spots.', 'The drum stand is broken. Drag the pieces to the dotted spots.');
    const jr = junior(), slots = [{ k: 'leg', x: 112, y: 300, w: 22, h: 76 }, { k: 'leg', x: 188, y: 300, w: 22, h: 76 }, { k: 'ring', x: 150, y: 240, w: 96, h: 30 }];
    let html = '<div style="position:absolute;left:18%;right:18%;top:78%;height:2.5%;background:#5d3a18;border-radius:6px;border:2px solid #2b1608"></div>';
    f.innerHTML = html; let left = 0;
    slots.forEach((s, i) => {
      const sb = mkDrag('mp-slotbox', s.x, s.y, s.w, s.h); sb.classList.remove('mp-drag'); sb.style.pointerEvents = 'none'; sb.dataset.i = i; if (s.k === 'ring') sb.style.borderRadius = '50%'; f.appendChild(sb); s.el = sb; s.free = true;
      if (jr && s.k === 'ring') { s.free = false; sb.className = 'mp-e mp-ring'; sb.style.cssText += ';border-color:#e0a85a;background:none'; return; } // Junior: top ring already on
      left++;
      const sx = [62, 238, 150][i], sy = [372, 372, 392][i], p = mkDrag(s.k === 'ring' ? 'mp-ring' : 'mp-leg', sx, sy, s.w, s.h);
      f.appendChild(p);
      drag(p, (x, y, home) => {
        const t = slots.find(q => q.free && q.k === s.k && Math.hypot(q.x - x, q.y - y) < 40);
        if (!t) { moveTo(p, home[0], home[1]); return; }
        t.free = false; p.classList.add('snapped'); moveTo(p, t.x, t.y); t.el.classList.add('ok'); beep(left % 3); sayWord(left === 1 ? 'n1' : left === 2 ? 'eva' : 'eha', left);
        if (--left === 0) { msg('The stand is fixed!', true); later(() => sticks(f), 1500); }
      });
    });
  }
  // Step 3: pack the right number of drumsticks into the satchel (Edo number words)
  function sticks(f) {
    addClue('c3', true);
    const ex = !junior(), n = ex ? 2 + (Math.random() * 4 | 0) : 2, ask = NUMW[n - 1], order = NUMW;
    let count = 0, over = 0;
    const c3 = C.story.clues.find(c => c.id === 'c3');
    msg(`3 of 3 · Pack <b>${esc(wd(ask).edo)}</b> drumsticks in the satchel${ex ? '.' : ` (${n}).`}`, `${c3.text} Pack ${n} drumsticks in the satchel.`);
    f.innerHTML = box('', 150, 40, 250, `<p style="margin:0;text-align:center;color:#ffd23f;font-weight:800;font-size:4.5cqw">${esc(c3.text)}</p>`) +
      `<div class="mp-e mp-sat" id="mpsat" style="left:50%;top:${pc(348, H)}"></div>` + (ex ? '' : `<div class="mp-e mp-want" id="mpwant" style="left:50%;top:${pc(398, H)}">${'<i></i>'.repeat(n)}</div>`);
    const sat = $('#mpsat'), spots = [[60, 130], [150, 150], [240, 130], [70, 225], [160, 240], [235, 220]];
    spots.forEach((s0, i) => {
      const sx = s0[0] + (Math.random() * 16 - 8), sy = s0[1] + (Math.random() * 16 - 8), p = mkDrag('', sx, sy, 16, 0, '');
      p.innerHTML = '<span class="mp-stk" style="width:100%;height:13cqw;transform:rotate(' + (Math.random() * 60 - 30).toFixed(0) + 'deg)"></span>';
      f.appendChild(p);
      drag(p, (x, y, home) => {
        if (Math.hypot(x - 150, y - 348) > 55) { moveTo(p, home[0], home[1]); return; }
        if (count >= n) { over++; moveTo(p, home[0], home[1]); msg(ex ? `Too many! <b>${esc(wd(ask).edo)}</b> means <b>${esc(wd(ask).en.toLowerCase())}</b>.` : `Just ${n}! Count again.`, ex ? false : `Just ${n}! Count again.`); return; }
        count++; p.remove(); sat.insertAdjacentHTML('beforeend', '<i class="in"></i>'); sat.classList.remove('bounce'); void sat.offsetWidth; sat.classList.add('bounce');
        const nid = order[count - 1]; sayWord(nid, count - 1); pop(f, 150, 318, wd(nid).edo === nid ? String(count) : wd(nid).edo);
        if (count === n) { msg('Perfect! The satchel is ready.', true); later(() => { if (S.step === 'fix') next(); }, 1500); }
      });
    });
  }

  // ======================================================================
  // 3. PLAY THE ROYAL DRUM
  // ======================================================================
  const LX = [60, 150, 240], DY = 352, LC = ['#ff4fa3', '#22d3ee', '#2ee66b'];
  function finStart() {
    S.mc = ['c1', 'c2', 'c3']; const f = $('#mpf'); if (!f) return;
    const ex = !junior(), HW = ex ? 30 : 64, SPD = ex ? 128 : 78;
    f.innerHTML = '<div class="mp-meter" id="mpmt"><i></i></div>' + LX.map(x => `<div class="mp-lane" style="left:${pc(x, W)}"></div>`).join('') +
      box('mp-char', 52, 92, 78, ART.igbin()).replace('class="mp-e mp-char"', 'class="mp-e mp-char" id="mpig"') +
      box('mp-char', 248, 92, 78, '<img src="/img/characters/trickster.webp" alt="">').replace('class="mp-e mp-char"', 'class="mp-e mp-char" id="mpte"') +
      box('mp-bub', 215, 38, 0, '', 'width:auto').replace('class="mp-e mp-bub"', 'class="mp-e mp-bub" id="mpbub"') +
      LX.map((x, i) => `<button class="mp-drum" data-l="${i}" aria-label="Drum ${i + 1}" style="left:${pc(x, W)};top:${pc(DY, H)};border-color:${LC[i]};box-shadow:0 0 16px ${LC[i]}88">${ART.drum(LC[i])}</button>`).join('');
    bar(); msg(ex ? 'Hit the drum when the glowing ball reaches it. Count with the Trickster!' : 'Tap the drums when the glowing balls reach them. Any tap makes music!',
      ex ? '' : 'Tap the drums when the glowing balls reach them. Any tap makes music!');
    const F = { meter: 0, orbs: [], q: [], cd: 1.4, hits: 0 }, bub = $('#mpbub'), mt = $('#mpmt i');
    const setM = v => { F.meter = Math.max(0, Math.min(100, v)); mt.style.width = F.meter + '%'; };
    const dance = () => ['#mpig', '#mpte'].forEach(s => { const el = $(s); el.classList.remove('dance'); void el.offsetWidth; el.classList.add('dance'); });
    const g = G = { raf: 0, last: performance.now(), paused: false, over: false, won: false, tick: null };
    const newGroup = () => {
      const k = ex ? (Math.random() < .5 ? 2 : 3) : 1; let l = Math.random() * 3 | 0;
      for (let i = 0; i < k; i++) { l = (l + 1 + (Math.random() * 2 | 0)) % 3; F.q.push({ lane: l, wait: i ? (ex ? .8 : 1) : 0, call: i === 0 && ex ? k : 0 }); }
    };
    const spawn = o => {
      const el = document.createElement('div'); el.className = 'mp-e mp-orb'; el.style.color = LC[o.lane]; el.style.left = pc(LX[o.lane], W); el.style.top = '-5%'; f.appendChild(el); F.orbs.push({ lane: o.lane, y: -20, el });
      if (o.call) { const id = o.call === 2 ? 'eva' : 'eha'; bub.textContent = wd(id).edo + '!'; sayWord(id, o.call - 1); later(() => { if (bub) bub.textContent = ''; }, 1600); }
    };
    const tap = i => {
      if (g.won || S.paused || G !== g) return; const d = f.querySelectorAll('.mp-drum')[i]; d.classList.add('lit'); later(() => d.classList.remove('lit'), 130);
      const cand = F.orbs.filter(o => o.lane === i && Math.abs(o.y - DY) < HW).sort((a, b) => Math.abs(a.y - DY) - Math.abs(b.y - DY))[0];
      beep(i);
      if (cand) {
        const perfect = Math.abs(cand.y - DY) < 14; F.orbs = F.orbs.filter(o => o !== cand); cand.el.classList.add('fade'); setTimeout(() => cand.el.remove(), 360);
        pop(f, LX[i], DY - 40, perfect ? 'Perfect!' : 'Good!'); dance(); setM(F.meter + (ex ? 8 : 10) + (perfect ? 2 : 0));
        if (F.meter >= 100) { g.won = true; msg('Festival time! The Trickster cheers: “You found me!”', 'Festival time! The Trickster cheers.'); later(() => { if (G === g) next(); }, 1800); }
      } else if (ex) setM(F.meter - 2); else { setM(F.meter + 1); dance(); } // Junior: free play, every tap makes music
    };
    listen(f, 'pointerdown', e => { const b = e.target.closest('.mp-drum'); if (b) { e.preventDefault(); tap(+b.dataset.l); } });
    const km = { arrowleft: 0, a: 0, arrowdown: 1, s: 1, arrowright: 2, d: 2, 1: 0, 2: 1, 3: 2 };
    listen(document, 'keydown', e => { if ($('#ov') || e.repeat) return; const l = km[e.key.toLowerCase()]; if (l !== undefined) { e.preventDefault(); tap(l); } });
    g.tick = t => {
      if (G !== g) return; const dt = Math.min(.05, (t - g.last) / 1000); g.last = t;
      if (!g.won) {
        F.cd -= dt; if (F.cd <= 0) { if (!F.q.length) { newGroup(); F.cd = ex ? .1 : .1; } const o = F.q.shift(); if (o) { spawn(o); F.cd = F.q.length ? F.q[0].wait : (ex ? 1.5 : 1.7); } }
        F.orbs.forEach(o => { o.y += SPD * dt; o.el.style.top = pc(o.y, H); });
        F.orbs.filter(o => o.y > DY + HW + 6).forEach(o => { o.el.remove(); if (ex) setM(F.meter - 3); });
        F.orbs = F.orbs.filter(o => o.y <= DY + HW + 6);
      }
      if (!g.paused) g.raf = requestAnimationFrame(g.tick);
    };
    g.raf = requestAnimationFrame(g.tick);
  }

  // ======================================================================
  // wiring into the app
  // ======================================================================
  view.trail = () => shell('trail', ['koyo', 'iye', 'erha', 'eva', 'eha', 'n4', 'n5']);
  view.fix = () => shell('fix', ['n1', 'eva', 'eha', 'n4', 'n5']);
  view.finale = () => shell('fin', ['eva', 'eha']);
  const w = id => wd(id).edo;
  Object.defineProperties(OBJ, {
    trail: { get: () => junior() ? 'Walk Igbin to the music room. Follow the glowing footprints, say hello to Iye and Érhá, then take the glowing path.' : `Sneak Igbin to the music room. Collect the footprints, greet ${w('iye')} and ${w('erha')} with ${w('koyo')}, then take the path with the right number of drumsticks. Freeze when a guard opens its eyes.`, enumerable: true },
    fix: { get: () => 'Rub the dust off the note, rebuild the drum stand, then pack the right number of drumsticks in the satchel.', enumerable: true },
    finale: { get: () => junior() ? 'Tap the drums when the glowing balls reach them to fill the Festival Meter.' : 'Hit each ball on its drum. The Trickster calls the count in Edo. Fill the Festival Meter.', enumerable: true }
  });
  Object.defineProperties(HINT, {
    trail: { get: () => junior() ? 'Touch where you want Igbin to go. Glowing footprints and the glowing path show the way.' : `Hold and drag to walk, let go to freeze. number words are ${NUMW.map(i => w(i)).join(', ')} (one to five). Count the sticks on each sign.`, enumerable: true },
    fix: { get: () => `Drag with your finger. The number words are ${NUMW.map(i => w(i)).join(', ')} (one to five). Extra sticks jump back out of the satchel.`, enumerable: true },
    finale: { get: () => junior() ? 'You cannot lose. Tap any drum to make music, or tap when a ball is on the drum for a big boost.' : 'Tap the drum in the same colour as the ball when it is on the drum. Missing makes the meter drop a little.', enumerable: true }
  });
  Object.assign(STEPN, { trail: 'Sneaking to the music room', fix: 'In the workshop', finale: 'Playing the royal drum' });
  Object.assign(SCENES, { trail: 1, fix: 5, finale: 7 });
  FLOW.junior = ['welcome', 'trail', 'fix', 'finale', 'discover', 'keeper', 'reward'];
  FLOW.explorer = ['welcome', 'trail', 'fix', 'finale', 'discover', 'keeper', 'reward'];
  acts.mpgreet = greetGate;
  const cont0 = acts.cont; // saved games from the old quiz flow restart at the new first step
  acts.cont = function () { const sv = jget('save', null); if (sv && ['explore', 'listen', 'play', 'solve', 'drum'].includes(sv.step)) { sv.step = 'trail'; jset('save', sv); } cont0(); };

  window.MP = {
    on(step) {
      if (step === 'welcome') S.mc = [];
      if (step === 'trail') trailStart(); else if (step === 'fix') fixStart(); else if (step === 'finale') finStart();
    },
    stop() { cleanups.forEach(c => c()); cleanups = []; TS = null; },
    steps: ['trail', 'fix', 'finale'], wd,
    live: step => step === 'trail' || step === 'finale'
  };
})();
