/* Sabhyata, age four: the night of the lake (docs/35). Two places need the king in one night: raiders in the
   mountain pass, and the wall of the lake torn open by the rain. Both pictures are alive and both are held at once.
   Nothing is random. The whole night is written up before the first watch, and what will happen is on each picture
   before the child says go. Changing place costs a watch on the road (the riders are quick). The king cannot be in
   two places, so the whole battle turns on one thing: whom does he trust with the other? Every answer is a good one.
   Nobody is shown falling. The raiders are far off, without faces, and they turn and ride home.
   The words and their sources are data-nagar.js STANDS[4]. Opened by the owner on 25 Dec 2026, before a historian has read it (nagar.js, `may`). */
(function (W) {
  'use strict';
  /* what each company is worth: at the pass, at the lake */
  var C = { shield: [3, 1], archer: [2, 1], horse: [2, 1], eleph: [2, 3], town: [0, 2] }, N = ['shield', 'archer', 'horse', 'eleph', 'town'], KING = 2;
  /* what each watch asks: at the pass, at the lake. A watch short at the lake makes the hole wider for the next one */
  var NIGHT = [[5, 5], [8, 4], [5, 8]], EASY = [[5, 4], [6, 7]];
  var TRUST = ['truth', 'calm', 'love'];
  function start(o) { return { i: 0, n: o.easy ? 2 : 3, need: o.easy ? EASY : NIGHT, at: { town: 1 }, was: null, king: 0, kingWas: null, trust: '', wide: 0, lamps: 9, iron: !!o.iron, phase: 'plan', pick: 'shield' }; }
  /* is this company there this watch, or still on the road? */
  function there(q, a) { var p = a === 'king' ? q.king : q.at[a], w = q.was && (a === 'king' ? q.kingWas : q.was[a]); return p != null && (w == null || w === p || a === 'horse' || q.trust === 'truth'); }
  function power(q, p) { var n = 0; N.forEach(function (a) { if (q.at[a] === p && there(q, a)) n += C[a][p] + (a === 'town' && q.trust === 'love' ? 1 : 0); }); if (q.king === p && there(q, 'king')) n += KING; if (p === 1 && q.trust) n += q.trust === 'calm' ? 3 : 2; return n; }
  function asks(q, p) { return q.need[q.i][p] + (p === 1 ? q.wide : 0); }
  function short(q, p) { return Math.max(0, asks(q, p) - power(q, p)); }
  function lost(q) { return Math.min(q.lamps, Math.min(3, short(q, 0)) + Math.min(3, short(q, 1))); }
  /* the watch goes by */
  function watch(q) { var z = Object.assign({}, q, { at: Object.assign({}, q.at) }); z.lamps -= lost(q); z.wide = q.iron ? 0 : Math.min(2, short(q, 1)); z.was = Object.assign({}, q.at); z.kingWas = q.king; z.i++; return z; }

  /* what is best to do now, with the rest of the night in mind; among equals, the plan with
     each company where it is strongest, and the fewest on the road */
  function tip(q) {
    var B = [{ q: q, w: 0, first: null }]; if (q.i >= q.n) return null;
    while (B[0].q.i < q.n) {
      var M = {}, A = []; B.forEach(function (b) { for (var m = 0; m < 32; m++) (b.q.trust ? [b.q.trust] : [''].concat(TRUST)).forEach(function (t) {
        var P = { at: { shield: m & 1, archer: m >> 1 & 1, horse: m >> 2 & 1, eleph: m >> 3 & 1, town: 1 }, king: m >> 4, trust: t }, y = Object.assign({}, b.q, P), z = watch(y), id = [z.lamps, z.wide, m, t].join(), w = b.w + (t && !b.q.trust ? .5 : 0) + (y.king !== b.q.king ? 1 : 0) + ['shield', 'archer', 'horse', 'eleph'].reduce(function (n, a) { var p = P.at[a], o = b.q.at[a]; return n + (C[a][p] < C[a][1 - p] ? 1 : 0) + (o != null && o !== p ? 1 : 0); }, 0), v = z.lamps * 100 - z.wide * 10 - w;
        if (M[id] && M[id].v >= v) return; if (M[id]) A.splice(A.indexOf(M[id]), 1); A.push(M[id] = { q: z, w: w, first: b.first || P, v: v });
      }); }); B = A.sort(function (a, b) { return b.v - a.v; }).slice(0, 80);
    }
    return Object.assign({ ends: B[0].q.lamps }, B[0].first);
  }

  /* ---- the two pictures. Each is one canvas: a still painting, and on it everything that moves ---- */
  var CAM = [
    { v: [[1, 0, 0, 0], [0, .05335, .99858, -10.7217], [0, -.99858, .05335, -33.61987]], f: .75, z: 1.12, fx: .5, fy: .8 },
    { v: [[.99118, -.13254, 0, -.16136], [.01051, .07857, .99685, -11.36816], [-.13212, -.98806, .07927, -77.80095]], f: .75, z: 1.22, fx: .5, fy: .62 }
  ], IW = 1600, IH = 760;
  function board(cv, k, load, still) {
    var g = cv.getContext('2d'), cam = CAM[k], A = W.IND_NAGAR_ART.k4, w = 0, h = 0, s = 1, ox = 0, oy = 0, t = 0, last = 0, raf = 0, dead = false, P = [], F = {}, R = [], S = { lit: 1, hole: 2, dawn: 0, spray: 1 }, G = { lit: 1, hole: 2, dawn: 0, spray: 1 }, prev = 2, rnd = Math.random;
    function soft(a, b) { var c = document.createElement('canvas'), x, r; c.width = c.height = 64; x = c.getContext('2d'); r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, a); r.addColorStop(.45, b); r.addColorStop(1, b.replace(/[\d.]+\)$/, '0)')); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return c; }
    var MIST = soft('rgba(196,212,236,.55)', 'rgba(170,190,224,.22)'), FIRE = soft('rgba(255,214,130,.95)', 'rgba(255,120,30,.22)'), DUST = soft('rgba(150,140,132,.55)', 'rgba(120,112,110,.2)');
    function pj(x, y, z) { var q = cam.v.map(function (r) { return r[0] * x + r[1] * y + r[2] * z + r[3]; }), d = -q[2]; return [(.5 + cam.f * q[0] / d) * IW * s + ox, (.5 - cam.f * IW / IH * q[1] / d) * IH * s + oy, d]; }
    function img(n) { var m = load('n4/' + n); if (still && !m.ok && !m.ng) { m.ng = 1; m.addEventListener('load', function () { setTimeout(draw, 0); }); } return m; }
    /* a company's picture stands on the ground at x, y, z. `half`: only its left (-1) or right (1) half, for the two sides of the hole */
    function spr(n, x, y, z, k2, a, half) { var c = A[n], m = img(n); if (!c || !m.ok || a <= 0) return; var p = pj(x, y, z), q = c.d / p[2] * k2 * s, W0 = c.w * q, H0 = c.h * q, l = half ? half < 0 ? 0 : m.width / 2 : 0, mw = half ? m.width / 2 : m.width, dw = half ? W0 / 2 : W0; g.globalAlpha = a; g.drawImage(m, l, 0, mw, m.height, p[0] - (half ? dw / 2 : c.x * W0), p[1] - c.y * H0, dw, H0); g.globalAlpha = 1; }
    function glow(c, x, y, z, r, a) { var p = pj(x, y, z), q = r / p[2] * cam.f * IW * s; g.globalAlpha = a; g.drawImage(c, p[0] - q, p[1] - q, q * 2, q * 2); g.globalAlpha = 1; }
    function back(n, a) { var m = img(n); if (!m.ok || a <= 0) return; g.globalAlpha = a; g.drawImage(m, ox, oy, IW * s, IH * s); g.globalAlpha = 1; }
    function mode(m) { g.globalCompositeOperation = m; }
    var up = function (f) { return Math.abs(Math.sin(t * 7 + f)) * .16; };
    function pass() {
      back('pass', 1); if (S.dawn) back('passd', S.dawn);
      var Q = [];
      R.forEach(function (r) { Q.push([r.y, function () { var run = r.v !== 0 && !still; if (r.back) spr('raidb', r.x, r.y, run ? up(r.o) : 0, 1.3, r.a); else spr(run && Math.floor(t * 5 + r.o) % 2 ? 'raid2' : 'raid', r.x, r.y, run ? up(r.o) : 0, 1.3, r.a); }]); });
      Object.keys(F).forEach(function (n) { var o = F[n]; if (o.a <= 0) return; ROW[n].forEach(function (p, i) { Q.push([p[1] - o.d, function () { var run = Math.abs(o.d - o.to) > .1; spr(n === 'horse' && run && Math.floor(t * 5 + i) % 2 ? 'p-horse2' : 'p-' + n, p[0], p[1] - o.d, run ? up(i) : 0, p[2] || 1, o.a); }]); }); });
      Q.sort(function (a, b) { return b[0] - a[0]; }).forEach(function (q) { q[1](); });
    }
    /* where each company stands: in the pass, x, y, size; on the wall, x out from the hole, step (6 is the top) */
    var ROW = { shield: [[-8.6, 15, 1.25], [0, 14.5, 1.25], [8.6, 15, 1.25]], archer: [[-5, 9.4, 1.25], [5, 9.4, 1.25]], horse: [[-16.4, 11, 1.2], [16.2, 11, 1.2]], eleph: [[-14.6, 20, 1.35], [14.2, 21, 1.35]], king: [[0, 5.4, 1.2]] };
    var STEP = { town: [4.6, 4, 1.35], shield: [5.6, 2, 1.35], archer: [6.6, .9, 1.35], horse: [15, 6, 1.3], eleph: [7.4, 6, 1.3] };
    function dam() {
      var a = Math.round(prev), b = Math.round(G.hole); back('dam' + a, 1); if (a !== b) back('dam' + b, 1 - Math.min(1, Math.abs(S.hole - b))); if (S.dawn) back('damd', S.dawn);
      var B = S.hole, w0 = [0, 2.2, 5.4, 9.4], hw = w0[Math.floor(B)] + (B % 1) * ((w0[Math.ceil(B)] || 0) - w0[Math.floor(B)]);
      /* the water itself: streaks that follow the fall, and the spray at its foot */
      if (!still && S.dawn < .9) { mode('lighter'); for (var i = 0; i < 70 + B * 40; i++) { var r = i * .618 % 1, o = i * .377 % 1, p = (o + t * (.42 + r * .2)) % 1, y = 11 - p * 40, f = Math.min(1, Math.max(0, (p - .26) / .36)), z = 8.9 * (1 - f * f) + .5 * f, x = (r * 2 - 1) * hw * (1.25 - .3 * Math.min(1, p * 3) + .5 * Math.max(0, p - .5)) + 1.5 * f, q0 = pj(x, y, z), p1 = p + .028, f1 = Math.min(1, Math.max(0, (p1 - .26) / .36)), q1 = pj(x, 11 - p1 * 40, 8.9 * (1 - f1 * f1) + .5 * f1); g.strokeStyle = 'rgba(214,234,255,' + (.42 * Math.sin(Math.PI * p) * (1 - S.dawn)).toFixed(3) + ')'; g.lineWidth = Math.max(1, .16 / q0[2] * cam.f * IW * s); g.beginPath(); g.moveTo(q0[0], q0[1]); g.lineTo(q1[0], q1[1]); g.stroke(); } mode('source-over'); }
      var rows = []; Object.keys(F).forEach(function (n) { var o = F[n]; if (o.a <= 0) return; if (n === 'king') { rows.push([-30, function () { spr('d-king', -17 - o.d, -30, 1.6, 1.25, o.a); }]); return; } var c = STEP[n], z = 1.93 * c[1], y = 2 - 13.3 * (1 - c[1] / 6) + 1; [-1, 1].forEach(function (d) { rows.push([y, function () { var bob = still || n === 'eleph' ? 0 : Math.abs(Math.sin(t * 3 + d + c[1])) * .10; spr('d-' + n, d * (hw + c[0] + 3 + o.d) + .6, y, z + bob, c[2], o.a, d); }]); }); });
      rows.sort(function (a, b) { return b[0] - a[0]; }).forEach(function (q) { q[1](); });
      if (S.dawn < .9) for (i = 0; i < 7; i++) glow(MIST, 1.5 + (i - 3) * hw * .42 + (still ? 0 : Math.sin(t * .7 + i) * .8), -15 - i % 3 * 2, 1.6 + i % 2, 4.2, .34 * (1 - S.dawn) * Math.min(1, B / 1.4));
    }
    function draw() {
      if (dead || w < 2) return; mode('source-over'); g.fillStyle = '#1b2438'; g.fillRect(0, 0, w, h); (k ? dam : pass)();
      P.forEach(function (p) { var u = p.l / p.m; if (p.k === 2) { var q = Math.min(1, u), x = p.x + (p.tx - p.x) * q, y = p.y + (p.ty - p.y) * q, z = 2 + 4 * 11 * q * (1 - q) * .55, a = pj(x, y, z), b = pj(x + (p.tx - p.x) * .035, y + (p.ty - p.y) * .035, 2 + 24.2 * (q + .035) * (1 - q - .035)); g.strokeStyle = 'rgba(255,236,200,.85)'; g.lineWidth = Math.max(1, s * 1.6); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } else glow(p.k ? FIRE : DUST, p.x, p.y, p.z, p.s * (1 + u), Math.sin(Math.PI * Math.min(1, u)) * .7); });
      if (S.lit < 1) { mode('saturation'); g.fillStyle = 'rgba(128,128,128,' + (.7 * (1 - S.lit)) + ')'; g.fillRect(0, 0, w, h); mode('source-over'); }
    }
    function step(dt) {
      t += dt; Object.keys(S).forEach(function (n) { var d = G[n] - S[n], m = (n === 'dawn' ? .5 : n === 'hole' ? .9 : 1.2) * dt; S[n] = Math.abs(d) < m ? G[n] : S[n] + Math.sign(d) * m; }); if (S.hole === G.hole) prev = G.hole;
      Object.keys(F).forEach(function (n) { var o = F[n], d = o.to - o.d, m = 15 * dt; o.d = Math.abs(d) < m ? o.to : o.d + Math.sign(d) * m; var e = o.on - o.a, z = 2.4 * dt; o.a = Math.abs(e) < z ? o.on : o.a + Math.sign(e) * z; });
      R.forEach(function (r) { if (r.v) { r.y += r.v * dt; if (r.v < 0 ? r.y <= r.stop : r.y >= r.stop) { r.y = r.stop; r.v = 0; } } var d = r.on - r.a, m = (r.sp || 1) * dt; r.a = Math.abs(d) < m ? r.on : r.a + Math.sign(d) * m; }); R = R.filter(function (r) { return r.a > 0 || r.on > 0; });
      P.forEach(function (p) { p.l += dt; if (p.k !== 2) { p.x += (p.vx || 0) * dt; p.z += (p.vz || 0) * dt; } else if (p.l >= p.m && !p.hit) { p.hit = 1; P.push({ x: p.tx, y: p.ty, z: .2, vz: .5, s: .8, l: 0, m: .8, k: 0 }); } }); P = P.filter(function (p) { return p.l < p.m; });
    }
    function settle() { if (!still) return; Object.assign(S, G); prev = G.hole; Object.keys(F).forEach(function (n) { F[n].d = F[n].to; F[n].a = F[n].on; }); R.forEach(function (r) { if (r.v) { r.y = r.stop; r.v = 0; } r.a = r.on; }); R = R.filter(function (r) { return r.on > 0; }); P = []; draw(); }
    function loop(n) { if (dead) return; raf = W.requestAnimationFrame(loop); if (n - last < 24) return; step(Math.min(.05, (n - last) / 1000 || 0)); last = n; draw(); }
    function size() { var r = cv.getBoundingClientRect(), d = Math.min(2, W.devicePixelRatio || 1); if (r.width < 2) return; w = cv.width = Math.round(r.width * d); h = cv.height = Math.round(r.height * d); s = Math.max(w / IW, h / IH) * (w / h > 2.6 ? 1.06 : cam.z); ox = Math.max(w - IW * s, Math.min(0, w / 2 - IW * s * cam.fx)); oy = Math.max(h - IH * s, Math.min(0, h * cam.fy - IH * s * cam.fy)); draw(); }
    size(); W.addEventListener('resize', size); if (!still) raf = W.requestAnimationFrame(loop);
    return {
      set: function (o) { if ('hole' in o && o.hole !== G.hole) prev = G.hole; Object.assign(G, o); settle(); },
      stand: function (n, on, far) { var o = F[n] || (F[n] = { d: 14, to: 14, a: 0, on: 0 }); if (on && !o.on) o.d = 14; o.on = on ? 1 : 0; o.to = on ? 0 : far ? 16 : 12; settle(); },
      raid: function (n) { R = []; for (var i = 0; i < n; i++) R.push({ x: (i - (n - 1) / 2) * 7.6 + (i % 2 ? 1 : -1), y: 150 + i % 2 * 16, stop: 62 + i % 2 * 12, v: -36, a: 0, on: 1, o: i * 1.7 }); settle(); },
      charge: function () { R.forEach(function (r) { r.v = -22; r.stop = 27 + r.o; }); },
      /* `n` of the bands get by at the edges and are gone in the dark; every other turns round and rides home */
      meet: function (n) { R.forEach(function (r, i) { var by = i < n; if (by) { r.v = -26; r.stop = 2; r.on = 0; r.sp = .9; r.x = (r.x < 0 ? -1 : 1) * 21; } else { r.back = 1; r.v = 20; r.stop = 160; r.on = 0; r.sp = .22; } for (var j = 0; j < 7; j++) P.push({ x: r.x + (rnd() - .5) * 8, y: r.y - 1, z: .3 + rnd(), vz: .7, vx: rnd() - .5, s: 1.6 + rnd() * 1.6, l: 0, m: 1.4 + rnd(), k: 0 }); }); settle(); },
      /* the archers' warning: a line of arrows into the ground in front of the horses */
      arrows: function () { if (still) return; for (var i = 0; i < 30; i++) P.push({ x: -10 + rnd() * 20, y: 10, z: 2, tx: -13 + i * .9, ty: 38 + rnd() * 4, l: -rnd() * .35, m: 1.05, k: 2 }); },
      destroy: function () { dead = true; W.cancelAnimationFrame(raf); W.removeEventListener('resize', size); }
    };
  }

  var BACK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  /* o: { still, sfx, easy, iron, D, out } → done(lamps of 9). D is the words: data-nagar.js STANDS[4] */
  function Stand(host, o, done) {
    var D = o.D, T = W.IND_NAGAR_TOWN, q = start(o), dead = false, timers = [], still = o.still, ask = null, hole = 2, hint = null, idle = 0;
    host.innerHTML = '<div class="ng-st ng-st4"><div class="ng-duo"><button class="ng-ib ng-out" data-s="out" aria-label="Leave the stand">' + BACK + '</button>' + [0, 1].map(function (p) { return '<div class="ng-half"><canvas aria-hidden="true"></canvas><button class="ng-place" data-k="p' + p + '" data-at="' + p + '"></button></div>'; }).join('') + '</div><div class="ng-side ng-stside"><h2 class="ng-nm">' + D.name + '</h2><div class="ng-watch"></div><p class="ng-say" aria-live="polite"></p><div class="ng-beasts"></div><div class="ng-do"><button class="ng-b" data-s="trust"></button><button class="ng-go" data-s="go"></button></div></div></div>';
    var $ = function (c) { return host.querySelector(c); }, cvs = host.querySelectorAll('canvas'), bd = [board(cvs[0], 0, T.img, still), board(cvs[1], 1, T.img, still)], ALL = N.concat(['king']);
    function wait(ms) { return new Promise(function (r) { timers.push(setTimeout(r, still ? 60 : ms)); }); }
    function say(x) { $('.ng-say').textContent = x; }
    function where(a) { return a === 'king' ? q.king : q.at[a]; }
    function lay() { ALL.forEach(function (a) { [0, 1].forEach(function (p) { if (a === 'town' && !p) return; bd[p].stand(a, where(a) === p && there(q, a)); }); }); }
    function lampw(n) { return n + (n === 1 ? ' lamp goes dark' : ' lamps go dark'); }
    function draw() {
      rest(); var on = q.phase === 'plan', foc = document.activeElement && host.contains(document.activeElement) ? document.activeElement.getAttribute('data-k') : null, end = q.phase === 'end';
      $('.ng-watch').innerHTML = '<p class="ng-lampn"><b>' + q.lamps + '</b> of 9 lamps lit</p><ol>' + q.need.map(function (n, i) { return '<li class="' + (i === q.i && !end ? 'on' : i < q.i || end ? 'was' : '') + '"><b>' + D.watch[q.n === 2 && i ? 2 : i] + '</b><span>' + D.place[0] + ' ' + n[0] + '</span><span>' + D.place[1] + ' ' + (n[1] + (i === q.i ? q.wide : 0)) + '</span></li>'; }).join('') + '</ol>';
      [0, 1].forEach(function (p) { var b = host.querySelectorAll('.ng-place')[p], n = short(q, p); b.hidden = end; b.disabled = !on; b.className = 'ng-place' + (n ? '' : ' ok'); b.innerHTML = '<i><b>' + D.place[p] + ': needs ' + asks(q, p) + ', has ' + power(q, p) + '</b><span>' + (n ? lampw(Math.min(3, n)) + (p && !q.iron && q.i < q.n - 1 ? ', and the hole gets wider' : '') : D.held[p]) + '</span></i>' + (on && hint && hint.p === p ? W.IND_NAGAR_STAND.HAND : ''); b.setAttribute('aria-label', D.place[p] + '. Needs ' + asks(q, p) + ', has ' + power(q, p) + '. ' + (n ? lampw(Math.min(3, n)) : D.held[p]) + '. Send ' + D.who[q.pick][0].toLowerCase() + ' here'); });
      $('.ng-beasts').innerHTML = ALL.map(function (a, i) { var p = where(a), go = p != null && !there(q, a), fix = a === 'town'; return '<button class="ng-beast" data-k="b' + i + '" data-a="' + a + '" aria-pressed="' + (on && q.pick === a) + '"' + (on && !fix ? '' : ' disabled') + '><img src="' + T.path + 'n4/t-' + a + '.webp" alt=""><span><b>' + D.who[a][0] + '</b><small>' + (fix ? D.place[1] + ' ' + (C.town[1] + (q.trust === 'love' ? 1 : 0)) : a === 'king' ? '2 anywhere' : D.place[0] + ' ' + C[a][0] + ', ' + low(D.place[1]) + ' ' + C[a][1]) + '</small><small class="at">' + (end ? '' : p == null ? 'Waiting' : go ? 'On the road' : 'At the ' + low(D.place[p])) + '</small></span></button>'; }).join('');
      var t = $('[data-s="trust"]'), go = $('[data-s="go"]'); t.hidden = end; t.disabled = !on || !!q.trust; t.classList.toggle('tip', !!(on && hint && hint.t)); t.setAttribute('data-k', 'tr'); t.innerHTML = q.trust ? '<b>' + D.trust.name + ' leads at the lake</b><small>' + D.trust.of[q.trust][1] + '</small>' : '<b>Trust somebody with the lake</b><small>Once. The king cannot be in two places</small>';
      go.setAttribute('data-k', 'go'); go.innerHTML = end ? 'See the morning' : on ? 'Let the watch begin' + (lost(q) ? '<small>' + lampw(lost(q)) + '</small>' : '<small>Every lamp is safe</small>') : 'Hold on…'; go.disabled = q.phase === 'run';
      if (foc) { var f = host.querySelector('[data-k="' + foc + '"]'); if (f && !f.disabled) f.focus({ preventScroll: true }); }
    }
    /* the king points: one company and one place, or, when everybody is out, the choice only the child can make */
    function point(quiet) {
      if (dead || ask || q.phase !== 'plan') return; var P = tip(q), a = N.filter(function (n) { return n !== 'town' && q.at[n] == null; })[0], x; if (!a && !lost(q)) return;
      a = a || N.concat(['king']).filter(function (n) { return n !== 'town' && (n === 'king' ? q.king !== P.king : q.at[n] !== P.at[n]); })[0]; if (a) { q.pick = a; hint = { a: a, p: a === 'king' ? P.king : P.at[a] }; } else if (P.trust && !q.trust) hint = { t: 1 }; else return;
      if (!quiet) { x = hint.t ? D.alone : D.point.replace('{who}', D.who[a][0]).replace('{place}', low(D.place[hint.p])); say(x); } draw();
    }
    /* nobody has touched anything for a while: he points without being asked */
    function rest() { clearTimeout(idle); if (q.phase === 'plan' && !hint && !ask && !dead) idle = setTimeout(point, 15000); }
    function low(x) { return x.charAt(0).toLowerCase() + x.slice(1); }
    function next() { var w = N.filter(function (a) { return q.at[a] == null; })[0]; if (w) q.pick = w; }
    function open() { q.phase = 'plan'; bd[0].raid(q.need[q.i][0] - 2); lay(); next(); say(D.say[q.n === 2 && q.i ? 2 : q.i]); hint = null; if (!q.i) point(1); draw(); }
    function send(p) { var a = q.pick; if (q.phase !== 'plan' || ask || a === 'town') return; hint = null; if (a === 'king') q.king = p; else q.at[a] = p; o.sfx('sab-road'); lay(); var go = !there(q, a); say(go ? D.who[a][0] + (/s$/.test(D.who[a][0]) ? ' are' : ' is') + ' on the road this watch.' + (short(q, 0) + short(q, 1) ? '' : ' Both places are held all the same.') : D.who[a][0] + ' to the ' + low(D.place[p]) + '.'); next(); draw(); }
    function go() {
      var a = short(q, 0), b = short(q, 1), n = lost(q), dark = Math.min(3, a), h2 = Math.max(1, Math.min(3, hole + (b ? 1 : -1)));
      q.phase = 'run'; hint = null; draw(); say(D.go); bd[0].charge(); o.sfx('sab-turn');
      wait(900).then(function () { if (dead) return; if (q.at.archer === 0 && there(q, 'archer')) { bd[0].arrows(); o.sfx('sab-road'); } return wait(1300); })
        .then(function () { if (dead) return; bd[0].meet(dark); o.sfx(a ? 'sab-no' : 'sab-build'); return wait(700); })
        .then(function () { if (dead) return; hole = h2; bd[1].set({ hole: h2 }); o.sfx(b ? 'sab-no' : 'sab-build'); return wait(1300); })
        .then(function () { if (dead) return; q = watch(q); q.phase = 'run'; q.i--; bd.forEach(function (x) { x.set({ lit: .35 + .65 * q.lamps / 9 }); }); draw(); o.sfx(n ? 'sab-no' : 'sab-wake'); say((a ? D.lost[0] : D.kept[0]) + ' ' + (b ? D.lost[1] : D.kept[1]) + (n ? ' ' + lampw(n) + '.' : '')); return wait(3000); })
        .then(function () { if (dead) return; q.i++; if (q.i < q.n) return open(); q.i = q.n - 1; q.phase = 'end'; bd.forEach(function (x) { x.set({ dawn: 1, lit: 1 }); }); draw(); say(q.lamps === 9 ? D.end[0] : q.lamps > 4 ? D.end[1].replace('{n}', q.lamps) : D.end[2]); $('[data-s="go"]').focus({ preventScroll: true }); });
    }
    /* whom does the king trust? Three kinds of person, each with its own gift, all three from the stone itself */
    function choose() {
      var e = document.createElement('div'); e.className = 'ng-ov'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', D.trust.q);
      e.innerHTML = '<div class="ng-card"><img class="ng-cp cv" src="' + T.path + 'n4/king.webp" alt=""><div class="ng-cb"><h2>' + D.trust.q + '</h2><p>' + D.trust.p + '</p><div class="ng-ops">' + TRUST.map(function (k) { return '<button class="ng-o" data-t="' + k + '"><span>' + D.trust.of[k][0] + '</span><span class="ng-g">' + D.trust.of[k][1] + '</span></button>'; }).join('') + '</div><button class="ng-t" data-t="x">Not yet</button></div></div>'; host.appendChild(e); ask = e; e.querySelector('button').focus({ preventScroll: true });
    }
    function chosen(k) {
      if (k === 'x') { host.removeChild(ask); ask = null; draw(); $('[data-s="trust"]').focus({ preventScroll: true }); return; }
      if (k === 'ok') { host.removeChild(ask); ask = null; lay(); say(D.trust.name + ' takes the lake.'); draw(); $('[data-s="go"]').focus({ preventScroll: true }); return; }
      q.trust = k; o.sfx('unlock'); ask.querySelector('.ng-cb').innerHTML = '<span class="ng-bd">📜 Itihaas: what the evidence shows</span><h2>' + D.trust.name + '</h2><p>' + D.trust.real + '</p><p class="sm">Source: ' + D.trust.src + '</p><button class="ng-go" data-t="ok">Back to the night</button>'; ask.querySelector('.ng-go').focus({ preventScroll: true });
    }
    function click(e) {
      var b = e.target.closest && e.target.closest('button'); if (!b || b.disabled) return; if (ask) { if (b.hasAttribute('data-t')) chosen(b.getAttribute('data-t')); return; }
      var a = b.getAttribute('data-a'), p = b.getAttribute('data-at'), s = b.getAttribute('data-s');
      if (a) { q.pick = a; hint = null; o.sfx('tap'); draw(); } else if (p) send(+p); else if (s === 'out') { if (o.out) o.out(); } else if (s === 'trust') { hint = null; o.sfx('tap'); choose(); } else if (s === 'go') { if (q.phase === 'end') done(q.lamps, q); else if (q.phase === 'plan') go(); }
    }
    host.addEventListener('click', click); open();
    return { get q() { return q; }, set: function (f) { f(q); lay(); draw(); }, get ask() { return ask; }, get hint() { return hint; }, get said() { return $('.ng-say').textContent; }, point: point, out: o.out, boards: bd,
      key: function (e) {
        var i = '123456'.indexOf(e.key), p = { ArrowUp: 0, ArrowDown: 1 }[e.key], b; if (ask) { if (e.key === 'Escape' && !q.trust) { chosen('x'); return true; } b = i >= 0 && ask.querySelectorAll('.ng-o')[i]; if (b) { b.click(); return true; } return false; }
        if (i >= 0) { b = host.querySelector('[data-a="' + ALL[i] + '"]'); if (b && !b.disabled) b.click(); return true; } if (p != null) { send(p); return true; } if ((e.key === 't' || e.key === 'T') && !$('[data-s="trust"]').disabled) { choose(); return true; } return false;
      }, destroy: function () { dead = true; clearTimeout(idle); timers.forEach(clearTimeout); bd.forEach(function (x) { x.destroy(); }); host.removeEventListener('click', click); } };
  }
  var api = { make: Stand, start: start, there: there, power: power, asks: asks, short: short, lost: lost, watch: watch, tip: tip, C: C, N: N, TRUST: TRUST };
  W.IND_NAGAR_STAND4 = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
