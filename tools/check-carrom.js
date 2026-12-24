#!/usr/bin/env node
/* Bizzing India — CARROM's handling (games spec §4.7, CR1–CR6; docs/32), on the stage (docs/34).
   Every check opens the real game from its start page, as a child does.

     registry heritage play: teaches:false, an English sub, no levels; the start page asks which match and
              how Gattu plays (and not that, for two players)
     CR1      it lives inside the stage: no layer of its own, no dialog, the first shot waiting. On
              390 × 844 the board is ≥ 360 px (≥ 94% of the width), the striker's hit area ≥ 44 px; on
              a phone on its side the board takes the height; both trays are on the screen
     CR2      200 striker drags with up to ±20 px of downward drift (touch) and 40 with a mouse
              fire 0 shots — a slide can never shoot, even one that ends far behind the line
     CR3      every shot can be let go: slide back onto the striker, a cancelled touch, Esc on a held
              Space (which stays in the game), a mouse hold released off the board — and a real pull shoots
     CR4      a scripted match: no fit() or layout after the start, no engine frame over 50 ms,
              and the RAF gaps reported (the machine's own load is printed beside them)
     CR5      the aim line has a hole round an aiming finger, and the power — drawn on the line — is
              ahead of the striker, never under the finger that pulls
     CR6      the mouse points to aim, the wheel turns 0.5°, ↑/↓ 1° (Shift 0.25°), ←/→ place,
              hold-and-release on the board shoots; a tapped aim survives a roughly straight pull and a slide
     CR6k     the keyboard alone finishes a match; Gattu thinks under 0.8 s; done() has facts, no answers
     first    the first shot ever is shown once, on the striker, and never again
     guide    where the first coin goes: shown for three matches and while Gattu is gentle; a ringed
              pocket is a promise the physics keeps
     trays    a pocketed coin is counted at its own side; a foul takes one back; the queen is kept only
              by a cover on the very next shot, and each is said in one line
     level    Naya, Saathi and Ustaad are 0, 2 and 4; "at your pace" moves one notch on two running, and
              a chosen strength never moves it
     two      two players on one device: whose shot it is, by name, colour and which way up; the end
              names the winner and leaves Gattu's pace alone
     same     the same shot always ends the same way, and nothing moves while the page is hidden

   Each check was watched to fail by breaking the thing it holds.
   Run:  CHROME=/opt/pw-browsers/chromium NODE_PATH=… node tools/check-carrom.js [--only CR2]
*/
const os = require('os');
const { serve } = require('./lib/game-mount');
const { skipOnboarding } = require('./lib/onboard');

const DESK = { width: 1280, height: 800 }, PHONE = { width: 390, height: 844 }, LAND = { width: 844, height: 390 };
const CHECKS = [];
const check = (id, what, fn, o) => CHECKS.push(Object.assign({ id, what, fn }, o || {}));
const Z = (p, fn, arg) => p.evaluate(fn, arg);
const S = p => Z(p, () => { const s = document.getElementById('gamehost').__carState; if (!s) return { phase: 'gone' }; return { phase: s.phase, turn: s.turn, sx: s.sx, aimA: s.aimA, charge: s.charge, fired: s.fired, shots: s.shots, cancels: s.cancels, lvl: s.lvl, goal: s.goal, guide: s.guide, rollT: s.rollT, dbg: { hole: s.dbg.hole, ghost: s.dbg.ghost, coin: s.dbg.coin, pow: s.dbg.pow, fits: s.dbg.fits, thinkMs: s.dbg.thinkMs, demo: s.dbg.demo } }; });
/* the real way in: the start page with this child's choices on it, then Play. done() is kept for the checks */
async function start(p, set, o) {
  o = o || {};
  await Z(p, async a => {
    await window.IND_LOAD(['games']);
    if (!a.fresh) window.IND_STORE.kidSet('carrom.coached', 'true');
    if (a.matches != null) window.IND_STORE.kidSet('carrom.matches', String(a.matches));
    if (a.mem) window.IND_STORE.kidSet('carrom.gattu', JSON.stringify(a.mem));
    const SS = window.BI.S; SS.gset = SS.gset || {}; SS.gset.carrom = a.set;
    const g = window.IND_GAMES.find(x => x.id === 'carrom');
    if (!g.__kept) { const e = g.engine; g.__kept = true; g.engine = (h, op, d) => { window.__opts = op; return e(h, op, r => { window.__done = r; window.__doneCalls = (window.__doneCalls || 0) + 1; d(r); }); }; }
    window.BI.go('home');
  }, { set: Object.assign({ match: 'short' }, set || {}), fresh: o.fresh, matches: o.matches, mem: o.mem });
  await p.waitForTimeout(200);
  await Z(p, () => window.BI.go('game', 'carrom'));
  await p.waitForSelector('[data-gmh="start"]'); await p.waitForTimeout(150);
  await p.click('[data-gmh="start"]');
  await p.waitForSelector('.car-canvas'); await p.waitForTimeout(300);
}
const geo = p => Z(p, () => {
  const c = document.querySelector('.car-canvas').getBoundingClientRect(), s = document.getElementById('gamehost').__carState, a = s.at(s.sx, s.turn === 'you' ? 82 : 18), b = s.at(s.sx + 1, 0);
  return { c: { l: c.left, t: c.top, w: c.width, h: c.height }, k: b.x - s.at(s.sx, 0).x, striker: a };
});
const at = (p, x, y) => Z(p, a => document.getElementById('gamehost').__carState.at(a[0], a[1]), [x, y]);
/* a touch pointer, dispatched the way a finger's would be (Playwright's mouse is a mouse) */
const touch = (p, type, x, y) => Z(p, a => document.querySelector('.car-canvas').dispatchEvent(new PointerEvent(a.type, { bubbles: true, cancelable: true, pointerId: 9, pointerType: 'touch', clientX: a.x, clientY: a.y, isPrimary: true, buttons: a.type === 'pointerup' ? 0 : 1 })), { type, x, y });
/* set the table: only these pieces are on the board; the trays are told */
const table = (p, list) => Z(p, L => {
  const s = document.getElementById('gamehost').__carState;
  s.bodies.forEach(b => { b.dead = true; b.x = b.px = b.y = b.py = -999; });
  L.forEach(([k, x, y]) => { const b = s.bodies.find(b => b.dead && (k === 'queen' ? b.kind === 'queen' : b.kind === 'coin' && b.owner === k)); b.dead = false; b.x = b.px = x; b.y = b.py = y; });
}, list);
const row = (o, n, x, y) => Array.from({ length: n }, (_, i) => [o, x + i * 6.4, y]);
/* a clean pot into the top-right pocket: the coin at 80, 20.5 and the striker's ghost behind it */
const POT = [75.27, 25.38];
async function shoot(p, sx, aim, power) {
  const a = await at(p, 50, 82), b = await at(p, sx, 82), t = await at(p, aim[0], aim[1]);
  await touch(p, 'pointerdown', a.x, a.y); await touch(p, 'pointermove', a.x + (b.x > a.x ? 12 : -12), a.y); await touch(p, 'pointermove', b.x, b.y); await touch(p, 'pointerup', b.x, b.y);
  await touch(p, 'pointerdown', t.x, t.y); await touch(p, 'pointerup', t.x, t.y);
  const L = Math.hypot(t.x - b.x, t.y - b.y), dx = (t.x - b.x) / L, dy = (t.y - b.y) / L;
  await touch(p, 'pointerdown', b.x, b.y); await touch(p, 'pointermove', b.x - dx * 26, b.y - dy * 26); await touch(p, 'pointermove', b.x - dx * power, b.y - dy * power);
  await p.waitForTimeout(80); const s = await S(p);
  await touch(p, 'pointerup', b.x - dx * power, b.y - dy * power);
  return s;
}
const until = async (p, f, ms) => { const t0 = Date.now(); for (;;) { const s = await S(p); if (f(s)) return s; if (Date.now() - t0 > (ms || 15000)) throw new Error('waited too long for ' + String(f).slice(0, 70) + ', at ' + JSON.stringify({ phase: s.phase, turn: s.turn, shots: s.shots })); await p.waitForTimeout(60); } };
const trays = p => Z(p, () => { const o = {}; ['you', 'gattu'].forEach(k => { const e = document.querySelector('.car-p[data-side="' + k + '"]'), sl = [...e.querySelectorAll('.car-slot')]; o[k] = { n: sl.filter(x => x.querySelector('.car-c') && !x.classList.contains('q')).length, slots: sl.length - 1, queen: !!e.querySelector('.car-slot.q .car-c'), wait: !!e.querySelector('.car-slot.q.wait'), say: e.querySelector('.car-say').textContent, on: e.classList.contains('on') }; }); const q = document.querySelector('.car-pop'); o.pop = q ? q.textContent : ''; return o; });

check('registry', 'heritage play: teaches:false, an English sub, no levels; two questions on the start page, one for two players', async ({ p }) => {
  await start(p, { match: 'full' });
  const g = await Z(p, () => { const g = window.IND_GAMES.filter(x => x.id === 'carrom'), n = () => g[0].setup().map(q => q.id + ':' + q.options.map(o => o.id).join('/')); const a = n(); window.BI.S.gset.carrom.match = '2p'; return { n: g.length, teaches: g[0].teaches, sub: g[0].sub, levels: g[0].levels, how: g[0].how, one: a, two: n() }; });
  if (g.n !== 1 || g.teaches !== false || !g.sub || g.levels || !g.how) throw new Error(JSON.stringify(g));
  if (g.one.join() !== 'match:short/full/2p,gattu:pace/naya/saathi/ustaad') throw new Error('the start page asks ' + g.one.join(' · '));
  if (g.two[1] !== 'gattu:') throw new Error('two players are asked how Gattu plays: ' + g.two[1]);
});

check('CR1', 'it lives in the stage: no layer, no dialog, the first shot waiting; the board ≥ 360 px of 390, a hit area ≥ 44 px, both trays on the screen', async ({ p, ctx }) => {
  await start(p);
  const g = await geo(p), look = q => Z(q, () => { const r = e => { const x = e.getBoundingClientRect(); return [x.left, x.top, x.right, x.bottom]; }, over = [...document.querySelectorAll('.car-play, .car-play *')].filter(e => getComputedStyle(e).position === 'fixed').length; return { over, lock: document.documentElement.classList.contains('gm-fullscreen'), old: !!document.querySelector('.car-full,.car-over,.car-panel,.car-pad'), dialog: !!document.querySelector('#gframe [role="dialog"]'), stage: !!document.querySelector('.car-play').closest('#gframe'), t: [...document.querySelectorAll('.car-p')].map(r) }; });
  let m = await look(p);
  if (m.over || m.lock || m.old || !m.stage) throw new Error('a layer of its own over the stage: ' + JSON.stringify(m));
  if (m.dialog || (await S(p)).phase !== 'aim') throw new Error('something stands between Play and the first shot');
  if (g.c.w < 360 || g.c.w < 390 * 0.94) throw new Error('the board is ' + g.c.w + ' px wide');
  for (const t of m.t) if (t[0] < 0 || t[1] < 60 || t[2] > 390 || t[3] > 844) throw new Error('a tray is off the screen: ' + t.map(Math.round));
  /* the hit area: a finger 22 px off the striker's centre still grabs it (≥ 44 px across) */
  const s0 = (await S(p)).sx;
  await touch(p, 'pointerdown', g.striker.x + 22, g.striker.y);
  await touch(p, 'pointermove', g.striker.x + 52, g.striker.y);
  await touch(p, 'pointerup', g.striker.x + 52, g.striker.y);
  const s1 = await S(p);
  if (!(s1.sx > s0 + 5)) throw new Error('a touch 22 px from the striker’s centre did not grab it (' + s0.toFixed(1) + ' → ' + s1.sx.toFixed(1) + ')');
  if (s1.fired) throw new Error('grabbing the striker fired');
  if (Math.abs((s1.sx - s0) * g.k - 30) > 1.5) throw new Error('the striker jumped to the finger instead of moving with it');
  await p.screenshot({ path: OUT + 'carrom-phone.png' });
  /* a phone on its side: the board at full height, the trays beside it */
  const q = await ctx.newPage();
  await q.setViewportSize(LAND);
  await q.goto(p.url().split('#')[0], { waitUntil: 'networkidle' }); await skipOnboarding(q); await q.waitForTimeout(200);
  await start(q);
  const lg = await geo(q), room = 390 - (await Z(q, () => document.querySelector('.gx-top').getBoundingClientRect().bottom));
  if (lg.c.h < room * 0.88) throw new Error('on its side the board is ' + lg.c.h + ' px of ' + room);
  m = await look(q);
  for (const t of m.t) if (t[0] < lg.c.l + lg.c.w || t[3] > 390 || t[2] > 844) throw new Error('on its side a tray is not beside the board: ' + t.map(Math.round));
  await q.screenshot({ path: OUT + 'carrom-land.png' });
  await q.close();
}, { vp: PHONE, touch: true });

check('CR2', 'a slide never fires: 200 touch drags with ±20 px downward drift and 40 mouse drags → 0 shots', async ({ p }) => {
  await start(p);
  let seed = 17; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let moved = 0;
  for (let k = 0; k < 200; k++) {
    const g = await geo(p);
    const x0 = g.striker.x + (rnd() - 0.5) * 16, y0 = g.striker.y + (rnd() - 0.5) * 16;
    const dx = (rnd() - 0.5) * 140, drift = (rnd() * 2 - 1) * 20;
    const before = (await S(p)).sx;
    await touch(p, 'pointerdown', x0, y0);
    for (let s = 1; s <= 5; s++) await touch(p, 'pointermove', x0 + dx * s / 5, y0 + Math.abs(drift) * s / 5 * (drift < 0 ? -0.2 : 1));
    await touch(p, 'pointerup', x0 + dx, y0 + drift);
    if (Math.abs((await S(p)).sx - before) > 0.5) moved++;
  }
  /* a gesture that began as a slide stays one, however far back the thumb swings */
  for (let k = 0; k < 10; k++) {
    const g = await geo(p), d = k % 2 ? 1 : -1;
    await touch(p, 'pointerdown', g.striker.x, g.striker.y); await touch(p, 'pointermove', g.striker.x + d * 20, g.striker.y + 4); await touch(p, 'pointermove', g.striker.x + d * 40, g.striker.y + 60 + k * 8); await touch(p, 'pointerup', g.striker.x + d * 40, g.striker.y + 60 + k * 8);
  }
  for (let k = 0; k < 40; k++) {
    const g = await geo(p);
    await p.mouse.move(g.striker.x, g.striker.y); await p.mouse.down();
    await p.mouse.move(g.striker.x + (rnd() - 0.5) * 120, g.striker.y + rnd() * 20, { steps: 4 });
    await p.mouse.up();
  }
  const s = await S(p);
  if (s.fired || s.phase !== 'aim') throw new Error(s.fired + ' shots fired by dragging the striker');
  if (moved < 150) throw new Error('only ' + moved + ' of 200 drags moved the striker — the drag is not reaching it');
}, { vp: PHONE, touch: true });

check('CR3', 'every shot can be let go — back onto the striker, a cancelled touch, Esc on Space (still in the game) — and a real pull shoots', async ({ p }) => {
  await start(p);
  const g = await geo(p), x = g.striker.x, y = g.striker.y, none = async why => { const s = await S(p); if (s.fired || s.charge) throw new Error(why + ' still shot (' + s.fired + ', power ' + s.charge + ')'); };
  await touch(p, 'pointerdown', x, y); await touch(p, 'pointermove', x, y + 40); await touch(p, 'pointermove', x + 6, y + 110);
  if (!((await S(p)).charge > 0.3)) throw new Error('pulling back sets no power');
  await touch(p, 'pointermove', x, y + 6); await touch(p, 'pointerup', x, y + 6);
  await none('sliding back onto the striker');
  await touch(p, 'pointerdown', x, y); await touch(p, 'pointermove', x, y + 40); await touch(p, 'pointermove', x, y + 120); await touch(p, 'pointercancel', x, y + 120);
  await none('a cancelled touch');
  await touch(p, 'pointerdown', x, y); await touch(p, 'pointermove', x, y + 40); await touch(p, 'pointermove', x, y + 120); await p.keyboard.press('Escape'); await touch(p, 'pointerup', x, y + 120);
  await none('Esc on a pull');
  await p.keyboard.down(' '); await p.waitForTimeout(350);
  if (!((await S(p)).charge > 0)) throw new Error('holding Space sets no power');
  await p.keyboard.press('Escape'); await p.keyboard.up(' ');
  await none('Esc on a held Space');
  if (!(await Z(p, () => !!document.querySelector('.car-canvas') && location.hash.indexOf('#/game/carrom') === 0))) throw new Error('Esc on a held shot left the game');
  /* and a real pull, let go, shoots — so the check can see a shot when there is one */
  await touch(p, 'pointerdown', x, y); await touch(p, 'pointermove', x, y + 40); await touch(p, 'pointermove', x, y + 100); await touch(p, 'pointerup', x, y + 100);
  if ((await S(p)).fired !== 1) throw new Error('a pull let go did not shoot');
}, { vp: PHONE, touch: true });

check('CR3m', 'desktop: a mouse hold on the board released off it is cancelled', async ({ p }) => {
  await start(p);
  const g = await geo(p);
  await p.mouse.move(g.c.l + g.c.w * 0.4, g.c.t + g.c.h * 0.4); await p.mouse.down(); await p.waitForTimeout(300);
  if (!((await S(p)).charge > 0.05)) throw new Error('holding the mouse sets no power');
  await p.mouse.move(g.c.l + g.c.w + 120, g.c.t + 20, { steps: 3 }); await p.mouse.up();
  const s = await S(p);
  if (s.fired || s.charge) throw new Error('a mouse hold released off the board still shot');
}, { vp: DESK });

check('CR4', 'a scripted match: no fit() after the start, no engine frame over 50 ms (RAF gaps reported)', async ({ p }) => {
  await start(p);
  const fits0 = (await S(p)).dbg.fits;
  await Z(p, () => { window.__gaps = []; const st = window.__st = document.getElementById('gamehost').__carState; let l = 0; (function f(ts) { if (l) window.__gaps.push(ts - l); l = ts; if (!window.__stopGaps) requestAnimationFrame(f); })(performance.now()); st.dbg.work.length = 0; });
  const t0 = Date.now();
  let turns = 0;
  while (Date.now() - t0 < 25000) {
    const s = await S(p);
    if (s.phase === 'over' || s.phase === 'gone') break;
    if (s.phase === 'aim' && s.turn === 'you') {
      for (let k = 0; k < (turns % 5); k++) await p.keyboard.press(turns % 2 ? 'ArrowUp' : 'ArrowDown');
      await p.keyboard.down(' '); await p.waitForTimeout(250 + (turns % 4) * 150); await p.keyboard.up(' ');
      turns++;
    }
    await p.waitForTimeout(150);
  }
  const r = await Z(p, () => { window.__stopGaps = 1; const d = window.__st.dbg; return { gaps: window.__gaps.slice(5), work: d.work.slice(), slow: d.slow.slice(-6), fits: d.fits }; });
  const q = (a, f) => { const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(b.length * f))] || 0; };
  const load = os.loadavg()[0].toFixed(1);
  console.log(`         ${turns} shots · ${r.work.length} engine frames: work p50 ${q(r.work, .5).toFixed(2)} max ${q(r.work, 1).toFixed(1)} ms · RAF gaps p50 ${q(r.gaps, .5).toFixed(1)} p95 ${q(r.gaps, .95).toFixed(1)} max ${q(r.gaps, 1).toFixed(1)} ms (load ${load} on ${os.cpus().length} cpus)`);
  if (r.slow.length) console.log('         slowest engine frames: ' + r.slow.map(x => x[0] + 'ms ' + x[1]).join(' · '));
  if (turns < 2) throw new Error('the scripted match never got to shoot');
  if (r.fits !== fits0) throw new Error('fit() ran ' + (r.fits - fits0) + ' times during play');
  if (q(r.work, 1) > 50) throw new Error('an engine frame took ' + q(r.work, 1).toFixed(1) + ' ms');
  /* the RAF gap itself is the machine's as much as the game's: held strictly when asked */
  if (process.env.STRICT_FRAMES && q(r.gaps, 1) > 50) throw new Error('a frame gap of ' + q(r.gaps, 1).toFixed(1) + ' ms');
}, { vp: DESK });

check('CR5', 'the aim line has a hole round an aiming finger; the power is on the line, ahead, never under the pulling finger', async ({ p }) => {
  await start(p);
  const g = await geo(p), U = (x, y) => ({ x: (x - g.c.l) / g.k - 6, y: (y - g.c.t) / g.k - 6 });
  const ax = g.c.l + g.c.w * 0.3, ay = g.c.t + g.c.h * 0.35;
  await touch(p, 'pointerdown', ax, ay);
  await touch(p, 'pointermove', ax + 10, ay + 4);
  await p.waitForTimeout(80);
  let s = await S(p);
  const f = U(ax + 10, ay + 4);
  if (!s.dbg.hole) throw new Error('no hole is cut round the aiming finger');
  if (Math.hypot(s.dbg.hole.x - f.x, s.dbg.hole.y - f.y) > 0.5 || s.dbg.hole.r * g.k < 22) throw new Error('the hole is not round the finger, or under 22 px: ' + JSON.stringify(s.dbg.hole));
  if (Math.abs(Math.atan2(f.y - 82, f.x - s.sx) - s.aimA) > 0.02) throw new Error('the aim does not point at the finger');
  await touch(p, 'pointerup', ax + 10, ay + 4);
  for (const [dx, dy] of [[0, 60], [40, 120], [-60, 150]]) {
    await touch(p, 'pointerdown', g.striker.x, g.striker.y); await touch(p, 'pointermove', g.striker.x, g.striker.y + 30); await touch(p, 'pointermove', g.striker.x + dx, g.striker.y + dy); await p.waitForTimeout(80);
    s = await S(p); const w = s.dbg.pow, q = U(g.striker.x + dx, g.striker.y + dy);
    if (!w || !(Math.hypot(w.x1 - w.x0, w.y1 - w.y0) > 0)) throw new Error('no power on the line while pulling');
    if (w.y0 > 82 - 3.9 || w.y1 > w.y0) throw new Error('the power is not ahead of the striker: ' + JSON.stringify(w));
    const near = Math.min(Math.hypot(w.x0 - q.x, w.y0 - q.y), Math.hypot(w.x1 - q.x, w.y1 - q.y)) * g.k;
    if (near < 44) throw new Error('the power is ' + near.toFixed(0) + ' px from the finger');
    await touch(p, 'pointermove', g.striker.x, g.striker.y + 4); await touch(p, 'pointerup', g.striker.x, g.striker.y + 4);
  }
}, { vp: PHONE, touch: true });

check('CR6', 'the mouse points to aim, wheel 0.5°, ↑/↓ 1° (Shift 0.25°), ←/→ place, hold-and-release shoots; a tapped aim survives a straight pull and a slide', async ({ p }) => {
  await start(p);
  const g = await geo(p), d = x => Math.round(x * 180 / Math.PI * 100) / 100;
  const tx = g.c.l + g.c.w * 0.7, ty = g.c.t + g.c.h * 0.3, ux = (tx - g.c.l) / g.k - 6, uy = (ty - g.c.t) / g.k - 6;
  await p.mouse.move(tx, ty, { steps: 3 });
  let s = await S(p);
  const want = Math.atan2(uy - 82, ux - s.sx);
  if (Math.abs(want - s.aimA) > 0.01) throw new Error('pointing does not aim: ' + s.aimA.toFixed(3) + ' vs ' + want.toFixed(3));
  const a0 = s.aimA;
  await p.mouse.wheel(0, 100); await p.waitForTimeout(50);
  const a1 = (await S(p)).aimA;
  if (Math.abs(d(a1 - a0) - 0.5) > 0.01) throw new Error('the wheel turned ' + d(a1 - a0) + '°');
  await p.mouse.move(g.c.l + g.c.w + 100, g.c.t + 10);
  await p.keyboard.press('ArrowUp'); const a3 = (await S(p)).aimA;
  if (Math.abs(d(a3 - a1) + 1) > 0.01) throw new Error('↑ turned ' + d(a3 - a1) + '°');
  await p.keyboard.press('Shift+ArrowDown'); const a4 = (await S(p)).aimA;
  if (Math.abs(d(a4 - a3) - 0.25) > 0.01) throw new Error('Shift+↓ turned ' + d(a4 - a3) + '°');
  const x0 = (await S(p)).sx; await p.keyboard.press('ArrowLeft');
  if (Math.abs((await S(p)).sx - (x0 - 1)) > 0.01) throw new Error('← did not place the striker one unit left');
  /* one thumb: tap a spot, slide, pull roughly straight back — the line stays on the spot */
  await touch(p, 'pointerdown', tx, ty); await touch(p, 'pointerup', tx, ty);
  let c = (await geo(p)).striker; await touch(p, 'pointerdown', c.x, c.y); await touch(p, 'pointermove', c.x + 20, c.y); await touch(p, 'pointermove', c.x + 60, c.y); await touch(p, 'pointerup', c.x + 60, c.y);
  s = await S(p); const on = () => Math.atan2(uy - 82, ux - s.sx);
  if (Math.abs(s.aimA - on()) > 0.01) throw new Error('sliding the striker lost the spot that was tapped');
  c = (await geo(p)).striker; const kept = s.aimA, L = 120, wide = 4 * Math.PI / 180;
  await touch(p, 'pointerdown', c.x, c.y); await touch(p, 'pointermove', c.x, c.y + 28); await touch(p, 'pointermove', c.x - Math.cos(kept + wide) * L, c.y - Math.sin(kept + wide) * L);
  if (Math.abs((await S(p)).aimA - kept) > 0.001) throw new Error('a pull 4° off straight threw the tapped aim away');
  await touch(p, 'pointermove', c.x - Math.cos(kept - 0.5) * L, c.y - Math.sin(kept - 0.5) * L);
  if (Math.abs((await S(p)).aimA - kept) < 0.2) throw new Error('a pull well off to the side does not turn the aim');
  await touch(p, 'pointermove', c.x, c.y + 3); await touch(p, 'pointerup', c.x, c.y + 3);
  if ((await S(p)).fired) throw new Error('letting go on the striker shot');
  await p.mouse.move(tx, ty); await p.mouse.down(); await p.waitForTimeout(400); await p.mouse.up();
  s = await S(p);
  if (s.fired !== 1) throw new Error('hold and release on the board did not shoot');
  const played = await Z(p, () => window.IND_SFX ? window.IND_SFX.played.slice() : []);
  if (!played.length) throw new Error('the shot made no sound through IND_SFX');
  if (played.some(k => k === 'right' || k === 'wrong')) throw new Error('carrom played an answer sound');
}, { vp: DESK });

check('CR6k', 'the keyboard alone finishes a match (and Gattu thinks under 0.8 s); done() has facts and no answers', async ({ p }) => {
  await start(p);
  const t0 = Date.now();
  let think = [];
  while (Date.now() - t0 < 240000) {
    const s = await Z(p, () => { const s = document.getElementById('gamehost').__carState; if (!s) return { phase: 'gone' }; return { phase: s.phase, turn: s.turn, think: s.dbg.thinkMs, sx: s.sx, aimA: s.aimA,
      coins: s.bodies.filter(b => b.kind === 'coin' && b.owner === 'you' && !b.dead).map(b => [b.x, b.y]) }; });
    if (s.think != null) think.push(s.think);
    if (s.phase === 'over' || s.phase === 'gone') break;
    if (s.phase === 'aim' && s.turn === 'you' && s.coins.length) {
      /* aim straight at the nearest white with ↑/↓ (Shift for the last bit), then hold Space */
      const c = s.coins.sort((a, b) => (Math.abs(a[0] - 50) + (82 - a[1])) - (Math.abs(b[0] - 50) + (82 - b[1])))[0];
      const want = Math.atan2(c[1] - 82, c[0] - s.sx);
      let diff = (want - s.aimA) * 180 / Math.PI;
      const big = Math.trunc(diff), small = Math.round((diff - big) / 0.25);
      for (let k = 0; k < Math.abs(big) && k < 170; k++) await p.keyboard.press(big > 0 ? 'ArrowDown' : 'ArrowUp');
      for (let k = 0; k < Math.abs(small); k++) await p.keyboard.press(small > 0 ? 'Shift+ArrowDown' : 'Shift+ArrowUp');
      await p.keyboard.down(' '); await p.waitForTimeout(700); await p.keyboard.up(' ');
    }
    await p.waitForTimeout(200);
  }
  await p.waitForSelector('.gf-finish', { timeout: 8000 });
  think = think.filter(x => x != null);
  if (!think.length || Math.max(...think) > 820) throw new Error('Gattu thought ' + Math.max(...think) + ' ms of game time');
  const d = await Z(p, () => ({ d: window.__done, n: window.__doneCalls, over: !!document.querySelector('.car-play'), txt: document.querySelector('.gf-finish').textContent }));
  if (d.n !== 1 || d.over) throw new Error('done() ' + d.n + ' times, the board left behind: ' + d.over);
  if (d.d.asked !== 0 || d.d.firstTryRight !== 0 || 'kauris' in d.d || 'coins' in d.d) throw new Error('done() reports answers or pay: ' + JSON.stringify(d.d));
  if (!d.d.head || !(d.d.facts || []).length || d.txt.indexOf(d.d.head) < 0) throw new Error('the end says nothing of the match: ' + JSON.stringify(d.d));
}, { vp: DESK });

check('first', 'the first shot ever is shown once, by a hand on the striker, and never again', async ({ p }) => {
  await start(p, {}, { fresh: true });
  const hand = () => Z(p, () => !!document.querySelector('.car-hand')), seen = [];
  if (!(await hand())) throw new Error('nothing shows the first shot');
  for (let k = 0; k < 30; k++) { seen.push((await S(p)).dbg.demo || 0); await p.waitForTimeout(50); }
  if (!(Math.max(...seen) > 0.5)) throw new Error('the hand does not pull the power up the line');
  if ((await S(p)).fired) throw new Error('showing it fired a shot');
  const say = (await trays(p)).you.say; if (!/pull back/i.test(say)) throw new Error('the block says "' + say + '"');
  const g = await geo(p);
  await touch(p, 'pointerdown', g.striker.x, g.striker.y);
  if (await hand()) throw new Error('the hand stays under the child’s finger');
  await touch(p, 'pointermove', g.striker.x, g.striker.y + 40); await touch(p, 'pointermove', g.striker.x, g.striker.y + 90); await touch(p, 'pointerup', g.striker.x, g.striker.y + 90);
  if ((await Z(p, () => window.IND_STORE.kidGet('carrom.coached'))) !== 'true') throw new Error('it is not remembered');
  await start(p, {}, { fresh: true });
  if (await hand()) throw new Error('the hand came back in the next match');
}, { vp: PHONE, touch: true });

check('guide', 'where the first coin goes: three matches, or a gentle Gattu; and a ringed pocket is a promise the physics keeps', async ({ p }) => {
  for (const [set, matches, mem, want] of [[{}, 0, null, true], [{}, 2, null, true], [{}, 3, { lvl: 2, run: [] }, false], [{}, 9, { lvl: 1, run: [] }, true], [{ gattu: 'naya' }, 9, null, true], [{ gattu: 'ustaad' }, 9, null, false]]) {
    await start(p, Object.assign({ gattu: 'pace' }, set), { matches, mem });
    await p.waitForTimeout(80); const s = await S(p);
    if (s.guide !== want || !!s.dbg.coin !== want) throw new Error('match ' + (matches + 1) + ' with ' + JSON.stringify(set) + ' level ' + s.lvl + ': guide ' + s.guide + ', drawn ' + !!s.dbg.coin);
    if (!s.dbg.ghost || !s.dbg.ghost.hit) throw new Error('without the guide the line itself has gone');
  }
  await start(p, {}, { matches: 0 });
  await table(p, [['you', 80, 20.5], ...row('you', 5, 12, 50), ...row('gattu', 6, 10, 58), ['queen', 38, 66]]);
  const s = await shoot(p, 60, POT, 136);
  if (!s.dbg.coin || s.dbg.coin.pocket !== 1) throw new Error('a clear pot is not ringed: ' + JSON.stringify(s.dbg.coin));
  await until(p, x => x.phase !== 'rolling');
  await p.waitForTimeout(500);
  const t = await trays(p); if (t.you.n !== 1) throw new Error('the ringed pocket did not get its coin');
  /* and with a coin in the way there is no ring */
  await start(p, {}, { matches: 0 });
  await table(p, [['you', 80, 20.5], ['gattu', 87, 13.3], ...row('you', 5, 12, 50), ...row('gattu', 5, 10, 58)]);
  const a = await at(p, ...POT); await touch(p, 'pointerdown', a.x, a.y); await touch(p, 'pointerup', a.x, a.y); await p.waitForTimeout(80);
  const b = await S(p); if (b.dbg.coin && b.dbg.coin.pocket != null) throw new Error('a blocked pocket is ringed');
}, { vp: PHONE, touch: true });

check('trays', 'a coin is counted at its own side; a foul takes one back; the queen stays only if the very next shot covers her — each said in one line', async ({ p }) => {
  const rest = [...row('you', 5, 12, 50), ...row('gattu', 5, 10, 58)];
  /* one of mine: my tray, my turn again */
  await start(p); await table(p, [['you', 80, 20.5], ...rest, ['gattu', 10, 66], ['queen', 38, 66]]);
  let before = await trays(p); if (before.you.slots !== 3 || before.gattu.slots !== 3) throw new Error('a first-to-three match has ' + before.you.slots + ' places in a tray');
  await shoot(p, 60, POT, 136); await until(p, s => s.phase !== 'rolling'); await p.waitForTimeout(700);
  let t = await trays(p), s = await S(p);
  if (t.you.n !== 1 || t.gattu.n !== 0 || s.turn !== 'you' || !/shoot again/i.test(t.you.say) || !t.you.on) throw new Error('my own coin: ' + JSON.stringify(t));
  /* one of his: his tray, his turn, and it says why */
  await start(p); await table(p, [['gattu', 80, 20.5], ...rest, ['you', 10, 66], ['queen', 38, 66]]);
  await shoot(p, 60, POT, 136); await until(p, s => s.phase !== 'rolling'); await p.waitForTimeout(700);
  t = await trays(p); if (t.gattu.n !== 1 || t.you.n !== 0 || !/black went in.*counts for Gattu/i.test(t.you.say)) throw new Error('his coin: ' + JSON.stringify(t));
  await until(p, s => s.turn === 'gattu', 4000);
  /* the striker down: one white comes back out of the tray */
  await start(p); await table(p, [['you', 80, 20.5], ...rest, ['gattu', 10, 66]]);
  await shoot(p, 60, POT, 136); await until(p, s => s.phase === 'aim' && s.turn === 'you' && s.shots === 1); await p.waitForTimeout(500);
  const whites = () => Z(p, () => document.getElementById('gamehost').__carState.bodies.filter(b => b.owner === 'you' && b.kind === 'coin' && !b.dead).length), w0 = await whites();
  if ((await trays(p)).you.n !== 1) throw new Error('the pot before the foul was not counted');
  await shoot(p, 78, [94.8, 5.2], 100); await until(p, s => s.phase === 'show', 9000); await p.waitForTimeout(60);
  if (!/striker fell in/i.test((await trays(p)).you.say)) throw new Error('a foul is not said: ' + (await trays(p)).you.say);
  await p.waitForTimeout(1000); t = await trays(p);
  if (t.you.n !== 0 || (await whites()) !== w0 + 1) throw new Error('the foul gave nothing back: ' + t.you.n + ' in the tray, ' + (await whites()) + ' on the board');
  /* the striker follows a white straight in: that white comes back, and no tray is left holding it */
  await start(p); await table(p, [['you', 92.625, 10], ...rest, ['gattu', 10, 66]]);
  await shoot(p, 60, [94.8, 5.2], 136); await until(p, s => s.phase === 'show', 9000);
  const in2 = await Z(p, () => document.getElementById('gamehost').__carState.shotPocketed.map(x => x.kind).sort().join()); if (in2 !== 'coin,striker') throw new Error('the scene for a coin and the striker together sank ' + in2);
  await p.waitForTimeout(1200);
  const both = await Z(p, () => { const s = document.getElementById('gamehost').__carState; return ['you', 'gattu'].map(k => 6 - s.bodies.filter(b => b.owner === k && b.kind === 'coin' && !b.dead).length); }); t = await trays(p);
  if (both[0] !== t.you.n || Math.min(3, both[1]) !== t.gattu.n) throw new Error('the trays show ' + t.you.n + ' and ' + t.gattu.n + ', the board says ' + both.join(' and '));
  /* the queen: explained where she dropped, the same player shoots, and an uncovered queen goes back */
  for (const cover of [true, false]) {
    await start(p); await table(p, [['queen', 80, 20.5], ['you', 20, 20.5], ...[0, 1, 2, 3, 4].map(i => ['you', 46.5, 28 + i * 6.4]), ...[0, 1, 2, 3, 4, 5].map(i => ['gattu', 53.5, 25 + i * 6.4])]);
    await shoot(p, 60, POT, 136); await until(p, s => s.phase !== 'rolling'); await p.waitForTimeout(700);
    t = await trays(p); s = await S(p);
    if (!t.you.queen || !t.you.wait || s.turn !== 'you' || !/white/i.test(t.pop) || !/queen/i.test(t.you.say)) throw new Error('the queen is not explained, or the turn is lost: ' + JSON.stringify(t));
    if (cover) await shoot(p, 40, [100 - POT[0], POT[1]], 136); else await shoot(p, 50, [50, 60], 45);
    await until(p, x => x.shots === 2 && x.phase !== 'rolling'); await p.waitForTimeout(1300); t = await trays(p);
    const q = await Z(p, () => { const s = document.getElementById('gamehost').__carState; return { c: s.queenCovered, on: !s.bodies.find(b => b.kind === 'queen').dead }; });
    if (cover && (q.c !== 'you' || !t.you.queen || t.you.wait || q.on)) throw new Error('a covered queen is not kept: ' + JSON.stringify([q, t.you]));
    if (!cover && (q.c || t.you.queen || !q.on)) throw new Error('an uncovered queen did not go back: ' + JSON.stringify([q, t.you]));
  }
}, { vp: PHONE, touch: true });

check('level', 'Naya, Saathi and Ustaad are levels 0, 2 and 4; "at your pace" moves a notch on two running and a chosen strength never moves it', async ({ p }) => {
  for (const [g, l] of [['naya', 0], ['saathi', 2], ['ustaad', 4]]) { await start(p, { gattu: g }, { mem: { lvl: 3, run: [] } }); const s = await S(p); if (s.lvl !== l) throw new Error(g + ' plays at level ' + s.lvl); }
  const win = async set => {                       /* the last white is over the pocket */
    await start(p, set); await table(p, [['you', 80, 20.5], ...row('you', 3, 12, 50), ...row('gattu', 5, 10, 58), ['queen', 38, 66]]);
    await shoot(p, 60, POT, 136); await p.waitForSelector('.gf-finish', { timeout: 15000 });
    return Z(p, () => ({ mem: JSON.parse(window.IND_STORE.kidGet('carrom.gattu')), facts: window.__done.facts.map(f => f.n + ' ' + f.t).join(' · '), win: window.__done.win }));
  };
  await Z(p, () => window.IND_STORE.kidSet('carrom.gattu', '{"lvl":2,"run":[]}'));
  let r = await win({ gattu: 'ustaad' }); if (r.mem.lvl !== 2 || r.mem.run.length || !r.win) throw new Error('a chosen strength moved the pace: ' + JSON.stringify(r));
  r = await win({ gattu: 'pace' }); if (r.mem.lvl !== 2 || r.mem.run.join() !== 'win') throw new Error('after one win: ' + JSON.stringify(r));
  r = await win({ gattu: 'pace' }); if (r.mem.lvl !== 3 || !/Gattu aims next/.test(r.facts)) throw new Error('after two wins: ' + JSON.stringify(r));
}, { vp: PHONE, touch: true });

check('two', 'two players: the one whose shot it is is named, in their own colour, right way up for them; nothing is cut off; the end names the winner and moves nobody’s pace', async ({ p, ctx }) => {
  const seen = async q => Z(q, () => [...document.querySelectorAll('.car-p')].map(e => { const r = e.getBoundingClientRect(), out = [...e.querySelectorAll('.car-say,.car-key,.car-tray,.car-face')].filter(x => { const b = x.getBoundingClientRect(); return b.width && (b.top < r.top - 1 || b.bottom > r.bottom + 1 || b.left < r.left - 1 || b.right > r.right + 1); }).map(x => x.className);
    return { side: e.dataset.side, on: e.classList.contains('on'), say: e.querySelector('.car-say').textContent, bg: getComputedStyle(e).backgroundColor, up: !/matrix\(-1/.test(getComputedStyle(e).transform), out }; }));
  const soft = async q => { await q.keyboard.down(' '); await q.waitForTimeout(120); await q.keyboard.up(' '); };
  for (const vp of [PHONE, { width: 360, height: 640 }, LAND, DESK]) {
    await p.setViewportSize(vp); await start(p, { match: '2p' }, { matches: 0 });
    const at = vp.width + '×' + vp.height, v1 = await seen(p), me = v1.find(x => x.side === 'you');
    if (!me.on || !/your shot/.test(me.say) || /^your/i.test(me.say)) throw new Error(at + ': the first player is told "' + me.say + '"');
    await soft(p); await until(p, s => s.phase === 'aim' && s.turn === 'gattu'); await p.waitForTimeout(100);
    const v2 = await seen(p), you = v2.find(x => x.side === 'gattu'), was = v2.find(x => x.side === 'you');
    if (!you.on || was.on || !/, your shot/.test(you.say) || you.say === me.say || you.bg === me.bg) throw new Error(at + ': the second player is told ' + JSON.stringify(you));
    if (you.up !== (vp.width > vp.height)) throw new Error(at + ': the second player’s words are ' + (you.up ? 'upside down to them' : 'turned for nobody'));
    for (const x of v1.concat(v2)) if (x.out.length) throw new Error(at + ': cut off in ' + x.side + '’s block: ' + x.out.join());
  }
  await Z(p, () => window.IND_STORE.kidSet('carrom.gattu', '{"lvl":2,"run":["win"]}'));
  await p.setViewportSize(PHONE); await start(p, { match: '2p' });
  await table(p, [['you', 80, 20.5], ...row('gattu', 5, 10, 58), ['queen', 38, 66]]);
  await shoot(p, 60, POT, 136); await p.waitForSelector('.gf-finish', { timeout: 15000 });
  const d = await Z(p, () => ({ h: window.__done.head, w: window.__done.win, a: window.__done.asked, m: window.IND_STORE.kidGet('carrom.gattu') }));
  if (!/^\S+ got there first!$/.test(d.h) || /^You/.test(d.h) || d.a || d.m !== '{"lvl":2,"run":["win"]}') throw new Error('the end: ' + JSON.stringify(d));
}, { vp: PHONE, touch: true });

check('same', 'the same shot always ends the same way, and nothing moves while the page is hidden', async ({ p }) => {
  const ends = [], pos = () => Z(p, () => JSON.stringify(document.getElementById('gamehost').__carState.bodies.filter(b => b.kind !== 'striker').map(b => [b.dead, +b.x.toFixed(6), +b.y.toFixed(6)])));
  for (let k = 0; k < 2; k++) { await start(p); await shoot(p, 44, [50, 60], 130); await until(p, s => s.phase !== 'rolling'); ends.push(await pos()); }
  if (ends[0] !== ends[1]) throw new Error('one shot, two endings');
  await start(p); await shoot(p, 44, [50, 60], 130); await p.waitForTimeout(150);
  const hide = v => Z(p, v => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v);
  await hide(true); const a = (await S(p)).rollT; await p.waitForTimeout(500); const b = (await S(p)).rollT; await hide(false);
  if (a !== b || !(a > 0)) throw new Error('the board went on for ' + (b - a) + ' s behind a hidden page');
  await until(p, s => s.phase !== 'rolling'); if ((await pos()) !== ends[0]) throw new Error('a hidden page changed the shot');
}, { vp: PHONE, touch: true });

const OUT = process.env.SHOTS ? process.env.SHOTS.replace(/\/?$/, '/') : os.tmpdir() + '/';
(async () => {
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
  const { chromium } = require('playwright');
  const server = await serve(+process.env.PORT || 0), base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
  let pass = 0, fail = 0;
  for (const c of CHECKS) {
    if (only && only.split(",").indexOf(c.id) < 0) continue;
    const ctx = await browser.newContext({ viewport: c.vp || DESK, serviceWorkers: 'block', hasTouch: !!c.touch });
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    try {
      await p.goto(base, { waitUntil: 'networkidle' });
      await skipOnboarding(p);
      await p.waitForTimeout(250);
      await c.fn({ p, ctx, base });
      if (errs.length) throw new Error('page error: ' + errs[0]);
      console.log(`  ok   ${c.id.padEnd(9)} ${c.what}`); pass++;
    } catch (e) {
      console.log(`  FAIL ${c.id.padEnd(9)} ${c.what}\n         ${String(e.message).split('\n')[0]}`); fail++;
    }
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
