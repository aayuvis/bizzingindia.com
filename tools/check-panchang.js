#!/usr/bin/env node
/* Bizzing India — Panchang, the festival year (games spec §4.4, §8 T12; docs/32, docs/34).

     register   the IND_GAMES entry is docs/32's — and review: true (the year's windows and the Kyon? lines go to
                the named reviewer, spec §7), opened to every child by the owner before review (9 Oct 2026) with
                `open` — the host's page says so (check-games owner-open)
     verbatim   every Kyon? line is that festival's own entry in data-utsav.js, word for word; every festival has an
                emblem of its own and was weighed for who else does the same; every painting named is there
     P2         every festival the game shows is a data-utsav.js entry, no question names a month, and the months
                marked right are exactly that entry's months[]. REPORTS what is blocked: data-utsav carries no
                sources[] and no dated year
     P1         a random placer (seeded) scores under 15% at L1, and every round's own odds are under 15%
     many       the last of L1 comes more than once a year by its own entry, says so, and wants every time
     season     L2: three or more harvests and new years that share a month — the only one in every window; then each
                goes home, once, to a lit state of its own; no clue names a state
     keeptoo    L2: a lit state that keeps the festival too, or one already found, is told and never judged
     map        L2's map is map-data.js's byte for byte (J&K whole); no boundary changes, moves or animates
     P3         the drift test (T12): app/data-festival-dates.js — each year's date from that year's DoPT O.M., every
                date sourced with a URL, its weekday and Saka date worked out again here — puts each moon holiday
                EARLIER every year than the year before (9–13 days, so a mis-copied date shows); the game's step is
                the data's own average, and re-dating the holidays in the page moves it (nothing typed). Lazy
     turn       L3 opens on Diwali, turned by the button and by dragging the moon: early, early again, then late by
                the extra month — the lists' own dates and distances; nothing is judged
     L3         whole Chaand rounds by mouse: the listed date is right; the distance is not on screen before the
                answer; the sheet gives the date, the distance, the moon line and the O.M.; one report each
     half       right is nearer than half of a year's step, worked out here from the lists, and no further
     L3miss     a wrong place holds: where the child put it, the listed date, "decided by the moon's sighting; the
                government list may move by a day", the O.M.; Enter is Aage; every change the lists record is told
     L3keys     a whole Chaand round with the arrows and Enter alone
     kyon       L4: four different pictures with their own lines, the right one at any of the four places, and no
                wrong one that the festival's families might do too
     P4         equal weight: every festival's card one size and type; a colour belongs to a place, never to a
                festival; the first changes from round to round; no "biggest" anywhere in the engine
     holds      a wrong month holds with its card for 3 s and more; the pick is grey, the window green, and the
                elephant has gone on to it; a second tap is not a second answer; Enter is Aage; a missed festival is
                not set in the year for the child; no right/wrong sound from the engine
     retry      levels 1–4: what was missed comes back once before the round ends, and is not reported again
     again      what was missed last time comes first, up to three, and only this level's
     reports    one report an item, with a label, a door that opens and a set; the sets are the forty of the long count
     keyboard   whole rounds of L1, L2 and L4 with the arrows, Enter and the number keys alone
     drag       the elephant follows the finger to its month and to its state; let go in the middle it goes back
     touch      whole rounds of L1–L4 on a touch phone, every tap a touch; the click the browser sends after a touch
                never presses the Aage that has just come up under the finger
     mera       L5 is never marked: picks, taken back, months turned by tap and by keys, no answer(), no score, nothing
                written to storage; an empty year is an ending too
     phone      390 × 844 and 360 × 640: the board fills the width; the sheet never covers what it is about; nothing
                sideways, no name cut; ≥ 44 px
     side       844 × 390, a phone on its side: the whole of the miss card, Aage with it, beside the board
     night      every level reads at AA on the pixels, day and night: the question, a miss, a right answer
     clock      nothing moves on while the tab is hidden, a walk under way included
     alone      with no stage passed (a chapter of the saga) it draws a board of its own height and plays through
     copy       no streak copy, no emoji; "In many families" and "Ask your family" are there

   Run:  CHROME=/opt/pw-browsers/chromium NODE_PATH=…/node_modules node tools/check-panchang.js [--only P1] [--shots DIR]
*/
const fs = require('fs');
const path = require('path');
const http = require('http');
const { skipOnboarding } = require('./lib/onboard');

const APP = path.join(__dirname, '..', 'app');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.webp': 'image/webp' };
function serve() {
  const s = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(APP, p);
    if (!f.startsWith(APP) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404).end('no'); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  const port = +(process.env.PORT || 0);
  return new Promise(r => s.listen(port, '127.0.0.1', () => r(s)));
}

const { measureView } = require('./lib/contrast');
const DESK = { width: 1280, height: 800 }, PHONE = { width: 390, height: 844 }, SMALL = { width: 360, height: 640 };
const CHECKS = [];
const check = (id, what, fn, o) => CHECKS.push(Object.assign({ id, what, fn }, o || {}));
const shotDir = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;

/* the engine's own tables, read out of its source: the Kyon? lines, who else does it, the paintings */
const ENGINE = fs.readFileSync(path.join(APP, 'games-panchang.js'), 'utf8');
function table(name) { const m = new RegExp('var ' + name + ' = (\\{[\\s\\S]*?\\n?\\s*\\});').exec(ENGINE); if (!m) throw new Error('no ' + name + ' table in the engine'); return new Function('return ' + m[1])(); }

/* in the page: the real stage, and the engine on it as the host mounts it, with opts that record */
const PAGE_HELPERS = () => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  window.__mount = function (o) {
    if (window.__td) { try { window.__td(); } catch (e) {} window.__td = null; }
    if (window.__st) window.__st.destroy();
    const g = window.IND_GAMES.filter(x => x.id === 'panchang')[0], main = $('#main');
    main.innerHTML = window.IND_STAGE.frame(g, { back: '', sound: true });
    const fr = $('#gframe'), h = $('#gamehost'); fr.classList.add('is-play');
    const st = window.__st = window.IND_STAGE.make(h, { id: 'panchang', frame: fr });
    const rec = window.__rec = { answers: [], done: null };
    scrollTo(0, 0);
    window.__td = g.engine(h, Object.assign({ stage: st, level: 1, band: '8-10', scope: null, calm: false, reduced: true, skin: null, again: [],
      answer: r => rec.answers.push(r) }, o || {}), r => { rec.done = r; });
  };
  const MONTHS = [];
  for (let i = 0; i < 12; i++) MONTHS.push(new Date(2001, i, 15).toLocaleString('en-GB', { month: 'long' }));
  window.__months = MONTHS;
  const F = () => window.IND_UTSAV.festivals;
  window.__fest = id => F().filter(f => f.id === id)[0];
  window.__win = f => (f.months || []).map(m => MONTHS.indexOf(m)).filter(i => i >= 0).sort((a, b) => a - b);
  window.__times = w => { const o = []; w.forEach(m => { const l = o[o.length - 1]; if (l && l[l.length - 1] === m - 1) l.push(m); else o.push([m]); }); return o; };
  /* by its name, the way a child reads it: whole, or the part before the dot where the screen is short of room */
  window.__named = n => F().filter(f => f.name === n)[0] || F().filter(f => f.name.split(' \u00b7 ')[0] === n)[0] || null;
  window.__tile = function (m) {
    const r = $('.pc-wheel').getBoundingClientRect(), k = r.width / 400, a = (-90 + 30 * m) * Math.PI / 180;
    return { x: r.left + (200 + 152 * Math.cos(a)) * k, y: r.top + (200 + 152 * Math.sin(a)) * k };
  };
  window.__ring = function (deg) { const r = $('.pc-wheel').getBoundingClientRect(), k = r.width / 400, a = deg * Math.PI / 180; return { x: r.left + (200 + 160 * Math.cos(a)) * k, y: r.top + (200 + 160 * Math.sin(a)) * k }; };
  window.__state = function (c) { const m = $('.pc-india').getScreenCTM(), a = window.IND_MAP.anchors[c]; return { x: a[0] * m.a + m.e, y: a[1] * m.d + m.f }; };
  const degOf = iso => { const [y, m, d] = iso.split('-').map(Number); return -105 + 30 * (m - 1 + (d - 0.5) / new Date(Date.UTC(y, m, 0)).getUTCDate()); };
  /* what is asked for, worked out from what is on the screen and the data — never from inside the engine */
  window.__want = function () {
    const r = $('.pc'); if (!r || r.hasAttribute('data-end')) return null;
    const v = r.getAttribute('data-view'), q = $('.pc-q') ? $('.pc-q').textContent : '', kick = $('.pc-kick') ? $('.pc-kick').textContent : '';
    if ($('.pc-btn[data-pc=turn],.pc-btn[data-pc=on]')) return { k: 'turn' };
    if (v === 'moon') {
      const y = +/\d{4}/.exec(kick)[0], h = window.IND_FESTIVAL_DATES.holidays.filter(h => (h.utsav ? window.__fest(h.utsav).name.split(' \u00b7 ')[0] : h.name.split(' (')[0]) === q)[0];
      const ds = h.dates.slice().sort((a, b) => a.year - b.year), i = ds.findIndex(d => d.year === y);
      return { k: 'moon', id: h.id, hijri: h.calendar === 'hijri', y, iso: ds[i].date, prev: ds[i - 1].date, deg: degOf(ds[i].date), at: ds[i] };
    }
    if (v === 'does') return { k: 'does', id: window.__named(q).id };
    if (v === 'india') {
      const f = window.__named(q), lit = $$('.pc-st.pc-lit').map(e => e.getAttribute('data-c'));
      return { k: 'home', id: f.id, lit, keep: f.states.filter(c => lit.includes(c)), not: lit.filter(c => !f.states.includes(c)) };
    }
    const li = $$('.pc-names li').map(e => window.__named(e.textContent));
    if (li.length) return { k: 'bunch', ids: li.map(f => f.id), m: window.__win(li[0]).filter(m => li.every(f => window.__win(f).includes(m))) };
    const f = window.__named(q); if (!f) return { k: 'wheel', none: q };
    const w = window.__win(f);
    return { k: 'wheel', id: f.id, m: w, times: /Find/.test(kick) ? window.__times(w) : null };
  };
  window.__q = () => { const r = $('.pc'); return !r || r.hasAttribute('data-end') ? '' : ($('.pc-kick') || {}).textContent + '|' + ($('.pc-q') || {}).textContent + '|' + $$('.pc-names li').map(e => e.textContent).join(); };
  /* a whole tap, for the bots that play hundreds of them */
  window.__tap = function (x, y) {
    const e = document.elementFromPoint(x, y) || $('.pc-board'), o = { bubbles: true, cancelable: true, pointerId: 7, clientX: x, clientY: y, button: 0 };
    const t = e.closest('.pc-board') ? e : $('.pc-board'); t.dispatchEvent(new PointerEvent('pointerdown', o)); t.dispatchEvent(new PointerEvent('pointerup', o));
  };
  window.__tapMonth = m => { const p = window.__tile(m); window.__tap(p.x, p.y); };
  window.__aage = () => { const b = $('.gx-sheet .gm-aage') || $('.gx-sheet .gx-card'); if (b) b.click(); return !!b; };
};

async function boot(p, base) {
  await p.goto(base, { waitUntil: 'networkidle' });
  await skipOnboarding(p);
  await p.evaluate(() => window.IND_LOAD(['map', 'content', 'games']));
  await p.evaluate(() => window.BI.go('game', 'panchang')).catch(() => {}); await p.waitForTimeout(250);      /* the app's own page: it puts the chrome away */
  await p.waitForFunction(() => (window.IND_GAMES || []).some(g => g.id === 'panchang') && window.IND_UTSAV && window.IND_FESTIVAL_DATES && window.IND_MAP && window.IND_STAGE, null, { timeout: 30000 });
  await p.evaluate(PAGE_HELPERS);
}
const mount = async (p, o) => { await p.evaluate(o => window.__mount(o), o || {}); await p.waitForTimeout(40); };
const rec = p => p.evaluate(() => window.__rec);
const want = p => p.evaluate(() => window.__want());
const sheetUp = p => p.evaluate(() => { const c = document.querySelector('#gamehost .gx-sheet .gx-card'); return c ? { kind: c.querySelector('.gm-miss') ? 'miss' : 'right', text: c.innerText.replace(/\s+/g, ' '), ans: (c.querySelector('.gm-ans') || {}).textContent || '', aage: !!c.querySelector('.gm-aage[data-gm="aage"]') } : null; });
const sheet = (p, ms) => p.waitForSelector('#gamehost .gx-sheet', { timeout: ms || 6000 }).then(() => sheetUp(p), () => null);
const aage = async p => { await p.evaluate(() => window.__aage()); await p.waitForTimeout(30); };
const over = p => p.evaluate(() => !!window.__rec.done || !!document.querySelector('.pc[data-end]'));
/* the last look at the year may be skipped with Enter */
const ended = async p => { for (let i = 0; i < 40; i++) { const r = await rec(p); if (r.done) return r; if (await over(p)) await p.keyboard.press('Enter'); await p.waitForTimeout(150); } return rec(p); };
const press = async (p, touch, at) => { if (touch) await p.touchscreen.tap(at.x, at.y); else await p.mouse.click(at.x, at.y); await p.waitForTimeout(40); };
/* one item, answered by a real tap: right, or wrong. Returns the sheet it brought up */
async function answer(p, right, touch) {
  let w = await want(p); if (!w) return null;
  const at = (fn, a) => p.evaluate(([fn, a]) => window[fn](a), [fn, a]);
  const el = async s => { const b = await (await p.$(s)).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  for (let i = 0; i < 5 && w.k === 'turn'; i++) { await press(p, touch, await el('.pc-btn')); w = await want(p); }
  if (w.k === 'wheel' || w.k === 'bunch') {
    if (!right) await press(p, touch, await at('__tile', [...Array(12).keys()].filter(m => !w.m.includes(m))[4]));
    else for (const m of (w.times ? w.times.map(t => t[0]) : [w.m[0]])) await press(p, touch, await at('__tile', m));
  } else if (w.k === 'home') {
    for (const c of right ? w.keep : [w.not[0]]) { await press(p, touch, await at('__state', c)); if (await sheetUp(p)) break; }
  } else if (w.k === 'moon') { await press(p, touch, await at('__ring', w.deg + (right ? 0 : 25))); await press(p, touch, await el('.pc-btn[data-pc=here]')); }
  else if (w.k === 'does') await press(p, touch, await el(right ? `.pc-do[data-id="${w.id}"]` : `.pc-do:not([data-id="${w.id}"])`));
  const s = await sheet(p); if (!s) throw new Error('no sheet after ' + JSON.stringify(w).slice(0, 200));
  return Object.assign(s, { w });
}
async function play(p, touch, each) { for (let i = 0; i < 20 && !(await over(p)); i++) { const s = await answer(p, true, touch); if (each) await each(s, i); await aage(p); } return ended(p); }
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const SEEDED = () => { let s = 77; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const dayText = iso => { const t = new Date(iso + 'T00:00:00Z'); return t.getUTCDate() + ' ' + t.toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' }); };
const earlier = (a, b) => { const A = new Date(a + 'T00:00:00Z'), B = new Date(b + 'T00:00:00Z'); return Math.round((Date.UTC(B.getUTCFullYear(), A.getUTCMonth(), A.getUTCDate()) - B.getTime()) / 864e5); };
const phonePage = async (browser, base, viewport) => { const ctx = await browser.newContext({ viewport, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await boot(p, base); return { ctx, p }; };

/* ------------------------------------------------------------------------------------------ */

check('register', 'the IND_GAMES entry is docs/32’s, review: true, opened by the owner (9 Oct 2026)', async ({ p }) => {
  const g = await p.evaluate(() => { const g = window.IND_GAMES.filter(x => x.id === 'panchang')[0]; return g && Object.assign({}, g, { engine: typeof g.engine }); });
  if (!g) throw new Error('panchang is not registered');
  const bad = [];
  if (g.name !== 'Panchang') bad.push('name'); if (g.sub !== 'turn the festival year') bad.push('sub');
  if (g.teaches !== true) bad.push('teaches'); if (g.review !== true) bad.push('review (the spec sends it to the reviewer)');
  if (!g.open || g.open.by !== 'owner' || g.open.to !== 'everyone' || !g.open.on || !g.open.why) bad.push('open (the owner\'s decision, recorded)');
  if (!Array.isArray(g.levels) || g.levels.length !== 5) bad.push('levels'); if (g.engine !== 'function') bad.push('engine');
  if (bad.length) throw new Error('wrong fields: ' + bad.join(', '));
});

check('verbatim', 'every Kyon? line is the festival’s own entry, word for word; its emblem and painting are there', async ({ p }) => {
  const DOES = table('DOES'), ALSO = table('ALSO'), PLATE = table('PLATE');
  const F = await p.evaluate(() => window.IND_UTSAV.festivals.map(f => ({ id: f.id, t: (f.kid || '') + ' ' + (f.big || '') }))), bad = [];
  const flat = s => s.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ');
  F.forEach(f => {
    if (!DOES[f.id]) bad.push(f.id + ' has no line'); else if (!flat(f.t).includes(flat(DOES[f.id]))) bad.push(f.id + ': "' + DOES[f.id] + '" is not in its entry');
    if (!ALSO[f.id]) bad.push(f.id + ' was never weighed for who else does it');
    if (!new RegExp("\\n\\s*'?" + f.id + "'?: ").test(ENGINE.slice(ENGINE.indexOf('var ART'), ENGINE.indexOf('var DOES')))) bad.push(f.id + ' has no emblem of its own');
  });
  Object.keys(DOES).concat(Object.keys(ALSO), ...Object.values(ALSO)).forEach(id => { if (!F.some(f => f.id === id)) bad.push(id + ' is no festival of data-utsav.js'); });
  Object.keys(PLATE).forEach(id => { if (!fs.existsSync(path.join(APP, 'art', PLATE[id] + '.jpg'))) bad.push('no painting ' + PLATE[id]); });
  if (bad.length) throw new Error(bad.slice(0, 4).join('; '));
  console.log(`         ${F.length} festivals: a line each, an emblem each, ${Object.keys(PLATE).length} paintings`);
});

check('P2', 'every festival shown is data-utsav’s, and the months marked right are its own months[]', async ({ p }) => {
  const seen = new Set();
  for (let round = 0; round < 6; round++) {
    await mount(p, { level: 1 });
    for (let i = 0; i < 12 && !(await over(p)); i++) {
      const w = await want(p);
      if (w.none) throw new Error('a card names a festival data-utsav.js does not hold: ' + w.none);
      if (!w.m.length) throw new Error(w.id + ' has no months in data-utsav.js');
      const t = await p.evaluate(() => document.querySelector('.pc-ask').innerText);
      if (/\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/.test(t)) throw new Error(w.id + ': the question names a month: ' + t);
      const s = await answer(p, true);
      if (s.kind !== 'right') throw new Error(w.id + ' placed in ' + w.m + ' was marked wrong');
      const marked = await p.evaluate(() => [...document.querySelectorAll('.pc-m.pc-win')].map(e => +e.getAttribute('data-m')).sort((a, b) => a - b));
      if (JSON.stringify(w.m) !== JSON.stringify(marked)) throw new Error(w.id + ': the wheel marked ' + marked + ' but its months[] are ' + w.m);
      seen.add(w.id); await aage(p);
    }
  }
  const src = await p.evaluate(() => [window.IND_UTSAV.festivals.filter(f => f.sources && f.sources.length).length, window.IND_UTSAV.festivals.length]);
  console.log(`         ${seen.size} festivals checked against months[]. BLOCKED ON DATA: ${src[0]} of ${src[1]} entries carry sources[]; no entry carries a dated year`);
});

check('P1', 'a random placer scores under 15% at L1, and every round’s own odds are under 15%', async ({ p }) => {
  /* The hard guarantee is each round's own odds (its windows over twelve), asserted below for every round. The
     played total is a second look, made reproducible: the bot AND the deck are seeded. */
  await p.evaluate(SEEDED);
  const r = await p.evaluate(async () => {
    let s = 4242; const R = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    let asked = 0, right = 0, worst = 0, sizes = new Set();
    for (let round = 0; round < 40; round++) {
      window.__mount({ level: 1 });
      for (let i = 0; i < 200 && !window.__rec.done && !document.querySelector('.pc[data-end]'); i++) { window.__tapMonth(Math.floor(R() * 12)); window.__aage(); }
      const a = window.__rec.answers; if (!document.querySelector('.pc[data-end]') && !window.__rec.done) return { stuck: round };
      asked += a.length; right += a.filter(x => x.right).length; sizes.add(a.length);
      const odds = a.map(x => window.__fest(x.set)).filter(f => window.__times(window.__win(f)).length === 1).map(f => window.__win(f).length / 12);
      worst = Math.max(worst, odds.reduce((x, y) => x + y, 0) / odds.length);
    }
    return { asked, right, worst, sizes: [...sizes] };
  });
  if (r.stuck != null) throw new Error('round ' + r.stuck + ' did not finish');
  console.log(`         random placer: ${r.right}/${r.asked} = ${(r.right / r.asked * 100).toFixed(1)}%; the worst round's odds ${(r.worst * 100).toFixed(1)}%`);
  if (r.sizes.some(n => n !== 10)) throw new Error('rounds of ' + r.sizes);
  if (r.worst >= 0.15) throw new Error(`a round's own odds are ${(r.worst * 100).toFixed(1)}%`);
  if (r.right / r.asked >= 0.15) throw new Error(`a random placer scored ${(r.right / r.asked * 100).toFixed(1)}%`);
});

check('many', 'the last of L1 comes more than once a year by its own entry, says how often, and wants every time', async ({ p }) => {
  const seen = new Set();
  for (let round = 0; round < 6; round++) {
    await mount(p, { level: 1 });
    let w;
    for (let i = 0; i < 9; i++) { w = await want(p); if (w.times) throw new Error('it came ' + (i + 1) + 'th, not last'); await answer(p, true); await aage(p); }
    w = await want(p); if (!w || !w.times || w.times.length < 2) throw new Error('no last festival with several times: ' + JSON.stringify(w));
    seen.add(w.id);
    const f = await p.evaluate(id => { const f = window.__fest(id); return (f.kid + ' ' + f.big).toLowerCase(); }, w.id), n = w.times.length, word = ['', '', 'two', 'three', 'four'][n];
    if (!new RegExp(n === 2 ? 'twice|two ' : word).test(f)) throw new Error(w.id + ': its entry does not say it comes ' + word + ' times');
    const kick = await p.evaluate(() => document.querySelector('.pc-kick').textContent);
    if (!new RegExp(n === 2 ? 'twice' : word, 'i').test(kick)) throw new Error('the question says "' + kick + '" for ' + n + ' times');
    for (let t = 0; t < n; t++) {
      if (await sheetUp(p)) throw new Error('it was called done after ' + t + ' of ' + n);
      const at = await p.evaluate(m => window.__tile(m), w.times[t][0]);
      await press(p, false, at); if (t === 0 && n > 1) await press(p, false, at);      /* the same time twice counts once */
    }
    const s = await sheetUp(p), r = await rec(p); if (!s || s.kind !== 'right' || r.answers.length !== 10 || !r.answers[9].right) throw new Error('all its times found, and: ' + JSON.stringify(s));
  }
  console.log('         ' + [...seen].join(', '));
});

check('season', 'L2: names that share a month, and that month is the only one in every window; then each goes home', async ({ p }) => {
  const months = new Set(), homes = new Set(), firsts = new Set();
  for (let round = 0; round < 8; round++) {
    await mount(p, { level: 2 });
    let ids = null, left = null, n = 0, first = null; const homed = new Set();
    for (let i = 0; i < 16 && !(await over(p)); i++) {
      const w = await want(p);
      if (w.k === 'bunch') {
        if (left && left.length) throw new Error('these never went home: ' + left); (ids || []).forEach(id => { homed.add(id); });
        if (w.ids.length < 3 || w.m.length !== 1) throw new Error(w.ids + ' share ' + w.m.length + ' months');
        const hv = await p.evaluate(ids => ids.filter(id => { const f = window.__fest(id); return !/harvest|new year|new-year|year begins|first day of the year|different name in almost every state/i.test(f.kid + ' ' + f.big); }), w.ids);
        if (hv.length) throw new Error('neither a harvest nor a new year by its own entry: ' + hv);
        months.add(w.m[0]); if (first == null) first = w.m[0]; ids = w.ids; left = ids.filter(id => !homed.has(id)); n++;      /* Bihu, in January and in April, goes home once */
      } else {
        if (w.k !== 'home' || !left.includes(w.id)) throw new Error(w.id + ' was not in the bundle');
        left.splice(left.indexOf(w.id), 1);
        if (!w.keep.length) throw new Error(w.id + ': none of its own states is lit');
        const all = w.lit.length + await p.evaluate(() => document.querySelectorAll('.pc-st.pc-in').length); if (all < 6 || w.lit.length < 4) throw new Error('only ' + w.lit.length + ' lit states still open, of ' + all);
        const names = await p.evaluate(() => { const t = document.querySelector('.pc-clue') ? document.querySelector('.pc-clue').textContent : ''; return Object.keys(window.IND_GEO.states).map(c => window.IND_GEO.states[c].name).filter(n => t.includes(n)); });
        if (names.length) throw new Error(w.id + ': the clue names ' + names);
        homes.add(w.id);
      }
      const s = await answer(p, true); if (s.kind !== 'right') throw new Error('marked wrong: ' + JSON.stringify(w)); await aage(p);
    }
    if (n !== 2) throw new Error(n + ' months in a round');
    firsts.add(first);
  }
  if (months.size < 3) throw new Error('eight rounds and only the months ' + [...months]);
  for (let k = 0; k < 24; k++) { await mount(p, { level: 2 }); firsts.add((await want(p)).m[0]); }
  if (firsts.size < 2) throw new Error('every round opens on the same month: ' + [...firsts]);
  console.log(`         ${months.size} months, ${homes.size} festivals taken home`);
});

check('keeptoo', 'L2: a state that keeps the festival too is told, not judged; so is one already found; an unlit one too', async ({ p }) => {
  let too = 0, had = 0;
  for (let round = 0; round < 14 && !(too && had); round++) {
    await mount(p, { level: 2 });
    for (let i = 0; i < 16 && !(await over(p)) && !(too && had); i++) {
      const w = await want(p);
      if (w.k === 'home') {
        const n0 = (await rec(p)).answers.length, tap = async c => { await press(p, false, await p.evaluate(c => window.__state(c), c)); return p.evaluate(() => { const t = document.querySelector('.pc-tip'); return t.hidden ? '' : t.textContent; }); };
        const found = await p.evaluate(() => [...document.querySelectorAll('.pc-st.pc-in')].map(e => e.getAttribute('data-c')));
        if (found.length && !found.some(c => w.keep.includes(c))) { const t = await tap(found[0]); if (!/ has /.test(t) || await sheetUp(p)) throw new Error('a state already found was judged: ' + t); had++; }
        for (const c of w.keep.slice().reverse()) {      /* its home is the first of its states: come at it from the others */
          const t = await tap(c); if (await sheetUp(p)) break; if (!/keep it too/.test(t)) throw new Error(c + ' keeps ' + w.id + ' but the game said "' + t + '"'); too++; }
        const s = await sheetUp(p); if (!s || s.kind !== 'right') throw new Error('no lit state of its own was right for ' + w.id);
        if ((await rec(p)).answers.length !== n0 + 1) throw new Error('a tap that was only told was reported');
      } else await answer(p, true);
      await aage(p);
    }
  }
  if (!had) throw new Error('never met a state already found'); console.log(`         told ${too} times "keep it too", ${had} times "has …"`);
});

check('map', 'L2’s map is map-data.js’s, byte for byte, and no boundary changes, moves or animates in a round', async ({ p }) => {
  if (/navigator\.language|Intl\.|\.locale\b/.test(ENGINE)) throw new Error('the engine reads a locale — no region-varying geometry');
  const snap = () => p.evaluate(() => {
    const M = window.IND_MAP, bad = [], rows = [...document.querySelectorAll('.pc-st,.pc-land')].map(e => {
      const cs = getComputedStyle(e), c = e.getAttribute('data-c');
      if (e.getAttribute('d') !== (c ? M.paths[c] : M.outline)) bad.push(c || 'outline');
      if (cs.animationName !== 'none' || (/[1-9]/.test(cs.transitionDuration) && /all|stroke|^d$|transform/.test(cs.transitionProperty)) || e.getAttribute('transform') || cs.transform !== 'none') bad.push((c || 'outline') + ' moves');
      return [c, cs.stroke, cs.strokeWidth, cs.strokeOpacity, cs.strokeDasharray].join('|');
    });
    return { bad, rows, n: document.querySelectorAll('.pc-st').length, all: Object.keys(M.paths).length };
  });
  await mount(p, { level: 2, reduced: false });
  let first = null, looked = 0;
  for (let i = 0; i < 16 && !(await over(p)); i++) {
    const w = await want(p), look = async () => { const s = await snap(); looked++; if (s.bad.length) throw new Error('not map-data.js’s, or not still: ' + s.bad.slice(0, 4)); if (s.n !== s.all) throw new Error(s.n + ' of ' + s.all + ' states drawn'); if (!first) first = s.rows; else s.rows.forEach((r, k) => { if (r !== first[k]) throw new Error('a boundary changed: ' + first[k] + ' → ' + r); }); };
    if (w && w.k === 'home') { await look(); await p.keyboard.press('ArrowDown'); await look(); await answer(p, i % 2 === 0); await look(); await p.waitForTimeout(250); await look(); } else await answer(p, true);
    await aage(p); await p.waitForTimeout(60);
    /* a quick Aage after a miss: the elephant is back in the sea and stays there. It used to walk on into the next question and stand on a state, and a tap there was taken as a tap on the elephant */
    const next = await want(p); if (w && w.k === 'home' && next && next.k === 'home') { await p.waitForTimeout(500); const at = await p.evaluate(() => { const m = new DOMMatrix(document.querySelector('.pc-map .pc-ele, .pc-ele').style.transform), b = document.querySelector('.pc-board, .pc-india').getBoundingClientRect(); return [m.e, m.f, b.width, b.height]; }); if (at[0] > at[2] * .3) throw new Error('the elephant walked on into the next question: ' + at.map(Math.round)); }
  }
  if (looked < 12) throw new Error('looked only ' + looked + ' times');
});

/* ------------------------------------------------------------------ L3 Chaand: the moon's drift */

/* the Indian national (Saka) calendar's month starts, in Gregorian days — to work a listed Saka
   date out again from its Gregorian date. Chaitra 1 is 22 March, 21 March in a leap year. */
const SAKA = [['Magha', 0, 21], ['Phalguna', 1, 20], ['Chaitra', 2, null], ['Vaisakha', 3, 21], ['Jyaishtha', 4, 22], ['Ashadha', 5, 22],
  ['Sravana', 6, 23], ['Bhadra', 7, 23], ['Asvina', 8, 23], ['Kartika', 9, 23], ['Agrahayana', 10, 22], ['Pausha', 11, 22]];
function sakaOf(iso) {
  const [y, m, d] = iso.split('-').map(Number), leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0, t = Date.UTC(y, m - 1, d);
  let best = null;
  for (const [nm, mo, day] of SAKA) { const st = Date.UTC(y, mo, day == null ? (leap ? 21 : 22) : day); if (st <= t && (!best || st > best.st)) best = { nm, st }; }
  if (!best) best = { nm: 'Pausha', st: Date.UTC(y - 1, 11, 22) };
  return best.nm + ' ' + String((t - best.st) / 864e5 + 1).padStart(2, '0');
}
const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function loadDates() { const w = {}; new Function('window', fs.readFileSync(path.join(APP, 'data-festival-dates.js'), 'utf8'))(w); return w.IND_FESTIVAL_DATES; }
/* the drift, worked out here on its own from the data: days earlier, year on year, averaged */
function driftOf(FD) {
  const gaps = [];
  for (const h of FD.holidays.filter(h => h.calendar === 'hijri')) {
    const ds = h.dates.slice().sort((a, b) => a.year - b.year);
    for (let i = 1; i < ds.length; i++) if (ds[i].year === ds[i - 1].year + 1) {
      const a = new Date(ds[i - 1].date + 'T00:00:00Z'), b = new Date(ds[i].date + 'T00:00:00Z');
      gaps.push({ id: h.id, y: ds[i].year, by: Math.round((Date.UTC(b.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate()) - b.getTime()) / 864e5) });
    }
  }
  return { gaps, days: Math.round(gaps.reduce((n, g) => n + g.by, 0) / gaps.length) };
}

check('P3', 'the drift test: dated years from the sourced lists, each year earlier than the last, the figure worked out from them', async ({ p }) => {
  const FD = loadDates(), bad = [];
  const html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');
  const games = (html.match(/<template id="lazy-games">[\s\S]*?<\/template>/) || [''])[0];
  if (!/src="data-festival-dates\.js/.test(games)) throw new Error('data-festival-dates.js is not in the lazy games group');
  if (/src="data-festival-dates\.js/.test(html.replace(/<template[\s\S]*?<\/template>/g, ''))) throw new Error('data-festival-dates.js is a shell script — it must load lazily');
  const good = x => x && /^https?:\/\/[^\s/]+\.[^\s/]+\//.test(x.url || '') && x.title && x.publisher && x.accessed;
  for (const y of Object.keys(FD.lists)) { const L = FD.lists[y]; if (!L.om || !L.issued || !(L.sources || []).some(good)) bad.push(y + ': the year’s O.M. has no number, date or source'); }
  if (!(FD.why && FD.why.text && FD.why.sources.some(good))) bad.push('the why line has no source');
  if (!(FD.moonRule && FD.moonRule.sources.some(good))) bad.push('the moon rule has no source');
  for (const h of FD.holidays) {
    if (!(h.sources || []).some(good)) bad.push(h.id + ': no source');
    for (const d of h.dates) {
      if (!(d.sources || []).some(good)) bad.push(h.id + ' ' + d.year + ': no source with a URL');
      if (!/^\d{4}-\d\d-\d\d$/.test(d.date) || +d.date.slice(0, 4) !== d.year) bad.push(h.id + ' ' + d.year + ': date ' + d.date);
      if (d.day && WEEK[new Date(d.date + 'T00:00:00Z').getUTCDay()] !== d.day) bad.push(h.id + ' ' + d.date + ' is not a ' + d.day);
      if (d.saka && sakaOf(d.date) !== d.saka) bad.push(h.id + ' ' + d.date + ' is ' + sakaOf(d.date) + ', not ' + d.saka + ' (Saka)');
      (d.moved || []).forEach(m => { if (!(m.sources || []).some(good)) bad.push(h.id + ' ' + d.year + ': a change of date with no source'); });
    }
  }
  const moon = FD.holidays.filter(h => h.calendar === 'hijri');
  if (moon.length < 2) bad.push('fewer than two moon-calendar holidays');
  const { gaps, days } = driftOf(FD);
  if (gaps.length < 10) bad.push('only ' + gaps.length + ' year-on-year pairs');
  /* P3: year + 1 is EARLIER than year, every time — by about the same, so a mis-copied date shows */
  gaps.forEach(g => { if (!(g.by >= 9 && g.by <= 13)) bad.push(g.id + ' ' + g.y + ': ' + (g.by > 0 ? g.by + ' days earlier' : -g.by + ' days LATER') + ' than the year before'); });
  if (bad.length) throw new Error(bad.slice(0, 4).join('; '));
  /* the engine says the same figure, and only because the data says it */
  await mount(p, { level: 3 });
  const shown = await p.evaluate(() => +document.querySelector('.pc').getAttribute('data-drift'));
  if (shown !== days) throw new Error('the game says ' + shown + ' days; the data gives ' + days);
  const eng = fs.readFileSync(path.join(APP, 'games-panchang.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const typed = eng.match(/\b(1[01]|ten|eleven)\b[^'\n]{0,12}days?/i);
  if (typed) throw new Error('a drift typed into the engine: "' + typed[0] + '"');
  await p.evaluate(() => {
    /* the same holidays, re-dated 20 days apart: the game must follow the data, not a typed figure */
    window.IND_FESTIVAL_DATES = JSON.parse(JSON.stringify(window.IND_FESTIVAL_DATES));
    window.IND_FESTIVAL_DATES.holidays.forEach(h => { if (h.calendar === 'hijri') h.dates.forEach((d, i) => {
      const t = new Date(Date.UTC(d.year, 10, 30) - 20 * i * 864e5);
      d.date = d.year + '-' + String(t.getUTCMonth() + 1).padStart(2, '0') + '-' + String(t.getUTCDate()).padStart(2, '0');
    }); });
  });
  await mount(p, { level: 3 });
  const moved = await p.evaluate(() => +document.querySelector('.pc').getAttribute('data-drift'));
  if (moved !== 20) throw new Error('re-dated 20 days apart, the game still says ' + moved + ' — the figure is not worked out from the data');
  console.log(`         ${gaps.length} year-on-year pairs from ${Object.keys(FD.lists).length} O.M.s; every one earlier, ${Math.min(...gaps.map(g => g.by))}–${Math.max(...gaps.map(g => g.by))} days; the game says "about ${days} days"`);
});

check('turn', 'L3 opens on Diwali turned by hand: early, early again, then late by the extra month; never judged', async ({ p }) => {
  const FD = loadDates(), dv = FD.holidays.filter(h => h.id === 'diwali')[0], iso = {}; dv.dates.forEach(d => { iso[d.year] = d.date; });
  for (let round = 0; round < 5; round++) {
    await mount(p, { level: 3, reduced: round > 0 });
    if ((await want(p)).k !== 'turn') throw new Error('L3 does not open on Diwali');
    const seen = [], read = () => p.evaluate(() => ({ y: +document.querySelector('.pc-hub i').textContent, d: document.querySelector('.pc-hub b').textContent, t: document.querySelector('.pc-clue').textContent }));
    for (let k = 0; k < 4; k++) {
      const r = await read(); seen.push(r);
      const d = dayText(iso[r.y]).split(' '); if (r.d.split(' ')[0] !== d[0] || d[1].indexOf(r.d.split(' ')[1].slice(0, 3)) !== 0) throw new Error(r.y + ' is shown as ' + r.d + '; the list says ' + iso[r.y]);
      if (k) { const by = earlier(iso[r.y - 1], iso[r.y]); if (!new RegExp('\\b' + Math.abs(by) + ' days? ' + (by > 0 ? 'earlier' : 'later')).test(r.t)) throw new Error(r.y + ': "' + r.t + '" but the lists give ' + by); if ((by > 0) !== (k < 3)) throw new Error('turn ' + k + ' goes the wrong way: ' + by); }
      if (k === 3 && !/extra month/.test(r.t)) throw new Error('the extra month is not told: ' + r.t);
      if (round === 0 && k === 1) {       /* turned by dragging the moon round */
        const c = await p.evaluate(() => window.__ring), a0 = await p.evaluate(() => { const m = document.querySelector('.pc-moon circle').getBoundingClientRect(), w = document.querySelector('.pc-wheel').getBoundingClientRect(); return Math.atan2(m.top + m.height / 2 - w.top - w.height / 2, m.left + m.width / 2 - w.left - w.width / 2) * 180 / Math.PI; });
        for (let q = 0; q <= 36; q++) { const at = await p.evaluate(d => window.__ring(d), a0 + q * 10); await p.mouse.move(at.x, at.y); if (!q) await p.mouse.down(); } await p.mouse.up();
      } else await p.click('.pc-btn');
      if (k < 3) await p.waitForFunction(y => +document.querySelector('.pc-hub i').textContent === y + 1, r.y, { timeout: 5000 }).catch(() => { throw new Error('the year did not turn from ' + r.y); });
    }
    if ((await rec(p)).answers.length) throw new Error('turning the moon was judged');
    if ((await want(p)).k !== 'moon') throw new Error('after Diwali there is no question');
  }
});

check('L3', 'a whole Chaand round by mouse: every date, distance and source on the sheet is the lists’ own', async ({ p }) => {
  let total = 0; const seen = new Set();
  for (let round = 0; round < 3; round++) {
    await mount(p, { level: 3 });
    let n = 0;
    for (let i = 0; i < 12 && !(await over(p)); i++) {
      if ((await want(p)).k === 'turn') { for (let k = 0; k < 4; k++) await p.click('.pc-btn'); }
      const w = await want(p), pre = await p.evaluate(() => document.querySelector('.pc').innerText.replace(/\s+/g, ' '));
      if (/days? (earlier|later)/i.test(pre)) throw new Error('the distance is on screen before the answer');
      const dots = await p.evaluate(() => [...document.querySelectorAll('.pc-date1')].map(e => +e.getAttribute('data-y')));
      if (dots.includes(w.y) || !dots.includes(w.y - 1)) throw new Error('asked ' + w.y + ' with the years ' + dots + ' on the rim');
      const s = await answer(p, true), by = earlier(w.prev, w.iso);
      if (s.kind !== 'right') throw new Error('the listed date was marked wrong: ' + w.id + ' ' + w.iso);
      if (!s.ans.includes(dayText(w.iso)) || !new RegExp('\\b' + Math.abs(by) + ' days? ' + (by > 0 ? 'earlier' : 'later')).test(s.ans)) throw new Error(w.id + ' ' + w.iso + ' (' + by + '): ' + s.ans);
      if (!/Source: Government of India holiday list for \d{4}, DoPT O\.M\. F\.No\./.test(s.text)) throw new Error('no O.M. on the sheet: ' + s.text);
      if (w.hijri && !/Decided by the moon’s sighting; the government list may move by a day\./.test(s.text)) throw new Error('the sheet does not say the moon decides');
      if (!w.hijri && w.id !== 'diwali') throw new Error(w.id + ' does not follow the moon alone');
      seen.add(w.id); n++; await aage(p);
    }
    const r = await ended(p);
    if (n < 6 || !r.done || r.done.asked !== n || r.done.firstTryRight !== n) throw new Error('L3 round of ' + n + ': ' + JSON.stringify(r.done));
    if (r.answers.some(a => a.skill !== 'panchang.moon' || !a.right || !/^moon:/.test(a.id)) || new Set(r.answers.map(a => a.id)).size !== n) throw new Error('reports: ' + JSON.stringify(r.answers.slice(0, 2)));
    total += n;
  }
  console.log(`         ${total} placements, ${seen.size} holidays`);
});

check('half', 'L3: right is nearer than half a year’s step, by the lists’ own average, and no further', async ({ p }) => {
  const FD = loadDates(), g = driftOf(FD).gaps, half = Math.floor(g.reduce((n, x) => n + x.by, 0) / g.length / 2);
  for (const [off, ok] of [[half, true], [-half, true], [half + 1, false], [-half - 1, false]]) {
    await mount(p, { level: 3, scope: { mode: 'chaand', set: ['muharram'] } });
    const w = await want(p), d = await p.evaluate(() => 0), start = Math.round((Date.parse(w.iso) - Date.parse(w.y + w.prev.slice(4))) / 864e5) + off;
    for (let k = 0; k < Math.abs(start); k++) await p.keyboard.press(start > 0 ? 'ArrowRight' : 'ArrowLeft');
    await p.keyboard.press('Enter'); const s = await sheet(p);
    if (!s || (s.kind === 'right') !== ok) throw new Error(`${Math.abs(off)} days ${off > 0 ? 'late' : 'early'} (half a step is ${half}) was marked ${s && s.kind}`);
  }
  console.log('         half a step: ' + half + ' days');
});

check('L3miss', 'a wrong date holds: where it was put, the listed date, the moon line, the O.M.; nothing new until Aage', async ({ p }) => {
  await p.evaluate(() => { window.IND_SFX && (window.IND_SFX.played.length = 0); });
  await mount(p, { level: 3, scope: { mode: 'chaand', set: ['id-ul-fitr'] } });
  const s = await answer(p, false), q0 = await p.evaluate(() => window.__q());
  if (s.kind !== 'miss' || !/Not quite\. You put it on \d+ [A-Z]/.test(s.text) || !s.aage) throw new Error('no full miss card: ' + s.text);
  if (!s.ans.includes(dayText(s.w.iso))) throw new Error('the miss card does not give the listed date: ' + s.ans);
  if (!/moon’s sighting/.test(s.text) || !/DoPT O\.M\. F\.No\./.test(s.text)) throw new Error('no moon line, or no source: ' + s.text);
  const c = await p.evaluate(() => ({ win: document.querySelectorAll('.pc-date1.win').length, you: document.querySelectorAll('.pc-you').length }));
  if (c.win !== 1 || c.you !== 1) throw new Error('the right place and the child’s are not both marked: ' + JSON.stringify(c));
  if (shotDir) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(shotDir, 'panchang-desk-L3-miss.png') }); }
  await p.waitForTimeout(3000);
  await press(p, false, await p.evaluate(d => window.__ring(d), s.w.deg));
  let r = await rec(p);
  if ((await p.evaluate(() => window.__q())) !== q0 || !(await sheetUp(p))) throw new Error('the miss did not hold');
  if (r.answers.length !== 1 || r.answers[0].right || r.answers[0].skill !== 'panchang.moon') throw new Error('answers: ' + JSON.stringify(r.answers));
  await p.keyboard.press('Enter'); await p.waitForTimeout(60);
  if (await sheetUp(p)) throw new Error('Enter did not press Aage');
  const played = await p.evaluate(() => (window.IND_SFX ? window.IND_SFX.played : []).filter(k => k === 'right' || k === 'wrong'));
  if (played.length) throw new Error('the engine played ' + played.join(', '));
  /* a holiday the list moved after the moon was sighted says so, from its own record: in its own year and the next */
  const FD = loadDates(); let told = 0;
  for (const h of FD.holidays.filter(h => h.calendar === 'hijri')) for (const d of h.dates.filter(d => d.moved && d.moved.length)) {
    const line = 'In ' + d.year + ' the list was changed after it came out: ' + d.moved.map(m => 'to ' + dayText(m.to)).join(', then ') + '.';
    for (const y of [d.year, d.year + 1]) {
      if (y < Math.min(...h.dates.map(x => x.year)) + 2) continue;      /* two years on the rim come first */
      await mount(p, { level: 3, scope: { mode: 'chaand', set: [h.id] }, again: ['moon:' + h.id + ':' + y] });
      let met = false;
      for (let i = 0; i < 6 && !(await over(p)) && !met; i++) { const t = await answer(p, true); if (t.w.y === y) { met = true; if (!t.text.includes(line)) throw new Error(h.id + ' ' + y + ' does not say "' + line + '": ' + t.text); told++; } await aage(p); }
      if (!met) throw new Error(h.id + ' ' + y + ' never came');
    }
  }
  if (!told) throw new Error('no change of the list was ever told');
});

check('L3keys', 'a whole Chaand round with the arrows and Enter alone', async ({ p }) => {
  await mount(p, { level: 3 });
  await p.evaluate(() => document.activeElement && document.activeElement.blur());
  for (let i = 0; i < 16 && !(await over(p)); i++) {
    const w = await want(p);
    if (w.k === 'turn') { await p.keyboard.press('Enter'); await p.waitForTimeout(30); continue; }
    let d = Math.round((Date.parse(w.iso) - Date.parse(w.y + w.prev.slice(4))) / 864e5);
    while (Math.abs(d) >= 5) { await p.keyboard.press(d > 0 ? 'ArrowUp' : 'ArrowDown'); d += d > 0 ? -5 : 5; }
    while (d) { await p.keyboard.press(d > 0 ? 'ArrowRight' : 'ArrowLeft'); d += d > 0 ? -1 : 1; }
    await p.keyboard.press('Enter'); await p.waitForTimeout(200); await p.keyboard.press('Enter'); await p.waitForTimeout(40);
  }
  const r = await ended(p);
  if (!r.done || r.done.asked < 6 || r.done.firstTryRight !== r.done.asked) throw new Error('L3 by keys: ' + JSON.stringify(r.done));
});

check('kyon', 'L4: four pictures with their lines; the wrong ones never something its families might do too', async ({ p }) => {
  const DOES = table('DOES'), ALSO = table('ALSO'), at = new Set(); let n = 0;
  for (let round = 0; round < 5; round++) {
    await mount(p, { level: 4 });
    await play(p, false, async s => {
      if (s.kind !== 'right') throw new Error(s.w.id + '’s own line was marked wrong'); n++;
    });
    const r = await rec(p); if (r.done.asked !== 8 || r.answers.some(a => a.skill !== 'panchang.why')) throw new Error('L4: ' + JSON.stringify(r.done));
    await mount(p, { level: 4 });
    for (let i = 0; i < 8; i++) {
      const o = await p.evaluate(() => ({ w: window.__want(), o: [...document.querySelectorAll('.pc-do')].map(e => ({ id: e.getAttribute('data-id'), t: e.querySelector('span:last-child').textContent })) }));
      if (o.o.length !== 4 || new Set(o.o.map(x => x.id)).size !== 4) throw new Error('not four different pictures');
      const bad = o.o.filter(x => x.id !== o.w.id && (ALSO[x.id] || []).includes(o.w.id)); if (bad.length) throw new Error(`"${DOES[bad[0].id]}" is offered as wrong for ${o.w.id}, whose families may do it too`);
      const off = o.o.filter(x => x.t.toLowerCase() !== DOES[x.id].toLowerCase()); if (off.length) throw new Error(off[0].id + ' is shown with another line: ' + off[0].t);
      at.add(o.o.findIndex(x => x.id === o.w.id)); await answer(p, true); await aage(p);
    }
  }
  if (at.size !== 4) throw new Error('the right picture sat only at ' + [...at].map(x => x + 1)); console.log('         ' + n + ' right answers, at all four places');
});

check('P4', 'equal weight: every festival’s card one size and type, colour by place and never by festival, no default first', async ({ p }) => {
  const firsts = { kab: new Set(), kyon: new Set(), mera: new Set() }, slot = [new Set(), new Set(), new Set(), new Set()];
  for (let i = 0; i < 6; i++) {
    for (const [level, sel, key] of [[4, '.pc-do', 'kyon'], [5, '.pc-chip:not(.more)', 'mera']]) {
      await mount(p, { level });
      const r = await p.evaluate(sel => {
        const els = [...document.querySelectorAll(sel)];
        return { n: els.length, first: els[0] && els[0].getAttribute('data-id'), bg: els.map(e => getComputedStyle(e).backgroundColor),
          sig: [...new Set(els.map(e => { const c = getComputedStyle(e), b = e.getBoundingClientRect(), d = e.querySelector('.pc-disc').getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height), Math.round(d.width), c.color, c.fontSize, c.fontWeight, c.fontFamily, c.opacity].join('|'); }))] };
      }, sel);
      if (r.n < 4) throw new Error(key + ': only ' + r.n + ' cards');
      if (r.sig.length !== 1) throw new Error(key + ': the cards differ: ' + r.sig.slice(0, 2).join('  vs  '));
      if (key === 'mera' && new Set(r.bg).size !== 1) throw new Error('mera: the chips are not one colour');
      if (key === 'kyon') r.bg.forEach((b, k) => slot[k].add(b));
      firsts[key].add(r.first);
    }
    await mount(p, { level: 1 }); firsts.kab.add((await want(p)).id);
  }
  if (slot.some(s => s.size !== 1)) throw new Error('a card’s colour goes with the festival, not with its place');
  for (const k of Object.keys(firsts)) if (firsts[k].size < 2) throw new Error(k + ': the same festival comes first every time: ' + [...firsts[k]]);
  /* in the year: festivals side by side in one month are drawn at one size */
  await mount(p, { level: 5 }); for (const k of [1, 2, 3]) await p.click(`.pc-chip:nth-child(${k})`);
  const sizes = await p.evaluate(() => [...new Set([...document.querySelectorAll('.pc-got[data-m="0"] circle.d')].map(c => c.getAttribute('r')))]); if (sizes.length !== 1) throw new Error('three in one month at ' + sizes);
  const s = ENGINE.replace(/\/\*[\s\S]*?\*\//g, ''), m = s.match(/biggest|main festival|most important|greatest festival/i);
  if (m) throw new Error('ranking copy in the engine: ' + m[0]);
});

check('holds', 'a wrong month holds with its card until Aage; the elephant goes on to the right one; no right/wrong from the engine', async ({ p }) => {
  await p.evaluate(() => { window.IND_SFX && (window.IND_SFX.played.length = 0); });
  await mount(p, { level: 1, reduced: false }); await p.waitForTimeout(200);
  const s = await answer(p, false), q0 = await p.evaluate(() => window.__q());
  if (s.kind !== 'miss' || !/Not quite\. Not [A-Z][a-z]+\./.test(s.text) || !s.ans || !s.aage || s.text.length < s.ans.length + 40) throw new Error('no full miss card: ' + s.text);
  await p.waitForTimeout(1300);
  const m = await p.evaluate(() => { const e = document.querySelector('.pc-ele').getBoundingClientRect(), w = document.querySelector('.pc-wheel').getBoundingClientRect(); return { no: document.querySelectorAll('.pc-m.pc-no').length, win: [...document.querySelectorAll('.pc-m.pc-win')].map(e => +e.getAttribute('data-m')), at: Math.round(((Math.atan2(e.top + e.height / 2 - w.top - w.height / 2, e.left + e.width / 2 - w.left - w.width / 2) * 180 / Math.PI + 450) % 360) / 30) % 12, got: [...document.querySelectorAll('.pc-got')].map(e => e.getAttribute('data-id')) }; });
  if (m.no !== 1 || JSON.stringify(m.win.sort((a, b) => a - b)) !== JSON.stringify(s.w.m)) throw new Error('the pick and the window are not marked: ' + JSON.stringify(m));
  if (!s.w.m.includes(m.at) || !m.got.includes(s.w.id)) throw new Error('the elephant is at month ' + m.at + ', the festival belongs in ' + s.w.m);
  await p.waitForTimeout(1800);
  await press(p, false, await p.evaluate(m => window.__tile(m), s.w.m[0]));
  let r = await rec(p);
  if ((await p.evaluate(() => window.__q())) !== q0 || !(await sheetUp(p))) throw new Error('the miss did not hold');
  if (r.answers.length !== 1 || r.answers[0].right || r.answers[0].skill !== 'panchang.when') throw new Error('answers: ' + JSON.stringify(r.answers));
  await p.keyboard.press('Enter'); await p.waitForTimeout(80);
  if ((await rec(p)).answers.length !== 1 || (await sheetUp(p))) throw new Error('Enter did not press Aage');
  if (await p.evaluate(id => !!document.querySelector('.pc-got[data-id="' + id + '"]'), s.w.id)) throw new Error('a missed festival was set in the year for the child');
  const played = await p.evaluate(() => (window.IND_SFX ? window.IND_SFX.played : []).filter(k => k === 'right' || k === 'wrong'));
  if (played.length) throw new Error('the engine played ' + played.join(', '));
});

check('retry', 'what was missed comes back once more before the round ends, and is not reported again', async ({ p }) => {
  for (const level of [1, 2, 3, 4]) {
    await mount(p, { level });
    let n = 0, back = 0, last = 0; const s = await answer(p, false), key = w => w.k + ':' + (w.id || w.ids) + ':' + (w.y || ''), k0 = key(s.w); await aage(p);
    for (let i = 1; i < 20 && !(await over(p)); i++) { const t = await answer(p, true); n = i; if (key(t.w) === k0) { back++; last = i; } await aage(p); }
    const r = await ended(p);
    if (back !== 1) throw new Error('L' + level + ': it came back ' + back + ' times');
    if (level !== 2 && last === n && n > 1) throw new Error('L' + level + ': it came back as the very last one');
    if (r.answers.length !== r.done.asked || r.done.asked !== n || new Set(r.answers.map(a => a.id)).size !== n || r.done.firstTryRight !== n - 1) throw new Error('L' + level + ': ' + n + ' more items, ' + r.answers.length + ' reports, ' + JSON.stringify(r.done));
  }
});

check('again', 'what was missed last time comes first, up to three, and only this level’s', async ({ p }) => {
  await mount(p, { level: 1, again: ['why:onam', 'when:holi', 'when:onam', 'when:diwali', 'when:lohri'] });
  const got = []; for (let i = 0; i < 4; i++) { const s = await answer(p, true); got.push(s.w.id); await aage(p); }
  if (got.slice(0, 3).join() !== 'holi,onam,diwali') throw new Error('L1 opened with ' + got);
  await mount(p, { level: 4, again: ['when:holi', 'why:chhath'] }); let w = await want(p); if (w.id !== 'chhath') throw new Error('L4 opened with ' + w.id);
  for (let k = 0; k < 4; k++) { await mount(p, { level: 2, again: ['season:pongal'] }); const ids = []; await play(p, false, async s => { if (s.w.ids) ids.push(...s.w.ids); }); if (!ids.includes('pongal')) throw new Error('L2 left Pongal’s month out'); }
  for (let k = 0; k < 4; k++) { await mount(p, { level: 3, again: ['moon:muharram:2022'] }); await play(p, false); const r = await rec(p); if (!r.answers.some(a => a.id === 'moon:muharram:2022')) throw new Error('L3 left Muharram 2022 out'); }
});

check('reports', 'one report an item, each with a label, a door that opens and a set; the sets are the forty of the long count', async ({ p }) => {
  const FD = loadDates(), ids = await p.evaluate(() => window.IND_UTSAV.festivals.map(f => f.id)), all = new Set(ids);
  FD.holidays.filter(h => h.calendar === 'hijri').forEach(h => { if (!h.utsav) all.add(h.id); });
  const of = await p.evaluate(() => window.IND_GAMES.filter(x => x.id === 'panchang')[0].set.of); if (all.size !== of) throw new Error('the long count says ' + of + '; there are ' + all.size + ' days to place');
  for (const level of [1, 2, 3, 4]) {
    await mount(p, { level }); const r = await play(p, false);
    if (!r.done || r.answers.length !== r.done.asked || r.done.asked < 6 || r.done.asked > 14) throw new Error('L' + level + ': ' + r.answers.length + ' reports, ' + JSON.stringify(r.done));
    for (const a of r.answers) {
      if (!a.label || a.firstTry !== true || !a.skill) throw new Error('L' + level + ': ' + JSON.stringify(a));
      if (!all.has(a.set)) throw new Error('L' + level + ': the set "' + a.set + '" is not one of the ' + of);
      const f = /^#\/festival\/(.+)$/.exec(a.door); if (!(f ? ids.includes(f[1]) && f[1] === a.set : a.door === '#/utsav')) throw new Error('L' + level + ': the door ' + a.door + ' for ' + a.set);
    }
  }
});

check('keyboard', 'whole rounds of L1, L2 and L4 with the arrows, Enter and the number keys alone', async ({ p }) => {
  for (const level of [1, 2, 4]) {
    await mount(p, { level });
    await p.evaluate(() => document.activeElement && document.activeElement.blur());
    for (let i = 0; i < 20 && !(await over(p)); i++) {
      const w = await want(p);
      if (w.k === 'does') await p.keyboard.press(String(1 + await p.evaluate(id => [...document.querySelectorAll('.pc-do')].findIndex(e => e.getAttribute('data-id') === id), w.id)));
      else if (w.k === 'home') {
        for (let s = 0; s < 14 && !(await sheetUp(p)); s++) {
          await p.keyboard.press('ArrowDown');
          const c = await p.evaluate(() => { const c = document.querySelector('.pc-cur'), M = window.IND_MAP.anchors, x = +c.getAttribute('cx'), y = +c.getAttribute('cy'); return Object.keys(M).filter(k => M[k][0] === x && M[k][1] === y)[0]; });
          if (w.keep.includes(c)) await p.keyboard.press('Enter');
        }
      } else for (const t of (w.times || [w.m])) {
        for (let s = 0; s < 13; s++) { const f = await p.evaluate(() => { const e = document.querySelector('.pc-m.pc-focus'); return e ? +e.getAttribute('data-m') : -1; }); if (t.includes(f)) break; await p.keyboard.press('ArrowRight'); }
        await p.keyboard.press('Enter'); await p.waitForTimeout(20);
      }
      if (!(await sheet(p, 2000))) throw new Error('L' + level + ': no answer by keys to ' + JSON.stringify(w)); await p.waitForTimeout(200);
      await p.keyboard.press('Enter'); await p.waitForTimeout(30);
    }
    const r = await ended(p);
    if (!r.done || r.done.asked < 8 || r.done.firstTryRight !== r.done.asked) throw new Error('L' + level + ' by keys: ' + JSON.stringify(r.done));
  }
});

check('drag', 'the elephant is dragged to its month, or to its state, and sets down what it carries; let go in the middle it goes back', async ({ p }) => {
  await mount(p, { level: 1, reduced: false }); await p.waitForTimeout(200);
  const mid = async () => { const b = await (await p.$('.pc-ele img')).boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  let c = await mid(), w = await want(p), to = await p.evaluate(m => window.__tile(m), w.m[0]);
  await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.mouse.move(c.x + 26, c.y + 6, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(400);
  if ((await rec(p)).answers.length) throw new Error('let go in the middle, it was judged');
  c = await mid(); await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.mouse.move((c.x + to.x) / 2, (c.y + to.y) / 2, { steps: 6 });
  const half = await mid(); if (Math.hypot(half.x - c.x, half.y - c.y) < 20) throw new Error('the elephant does not follow the finger');
  await p.mouse.move(to.x, to.y, { steps: 6 }); await p.mouse.up(); await sheet(p);
  let r = await rec(p); if (r.answers.length !== 1 || !r.answers[0].right) throw new Error('the drag did not place it: ' + JSON.stringify(r.answers));
  await mount(p, { level: 2, reduced: false }); await answer(p, true); await aage(p); await p.waitForTimeout(100);
  w = await want(p); c = await mid();
  for (const s of w.keep) { to = await p.evaluate(s => window.__state(s), s); await p.waitForTimeout(260); c = await mid(); await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.mouse.move((c.x + to.x) / 2, (c.y + to.y) / 2, { steps: 6 }); await p.mouse.move(to.x, to.y, { steps: 6 }); await p.mouse.up(); if (await sheet(p, 900)) break; }
  r = await rec(p); if (r.answers.length !== 2 || !r.answers[1].right) throw new Error('dragged home, and: ' + JSON.stringify(r.answers));
});

check('touch', 'whole rounds of all four judged levels on a touch phone, every tap a touch; the ghost click never presses Aage', async ({ browser, base }) => {
  const { ctx, p } = await phonePage(browser, base, PHONE);
  try {
    for (const level of [1, 2, 3, 4]) {
      await mount(p, { level });
      const s = await answer(p, false, true); await p.waitForTimeout(450);
      if (s.kind !== 'miss' || !(await sheetUp(p))) throw new Error('L' + level + ': the miss did not hold after a touch');
      const b = await (await p.$('.gx-sheet .gm-aage')).boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await p.waitForTimeout(80);
      if (await sheetUp(p)) throw new Error('L' + level + ': a touch on Aage did nothing');
      const r = await play(p, true); if (!r.done || r.done.asked < 6 || r.done.firstTryRight !== r.done.asked - 1) throw new Error('L' + level + ' by touch: ' + JSON.stringify(r.done));
    }
    /* THE GHOST CLICK: on a small phone Aage comes up under the finger that has just let July go */
    await p.setViewportSize(SMALL); await p.emulateMedia({ reducedMotion: 'reduce' });      /* with no slide the sheet is there at once */
    for (let k = 0, n = 0; k < 12 && n < 4; k++) {
      await mount(p, { level: 1 }); const w = await want(p), at = await p.evaluate(() => window.__tile(6)); if (w.m.includes(6)) continue; n++;
      await p.touchscreen.tap(at.x, at.y + 14); await p.waitForTimeout(450);
      const s = await sheetUp(p), r = await rec(p); if (r.answers.length !== 1) throw new Error('a touch on July gave ' + r.answers.length + ' answers');
      if (!s) throw new Error('the click after the touch pressed Aage: the miss was gone before it was read');
    }
    if (p.errs.length) throw new Error('page error: ' + p.errs[0]);
  } finally { await ctx.close(); }
});

check('mera', 'L5 is never marked, pays nothing, stores nothing: a family’s festivals stay in the room', async ({ p }) => {
  const all = () => p.evaluate(() => JSON.stringify([Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)]), Object.keys(sessionStorage).sort().map(k => [k, sessionStorage.getItem(k)])]));
  await mount(p, { level: 5 }); await p.waitForTimeout(900); const k0 = await all();      /* once the app has saved what it saves on opening any game */
  const look = () => p.evaluate(() => ({ m: (document.querySelector('.pc-q') || {}).textContent, pressed: document.querySelectorAll('.pc-chip[aria-pressed="true"]').length, got: document.querySelectorAll('.pc-got').length, ask: /ask your family/i.test(document.querySelector('#gamehost').innerText), n: document.querySelectorAll('.pc-chip:not(.more)').length }));
  if ((await look()).m !== 'January') throw new Error('it does not open on January');
  await p.click('.pc-chip:nth-child(1)'); await p.click('.pc-chip:nth-child(2)');
  let t = await look(); if (t.pressed !== 2 || t.got !== 2 || !t.ask) throw new Error('two picks, and: ' + JSON.stringify(t));
  await p.click('.pc-chip:nth-child(1)'); t = await look(); if (t.pressed !== 1 || t.got !== 1) throw new Error('a pick cannot be taken back');
  await press(p, false, await p.evaluate(() => window.__tile(9))); t = await look(); if (t.m !== 'October' || t.pressed) throw new Error('tapping October gave ' + JSON.stringify(t));
  const w = await p.evaluate(() => [...document.querySelectorAll('.pc-chip')].map(e => e.getAttribute('data-id')).filter(id => window.__fest(id)).filter(id => !window.__win(window.__fest(id)).includes(9))); if (w.length) throw new Error('October offers ' + w);
  if ((await p.evaluate(() => ['own-birthday', 'own-wedding', 'own-journey'].filter(id => !document.querySelector('.pc-chip[data-id="' + id + '"]')))).length) throw new Error('the family’s own days are not offered');
  await p.click('.pc-chip[data-id="own-birthday"]'); await p.click('.pc-done');
  await p.waitForFunction(() => window.__rec.done, null, { timeout: 9000 }).catch(() => {}); const r = await rec(p);      /* no Enter: the app's own title page behind this mount would take it as Start, and save */
  if (r.answers.length) throw new Error('Mera saal reported answers');
  if (!r.done || r.done.score != null || r.done.asked !== 0 || !r.done.unscored || !r.done.facts.some(f => f.n === 2)) throw new Error('Mera saal finished as ' + JSON.stringify(r.done));
  /* the app's own clock of active minutes may tick; nothing else may change, and nothing anywhere may name a day */
  const A = JSON.parse(k0), B = JSON.parse(await all()), was = Object.fromEntries(A[0].concat(A[1])), diff = B[0].concat(B[1]).filter(([k, v]) => was[k] !== v).map(x => x[0]).filter(k => k !== 'bizzing.activity');
  if (diff.length) throw new Error('a family’s year was written to storage: ' + diff);
  const tell = B[0].concat(B[1]).filter(([k, v]) => /own-birthday|own-wedding|own-journey|mera/i.test(k + v)).map(x => x[0]); if (tell.length) throw new Error('storage tells of the family’s days: ' + tell);
  /* nothing chosen is an ending too, and it is not a zero */
  await mount(p, { level: 5 }); await p.click('.pc-done'); const e = await ended(p); if (!e.done || e.done.facts.length || e.done.score != null) throw new Error('an empty year finished as ' + JSON.stringify(e.done));
  /* by the keys alone: a month, a chip, done */
  await mount(p, { level: 5 }); await p.evaluate(() => document.activeElement && document.activeElement.blur());
  const m0 = (await look()).m; for (let i = 0; i < 8 && (await look()).m === m0; i++) await p.keyboard.press('ArrowRight'); if ((await look()).m === m0) throw new Error('the arrows do not turn the year');
  for (let i = 0; i < 30 && !(await p.evaluate(() => document.activeElement.matches('.pc-chip:not(.more)'))); i++) await p.keyboard.press('Tab');
  await p.keyboard.press('Enter'); if ((await look()).pressed !== 1) throw new Error('Enter on a card does not set it in the year');
  /* and the engine has no way to storage at all */
  if (/localStorage|sessionStorage|IND_STORE[^;]*\.(save|set)/.test(ENGINE)) throw new Error('the engine reaches for storage');
});

check('phone', '390 × 844 and 360 × 640: the board fills the width; the sheet never covers the answer it is about; ≥ 44 px', async ({ browser, base }) => {
  for (const vp of [PHONE, SMALL]) {
    const { ctx, p } = await phonePage(browser, base, vp);
    const at = `${vp.width}×${vp.height}`;
    try {
      const lay = need => p.evaluate(need => {
        const box = s => { const l = [...document.querySelectorAll(s)]; if (!l.length) return null; const b = l.map(e => e.getBoundingClientRect()); return { l: Math.min(...b.map(x => x.left)), r: Math.max(...b.map(x => x.right)), t: Math.min(...b.map(x => x.top)), b: Math.max(...b.map(x => x.bottom)) }; };
        const card = document.querySelector('.gx-sheet .gx-card'), seen = [...document.querySelectorAll('#gframe button')].filter(b => b.offsetParent && b.getBoundingClientRect().width);
        return { w: innerWidth, h: innerHeight, top: card ? card.getBoundingClientRect().top : innerHeight, cardB: card ? card.getBoundingClientRect().bottom : 0, need: need.map(s => [s, box(s)]),
          small: seen.filter(b => { const x = b.getBoundingClientRect(); return x.width < 44 || x.height < 44; }).map(b => b.className), over: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth };
      }, need);
      const ok = (m, what, limit) => { if (m.over > 0) throw new Error(`${at} ${what}: ${m.over}px too wide`); if (m.small.length) throw new Error(`${at} ${what}: targets under 44 px: ${m.small}`);
        for (const [s, b] of m.need) { if (!b) throw new Error(`${at} ${what}: no ${s}`); if (b.t < -1 || b.l < -1 || b.r > m.w + 1 || b.b > (limit ? m.top : m.h) + 1) throw new Error(`${at} ${what}: ${s} ${Math.round(b.t)}–${Math.round(b.b)} is ${limit ? 'under the sheet (' + Math.round(m.top) + ')' : 'off the screen'}`); } };
      for (const level of [1, 2, 3, 4, 5]) {
        await mount(p, { level, scope: null });
        const view = { 1: '.pc-wheel', 2: '.pc-wheel', 3: '.pc-wheel', 4: '.pc-do', 5: '.pc-wheel' }[level], need = [view, '.pc-q'].concat(level === 5 ? ['.pc-chip', '.pc-done'] : level === 3 ? ['.pc-btn'] : []);
        let m = await lay(need); ok(m, `L${level}`); const b = m.need[0][1]; if (level !== 5 && b.r - b.l < Math.min(m.w * 0.9, 330) - 1) throw new Error(`${at} L${level}: the board is only ${Math.round(b.r - b.l)} px of ${m.w}`);
        if (shotDir) await p.screenshot({ path: path.join(shotDir, `panchang-${vp.width}-L${level}.png`) });
        if (level === 5) { for (let k = 0; k < 12; k++) { const cut = await p.evaluate(() => [...document.querySelectorAll('.pc-chip')].filter(e => [...e.children].some(x => x.scrollWidth > e.clientWidth)).map(e => e.textContent)); if (cut.length) throw new Error(`${at} L5: ${cut} is cut`); await p.evaluate(m => window.__tapMonth(m), k); } continue; }
        for (let i = 0; i < (level === 2 ? 3 : 4); i++) {
          const s = await answer(p, i === 2, true); await p.waitForTimeout(420);
          m = await lay([s.w.k === 'home' ? '.pc-st.pc-ok' : s.w.k === 'moon' ? '.pc-date1.win' : s.w.k === 'does' ? '.pc-do.pc-win' : '.pc-m.pc-win']); ok(m, `L${level} ${s.kind} (${s.w.id || s.w.ids})`, true);
          if (m.cardB > m.h + 1) throw new Error(`${at} L${level}: the sheet runs off the screen`);
          if (shotDir) await p.screenshot({ path: path.join(shotDir, `panchang-${vp.width}-L${level}-${i}.png`) });
          await aage(p);
        }
      }
      if (p.errs.length) throw new Error('page error: ' + p.errs[0]);
    } finally { await ctx.close(); }
  }
});

check('side', 'a phone on its side (844 × 390): the board, the question and the whole of the miss card, Aage with it', async ({ browser, base }) => {
  const { ctx, p } = await phonePage(browser, base, { width: 844, height: 390 });
  try {
    for (const level of [1, 2, 3, 4, 5]) {
      await mount(p, { level });
      const look = need => p.evaluate(need => { const out = []; need.forEach(s => { const l = [...document.querySelectorAll(s)]; if (!l.length) out.push('no ' + s); l.forEach(e => { const b = e.getBoundingClientRect(); if (b.width && (b.top < -1 || b.left < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1)) out.push(s + ' ' + Math.round(b.top) + '–' + Math.round(b.bottom)); if (/pc-chip/.test(s) && [...e.children].some(x => x.scrollWidth > e.clientWidth)) out.push('"' + e.textContent + '" is cut'); }); }); return out; }, need);
      let bad = await look(['.pc-q', level === 4 ? '.pc-do' : '.pc-wheel'].concat(level === 5 ? ['.pc-chip', '.pc-done'] : [])); if (bad.length) throw new Error('L' + level + ': ' + bad[0]);
      if (level === 5) { for (let m = 0; m < 12; m++) { await p.keyboard.press('ArrowRight'); bad = await look(['.pc-chip']); if (bad.length) throw new Error('L5: ' + bad[0]); } continue; }
      for (let i = 0; i < 3; i++) {
        const s = await answer(p, false, true); await p.waitForTimeout(350);
        bad = await look(['.gx-sheet .gm-aage', '.gx-sheet .gm-ans', s.w.k === 'does' ? '.pc-do.pc-win' : s.w.k === 'home' ? '.pc-st.pc-ok' : s.w.k === 'moon' ? '.pc-date1.win' : '.pc-m.pc-win']); if (bad.length) throw new Error(`L${level}, a miss (${s.w.id || s.w.ids}): ${bad[0]}`);
        if (shotDir) await p.screenshot({ path: path.join(shotDir, `panchang-side-L${level}-${i}.png`) });
        await aage(p);
      }
    }
    if (p.errs.length) throw new Error('page error: ' + p.errs[0]);
  } finally { await ctx.close(); }
});

check('night', 'every level reads at AA on the pixels, day and night: the question, a miss, a right answer', async ({ p }) => {
  for (const night of [false, true]) {
    await p.evaluate(n => { if (n) document.documentElement.setAttribute('data-mode', 'night'); else document.documentElement.removeAttribute('data-mode'); }, night);
    for (const level of [1, 2, 3, 4, 5]) {
      await mount(p, { level }); await p.waitForTimeout(150);
      const see = async w => { const m = await measureView(p, '#gframe *'); if (m.checked < 2) throw new Error('nothing was measured'); if (m.fails.length) throw new Error(`${night ? 'night' : 'day'} L${level}, ${w}: ${JSON.stringify(m.fails[0])}`); };
      await see('the question');
      if (level === 5) { await p.click('.pc-chip:nth-child(1)'); await see('a pick'); }
      else for (const right of [false, true]) { await answer(p, right); await p.waitForTimeout(450); await see(right ? 'right' : 'a miss'); if (shotDir) await p.screenshot({ path: path.join(shotDir, `panchang-desk-L${level}-${right ? 'right' : 'miss'}-${night ? 'night' : 'day'}.png`) }); await aage(p); }
      /* the wheel's own words, on whatever colour their month is */
      const low = await p.evaluate(() => {
        const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, L = c => { const m = c.match(/[\d.]+/g).map(Number); return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
        return [...document.querySelectorAll('.pc-m')].map((m, i) => { const t = document.querySelectorAll('.pc-ml')[i], a = L(getComputedStyle(m).fill), b = L(getComputedStyle(t).fill); return [t.textContent, (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)]; }).filter(x => x[1] < 4.5);
      });
      if (low.length) throw new Error(`${night ? 'night' : 'day'} L${level}: ${low[0][0]} at ${low[0][1].toFixed(2)}:1`);
    }
  }
  await p.evaluate(() => document.documentElement.removeAttribute('data-mode'));
});

check('clock', 'nothing moves on while the tab is hidden, and it does once the tab is back', async ({ p }) => {
  const hide = h => p.evaluate(h => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, h);
  await mount(p, { level: 1, reduced: false }); await p.waitForTimeout(300);
  const q0 = await p.evaluate(() => window.__q());
  await answer(p, true); await hide(true); await p.waitForTimeout(3600);
  const q1 = await p.evaluate(() => window.__q()); await hide(false);
  if (q1 !== q0) throw new Error('the game moved on while the tab was hidden');
  await p.waitForFunction(q => window.__q() !== q, q0, { timeout: 6000 }).catch(() => { throw new Error('the game did not move on once the tab came back'); });
  /* and a walk that was under way waits where it was */
  const w = await want(p), at = await p.evaluate(m => window.__tile(m), w.m[0]);
  await hide(true); await p.mouse.click(at.x, at.y); await p.waitForTimeout(900); if (await sheetUp(p)) throw new Error('the elephant walked on in a hidden tab'); await hide(false); if (!(await sheet(p))) throw new Error('it never arrived');
});

check('alone', 'with no stage passed (a chapter of the saga) it draws a board of its own height and plays through', async ({ p }) => {
  for (const [mode, view] of [['why', 'does'], ['kab', 'wheel'], ['season', 'wheel']]) {
    await p.evaluate(mode => {
      if (window.__td) { window.__td(); window.__td = null; } if (window.__st) { window.__st.destroy(); window.__st = null; }
      document.documentElement.removeAttribute('data-stage'); document.documentElement.removeAttribute('data-focus');
      const main = document.querySelector('#main'), h = document.createElement('div'); h.id = 'gamehost'; main.innerHTML = ''; main.appendChild(h);
      const rec = window.__rec = { answers: [], done: null }, g = window.IND_GAMES.filter(x => x.id === 'panchang')[0];
      window.__td = g.engine(h, { level: 1, reduced: true, scope: { mode, set: [] }, answer: r => rec.answers.push(r) }, r => { rec.done = r; });
    }, mode);
    await p.waitForTimeout(80);
    const m = await p.evaluate(() => { const r = document.querySelector('.pc').getBoundingClientRect(), b = document.querySelector('.pc-board').getBoundingClientRect(); return { v: document.querySelector('.pc').getAttribute('data-view'), h: r.height, w: r.width, bh: b.height, in: b.bottom <= r.bottom + 1 && b.right <= r.right + 1 }; });
    if (m.v !== view || m.h < 400 || m.bh < 250 || !m.in) throw new Error(mode + ': ' + JSON.stringify(m));
    await p.evaluate(() => document.querySelector('.pc').scrollIntoView());
    for (let i = 0; i < 20 && !(await rec(p)).done; i++) { const s = await answer(p, true); if (s.kind !== 'right') throw new Error(mode + ': marked wrong'); await aage(p); }
    const r = await rec(p); if (!r.done || r.done.firstTryRight !== r.done.asked || r.done.asked < 6) throw new Error(mode + ': ' + JSON.stringify(r.done));
  }
});

check('copy', 'no streak copy in the engine, no emoji, and "in many families", "ask your family"', async () => {
  const s = ENGINE.replace(/\/\*[\s\S]*?\*\//g, ''), m = s.match(/in a row|streak|×\s*\d|\d\s*×|multiplier/i) || s.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  if (m) throw new Error('found "' + m[0] + '"');
  for (const t of ['In many families', 'Ask your family']) if (!s.includes(t)) throw new Error('"' + t + '" is gone');
});

(async () => {
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
  const { chromium } = require('playwright');
  const server = await serve(), port = server.address().port, base = `http://127.0.0.1:${port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
  if (shotDir) fs.mkdirSync(shotDir, { recursive: true });
  let pass = 0, fail = 0;
  for (const c of CHECKS) {
    if (only && c.id !== only) continue;
    const ctx = await browser.newContext({ viewport: DESK, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    try {
      await boot(p, base);
      await c.fn({ p, ctx, base, browser });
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


/* PROVED BY BREAKING (each watched to fail, then restored):
     verbatim  a word added to the kite line · P2  only the first month marked · P1  rounds of two-month windows only
     ("a round's own odds are 16.7%") · many  done after one of its times · season  names that share no month ·
     keeptoo  the "keep it too" line taken out · map  one digit of J&K's outline; a transition on a state's stroke ·
     P3  2026's Id-ul-Fitr mis-copied; the drift typed as 11 · turn  a run that starts a year late · L3  the average
     said instead of the year's own distance · half  three days more allowed · L3miss  the moon line dropped ·
     L3keys  Enter left out · kyon  the ALSO table ignored (Holi's colours offered as wrong for Hola Mohalla) · P4  the
     chips unshuffled · holds  the miss moving on by itself · retry  the second go left out · again  only one brought
     back · reports  a long count of 38 · keyboard  the 4 key left out · drag  the elephant left standing · touch  the
     browser's own click let through · mera  a pick written to storage · phone  the board not moved clear of the sheet ·
     side  the card at its upright size · night  the small line in brown · clock  the walk running in a hidden tab ·
     alone  no height of its own · copy  "3 in a row" on a button.
   Caught real faults while the game was built: holds (a missed festival's emblem stayed in the year), retry (Bihu,
   in January and in April, was asked for its home twice in one round), night (13 px names on the chips at 4.48:1),
   side (Aage half off the screen; "Vijayadashami" cut). */
