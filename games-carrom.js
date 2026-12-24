/* Bizzing India — heritage game: CARROM (games spec §4.7, docs/32), played on the stage (docs/34).

   India's living-room board game, the one that comes out when the cousins visit. You play the white
   coins; Gattu plays black. The family rules, simplified honestly for a child.

   THE STRIKER IS THE GAME, and it is moved the way a real one is, with one finger:

     · slide it   sideways along your line. A slide is a slide: it can never fire.
     · pull back  from the striker and let go. The line ahead of it is the aim, and the line itself
                  fills with the power, so nothing that matters is ever under the finger. Slide back
                  onto the striker, or press Esc, and there is no shot.
     · point      tap (or drag) anywhere ahead to turn the line there first; a pull that is roughly
                  straight then keeps that aim, and sliding keeps the line on the same spot.
     On a desk the mouse points, and hold-and-release on the board shoots; the wheel turns half a
     degree. Keys: ←/→ slide, ↑/↓ aim 1° (Shift 0.25°), hold Space for power, Esc lets go.

   The line runs to the first coin it meets, with the striker's ghost there. For the first three
   matches, and whenever Gattu plays gently, it also shows where that coin goes — and rings the pocket
   when the way is clear. It is honest: the physics sends a coin along the line of centres.

   The first shot ever is shown once, by a hand, on the striker itself. There is no rules page: a foul,
   the queen and her cover are each said in one line when they happen, where they happen. A pocketed
   coin drops, then rolls into the tray at its player's side; a foul takes one back out again.

   Gattu's level (0–4) is how wide his aim wanders, from a seeded sequence, never a die: chosen on the
   start page, or "at your pace" — two results running move it one notch. He thinks for under 0.8 s.

   Heritage play (docs/32): it reports no answers and pays nothing — "played for fun".

   Physics: fixed 120 Hz steps inside RAF, circle-circle elastic collisions with positional correction
   iterated 4× per step, wall restitution, a hard speed cap and a sleep threshold. At the capped speed
   a body moves 1 board-unit per step — well under a coin radius — so nothing can tunnel through a wall
   even at full power. Every wait is on the same RAF clock with delta time; the loop stops while the
   page is hidden, and rests when nothing is moving. */

(function () {
  'use strict';

  var W = typeof window !== 'undefined' ? window : null;
  if (!W) return;
  var D = W.document || null;
  if (!D) return;

  var TAU = Math.PI * 2;

  /* ==================================================================
     STYLE — injected once, everything scoped under .car-
     ================================================================== */
  var CSS = [
    '.car-play{position:relative;z-index:0;flex:1 1 auto;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:12px;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}',
    '.car-play.side{display:grid;grid-template-columns:auto auto;grid-template-rows:auto auto;justify-content:center;align-content:center;gap:16px 24px}',
    '.car-play.side .car-board{grid-row:1/3;grid-column:1}.car-play.side .car-p{grid-column:2}',
    '.car-board{position:relative;flex:none;line-height:0}',
    '.car-canvas{display:block;border-radius:5.4%;box-shadow:0 8px 0 #3A1808;touch-action:none;cursor:crosshair;outline:none}',
    '.car-canvas:focus-visible{outline:3px solid #14161A;outline-offset:3px}',
    '.car-canvas.grab{cursor:grab}',
    '.car-canvas.held{cursor:grabbing}',

    /* a player\'s side: the face, one line of words, and the tray their coins roll into */
    '.car-p{position:relative;flex:none;box-sizing:border-box;display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:0 14px;padding:8px 16px;border-radius:24px;background:var(--soft);color:var(--gi)}',
    '.car-p.on{color:#14161A;box-shadow:0 5px 0 var(--edge)}.car-p.on[data-side="you"]{background:#48CE8B}.car-p.on[data-side="gattu"]{background:#9DB0FF}',
    '.car-face{width:var(--fc);height:var(--fc);border-radius:50%;background:#FFFDF8;display:grid;place-items:center;overflow:hidden;font:900 calc(var(--fc)*.5)/1 var(--display);color:#14161A}',
    '.car-face img{width:88%;height:88%;object-fit:contain;display:block}',
    '.car-in{min-width:0;display:grid;gap:8px}',
    '.car-say{margin:0;color:inherit;font:900 var(--fz)/1.1 var(--display);letter-spacing:-.02em;text-wrap:balance}.car-say.long{font-size:calc(var(--fz)*.8);line-height:1.15}',
    '.car-key{margin:-2px 0 0;color:inherit;font:700 15px/1.3 var(--body)}.car-key:empty,.car-play.low .car-key{display:none}',
    '.car-tray{display:flex;align-items:center;gap:calc(var(--s)*.18);margin:0;padding:0;list-style:none}',
    '.car-slot{position:relative;width:var(--s);height:var(--s);border-radius:50%;background:rgba(20,22,26,.2);flex:none}',
    '.car-slot.q{margin-left:calc(var(--s)*.22);background:none;box-shadow:inset 0 0 0 3px rgba(215,38,61,.75)}',
    '.car-slot.q.wait{background:#FFFDF8;box-shadow:0 0 0 3px #D7263D}',
    '.car-c{position:absolute;left:0;top:0;width:100%;height:100%;border-radius:50%;box-sizing:border-box}',
    '.car-c.you{background:radial-gradient(circle,#D9912B 0 13%,#FFF3D6 15% 50%,#D9912B 52% 61%,#FFF3D6 63%);box-shadow:0 0 0 1.5px #14161A,0 3px 0 1.5px #14161A}',
    '.car-c.gattu{background:radial-gradient(circle,#A79BB8 0 13%,#35303F 15% 50%,#8D829D 52% 61%,#35303F 63%);box-shadow:0 0 0 1.5px #14161A,0 3px 0 1.5px #14161A}',
    '.car-c.queen{background:radial-gradient(circle,#FFE1D6 0 13%,#E4342D 15% 50%,#FFB3A3 52% 61%,#E4342D 63%);box-shadow:0 0 0 1.5px #14161A,0 3px 0 1.5px #14161A}',
    '.car-fly{position:absolute;left:0;top:0;z-index:6;pointer-events:none;will-change:transform}',

    '.car-pop{position:absolute;left:0;top:0;z-index:5;box-sizing:border-box;max-width:84%;padding:7px 14px 8px;border-radius:15px;background:#14161A;color:#FFFDF8;font:900 18px/1.15 var(--display);letter-spacing:-.01em;text-align:center;text-wrap:balance;pointer-events:none}',
    '.car-hand{position:absolute;left:0;top:0;z-index:7;width:60px;height:60px;pointer-events:none}.car-hand svg{display:block;width:100%;height:100%}'
  ].join('\n');

  function injectCSS() {
    if (D.getElementById('car-css')) return;
    var s = D.createElement('style');
    s.id = 'car-css';
    s.appendChild(D.createTextNode(CSS));
    (D.head || D.documentElement).appendChild(s);
  }

  /* ==================================================================
     SMALL HELPERS
     ================================================================== */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function reducedMotion() { try { return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function focusSoft(el) { if (el && el.focus) { try { el.focus({ preventScroll: true }); } catch (e) {} } }
  function artSrc(id) { try { return (W.IND_ART_SRC && W.IND_ART_SRC(id)) || ''; } catch (e) { return ''; } }
  /* deterministic sequences: the wood grain, and Gattu's wobble (nothing random anywhere) */
  function rng(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  }
  function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function disc(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill(); }
  function ring(c, x, y, r, w, col) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
  var store = {
    get: function (k, d) { try { var v = W.IND_STORE && W.IND_STORE.kidGet(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { if (W.IND_STORE) W.IND_STORE.kidSet(k, JSON.stringify(v)); } catch (e) {} }
  };
  /* every sound through the family's one path; a kind it does not know falls back to one it does */
  function sfx(kind, fallback) {
    var S = W.IND_SFX; if (!S || !S.play) return;
    var k = S.KINDS && S.KINDS.indexOf(kind) >= 0 ? kind : fallback;
    if (k) S.play(k);
  }
  /* who is playing: this child, and for two players the next child of the house, or a friend */
  function people() {
    var out = [], S = {};
    try { S = (W.BI && W.BI.S) || {}; (W.BI.Store.kids() || []).forEach(function (k) { if (k.name) out.push({ name: k.name, av: k.buddy, on: !!k.active }); }); } catch (e) {}
    out.sort(function (a, b) { return (b.on ? 1 : 0) - (a.on ? 1 : 0); });
    if (!out.length) out.push({ name: S.name || 'You', av: S.buddy });
    out.push({ name: 'Friend', av: 'pt_rabbit' });
    return out.slice(0, 2);
  }
  var HAND = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M25 6c3.4 0 6 2.6 6 6v17l15 3.4c4.6 1 7.6 5.2 7 9.8l-1.7 11c-.7 4.2-4.3 7.3-8.6 7.3H30.5c-3 0-5.8-1.5-7.4-4L11.4 38.3c-1.8-2.7-1-6.3 1.7-8 2.3-1.5 5.3-1.1 7.2.8L19 12c0-3.4 2.6-6 6-6z" fill="#FFFDF8" stroke="#14161A" stroke-width="4" stroke-linejoin="round"/></svg>';

  /* ==================================================================
     BOARD CONSTANTS — the playing field is 0..100 board units square.
     ================================================================== */
  var U = 100;                    /* field size in board units             */
  var M = 6;                      /* drawn wooden frame, units each side   */
  var VIEW = U + 2 * M;
  var RC = 2.9, RS = 3.9;         /* coin and striker radii                */
  var RP = 5.2;                   /* pocket radius (drawn and captured)    */
  var PC = 5.2;                   /* pocket centre inset from each wall    */
  var POCKETS = [[PC, PC], [U - PC, PC], [PC, U - PC], [U - PC, U - PC]];
  var YOU_Y = 82, GATTU_Y = 18;   /* the two striker baselines             */
  var SXMIN = 22, SXMAX = 78;     /* striker travel along a baseline       */
  var DT = 1 / 120;               /* fixed physics step                    */
  var FR_LIN = 20, FR_EXP = 0.2;  /* friction: linear + exponential, so a  */
                                  /* coin eases to rest instead of a cliff */
  var MAXV = 120;                 /* hard speed cap: 1 unit/step           */
  var WALL_E = 0.72;
  var COIN_E = 0.9;
  var SLEEP = 1.2;                /* below this speed a body goes to rest  */
  var DEG = Math.PI / 180;
  var WOBBLE = [0.085, 0.066, 0.05, 0.038, 0.028];   /* Gattu's aim spread by level, radians */
  var TIERS = { naya: 0, saathi: 2, ustaad: 4 };
  /* one finger, in CSS px: what counts as a slide, where a pull begins, how far a full one is */
  var SLIDE = 8, PULL0 = 26, PULL = 132, KEEP = 6 * DEG;

  function captureDist(r) { return RP - r * 0.35; }

  /* A BOARD FROM THE SHOP (FIX-INDIA K4): only the wood changes. */
  var SKINS = { 'board-rosewood': ['#D9A066', '#BE824A', '#4A1B0E'], 'board-teak': ['#FBF0D8', '#EFDCB2', '#8A5526'] };

  /* ==================================================================
     THE ENGINE
     ================================================================== */
  function carrom(host, opts, done) {
    injectCSS();
    opts = opts || {};
    var ST = W.IND_STAGE.use(host, opts), set = opts.setup || {}, wood = SKINS[opts.skin || ''] || ['#F8E2B2', '#EBC98A', '#6E2F14'];
    var RM = !!opts.reduced || !!opts.calm || reducedMotion(), calm = !!opts.calm;
    var two = set.match === '2p', goal = set.match === 'full' || two ? 6 : 3;
    var mem = store.get('carrom.gattu', { lvl: 2, run: [] }), paced = !(set.gattu in TIERS), lvl = paced ? clamp(mem.lvl | 0, 0, 4) : TIERS[set.gattu];
    /* `pulled` is this gesture's own memory: a child who learnt the old power pad is shown it once too */
    var matchNo = store.get('carrom.matches', 0) | 0, coached = !!store.get('carrom.pulled', false), slid = !!store.get('carrom.slid', false);
    /* where the first coin goes: for the first three matches, and while Gattu is gentle */
    var guide = matchNo < 3 || (!two && lvl <= 1);
    var wob = rng(9001 + matchNo * 7919), who = people(), dead = false, offs = [];
    var rafId = 0, lastT = 0, acc = 0, vclock = 0, waits = [], anims = [];
    function on(t, e, f, o) { t.addEventListener(e, f, o || false); offs.push(function () { t.removeEventListener(e, f, o || false); }); }

    /* ---------------------------------------------------------- the page */
    ST.title('Carrom', two ? 'Two players' : goal === 3 ? 'First to three' : 'All six');
    function sideHTML(side) {
      var f = side === 'gattu' && !two ? artSrc('gattu') : artSrc(who[side === 'you' ? 0 : 1].av), s = '', i;
      for (i = 0; i < goal; i++) s += '<li class="car-slot"></li>';
      return '<section class="car-p" data-side="' + side + '" aria-label="' + esc(nm(side)) + '"><span class="car-face">' + (f ? '<img src="' + esc(f) + '" alt="" draggable="false">' : esc(nm(side).charAt(0))) + '</span>' +
        '<div class="car-in"><p class="car-say" role="status" aria-live="polite"></p><p class="car-key"></p><ul class="car-tray">' + s + '<li class="car-slot q"></li></ul></div></section>';
    }
    host.innerHTML = '<div class="car-play' + (two ? ' two' : '') + '">' + sideHTML('gattu') +
      '<div class="car-board"><canvas class="car-canvas" tabindex="0" role="application" aria-label="Carrom board. Slide the striker, pull it back and let go. Keys: left and right slide it, up and down aim, hold Space for power, Escape lets go."></canvas></div>' +
      sideHTML('you') + '</div>';
    var play = host.firstChild, boardEl = host.querySelector('.car-board'), canvas = host.querySelector('.car-canvas'), ctx = canvas.getContext('2d');
    var P = { you: host.querySelector('.car-p[data-side="you"]'), gattu: host.querySelector('.car-p[data-side="gattu"]') };
    var dpr = 1, size = 0, board = null, sprites = {};

    /* ------------------------------------------------------- game state
       Exposed on the host as __carState so the checks read real positions; nothing in the app reads it. */
    var st = {
      bodies: [], phase: 'aim', turn: 'you', shooter: 'you',
      sx: 50, aimA: -Math.PI / 2, set: null, target: null, charge: 0, charging: false, chargeBy: null,
      gSx: null, gT0: 0, gPlan: null,
      shotPocketed: [], queenBy: null, queenPending: false, queenCovered: null,
      rollT: 0, winner: null, pops: [], shots: 0, fired: 0, cancels: 0, mine: 0,
      lvl: lvl, goal: goal, guide: guide,
      dbg: { hole: null, ghost: null, coin: null, pow: null, fits: 0, work: [], slow: [], demo: null },
      /* a board point, in the page's own pixels */
      at: function (x, y) { var r = canvas.getBoundingClientRect(), k = r.width / VIEW; return { x: r.left + (x + M) * k, y: r.top + (y + M) * k }; }
    };
    host.__carState = st;

    function human(side) { return side === 'you' || two; }
    function other(side) { return side === 'you' ? 'gattu' : 'you'; }
    function baseY(side) { return side === 'you' ? YOU_Y : GATTU_Y; }
    function nm(side) { return side === 'gattu' && !two ? 'Gattu' : who[side === 'you' ? 0 : 1].name; }
    function colr(side) { return side === 'you' ? 'white' : 'black'; }
    /* "ahead" is up-board for white, down-board for black; the aim never points back */
    function clampAim(a, side) {
      if (side === 'you') { if (a > 0) a = a > Math.PI / 2 ? -Math.PI + 0.12 : -0.12; return clamp(a, -Math.PI + 0.12, -0.12); }
      if (a < 0) a = a < -Math.PI / 2 ? Math.PI - 0.12 : 0.12;
      return clamp(a, 0.12, Math.PI - 0.12);
    }

    /* ------------------------------------------------ one RAF clock for every wait and movement */
    function wait(ms, fn) { waits.push({ at: vclock + ms, fn: fn }); kick(); }
    function anim(ms, f, then) { if (!(ms > 0)) { f(1); if (then) then(); return; } anims.push({ t0: vclock, ms: ms, f: f, then: then }); kick(); }

    /* ------------------------------------------------ words, and whose turn it is */
    var said = { you: null, gattu: null };
    function words(side, text, key) {
      var e = P[side].querySelector('.car-say'), k = P[side].querySelector('.car-key');
      k.textContent = key || '';
      if (said[side] === text) return;
      said[side] = text; e.textContent = text; e.classList.remove('long');
      if (e.offsetHeight > parseFloat(getComputedStyle(e).fontSize) * 2.5) e.classList.add('long');
    }
    /* the one who is speaking has the solid block; the other side only says who they are */
    function tell(side, text, key) {
      words(side, text, key); words(other(side), nm(other(side)));
      P[side].classList.add('on'); P[other(side)].classList.remove('on');
    }
    function face(mood) {
      if (two) return;
      var i = P.gattu.querySelector('.car-face img'), s = artSrc(mood ? 'gattu_' + mood : 'gattu') || artSrc('gattu');
      if (i && i.getAttribute('src') !== s) i.setAttribute('src', s);
    }
    var popEl = null;
    function pop(text, x, y, ms) {
      noPop(); var e = popEl = D.createElement('div'); e.className = 'car-pop'; e.setAttribute('role', 'status'); e.textContent = text; e.style.lineHeight = ''; boardEl.appendChild(e);
      var k = size / VIEW, w = e.offsetWidth, h = e.offsetHeight, up = y > 50 ? -h - 6 * k : 6 * k, px = clamp((x + M) * k - w / 2, 4, size - w - 4), py = clamp((y + M) * k + up, 4, size - h - 4), flip = two && st.shooter === 'gattu' && !play.classList.contains('side') ? ' rotate(180deg)' : '';
      function rise(a) { e.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px) scale(' + (0.75 + 0.25 * a).toFixed(3) + ')' + flip; }
      rise(0); anim(RM ? 0 : 160, rise);
      if (ms) wait(ms, function () { if (popEl === e) noPop(); });
    }
    function noPop() { if (popEl) popEl.remove(); popEl = null; }

    /* ------------------------------------------------ the trays: what is off the board, less what is still
       on its way there — so a tray can never say more, or fewer, than the match does */
    var flying = { you: 0, gattu: 0 }, qAt = null;
    function trayOf(side) { return Math.max(0, scoreOf(side) - flying[side]); }
    function paintTrays() {
      ['you', 'gattu'].forEach(function (side) {
        var s = P[side].querySelectorAll('.car-slot'), i;
        for (i = 0; i < goal; i++) put(s[i], i < trayOf(side) ? side : '');
        put(s[goal], qAt === side ? 'queen' : ''); s[goal].classList.toggle('wait', qAt === side && st.queenPending);
      });
      function put(el, kind) { var c = el.firstChild; if ((c ? c.getAttribute('data-c') : '') !== kind) el.innerHTML = kind ? '<i class="car-c ' + kind + '" data-c="' + kind + '"></i>' : ''; }
    }
    function slotOf(side, queen, n) { var s = P[side].querySelectorAll('.car-slot'); return s[queen ? goal : clamp(n, 0, goal - 1)]; }
    /* a coin crosses from the board to a tray, or back, drawn as the same coin */
    function fly(kind, from, to, ms, then) {
      if (RM) { then(); return; }
      var o = play.getBoundingClientRect(), e = D.createElement('i'), a = box(from), b = box(to);
      e.className = 'car-c car-fly ' + kind; e.style.width = e.style.height = b.w + 'px'; play.appendChild(e);
      function box(t) { if (t.w) return t; var r = t.getBoundingClientRect(); return { x: r.left + r.width / 2 - o.left, y: r.top + r.height / 2 - o.top, w: r.width }; }
      function at(k) { var s = lerp(a.w / b.w, 1, k), u = k * k * (3 - 2 * k); e.style.transform = 'translate(' + (lerp(a.x, b.x, u) - b.w / 2).toFixed(1) + 'px,' + (lerp(a.y, b.y, u) - b.w / 2 - Math.sin(Math.PI * k) * 22).toFixed(1) + 'px) scale(' + s.toFixed(3) + ') rotate(' + (u * 360).toFixed(0) + 'deg)'; }
      at(0); anim(ms, at, function () { e.remove(); then(); });
    }
    function onBoard(x, y, r) { var o = play.getBoundingClientRect(), p = st.at(x, y); return { x: p.x - o.left, y: p.y - o.top, w: 2 * r * size / VIEW }; }

    /* ----------------------------------------------------------- the coins */
    function body(kind, owner, x, y) { return { kind: kind, owner: owner, x: x, y: y, px: x, py: y, vx: 0, vy: 0, r: RC, m: 1, dead: false }; }
    function buildCoins() {
      var bodies = [body('queen', null, 50, 50)], i, a;
      for (i = 0; i < 6; i++) {
        a = i * Math.PI / 3;
        bodies.push(body('coin', (i % 2 === 0) ? 'you' : 'gattu', 50 + 6.08 * Math.cos(a), 50 + 6.08 * Math.sin(a)));
      }
      for (i = 0; i < 6; i++) {
        a = i * Math.PI / 3 + Math.PI / 6;
        bodies.push(body('coin', (i % 2 === 0) ? 'gattu' : 'you', 50 + 12.2 * Math.cos(a), 50 + 12.2 * Math.sin(a)));
      }
      st.bodies = bodies;
    }
    function aliveCount(owner) {
      var n = 0;
      for (var i = 0; i < st.bodies.length; i++) {
        var b = st.bodies[i];
        if (b.kind === 'coin' && b.owner === owner && !b.dead) n++;
      }
      return n;
    }
    function queenBody() {
      for (var i = 0; i < st.bodies.length; i++) if (st.bodies[i].kind === 'queen') return st.bodies[i];
      return null;
    }
    function findFreeSpot() {
      function clear(x, y) {
        for (var i = 0; i < st.bodies.length; i++) {
          var b = st.bodies[i];
          if (b.dead) continue;
          var dx = b.x - x, dy = b.y - y;
          if (dx * dx + dy * dy < (b.r + RC + 0.6) * (b.r + RC + 0.6)) return false;
        }
        return true;
      }
      if (clear(50, 50)) return { x: 50, y: 50 };
      for (var ring = 1; ring < 12; ring++) {
        for (var k = 0; k < 10; k++) {
          var a = k * Math.PI / 5 + ring * 0.5;
          var x = 50 + ring * 3.2 * Math.cos(a), y = 50 + ring * 3.2 * Math.sin(a);
          if (x > 16 && x < 84 && y > 24 && y < 76 && clear(x, y)) return { x: x, y: y };
        }
      }
      return { x: 50, y: 50 };
    }
    function revive(b) {
      var p = findFreeSpot();
      b.dead = false; b.x = b.px = p.x; b.y = b.py = p.y; b.vx = 0; b.vy = 0;
    }
    function deadCoin(owner) {
      for (var i = 0; i < st.bodies.length; i++) { var b = st.bodies[i]; if (b.kind === 'coin' && b.owner === owner && b.dead) return b; }
      return null;
    }
    /* a coin comes back to the middle, out of the tray it was in */
    function comeBack(b, side) {
      var q = b.kind === 'queen', el = slotOf(side, q, trayOf(side) - 1), kind = q ? 'queen' : side;
      revive(b);
      if (!RM) b.hide = true;
      var a = el.getBoundingClientRect(), o = play.getBoundingClientRect(), from = { x: a.left + a.width / 2 - o.left, y: a.top + a.height / 2 - o.top, w: a.width };
      if (q) qAt = null;
      paintTrays();
      fly(kind, from, onBoard(b.x, b.y, b.r), 460, function () { b.hide = false; sfx('knock', 'tap'); });
    }

    /* --------------------------------------------------------- physics */
    var knockAt = -1, thudAt = -1;
    function capture(b, pk) {
      if (!RM) st.pops.push({ x0: b.x, y0: b.y, px: pk[0], py: pk[1], kind: b.kind, owner: b.owner, r: b.r, t: vclock });
      sfx('pocket', b.kind === 'queen' ? 'medal' : 'sab-build');
      b.dead = true; b.vx = 0; b.vy = 0; b.x = b.px = -999; b.y = b.py = -999;
      st.shotPocketed.push({ kind: b.kind, owner: b.owner, pk: pk });
      if (b.kind === 'striker') return;
      /* it drops, then rolls to the side it counts for: a coin to its own colour, the queen to the shooter */
      var side = b.kind === 'queen' ? st.shooter : b.owner, q = b.kind === 'queen';
      var land = function () { if (q) qAt = b.dead ? side : null; else flying[side]--; paintTrays(); if (!RM) sfx('tap', 'tap'); };
      if (!q) flying[side]++;
      if (RM) land(); else wait(170, function () { fly(q ? 'queen' : side, onBoard(pk[0], pk[1], b.r * 0.6), slotOf(side, q, scoreOf(side) - 1), 420, land); });
    }
    function physStep(dt) {
      var bs = st.bodies, i, j, b, c;
      for (i = 0; i < bs.length; i++) {
        b = bs[i];
        if (b.dead) continue;
        b.px = b.x; b.py = b.y;
        var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        if (sp > 0) {
          var ns = sp - (FR_LIN + FR_EXP * sp) * dt;
          if (ns < 0) ns = 0;
          if (ns > MAXV) ns = MAXV;
          var k = ns / sp;
          b.vx *= k; b.vy *= k;
        }
        b.x += b.vx * dt; b.y += b.vy * dt;
      }
      for (var it = 0; it < 4; it++) {
        for (i = 0; i < bs.length; i++) {
          b = bs[i];
          if (b.dead) continue;
          for (j = i + 1; j < bs.length; j++) {
            c = bs[j];
            if (c.dead) continue;
            var dx = c.x - b.x, dy = c.y - b.y;
            var rr = b.r + c.r, d2 = dx * dx + dy * dy;
            if (d2 >= rr * rr) continue;
            var d = Math.sqrt(d2) || 0.001;
            var nx = dx / d, ny = dy / d;
            var im1 = 1 / b.m, im2 = 1 / c.m, tot = im1 + im2;
            var ov = rr - d;
            b.x -= nx * ov * (im1 / tot); b.y -= ny * ov * (im1 / tot);
            c.x += nx * ov * (im2 / tot); c.y += ny * ov * (im2 / tot);
            var vn = (c.vx - b.vx) * nx + (c.vy - b.vy) * ny;
            if (vn < 0) {
              if (-vn > 14 && st.rollT - knockAt > 0.06) { knockAt = st.rollT; sfx('knock', 'tap'); }
              var imp = -(1 + COIN_E) * vn / tot;
              b.vx -= imp * im1 * nx; b.vy -= imp * im1 * ny;
              c.vx += imp * im2 * nx; c.vy += imp * im2 * ny;
            }
          }
          for (j = 0; j < POCKETS.length; j++) {
            var qx = POCKETS[j][0] - b.x, qy = POCKETS[j][1] - b.y;
            var cd = captureDist(b.r);
            if (qx * qx + qy * qy < cd * cd) { capture(b, POCKETS[j]); break; }
          }
          if (b.dead) continue;
          var hit = 0;
          if (b.x < b.r) { b.x = b.r; if (b.vx < 0) { hit = -b.vx; b.vx = -b.vx * WALL_E; } }
          if (b.x > U - b.r) { b.x = U - b.r; if (b.vx > 0) { hit = b.vx; b.vx = -b.vx * WALL_E; } }
          if (b.y < b.r) { b.y = b.r; if (b.vy < 0) { hit = -b.vy; b.vy = -b.vy * WALL_E; } }
          if (b.y > U - b.r) { b.y = U - b.r; if (b.vy > 0) { hit = b.vy; b.vy = -b.vy * WALL_E; } }
          if (hit > 18 && st.rollT - thudAt > 0.08) { thudAt = st.rollT; sfx('thud', 'tap'); }
        }
      }
      for (i = 0; i < bs.length; i++) {
        b = bs[i];
        if (b.dead) continue;
        var s2 = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        if (s2 < SLEEP) { b.vx = 0; b.vy = 0; }
        else if (s2 > MAXV) { b.vx *= MAXV / s2; b.vy *= MAXV / s2; }
      }
    }
    function anyMoving() {
      for (var i = 0; i < st.bodies.length; i++) {
        var b = st.bodies[i];
        if (!b.dead && (b.vx !== 0 || b.vy !== 0)) return true;
      }
      return false;
    }
    function settle() {
      for (var i = 0; i < st.bodies.length; i++) { var b = st.bodies[i]; b.px = b.x; b.py = b.y; }
    }
    /* ------------------------------------------------------------ turns */
    function fire(x, y, angle, speed, shooter) {
      speed = clamp(speed, 8, MAXV);
      var s = body('striker', shooter, clamp(x, RS, U - RS), y);
      s.r = RS; s.m = 1.6; s.vx = Math.cos(angle) * speed; s.vy = Math.sin(angle) * speed;
      st.bodies.push(s);
      st.shooter = shooter; st.shotPocketed = []; st.rollT = 0; knockAt = thudAt = -1;
      st.phase = 'rolling'; acc = 0;
      st.gSx = null; st.gPlan = null;
      st.charge = 0; st.charging = false; st.chargeBy = null; st.set = null; st.target = null;
      st.shots++; if (human(shooter)) { st.fired++; if (shooter === 'you') st.mine++; } else st.dbg.thinkMs = vclock - (st.dbg.think0 || vclock);
      noPop(); demoOff(); face('');
      if (human(shooter) && !coached) { coached = true; store.set('carrom.pulled', true); }
      sfx('click', 'tap');
      buzz(10);
      kick();
    }
    function playerFire() {
      if (st.phase !== 'aim' || !human(st.turn)) return;
      fire(st.sx, baseY(st.turn), st.aimA, MAXV * (0.16 + 0.84 * st.charge), st.turn);
    }
    function cancelShot() {
      if (!st.charging && !st.charge && !drag) return false;
      if (st.charging || st.charge || (drag && drag.mode === 'pull')) st.cancels++;
      st.charging = false; st.charge = 0; st.chargeBy = null; drag = null;
      canvas.classList.remove('held');
      kick();
      return true;
    }
    function scoreOf(side) { return (6 - aliveCount(side)); }

    /* what the shot did, said in one line, and whose turn it is now. A foul, a coin for the other side and
       anything about the queen is held long enough to read; a plain miss just passes the turn. */
    function resolveShot() {
      for (var i = st.bodies.length - 1; i >= 0; i--) if (st.bodies[i].kind === 'striker') st.bodies.splice(i, 1);
      settle();
      var s = st.shooter, o = other(s), own = 0, opp = 0, queenAt = null, strikerIn = false, msg = '', hold = 0, back = null, next;
      st.shotPocketed.forEach(function (p) {
        if (p.kind === 'striker') strikerIn = true;
        else if (p.kind === 'queen') queenAt = p.pk;
        else if (p.owner === s) own++;
        else opp++;
      });
      var qBack = function () { st.queenBy = null; st.queenPending = false; back = queenBody(); };
      if (strikerIn) {
        if (queenAt || (st.queenPending && st.queenBy === s)) qBack();
        var gave = deadCoin(s);
        msg = 'The striker fell in' + (gave ? ', so one ' + colr(s) + ' comes back.' : '.');
        hold = 1500; next = o; sfx('foul', 'sab-no');
        wait(RM ? 0 : 380, function () { if (gave) comeBack(gave, s); if (back) comeBack(back, s); });
      } else {
        next = own > 0 ? s : o;
        if (queenAt) {
          st.queenBy = s;
          if (own > 0) { st.queenPending = false; st.queenCovered = s; msg = 'The queen, and covered!'; }
          else {
            /* she must be covered by the very next shot, so the same player shoots again */
            st.queenPending = true; next = s; msg = human(s) ? 'The queen! Now cover her.' : 'I got the queen!';
            pop('Sink a ' + colr(s) + ' now to keep her', queenAt[0], queenAt[1]);
          }
          hold = human(s) ? 0 : 900;
        } else if (st.queenPending && st.queenBy === s) {
          if (own > 0) { st.queenPending = false; st.queenCovered = s; msg = human(s) ? 'Covered! She is yours. Shoot again.' : 'Covered! She is mine.'; }
          else { qBack(); msg = 'No ' + colr(s) + ' went in, so the queen goes back.'; hold = 1500; wait(RM ? 0 : 380, function () { comeBack(back, s); }); }
        }
        if (!msg && own > 0) msg = human(s) ? (own > 1 ? 'Two in one! Shoot again.' : 'In! Shoot again.') : own > 1 ? 'Two in one!' : 'Got one! Again.';
        if (!msg && opp > 0) { msg = 'A ' + colr(o) + ' went in. That counts for ' + (o === 'you' && !two ? 'you!' : nm(o) + '.'); hold = 1300; }
        if (own > 2) msg = own + ' in one! ' + (human(s) ? 'Shoot again.' : '');
        paintTrays();
      }
      if (!human(s) && own) face('happy');
      var w = scoreOf(s) >= goal ? s : scoreOf(o) >= goal ? o : null;
      if (w === s) msg = 'The last one is in!';
      if (msg) tell(s, msg);
      st.phase = 'show';
      if (w) { wait(RM ? 100 : 620, function () { endMatch(w); }); return; }
      if (hold) wait(hold, function () { turnTo(next, false); }); else turnTo(next, !!msg && next === s);
    }
    function turnTo(side, keep) {
      if (st.phase === 'over') return;
      st.turn = side;
      if (!human(side)) { gattuTurn(keep); return; }
      st.phase = 'aim'; st.sx = 50; st.set = null; st.target = null;
      st.aimA = side === 'you' ? -Math.PI / 2 : Math.PI / 2;
      st.charge = 0; st.charging = false;
      if (!keep) invite(side);
      if (!coached) demo();
      kick();
    }
    function invite(side) {
      var fine = false; try { fine = W.matchMedia('(pointer:fine)').matches; } catch (e) {}
      tell(side, !coached ? 'Pull back and let go' : two ? nm(side) + ', your shot' : !slid && st.fired > 0 ? 'Slide it sideways first' : 'Your shot',
        two && coached && !slid ? 'Slide it sideways first' : fine && play.classList.contains('side') && st.fired < 2 ? 'Or ← → slide, ↑ ↓ aim, hold Space' : '');
    }

    /* --------------------------------------------------------- Gattu
       His easiest honest shot (a coin with a clear-ish line to a pocket), aimed with a wobble from
       a seeded sequence — the same match plays the same way — whose width is his level. */
    function segDist(px, py, ax, ay, bx, by) {
      var vx = bx - ax, vy = by - ay, wx = px - ax, wy = py - ay;
      var L = vx * vx + vy * vy;
      var t = L ? clamp((wx * vx + wy * vy) / L, 0, 1) : 0;
      var dx = wx - t * vx, dy = wy - t * vy;
      return Math.sqrt(dx * dx + dy * dy);
    }
    function blockers(ax, ay, bx, by, skip) {
      var n = 0;
      for (var i = 0; i < st.bodies.length; i++) {
        var b = st.bodies[i];
        if (b.dead || b === skip || b.kind === 'striker') continue;
        if (segDist(b.x, b.y, ax, ay, bx, by) < b.r + RS - 0.6) n++;
      }
      return n;
    }
    function wobble(w) { return (wob() + wob() - 1) * w; }
    function planGattu() {
      var targets = [], i, j, k, b;
      for (i = 0; i < st.bodies.length; i++) {
        b = st.bodies[i];
        if (b.dead) continue;
        if (b.kind === 'coin' && b.owner === 'gattu') targets.push(b);
        else if (b.kind === 'queen' && (6 - aliveCount('gattu')) > 0) targets.push(b);
      }
      var best = null;
      for (i = 0; i < targets.length; i++) {
        var t = targets[i];
        for (j = 0; j < POCKETS.length; j++) {
          var pk = POCKETS[j];
          var cx = pk[0] - t.x, cy = pk[1] - t.y;
          var lenCP = Math.sqrt(cx * cx + cy * cy) || 0.001;
          var dCPx = cx / lenCP, dCPy = cy / lenCP;
          var gx = t.x - dCPx * (t.r + RS), gy = t.y - dCPy * (t.r + RS);
          if (gx < RS || gx > U - RS || gy < GATTU_Y + 2) continue;
          for (k = SXMIN; k <= SXMAX; k += 7) {
            var sgx = gx - k, sgy = gy - GATTU_Y;
            var lenSG = Math.sqrt(sgx * sgx + sgy * sgy);
            if (lenSG < 4) continue;
            var quality = (sgx / lenSG) * dCPx + (sgy / lenSG) * dCPy;
            if (quality < 0.3) continue;
            var blk = blockers(k, GATTU_Y, gx, gy, t) + blockers(t.x, t.y, pk[0], pk[1], t);
            var score = quality * 3 - lenSG * 0.01 - lenCP * 0.012 - blk * 1.5 - (t.kind === 'queen' ? 0.4 : 0);
            if (!best || score > best.score) {
              best = { score: score, sx: k, a: Math.atan2(sgy, sgx), v: clamp(34 + lenSG * 0.55 + lenCP * 0.9, 42, 108) };
            }
          }
        }
      }
      var w = WOBBLE[lvl];
      if (best) {
        best.a += wobble(w);
        best.v = clamp(best.v + wobble(12), 40, 110);
        return best;
      }
      var near = null, nd = 1e9;
      for (i = 0; i < st.bodies.length; i++) {
        b = st.bodies[i];
        if (b.dead || b.kind === 'striker') continue;
        if (b.kind === 'coin' && b.owner !== 'gattu') continue;
        var dd = (b.y - GATTU_Y) * (b.y - GATTU_Y) + (b.x - 50) * (b.x - 50);
        if (dd < nd) { nd = dd; near = b; }
      }
      var tx = near ? near.x : 50, ty = near ? near.y : 50;
      var fx = clamp(tx, SXMIN, SXMAX);
      return { sx: fx, a: Math.atan2(ty - GATTU_Y, tx - fx) + wobble(w * 1.6), v: 70 };
    }
    /* he decides at once (cheap, and nothing is laid out), thinks visibly for under 0.8 s, slides,
       and shoots — all on the RAF clock */
    function gattuTurn(keep) {
      st.phase = 'think';
      st.dbg.think0 = vclock;
      var plan = planGattu();
      if (!keep) tell('gattu', 'Hmm…');
      face('think');
      /* both beats are set from the moment he starts, so a slow frame can late one, not both */
      wait(RM ? 200 : 300, function () {
        if (st.phase !== 'think') return;
        st.gPlan = plan; st.gSx = plan.sx; st.gT0 = vclock;
      });
      wait(RM ? 400 : 720, function () {
        if (st.phase !== 'think') return;
        fire(plan.sx, GATTU_Y, plan.a, plan.v, 'gattu');
      });
    }

    /* ------------------------------------------------------- the end */
    function endMatch(winner) {
      if (st.phase === 'over') return;
      st.winner = winner; st.phase = 'over'; st.turn = winner;
      var next = '';
      if (!two) {
        /* two results in a row move his wobble one notch, then the count starts again */
        if (paced) {
          var r = winner === 'you' ? 'win' : 'loss', run = (mem.run || []).concat([r]).slice(-2), l = mem.lvl | 0;
          if (run.length === 2 && run[0] === run[1]) { l = clamp(l + (r === 'win' ? 1 : -1), 0, WOBBLE.length - 1); run = []; }
          if (l !== (mem.lvl | 0)) next = l > (mem.lvl | 0) ? 'Steadier' : 'Gentler';
          mem = { lvl: l, run: run };
          store.set('carrom.gattu', mem);
        }
        face(winner === 'you' ? 'wow' : 'happy');
      }
      store.set('carrom.matches', matchNo + 1);
      noPop();
      tell(winner, winner === 'gattu' && !two ? 'Mine are all in!' : two ? nm(winner) + ' did it!' : 'You did it!');
      /* the winner's coins hop in their tray, one after another */
      var s = P[winner].querySelectorAll('.car-slot .car-c');
      for (var i = 0; i < s.length; i++) (function (e, i) { wait(90 * i, function () { anim(RM ? 0 : 320, function (k) { e.style.transform = 'translateY(' + (-14 * Math.sin(Math.PI * k)).toFixed(1) + 'px)'; }); }); })(s[i], i);
      if (!RM) sfx('home', 'win');
      wait(RM ? 400 : 1500, function () { finish(winner, next); });
    }
    function finish(winner, next) {
      var a = Math.min(goal, scoreOf('you')), b = Math.min(goal, scoreOf('gattu')), q = st.queenCovered, facts = [
        { n: a, t: two ? nm('you') + '’s white' + (a === 1 ? '' : 's') : a === 1 ? 'white in' : 'whites in' },
        { n: b, t: nm('gattu') + '’s black' + (b === 1 ? '' : 's') }];
      if (q) facts.push({ n: 'Queen', t: q === 'you' && !two ? 'kept by you' : 'kept by ' + nm(q) });
      facts.push(two ? { n: st.shots, t: 'shots' } : { n: st.mine, t: st.mine === 1 ? 'shot' : 'shots' });
      if (next) facts.push({ n: next, t: 'is how Gattu aims next' });
      kill();
      if (typeof done === 'function') done({ win: two || winner === 'you', asked: 0, firstTryRight: 0, facts: facts,
        head: (winner === 'you' && !two ? 'You' : nm(winner)) + ' got there first' + (two || winner === 'you' ? '!' : '') });
    }

    /* ==================================================================
       RENDERING
       ================================================================== */
    /* The stage says how much room there is; it asks again on resize and never during play. */
    function layout(r) {
      if (ST.busy()) return;
      var w = r.w + (r.w < 620 ? 16 : 0), h = r.h - 10, side = w > h * 1.12, pw, ph, s;
      if (side) { s = Math.min(h, w - 320); pw = Math.min(400, w - s - 24); ph = (s - 16) / 2; }
      else { s = Math.min(w, h - 2 * 86 - 24); pw = Math.min(w, s + 40); ph = Math.min(150, (h - s - 24) / 2); }
      s = Math.floor(Math.max(180, s));
      play.classList.toggle('side', side); play.classList.toggle('low', !side && ph <= 118);
      var fc = side ? Math.min(104, ph * 0.4) : Math.min(pw > 600 ? 100 : 72, ph - 26), fz = side ? (ph > 200 ? 32 : 22) : pw > 600 && ph > 118 ? 34 : ph > 118 ? 25 : 19;
      var room = pw - fc - 46, n = goal + 1, slot = Math.floor(Math.min((side && ph > 200) || (pw > 600 && ph > 118) ? 46 : 34, ph * 0.33, room / (n + n * 0.18 + 0.22)));
      play.style.setProperty('--fc', Math.round(fc) + 'px'); play.style.setProperty('--fz', fz + 'px'); play.style.setProperty('--s', slot + 'px');
      ['you', 'gattu'].forEach(function (k) { P[k].style.width = Math.floor(pw) + 'px'; P[k].style.height = Math.floor(ph) + 'px'; });
      if (two) P.gattu.style.transform = side ? '' : 'rotate(180deg)';          /* they sit across the board */
      var d = Math.min(3, W.devicePixelRatio || 1);
      if (s === size && d === dpr && board) return;
      size = s; dpr = d;
      canvas.style.width = canvas.style.height = s + 'px';
      canvas.width = canvas.height = Math.round(s * dpr);
      buildBoard(); buildSprites();
      st.dbg.fits++;
      kick();
    }
    function units(c) { var k = canvas.width / VIEW; c.setTransform(k, 0, 0, k, k * M, k * M); }

    function buildBoard() {
      board = D.createElement('canvas');
      board.width = canvas.width; board.height = canvas.height;
      var c = board.getContext('2d'), r = rng(20260816), i, k, g, RED = '#B3261E', INK = '#2A1206';
      units(c);

      /* ---- the frame: dark, polished, with the light along its top edge ---- */
      rrect(c, -M, -M, VIEW, VIEW, 6); c.fillStyle = wood[2]; c.fill();
      c.save(); c.clip();
      for (i = 0; i < 40; i++) {
        var y = -M + r() * M * 0.9 + (r() < 0.5 ? U + M : 0), x = -M + r() * M * 0.9 + (r() < 0.5 ? U + M : 0);
        c.strokeStyle = i % 3 ? 'rgba(20,6,0,' + (0.1 + r() * 0.12).toFixed(3) + ')' : 'rgba(255,190,130,' + (0.05 + r() * 0.08).toFixed(3) + ')';
        c.lineWidth = 0.25 + r() * 0.5;
        c.beginPath(); if (i % 2) { c.moveTo(-M, y); c.bezierCurveTo(20, y + r() - 0.5, 70, y + r() - 0.5, U + M, y); } else { c.moveTo(x, -M); c.bezierCurveTo(x + r() - 0.5, 20, x + r() - 0.5, 70, x, U + M); }
        c.stroke();
      }
      c.restore();
      rrect(c, -M + 0.7, -M + 0.7, VIEW - 1.4, VIEW - 1.4, 5.4); c.lineWidth = 0.7; g = c.createLinearGradient(0, -M, 0, U + M);
      g.addColorStop(0, 'rgba(255,214,164,.6)'); g.addColorStop(0.25, 'rgba(255,214,164,.12)'); g.addColorStop(1, 'rgba(0,0,0,.3)'); c.strokeStyle = g; c.stroke();
      rrect(c, -1.5, -1.5, U + 3, U + 3, 2); c.fillStyle = '#2E0F04'; c.fill();

      /* ---- the field: pale ply, a little grain, a long soft sheen ---- */
      c.save();
      rrect(c, 0, 0, U, U, 1); c.clip();
      g = c.createLinearGradient(0, 0, U, U); g.addColorStop(0, wood[0]); g.addColorStop(1, wood[1]); c.fillStyle = g; c.fillRect(0, 0, U, U);
      for (i = 0; i < 34; i++) {
        x = r() * U; c.beginPath(); c.moveTo(x, -2); c.bezierCurveTo(x + (r() - 0.5) * 5, 30, x + (r() - 0.5) * 5, 70, x + (r() - 0.5) * 3, U + 2);
        c.strokeStyle = 'rgba(140,82,24,' + (0.05 + r() * 0.07).toFixed(3) + ')'; c.lineWidth = 0.25 + r() * 0.6; c.stroke();
      }
      c.save(); c.rotate(-0.42); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(-40, 34, 170, 15); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(-40, 53, 170, 5); c.restore();
      /* the frame stands above the field, so it throws a shadow on it */
      g = c.createLinearGradient(0, 0, 0, 3.4); g.addColorStop(0, 'rgba(50,20,0,.42)'); g.addColorStop(1, 'rgba(50,20,0,0)'); c.fillStyle = g; c.fillRect(0, 0, U, 4);
      g = c.createLinearGradient(0, 0, 2.4, 0); g.addColorStop(0, 'rgba(50,20,0,.28)'); g.addColorStop(1, 'rgba(50,20,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 3, U);
      c.restore();

      /* ---- the lines: a pair on each side with a red dot at each end; an arrow at each pocket ---- */
      for (k = 0; k < 4; k++) {
        c.save(); c.translate(50, 50); c.rotate(k * Math.PI / 2); c.translate(-50, -50);
        c.strokeStyle = INK; c.lineCap = 'round';
        c.lineWidth = 0.4; c.beginPath(); c.moveTo(SXMIN, YOU_Y - 2.3); c.lineTo(SXMAX, YOU_Y - 2.3); c.stroke();
        c.lineWidth = 0.9; c.beginPath(); c.moveTo(SXMIN, YOU_Y + 2.3); c.lineTo(SXMAX, YOU_Y + 2.3); c.stroke();
        [SXMIN, SXMAX].forEach(function (ex) { disc(c, ex, YOU_Y, 2.35, RED); ring(c, ex, YOU_Y, 2.35, 0.45, INK); });
        c.strokeStyle = INK; c.lineWidth = 0.45; c.beginPath(); c.moveTo(27, 27); c.lineTo(14.2, 14.2); c.moveTo(14.2, 14.2); c.lineTo(17.6, 14.9); c.moveTo(14.2, 14.2); c.lineTo(14.9, 17.6); c.stroke();
        c.beginPath(); c.arc(29.2, 29.2, 3.2, Math.PI * 0.75 + 0.7, Math.PI * 0.75 + TAU - 0.7 + Math.PI); c.stroke();
        c.restore();
      }
      /* ---- the middle: two rings and an eight-petal flower ---- */
      ring(c, 50, 50, 16.4, 0.9, INK); ring(c, 50, 50, 15.1, 0.35, INK);
      c.save(); c.translate(50, 50);
      for (i = 0; i < 16; i++) { c.save(); c.rotate(i * Math.PI / 8); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(6.4, i % 2 ? 2 : 2.9, i % 2 ? 11.6 : 14.2, 0); c.quadraticCurveTo(6.4, i % 2 ? -2 : -2.9, 0, 0); c.fillStyle = i % 2 ? INK : RED; c.globalAlpha = i % 2 ? 0.55 : 0.9; c.fill(); c.restore(); }
      c.restore();
      disc(c, 50, 50, 3.6, wood[0]); ring(c, 50, 50, 3.6, 0.5, INK);

      /* ---- the pockets: real holes. The wall shows on the far side, then it is dark ---- */
      POCKETS.forEach(function (p) {
        disc(c, p[0], p[1], RP + 0.95, '#C58A45'); ring(c, p[0], p[1], RP + 0.95, 0.35, INK);
        c.save(); c.beginPath(); c.arc(p[0], p[1], RP, 0, TAU); c.clip();
        c.fillStyle = '#6B3A18'; c.fillRect(p[0] - RP, p[1] - RP, 2 * RP, 2 * RP);
        disc(c, p[0], p[1] + 1.7, RP + 0.1, '#1A0A03'); disc(c, p[0], p[1] + 3, RP - 0.5, '#080301');
        c.restore();
      });
    }

    /* each piece is drawn once, at this size, and stamped after that */
    var LOOK = {
      you: ['#FFF3D6', '#B98C4A', '#D9912B'], gattu: ['#35303F', '#0F0C15', '#8D829D'],
      queen: ['#E4342D', '#8A120E', '#FFB3A3'], striker: ['#FFFDF8', '#93A0C8', '#3E74F0']
    };
    function buildSprites() {
      var k = canvas.width / VIEW;
      sprites = {};
      Object.keys(LOOK).forEach(function (kind) {
        var c0 = D.createElement('canvas'), c, L = LOOK[kind], r = kind === 'striker' ? RS : RC, w = r * 3.4;
        c0.width = c0.height = Math.ceil(w * k); c = c0.getContext('2d'); c.setTransform(k, 0, 0, k, k * w / 2, k * w / 2);
        /* the shadow on the wood */
        var g = c.createRadialGradient(r * 0.16, r * 0.48, r * 0.55, r * 0.16, r * 0.48, r * 1.22); g.addColorStop(0, 'rgba(50,20,0,.5)'); g.addColorStop(1, 'rgba(50,20,0,0)'); disc(c, r * 0.16, r * 0.48, r * 1.22, g);
        /* its thickness, then its face, then the turned rings */
        disc(c, 0, r * 0.2, r, '#14161A'); disc(c, 0, r * 0.16, r * 0.93, L[1]); disc(c, 0, 0, r, '#14161A'); disc(c, 0, 0, r * 0.9, L[0]);
        ring(c, 0, 0, r * 0.6, r * 0.13, L[2]); disc(c, 0, 0, r * 0.2, L[2]);
        if (kind === 'striker') { ring(c, 0, 0, r * 0.4, r * 0.05, L[2]); for (var i = 0; i < 8; i++) disc(c, Math.cos(i * TAU / 8) * r * 0.75, Math.sin(i * TAU / 8) * r * 0.75, r * 0.055, L[2]); }
        c.beginPath(); c.arc(0, 0, r * 0.76, -2.7, -1.5); c.lineWidth = r * 0.1; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,' + (kind === 'gattu' ? 0.34 : 0.85) + ')'; c.stroke();
        c0.w = w; sprites[kind] = c0;
      });
    }
    function stamp(kind, x, y, scale, alpha) {
      var s = sprites[kind], w = s.w * (scale || 1);
      if (alpha != null) ctx.globalAlpha = alpha;
      ctx.drawImage(s, x - w / 2, y - w / 2, w, w);
      if (alpha != null) ctx.globalAlpha = 1;
    }
    function kindOf(b) { return b.kind === 'coin' ? b.owner : b.kind; }

    function rayLimit(x, y, dx, dy, max) {
      var t = max;
      if (dx > 0.0001) t = Math.min(t, (U - RS - x) / dx);
      if (dx < -0.0001) t = Math.min(t, (RS - x) / dx);
      if (dy > 0.0001) t = Math.min(t, (U - RS - y) / dy);
      if (dy < -0.0001) t = Math.min(t, (RS - y) / dy);
      return Math.max(0, t);
    }
    /* the aim's first contact: the nearest piece the striker's path meets, where the striker is
       then (the ghost), and which way that piece goes */
    function firstContact(x, y, a) {
      var dx = Math.cos(a), dy = Math.sin(a), best = null;
      for (var i = 0; i < st.bodies.length; i++) {
        var b = st.bodies[i];
        if (b.dead || b.kind === 'striker') continue;
        var R = RS + b.r, ox = b.x - x, oy = b.y - y, t = ox * dx + oy * dy;
        if (t <= 0) continue;
        var d2 = ox * ox + oy * oy - t * t;
        if (d2 >= R * R) continue;
        var th = t - Math.sqrt(R * R - d2);
        if (!best || th < best.t) best = { t: th, b: b };
      }
      var wall = rayLimit(x, y, dx, dy, 200);
      if (!best || best.t > wall) return { t: wall, b: null, gx: x + dx * wall, gy: y + dy * wall };
      var gx = x + dx * best.t, gy = y + dy * best.t;
      var cx = best.b.x - gx, cy = best.b.y - gy, cl = Math.sqrt(cx * cx + cy * cy) || 1;
      return { t: best.t, b: best.b, gx: gx, gy: gy, ax: cx / cl, ay: cy / cl };
    }
    /* is the way clear for this coin, from where it is to a pocket it is heading for? */
    function dropsIn(b, ax, ay) {
      for (var j = 0; j < POCKETS.length; j++) {
        var dx = POCKETS[j][0] - b.x, dy = POCKETS[j][1] - b.y, t = dx * ax + dy * ay;
        if (t <= 0 || Math.abs(dx * ay - dy * ax) > captureDist(b.r) * 0.8) continue;
        for (var i = 0; i < st.bodies.length; i++) {
          var o = st.bodies[i]; if (o === b || o.dead || o.kind === 'striker') continue;
          if (segDist(o.x, o.y, b.x, b.y, POCKETS[j][0], POCKETS[j][1]) < o.r + b.r - 0.1) return null;
        }
        return j;
      }
      return null;
    }
    function upp() { return VIEW / (size || 1); }   /* board units per CSS px */

    function draw(alpha) {
      var i, b, x, y;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(board, 0, 0);
      units(ctx);

      st.pops = st.pops.filter(function (p) {
        var k = (vclock - p.t) / 300; if (k >= 1) return false;
        /* over the lip, then down: it shrinks into the dark */
        var e = Math.min(1, k * 1.9), d = Math.max(0, (k - 0.35) / 0.65);
        ctx.save(); ctx.beginPath(); ctx.arc(p.px, p.py, k > 0.4 ? RP : 40, 0, TAU); ctx.clip();
        stamp(p.kind === 'coin' ? p.owner : p.kind, lerp(p.x0, p.px, e), lerp(p.y0, p.py, e) + d * 1.6, 1 - 0.45 * d, 1 - d * d);
        ctx.restore(); return true;
      });
      for (i = 0; i < st.bodies.length; i++) {
        b = st.bodies[i];
        if (b.dead || b.hide) continue;
        stamp(kindOf(b), b.px + (b.x - b.px) * alpha, b.py + (b.y - b.py) * alpha);
      }
      if (st.phase === 'think' && st.gPlan) {
        var t = RM ? 1 : Math.min(1, (vclock - st.gT0) / 260), u = 1 - Math.pow(1 - t, 3);
        x = lerp(50, st.gPlan.sx, u); stamp('striker', x, GATTU_Y);
        if (t >= 1) { var c = firstContact(x, GATTU_Y, st.gPlan.a); dots(x + Math.cos(st.gPlan.a) * (RS + 1.6), GATTU_Y + Math.sin(st.gPlan.a) * (RS + 1.6), c.gx, c.gy, 0.45); }
      } else if (st.phase === 'think') stamp('striker', 50, GATTU_Y);

      st.dbg.hole = st.dbg.ghost = st.dbg.coin = st.dbg.pow = null;
      if (st.phase === 'aim' && human(st.turn)) drawAim();
    }
    function dots(x0, y0, x1, y1, a) {
      var dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy), n = Math.floor(L / 2.9), i;
      ctx.globalAlpha = a || 1;
      for (i = 0; i <= n; i++) disc(ctx, x0 + dx * i * 2.9 / (L || 1), y0 + dy * i * 2.9 / (L || 1), 0.62, '#14161A');
      ctx.globalAlpha = 1;
    }
    function thick(x0, y0, x1, y1, w, col) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(); }
    function drawAim() {
      var by = baseY(st.turn), ca = Math.cos(st.aimA), sa = Math.sin(st.aimA), fc = firstContact(st.sx, by, st.aimA), pw = st.dbg.demo != null ? st.dbg.demo : st.charge, held = drag && drag.mode === 'pull', idle = !drag && !st.charging;
      /* a pad to put a finger on */
      disc(ctx, st.sx, by, Math.max(RS + 1.4, 25 * upp()), held && drag.cancel ? 'rgba(255,253,248,.85)' : 'rgba(255,253,248,.5)');
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      /* the finger never covers the line: a hole is cut round an aiming touch */
      if (drag && drag.mode === 'aim' && drag.touch) {
        var hr = 30 * upp();
        st.dbg.hole = { x: drag.bx, y: drag.by, r: hr, px: 30 };
        ctx.beginPath(); ctx.rect(-M, -M, VIEW, VIEW); ctx.arc(drag.bx, drag.by, hr, 0, TAU, true); ctx.clip('evenodd');
      }
      var x0 = st.sx + ca * (RS + 1.4), y0 = by + sa * (RS + 1.4), x1 = fc.gx - ca * (RS + 0.6), y1 = fc.gy - sa * (RS + 0.6), L = Math.max(0, (x1 - x0) * ca + (y1 - y0) * sa);
      if (L > 0) dots(x0 + ca * 1.2, y0 + sa * 1.2, x1, y1);
      /* the striker's ghost, where it meets the first coin */
      disc(ctx, fc.gx, fc.gy, RS * 0.92, 'rgba(62,116,240,.38)'); ring(ctx, fc.gx, fc.gy, RS * 0.92, 0.55, '#14161A');
      st.dbg.ghost = { x: fc.gx, y: fc.gy, hit: !!fc.b };
      if (fc.b && guide) {
        /* where that coin goes, and the pocket when the way is clear */
        var j = dropsIn(fc.b, fc.ax, fc.ay), len = 15, ex, ey, a = Math.atan2(fc.ay, fc.ax), g = '#0B7A3B';
        if (j != null) { len = Math.sqrt(Math.pow(POCKETS[j][0] - fc.b.x, 2) + Math.pow(POCKETS[j][1] - fc.b.y, 2)) - RP * 0.5; ring(ctx, POCKETS[j][0], POCKETS[j][1], RP + 1, 1.5, '#48CE8B'); }
        ex = fc.b.x + fc.ax * len; ey = fc.b.y + fc.ay * len;
        thick(fc.b.x + fc.ax * (RC + 1), fc.b.y + fc.ay * (RC + 1), ex, ey, 1.9, '#FFFDF8'); thick(ex, ey, ex - Math.cos(a - 0.55) * 3, ey - Math.sin(a - 0.55) * 3, 1.9, '#FFFDF8'); thick(ex, ey, ex - Math.cos(a + 0.55) * 3, ey - Math.sin(a + 0.55) * 3, 1.9, '#FFFDF8');
        thick(fc.b.x + fc.ax * (RC + 1), fc.b.y + fc.ay * (RC + 1), ex, ey, 1, g); thick(ex, ey, ex - Math.cos(a - 0.55) * 3, ey - Math.sin(a - 0.55) * 3, 1, g); thick(ex, ey, ex - Math.cos(a + 0.55) * 3, ey - Math.sin(a + 0.55) * 3, 1, g);
        st.dbg.coin = { x: ex, y: ey, pocket: j };
      }
      /* the power, on the line itself: it fills from the striker to the coin */
      if (pw > 0 && L > 0) {
        var px = x0 + ca * L * pw, py = y0 + sa * L * pw, w = 2.2 + 1.6 * pw;
        thick(x0, y0, px, py, w + 1.3, '#14161A'); thick(x0, y0, px, py, w, pw > 0.72 ? '#FF4B3E' : pw > 0.38 ? '#FF9F2E' : '#FFC233');
        st.dbg.pow = { x0: x0, y0: y0, x1: px, y1: py };
      }
      ctx.restore();
      /* the striker: the two ways it slides, and how far it is drawn back */
      var k = held || pw ? 1 : 0;
      if (pw > 0) { ctx.save(); ctx.lineCap = 'round'; for (var i = 1; i <= 3; i++) if (pw > i * 0.3 - 0.25) { var d = RS + 1.2 + i * 2.3 * (0.5 + 0.5 * pw); ctx.beginPath(); ctx.arc(st.sx, by, d, st.aimA + Math.PI - 0.55, st.aimA + Math.PI + 0.55); ctx.lineWidth = 0.9; ctx.strokeStyle = '#14161A'; ctx.stroke(); } ctx.restore(); }
      if (!k && idle) {
        ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = 1.1; ctx.strokeStyle = '#14161A';
        var ex2 = Math.max(RS + 1.4, 25 * upp()) + 2;
        if (st.sx > SXMIN + 0.5) { ctx.beginPath(); ctx.moveTo(st.sx - ex2 + 1.4, by - 1.8); ctx.lineTo(st.sx - ex2, by); ctx.lineTo(st.sx - ex2 + 1.4, by + 1.8); ctx.stroke(); }
        if (st.sx < SXMAX - 0.5) { ctx.beginPath(); ctx.moveTo(st.sx + ex2 - 1.4, by - 1.8); ctx.lineTo(st.sx + ex2, by); ctx.lineTo(st.sx + ex2 - 1.4, by + 1.8); ctx.stroke(); }
        ctx.restore();
      }
      /* drawn back a little with the pull, as a finger would draw it */
      stamp('striker', st.sx - ca * pw * 2.2, by - sa * pw * 2.2);
    }

    /* ------------------------------------------------ the first shot ever, shown on the striker */
    var demoEl = null, demoN = 0;
    function demo() {
      if (coached || demoEl || dead) return;
      demoEl = D.createElement('div'); demoEl.className = 'car-hand'; demoEl.innerHTML = HAND; play.appendChild(demoEl);
      var self = demoEl, back = Math.min(74, size * 0.17);
      function at(k, o) {
        var p = onBoard(st.sx, baseY(st.turn), 0), dir = st.turn === 'you' ? 1 : -1;
        self.style.transform = 'translate(' + (p.x - 24).toFixed(1) + 'px,' + (p.y - 8 + dir * back * k).toFixed(1) + 'px)' + (dir < 0 ? ' rotate(180deg)' : ''); self.style.opacity = o;
        st.dbg.demo = o > 0 ? k * 0.8 : 0;
      }
      if (RM) { at(1, 1); return; }                    /* still: the hand already drawn back, the line filled */
      (function once() {
        if (demoEl !== self) return;
        demoN++;
        anim(1500, function (k) { if (demoEl !== self) return; var e = clamp((k - 0.22) / 0.5, 0, 1); e = e * e * (3 - 2 * e); at(k > 0.86 ? 0 : e, k < 0.14 ? k / 0.14 : k > 0.86 ? 0 : 1); }, function () { if (demoEl === self) wait(demoN % 2 ? 420 : 5000, function () { if (demoN < 8) once(); }); });
      })();
    }
    function demoOff() { if (demoEl) demoEl.remove(); demoEl = null; st.dbg.demo = null; }

    /* ---------------------------------------------------------- the loop: it rests when nothing moves */
    function busy() { return waits.length || anims.length || st.charging || st.pops.length || st.phase === 'rolling' || st.phase === 'think'; }
    function loop(ts) {
      rafId = 0;
      if (dead) return;
      if (!host.isConnected) { kill(); return; }
      var w0 = W.performance.now(), ph0 = st.phase, dt = lastT ? Math.min(0.1, (ts - lastT) / 1000) : 1 / 60;
      lastT = ts;
      vclock += dt * 1000;
      anims.slice().forEach(function (a) { if (dead || a.over) return; var k = Math.min(1, (vclock - a.t0) / a.ms); a.f(k); if (k >= 1) { a.over = true; anims.splice(anims.indexOf(a), 1); if (a.then) a.then(); } });
      for (var i = 0; i < waits.length;) { if (waits[i].at <= vclock) { var w = waits.splice(i, 1)[0]; w.fn(); if (dead) return; } else i++; }
      if (st.charging && st.phase === 'aim' && human(st.turn)) { var c0 = st.charge; st.charge = Math.min(1, st.charge + dt * 0.8); tick(c0, st.charge); }
      if (st.phase === 'rolling') {
        acc += dt;
        var guard = 0;
        while (acc >= DT && guard < 12) { physStep(DT); acc -= DT; st.rollT += DT; guard++; }
        if (guard >= 12) acc = 0;
        if (st.rollT > 9) for (var k = 0; k < st.bodies.length; k++) { st.bodies[k].vx = 0; st.bodies[k].vy = 0; }
        if (!anyMoving()) { acc = 0; resolveShot(); }
      }
      if (dead) return;
      draw(st.phase === 'rolling' ? clamp(acc / DT, 0, 1) : 1);
      /* what this frame cost the engine — read by tools/check-carrom.js (CR4), never shown */
      var wk = W.performance.now() - w0;
      st.dbg.work.push(wk); if (st.dbg.work.length > 4000) st.dbg.work.shift();
      if (wk > 12) st.dbg.slow.push([Math.round(wk), ph0 + '>' + st.phase]);
      if (busy()) kick(); else lastT = 0;
    }
    function kick() { if (!rafId && !dead && !D.hidden && board) rafId = W.requestAnimationFrame(loop); }
    on(D, 'visibilitychange', function () { if (D.hidden) { if (rafId) W.cancelAnimationFrame(rafId); rafId = 0; lastT = 0; cancelShot(); } else kick(); });
    function buzz(ms) { if (calm || !W.navigator || !W.navigator.vibrate) return; try { W.navigator.vibrate(ms); } catch (e) {} }
    /* a light haptic tick each quarter of power, where the device allows it */
    function tick(a, b2) { if (Math.floor(a * 4) !== Math.floor(b2 * 4)) buzz(6); }

    /* ==================================================================
       INPUT — one gesture, one job
       ================================================================== */
    var cRect = null, drag = null;     /* the board's place, measured once per gesture */
    function toBoard(e) { return { x: (e.clientX - cRect.left) / cRect.width * VIEW - M, y: (e.clientY - cRect.top) / cRect.height * VIEW - M }; }
    function aimable() { return !dead && st.phase === 'aim' && human(st.turn) && !ST.busy(); }
    function onStriker(p) {
      var dx = p.x - st.sx, dy = p.y - baseY(st.turn), hit = Math.max(RS * 1.5, 30 * upp());
      return dx * dx + dy * dy <= hit * hit;
    }
    function behindLine(p) { var by = baseY(st.turn); return st.turn === 'you' ? p.y > by - RS * 0.6 : p.y < by + RS * 0.6; }
    function aimAt(p, keep) {
      var by = baseY(st.turn), dx = p.x - st.sx, dy = p.y - by;
      if (dx * dx + dy * dy < 4) return;
      st.aimA = clampAim(Math.atan2(dy, dx), st.turn);
      if (keep) { st.target = { x: p.x, y: p.y }; st.set = st.aimA; }
      kick();
    }
    function place(x) {
      var nx = clamp(x, SXMIN, SXMAX);
      if (Math.abs(nx - st.sx) > 0.01) {
        st.sx = nx; if (st.target) aimAt(st.target, true);              /* the line stays on the spot you chose */
        if (!slid) { slid = true; store.set('carrom.slid', true); }
        kick();
      }
    }
    function turnAim(d) { st.aimA = clampAim(st.aimA + d * DEG, st.turn); st.set = st.aimA; st.target = null; demoOff(); kick(); }

    on(canvas, 'pointerdown', function (e) {
      focusSoft(canvas);
      if (!aimable() || drag) return;
      cRect = canvas.getBoundingClientRect(); demoOff();
      var p = toBoard(e), touch = e.pointerType !== 'mouse', hit = onStriker(p);
      e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      if (hit) drag = { mode: 'hold', id: e.pointerId, x: e.clientX, y: e.clientY, dx: st.sx - p.x };
      else if (behindLine(p)) { drag = { mode: 'place', id: e.pointerId, dx: 0 }; place(p.x); }
      else if (!touch) {
        /* desktop: the mouse already points; hold and release here to shoot */
        aimAt(p); drag = { mode: 'mouse', id: e.pointerId };
        st.charging = true; st.chargeBy = 'mouse'; st.charge = 0;
      } else { drag = { mode: 'aim', id: e.pointerId, touch: true, bx: p.x, by: p.y }; aimAt(p, true); }
      canvas.classList.toggle('held', hit);
      kick();
    });
    on(canvas, 'pointermove', function (e) {
      if (!drag) {
        /* point-to-aim: a mouse hovering ahead of the striker turns the aim to it */
        if (e.pointerType === 'mouse' && aimable() && !st.charging) {
          cRect = canvas.getBoundingClientRect();
          var q = toBoard(e), near = onStriker(q) || behindLine(q);
          canvas.classList.toggle('grab', near);
          if (!near) { demoOff(); aimAt(q); }
        }
        return;
      }
      if (e.pointerId !== drag.id || st.phase !== 'aim') return;
      var p = toBoard(e), dir = st.turn === 'you' ? 1 : -1;
      if (drag.mode === 'hold') {
        /* the first clear movement decides what this gesture is, and it stays that */
        var dx = Math.abs(e.clientX - drag.x), back = (e.clientY - drag.y) * dir;
        if (dx > SLIDE && dx >= back) drag.mode = 'place';
        else if (back > PULL0 - 4) { drag.mode = 'pull'; drag.far = Math.max(46, Math.min(PULL, (dir > 0 ? W.innerHeight - st.at(0, YOU_Y).y : st.at(0, GATTU_Y).y) - PULL0 - 12)); }
      }
      if (drag.mode === 'place') place(p.x + drag.dx);
      else if (drag.mode === 'aim') { drag.bx = p.x; drag.by = p.y; aimAt(p, true); }
      else if (drag.mode === 'pull') {
        var c = st.at(st.sx, baseY(st.turn)), vx = c.x - e.clientX, vy = c.y - e.clientY, len = Math.sqrt(vx * vx + vy * vy), c0 = st.charge;
        drag.cancel = -vy * dir < PULL0 * 0.7;                       /* back on the striker: no shot */
        if (!drag.cancel) {
          var a = clampAim(Math.atan2(vy, vx), st.turn), d = st.set == null ? 0 : a - st.set;
          /* an aim chosen by a tap is kept by a pull that is roughly straight */
          st.aimA = st.set == null ? a : Math.abs(d) <= KEEP ? st.set : clampAim(a - (d > 0 ? KEEP : -KEEP), st.turn);
        }
        st.charge = drag.cancel ? 0 : clamp((len - PULL0) / drag.far, 0.02, 1);
        tick(c0, st.charge);
      }
      kick();
    });
    function up(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var was = drag, r = cRect, ok = e.type === 'pointerup';
      canvas.classList.remove('held');
      if (was.mode === 'mouse') { if (ok && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom && st.charge > 0.03) { drag = null; playerFire(); } else cancelShot(); }
      else if (was.mode === 'pull') { if (ok && !was.cancel && st.charge > 0) { drag = null; playerFire(); } else cancelShot(); }
      drag = null; kick();
    }
    on(canvas, 'pointerup', up);
    on(canvas, 'pointercancel', up);
    on(canvas, 'wheel', function (e) { if (!aimable()) return; e.preventDefault(); turnAim(e.deltaY > 0 ? 0.5 : -0.5); }, { passive: false });

    /* KEYS, on the document so they work with no click first; captured, so Esc on a held shot only lets go of it */
    on(D, 'keydown', function (e) {
      if (dead || e.metaKey || e.ctrlKey || e.altKey) return;
      var k = e.key, tag = (e.target && e.target.tagName) || '';
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
      if (k === 'Escape') { if (cancelShot()) { e.preventDefault(); e.stopPropagation(); } return; }
      if (!aimable() || (/^(BUTTON|A)$/.test(tag) && (k === ' ' || k === 'Enter'))) return;
      var fine = e.shiftKey;
      if (k === 'ArrowLeft' || k === 'ArrowRight') { demoOff(); place(st.sx + (k === 'ArrowLeft' ? -1 : 1) * (fine ? 0.25 : 1)); }
      else if (k === 'ArrowUp' || k === 'a' || k === 'A') turnAim(fine ? -0.25 : -1);
      else if (k === 'ArrowDown' || k === 'd' || k === 'D') turnAim(fine ? 0.25 : 1);
      else if (k === ' ' || e.code === 'Space') { if (!e.repeat && !st.charging && !drag) { demoOff(); st.charging = true; st.chargeBy = 'key'; st.charge = 0; kick(); } }
      else return;
      e.preventDefault();
    }, true);
    on(D, 'keyup', function (e) {
      if (dead || !(e.key === ' ' || e.code === 'Space') || !st.charging || st.chargeBy !== 'key') return;
      e.preventDefault(); st.charging = false;
      if (st.charge > 0.03) playerFire(); else cancelShot();
    });

    function kill() {
      if (dead) return;
      dead = true;
      while (offs.length) offs.pop()();
      if (rafId) W.cancelAnimationFrame(rafId);
      rafId = 0; waits = []; anims = [];
      try { delete host.__carState; } catch (e) { host.__carState = null; }
    }

    /* ------------------------------------------------------------- the first shot is waiting */
    buildCoins(); paintTrays(); ST.onRoom(layout); turnTo('you'); focusSoft(canvas);
    kill.destroy = kill;
    return kill;
  }

  /* ==================================================================
     REGISTRY — games.js owns the array and loads first; guard anyway so
     this file also stands alone.
     ================================================================== */
  if (!W.IND_GAMES) W.IND_GAMES = [];
  W.IND_GAMES.push({
    id: 'carrom', name: 'Carrom', sub: 'slide, pull back and pocket the coins', icon: 'game', minutes: 5, tag: 'Flick',
    c: '#7a4a21', c2: '#c99b62', teaches: false, review: false,
    how: 'Pull the striker back, let go, and sink your whites first.',
    blurb: 'India’s living-room board. Slide the striker, pull it back and let go — pocket your whites and cover the red queen. Gattu plays black.',
    setup: function () {
      function now(q, d) { try { var g = W.BI.S.gset; return (g && g.carrom && g.carrom[q]) || d; } catch (e) { return d; } }
      var levels = [{ id: 'pace', label: 'At your pace' }, { id: 'naya', label: 'Naya', sub: 'gentle' }, { id: 'saathi', label: 'Saathi', sub: 'steady' }, { id: 'ustaad', label: 'Ustaad', sub: 'sharp' }], none = [], q = { id: 'gattu', ask: 'Gattu plays' };
      Object.defineProperty(q, 'def', { get: function () { return now('gattu', 'pace'); } });
      Object.defineProperty(q, 'options', { get: function () { return now('match', 'short') === '2p' ? none : levels; } });
      return [{ id: 'match', ask: 'Which match', def: 'short', options: [{ id: 'short', label: 'First to 3' }, { id: 'full', label: 'All six' }, { id: '2p', label: 'Two of us' }] }, q];
    },
    engine: carrom
  });
})();
