#!/usr/bin/env node
/* Bizzing India — the quiz engines report to the host (docs/32; games spec §1, §4.1, §4.2, §8).

   Every engine is mounted straight into the page with a stub opts that records each answer()
   and the done() result, so what is held is the ENGINE's side of the contract, whatever host
   is around it.

     report     Q2/T3  one answer() per item, at its first attempt — a second tap on the same item
                       reports nothing; ids are unique in a round; no engine plays right/wrong itself
     counter    Q3/T2  done.firstTryRight is the count of reported first-try rights, done.asked the
                       count of reports, and done.level the level it was given
     miss       T6     a wrong first answer holds on the miss sheet ("Not quite.", the right answer,
                       its teach, Aage): nothing new until Aage, by Enter or by touch; no elimination —
                       options are never greyed one guess at a time
     copy       T5     no "in a row", "streak" or × multiplier in games-quiz.js, games-shabd.js or the
                       State Hunt / Festival / Jataka engines, nor on screen through a played round
     bot        Q1     a random bot over 20 Gyanpati rounds never reaches rung 10 on first-try rights
                       without lifelines; a perfect bot does (so the rung is really measured), and
                       `rung` is exactly the climb of first-try rights from the bottom
     lifelines  §4.1.4 Two away and Mithu's hint are fixed per question (same question, same result,
                       twice); the hint never says the answer; Swap brings another of the same band;
                       each is used once, and a rung answered with one never counts for the contest
     ladder     §4.1   the topics and the way to play are the start page's; the levels; what was missed
                       comes back first; triviamaster hidden and opening Gyanpati; the registry's fields
     show       §4.1   the board: a painting whose own words or file would answer is never shown with its
                       question; the lion climbs one rung for a right answer and stays for a miss; every
                       right answer says a fact; a miss is asked once more at the end and not reported
     sprint     §4.1.3 9+ only and never in Calm; its clock does not move while the tab is hidden or
                       while a miss is being read
     rounds     §4.2   Shabd: in all nine languages, at all five levels, both kinds of word, for a young
                       child and an older one: ten or so words, one right answer to each, no two cards
                       alike in meaning or picture, nothing on the board that answers it, then one last
                       board with every word on it
     ways       §4.2   each little game plays by touch and by keys; the word to find is never said before
                       it is found; a pair gone wrong is still made; a letter can be taken back; the last
                       board is not reported and begins with what was missed; every word in its own script
     parivaar   W2     the family tree in all nine languages: whoever the word can name is right, no other
                       word offered could name the person who glows, "many families", names stay on the tree
     writeback  W1     a missed Shabd word is in Bhasha's slipped deck, ready, a day later; it comes
                       back in the next round as one of the review words; so does what the host kept
     pictures   §4.2.3 band 4-7: every word met has a picture, no English word on a card, each picture
                       named by its own meaning so no name leaks
     phone      §1.6   at 390×844 the start button of Shabd and Gyanpati is on the first screen

   Each was watched to fail by breaking the thing it holds.
   Run:  CHROME=/opt/pw-browsers/chromium node tools/check-quiz.js [--only <id>]
*/
const fs = require('fs');
const path = require('path');
const http = require('http');
const { skipOnboarding } = require('./lib/onboard');

const APP = process.env.QUIZ_APP || path.join(__dirname, '..', 'app');   /* QUIZ_APP: a copy with a fault in it, to watch a check fail */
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
const CHECKS = [];
const check = (id, what, fn, o) => CHECKS.push(Object.assign({ id, what, fn }, o || {}));
const QUIZ = ['gyanpati', 'statehunt', 'festival', 'jataka', 'shabd', 'parivaar'];
const STREAK = /in a row|streak|×\s*\d|\d(\.\d+)?\s*×|points ×/i;

/* ---------------------------------------------------------------- in-page helpers */
/* mount an engine on a fresh host, with a stub opts that records every report */
async function mount(p, id, opts) {
  await p.evaluate(async ({ id, opts }) => {
    if (window.IND_LOAD) await window.IND_LOAD(['content', 'voice', 'map', 'bhasha', 'games']);
    if (window.__qtd) { try { window.__qtd(); } catch (e) {} }
    const g = window.IND_GAMES.find(x => x.id === (id === 'parivaar' ? 'shabd' : id));
    let host = document.getElementById('qhost'); if (host) host.remove();
    host = document.createElement('div'); host.id = 'qhost'; host.style.cssText = 'max-width:900px;margin:0 auto';
    document.getElementById('main').prepend(host);
    window.__q = { answers: [], done: null, sounds: [], texts: [] };
    if (window.IND_SFX && !window.IND_SFX.__wrapped) {
      const play = window.IND_SFX.play; window.IND_SFX.__wrapped = true;
      window.IND_SFX.play = function (k) { if (window.__q) window.__q.sounds.push(k); return play.apply(this, arguments); };
    }
    const o = Object.assign({ reduced: true }, opts || {}, { answer: r => window.__q.answers.push(r) });
    if (id === 'shabd' || id === 'parivaar') o.setup = Object.assign({ lang: 'hi', kind: id === 'parivaar' ? 'parivaar' : 'words' }, o.setup || {});
    window.__qtd = g.engine(host, o, r => { window.__q.done = r; });
    /* what can be answered now, and which of them is right: one way in for every engine */
    window.__now = () => {
      const st = host.__qzState || host.__melaState, z = host.__shState;
      if (z) return { els: [...host.querySelectorAll('.sw-main ' + z.sel)], right: z.right, wrong: z.wrong, id: z.id };
      const els = [...host.querySelectorAll('.qz-opt,.mela-opt')], a = st.answerIndex != null ? st.answerIndex : st.answer;
      return { els, right: [a], wrong: [(a + 1) % els.length], id: st.key || st.id };
    };
  }, { id, opts });
  await p.waitForTimeout(120);
}

/* one move of a bot. how: 'right' | 'wrong' | 'random' | 'first-wrong' (the first item wrong, the rest random) */
async function step(p, how) {
  return p.evaluate(how => {
    const h = document.getElementById('qhost'), q = window.__q;
    const txt = () => { q.texts.push(h.innerText); };
    const click = sel => { const e = h.querySelector(sel); if (e && !e.disabled) { e.click(); return true; } return false; };
    if (q.done) return 'done';
    const pickIdx = (ans, n) => {
      const mode = how === 'first-wrong' ? (q.answers.length === 0 ? 'wrong' : 'random') : how;
      if (mode === 'right') return ans;
      if (mode === 'wrong') return (ans + 1) % n;
      return Math.floor(Math.random() * n);
    };
    /* gyanpati */
    const g = h.__qzState;
    if (h.querySelector('.qz-wrap') && g) {
      txt();
      if (click('[data-gm="aage"]') || click('.gx-sheet[data-kind="right"]')) return 'aage';
      if (g.phase === 'ask') { const os = h.querySelectorAll('.qz-opt'); os[pickIdx(g.answerIndex, os.length)].click(); return 'ans'; }
      return 'wait';
    }
    /* shabd: whichever little game is on. A pair is two taps, a word is as many as it has letters */
    const s = h.__shState;
    if (h.querySelector('.sw-wrap') && s) {
      txt();
      if (click('[data-gm="aage"]')) return 'aage';
      if (s.phase === 'told') { h.querySelector('.sw-wrap').click(); return 'wait'; }
      if (s.phase !== 'ask') return 'wait';
      const n = window.__now(), mode = how === 'first-wrong' ? (q.answers.length === 0 ? 'wrong' : 'random') : how;
      let go = mode === 'wrong' ? n.wrong : n.right;
      if (mode === 'random' && !s.final) go = s.way === 'banao' ? (Math.random() < 0.3 ? n.right : n.wrong) : s.way === 'jodi' ? [n.right[0], Math.random() < 0.3 ? n.right[1] : n.wrong[1]] : (a => [a[Math.floor(Math.random() * a.length)]])(n.els.map((e, i) => i).filter(i => !n.els[i].disabled));
      if (s.final) go = n.right;
      go.forEach(i => n.els[i].click());
      return 'ans';
    }
    /* the choice board (statehunt, festival, jataka) */
    const m = h.__melaState;
    if (h.querySelector('.mela-wrap') && m) {
      txt();
      if (click('[data-go="out"]')) return 'out';
      if (click('[data-gm="aage"]') || click('[data-go="next"]')) return 'aage';
      if (m.phase === 'ask') { const os = h.querySelectorAll('.mela-opt'); os[pickIdx(m.answer, os.length)].click(); return 'ans'; }
      return 'wait';
    }
    return 'wait';
  }, how);
}
async function play(p, how, max) {
  for (let k = 0; k < (max || 200); k++) {
    const r = await step(p, how);
    if (r === 'done') break;
    await p.waitForTimeout(r === 'wait' ? 60 : 15);
  }
  return p.evaluate(() => window.__q);
}
/* where the engine is: the current item's id and whether a miss card shows */
const where = p => p.evaluate(() => {
  const h = document.getElementById('qhost');
  const st = h.__qzState || h.__shState || h.__melaState || {};
  const all = [...h.querySelectorAll('.qz-opt,.sw-opt,.sw-per:not(.me),.mela-opt')], enabled = all.filter(b => !b.disabled).length, total = all.length;
  const miss = h.querySelector('.gm-miss');
  return { id: st.key || st.id || null, i: st.qIndex != null ? st.qIndex : h.__shState ? st.id : st.i != null ? st.i : st.idx, phase: st.phase,
           q: h.__shState ? st.id : (h.querySelector('.qz-q,.mela-q') || {}).textContent || '', enabled, total,
           miss: miss ? { text: miss.innerText, ans: (miss.querySelector('.gm-ans') || {}).textContent || '',
                          teach: (miss.querySelector('.gm-teach') || {}).textContent || '', aage: !!miss.querySelector('.gm-aage[data-gm="aage"]') } : null,
           answers: window.__q.answers.length };
});
/* get to the first question of a mounted engine */
async function toFirst(p) {
  for (let k = 0; k < 10; k++) {
    const w = await where(p);
    if (w.total && w.enabled) return w;
    await step(p, 'random'); await p.waitForTimeout(80);
  }
  return where(p);
}

/* ------------------------------------------------------------------ the checks */
check('report', 'one answer() per item, at its first attempt; no engine plays right or wrong itself', async ({ p }) => {
  for (const id of QUIZ) {
    await mount(p, id, { level: 3, band: '8-10' });
    await toFirst(p);
    /* a second tap on the same item reports nothing */
    const twice = await p.evaluate(() => {
      const n = window.__now(); n.els[n.wrong[0]].click();
      return new Promise(r => setTimeout(() => { n.els[n.right[0]].click(); n.els[(n.right[0] + 2) % n.els.length].click(); r(window.__q.answers.length); }, 120));
    });
    if (twice !== 1) throw new Error(`${id}: one item answered three times made ${twice} reports, not 1`);
    const q = await play(p, 'random');
    if (!q.done) throw new Error(`${id}: the round never called done()`);
    const ids = q.answers.map(a => a.id);
    if (new Set(ids).size !== ids.length) throw new Error(`${id}: an item was reported twice: ${ids.join(',')}`);
    const bad = q.answers.find(a => !a.id || typeof a.right !== 'boolean' || a.firstTry !== true || !/^[a-z]+\.[a-z]+$/.test(a.skill || ''));
    if (bad) throw new Error(`${id}: a report is not to the contract: ${JSON.stringify(bad)}`);
    if (q.done.asked !== q.answers.length) throw new Error(`${id}: ${q.answers.length} reports, done.asked ${q.done.asked}`);
    const own = q.sounds.filter(s => s === 'right' || s === 'wrong');
    if (own.length) throw new Error(`${id}: the engine played ${own.join(',')} itself — that is the host's`);
  }
});

check('counter', 'done.firstTryRight is the count of reported first-try rights; done carries the level', async ({ p }) => {
  for (const id of QUIZ) {
    for (const level of [1, 4]) {
      await mount(p, id, { level, band: '8-10' });
      const q = await play(p, 'random');
      const rights = q.answers.filter(a => a.right && a.firstTry).length;
      const d = q.done || {};
      if (d.firstTryRight !== rights) throw new Error(`${id} L${level}: ${rights} first-try rights reported, done says ${d.firstTryRight}`);
      if (d.score !== rights) throw new Error(`${id} L${level}: the score (${d.score}) is not the first-try rights (${rights})`);
      if (d.level !== level) throw new Error(`${id}: played at level ${level}, done says ${d.level}`);
      if (typeof d.win !== 'boolean' || !(d.levelNext >= 1 && d.levelNext <= 5)) throw new Error(`${id}: done is not to the contract: ${JSON.stringify(d)}`);
      if ('kauris' in d) throw new Error(`${id}: done still carries kauris`);
    }
  }
});

check('miss', 'a wrong answer holds on the miss card until Aage; nothing is eliminated', async ({ p }) => {
  for (const id of QUIZ) {
    for (const how of ['enter', 'tap']) {
      await mount(p, id, { level: 3, band: '8-10' });
      const w0 = await toFirst(p);
      await step(p, 'wrong'); await p.waitForTimeout(250);
      const w1 = await where(p);
      if (!w1.miss) throw new Error(`${id}: a wrong answer showed no miss card`);
      if (!/^Not quite\./.test(w1.miss.text.trim())) throw new Error(`${id}: the miss card does not say "Not quite." in words: ${w1.miss.text.slice(0, 60)}`);
      if (!w1.miss.ans.trim() || !w1.miss.teach.trim() || !w1.miss.aage) throw new Error(`${id}: the miss card lacks the answer, the teach or Aage`);
      /* no elimination: the options are all closed with the card, never some of them while play goes on */
      if (w1.enabled !== 0) throw new Error(`${id}: after a miss ${w1.enabled} of ${w1.total} options are still open — elimination guessing`);
      /* it holds: time passes, a number key is pressed, and nothing new renders or reports */
      await p.mouse.click(2, 2).catch(() => {});
      await p.keyboard.press('2'); await p.waitForTimeout(700);
      const w2 = await where(p);
      if (w2.i !== w1.i || w2.q !== w1.q || !w2.miss) throw new Error(`${id}: the miss did not hold — a new item rendered before Aage`);
      if (w2.answers !== 1) throw new Error(`${id}: a key pressed on the miss card reported again`);
      /* Aage: by Enter (keyboard) and by tap (touch) */
      if (how === 'enter') { await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.keyboard.press('Enter'); }
      else await p.evaluate(() => document.querySelector('#qhost .gm-miss [data-gm="aage"]').click());
      await p.waitForTimeout(250);
      const w3 = await where(p);
      if (w3.miss || !(w3.i !== w1.i || w3.phase === 'end' || w3.phase === 'done')) throw new Error(`${id}: Aage by ${how} did not move on`);
      if (w0.i === w3.i && w3.q === w0.q) throw new Error(`${id}: the same item came back after Aage`);
    }
  }
  /* number keys 1–4 pick on every multiple-choice screen */
  for (const id of QUIZ) {
    await mount(p, id, { level: 3, band: '8-10' });
    await toFirst(p);
    await p.evaluate(() => document.activeElement && document.activeElement.blur());
    await p.keyboard.press('3'); await p.waitForTimeout(80);
    const n = await p.evaluate(() => window.__q.answers.length);
    if (n !== 1) throw new Error(`${id}: the number key 3 did not pick an option`);
  }
});

check('copy', 'no "in a row", streak or × multiplier in the quiz engines or on their screens', async ({ p }) => {
  const src = f => fs.readFileSync(path.join(APP, f), 'utf8');
  const g = src('games.js');
  const region = (a, b) => g.slice(g.indexOf(a), g.indexOf(b, g.indexOf(a)));
  const files = { 'games-quiz.js': src('games-quiz.js'), 'games-shabd.js': src('games-shabd.js'),
    'games.js (the choice board)': region('CHOICE BOARD — the shared quiz machine', 'GAME 1 · RANGOLI RUSH'),
    'games.js (State Hunt, Festival, Jataka)': region('GAME 2 · YATRA / STATE HUNT', 'Small convenience seam') };
  const bad = [];
  for (const [f, t] of Object.entries(files)) {
    if (t.length < 2000) bad.push(f + ' was not found to read');
    t.split('\n').forEach((ln, i) => { const m = ln.match(STREAK); if (m) bad.push(`${f}:${i + 1} "${m[0]}"`); });
  }
  /* "claims the app never checks" (§1.7) */
  for (const [f, t] of Object.entries(files)) {
    if (/Every question you met today is one you now know/.test(t)) bad.push(f + ': an unchecked "now know" claim');
    if (/are yours now too/.test(t)) bad.push(f + ': an unchecked "yours now" claim');
  }
  if (bad.length) throw new Error(bad.join(' · '));
  /* and on screen, through a played round of each (and Gyanpati's sprint) */
  for (const id of QUIZ) {
    await mount(p, id, { level: 3, band: '11-12' });
    const q = await play(p, 'random');
    const m = q.texts.join('\n').match(STREAK);
    if (m) throw new Error(`${id} said "${m[0]}" on screen`);
  }
});

check('bot', 'a random bot never climbs to rung 10 on first-try rights; a perfect one does; the rung is the climb', async ({ p }) => {
  const rungs = [];
  for (let r = 0; r < 20; r++) {
    await mount(p, 'gyanpati', { level: 3, band: '8-10' });
    const q = await play(p, 'random');
    if (!q.done) throw new Error('round ' + (r + 1) + ' never finished');
    let climb = 0; for (const a of q.answers) { if (a.right && a.firstTry && !a.lifeline) climb++; else break; }
    if (q.done.rung !== climb) throw new Error(`rung ${q.done.rung} reported, but the climb of first-try rights from the bottom was ${climb}`);
    if (q.done.lifelines) throw new Error('a bot that used no lifeline is reported as having used one');
    rungs.push(q.done.rung);
  }
  const max = Math.max(...rungs);
  console.log(`         random bot, 20 rounds: rungs ${rungs.join(' ')} (highest ${max})`);
  if (max >= 10) throw new Error(`a random bot reached rung ${max} — the contest would pay for guessing`);
  await mount(p, 'gyanpati', { level: 3, band: '8-10' });
  const best = await play(p, 'right');
  if (best.done.rung !== best.done.asked || best.done.rung < 10) throw new Error(`a bot that knew every answer reached rung ${best.done.rung} of ${best.done.asked}`);
});

check('lifelines', 'the three helps are fixed per question, never say the answer, and cost the contest nothing it should not', async ({ p }) => {
  const r = await p.evaluate(async () => {
    if (window.IND_LOAD) await window.IND_LOAD(['content', 'voice', 'map', 'bhasha', 'games']);
    const G = window.IND_GYAN, bank = G.bank(), all = [].concat(...Object.values(bank));
    const out = { n: all.length, diff: [], leak: [] };
    for (const q of all) {
      const d1 = G.deal(q), d2 = G.deal(q);
      const f1 = G.two(q, d1.options).slice().sort().join('|'), f2 = G.two(q, d2.options.slice().reverse()).slice().sort().join('|');
      if (d1.options.slice().sort().join('|') !== d2.options.slice().sort().join('|')) out.diff.push('deal ' + q.key);
      if (d1.options[d1.answer] !== q.a || new Set(d1.options).size !== d1.options.length) out.diff.push('options ' + q.key);
      if (f1 !== f2 || f1.split('|').indexOf(q.a) >= 0 || f1.split('|').length !== 2) out.diff.push('two away ' + q.key);
      const c1 = G.clue(q), c2 = G.clue(q);
      if (c1 !== c2 || !c1) out.diff.push('hint ' + q.key);
      if (G.leaks(c1, q.a) || (String(q.a).match(/\d+/g) || []).some(dg => c1.indexOf(dg) >= 0)) out.leak.push(q.key + ': ' + c1);
    }
    return out;
  });
  if (r.n < 100) throw new Error('only ' + r.n + ' questions in the bank');
  if (r.diff.length) throw new Error('not fixed per question: ' + r.diff.slice(0, 5).join(', '));
  if (r.leak.length) throw new Error('Mithu gave the answer away: ' + r.leak.slice(0, 3).join(' · '));
  /* on screen: what the buttons do is what the functions say, and each goes once */
  await mount(p, 'gyanpati', { level: 3, band: '8-10' });
  await toFirst(p);
  const ui = await p.evaluate(() => {
    const h = document.getElementById('qhost'), G = window.IND_GYAN, st = h.__qzState, all = [].concat(...Object.values(G.bank()));
    const q = all.find(x => x.key === st.key), tap = k => h.querySelector('[data-life="' + k + '"]').click();
    const tall = Math.min(...[...h.querySelectorAll('.qz-lbtn')].map(b => b.getBoundingClientRect().height));
    tap('two');
    const off = [...h.querySelectorAll('.qz-opt')].filter(b => b.disabled).map(b => st.options[+b.getAttribute('data-i')]).sort().join('|');
    const want = G.two(q, st.options).slice().sort().join('|');
    tap('mithu'); const hint = h.querySelector('.qz-hint').textContent;
    const seen = h.innerText.replace(hint, '');
    tap('swap'); const s2 = h.__qzState, q2 = all.find(x => x.key === s2.key);
    tap('swap'); const s3 = h.__qzState;
    return { off, want, hint, wantHint: G.clue(q), moved: s2.key !== st.key, band: q2.band === q.band, i: [st.qIndex, s2.qIndex], again: s3.key === s2.key, tall, life: s3.lifelines,
             shut: [...h.querySelectorAll('.qz-lbtn')].every(b => b.disabled) };
  });
  if (ui.off !== ui.want) throw new Error(`Two away closed ${ui.off}, the question's own two are ${ui.want}`);
  if (ui.hint !== ui.wantHint) throw new Error('the hint on screen is not the question\'s own: ' + ui.hint);
  if (!ui.moved || !ui.band || ui.i[0] !== ui.i[1]) throw new Error('Swap did not bring another question of the same band on the same rung: ' + JSON.stringify(ui));
  if (!ui.again || !ui.shut || !(ui.life.two && ui.life.mithu && ui.life.swap)) throw new Error('a help can be used twice: ' + JSON.stringify(ui));
  if (ui.tall < 44) throw new Error(`a help is ${ui.tall}px tall, under the 44px tap target`);
  await step(p, 'right'); await p.waitForTimeout(150);
  const q = await play(p, 'right');
  if (!q.done.lifelines) throw new Error('a round with helps used reports lifelines: false');
  if (!q.answers[0].lifeline || q.answers[1].lifeline) throw new Error('the reports do not say which rung a help was used on');
  if (q.done.rung !== 0) throw new Error(`a rung answered with a help counted toward the contest (rung ${q.done.rung})`);
});

check('ladder', 'the start page\'s topics, the levels, what was missed first, and Trivia folded in', async ({ p }) => {
  /* registry: teaches, sub, five levels, a set and what the start page asks; triviamaster hidden */
  const reg = await p.evaluate(async () => { if (window.IND_LOAD) await window.IND_LOAD(['content', 'map', 'bhasha', 'games']);
    return window.IND_GAMES.filter(g => ['gyanpati', 'triviamaster', 'shabd', 'statehunt', 'festival', 'jataka'].includes(g.id))
      .map(g => ({ id: g.id, teaches: g.teaches, sub: g.sub, levels: g.levels, hide: !!g.hide, set: g.set, setup: typeof g.setup === 'function' ? g.setup() : g.setup })); });
  if (reg.length !== 6) throw new Error('missing registry entries: ' + reg.map(g => g.id).join(','));
  for (const g of reg) {
    if (g.teaches !== true || typeof g.sub !== 'string' || !g.sub || !Array.isArray(g.levels) || g.levels.length !== 5 || g.levels.some(l => typeof l !== 'string' || !l))
      throw new Error(g.id + ' is not registered to the contract: ' + JSON.stringify(g));
    if ((g.id === 'triviamaster') !== g.hide) throw new Error(g.id + (g.hide ? ' is hidden' : ' is not hidden'));
    if (/gyanpati|shabd/.test(g.id) && !(g.set && g.set.noun)) throw new Error(g.id + ' counts no set');
  }
  const of = id => reg.find(g => g.id === id).setup, topics = of('gyanpati')[0].options.map(o => o.id).join(',');
  if (topics !== 'all,naksha,prakriti,khazana,utsav,itihaas,mahakavya') throw new Error('the start page asks for these topics: ' + topics);
  if (of('triviamaster')[0].options.map(o => o.id).join(',') !== topics) throw new Error('an old Trivia Master link does not ask Gyanpati\'s topics');
  const sh = of('shabd');
  if (sh[0].id !== 'lang' || sh[0].options.length !== 9 || sh[0].options.some(o => !o.lang || !/[^\x00-\x7f]/.test(o.label)) || sh[1].options.map(o => o.id).join(',') !== 'words,parivaar') throw new Error('Shabd does not ask for the language in its own script, and which words: ' + JSON.stringify(sh));
  await mount(p, 'triviamaster', {});
  if (await p.evaluate(() => document.getElementById('qhost').__qzState.game) !== 'gyanpati') throw new Error('an old Trivia Master link does not open Gyanpati');
  /* levels change the climb, and the first rung is always an easy one */
  const bands = {};
  for (const level of [1, 3, 5]) { await mount(p, 'gyanpati', { level }); bands[level] = await p.evaluate(() => document.getElementById('qhost').__qzState.bands); if (bands[level][0] !== 'easy' || bands[level].length !== 15) throw new Error(`level ${level} is ${bands[level].length} rungs and opens on a ${bands[level][0]} one`); }
  const easy = b => b.filter(x => x === 'easy').length;
  if (!(easy(bands[1]) >= 7 && easy(bands[5]) <= 3)) throw new Error(`level 1 and level 5 climb the same ladder: ${easy(bands[1])} and ${easy(bands[5])} easy rungs`);
  /* one topic: every rung is from it */
  await mount(p, 'gyanpati', { level: 3, setup: { topic: 'itihaas' } });
  const it = await play(p, 'random');
  const off = it.answers.filter(a => a.skill !== 'gyanpati.itihaas').map(a => a.id);
  if (it.answers.length !== 15 || off.length) throw new Error(`Itihaas alone asked ${it.answers.length} questions, some of something else: ${off.join(',')}`);
  /* what was missed before comes back first, three at the most, and is reported as review */
  const kept = await p.evaluate(() => { const b = window.IND_GYAN.bank(); return b.khazana.slice(0, 2).concat(b.naksha.slice(0, 2)).map(q => q.key); });
  await mount(p, 'gyanpati', { level: 3, again: kept });
  const n0 = await p.evaluate(() => document.getElementById('qhost').__qzState.review);
  if (n0 !== 3) throw new Error(`the ladder re-asks ${n0} of the four kept, not three`);
  const q = await play(p, 'right');
  if (q.answers.slice(0, 3).map(a => a.id).join() !== kept.slice(0, 3).join()) throw new Error(`rungs 1–3 were ${q.answers.slice(0, 3).map(a => a.id).join()}, not what was missed`);
  if (!q.answers.slice(0, 3).every(a => a.review) || q.answers[3].review) throw new Error('the re-asked rungs are not reported as review');
  if (q.answers.some(a => !a.label || !/^#\//.test(a.door || '') || !a.set)) throw new Error('a report lacks its label, its door or its set');
  /* scope: a saga chapter asks only what it names */
  await mount(p, 'gyanpati', { scope: { mode: 'ladder', set: ['khazana'] } });
  const sq = await play(p, 'random');
  if (!sq.answers.length || sq.answers.some(a => a.skill !== 'gyanpati.khazana')) throw new Error('a scoped ladder asked outside its scope');
});

check('show', 'no picture answers its own question; the lion climbs only for a right answer; a fact each time; a miss once more', async ({ p }) => {
  await mount(p, 'gyanpati', { level: 3 });
  const bad = await p.evaluate(() => {
    const G = window.IND_GYAN, all = [].concat(...Object.values(G.bank())), out = [];
    all.forEach(q => {
      const plate = (String(q.pic || '').match(/art\/state\/([A-Z]{2})\.jpg/) || [])[1];
      /* a state's painting carries painted words: it may stand beside the state's own name, never beside a question it answers */
      if (plate && (/^(animal|bird)$/.test(q.kind) && !G.PLATE_CLEAR[plate] || q.a === window.IND_GEO.states[plate].name)) out.push(q.key + ' is shown with ' + q.pic);
      if (q.after && (q.pic || /(rama|sita|lakshmana|hanuman|krishna|balarama)\.png/.test(q.after))) out.push(q.key + ' shows ' + (q.pic || q.after));
      if (G.leaks(q.ask + ' ' + (q.clue || '') + ' ' + ((q.big && (q.big.t + ' ' + (q.big.sub || ''))) || ''), q.a)) out.push(q.key + ' says its answer: ' + q.ask + ' / ' + (q.clue || ''));
      if (!q.teach || !(q.fact || q.teach)) out.push(q.key + ' has nothing to say after');
    });
    return out;
  });
  if (bad.length) throw new Error(bad.length + ' questions answer themselves: ' + bad.slice(0, 3).join(' · '));
  /* the alt text and the names of what is on screen say nothing either */
  await mount(p, 'gyanpati', { level: 2 });
  const lion = []; let facts = 0, sawAgain = false, missed = [];
  for (let k = 0; k < 120; k++) {
    const s = await p.evaluate(() => { const h = document.getElementById('qhost'), z = h.__qzState, a = z.options && z.options[z.answerIndex];
      return { ph: z.phase, i: z.qIndex, key: z.key, retry: z.retry, lion: z.lion, n: window.__q.answers.length, done: !!window.__q.done, yes: !!h.querySelector('.gm-right .gm-teach'), a,
               alts: [...h.querySelectorAll('.qz-screen img')].map(x => x.alt).join('') }; });
    if (s.done) break;
    if (s.ph === 'ask') {
      if (s.alts) throw new Error('the picture is named for a screen reader before the answer: ' + s.alts);
      const how = !s.retry && (s.i === 1 || s.i === 4) ? 'wrong' : 'right';
      if (how === 'wrong') missed.push(s.key);
      if (s.retry) { sawAgain = true; if (!missed.includes(s.key)) throw new Error('the look again at the end is not at what was missed'); }
      await step(p, how); await p.waitForTimeout(40);
      const t = await p.evaluate(() => { const h = document.getElementById('qhost'), z = h.__qzState; return { lion: z.lion, n: window.__q.answers.length, fact: (h.querySelector('.gm-right .gm-teach') || {}).textContent || '' }; });
      if (t.lion !== s.lion + (how === 'right' ? 1 : 0)) throw new Error(`a ${how} answer moved the lion from ${s.lion} to ${t.lion}`);
      if (t.n !== s.n + (s.retry ? 0 : 1)) throw new Error(s.retry ? 'the look again was reported' : 'an answer was not reported');
      if (how === 'right') { if (t.fact.trim().split(/\s+/).length < 3) throw new Error('a right answer said no fact: ' + s.key + ' "' + t.fact + '"'); facts++; }
      lion.push(t.lion);
    }
    await step(p, 'right'); await p.waitForTimeout(30);
  }
  const q = await p.evaluate(() => window.__q);
  if (!q.done) throw new Error('the round never ended');
  if (!sawAgain || missed.length !== 2) throw new Error('what was missed was not asked once more before the end');
  if (q.done.asked !== 15 || q.done.firstTryRight !== 13 || q.done.rung !== 1) throw new Error('the look again changed the score: ' + JSON.stringify(q.done));
});

check('sprint', 'the sprint is 9+ only, never in Calm, and its clock waits while hidden or on a miss', async ({ p }) => {
  for (const [opts, want] of [[{ band: '11-12' }, true], [{ band: '4-7' }, false], [{ band: '11-12', calm: true }, false]]) {
    await mount(p, 'gyanpati', Object.assign({ setup: { mode: 'sprint' } }, opts));
    const has = await p.evaluate(() => document.getElementById('qhost').__qzState.sprint);
    if (has !== want) throw new Error(`band ${opts.band}${opts.calm ? ' in Calm' : ''}: the sprint is ${has ? 'offered' : 'hidden'}`);
  }
  /* and the start page asks for it only then */
  const asks = await p.evaluate(() => { const S = window.BI.S, G = window.IND_GYAN, was = S.age, has = a => { S.age = a; return G.setup().some(x => x.id === 'mode'); }, r = [has(5), has(11)]; S.age = was; return r; });
  if (asks[0] || !asks[1]) throw new Error('the start page offers the sprint to a five-year-old, or not to an eleven-year-old: ' + JSON.stringify(asks));
  await mount(p, 'gyanpati', { band: '11-12', setup: { mode: 'sprint' } });
  await p.waitForTimeout(1300);
  const t = () => p.evaluate(() => document.getElementById('qhost').__qzState);
  const a = await t();
  if (!a.sprint || !(a.timeLeft < 60)) throw new Error('the sprint clock does not run: ' + a.timeLeft);
  /* hidden: no state changes */
  await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  const h0 = await t(); await p.waitForTimeout(2200); const h1 = await t();
  await p.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  if (h1.timeLeft !== h0.timeLeft || h1.qIndex !== h0.qIndex) throw new Error(`hidden for 2 s, the sprint moved: ${h0.timeLeft}s → ${h1.timeLeft}s`);
  /* a miss card: the clock waits while it is read */
  await step(p, 'wrong'); await p.waitForTimeout(150);
  const m0 = await t(); await p.waitForTimeout(2200); const m1 = await t();
  if (m0.phase !== 'miss' || m1.timeLeft !== m0.timeLeft) throw new Error(`the clock ran while a miss was read: ${m0.timeLeft}s → ${m1.timeLeft}s`);
  const txt = await p.evaluate(() => document.getElementById('qhost').innerText);
  if (/multipl|×|in a row/i.test(txt)) throw new Error('the sprint shows a multiplier');
});

const PACKS = ['hi', 'pa', 'ta', 'gu', 'bn', 'mr', 'te', 'kn', 'ur'];

check('rounds', 'Shabd: nine languages, five levels, both kinds of word, two ages — every round is whole and gives nothing away', async ({ p }) => {
  const r = await p.evaluate(async packs => {
    await window.IND_LOAD(['content', 'voice', 'bhasha', 'games']);
    const S = window.IND_SHABD, out = [], seen = {}, head = en => String(en).toLowerCase().split(/\s+[—–(]|,|;|\(/)[0].trim();
    let n = 0, items = 0;
    const bad = (who, why) => { if (out.length < 6) out.push(who + ': ' + why); };
    for (const id of packs) for (const kind of ['words', 'parivaar']) for (let level = 1; level <= 5; level++) for (const pre of [false, true]) for (let k = 0; k < 4; k++) {
      const who = `${id} ${kind} L${level}${pre ? ' young' : ''}`, R = S.round(window.IND_PACKS[id], level, { kind, pre });
      n++;
      if (!R) { bad(who, 'no round'); continue; }
      const ws = R.words.map(w => w.word), last = R.steps[R.steps.length - 1], fam = kind === 'parivaar';
      items += ws.length;
      if (ws.length < 8 || ws.length > 12 || new Set(ws).size !== ws.length) bad(who, 'met ' + ws.join(' '));
      if (new Set(R.words.map(w => w.roman)).size !== ws.length) bad(who, 'two words of the round are said alike: ' + R.words.map(w => w.roman).join(' / '));
      if (!fam && new Set(R.words.map(w => head(w.en))).size !== ws.length) bad(who, 'two words of the round mean the same: ' + R.words.map(w => w.en).join(' / '));
      if (!/^all/.test(last.way) || last.items.length !== ws.length) bad(who, 'no last board with every word on it');
      if (pre && !fam && R.words.some(w => !S.pic(w))) bad(who, 'a word with no picture: ' + R.words.find(w => !S.pic(w)).en);
      R.steps.slice(0, -1).forEach(s => {
        seen[s.way] = 1;
        if (pre && /khojo|read/.test(s.way)) bad(who, 'asks a young child to ' + s.way);
        if (s.opts) {
          const o = s.opts, t = s.t;
          if (o.filter(x => x === t).length !== 1 || o[s.answer] !== t || o.length < 4) bad(who, s.way + ' has not one right card: ' + o.map(x => x.en).join(' / '));
          if (new Set(o.map(x => x.word)).size !== o.length || new Set(o.map(x => x.roman)).size !== o.length || new Set(o.map(x => head(x.en))).size !== o.length) bad(who, 'two cards alike: ' + o.map(x => x.roman + '=' + x.en).join(' / '));
          const ps = o.map(S.pic);
          if (s.face === 'pic' && (ps.some(q => !q) || new Set(ps.map(q => q && q.key)).size !== o.length)) bad(who, 'two pictures alike, or none: ' + o.map(x => x.en).join(' / '));
          if (s.at && o.some(x => x !== t && S.person(x).includes(s.at))) bad(who, `${s.at} could also be called ${o.find(x => x !== t && S.person(x).includes(s.at)).word}, offered as wrong`);
        }
        if (s.way === 'jodi') {
          const all = s.items.concat(s.extra || []), ps = all.map(S.pic);
          if (new Set(all.map(x => head(x.en))).size !== all.length) bad(who, 'two cards of a board mean the same: ' + all.map(x => x.en).join(' / '));
          if (s.pics && (ps.some(q => !q) || new Set(ps.map(q => q.key)).size !== all.length)) bad(who, 'two pictures of a board are alike: ' + all.map(x => x.en).join(' / '));
          if (pre && !s.pics) bad(who, 'a board of English words for a young child');
        }
        if (s.way === 'banao') {
          const left = s.tiles.slice(); s.cl.forEach(c => left.splice(left.indexOf(c), 1));
          if (s.cl.join('') !== s.t.word || left.length + s.cl.length !== s.tiles.length || !left.length || left.some(c => s.cl.includes(c))) bad(who, 'cannot build ' + s.t.word + ' from ' + s.tiles.join(' '));
          if (s.cl.some(c => /^[\u093c-\u094d\u0951-\u0957\u09bc-\u09cd\u0a3c-\u0a4d\u0abc-\u0acd\u0bbe-\u0bcd\u0c3e-\u0c4d\u0cbc-\u0ccd]/.test(c))) bad(who, 'a letter tile begins with a loose vowel sign: ' + s.cl.join(' '));
        }
      });
    }
    /* two words said alike are never on one board. Kannada has two annas, a brother and cooked rice; in the whole pack they meet once in a few hundred rounds, so they are dealt here from a pack of twenty */
    { const K = window.IND_PACKS.kn, an = K.lexicon.filter(w => w.roman === 'anna'), few = Object.assign({}, K, { lexicon: an.concat(K.lexicon.filter(w => w.roman !== 'anna').slice(0, 18)) }); let met = 0; if (an.length !== 2) bad('kn', 'the two annas have gone from the pack, and this looks at nothing');
      for (let level = 1; level <= 5; level++) for (let k = 0; k < 30; k++) { const R = S.round(few, level, { kind: 'words' }); if (!R) continue; const two = L => L && L.filter(w => w && w.roman === 'anna').length > 1; if (R.words.some(w => w.roman === 'anna')) met++; if (two(R.words) || R.steps.some(s => two(s.opts) || two(s.items) || two((s.items || []).concat(s.extra || [])))) { bad(`kn twenty L${level}`, 'both annas on one board'); break; } }
      if (!met) bad('kn', 'neither anna was ever dealt'); }
    return { out, n, items, ways: Object.keys(seen).sort().join(' ') };
  }, PACKS);
  if (r.out.length) throw new Error(r.out.join(' · '));
  if (r.ways !== 'banao dekho jodi khojo pick read suno tap') throw new Error('the little games dealt were only: ' + r.ways);
  console.log(`         ${r.n} rounds, ${r.items} words met`);
});

check('ways', 'Shabd: every little game by touch and keys; a word is not said before it is found; the last board repeats what was missed', async ({ p }) => {
  const st = () => p.evaluate(() => { const h = document.getElementById('qhost'), z = h.__shState;
    const W = [...h.querySelectorAll('.sw-main .sw-w, .sw-top .sw-w')].filter(e => e.offsetParent), cs = W.map(e => getComputedStyle(e));
    return { way: z.way, ph: z.phase, id: z.id, i: z.i, right: z.right, wrong: z.wrong, sel: z.sel, final: z.final, said: z.said.slice(), n: window.__q.answers.length, done: !!window.__q.done,
             lang: [...new Set(W.map(e => e.lang))].join(), loose: cs.some(c => c.letterSpacing !== 'normal' && parseFloat(c.letterSpacing) !== 0), dir: [...new Set(cs.map(c => c.direction))].join(), text: h.innerText }; });
  for (const [lang, level, kind] of [['hi', 2, 'words'], ['ta', 4, 'words'], ['ur', 5, 'words'], ['bn', 4, 'parivaar'], ['te', 5, 'parivaar']]) {
    const who = `${lang} L${level} ${kind}`;
    await mount(p, 'shabd', { level, setup: { lang, kind } });
    const met = []; let boardN = -1, step1 = null, firstCall = null, missed = [];
    for (let k = 0; k < 90; k++) {
      const s = await st();
      if (s.done) break;
      if (s.ph === 'miss') { await p.waitForTimeout(200); await p.keyboard.press('Enter'); await p.waitForTimeout(60); continue; }
      if (s.ph === 'told') { await p.waitForTimeout(280); await p.keyboard.press('Enter'); await p.waitForTimeout(60); continue; }
      if (s.ph !== 'ask') { await p.waitForTimeout(60); continue; }
      if (s.lang && s.lang !== lang) throw new Error(`${who}: a word is set lang="${s.lang}"`);
      if (s.loose) throw new Error(`${who}: a word is letter-spaced`);
      if (lang === 'ur' && s.lang && s.dir !== 'rtl') throw new Error(`${who}: Urdu is set ${s.dir}`);
      if (!s.id || !s.right.length) throw new Error(`${who}: ${s.way} has nothing to find`);
      if (/dekho|read|pick/.test(s.way) && s.said.includes(s.id)) throw new Error(`${who}: ${s.way} said ${s.id} before it was found`);
      if (s.final) {
        if (boardN < 0) { boardN = s.n; firstCall = s.id; await p.waitForTimeout(120); }
        if (s.n !== boardN) throw new Error(`${who}: the last board was reported`);
      } else met.push(s.id);
      /* the first of all is missed on purpose; then keys and touches take turns */
      const wrong = met.length === 1 && !s.final, seq = wrong ? s.wrong : s.right;
      if (wrong) missed.push(s.id);
      if (k % 2 && !(s.sel === '.sw-per' && s.right[0] > 9)) {
        /* by keys: the number on the card (a board's own two rows count apart; Mithu's family skips "you") */
        for (let j = 0; j < seq.length; j++) {
          const key = await p.evaluate(([i, j]) => { const h = document.getElementById('qhost'), z = h.__shState, n = window.__now(), e = n.els[i];
            const list = z.way === 'jodi' ? h.querySelectorAll(j ? '[data-c]' : '[data-w]') : z.sel === '.sw-per' ? h.querySelectorAll('.sw-per:not(.me)') : n.els; return [...list].indexOf(e) + 1; }, [seq[j], j]);
          await p.keyboard.press(String(key % 10)); await p.waitForTimeout(30);
        }
      } else await p.evaluate(q => { const n = window.__now(); q.forEach(i => n.els[i].click()); }, seq);
      await p.waitForTimeout(40);
      const t = await st();
      if (!s.final && t.n !== s.n + 1) throw new Error(`${who}: ${s.way} took ${JSON.stringify(seq)} and made ${t.n - s.n} reports`);
      if (!s.final && wrong !== (t.ph === 'miss')) throw new Error(`${who}: ${s.way}, answered ${wrong ? 'wrong' : 'right'}, is in "${t.ph}"`);
    }
    const q = await p.evaluate(() => window.__q);
    if (!q.done) throw new Error(`${who}: the round never ended`);
    if (q.done.asked !== met.length || q.answers.filter(a => !a.right).length !== 1) throw new Error(`${who}: ${met.length} words met, ${q.done.asked} asked, ${q.answers.filter(a => !a.right).length} missed, not one`);
    if (firstCall !== missed[0]) throw new Error(`${who}: the last board began with ${firstCall}, not with ${missed[0]} that was missed`);
    if (q.answers.some(a => a.set !== a.id || !a.label || a.lang !== lang || a.door !== '#/wordcard/' + encodeURIComponent(a.id))) throw new Error(`${who}: a report lacks its word, its language or its own card`);
  }
  /* a pair gone wrong is still made, once; and a letter laid by mistake can be taken back */
  const to = async way => { for (let k = 0; k < 40; k++) { const s = await st(); if (s.way === way && s.ph === 'ask') return s; if (s.done) throw new Error('no ' + way + ' in the round'); await step(p, 'right'); await p.waitForTimeout(s.ph === 'told' ? 290 : 40); } throw new Error('never reached ' + way); };
  await mount(p, 'shabd', { level: 4 });
  const j0 = await to('jodi');
  await p.evaluate(q => { const n = window.__now(); q.forEach(i => n.els[i].click()); }, j0.wrong); await p.waitForTimeout(260);
  const held = await st(); await p.keyboard.press('Enter'); await p.waitForTimeout(120);
  const j1 = await st(), got = await p.evaluate(() => document.querySelectorAll('#qhost .sw-opt.got').length);
  if (held.ph !== 'miss' || j1.ph !== 'ask' || got !== 2 || j1.id === j0.id || j1.n !== j0.n + 1) throw new Error('a pair gone wrong was not made after Aage: ' + JSON.stringify([held.ph, j1.ph, got, j0.id, j1.id]));
  const b0 = await to('banao');
  const back = await p.evaluate(async i => { const h = document.getElementById('qhost'), n = window.__now(), full = () => h.querySelectorAll('.sw-slot.full').length, out = [];
    n.els[i].click(); out.push(full(), n.els[i].disabled); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true })); out.push(full(), n.els[i].disabled);
    n.els[i].click(); h.querySelector('.sw-slot.full').click(); out.push(full(), window.__q.answers.length); return out; }, b0.right[0]);
  if (back.join() !== `1,true,0,false,0,${b0.n}`) throw new Error('a letter cannot be taken back: ' + back.join());
  /* a child quicker than the voice: a card answered and left before its word is due. What is said late may not
     name the next card. Two passes, so that every card of the round is once the quick one */
  let quick = 0;
  for (const [lang, level, kind] of [['hi', 2, 'words'], ['gu', 4, 'words'], ['bn', 4, 'parivaar']]) for (const skip of [0, 1]) {
    await mount(p, 'shabd', { level, reduced: false, setup: { lang, kind } });
    for (let k = 0; k < 40; k++) {
      const s = await p.evaluate(async settle => {
        const h = document.getElementById('qhost'), z = h.__shState, wait = ms => new Promise(r => setTimeout(r, ms)), now = Date.now;
        const on = async () => {   /* answer what is there and leave it */
          for (let j = 0; j < 60 && z.phase !== 'ask'; j++) { const a = h.querySelector('[data-gm="aage"]'); if (a) a.click(); await wait(20); }
          const n = window.__now(); n.right.forEach(x => n.els[x].click());
          for (let j = 0; j < 60 && z.phase !== 'told'; j++) await wait(20);
          Date.now = () => now.call(Date) + 1000; h.querySelector('.sw-wrap').click(); Date.now = now;
        };
        if (z.final || window.__q.done) return { done: true };
        if (settle) { await on(); await wait(370); }
        if (z.final || window.__q.done) return { done: true };
        await on(); if (z.final || window.__q.done) return { done: true };   /* a card just dealt… */
        const built = z.way === 'banao'; await on(); if (z.final || window.__q.done) return { done: true };   /* …and left at once */
        const id = z.id, way = z.way, n0 = z.said.length; await wait(370);
        return { id, way, built, said: z.said.slice(n0) };
      }, k === 0 && !!skip);
      if (s.done) break;
      if (!s.built) quick++;
      if (/dekho|jodi|read|pick/.test(s.way) && s.said.includes(s.id)) throw new Error(`${lang} L${level}: a quick child hears ${s.id} before finding it (${s.way})`);
    }
  }
  if (quick < 10) throw new Error(`only ${quick} cards were left early`);
  /* with the sound off a listening card shows the sound: from the start, and when it is switched off midway */
  const mute = on => p.evaluate(on => { window.IND_AUDIO.set({ muted: on }); }, on);
  const card = () => p.evaluate(() => { const h = document.getElementById('qhost'), z = h.__shState, c = z.id.indexOf(':'), w = window.IND_PACKS[z.pack].lexicon.find(x => x.word === z.id.slice(c + 1));
    return { way: z.way, roman: w.roman, wave: !!h.querySelector('.sw-top .sw-wave'), says: (h.querySelector('.sw-top .sw-m') || {}).textContent || '' }; });
  await mount(p, 'shabd', { level: 4, setup: { lang: 'ta' } });
  const c0 = await card(); await mute(true); await p.evaluate(() => document.querySelector('#qhost .sw-card').click());
  const c1 = await card(); await mount(p, 'shabd', { level: 4, setup: { lang: 'ta' } }); const c2 = await card(); await mute(false);
  if (c0.way !== 'khojo' || !c0.wave || c0.says || c1.says !== c1.roman || c2.says !== c2.roman) throw new Error('with the sound off a listening card has nothing to go by: ' + JSON.stringify([c0, c1, c2]));
  /* a word whose sound is its own English ("chair" is chair) never shows that sound beside its English */
  let met = 0;
  for (const [lang, level] of [['bn', 4], ['hi', 5], ['hi', 3], ['ta', 4], ['gu', 1]]) {
    const own = await p.evaluate(lang => window.IND_PACKS[lang].lexicon.filter(w => window.IND_SHABD.leaks(w)).slice(0, 40).sort(() => Math.random() - 0.5).slice(0, 3).map(w => lang + ':' + w.word), lang);
    if (!own.length) throw new Error(`${lang}: no word sounds like its own English — the guard is not reading`);
    await mount(p, 'shabd', { level, setup: { lang }, again: own });
    for (let k = 0; k < 300; k++) {
      const s = await p.evaluate(() => { const h = document.getElementById('qhost'), z = h.__shState; if (window.__q.done) return { done: true }; if (z.phase !== 'ask' || !z.id) return {};
        const c = z.id.indexOf(':'), w = window.IND_PACKS[z.id.slice(0, c)].lexicon.find(x => x.word === z.id.slice(c + 1));
        const shown = [...h.querySelectorAll('.sw-ro')].filter(e => e.offsetParent && e.textContent.trim()).map(e => e.textContent.trim().toLowerCase());
        return { leaks: window.IND_SHABD.leaks(w) && z.way !== 'jodi', roman: w.roman.toLowerCase(), shown, way: z.way, en: w.en, final: z.final }; });
      if (s.done) break;
      if (s.leaks && !s.final) met++;
      if (s.leaks && !s.final && s.shown.includes(s.roman)) throw new Error(`${s.way} shows "${s.roman}" for ${s.en}`);
      await step(p, 'right'); await p.waitForTimeout(20);
    }
  }
  if (met < 8) throw new Error(`only ${met} looks at a word that sounds like its own English`);
});

check('parivaar', 'the family tree in nine languages: whoever the word can name is right, and the names stay on it', async ({ p }) => {
  const plays = [];
  for (const lang of PACKS) {
    await mount(p, 'shabd', { level: 2, setup: { lang, kind: 'parivaar' } });
    const s = await p.evaluate(() => { const h = document.getElementById('qhost'), z = h.__shState; return { kind: z.kind, pack: z.pack, n: h.querySelectorAll('.sw-per').length, names: [...h.querySelectorAll('.sw-per:not(.me)')].map(b => b.getAttribute('aria-label')), alt: h.querySelectorAll('.sw-fc img').length }; });
    if (s.kind !== 'parivaar' || s.pack !== lang) throw new Error(`${lang}: the family words are not there: ${JSON.stringify(s)}`);
    if (s.n !== 16 && s.n !== 15 && s.n !== 14) throw new Error(`${lang}: ${s.n} people on the tree`);
    if (new Set(s.names).size !== s.names.length || s.names.some(x => !x)) throw new Error(`${lang}: two people have one name for a screen reader: ${s.names.join(', ')}`);
    /* every person the word can name is a right answer: take the last of them each time */
    for (let k = 0; k < 300; k++) {
      const o = await p.evaluate(() => { const h = document.getElementById('qhost'), z = h.__shState; if (window.__q.done) return 'done'; const a = h.querySelector('[data-gm="aage"]'); if (a) return 'miss';
        if (z.phase === 'told') { h.querySelector('.sw-wrap').click(); return ''; } if (z.phase !== 'ask') return '';
        const c = z.id.indexOf(':'), w = window.IND_PACKS[z.pack].lexicon.find(x => x.word === z.id.slice(c + 1)), who = window.IND_SHABD.person(w), b = h.querySelector(`[data-p="${who[who.length - 1]}"]`);
        b.click();
        if (!z.final) { const tag = b.querySelector('.sw-tag'); if (!tag || tag.textContent !== w.word || tag.lang !== z.pack) return 'no tag for ' + w.word; }
        return ''; });
      if (o === 'done') break;
      if (o) throw new Error(`${lang}: ${o === 'miss' ? 'a person the word can name was counted wrong' : o}`);
      await p.waitForTimeout(60);
    }
    const q = await p.evaluate(() => window.__q);
    if (!q.done || q.done.firstTryRight !== q.done.asked) throw new Error(`${lang}: the round did not finish all right: ${JSON.stringify(q.done)}`);
    if (q.answers.some(a => a.skill !== 'shabd.parivaar' || a.id.indexOf(lang + ':') !== 0)) throw new Error(`${lang}: a report is not a family word of this language`);
    plays.push(q.answers.map(a => a.id).join());
  }
  /* a miss says that families differ; a second round asks in another order */
  await mount(p, 'parivaar', { level: 1 });
  await step(p, 'wrong'); await p.waitForTimeout(80);
  const t = await p.evaluate(() => (document.querySelector('#qhost .gm-miss') || {}).innerText || '');
  if (!/many families/i.test(t) || !/ask yours/i.test(t)) throw new Error('a missed family word does not say that families differ: ' + t);
  const order = [];
  for (let r = 0; r < 3; r++) { await mount(p, 'parivaar', { level: 2 }); order.push((await play(p, 'right')).answers.map(a => a.id).join()); }
  if (new Set(order).size === 1) throw new Error('three family rounds asked in one order');
});

check('writeback', 'a missed Shabd word goes into Bhasha\'s review: in Words that slipped a day later, and back in the next round', async ({ p }) => {
  await p.evaluate(() => { const S = window.BI.S; if (S.lang && S.lang.hi) S.lang.hi.srs = {}; });
  await mount(p, 'shabd', { level: 3 });
  await toFirst(p);
  await step(p, 'wrong'); await p.waitForTimeout(150);
  const r = await p.evaluate(() => {
    const h = document.getElementById('qhost'), st = h.__shState, a = window.__q.answers[0];
    const word = a.id.slice(a.id.indexOf(':') + 1), rec = window.BI.S.lang[st.pack];
    const later = window.IND_BHASHA.slipped(st.pack, rec, Date.now() + 864e5).find(x => x.key === 'word:' + word);
    const saved = JSON.parse(localStorage.getItem(window.IND_STORE.kidKey('bi_v1')) || '{}');
    return { word, pack: st.pack, later, saved: !!(saved.lang && saved.lang[st.pack] && saved.lang[st.pack].srs['word:' + word]),
             says: (h.querySelector('.gm-miss') || {}).innerText || '' };
  });
  if (!r.later || !r.later.ready) throw new Error(`the missed word ${r.word} is not in Bhasha's slipped deck, ready, the next day`);
  if (!r.saved) throw new Error('the write-back was not saved through the Store seam');
  if (!/meet again/.test(r.says)) throw new Error('the miss card does not say the word comes back');
  /* the next day: it comes back as one of the round's words, and says it is review */
  await p.evaluate(w => { const c = window.BI.S.lang.hi.srs['word:' + w]; c.due = Date.now() - 1000; c.last = Date.now() - 864e5; }, r.word);
  await mount(p, 'shabd', { level: 3 });
  const back = await p.evaluate(() => document.getElementById('qhost').__shState.words);
  if (!back.includes(r.word)) throw new Error(`the slipped word ${r.word} did not come back in the next round (${back.join(',')})`);
  const q = await play(p, 'right');
  if (!(q.answers.find(a => a.id === 'hi:' + r.word) || {}).review) throw new Error('the word that came back is not reported as review');
  /* and what the host kept from the last round is met first of its little game */
  const kept = await p.evaluate(() => window.IND_PACKS.ta.lexicon.filter(w => window.IND_SHABD.pic(w)).slice(6, 8).map(w => 'ta:' + w.word));
  await mount(p, 'shabd', { level: 1, setup: { lang: 'ta' }, again: kept.concat('hi:' + r.word) });
  const first = await p.evaluate(() => ({ w: document.getElementById('qhost').__shState.words.slice(0, 2).map(w => 'ta:' + w).sort().join() }));
  if (first.w !== kept.slice().sort().join()) throw new Error(`the round began with ${first.w}, not with ${kept.join()} that was missed`);
});

/* §4.2.3 PICTURES FOR PRE-READERS: a child of 4–7 never needs to read English. Every word met has a
   picture; a card to choose shows a picture or a word in its own script, never English; and every
   picture's name for a screen reader is its own meaning, formed alike, so the names cannot say which. */
check('pictures', 'band 4-7: every word has its picture, no English word on a card, no name that leaks', async ({ p }) => {
  for (const pack of PACKS) {
    let pics = 0;
    for (const level of [1, 3]) {
      await mount(p, 'shabd', { level, band: '4-7', setup: { lang: pack } });
      for (let k = 0; k < 200; k++) {
        const s = await p.evaluate(() => {
          const h = document.getElementById('qhost'), z = h.__shState;
          if (window.__q.done || z.final) return { over: true };
          if (z.phase !== 'ask') return {};
          const os = [...h.querySelectorAll('.sw-main .sw-opt')], P = os.filter(o => o.classList.contains('pic')), vis = e => e.offsetParent && getComputedStyle(e).visibility !== 'hidden';
          const c = z.id.indexOf(':'), t = window.IND_PACKS[z.pack].lexicon.find(x => x.word === z.id.slice(c + 1));
          return { way: z.way, id: z.id, card: !!h.querySelector('.sw-card .sw-pic'), t: window.IND_SHABD.pic(t),
            wordy: P.map(o => o.innerText.replace(/[\d\s]/g, '')).find(x => x), art: P.every(o => o.querySelector('.sw-pic img, .sw-pic svg')), labels: P.map(o => o.getAttribute('aria-label')),
            mean: [...h.querySelectorAll('.sw-m')].filter(vis).map(e => e.innerText).join(), attrs: os.flatMap(o => [...o.querySelectorAll('*')].concat(o).flatMap(e => [...e.attributes].map(a => a.name))).filter(a => a === 'title' || (/^data-/.test(a) && !/^data-[iwc]$/.test(a))),
            small: Math.min(...os.map(o => Math.min(o.getBoundingClientRect().height, o.getBoundingClientRect().width)), 99) };
        });
        if (s.over) break;
        if (s.way) {
          if (!s.t) throw new Error(`${pack}: ${s.id} has no picture`);
          if (s.mean) throw new Error(`${pack}: ${s.way} asks a young child to read "${s.mean}"`);
          if (/dekho|banao/.test(s.way) && !s.card) throw new Error(`${pack}: ${s.way} shows no picture to name`);
          if (!s.art || s.wordy) throw new Error(`${pack}: a picture card shows "${s.wordy}", or no picture`);
          if (new Set(s.labels).size !== s.labels.length || s.labels.some(l => !/^[A-Z][a-z0-9 ’'-]*$/.test(l || '') || /right|correct|answer|this one/i.test(l))) throw new Error(`${pack}: the pictures are named ${JSON.stringify(s.labels)}`);
          if (s.attrs.length) throw new Error(`${pack}: a card carries ${s.attrs.join()} — a place the answer could hide`);
          if (s.small < 44) throw new Error(`${pack}: a card is ${s.small}px`);
          pics += s.labels.length;
        }
        await step(p, s.way ? 'right' : 'random'); await p.waitForTimeout(30);
      }
    }
    if (pics < 20) throw new Error(`${pack}: two rounds for a 4–7 child had only ${pics} pictures to choose from`);
  }
  /* a miss shows the picture and its word together */
  await mount(p, 'shabd', { level: 1, band: '4-7' });
  await step(p, 'wrong'); await p.waitForTimeout(80);
  const m = await p.evaluate(() => { const h = document.getElementById('qhost'), b = h.querySelector('.sw-opt.right'); return { art: !!b.querySelector('.sw-pic img, .sw-pic svg'), word: (b.querySelector('.sw-cap .sw-w') || {}).textContent, ans: h.querySelector('.gm-ans [lang]').textContent }; });
  if (!m.art || m.word !== m.ans) throw new Error('the miss does not show the right picture with its word: ' + JSON.stringify(m));
});

check('phone', 'at 390×844 the start button is on the first screen, above the tab bar if there is one', async ({ p }) => {
  for (const id of ['shabd', 'gyanpati']) {
    await p.evaluate(id => window.BI.go('game', id), id);
    await p.waitForSelector('[data-gmh="start"]', { timeout: 20000 }); await p.waitForTimeout(500);
    const m = await p.evaluate(() => {
      const b = document.querySelector('[data-gmh="start"]').getBoundingClientRect(), tb = document.querySelector('.bz-tabbar'), t = tb && tb.offsetParent !== null ? tb.getBoundingClientRect() : null;
      return { top: b.top, bottom: b.bottom, h: b.height, bar: t && t.height ? t.top : innerHeight };
    });
    if (m.bottom > m.bar + 0.5 || m.top < 0) throw new Error(`${id}: the start button is at ${Math.round(m.top)}–${Math.round(m.bottom)}px, the screen ends at ${Math.round(m.bar)}px`);
    if (m.h < 44) throw new Error(`${id}: the start button is ${m.h}px tall`);
    /* and nothing stands between Start and the first question */
    await p.click('[data-gmh="start"]'); await p.waitForTimeout(700);
    const on = await p.evaluate(() => { const h = document.getElementById('gamehost'), s = h.__qzState || h.__shState; return s && s.phase; });
    if (on !== 'ask') throw new Error(`${id}: after Start the game is in "${on}", not at its first question`);
  }
}, { vp: PHONE });

check('perch', 'Mithu — the drawing itself, not his picture\'s square — sits in his place and never on the words beside him', async ({ p }) => {
  await p.evaluate(() => window.BI.go('game', 'shabd'));
  await p.waitForSelector('[data-gmh="start"]', { timeout: 20000 }); await p.waitForTimeout(300); await p.click('[data-gmh="start"]');
  const see = () => p.evaluate(async () => {
    const im = document.querySelector('.sw-mithu img'); await im.decode();
    const c = document.createElement('canvas'), n = 128; c.width = c.height = n; const g = c.getContext('2d'); g.drawImage(im, 0, 0, n, n);
    const d = g.getImageData(0, 0, n, n).data; let x0 = n, y0 = n, x1 = 0, y1 = 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
    const r = im.getBoundingClientRect(), k = [r.width / n, r.height / n], b = { l: r.left + x0 * k[0], t: r.top + y0 * k[1], r: r.left + x1 * k[0], b: r.top + y1 * k[1] };
    const q = document.querySelector('.sw-perch').getBoundingClientRect(), out = [];
    if (Math.abs((b.l + b.r) / 2 - (q.left + q.right) / 2) > 8 || b.t < q.top - 8 || b.b > q.bottom + 8) out.push('he is drawn at ' + [b.l, b.t, b.r, b.b].map(Math.round) + ' for a place at ' + [q.left, q.top, q.right, q.bottom].map(Math.round));
    const w = document.querySelector('.sw-home p');
    if (w) { const g = document.createRange(); g.selectNodeContents(w); for (const z of g.getClientRects()) if (z.left < b.r - 2 && z.right > b.l + 2 && z.top < b.b - 2 && z.bottom > b.t + 2) { out.push('he covers "' + w.textContent + '"'); break; } }
    return { out, home: !!w };
  });
  let home = false; const bad = new Set();
  for (let i = 0; i < 60 && !home; i++) {
    await p.waitForFunction(() => { const s = document.getElementById('gamehost').__shState; return s && (s.phase !== 'ask' || document.querySelector('.sw-perch')); }, null, { timeout: 8000 });
    if (await p.evaluate(() => document.getElementById('gamehost').__shState.phase === 'ask')) { await p.waitForTimeout(120); const r = await see(); r.out.forEach(x => bad.add(x)); home = r.home; }
    await p.evaluate(() => { const a = document.querySelector('.gm-aage'); if (a) return a.click(); const o = document.querySelector('#gamehost .sw-opt:not([disabled])'); if (o && !document.querySelector('.sw-home')) o.click(); });
    await p.waitForTimeout(160);
  }
  if (!home) throw new Error('the matching round was never reached');
  if (bad.size) throw new Error([...bad].slice(0, 3).join(' · '));
}, { vp: PHONE });

(async () => {
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
  const { chromium } = require('playwright');
  const server = await serve(), port = server.address().port, base = `http://127.0.0.1:${port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
  let pass = 0, fail = 0;
  for (const c of CHECKS) {
    if (only && c.id !== only) continue;
    const ctx = await browser.newContext({ viewport: c.vp || DESK, serviceWorkers: 'block', reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    try {
      await p.goto(base, { waitUntil: 'networkidle' });
      await skipOnboarding(p);
      await p.waitForTimeout(300);
      await c.fn({ p, ctx, base });
      if (errs.length) throw new Error('page error: ' + errs[0]);
      console.log(`  ok   ${c.id.padEnd(10)} ${c.what}`); pass++;
    } catch (e) {
      console.log(`  FAIL ${c.id.padEnd(10)} ${c.what}\n         ${String(e.message).split('\n')[0]}`); fail++;
    }
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
