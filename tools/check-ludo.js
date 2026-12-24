#!/usr/bin/env node
/* Bizzing India — Ludo, with Saap-Sidi and Pachisi inside it (games spec §4.6, docs/32), on the stage
   (docs/34).

     setup        the start page asks which board, who, how long and how Gattu plays, and only what
                  applies; the engine opens on the board with the first roll waiting and nothing before
                  it; every choice seats and deals what it says; the minutes it prints are true
     L1 quick     Jaldi with two Gattus finishes in five minutes of the game's own clock, on
                  five fixed dice sequences (the page's time is run on, frame by frame, not skipped)
     L2 onemove   no tap is ever asked for when only one move is legal: a choice only ever
                  shows two or more moves, and a lone move makes itself (keyboard play)
     L3 family    four players passing one device finish a game, by touch alone; at every turn the one
                  block is in that player's colour with their name and face; a face on the board is a
                  door to change who sits there
     L4 yard      with every token in the yard and no six, the line is "You need a 6 to
                  bring a token out" — never the exact-number reason
     L5 nocount   the engine reports no answers, draws no "N right", carries none of the
                  classes the old host read as answers, and pays nothing
     dice         fair, and the same for everybody: every number shown is the next draw of the one
                  generator, in order, whoever is playing and at every strength; nothing else draws
     chips        a choice names each destination (safe star / captures / risky / reaches
                  home / comes out) and marks it on the board, where one tap makes the move; Gattu's
                  strength moves one step after two games running, and never when it was chosen
     moments      a catch, a safe star, a token home and the last one in are four different moments;
                  a piece hops through every square; Gattu's turn is under 3 s and a tap hurries it;
                  behind the "?" the game waits
     sounds       the die, the steps, a token home: through IND_SFX, nowhere else
     saapsidi     the old link opens Saap-Sidi; the hub hides that entry; the youngest band taps its own
                  landing square; every ladder lifts and every snake slides, said aloud with its
                  meaning; a touch on one says it too
     pachisi      the bought way (§4.6.5): six cowries read off a sourced table (rule object with
                  sources[]); only a grace — 6, 10, 25 — brings a token out and throws again; the
                  "?" credits where it is played and names its sources; Space and a tap both
                  throw; it reports and pays nothing; Ludo without it shows no cowries
     shots        phones, a tablet and a desk, day and night: the board fits, and is written to
                  /tmp/ludo-shots for a person to look at

   Each was watched to fail by breaking the thing it holds.
   Run:  CHROME=/opt/pw-browsers/chromium NODE_PATH=../node_modules node tools/check-ludo.js [--only id[,id]]
*/
const fs = require('fs');
const path = require('path');
const http = require('http');

const APP = path.join(__dirname, '..', 'app');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp' };
/* The real stage (stage.js) in a bare page: the engine is mounted from window.IND_GAMES into the frame the
   app puts round it, with stub opts, so the check holds the engine whatever the host is doing. */
const STAGE = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="fonts.css"><link rel="stylesheet" href="tokens.css"><link rel="stylesheet" href="app.css"><link rel="stylesheet" href="look.css">
</head><body class="gx-on"><main id="root"></main>
<script>
  var KV = {};
  window.IND_STORE = { kidGet: function (k) { return k in KV ? KV[k] : null; }, kidSet: function (k, v) { KV[k] = String(v); } };
  window.BI = { Store: { kids: function () { return [{ id: 'k1', name: 'Asha', buddy: 'pt_rabbit', active: true }, { id: 'k2', name: 'Ravi', buddy: 'pt_monkey', active: false }]; } }, S: { name: 'Asha', buddy: 'pt_rabbit', gset: {} } };
  window.IND_ART_SRC = function (id) { return id === 'gattu' ? 'art/gattu.webp' : /^pt_|^mor$/.test(id) ? 'art/av/' + id + '.webp' : ''; };
  window.IND_BUDDY_TIER = function (id) { return /^pt_/.test(id) ? 'tales' : 'people'; };
  window.__said = [];
  try { window.speechSynthesis.speak = function (u) { window.__said.push(u.text); }; } catch (e) {}
  window.mount = function (id, opts) {
    var g = (window.IND_GAMES || []).filter(function (x) { return x.id === id; })[0], host;
    if (window.__td) { try { window.__td(); } catch (e) {} }
    document.getElementById('root').innerHTML = IND_STAGE.frame(g, { back: '<button type="button" class="gx-ib" aria-label="Back">x</button>', sound: true });
    host = document.getElementById('gamehost'); window.__answers = []; window.__done = null;
    opts = opts || {}; opts.id = id; opts.answer = function (r) { window.__answers.push(r); };
    if (window.__sg) window.__sg.destroy(); window.__sg = opts.stage = IND_STAGE.make(host, { id: id, frame: document.getElementById('gframe') });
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
/* a fixed dice sequence: Math.random replaced by a seeded generator before anything loads */
const seeded = seed => `(function(){var s=${seed}>>>0;Math.random=function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};})();`;
/* the page's time in our hands, for whole games in one go: frames 16 ms apart, timers in their order */
const VIRTUAL = `(function(){var now=0,q=[],id=0;performance.now=function(){return now;};Date.now=function(){return 1.8e12+now;};
  window.requestAnimationFrame=function(f){q.push([now+16,++id,f,1]);return id;};window.setTimeout=function(f,ms){q.push([now+(+ms||0),++id,f]);return id;};
  window.cancelAnimationFrame=window.clearTimeout=function(k){q=q.filter(function(x){return x[1]!==k;});};
  window.__tick=function(ms){var end=now+ms;for(;;){var b=null;q.forEach(function(x){if(x[0]<=end&&(!b||x[0]<b[0]||x[0]===b[0]&&x[1]<b[1]))b=x;});if(!b)break;q.splice(q.indexOf(b),1);now=Math.max(now,b[0]);b[2](now);}now=end;};})();`;
const st = p => p.evaluate(() => { const L = document.getElementById('gamehost').__ludo; return L ? { view: L.view, phase: L.phase, cur: L.cur,
  n: L.moves.length, bot: L.seats[L.cur] && L.seats[L.cur].kind === 'gattu', seats: L.seats.length } : null; });
const click = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('no ' + s); e.click(); }, sel);
const feed = p => p.evaluate(() => (document.querySelector('.lu-feed') || {}).textContent || '');
/* one game, as the host mounts it: the start page's answers in opts.setup */
const mount = (p, setup, o) => p.evaluate(a => window.mount(a.id, Object.assign({ band: '8-10', setup: a.setup }, a.o)), { id: (o && o.id) || 'ludo', setup, o: o && o.opts || {} });
const L = (p, fn, arg) => p.evaluate(`(${fn})(document.getElementById('gamehost').__ludo, ${JSON.stringify(arg === undefined ? null : arg)})`);
/* a person at the keyboard or with a finger, who rolls and takes the first move */
const tapper = p => async s => { if (s.phase === 'roll') await click(p, '.arc-die'); else if (s.phase === 'choose') await click(p, '.lu-choice'); };
/* the next numbers the die will show (then the page's own generator again) */
const load = (p, list) => p.evaluate(q => { const o = Math.random; q = q.slice(); Math.random = () => q.length ? (q.shift() - 0.5) / 6 : o(); }, list);

/* Play to the end on the page's own clock. `act` decides what a person does at each beat;
   `watch` sees every state. Returns the virtual milliseconds the game took. */
async function playOut(p, act, watch, limitMs) {
  let t = 0;
  while (t < limitMs) {
    const s = await st(p);
    if (!s || s.view !== 'play') return t;
    if (watch) await watch(s);
    if (!s.bot && (s.phase === 'roll' || s.phase === 'choose' || s.phase === 'count')) await act(s);
    await p.clock.runFor(250); t += 250;
  }
  return t;
}

check('setup', 'the start page asks only what applies, and the engine opens on the board with the first roll waiting', async ({ p }) => {
  const ask = set => p.evaluate(set => { window.BI.S.gset.ludo = set; const g = IND_GAMES.find(x => x.id === 'ludo'); return g.setup().map(q => ({ id: q.id, ask: q.ask, def: q.def, n: q.options.map(o => o.id), subs: q.options.map(o => o.sub || ''), same: q.options === q.options })); }, set);
  const ids = q => q.filter(x => x.n.length).map(x => x.id).join();
  let q = await ask({});
  if (ids(q) !== 'board,who,len,gattu') throw new Error('a new child is asked ' + ids(q));
  if (q.map(x => x.def).join() !== 'ludo,g,jaldi,pace') throw new Error('the defaults are ' + q.map(x => x.def).join());
  if (q.some(x => !x.ask) || q.some(x => !x.same)) throw new Error('a question has no words, or makes its list anew each time (the start page marks the chosen one by identity)');
  if (ids(await ask({ board: 'saapsidi' })) !== 'board,who') throw new Error('Saap-Sidi is asked ' + ids(await ask({ board: 'saapsidi' })));
  if (ids(await ask({ who: '3' })) !== 'board,who,len') throw new Error('three people are asked how Gattu plays');
  /* every choice seats and deals what it says */
  const plan = { g: ['Asha', 'Gattu'], 2: ['Asha', 'Ravi'], '2g': ['Asha', 'Gattu', 'Ravi'], 3: ['Asha', 'Ravi', 'Grown-up'], '3g': ['Asha', 'Ravi', 'Gattu', 'Grown-up'], 4: ['Asha', 'Ravi', 'Grown-up', 'Friend'] };
  for (const who of q[1].n) {
    await mount(p, { who, len: 'classic' });
    const S = await L(p, g => ({ n: g.seats.map(s => s.name), q: g.seats.map(s => s.q), av: g.seats.map(s => s.av), T: g.seats.map(s => s.T.length), phase: g.phase, view: g.view, cur: g.cur }));
    if (S.n.slice().sort().join() !== plan[who].slice().sort().join()) throw new Error(who + ' seats ' + S.n.join(', '));
    if (new Set(S.q).size !== S.n.length || new Set(S.av).size !== S.n.length || S.q[0] !== 3) throw new Error(who + ': two players share a corner or a face, or the child is not nearest');
    if (S.phase !== 'roll' || S.view !== 'play' || S.cur !== 0) throw new Error(who + ' opens on ' + S.view + '/' + S.phase);
    const pg = await p.evaluate(() => ({ b: [...document.querySelectorAll('#gamehost button')].map(b => b.textContent.trim()).filter(t => /start|begin|play/i.test(t)), sheet: !!document.querySelector('.gx-sheet'), die: !document.querySelector('.arc-die').disabled, toks: document.querySelectorAll('.lu-tok').length }));
    if (pg.b.length || pg.sheet || !pg.die || pg.toks !== 4 * S.n.length) throw new Error(who + ': something stands before the first roll: ' + JSON.stringify(pg));
  }
  for (const [len, n, out] of [['jaldi', 2, 1], ['classic', 4, 0], ['lambi', 4, 0]]) {
    await mount(p, { who: 'g', len });
    const T = await L(p, g => g.seats.map(s => [s.T.length, s.T.filter(x => x === 0).length]));
    if (T.some(t => t[0] !== n || t[1] !== out)) throw new Error(len + ' deals ' + JSON.stringify(T));
  }
  /* the minutes printed on the start page, against whole games in the page's own time: a person who takes 1.2 s
     to roll and 2.5 s to choose, five fixed dice sequences, the middle one */
  const T = await p.evaluate(() => {
    const run = (who, len, seed) => {
      let s = seed >>> 0; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      window.mount('ludo', { band: '8-10', setup: { who, len, gattu: 'saathi' } }); window.__tick(100);
      const g = document.getElementById('gamehost').__ludo, t0 = performance.now();
      while (g.view === 'play' && performance.now() - t0 < 36e5) {
        const person = g.seats[g.cur].kind !== 'gattu';
        if (person && g.phase === 'roll') { window.__tick(1200); document.querySelector('.arc-die').click(); }
        else if (person && g.phase === 'choose') { window.__tick(2500); document.querySelector('.lu-choice').click(); }
        window.__tick(100);
      }
      return (performance.now() - t0) / 60000;
    };
    const said = who => { window.BI.S.gset.ludo = { who }; return IND_GAMES.find(x => x.id === 'ludo').setup().find(q => q.id === 'len').options.slice(0, 2).map(o => parseFloat(o.sub)); };
    return ['g', '2', '4'].map(who => ({ who, said: said(who), took: ['jaldi', 'classic'].map(len => [5, 8, 12, 31, 77].map(x => run(who, len, x)).sort((a, b) => a - b)[2]) }));
  });
  console.log('         a middling game: ' + T.map(t => t.who + ' ' + t.took.map((m, k) => m.toFixed(1) + ' (says ' + t.said[k] + ')').join(', ')).join(' · ') + ' min');
  T.forEach(t => t.took.forEach((m, k) => { if (!(Math.abs(t.said[k] - m) <= Math.max(1, m * 0.25))) throw new Error(t.who + ' says ' + t.said[k] + ' min; a middling game takes ' + m.toFixed(1)); }));
}, { seed: 4 });

check('quick', 'L1: Jaldi with two Gattus finishes in five minutes of game time, on five dice sequences', async ({ p }) => {
  const R = await p.evaluate(() => [11, 23, 37, 41, 59].map(seed => {
    let s = seed; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    window.mount('ludo', { band: '8-10', setup: { who: 'gattus', len: 'jaldi' } });
    const g = document.getElementById('gamehost').__ludo, t0 = performance.now(); let asked = 0;
    while (g.view === 'play' && performance.now() - t0 < 15 * 60000) { window.__tick(100); if (g.phase === 'choose' || !document.querySelector('.arc-die').disabled) asked++; }
    return { min: (performance.now() - t0) / 60000, view: g.view, asked };
  }));
  if (R.some(r => r.asked)) throw new Error('a person was asked to act in a game of two bots');
  if (R.some(r => r.view !== 'over')) throw new Error('two Gattus did not finish in 15 game minutes');
  const t = R.map(r => r.min.toFixed(1));
  if (R.some(r => r.min > 5)) throw new Error('a Jaldi game took more than five minutes: ' + t.join(', '));
  console.log('         Jaldi, two Gattus: ' + t.join(' · ') + ' min');
});

/* the person's half of a keyboard game: Space rolls, a number key picks */
const keyboardHuman = (p, log) => async s => {
  if (s.phase === 'roll') { await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.keyboard.press('Space'); }
  else if (s.phase === 'choose') { log.choices++; await p.keyboard.press('1'); }
};

check('onemove', 'L2: a choice is only ever offered between two or more moves; a lone move makes itself (keyboard)', async ({ p }) => {
  await mount(p, { who: 'g', len: 'classic' });
  const log = { choices: 0, lone: 0, bad: [] };
  let was = '';
  const ms = await playOut(p, keyboardHuman(p, log), async s => {
    if (s.phase === 'choose' && s.n < 2) log.bad.push('a choice of ' + s.n);
    const f = await p.evaluate(() => document.querySelector('.lu-sub').textContent);
    if (/Only one token can move/.test(f) && was !== f) { log.lone++; if (s.phase === 'choose') log.bad.push('a lone move that waits for a tap'); }
    was = f;
  }, 40 * 60 * 1000);
  const s = await st(p);
  if (log.bad.length) throw new Error(log.bad[0] + ' — a tap was asked for with only one legal move');
  if (!log.lone) throw new Error('no lone move ever made itself in a whole game');
  if (!log.choices) throw new Error('no real choice came up in a whole Classic game');
  if (s.view !== 'over') throw new Error('the game did not finish in 40 game minutes (' + s.phase + ')');
  console.log(`         Classic vs Gattu: ${(ms / 60000).toFixed(1)} min, ${log.choices} choices, ${log.lone}+ lone moves made by themselves`);
}, { seed: 7 });

check('family', 'L3: four players pass one device and finish a game, by touch alone; whose turn it is is the whole block', async ({ p }) => {
  await mount(p, { who: '2', len: 'jaldi' });
  await click(p, '[data-go="seat"][data-v="1"]'); await p.clock.runFor(200); await p.evaluate(() => [...document.querySelectorAll('.gx-opt')].find(b => b.textContent.trim() === 'Grown-up').click()); await p.clock.runFor(400);
  if ((await L(p, g => g.seats[1].name)) !== 'Grown-up') throw new Error('the second seat cannot be given to a grown-up');
  await mount(p, { who: '4', len: 'jaldi' });
  /* a face on the board is a door: who sits there, which face, and before anyone moves, which colour */
  const seat = () => L(p, g => g.seats.map(s => [s.name, s.av, s.q]));
  const change = async (i, label) => { await click(p, `[data-go="seat"][data-v="${i}"]`); await p.clock.runFor(200); await p.evaluate(l => { const b = [...document.querySelectorAll('.gx-opt')].find(b => b.textContent.trim() === l); if (!b) throw new Error('no "' + l + '" to choose'); b.click(); }, label); await p.clock.runFor(400); };
  await change(3, 'Lion'); await change(3, 'Red');
  const S1 = await seat();
  if (S1[3].join() !== 'Friend,pt_lion,3' || S1[0][2] === 3) throw new Error('changing the fourth seat gave ' + JSON.stringify(S1));
  if (new Set(S1.map(x => x[0])).size !== 4 || new Set(S1.map(x => x[2])).size !== 4) throw new Error('two seats share a name or a colour: ' + JSON.stringify(S1));
  const turns = {}, bad = [];
  await playOut(p, async s => {
    if (!turns[s.cur]) {
      turns[s.cur] = await p.evaluate(() => { const t = document.querySelector('.lu-turn'), f = t.querySelector('.lu-face img'); return { bg: getComputedStyle(t).backgroundColor, sc: t.style.getPropertyValue('--sc').trim(), words: t.querySelector('.lu-words').textContent, face: f ? f.getAttribute('src') : '', ring: [...document.querySelectorAll('.lu-seat.now')].map(e => +e.dataset.seat).join(), tok: document.querySelector('.lu-tok[data-seat="' + document.getElementById('gamehost').__ludo.cur + '"]').style.getPropertyValue('--sc').trim() }; });
      const x = turns[s.cur], nm = S1[s.cur][0];
      if (x.words.indexOf(nm) < 0) bad.push('the block does not name ' + nm + ': ' + x.words);
      if (x.sc !== x.tok) bad.push('the block is not in ' + nm + '’s colour');
      if (x.face.indexOf(S1[s.cur][1]) < 0) bad.push('the block does not wear ' + nm + '’s face');
      if (x.ring !== String(s.cur)) bad.push('the ringed face on the board is ' + x.ring);
      if (s.cur && !/pass it to/i.test(x.words)) bad.push('nothing says to pass the phone: ' + x.words);
    }
    await tapper(p)(s);
  }, null, 40 * 60 * 1000);
  if (bad.length) throw new Error(bad[0]);
  const s = await st(p);
  if (s.view !== 'over') throw new Error('four players did not finish');
  if (Object.keys(turns).length !== 4) throw new Error('only ' + Object.keys(turns).length + ' of the four seats ever took a turn');
  await p.clock.runFor(4000);
  const d = await p.evaluate(() => window.__done);
  if (!d || d.order.length !== 4 || d.head.indexOf(d.order[0]) < 0 || d.facts.filter(f => / home$/.test(f.t) && /of/.test(f.t)).length !== 4) throw new Error('the end does not say how the four came home: ' + JSON.stringify(d));
}, { seed: 5, vp: PHONE });

check('yard', 'L4: every token in the yard and no six says "You need a 6 to bring a token out"', async ({ p }) => {
  await mount(p, { who: 'g', len: 'classic' });
  let seen = '';
  for (let k = 0; k < 60 && !seen; k++) {
    const s = await st(p);
    if (!s.bot && s.phase === 'roll') {
      await click(p, '.arc-die');
      await p.clock.runFor(1000);
      const allIn = await L(p, g => g.seats[0].T.every(x => x === -1)), f = await feed(p);
      if (allIn && (await L(p, g => g.die)) !== 6) seen = f;
      if (/exact number/.test(f) && allIn) throw new Error('with every token in the yard it said: ' + f);
    } else await p.clock.runFor(300);
  }
  if (!/^You need a 6 to bring a token out\.?$/.test(seen)) throw new Error('the yard line was: "' + seen + '"');
}, { seed: 3 });

check('nocount', 'L5: no answers reported, no "N right", no answer classes, and done pays nothing', async ({ p }) => {
  await mount(p, { who: 'g', len: 'jaldi' });
  const bad = [];
  await playOut(p, tapper(p), async () => {
    const m = await p.evaluate(() => {
      const h = document.getElementById('gframe');
      return { txt: /\b\d+\s+right\b|right this game/i.test(h.textContent), cls: !!h.querySelector('.good,.warm,.is-right,.is-warm,.gf-rights') };
    });
    if (m.txt) bad.push('a right-counter is drawn'); if (m.cls) bad.push('an answer class is on the board');
  }, 20 * 60 * 1000);
  if (bad.length) throw new Error(bad[0]);
  await p.clock.runFor(4000);
  const r = await p.evaluate(() => ({ a: window.__answers.length, d: window.__done }));
  if (r.a) throw new Error(r.a + ' answers reported by a game that has none');
  if (!r.d) throw new Error('the game did not hand over at its end');
  if (r.d.asked || r.d.firstTryRight || r.d.kauris || r.d.coins || r.d.score != null) throw new Error('done carries a pay or answer field: ' + JSON.stringify(r.d));
  if (!r.d.head || !(r.d.facts || []).some(f => /roll/.test(f.t))) throw new Error('the end has nothing to tell: ' + JSON.stringify(r.d));
  const reg = await p.evaluate(() => { const g = IND_GAMES.filter(x => x.id === 'ludo')[0]; return { t: g.teaches, sub: g.sub }; });
  if (reg.t !== false || !reg.sub) throw new Error('the ludo entry must say teaches:false and carry a sub');
}, { seed: 9 });

check('dice', 'fair, and the same for everybody: each number shown is the next draw of the one generator, whoever plays and however strong', async ({ p }) => {
  /* the two draws themselves, on the browser's own Math.random: chi-square, 0.01% limits */
  const X = await p.evaluate(() => {
    const T = window.IND_GAMES_TEST, n = 60000, d = [0, 0, 0, 0, 0, 0], c = [0, 0, 0, 0, 0, 0, 0], s = [0, 0, 0, 0, 0, 0], bin = [1, 6, 15, 20, 15, 6, 1];
    let i, w, x = 0, y = 0, z = 0;
    for (i = 0; i < n; i++) d[T.rollDie() - 1]++;
    for (i = 0; i < n; i++) { w = T.throwCowries(); c[w.up]++; w.faces.forEach((f, k) => { if (f) s[k]++; }); }
    d.forEach(v => { x += Math.pow(v - n / 6, 2) / (n / 6); }); c.forEach((v, k) => { const e = n * bin[k] / 64; y += Math.pow(v - e, 2) / e; }); s.forEach(v => { z += Math.pow(v - n / 2, 2) / (n / 4); });
    return { x, y, z, args: T.rollDie.length + T.throwCowries.length };
  });
  if (X.x > 25.7) throw new Error('the die is not fair: chi-square ' + X.x.toFixed(1) + ' on 5');
  if (X.y > 27.9 || X.z > 27.9) throw new Error('the cowries are not fair: ' + X.y.toFixed(1) + ', shell by shell ' + X.z.toFixed(1) + ' on 6');
  if (X.args) throw new Error('something is told to the dice');
  /* and in play: the log is the generator's own numbers, one for one */
  const seats = {};
  for (const [set, skin] of [[{ who: 'g', len: 'jaldi', gattu: 'naya' }, null], [{ who: 'g', len: 'jaldi', gattu: 'ustaad' }, null], [{ who: '2g', len: 'jaldi', gattu: 'pace' }, null], [{ who: '2', board: 'saapsidi' }, null], [{ who: 'g', len: 'jaldi' }, 'mode-ludo-pachisi']]) {
    const g = await p.evaluate(a => {
      let k = 91; const dr = []; Math.random = () => { k = (k + 0x6D2B79F5) | 0; let t = Math.imul(k ^ (k >>> 15), 1 | k); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; const v = ((t ^ (t >>> 14)) >>> 0) / 4294967296; dr.push(v); return v; };
      window.mount('ludo', { band: '8-10', skin: a.skin, setup: a.set });
      const g = document.getElementById('gamehost').__ludo, t0 = performance.now();
      while (g.view === 'play' && performance.now() - t0 < 40 * 60000) { window.__tick(100); if (g.seats[g.cur].kind === 'gattu') continue; if (g.phase === 'roll') document.querySelector('.arc-die').click(); else if (g.phase === 'choose') document.querySelector('.lu-choice').click(); }
      return { log: g.log.filter(x => !x.out), view: g.view, dr };
    }, { set, skin }), dr = g.dr, per = skin ? 6 : 1;
    if (g.view !== 'over') throw new Error('a game did not end: ' + JSON.stringify(set));
    if (dr.length !== g.log.length * per) throw new Error(dr.length + ' draws for ' + g.log.length + ' throws — something else is drawing, or a throw was drawn again');
    g.log.forEach((x, i) => {
      const v = skin ? { 0: 25, 1: 10, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6 }[dr.slice(i * 6, i * 6 + 6).filter(r => r < 0.5).length] : 1 + Math.floor(dr[i] * 6);
      if (x.value !== v) throw new Error('throw ' + (i + 1) + ' was drawn ' + v + ' and shown ' + x.value + ' to seat ' + x.seat + ' in ' + JSON.stringify(set));
      if (!skin) { const k = x.seat; (seats[k] = seats[k] || [0, 0]); seats[k][0]++; seats[k][1] += v; }
    });
  }
  console.log('         average roll by seat: ' + Object.keys(seats).map(k => (seats[k][1] / seats[k][0]).toFixed(2) + ' (' + seats[k][0] + ')').join(' · ') + ' · chi-square ' + X.x.toFixed(1) + ' / ' + X.y.toFixed(1));
});

check('chips', 'every destination named and marked, one tap on it moves; Gattu\'s strength moves one step after two games running, deterministically', async ({ p }) => {
  /* a set position: a 5 from here offers a star, a capture, a risk and home */
  const deal = async () => { await mount(p, { who: 'g', len: 'classic', gattu: 'saathi' }); await L(p, g => { g.seats[0].T = [3, 10, 30, 51]; g.seats[1].T = [41, 5, -1, -1]; g.redraw(); }); await load(p, [5]); await click(p, '.arc-die'); await p.clock.runFor(1200); };
  await deal();
  const C = await p.evaluate(() => ({ ch: [...document.querySelectorAll('.lu-choice span')].map(b => b.textContent), marks: [...document.querySelectorAll('.lu-dest')].map(e => e.textContent), live: document.querySelectorAll('.lu-tok.live').length, dots: document.querySelectorAll('.lu-dot').length }));
  const want = ['safe star', 'captures Gattu', 'next to Gattu — risky', 'reaches home'];
  if (C.ch.join('|') !== want.join('|')) throw new Error('the four moves were named: ' + C.ch.join(' / '));
  if (C.marks.join('') !== '1234' || C.live !== 4 || C.dots !== 16) throw new Error('on the board: destinations ' + C.marks.join(',') + ', ' + C.live + ' live tokens, ' + C.dots + ' steps — wanted 1,2,3,4, four and sixteen');
  /* the mark under a finger is where the token ends */
  const mv = await L(p, g => g.moves.map(m => { const a = g.at(0, m.t, m.to), e = document.querySelectorAll('.lu-dest')[g.moves.indexOf(m)].getBoundingClientRect(); return Math.hypot(e.left + e.width / 2 - a.x, e.top + e.height / 2 - a.y); }));
  if (Math.max(...mv) > 1.5) throw new Error('a destination is drawn ' + Math.max(...mv).toFixed(1) + ' px from where the token would stand');
  await p.keyboard.press('2'); await p.clock.runFor(3500);
  let T = await L(p, g => g.seats.map(s => s.T.join(',')));
  if (T[1].split(',')[0] !== '-1' || T[0].split(',')[1] !== '15') throw new Error('the capture did not send Gattu home: ' + T.join(' | '));
  /* one tap: on the token, and on the place it would land */
  for (const [t, which] of [[0, 'from'], [2, 'to']]) {
    await deal();
    const a = await L(p, (g, x) => { const m = g.moves[x[0]]; return g.at(0, m.t, m[x[1]]); }, [t, which]);
    await p.mouse.click(a.x, a.y); await p.clock.runFor(1600);
    T = await L(p, g => g.seats[0].T); if (T[t] !== [8, 15, 35, 56][t]) throw new Error('a tap on the ' + (which === 'from' ? 'token' : 'landing place') + ' did not move it: ' + T.join());
  }
  /* the tier: two family wins → up one; two Gattu wins → down one; alternating → unchanged */
  const t = await p.evaluate(() => {
    const A = window.IND_GAMES_TEST.ludoAdapt, r = [];
    let m = { tier: 1, run: 0 }; A(m, true); r.push(m.tier); A(m, true); r.push(m.tier);
    m = { tier: 1, run: 0 }; A(m, false); A(m, false); r.push(m.tier);
    m = { tier: 1, run: 0 }; A(m, true); A(m, false); A(m, true); A(m, false); r.push(m.tier);
    m = { tier: 2, run: 0 }; A(m, true); A(m, true); r.push(m.tier);
    return r;
  });
  if (t.join() !== '1,2,0,1,2') throw new Error('tier walk ' + t.join() + ', wanted 1,2,0,1,2');
  /* a chosen strength is that strength, and leaves the pace alone */
  const win = async gattu => { await mount(p, { who: 'g', len: 'jaldi', gattu }); await L(p, g => { g.seats[0].T = [56, 51]; g.redraw(); }); await load(p, [5]); await click(p, '.arc-die'); const k = await L(p, g => g.tier); await p.clock.runFor(9000); return [k, JSON.parse(await p.evaluate(() => window.IND_STORE.kidGet('india.ludo.v1') || '{"tier":1,"run":0}')), await p.evaluate(() => (window.__done || { facts: [] }).facts.map(f => f.n + ' ' + f.t).join())]; };
  for (const [g, k] of [['naya', 0], ['saathi', 1], ['ustaad', 2]]) { const r = await win(g); if (r[0] !== k || r[1].run) throw new Error(g + ' plays at tier ' + r[0] + ' and leaves ' + JSON.stringify(r[1])); }
  await win('pace'); const r2 = await win('pace');
  if (r2[1].tier !== 2 || !/Ustaad is how Gattu plays next/.test(r2[2])) throw new Error('two wins at my pace: ' + JSON.stringify(r2));
}, { seed: 13 });

check('moments', 'a catch, a star, home and the last one in are four different moments; every square is hopped; Gattu is quick and a tap hurries him; the "?" waits', async ({ p }) => {
  const play = async (T, G, die) => { await mount(p, { who: 'g', len: 'jaldi', gattu: 'naya' }); await L(p, (g, a) => { g.seats[0].T = a[0]; g.seats[1].T = a[1]; g.redraw(); }, [T, G]); await p.evaluate(() => { window.IND_SFX.played.length = 0; }); await load(p, die); await click(p, '.arc-die'); };
  const watch = async ms => { const r = { pop: '', fx: 0, words: new Set(), ps: new Set() }; for (let t = 0; t < ms; t += 50) { await p.clock.runFor(50); const x = await p.evaluate(() => { const g = document.getElementById('gamehost').__ludo; return { pop: (document.querySelector('.lu-pop') || {}).textContent || '', fx: document.querySelectorAll('.lu-fx').length, w: document.querySelector('.lu-feed') ? document.querySelector('.lu-feed').textContent : '', p: g.seats[0].T.join('/'), cur: g.cur, view: g.view }; }); if (x.pop) r.pop = x.pop; r.fx = Math.max(r.fx, x.fx); r.words.add(x.w); r.ps.add(x.p); if (x.cur || x.view !== 'play') break; } r.snd = await p.evaluate(() => window.IND_SFX.played.join()); return r; };
  await play([10, 56], [41, 53], [5]); let r = await watch(5000);
  if (r.pop !== 'Caught!' || !r.fx || !/medal/.test(r.snd) || ![...r.words].some(w => /caught Gattu/i.test(w))) throw new Error('a catch: ' + JSON.stringify([r.pop, r.fx, r.snd]));
  if ([11, 12, 13, 14, 15].some(k => !r.ps.has(k + '/56'))) throw new Error('the token did not hop through every square: ' + [...r.ps].join(' '));
  await play([5, 56], [20, 53], [3]); r = await watch(5000);
  if (r.pop || !r.fx || !/sab-learn/.test(r.snd) || ![...r.words].some(w => /safe/i.test(w))) throw new Error('a safe star: ' + JSON.stringify([r.pop, r.fx, r.snd, [...r.words]]));
  await play([53, -1], [20, 53], [3]); r = await watch(5000);
  if (r.pop !== 'Home!' || !/win/.test(r.snd) || ![...r.words].some(w => /1 of 2 home/.test(w))) throw new Error('home: ' + JSON.stringify([r.pop, r.snd, [...r.words]]));
  await play([53, 56], [20, 53], [3]); r = await watch(5000);
  if (r.pop !== 'All home!') throw new Error('the last one in: ' + JSON.stringify([r.pop, r.snd]));
  await p.clock.runFor(4000); if (!(await p.evaluate(() => window.__done && window.__done.win))) throw new Error('the last one in did not end the game');
  /* Gattu: from the end of my move to my next roll */
  const turn = async tap => { await play([10, 56], [20, 53], [2, 4]); let t = 0, go = false; for (; t < 9000; t += 50) { await p.clock.runFor(50); const s = await st(p); if (s.bot && !go) { go = true; t = 0; if (tap) await click(p, '.lu-board'); } if (go && !s.bot) break; } return t; };
  const slow = await turn(false), fast = await turn(true);
  if (slow > 3000) throw new Error('Gattu’s turn took ' + slow + ' ms');
  if (fast > slow * 0.45) throw new Error('a tap did not hurry him: ' + slow + ' → ' + fast + ' ms');
  /* the "?" holds the game */
  await mount(p, { who: 'g', len: 'lambi' }); await p.clock.runFor(400); await click(p, '.lu-about'); await p.clock.runFor(300);
  const ab = await p.evaluate(() => (document.querySelector('.gx-sheet') || {}).textContent || '');
  if (!/Pachisi/.test(ab) || !/across India/.test(ab) || !/third six is lost/.test(ab)) throw new Error('the "?" does not say where Ludo is from and this length’s rule: ' + ab.slice(0, 120));
  await p.keyboard.press('Enter'); await p.clock.runFor(400);
  if (await p.evaluate(() => !!document.querySelector('.gx-sheet'))) throw new Error('Enter does not close the "?"');
  if ((await st(p)).phase !== 'roll') throw new Error('closing the "?" rolled the die');
  console.log(`         Gattu’s turn ${slow} ms, hurried ${fast} ms`);
}, { seed: 19 });

check('sounds', 'the die, the steps and a token home sound through IND_SFX', async ({ p }) => {
  await mount(p, { who: 'g', len: 'jaldi' });
  await playOut(p, tapper(p), null, 20 * 60 * 1000);
  const played = await p.evaluate(() => window.IND_SFX.played.slice());
  if (played.indexOf('tap') < 0) throw new Error('no die or step sound');
  if (played.indexOf('win') < 0 && played.indexOf('medal') < 0) throw new Error('no home or capture sound: ' + played.slice(-10).join(','));
  if (played.indexOf('right') >= 0 || played.indexOf('wrong') >= 0) throw new Error('the board played an answer sound');
  if (played.indexOf('coin') >= 0) throw new Error('a game that pays nothing played the coin sound');
  const src = fs.readFileSync(path.join(APP, 'games-arcade.js'), 'utf8');
  if (/AudioContext|new Audio\(/.test(src)) throw new Error('games-arcade.js makes its own sound');
  if (/in a row|streak/i.test(src)) throw new Error('streak copy in games-arcade.js');
}, { seed: 17 });

check('saapsidi', 'the old link lands on Saap-Sidi; hidden from the hub; the youngest tap their square; each virtue and slip said aloud, moved and touchable', async ({ p }) => {
  const reg = await p.evaluate(() => { const g = IND_GAMES.filter(x => x.id === 'saapsidi')[0]; return g ? { hide: g.hide, t: g.teaches, q: g.setup().map(q => q.id).join() } : null; });
  if (!reg || reg.hide !== true || reg.t !== false || reg.q !== 'who') throw new Error('the saapsidi entry must stay, hidden, teaching nothing, asking only who plays: ' + JSON.stringify(reg));
  await mount(p, { who: 'g' }, { id: 'saapsidi', opts: { band: '4-7' } });
  const top = await p.evaluate(() => document.querySelector('.gx-mid').textContent + ' ' + document.querySelector('.lu-board').dataset.board);
  if (!/Saap-Sidi/.test(top) || !/Gyan Chaupar/.test(top) || !/saapsidi/.test(top)) throw new Error('the old link opened on ' + top);
  const pos = () => L(p, g => g.seats[0].pos), mine = async () => { for (let k = 0; k < 40; k++) { const s = await st(p); if (!s.bot && s.phase === 'roll') return; await p.clock.runFor(300); } throw new Error('my turn never came back'); };
  /* a 3 from square 1 lands on 4 — Daya's ladder */
  await load(p, [3]); await click(p, '.arc-die'); await p.clock.runFor(1200);
  let s = await st(p);
  if (s.phase !== 'count') throw new Error('the youngest band was not asked to count (' + s.phase + ')');
  const f = await p.evaluate(() => document.querySelector('.lu-words').textContent);
  if (/\b4\b/.test(f.replace(/Count \d|square 1\b/g, ''))) throw new Error('the count line gives the answer away: ' + f);
  const tapSq = async sq => { const a = await L(p, (g, sq) => g.at(0, 0, sq), sq); await p.mouse.click(a.x, a.y); };
  await tapSq(6); await p.clock.runFor(300);
  s = await st(p);
  if (s.phase !== 'count') throw new Error('a wrong square was taken as the landing');
  if (await p.evaluate(() => !document.querySelector('.lu-target').hidden)) throw new Error('one miss shows the answer');
  await tapSq(4); await p.clock.runFor(1700);
  const said = await p.evaluate(() => window.__said.slice()), f2 = await p.evaluate(() => document.querySelector('.lu-words').textContent + (document.querySelector('.lu-pop') || {}).textContent);
  if (!said.some(x => /Daya/.test(x) && /kindness/.test(x))) throw new Error('Daya was not said aloud with its meaning: ' + JSON.stringify(said));
  if (!/kindness/.test(f2)) throw new Error('the meaning is not on screen: ' + f2);
  await p.clock.runFor(3500);
  if ((await pos()) !== 25) throw new Error('the ladder did not lift to 25 (at ' + (await pos()) + ')');
  /* keyboard: arrows move a square cursor, Enter picks */
  await mine(); await load(p, [1]);
  await p.evaluate(() => document.activeElement && document.activeElement.blur());
  await p.keyboard.press('Space'); await p.clock.runFor(1200);
  s = await st(p);
  if (s.phase !== 'count') throw new Error('keyboard roll did not ask to count');
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); await p.clock.runFor(1500);
  if ((await pos()) !== 26) throw new Error('keyboard counting landed on ' + (await pos()) + ', not 26');
  /* every ladder and every snake, met by landing one short of it */
  const ALL = [['Daya', 4, 25], ['Seva', 13, 46], ['Satya', 33, 68], ['Himmat', 50, 91], ['Vidya', 62, 81], ['Krodh', 27, 9], ['Jhooth', 43, 18], ['Lalach', 56, 37], ['Aalas', 75, 32], ['Ghamand', 96, 65]];
  await mount(p, { who: '2', board: 'saapsidi' });
  for (const [name, a, b] of ALL) {
    await mine(); await p.evaluate(() => { window.__said.length = 0; }); const i = await L(p, g => g.cur);
    await L(p, (g, x) => { g.seats[x[0]].pos = x[1] - 1; g.redraw(); }, [i, a]); await load(p, [1]); await click(p, '.arc-die'); await p.clock.runFor(5200);
    const at = await L(p, (g, i) => g.seats[i].pos, i), v = await p.evaluate(() => window.__said.join(' '));
    if (at !== b) throw new Error(name + ' at ' + a + ' led to ' + at + ', not ' + b);
    if (v.indexOf(name) < 0 || v.length < name.length + 12) throw new Error(name + ' was met and not said: ' + v);
  }
  /* and touched, on the board, with nobody moving */
  await mine(); const p0 = await L(p, g => g.seats.map(s => s.pos).join());
  for (const [name, a, b] of ALL) { await p.evaluate(() => { window.__said.length = 0; }); await tapSq(a); const v = await p.evaluate(() => window.__said.join() + document.querySelector('.lu-words').textContent); if (v.indexOf(name) < 0) throw new Error('a touch on ' + name + ' said "' + v + '"'); }
  if ((await L(p, g => g.seats.map(s => s.pos).join())) !== p0 || (await st(p)).phase !== 'roll') throw new Error('touching a ladder moved somebody');
}, { seed: 1 });

/* PACHISI (games spec §4.6.5; CLAUDE.md coins rule): a second way to play this card, bought in the
   Shop and switched on the start page (check-standard `modes` holds the buying and the switch). Here:
   the rule is a data object with its sources, the throw is read off that table and nothing else, a
   grace — and only a grace — brings a token out and throws again, the "?" names where the game is
   from and who says so, keys and touch both throw, it pays nothing, and Ludo without it is untouched. */
check('pachisi', 'six cowries by a sourced table; a grace brings a token out and throws again; the "?" credits and cites; keys and touch; pays nothing; Ludo untouched', async ({ p }) => {
  const R = await p.evaluate(() => window.IND_GAMES_TEST.pachisi);
  const TABLE = { 0: 25, 1: 10, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6 };
  if (!R || R.shells !== 6 || JSON.stringify(R.throws) !== JSON.stringify(TABLE)) throw new Error('the throw table is not the sourced one: ' + JSON.stringify(R && R.throws));
  if ((R.grace || []).slice().sort((a, b) => a - b).join() !== '6,10,25') throw new Error('the graces are not 6, 10 and 25: ' + JSON.stringify(R.grace));
  if (!Array.isArray(R.sources) || R.sources.length < 2 || R.sources.some(s => !s.ref || !s.short || !/^https:\/\/[^ ]+\.[a-z]+\//.test(s.url || '')))
    throw new Error('the rule does not carry its sources: ' + JSON.stringify(R.sources));
  if (!/India/.test(R.where || '') || !R.badge || !/^\d{4}-\d\d-\d\d$/.test(R.checked || '') || !R.varies) throw new Error('the rule does not say where it is from, that it varies, or when it was checked');
  /* Ludo, not bought: no cowries anywhere */
  await mount(p, { who: 'g' });
  const free = await p.evaluate(() => ({ name: document.querySelector('.gx-mid').textContent, die: !!document.querySelector('.lu-cube'), cow: !!document.querySelector('.lu-cowtab, .lu-cow, .lu-cowline, .lu-src'), pc: document.getElementById('gamehost').__ludo.pachisi, ask: IND_GAMES.find(g => g.id === 'ludo').setup()[0].options[0].label }));
  if (free.cow || free.pc || !free.die || !/^Ludo/.test(free.name) || free.ask !== 'Ludo') throw new Error('Ludo without the mode shows cowries: ' + JSON.stringify(free));
  /* the bought way: named, its table under the shells, and the whole of it behind the "?" */
  const PC = { opts: { skin: 'mode-ludo-pachisi' } };
  await mount(p, { who: 'g', len: 'jaldi' }, PC); await p.clock.runFor(300);
  const how = await p.evaluate(() => { const h = document.getElementById('gamehost'), row = [...h.querySelectorAll('.lu-cowline li')].map(li => li.querySelector('b').textContent); window.BI.S.skin = { ludo: 'mode-ludo-pachisi' }; const ask = IND_GAMES.find(g => g.id === 'ludo').setup()[0].options[0].label; h.querySelector('.lu-about').click(); const c = document.querySelector('.lu-about-card'); return {
    name: document.querySelector('.gx-mid').textContent, ask, row,
    rows: [...c.querySelectorAll('.lu-cowtab tr')].map(tr => [...tr.querySelectorAll('td')].map(td => td.textContent)),
    graces: [...c.querySelectorAll('.lu-cowtab td.g')].map(td => td.textContent),
    src: (c.querySelector('.lu-src') || {}).textContent || '', text: c.textContent }; });
  if (!/^Pachisi/.test(how.name) || how.ask !== 'Pachisi') throw new Error('the bought way does not say Pachisi: ' + how.name + ' / ' + how.ask);
  const moves = [0, 1, 2, 3, 4, 5, 6].map(n => R.throws[n]).join();
  if (how.rows.length !== 2 || how.rows[0].join() !== 'none,1,2,3,4,5,6' || how.rows[1].join() !== moves || how.row.join() !== moves)
    throw new Error('the table on screen is not the rule: ' + JSON.stringify([how.rows, how.row]));
  if (how.graces.sort().join() !== '10,25,6') throw new Error('the graces marked on screen: ' + how.graces.join());
  const unnamed = R.sources.filter(s => how.src.indexOf(s.short) < 0);
  if (unnamed.length) throw new Error('the how-to does not name its source: ' + unnamed[0].short);
  if (!/across India/.test(how.text) || !/In many families/.test(how.text) || !/nothing here pays coins/.test(how.text) || !/board is Ludo/.test(how.text))
    throw new Error('the how-to does not credit the place, say it varies, say it pays nothing, or say whose board it is');
  /* a whole Jaldi game against Gattu: Space and a tap take turns throwing */
  await mount(p, { who: 'g', len: 'jaldi' }, PC);
  let n = 0, keys = 0, taps = 0; const drawn = [];
  await playOut(p, async s => {
    if (s.phase === 'roll') {
      if (n++ % 2) { await click(p, '.lu-cow'); taps++; }
      else { await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.keyboard.press('Space'); keys++; }
    } else if (s.phase === 'choose') {
      /* the shells on screen are the throw that was counted */
      drawn.push(await p.evaluate(() => ({ up: document.querySelectorAll('.lu-cow ellipse[fill="#F6ECD4"]').length, shells: document.querySelectorAll('.lu-cow svg').length, on: (document.querySelector('.lu-cowline li.on b') || {}).textContent, th: document.getElementById('gamehost').__ludo.thrown })));
      await p.keyboard.press('1');
    }
  }, null, 30 * 60 * 1000);
  const G = await L(p, g => ({ view: g.view, log: g.log.slice() }));
  if (G.view !== 'over') throw new Error('a Pachisi game did not finish in 30 game minutes');
  if (!keys || !taps) throw new Error(`throws by key ${keys}, by tap ${taps} — both must work`);
  const throws = G.log.filter(x => !x.out), outs = G.log.filter(x => x.out);
  if (throws.length < 10) throw new Error('only ' + throws.length + ' throws in a whole game');
  for (const x of throws) {
    if (x.faces.length !== 6 || x.up !== x.faces.filter(Boolean).length) throw new Error('a throw\'s count is not its shells: ' + JSON.stringify(x));
    if (x.value !== TABLE[x.up]) throw new Error(`${x.up} mouths up moved ${x.value}, the table says ${TABLE[x.up]}`);
  }
  if (new Set(throws.map(x => x.value)).size < 4) throw new Error('a whole game threw only ' + [...new Set(throws.map(x => x.value))].join(','));
  if (!outs.length || outs.some(o => R.grace.indexOf(o.value) < 0)) throw new Error('a token left the yard on a throw that is not a grace: ' + JSON.stringify(outs));
  /* a grace throws again; anything else passes the turn (Jaldi has no other bonus) */
  for (let i = 0; i < throws.length - 1; i++) {
    const g = R.grace.indexOf(throws[i].value) >= 0, same = throws[i + 1].seat === throws[i].seat;
    if (g !== same) throw new Error(`throw ${i}: ${throws[i].value} by seat ${throws[i].seat}, and the next was by seat ${throws[i + 1].seat}`);
  }
  const off = drawn.find(d => d.shells !== 6 || d.up !== d.th.up || d.on !== String(d.th.value));
  if (!drawn.length || off) throw new Error('the shells drawn are not the throw: ' + JSON.stringify(off));
  /* it pays nothing and reports nothing */
  await p.clock.runFor(4000);
  const r = await p.evaluate(() => ({ a: window.__answers.length, d: window.__done }));
  if (r.a || !r.d || r.d.asked || r.d.firstTryRight || r.d.coins) throw new Error('a Pachisi game reported or paid: ' + JSON.stringify(r));
  /* the yard line with cowries: a grace, not a six */
  await mount(p, { who: 'g', len: 'classic' }, PC);
  let yard = '';
  for (let k = 0; k < 80 && !yard; k++) {
    const s = await st(p);
    if (!s.bot && s.phase === 'roll') {
      await click(p, '.lu-cow'); await p.clock.runFor(1100);
      const allIn = await L(p, g => g.seats[0].T.every(x => x === -1)), f = await feed(p);
      if (allIn && /need/.test(f)) yard = f;
    } else await p.clock.runFor(300);
  }
  if (!/^You threw \d+ \((none|\d) mouths? up\)\. You need a grace — 6, 10 or 25 — to bring a token out\.$/.test(yard)) throw new Error('the yard line with cowries was: "' + yard + '"');
}, { seed: 29 });

check('shots', 'phones, a tablet and a desk, day and night: the board takes the room, the block holds its words (written to /tmp/ludo-shots)', async ({ browser }) => {
  const out = '/tmp/ludo-shots'; fs.mkdirSync(out, { recursive: true });
  for (const [vp, tag, min] of [[DESK, 'desk', 640], [PHONE, 'phone', 360], [{ width: 360, height: 640 }, 'small', 320], [{ width: 820, height: 1180 }, 'tablet', 740], [{ width: 844, height: 390 }, 'side', 290]]) {
    for (const night of tag === 'desk' || tag === 'phone' ? [false, true] : [false]) {
      const ctx = await browser.newContext({ viewport: vp, reducedMotion: 'reduce' });
      const p = await ctx.newPage();
      await p.addInitScript(seeded(21));
      await p.goto(BASE + '__stage.html');
      if (night) await p.evaluate(() => document.documentElement.setAttribute('data-mode', 'night'));
      const n = tag + (night ? '-night' : '');
      const fits = async what => {
        const m = await p.evaluate(() => { const r = e => e.getBoundingClientRect(), b = r(document.querySelector('.lu-board')), t = r(document.querySelector('.lu-turn')), out = [];
          document.querySelectorAll('.lu-turn .lu-feed, .lu-turn .lu-sub, .lu-turn .lu-choice, .lu-turn .lu-cowline, .lu-turn .lu-cow, .lu-turn .lu-face').forEach(e => { const q = r(e); if (q.width && (q.left < t.left - 1 || q.right > t.right + 1 || q.top < t.top - 1 || q.bottom > t.bottom + 1)) out.push(e.className); });
          return { b: b.width, on: b.left >= -1 && b.right <= innerWidth + 1 && b.top >= 50 && b.bottom <= innerHeight + 1 && t.bottom <= innerHeight + 1 && t.right <= innerWidth + 1, clash: !(t.left >= b.right || t.top >= b.bottom), out, over: Math.max(document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight) }; });
        if (m.b < min || !m.on || m.clash || m.out.length || m.over > 1) throw new Error(n + ' ' + what + ': ' + JSON.stringify(m));
        await p.screenshot({ path: `${out}/${n}-${what}.png` });
      };
      for (const [what, set, skin] of [['ludo', { who: '3', len: 'classic' }, null], ['pachisi', { who: 'g', len: 'jaldi' }, 'mode-ludo-pachisi'], ['saapsidi', { who: '4', board: 'saapsidi' }, null]]) {
        await mount(p, set, { opts: { skin, reduced: true } }); await p.waitForTimeout(250); await fits(what);
        if (what === 'saapsidi') continue;
        /* the fullest block there is: four ways to go, each with its words (Ludo); a grace with two (Pachisi) */
        await L(p, (g, pc) => { g.seats[0].T = pc ? [3, -1] : [3, 10, 30, 51]; g.seats[1].T[0] = pc ? 20 : 41; g.redraw(); }, !!skin);
        await p.evaluate(pc => { const o = Math.random, q = pc ? [0.9, 0.9, 0.2, 0.9, 0.9, 0.9] : [0.7]; Math.random = () => q.length ? q.shift() : o(); }, !!skin);
        await click(p, '.arc-die'); await p.waitForTimeout(900);
        if ((await st(p)).phase !== 'choose') throw new Error(n + ' ' + what + ': the set position offered no choice');
        await fits(what + '-choose');
      }
      await ctx.close();
    }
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
    if (only && only.split(',').indexOf(c.id) < 0) continue;
    const errs = [];
    try {
      if (c.own) await c.fn({ browser });
      else {
        const ctx = await browser.newContext({ viewport: c.vp || DESK, serviceWorkers: 'block' });
        const p = await ctx.newPage();
        p.on('pageerror', e => errs.push(e.message));
        if (c.seed != null) await p.addInitScript(seeded(c.seed));
        await p.addInitScript(VIRTUAL);
        Object.defineProperty(p, 'clock', { value: { runFor: ms => p.evaluate(ms => window.__tick(ms), ms) } });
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
