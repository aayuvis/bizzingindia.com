/* Sabhyata, age eight: Shivaji's lights (docs/35). Night at Sindhudurg, and every ship on the sea sails to the nearest light.
   The child lights lamps on the rocks, and puts them out again: the grey ships must follow them, the friends must not. The rules
   are nagar-lights.js; this draws them. Every ship trails the line it will sail, with a mark where that line ends, and turns its
   bow the moment a lamp is lit, so the rule can be seen before it is read. Nothing is random.
   The grey ships are Vismriti, the Forgetting: nobody is aboard, and they are nobody's navy. Shivaji stands on his own wall,
   seen from behind; he sends one pilot boat, and is never steered. The words are in data-nagar.js, STANDS[8]. */
(function (W) {
  'use strict';
  var R = W.IND_NAGAR_LIGHTS, IW = 2000, IH = 1600, CAM = { v: [[1, 0, 0, 0], [0, .74571, .66627, -11.63316], [0, -.66627, .74571, -61.34949]], f: 1.38889 };
  var LX = [-11.3, -9, -6.7, -2.3, 0, 2.3, 6.7, 9, 11.3], SPEED = 4.3, DEG = 180 / Math.PI;
  function cl(v) { return Math.max(0, Math.min(1, v)); }
  function at(p, d) { for (var i = 1; i < p.length; i++) { var x = p[i][0] - p[i - 1][0], y = p[i][1] - p[i - 1][1], L = Math.sqrt(x * x + y * y); if (d <= L || i === p.length - 1) { var k = L ? Math.min(1, d / L) : 1; return [p[i - 1][0] + x * k, p[i - 1][1] + y * k]; } d -= L; } return p[0]; }
  function long(p) { var s = 0, i; for (i = 1; i < p.length; i++) s += Math.sqrt(Math.pow(p[i][0] - p[i - 1][0], 2) + Math.pow(p[i][1] - p[i - 1][1], 2)); return s; }

  /* the sea. Everything on it stands at its own place; `moved` is told when the page has changed its shape */
  function board(cv, load, still, moved) {
    var g = cv.getContext('2d'), A = W.IND_NAGAR_ART.k8, w = 0, h = 0, s = 1, ox = 0, oy = 0, t = 0, last = 0, raf = 0, dead = false, dpr = 1, rnd = Math.random, P = [], N = null, SH = [], LN = [], F = [], lit = [1, 1, 1, 1, 1, 1, 1, 1, 1], tide = 0, tideTo = 0, boat = null, fog = 1, fogTo = 1, GL = [];
    function soft(a, b) { var c = document.createElement('canvas'), x, r; c.width = c.height = 96; x = c.getContext('2d'); r = x.createRadialGradient(48, 48, 0, 48, 48, 48); r.addColorStop(0, a); r.addColorStop(.45, b); r.addColorStop(1, b.replace(/[\d.]+\)$/, '0)')); x.fillStyle = r; x.fillRect(0, 0, 96, 96); return c; }
    /* the white water round a rock: broken rings, never a clean circle */
    function ring(seed) { var c = document.createElement('canvas'), x, i, q = seed; function z() { q = q * 16807 % 2147483647; return q / 2147483647; } c.width = c.height = 220; x = c.getContext('2d'); x.lineCap = 'round'; for (i = 0; i < 74; i++) { var a = z() * 6.283, r = 78 + z() * 24, k = .08 + z() * .30; x.strokeStyle = 'rgba(226,242,250,' + (.10 + z() * .34).toFixed(2) + ')'; x.lineWidth = 1.5 + z() * 5; x.beginPath(); x.arc(110, 110, r, a, a + k); x.stroke(); } return c; }
    var MIST = soft('rgba(196,208,232,.60)', 'rgba(160,176,210,.26)'), GOLD = soft('rgba(255,232,160,1)', 'rgba(255,176,60,.28)'), FIRE = soft('rgba(255,236,170,1)', 'rgba(255,140,40,.34)'), COLD = soft('rgba(200,226,255,.9)', 'rgba(120,170,240,.25)'), DARK = soft('rgba(0,8,16,.62)', 'rgba(0,8,16,.34)'), FOAM = soft('rgba(236,246,250,.62)', 'rgba(214,234,244,.22)'), RING = [ring(7), ring(99), ring(4021)], i;
    for (i = 0; i < 60; i++) GL.push([rnd() * 40 - 24, rnd() * 34 + 1, rnd() * 6.3, .6 + rnd()]);
    function pj(x, y, z) { var q = CAM.v.map(function (r) { return r[0] * x + r[1] * y + r[2] * (z || 0) + r[3]; }), d = -q[2]; return [(.5 + CAM.f * q[0] / d) * IW * s + ox, (.5 - CAM.f * IW / IH * q[1] / d) * IH * s + oy, d]; }
    function img(n) { var m = load('n8/' + n); if (still && !m.ok && !m.ng) { m.ng = 1; m.addEventListener('load', function () { setTimeout(draw, 0); }); } return m; }
    /* one cell of a sheet, standing at (x, y): `k` makes it bigger, `lean` tips it over */
    function spr(sheet, n, x, y, z, k, a, lean) {
      var S = A[sheet], c = S && S.c[n], m = img(sheet); if (!c || !m.ok || a <= 0) return; var p = pj(x, y, z), q = S.d / p[2] * (k || 1) * s, X = p[0], Y = p[1]; g.globalAlpha = Math.min(1, a);
      if (lean) { g.save(); g.translate(X, Y); g.rotate(lean); X = Y = 0; } g.drawImage(m, c[0], c[1], c[2], c[3], X - c[6] * c[4] * q, Y - c[7] * c[5] * q, c[4] * q, c[5] * q); if (lean) g.restore(); g.globalAlpha = 1;
    }
    function mode(m) { g.globalCompositeOperation = m; }
    function glow(c, x, y, z, r, a, flat) { var p = pj(x, y, z), q = r / p[2] * CAM.f * IW * s; g.globalAlpha = cl(a); g.drawImage(c, p[0] - q, p[1] - q * (flat || 1), q * 2, q * 2 * (flat || 1)); g.globalAlpha = 1; }
    function flame(x, y, z, n, big) {
      var f = still ? 0 : Math.sin(t * 9 + n * 2) * .10 + Math.sin(t * 23 + n) * .06, p = pj(x, y, z), k = CAM.f * IW * s / p[2] * .62 * (big || 1);
      [['#FF8A1E', 1, 1], ['#FFD65A', .66, .72], ['#FFFBE6', .34, .44]].forEach(function (c) { var a = k * .62 * c[1], b = k * (2.3 + f) * c[2], Y = p[1] + k * .16, X = p[0], top = X + f * k * .8; g.fillStyle = c[0]; g.beginPath(); g.moveTo(top, Y - b); g.bezierCurveTo(X + a * .5, Y - b * .6, X + a * 1.25, Y - b * .3, X, Y); g.bezierCurveTo(X - a * 1.25, Y - b * .3, X - a * .5, Y - b * .6, top, Y - b); g.fill(); });
    }
    /* the light a fire lays on the water: a warm pool, and a broken glint towards us */
    function pool(x, y, r, a, n) { mode('lighter'); glow(FIRE, x, y, 0, r, a * .34, .66); for (var i = 1; i < 7; i++) glow(FIRE, x + (still ? 0 : Math.sin(t * 2.3 + i * 1.7 + n) * .16), y - 1.0 - i * .62, 0, .85 - i * .07, a * (.52 - i * .06), .26); mode('source-over'); }
    function dots(L) {
      if (L.a <= 0) return; var n = long(L.pts), d = L.from || 0, k = still ? 0 : (t * 1.7) % 1.15, col = L.f ? '#FFD98A' : '#B9D8FF', u = Math.max(2.2 * dpr, s * 7.5); g.fillStyle = col;
      for (d += 2.1 + k; d < n - .5; d += 1.15) { var q = at(L.pts, d), p = pj(q[0], q[1], .05); g.globalAlpha = L.a * (L.turn != null && d > L.turn ? .62 : .95); g.beginPath(); g.arc(p[0], p[1], u * 61 / p[2] * (L.turn != null && d > L.turn ? .8 : 1), 0, 6.3); g.fill(); } g.globalAlpha = 1;
    }
    /* where a line ends: a tick, or the lamp it will cost. Lines that end at one place come in from different sides, and so do their marks */
    function marks() {
      var r = Math.max(9.5 * dpr, s * 30) * 1.75, i, j, k; LN.forEach(function (L) { var q = at(L.pts, Math.max(1.6, long(L.pts) - (L.end === 'home' ? 2.6 : .1))); L.at = pj(q[0], q[1], .1); });
      for (k = 0; k < 24; k++) for (i = 0; i < LN.length; i++) for (j = 0; j < i; j++) { var a = LN[i].at, b = LN[j].at, x = a[0] - b[0], y = a[1] - b[1], d = Math.sqrt(x * x + y * y); if (d >= r) continue; if (d < 1) { x = 1; y = i % 2 ? .4 : -.4; d = 1; } var m = (r - d) / 2 / d; a[0] += x * m; a[1] += y * m; b[0] -= x * m; b[1] -= y * m; }
      LN.forEach(mark);
    }
    function mark(L) {
      var p = L.at, r = Math.max(9.5 * dpr, s * 30), y;
      if (L.bell) { var b = pj(L.bell[0], L.bell[1], .1), e = r * .74; g.fillStyle = '#14161A'; g.strokeStyle = '#fff'; g.lineWidth = r * .16; g.beginPath(); g.arc(b[0], b[1], e, 0, 6.3); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); y = b[1] - e * .5; g.moveTo(b[0], y); g.bezierCurveTo(b[0] + e * .5, y, b[0] + e * .36, y + e * .6, b[0] + e * .56, y + e * .82); g.lineTo(b[0] - e * .56, y + e * .82); g.bezierCurveTo(b[0] - e * .36, y + e * .6, b[0] - e * .5, y, b[0], y); g.fill(); g.beginPath(); g.arc(b[0], y + e * .94, e * .16, 0, 6.3); g.fill(); }
      g.fillStyle = L.ok ? '#FFC233' : '#14161A'; g.strokeStyle = L.ok ? '#14161A' : '#FF8A5C'; g.lineWidth = r * .20; g.beginPath(); g.arc(p[0], p[1], r, 0, 6.3); g.fill(); g.stroke(); g.lineCap = g.lineJoin = 'round'; g.lineWidth = r * .26; g.beginPath();
      if (L.ok) { g.moveTo(p[0] - r * .42, p[1] + r * .04); g.lineTo(p[0] - r * .10, p[1] + r * .36); g.lineTo(p[0] + r * .46, p[1] - r * .34); } else { g.strokeStyle = '#FF8A5C'; g.moveTo(p[0] - r * .34, p[1] - r * .34); g.lineTo(p[0] + r * .34, p[1] + r * .34); g.moveTo(p[0] + r * .34, p[1] - r * .34); g.lineTo(p[0] - r * .34, p[1] + r * .34); } g.stroke(); g.globalAlpha = 1;
    }
    function foamy(x, y, r, a, n) { var k = still ? 0 : Math.sin(t * .9 + n * 2.1) * .05; glowRing(RING[n % 3], x, y, r * (1.42 + k), a * .95); glowRing(RING[(n + 1) % 3], x, y, r * (1.68 - k * 1.6), a * .5); }
    function glowRing(c, x, y, r, a) { var p = pj(x, y, 0), q = r / p[2] * CAM.f * IW * s; g.globalAlpha = cl(a); g.drawImage(c, p[0] - q, p[1] - q * .78, q * 2, q * 1.56); g.globalAlpha = 1; }
    function rock(q, k, a, n) { foamy(q[0], q[1], q[2], a, n); spr('rock', k, q[0], q[1], 0, q[2] / 1.5 * (.62 + .38 * a), a); }
    function draw() {
      if (dead || w < 2) return; mode('source-over'); g.fillStyle = '#06222f'; g.fillRect(0, 0, w, h); var m = img('sea'), Q = [], i; if (m.ok) g.drawImage(m, ox, oy, IW * s, IH * s);
      if (!still) { mode('lighter'); GL.forEach(function (q) { var a = Math.sin(t * q[3] * 2 + q[2]); if (a > .2) glow(FOAM, q[0] + Math.sin(t * .3 + q[2]) * .5, q[1], 0, .30, (a - .2) * (q[0] < -4 ? .8 : .34), .4); }); mode('source-over'); }
      pool(R.HOME[0], R.HOME[1] + .5, 7.5, .9, 0); if (N) {
        N.posts.forEach(function (p, i) { if (F[i] > .02) pool(p[0], p[1] - .8, 7, F[i], i); });
        /* the low rocks: a shape under the water until the bell, a rock after it */
        N.low.forEach(function (q, i) { if (tide < 1) { spr('rock', 3 + i % 2, q[0], q[1], -.5, q[2] / 1.5 * .94, .50 * (1 - tide)); glow(COLD, q[0], q[1], 0, q[2] * 1.1, .10 * (1 - tide), .7); } });
        LN.forEach(dots);
        N.posts.forEach(function (p, i) { Q.push([p[1], function () { foamy(p[0], p[1], R.REEF, .9, i); spr('post', 0, p[0], p[1], 0, 1, 1); if (F[i] > .02) spr('post', 1, p[0], p[1], 0, 1, F[i]); }]); });
        N.rocks.forEach(function (q, i) { Q.push([q[1], function () { rock(q, i % 3, 1, i + 3); }]); });
        if (tide > .01) N.low.forEach(function (q, i) { Q.push([q[1], function () { rock(q, 3 + i % 2, tide, i + 5); }]); });
      }
      SH.forEach(function (b, i) {
        if (b.a <= 0) return; Q.push([b.y, function () {
          var z = still ? 0 : Math.sin(t * 1.5 + i * 1.9) * .10, k = ((Math.round(b.dir * DEG / 30) % 12) + 12) % 12, lean = (still ? 0 : Math.sin(t * 1.1 + i) * .025) + (b.tip || 0) * .24; glow(DARK, b.x, b.y - .1, 0, 2.3, .9 * b.a, .5); if (!b.f) glow(MIST, b.x, b.y, .3, 2.7, .42 * b.a, .6); else pool(b.x - Math.cos(b.dir) * 1.9, b.y - Math.sin(b.dir) * 1.9 - .1, 2.0, .8 * b.a, i);
          spr(b.f ? 'ship' : 'grey', k, b.x, b.y, z, b.f ? 1.06 : 1, b.a * (b.f ? 1 : .94), lean); mode('lighter'); if (b.f) glow(FIRE, b.x - Math.cos(b.dir) * 1.98, b.y - Math.sin(b.dir) * 1.98, 1.5 + z, .8, .8 * b.a); else glow(COLD, b.x + Math.cos(b.dir) * 2.35, b.y + Math.sin(b.dir) * 2.35, 1.3 + z, .7, .8 * b.a); mode('source-over');
        }]);
      });
      if (boat && boat.a > 0) Q.push([boat.y, function () { var k = ((Math.round(boat.dir * DEG / 30) % 12) + 12) % 12; pool(boat.x, boat.y - .2, 1.8, .9 * boat.a, 9); spr('pilot', k, boat.x, boat.y, 0, 1.25, boat.a); }]);
      Q.sort(function (a, b) { return b[0] - a[0]; }).forEach(function (q) { q[1](); });
      if (N) N.posts.forEach(function (p, i) { if (F[i] <= .02) return; mode('lighter'); glow(FIRE, p[0], p[1], 3.2, 2.6 * F[i], .62); mode('source-over'); flame(p[0], p[1], 2.72, i + 11, .92 * F[i]); });
      if (fog > .01) for (i = 0; i < 24; i++) glow(MIST, (i * 5.3 + (still ? 0 : t * (.24 + i % 3 * .14))) % 50 - 25, 29.5 + i % 4 * 2.8, .8, 6, fog * .62);
      mode('lighter'); glow(FIRE, R.HOME[0], R.HOME[1] - .05, 2.0, 3.1, .7); mode('source-over'); flame(R.HOME[0], R.HOME[1] - .05, 1.42, 3, 1.05);
      LX.forEach(function (x, n) { if (lit[n]) { mode('lighter'); glow(FIRE, x, -1.95, 4.8, 1.6, .42); mode('source-over'); flame(x, -1.95, 3.96, n); } else glow(MIST, x, -1.95, 4.3 + (still ? 0 : Math.sin(t + n) * .2), .9, .6); });
      marks();
      P.forEach(function (p) { var u = p.l / p.m; if (u < 0) return; var c = [MIST, GOLD, FOAM][p.k]; if (p.k === 1) mode('lighter'); glow(c, p.x, p.y, p.z, p.s * (p.k === 1 ? .18 : 1 + u), Math.sin(Math.PI * cl(p.k === 2 ? .3 + u * .7 : u)) * (p.k === 2 ? .7 : .85), p.k === 2 ? .5 : 1); mode('source-over'); });
    }
    function puff(n, x, y, o) { if (still) return; for (var i = 0; i < n; i++) P.push({ x: x + (rnd() - .5) * (o.w || 2), y: y + (rnd() - .5) * (o.d || 1.4), z: (o.z || .2) + rnd() * (o.h || 1), vx: (rnd() - .5) * (o.vx || 1), vz: (o.up || .5) * (.4 + rnd()), s: (o.s || 1.2) * (.6 + rnd() * .8), l: 0, m: (o.m || 1.2) * (.6 + rnd() * .8), k: o.k || 0 }); }
    function near(a, b, m) { var d = b - a; return Math.abs(d) <= m ? b : a + Math.sign(d) * m; }
    function turnTo(b, dt) { var d = b.to - b.dir; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; var m = dt * 5; b.dir += Math.abs(d) <= m ? d : Math.sign(d) * m; }
    function step(dt) {
      t += dt; if (N) N.posts.forEach(function (p, i) { F[i] = near(F[i] || 0, N.on[i] ? 1 : 0, dt * 4); }); tide = near(tide, tideTo, dt * .8); fog = near(fog, fogTo, dt * .6);
      SH.forEach(function (b) { turnTo(b, dt); b.a = near(b.a, b.gone ? 0 : 1, dt * (b.gone ? b.gone : 2)); b.tip = near(b.tip || 0, b.tipTo || 0, dt * 2.4); if (b.go && b.a > .5 && rnd() < dt * 11) puff(1, b.x - Math.cos(b.dir) * 1.8, b.y - Math.sin(b.dir) * 1.8, { w: .5, d: .3, k: 2, s: .6, up: 0, h: .05, m: 1.5, vx: .2 }); });
      if (boat) { turnTo(boat, dt); boat.a = near(boat.a, boat.gone ? 0 : 1, dt * 2); if (boat.goal) { var x = boat.goal[0] - boat.x, y = boat.goal[1] - boat.y, d = Math.sqrt(x * x + y * y), m = dt * 11; if (d <= m) { boat.x = boat.goal[0]; boat.y = boat.goal[1]; boat.goal = null; if (boat.then != null) boat.to = boat.then; } else { boat.x += x / d * m; boat.y += y / d * m; } } }
      P.forEach(function (p) { p.l += dt; p.x += p.vx * dt; p.z += p.vz * dt; }); P = P.filter(function (p) { return p.l < p.m; });
    }
    function loop(n) { if (dead) return; raf = W.requestAnimationFrame(loop); if (n - last < 20) return; step(Math.min(.05, (n - last) / 1000 || 0)); last = n; draw(); }
    function size() {
      var r = cv.getBoundingClientRect(); dpr = Math.min(2, W.devicePixelRatio || 1); if (r.width < 2) return; w = cv.width = Math.round(r.width * dpr); h = cv.height = Math.round(r.height * dpr); s = 1; ox = oy = 0;
      var a = pj(-13.7, -2, 0), b = pj(13.7, -2, 0), c = pj(0, 27.4, 4), d = pj(0, -4.9, 2.2), bw = b[0] - a[0], bh = d[1] - c[1]; s = Math.max(Math.min(w / bw, h / bh), w / IW, h / IH);
      ox = Math.max(w - IW * s, Math.min(0, w / 2 - (a[0] + bw / 2) * s)); oy = Math.max(h - IH * s, Math.min(0, h / 2 - (c[1] + bh / 2) * s)); if (moved) moved(); draw();
    }
    function settle() { if (!still) return; if (N) N.posts.forEach(function (p, i) { F[i] = N.on[i] ? 1 : 0; }); tide = tideTo; fog = fogTo; SH.forEach(function (b) { b.dir = b.to; b.a = b.gone ? 0 : 1; b.tip = b.tipTo || 0; }); if (boat) { if (boat.goal) { boat.x = boat.goal[0]; boat.y = boat.goal[1]; boat.goal = null; } if (boat.then != null) boat.to = boat.then; boat.dir = boat.to; boat.a = boat.gone ? 0 : 1; } draw(); }
    var ro = W.ResizeObserver ? new W.ResizeObserver(size) : null; if (ro) ro.observe(cv); else W.addEventListener('resize', size); if (!still) raf = W.requestAnimationFrame(loop);
    return {
      size: size, settle: settle, puff: puff, ships: function () { return SH; },
      sea: function (nt) { N = { posts: nt.posts, rocks: nt.rocks, low: nt.low || [], on: [] }; F = nt.posts.map(function () { return 0; }); SH = nt.ships.map(function (q) { return { x: q[0], y: q[1], f: !!q[2], dir: -Math.PI / 2, to: -Math.PI / 2, a: still ? 1 : 0 }; }); LN = []; P = []; boat = null; tide = tideTo = 0; fogTo = 1; settle(); },
      empty: function () { N = null; SH = []; LN = []; boat = null; fogTo = 0; settle(); },
      fires: function (on) { if (N) N.on = N.posts.map(function (p, i) { return on.indexOf(i) >= 0; }); settle(); }, tide: function (v) { tideTo = v; settle(); }, lines: function (L) { LN = L; if (still) draw(); },
      lamps: function (a) { a.forEach(function (v, i) { if (lit[i] && !v) puff(9, LX[i], -1.95, { w: .8, d: .4, s: 1.5, z: 3.8, up: 1.4, h: .6, m: 1.4 }); }); lit = a.slice(); settle(); },
      pilot: function (x, y, dir) { boat = { x: R.HOME[0], y: R.HOME[1], dir: Math.atan2(y - R.HOME[1], x - R.HOME[0]), a: 0, goal: [x, y], then: dir }; boat.to = boat.dir; settle(); }, boat: function () { return boat; },
      /* a post as a finger finds it, never less than 44 across */
      post: function (p) { var a = pj(p[0], p[1], 3.3), b = pj(p[0], p[1], 0), k = Math.max(44 * dpr, CAM.f * IW * s / b[2] * 3.3), m = (a[1] + b[1]) / 2 + (b[1] - a[1]) * .12, H = Math.max(44 * dpr, (b[1] - a[1]) * 1.25); return [(b[0] - k / 2) / dpr, (m - H / 2) / dpr, k / dpr, H / dpr]; },
      ship: function (b) { var a = pj(b.x, b.y, 1.2), k = Math.max(48 * dpr, CAM.f * IW * s / a[2] * 4.2); return [(a[0] - k / 2) / dpr, (a[1] - k / 2) / dpr, k / dpr, k / dpr]; },
      destroy: function () { dead = true; W.cancelAnimationFrame(raf); if (ro) ro.disconnect(); else W.removeEventListener('resize', size); }
    };
  }

  var BACK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', HAND = '<svg class="ng-hand" viewBox="0 0 48 56" width="44" height="52" aria-hidden="true"><path d="M17 30V8a4.600 4.600 0 0 1 9.200 0v15l12 3.200c3.600 1 5.800 3.600 5.800 7.200V41c0 8-5.600 13-13 13h-5.600c-4.600 0-7.800-1.800-10.200-5.400L6 35.400c-1.500-2.300-.9-4.700 1-6 2-1.300 4.300-.9 6 .9z" fill="#fff" stroke="#14161A" stroke-width="3.200" stroke-linejoin="round"/></svg>';
  /* o: { still, sfx, easy, D, say, out } → done(lamps of 9) */
  function Stand(host, o, done) {
    var T = W.IND_NAGAR_TOWN, D = o.D, still = o.still, q = R.start(o), m = null, phase = 'plan', hint = null, aim = false, dead = false, timers = [], raf = 0, told = '', tries = 0, bd, gone = [1, 1, 1, 1, 1, 1, 1, 1, 1], morning = null, tall = [];
    host.innerHTML = '<div class="ng-st ng-st4 ng-st1 ng-st8"><div class="ng-rain ng-field"><canvas role="img" aria-label="' + D.aria + '"></canvas><div class="ng-sqs"></div><button class="ng-ib ng-out" data-s="out" aria-label="Leave the fort">' + BACK + '</button></div><div class="ng-side ng-stside"><h2 class="ng-nm">' + D.name + '</h2><div class="ng-hd"><p class="ng-lampn"></p><p class="ng-ch"></p></div><p class="ng-say" aria-live="polite"></p><ul class="ng-fleet"></ul><p class="ng-fires"></p><div class="ng-do"><button class="ng-b" data-s="ask" data-k="ask"></button><button class="ng-b" data-s="call" data-k="call"></button><button class="ng-go" data-s="go" data-k="go"></button></div></div></div>';
    var $ = function (c) { return host.querySelector(c); }, $$ = function (c) { return [].slice.call(host.querySelectorAll(c)); };
    function sfx(k) { o.sfx(k); } function wait(ms) { return new Promise(function (r) { timers.push(setTimeout(r, still ? 25 : ms)); }); }
    function say(x) { told = x; $('.ng-say').textContent = x; if (o.say) o.say(x); }
    function word(n) { return ['Nobody', 'One ship', 'Two ships', 'Three ships', 'Four ships', 'Five ships', 'Six ships', 'Seven ships'][n]; }
    function plan() { return phase === 'plan'; }
    function lines() { return m.s.map(function (s, i) { return s.end ? null : R.line(q, m, i); }); }
    /* the lines on the sea, and every bow turned to its light */
    function sea() {
      var L = lines(); bd.fires(q.on); bd.lines(plan() ? L.map(function (l, i) { if (!l) return null; var turn = l.bell ? long(l.pts.slice(0, 2)) : null; return { pts: l.pts, turn: turn, bell: l.bell, end: l.end, ok: l.ok, f: m.s[i].f, a: 1 }; }).filter(Boolean) : []);
      if (plan()) bd.ships().forEach(function (b, i) { var l = L[i]; if (l) b.to = Math.atan2(l.pts[1][1] - l.pts[0][1], l.pts[1][0] - l.pts[0][0]); }); bd.settle();
    }
    function place() { $$('.ng-lp').forEach(function (b) { var p = bd.post(R.night(q).posts[+b.getAttribute('data-l')]); set(b, p); }); $$('.ng-lead').forEach(function (b) { set(b, bd.ship(m.s[+b.getAttribute('data-f')])); }); }
    function set(b, p) { b.style.left = p[0].toFixed(1) + 'px'; b.style.top = p[1].toFixed(1) + 'px'; b.style.width = p[2].toFixed(1) + 'px'; b.style.height = p[3].toFixed(1) + 'px'; }
    function where(p) { return (p[1] > 16 ? 'far out' : p[1] > 9 ? 'half way out' : 'near the fort') + ', ' + (p[0] < -4 ? 'on the left' : p[0] > 4 ? 'on the right' : 'in the middle'); }
    function posts() {
      var N = R.night(q); $('.ng-sqs').innerHTML = (plan() ? N.posts.map(function (p, i) { var on = R.lit(q, i), tip = hint && hint[0] === i; return '<button class="ng-lp' + (on ? ' on' : '') + (tip ? ' tip' : '') + '" data-l="' + i + '" data-k="p' + i + '" aria-pressed="' + on + '" aria-label="Lamp ' + (i + 1) + ', ' + where(p) + '. ' + (on ? 'Burning. Put it out.' : 'Dark. Light it.') + '">' + (tip ? HAND : '') + '</button>'; }).join('') : '') +
        (aim ? m.s.map(function (s, i) { return s.f && !s.end ? '<button class="ng-lead" data-f="' + i + '" data-k="f' + i + '" aria-label="Send the pilot to this friend, ' + where([s.x, s.y]) + '"></button>' : ''; }).join('') : ''); place();
    }
    function fleet() {
      var L = m.s.map(function (s, i) { return s.end ? { ok: R.right(s.f, s.end), end: s.end } : R.line(q, m, i); }); return [0, 1].map(function (f) {
        var all = m.s.filter(function (s) { return s.f === !!f; }).length, ok = m.s.filter(function (s, i) { return s.f === !!f && L[i].ok; }).length; if (!all) return '';
        return '<li class="' + (ok === all ? 'ok' : '') + '"><img src="' + T.path + 'n8/t-' + (f ? 'ship' : 'grey') + '.webp" alt=""><span><b>' + D.who[f][all === 1 ? 0 : 1] + '</b><small>' + (all === 1 ? D.goes[f][ok] : D.count[f].replace('{n}', ok).replace('{m}', all)) + '</small></span></li>'; }).join('');
    }
    function panel() {
      var on = plan(), run = phase === 'run', after = phase === 'after', end = phase === 'end', N = R.night(q), foc = document.activeElement && host.contains(document.activeElement) ? document.activeElement.getAttribute('data-k') : null, bad = m && !end ? R.lost(q, m) : 0, i, x = '', late = on && m && !m.h && N.bell;
      $('.ng-lampn').innerHTML = '<b>' + gone.filter(Boolean).length + '</b> of 9 lamps lit'; $('.ng-ch').textContent = end ? 'Nearly morning' : 'Night ' + (q.i + 1) + ' of ' + q.n; $('.ng-fleet').hidden = end; $('.ng-fires').hidden = end || after; if (!end) $('.ng-fleet').innerHTML = fleet();
      for (i = 0; i < R.flames(q); i++) x += '<i' + (i < R.left(q) ? ' class="on"' : '') + '></i>'; $('.ng-fires').innerHTML = '<span>' + (R.left(q) ? 'Lamps in hand' : 'All your lamps are burning') + '</span><b role="img" aria-label="' + R.left(q) + ' of ' + R.flames(q) + ' in hand">' + x + '</b>';
      var a = $('[data-s="ask"]'), c = $('[data-s="call"]'), go = $('[data-s="go"]'), own = on && (N.low || []).length && !tries; a.hidden = end || after && !morning.lost; a.disabled = run || on && (!!hint || own || !R.tip(q, m) && !m.h); a.innerHTML = after ? 'This night again' : 'Show me one' + (own ? '<small>After one try</small>' : '');
      c.hidden = after || end; c.disabled = !on || !q.calls || !m.s.some(function (s) { return s.f && !s.end; }); c.innerHTML = aim ? 'Not now' : D.call + '<small>' + (q.led >= 0 ? D.led : q.calls ? m.s.some(function (s) { return s.f; }) ? D.once : D.nofriend : D.used) + '</small>';
      go.disabled = run; go.innerHTML = end ? 'Back to the city' : after ? (q.i + 1 < q.n ? 'Next night' : 'See the morning') : run ? 'They are sailing' : (m.h ? 'Let them sail on' : 'Let them come') + '<small>' + (bad ? (late ? 'As they are, ' : '') + bad + (bad === 1 ? ' lamp' : ' lamps') + ' will go out' : 'Every lamp is safe') + '</small>';
      var sd = $('.ng-stside'), up = W.innerHeight > W.innerWidth; if (up !== tall[0] || W.innerWidth !== tall[1]) tall = [up, W.innerWidth, 0]; sd.style.minHeight = ''; if (up) { tall[2] = Math.min(W.innerHeight * .5, Math.max(tall[2], sd.offsetHeight)); sd.style.minHeight = tall[2] + 'px'; }
      if (!end) posts(); else $('.ng-sqs').innerHTML = ''; if (foc) { var f = host.querySelector('[data-k="' + foc + '"]'); if (f && !f.disabled && !f.hidden) f.focus({ preventScroll: true }); }
    }
    function open() { phase = 'plan'; hint = null; aim = false; q.on = []; q.led = -1; m = R.begin(q); morning = { lamps: q.lamps, gone: gone.slice(), calls: q.calls, lost: 0 }; bd.sea(R.night(q)); bd.lamps(gone); if (!q.i) hint = R.tip(q, m); say(D.night[q.i]); sea(); panel(); }
    function tap(i) {
      if (!plan()) return false; aim = false; var was = R.lit(q, i), p = R.night(q).posts[i], n; if (!was && !R.left(q) && R.flames(q) === 1) q.on = []; if (!R.tap(q, i)) { say(D.full); sfx('sab-no'); panel(); return false; }
      hint = null; if (was) { sfx('tap'); bd.puff(6, p[0], p[1], { w: .5, d: .3, z: 2.8, s: 1.1, up: 1.4 }); } else { sfx('sab-wake'); bd.puff(8, p[0], p[1], { w: .8, d: .4, z: 2.8, k: 1, s: 2, up: 2 }); } n = lines().filter(function (l) { return l && l.to === i; }).length;
      var firstTo = m.s.filter(function (s) { return !s.end; }).length && m.s.filter(function (s, k) { return !s.end && k !== q.led && R.nearest(q, s.x, s.y) === i; }).length; n = was ? 0 : firstTo; var bad = R.lost(q, m); say(!bad && !(R.night(q).bell && !m.h) ? D.good : was ? D.out : D.turn[Math.min(2, n)].replace('{n}', word(n))); sea(); panel(); return true;
    }
    /* they sail: everybody at one speed, until the bell or until there is no more sea */
    function sail() {
      var L = m.s.map(function (s, i) { return s.end ? null : R.line(q, m, i); }), z = R.sail(q, m), B = bd.ships(), t0 = 0, trip = L.map(function (l) { return l ? long(l.pts.slice(0, 2)) : 0; }), most = Math.max.apply(null, trip), ended = {}, boat; phase = 'run'; hint = null; aim = false; sfx('sab-turn'); say(m.h ? D.on : D.sail); sea(); panel();
      B.forEach(function (b, i) { b.go = !!L[i]; });
      function frame(n) { if (dead) return; if (!t0) t0 = n; var d = still ? 99 : (n - t0) / 1000 * SPEED; L.forEach(function (l, i) { if (!l) return; var b = B[i], p = at(l.pts.slice(0, 2), Math.min(d, trip[i])); b.x = p[0]; b.y = p[1]; if (i === q.led && (boat = bd.boat())) { boat.goal = null; boat.x = b.x + Math.cos(b.dir) * 2.9; boat.y = b.y + Math.sin(b.dir) * 2.9; boat.to = b.dir; } if (d >= trip[i] - (z.s[i].end === 'home' ? 1.6 : .2) && z.s[i].end && !ended[i]) { ended[i] = 1; stop(i); } }); if (d < most) raf = W.requestAnimationFrame(frame); else { bd.settle(); wait(650).then(landed); } }
      function stop(i) {
        var b = B[i], e = z.s[i].end; b.go = false; if (e === 'home') { b.gone = 1.6; if (i === q.led && bd.boat()) bd.boat().gone = 1; if (b.f) { bd.puff(12, b.x, b.y, { k: 1, s: 2, up: 2 }); sfx('sab-wake'); } else { bd.puff(12, b.x, b.y, { s: 1.6, up: 1.6 }); sfx('sab-no'); } }
        else if (b.f) { b.tipTo = 1; bd.puff(9, b.x, b.y, { k: 2, s: 1, up: .4 }); sfx('sab-no'); } else { b.gone = .9; bd.puff(14, b.x, b.y, { s: 1.7, up: 1.5, w: 3, m: 1.6 }); bd.puff(8, b.x, b.y, { k: 2, s: 1, up: .3 }); sfx('sab-road'); } bd.settle();
      }
      function landed() { if (dead) return; m = z; if (m.s.some(function (s) { return !s.end; })) return bell(); after(); }
      raf = still ? 0 : W.requestAnimationFrame(frame); if (still) frame(1);
    }
    function bell() { phase = 'plan'; bd.tide(1); sfx('unlock'); say((R.night(q).low || []).length ? D.tide : D.bell); sea(); panel(); var b = $('.ng-lp'); if (b && host.contains(document.activeElement)) b.focus({ preventScroll: true }); }
    /* what the child is told: what went wrong, and the one thing that would have helped */
    function why(i) { var s = m.s[i], N = R.night(q); if (!s.f) return D.why.grey; if (s.to >= 0 && Math.abs(Math.sqrt(Math.pow(s.x - N.posts[s.to][0], 2) + Math.pow(s.y - N.posts[s.to][1], 2)) - R.REEF) < .1) return D.why.lamp; return (N.low || []).some(function (r) { return Math.abs(Math.sqrt(Math.pow(s.x - r[0], 2) + Math.pow(s.y - r[1], 2)) - r[2]) < .1; }) ? D.why.low : N.bell ? D.why.bell : D.why.rock; }
    function after() {
      var bad = []; m.s.forEach(function (s, i) { if (!R.right(s.f, s.end)) bad.push(i); }); var n = Math.min(q.lamps, bad.length), k = n; for (var j = 8; j >= 0 && k > 0; j--) if (gone[j]) { gone[j] = 0; k--; } q.lamps -= n; morning.lost = bad.length; phase = 'after'; bd.lamps(gone); bd.lines([]); var fr = bad.filter(function (i) { return m.s[i].f; });
      sfx(bad.length ? 'finish' : 'sab-wake'); say(bad.length ? (fr.length ? D.fetch : D.breath) + ' ' + why((fr.length ? fr : bad)[0]) : D.safe[q.i % D.safe.length]); panel(); $('[data-s="go"]').focus({ preventScroll: true });
    }
    function onward() { tries = 0; if (q.i + 1 < q.n) { q.i++; return open(); } phase = 'end'; bd.empty(); var n = q.lamps; say(n === 9 ? D.end[0] : (n > 4 ? D.end[1] : D.end[2]).replace('{n}', n)); sfx(n > 4 ? 'win' : 'finish'); panel(); $('[data-s="go"]').focus({ preventScroll: true }); }
    function again() { tries++; q.lamps = morning.lamps; q.calls = morning.calls; gone = morning.gone; open(); }
    function call() { if (aim) { aim = false; panel(); return; } if (!q.calls) return; var L = []; m.s.forEach(function (s, i) { if (s.f && !s.end) L.push(i); }); if (!L.length) return; if (L.length === 1) return lead(L[0]); aim = true; hint = null; say(D.whom); panel(); var b = $('.ng-lead'); if (b) b.focus({ preventScroll: true }); }
    function lead(i) { if (!R.lead(q, m, i)) return; aim = false; var s = m.s[i], a = Math.atan2(R.HOME[1] - s.y, R.HOME[0] - s.x); bd.pilot(s.x + Math.cos(a) * 2.9, s.y + Math.sin(a) * 2.9, a); sfx('unlock'); say(D.pilot); sea(); panel(); }
    function advise() { var t = R.tip(q, m); if (!t) { say(D.none); return; } hint = t; sfx('tap'); say(t[1] ? D.tip : D.untip); panel(); }
    function click(e) {
      var b = e.target.closest && e.target.closest('button'); if (!b || b.disabled) return; var p = b.getAttribute('data-l'), f = b.getAttribute('data-f'), s = b.getAttribute('data-s');
      if (p != null) tap(+p); else if (f != null) lead(+f); else if (s === 'out') { if (o.out) o.out(); } else if (s === 'ask') { if (phase === 'after') again(); else advise(); } else if (s === 'call') call(); else if (s === 'go') { if (plan()) sail(); else if (phase === 'after') onward(); else if (phase === 'end') done(q.lamps); }
    }
    host.addEventListener('click', click); bd = board($('canvas'), T.img, still, function () { if (bd && m && phase !== 'end') place(); }); bd.size(); open();
    /* the arrows go to the nearest lamp that way */
    function step(v) { var a = document.activeElement, c = a && host.contains(a) && a.getAttribute('data-l'), N = R.night(q).posts, from = c != null && c !== false ? N[+c] : [0, 1], b = -1, d = 1e9; N.forEach(function (p, i) { var x = p[0] - from[0], y = p[1] - from[1], al = x * v[0] + y * v[1], off = Math.abs(x * v[1]) + Math.abs(y * v[0]); if (al <= .3 || String(i) === c) return; var k = al + off * 1.8; if (k < d) { d = k; b = i; } }); if (b >= 0 && plan()) $('[data-l="' + b + '"]').focus({ preventScroll: true }); }
    return { get q() { return q; }, get m() { return m; }, get phase() { return phase; }, get said() { return told; }, get hint() { return hint; }, get gone() { return gone; }, board: bd, out: o.out, tap: tap, jump: function (i) { q.i = i; tries = 0; open(); }, set: function (f) { f(q); sea(); panel(); },
      key: function (e) { var v = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key], b, i = '12345678'.indexOf(e.key); if (v) { step(v); return true; } if (i >= 0 && e.key) { if (plan() && R.night(q).posts[i]) tap(i); return true; } b = { h: 'ask', c: 'call', n: 'go' }[String(e.key).toLowerCase()]; if (b) { b = $('[data-s="' + b + '"]'); if (!b.disabled && !b.hidden) b.click(); return true; } return false; },
      destroy: function () { dead = true; timers.forEach(clearTimeout); W.cancelAnimationFrame(raf); bd.destroy(); host.removeEventListener('click', click); } };
  }
  W.IND_NAGAR_STAND8 = { make: Stand };
})(window);
