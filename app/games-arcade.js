/* Bizzing India — the family boards: LUDO, with SAAP-SIDI and PACHISI inside it (games spec §4.6),
   played on the stage (docs/34).

     ludo     · Ludo — Pachisi in a British suit. The cross-and-circle race is centuries older
                than the boxed export.
     saapsidi · Saap-Sidi — began as Gyan Chaupar / Moksha Patam, where every ladder was a virtue
                and every snake a slip. The ladders have their old names back (Daya, Seva, Satya,
                Himmat, Vidya) and the snakes are gentle slips (Krodh, Jhooth, Lalach, Aalas,
                Ghamand): a slide and a smile, never a lecture. It is a choice on Ludo's start
                page; its own entry stays registered with hide:true, so an old link still opens.
     pachisi  · six cowries in place of the die, bought once in the Shop ('mode-ludo-pachisi')
                and switched on Ludo's start page (opts.skin).

   WHAT A CHILD SEES. The start page asks which board, who plays, how long and how Gattu plays; the
   engine opens on the board with the first roll waiting. The board is as big as the screen allows
   and everyone's face sits in their own corner of it. Beside it is ONE block, in the colour of the
   player whose turn it is, with their face and the die: when the phone is passed, the whole block
   changes. Pieces are the characters themselves; they hop square by square. Every legal move is
   marked on the board and one tap makes it; a lone move makes itself. A catch, a safe star, a token
   home and the last one in are four different small moments. Gattu is quick, and a tap hurries him.

   Contract (docs/32): played for fun — teaches:false, no answer() reports, and done() pays nothing.
   Everything runs on one requestAnimationFrame clock with delta time (clock(), below): it stops when
   the page is hidden, and Calm or reduced motion goes straight to where things end.

   THE DICE ARE FAIR and the same for everyone: rollDie() and throwCowries() are the only two places
   a number is drawn, and nothing about a player reaches them (check-ludo `dice`).

   Registers by PUSHING into window.IND_GAMES — this file loads after games.js and stage.js and never
   redefines the array. Plain script, no modules, no build. */

(function () {
  'use strict';

  var W = typeof window !== 'undefined' ? window : null;
  if (!W) return;
  var D = W.document || null;
  if (!W.IND_GAMES) return;                 /* games.js owns the registry */

  var INK = '#14161A', CREAM = '#FFFDF8';

  /* ==================================================================
     STYLE — injected once, scoped under .lu-. A board is a thing: it keeps its own colours by day
     and by night, and the turn block is always the player's colour, so ink on it is always ink.
     ================================================================== */
  var CSS = [
    '.lu-play{position:relative;z-index:0;flex:1 1 auto;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:12px;width:100%;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}',
    '.lu-play.side{flex-direction:row;justify-content:center;gap:24px}',
    '.lu-board{position:relative;flex:none;touch-action:manipulation}',
    '.lu-board>svg{position:absolute;left:0;top:0;display:block;width:100%;height:100%;overflow:visible}',
    '.lu-on{position:absolute;left:0;top:0;right:0;bottom:0}',

    /* a player's corner: the face, and the name under it */
    '.lu-seat{position:absolute;box-sizing:border-box;width:calc(var(--u)*2.6);height:calc(var(--u)*2.6);margin:calc(var(--u)*-1.3) 0 0 calc(var(--u)*-1.3);padding:0;border:0;border-radius:50%;background:#FFFDF8;display:grid;place-items:center;font:900 calc(var(--u)*1.5)/1 var(--display);color:#14161A;z-index:2}',
    'button.lu-seat{cursor:pointer}',
    '.lu-seat img{width:88%;height:88%;object-fit:contain;display:block;pointer-events:none}',
    '.lu-seat.now{box-shadow:0 0 0 calc(var(--u)*.16) #FFFDF8,0 0 0 calc(var(--u)*.36) #14161A}',
    '.lu-name{position:absolute;z-index:3;transform:translate(-50%,-50%);max-width:calc(var(--u)*5);padding:2px 7px 3px;box-sizing:border-box;border-radius:9px;background:#14161A;color:#FFFDF8;font:800 max(13px,calc(var(--u)*.46))/1.15 var(--body);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}',

    /* a piece: the character, standing on a disc of its colour */
    '.lu-tok{position:absolute;left:0;top:0;width:var(--tw);height:calc(var(--tw)*1.18);margin:calc(var(--tw)*-.92) 0 0 calc(var(--tw)*-.5);transform-origin:50% 88%;pointer-events:none;will-change:transform}',
    '.lu-tok .up{position:absolute;left:0;top:0;width:100%;height:100%}',
    '.lu-tok .sh{position:absolute;left:12%;bottom:0;width:76%;height:26%;border-radius:50%;background:rgba(16,18,40,.34)}',
    '.lu-tok .bs{position:absolute;left:7%;bottom:5%;width:86%;height:34%;border-radius:50%;background:var(--sc);box-shadow:0 calc(var(--tw)*.07) 0 var(--sd),0 0 0 max(1.4px,calc(var(--tw)*.045)) #14161A,0 calc(var(--tw)*.07) 0 max(1.4px,calc(var(--tw)*.045)) #14161A}',
    '.lu-tok img,.lu-tok svg.pw{position:absolute;left:3%;bottom:15%;width:94%;height:auto;aspect-ratio:1/1;object-fit:contain;display:block}',
    '.lu-tok .no{display:none}',
    '.lu-tok.live .bs{box-shadow:0 0 0 calc(var(--tw)*.09) #FFFDF8,0 0 0 calc(var(--tw)*.18) #14161A}',
    '.lu-tok.live .no{position:absolute;right:-22%;top:-8%;display:grid;place-items:center;min-width:max(20px,calc(var(--tw)*.48));height:max(20px,calc(var(--tw)*.48));padding:0 3px;box-sizing:border-box;border-radius:99px;background:#14161A;color:#FFFDF8;font:900 max(14px,calc(var(--tw)*.32))/1 var(--display)}',
    '.lu-tok.live.sel .bs{box-shadow:0 0 0 calc(var(--tw)*.09) #FFFDF8,0 0 0 calc(var(--tw)*.27) #14161A}',

    /* where a move would end, and the steps on the way */
    '.lu-dest{position:absolute;width:calc(var(--u)*1.06);height:calc(var(--u)*1.06);margin:calc(var(--u)*-.53) 0 0 calc(var(--u)*-.53);box-sizing:border-box;border-radius:50%;border:max(2.5px,calc(var(--u)*.11)) solid #14161A;background:var(--sc);display:grid;place-items:center;color:#14161A;font:900 max(13px,calc(var(--u)*.56))/1 var(--display);z-index:4;pointer-events:none}',
    '.lu-dest svg{width:72%;height:72%;display:block}',
    '.lu-dest.sel{border-width:max(3.5px,calc(var(--u)*.17));z-index:5}',
    '.lu-dot{position:absolute;width:calc(var(--u)*.26);height:calc(var(--u)*.26);margin:calc(var(--u)*-.13) 0 0 calc(var(--u)*-.13);border-radius:50%;background:#14161A;z-index:3;pointer-events:none}',

    /* moments */
    '.lu-pop{position:absolute;z-index:900;padding:6px 13px 7px;border-radius:14px;background:#14161A;color:#FFFDF8;font:900 max(17px,calc(var(--u)*.68))/1.05 var(--display);letter-spacing:-.02em;white-space:nowrap;pointer-events:none}',
    '.lu-fx{position:absolute;z-index:850;pointer-events:none}.lu-fx svg{display:block;width:100%;height:100%;overflow:visible}',
    '.lu-hand{position:absolute;z-index:950;width:58px;height:58px;margin:0;pointer-events:none}',

    /* the turn: one block, the player\'s own colour */
    '.lu-turn{position:relative;flex:none;box-sizing:border-box;display:grid;border-radius:24px;background:var(--sc);color:#14161A;box-shadow:0 6px 0 var(--edge);transition:background-color .16s}',
    '.lu-turn .lu-who{display:flex;align-items:center;gap:12px;min-width:0}',
    '.lu-face{flex:none;width:var(--fc);height:var(--fc);border-radius:50%;background:#FFFDF8;display:grid;place-items:center;overflow:hidden;font:900 calc(var(--fc)*.5)/1 var(--display);color:#14161A}',
    '.lu-face img{width:88%;height:88%;object-fit:contain;display:block}',
    '.lu-words{min-width:0}',
    '.lu-feed{margin:0;font:900 var(--fz)/1.04 var(--display);letter-spacing:-.03em;color:#14161A;text-wrap:balance}.lu-feed.long{font-size:calc(var(--fz)*.74);line-height:1.12;letter-spacing:-.02em}',
    '.lu-sub{margin:4px 0 0;font:700 16px/1.28 var(--body);color:#14161A;text-wrap:balance}.lu-sub:empty{display:none}',
    '.lu-dbox{display:grid;place-items:center}.lu-turn.pane .lu-dbox{width:100%;height:100%;border-radius:20px;background:rgba(20,22,26,.13);overflow:hidden}',
    '.lu-turn.strip{grid-template-columns:minmax(0,1fr) auto;align-content:center;align-items:center;gap:10px 16px;padding:12px 16px}',
    '.lu-turn.strip .lu-choices{grid-column:1/3}.lu-turn.strip .arc-die:not(.lu-cow){margin:0 calc(var(--d)*.16) 0 calc(var(--d)*.1)}',
    /* cowries on a short block: the ? shares the row of the throws */
    '.lu-turn.strip.pc{grid-template-columns:44px minmax(0,1fr) auto}.lu-turn.strip.pc .lu-who{grid-column:1/3}.lu-turn.strip.pc .lu-cowline{grid-column:2/4;grid-row:2}.lu-turn.strip.pc .lu-about{position:static;grid-column:1;grid-row:2}.lu-turn.strip.pc .lu-choices{grid-column:1/4}',
    '.lu-turn.pane{grid-template-rows:auto minmax(0,1fr) auto;align-items:center;justify-items:center;padding:18px;gap:8px}',
    '.lu-turn.pane .lu-who{width:100%;min-height:76px}.lu-turn.pane .lu-choices{width:100%}',
    '.lu-turn.tall .lu-who{flex-direction:column;text-align:center;gap:16px}',
    '.lu-about{position:absolute;right:10px;top:10px;width:44px;height:44px;border:0;border-radius:50%;background:rgba(20,22,26,.14);color:#14161A;font:900 20px/1 var(--display);cursor:pointer}',
    '.lu-turn.pane:not(.tall) .lu-who{box-sizing:border-box;padding-right:40px}.lu-turn.strip .lu-about{right:auto;top:auto;left:10px;bottom:8px}',
    '.lu-turn.choose .lu-about,.lu-turn.bot .lu-about{display:none}',

    /* the choices, named */
    '.lu-choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.lu-choices:empty{display:none}',
    '.lu-choices[data-n="3"].row,.lu-choices[data-n="4"].row{grid-template-columns:repeat(4,minmax(0,1fr))}.lu-choices[data-n="3"].row{grid-template-columns:repeat(3,minmax(0,1fr))}',
    '.lu-turn.tall .lu-choices{grid-template-columns:minmax(0,1fr)}',
    '.lu-choice{display:flex;align-items:center;gap:9px;min-height:48px;min-width:0;padding:5px 10px 5px 7px;border:0;border-radius:16px;background:#FFFDF8;color:#14161A;font:800 15px/1.12 var(--body);text-align:left;cursor:pointer;box-shadow:0 4px 0 rgba(20,22,26,.24)}',
    '.lu-choice i{flex:none;font:900 17px/1 var(--display);width:30px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--sc)}',
    '.lu-choice.sel{box-shadow:0 0 0 4px #14161A}.lu-choice:active{transform:translateY(3px)}',
    '.lu-turn.tall .lu-choice{min-height:58px;font-size:18px}',

    /* the die: a real cube, shaded by where its faces point */
    '.arc-die{position:relative;display:block;width:var(--d);height:var(--d);padding:0;border:0;background:none;cursor:pointer;perspective:calc(var(--d)*4.5);touch-action:manipulation;border-radius:22%}',
    '.arc-die:disabled{cursor:default}',
    '.arc-die:focus-visible,.lu-choice:focus-visible,.lu-about:focus-visible,.lu-seat:focus-visible{outline:4px solid #14161A;outline-offset:4px}',
    '.lu-ds{position:absolute;left:-10%;bottom:-20%;width:120%;height:34%;border-radius:50%;background:rgba(20,22,26,.26)}',
    '.lu-cube,.lu-cube div{position:absolute;left:0;top:0;width:100%;height:100%;transform-style:preserve-3d}',
    '.lu-cube .f{border-radius:15%;backface-visibility:hidden;-webkit-backface-visibility:hidden;background:#FFFDF8}',
    '.lu-cube .in{left:6%;top:6%;width:88%;height:88%;border-radius:0;background:#D8CBAA}',
    '.lu-cube .f b{position:absolute;width:21%;height:21%;margin:-10.5% 0 0 -10.5%;border-radius:50%;background:#14161A}.lu-cube .f1 b{width:32%;height:32%;margin:-16% 0 0 -16%;background:#D7263D}',

    /* the cowries: six shells, thrown together */
    '.lu-cow{width:auto;height:auto;perspective:none;display:grid;grid-template-columns:repeat(3,var(--c));gap:calc(var(--c)*.16) calc(var(--c)*.26);padding:6px;border-radius:20px}',
    '.lu-cw{display:block;width:var(--c);height:calc(var(--c)*1.24);overflow:visible;will-change:transform}',
    '.lu-cowline{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;width:100%;margin:0;padding:0;list-style:none}',
    '.lu-turn.strip .lu-cowline{grid-column:1/3}.lu-turn.choose .lu-cowline{display:none}',
    '.lu-cowline li{padding:4px 0 5px;border-radius:11px;background:rgba(20,22,26,.13);text-align:center;font:600 13px/1.1 var(--body);color:#14161A}.lu-cowline b{display:block;font:900 17px/1.05 var(--display)}.lu-cowline li.on{background:#14161A;color:#FFFDF8}',

    /* about the game (the ? on the block) */
    '.lu-cowtab{table-layout:fixed;border-collapse:separate;border-spacing:3px;width:100%;margin:10px 0 4px;font:700 15px/1.2 var(--body)}.lu-cowtab caption{font:600 15px/1.35 var(--body);text-align:left;color:var(--text2)}',
    '.lu-cowtab th{width:58px;font:700 13px/1.15 var(--body);text-align:left;color:var(--muted)}.lu-cowtab td{text-align:center;padding:6px 1px;border-radius:9px;background:var(--card2)}.lu-cowtab td.g{background:var(--k1);color:#14161A}',
    '.gx-card .lu-p{margin:0 0 9px;font:500 16px/1.42 var(--body);color:var(--text2)}.gx-card .lu-src{margin:8px 0 0;font:500 14px/1.4 var(--body);color:var(--muted)}',
    '.lu-pick .gx-opt{flex-direction:row;align-items:center;justify-content:flex-start;gap:10px}.lu-pick .gx-opt img{width:44px;height:44px;object-fit:contain}.lu-pick .gx-opt i{flex:none;width:36px;height:36px;border-radius:50%}',

    /* Saap-Sidi */
    '.ss-num{font:900 3.9px var(--display,sans-serif);fill:#7A5410;stroke-width:1.3;stroke-linejoin:round;paint-order:stroke}.ss-lab{display:none}.lu-board.big .ss-lab{display:block}.ss-lab text{font:800 2.7px var(--body,sans-serif);fill:#FFFDF8}',
    '.lu-cell{position:absolute;width:9.26%;height:9.26%;margin:-4.63% 0 0 -4.63%;box-sizing:border-box;border-radius:14%;z-index:3;pointer-events:none}.lu-cell[hidden]{display:none}',
    '.lu-cursor{border:4px solid #14161A}.lu-target{background:rgba(139,224,78,.72);box-shadow:0 0 0 4px #14161A}',
    '@media (prefers-reduced-motion:reduce){.lu-turn{transition:none}}'
  ].join('\n');

  function injectCSS() {
    if (!D || D.getElementById('arc-css')) return;
    var s = D.createElement('style'); s.id = 'arc-css'; s.textContent = CSS;
    (D.head || D.documentElement).appendChild(s);
  }

  /* ==================================================================
     SMALL HELPERS
     ================================================================== */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function reducedMotion() { try { return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function finePointer() { try { return !!W.matchMedia('(pointer:fine)').matches; } catch (e) { return false; } }
  function focusSoft(el) { if (el && el.focus) { try { el.focus({ preventScroll: true }); } catch (e) {} } }
  function r2(n) { return Math.round(n * 100) / 100; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function profile() { try { return (W.BI && W.BI.S) || {}; } catch (e) { return {}; } }
  function playerName() { var n = profile().name; return typeof n === 'string' && n.trim() ? n.trim() : 'You'; }
  function artSrc(id) { try { return (W.IND_ART_SRC && W.IND_ART_SRC(id)) || ''; } catch (e) { return ''; } }
  /* THE TWO DRAWS. Nothing about who is playing, or how the game stands, is passed in. */
  function rollDie() { return 1 + Math.floor(Math.random() * 6); }

  /* ONE CLOCK. Every wait and every movement is on requestAnimationFrame with real elapsed time.
     Hidden, it stops where it is; `rate` is how a tap hurries Gattu; `hold` waits behind a sheet. */
  function clock() {
    var t = 0, last = 0, raf = 0, jobs = [], anims = [], dead = false, held = false;
    var C = { rate: 1 };
    function need() { if (!raf && !dead && !held && !D.hidden && (jobs.length || anims.length)) raf = W.requestAnimationFrame(tick); }
    function tick(ts) {
      raf = 0; if (dead || held || D.hidden) { last = 0; return; }
      t += (last ? Math.min(80, ts - last) : 16) * C.rate; last = ts;
      anims.slice().forEach(function (a) {
        if (dead || a.over) return;
        var k = Math.min(1, (t - a.t0) / a.ms); a.f(k);
        if (k >= 1) { a.over = true; anims.splice(anims.indexOf(a), 1); if (a.then) a.then(); }
      });
      var due = jobs.filter(function (j) { return j.at <= t; });
      if (due.length) { jobs = jobs.filter(function (j) { return j.at > t; }); due.forEach(function (j) { if (!dead) j.fn(); }); }
      if (jobs.length || anims.length) need(); else last = 0;
    }
    function vis() { if (D.hidden) { if (raf) W.cancelAnimationFrame(raf); raf = 0; last = 0; } else need(); }
    D.addEventListener('visibilitychange', vis);
    C.later = function (fn, ms) { if (!dead) { jobs.push({ at: t + ms, fn: fn }); need(); } };
    C.anim = function (ms, f, then) { if (dead) return; if (!(ms > 0)) { f(1); if (then) then(); return; } anims.push({ t0: t, ms: ms, f: f, then: then }); need(); };
    C.hold = function (v) { held = v; if (v) { if (raf) W.cancelAnimationFrame(raf); raf = 0; last = 0; } else need(); };
    C.kill = function () { dead = true; if (raf) W.cancelAnimationFrame(raf); raf = 0; jobs = []; anims = []; D.removeEventListener('visibilitychange', vis); };
    return C;
  }

  /* every sound through the one path (sfx.js): its own kind if it ever grows one, else the nearest */
  var LU_SFX = { die: 'tap', land: 'sab-build', step: 'tap', star: 'sab-learn', capture: 'medal', home: 'win', ladder: 'unlock', snake: 'sab-peace', out: 'sab-grow' };
  function sfx(kind) {
    var S = W.IND_SFX; if (!S || !S.play) return;
    var K = S.KINDS || [], k = K.indexOf(kind) >= 0 ? kind : K.indexOf(LU_SFX[kind]) >= 0 ? LU_SFX[kind] : 'tap';
    try { S.play(k); } catch (e) {}
  }
  function sayAloud(text) {
    try {
      if (W.IND_SFX_MUTED && W.IND_SFX_MUTED()) return;
      if (!W.speechSynthesis || !W.SpeechSynthesisUtterance) return;
      W.speechSynthesis.cancel();
      var u = new W.SpeechSynthesisUtterance(text); u.lang = 'en-IN'; u.rate = 0.92;
      W.speechSynthesis.speak(u);
    } catch (e) {}
  }

  /* drawn once, used everywhere */
  function petalFlower(n, R, w, fill, core) {
    var s = '', i;
    for (i = 0; i < n; i++) s += '<ellipse cx="0" cy="' + r2(-R * 0.6) + '" rx="' + r2(w) + '" ry="' + r2(R * 0.42) + '" fill="' + fill + '" transform="rotate(' + r2(i * 360 / n) + ')"/>';
    return s + (core ? '<circle r="' + r2(R * 0.36) + '" fill="' + core + '"/>' : '');
  }
  function marigold(R) { return petalFlower(12, R, R * 0.2, '#FF9F2E') + petalFlower(9, R * 0.68, R * 0.17, '#FFC233', '#D7263D'); }
  function star5(cx, cy, R) {
    var d = '', i;
    for (i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * 0.46 : R; d += (i ? 'L' : 'M') + r2(cx + Math.cos(a) * r) + ' ' + r2(cy + Math.sin(a) * r); }
    return d + 'Z';
  }
  var HAND = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M25 6c3.4 0 6 2.6 6 6v17l15 3.4c4.6 1 7.6 5.2 7 9.8l-1.7 11c-.7 4.2-4.3 7.3-8.6 7.3H30.5c-3 0-5.8-1.5-7.4-4L11.4 38.3c-1.8-2.7-1-6.3 1.7-8 2.3-1.5 5.3-1.1 7.200.8L19 12c0-3.4 2.6-6 6-6z" fill="#FFFDF8" stroke="#14161A" stroke-width="4" stroke-linejoin="round"/></svg>';

  /* ==================================================================
     PACHISI — the cowrie throw (games spec §4.6.5): bought at its printed price in the Shop, switched
     on Ludo's start page, played for fun like the rest. Cowries are luck, and luck is never a reward.

     THE RULE IS SOURCED, NOT REMEMBERED (docs/05 §6). Six cowrie shells are thrown and the shells that
     land mouth up are counted; the count is looked up in the table below. 6, 10 and 25 are "graces": a
     grace may bring a token out of the yard, and the thrower throws again. The table and the grace are
     as the sources give them; the sources also say the number of shells (five, six or seven) and the
     counts differ across India, which the game's own "?" says too. What is NOT claimed: the board is
     Ludo's cross, not the cloth Pachisi board, and here a throw bigger than the steps left still takes
     a token home — the cowries cannot make a 1, so the exact-number rule would strand a token one step
     short. Both are said behind the "?".

     Read through web search results on 9 Oct 2026 (the pages agree with each other; Culin's 1898
     catalogue could not be opened from here).
     ================================================================== */
  var PACHISI = {
    id: 'ludo.pachisi.cowries',
    badge: 'aaj',                      /* how the game is played: a rule, as it is told */
    shells: 6,
    /* mouths up → the move */
    throws: { 0: 25, 1: 10, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6 },
    grace: [6, 10, 25],
    name: 'Pachisi',
    meaning: 'from pachis, twenty-five — the highest throw',
    where: 'India and the wider subcontinent, under many names — pachisi, chaupar, chausar',
    varies: 'Five, six or seven cowries, and what each throw counts, differ from place to place and family to family.',
    sources: [
      { type: 'institution', short: 'Penn Museum, Expedition (1964)', ref: 'Penn Museum, Expedition Magazine (1964), “The Indian Games of Pachisi, Chaupar, and Chausar”: played with cowries — five, six or seven — and named from pachis, twenty-five',
        url: 'https://www.penn.museum/sites/expedition/the-indian-games-of-pachisi-chaupar-and-chausar/' },
      { type: 'secondary', short: 'F. W. Pritchett, Columbia University', ref: 'Frances W. Pritchett, Columbia University, glossary entry “pachisi”: the six-cowrie throws (none up 25, one up 10, two to six up count as they fall; 25, 10 and 6 throw again), and that the game differs across India',
        url: 'https://www.columbia.edu/itc/mealac/pritchett/00glossarydata/terms/pachisi/pachisi.html' },
      { type: 'secondary', short: 'Masters Traditional Games', ref: 'Masters Traditional Games, “The Rules of Pachisi & Chaupur”: the six-cowrie table, with 6, 10 and 25 as graces',
        url: 'https://www.mastersofgames.com/rules/pachisi-rules.htm' },
      { type: 'secondary', short: 'Wikipedia, “Pachisi”', ref: 'Wikipedia, “Pachisi”: the same table; a grace brings a piece in and the turn repeats',
        url: 'https://en.wikipedia.org/wiki/Pachisi' }
    ],
    age_gate: 4,
    checked: '2026-10-09'
  };
  /* each shell falls mouth up or mouth down at even odds here (a real shell need not) */
  function throwCowries() {
    var f = [], up = 0, i;
    for (i = 0; i < PACHISI.shells; i++) { f.push(Math.random() < 0.5); if (f[i]) up++; }
    return { faces: f, up: up, value: PACHISI.throws[up], grace: PACHISI.grace.indexOf(PACHISI.throws[up]) >= 0 };
  }
  function upWords(n) { return (n === 0 ? 'none' : String(n)) + (n === 1 ? ' mouth up' : ' mouths up'); }
  /* one cowrie, drawn: mouth up shows the toothed slit; mouth down shows the humped back */
  function cowrieHTML(up) {
    return up
      ? '<ellipse cx="10" cy="14" rx="9" ry="11.6" fill="#8A5A24"/><ellipse cx="10" cy="12.6" rx="9" ry="11.4" fill="#F6ECD4"/><path d="M10 3.6q-2 9 0 18" fill="none" stroke="#3A2410" stroke-width="2.6" stroke-linecap="round"/><path d="M6.6 6.6h1.7M6.1 9.9h1.9M6 13.2h1.9M6.1 16.5h1.9M6.6 19.6h1.7M11.5 6.6h1.7M11.7 9.9h1.9M11.7 13.2h1.9M11.7 16.5h1.9M11.5 19.6h1.7" stroke="#8A5A24" stroke-width="1.1" stroke-linecap="round"/>'
      : '<ellipse cx="10" cy="14" rx="9" ry="11.6" fill="#6E4418"/><ellipse cx="10" cy="12.6" rx="9" ry="11.4" fill="#D99B4E"/><ellipse cx="8" cy="9.6" rx="3.6" ry="5" fill="#F2CE93"/><circle cx="13" cy="17" r="1.5" fill="#A66A28"/><circle cx="9.6" cy="19.4" r="1.1" fill="#A66A28"/>';
  }
  function cowriesHTML(faces) {
    var s = '', i, up;
    for (i = 0; i < PACHISI.shells; i++) { up = faces ? faces[i] : i % 2 === 0; s += '<svg class="lu-cw" data-up="' + (up ? 1 : 0) + '" viewBox="0 0 20 26" aria-hidden="true">' + cowrieHTML(up) + '</svg>'; }
    return s;
  }
  function cowLineHTML(up) {
    return [0, 1, 2, 3, 4, 5, 6].map(function (n) { return '<li' + (n === up ? ' class="on"' : '') + '>' + (n === 0 ? 'none' : n + ' up') + '<b>' + PACHISI.throws[n] + '</b></li>'; }).join('');
  }
  /* the throw table, whole, behind the "?" */
  function cowTableHTML() {
    var order = [0, 1, 2, 3, 4, 5, 6];
    return '<table class="lu-cowtab"><caption>Six cowries: count the ones that land mouth up</caption>' +
      '<tr><th scope="row">Mouths up</th>' + order.map(function (n) { return '<td>' + (n === 0 ? 'none' : n) + '</td>'; }).join('') + '</tr>' +
      '<tr><th scope="row">Move</th>' + order.map(function (n) {
        var v = PACHISI.throws[n], g = PACHISI.grace.indexOf(v) >= 0;
        return '<td' + (g ? ' class="g"' : '') + '>' + v + '</td>'; }).join('') + '</tr></table>';
  }

  /* ==================================================================
     SAAP-SIDI  (Gyan Chaupar / Moksha Patam)

     In Gyan Chaupar every ladder was a named virtue and every snake a named slip, and the point was
     that the two were teachable. We keep the names and the gentleness.
     ================================================================== */
  /* Ladders: foot → top, each a virtue with a one-line meaning. */
  var SS_LADDERS = [
    { foot: 4,  top: 25, name: 'Daya',   gloss: 'kindness — a hand held out lifts you with it' },
    { foot: 13, top: 46, name: 'Seva',   gloss: 'helping — pitch in and up you go' },
    { foot: 33, top: 68, name: 'Satya',  gloss: 'the truth — it stands steady, like a ladder' },
    { foot: 50, top: 91, name: 'Himmat', gloss: 'courage — one brave step climbs a long way' },
    { foot: 62, top: 81, name: 'Vidya',  gloss: 'learning — every new thing you learn lifts you' }
  ];
  /* Snakes: head → tail, each a slip. Said with a grin — no scolding, ever. Each wears its own colours. */
  var SS_SNAKES = [
    { head: 27, tail: 9,  name: 'Krodh',   gloss: 'a stomp of temper — deep breath, little slide, on we go',       body: '#FF6A4D', dark: '#9C2C16', belly: '#FFC9A8' },
    { head: 43, tail: 18, name: 'Jhooth',  gloss: 'a fib — it slips you back a bit, no harm done',                  body: '#1FB5A6', dark: '#0C5F57', belly: '#B8F2E8' },
    { head: 56, tail: 37, name: 'Lalach',  gloss: 'grabbing more — and dropping the lot, wheee',                    body: '#8BC53F', dark: '#466B12', belly: '#E4F7BE' },
    { head: 75, tail: 32, name: 'Aalas',   gloss: 'couldn’t be bothered — the board slid for you instead',          body: '#5C7DF0', dark: '#26398F', belly: '#CDD8FF' },
    { head: 96, tail: 65, name: 'Ghamand', gloss: 'showing off — it wobbles the ladder, down and onward',           body: '#C864D9', dark: '#6F2480', belly: '#F3CCF9' }
  ];
  /* Square 1 sits bottom-left; each row runs back the other way, so 100 lands top-left. */
  function ssRC(sq) {
    var i = sq - 1, br = Math.floor(i / 10), c = i % 10;
    if (br % 2 === 1) c = 9 - c;
    return { row: 9 - br, col: c };
  }
  /* centre of a square in board units: 10-unit cells inside a 4-unit frame, viewBox 0 0 108 108 */
  function ssXYu(sq) { var rc = ssRC(sq); return { x: 4 + (rc.col + 0.5) * 10, y: 4 + (rc.row + 0.5) * 10 }; }

  /* a ladder: two gold rails that close as they climb, a rung every step, one dark outline under all */
  function ssLadderSVG(l) {
    var A = ssXYu(l.foot), B = ssXYu(l.top), dx = B.x - A.x, dy = B.y - A.y, L = Math.sqrt(dx * dx + dy * dy), nx = -dy / L, ny = dx / L;
    var g0 = 2.5, g1 = 1.8, n = ssRungs(l), i, t, c, h, rail = '', rung = '';
    [1, -1].forEach(function (s) { rail += 'M' + r2(A.x + nx * g0 * s) + ' ' + r2(A.y + ny * g0 * s) + 'L' + r2(B.x + nx * g1 * s) + ' ' + r2(B.y + ny * g1 * s); });
    for (i = 1; i < n; i++) { t = i / n; c = [A.x + dx * t, A.y + dy * t]; h = lerp(g0, g1, t); rung += 'M' + r2(c[0] + nx * h) + ' ' + r2(c[1] + ny * h) + 'L' + r2(c[0] - nx * h) + ' ' + r2(c[1] - ny * h); }
    return '<g class="ss-lad" data-n="' + l.name + '" fill="none" stroke-linecap="round"><path d="' + rail + rung + '" stroke="rgba(40,24,6,.2)" stroke-width="2.4" transform="translate(.7 1)"/>' +
      '<path d="' + rung + '" stroke="#7A3E0C" stroke-width="1.9"/><path d="' + rail + '" stroke="#7A3E0C" stroke-width="2.4"/>' +
      '<path d="' + rung + '" stroke="#FFD257" stroke-width="1"/><path d="' + rail + '" stroke="#FFB01F" stroke-width="1.4"/></g>';
  }
  function ssRungs(l) { var A = ssXYu(l.foot), B = ssXYu(l.top); return Math.max(4, Math.round(Math.sqrt(Math.pow(B.x - A.x, 2) + Math.pow(B.y - A.y, 2)) / 5)); }
  /* a snake's back, sampled head → tail: the drawing and the slide use the same points */
  function ssSpine(sn) {
    if (sn.pts) return sn.pts;
    var A = ssXYu(sn.head), B = ssXYu(sn.tail), dx = B.x - A.x, dy = B.y - A.y, L = Math.sqrt(dx * dx + dy * dy), nx = -dy / L, ny = dx / L;
    var waves = Math.max(1, Math.round(L / 23)), amp = Math.max(3.4, Math.min(6.6, L * 0.13)), ph = SS_SNAKES.indexOf(sn) % 2 ? Math.PI : 0, i, t, w, p = [];
    for (i = 0; i <= 56; i++) { t = i / 56; w = Math.sin(t * Math.PI * 2 * waves + ph) * amp * Math.min(1, Math.sin(Math.PI * t) * 1.5); p.push([A.x + dx * t + nx * w, A.y + dy * t + ny * w]); }
    return (sn.pts = p);
  }
  function ssSnakeSVG(sn) {
    var p = ssSpine(sn), N = p.length - 1;
    function tan(i) { var a = p[Math.max(0, i - 1)], b = p[Math.min(N, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.sqrt(x * x + y * y) || 1; return [x / l, y / l]; }
    function wide(i) { var t = i / N; return t < 0.08 ? 2.5 : 2.5 * Math.pow(1 - (t - 0.08) / 0.92, 0.62) + 0.35; }
    function body(f, add) {
      var L = [], R = [], i, t, w;
      for (i = 0; i <= N; i++) { t = tan(i); w = wide(i) * f + add; L.push(r2(p[i][0] - t[1] * w) + ' ' + r2(p[i][1] + t[0] * w)); R.unshift(r2(p[i][0] + t[1] * w) + ' ' + r2(p[i][1] - t[0] * w)); }
      return 'M' + L.concat(R).join('L') + 'Z';
    }
    var bands = '', i, t, w, h = tan(0), hx = p[0][0], hy = p[0][1], a = Math.atan2(-h[1], -h[0]) * 180 / Math.PI;
    for (i = 5; i < N - 4; i += 4) { t = tan(i); w = wide(i) * 0.86; bands += 'M' + r2(p[i][0] - t[1] * w) + ' ' + r2(p[i][1] + t[0] * w) + 'Q' + r2(p[i][0] + t[0] * w) + ' ' + r2(p[i][1] + t[1] * w) + ' ' + r2(p[i][0] + t[1] * w) + ' ' + r2(p[i][1] - t[0] * w); }
    return '<g class="ss-snk" data-n="' + sn.name + '"><path d="' + body(1, 0.55) + '" fill="rgba(40,24,6,.2)" transform="translate(.7 1)"/><path d="' + body(1, 0.6) + '" fill="' + sn.dark + '"/><path d="' + body(1, 0) + '" fill="' + sn.body + '"/>' +
      '<path d="' + bands + '" fill="none" stroke="' + sn.belly + '" stroke-width="1.05" stroke-linecap="round"/>' +
      '<g transform="translate(' + r2(hx) + ' ' + r2(hy) + ') rotate(' + r2(a) + ')"><path d="M4 0h3.2m0 0l1.5-1m-1.5 1l1.5 1" stroke="#D7263D" stroke-width=".7" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx=".7" rx="4.6" ry="3.5" fill="' + sn.body + '" stroke="' + sn.dark + '" stroke-width=".65"/><circle cx="1.5" cy="-1.75" r="1.35" fill="#FFFDF8"/><circle cx="1.5" cy="1.75" r="1.35" fill="#FFFDF8"/><circle cx="1.9" cy="-1.7" r=".68" fill="#14161A"/><circle cx="1.9" cy="1.7" r=".68" fill="#14161A"/></g></g>';
  }
  function ssLabelSVG(sq, text, col) {
    var c = ssXYu(sq), w = text.length * 1.55 + 2.8, x = Math.max(4.4 + w / 2, Math.min(103.6 - w / 2, c.x));
    return '<g class="ss-lab"><rect x="' + r2(x - w / 2) + '" y="' + r2(c.y + 1.7) + '" width="' + r2(w) + '" height="3.7" rx="1.5" fill="' + col + '"/><text x="' + r2(x) + '" y="' + r2(c.y + 4.45) + '" text-anchor="middle">' + esc(text) + '</text></g>';
  }
  /* the diya on square 100 — the little lamp the whole climb is for; its flame grows when someone arrives */
  var SS_DIYA = '<g transform="translate(9.6 10.4)"><g class="ss-flame"><path d="M0-6.2C2.4-3.4 2.5-1 0 .2-2.5-1-2.4-3.4 0-6.2Z" fill="#F0592B"/><path d="M0-3.6C1.2-2.1 1.2-.7 0 .1-1.2-.7-1.2-2.1 0-3.6Z" fill="#FFF3C4"/></g>' +
    '<path d="M-4.400.2Q0 1.6 4.400.2 3.6 3.4 0 3.4-3.6 3.4-4.400.2Z" fill="#B3411E" stroke="#5E1C0A" stroke-width=".5" stroke-linejoin="round"/></g>';
  function ssBoardSVG() {
    var s = '<svg viewBox="0 0 108 108" role="img" aria-label="Saap-Sidi: one hundred squares, five ladders named for virtues, five snakes named for slips">', i, k, x, y, sq, lad = {}, snk = {}, nums = '';
    s += '<rect y="2.2" width="108" height="107.4" rx="6" fill="#10163A"/><rect width="108" height="108" rx="6" fill="#1B2452"/>';
    SS_LADDERS.forEach(function (l) { lad[l.foot] = 1; }); SS_SNAKES.forEach(function (n) { snk[n.head] = 1; });
    for (sq = 1; sq <= 100; sq++) {
      k = ssRC(sq); x = 4 + k.col * 10; y = 4 + k.row * 10;
      s += '<rect x="' + (x + 0.25) + '" y="' + (y + 0.25) + '" width="9.5" height="9.5" rx="1.3" fill="' + (sq === 100 ? '#FFC233' : lad[sq] ? '#BDF08F' : snk[sq] ? '#FFC4BA' : (k.row + k.col) % 2 ? '#FFE6A8' : '#FFFDF8') + '"/>';
      if (sq === 100) s += SS_DIYA; else if (snk[sq]) s += num(sq, ''); else nums += num(sq, sq === 100 ? '' : lad[sq] ? '#BDF08F' : (k.row + k.col) % 2 ? '#FFE6A8' : '#FFFDF8');
    }
    /* a number stays readable where a ladder or a snake crosses it: a halo of its own square */
    function num(n, halo) { var c = ssRC(n); return '<text class="ss-num" x="' + (4 + c.col * 10 + 1.1) + '" y="' + (4 + c.row * 10 + 4.1) + '"' + (halo ? ' stroke="' + halo + '"' : '') + '>' + n + '</text>'; }
    for (i = 0; i < SS_LADDERS.length; i++) s += ssLadderSVG(SS_LADDERS[i]);
    for (i = 0; i < SS_SNAKES.length; i++) s += ssSnakeSVG(SS_SNAKES[i]);
    s += nums;
    SS_LADDERS.forEach(function (l) { s += ssLabelSVG(l.foot, l.name, '#1E6B34'); });
    SS_SNAKES.forEach(function (n) { s += ssLabelSVG(n.head, n.name, n.dark); });
    return s + '</svg>';
  }

  /* ==================================================================
     LUDO — the board and its rules

       · three lengths: Jaldi (2 tokens, one already out), Classic (4), Lambi (4, the full rules: a
         catch or a token home rolls again, a third six is lost)
       · real choices: when more than one token can move, every destination is marked on the board and
         named beside it — safe star, captures Gattu, next to Gattu — risky, reaches home. When exactly
         one move is legal it makes itself: no dead taps.
       · 2 to 4 seats, family or Gattu. Gattu plays at three tiers, deterministically: Naya moves his
         furthest token, Saathi captures and hides on stars, Ustaad weighs risk. "Your pace" moves him
         up a tier after two games running won by the family and down after two lost.
     ================================================================== */
  var LU_COL = [                 /* by corner: top-left, top-right, bottom-right, bottom-left */
    { id: 'green',  name: 'Green',  hex: '#3DBE6B', dark: '#1B6E3B', soft: '#CDF3D9' },
    { id: 'yellow', name: 'Yellow', hex: '#FFC233', dark: '#9A6A00', soft: '#FFEDBD' },
    { id: 'blue',   name: 'Blue',   hex: '#4A80FF', dark: '#1F48AD', soft: '#D3E0FF' },
    { id: 'red',    name: 'Red',    hex: '#FF5F52', dark: '#A8261C', soft: '#FFD9D4' }
  ];
  /* the classic 52-cell ring, clockwise from (0,6) */
  var L_RING = (function () {
    var r = [], i;
    for (i = 0; i < 6; i++) r.push([i, 6]);
    for (i = 5; i >= 0; i--) r.push([6, i]);
    r.push([7, 0]);
    for (i = 0; i < 6; i++) r.push([8, i]);
    for (i = 9; i < 15; i++) r.push([i, 6]);
    r.push([14, 7]);
    for (i = 14; i >= 9; i--) r.push([i, 8]);
    for (i = 9; i < 15; i++) r.push([8, i]);
    r.push([7, 14]);
    for (i = 14; i >= 9; i--) r.push([6, i]);
    for (i = 5; i >= 0; i--) r.push([i, 8]);
    r.push([0, 7]);
    return r;
  })();
  var LU_START = [1, 14, 27, 40];
  var LU_SAFE = { 1: 1, 9: 1, 14: 1, 22: 1, 27: 1, 35: 1, 40: 1, 48: 1 };
  var LU_HOMECOL = [
    [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
    [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
    [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
    [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]]
  ];
  var LU_Q0 = [[0, 0], [9, 0], [9, 9], [0, 9]];
  var LU_HOME_AT = [[6.62, 7.5, 0, 1], [7.5, 6.62, 1, 0], [8.38, 7.5, 0, 1], [7.5, 8.38, 1, 0]];
  var L_HOME_P = 56;
  var LU_LEN = {
    jaldi:   { name: 'Jaldi', n: 2, out1: true, exact: false, bonus: false, rule: 'Two tokens each, one already out. Any big enough roll takes a token home.' },
    classic: { name: 'Classic', n: 4, out1: false, exact: true, bonus: false, rule: 'Four tokens each. The last step home needs the exact number.' },
    lambi:   { name: 'Lambi', n: 4, out1: false, exact: true, bonus: true, rule: 'The full rules: a capture or a token home rolls again, and a third six is lost.' }
  };
  var LU_TIERS = [
    { id: 'naya', name: 'Naya', how: 'moves his front token' },
    { id: 'saathi', name: 'Saathi', how: 'captures, and hides on stars' },
    { id: 'ustaad', name: 'Ustaad', how: 'weighs every risk' }
  ];
  /* the faces a grown-up or a friend may pick: the Panchatantra's animals, which the piece rule lets
     ride on a board (a sacred figure or a real person never does) */
  var LU_FACES = [['pt_tortoise', 'Tortoise'], ['pt_monkey', 'Monkey'], ['pt_crow', 'Crow'], ['pt_mouse', 'Mouse'], ['pt_rabbit', 'Rabbit'], ['pt_jackal', 'Jackal'], ['pt_bull', 'Bull'], ['pt_lion', 'Lion']];
  var LU_KEY = 'india.ludo.v1';
  var BX = 0.45, BW = 15.9;            /* the slab round the 15 × 15 cells */

  function luRidx(q, p) { return (LU_START[q] + p) % 52; }
  function luYardXY(q, ti, n) {
    var o = LU_Q0[q];
    if (n === 2) return { x: o[0] + (ti ? 4.2 : 1.8), y: o[1] + 4.95 };
    return { x: o[0] + (ti % 2 ? 5 : 1), y: o[1] + (ti < 2 ? 1.25 : 4.95) };
  }
  function luXY(q, ti, p, n) {
    if (p < 0) return luYardXY(q, ti, n);
    if (p <= 50) { var c = L_RING[luRidx(q, p)]; return { x: c[0] + 0.5, y: c[1] + 0.5 }; }
    if (p < L_HOME_P) { var h = LU_HOMECOL[q][p - 51]; return { x: h[0] + 0.5, y: h[1] + 0.5 }; }
    var a = LU_HOME_AT[q], off = (ti - ((n || 4) - 1) / 2) * 0.62;
    return { x: a[0] + off * a[2], y: a[1] + off * a[3] };
  }
  function luBoardSVG(seats, cloth) {
    var used = {}, i, c, q, o, s = '<svg viewBox="' + -BX + ' ' + -BX + ' ' + BW + ' ' + BW + '" role="img" aria-label="' + (cloth ? 'The race board, played with cowries' : 'The Ludo board') + '">';
    seats.forEach(function (x) { used[x.q] = x; });
    /* with cowries the slab is a madder-red cloth with a running stitch, as Pachisi boards are cloth */
    s += '<rect x="' + -BX + '" y="' + (-BX + 0.32) + '" width="' + BW + '" height="' + (BW - 0.1) + '" rx="1" fill="' + (cloth ? '#551010' : '#10163A') + '"/><rect x="' + -BX + '" y="' + -BX + '" width="' + BW + '" height="' + BW + '" rx="1" fill="' + (cloth ? '#8E1F1C' : '#1B2452') + '"/>';
    if (cloth) s += '<rect x="-.24" y="-.24" width="15.48" height="15.48" rx=".8" fill="none" stroke="#FFC233" stroke-width=".1" stroke-dasharray=".34 .22" stroke-linecap="round"/>';
    function cell(c, fill) { return '<rect x="' + (c[0] + 0.05) + '" y="' + (c[1] + 0.05) + '" width=".9" height=".9" rx=".2" fill="' + fill + '"/>'; }
    var off = cloth ? '#A8403A' : '#2F3B78', line = cloth ? '#C4635A' : '#4B5AA5';
    for (i = 0; i < L_RING.length; i++) s += cell(L_RING[i], CREAM);
    for (q = 0; q < 4; q++) {
      var col = LU_COL[q], live = used[q]; o = LU_Q0[q];
      s += cell(L_RING[LU_START[q]], live ? col.hex : '#D9DDF0');
      for (i = 0; i < 5; i++) s += cell(LU_HOMECOL[q][i], live ? col.hex : off);
      s += '<rect x="' + (o[0] + 0.05) + '" y="' + (o[1] + 0.05) + '" width="5.9" height="5.9" rx=".95" fill="' + (live ? col.hex : off) + '"/>';
      if (live) {
        for (i = 0; i < live.T.length; i++) { c = luYardXY(q, i, live.T.length); s += '<circle cx="' + c.x + '" cy="' + r2(c.y + 0.06) + '" r=".7" fill="' + col.dark + '"/><circle cx="' + c.x + '" cy="' + r2(c.y + 0.12) + '" r=".62" fill="' + col.soft + '"/>'; }
      } else {
        /* an empty corner keeps a pulli kolam, tone on tone */
        s += '<g transform="translate(' + (o[0] + 3) + ' ' + (o[1] + 3) + ')" fill="none" stroke="' + line + '" stroke-width=".13"><path d="M-1.9 0C-1.9-1.3-1.3-1.9 0-1.9S1.9-1.3 1.9 0 1.3 1.9 0 1.9-1.9 1.3-1.9 0Z"/><path d="M-1.9-1.9C.6-1.9 1.9-.6 1.9 1.9-.6 1.9-1.900.6-1.9-1.9ZM1.9-1.9C-.6-1.9-1.9-.6-1.9 1.900.6 1.9 1.900.6 1.9-1.9Z"/></g>';
        [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9], [0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (k) { s += '<circle cx="' + (o[0] + 3 + k[0]) + '" cy="' + (o[1] + 3 + k[1]) + '" r=".14" fill="' + line + '"/>'; });
      }
    }
    /* home: four wedges and a marigold */
    var tri = ['6.05,6.2 6.05,8.8 7.4,7.5', '6.2,6.05 8.8,6.05 7.5,7.4', '8.95,6.2 8.95,8.8 7.6,7.5', '6.2,8.95 8.8,8.95 7.5,7.6'];
    for (q = 0; q < 4; q++) s += '<polygon points="' + tri[q] + '" fill="' + (used[q] ? LU_COL[q].hex : off) + '" stroke="' + (used[q] ? LU_COL[q].hex : off) + '" stroke-width=".18" stroke-linejoin="round"/>';
    s += '<g transform="translate(7.5 7.5)">' + marigold(0.62) + '</g>';
    for (var k in LU_SAFE) if (LU_SAFE.hasOwnProperty(k)) {
      c = L_RING[+k]; i = LU_START.indexOf(+k);
      s += '<path class="star" data-r="' + k + '" d="' + star5(c[0] + 0.5, c[1] + 0.53, 0.37) + '" fill="' + (i < 0 ? '#FFC233' : CREAM) + '" stroke="' + (i < 0 ? '#9A6A00' : used[i] ? LU_COL[i].dark : '#7D88B8') + '" stroke-width=".07" stroke-linejoin="round"/>';
    }
    return s + '</svg>';
  }

  /* ---------------------------------------------- this child's own memory: Gattu's tier, the faces */
  function luLoad() {
    try { var raw = W.IND_STORE && W.IND_STORE.kidGet(LU_KEY), o = raw ? JSON.parse(raw) : null; if (o && typeof o === 'object') return o; } catch (e) {}
    return { tier: 1, run: 0 };
  }
  function luSave(o) { try { if (W.IND_STORE) W.IND_STORE.kidSet(LU_KEY, JSON.stringify(o)); } catch (e) {} }
  /* two games running won by the family → one tier up; two running lost → one down. Nothing random. */
  function luAdapt(mem, familyWon) {
    var run = mem.run || 0;
    run = familyWon ? (run > 0 ? run + 1 : 1) : (run < 0 ? run - 1 : -1);
    var tier = typeof mem.tier === 'number' ? mem.tier : 1;
    if (run >= 2) { tier = Math.min(2, tier + 1); run = 0; }
    else if (run <= -2) { tier = Math.max(0, tier - 1); run = 0; }
    mem.tier = tier; mem.run = run;
    return mem;
  }

  /* ---------------------------------------------- who is here */
  /* the household's children, through the shell when it is there; a bare host has one "You" */
  function luKids() {
    var out = [];
    try {
      var ks = W.BI && W.BI.Store && W.BI.Store.kids ? W.BI.Store.kids() : [];
      for (var i = 0; i < ks.length; i++) if (ks[i].name) out.push({ kind: 'human', kid: true, name: ks[i].name, av: ks[i].buddy || 'pt_tortoise', active: !!ks[i].active });
    } catch (e) {}
    if (!out.length) out.push({ kind: 'human', kid: true, name: playerName(), av: profile().buddy || 'pt_tortoise', active: true });
    out.sort(function (a, b) { return (b.active ? 1 : 0) - (a.active ? 1 : 0); });
    return out;
  }
  function luPeople() {
    return luKids().concat([['Grown-up', 'pt_bull'], ['Friend', 'pt_rabbit'], ['Friend 2', 'pt_crow'], ['Friend 3', 'pt_mouse']].map(function (x) { return { kind: 'human', name: x[0], av: x[1] }; }));
  }
  function tierOf(av) { try { return (W.IND_BUDDY_TIER && W.IND_BUDDY_TIER(av)) || 'tales'; } catch (e) { return 'tales'; } }
  /* THE PIECE RULE (docs/05): only a tales-shelf character may be on a board. A sacred figure or a real
     person stays at the child's side, in the turn block; on the board they have their own initial. */
  function seatPiece(se) { return se.kind === 'gattu' ? artSrc('gattu') : tierOf(se.av) === 'tales' ? artSrc(se.av) : ''; }
  function seatFace(se) { return se.kind === 'gattu' ? artSrc('gattu') : artSrc(se.av); }
  /* who sits where: the child at the bottom, Gattu across from them, then round the board */
  var PLANS = { g: 'hg', 2: 'hh', '2g': 'hgh', 3: 'hhh', '3g': 'hhgh', 4: 'hhhh', gattus: 'gg' };
  var CORNERS = { 2: [3, 1], 3: [3, 1, 2], 4: [3, 0, 1, 2] };
  function seatPlan(id, mem) {
    var plan = PLANS[id] || PLANS.g, ppl = luPeople(), faces = (mem && mem.faces) || {}, taken = {}, n = 0;
    return plan.split('').map(function (k, i) {
      var q = CORNERS[plan.length][i], p, av, f;
      if (k === 'g') { n++; return { kind: 'gattu', name: n > 1 ? 'Gattu ' + n : 'Gattu', av: 'gattu', q: q }; }
      p = ppl.shift(); av = faces[p.name] || p.av;
      /* two players never wear one face */
      if (taken[av]) for (f = 0; f < LU_FACES.length; f++) if (!taken[LU_FACES[f][0]]) { av = LU_FACES[f][0]; break; }
      taken[av] = 1;
      return { kind: 'human', kid: !!p.kid, name: p.name, av: av, q: q };
    });
  }

  /* ---------------------------------------------- the start page's questions (docs/34 `setup`) */
  /* what this child has chosen, as the host keeps it: a question that does not apply to the board or
     the players chosen NOW answers with no options, and the host then draws nothing for it */
  function chosen(id, q, d) { try { var g = profile().gset, v = g && g[id] && g[id][q]; return v || d; } catch (e) { return d; } }
  function ask(id, q, head, d, list) {
    var o = { id: q, ask: head };
    Object.defineProperty(o, 'def', { get: function () { return chosen(id, q, d); } });
    /* the same list, the same objects: the start page knows the chosen one by identity */
    var was = '', kept = [];
    Object.defineProperty(o, 'options', { get: function () { var l = list(), k = JSON.stringify(l); if (k !== was) { was = k; kept = l; } return kept; } });
    return o;
  }
  function whoOptions() {
    var p = luPeople().map(function (x) { return x.name; });
    return [
      { id: 'g', label: 'You and Gattu' }, { id: '2', label: 'Two of us', sub: p.slice(0, 2).join(', ') },
      { id: '2g', label: 'Two and Gattu', sub: p.slice(0, 2).join(', ') }, { id: '3', label: 'Three of us', sub: p.slice(0, 3).join(', ') },
      { id: '3g', label: 'Three and Gattu', sub: p.slice(0, 3).join(', ') }, { id: '4', label: 'Four of us', sub: p.slice(0, 4).join(', ') }
    ];
  }
  /* a middling game of Jaldi and of Classic, by who plays: measured, not guessed (check-ludo `setup`) */
  var LU_MINS = { g: [3, 7], '2': [4, 11], '2g': [5, 14], '3': [6, 17], '3g': [8, 18], '4': [8, 20] };
  function ludoSetup() {
    var pc = (profile().skin || {}).ludo === 'mode-ludo-pachisi', tier = LU_TIERS[luLoad().tier] || LU_TIERS[1];
    var ludoOn = function () { return chosen('ludo', 'board', 'ludo') !== 'saapsidi'; }, mins = function () { return LU_MINS[chosen('ludo', 'who', 'g')] || LU_MINS.g; };
    return [
      ask('ludo', 'board', 'Which board', 'ludo', function () { return [{ id: 'ludo', label: pc ? 'Pachisi' : 'Ludo', sub: pc ? 'six cowries' : 'race home' }, { id: 'saapsidi', label: 'Saap-Sidi', sub: 'climb to 100' }]; }),
      ask('ludo', 'who', 'Who plays', 'g', whoOptions),
      ask('ludo', 'len', 'How long', 'jaldi', function () { return ludoOn() ? [{ id: 'jaldi', label: 'Jaldi', sub: mins()[0] + ' min' }, { id: 'classic', label: 'Classic', sub: mins()[1] + ' min' }, { id: 'lambi', label: 'Lambi', sub: 'every rule' }] : []; }),
      ask('ludo', 'gattu', 'Gattu plays', 'pace', function () {
        return ludoOn() && /g/.test(chosen('ludo', 'who', 'g')) ? [{ id: 'pace', label: 'At your pace', sub: 'now ' + tier.name }].concat(LU_TIERS.map(function (t) { return { id: t.id, label: t.name, sub: t.how }; })) : []; })
    ];
  }

  /* ==================================================================
     THE ENGINE — one for the three games
     ================================================================== */
  function ludo(host, opts, done) {
    injectCSS();
    opts = opts || {};
    var ST = W.IND_STAGE.use(host, opts), C = clock(), offs = [], dead = false;
    var set = opts.setup || {}, mem = luLoad();
    var mode = opts.mode || (set.board === 'saapsidi' ? 'saapsidi' : 'ludo');
    var RM = !!opts.reduced || !!opts.calm || reducedMotion(), young = opts.band === '4-7';
    /* PACHISI: the bought way to play the race board (opts.skin). Saap-Sidi keeps its die. */
    var pc = mode === 'ludo' && opts.skin === 'mode-ludo-pachisi';
    var LEN = LU_LEN[set.len] || LU_LEN.jaldi, pick0 = LU_TIERS.map(function (t) { return t.id; }).indexOf(set.gattu), paced = pick0 < 0;
    var tier = paced ? (typeof mem.tier === 'number' ? Math.max(0, Math.min(2, mem.tier)) : 1) : pick0;
    var seats = seatPlan(set.who, mem);                /* {kind,name,av,q, T[] | pos} */
    seats.forEach(function (se) { var t; se.T = []; se.pos = 1; if (mode === 'ludo') for (t = 0; t < LEN.n; t++) se.T.push(LEN.out1 && t === 0 ? 0 : -1); });
    var humans = seats.filter(function (s) { return s.kind === 'human'; }).length;
    var view = 'play', phase = 'idle';                 /* roll | busy | choose | count */
    var cur = 0, die = 0, sixes = 0, moves = [], sel = 0, winner = -1, thrown = null, moved = false, lastHand = -1;
    var moving = {}, countMiss = 0, countAt = 0, cursorSq = 0, S = 300, cube = { x: 0, y: 0 }, rest = 0, seen = mem.seen || 0;
    /* what the evening was: told at the end, never paid for. `tlog` is every throw, for the checks */
    var tlog = [], stat = seats.map(function () { return { rolls: 0, six: 0, caps: 0, up: [], down: [] }; }), firstIn = -1;

    function on(t, e, f, c) { t.addEventListener(e, f, c || false); offs.push(function () { t.removeEventListener(e, f, c || false); }); }
    function isBot(i) { return !!seats[i] && seats[i].kind === 'gattu'; }
    function you(i) { return humans === 1 && !isBot(i); }
    function nmDo(i) { return you(i) ? 'You' : seats[i].name; }
    function col(i) { return LU_COL[seats[i].q]; }
    function enters(v) { return pc ? PACHISI.grace.indexOf(v) >= 0 : v === 6; }
    function exact() { return LEN.exact && !pc; }
    /* can a token d steps behind reach this cell in one throw? */
    function reach(d) {
      if (d <= 0) return false;
      if (!pc) return d <= 6;
      for (var n in PACHISI.throws) if (PACHISI.throws.hasOwnProperty(n) && PACHISI.throws[n] === d) return true;
      return false;
    }

    /* ------------------------------------------------------------ the page */
    ST.title(mode === 'saapsidi' ? 'Saap-Sidi' : pc ? 'Pachisi' : 'Ludo', mode === 'saapsidi' ? 'Gyan Chaupar' : LEN.name);
    host.innerHTML = '<div class="lu-play"><div class="lu-board" data-board="' + (pc ? 'pachisi' : mode) + '">' + (mode === 'ludo' ? luBoardSVG(seats, pc) : ssBoardSVG()) +
      '<div class="lu-on"><div data-seats></div><div data-marks></div><div data-toks></div>' + (mode === 'saapsidi' ? '<span class="lu-cell lu-target" hidden></span><span class="lu-cell lu-cursor" hidden></span>' : '') + '</div></div>' +
      '<section class="lu-turn' + (pc ? ' pc' : '') + '" aria-label="Whose turn"><div class="lu-who"><span class="lu-face"></span><div class="lu-words"><p class="lu-feed" role="status" aria-live="polite"></p><p class="lu-sub"></p></div></div>' +
        '<div class="lu-dbox">' + (pc ? '<button type="button" class="arc-die lu-cow" data-go="roll" aria-label="Throw the six cowries">' + cowriesHTML(null) + '</button>' : dieHTML()) + '</div>' +
        (pc ? '<ul class="lu-cowline" aria-label="What the throw counts">' + cowLineHTML(-1) + '</ul>' : '') +
        '<div class="lu-choices" role="group" aria-label="Your moves"></div><button type="button" class="lu-about" data-go="about" aria-label="About this game">?</button></section></div>';
    var play = host.firstChild, board = play.firstChild, over = board.querySelector('.lu-on'), turn = play.lastChild;
    var q = function (s) { return host.querySelector(s); };
    var feed = q('.lu-feed'), sub = q('.lu-sub'), dieB = q('.arc-die'), box = q('.lu-choices'), marks = q('[data-marks]');

    function dieHTML() {
      var P = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]], 6: [[29, 24], [71, 24], [29, 50], [71, 50], [29, 76], [71, 76]] };
      var at = { 1: '', 6: 'rotateY(180deg) ', 3: 'rotateY(90deg) ', 4: 'rotateY(-90deg) ', 2: 'rotateX(90deg) ', 5: 'rotateX(-90deg) ' }, h = '', v;
      /* each side: the flat inside, then the rounded face, so no light shows through the corners */
      for (v = 1; v <= 6; v++) h += '<div class="in" style="transform:' + at[v] + 'translateZ(calc(var(--d)*.44))"></div><div class="f f' + v + '" data-f="' + v + '" style="transform:' + at[v] + 'translateZ(calc(var(--d)*.5))">' + P[v].map(function (p) { return '<b style="left:' + p[0] + '%;top:' + p[1] + '%"></b>'; }).join('') + '</div>';
      return '<button type="button" class="arc-die" data-go="roll" aria-label="Roll the die"><span class="lu-ds"></span><div class="lu-cube">' + h + '</div></button>';
    }
    function faceTag(se, piece) { var src = piece ? seatPiece(se) : seatFace(se); return src ? '<img src="' + esc(src) + '" alt="" draggable="false">' : '<span>' + esc(se.name.charAt(0).toUpperCase()) + '</span>'; }

    /* the players' corners (Ludo) and the pieces */
    function drawSeats() {
      var h = '';
      if (mode === 'ludo') seats.forEach(function (se, i) {
        var o = LU_Q0[se.q], x = (o[0] + 3 + BX) / BW * 100, y = (o[1] + 1.95 + BX) / BW * 100, at = 'left:' + r2(x) + '%;top:', b = isBot(i);
        h += (b ? '<span class="lu-seat"' : '<button type="button" class="lu-seat" data-go="seat" data-v="' + i + '" aria-label="' + esc(se.name) + ', ' + col(i).name + ' — change who sits here"') + ' data-seat="' + i + '" style="' + at + r2(y) + '%">' + faceTag(se, true) + (b ? '</span>' : '</button>') +
          '<span class="lu-name" style="' + at + r2(y + 1.6 / BW * 100) + '%">' + esc(se.name) + '</span>';
      });
      q('[data-seats]').innerHTML = h;
      h = '';
      seats.forEach(function (se, i) {
        var src = seatPiece(se), n = mode === 'ludo' ? se.T.length : 1, t, c = col(i);
        for (t = 0; t < n; t++) h += '<div class="lu-tok" data-seat="' + i + '" data-i="' + t + '" aria-hidden="true" style="--sc:' + c.hex + ';--sd:' + c.dark + '"><span class="sh"></span><div class="up"><span class="bs"></span>' +
          (src ? '<img src="' + esc(src) + '" alt="" draggable="false">'
               : '<svg class="pw" viewBox="0 0 40 40"><path d="M9 38c0-8 6-11 6-17a9 9 0 1110 0c0 6 6 9 6 17z" fill="' + c.hex + '" stroke="#14161A" stroke-width="2.4" stroke-linejoin="round"/><circle cx="20" cy="13.5" r="8" fill="#FFFDF8"/><text x="20" y="17.8" text-anchor="middle" font-size="12" font-weight="900" fill="#14161A">' + esc(se.name.charAt(0).toUpperCase()) + '</text></svg>') +
          '<b class="no"></b></div></div>';
      });
      q('[data-toks]').innerHTML = h;
      moving = {}; place();
    }
    function tokEl(i, t) { return q('.lu-tok[data-seat="' + i + '"][data-i="' + (t || 0) + '"]'); }

    /* ------------------------------------------------------------ sizes: the board takes all the room */
    function layout(r) {
      if (ST.busy()) return;                                  /* a sheet over the board does not squeeze it */
      var w = r.w + (r.w < 620 ? 16 : 0), h = r.h - 8, side = w > h * 1.12, size, pw, ph;
      if (side) { size = Math.min(h - 6, w - 324); pw = Math.min(400, w - size - 24); ph = size; }
      else { size = Math.min(w, h - 214); pw = Math.min(w, 760); ph = Math.min(400, h - size - 18); }
      S = Math.floor(Math.max(180, size)); pw = Math.floor(pw); ph = Math.floor(ph);
      var u = mode === 'ludo' ? S / BW : S / 10.8, strip = pw > ph * 1.3, fc = strip ? Math.min(pw < 420 ? 58 : 84, ph * 0.34) : side ? Math.min(150, ph * 0.22) : 68;
      play.classList.toggle('side', side); board.classList.toggle('big', S >= 500);
      board.style.width = board.style.height = S + 'px';
      board.style.setProperty('--u', r2(u) + 'px'); board.style.setProperty('--tw', r2(u * (mode === 'ludo' ? (u < 34 ? 1.32 : 1.2) : 1.08)) + 'px');
      turn.style.width = pw + 'px'; turn.style.height = ph + 'px';
      turn.classList.toggle('strip', strip); turn.classList.toggle('pane', !strip); turn.classList.toggle('tall', !strip && side && ph > 520);
      box.classList.toggle('row', strip && pw > 620);
      turn.style.setProperty('--fc', Math.round(fc) + 'px');
      turn.style.setProperty('--fz', (strip ? (pw < 420 ? 28 : 40) : side ? 42 : 34) + 'px');
      turn._d = strip ? Math.min(pw < 420 ? 86 : 132, (ph - (pc ? 96 : 40)) * (pc ? 1 : 0.78)) : Math.min(170, ph * 0.38);
      sizeDie(); place(); paintMarks();
    }
    /* the die steps back while a move is being chosen */
    function sizeDie() {
      var d = turn._d || 90;
      if (phase === 'choose' && !turn.classList.contains('tall')) d = Math.min(d * 0.62, 84);
      turn.style.setProperty('--d', Math.round(d) + 'px'); turn.style.setProperty('--c', Math.round(Math.min(d * (turn.classList.contains('strip') ? 0.36 : 0.42), 62)) + 'px');
    }

    /* ------------------------------------------------------------ pieces */
    function spot(i, t) {
      var se = seats[i], a;
      if (mode === 'saapsidi') { a = ssXYu(se.pos); return { x: a.x / 108, y: a.y / 108 }; }
      return cellAt(i, t, se.T[t]);
    }
    function cellAt(i, t, p) { var a = luXY(seats[i].q, t, p, seats[i].T.length); return { x: (a.x + BX) / BW, y: (a.y + BX) / BW }; }
    function setTok(el, x, y, lift, scale, rot) {
      if (!el) return;
      var foot = (mode === 'ludo' ? 0.2 : 0.24) * (mode === 'ludo' ? S / BW : S / 10.8);
      el.style.transform = 'translate3d(' + r2(x * S) + 'px,' + r2(y * S + foot) + 'px,0) scale(' + r2(scale || 1) + ')';
      el.children[1].style.transform = lift || rot ? 'translateY(' + r2(-lift * S / 15.9) + 'px) rotate(' + r2(rot || 0) + 'deg)' : '';
      el.style.zIndex = 20 + Math.round(y * 200);
    }
    /* put every resting piece where it stands; pieces sharing a square stand side by side */
    function place() {
      var at = {};
      seats.forEach(function (se, i) {
        var n = mode === 'ludo' ? se.T.length : 1, t, p, key;
        for (t = 0; t < n; t++) {
          p = spot(i, t); key = mode === 'ludo' && (se.T[t] < 0 || se.T[t] === L_HOME_P) ? 'y' + i + ':' + t : Math.round(p.x * 500) + ',' + Math.round(p.y * 500);
          (at[key] = at[key] || []).push([i, t, p]);
        }
      });
      Object.keys(at).forEach(function (k) {
        var L = at[k], n = L.length;
        L.forEach(function (x, j) {
          if (moving[x[0] + ':' + x[1]]) return;
          var off = n > 1 ? (j - (n - 1) / 2) * Math.min(0.5, 1.1 / n) * (mode === 'ludo' ? 1 / BW : 1 / 10.8) : 0, home = mode === 'ludo' && seats[x[0]].T[x[1]] === L_HOME_P;
          setTok(tokEl(x[0], x[1]), x[2].x + off, x[2].y + (n > 1 && j % 2 ? 0.006 : 0), 0, home ? 0.66 : n > 1 ? 0.84 : 1);
        });
      });
      seats.forEach(function (se, i) {
        var s = q('.lu-seat[data-seat="' + i + '"]'); if (s) s.classList.toggle('now', view === 'play' && i === cur);
        for (var t = 0; t < (mode === 'ludo' ? se.T.length : 1); t++) {
          var el = tokEl(i, t), k = -1, m; if (!el) continue;
          if (phase === 'choose' && i === cur) for (m = 0; m < moves.length; m++) if (moves[m].t === t) k = m;
          el.classList.toggle('live', k >= 0); el.classList.toggle('sel', k >= 0 && k === sel);
          el.querySelector('.no').textContent = k >= 0 ? k + 1 : '';
          if (k >= 0) el.style.zIndex = 400 + k;
        }
      });
    }
    function hop(el, a, b, ms, high, then) {
      C.anim(RM ? 0 : ms, function (k) {
        var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        setTok(el, lerp(a.x, b.x, e), lerp(a.y, b.y, e), Math.sin(Math.PI * k) * high, 1 + 0.1 * Math.sin(Math.PI * k), 0);
        if (el && k < 1) el.style.zIndex = 700;
      }, then);
    }

    /* ------------------------------------------------------------ moments, each its own */
    function pop(p, text, ms) {
      var e = D.createElement('b'); e.className = 'lu-pop'; e.textContent = text; over.appendChild(e);
      var w = e.offsetWidth, h = e.offsetHeight, x = Math.max(2, Math.min(S - w - 2, p.x * S - w / 2)), y = Math.max(2, p.y * S - h - S / 11);
      function rise(k) { e.style.transform = 'translate(' + r2(x) + 'px,' + r2(y + (1 - k) * 14) + 'px) scale(' + r2(0.7 + 0.3 * k) + ')'; }
      rise(0); C.anim(RM ? 0 : 180, rise);
      C.later(function () { e.remove(); }, ms || 1000);
    }
    function fx(p, size, html, ms, f, z) {
      if (RM) return;
      var e = D.createElement('div'), px = size * S; e.className = 'lu-fx'; e.innerHTML = '<svg viewBox="-10 -10 20 20">' + html + '</svg>';
      e.style.cssText = 'width:' + r2(px) + 'px;height:' + r2(px) + 'px;left:' + r2(p.x * S - px / 2) + 'px;top:' + r2(p.y * S - px / 2) + 'px'; if (z) e.style.zIndex = z; over.appendChild(e);
      C.anim(ms, function (k) { f(e.firstChild, k); }, function () { e.remove(); });
    }
    function puff(p) {                                   /* a catch: dust, flying outward */
      var h = '', i; for (i = 0; i < 9; i++) h += '<circle r="1.7" fill="' + (i % 2 ? CREAM : '#FFC233') + '" stroke="#14161A" stroke-width=".4"/>';
      fx(p, 0.26, h, 420, function (s, k) { Array.prototype.forEach.call(s.children, function (c, i) { var a = i * 0.698, r = 2 + 7 * (1 - Math.pow(1 - k, 2)); c.setAttribute('cx', r2(Math.cos(a) * r)); c.setAttribute('cy', r2(Math.sin(a) * r)); c.setAttribute('r', r2(1.9 * (1 - k) + 0.1)); }); });
    }
    function shine(p) {                                  /* a safe star: it turns once, and one ring */
      fx(p, 0.17, '<circle r="4" fill="none" stroke="#FFC233" stroke-width="1.4"/><path d="' + star5(0, 0, 6) + '" fill="#FFC233" stroke="#14161A" stroke-width=".7" stroke-linejoin="round"/>', 520, function (s, k) {
        s.children[0].setAttribute('r', r2(3 + 7 * k)); s.children[0].setAttribute('opacity', r2(1 - k)); s.children[1].setAttribute('transform', 'rotate(' + r2(144 * k) + ') scale(' + r2(k < 0.5 ? 0.6 + k : 1.6 - k) + ')'); s.children[1].setAttribute('opacity', k < 0.75 ? 1 : r2(4 - 4 * k)); });
    }
    function bloom(p, size, ms, z) {                        /* home: a marigold opens */
      fx(p, size, marigold(9), ms, function (s, k) { var e = k < 0.45 ? 1 - Math.pow(1 - k / 0.45, 3) : 1; s.style.transform = 'scale(' + r2(e) + ') rotate(' + r2(-60 + 60 * e) + 'deg)'; s.style.opacity = k > 0.8 && !z ? r2(5 - 5 * k) : 1; }, z);
    }
    /* the move, shown once ever, on the thing itself */
    function hand(bit, el, dx, dy) {
      noHand(); if (seen & bit || !el || view !== 'play') return;
      var a = el.getBoundingClientRect(), b = play.getBoundingClientRect(), e = D.createElement('div'); 
      e.className = 'lu-hand'; e.setAttribute('data-hand', bit); e.innerHTML = HAND; e.style.left = r2(a.left - b.left + a.width * dx) + 'px'; e.style.top = r2(a.top - b.top + a.height * dy) + 'px'; play.appendChild(e);
      var n = 0; (function tap() { if (!e.parentNode) return; C.anim(RM ? 0 : 700, function (k) { e.style.transform = 'translateY(' + r2(-12 * Math.abs(Math.cos(Math.PI * k))) + 'px)'; }, function () { if (++n < 4 && !RM) C.later(tap, 260); }); })();
    }
    function noHand(bit) { var e = q('.lu-hand'); if (e) e.remove(); if (bit && !(seen & bit)) { seen |= bit; mem.seen = seen; luSave(mem); } }

    /* ------------------------------------------------------------ the block */
    function say(big, small) {
      feed.textContent = big; feed.classList.remove('long');
      if (feed.offsetHeight > (parseFloat(getComputedStyle(feed).fontSize) || 30) * 1.5) feed.classList.add('long');   /* two lines: a size down */
      sub.textContent = small || '';
    }
    function whose() {
      var c = col(cur); turn.style.setProperty('--sc', c.hex); turn.classList.toggle('bot', isBot(cur)); turn.setAttribute('data-turn', cur);
      q('.lu-face').innerHTML = faceTag(seats[cur]); marks.style.setProperty('--sc', c.hex);
    }
    function dieOn(v) { dieB.disabled = !v; if (!pc) dieB.setAttribute('aria-label', v ? 'Roll the die' : die ? 'The die says ' + die : 'The die'); }

    function startTurn(again) {
      if (view !== 'play') return;
      phase = 'roll'; moves = []; C.rate = 1; renderChoices(); whose(); place(); sizeDie(); dieOn(!isBot(cur));
      if (pc) q('.lu-cowline').innerHTML = cowLineHTML(-1);
      if (isBot(cur)) {
        if (!again) say(seats[cur].name + '’s turn', (seen & 4) ? '' : 'Tap to hurry him');
        C.later(roll, RM ? 200 : again ? 240 : 320);
        return;
      }
      /* the phone goes round: say who takes it, in their own colour, with their own face */
      var pass = humans > 1 && lastHand !== cur && lastHand >= 0;
      if (!again) say(you(cur) ? (pc ? 'Your throw' : 'Your roll') : seats[cur].name + (pc ? ', throw!' : ', roll!'),
        pass ? 'Pass it to ' + seats[cur].name : lastHand < 0 ? (finePointer() ? 'Tap ' + (pc ? 'the shells' : 'the die') + ', or press Space' : 'Tap ' + (pc ? 'the shells' : 'the die')) : '');
      if (!RM && !again) C.anim(260, function (k) { q('.lu-face').style.transform = 'scale(' + r2(1 + 0.16 * Math.sin(Math.PI * k)) + ')'; });
      C.later(function () { if (phase === 'roll' && !ST.busy()) { focusSoft(dieB); hand(1, dieB, 0.55, 0.62); } }, 60);
    }

    /* ------------------------------------------------------------ the throw */
    function roll() {
      if (view !== 'play' || phase !== 'roll') return;
      phase = 'busy'; dieOn(false); noHand(isBot(cur) ? 0 : 1);
      if (!isBot(cur)) lastHand = cur;
      sfx('die'); stat[cur].rolls++;
      if (pc) { thrown = throwCowries(); die = thrown.value; tlog.push({ seat: cur, up: thrown.up, value: thrown.value, faces: thrown.faces.slice() }); tossShells(thrown, land); return; }
      thrown = null; die = rollDie(); if (die === 6) stat[cur].six++;
      tlog.push({ seat: cur, value: die });
      tossDie(die, land);
      function land() { if (view !== 'play') return; sfx('land'); dieOn(false); C.later(function () { (mode === 'ludo' ? luAfterRoll : ssAfterRoll)(); }, RM ? 60 : 170); }
    }
    var FRONT = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] };
    function turnCube(x, y) {
      /* the box leans a little, so two more faces show; each face is lit by where it points */
      var T1 = -17 * Math.PI / 180, T2 = 24 * Math.PI / 180, ax = x * Math.PI / 180, ay = y * Math.PI / 180, c = q('.lu-cube');
      c.style.transform = 'rotateX(-17deg) rotateY(24deg) rotateX(' + r2(x) + 'deg) rotateY(' + r2(y) + 'deg)';
      var N = { 1: [0, 0, 1], 6: [0, 0, -1], 3: [1, 0, 0], 4: [-1, 0, 0], 2: [0, -1, 0], 5: [0, 1, 0] };
      Array.prototype.forEach.call(c.querySelectorAll('.f'), function (f) {
        var v = rx(ry(rx(ry(N[f.getAttribute('data-f')], ay), ax), T2), T1), l = Math.max(0, Math.min(1, (v[0] * -0.2 + v[1] * -0.62 + v[2] * 0.76) * 0.62 + 0.42));
        f.style.backgroundColor = 'rgb(' + Math.round(lerp(196, 255, l)) + ',' + Math.round(lerp(182, 253, l)) + ',' + Math.round(lerp(146, 246, l)) + ')';
      });
      function rx(v, a) { var s = Math.sin(a), k = Math.cos(a); return [v[0], v[1] * k - v[2] * s, v[1] * s + v[2] * k]; }
      function ry(v, a) { var s = Math.sin(a), k = Math.cos(a); return [v[0] * k + v[2] * s, v[1], -v[0] * s + v[2] * k]; }
    }
    function tossDie(v, then) {
      var to = FRONT[v], x0 = cube.x % 360, y0 = cube.y % 360, x1 = to[0] + 720, y1 = to[1] + 360, c = q('.lu-cube'), sh = q('.lu-ds'), d = turn._d || 90;
      /* it runs across the tray and comes to rest in a new place */
      var tray = turn.classList.contains('pane') ? Math.max(0, (dieB.parentNode.clientWidth - d * 1.5) / 2) : 0, r0 = rest, r1 = [0.42, -0.5, 0.08, -0.28, 0.55, -0.1][stat[cur].rolls % 6] * tray; rest = r1;
      cube = { x: to[0], y: to[1] };
      C.anim(RM ? 0 : isBot(cur) ? 480 : 640, function (k) {
        var e = 1 - Math.pow(1 - Math.min(1, k / 0.86), 2.4), up = k < 0.68 ? Math.sin(Math.PI * k / 0.68) * 0.62 : k < 0.9 ? Math.sin(Math.PI * (k - 0.68) / 0.22) * 0.13 : 0;
        turnCube(lerp(x0, x1, e), lerp(y0, y1, e)); c.style.marginTop = r2(-up * d) + 'px'; sh.style.transform = 'scale(' + r2(1 - up * 0.55) + ')';
        dieB.style.transform = 'translateX(' + r2(lerp(r0, r1, e)) + 'px)';
      }, function () { turnCube(to[0], to[1]); c.style.marginTop = ''; then(); });
    }
    function tossShells(th, then) {
      var L = dieB.querySelectorAll('.lu-cw'), done1 = [];
      function face(i) { if (done1[i]) return; done1[i] = 1; L[i].setAttribute('data-up', th.faces[i] ? 1 : 0); L[i].innerHTML = cowrieHTML(th.faces[i]); }
      C.anim(RM ? 0 : 720, function (k) {
        for (var i = 0; i < L.length; i++) {
          var a = Math.max(0, Math.min(1, (k - i * 0.035) / 0.8)); if (a > 0.5 || k >= 1) face(i);
          L[i].style.transform = a <= 0 || a >= 1 ? 'rotate(' + (th.faces[i] ? 0 : (i * 23) % 40 - 20) + 'deg)' : 'translateY(' + r2(-Math.sin(Math.PI * a) * (46 + (i * 17) % 30)) + 'px) rotate(' + r2(a * (i % 2 ? 540 : -540)) + 'deg) scaleX(' + r2(Math.max(0.12, Math.abs(Math.cos(a * Math.PI * 3)))) + ')';
        }
      }, function () { q('.lu-cowline').innerHTML = cowLineHTML(th.up); then(); });
    }

    /* ================================================================ LUDO: the rules */
    function homeOf(i) { return seats[i].T.filter(function (p) { return p === L_HOME_P; }).length; }
    function threatAt(i, ridx) { return LU_SAFE[ridx] ? 0 : near(i, ridx).length; }
    /* the other seats' tokens that could land on this ring cell with their next throw */
    function near(i, ridx) {
      var out = [];
      seats.forEach(function (se, j) {
        if (j === i) return;
        var d = (ridx - LU_START[se.q] + 52) % 52;
        se.T.forEach(function (op) { if ((op >= 0 && op <= 50 && d > op && reach(d - op)) || (op === -1 && d === 0)) out.push(se.name); });
      });
      return out;
    }
    function victimsAt(i, ridx) {
      var out = [];
      if (LU_SAFE[ridx]) return out;
      seats.forEach(function (se, j) { if (j !== i) se.T.forEach(function (op, t) { if (op >= 0 && op <= 50 && luRidx(se.q, op) === ridx) out.push([j, t]); }); });
      return out;
    }
    function legal(i, v) {
      var m = [], T = seats[i].T, t, p, to, seen2 = {};
      for (t = 0; t < T.length; t++) {
        p = T[t];
        if (p === L_HOME_P) continue;
        if (p === -1) { if (enters(v)) m.push({ t: t, from: -1, to: 0 }); continue; }
        to = p + v;
        if (to > L_HOME_P) { if (exact()) continue; to = L_HOME_P; }
        m.push({ t: t, from: p, to: to });
      }
      /* two tokens on one cell move alike: offer the choice once */
      m = m.filter(function (mv) { var k = mv.from + '>' + mv.to; if (seen2[k]) return false; return (seen2[k] = true); });
      m.forEach(function (mv) { describe(i, mv); });
      return m;
    }
    function describe(i, mv) {
      var se = seats[i], to = mv.to, ridx = luRidx(se.q, to), ring = to >= 0 && to <= 50, by = ring && !LU_SAFE[ridx] ? near(i, ridx) : [];
      mv.cap = ring ? victimsAt(i, ridx) : []; mv.safe = ring ? !!LU_SAFE[ridx] : to > 50; mv.risk = by.length;
      mv.home = to === L_HOME_P; mv.out = mv.from === -1;
      mv.danger = mv.from >= 0 && mv.from <= 50 ? threatAt(i, luRidx(se.q, mv.from)) : 0;
      mv.label = mv.home ? 'reaches home' : mv.cap.length ? 'captures ' + seats[mv.cap[0][0]].name : mv.out ? 'comes out' : to > 50 ? 'home path — safe'
        : mv.safe ? 'safe star' : mv.risk ? 'next to ' + by[0] + ' — risky' : 'moves ' + (to - mv.from);
      mv.tone = mv.home ? 'home' : mv.cap.length ? 'cap' : mv.safe ? 'safe' : mv.risk ? 'risk' : '';
    }
    /* Gattu's three tiers — deterministic, ties to the lowest token */
    function botPick(i, ms) {
      var best = ms[0], bs = -1e9;
      ms.forEach(function (mv) {
        var s;
        if (tier === 0) s = mv.from;                                    /* Naya: the furthest token */
        else if (tier === 1) s = (mv.cap.length ? 1000 : 0) + (mv.home ? 800 : 0) + (mv.safe ? 400 : 0) + (mv.out ? 300 : 0) + mv.from;
        else s = mv.cap.length * 120 + (mv.home ? 90 : 0) + (mv.out ? 50 : 0) + (mv.safe ? 35 : 0) + (mv.danger && !mv.risk ? 45 * mv.danger : 0) - mv.risk * 60 + mv.to / 10;
        if (s > bs) { bs = s; best = mv; }
      });
      return best;
    }
    function threw() { return nmDo(cur) + (pc ? ' threw ' + die + ' (' + upWords(thrown.up) + ')' : ' rolled ' + die); }
    function luAfterRoll() {
      if (die === 6 && !pc) sixes++;
      var se = seats[cur], bot = isBot(cur);
      if (LEN.bonus && !pc && die === 6 && sixes >= 3) { say('A third six!', 'It is lost, and the turn passes.'); C.later(nextTurn, 1100); return; }
      moves = legal(cur, die);
      if (!moves.length) {
        var allIn = !se.T.some(function (p) { return p >= 0 && p < L_HOME_P; }), need = pc ? 'a grace — 6, 10 or 25 —' : 'a 6';
        if (allIn) say((pc ? threw() + '. ' : '') + (you(cur) ? 'You need ' : bot ? 'He needs ' : se.name + ', you need ') + need + ' to bring a token out.');
        else say('No token can go ' + die + '.', 'The last steps home need the exact number.');
        C.later(nextTurn, bot ? 750 : 1150);
        return;
      }
      if (moves.length === 1) {
        say(bot ? die + (pc ? '!' : '') : 'It’s ' + (/^(8|11|18)/.test(die) ? 'an ' : 'a ') + die + '!', bot ? moves[0].label : 'Only one token can move.');
        sel = 0; paintMarks([moves[0]]);
        C.later(function () { doMove(moves[0]); }, bot ? 260 : 480);
        return;
      }
      if (bot) { var go = botPick(cur, moves); say(String(die), go.label); C.later(function () { doMove(go); }, 300); return; }
      phase = 'choose'; sel = 0;
      say('Who goes ' + die + '?', '');
      renderChoices(); place(); sizeDie(); paintMarks();
      C.later(function () { if (phase !== 'choose') return; focusSoft(q('.lu-choice')); hand(2, tokEl(cur, moves[0].t), 0.5, 0.55); }, 40);
    }
    function renderChoices() {
      turn.classList.toggle('choose', phase === 'choose');
      if (phase !== 'choose') { box.innerHTML = ''; box.removeAttribute('data-n'); paintMarks([]); return; }
      box.setAttribute('data-n', moves.length);
      box.innerHTML = moves.map(function (mv, k) { return '<button type="button" class="lu-choice ' + mv.tone + (k === sel ? ' sel' : '') + '" data-go="pick" data-v="' + k + '"><i>' + (k + 1) + '</i><span>' + esc(mv.label) + '</span></button>'; }).join('');
    }
    /* every legal end, on the board, and the steps to it */
    var shown = [];
    function paintMarks(ms) {
      if (mode !== 'ludo') return;
      if (ms) shown = ms; else if (phase === 'choose') shown = moves;
      var many = shown.length > 1;
      marks.innerHTML = shown.map(function (mv, k) {
        var h = '', s, a; for (s = Math.max(0, mv.from + 1); s < mv.to; s++) { a = cellAt(cur, mv.t, s); h += '<i class="lu-dot" style="left:' + r2(a.x * 100) + '%;top:' + r2(a.y * 100) + '%"></i>'; }
        a = cellAt(cur, mv.t, mv.to);
        return h + '<span class="lu-dest ' + mv.tone + (many && k === sel ? ' sel' : '') + '" data-v="' + k + '" style="left:' + r2(a.x * 100) + '%;top:' + r2(a.y * 100) + '%">' + (many ? k + 1 : '') + '</span>';
      }).join('');
    }
    function pick(k) { if (phase !== 'choose' || !moves[k]) return; sel = k; noHand(2); doMove(moves[k]); }
    function doMove(mv) {
      if (view !== 'play') return;
      phase = 'busy'; moved = true; box.innerHTML = ''; turn.classList.remove('choose'); sizeDie();
      var i = cur, se = seats[i], t = mv.t, el = tokEl(i, t), path = [], s, k = 0, bot = isBot(i);
      if (mv.from === -1 && pc) tlog.push({ seat: i, out: true, value: die });
      if (mv.from === -1) path = [0]; else for (s = mv.from + 1; s <= mv.to; s++) path.push(s);
      if (!bot && moves.length > 1) say(mv.label.charAt(0).toUpperCase() + mv.label.slice(1), '');
      paintMarks([mv]); moving[i + ':' + t] = true; place(); el.classList.remove('live');
      if (mv.from === -1) sfx('out');
      /* a long throw runs, a short one is counted out */
      var ms = (mv.from === -1 ? 340 : bot ? 125 : 165) * (path.length > 8 ? 0.6 : 1);
      (function step() {
        if (dead || view !== 'play') return;
        if (k >= path.length) { delete moving[i + ':' + t]; se.T[t] = mv.to; paintMarks([]); place(); C.later(function () { luResolve(i, t, mv); }, 90); return; }
        var a = cellAt(i, t, k === 0 ? mv.from : path[k - 1]), b = cellAt(i, t, path[k]);
        se.T[t] = path[k]; if (mv.from !== -1) sfx('step');
        hop(el, a, b, ms, mv.from === -1 ? 1.5 : 0.62, function () { k++; step(); });
      })();
    }
    function luResolve(i, t, mv) {
      if (view !== 'play') return;
      var se = seats[i], p = se.T[t], at = cellAt(i, t, p), caught = p >= 0 && p <= 50 ? victimsAt(i, luRidx(se.q, p)) : [], hold = 120;
      if (caught.length) {
        stat[i].caps += caught.length; sfx('capture'); puff(at); pop(at, 'Caught!', 1000);
        say(nmDo(i) + ' caught ' + (you(caught[0][0]) ? 'you' : seats[caught[0][0]].name) + '!', 'Back to the start for that one.');
        caught.forEach(function (v) {
          var vs = seats[v[0]], el = tokEl(v[0], v[1]), a = cellAt(v[0], v[1], vs.T[v[1]]), b, key = v[0] + ':' + v[1];
          vs.T[v[1]] = -1; b = cellAt(v[0], v[1], -1); moving[key] = true;
          C.anim(RM ? 0 : 640, function (k) { var e = k * k * (3 - 2 * k); setTok(el, lerp(a.x, b.x, e), lerp(a.y, b.y, e), Math.sin(Math.PI * k) * 3, 1, 720 * e); if (k < 1) el.style.zIndex = 800; }, function () { delete moving[key]; place(); });
        });
        hold = 780;
      } else if (p === L_HOME_P) {
        if (firstIn < 0) firstIn = i;
        sfx('home'); bloom({ x: 0.5, y: 0.5 }, 0.3, 900); pop({ x: 0.5, y: 0.5 }, homeOf(i) === se.T.length ? 'All home!' : 'Home!', 1100);
        say(homeOf(i) + ' of ' + se.T.length + ' home', ''); hold = 900;
      } else if (p >= 0 && p <= 50 && LU_SAFE[luRidx(se.q, p)] && mv.from !== -1) { sfx('star'); shine(at); if (!isBot(i)) say('Safe!', 'Nobody can catch you on a star.'); hold = isBot(i) ? 220 : 420; }
      place();
      if (homeOf(i) === se.T.length) { C.later(function () { gameOver(i); }, 700); return; }
      var again = (pc ? enters(die) : die === 6 && sixes < 3) || (LEN.bonus && (caught.length > 0 || p === L_HOME_P));
      if (!again) { C.later(nextTurn, hold); return; }
      C.later(function () {
        if (view !== 'play') return;
        if (die !== 6) sixes = 0;
        var why = pc && enters(die) ? 'A grace!' : die === 6 && !pc ? 'A six!' : p === L_HOME_P ? 'One home!' : 'A capture!';
        say(why, nmDo(i) + (you(i) ? (pc ? ' throw again.' : ' roll again.') : pc ? ' throws again.' : ' rolls again.')); startTurn(true);
      }, hold);
    }
    function nextTurn() { if (view !== 'play') return; if (isBot(cur) && !(seen & 4)) { seen |= 4; mem.seen = seen; luSave(mem); } sixes = 0; cur = (cur + 1) % seats.length; startTurn(); }

    /* =========================================================== SAAP-SIDI */
    var ladAt = {}, snkAt = {};
    SS_LADDERS.forEach(function (l) { ladAt[l.foot] = l; }); SS_SNAKES.forEach(function (n) { snkAt[n.head] = n; });
    function sqAt(sq) { var a = ssXYu(sq); return { x: a.x / 108, y: a.y / 108 }; }
    function ssPath(from, v) {
      var path = [], sq;
      if (from + v <= 100) { for (sq = from + 1; sq <= from + v; sq++) path.push(sq); return path; }
      if (young) return path;                     /* the youngest stay put rather than count backwards */
      for (sq = from + 1; sq <= 100; sq++) path.push(sq);
      for (sq = 99; sq >= 200 - from - v; sq--) path.push(sq);
      return path;
    }
    function ssAfterRoll() {
      var se = seats[cur], path = ssPath(se.pos, die);
      if (!path.length) { say(die + ' is too many.', 'Wait on ' + se.pos + ' for ' + (100 - se.pos) + (se.pos === 99 ? '.' : ' or less.')); C.later(nextTurn, 1300); return; }
      if (young && !isBot(cur)) {
        phase = 'count'; countMiss = 0; countAt = path[path.length - 1]; cursorSq = se.pos;
        say('Count ' + die + '!', 'Start at square ' + se.pos + '. Tap where ' + (you(cur) ? 'you' : 'the token') + ' will land.');
        cells(); return;
      }
      say(isBot(cur) ? String(die) : 'It’s a ' + die + '!', se.pos + die > 100 ? 'Past 100, so it bounces back.' : '');
      ssWalk(cur, path);
    }
    function cells() {
      var c = q('.lu-cursor'), g = q('.lu-target'); if (!c) return;
      c.hidden = phase !== 'count' || cursorSq === seats[cur].pos; g.hidden = phase !== 'count' || countMiss < 2;
      [[c, cursorSq || 1], [g, countAt || 1]].forEach(function (x) { var p = sqAt(x[1]); x[0].style.left = r2(p.x * 100) + '%'; x[0].style.top = r2(p.y * 100) + '%'; });
    }
    function ssTap(sq) {
      if (phase !== 'count') return;
      var se = seats[cur];
      if (sq === countAt) { phase = 'busy'; cells(); say('Yes, ' + sq + '!', ''); ssWalk(cur, ssPath(se.pos, die)); return; }
      countMiss++;
      say('Count again', die + ' steps on from square ' + se.pos + '.' + (countMiss >= 2 ? ' The green square is the one.' : ''));
      if (countMiss >= 2) cursorSq = countAt;
      cells();
    }
    function ssWalk(i, path) {
      var se = seats[i], k = 0, el = tokEl(i, 0);
      moving[i + ':0'] = true; place();
      (function step() {
        if (dead || view !== 'play') return;
        if (k >= path.length) { delete moving[i + ':0']; place(); C.later(function () { ssSettle(i); }, 130); return; }
        var a = sqAt(se.pos), b = sqAt(path[k]); se.pos = path[k]; sfx('step');
        hop(el, a, b, isBot(i) ? 150 : 200, 0.8, function () { k++; step(); });
      })();
    }
    /* a ladder is climbed rung by rung; a snake is slid down, along its own back */
    function ssSettle(i) {
      var se = seats[i], sq = se.pos, l = ladAt[sq], n = snkAt[sq], x = l || n, el = tokEl(i, 0), p, N, a, b, bot = isBot(i);
      if (!x) { ssAfter(i); return; }
      (l ? stat[i].up : stat[i].down).push(x.name);
      sfx(l ? 'ladder' : 'snake'); pop(sqAt(sq), x.name, 1500);
      say(x.name, x.gloss + '.'); sayAloud(x.name + '. ' + x.gloss);
      moving[i + ':0'] = true;
      C.later(function () {
        if (l) {
          a = sqAt(l.foot); b = sqAt(l.top); N = ssRungs(l);
          C.anim(RM ? 0 : N * 135, function (k) { setTok(el, lerp(a.x, b.x, k), lerp(a.y, b.y, k), Math.abs(Math.sin(Math.PI * k * N)) * 0.45, 1, Math.sin(Math.PI * k * N) * 7); if (k < 1) el.style.zIndex = 700; }, landed);
        } else {
          p = ssSpine(n); N = p.length - 1;
          var g = q('.ss-snk[data-n="' + n.name + '"]');
          C.anim(RM ? 0 : 1150, function (k) {
            var e = k * k * (3 - 2 * k), at = e * N, j = Math.min(N - 1, Math.floor(at)), f = at - j;
            setTok(el, lerp(p[j][0], p[j + 1][0], f) / 108, lerp(p[j][1], p[j + 1][1], f) / 108, 0, 1, Math.sin(e * 16) * 16); if (k < 1) el.style.zIndex = 700;
            if (g) g.setAttribute('transform', k < 1 ? 'translate(' + r2(Math.sin(k * 26) * 0.7 * (1 - k)) + ' 0)' : '');
          }, landed);
        }
      }, RM ? 60 : bot ? 620 : 1150);
      function landed() { se.pos = l ? l.top : n.tail; delete moving[i + ':0']; if (l) shine(sqAt(se.pos)); place(); C.later(function () { ssAfter(i); }, bot ? 420 : 760); }
    }
    function ssAfter(i) {
      if (seats[i].pos === 100) {
        sfx('home'); say('The diya is lit!', ''); var fl = q('.ss-flame'); if (fl) C.anim(RM ? 0 : 500, function (k) { fl.setAttribute('transform', 'scale(' + r2(1 + 0.55 * k) + ')'); });
        bloom(sqAt(100), 0.3, 900); C.later(function () { gameOver(i); }, 800); return;
      }
      C.later(nextTurn, 160);
    }
    function toSq(e) {
      var r = board.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width * 108 - 4) / 10), y = Math.floor(((e.clientY - r.top) / r.height * 108 - 4) / 10), br = 9 - y;
      return x < 0 || x > 9 || y < 0 || y > 9 ? 0 : br % 2 === 0 ? br * 10 + x + 1 : br * 10 + (10 - x);
    }
    /* touch a ladder or a snake and it says its name and what it means */
    function meet(e) {
      var r = board.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 108, y = (e.clientY - r.top) / r.height * 108, best = null, bd = 4.5;
      function near2(o, px, py) { var d = Math.sqrt(Math.pow(px - x, 2) + Math.pow(py - y, 2)); if (d < bd) { bd = d; best = o; } }
      SS_SNAKES.forEach(function (n) { ssSpine(n).forEach(function (p) { near2(n, p[0], p[1]); }); });
      SS_LADDERS.forEach(function (l) { var A = ssXYu(l.foot), B = ssXYu(l.top), k; for (k = 0; k <= 20; k++) near2(l, lerp(A.x, B.x, k / 20), lerp(A.y, B.y, k / 20)); });
      var sq = toSq(e); best = ladAt[sq] || snkAt[sq] || best;       /* the square it starts from is its own, whatever lies across it */
      if (!best) return false;
      say(best.name, best.gloss + '.'); sayAloud(best.name + '. ' + best.gloss); return true;
    }

    /* ------------------------------------------------------------ the end */
    function prog(k) { var s = 0; seats[k].T.forEach(function (p) { s += p + 1; }); return s; }
    function gameOver(i) {
      if (view !== 'play') return;
      view = 'over'; phase = 'idle'; winner = i; C.rate = 1; place(); whose();
      var next = '';
      /* Saap-Sidi is the dice alone: it says nothing about how well anybody plays */
      if (mode === 'ludo' && paced && humans && humans < seats.length) { luAdapt(mem, !isBot(i)); if (mem.tier !== tier) next = LU_TIERS[mem.tier].name; luSave(mem); }
      say(you(i) ? 'You did it!' : seats[i].name + ' did it!', '');
      sfx('home'); bloom(mode === 'ludo' ? { x: 0.5, y: 0.5 } : sqAt(100), mode === 'ludo' ? 0.66 : 0.4, 1650, 15);
      /* the ones who are home take a bow, one after another, in the middle of the flower */
      var n = mode === 'ludo' ? seats[i].T.length : 1;
      for (var t = 0; t < n; t++) (function (el, p, t) {
        var c = mode === 'ludo' ? { x: 0.5 + (t - (n - 1) / 2) * 0.105, y: 0.53 } : { x: p.x + 0.02, y: p.y + 0.02 };
        moving[i + ':' + t] = true;
        C.later(function () { C.anim(RM ? 0 : 520, function (k) { setTok(el, lerp(p.x, c.x, k), lerp(p.y, c.y, k), Math.sin(Math.PI * k) * 2.4, lerp(mode === 'ludo' ? 0.66 : 1, mode === 'ludo' ? 1.7 : 1.45, k)); el.style.zIndex = 870 + t; }); }, 170 * t);
      })(tokEl(i, t), spot(i, t), t);
      C.later(function () { finish(next); }, RM ? 500 : 1700);
    }
    function finish(next) {
      var i = winner, w = i >= 0 && !isBot(i), facts = [], me = 0, solo = humans === 1, order;
      var sum = function (f) { return stat.reduce(function (n, s, k) { return n + (solo && isBot(k) ? 0 : f(s)); }, 0); };
      if (mode === 'saapsidi') {
        order = seats.map(function (s, k) { return k; }).sort(function (a, b) { return seats[b].pos - seats[a].pos; });
        if (!solo) order.forEach(function (k) { facts.push({ n: seats[k].name, t: 'square ' + seats[k].pos }); });
        var one = function (L, t) { var o = {}; stat.forEach(function (s, k) { if (!solo || k === me) s[L].forEach(function (x) { o[x] = 1; }); }); Object.keys(o).slice(0, solo ? 3 : 1).forEach(function (x) { facts.push({ n: x, t: t }); }); };
        one('up', solo ? 'lifted you' : 'lifted somebody'); one('down', solo ? 'slid you down' : 'slid somebody down');
      } else {
        order = seats.map(function (s, k) { return k; }).sort(function (a, b) { return a === i ? -1 : b === i ? 1 : homeOf(b) - homeOf(a) || prog(b) - prog(a); });
        if (!solo) order.forEach(function (k) { facts.push({ n: seats[k].name, t: homeOf(k) + ' of ' + seats[k].T.length + ' home' }); });
        else if (!w) facts.push({ n: homeOf(me) + ' of ' + seats[me].T.length, t: 'of yours home' });
        var caps = sum(function (s) { return s.caps; }), six = sum(function (s) { return s.six; });
        if (caps) facts.push({ n: caps, t: caps === 1 ? 'capture' : 'captures' });
        if (!pc && solo && six) facts.push({ n: six, t: six === 1 ? 'six' : 'sixes' });
        if (seats.length > 1 && !solo && firstIn >= 0 && firstIn !== i) facts.push({ n: seats[firstIn].name, t: 'first token home' });
      }
      var rolls = sum(function (s) { return s.rolls; }); facts.push({ n: rolls, t: (pc ? 'throw' : 'roll') + (rolls === 1 ? '' : 's') });
      if (next) facts.push({ n: next, t: 'is how Gattu plays next' });
      var nm = you(i) ? 'You' : seats[i].name;
      kill();
      if (typeof done === 'function') done({ win: w, asked: 0, firstTryRight: 0, facts: facts, order: order.map(function (k) { return seats[k].name; }),
        head: mode === 'saapsidi' ? nm + ' lit the diya' + (w ? '!' : '') : nm + ' got home first' + (w ? '!' : '') });
    }

    /* ------------------------------------------------------------ the "?" and the corners */
    function about() {
      var h, p = function (x) { return '<p class="lu-p">' + x + '</p>'; };
      if (mode === 'saapsidi') h = '<h2>Saap-Sidi</h2>' + p('Saap-Sidi began as <b>Gyan Chaupar</b> — Moksha Patam — where the ladders were virtues and the snakes were slips. “Snakes and Ladders” is the export.') +
        p('Reach 100 exactly. Each ladder lifts you and each snake slides you down, and both say what they are called. Touch one to hear it.');
      else if (pc) h = '<h2>Pachisi</h2>' + p('<b>Pachisi</b> — ' + esc(PACHISI.meaning) + ' — is played across ' + esc(PACHISI.where) + '.') + cowTableHTML() +
        p('A <b>grace</b> — 6, 10 or 25 — can bring a token out of its yard, and you throw again. ' + esc(PACHISI.varies) + ' In many families it is counted differently — ask yours.') +
        p('The throw is Pachisi’s; the board is Ludo’s cross, and here a throw bigger than the steps left still takes a token home.') +
        '<p class="lu-src">Sources: ' + PACHISI.sources.map(function (x) { return esc(x.short); }).join(' · ') + '</p>';
      else h = '<h2>Ludo</h2>' + p('Ludo is <b>Pachisi</b> in a British suit — families across India were racing tokens round the cross-and-circle board long before the boxed version.') +
        p('<b>' + LEN.name + '.</b> ' + esc(LEN.rule)) + p('A 6 brings a token out and rolls again. Land on somebody and they go back to their yard — but nobody is caught on a star.');
      C.hold(true);
      ST.show('<div class="lu-about-card">' + h + p('Played for fun: nothing here pays coins.') + '<button type="button" class="btn gm-aage" data-gm="ok">Back to the game</button></div>', function () { C.hold(false); focusSoft(dieB); });
    }
    /* who sits here: a child of this house, a grown-up or a friend; a face; and, before anyone has moved, a colour */
    function sit(i) {
      var se = seats[i]; if (!se || isBot(i) || (phase !== 'roll' && phase !== 'choose') || isBot(cur)) return;
      var list = [], pics = [];
      luPeople().slice(0, luKids().length + 2).forEach(function (p) { if (p.name === se.name || !seats.some(function (s) { return s.name === p.name; })) { list.push({ id: 'p:' + p.name, label: p.name }); pics.push(artSrc(p.av)); } });
      LU_FACES.forEach(function (f) { list.push({ id: 'f:' + f[0], label: f[1] }); pics.push(artSrc(f[0])); });
      if (!moved && mode === 'ludo') LU_COL.forEach(function (c, k) { if (k !== se.q) { list.push({ id: 'c:' + k, label: c.name }); pics.push(c.hex); } });
      C.hold(true);
      var el = ST.ask({ head: 'Who sits here?', now: 'p:' + se.name, options: list }, function (v) {
        C.hold(false); if (v) reseat(i, v.slice(0, 1), v.slice(2)); focusSoft(phase === 'choose' ? q('.lu-choice') : dieB);
      });
      if (!el) return;
      el.querySelector('.gx-card').classList.add('lu-pick');
      Array.prototype.forEach.call(el.querySelectorAll('.gx-opt'), function (b, k) { var x = pics[k]; b.insertAdjacentHTML('afterbegin', !x ? '' : x.charAt(0) === '#' ? '<i style="background:' + x + '"></i>' : '<img src="' + esc(x) + '" alt="">'); });
    }
    function reseat(i, k, v) {
      var se = seats[i], p;
      if (k === 'p') { p = luPeople().filter(function (x) { return x.name === v; })[0]; if (p) { se.name = p.name; se.kid = !!p.kid; se.av = (mem.faces || {})[p.name] || p.av; } }
      else if (k === 'f') { se.av = v; mem.faces = mem.faces || {}; mem.faces[se.name] = v; luSave(mem); }
      else { p = seats.filter(function (x) { return x.q === +v; })[0]; if (p) p.q = se.q; se.q = +v; var o = D.createElement('div'); o.innerHTML = luBoardSVG(seats, pc); board.replaceChild(o.firstChild, board.firstChild); }
      drawSeats(); whose(); if (phase === 'choose') { moves.forEach(function (m) { describe(cur, m); }); renderChoices(); paintMarks(); place(); } else say(you(cur) ? 'Your roll' : seats[cur].name + ', roll!', '');
    }

    /* ------------------------------------------------------------ input: touch and keys, both whole */
    function hurry() { if (view === 'play' && isBot(cur) && C.rate === 1) { C.rate = 4; return true; } return false; }
    function shake() { if (RM) return; C.anim(320, function (k) { dieB.style.transform = k < 1 ? 'rotate(' + r2(Math.sin(k * Math.PI * 4) * 9 * (1 - k)) + 'deg)' : ''; }); }
    on(host, 'click', function (e) {
      if (dead || ST.busy() || (e.target.closest && e.target.closest('.gx-sheet'))) return;
      var go = e.target.closest ? e.target.closest('[data-go]') : null, what = go && go.getAttribute('data-go'), onBoard = board.contains(e.target);
      if (view !== 'play') return;
      if (what === 'about') { about(); return; }
      if (hurry()) return;
      if (phase === 'choose' && onBoard) {
        /* the nearest token or landing place, so a finger need not be exact on a small board */
        var r = board.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, best = -1, bd = Math.max(30, S / BW * 1.1);
        moves.forEach(function (mv, k) { [mv.from, mv.to].forEach(function (p) { var a = cellAt(cur, mv.t, p), d = Math.sqrt(Math.pow(a.x * S - x, 2) + Math.pow(a.y * S - (p === mv.from ? S / 60 : 0) - y, 2)); if (d < bd) { bd = d; best = k; } }); });
        if (best >= 0) { pick(best); return; }
      }
      if (phase === 'count' && onBoard) { var sq = toSq(e); if (sq) { cursorSq = sq; ssTap(sq); } return; }
      if (what === 'pick') { pick(+go.getAttribute('data-v')); return; }
      if (what === 'seat') { sit(+go.getAttribute('data-v')); return; }
      if (phase !== 'roll') return;
      if (what === 'roll' || turn.contains(e.target)) roll();               /* the whole block is the die's */
      else if (onBoard && !(mode === 'saapsidi' && meet(e))) shake();       /* "it is this you want" */
    });
    on(D, 'keydown', function (e) {
      if (dead || ST.busy() || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!host.isConnected) { kill(); return; }
      var k = e.key, tg = e.target, ctl = tg && tg.closest && tg.closest('button,a,input,textarea,select'), enter = k === 'Enter' || k === ' ' || k === 'Spacebar', arrow = /^Arrow/.test(k), fwd = k === 'ArrowRight' || k === 'ArrowDown';
      if (ctl && /^(INPUT|TEXTAREA|SELECT)$/.test(ctl.tagName)) return;
      if (view !== 'play') return;
      if (phase === 'choose') {
        if (/^[1-9]$/.test(k) && moves[+k - 1]) { e.preventDefault(); pick(+k - 1); }
        else if (arrow) { e.preventDefault(); sel = (sel + (fwd ? 1 : moves.length - 1)) % moves.length; renderChoices(); place(); paintMarks(); focusSoft(host.querySelectorAll('.lu-choice')[sel]); }
        else if (enter && !ctl) { e.preventDefault(); pick(sel); }
        return;
      }
      if (phase === 'count') {
        if (arrow) { e.preventDefault(); cursorSq = Math.max(1, Math.min(100, cursorSq + (k === 'ArrowRight' || k === 'ArrowUp' ? 1 : -1))); cells(); }
        else if (enter && !(ctl && !host.contains(ctl))) { e.preventDefault(); if (!e.repeat) ssTap(cursorSq); }
        return;
      }
      if (arrow) { e.preventDefault(); if (phase === 'roll' && !isBot(cur)) shake(); return; }
      if (!enter || (ctl && ctl !== dieB)) return;                           /* a focused button is its own */
      e.preventDefault(); if (e.repeat) return;
      if (!hurry() && phase === 'roll') roll();
    });

    function kill() { if (dead) return; dead = true; C.kill(); while (offs.length) offs.pop()(); try { if (W.speechSynthesis) W.speechSynthesis.cancel(); } catch (e) {} }

    whose(); drawSeats(); if (!pc) turnCube(0, 0); ST.onRoom(layout); startTurn();
    /* for the checks: the state a browser reads, never shown */
    host.__ludo = { get phase() { return phase; }, get view() { return view; }, get cur() { return cur; }, get moves() { return moves; }, get seats() { return seats; }, get tier() { return tier; },
      get pachisi() { return pc; }, get thrown() { return thrown; }, get die() { return die; }, get log() { return tlog; }, get mode() { return mode; }, get len() { return LEN; }, get rate() { return C.rate; }, get winner() { return winner; },
      at: function (i, t, p) { var a = mode === 'ludo' ? cellAt(i, t, p == null ? seats[i].T[t] : p) : sqAt(p == null ? seats[i].pos : p), r = board.getBoundingClientRect(); return { x: r.left + a.x * r.width, y: r.top + a.y * r.height }; },
      redraw: function () { drawSeats(); } };
    kill.destroy = kill;
    return kill;
  }

  /* ==================================================================
     REGISTRY — push, never replace: games.js owns the array.
     ================================================================== */
  /* for tools/check-ludo.js: the real rules, not copies */
  W.IND_GAMES_TEST = W.IND_GAMES_TEST || {};
  W.IND_GAMES_TEST.ludoAdapt = luAdapt;
  W.IND_GAMES_TEST.pachisi = PACHISI;
  W.IND_GAMES_TEST.rollDie = rollDie;
  W.IND_GAMES_TEST.throwCowries = throwCowries;

  W.IND_GAMES.push(
    { id: 'ludo', name: 'Ludo', sub: 'the family race board, with Saap-Sidi inside', icon: 'game', minutes: 10, tag: 'Race',
      teaches: false, c: '#3b6fd4', c2: '#d94f3d',
      how: 'Roll, hop round and get your tokens home.',
      blurb: 'Pachisi in a British suit, for two to four round one phone — Gattu plays at three tiers. Saap-Sidi, the board that began as Gyan Chaupar, is inside. Played for fun.',
      setup: ludoSetup,
      engine: ludo },
    /* Saap-Sidi's old card, kept so an old link still opens. hide: the Play hub never shows it. */
    { id: 'saapsidi', name: 'Saap-Sidi', sub: 'Gyan Chaupar, inside Ludo', icon: 'game', minutes: 5, tag: 'Board',
      teaches: false, hide: true, c: '#149a6d', c2: '#e8912d',
      how: 'Race to 100. Every ladder is a virtue, and every snake a little slip.',
      blurb: 'The board that began as Gyan Chaupar: every ladder a virtue, every snake a little slip. Now a choice inside Ludo.',
      setup: function () { return [ask('saapsidi', 'who', 'Who plays', 'g', whoOptions)]; },
      engine: function (host, opts, done) {
        var o = {}, k;
        for (k in (opts || {})) if (opts.hasOwnProperty(k)) o[k] = opts[k];
        o.mode = 'saapsidi';
        return ludo(host, o, done);
      } }
  );

  injectCSS();
})();
