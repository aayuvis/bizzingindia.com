#!/usr/bin/env node
/* Bizzing India — PALLANGUZHI on the stage (docs/34; games spec §4.8, PZ1–PZ6; docs/32).

     registry  on the shelf as heritage play (teaches:false, a sub, no levels), credited to Tamil
               Nadu and the three other names it goes by, "ask your family"; Kancha and Gutte are
               gone from the registry and kept archived
     setup     length and Gattu's strength are chosen on the start page, and each does something
     PZ1       in the real app the board lives inside the stage: no layer, no ✕ and no pause of its
               own; it fills the room at four sizes; upright on a phone (every cup ≥ 48 px, every
               count ≥ 16 px, Gattu's store on top, yours under your thumb), lying down on a desk
     PZ2       the shells ARE the count: up to 12 drawn one by one; above 12 a heap and the number
     PZ3       sowing drops one shell a cup, in order, ~165 ms apart, one sound each, followable
               frame by frame; a tap on the board hurries it
     PZ4       the preview's landing cup and kasi equal the rules over 1,000 random boards, and
               a committed move leaves exactly the board the preview promised
     PZ5       two moves ahead beats greedy more than 70% of the time; greedy loses to Saathi
     fair      a child who takes the biggest kasi she sees beats Naya most of the time
     PZ6       the first game ever: one glowing cup, one line, no coach; the "?" holds the rules
     fade      Naya shows the numbers, the end, the kasi; Saathi the last cup; Ustaad nothing —
               and the screen-reader line says no more than the picture does
     keys      ←/→ between your cups, Space previews, Esc cancels, Enter sows, 1–7; the screen-reader
               line says "Cup 3, 7 shells, lands in Gattu's cup 2"; your cups are rimmed as yours
     touch     press shows the trail, lifting away cancels, a second tap sows
     adapt     Gattu steps up after two wins in a row and down after two losses, deterministically;
               openings rotate through the fixed list, each mirror-fair
     clock     a hidden tab changes nothing; the game pays nothing, reports nothing, plays no
               right/wrong sound
     end       a game really played to its end finishes on the host's page with what happened in it
     calm      with motion reduced the sowing is a still, numbered trail and nothing flies

   Each check was watched to fail by breaking the thing it holds.
   Run:  CHROME=/opt/pw-browsers/chromium NODE_PATH=… node tools/check-pallanguzhi.js [--only PZ4]
*/
const { serve, mount } = require('./lib/game-mount');
const { skipOnboarding } = require('./lib/onboard');

const DESK = { width: 1280, height: 800 }, PHONE = { width: 390, height: 844 };
const CHECKS = [];
const check = (id, what, fn, o) => CHECKS.push(Object.assign({ id, what, fn }, o || {}));
const FILE = 'games-gully.js';
const coached = p => p.evaluate(() => window.IND_STORE.kidSet('pz.coached', 'true'));
/* the stage is the app's, so the engine is mounted with it loaded — but with no frame round it */
const go = async (p, opts) => { await p.evaluate(() => window.IND_LOAD(['games'])); await mount(p, 'pallanguzhi', FILE, opts); await p.waitForTimeout(200); };
const Z = (p, fn, arg) => p.evaluate(fn, arg);
/* the game as a child meets it: through its start page, on the stage */
const real = async p => {
  await p.evaluate(() => window.BI.go('game', 'pallanguzhi'));
  await p.waitForSelector('[data-gmh="start"]', { timeout: 8000 });
  await p.evaluate(() => document.querySelector('[data-gmh="start"]').click());
  await p.waitForFunction(() => { const h = document.getElementById('gamehost'); return h && h.__pz && !h.__pz.busy(); }, null, { timeout: 8000 });
  await p.waitForTimeout(150);
};
const idle = async p => { for (let i = 0; i < 200; i++) { if (!(await Z(p, () => document.getElementById('tsthost').__pz.busy()))) return; await p.waitForTimeout(50); } throw new Error('the board never settled'); };

/* an independent statement of the rules, written again here on purpose — the engine's PZ is not
   asked to check itself */
function refMove(pits, i) {
  const p = pits.slice(), N = p.length; let hand = p[i], j = i; p[i] = 0;
  while (hand > 0) { j = (j + 1) % N; p[j]++; hand--; }
  const nx = (j + 1) % N, by = (j + 2) % N; let cap = 0;
  if (p[nx] === 0 && p[by] > 0) { cap = p[by]; p[by] = 0; }
  return { pits: p, last: j, cap };
}

check('registry', 'heritage play on the shelf, credited and named; Kancha and Gutte gone from the registry, kept archived', async ({ p }) => {
  await go(p);
  const r = await Z(p, () => {
    const g = window.IND_GAMES.filter(x => x.id === 'pallanguzhi')[0];
    return { n: window.IND_GAMES.filter(x => x.id === 'pallanguzhi').length, teaches: g.teaches, sub: g.sub, levels: g.levels,
      blurb: g.blurb, ids: window.IND_GAMES.map(x => x.id), arch: Object.keys(window.IND_GAMES_ARCHIVE || {}) };
  });
  if (r.n !== 1) throw new Error(r.n + ' pallanguzhi entries');
  if (r.teaches !== false) throw new Error('teaches is ' + r.teaches + ', not false');
  if (!r.sub || /[ऀ-ॿ]/.test(r.sub)) throw new Error('no English sub: ' + r.sub);
  if (r.levels) throw new Error('a heritage game has no levels');
  for (const w of ['Tamil Nadu', 'Ali Guli Mane (Karnataka)', 'Vamana Guntalu (Andhra Pradesh)', 'Kuzhipara (Kerala)', 'ask your family'])
    if (r.blurb.toLowerCase().indexOf(w.toLowerCase()) < 0) throw new Error('the card does not name: ' + w);
  for (const gone of ['kancha', 'gutte']) {
    if (r.ids.indexOf(gone) >= 0) throw new Error(gone + ' is still registered');
    if (r.arch.indexOf(gone) < 0) throw new Error(gone + '’s engine is not kept in the archive');
  }
});

check('setup', 'length and Gattu’s strength on the start page; each choice changes the game', async ({ p }) => {
  await coached(p); await go(p);
  const s = await Z(p, () => window.IND_GAMES.filter(x => x.id === 'pallanguzhi')[0]);
  const by = {}; (s.setup || []).forEach(q => { by[q.id] = q; });
  if (!by.len || by.len.options.length !== 2) throw new Error('no length on the start page');
  if (!by.foe || by.foe.options.map(o => o.id).join() !== 'auto,naya,saathi,ustaad') throw new Error('Gattu’s strengths are ' + (by.foe && by.foe.options.map(o => o.id)));
  if (!s.how || s.how.length > 130) throw new Error('the rules are not one line on the start page: ' + s.how);
  for (const [setup, target, tier] of [[undefined, 20, 'naya'], [{ len: 'full', foe: 'saathi' }, 36, 'saathi'], [{ len: 'short', foe: 'ustaad' }, 20, 'ustaad'], [{ len: 'full', foe: 'auto' }, 36, 'naya']]) {
    await go(p, setup ? { setup } : {});
    const g = await Z(p, () => { const z = document.getElementById('tsthost').__pz; return { target: z.state().target, tier: z.tier() }; });
    if (g.target !== target || g.tier !== tier) throw new Error(JSON.stringify(setup) + ' gave first to ' + g.target + ' against ' + g.tier);
  }
});

check('PZ1', 'on the stage at four sizes: no layer of its own, fills the room; upright on a phone, lying down on a desk', async ({ p }) => {
  await coached(p); await real(p);
  for (const [w, h] of [[390, 844], [360, 640], [820, 1180], [1280, 800]]) {
    await p.setViewportSize({ width: w, height: h });
    await p.waitForTimeout(350);
    const m = await Z(p, () => {
      const R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
      const root = document.querySelector('.pz-root'), host = document.getElementById('gamehost');
      return { inside: !!(root && host && host.contains(root) && root.closest('.gframe')), fixed: getComputedStyle(root).position === 'fixed',
        lock: document.documentElement.classList.contains('gm-fullscreen') || !!document.querySelector('.pz-full'),
        own: [...root.querySelectorAll('button')].filter(b => !b.matches('.pz-pit')).map(b => b.getAttribute('aria-label') || b.textContent.trim()),
        back: document.querySelectorAll('#main .gx-top .backlink').length,
        pits: [...root.querySelectorAll('.pz-pit')].map(R), counts: [...root.querySelectorAll('[data-count] text')].map(t => ({ fs: parseFloat(t.getAttribute('font-size')), h: t.getBoundingClientRect().height })),
        board: R(root.querySelectorAll('.pz-svgb rect[rx]')[1]), stage: R(root.querySelector('.pz-stage')),
        sY: R(root.querySelector('[data-store="you"]')), sG: R(root.querySelector('[data-store="gattu"]')),
        scroll: document.scrollingElement.scrollHeight - innerHeight };
    });
    const at = w + '×' + h + ': ';
    if (!m.inside || m.fixed || m.lock) throw new Error(at + 'the board has a layer of its own instead of the stage');
    if (m.own.join() !== 'How to play') throw new Error(at + 'buttons of its own beside the "?": ' + m.own);
    if (m.back !== 1) throw new Error(at + m.back + ' ways back');
    if (m.pits.length !== 7) throw new Error(at + m.pits.length + ' cups to tap');
    for (const b of m.pits) if (b[2] - b[0] < 47.5 || b[3] - b[1] < 43.5) throw new Error(at + 'a cup is ' + (b[2] - b[0]).toFixed(0) + '×' + (b[3] - b[1]).toFixed(0) + ' px');
    if (m.counts.length !== 14) throw new Error(at + m.counts.length + ' counts');
    for (const c of m.counts) if (c.fs < 16) throw new Error(at + 'a count is ' + c.fs + 'px');
    if (m.board[0] < 0 || m.board[1] < 0 || m.board[2] > w || m.board[3] > h || m.scroll > 1) throw new Error(at + 'the board runs off the screen: ' + m.board.map(Math.round) + ' (page scrolls ' + m.scroll + ')');
    const up = h > w, bw = m.board[2] - m.board[0], bh = m.board[3] - m.board[1], sw = m.stage[2] - m.stage[0], sh = m.stage[3] - m.stage[1];
    if (up ? bh < sh * 0.95 : bw < sw * 0.95) throw new Error(at + 'the board does not fill its room: ' + [bw, bh, sw, sh].map(Math.round));
    if (sh < h * (up ? 0.68 : 0.5)) throw new Error(at + 'the board has ' + sh.toFixed(0) + ' px of ' + h);
    if (up) {
      if (new Set(m.pits.map(b => Math.round(b[0]))).size !== 1) throw new Error(at + 'your cups are not one upright column');
      if (m.pits[0][1] <= m.pits[6][1]) throw new Error(at + 'your cup 1 is not nearest the thumb');
      if (!(m.sG[1] < m.sY[1])) throw new Error(at + 'Gattu’s store is not at the top');
    } else {
      if (new Set(m.pits.map(b => Math.round(b[1]))).size !== 1) throw new Error(at + 'your cups are not one row');
      if (!(m.pits[0][0] < m.pits[6][0]) || !(m.sY[0] < m.sG[0])) throw new Error(at + 'your store is not on your left');
    }
    await p.screenshot({ path: OUT + 'pz-' + w + '.png' });
  }
}, { vp: PHONE, touch: true });

check('PZ2', 'up to 12 shells drawn one by one, a heap and a badge above that; the stores show the real heap', async ({ p }) => {
  await coached(p); await go(p);
  const bad = await Z(p, () => {
    const z = document.getElementById('tsthost').__pz, out = [];
    let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let t = 0; t < 30; t++) {
      /* small pits everywhere and two big ones that walk through 9…20, so every count from
         one shell to a heap is drawn (an earlier version flattened every pit to ≤ 9 and missed
         a board that drew one shell too few) */
      const pits = Array.from({ length: 14 }, () => Math.floor(rnd() * 4));
      const b1 = Math.floor(rnd() * 14); let b2 = Math.floor(rnd() * 14); if (b2 === b1) b2 = (b1 + 5) % 14;
      pits[b1] = 9 + (t % 12); pits[b2] = 5 + ((t * 5) % 9);
      let sum = pits.reduce((a, b) => a + b, 0);
      const you = Math.floor((70 - sum) / 2), gattu = 70 - sum - you;
      z.setState({ pits, store: { you, gattu }, turn: 'you', over: false, target: 36 });
      const L = z.board.L();
      const shells = [...document.querySelectorAll('.pz-stage .pz-shells use')].filter(u => u.style.display !== 'none').map(u => {
        const m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(u.getAttribute('transform')); return [+m[1], +m[2]]; });
      const per = new Array(14).fill(0), st = { you: 0, gattu: 0 };
      shells.forEach(([x, y]) => {
        for (let i = 0; i < 14; i++) { const c = L.P[i]; if (((x - c.x) / L.rx) ** 2 + ((y - c.y) / L.ry) ** 2 <= 1.0001) { per[i]++; return; } }
        for (const w of ['you', 'gattu']) { const c = L.S[w]; if (((x - c.x) / c.rx) ** 2 + ((y - c.y) / c.ry) ** 2 <= 1.0001) { st[w]++; return; } }
      });
      for (let i = 0; i < 14; i++) {
        const badge = document.querySelector('[data-count="' + i + '"] text');
        if (+badge.textContent !== pits[i]) out.push('pit ' + i + ' badge says ' + badge.textContent + ' for ' + pits[i]);
        if (pits[i] <= 12 && per[i] !== pits[i]) out.push('pit ' + i + ': ' + per[i] + ' drawn for ' + pits[i]);
        if (pits[i] > 12 && per[i] < 12) out.push('pit ' + i + ': a heap of ' + pits[i] + ' shows only ' + per[i]);
        if (pits[i] > 12 && parseFloat(badge.getAttribute('font-size')) < 16) out.push('heap badge under 16px');
      }
      if (st.you !== you || st.gattu !== gattu) out.push('stores drawn ' + st.you + '/' + st.gattu + ' for ' + you + '/' + gattu);
      if (out.length) break;
    }
    return out;
  });
  if (bad.length) throw new Error(bad.slice(0, 3).join(' · '));
}, { vp: DESK });

check('PZ3', 'sowing drops one shell a pit, in order, about 165 ms apart, a sound each; a tap hurries it', async ({ p }) => {
  await coached(p); await go(p);
  const r = await Z(p, async () => {
    const z = document.getElementById('tsthost').__pz;
    z.setState({ pits: [2, 3, 6, 5, 5, 5, 4, 5, 5, 5, 5, 5, 5, 5], store: { you: 5, gattu: 0 }, turn: 'you', over: false, target: 36 });
    const read = () => [...document.querySelectorAll('[data-count] text')].map(t => +t.textContent);
    const frames = []; let prev = read();
    const n0 = z.drops.length; window.__snd = []; const sp = window.IND_SFX.play; window.IND_SFX.play = function (k) { window.__snd.push(k); return sp.apply(this, arguments); };
    z.commit(2);
    await new Promise(res => { (function f() { const c = read(); const d = c.map((v, i) => v - prev[i]); if (d.some(x => x)) frames.push({ d }); prev = c; if (z.state().turn === 'you') requestAnimationFrame(f); else res(); })(); });
    window.IND_SFX.play = sp;
    return { frames, clock: z.drops.slice(n0), taps: window.__snd.filter(k => k === 'tap').length };
  });
  /* first frame: the pit empties into the hand; then one +1 at a time, in trail order */
  const drops = [];
  const clock = r.clock;
  for (const f of r.frames) {
    const plus = f.d.map((v, i) => [v, i]).filter(x => x[0] > 0), minus = f.d.filter(v => v < 0);
    if (minus.length && plus.length) throw new Error('a frame both lifted and dropped: ' + JSON.stringify(f.d));
    if (plus.length > 1 || (plus[0] && plus[0][0] !== 1)) throw new Error('more than one shell landed in one frame: ' + JSON.stringify(f.d));
    if (plus.length) drops.push({ pit: plus[0][1], t: f.t });
  }
  const want = [3, 4, 5, 6, 7, 8];
  if (drops.map(d => d.pit).join() !== want.join()) throw new Error('drops landed in ' + drops.map(d => d.pit) + ', not ' + want);
  /* the spacing is read on the game's own clock (RAF + delta time): a loaded machine drops
     frames, but a child's shells still land ~165 ms of game time apart, never in a burst */
  const cl = clock;
  if (cl.map(d => d.pit).join() !== want.join()) throw new Error('the game logged drops ' + cl.map(d => d.pit));
  for (let i = 1; i < cl.length; i++) {
    const gap = cl[i].t - cl[i - 1].t;
    if (gap < 100 || gap > 260) throw new Error('drop ' + i + ' came ' + gap.toFixed(0) + ' ms after the last (want ~165)');
  }
  if (r.taps !== want.length + 1) throw new Error(r.taps + ' small sounds for one lift and ' + want.length + ' shells');
  /* and a tap on the board hurries the one sowing under way */
  await idle(p);
  const fast = await Z(p, async () => {
    const z = document.getElementById('tsthost').__pz;
    z.setState({ pits: [2, 3, 6, 5, 5, 5, 4, 5, 5, 5, 5, 5, 5, 5], store: { you: 5, gattu: 0 }, turn: 'you', over: false, target: 36 });
    const n0 = z.drops.length; z.commit(2);
    document.querySelector('.pz-stage').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 3, pointerType: 'touch' }));
    await new Promise(res => { (function f() { if (z.drops.length < n0 + 6) requestAnimationFrame(f); else res(); })(); });
    const d = z.drops.slice(n0, n0 + 6); return (d[5].t - d[0].t) / 5;
  });
  if (!(fast < 100)) throw new Error('a tap does not hurry the sowing: ' + fast.toFixed(0) + ' ms a shell');
}, { vp: DESK });

check('PZ4', 'the preview’s landing and capture equal the rules on 1,000 random boards, and a sown move matches it', async ({ p }) => {
  await coached(p); await go(p, { reduced: true });
  const res = await Z(p, () => {
    const z = document.getElementById('tsthost').__pz, out = [];
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let t = 0; t < 1000; t++) {
      const pits = Array.from({ length: 14 }, () => (rnd() < 0.25 ? 0 : Math.floor(rnd() * 15)));
      if (!pits.slice(0, 7).some(x => x)) pits[Math.floor(rnd() * 7)] = 1 + Math.floor(rnd() * 9);
      /* a real board never holds more than its 70 shells */
      let sum = pits.reduce((a, b) => a + b, 0);
      while (sum > 70) { const j = Math.floor(rnd() * 14); if (pits[j] > (j < 7 && pits.slice(0, 7).filter(x => x).length === 1 && pits[j] === 1 ? 1 : 0)) { pits[j]--; sum--; } }
      const legal = pits.slice(0, 7).map((v, i) => v ? i : -1).filter(i => i >= 0);
      const i = legal[Math.floor(rnd() * legal.length)];
      z.setState({ pits, store: { you: 0, gattu: 0 }, turn: 'you', over: false, target: 999 });
      if (!pits[i]) { t--; continue; }
      z.preview(i);
      const last = document.querySelector('[data-ghost-last]'), cap = document.querySelector('[data-ghost-cap]');
      out.push({ pits, i, last: last ? +last.getAttribute('data-ghost-last') : -1, cap: cap ? +cap.getAttribute('data-ghost-cap') : 0,
        sr: document.querySelector('.pz-sr').textContent });
    }
    return out;
  });
  let bad = 0, first = '';
  for (const r of res) {
    const ref = refMove(r.pits, r.i);
    if (ref.last !== r.last || ref.cap !== r.cap) { bad++; if (!first) first = `pit ${r.i} of [${r.pits}]: preview lands ${r.last} +${r.cap}, rules say ${ref.last} +${ref.cap}`; }
  }
  if (res.length !== 1000) throw new Error(res.length + ' boards');
  if (bad) throw new Error(bad + ' of 1000 previews disagree — ' + first);
  /* and the board after a real move is the one promised */
  for (let k = 0; k < 6; k++) {
    const pits = [[3, 0, 5, 2, 7, 1, 4, 0, 6, 2, 3, 0, 5, 1], [1, 1, 0, 4, 0, 9, 2, 3, 0, 0, 7, 2, 2, 5], [0, 0, 13, 0, 1, 2, 3, 4, 5, 0, 6, 0, 1, 2],
      [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5], [2, 0, 1, 0, 3, 0, 1, 6, 0, 4, 0, 2, 9, 1], [4, 6, 5, 5, 5, 6, 4, 4, 6, 5, 5, 5, 6, 4]][k];
    const i = pits.slice(0, 7).findIndex(v => v > 0) + (k % 2 ? 0 : 0);
    await Z(p, a => { const z = document.getElementById('tsthost').__pz; z.setState({ pits: a.pits, store: { you: 0, gattu: 0 }, turn: 'you', over: false, target: 999 }); z.preview(a.i); z.commit(a.i); }, { pits, i });
    let s = null;
    for (let w = 0; w < 80; w++) { s = await Z(p, () => document.getElementById('tsthost').__pz.state()); if (s.turn === 'gattu' || s.over) break; await p.waitForTimeout(50); }
    const ref = refMove(pits, i);
    if (s.pits.join() !== ref.pits.join() || s.store.you !== ref.cap) throw new Error(`move ${k}: board after the move is [${s.pits}] +${s.store.you}, the preview promised [${ref.pits}] +${ref.cap}`);
    await idle(p);
  }
}, { vp: DESK });

check('PZ5', 'two moves ahead beats Naya more than 70% of the time, and greedy loses to Saathi', async ({ p }) => {
  await go(p);
  const r = await Z(p, () => {
    const PZ = window.IND_PZ;
    let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const lay = () => { const a = [0, 0, 0, 0, 0, 0, 0]; for (let k = 0; k < 35; k++) a[Math.floor(rnd() * 7)]++; return a; };
    function play(dYou, dG, layout, first) {
      let st = PZ.fresh(layout, 36); st.turn = first;
      for (let n = 0; n < 500 && !st.over; n++) st = PZ.apply(st, PZ.choose(st, st.turn === 'you' ? dYou : dG));
      return PZ.winner(st);
    }
    const rate = (a, b) => { let w = 0, g = 0; for (let k = 0; k < 150; k++) { const L = k < 6 ? PZ.OPENINGS[k] : lay(); for (const f of ['you', 'gattu']) { g++; if (play(a, b, L, f) === 'you') w++; } } return w / g; };
    return { lookVsNaya: rate(2, 1), nayaVsSaathi: rate(1, 2), depths: PZ.TIERS.map(t => t.depth) };
  });
  if (r.depths.join() !== '1,2,4') throw new Error('tiers are not greedy / two / four moves: ' + r.depths);
  if (!(r.lookVsNaya > 0.7)) throw new Error('two moves ahead beats Naya only ' + (r.lookVsNaya * 100).toFixed(1) + '%');
  if (!(r.nayaVsSaathi < 0.5)) throw new Error('greedy wins ' + (r.nayaVsSaathi * 100).toFixed(1) + '% against Saathi');
  console.log(`         two-ahead beats Naya ${(r.lookVsNaya * 100).toFixed(1)}% · greedy beats Saathi ${(r.nayaVsSaathi * 100).toFixed(1)}%`);
});

check('fair', 'a child who takes the biggest kasi she sees beats Naya most of the time, at both lengths', async ({ p }) => {
  await go(p);
  const r = await Z(p, () => {
    const PZ = window.IND_PZ, naya = PZ.TIERS[0], out = {};
    let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const lay = () => { const a = [0, 0, 0, 0, 0, 0, 0]; for (let k = 0; k < 35; k++) a[Math.floor(rnd() * 7)]++; return a; };
    for (const target of [20, 36]) {
      let w = 0; const N = 200;
      for (let k = 0; k < N; k++) {
        let st = PZ.fresh(k < 6 ? PZ.OPENINGS[k] : lay(), target), g = 0;
        for (let n = 0; n < 500 && !st.over; n++) st = PZ.apply(st, st.turn === 'you' ? PZ.choose(st, 1) : PZ.play(st, naya, g++));
        if (PZ.winner(st) === 'you') w++;
      }
      out[target] = w / N;
    }
    return out;
  });
  for (const t of [20, 36]) if (!(r[t] > 0.6)) throw new Error('first to ' + t + ': she wins only ' + (r[t] * 100).toFixed(0) + '%');
  console.log(`         she beats Naya ${(r[20] * 100).toFixed(0)}% of games to 20, ${(r[36] * 100).toFixed(0)}% to 36`);
});

check('PZ6', 'the first game ever: one glowing cup, one line, no coach; the "?" holds the rules; the second game has neither', async ({ p }) => {
  await real(p);
  const look = () => Z(p, () => {
    const root = document.querySelector('.pz-root'), hl = [...root.querySelectorAll('[data-hl]')];
    return { hl: hl.map(g => +g.getAttribute('data-hl')), say: root.querySelector('.pz-say').textContent.trim(),
      coach: !!document.querySelector('.pz-coach,.pz-over,.gx-sheet'), busy: document.getElementById('gamehost').__pz.busy() };
  });
  const a = await look();
  if (a.coach) throw new Error('something covers the board before the first move');
  if (a.hl.length !== 1) throw new Error(a.hl.length + ' glowing cups on the first game');
  if (!/^Tap the glowing cup\.$/.test(a.say)) throw new Error('the one line is: ' + a.say);
  /* the two taps it asks for do sow it */
  const pit = `.pz-pit[data-pit="${a.hl[0]}"]`;
  await p.tap(pit); await p.waitForTimeout(120);
  const b = await look();
  if (b.busy || !/again to sow/i.test(b.say)) throw new Error('the first tap: ' + JSON.stringify(b));
  await p.tap(pit); await p.waitForTimeout(200);
  if (!(await look()).busy) throw new Error('the second tap did not sow');
  await p.waitForFunction(() => { const z = document.getElementById('gamehost').__pz; return !z.busy() && z.state().turn === 'you'; }, null, { timeout: 15000 });
  await p.waitForTimeout(100);
  if ((await look()).hl.length) throw new Error('a cup still glows after the first move');
  /* the rules, for whoever asks */
  await p.tap('[data-pz="rules"]');
  const rules = await Z(p, () => { const s = document.querySelector('.gx-sheet'); return s ? s.textContent : ''; });
  for (const w of ['Sow', 'kasi', 'First to 20', 'Tamil Nadu', 'Ali Guli Mane', 'Vamana Guntalu', 'Kuzhipara', 'ask your family']) if (rules.indexOf(w) < 0) throw new Error('the "?" does not say: ' + w);
  const before = await Z(p, () => document.getElementById('gamehost').__pz.state().pits.join());
  await p.keyboard.press('3'); await p.waitForTimeout(500); await p.keyboard.press('Enter');
  await p.waitForTimeout(300);
  if (await Z(p, () => !!document.querySelector('.gx-sheet'))) throw new Error('Enter does not close the "?"');
  if (before !== await Z(p, () => document.getElementById('gamehost').__pz.state().pits.join())) throw new Error('a key under the "?" played a move');
  await real(p);
  const c = await look();
  if (c.hl.length || /glowing/.test(c.say)) throw new Error('the second game is taught again');
}, { vp: PHONE, touch: true });

check('fade', 'the preview fades with Gattu: Naya all of it, Saathi the last cup, Ustaad nothing — and the words with it', async ({ p }) => {
  await coached(p); await go(p);
  const m = await Z(p, () => {
    const z = document.getElementById('tsthost').__pz, out = {};
    for (const t of ['naya', 'saathi', 'ustaad']) {
      z.setTier(t);
      z.setState({ pits: [2, 3, 6, 1, 5, 0, 7, 4, 5, 0, 8, 2, 1, 5], store: { you: 11, gattu: 10 }, turn: 'you', over: false, target: 36 });
      z.preview(0);                                                /* 2 shells: ends on cup 3, no kasi */
      const n = document.querySelectorAll('[data-preview] text').length;
      z.preview(3);                                                /* 1 shell: ends on cup 5, cup 6 is empty, cup 7 is the kasi */
      out[t] = { n, last: !!document.querySelector('[data-ghost-last="4"]'), cap: !!document.querySelector('[data-ghost-cap="7"]'),
        say: document.querySelector('.pz-say').textContent, sr: document.querySelector('.pz-sr').textContent, aria: document.querySelector('.pz-pit[data-pit="3"]').getAttribute('aria-label') };
    }
    return out;
  });
  const { naya, saathi, ustaad } = m;
  if (!naya.last || !naya.cap || naya.n < 2 || !/\+7/.test(naya.say) || !/takes 7/.test(naya.sr)) throw new Error('Naya: ' + JSON.stringify(naya));
  if (!saathi.last || saathi.cap || !/lands in your cup 5/.test(saathi.sr) || /takes|\+7/.test(saathi.sr + saathi.say + saathi.aria)) throw new Error('Saathi: ' + JSON.stringify(saathi));
  if (ustaad.last || ustaad.cap || ustaad.n || /lands|takes|\+7/.test(ustaad.sr + ustaad.say + ustaad.aria)) throw new Error('Ustaad: ' + JSON.stringify(ustaad));
}, { vp: DESK });

check('keys', 'keyboard: ←/→ between your cups, Space previews, Esc cancels, Enter sows, 1–7 picks; the screen-reader line; your cups rimmed', async ({ p }) => {
  await coached(p); await go(p);
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
  const f = await Z(p, () => document.activeElement.getAttribute('data-pit'));
  if (f !== '2') throw new Error('→ twice lands on cup index ' + f);
  await p.keyboard.press(' ');
  const pv = await Z(p, () => ({ pv: document.querySelector('.pz-stage svg g[data-preview]') ? 1 : 0, sr: document.querySelector('.pz-sr').textContent }));
  if (!pv.pv) throw new Error('Space shows no preview');
  if (!/^Cup 3, \d+ shells?, lands in (your|Gattu’s) cup \d\b/.test(pv.sr)) throw new Error('screen-reader line: ' + pv.sr);
  await p.keyboard.press('Escape');
  if (await Z(p, () => !!document.querySelector('.pz-stage svg g[data-preview]'))) throw new Error('Esc does not cancel the preview');
  await p.keyboard.press('5');
  const five = await Z(p, () => document.querySelector('.pz-stage svg g[data-preview]').getAttribute('data-preview'));
  if (five !== '4') throw new Error('5 picks cup index ' + five);
  await p.keyboard.press('Enter');
  await p.waitForTimeout(150);
  const after = await Z(p, () => ({ busy: document.getElementById('tsthost').__pz.busy(), drops: document.getElementById('tsthost').__pz.drops.length }));
  if (!after.busy) throw new Error('Enter does not sow');
  const rims = await Z(p, () => ({ you: document.querySelectorAll('.pz-rim[data-rim="you"]').length, g: document.querySelectorAll('.pz-rim[data-rim="gattu"]').length,
    same: getComputedStyle(document.querySelector('.pz-rim[data-rim="you"]')).stroke === getComputedStyle(document.querySelector('.pz-rim[data-rim="gattu"]')).stroke }));
  if (rims.you !== 7 || rims.g !== 7 || rims.same) throw new Error('your cups and Gattu’s are not told apart: ' + JSON.stringify(rims));
}, { vp: DESK });

check('touch', 'touch: a press shows the trail, lifting away cancels, a second tap sows', async ({ p }) => {
  await coached(p); await go(p);
  const pt = async (type, x, y, target) => Z(p, a => {
    const el = a.target ? document.querySelector(a.target) : document.elementFromPoint(a.x, a.y);
    el.dispatchEvent(new PointerEvent(a.type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', clientX: a.x, clientY: a.y, isPrimary: true }));
  }, { type, x, y, target });
  const b = await Z(p, () => { const r = document.querySelector('.pz-stage .pz-pit[data-pit="3"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height }; });
  const pv = () => Z(p, () => document.querySelector('.pz-stage svg g[data-preview]') ? document.querySelector('.pz-stage svg g[data-preview]').getAttribute('data-preview') : null);
  await pt('pointerdown', b.x, b.y, '.pz-stage .pz-pit[data-pit="3"]');
  if ((await pv()) !== '3') throw new Error('pressing a pit shows no trail');
  await pt('pointerup', b.x, b.y - b.h * 3, '.pz-stage');
  if ((await pv()) !== null) throw new Error('lifting away does not cancel');
  if (await Z(p, () => document.getElementById('tsthost').__pz.busy())) throw new Error('lifting away sowed');
  await pt('pointerdown', b.x, b.y, '.pz-stage .pz-pit[data-pit="3"]');
  await pt('pointerup', b.x, b.y, '.pz-stage .pz-pit[data-pit="3"]');
  if (await Z(p, () => document.getElementById('tsthost').__pz.busy())) throw new Error('the first tap sowed — it should only preview');
  if ((await pv()) !== '3') throw new Error('the first tap left no preview');
  await pt('pointerdown', b.x, b.y, '.pz-stage .pz-pit[data-pit="3"]');
  await pt('pointerup', b.x, b.y, '.pz-stage .pz-pit[data-pit="3"]');
  await p.waitForTimeout(80);
  if (!(await Z(p, () => document.getElementById('tsthost').__pz.busy()))) throw new Error('the second tap did not sow');
}, { vp: PHONE, touch: true });

check('adapt', 'Gattu steps up after two wins, down after two losses, deterministically; openings rotate, each mirror-fair', async ({ p }) => {
  await go(p);
  const r = await Z(p, () => {
    const PZ = window.IND_PZ;
    let m = { tier: 0, run: [] }; const seq = [];
    for (const res of ['win', 'loss', 'win', 'win', 'win', 'win', 'loss', 'loss', 'loss', 'loss', 'loss', 'loss']) { m = PZ.adapt(m, res); seq.push(m.tier); }
    const st = PZ.fresh(PZ.OPENINGS[1], 36);
    const same = [1, 2, 3].map(() => PZ.choose(st, 4)).join();
    return { seq: seq.join(''), sums: PZ.OPENINGS.map(o => o.reduce((a, b) => a + b, 0)), same, n: PZ.OPENINGS.length };
  });
  if (r.seq !== '000112211000') throw new Error('tier sequence ' + r.seq);
  if (r.sums.some(s => s !== 35)) throw new Error('an opening is not 35 a side: ' + r.sums);
  if (new Set(r.same.split(',')).size !== 1) throw new Error('the same board got different moves');
  const opens = [];
  for (let k = 0; k < 3; k++) { await go(p); opens.push(await Z(p, () => document.getElementById('tsthost').__pz.state().pits.slice(0, 7).join(''))); }
  if (new Set(opens).size !== 3) throw new Error('openings do not rotate: ' + opens.join(' · '));
  const mirror = await Z(p, () => { const s = document.getElementById('tsthost').__pz.state().pits; return s.slice(0, 7).join() === s.slice(7).join(); });
  if (!mirror) throw new Error('an opening is not the same from Gattu’s seat');
});

check('clock', 'a hidden tab changes nothing; no right/wrong sound; leaving mid-sowing stops it; nothing is paid or reported', async ({ p }) => {
  await coached(p); await go(p);
  await Z(p, () => { window.IND_SFX.played.length = 0; document.getElementById('tsthost').__pz.commit(0); });
  await p.waitForTimeout(300);
  await Z(p, () => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
  const a = await Z(p, () => [...document.querySelectorAll('[data-count] text')].map(t => t.textContent).join());
  await p.waitForTimeout(1500);
  const b = await Z(p, () => [...document.querySelectorAll('[data-count] text')].map(t => t.textContent).join());
  if (a !== b) throw new Error('the board moved while the tab was hidden');
  await Z(p, () => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForTimeout(1500);
  const c = await Z(p, () => [...document.querySelectorAll('[data-count] text')].map(t => t.textContent).join());
  if (c === b) throw new Error('the board never resumed');
  await idle(p);
  const played = await Z(p, () => window.IND_SFX.played.slice());
  if (played.some(k => k === 'right' || k === 'wrong')) throw new Error('the engine played an answer sound: ' + played);
  if (!played.length) throw new Error('sowing made no sound through IND_SFX');
  await Z(p, () => { document.getElementById('tsthost').__pz.commit(document.getElementById('tsthost').__pz.state().pits.slice(0, 7).findIndex(v => v > 1)); });
  await p.waitForTimeout(200);
  const left = await Z(p, () => { const t = () => [...document.querySelectorAll('[data-count] text')].map(e => e.textContent).join(); window.__td(); window.__at = t(); return !!document.getElementById('tsthost').__pz; });
  await p.waitForTimeout(700);
  const still = await Z(p, () => window.__at === [...document.querySelectorAll('[data-count] text')].map(e => e.textContent).join());
  if (left || !still) throw new Error('the board plays on after it is taken down');
  if (await Z(p, () => window.__doneCalls)) throw new Error('leaving called done()');
}, { vp: DESK });

check('end', 'a game played to its end finishes on the host’s page: who won, the shells, no coins; the same through done()', async ({ p }) => {
  await coached(p); await real(p);
  const coins = () => Z(p, () => window.BI.S.coins);
  const c0 = await coins();
  for (let n = 0; n < 400; n++) {
    const s = await Z(p, () => {
      const h = document.getElementById('gamehost'), z = h && h.__pz; if (!z) return 'end';
      if (z.busy() || z.state().over) { document.querySelector('.pz-stage').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 3, pointerType: 'touch' })); return 'wait'; }
      if (z.state().turn === 'you') { z.commit(window.IND_PZ.choose(z.state(), 4)); window.__last = z.state(); }
      window.__st = z.state(); return 'play';
    });
    if (s === 'end') break;
    await p.waitForTimeout(60);
  }
  await p.waitForSelector('[data-gmh="again"]', { timeout: 5000 });
  const m = await Z(p, () => ({ h: (document.querySelector('.gf-finish h2') || {}).textContent, facts: [...document.querySelectorAll('.gx-facts > *')].map(e => e.textContent.trim()), text: (document.querySelector('.gf-finish') || {}).textContent }));
  if (!/won|Gattu|even/i.test(m.h || '')) throw new Error('the end does not say who won: ' + m.h);
  if (!m.facts.some(f => /your shells/.test(f)) || !m.facts.some(f => /Gattu/.test(f)) || !m.facts.some(f => /longest sowing/.test(f))) throw new Error('facts: ' + m.facts);
  if (!/no coins/i.test(m.text)) throw new Error('the end does not say it is played for fun');
  if (c0 !== await coins()) throw new Error('a heritage game paid');
  /* the engine's own word: nothing asked, nothing right, nothing to pay */
  await go(p, { reduced: true });
  await Z(p, () => { const z = document.getElementById('tsthost').__pz; z.setState({ pits: [0, 0, 1, 1, 0, 0, 9, 1, 1, 1, 0, 0, 0, 0], store: { you: 19, gattu: 2 }, turn: 'you', over: false, target: 20 }); z.commit(3); });
  await p.waitForFunction(() => window.__doneCalls, null, { timeout: 8000 });
  const d = await Z(p, () => ({ d: window.__done, n: window.__doneCalls }));
  if (d.n !== 1) throw new Error('done() called ' + d.n + ' times');
  if (d.d.asked !== 0 || d.d.firstTryRight !== 0 || 'kauris' in d.d || 'sikke' in d.d || 'coins' in d.d) throw new Error('done() reports answers or pay: ' + JSON.stringify(d.d));
}, { vp: DESK });

check('calm', 'with motion reduced a sowing is a still, numbered trail: nothing flies and nobody walks', async ({ p }) => {
  await coached(p); await go(p, { reduced: true });
  const m = await Z(p, async () => {
    const z = document.getElementById('tsthost').__pz, seen = new Set();
    z.setState({ pits: [2, 3, 6, 5, 5, 5, 4, 5, 5, 5, 5, 5, 5, 5], store: { you: 5, gattu: 0 }, turn: 'you', over: false, target: 36 });
    z.commit(2);
    let moved = 0, hand = 0, nums = 0;
    const t0 = performance.now();
    await new Promise(res => { (function f() {
      seen.add([...document.querySelectorAll('.pz-shells use')].map(u => u.getAttribute('transform')).join());
      if (document.querySelector('.pz-seat').style.transform) moved++;
      if (document.querySelector('[data-hand]')) hand++;
      nums = Math.max(nums, document.querySelectorAll('.pz-svgd > g:nth-of-type(4) text').length);
      if (performance.now() - t0 < 2600) requestAnimationFrame(f); else res();
    })(); });
    return { pictures: seen.size, moved, hand, nums };
  });
  if (m.moved || m.hand) throw new Error('something walked: ' + JSON.stringify(m));
  if (m.nums < 6) throw new Error('the trail is not numbered: ' + m.nums);
  if (m.pictures > 5) throw new Error(m.pictures + ' different pictures of the shells — they flew');
}, { vp: DESK });

const OUT = process.env.SHOTS ? process.env.SHOTS.replace(/\/?$/, '/') : require('os').tmpdir() + '/';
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
