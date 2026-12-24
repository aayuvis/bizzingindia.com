/* Bizzing India — KAUN BANEGA GYANPATI? (docs/32, docs/34, games spec §4.1).

   A quiz show with a lion for a host, and a climb a child can see: fifteen rungs drawn on the board, a
   lion who goes up one on every right answer, three drawn helps, and one fact worth keeping after each
   answer. `triviamaster` is an old name for it.

   ON THE NAME. It plays a quiz-show FORMAT under our own name; the broadcaster's name is a trademark.

   EVERY question is DERIVED at runtime from the data files already loaded — nothing is typed here that
   the data knows, so the quiz grows as the data grows and a missing file only removes its questions:
     IND_GEO · IND_STATES    states, capitals, monuments, symbols, food, places, trivia
     IND_BHUGOL              lakes, falls, caves, parks — each with its own painting
     IND_ITIHAAS             eras, moments, figures (gates respected, needs_review skipped)
     IND_UTSAV               festivals: their months, their homes, the child's line (needs_review skipped)
     IND_EPIC_CAST           who is who in the two epics
   Wrong answers come from the SAME field of OTHER records — three other capitals, never three odd words.

   House rules:
     · keyboard AND touch for everything; one tap answers.
     · the answer is never in the question, its clue, its help or its picture before it is given:
       words by leaks(), pictures by the lists beside PLATE_CLEAR and LOOK.
     · nothing is random in what is paid: a question's wrong answers and its helps are fixed by its key.
     · a miss is taught where it happened and comes back once before the round ends. Nobody falls.
     · reduced motion and Calm go straight to the end state.

   Plain script, no modules, no build. Registers into window.IND_GAMES. */

(function () {
  'use strict';

  var W = typeof window !== 'undefined' ? window : null;
  if (!W) return;
  var D = W.document || null;

  /* ==================================================================
     STYLE — one sheet, everything under .qz-, colours from the stage's tokens
     ================================================================== */

  var CSS = [
    '.qz-wrap{position:relative;display:grid;grid-template-rows:auto minmax(0,1fr);gap:10px;width:100%;min-width:0;outline:0;color:var(--gi);font-family:var(--body);-webkit-tap-highlight-color:transparent}',
    '.qz-wrap.qz-wrap:focus,.qz-wrap.qz-wrap:focus-visible{outline:0!important;box-shadow:none}',
    '.qz-main{display:flex;flex-direction:column;gap:10px;min-height:0;min-width:0}',
    '.qz-wrap.wide{grid-template:minmax(0,1fr)/232px minmax(0,1fr);gap:28px}.qz-wrap.wide .qz-main{gap:14px}',
    '.qz-wrap.side{grid-template:minmax(0,1fr)/minmax(0,1fr)}.qz-wrap.side .qz-climb{display:none}',

    /* THE CLIMB. On a phone: big steps that slide under the lion as it goes up. On a desk: a tall ladder */
    '.qz-climb{position:relative;overflow:hidden;margin:0 -14px;height:120px}.qz-wrap.grand:not(.f1) .qz-climb{height:196px}.qz-wrap.grand .qz-step{font-size:22px;padding-top:12px;height:330px}.qz-wrap.wide .qz-climb{overflow:visible;margin:0;align-self:start}',
    '.qz-strip{position:absolute;left:0;top:0;transition:transform .42s cubic-bezier(.3,.9,.3,1)}',
    '.qz-step{position:absolute;width:62px;height:230px;border-radius:12px 12px 0 0;background:var(--block);color:var(--text);box-shadow:0 -3px 0 rgba(20,22,26,.1) inset;font:900 17px/1 var(--display);letter-spacing:-.02em;text-align:center;padding-top:9px;box-sizing:border-box}',
    '.qz-step.past{background:var(--ok);color:var(--ok-t)}.qz-step.top{background:var(--btn);color:var(--btn-t)}.qz-step.ground{background:var(--soft)}',
    '.qz-flag{position:absolute;right:5px;top:-27px;width:24px;height:30px}',
    '.qz-lion{position:absolute;left:0;top:0;z-index:3;transition:transform .42s cubic-bezier(.3,.9,.3,1)}.qz-lion .gx-pal{height:100%;display:block}.qz-lion>span{display:block;height:100%}',
    '.qz-lion>span.hop{animation:qz-hop .46s cubic-bezier(.3,.6,.4,1)}@keyframes qz-hop{0%,100%{transform:none}45%{transform:translateY(-26px) rotate(-3deg)}}',
    '.qz-rail{position:absolute;width:12px;border-radius:7px;background:var(--block);box-shadow:4px 0 0 var(--edge)}',
    '.qz-rung{position:absolute;left:38px;right:14px;height:11px;border-radius:6px;background:var(--block);box-shadow:0 4px 0 var(--edge)}.qz-rung.past{background:var(--ok)}',
    '.qz-rung.top{height:26px;left:30px;right:6px;border-radius:9px;background:var(--btn)}.qz-rung.top.past{background:var(--ok)}',
    '.qz-rn{position:absolute;left:0;width:26px;text-align:right;font:800 15px/1 var(--display);color:var(--gi)}.qz-rn.top{font-weight:900;font-size:20px}.qz-wrap.wide .qz-flag{right:-2px;top:-32px;width:30px;height:36px}',
    /* the sprint: a road the lion runs along while the minute goes */
    '.qz-road{position:relative;display:flex;align-items:flex-end;gap:14px;height:86px}.qz-sec{flex:none;min-width:92px;font:900 72px/.86 var(--display);letter-spacing:-.06em;font-variant-numeric:tabular-nums;color:var(--gi)}',
    '.qz-track{position:relative;flex:1;height:100%}.qz-track i{position:absolute;left:0;right:0;bottom:0;height:14px;border-radius:8px;background:var(--soft);overflow:hidden}.qz-track i u{display:block;height:100%;width:0;background:var(--gi);border-radius:8px}',
    '.qz-track .qz-lion{transition:none;bottom:12px;top:auto;height:70px}',

    /* THE SCREEN: a painting, or the clue in big type, in a frame of bulbs */
    '.qz-screen{position:relative;flex:1 1 0;min-height:96px;border-radius:24px;overflow:hidden;background:radial-gradient(circle at 50% 50%,#FFD466 0 2.6px,transparent 3.2px) 0 0/14px 14px round,#14161A}',
    '.qz-in{position:absolute;left:14px;right:14px;top:14px;bottom:14px;border-radius:12px;overflow:hidden;background:var(--block);color:var(--text);display:flex;align-items:center;justify-content:center;text-align:center}',
    '.qz-in>img{width:100%;height:100%;object-fit:cover;display:block;transform:scale(1.07)}',
    '.qz-words{padding:8px 16px;max-width:34em;font:800 28px/1.24 var(--display);letter-spacing:-.02em;text-wrap:balance}.qz-words.big{font-size:64px;font-weight:900;line-height:1;letter-spacing:-.05em}',
    '.qz-words small{display:block;margin-top:6px;font:700 20px/1.2 var(--body);letter-spacing:0;color:var(--text2)}.qz-words [lang]{line-height:1.7}',
    '.qz-say{position:absolute;right:20px;top:20px;z-index:4;width:48px;height:48px;border:0;border-radius:50%;display:grid;place-items:center;background:#FFFDF8;color:#14161A;box-shadow:0 3px 0 rgba(20,22,26,.3);cursor:pointer}',
    '.qz-qr{position:relative;display:flex;align-items:center;justify-content:center;gap:10px}.qz-qr .qz-say{position:static;flex:none;background:var(--soft);color:var(--gi);box-shadow:none}',
    '.qz-for{position:absolute;left:50%;top:0;transform:translateX(-50%);z-index:4;padding:9px 16px 7px;border-radius:0 0 14px 14px;background:#14161A;color:#FFC233;font:900 19px/1 var(--display);letter-spacing:-.02em;white-space:nowrap}.qz-screen.top .qz-in{top:36px}',
    '.qz-moment .qz-screen{animation:qz-bulb .9s steps(2,jump-none) infinite}@keyframes qz-bulb{0%{background-position:0 0}100%{background-position:7px 0}}',
    '.qz-q{margin:0;text-align:center;font:900 26px/1.1 var(--display);letter-spacing:-.03em;text-wrap:balance;color:var(--gi)}.qz-wrap.wide .qz-q{font-size:34px}',

    /* THE ANSWERS */
    '.qz-opts .gx-anss{width:100%;gap:10px}.qz-opts .gx-ans{font-size:20px;font-weight:800;min-height:60px;transition:transform .12s}.qz-opts .gx-anss.two .gx-ans{padding:9px 10px 9px 8px;gap:9px}',
    '.qz-opts .gx-anss.two .gx-ans-k{width:32px;height:32px;border-radius:10px;font-size:16px}.qz-wrap.wide .qz-opts .gx-ans{min-height:72px;font-size:22px}',
    '.qz-opts .gx-ans.qz-pick{background:#14161A;color:#FFC233;transform:scale(1.02)}.qz-opts .gx-ans.qz-pick small{color:inherit}.qz-opts .gx-ans.off{background:transparent;box-shadow:none;color:var(--gi)}.qz-opts .gx-ans.off .gx-ans-t{text-decoration:line-through}.qz-opts .gx-ans.off .gx-ans-k{background:var(--soft);color:var(--gi)}',
    /* four paintings to choose from: they take the screen\'s place */
    '.qz-wrap.tiles .qz-screen{display:none}.qz-wrap.tiles .qz-opts{flex:1 1 0;min-height:170px;display:flex}.qz-wrap.tiles .gx-anss{flex:1;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:12px}',
    '.qz-tile.gx-ans{display:block;min-height:0;padding:5px;overflow:hidden;border-radius:22px;text-align:left}.qz-tile .qz-ph{position:absolute;left:5px;right:5px;top:5px;bottom:5px;border-radius:17px;overflow:hidden;background:#14161A}.qz-tile img{width:100%;height:100%;object-fit:cover;display:block;transform:scale(1.08)}',
    '.qz-tile .gx-ans-k,.qz-opts .gx-anss.two .qz-tile .gx-ans-k{position:absolute;left:11px;top:11px;width:38px;height:38px;border-radius:12px;font-size:18px;z-index:2}.qz-tile .gx-ans-t{position:absolute;left:5px;right:5px;bottom:5px;z-index:2;padding:7px 12px;border-radius:0 0 17px 17px;background:var(--block);color:var(--text);font:800 18px/1.2 var(--body)}',
    '.qz-tile.long .gx-ans-t{font-size:16px;line-height:1.15;padding:6px 10px}.qz-tile.mute .gx-ans-t{display:none}.told .qz-tile.mute .gx-ans-t{display:block}.qz-tile.qz-pick.gx-ans{background:#14161A}.qz-tile.right .gx-ans-t{background:var(--ok);color:var(--ok-t)}.qz-tile.wrong .gx-ans-t{background:var(--no-soft);color:var(--text)}.qz-tile.right.gx-ans{box-shadow:0 0 0 5px var(--ok)}',
    '.qz-tile.off.gx-ans .qz-ph{opacity:.22}.qz-tile.off .gx-ans-t{background:transparent;color:var(--gi)}',

    /* THE THREE HELPS */
    '.qz-life{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}',
    '.qz-lbtn{display:flex;align-items:center;justify-content:center;gap:8px;min-height:60px;padding:6px 8px;border:0;border-radius:20px;background:var(--soft);color:var(--gi);font:800 15px/1.1 var(--body);text-align:left;cursor:pointer}.qz-lbtn svg,.qz-lbtn img{flex:none;width:38px;height:38px;object-fit:contain}',
    '.qz-wrap.wide .qz-lbtn{font-size:18px;min-height:66px}.qz-lbtn[disabled]{cursor:default;background:none;box-shadow:0 0 0 2px var(--soft) inset;text-decoration:line-through}.qz-lbtn[disabled] svg,.qz-lbtn[disabled] img{opacity:.4}.qz-lbtn:active:not([disabled]){transform:translateY(3px)}',
    '.qz-lbtn:focus-visible,.qz-say:focus-visible{outline:4px solid var(--gi);outline-offset:3px}.qz-screen .qz-say:focus-visible{outline-color:#FFC233}.qz-wrap.sprint .qz-life{display:none}',
    '.qz-key{display:none}@media (hover:hover) and (min-width:960px){.qz-key{display:inline-grid;place-items:center;min-width:24px;height:24px;border-radius:7px;background:var(--gi);color:var(--g);font:900 14px/1 var(--display);margin-left:2px}}',
    /* what Mithu says, over the foot of the screen */
    '.qz-hint{display:flex;align-items:flex-end;gap:8px}.qz-hint img{flex:none;height:62px;width:auto}.qz-wrap.wide .qz-hint img{height:96px}.qz-wrap.wide .qz-hint p{font-size:21px;padding:15px 20px}.qz-hint p{margin:0;flex:1;padding:11px 15px;border-radius:18px 18px 18px 4px;background:var(--block);color:var(--text);font:700 17px/1.32 var(--body);box-shadow:0 4px 0 var(--edge)}',

    /* after a right answer the whole stage is green: the answer and the steps under the lion stand out of it */
    '.yes .gx-ans.right.gx-ans{background:#FFFDF8;color:#14161A}.yes .gx-ans.qz-tile.right.gx-ans{box-shadow:0 0 0 5px #FFFDF8}.yes .qz-tile.right .gx-ans-t{background:#FFFDF8;color:#14161A}.yes .qz-step.past:not(.top),.yes .qz-rung.past{background:#1E6B12;color:#fff}',
    /* a sheet is up: the board keeps the painting, the answer and the lion, and lets the rest go */
    '.qz-wrap.held .qz-life,.qz-wrap.held .qz-hint{display:none}.qz-wrap.held:not(.wide) .gx-ans.dim{display:none}.qz-wrap.held .qz-screen{min-height:64px}.qz-wrap.held.tiles .qz-opts{min-height:110px}',
    '.qz-wrap.held:not(.wide):not(.side) .gx-anss.two,.qz-wrap.held.tiles:not(.wide) .gx-anss{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}',
    /* a phone on its side: the painting and the question left, the answers right */
    '.qz-wrap.side .qz-main{display:grid;grid-template:minmax(0,1fr) auto auto/minmax(0,1fr) minmax(0,1.05fr);gap:8px 14px}.qz-wrap.side .qz-screen{grid-area:1/1/2/2;min-height:0}.qz-wrap.side .qz-qr{grid-area:2/1/4/2}.qz-wrap.side .qz-opts{grid-area:1/2/3/3;align-self:center}.qz-wrap.side .qz-life{grid-area:3/2/4/3}.qz-wrap.side .qz-hint{grid-area:2/1/4/2}.qz-wrap.side.hinted .qz-qr{display:none}',
    '.qz-wrap.side .qz-q{font-size:21px}.qz-wrap.side .gx-anss{grid-template-columns:minmax(0,1fr);gap:7px}.qz-wrap.side .qz-opts .gx-ans{min-height:48px;font-size:18px;padding:4px 10px 4px 7px}.qz-wrap.side .gx-ans-k{width:32px;height:32px;font-size:16px;border-radius:10px}.qz-wrap.side .qz-lbtn{min-height:46px;font-size:14px}.qz-wrap.side .qz-lbtn svg,.qz-wrap.side .qz-lbtn img{width:28px;height:28px}',
    '.qz-wrap.side.tiles .qz-main{grid-template:minmax(0,1fr) auto/minmax(0,1fr) 210px}.qz-wrap.side.tiles .qz-opts{grid-area:1/1/3/2;align-self:stretch;min-height:0}.qz-wrap.side.tiles .qz-qr{grid-area:1/2/2/3;flex-direction:column}.qz-wrap.side.tiles .qz-life{grid-area:2/2/3/3;grid-template-columns:minmax(0,1fr);gap:6px}.qz-wrap.side.tiles .gx-anss{grid-template-columns:repeat(2,minmax(0,1fr))}.qz-wrap.side.tiles .qz-hint{grid-area:2/2/3/3}.qz-wrap.side.tiles.hinted .qz-life{display:none}.qz-wrap.side.tiles .qz-tile.gx-ans{min-height:0;padding:5px}',
    '.qz-wrap.side.held .qz-qr{display:none}.qz-wrap.side.held .qz-screen,.qz-wrap.side.held.tiles .qz-opts{min-height:0}.qz-wrap.side.held.tiles .qz-main{grid-template-columns:minmax(0,1fr)}',

    /* step down until it fits: the board never scrolls */
    '.f1 .qz-q{font-size:22px}.f1 .qz-opts .gx-ans{min-height:52px;font-size:18px}.f1 .qz-lbtn{min-height:50px}.f1 .qz-lbtn svg,.f1 .qz-lbtn img{width:28px;height:28px}.f1 .qz-main{gap:8px}.f1 .qz-climb{height:88px}',
    '.f2 .qz-screen{min-height:72px}.f2 .qz-opts .gx-anss{gap:7px}.f2 .qz-opts .gx-ans{min-height:46px;padding-top:4px;padding-bottom:4px}.f2 .qz-opts .gx-ans-k{width:32px;height:32px;border-radius:10px;font-size:16px}.f2 .qz-lbtn{min-height:44px;font-size:14px}.f2 .qz-hint p{font-size:16px;padding:8px 12px}.f2 .qz-hint img{height:46px}',
    '.f3 .qz-climb{height:70px}.f3 .qz-q{font-size:20px}.f3.pic .qz-screen{min-height:54px}.f3 .qz-opts .gx-ans{font-size:17px}',
    '.f4.pic .qz-screen{display:none}.f5 .qz-climb{display:none}',

    '.qz-hand{position:absolute;z-index:9;width:58px;height:58px;pointer-events:none;animation:qz-hand 3s ease-in-out 2 both}@keyframes qz-hand{0%{opacity:0;transform:translate(0,40px)}15%{opacity:1;transform:none}30%{transform:translateY(10px) scale(.92)}42%{transform:none}70%{opacity:1;transform:translate(var(--hx),0)}100%{opacity:0;transform:translate(var(--hx),30px)}}',
    '.qz-wrap.still *,.qz-wrap.still *:before{animation:none!important;transition:none!important}',
    '@media (prefers-reduced-motion:reduce){.qz-wrap *,.qz-wrap *:before{animation:none!important;transition:none!important}}'
  ].join('');

  function injectCSS() {
    if (!D || D.getElementById('qz-css')) return;
    var s = D.createElement('style');
    s.id = 'qz-css';
    s.appendChild(D.createTextNode(CSS));
    (D.head || D.documentElement).appendChild(s);
  }

  /* ==================================================================
     SMALL HELPERS
     ================================================================== */

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function reducedMotion() {
    try { return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    catch (e) { return false; }
  }
  function kidAge() {
    try { var a = W.BI && W.BI.S && +W.BI.S.age; return (a && a > 0) ? a : 8; }
    catch (e) { return 8; }
  }
  function calmNow() { return !!(D && D.documentElement && D.documentElement.hasAttribute('data-calm')); }
  function firstSentence(t) {
    var m = String(t || '').match(/^[^.!?]*(?:\.\d[^.!?]*)*[.!?]?["”]?/);
    return m ? m[0].trim() : '';
  }
  function wordsIn(t) { return String(t || '').split(/\s+/).filter(Boolean).length; }

  /* Does `text` give away `answer`? Word-boundary check on every meaningful
     word of the answer: 4+ letters always, 3 letters when they are a proper
     name in the original ("Goa", "Gir") rather than a stopword ("the"). */
  var SMALL = /^(the|and|for|who|was|its|his|her|are|you|one)$/i;
  function leaks(text, answer) {
    var words = String(answer).split(/[^A-Za-z]+/), i, w;
    text = String(text || '');
    for (i = 0; i < words.length; i++) {
      w = words[i];
      if (w.length < 3 || SMALL.test(w)) continue;
      if (w.length === 3 && w.charAt(0) === w.charAt(0).toLowerCase()) continue;
      if (new RegExp('\\b' + w + '\\b', 'i').test(text)) return true;
    }
    return false;
  }

  /* run-scope for timers and listeners so teardown is always clean */
  function scope() {
    var timers = [], offs = [], dead = false;
    return {
      get dead() { return dead; },
      later: function (fn, ms) {
        if (dead) return 0;
        var t = W.setTimeout(function () { if (!dead) fn(); }, ms);
        timers.push(t); return t;
      },
      on: function (target, type, fn) {
        if (!target || !target.addEventListener) return;
        target.addEventListener(type, fn, false);
        offs.push(function () { target.removeEventListener(type, fn, false); });
      },
      kill: function () {
        if (dead) return;
        dead = true;
        for (var i = 0; i < timers.length; i++) W.clearTimeout(timers[i]);
        for (var j = 0; j < offs.length; j++) { try { offs[j](); } catch (e) {} }
        timers = []; offs = [];
      }
    };
  }
  function detached(host) {
    return !!(D && D.body && host && host.nodeType === 1 && !D.body.contains(host));
  }

  /* the question said aloud, for a child who does not read English yet. The one mute holds here too. */
  function hush() { try { if (W.speechSynthesis) W.speechSynthesis.cancel(); } catch (e) {} }
  function muted() { try { return !!(W.IND_AUDIO && W.IND_AUDIO.state && W.IND_AUDIO.state.muted); } catch (e) { return false; } }
  function sayAloud(text) {
    if (!text || muted() || !W.speechSynthesis || !W.SpeechSynthesisUtterance) return false;
    try {
      hush();
      var u = new W.SpeechSynthesisUtterance(text), duck = W.IND_AUDIO && W.IND_AUDIO.duck;
      u.lang = 'en-IN'; u.rate = 0.92;
      if (duck) { duck(true); u.onend = u.onerror = function () { try { duck(false); } catch (e) {} }; }
      W.speechSynthesis.speak(u);
      return true;
    } catch (e) { return false; }
  }

  /* ==================================================================
     THE QUESTION FACTORY
     Every question: { key, kind, cat, band, q, ask, a, pool, … }
       key    — stable id: a round never repeats one, a miss comes back by it
       band   — 'easy' | 'mid' | 'hard' (drives the climb)
       kind   — what the child does with it; a level leans on some kinds (LEAN)
       ask    — the question, short; q — the question whole (screen words and all)
       clue   — words the screen shows in big type    big — a name it shows, { t, lang, sub }
       pic    — the painting that belongs to the question, never one that answers it
       tiles  — the answers are paintings, { name: src }; mute — their names wait for the answer
       pool   — every valid wrong answer; three are fixed by the key
       hint   — a nudge from the same record, leak-checked
       teach  — the answer said in one line; fact — one thing worth keeping, from the record
       src    — where a dated fact comes from; label, door — what "look at these again" opens
     ================================================================== */

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
                'July', 'August', 'September', 'October', 'November', 'December'];

  /* Boundary-sensitive geometry is never a game token (the map rule in CLAUDE.md and the same skip in
     games.js). The two territories merged in 2020 have no capital of their own to ask for. */
  var GEO_SKIP = { JK: 1, LA: 1 }, NO_CAP = { DD: 1, DN: 1 };
  var SENSITIVE = /partition|caste|massacre|jallianwala|riot|execut|hanged|communal/i;

  /* A state's painting stands beside its animal question only where the painting shows no animal at all:
     Assam's has the rhino in it, and Rajasthan's a camel and a peacock that are not the answer. */
  var PLATE_CLEAR = { BR: 1, CH: 1, GA: 1, HP: 1, KL: 1, MH: 1, ML: 1, MP: 1, MZ: 1, NL: 1, OR: 1, PY: 1, TG: 1, TN: 1, TR: 1 };
  /* whom people pray to is never a picture in a quiz */
  var NO_FACE = { rama: 1, sita: 1, lakshmana: 1, hanuman: 1, krishna: 1, balarama: 1 };
  /* paintings used small, as an answer to tap: none with a deity in it */
  var PLATE_TILE_NOT = { WB: 1, TN: 1 };
  /* the monuments the app has a painting of */
  var MON_ART = { taj: 'agra', qutub: 'delhi', hampi: 'hampi', konark: 'konark', sanchi: 'sanchi', ajanta: 'ajanta', golden: 'amritsar' };
  /* the eras the app has a painting for (city paintings; MH is the state's own plate) */
  var ERA_ART = { harappa: 'dholavira', 'buddha-age': 'vaishali', maurya: 'dhauli', gupta: 'nalanda', souths: 'mamallapuram', chola: 'thanjavur',
                  'temple-builders': 'konark', 'sultanate-mughal': 'agra', modern: 'sriharikota' };
  /* TAP THE WATERFALL: paintings where the thing is plain to see and no other thing on the list is.
     [ what is asked, the features, kinds that could be mistaken for it ] — looked at one by one */
  var LOOK = {
    falls:   ['the waterfall', ['jog-falls-ka', 'athirappilly-kl', 'dudhsagar-falls-ga', 'chitrakote-falls-ct', 'hundru-falls-jh', 'nohkalikai-falls-ml', 'kempty-falls-uk', 'dhuandhar-falls-mp'], { lake: 1 }],
    cave:    ['the cave', ['borra-caves-ap', 'mawsmai-cave-ml', 'krem-liat-prah-ml', 'kotumsar-cave-ct'], {}],
    desert:  ['the desert', ['thar-desert-rj', 'sam-dunes-rj'], {}],
    island:  ['the island', ['umananda-as', 'elephanta-island-mh', 'barren-island-an', 'minicoy-ld'], { coast: 1, lake: 1 }],
    peak:    ['the snowy peak', ['nanda-devi-uk', 'trishul-uk', 'chaukhamba-uk', 'kangto-ar', 'kangchenjunga-sk'], { glacier: 1 }],
    glacier: ['the glacier, a river of ice', ['gangotri-glacier-uk', 'zemu-glacier-sk'], { peak: 1, falls: 1 }],
    coast:   ['the beach', ['radhanagar-beach-an', 'marina-beach-tn', 'calangute-ga'], { island: 1, lake: 1, desert: 1 }],
    lake:    ['the lake', ['umiam-lake-ml', 'sukhna-lake-ch'], { island: 1, coast: 1, falls: 1, glacier: 1 }]
  };
  /* places on two states' border, or whose name the list writes short: no single fair answer */
  var NAT_NOT = { 'pulicat-lake-ap': 1, 'nagarjuna-sagar-ap': 1, 'national-chambal-sanctuary-up': 1, 'pench-national-park-mp': 1, 'ranjit-sagar-lake-pb': 1,
                  'ganga-delta-wb': 1, 'duduma-falls-or': 1, 'hogenakkal-tn': 1, 'gulf-of-mannar-tn': 1, 'seven-sisters-falls-sk': 1, 'seven-sisters-falls-ml': 1,
                  'marine-national-park-gj': 1, 'coral-atolls-ld': 1, 'promenade-beach-py': 1 };
  var NAT_TYPES = { falls: 1, cave: 1, lake: 1, desert: 1, island: 1, coast: 1, wetland: 1, park: 1, peak: 1 };
  /* festivals with one home the data puts first; a New Year or a full moon kept in many states has none */
  var HOME = { lohri: 1, pongal: 1, bihu: 1, vishu: 1, puthandu: 1, 'poila-boishakh': 1, 'ratha-yatra': 1, onam: 1, chhath: 1, 'durga-puja': 1 };
  /* festivals whose own line in the data says one festival and no other */
  var WHO = { lohri: 1, onam: 1, 'ratha-yatra': 1, holi: 1, diwali: 1, 'raksha-bandhan': 1, 'karva-chauth': 1, chhath: 1, janmashtami: 1, 'thrissur-pooram': 1, teej: 1 };

  /* Session memory: a question shown once is not shown again until the fresh ones run out. */
  var ASKED = {};

  function has(list, id) { return !!(list && list.indexOf(id) >= 0); }
  function plate(code) { return has(W.IND_STATE_ART, code) ? 'art/state/' + code + '.jpg' : null; }
  function cityArt(id) { return has(W.IND_CITY_ART, id) ? 'art/sabhyata/' + id + '.jpg' : null; }
  function natArt(id) { return has(W.IND_BHUGOL_ART, id) ? 'art/bhugol/' + id + '.jpg' : null; }
  function faceArt(id) { return id && has(W.IND_ART_IMG, id) ? 'art/' + id + '.png' : null; }

  function geoList() {
    var geo = W.IND_GEO && W.IND_GEO.states, out = [], code, g;
    if (!geo) return out;
    for (code in geo) {
      if (!geo.hasOwnProperty(code) || GEO_SKIP[code]) continue;
      g = geo[code];
      if (!g || !g.name || !g.capital) continue;
      out.push({ code: code, name: g.name, capital: g.capital, fact: g.fact || '',
                 isState: !g.type || g.type === 'state' });
    }
    return out;
  }
  function hash(str) {
    var h = 2166136261, i;
    str = String(str);
    for (i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function byHash(list, salt) {
    return list.slice().sort(function (a, b) { return hash(salt + '|' + a) - hash(salt + '|' + b); });
  }
  /* "the Taj Mahal", "the Borra Caves", but "Jog Falls" and "Humayun's Tomb" */
  function the(n) { return /(Temple|Caves?|Stupa|Minar|Mahal|Palace|Memorial|Monastery|ghats|Islands|Desert|Glacier|Railway|Harmandir Sahib|Garden|Complex|backwaters|Gateway of India|Rann|Rann of Kutch|Coast|Cliffs|Dunes|ghats|Sundarbans|Valley of Flowers|Bom Jesus)$/.test(n.split(' in ')[0]) && !/['’]s /.test(n) ? 'the ' + n : n; }
  function isAre(n) { return /(Caves|Islands|Hills|Cliffs|Dunes|ghats|backwaters|Gardens|bridges|Sundarbans)$| and | & /.test(n.split(' in ')[0]) ? ' are in ' : ' is in '; }
  /* short enough to read on a sheet: all of it, or its first sentence */
  function brief(t) { t = String(t || ''); return wordsIn(t) <= 20 ? t : firstSentence(t); }
  function upper(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  /* a name without its bracket: the Indian roller and the Indian roller (palapitta) are one bird */
  function bare(s) { return low(s).replace(/\s*\([^)]*\)/g, '').trim(); }
  function low(s) { return String(s == null ? '' : s).toLowerCase(); }
  /* the year a span opens and closes, BCE as minus: "about 3300–1300 BCE", "322–185 BCE", "1947 to now" */
  function span(when) {
    var n = String(when || '').match(/\d+/g) || [], bce = /BCE/.test(when), ce = /[^B]CE/.test(when), a, b;
    if (!n.length) return null;
    a = +n[0]; b = n.length > 1 ? +n[1] : /now|today/i.test(when) ? 3000 : a;
    if (bce && ce) a = -a; else if (bce) { a = -a; b = n.length > 1 ? -b : a; }
    return [a, b];
  }

  function buildBank() {
    var age = kidAge();
    var bank = { naksha: [], prakriti: [], khazana: [], utsav: [], itihaas: [], mahakavya: [] };

    /* the single gate every question passes: wrong answers from the same field, deduped, at least three
       of them; and the answer is never in the question, on the screen, or in the hint */
    function add(cat, band, kind, key, x) {
      var a = String(x.a || ''), q = String(x.q || x.ask || ''), seen = {}, clean = [], i, p;
      if (!a || !q) return;
      for (i = 0; i < x.pool.length; i++) {
        p = String(x.pool[i] || '');
        if (!p || bare(p) === bare(a) || seen[bare(p)]) continue;
        seen[bare(p)] = 1; clean.push(p);
      }
      if (clean.length < 3 || leaks(q, a)) return;
      x.key = key; x.kind = kind; x.cat = cat; x.band = band; x.a = a; x.q = q; x.ask = String(x.ask || q); x.pool = clean;
      x.hint = x.hint && !leaks(x.hint, a) ? String(x.hint) : 'It begins with “' + a.charAt(0) + '”.';
      x.teach = String(x.teach || (a + '.')); x.fact = String(x.fact || '');
      bank[cat].push(x);
    }

    var ST = W.IND_STATES || {}, geo = geoList(), i, j, k, s, r, byCode = {}, names = [], caps = [], stateNames = [], plates = {};
    for (i = 0; i < geo.length; i++) {
      s = geo[i]; byCode[s.code] = s; names.push(s.name); caps.push(s.capital);
      if (s.isState) { stateNames.push(s.name); if (plate(s.code) && !PLATE_TILE_NOT[s.code]) plates[s.name] = plate(s.code); }
    }
    /* one thing worth keeping about a state: its own line, or one of its page's short ones, fixed by the key */
    function stateFact(code, key) {
      var g = byCode[code], list = [], t = (ST[code] || {}).trivia || [], n;
      if (g && g.fact && wordsIn(g.fact) <= 20) list.push(g.fact);
      for (n = 0; n < t.length; n++) if (wordsIn(t[n]) <= 18 && !SENSITIVE.test(t[n])) list.push(t[n]);
      return list.length ? list[hash(key) % list.length] : (g ? g.fact : '');
    }
    function door(code) { return '#/state/' + code; }

    /* ---- NAKSHA · states and capitals (easy), places (middle) --------- */
    try {
      var capCount = {};
      for (i = 0; i < geo.length; i++) capCount[geo[i].capital] = (capCount[geo[i].capital] || 0) + 1;
      for (i = 0; i < geo.length; i++) {
        s = geo[i];
        if (!NO_CAP[s.code] && !leaks(s.name, s.capital) && !leaks(s.capital, s.name)) {
          add('naksha', 'easy', 'cap', 'cap:' + s.code, {
            q: 'Which city is the capital of ' + the(s.name) + '?', a: s.capital, pool: caps, pic: plate(s.code),
            teach: s.capital + ' is the capital of ' + the(s.name) + '.', fact: stateFact(s.code, 'cap:' + s.code),
            label: s.name, door: door(s.code) });
        }
        /* a capital two states share (Chandigarh) can never be a fair question */
        if (s.isState && capCount[s.capital] === 1 && !leaks(s.capital, s.name)) {
          add('naksha', 'easy', 'caprev', 'caprev:' + s.code, {
            q: 'Which state has its capital at ' + s.capital + '?', a: s.name, tiles: plates[s.name] ? plates : null,
            ask: plates[s.name] ? '' : 'Which state has this capital?', big: { t: s.capital },
            pool: plates[s.name] ? Object.keys(plates) : stateNames,
            hint: brief(s.fact), teach: s.capital + ' is the capital of ' + s.name + '.',
            fact: stateFact(s.code, 'caprev:' + s.code), label: s.name, door: door(s.code) });
        }
      }
    } catch (e) {}

    try {
      var mons = (W.IND_GEO && W.IND_GEO.monuments) || [], mm, home, stands, c2;
      for (i = 0; i < mons.length; i++) {
        mm = mons[i]; home = mm && byCode[mm.state];
        if (!home || !mm.name) continue;
        /* a monument the state pages place in another state is not asked: one of the two is out of date */
        stands = true;
        for (c2 in ST) if (ST.hasOwnProperty(c2) && c2 !== mm.state) for (j = 0; j < (ST[c2].places || []).length; j++) if (low(ST[c2].places[j].name) === low(mm.name)) stands = false;
        if (!stands) continue;
        add('naksha', 'mid', 'place', 'mon:' + mm.id, {
          q: 'Where would you travel to see ' + the(mm.name) + '?', a: home.name, pool: names, pic: cityArt(MON_ART[mm.id]),
          big: { t: mm.name }, hint: brief(mm.fact),
          teach: upper(the(mm.name)) + isAre(mm.name) + the(home.name) + '.', fact: brief(mm.fact), label: mm.name, door: door(mm.state) });
      }
      for (i = 0; i < geo.length; i++) {
        s = geo[i]; r = ST[s.code];
        if (!r) continue;
        for (j = 0; j < Math.min(2, (r.places || []).length); j++) {
          var pl = r.places[j];
          if (!pl || !pl.name || leaks(pl.name, s.name) || leaks(s.name, pl.name)) continue;
          var pn = pl.name.replace(', ', ' in '), ps = pl.name.split(',')[0];
          if (bank.naksha.some(function (x) { return x.kind === 'place' && x.label.split(' in ')[0] === ps; })) continue;
          add('naksha', 'mid', 'place', 'place:' + s.code + ':' + j, {
            q: 'Where in India would you go to see ' + the(pn) + '?', ask: 'Where in India would you go to see ' + (/are/.test(isAre(pn)) ? 'them' : 'it') + '?', a: s.name, pool: names, big: { t: pn },
            hint: brief(pl.what), teach: upper(the(pn)) + isAre(pn) + the(s.name) + '.', fact: brief(pl.what),
            label: pn, door: door(s.code) });
        }
        for (j = 0; j < Math.min(3, (r.trivia || []).length); j++) {
          var tv = r.trivia[j];
          if (!tv || wordsIn(tv) > 26 || SENSITIVE.test(tv) || leaks(tv, s.name) || leaks(tv, s.capital)) continue;
          add('naksha', 'mid', 'triv', 'triv:' + s.code + ':' + j, {
            q: 'Where is this? ' + tv, ask: 'Where is this?', clue: tv, a: s.name, pool: names,
            hint: leaks(s.capital, s.name) || NO_CAP[s.code] ? '' : 'Its capital is ' + s.capital + '.',
            teach: 'That is ' + the(s.name) + '.', fact: brief(s.fact), label: s.name, door: door(s.code) });
        }
      }
    } catch (e) {}

    /* ---- PRAKRITI · lakes, falls, caves and parks, each with its painting ---- */
    try {
      var feats = (W.IND_BHUGOL && W.IND_BHUGOL.features) || [], byId = {}, count = {}, f, t, ids, tgt, o;
      for (i = 0; i < feats.length; i++) { byId[feats[i].id] = feats[i]; count[low(feats[i].n)] = (count[low(feats[i].n)] || 0) + 1; }
      for (t in LOOK) if (LOOK.hasOwnProperty(t)) {
        for (i = 0; i < LOOK[t][1].length; i++) {
          tgt = byId[LOOK[t][1][i]];
          if (!tgt || !natArt(tgt.id)) continue;
          var tiles = {}, others = [], named = [];
          tiles[tgt.n] = natArt(tgt.id);
          for (o in LOOK) if (LOOK.hasOwnProperty(o) && o !== t && !LOOK[t][2][o] && !LOOK[o][2][t]) {
            /* one painting of each other kind, fixed by the question, so no two of the four are the same kind */
            ids = byHash(LOOK[o][1], tgt.id + '|' + o);
            if (byId[ids[0]] && natArt(ids[0])) { tiles[byId[ids[0]].n] = natArt(ids[0]); others.push(byId[ids[0]].n); }
            for (j = 0; j < LOOK[o][1].length; j++) if (byId[LOOK[o][1][j]]) named.push(byId[LOOK[o][1][j]].n);
          }
          add('prakriti', 'easy', 'look', 'look:' + tgt.id, {
            q: 'Tap ' + LOOK[t][0] + '.', a: tgt.n, pool: others, tiles: tiles, mute: true, hint: '',
            teach: (/Caves$/.test(tgt.n) ? 'These are ' : 'This is ') + the(tgt.n) + (byCode[tgt.st] ? ', in ' + the(byCode[tgt.st].name) : '') + '.', fact: brief(tgt.f), label: tgt.n, door: door(tgt.st) });
          if (leaks(LOOK[t][0], tgt.n)) add('prakriti', 'easy', 'name', 'name:' + tgt.id, {
            q: 'Which of these is in the painting?', a: tgt.n, pool: named, pic: natArt(tgt.id),
            teach: (/Caves$/.test(tgt.n) ? 'These are ' : 'This is ') + the(tgt.n) + (byCode[tgt.st] ? ', in ' + the(byCode[tgt.st].name) : '') + '.', fact: brief(tgt.f), label: tgt.n, door: door(tgt.st) });
        }
      }
      for (i = 0; i < feats.length; i++) {
        f = feats[i]; home = byCode[f.st];
        if (!home || !NAT_TYPES[f.t] || NAT_NOT[f.id] || NO_CAP[f.st] || count[low(f.n)] > 1 || /[()]|\bNP\b/.test(f.n) || !natArt(f.id)) continue;
        if (leaks(f.n, home.name) || bank.naksha.some(function (x) { return x.label === f.n; })) continue;
        add('prakriti', 'mid', 'nat', 'nat:' + f.id, {
          q: 'Where would you go to see ' + the(f.n) + '?', a: home.name, pool: names, pic: natArt(f.id), hint: brief(f.f),
          teach: upper(the(f.n)) + isAre(f.n) + the(home.name) + '.', fact: brief(f.f), label: f.n, door: door(f.st) });
      }
    } catch (e) {}

    /* ---- KHAZANA · state animals, birds and dishes -------------------- */
    try {
      var animals = [], birds = [], dishes = [];
      for (i = 0; i < geo.length; i++) {
        r = ST[geo[i].code];
        if (!r) continue;
        if (r.symbols && r.symbols.animal) animals.push(r.symbols.animal);
        if (r.symbols && r.symbols.bird) birds.push(r.symbols.bird);
        for (j = 0; j < (r.food || []).length; j++) if (r.food[j].dish) dishes.push(r.food[j].dish);
      }
      for (i = 0; i < geo.length; i++) {
        s = geo[i]; r = ST[s.code];
        if (!r) continue;
        ['animal', 'bird'].forEach(function (w) {
          var sym = r.symbols && r.symbols[w];
          if (sym) add('khazana', 'easy', w, w + ':' + s.code, {
            q: 'Which ' + w + ' is the state ' + w + ' of ' + the(s.name) + '?', a: sym, pool: w === 'animal' ? animals : birds,
            ask: PLATE_CLEAR[s.code] && plate(s.code) ? '' : 'Which is its state ' + w + '?', pic: PLATE_CLEAR[s.code] ? plate(s.code) : null, big: { t: s.name },
            teach: 'The state ' + w + ' of ' + the(s.name) + ' is the ' + sym + '.', fact: stateFact(s.code, w + ':' + s.code), label: s.name + ' — ' + sym, door: door(s.code) });
        });
        var own = {};
        for (j = 0; j < (r.food || []).length; j++) own[low(r.food[j].dish)] = 1;
        for (j = 0; j < Math.min(3, (r.food || []).length); j++) {
          var fd = r.food[j];
          if (!fd || !fd.dish || leaks(fd.dish, s.name)) continue;
          add('khazana', 'mid', 'food', 'food:' + s.code + ':' + j, {
            q: 'Which of these would you taste in ' + the(s.name) + '?', a: fd.dish, pool: dishes.filter(function (d) { return !own[low(d)]; }),
            pic: plate(s.code), big: { t: s.name }, hint: brief(fd.what),
            teach: upper(fd.dish) + ' is a taste of ' + the(s.name) + '.', fact: brief(fd.what), label: fd.dish, door: door(s.code) });
        }
      }
    } catch (e) {}

    /* ---- UTSAV · a festival's months, its home, its own line ----------
       Honest by construction: the data carries months, never dates, because most of these follow a lunar
       or lunisolar reckoning. So the question is which month it CAN come in, and a wrong answer is a month
       or a state the data says is not its own. No festival is ever "the biggest" — each is itself. */
    try {
      var fests = (W.IND_UTSAV && W.IND_UTSAV.festivals) || [], fe, whoNames = [];
      for (i = 0; i < fests.length; i++) if (WHO[fests[i].id] && fests[i].needs_review !== true) whoNames.push(fests[i].name);
      for (i = 0; i < fests.length; i++) {
        fe = fests[i];
        if (!fe || !fe.name || fe.needs_review === true) continue;
        var ms = fe.months || [], kid = firstSentence(fe.kid), kidFact = wordsIn(kid) < 4 ? '' : kid, big = { t: fe.script || fe.name, lang: scriptLang(fe.script), sub: fe.script ? fe.name : '' };
        if (/·/.test(big.t)) big = { t: fe.name };
        if (ms.length && ms.length <= 3) add('utsav', 'mid', 'fest', 'fest:' + fe.id, {
          q: 'In which of these months can ' + fe.name + ' come?', a: ms[0], pool: MONTHS.filter(function (m) { return ms.indexOf(m) < 0; }), big: big, hint: kid,
          teach: fe.name + ' can come in ' + ms.join(' or ') + '. The day is set by the calendar your family keeps.', fact: kidFact, label: fe.name, door: '#/festival/' + fe.id });
        var homes = fe.states || [];
        if (HOME[fe.id] && byCode[homes[0]]) add('utsav', 'easy', 'festhome', 'festhome:' + fe.id, {
          q: 'Where is ' + fe.name + ' at home?', a: byCode[homes[0]].name, big: big, hint: kid,
          pool: stateNames.filter(function (n) { return !homes.some(function (c) { return byCode[c] && byCode[c].name === n; }); }),
          teach: fe.name + ' is at home in ' + byCode[homes[0]].name + ', and many families keep it wherever they live.', fact: kidFact, label: fe.name, door: '#/festival/' + fe.id });
        if (WHO[fe.id]) add('utsav', 'hard', 'who', 'festwho:' + fe.id, {
          q: 'Which festival is this? ' + kid, ask: 'Which festival is this?', clue: kid, a: fe.name, pool: whoNames,
          hint: ms.length ? 'It can come in ' + ms[0] + '.' : '', teach: 'That is ' + fe.name + '.',
          fact: firstSentence(String(fe.kid).slice(kid.length).trim()), label: fe.name, door: '#/festival/' + fe.id });
      }
    } catch (e) {}

    /* ---- ITIHAAS · eras, moments, figures, which came first (hard) ----
       The gates in the data are the law: anything gated above this child's age stays out, needs_review eras
       stay out entirely, and a word screen keeps the buzzer away from ground that is a human author's. */
    try {
      var eras = (W.IND_ITIHAAS && W.IND_ITIHAAS.eras) || [], vis = [], whens = [], figs = [], er, art;
      for (i = 0; i < eras.length; i++) {
        er = eras[i];
        if (!er || !er.title || !er.when || er.needs_review === true || (er.gate || 4) > age) continue;
        vis.push(er); whens.push(er.when);
        for (j = 0; j < (er.figures || []).length; j++) if (er.figures[j] && er.figures[j].name && !/^The girl/.test(er.figures[j].name)) figs.push(er.figures[j].name);
      }
      var eraPic = function (x) { return cityArt(ERA_ART[x.id]) || (x.id === 'marathas-sikhs' ? plate('MH') : null); };
      var dated = function (m) { return !!(m && m.when && /\d/.test(m.when) && wordsIn(m.when) <= 5); };
      var eraTiles = {};
      for (i = 0; i < vis.length; i++) if (eraPic(vis[i])) eraTiles[vis[i].title] = eraPic(vis[i]);
      vis.forEach(function (era) {
        var from = (era.sources || [])[0], src = from ? 'From: ' + from : '', dr = '#/era/' + era.id, sp = span(era.when);
        art = eraPic(era);
        add('itihaas', 'hard', 'era', 'era:' + era.id, {
          q: 'When was the time called “' + era.title + '”?', a: era.when, pool: whens, pic: art, big: { t: era.title }, hint: firstSentence(era.hook),
          teach: era.title + ': ' + era.when + '.', fact: firstSentence(era.hook), src: src, label: era.title, door: dr });
        if (sp && eraTiles[era.title]) add('itihaas', 'hard', 'first', 'first:' + era.id, {
          q: 'Which of these is the oldest?', a: era.title, tiles: eraTiles, src: src, hint: firstSentence(era.hook),
          pool: vis.filter(function (v) { var z = span(v.when); return z && eraTiles[v.title] && z[0] > sp[1]; }).map(function (v) { return v.title; }),
          teach: '“' + era.title + '” is the oldest: ' + era.when + '.', fact: firstSentence(era.hook), label: era.title, door: dr });
        (era.moments || []).forEach(function (mo, n) {
          if (!dated(mo) || !mo.what || SENSITIVE.test(mo.what)) return;
          /* the year must not already sit in the sentence */
          if ((String(mo.when).match(/\d{3,4}/g) || []).some(function (y) { return mo.what.indexOf(y) >= 0; })) return;
          var mw = [];
          vis.forEach(function (v) { if (v.id !== era.id) (v.moments || []).forEach(function (ow) { if (dated(ow)) mw.push(ow.when); }); });
          add('itihaas', 'hard', 'mom', 'mom:' + era.id + ':' + n, {
            q: 'When did this happen? ' + mo.what, ask: 'When did this happen?', clue: mo.what, a: mo.when, pool: mw,
            /* the chapter's years are the help, unless this moment is one of them */
            hint: 'It is in the chapter called “' + era.title + '”' + ((String(mo.when).match(/\d+/g) || []).some(function (y) { return era.when.indexOf(y) >= 0; }) ? '' : ', ' + era.when) + '.', teach: 'It was ' + mo.when + '. The chapter is “' + era.title + '”.',
            fact: firstSentence(era.hook), src: src, label: era.title, door: dr });
        });
        (era.figures || []).forEach(function (fg, n) {
          if (!fg || !fg.name || !fg.line || figs.indexOf(fg.name) < 0 || SENSITIVE.test(fg.line) || leaks(fg.line, fg.name)) return;
          add('itihaas', 'hard', 'who', 'fig:' + era.id + ':' + n, {
            q: 'Who is this? ' + fg.line, ask: 'Who is this?', clue: fg.line, a: fg.name, after: faceArt(fg.id),
            pool: figs.filter(function (nm) { return !leaks(fg.line, nm); }),   /* a name the line mentions is no fair wrong answer */
            hint: 'Look in the chapter called “' + era.title + '”.', teach: 'You can read about ' + fg.name + ' in the chapter “' + era.title + '”.',
            fact: firstSentence(era.hook), src: src, label: fg.name, door: dr });
        });
      });
    } catch (e) {}

    /* ---- MAHAKAVYA · who's who in the epics (hard) -------------------- */
    try {
      var cast = W.IND_EPIC_CAST || {}, label = { ramayana: 'Ramayana', mahabharata: 'Mahabharata' }, id2;
      /* where to read about somebody: the first episode whose own words name them */
      var meet = function (ep, name) {
        var e = W['IND_EPIC_' + ep.toUpperCase()], list = (e && e.episodes) || [], re = new RegExp('\\b' + name.replace(/[^A-Za-z ]/g, '.') + '\\b'), i;
        for (i = 0; i < list.length; i++) if (list[i].title && (list[i].cards || []).some(function (c) { return re.test(c.text || ''); }))
          return 'Read about ' + name + ' in “' + list[i].title + '”, episode ' + (list[i].n || i + 1) + ' of the ' + label[ep] + '.';
        return '';
      };
      ['ramayana', 'mahabharata'].forEach(function (ep) {
        var group = [];
        for (id2 in cast) if (cast.hasOwnProperty(id2) && cast[id2] && cast[id2].of === ep && cast[id2].name && cast[id2].desc) group.push([id2, cast[id2]]);
        group.forEach(function (g) {
          var ch = g[1];
          if (leaks(ch.desc, ch.name) || (ch.alias || []).some(function (x) { return leaks(ch.desc, x); })) return;
          add('mahakavya', 'hard', 'epic', 'epic:' + ep + ':' + ch.name, {
            q: 'Who is this, in the ' + label[ep] + '? ' + ch.desc, ask: 'Who is this, in the ' + label[ep] + '?', clue: ch.desc, a: ch.name, after: NO_FACE[g[0]] ? null : faceArt(g[0]),
            pool: group.filter(function (o2) { return !leaks(ch.desc, o2[1].name); }).map(function (o2) { return o2[1].name; }),
            hint: '', teach: 'That is ' + ch.name + '.', fact: meet(ep, ch.name), label: ch.name, door: '#/epic/' + ep });
        });
      });
    } catch (e) {}

    return bank;
  }

  /* the language a script on its own belongs to, enough to set it in its own face */
  function scriptLang(t) {
    var R = [[/[\u0A00-\u0A7F]/, 'pa'], [/[\u0900-\u097F]/, 'hi'], [/[\u0980-\u09FF]/, 'bn'], [/[\u0A80-\u0AFF]/, 'gu'], [/[\u0B00-\u0B7F]/, 'or'], [/[\u0B80-\u0BFF]/, 'ta'],
             [/[\u0C00-\u0C7F]/, 'te'], [/[\u0C80-\u0CFF]/, 'kn'], [/[\u0D00-\u0D7F]/, 'ml'], [/[\u0600-\u06FF]/, 'ur']], i;
    for (i = 0; i < R.length; i++) if (t && R[i][0].test(t)) return R[i][1];
    return null;
  }

  /* ==================================================================
     DETERMINISM — nothing in the reward path is random (games spec §4.1.4). A question's three wrong
     answers, the two it takes away and its clue are fixed by its own key. Only the ORDER of the four is
     shuffled, because a fixed order would teach a place, not a fact.
     ================================================================== */
  function dealOptions(q) {
    var opts = shuffle([q.a].concat(byHash(q.pool, q.key + '|d').slice(0, 3)));
    return { options: opts, answer: opts.indexOf(q.a) };
  }
  function twoAway(q, options) {
    return byHash(options.filter(function (o) { return o !== q.a; }), q.key + '|5050').slice(0, 2);
  }
  /* what Mithu says: the question's own fact with the answer taken out of it; where that would only say
     the question back, or cannot be made safe, the leak-checked hint from the same record. */
  var PLAIN = { that: 1, this: 1, with: 1, from: 1, state: 1, animal: 1, bird: 1, capital: 1, stands: 1, time: 1, there: 1, called: 1, many: 1, families: 1, wherever: 1, they: 1, live: 1, keep: 1, home: 1 };
  /* where the record's fact is about something else (the state, not its capital city), the hint is the help */
  var HINTED = { cap: 1, animal: 1, bird: 1, epic: 1, who: 1, mom: 1 };
  function clueOf(q) {
    var a = String(q.a), list = [q.fact, q.teach], i;
    if (HINTED[q.kind]) return q.hint;
    for (i = 0; i < list.length; i++) {
      var t = String(list[i] || ''), l = low(t), al = low(a), at, parts, p, n;
      if (!t) continue;
      parts = a.split(/[\s,;:()–—-]+/);
      while ((at = l.indexOf(al)) >= 0) { t = t.slice(0, at) + '…' + t.slice(at + a.length); l = low(t); }
      for (n = 0; n < parts.length; n++) {
        p = parts[n].replace(/[^A-Za-z0-9]/g, '');
        if ((p.length < 3 && !/\d/.test(p)) || SMALL.test(p)) continue;
        t = t.replace(new RegExp('\\b' + p + '\\b', 'gi'), '…');
      }
      t = t.replace(/…\w+/g, '…').replace(/^[\s…—–:-]+/, '').replace(/^['’]s\s+/, '');
      var bad = leaks(t, a) || (a.match(/\d+/g) || []).some(function (d) { return t.indexOf(d) >= 0; });
      var asked = low(q.q), fresh = (low(t).match(/[a-z]{4,}/g) || []).filter(function (w) { return asked.indexOf(w) < 0 && !PLAIN[w]; }).length;
      if (!bad && fresh >= 3) return t.charAt(0).toUpperCase() + t.slice(1);
    }
    return q.hint;
  }

  /* ==================================================================
     THE GAME. One verdict a question, reported once at its first answer; done({score, asked,
     firstTryRight, level, levelNext, rung, lifelines}). `rung` is how high the climb went on first-try
     rights from the bottom with no help used: the host pays the ladder's `contest` from that.
     ================================================================== */

  var CATS = [
    { id: 'naksha',    label: 'Naksha',    en: 'states and places' },
    { id: 'prakriti',  label: 'Prakriti',  en: 'lakes, falls and parks' },
    { id: 'khazana',   label: 'Khazana',   en: 'food, animals and birds' },
    { id: 'utsav',     label: 'Utsav',     en: 'festivals' },
    { id: 'itihaas',   label: 'Itihaas',   en: 'history' },
    { id: 'mahakavya', label: 'Mahakavya', en: 'the two epics' }
  ];
  /* how many easy · middle · hard rungs each level climbs, and the kinds of question it leans on */
  var MIX = { 1: [8, 5, 2], 2: [6, 5, 4], 3: [5, 5, 5], 4: [3, 5, 7], 5: [2, 5, 8] };
  var LEAN = {
    1: { look: 4, name: 3, animal: 2, caprev: 1, bird: 1, cap: 0.5, festhome: 0.5, food: 3, nat: 3, place: 1, fest: 0.3, triv: 0.3, first: 3, who: 1, epic: 1, era: 0.3, mom: 0.2 },
    2: { cap: 2, caprev: 3, festhome: 2, animal: 1, bird: 1, look: 1, name: 1, food: 3, place: 3, nat: 1, fest: 1, triv: 0.5, first: 2, who: 2, epic: 2, era: 0.5, mom: 0.3 },
    3: {},
    4: { festhome: 2, bird: 2, triv: 5, nat: 1, place: 0.5, food: 0.5, fest: 1, who: 5, epic: 4, mom: 1, first: 1, era: 1 },
    5: { cap: 1, festhome: 1, triv: 2, fest: 1, place: 1, nat: 0.5, food: 0.5, first: 2, era: 2, mom: 3, who: 2, epic: 3 }
  };
  var LEVELS = [
    'look and tap: places, animals and plates of food',
    'states, their capitals and their festivals',
    'a bit of everything, easy to hard',
    'work it out from a clue',
    'history and the two epics'
  ];
  var SPRINT_MS = 60000, BAND_RANK = { easy: 0, mid: 1, hard: 2 };

  function clampLevel(l) { l = parseInt(l, 10); return l >= 1 && l <= 5 ? l : 3; }
  function bandOfAge(a) { return a <= 7 ? '4-7' : a <= 10 ? '8-10' : '11-12'; }
  /* the sprint is for the older children only, and never in Calm */
  function canSprint(band, calm) { return !calm && (band === '11-12' || (band === '8-10' && kidAge() >= 9)); }
  function inScope(q, sc) {
    if (!sc || !sc.set || !sc.set.length) return true;
    var id = String(q.key).split(':')[1];
    return sc.set.some(function (s) { s = String(s); return s === q.cat || s === q.key || s === id; });
  }

  /* what the start page asks: the topic, and — for 9 and up — the climb or the minute */
  function setupList() {
    var bank = buildBank(), list = [{ id: 'all', label: 'Sab kuch', sub: 'everything' }];
    CATS.forEach(function (c) { if (bank[c.id].length >= 15) list.push({ id: c.id, label: c.label, sub: c.en }); });
    var out = [{ id: 'topic', ask: 'Questions about', def: 'all', options: list }];
    if (canSprint(bandOfAge(kidAge()), calmNow())) out.push({ id: 'mode', ask: 'How to play', def: 'ladder', options: [
      { id: 'ladder', label: '15 rungs', sub: 'no clock' }, { id: 'sprint', label: '60 seconds', sub: 'how many can you do?' }] });
    return out;
  }

  /* drawings: a flag for the big rungs, and the three helps */
  var FLAG = '<svg class="qz-flag" viewBox="0 0 24 30" aria-hidden="true"><path d="M5 2v27" stroke="var(--gi)" stroke-width="3.4" stroke-linecap="round"/><path d="M6 3h16l-5 5.5 5 5.5H6z" fill="#E4472E"/></svg>';
  var ICON = {
    two: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="2" y="2" width="16" height="16" rx="5" fill="#8BE04E"/><rect x="22" y="22" width="16" height="16" rx="5" fill="#8FA8FF"/><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><rect x="23.5" y="3.5" width="13" height="13" rx="4" stroke-dasharray="3 5"/><rect x="3.5" y="23.5" width="13" height="13" rx="4" stroke-dasharray="3 5"/></g><path d="M25 5l10 10M35 5L25 15M5 25l10 10M15 25L5 35" stroke="#E4472E" stroke-width="3.4" stroke-linecap="round"/></svg>',
    mithu: '<img src="art/mithu-cut.webp" alt="">',
    swap: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="9" width="20" height="25" rx="5" fill="#8FA8FF" transform="rotate(-10 14 21)"/><rect x="15" y="8" width="21" height="26" rx="5" fill="#FFFDF8" stroke="#14161A" stroke-width="2.6"/><path d="M20 21a6 6 0 0110-4l2 2M32 14v5h-5M31 23a6 6 0 01-10 4l-1-1M19 30v-4h4" fill="none" stroke="#14161A" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    hand: '<svg viewBox="0 0 58 58" aria-hidden="true"><path d="M22 52c-6-6-12-14-15-21-2-5 4-8 7-4l6 7V9c0-7 9-7 9 0v16c1-5 9-5 9 1 1-4 8-4 8 2 2-3 7-2 7 3 0 9-2 15-6 21z" fill="#FFFDF8" stroke="#14161A" stroke-width="3" stroke-linejoin="round"/></svg>'
  };
  var LIFE = [['two', 'Two away'], ['mithu', 'Ask Mithu'], ['swap', 'Change it']];

  function gyanpati(host, opts, done) {
    opts = opts || {};
    injectCSS();
    var sc = scope(), SG = W.IND_STAGE, ST = SG.use(host, opts), val = opts.setup || {};
    var still = !!opts.reduced || !!opts.calm || reducedMotion();
    var bank = buildBank(), HARD = opts.skin === 'mode-gyanpati-hard', level = clampLevel(opts.level);
    var band = opts.band || bandOfAge(kidAge()), young = band === '4-7';
    var sprintable = canSprint(band, opts.calm);
    var scoped = opts.scope && opts.scope.set && opts.scope.set.length ? opts.scope : null;
    var topic = !scoped && bank[val.topic] && bank[val.topic].length ? val.topic : 'all';
    var sprint = sprintable && (scoped ? scoped.mode : val.mode) === 'sprint';

    var phase = 'ask', qs = [], total = 0, idx = 0, got = 0, asked = 0, marks = [], reviewN = 0;
    var current = null, deal = null, selected = -1, finished = false, result = null;
    var life = { two: false, mithu: false, swap: false }, lifeArmed = false, usedOn = {}, anyLife = false;
    var rung = 0, climbing = true, high = 0, later = [], again = null, told = {}, swaps = 0;
    var clock = { left: SPRINT_MS, last: 0, raf: 0, held: false };
    var el = {}, fullH = 0, shape = '', roomH = 0;

    /* ---- the round: this child's own misses first, then the climb ---- */
    function pool() {
      var out = [], k, j;
      for (k in bank) if (bank.hasOwnProperty(k) && (topic === 'all' || topic === k)) for (j = 0; j < bank[k].length; j++) if (inScope(bank[k][j], scoped)) out.push(bank[k][j]);
      return out;
    }
    /* n questions out of a band: fresh ones first, and spread over the kinds this level leans on */
    function take(list, n, have, out) {
      var lean = HARD ? {} : LEAN[level], count = {}, by = {}, k, i, q, best, bv, v;
      shuffle(list).sort(function (a, b) { return (ASKED[a.key] || 0) - (ASKED[b.key] || 0); }).forEach(function (x) { if (!have[x.key]) (by[x.kind] = by[x.kind] || []).push(x); });
      for (i = 0; i < n; i++) {
        best = null; bv = 1e9;
        for (k in by) if (by.hasOwnProperty(k) && by[k].length) { v = ((count[k] || 0) + 0.5 + Math.random() * 0.4) / (lean[k] || 1); if (v < bv) { bv = v; best = k; } }
        if (!best) return;
        q = by[best].shift(); count[best] = (count[best] || 0) + 1;
        /* no two questions of a round about the same thing */
        if (out.some(function (o) { return o.label === q.label || o.a === q.a; }) && list.length > n * 3) { i--; continue; }
        have[q.key] = 1; out.push(q);
      }
    }
    function apart(list) {                     /* the same kind of question never twice running, where it can be helped */
      var out = [], rest = list.slice(), i, last = null;
      while (rest.length) { for (i = 0; i < rest.length && rest[i].kind === last; i++) {} if (i === rest.length) i = 0; last = rest[i].kind; out.push(rest.splice(i, 1)[0]); }
      return out;
    }
    function plan() {
      var all = pool(), by = { easy: [], mid: [], hard: [] }, byKey = {}, have = {}, review = [], climb = [], mix = HARD ? [0, 5, 10] : MIX[level], want;
      all.forEach(function (q) { by[q.band].push(q); byKey[q.key] = q; });
      (opts.again || []).forEach(function (k) { if (review.length < 3 && byKey[k] && !have[k] && !(HARD && byKey[k].band === 'easy')) { have[k] = 1; review.push(byKey[k]); } });
      take(by.easy, mix[0], have, climb); take(by.mid, mix[1], have, climb); take(by.hard, mix[2], have, climb);
      want = 15 - review.length;
      if (climb.length < want) take(HARD ? by.mid.concat(by.hard) : all, want - climb.length, have, climb);
      climb.sort(function (a, b) { return BAND_RANK[a.band] - BAND_RANK[b.band]; });
      climb = climb.slice(0, want);
      var e = apart(climb.filter(function (q) { return q.band === 'easy'; })), m = apart(climb.filter(function (q) { return q.band === 'mid'; })), h = apart(climb.filter(function (q) { return q.band === 'hard'; }));
      reviewN = review.length; qs = review.concat(e, m, h); total = qs.length;
    }

    function hook() {
      host.__qzState = {
        game: 'gyanpati', ladder: HARD ? 'hard' : 'classic', level: level, sprint: sprint, sprintable: sprintable, topic: topic,
        bands: qs.map(function (q) { return q.band; }), kinds: qs.map(function (q) { return q.kind; }), review: reviewN,
        phase: phase, qIndex: idx, total: total, key: current ? current.key : '', retry: !!again,
        question: current ? current.q : '', options: deal ? deal.options : [], answerIndex: deal ? deal.answer : -1, selected: selected,
        correct: got, asked: asked, marks: marks.slice(), rung: rung, lion: high, later: later.map(function (q) { return q.key; }),
        lifelines: { two: life.two, mithu: life.mithu, swap: life.swap }, timeLeft: sprint ? Math.ceil(clock.left / 1000) : null, result: result
      };
    }

    /* ---- the board, built once; only the question changes, so the lion can move ---- */
    function build() {
      host.innerHTML = '<div class="qz-wrap' + (still ? ' still' : '') + (sprint ? ' sprint' : '') + '" tabindex="-1">' +
        '<div class="qz-climb" role="img"></div><div class="qz-main">' +
        '<div class="qz-screen"><div class="qz-in"></div></div>' +
        '<div class="qz-qr"><h2 class="qz-q" aria-live="polite"></h2><button type="button" class="qz-say" data-go="say" aria-label="Read it to me">' + ((SG.icon && SG.icon.on) || '') + '</button></div>' +
        '<div class="qz-hint" hidden></div><div class="qz-opts"></div>' +
        '<div class="qz-life" role="group" aria-label="Helps">' + LIFE.map(function (l, i) {
          return '<button type="button" class="qz-lbtn" data-life="' + l[0] + '">' + ICON[l[0]] + '<span>' + l[1] + '</span><span class="qz-key" aria-hidden="true">' + (i + 5) + '</span></button>'; }).join('') + '</div>' +
        '</div></div>';
      var q = function (s) { return host.querySelector(s); };
      el = { wrap: q('.qz-wrap'), climb: q('.qz-climb'), main: q('.qz-main'), screen: q('.qz-screen'), inn: q('.qz-in'), q: q('.qz-q'), opts: q('.qz-opts'), life: q('.qz-life'), hint: q('.qz-hint') };
    }
    function lionHTML() { return '<div class="qz-lion"><span>' + ST.pal() + '</span></div>'; }
    function isTop(n) { return n > 0 && n % 5 === 0; }

    /* THE CLIMB, drawn for the shape of this screen */
    function drawClimb() {
      var h = '', i, n = total;
      if (sprint) {
        el.climb.className = 'qz-climb'; el.climb.style.height = '';
        el.climb.innerHTML = '<div class="qz-road"><b class="qz-sec" data-role="timer"></b><div class="qz-track"><i><u></u></i>' + lionHTML() + '</div></div>';
        el.climb.style.height = '92px'; el.climb.style.margin = '0';
        el.lion = el.climb.querySelector('.qz-lion'); return run();
      }
      if (shape === 'wide') {
        el.climb.style.height = fullH + 'px';
        h = '<span class="qz-rail" style="left:52px;top:52px;bottom:0"></span><span class="qz-rail" style="right:28px;top:52px;bottom:0"></span>';
        for (i = 1; i <= n; i++) h += '<span class="qz-rn' + (isTop(i) ? ' top' : '') + '" data-rn="' + i + '">' + i + '</span><span class="qz-rung' + (isTop(i) ? ' top' : '') + '" data-r="' + i + '">' + (isTop(i) ? FLAG : '') + '</span>';
        el.climb.innerHTML = h + lionHTML();
      } else {
        el.climb.style.height = '';
        h = '<div class="qz-strip"><span class="qz-step ground"></span>';
        for (i = 1; i <= n; i++) h += '<span class="qz-step' + (isTop(i) ? ' top' : '') + '" data-r="' + i + '">' + i + (isTop(i) ? FLAG : '') + '</span>';
        el.climb.innerHTML = h + '</div>' + lionHTML();
      }
      el.lion = el.climb.querySelector('.qz-lion');
      place(false);
    }
    function place(hop) {
      if (sprint || !el.lion) return;
      var H = el.climb.clientHeight, n = total, lh, i, y, gap, list;
      if (shape === 'wide') {
        lh = Math.min(96, H * 0.15); gap = (H - lh - 26) / n;
        list = el.climb.querySelectorAll('.qz-rung');
        for (i = 1; i <= n; i++) {
          y = H - 14 - i * gap;
          list[i - 1].style.top = y + 'px';
          el.climb.querySelector('[data-rn="' + i + '"]').style.top = (y + (isTop(i) ? 3 : -2)) + 'px';
        }
        el.lion.style.height = lh + 'px';
        el.lion.style.transform = 'translate(' + Math.round((38 + el.climb.clientWidth - 14) / 2 - lh * 0.42) + 'px,' + Math.round((high ? H - 14 - high * gap : H) - lh + 5) + 'px)';
      } else {
        /* as many steps as this screen shows, and the last of them still under the top edge */
        var W0 = el.climb.clientWidth, sw = W0 >= 640 ? 78 : 62, base = H - (H < 80 ? 26 : H > 150 ? 44 : 32), rise = Math.min(H < 80 ? 11 : 15, (base - 30) / (W0 / sw - 1.4));
        lh = Math.min(H > 150 ? 136 : 84, base + 2);
        list = el.climb.querySelectorAll('.qz-step');
        for (i = 0; i <= n; i++) { list[i].style.top = (base - i * rise) + 'px'; list[i].style.left = (i ? i * sw : -4 * sw) + 'px'; list[i].style.width = (i ? sw : 5 * sw) + 'px'; }
        el.climb.querySelector('.qz-strip').style.transform = 'translate(' + (30 - high * sw) + 'px,' + high * rise + 'px)';
        el.lion.style.height = lh + 'px';
        el.lion.style.transform = 'translate(' + Math.round(30 + sw / 2 - lh * 0.42) + 'px,' + Math.round(base - lh + 4) + 'px)';
      }
      Array.prototype.forEach.call(el.climb.querySelectorAll('[data-r]'), function (s) { s.classList.toggle('past', +s.getAttribute('data-r') <= high); });
      el.climb.setAttribute('aria-label', high ? 'The lion is on rung ' + high + ' of ' + n : 'The lion is at the foot of the ' + n + ' rungs');
      if (hop && !still) { var sp = el.lion.firstChild; sp.classList.remove('hop'); void sp.offsetWidth; sp.classList.add('hop'); }
    }

    /* THE ROOM: the board takes all of it, and steps down until it fits */
    function onRoom(r) {
      if (!el.wrap) return;
      var held = !!r.sheet, was = shape;
      if (!held || !fullH) fullH = r.h;
      shape = r.w >= 900 && fullH >= 520 ? 'wide' : fullH < 470 && r.w > fullH * 1.4 ? 'side' : 'tall';
      if (sprint && shape === 'wide') shape = 'tall';
      roomH = r.h;
      el.wrap.style.height = roomH + 'px';
      el.wrap.classList.toggle('grand', shape === 'tall' && !sprint && r.w >= 640 && fullH >= 900); el.wrap.classList.toggle('wide', shape === 'wide'); el.wrap.classList.toggle('side', shape === 'side'); el.wrap.classList.toggle('held', held);
      if (was !== shape) drawClimb(); else if (shape === 'wide' && !held) el.climb.style.height = fullH + 'px';
      fit(); place(false);
    }
    function over() { return el.main.scrollHeight > el.main.clientHeight + 1 || el.wrap.scrollHeight > el.wrap.clientHeight + 1 && shape !== 'wide'; }
    function fit() {
      var i, w = el.inn.querySelector('.qz-words'), px;
      for (i = 1; i <= 5; i++) el.wrap.classList.remove('f' + i);
      for (i = 1; i <= 5 && over(); i++) el.wrap.classList.add('f' + i);
      if (w) {
        px = w.classList.contains('big') ? 84 : shape === 'wide' ? 38 : 30;
        do { w.style.fontSize = px + 'px'; px -= 2; } while (px >= 17 && (w.offsetHeight > el.inn.clientHeight || w.scrollWidth > el.inn.clientWidth));
      }
    }

    /* the minute: delta time, and a hidden tab or an open sheet changes nothing (games spec §1.5) */
    function run() {
      var s = Math.max(0, Math.ceil(clock.left / 1000)), t = host.querySelector('[data-role="timer"]'), u = el.climb.querySelector('.qz-track u'), pc = 100 * (1 - Math.max(0, clock.left) / SPRINT_MS);
      if (t && t.textContent !== String(s)) { t.textContent = s; ST.progress(SPRINT_MS / 1000 - s, SPRINT_MS / 1000, s + ' seconds left'); }
      if (u) u.style.width = pc + '%';
      if (el.lion) { var w = el.climb.querySelector('.qz-track').clientWidth - 62; el.lion.style.transform = 'translateX(' + Math.round(w * pc / 100) + 'px)'; }
      el.climb.setAttribute('aria-label', s + ' seconds left');
      if (host.__qzState) host.__qzState.timeLeft = s;
    }
    function tick() {
      if (sc.dead || !sprint || phase === 'end') return;
      clock.raf = W.requestAnimationFrame(function (now) {
        if (sc.dead || phase === 'end') return;
        if (detached(host)) { sc.kill(); return; }
        if (clock.last && !(D && D.hidden) && !clock.held && phase !== 'locked') clock.left -= Math.min(250, now - clock.last);
        clock.last = now; run();
        if (clock.left <= 0 && phase === 'ask') { finish(); return; }
        tick();
      });
    }
    sc.on(D, 'visibilitychange', function () { clock.last = 0; });

    /* ---- one question ---- */
    function ask() {
      if (!again && idx >= total) { if (later.length && !sprint) return oneMore(); return finish(); }
      if (ST.mood) ST.mood('');
      phase = 'ask'; selected = -1; lifeArmed = false;
      current = again || qs[idx];
      deal = dealOptions(current);
      ASKED[current.key] = (ASKED[current.key] || 0) + 1;
      var q = current, tiles = q.tiles, longest = 0, at = high + 1;
      ST.title('Gyanpati', again ? 'again' : sprint ? 'question ' + (idx + 1) : (HARD ? 'hard ladder, ' : '') + (idx + 1) + ' of ' + total);
      if (!sprint) ST.progress(again ? total : idx, total);
      deal.options.forEach(function (o) { longest = Math.max(longest, o.length, 1.5 * Math.max.apply(null, o.split(/[\s–-]+/).map(function (x) { return x.length; }))); });
      el.wrap.className = el.wrap.className.replace(/ (tiles|pic|told|yes|hinted|qz-moment)\b/g, '') + (tiles ? ' tiles' : q.pic ? ' pic' : '') + (!again && !sprint && isTop(at) ? ' qz-moment' : '');
      el.inn.innerHTML = q.pic ? '<img src="' + esc(q.pic) + '" alt="" draggable="false">' : wordsHTML(q);
      var tag = el.screen.querySelector('.qz-for'); if (tag) tag.parentNode.removeChild(tag);
      el.screen.classList.toggle('top', !again && !sprint && isTop(at));
      if (!again && !sprint && isTop(at)) el.screen.insertAdjacentHTML('beforeend', '<span class="qz-for">For rung ' + at + '</span>');
      el.q.textContent = q.ask;
      el.hint.hidden = true; el.hint.innerHTML = '';
      el.opts.innerHTML = tiles ? tilesHTML(q, deal.options) : ST.answers(deal.options, { cols: longest <= 16 && shape !== 'side' ? 'two' : '', label: 'Choose an answer' });
      Array.prototype.forEach.call(el.opts.querySelectorAll('.gx-ans'), function (b) { b.classList.add('qz-opt'); });
      lifeButtons();
      hook(); fit(); place(false);
      if (D.activeElement === D.body || !host.contains(D.activeElement)) try { el.wrap.focus({ preventScroll: true }); } catch (e) {}
      if (young && opts.stage) sc.later(readIt, still ? 120 : 420);
      var n = qs[idx + 1]; if (n && !again) preload(n);
    }
    function preload(n) { var d = n.tiles ? dealOptions(n).options.map(function (o) { return n.tiles[o]; }) : [n.pic]; d.forEach(function (s) { if (s) { var im = new W.Image(); im.src = s; } }); }
    function wordsHTML(q) {
      if (q.clue) return '<div class="qz-words">' + esc(q.clue) + '</div>';
      var b = q.big || { t: q.a ? '?' : '' };
      return '<div class="qz-words big"><span' + (b.lang ? ' lang="' + b.lang + '"' : '') + '>' + esc(b.t) + '</span>' + (b.sub ? '<small>' + esc(b.sub) + '</small>' : '') + '</div>';
    }
    function tilesHTML(q, list) {
      return '<div class="gx-anss two" role="group" aria-label="Choose a painting">' + list.map(function (o, i) {
        return '<button type="button" class="gx-ans qz-tile' + (q.mute ? ' mute' : '') + (o.length > 18 ? ' long' : '') + '" data-i="' + i + '"' + (q.mute ? ' aria-label="Painting ' + (i + 1) + '"' : '') + '><span class="gx-ans-k" aria-hidden="true">' + (i + 1) + '</span><span class="qz-ph"><img src="' + esc(q.tiles[o]) + '" alt="" draggable="false"></span><span class="gx-ans-t">' + esc(o) + '</span></button>'; }).join('') + '</div>';
    }
    function lifeButtons() {
      Array.prototype.forEach.call(el.life.children, function (b) { var k = b.getAttribute('data-life'); b.disabled = life[k] || !!again || phase !== 'ask'; if (again) b.disabled = true; });
      el.life.style.display = again ? 'none' : '';
    }
    function readIt() {
      if (!current || phase !== 'ask') return;
      var t = current.ask + (current.clue ? ' ' + current.clue : '');
      if (!current.tiles || !current.mute) t += ' ' + deal.options.map(function (o, i) { return (i + 1) + ': ' + o + '.'; }).join(' ');
      sayAloud(t);
    }

    /* ONE TAP ANSWERS. The block goes dark at once; the verdict follows — a breath later on a big rung */
    function pick(k) {
      if (phase !== 'ask' || !deal) return;
      var b = el.opts.querySelectorAll('.qz-opt')[k];
      if (!b || b.disabled || b.classList.contains('off')) return;
      phase = 'locked'; selected = k; hush(); noHand();
      b.classList.add('qz-pick'); lifeButtons(); hook();
      if (still) judge(); else sc.later(judge, sprint ? 160 : el.wrap.classList.contains('qz-moment') ? 900 : 380);
    }

    function judge() {
      if (sc.dead || phase !== 'locked') return;
      var q = current, right = selected === deal.answer, b = el.opts.querySelectorAll('.qz-opt')[selected], up = 0, used = !!usedOn[idx];
      b.classList.remove('qz-pick');
      ST.mark(el.opts, deal.answer, selected);
      el.wrap.classList.add('told'); el.wrap.classList.toggle('yes', right);
      if (q.after && right) el.inn.innerHTML = '<img src="' + esc(q.after) + '" alt="" style="object-fit:contain;transform:none">';
      if (!again) {
        marks[idx] = right ? 1 : 0; asked++;
        if (right) got++;
        else if (!sprint && later.length < 3) later.push(q);
        if (!sprint) { if (climbing && right && !used) rung = idx + 1; else climbing = false; }
        phase = right ? 'offer' : 'miss';
        if (typeof opts.answer === 'function') {
          try {
            opts.answer({ id: q.key, right: right, firstTry: true, skill: 'gyanpati.' + q.cat, objective: null, lifeline: used, review: idx < reviewN,
                          label: q.label, door: q.door, set: q.key });
          } catch (e) {}
        }
      } else { phase = right ? 'offer' : 'miss'; ST.mood(still ? '' : right ? 'cheer' : 'oops'); if (W.IND_SFX && right) W.IND_SFX.play('tap'); }
      if (right && !sprint) { high++; up = high; place(true); }
      hook();
      if (sprint) clock.held = !right;
      var show = function () { if (right) yes(q, up); else no(q); };
      if (still) show(); else sc.later(show, right ? (sprint ? 0 : 480) : 340);
    }
    function yes(q, up) {
      if (sc.dead) return;
      if (sprint) { sc.later(next, still ? 200 : 420); return; }
      var f = q.fact && !told[q.fact] && !leaks0(q.fact, q.q) ? q.fact : q.teach, big = isTop(up);
      told[f] = 1;
      if (big && !still && SG.petals) SG.petals(el.wrap);
      if (big && W.IND_SFX && !still) W.IND_SFX.play(up === 15 ? 'medal' : 'unlock');
      ST.right({ head: big ? 'Rung ' + up + '!' : 'Yes!', answer: q.a, teach: f, src: q.src, hold: big, ms: Math.min(6200, 1500 + 260 * wordsIn(f)) }, next);
    }
    /* a fact that is only the question over again is not worth saying */
    function leaks0(f, q) { return q.indexOf(f) >= 0; }
    function no(q) {
      if (sc.dead) return;
      var more = q.fact && wordsIn(q.teach) + wordsIn(q.fact) <= 30 && q.q.indexOf(q.fact) < 0 ? ' ' + q.fact : '';
      ST.miss({ answer: q.a, teach: q.teach + more, src: q.src }, next);
    }
    function next() {
      if (sc.dead || (phase !== 'offer' && phase !== 'miss')) return;
      clock.held = false; clock.last = 0;
      if (sprint && clock.left <= 0) return finish();
      if (again) { again = later.shift() || null; if (!again) return finish(); return ask(); }
      idx++; ask();
    }
    /* ONE MORE LOOK: up to three that got away, asked again before the round ends. Nothing is reported —
       the first answer is the one that counts — but the lion climbs for it */
    function oneMore() { again = later.shift(); ask(); }

    function finish() {
      if (phase === 'end') return;
      phase = 'end'; hush();
      if (clock.raf && W.cancelAnimationFrame) W.cancelAnimationFrame(clock.raf);
      var ratio = asked ? got / asked : 0;
      result = { win: asked > 0 && ratio >= 0.5, score: got, asked: asked, firstTryRight: got, level: level,
                 levelNext: ratio >= 0.8 ? Math.min(5, level + 1) : ratio < 0.5 ? Math.max(1, level - 1) : level,
                 rung: sprint ? 0 : rung, lifelines: anyLife, sprint: sprint, correct: got, total: asked };
      if (!sprint) { result.facts = [{ n: high, t: high === 1 ? 'rung climbed' : 'rungs climbed' }]; if (high >= total && total >= 15) result.head = 'Gyanpati!'; }
      hook(); host.__qzDone = result;
      if (finished) return;
      finished = true; sc.kill();
      if (typeof done === 'function') done(result);
    }

    /* THE HELPS: each once a round, fixed for the question, and a choice — the big prize is for none */
    function help(which) {
      if (sprint || again || phase !== 'ask' || !deal || life[which]) return;
      var bs = el.opts.querySelectorAll('.qz-opt'), cand;
      if (which === 'swap') {
        var have = {}; qs.forEach(function (q) { have[q.key] = 1; });
        cand = pool().filter(function (q) { return q.band === current.band && !have[q.key]; }).map(function (q) { return q.key; });
        if (!cand.length) return;
        cand = byHash(cand, current.key + '|swap')[0];
      }
      life[which] = true; anyLife = true; usedOn[idx] = true; lifeArmed = false; noHand();
      if (W.IND_SFX) W.IND_SFX.play('tap');
      if (which === 'two') {
        var off = twoAway(current, deal.options);
        Array.prototype.forEach.call(bs, function (b, k) { if (off.indexOf(deal.options[k]) >= 0) { b.disabled = true; b.classList.add('off'); } });
        lifeButtons(); hook();
      } else if (which === 'mithu') {
        var c = clueOf(current); told[c] = 1;
        el.hint.innerHTML = '<img src="art/mithu-cut.webp" alt=""><p role="status">' + esc(c) + '</p>'; el.hint.hidden = false; el.wrap.classList.add('hinted');
        if (young) sayAloud(c);
        lifeButtons(); hook(); fit();
      } else {
        pool().forEach(function (q) { if (q.key === cand) qs[idx] = q; });
        swaps++; ask();
      }
    }

    /* the first time ever: a hand shows that an answer is tapped — over all of them, never the right one */
    var hand = null;
    function noHand() { if (hand) { hand.parentNode && hand.parentNode.removeChild(hand); hand = null; } }
    function showHand() {
      var met = W.BI && W.BI.S && W.BI.S.met && W.BI.S.met.gyanpati, r, w;
      if (still || !opts.stage || (met && Object.keys(met).length)) return;
      r = el.opts.getBoundingClientRect(); w = el.wrap.getBoundingClientRect();
      hand = D.createElement('span'); hand.className = 'qz-hand'; hand.setAttribute('aria-hidden', 'true'); hand.innerHTML = ICON.hand;
      hand.style.left = (r.left - w.left + r.width * 0.2) + 'px'; hand.style.top = (r.top - w.top + r.height * 0.55) + 'px'; hand.style.setProperty('--hx', Math.round(r.width * 0.5) + 'px');
      el.wrap.appendChild(hand); sc.later(noHand, 6200);
    }

    /* input ----------------------------------------------------------- */
    sc.on(host, 'click', function (e) {
      var t = e.target, b = t.closest && t.closest('.qz-opt,[data-life],[data-go]');
      if (!b || b.disabled) return;
      if (b.classList.contains('qz-opt')) pick(+b.getAttribute('data-i'));
      else if (b.hasAttribute('data-life')) help(b.getAttribute('data-life'));
      else if (b.getAttribute('data-go') === 'say') readIt();
    });
    sc.on(host, 'pointerdown', noHand);
    sc.on(D, 'keydown', function (e) {
      if (sc.dead || e.metaKey || e.ctrlKey || e.altKey) return;
      if (detached(host)) { sc.kill(); return; }
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || ST.busy() || phase !== 'ask') return;
      var k = e.key, bs, at, cols, d;
      if (/^[lL]$/.test(k) && !sprint) { lifeArmed = true; return; }
      if (lifeArmed && /^[1-3]$/.test(k)) { e.preventDefault(); help(LIFE[+k - 1][0]); return; }
      lifeArmed = false;
      if (/^[1-4]$/.test(k)) { e.preventDefault(); pick(+k - 1); }
      else if (/^[a-dA-D]$/.test(k)) { e.preventDefault(); pick(k.toLowerCase().charCodeAt(0) - 97); }
      else if (/^[5-7]$/.test(k)) { e.preventDefault(); help(LIFE[+k - 5][0]); }
      else if (/^[rR]$/.test(k)) readIt();
      else if (/^Arrow/.test(k)) {
        bs = Array.prototype.filter.call(el.opts.querySelectorAll('.qz-opt'), function (b) { return !b.disabled; });
        if (!bs.length) return;
        e.preventDefault(); at = bs.indexOf(D.activeElement);
        cols = bs.length > 1 && Math.abs(bs[0].getBoundingClientRect().top - bs[1].getBoundingClientRect().top) < 4 ? 2 : 1;
        d = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : k === 'ArrowDown' ? cols : -cols;
        bs[at < 0 ? 0 : (at + d + bs.length) % bs.length].focus({ preventScroll: true });
      }
    });

    build();
    if (sprint) { qs = shuffle(pool()); total = qs.length; } else plan();
    if (!total) { topic = 'all'; plan(); }
    ST.onRoom(onRoom);
    ask();
    if (sprint) { run(); tick(); }
    showHand();
    var fn = function () { finished = true; phase = 'end'; hush(); if (!opts.stage && ST.destroy) ST.destroy(); if (clock.raf && W.cancelAnimationFrame) W.cancelAnimationFrame(clock.raf); sc.kill(); };
    fn.destroy = fn;
    return fn;
  }

  /* ==================================================================
     REGISTRY — pushed, never assigned: games.js owns the array.
     ================================================================== */

  /* test seam for tools/check-quiz.js: the pure parts, so what is fixed can be checked without a race */
  W.IND_GYAN = { bank: buildBank, deal: dealOptions, two: twoAway, clue: clueOf, leaks: leaks, setup: setupList, PLATE_CLEAR: PLATE_CLEAR, LOOK: LOOK };

  function entry(id, name, sub, hide) {
    return { id: id, name: name, sub: sub, icon: 'star', minutes: 6, hide: hide,
      blurb: 'Fifteen questions, easy to hard, and a lion who climbs a rung for every one you know. Three helps, one fact after each answer, and a miss comes back before the end.',
      tag: 'quiz show', c: '#5A420A', c2: '#FFC233', teaches: true, levels: LEVELS,
      how: 'Tap the answer you think is right. Every right one takes the lion up a rung.',
      practised: 'knowing India: its places, food, festivals and stories',
      setup: setupList, set: { noun: 'answers known' }, engine: gyanpati };
  }
  W.IND_GAMES = W.IND_GAMES || [];
  /* triviamaster was folded into this one; an old link still opens it. The hub hides it. */
  W.IND_GAMES.push(entry('gyanpati', 'Kaun Banega Gyanpati?', 'the quiz show', false), entry('triviamaster', 'Trivia Master', 'now inside Gyanpati', true));
})();
