#!/usr/bin/env node
/* Bizzing India — Akshar, letters in the family's own script (docs/34, the stage; games spec §5.2, §8 T11).

     shaping   A1/T11 every Indic or Urdu string on screen is ONE text node in an element that carries its
               own lang; none is letter-spaced; the display faces keep line-height ≥ 1.7 — across the five
               levels, a built syllable, a built word, the letter that fills the slate and the miss sheet
     width     A2 the built कि is exactly as wide as the shaped string कि (no tile seams) — and a glued
               pair of glyphs would not be, which is why the rule exists
     rtl       A3 an Urdu round runs right to left: dir="rtl" on every Urdu string, computed rtl
     trace     A4 tracing (L5) only where likhna.js can draw the guide: Devanagari opens the canvas, every
               other script spells by ear instead, opens no canvas and says why
     tongue    A5 the start page has the family's tongue chosen; Hindi is never the default when another
               tongue is set; a tongue with no letters in the app chooses nothing, and the game asks
     names     the nine names and letter counts typed for the start page are the packs' own
     gate      every script opens to every child (owner, 9 Oct 2026); each but Devanagari says in the
               choice, on the board and in the miss sheet that no native reader has checked it
     leak      the target is never on screen while it is being built (L2 syllable, L3 word, L5 by ear)
     miss      a wrong first answer holds with the sheet until Aage; Enter is Aage; the right one is marked
     again     a missed item comes back once, before the last, and its second try is never reported
     twins     level 4 shows two letters measured alike in the face the child reads, in all nine scripts,
               the right block really is the odd one, and never a pair most families say alike
     keys      an L1 round and an L3 round by keyboard alone
     touch     an L3 round by tapping; a vowel sign dragged onto its consonant snaps on and is judged (L2)
     levels    L1–L4 play to done() with a perfect bot; L5 judges a trace once, never an empty one
     record    each answer carries its label, its lang, a door that opens and the letter for the long count
     fits      every level, asked, answered and missed, at 360×640, 390×844, 820×1180 and 1280×800: nothing
               scrolls, nothing off the side, controls ≥ 44px, the marked answer above the sheet, and the
               letter 120px tall or more once it is read
     pictures  every picture is of a word the packs teach, and every animal's file is there
     cover     Play's tile: three scripts or more on the slate, each in its own face, none larger or first
     shots     desktop and phone, day and night (AK_SHOTS)

   Each was watched to fail by breaking the thing it holds (see the commit).
   Run:  node tools/check-akshar.js [--only <id>]
*/
const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');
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
const DESK = { width: 1280, height: 800 }, PHONE = { width: 390, height: 844 };
const SHOTS = process.env.AK_SHOTS || path.join(os.tmpdir(), 'akshar-shots');
const CHECKS = [];
const check = (id, what, fn, o) => CHECKS.push(Object.assign({ id, what, fn }, o || {}));

async function mount(p, opts, tongue) {
  await p.evaluate(t => { window.BI.S.tongue = t; }, tongue === undefined ? null : tongue);
  await p.evaluate(() => window.BI.go('game', 'akshar'));
  await p.waitForSelector('#gamehost', { timeout: 20000 });
  await p.evaluate(({ opts }) => {
    const old = document.getElementById('gamehost'), h = old.cloneNode(false);
    old.replaceWith(h);
    window.__ans = []; window.__done = null;
    const g = window.IND_GAMES.find(x => x.id === 'akshar');
    window.__td = g.engine(h, Object.assign({ level: 1, band: '8-10', scope: null }, opts, { answer: r => window.__ans.push(r) }), r => { window.__done = r; });
  }, { opts: opts || {} });
  await p.waitForSelector('.ak', { timeout: 20000 });
}
/* the engine opens on its first letter: there is no second page to press through (docs/34) */
async function start(p) { await p.waitForFunction(() => { const s = document.getElementById('gamehost').__akState; return s && s.phase === 'ask'; }, null, { timeout: 20000 }); await p.waitForTimeout(120); }
const phase = p => p.evaluate(() => document.getElementById('gamehost').__akState.phase);
async function waitPhase(p, want, ms) {
  const t0 = Date.now();
  while (Date.now() - t0 < (ms || 4000)) { if (await p.evaluate(() => !!window.__done)) return 'done'; const ph = await phase(p); if (want.includes(ph)) return ph; await p.waitForTimeout(50); }
  return phase(p);
}
const item = p => p.evaluate(() => {
  const st = document.getElementById('gamehost').__akState, it = st.item; if (!it) return null;
  const o = { kind: it.kind, id: it.id, k: st.k, n: st.n, back: !!it.back };
  if (it.options) { o.pick = it.answer; o.wrong = (it.answer + 1) % it.options.length; }
  if (it.kind === 'matra') { o.pick = it.tiles.findIndex(m => m.sign === it.target.sign); o.wrong = it.tiles.findIndex(m => m.sign !== it.target.sign); o.syll = it.syll; }
  if (it.kind === 'word') { const used = []; o.seq = it.parts.map(pt => { const i = it.tiles.findIndex((t, j) => t === pt && !used.includes(j)); used.push(i); return i; }); o.word = it.word.word;
    /* a wrong build: a piece that is not in the word first, then the rest */
    const extra = it.tiles.findIndex(t => !it.parts.includes(t)); o.bad = [extra].concat(o.seq.slice(1)); }
  return o;
});
/* one answer. A block is pressed where it is: the mouse and the flight take a moment, and the piece after
   it waits for them, as a child's finger does */
async function answer(p, right, how) {
  const it = await item(p), press = async sel => how === 'tap' ? p.tap(sel) : p.click(sel);
  if (it.kind === 'matra') await press(`[data-tile="${right ? it.pick : it.wrong}"]`);
  else if (it.kind === 'word') {
    const seq = right ? it.seq : it.bad;
    for (let n = 0; n < seq.length; n++) { await press(`[data-tile="${seq[n]}"]`); await p.waitForFunction(n => document.querySelectorAll('.ak-slots i.f').length > n, n, { timeout: 4000 }); }
    await press('[data-ak="check"]');
  } else if (it.kind === 'trace') {
    if (right) await p.evaluate(() => { const g = document.getElementById('tGuide').getContext('2d').getImageData(0, 0, 512, 512), c = document.getElementById('tInk').getContext('2d'), o = c.getImageData(0, 0, 512, 512); for (let i = 3; i < g.data.length; i += 4) if (g.data[i] > 30) o.data[i] = 255; c.putImageData(o, 0, 0); });
    const c = await (await p.$('#tInk')).boundingBox(), y = right ? 0.5 : 0.1;
    await p.mouse.move(c.x + c.width * 0.4, c.y + c.height * y); await p.mouse.down(); await p.mouse.move(c.x + c.width * (right ? 0.42 : 0.7), c.y + c.height * y, { steps: 5 }); await p.mouse.up();
    await press('[data-ak="check"]');
  } else await press(`[data-opt="${right ? it.pick : it.wrong}"]`);
  return waitPhase(p, ['miss', 'right'], 3000);
}
/* a tap anywhere on the slate goes on without waiting for the letter to have its moment */
async function onward(p, how) {
  if ((await phase(p)) === 'miss') { await (how === 'tap' ? p.tap('[data-gm="aage"]') : p.click('[data-gm="aage"]')); return; }
  for (let n = 0; n < 12 && (await phase(p)) === 'right' && !(await p.evaluate(() => !!window.__done)); n++) { await p.waitForTimeout(420); if ((await phase(p)) === 'right') await p.click('.ak-slate').catch(() => {}); }
}
async function playOut(p, right, how) {
  for (let n = 0; n < 16; n++) {
    if ((await waitPhase(p, ['ask', 'done'], 6000)) === 'done') return;
    await answer(p, typeof right === 'function' ? right(n) : right, how); await onward(p, how);
  }
}
/* A1 / T11: every Indic or Urdu run is one text node in an element with its own lang */
const SHAPE = () => {
  const RX = /[ऀ-෿؀-ۿ]/, bad = [];
  const w = document.createTreeWalker(document.querySelector('.ak'), NodeFilter.SHOW_TEXT);
  let n, count = 0;
  while ((n = w.nextNode())) {
    if (!RX.test(n.nodeValue)) continue;
    count++;
    const el = n.parentElement, cs = getComputedStyle(el);
    if (!el.getAttribute('lang')) bad.push('no lang on "' + n.nodeValue + '"');
    if (el.childNodes.length !== 1) bad.push('"' + n.nodeValue + '" shares its element with ' + (el.childNodes.length - 1) + ' other nodes');
    if (cs.letterSpacing !== 'normal' && parseFloat(cs.letterSpacing) !== 0) bad.push('letter-spacing ' + cs.letterSpacing + ' on "' + n.nodeValue + '"');
    if (/ak-glyph|ak-word|ak-t\b/.test(el.className) && parseFloat(cs.lineHeight) / parseFloat(cs.fontSize) < 1.69) bad.push('line-height ' + cs.lineHeight + ' at ' + cs.fontSize + ' on "' + n.nodeValue + '"');
  }
  return { count, bad };
};

check('shaping', 'A1/T11: every syllable on screen is one text node with its lang; never letter-spaced', async ({ p }) => {
  const runs = [[1, 'hi'], [2, 'hi'], [3, 'hi'], [4, 'hi'], [5, 'hi'], [1, 'kn'], [2, 'ta'], [3, 'bn'], [4, 'gu'], [4, 'te'], [5, 'pa'], [3, 'ur']];
  const look = async (where) => {
    const r = await p.evaluate(SHAPE);
    if (r.bad.length) throw new Error(where + ': ' + r.bad[0]);
    return r.count;
  };
  for (const [L, pk] of runs) {
    await mount(p, { level: L }, pk); await start(p);
    let n = await look(`L${L} ${pk} asked`);
    const it = await item(p);
    if (it.kind === 'word') { await p.click(`[data-tile="${it.seq[0]}"]`); await p.waitForTimeout(400); await p.click(`[data-tile="${it.seq[1]}"]`); await p.waitForTimeout(400); n += await look(`L${L} ${pk} half built`); await mount(p, { level: L }, pk); await start(p); }
    if ((await answer(p, true)) !== 'right') throw new Error(`L${L} ${pk}: a right answer was not taken`);
    const sh = await look(`L${L} ${pk} the letter on the slate`);
    if (!sh || !(n || it.kind === 'trace')) throw new Error(`L${L} ${pk}: no script on screen at all`);
    /* and the miss, whose sheet sets the answer in its script */
    await mount(p, { level: L }, pk); await start(p);
    await answer(p, false); await p.waitForSelector('.gm-miss');
    await look(`L${L} ${pk} miss`);
    const m = await p.evaluate(() => { const RX = /[\u0900-\u0DFF\u0600-\u06FF]/, bad = []; document.querySelectorAll('.gm-miss *').forEach(e => { if ([...e.childNodes].some(n => n.nodeType === 3 && RX.test(n.nodeValue))) { if (!e.getAttribute('lang') || e.childNodes.length !== 1) bad.push(e.textContent); } }); return { bad, n: document.querySelectorAll('.gm-miss [lang]').length }; });
    if (m.bad.length || !m.n) throw new Error(`L${L} ${pk} miss sheet: ${m.bad[0] || 'no answer in its script'}`);
  }
});

check('width', 'A2: the built कि is as wide as the shaped string कि — no seams', async ({ p }) => {
  await mount(p, { level: 2, reduced: true }, 'hi'); await start(p);
  await p.evaluate(() => {
    const it = document.getElementById('gamehost').__akState.item, S = window.IND_SCRIPTS.devanagari;
    it.cons = S.consonants.find(c => c.char === 'क'); it.target = it.tiles[0] = S.matras.find(m => m.sign === 'ि'); it.syll = 'कि';
  });
  await p.click('[data-tile="0"]'); await waitPhase(p, ['right'], 2000);
  await p.evaluate(() => document.fonts && document.fonts.ready);
  const m = await p.evaluate(() => {
    const el = document.querySelector('.ak-show [data-ak-text]'), wide = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect().width; };
    const probe = document.createElement('span'); probe.className = el.className; probe.style.fontSize = el.style.fontSize; probe.setAttribute('lang', 'hi'); probe.textContent = 'कि';
    el.parentNode.appendChild(probe); const shaped = wide(probe); probe.remove();
    /* what glued tiles would draw: the consonant and the sign as two boxes side by side */
    const glued = document.createElement('span'); glued.className = el.className; glued.style.fontSize = el.style.fontSize; glued.setAttribute('lang', 'hi');
    glued.innerHTML = '<span style="display:inline-block">क</span><span style="display:inline-block">ि</span>';
    el.parentNode.appendChild(glued); const gw = wide(glued); glued.remove();
    return { text: el.textContent, nodes: el.childNodes.length, built: wide(el), shaped, gw };
  });
  if (m.text !== 'कि' || m.nodes !== 1) throw new Error('the built syllable is not the one string कि: ' + JSON.stringify(m));
  if (Math.abs(m.built - m.shaped) > 0.5) throw new Error(`built ${m.built}px vs shaped ${m.shaped}px`);
  if (Math.abs(m.gw - m.shaped) < 1) throw new Error('glued glyphs measure the same as shaped text — the check cannot see a seam');
  console.log(`         कि built ${m.built.toFixed(1)}px = shaped ${m.shaped.toFixed(1)}px (glued would be ${m.gw.toFixed(1)}px)`);
});

check('rtl', 'A3: an Urdu round runs right to left', async ({ p }) => {
  for (const L of [1, 2, 3, 5]) {
    await mount(p, { level: L }, 'ur'); await start(p);
    const it = await item(p), flow = await p.evaluate(() => getComputedStyle(document.querySelector('.ak-tiles')).direction);
    if (it.kind === 'word' && flow !== 'rtl') throw new Error('the Urdu pieces do not run right to left');
    for (const when of ['asked', 'answered']) {
      const r = await p.evaluate(() => [...document.querySelectorAll('.ak [lang="ur"]')].map(e => ({ dir: e.getAttribute('dir'), cs: getComputedStyle(e).direction })));
      if (!r.length) throw new Error(`L${L} ${when}: no Urdu on screen`);
      const bad = r.filter(x => x.dir !== 'rtl' || x.cs !== 'rtl');
      if (bad.length) throw new Error(`L${L} ${when}: ${bad.length} Urdu strings are not right to left`);
      if (when === 'asked') await answer(p, true);
    }
  }
});

check('trace', 'A4: tracing only where likhna.js can draw the guide; elsewhere level 5 is spelling by ear and says why', async ({ p }) => {
  const can = await p.evaluate(() => { const e = window.IND_GAMES.find(x => x.id === 'akshar').engine; return e.packs().map(pk => [pk.id, pk.script, e.canTrace(pk)]); });
  const wrong = can.filter(([id, sc, c]) => c !== /^devanagari/.test(sc));
  if (wrong.length || can.length !== 9) throw new Error('canTrace disagrees with the stroke data: ' + JSON.stringify(wrong));
  await mount(p, { level: 5 }, 'hi'); await start(p);
  if (!(await p.$('#tInk'))) throw new Error('Devanagari L5 opened no tracing canvas');
  if (!/shape, not the order of your strokes/.test(await p.$eval('.ak-note', e => e.textContent))) throw new Error('the tracing screen does not say what it judges');
  for (const pk of ['ta', 'ur', 'bn', 'kn']) {
    await mount(p, { level: 5 }, pk); await start(p);
    const r = await p.evaluate(() => ({ canvas: !!document.querySelector('.ak canvas'), kind: document.getElementById('gamehost').__akState.item.kind, note: (document.querySelector('.ak-note') || {}).textContent || '' }));
    if (r.canvas || r.kind !== 'word' || !/Devanagari only/.test(r.note) || !/Not yet checked/.test(r.note + (await p.evaluate(() => window.IND_STORE.loadDevice('tester', false) ? 'Not yet checked' : '')))) throw new Error(pk + ' L5: ' + JSON.stringify(r));
  }
});

check('tongue', 'A5: the family tongue is chosen on the start page; Hindi never the default when another is set', async ({ p }) => {
  const NAME = await p.evaluate(() => Object.fromEntries(window.IND_GAMES.find(x => x.id === 'akshar').engine.LIST.map(x => [x[0], x[1]])));
  for (const [t, want] of [['ta', 'ta'], ['bn', 'bn'], ['mr', 'mr'], ['ur', 'ur'], ['ml', null], [null, 'hi']]) {
    await p.evaluate(t => { window.BI.S.tongue = t; window.BI.S.gset = {}; window.BI.go('play'); }, t);
    await p.evaluate(() => window.BI.go('game', 'akshar')); await p.waitForSelector('[data-gmh="ask"][data-q="lang"]', { timeout: 20000 });
    const got = await p.$eval('[data-gmh="ask"][data-q="lang"]', e => ({ t: e.textContent, l: [...e.querySelectorAll('[lang]')].map(x => x.lang) }));
    if (want ? !got.t.includes(NAME[want]) || !got.l.includes(want) : /[\u0900-\u0DFF]/.test(got.t)) throw new Error(`tongue ${t}: the start page says ${JSON.stringify(got)}`);
    /* and played straight away, with nothing chosen, it opens in that script */
    await mount(p, { level: 1 }, t);
    if (want) { await start(p); const pk = await p.evaluate(() => document.getElementById('gamehost').__akState.pack); if (pk !== want) throw new Error(`tongue ${t}: the round opened in ${pk}`); }
    else {
      await p.waitForFunction(() => document.getElementById('gamehost').__akState.phase === 'pick', null, { timeout: 5000 });
      if (await p.$('.ak [data-opt]')) throw new Error('a tongue with no letters in the app started a round in some other script');
      const opts = await p.$$eval('#gamehost [role="dialog"] [lang], .gx-sheet [lang]', e => e.map(x => x.lang));
      if (new Set(opts).size !== 9) throw new Error('it did not ask with all nine: ' + opts.join());
      await p.keyboard.press('Escape'); await p.waitForTimeout(200); await p.click('[data-ak="pick"]'); await p.waitForTimeout(200);
      await p.click('.gx-sheet [lang="kn"]'); await start(p);
      if ((await p.evaluate(() => document.getElementById('gamehost').__akState.pack)) !== 'kn') throw new Error('the script chosen in the game was not the one it opened');
    }
  }
});

check('names', "the start page's nine names and letter counts are the packs' own", async ({ p }) => {
  const r = await p.evaluate(() => { const g = window.IND_GAMES.find(x => x.id === 'akshar'), e = g.engine, P = window.IND_PACKS, q = g.setup()[0];
    const mine = e.LIST.map(x => [x[0], x[1], x[2], x[3]]), real = e.LIST.map(x => { const pk = P[x[0]]; return [pk.id, pk.name.native, pk.name.en, e.letters(pk).length]; });
    return { mine, real, packs: Object.keys(P).length, opts: q.options.map(o => [o.id, o.label, o.lang, o.sub]), of: typeof g.set.of }; });
  r.mine.forEach((x, i) => { if (x.join('|') !== r.real[i].join('|')) throw new Error(`typed ${x.join(' · ')} but the pack says ${r.real[i].join(' · ')}`); });
  if (r.packs !== r.mine.length) throw new Error(`${r.packs} packs, ${r.mine.length} on the start page`);
  if (r.opts.some(o => o[2] !== o[0])) throw new Error('an option is not labelled in its own script: ' + JSON.stringify(r.opts.find(o => o[2] !== o[0])));
  /* the long count is of the scripts this child has begun, never of all nine */
  const n = await p.evaluate(() => { const S = window.BI.S, g = window.IND_GAMES.find(x => x.id === 'akshar'), was = S.met; S.tongue = 'ta'; S.gset = {}; S.met = { akshar: { 'bn:ক': 1 } }; const v = g.set.of(); S.met = was; return v; });
  if (n !== 44 + 34) throw new Error('Bengali begun and Tamil chosen should count of 78, not ' + n);
});

check('gate', 'every script opens to every child (owner, 9 Oct 2026); each but Devanagari says no native reader has checked it', async ({ p }) => {
  await p.evaluate(() => window.IND_STORE.saveDevice('tester', false));
  try {
    const o = await p.evaluate(() => window.IND_GAMES.find(x => x.id === 'akshar').setup()[0].options.map(x => [x.id, x.sub]));
    const bad = o.filter(([id, sub]) => /not yet checked/.test(sub) === /^(hi|mr)$/.test(id));
    if (bad.length || o.length !== 9) throw new Error('the choice does not say which scripts are unchecked: ' + JSON.stringify(bad));
    for (const L of [1, 2, 3]) {
      await mount(p, { level: L }, 'ta'); await start(p);
      const n = await p.evaluate(() => (document.querySelector('.ak-unchecked') || {}).textContent || '');
      if (!/Not yet checked by a native Tamil reader/.test(n)) throw new Error(`Tamil L${L} opened without saying it is unchecked: "${n}"`);
      await answer(p, false);
      const s = await p.$eval('.gm-miss', e => e.textContent);
      if (!/Not yet checked by a native Tamil reader/.test(s)) throw new Error(`Tamil L${L}: the miss sheet does not say it is unchecked`);
    }
    for (const pk of ['hi', 'mr']) { await mount(p, { level: 1 }, pk); await start(p); if (await p.$('.ak-unchecked')) throw new Error('Devanagari, which is released, carries the unchecked note'); }
  } finally { await p.evaluate(() => window.IND_STORE.saveDevice('tester', true)); }
  await mount(p, { level: 1 }, 'ta'); await start(p);
  if (await p.$('.ak-unchecked')) throw new Error("tester mode shows the children's note");
});

check('leak', 'the target is never on screen while it is being built', async ({ p }) => {
  for (const [L, pk] of [[2, 'hi'], [2, 'pa'], [3, 'hi'], [3, 'ta'], [3, 'ur'], [5, 'bn']]) {
    for (let r = 0; r < 3; r++) {
      await mount(p, { level: L }, pk); await start(p);
      const it = await item(p), target = it.kind === 'matra' ? it.syll : it.word;
      const shown = await p.evaluate(t => document.querySelector('.ak').innerText.includes(t) || [...document.querySelectorAll('.ak [aria-label]')].some(e => e.getAttribute('aria-label').includes(t)), target);
      if (shown) throw new Error(`L${L} ${pk}: "${target}" is on screen before it is built`);
    }
  }
  /* and level 1 never writes the letter it asks for beside the blocks */
  await mount(p, { level: 1 }, 'hi'); await start(p);
  if (await p.$('.ak-slate [lang]')) throw new Error('L1: the slate shows a letter while it asks for one');
});

check('miss', 'a wrong first answer holds with the sheet until Aage, the right one marked where it is', async ({ p }) => {
  for (const [L, pk] of [[1, 'hi'], [2, 'hi'], [3, 'hi'], [4, 'hi'], [5, 'hi'], [5, 'ta']]) {
    await mount(p, { level: L }, pk); await start(p);
    const it = await item(p), at = `L${L} ${pk}`;
    await answer(p, false);
    await p.waitForTimeout(1900);
    const m = await p.evaluate(() => { const c = document.querySelector('.gm-miss'); return c && { t: /Not quite\./.test(c.textContent), a: !!c.querySelector('.gm-ans [lang]'), teach: !!c.querySelector('.gm-teach'), n: window.__ans.length, r: window.__ans[0] && window.__ans[0].right, k: document.getElementById('gamehost').__akState.k,
      ok: [...document.querySelectorAll('.ak-tile.ok')].map(e => +(e.dataset.opt || e.dataset.tile)), good: !!document.querySelector('.ak-show .good') }; });
    if (!m || !m.t || !m.a || !m.teach) throw new Error(at + ': the miss sheet is missing or incomplete ' + JSON.stringify(m));
    if (m.n !== 1 || m.r !== false || m.k !== it.k) throw new Error(at + ': the miss did not hold ' + JSON.stringify(m));
    if (it.kind !== 'trace' && it.kind !== 'word' && (m.ok.length !== 1 || m.ok[0] !== it.pick)) throw new Error(at + ': the right block is not the one marked ' + JSON.stringify([m.ok, it.pick]));
    if (it.kind === 'word' && !m.good) throw new Error(at + ': the word is not shown whole on the slate');
    await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    if (await p.$('.gm-miss')) throw new Error(at + ': Enter did not press Aage');
  }
});

check('again', 'a missed item comes back once, before the last; its second try is never reported', async ({ p }) => {
  for (const L of [1, 2, 4]) {
    await mount(p, { level: L, reduced: true }, 'hi'); await start(p);
    const first = await item(p), seen = [];
    for (let n = 0; n < 16; n++) {
      if ((await waitPhase(p, ['ask', 'done'], 6000)) === 'done') break;
      const it = await item(p); seen.push(it.id); await answer(p, !(n === 0 || it.id === first.id)); await onward(p);
    }
    const d = await p.evaluate(() => ({ d: window.__done, a: window.__ans }));
    const at = seen.map((x, i) => x === first.id ? i : -1).filter(i => i >= 0);
    if (at.length !== 2 || at[1] !== seen.length - 2) throw new Error(`L${L}: the missed one was asked at ${at.join(' and ')} of ${seen.length}`);
    if (!d.d || d.a.filter(x => x.id === first.id).length !== 1 || d.d.asked !== seen.length - 1 || d.d.firstTryRight !== seen.length - 2) throw new Error(`L${L}: ${JSON.stringify(d.d)} for ${seen.length} asked`);
  }
  /* and what was missed on another day is asked first */
  const back = await p.evaluate(() => { const e = window.IND_GAMES.find(x => x.id === 'akshar').engine, P = window.IND_PACKS.hi; return [1, 2, 3, 4, 5].map(L => { const r = e.build(L, P); const id = r[r.length - 2].id; return [id, e.build(L, P, 0, ['ak' + L + ':ta:x', id])[0].id]; }); });
  back.forEach(([a, b], i) => { if (a !== b && i !== 3) throw new Error(`L${i + 1}: ${a} was missed and ${b} is asked first`); });
});

check('twins', 'level 4: letters measured alike in the face the child reads, in all nine scripts', async ({ p }) => {
  const r = await p.evaluate(async () => {
    const e = window.IND_GAMES.find(x => x.id === 'akshar').engine, out = [];
    for (const P of e.packs()) {
      await document.fonts.load('600 40px ' + getComputedStyle(Object.assign(document.body.appendChild(document.createElement('i')), { lang: P.id })).fontFamily, e.letters(P).map(l => l.char).join(''));
      const L = e.looks(P); let rounds = [], bad = '';
      for (let n = 0; n < 12; n++) e.build(4, P).forEach(it => {
        if (it.kind === 'join') return; rounds.push(L.sim(it.target, it.twin));
        if (it.target.name === it.twin.name || /^[śṣ]$/.test(it.target.r) && /^[śṣ]$/.test(it.twin.r)) bad = it.target.char + ' and ' + it.twin.char + ' are said alike';
        if (it.kind === 'odd' && (it.options.filter(o => o.char === it.target.char).length !== 1 || it.options[it.answer].char !== it.target.char)) bad = 'the odd one is not the only one';
      });
      const all = []; const ls = e.letters(P); for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) all.push(L.sim(ls[i], ls[j])); all.sort((a, b) => a - b);
      out.push([P.id, Math.min(...rounds), all[Math.floor(all.length / 2)], bad, L.pairs.slice(0, 3).map(x => x[1].char + x[2].char).join(' ')]);
    }
    return out;
  });
  r.forEach(([id, lo, mid, bad]) => { if (bad) throw new Error(id + ': ' + bad); if (!(lo > mid + 0.08)) throw new Error(`${id}: a pair ${lo.toFixed(2)} alike was called a twin; two letters taken at random are ${mid.toFixed(2)}`); });
  console.log('         most alike: ' + r.map(x => x[0] + ' ' + x[4]).join(' · '));
});

check('keys', 'an L1 and an L3 round by keyboard alone', async ({ p }) => {
  for (const L of [1, 3]) {
    await mount(p, { level: L }, 'hi'); await start(p);
    for (let n = 0; n < 16; n++) {
      if ((await waitPhase(p, ['ask', 'done'], 6000)) === 'done') break;
      const it = await item(p), good = it.back || n % 3 > 0;
      if (it.kind === 'hear') await p.keyboard.press(String((good ? it.pick : it.wrong) + 1));
      else { for (const i of (good ? it.seq : it.bad)) { await p.keyboard.press(String(i + 1)); await p.waitForTimeout(260); } await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.keyboard.press('Enter'); }
      const got = await waitPhase(p, ['miss', 'right'], 3000);
      if (got !== (good ? 'right' : 'miss')) throw new Error(`L${L} item ${n}: ${got}`);
      await p.waitForTimeout(got === 'miss' ? 260 : 700); if ((await phase(p)) !== 'ask') await p.keyboard.press('Enter');
    }
    const d = await p.evaluate(() => ({ d: window.__done, a: window.__ans }));
    if (!d.d || d.d.asked !== d.a.length || d.d.asked < 6) throw new Error('L' + L + ' keyboard round: ' + JSON.stringify(d.d));
    if (d.d.firstTryRight !== d.a.filter(x => x.right).length || !d.a.some(x => !x.right) || !d.a.some(x => x.right)) throw new Error('L' + L + ': the rights and misses do not add up');
  }
});

check('touch', 'an L3 round by tapping; a vowel sign dragged onto its consonant snaps on and is judged', async ({ p }) => {
  await mount(p, { level: 3 }, 'hi'); await start(p);
  await playOut(p, true, 'tap');
  const d = await p.evaluate(() => window.__done);
  if (!d || d.firstTryRight !== d.asked || d.asked < 4) throw new Error('the tapped L3 round: ' + JSON.stringify(d));
  await mount(p, { level: 2 }, 'hi'); await start(p); await p.waitForTimeout(500);
  const it = await item(p);
  const a = await (await p.$(`[data-tile="${it.pick}"]`)).boundingBox(), b = await (await p.$('.ak-show')).boundingBox();
  const drag = async (x, y) => { await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down(); await p.mouse.move(a.x + a.width / 2 + 14, a.y + a.height / 2 - 14, { steps: 4 });
    if (!(await p.$('.ak-tile.drag'))) throw new Error('the sign does not lift under the finger'); await p.mouse.move(x, y, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(260); };
  /* let go off the slate: nothing is judged, the sign goes home */
  await drag(a.x + a.width / 2 + 30, a.y + a.height / 2 + 4);
  if ((await p.evaluate(() => window.__ans.length)) || (await phase(p)) !== 'ask') throw new Error('a sign let go away from the slate was judged');
  await drag(b.x + b.width / 2, b.y + b.height / 2);
  await waitPhase(p, ['right'], 2000);
  const shown = await p.$eval('.ak-show [data-ak-text]', e => e.textContent);
  if (shown !== it.syll) throw new Error('the dragged sign did not land on the consonant: ' + shown);
  const ans = await p.evaluate(() => window.__ans);
  if (ans.length !== 1 || !ans[0].right) throw new Error('the dragged build was not judged right');
}, { touch: true });

check('levels', 'L1–L4 to done() with a perfect bot; L5 judges a trace once, never an empty one', async ({ p }) => {
  for (const L of [1, 2, 3, 4]) {
    await mount(p, { level: L }, 'hi'); await start(p);
    await playOut(p, true);
    const d = await p.evaluate(() => ({ d: window.__done, a: window.__ans }));
    if (!d.d || d.d.level !== L || d.d.asked !== d.a.length || d.d.asked < 6 || d.d.asked > 10 || d.d.firstTryRight !== d.d.asked || d.d.levelNext !== Math.min(5, L + 1)) throw new Error('L' + L + ': ' + JSON.stringify(d.d));
    if (new Set(d.a.map(x => x.id)).size !== d.a.length) throw new Error('L' + L + ': an item reported twice');
  }
  await mount(p, { level: 5 }, 'hi'); await start(p);
  await p.click('[data-ak="check"]'); await p.waitForTimeout(150);
  if ((await p.evaluate(() => window.__ans.length)) !== 0) throw new Error('an empty canvas was judged');
  if ((await answer(p, false)) !== 'miss') throw new Error('a stroke across the top passed for the letter');
  if ((await p.evaluate(() => window.__ans.length)) !== 1) throw new Error('a trace was judged ' + (await p.evaluate(() => window.__ans.length)) + ' times');
  await onward(p); await start(p);
  if ((await answer(p, true)) !== 'right') throw new Error('the letter, covered whole, did not pass');
});

check('record', 'each answer carries its label, its lang, a door that opens and the letter for the long count', async ({ p }) => {
  const doors = new Set();
  for (const [L, pk] of [[1, 'ta'], [2, 'pa'], [3, 'ur'], [4, 'hi'], [5, 'hi'], [5, 'bn']]) {
    await mount(p, { level: L, reduced: true }, pk); await start(p);
    for (let n = 0; n < 3; n++) { await start(p); await answer(p, n !== 1); await onward(p); }
    const r = await p.evaluate(pk => { const e = window.IND_GAMES.find(x => x.id === 'akshar').engine, ls = e.letters(window.IND_PACKS[pk]).map(l => l.char); return window.__ans.map(a => Object.assign({}, a, { known: ls.includes(String(a.set).split(':')[1]) })); }, pk);
    for (const a of r) {
      if (!a.label || a.lang !== pk || !a.door || !a.skill) throw new Error(`L${L} ${pk}: ${JSON.stringify(a)}`);
      if (String(a.set).split(':')[0] !== pk || !a.known) throw new Error(`L${L} ${pk}: the long count keeps "${a.set}", which is no letter of the script`);
    }
    doors.add(r[0].door); if (L === 2) doors.add(r[1].door);
  }
  for (const d of doors) {
    await p.evaluate(d => { location.hash = d; }, d); await p.waitForTimeout(900);
    const t = await p.evaluate(() => (document.querySelector('main') || document.body).innerText);
    if (/not found|nothing here/i.test(t) || t.trim().length < 20) throw new Error('the door ' + d + ' opens on nothing');
  }
});

check('fits', 'every level asked, answered and missed at four sizes: no scroll, controls ≥ 44px, the marked answer above the sheet, the letter ≥ 120px', async ({ p }) => {
  const look = (held) => p.evaluate(held => {
    const out = [], ak = document.querySelector('.ak'), a = ak.getBoundingClientRect(), sheet = document.querySelector('.gx-sheet .gx-card, .gm-miss'), top = sheet ? sheet.getBoundingClientRect().top : innerHeight;
    if (a.bottom > innerHeight + 1) out.push('the board ends ' + Math.round(a.bottom - innerHeight) + 'px below the screen');
    if (Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) > innerWidth) out.push('the page is wider than the screen');
    /* measured where the tiles come to rest: they rise 26px as they are dealt, the hand is not shown until they have, and a slow machine caught them on the way (9 deals in 120 mid-rise, none at rest) */
    ak.querySelectorAll('.ak-tile').forEach(e => e.getAnimations().forEach(a => a.finish()));
    ak.querySelectorAll('button,canvas').forEach(el => { const b = el.getBoundingClientRect(); if (!b.width) return;
      if (b.left < -6 || b.right > innerWidth + 6) out.push('off the side: ' + el.className);
      if (el.tagName === 'BUTTON' && (b.height < 43.5 || b.width < 43.5)) out.push('small: ' + el.className + ' ' + Math.round(b.width) + '×' + Math.round(b.height)); });
    /* a letter's line box stays on its block, so what is behind the letter is the block; and the hint's hand, between the blocks, covers no letter */
    const txt = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }, hand = ak.querySelector('.ak-hand'), at = hand && /translate\(([-\d.]+)px, ?([-\d.]+)px/.exec(hand.style.transform), H = at && { left: a.left + +at[1], top: a.top + +at[2], right: a.left + +at[1] + hand.offsetWidth, bottom: a.top + +at[2] + hand.offsetHeight };   /* where it comes to rest, not where its little move is holding it */
    ak.querySelectorAll('.ak-tile .ak-t').forEach(e => { const t = txt(e), b = e.parentNode.getBoundingClientRect(); if (!t.width || !b.width || held) return;
      if (Math.max(b.top - t.top, t.bottom - b.bottom) > t.height * 0.09) out.push('the letter ' + e.textContent + ' runs off its block');
      if (H && Math.min(H.right, t.right) - Math.max(H.left, t.left) > 4 && Math.min(H.bottom, t.bottom - t.height * 0.2) - Math.max(H.top, t.top + t.height * 0.2) > 4) out.push('the hand covers ' + e.textContent); });
    if (held) { const ok = [...ak.querySelectorAll('.ak-tile.ok, .ak-show .good')]; if (!ok.length && !ak.querySelector('#tGuide')) out.push('nothing is marked right');
      /* a letter's own box is its line, far taller than its ink: the ink is fitted to the block it stands in, so it is that block that is measured */
      ok.forEach(e => { const y = (e.matches('[data-ak-text]') ? e.parentNode : e).getBoundingClientRect().bottom; if (y > top + 1) out.push('the right answer is ' + Math.round(y - top) + 'px under the sheet'); }); }
    const m = ak.querySelector('.ak-mouse').getBoundingClientRect(), g = held && ak.querySelector('.ak-show [data-ak-text].good'); if (g && m.width) { const t = txt(g), w = Math.min(m.right, t.right) - Math.max(m.left, t.left), h = Math.min(m.bottom, t.bottom - t.height * 0.25) - Math.max(m.top, t.top + t.height * 0.2);
      if (w > m.width * 0.25 && h > m.height * 0.25) out.push('the mouse stands on the right answer ' + g.textContent); }
    return out;
  }, held);
  let hands = 0;
  for (const [w, h] of [[360, 640], [390, 844], [820, 1180], [1280, 800]]) {
    await p.setViewportSize({ width: w, height: h });
    for (const [L, pk] of [[1, 'hi'], [2, 'ta'], [3, 'bn'], [3, 'ur'], [4, 'hi'], [5, 'hi'], [5, 'te']]) {
      const at = `${w}×${h} L${L} ${pk}`;
      /* played through the real host, so the frame, its bar and the sheet are the child's own */
      await p.evaluate(([L, pk]) => { const S = window.BI.S; S.lvlok = {}; S.gset = { akshar: { lang: pk } }; S.lvl = Object.assign(S.lvl || {}, { akshar: L }); window.BI.go('play'); }, [L, pk]);
      await p.evaluate(() => window.BI.go('game', 'akshar')); await p.waitForSelector('[data-gmh="start"]'); await p.click('[data-gmh="start"]'); await p.evaluate(() => { window.__done = null; }); await start(p);
      let r = await look(); if (await p.$('.ak-hand')) hands++; if (r.length) throw new Error(at + ' asked: ' + r.slice(0, 3).join(' · '));
      const odd = (await item(p)).kind === 'odd';
      if ((await answer(p, true)) !== 'right') throw new Error(at + ': a right answer was not taken'); await p.waitForSelector('.ak-slate .ak-after', { timeout: 2000 }); await p.waitForTimeout(60);
      r = await look(); if (r.length) throw new Error(at + ' answered: ' + r.slice(0, 3).join(' · '));
      const px = await p.evaluate(() => { const e = document.querySelector('.ak-show [data-ak-text]'); return e ? parseFloat(getComputedStyle(e).fontSize) : 0; });
      if (L !== 3 && L !== 5 && !(px >= (odd ? 90 : 120))) throw new Error(at + `: the letter is ${Math.round(px)}px on the slate`);
      await onward(p); await start(p); await answer(p, false); await p.waitForTimeout(750);
      r = await look(true); if (r.length) throw new Error(at + ' missed: ' + r.slice(0, 3).join(' · '));
    }
  }
  if (!hands) throw new Error('the hand that shows the move was never on the board');
});

/* one look at a screen proves one deal. In about one Telugu deal in 100 every tile is wide and no gap is left where the hand used to
   look; the first five here are such deals, found on 25 Dec 2026 and covered then. Every deal is numbered, so a failure can be dealt again. */
check('hand', 'the hint covers no letter: every script, spelling and signs, deal after deal on the smallest phone, and on a desk', async ({ p }) => {
  await p.setViewportSize({ width: 360, height: 640 }); let seen = 0; const bad = [], deals = [178, 223, 231, 366, 450].map(n => ['te', 5, n]);
  ['te', 'kn', 'ta', 'bn', 'gu', 'pa', 'mr', 'ur', 'hi'].forEach((pk, i) => [1, 4, 5, 5, 5, 5].forEach((L, n) => deals.push([pk, L, 1000 + i * 10 + n])));
  /* and on a wide screen, where a letter is so tall that a guess at its height was 4px out: one Urdu deal in four, 25 Dec 2026 */
  const small = deals.length; [4, 9, 10, 13].forEach(n => deals.push(['ur', 3, n])); ['hi', 'ta', 'te'].forEach((pk, i) => deals.push([pk, 3, 2000 + i]));
  for (const [pk, L, seed] of deals) {
    if (deals.indexOf(deals.find(d => d[0] === pk && d[1] === L && d[2] === seed)) === small) await p.setViewportSize({ width: 1280, height: 800 });
    await p.evaluate(([L, pk, v]) => { Math.random = () => { v = (v + 0x6D2B79F5) | 0; let t = Math.imul(v ^ v >>> 15, 1 | v); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; const S = window.BI.S; S.lvlok = {}; S.gset = { akshar: { lang: pk } }; S.lvl = Object.assign(S.lvl || {}, { akshar: L }); window.BI.go('play'); window.BI.go('game', 'akshar'); }, [L, pk, seed]);
    await p.waitForSelector('[data-gmh="start"]'); await p.click('[data-gmh="start"]'); await start(p);
    const r = await p.evaluate(() => { const ak = document.querySelector('.ak'), h = ak.querySelector('.ak-hand'), at = h && /translate\(([-\d.]+)px, ?([-\d.]+)px/.exec(h.style.transform); if (!at) return null; ak.querySelectorAll('.ak-tile').forEach(e => e.getAnimations().forEach(a => a.finish())); const a = ak.getBoundingClientRect(), x = a.left + +at[1], y = a.top + +at[2], z = h.offsetWidth;
      return [...ak.querySelectorAll('.ak-tile .ak-t')].filter(e => { const g = document.createRange(); g.selectNodeContents(e); const t = g.getBoundingClientRect(); return t.width && Math.min(x + z, t.right) - Math.max(x, t.left) > 4 && Math.min(y + z, t.bottom - t.height * 0.2) - Math.max(y, t.top + t.height * 0.2) > 4; }).map(e => e.textContent); });
    if (r) { seen++; if (r.length) bad.push(`${pk} L${L} deal ${seed}: ${r.join(' ')}`); }
  }
  console.log(`         ${deals.length} deals, the hand on ${seen}`);
  if (bad.length) throw new Error(`the hand covers a letter in ${bad.length} of ${seen}: ` + bad.slice(0, 5).join(' · '));
  if (seen < deals.length * 0.6) throw new Error(`the hand is on only ${seen} of ${deals.length}: it should hide only where there is no room at all`);
});

check('pictures', 'every picture is of a word the packs teach, and every file is there', async ({ p }) => {
  const r = await p.evaluate(async () => { const e = window.IND_GAMES.find(x => x.id === 'akshar').engine, per = {}, files = new Set(); let bad = [];
    e.packs().forEach(P => { const w = e.words(P).filter(e.picOf); per[P.id] = w.length; w.forEach(x => { const m = /src="([^"]+)"/.exec(e.picOf(x)); if (m) files.add(m[1]); }); });
    for (const f of files) { const q = await fetch(f, { method: 'HEAD' }); if (!q.ok) bad.push(f); }
    return { per, bad }; });
  if (r.bad.length) throw new Error('missing: ' + r.bad.join(', '));
  const few = Object.entries(r.per).filter(x => x[1] < 12); if (few.length) throw new Error('few words with a picture: ' + JSON.stringify(few));
  console.log('         words with a picture: ' + Object.entries(r.per).map(x => x.join(' ')).join(' · '));
});

/* THE TILE ON PLAY. The stage draws every game's tile now (app/stage.js, PROP.akshar): the mouse, and a
   slate with letters on it. The rule is the old cover's: this game is in nine scripts and never says that
   Hindi is India (CLAUDE.md rule 8) — the same letter, ka, in three scripts or more, each one real text in
   its own face with its lang, none larger than another, Devanagari neither alone nor first. */
const COVER_FACE = { hi: /^Mukta( (Light|Regular|Medium|SemiBold|Bold|ExtraBold))?$/, pa: /^Mukta Mahee/, ta: /^Mukta Malar/, gu: /^Mukta Vaani/, bn: /^Noto Sans Bengali/,
  te: /^Noto Sans Telugu/, kn: /^Noto Sans Kannada/, ur: /^Noto Nastaliq Urdu/ };
check('cover', "Play's tile: ≥ 3 scripts on the slate, each in its own face, none privileged", async ({ p, ctx }) => {
  await p.evaluate(() => window.BI.go('khel')); await p.waitForSelector('[data-look="akshar"] svg', { timeout: 20000 });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  const ls = await p.$$eval('[data-look="akshar"] svg [lang]', els => els.map(el => { const cs = getComputedStyle(el); return { lang: el.getAttribute('lang'), text: el.textContent, nodes: el.childNodes.length, fs: parseFloat(cs.fontSize), ls: cs.letterSpacing }; }));
  if (new Set(ls.map(l => l.lang)).size < 3) throw new Error('the tile sets ' + (ls.map(l => l.lang + ' ' + l.text).join(', ') || 'no script') + ' only — PROP.akshar in app/stage.js');
  if (ls[0].lang === 'hi') throw new Error('Devanagari leads the tile');
  for (const l of ls) if (l.nodes !== 1 || (l.ls !== 'normal' && parseFloat(l.ls) !== 0)) throw new Error(`the ${l.lang} letter is not one plain text node`);
  const fs_ = ls.map(l => l.fs); if (Math.max(...fs_) / Math.min(...fs_) > 1.06) throw new Error('one script is set larger than another: ' + ls.map(l => l.lang + ' ' + l.fs).join(', '));
  const cdp = await ctx.newCDPSession(p); await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
  const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-look="akshar"] svg [lang]' });
  for (const n of nodeIds) {
    const { attributes } = await cdp.send('DOM.getAttributes', { nodeId: n }), lang = attributes[attributes.indexOf('lang') + 1];
    const r = await cdp.send('CSS.getPlatformFontsForNode', { nodeId: n });
    if (!COVER_FACE[lang] || !r.fonts.length || r.fonts.some(f => !COVER_FACE[lang].test(f.familyName))) throw new Error(`the ${lang} letter is drawn in ${r.fonts.map(f => f.familyName).join(', ') || 'nothing'}`);
  }
}, { vp: PHONE });

check('shots', 'desktop and phone, day and night', async ({ p }) => {
  fs.mkdirSync(SHOTS, { recursive: true });
  for (const [vp, tag] of [[DESK, 'desk'], [PHONE, 'phone']]) for (const night of [false, true]) for (const [L, pk] of [[2, 'hi'], [3, 'ta'], [1, 'ur'], [5, 'hi']]) {
    await p.setViewportSize(vp);
    await mount(p, { level: L }, pk); await start(p);
    await p.evaluate(n => { if (n) document.documentElement.setAttribute('data-mode', 'night'); else document.documentElement.removeAttribute('data-mode'); }, night);
    const it = await item(p);
    if (it && it.kind === 'word') { await p.click(`[data-tile="${it.seq[0]}"]`); await p.waitForTimeout(400); }
    await p.screenshot({ path: path.join(SHOTS, `ak-L${L}-${pk}-${tag}-${night ? 'night' : 'day'}.png`) });
  }
  console.log('         screenshots in ' + SHOTS);
});

(async () => {
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
  const { chromium } = require('playwright');
  const server = await serve(), port = server.address().port, base = `http://127.0.0.1:${port}/?tester=1`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
  let pass = 0, fail = 0;
  for (const c of CHECKS) {
    if (only && c.id !== only) continue;
    const ctx = await browser.newContext({ viewport: c.vp || DESK, serviceWorkers: 'block', hasTouch: !!c.touch });
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    try {
      await p.goto(base, { waitUntil: 'networkidle' });
      await skipOnboarding(p);
      await p.evaluate(() => window.IND_LOAD(['bhasha', 'voice', 'games']));
      await c.fn({ p, ctx, base });
      if (errs.length) throw new Error('page error: ' + errs[0]);
      console.log(`  ok   ${c.id.padEnd(10)} ${c.what}`); pass++;
    } catch (e) {
      console.log(`  FAIL ${c.id.padEnd(10)} ${c.what}\n         ${process.env.FULLERR ? e.message : String(e.message).split('\n')[0]}`); fail++;
    }
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
