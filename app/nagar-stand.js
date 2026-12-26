/* Sabhyata, age one: the stand at the gate (docs/35). Three roads come over the plain to the wall of Dholavira, and the Grey
   Army walks down them. The child puts things in their line: an animal, a wall, the reservoir's water. The rules are
   nagar-gate.js; this draws them. Every battalion carries its number, every square says what the thing in your hand would do
   there, and the end of each road says who would get through, so nothing that happens is a surprise and nothing is random.
   The Grey Army is Vismriti, the Forgetting, in the shape of an army: mist in empty cloaks, nobody's soldiers and nobody's
   country. They turn back into mist; a lamp that goes out is a lamp to light again. A Katha, our own story: the page says so.
   Pashupati is called, comes, and is never steered. */
(function (W) {
  'use strict';
  var R = W.IND_NAGAR_GATE, IW = 2000, IH = 1600, CAM = { v: [[1, 0, 0, 0], [0, .74571, .66627, -11.63316], [0, -.66627, .74571, -61.34949]], f: 1.38889 };
  var RX = { s: -9, g: 0, w: 9 }, LAMP = [-2.3, 0, 2.3], HW = 3.3, WAIT = 23.4;
  var WHO = { elephant: ['Elephant', 'The elephant turns back the most shields.'], buffalo: ['Buffalo', 'The buffalo is fast. It turns back the most runners.'], rhino: ['Rhino', 'Arrows bounce off the rhino. It turns back the most archers.'], tiger: ['Tiger', 'The tiger sees in the mist. It turns back the most mist walkers.'], wall: ['Wall', 'A wall holds them in a heap. An animal right behind it counts double.'], water: ['Water', 'Let the reservoir out. It fills one row, over all the roads.'] };
  var BEST = { elephant: 'best for shields', buffalo: 'best for runners', rhino: 'best for archers', tiger: 'best for mist walkers', wall: 'doubles the one behind', water: 'fills a whole row' };
  var FOE = { shield: ['Shield', 'Shields'], runner: ['Runner', 'Runners'], arrow: ['Archer', 'Archers'], shadow: ['Mist walker', 'Mist walkers'] }, ROAD = { s: 'the stream', g: 'the gate', w: 'the reeds' }, TH = ['first', 'second', 'third', 'last'];
  var OPEN = ['Four shields are coming to the gate. Put the elephant in their way.', 'Shields and runners. Put the wall in front of the elephant, and it counts double.', 'Three roads now. Archers scare every animal but the rhino.', 'Mist walkers go through walls and water. Only an animal turns them back.', 'A second group walks behind the first. A wall falls to whoever hits it first.'];
  var WHY = { shield: 'Shields got through at {r}. Hold them with a wall, and put the elephant right behind it.', runner: 'Runners got through at {r}. They jump over walls. Send the buffalo.', arrow: 'Archers got through at {r}. Animals fear the arrows, all but the rhino, or anyone right behind a wall.', shadow: 'Mist walkers got through at {r}. Walls and water do not stop them. Send the tiger.' };
  function cy(r) { return 17.5 - 5 * r; } function kind(a) { return R.isWall(a) ? 'wall' : a; }
  function cl(v) { return Math.max(0, Math.min(1, v)); } function ez(u) { return u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }

  /* the field. Things and battalions stand on it by road and by square; `moved` is told whenever a label must follow */
  function board(cv, load, still, moved) {
    var g = cv.getContext('2d'), A = W.IND_NAGAR_ART.k1, w = 0, h = 0, s = 1, ox = 0, oy = 0, t = 0, last = 0, raf = 0, dead = false, B = {}, T = {}, P = [], S = { call: 0, lost: 0, fog: 1, wet: 0 }, G = { call: 0, lost: 0, fog: 1, wet: 0 }, SP = { call: 1.1, lost: 3, fog: .8, wet: 1.6 }, lit = [1, 1, 1, 1, 1, 1, 1, 1, 1], M = [], row = -1, rnd = Math.random, dpr = 1, far = 27.2;
    function soft(a, b) { var c = document.createElement('canvas'), x, r; c.width = c.height = 96; x = c.getContext('2d'); r = x.createRadialGradient(48, 48, 0, 48, 48, 48); r.addColorStop(0, a); r.addColorStop(.45, b); r.addColorStop(1, b.replace(/[\d.]+\)$/, '0)')); x.fillStyle = r; x.fillRect(0, 0, 96, 96); return c; }
    var GREY = soft('rgba(150,146,172,.75)', 'rgba(138,134,162,.36)'), MIST = soft('rgba(214,214,232,.62)', 'rgba(184,184,208,.28)'), GOLD = soft('rgba(255,232,160,1)', 'rgba(255,176,60,.28)'), FIRE = soft('rgba(255,236,170,1)', 'rgba(255,140,40,.34)'), DUST = soft('rgba(232,204,160,.62)', 'rgba(212,178,130,.24)');
    function pj(x, y, z) { var q = CAM.v.map(function (r) { return r[0] * x + r[1] * y + r[2] * (z || 0) + r[3]; }), d = -q[2]; return [(.5 + CAM.f * q[0] / d) * IW * s + ox, (.5 - CAM.f * IW / IH * q[1] / d) * IH * s + oy, d]; }
    function img(n) { var m = load('n1/' + n); if (still && !m.ok && !m.ng) { m.ng = 1; m.addEventListener('load', function () { setTimeout(draw, 0); }); } return m; }
    function spr(n, x, y, z, k, a) { var c = A[n], m = img(n); if (!c || !m.ok || a <= 0) return; var p = pj(x, y, z), q = c.d / p[2] * (k || 1) * s; g.globalAlpha = Math.min(1, a); g.drawImage(m, p[0] - c.x * c.w * q, p[1] - c.y * c.h * q, c.w * q, c.h * q); g.globalAlpha = 1; }
    function mode(m) { g.globalCompositeOperation = m; }
    function glow(c, x, y, z, r, a) { var p = pj(x, y, z), q = r / p[2] * CAM.f * IW * s; g.globalAlpha = cl(a); g.drawImage(c, p[0] - q, p[1] - q, q * 2, q * 2); g.globalAlpha = 1; }
    function quad(l, r, e) { var x = RX[l], y = cy(r); g.beginPath(); [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(function (q, i) { var p = pj(x + q[0] * (HW - e), y + q[1] * (2.3 - e), .15); g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.closePath(); }
    /* a flame in its clay bowl: a drop of light, not a ball */
    function flame(x, n) {
      var f = still ? 0 : Math.sin(t * 9 + n * 2) * .10 + Math.sin(t * 23 + n) * .06, p = pj(x, -1.95, 3.96), k = CAM.f * IW * s / p[2] * .62; mode('lighter'); glow(FIRE, x, -1.95, 4.8, 1.5 + f, .36); mode('source-over');
      [['#FF8A1E', 1, 1], ['#FFD65A', .66, .72], ['#FFFBE6', .34, .44]].forEach(function (c) { var a = k * .62 * c[1], b = k * (2.3 + f) * c[2], y = p[1] + k * .16, x0 = p[0], top = x0 + f * k * .8; g.fillStyle = c[0]; g.beginPath(); g.moveTo(top, y - b); g.bezierCurveTo(x0 + a * .5, y - b * .6, x0 + a * 1.25, y - b * .3, x0, y); g.bezierCurveTo(x0 - a * 1.25, y - b * .3, x0 - a * .5, y - b * .6, top, y - b); g.fill(); });
    }
    /* where man number i of n stands in his battalion */
    function seat(i, n) { var c = n > 6 ? 4 : n > 4 ? 3 : Math.min(n, 4), k = Math.floor(i / c), m = Math.min(c, n - k * c); return [(i % c - (m - 1) / 2) * (c === 4 ? 1.62 : 1.9) + (k % 2) * .25, k * 2.1]; }
    function form(b) { var L = b.men.filter(function (m) { return !m.out; }); L.forEach(function (m, i) { var q = seat(i, L.length); m.to = q; if (still || b.fresh) { m.x = q[0]; m.y = q[1]; } }); b.fresh = 0; }
    function draw() {
      if (dead || w < 2) return; mode('source-over'); g.fillStyle = '#c9a988'; g.fillRect(0, 0, w, h); var m = img('field'), Q = [], i, f; if (m.ok) g.drawImage(m, ox, oy, IW * s, IH * s);
      if (row >= 0 && S.wet > .01) { f = img('wet' + row); if (f.ok && A['wet' + row]) { var c = A['wet' + row]; g.globalAlpha = ez(S.wet); g.drawImage(f, ox + c[0] * s, oy + c[1] * s, c[2] * s, c[3] * s); g.globalAlpha = 1; } }
      if (row >= 0 && S.wet > .6 && !still) { mode('lighter'); for (i = 0; i < 9; i++) glow(MIST, -14 + (i * 3.4 + t * 1.5) % 28, cy(row) + Math.sin(i * 2.1 + t) * 1.5, .3, .5, .8 * (S.wet - .6) * (.5 + .5 * Math.sin(t * 2.2 + i * 1.9))); mode('source-over'); }
      M.forEach(function (q) {
        if (q[2] === 'has') return; quad(q[0], q[1], .16); g.fillStyle = { ok: 'rgba(255,205,70,.66)', nil: 'rgba(255,253,248,.26)', tip: 'rgba(255,190,40,.92)', on: 'rgba(255,194,51,.30)' }[q[2]]; g.fill(); g.lineJoin = 'round';
        if (q[2] === 'tip' || q[2] === 'on') { g.strokeStyle = '#14161A'; g.lineWidth = Math.max(4, s * 13); g.stroke(); } g.strokeStyle = q[2] === 'nil' ? 'rgba(255,253,248,.75)' : q[2] === 'ok' ? '#FFF6D2' : '#FFC233'; g.lineWidth = Math.max(2, s * 6); g.stroke();
      });
      if (S.lost > .02) { mode('saturation'); g.fillStyle = 'rgba(128,128,128,' + cl(S.lost / 9 * .8) + ')'; g.fillRect(0, 0, w, h); mode('source-over'); }
      if (S.fog > .01) for (i = 0; i < 26; i++) glow(GREY, (i * 5.1 + (still ? 0 : t * (.3 + i % 3 * .16))) % 46 - 23, 28 + i % 5 * 3, .8, 6.6, S.fog * .85);
      Object.keys(T).forEach(function (n) { var a = T[n]; if (n === 'water') return; Q.push([a.y + (a.k === 'wall' ? .2 : 0), function () { if (a.glow > .02) { mode('lighter'); glow(GOLD, a.x, a.y, 1.6, 4.4, a.glow * .6); mode('source-over'); } spr(a.down ? 'wall0' : a.k, a.x, a.y, a.run && !still ? Math.abs(Math.sin(t * 10)) * .3 : a.dz || 0, a.k === 'tiger' ? 1.3 : 1, a.a); }]); });
      Object.keys(B).forEach(function (l) { var b = B[l]; b.men.forEach(function (u, i) { if (u.a <= 0) return; Q.push([b.y + u.y, function () { spr(b.t + (i % 2), RX[l[0]] + u.x, b.y + u.y, (still ? 0 : Math.abs(Math.sin(t * (b.go ? 6 : 1.3) + i * 1.7)) * (b.go ? .20 : .06)) + (b.z || 0) + (1 - u.a) * 1.2, 1, u.a * (b.t === 'shadow' ? .74 : 1)); }]); }); });
      Q.sort(function (a, b) { return b[0] - a[0]; }).forEach(function (q) { q[1](); });
      if (S.fog > .01) for (i = 0; i < 9; i++) glow(MIST, (i * 5.7 + (still ? 0 : t * .4)) % 44 - 22, 21.2, .2, 3.2, S.fog * .34);
      if (S.call > .01) { f = img('../pash'); var e = ez(S.call); g.fillStyle = 'rgba(30,18,44,' + .66 * e + ')'; g.fillRect(0, 0, w, h); if (f.ok) { var ph = Math.min(h * .86, w * .92 * f.height / f.width), pw = ph * f.width / f.height; mode('lighter'); g.globalAlpha = e * .22; g.drawImage(GOLD, w / 2 - pw * .8, h * .46 - ph * .8, pw * 1.6, ph * 1.6); g.globalAlpha = e; g.drawImage(f, w / 2 - pw / 2, h * .48 - ph / 2 + (1 - e) * h * .05, pw, ph); g.globalAlpha = 1; mode('source-over'); } }
      ['s', 'g', 'w'].forEach(function (l, k) { LAMP.forEach(function (d, j) { var x = RX[l] + d, n = k * 3 + j; if (lit[n]) flame(x, n); else glow(MIST, x, -1.95, 4.4 + (still ? 0 : Math.sin(t + n) * .2), .9, .5); }); });
      P.forEach(function (p) { var u = p.l / p.m; if (u < 0) return; if (p.k === 'n') { var q = pj(p.x, p.y, p.z + u * 2.2), z = Math.max(24 * dpr, s * 92) * (u < .12 ? .6 + u * 3.4 : 1); g.globalAlpha = cl((1 - u) * 3); g.font = '900 ' + Math.round(z) + 'px "Hanken Grotesk",sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = z * .22; g.strokeStyle = '#14161A'; g.strokeText(p.s, q[0], q[1]); g.fillStyle = p.c; g.fillText(p.s, q[0], q[1]); g.globalAlpha = 1; } else if (p.k === 1) { mode('lighter'); glow(GOLD, p.x, p.y, p.z, p.s * .16, Math.sin(Math.PI * u)); mode('source-over'); } else glow(p.k === 2 ? DUST : MIST, p.x, p.y, p.z, p.s * (1 + u), Math.sin(Math.PI * cl(u)) * .85); });
      if (moved) moved();
    }
    function puff(n, x, y, o) { if (still) return; for (var i = 0; i < n; i++) P.push({ x: x + (rnd() - .5) * (o.w || 3), y: y + (rnd() - .5) * (o.d || 2), z: .3 + rnd() * (o.h || 1.6), vx: rnd() - .5, vz: (o.up || .6) * (.4 + rnd()), s: (o.s || 1.6) * (.6 + rnd() * .8), l: 0, m: (o.m || 1.2) * (.6 + rnd() * .8), k: o.k || 0 }); }
    function go(o, k, dt, v) { var d = o.to[k] - o[k], m = v * dt; if (Math.abs(d) <= m) { o[k] = o.to[k]; delete o.to[k]; } else o[k] += Math.sign(d) * m; }
    function step(dt) {
      t += dt; Object.keys(S).forEach(function (k) { var d = G[k] - S[k], m = SP[k] * dt; S[k] = Math.abs(d) < m ? G[k] : S[k] + Math.sign(d) * m; });
      Object.keys(T).forEach(function (n) { var a = T[n]; if (a.to) { Object.keys(a.to).forEach(function (k) { go(a, k, dt, a.sp && a.sp[k] || (k === 'a' ? 5 : k === 'glow' ? 1.6 : k === 'dz' ? 16 : 13)); }); if (a.to.y == null && a.to.x == null) a.run = 0; } });
      Object.keys(B).forEach(function (l) { var b = B[l]; if (b.ty != null) { var d = b.ty - b.y, m = b.v * dt; if (Math.abs(d) <= m) { b.y = b.ty; b.ty = null; b.go = 0; } else b.y += Math.sign(d) * m; } if (b.hop) { b.hop = Math.max(0, b.hop - dt / .7); b.z = Math.sin(Math.PI * b.hop) * 2.6; } b.men.forEach(function (u) { if (u.out) u.a = Math.max(0, u.a - dt * 1.9); else if (u.to) { u.x += (u.to[0] - u.x) * Math.min(1, dt * 5); u.y += (u.to[1] - u.y) * Math.min(1, dt * 5); } }); });
      P.forEach(function (p) { p.l += dt; if (p.vx) { p.x += p.vx * dt; p.z += p.vz * dt; } }); P = P.filter(function (p) { return p.l < p.m; });
      if (S.call > .3 && rnd() < dt * 30) puff(1, 0, 8, { w: 26, d: 20, k: 1, s: 2.4, up: 2, m: 2 });
    }
    function loop(n) { if (dead) return; raf = W.requestAnimationFrame(loop); if (n - last < 20) return; step(Math.min(.05, (n - last) / 1000 || 0)); last = n; draw(); }
    /* the waiting battalions, the three roads and the lamps are on the page whatever its shape, and the painting fills the rest */
    function size() {
      var r = cv.getBoundingClientRect(); dpr = Math.min(2, W.devicePixelRatio || 1); if (r.width < 2) return; w = cv.width = Math.round(r.width * dpr); h = cv.height = Math.round(r.height * dpr); s = 1; ox = oy = 0;
      var a = pj(-13.2, -2, 0), b = pj(13.2, -2, 0), c = pj(0, far, 4.6), d = pj(0, -4.7, 2.2), bw = b[0] - a[0], bh = d[1] - c[1]; s = Math.max(Math.min(w / bw, h / bh), w / IW, h / IH);
      ox = Math.max(w - IW * s, Math.min(0, w / 2 - (a[0] + bw / 2) * s)); oy = Math.max(h - IH * s, Math.min(0, h / 2 - (c[1] + bh / 2) * s)); if (moved) moved(1); draw();
    }
    function settle() { if (!still) return; Object.assign(S, G); Object.keys(T).forEach(function (n) { Object.assign(T[n], T[n].to || {}); T[n].to = {}; T[n].run = 0; }); Object.keys(B).forEach(function (l) { var b = B[l]; if (b.ty != null) { b.y = b.ty; b.ty = null; } b.go = b.hop = b.z = 0; b.men.forEach(function (u) { if (u.out) u.a = 0; }); }); draw(); }
    var ro = W.ResizeObserver ? new W.ResizeObserver(size) : null; if (ro) ro.observe(cv); else W.addEventListener('resize', size); if (!still) raf = W.requestAnimationFrame(loop);
    return {
      draw: draw, size: size, settle: settle, mark: function (L) { M = L; if (still) draw(); }, battalions: B, things: T, puff: puff, set: function (o) { Object.assign(G, o); settle(); },
      come: function (F) { Object.keys(B).forEach(function (l) { delete B[l]; }); R.LANES.forEach(function (l) { (F && F[l] || []).forEach(function (f, j) { var y = (F[l].length > 1 ? 21.8 : WAIT) + j * 6, b = B[l + j] = { t: f[0], y: still ? y : y + 7, ty: y, v: 5, go: 1, men: [], fresh: 1 }, i; for (i = 0; i < f[1]; i++) b.men.push({ a: 1, x: 0, y: 0 }); form(b); }); }); settle(); },
      walk: function (l, y, v) { var b = B[l]; if (b) { b.ty = y; b.v = v; b.go = 1; } }, hop: function (l) { if (B[l] && !still) B[l].hop = 1; },
      fall: function (l, n) { var b = B[l], k = 0; if (!b) return; b.men.forEach(function (u) { if (u.out || k >= n) return; k++; u.out = 1; puff(4, RX[l[0]] + u.x, b.y + u.y, { w: 1, d: .6, s: 1.7, up: 1.4 }); puff(7, RX[l[0]] + u.x, b.y + u.y, { w: 1.4, d: .6, k: 1, s: 2, up: 2.6 }); }); form(b); settle(); },
      word: function (l, y, x, c) { if (!still) P.push({ k: 'n', x: RX[l], y: y, z: 1.4, s: x, c: c || '#FFC233', l: 0, m: 1.25 }); },
      thing: function (id, l, r) { if (id === 'water') { row = r; S.wet = 0; G.wet = 1; T.water = { k: 'water' }; settle(); return; } var a = T[id], x = RX[l] - (R.isWall(id) ? 0 : .35), y = cy(r); if (!a) { T[id] = { k: kind(id), x: x, y: y, dz: still ? 0 : 3, a: still ? 1 : .2, glow: 0, to: { dz: 0, a: 1 } }; puff(5, x, y, { k: 2, s: 1.3, h: .3, up: .3, m: .7 }); } else { a.to = Object.assign(a.to || {}, { x: x, y: y }); a.sp = null; a.run = R.isWall(id) ? 0 : 1; } settle(); },
      act: function (id, o) { var a = T[id]; if (a) { if (o.run != null) a.run = o.run; if (o.down) a.down = 1; a.sp = o.sp || null; a.to = Object.assign(a.to || {}, o.to || {}); } settle(); },
      take: function (id) { delete T[id]; if (id === 'water') { G.wet = 0; if (still) S.wet = 0; } if (still) draw(); }, clear: function () { Object.keys(T).forEach(function (n) { delete T[n]; }); G.wet = 0; P = []; if (still) S.wet = 0; },
      lamps: function (a) { a.forEach(function (v, i) { if (lit[i] && !v) puff(9, RX[R.LANES[Math.floor(i / 3)]] + LAMP[i % 3], -1.95, { w: .8, d: .4, s: 1.6, up: 1.6, h: 5, m: 1.4 }); }); lit = a.slice(); G.lost = 9 - a.filter(Boolean).length; settle(); },
      /* page places, as fractions of the picture: over a battalion, a square's four sides, the foot of a road */
      over: function (l) { var b = B[l], n; if (!b) return null; n = b.men.filter(function (u) { return !u.out; }).length; var p = pj(RX[l[0]], b.y + (n > 4 ? 2.1 : .3), 4.7 + (b.t === 'shield' ? .5 : 0)); return [p[0] / dpr, p[1] / dpr]; }, deep: function (v) { far = v ? 31.5 : 27.2; size(); },
      /* a square as a finger sees it: between its slanted sides, and never less than 44 high */
      square: function (l, r) { var q = [[-HW, 2.45], [HW, 2.45], [-HW, -2.45], [HW, -2.45]].map(function (c) { return pj(RX[l] + c[0], cy(r) + c[1]); }), x0 = (q[0][0] + q[2][0]) / 2, x1 = (q[1][0] + q[3][0]) / 2, k = Math.max(q[2][1] - q[0][1], 44 * dpr), m = (q[0][1] + q[2][1]) / 2; return [x0 / dpr, (m - k / 2) / dpr, (x1 - x0) / dpr, k / dpr]; },
      foot: function (l) { var p = pj(RX[l], -4.0, 2.2); return [p[0] / dpr, p[1] / dpr]; },
      destroy: function () { dead = true; W.cancelAnimationFrame(raf); if (ro) ro.disconnect(); else W.removeEventListener('resize', size); }
    };
  }

  var BACK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', HAND = '<svg class="ng-hand" viewBox="0 0 48 56" width="44" height="52" aria-hidden="true"><path d="M17 30V8a4.6 4.6 0 0 1 9.2 0v15l12 3.2c3.600 1 5.800 3.600 5.800 7.200V41c0 8-5.600 13-13 13h-5.600c-4.600 0-7.800-1.800-10.200-5.400L6 35.400c-1.500-2.300-.9-4.700 1-6 2-1.300 4.300-.9 6 .9z" fill="#fff" stroke="#14161A" stroke-width="3.200" stroke-linejoin="round"/></svg>';
  /* o: { still, sfx, seal, cubes, easy, say, out } → done(lamps of 9) */
  function Stand(host, o, done) {
    var T = W.IND_NAGAR_TOWN, still = o.still, q = R.start(o), phase = 'plan', sel = null, hint = null, m = null, morning = null, dead = false, timers = [], told = '', drag = null, skip = false, tries = 0, bd, tall = [], here = false, gone = [1, 1, 1, 1, 1, 1, 1, 1, 1];
    host.innerHTML = '<div class="ng-st ng-st4 ng-st1"><div class="ng-rain ng-field"><canvas aria-hidden="true"></canvas><div class="ng-sqs">' + R.LANES.map(function (l) { return [0, 1, 2, 3].map(function (r) { return '<button class="ng-sq" data-q="' + l + r + '"></button>'; }).join(''); }).join('') + '</div>' + R.LANES.map(function (l) { return '<p class="ng-foe" data-f="' + l + '1"></p><p class="ng-foe" data-f="' + l + '0"></p><p class="ng-fin" data-e="' + l + '"></p>'; }).join('') + '<button class="ng-ib ng-out" data-s="out" aria-label="Leave the stand">' + BACK + '</button></div><div class="ng-side ng-stside"><h2 class="ng-nm">The stand at the gate</h2><div class="ng-hd"><p class="ng-lampn"></p><p class="ng-ch"></p></div><p class="ng-say" aria-live="polite"></p><div class="ng-beasts"></div><div class="ng-do"><button class="ng-b" data-s="ask" data-k="ask">Show me one</button><button class="ng-b" data-s="call" data-k="call"></button><button class="ng-go" data-s="go" data-k="go"></button></div></div></div>';
    var $ = function (c) { return host.querySelector(c); }, $$ = function (c) { return [].slice.call(host.querySelectorAll(c)); };
    function sfx(k) { o.sfx(k); } function wait(ms) { return new Promise(function (r) { timers.push(setTimeout(r, still ? 25 : ms)); }); }
    function say(x) { told = x; $('.ng-say').textContent = x; if (o.say) o.say(x); }
    function many(t, n) { return n + ' ' + FOE[t][n === 1 ? 0 : 1].toLowerCase(); }
    function group(k) { return R.have(q).filter(function (a) { return kind(a) === k; }); } function kinds() { return Object.keys(WHO).filter(function (k) { return group(k).length; }); }
    function free(k) { return group(k).filter(function (a) { return !q.at[a]; }); }
    function next() { var L = kinds().filter(function (k) { return free(k).length; }); sel = L.length ? free(L[0])[0] : null; }
    /* a thing already met stays where it is: while they walk, only what is still in the tray can be put down */
    function gain(l, r) { if (!sel || phase !== 'plan' && phase !== 'run' || phase === 'run' && q.at[sel]) return null; return R.gain(q, sel, l, r, m); }
    function done4(l, r) { return !!m && r < m.k - (R.groups(q, l).length - 1); }
    function place() {
      R.LANES.forEach(function (l) {
        /* the one behind keeps its label clear of the one in front */
        var f = $('[data-e="' + l + '"]'), z = bd.foot(l), top = 1e4; [1, 0].forEach(function (j) { var p = bd.over(l + j), e = $('[data-f="' + l + j + '"]'), y; if (!p || e.hidden) return; y = Math.max(4 + e.offsetHeight, p[1]); if (!j && top < 1e4) y = Math.max(y, top + 3 + e.offsetHeight); if (j) top = y; e.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-100%)'; }); f.style.transform = 'translate(' + z[0].toFixed(1) + 'px,' + z[1].toFixed(1) + 'px) translate(-50%,-50%)'; });
    }
    function squares() { $$('.ng-sq').forEach(function (b) { var c = b.getAttribute('data-q'), p = bd.square(c[0], +c[1]); b.style.left = p[0].toFixed(1) + 'px'; b.style.top = p[1].toFixed(1) + 'px'; b.style.width = p[2].toFixed(1) + 'px'; b.style.height = p[3].toFixed(1) + 'px'; }); }
    /* what is written on the field: every battalion's number, what the thing in your hand would do on each square, who gets through */
    function marks() {
      var on = phase === 'plan' || phase === 'run', F = R.wave(q).foes, how = {};
      R.LANES.forEach(function (l) { R.road(q, l, m).steps.forEach(function (x) { how[l + x.r] = (how[l + x.r] || 0) + x.n; }); });
      var mk = []; $$('.ng-sq').forEach(function (b) {
        var c = b.getAttribute('data-q'), l = c[0], r = +c[1], id = R.on(q, l, r), n = gain(l, r), cls = 'ng-sq', x = '', nm = ROAD[l].charAt(0).toUpperCase() + ROAD[l].slice(1) + ', ' + TH[r] + ' square. ', past = done4(l, r);
        if (id && on && !past && F[l]) { cls += ' has' + (id === sel ? ' on' : ''); x = '<b>' + (how[c] ? '−' + how[c] : '0') + '</b>'; nm += WHO[kind(id)][0] + ' here. Turns back ' + (how[c] || 0) + '.' + (phase === 'plan' ? ' Tap to pick it up.' : ''); }
        else if (n != null) { cls += ' ok' + (n ? '' : ' nil'); x = '<b>' + (n ? '−' + n : '0') + '</b>'; nm += 'Put the ' + WHO[kind(sel)][0].toLowerCase() + ' here. Turns back ' + n + '.'; }
        else nm += F[l] ? 'Empty.' : 'Nobody comes this way.';
        if (hint && phase === 'plan' && r === hint[2] && (l === hint[1])) { cls += ' tip'; x += HAND; }
        if (cls !== 'ng-sq') mk.push([l, r, / tip/.test(cls) ? 'tip' : / on/.test(cls) ? 'on' : / nil/.test(cls) ? 'nil' : / ok/.test(cls) ? 'ok' : 'has']); b.className = cls; b.innerHTML = x; b.setAttribute('aria-label', nm); b.disabled = !(id && phase === 'plan' || n != null);
      });
      bd.mark(mk);
      R.LANES.forEach(function (l) {
        var f = F[l], z = $('[data-e="' + l + '"]'), v = R.road(q, l, m).left, out = phase === 'after' || phase === 'end';
        [0, 1].forEach(function (j) { var g = f && f[j], e = $('[data-f="' + l + j + '"]'), n = g ? (m ? m.n[l][j] : g[1]) : 0; e.hidden = !n || out; e.innerHTML = g ? '<b>' + n + '</b><span>' + FOE[g[0]][n === 1 ? 0 : 1].replace('Mist w', R.deep(q) ? 'W' : 'Mist w') + '</span>' : ''; }); z.hidden = !f || !on; z.className = 'ng-fin' + (v ? '' : ' ok'); z.innerHTML = v ? '<b>' + v + '</b> get' + (v === 1 ? 's' : '') + ' through' : 'Held';
      });
    }
    function panel() {
      var on = phase === 'plan', run = phase === 'run', foc = document.activeElement && host.contains(document.activeElement) ? document.activeElement.getAttribute('data-k') || document.activeElement.getAttribute('data-q') : null, L = R.lost(q, m), bad = L.s + L.g + L.w;
      $('.ng-lampn').innerHTML = '<b>' + gone.filter(Boolean).length + '</b> of 9 lamps lit'; $('.ng-ch').textContent = phase === 'end' ? 'The mist has gone' : 'Charge ' + (q.i + 1) + ' of ' + q.n;
      $('.ng-beasts').hidden = phase === 'after' || phase === 'end'; $('.ng-beasts').innerHTML = kinds().map(function (k) { var n = free(k).length, all = group(k), id = n ? free(k)[0] : all[0], at = q.at[id]; return '<button class="ng-beast' + (n ? '' : ' out') + '" data-k="b' + k + '" data-a="' + k + '" aria-pressed="' + ((on || run) && !!sel && kind(sel) === k) + '"' + (on || run && n ? '' : ' disabled') + '><img src="' + T.path + 'n1/t-' + k + '.webp" alt="" draggable="false"><span><b>' + WHO[k][0] + (n > 1 ? ' ×' + n : '') + '</b><small>' + (n ? BEST[k] : k === 'water' ? 'on the ' + TH[at[1]] + ' row' : all.length > 1 ? 'all in place' : 'at ' + ROAD[at[0]]) + '</small></span></button>'; }).join('');
      var a = $('[data-s="ask"]'), c = $('[data-s="call"]'), go = $('[data-s="go"]'), after = phase === 'after', tip = R.tip(q); a.hidden = phase === 'end' || after && !morning.lost; var own = on && R.deep(q) && !tries; a.disabled = run || on && (!!hint || !tip || own); a.innerHTML = after ? 'This charge again' : 'Show me one' + (own ? '<small>After one try</small>' : '');
      c.hidden = after || phase === 'end'; c.disabled = !(on || run) || !q.calls || q.called; c.innerHTML = 'Call Pashupati<small>' + (q.called ? 'He is here' : q.calls ? 'All animals count double' : 'He has come and gone') + '</small>';
      go.disabled = run; go.innerHTML = phase === 'end' ? 'Back to the city' : after ? (q.i + 1 < q.n ? 'Next charge' : 'See the morning') : run ? 'Here they come' : 'Let them come<small>' + (bad ? bad + (bad === 1 ? ' lamp' : ' lamps') + ' will go out' : 'Every lamp is safe') + '</small>';
      var sd = $('.ng-stside'), up = W.innerHeight > W.innerWidth; if (up !== tall[0] || W.innerWidth !== tall[1]) tall = [up, W.innerWidth, 0]; sd.style.minHeight = ''; if (up) { tall[2] = Math.min(W.innerHeight * .5, Math.max(tall[2], sd.offsetHeight)); sd.style.minHeight = tall[2] + 'px'; }
      marks(); if (foc) { var f = host.querySelector('[data-k="' + foc + '"],[data-q="' + foc + '"]'); if (f && !f.disabled && !f.hidden) f.focus({ preventScroll: true }); }
    }
    function open() { m = null; phase = 'plan'; hint = null; q.at = {}; q.called = false; morning = { lamps: Object.assign({}, q.lamps), gone: gone.slice(), calls: q.calls, lost: 0 }; bd.clear(); bd.set({ call: 0, fog: 1 }); bd.lamps(gone); bd.deep(R.deep(q)); bd.come(R.wave(q).foes); next(); if (!q.i) hint = R.tip(q); say(OPEN[q.i]); panel(); place(); }
    function pick(k) {
      if (phase !== 'plan' && phase !== 'run') return; var f = free(k), all = group(k), i; if (!all.length || phase === 'run' && !f.length) return; if (f.length) sel = f[0]; else { i = all.indexOf(sel); sel = all[(i + 1) % all.length]; }
      hint = null; sfx('tap'); if (phase === 'plan') say(WHO[k][1]); panel();
    }
    function put(l, r) {
      if (phase !== 'plan' && phase !== 'run') return false; var id = R.on(q, l, r); if (phase === 'run' && (!sel || q.at[sel])) return false;
      if (id && phase === 'plan') { if (id === sel) { delete q.at[id]; bd.take(id); sfx('tap'); } else { sel = id; sfx('tap'); say(WHO[kind(id)][1]); } hint = null; panel(); return true; }
      if (gain(l, r) == null) return false; R.put(q, sel, l, r); bd.thing(sel, l, r); if (q.called) bd.act(sel, { to: { glow: 1 } }); hint = null; sfx(kind(sel) === 'wall' ? 'sab-build' : 'sab-road'); next(); if (phase === 'plan' && !sel) say(sumup()); panel(); return true;
    }
    function sumup() { var L = R.lost(q), b = L.s + L.g + L.w; return b ? 'Some will get through. Move something, or let them come.' : 'Every road is held. Let them come.'; }
    /* they walk, one square at a time, and the page keeps its word */
    function run() {
      var F = R.wave(q).foes, k = 0, n = R.beats(q); phase = 'run'; hint = null; m = R.begin(q); next();
      function each(f) { R.LANES.forEach(function (l) { m.n[l].forEach(function (c, j) { if (c) f(l, j, c); }); }); } say('Here they come.'); panel(); sfx('sab-turn');
      function calm(f) { if (dead) return; if (here) wait(120).then(function () { calm(f); }); else f(); }
      function row() {
        if (dead) return; if (here) return calm(row); if (k >= n) return wall(); var first = k === 0; marks(); each(function (l, j) { bd.walk(l + j, k - j > 3 ? 1.1 : cy(k - j) + 2.7, first ? 5.2 : 5.6); }); bd.settle();
        wait(first ? 950 : 820).then(function () { calm(meet); });
        function meet() {
          var hit = R.beat(q, m); k++; if (!hit.length) { panel(); return row(); }
          hit.forEach(function (x) {
            var a = x.a, r = x.r; if (a === 'water') bd.puff(12, RX[x.l], cy(r), { w: 6, d: 3, s: 1.5, up: 2.2, h: 1, m: .8 }); else if (R.isWall(a)) { if (x.how === 'jump') bd.hop(x.l + x.j); else if (x.how === 'wall') { bd.act(a, { down: 1 }); bd.puff(9, RX[x.l], cy(r), { w: 6, k: 2, s: 1.8, m: .9 }); } } else { bd.act(a, { run: 1, to: { y: cy(r) + 1.7 }, sp: { y: 9 } }); bd.puff(6, RX[x.l], cy(r), { w: 3, k: 2, s: 1.4, h: .4, m: .8 }); }
            if (x.n) bd.fall(x.l + x.j, x.n); bd.word(x.l, cy(r) + (x.j ? 4.6 : 2), x.n ? '−' + x.n : x.how === 'jump' ? 'Over!' : 'Through!', x.n ? '#FFC233' : '#FFFFFF');
          });
          sfx(hit.some(function (x) { return x.n > 2; }) ? 'sab-build' : 'sab-road'); panel(); if (hit.some(function (x) { return x.how === 'arrow'; })) say('The arrows frighten it. It turns back only ' + hit.filter(function (x) { return x.how === 'arrow'; })[0].n + '.'); else if (hit.some(function (x) { return x.how === 'heap'; })) say('Held in a heap, and hit twice as hard.');
          return wait(760).then(function () { if (dead) return; hit.forEach(function (x) { if (!R.isWall(x.a) && x.a !== 'water') bd.act(x.a, { run: 1, to: { y: cy(x.r) }, sp: { y: 6 } }); }); row(); });
        }
      }
      /* what the child is told: who got through, and the one thing that would have stopped them */
      function why(b) { var w = Object.keys(q.at).filter(function (a) { return R.isWall(a) && q.at[a][0] === b.l && m.down[a] === 1; })[0]; return b.j && w && b.t !== 'runner' && b.t !== 'shadow' ? FOE[b.t][1] + ' got through at ' + ROAD[b.l] + '. The first group had already knocked the wall down. Stop the first group before they reach it.' : WHY[b.t].replace('{r}', ROAD[b.l]); }
      function wall() {
        if (!m) return;   /* the charge was left for another while it ran (a tester's jump) */
        var L = {}, sum = 0, big = null; R.LANES.forEach(function (l) { L[l] = Math.min(q.lamps[l], m.n[l].reduce(function (a, b) { return a + b; }, 0)); sum += L[l]; }); each(function (l, j, c) { bd.walk(l + j, 1.1 + j * 2, 6.5); if (!big || c > big.n) big = { l: l, j: j, n: c, t: F[l][j][0] }; }); bd.settle();
        wait(sum || big ? 650 : 200).then(function () {
          if (dead) return; var k = R.LANES.map(function (l) { return L[l]; }); gone = gone.map(function (v, i) { if (v && k[Math.floor(i / 3)] > 0) { k[Math.floor(i / 3)]--; return 0; } return v; }); R.LANES.forEach(function (l) { q.lamps[l] -= L[l]; }); each(function (l, j, c) { bd.fall(l + j, c); }); bd.lamps(gone); morning.lost = sum; sfx(sum ? 'sab-no' : 'sab-wake'); phase = 'after'; bd.set({ call: 0 });
          say(sum ? sum + (sum === 1 ? ' lamp goes dark, and with it ' : ' lamps go dark, and with them ') + (['', 'a song', 'two songs', 'the names of three streets'][sum] || 'a whole street of names') + '. ' + why(big) : big ? 'They reached the wall, but no lamp was left there to put out.' : 'Held. Not one lamp went out.'); panel(); $('[data-s="go"]').focus({ preventScroll: true });
        });
      }
      row();
    }
    function onward() { tries = 0; if (q.i + 1 < q.n) { var z = q.lamps; q.i++; q.lamps = z; return open(); } phase = 'end'; m = null; q.at = {}; bd.clear(); bd.come(null); bd.set({ fog: 0, call: 0 }); var n = R.lamps(q); say(n === 9 ? 'Every lamp is lit. The whole city will remember tonight.' : n > 4 ? 'The gate held, with ' + n + ' lamps. In the morning people come to light the others again.' : 'Few lamps are left, but the city stands. You can meet them again whenever you like, knowing more.'); sfx(n > 4 ? 'win' : 'finish'); panel(); $('[data-s="go"]').focus({ preventScroll: true }); }
    function again() { tries++; q.lamps = morning.lamps; gone = morning.gone; q.calls = morning.calls; open(); }
    function call() { if (!q.calls || q.called) return; q.calls--; q.called = true; here = true; $('.ng-field').classList.add('he'); bd.set({ call: 1 }); R.have(q).forEach(function (a) { if (q.at[a] && !R.isWall(a)) bd.act(a, { to: { glow: 1 } }); }); sfx('unlock'); say('Pashupati is here. In this charge every animal counts double.'); panel(); wait(1700).then(function () { if (dead) return; bd.set({ call: 0 }); return wait(650).then(function () { if (dead) return; here = false; $('.ng-field').classList.remove('he'); }); }); }
    function advise() { var t = R.tip(q), a; if (!t) return; a = R.on(q, t[1], t[2]); if (a && a !== t[0]) { delete q.at[a]; bd.take(a); } sel = t[0]; hint = t; sfx('tap'); say(WHO[kind(sel)][1]); panel(); }
    function click(e) {
      var b = e.target.closest && e.target.closest('button'); if (!b || b.disabled || skip) return; var a = b.getAttribute('data-a'), c = b.getAttribute('data-q'), s = b.getAttribute('data-s');
      if (a) pick(a); else if (c) put(c[0], +c[1]); else if (s === 'out') { if (o.out) o.out(); } else if (s === 'ask') { if (phase === 'after') again(); else advise(); } else if (s === 'call') call();
      else if (s === 'go') { if (phase === 'plan') run(); else if (phase === 'after') onward(); else if (phase === 'end') done(R.lamps(q)); }
    }
    /* the same thing by dragging: from the tray, or from the square it stands on */
    function down(e) { var b = e.target.closest && e.target.closest('.ng-beast,.ng-sq.has'); if (!b || b.disabled || e.button > 0) return; drag = { b: b, x: e.clientX, y: e.clientY, id: e.pointerId }; }
    function move(e) {
      if (!drag || e.pointerId !== drag.id) return; if (!drag.g) { if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 12) return; var a = drag.b.getAttribute('data-a'), c = drag.b.getAttribute('data-q'); if (a) { pick(a); if (!sel || kind(sel) !== a) { drag = null; return; } } else { if (phase !== 'plan') { drag = null; return; } sel = R.on(q, c[0], +c[1]); hint = null; panel(); } drag.g = document.createElement('img'); drag.g.className = 'ng-drag'; drag.g.alt = ''; drag.g.src = T.path + 'n1/t-' + kind(sel) + '.webp'; host.appendChild(drag.g); }
      var f = host.getBoundingClientRect(); drag.g.style.transform = 'translate(' + (e.clientX - f.left) + 'px,' + (e.clientY - f.top) + 'px) translate(-50%,-62%)'; if (e.cancelable) e.preventDefault();
    }
    function up(e) { if (!drag || e.pointerId !== drag.id) return; var d = drag, b; drag = null; if (!d.g) return; host.removeChild(d.g); skip = true; setTimeout(function () { skip = false; }, 60); if (e.type === 'pointercancel') return; b = document.elementFromPoint(e.clientX, e.clientY); b = b && b.closest && b.closest('.ng-sq'); if (b) { var c = b.getAttribute('data-q'); if (R.on(q, c[0], +c[1]) !== sel) put(c[0], +c[1]); } }
    host.addEventListener('click', click); host.addEventListener('pointerdown', down); W.addEventListener('pointermove', move, { passive: false }); W.addEventListener('pointerup', up); W.addEventListener('pointercancel', up);
    bd = board($('canvas'), T.img, still, function (sized) { if (!bd) return; if (sized) squares(); else place(); }); bd.size(); open(); squares(); place();
    function step(v) { var a = document.activeElement, c = a && host.contains(a) && a.getAttribute('data-q'), i = c ? R.LANES.indexOf(c[0]) : 1, r = c ? +c[1] : v[1] < 0 ? 4 : -1, k, b; if (!c && v[0]) { r = 2; } for (k = 0; k < 4; k++) { i += v[0]; r += v[1]; if (i < 0 || i > 2 || r < 0 || r > 3) return; b = $('[data-q="' + R.LANES[i] + r + '"]'); if (!b.disabled) { b.focus({ preventScroll: true }); return; } } }
    return { get q() { return q; }, get phase() { return phase; }, get sel() { return sel; }, get said() { return told; }, get hint() { return hint; }, get m() { return m; }, get gone() { return gone; }, board: bd, out: o.out, put: put, pick: pick, jump: function (i) { q.i = i; tries = 0; open(); }, set: function (f) { f(q); panel(); },
      key: function (e) {
        var i = '123456'.indexOf(e.key), v = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key], b; if (i >= 0 && e.key) { if (kinds()[i]) pick(kinds()[i]); return true; } if (v) { step(v); return true; }
        b = { h: 'ask', c: 'call', n: 'go' }[String(e.key).toLowerCase()]; if (b) { b = $('[data-s="' + b + '"]'); if (!b.disabled && !b.hidden) b.click(); return true; } return false;
      }, destroy: function () { dead = true; timers.forEach(clearTimeout); bd.destroy(); host.removeEventListener('click', click); host.removeEventListener('pointerdown', down); W.removeEventListener('pointermove', move, { passive: false }); W.removeEventListener('pointerup', up); W.removeEventListener('pointercancel', up); } };
  }
  W.IND_NAGAR_STAND = { HAND: HAND, make: Stand };
})(window);
