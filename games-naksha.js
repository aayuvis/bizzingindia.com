/* Bizzing India — PLAY · Naksha (games spec §4.3, docs/32, docs/34).

   THE MAP IS THE SCREEN. India sits on the stage's own sea, as big as the screen allows, with one short
   question over it. A crow — the game's character — flies to the place that was tapped and leaves something
   there. Every place found keeps its own colour, so by the end of a round the plain map is a patchwork the
   child filled in. Five levels, five things to do:

     L1 Dhoondho   "Where is Rajasthan?" Nine big states, the largest first, and last a small one, which
                   is what teaches the zoom.
     L2 Rajdhani   The crow's letters. Three at a time, each addressed to a capital; the child chooses
                   which to deliver first, and taps (or drags it to) the state. The capital's dot appears
                   only AFTER — before it, the dot would be the answer.
     L3 Pehchaano  A picture postcard: a painting of one place and one line about it, and up to two more
                   clues for the asking. Every clue that names its own state, its capital or another
                   state is dropped.
     L4 Padosi     The map leans in on one state; tap every state that touches it, and each fills a place
                   in the ring. The neighbours are app/data-naksha.js, computed from the outlines by
                   tools/build-naksha.js. The last one asked has the most.
     L5 Nadi       A paper boat. The states a river passes are lit and named; tap them in the order it
                   flows and the crow's boat goes from one to the next. The order is app/data-rivers.js,
                   each course read from a government source and checked against the map's own neighbours.
                   The names are on the map, the ORDER is the question, so the question never lists them.
                   No river line is drawn — the map data has none, and a line typed here would be a
                   boundary-like mark nobody sourced.

   THE MAP RULES (CLAUDE.md, binding). The outlines are map-data.js's, byte for byte: the Survey of India
   depiction, J&K whole, for every child in every locale. No border ever draws itself, pulses, moves or is
   "won": only a FILL changes, at once and without motion, and its outline never does
   (tools/check-naksha.js snapshots every path's d and stroke across a whole round). Zooming moves the
   camera, never a line. The cursor, the rings on the tiny territories, the crow and its pictures are
   separate marks laid over the map.

   WHAT WAS FOUND ON OTHER DAYS IS NEVER ON THE MAP WHILE A QUESTION IS OPEN. A tint left from yesterday
   would say "not this one" (or, for a state being asked again, "this one"). It is shown once, after the
   last answer: the child's whole map so far.

   A FINGER IN A CROWD LOOKS CLOSER. On a phone the north-eastern states are 16 px across. A touch where
   small states crowd together zooms in there first and answers nothing; the next touch answers. A mouse
   is precise and always answers. Two fingers, the buttons and + − 0 zoom as well.

   Contract (docs/32): engine(host, opts, done). opts.answer() once per item at the first attempt; the host
   plays right/wrong from those reports. A wrong first tap HOLDS on the stage's sheet until Aage, and the
   item comes back once more before the round ends (a retry is not reported again). Keyboard: arrows walk
   the crow over the states in reading order, Enter taps, a letter jumps (from L2 — at L1 it would spell out
   the answer), 1–3 choose a letter, + − 0 zoom. Plain script, no modules. */

(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : null;
  if (!W) return;
  var D = W.document;

  var CSS = [
    /* the board: edge to edge on the stage; in a chapter of the saga (or alone) a panel of its own */
    '.nk{position:absolute;top:0;bottom:0;left:calc(50% - 50vw);width:100vw;overflow:hidden;color:var(--gi);font-family:var(--body);-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}',
    '.nk.alone{--g:#4FC3F7;--g2:#7AD3FA;--gi:#14161A;--btn:#14161A;--btn-t:#FFFDF8;--block:#FFFDF8;--edge:rgba(20,22,26,.2);--soft:rgba(20,22,26,.13);--ok:#8BE04E;--text:#14161A;',
    '  --k1:#FFC233;--k2:#FF8FB1;--k3:#9DB8FF;--k4:#C6F065;--k5:#FFB07A;--k6:#C9A7FF;--k7:#7FE3F2;position:relative;left:0;width:100%;border-radius:22px;background:var(--g)}',
    '[data-mode="night"] .nk.alone{--g:#123F5C;--g2:#184F73;--gi:#F7F5EF;--btn:#FFC233;--btn-t:#14161A;--block:#1D2127;--edge:rgba(0,0,0,.42);--soft:rgba(255,255,255,.15);--text:#F7F5EF}',
    '.nk-map{position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none;cursor:pointer;outline:none}',
    '.nk-map:focus-visible~.nk-air .nk-crow img{filter:drop-shadow(0 0 3px var(--block)) drop-shadow(0 0 3px var(--block)) drop-shadow(0 0 2px var(--gi))}',
    '.nk-shade{fill:var(--edge);stroke:none;pointer-events:none}',
    '.nk-outline{fill:var(--block);stroke:none}',
    '.nk-st{fill:var(--block);stroke:var(--gi);stroke-opacity:.5;stroke-width:1.1;vector-effect:non-scaling-stroke;stroke-linejoin:round}',
    '.nk-st.nk-lit{fill:var(--k1);fill-opacity:.42}',
    '.nk-st.nk-tgt{fill:var(--gi)}',
    '.nk-st.nk-past{fill-opacity:.5}',
    '.nk-st.nk-no{fill:var(--gi);fill-opacity:.32}',
    '.nk-st.nk-ok{fill:var(--ok)}',
    '.nk-st.nk-hot{fill:var(--k1);fill-opacity:.38}',
    '@media (hover:hover){.nk-st:not(.nk-in):not(.nk-no):not(.nk-ok):not(.nk-tgt):not(.nk-lit):not(.nk-past):hover{fill:var(--k1);fill-opacity:.38}}',
    '.nk-ring{fill:none;stroke:var(--gi);stroke-opacity:.42;stroke-width:1.5;vector-effect:non-scaling-stroke;pointer-events:none}.nk-ring.on{fill-opacity:1}',
    '.nk-sea{fill:var(--gi);fill-opacity:.5;font-family:var(--body);font-weight:700;font-style:italic;text-anchor:middle;pointer-events:none}',
    '.nk-cur{fill:none;stroke:var(--gi);stroke-width:4;vector-effect:non-scaling-stroke;pointer-events:none}',
    '.nk-cur2{fill:none;stroke:var(--block);stroke-width:9;vector-effect:non-scaling-stroke;pointer-events:none}',
    '.nk-lab{fill:#14161A;stroke:#FFFDF8;stroke-opacity:.92;paint-order:stroke;stroke-linejoin:round;font-family:var(--display);font-weight:900;letter-spacing:-.02em;text-anchor:middle;pointer-events:none}',
    '.nk-lab.of-tgt{fill:#FFFDF8;stroke:#14161A;stroke-opacity:1}',   /* the state asked about is dark: its name is light, with a dark edge for where it runs over a neighbour */
    '.nk-cap{fill:#14161A;stroke:#FFFDF8;stroke-width:3;vector-effect:non-scaling-stroke;pointer-events:none}',
    '.nk-num{fill:#14161A;stroke:#FFFDF8;stroke-width:2.5;vector-effect:non-scaling-stroke;pointer-events:none}.nk-numt{fill:#FFFDF8;font-family:var(--display);font-weight:900;text-anchor:middle;pointer-events:none}',
    /* the question: over the map, on the sea's own colour, so the map can slide under it */
    '.nk-ask{position:absolute;left:0;right:0;top:0;z-index:3;display:flex;flex-direction:column;align-items:center;gap:6px;box-sizing:border-box;padding:2px 14px 16px;text-align:center;pointer-events:none}.nk.near .nk-ask{background:linear-gradient(var(--g) 84%,transparent)}',
    '.nk-ask>*{pointer-events:auto}.nk-ask.away{visibility:hidden}',
    '.nk-kick{margin:0;font:700 17px/1.2 var(--body);color:var(--gi)}',
    '.nk-row{display:flex;align-items:center;justify-content:center;gap:10px;max-width:100%}',
    '.nk-row.nk-top{width:100%;max-width:560px;justify-content:space-between}',
    '.nk-q{margin:0;min-width:0;font:900 clamp(38px,11.4vw,60px)/.98 var(--display);letter-spacing:-.05em;color:var(--gi);text-wrap:balance}',
    '.nk-q.long{font-size:clamp(28px,8vw,46px)}.nk-q.route{font-size:22px;line-height:1.15;letter-spacing:-.02em}',
    '.nk-say{flex:none;display:grid;place-items:center;width:48px;height:48px;padding:0;border:0;border-radius:50%;background:var(--soft);color:var(--gi);cursor:pointer}',
    '.nk-say svg{width:24px;height:24px}',
    '.nk-b{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:4px 16px;border:0;border-radius:18px;background:var(--soft);color:var(--gi);font:800 16px/1.1 var(--body);cursor:pointer}',
    '.nk-say:focus-visible,.nk-b:focus-visible,.nk-letter:focus-visible,.nk-zb:focus-visible{outline:4px solid var(--gi);outline-offset:2px}',
    '.nk-say:active,.nk-b:active,.nk-letter:active,.nk-zb:active{transform:translateY(2px)}',
    /* L2: the letters */
    '.nk-letters{display:flex;flex-wrap:wrap;justify-content:center;gap:9px;width:100%}',
    '.nk-letter{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:48px;padding:5px 14px 5px 10px;border:0;border-radius:16px;background:var(--soft);color:var(--gi);font:900 17px/1.05 var(--display);letter-spacing:-.02em;cursor:pointer;touch-action:none;order:2}',
    '.nk-letter svg{flex:none;width:30px;height:22px}',
    '.nk-letter.on{order:1;flex:0 0 auto;max-width:100%;min-height:72px;padding:9px 22px 9px 16px;border-radius:22px;background:var(--block);box-shadow:0 6px 0 var(--edge);color:var(--text);font-size:clamp(30px,9vw,44px);letter-spacing:-.045em}',
    '.nk-letter.on.long{font-size:clamp(23px,6.7vw,34px)}.nk-letter.on svg{width:50px;height:37px}',
    '.nk-letters i{order:1;flex:1 0 100%;height:0}',
    '.nk-ghost{position:absolute;left:0;top:0;z-index:6;width:76px;height:76px;margin:-84px 0 0 -38px;pointer-events:none}',
    /* L3: the postcard */
    '.nk-card{display:flex;align-items:stretch;gap:0;width:100%;max-width:560px;margin:0;border-radius:20px;overflow:hidden;background:var(--block);color:var(--text);box-shadow:0 6px 0 var(--edge);text-align:left}',
    '.nk-card img{display:block;flex:none;width:42%;object-fit:cover;background:var(--soft)}',
    '.nk-card figcaption{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;padding:11px 14px;font:600 15.5px/1.32 var(--body)}',
    '.nk-card b{display:block;font:900 19px/1.08 var(--display);letter-spacing:-.03em;margin-bottom:3px}',
    '.nk.tall .nk-card{flex-direction:column;max-width:420px}.nk.tall .nk-card img{width:100%;height:auto;aspect-ratio:16/8.4}.nk.tall .nk-card figcaption{font-size:16.5px}',
    /* L4 and L5: the ring that fills */
    '.nk-slots{display:flex;flex-wrap:wrap;justify-content:center;gap:7px;margin:0;padding:0;list-style:none}',
    '.nk-slot{display:grid;place-items:center;width:42px;height:42px;border-radius:50%;background:var(--soft);color:var(--gi);font:900 18px/1 var(--display)}',
    '.nk-slot.on{background:var(--c,var(--k1));color:#14161A}.nk-slot svg{width:28px;height:28px;fill:#14161A}',
    /* the ways to look closer */
    '.nk-zoom{position:absolute;right:14px;top:14px;z-index:4;display:flex;gap:8px}',
    '.nk-zb{display:grid;place-items:center;width:50px;height:50px;padding:0;border:0;border-radius:17px;background:var(--block);box-shadow:0 4px 0 var(--edge);color:var(--text);cursor:pointer}.nk-zb[hidden]{display:none}',
    '.nk-zb svg{width:24px;height:24px}.gx-held .nk-zoom,.gx-held .nk-tip,.nk[data-end] .nk-zoom{display:none}',
    /* the crow, what it carries, and the picture it leaves */
    '.nk-air{position:absolute;left:0;top:0;right:0;bottom:0;z-index:2;overflow:hidden;pointer-events:none}',
    '.nk-crow{position:absolute;left:0;top:0;width:var(--cw,64px);height:var(--cw,64px);margin:calc(var(--cw,64px)*-.93) 0 0 calc(var(--cw,64px)*-.5);will-change:transform}',
    '.nk-crow.fly{transition:transform .4s cubic-bezier(.45,.05,.3,1)}.nk-crow.hop{transition:transform .17s ease-out}',
    '.nk-crow>span{display:block;width:100%;height:100%}.nk-crow.fly>span{animation:nk-arc .4s ease-in-out}.nk-crow.yes>span{animation:nk-joy .5s ease-out}.nk-crow.oh>span{animation:nk-tilt .5s ease-out}',
    '.nk-crow img{display:block;width:100%;height:100%;filter:drop-shadow(0 5px 4px rgba(20,22,26,.25))}.nk-crow.flip img{transform:scaleX(-1)}',
    '[data-mode="night"] .nk-crow img{filter:drop-shadow(0 0 1.5px #FFFDF8) drop-shadow(0 0 1.5px #FFFDF8)}',
    '.nk-crow i{position:absolute;left:6%;bottom:-8%;width:52%;height:40%;display:block}.nk-crow.flip i{left:auto;right:6%}.nk-crow i svg{display:block;width:100%;height:100%}',
    '.nk-crow i.boat{left:-14%;right:auto;bottom:-24%;width:128%;height:52%}',
    '.nk-pic{position:absolute;left:0;top:0;width:var(--pw,92px);height:var(--pw,92px);margin:calc(var(--pw,92px)*-1.13) 0 0 calc(var(--pw,92px)*-.5)}',
    '.nk-pic>span{display:block;position:relative;width:100%;height:100%;transform-origin:50% 113%;animation:nk-drop .26s cubic-bezier(.2,1.4,.5,1) both}',
    '.nk-pic>span:before{content:"";position:absolute;left:50%;bottom:-11%;width:30%;height:30%;margin-left:-15%;border-radius:4px;background:#FFFDF8;transform:rotate(45deg)}',
    '.nk-pic img{position:relative;display:block;box-sizing:border-box;width:100%;height:100%;object-fit:cover;border-radius:50%;border:5px solid #FFFDF8;background:#FFFDF8}',
    '.nk-pic.under{margin-top:calc(var(--pw,92px)*.13)}.nk-pic.under>span{transform-origin:50% -13%}.nk-pic.under>span:before{bottom:auto;top:-11%}',
    '.nk-tip{position:absolute;left:50%;bottom:16px;z-index:5;transform:translateX(-50%);box-sizing:border-box;max-width:calc(100% - 28px);margin:0;padding:11px 18px;border-radius:18px;background:var(--block);color:var(--text);box-shadow:0 4px 0 var(--edge);font:700 16px/1.25 var(--body);text-align:center;pointer-events:none}.nk-tip[hidden]{display:none}',
    '.nk-hand{position:absolute;left:0;top:0;width:64px;height:64px;margin:-6px 0 0 -20px;animation:nk-tap 1.5s ease-in-out 2 both}',
    '.nk-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
    '.nk:not(.wide) .nk-tip{left:14px;transform:none;max-width:62%;text-align:left}',
    /* a wide screen: the question on the left, the map has the rest, and the sheet comes up under the question */
    '.nk.wide .nk-ask{right:auto;bottom:auto;width:var(--aw,360px);align-items:flex-start;text-align:left;gap:12px;padding:12px 10px 24px 26px}.nk.wide.near .nk-ask{bottom:0;background:linear-gradient(90deg,var(--g) 90%,transparent)}',
    '.nk.wide .nk-row,.nk.wide .nk-letters,.nk.wide .nk-slots{justify-content:flex-start}.nk.wide .nk-row{flex-wrap:wrap}',
    '.nk.wide .nk-kick{font-size:19px}.nk.wide .nk-q{font-size:clamp(40px,4.6vw,66px)}.nk.wide .nk-q.long{font-size:clamp(32px,3.4vw,48px)}.nk.wide .nk-q.route{font-size:24px}',
    '.nk.wide .nk-letters{flex-direction:column;align-items:flex-start}.nk.wide .nk-letters i{display:none}.nk.wide .nk-letter.on{order:0;font-size:clamp(28px,3vw,42px)}.nk.wide .nk-letter.on.long{font-size:clamp(22px,2.2vw,31px)}.nk.wide .nk-letter{order:0}.nk.wide:not(.low) .nk-letter:not(.on){min-height:56px;font-size:21px}',
    '.nk.wide .nk-card{flex-direction:column;max-width:none}.nk.wide .nk-card img{width:100%;height:auto;aspect-ratio:16/9}.nk.wide .nk-card figcaption{font-size:17px;padding:14px 18px 16px}.nk.wide .nk-card b{font-size:23px}',
    '.nk.wide .nk-slot{width:50px;height:50px}.nk.wide .nk-slot svg{width:34px;height:34px}.nk.wide .nk-zoom{top:18px;right:22px}',
    '.nk.low .nk-ask{gap:6px;padding-top:2px}.nk.low .nk-q{font-size:32px}.nk.low .nk-q.long{font-size:25px}.nk.low .nk-kick{font-size:15px}.nk.low .nk-card{flex-direction:row}.nk.low .nk-card img{width:38%;aspect-ratio:auto}.nk.low .nk-card figcaption{font-size:14px;padding:8px 10px}.nk.low .nk-card b{font-size:16px}',
    '.nk.low .nk-letter.on{min-height:54px;font-size:24px}.nk.low .nk-letter.on svg{width:36px;height:27px}',
    '.nk-side>.gx-sheet{justify-content:flex-start;padding-left:calc(50vw - 50vw + 18px)}.nk-side>.gx-sheet .gx-card{width:var(--nk-aw,380px)}',
    '@media (max-height:480px){.nk-side>.gx-sheet .gx-card{max-height:calc(100vh - 58px);margin-bottom:6px;padding:12px 14px;border-radius:22px}.nk-side .gx-card .gm-ans{font-size:21px}.nk-side .gx-card .gm-teach{margin-top:4px;font-size:14.5px;line-height:1.3}.nk-side .gx-card .gm-src{margin-top:4px;font-size:13px;line-height:1.25}.nk-side .gx-card .gm-aage{position:sticky;bottom:0;min-height:46px;margin-top:8px;font-size:19px;border-radius:16px}}',
    '.nk-course{font:700 18px/1.4 var(--body);letter-spacing:0}',
    '@keyframes nk-arc{50%{transform:translateY(-34px)}}@keyframes nk-joy{35%{transform:translateY(-22%) rotate(-5deg)}}@keyframes nk-tilt{40%{transform:rotate(-11deg)}}',
    '@keyframes nk-drop{from{transform:scale(.2);opacity:0}to{transform:none;opacity:1}}@keyframes nk-tap{0%{transform:translate(26px,44px);opacity:0}25%{opacity:1}55%{transform:none}65%{transform:scale(.86)}78%{transform:none;opacity:1}100%{transform:none;opacity:0}}',
    '.nk.still *{animation:none!important;transition:none!important}',
    '@media (prefers-reduced-motion:reduce){.nk *{animation:none!important;transition:none!important}}'
  ].join('\n');

  function injectCSS() {
    if (!D || D.getElementById('nk-css')) return;
    var s = D.createElement('style'); s.id = 'nk-css'; s.textContent = CSS; D.head.appendChild(s);
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function firstSentence(s) {
    s = String(s || '').trim();
    var m = /^(.+?[.!?])(\s|$)/.exec(s);
    return m ? m[1] : s;
  }
  function count(s) { return String(s || '').split(/\s+/).filter(function (w) { return /[A-Za-z0-9]/.test(w); }).length; }

  /* area of a path, for "the big states first" */
  function areaOf(d) {
    var total = 0;
    String(d).split(/M/).forEach(function (part) {
      var n = (part.match(/-?\d+(?:\.\d+)?/g) || []).map(Number), a = 0, k;
      for (k = 0; k + 3 < n.length; k += 2) a += n[k] * n[k + 3] - n[k + 2] * n[k + 1];
      if (n.length >= 6) a += n[n.length - 2] * n[1] - n[0] * n[n.length - 1];
      total += Math.abs(a) / 2;
    });
    return total;
  }

  var MODES = ['find', 'capital', 'clue', 'neighbours', 'river'];
  var MODE_ALIAS = { dhoondho: 'find', find: 'find', rajdhani: 'capital', capital: 'capital', capitals: 'capital',
    pehchaano: 'clue', clue: 'clue', clues: 'clue', padosi: 'neighbours', neighbours: 'neighbours', neighbors: 'neighbours',
    nadi: 'river', river: 'river', rivers: 'river', yatra: 'yatra', route: 'yatra' };
  var N = { find: 10, capital: 9, clue: 8, neighbours: 6, river: 6 };
  var TINY_MAX = 40;    /* map units: a territory smaller than this gets an enlarged hit zone and a ring */
  var LAND = { x: 38, y: 21, w: 928, h: 1071 };    /* where the land is, read off IND_MAP.bbox when the map is there */
  var PERCH = [682, 928];    /* open sea in the Bay of Bengal, between Odisha and the Andamans */

  /* small flat drawings, in the style of the Play tiles */
  var INK = '#14161A', CREAM = '#FFFDF8';
  var ENV = '<svg viewBox="0 0 60 44" aria-hidden="true"><rect x="2" y="2" width="56" height="40" rx="7" fill="#FFC233"/><path d="M4 7l26 19L56 7" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/><circle cx="30" cy="27" r="6" fill="#B3261E"/></svg>';
  var BOAT = '<svg viewBox="0 0 120 52" aria-hidden="true"><path d="M4 12l24 34h64l24-34-36 12H40z" fill="' + CREAM + '"/><path d="M4 12l36 12-12 22zM116 12L80 24l12 22z" fill="#D9DCE2"/><path d="M40 24h40" stroke="' + INK + '" stroke-opacity=".25" stroke-width="2"/></svg>';
  var HAND = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 6a6 6 0 0112 0v22l15 4a8 8 0 016 9l-2 12a10 10 0 01-10 8H28a10 10 0 01-8-4L7 42a5 5 0 017-7l6 5z" fill="' + CREAM + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/></svg>';
  function ic(d, s) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (s || 2.8) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var I_IN = ic('<path d="M12 5v14M5 12h14"/>', 3.2), I_OUT = ic('<path d="M5 12h14"/>', 3.2), I_ALL = ic('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', 2.8);
  var I_SAY = ic('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9a4.2 4.2 0 010 6M18.6 6.4a8 8 0 010 11.2"/>', 2.2);

  /* EACH STATE'S OWN COLOUR. Five of the stage's block colours (the lime is left out because green on this map
     means "here it is", and the seventh because it is the sea's own blue), given out so that no two states that
     touch are alike — worked out from the neighbours, never typed. Two that look close (the yellow and the
     peach, the periwinkle and the lilac) are kept apart as well where it can be. */
  function colours(codes, NB) {
    var near = { '1-5': 1, '5-1': 1, '3-6': 1, '6-3': 1, '2-5': 1, '5-2': 1 }, col = {}, use = {}, left = codes.slice(), K = [1, 2, 6, 5, 3];
    function seen(c) { var s = {}; (NB[c] || []).forEach(function (n) { if (col[n]) s[col[n]] = 1; }); return s; }
    while (left.length) {
      left.sort(function (a, b) { return Object.keys(seen(b)).length - Object.keys(seen(a)).length || (NB[b] || []).length - (NB[a] || []).length || (a < b ? -1 : 1); });
      var c = left.shift(), s = seen(c), best = 0, bs = 1e9;
      K.forEach(function (k) {
        if (s[k]) return;
        var v = (use[k] || 0) * 0.6; Object.keys(s).forEach(function (o) { if (near[o + '-' + k]) v += 4; });
        if (v < bs) { bs = v; best = k; }
      });
      col[c] = best || 4; use[col[c]] = (use[col[c]] || 0) + 1;
    }
    return col;
  }

  function naksha(host, opts, done) {
    opts = opts || {};
    injectCSS();
    var M = W.IND_MAP, GEO = (W.IND_GEO && W.IND_GEO.states) || {}, INFO = W.IND_STATES || {};
    var NB = (W.IND_NAKSHA && W.IND_NAKSHA.neighbours) || {};
    var stage = W.IND_STAGE.use(host, opts);
    var still = !!(opts.calm || opts.reduced), full = host.classList.contains('gx-body');
    var finished = false, dead = false;
    function finish(res) { if (finished) return; finished = true; teardown(); done(res); }
    if (!M || !M.paths) {
      host.innerHTML = '<div class="nk alone" style="height:200px"><div class="nk-ask"><h2 class="nk-q long">The map has not loaded yet.</h2></div></div>';
      return function () {};
    }

    var level = Math.max(1, Math.min(5, parseInt(opts.level, 10) || 1));
    var scope = opts.scope && (opts.scope.mode || opts.scope.set) ? opts.scope : null;
    var mode = scope && MODE_ALIAS[String(scope.mode || '').toLowerCase()] || MODES[level - 1];
    if (scope && typeof scope.mode === 'number') mode = MODES[Math.max(1, Math.min(5, scope.mode)) - 1];
    var only = scope && scope.set && scope.set.length ? scope.set.slice() : null;
    /* what this child found on other days: the host's own record (the long count's ids) */
    var met = {}; (opts.met || []).forEach(function (c) { met[c] = 1; });
    var again = (opts.again || []).map(String);

    /* ---------------------------------------------------------------- territories */
    var CODES = Object.keys(M.paths).filter(function (c) { return GEO[c]; });
    var hasLD = !!(GEO.LD && M.capitals && M.capitals.LD);
    var ALL = CODES.concat(hasLD ? ['LD'] : []);
    function name(c) { return (GEO[c] && GEO[c].name) || c; }
    function anchor(c) {
      if (c === 'LD') return [M.capitals.LD[0], M.capitals.LD[1]];
      var a = (M.anchors || {})[c]; if (a) return [a[0], a[1]];
      var b = (M.bbox || {})[c]; return b ? [b[0] + b[2] / 2, b[1] + b[3] / 2] : [500, 550];
    }
    function bbox(c) { var a = anchor(c); return c !== 'LD' && (M.bbox || {})[c] || [a[0] - 12, a[1] - 12, 24, 24]; }
    /* Daman and Diu, and Dadra and Nagar Haveli, are one union territory since 2020 (data-geo.js says so):
       two places to find on the map, one in the count — which makes the 28 states and 8 union territories 36 */
    function setId(c) { return c === 'DN' ? 'DD' : c; }
    var AREA = {}, TINY = [], SMALL = {};
    ALL.forEach(function (c) {
      var b = bbox(c); AREA[c] = c === 'LD' ? 0 : areaOf(M.paths[c]);
      if (c === 'LD' || c === 'PY' || Math.max(b[2], b[3]) < TINY_MAX) TINY.push(c);
      SMALL[c] = c === 'LD' || c === 'PY' ? 10 : Math.min(b[2], b[3]);
    });
    var COL = colours(ALL, NB);
    function ink(c) { return 'var(--k' + COL[c] + ')'; }
    /* the keyboard's reading order: rows of the map, top to bottom, each left to right */
    var ORDER = ALL.slice().sort(function (a, b) {
      var A = anchor(a), B = anchor(b), ra = Math.floor(A[1] / 70), rb = Math.floor(B[1] / 70);
      return ra !== rb ? ra - rb : A[0] - B[0];
    });

    /* ------------------------------------------------------- leak rules for clues */
    function leakWords(c, nameOnly) {
      var g = GEO[c] || {}, out = [];
      String(g.name || '').split(/[^A-Za-z]+/).forEach(function (w) {
        if (w.length >= 3 && !/^(pradesh|islands|nagar|haveli|and)$/i.test(w)) out.push(w.slice(0, Math.min(5, w.length)));    /* Goa is three letters */
      });
      if (!nameOnly) String(g.capital || (INFO[c] || {}).capital || '').split(/[^A-Za-z]+/).forEach(function (w) {
        if (w.length >= 4 && !/^(summer|winter)$/i.test(w)) out.push(w);
      });
      return out;
    }
    function leaks(text, c, nameOnly) {
      var t = String(text || '').toLowerCase();
      return leakWords(c, nameOnly).some(function (w) { return t.indexOf(w.toLowerCase()) >= 0; });
    }
    var NAMES = ALL.map(name);
    function namesAnother(text, c) { return NAMES.some(function (n) { return n !== name(c) && text.indexOf(n) >= 0; }); }

    /* ------------------------------------------------------ the paintings of each place (data-bhugol.js) */
    var PLACES = {}, ART = {};
    (W.IND_BHUGOL_ART || []).forEach(function (id) { ART[id] = 1; });
    ((W.IND_BHUGOL || {}).features || []).forEach(function (f) { if (ART[f.id] && f.st) (PLACES[f.st] = PLACES[f.st] || []).push(f); });
    /* the data tells two of a name apart with a state's letters, which on a card would only puzzle */
    function plain(n) { return String(n).replace(/\s*\([A-Z]{2}\)/, ''); }
    function art(f) { return 'art/bhugol/' + f.id + '.jpg'; }
    function plate(c) { return (W.IND_STATE_ART || []).indexOf(c) >= 0 ? 'art/state/' + c + '.jpg' : ''; }
    /* what the crow leaves behind: a painting of one place there and one short line (≤ 14 words) */
    var gave = {};
    function gift(c, not) {
      var l = shuffle((PLACES[c] || []).filter(function (f) { return f.id !== not && count(f.n) + count(f.f) <= 14; }));
      l.sort(function (a, b) { return (gave[a.id] || 0) - (gave[b.id] || 0); });
      if (l[0]) { gave[l[0].id] = 1; return { img: art(l[0]), html: '<b>' + esc(plain(l[0].n)) + '.</b> ' + esc(l[0].f), alt: plain(l[0].n) }; }
      var s = (INFO[c] || {}).symbols || {}, f = firstSentence((GEO[c] || {}).fact);
      if (count(f) > 14 && s.animal) f = 'Its state animal is the ' + s.animal + '.';
      return { img: plate(c) || ((PLACES[c] || [])[0] ? art(PLACES[c][0]) : ''), html: esc(f), alt: name(c) };
    }

    /* ---------------------------------------------------------------- the round */
    /* up to three this child missed last time, first; then what they have not found before; the order inside
       a round is the level's own (easiest first), and the last is a little grander than the rest */
    function pickFrom(pool, n) {
      var back = [];
      again.forEach(function (id) {
        var m = /^([a-z]+):(.+)$/.exec(id);
        if (m && m[1] === mode && pool.indexOf(m[2]) >= 0 && back.length < 3) back.push(m[2]);
      });
      var rest = shuffle(pool.filter(function (c) { return back.indexOf(c) < 0; }));
      rest.sort(function (a, b) { return (met[setId(a)] || 0) - (met[setId(b)] || 0); });
      return { back: back, rest: rest.slice(0, Math.max(0, n - back.length)) };
    }
    function listNames(cs) {
      var n = cs.map(name);
      return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1];
    }
    function build() {
      var pool, p, items = [], n = N[mode] || 8;
      if (mode === 'find') {
        var bySize = (only || ALL).filter(function (c) { return ALL.indexOf(c) >= 0; }).sort(function (a, b) { return AREA[b] - AREA[a]; });
        pool = only ? bySize : bySize.slice(0, 18);
        /* asked again last time may be the small one: it is still this level's item */
        p = pickFrom(only ? pool : pool.concat(bySize.slice(18).filter(function (c) { return again.indexOf('find:' + c) >= 0; })), only ? n : n - 1);
        var list = p.back.concat(p.rest.sort(function (a, b) { return AREA[b] - AREA[a]; }));
        if (!only) list = list.concat(pickFrom(bySize.slice(18).filter(function (c) { return list.indexOf(c) < 0 && c !== 'LD' && c !== 'DD' && c !== 'DN'; }), 1).rest);
        items = list.map(function (c) {
          return { id: 'find:' + c, accept: [c], answer: c, skill: 'naksha.find', kick: 'Where is', q: name(c) + '?', say: name(c), speak: 'Where is ' + name(c) + '?' };
        });
      } else if (mode === 'capital') {
        var cnt = {};
        ALL.forEach(function (c) { var k = (GEO[c] || {}).capital; if (k) cnt[k] = (cnt[k] || 0) + 1; });
        pool = (only || ALL).filter(function (c) {
          var cap = (GEO[c] || {}).capital;
          return cap && cnt[cap] === 1 && !/[·(]/.test(cap) && !leaks(cap, c, true) && M.capitals && M.capitals[c];
        });
        p = pickFrom(pool, n);
        items = p.back.concat(p.rest.sort(function (a, b) { return AREA[b] - AREA[a]; })).map(function (c) {
          var cap = GEO[c].capital;
          return { id: 'capital:' + c, accept: [c], answer: c, skill: 'naksha.capital', cap: c, kick: 'Take the letter to its state', q: cap, say: cap,
            speak: 'A letter for ' + cap + '. Which state is it the capital of?', ans: '<b>' + esc(cap) + '</b> is the capital of <b>' + esc(name(c)) + '</b>.', yes: cap + ', ' + name(c) };
        });
      } else if (mode === 'clue') {
        var CL = {};
        (only || ALL).forEach(function (c) { if (GEO[c]) CL[c] = cluesFor(c); });
        pool = Object.keys(CL).filter(function (c) { return CL[c].length; });
        p = pickFrom(pool, n);
        items = p.back.concat(p.rest.sort(function (a, b) { return AREA[b] - AREA[a]; })).map(function (c) {
          return { id: 'clue:' + c, accept: [c], answer: c, skill: 'naksha.clue', kick: 'Which state is this?', clues: CL[c], at: 0, speak: 'Which state is this? ' + CL[c][0].t + ' ' + CL[c][0].d };
        });
      } else if (mode === 'neighbours') {
        pool = (only || CODES).filter(function (c) { var k = NB[c] || []; return k.length >= 2 && k.length <= 6; });
        var big = only ? [] : shuffle(CODES.filter(function (c) { return (NB[c] || []).length > 6; }));
        p = pickFrom(big.length ? pool.concat(big.filter(function (c) { return again.indexOf('neighbours:' + c) >= 0; })) : pool, n - (big.length ? 1 : 0));
        items = p.back.concat(p.rest.sort(function (a, b) { return NB[a].length - NB[b].length; }));
        big = big.filter(function (c) { return items.indexOf(c) < 0; });
        if (big.length) items.push(big[0]);
        items = items.map(function (c) {
          return { id: 'neighbours:' + c, accept: NB[c].slice(), answer: c, multi: true, target: c, skill: 'naksha.neighbours', kick: 'Tap every state that touches', q: name(c), say: name(c),
            speak: 'Tap every state that touches ' + name(c) + '. It has ' + NB[c].length + ' neighbours.' };
        });
      } else if (mode === 'river') {
        /* RIVERS IN ORDER (data-rivers.js). A river is asked only if it is sourced (a source with a URL),
           every state on its course is on this map, and it passes at least two. */
        var RV = ((W.IND_RIVERS && W.IND_RIVERS.rivers) || []).filter(function (r) {
          if (!r || !r.id || !r.name || !r.course || r.course.length < 2) return false;
          if (!(r.sources || []).some(function (x) { return x && /^https?:\/\//.test(x.url || ''); })) return false;
          if (r.course.some(function (c, i, a) { return CODES.indexOf(c) < 0 || a.indexOf(c) !== i; })) return false;
          return !only || only.indexOf(r.id) >= 0 || only.indexOf(r.name) >= 0;
        }), byId = {};
        RV.forEach(function (r) { byId[r.id] = r; });
        p = pickFrom(Object.keys(byId), 99);
        /* two short rivers to begin, then the long ones; the longest is the last */
        var far = p.rest.filter(function (id) { return byId[id].course.length >= 3; }), two = p.rest.filter(function (id) { return byId[id].course.length === 2; });
        var room = n - p.back.length, a2 = two.slice(0, Math.max(Math.min(2, room - 1), room - far.length)), a3 = far.slice(0, Math.max(0, room - a2.length));
        var top = far.slice().sort(function (a, b) { return byId[b].course.length - byId[a].course.length; })[0];
        if (top && a3.length && a3.indexOf(top) < 0) a3[a3.length - 1] = top;
        a3.sort(function (a, b) { return byId[a].course.length - byId[b].course.length; });
        items = p.back.concat(a2, a3).map(function (id) {
          var r = byId[id];
          return { id: 'river:' + r.id, river: r, accept: r.course.slice(), lit: r.course.slice(), answer: r.course[0], multi: true, ordered: true, skill: 'naksha.river',
            kick: 'Tap its states in order, going downstream', q: r.name, say: r.name, speak: 'The ' + r.name + ' flows through the lit states. Tap them in order, going downstream.',
            teach: r.teach || '', src: (r.sources[0] || {}).publisher || '' };
        });
      } else if (mode === 'yatra') {
        var route = (only || []).filter(function (c) { return ALL.indexOf(c) >= 0; });
        if (route.length >= 2) items = [{ id: 'yatra:' + route.join('-'), accept: route, answer: route[0], multi: true, ordered: true, skill: 'naksha.yatra', kick: 'Tap the journey, in order',
          q: route.map(name).join(' → '), speak: 'Tap the journey in order: ' + listNames(route) }];
      }
      return items;
    }
    /* L3: a painting of a place with its line, then up to two more. Nothing that names the state, its capital
       or another state; no river or range, which runs through several */
    function cluesFor(c) {
      var s = INFO[c] || {}, sy = s.symbols || {}, first = [], more = [];
      shuffle(PLACES[c] || []).forEach(function (f) {
        var t = f.n + ' ' + f.f;
        if (/^(river|range|desert)$/.test(f.t) || leaks(t, c) || namesAnother(t, c) || count(f.f) > 18) return;
        first.push({ img: art(f), t: plain(f.n), d: f.f, id: f.id });
      });
      shuffle(s.places || []).forEach(function (p) { if (p && p.name && p.what) more.push({ t: p.name, d: p.what, k: 'p' }); });
      if (sy.animal) more.unshift({ t: 'Its state animal', d: 'The ' + sy.animal + '.', k: 'a' });
      shuffle(s.food || []).slice(0, 2).forEach(function (f) { if (f && f.dish && f.what) more.push({ t: f.dish, d: f.what, k: 'f' }); });
      if (sy.bird) more.push({ t: 'Its state bird', d: 'The ' + sy.bird + '.', k: 'b' });
      if ((GEO[c] || {}).fact) more.push({ t: 'What it is known for', d: GEO[c].fact, k: 'g' });
      more = more.filter(function (x) { var t = x.t + ' ' + x.d; return !leaks(t, c) && !namesAnother(t, c); });
      var out = first.slice(0, 1), kinds = {};
      more.forEach(function (x) { if (out.length < 3 && !kinds[x.k] && !(out[0] && out[0].t === x.t)) { kinds[x.k] = 1; out.push(x); } });
      return out;
    }

    var queue = build(), hand = [], sel = 0, MANY = mode === 'capital' ? 3 : 1;
    var it = null, lock = true, asked = 0, firstRight = 0, doneN = 0, found = {}, coloured = {}, missed = false;
    var kb = false, cursor = -1, marks = {}, focus = [], relevant = null;

    /* ---------------------------------------------------------------- the board */
    var paths = CODES.map(function (c) {
      return '<path class="nk-st" data-c="' + c + '" d="' + M.paths[c] + '"><title>' + (mode === 'find' ? 'A state' : esc(name(c))) + '</title></path>';
    }).join('');
    var ld = hasLD ? '<circle class="nk-st nk-mark" data-c="LD" cx="' + M.capitals.LD[0] + '" cy="' + M.capitals.LD[1] + '" r="6"/>' : '';
    var rings = TINY.map(function (c) { var a = anchor(c); return '<circle class="nk-ring" data-for="' + c + '" cx="' + a[0] + '" cy="' + a[1] + '" r="20"/>'; }).join('');
    host.innerHTML =
      '<div class="nk' + (full ? '' : ' alone') + (still ? ' still' : '') + '" data-level="' + level + '" data-mode="' + mode + '">' +
        '<svg class="nk-map" viewBox="0 0 1000 1100" preserveAspectRatio="xMidYMid meet" tabindex="0" role="application" ' +
          'aria-label="Map of India, the Survey of India depiction. Arrow keys move between states, Enter chooses, plus and minus zoom.">' +
          '<g class="nk-seas" aria-hidden="true"><text class="nk-sea" x="107" y="800">Arabian Sea</text><text class="nk-sea" x="716" y="742">Bay of Bengal</text></g><path class="nk-shade" d="' + M.outline + '"/><path class="nk-outline" d="' + M.outline + '"/>' +
          '<g class="nk-states">' + paths + ld + '</g><g class="nk-rings">' + rings + '</g><g class="nk-over"></g>' +
        '</svg>' +
        '<div class="nk-air" aria-hidden="true"><div class="nk-crow"><span><img src="art/av/sm/pt_crow.webp" alt="" draggable="false"></span></div></div>' +
        '<div class="nk-ask"></div>' +
        '<div class="nk-zoom"><button type="button" class="nk-zb" data-nk="zreset" aria-label="Whole map" hidden>' + I_ALL + '</button>' +
          '<button type="button" class="nk-zb" data-nk="zout" aria-label="Zoom out" hidden>' + I_OUT + '</button>' +
          '<button type="button" class="nk-zb" data-nk="zin" aria-label="Zoom in">' + I_IN + '</button></div>' +
        '<p class="nk-tip" role="status" hidden></p><p class="nk-live" aria-live="polite"></p>' +
      '</div>';
    var STAY = mode === 'find' || mode === 'capital' || mode === 'clue';      /* the patchwork grows on the board itself */
    var $ = function (s) { return host.querySelector(s); };
    var root = $('.nk'), svg = $('.nk-map'), over = $('.nk-over'), ask = $('.nk-ask'), air = $('.nk-air'), crow = $('.nk-crow'), tipEl = $('.nk-tip'), live = $('.nk-live'), shade = $('.nk-shade');
    var EL = {}, RING = {}, seas = Array.prototype.slice.call(host.querySelectorAll('.nk-sea'));
    Array.prototype.forEach.call(host.querySelectorAll('.nk-st'), function (e) { EL[e.getAttribute('data-c')] = e; });
    Array.prototype.forEach.call(host.querySelectorAll('.nk-ring'), function (e) { RING[e.getAttribute('data-for')] = e; });

    /* ------------------------------------------------- one clock: frames, with real time between them */
    var jobs = [], raf = 0, last = 0;
    function spin() { if (!raf && !dead && jobs.length) { last = 0; raf = W.requestAnimationFrame(frame); } }
    function frame(t) {
      raf = 0; if (dead) return;
      var dt = last && !D.hidden ? Math.min(100, t - last) : 0; last = t;
      jobs.slice().forEach(function (j) {
        if (j.off) return;
        j.t += dt; if (j.step) j.step(Math.min(1, j.t / j.ms));
        if (j.t >= j.ms) { j.off = 1; if (j.end) j.end(); }
      });
      jobs = jobs.filter(function (j) { return !j.off; });
      if (jobs.length && !raf && !dead) raf = W.requestAnimationFrame(frame);
    }
    function run(ms, step, end) { var j = { t: 0, ms: ms, step: step, end: end }; jobs.push(j); spin(); return j; }
    /* a beat the eye needs; with calm or reduced motion there is nothing to wait for */
    function after(ms, fn) { if (still) fn(); else run(ms, null, fn); }
    function onVis() { last = 0; }

    /* ---------------------------------------------------------------- the camera */
    var W0 = 0, H0 = 0, wide = false, askH = 0, freeR = { x: 0, y: 0, w: 1, h: 1 }, home = { x: 0, y: 0, s: 0.4 }, base = home, cam = home, camTo = home, camJob = null;
    if (M.bbox) (function () {
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      CODES.forEach(function (c) { var b = bbox(c); x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[0] + b[2]); y1 = Math.max(y1, b[1] + b[3]); });
      LAND = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    })();
    function fit(b, r) { var s = Math.min(r.w / b.w, r.h / b.h); return { s: s, x: b.x + b.w / 2 - (r.x + r.w / 2) / s, y: b.y + b.h / 2 - (r.y + r.h / 2) / s }; }
    function scr(p, c) { c = c || cam; return [(p[0] - c.x) * c.s, (p[1] - c.y) * c.s]; }
    function unionBox(cs, pad) {
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      cs.forEach(function (c) { var b = bbox(c); x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[0] + b[2]); y1 = Math.max(y1, b[1] + b[3]); });
      return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad };
    }
    function sheetTop() {
      var c = host.querySelector('.gx-sheet .gx-card'); if (!c) return H0;
      return Math.min(H0, c.offsetParent ? W.innerHeight - c.offsetHeight - root.getBoundingClientRect().top - (parseFloat(W.getComputedStyle(c).marginBottom) || 0) : H0);
    }
    function size() {
      if (!full) {
        var bar = D.querySelector('[data-bz=tabbar]'), foot = bar && W.getComputedStyle(bar).position === 'fixed' ? bar.getBoundingClientRect().height : 0;
        root.style.height = Math.max(430, Math.min(820, W.innerHeight - foot - Math.max(0, Math.min(W.innerHeight * 0.4, root.getBoundingClientRect().top)) - 12)) + 'px';
      }
      W0 = root.clientWidth || 360; H0 = root.clientHeight || 480;
      wide = W0 >= 680 && W0 > H0 * 1.02;
      var aw = Math.round(Math.max(270, Math.min(430, W0 * 0.31)));
      root.classList.toggle('wide', wide); root.classList.toggle('low', H0 < 430);
      root.classList.toggle('tall', !wide && mode === 'clue' && H0 - W0 * 1.17 > Math.min(420, W0 - 28) * 0.525 + 150);
      root.style.setProperty('--aw', aw + 'px'); host.style.setProperty('--nk-aw', aw + 'px'); host.classList.toggle('nk-side', wide && full);
      askH = 0; measure();
    }
    function measure() {
      askH = Math.max(askH, wide ? 0 : ask.offsetHeight);
      var aw = wide ? ask.offsetWidth : 0;
      freeR = wide ? { x: aw + 8, y: 14, w: W0 - aw - 30, h: H0 - 32 } : { x: 9, y: askH, w: W0 - 18, h: H0 - askH - 12 };
      home = fit(LAND, freeR);
      var cw = Math.max(54, Math.min(128, 170 * home.s)), pw = Math.max(86, Math.min(150, 215 * home.s));
      root.style.setProperty('--cw', Math.round(cw) + 'px'); root.style.setProperty('--pw', Math.round(pw) + 'px'); CW = cw; PW = pw;
      if (!wide) $('.nk-zoom').style.top = Math.round(askH - 4) + 'px'; else $('.nk-zoom').style.top = '';
      base = viewFor(it);
    }
    var CW = 64, PW = 92;
    /* where the camera rests for an item: the whole map; leaning in on the state asked about; on a river's states */
    function viewFor(x) {
      var b, f;
      if (x && x.target) { b = bbox(x.target); f = Math.max(46, Math.max(b[2], b[3]) * 0.72); f = fit({ x: b[0] - f, y: b[1] - f, w: b[2] + 2 * f, h: b[3] + 2 * f }, freeR); }
      else if (x && x.lit) { b = unionBox(x.lit, 46); f = fit(b, freeR); }
      if (!f || f.s <= home.s * 1.06) return home;
      if (f.s > home.s * 4) { var a = [f.x + (freeR.x + freeR.w / 2) / f.s, f.y + (freeR.y + freeR.h / 2) / f.s]; f = { s: home.s * 4, x: a[0] - (freeR.x + freeR.w / 2) / (home.s * 4), y: a[1] - (freeR.y + freeR.h / 2) / (home.s * 4) }; }
      return f;
    }
    function hold(c) {      /* a camera a child can be given: never smaller than the whole map, never off it */
      if (c.s <= home.s * 1.001) return home;
      var s = Math.min(c.s, home.s * 7), cx = freeR.x + freeR.w / 2, cy = freeR.y + freeR.h / 2;
      var mx = c.x + cx / c.s, my = c.y + cy / c.s;
      mx = Math.max(LAND.x, Math.min(LAND.x + LAND.w, mx)); my = Math.max(LAND.y, Math.min(LAND.y + LAND.h, my));
      return { s: s, x: mx - cx / s, y: my - cy / s };
    }
    function show(c) {
      cam = c;
      svg.setAttribute('viewBox', c.x.toFixed(2) + ' ' + c.y.toFixed(2) + ' ' + (W0 / c.s).toFixed(2) + ' ' + (H0 / c.s).toFixed(2));
      shade.setAttribute('transform', 'translate(0 ' + (7 / c.s).toFixed(2) + ')');
      var z = c.s > home.s * 1.03; $('[data-nk="zout"]').hidden = $('[data-nk="zreset"]').hidden = !z; root.classList.toggle('near', z);
      seas.forEach(function (e) { e.setAttribute('font-size', (Math.min(15 * (wide ? 1.2 : 1), 34 * c.s) / c.s).toFixed(1)); });
      overlay(); if (!flying) setCrow(''); setPic();
    }
    function goCam(to, ms) {
      if (camJob) { camJob.off = 1; camJob = null; }
      camTo = to;
      if (still || !ms) { show(to); return; }
      var a = cam, r = to.s / a.s;
      /* the middle of the free space moves in a straight line while the scale grows evenly */
      var cx = freeR.x + freeR.w / 2, cy = freeR.y + freeR.h / 2, m0 = [a.x + cx / a.s, a.y + cy / a.s], m1 = [to.x + cx / to.s, to.y + cy / to.s];
      camJob = run(ms, function (k) {
        k = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        var s = a.s * Math.pow(r, k); show({ s: s, x: m0[0] + (m1[0] - m0[0]) * k - cx / s, y: m0[1] + (m1[1] - m0[1]) * k - cy / s });
      }, function () { camJob = null; show(to); });
    }
    function zoomBy(f, px, py, ms) {
      if (px == null) { px = freeR.x + freeR.w / 2; py = freeR.y + freeR.h / 2; }
      var c = camTo, s = Math.max(home.s, Math.min(home.s * 7, c.s * f));
      goCam(hold({ s: s, x: c.x + px / c.s - px / s, y: c.y + py / c.s - py / s }), ms == null ? 220 : ms);
    }
    /* THE SHEET MUST NOT HIDE THE ANSWER. On a phone it comes up over the south; if what it talks about is
       under it, the map moves up out of its way (and the question, already answered, gives way) */
    function clearSheet() {
      var bot = sheetTop() - 10;
      if (bot >= H0 - 12 || host.classList.contains('nk-side') || !focus.length) { ask.classList.remove('away'); return; }
      var up = relevant ? PW * 1.25 : 26, y0 = 1e9, y1 = -1e9, top = askH;
      focus.forEach(function (c) { var y = scr(anchor(c), camTo)[1]; y0 = Math.min(y0, y - up); y1 = Math.max(y1, y + 34); });
      if (y1 <= bot && y0 >= top) return;
      var c = { s: camTo.s, x: camTo.x, y: camTo.y };
      if (y1 - y0 > bot - top) { ask.classList.add('away'); top = 8; }
      if (y1 - y0 > bot - top) {
        var s = c.s * (bot - top) / (y1 - y0), mx = c.x + (W0 / 2) / c.s, my = c.y + (y0 + y1) / 2 / c.s;
        c = { s: s, x: mx - (W0 / 2) / s, y: my - (bot + top) / 2 / s };
      } else c.y += (y1 > bot ? y1 - bot : y0 - top) / c.s;
      if (scr([0, LAND.y], c)[1] < askH - 16 && c.s <= home.s * 1.03) ask.classList.add('away');
      goCam(c, 240);
    }

    /* ------------------------------------------------- the crow, and the picture it leaves */
    var crowAt = { p: PERCH, dx: 0, dy: 0, perch: true }, flying = false, picAt = null, flip = false;
    function crowXY(c) {
      var a = scr(crowAt.p, c), x = a[0] + crowAt.dx, y = a[1] + crowAt.dy, r = freeR;
      if (crowAt.perch) {                                       /* on the sea if the sea is in sight, else in the corner */
        if (x > r.x + r.w - CW * 0.5 || y > H0 - 8 || x < r.x + CW * 0.5 || c.s > home.s * 1.2) { x = r.x + r.w - CW * (it && it.lit ? 0.7 : 0.55); y = H0 - (it && it.lit ? CW * 0.32 : 12); }
      }
      return [Math.max(CW * 0.5, Math.min(W0 - CW * 0.5, x)), Math.max(CW * 0.95, Math.min(H0 - 4, y))];
    }
    function setCrow(kind) {
      var a = crowXY(kind ? camTo : cam);
      crow.classList.remove('fly', 'hop'); if (kind && !still) { void crow.offsetWidth; crow.classList.add(kind); }
      crow.style.transform = 'translate(' + a[0].toFixed(1) + 'px,' + a[1].toFixed(1) + 'px)';
    }
    function flyTo(at, then) {
      var from = crowXY(cam)[0]; crowAt = at;
      var to = crowXY(camTo)[0]; crow.classList.toggle('flip', to > from + 2);
      crow.classList.remove('yes', 'oh');
      if (still) { setCrow(''); if (then) then(); return; }
      flying = true; setCrow('fly');
      run(410, null, function () { flying = false; crow.classList.remove('fly'); if (then) then(); });
    }
    function feel(k) { crow.classList.remove('yes', 'oh'); if (!still) { void crow.offsetWidth; crow.classList.add(k); } }
    function carry(svgHTML, cls) { var o = crow.querySelector('i'); if (o) o.remove(); if (svgHTML) { var i = D.createElement('i'); if (cls) i.className = cls; i.innerHTML = svgHTML; crow.firstChild.appendChild(i); } }
    function beside(c) {      /* where the crow stands when a picture hangs over the place */
      var x = scr(anchor(c), camTo)[0], d = Math.max(PW * 0.5, relevant ? 0 : name(c).length * (W0 > 620 ? 5.6 : 4.6)) + CW * 0.42;
      return { p: anchor(c), dx: x + d + CW * 0.5 > W0 ? -d : d, dy: 6 };
    }
    function setPic() {
      if (!picAt) return;
      var a = scr(anchor(picAt.c), cam), t = scr(anchor(picAt.c), camTo);
      picAt.up = t[1] - PW * 1.15 < (ask.classList.contains('away') || wide ? 4 : askH - 14); picAt.el.classList.toggle('under', picAt.up);
      picAt.el.style.transform = 'translate(' + Math.max(PW / 2 + 4, Math.min(W0 - PW / 2 - 4, a[0])).toFixed(1) + 'px,' + a[1].toFixed(1) + 'px)';
    }
    function hang(c, g) {
      unhang(); if (!g || !g.img) return;
      var e = D.createElement('div'); e.className = 'nk-pic'; e.innerHTML = '<span><img src="' + esc(g.img) + '" alt=""></span>';
      air.insertBefore(e, crow); picAt = { c: c, el: e }; setPic(); overlay();
    }
    function unhang() { if (picAt) { picAt.el.remove(); picAt = null; } }

    /* ------------------------------------------------- the marks laid over the map */
    function zoneR(c) { return Math.min(c === 'CH' || c === 'DL' ? 30 : 40, 22 / cam.s); }
    function fill(c, how) {      /* the FILL only: a state's own colour, or the class that says what it is */
      var e = EL[c], r = RING[c]; if (!e) return;
      e.classList.remove('nk-in', 'nk-no', 'nk-ok', 'nk-tgt', 'nk-lit', 'nk-past', 'nk-hot');
      var own = how === 'nk-in' || how === 'nk-past'; e.style.fill = own ? ink(c) : '';
      if (how) e.classList.add(how);
      if (r) { r.style.fill = own ? ink(c) : how === 'nk-ok' ? 'var(--ok)' : how === 'nk-tgt' ? 'var(--gi)' : ''; r.classList.toggle('on', !!r.style.fill); r.style.fillOpacity = how === 'nk-past' ? '.5' : ''; }
    }
    function overlay() {
      var k = cam.s, out = '', boxes = [], big = W0 > 620 && H0 > 500 ? 1.22 : 1;
      function lab(c, t, fs, must, n, dy) {
        var a = scr(anchor(c)), w = t.length * fs * 0.54 + 6, h = fs * 1.15, x = a[0], y = a[1] + (dy || 0), tries = [[0, 0], [0, h * 0.8], [0, -h * 0.8]], i, b;
        if (must) tries = tries.concat([[0, h * 1.4], [0, -h * 1.4], [0, 0]]);      /* a mark is always named; one that has to share the space steps aside */
        if (!must) { if (x < -40 || y < -20 || x > W0 + 40 || y > H0 + 20) return; }
        x = Math.max(w / 2 + 4, Math.min(W0 - w / 2 - 4, x));
        for (i = 0; i < tries.length; i++) {
          b = [x + tries[i][0] - w / 2, y + tries[i][1] - h / 2, w, h];
          if (i === 5 || !boxes.some(function (o) { return b[0] < o[0] + o[2] && o[0] < b[0] + b[2] && b[1] < o[1] + o[3] && o[1] < b[1] + b[3]; })) {
            boxes.push(b);
            var mx = cam.x + (x + tries[i][0]) / k, my = cam.y + (y + tries[i][1] + fs * 0.35) / k;
            out += '<text class="nk-lab' + (it && it.target === c ? ' of-tgt' : '') + '" data-l="' + c + '" x="' + mx.toFixed(1) + '" y="' + my.toFixed(1) + '" font-size="' + (fs / k).toFixed(2) + '" stroke-width="' + (4 / k).toFixed(2) + '"' + (n ? ' data-n="' + n + '"' : '') + '>' + esc(t) + '</text>';
            return;
          }
        }
      }
      TINY.forEach(function (c) { RING[c].setAttribute('r', (Math.min(11, zoneR(c) * k * 0.55) / k).toFixed(2)); });
      if (it && it.cap && marks[it.cap]) {
        var cp = M.capitals[it.cap];
        out += '<circle class="nk-cap" cx="' + cp[0] + '" cy="' + cp[1] + '" r="' + (6.5 / k).toFixed(2) + '"/>';
      }
      Object.keys(marks).sort(function (a, b) { return (marks[a].k === 'no') - (marks[b].k === 'no'); }).forEach(function (c) {
        var m = marks[c], fs = 17 * big, a = anchor(c);
        if (m.n) {
          out += '<circle class="nk-num" cx="' + a[0] + '" cy="' + a[1] + '" r="' + (14 * big / k).toFixed(2) + '"/><text class="nk-numt" x="' + a[0] + '" y="' + (a[1] + 6 * big / k).toFixed(1) + '" font-size="' + (17 * big / k).toFixed(2) + '">' + m.n + '</text>';
          lab(c, name(c), 15 * big, 1, m.n, 26 * big);
        } else lab(c, name(c), m.k === 'lit' ? 15 * big : fs, 1, 0, it && it.cap === c ? -17 * big : picAt && picAt.c === c && !picAt.up ? 20 * big : 0);
      });
      if (STAY || root.hasAttribute('data-end')) Object.keys(coloured).sort(function (a, b) { return AREA[b] - AREA[a]; }).forEach(function (c) { if (!marks[c]) lab(c, name(c), 13 * big, 0); });
      if (kb && cursor >= 0) {
        var cc = ORDER[cursor], q = anchor(cc), r = 17 / k;
        out += '<circle class="nk-cur2" cx="' + q[0] + '" cy="' + q[1] + '" r="' + r.toFixed(2) + '"/><circle class="nk-cur" data-cur="' + cc + '" cx="' + q[0] + '" cy="' + q[1] + '" r="' + r.toFixed(2) + '"/>';
        if (mode !== 'find' && !marks[cc] && !coloured[cc]) lab(cc, name(cc), 16 * big, 1, 0, -30);
      }
      over.innerHTML = out;
    }

    /* ---------------------------------------------------------------- the question */
    var TITLE = { find: ['Dhoondho', 'find it'], capital: ['Rajdhani', 'capitals'], clue: ['Pehchaano', 'clues'], neighbours: ['Padosi', 'neighbours'], river: ['Nadi', 'rivers'], yatra: ['Yatra', 'the journey'] };
    function sayBtn(t) { return t ? '<button type="button" class="nk-say" data-act="say" data-t="' + esc(t) + '" data-l="en-IN" aria-label="Hear it: ' + esc(t) + '">' + I_SAY + '</button>' : ''; }
    function shape(c) { var b = bbox(c), m = Math.max(b[2], b[3]) * 0.04; return M.paths[c] ? '<svg viewBox="' + (b[0] - m) + ' ' + (b[1] - m) + ' ' + (b[2] + 2 * m) + ' ' + (b[3] + 2 * m) + '" aria-hidden="true"><path d="' + M.paths[c] + '"/></svg>' : ''; }
    function slots() {
      var got = Object.keys(found);
      return '<ol class="nk-slots" aria-label="' + got.length + ' of ' + it.accept.length + ' found">' + it.accept.map(function (_, i) {
        var c = got[i];
        return '<li class="nk-slot' + (c ? ' on' : '') + '"' + (c ? ' data-c="' + c + '" style="--c:' + ink(c) + '"' : '') + '>' + (it.ordered ? i + 1 : c ? shape(c) : '') + '</li>';
      }).join('') + '</ol>';
    }
    function drawAsk() {
      var more = it.clues && it.clues.length > 1 ? '<button type="button" class="nk-b" data-nk="clue">Another clue</button>' : '';
      var h = more ? '<div class="nk-row nk-top"><p class="nk-kick">' + esc(it.kick) + '</p>' + more + '</div>' : '<p class="nk-kick">' + esc(it.kick) + '</p>';
      if (mode === 'capital') {
        h += '<div class="nk-letters" role="group" aria-label="The crow’s letters">' + hand.map(function (x, i) {
          return '<button type="button" class="nk-letter' + (i === sel ? ' on' : '') + (x.q.length > 13 ? ' long' : '') + '" data-letter="' + i + '" aria-pressed="' + (i === sel) + '">' + ENV + '<span>' + esc(x.q) + '</span></button>'; }).join('') +
          (hand.length > 1 ? '<i></i>' : '') + '</div>';
      } else if (it.clues) {
        var c = it.clues[it.at];
        h += '<figure class="nk-card">' + (it.pic ? '<img src="' + esc(it.pic) + '" alt="A painting of the place in the clue">' : '') + '<figcaption class="nk-clue"><b>' + esc(c.t) + '</b>' + esc(c.d) + '</figcaption></figure>';
      } else {
        h += '<div class="nk-row"><h2 class="nk-q' + (mode === 'yatra' ? ' route' : it.q.length > 13 ? ' long' : '') + '">' + esc(it.q) + '</h2>' + sayBtn(it.say) + '</div>' + (it.multi ? slots() : '');
      }
      ask.innerHTML = h;
    }
    function moreClue() {
      if (!it || !it.clues || lock) return;
      it.at = (it.at + 1) % it.clues.length; drawAsk(); live.textContent = it.clues[it.at].t + ' ' + it.clues[it.at].d;
      var b = ask.querySelector('[data-nk="clue"]'); if (b && kb) b.focus({ preventScroll: true });
      if (W.IND_SFX) W.IND_SFX.play('tap');
    }
    function choose(i) {
      if (!hand[i] || lock || i === sel) return;
      sel = i; it = hand[i]; drawAsk(); live.textContent = it.speak; if (W.IND_SFX) W.IND_SFX.play('tap');
      var b = ask.querySelector('.nk-letter.on'); if (b && kb) b.focus({ preventScroll: true });
    }
    function tip(t) { tipEl.textContent = t || ''; tipEl.hidden = !t; }

    /* ---------------------------------------------------------------- items */
    function sweep() {      /* between items: what was found this round stays (L1–L3); marks and the crow's picture go */
      Object.keys(marks).forEach(function (c) { fill(c, STAY && coloured[c] ? 'nk-in' : ''); });
      if (it && it.lit) it.lit.forEach(function (c) { fill(c, ''); });
      marks = {}; found = {}; focus = []; relevant = null; unhang(); tip('');
    }
    function next() {
      if (dead) return;
      sweep();
      if (it && missed && !it.retry) {
        /* once more before the round ends, and before the last, grander one */
        var r = {}; Object.keys(it).forEach(function (k) { r[k] = it[k]; }); r.retry = true;
        if (queue.length >= 2) queue.splice(queue.length - 1, 0, r); else queue.push(r);
      }
      missed = false;
      while (hand.length < MANY && queue.length) hand.push(queue.shift());
      if (!hand.length) { it = null; wholeMap(); return; }
      sel = Math.min(sel, hand.length - 1); it = hand[sel]; lock = false; kb = kb && cursor >= 0;
      if (it.clues && !it.pic) it.pic = it.clues[0].img || plate(it.answer);
      if (!it.gift) it.gift = gift(it.answer, it.clues && it.clues[0].id);
      if (it.gift.img && W.Image) { var im = new W.Image(); im.src = it.gift.img; }
      if (it.target) { fill(it.target, 'nk-tgt'); marks[it.target] = { k: 'tgt' }; }
      /* a river's states are lit and named — never in the river's order: shuffled, so even the order the
         labels sit in the page (what a screen reader reads) says nothing */
      if (it.lit) shuffle(it.lit).forEach(function (c) { fill(c, 'nk-lit'); marks[c] = { k: 'lit' }; });
      ask.classList.remove('away'); drawAsk(); measure();
      stage.progress(doneN, doneN + hand.length + queue.length);
      live.textContent = it.speak;
      carry(mode === 'capital' ? ENV : mode === 'river' ? BOAT : '', mode === 'river' ? 'boat' : '');
      crowAt = { p: PERCH, dx: 0, dy: 0, perch: true };
      goCam(base, 300); flyTo(crowAt);
    }
    /* THE LAST THING: the child's whole map — this round's places, and the ones from other days, quieter */
    function wholeMap() {
      var any = Object.keys(coloured).length || opts.met && opts.met.length;
      if (scope || !any || !asked) { end(); return; }
      lock = true; ask.classList.remove('away');
      ask.innerHTML = '<p class="nk-kick">Every place you have found</p><div class="nk-row"><h2 class="nk-q">Your map</h2></div>'; askH = 0; measure();
      root.setAttribute('data-end', '1');
      ALL.forEach(function (c) { fill(c, coloured[c] ? 'nk-in' : met[setId(c)] ? 'nk-past' : ''); }); carry('');
      crowAt = { p: PERCH, dx: 0, dy: 0, perch: true };
      stage.progress(1, 1); goCam(home, 260); flyTo(crowAt, function () { feel('yes'); });
      last = 0; run(2300, null, end);
    }
    function end() {
      var pct = asked ? firstRight / asked : 0;
      finish({ win: asked > 0 && pct >= 0.5, score: firstRight, asked: asked, firstTryRight: firstRight, level: level,
        levelNext: asked ? (pct < 0.5 ? Math.max(1, level - 1) : pct >= 0.8 ? Math.min(5, level + 1) : level) : level });
    }
    function report(right) {
      if (it.retry) { if (right && W.IND_SFX) W.IND_SFX.play('tap'); return; }
      asked++; if (right) firstRight++;
      if (typeof opts.answer !== 'function') return;
      /* the long count keeps places FOUND. On a ring of neighbours that is the first one the child found; on a
         river the names were on the map, so nothing new was found: `set: false` */
      var c = it.answer, set = it.target ? setId(Object.keys(found)[0] || c) : setId(c);
      if (it.lit) set = false;
      try {
        opts.answer({ id: it.id, right: right, firstTry: true, skill: it.skill, objective: null, set: set,
          label: it.river ? it.river.name : name(c), door: '#/state/' + c });
      } catch (e) {}
    }
    /* THE ANSWER. What was tapped changes at once; the crow goes there; then the sheet comes up */
    function all(n) { return n === 2 ? 'Both' : 'All ' + n; }
    function good() {
      lock = true; doneN++; hand.splice(sel, 1); report(true);
      var c = it.answer, g = it.gift, multi = it.multi;
      focus = it.lit ? it.accept.slice() : multi ? it.accept.concat([c]) : [c]; relevant = it.lit ? null : g;
      overlay();
      var card = { answer: name(c), teachHTML: g.html };
      if (it.cap) card.answer = it.yes;
      else if (it.lit) { card = { answer: it.river.name + ': ' + all(it.accept.length).toLowerCase() + ' states, in order', teach: it.teach, src: it.src ? 'Source: ' + it.src + '.' : '', ms: 5200 }; }
      else if (mode === 'yatra') card = { answer: 'You made the journey', teach: listNames(it.accept) + '.' };
      else if (multi) card.answer = all(it.accept.length) + ' neighbours of ' + name(c);
      var land = function () {
        if (dead) return;
        carry(it.lit ? BOAT : '', it.lit ? 'boat' : ''); if (relevant) hang(c, g); feel('yes');
        stage.right(card, next);
      };
      if (it.lit || mode === 'yatra') after(420, land);
      else flyTo(beside(c), land);
    }
    function bad(c) {
      lock = true; missed = true; doneN++; hand.splice(sel, 1); report(false);
      var ans = it.answer, card, head = 'Not quite.', left = it.multi ? it.accept.filter(function (x) { return !found[x]; }) : [ans];
      if (it.lit) {
        /* the whole course, numbered in its order; the sheet says what comes next */
        var k = Object.keys(found).length;
        /* a river that rises abroad (the Brahmaputra, the Sutlej) ENTERS India in its first state */
        var lead = k === 0 ? 'It ' + (it.river.start === 'enters' ? 'enters India in ' : 'starts in ') + name(it.accept[0]) : 'After ' + name(it.accept[k - 1]) + ' comes ' + name(it.accept[k]);
        card = { head: head + ' ' + name(c) + ' is number ' + (it.accept.indexOf(c) + 1) + '.', answer: lead,
          teachHTML: '<span class="nk-course">' + it.accept.map(function (x) { return esc(name(x)); }).join(' → ') + '</span>', src: it.src ? 'Source: ' + it.src + '.' : '' };
        after(260, function () {
          it.accept.forEach(function (x, i) { fill(x, found[x] ? 'nk-in' : 'nk-ok'); marks[x] = { k: 'ok', n: i + 1 }; });
          focus = it.accept.slice(); overlay(); feel('oh'); stage.miss(card, next);
        });
        return;
      }
      fill(c, 'nk-no'); marks[c] = { k: 'no' }; focus = [c]; overlay();
      if (it.multi && it.ordered) card = { head: head + ' That is ' + name(c) + '.', answer: 'Next comes ' + name(left[0]), teach: 'The journey runs ' + it.accept.map(name).join(', then ') + '.' };
      else if (it.multi) card = { head: head + ' ' + name(c) + ' does not touch it.', answer: name(ans) + ' touches ' + it.accept.length + ' states', teach: listNames(it.accept) + '.' };
      else if (it.cap) card = { head: head + ' That is ' + name(c) + '.', answerHTML: it.ans, teachHTML: it.gift.html };
      else card = { head: head + ' That is ' + name(c) + '.', answerHTML: esc(name(ans)) + ' is the green one', teachHTML: it.gift.html };
      flyTo(beside(c), function () {
        if (dead) return;
        feel('oh');
        after(300, function () {
          left.forEach(function (x) { fill(x, 'nk-ok'); marks[x] = { k: 'ok' }; });
          focus = it.multi ? it.accept.concat([ans, c]) : [ans, c]; overlay();
          flyTo(it.multi ? beside(left[0]) : beside(ans), function () { stage.miss(card, next); });
        });
      });
    }
    /* A NEAR MISS IS NOT JUDGED. Haryana and Uttarakhand come within a hair of each other on these outlines;
       the rule (data-naksha.js) says they do not share a border, and a child who thinks so is told, not marked */
    var PTS = {};
    function pts(c) {
      if (PTS[c]) return PTS[c];
      var o = []; String(M.paths[c] || '').split('M').forEach(function (part) { var n = (part.match(/-?\d+(?:\.\d+)?/g) || []).map(Number); for (var i = 0; i + 1 < n.length; i += 2) o.push([n[i], n[i + 1]]); });
      return (PTS[c] = o);
    }
    function brush(a, b) { var A = pts(a), B = pts(b), i, j; for (i = 0; i < A.length; i++) for (j = 0; j < B.length; j++) if (Math.abs(A[i][0] - B[j][0]) < 5 && Math.hypot(A[i][0] - B[j][0], A[i][1] - B[j][1]) < 5) return true; return false; }
    function tapRiver(c) {
      if (found[c]) return;
      if (it.lit.indexOf(c) < 0) { tip(name(c) + ' is not on the way. Tap a lit state.'); return; }      /* not an answer: a pointer back to the lit states */
      var k = Object.keys(found).length;
      if (c !== it.accept[k]) { bad(c); return; }
      found[c] = true; coloured[c] = 1; fill(c, 'nk-in'); marks[c] = { k: 'ok', n: k + 1 }; drawAsk(); overlay();
      if (k + 1 < it.accept.length) { if (W.IND_SFX) W.IND_SFX.play('tap'); flyTo({ p: anchor(c), dx: 0, dy: -CW * 0.42 }); live.textContent = name(c) + ', ' + (k + 1) + ' of ' + it.accept.length; }
      else { flyTo({ p: anchor(c), dx: 0, dy: -CW * 0.42 }); good(); }
    }
    function tapCode(c) {
      if (dead || !it || lock || stage.busy() || !c) return;
      tip('');
      if (it.lit) { tapRiver(c); return; }
      if (it.multi) {
        if (c === it.target || found[c]) return;
        var n = Object.keys(found).length, ok = it.ordered ? c === it.accept[n] : it.accept.indexOf(c) >= 0;
        if (!ok && it.target && brush(c, it.target)) { tip('So close! On this map ' + name(c) + ' stops just short.'); return; }
        if (!ok) { bad(c); return; }
        found[c] = true; coloured[c] = 1; fill(c, 'nk-in'); marks[c] = { k: 'ok', n: it.ordered ? n + 1 : 0 }; drawAsk(); overlay();
        if (n + 1 >= it.accept.length) { good(); return; }
        if (W.IND_SFX) W.IND_SFX.play('tap'); flyTo({ p: anchor(c), dx: 0, dy: -14 }); live.textContent = name(c) + ', ' + (n + 1) + ' of ' + it.accept.length;
        return;
      }
      if (it.accept.indexOf(c) >= 0) { coloured[c] = 1; fill(c, 'nk-in'); marks[c] = { k: 'ok' }; good(); }
      else bad(c);
    }

    /* ------------------------------------------------------------ touch and mouse */
    function toMap(cx, cy) {
      var r = svg.getBoundingClientRect(); return { x: cam.x + (cx - r.left) / cam.s, y: cam.y + (cy - r.top) / cam.s };
    }
    function inFill(e, pt) {
      try { return e.isPointInFill(new DOMPoint(pt.x, pt.y)); } catch (er) {
        try { var sp = svg.createSVGPoint(); sp.x = pt.x; sp.y = pt.y; return e.isPointInFill(sp); } catch (er2) { return false; }
      }
    }
    function inside(pt) { for (var i = 0; i < CODES.length; i++) if (inFill(EL[CODES[i]], pt)) return CODES[i]; return null; }
    /* The state under the finger — but a tiny territory's enlarged zone wins near it. The zone never reaches
       more than halfway to the anchor of the state the finger is in, so Haryana's own middle is always
       Haryana and never Delhi. */
    function codeAt(pt) {
      var ins = inside(pt);
      if (ins && TINY.indexOf(ins) >= 0) return ins;
      var best = null, bd = Infinity;
      TINY.forEach(function (c) {
        var a = anchor(c), d = Math.hypot(a[0] - pt.x, a[1] - pt.y), r = zoneR(c);
        if (ins) { var b = anchor(ins); r = Math.min(r, 0.5 * Math.hypot(a[0] - b[0], a[1] - b[1])); }
        if (d <= r && d < bd) { best = c; bd = d; }
      });
      return best || ins;
    }
    /* a finger where small places crowd: is there more than one it could mean? */
    function crowded(pt) {
      if (cam.s >= home.s * 2.2) return false;
      var near = {}, k = cam.s, i, c, small = false;
      for (i = 0; i < 17; i++) {
        var r = (i === 0 ? 0 : i < 9 ? 7 : 13) / k; c = inside({ x: pt.x + r * Math.cos(i * Math.PI / 4), y: pt.y + r * Math.sin(i * Math.PI / 4) }); if (c) near[c] = 1;
      }
      TINY.forEach(function (t) { var a = anchor(t); if (Math.hypot(a[0] - pt.x, a[1] - pt.y) * k < 20) near[t] = 1; });
      var l = Object.keys(near); l.forEach(function (x) { if (SMALL[x] * k < 28) small = true; });
      return small && l.length > 1;
    }
    var ptrs = {}, gesture = null, hot = null;
    function setHot(c) {
      if (hot === c) return; if (hot && EL[hot]) EL[hot].classList.remove('nk-hot'); hot = null;
      if (c && EL[c] && !EL[c].style.fill && !marks[c]) { EL[c].classList.add('nk-hot'); hot = c; }
    }
    function pd(e) {
      if (e.button != null && e.button > 0) return;
      if (root.hasAttribute('data-end')) { end(); return; }
      try { svg.setPointerCapture(e.pointerId); } catch (er) {}
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY };
      var ids = Object.keys(ptrs); hideHand();
      if (camJob) { camJob.off = 1; camJob = null; camTo = cam; }
      if (ids.length === 1) { gesture = { kind: 'tap', cam: cam }; if (!lock && !stage.busy()) setHot(codeAt(toMap(e.clientX, e.clientY))); }
      else if (ids.length === 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]]; setHot(null);
        gesture = { kind: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, cam: cam, mid: toMap((a.x + b.x) / 2, (a.y + b.y) / 2) };
      }
    }
    function pm(e) {
      var p = ptrs[e.pointerId]; if (!p || !gesture) return;
      p.x = e.clientX; p.y = e.clientY;
      var ids = Object.keys(ptrs), r = svg.getBoundingClientRect();
      if (gesture.kind === 'pinch' && ids.length >= 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]], s = Math.max(home.s, Math.min(home.s * 7, gesture.cam.s * (Math.hypot(a.x - b.x, a.y - b.y) || 1) / gesture.d0));
        goCam(hold({ s: s, x: gesture.mid.x - ((a.x + b.x) / 2 - r.left) / s, y: gesture.mid.y - ((a.y + b.y) / 2 - r.top) / s }), 0);
        e.preventDefault(); return;
      }
      if (gesture.kind === 'tap' && Math.hypot(p.x - p.x0, p.y - p.y0) > 10) { setHot(null); gesture.kind = cam.s > home.s * 1.02 ? 'pan' : 'slip'; }
      if (gesture.kind === 'pan') { var g = gesture.cam; goCam(hold({ s: g.s, x: g.x - (p.x - p.x0) / g.s, y: g.y - (p.y - p.y0) / g.s }), 0); e.preventDefault(); }
    }
    function pu(e) {
      var p = ptrs[e.pointerId]; delete ptrs[e.pointerId]; setHot(null);
      if (!p || !gesture) return;
      var g = gesture; if (!Object.keys(ptrs).length) gesture = null; else if (g.kind === 'pinch') { gesture = { kind: 'slip' }; return; }
      if (g.kind !== 'tap' || lock || stage.busy()) return;
      kb = false; var pt = toMap(e.clientX, e.clientY), c = codeAt(pt);
      if (e.pointerType !== 'mouse' && !(c && found[c]) && crowded(pt)) {      /* look closer; answer nothing */
        var r = svg.getBoundingClientRect(); overlay();
        zoomBy(home.s * 2.8 / camTo.s, e.clientX - r.left, e.clientY - r.top, 260); tip('Looking closer. Now tap.'); return;
      }
      if (c) tapCode(c); else overlay();
    }
    function pc(e) { delete ptrs[e.pointerId]; setHot(null); if (!Object.keys(ptrs).length) gesture = null; }
    function wheel(e) {
      e.preventDefault(); var r = svg.getBoundingClientRect();
      zoomBy(e.deltaY < 0 ? 1.18 : 1 / 1.18, e.clientX - r.left, e.clientY - r.top, 0);
    }
    /* L2: a letter can be carried to its state: press it, drag, let go over the map */
    var drag = null;
    function ld1(e) {
      var b = e.target.closest && e.target.closest('.nk-letter'); if (!b || lock || stage.busy() || e.button > 0) return;
      var i = +b.getAttribute('data-letter'); drag = { i: i, x: e.clientX, y: e.clientY, id: e.pointerId, ghost: null };
    }
    function lm(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.ghost) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return;
        if (drag.i !== sel) { sel = drag.i; it = hand[sel]; drawAsk(); }
        drag.ghost = D.createElement('div'); drag.ghost.className = 'nk-ghost'; drag.ghost.innerHTML = ENV; root.appendChild(drag.ghost);
      }
      var r = root.getBoundingClientRect(), lift = e.pointerType === 'mouse' ? 0 : 26;
      drag.at = [e.clientX, e.clientY - lift]; drag.ghost.style.transform = 'translate(' + (e.clientX - r.left) + 'px,' + (e.clientY - lift - r.top) + 'px)';
      setHot(over1(drag.at) ? codeAt(toMap(drag.at[0], drag.at[1])) : null); e.preventDefault();
    }
    function over1(a) { var r = ask.getBoundingClientRect(); return !(a[0] > r.left && a[0] < r.right && a[1] < r.bottom - 14); }
    function lu(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var g = drag; drag = null; setHot(null); if (!g.ghost) return;
      g.ghost.remove(); swallow = Date.now(); if (over1(g.at) && !lock) { kb = false; var c = codeAt(toMap(g.at[0], g.at[1])); if (c) tapCode(c); }
    }
    var swallow = 0;
    function click(e) {
      var b = e.target.closest && e.target.closest('[data-nk],[data-letter]');
      if (!b || !root.contains(b)) return;
      if (b.hasAttribute('data-letter')) { if (Date.now() - swallow > 350) choose(+b.getAttribute('data-letter')); return; }
      var a = b.getAttribute('data-nk');
      if (a === 'zin') zoomBy(1.6); else if (a === 'zout') zoomBy(1 / 1.6); else if (a === 'zreset') goCam(home, 260); else if (a === 'clue') moreClue();
    }

    /* ---------------------------------------------------------------- keyboard */
    function moveCursor(to) {
      kb = true; hideHand(); cursor = (to + ORDER.length) % ORDER.length;
      var c = ORDER[cursor], a = scr(anchor(c), camTo), r = freeR;
      if (a[0] < r.x + 20 || a[0] > r.x + r.w - 20 || a[1] < r.y + 20 || a[1] > r.y + r.h - 20)
        goCam(hold({ s: camTo.s, x: anchor(c)[0] - (r.x + r.w / 2) / camTo.s, y: anchor(c)[1] - (r.y + r.h / 2) / camTo.s }), 160);
      crowAt = { p: anchor(c), dx: CW * 0.55, dy: -8 }; if (!flying) setCrow('hop'); overlay();
      live.textContent = mode === 'find' ? 'A place on the map' : name(c);
    }
    function vertical(dir) {
      if (cursor < 0) return moveCursor(0);
      var a = anchor(ORDER[cursor]), best = -1, bs = Infinity;
      ORDER.forEach(function (c, i) {
        if (i === cursor) return;
        var b = anchor(c), dy = (b[1] - a[1]) * dir, dx = Math.abs(b[0] - a[0]);
        if (dy <= 8) return;
        var s = dy + dx * 2;
        if (s < bs) { bs = s; best = i; }
      });
      if (best >= 0) moveCursor(best);
    }
    function key(e) {
      if (dead || !host.isConnected || e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target, kk = e.key;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (root.hasAttribute('data-end')) { if (kk === 'Enter' || kk === ' ') { e.preventDefault(); end(); } return; }
      if (lock || stage.busy()) return;
      var ctl = t && t.closest && t.closest('button,a,summary');
      if (ctl && (kk === 'Enter' || kk === ' ') && !(ctl.classList.contains('nk-letter') && cursor >= 0 && kb)) return;   /* another control's own press */
      if (kk === 'ArrowRight') { e.preventDefault(); moveCursor(cursor + 1); }
      else if (kk === 'ArrowLeft') { e.preventDefault(); moveCursor(cursor < 0 ? ORDER.length - 1 : cursor - 1); }
      else if (kk === 'ArrowDown') { e.preventDefault(); vertical(1); }
      else if (kk === 'ArrowUp') { e.preventDefault(); vertical(-1); }
      else if (kk === 'Enter' || kk === ' ') { if (cursor >= 0) { e.preventDefault(); if (!e.repeat) { kb = true; tapCode(ORDER[cursor]); } } }
      else if (kk === '+' || kk === '=') { e.preventDefault(); zoomBy(1.6); }
      else if (kk === '-' || kk === '_') { e.preventDefault(); zoomBy(1 / 1.6); }
      else if (kk === '0') { e.preventDefault(); goCam(home, 260); }
      else if (/^[1-3]$/.test(kk) && mode === 'capital') { e.preventDefault(); choose(+kk - 1); }
      else if (kk === '?' && it.clues) { e.preventDefault(); moreClue(); }
      else if (/^[a-z]$/i.test(kk) && mode !== 'find') {
        /* a letter jumps to the next state of that name — not at L1, where it would spell the answer */
        var L = kk.toLowerCase();
        for (var s = 1; s <= ORDER.length; s++) {
          var i = (Math.max(cursor, -1) + s + ORDER.length) % ORDER.length;
          if (name(ORDER[i]).toLowerCase().charAt(0) === L) { e.preventDefault(); moveCursor(i); break; }
        }
      }
    }

    /* the first time ever: a hand that taps, over open sea — the move, never the answer */
    var handEl = null;
    function hideHand() { if (handEl) { handEl.remove(); handEl = null; tip(''); } }
    function firstTime() {
      if (scope || SHOWN || (opts.met ? opts.met.length : again.length)) return;
      SHOWN = true; if (still) { tip('Tap the map'); return; }
      handEl = D.createElement('div'); handEl.className = 'nk-hand'; handEl.innerHTML = HAND; handEl.style.left = (crowXY(base)[0] - CW * 0.2) + 'px'; handEl.style.top = (crowXY(base)[1] - CW * 0.1) + 'px';
      air.appendChild(handEl); tip(mode === 'capital' ? 'Tap a state, or drag the letter to it' : 'Tap the map'); run(3100, null, hideHand);
    }

    svg.addEventListener('pointerdown', pd);
    svg.addEventListener('pointermove', pm);
    svg.addEventListener('pointerup', pu);
    svg.addEventListener('pointercancel', pc);
    /* NO GHOST CLICK. A tap on the map is answered on pointerup; the browser then sends the same touch as a
       mouse click a moment later, and a sheet drawn under the finger could take it as a press of Aage. The
       map needs no clicks: drop them. */
    function te(e) { if (e.cancelable) e.preventDefault(); }
    svg.addEventListener('touchend', te, { passive: false });
    svg.addEventListener('wheel', wheel, { passive: false });
    ask.addEventListener('pointerdown', ld1);
    W.addEventListener('pointermove', lm, { passive: false }); W.addEventListener('pointerup', lu); W.addEventListener('pointercancel', lu);
    host.addEventListener('click', click);
    D.addEventListener('keydown', key);
    D.addEventListener('visibilitychange', onVis);

    function teardown() {
      if (dead) return; dead = true;
      if (raf) W.cancelAnimationFrame(raf); jobs = [];
      D.removeEventListener('keydown', key);
      D.removeEventListener('visibilitychange', onVis);
      W.removeEventListener('pointermove', lm); W.removeEventListener('pointerup', lu); W.removeEventListener('pointercancel', lu);
      host.removeEventListener('click', click); host.classList.remove('nk-side');
      if (!opts.stage) stage.destroy();
    }

    stage.title(TITLE[mode][0], TITLE[mode][1]);
    if (!queue.length) {
      ask.innerHTML = '<h2 class="nk-q long">Nothing to ask here yet</h2>'; size(); base = home; show(home);
      stage.show('<div class="gm-right"><p class="gm-teach">The data this level needs has not loaded.</p><button type="button" class="btn gm-aage" data-gm="aage">Aage →</button></div>', end);
      return teardown;
    }
    size(); next(); size(); goCam(base, 0); setCrow(''); firstTime();
    var seen = '';
    stage.onRoom(function (r) {
      if (dead) return;
      var now = W.innerWidth + 'x' + W.innerHeight + ':' + root.clientWidth + 'x' + root.clientHeight;
      if (now !== seen) { seen = now; size(); if (!stage.busy()) goCam(it ? base : home, 0); }
      if (r.sheet) clearSheet();
    });
    return teardown;
  }
  var SHOWN = false;

  W.IND_GAMES = W.IND_GAMES || [];
  W.IND_GAMES.push({
    id: 'naksha',
    name: 'Naksha',
    sub: 'find it on the map',
    blurb: 'Find India on the map with your own finger — states, capitals, clues, neighbours and rivers.',
    how: 'Tap the place on the map. Two fingers, or +, to look closer.',
    practised: 'Where India’s states, capitals and rivers are — on the map itself.',
    icon: 'map',
    minutes: 4,
    tag: 'Bhugol',
    teaches: true,
    levels: ['states by name', 'letters to the capitals', 'picture clues', 'neighbours', 'rivers downstream'],
    set: { of: 36, noun: 'places found' },
    review: false,
    c: '#2f8f6b',
    c2: '#e9a13b',
    engine: naksha
  });
})();
