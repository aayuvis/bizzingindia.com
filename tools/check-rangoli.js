#!/usr/bin/env node
/* Bizzing India — Rangoli Rush (docs/34, the stage; games spec §4.5, docs/32).

     r1         "I've got it" pressed early, then ten seconds of waiting, never changes a checked
                result — nor wipes a drawing in progress, nor a second look; in calm nothing hurries
     r2         a random dotter clears no doorstep: memory, kolam, muggu, alpana, mandana, rangoli
     odds       and a guess finishes none of the hundred more than one time in a hundred
     perfect    a child who draws it back exactly clears every kind, and the engine reports ONE answer
                a doorstep — {id:'level-N', right, firstTry, skill:'memory.pattern', label} — and
                done({win, asked, firstTryRight, level})
     fold       one dot is the whole of its fold: laid, it lays its mirror (or its turns) in the same
                powder; tapped again it lifts them all; a tap on what the fold has just laid does not
     miss       a miss holds with "Not quite" until Aage (Enter presses it), the right dots marked; the
                same rangoli comes once more, unreported; missed twice, another doorstep comes first
     peek       a second look is allowed, and is not a first try
     traditions every fourth doorstep names its tradition and region, first and last; a kolam's order is
                hidden once shown, and three slips end it; the mandana is on a wall
     marks      each powder has its own shape on the board and in its bowl, told apart on pixels
     doorstep   a door, a toran, lamps and a step, another floor by night, and the powder really on it
     whole      what is made is shown whole: no fold lines, more powder than was laid, its credit under
                it; the sitting ends on all that was drawn and on the path of 100
     path       the ring on the board counts the doorsteps behind this child, traditions as their own shape
     levels     the registry says teaches, five bands and a sub; the start page's level opens its band and
                the path only moves forward; what was missed another day comes first; keyboard draws
     fits       in the app, at 360×640, 390×844, 820×1180 and 1280×800: looking, drawing, missed and
                whole, nothing scrolls, no words under 13px, every control ≥ 44px, the board the biggest thing
     shots      desktop and phone, day and night — written to RG_SHOTS or /tmp/rangoli-shots

   Engines are mounted straight from window.IND_GAMES with stub opts, but for `fits`. Each check was
   watched to fail by breaking the thing it holds.
   Run:  CHROME=/opt/pw-browsers/chromium NODE_PATH=../node_modules node tools/check-rangoli.js [--only id]
*/
const fs = require('fs');
const path = require('path');
const http = require('http');
const { skipOnboarding } = require('./lib/onboard');

const APP = path.join(__dirname, '..', 'app');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp' };
/* A bare stage: the engines mounted straight from window.IND_GAMES with stub opts, so the
   check holds the engine whatever the host around it is doing. */
const STAGE = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="fonts.css"><link rel="stylesheet" href="tokens.css"><link rel="stylesheet" href="app.css">
<style>html,body{margin:0;background:var(--ground);color:var(--text);font-family:var(--body,system-ui)}#host{max-width:1100px;margin:0 auto;padding:16px}</style>
</head><body><div id="host"></div>
<script>
  var KV = {};
  window.IND_STORE = { kidGet: function (k) { return k in KV ? KV[k] : null; }, kidSet: function (k, v) { KV[k] = String(v); } };
  window.BI = { Store: { kids: function () { return [{ id: 'k1', name: 'Asha', buddy: 'pt_rabbit', active: true }, { id: 'k2', name: 'Ravi', buddy: 'pt_monkey', active: false }]; } }, S: { name: 'Asha', buddy: 'pt_rabbit' } };
  window.IND_ART_SRC = function (id) { return id === 'gattu' ? 'art/gattu.webp' : /^pt_|^mor$/.test(id) ? 'art/av/' + id + '.webp' : ''; };
  window.IND_BUDDY_TIER = function (id) { return /^pt_/.test(id) ? 'tales' : 'people'; };
  window.__said = [];
  try { window.speechSynthesis.speak = function (u) { window.__said.push(u.text); }; } catch (e) {}
  window.mount = function (id, opts) {
    var host = document.getElementById('host'), g = (window.IND_GAMES || []).filter(function (x) { return x.id === id; })[0];
    if (window.__td) { try { window.__td(); } catch (e) {} }
    host.innerHTML = ''; window.__answers = []; window.__done = null;
    opts = opts || {}; opts.answer = function (r) { window.__answers.push(r); };
    window.__td = g.engine(host, opts, function (r) { window.__done = r; });
    return !!g;
  };
</script>
<script src="sfx.js"></script><script src="stage.js"></script><script src="games.js"></script><script src="games-arcade.js"></script>
</body></html>`;
function serve() {
  const s = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/__stage.html') { res.writeHead(200, { 'content-type': 'text/html' }).end(STAGE); return; }
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(APP, p);
    if (!f.startsWith(APP) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404).end('no'); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => s.listen(+process.env.PORT || 0, '127.0.0.1', () => r(s)));
}


const DESK = { width: 1280, height: 860 }, PHONE = { width: 390, height: 844 };
const CHECKS = [];
const check = (id, what, fn, o) => CHECKS.push(Object.assign({ id, what, fn }, o || {}));
const seeded = seed => `(function(){var s=${seed}>>>0;Math.random=function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};})();`;
const click = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('no ' + s); e.click(); }, sel);
const RG = p => p.evaluate(() => { const R = (document.querySelector('.rg-wrap') || {}).parentNode.__rangoli; const c = R.cfg || {}; return { phase: R.phase, kind: c.kind, lvl: R.lvl, slot: R.slot, attempt: R.attempt, mode: c.mode,
  pattern: R.pattern, mine: R.mine, given: !!c.given, n: c.n, colors: c.colors || 2, kolam: R.kolam && { order: R.kolam.order } }; });
/* everything a child can see of the round */
const stage = p => p.evaluate(() => ['.rg-board', '.rg-row', '.rg-sign', '.rg-credit', '.gx-sheet'].map(s => (document.querySelector(s) || {}).innerHTML || '').join('|'));
const jump = (p, i) => p.evaluate(i => document.getElementById('host').__rangoli.jump(i), i);
const isGiven = (r, k) => { if (!r.given) return false; const q = k.split(','); return +q[0] < Math.floor(r.n / 2) && +q[1] < Math.ceil(r.n / 2); };
const tapDot = (p, k, c) => p.evaluate(([k, c]) => { if (c) document.querySelector('.rg-sw[data-sw="' + (c - 1) + '"]').click(); document.querySelector('.rg-dot[data-k="' + k + '"]').click(); }, [k, c]);
const tick = async (p, ms) => { try { await p.clock.runFor(ms); } catch (e) { await p.waitForTimeout(ms); } };
/* to the child's turn */
async function turn(p) {
  const r = await RG(p); if (r.phase !== 'show') return;
  if (r.kind === 'kolam') { for (let n = 0; n < 40 && (await RG(p)).phase === 'show'; n++) await tick(p, 500); return; }
  await click(p, '[data-go="ready"]'); await tick(p, 400);
}

/* draw a pattern: exactly, or as a random dotter would */
async function lay(p, how) {
  await turn(p);
  const r = await RG(p);
  if (r.kind === 'kolam') {
    const o = r.kolam.order, seq = how === 'exact' ? o.slice(1).concat([o[0]]) : null;
    for (let k = 0; k < 40; k++) {
      if ((await RG(p)).phase !== 'trace') break;
      await click(p, '.rg-kdot[data-kd="' + (seq ? seq[k] : Math.floor(Math.random() * o.length)) + '"]'); await tick(p, 220);
    }
    await tick(p, 500); return;
  }
  const want = Object.keys(r.pattern).filter(k => !isGiven(r, k));
  if (how === 'exact') { for (const k of want) { if (!(await RG(p)).mine[k]) await tapDot(p, k, r.colors > 1 ? r.pattern[k] : 0); } }
  else {
    const all = []; for (let a = 0; a < r.n; a++) for (let b = 0; b < r.n; b++) if (!isGiven(r, a + ',' + b)) all.push(a + ',' + b);
    for (let n = 0; n < 60; n++) {
      const m = (await RG(p)).mine; if (Object.keys(m).length >= want.length) break;
      const free = all.filter(k => !m[k]); await tapDot(p, free[Math.floor(Math.random() * free.length)], r.colors > 1 ? 1 + Math.floor(Math.random() * Math.min(4, r.colors)) : 0);
    }
  }
  await click(p, '[data-go="check"]'); await tick(p, 80);
}
const cleared = p => p.evaluate(() => document.getElementById('host').__rangoli.phase === 'fin' && !!document.querySelector('[data-go="next"]'));
const aage = async p => { await click(p, '.gm-miss [data-gm="aage"]'); await tick(p, 60); };
const LEVELS = [0, 1, 2, 3, 7, 11, 15, 19, 24, 40, 60, 63, 79, 98];

check('r1', "R1: \"I've got it\" early, then ten seconds, never changes a checked result (nor a drawing, nor a second look); calm never hurries", async ({ p }) => {
  await p.evaluate(() => mount('rangoli', { band: '8-10' }));
  const two = async () => { const r = await RG(p); await tapDot(p, r.pattern['0,0'] ? '1,1' : '0,0', 1); };
  /* R1 as the spec words it: "I've got it" at once, checked at once, then ten seconds */
  await click(p, '[data-go="ready"]'); await two(); await click(p, '[data-go="check"]'); await tick(p, 600);
  const a = await stage(p); await tick(p, 10000);
  if (await stage(p) !== a) throw new Error('the checked result changed while nobody touched it');
  /* a drawing in progress is not wiped by the show's old countdown */
  await jump(p, 0); await click(p, '[data-go="ready"]'); await two(); await tick(p, 10000);
  const r0 = await RG(p);
  if (r0.phase !== 'draw') throw new Error('ten seconds after "I\'ve got it" the board went to ' + r0.phase);
  const laid = await p.evaluate(() => document.querySelectorAll('.rg-dot[aria-pressed="true"]').length);
  if (laid !== 2 || Object.keys(r0.mine).length !== 2) throw new Error('the drawing was wiped: ' + laid + ' dots left of 2');
  /* a second look keeps what was drawn, and once ended early and checked it holds */
  await click(p, '[data-go="peek"]'); await tick(p, 300); await click(p, '[data-go="ready"]'); await tick(p, 500);
  if (Object.keys((await RG(p)).mine).length !== 2) throw new Error('a second look wiped the drawing');
  await click(p, '[data-go="check"]'); await tick(p, 600);
  const b = await stage(p); await tick(p, 10000);
  if (await stage(p) !== b) throw new Error('a checked result after a second look changed on its own');
  /* left alone, the look ends by itself, and not before the pattern has all been there for its time */
  await jump(p, 0); let ms = 0; while ((await RG(p)).phase === 'show' && ms < 20000) { await tick(p, 250); ms += 250; }
  if (ms < 5000 || ms > 8000) throw new Error('six dots were shown for ' + ms + 'ms');
  await p.evaluate(() => mount('rangoli', { band: '8-10', calm: true })); await tick(p, 60000);
  if ((await RG(p)).phase !== 'show') throw new Error('in calm the pattern left on its own');
}, { clock: true, seed: 4 });

check('r2', 'R2: a random dotter clears no doorstep, of any kind', async ({ p }) => {
  await p.evaluate(() => mount('rangoli', { band: '8-10' }));
  let clears = 0, tried = 0, wrong = 0;
  for (let round = 0; round < 3; round++) for (const i of LEVELS) {
    await jump(p, i); await lay(p, 'random'); tried++;
    if (!await cleared(p)) continue;
    clears++;
    /* a guess can be lucky (`odds` says how seldom); what may never happen is a drawing called right that is not */
    const r = await RG(p); if (r.kind === 'kolam') { wrong++; continue; }
    const need = Object.keys(r.pattern).filter(k => !isGiven(r, k)), got = Object.keys(r.mine), hit = got.filter(k => r.mine[k] === r.pattern[k]).length;
    if (hit / (need.length + got.length - hit) < 0.8) wrong++;
  }
  if (wrong) throw new Error(wrong + ' of ' + tried + ' random drawings were called right and were not');
  if (clears > 1) throw new Error('a random dotter cleared ' + clears + ' of ' + tried + ' doorsteps');
  const rights = await p.evaluate(() => window.__answers.filter(a => a.right).length);
  if (rights > clears) throw new Error('a random dotter was reported right ' + rights + ' times, and cleared ' + clears);
  console.log('         ' + tried + ' random attempts, ' + clears + ' cleared');
}, { clock: true, seed: 8 });

/* R2 as a number. Forty-two guesses by hand were luck: they went red on a fair doorstep once in thirty runs (26 Dec
   2026), and never tried doorsteps 9 to 11, which a guess finished one time in thirty. So the game's own rules are
   guessed at thousands of times, on every doorstep that is dots. */
check('odds', 'a guess finishes no doorstep more than one time in a hundred, on any of the hundred', async ({ p }) => {
  await p.evaluate(() => mount('rangoli', { band: '8-10' }));
  const out = await p.evaluate(() => {
    const X = document.getElementById('host').__rangoli.rules, N = 1500, all = [];
    for (let i = 0; i < 100; i++) {
      const c = X.level(i); if (c.kind === 'kolam') continue;
      const given = k => { if (!c.given) return false; const q = k.split(','); return +q[0] < Math.floor(c.n / 2) && +q[1] < Math.ceil(c.n / 2); };
      const board = []; for (let a = 0; a < c.n; a++) for (let b = 0; b < c.n; b++) if (!given(a + ',' + b)) board.push(a + ',' + b);
      let won = 0;
      for (let z = 0; z < N; z++) {
        const P = X.pattern(c), need = Object.keys(P).filter(k => !given(k)), m = {}; let left = board.slice(), got = 0, hit = 0;
        while (got < need.length) {
          const k = left[Math.floor(Math.random() * left.length)], col = c.colors > 1 ? 1 + Math.floor(Math.random() * Math.min(4, c.colors)) : 1;
          X.orbit(c, k).forEach(q => { if (given(q) || m[q]) return; m[q] = col; got++; if (P[q] === col) hit++; });
          left = left.filter(q => !m[q]);
        }
        if (hit / (need.length + got - hit) >= X.clear) won++;
      }
      all.push([i + 1, c.kind, won / N]);
    }
    return all.sort((a, b) => b[2] - a[2]);
  });
  if (out.length < 90) throw new Error('only ' + out.length + ' doorsteps were tried');
  const bad = out.filter(x => x[2] > 0.01);
  if (bad.length) throw new Error('a guess is too often enough: ' + bad.slice(0, 6).map(x => 'doorstep ' + x[0] + ' (' + x[1] + ') ' + (x[2] * 100).toFixed(1) + '%').join(', '));
  console.log('         ' + out.length + ' doorsteps, the easiest to guess is ' + out[0][0] + ' (' + out[0][1] + '): ' + (out[0][2] * 100).toFixed(1) + '% of guesses');
}, { seed: 8 });

check('perfect', 'an exact drawer clears every kind; one answer a doorstep, and done says what was asked', async ({ p }) => {
  await p.evaluate(() => mount('rangoli', { band: '8-10' }));
  const kinds = new Set();
  for (const i of LEVELS) {
    await jump(p, i);
    const r = await RG(p); kinds.add(r.kind);
    await lay(p, 'exact');
    if (!(await cleared(p))) throw new Error('an exact ' + r.kind + ' at doorstep ' + (i + 1) + ' did not clear');
  }
  ['mem', 'kolam', 'muggu', 'alpana', 'mandana', 'rangoli'].forEach(k => { if (!kinds.has(k)) throw new Error('never met a ' + k); });
  const A = await p.evaluate(() => window.__answers);
  if (A.length !== LEVELS.length) throw new Error(A.length + ' answers for ' + LEVELS.length + ' doorsteps');
  const bad = A.filter(a => !(a.right === true && a.firstTry === true && a.skill === 'memory.pattern' && /^level-\d+$/.test(a.id) && /doorstep \d+/.test(a.label)));
  if (bad.length) throw new Error('a report out of shape: ' + JSON.stringify(bad[0]));
  /* a sitting: five doorsteps, one after another with no page between, then what was drawn, then done */
  await p.evaluate(() => mount('rangoli', { band: '8-10' }));
  for (let k = 0; k < 5; k++) { if ((await RG(p)).lvl !== k) throw new Error('doorstep ' + (k + 1) + ' of the sitting was ' + ((await RG(p)).lvl + 1)); await lay(p, 'exact'); await click(p, '[data-go="next"]'); await tick(p, 100); }
  if ((await RG(p)).phase !== 'over') throw new Error('five doorsteps did not end the sitting');
  await click(p, '[data-go="out"]');
  const d = await p.evaluate(() => window.__done);
  if (!d || d.asked !== 5 || d.firstTryRight !== 5 || d.level !== 1 || !d.win || d.kauris != null || d.score != null) throw new Error('done said ' + JSON.stringify(d));
}, { clock: true, seed: 12 });

check('fold', 'one dot lays its whole fold in one powder; again, and it lifts it; a tap on what the fold just laid does not', async ({ p }) => {
  await p.evaluate(() => mount('rangoli', { band: '8-10' }));
  /* the fold worked out here from the board's size, never asked of the engine */
  const FOLD = { v: (r, c, m) => [[r, c], [r, m - c]], vh: (r, c, m) => [[r, c], [r, m - c], [m - r, c], [m - r, m - c]], geo: (r, c, m) => FOLD.vh(r, c, m), rot: (r, c, m) => [[r, c], [c, m - r], [m - r, m - c], [m - c, r]] };
  for (const [i, mode, at] of [[0, 'v', [0, 0]], [8, 'vh', [0, 0]], [7, 'rot', [0, 4]], [15, 'geo', [0, 1]]]) {
    await jump(p, i); await turn(p);
    const r = await RG(p); if (r.mode !== mode) throw new Error('doorstep ' + (i + 1) + ' folds ' + r.mode);
    const want = FOLD[mode](at[0], at[1], r.n - 1).map(q => q.join()).filter(k => !isGiven(r, k)); if (want.length < 2) throw new Error('nothing to fold at doorstep ' + (i + 1));
    const c = r.colors > 1 ? 2 : 1, on = () => p.evaluate(() => [...document.querySelectorAll('.rg-dot[aria-pressed="true"]:not(.given)')].map(d => d.dataset.k + ' ' + (d.querySelector('.rg-p') || { dataset: {} }).dataset.m).sort());
    await tapDot(p, want[0], r.colors > 1 ? 2 : 0);
    if ((await on()).length < 1) throw new Error(mode + ': the dot under the finger waited');
    await tick(p, 400);
    const got = await on(), exp = want.map(k => k + ' ' + (c === 2 ? 'ring' : 'dot')).sort();
    if (got.join() !== exp.join()) throw new Error(`${mode}: one dot at ${want[0]} laid ${got.join(' · ')}, not ${exp.join(' · ')}`);
    await tapDot(p, want[1]); await tick(p, 100);
    if ((await on()).length !== want.length) throw new Error(mode + ': a tap on the mirror half a second later wiped it');
    await tick(p, 1200); await tapDot(p, want[1]); await tick(p, 400);
    if ((await on()).length) throw new Error(mode + ': tapped again, the fold did not lift: ' + (await on()).join());
  }
}, { clock: true, seed: 21 });

check('miss', 'a miss holds with "Not quite" until Aage; the same rangoli comes once more, unreported; twice missed, another doorstep first', async ({ p }) => {
  await p.evaluate(() => { KV['india.rangoli.lvl'] = '9'; mount('rangoli', { band: '8-10' }); });
  await turn(p);
  if (!(await p.$eval('[data-go="check"]', b => b.disabled))) throw new Error('an empty doorstep can be checked');
  const wrong = async () => { await turn(p); const r = await RG(p); let k; for (let a = 0; a < r.n && !k; a++) for (let b = 0; b < r.n && !k; b++) if (!r.pattern[a + ',' + b]) k = a + ',' + b; await tapDot(p, k, 1); await click(p, '[data-go="check"]'); await tick(p, 500); };
  const first = await RG(p); await wrong();
  const m = await p.evaluate(() => { const g = document.querySelector('.gm-miss'); return g ? { t: g.textContent, aage: !!g.querySelector('[data-gm="aage"]'), ring: document.querySelectorAll('.rg-dot.miss .rg-p,.rg-dot.near .rg-p').length, x: document.querySelectorAll('.rg-dot.extra .rg-tag').length } : null; });
  if (!m || !/Not quite/.test(m.t) || !/\d+ of \d+ dots right/.test(m.t) || !m.aage) throw new Error('no miss sheet with Aage: ' + JSON.stringify(m));
  if (m.ring !== Object.keys(first.pattern).length || !m.x) throw new Error('the right dots are not all shown, or the wrong ones not crossed: ' + JSON.stringify(m));
  const a = await stage(p); await tick(p, 10000);
  if (await stage(p) !== a) throw new Error('the miss did not hold');
  await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.keyboard.press('Enter'); await tick(p, 100);
  const again = await RG(p);
  if (again.phase !== 'show' || again.attempt !== 2 || again.lvl !== first.lvl || JSON.stringify(again.pattern) !== JSON.stringify(first.pattern)) throw new Error('Enter did not press Aage, or the same rangoli did not come again: ' + JSON.stringify([again.phase, again.attempt, again.lvl]));
  await wrong(); await aage(p);
  const A = await p.evaluate(() => window.__answers);
  if (A.length !== 1 || A[0].right !== false) throw new Error('a second try reported, or turned the miss right: ' + JSON.stringify(A));
  const other = await RG(p);
  if (other.lvl >= first.lvl || other.slot !== 1 || other.phase !== 'show') throw new Error('missed twice, doorstep ' + (other.lvl + 1) + ' came next');
  await lay(p, 'exact'); await click(p, '[data-go="next"]'); await tick(p, 100);
  if ((await RG(p)).lvl !== first.lvl) throw new Error('and then not the missed one again');
  /* put right at the second try: the path goes on, and it is still one answer, a miss */
  await p.evaluate(() => { KV['india.rangoli.lvl'] = '9'; mount('rangoli', { band: '8-10' }); });
  await wrong(); await aage(p); await lay(p, 'exact'); await click(p, '[data-go="next"]'); await tick(p, 100);
  const e = await p.evaluate(() => [window.__answers.length, window.__answers[0].right, KV['india.rangoli.lvl']]);
  if (e[0] !== 1 || e[1] !== false || e[2] !== '10') throw new Error('put right at the second try: ' + JSON.stringify(e));
}, { clock: true, seed: 6 });

check('peek', 'a second look is allowed, and is not a first try', async ({ p }) => {
  await p.evaluate(() => mount('rangoli', { band: '8-10' })); await turn(p);
  await click(p, '[data-go="peek"]'); await tick(p, 100); await lay(p, 'exact');
  const a = await p.evaluate(() => window.__answers);
  if (a.length !== 1 || a[0].right !== true || a[0].firstTry !== false) throw new Error('after a second look: ' + JSON.stringify(a));
}, { clock: true, seed: 16 });

check('traditions', 'every fourth doorstep names its tradition and region, first and last; a kolam hides its order, and three slips end it', async ({ p }) => {
  await p.evaluate(() => mount('rangoli', { band: '8-10' }));
  const want = [[3, 'Kolam', 'Tamil Nadu', 'a continuous line drawn around the dots'], [7, 'Muggu', 'Andhra Pradesh and Telangana', ''], [11, 'Alpana', 'Bengal', 'freehand curves on a grid'], [15, 'Mandana', 'Rajasthan', 'geometric, on a wall'], [19, 'Rangoli', 'Maharashtra, Gujarat and widely', '']];
  for (const [i, name, region, how] of want) {
    await jump(p, i);
    const t = await p.$eval('.rg-sign', e => e.textContent);
    if (t !== name + region) throw new Error('doorstep ' + (i + 1) + ' opens with "' + t + '", not ' + name + ' · ' + region);
    if ((await p.evaluate(() => document.querySelector('.rg-wrap').classList.contains('wall'))) !== (name === 'Mandana')) throw new Error(name + ' is on the wrong ground');
    await lay(p, 'exact');
    const c = await p.$eval('.rg-credit', e => e.textContent);
    if (c !== name + region + (how ? ' · ' + how : '')) throw new Error(name + ' is credited as "' + c + '"');
  }
  await jump(p, 3); await turn(p);
  const r = await RG(p);
  if (r.phase !== 'trace') throw new Error('the kolam never handed over (' + r.phase + ')');
  const ink = await p.evaluate(() => { const c = document.querySelector('.rg-board canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
  const nums = await p.evaluate(() => [...document.querySelectorAll('.rg-kdot')].map(g => g.textContent).join(''));
  const done = await p.evaluate(() => document.querySelectorAll('.rg-kdot.done,.rg-kdot.next').length);
  if (ink || nums || done) throw new Error("the kolam's order is still on the board when it is the child's turn");
  const wrong = r.kolam.order.filter(x => x !== r.kolam.order[1] && x !== r.kolam.order[0]);
  for (let k = 0; k < 3; k++) { if ((await RG(p)).phase !== 'trace') throw new Error('the kolam ended after ' + k + ' slips'); await click(p, '.rg-kdot[data-kd="' + wrong[1 + k] + '"]'); }
  if (!(await p.$('.gm-miss'))) throw new Error('three slips did not end the kolam');
}, { clock: true, seed: 2 });

check('marks', 'each powder has its own shape on the board and in its bowl, told apart on pixels', async ({ p }) => {
  await p.evaluate(() => mount('rangoli', { band: '8-10', calm: true })); await jump(p, 98); await tick(p, 200);                    /* four powders */
  const r = await p.evaluate(async () => {
    const ink = async url => { const i = new Image(); i.src = url; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 40; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 40, 40); const d = g.getImageData(0, 0, 40, 40).data, o = []; for (let k = 3; k < d.length; k += 4) o.push(d[k] > 110 ? 1 : 0); return o; };
    const url = e => /url\("?([^")]+)/.exec(e.style.backgroundImage)[1], by = {}, R = document.getElementById('host').__rangoli;
    document.querySelectorAll('.rg-dot .rg-p').forEach(e => { const c = R.pattern[e.parentNode.dataset.k]; (by[c] = by[c] || {})[url(e)] = 1; });
    const bowls = [...document.querySelectorAll('.rg-sw i')].map(url), own = Object.keys(by).map(c => Object.keys(by[c])), px = []; for (const u of bowls) px.push(await ink(u));
    const like = []; for (let a = 0; a < px.length; a++) for (let b = a + 1; b < px.length; b++) { let i = 0, u = 0; px[a].forEach((v, k) => { i += v & px[b][k]; u += v | px[b][k]; }); like.push([a, b, i / u]); }
    return { n: own.length, one: own.every(x => x.length === 1), same: Object.keys(by).every(c => Object.keys(by[c])[0] === bowls[c - 1]), bowls: bowls.length, like, say: [...document.querySelectorAll('.rg-sw')].map(b => b.getAttribute('aria-label')) };
  });
  if (r.n < 3 || r.bowls !== 4) throw new Error(r.n + ' powders on a four-powder board, ' + r.bowls + ' bowls');
  if (!r.one || !r.same) throw new Error('a powder on the board does not look like the one in its bowl');
  const close = r.like.filter(x => x[2] > 0.72); if (close.length) throw new Error('two powders have nearly one shape: ' + JSON.stringify(close[0]));
  if (new Set(r.say).size !== 4) throw new Error('the bowls are not told apart in words: ' + r.say.join(' / '));
}, { clock: true, seed: 10 });

check('doorstep', 'a door, a toran, lamps and a step; another floor by night; the powder really is on it', async ({ p }) => {
  await p.evaluate(() => mount('rangoli', { band: '8-10', calm: true })); await tick(p, 300);
  const look = () => p.evaluate(() => { const w = document.querySelector('.rg-wrap'), d = document.querySelector('.rg-door svg'); return { floor: getComputedStyle(w).backgroundColor, board: getComputedStyle(document.querySelector('.rg-board')).backgroundColor, marigolds: d ? d.querySelectorAll('circle[r="7"]').length : 0, lamps: d ? d.querySelectorAll('g').length : 0, mor: !!document.querySelector('.rg-mor img') }; });
  const day = await look(); if (day.marigolds < 20 || day.lamps !== 2 || !day.mor) throw new Error('no doorway: ' + JSON.stringify(day));
  await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'night')); const night = await look();
  if (night.floor === day.floor || night.board === day.board) throw new Error('the floor is the same by night');
}, { clock: true, seed: 3 });

const inked = p => p.evaluate(() => { const c = document.querySelector('.rg-board canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return n / (c.width * c.height); });
check('whole', 'what is made is shown whole, with its credit; the sitting ends on all of it and on the path of 100', async ({ p }) => {
  await p.evaluate(() => mount('rangoli', { band: '8-10' }));
  for (let k = 0; k < 5; k++) {
    await lay(p, 'exact'); await tick(p, 700);
    const r = await p.evaluate(() => { const q = s => [...document.querySelectorAll(s)].filter(e => e.getClientRects().length); return { fold: q('.rg-fold,.rg-turn,.rg-quarter').length, pal: q('.rg-sw').length, credit: document.querySelector('.rg-credit').textContent, btn: q('.rg-row button').length }; });
    if (r.fold || r.pal || r.btn !== 1) throw new Error('the finished rangoli still has its tools round it: ' + JSON.stringify(r));
    const i = await inked(p); if (i < 0.09) throw new Error('doorstep ' + (k + 1) + ' shown whole is ' + (i * 100).toFixed(1) + '% powder');
    if (!r.credit) throw new Error('no line under it');
    if (k !== 3) { const m = /You laid (\d+)\. The folds? laid (\d+)\./.exec(r.credit), n = Object.keys((await RG(p)).pattern).length; if (!m || +m[1] + +m[2] !== n || +m[1] !== n / 2) throw new Error('it says "' + r.credit + '" of ' + n + ' dots'); }
    await click(p, '[data-go="next"]'); await tick(p, 100);
  }
  const e = await p.evaluate(() => { const c = [...document.querySelectorAll('.rg-made canvas')]; return { made: c.length, ink: c.map(x => { const d = x.getContext('2d').getImageData(0, 0, 168, 168).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return n; }), path: document.querySelectorAll('.rg-path svg g').length, fresh: document.querySelectorAll('.rg-path .rg-new').length, now: document.querySelector('.rg-path svg').getAttribute('aria-label') }; });
  if (e.made !== 5 || e.ink.some(x => x < 1500)) throw new Error('the five drawn today are not all there: ' + JSON.stringify(e.ink));
  if (e.path !== 100 || e.fresh !== 5 || e.now !== 'Doorstep 6 of 100') throw new Error('the path of 100: ' + JSON.stringify(e));
}, { clock: true, seed: 12 });

check('path', 'the ring on the board counts the doorsteps behind this child, traditions in their own shape', async ({ p }) => {
  for (const [at, big] of [[0, true], [27, true], [27, false], [98, false]]) {
    await p.setViewportSize(big ? DESK : PHONE);
    await p.evaluate(at => { KV['india.rangoli.lvl'] = String(at); mount('rangoli', { band: '8-10' }); }, at); await tick(p, 100);
    const r = await p.evaluate(() => { const s = document.querySelector('.rg-path svg'), g = [...s.querySelectorAll('g')]; return { l: s.getAttribute('aria-label'), n: g.length, lit: g.filter(x => !x.firstChild.getAttribute('fill-opacity') && !x.firstChild.getAttribute('stroke')).length, trad: s.querySelectorAll('path').length, txt: s.querySelector('text').textContent, px: s.getBoundingClientRect().width }; });
    const ring = r.n === 20, before = ring ? at % 20 : at;
    if (r.n !== 100 && !ring) throw new Error(r.n + ' petals');
    if (r.l !== 'Doorstep ' + (at + 1) + ' of 100' || r.txt !== String(at + 1) || r.lit !== before || r.trad !== r.n / 4) throw new Error(`at ${at}: ${JSON.stringify(r)}`);
    if (r.px < 56) throw new Error('the path is ' + Math.round(r.px) + 'px across');
  }
}, { clock: true, seed: 5 });

check('levels', 'teaches, five bands and a sub; the level opens its band and the path only moves on; missed ones first; keyboard draws', async ({ p }) => {
  const g = await p.evaluate(() => { const x = IND_GAMES.filter(y => y.id === 'rangoli')[0]; return { t: x.teaches, l: x.levels, sub: x.sub, set: x.set }; });
  if (g.t !== true || !Array.isArray(g.l) || g.l.length !== 5 || !g.sub || g.set.of !== 100) throw new Error('registry: ' + JSON.stringify(g));
  await p.evaluate(() => { KV['india.rangoli.lvl'] = '5'; mount('rangoli', { band: '8-10', level: 3 }); });
  let r = await RG(p);
  if (r.lvl !== 40) throw new Error('band 3 started at doorstep ' + (r.lvl + 1));
  await p.evaluate(() => { mount('rangoli', { band: '8-10', level: 1 }); });
  r = await RG(p);
  if (r.lvl !== 5) throw new Error('band 1 did not keep the child at their own doorstep 6 (' + (r.lvl + 1) + ')');
  /* a band behind the child opens at its first doorstep not yet drawn first time */
  await p.evaluate(() => { KV['india.rangoli.lvl'] = '30'; window.BI.S.met = { rangoli: { 'level-1': 1, 'level-2': 1 } }; mount('rangoli', { band: '8-10', level: 1 }); });
  r = await RG(p); await p.evaluate(() => { window.BI.S.met = {}; }); if (r.lvl !== 2) throw new Error('band 1 gone back to started at doorstep ' + (r.lvl + 1) + ', not the first left to draw');
  /* what was missed another day comes first */
  await p.evaluate(() => { mount('rangoli', { band: '8-10', level: 2, again: ['level-24', 'level-3'] }); });
  r = await RG(p); if (r.lvl !== 23) throw new Error('doorstep 24 was missed and ' + (r.lvl + 1) + ' came first');
  await lay(p, 'exact'); await click(p, '[data-go="next"]'); await tick(p, 80); r = await RG(p); if (r.lvl !== 30) throw new Error('and after it doorstep ' + (r.lvl + 1) + ', not their own, 31');
  /* keyboard: Enter on the look's button, arrows to move, Space lays, 2 picks a powder, Enter checks */
  await p.evaluate(() => { KV['india.rangoli.lvl'] = '0'; mount('rangoli', { band: '8-10' }); });
  await tick(p, 200); await p.keyboard.press('Enter'); await tick(p, 500);
  r = await RG(p);
  if (r.phase !== 'draw') throw new Error('Enter on "I\'ve got it" did not start the drawing (' + r.phase + ')');
  await p.keyboard.press('1'); await p.keyboard.press('Space'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('2'); await p.keyboard.press('Space');
  r = await RG(p);
  if (JSON.stringify(Object.entries(r.mine).sort()) !== JSON.stringify([['0,0', 1], ['0,3', 1], ['1,1', 2], ['1,2', 2]])) throw new Error('keyboard laid ' + JSON.stringify(r.mine));
  await p.keyboard.press('Enter'); await tick(p, 100);
  r = await RG(p);
  if (r.phase !== 'miss' && r.phase !== 'fin') throw new Error('Enter did not check (' + r.phase + ')');
  /* the path saved only forward */
  await p.evaluate(() => { KV['india.rangoli.lvl'] = '30'; mount('rangoli', { band: '8-10', level: 1 }); });
  await lay(p, 'exact'); await click(p, '[data-go="next"]');
  const kept = await p.evaluate(() => KV['india.rangoli.lvl']);
  if (kept !== '30') throw new Error('replaying band 1 moved the saved path to ' + kept);
}, { clock: true, seed: 14 });

check('fits', 'in the app at four sizes: looking, drawing, missed and whole — no scroll, no words under 13px, controls ≥ 44px, the board the biggest thing', async ({ browser }) => {
  const bad = [], cells = {};
  const ctx = await browser.newContext({ viewport: PHONE, serviceWorkers: 'block', reducedMotion: 'reduce' }), p = await ctx.newPage();
  await p.goto(BASE, { waitUntil: 'networkidle' }); await skipOnboarding(p);
  const look = at => p.evaluate(({ at }) => {
    const out = [], w = document.querySelector('.rg-wrap'), W = w.getBoundingClientRect(), b = document.querySelector('.rg-board'), top = (document.querySelector('.gx-sheet .gx-card') || { getBoundingClientRect: () => ({ top: innerHeight }) }).getBoundingClientRect().top;
    const ov = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) - innerHeight; if (ov > 1 && !document.querySelector('.gx-sheet')) out.push('scrolls ' + ov + 'px');
    if (W.bottom > innerHeight + 1) out.push('ends below the screen'); if (Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) > innerWidth) out.push('wider than the screen');
    w.querySelectorAll('button').forEach(e => { const r = e.getBoundingClientRect(); if (!r.width) return; if (!e.classList.contains('rg-dot') && Math.min(r.width, r.height) < 43.5) out.push('small ' + (e.className || e.textContent) + ' ' + Math.round(r.width) + '×' + Math.round(r.height)); if (r.left < -1 || r.right > innerWidth + 1) out.push('off the side ' + e.className); });
    w.querySelectorAll('b,span,button,small').forEach(e => { if (e.closest('[aria-hidden]') || !e.getClientRects().length || ![...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim())) return; if (parseFloat(getComputedStyle(e).fontSize) < 13) out.push('tiny words "' + e.textContent + '"'); if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth) out.push('cut: "' + e.textContent + '"'); });
    const sg = document.querySelector('.rg-sign'); if (sg.getClientRects().length && sg.scrollHeight > sg.clientHeight + 2) out.push('the name plate runs over: "' + sg.textContent + '"');
    const r = b.getBoundingClientRect(); if (b.getClientRects().length) { const free = Math.min(innerWidth, (top - 66)); if (r.width < free * 0.72) out.push('the board is ' + Math.round(r.width) + 'px of ' + Math.round(free)); if (r.bottom > top + 1) out.push('the board is ' + Math.round(r.bottom - top) + 'px under the sheet'); }
    const d = document.querySelector('.rg-dot'); return { out: out.map(x => at + ': ' + x), cell: d ? d.getBoundingClientRect().width : 0 };
  }, { at });
  for (const vp of [{ width: 360, height: 640 }, PHONE, { width: 820, height: 1180 }, { width: 1280, height: 800 }]) {
    await p.setViewportSize(vp);
    for (const lv of [0, 3, 7, 15, 19, 62, 98]) {
      const at = vp.width + '×' + vp.height + ' doorstep ' + (lv + 1);
      await p.evaluate(lv => { window.IND_STORE.kidSet('india.rangoli.lvl', String(lv)); const S = window.BI.S; S.miss = {}; S.lvl = Object.assign(S.lvl || {}, { rangoli: 1 + Math.floor(lv / 20) }); window.BI.go('play'); }, lv);
      await p.evaluate(() => window.BI.go('game', 'rangoli')); await p.waitForSelector('[data-gmh="start"]'); await p.click('[data-gmh="start"]'); await p.waitForSelector('.rg-board canvas', { timeout: 20000 });
      const step = async w => { const r = await look(at + ' ' + w); bad.push(...r.out); if (r.cell) cells[vp.width + ' n' + (await RG(p)).n] = Math.round(r.cell); };
      await step('looking');
      const r = await RG(p); if (r.kind === 'kolam') await p.waitForFunction(() => document.querySelector('.rg-wrap').parentNode.__rangoli.phase === 'trace', null, { timeout: 20000 }); else await p.click('[data-go="ready"]');
      await p.waitForTimeout(80); await step('drawing');
      if (r.kind === 'kolam') { for (let k = 0; k < 3; k++) await p.click('.rg-kdot[data-kd="' + r.kolam.order[4 + k] + '"]'); }
      else { const k = await p.evaluate(() => { const R = document.querySelector('.rg-wrap').parentNode.__rangoli; return [...document.querySelectorAll('.rg-dot')].find(d => !d.disabled && !R.pattern[d.dataset.k]).dataset.k; }); await p.click('.rg-dot[data-k="' + k + '"]'); await p.click('[data-go="check"]'); }
      await p.waitForSelector('.gm-miss'); await p.waitForTimeout(350); await step('missed');
      await p.click('.gm-miss [data-gm="aage"]'); await p.waitForTimeout(60);
      if (r.kind !== 'kolam') { await p.click('[data-go="ready"]'); await p.waitForTimeout(60);
        await p.evaluate(() => { const R = document.querySelector('.rg-wrap').parentNode.__rangoli; Object.keys(R.pattern).forEach(k => { const d = document.querySelector('.rg-dot[data-k="' + k + '"]'); if (d.disabled || R.mine[k]) return; const s = document.querySelector('.rg-sw[data-sw="' + (R.pattern[k] - 1) + '"]'); if (s) s.click(); d.click(); }); });
        await p.click('[data-go="check"]'); await p.waitForSelector('[data-go="next"]'); await p.waitForTimeout(60); await step('whole'); }
    }
  }
  await ctx.close();
  console.log('         a dot is ' + Object.entries(cells).map(x => x[1] + 'px (' + x[0] + ')').join(', '));
  if (bad.length) throw new Error(bad.length + ': ' + bad.slice(0, 4).join(' · '));
  const small = Object.entries(cells).filter(x => x[1] < 38); if (small.length) throw new Error('a dot is ' + small[0][1] + 'px at ' + small[0][0]);
}, { own: true });

check('shots', 'the real app, desk and phone, day and night, for a person to look at', async ({ browser }) => {
  const out = process.env.RG_SHOTS || '/tmp/rangoli-shots'; fs.mkdirSync(out, { recursive: true });
  for (const [vp, tag] of [[DESK, 'desk'], [PHONE, 'phone']]) for (const night of [false, true]) {
    const ctx = await browser.newContext({ viewport: vp, serviceWorkers: 'block', reducedMotion: 'reduce' }), p = await ctx.newPage(), n = tag + (night ? '-night' : '');
    await p.goto(BASE, { waitUntil: 'networkidle' }); await skipOnboarding(p);
    if (night) { await p.evaluate(() => window.BI.go('home')); await p.evaluate(() => document.querySelector('[data-bz=theme]').click()); }
    const open = async lv => { await p.evaluate(lv => { window.IND_STORE.kidSet('india.rangoli.lvl', String(lv)); const S = window.BI.S; S.miss = {}; S.lvl = Object.assign(S.lvl || {}, { rangoli: 1 + Math.floor(lv / 20) }); window.BI.go('play'); window.BI.go('game', 'rangoli'); }, lv); await p.click('[data-gmh="start"]'); await p.waitForSelector('.rg-board canvas', { timeout: 20000 }); await p.waitForTimeout(250); };
    const shot = w => p.screenshot({ path: `${out}/${n}-${w}.png` });
    for (const [lv, w] of [[40, 'show'], [15, 'mandana'], [3, 'kolam']]) { await open(lv); await shot(w); }
    await open(40); await p.click('[data-go="ready"]'); await p.waitForTimeout(80);
    await p.evaluate(() => { const R = document.querySelector('.rg-wrap').parentNode.__rangoli; Object.keys(R.pattern).forEach(k => { const d = document.querySelector('.rg-dot[data-k="' + k + '"]'); if (R.mine[k]) return; document.querySelector('.rg-sw[data-sw="' + (R.pattern[k] - 1) + '"]').click(); d.click(); }); });
    await shot('drawn'); await p.click('[data-go="check"]'); await p.waitForSelector('[data-go="next"]'); await p.waitForTimeout(200); await shot('whole');
    await open(24); await p.click('[data-go="ready"]'); await p.waitForTimeout(80); await p.click('.rg-dot[data-k="0,0"]'); await p.click('[data-go="check"]'); await p.waitForTimeout(400); await shot('checked');
    await ctx.close();
  }
}, { own: true });

let BASE = '';
(async () => {
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
  if (process.argv.includes('--serve')) { const sv = await serve(); console.log('stage on ' + sv.address().port); return; }
  const { chromium } = require('playwright');
  const server = await serve(), port = server.address().port;
  BASE = `http://127.0.0.1:${port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
  let pass = 0, fail = 0;
  for (const c of CHECKS) {
    if (only && c.id !== only) continue;
    const errs = [];
    try {
      if (c.own) await c.fn({ browser });
      else {
        const ctx = await browser.newContext({ viewport: c.vp || DESK, serviceWorkers: 'block' });
        const p = await ctx.newPage();
        p.on('pageerror', e => errs.push(e.message));
        if (c.seed != null) await p.addInitScript(seeded(c.seed));
        if (c.clock) await p.clock.install();
        await p.goto(BASE + '__stage.html');
        try { await c.fn({ p, ctx }); } finally { await ctx.close(); }
      }
      if (errs.length) throw new Error('page error: ' + errs[0]);
      console.log(`  ok   ${c.id.padEnd(9)} ${c.what}`); pass++;
    } catch (e) {
      console.log(`  FAIL ${c.id.padEnd(9)} ${c.what}\n         ${String(e.message).split('\n')[0]}`); fail++;
    }
  }
  await browser.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
