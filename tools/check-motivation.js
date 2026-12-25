#!/usr/bin/env node
/* Bizzing India — what a child feels: sound, games, medals, celebrations, the five-minute
   session and the locks (FIX-INDIA F3, I4, J1, E1, C4; family standard §8, §9, §10).
   docs/26-motivation.md says why each one exists.

     sfx       a right answer sounds right and a wrong one sounds wrong; the one mute silences both
     games     every game has a title card with a how-to that folds after three seconds and says
               the keyboard works, and a "what you practised" line; a game played to the end
               through the contract (docs/32) sounds every reported answer once, moves on every
               one, counts only first-try rights, and ends on the host's finish card
     currency  no game's own end card names a coin it did not pay
     medals    finishing a story earns a medal and it is celebrated ONCE, with motion and a sound;
               self-reported deeds earn none; the shelf says how to earn the rest
     aaj       Aaj ka runs story → lesson → look back and ENDS on a card that names what was done
     locks     every locked thing on the child's page, the language path and a course says how
               to open it

   Each was watched to fail by breaking the thing it holds (docs/26-motivation.md).
   Run:  node tools/check-motivation.js            # all of them
         node tools/check-motivation.js --only medals
*/
const fs = require('fs');
const path = require('path');
const http = require('http');
const { skipOnboarding } = require('./lib/onboard');
const { driveLesson } = require('./lib/drive-bhasha');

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

const CHECKS = [];
const check = (id, what, fn, o) => CHECKS.push(Object.assign({ id, what, fn }, o || {}));
const tap = async (p, sel) => { await p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('no ' + s); e.click(); }, sel); await p.waitForTimeout(300); };
const played = p => p.evaluate(() => (window.IND_SFX ? window.IND_SFX.played.slice() : []));
const clearPlayed = p => p.evaluate(() => { if (window.IND_SFX) window.IND_SFX.played.length = 0; });
async function finishStory(p) {
  /* the stories load on demand (docs/27): wait for the reader rather than guessing a time */
  await p.waitForSelector('[data-act="next"], [data-act="answer"], [data-act="again"]', { timeout: 20000 }).catch(() => {});
  for (let i = 0; i < 40; i++) {
    if (await p.$('[data-act="again"]')) return;
    const ans = await p.$('[data-act="answer"]');
    if (ans && !(await p.$('[data-act="next"]'))) { await ans.click(); await p.waitForTimeout(120); continue; }
    await tap(p, '[data-act="next"]');
  }
  throw new Error('the story did not end');
}

check('sfx', 'right and wrong sound different, and the one mute silences both', async ({ p }) => {
  await p.mouse.click(5, 5);                    /* a real tap arms audio, as a child's would */
  await p.evaluate(() => { location.hash = '#/bhasha'; }); await p.waitForSelector('[data-act="pack"][data-id="hi"]', { timeout: 20000 }); await tap(p, '[data-act="pack"][data-id="hi"]'); await tap(p, '.bh-next');
  const ans = async right => {
    for (let k = 0; k < 8; k++) {
      const z = await p.evaluate(() => { const q = window.BI.quizState().q; return q ? { intro: q.type === 'introduce', i: q.answerIndex } : null; });
      if (z && z.intro) { await tap(p, '[data-act="gotit"]'); continue; }
      const n = await p.evaluate(() => document.querySelectorAll('[data-act="ans"]').length);
      if (z && typeof z.i === 'number' && n > 1) {
        await tap(p, `[data-act="ans"][data-i="${right ? z.i : (z.i + 1) % n}"]`); return;
      }
      await p.waitForTimeout(200);
    }
    throw new Error('no option question came up');
  };
  await clearPlayed(p); await ans(false);
  const w = await played(p);
  if (w.indexOf('wrong') < 0) throw new Error('a wrong answer made no sound: ' + JSON.stringify(w));
  await tap(p, '[data-act="qnext"]'); await clearPlayed(p); await ans(true);
  const r = await played(p);
  if (r.indexOf('right') < 0) throw new Error('a right answer made no sound: ' + JSON.stringify(r));
  /* the one mute is on Me (docs/33): switch it there, come back to the same question */
  await p.evaluate(() => window.BI.go('me')); await p.waitForTimeout(200); await tap(p, '#main [data-bz-act=sound]');
  await p.goBack(); await p.waitForTimeout(1000);
  await p.evaluate(() => { const b = document.querySelector('#main .bh-next'); if (b) b.click(); }); await p.waitForTimeout(400); await clearPlayed(p);
  await ans(false);
  const m = await played(p);
  if (m.length) throw new Error('the mute is on and these still played: ' + JSON.stringify(m));
});

check('games', 'every game: a start page with its how-to, its character and Play by Enter; the host sounds and moves on every reported answer', async ({ p }) => {
  /* the games load with their screen (docs/27): load them first, or there is nothing to walk */
  await p.evaluate(() => window.IND_LOAD(['games']));
  const ids = await p.evaluate(() => (window.IND_GAMES || []).map(g => g.id));
  if (ids.length < 10) throw new Error('only ' + ids.length + ' games registered');
  const frame = await p.evaluate(() => window.BI.gameFrame);
  /* a registration may carry its own `how` and `practised` (docs/32) */
  const own = await p.evaluate(() => Object.fromEntries((window.IND_GAMES || []).map(g => [g.id, [g.how || '', g.practised || '']])));
  const missing = ids.filter(id => !((frame[id] && frame[id][0]) || own[id][0]) || !((frame[id] && frame[id][1]) || own[id][1]));
  if (missing.length) throw new Error('games with no how-to or no "what you practised": ' + missing.join(', '));
  /* an engine still in review opens only in tester mode (docs/32): walk them all there */
  await p.evaluate(() => window.BI.Store.saveDevice('tester', true));
  for (const id of ids) {
    if (/^sabhyata/.test(id)) continue;          /* a full-screen game window with its own coach */
    await p.evaluate(i => window.BI.go('game', i), id); await p.waitForTimeout(400);
    const t = await p.evaluate(() => { const s = document.querySelector('.gm-start'); return s ? { how: (s.querySelector('.gf-how') || {}).textContent || '', name: (s.querySelector('h1') || {}).textContent || '',
      keys: (s.querySelector('.gm-keys') || {}).textContent || '', go: !!s.querySelector('[data-gmh="start"]'), face: !!s.querySelector('.gx-pal img') } : null; });
    if (!t || t.how.length < 12 || !t.name || !/Enter/.test(t.keys) || !t.go || !t.face) throw new Error(id + ': no start page with its name, its character, a how-to, the keys and Play — ' + JSON.stringify(t));
    /* Enter plays: the engine draws, and the page's words are gone from the board */
    await p.keyboard.press('Enter'); await p.waitForTimeout(350);
    const f = await p.evaluate(() => ({ start: !!document.querySelector('.gm-start'), kids: document.getElementById('gamehost').children.length }));
    if (f.start || !f.kids) throw new Error(id + ': Enter did not open the board');
  }
  await p.evaluate(() => window.BI.Store.saveDevice('tester', false));
  /* A GAME TO THE END, THROUGH THE CONTRACT (games spec §1.1, docs/32). The host used to count
     answers by watching the page's classes, which gave "27 right" in a ten-question game and both
     sounds on one miss (fix brief v4); it now reads only what an engine reports. So this is held
     with an engine that reports — registered as Gyanpati, so its stall is on Play — and every
     real engine's own reports are held by tools/check-games.js. A miss first, then six rights. */
  await p.evaluate(() => {
    window.IND_GAMES = window.IND_GAMES.filter(g => g.id !== 'gyanpati');
    window.IND_GAMES.push({ id: 'gyanpati', name: 'Kaun Banega Gyanpati?', teaches: true, blurb: 'A test ladder.',
      engine(host, opts, done) { window.__g = { opts, done }; host.innerHTML = '<p>ladder</p>'; } });
  });
  await p.evaluate(() => window.BI.go('game', 'gyanpati')); await p.waitForTimeout(600);
  await p.click('[data-gmh="start"]'); await p.waitForTimeout(200);
  await clearPlayed(p);
  let motions = 0;
  await p.exposeFunction('__gfMotion', () => { motions++; });
  await p.evaluate(() => { const f = document.getElementById('gframe');
    new MutationObserver(() => { if (/gf-(yes|no)/.test(f.className)) window.__gfMotion(); }).observe(f, { attributes: true, attributeFilter: ['class'] }); });
  const answers = 7;
  for (let k = 0; k < answers; k++) {
    await p.evaluate(k => window.__g.opts.answer({ id: 'g' + k, right: k > 0, firstTry: true }), k);
    await p.waitForTimeout(250);
  }
  const counter = await p.evaluate(() => (document.querySelector('#gframe .gf-rights') || {}).textContent || '');
  const pl = await played(p);
  const rights = pl.filter(x => x === 'right').length, wrongs = pl.filter(x => x === 'wrong').length;
  if (rights !== answers - 1) throw new Error(`${answers - 1} right answers, ${rights} right sounds`);
  if (wrongs !== 1) throw new Error(`one miss, ${wrongs} wrong sounds`);
  if (!new RegExp('^' + (answers - 1) + ' right this game$').test(counter.trim())) throw new Error(`${answers - 1} right, and the counter says "${counter}"`);
  if (motions < answers) throw new Error(`${answers} answers, ${motions} motions`);
  /* THE FINISH STAYS (audit F4/G9): the engine's done() lands on the host's finish — score, best,
     what was practised, Play again / Back to Play — and it is still there two seconds later */
  await clearPlayed(p);
  await p.evaluate(n => window.__g.done({ win: true, score: n, asked: n + 1, firstTryRight: n }), answers - 1);
  await p.waitForTimeout(2200);
  const fin = await p.evaluate(() => { const f = document.querySelector('#gamehost .gf-finish');
    return { hash: location.hash, f: !!f, text: f ? f.innerText.replace(/\s+/g, ' ') : '', again: !!(f && f.querySelector('#gfagain')),
             back: f ? (f.querySelector('[data-act="go"]') || {}).getAttribute && f.querySelector('[data-act="go"]').getAttribute('data-v') : null }; });
  if (!/^#\/game/.test(fin.hash) || !fin.f) throw new Error(`the finish did not stay: ${fin.hash}, finish card ${fin.f}`);
  if (!/What you practised/.test(fin.text)) throw new Error('the end page does not say what was practised: ' + fin.text.slice(0, 120));
  if (!new RegExp((answers - 1) + ' of ' + answers + ' right first time').test(fin.text)) throw new Error('the finish card does not say how many were right first time: ' + fin.text.slice(0, 160));
  if ((await played(p)).indexOf('finish') < 0) throw new Error('six of seven right first time, and the finish made no sound');
  if (!fin.again || fin.back !== 'play') throw new Error('the finish card needs Play again and Back to Play');
  await p.evaluate(() => document.querySelector('#gamehost .gf-finish [data-v="play"]').click()); await p.waitForTimeout(500);
  const hub = await p.evaluate(() => ({ hash: location.hash, best: [...document.querySelectorAll('.gcover[data-id="gyanpati"] .gmin')].map(e => e.textContent).join('') }));
  if (hub.hash !== '#/play') throw new Error('Back to Play landed on ' + hub.hash);
  if (!new RegExp('best ' + (answers - 1) + '$').test(hub.best)) throw new Error('the tile does not show the best just made');
}, { reduced: true });

/* ONE HUB (audit C5/H5/N3): the Play tab was a flat list at uneven heights and the painted Mela
   another page a game's back pill went to. Play is the painted hub; #/mela and #/khel are old
   names for it; a game's way back is Play; a row of stalls is one height. */
check('hub', 'Play is the one painted hub: #/mela and #/khel are it, a game goes back to it, its rows are even', async ({ p }) => {
  const look = async h => p.evaluate(async h => { location.hash = h; await new Promise(r => setTimeout(r, 60)); if (window.BI.ready) await window.BI.ready();
    const m = document.getElementById('main');
    /* a row's boxes always stretch to one height; what the eye sees is the hole under a short
       blurb beside a long one — so measure the words, row by row */
    const rows = [...m.querySelectorAll('.gshelf')].map(g => { const hs = {}; [...g.children].forEach(c => { const r = c.getBoundingClientRect(), t = c.querySelector('.gbody .gsub');
      (hs[Math.round(r.top)] = hs[Math.round(r.top)] || []).push(t ? t.getBoundingClientRect().height : 0); }); return Object.values(hs); }).flat();
    return { hero: !!m.querySelector('.ghero'), stalls: m.querySelectorAll('.gcover[data-act="game"]').length,
             corners: ['gully', 'geet'].filter(v => m.querySelector('.gcover[data-v="' + v + '"]')).length,
             uneven: rows.filter(r => r.length > 1 && Math.max(...r) - Math.min(...r) > 60).length,
             tab: (document.querySelector('[data-bz=tab][aria-current]') || {}).getAttribute ? document.querySelector('[data-bz=tab][aria-current]').getAttribute('data-v') : null }; }, h);
  await p.evaluate(() => window.IND_LOAD(['games'])); 
  const a = await look('#/play'), b = await look('#/mela'), c = await look('#/khel');
  /* ONE IN, ONE OUT (games spec §3.1, T16): thirteen cards at most — the hero and the stalls —
     and the Rishtey quiz left the corners for Shabd's Parivaar pack; Gully and Geet stay */
  if (!a.hero || a.stalls + 1 > 13 || a.stalls + 1 < 10) throw new Error(`#/play is not the painted hub of 10–13 cards (hero ${a.hero}, ${a.stalls} stalls)`);
  if (a.corners !== 2) throw new Error(`#/play is missing the family corners (${a.corners} of Gully, Geet)`);
  if (a.uneven) throw new Error(`${a.uneven} rows of stalls have one blurb more than three lines taller than its neighbour — a hole under the short ones`);
  for (const [h, r] of [['#/mela', b], ['#/khel', c]]) if (r.stalls !== a.stalls || r.hero !== a.hero) throw new Error(h + ' is a different hub from #/play');
  await p.evaluate(() => window.BI.go('game', 'gyanpati')); await p.waitForTimeout(400);
  const back = await p.evaluate(() => (document.querySelector('#main .backlink') || {}).getAttribute && document.querySelector('#main .backlink').getAttribute('data-v'));
  if (back !== 'play') throw new Error('a game\'s back pill goes to ' + back + ', not Play');
});

/* "On Sabhyata every action or click refreshes the game to home and then back" (owner, 3 Oct).
   The frame's wrong-answer shake was a transform on #gframe, the ancestor of every game, and a
   transform on an ancestor becomes the box position:fixed is measured from — so Sabhyata's
   full-window game fell into a 100px strip on the page for 0.4s on every action, because its
   GOOD news is classed `warm`, which the frame read as a wrong answer (and sounded as one).
   Measured the way a player sees it: the game's box, every frame, through real actions. */
check('still', 'the frame never moves a game: Sabhyata stays the whole window through its actions, with no wrong-answer sound', async ({ p }) => {
  await p.evaluate(() => window.BI.go('game', 'sabhyatalong'));
  await p.waitForFunction(() => window.__SABDO && document.getElementById('sabwrap'), null, { timeout: 20000 });
  await p.waitForTimeout(700);
  await p.evaluate(() => { const b = document.querySelector('#sab-ovhost .sab-btn'); if (b) b.click(); });
  await p.waitForTimeout(300);
  const r = await p.evaluate(() => new Promise(res => {
    const w = document.getElementById('sabwrap'), host = document.getElementById('gamehost'), seen = new Set(), sounds = [];
    const play = window.IND_SFX.play; window.IND_SFX.play = function (n) { sounds.push(n); return play.apply(this, arguments); };
    const G = window.__SABG(); G.res.anna = G.res.kala = G.res.katha = 500;
    const acts = [['dholavira', 'utsav'], ['dholavira', 'explore'], ['dholavira', 'grow']];
    let i = 0, t0 = performance.now();
    const ancestorsMoved = () => { const bad = []; for (let e = host; e && e !== document.body; e = e.parentElement) {
      const cs = getComputedStyle(e); if (cs.transform !== 'none' || cs.filter !== 'none') bad.push((e.id || e.className) + ' ' + cs.transform + ' ' + cs.filter); } return bad; };
    const moved = [];
    const tick = () => {
      const q = w.getBoundingClientRect(); seen.add([q.left, q.top, q.width, q.height].map(Math.round).join(','));
      moved.push(...ancestorsMoved());
      const t = performance.now() - t0;
      if (i < acts.length && t > i * 450) { window.__SABDO.act(acts[i][0], acts[i][1]); i++; }
      if (t < acts.length * 450 + 700) requestAnimationFrame(tick);
      else { window.IND_SFX.play = play; res({ boxes: [...seen], sounds, moved: [...new Set(moved)].slice(0, 3), full: [0, 0, innerWidth, innerHeight].join(',') }); }
    };
    requestAnimationFrame(tick);
  }));
  if (r.boxes.length !== 1 || r.boxes[0] !== r.full) throw new Error('the game left the window during its own actions — it was at ' + r.boxes.join(' / ') + ', the window is ' + r.full);
  if (r.moved.length) throw new Error('an ancestor of the game was transformed: ' + r.moved.join('; '));
  if (r.sounds.indexOf('wrong') >= 0) throw new Error('Sabhyata\'s good news played the wrong-answer sound: ' + r.sounds.join(','));
  /* and the shake a quiz still gets never lands on the frame itself */
  const f = await p.evaluate(() => new Promise(res => {
    const fr = document.getElementById('gframe'); fr.classList.add('gf-no');
    setTimeout(() => { const t = getComputedStyle(fr).transform; fr.classList.remove('gf-no'); res(t); }, 120);
  }));
  if (f !== 'none') throw new Error('the wrong-answer shake transforms the frame itself (' + f + ') — every fixed game inside it would jump');
});

check('currency', 'no game\'s end card names a coin it did not pay', async () => {
  const bad = [];
  fs.readdirSync(APP).filter(f => /^games.*\.js$|^sabhyata\.js$/.test(f)).forEach(f => {
    fs.readFileSync(path.join(APP, f), 'utf8').split('\n').forEach((ln, i) => {
      if (/^\s*(\/\*|\*|\/\/)/.test(ln)) return;
      if (/(<\/b>\s*(kauris|sikke|shells|coins)<|'(kauris|sikke)'\s*\])/i.test(ln)) bad.push(f + ':' + (i + 1));
    });
  });
  if (bad.length) throw new Error('an end card still promises coins: ' + bad.join(', '));
});

check('medals', 'a story earns a medal, celebrated once; self-report earns none; the shelf says how', async ({ p, base }) => {
  /* "I did it", ten times over: the child's own word, never a medal */
  for (let i = 0; i < 3; i++) await p.evaluate(() => { const b = document.querySelector('[data-act="deed"]'); if (b) b.click(); });
  await p.waitForTimeout(300);
  if (await p.$('#celebrate')) throw new Error('a self-reported deed set off a medal');
  await p.mouse.click(5, 5);
  await clearPlayed(p);
  await tap(p, '#main [data-act="cont"]'); await finishStory(p);
  await p.waitForTimeout(1300);
  const c = await p.evaluate(() => { const d = document.getElementById('celebrate');
    return d ? { txt: d.textContent, medal: !!d.querySelector('.medal.bronze, .medal.silver, .medal.gold'),
      anim: getComputedStyle(d.querySelector('.medal')).animationName } : null; });
  if (!c) throw new Error('finishing the first story set off no celebration');
  if (!/First story/.test(c.txt) || !c.medal) throw new Error('the celebration does not name the medal: ' + c.txt);
  if (!c.anim || c.anim === 'none') throw new Error('the medal does not move');
  if ((await played(p)).indexOf('medal') < 0) throw new Error('the medal made no sound');
  if (/other|than .* (friend|child)|leaderboard|rank(ed)? #/i.test(c.txt)) throw new Error('the celebration compares children');
  /* A CHILD'S MOMENT WAITS FOR THE CHILD (fix brief v4): a grown-up who opens the PIN while it is
     up, or waiting, gets the report — and the medal is still there when the child is back */
  await p.evaluate(() => window.BI.go('grown')); await p.waitForTimeout(300);
  for (let k = 0; k < 2; k++) for (const d of '2468') { await p.evaluate(d => document.querySelector(`.pinkey[data-d="${d}"]`).click(), d); await p.waitForTimeout(40); }
  await p.waitForTimeout(900);
  const behind = await p.evaluate(() => ({ cel: !!document.getElementById('celebrate'), pad: document.querySelectorAll('.pinkey').length }));
  if (behind.pad) throw new Error('the PIN did not open the grown-ups\' page');
  if (behind.cel) throw new Error('a child\'s medal sits over the grown-ups\' page');
  await p.evaluate(() => window.BI.go('home')); await p.waitForTimeout(900);
  const back = await p.evaluate(() => (document.getElementById('celebrate') || {}).textContent || '');
  if (!/First story/.test(back)) throw new Error('the medal held behind the PIN never came back to the child');
  await tap(p, '[data-act="celok"]');
  /* once: a reload and another story bring no second "First story" */
  await p.goto(base, { waitUntil: 'networkidle' }); await p.waitForTimeout(500);
  await tap(p, '#main [data-act="cont"]'); await finishStory(p); await p.waitForTimeout(1300);
  const again = await p.evaluate(() => (document.getElementById('celebrate') || {}).textContent || '');
  if (/First story/.test(again)) throw new Error('"First story" was celebrated twice');
  /* the shelf */
  await p.evaluate(() => { const c = document.getElementById('celebrate'); if (c) c.remove(); window.BI.go('me'); });
  await p.waitForTimeout(400);
  const sh = await p.evaluate(() => [...document.querySelectorAll('.mdcell')].map(x => ({ locked: x.classList.contains('locked'), t: x.textContent })));
  if (!sh.length || !sh.some(x => !x.locked && /First story/.test(x.t))) throw new Error('the shelf does not hold the earned medal');
  const mute = sh.filter(x => x.locked && !/How to earn it/.test(x.t));
  if (mute.length) throw new Error('an unearned medal does not say how to earn it');
});

/* THE RANK IS SAID TO THE CHILD (audit L4/J3/K6, 3 Oct 2026). A new Gurukul rank used to tell
   the Hive and nobody else. Now: one ceremony per rank, naming it, what it means and what was
   mastered; the rank's sash, earned and never sold; Wear it dresses the companion; and it is not
   said twice. And the cosmetics are more than six things: outfits from the weaving traditions. */
check('rankup', 'a new rank is a ceremony, once, with its sash to wear; sashes are never sold; outfits are on the shelf', async ({ p }) => {
  await p.evaluate(() => window.IND_LOAD(['paath', 'bhasha']));
  await p.evaluate(() => window.BI.growth()); await p.waitForTimeout(200);   /* measured once: the baseline */
  const r0 = await p.evaluate(() => ({ ex: (window.BI.S.own || {}).extras || [], cel: !!document.getElementById('celebrate') }));
  if (r0.cel) throw new Error('a ceremony for a rank the child already had');
  if (r0.ex.indexOf('sash-0') < 0) throw new Error('the Shishya sash is not on the shelf from the start');
  await p.evaluate(() => {
    const S = window.BI.S, C = window.IND_PAATH.courses.find(c => !c.premium), m = C.modules[0];
    const lid = l => m.id + '.' + l.n.slice(0, 18), seen = {};
    m.lessons.forEach(l => { if (l.k !== 'c') seen[lid(l)] = 20261001; });
    S.paath = S.paath || { v: 1, c: {} };
    S.paath.c[C.id] = { at: 20261001, seen, made: {}, note: {}, m: { [m.id]: { on: 20261002, tries: 1 } } };
    window.BI.Store.saveProfile(S);
  });
  await p.evaluate(() => window.BI.growth()); await p.waitForTimeout(500);
  const r1 = await p.evaluate(() => { const c = document.getElementById('celebrate'); return { text: c ? c.innerText : '', ex: window.BI.S.own.extras }; });
  if (!/You are a Vidyarthi now/.test(r1.text) || !/1 thing mastered/.test(r1.text)) throw new Error('no ceremony for Vidyarthi: ' + r1.text.slice(0, 80));
  if (r1.ex.indexOf('sash-1') < 0) throw new Error('the Vidyarthi sash was not given');
  await p.click('#celebrate [data-act="celwear"]'); await p.waitForTimeout(300);
  const r2 = await p.evaluate(() => ({ outfit: window.BI.S.outfit, again: /Vidyarthi now/.test((document.getElementById('celebrate') || {}).innerText || '') }));
  if (r2.outfit !== 'sash-1' || r2.again) throw new Error('Wear it did not dress the companion: ' + JSON.stringify(r2));
  /* the medals the same evidence earned come after, one at a time */
  for (let i = 0; i < 6 && (await p.$('#celebrate [data-act="celok"]')); i++) { await p.click('#celebrate [data-act="celok"]'); await p.waitForTimeout(350); }
  await p.evaluate(() => window.BI.go('me')); await p.waitForTimeout(300);
  if (!(await p.$('#main .wear .outfit'))) throw new Error('the companion on Me is not wearing the sash');
  await p.evaluate(() => window.BI.growth()); await p.waitForTimeout(400);
  if (await p.$('#celebrate')) throw new Error('the same rank was celebrated twice');
  const sold = await p.evaluate(() => { const E = window.IND_ECONOMY; return E.buyExtra(window.BI.S, 'sash-3'); });
  if (sold) throw new Error('a sash was sold');
  const outfits = await p.evaluate(() => window.IND_ECONOMY.EXTRAS.filter(x => x.kind === 'outfit' && x.price > 0).length);
  if (outfits < 5) throw new Error('only ' + outfits + ' outfits to choose');
});

check('aaj', 'Aaj ka: a story, a lesson, a look back, and a card that names what was done', async ({ p }) => {
  await tap(p, '[data-bz=tip]');
  if (!(await p.$('.aajsteps'))) throw new Error('the Aaj ka tile does not open the session');
  await tap(p, '[data-act="aajstep"][data-s="0"]');
  const title = await p.evaluate(() => window.BI.S.aaj.story);
  await finishStory(p);
  await p.evaluate(() => { const c = document.getElementById('celebrate'); if (c) c.remove(); });
  if (!(await p.$('.aajbar'))) throw new Error('the story does not show where the session is');
  await tap(p, '.aajbar [data-act="go"]');
  await tap(p, '[data-act="aajstep"][data-s="1"]');
  await driveLesson(p);
  await p.evaluate(() => { const c = document.getElementById('celebrate'); if (c) c.remove(); });
  await tap(p, '.aajbar [data-act="go"]');
  for (let i = 0; i < 4 && (await p.$('[data-act="aajpick"]')); i++) {
    await tap(p, '[data-act="aajpick"][data-o="0"]');
    const held = await p.$('[data-act="aajnext"]');
    if (!held) throw new Error('a look-back answer did not wait for Continue');
    await tap(p, '[data-act="aajnext"]');
  }
  const d = await p.evaluate(() => ({ done: !!document.querySelector('.aajdone'), txt: (document.querySelector('.aajdone') || {}).textContent || '',
    met: window.BI.S.aaj.met, end: window.BI.S.aaj.end }));
  if (!d.done || !d.end) throw new Error('the session did not end on a finish card');
  const st = await p.evaluate(id => { const all = window.BI.allStories(); return (all.find(x => x.id === id) || {}).title; }, title);
  if (d.txt.indexOf(st) < 0) throw new Error('the finish card does not name the story');
  if (!d.met.length || !d.met.every(m => d.txt.indexOf(m) >= 0)) throw new Error('the finish card does not name what was met');
  await tap(p, '.aajdone [data-act="go"]');
  const tile = await p.evaluate(() => (document.querySelector('[data-bz=tip]') || {}).textContent || '');
  if (!/Done for today/.test(tile)) throw new Error('Home does not say today\'s five minutes are done');
});

check('locks', 'every locked thing says how to open it', async ({ p }) => {
  const HOW = /open|unlock|coins|🪙|test out|pass|after|how to earn|grown-up|master|choose|meet/i;
  const scan = async where => p.evaluate(([w, how]) => {
    const re = new RegExp(how, 'i');
    return [...document.querySelectorAll('#main .locked, #main .shut, #main .pa-lock, #main .avlocked')]
      .filter(e => e.offsetParent !== null)
      /* the outermost lock only: a medallion inside a labelled locked stop is decoration */
      .filter(e => !(e.parentElement && e.parentElement.closest('.locked, .shut, .pa-lock, .avlocked')))
      .filter(e => !re.test(e.textContent || ''))
      .map(e => w + ': ' + (e.textContent || '').trim().slice(0, 60));
  }, [where, HOW.source]);
  const bad = [];
  await p.evaluate(() => window.BI.go('me')); await p.waitForTimeout(400); bad.push(...await scan('me'));
  await p.evaluate(() => window.BI.go('worlds')); await p.waitForTimeout(400); bad.push(...await scan('worlds'));
  await p.evaluate(() => window.BI.go('pack', 'hi')); await p.waitForTimeout(400); bad.push(...await scan('bhasha'));
  await p.evaluate(() => window.BI.go('paath')); await p.waitForTimeout(400); bad.push(...await scan('paathshala'));
  await p.evaluate(() => window.BI.go('paath', 'neeti-course')); await p.waitForTimeout(400); bad.push(...await scan('course'));
  const seen = await p.evaluate(() => document.querySelectorAll('#main .locked, #main .shut').length);
  if (!seen) throw new Error('no locked thing was found to check — the scan is looking in the wrong place');
  if (bad.length) throw new Error(bad.length + ' locks that do not say how to open: ' + bad.slice(0, 3).join(' | '));
});

(async () => {
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
  const { chromium } = require('playwright');
  const server = await serve(), port = server.address().port, base = `http://127.0.0.1:${port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  let pass = 0, fail = 0;
  for (const c of CHECKS) {
    if (only && c.id !== only) continue;
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, serviceWorkers: 'block',
      reducedMotion: c.reduced ? 'reduce' : 'no-preference' });
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    try {
      await p.goto(base, { waitUntil: 'networkidle' });
      await skipOnboarding(p);
      await p.waitForTimeout(300);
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
