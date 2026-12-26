/* Bizzing India — THE MELA (mini-games).

   The carnival. Four playable engines, each a drill wearing a costume:
     rangoli    · Rangoli Rush   — pattern, symmetry, memory
     statehunt  · Yatra / State Hunt — states, capitals, signatures
     festival   · Festival Frenzy — festival ↔ region ↔ month ↔ why
     jataka     · Jataka Jump    — hear the tale, pick the moral

   Idiom, copied from Bizzing Bee's saga engines and non-negotiable here:
     window.IND_GAMES = [ { id, name, blurb, icon, minutes, engine(host, opts, done) } ]
       host  — a DOM element the engine fills
       opts  — config bag, may be empty
       done  — call once with { win, score, kauris } when the game ends
       return — a teardown function (also exposed as .destroy for saga callers)

   House rules honoured throughout:
     · EVERY game plays fully with keyboard AND with touch/mouse.
     · prefers-reduced-motion is respected.
     · No lives, no hearts, no shaming. A wrong tap is a nudge and another go.
     · The answer is never printed on screen before it is earned.
     · No hardcoded colour except where the art itself carries meaning.

   Plain script, no modules, no build. Art helpers (IND_AVATAR, IND_ICON,
   IND_MOTIF, GATTU, IND_MAP) are used only when present. */

(function () {
  'use strict';

  var W = typeof window !== 'undefined' ? window : null;
  if (!W) return;
  var D = W.document || null;

  /* ==================================================================
     STYLE — injected once, everything scoped under .mela-
     ================================================================== */

  var CSS = [
    '.mela-wrap{display:flex;flex-direction:column;gap:var(--space-lg);color:var(--text);font-family:var(--body,system-ui,sans-serif);-webkit-tap-highlight-color:transparent}',
    '.mela-hud{display:flex;align-items:flex-end;justify-content:space-between;gap:var(--space-lg);flex-wrap:wrap}',
    '.mela-hud b{display:block;font:800 19px/1.15 var(--display);letter-spacing:-.01em}',
    '.mela-kicker{display:block;font-size:13px;font-weight:700;color:var(--muted)}',
    '.mela-pips{display:flex;gap:6px;align-items:center;padding-bottom:3px}',
    '.mela-pip{width:11px;height:11px;border-radius:50%;border:0;background:var(--surface)}',
    '.mela-pip.on{background:var(--accent);border-color:var(--accent)}',
    '.mela-pip.now{border-color:var(--accent);box-shadow:0 0 0 3px var(--surface2)}',

    '.mela-stage{background:var(--bg2);border:0;border-radius:var(--radius-lg);padding:var(--space-lg);position:relative;overflow:hidden}',
    '.mela-stage:before{content:"";position:absolute;top:0;right:0;bottom:auto;left:0;height:3px;background:linear-gradient(90deg,var(--accent),var(--accent3),var(--accent2));opacity:.5}',
    '.mela-art{display:flex;justify-content:center;width:min(100%,148px);margin:2px auto 6px}',
    '.mela-art svg{display:block;width:100%;height:auto}',
    '.mela-q{font:700 20px/1.3 var(--display);margin:2px 0 4px;text-align:center}',
    '.mela-tale{font-size:16px;line-height:1.65;color:var(--text);background:var(--surface);border:0;border-radius:var(--radius-lg);padding:var(--space-lg);margin:6px 0 10px}',
    '.mela-hint{font-size:13px;color:var(--muted);text-align:center;margin:10px 0 0}',
    '.mela-feed{min-height:22px;margin:0;text-align:center;font-size:14.5px;font-weight:600;color:var(--muted)}',
    '.mela-feed.good{color:var(--good)}',
    '.mela-feed.warm{color:var(--accent2)}',

    '.mela-opts{display:grid;gap:10px;grid-template-columns:1fr;margin-top:10px}',
    '@media(min-width:520px){.mela-opts.two{grid-template-columns:1fr 1fr}}',
    '.mela-opt{display:flex;align-items:center;gap:10px;text-align:left;width:100%;min-height:54px;padding:10px 14px;cursor:pointer;',
    'background:var(--surface);border:0;border-radius:var(--radius-lg);color:var(--text);font:600 16px/1.35 var(--body);transition:transform .12s ease,border-color .12s ease,background .12s ease}',
    '.mela-opt:hover:not(:disabled){border-color:var(--accent);transform:translateY(-2px)}',
    '.mela-opt:focus-visible{outline:3px solid var(--accent2);outline-offset:2px}',
    '.mela-num{flex:0 0 auto;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:var(--surface2);border:0;font:700 13px var(--body);color:var(--muted)}',
    '.mela-opt-t{flex:1}',
    '.mela-opt-s{display:block;font-weight:500;font-size:13px;color:var(--muted);margin-top:2px}',
    '.mela-opt.is-right{background:var(--surface2);border-color:var(--good);color:var(--text)}',
    '.mela-opt.is-right .mela-num{background:var(--good);border-color:var(--good);color:var(--bg2)}',
    '.mela-opt.is-off{opacity:.45;cursor:default}',
    '.mela-opt:disabled{cursor:default;transform:none}',

    '.mela-teach{margin-top:12px;background:var(--surface2);border:0;border-left:4px solid var(--accent);border-radius:var(--radius-lg);padding:var(--space-lg);font-size:15px;line-height:1.6}',
    '.mela-teach b{color:var(--accent2)}',
    '.mela-row{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:12px}',
    '.mela-btn{cursor:pointer;min-height:46px;padding:11px 22px;border-radius:999px;border:1px solid var(--accent);background:var(--accent);color:var(--bg2);font:700 15px var(--body)}',
    '.mela-btn.ghost{background:transparent;color:var(--text);border-color:var(--line)}',
    '.mela-btn:hover{filter:brightness(1.06)}',
    '.mela-btn:focus-visible{outline:3px solid var(--accent2);outline-offset:2px}',
    '.mela-btn:disabled{opacity:.5;cursor:default}',

    /* mini map */
    '.mela-mini{display:block;width:100%;max-width:190px;height:auto;max-height:210px;margin:10px auto 0}',
    '.mela-mini .land{fill:var(--surface2);stroke:var(--line);stroke-width:2}',
    '.mela-mini .hit{fill:var(--accent);stroke:var(--accent2);stroke-width:2}',

    /* result card */
    '.mela-done{text-align:center}',
    '.mela-done h3{font:800 24px var(--display);margin:6px 0 4px}',
    '.mela-done p{margin:0 0 4px;font-size:15.5px;line-height:1.55;color:var(--muted)}',

    '@media(prefers-reduced-motion:reduce){.mela-wrap *,.mela-wrap *:before,.mela-wrap *:after{animation:none!important;transition:none!important}',
    '.mela-opt:hover:not(:disabled){transform:none}}'
  ].join('');

  var cssDone = false;
  function injectCSS() {
    if (cssDone || !D) return;
    cssDone = true;
    if (D.getElementById('mela-css')) return;
    var s = D.createElement('style');
    s.id = 'mela-css';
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
  function pickN(a, n) { return shuffle(a).slice(0, n); }
  function one(a) { return a[Math.floor(Math.random() * a.length)]; }

  function reducedMotion() {
    try { return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    catch (e) { return false; }
  }
  function focusSoft(el) {
    if (!el || !el.focus) return;
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }
  }
  function canSpeak() {
    return !!(W.IND_SAY || (W.speechSynthesis && W.SpeechSynthesisUtterance));
  }
  function speak(text) {
    try {
      if (W.IND_SAY) { W.IND_SAY(text); return true; }
      if (W.speechSynthesis && W.SpeechSynthesisUtterance) {
        W.speechSynthesis.cancel();
        var u = new W.SpeechSynthesisUtterance(text);
        u.rate = 0.92; u.pitch = 1.02; u.lang = 'en-IN';
        W.speechSynthesis.speak(u);
        return true;
      }
    } catch (e) {}
    return false;
  }
  function hushSpeech() { try { if (W.speechSynthesis) W.speechSynthesis.cancel(); } catch (e) {} }

  function avatarHTML(id, size) {
    if (W.IND_AVATAR) { var a = W.IND_AVATAR(id, size || 92); if (a) return a; }
    if (W.IND_MOTIF && W.IND_MOTIF.lotus) return W.IND_MOTIF.lotus;
    return '';
  }
  function mascotHTML(mood, size) {
    if (W.GATTU) {
      var g = W.GATTU(mood || 'happy');
      if (g) return g.replace('<svg ', '<svg width="' + (size || 96) + '" height="' + (size || 96) + '" ');
    }
    return avatarHTML('ganesha', size || 96);
  }
  function motifHTML(name) {
    return (W.IND_MOTIF && W.IND_MOTIF[name]) ? W.IND_MOTIF[name] : '';
  }

  /* Praise, never scolding. */
  var CHEERS = ['Shabaash!', 'Bahut khoob!', 'Wah!', 'Ekdum sahi!', 'Very good!', 'Kya baat!'];
  var NUDGES = [
    'Not that one — try another.',
    'Have another go, you are close.',
    'Keep thinking — pick again.',
    'Try one more.'
  ];

  /* Shared chrome: title bar, progress pips, stage, polite live region. */
  function shell(host, title, kicker, nPips) {
    injectCSS();
    var pips = '';
    for (var i = 0; i < nPips; i++) pips += '<span class="mela-pip"></span>';
    host.innerHTML =
      '<div class="mela-wrap">' +
        '<div class="mela-hud">' +
          '<div><span class="mela-kicker">' + esc(kicker) + '</span><b>' + esc(title) + '</b></div>' +
          '<div class="mela-pips" aria-hidden="true">' + pips + '</div>' +
        '</div>' +
        '<div class="mela-stage"></div>' +
        '<p class="mela-feed" role="status" aria-live="polite"></p>' +
      '</div>';
    var ref = {
      stage: host.querySelector('.mela-stage'),
      pips: host.querySelector('.mela-pips'),
      feed: host.querySelector('.mela-feed')
    };
    ref.say = function (msg, tone) {
      if (!ref.feed) return;
      ref.feed.textContent = msg || '';
      ref.feed.className = 'mela-feed' + (tone ? ' ' + tone : '');
    };
    ref.mark = function (i, state) {
      if (!ref.pips) return;
      var all = ref.pips.children;
      for (var k = 0; k < all.length; k++) {
        all[k].className = 'mela-pip' + (k < i ? ' on' : '') + (k === i && state !== 'end' ? ' now' : '');
      }
    };
    return ref;
  }

  /* A run-scope for timers and listeners so teardown is always clean. */
  function scope() {
    var timers = [], offs = [], dead = false;
    return {
      get dead() { return dead; },
      later: function (fn, ms) {
        if (dead) return 0;
        var t = W.setTimeout(function () { if (!dead) fn(); }, ms);
        timers.push(t); return t;
      },
      every: function (fn, ms) {
        if (dead) return 0;
        var t = W.setInterval(function () { if (!dead) fn(); }, ms);
        timers.push(t); return t;
      },
      on: function (target, type, fn, capture) {
        if (!target || !target.addEventListener) return;
        target.addEventListener(type, fn, capture || false);
        offs.push(function () { target.removeEventListener(type, fn, capture || false); });
      },
      kill: function () {
        if (dead) return;
        dead = true;
        for (var i = 0; i < timers.length; i++) { W.clearTimeout(timers[i]); W.clearInterval(timers[i]); }
        for (var j = 0; j < offs.length; j++) { try { offs[j](); } catch (e) {} }
        timers = []; offs = [];
        hushSpeech();
      }
    };
  }

  /* A shell may throw the host away without calling teardown (a plain back
     button does exactly that). The engines notice and clean themselves up
     rather than leaving a document-level key handler behind. */
  function detached(host) {
    return !!(D && D.body && host && host.nodeType === 1 && !D.body.contains(host));
  }

  function teardownOf(sc, extra) {
    var fn = function () { sc.kill(); if (extra) { try { extra(); } catch (e) {} } };
    fn.destroy = fn;   /* saga callers use .destroy() */
    return fn;
  }

  /* ==================================================================
     CHOICE BOARD — the shared quiz machine
     Used by statehunt, festival and jataka. Full keyboard support:
     Tab / arrows to move, Enter or Space to choose, 1–4 as shortcuts.

     It reports to the host (docs/32, games spec §1.1): one answer() per
     item at its first attempt, and done({win, score, asked, firstTryRight,
     level, levelNext}). A wrong first answer HOLDS on the miss card —
     "Not quite.", the right answer, its teach — until Aage (§1.4). There
     is no elimination: nothing is greyed out one guess at a time.
     ================================================================== */

  var QZ_CSS = [
    '.mela-wrap .gm-miss{margin-top:12px;background:var(--surface2);border:0;border-left:4px solid var(--accent2);border-radius:var(--radius-lg);padding:var(--space-lg);font-size:15.5px;line-height:1.6}',
    '.mela-wrap .gm-ans{font-weight:700}',
    '.mela-wrap .gm-teach{margin:6px 0 10px}',
    '.mela-opt.is-warm{border-style:dashed;border-color:var(--accent2)}',
    '@media(max-width:720px){.mela-wrap .mela-teachbox:not(:empty){position:sticky;bottom:calc(74px + env(safe-area-inset-bottom));z-index:6;background:var(--bg2);border-radius:var(--radius-lg)}}'
  ].join('');
  function injectQuizCSS() {
    if (!D || D.getElementById('mela-quiz-css')) return;
    var s = D.createElement('style');
    s.id = 'mela-quiz-css';
    s.appendChild(D.createTextNode(QZ_CSS));
    (D.head || D.documentElement).appendChild(s);
  }

  function optionsHTML(opts, twoUp) {
    var h = '<div class="mela-opts' + (twoUp ? ' two' : '') + '" role="group" aria-label="Choose an answer">';
    for (var i = 0; i < opts.length; i++) {
      h += '<button type="button" class="mela-opt" data-i="' + i + '">' +
             '<span class="mela-num" aria-hidden="true">' + (i + 1) + '</span>' +
             '<span class="mela-opt-t">' + esc(opts[i].t) +
               (opts[i].s ? '<span class="mela-opt-s">' + esc(opts[i].s) + '</span>' : '') +
             '</span></button>';
    }
    return h + '</div>';
  }

  function quizLevel(opts) { var l = parseInt(opts && opts.level, 10); return l >= 1 && l <= 5 ? l : 3; }
  function scopeSet(opts) { return (opts && opts.scope && opts.scope.set && opts.scope.set.length) ? opts.scope.set.map(String) : null; }

  /* quizGame(host, spec, done)
     spec = {
       title, kicker, count, level, answer (the host's report fn),
       build()      -> [round]  (fresh each play)
       round = { id, skill, artHTML, kicker, question, taleHTML, options:[{t,s}], answer:int,
                 teachHTML, teachText, speakText }
       hint         -> string shown under the options
     } */
  function quizGame(host, spec, done) {
    var sc = scope();
    injectQuizCSS();
    var rounds = spec.build();
    var ref = shell(host, spec.title, spec.kicker, rounds.length);
    var idx = 0, firstTryRight = 0, asked = 0, finished = false, result = null;
    var current = null, phase = 'ask';

    function hook() {
      host.__melaState = { phase: phase, idx: idx, total: rounds.length, id: current ? current.id : null,
                           answer: current ? current.answer : -1, asked: asked, firstTryRight: firstTryRight, result: result };
    }
    function optionEls() {
      return ref.stage ? ref.stage.querySelectorAll('.mela-opt') : [];
    }

    function moveFocus(dir) {
      var els = optionEls(), live = [], i;
      for (i = 0; i < els.length; i++) if (!els[i].disabled) live.push(els[i]);
      if (!live.length) return;
      var at = -1;
      for (i = 0; i < live.length; i++) if (live[i] === (D && D.activeElement)) at = i;
      var next = at < 0 ? 0 : (at + dir + live.length) % live.length;
      focusSoft(live[next]);
    }

    /* ONE VERDICT PER ITEM, at its first and only attempt */
    function choose(btn) {
      if (phase !== 'ask' || !btn || btn.disabled || !current) return;
      var i = parseInt(btn.getAttribute('data-i'), 10), right = i === current.answer;
      var els = optionEls();
      for (var k = 0; k < els.length; k++) {
        els[k].disabled = true;
        if (k === current.answer) els[k].classList.add('is-right');
        else if (k === i) els[k].classList.add('is-warm');
      }
      asked++;
      if (right) firstTryRight++;
      if (typeof spec.answer === 'function') {
        try { spec.answer({ id: current.id, right: right, firstTry: true, skill: current.skill, objective: null }); } catch (e) {}
      }
      phase = right ? 'told' : 'miss';
      if (right) ref.say(one(CHEERS), 'good');
      else ref.say('', '');
      reveal(right, i);
      hook();
    }

    function reveal(right) {
      var box = ref.stage.querySelector('.mela-teachbox');
      if (!box) return;
      var last = idx >= rounds.length - 1;
      if (right) {
        box.innerHTML =
          '<div class="mela-teach">' + current.teachHTML + '</div>' +
          '<div class="mela-row"><button type="button" class="mela-btn" data-go="next">' +
            (last ? 'See how I did' : 'Next') + '</button></div>';
      } else {
        /* THE MISS CARD (docs/32): it holds — nothing new renders until Aage */
        box.innerHTML =
          '<div class="gm-miss" role="status"><b>Not quite.</b> <span class="gm-ans">' + esc(current.options[current.answer].t) + '</span>' +
            '<p class="gm-teach">' + esc(current.teachText) + '</p>' +
            '<button type="button" class="mela-btn gm-aage" data-gm="aage">Aage →</button></div>' +
          (current.teachHTML && /mela-mini/.test(current.teachHTML) ? '<div class="mela-teach">' + current.teachHTML + '</div>' : '');
      }
      var b = box.querySelector('[data-go="next"], [data-gm="aage"]');
      sc.later(function () { focusSoft(b); }, 60);
    }

    function advance() {
      if (phase !== 'told' && phase !== 'miss') return;
      idx++;
      render();
    }

    function render() {
      if (sc.dead) return;
      current = rounds[idx];
      phase = 'ask';
      ref.mark(idx);
      if (!current) return finish();
      ref.say('');
      ref.stage.innerHTML =
        (current.artHTML ? '<div class="mela-art">' + current.artHTML + '</div>' : '') +
        '<p class="mela-kicker" style="text-align:center">' + esc(current.kicker) + '</p>' +
        '<h3 class="mela-q">' + esc(current.question) + '</h3>' +
        (current.taleHTML ? '<div class="mela-tale">' + current.taleHTML + '</div>' : '') +
        (current.speakText && canSpeak()
          ? '<div class="mela-row"><button type="button" class="mela-btn ghost" data-go="say">' +
            (W.IND_ICON ? W.IND_ICON('sound', 18) : '') + ' Read it to me</button></div>' : '') +
        optionsHTML(current.options, spec.twoUp) +
        '<p class="mela-hint">' + esc(spec.hint || 'Tap an answer — or use the arrow keys and press Enter. Number keys 1–4 work too.') + '</p>' +
        '<div class="mela-teachbox"></div>';
      hook();
      sc.later(function () {
        var first = ref.stage.querySelector('.mela-opt');
        if (first) focusSoft(first);
      }, 60);
    }

    function finish() {
      if (finished || phase === 'end') return;
      phase = 'end';
      var n = rounds.length, ratio = asked ? firstTryRight / asked : 0, lv = spec.level || 3;
      result = { win: asked > 0 && ratio >= 0.5, score: firstTryRight, asked: asked, firstTryRight: firstTryRight,
                 level: lv, levelNext: ratio >= 0.8 ? Math.min(5, lv + 1) : ratio < 0.5 ? Math.max(1, lv - 1) : lv };
      ref.mark(n, 'end');
      ref.say('');
      /* the headline is read from the score: no "Shabaash" on a round that went the other way (§1.7) */
      ref.stage.innerHTML =
        '<div class="mela-done">' +
          '<div class="mela-art">' + mascotHTML(ratio >= 0.5 ? 'wow' : 'happy', 104) + '</div>' +
          '<h3>' + esc(ratio >= 0.8 ? one(CHEERS) : ratio >= 0.5 ? 'Well played!' : 'Every one of them taught.') + '</h3>' +
          '<p>You knew <b>' + firstTryRight + ' of ' + n + '</b> on the first try.</p>' +
          '<div class="mela-row">' +
            '<button type="button" class="mela-btn" data-go="out">Finish</button>' +
          '</div>' +
        '</div>';
      hook();
      sc.later(function () { focusSoft(ref.stage.querySelector('[data-go="out"]')); }, 60);
    }

    function bail() {
      if (finished || !result) return;
      finished = true;
      host.__melaDone = result;
      sc.kill();
      if (typeof done === 'function') done(result);
    }

    sc.on(ref.stage, 'click', function (e) {
      var t = e.target;
      var opt = t.closest ? t.closest('.mela-opt') : null;
      if (opt) { choose(opt); return; }
      var gm = t.closest ? t.closest('[data-gm="aage"]') : null;
      if (gm) { advance(); return; }
      var go = t.closest ? t.closest('[data-go]') : null;
      if (!go) return;
      var what = go.getAttribute('data-go');
      if (what === 'next') advance();
      else if (what === 'say') { if (current) speak(current.speakText); }
      else if (what === 'out') bail();
    });

    sc.on(D, 'keydown', function (e) {
      if (sc.dead || !ref.stage) return;
      if (detached(host)) { sc.kill(); return; }
      var tag = (e.target && e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'Enter' && (phase === 'told' || phase === 'miss')) {
        /* a focused button fires its own click on Enter — stay out of its way */
        if (e.target && e.target.tagName === 'BUTTON' && host.contains(e.target)) return;
        e.preventDefault(); advance(); return;
      }
      if (phase !== 'ask') return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); moveFocus(1); return; }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); moveFocus(-1); return; }
      if (/^[1-4]$/.test(e.key)) {
        var els = optionEls(), n = parseInt(e.key, 10) - 1;
        if (els[n] && !els[n].disabled) { e.preventDefault(); choose(els[n]); }
      }
    });

    render();
    return teardownOf(sc, function () { finished = true; });
  }

  /* ==================================================================
     GAME 1 · RANGOLI RUSH (docs/34, the stage; games spec §4.5)
     The board is a doorstep. A rangoli draws itself in coloured powder, the
     wind takes it, and the child draws it back. Every pattern is built by
     folding, so one dot is the whole of its fold: lay one, and the mirror —
     or the turn — lays the rest. Remember half, or a quarter; the doorstep
     does the other part. What is made is then shown whole and larger. A
     hundred doorsteps, five a sitting, the path kept per child.

     Every fourth doorstep is a regional tradition, credited by its name and
     region (the folk-art rule, CLAUDE.md), and each can be failed: kolam
     (Tamil Nadu) — follow the hidden order of one continuous line; muggu
     (Andhra Pradesh, Telangana) — turned four ways round its centre; alpana
     (Bengal) — curves on a grid; mandana (Rajasthan) — geometric, on a wall;
     rangoli (Maharashtra, Gujarat and widely).

     It teaches, so it reports (docs/32): ONE answer per doorstep —
     {id:'level-N', right, firstTry, skill:'memory.pattern'}, first try only
     with no second look. A miss holds, shows the pattern with what was right
     marked, and comes round once more, unreported. A clear needs 80% of the
     dots right in the right colour, so a random dotter clears nothing (R2).
     ================================================================== */

  /* the four powders, each with its own shape: colour is never the only signal */
  var RG_COLOURS = ['#FFF8E8', '#FFC531', '#A6E36A', '#8FC7FF'];
  var RG_MARKS = ['dot', 'ring', 'petal', 'star'];
  var RG_SAY = ['round', 'ring', 'flower', 'star'];
  /* THE THEMES a child can open with coins (economy.js EXTRAS, kind 'theme'): the powders and the
     ground they are drawn on, from the tradition each is named for. Without one, the doorstep's own. */
  var RG_THEMES = {
    'theme-rangoli-kolam':  { c: ['#fbf6ea', '#f2c14e', '#f0705c', '#9ccb6f'], ground: '#7d3520', dot: '#96452a' },
    'theme-rangoli-diwali': { c: ['#f59e0b', '#fcd34d', '#f0705a', '#f78fc4'], ground: '#1d1838', dot: '#2c2752' }
  };
  var RG_LKEY = 'india.rangoli.lvl';
  /* the five traditions, credited as the spec names them; nothing here is typed from memory */
  var RG_TRAD = [
    { id: 'kolam',   name: 'Kolam',   region: 'Tamil Nadu',                    how: 'a continuous line drawn around the dots', door: 'TN' },
    { id: 'muggu',   name: 'Muggu',   region: 'Andhra Pradesh and Telangana',  how: '', door: 'AP' },
    { id: 'alpana',  name: 'Alpana',  region: 'Bengal',                        how: 'freehand curves on a grid', door: 'WB' },
    { id: 'mandana', name: 'Mandana', region: 'Rajasthan',                     how: 'geometric, on a wall', door: 'RJ' },
    { id: 'rangoli', name: 'Rangoli', region: 'Maharashtra, Gujarat and widely', how: '', door: 'MH' }
  ];
  var RG_BANDS = ['doorsteps 1 to 20, small mirrors', 'doorsteps 21 to 40, folded twice', 'doorsteps 41 to 60, bigger courtyards',
    'doorsteps 61 to 80, four colours', 'doorsteps 81 to 100, the festival doorstep'];
  var RG_MEM_TAG = ['A mirror rangoli', 'Chalk and colour', 'The courtyard grid', 'A four-fold rangoli',
    'The festival threshold', 'Grandmother’s pattern', 'The dawn rangoli'];
  var RG_CLEAR = 0.8, RG_SLOTS = 5;

  function rgIsTwist(i) { return (i + 1) % 4 === 0; }
  function rgBand(i) { return Math.min(5, 1 + Math.floor(i / 20)); }
  function rgLevel(i) {
    if (rgIsTwist(i)) {
      var slot = Math.floor((i + 1) / 4) - 1;              /* 0..24 across 100 */
      var t = RG_TRAD[slot % RG_TRAD.length], d = 1 + Math.floor(slot / RG_TRAD.length);
      var cfg = { kind: t.id, trad: t, d: d, label: t.name };
      if (t.id === 'muggu')   { cfg.n = Math.min(8, 6 + Math.floor(d / 2)); cfg.mode = 'rot'; cfg.colors = Math.min(3, 1 + d); cfg.seeds = 3 + d; cfg.given = true; }
      if (t.id === 'alpana')  { cfg.n = 7; cfg.mode = 'curve'; cfg.colors = 1; cfg.d = d; }
      if (t.id === 'mandana') { cfg.n = 7; cfg.mode = 'geo'; cfg.colors = 1; cfg.wall = true; }
      if (t.id === 'rangoli') { cfg.n = Math.min(9, 6 + d); cfg.mode = 'vh'; cfg.colors = 4; cfg.seeds = 4 + d * 2; }
      return cfg;
    }
    var m = i - Math.floor(i / 4);                          /* 0..74 memory steps */
    /* folded four ways, a 4 by 4 board has four places to choose and a guess finishes it one time in thirty: it starts at 5 */
    var n = Math.min(9, Math.max(m < 6 ? 4 : 5, 4 + Math.floor(m / 9)));
    return {
      kind: 'mem', n: n,
      mode: m < 6 ? 'v' : 'vh',
      colors: Math.min(4, 2 + Math.floor(m / 10)),
      seeds: m < 9 ? 3 : Math.max(3, Math.min(Math.floor(n * n / 6), 3 + Math.floor(m / 4))),
      label: RG_MEM_TAG[Math.floor(m / 11) % RG_MEM_TAG.length]
    };
  }
  /* the child's own place on the path, through the app's Store seam (one child's, never the household's) */
  function rgLoad() {
    try { return Math.max(0, parseInt((W.IND_STORE ? W.IND_STORE.kidGet(RG_LKEY) : W.localStorage.getItem(RG_LKEY)) || '0', 10) || 0); }
    catch (e) { return 0; }
  }
  function rgSave(v) { try { if (W.IND_STORE) W.IND_STORE.kidSet(RG_LKEY, String(v)); else W.localStorage.setItem(RG_LKEY, String(v)); } catch (e) {} }
  function rgMet() { var S = (W.BI && W.BI.S) || {}; return (S.met && S.met.rangoli) || {}; }

  /* every dot one dot brings with it: the fold (v, vh) or the turn (rot) */
  function rgOrbit(cfg, k) {
    var p = k.split(','), r = +p[0], c = +p[1], n = cfg.n - 1, out = [k], add = function (a, b) { var q = a + ',' + b; if (out.indexOf(q) < 0) out.push(q); };
    if (cfg.mode === 'rot') { add(c, n - r); add(n - r, n - c); add(n - c, r); return out; }
    add(r, n - c);
    if (cfg.mode === 'vh' || cfg.mode === 'geo') { add(n - r, c); add(n - r, n - c); }
    return out;
  }
  function rangoliPattern(cfg) {
    var n = cfg.n, half = Math.ceil(n / 2), map = {}, tries = 0, ci = 0, r, c;
    var nc = Math.min(cfg.colors || 2, RG_COLOURS.length);
    /* a colour is its number, 1–4: the theme decides what it looks like */
    function put(r2_, c2_, colour) { if (r2_ >= 0 && c2_ >= 0 && r2_ < n && c2_ < n) map[r2_ + ',' + c2_] = colour; }
    if (cfg.mode === 'curve') {
      /* two mirrored curves through the grid: a lotus arc and a vine */
      var ph = Math.random() * Math.PI * 2, amp = 1.2 + Math.random() * 0.9;
      for (c = 0; c < half; c++) {
        r = Math.round(1.6 + amp * Math.sin(ph + c * 1.1) + c * 0.55);
        put(r, c, 1); put(r, n - 1 - c, 1);
        if (cfg.d > 1) { var r3 = Math.round(n - 2 - amp * Math.cos(ph + c * 0.9)); put(r3, c, 1); put(r3, n - 1 - c, 1); }
      }
      return map;
    }
    if (cfg.mode === 'geo') {
      /* a diamond and a square ring, or two diamonds — straight lines and corners */
      var k = 2 + Math.floor(Math.random() * 2), mid = (n - 1) / 2, sq = Math.random() < 0.5;
      for (r = 0; r < n; r++) for (c = 0; c < n; c++) {
        var dd = Math.abs(r - mid) + Math.abs(c - mid);
        if (dd === k) put(r, c, 1);
        if (sq && Math.max(Math.abs(r - mid), Math.abs(c - mid)) === 3 && (r + c) % 2 === 0) put(r, c, 1);
        if (!sq && dd === 1) put(r, c, 1);
      }
      return map;
    }
    var seeds = 0;
    while (seeds < cfg.seeds && tries < 400) {
      tries++;
      r = Math.floor(Math.random() * (cfg.mode === 'v' ? n : half));
      c = Math.floor(Math.random() * half);
      if (map[r + ',' + c]) continue;
      var colour = 1 + ci % nc; ci++;
      rgOrbit(cfg, r + ',' + c).forEach(function (q) { map[q] = colour; });
      seeds++;
    }
    return map;
  }

  /* ---------------------------------------------------------------- POWDER
     Drawn, not photographed: a shape with a ragged edge, light and dark grains in it and a few spilt
     round it. One small canvas per powder, kept, used as the picture of every dot of that powder. */
  function rgRand(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function rgShape(mark, a) {
    if (mark === 'petal') return 0.27 + 0.55 * Math.pow(Math.abs(Math.cos(a * 2)), 0.62);
    if (mark === 'star') { var q = (a / (Math.PI * 2 / 5) + 0.25 + 10) % 1, u = Math.abs(q * 2 - 1); return 0.36 + 0.5 * Math.pow(u, 1.25); }
    return mark === 'ring' ? 0.74 : 0.6;
  }
  var RG_SPR = {};
  function rgSprite(mark, hex) {
    var key = mark + hex; if (RG_SPR[key]) return RG_SPR[key];
    var Z = 132, R = Z / 2, c = D.createElement('canvas'), g, rnd = rgRand(mark.length * 7919 + 31), i, a, r;
    c.width = c.height = Z; g = c.getContext && c.getContext('2d'); if (!g) return { c: c, u: '' };
    g.translate(R, R); g.fillStyle = hex;
    g.beginPath();
    for (i = 0; i <= 120; i++) { a = i / 120 * Math.PI * 2; r = R * rgShape(mark, a) * (0.97 + rnd() * 0.06); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    if (mark === 'ring') for (i = 60; i >= 0; i--) { a = i / 60 * Math.PI * 2; r = R * 0.37 * (0.95 + rnd() * 0.1); g[i < 60 ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    g.fill();
    g.globalCompositeOperation = 'source-atop';
    for (i = 0; i < 620; i++) { a = rnd() * 6.283; r = Math.sqrt(rnd()) * R; g.fillStyle = rnd() < 0.55 ? 'rgba(255,255,255,.42)' : 'rgba(70,25,5,.2)'; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 0.7 + rnd() * 1.1, 0, 6.3); g.fill(); }
    g.globalCompositeOperation = 'source-over'; g.fillStyle = hex;
    for (i = 0; i < 300; i++) { a = rnd() * 6.283; r = R * (rgShape(mark, a) + Math.pow(rnd(), 2.2) * 0.24); g.globalAlpha = 0.45 + rnd() * 0.5; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 0.7 + rnd() * 1.2, 0, 6.3); g.fill(); }
    return (RG_SPR[key] = { c: c, u: c.toDataURL() });
  }
  /* a line of powder along points: a soft core, then grains let fall beside it. From one length to another,
     so a line can be drawn as a hand draws it. */
  function rgWalk(pts) {
    var out = [], i, j, a, b, d, m, rest = 0;
    for (i = 1; i < pts.length; i++) { a = pts[i - 1]; b = pts[i]; if (b.up) { rest = 0; continue; } d = Math.sqrt((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y)); m = Math.max(1, Math.round(d / 2)); for (j = 0; j < m; j++) out.push({ x: a.x + (b.x - a.x) * j / m, y: a.y + (b.y - a.y) * j / m }); }
    if (pts.length) out.push(pts[pts.length - 1]);
    return out;
  }
  function rgLine(g, w, from, to, wd, hex) {
    var rnd = rgRand(from * 131 + 7), i, k, p; g.fillStyle = hex;
    for (i = from; i < Math.min(to, w.length); i++) {
      p = w[i]; g.globalAlpha = 0.5; g.beginPath(); g.arc(p.x, p.y, wd * 0.36, 0, 6.3); g.fill();
      for (k = 0; k < 3; k++) { g.globalAlpha = 0.4 + rnd() * 0.55; g.beginPath(); g.arc(p.x + (rnd() + rnd() - 1) * wd * 0.95, p.y + (rnd() + rnd() - 1) * wd * 0.95, 0.5 + rnd() * wd * 0.13, 0, 6.3); g.fill(); }
    }
    g.globalAlpha = 1;
  }

  var RG_CSS = [
    '.mela-wrap.rg-wrap{--floor:#A8452A;--floor2:#963B22;--wall:#F6CE7E;--wood:#1F6F63;--wood2:#175A50;--beam:#6B3517;--step:#E3BE93;--chalk:#FFF8EA;position:relative;box-sizing:border-box;width:auto;max-width:none;flex:none;margin:0 -14px -14px;padding:0;overflow:hidden;background:var(--floor);color:var(--chalk);font-family:var(--body);user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}',
    '[data-mode="night"] .rg-wrap{--floor:#4E2320;--floor2:#431C1A;--wall:#37265C;--wood:#17544B;--wood2:#10413A;--beam:#3A1C0E;--step:#7A5A46}',
    '.rg-wrap.wall{--floor:#8C3A20;--floor2:#7C3119}[data-mode="night"] .rg-wrap.wall{--floor:#46201A;--floor2:#3B1914}',
    '.rg-wrap[data-theme-rg]{--floor:var(--rg-ground);--floor2:var(--rg-dot)}',
    '.rg-wrap>*{position:absolute;box-sizing:border-box}',
    '.rg-door{overflow:hidden}.rg-door svg{position:absolute;left:50%;bottom:0;transform:translateX(-50%);display:block}',
    '.rg-mor{z-index:3;transition:transform .35s cubic-bezier(.3,.7,.3,1)}.rg-mor .gx-pal{height:100%;width:100%}.rg-mor .gx-pal img{margin:0 auto}',
    /* the name plate on the door: what to do now, the one line there is to read */
    '.rg-sign{z-index:4;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:1px;padding:5px 8px;border-radius:16px;background:#FFF3D6;color:#14161A;text-align:center;box-shadow:0 4px 0 rgba(20,10,5,.28)}',
    '.rg-sign b{font:900 24px/1.08 var(--display);letter-spacing:-.03em}.rg-sign span{font:700 15px/1.25 var(--body);color:#5A3A22}.rg-sign span:empty{display:none}',
    '.rg-sign.tight{padding:4px 2px}.rg-sign.tight span{font-size:13px;letter-spacing:-.01em}',
    '.desk .rg-sign b{font-size:34px}.desk .rg-sign span{font-size:18px}',
    '.rg-path svg{display:block;width:100%;height:100%}.rg-path{z-index:3}',
    /* the doorstep itself */
    '.rg-board{overflow:hidden;background:var(--floor2)}.desk .rg-board{border-radius:26px}',
    '.rg-board canvas{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;transition:opacity .25s}',
    '.rg-grid{position:absolute;left:var(--in,4%);right:var(--in,4%);top:var(--in,4%);bottom:var(--in,4%);display:grid;grid-template-columns:repeat(var(--n,4),1fr);grid-template-rows:repeat(var(--n,4),1fr);touch-action:none}',
    '.rg-wrap .rg-dot{position:relative;min-width:0;min-height:0;margin:0;padding:0;border:0;background:none;border-radius:50%;box-shadow:none;cursor:pointer;opacity:1}',
    '.rg-dot:before{content:"";position:absolute;left:50%;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:var(--chalk);opacity:.8;transition:opacity .15s,transform .15s}',
    '.rg-dot:not(:disabled):active:before{transform:scale(1.8)}.rg-dot:disabled{cursor:default}',
    '.rg-dot.on:before{opacity:0}',
    '.rg-p{position:absolute;left:-1%;top:-1%;width:102%;height:102%;background:center/contain no-repeat;pointer-events:none}',
    '.rg-dot.on .rg-p{animation:rg-bloom .3s cubic-bezier(.2,1.5,.4,1)}',
    '.rg-dot.on .rg-p:after{content:"";position:absolute;left:18%;top:18%;right:18%;bottom:18%;border-radius:50%;border:3px dotted var(--chalk);opacity:0;animation:rg-puff .42s ease-out}',
    '.rg-dot:focus{outline:none}.rg-dot:focus-visible{outline:4px solid #FFF8E8;outline-offset:-5px;box-shadow:inset 0 0 0 7px #14161A}',
    '.rg-wrap.blow .rg-p{animation:rg-blow .34s ease-in forwards}.rg-wrap.blow canvas{opacity:0}',
    /* the fold: a line of chalk the child can see the other half cross; for a turn, an arrow round the middle */
    '.rg-fold{position:absolute;pointer-events:none;opacity:.5;transition:opacity .2s}.rg-fold.v{left:50%;top:0;bottom:0;width:4px;margin-left:-2px;background:repeating-linear-gradient(180deg,var(--chalk) 0 9px,transparent 9px 20px)}.rg-fold.h{top:50%;left:0;right:0;height:4px;margin-top:-2px;background:repeating-linear-gradient(90deg,var(--chalk) 0 9px,transparent 9px 20px)}',
    '.rg-fold.flash{animation:rg-flash .5s ease-out}.rg-turn{position:absolute;left:50%;top:50%;width:26%;height:26%;margin:-13% 0 0 -13%;pointer-events:none;opacity:.5}.rg-turn.flash{animation:rg-turn .6s ease-out}',
    '.rg-quarter{position:absolute;left:0;top:0;width:50%;height:50%;background:rgba(255,248,232,.13);border-radius:0 0 18px 0}',
    '.rg-wrap.fin .rg-fold,.rg-wrap.fin .rg-turn,.rg-wrap.fin .rg-quarter{display:none}',
    /* judged: what was right wears a tick, what was missing is ringed, what does not belong is crossed and fades */
    '.rg-tag{position:absolute;right:2%;top:2%;width:38%;height:38%;max-width:30px;max-height:30px;border-radius:50%;display:grid;place-items:center;z-index:2}.rg-tag svg{width:66%;height:66%}',
    '.rg-dot.hit .rg-tag{background:#8BE04E;color:#14161A}.rg-dot.extra .rg-tag{background:#FFF8E8;color:#B3261E}.rg-dot.extra .rg-p{opacity:.28}',
    '.rg-dot.miss:after,.rg-dot.near:after{content:"";position:absolute;left:5%;top:5%;right:5%;bottom:5%;border-radius:50%;border:4px dashed #FFF8E8}',
    /* the bowls */
    '.rg-pal{display:flex;justify-content:center;align-items:center;gap:10px}',
    '.rg-sw{position:relative;flex:none;width:58px;height:58px;padding:0;border:0;border-radius:50%;background:#C78A2E;box-shadow:inset 0 0 0 5px #E9B557,inset 0 0 0 30px #5B2A14,0 4px 0 rgba(20,10,5,.35);cursor:pointer;transition:transform .14s}',
    '.rg-sw i{position:absolute;left:15%;top:15%;width:70%;height:70%;background:center/contain no-repeat}.desk .rg-sw{width:76px;height:76px}',
    '.rg-sw.on{transform:translateY(-6px);box-shadow:inset 0 0 0 5px #FFF8E8,inset 0 0 0 40px #5B2A14,0 0 0 4px #14161A,0 10px 0 rgba(20,10,5,.35)}',
    '.rg-sw u{position:absolute;right:-3px;bottom:-3px;display:none;place-items:center;width:26px;height:26px;border-radius:50%;background:#FFF3D6;color:#14161A;font:900 15px/1 var(--display);text-decoration:none}.desk .rg-sw u{display:grid}',
    '.rg-sw:disabled{cursor:default}.rg-sw:focus-visible{outline:4px solid #FFF8E8;outline-offset:4px}',
    '.rg-row{display:flex;gap:10px;justify-content:center}.gx .rg-row .btn,.rg-row .btn{position:relative;overflow:hidden;flex:1 1 0;max-width:420px;min-height:52px;padding:8px 14px;background:#FFF3D6;color:#14161A;box-shadow:0 5px 0 rgba(20,10,5,.35)}',
    '.gx .rg-row .btn.ghost{flex:0 1 142px;background:#14161A;color:#FFF8E8}.rg-row .btn:disabled{background:#C9A98A;color:#4A2A16;box-shadow:none;opacity:1}.rg-row .btn>span{position:relative;z-index:1}',
    '.rg-row .btn:focus-visible{outline:4px solid #FFF8E8;outline-offset:3px}',
    /* the time left to look: the button itself empties */
    '.rg-left{position:absolute;left:0;top:0;bottom:0;width:100%;background:#FFC531;transform-origin:left;transform:scaleX(var(--left,1))}',
    '.rg-kdot{position:absolute;width:var(--kd,50px);height:var(--kd,50px);margin:calc(var(--kd,50px)/-2) 0 0 calc(var(--kd,50px)/-2);padding:0;border:0;background:none;border-radius:50%;cursor:pointer}',
    '.rg-kdot:before{content:"";position:absolute;left:50%;top:50%;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:var(--chalk);transition:transform .15s,background .15s}',
    '.rg-kdot.done:before{background:#FFC531;transform:scale(1.25)}.rg-kdot.first:before{background:#FFC531;transform:scale(1.6);box-shadow:0 0 0 4px #FFF8E8}',
    '.rg-kdot.next:before{background:#8BE04E;transform:scale(1.5)}.rg-kdot:focus{outline:none}.rg-kdot:focus-visible{outline:4px solid #FFF8E8;outline-offset:-3px}.rg-kdot.shake{animation:rg-shake .3s}',
    /* finished: the doorstep, whole */
    '.rg-credit{z-index:4;display:flex;flex-direction:column;justify-content:center;text-align:center;color:var(--chalk)}.rg-credit b{font:900 clamp(28px,8vw,40px)/1.05 var(--display);letter-spacing:-.035em}.rg-credit span{font:700 17px/1.3 var(--body);text-wrap:balance}',
    '.desk .rg-credit b{font-size:52px}.desk .rg-credit span{font-size:21px}',
    '.rg-wrap.fin .rg-dot:before{opacity:0}.rg-wrap.fin .rg-board{animation:rg-grow .5s cubic-bezier(.2,1.2,.4,1)}.rg-wrap.fin .rg-p{left:-13%;top:-13%;width:126%;height:126%;transition:all .4s}',
    '.rg-hand{z-index:6;width:58px;height:58px;pointer-events:none}',
    '.rg-made{display:flex;justify-content:center;gap:8px}.rg-made canvas{width:var(--mk,56px);height:var(--mk,56px);border-radius:12px;background:var(--floor2)}',
    '@keyframes rg-bloom{from{transform:scale(.2);opacity:.4}}@keyframes rg-puff{from{opacity:.9;transform:scale(.5)}to{opacity:0;transform:scale(1.7)}}@keyframes rg-blow{to{transform:translate(70%,-24%) scale(1.25,.5) rotate(14deg);opacity:0}}',
    '@keyframes rg-flash{30%{opacity:1}}@keyframes rg-turn{40%{opacity:1}to{transform:rotate(90deg)}}@keyframes rg-new{from{transform:scale(0)}}.rg-new{transform-box:fill-box;transform-origin:center;animation:rg-new .5s cubic-bezier(.2,1.6,.4,1) backwards}',
    '@keyframes rg-shake{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}@keyframes rg-grow{from{transform:scale(.86)}}',
    '.rg-wrap.still *{transition:none!important;animation:none!important}',
    '@media(prefers-reduced-motion:reduce){.rg-wrap *{transition:none!important;animation:none!important}}'
  ].join('');
  function rgCSS() {
    if (!D || D.getElementById('rg-css')) return;
    var s = D.createElement('style'); s.id = 'rg-css';
    s.appendChild(D.createTextNode(RG_CSS));
    (D.head || D.documentElement).appendChild(s);
  }
  var RG_TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l5 5 9-11"/></svg>';
  var RG_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  /* THE DOORWAY: wall, door, marigold toran, the step with a lamp at each end. 400 wide, cut to fit from the top. */
  function rgDoor(w, h, wall) {
    var o = '', i, x, y, s = Math.max(1, w / 400, h / 292), vh = h / s, top = 260 - vh, sc = function (n, r) { return n.toFixed(r == null ? 1 : r); };
    o += '<rect x="-400" y="-60" width="1200" height="320" fill="var(--wall)"/>';
    if (wall) {
      /* the mandana is on a wall: tiles above, a niche with a lamp in it */
      for (i = -8; i < 26; i++) o += '<path d="M' + (i * 24) + ' ' + (top - 2) + 'h24v22a12 12 0 01-24 0z" fill="' + (i % 2 ? '#C65A2E' : '#B14A22') + '"/>';
      o += '<path d="M172 250V' + sc(Math.max(top + 46, 176)) + 'a28 28 0 0156 0V250z" fill="var(--beam)"/>' + lamp(200, 246, 1.1);
      o += '<rect x="-400" y="250" width="1200" height="10" fill="var(--step)"/>';
    } else {
      o += '<rect x="112" y="0" width="176" height="248" fill="var(--beam)"/><rect x="124" y="0" width="74" height="248" fill="var(--wood)"/><rect x="202" y="0" width="74" height="248" fill="var(--wood)"/>';
      [40, 112, 184].forEach(function (yy) { [134, 212].forEach(function (xx) { o += '<rect x="' + xx + '" y="' + yy + '" width="54" height="54" rx="6" fill="var(--wood2)"/>'; }); });
      o += '<circle cx="191" cy="176" r="5" fill="#FFC531"/><circle cx="209" cy="176" r="5" fill="#FFC531"/>';
      /* marigolds, in swags, hung from the top of what can be seen */
      for (i = 0; i <= 44; i++) { x = -20 + i * 10; y = top + 6 + Math.abs(Math.sin(i * Math.PI / 5)) * Math.min(26, vh * 0.16); o += '<circle cx="' + x + '" cy="' + sc(y) + '" r="7" fill="' + (i % 2 ? '#FF9F2E' : '#FFC531') + '"/>'; if (i % 5 === 0) o += '<path d="M' + (x - 6) + ' ' + sc(y + 5) + 'q6 20 6 20t6-20z" fill="#3F9E4D"/>'; }
      o += '<rect x="-400" y="246" width="1200" height="14" fill="var(--step)"/>' + lamp(96, 246, 1) + lamp(304, 246, 1);
    }
    return '<svg width="' + sc(400 * s, 0) + '" height="' + sc(h, 0) + '" viewBox="0 ' + sc(top) + ' 400 ' + sc(vh) + '" aria-hidden="true">' + o + '</svg>';
    function lamp(cx, by, k) { return '<g transform="translate(' + cx + ' ' + by + ') scale(' + k + ')"><path d="M-13-11h26c-1 8-7 11-13 11s-12-3-13-11z" fill="#8F3F1C"/><path d="M0-34c7 9 7 13 5 18-2 4-8 4-10 0-2-5-2-9 5-18z" fill="#FF9F2E"/><path d="M0-25c3 4 3 6 2 9-1 2-3 2-4 0-1-3-1-5 2-9z" fill="#FFF3B0"/></g>'; }
  }
  /* THE PATH OF 100 is itself a rangoli: five rings of twenty petals, a band to a ring, a tradition a flower.
     Small, it is the ring this child is on, with the number in the middle. */
  function rgPath(at, small, from) {
    var o = '', b, i, a, r, k, lit, col = ['#FFF8E8', '#FFC531', '#A6E36A', '#8FC7FF', '#FF9FC2'], big = !small;
    for (b = small ? Math.min(4, Math.floor(at / 20)) : 0; b < (small ? Math.min(4, Math.floor(at / 20)) + 1 : 5); b++) for (i = 0; i < 20; i++) {
      k = b * 20 + i; a = i * 18; r = small ? 40 : 30 + b * 15; lit = k < at;
      o += '<g transform="rotate(' + a + ' 50 50) translate(50 ' + (50 - (big ? r * 0.5 : r)) + ')' + (big ? ' scale(.5)' : '') + '">' +
        (rgIsTwist(k) ? '<path d="M0-8.5L5 0 0 8.5-5 0z"' : '<ellipse rx="' + (small ? 3.6 : 3 + b * 0.5) + '" ry="' + (small ? 7.4 : 6.2) + '"') +
        ' fill="' + (k === at ? '#FFF8E8' : lit ? col[b] : '#FFF8E8') + '"' + (k === at ? ' stroke="#FF7A2E" stroke-width="3.6"' : lit ? '' : ' fill-opacity=".24"') + (from != null && k >= from && k < at ? ' class="rg-new"' : '') + '/></g>';
    }
    return '<svg viewBox="0 0 100 100" role="img" aria-label="Doorstep ' + (Math.min(99, at) + 1) + ' of 100"><circle cx="50" cy="50" r="50" fill="#5B2A14"/>' + o +
      '<text x="50" y="' + (small ? 61 : 54.5) + '" text-anchor="middle" font-size="' + (small ? 32 : 13) + '" font-weight="900" fill="#FFF8E8" style="font-family:var(--display)">' + (Math.min(99, at) + 1) + '</text></svg>';
  }

  function rangoli(host, opts, done) {
    opts = opts || {};
    var sc = scope();
    rgCSS();
    var ST = W.IND_STAGE.use(host, opts), ownST = !opts.stage;
    var still = !!opts.calm || !!opts.reduced || reducedMotion(), slow = !!opts.reduced || reducedMotion();
    var SLOTS = opts.scope ? 3 : RG_SLOTS;
    host.innerHTML = '<div class="mela-wrap rg-wrap' + (still ? ' still' : '') + '"><div class="rg-door" aria-hidden="true"></div><div class="rg-path"></div>' +
      '<div class="rg-mor" aria-hidden="true">' + ST.pal() + '</div><div class="rg-sign" role="status"><b></b><span data-role="count"></span></div>' +
      '<div class="rg-board"></div><div class="rg-credit"></div><div class="rg-pal" role="radiogroup" aria-label="Powders"></div><div class="rg-row"></div></div>';
    var wrap = host.querySelector('.rg-wrap'), $ = function (s) { return wrap.querySelector(s); }, all = function (s) { return [].slice.call(wrap.querySelectorAll(s)); };
    var door = $('.rg-door'), pathEl = $('.rg-path'), mor = $('.rg-mor'), sign = $('.rg-sign'), board = $('.rg-board'), credit = $('.rg-credit'), pal = $('.rg-pal'), row = $('.rg-row');
    var theme = RG_THEMES[opts.skin || ''], COL = theme ? theme.c : RG_COLOURS;
    COL.forEach(function (c, i) { wrap.style.setProperty('--rg' + (i + 1), c); });
    if (theme) { wrap.setAttribute('data-theme-rg', opts.skin); wrap.style.setProperty('--rg-ground', theme.ground); wrap.style.setProperty('--rg-dot', theme.dot); }

    /* WHERE THE SITTING STARTS. The child's own place on the path; the start page's level names a band of
       twenty, and another band than theirs opens at its first doorstep not yet drawn first time. What was
       missed on another day, and is behind them now, comes first (two at most). */
    var saved = rgLoad(), lvl = Math.min(99, saved), band0 = opts.level >= 1 && opts.level <= 5 && !opts.scope ? Math.floor(opts.level) : 0, met = rgMet(), i0;
    if (band0 && (rgBand(lvl) !== band0 || saved >= 100)) { lvl = (band0 - 1) * 20; for (i0 = lvl; i0 < band0 * 20; i0++) if (!met['level-' + (i0 + 1)]) { lvl = i0; break; } }
    var home = lvl, queue = (opts.again || []).map(function (x) { return +String(x).replace('level-', '') - 1; }).filter(function (x) { return x >= 0 && x < Math.min(saved, 100) && x !== home && (!band0 || rgBand(x) === band0); }).slice(0, 2);
    var slot = 0, passed = 0, finished = false, asked = 0, firstRight = 0, reported = {}, made = [], from0 = Math.min(100, saved);
    var cfg = null, pattern = null, mine = null, laidAt = null, phase = 'show', attempt = 1, peeks = 0, palIdx = 0, kol = null, gen = 0, raf = 0, room = null, S = 300, over = null;

    function keys(map) { var k = [], q; for (q in map) if (map.hasOwnProperty(q)) k.push(q); return k; }
    function nColors() { return cfg.kind === 'kolam' ? 1 : Math.min(cfg.colors || 2, 4); }
    function isGiven(k) { if (!cfg.given) return false; var p = k.split(','); return +p[0] < Math.floor(cfg.n / 2) && +p[1] < Math.ceil(cfg.n / 2); }
    function need() { return keys(pattern).filter(function (k) { return !isGiven(k); }); }
    function sfx(k) { try { if (W.IND_SFX) W.IND_SFX.play(k); } catch (e) {} }
    function spr(c) { return rgSprite(RG_MARKS[c - 1], COL[c - 1]); }
    function dot(k) { return $('.rg-dot[data-k="' + k + '"]'); }
    function say(b, s) { sign.firstChild.textContent = b; sign.lastChild.textContent = s == null ? '' : s; }

    /* ------------------------------------------------------------ the room */
    function put(el, x, y, w, h) { el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px'; el.style.width = Math.round(w) + 'px'; el.style.height = Math.round(h) + 'px'; }
    function vis(el, on) { el.style.display = on ? '' : 'none'; }
    function layout(r) {
      room = r || room; if (!room || !cfg && phase !== 'over') return;
      var held = room.sheet > 0, wide = room.w >= 600 && room.w / (room.h + room.sheet) > 1.15, Wd = room.w + (wide ? 0 : 28), H = room.h + (wide || held ? 0 : 14), fin = phase === 'fin', end = phase === 'over';
      wrap.classList.toggle('desk', wide && room.w > 900); wrap.classList.toggle('fin', fin); wrap.style.margin = wide ? '0' : ''; wrap.style.borderRadius = wide ? '30px' : ''; wrap.style.height = H + 'px';
      var big = wide && room.w > 900, bowls = !fin && !end && !held && nColors() > 1, rows = !held && row.innerHTML !== '', palH = bowls ? (big ? 92 : 68) : 0, rowH = rows ? 60 : 0, sH, x0 = 0, colW = Wd, cr = 0;
      vis(pal, bowls); vis(row, rows); vis(credit, fin && !held); vis(board, !end); wrap.classList.toggle('end', end);
      if (wide) {
        S = H - 24; colW = Wd - S - 24; put(board, Wd - S - 12, 12, S, S); if (end) colW = Wd;
        var signH = held || fin ? 0 : big ? 96 : 60, under = signH + palH + rowH + (signH ? 14 : 0) + (palH ? 12 : 0) + 14; cr = fin ? (big ? 200 : 96) : 0;
        sH = Math.max(60, H - under - cr);
        if (end) { sH = H; }
        put(sign, 16, sH + 12 - (signH ? 0 : 0), colW - 32, signH); vis(sign, signH > 0);
        put(credit, 12, sH + 4, colW - 24, cr - 8);
        put(pal, 0, sH + 12 + signH + 8, colW, palH); put(row, 16, H - rowH - 10, colW - 32, rowH);
      } else {
        var ctl = (palH ? palH + 6 : 0) + (rowH ? rowH + 12 : 6);
        cr = fin ? 84 : 0;
        S = held ? Math.min(Wd, H) : Math.min(Wd, H - ctl - cr - (Wd > 600 ? 212 : 72)); sH = Math.max(0, H - ctl - cr - S); if (end) sH = H;
        put(board, (Wd - S) / 2, sH, S, S); put(credit, 14, sH + S, Wd - 28, cr);
        put(pal, 0, sH + S + cr + 6, Wd, palH); put(row, 14, H - rowH - 8, Wd - 28, rowH);
        vis(sign, sH > 60 && !end && !fin);
      }
      vis(door, sH > 40 && !end); vis(mor, sH > 60); vis(pathEl, sH > 60);
      put(door, 0, 0, colW, sH); door.innerHTML = rgDoor(colW, sH, !!(cfg && cfg.wall));
      var above = !wide && sH >= 196, low = above ? sH - 104 : sH, pz = big ? Math.min(200, sH - 30) : Math.min(low - 14, wide ? 150 : Wd > 600 ? 190 : above ? 124 : 84, colW * 0.34), mz = Math.min(low - (!wide && !above && Wd < 380 ? 16 : 6), wide ? 260 : above ? 210 : 84, colW * (wide ? 0.5 : 0.36));
      var full = pz > 160;
      if (end) endLayout(Wd, H, wide); else {
        put(pathEl, big ? 18 : 10, big ? 20 : sH - pz - 8, pz, pz); pathEl.innerHTML = rgPath(lvl, !full);
        put(mor, colW - mz - (big ? 14 : 4), sH - mz - 2, mz, mz);
        /* the name plate hangs on the door when there is a door to hang it on; on a short screen it stands between */
        if (!wide) { var sg = above ? 66 : Math.max(54, Math.min(76, sH - 14)), sw = above ? Math.min(Wd - 60, 330) : Wd - pz - mz - 26; sign.classList.toggle('tight', !above && sw < 250); put(sign, above ? (Wd - sw) / 2 : pz + 15, above ? 40 : sH - sg - 9, sw, sg); }
      }
      if (cfg && !end) {
        board.style.setProperty('--in', cfg.n >= 8 ? '1%' : cfg.n >= 6 ? '3%' : '6%');
        if (kol) kolGeo();
        size(); redraw();
      }
    }
    /* the canvas: lines of powder under the dots */
    function size() { var c = $('.rg-board canvas'); if (!c) return; var d = Math.min(2, W.devicePixelRatio || 1); c.width = c.height = Math.max(1, Math.round(S * d)); c.getContext('2d').setTransform(d, 0, 0, d, 0, 0); }
    function ctx() { var c = $('.rg-board canvas'), g = c && c.getContext('2d'); if (g) g.clearRect(0, 0, S, S); return g; }
    function inset() { return S * (cfg.n >= 8 ? 0.01 : cfg.n >= 6 ? 0.03 : 0.06); }
    function at(k) { var p = k.split(','), i = inset(), z = (S - i * 2) / cfg.n; return { x: i + (+p[1] + 0.5) * z, y: i + (+p[0] + 0.5) * z }; }

    /* ------------------------------------------------ the lines a tradition draws through its dots */
    function curvePts() {
      var by = {}, out = [], n = cfg.n;
      keys(pattern).forEach(function (k) { var p = k.split(','); (by[p[1]] = by[p[1]] || []).push(+p[0]); });
      (cfg.d > 1 ? [0, 1] : [0]).forEach(function (lane) {
        var line = [], c, rs, i, t, a, b, d, e, f = function (p0, p1, p2, p3, t) { return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t); };
        for (c = 0; c < n; c++) if (by[c]) { rs = by[c].slice().sort(function (x, y) { return x - y; }); line.push(at((lane ? rs[rs.length - 1] : rs[0]) + ',' + c)); }
        for (i = 0; i < line.length - 1; i++) { a = line[Math.max(0, i - 1)]; b = line[i]; d = line[i + 1]; e = line[Math.min(line.length - 1, i + 2)]; for (t = 0; t < 1; t += 0.05) out.push({ x: f(a.x, b.x, d.x, e.x, t), y: f(a.y, b.y, d.y, e.y, t), up: lane && !i && !t }); }
        if (line.length) out.push(line[line.length - 1]);
      });
      return out;
    }
    function geoPts() {
      var on = {}, out = [], n = cfg.n, mid = (n - 1) / 2;
      keys(pattern).forEach(function (k) { on[k] = 1; });
      var dd = function (r, c) { return Math.abs(r - mid) + Math.abs(c - mid); }, ring = function (r, c) { return Math.max(Math.abs(r - mid), Math.abs(c - mid)) === 3; };
      keys(on).forEach(function (k) {
        var p = k.split(','), r = +p[0], c = +p[1];
        [[1, 1], [1, -1], [2, 0], [0, 2]].forEach(function (v) {
          var y = r + v[0], x = c + v[1]; if (!on[y + ',' + x]) return;
          /* a diamond's edge joins dots at one distance from the centre; a square's, dots on its ring */
          if (v[0] && v[1] ? dd(y, x) !== dd(r, c) : !(ring(y, x) && ring(r, c))) return;
          var a = at(k), b = at(y + ',' + x); a.up = true; out.push(a, b);
        });
      });
      return out;
    }
    function redraw() {
      var g = ctx(); if (!g) return;
      if (phase === 'fin') { paintWhole(g); return; }
      if (kol) { if (kol.shown) rgLine(g, kol.walk, 0, kol.shown, S * 0.022, COL[0]); return; }
      if ((phase === 'show' && !over || phase === 'miss') && (cfg.mode === 'curve' || cfg.mode === 'geo')) { var w = rgWalk(cfg.mode === 'curve' ? curvePts() : geoPts()); rgLine(g, w, 0, w.length, S * 0.018, COL[0]); }
    }
    /* THE WHOLE OF IT, larger: the dots grown to flowers, every fold joined by a line of its own powder, a border round it */
    function paintWhole(g) {
      var mid = S / 2, i, j, b = S * 0.045, m = 9, q = (S - b * 2) / m, wd = S * 0.013, seen = {}, oi = 0;
      var scal = [], side = function (ox, oy, dx, dy, nx, ny) { for (i = 0; i < m; i++) for (j = 0; j <= 10; j++) { var t = Math.PI * j / 10; scal.push({ x: ox + dx * (i + 0.5 - Math.cos(t) / 2) * q + nx * Math.sin(t) * q * 0.42, y: oy + dy * (i + 0.5 - Math.cos(t) / 2) * q + ny * Math.sin(t) * q * 0.42, up: !i && !j }); } };
      side(b, b, 1, 0, 0, 1); side(S - b, b, 0, 1, -1, 0); side(S - b, S - b, -1, 0, 0, -1); side(b, S - b, 0, -1, 1, 0);
      var sw = rgWalk(scal); g.save(); rgLine(g, sw, 0, sw.length, wd * 0.8, COL[1]);
      for (i = 0; i < m; i++) [[b + (i + 0.5) * q, b * 0.8], [b + (i + 0.5) * q, S - b * 0.8], [b * 0.8, b + (i + 0.5) * q], [S - b * 0.8, b + (i + 0.5) * q]].forEach(function (p) { sprite(p[0], p[1], b * 0.75, 1); });
      if (kol) { rgLine(g, kol.walk, 0, kol.walk.length, S * 0.022, COL[0]); kol.pts.forEach(function (p, i) { sprite(p.x, p.y, S * 0.085, i % 2 ? 2 : 3, 'petal'); }); sprite(mid, mid, S * 0.15, 2, 'petal'); g.restore(); return; }
      if (cfg.mode === 'curve' || cfg.mode === 'geo') { var w = rgWalk(cfg.mode === 'curve' ? curvePts() : geoPts()); rgLine(g, w, 0, w.length, S * 0.022, COL[0]); }
      else lotus();
      if (cfg.mode !== 'curve' && cfg.mode !== 'geo') keys(pattern).forEach(function (k) {
        if (seen[k]) return;
        var o = rgOrbit(cfg, k), pts = o.map(at), f = cfg.mode === 'rot' ? (oi++ % 2 ? 0.86 : 1.3) : oi++ % 2 ? 0.42 : 1.42, loop = [], a, c, t, cx, cy; o.forEach(function (x) { seen[x] = 1; });
        if (pts.length < (cfg.mode === 'v' ? 2 : 3)) return;
        pts.sort(function (x, y) { return Math.atan2(x.y - mid, x.x - mid) - Math.atan2(y.y - mid, y.x - mid); });
        for (i = 0; i < (pts.length < 3 ? 1 : pts.length); i++) {
          a = pts[i]; c = pts[(i + 1) % pts.length]; cx = (a.x + c.x) / 2; cy = (a.y + c.y) / 2;
          if (pts.length < 3) cy += (cy < mid ? 1 : -1) * S * 0.14; else { cx = mid + (cx - mid) * f; cy = mid + (cy - mid) * f; }
          for (t = 0; t <= 1; t += 0.05) loop.push({ x: (1 - t) * (1 - t) * a.x + 2 * t * (1 - t) * cx + t * t * c.x, y: (1 - t) * (1 - t) * a.y + 2 * t * (1 - t) * cy + t * t * c.y });
        }
        var lw = rgWalk(loop); rgLine(g, lw, 0, lw.length, wd, COL[pattern[k] - 1]);
      });
      var z = (S - inset() * 2) / cfg.n * 1.24;
      keys(pattern).forEach(function (k) { var p = at(k); sprite(p.x, p.y, z, pattern[k]); });
      g.restore();
      /* a lotus in the middle and a fan in each corner, in the thinnest line, for the dots to stand on */
      function lotus() {
        var out = [], h, t, a, r, c; for (h = 0; h < 8; h++) for (t = 0; t <= 12; t++) { a = (h + (t / 12 - 0.5) * 0.92) * Math.PI / 4; r = S * (0.055 + 0.13 * Math.sin(Math.PI * t / 12)); out.push({ x: mid + Math.cos(a) * r, y: mid + Math.sin(a) * r, up: !t }); }
        for (c = 0; c < 4; c++) for (h = 1; h < 3; h++) for (t = 0; t <= 12; t++) { a = c * Math.PI / 2 + t / 12 * Math.PI / 2; r = S * 0.075 * h; out.push({ x: (c === 0 || c === 3 ? b * 1.7 : S - b * 1.7) + Math.cos(a) * r, y: (c < 2 ? b * 1.7 : S - b * 1.7) + Math.sin(a) * r, up: !t }); }
        var lw = rgWalk(out); rgLine(g, lw, 0, lw.length, wd * 0.7, COL[3 % COL.length]);
      }
      function sprite(x, y, z, c, mark) { g.drawImage((mark ? rgSprite(mark, COL[c - 1]) : spr(c)).c, x - z / 2, y - z / 2, z, z); }
    }

    /* --------------------------------------------------------------- the board */
    function drawBoard() {
      var n = cfg.n || 0, h = '<canvas aria-hidden="true"></canvas>', r, c;
      if (cfg.kind === 'kolam') {
        h += '<div class="rg-kbox" role="group" aria-label="Kolam dots">' + kol.order.map(function (x, j) { return '<button type="button" class="rg-kdot" data-kd="' + j + '" aria-label="Dot ' + (j + 1) + '"></button>'; }).join('') + '</div>';
      } else {
        if (cfg.given) h += '<div class="rg-quarter"></div>';
        h += '<div class="rg-fold v"></div>' + (cfg.mode === 'v' || cfg.mode === 'curve' ? '' : '<div class="rg-fold h"></div>') +
          (cfg.mode === 'rot' ? '<svg class="rg-turn" viewBox="0 0 100 100" fill="none" stroke="var(--chalk)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 34A33 33 0 0178 34M78 34l3-15M78 34l-15-3M78 66A33 33 0 0122 66M22 66l-3 15M22 66l15 3"/></svg>' : '');
        h += '<div class="rg-grid" role="group" aria-label="Dots on the doorstep" style="--n:' + n + '">';
        for (r = 0; r < n; r++) for (c = 0; c < n; c++) h += '<button type="button" class="rg-dot mela-dot" data-k="' + r + ',' + c + '" tabindex="-1" aria-pressed="false" aria-label="Row ' + (r + 1) + ', dot ' + (c + 1) + '"></button>';
        h += '</div>';
      }
      board.innerHTML = h;
    }
    function paint(k, c, cls, tag) {
      var d = dot(k); if (!d) return;
      d.className = 'rg-dot mela-dot' + (c ? ' on' : '') + (cls ? ' ' + cls : '');
      d.innerHTML = (c ? '<i class="rg-p" data-m="' + RG_MARKS[c - 1] + '" style="background-image:url(' + spr(c).u + ')"></i>' : '') + (tag ? '<span class="rg-tag" aria-hidden="true">' + tag + '</span>' : '');
      d.setAttribute('aria-pressed', c ? 'true' : 'false');
      var p = k.split(','); d.setAttribute('aria-label', 'Row ' + (+p[0] + 1) + ', dot ' + (+p[1] + 1) + (c ? ', ' + RG_SAY[c - 1] : ''));
    }
    function bowls() {
      var h = '', i; for (i = 0; i < nColors(); i++) h += '<button type="button" class="rg-sw" data-sw="' + i + '" role="radio" aria-label="Powder ' + (i + 1) + ', the ' + RG_SAY[i] + '"><i data-m="' + RG_MARKS[i] + '" style="background-image:url(' + spr(i + 1).u + ')"></i><u>' + (i + 1) + '</u></button>';
      pal.innerHTML = h; pickColor(palIdx, true);
    }
    function pickColor(i, quiet) {
      if (i < 0 || i >= nColors()) return;
      palIdx = i; if (!quiet) sfx('tap');
      all('.rg-sw').forEach(function (b, k) { var on = k === i && phase === 'draw'; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); b.disabled = phase !== 'draw'; });
    }
    function buttons(main, go, ghost, ghostGo, left) {
      row.innerHTML = (ghost ? '<button type="button" class="btn ghost" data-go="' + ghostGo + '"><span>' + ghost + '</span></button>' : '') +
        (main ? '<button type="button" class="btn" data-go="' + go + '">' + (left ? '<i class="rg-left"></i>' : '') + '<span>' + main + '</span></button>' : '');
    }

    /* ---- THE CLOCK (R1): one countdown, on requestAnimationFrame with real elapsed time, owned by a
       generation number. "I've got it" ends it, and nothing a stale timer does can reach a board that has
       moved on — drawPhase() runs only from the show it belongs to. It starts once the pattern is all there. ---- */
    function stopClock() { gen++; if (raf && W.cancelAnimationFrame) W.cancelAnimationFrame(raf); raf = 0; }
    /* fn(0..1) as time passes; a hidden tab gets no credit */
    function run(ms, g, fn, then) {
      var t = 0, last = null;
      function tick(ts) {
        if (g !== gen || sc.dead) return;
        if (detached(host)) { teardown(); return; }
        if (last !== null && !D.hidden) t += Math.min(100, ts - last);
        last = ts; fn(Math.min(1, t / ms));
        if (t >= ms) { if (then) then(); return; }
        raf = W.requestAnimationFrame(tick);
      }
      raf = W.requestAnimationFrame(tick);
    }
    function startLevel() {
      stopClock(); ST.mood('');
      cfg = rgLevel(lvl); kol = null; attempt = 1; peeks = 0; palIdx = 0; over = null;
      if (cfg.kind === 'kolam') kolMake(); else { pattern = rangoliPattern(cfg); if (!need().length) pattern = rangoliPattern(cfg); }
      wrap.classList.toggle('wall', !!cfg.wall);
      ST.title('Doorstep ' + (lvl + 1), 'of 100'); ST.progress(slot, SLOTS);
      mine = {}; laidAt = {};
      showPhase();
    }
    function showPhase(again) {
      stopClock(); wrap.classList.remove('blow');
      phase = 'show'; over = null; credit.innerHTML = '';
      if (kol) { kol.shown = 0; kol.next = 1; kol.miss = 0; }
      drawBoard(); bowls(); all('.rg-dot').forEach(function (d) { d.disabled = true; });
      var nd = kol ? 0 : keys(pattern).length, g = gen, orb = [], seen = {};
      say(cfg.trad ? cfg.trad.name : 'Look', cfg.trad ? cfg.trad.region : nd + ' dots, folded ' + (cfg.mode === 'v' ? 'once' : 'twice'));
      if (kol) { buttons('', ''); layout(ST.room()); kolShow(g); return; }
      buttons('I’ve got it', 'ready', '', '', !opts.calm); layout(ST.room());
      focusSoft($('[data-go="ready"]'));
      keys(pattern).forEach(function (k) { if (!seen[k]) { var o = rgOrbit(cfg, k).filter(function (q) { return pattern[q]; }); o.forEach(function (q) { seen[q] = 1; }); orb.push(o); } });
      var steps = []; orb.forEach(function (o) { o.forEach(function (k) { steps.push(k); }); });
      var clock = function () {
        if (opts.calm) { return; }
        var secs = again ? (slow ? 4 : 3) : Math.max(3, Math.round(nd * 0.5) + 2) + (slow ? 2 : 0), bar = $('.rg-left');
        run(secs * 1000, g, function (t) { if (bar) bar.style.setProperty('--left', (1 - t).toFixed(3)); }, function () { drawPhase(g); });
      };
      if (still || again) { steps.forEach(function (k) { paint(k, pattern[k]); }); redraw(); clock(); return; }
      /* it draws itself in, once: a dot, and then what the fold makes of it */
      var ms = orb.length * 210 + 200, shown = 0, lw = cfg.mode === 'curve' || cfg.mode === 'geo' ? rgWalk(cfg.mode === 'curve' ? curvePts() : geoPts()) : null, lt = 0, cg = ctx();
      run(ms, g, function (t) {
        var upto = Math.min(steps.length, Math.ceil(t * steps.length)); while (shown < upto) { paint(steps[shown], pattern[steps[shown]]); shown++; }
        if (lw && cg) { var u = Math.floor(t * lw.length); if (u > lt) { rgLine(cg, lw, lt, u, S * 0.018, COL[0]); lt = u; } }
      }, clock);
    }
    function drawPhase(g) {
      if (g !== gen || phase !== 'show') return;      /* only the show it belongs to may end */
      stopClock();
      phase = 'draw'; over = true; g = gen;
      var lay = function () {
        wrap.classList.remove('blow'); redraw();
        all('.rg-dot').forEach(function (d) { var k = d.getAttribute('data-k'), gv = isGiven(k); paint(k, gv ? pattern[k] : mine[k], gv ? 'given' : ''); d.disabled = gv; });
        var f = $('.rg-dot:not(:disabled)'); if (f) { f.setAttribute('tabindex', '0'); focusSoft(f); }
        hint();
      };
      buttons('Check', 'check', 'Look again', 'peek'); pickColor(palIdx, true); say(cfg.given ? 'Turn it round' : 'Now you'); count(); layout(ST.room());
      if (still) lay();
      else { all('.rg-dot').forEach(function (d) { d.disabled = false; }); wrap.classList.add('blow'); sc.later(function () { if (g === gen && phase === 'draw') lay(); }, 330); }
    }
    /* the first doorstep of all shows the move: a hand on one dot, once */
    function hint() {
      if (from0 || slot || attempt > 1 || peeks || opts.scope || keys(mine).length) return;
      var k = need()[0], b = rel(dot(k)), h = D.createElement('span'), gone = function () { if (h.parentNode) h.remove(); };
      pickColor(pattern[k] - 1, true);
      h.className = 'rg-hand'; h.setAttribute('aria-hidden', 'true'); h.innerHTML = '<svg viewBox="0 0 48 48"><path d="M20 4c3 0 4 2 4 4v12l12 3c4 1 6 4 5 8l-2 10c-1 3-3 5-6 5H22c-3 0-5-1-7-4L6 30c-2-3 2-6 5-4l5 4V8c0-2 1-4 4-4z" fill="#FFFDF8" stroke="#14161A" stroke-width="3" stroke-linejoin="round"/></svg>';
      wrap.appendChild(h); put(h, b.x + b.w / 2 - 24, b.y + b.h / 2 - 6, 58, 58);
      if (!still && h.animate) h.animate([{ transform: 'translateY(26px)', opacity: 0 }, { transform: 'none', opacity: 1 }, { transform: 'scale(.82)' }, { transform: 'none' }, { transform: 'scale(.82)' }, { transform: 'none', opacity: 1 }], { duration: 1700 });
      sc.on(wrap, 'pointerdown', gone); sc.on(D, 'keydown', gone); sc.later(gone, 3200);
    }
    function rel(el) { var a = el.getBoundingClientRect(), b = wrap.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; }
    function count() {
      var nd = need().length, got = keys(mine).length, x = got - nd, ck = $('[data-go="check"]');
      sign.lastChild.textContent = got <= nd ? got + ' of ' + nd + ' dots placed' : nd + ' of ' + nd + ' dots placed, and ' + x + ' extra';
      if (ck) ck.disabled = !got;
    }
    /* ONE DOT IS THE WHOLE OF ITS FOLD: it lands under the finger, and the other side fills in after it */
    function lay(k, only) {
      if (phase !== 'draw' || isGiven(k)) return;
      var c = palIdx + 1, o = rgOrbit(cfg, k).filter(function (q) { return !isGiven(q); }), now = Date.now(), g = gen;
      if (mine[k] === c) {
        /* a tap on what the fold has only just laid is the child laying it too, not lifting it */
        if (only || (laidAt[k] && now - laidAt[k] < 900)) return;
        o.forEach(function (q) { delete mine[q]; paint(q, 0); }); sfx('tap'); count(); return;
      }
      o.forEach(function (q, i) {
        mine[q] = c; laidAt[q] = i ? now : 0;
        if (!i || still) paint(q, c); else sc.later(function () { if (g === gen && phase === 'draw' && mine[q]) paint(q, mine[q]); }, 80 * i);
      });
      sfx('tap'); count();
      all('.rg-fold,.rg-turn').forEach(function (f) { f.classList.remove('flash'); void f.getBoundingClientRect(); f.classList.add('flash'); });
    }
    function report(right, first) {
      if (reported[lvl]) return false;
      reported[lvl] = true; asked++; if (right && first) firstRight++;
      if (typeof opts.answer === 'function') {
        try { opts.answer({ id: 'level-' + (lvl + 1), right: !!right, firstTry: !!first, skill: 'memory.pattern', objective: null, label: (cfg.trad ? cfg.trad.name + ' · ' : '') + 'doorstep ' + (lvl + 1), door: cfg.trad ? '#/state/' + cfg.trad.door : undefined }); } catch (e) {}
      }
      return true;
    }
    function check() {
      if (phase !== 'draw' || !keys(mine).length) return;
      stopClock();
      var nd = need(), got = keys(mine), hit = 0, bad = 0;
      got.forEach(function (k) { if (pattern[k] === mine[k]) hit++; else bad++; });
      var clear = nd.length ? hit / (nd.length + bad) >= RG_CLEAR : false;
      phase = clear ? 'fin' : 'miss';
      all('.rg-dot').forEach(function (d) {
        var k = d.getAttribute('data-k'), w = pattern[k], m = mine[k];
        if (clear || isGiven(k)) paint(k, w); else if (w && m === w) paint(k, w, 'hit', RG_TICK); else if (w) paint(k, w, m ? 'near' : 'miss'); else if (m) paint(k, m, 'extra', RG_X); else paint(k, 0);
        d.disabled = true;
      });
      settle(clear, hit + ' of ' + nd.length + ' dots right', hit === nd.length && !bad, hit);
    }
    /* every doorstep, dots or kolam, ends through this one door */
    function settle(clear, line, perfect, hits) {
      var first = attempt === 1 && peeks === 0;
      if (!report(clear, first)) ST.mood(still ? '' : clear ? 'cheer' : 'oops');
      if (clear) {
        passed++;
        var tr = cfg.trad, o = kol ? 0 : (function () { var s = {}, n = 0; need().forEach(function (k) { if (!s[k]) { n++; rgOrbit(cfg, k).forEach(function (q) { s[q] = 1; }); } }); return n; })(), nd = kol ? 0 : need().length;
        credit.innerHTML = tr ? '<b>' + esc(tr.name) + '</b><span>' + esc(tr.region) + (tr.how ? ' · ' + esc(tr.how) : '') + '</span>'
          : '<b>' + (perfect ? 'Just as it was' : 'Drawn') + '</b><span>You laid ' + o + '. The ' + (cfg.mode === 'v' ? 'fold' : 'folds') + ' laid ' + (nd - o) + '.</span>';
        buttons(slot + 1 >= SLOTS ? 'See all ' + SLOTS : 'Next doorstep', 'next');
        layout(ST.room()); thumb();
        sc.later(function () { focusSoft($('[data-go="next"]')); }, 60);
        return;
      }
      row.innerHTML = ''; say('Here it is', kol ? '' : hits ? 'The ticks were right' : 'The rings show where');
      layout(ST.room()); redraw();
      ST.miss({ answer: line, teach: teachLine() }, function () {
        if (attempt === 1) { attempt = 2; mine = {}; laidAt = {}; peeks = 0; showPhase(false); return; }
        next(false);
      });
    }
    function teachLine() {
      if (kol) return 'The line goes round the dots in one order. Count how many it passes each time.';
      if (cfg.mode === 'rot') return 'Turn the quarter you were given. Each turn lands on the next corner.';
      if (cfg.mode === 'curve') return 'Follow the curve down one side. The other side copies it.';
      if (cfg.mode === 'geo') return 'Count the dots from the middle to a corner: it is the same every way.';
      return cfg.mode === 'v' ? 'Remember one half. The fold makes the other.' : 'Remember one quarter. The two folds make the rest.';
    }
    function thumb() {
      var c = $('.rg-board canvas'), t = D.createElement('canvas'), g; t.width = t.height = 168; g = t.getContext('2d');
      try { g.drawImage(c, 0, 0, 168, 168); } catch (e) {} made.push(t);
    }

    /* ---- KOLAM: one continuous line around the dots; the order is shown, then hidden ---- */
    function gcd(a, b) { return b ? gcd(b, a % b) : a; }
    function kolMake() {
      var k = 8 + 2 * Math.min(4, cfg.d), steps = [3, 5, 7].filter(function (s) { return gcd(s, k) === 1 && s < k / 2; }), step = steps[Math.min(steps.length - 1, cfg.d - 1)] || 3, i, order = [], a = 0;
      for (i = 0; i < k; i++) { order.push(a); a = (a + step) % k; }
      kol = { k: k, order: order, next: 1, miss: 0, shown: 0, pts: [], walk: [], stop: [] }; pattern = null;
    }
    /* where the dots stand on this screen, and the line: it goes round the outside of each dot and on to the next */
    function kolGeo() {
      var part = kol.walk.length ? kol.shown / kol.walk.length : 0, k = kol.k, i, a, j, mid = S / 2, rho = S * 0.052, P = [], out = [], n = [], stops = [];
      kol.pts = []; for (i = 0; i < k; i++) { a = i / k * Math.PI * 2 - Math.PI / 2; j = S * (i % 2 ? 0.315 : 0.385); kol.pts.push({ x: mid + Math.cos(a) * j, y: mid + Math.sin(a) * j }); }
      P = kol.order.map(function (x) { return kol.pts[x]; });
      for (i = 0; i < k; i++) { var p = P[i], q = P[(i + 1) % k], d = Math.sqrt((q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y)); n.push({ x: (q.y - p.y) / d, y: -(q.x - p.x) / d }); }
      for (i = 0; i <= k; i++) {
        var c = P[i % k], a0 = Math.atan2(n[(i + k - 1) % k].y, n[(i + k - 1) % k].x), a1 = Math.atan2(n[i % k].y, n[i % k].x); while (a1 < a0) a1 += Math.PI * 2;
        if (!i) a0 = (a0 + a1) / 2; if (i === k) a1 = (a0 + a1) / 2;
        for (j = 0; j <= 12; j++) { if (j === (i === k ? 12 : i ? 6 : 0)) stops.push(out.length); a = a0 + (a1 - a0) * j / 12; out.push({ x: c.x + Math.cos(a) * rho, y: c.y + Math.sin(a) * rho }); }
      }
      kol.walk = rgWalk(out);
      /* how far along the line each dot is reached */
      var len = [0]; for (i = 1; i < out.length; i++) len.push(len[i - 1] + Math.max(1, Math.round(Math.sqrt(Math.pow(out[i].x - out[i - 1].x, 2) + Math.pow(out[i].y - out[i - 1].y, 2)) / 2)));
      kol.stop = stops.map(function (x) { return len[x]; }); kol.shown = Math.round(part * kol.walk.length);
      var kd = Math.max(44, Math.min(S * 0.13, 88)); board.style.setProperty('--kd', kd + 'px');
      all('.rg-kdot').forEach(function (b) { var p = kol.pts[+b.getAttribute('data-kd')]; b.style.left = p.x + 'px'; b.style.top = p.y + 'px'; });
    }
    function kolTo(upto, ms, g, then) {
      var a = kol.shown, c = $('.rg-board canvas').getContext('2d');
      var step = function (t) { var u = Math.round(a + (upto - a) * t); if (u > kol.shown) { rgLine(c, kol.walk, kol.shown, u, S * 0.022, COL[0]); kol.shown = u; } kolMark(); };
      if (still) { step(1); if (then) then(); } else run(ms, g, step, then);
    }
    function kolMark() {
      var tr = phase !== 'show', j = 0; if (!tr) while (j < kol.k && kol.stop[j] <= kol.shown) j++;
      all('.rg-kdot').forEach(function (b) {
        var i = +b.getAttribute('data-kd'), p = kol.order.indexOf(i);
        b.classList.toggle('first', !p); b.classList.toggle('done', p > 0 && p < (tr ? kol.next : j)); b.classList.toggle('next', phase === 'miss' && p === kol.next); b.disabled = phase !== 'trace';
        b.setAttribute('tabindex', !p ? '0' : '-1');
      });
    }
    function kolShow(g) {
      kolMark();
      var hand = function () {
        if (g !== gen || phase !== 'show') return;
        phase = 'trace'; kol.shown = 0; kol.next = 1; redraw(); kolMark();
        buttons('', '', 'Look again', 'peek'); say('Now you', ''); kolCount(); layout(ST.room()); focusSoft($('.rg-kdot.first'));
      };
      if (still) {
        /* no travelling line: it goes on dot by dot, at a pace that can be followed */
        var i = 0; (function one() { if (g !== gen || phase !== 'show') return; i++; kolTo(i < kol.k ? kol.stop[i] : kol.walk.length, 0, g); if (i < kol.k) sc.later(one, slow ? 700 : 560); else sc.later(hand, 1700); })(); return;
      }
      sc.later(function () { if (g === gen && phase === 'show') kolTo(kol.walk.length, 520 * kol.k, g, function () { sc.later(hand, 1100); }); }, 450);
    }
    function kolCount() { var left = kol.k - kol.next; sign.lastChild.textContent = kol.miss ? 'Not that one. ' + (3 - kol.miss) + (kol.miss === 2 ? ' slip' : ' slips') + ' left' : left > 0 ? left + ' dots to go' : 'Back to the first dot'; }
    function kolTap(idx, swept) {
      if (phase !== 'trace') return;
      var want = kol.next === kol.k ? kol.order[0] : kol.order[kol.next], b = $('.rg-kdot[data-kd="' + idx + '"]');
      if (idx !== want) {
        if (swept) return;                              /* a finger drawing past a dot is not choosing it */
        kol.miss++; b.classList.remove('shake'); void b.getBoundingClientRect(); b.classList.add('shake');
        if (kol.miss >= 3) { kolEnd(false); return; }
        kolCount(); return;
      }
      var to = kol.next === kol.k ? kol.walk.length : kol.stop[kol.next];
      kol.next++; sfx('tap'); stopClock();
      if (kol.next > kol.k) { phase = 'closing'; kolTo(to, 260, gen, function () { kolEnd(true); }); return; }
      kolTo(to, 200, gen); kolMark(); kolCount();
    }
    function kolEnd(ok) {
      stopClock(); phase = ok ? 'fin' : 'miss'; kol.shown = kol.walk.length; redraw(); kolMark();
      settle(ok, (kol.next - 1) + ' of ' + kol.k + ' turns traced', ok && !kol.miss);
    }

    /* --------------------------------------------- the path itself ---- */
    function next(ok) {
      if (ok && lvl + 1 > rgLoad()) rgSave(lvl + 1);
      slot++;
      if (slot >= SLOTS || (ok && lvl >= 99)) { finish(); return; }
      if (queue.length) { lvl = queue.shift(); startLevel(); return; }
      if (ok && lvl === home) home = Math.min(99, home + 1);
      if (!ok && lvl > 0) {
        /* twice missed: one from a little way back, then this one again */
        for (var i = 0, b; i < 20; i++) { b = Math.max(0, lvl - 1 - Math.floor(Math.random() * 8)); if (!rgIsTwist(b) && !reported[b]) { lvl = b; startLevel(); return; } }
      }
      lvl = home; startLevel();
    }
    /* the sitting's last beat: what was drawn today, and the path a little longer */
    function finish() {
      stopClock(); phase = 'over'; cfg = null; ST.progress(SLOTS, SLOTS); ST.title('Drawn today', made.length + (made.length === 1 ? ' doorstep' : ' doorsteps')); ST.mood(still ? '' : 'cheer');
      buttons('Done', 'out');
      var h = D.createElement('div'); h.className = 'rg-made'; h.setAttribute('role', 'img'); h.setAttribute('aria-label', made.length + ' drawn today'); made.forEach(function (c) { h.appendChild(c); }); wrap.appendChild(h);
      layout(ST.room());
      sc.later(function () { focusSoft($('[data-go="out"]')); }, 60);
    }
    function endLayout(Wd, H, wide) {
      var h = $('.rg-made'), n = Math.max(1, made.length), mk = Math.min(Wd > 600 ? 150 : 110, (Math.min(Wd, 900) - 40 - (n - 1) * 8) / n), z = Math.min(Wd - 40, H - mk - 60 - 60, 660), at_ = Math.min(100, rgLoad()), mz = z * 0.36;
      if (!made.length) mk = 0;
      put(pathEl, (Wd - z) / 2, 14, z, z); pathEl.innerHTML = rgPath(at_, false, from0); vis(sign, false);
      if (h) { h.style.setProperty('--mk', mk + 'px'); put(h, 0, 14 + z + 14, Wd, mk); }
      put(mor, Math.min(Wd - mz, (Wd + z) / 2 - mz * 0.62), 14 + z - mz * 0.9, mz, mz);
      put(row, 14, H - 68, Wd - 28, 60); vis(row, true);
    }
    function bail() {
      if (finished) return;
      finished = true; teardown();
      if (typeof done === 'function') done({ win: passed > 0, asked: asked, firstTryRight: firstRight, level: rgBand(lvl) });
    }

    /* ------------------------------------------------------------ hands and keys */
    var sweep = null, swept = false;
    sc.on(wrap, 'pointerdown', function (e) { swept = false; if ((phase === 'draw' || phase === 'trace') && e.target.closest('.rg-board')) sweep = { id: e.pointerId, el: e.target.closest('.rg-dot,.rg-kdot') }; });
    sc.on(W, 'pointermove', function (e) {
      if (!sweep || e.pointerId !== sweep.id) return;
      var el = D.elementFromPoint(e.clientX, e.clientY); el = el && el.closest && el.closest('.rg-dot,.rg-kdot'); if (!el || el === sweep.el || !wrap.contains(el)) return;
      /* a finger drawn across the doorstep sprinkles as it goes */
      if (el.hasAttribute('data-k')) { if (!swept && sweep.el) lay(sweep.el.getAttribute('data-k'), true); swept = true; lay(el.getAttribute('data-k'), true); }
      else { swept = true; kolTap(+el.getAttribute('data-kd'), true); }
      sweep.el = el;
    });
    sc.on(W, 'pointerup', function () { sweep = null; W.setTimeout(function () { swept = false; }, 40); });
    sc.on(W, 'pointercancel', function () { sweep = null; swept = false; });
    sc.on(wrap, 'click', function (e) {
      if (swept) { swept = false; return; }
      var t = e.target, x;
      if ((x = t.closest('.rg-sw'))) { if (!x.disabled) pickColor(+x.getAttribute('data-sw')); return; }
      if ((x = t.closest('.rg-kdot'))) { kolTap(+x.getAttribute('data-kd')); return; }
      if ((x = t.closest('.rg-dot'))) { if (!x.disabled) lay(x.getAttribute('data-k')); return; }
      x = t.closest('[data-go]'); if (x && !x.disabled) act(x.getAttribute('data-go'));
    });
    function act(what) {
      if (what === 'ready') drawPhase(gen);
      else if (what === 'check') check();
      else if (what === 'peek') { if (phase === 'draw' || phase === 'trace') { peeks++; showPhase(true); } }
      else if (what === 'next') { if (phase === 'fin') next(true); }
      else if (what === 'out') bail();
    }
    sc.on(D, 'keydown', function (e) {
      if (sc.dead || e.metaKey || e.ctrlKey || e.altKey) return;
      if (detached(host)) { teardown(); return; }
      if (ST.busy()) return;
      var t = e.target, key = e.key, d = t && t.classList && t.classList.contains('rg-dot') ? t : null, btn = t && t.closest && t.closest('button,a');
      if (btn && !wrap.contains(btn)) return;
      if (phase === 'draw' && key >= '1' && key <= '4') { e.preventDefault(); pickColor(+key - 1); return; }
      if (phase === 'trace' && /^Arrow/.test(key)) { e.preventDefault(); var ks = all('.rg-kdot'), i = ks.indexOf(t); focusSoft(ks[(i + (/Right|Down/.test(key) ? 1 : -1) + ks.length) % ks.length]); return; }
      if (phase === 'draw' && /^Arrow/.test(key)) {
        e.preventDefault(); var p = (d ? d.getAttribute('data-k') : '0,-1').split(','), r = +p[0] + (key === 'ArrowDown') - (key === 'ArrowUp'), c = +p[1] + (key === 'ArrowRight') - (key === 'ArrowLeft'), n = dot(Math.max(0, Math.min(cfg.n - 1, r)) + ',' + Math.max(0, Math.min(cfg.n - 1, c)));
        if (n && !n.disabled) { if (d) d.setAttribute('tabindex', '-1'); n.setAttribute('tabindex', '0'); focusSoft(n); } return;
      }
      /* Space lays the dot it stands on; Enter checks, from anywhere on the doorstep */
      if (key === 'Enter' && !e.repeat && (d || !btn)) { e.preventDefault(); if (phase === 'draw') check(); else { var b = $('.rg-row [data-go="ready"],.rg-row [data-go="next"],.rg-row [data-go="out"]'); if (b) act(b.getAttribute('data-go')); } }
    });

    function teardown() { finished = true; stopClock(); sc.kill(); if (ownST) ST.destroy(); }
    /* test handle for tools/check-rangoli.js: what the board holds, never shown */
    host.__rangoli = { rules: { level: rgLevel, pattern: rangoliPattern, orbit: rgOrbit, clear: RG_CLEAR }, get phase() { return phase; }, get pattern() { return pattern; }, get mine() { return mine; }, get cfg() { return cfg; }, get lvl() { return lvl; }, get slot() { return slot; }, get attempt() { return attempt; },
      get kolam() { return kol; }, orbit: function (k) { return rgOrbit(cfg, k); }, jump: function (i) { lvl = home = i; reported = {}; ST.shut(); startLevel(); } };
    if (queue.length) lvl = queue.shift();
    ST.onRoom(function (r) { layout(r); });
    startLevel();
    return teardownOf(sc, function () { finished = true; stopClock(); if (ownST) ST.destroy(); });
  }

  /* ==================================================================
     GAME 2 · YATRA / STATE HUNT
     Data comes from window.IND_GEO when the app supplies it; otherwise
     this built-in set. Every clue is written so it never names its own
     state — the answer is never on screen before it is earned.
     ================================================================== */

  var STATES = [
    { code: 'RJ', name: 'Rajasthan', capital: 'Jaipur', capQ: true,
      clues: ['Camels cross the Thar, India’s biggest desert, right here.',
              'Amber Fort and a whole city painted pink stand in this state.'] },
    { code: 'KL', name: 'Kerala', capital: 'Thiruvananthapuram', capQ: true,
      clues: ['Long snake boats race down the backwaters here every Onam.',
              'Ships have come to this coast for black pepper for two thousand years.'] },
    { code: 'TN', name: 'Tamil Nadu', capital: 'Chennai', capQ: true,
      clues: ['The Chola kings built the huge stone temple at Thanjavur here a thousand years ago.',
              'Bharatanatyam is danced here, and Pongal is the big harvest festival.'] },
    { code: 'WB', name: 'West Bengal', capital: 'Kolkata', capQ: true,
      clues: ['Tigers that can swim live in the Sundarbans mangrove forest here.',
              'Durga Puja fills the streets of this state’s cities every autumn.'] },
    { code: 'GJ', name: 'Gujarat', capital: 'Gandhinagar', capQ: true,
      clues: ['The last wild lions in Asia live in the Gir forest here.',
              'People dance garba in circles for nine nights here.'] },
    { code: 'MH', name: 'Maharashtra', capital: 'Mumbai', capQ: true,
      clues: ['Monks carved and painted the Ajanta and Ellora caves out of solid rock here.',
              'Shivaji built hill forts across this state.'] },
    { code: 'PB', name: 'Punjab', capital: 'Chandigarh', capQ: false,
      clues: ['Harmandir Sahib, the Golden Temple, shines in the city of Amritsar here.',
              'Five rivers water the wheat fields of this state — its name means “five waters”.'] },
    { code: 'AS', name: 'Assam', capital: 'Dispur', capQ: true,
      clues: ['Most of the world’s one-horned rhinos live in the Kaziranga grasslands here.',
              'The mighty Brahmaputra river braids across this state.'] },
    { code: 'KA', name: 'Karnataka', capital: 'Bengaluru', capQ: true,
      clues: ['The stone ruins of Hampi stand among giant boulders here.',
              'Mysuru’s palace lights up for ten nights of Dasara in this state.'] },
    { code: 'UP', name: 'Uttar Pradesh', capital: 'Lucknow', capQ: true,
      clues: ['The Taj Mahal at Agra and the river steps of Varanasi are both in this state.',
              'The Ganga runs right across it, and Holi is played hardest in its Braj towns.'] },
    { code: 'MP', name: 'Madhya Pradesh', capital: 'Bhopal', capQ: true,
      clues: ['The Great Stupa at Sanchi, from Ashoka’s time, stands here.',
              'Tigers pad through the Kanha and Bandhavgarh forests in this state.'] },
    { code: 'OR', name: 'Odisha', capital: 'Bhubaneswar', capQ: true,
      clues: ['The Sun Temple at Konark is carved as a giant chariot with stone wheels here.',
              'Pattachitra painters work on cloth scrolls in this state, near the temple town of Puri.'] },
    { code: 'SK', name: 'Sikkim', capital: 'Gangtok', capQ: true,
      clues: ['Kanchenjunga, the highest mountain in India, rises in this little state.',
              'Every farm here grows food organically — the first state in India to do it.'] },
    { code: 'GA', name: 'Goa', capital: 'Panaji', capQ: true,
      clues: ['It is the smallest state in India, with beaches and old Portuguese churches.',
              'Christmas here means star lanterns over the doorways and trays of kuswar sweets.'] },
    { code: 'BR', name: 'Bihar', capital: 'Patna', capQ: true,
      clues: ['The Buddha woke up under a tree at Bodh Gaya in this state.',
              'Nalanda, one of the oldest universities in the world, taught here.'] },
    { code: 'ML', name: 'Meghalaya', capital: 'Shillong', capQ: true,
      clues: ['Villagers here grow bridges out of living rubber-tree roots.',
              'Mawsynram and Cherrapunji here are among the rainiest places on Earth.'] }
  ];

  /* Boundaries that are legally regulated in India and contested elsewhere are
     never a game token — see the map rule in CLAUDE.md. Kept out of the pool. */
  var GEO_SKIP = { JK: 1, LA: 1 };

  function leaksName(text, name) {
    var words = String(name).split(/[^A-Za-z]+/), i;
    for (i = 0; i < words.length; i++) {
      if (words[i].length < 4) continue;
      if (new RegExp('\\b' + words[i] + '\\b', 'i').test(String(text))) return true;
    }
    return false;
  }

  /* The app's own geography table (window.IND_GEO.states, keyed by the state
     codes in map-data.js) is the source of truth when it is loaded; the built-in
     list above is the standalone fallback, and lends its second clue where the
     codes match so the teach panel never repeats the question. */
  function stateData() {
    var geo = W.IND_GEO && W.IND_GEO.states;
    if (geo) {
      var extra = {}, claimed = {}, list = [], i, code, g;
      for (i = 0; i < STATES.length; i++) extra[STATES[i].code] = STATES[i];
      for (code in geo) {
        if (!geo.hasOwnProperty(code)) continue;
        g = geo[code];
        if (!g || !g.name || !g.capital || !g.fact) continue;
        if (g.type && g.type !== 'state') continue;   /* "which state" must mean a state */
        if (g.pending || GEO_SKIP[code]) continue;
        var clues = extra[code] ? extra[code].clues.slice() : [];
        if (!leaksName(g.fact, g.name)) clues.push(g.fact);
        if (!clues.length) continue;
        claimed[g.capital] = (claimed[g.capital] || 0) + 1;
        list.push({ code: code, name: g.name, capital: g.capital, capQ: true, clues: clues });
      }
      /* a capital two states share (Chandigarh) can never be a fair question */
      for (i = 0; i < list.length; i++) if (claimed[list[i].capital] > 1) list[i].capQ = false;
      if (list.length >= 8) return list;
    }
    return STATES;
  }

  function miniMap(code) {
    var M = W.IND_MAP;
    if (!M || !M.paths || !code || !M.paths[code]) return '';
    return '<svg class="mela-mini" viewBox="' + esc(M.viewBox || '0 0 1000 1100') + '" role="img" aria-label="Where it is on the map of India">' +
      (M.outline ? '<path class="land" d="' + M.outline + '"/>' : '') +
      '<path class="hit" d="' + M.paths[code] + '"/></svg>';
  }

  /* The map still under the mist — no state picked out, so nothing leaks. */
  function blankMap() {
    var M = W.IND_MAP;
    if (!M || !M.outline) return motifHTML('lotus');
    return '<svg class="mela-mini" viewBox="' + esc(M.viewBox || '0 0 1000 1100') + '" aria-hidden="true">' +
      '<path class="land" d="' + M.outline + '"/></svg>';
  }

  /* The state's OWN shape, cropped to its bounding box — the silhouette is
     the clue, and a silhouette leaks no name. (The whole-India blank map
     told a child nothing; the founder called it out.) */
  function stateShape(code) {
    var M = W.IND_MAP;
    var b = M && M.bbox && M.bbox[code];
    if (!b || !M.paths || !M.paths[code]) return blankMap();
    var pad = Math.max(b[2], b[3]) * 0.09;
    return '<svg class="mela-mini shape" viewBox="' + (b[0] - pad).toFixed(1) + ' ' + (b[1] - pad).toFixed(1) +
      ' ' + (b[2] + pad * 2).toFixed(1) + ' ' + (b[3] + pad * 2).toFixed(1) +
      '" role="img" aria-label="The shape of a state, for you to name">' +
      '<path class="hit" d="' + M.paths[code] + '"/></svg>';
  }

  /* what each level means here (docs/32): how many stops, and how many are capitals */
  var SH_LEVELS = ['four stops, mostly capitals', 'six stops, capitals and clues', 'six stops, mostly clues',
                   'eight stops, clues', 'ten stops, clues from every state'];
  var SH_COUNT = [4, 6, 6, 8, 10], SH_CAP = [0.8, 0.5, 0.3, 0.15, 0.1];

  function statehunt(host, opts, done) {
    opts = opts || {};
    var level = quizLevel(opts), only = scopeSet(opts);
    var pool = stateData();
    if (only) { var sp = pool.filter(function (x) { return only.indexOf(x.code) >= 0 || only.indexOf(x.name) >= 0; }); if (sp.length) pool = sp; }
    var COUNT = Math.min(SH_COUNT[level - 1], pool.length);
    var wantKind = opts.scope && opts.scope.mode;

    function build() {
      var picks = pickN(pool, COUNT), rounds = [], i;
      var all = stateData();
      for (i = 0; i < picks.length; i++) {
        var s = picks[i];
        var kind = wantKind === 'capital' && s.capQ ? 'capital' : wantKind === 'clue' ? 'clue'
          : (s.capQ && Math.random() < SH_CAP[level - 1]) ? 'capital' : 'clue';
        var others = [], j;
        for (j = 0; j < all.length; j++) if (all[j].name !== s.name) others.push(all[j]);
        var distract = pickN(others, 3);
        var options = shuffle([s].concat(distract));
        var answer = 0, k;
        for (k = 0; k < options.length; k++) if (options[k].name === s.name) answer = k;
        var optList = [];
        for (k = 0; k < options.length; k++) optList.push({ t: options[k].name });

        /* one clue asks, a different clue teaches — never the same sentence twice */
        var ci = Math.floor(Math.random() * s.clues.length);
        var clue = s.clues[ci];
        var other = s.clues.length > 1 ? s.clues[(ci + 1) % s.clues.length] : clue;
        rounds.push({
          id: s.code, skill: 'statehunt.' + kind,
          teachText: s.name + ' — its capital is ' + s.capital + '. ' + (kind === 'capital' ? clue : other),
          artHTML: stateShape(s.code),
          kicker: 'Stop ' + (i + 1) + ' of ' + picks.length,
          question: kind === 'capital'
            ? 'Which state has its capital at ' + s.capital + '?'
            : 'Which state is this?',
          taleHTML: kind === 'capital' ? '' : '<p style="margin:0">' + esc(clue) + '</p>',
          options: optList,
          answer: answer,
          speakText: kind === 'capital' ? 'Which state has its capital at ' + s.capital + '?' : clue,
          teachHTML: '<b>' + esc(s.name) + '</b> — capital <b>' + esc(s.capital) + '</b>.<br>' +
                     esc(kind === 'capital' ? clue : other) +
                     miniMap(s.code)
        });
      }
      return rounds;
    }

    return quizGame(host, {
      title: 'State Hunt',
      kicker: 'Mela · a yatra across India',
      count: COUNT, level: level, answer: opts.answer,
      twoUp: true,
      hint: 'Tap a state — or use the arrow keys and Enter. Number keys 1–4 work too.',
      build: build
    }, done);
  }

  /* ==================================================================
     GAME 3 · FESTIVAL FRENZY
     Twelve festivals: Hindu, Buddhist, Jain, Sikh, Muslim, Christian and
     national. Presented from the inside, never ranked, never compared.
     "Ask your family" is the honest answer to most of them.
     ================================================================== */

  var FESTIVALS = [
    { id: 'diwali', name: 'Diwali',
      when: 'October or November', months: ['october', 'november'],
      where: 'In most of India, and wherever Indian families live', whereQ: false,
      why: 'Rows of little lamps call the light back on the darkest night', whyKey: 'light',
      teach: 'Many families in the north remember Rama coming home to Ayodhya; many light lamps for Lakshmi; Jain families remember Mahavira; Sikh families keep the same night as Bandi Chhor Divas. Ask your family which story yours tells.',
      motif: 'diya' },
    { id: 'holi', name: 'Holi',
      when: 'February or March', months: ['february', 'march'],
      where: 'Across the north — the Braj towns are famous for it', whereQ: false,
      why: 'Colour, water and sweets to welcome the spring', whyKey: 'spring',
      teach: 'The night before is Holika Dahan, a bonfire; the next morning is all colour, water balloons and gujiya. Playing gently, and only with people who want to play, is part of the fun.',
      motif: 'warli' },
    { id: 'pongal', name: 'Pongal',
      when: 'Mid-January', months: ['january'],
      where: 'Tamil Nadu', whereQ: true,
      why: 'A thank-you to the sun, the rain and the cattle for the harvest', whyKey: 'harvest',
      teach: 'It lasts four days. Rice and milk are boiled in a new pot until they spill over — the spilling is the lucky part — and everyone calls out “Pongalo Pongal!”',
      motif: '' },
    { id: 'onam', name: 'Onam',
      when: 'August or September', months: ['august', 'september'],
      where: 'Kerala', whereQ: true,
      why: 'The harvest, and a much-loved old king’s yearly visit home', whyKey: 'harvest',
      teach: 'Families lay pookalam carpets of flower petals at the door, race long snake boats, and share a sadya feast served on a banana leaf, welcoming King Mahabali back for the day.',
      motif: 'lotus' },
    { id: 'navratri', name: 'Navratri',
      when: 'September or October', months: ['september', 'october'],
      where: 'Gujarat dances garba for it; Bengal keeps the same days as Durga Puja', whereQ: false,
      why: 'Nine nights for the Goddess', whyKey: 'goddess',
      teach: 'Nine nights, nine forms of the Goddess. In Gujarat everyone dances garba and dandiya in circles; in Bengal the same days are Durga Puja, with enormous decorated pandals.',
      avatar: 'durga' },
    { id: 'baisakhi', name: 'Baisakhi (Vaisakhi)',
      when: '13 or 14 April', months: ['april'],
      where: 'Punjab', whereQ: true,
      why: 'The spring harvest — and for Sikhs, the founding of the Khalsa', whyKey: 'khalsa',
      teach: 'Farmers cut the rabi harvest and dance bhangra and gidda. For Sikhs it is also the day Guru Gobind Singh founded the Khalsa at Anandpur Sahib in 1699.',
      avatar: 'khanda' },
    { id: 'gurunanak', name: 'Guru Nanak Gurpurab',
      when: 'Usually November', months: ['november'],
      where: 'Punjab, and Sikh sangats everywhere', whereQ: false,
      why: 'The birthday of Guru Nanak, the first Sikh Guru', whyKey: 'birthday',
      teach: 'Gurdwaras hold an unbroken reading of the Guru Granth Sahib, a nagar kirtan walks singing through the streets, and langar — a free meal that anybody at all may eat — is served to everyone.',
      avatar: 'harmandir' },
    { id: 'buddha', name: 'Buddha Purnima',
      when: 'April or May, on the full moon', months: ['april', 'may'],
      where: 'Bodh Gaya, Sikkim, Ladakh and Buddhist communities everywhere', whereQ: false,
      why: 'The Buddha’s birth, his awakening and his passing — all on one full-moon day', whyKey: 'buddha',
      teach: 'Monasteries are washed and hung with flags, people bring flowers and lamps, and many families eat only vegetarian food and give to those who need it.',
      avatar: 'buddha' },
    { id: 'mahavir', name: 'Mahavir Jayanti',
      when: 'March or April', months: ['march', 'april'],
      where: 'Jain communities, especially in Gujarat, Rajasthan and Bihar', whereQ: false,
      why: 'The birth of Mahavira, who taught ahimsa — never harming any living thing', whyKey: 'ahimsa',
      teach: 'Jain families visit the temple, join a gentle procession and listen to Mahavira’s teaching. Many spend the day doing something kind for animals.',
      avatar: 'mahavira' },
    { id: 'eid', name: 'Eid al-Fitr',
      when: 'It moves every year — it follows the moon', months: [],
      where: 'All over India — Delhi, Hyderabad, Lucknow, Kerala and everywhere else', whereQ: false,
      why: 'The month of fasting in Ramadan is complete', whyKey: 'fast',
      teach: 'The date slides about eleven days earlier each year, because the Islamic calendar counts moons. Families pray in the morning, give to people in need, share sheer khurma, and children collect Eidi.',
      motif: '' },
    { id: 'christmas', name: 'Christmas in Goa',
      when: '25 December', months: ['december'],
      /* whereQ is deliberately off: the festival's own name says Goa, and
         Christmas is just as big in Kerala, Mumbai and the Northeast. */
      where: 'Goa above all — and Kerala, Mumbai and the Northeast keep it too', whereQ: false,
      why: 'The birth of Jesus', whyKey: 'birth',
      teach: 'Families go to midnight Mass, hang big paper star lanterns over the doorway, and bake a tray of kuswar sweets to carry round to the neighbours — whoever the neighbours are.',
      motif: '' },
    { id: 'republic', name: 'Republic Day',
      when: '26 January', months: ['january'],
      where: 'All over India; the big parade is in New Delhi', whereQ: false,
      why: 'The day India’s Constitution came into force', whyKey: 'constitution',
      teach: 'On 26 January 1950 the Constitution came into force and India became a republic. Schools raise the flag, and a parade of every state’s tableau rolls through New Delhi.',
      motif: 'peacock' }
  ];

  var FEST_PLACES = ['Tamil Nadu', 'Kerala', 'Punjab', 'Goa', 'Assam', 'Rajasthan', 'West Bengal', 'Sikkim'];

  function monthsClash(a, b) {
    for (var i = 0; i < a.length; i++) for (var j = 0; j < b.length; j++) if (a[i] === b[j]) return true;
    return false;
  }

  var FE_LEVELS = ['six festivals: when they come', 'eight festivals: when, and why', 'eight festivals: when, why and where',
                   'ten festivals: when, why and where', 'all twelve festivals'];
  var FE_COUNT = [6, 8, 8, 10, 12];

  function festival(host, opts, done) {
    opts = opts || {};
    var level = quizLevel(opts), only = scopeSet(opts);
    var src = FESTIVALS;
    if (only) { var fp = FESTIVALS.filter(function (x) { return only.indexOf(x.id) >= 0; }); if (fp.length) src = fp; }
    var COUNT = Math.min(FE_COUNT[level - 1], src.length);
    var kinds = level === 1 ? ['when'] : level === 2 ? ['when', 'why'] : ['when', 'why', 'where'];
    if (opts.scope && /^(when|why|where)$/.test(opts.scope.mode || '')) kinds = [opts.scope.mode];

    function build() {
      var picks = pickN(src, COUNT), rounds = [], i, j;
      for (i = 0; i < picks.length; i++) {
        var f = picks[i];
        /* rotate the question kind so a run covers when / where / why */
        var kind = kinds[i % kinds.length];
        if (kind === 'where' && !f.whereQ) kind = kinds.length > 1 ? ((i % 2) ? 'when' : 'why') : 'when';

        var optList = [], answer = 0, q = '', speakText = '';

        if (kind === 'when') {
          var whens = [];
          for (j = 0; j < FESTIVALS.length; j++) {
            var g = FESTIVALS[j];
            if (g.id === f.id) continue;
            if (g.when === f.when) continue;
            if (monthsClash(g.months, f.months)) continue;
            whens.push(g.when);
          }
          var pickWhen = pickN(whens, 2);
          var allWhen = shuffle([f.when].concat(pickWhen));
          for (j = 0; j < allWhen.length; j++) {
            optList.push({ t: allWhen[j] });
            if (allWhen[j] === f.when) answer = j;
          }
          q = 'When do families celebrate ' + f.name + '?';
        } else if (kind === 'where') {
          var places = [];
          for (j = 0; j < FEST_PLACES.length; j++) if (FEST_PLACES[j] !== f.where) places.push(FEST_PLACES[j]);
          var allP = shuffle([f.where].concat(pickN(places, 3)));
          for (j = 0; j < allP.length; j++) {
            optList.push({ t: allP[j] });
            if (allP[j] === f.where) answer = j;
          }
          q = 'Which state keeps ' + f.name + ' as its own big festival?';
        } else {
          var whys = [];
          for (j = 0; j < FESTIVALS.length; j++) {
            if (FESTIVALS[j].id === f.id) continue;
            if (FESTIVALS[j].whyKey === f.whyKey) continue;
            whys.push(FESTIVALS[j].why);
          }
          var allW = shuffle([f.why].concat(pickN(whys, 2)));
          for (j = 0; j < allW.length; j++) {
            optList.push({ t: allW[j] });
            if (allW[j] === f.why) answer = j;
          }
          q = 'Why do people celebrate ' + f.name + '?';
        }
        speakText = q;

        /* Art only where it is genuinely apt. Eid, Christmas and Pongal get
           none rather than a borrowed symbol that means nothing. */
        var art = f.avatar ? avatarHTML(f.avatar, 88) : (f.motif ? motifHTML(f.motif) : '');
        rounds.push({
          id: f.id + '.' + kind, skill: 'festival.' + kind,
          teachText: f.name + ' · ' + f.when + '. ' + f.where + '. ' + f.teach,
          artHTML: art,
          kicker: 'Festival ' + (i + 1) + ' of ' + picks.length,
          question: q,
          taleHTML: '',
          options: optList,
          answer: answer,
          speakText: speakText,
          teachHTML: '<b>' + esc(f.name) + '</b> · ' + esc(f.when) + '<br>' +
                     esc(f.where) + '.<br>' + esc(f.teach)
        });
      }
      return rounds;
    }

    return quizGame(host, {
      title: 'Festival Frenzy',
      kicker: 'Mela · a year of festivals',
      count: COUNT, level: level, answer: opts.answer,
      twoUp: false,
      hint: 'Tap your answer — or use the arrow keys and Enter. Number keys work too.',
      build: build
    }, done);
  }

  /* ==================================================================
     GAME 4 · JATAKA JUMP
     Jataka tales are told in the Buddhist tradition as stories of the
     Buddha's earlier lives, usually as an animal. They are Katha — a
     story as it is told — and every one of them ends in a lesson.
     ================================================================== */

  var JATAKAS = [
    { id: 'monkey', avatar: 'pt_monkey', title: 'The Monkey and the Crocodile',
      tale: 'A monkey lived in a rose-apple tree by the river, and a crocodile who wanted his heart offered him a ride to the far bank. Halfway across the crocodile told him why. “Oh dear,” said the monkey, “I leave my heart hanging in the tree — take me back for it.” The crocodile swam back, and the monkey went up his tree and stayed there.',
      moral: 'A quick, calm head can get you out of trouble',
      others: ['Rivers are dangerous places for monkeys', 'Never make friends with anybody at all'] },
    { id: 'tortoise', avatar: 'pt_tortoise', title: 'The Talkative Tortoise',
      tale: 'Two geese carried their friend the tortoise to a new lake, holding a stick that he gripped in his mouth. “Keep it shut,” they warned him. But when children below shouted and pointed, the tortoise opened his mouth to answer back — and down he came.',
      moral: 'There are moments when the wise thing is to say nothing',
      others: ['Flying is not for tortoises', 'Geese make unreliable friends'] },
    { id: 'goose', avatar: 'pt_heron', title: 'The Golden Goose',
      tale: 'A goose with golden feathers visited a poor family and left one shining feather each time, and slowly they had enough. Then the mother thought: why wait? She caught the goose and pulled out every feather at once. Every plucked feather turned plain white, and the goose flew away for good.',
      moral: 'Grabbing everything at once can lose you what you were given',
      others: ['Birds should be kept indoors', 'Gold is the most useful thing in the world'] },
    { id: 'deer', avatar: 'pt_deer', title: 'The Banyan Deer',
      tale: 'A king hunted in a park full of deer, and each day one deer’s turn came. When the lot fell to a mother doe, the golden deer-king walked out and laid his own head down in her place. The king, astonished, put down his bow and made the whole park safe for every animal in it.',
      moral: 'A real leader takes the hardest part first',
      others: ['Kings always get their way in the end', 'It is safer to live far from people'] },
    { id: 'quails', avatar: 'pt_crow', title: 'The Quarrelling Quails',
      tale: 'A hunter kept catching quails in his net, until the quails learned to push upward all together and carry the net into a thorn bush. It worked every time — until the day they began to argue about who was pushing hardest, and stood there arguing while the hunter walked up.',
      moral: 'Together you are strong; quarrelling undoes it',
      others: ['Nets are impossible to escape', 'The loudest bird is usually right'] },
    { id: 'crane', avatar: 'pt_heron', title: 'The Crane and the Crab',
      tale: 'A crane told the fish of a drying pond that he knew a deep cool lake, and carried them off one by one — though none of them ever arrived. Then the crab asked for a lift, and held tight round the crane’s neck all the way, so the crane had no choice but to set him down safely in the water.',
      moral: 'A trick that hurts others comes back round to you',
      others: ['Crabs are stronger than birds', 'Ponds should never be allowed to dry up'] },
    { id: 'rabbit', avatar: 'pt_rabbit', title: 'The Rabbit Who Heard a Thud',
      tale: 'A rabbit dozing under a palm tree heard a heavy THUD and shouted that the earth was breaking up. Deer, boar and buffalo all ran with him, until the lion stopped the stampede and asked to be shown the exact spot. It was a ripe fruit, fallen in the grass.',
      moral: 'Check a scary story before you pass it on',
      others: ['Lions are the fastest runners in the forest', 'Never sleep under a palm tree'] },
    { id: 'donkey', avatar: 'pt_lion', title: 'The Donkey in the Lion Skin',
      tale: 'A trader threw a lion skin over his donkey and let him eat in other people’s barley fields, and the farmers ran away every time. It went beautifully — right up until the donkey, feeling pleased with himself, opened his mouth and brayed.',
      moral: 'A costume can hide you, but your own voice tells the truth',
      others: ['Lions are afraid of farmers', 'Barley is the best food for a donkey'] }
  ];

  var JA_LEVELS = ['three tales', 'four tales', 'six tales', 'seven tales', 'all eight tales'];
  var JA_COUNT = [3, 4, 6, 7, 8];

  function jataka(host, opts, done) {
    opts = opts || {};
    var level = quizLevel(opts), only = scopeSet(opts);
    var src = JATAKAS;
    if (only) { var jp = JATAKAS.filter(function (x) { return only.indexOf(x.id) >= 0; }); if (jp.length) src = jp; }
    var COUNT = Math.min(JA_COUNT[level - 1], src.length);

    function build() {
      var picks = pickN(src, COUNT), rounds = [], i, j;
      for (i = 0; i < picks.length; i++) {
        var f = picks[i];
        var choices = shuffle([f.moral].concat(f.others));
        var answer = 0;
        var optList = [];
        for (j = 0; j < choices.length; j++) {
          optList.push({ t: choices[j] });
          if (choices[j] === f.moral) answer = j;
        }
        rounds.push({
          id: f.id, skill: 'jataka.moral',
          teachText: f.title + ': ' + f.moral + '. Jataka tales are told in the Buddhist tradition as stories of the Buddha’s earlier lives.',
          artHTML: avatarHTML(f.avatar, 92),
          kicker: 'Tale ' + (i + 1) + ' of ' + picks.length + ' · ' + f.title,
          question: 'What is this story telling us?',
          taleHTML: '<p style="margin:0">' + esc(f.tale) + '</p>',
          options: optList,
          answer: answer,
          speakText: f.title + '. ' + f.tale,
          teachHTML: '<b>' + esc(f.title) + '</b><br>' + esc(f.moral) + '.<br>' +
                     'Jataka tales are told in the Buddhist tradition as stories of the Buddha’s earlier lives, ' +
                     'usually as an animal — which is why the animals in them are the ones doing the thinking.'
        });
      }
      return rounds;
    }

    return quizGame(host, {
      title: 'Jataka Jump',
      kicker: 'Mela · hear the tale, find the lesson',
      count: COUNT, level: level, answer: opts.answer,
      twoUp: false,
      hint: 'Read it, or have it read to you. Then tap a lesson — arrow keys and Enter work too.',
      build: build
    }, done);
  }

  /* ==================================================================
     REGISTRY
     ================================================================== */

  W.IND_GAMES = [
    { id: 'rangoli', name: 'Rangoli Rush', sub: 'remember the doorstep', icon: 'star', minutes: 4, tag: 'Art',
      teaches: true,
      levels: RG_BANDS, set: { of: 100, noun: 'doorsteps drawn first time' },
      blurb: 'A rangoli draws itself on a doorstep, the wind takes it, and you draw it back. Every fourth doorstep is a tradition, named with its region: kolam, muggu, alpana, mandana, rangoli.',
      engine: rangoli },
    { id: 'statehunt', name: 'State Hunt', sub: 'which state is it?', icon: 'map', minutes: 4,
      blurb: 'A capital, a fort, a rhino, a mountain. Which state is it? Stops on a yatra across India.',
      teaches: true, levels: SH_LEVELS,
      engine: statehunt },
    /* ON the Mela shelf AND on the festival pages (FIX-INDIA §1: it was missing from the
       Play grid, reachable only from Utsav) */
    { id: 'festival', name: 'Festival Frenzy', sub: 'a year of festivals', icon: 'lamp', minutes: 4,
      blurb: 'Twelve festivals, one year. Match each one to its month, its home state and the reason people keep it.',
      teaches: true, levels: FE_LEVELS,
      engine: festival },
    { id: 'jataka', name: 'Jataka Jump', sub: 'hear the tale, find the lesson', icon: 'book', minutes: 3,
      blurb: 'Very short animal fables from the Jataka tales. Hear the story, then find the lesson hiding in it.',
      teaches: true, levels: JA_LEVELS,
      engine: jataka }
  ];

  /* Small convenience seam for the shell — never required by the contract. */
  W.IND_MELA = {
    list: W.IND_GAMES,
    get: function (id) {
      for (var i = 0; i < W.IND_GAMES.length; i++) if (W.IND_GAMES[i].id === id) return W.IND_GAMES[i];
      return null;
    },
    play: function (id, host, opts, done) {
      var g = W.IND_MELA.get(id);
      if (!g || !host) return null;
      return g.engine(host, opts || {}, done || function () {});
    },
    injectCSS: injectCSS
  };

  injectCSS();

  /* EACH GAME'S TWO LINES for the host's frame — how to play it, and what it practises — for the
     games that predate a registration's own `how` / `practised` (docs/32). The host's frameOf() reads
     them on a game's page and on Play; build-feed reads them for a game's card (tools/lib/corpus.js). */
  W.IND_GAME_FRAME = {
    rangoli:      ['Watch the rangoli, then draw it back. One dot is mirrored for you.',
                   'Pattern memory and symmetry: remember half, and the fold makes the whole.'],
    statehunt:    ['Read the clue — a capital, a fort, an animal, a mountain — and pick the state it points to.',
                   'Where India’s states are, and what each is known for.'],
    festival:     ['Match each festival to its month, its home state and the reason people keep it.',
                   'Twelve festivals: when they fall, where, and why.'],
    jataka:       ['Hear the fable, then pick the lesson hiding in it.',
                   'Finding the lesson inside a Jataka tale.'],
    saapsidi:     ['Roll, count your squares, and climb the ladders to 100.',
                   'Counting on a hundred-square board. Played for fun, so it pays no coins.'],
    ludo:         ['Roll, choose a token, and bring all four home before Gattu — or play Saap-Sidi inside it.',
                   'Counting moves and choosing which token to move. Played for fun.'],
    kancha:       ['Slide to aim, pull back, and flick — whatever leaves the ring is yours.',
                   'Aim and judging distance. A street game, played for fun.'],
    pallanguzhi:  ['Pick one of your pits; its shells are sown one by one around the board.',
                   'Counting ahead — which pit will end where you want it to.'],
    gutte:        ['Toss the mother stone, snatch the stones the rung asks for, and catch her.',
                   'Timing and counting. A courtyard game, played for fun.'],
    carrom:       ['Aim the striker, choose the strength, and pocket your pieces.',
                   'Angles and aim. Played for fun.'],
    gyanpati:     ['Fifteen questions, easy to hard. Pick an answer and lock it in.',
                   'What you know about India — and the ones you met for the first time today.'],
    triviamaster: ['Ten questions from the topics you switch on.',
                   'Quick recall across maps, history, festivals, food and the epics.'],
    shabd:        ['Hear or read the word, then pick what it means.',
                   'Words in your family’s language, and what they mean.'],
    sabhyata:     ['Choose something to build, then tap a plot. Then bring on the next season.',
                   'How building in India changed over thirteen ages, and how a city keeps water and grain.'],
    sabhyatalong: ['Build, grow and learn — each era asks for one thing.',
                   'How India’s first cities grew, era by era.'],
    /* the cards coming in, one in for one out (games spec §3.1) — each engine may say it better
       with its own `how` / `practised` */
    naksha:       ['Read what to find, then tap it on the map of India.',
                   'Where India’s states, capitals and rivers are — on the map itself.'],
    panchang:     ['Turn the year and set each festival in its month.',
                   'When festivals fall, and how one season has many names.'],
    kaalnadi:     ['Set history in order along the River of Time — tap or drag a card onto its stretch of river; on a keyboard, arrows and Enter.',
                   'Chronology — which came first, from the first cities to the Moon.'],
    akshar:       ['Hear it, then tap or drag the right block onto the slate.',
                   'Reading your family’s script: letters, vowel signs, words, look-alikes and joined letters.'],
    katha:        ['Put a tale back in order, say what happens next, and find its lesson — tap two panels to swap; on a keyboard, Space, arrows and Enter.',
                   'Reading a story closely — order, prediction, who said it, and the lesson.'],
    saga:         ['Follow Gattu and Mithu; each chapter is played as one of the games.',
                   'Bringing back what the mist made a village forget, skill by skill.']
  };

  /* THE NOTE ON A GAME THE OWNER OPENED BEFORE REVIEW (9 Oct 2026; docs/32): the host's game page
     shows it under the how-to. It lives here, in the games group, so the first screen never carries it. */
  W.IND_GAME_UNCHECKED = function (g, esc) {
    return '<details class="gf-unchecked"><summary>Not yet checked by its reviewer</summary><p>Everything in this game comes from the ' +
      'app\u2019s own sourced pages, and nothing is written from memory \u2014 but ' + esc(g.open.who || 'the person who checks what this app tells children') +
      ' has not checked it yet. The family who made this app opened it anyway. Ask a grown-up if anything seems wrong.</p></details>';
  };
})();
