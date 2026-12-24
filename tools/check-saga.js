#!/usr/bin/env node
/* Bizzing India — the saga, Gattu aur Vismriti (games spec §2.2, G1–G5; docs/32).

     data      G4: no `kauris` field or reward field remains in data-saga.js; every chapter names
               its engine and an explicit scope { mode, set }; saga.js reaches the wallet only
               through the host's earn('answer') and earn('stop'), touches no storage itself, and
               draws no real map: a boundary is never a thing that is won
     gate      G5: the act is unsigned (review stays true) and the owner opened it before review
               (9 Oct 2026, the act's `open`): every child gets the card, map and chapters, each
               page saying ONCE, folded, that no reviewer has read it; without `open` it is
               tester-only again
     scope     G2: every chapter launches its engine from IND_GAMES with the chapter's opts as
               `scope`, plus level, band, answer, calm, reduced, a stage of its own, the game's own
               setup defaults, and a stop() that pays nothing (a spy on every engine call)
     frame     docs/34: #/saga and #/saga/<n> are stages: one frame, its ✕ to the place it came
               from, no rail or bar; the map, every line of every scene, the card before the round
               and both results fit five screens whole, nothing scrolling, nothing under 44 px or
               13 px, no name on the map over another
     journey   G1: Act 1 end to end with a perfect bot — on a desktop by mouse and keyboard, on a
               390 × 844 phone by touch — every place colours in, Back walks chapter → map, every
               action is on the screen, every tap target ≥ 44 px, nothing scrolls sideways
     colour    the reward is the before and after: every place is drawn twice, bare and with its
               people; the colour comes back from the middle outwards (measured on the pixels of a
               paused frame), the words wait for it, and the mist is gone when it is done
     still     under reduced motion and under Calm the place is simply in colour, at once, and
               nothing on the map or in a chapter moves
     read      "Read to me" is off until it is tapped, reads the line on the screen, is silent under
               the one mute, and stops when the child leaves
     pay       `stop` 5 once per chapter per child (a second telling pays no second stop; a second
               child is paid their own); `answer` 1 per first-try right, ≤ 10 a round, once per
               item a day; nothing for watching a scene
     random    G3: a guess-until-it-lights bot restores no chapter and earns nothing; a seeded
               random guesser is judged on first tries only — every round's verdict is exactly
               the 50% rule on its first answers; an engine that reports points, not answers,
               restores nothing; the mist thins (never past its cap) and the level drops, never
               below 1 — nobody loses anything
     real      the shipped engines mount inside a chapter and tear down cleanly (no page error)

   Each was watched to fail by breaking the thing it holds (see the commit that added it).
   Run:  CHROME=/opt/pw-browsers/chromium node tools/check-saga.js [--only journey] [--shots DIR]
*/
const fs = require('fs');
const path = require('path');
const http = require('http');
const { skipOnboarding } = require('./lib/onboard');

const APP = path.join(__dirname, '..', 'app');
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
  '.json':'application/json', '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml',
  '.woff2':'font/woff2', '.webmanifest':'application/manifest+json', '.ico':'image/x-icon',
  '.mp3':'audio/mpeg', '.webp':'image/webp' };
function serve() {
  const s = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(APP, p);
    if (!f.startsWith(APP) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404).end('no'); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => s.listen(0, '127.0.0.1', () => r(s)));
}

const DESK = { width: 1280, height: 860 }, PHONE = { width: 390, height: 844 };
const SHOTS = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const CHECKS = [];
const check = (id, what, fn, o) => CHECKS.push(Object.assign({ id, what, fn }, o || {}));
const shot = async (p, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, name + '.png') }); } };

/* ------------------------------------------------------------------ the stub engines
   Each replaces a chapter engine in IND_GAMES with a contract-shaped one: N items of four
   options, one answer() per item at its first attempt, a miss holds until the right one is
   tapped (a retry never reports again), and done({asked, firstTryRight}) after the last.
   `mode: 'points'` reports no answers and done({score: points, asked}) — an engine that has
   not learned the contract, scoring 100 a right the way the old Mela did. Every call is spied. */
async function stubEngines(p, o) {
  await p.evaluate(o => {
    window.__spy = [];
    const make = id => function (host, opts, done) {
      const st = opts.stage || {};
      window.__spy.push({ id, level: opts.level, band: opts.band, scope: JSON.parse(JSON.stringify(opts.scope)),
        answer: typeof opts.answer, calm: typeof opts.calm, reduced: typeof opts.reduced,
        stage: ['title', 'progress', 'show', 'room', 'onRoom', 'ask'].every(k => typeof st[k] === 'function'),
        setup: opts.setup === undefined ? null : JSON.parse(JSON.stringify(opts.setup)), again: Array.isArray(opts.again), stop: typeof opts.stop === 'function' ? opts.stop() : 'none',
        look: (host.closest('.gframe') || { getAttribute() {} }).getAttribute('data-look') });
      const N = o.n || 6, items = [];
      for (let k = 0; k < N; k++) items.push({ id: id + '-' + k, right: (k * 3 + 1) % 4 });
      let i = 0, tried = false, first = 0, pts = 0;
      const draw = () => {
        if (i >= N) { host.innerHTML = ''; done(o.mode === 'points' ? { win: true, score: pts, asked: N } : { win: first * 2 >= N, score: first, asked: N, firstTryRight: first }); return; }
        host.innerHTML = '<div class="stub" data-i="' + i + '" data-right="' + items[i].right + '"><p>Item ' + (i + 1) + '</p>' +
          [0, 1, 2, 3].map(k => '<button class="stub-opt" style="min-height:48px;display:block;width:100%;margin:6px 0" data-k="' + k + '">Option ' + (k + 1) + '</button>').join('') + '</div>';
      };
      const click = e => {
        const b = e.target.closest('.stub-opt');
        if (!b) return;
        const k = +b.dataset.k, it = items[i], ok = k === it.right;
        if (!tried && o.mode !== 'points') opts.answer({ id: it.id, right: ok, firstTry: true, skill: 'stub.' + id, objective: null, label: 'A name that is quite long ' + i, door: '#/play' });
        if (ok) { if (!tried) { first++; pts += 100; } else pts += 45; i++; tried = false; draw(); }
        else tried = true;
      };
      const key = e => { if (/^[1-4]$/.test(e.key) && host.isConnected) { const b = host.querySelector('.stub-opt[data-k="' + (+e.key - 1) + '"]'); if (b) { e.preventDefault(); b.click(); } } };
      host.addEventListener('click', click); document.addEventListener('keydown', key);
      draw();
      return () => { host.removeEventListener('click', click); document.removeEventListener('keydown', key); host.innerHTML = ''; };
    };
    (window.IND_SAGA.chapters).forEach(c => { const g = window.IND_GAMES.find(x => x.id === c.engine); if (g) g.engine = make(c.engine); });
  }, o || {});
}

/* ------------------------------------------------------------------ driving a chapter */
const T = async (p, sel, touch) => {
  const el = p.locator(sel).first();
  await el.waitFor({ state: 'visible', timeout: 8000 });
  if (touch) await el.tap(); else await el.click();
  await p.waitForTimeout(60);
};
/* everything a child must tap is on screen, above the tab bar if there is one, and at least 44 px */
async function reachable(p, sel, why) {
  const r = await p.evaluate(s => {
    const els = [...document.querySelectorAll(s)].filter(e => e.offsetParent !== null);
    const bar = document.querySelector('[data-bz=tabbar]'), br = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect() : null;
    const limit = br && br.height ? br.top : innerHeight;
    return els.map(e => { const b = e.getBoundingClientRect(); return { t: (e.textContent || '').trim().slice(0, 24), top: b.top, bottom: b.bottom, left: b.left, right: b.right, vw: innerWidth, w: b.width, h: b.height, limit }; });
  }, sel);
  if (!r.length) throw new Error(why + ': nothing matches ' + sel);
  r.forEach(b => {
    if (b.bottom > b.limit + 0.5 || b.top < 0 || b.left < -0.5 || b.right > b.vw + 0.5) throw new Error(`${why}: "${b.t}" is at ${Math.round(b.left)}–${Math.round(b.right)} × ${Math.round(b.top)}–${Math.round(b.bottom)}, off the screen (${b.vw} × ${Math.round(b.limit)})`);
    if (b.h < 43.5 || b.w < 43.5) throw new Error(`${why}: "${b.t}" is ${Math.round(b.w)}×${Math.round(b.h)}, under 44 px`);
  });
}
async function sideways(p, why) {
  const over = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth);
  if (over > 1) throw new Error(`${why}: the page scrolls sideways by ${over}px`);
}
/* one line, not two: how many notes a page carries that say it has not been read */
const notes = p => p.evaluate(() => [...document.querySelectorAll('#main .sg-draft, #main .gf-unchecked')].filter(e => e.offsetParent !== null).map(e => ({ tag: e.tagName, open: e.open, t: e.textContent, h: e.getBoundingClientRect().height })));
async function oneNote(p, why) {
  const n = await notes(p);
  if (n.length !== 1) throw new Error(`${why}: ${n.length} notes say the text is unchecked — there is one`);
  if (n[0].tag !== 'DETAILS' || n[0].open || n[0].h > 60) throw new Error(`${why}: the unchecked note is not a short folded line: ${JSON.stringify(n[0]).slice(0, 120)}`);
  if (!/Not yet checked by its reviewer/.test(n[0].t) || /Tester mode/.test(n[0].t)) throw new Error(`${why} does not tell a child it is unchecked: ${n[0].t.slice(0, 90)}`);
}
/* bot: 'perfect' | 'wrong' (every item wrong first, then right) | a function(i) → option */
async function playChapter(p, n, bot, o) {
  o = o || {};
  const touch = !!o.touch;
  /* in by the map, as a child comes: a new visit is a new telling */
  await p.evaluate(() => window.BI.go('saga')); await p.waitForSelector('#main .sg-map', { timeout: 15000 });
  await p.evaluate(n => window.BI.go('saga', n), n);
  await p.waitForSelector(`#sg-root[data-n="${n}"] .sg-act`, { timeout: 15000 });
  /* the scene: a line at a time (or the keyboard's arrow), then "Your turn" */
  for (let k = 0; k < 40; k++) {
    const ph = await p.evaluate(() => document.querySelector('#sg-root').dataset.phase);
    if (ph === 'ready') break;
    if (o.check) await reachable(p, '#sg-root .sg-act button, #sg-root .sg-act a', `chapter ${n} ${ph}`);
    if (o.keys && ph === 'scene') { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(40); continue; }
    if (o.full || o.check || ph !== 'scene') await T(p, '#sg-root .sg-act .sg-primary', touch);
    else await T(p, '#sg-root .sg-act [data-sg="ready"]', touch);
  }
  if (o.shots && n === 1) await shot(p, o.shots + '-ready');
  if (o.check) await reachable(p, '#sg-root .sg-act button', `chapter ${n} ready`);
  if (o.level) {
    if (o.keys) await p.keyboard.press(String(o.level));
    else { await T(p, '#sg-root [data-sg="lvl"]', touch); await T(p, `#sg-root [data-opt="${o.level}"]`, touch); }
    await p.waitForTimeout(80);
  }
  if (o.keys) { await p.focus('#sg-root [data-sg="begin"]'); await p.keyboard.press('Enter'); }
  else await T(p, '#sg-root [data-sg="begin"]', touch);
  await p.waitForSelector('#sg-root #gamehost .stub', { timeout: 8000 });
  /* the round */
  for (let k = 0; k < 60; k++) {
    const st = await p.evaluate(() => { const s = document.querySelector('#gamehost .stub'); return s ? { i: +s.dataset.i, right: +s.dataset.right } : null; });
    if (!st) break;
    if (o.shots && n === 2 && st.i === 1) await shot(p, o.shots + '-round');
    if (o.check && st.i === 0) await reachable(p, '#gamehost .stub-opt', `chapter ${n} round`);
    let pick = bot === 'perfect' ? st.right : bot === 'wrong' ? (st.right + 1) % 4 : bot(st);
    if (o.keys) await p.keyboard.press(String(pick + 1)); else await T(p, `#gamehost .stub-opt[data-k="${pick}"]`, touch);
    const still = await p.evaluate(i => { const s = document.querySelector('#gamehost .stub'); return s && +s.dataset.i === i; }, st.i);
    if (still) { if (o.keys) await p.keyboard.press(String(st.right + 1)); else await T(p, `#gamehost .stub-opt[data-k="${st.right}"]`, touch); }
  }
  await p.waitForSelector('#sg-root[data-phase="result"]', { timeout: 8000 });
  if (o.now) return null;
  await p.waitForFunction(() => !document.querySelector('.sg-hush'), null, { timeout: 5000 });
  await p.waitForTimeout(450);
  return p.evaluate(() => ({ won: !!document.querySelector('#sg-root .sg-result.won'), text: document.querySelector('#sg-root .sg-result').textContent.replace(/\s+/g, ' ') }));
}
/* how much colour is in the picture: the mean of (max − min) of the pixels each test picks */
async function chroma(p, tests) {
  const b64 = (await p.screenshot()).toString('base64');
  return p.evaluate(async ([b64, tests]) => {
    const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const k = im.width / innerWidth, d = g.getImageData(0, 0, im.width, im.height).data;
    return tests.map(t => { let s = 0, n = 0;
      for (let y = t.y0; y < t.y1; y += 7) for (let x = t.x0; x < t.x1; x += 7) {
        const q = Math.hypot(x - t.cx, y - t.cy); if (q < (t.min || 0) || q > (t.max || 1e9)) continue;
        const i = (Math.floor(y * k) * im.width + Math.floor(x * k)) * 4; s += Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]); n++; }
      return { mean: n ? Math.round(s / n) : -1, n }; });
  }, [b64, tests]);
}
const ledger = (p, who) => p.evaluate(w => {
  const o = JSON.parse(localStorage.getItem('bizzing.wallet') || '{"kids":{}}'), k = o.kids[w] || { ledger: [] };
  return k.ledger.filter(x => x.a === 'india').map(x => x.why);
}, who || 'asha');
const count = (xs, w) => xs.filter(x => x === w).length;
async function sagaReady(p) {
  await p.evaluate(() => window.BI.go('saga'));
  await p.waitForSelector('#sg-root .sg-map .sg-pin', { timeout: 20000 });
  await p.evaluate(() => window.IND_LOAD(['content', 'voice', 'map', 'bhasha']));
}

/* ================================================================== the checks */

check('data', 'G4: no kauris, no reward field; every chapter names its engine and an explicit scope; pay only through earn', async () => {
  const src = fs.readFileSync(path.join(APP, 'data-saga.js'), 'utf8');
  if (/kauri/i.test(src)) throw new Error('data-saga.js still mentions kauris — a second currency (games spec §1.2, G4)');
  global.window = {}; new Function('window', src)(global.window);
  const S = global.window.IND_SAGA, SC = global.window.IND_SAGA_SCRIPT; delete global.window;
  if (!S || !S.chapters || !S.chapters.length) throw new Error('IND_SAGA has no chapters');
  S.chapters.forEach(c => {
    if ('reward' in c) throw new Error(`chapter ${c.n} still has a reward field`);
    if (!c.engine || typeof c.engine !== 'string') throw new Error(`chapter ${c.n} names no engine`);
    if (!c.opts || typeof c.opts.mode !== 'string' || !Array.isArray(c.opts.set)) throw new Error(`chapter ${c.n}'s opts are not an explicit scope { mode, set }: ${JSON.stringify(c.opts)}`);
    if (!c.skill) throw new Error(`chapter ${c.n} does not say what it practises`);
    if (c.badge !== 'katha') throw new Error(`chapter ${c.n} is not badged katha`);
    const s = SC[c.script];
    if (!s || !s.intro.length || !s.win.length || !s.lose.length) throw new Error(`chapter ${c.n} has no scene, win or lose beats`);
    [].concat(s.intro, s.win, s.lose).forEach(b => { if (['gattu', 'mithu', 'vismriti'].indexOf(b[0]) < 0) throw new Error(`chapter ${c.n}: "${b[0]}" speaks — Act 1's cast is Gattu, Mithu and the mist`); });
  });
  S.chapters.forEach(c => { if (c.fallback === c.engine) throw new Error(`chapter ${c.n} falls back on itself`); });
  if (S.acts.some(a => a.badge !== 'katha')) throw new Error('an act is not badged katha');
  const ui = fs.readFileSync(path.join(APP, 'saga.js'), 'utf8');
  if (/kauri/i.test(ui)) throw new Error('saga.js mentions kauris');
  if (/localStorage|IND_WALLET|sessionStorage|indexedDB/.test(ui.replace(/\/\*[\s\S]*?\*\//g, ''))) throw new Error('saga.js reaches storage or the wallet directly — only the host\'s earn() and state() may');
  if (/IND_GEO|IND_MAP|#\/map|statehunt|d3\b/.test(ui)) throw new Error('saga.js reaches for a real map: the saga is an invented village, and no boundary is a thing that is won');
  const earns = [...ui.matchAll(/\bH\.earn\('([a-z]+)'/g)].map(m => m[1]);
  if (!earns.length || earns.some(e => e !== 'answer' && e !== 'stop')) throw new Error('saga.js earns something other than answer and stop: ' + earns.join(', '));
  if (/earn\((?!'answer'|'stop')/.test(ui.replace(/\/\*[\s\S]*?\*\//g, '').replace(/H\.earn/g, 'earn'))) throw new Error('saga.js calls earn() with a computed or other event');
});

check('gate', 'G5: unsigned, opened by the owner (9 Oct 2026) — every child gets the card, the map and the chapters, each page says no reviewer has read it; take `open` away and it is tester-only again', async ({ p, base, browser }) => {
  await p.evaluate(() => window.IND_LOAD(['games']));
  const g = await p.evaluate(() => { const x = (window.IND_GAMES || []).find(g => g.id === 'saga'); return x && { review: x.review, hide: x.hide, open: x.open, teaches: x.teaches, name: x.name, sub: x.sub, eng: typeof x.engine }; });
  if (!g) throw new Error('the saga registers no IND_GAMES card');
  /* the owner's decision is `open`, never a sign-off: review stays true */
  if (g.review !== true) throw new Error('owner-opened is not a sign-off: review must stay true until the act is signed');
  if (g.hide !== false || !g.open || g.open.by !== 'owner' || g.open.to !== 'everyone' || !g.open.on || !g.open.why) throw new Error('the saga is not owner-opened: ' + JSON.stringify(g));
  if (g.teaches !== true || g.eng !== 'function' || !/Gattu aur Vismriti/.test(g.name) || !g.sub) throw new Error('the card is not the flagship\'s: ' + JSON.stringify(g));
  await p.evaluate(() => window.BI.go('play')); await p.waitForTimeout(500);
  if (!(await p.$('#main [data-id="saga"]'))) throw new Error('the Play hub does not offer the owner-opened saga');
  await p.evaluate(() => window.BI.go('saga')); await p.waitForTimeout(500);
  const open = await p.evaluate(() => ({ hold: !!document.querySelector('#main .sg-hold'), map: !!document.querySelector('#main .sg-map') }));
  if (open.hold || !open.map) throw new Error('#/saga outside tester mode: ' + JSON.stringify(open));
  await oneNote(p, '#/saga');
  await p.evaluate(() => window.BI.go('saga', 1)); await p.waitForTimeout(300);
  if (!(await p.$('#sg-root[data-n="1"]'))) throw new Error('#/saga/1 does not open its chapter for every child');
  await oneNote(p, 'the scene of chapter 1');
  /* and before a round whose own words nobody has checked either, the one note says that too */
  await p.evaluate(() => { window.BI.S.saga = { done: { 1: 'x', 2: 'x', 3: 'x', 4: 'x' } }; });
  for (const n of [1, 3, 4]) {
    await p.evaluate(() => window.BI.go('saga')); await p.waitForTimeout(200);
    await p.evaluate(n => window.BI.go('saga', n), n); await p.waitForSelector(`#sg-root[data-n="${n}"] [data-sg="ready"]`);
    await p.click('#sg-root [data-sg="ready"]'); await p.waitForSelector('#sg-root[data-phase="ready"]');
    await oneNote(p, `chapter ${n}, before its round`);
    const g = await p.evaluate(n => { const x = window.IND_GAMES.find(g => g.id === window.IND_SAGA_UI.engineOf(n)); return { name: x.name, un: !!(x.review && x.open) }; }, n);
    const said = (await notes(p))[0].t.indexOf(g.name) >= 0;
    if (said !== g.un) throw new Error(`chapter ${n}: ${g.name} is ${g.un ? 'unchecked and the note does not say so' : 'not under review, and the note says it is'}`);
  }
  await p.evaluate(() => { window.BI.S.saga = {}; });
  /* the gate itself still works: without the owner's `open`, the unsigned act is tester-only */
  await p.evaluate(() => { const a = window.IND_SAGA.acts[0]; window.__sgopen = a.open; delete a.open; });
  try {
    const shut = await p.evaluate(() => { const x = window.IND_GAMES.find(g => g.id === 'saga'); return { hide: x.hide, open: x.open }; });
    if (shut.hide !== true || shut.open) throw new Error('without `open` the saga card is still offered: ' + JSON.stringify(shut));
    await p.evaluate(() => window.BI.go('play')); await p.waitForTimeout(400);
    if (await p.$('#main [data-id="saga"]')) throw new Error('without `open` the Play hub offers the unsigned saga');
    await p.evaluate(() => window.BI.go('saga')); await p.waitForTimeout(400);
    const hold = await p.evaluate(() => ({ hold: !!document.querySelector('#main .sg-hold'), map: !!document.querySelector('#main .sg-map'), door: !!document.querySelector('#main .sg-hold [data-act="go"]') }));
    if (!hold.hold || hold.map || !hold.door) throw new Error('#/saga without `open`: ' + JSON.stringify(hold));
  } finally { await p.evaluate(() => { window.IND_SAGA.acts[0].open = window.__sgopen; }); }
  /* tester mode: the same device with ?tester=1 */
  await p.goto(base + '?tester=1', { waitUntil: 'networkidle' }); await p.waitForTimeout(300);
  await p.evaluate(() => window.IND_LOAD(['games']));
  const t = await p.evaluate(() => { const x = window.IND_GAMES.find(g => g.id === 'saga'); return { review: x.review, hide: x.hide }; });
  if (t.hide !== false) throw new Error('in tester mode the saga card is still hidden');
  if (t.review !== true) throw new Error('tester mode is not a sign-off: review must stay true until the act is signed');
  await p.evaluate(() => window.BI.go('play')); await p.waitForTimeout(500);
  if (!(await p.$('#main [data-id="saga"]'))) throw new Error('the Play hub does not offer the saga in tester mode');
  /* the card opens the saga map inside the game frame, and its places are routes */
  await p.click('#main [data-id="saga"]'); await p.waitForTimeout(600);
  /* a teaching card with levels opens on the host's level chip (games spec §1.3): Start it. The
     host no longer folds its how-to under a finger (it waits for the release), so the tap on a
     place lands where it was aimed without waiting for the fold. */
  if (await p.$('#gamehost [data-gmh="start"]')) { await p.click('#gamehost [data-gmh="start"]'); await p.waitForTimeout(600); }
  const inhost = await p.evaluate(() => ({ map: !!document.querySelector('#gamehost .sg-map'), links: [...document.querySelectorAll('#gamehost .sg-pin[href]')].map(a => a.getAttribute('href')) }));
  if ((await p.evaluate(() => [...document.querySelectorAll('#gframe .sg-draft, #gframe .gf-unchecked')].filter(e => e.offsetParent !== null).length)) !== 1) throw new Error('the card\'s map does not carry exactly one unchecked note');
  if (!inhost.map || inhost.links.indexOf('#/saga/1') < 0) throw new Error('the Play card does not open the saga map: ' + JSON.stringify(inhost));
  await p.click('#gamehost .sg-pin[href="#/saga/1"]'); await p.waitForTimeout(500);
  const h = await p.evaluate(() => location.hash);
  if (h !== '#/saga/1' || !(await p.$('#sg-root[data-n="1"]'))) throw new Error('a place on the card\'s map does not open its chapter: ' + h);
  await p.goBack(); await p.waitForTimeout(500);
  if (!(await p.evaluate(() => /^#\/game\/saga/.test(location.hash)))) throw new Error('Back from a chapter did not return to the card');
});

check('scope', 'G2: every chapter launches its engine with its own opts as scope, and level, band, answer, calm, reduced', async ({ p }) => {
  await sagaReady(p); await stubEngines(p);
  /* a game that asks something before it starts is not asked in a chapter: it plays by its defaults */
  await p.evaluate(() => window.IND_SAGA.chapters.forEach(c => { const g = window.IND_GAMES.find(x => x.id === c.engine);
    if (!g.setup) g.setup = [{ id: 'q1', ask: 'Which?', options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], def: 'b' }, { id: 'q2', ask: 'How long?', options: [{ id: 'short', label: 'Short' }, { id: 'full', label: 'Full' }] }]; }));
  const S = await p.evaluate(() => window.IND_SAGA.chapters.map(c => ({ n: c.n, engine: c.engine, opts: c.opts })));
  for (const c of S) {
    await p.evaluate(() => { window.__spy = []; });
    const r = await playChapter(p, c.n, 'perfect', { level: 1 + (c.n % 5) });
    if (!r.won) throw new Error(`a perfect round did not restore chapter ${c.n}`);
    const spy = await p.evaluate(() => window.__spy);
    if (spy.length !== 1) throw new Error(`chapter ${c.n} called ${spy.length} engines`);
    const s = spy[0];
    if (s.id !== c.engine) throw new Error(`chapter ${c.n} launched ${s.id}, not ${c.engine}`);
    if (JSON.stringify(s.scope) !== JSON.stringify(c.opts)) throw new Error(`chapter ${c.n}'s scope was ${JSON.stringify(s.scope)}, not its opts ${JSON.stringify(c.opts)}`);
    if (s.level !== 1 + (c.n % 5)) throw new Error(`chapter ${c.n} played at level ${s.level}, not the chosen ${1 + (c.n % 5)}`);
    if (['4-7', '8-10', '11-12'].indexOf(s.band) < 0 || s.answer !== 'function' || s.calm !== 'boolean' || s.reduced !== 'boolean')
      throw new Error(`chapter ${c.n}'s opts break the contract: ${JSON.stringify(s)}`);
    /* the stage's half of the contract (docs/34): a stage, the game's own answers to its own questions, and
       a stop() that says no — a chapter's five coins are paid by the saga, once */
    const want = await p.evaluate(id => { const g = window.IND_GAMES.find(x => x.id === id), q = (typeof g.setup === 'function' ? g.setup() : g.setup) || [], o = {}; q.forEach(x => { o[x.id] = x.def || x.options[0].id; }); return { o, look: window.IND_STAGE.key(id) }; }, c.engine);
    if (!s.stage) throw new Error(`chapter ${c.n} gave ${c.engine} no stage`);
    if (JSON.stringify(s.setup) !== JSON.stringify(want.o)) throw new Error(`chapter ${c.n} gave ${c.engine} setup ${JSON.stringify(s.setup)}, not its defaults ${JSON.stringify(want.o)}`);
    if (!s.again) throw new Error(`chapter ${c.n} gave no list of what to ask again`);
    if (s.stop !== false) throw new Error(`chapter ${c.n}'s stop() answered ${s.stop}: a round inside the saga pays no stop of its own`);
    if (s.look !== want.look) throw new Error(`chapter ${c.n}'s round wears "${s.look}", not ${c.engine}'s own colours`);
  }
});

check('journey', 'G1: Act 1 end to end — desktop by mouse and keys, phone by touch; colour returns; Back; the fold; 44 px', async ({ p, base, browser }) => {
  for (const vp of [DESK, PHONE]) {
    const phone = vp === PHONE;
    const ctx = await browser.newContext({ viewport: vp, serviceWorkers: 'block', isMobile: phone, hasTouch: phone });
    const q = await ctx.newPage(); const errs = []; q.on('pageerror', e => errs.push(e.message));
    await q.goto(base + '?tester=1', { waitUntil: 'networkidle' }); await skipOnboarding(q); await q.waitForTimeout(300);
    await sagaReady(q); await stubEngines(q);
    const tag = phone ? 'phone' : 'desk';
    await shot(q, tag + '-map-0');
    if (phone) { await reachable(q, '#main .sg-pin:not(.locked), #main .sg-go', 'the phone map'); await sideways(q, 'the phone map'); }
    const n = await q.evaluate(() => window.IND_SAGA.chapters.length);
    for (let k = 1; k <= n; k++) {
      /* a locked place says how it opens, and opens nothing */
      if (k < n) {
        const lk = await q.evaluate(k => !!document.querySelector(`#main .sg-pin.locked[data-n="${k + 1}"]`), k);
        if (!lk && k === 1) throw new Error('chapter 2 is open before chapter 1 is remembered');
      }
      /* the scene: a panel at a time, 🪔 on it */
      await q.evaluate(k => window.BI.go('saga', k), k); await q.waitForSelector(`#sg-root[data-n="${k}"]`);
      const badge = () => q.evaluate(() => { const b = document.querySelector('#sg-root .badge.katha'), r = b && b.getBoundingClientRect(); return b && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight ? b.textContent : ''; });
      if (!/🪔/.test(await badge())) throw new Error(`chapter ${k}'s scene carries no 🪔 Katha badge`);
      if (k === 1) await shot(q, tag + '-scene');
      const r = await playChapter(q, k, 'perfect', { touch: phone, keys: !phone && k === 2, check: phone, shots: tag, level: 2 });
      if (!r.won) throw new Error(`${tag}: a perfect round did not restore chapter ${k}: ${r.text.slice(0, 120)}`);
      if (phone) { await reachable(q, '#sg-root .sg-act button', `chapter ${k} result`); await sideways(q, `chapter ${k} result`); }
      if (!/🪔/.test(await badge())) throw new Error(`chapter ${k}'s result has no 🪔 badge`);
      if (k === 1) { await q.waitForTimeout(500); await shot(q, tag + '-restored'); }
      /* Back walks to the map */
      if (k === 1) {
        await q.evaluate(() => window.BI.go('saga')); await q.waitForSelector('#main .sg-map');
        await q.evaluate(() => window.BI.go('saga', 2)); await q.waitForSelector('#sg-root[data-n="2"]');
        await q.goBack(); await q.waitForTimeout(400);
        const w = await q.evaluate(() => ({ h: location.hash, map: !!document.querySelector('#main .sg-map') }));
        if (w.h !== '#/saga' || !w.map) throw new Error('Back from a chapter did not walk to the saga map: ' + JSON.stringify(w));
      }
    }
    await q.evaluate(() => window.BI.go('saga')); await q.waitForSelector('#main .sg-map');
    /* the last place lifts as the child arrives: drawn grey, then its colour comes back */
    const at0 = await q.evaluate(() => ({ r: +document.querySelector('#main [data-hole="5"]').getAttribute('r'), fog: !!document.querySelector('#main .sg-fog[data-fog="5"]:not(.gone)') }));
    if (at0.r > 5 || !at0.fog) throw new Error(`${tag}: the place just told was already in colour — the child never sees it come back`);
    await q.waitForFunction(() => { const f = document.querySelector('#main .sg-foot'); return f && !f.classList.contains('late') && !document.querySelector('#main .sg-fog:not(.gone)'); }, null, { timeout: 8000 }).catch(() => {});
    await q.waitForTimeout(1700);
    const m = await q.evaluate(() => { const map = document.querySelector('#main .sg-map'), big = Math.max(0, ...[...map.querySelectorAll('[data-hole]')].map(c => +c.getAttribute('r')));
      return { fog: [...map.querySelectorAll('.sg-fog')].filter(f => getComputedStyle(f).opacity !== '0').length, done: map.querySelectorAll('.sg-pin.done').length,
        all: big >= Math.hypot(map.clientWidth, map.clientHeight) || !map.querySelector('[clip-path]'), whole: !!document.querySelector('#main .sg-whole') }; });
    if (m.fog || !m.all || m.done !== n || !m.whole) throw new Error(`${tag}: after the act the map still has mist: ${JSON.stringify(m)}`);
    await shot(q, tag + '-map-done');
    if (phone) { await reachable(q, '#main .sg-pin', 'the told map'); await sideways(q, 'the told map'); }
    /* night: the words stay readable */
    await q.evaluate(() => { window.BI.Store.saveDevice('night', true); window.BI.Store.saveDevice('theme', 'dark'); });
    await q.reload({ waitUntil: 'networkidle' }); await q.waitForTimeout(300);
    await q.evaluate(() => window.BI.go('saga', 3));
    await q.waitForSelector('#sg-root[data-n="3"]', { timeout: 20000 });
    if (!(await q.evaluate(() => document.documentElement.getAttribute('data-mode') === 'night'))) throw new Error('could not switch the app to night');
    const c = await q.evaluate(() => { const e = document.querySelector('#sg-root .sg-line') || document.querySelector('#sg-root .sg-sub');
      const s = getComputedStyle(e), bg = getComputedStyle(e.closest('.sg-card')); return { fg: s.color, bg: bg.backgroundColor + ' ' + bg.backgroundImage }; });
    await shot(q, tag + '-night');
    const lum = rgb => { const v = rgb.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
    const bgs = (c.bg.match(/rgba?\([^)]+\)/g) || []).filter(x => !/,\s*0\)$/.test(x));
    bgs.forEach(b => { const L1 = lum(c.fg), L2 = lum(b), ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
      if (ratio < 4.5) throw new Error(`${tag} night: panel text ${c.fg} on ${b} is ${ratio.toFixed(2)}:1`); });
    if (errs.length) throw new Error(`${tag}: page error: ${errs[0]}`);
    await ctx.close();
  }
}, { timeout: 240000 });

check('pay', 'stop 5 once per chapter per child; answer 1 per first-try right, ≤ 10 a round, once per item a day; nothing for a scene', async ({ p }) => {
  await sagaReady(p); await stubEngines(p, { n: 14 });
  const L0 = await ledger(p);
  /* reading the scene and leaving pays nothing */
  await p.evaluate(() => window.BI.go('saga', 1)); await p.waitForSelector('#sg-root[data-n="1"]');
  for (let k = 0; k < 40; k++) { const nx = await p.$('#sg-root [data-sg="next"]'); if (!nx) break; await nx.click(); await p.waitForTimeout(40); }
  if ((await ledger(p)).length !== L0.length) throw new Error('reading a scene paid coins');
  if (!(await p.$('#sg-root .sg-act [data-sg="ready"].sg-primary'))) throw new Error('the scene never reached its last line');
  /* a perfect 14-item round: 10 answer coins (the round's cap) and one stop */
  await playChapter(p, 1, 'perfect');
  let L = await ledger(p);
  const a1 = count(L, 'answer') - count(L0, 'answer'), s1 = count(L, 'stop') - count(L0, 'stop');
  if (a1 !== 10) throw new Error(`a 14-right round paid ${a1} answer coins, not the round's cap of 10`);
  if (s1 !== 1) throw new Error(`restoring chapter 1 paid ${s1} stops, not 1`);
  if (L.some(w => w !== 'answer' && w !== 'stop')) throw new Error('the saga paid an event other than answer and stop: ' + L.join(','));
  /* telling it again: the place is already remembered (no stop); of the 14 items, the 10 paid
     today pay nothing more, and only the 4 the cap held back are paid now — then nothing at all */
  await playChapter(p, 1, 'perfect');
  const L2 = await ledger(p);
  if (count(L2, 'stop') !== count(L, 'stop')) throw new Error('a second telling of a remembered chapter paid stop again');
  if (count(L2, 'answer') - count(L, 'answer') !== 4) throw new Error(`the second telling paid ${count(L2, 'answer') - count(L, 'answer')} answers, not the 4 items never paid today`);
  await playChapter(p, 1, 'perfect');
  const L3 = await ledger(p);
  if (count(L3, 'answer') !== count(L2, 'answer') || count(L3, 'stop') !== count(L2, 'stop')) throw new Error('the same items paid twice in a day');
  /* a second child is paid their own stop for the same chapter: their record is their own */
  await p.evaluate(() => { const S = window.BI.S; window.__mine = JSON.stringify(S.saga); S.saga = {}; S.name = 'Ravi'; });
  await playChapter(p, 1, 'perfect');
  const Lr = await ledger(p, 'ravi');
  if (count(Lr, 'stop') !== 1) throw new Error(`a second child restoring chapter 1 was paid ${count(Lr, 'stop')} stops`);
  if (count(await ledger(p), 'stop') !== count(L, 'stop')) throw new Error('the second child\'s restore paid the first child');
});

check('random', 'G3: guessing restores nothing — first tries only, the 50% rule exactly, points are not answers; the mist thins, the level drops, nothing is lost', async ({ p }) => {
  await sagaReady(p); await stubEngines(p, { n: 10 });
  const n = await p.evaluate(() => window.IND_SAGA.chapters.length);
  /* a fresh record at level 3, so the level rule has room to step down */
  await p.evaluate(() => { const S = window.BI.S; S.saga = { lvl: 3 }; });
  const L0 = await ledger(p);
  /* 1 · the guess-until-it-lights bot (the old frame counted every one of these as right) */
  for (let t = 0; t < 4; t++) {
    const r = await playChapter(p, 1, 'wrong');
    if (r.won) throw new Error('a bot that was wrong on every first try restored chapter 1');
  }
  const s = await p.evaluate(() => window.BI.S.saga);
  if (s.done && s.done[1]) throw new Error('chapter 1 was marked remembered');
  if (s.thin[1] !== 3) throw new Error(`four tellings thinned the mist to ${s.thin[1]}, not its cap of 3`);
  if (s.lvl !== 1) throw new Error(`the level is ${s.lvl} after four misses from 3 — it should step down to 1 and stop`);
  const L1 = await ledger(p);
  if (L1.length !== L0.length) throw new Error('the wrong bot earned coins: ' + L1.slice(L0.length).join(','));
  /* 2 · a seeded random guesser: each verdict is exactly the rule on its first answers */
  let seed = 20261009; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  let restores = 0, rounds = 0;
  for (let k = 1; k <= n; k++) {
    if (k > 1) await p.evaluate(k => { const s = window.BI.S.saga; s.done[k - 1] = s.done[k - 1] || 'test'; }, k);
    for (let t = 0; t < 2; t++) {
      let firsts = 0, asked = 0;
      const r = await playChapter(p, k, st => { const pick = Math.floor(rnd() * 4); asked++; if (pick === st.right) firsts++; return pick; });
      rounds++;
      const rule = asked >= 3 && firsts / asked >= 0.5;
      if (r.won !== rule) throw new Error(`chapter ${k}: ${firsts}/${asked} first tries, and the round was ${r.won ? '' : 'not '}restored`);
      if (!new RegExp('\\b' + firsts + ' of ' + asked + '\\b').test(r.text)) throw new Error(`chapter ${k}: the result does not say ${firsts} of ${asked}: ${r.text.slice(0, 100)}`);
      if (r.won) restores++;
    }
  }
  console.log(`         random guesser: ${restores} of ${rounds} rounds reached 50% on first tries by luck`);
  /* 3 · an engine that reports points, not answers: never mistaken for rights */
  await p.evaluate(() => { window.BI.S.saga = { lvl: 1 }; });
  await stubEngines(p, { n: 6, mode: 'points' });
  const r3 = await playChapter(p, 1, 'perfect');
  if (r3.won) throw new Error('an engine reporting 600 points over 6 items restored a chapter — points are not first-try rights');
  if (!/could not tell/.test(r3.text)) throw new Error('a round with no answers did not say it could not tell: ' + r3.text.slice(0, 120));
});

check('frame', 'docs/34: the map and a chapter are stages — one frame, a ✕, no rail; every line of every scene, the card before the round and both results fit five screens whole', async ({ base, browser }) => {
  const SIZES = [[390, 844], [360, 640], [820, 1180], [1280, 800], [844, 390]];
  for (const [w, h] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', isMobile: w < 900, hasTouch: w < 900, reducedMotion: 'reduce' });
    const q = await ctx.newPage(); const errs = []; q.on('pageerror', e => errs.push(e.message));
    await q.goto(base, { waitUntil: 'networkidle' }); await skipOnboarding(q); await q.waitForTimeout(200);
    await sagaReady(q); await stubEngines(q);
    const whole = async why => {
      const m = await q.evaluate(() => {
        const fr = document.querySelector('#main .gframe'), b = fr && fr.querySelector('.gx-body'), st = b && b.querySelector('.sg-map, .sg-stage'), out = [];
        if (!fr) return { bad: ['no frame'] };
        if (!fr.classList.contains('gx') || fr.getAttribute('data-look') !== 'saga') out.push('the frame does not wear the saga');
        const x = fr.querySelector('.gf-back'), xr = x && x.getBoundingClientRect();
        if (!x || xr.width < 43.5 || xr.height < 43.5 || xr.top < 0 || xr.left < 0) out.push('no ✕ of 44 px at the top');
        document.querySelectorAll('[data-bz=rail],[data-bz=tabbar]').forEach(e => { if (e.offsetParent !== null && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height) out.push('the app’s bar shows'); });
        const de = document.documentElement;
        if (de.scrollHeight > innerHeight + 1) out.push('the page scrolls by ' + (de.scrollHeight - innerHeight));
        if (de.scrollWidth > innerWidth + 1) out.push('it scrolls sideways by ' + (de.scrollWidth - innerWidth));
        if (b.scrollHeight > b.clientHeight + 1) out.push('the stage scrolls by ' + (b.scrollHeight - b.clientHeight));
        const s = st && st.getBoundingClientRect();
        if (!s || s.left > 0.5 || s.right < innerWidth - 0.5 || s.bottom < innerHeight - 1.5) out.push('the picture does not fill the stage: ' + (s && [s.left, s.right, s.bottom].map(Math.round)));
        fr.querySelectorAll('button,a,summary').forEach(e => { if (e.offsetParent === null) return; const r = e.getBoundingClientRect(), t = (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 22);
          if (r.width < 43.5 || r.height < 43.5) out.push('"' + t + '" is ' + Math.round(r.width) + '×' + Math.round(r.height));
          if (r.left < -0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5) out.push('"' + t + '" is off the screen');
          if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'visible' && !e.matches('.sg-pin')) out.push('"' + t + '" spills'); });
        const w = document.createTreeWalker(fr, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) { const n = w.currentNode, p = n.parentElement; if (!n.data.trim() || !p || p.closest('svg,.sg-sr') || p.offsetParent === null) continue; const f = parseFloat(getComputedStyle(p).fontSize); if (f && f < 13) out.push('"' + n.data.trim().slice(0, 20) + '" is ' + f + 'px'); }
        fr.querySelectorAll('.sg-met li').forEach(e => { const t = e.querySelector('span'); if (!t || t.getBoundingClientRect().width < 60) out.push('a name to look at again is squeezed to nothing'); });
        const card = fr.querySelector('.sg-card'), over = fr.querySelector('.sg-tools'), ttl = fr.querySelector('.sg-title');
        if (card) { const c = card.getBoundingClientRect(); [over, ttl].forEach(e => { if (!e || e.offsetParent === null) return; const r = e.getBoundingClientRect(); if (r.height && r.bottom > c.top + 0.5 && r.right > c.left + 0.5 && r.left < c.right) out.push('the words sit under ' + e.className); }); if (c.bottom > innerHeight) out.push('the words run off the screen'); }
        const labs = [...fr.querySelectorAll('.sg-pinlab,.sg-foot > *,.sg-note summary')].map(e => ({ t: e.textContent.trim().slice(0, 20), r: e.getBoundingClientRect() }));
        labs.forEach((a, i) => { if (a.r.left < 0 || a.r.right > innerWidth || a.r.bottom > innerHeight) out.push('"' + a.t + '" is off the map'); labs.slice(i + 1).forEach(b => { if (a.r.left < b.r.right - 1 && b.r.left < a.r.right - 1 && a.r.top < b.r.bottom - 1 && b.r.top < a.r.bottom - 1) out.push('"' + a.t + '" and "' + b.t + '" overlap'); }); });
        return { bad: out };
      });
      if (m.bad.length) throw new Error(`${w}×${h}, ${why}: ${m.bad.slice(0, 3).join('; ')}`);
    };
    const go = async (n, S) => { if (S) await q.evaluate(S => { window.BI.S.saga = S; }, S); await q.evaluate(() => window.BI.go('play')); await q.evaluate(n => n ? window.BI.go('saga', n) : window.BI.go('saga'), n); await q.waitForSelector(n ? `#sg-root[data-n="${n}"] .gx-body > *` : '#main .sg-map .sg-pin'); await q.waitForTimeout(120); };
    await go(0, {}); await whole('the map');
    await go(0, { done: { 1: 'x', 2: 'x' } }); await whole('the map, two places told');
    await go(0, { done: { 1: 'x', 2: 'x', 3: 'x', 4: 'x', 5: 'x' } }); await whole('the whole map');
    /* the ✕ of a chapter is the map, and the ✕ of the map is Play */
    await go(1, {});
    await q.click('#sg-root .gf-back'); await q.waitForTimeout(200);
    if (!(await q.$('#main .sg-map')) || (await q.evaluate(() => location.hash)) !== '#/saga') throw new Error('a chapter’s ✕ did not go to the map');
    await q.click('#sg-root .gf-back'); await q.waitForTimeout(300);
    if (!/^#\/play/.test(await q.evaluate(() => location.hash))) throw new Error('the map’s ✕ did not go to Play');
    if (await q.evaluate(() => document.documentElement.hasAttribute('data-stage'))) throw new Error('the stage was left standing behind Play');
    /* a place still deep in the mist, reached by its link */
    await go(3, {});
    const deep = await q.evaluate(() => ({ t: document.querySelector('#sg-root .gx-body').innerText, a: (document.querySelector('#sg-root .sg-act a') || {}).hash }));
    await whole('a place still deep in the mist');
    if (!/deep in the mist/.test(deep.t) || deep.a !== '#/saga/1') throw new Error('a locked place does not say how it opens, or does not lead to the place that is: ' + JSON.stringify(deep));
    /* every line of every scene, and of every ending */
    const n = await q.evaluate(() => window.IND_SAGA.chapters.length);
    for (let c = 1; c <= n; c++) {
      const done = {}; for (let i = 1; i < c; i++) done[i] = 'x';
      await go(c, { done });
      for (let k = 0; ; k++) { await whole(`chapter ${c}, line ${k + 1}`); if (!(await q.$('#sg-root [data-sg="next"]'))) break; if (k > 40) throw new Error('a scene without an end'); await q.evaluate(() => document.querySelector('#sg-root [data-sg="next"]').click()); await q.waitForTimeout(16); }
      await q.evaluate(() => document.querySelector('#sg-root [data-sg="ready"]').click()); await q.waitForTimeout(40);
      await whole(`chapter ${c}, before its round`);
      done[c] = 'x'; await go(c, { done }); await whole(`chapter ${c}, remembered`);
    }
    await q.evaluate(() => { window.BI.S.saga = { lvl: 3 }; });
    await playChapter(q, 1, 'wrong'); await whole('a round that did not lift the mist');
    if (w === 390) await shot(q, 'phone-again');
    await playChapter(q, 1, 'perfect'); await whole('the colour back');
    await q.click('#sg-root [data-sg="after"]'); await q.waitForTimeout(60);
    for (let k = 0; ; k++) { await whole(`chapter 1, its last lines, ${k + 1}`); if (!(await q.$('#sg-root [data-sg="next"]'))) break; await q.click('#sg-root [data-sg="next"]'); }
    if (errs.length) throw new Error(`${w}×${h}: page error: ${errs[0]}`);
    await ctx.close();
  }
}, { timeout: 240000 });

check('colour', 'the before and after of a place: bare, then its people; the colour comes back from the middle outwards, the words wait for it, the mist is gone', async ({ p }) => {
  await sagaReady(p); await stubEngines(p);
  const n = await p.evaluate(() => window.IND_SAGA.chapters.length);
  for (let c = 1; c <= n; c++) {
    /* before: the place is there, under its mist, with no colour in it */
    await p.evaluate(c => { const d = {}; for (let i = 1; i < c; i++) d[i] = 'x'; window.BI.S.saga = { done: d }; window.BI.go('saga'); }, c); await p.waitForSelector('#main .sg-map');
    await p.evaluate(c => window.BI.go('saga', c), c); await p.waitForSelector(`#sg-root[data-n="${c}"] .sg-pic svg`);
    const b = await p.evaluate(() => ({ col: !!document.querySelector('.sg-pic .sg-colour'), fog: document.querySelectorAll('.sg-pic .sg-puff').length, live: document.querySelectorAll('.sg-pic .sg-live').length, r: document.querySelector('.sg-stage').getBoundingClientRect().toJSON() }));
    if (b.col || !b.fog) throw new Error(`chapter ${c}, before: ${JSON.stringify(b)}`);
    await p.evaluate(() => { document.querySelectorAll('.sg-over,.sg-say').forEach(e => { e.style.visibility = 'hidden'; }); });
    const box = { x0: 4, x1: b.r.right - 4, y0: b.r.top + 4, y1: b.r.bottom - 4 };
    const dull = (await chroma(p, [Object.assign({ cx: 0, cy: 0 }, box)]))[0].mean;
    await p.evaluate(() => { document.querySelectorAll('.sg-over,.sg-say').forEach(e => { e.style.visibility = ''; }); });
    /* the moment: hold the picture when the circle is part way out, and look at it */
    await playChapter(p, c, 'perfect', { now: true });
    const mid = await p.waitForFunction(() => {
      const e = document.querySelector('.sg-pic .sg-colour'), m = e && /circle\(([\d.]+)px at ([\d.]+)px ([\d.]+)px\)/.exec(getComputedStyle(e).clipPath);
      if (!m || +m[1] < 170 || +m[1] > 420) return null;
      document.getAnimations().forEach(a => a.pause());
      const hush = document.querySelector('.sg-stage').classList.contains('sg-hush');
      return { r: +m[1], cx: +m[2], cy: +m[3], hush };
    }, null, { timeout: 5000, polling: 'raf' }).then(h => h.jsonValue()).catch(() => null);
    if (!mid) throw new Error(`chapter ${c}: the colour did not come back as a widening circle`);
    if (!mid.hush) throw new Error(`chapter ${c}: the words cover the place while its colour comes back`);
    const vw = 1280, at = { cx: mid.cx, cy: mid.cy + b.r.top };
    if (Math.abs(mid.cx - vw / 2) > vw * 0.15) throw new Error(`chapter ${c}: the colour starts at ${mid.cx}, not from the middle`);
    const [inn, out] = await chroma(p, [Object.assign({ max: mid.r * 0.9 }, at, box), Object.assign({ min: mid.r * 1.12 }, at, box)]);
    if (c === 1) await shot(p, 'desk-colour-mid');
    if (inn.n < 60 || out.n < 60) throw new Error(`chapter ${c}: nothing to measure (${inn.n}, ${out.n})`);
    if (inn.mean < 48 || out.mean > dull + 12 || inn.mean < out.mean * 2) throw new Error(`chapter ${c}, half way: colour ${inn.mean} inside the circle and ${out.mean} outside it (the grey place was ${dull})`);
    await p.evaluate(() => document.getAnimations().forEach(a => a.play()));
    await p.waitForSelector('.sg-stage[data-lit="1"]:not(.sg-hush)', { timeout: 6000 });
    await p.waitForTimeout(900);
    const a = await p.evaluate(() => { const live = [...document.querySelectorAll('.sg-pic .sg-live')]; return { live: live.length, seen: live.filter(e => +getComputedStyle(e).opacity > 0.3 && e.getBoundingClientRect().width > 3).length, mist: !!document.querySelector('.sg-pic .sg-mist'), clip: getComputedStyle(document.querySelector('.sg-colour')).clipPath }; });
    await p.evaluate(() => { document.querySelectorAll('.sg-over,.sg-say').forEach(e => { e.style.visibility = 'hidden'; }); });
    const full = (await chroma(p, [Object.assign({ cx: 0, cy: 0 }, box)]))[0].mean;
    if (a.live < b.live + 6 || a.seen !== a.live) throw new Error(`chapter ${c}, after: ${a.seen} of ${a.live} people and things have arrived`);
    if (a.mist || a.clip !== 'none') throw new Error(`chapter ${c}, after: the mist or the circle is still there: ${JSON.stringify(a)}`);
    if (full < dull + 30) throw new Error(`chapter ${c}, after: colour ${full} against ${dull} before — not a before and after`);
  }
}, { timeout: 200000 });

check('still', 'reduced motion and Calm: the place is in colour at once and nothing on the map or in a chapter moves', async ({ base, browser }) => {
  for (const mode of ['reduced', 'calm']) {
    const ctx = await browser.newContext({ viewport: PHONE, serviceWorkers: 'block', reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference' });
    const q = await ctx.newPage();
    await q.goto(base, { waitUntil: 'networkidle' }); await skipOnboarding(q); await q.waitForTimeout(200);
    if (mode === 'calm') { await q.evaluate(() => { window.BI.S.calm = true; window.BI.Store.saveDevice('calm', true); }); await q.reload({ waitUntil: 'networkidle' }); await q.waitForTimeout(200); await sagaReady(q); if (!(await q.evaluate(() => document.documentElement.hasAttribute('data-calm')))) throw new Error('could not switch Calm on'); }
    await sagaReady(q); await stubEngines(q);
    const moving = () => q.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.sg-map,.sg-stage')).map(a => a.effect.target.getAttribute('class')).slice(0, 4));
    let m = await moving(); if (m.length) throw new Error(`${mode}: on the map ${m.join(', ')} moves`);
    await playChapter(q, 1, 'perfect', { now: true });
    const s = await q.evaluate(() => { const st = document.querySelector('.sg-stage'), c = document.querySelector('.sg-colour'); return { lit: st.getAttribute('data-lit'), hush: st.classList.contains('sg-hush'), clip: c && getComputedStyle(c).clipPath, mist: !!document.querySelector('.sg-pic .sg-mist') }; });
    if (s.lit !== '1' || s.hush || s.clip !== 'none' || s.mist) throw new Error(`${mode}: the place was not simply in colour: ${JSON.stringify(s)}`);
    m = await moving(); if (m.length) throw new Error(`${mode}: in the chapter ${m.join(', ')} moves`);
    /* and the map draws its new place told, with Gattu already at the next */
    await q.evaluate(() => window.BI.go('saga')); await q.waitForSelector('#main .sg-map .sg-pin');
    const a = await q.evaluate(() => [document.querySelector('#main [data-hole="1"]').getAttribute('r'), document.querySelector('#main .sg-gattu').style.transform]);
    await q.waitForTimeout(900);
    const b = await q.evaluate(() => [document.querySelector('#main [data-hole="1"]').getAttribute('r'), document.querySelector('#main .sg-gattu').style.transform]);
    if (+a[0] < 40 || JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${mode}: the map moves: ${JSON.stringify([a, b])}`);
    m = await moving(); if (m.length) throw new Error(`${mode}: on the map ${m.join(', ')} moves`);
    await ctx.close();
  }
});

check('read', '"Read to me" is off until tapped, reads the line on the screen, is silent under the mute, and stops when the child leaves', async ({ p }) => {
  await p.evaluate(() => {
    window.__said = []; window.__cut = 0;
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speak: u => { window.__said.push(u.text); }, cancel: () => { window.__cut++; }, getVoices: () => [], addEventListener() {}, removeEventListener() {} } });
    window.SpeechSynthesisUtterance = function (t) { this.text = t; };
  });
  await sagaReady(p);
  await p.evaluate(() => window.BI.go('saga', 1)); await p.waitForSelector('#sg-root .sg-line');
  const said = () => p.evaluate(() => window.__said.slice()), line = () => p.evaluate(() => document.querySelector('#sg-root .sg-line').textContent.replace(/…/g, '').replace(/\s+/g, ' ').trim());
  await p.click('#sg-root .sg-primary');
  if ((await said()).length) throw new Error('it read aloud before anybody asked');
  await p.click('#sg-root [data-sg="read"]'); await p.waitForTimeout(60);
  let s = await said();
  if (s.length !== 1 || s[0].trim() !== await line()) throw new Error('the tap did not read the line on the screen: ' + JSON.stringify(s));
  if (await p.getAttribute('#sg-root [data-sg="read"]', 'aria-pressed') !== 'true') throw new Error('the button does not say it is on');
  await p.click('#sg-root .sg-primary'); await p.waitForTimeout(60);
  s = await said(); if (s.length !== 2 || s[1].trim() !== await line()) throw new Error('the next line was not read');
  /* on to the round: it stops */
  const c0 = await p.evaluate(() => window.__cut);
  await p.click('#sg-root .sg-skip'); await p.waitForSelector('#sg-root[data-phase="ready"]');
  if (await p.evaluate(() => window.__cut) <= c0 || (await said()).length !== 2) throw new Error('skipping to the round did not stop the voice');
  /* off the page: it stops */
  const cut = await p.evaluate(() => window.__cut);
  await p.evaluate(() => window.BI.go('saga')); await p.waitForSelector('#main .sg-map');
  if (await p.evaluate(() => window.__cut) <= cut) throw new Error('leaving the chapter did not stop the voice');
  /* the one mute, at the top of every stage */
  await p.click('#sg-root .gx-snd'); await p.waitForTimeout(80);
  if (!(await p.evaluate(() => window.IND_SFX_MUTED()))) throw new Error('the speaker at the top did not mute');
  const k = (await said()).length;
  await p.evaluate(() => window.BI.go('saga', 1)); await p.waitForSelector('#sg-root .sg-line'); await p.click('#sg-root .sg-primary'); await p.waitForTimeout(60);
  if ((await said()).length !== k) throw new Error('it read aloud with the sound off');
});

check('real', 'the shipped engines mount inside a chapter and tear down cleanly', async ({ p }) => {
  await sagaReady(p);
  const chs = await p.evaluate(() => window.IND_SAGA.chapters.map(c => ({ n: c.n, engine: window.IND_SAGA_UI.engineOf(c.n) })));
  await p.evaluate(() => { window.BI.S.saga = { done: { 1: 'x', 2: 'x', 3: 'x', 4: 'x' } }; });
  for (const c of chs) {
    if (!c.engine) throw new Error(`chapter ${c.n} has no engine on this device`);
    await p.evaluate(n => window.BI.go('saga', n), c.n); await p.waitForSelector(`#sg-root[data-n="${c.n}"]`);
    if (c.engine !== (await p.evaluate(n => window.IND_SAGA.chapters.find(x => x.n === n).engine, c.n))) throw new Error(`chapter ${c.n} plays its fallback ${c.engine}: its own game is not in the app`);
    await p.click('#sg-root [data-sg="ready"]');
    await p.waitForSelector('#sg-root [data-sg="begin"]', { timeout: 5000 });
    await p.click('#sg-root [data-sg="begin"]');
    await p.waitForSelector('#sg-root[data-phase="play"] #gamehost > *', { timeout: 8000 });
    await p.waitForTimeout(400);
    const inn = await p.evaluate(() => ({ kids: document.querySelector('#gamehost').children.length, t: document.querySelector('#gamehost').innerText }));
    if (!inn.kids || inn.t.trim().length < 10) throw new Error(`chapter ${c.n}'s ${c.engine} drew nothing`);
    if (/could not open|Back to the Mela/.test(inn.t)) throw new Error(`chapter ${c.n}'s ${c.engine} says "${inn.t.slice(0, 60)}"`);
    if (c.n === 3) await shot(p, 'desk-real-festival');
    /* the ✕ leaves the round for the map, and nothing of the round is left behind */
    await p.click('#sg-root .gf-back'); await p.waitForSelector('#main .sg-map .sg-pin');
  }
});

(async () => {
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
  const { chromium } = require('playwright');
  const server = await serve(), port = server.address().port, base = `http://127.0.0.1:${port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
  let pass = 0, fail = 0;
  for (const c of CHECKS) {
    if (only && c.id !== only) continue;
    const ctx = await browser.newContext({ viewport: DESK, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.setDefaultTimeout(15000);
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    try {
      /* G5 is checked without tester mode; everything else plays the unsigned act in it */
      await p.goto(base + (c.id === 'gate' ? '' : '?tester=1'), { waitUntil: 'networkidle' });
      await skipOnboarding(p);
      await p.waitForTimeout(300);
      await c.fn({ p, ctx, base, browser });
      if (errs.length) throw new Error('page error: ' + errs[0]);
      console.log(`  ok   ${c.id.padEnd(8)} ${c.what}`); pass++;
    } catch (e) {
      console.log(`  FAIL ${c.id.padEnd(8)} ${c.what}\n         ${String(e.message).split("\n")[0]}`); if (process.env.DEBUG) console.log(e.stack); fail++;
    }
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
