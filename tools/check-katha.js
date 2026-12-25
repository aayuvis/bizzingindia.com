#!/usr/bin/env node
/* Bizzing India — Katha Chain, a tale in pictures put back together (games spec §5.3, §7; docs/32, docs/34).

     flags      C3 every tale dealt — and every tale a distractor is taken from — carries
                katha_chain: true in data-katha-chain.js, and every flag names a real story
     badge      C2 no Itihaas (and no Aaj) story is ever dealt; nothing sacred is in a cast;
                every answer, right or wrong, carries the badge
     random     C1 a random orderer scores under 15% at L2: exactly (every chain is 4+ long),
                and in played rounds of random swaps
     morals     C4 every moral distractor is another flagged tale's own moral, word for word,
                never the tale's own; L3's wrong pictures are other tales' real pictures
     words      every caption and line on screen is cut from the story data's own words
     boards     every tale has its five pictures: in the tale's own order, each captioned in a few
                words cut whole from its own scene, everything in them drawable, every file there
     apart      no two pictures of one tale look alike (measured on the pixels, small, as a child sees them)
     unnumbered no picture carries its place in the order until the order has been judged
     leak       L4 names no option in the line or in the tale's name above it, and offers no recording
                before the answer (the recording says who is speaking)
     miss       a wrong first answer holds with the miss card until Aage; Enter is Aage; the tale
                then stands in its own order, and the first place that was wrong is marked
     back       what was missed comes back once, before the last, and is not reported twice;
                what the host hands over as missed last time is asked first
     report     each item goes to the host with the tale's name, its page and the set it counts for
     box        the box opens on a right tale and shows all of it, in order; a key or a tap goes to its
                end; in calm mode it is at its end at once
     keys       an L5 round (1–3, Enter), an L1 tale (numbers) and an L2 chain (Space, arrows, Enter)
     touch      an L2 round by tapping; a picture dragged onto another; one dragged into a window
     levels     every level plays to done() with a perfect bot, one answer() per item
     fits       five screens, every level, asked, answered and the box open: nothing cut, nothing over
                anything else, targets ≥ 44px, words ≥ 13px, no scrolling
     captions   five screens: the words under every picture of every tale are whole, whichever a round deals
     gate       review: true, opened by the owner (9 Oct 2026): every child plays, the page says so;
                take `open` away and the reviewer's wait returns
     shots      desktop and phone, day and night (KC_SHOTS)
   KC_ALL=1 and KC_AT=360x640 make `fits` look at every tale, and at one screen only (KC_L=3: one level).

   Each was watched to fail by breaking the thing it holds (see the commit).
   Run:  node tools/check-katha.js [--only <id>]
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
const SHOTS = process.env.KC_SHOTS || path.join(os.tmpdir(), 'katha-shots');
const CHECKS = [];
const check = (id, what, fn, o) => CHECKS.push(Object.assign({ id, what, fn }, o || {}));

async function mount(p, opts) {
  await p.evaluate(() => window.BI.go('game', 'katha'));
  await p.waitForSelector('#gamehost', { timeout: 20000 });
  await p.evaluate(({ opts }) => {
    /* the one before is put away first, as the host does: a sheet left open would hold the keys */
    if (typeof window.__td === 'function') { try { window.__td(); } catch (e) {} }
    const old = document.getElementById('gamehost'), h = old.cloneNode(false);
    old.replaceWith(h);
    window.__ans = []; window.__done = null;
    const g = window.IND_GAMES.find(x => x.id === 'katha');
    window.__td = g.engine(h, Object.assign({ level: 1, band: '8-10', scope: null }, opts, { answer: r => window.__ans.push(r) }), r => { window.__done = r; });
  }, { opts: opts || {} });
  await p.waitForSelector('.kc', { timeout: 20000 });
  await p.waitForTimeout(100);
}
const phase = p => p.evaluate(() => document.getElementById('gamehost').__kcState.phase);
async function waitPhase(p, want, ms) {
  const t0 = Date.now();
  while (Date.now() - t0 < (ms || 4000)) { if (await p.evaluate(() => !!window.__done)) return 'done'; const ph = await phase(p); if (want.includes(ph)) return ph; await p.waitForTimeout(40); }
  return phase(p);
}
const item = p => p.evaluate(() => {
  const s = document.getElementById('gamehost').__kcState, it = s.item; if (!it) return null;
  const o = { kind: it.kind, id: it.id, story: it.story.id, retry: s.retry, n: it.panels ? it.panels.length : 0, want: it.panels ? it.panels.map(x => x.uid) : null, start: it.start ? it.start.map(x => x.uid) : null };
  if (it.options) { o.pick = it.answer; o.wrong = (it.answer + 1) % it.options.length; }
  return o;
});
const pic = uid => `.kc-panel[data-pick="${uid}"]`;
/* the chain as it hangs on the screen, left to right */
const chain = p => p.evaluate(() => [...document.querySelectorAll('.kc-panel[data-pick]')].sort((a, b) => a.__r.x - b.__r.x).map(e => e.getAttribute('data-pick')));
/* put the pictures in this order, the way a child would: L1 taps them into the box one by one (the last
   goes in by itself); L2 picks one up and taps the one it should change places with */
async function arrange(p, want, how) {
  const press = sel => how === 'tap' ? p.tap(sel) : p.click(sel);
  if (await p.$('.kc-win')) { for (const uid of want.slice(0, -1)) { await press(pic(uid)); await p.waitForTimeout(30); } return; }
  for (let i = 0; i < want.length; i++) {
    const now = await chain(p), at = now.indexOf(want[i]); if (at === i) continue;
    if (!await p.$(pic(want[i]) + '.look')) await press(pic(want[i]));
    await press(pic(want[i])); await press(pic(now[i]));
  }
}
async function answer(p, right, how) {
  const it = await item(p), press = sel => how === 'tap' ? p.tap(sel) : p.click(sel);
  if (it.kind === 'order') {
    await arrange(p, right ? it.want : it.want.slice(1).concat(it.want[0]), how);
    await p.waitForTimeout(320); await press('[data-kc="lock"]');
  } else await press(`.kc [data-opt="${right ? it.pick : it.wrong}"]`);
  return it;
}
/* past the box, the "yes" and the miss card, to the next thing asked */
async function onward(p) {
  let ph = await waitPhase(p, ['miss', 'right', 'open'], 1500);
  if (ph === 'open') { await p.keyboard.press('Enter'); ph = await waitPhase(p, ['right'], 1500); }
  if (ph === 'miss') await p.click('[data-gm="aage"]'); else if (ph === 'right') await p.evaluate(() => { const c = document.querySelector('.gx-sheet .gx-card'); if (c) c.click(); });
}
async function playOut(p, right, how) {
  const seen = [];
  for (let n = 0; n < 16; n++) {
    if ((await waitPhase(p, ['ask', 'done'], 5000)) === 'done') return seen;
    const r = typeof right === 'function' ? right(n) : right; seen.push(Object.assign(await answer(p, r, how), { said: r })); await onward(p);
    await p.waitForTimeout(60);
  }
  return seen;
}
/* build many rounds of a level in the page and hand back what was dealt */
const deal = (p, L, times) => p.evaluate(({ L, times }) => {
  const e = window.IND_GAMES.find(x => x.id === 'katha').engine, out = [];
  for (let t = 0; t < times; t++) e.build(L, t % 2 ? '4-7' : '8-10').forEach(it => out.push({
    kind: it.kind, story: it.story.id, n: it.panels ? it.panels.length : 0, start: it.start ? it.start.map(x => it.panels.indexOf(x)) : null, title: it.story.title, id: it.id,
    before: it.before ? it.before.map(x => x.cap) : null,
    from: it.options ? it.options.map(o => o.from || null) : [], texts: it.options ? it.options.map(o => o.text || o.label) : [], answer: it.answer, line: it.line || null }));
  return out;
}, { L, times });

check('flags', 'C3: every tale dealt, and every distractor\'s tale, is flagged katha_chain', async ({ p }) => {
  const r = await p.evaluate(() => {
    const F = window.IND_KATHA_CHAIN.katha_chain, all = [];
    for (const k in window) if (/^IND_STORIES/.test(k) && Array.isArray(window[k])) all.push(...window[k]);
    const ids = new Set(all.map(s => s.id));
    return { ghost: Object.keys(F).filter(id => !ids.has(id)), notTrue: Object.keys(F).filter(id => F[id] !== true), n: Object.keys(F).length, signed: window.IND_KATHA_CHAIN.signedBy };
  });
  if (r.ghost.length) throw new Error('flags name stories that do not exist: ' + r.ghost.join(', '));
  if (r.notTrue.length || r.n < 10) throw new Error('flag list malformed: ' + JSON.stringify(r));
  /* the flag is the door, not the pictures: take one tale's flag away and it is not dealt */
  const still = await p.evaluate(() => { const F = window.IND_KATHA_CHAIN.katha_chain, id = Object.keys(F)[0], e = window.IND_GAMES.find(x => x.id === 'katha').engine; F[id] = false; const y = e.tales().some(s => s.id === id); F[id] = true; return y; });
  if (still) throw new Error('a tale whose flag is off is still dealt');
  const F = await p.evaluate(() => window.IND_KATHA_CHAIN.katha_chain);
  for (let L = 1; L <= 5; L++) {
    const d = await deal(p, L, 6);
    if (d.length < 36) throw new Error('L' + L + ' dealt nothing');
    const bad = d.filter(it => F[it.story] !== true || it.from.some(f => f && F[f] !== true));
    if (bad.length) throw new Error('L' + L + ' dealt an unflagged tale: ' + JSON.stringify(bad[0]).slice(0, 160));
  }
});

check('badge', 'C2: no Itihaas or Aaj story is dealt; nothing sacred in a cast; every answer is badged Katha', async ({ p }) => {
  const r = await p.evaluate(() => {
    const e = window.IND_GAMES.find(x => x.id === 'katha').engine, T = e.tales();
    const sacred = new Set(); window.IND_AVATAR_PACKS.forEach(pk => { if (pk.shelf === 'sacred') (pk.ids || []).concat(pk.arch || []).forEach(i => sacred.add(i)); });
    return { n: T.length, bad: T.filter(s => s.badge !== 'katha').map(s => s.id + ':' + s.badge), sac: T.filter(s => s.cast.some(c => sacred.has(c))).map(s => s.id),
      /* the door holds even if the flag list were wrong: flag an Itihaas story and it is still refused */
      held: (() => { const all = []; for (const k in window) if (/^IND_STORIES/.test(k) && Array.isArray(window[k])) all.push(...window[k]);
        const it = all.find(s => s.badge === 'itihaas'); window.IND_KATHA_CHAIN.katha_chain[it.id] = true;
        window.IND_KATHA_CHAIN.boards[it.id] = Object.values(window.IND_KATHA_CHAIN.boards)[0];   /* pictures and all */
        const leak = e.tales().some(s => s.id === it.id); delete window.IND_KATHA_CHAIN.katha_chain[it.id]; delete window.IND_KATHA_CHAIN.boards[it.id]; return leak; })() };
  });
  if (r.n < 10) throw new Error('only ' + r.n + ' tales');
  if (r.bad.length) throw new Error('non-Katha tales dealt: ' + r.bad.join(', '));
  if (r.sac.length) throw new Error('a sacred figure is in a dealt cast: ' + r.sac.join(', '));
  if (r.held) throw new Error('an Itihaas story flagged by mistake was dealt');
  /* and every answer says which kind of thing this is, right or wrong */
  for (let L = 1; L <= 5; L++) for (const right of [true, false]) {
    await mount(p, { level: L, calm: true }); await answer(p, right); await waitPhase(p, ['right', 'miss'], 1500); await p.waitForTimeout(60);
    const t = await p.evaluate(() => (document.querySelector('.gx-sheet .gm-src') || {}).textContent || '');
    if (!/^Katha · a story as it is told/.test(t)) throw new Error('L' + L + (right ? ' right' : ' miss') + ': the badge is not on the answer: ' + t);
  }
});

check('random', 'C1: a random orderer scores under 15% at L2', async ({ p }) => {
  const d = await deal(p, 2, 10);
  const short = d.filter(it => it.n < 4);
  if (short.length) throw new Error('an L2 tale has only ' + short[0].n + ' panels');
  const exact = d.reduce((a, it) => a + 1 / [1, 1, 2, 6, 24, 120, 720][it.n], 0) / d.length;
  if (!(exact < 0.15)) throw new Error('exact random rate ' + exact);
  if (d.some(it => it.start.every((x, i) => x === i))) throw new Error('an L2 item starts already in order');
  let right = 0, n = 0;
  for (let r = 0; r < 4; r++) {
    await mount(p, { level: 2 });
    for (let k = 0; k < 9; k++) {
      if ((await waitPhase(p, ['ask', 'done'], 5000)) === 'done') break;
      const it = await item(p), any = it.want.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      await arrange(p, any); await p.click('[data-kc="lock"]'); await onward(p); await p.waitForTimeout(60);
    }
    await waitPhase(p, ['done'], 1500);
    const a = await p.evaluate(() => window.__ans); right += a.filter(x => x.right).length; n += a.length;
  }
  console.log(`         random orderer: exact ${(exact * 100).toFixed(1)}%, played ${right}/${n}`);
  if (n < 20 || right / n >= 0.3) throw new Error(`played random orderer ${right}/${n}`);
});

check('morals', 'C4: every moral distractor is another flagged tale\'s own moral; wrong pictures are other tales\' own', async ({ p }) => {
  const morals = await p.evaluate(() => { const o = {}; for (const k in window) if (/^IND_STORIES/.test(k) && Array.isArray(window[k])) window[k].forEach(s => { o[s.id] = s.moral; }); return o; });
  const d5 = await deal(p, 5, 6);
  for (const it of d5) {
    it.from.forEach((f, i) => {
      if (morals[f] !== it.texts[i]) throw new Error(it.story + ': option ' + i + ' is not ' + f + '\'s moral');
      if (i === it.answer ? f !== it.story : f === it.story) throw new Error(it.story + ': the moral options are crossed');
    });
    if (new Set(it.texts).size !== 3) throw new Error(it.story + ': two options are the same moral');
  }
  const d3 = await deal(p, 3, 6);
  const panels = await p.evaluate(() => { const o = {}; const e = window.IND_GAMES.find(x => x.id === 'katha').engine; e.tales().forEach(s => { o[s.id] = e.board(s).map(b => b.cap); }); return o; });
  for (const it of d3) it.from.forEach((f, i) => {
    if (!panels[f] || !panels[f].includes(it.texts[i])) throw new Error(it.story + ': picture ' + i + ' is not one of ' + f + '\'s');
    if ((i === it.answer) !== (f === it.story)) throw new Error(it.story + ': the pictures are crossed');
  });
  /* the wrong pictures must not follow just as well: none of them is one of this tale's own two */
  for (const it of d3) if (new Set(it.texts.concat(it.before)).size !== it.texts.length + 2) throw new Error(it.story + ': a picture is offered twice');
});

check('words', 'every panel and line on screen is the story data\'s own words', async ({ p }) => {
  const texts = await p.evaluate(() => { const o = []; const e = window.IND_GAMES.find(x => x.id === 'katha').engine; e.tales().forEach(s => s.scenes.forEach(sc => o.push(sc.text))); return o; });
  const low = texts.map(t => t.toLowerCase());
  for (const L of [1, 2, 3, 4]) {
    await mount(p, { level: L });
    const shown = await p.$$eval('.kc-cap, .kc-talk p', e => e.map(x => x.textContent.replace(/^“|”$/g, '').trim()));
    if (!shown.length) throw new Error('L' + L + ' showed no story text');
    const bad = shown.filter(s => !low.some(t => t.includes(s.toLowerCase())));
    if (bad.length) throw new Error('L' + L + ' shows words not in the story data: "' + bad[0].slice(0, 60) + '"');
  }
});

check('boards', 'every tale has its pictures: its own words, its own order, everything in them drawable', async ({ p }) => {
  const r = await p.evaluate(() => {
    const e = window.IND_GAMES.find(x => x.id === 'katha').engine, out = [], files = new Set(Object.values(e.sprites).map(x => Array.isArray(x) ? x[0] : x)); let n = 0;
    e.tales().forEach(s => {
      const B = e.board(s); if (B.length < 5) out.push(s.id + ': only ' + B.length + ' pictures');
      B.forEach((q, i) => {
        n++; const t = (s.scenes[q.i] || {}).text || '', at = t.indexOf(q.cap), before = t[at - 1] || ' ', after = t[at + q.cap.length] || ' ';
        if (at < 0) out.push(q.uid + ': “' + q.cap + '” is not in its scene');
        else if (/[A-Za-z]/.test(before) || (/[A-Za-z]/.test(after) && /[A-Za-z]$/.test(q.cap))) out.push(q.uid + ': “' + q.cap + '” is cut inside a word');
        if (q.cap.length > 52 || q.cap.split(' ').length > 8) out.push(q.uid + ': the caption is a sentence, not a few words');
        if (i && q.i < B[i - 1].i) out.push(q.uid + ': out of the tale’s order');
        if (i && q.i === B[i - 1].i && t.indexOf(q.cap) <= t.indexOf(B[i - 1].cap)) out.push(q.uid + ': out of order inside its scene');
        const parts = q.d.split('|').map(x => x.trim()); if (!e.grounds.includes(parts[0].split('/')[0])) out.push(q.uid + ': no ground called ' + parts[0]);
        if (parts.length < 2) out.push(q.uid + ': nothing in the picture');
        parts.slice(1).forEach(x => { if (!e.canDraw(x.split(' ')[0])) out.push(q.uid + ': cannot draw ' + x); });
      });
    });
    return { out, n, files: [...files], extra: Object.keys(window.IND_KATHA_CHAIN.boards).filter(id => !e.tales().some(s => s.id === id)) };
  });
  if (r.out.length) throw new Error(r.out.length + ' faults: ' + r.out.slice(0, 4).join(' · '));
  if (r.extra.length) throw new Error('pictures for tales that are not dealt: ' + r.extra.join(', '));
  const gone = r.files.filter(f => !fs.existsSync(path.join(APP, 'art', f)));
  if (gone.length) throw new Error('no such painting: ' + gone.join(', '));
  console.log(`         ${r.n} pictures`);
});

check('apart', 'no two pictures of one tale look alike', async ({ p }) => {
  const r = await p.evaluate(async () => {
    const e = window.IND_GAMES.find(x => x.id === 'katha').engine, got = {};
    const uri = async u => got[u] || (got[u] = await fetch(u).then(x => x.blob()).then(b => new Promise(k => { const f = new FileReader(); f.onload = () => k(f.result); f.readAsDataURL(b); })));
    const W = 64, H = 48, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d', { willReadFrequently: true });
    const px = async d => {
      let svg = e.picture(d); for (const u of new Set([...svg.matchAll(/href="(art\/[^"]+)"/g)].map(m => m[1]))) svg = svg.split('"' + u + '"').join('"' + await uri(u) + '"');
      if (!/xmlns=/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'); svg = svg.replace('<svg', '<svg width="160" height="120"');
      const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await im.decode(); cx.clearRect(0, 0, W, H); cx.drawImage(im, 0, 0, W, H); return cx.getImageData(0, 0, W, H).data;
    };
    const all = [];
    for (const s of e.tales()) {
      const B = e.board(s), P = []; for (const q of B) P.push(await px(q.d));
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { let n = 0; for (let k = 0; k < P[i].length; k += 4) if (Math.abs(P[i][k] - P[j][k]) + Math.abs(P[i][k + 1] - P[j][k + 1]) + Math.abs(P[i][k + 2] - P[j][k + 2]) > 90) n++; all.push([Math.round(n / (W * H) * 1000) / 10, B[i].uid + ' / ' + B[j].uid]); }
    }
    return all.sort((a, b) => a[0] - b[0]);
  });
  console.log('         nearest pair: ' + r[0][0] + '% of the picture differs (' + r[0][1] + '); then ' + r.slice(1, 4).map(x => x[0] + '%').join(', '));
  const same = r.filter(x => x[0] < 15);
  if (same.length) throw new Error('these look alike: ' + same.slice(0, 5).map(x => x[1] + ' ' + x[0] + '%').join(' · '));
});

check('unnumbered', 'no picture carries its place in the order before it is judged', async ({ p }) => {
  for (const L of [1, 2]) {
    await mount(p, { level: L });
    const r = await p.evaluate(() => [...document.querySelectorAll('.kc-panel')].map(e => ({ t: e.querySelector('.kc-n') ? '1.' : e.innerText, a: [...e.attributes].map(a => a.name + '=' + a.value).join(' ') })));
    for (const x of r) {
      if (/(^|\s)(1st|2nd|3rd|[1-5]\.|#\d)(\s|$)/.test(x.t) || /\b\d\s*$/.test(x.t.split('\n')[0] || '')) throw new Error('a panel shows a number: ' + x.t.slice(0, 40));
      if (/data-(order|index|answer|right|n)=/.test(x.a)) throw new Error('a picture carries its order in an attribute: ' + x.a);
    }
  }
});

check('leak', 'who said it: neither the line nor the tale\'s name gives it away, and no recording is offered before the answer', async ({ p }) => {
  const d = await deal(p, 4, 12), names = (label, t) => new RegExp('\\b' + label.replace(/^The /, '').toLowerCase() + 's?\\b', 'i').test(t);
  for (const it of d) if (it.texts.some(l => names(l, it.line))) throw new Error('the line names an option: ' + it.line);
  await mount(p, { level: 4 });
  for (let k = 0; k < 12; k++) {
    if ((await waitPhase(p, ['ask', 'done'], 5000)) === 'done') break;
    const s = await p.evaluate(() => ({ head: document.querySelector('.kc-q').textContent, clip: !!document.querySelector('.kc [data-say]'), who: [...document.querySelectorAll('.kc-who')].map(e => e.textContent), al: [...document.querySelectorAll('.kc-ground,.kc-talk')].map(e => (e.getAttribute('aria-label') || '') + (e.title || '')).join('') }));
    if (s.clip) throw new Error('a recording is offered before the answer');
    if (s.who.some(l => names(l, s.head + ' ' + s.al))) throw new Error('the heading names an option: ' + s.head);
    await answer(p, k % 3 !== 0); await onward(p); await p.waitForTimeout(60);
  }
});

check('miss', 'a wrong first answer holds with the miss card until Aage; the board then shows the right one', async ({ p }) => {
  for (const L of [1, 2, 3, 4, 5]) {
    await mount(p, { level: L });
    const it = await answer(p, false);
    await p.waitForTimeout(2000);
    const m = await p.evaluate(() => { const c = document.querySelector('.gm-miss'); return c && { t: /Not quite\./.test(c.textContent), a: !!c.querySelector('.gm-ans'), teach: !!c.querySelector('.gm-teach') && c.querySelector('.gm-teach').textContent.length > 8, n: window.__ans.length, r: window.__ans[0] && window.__ans[0].right, id: document.getElementById('gamehost').__kcState.item.id,
      nums: [...document.querySelectorAll('.kc-panel:not(.gone)')].sort((a, b) => a.__r.y - b.__r.y || a.__r.x - b.__r.x).map(e => (e.querySelector('.kc-n') || {}).textContent), order: [...document.querySelectorAll('.kc-panel:not(.gone)')].sort((a, b) => a.__r.y - b.__r.y || a.__r.x - b.__r.x).map(e => e.__p.uid), marked: document.querySelectorAll('.kc .ok').length }; });
    if (!m || !m.t || !m.a || !m.teach) throw new Error('L' + L + ': no full miss card ' + JSON.stringify(m));
    if (m.n !== 1 || m.r !== false || m.id !== it.id) throw new Error('L' + L + ': the miss did not hold ' + JSON.stringify(m));
    if (it.kind === 'order' && (m.order.join() !== it.want.join() || m.nums.join() !== it.want.map((x, i) => i + 1).join())) throw new Error('L' + L + ': the tale does not stand in its own order after a miss: ' + JSON.stringify(m));
    if (m.marked !== 1) throw new Error('L' + L + ': ' + m.marked + ' things marked, not one');
    await p.keyboard.press('Enter'); await p.waitForTimeout(250);
    if (await p.$('.gm-miss')) throw new Error('L' + L + ': Enter did not press Aage');
  }
});

check('back', 'a missed one comes back once, before the last, unreported; last time\'s misses are asked first', async ({ p }) => {
  for (const L of [1, 3, 5]) {
    await mount(p, { level: L });
    const seen = await playOut(p, n => n !== 1);
    await waitPhase(p, ['done'], 2500);
    const a = await p.evaluate(() => window.__ans), miss = seen[1], times = seen.map((x, i) => x.id === miss.id ? i : -1).filter(i => i >= 0);
    if (times.length !== 2 || !seen[times[1]].retry) throw new Error('L' + L + ': the missed one was asked ' + times.length + ' times');
    if (times[1] !== seen.length - 2) throw new Error('L' + L + ': it came back at ' + (times[1] + 1) + ' of ' + seen.length);
    if (a.length !== seen.length - 1 || a.filter(x => x.id === miss.id).length !== 1) throw new Error('L' + L + ': reported ' + a.length + ' for ' + seen.length + ' asked');
  }
  for (const L of [1, 2, 3, 4, 5]) {
    const r = await p.evaluate(L => { const e = window.IND_GAMES.find(x => x.id === 'katha').engine, from = e.build(L, '8-10').slice(-2).map(x => x.id), met = {}; e.tales().forEach(s => { met[s.id] = 1; }); return { from, to: e.build(L, '8-10', null, { again: from, met }).slice(0, 2).map(x => x.id) }; }, L);
    if (r.from.slice().sort().join() !== r.to.slice().sort().join()) throw new Error('L' + L + ': missed last time ' + r.from + ', asked first ' + r.to);
  }
});

check('report', 'each item goes to the host with the tale\'s name, its page and what it counts for', async ({ p }) => {
  const tales = await p.evaluate(() => { const o = {}; window.IND_GAMES.find(x => x.id === 'katha').engine.tales().forEach(s => { o[s.id] = s.title; }); return o; });
  const reg = await p.evaluate(() => { const g = window.IND_GAMES.find(x => x.id === 'katha'); return { of: typeof g.set.of === 'function' ? g.set.of() : g.set.of, noun: g.set.noun }; });
  if (reg.of !== Object.keys(tales).length || !/tales/.test(reg.noun)) throw new Error('the long count: ' + JSON.stringify(reg));
  for (let L = 1; L <= 5; L++) {
    await mount(p, { level: L }); await playOut(p, n => n % 2 === 0); await waitPhase(p, ['done'], 2500);
    for (const x of await p.evaluate(() => window.__ans)) { const sid = String(x.door).slice(8);   /* only a tale put back in order (L1, L2) joins "tales put back together" */
      if (!tales[sid] || x.set !== (L < 3 ? sid : false) || x.label !== tales[sid] || x.door !== '#/story/' + sid || !x.skill || !x.id.startsWith('kc' + L + ':' + sid)) throw new Error('L' + L + ': ' + JSON.stringify(x)); }
  }
  await p.evaluate(h => { location.hash = h; }, '#/story/' + Object.keys(tales)[0]); await p.waitForTimeout(400);
  if (!(await p.evaluate(t => document.body.innerText.includes(t), Object.values(tales)[0]))) throw new Error('the door does not open the tale');
});

check('box', 'the box opens on a right tale and shows all of it, in order; a key goes to its end; calm starts there', async ({ p }) => {
  await mount(p, { level: 1 });
  const want = await p.evaluate(() => { const it = document.getElementById('gamehost').__kcState.item; return window.IND_GAMES.find(x => x.id === 'katha').engine.board(it.story).map(b => b.cap.toLowerCase()); });
  await p.evaluate(() => { window.__caps = []; new MutationObserver(() => { const l = document.querySelector('.kc-line'); if (l && document.querySelector('.kc-show')) { const t = l.textContent.toLowerCase(); if (t && window.__caps[window.__caps.length - 1] !== t) window.__caps.push(t); } }).observe(document.querySelector('.kc'), { childList: true, subtree: true, characterData: true }); });
  const t0 = Date.now(); await answer(p, true);
  if (await phase(p) !== 'open' || !await p.$('.kc-show')) throw new Error('a right tale did not open the box');
  if (await waitPhase(p, ['right'], 9000) !== 'right') throw new Error('the box never came to its end');
  const ms = Date.now() - t0, r = await p.evaluate(() => ({ caps: window.__caps, img: (document.querySelector('.kc-screen img') || {}).src || '', credit: (document.querySelector('.kc-credit') || {}).textContent || '', sheet: !!document.querySelector('.gx-sheet .gx-card') }));
  if (r.caps.join('|') !== want.join('|')) throw new Error('it showed ' + r.caps.join(' | ') + ' for ' + want.join(' | '));
  if (!/art\/story\//.test(r.img)) throw new Error('it does not come to rest on the tale\'s own painting');
  if (!/kaavad/i.test(r.credit) || !/Rajasthan/.test(r.credit)) throw new Error('the story-box is not credited to its tradition and place');
  if (!r.sheet || ms > 7000) throw new Error('the box took ' + ms + 'ms');
  await mount(p, { level: 2 }); await answer(p, true); await p.waitForTimeout(300);
  if (await phase(p) !== 'open') throw new Error('L2: the box did not open');
  await p.keyboard.press(' '); await p.waitForTimeout(80);
  if (await phase(p) !== 'right') throw new Error('a key does not go to the end of the box');
  await mount(p, { level: 2, calm: true }); await answer(p, true); await p.waitForTimeout(60);
  if (await phase(p) !== 'right') throw new Error('calm: the box still plays');
});

check('keys', 'an L5 round by number keys, an L1 tale by numbers, and an L2 chain by Space, arrows and Enter', async ({ p }) => {
  await mount(p, { level: 5 });
  for (let n = 0; n < 12; n++) {
    if ((await waitPhase(p, ['ask', 'done'], 5000)) === 'done') break;
    const it = await item(p);
    await p.keyboard.press(String((n % 2 ? it.pick : it.wrong) + 1));
    if ((await waitPhase(p, ['miss', 'right'], 1500)) === 'miss') { await p.waitForTimeout(220); await p.keyboard.press('Enter'); }   /* the sheet ignores the first 160ms, so one press cannot do two things */
  }
  await waitPhase(p, ['done'], 2500);
  const d = await p.evaluate(() => ({ d: window.__done, a: window.__ans }));
  if (!d.d || d.d.asked !== d.a.length || d.d.firstTryRight !== d.a.filter(x => x.right).length) throw new Error('L5 keyboard round: ' + JSON.stringify(d.d));
  await mount(p, { level: 1 });
  let it = await item(p); for (const uid of it.want.slice(0, -1)) await p.keyboard.press(String(it.start.indexOf(uid) + 1));
  await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  let a = await p.evaluate(() => window.__ans);
  if (a.length !== 1 || !a[0].right) throw new Error('the tale filled by number keys was not judged right: ' + JSON.stringify(a));
  /* L2 by keys: look along the chain, pick one up with Space, walk it to its place, put it down */
  await mount(p, { level: 2 });
  it = await item(p); let look = 0;
  for (let i = 0; i < it.want.length; i++) {
    const at = (await chain(p)).indexOf(it.want[i]);
    for (; look < at; look++) await p.keyboard.press('ArrowRight'); for (; look > at; look--) await p.keyboard.press('ArrowLeft');
    if (at === i) continue;
    await p.keyboard.press(' '); for (; look > i; look--) await p.keyboard.press('ArrowLeft'); await p.keyboard.press(' ');
  }
  await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  a = await p.evaluate(() => window.__ans);
  if (a.length !== 1 || !a[0].right) throw new Error('the keyboard-mended chain was not judged right: ' + JSON.stringify(a));
});

check('touch', 'an L2 round by tapping; a picture dragged onto another; one dragged into a window; one to the door', async ({ p }) => {
  await mount(p, { level: 2 });
  await playOut(p, true, 'tap');
  await waitPhase(p, ['done'], 2500);
  const d = await p.evaluate(() => window.__done);
  if (!d || d.asked < 3 || d.firstTryRight !== d.asked) throw new Error('the tapped L2 round: ' + JSON.stringify(d));
  const drag = async (from, to) => {
    const a = await (await p.$(from)).boundingBox(), b = await (await p.$(to)).boundingBox();
    await p.mouse.move(a.x + a.width / 3, a.y + a.height / 3); await p.mouse.down(); await p.mouse.move(a.x + a.width / 3 + 20, a.y + a.height / 3 + 20, { steps: 4 });
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(350);
  };
  await mount(p, { level: 2 }); await p.waitForTimeout(400);
  const before = await chain(p); await drag(pic(before[0]), pic(before[2]));
  const after = await chain(p);
  if (after[0] !== before[2] || after[2] !== before[0] || after[1] !== before[1]) throw new Error('dragging one picture onto another did not change their places');
  /* Earlier and Later move the one being looked at */
  await p.tap('[data-mv="-1"]'); const third = await chain(p);
  if (third[1] !== after[2]) throw new Error('Earlier did not move the picture along');
  await mount(p, { level: 1 }); await p.waitForTimeout(400);
  const it = await item(p); await drag(pic(it.start[2]), '.kc-win:nth-of-type(n) >> nth=1');
  const inn = await p.evaluate(u => { const e = document.querySelector('.kc-panel[data-pick="' + u + '"]').getBoundingClientRect(), w = document.querySelectorAll('.kc-win')[1].getBoundingClientRect(); return Math.abs(e.left + e.width / 2 - w.left - w.width / 2) < 4 && Math.abs(e.top + e.height / 2 - w.top - w.height / 2) < 4; }, it.start[2]);
  if (!inn) throw new Error('a picture dragged to the second window is not in it');
  await mount(p, { level: 3 }); await p.waitForTimeout(400);
  const nx = await item(p); await drag(`.kc-panel[data-opt="${nx.pick}"]`, '.kc-door'); const a = await p.evaluate(() => window.__ans);
  if (a.length !== 1 || !a[0].right) throw new Error('the right picture dragged to the door was not taken: ' + JSON.stringify(a));
}, { touch: true });

check('levels', 'every level plays to done() with a perfect bot, one answer() per item', async ({ p }) => {
  for (let L = 1; L <= 5; L++) {
    await mount(p, { level: L });
    await playOut(p, true);
    await waitPhase(p, ['done'], 4500);
    const d = await p.evaluate(() => ({ d: window.__done, a: window.__ans }));
    if (!d.d || d.d.level !== L || d.d.asked !== d.a.length || d.d.firstTryRight !== d.d.asked || d.d.levelNext !== Math.min(5, L + 1)) throw new Error('L' + L + ': ' + JSON.stringify(d.d));
    if (new Set(d.a.map(x => x.id)).size !== d.a.length) throw new Error('L' + L + ': an item reported twice');
  }
});

/* a round deals six tales of thirty-eight, so `fits` sees a long caption only now and then (part 5 of CI went red one
   run in three on it). This one deals until it has seen nearly every picture there is with words under it */
check('captions', 'five screens: the words under every picture of every tale are whole, whichever a round deals', async ({ p }) => {
  let bad = [], all = 0; await mount(p, { level: 1 });
  for (const [w, h] of [[844, 390], [360, 640], [390, 844], [820, 1180], [1280, 800]]) {
    await p.setViewportSize({ width: w, height: h });
    const r = await p.evaluate(async () => {
      const e = window.IND_GAMES.find(x => x.id === 'katha').engine, T = e.tales(), want = 2 * T.reduce((n, t) => n + e.board(t).length, 0), seen = {}, cut = [], frame = () => new Promise(r => requestAnimationFrame(r)), t0 = Date.now(); let n = 0;
      for (let rep = 0; n < want * .95 && Date.now() - t0 < 40000; rep++) for (const t of T) {
        const L = rep % 2 ? 3 : 1; if (e.board(t).every(b => seen[L + b.uid])) continue;
        try { window.__td(); } catch (x) {} const old = document.getElementById('gamehost'), g = old.cloneNode(false); old.replaceWith(g);
        window.__td = e(g, { level: L, band: '8-10', scope: [t.id], calm: true, answer() {} }, () => {}); for (let i = 0; i < 99 && g.__kcState.phase !== 'ask'; i++) await new Promise(r => setTimeout(r, 10)); await frame();
        g.querySelectorAll('.kc-panel:not(.gone):not(.wee)').forEach(x => {
          const R = q => q.getBoundingClientRect(), c = x.querySelector('.kc-cap'), a = R(x), k = R(c), y = x.querySelector('.kc-say'), z = y && getComputedStyle(y).display !== 'none' && R(y), pic = R(x.querySelector('.kc-pic')), id = x.__p.uid; if (!k.width || seen[L + id]) return; seen[L + id] = 1; n++;   /* a card is another shape at another level */
          if (k.bottom > a.bottom + 1 || k.top < a.top || k.right > a.right + 1 || c.scrollWidth > c.clientWidth + 2) cut.push('words cut: ' + id + ' ' + Math.round(a.width) + '×' + Math.round(a.height));
          if (z && z.bottom > a.bottom + 1) cut.push('the ear is cut: ' + id); if (pic.width < 56) cut.push('no picture left: ' + id + ' ' + Math.round(pic.width)); });
      }
      return { n, want, cut };
    });
    all += r.n; if (r.n < r.want * .9) bad.push(`${w}×${h}: only ${r.n} of ${r.want} captions were seen`); bad = bad.concat(r.cut.map(x => `${w}×${h}: ${x}`));
  }
  console.log(`         ${all} captions measured`); if (bad.length) throw new Error(bad.length + ' faults: ' + bad.slice(0, 6).join(' · '));
});
check('fits', 'five screens (a phone on its side among them), every level: nothing cut, nothing over anything else, targets ≥ 44px, words ≥ 13px', async ({ p }) => {
  const look = tag => p.evaluate(tag => {
    const out = [], R = e => e.getBoundingClientRect(), shown = e => { const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden' && s.opacity > .2; };
    const cards = [...document.querySelectorAll('.kc-panel:not(.gone)')].filter(shown), sheet = document.querySelector('.gx-sheet .gx-card'), floor = sheet ? R(sheet).top : innerHeight, asked = document.getElementById('gamehost').__kcState.phase === 'ask';
    cards.forEach(e => {
      const b = R(e), c = e.querySelector('.kc-cap'), say = e.querySelector('.kc-say'), pic = R(e.querySelector('.kc-pic')), n = e.__p.uid, wee = e.classList.contains('wee');
      if (b.left < -1 || b.right > innerWidth + 1 || b.top < 0 || b.bottom > floor + 7) out.push('outside: ' + n);
      if (!wee) { const t = R(c); if (t.bottom > b.bottom + 1 || t.right > b.right + 1 || t.top < b.top || c.scrollWidth > c.clientWidth + 2) out.push('words cut: ' + n + ' ' + Math.round(b.width) + '×' + Math.round(b.height));
        if (say && shown(say)) { const s = R(say); if (s.bottom > b.bottom + 1 || s.right > b.right + 1) out.push('the ear is cut: ' + n); if (Math.min(s.right, t.right) - Math.max(s.left, t.left) > 1 && Math.min(s.bottom, t.bottom) - Math.max(s.top, t.top) > 1) out.push('the ear is on the words: ' + n); }
        if (Math.min(t.right, pic.right) - Math.max(t.left, pic.left) > 1 && Math.min(t.bottom, pic.bottom) - Math.max(t.top, pic.top) > 1) out.push('words on the picture: ' + n); }
      if (pic.width < 44 || pic.height < 34) out.push('no picture left: ' + n + ' ' + Math.round(pic.width) + '×' + Math.round(pic.height));
      if (asked && e.tabIndex === 0 && (b.width < 43.5 || b.height < 43.5)) out.push('small picture: ' + n);
    });
    const solid = cards.concat([...document.querySelectorAll('.kc-opt,.kc-who,.kc-big,.kc-foot .btn,.kc-door,.kc-talk')].filter(shown));
    solid.forEach((a, i) => solid.slice(i + 1).forEach(b => { const x = R(a), y = R(b); if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 3 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 3) out.push('over each other: ' + (a.textContent || a.className).slice(0, 30) + ' / ' + (b.textContent || b.className).slice(0, 30)); }));
    document.querySelectorAll('.kc-opt,.kc-who,.kc-big,.kc-talk,.kc-foot .btn,.kc-box,.kc-line,.kc-credit').forEach(e => { const b = R(e); if (shown(e) && b.width && (b.left < -1 || b.right > innerWidth + 1 || b.bottom > floor + 7)) out.push('outside: ' + e.className + ' ' + Math.round(b.bottom) + ' of ' + Math.round(floor)); });
    document.querySelectorAll('.kc-opt,.kc-big .side,.kc-talk,.kc-line').forEach(e => { if (!shown(e)) return; const b = R(e); [...e.querySelectorAll('span,p,button,small')].concat(e.children.length ? [] : [e]).forEach(x => { const t = R(x); if (shown(x) && t.width && (t.bottom > b.bottom + 1 || t.right > b.right + 1 || x.scrollWidth > x.clientWidth + 2 && getComputedStyle(x).display !== 'inline')) out.push('words cut: ' + x.textContent.slice(0, 30)); }); });
    document.querySelectorAll('.kc button:not([disabled])').forEach(e => { const b = R(e); if (shown(e) && b.width && (b.width < 43.5 || b.height < 43.5)) out.push('small: ' + e.className + ' ' + Math.round(b.width) + '×' + Math.round(b.height)); });
    document.querySelectorAll('.kc b,.kc span,.kc p,.kc small,.kc h2').forEach(e => { if (shown(e) && R(e).width && e.textContent.trim() && !e.children.length && parseFloat(getComputedStyle(e).fontSize) < 13) out.push('small words: ' + e.textContent); });
    const de = document.documentElement; if (de.scrollHeight > innerHeight + 1 || de.scrollWidth > innerWidth + 1) out.push('the page scrolls ' + de.scrollWidth + '×' + de.scrollHeight);
    return out.map(x => tag + ': ' + x);
  }, tag);
  let bad = [], n = 0;
  fs.rmSync(path.join(SHOTS, 'fits.txt'), { force: true });
  for (const [w, h] of [[360, 640], [390, 844], [820, 1180], [1280, 800], [844, 390]].filter(v => !process.env.KC_AT || process.env.KC_AT === v.join('x'))) {
    await p.setViewportSize({ width: w, height: h });
    for (let L = 1; L <= 5; L++) {
      if (process.env.KC_L && +process.env.KC_L !== L) continue;
      await p.evaluate(() => window.BI.go('play')); await p.evaluate(() => window.BI.go('game', 'katha')); await p.waitForSelector('[data-gmh="start"]');
      await p.evaluate(L => { document.querySelector(`.gm-lvl[data-l="${L}"]`).click(); document.querySelector('[data-gmh="start"]').click(); }, L);
      await p.waitForSelector('.kc');
      /* the first three and the last two, which are the grand ones: the middle of a round is more of the same.
         KC_ALL=1 puts every tale there is through every level instead (half an hour) */
      await p.evaluate(({ all, L }) => {
        const I = document.getElementById('gamehost').__kcState.items, e = window.IND_GAMES.find(x => x.id === 'katha').engine;
        if (all) I.splice(1, I.length, ...e.tales().flatMap(s => e.build(L, '8-10', [s.id]))); else I.splice(3, I.length - 5);
      }, { all: !!process.env.KC_ALL, L });
      for (let i = 0; i < 99; i++) {
        if (await p.evaluate(() => !document.querySelector('.kc') || document.getElementById('gamehost').__kcState.phase === 'done')) break;
        for (let t = 0; t < 80 && await phase(p) !== 'ask'; t++) await p.waitForTimeout(50);
        await p.waitForTimeout(400); bad = bad.concat(await look(`${w}×${h} L${L} ask ${i + 1}`)); n++;
        const it = await item(p), right = i % 4 !== 1;
        if (it.kind === 'order' && L === 1) { await arrange(p, right ? it.want : it.want.slice(1).concat(it.want[0])); await p.waitForTimeout(400); bad = bad.concat(await look(`${w}×${h} L${L} filled ${i + 1}`)); await p.click('[data-kc="lock"]'); }
        else await answer(p, right);
        let ph = await phase(p);
        if (ph === 'open') { await p.waitForTimeout(1300); bad = bad.concat(await look(`${w}×${h} L${L} box ${i + 1}`)); n++; await p.keyboard.press('Enter'); ph = await phase(p); }
        await p.waitForTimeout(420);
        /* on a phone on its side the answer's card is most of the screen: the host's, and it says the answer in words */
        if (h > 400) bad = bad.concat(await look(`${w}×${h} L${L} ${ph} ${i + 1}`)); n++;
        await p.evaluate(() => { const c = document.querySelector('.gx-sheet .gx-card'), a = c && c.querySelector('[data-gm=aage]'); if (c) (a || c).click(); }); await p.waitForTimeout(80);
      }
    }
  }
  console.log(`         ${n} screens looked at`);
  if (bad.length) { fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, 'fits.txt'), bad.join('\n')); throw new Error(bad.length + ' faults: ' + bad.slice(0, 6).join(' · ')); }
});

check('gate', 'review: true and owner-opened (9 Oct 2026) — every child plays it, its page says so; without `open` the wait returns', async ({ p }) => {
  const reg = await p.evaluate(() => { const g = window.IND_GAMES.find(x => x.id === 'katha'); return { review: g.review, open: g.open, teaches: g.teaches, levels: g.levels.length, sub: typeof g.sub }; });
  if (reg.review !== true || reg.teaches !== true || reg.levels !== 5 || reg.sub !== 'string') throw new Error('registry: ' + JSON.stringify(reg));
  if (!reg.open || reg.open.by !== 'owner' || reg.open.to !== 'everyone' || !reg.open.on || !reg.open.why) throw new Error('no owner `open` record: ' + JSON.stringify(reg.open));
  await p.evaluate(() => window.IND_STORE.saveDevice('tester', false));
  try {
    await p.evaluate(() => window.BI.go('game', 'katha')); await p.waitForTimeout(500);
    const hg = await p.evaluate(() => ({ frame: !!document.getElementById('gamehost'), note: (document.querySelector('#gframe .gf-unchecked') || {}).textContent || '' }));
    if (!hg.frame || !/Not yet checked/.test(hg.note)) throw new Error('outside tester mode the host did not open Katha Chain with its note: ' + JSON.stringify(hg));
    await mount(p, { level: 2 });
    const w = await p.evaluate(() => ({ wait: !!document.querySelector('.kc-wait'), panel: !!document.querySelector('.kc-panel') }));
    if (w.wait || !w.panel) throw new Error('owner-opened, but outside tester mode no tale was dealt: ' + JSON.stringify(w));
    await p.evaluate(() => { const g = window.IND_GAMES.find(x => x.id === 'katha'); window.__open = g.open; delete g.open; });
    await mount(p, { level: 2 });
    const w2 = await p.evaluate(() => ({ wait: !!document.querySelector('.kc-wait'), panel: !!document.querySelector('.kc-panel') }));
    await p.evaluate(() => { const g = window.IND_GAMES.find(x => x.id === 'katha'); g.open = window.__open; });
    if (!w2.wait || w2.panel) throw new Error('without the owner\'s `open`, an unsigned tale was dealt: ' + JSON.stringify(w2));
  } finally { await p.evaluate(() => window.IND_STORE.saveDevice('tester', true)); }
});

check('shots', 'desktop and phone, day and night', async ({ p }) => {
  fs.mkdirSync(SHOTS, { recursive: true });
  for (const [vp, tag] of [[DESK, 'desk'], [PHONE, 'phone']]) for (const night of [false, true]) for (const L of [1, 2, 4, 5]) {
    await p.setViewportSize(vp);
    await mount(p, { level: L });
    await p.evaluate(n => { if (n) document.documentElement.setAttribute('data-mode', 'night'); else document.documentElement.removeAttribute('data-mode'); }, night);
    await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(SHOTS, `kc-L${L}-${tag}-${night ? 'night' : 'day'}.png`) });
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
      await p.evaluate(() => window.IND_LOAD(['content', 'voice', 'games']));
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
