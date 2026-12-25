#!/usr/bin/env node
/* check-nagar: Sabhyata, one city through thirteen ages (docs/35).

     rules     nothing is random; the same choices give the same city. An adviser that sees only what the child
               sees lights every lamp of every age; a town that arrives with almost nothing still can; no age ends in nobody
     evolve    EVERY BUILDING CHANGES WITH THE AGE: each of the nine kinds has its own picture and its own name in each of
               the thirteen ages; a new form is learned from one, copied by the rest, and does more than the old
     words     every fact is a path to a sourced line; no road stop can trap a child with nothing; no army of people
     page      the real page at five sizes: nothing scrolls, every control ≥ 44px and uncovered, nothing under 13px,
               AA on the pixels, day and night, on the title, the town, a card, a road, the seal, the stand, the look back
     play      a first hour by touch and an age by keyboard alone, through the page's own buttons; the save survives a reload

   Run: CHROME=… node tools/check-nagar.js [--only rules,page]      Parts of the browser run side by side. */
const fs = require('fs'), path = require('path'), APP = path.join(__dirname, '..', 'app');
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, ONLY = (arg('--only') || '').split(',').filter(Boolean), want = n => !ONLY.length || ONLY.includes(n);
const R = require('../app/nagar-rules.js'), bad = [], ok = [], check = (n, what, list) => { if (list.length) { bad.push(n); console.log(`  FAIL ${n.padEnd(8)} ${what}\n         ${[...new Set(list)].slice(0, 14).join('\n         ')}`); } else { ok.push(n); console.log(`  ok   ${n.padEnd(8)} ${what}`); } };
const load = f => { const window = {}; new Function('window', fs.readFileSync(path.join(APP, f), 'utf8'))(window); return window; };
const play = s => { while (!R.over(s)) { for (let i = 0, t; i < 5 && (t = R.tip(s)); i++) { s = { ...s, b: s.b.slice() }; R.put(s, t.p, t.at); } s = R.step(s).s; if (s.F < 1) return s; } return s; };

function rules() {
  const e = []; let s = R.start({});
  if (/Math\.random|Date\b/.test(fs.readFileSync(path.join(APP, 'nagar-rules.js'), 'utf8'))) e.push('the rules use chance or the clock');
  for (let a = 1; a <= 13; a++) {
    if (a > 1) s = R.start({ age: a, b: s.b, F: s.F });
    const one = play(s), two = play(s); if (JSON.stringify(one) !== JSON.stringify(two)) e.push(`age ${a}: the same choices gave two different cities`);
    s = one; const L = R.lamps(s); if (L.some(x => !x)) e.push(`age ${a}: following Mithu lights ${L.filter(Boolean).length} of ${L.length} lamps`);
    if (a > 1 && s.b.some(x => x.p !== 'gate' && x.f !== a && !x.keep)) e.push(`age ${a}: something was never changed to the new way`);
    if (a > 1) { const w = play(R.start({ age: a, b: [{ p: 'home', at: [2, 2], f: a - 1 }], F: 1 })), n = R.lamps(w).filter(Boolean).length; if (n < 3) e.push(`age ${a}: a town that arrives with one home can light only ${n}`); }
    let z = R.start({ age: a, b: s.b, F: s.F }); while (!R.over(z)) z = R.step(z).s; if (z.F < 1) e.push(`age ${a}: doing nothing leaves nobody`);
  }
  check('rules', 'no chance, thirteen ages that can be won, by a strong town and a weak one', e);
}
function evolve() {
  const e = [], N = load('data-nagar.js').IND_NAGAR, S = load('nagar-art.js').IND_NAGAR_ART.s, seen = {};
  for (let a = 1; a <= 13; a++) for (const p of R.KINDS) {
    const ids = p === 'home' ? (a === 1 ? ['home1a', 'home1b', 'home1c'] : [`home${a}a`, `home${a}b`]) : a === 1 && p === 'field' ? ['field1a', 'field1b', 'field1c'] : a === 1 && p === 'tank' ? ['tank1a', 'tank1b', 'tank1c', 'tank1d'] : a === 1 && p === 'gate' ? ['gate1a', 'gate1b'] : [p + a];
    ids.forEach(i => { const f = path.join(APP, 'art/nagar', i + '.webp'); if (!S[i] || !fs.existsSync(f)) return e.push(`${i}: no picture`); const h = require('crypto').createHash('md5').update(fs.readFileSync(f)).digest('hex'); if (seen[h]) e.push(`${i} is the same picture as ${seen[h]}`); seen[h] = i; if (!/^p\d|cart/.test(i) && !fs.existsSync(path.join(APP, 'art/nagar/t', i + '.webp'))) e.push(`${i}: nothing for the shelf`); });
    const f = ((N.AGES[a].f || {})[p] || [])[0]; if (!f) e.push(`age ${a}: the ${p} has no name of its own`);
  }
  /* a picture that is there and empty is a blank card on a child's shelf (tank8, 25 Dec 2026): every file is whole */
  const whole = d => fs.readdirSync(d, { withFileTypes: true }).forEach(f => { const q = path.join(d, f.name); if (f.isDirectory()) return whole(q); const b = fs.readFileSync(q); if (b.length < 400 || b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP' || b.readUInt32LE(4) + 8 !== b.length) e.push(`${path.relative(APP, q)} is broken (${b.length} bytes)`); });
  whole(path.join(APP, 'art/nagar'));
  for (const p of R.KINDS) { if (p === 'gate') continue; const n = new Set(N.AGES.slice(1).map(a => a.f[p][0])); if (n.size < 11) e.push(`${p}: only ${n.size} different names in thirteen ages`); }
  const b = [['home', [1, 1]], ['home', [3, 3]], ['field', [2, 2]], ['tank', [0, 0]]].map(x => ({ p: x[0], at: x[1], f: 1 }));
  for (let a = 2; a <= 13; a++) {
    let s = R.start({ age: a, b, F: 4 }); const cost = s.B; if (R.old(s).length !== 4) e.push(`age ${a}: the plan did not arrive in its old form`); if (R.can(s, 'home', [1, 1])) e.push(`age ${a}: an old home cannot be rebuilt where it stands`); if (R.can(s, 'field', [1, 1]) !== 'taken') e.push(`age ${a}: a field may be built over a home`);
    const was = R.room(s); s = { ...s, b: s.b.slice() }; R.put(s, 'home', [1, 1]); if (cost - s.B >= R.P.home.c && R.P.home.c > 1) e.push(`age ${a}: changing costs as much as building`); if (R.room(s) <= was) e.push(`age ${a}: the new home does nothing the old one did not`);
    const r = R.step(s).s; if (R.at(r, [3, 3]).f !== a) e.push(`age ${a}: the neighbours did not copy`); if (R.at(r, [2, 2]).f === a) e.push(`age ${a}: a field changed that nobody had learned`);
    if (!R.WATER[a]) e.push(`age ${a}: its water does nothing new`); const k = R.start({ age: a, b: b.map((x, i) => ({ ...x, keep: i ? 0 : 1 })), F: 4 }), kr = R.step((() => { const z = { ...k, b: k.b.slice() }; R.put(z, 'home', [3, 3]); return z; })()); if (R.at(kr.s, [1, 1]).f !== 1) e.push(`age ${a}: the building the child kept was changed`); if (!kr.ev.some(v => v.r === 'S' && String(v.at) === '1,1')) e.push(`age ${a}: the kept building tells no story`);
  }
  check('evolve', 'nine kinds × thirteen ages: a picture and a name each; learn one, the rest follow, the kept one never changes', e);
}
function words() {
  const e = [], N = load('data-nagar.js').IND_NAGAR, D = load('data-sabhyata.js').IND_SABHYATA, C = load('data-sabhyata-campaign.js').IND_SABHYATA_CAMPAIGN, site = i => D.sites.find(s => s.id === i);
  const fact = p => { const [a, b, c] = p.split('.'), s = site(a); return s && (b === 'more' ? (s.more || [])[+c] : s[b]); };
  if (!N.needs_review) e.push('the unchecked names no longer say so');
  N.AGES.forEach((a, i) => {
    if (!a) return; const r = a.road; [a.great, r.fact].forEach(p => { if (!fact(p)) e.push(`age ${i}: ${p} is not a fact`); if (!((site(p.split('.')[0]) || {}).sources || []).length) e.push(`age ${i}: ${p} has no source`); });
    [r.to, r.from].forEach(p => { if (!N.MAP[p] || !site(p)) e.push(`age ${i}: ${p} is not on the map`); }); if (r.stops.length !== 3) e.push(`age ${i}: ${r.stops.length} stops`);
    r.stops.forEach((s, k) => { if (![s[1], s[2]].some(o => Object.values(o[1]).every(v => v > 0))) e.push(`age ${i}, stop ${k + 1}: a child with nothing cannot pass`); [s[1], s[2]].forEach(o => { if (Object.entries(o[1]).reduce((x, y) => x + y[1] * (y[0] === 'K' ? 2 : 1), 0) < 1) e.push(`age ${i}, stop ${k + 1}: "${o[0]}" only costs`); }); });
    const q = (C.chapters[i - 1] || {}).riddles || []; if (q.length < 3) e.push(`age ${i}: ${q.length} riddles`); q.forEach(x => { if (!fact(x.aRef)) e.push(`${x.id}: ${x.aRef} is not a fact`); });
  });
  Object.entries(N.TROUBLE).forEach(([k, t]) => { const r = D.raids.find(x => x.id === t.raid); if (!r) e.push(`${k}: no words for it`); else if (!['beast', 'nature', 'mist'].includes(r.kind)) e.push(`${k} is an army of people`); }); R.AGE.forEach((a, i) => { if (i > 1 && !N.TROUBLE[a.t.id]) e.push(`age ${i}: its trouble has no name`); });
  const all = ['data-nagar.js', 'nagar.js', 'nagar-stand.js'].map(f => fs.readFileSync(path.join(APP, f), 'utf8')).join('\n'); [/\b(Mongol|Mughal army|Timur|invader|enemy kingdom|conquer)\b/i, /\bstreak\b/i].forEach(x => { const m = all.match(x); if (m) e.push(`says "${m[0]}"`); }); if (!/nobody inside the armour/.test(all)) e.push('the Grey Army no longer says it is nobody');
  check('words', 'every fact has a source, every road can be walked, and no enemy is a people', e);
}

const survey = () => {
  const out = [], root = document.querySelector('.ng'), top = [...root.querySelectorAll('.ng-ov')].pop() || [...root.children].slice(-1)[0], vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && +s.opacity > 0 ? r : null; };
  const scroller = e => { for (let x = e.parentElement; x && x !== root; x = x.parentElement) if (/(auto|scroll)/.test(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight + 1) return x; return null; };
  top.querySelectorAll('button,input').forEach(e => { const r = vis(e); if (!r) return; const n = (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 34); if (Math.min(r.width, r.height) < 43.5) out.push(`"${n}" is ${Math.round(r.width)} × ${Math.round(r.height)}`); if (scroller(e)) return; if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1) out.push(`"${n}" is off the screen`); if (e.disabled) return; const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (t && !e.contains(t) && !t.contains(e)) out.push(`"${n}" is under ${t.className || t.tagName}`); });
  const w = document.createTreeWalker(top, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.textContent.trim(), e = n.parentElement; if (!t || !vis(e) || e.closest('svg,.sr-only')) continue; if (parseFloat(getComputedStyle(e).fontSize) < 13) out.push(`"${t.slice(0, 24)}" is ${getComputedStyle(e).fontSize}`); const g = document.createRange(); g.selectNodeContents(n); const q = g.getBoundingClientRect(); if ((q.right > innerWidth + 1 || q.left < -1) && !e.closest('.ng-lanes')) out.push(`"${t.slice(0, 24)}" runs off the side`); const b = e.closest('button'); if (b) { const z = b.getBoundingClientRect(); if (q.right > z.right + 1 || q.left < z.left - 1 || q.bottom > z.bottom + 2) out.push(`"${t.slice(0, 24)}" spills out of its button`); } }
  top.querySelectorAll('.ng-side').forEach(e => { if (e.scrollHeight > e.clientHeight + 1) out.push(`the side is ${e.scrollHeight - e.clientHeight}px too tall`); }); const sd = top.querySelector('.ng-side'); if (sd && sd.getBoundingClientRect().bottom > innerHeight + 1) out.push('the side runs off the bottom'); if (document.documentElement.scrollWidth > innerWidth + 1) out.push('the page scrolls sideways'); return out;
};
const SIZES = [['phone', 390, 844, 1], ['small', 360, 640, 1], ['desk', 1280, 800, 0], ['tablet', 820, 1180, 1], ['side', 844, 390, 1]];

async function browser() {
  const { chromium } = require('playwright'), { serve } = require('./lib/game-mount'), { skipOnboarding } = require('./lib/onboard'), { measureView } = require('./lib/contrast');
  const server = await serve(), base = `http://127.0.0.1:${server.address().port}/`, br = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
  const boot = async (sz, night, live) => {
    const c = await br.newContext({ viewport: { width: sz[1], height: sz[2] }, hasTouch: !!sz[3], isMobile: !!sz[3], serviceWorkers: 'block', reducedMotion: live ? 'no-preference' : 'reduce' }), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('response', r => { if (r.status() === 404) p.errs.push('404 ' + r.url().replace(base, '')); });
    await p.goto(base, { waitUntil: 'networkidle' }); await skipOnboarding(p); if (night) await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'night')); await p.evaluate(() => { location.hash = '#/game/sabhyata'; }); await p.waitForFunction(() => window.__NAGAR, null, { timeout: 20000 }); await p.waitForTimeout(300); return p;
  };
  const seat = { title: () => window.__NAGAR.title(), intro: () => { window.__NAGAR.jump(3); }, town: () => { window.__NAGAR.shut(); window.__NAGAR.jump(9); window.__NAGAR.shut(); window.__NAGAR.set(() => {}); }, hold: () => window.__NAGAR.pick('home'), look: () => { window.__NAGAR.pick('home'); window.__NAGAR.build(window.__NAGAR.G.s.b[0].at); },
    riddle: () => { window.__NAGAR.shut(); window.__NAGAR.riddle(); }, answered: () => document.querySelector('.ng-ov .ng-o').click(), road: () => { window.__NAGAR.shut(); window.__NAGAR.road(); }, stop: () => document.querySelector('.ng-two [data-o=go]').click(), home: () => { for (let i = 0; i < 3; i++) document.querySelector('.ng-two .ng-o:not([disabled])').click(); },
    dig: () => window.__NAGAR.dig(), seal: () => { for (let i = 0; i < 40 && document.querySelector('.ng-two [data-o=b]'); i++) document.querySelector('.ng-two [data-o=b]').click(); }, stand: () => { window.__NAGAR.set(g => { g.dig = 1; }); window.__NAGAR.stand(); }, ending: () => { window.__NAGAR.shut(); window.__NAGAR.ending(); }, turn: () => { window.__NAGAR.shut(); window.__NAGAR.turn(); }, lookback: () => { window.__NAGAR.lookback(); } };
  const e = [], jobs = [];
  if (want('page')) SIZES.map(s => [s, false]).concat([[SIZES[0], true], [SIZES[2], true]]).forEach(([sz, night]) => jobs.push(async () => {
    const p = await boot(sz, night), tag = sz[0] + (night ? ' night' : '');
    for (const k of Object.keys(seat)) { await p.evaluate(seat[k]); await p.waitForTimeout(k === 'stand' ? 500 : 160); (await p.evaluate(survey)).forEach(x => e.push(`${tag} · ${k}: ${x}`)); if (/^(phone|desk)/.test(tag) && /title|town|road|answered|stand|ending|lookback/.test(k)) (await measureView(p, k === 'town' || k === 'title' ? '.ng *' : '.ng-ov *, .ng-two *, .ng-st *')).fails.forEach(x => e.push(`${tag} · ${k}: "${x.t.slice(0, 26)}" ${x.ratio}:1 (needs ${x.need})`)); }
    p.errs.forEach(x => e.push(`${tag}: ${x}`)); await p.context().close();
  }));
  const f = [];
  if (want('play')) jobs.push(async () => {   /* a first hour, by touch */
    const p = await boot(SIZES[0]), tap = s => p.locator(s).first().tap(); await tap('[data-a=play]'); await tap('.ng-ov .ng-go'); let guard = 0, copied = 0, before;
    const spot = async (k, c) => { await tap(`.ng-in [data-p=${k}]`); const q = await p.evaluate(c => window.__NAGAR.town.spot(c), c); await p.touchscreen.tap(q[0], q[1]); };
    const clear = async () => { for (let i = 0; i < 14; i++) { await p.waitForTimeout(90); const s = await p.evaluate(() => { const o = document.querySelector('.ng-ov .ng-o:not([disabled])'), n = [...document.querySelectorAll('.ng-ov .ng-go')].pop(), t = document.querySelector('.ng-two .ng-go,.ng-two .ng-o:not([disabled])'); return document.querySelector('.ng-ov') ? (n ? 'n' : o ? 'o' : '') : t ? 't' : ''; }); if (!s) return; const l = p.locator(s === 'n' ? '.ng-ov .ng-go' : s === 'o' ? '.ng-ov .ng-o:not([disabled])' : '.ng-two .ng-go,.ng-two .ng-o:not([disabled])'); await (s === 'n' ? l.last() : l.first()).tap(); } };
    const age = async () => { while (!(await p.evaluate(() => { const g = window.__NAGAR.G.s; return g.t >= (g.age === 1 ? 9 : 6); })) && guard++ < 20) { for (let i = 0; i < 4; i++) { const t = await p.evaluate(() => window.IND_NAGAR_RULES.tip(window.__NAGAR.G.s)); if (!t) break; await spot(t.p, t.at); } before = await p.evaluate(() => window.IND_NAGAR_RULES.old(window.__NAGAR.G.s).length); await tap('.ng-in [data-a=next]'); await p.waitForTimeout(130); copied += Math.max(0, before - await p.evaluate(() => window.IND_NAGAR_RULES.old(window.__NAGAR.G.s).length)); await clear(); } };
    await age(); let g = await p.evaluate(() => window.__NAGAR.G); if (!g.road || !g.dig || Object.keys(g.ask).length < 3) f.push(`touch: the first age ended with road ${g.road}, seal ${g.dig}, ${Object.keys(g.ask).length} riddles`); if (!g.s.gift) f.push('touch: nothing was brought home from the road');
    await tap('.ng-in [data-a=next]'); await tap('.ng-ov .ng-go'); await p.waitForTimeout(400); if (!(await p.$('.ng-st'))) f.push('touch: no stand at the end of the first age');
    for (let i = 0; i < 3; i++) { for (const l of await p.$$eval('.ng-lane', x => x.map(q => q.dataset.l))) await tap(`.ng-lane[data-l=${l}]`); if (i === 2) { const c = p.locator('[data-s=call]'); if (await c.isEnabled()) { await c.tap(); for (const l of await p.$$eval('.ng-lane:not(.ok)', x => x.map(q => q.dataset.l))) await tap(`.ng-lane[data-l=${l}]`); } } await tap('.ng-st [data-s=go]'); await p.waitForTimeout(700); } await tap('.ng-st [data-s=go]'); await p.waitForTimeout(150);
    g = await p.evaluate(() => window.__NAGAR.G); if (!(g.stood > 0)) f.push('touch: the stand left no lamps'); await tap('.ng-ov .ng-go'); await p.waitForTimeout(150); const c = g.s.b.find(x => x.p === 'home').at, q = await p.evaluate(c => window.__NAGAR.town.spot(c), c); await p.touchscreen.tap(q[0], q[1]); await tap('[data-a=turned]'); await p.waitForTimeout(400); g = await p.evaluate(() => window.__NAGAR.G);
    if (g.s.age !== 2) f.push(`touch: the age did not turn (still ${g.s.age})`); if (!g.s.b.some(x => x.keep && String(x.at) === String(c))) f.push('touch: the building the child kept was not kept'); if (g.s.b.some(x => x.f !== 1)) f.push('touch: the plan did not arrive in its old form'); await clear(); await age(); if (!copied) f.push('touch: no neighbour ever copied the new way');
    const a = JSON.stringify((await p.evaluate(() => window.__NAGAR.G)).s); await p.reload({ waitUntil: 'networkidle' }); await p.waitForFunction(() => window.__NAGAR, null, { timeout: 20000 }); if (JSON.stringify((await p.evaluate(() => window.__NAGAR.G)).s) !== a) f.push('touch: the save did not survive a reload'); p.errs.forEach(x => f.push('touch: ' + x)); await p.context().close();
  }, async () => {   /* an age by the keyboard alone, never touching the mouse */
    const p = await boot(SIZES[2]), k = async (...x) => { for (const y of x) await p.keyboard.press(y); }; await p.focus('[data-a=play]'); await k('Enter'); await p.waitForTimeout(150); await k('Enter'); await p.waitForTimeout(100);
    for (let i = 0; i < 9; i++) { for (let j = 0; j < 4; j++) { const t = await p.evaluate(() => window.IND_NAGAR_RULES.tip(window.__NAGAR.G.s)); if (!t) break; await k(String(R.KINDS.indexOf(t.p) + 1)); const at = await p.evaluate(() => { const h = window.__NAGAR.town.cur(); return h; }); if (at) f.push('keys: a plot was chosen before a key said so'); await k('ArrowUp'); const c = await p.evaluate(() => window.__NAGAR.town.cur()); for (let n = c[0]; n < t.at[0]; n++) await k('ArrowDown'); for (let n = c[0]; n > t.at[0]; n--) await k('ArrowUp'); for (let n = c[1]; n < t.at[1]; n++) await k('ArrowRight'); for (let n = c[1]; n > t.at[1]; n--) await k('ArrowLeft'); const b = await p.evaluate(() => window.__NAGAR.G.s.b.length); await k('Enter'); if (await p.evaluate(() => window.__NAGAR.G.s.b.length) !== b + 1) f.push(`keys: ${t.p} was not built`); }
      await k('n'); await p.waitForTimeout(150); for (let j = 0; j < 12 && await p.evaluate(() => !!(window.__NAGAR.over || window.__NAGAR.sub)); j++) { await k('Enter'); await p.waitForTimeout(60); } }
    if (!(await p.evaluate(() => window.IND_NAGAR_RULES.over(window.__NAGAR.G.s)))) f.push('keys: the age did not finish'); else { await k('n'); await p.waitForTimeout(100); await k('Enter'); await p.waitForTimeout(350); await k('ArrowUp', '4', 'ArrowRight'); const at = await p.evaluate(() => window.__NAGAR.sub.stand.q.at); if (Object.keys(at).length !== 2) f.push('keys: two animals could not be sent by the keys: ' + JSON.stringify(at)); }
    p.errs.forEach(x => f.push('keys: ' + x)); await p.context().close();
  }, async () => {   /* with motion on: the neighbours change one after another, and nothing can be pressed twice */
    const p = await boot(SIZES[2], false, true); await p.evaluate(() => { window.__NAGAR.jump(5); window.__NAGAR.shut(); }); const n = await p.evaluate(() => { const g = window.__NAGAR.G.s, h = g.b.find(x => x.p === 'home'); window.__NAGAR.pick('home'); window.__NAGAR.build(h.at); return window.IND_NAGAR_RULES.old(window.__NAGAR.G.s).length; });
    await p.click('.ng-in [data-a=next]'); await p.evaluate(() => { window.__NAGAR.next(); window.__NAGAR.next(); }); if (await p.evaluate(() => window.__NAGAR.G.s.t) !== 1) f.push('motion: a season could be skipped by pressing twice'); await p.waitForTimeout(400); if (!(await p.evaluate(() => window.__NAGAR.G.s.b.some(x => x.was === 4)))) f.push('motion: no neighbour waits its turn in its old face'); await p.waitForFunction(() => !window.__NAGAR.busy, null, { timeout: 9000 }); if (await p.evaluate(() => window.__NAGAR.G.s.b.some(x => x.was != null))) f.push('motion: a neighbour never changed'); if (await p.evaluate(() => window.IND_NAGAR_RULES.old(window.__NAGAR.G.s).length) >= n) f.push('motion: nothing was copied'); p.errs.forEach(x => f.push('motion: ' + x)); await p.context().close();
  });
  let i = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (i < jobs.length) { const j = jobs[i++]; try { await j(); } catch (x) { (want('play') ? f : e).push('stopped: ' + String(x.message).split('\n').slice(0, 2).join(' ')); } } }));
  if (want('page')) check('page', 'sixteen screens at five sizes, day and night: they fit, they can be pressed, they can be read', e); if (want('play')) check('play', 'a first hour by touch, an age by keyboard, the turn of an age, the save, and neighbours that change in turn', f);
  await br.close(); server.close();
}
(async () => { if (want('rules')) rules(); if (want('evolve')) evolve(); if (want('words')) words(); if (want('page') || want('play')) await browser(); console.log(`\n${ok.length} passed, ${bad.length} failed`); process.exit(bad.length ? 1 : 0); })();
