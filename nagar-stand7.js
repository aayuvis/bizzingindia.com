/* Sabhyata, age seven: the king's lake (docs/35). A long bank between two hills of granite, with gaps in it, and the water on its way.
   A palace elephant pushes a boulder and it rolls until something stops it. Touch a boulder and its roads are drawn: where each push would
   take it, and the ring where it would come to rest. Touch the arrow, or swipe the boulder, or press an arrow key. Any push can be taken back.
   The rules are nagar-roll.js; this draws them. Nothing is random and there is no enemy: it is the water.
   Krishnadevaraya stands on the bank, seen from behind, and no line is put in his mouth. The words are in data-nagar.js, STANDS[7]. */
(function (W) {
  'use strict';
  var R = W.IND_NAGAR_ROLL, PW = 1260, PH = 1584, U = 36, EL = Math.sin(62 * Math.PI / 180), CW = 4 * U, CH = 4 * EL * U;
  function cl(v) { return Math.max(0, Math.min(1, v)); } function ease(u) { return u * u * (3 - 2 * u); }

  function board(cv, load, still, moved) {
    var g = cv.getContext('2d'), A = W.IND_NAGAR_ART.k7, w = 0, h = 0, s = 1, ox = 0, oy = 0, t = 0, last = 0, raf = 0, dead = false, dpr = 1, rnd = Math.random, plate = 1, V = null, P = [], B = [], el = { x: 0, y: 0, d: 1, f: 0, flip: 0, go: 0 }, fix = [], job = null, lake = 0, lakeTo = 0, F = [], shake = 0;
    function cx(i) { return (i % 8 - 3.5) * CW; } function cy(i) { return ((i / 8 | 0) - 3) * CH; }
    function soft(a, b) { var c = document.createElement('canvas'), x, r; c.width = c.height = 96; x = c.getContext('2d'); r = x.createRadialGradient(48, 48, 0, 48, 48, 48); r.addColorStop(0, a); r.addColorStop(.45, b); r.addColorStop(1, b.replace(/[\d.]+\)$/, '0)')); x.fillStyle = r; x.fillRect(0, 0, 96, 96); return c; }
    var DARK = soft('rgba(30,14,6,.72)', 'rgba(30,14,6,.42)'), DUST = soft('rgba(240,206,160,.60)', 'rgba(226,186,138,.32)'), FOAM = soft('rgba(255,255,255,.95)', 'rgba(210,245,250,.45)');
    function img(n) { var m = load('n7/' + n); if (still && !m.ok && !m.ng) { m.ng = 1; m.addEventListener('load', function () { setTimeout(draw, 0); }); } return m; }
    function X(v) { return ox + v * s; } function Y(v) { return oy + v * s; }
    function blob(c, x, y, r, a, flat) { if (a <= 0) return; g.globalAlpha = cl(a); g.drawImage(c, X(x) - r * s, Y(y) - r * s * (flat || 1), r * 2 * s, r * 2 * s * (flat || 1)); g.globalAlpha = 1; }
    function spr(n, x, y, a, flip, lift, k) { var c = A.c[n], m = img('kit'); if (!m.ok || a <= 0) return; var z = U / A.k * s * (k || 1); g.globalAlpha = cl(a); if (flip) { g.save(); g.translate(X(x), 0); g.scale(-1, 1); g.drawImage(m, c[0], c[1], c[2], c[3], -c[4] * z, Y(y) - c[5] * z, c[2] * z, c[3] * z); g.restore(); } else g.drawImage(m, c[0], c[1], c[2], c[3], X(x) - c[4] * z, Y(y - (lift || 0)) - c[5] * z, c[2] * z, c[3] * z); g.globalAlpha = 1; }
    function ring(x, y, r, c, lw, dash) { g.beginPath(); g.ellipse(X(x), Y(y), r * s, r * s * .80, 0, 0, 6.3); g.setLineDash(dash ? [10 * s, 8 * s] : []); g.lineWidth = Math.max(lw / 3 * dpr, lw * s); g.strokeStyle = c; g.stroke(); g.setLineDash([]); }
    /* one push that could be made: dots along the way, a ring where the boulder would lie, a big arrow to touch */
    function road(r) {
      var p = r.path, a = p[0], z = p[p.length - 1], x0 = cx(a), y0 = cy(a), x1 = cx(z), y1 = cy(z), L = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / L, dy = (y1 - y0) / L, v = 150, on = r.tip || r.hot, col = on ? '#FFC233' : '#fff', q;
      for (v += still ? 0 : (t * 40) % 30; v < L - 52; v += 30) { g.beginPath(); g.arc(X(x0 + dx * v), Y(y0 + dy * v), Math.max(2 * dpr, 6 * s), 0, 6.3); g.fillStyle = col; g.fill(); g.lineWidth = Math.max(1 * dpr, 2 * s); g.strokeStyle = '#14161A'; g.stroke(); }
      if (L > CH * 1.2) { ring(x1, y1 + 4, 54, 'rgba(20,22,26,.75)', 8, 1); ring(x1, y1 + 4, 54, col, 4.6, 1); } if (r.how === 'gap') { ring(x1, y1 + 4, 54, '#14161A', 9); ring(x1, y1 + 4, 54, '#58D66B', 5.5); }
      q = Math.abs(dx) > .5 ? CW * .80 : CH * .86; var ax = X(x0 + dx * q), ay = Y(y0 + dy * q), R0 = Math.max(13 * dpr, 33 * s) * (on && !still ? 1 + .08 * Math.sin(t * 6) : 1), an = Math.atan2(dy, dx);
      g.beginPath(); g.arc(ax, ay, R0, 0, 6.3); g.fillStyle = col; g.fill(); g.lineWidth = R0 * .13; g.strokeStyle = '#14161A'; g.stroke(); g.save(); g.translate(ax, ay); g.rotate(an); g.lineCap = g.lineJoin = 'round'; g.lineWidth = R0 * .26; g.beginPath(); g.moveTo(-R0 * .46, 0); g.lineTo(R0 * .44, 0); g.moveTo(R0 * .06, -R0 * .40); g.lineTo(R0 * .46, 0); g.lineTo(R0 * .06, R0 * .40); g.stroke(); g.restore();
    }
    /* one body of water: a round pool in every square it has reached, joined to the pools beside it */
    function water() {
      if (!F.length) return; var on = {}; F.forEach(function (f) { if (f.u > 0) on[f.i] = f; });
      function fill(m, c) {
        g.fillStyle = c; g.beginPath(); F.forEach(function (f) {
          if (f.u <= 0) return; var u = ease(cl(f.u)), x = cx(f.i), y = cy(f.i), wob = 5 * Math.sin(f.i * 2.3) + (still ? 0 : 2.5 * Math.sin(t * 2 + f.i)), a = (f.gap ? 56 : CW * .50 + wob) + m, b = CH * .50 + wob + m, dv = R.DIR[f.d], px = x - dv[0] * CW * (1 - u) * .8, py = y - dv[1] * CH * (1 - u) * .8; if (a < 4 || b < 4) return;
          g.moveTo(X(px + a * u), Y(py)); g.ellipse(X(px), Y(py), a * u * s, b * u * s, 0, 0, 6.2832);
          [1, 2].forEach(function (d) { var k = R.next(f.i, d), e = on[k], z; if (!e || e.u < .7 || f.u < .7 || (f.gap || e.gap) && d === 1) return; z = (f.gap ? 50 : d === 1 ? CH * .40 : CW * .40) + m; if (d === 1) g.rect(X(x), Y(y - z), CW * s, 2 * z * s); else g.rect(X(x - z), Y(y), 2 * z * s, CH * s); }); if (on[f.i + 1] && on[f.i + 8] && on[f.i + 9] && f.i % 8 < 7) g.rect(X(x + 20), Y(y + 20), (CW - 40) * s, (CH - 40) * s);
        }); g.fill();
      }
      F.forEach(function (f) { if (f.u > 0) blob(DARK, cx(f.i), cy(f.i) + 6, 104, cl(f.u) * .8, .86); }); fill(7, '#EAFBFC'); fill(0, '#2C7F8E'); fill(-20, '#328C99'); g.lineCap = 'round';
      F.forEach(function (f, k) { if (f.u < 1) return; var x = cx(f.i), y = cy(f.i), j, a; for (j = 0; j < 3; j++) { a = still ? .45 : .2 + .35 * Math.sin(t * 2.2 + k * 1.3 + j * 2); if (a <= 0) continue; g.strokeStyle = 'rgba(220,248,250,' + a.toFixed(2) + ')'; g.lineWidth = Math.max(1 * dpr, 3 * s); g.beginPath(); g.moveTo(X(x - 34 + j * 14), Y(y - 26 + j * 25)); g.quadraticCurveTo(X(x - 12 + j * 14), Y(y - 34 + j * 25), X(x + 12 + j * 14), Y(y - 26 + j * 25)); g.stroke(); } if (f.gap && !still) blob(FOAM, x + Math.sin(t * 9 + k) * 12, y + 30 + (t * 90 + k * 40) % 60, 34, .8, .7); });
    }
    function draw() {
      if (dead || w < 2) return; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#5a3620'; g.fillRect(0, 0, w, h); g.fillStyle = '#2C7484'; g.fillRect(0, 0, w, Math.max(0, Y(-PH / 2) + 2)); g.save(); if (shake > 0 && !still) g.translate(Math.sin(t * 90) * shake * 7 * s, 0); var m = img('d' + plate), Q = [], k; if (m.ok) g.drawImage(m, X(-PW / 2), Y(-PH / 2), PW * s, PH * s);
      if (lake > 0) { k = img('full'); if (k.ok) { var fh = A.full * s, up = (1 - ease(lake)) * 26 * s; g.globalAlpha = cl(lake * 1.6); g.drawImage(k, X(-PW / 2), Y(-PH / 2) - up, PW * s, fh); g.globalAlpha = 1; if (m.ok) { var kx = A.king[plate - 1]; g.save(); g.beginPath(); g.ellipse(X(kx[0] - PW / 2), Y(kx[1] - PH / 2), 36.5 * s, 34 * s, 0, 0, 6.3); g.rect(X(kx[0] - 5 - PW / 2), Y(kx[1] - PH / 2), 10 * s, 90 * s); g.clip(); g.drawImage(m, X(-PW / 2), Y(-PH / 2), PW * s, PH * s); g.restore(); } } }
      if (!V) { g.restore(); return; }
      fix.forEach(function (f) { if (f.k === 'fill') spr('fill', cx(f.i), cy(f.i), 1); }); water();
      if (V.aim) V.aim.forEach(function (i) { var b = [X(cx(i) - CW / 2) + 9 * s, Y(cy(i) - CH / 2) + 9 * s, CW * s - 18 * s, CH * s - 18 * s]; g.setLineDash([9 * s, 9 * s]); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(1 * dpr, 3 * s); g.strokeRect(b[0], b[1], b[2], b[3]); g.setLineDash([]); });
      if (V.gaps) V.gaps.forEach(function (i) { var a = still ? .8 : .55 + .35 * Math.sin(t * 3); ring(cx(i), cy(i) + 4, 50, 'rgba(20,22,26,.7)', 8, 1); ring(cx(i), cy(i) + 4, 50, 'rgba(120,226,255,' + a.toFixed(2) + ')', 5, 1); });
      if (V.sel != null && !job) { ring(cx(V.sel), cy(V.sel) + 8, 66, '#14161A', 11); ring(cx(V.sel), cy(V.sel) + 8, 66, '#FFC233', 7); }
      fix.forEach(function (f) { if (f.k !== 'fill') Q.push([cy(f.i), function () { if (f.k === 'block') blob(DARK, cx(f.i) + 18, cy(f.i) + 12, 82, 1, .7); spr(f.k, cx(f.i), cy(f.i), 1); }]); });
      B.forEach(function (b) { Q.push([b.y, function () { blob(DARK, b.x + 24, b.y + 14 + b.low, 80, b.low > 8 ? 0 : 1, .72); spr(b.ax + b.f, b.x, b.y + b.low, 1); }]); });
      Q.push([el.y + 2, function () { var b = still || !el.go ? 0 : Math.abs(Math.sin(t * 9)) * 3; blob(DARK, el.x + 14, el.y + 12, 84, 1, .72); spr('e' + el.d + el.f, el.x, el.y, 1, el.flip, b); }]); Q.sort(function (a, b) { return a[0] - b[0]; }); Q.forEach(function (q) { q[1](); });
      if (V.roads && !job) V.roads.forEach(road);
      P.forEach(function (p) { var a = Math.min(1, p.l / p.m * 1.6) * Math.min(1, (p.m - p.l) * 6); blob(p.k ? FOAM : DUST, p.x, p.y, p.s * (1.6 - p.l / p.m * .6), a * .8, .7); }); g.restore();
    }
    function face(dx, dy) { if (Math.abs(dx) > Math.abs(dy)) { el.d = 1; el.flip = dx < 0 ? 1 : 0; } else if (dy) { el.d = dy < 0 ? 0 : 2; el.flip = 0; } }
    function tick(n) { if (dead) return; var d = Math.min(.05, (n - (last || n)) / 1000); last = n; t += d; shake = Math.max(0, shake - d * 3.4); lake += Math.max(-d * 2, Math.min(d * .8, lakeTo - lake)); F.forEach(function (f) { f.u += d * 3.2; }); P = P.filter(function (p) { p.l -= d; p.x += p.vx * d; p.y += p.vy * d; return p.l > 0; }); if (job) job.step(d); draw(); raf = W.requestAnimationFrame(tick); }
    function puff(x, y, k, n) { if (still) return; for (; n > 0; n--) { var m = .5 + rnd() * .6; P.push({ x: x + (rnd() - .5) * 90, y: y + (rnd() - .5) * 50, vx: (rnd() - .5) * 150, vy: -14 - rnd() * 40, l: m, m: m, k: k, s: 22 + rnd() * 24 }); } }
    /* one push, seen: she walks round behind it, leans on it, and it goes */
    function push(way, r, d, hear) {
      if (job) job.end(); return new Promise(function (ok) {
        var b = B.filter(function (b) { return b.i === r.path[0]; })[0], z = r.path[r.path.length - 1], pts = way.map(function (i) { return [cx(i), cy(i)]; }), j = 0, u = 0, dv = R.DIR[d], x0 = cx(r.path[0]), y0 = cy(r.path[0]), x1 = cx(z), y1 = cy(z), L = Math.hypot(x1 - x0, y1 - y0), gone = 0, sp = 260, e0 = null, ph = 0, done = 0, turn = b.f, lag = dv[0] ? CW * .92 : CH * .98;
        function over() { if (done) return; done = 1; job = null; el.go = 0; el.f = 1; b.i = z; b.x = x1; b.y = y1; var e = r.path[r.path.length - 2]; el.x = cx(e); el.y = cy(e); face(dv[0], dv[1]); if (r.how === 'gap') { B.splice(B.indexOf(b), 1); fix.push({ k: 'plug', i: z }); } if (r.how === 'ditch') { B.splice(B.indexOf(b), 1); fix.push({ k: 'fill', i: z }); } if (r.how === 'mud') b.low = 7; puff(x1, y1 + 14, r.how === 'mud' ? 1 : 0, 9); shake = r.how === 'stop' ? .7 : 1; if (hear) hear(r.how); draw(); ok(); }
        b.low = 0; if (still) { over(); return; }
        job = { end: over, step: function (dt) {
          if (!ph) { el.go = 1; el.f = [0, 1, 2, 1][(t * 9 | 0) % 4]; if (j >= pts.length - 1) { ph = 1; face(dv[0], dv[1]); e0 = [el.x, el.y]; u = 0; if (hear) hear('push'); return; } var a = pts[j], c = pts[j + 1], q; u += dt * Math.max(8, pts.length * 1.5); q = Math.min(1, u); face(c[0] - a[0], c[1] - a[1]); el.x = a[0] + (c[0] - a[0]) * q; el.y = a[1] + (c[1] - a[1]) * q; if (u >= 1) { u = 0; j++; } return; }
          sp = Math.min(1250, sp + dt * 2300); gone = Math.min(L, gone + sp * dt); var v = gone / L; b.x = x0 + (x1 - x0) * v; b.y = y0 + (y1 - y0) * v; if (r.how === 'ditch' && v > .8) b.low = (v - .8) * 90; b.ax = dv[0] ? 'x' : 'y'; var n = gone / (dv[0] ? 1 : EL) / U / 1.42 / (Math.PI / 4) * (dv[0] < 0 || dv[1] > 0 ? -1 : 1); b.f = (((turn + Math.round(n)) % 8) + 8) % 8; if (rnd() < .5) puff(b.x - dv[0] * 40, b.y + 16 - dv[1] * 30, 0, 1);
          var far = Math.max(0, gone - lag * 0), ex = b.x - dv[0] * lag, ey = b.y - dv[1] * lag, k = Math.min(1, dt * 9); el.f = [0, 1, 2, 1][(t * 12 | 0) % 4]; el.x += (ex - el.x) * k; el.y += (ey - el.y) * k; if (far >= L) over();
        } };
      });
    }
    function size() {
      var r = cv.parentNode.getBoundingClientRect(); dpr = Math.min(2, W.devicePixelRatio || 1); w = cv.width = Math.max(2, Math.round(r.width * dpr)); h = cv.height = Math.max(2, Math.round(r.height * dpr)); cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
      var GW = 8 * CW + 14, GH = 7 * CH + 74, m = 62 * dpr; s = Math.min(w / GW, h / GH); ox = w / 2; oy = h / 2 + 26 * s;
      if (ox - 4 * CW * s < m && oy - 3.6 * CH * s < m) { if (h - GH * s > m - 12 * dpr) oy = h - GH * s / 2 + 24 * s; else { s = Math.min((w - m + 12 * dpr) / GW, h / GH); ox = w - GW * s / 2; oy = h / 2 + 26 * s; } } draw(); if (moved) moved();
    }
    var ro = W.ResizeObserver ? new W.ResizeObserver(size) : null; if (ro) ro.observe(cv.parentNode); else W.addEventListener('resize', size); if (!still) raf = W.requestAnimationFrame(tick);
    return { size: size, draw: draw, push: push, puff: function (i, k, n) { puff(cx(i), cy(i), k, n); }, get busy() { return !!job; }, end: function () { if (job) job.end(); },
      day: function (n) { plate = n; P = []; F = []; job = null; lake = lakeTo = 0; },
      /* the field as the rules have it now */
      set: function (q) { if (job) job.end(); var old = B; B = q.b.map(function (i) { var o = old.filter(function (b) { return b.i === i; })[0]; return { i: i, x: cx(i), y: cy(i), ax: o ? o.ax : 'x', f: o ? o.f : i % 8, low: q.g[i] === 'm' ? 7 : 0 }; }); el.x = cx(q.e); el.y = cy(q.e); el.f = 1; el.go = 0; var m = R.day(q).map.join(''); fix = []; q.g.forEach(function (c, i) { if (c === 'S') fix.push({ k: 'plug', i: i }); if (m[i] === 'd' && c !== 'd') fix.push({ k: 'fill', i: i }); }); if (q.stone >= 0) fix.push({ k: 'block', i: q.stone }); draw(); },
      see: function (v) { V = v; draw(); },
      /* the water comes up to the bank, and through every gap that is still open */
      flood: function (cells) { return new Promise(function (ok) { lakeTo = 1; if (still) { lake = 1; F = cells.map(function (c) { return { i: c[0], d: c[1], gap: c[3], u: 1 }; }); draw(); setTimeout(ok, 20); return; } setTimeout(function () { if (dead) return; F = cells.map(function (c) { return { i: c[0], d: c[1], gap: c[3], u: -c[2] * .8 }; }); cells.forEach(function (c) { if (c[3]) puff(cx(c[0]), cy(c[0]) + 40, 1, 10); }); setTimeout(ok, cells.length ? 500 + cells.reduce(function (m, c) { return Math.max(m, c[2]); }, 0) * 260 : 500); }, 1300); }); },
      square: function (i) { return [(X(cx(i)) - CW * s / 2) / dpr, (Y(cy(i)) - CH * s / 2) / dpr, CW * s / dpr, CH * s / dpr]; },
      destroy: function () { dead = true; W.cancelAnimationFrame(raf); if (ro) ro.disconnect(); else W.removeEventListener('resize', size); } };
  }

  var BACK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 6l-6 6 6 6"/></svg>', UNDO = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5L4 10l5 5"/><path d="M4.500 10H14a5.500 5.500 0 0 1 0 11h-3"/></svg>', HAND = '<svg class="ng-hand" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11V4.6a1.6 1.6 0 0 1 3.2 0V10l5.6 1.2c1.2.3 2 1.3 1.9 2.5l-.4 3.9c-.2 1.9-1.8 3.4-3.7 3.4h-3.2c-1.2 0-2.3-.5-3-1.400L5 15.200c-.6-.8-.4-1.900.4-2.400.7-.5 1.600-.4 2.200.200L9 14.200z" fill="#fff" stroke="#14161A" stroke-width="1.500" stroke-linejoin="round"/></svg>', WAY = ['up', 'to the right', 'down', 'to the left'];
  function Stand(host, o, done) {
    var D = o.D, T = W.IND_NAGAR_TOWN, still = o.still, q = R.start(o), phase = 'plan', hint = null, aim = false, dead = false, timers = [], told = '', tries = 0, bd, morning = null, tall = [], sel = null, cur = 27, down = null, swiped = 0, held = 0;
    host.innerHTML = '<div class="ng-st ng-st4 ng-st1 ng-st7"><div class="ng-rain ng-field"><canvas role="img" aria-label="' + D.aria + '"></canvas><div class="ng-sqs"></div><button class="ng-ib ng-out" data-s="out" aria-label="Leave the lake">' + BACK + '</button></div><div class="ng-side ng-stside"><h2 class="ng-nm">' + D.name + '</h2><div class="ng-hd"><p class="ng-lampn"></p><p class="ng-ch"></p></div><p class="ng-say" aria-live="polite"></p><p class="ng-fires ng-gp"></p><div class="ng-ps"><p class="ng-fires ng-pu"></p><button class="ng-b ng-un" data-s="undo" data-k="undo">' + UNDO + '<span>' + D.undo + '</span></button></div><div class="ng-do"><button class="ng-b" data-s="ask" data-k="ask"></button><button class="ng-b" data-s="call" data-k="call"></button><button class="ng-go" data-s="go" data-k="go"></button></div></div></div>';
    var $ = function (c) { return host.querySelector(c); }, $$ = function (c) { return [].slice.call(host.querySelectorAll(c)); };
    function sfx(k) { o.sfx(k); } function wait(ms) { return new Promise(function (r) { timers.push(setTimeout(r, still ? 25 : ms)); }); }
    function say(x) { told = x; $('.ng-say').textContent = x; if (o.say) o.say(x); }
    function plan() { return phase === 'plan'; }
    function ways(i) { var n = R.on(q, i), L = [], w; if (n < 0) return L; w = R.walk(q); for (var d = 0; d < 4; d++) if (R.can(q, n, d, w)) { var r = R.roll(q, n, d); L.push({ d: d, path: r.path, how: r.how, tip: hint && hint[0] === i && hint[1] === d }); } return L; }
    function gaps() { var L = []; q.g.forEach(function (c, i) { if (c === 'G') L.push(i); }); return L; }
    function see() { var L = []; if (aim) q.g.forEach(function (c, i) { if (R.free(q, i)) L.push(i); }); bd.see({ sel: plan() ? sel : null, roads: plan() && sel != null && !aim ? ways(sel) : null, aim: aim ? L : null, gaps: plan() ? gaps() : null }); }
    function place() { $$('.ng-rf').forEach(function (b) { var p = bd.square(+b.getAttribute('data-r')), H = Math.max(44, p[3]), X = Math.max(44, p[2]); b.style.left = (p[0] - (X - p[2]) / 2).toFixed(1) + 'px'; b.style.top = (p[1] - (H - p[3]) / 2).toFixed(1) + 'px'; b.style.width = X.toFixed(1) + 'px'; b.style.height = H.toFixed(1) + 'px'; }); }
    function what(i) { var c = q.g[i], L, r; if (R.on(q, i) >= 0) { L = ways(i); return 'a boulder' + (i === sel ? ', chosen' : '') + (L.length ? '. It can be pushed ' + L.map(function (r) { return WAY[r.d] + (r.how === 'gap' ? ', into a gap' : ''); }).join(', ') : '. It cannot be pushed from here'); } if (i === q.e) return 'the elephant'; if (i === q.stone) return 'the masons’ stone'; r = sel != null && ways(sel).filter(function (r) { return r.path.indexOf(i) > 0; })[0]; if (r) return 'push the boulder ' + WAY[r.d]; return c === 'G' ? 'a gap in the bank' : c === 'S' ? 'a gap that is closed' : c === '#' ? (i < 8 ? 'the bank' : 'rock') : c === 'm' ? 'mud' : c === 'd' ? 'a ditch' : 'open ground'; }
    function press() { $('.ng-sqs').innerHTML = plan() ? q.g.map(function (c, i) { var b = R.on(q, i) >= 0, tip = hint && hint[0] === i; if (c === '#' && i !== q.stone && !b) return ''; return '<button class="ng-rf' + (tip ? ' tip' : '') + '" data-r="' + i + '" data-k="r' + i + '" tabindex="' + (i === cur ? 0 : -1) + '"' + (b ? ' aria-pressed="' + (i === sel) + '"' : '') + ' aria-label="Row ' + ((i / 8 | 0) + 1) + ', square ' + (i % 8 + 1) + ': ' + what(i) + '">' + (tip && sel == null ? HAND : '') + '</button>'; }).join('') : ''; place(); }
    function row(n, on, cls) { var x = '', i; for (i = 0; i < n; i++) x += '<i class="' + cls + (i < on ? ' on' : '') + '"></i>'; return x; }
    function panel() {
      var on = plan(), run = phase === 'run', after = phase === 'after', end = phase === 'end', foc = document.activeElement && host.contains(document.activeElement) ? document.activeElement.getAttribute('data-k') : null, N = R.day(q), G = N.map[0].split('G').length - 1, op = R.gaps(q), lf = R.left(q);
      $('.ng-lampn').innerHTML = '<b>' + q.lamps + '</b> of 9 lamps lit'; $('.ng-ch').textContent = end ? D.full : 'Day ' + (q.i + 1) + ' of ' + q.n; $('.ng-gp').hidden = end; $('.ng-ps').hidden = end || after || run;
      $('.ng-gp').innerHTML = '<span>' + (op ? D.gaps[op === 1 ? 0 : 1].replace('{n}', op) : D.shut) + '</span><b role="img" aria-label="' + (G - op) + ' of ' + G + ' gaps closed">' + row(G, G - op, 'gp') + '</b>'; $('.ng-pu').innerHTML = '<span>' + D.pushes + '</span><b role="img" aria-label="' + lf + ' of ' + N.push + ' pushes left">' + row(N.push, lf, 'pu') + '</b>';
      var a = $('[data-s="ask"]'), c = $('[data-s="call"]'), go = $('[data-s="go"]'), un = $('[data-s="undo"]'), own = on && q.i > 3 && !tries && !q.back.length; un.disabled = !on || !q.back.length; un.classList.toggle('tip', hint === 'back');
      a.hidden = end || after && !morning.lost; a.disabled = run || on && (hint != null || own || !op); a.innerHTML = after ? 'This day again' : 'Show me a push' + (own ? '<small>After one try</small>' : ''); c.hidden = after || end; c.disabled = !on || !q.calls && !aim; c.innerHTML = aim ? 'Not now' : D.call + '<small>' + (q.calls ? D.once : D.used) + '</small>';
      go.disabled = run; go.innerHTML = end ? 'Back to the city' : after ? (q.i + 1 < q.n ? 'Next day' : 'See what came of it') : run ? 'The water is coming' : D.go + '<small>' + (op ? D.holes[op === 1 ? 0 : 1].replace('{n}', op) : D.allshut) + '</small>'; go.classList.toggle('wait', on && op > 0);
      var sd = $('.ng-stside'), up = W.innerHeight > W.innerWidth; if (up !== tall[0] || W.innerWidth !== tall[1]) tall = [up, W.innerWidth, 0]; sd.style.minHeight = ''; if (up) { tall[2] = Math.min(W.innerHeight * .5, Math.max(tall[2], sd.offsetHeight)); sd.style.minHeight = tall[2] + 'px'; }
      press(); if (foc) { var f = host.querySelector('[data-k="' + foc + '"]') || host.querySelector('[data-r="' + cur + '"]'); if (f && !f.disabled && !f.hidden) f.focus({ preventScroll: true }); }
    }
    function look() { see(); panel(); }
    function begin() { phase = 'plan'; hint = null; aim = false; sel = null; held = 0; R.open(q); morning = { lamps: q.lamps, calls: q.calls, lost: 0 }; bd.day(q.i + 1); bd.set(q); cur = q.b[0]; if (!q.i) hint = R.tip(q); say(D.day[q.i]); look(); }
    /* the squares she walks to get behind the boulder */
    function walkTo(a, b) { var Q = [a], from = {}, h = 0, w = R.walk(q); from[a] = -1; while (h < Q.length) { var i = Q[h++], d, k, L; if (i === b) { L = []; for (k = b; k >= 0; k = from[k]) L.unshift(k); return L; } for (d = 0; d < 4; d++) { k = R.next(i, d); if (k >= 0 && w[k] && from[k] == null) { from[k] = i; Q.push(k); } } } return [a, b]; }
    function shove(i, d) {
      var n = R.on(q, i), k = R.next(i, d), back = R.next(i, (d + 2) % 4); if (n < 0) return false; if (bd.busy) bd.end();
      if (!R.can(q, n, d)) { say(!R.left(q) ? D.none : k < 0 || R.solid(q, k) || R.on(q, k) >= 0 ? D.block : D.behind); sfx('sab-no'); return false; }
      var way = walkTo(q.e, back), was = R.gaps(q), r = R.push(q, n, d), z = r.path[r.path.length - 1], my = ++held; hint = null; sel = r.how === 'gap' || r.how === 'ditch' ? null : z; cur = sel == null ? (q.b[0] == null ? q.e : q.b[0]) : z; var op = R.gaps(q);
      say(r.how === 'gap' ? (op ? D.one : D.good) : r.how === 'ditch' ? D.filled : r.how === 'mud' ? D.stuck : !R.left(q) && op ? D.none : D.rolls); panel();
      bd.push(way, r, d, function (how) { sfx(how === 'push' ? 'sab-road' : how === 'gap' ? 'unlock' : how === 'ditch' ? 'sab-build' : 'tap'); }).then(function () { if (dead || my !== held) return; if (was && !op) sfx('win'); see(); }); see(); return true;
    }
    function undo() { if (!plan() || !q.back.length) return; held++; if (bd.busy) bd.end(); R.undo(q); hint = null; aim = false; sel = null; bd.set(q); cur = q.b[0]; sfx('tap'); say(D.undone); look(); }
    function tap(i) {
      if (!plan()) return false; if (bd.busy) bd.end(); cur = i; var c = q.g[i], L, r, k;
      if (aim) { if (!R.stone(q, i)) { say(D.cannot); sfx('sab-no'); return false; } aim = false; hint = null; sel = null; bd.set(q); bd.puff(i, 0, 9); sfx('sab-build'); say(D.built); look(); return true; }
      if (R.on(q, i) >= 0) { if (sel === i) { sel = null; look(); return true; } sel = i; L = ways(i); sfx('tap'); say(!R.left(q) ? D.none : L.length ? D.pick : D.nobody); look(); return true; }
      if (sel != null) { r = ways(sel).filter(function (r) { return r.path.indexOf(i) > 0; })[0]; if (r) return shove(sel, r.d); for (k = 0; k < 4; k++) if (R.next(sel, k) === i) return shove(sel, k); }
      say(c === 'G' ? D.gap : c === 'S' ? D.closed : c === 'm' ? D.mud : c === 'd' ? D.ditch : i === q.e ? D.her : i === q.stone ? D.mason : D.first); if (sel != null) sel = null; look(); return false;
    }
    /* where the water would go: out of each open gap and down, round what stands in its way */
    function flood() { var L = [], seen = {}, Q = gaps().map(function (i) { return [i, 2, 0, 1]; }), h = 0; Q.forEach(function (z) { seen[z[0]] = 1; }); while (h < Q.length && L.length < 9 * Math.max(1, gaps().length)) { var z = Q[h++], d; L.push(z); [2, 1, 3].forEach(function (d) { if (z[3] && d !== 2) return; var k = R.next(z[0], d); if (k < 0 || seen[k] || R.solid(q, k) || R.on(q, k) >= 0 || q.g[k] === 'G' || q.g[k] === 'S') return; seen[k] = 1; Q.push([k, d, z[2] + 1, 0]); }); } return L; }
    function out() { if (bd.busy) bd.end(); var G = R.go(q), L = flood(); phase = 'run'; hint = null; aim = false; sel = null; held++; sfx('sab-road'); say(D.go1); look(); bd.flood(L).then(function () { if (dead) return; morning.lost = G.lost; q.lamps = G.lamps; if (G.lost) sfx('sab-no'); return wait(500).then(function () { if (!dead) after(G); }); }); }
    function after(G) { phase = 'after'; sfx(G.open ? 'finish' : 'win'); say(G.open ? D.lost[G.open === 1 ? 0 : 1].replace('{n}', G.open) + ' ' + D.why[q.i] : D.safe[q.i]); look(); $('[data-s="go"]').focus({ preventScroll: true }); }
    function onward() { tries = 0; if (q.i + 1 < q.n) { q.i++; return begin(); } phase = 'end'; var n = q.lamps; say(n === 9 ? D.end[0] : (n > 4 ? D.end[1] : D.end[2]).replace('{n}', n)); sfx(n > 4 ? 'win' : 'finish'); look(); $('[data-s="go"]').focus({ preventScroll: true }); }
    function again() { var c = morning.calls; tries++; q.lamps = morning.lamps; q.calls = c; begin(); }
    function call() { if (aim) { aim = false; say(D.day[q.i]); look(); return; } if (!q.calls) return; if (bd.busy) bd.end(); aim = true; sel = null; hint = null; say(D.where); look(); }
    function advise() { if (bd.busy) bd.end(); var t = R.tip(q); if (t == null) { say(q.back.length ? D.tipback : D.first); hint = q.back.length ? 'back' : null; look(); return; } hint = t; sfx('tap'); if (t === 'back') { say(D.tipback); sel = null; } else { sel = t[0]; cur = t[0]; say(D.tip); } look(); }
    function click(e) {
      if (swiped) { swiped = 0; return; } var b = e.target.closest && e.target.closest('button'); if (!b || b.disabled) return; var r = b.getAttribute('data-r'), s = b.getAttribute('data-s');
      if (r != null) tap(+r); else if (s === 'out') { if (o.out) o.out(); } else if (s === 'undo') undo(); else if (s === 'ask') { if (phase === 'after') again(); else advise(); } else if (s === 'call') call(); else if (s === 'go') { if (plan()) out(); else if (phase === 'after') onward(); else if (phase === 'end') done(q.lamps); }
    }
    /* a swipe that starts on a boulder is a push */
    function pd(e) { swiped = 0; var b = e.target.closest && e.target.closest('.ng-rf'); down = b && plan() && !aim && R.on(q, +b.getAttribute('data-r')) >= 0 ? [e.clientX, e.clientY, +b.getAttribute('data-r')] : null; }
    function pu(e) { if (!down) return; var x = e.clientX - down[0], y = e.clientY - down[1], i = down[2]; down = null; if (Math.max(Math.abs(x), Math.abs(y)) < 22 || !plan()) return; swiped = 1; setTimeout(function () { swiped = 0; }, 60); sel = i; if (!shove(i, Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0)) look(); }
    host.addEventListener('click', click); host.addEventListener('pointerdown', pd); W.addEventListener('pointerup', pu); bd = board($('canvas'), T.img, still, function () { if (bd && phase === 'plan') place(); }); bd.size(); begin();
    function step(v) { var on = document.activeElement && document.activeElement.getAttribute('data-r'); if (on != null) cur = +on; var x = cur % 8 + v[0], y = (cur / 8 | 0) + v[1]; while (x >= 0 && y >= 0 && x < 8 && y < 7 && !$('[data-r="' + (y * 8 + x) + '"]')) { x += v[0]; y += v[1]; } if (x < 0 || y < 0 || x > 7 || y > 6) return; cur = y * 8 + x; $$('.ng-rf').forEach(function (b) { b.tabIndex = +b.getAttribute('data-r') === cur ? 0 : -1; }); var b = $('[data-r="' + cur + '"]'); if (b) b.focus({ preventScroll: true }); }
    function pickN(n) { var L = q.b.slice().sort(function (a, b) { return a - b; }); if (L[n] == null) return; sel = null; tap(L[n]); var b = $('[data-r="' + L[n] + '"]'); if (b) b.focus({ preventScroll: true }); }
    return { get q() { return q; }, get phase() { return phase; }, get said() { return told; }, get hint() { return hint; }, get sel() { return sel; }, get aim() { return aim; }, get busy() { return bd.busy; }, board: bd, out: o.out, tap: tap, shove: shove, undo: undo, jump: function (i) { q.i = i; tries = 0; q.lamps = 9; q.calls = 1; begin(); },
      key: function (e) { var d = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[e.key], b; if (d != null) { if (plan() && sel != null) { if (!shove(sel, d)) look(); } else step(R.DIR[d]); return true; } if (/^[1-5]$/.test(e.key)) { if (plan()) pickN(+e.key - 1); return true; } b = { h: 'ask', c: 'call', n: 'go', u: 'undo' }[String(e.key).toLowerCase()]; if (b) { b = $('[data-s="' + b + '"]'); if (!b.disabled && !b.hidden) b.click(); return true; } return false; },
      destroy: function () { dead = true; timers.forEach(clearTimeout); bd.destroy(); host.removeEventListener('click', click); host.removeEventListener('pointerdown', pd); W.removeEventListener('pointerup', pu); } };
  }
  W.IND_NAGAR_STAND7 = { make: Stand };
})(window);
