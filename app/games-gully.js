/* Bizzing India — THE MELA, gully shelf: the two games played in the street.
 *
 *   kancha  · Kancha / goti / lakhoti — marbles. Knuckle down, aim, flick, and knock
 *             the other marbles out of the ring. Played in every gully in India and
 *             most of the world; the Indian name and the ring version are what a child
 *             here would recognise.
 *   patang  · Patang — the kite duel of Makar Sankranti and Basant. You let line out to
 *             climb, dip to pick up speed, and cross the rival's line to cut it. The
 *             manja is NEVER the sharp kind — this is a paper-and-thread duel, and the
 *             game says so on its own intro card, because the real thing hurts birds
 *             and people and children should hear that from us first.
 *
 * Contract, identical to games.js and honoured exactly:
 *   entry = { id, name, blurb, icon, minutes, engine(host, opts, done) }
 *   engine fills host, calls done({win, score, sikke}) once, returns a teardown.
 *
 * HOUSE RULES, all of them:
 *   · EVERY game plays fully with KEYBOARD and with TOUCH. Both games here are one
 *     control (aim/power, or hold-to-climb), so both map cleanly to keys and to a
 *     finger, and the on-screen hint names both.
 *   · No lives, no hearts, no shaming. A missed shot is another shot.
 *   · prefers-reduced-motion: the loop still runs (it is the game), but the decorative
 *     drift and the celebration stills.
 *   · No token that does not exist. This file uses --card, --card2, --ground, --text,
 *     --text2, --muted, --accent, --accent2, --accent3, --line — every one of which is
 *     really declared in tokens.css. (The first arcade build shipped with --surface and
 *     --bg2 and painted itself transparent; the game covers in app.css had the same bug
 *     until this pass. Once is a mistake, twice is a habit, so: check the token.)
 */
(function () {
  'use strict';
  var W = window;

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function calm() {
    try {
      return document.documentElement.getAttribute('data-calm') === '1' ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) { return false; }
  }

  /* one stylesheet for both, injected once */
  function css() {
    if (document.getElementById('gully-css')) return;
    var s = el('style'); s.id = 'gully-css';
    s.textContent =
      '.gy-wrap{display:grid;gap:12px;justify-items:center}' +
      '.gy-stage{width:100%;max-width:920px;background:var(--card2);border:0;' +
        'border-radius:18px;overflow:hidden;touch-action:none;display:block}' +
      '.gy-hold{position:relative;width:100%;max-width:920px;display:grid;justify-items:center}' +
      '.gy-cover[hidden]{display:none}' +
      '.gy-cover{position:absolute;top:0;right:0;bottom:0;left:0;display:grid;place-items:center;padding:14px;' +
        'background:rgba(26,15,5,.45);border-radius:18px;z-index:4}' +
      '.gy-card{background:var(--card);border:0;border-radius:18px;' +
        'padding:18px 20px;max-width:430px;display:grid;gap:10px;justify-items:center;text-align:center;' +
        'box-shadow:0 18px 50px rgba(20,10,40,.35)}' +
      '.gy-card h3{margin:0;font:800 22px/1.2 var(--display,var(--body))}' +
      '.gy-card p{margin:0;font:600 13.5px/1.55 var(--body);color:var(--text2)}' +
      '.gy-card ol{margin:0;padding-left:20px;text-align:left;font:600 13px/1.7 var(--body);color:var(--text)}' +
      '.gy-steprow{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}' +
      '.gy-step{font:700 13px/1 var(--body);color:var(--muted);background:var(--card);' +
        'border:0;padding:7px 11px;border-radius:999px;opacity:.75}' +
      '.gy-step.on{color:#fff;background:var(--good,#1fa971);border-color:transparent;opacity:1}' +
      '.gy-hud{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;align-items:center}' +
      '.gy-pill{font:700 13px/1 var(--body);background:var(--card);border:0;' +
        'color:var(--text);padding:8px 12px;border-radius:999px}' +
      '.gy-hint{font:600 13px/1.5 var(--body);color:var(--muted);text-align:center;max-width:460px}' +
      '.gy-btn{font:800 15px/1 var(--body);background:var(--accent);color:var(--on-accent);border:0;' +
        'padding:12px 18px;border-radius:999px;cursor:pointer}' +
      '.gy-btn.ghost{background:var(--card);color:var(--text);border:0}';
    document.head.appendChild(s);
  }

  /* ====================================================================== KANCHA
     A ring scratched in the dust, glass kancha glinting inside it, your big
     striker on the line. Three rounds, each a real challenge: the wide ring,
     the tight ring, then the raja kancha. Grab, slide, pull back, flick. */
  function kancha(host, opts, done) {
    css();
    var Wd = 860, Ht = 560, CX = 430, CY = 236, LINE_Y = 470;
    var COLS = ['#3b6fd4', '#2f8f5b', '#e8b21c', '#8b5cf6', '#0fa8a0', '#d977ae', '#d84a3f'];
    var ROUNDS = [
      { name: 'Pehla Ghera', brief: 'Knock <b>3</b> kancha out of the wide ring in <b>7</b> flicks.',
        R: 172, n: 5, shots: 7, need: 3 },
      { name: 'Chhota Ghera', brief: 'The ring shrinks and a sixth kancha joins. <b>4</b> out in <b>6</b> flicks.',
        R: 130, n: 6, shots: 6, need: 4 },
      { name: 'Raja Kancha', brief: 'The big red <b>raja counts as 2</b>. Score <b>5</b> in <b>6</b> flicks.',
        R: 152, n: 5, shots: 6, need: 5, raja: true }
    ];
    var round = 0, R = ROUNDS[0].R;
    var over = false, shots = 0, potted = 0, score = 0, cleared = 0, phase = 'cover';
    var angle = -Math.PI / 2, power = 0.55;
    var raf = null, keyed = null, timers = [];
    var didSlide = false, didPull = false, shotsTaken = 0, fx = [];
    var marbles = [];
    var striker = { x: CX, y: LINE_Y, vx: 0, vy: 0, r: 19, c: '#f6f3ea' };
    var PEBS = [[86, 92, 7], [790, 120, 6], [120, 502, 5], [762, 500, 8],
                [58, 320, 5], [812, 300, 6], [210, 58, 5], [680, 52, 7]];

    var wrap = el('div', 'gy-wrap');
    var hud = el('div', 'gy-hud',
      '<span class="gy-pill">Round <b id="gyR">1</b> of 3</span>' +
      '<span class="gy-pill">Shots left <b id="gyS">7</b></span>' +
      '<span class="gy-pill">Out <b id="gyP">0</b> / <span id="gyN">3</span></span>');
    var hold = el('div', 'gy-hold');
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 ' + Wd + ' ' + Ht);
    svg.setAttribute('class', 'gy-stage');
    svg.setAttribute('role', 'application');
    svg.setAttribute('aria-label', 'Kancha — aim and flick your marble');
    svg.setAttribute('tabindex', '0');
    var cover = el('div', 'gy-cover'); cover.hidden = true;
    hold.appendChild(svg); hold.appendChild(cover);
    var steps = el('div', 'gy-steprow',
      '<span class="gy-step" id="kq1">1 · grab &amp; slide along the line</span>' +
      '<span class="gy-step" id="kq2">2 · pull back to aim</span>' +
      '<span class="gy-step" id="kq3">3 · let go — flick!</span>');
    var hint = el('div', 'gy-hint',
      'Keys work too: <b>← →</b> aim · <b>↑ ↓</b> power · <b>Space</b> flicks.');
    wrap.appendChild(hud); wrap.appendChild(hold); wrap.appendChild(steps); wrap.appendChild(hint);
    host.innerHTML = ''; host.appendChild(wrap);

    function stepLight() {
      var a1 = document.getElementById('kq1'), a2 = document.getElementById('kq2'),
          a3 = document.getElementById('kq3');
      if (a1 && didSlide) a1.className = 'gy-step on';
      if (a2 && didPull) a2.className = 'gy-step on';
      if (a3 && shotsTaken > 0) a3.className = 'gy-step on';
    }
    function hudUp() {
      document.getElementById('gyR').textContent = round + 1;
      document.getElementById('gyS').textContent = shots;
      document.getElementById('gyP').textContent = potted;
      document.getElementById('gyN').textContent = ROUNDS[round].need;
    }
    function showCover(title, body, btn, go) {
      cover.innerHTML = '<div class="gy-card"><h3>' + title + '</h3>' + body +
        '<button type="button" class="gy-btn" data-go="' + go + '">' + btn + '</button></div>';
      cover.hidden = false;
      var b2 = cover.querySelector('.gy-btn');
      timers.push(setTimeout(function () { try { b2.focus({ preventScroll: true }); } catch (e) {} }, 60));
    }
    function seedRound() {
      var cfg = ROUNDS[round];
      R = cfg.R; shots = cfg.shots; potted = 0;
      marbles = [];
      for (var i = 0; i < cfg.n; i++) {
        var a = (i / cfg.n) * Math.PI * 2 + round * 0.8;
        var d = cfg.raja ? 62 + (i % 2) * 30 : 30 + (i % 3) * (cfg.R > 150 ? 30 : 20);
        marbles.push({ x: CX + Math.cos(a) * d, y: CY + Math.sin(a) * d * 0.9,
          vx: 0, vy: 0, r: 15, gi: i % 6, out: false });
      }
      if (cfg.raja) marbles.push({ x: CX, y: CY, vx: 0, vy: 0, r: 23, gi: 6, raja: true, out: false });
      striker.x = CX; striker.y = LINE_Y; striker.vx = 0; striker.vy = 0;
      angle = -Math.PI / 2; power = 0.55; fx = [];
      hudUp();
    }

    function defs() {
      var s2 = '<defs><radialGradient id="kdust" cx="50%" cy="40%" r="80%">' +
        '<stop offset="0%" stop-color="#ecd9b2"/><stop offset="62%" stop-color="#ddc494"/>' +
        '<stop offset="100%" stop-color="#c5a672"/></radialGradient>';
      for (var i = 0; i < 7; i++) {
        s2 += '<radialGradient id="kg' + i + '" cx="35%" cy="28%" r="85%">' +
          '<stop offset="0%" stop-color="#ffffff" stop-opacity=".95"/>' +
          '<stop offset="30%" stop-color="' + COLS[i] + '" stop-opacity=".55"/>' +
          '<stop offset="100%" stop-color="' + COLS[i] + '"/></radialGradient>';
      }
      s2 += '<radialGradient id="kgs" cx="35%" cy="28%" r="90%">' +
        '<stop offset="0%" stop-color="#ffffff"/><stop offset="55%" stop-color="#f2ead2"/>' +
        '<stop offset="100%" stop-color="#c9b17c"/></radialGradient></defs>';
      return s2;
    }
    function sparkles() {
      var now = Date.now(), out = '', i, j;
      fx = fx.filter(function (f) { return now - f.t0 < 650; });
      for (i = 0; i < fx.length; i++) {
        var f = fx[i], t = (now - f.t0) / 650, rr = 8 + t * 26, op = (1 - t) * 0.9;
        for (j = 0; j < 6; j++) {
          var a = j * Math.PI / 3 + t * 1.2;
          out += '<line x1="' + (f.x + Math.cos(a) * rr * 0.4).toFixed(1) + '" y1="' + (f.y + Math.sin(a) * rr * 0.4).toFixed(1) +
            '" x2="' + (f.x + Math.cos(a) * rr).toFixed(1) + '" y2="' + (f.y + Math.sin(a) * rr).toFixed(1) +
            '" stroke="#ffd76b" stroke-width="3" stroke-linecap="round" opacity="' + op.toFixed(2) + '"/>';
        }
      }
      return out;
    }
    function marbleArt(x, y, r, gi, raja) {
      var s2 = '<ellipse cx="' + (x + 2).toFixed(1) + '" cy="' + (y + r * 0.72).toFixed(1) +
        '" rx="' + (r * 0.95).toFixed(1) + '" ry="' + (r * 0.34).toFixed(1) + '" fill="#7c5a2b" opacity=".28"/>';
      s2 += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r + '" fill="url(#kg' + gi + ')"/>';
      s2 += '<path d="M' + (x - r * 0.62).toFixed(1) + ' ' + y.toFixed(1) +
        'q' + (r * 0.62).toFixed(1) + ' ' + (-r * 0.95).toFixed(1) + ' ' + (r * 1.24).toFixed(1) + ' 0' +
        'q' + (-r * 0.62).toFixed(1) + ' ' + (r * 0.95).toFixed(1) + ' ' + (-r * 1.24).toFixed(1) + ' 0z" ' +
        'fill="#fff" opacity=".4"/>';
      s2 += '<circle cx="' + (x - r * 0.34).toFixed(1) + '" cy="' + (y - r * 0.38).toFixed(1) +
        '" r="' + (r * 0.2).toFixed(1) + '" fill="#fff" opacity=".9"/>';
      if (raja) {
        s2 += '<path d="M' + (x - 7) + ' ' + (y + 2) + 'l3.5 -6 3.5 6 3.5 -6 3.5 6" fill="none" ' +
          'stroke="#ffe3a1" stroke-width="2.4" stroke-linecap="round" opacity=".95"/>';
      }
      return s2;
    }
    function draw() {
      var s2 = defs(), i;
      s2 += '<rect width="' + Wd + '" height="' + Ht + '" fill="url(#kdust)"/>';
      /* pebbles and two dry leaves at the edges */
      for (i = 0; i < PEBS.length; i++) {
        s2 += '<ellipse cx="' + PEBS[i][0] + '" cy="' + PEBS[i][1] + '" rx="' + PEBS[i][2] +
          '" ry="' + (PEBS[i][2] * 0.75).toFixed(1) + '" fill="#a98f60" opacity=".55"/>';
      }
      s2 += '<path d="M120 150 q14 -18 30 -8 q-4 18 -22 16 q-8 -2 -8 -8z" fill="#a3872f" opacity=".5"/>' +
        '<path d="M742 396 q16 -14 28 -2 q-6 16 -22 12 q-8 -4 -6 -10z" fill="#8f7c2c" opacity=".45"/>';
      /* the ring, scratched twice by a finger */
      s2 += '<circle cx="' + CX + '" cy="' + CY + '" r="' + R + '" fill="#cdae7b" opacity=".85"/>' +
        '<circle cx="' + CX + '" cy="' + CY + '" r="' + (R - 7) + '" fill="#c2a26c" opacity=".5"/>' +
        '<circle cx="' + CX + '" cy="' + CY + '" r="' + R + '" fill="none" stroke="#6d4c1e" ' +
          'stroke-width="3" stroke-dasharray="9 7" opacity=".7"/>' +
        '<circle cx="' + CX + '" cy="' + CY + '" r="' + (R + 5) + '" fill="none" stroke="#6d4c1e" ' +
          'stroke-width="1.4" stroke-dasharray="4 9" opacity=".4"/>';
      /* the shooting line, and chalk tallies for shots left */
      s2 += '<path d="M60 ' + LINE_Y + 'H' + (Wd - 60) + '" stroke="#6d4c1e" stroke-width="2.5" ' +
        'opacity=".5" stroke-dasharray="5 8"/>';
      for (i = 0; i < shots; i++) {
        s2 += '<line x1="' + (70 + i * 11) + '" y1="' + (LINE_Y + 26) + '" x2="' + (66 + i * 11) +
          '" y2="' + (LINE_Y + 44) + '" stroke="#6d4c1e" stroke-width="2.5" opacity=".55" stroke-linecap="round"/>';
      }
      /* the kancha in the ring */
      for (i = 0; i < marbles.length; i++) {
        var m = marbles[i];
        if (!m.out) s2 += marbleArt(m.x, m.y, m.r, m.gi, m.raja);
      }
      /* your striker */
      s2 += '<ellipse cx="' + (striker.x + 2).toFixed(1) + '" cy="' + (striker.y + 14).toFixed(1) +
        '" rx="18" ry="6.5" fill="#7c5a2b" opacity=".3"/>' +
        '<circle cx="' + striker.x.toFixed(1) + '" cy="' + striker.y.toFixed(1) + '" r="' + striker.r +
        '" fill="url(#kgs)" stroke="#9c8256" stroke-width="1.8"/>' +
        '<circle cx="' + (striker.x - 5).toFixed(1) + '" cy="' + (striker.y - 5).toFixed(1) +
        '" r="3.6" fill="#fff" opacity=".9"/>';
      /* first-time guide: a halo and a whispered instruction by the striker */
      if (phase === 'aim' && !over && shotsTaken === 0) {
        s2 += '<circle cx="' + striker.x.toFixed(1) + '" cy="' + striker.y.toFixed(1) + '" r="' + (striker.r + 9) +
          '" fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-dasharray="5 6" opacity=".8"/>' +
          '<text x="' + striker.x.toFixed(1) + '" y="' + (LINE_Y + 44) + '" text-anchor="middle" ' +
          'font-size="15" font-weight="800" fill="#6d4c1e" opacity=".9">grab me — slide, pull back, let go</text>';
      }
      /* the aim line, ghost landing ring and power arc */
      if (phase === 'aim' && !over) {
        var len = 46 + power * 120;
        var tx = striker.x + Math.cos(angle) * len, ty = striker.y + Math.sin(angle) * len;
        s2 += '<path d="M' + striker.x.toFixed(1) + ' ' + striker.y.toFixed(1) + 'L' + tx.toFixed(1) + ' ' + ty.toFixed(1) +
          '" stroke="var(--accent)" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="2 8" opacity=".9"/>';
        s2 += '<circle cx="' + tx.toFixed(1) + '" cy="' + ty.toFixed(1) + '" r="' + striker.r +
          '" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 5" opacity=".55"/>';
        if (didPull || power > 0.56 || power < 0.54) {
          var mr = striker.r + 8, pa = -Math.PI / 2 + power * Math.PI * 2;
          s2 += '<circle cx="' + striker.x.toFixed(1) + '" cy="' + striker.y.toFixed(1) + '" r="' + mr +
            '" fill="none" stroke="#6d4c1e" stroke-width="3" opacity=".25"/>';
          s2 += '<path d="M' + striker.x.toFixed(1) + ' ' + (striker.y - mr).toFixed(1) +
            ' A' + mr + ' ' + mr + ' 0 ' + (power > 0.5 ? 1 : 0) + ' 1 ' +
            (striker.x + Math.cos(pa) * mr).toFixed(1) + ' ' + (striker.y + Math.sin(pa) * mr).toFixed(1) +
            '" fill="none" stroke="' + (power < 0.45 ? 'var(--good, #1fa971)' : power < 0.8 ? 'var(--accent2)' : 'var(--accent3)') +
            '" stroke-width="4" stroke-linecap="round"/>';
        }
      }
      s2 += sparkles();
      svg.innerHTML = s2;
    }

    function step() {
      var moving = false;
      var all = marbles.concat([striker]);
      all.forEach(function (m) {
        if (m.out) return;
        m.x += m.vx; m.y += m.vy;
        m.vx *= 0.978; m.vy *= 0.978;
        if (Math.abs(m.vx) + Math.abs(m.vy) > 0.12) moving = true; else { m.vx = 0; m.vy = 0; }
      });
      for (var i = 0; i < all.length; i++) {
        for (var j = i + 1; j < all.length; j++) {
          var a = all[i], b = all[j];
          if (a.out || b.out) continue;
          var dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
          var min = a.r + b.r;
          if (d < min) {
            var nx = dx / d, ny = dy / d, push = (min - d) / 2;
            a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
            var p2 = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
            if (p2 > 0) { a.vx -= p2 * nx; a.vy -= p2 * ny; b.vx += p2 * nx; b.vy += p2 * ny; }
          }
        }
      }
      /* out of the ring is won — the raja counts double */
      marbles.forEach(function (m) {
        if (m.out) return;
        var dd = Math.sqrt((m.x - CX) * (m.x - CX) + (m.y - CY) * (m.y - CY));
        if (dd > R + m.r) {
          m.out = true;
          var val = m.raja ? 2 : 1;
          potted += val; score += val * 10;
          fx.push({ x: m.x, y: m.y, t0: Date.now() });
          hudUp();
        }
      });
      if (striker.x < striker.r) { striker.x = striker.r; striker.vx *= -0.6; }
      if (striker.x > Wd - striker.r) { striker.x = Wd - striker.r; striker.vx *= -0.6; }
      if (striker.y < striker.r) { striker.y = striker.r; striker.vy *= -0.6; }
      if (striker.y > Ht - striker.r) { striker.y = Ht - striker.r; striker.vy *= -0.6; }

      draw();
      if (moving) { raf = requestAnimationFrame(step); return; }
      /* the shot has come to rest */
      striker.y = LINE_Y; striker.vx = 0; striker.vy = 0;
      striker.x = Math.max(60, Math.min(Wd - 60, striker.x));
      var need = ROUNDS[round].need;
      if (potted >= need) { cleared++; return roundEnd(true); }
      if (shots <= 0) return roundEnd(false);
      phase = 'aim';
      draw();
    }

    function flick() {
      if (phase !== 'aim' || over) return;
      phase = 'fly';
      shots--; shotsTaken++;
      stepLight(); hudUp();
      var v = 4 + power * 13;
      striker.vx = Math.cos(angle) * v; striker.vy = Math.sin(angle) * v;
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(step);
    }

    function roundEnd(ok) {
      phase = 'cover';
      if (round >= 2) return finish();
      var nxt = ROUNDS[round + 1];
      showCover(ok ? 'Ghera saaf! ⭐' : 'Round over',
        '<p>' + (ok ? 'You knocked ' + potted + ' out — the round is yours.'
                    : 'Only ' + potted + ' out this time — on to the next ring.') + '</p>' +
        '<p><b>Round ' + (round + 2) + ' · ' + nxt.name + '</b><br>' + nxt.brief + '</p>',
        'Next round', 'round');
    }
    function finish() {
      if (over) return;
      over = true; phase = 'cover';
      var win = cleared >= 2;
      var starRow = '⭐'.repeat(Math.max(1, cleared)) + '☆'.repeat(3 - Math.max(1, cleared));
      showCover(win ? 'Kancha jeet!' : 'Good flicking',
        '<p>' + cleared + ' of 3 rounds won · ' + score + ' points</p>' +
        '<p style="font-size:22px;letter-spacing:4px">' + starRow + '</p>',
        'Done', 'out');
    }

    keyed = function (e) {
      if (over && phase !== 'cover') return;
      if (phase === 'cover') return;   /* the cover button owns the keys */
      var k = e.key;
      if (k === 'ArrowLeft') { angle -= 0.09; draw(); e.preventDefault(); }
      else if (k === 'ArrowRight') { angle += 0.09; draw(); e.preventDefault(); }
      else if (k === 'ArrowUp') { power = Math.min(1, power + 0.07); draw(); e.preventDefault(); }
      else if (k === 'ArrowDown') { power = Math.max(0.1, power - 0.07); draw(); e.preventDefault(); }
      else if (k === ' ' || k === 'Enter') { flick(); e.preventDefault(); }
    };
    document.addEventListener('keydown', keyed);

    /* touch, the carrom way: grab the striker to slide it; pull back past the
       line and the grab becomes the sling; a tiny pull cancels; a drag that
       starts away from the striker does nothing at all */
    var dragging = null;
    function pt(e) {
      var r = svg.getBoundingClientRect();
      var t = (e.touches && e.touches[0]) || e;
      return { x: (t.clientX - r.left) / r.width * Wd, y: (t.clientY - r.top) / r.height * Ht };
    }
    function dstart(e) {
      if (over || phase !== 'aim') return;
      var q = pt(e);
      var dx = q.x - striker.x, dy = q.y - striker.y;
      if (dx * dx + dy * dy < 44 * 44) { dragging = { mode: 'stick' }; }
      if (e.cancelable) e.preventDefault();
    }
    function dmove(e) {
      if (!dragging || over || phase !== 'aim') return;
      var q = pt(e);
      if (dragging.mode === 'stick') {
        if (q.y - LINE_Y > 26) { dragging = { mode: 'sling' }; didPull = true; stepLight(); }
        else {
          striker.x = Math.max(60, Math.min(Wd - 60, q.x));
          didSlide = true; stepLight(); draw(); return;
        }
      }
      var dx = striker.x - q.x, dy = striker.y - q.y;
      angle = Math.atan2(dy, dx);
      power = Math.max(0.1, Math.min(1, Math.sqrt(dx * dx + dy * dy) / 170));
      dragging.armed = Math.sqrt(dx * dx + dy * dy) > 24;
      draw();
      if (e.cancelable) e.preventDefault();
    }
    function dend() {
      if (!dragging) return;
      var was = dragging; dragging = null;
      if (was.mode === 'sling' && was.armed) flick();
      else draw();
    }
    svg.addEventListener('pointerdown', dstart);
    svg.addEventListener('pointermove', dmove);
    svg.addEventListener('pointerup', dend);
    svg.addEventListener('pointercancel', dend);

    wrap.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-go]') : null;
      if (!t) return;
      var what = t.getAttribute('data-go');
      if (what === 'start') { cover.hidden = true; phase = 'aim'; draw(); try { svg.focus({ preventScroll: true }); } catch (err) {} }
      else if (what === 'round') { round++; seedRound(); cover.hidden = true; phase = 'aim'; draw(); try { svg.focus({ preventScroll: true }); } catch (err) {} }
      else if (what === 'out') { done({ win: cleared >= 2, score: score, sikke: 4 + cleared * 4 }); }
    });

    seedRound();
    draw();
    showCover('Kancha',
      '<p>The gully marble game — win the ring, round by round.</p>' +
      '<ol><li><b>Grab</b> your big marble on the line and slide it left–right.</li>' +
      '<li><b>Pull back</b> past the line — the aim line appears.</li>' +
      '<li><b>Let go</b> to flick. Anything knocked out of the ring is yours!</li></ol>' +
      '<p><b>Round 1 · ' + ROUNDS[0].name + '</b><br>' + ROUNDS[0].brief + '</p>',
      'Shuru — play!', 'start');

    function teardown() {
      over = true;
      if (raf) cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      document.removeEventListener('keydown', keyed);
    }
    teardown.destroy = teardown;
    return teardown;
  }

  /* ====================================================================== PATANG
     Two kites on one sky. Hold to let line out and climb, let go to dip. Cross the
     rival's line above it and you cut it — cross below and you lose the round.
     Best of three. */
  function patang(host, opts, done) {
    css();
    var Wd = 560, Ht = 380;
    var over = false, raf = null, keyed = null;
    var round = 1, mine = 0, theirs = 0;
    var me = { x: 150, y: 200, v: 0 }, foe = { x: 410, y: 200, v: 0, t: 0 };
    var holding = false, msg = '';

    var wrap = el('div', 'gy-wrap');
    var hud = el('div', 'gy-hud',
      '<span class="gy-pill">Round <b id="pgR">1</b> of 3</span>' +
      '<span class="gy-pill">You <b id="pgM">0</b> · Them <b id="pgT">0</b></span>');
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 ' + Wd + ' ' + Ht);
    svg.setAttribute('class', 'gy-stage');
    svg.setAttribute('role', 'application');
    svg.setAttribute('aria-label', 'Patang — hold to climb, release to dip');
    svg.setAttribute('tabindex', '0');
    var hint = el('div', 'gy-hint',
      '<b>Keys:</b> hold <b>Space</b> (or ↑) to let line out and climb — let go to dip. ' +
      '<b>Finger:</b> press and hold anywhere on the sky. Cross their line from ABOVE to cut it.' +
      '<br><span style="opacity:.8">Real manja is never the sharp kind — this is paper and thread. ' +
      'The glass-coated sort cuts birds and people, and it is banned in many cities.</span>');
    wrap.appendChild(hud); wrap.appendChild(svg); wrap.appendChild(hint);
    host.innerHTML = ''; host.appendChild(wrap);

    function kite(k, colA, colB, flip) {
      var s = '';
      var sx = flip ? Wd - 30 : 30, sy = Ht - 14;
      /* the line, bowing the way a kite string does */
      s += '<path d="M' + sx + ' ' + sy + 'Q' + ((sx + k.x) / 2) + ' ' + ((sy + k.y) / 2 + 40) + ' ' +
        k.x.toFixed(1) + ' ' + k.y.toFixed(1) + '" fill="none" stroke="var(--text2)" stroke-width="1.4" opacity=".6"/>';
      /* the patang: two triangles, a spine, a spar and a tail */
      s += '<g transform="translate(' + k.x.toFixed(1) + ' ' + k.y.toFixed(1) + ') rotate(' +
        (k.v * 2.2).toFixed(1) + ')">' +
        '<path d="M0 -20L16 4L0 22L-16 4Z" fill="' + colA + '"/>' +
        '<path d="M0 -20L16 4L0 4Z" fill="' + colB + '"/>' +
        '<path d="M0 -20L0 22M-16 4H16" stroke="rgba(0,0,0,.35)" stroke-width="1.2"/>' +
        '<path d="M0 22q8 12 -4 20t2 16" fill="none" stroke="' + colB + '" stroke-width="2"/>' +
        '</g>';
      return s;
    }

    function draw() {
      var s = '<rect width="' + Wd + '" height="' + Ht + '" fill="var(--card2)"/>';
      /* a few kites far away, and the rooftops below */
      s += '<g opacity=".2">' +
        '<path d="M90 60L98 72L90 84L82 72Z" fill="var(--accent)"/>' +
        '<path d="M470 40L478 52L470 64L462 52Z" fill="var(--accent3)"/>' +
        '<path d="M300 96L306 105L300 114L294 105Z" fill="var(--accent2)"/></g>';
      s += '<path d="M0 ' + (Ht - 26) + 'h' + Wd + 'v26H0z" fill="var(--text2)" opacity=".18"/>';
      s += '<g opacity=".3">' + [40, 120, 210, 330, 450].map(function (x) {
        return '<rect x="' + x + '" y="' + (Ht - 52) + '" width="46" height="26" fill="var(--text2)"/>';
      }).join('') + '</g>';
      s += kite(foe, 'var(--accent3)', 'var(--accent2)', true);
      s += kite(me, 'var(--accent)', 'var(--accent2)', false);
      if (msg) {
        s += '<rect width="' + Wd + '" height="' + Ht + '" fill="rgba(20,12,40,.5)"/>' +
          '<text x="' + (Wd / 2) + '" y="' + (Ht / 2) + '" text-anchor="middle" font-size="28" ' +
          'font-weight="800" fill="#fff">' + msg + '</text>';
      }
      svg.innerHTML = s;
    }

    function newRound() {
      me.x = 150; me.y = 220; me.v = 0;
      foe.x = 410; foe.y = 200; foe.v = 0; foe.t = 0;
      msg = '';
      document.getElementById('pgR').textContent = round;
    }

    function step() {
      if (over) return;
      if (!msg) {
        /* mine: holding lets line out and lifts, gravity pulls it down */
        me.v += holding ? -0.34 : 0.26;
        me.v = Math.max(-4.4, Math.min(4.4, me.v));
        me.y += me.v;
        me.x += 0.9;                                   /* the wind carries it across */
        if (me.y < 26) { me.y = 26; me.v = 0; }
        if (me.y > Ht - 60) { me.y = Ht - 60; me.v = 0; }
        /* theirs: a simple flier that climbs and dips on its own rhythm */
        foe.t += 0.03;
        foe.v = Math.sin(foe.t * 1.7) * 3;
        foe.y += foe.v;
        foe.x -= 0.9;
        if (foe.y < 30) foe.y = 30;
        if (foe.y > Ht - 60) foe.y = Ht - 60;

        /* the crossing: close enough in x, and whoever is higher cuts the other */
        if (Math.abs(me.x - foe.x) < 22) {
          if (me.y < foe.y - 6) { mine++; msg = 'Kai po che!'; }
          else if (foe.y < me.y - 6) { theirs++; msg = 'Your line went'; }
          else { me.x -= 40; foe.x += 40; }             /* a graze — both fly on */
          if (msg) {
            document.getElementById('pgM').textContent = mine;
            document.getElementById('pgT').textContent = theirs;
            setTimeout(function () {
              if (over) return;
              if (round >= 3) return finish();
              round++; newRound();
            }, 1100);
          }
        }
        /* nobody met: reset the pass so a round always ends in a crossing */
        if (me.x > Wd - 30 || foe.x < 30) { me.x = 150; foe.x = 410; }
      }
      draw();
      raf = requestAnimationFrame(step);
    }

    function finish() {
      if (over) return;
      over = true;
      var win = mine > theirs;
      msg = win ? 'You held the sky' : 'Well flown';
      draw();
      setTimeout(function () {
        done({ win: win, score: mine * 20, sikke: 4 + mine * 4 });
      }, 900);
    }

    keyed = function (e) {
      if (over) return;
      if (e.key === ' ' || e.key === 'ArrowUp') { holding = true; e.preventDefault(); }
    };
    var keyup = function (e) {
      if (e.key === ' ' || e.key === 'ArrowUp') { holding = false; e.preventDefault(); }
    };
    document.addEventListener('keydown', keyed);
    document.addEventListener('keyup', keyup);
    svg.addEventListener('pointerdown', function (e) { holding = true; if (e.cancelable) e.preventDefault(); });
    svg.addEventListener('pointerup', function () { holding = false; });
    svg.addEventListener('pointercancel', function () { holding = false; });
    svg.addEventListener('pointerleave', function () { holding = false; });

    newRound(); draw();
    try { svg.focus({ preventScroll: true }); } catch (e) {}
    raf = requestAnimationFrame(step);

    function teardown() {
      over = true;
      if (raf) cancelAnimationFrame(raf);
      document.removeEventListener('keydown', keyed);
      document.removeEventListener('keyup', keyup);
    }
    teardown.destroy = teardown;
    return teardown;
  }


  /* ============================================================ PALLANGUZHI
     On the stage since 24 Dec 2026 (docs/34; the rules are games spec §4.8, funded 8 Oct 2026).

     Pallanguzhi is the shell-and-pit game of Tamil Nadu, played across South India as Ali Guli
     Mane (Karnataka), Vamana Guntalu (Andhra Pradesh) and Kuzhipara (Kerala). Families play many
     ways; this is ONE simple way, and the card says so: two rows of seven cups; sow anticlockwise,
     one shell a cup; if the cup after your last shell is empty, the cup beyond it is yours (the
     kasi). First to 20 or to 36 (the child says which on the start page), or when a side has
     nothing to sow the round ends and every shell left goes to its own side's store.

     What a child sees and does:
       · a carved board as big as the stage allows, drawn by the app (SVG wood, day and night);
         upright on a phone, your column nearest the thumb; lying down on a desk; Gattu across it
       · the shells ARE the count: up to 12 drawn one by one, a heap above that, and the number on
         a disc beside every cup, yellow for yours, violet for Gattu's
       · a tap picks a cup up and shows where the sowing will end; another cup shows another end;
         the same cup again sows it. That is counting ahead, and nobody says so. What is shown goes
         down with Gattu's strength: Naya shows the numbers, the end, the kasi and what Gattu could
         then take; Saathi only the last cup; Ustaad nothing — the child counts
       · the hand carries the shells and drops one a cup, a small sound each; a tap hurries it.
         Gattu carries his own. Calm and reduced motion: a numbered trail, no motion
       · Gattu: Naya (greedy, and he only looks for a kasi every third turn) · Saathi (two moves
         ahead) · Ustaad (four). "Grows with you" steps him up after two wins in a row and down
         after two losses in a row — nothing random anywhere
       · the first time ever: one glowing cup and one line. The rules are behind a small "?"
       · openings rotate through a fixed list of mirror-fair layouts
       · plays for fun: no answers reported, nothing paid (docs/32).

     The rules live in PZ (pure, no DOM) and both the preview and the move go through PZ.apply,
     so what the preview promises is what the move does (PZ4, tools/check-pallanguzhi.js). */
  var PZ = (function () {
    function sow(pits, i) {
      var p = pits.slice(), N = p.length, hand = p[i], j = i, trail = [];
      p[i] = 0;
      while (hand > 0) { j = (j + 1) % N; p[j]++; hand--; trail.push(j); }
      var nx = (j + 1) % N, by = (j + 2) % N, cap = 0, capPit = -1;
      if (p[nx] === 0 && p[by] > 0) { cap = p[by]; p[by] = 0; capPit = by; }
      return { pits: p, trail: trail, last: j, next: nx, capPit: capPit, cap: cap };
    }
    function range(N, who) { var n = N / 2; return who === 'you' ? [0, n] : [n, N]; }
    function rowEmpty(pits, who) {
      var r = range(pits.length, who);
      for (var i = r[0]; i < r[1]; i++) if (pits[i] > 0) return false;
      return true;
    }
    function legal(st) {
      var r = range(st.pits.length, st.turn), out = [];
      for (var i = r[0]; i < r[1]; i++) if (st.pits[i] > 0) out.push(i);
      return out;
    }
    function fresh(layout, target) {
      var pits = layout.concat(layout), sum = 0;
      for (var i = 0; i < pits.length; i++) sum += pits[i];
      return { pits: pits, store: { you: 0, gattu: 0 }, turn: 'you', over: false,
               target: target || Math.floor(sum / 2) + 1 };
    }
    /* one move: sow, take the kasi, then either someone has passed the target, or the side to
       move next has nothing to sow and the round ends (every shell to its own side's store) */
    function apply(st, i) {
      var who = st.turn, s = sow(st.pits, i), store = { you: st.store.you, gattu: st.store.gattu };
      store[who] += s.cap;
      var next = who === 'you' ? 'gattu' : 'you', over = false, packed = null, pits = s.pits.slice();
      if (store.you >= st.target || store.gattu >= st.target) over = true;
      else if (rowEmpty(pits, next)) {
        over = true; packed = { you: 0, gattu: 0 };
        var n = pits.length / 2;
        for (var k = 0; k < pits.length; k++) {
          var o = k < n ? 'you' : 'gattu';
          packed[o] += pits[k]; store[o] += pits[k]; pits[k] = 0;
        }
      }
      return { pits: pits, store: store, turn: over ? who : next, over: over, target: st.target,
               move: { pit: i, who: who, trail: s.trail, last: s.last, next: s.next,
                       capPit: s.capPit, cap: s.cap, sown: s.pits }, packed: packed };
    }
    function winner(st) { return st.store.you > st.store.gattu ? 'you' : st.store.gattu > st.store.you ? 'gattu' : 'draw'; }
    function value(st, me) {
      var o = me === 'you' ? 'gattu' : 'you', d = st.store[me] - st.store[o];
      if (st.over) d += d > 0 ? 1000 : d < 0 ? -1000 : 0;
      return d;
    }
    function search(st, depth, me) {
      if (st.over || depth === 0) return value(st, me);
      var ms = legal(st);
      if (!ms.length) return value(st, me);
      var maxing = st.turn === me, best = maxing ? -Infinity : Infinity;
      for (var k = 0; k < ms.length; k++) {
        var v = search(apply(st, ms[k]), depth - 1, me);
        if (maxing ? v > best : v < best) best = v;
      }
      return best;
    }
    /* depth 1 = greedy (Naya), 2 = sees the reply (Saathi), 4 = Ustaad. Ties keep the first pit,
       so the same board always gets the same move. */
    function choose(st, depth) {
      var ms = legal(st), me = st.turn, best = -Infinity, pick = ms.length ? ms[0] : -1;
      for (var k = 0; k < ms.length; k++) {
        var v = search(apply(st, ms[k]), depth - 1, me);
        if (v > best) { best = v; pick = ms[k]; }
      }
      return pick;
    }
    /* the best the side to move next can take straight back — for Naya's "…then Gattu can take 9" */
    function bestReply(st) {
      if (st.over) return { pit: -1, cap: 0 };
      var ms = legal(st), best = { pit: -1, cap: 0 };
      for (var k = 0; k < ms.length; k++) {
        var r = apply(st, ms[k]).move.cap;
        if (r > best.cap) best = { pit: ms[k], cap: r };
      }
      return best;
    }
    /* six mirror-fair openings (35 a side, Gattu's row the same from his seat), in a fixed turn */
    var OPENINGS = [[5, 5, 5, 5, 5, 5, 5], [4, 6, 5, 5, 5, 6, 4], [6, 4, 5, 5, 5, 4, 6],
                    [5, 4, 6, 5, 6, 4, 5], [3, 5, 7, 5, 7, 5, 3], [7, 5, 3, 5, 3, 5, 7]];
    var TIERS = [{ id: 'naya', name: 'Naya', depth: 1, says: 'only looks for a kasi now and then', every: 3 },
                 { id: 'saathi', name: 'Saathi', depth: 2, says: 'looks one reply ahead' },
                 { id: 'ustaad', name: 'Ustaad', depth: 4, says: 'looks four moves ahead' }];
    /* what Gattu actually plays. Naya is learning: on two turns of three he sows his fullest cup and
       never looks (k is how many moves he has made), so a child who takes every kasi she sees beats
       him more often than not — greedy on every turn he beat such a child five games in six */
    function play(st, tier, k) {
      if (!tier.every || k % tier.every === tier.every - 1) return choose(st, tier.depth);
      var ms = legal(st), pick = ms.length ? ms[0] : -1;
      for (var i = 1; i < ms.length; i++) if (st.pits[ms[i]] > st.pits[pick]) pick = ms[i];
      return pick;
    }
    /* two results in a row move the tier, and the count starts again — deterministic */
    function adapt(mem, result) {
      var m = { tier: mem.tier || 0, run: (mem.run || []).concat([result]).slice(-2) };
      if (m.run.length === 2 && m.run[0] === m.run[1]) {
        if (m.run[0] === 'win' && m.tier < TIERS.length - 1) m.tier++;
        else if (m.run[0] === 'loss' && m.tier > 0) m.tier--;
        if (m.run[0] !== 'draw') m.run = [];
      }
      return m;
    }
    return { sow: sow, apply: apply, legal: legal, fresh: fresh, rowEmpty: rowEmpty, winner: winner,
             choose: choose, play: play, bestReply: bestReply, OPENINGS: OPENINGS, TIERS: TIERS, adapt: adapt };
  })();
  W.IND_PZ = PZ;   /* the rules, for tools/check-pallanguzhi.js; nothing in the app reads it */

  function pzStore() {
    var S = W.IND_STORE;
    return {
      get: function (k, d) { try { var v = S && S.kidGet ? S.kidGet(k) : null; return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
      set: function (k, v) { try { if (S && S.kidSet) S.kidSet(k, JSON.stringify(v)); } catch (e) {} }
    };
  }
  function sfx(kind) { if (W.IND_SFX && W.IND_SFX.play) W.IND_SFX.play(kind); }

  function pzCss() {
    if (document.getElementById('pz-css')) return;
    var s = el('style'); s.id = 'pz-css';
    s.textContent =
      /* the board is a thing, so it has colours of its own: two woods, one for the day and one for a lamp */
      '.pz-root{--pz-w:#C4823F;--pz-hi:#DDA15F;--pz-lo:#A2652C;--pz-edge:#6B3D17;--pz-cut:#8A5323;--pz-b1:#3A1D09;--pz-b2:#6A3F1B;--pz-lip:#EDBE82;' +
        '--pz-you:#FFC233;--pz-g:#C9A7FF;' +
        'position:relative;display:flex;flex-direction:column;width:100%;color:var(--gi);-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}' +
      '[data-mode="night"] .pz-root{--pz-w:#8C5729;--pz-hi:#A86F3A;--pz-lo:#6E421C;--pz-edge:#3B200B;--pz-cut:#5A3413;--pz-b1:#1C0D03;--pz-b2:#40240D;--pz-lip:#BD8850;--pz-you:#F2B52B;--pz-g:#B795F2}' +
      '.pz-head{flex:none;display:flex;align-items:center;gap:12px;position:relative;z-index:4;pointer-events:none}' +
      '.pz-seat{flex:none;position:relative;height:var(--pz-seat,84px);width:var(--pz-seat,84px);will-change:transform}' +
      '.pz-seat .gx-pal{display:block;height:100%}' +
      '.pz-say{flex:1;min-width:0;margin:0;font:900 clamp(20px,5.6vw,34px)/1.1 var(--display);letter-spacing:-.03em;color:var(--gi);text-wrap:balance}' +
      '.pz-say small{display:block;margin-top:3px;font:700 16px/1.25 var(--body);letter-spacing:0}' +
      '.pz-q{pointer-events:auto;font:900 22px/1 var(--display)!important}' +
      '.pz-stage{position:relative;flex:1 1 0;min-height:0;touch-action:none}' +
      '.pz-svg{position:absolute;left:0;top:0;width:100%;height:100%;display:block;overflow:visible}' +
      '.pz-svgd{will-change:transform}' +
      '.pz-svg text{font-family:var(--display);font-weight:900;letter-spacing:-.03em}' +
      '.pz-hits{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}' +
      '.pz-pit{position:absolute;pointer-events:auto;border-radius:50%;background:transparent;border:0;padding:0;margin:0;' +
        'cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent}' +
      '.pz-pit[aria-disabled="true"]{cursor:default}' +
      '.pz-pit:focus-visible{outline:4px solid var(--gi);outline-offset:3px}' +
      '.pz-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}' +
      '@keyframes pzpop{0%{transform:scale(1)}40%{transform:scale(1.28)}100%{transform:scale(1)}}' +
      '@keyframes pzshake{0%,100%{transform:none}30%{transform:translateX(-5px)}70%{transform:translateX(5px)}}' +
      '@keyframes pzglow{0%,100%{opacity:.35}50%{opacity:1}}' +
      '.pz-cnt{transform-box:fill-box;transform-origin:50% 50%}.pz-cnt.pop{animation:pzpop .2s ease-out}.pz-cnt.no{animation:pzshake .3s ease-out}' +
      '.pz-rim{transition:opacity .2s}.pz-wait .pz-rim[data-rim="you"]{opacity:.35}' +
      '.pz-glow{animation:pzglow 1.1s ease-in-out 4}' +                                    /* four breaths, then it stays lit */
      '.pz-reduced .pz-cnt,.pz-reduced .pz-glow{animation:none}' +
      '@media(prefers-reduced-motion:reduce){.pz-cnt,.pz-glow{animation:none!important}}' +
      /* the rules, behind the "?" */
      '.pz-rules svg{display:block;width:96px;height:52px}.pz-rules{display:grid;gap:14px;margin:0;padding:0;list-style:none}.pz-rules li{display:grid;grid-template-columns:96px minmax(0,1fr);gap:14px;align-items:center;font:600 17px/1.35 var(--body);color:var(--text)}' +
      '@media(max-width:380px),(max-height:700px){.pz-rules{gap:9px}.pz-rules li{font-size:16px;grid-template-columns:78px minmax(0,1fr);gap:11px}.pz-rules svg{width:78px;height:42px}.pz-cred{margin-top:9px}}' +
      '.pz-rules b{font-weight:900}.pz-cred{margin:14px 0 0;font:500 14px/1.4 var(--body);color:var(--muted)}';
    document.head.appendChild(s);
  }

  /* ---------------------------------------------------------------- one clock
     Every wait and every flight runs on one requestAnimationFrame clock with delta time
     (clamped at 50 ms), and it stops while the page is hidden — a hidden tab changes nothing. */
  function pzClock() {
    var vt = 0, last = 0, raf = 0, dead = false, held = false, q = [], tw = [];
    function frame(ts) {
      raf = 0;
      if (dead || held) { last = 0; return; }
      var dt = last ? Math.min(100, ts - last) : 16;
      last = ts; vt += dt;
      var i;
      for (i = 0; i < tw.length;) {
        var t = tw[i], p = Math.min(1, (vt - t.at) / t.dur);
        if (p >= 0) t.fn(p);
        if (p >= 1) { tw.splice(i, 1); if (t.end) t.end(); } else i++;
      }
      for (i = 0; i < q.length;) {
        if (q[i].at <= vt) { var f = q.splice(i, 1)[0]; f.fn(); } else i++;
      }
      if (q.length || tw.length) kick(); else last = 0;
    }
    function kick() { if (!raf && !dead && document.visibilityState !== 'hidden') raf = requestAnimationFrame(frame); }
    function onVis() {
      if (document.visibilityState === 'hidden') { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; }
      else kick();
    }
    document.addEventListener('visibilitychange', onVis);
    return {
      now: function () { return vt; },
      wait: function (ms, fn) { q.push({ at: vt + ms, fn: fn }); kick(); },
      tween: function (ms, fn, end, delay) { tw.push({ at: vt + (delay || 0), dur: Math.max(1, ms), fn: fn, end: end }); kick(); },
      clear: function () { q = []; tw = []; },
      busy: function () { return q.length + tw.length; },
      hold: function (on) { held = !!on; if (!held) kick(); },
      kill: function () { dead = true; q = []; tw = []; if (raf) cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', onVis); }
    };
  }

  /* ---------------------------------------------------------------- the board
     Drawn by the app in SVG, in CSS pixels (the viewBox is the stage), so a 20 px number is 20 px.
     n cups a side; one persistent <use> per shell, so a shell is the same shell from the cup to
     the hand to the store. */
  var pzSeq = 0;
  var SVGNS = 'http://www.w3.org/2000/svg';
  function f1(x) { return (+x).toFixed(1); }
  function pzBoard(stage, n, total, cfg) {
    var uid = 'pzb' + (++pzSeq), N = 2 * n;
    /* two layers: the carved board, painted once per layout, and everything that moves above it
       on its own composited layer — so a flying shell never repaints the wood */
    var svgB = document.createElementNS(SVGNS, 'svg'), svg = document.createElementNS(SVGNS, 'svg');
    svgB.setAttribute('class', 'pz-svg pz-svgb'); svgB.setAttribute('aria-hidden', 'true'); svgB.setAttribute('data-pz-board', '');
    svg.setAttribute('class', 'pz-svg pz-svgd'); svg.setAttribute('aria-hidden', 'true');
    var hits = el('div', 'pz-hits');
    stage.appendChild(svgB); stage.appendChild(svg); stage.appendChild(hits);
    var G = function (cls, to) { var g = document.createElementNS(SVGNS, 'g'); if (cls) g.setAttribute('class', cls); (to || svg).appendChild(g); return g; };
    var gBoard = G('', svgB), gUnder = G(), gShell = G('pz-shells'), gBadge = G(), gOver = G(), gFly = G();
    var L = null, pitsNow = [], storeNow = { you: 0, gattu: 0 };
    var at = { pit: [], you: [], gattu: [], hand: [] };     /* shell ids by place */
    for (var a0 = 0; a0 < N; a0++) at.pit.push([]);
    var sh = [];                                             /* {node, x, y, rot, s, vis} */
    var btns = [];

    function hash(k) { var x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
    function clamp(a, x, b) { return Math.max(a, Math.min(b, x)); }

    function layout() {
      var w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return false;
      var vert = h > w * 1.02, P = [], S = {}, i, bw, bh, bx, by, rx, ry, cd, pad;
      if (!vert) {
        var u = Math.min((w - 4) / (n + 3.96), 132), st = u * 1.72;
        rx = u * 0.44; cd = clamp(26, u * 0.4, 46); pad = clamp(8, u * 0.17, 20);
        ry = Math.min(rx * 1.6, (h - 16 - 2 * pad - 2 * cd - 28) / 4);
        rx = Math.min(rx, ry * 1.7);
        bw = u * (n + 3.96); bh = 4 * ry + 2 * cd + 2 * pad + 28; bx = (w - bw) / 2; by = Math.max(4, (h - 8 - bh) * 0.42);
        for (i = 0; i < N; i++) {
          var col = i < n ? i : N - 1 - i;
          P.push({ x: bx + u * 0.26 + st + (col + 0.5) * u, y: i < n ? by + bh - pad - cd - 8 - ry : by + pad + cd + 8 + ry,
                   cx: 0, cy: i < n ? by + bh - pad - cd / 2 : by + pad + cd / 2 });
          P[i].cx = P[i].x;
        }
        ['you', 'gattu'].forEach(function (who) {
          var sx = who === 'you' ? bx + u * 0.2 + st / 2 : bx + bw - u * 0.2 - st / 2, sry = bh / 2 - pad - 4, sc = clamp(20, u * 0.34, 38);
          S[who] = { x: sx, y: by + bh / 2, rx: st * 0.44, ry: sry, hx: sx, hy: by + bh / 2 + sry * 0.22, hrx: st * 0.38, hry: sry * 0.62, nx: sx, ny: by + bh / 2 - sry * 0.62, fs: sc };
        });
      } else {
        var cy = (h - 14) / (n + 3.2), mid;
        ry = cy * 0.44; cd = clamp(26, ry * 1.12, 46); pad = clamp(8, cy * 0.2, 20); mid = Math.max(20, ry);
        rx = Math.min(ry * (w > 600 ? 2.1 : 1.75), (w - 4 - 2 * pad - 2 * cd - 14 - mid) / 4);
        bw = 2 * pad + 2 * cd + 14 + mid + 4 * rx; bh = cy * (n + 3.2); bx = (w - bw) / 2; by = (h - 8 - bh) / 2;
        for (i = 0; i < N; i++) {
          var mine = i < n, row = mine ? n - 1 - i : i - n;
          P.push({ x: mine ? bx + bw - pad - cd - 7 - rx : bx + pad + cd + 7 + rx, y: by + cy * (1.6 + 0.5 + row),
                   cx: mine ? bx + bw - pad - cd / 2 : bx + pad + cd / 2, cy: 0 });
          P[i].cy = P[i].y;
        }
        ['you', 'gattu'].forEach(function (who) {
          var srx = bw / 2 - pad - 6, sy = who === 'gattu' ? by + cy * 0.84 : by + bh - cy * 0.84;
          S[who] = { x: bx + bw / 2, y: sy, rx: srx, ry: cy * 0.6, hx: bx + bw / 2 + srx * 0.26, hy: sy, hrx: srx * 0.6, hry: cy * 0.46, nx: bx + bw / 2 - srx * 0.6, ny: sy, fs: clamp(22, cy * 0.5, 40) };
        });
      }
      L = { vert: vert, P: P, S: S, rx: rx, ry: ry, cd: cd, bx: bx, by: by, bw: bw, bh: bh, w: w, h: h };
      L.shell = clamp(0.55, Math.min(rx / 36, ry / 26), 1.6);
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      svgB.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      drawBoard(); placeButtons(); drawBadges(); snapAll();
      return true;
    }

    /* the wood: a slab with a solid edge, broad grain, a carved border of small triangles, deep cups */
    function drawBoard() {
      var o = [], i, rnd = 7, B = L, R = Math.min(B.bw, B.bh) * 0.13;
      function rr() { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; }
      function rect(d, extra) { return '<rect x="' + f1(B.bx + d) + '" y="' + f1(B.by + d) + '" width="' + f1(B.bw - 2 * d) + '" height="' + f1(B.bh - 2 * d) + '" rx="' + f1(Math.max(4, R - d * 0.8)) + '" ' + extra + '/>'; }
      o.push('<defs>' +
        '<radialGradient id="' + uid + 'b" cx=".5" cy=".3" r=".78"><stop offset="0" style="stop-color:var(--pz-b1)"/><stop offset=".62" style="stop-color:var(--pz-b1)"/><stop offset="1" style="stop-color:var(--pz-b2)"/></radialGradient>' +
        '<clipPath id="' + uid + 'k">' + rect(0, '') + '</clipPath>' +
        /* a cowrie, belly up (the toothed mouth) and back up (the ring): shells fall both ways */
        '<g id="' + uid + 'c0"><ellipse cx="1" cy="3" rx="11.4" ry="7.6" fill="#1C0D03" opacity=".4"/>' +
          '<path d="M-11.4 .3C-11.4-5.6-5.8-8.4 .6-8.2 7-8 11.4-4.6 11.4 0 11.4 4.6 7 8 .6 8.2-5.8 8.4-11.4 6-11.4 .3Z" fill="#FFF6E3" stroke="#A9794A" stroke-width="1.1"/>' +
          '<path d="M-9.4 .4C-4-1.9 4.6-1.7 9.6 .5 4.6 2.2-4 2.4-9.4 .4Z" fill="#6E4323"/>' +
          '<path d="M-6-1.4l-.7-2.6M-3-2l-.4-3M.2-2.1V-5.2M3.4-1.9l.4-2.9M6.4-1.3l.8-2.4M-6 1.8l-.7 2.4M-3 2.2l-.4 2.8M.2 2.3v3M3.4 2.1l.4 2.8M6.4 1.7l.8 2.2" stroke="#C79A63" stroke-width="1.15" stroke-linecap="round" fill="none"/></g>' +
        '<g id="' + uid + 'c1"><ellipse cx="1" cy="3" rx="11.4" ry="7.6" fill="#1C0D03" opacity=".4"/>' +
          '<path d="M-11.4 .3C-11.4-5.6-5.8-8.4 .6-8.2 7-8 11.4-4.6 11.4 0 11.4 4.6 7 8 .6 8.2-5.8 8.4-11.4 6-11.4 .3Z" fill="#FBEBCB" stroke="#A9794A" stroke-width="1.1"/>' +
          '<ellipse cx=".3" cy="-.4" rx="7.4" ry="4.9" fill="#EDE6DC" stroke="#E0A030" stroke-width="1.7"/><ellipse cx="-2" cy="-2.6" rx="3.3" ry="1.2" fill="#fff"/></g>' +
        /* the hand: a cupped palm, seen from above */
        '<g id="' + uid + 'hd"><path d="M-24 6C-31-1-31-9-26-10-21-11-18-5-15-2M-13-8V-25M-3-9V-31M7-9V-29M16-5V-21" fill="none" stroke="#8D5430" stroke-width="12.6" stroke-linecap="round"/><path d="M-24 6C-31-1-31-9-26-10-21-11-18-5-15-2M-13-8V-25M-3-9V-31M7-9V-29M16-5V-21" fill="none" stroke="#C98C5E" stroke-width="9.4" stroke-linecap="round"/>' +
          '<path d="M-19-6C-19-15 21-15 22-4 23 12 14 25 2 25-12 25-20 11-19-6Z" fill="#C98C5E" stroke="#8D5430" stroke-width="1.6"/><path d="M-12 2C-4-5 10-5 16 3" fill="none" stroke="#A86B42" stroke-width="2" stroke-linecap="round"/></g>' +
        '</defs>');
      o.push('<rect x="' + f1(B.bx) + '" y="' + f1(B.by + 8) + '" width="' + f1(B.bw) + '" height="' + f1(B.bh) + '" rx="' + f1(R) + '" fill="var(--pz-edge)"/>');
      o.push(rect(0, 'fill="var(--pz-w)"'));
      /* the grain, broad and quiet, along the board */
      o.push('<g clip-path="url(#' + uid + 'k)">');
      for (i = 0; i < 9; i++) {
        var t = (i + 0.3 + rr() * 0.5) / 9, wv = (rr() - 0.5) * 26, sw = 2 + rr() * 5, c = i % 3 === 1 ? 'var(--pz-hi)' : 'var(--pz-lo)', op = i % 3 === 1 ? 0.5 : 0.34;
        if (!B.vert) { var gy = B.by + t * B.bh; o.push('<path d="M' + f1(B.bx - 4) + ' ' + f1(gy) + 'C' + f1(B.bx + B.bw * 0.3) + ' ' + f1(gy + wv) + ' ' + f1(B.bx + B.bw * 0.7) + ' ' + f1(gy - wv) + ' ' + f1(B.bx + B.bw + 4) + ' ' + f1(gy + wv * 0.3) + '" stroke="' + c + '" stroke-width="' + f1(sw) + '" fill="none" opacity="' + op + '"/>'); }
        else { var gx = B.bx + t * B.bw; o.push('<path d="M' + f1(gx) + ' ' + f1(B.by - 4) + 'C' + f1(gx + wv) + ' ' + f1(B.by + B.bh * 0.3) + ' ' + f1(gx - wv) + ' ' + f1(B.by + B.bh * 0.7) + ' ' + f1(gx + wv * 0.3) + ' ' + f1(B.by + B.bh + 4) + '" stroke="' + c + '" stroke-width="' + f1(sw) + '" fill="none" opacity="' + op + '"/>'); }
      }
      o.push('</g>');
      o.push(rect(2, 'fill="none" stroke="var(--pz-hi)" stroke-width="3" opacity=".9"'));
      /* the groove between the two sides, with a carved flower at its middle */
      var mx = B.bx + B.bw / 2, my = B.by + B.bh / 2, g0, g1, tri = '', k, sp = 15;
      if (!B.vert) { g0 = B.P[0].x - B.rx; g1 = B.P[n - 1].x + B.rx; } else { g0 = B.P[n].y - B.ry; g1 = B.P[N - 1].y + B.ry; }
      for (k = g0 + 8; k < g1 - 6; k += sp) tri += B.vert ? 'M' + f1(mx - 5) + ' ' + f1(k) + 'l5 5 5-5M' + f1(mx) + ' ' + f1(k + 9) + 'h.1' : 'M' + f1(k) + ' ' + f1(my - 5) + 'l5 5-5 5M' + f1(k + 10) + ' ' + f1(my) + 'h.1';
      if ((B.vert ? B.P[0].x - B.P[n].x - 2 * B.rx : B.P[0].y - B.P[n].y - 2 * B.ry) > 15) o.push('<path d="' + tri + '" fill="none" stroke="var(--pz-cut)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>');
      /* cups and stores: a lit lip below, a dark lip above, and the hollow */
      function bowl(x, y, rx, ry, big) {
        var d = big ? 5 : 4;
        return '<ellipse cx="' + f1(x) + '" cy="' + f1(y + 3) + '" rx="' + f1(rx + d) + '" ry="' + f1(ry + d) + '" fill="var(--pz-hi)"/>' +
          '<ellipse cx="' + f1(x) + '" cy="' + f1(y - 1) + '" rx="' + f1(rx + d - 1) + '" ry="' + f1(ry + d - 1) + '" fill="var(--pz-lo)"/>' +
          '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="' + f1(rx) + '" ry="' + f1(ry) + '" fill="url(#' + uid + 'b)"/>' +
          '<path d="M' + f1(x - rx * 0.82) + ' ' + f1(y + ry * 0.5) + 'A' + f1(rx * 0.95) + ' ' + f1(ry * 0.95) + ' 0 0 0 ' + f1(x + rx * 0.82) + ' ' + f1(y + ry * 0.5) + '" fill="none" stroke="var(--pz-lip)" stroke-width="' + (big ? 3 : 2.4) + '" stroke-linecap="round" opacity=".55"/>';
      }
      for (i = 0; i < N; i++) o.push(bowl(B.P[i].x, B.P[i].y, B.rx, B.ry, false));
      o.push(bowl(B.S.you.x, B.S.you.y, B.S.you.rx, B.S.you.ry, true), bowl(B.S.gattu.x, B.S.gattu.y, B.S.gattu.rx, B.S.gattu.ry, true));
      gBoard.innerHTML = o.join('');
      /* the shells, made once */
      if (!sh.length) {
        for (k = 0; k < total; k++) {
          var u = document.createElementNS(SVGNS, 'use');
          u.setAttribute('href', '#' + uid + 'c' + (hash(k + 40) < 0.42 ? 1 : 0));
          u.style.display = 'none';
          gShell.appendChild(u);
          sh.push({ node: u, x: 0, y: 0, rot: Math.round(hash(k + 1) * 180), s: 1, vis: false, at: '' });
        }
      }
    }

    function placeButtons() {
      hits.innerHTML = ''; btns = [];
      for (var i = 0; i < n; i++) {
        var b = el('button', 'pz-pit'), p = L.P[i];
        b.type = 'button'; b.setAttribute('data-pit', String(i)); b.tabIndex = i === 0 ? 0 : -1;
        /* the number beside a cup is part of the cup: a finger on either picks it */
        var x0 = p.x - L.rx, x1 = p.x + L.rx, y0 = p.y - L.ry, y1 = p.y + L.ry;
        if (L.vert) x1 = p.cx + L.cd / 2; else y1 = p.cy + L.cd / 2;
        var bw = Math.max(48, x1 - x0 + 4), bh = Math.max(L.vert ? 44 : 48, y1 - y0 + (L.vert ? 4 : 2));
        b.style.left = f1((x0 + x1) / 2 - bw / 2) + 'px'; b.style.top = f1((y0 + y1) / 2 - bh / 2) + 'px';
        b.style.width = f1(bw) + 'px'; b.style.height = f1(bh) + 'px';
        b.style.borderRadius = Math.round(Math.min(bw, bh) / 2) + 'px';
        hits.appendChild(b); btns.push(b);
      }
      if (cfg.onButtons) cfg.onButtons(btns);
    }

    /* where shell number k of a place rests: a sunflower packing, so a handful looks thrown in,
       not laid on a grid; above 12 a heap (a second layer, the rest underneath) */
    function slot(place, k, count) {
      var c, rx, ry, sc = L.shell, store = place === 'you' || place === 'gattu', ang, rad;
      if (store) {
        c = L.S[place]; sc *= 0.86; ang = k * 2.39996 + 0.3; rad = Math.sqrt((k + 0.5) / (Math.max(40, count) + 0.5));
        return { x: c.hx + Math.cos(ang) * rad * Math.max(4, c.hrx - 9 * sc), y: c.hy + Math.sin(ang) * rad * Math.max(3, c.hry - 6 * sc), s: sc, vis: true };
      }
      c = L.P[place]; rx = L.rx; ry = L.ry;
      if (k >= 12) {
        if (k >= 20) return { x: c.x, y: c.y, s: sc, vis: false };
        var j = k - 12, a2 = j * 2.39996 + 0.7, r2 = 0.42 * Math.sqrt((j + 0.5) / 8);
        return { x: c.x + Math.cos(a2) * r2 * rx * 0.8, y: c.y - ry * 0.12 + Math.sin(a2) * r2 * ry * 0.8, s: sc, vis: true };
      }
      ang = k * 2.39996 + place * 0.9; rad = (count > 12 ? 0.92 : 0.86) * Math.sqrt((k + 0.55) / 12.55);
      if (count <= 3) rad *= 1.25;
      return { x: c.x + Math.cos(ang) * rad * (rx - 9 * sc), y: c.y + Math.sin(ang) * rad * (ry - 6 * sc), s: sc, vis: true };
    }
    function put(id, x, y, s, vis, lift) {
      var o = sh[id];
      if (!o) return;
      o.x = x; o.y = y; o.s = s;
      if (o.vis !== vis) { o.vis = vis; o.node.style.display = vis ? '' : 'none'; }
      o.node.setAttribute('transform', 'translate(' + f1(x) + ' ' + f1(y - (lift || 0)) + ') rotate(' + o.rot + ') scale(' + (s * (lift ? 1.12 : 1)).toFixed(3) + ')');
    }
    function snapPlace(place, lift) {
      var list = place === 'hand' ? at.hand : (place === 'you' || place === 'gattu') ? at[place] : at.pit[place];
      for (var k = 0; k < list.length; k++) {
        if (place === 'hand') held(list[k], k);
        else { var p = slot(place, k, list.length); put(list[k], p.x, p.y, p.s, p.vis, lift); }
        sh[list[k]].at = String(place);
      }
    }
    function snapAll() {
      if (!L) return;
      for (var i = 0; i < N; i++) snapPlace(i);
      snapPlace('you'); snapPlace('gattu'); snapPlace('hand');
    }
    /* put the shells where a state says, without animation */
    function setState(pits, store) {
      pitsNow = pits.slice(); storeNow = { you: store.you, gattu: store.gattu };
      var id = 0, i, k;
      at = { pit: [], you: [], gattu: [], hand: [] };
      for (i = 0; i < N; i++) { at.pit.push([]); for (k = 0; k < pits[i]; k++) at.pit[i].push(id++); }
      for (k = 0; k < store.you; k++) at.you.push(id++);
      for (k = 0; k < store.gattu; k++) at.gattu.push(id++);
      while (id < total) { if (sh[id]) put(id, -50, -50, 0.01, false); id++; }
      if (L) { snapAll(); drawBadges(); }
    }

    var hand = { x: 0, y: 0, who: 'you' };
    function held(id, k) { put(id, hand.x + ((k % 4) - 1.5) * 9 * L.shell, hand.y + ((k >> 2) % 3 - 0.6) * 8 * L.shell, L.shell * 0.95, k < 16); }
    function handAt(i) { var p = L.P[i]; return { x: p.x + (L.vert ? 0 : 0), y: p.y - L.ry * 0.55 - 10 * L.shell }; }

    /* ---------------- the numbers: a disc beside every cup, the store's count in the store */
    function disc(x, y, r, fill, txt, fs, cls, attr) {
      return '<g ' + (attr || '') + '><g class="' + (cls || '') + '"><circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r) + '" fill="' + fill + '"/>' +
        '<text x="' + f1(x) + '" y="' + f1(y + fs * 0.35) + '" text-anchor="middle" font-size="' + f1(fs) + '" fill="#14161A">' + txt + '</text></g></g>';
    }
    function drawBadges() {
      if (!L) return;
      var o = [], i, p;
      for (i = 0; i < N; i++) {
        p = L.P[i];
        o.push('<ellipse class="pz-rim" data-rim="' + (i < n ? 'you' : 'gattu') + '" data-at="' + i + '" cx="' + f1(p.x) + '" cy="' + f1(p.y) + '" rx="' + f1(L.rx + 2) + '" ry="' + f1(L.ry + 2) + '" fill="none" stroke="' + (i < n ? 'var(--pz-you)' : 'var(--pz-g)') + '" stroke-width="' + (i < n ? 4 : 2.5) + '"/>');
        o.push(disc(p.cx, p.cy, L.cd / 2, i < n ? 'var(--pz-you)' : 'var(--pz-g)', pitsNow[i] || 0, L.cd * 0.62, 'pz-cnt', 'data-count="' + i + '"'));
      }
      ['gattu', 'you'].forEach(function (who) {
        var s = L.S[who], fs = s.fs, w = fs * 2.1, h = fs * 1.28;
        o.push('<g data-store="' + who + '"><g class="pz-cnt"><rect x="' + f1(s.nx - w / 2) + '" y="' + f1(s.ny - h / 2) + '" width="' + f1(w) + '" height="' + f1(h) + '" rx="' + f1(h / 2.6) + '" fill="' + (who === 'you' ? 'var(--pz-you)' : 'var(--pz-g)') + '"/>' +
          '<text x="' + f1(s.nx) + '" y="' + f1(s.ny + fs * 0.36) + '" text-anchor="middle" font-size="' + f1(fs) + '" fill="#14161A" data-score="' + who + '">' + storeNow[who] + '</text></g></g>');
      });
      gBadge.innerHTML = o.join('');
    }
    function pop(g, cls) { if (!g) return; g.classList.remove('pop', 'no'); void g.getBoundingClientRect(); g.classList.add(cls || 'pop'); }
    function countOf(i) { return gBadge.querySelector('[data-count="' + i + '"]'); }
    function setCount(i, v, quiet) { pitsNow[i] = v; var g = countOf(i); if (!g) return; g.querySelector('text').textContent = v; if (!quiet) pop(g.firstChild); }
    function setStore(who, v) { storeNow[who] = v; var g = gBadge.querySelector('[data-store="' + who + '"]'); if (!g) return; g.querySelector('text').textContent = v; pop(g.firstChild); if (cfg.onStore) cfg.onStore(who, v); }

    function ring(i, d, extra) { var p = L.P[i]; return '<ellipse cx="' + f1(p.x) + '" cy="' + f1(p.y) + '" rx="' + f1(L.rx + d) + '" ry="' + f1(L.ry + d) + '" fill="none" ' + extra + '/>'; }
    function plus(i, cap) {
      var p = L.P[i], fs = clamp(24, L.ry * 0.9, 44), w = fs * (cap > 9 ? 2.1 : 1.6), h = fs * 1.3;
      return '<g data-ghost-cap="' + cap + '"><rect x="' + f1(p.x - w / 2) + '" y="' + f1(p.y - h / 2) + '" width="' + f1(w) + '" height="' + f1(h) + '" rx="' + f1(h / 2.6) + '" fill="#FFFDF8"/><text x="' + f1(p.x) + '" y="' + f1(p.y + fs * 0.36) + '" text-anchor="middle" font-size="' + f1(fs) + '" fill="#14161A">+' + cap + '</text></g>';
    }

    /* ---------------- where a sowing goes: the numbers, the last cup, the kasi. `show` 3 = all of
       it, 2 = the last cup only, 1 = nothing but the cup picked up */
    function preview(res, show) {
      var o = [], m = res.move, seen = {}, i, p, q;
      snapAll(); snapPlace(m.pit, 7 + L.ry * 0.12);
      o.push(ring(m.pit, 5, 'stroke="#FFFDF8" stroke-width="5"'));
      if (show >= 3) for (i = 0; i < m.trail.length; i++) {
        p = m.trail[i]; if (seen[p]) continue; seen[p] = 1;
        q = L.P[p]; var r = clamp(11, L.ry * 0.36, 17), x = q.x, y = q.y;
        if (L.vert) x += (p < n ? -1 : 1) * L.rx * 0.92; else y += (p < n ? -1 : 1) * L.ry * 0.72;
        if (i < m.trail.length - 1) o.push(disc(x, y, r, '#FFFDF8', i + 1, r * 1.3));
      }
      if (show >= 2) {
        o.push(ring(m.last, 6, 'data-ghost-last="' + m.last + '" stroke="#FFFDF8" stroke-width="6"'));
        q = L.P[m.last]; var fr = clamp(14, L.ry * 0.5, 24);
        o.push('<g>' + disc(L.vert ? q.x + (m.last < n ? -1 : 1) * L.rx * 0.92 : q.x, L.vert ? q.y : q.y + (m.last < n ? -1 : 1) * L.ry * 0.7, show >= 3 ? fr : fr * 0.6, '#FFFDF8', show >= 3 ? m.trail.length : '', fr * 1.2) + '</g>');
      }
      if (show >= 3 && m.capPit >= 0) {
        o.push(ring(m.next, 3, 'stroke="#FFFDF8" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round"'));
        o.push(ring(m.capPit, 5, 'class="pz-glow" stroke="var(--ok)" stroke-width="7"') + plus(m.capPit, m.cap));
      }
      gOver.innerHTML = o.join('');
      gOver.setAttribute('data-preview', String(m.pit));
    }
    function clearPreview() { if (!gOver.hasAttribute('data-preview')) return; gOver.innerHTML = ''; gOver.removeAttribute('data-preview'); snapAll(); }

    /* a numbered trail that stays still — the reduced-motion way to follow a move */
    function numberedTrail(m) {
      var o = [], r = clamp(12, L.ry * 0.42, 20);
      for (var i = 0; i < m.trail.length && i < 28; i++) { var q = L.P[m.trail[i]]; o.push(disc(q.x + (i >= N ? r : 0), q.y, r, '#FFFDF8', i + 1, r * 1.2)); }
      gOver.innerHTML = o.join('');
    }
    /* the one glowing cup of a first game */
    function glow(i) {
      var g = gUnder.querySelector('[data-hl]'); if (g) g.remove();
      if (i == null || i < 0) return;
      gUnder.insertAdjacentHTML('beforeend', '<g data-hl="' + i + '">' + ring(i, 11, 'class="pz-glow" stroke="#FFFDF8" stroke-width="9"') + '</g>');
    }
    function nope(i) { pop(countOf(i) && countOf(i).firstChild, 'no'); }

    function arcTo(id, x1, y1, s1, ms, delay, clock, end, bounce) {
      var o = sh[id], x0 = o.x, y0 = o.y, h = Math.max(20, Math.hypot(x1 - x0, y1 - y0) * 0.35), s0 = o.s;
      clock.tween(ms, function (p) {
        var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        put(id, x0 + (x1 - x0) * e, y0 + (y1 - y0) * e - Math.sin(Math.PI * p) * h, s0 + (s1 - s0) * e, true);
      }, end, delay);
    }

    /* ---------------- the move, played out: lift into the hand, one shell a cup, the kasi */
    function play(res, clock, o, done) {
      var m = res.move, reduced = o.reduced, log = o.log || [], step = function () { return o.fast() ? 55 : 165; };
      clearPreview(); gUnder.innerHTML = ''; gOver.innerHTML = '';
      var from = at.pit[m.pit], mine = m.who === 'you';
      at.pit[m.pit] = [];
      at.hand = from.slice();
      if (reduced) {
        /* no motion: the shells are simply where they go, and the path is numbered */
        for (var t = 0; t < m.trail.length; t++) { at.pit[m.trail[t]].push(at.hand.shift()); log.push({ pit: m.trail[t], t: clock.now() }); }
        pitsNow = m.sown.slice(); pitsNow[m.pit] = m.sown[m.pit];
        if (m.capPit >= 0) pitsNow[m.capPit] = m.cap;
        numberedTrail(m);
        snapAll(); drawBadges(); sfx('tap');
        clock.wait(o.fast() ? 250 : 750, function () { capture(res, clock, o, done); });
        return;
      }
      var h0 = handAt(m.pit), liftMs = o.fast() ? 100 : 240;
      hand.x = h0.x; hand.y = h0.y; hand.who = m.who;
      gUnder.innerHTML = mine ? '<use data-hand href="#' + uid + 'hd"/>' : '';
      gFly.innerHTML = '<g data-left>' + disc(0, 0, clamp(13, L.ry * 0.42, 20), '#FFFDF8', from.length, clamp(16, L.ry * 0.52, 25)) + '</g>';
      var handNode = gUnder.querySelector('[data-hand]'), left = gFly.querySelector('[data-left]');
      function draw() {
        if (handNode) handNode.setAttribute('transform', 'translate(' + f1(hand.x) + ' ' + f1(hand.y + 4 * L.shell) + ') scale(' + (L.shell * 1.12).toFixed(2) + ')');
        left.setAttribute('transform', 'translate(' + f1(hand.x + 30 * L.shell) + ' ' + f1(hand.y - 24 * L.shell) + ')');
        left.querySelector('text').textContent = at.hand.length;
        if (o.onHand) o.onHand(hand.x, hand.y, m.who);
      }
      draw();
      setCount(m.pit, 0, true);
      sfx('tap');
      from.forEach(function (id, k) { arcTo(id, h0.x + ((k % 4) - 1.5) * 9 * L.shell, h0.y + ((k >> 2) % 3 - 0.6) * 8 * L.shell, L.shell * 0.95, liftMs, k * 10, clock); });
      var k = 0;
      function moveHand(i2, ms) {
        var a = handAt(i2), x0 = hand.x, y0 = hand.y;
        clock.tween(ms, function (p) {
          var e = p * (2 - p);
          hand.x = x0 + (a.x - x0) * e; hand.y = y0 + (a.y - y0) * e - Math.sin(Math.PI * p) * 6;
          for (var j = 0; j < at.hand.length; j++) held(at.hand[j], j);
          draw();
        });
      }
      function drop() {
        if (k >= m.trail.length) {
          gFly.innerHTML = '';
          if (handNode) clock.tween(140, function (p) { handNode.setAttribute('opacity', f1(1 - p)); }, function () { if (handNode.parentNode) handNode.remove(); });
          if (o.onHand) o.onHand(null, null, m.who);
          clock.wait(o.fast() ? 60 : 200, function () { capture(res, clock, o, done); });
          return;
        }
        var s = step(), pit = m.trail[k], id = at.hand.shift(), last = k === m.trail.length - 1;
        at.pit[pit].push(id);
        var sp = slot(pit, at.pit[pit].length - 1, at.pit[pit].length);
        arcTo(id, sp.x, sp.y, sp.s, s * 0.8, 0, clock, function () { snapPlace(pit); });
        log.push({ pit: pit, t: clock.now() });
        clock.wait(s * 0.8, function () { setCount(pit, pitsNow[pit] + 1); sfx('tap'); });
        k++;
        draw();
        if (!last) moveHand(m.trail[k], s * 0.92);
        clock.wait(s, drop);
      }
      clock.wait(liftMs + 40, function () { moveHand(m.trail[0], step() * 0.7); clock.wait(step() * 0.7, drop); });
    }
    function capture(res, clock, o, done) {
      var m = res.move;
      gUnder.innerHTML = ''; gOver.innerHTML = '';
      if (m.capPit < 0) return packUp(res, clock, o, done);
      var ids = at.pit[m.capPit], who = m.who, S = L.S[who], big = clamp(34, L.ry * 1.3, 64);
      at.pit[m.capPit] = [];
      gOver.innerHTML = ring(m.next, 3, 'stroke="#FFFDF8" stroke-width="3.5" stroke-dasharray="3 9" stroke-linecap="round"') + ring(m.capPit, 5, 'stroke="' + (who === 'you' ? 'var(--ok)' : 'var(--pz-g)') + '" stroke-width="8"');
      if (o.onCapture) o.onCapture(m);
      clock.wait(o.reduced ? 400 : (o.fast() ? 250 : 560), function () {
        sfx('coin');
        var base = at[who].length;
        ids.forEach(function (id, j) {
          at[who].push(id);
          gShell.appendChild(sh[id].node);
          var sp = slot(who, base + j, base + ids.length);
          if (o.reduced) put(id, sp.x, sp.y, sp.s, true);
          else arcTo(id, sp.x, sp.y, sp.s, o.fast() ? 280 : 560, j * (o.fast() ? 15 : 45), clock);
        });
        setCount(m.capPit, 0, true);
        var p = L.P[m.capPit], x0 = p.x, y0 = p.y;
        gFly.innerHTML = '<g data-plus><text x="0" y="0" text-anchor="middle" font-size="' + f1(big) + '" fill="#FFFDF8" stroke="#14161A" stroke-width="' + f1(big * 0.16) + '" paint-order="stroke" stroke-linejoin="round">+' + m.cap + '</text></g>';
        var fly = gFly.firstChild, to = function (e) { fly.setAttribute('transform', 'translate(' + f1(x0 + (S.hx - x0) * e) + ' ' + f1(y0 + (S.hy - y0) * e + big * 0.35) + ')'); };
        if (o.reduced) to(0); else { to(0); clock.tween(o.fast() ? 300 : 640, function (q) { to(q < 0.25 ? 0 : (q - 0.25) / 0.75 * (2 - (q - 0.25) / 0.75)); }); }
        clock.wait(o.reduced ? 0 : (o.fast() ? 280 : 600), function () { setStore(who, storeNow[who] + m.cap); });
        clock.wait(o.reduced ? 900 : (o.fast() ? 450 : 900 + ids.length * 45), function () { gOver.innerHTML = ''; gFly.innerHTML = ''; packUp(res, clock, o, done); });
      });
    }
    function packUp(res, clock, o, done) {
      if (!res.packed) { finishMove(res); return done(); }
      if (o.onPack) o.onPack(res);
      clock.wait(o.fast() ? 200 : 700, function () {
        sfx('coin');
        for (var i = 0; i < N; i++) {
          var who = i < n ? 'you' : 'gattu', ids = at.pit[i];
          at.pit[i] = [];
          ids.forEach(function (id, j) {
            at[who].push(id);
            gShell.appendChild(sh[id].node);
            var sp = slot(who, at[who].length - 1, at[who].length);
            if (o.reduced) put(id, sp.x, sp.y, sp.s, true);
            else arcTo(id, sp.x, sp.y, sp.s, 620, (i % n) * 60 + j * 20, clock);
          });
          setCount(i, 0, true);
        }
        clock.wait(o.reduced ? 200 : 1150, function () { finishMove(res); pop(gBadge.querySelector('[data-store="you"]').firstChild); pop(gBadge.querySelector('[data-store="gattu"]').firstChild); done(); });
      });
    }
    function finishMove(res) {
      pitsNow = res.pits.slice(); storeNow = { you: res.store.you, gattu: res.store.gattu };
      snapAll(); drawBadges();
    }

    return {
      layout: layout, setState: setState, preview: preview, clearPreview: clearPreview, play: play, glow: glow, nope: nope,
      buttons: function () { return btns; }, L: function () { return L; },
      pits: function () { return pitsNow.slice(); },
      destroy: function () { svgB.remove(); svg.remove(); hits.remove(); }
    };
  }

  /* cup names a child (and a screen reader) can use: yours 1–7 from your left, Gattu's 1–7 from his */
  function pzName(i, n) { return i < n ? 'your cup ' + (i + 1) : 'Gattu’s cup ' + (i - n + 1); }

  /* the strengths as the start page offers them, and how far ahead each shows the child */
  var PZ_SHOW = { naya: 3, saathi: 2, ustaad: 1 };
  function pallanguzhi(host, opts, done) {
    pzCss();
    opts = opts || {};
    var n = 7, store = pzStore(), clock = pzClock(), ST = W.IND_STAGE.use(host, opts), set = opts.setup || {};
    var REDUCED = !!opts.reduced || !!opts.calm || calm();
    var mem = store.get('pz.gattu', { tier: 0, run: [] });
    var openIx = store.get('pz.open', 0) | 0, first = !store.get('pz.coached', false);
    var target = set.len === 'full' ? 36 : 20, auto = !PZ_SHOW[set.foe];
    var tier = auto ? PZ.TIERS[Math.max(0, Math.min(PZ.TIERS.length - 1, mem.tier | 0))] : PZ.TIERS.filter(function (t) { return t.id === set.foe; })[0];
    var st, busy = false, over = false, armed = -1, focusPit = 0, moves = 0, gmoves = 0, finished = false, hurry = false;
    var drops = [], longest = 0, kasis = 0;

    var root = el('div', 'pz-root pz-wait' + (REDUCED ? ' pz-reduced' : ''));
    root.setAttribute('role', 'application');
    root.setAttribute('aria-label', 'Pallanguzhi board');
    root.innerHTML =
      '<div class="pz-head"><span class="pz-seat">' + W.IND_STAGE.pal('saga') + '</span><p class="pz-say" aria-live="polite"></p>' +
        '<button type="button" class="gx-ib pz-q" data-pz="rules" aria-label="How to play">?</button></div>' +
      '<div class="pz-stage"></div><p class="pz-sr" aria-live="polite"></p>';
    host.innerHTML = ''; host.appendChild(root);
    var stageEl = root.querySelector('.pz-stage'), sayEl = root.querySelector('.pz-say'), srEl = root.querySelector('.pz-sr'), seat = root.querySelector('.pz-seat');
    var board = pzBoard(stageEl, n, 70, { onButtons: wire, onStore: function (who) { if (who === 'you') meter(); } });

    function say(t, sub) { sayEl.innerHTML = t ? t + (sub ? ' <small>' + sub + '</small>' : '') : ''; }
    function sr(t) { srEl.textContent = t || ''; }
    function meter() { var y = st ? st.store.you : 0; ST.progress(Math.min(y, target), target, 'You have ' + y + ' of the ' + target + ' shells that win'); }
    function mood(m) { if (!REDUCED) ST.mood(m); }

    /* the board takes the room there is; Gattu sits behind it, as big as is left over */
    function fit(r) {
      if (r && r.sheet) return;
      var H = opts.stage ? ST.room().h : Math.max(460, ST.room().h), w = host.clientWidth;
      root.style.height = H + 'px';
      root.style.setProperty('--pz-seat', Math.round(Math.max(H < 420 ? 44 : 56, Math.min(H > w ? H * 0.115 : H * 0.235, 170))) + 'px');
      if (busy) clock.wait(60, function () { if (!busy) board.layout(); else fit(); }); else { board.layout(); paintArmed(); }
    }
    function paintArmed() { if (armed >= 0 && st) board.preview(PZ.apply(st, armed), PZ_SHOW[tier.id]); }

    function newGame() {
      st = PZ.fresh(PZ.OPENINGS[openIx % PZ.OPENINGS.length], target);
      store.set('pz.open', (openIx + 1) % PZ.OPENINGS.length);
      ST.title('First to ' + target);
      board.setState(st.pits, st.store); meter();
      yours();
    }
    function yours() {
      root.classList.remove('pz-wait');
      if (first && !moves) { focusPit = PZ.choose(st, 2); board.glow(focusPit); say('Tap the glowing cup.'); }
      else if (!REDUCED || !sayEl.textContent || !/kasi/.test(sayEl.textContent)) say('Your turn.');
      refreshButtons();
      var b = board.buttons()[focusPit];
      if (b && (!document.activeElement || document.activeElement === document.body || host.contains(document.activeElement))) try { b.focus({ preventScroll: true }); } catch (e) {}
    }
    function canPlay(i) { return !over && !busy && st && st.turn === 'you' && i >= 0 && i < n && st.pits[i] > 0 && !ST.busy(); }
    function line(i) {
      var c = st.pits[i];
      if (!c) return 'Cup ' + (i + 1) + ', empty.';
      var r = PZ.apply(st, i), show = PZ_SHOW[tier.id];
      return 'Cup ' + (i + 1) + ', ' + c + ' shell' + (c === 1 ? '' : 's') + (show > 1 ? ', lands in ' + pzName(r.move.last, n) : '') +
        (show > 2 && r.move.cap ? ', takes ' + r.move.cap : '') + '.';
    }
    function refreshButtons() {
      board.buttons().forEach(function (b, i) {
        b.tabIndex = i === focusPit ? 0 : -1;
        b.setAttribute('aria-label', st ? line(i) : 'Cup ' + (i + 1));
        b.setAttribute('aria-disabled', canPlay(i) ? 'false' : 'true');
      });
    }
    function showPreview(i) {
      if (!canPlay(i)) { cancel(); return; }
      armed = i; board.glow(-1);
      var r = PZ.apply(st, i), show = PZ_SHOW[tier.id], t = 'Tap it again to sow.', sub = '';
      board.preview(r, show);
      if (show >= 3 && r.move.cap) t = 'The kasi: +' + r.move.cap + '.';
      if (show >= 3 && !r.over) { var rep = PZ.bestReply(r); if (rep.cap) sub = 'Then Gattu could take ' + rep.cap + '.'; }
      say(t, sub || (r.move.cap && show >= 3 ? 'Tap it again to sow.' : ''));
      sr(line(i));
    }
    function cancel() {
      if (armed < 0) return;
      armed = -1; board.clearPreview();
      if (!busy && !over) say(first && !moves ? 'Tap the glowing cup.' : 'Your turn.');
      if (first && !moves && !busy) board.glow(focusPit);
    }
    function commit(i) {
      if (!canPlay(i)) return;
      armed = -1; busy = true; moves++; board.glow(-1); root.classList.add('pz-wait');
      if (first) { store.set('pz.coached', true); }
      var r = PZ.apply(st, i);
      longest = Math.max(longest, r.move.trail.length); if (r.move.cap) kasis++;
      say('');
      runMove(r, function () { after(r); });
    }
    /* Gattu carries his own shells round: he leaves his seat and comes back to it */
    function follow(x, y, who) {
      if (who !== 'gattu') return;
      if (x == null) { seat.style.transition = 'transform .28s ease-out'; seat.style.transform = ''; return; }
      var s = seat.offsetWidth, k = Math.min(1, Math.max(0.5, board.L().ry * 2.1 / s));
      seat.style.transition = 'none';
      seat.style.transform = 'translate(' + f1(stageEl.offsetLeft + x - seat.offsetLeft - s / 2) + 'px,' + f1(stageEl.offsetTop + y - s * k * 0.55 - seat.offsetTop - s / 2) + 'px) scale(' + k.toFixed(2) + ')';
    }
    function runMove(r, then) {
      hurry = false;
      board.play(r, clock, { fast: function () { return hurry; }, reduced: REDUCED, log: drops, onHand: follow,
        onCapture: function (m) {
          say(m.who === 'you' ? 'An empty cup, so the next is yours: the kasi!' : 'An empty cup, so Gattu takes the next: the kasi.');
          mood(m.who === 'you' ? 'oops' : 'cheer');
        },
        onPack: function () { say('No shells left to sow. Every shell goes home.'); } }, function () { ST.mood(''); then(); });
    }
    function after(r) {
      st = { pits: r.pits, store: r.store, turn: r.turn, over: r.over, target: r.target };
      busy = false; meter();
      if (r.over) return end(r);
      if (st.turn === 'gattu') gattu(); else yours();
    }
    function gattu() {
      busy = true; refreshButtons();
      clock.wait(REDUCED ? 500 : 260, function () {
        var pit = PZ.play(st, tier, gmoves++);
        if (pit < 0) { busy = false; return; }
        var r = PZ.apply(st, pit);
        say('Gattu sows.');
        sr('Gattu sows his cup ' + (pit - n + 1) + ', lands in ' + pzName(r.move.last, n) + (r.move.cap ? ', takes ' + r.move.cap : '') + '.');
        runMove(r, function () { after(r); });
      });
    }
    function end(r) {
      over = true; refreshButtons();
      var w = PZ.winner(st), res = w === 'you' ? 'win' : w === 'gattu' ? 'loss' : 'draw', was = tier;
      if (auto) { mem = PZ.adapt(mem, res); store.set('pz.gattu', mem); }
      var up = auto && PZ.TIERS[mem.tier].depth > was.depth;
      say(w === 'you' ? 'Your store is fuller!' : w === 'gattu' ? 'Gattu’s store is fuller.' : 'Dead even!');
      if (w !== 'you') mood('cheer');
      clock.wait(REDUCED ? 700 : 1500, function () {
        var facts = [{ n: st.store.you, t: 'your shells' }, { n: st.store.gattu, t: 'Gattu’s shells' }];
        if (kasis) facts.push({ n: kasis, t: kasis === 1 ? 'kasi taken' : 'kasis taken' });
        if (longest) facts.push({ n: longest, t: 'longest sowing' });
        finish({ win: w === 'you', facts: facts, head: w === 'draw' ? 'Dead even!' : w === 'you' ? (up ? 'You won! Gattu will look further ahead now.' : 'You won!') : 'Gattu gathered more this time' });
      });
    }
    function finish(res) {
      if (finished) return;
      finished = true;
      if (typeof done === 'function') done({ win: !!res.win, facts: res.facts, head: res.head, asked: 0, firstTryRight: 0, level: opts.level || 1, levelNext: opts.level || 1 });
    }

    /* ---------------- input: a tap (or hover, or Space) shows it, the same cup again sows, away cancels */
    var press = null, rest = null;
    /* a mouse left where the Play button was is not a choice: hovering counts once it has moved */
    function moved(e) { if (rest === true) return true; if (!rest) { rest = [e.clientX, e.clientY]; return false; } if (Math.hypot(e.clientX - rest[0], e.clientY - rest[1]) > 3) rest = true; return rest === true; }
    function wire(btns) {
      btns.forEach(function (b, i) {
        b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !press && moved(e)) showPreview(i); });
        b.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && !press && armed !== i && moved(e)) showPreview(i); });
        b.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !press && armed === i) cancel(); });
        b.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          if (busy || over) return;
          focusPit = i; refreshButtons();
          try { b.focus({ preventScroll: true }); } catch (err) {}
          if (st && st.turn === 'you' && !st.pits[i]) { board.nope(i); say('That cup is empty.'); return; }
          if (!canPlay(i)) return;
          press = { i: i, commit: armed === i, id: e.pointerId, mouse: e.pointerType === 'mouse' };
          if (!press.commit) { showPreview(i); sfx('tap'); }
        });
        /* a screen reader's click has no pointer before it: it shows, then sows */
        b.addEventListener('click', function (e) { if (e.detail === 0 && canPlay(i)) { if (armed === i) commit(i); else showPreview(i); } });
        b.addEventListener('focus', function () { focusPit = i; });
      });
    }
    function inside(b, e) {
      var r = b.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    }
    function onUp(e) {
      if (!press || (press.id != null && e.pointerId !== press.id)) return;
      var p = press; press = null;
      var b = board.buttons()[p.i];
      if (!b || !inside(b, e)) { cancel(); return; }       /* lifted away: nothing happens */
      if (p.commit || p.mouse) commit(p.i);                 /* the second tap (or a click) sows */
    }
    function onCancel() { if (press) { press = null; cancel(); } }
    /* a tap anywhere while shells are moving hurries this one sowing */
    function onDown(e) { if (busy && root.contains(e.target) && !e.target.closest('.pz-q')) hurry = true; }
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onCancel);
    document.addEventListener('pointerdown', onDown);

    function onKey(e) {
      if (finished || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!host.isConnected) { teardown(); return; }
      var k = e.key;
      if (ST.busy() || over || !st || (e.target && e.target.closest && e.target.closest('.gx-top,.pz-q'))) return;
      if (busy) { if (k === ' ' || k === 'Enter') { e.preventDefault(); hurry = true; } return; }
      var L = board.L(), prev = k === 'ArrowLeft' || (L && L.vert && k === 'ArrowDown'),
          nextK = k === 'ArrowRight' || (L && L.vert && k === 'ArrowUp');
      if (prev || nextK) { e.preventDefault(); pick((focusPit + (nextK ? 1 : n - 1)) % n); }
      else if (k === ' ' || e.code === 'Space') { e.preventDefault(); showPreview(focusPit); }
      else if (k === 'Enter') { e.preventDefault(); if (!e.repeat) commit(focusPit); }
      else if (k === 'Escape') { if (armed >= 0) { e.preventDefault(); cancel(); } }
      else if (k >= '1' && k <= '7') { e.preventDefault(); pick(+k - 1); }
    }
    function pick(i) {
      focusPit = i; refreshButtons();
      var b = board.buttons()[i]; if (b) try { b.focus({ preventScroll: true }); } catch (err) {}
      if (st.pits[i]) showPreview(i); else { cancel(); say('That cup is empty.'); sr(line(i)); }
    }
    document.addEventListener('keydown', onKey);

    /* the rules, for whoever wants them: three pictures and the names it goes by */
    function rules() {
      cancel(); clock.hold(true);
      var dot = function (x, y) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="4.6" ry="3.3" fill="#FFF6E3" stroke="#6E4323"/>'; },
          cup = function (x, s) { return '<circle cx="' + x + '" cy="26" r="13" fill="#4B2811" stroke="' + (s || '#C4823F') + '" stroke-width="3"/>'; };
        ST.show('<h2>Pallanguzhi</h2><ul class="pz-rules">' +
        '<li><svg viewBox="0 0 96 52" aria-hidden="true">' + cup(16) + cup(48) + cup(80) + dot(16, 26) + dot(48, 26) + dot(80, 26) + '<path d="M16 9q16-9 32 0M48 9q16-9 32 0" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg><span><b>Sow.</b> Pick up one of your cups. Its shells go round the board, one in each.</span></li>' +
        '<li><svg viewBox="0 0 96 52" aria-hidden="true">' + cup(16) + cup(48) + cup(80, '#5DBB2F') + dot(16, 26) + dot(75, 23) + dot(84, 24) + dot(79, 31) + '</svg><span><b>The kasi.</b> The cup after your last shell is empty? The one beyond it is yours.</span></li>' +
        '<li><svg viewBox="0 0 96 52" aria-hidden="true"><rect x="14" y="8" width="68" height="36" rx="14" fill="#FFC233"/><text x="48" y="35" text-anchor="middle" font-size="26" font-weight="900" fill="#14161A" style="font-family:var(--display)">' + target + '</text></svg><span><b>First to ' + target + ' wins.</b> A side with nothing to sow ends it: every shell goes home.</span></li></ul>' +
        '<p class="pz-cred">Pallanguzhi, Tamil Nadu. Ali Guli Mane in Karnataka, Vamana Guntalu in Andhra Pradesh, Kuzhipara in Kerala. Families play it many ways: ask your family.</p>' +
        '<button type="button" class="btn gm-aage" data-gm="aage">Back to the board</button>', function () {
          clock.hold(false); var b = board.buttons()[focusPit]; if (b) try { b.focus({ preventScroll: true }); } catch (e) {} });
    }
    root.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-pz="rules"]')) rules(); });

    /* ---------------- boot: straight to the board */
    ST.onRoom(fit);
    newGame();
    fit();

    /* the checks' window into the real state — never read by the app */
    host.__pz = { state: function () { return st; }, board: board, drops: drops, tier: function () { return tier.id; },
      setState: function (s) { st = s; board.setState(s.pits, s.store); refreshButtons(); }, busy: function () { return busy || clock.busy() > 0; },
      setTier: function (id) { tier = PZ.TIERS.filter(function (t) { return t.id === id; })[0]; refreshButtons(); },
      preview: function (i) { showPreview(i); }, commit: commit, mem: function () { return mem; } };

    function teardown() {
      if (teardown.done) return;
      teardown.done = true;
      finished = true;
      clock.kill();
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onCancel);
      document.removeEventListener('pointerdown', onDown);
      try { delete host.__pz; } catch (e) {}
    }
    teardown.destroy = teardown;
    return teardown;
  }

  /* ============================================================ GILLI DANDA
     The oldest bat-and-ball in the gully: tip the gilli up with a tap on its
     raised end, and while it spins in the air, tap again to swing the danda.
     The closer your swing to the sweet moment, the farther it flies. Three
     strikes; 90 gaz between them takes the game. One tap does everything —
     the whole stage is the button (Space works the same). */
  function gillidanda(host, opts, done) {
    css();
    var Wd = 860, Ht = 420, GY = 330;
    var phase = 'ready', turn = 0, total = 0, over = false;
    var raf = null, timers = [], t0 = 0;
    var FLIP_MS = 1300, SWEET = 0.62, gaz = 0, flyT = 0, flyT0 = 0, flyFrom = { x: 200, y: 140 }, quality = 0;
    var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    var wrap = el('div', 'gy-wrap');
    var hud = el('div', 'gy-hud',
      '<span class="gy-pill">Strike <b id="gdT">1</b> of 3</span>' +
      '<span class="gy-pill" id="gdM">tap to tip the gilli up</span>' +
      '<span class="gy-pill">Total <b id="gdD">0</b> gaz</span>');
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 ' + Wd + ' ' + Ht);
    svg.setAttribute('class', 'gy-stage');
    svg.setAttribute('role', 'application');
    svg.setAttribute('aria-label', 'Gilli danda. Tap once to tip the gilli up, tap again at the right moment to strike.');
    svg.setAttribute('tabindex', '0');
    var hint = el('div', 'gy-hint',
      '<b>Tap</b> (or <b>Space</b>): once to tip the gilli, again while it spins — the closer to the ' +
      'glowing ring, the farther it flies. <b>90 gaz</b> across three strikes wins.');
    wrap.appendChild(hud); wrap.appendChild(svg); wrap.appendChild(hint);
    host.innerHTML = ''; host.appendChild(wrap);

    function msg(m2) { document.getElementById('gdM').textContent = m2; }
    function draw() {
      var out = '<rect width="' + Wd + '" height="' + Ht + '" fill="var(--card2)"/>' +
        '<rect y="' + GY + '" width="' + Wd + '" height="' + (Ht - GY) + '" fill="#b98d4f" opacity=".5"/>' +
        '<path d="M0 ' + GY + 'H' + Wd + '" stroke="#8a6435" stroke-width="3"/>';
      /* distance flags every 30 gaz so the flight reads as a journey */
      for (var f = 1; f <= 4; f++) {
        var fx = 200 + f * 150;
        out += '<path d="M' + fx + ' ' + GY + 'v-26l16 6-16 6" fill="none" stroke="#8a6435" stroke-width="2.6"/>' +
          '<text x="' + fx + '" y="' + (GY + 24) + '" text-anchor="middle" font-size="13" font-weight="700" ' +
          'fill="var(--text2)">' + (f * 30) + '</text>';
      }
      /* the danda hand: a simple striker post at the pitch */
      out += '<circle cx="200" cy="' + (GY - 6) + '" r="7" fill="#6b4a22"/>';
      var now = Date.now();
      if (phase === 'ready') {
        /* the gilli lies tipped on its stone, one end up, asking for the tap */
        out += '<g transform="translate(200 ' + (GY - 10) + ') rotate(-24)">' +
          '<rect x="-30" y="-5" width="60" height="10" rx="5" fill="#c99a4b" stroke="#7a5320" stroke-width="2"/></g>' +
          '<circle cx="222" cy="' + (GY - 4) + '" r="8" fill="#9a9a9a"/>';
      } else if (phase === 'air') {
        var tt = Math.min(1, (now - t0) / FLIP_MS);
        var gy2 = (GY - 40) - Math.sin(tt * Math.PI) * 120;
        var near = 1 - Math.abs(tt - SWEET) / SWEET;
        out += '<g transform="translate(200 ' + gy2.toFixed(1) + ') rotate(' + (tt * 720).toFixed(0) + ')">' +
          '<rect x="-30" y="-5" width="60" height="10" rx="5" fill="#c99a4b" stroke="#7a5320" stroke-width="2"/></g>';
        /* the sweet ring: swells as the moment comes — the timing IS the game,
           so this motion stays even for reduced-motion players */
        out += '<circle cx="200" cy="' + (GY - 160) + '" r="' + (26 + near * 22).toFixed(1) + '" fill="none" ' +
          'stroke="var(--accent2)" stroke-width="' + (3 + near * 5).toFixed(1) + '" opacity="' + (0.35 + near * 0.6).toFixed(2) + '"/>';
      } else if (phase === 'fly') {
        var d2 = Math.min(1, flyT);
        var fx2 = flyFrom.x + (gaz / 130) * 620 * d2;
        var fy2 = flyFrom.y + (GY - 14 - flyFrom.y) * (d2 * d2) - Math.sin(d2 * Math.PI) * 90 * quality;
        out += '<g transform="translate(' + fx2.toFixed(1) + ' ' + fy2.toFixed(1) + ') rotate(' + (d2 * 900).toFixed(0) + ')">' +
          '<rect x="-30" y="-5" width="60" height="10" rx="5" fill="#c99a4b" stroke="#7a5320" stroke-width="2"/></g>';
      } else if (phase === 'landed') {
        out += '<g transform="translate(' + (200 + (gaz / 130) * 620).toFixed(1) + ' ' + (GY - 8) + ')">' +
          '<rect x="-30" y="-5" width="60" height="10" rx="5" fill="#c99a4b" stroke="#7a5320" stroke-width="2"/></g>' +
          '<text x="' + (200 + (gaz / 130) * 620).toFixed(1) + '" y="' + (GY - 26) + '" text-anchor="middle" ' +
          'font-size="24" font-weight="800" fill="var(--accent)">' + gaz + ' gaz</text>';
      }
      svg.innerHTML = out;
    }
    function loop() {
      if (over) return;
      var now = Date.now();
      if (phase === 'air' && now - t0 > FLIP_MS) {
        phase = 'ready'; msg('it fell — tap to tip it again (no strike lost)');
      }
      if (phase === 'fly') {
        flyT = REDUCED ? 1 : Math.min(1, (now - flyT0) / 900);
        if (flyT >= 1) { land(); }
      }
      draw();
      raf = requestAnimationFrame(loop);
    }
    function land() {
      phase = 'landed';
      total += gaz;
      document.getElementById('gdD').textContent = total;
      msg(quality > 0.85 ? 'PERFECT strike!' : quality > 0.6 ? 'a fine hit' : 'caught the edge');
      timers.push(setTimeout(function () {
        turn++;
        if (turn >= 3) return finish();
        document.getElementById('gdT').textContent = turn + 1;
        phase = 'ready'; msg('tap to tip the gilli up');
      }, 1100));
    }
    function finish() {
      over = true;
      var win = total >= 90;
      msg(win ? 'Gilli jeet — ' + total + ' gaz!' : total + ' gaz — the gully claps anyway');
      timers.push(setTimeout(function () {
        done({ win: win, score: total, sikke: win ? 10 : 4 });
      }, 1200));
    }
    function tap() {
      if (over) return;
      if (phase === 'ready') { phase = 'air'; t0 = Date.now(); msg('NOW — tap as the ring swells!'); return; }
      if (phase === 'air') {
        var tt = Math.min(1, (Date.now() - t0) / FLIP_MS);
        quality = Math.max(0.12, 1 - Math.abs(tt - SWEET) / SWEET);
        gaz = Math.round(8 + quality * quality * 122);
        flyFrom = { x: 200, y: (GY - 40) - Math.sin(tt * Math.PI) * 120 };
        flyT = 0; flyT0 = Date.now(); phase = 'fly'; msg('');
      }
    }
    function onKey(e) {
      if (e.key === ' ' || e.key === 'Enter') { tap(); e.preventDefault(); }
    }
    svg.addEventListener('pointerdown', tap);
    document.addEventListener('keydown', onKey);
    draw(); loop();
    try { svg.focus({ preventScroll: true }); } catch (e) {}
    function teardown() {
      over = true;
      if (raf) cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      document.removeEventListener('keydown', onKey);
    }
    teardown.destroy = teardown;
    return teardown;
  }

  /* ================================================================= PITHOO
     Lagori / seven stones. Knock the tower down with the ball — the same
     grab-pull-release sling as carrom and kancha, one grammar everywhere —
     then rebuild it before Gattu's ball comes back: tap the fallen stones
     in order, biggest first, 1 to 7. Three balls; one full rebuild wins. */
  function pithoo(host, opts, done) {
    css();
    var Wd = 860, Ht = 460, SX = 430, SY = 200;
    var phase = 'throw', balls = 3, over = false, raf = null, timers = [];
    var ball = { x: 430, y: 400, vx: 0, vy: 0, r: 15, flying: false };
    var angle = -Math.PI / 2, power = 0.6;
    var stones = [], next = 1, deadline = 0, shake = 0;
    var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    function stackUp() {
      stones = [];
      for (var i = 0; i < 7; i++) {
        var w2 = 108 - i * 12;
        stones.push({ n: i + 1, w: w2, x: SX, y: SY + 84 - i * 24, down: false, placed: false });
      }
    }
    stackUp();

    var wrap = el('div', 'gy-wrap');
    var hud = el('div', 'gy-hud',
      '<span class="gy-pill">Balls <b id="ptB">3</b></span>' +
      '<span class="gy-pill" id="ptM">knock the tower down!</span>' +
      '<span class="gy-pill" id="ptC" hidden>rebuild! <b id="ptT">10</b>s</span>');
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 ' + Wd + ' ' + Ht);
    svg.setAttribute('class', 'gy-stage');
    svg.setAttribute('role', 'application');
    svg.setAttribute('aria-label', 'Pithoo. Sling the ball at the tower of seven stones, then rebuild it in order before time runs out.');
    svg.setAttribute('tabindex', '0');
    var hint = el('div', 'gy-hint',
      '<b>Grab the ball</b>, pull back, let go — knock the tower down. Then <b>tap the stones ' +
      'biggest-first (1→7)</b> to rebuild before Gattu’s ball returns. Keys: ← → aim · ↑ ↓ power · ' +
      '<b>Space</b> throws · <b>1–7</b> rebuild.');
    wrap.appendChild(hud); wrap.appendChild(svg); wrap.appendChild(hint);
    host.innerHTML = ''; host.appendChild(wrap);

    function msg(m2) { document.getElementById('ptM').textContent = m2; }
    function draw() {
      var out = '<rect width="' + Wd + '" height="' + Ht + '" fill="var(--card2)"/>' +
        '<ellipse cx="' + SX + '" cy="' + (SY + 116) + '" rx="150" ry="26" fill="var(--ground)" opacity=".7"/>' +
        '<path d="M60 418H' + (Wd - 60) + '" stroke="var(--text2)" stroke-width="2" opacity=".3" stroke-dasharray="5 8"/>';
      stones.forEach(function (st2) {
        var lit = phase === 'stack' && !st2.placed && st2.n === next;
        out += '<g data-stone="' + st2.n + '" transform="translate(' + st2.x.toFixed(1) + ' ' + st2.y.toFixed(1) + ')' +
          (st2.down && !st2.placed ? ' rotate(' + (st2.n * 37 % 25 - 12) + ')' : '') + '">' +
          '<rect x="' + (-st2.w / 2) + '" y="-11" width="' + st2.w + '" height="22" rx="10" ' +
          'fill="' + (st2.placed ? '#8f6428' : '#a8793a') + '" stroke="' + (lit ? 'var(--accent2)' : '#6b4a22') +
          '" stroke-width="' + (lit ? 5 : 2.5) + '"/>' +
          '<text y="6" text-anchor="middle" font-size="16" font-weight="800" fill="#fff">' + st2.n + '</text></g>';
      });
      /* the ball, and its sling while aiming */
      if (phase === 'throw') {
        var len = 40 + power * 90;
        var tx = ball.x + Math.cos(angle) * len, ty = ball.y + Math.sin(angle) * len;
        out += '<path d="M' + ball.x + ' ' + ball.y + 'L' + tx.toFixed(1) + ' ' + ty.toFixed(1) +
          '" stroke="var(--accent)" stroke-width="4" stroke-linecap="round" opacity=".8"/>';
      }
      out += '<circle id="ptBall" cx="' + ball.x.toFixed(1) + '" cy="' + ball.y.toFixed(1) + '" r="' + ball.r +
        '" fill="#7a3b2e" stroke="#4a2018" stroke-width="2.5"/>' +
        '<path d="M' + (ball.x - 6) + ' ' + (ball.y - 3) + 'q6 -5 12 0" stroke="#c9a08f" stroke-width="2" fill="none"/>';
      if (shake > 0) out = '<g transform="translate(' + ((shake % 2 ? 1 : -1) * 5) + ' 0)">' + out + '</g>';
      svg.innerHTML = out;
    }
    function knock() {
      var hit = false;
      stones.forEach(function (st2) {
        if (Math.abs(ball.x - st2.x) < st2.w / 2 + ball.r && Math.abs(ball.y - st2.y) < 26 + ball.r) hit = true;
      });
      if (!hit) return false;
      /* the tower goes: every stone tumbles to its own patch of dust */
      stones.forEach(function (st2, i) {
        st2.down = true;
        st2.x = 150 + ((i * 197 + 89) % 560);
        st2.y = 300 + ((i * 131 + 40) % 110);
      });
      return true;
    }
    function loop() {
      if (over) return;
      if (ball.flying) {
        ball.x += ball.vx; ball.y += ball.vy; ball.vy += 0.18;
        if (knock()) {
          ball.flying = false;
          phase = 'stack'; next = 1;
          deadline = Date.now() + 11000;
          document.getElementById('ptC').hidden = false;
          msg('rebuild — tap 1 first!');
        } else if (ball.y < -30 || ball.x < -30 || ball.x > Wd + 30) {
          ball.flying = false;
          balls--; document.getElementById('ptB').textContent = balls;
          if (balls <= 0) return finish(false);
          ball.x = 430; ball.y = 400; phase = 'throw';
          msg('missed — pull back and try again');
        }
      }
      if (phase === 'stack') {
        var left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
        document.getElementById('ptT').textContent = left;
        if (Date.now() > deadline) {
          balls--; document.getElementById('ptB').textContent = balls;
          document.getElementById('ptC').hidden = true;
          if (balls <= 0) return finish(false);
          stackUp(); next = 1; phase = 'throw';
          ball.x = 430; ball.y = 400;
          msg('Gattu’s ball came back! Knock it down again');
        }
      }
      if (shake > 0) shake--;
      draw();
      raf = requestAnimationFrame(loop);
    }
    function finish(win) {
      over = true;
      msg(win ? 'PITHOO! The tower stands!' : 'Gattu takes the round');
      document.getElementById('ptC').hidden = true;
      timers.push(setTimeout(function () {
        done({ win: !!win, score: win ? 70 : (next - 1) * 8, sikke: win ? 10 : 4 });
      }, 1100));
    }
    function throwBall() {
      if (phase !== 'throw' || ball.flying || over) return;
      var v = 7 + power * 13;
      ball.vx = Math.cos(angle) * v; ball.vy = Math.sin(angle) * v;
      ball.flying = true;
    }
    function placeStone(n2) {
      if (phase !== 'stack' || over) return;
      var st2 = stones[n2 - 1];
      if (!st2 || st2.placed) return;
      if (n2 !== next) { shake = 6; msg('biggest first — stone ' + next + '!'); return; }
      st2.placed = true; st2.down = false;
      st2.x = SX; st2.y = SY + 84 - (n2 - 1) * 24;
      next++;
      msg(next <= 7 ? 'now stone ' + next : '');
      if (next > 7) finish(true);
    }
    /* the sling: same grammar as carrom and kancha */
    var dragging = null;
    function pt2(e) {
      var r = svg.getBoundingClientRect();
      var t = (e.touches && e.touches[0]) || e;
      return { x: (t.clientX - r.left) / r.width * Wd, y: (t.clientY - r.top) / r.height * Ht };
    }
    function dstart(e) {
      if (over) return;
      var q = pt2(e);
      var g2 = e.target.closest ? e.target.closest('[data-stone]') : null;
      if (g2) { placeStone(+g2.getAttribute('data-stone')); return; }
      if (phase !== 'throw') return;
      var dx = q.x - ball.x, dy = q.y - ball.y;
      if (dx * dx + dy * dy < 56 * 56) dragging = { armed: false };
      if (e.cancelable) e.preventDefault();
    }
    function dmove(e) {
      if (!dragging || over || phase !== 'throw') return;
      var q = pt2(e);
      var dx = ball.x - q.x, dy = ball.y - q.y;
      angle = Math.atan2(dy, dx);
      power = Math.max(0.15, Math.min(1, Math.sqrt(dx * dx + dy * dy) / 170));
      dragging.armed = Math.sqrt(dx * dx + dy * dy) > 26;
      draw();
      if (e.cancelable) e.preventDefault();
    }
    function dend() {
      if (!dragging) return;
      var was = dragging; dragging = null;
      if (was.armed) throwBall();
    }
    svg.addEventListener('pointerdown', dstart);
    svg.addEventListener('pointermove', dmove);
    svg.addEventListener('pointerup', dend);
    svg.addEventListener('pointercancel', dend);
    function onKey(e) {
      if (over) return;
      var k = e.key;
      if (phase === 'throw') {
        if (k === 'ArrowLeft') { angle -= 0.08; draw(); e.preventDefault(); }
        else if (k === 'ArrowRight') { angle += 0.08; draw(); e.preventDefault(); }
        else if (k === 'ArrowUp') { power = Math.min(1, power + 0.07); draw(); e.preventDefault(); }
        else if (k === 'ArrowDown') { power = Math.max(0.15, power - 0.07); draw(); e.preventDefault(); }
        else if (k === ' ' || k === 'Enter') { throwBall(); e.preventDefault(); }
      } else if (phase === 'stack' && k >= '1' && k <= '7') { placeStone(+k); e.preventDefault(); }
    }
    document.addEventListener('keydown', onKey);
    draw(); loop();
    try { svg.focus({ preventScroll: true }); } catch (e) {}
    function teardown() {
      over = true;
      if (raf) cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      document.removeEventListener('keydown', onKey);
    }
    teardown.destroy = teardown;
    return teardown;
  }

  /* ================================================================== GUTTE
     Five stones, one hand. Toss the mother stone up; while she is in the
     air, tap the glowing stones on the ground; when she falls, tap HER to
     catch. Five tosses; ten stones gathered wins. Everything is a big fat
     target, and Space + 1-4 play it without a finger on the glass. */
  function gutte(host, opts, done) {
    css();
    var Wd = 860, Ht = 500, HAND = { x: 430, y: 386 };
    /* the real ladder every courtyard climbs: ekka, dukka, tikka, chauka —
       toss n asks for n stones before the catch. Six tosses to climb four rungs. */
    var ROUNDS = [
      { name: 'Ekka', need: 1, ms: 2100 },
      { name: 'Dukka', need: 2, ms: 2600 },
      { name: 'Tikka', need: 3, ms: 3100 },
      { name: 'Chauka', need: 4, ms: 3600 }
    ];
    var round = 0, tossesLeft = 6, cleared = 0, got = 0, roundGot = 0;
    var phase = 'cover', over = false;
    var raf = null, timers = [], t0 = 0, fx = [];
    var ground = [];
    function seed() {
      ground = [];
      var spots = [[210, 420], [360, 448], [520, 448], [660, 420]];
      for (var i = 0; i < 4; i++) {
        ground.push({ n: i + 1, x: spots[i][0], y: spots[i][1], took: false });
      }
    }
    seed();
    var wrap = el('div', 'gy-wrap');
    var hud = el('div', 'gy-hud',
      '<span class="gy-pill">Rung <b id="gtR">Ekka</b> · pick <b id="gtN">1</b></span>' +
      '<span class="gy-pill" id="gtM">toss her up!</span>' +
      '<span class="gy-pill">Tosses left <b id="gtT">6</b></span>' +
      '<span class="gy-pill">Rungs <b id="gtG">0</b>/4</span>');
    var hold = el('div', 'gy-hold');
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 ' + Wd + ' ' + Ht);
    svg.setAttribute('class', 'gy-stage');
    svg.setAttribute('role', 'application');
    svg.setAttribute('aria-label', 'Gutte. Toss the mother stone, pick the asked number of ground stones while she flies, then tap her to catch.');
    svg.setAttribute('tabindex', '0');
    var cover = el('div', 'gy-cover'); cover.hidden = true;
    hold.appendChild(svg); hold.appendChild(cover);
    var hint = el('div', 'gy-hint',
      '<b>Tap</b> to toss her up · <b>tap the glowing stones</b> while she flies · <b>tap her to catch</b> ' +
      'on the way down. Keys: <b>Space</b> tosses and catches · <b>1–4</b> pick.');
    wrap.appendChild(hud); wrap.appendChild(hold); wrap.appendChild(hint);
    host.innerHTML = ''; host.appendChild(wrap);

    function msg(m2) { document.getElementById('gtM').textContent = m2; }
    function hudUp() {
      document.getElementById('gtR').textContent = ROUNDS[round].name;
      document.getElementById('gtN').textContent = ROUNDS[round].need;
      document.getElementById('gtT').textContent = tossesLeft;
      document.getElementById('gtG').textContent = cleared;
    }
    function showCover(title, body, btn, go) {
      cover.innerHTML = '<div class="gy-card"><h3>' + title + '</h3>' + body +
        '<button type="button" class="gy-btn" data-go="' + go + '">' + btn + '</button></div>';
      cover.hidden = false;
      timers.push(setTimeout(function () {
        var b2 = cover.querySelector('.gy-btn');
        try { b2.focus({ preventScroll: true }); } catch (e) {}
      }, 60));
    }
    function TOSS_MS() { return ROUNDS[round].ms; }
    function stoneY() {
      var tt = Math.min(1, (Date.now() - t0) / TOSS_MS());
      return HAND.y - Math.sin(tt * Math.PI) * 300;
    }
    function pebble(x, y, r, took, lit, n) {
      if (took) return '';
      var out = '<g data-gutte="' + n + '">' +
        '<circle cx="' + x + '" cy="' + y + '" r="34" fill="transparent"/>' +
        '<ellipse cx="' + (x + 2) + '" cy="' + (y + r * 0.55) + '" rx="' + (r * 1.15) + '" ry="' + (r * 0.4) + '" fill="#6d552f" opacity=".3"/>' +
        '<path d="M' + (x - r) + ' ' + y + ' q' + (r * 0.25) + ' -' + (r * 0.9) + ' ' + r + ' -' + (r * 0.82) + ' ' +
          'q' + (r * 0.88) + ' ' + (r * 0.06) + ' ' + (r * 0.88) + ' ' + (r * 0.82) + ' ' +
          'q0 ' + (r * 0.76) + ' -' + (r * 0.95) + ' ' + (r * 0.76) + ' ' +
          'q-' + (r * 0.82) + ' 0 -' + (r * 0.93) + ' -' + (r * 0.76) + 'z" ' +
          'fill="url(#gtstone)" stroke="' + (lit ? 'var(--accent2)' : '#7d7264') + '" stroke-width="' + (lit ? 4.5 : 2) + '"/>' +
        '<circle cx="' + (x - r * 0.3) + '" cy="' + (y - r * 0.35) + '" r="2.2" fill="#efe6d6" opacity=".9"/>' +
        '<circle cx="' + (x + r * 0.28) + '" cy="' + (y - r * 0.1) + '" r="1.7" fill="#efe6d6" opacity=".7"/>' +
        '<circle cx="' + (x - r * 0.05) + '" cy="' + (y + r * 0.22) + '" r="1.9" fill="#8f8172" opacity=".8"/>' +
        '<text x="' + x + '" y="' + (y + 36) + '" text-anchor="middle" font-size="13" font-weight="800" ' +
          'fill="#5c4a26">' + n + '</text></g>';
      return out;
    }
    function sparkles() {
      var now = Date.now(), out = '', i, j;
      fx = fx.filter(function (f) { return now - f.t0 < 600; });
      for (i = 0; i < fx.length; i++) {
        var f = fx[i], t = (now - f.t0) / 600, rr = 6 + t * 24, op = (1 - t) * 0.9;
        for (j = 0; j < 6; j++) {
          var aa = j * Math.PI / 3 + t;
          out += '<line x1="' + (f.x + Math.cos(aa) * rr * 0.4).toFixed(1) + '" y1="' + (f.y + Math.sin(aa) * rr * 0.4).toFixed(1) +
            '" x2="' + (f.x + Math.cos(aa) * rr).toFixed(1) + '" y2="' + (f.y + Math.sin(aa) * rr).toFixed(1) +
            '" stroke="#ffd76b" stroke-width="3" stroke-linecap="round" opacity="' + op.toFixed(2) + '"/>';
        }
      }
      return out;
    }
    function draw() {
      var out = '<defs>' +
        '<radialGradient id="gtdust" cx="50%" cy="35%" r="85%">' +
          '<stop offset="0%" stop-color="#f0e2c2"/><stop offset="65%" stop-color="#e2cda1"/>' +
          '<stop offset="100%" stop-color="#c9ab77"/></radialGradient>' +
        '<radialGradient id="gtstone" cx="38%" cy="30%" r="85%">' +
          '<stop offset="0%" stop-color="#cbbda8"/><stop offset="60%" stop-color="#b0a08c"/>' +
          '<stop offset="100%" stop-color="#8f8172"/></radialGradient>' +
        '<radialGradient id="gtmom" cx="38%" cy="30%" r="85%">' +
          '<stop offset="0%" stop-color="#b3a38b"/><stop offset="55%" stop-color="#8f7f6a"/>' +
          '<stop offset="100%" stop-color="#6b5d4c"/></radialGradient>' +
        '</defs>';
      out += '<rect width="' + Wd + '" height="' + Ht + '" fill="url(#gtdust)"/>';
      /* the woven mat the stones sit on, and rangoli dots in one corner */
      out += '<ellipse cx="' + Wd / 2 + '" cy="446" rx="390" ry="48" fill="#c98f4f" opacity=".4"/>' +
        '<ellipse cx="' + Wd / 2 + '" cy="446" rx="390" ry="48" fill="none" stroke="#9a6a30" stroke-width="2" opacity=".5"/>' +
        '<path d="M120 446 q310 -26 620 0" stroke="#9a6a30" stroke-width="1.4" fill="none" opacity=".35"/>' +
        '<path d="M160 460 q270 -22 540 0" stroke="#9a6a30" stroke-width="1.4" fill="none" opacity=".3"/>';
      var rd, ra;
      for (rd = 0; rd < 3; rd++) {
        for (ra = 0; ra <= rd; ra++) {
          out += '<circle cx="' + (64 + ra * 18 - rd * 9) + '" cy="' + (64 + rd * 15) + '" r="3.4" fill="#c25b3f" opacity=".55"/>';
        }
      }
      /* the flight path, while she is up */
      if (phase === 'air') {
        out += '<path d="M' + HAND.x + ' ' + HAND.y + ' q0 -600 0 0" fill="none"/>' +
          '<line x1="' + HAND.x + '" y1="' + (HAND.y - 300) + '" x2="' + HAND.x + '" y2="' + HAND.y + '" ' +
          'stroke="#9a6a30" stroke-width="1.6" stroke-dasharray="2 9" opacity=".4"/>';
      }
      ground.forEach(function (g2) {
        out += pebble(g2.x, g2.y, 17, g2.took, phase === 'air' && roundGot < ROUNDS[round].need, g2.n);
      });
      if (phase === 'ready' || phase === 'between') {
        out += '<circle cx="' + HAND.x + '" cy="' + HAND.y + '" r="22" fill="url(#gtmom)" stroke="#5d5142" stroke-width="3"/>' +
          '<path d="M' + (HAND.x - 14) + ' ' + (HAND.y - 6) + ' q14 -8 28 0" fill="none" stroke="#5d5142" stroke-width="2.4" opacity=".6"/>';
        if (phase === 'ready') {
          out += '<circle cx="' + HAND.x + '" cy="' + HAND.y + '" r="32" fill="none" stroke="var(--accent)" ' +
            'stroke-width="2.4" stroke-dasharray="5 6" opacity=".8"/>' +
            '<text x="' + HAND.x + '" y="' + (HAND.y + 52) + '" text-anchor="middle" font-size="15" ' +
            'font-weight="800" fill="#6d4c1e" opacity=".9">tap to toss the mother stone</text>';
        }
      } else if (phase === 'air') {
        var y2 = stoneY();
        var falling = (Date.now() - t0) / TOSS_MS() > 0.5;
        out += '<g data-mother="1"><circle cx="' + HAND.x + '" cy="' + y2.toFixed(1) + '" r="38" fill="transparent"/>';
        if (falling) {
          var pulse = 30 + Math.sin(Date.now() / 110) * 4;
          out += '<circle cx="' + HAND.x + '" cy="' + y2.toFixed(1) + '" r="' + pulse.toFixed(1) +
            '" fill="none" stroke="var(--accent3)" stroke-width="3" opacity=".75"/>' +
            '<text x="' + HAND.x + '" y="' + (y2 - 42).toFixed(1) + '" text-anchor="middle" font-size="16" ' +
            'font-weight="900" fill="var(--accent3)">catch!</text>';
        }
        out += '<circle cx="' + HAND.x + '" cy="' + y2.toFixed(1) + '" r="22" fill="url(#gtmom)" ' +
          'stroke="' + (falling ? 'var(--accent3)' : '#5d5142') + '" stroke-width="' + (falling ? 5 : 3) + '"/>' +
          '<path d="M' + (HAND.x - 14) + ' ' + (y2 - 6).toFixed(1) + ' q14 -8 28 0" fill="none" stroke="#5d5142" stroke-width="2.4" opacity=".6"/></g>';
      }
      out += sparkles();
      svg.innerHTML = out;
    }
    function loop() {
      if (over) return;
      if (phase === 'air' && Date.now() - t0 >= TOSS_MS()) {
        msg('she fell! the rung stays');
        endToss(false);
      }
      draw();
      raf = requestAnimationFrame(loop);
    }
    function endToss(ok) {
      phase = 'between';
      tossesLeft--;
      if (ok) { cleared++; got += roundGot; }
      hudUp();
      timers.push(setTimeout(function () {
        if (over) return;
        if (ok && round >= 3) return finish();
        if (tossesLeft <= 0) return finish();
        if (ok) round++;
        seed(); roundGot = 0; phase = 'ready';
        hudUp();
        msg(ROUNDS[round].name + ' — pick ' + ROUNDS[round].need + '. Toss her up!');
      }, 1100));
    }
    function finish() {
      over = true;
      var win = cleared >= 3;
      msg(win ? 'Gutte jeet — ' + cleared + ' rungs climbed!' : cleared + ' rung' + (cleared === 1 ? '' : 's') + ' — nimble fingers next time');
      var starRow = '⭐'.repeat(Math.max(1, cleared)) + '☆'.repeat(Math.max(0, 4 - Math.max(1, cleared)));
      showCover(win ? 'Gutte jeet!' : 'Khel khatam',
        '<p>' + cleared + ' of 4 rungs — ' + (win ? 'the courtyard is yours.' : 'the ladder waits for you.') + '</p>' +
        '<p style="font-size:22px;letter-spacing:4px">' + starRow + '</p>', 'Done', 'out');
    }
    function pick(n) {
      if (phase !== 'air') return;
      var st2 = ground[n - 1];
      if (!st2 || st2.took) return;
      if (roundGot >= ROUNDS[round].need) { msg('that\u2019s enough — catch her!'); return; }
      st2.took = true; roundGot++;
      fx.push({ x: st2.x, y: st2.y, t0: Date.now() });
      if (roundGot >= ROUNDS[round].need) msg('got them — now CATCH her!');
      else msg('pick ' + (ROUNDS[round].need - roundGot) + ' more!');
    }
    function catchHer() {
      if (phase !== 'air') return;
      var tt = (Date.now() - t0) / TOSS_MS();
      if (tt < 0.4) { msg('too soon — she\u2019s still rising!'); return; }
      if (roundGot < ROUNDS[round].need) {
        msg('caught — but ' + ROUNDS[round].name + ' needs ' + ROUNDS[round].need + '. Again!');
        endToss(false);
        return;
      }
      fx.push({ x: HAND.x, y: stoneY(), t0: Date.now() });
      msg('caught! ' + ROUNDS[round].name + ' done ⭐');
      endToss(true);
    }
    function act(e) {
      if (over) return;
      var g2 = e.target.closest ? e.target.closest('[data-gutte]') : null;
      if (phase === 'air' && g2) { pick(+g2.getAttribute('data-gutte')); return; }
      if (phase === 'air' && e.target.closest && e.target.closest('[data-mother]')) return catchHer();
      if (phase === 'ready') {
        phase = 'air'; t0 = Date.now();
        msg('pick ' + ROUNDS[round].need + ' — then catch her!');
      }
    }
    function onKey(e) {
      if (over) return;
      var k = e.key;
      if (phase === 'cover') return;
      if (k === ' ' || k === 'Enter') {
        e.preventDefault();
        if (phase === 'ready') { phase = 'air'; t0 = Date.now(); msg('pick ' + ROUNDS[round].need + ' — then catch her!'); }
        else if (phase === 'air') catchHer();
      } else if (phase === 'air' && k >= '1' && k <= '4') {
        pick(+k); e.preventDefault();
      }
    }
    svg.addEventListener('pointerdown', act);
    document.addEventListener('keydown', onKey);
    wrap.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-go]') : null;
      if (!t) return;
      var what = t.getAttribute('data-go');
      if (what === 'start') {
        cover.hidden = true; phase = 'ready';
        msg('Ekka — pick 1. Toss her up!');
        try { svg.focus({ preventScroll: true }); } catch (err) {}
      } else if (what === 'out') {
        var win = cleared >= 3;
        done({ win: win, score: cleared * 25 + got * 5, sikke: win ? 12 : 4 });
      }
    });
    hudUp(); draw(); loop();
    showCover('Gutte',
      '<p>Five stones, one hand — the courtyard ladder: ekka, dukka, tikka, chauka.</p>' +
      '<ol><li><b>Tap</b> to toss the mother stone up.</li>' +
      '<li>While she flies, <b>tap the ground stones</b> — each rung asks for one more.</li>' +
      '<li><b>Tap her to catch</b> on the way down, or the rung is lost.</li>' +
      '<li><b>Challenge:</b> climb all four rungs in six tosses.</li></ol>',
      'Shuru — play!', 'start');

    function teardown() {
      over = true;
      if (raf) cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      document.removeEventListener('keydown', onKey);
    }
    teardown.destroy = teardown;
    return teardown;
  }

  /* ================================================================== REGISTRY
     Push, never replace: games.js owns the array. ONE game from this file is on the shelf now.
     ARCHIVED, unregistered, their engines kept above for the day one earns its card back
     through one-in-one-out and the clock and touch checks (games spec §3.1):
       kancha  — removed by the owner (8 Oct 2026): fun, but broken on phones, and it teaches
                 nothing the app is for
       gutte   — removed by the owner (8 Oct 2026): the controls decided it more than timing did
       patang, gillidanda, pithoo — archived earlier (founder's verdict)
     Pallanguzhi is heritage play (docs/32): teaches:false, it reports no answers and pays nothing;
     the host says "played for fun". */
  W.IND_GAMES = W.IND_GAMES || [];
  W.IND_GAMES.push(
    { id: 'pallanguzhi', name: 'Pallanguzhi', sub: 'sow the shells, take the kasi', icon: 'star', minutes: 6,
      blurb: 'Pallanguzhi, Tamil Nadu \u2014 played across South India as Ali Guli Mane (Karnataka), Vamana Guntalu (Andhra Pradesh) and Kuzhipara (Kerala). Ask your family what you call it. Sow your shells round the board and fill your store; families play many ways, this is one simple way.',
      how: 'Sow a cup of shells round the board, one in each. Stop just before an empty cup and the cup beyond is yours: the kasi.',
      setup: [
        { id: 'len', ask: 'How long', def: 'short', options: [{ id: 'short', label: 'First to 20', sub: 'a short game' }, { id: 'full', label: 'First to 36', sub: 'the whole game' }] },
        { id: 'foe', ask: 'Gattu', def: 'auto', options: [{ id: 'auto', label: 'Grows with you', sub: 'looks further when you win' }, { id: 'naya', label: 'Naya', sub: 'just learning' },
          { id: 'saathi', label: 'Saathi', sub: 'sees your next move' }, { id: 'ustaad', label: 'Ustaad', sub: 'looks far ahead' }] }],
      credit: 'Pallanguzhi, Tamil Nadu; Ali Guli Mane (Karnataka), Vamana Guntalu (Andhra Pradesh), Kuzhipara (Kerala)',
      tag: 'board', c: '#8f6428', c2: '#3a250b', teaches: false, review: false,
      engine: pallanguzhi }
  );
  /* the archived engines, reachable only by the checks that keep them honest — never the shelf */
  W.IND_GAMES_ARCHIVE = { kancha: kancha, gutte: gutte, patang: patang, gillidanda: gillidanda, pithoo: pithoo };
})();
