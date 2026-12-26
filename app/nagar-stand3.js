/* Sabhyata, age three: five hundred elephants (docs/35). Chandragupta and Chanakya at the Indus, facing Seleucus.
   Stand in the way, and leave them a road home. The rules are nagar-line.js; this draws them. What each company will do is
   drawn on the field before the child says go, and redrawn with every move, so nothing on the field is a surprise and
   nothing is random. Nobody is hit and nobody falls: they turn round and ride home. Nobody on either side has a face.
   The words and their sources are data-nagar.js STANDS[3]. Behind the same door as the others (nagar.js, `may`). */
(function (W) {
  'use strict';
  var L = W.IND_NAGAR_LINE, IW = 2000, IH = 1600, CAM = { v: [[1, 0, 0, 0], [0, .74571, .66627, -11.63316], [0, -.66627, .74571, -61.34949]], f: 1.38889 };
  function wx(c) { return (c - 2) * 5; } function wy(r) { return (4 - r) * 5 + 2.5; }
  function ez(u) { return u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }
  /* what every company would do if they all went now: a path, and how it ends */
  function preview(z) {
    var r = L.go(z), by = {}; z.foes.forEach(function (f) { by[f.id] = { k: f.k, p: [[f.x, f.y]], how: 'wait', shut: 0 }; });
    r.log.forEach(function (e) { var b = by[e.f]; if (!b) return; if (e.how === 'grain') { b.p.push([e.x, 4.72]); b.how = 'grain'; } else if (e.how === 'home') { b.how = 'home'; b.by = e.by; } else if (e.how === 'pin') b.how = 'pin'; else if (e.how === 'shut') b.shut = 1; else if (e.how !== 'wait' && e.how !== 'dusk') { b.p.push([e.x, e.y]); if (b.how === 'wait') b.how = 'on'; } });
    return { by: by, next: r, home: r.home - z.home, grain: z.full - r.full, shut: r.shut - z.shut, push: r.log.filter(function (e) { return e.a; }) };
  }

  function board(cv, load, still) {
    var g = cv.getContext('2d'), A = W.IND_NAGAR_ART.k3, w = 0, h = 0, s = 1, ox = 0, oy = 0, t = 0, last = 0, raf = 0, dead = false, U = {}, P = [], S = { night: 0, dawn: 0 }, G = { night: 0, dawn: 0 }, full = [1, 1, 1, 1, 1, 1, 1, 1, 1], view = null, Q = [], clock = 0, over = null, rnd = Math.random;
    function soft(a, b) { var c = document.createElement('canvas'), x, r; c.width = c.height = 64; x = c.getContext('2d'); r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, a); r.addColorStop(.45, b); r.addColorStop(1, b.replace(/[\d.]+\)$/, '0)')); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return c; }
    var DUST = soft('rgba(226,204,166,.6)', 'rgba(206,182,140,.22)'), GOLD = soft('rgba(255,220,140,.95)', 'rgba(255,168,60,.25)');
    function pj(x, y, z) { var q = CAM.v.map(function (r) { return r[0] * x + r[1] * y + r[2] * (z || 0) + r[3]; }), d = -q[2]; return [(.5 + CAM.f * q[0] / d) * IW * s + ox, (.5 - CAM.f * IW / IH * q[1] / d) * IH * s + oy, d]; }
    function tl(c, r) { return pj(wx(c), wy(r)); }
    function img(n) { var m = load('n3/' + n); if (still && !m.ok && !m.ng) { m.ng = 1; m.addEventListener('load', function () { setTimeout(draw, 0); }); } return m; }
    function spr(n, x, y, z, k, a, flip) { var c = A[n], m = img(n); if (!c || !m.ok || a <= 0) return; var p = pj(x, y, z), q = c.d / p[2] * (k || 1) * s, W0 = c.w * q, H0 = c.h * q; g.globalAlpha = a; if (flip) { g.save(); g.translate(p[0], p[1]); g.scale(-1, 1); g.drawImage(m, -c.x * W0, -c.y * H0, W0, H0); g.restore(); } else g.drawImage(m, p[0] - c.x * W0, p[1] - c.y * H0, W0, H0); g.globalAlpha = 1; }
    function mode(m) { g.globalCompositeOperation = m; }
    function glow(c, x, y, z, r, a) { var p = pj(x, y, z), q = r / p[2] * CAM.f * IW * s; g.globalAlpha = a; g.drawImage(c, p[0] - q, p[1] - q, q * 2, q * 2); g.globalAlpha = 1; }
    function sx(i) { return (i - 4) * 2.74; }
    /* a field, as the eye sees it */
    function quad(c, r, m) { var a = wx(c), b = wy(r), e = 2.5 - (m || .22); g.beginPath(); [[-e, -e], [e, -e], [e, e], [-e, e]].forEach(function (q, i) { var p = pj(a + q[0], b + q[1]); g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); g.closePath(); }
    function pic(u) { var o = u.on ? '' : '-b'; if (u.k === 'E') return u.side ? (u.id === 'king' ? 'king-s' : 'eleph-s') : u.id === 'king' ? 'king' : 'eleph'; if (u.k === 'A') return 'archer'; if (u.k === 'S') return u.back ? 'spear-b' : 'spear'; o = u.run && !still && Math.floor(t * 7 + u.o) % 2 ? 'horse2' : 'horse'; return o + (u.side ? '-s' : u.back ? '-b' : ''); }
    function one(u) { var y = u.y, sea = y < -.45, bob = still ? 0 : u.run ? Math.abs(Math.sin(t * (u.k === 'R' ? 9 : 5.5) + u.o)) * (u.k === 'R' ? .22 : .12) : sea ? Math.sin(t * 1.6 + u.o) * .06 : 0; if (sea) spr('raft', wx(u.x), wy(y) + 1.5, bob - .25, .9, u.a); spr(pic(u), wx(u.x), wy(y) - (u.nx || 0) + (sea ? 1.4 : 0), bob + (sea ? .2 : 0), sea ? .88 : 1, u.a, u.side < 0); }
    /* arrows: where they will go. Coming on is white, grain is a red ring on the store, home is a gold turn-round, held is two bars */
    function path(v, id) {
      var p = v.p.map(function (q) { return tl(q[0], q[1]); }), e = p[p.length - 1], b = p.length > 1 ? p[p.length - 2] : null, k = s * 30 * 61 / e[2], n, col = v.how === 'grain' ? '#D8361E' : v.how === 'home' ? '#FFC233' : v.shut ? '#D8361E' : '#FFFDF8';
      function ln(c, l) { g.strokeStyle = c; g.lineWidth = l; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(function (q, i) { g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.stroke(); }
      function head(x, y, n, c) { function tri(r) { g.beginPath(); g.moveTo(x + Math.cos(n) * r, y + Math.sin(n) * r); g.lineTo(x + Math.cos(n + 2.35) * r, y + Math.sin(n + 2.35) * r); g.lineTo(x + Math.cos(n - 2.35) * r, y + Math.sin(n - 2.35) * r); g.closePath(); } g.fillStyle = 'rgba(28,20,12,.75)'; tri(k * .82); g.fill(); g.fillStyle = c; tri(k * .6); g.fill(); }
      if (b) { ln('rgba(28,20,12,.65)', k * .42); ln(col, k * .24); n = Math.atan2(e[1] - b[1], e[0] - b[0]); head(e[0], e[1], n, col); }
      if (v.how === 'home') { var x = e[0] + k * 1.6, y = e[1], q = k * .74, u; for (u = 0; u < 2; u++) { g.strokeStyle = u ? col : 'rgba(28,20,12,.65)'; g.lineWidth = k * (u ? .26 : .46); g.lineCap = 'round'; g.beginPath(); g.moveTo(x - q, y - k * .4); g.lineTo(x - q, y + k * .1); g.arc(x, y + k * .1, q, Math.PI, 0, true); g.lineTo(x + q, y - k * .9); g.stroke(); } head(x + q, y - k * 1.15, -Math.PI / 2, col); }
      if (v.how === 'pin') { for (n = 0; n < 2; n++) { g.fillStyle = 'rgba(28,20,12,.75)'; g.fillRect(e[0] + k * (1.1 + n * .55) - k * .06, e[1] - k * .96, k * .42, k * 1.42); g.fillStyle = '#FFFDF8'; g.fillRect(e[0] + k * (1.1 + n * .55), e[1] - k * .9, k * .30, k * 1.3); } }
      return id;
    }
    var PAW = W.Path2D && W.IND_NAGAR_STAND ? new W.Path2D(W.IND_NAGAR_STAND.HAND.match(/ d="([^"]+)"/)[1]) : null;
    function draw() {
      if (dead || w < 2) return; mode('source-over'); g.fillStyle = '#7c6a48'; g.fillRect(0, 0, w, h); var m = img('field'), i, R = []; if (m.ok) g.drawImage(m, ox, oy, IW * s, IH * s);
      if (view) {
        view.can.forEach(function (c) { quad(c[0], c[1]); g.fillStyle = 'rgba(255,236,160,.34)'; g.fill(); g.strokeStyle = '#FFF3C4'; g.lineWidth = Math.max(1.5, s * 5); g.stroke(); });
        if (view.sel) { quad(view.sel[0], view.sel[1], .1); g.strokeStyle = '#14161A'; g.lineWidth = Math.max(4, s * 15); g.stroke(); g.strokeStyle = '#FFC233'; g.lineWidth = Math.max(2.5, s * 9); g.stroke(); }
        if (view.hint) view.hint.forEach(function (c) { quad(c[0], c[1], .7); g.setLineDash([s * 26, s * 18]); g.strokeStyle = '#14161A'; g.lineWidth = Math.max(4, s * 14); g.stroke(); g.strokeStyle = '#FFFDF8'; g.lineWidth = Math.max(2, s * 8); g.stroke(); g.setLineDash([]); });
        if (view.hand) { quad(view.hand[0], view.hand[1], .1); g.fillStyle = 'rgba(255,194,51,.55)'; g.fill(); g.strokeStyle = '#14161A'; g.lineWidth = Math.max(5, s * 17); g.stroke(); g.strokeStyle = '#FFC233'; g.lineWidth = Math.max(3, s * 10); g.stroke(); }
      }
      for (i = 0; i < 9; i++) R.push([-3.0, i, function (i) { spr(full[i] ? 'store' : 'store0', sx(i), -2.9, 0, .92, 1); }]);
      Object.keys(U).forEach(function (n) { R.push([wy(U[n].y), n, function () { one(U[n]); }]); });
      R.sort(function (a, b) { return b[0] - a[0]; }).forEach(function (r) { r[2](r[1]); });
      P.forEach(function (p) { var u = p.l / p.m; if (u < 0) return; if (p.k) { var x = p.x + (p.tx - p.x) * u, y = p.y + (p.ty - p.y) * u, z = 2 + 9 * u * (1 - u), a = pj(x, y, z), b = pj(x + (p.tx - p.x) * .10, y + (p.ty - p.y) * .10, 2 + 9 * (u + .1) * (.9 - u)); g.strokeStyle = '#3a2412'; g.lineWidth = Math.max(1.4, s * 4); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } else glow(DUST, p.x, p.y, p.z, p.s * (1 + u), Math.sin(Math.PI * Math.min(1, u)) * .8); });
      if (view && view.pre) { Object.keys(view.pre.by).forEach(function (n) { path(view.pre.by[n], n); }); i = 0; Object.keys(view.pre.by).forEach(function (n) { var v = view.pre.by[n]; if (v.how !== 'grain') return; var k = near(v.p[v.p.length - 1][0], i++), p; if (k < 0) return; p = pj(sx(k), -2.9, .6); g.strokeStyle = 'rgba(28,20,12,.7)'; g.lineWidth = Math.max(4, s * 16); g.beginPath(); g.ellipse(p[0], p[1], s * 72, s * 62, 0, 0, 7); g.stroke(); g.strokeStyle = '#E8482C'; g.lineWidth = Math.max(2.5, s * 9); g.stroke(); }); }
      if (view && view.hand && PAW) { var hp = pj(wx(view.hand[0]), wy(view.hand[1]), 0), hz = W.innerWidth < 700 ? .72 : .9, hu = still ? 0 : .5 + .5 * Math.cos(t * 4.8); hz *= Math.min(2, W.devicePixelRatio || 1); g.save(); g.translate(hp[0] + hu * 8 * hz, hp[1] + hu * 11 * hz); g.scale(hz, hz); g.lineJoin = 'round'; g.fillStyle = '#fff'; g.strokeStyle = '#14161A'; g.lineWidth = 3; g.fill(PAW); g.stroke(PAW); g.restore(); }
      if (S.night > 0) { mode('multiply'); g.fillStyle = 'rgb(' + [255 - 175 * S.night, 255 - 165 * S.night, 255 - 105 * S.night].map(Math.round).join() + ')'; g.fillRect(0, 0, w, h); mode('lighter'); for (i = 0; i < 9; i++) if (full[i]) { glow(GOLD, sx(i), -3.9, .8, 2.7, .75 * S.night); glow(GOLD, sx(i), -3.9, .8, .8, S.night); } mode('source-over'); }
      if (S.dawn > 0) { mode('soft-light'); var y0 = g.createLinearGradient(0, 0, 0, h); y0.addColorStop(0, 'rgba(255,176,120,' + .75 * S.dawn + ')'); y0.addColorStop(1, 'rgba(255,214,160,' + .35 * S.dawn + ')'); g.fillStyle = y0; g.fillRect(0, 0, w, h); mode('source-over'); }
    }
    /* the store nearest to a lane that still has grain: the `n`th of them */
    function near(c, n) { var x = wx(c), L0 = full.map(function (f, i) { return [f ? Math.abs(sx(i) - x) : 1e9, i]; }).filter(function (q) { return q[0] < 1e8; }).sort(function (a, b) { return a[0] - b[0]; }); return L0[n || 0] ? L0[n || 0][1] : -1; }
    function dust(x, y, n) { if (still) return; for (var i = 0; i < n; i++) P.push({ x: wx(x) + (rnd() - .5) * 3.4, y: wy(y) + (rnd() - .5) * 2.4, z: .3, s: .9 + rnd() * .9, l: 0, m: .7 + rnd() * .5 }); }
    function step(dt) {
      t += dt; Object.keys(S).forEach(function (n) { var d = G[n] - S[n], m = .8 * dt; S[n] = Math.abs(d) < m ? G[n] : S[n] + Math.sign(d) * m; });
      Object.keys(U).forEach(function (n) { var u = U[n]; if (u.to) { var dx = u.to[0] - u.x, dy = u.to[1] - u.y, l = Math.sqrt(dx * dx + dy * dy), v = 5.5 * dt; if (l <= v) { u.x = u.to[0]; u.y = u.to[1]; u.to = null; u.run = 0; u.side = 0; } else { u.x += dx / l * v; u.y += dy / l * v; } } });
      if (Q.length) { clock += dt; Q.forEach(function (e) { if (e.done || clock < e.at) return; var u = U[e.n]; if (!e.on) { e.on = 1; if (u) { e.x0 = u.x; e.y0 = u.y; u.to = null; if (e.x != null) { u.run = 1; u.side = Math.abs(e.x - u.x) > .1 ? (e.x > u.x ? 1 : -1) : 0; if (e.back != null) u.back = e.back; if (u.k === 'R' || e.back) dust(u.x, u.y, 4); } } if (e.f) e.f(); } if (u && e.x != null) { var q = e.d ? Math.min(1, (clock - e.at) / e.d) : 1; u.x = e.x0 + (e.x - e.x0) * (e.line ? q : ez(q)); u.y = e.y0 + (e.y - e.y0) * (e.line ? q : ez(q)); if (e.fade) u.a = 1 - Math.max(0, q * 2 - 1); if (q >= 1) { u.run = 0; u.side = 0; } } if (clock >= e.at + e.d) { e.done = 1; if (e.gone && U[e.n]) delete U[e.n]; } }); if (Q.every(function (e) { return e.done; })) { Q = []; var f = over; over = null; if (f) f(); } }
      P.forEach(function (p) { p.l += dt; if (p.k && p.l >= p.m && !p.hit) { p.hit = 1; P.push({ x: p.tx, y: p.ty, z: .2, s: .5, l: 0, m: .6 }); } }); P = P.filter(function (p) { return p.l < p.m; });
    }
    function loop(n) { if (dead) return; raf = W.requestAnimationFrame(loop); if (n - last < 24) return; step(Math.min(.05, (n - last) / 1000 || 0)); last = n; draw(); }
    /* the whole field, the next rafts and the stores are on the page, whatever its shape, and the painting fills the rest */
    function size() { var r = cv.getBoundingClientRect(), d = Math.min(2, W.devicePixelRatio || 1); if (r.width < 2) return; w = cv.width = Math.round(r.width * d); h = cv.height = Math.round(r.height * d); s = Math.max(Math.min(w / 1160, h / 1330), w / IW, h / IH); ox = Math.max(w - IW * s, Math.min(0, w / 2 - IW * s / 2)); oy = Math.max(h - IH * s, Math.min(0, h / 2 - IH * s * .528)); draw(); }
    function play(ev, f) { if (still) { ev.forEach(function (e) { var u = U[e.n]; if (e.f) e.f(); if (u && e.x != null) { u.x = e.x; u.y = e.y; } if (e.gone) delete U[e.n]; }); draw(); setTimeout(function () { if (!dead) f(); }, 30); return; } Q = ev; clock = 0; over = f; if (!ev.length) { over = null; f(); } }
    var ro = W.ResizeObserver ? new W.ResizeObserver(size) : null; if (ro) ro.observe(cv); else W.addEventListener('resize', size); size(); if (!still) raf = W.requestAnimationFrame(loop);
    return { draw: draw, play: play, units: U, dust: dust, near: near, get full() { return full; },
      set: function (o) { Object.assign(G, o); if (still) { Object.assign(S, G); draw(); } }, look: function (v) { view = v; if (still) draw(); },
      put: function (id, k, x, y, o) { var u = U[id]; if (!u) u = U[id] = Object.assign({ id: id, k: k, x: x, y: y, a: 1, o: String(id).length * 1.3 + x * 2 + y, side: 0, back: 0, run: 0 }, o || {}); else if (u.x !== x || u.y !== y) { if (still) { u.x = x; u.y = y; } else { u.to = [x, y]; u.run = 1; u.side = Math.abs(x - u.x) > .1 ? (x > u.x ? 1 : -1) : 0; } } return u; },
      drop: function (id) { delete U[id]; }, clear: function () { Object.keys(U).forEach(function (n) { delete U[n]; }); Q = []; P = []; over = null; },
      stores: function (n, c) { var i; if (c != null) { i = near(c); if (i >= 0) full[i] = 0; return i; } var have = full.filter(Boolean).length; for (i = 0; i < 9 && have < n; i++) if (!full[i]) { full[i] = 1; have++; } for (i = 8; i >= 0 && have > n; i--) if (full[i]) { full[i] = 0; have--; } return -1; }, keep: function (f) { full = f.slice(); },
      arrows: function (c, r, x, y) { if (still) return; for (var i = 0; i < 12; i++) P.push({ k: 1, x: wx(c) + (rnd() - .5) * 3, y: wy(r) + 1, tx: wx(x) + (rnd() - .5) * 4, ty: wy(y) - 2 - rnd(), l: -rnd() * .25, m: .55 }); },
      spot: function (c, r) { var b = cv.getBoundingClientRect(), d = w / b.width, p = tl(c, r); return [b.left + p[0] / d, b.top + p[1] / d]; },
      /* the field nearest to a finger, and how far off it is in fields; `up` reads a finger on somebody's body as well as on their feet */
      at: function (e, list, up) { var b = cv.getBoundingClientRect(), d = w / b.width, x = (e.clientX - b.left) * d, y = (e.clientY - b.top) * d, o = null, bd = 9; list.forEach(function (c) { [0].concat(up ? [2.2] : []).forEach(function (z) { var p = pj(wx(c[0]), wy(c[1]), z), k = CAM.f * IW * s * 5 / p[2], q = Math.sqrt(Math.pow((p[0] - x) / k, 2) + Math.pow((p[1] - y) / (k * .8), 2)); if (q < bd) { bd = q; o = c; } }); }); return o ? { c: o, d: bd } : null; },
      destroy: function () { dead = true; W.cancelAnimationFrame(raf); if (ro) ro.disconnect(); else W.removeEventListener('resize', size); } };
  }

  var BACK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', ORDER = ['king', 'e1', 'e2', 'bow'];
  /* o: { still, sfx, easy, D, say, out } → done(stores of 9). D is the words: data-nagar.js STANDS[3] */
  function Stand(host, o, done) {
    var D = o.D, T = W.IND_NAGAR_TOWN, still = o.still, days = o.easy ? 2 : 3, q = L.start(0, 9), at = [], sel = 'king', phase = 'plan', hist = [], morning = null, shutAll = 0, dead = false, timers = [], ask = null, hint = null, told = '', give = null, tall = [], idle = 0, bd;
    host.innerHTML = '<div class="ng-st ng-st4 ng-st3"><div class="ng-rain ng-field"><canvas tabindex="0" role="application"></canvas><button class="ng-ib ng-out" data-s="out" aria-label="Leave the stand">' + BACK + '</button></div><div class="ng-side ng-stside"><h2 class="ng-nm">' + D.name + '</h2><div class="ng-watch"></div><p class="ng-say" aria-live="polite"></p><p class="ng-if"></p><div class="ng-beasts"></div><div class="ng-do"><button class="ng-b" data-s="ask" data-k="ask">Ask Chanakya</button><button class="ng-b" data-s="undo" data-k="undo">Take it back</button><button class="ng-go" data-s="go" data-k="go"></button></div></div></div>';
    var $ = function (c) { return host.querySelector(c); }, cv = $('canvas'); cv.setAttribute('aria-label', D.aria);
    function sfx(k) { o.sfx(k); } function wait(ms) { return new Promise(function (r) { timers.push(setTimeout(r, still ? 40 : ms)); }); }
    function say(x, quiet) { told = x; $('.ng-say').textContent = x; if (o.say && !quiet) o.say(x); }
    /* the field as it would be with everybody where the child has put them */
    function now() { return L.place(q, at); }
    function mine(id) { for (var i = 0; i < q.mine.length; i++) if (q.mine[i].id === id) return i; return -1; }
    function can(id) { var i = mine(id); return i < 0 ? [] : L.reach(now(), now().mine[i], q.mine[i]); }
    function moved() { return at.some(function (p, i) { return p[0] !== q.mine[i].x || p[1] !== q.mine[i].y; }); }
    function lay() {
      q.mine.forEach(function (a, i) { bd.put(a.id, a.k, at[i][0], at[i][1], a.k === 'E' ? { nx: .35 } : null); }); q.foes.forEach(function (f) { bd.put(f.id, f.k, f.x, f.y); });
      q.come.forEach(function (c, i) { var n = c[0] - q.turn, id = q.day * 20 + i; if (n > 0 && n < 3) bd.put(id, c[2], c[1], -1 - n * 1.12); });
    }
    function look() { if (phase !== 'plan') { bd.look(null); return; } var i = mine(sel); bd.look({ can: can(sel).filter(function (c) { return c[0] !== at[i][0] || c[1] !== at[i][1]; }), sel: at[i], pre: preview(now()), hint: hint, hand: hand() }); }
    /* the old counsellor's plan, shown one elephant at a time: whose turn it is to move, and where to */
    function hand() { var i = mine(sel); return hint && phase === 'plan' && i >= 0 && (at[i][0] !== hint[i][0] || at[i][1] !== hint[i][1]) && can(sel).some(function (c) { return c[0] === hint[i][0] && c[1] === hint[i][1]; }) ? hint[i] : null; }
    function lead() { if (!hint || hand()) return; var was = sel; for (var i = 0; i < q.mine.length; i++) { sel = q.mine[i].id; if (hand()) return; } sel = was; if (hint.every(function (p, j) { return p[0] === at[j][0] && p[1] === at[j][1]; })) hint = null; }
    /* nobody has touched the field for a while: Chanakya shows them, without being asked */
    function rest() { clearTimeout(idle); if (phase === 'plan' && !hint && !dead) idle = setTimeout(function () { if (!dead && phase === 'plan' && !hint && !moved()) advise(1); }, 15000); }
    function count(n, L0) { return L0[n === 1 ? 0 : 1].replace('{n}', n); }
    function sum(v) { var a = []; if (v.home) a.push(count(v.home, D.did.home)); if (v.grain) a.push(count(v.grain, D.did.grain)); if (v.shut) a.push(D.did.shut); return a.join(' '); }
    function panel() {
      rest(); var on = phase === 'plan', foc = document.activeElement && host.contains(document.activeElement) ? document.activeElement.getAttribute('data-k') : null, v = on ? preview(now()) : null, end = phase === 'end' || phase === 'talk' || phase === 'dawn';
      $('.ng-watch').innerHTML = '<p class="ng-lampn"><b>' + q.full + '</b> of 9 stores full</p><ol>' + [0, 1, 2].slice(0, days).map(function (i) { return '<li class="' + (end || i < q.day || i === q.day && phase !== 'plan' && phase !== 'run' ? 'was' : i === q.day ? 'on' : '') + '"><b>Day ' + (i + 1) + '</b><span>' + (i === q.day && (on || phase === 'run') ? 'Move ' + Math.min(q.t, q.turn + 1) + ' of ' + q.t : end || i <= q.day ? 'Done' : L.DAYS[i].come.length + ' coming') + '</span></li>'; }).join('') + '</ol>';
      $('.ng-if').hidden = !on && phase !== 'run'; $('.ng-if').style.visibility = on ? '' : 'hidden'; if (on) $('.ng-if').innerHTML = '<span><b>If you go now:</b> ' + (sum(v) || D.did.quiet) + '</span>'; $('.ng-if').className = 'ng-if' + (on && (v.grain || v.shut) ? ' bad' : '');
      $('.ng-beasts').hidden = !on && phase !== 'run'; $('.ng-beasts').innerHTML = ORDER.filter(function (a) { return mine(a) >= 0; }).map(function (a) { var i = mine(a), go = at[i][0] !== q.mine[i].x || at[i][1] !== q.mine[i].y; return '<button class="ng-beast" data-k="b' + a + '" data-a="' + a + '" aria-pressed="' + (on && sel === a) + '"' + (on ? '' : ' disabled') + '><img src="' + T.path + 'n3/t-' + a + '.webp" alt=""><span><b>' + D.who[a] + '</b><small>' + q.mine[i].m + (q.mine[i].m === 1 ? ' field' : ' fields') + '</small><small class="at">' + (go ? 'Moving' : 'Here') + '</small></span></button>'; }).join('');
      var a = $('[data-s="ask"]'), b = $('[data-s="undo"]'), c = $('[data-s="go"]'), dn = phase === 'night'; a.hidden = !on && phase !== 'run'; a.disabled = !!hint || !on; b.hidden = !on && !dn && phase !== 'run'; b.disabled = !dn && (!on || !moved() && !hist.length); b.innerHTML = dn ? 'This day again' : 'Take it back';
      c.disabled = phase === 'run' || phase === 'dawn'; c.innerHTML = on ? 'Go<small>' + (v.grain ? count(v.grain, ['One store will be emptied', '{n} stores will be emptied']) : D.now) + '</small>' : dn ? (q.day + 1 < days ? 'Day ' + (q.day + 2) : 'Ask him to talk') : phase === 'offer' ? 'Ask him to talk' : phase === 'talk' ? 'Sit down with him' : phase === 'end' ? 'See the morning' : 'Hold on…';
      if (phase === 'offer') { b.hidden = false; b.disabled = false; b.innerHTML = 'One more day'; }
      /* on an upright phone the panel only ever grows, so the field does not jump about between one page and the next */
      var sd = $('.ng-stside'), up = W.innerHeight > W.innerWidth; if (up !== tall[0] || W.innerWidth !== tall[1]) tall = [up, W.innerWidth, 0]; sd.style.minHeight = ''; if (up) { tall[2] = Math.min(W.innerHeight * .5, Math.max(tall[2], sd.offsetHeight)); sd.style.minHeight = tall[2] + 'px'; }
      if (foc) { var f = host.querySelector('[data-k="' + foc + '"]'); if (f && !f.disabled && !f.hidden) f.focus({ preventScroll: true }); }
    }
    function fresh() { at = q.mine.map(function (a) { return [a.x, a.y]; }); hint = null; if (mine(sel) < 0) sel = 'king'; }
    function day(n, full) { q = L.start(n, full); hist = []; morning = { full: q.full, f: bd.full.slice(), shut: shutAll }; bd.clear(); fresh(); phase = 'plan'; bd.set({ night: 0 }); lay(); if (!n) { hint = L.best(q, 12).first; lead(); } look(); say(D.day[n]); panel(); }
    function to(c) { var i = mine(sel); if (phase !== 'plan' || i < 0) return false; if (!can(sel).some(function (z) { return z[0] === c[0] && z[1] === c[1]; })) return false; if (at[i][0] === c[0] && at[i][1] === c[1]) return true; at[i] = [c[0], c[1]]; sfx('sab-road'); if (hint) { if (c[0] === hint[i][0] && c[1] === hint[i][1]) { lead(); if (!hint) say(D.ready); } else hint = null; } lay(); look(); panel(); return true; }
    function pick(a) { if (phase !== 'plan' || mine(a) < 0) return; sel = a; sfx('tap'); look(); panel(); }
    /* the turn goes by, one company after another, nearest the grain first */
    function go() {
      var z = now(), r = L.go(z), v = preview(z), ev = [], n = 0, T0 = {}, end = 0, lost = 0; hist.push({ q: q, f: bd.full.slice() }); phase = 'run'; bd.look(null); panel(); sfx('sab-turn');
      function add(id, x, y, d, m) { var a0 = T0[id] == null ? (T0[id] = .15 + .30 * n++) : T0[id]; ev.push(Object.assign({ n: id, x: x, y: y, at: a0, d: d }, m || {})); T0[id] = a0 + d; end = Math.max(end, T0[id]); return a0; }
      r.log.forEach(function (e, i) {
        if (e.a) { var nx = r.log[i + 1], f = nx && nx.f, t0 = f != null && T0[f] != null ? T0[f] : .15 + .30 * n; ev.push({ n: e.a, x: e.x, y: e.y, at: t0, d: .5 }); end = Math.max(end, t0 + .5); return; }
        var u = z.foes.filter(function (f) { return f.id === e.f; })[0], sp = u && u.k === 'S';
        if (e.how === 'home') { var t1 = add(e.f, null, null, .35, { f: function () { sfx('sab-build'); bd.units[e.f] && (bd.units[e.f].back = 1); bd.dust(e.x, e.y, 6); } }); add(e.f, e.x, -1, (e.y + 1) * (sp ? .30 : .17) + .1, { back: 1, line: 1 }); add(e.f, e.x, -3.6, 1.1, { back: 1, fade: 1, gone: 1, line: 1 }); return t1; }
        if (e.how === 'pin') { var b = z.mine.filter(function (a) { return a.k === 'A'; })[0]; add(e.f, null, null, .8, { f: function () { bd.arrows(b.x, b.y, e.x, e.y); } }); return; }
        if (e.how === 'shut') { add(e.f, null, null, .3, { f: function () { sfx('sab-no'); bd.dust(e.x, e.y, 9); } }); return; }
        if (e.how === 'wait') { add(e.f, null, null, .2); return; }
        if (e.how === 'dusk') { add(e.f, e.x, -1, (e.y + 1) * .2 + .1, { back: 1, line: 1 }); add(e.f, e.x, -3.6, 1.0, { back: 1, fade: 1, gone: 1, line: 1 }); return; }
        if (e.how === 'grain') { add(e.f, e.x, 4.85, sp ? .5 : .3, { f: null }); add(e.f, e.x, 6.6, .7, { fade: 1, gone: 1, line: 1, f: function () { lost++; bd.stores(0, e.x); sfx('sab-no'); } }); return; }
        add(e.f, e.x, e.y, e.how === 'walk' ? .62 : e.how === 'rush' ? .30 : .34, null);
      });
      r.foes.forEach(function (f) { if (z.foes.every(function (g) { return g.id !== f.id; })) ev.push({ n: f.id, x: f.x, y: f.y, at: Math.max(.2, end - .6), d: .6 }); });
      bd.play(ev, function () { if (dead) return; shutAll += v.shut; q = r; fresh(); var x = sum(v), p = v.push.length ? D.did.push + ' ' : ''; if (L.done(q)) return dusk(x); phase = 'plan'; lay(); look(); say(x ? p + x + (v.shut ? ' ' + D.road : '') : p + (Object.keys(v.by).some(function (k) { return v.by[k].how === 'pin'; }) ? D.did.pin : D.did.quiet)); panel(); });
    }
    function dusk(x) {
      phase = 'night'; bd.set({ night: 1 }); var last = q.day + 1 >= days, early = !o.easy && q.day === 1 && q.full > 6 && !shutAll; if (early) phase = 'offer'; sfx('sab-wake');
      say((x ? x + ' ' : '') + D.night[q.day].replace('{n}', q.full) + (early ? ' ' + D.offer : last ? '' : ' ' + D.road)); panel(); $('[data-s="go"]').focus({ preventScroll: true });
    }
    function dawn() {
      phase = 'dawn'; bd.look(null); bd.set({ night: 0, dawn: 1 }); bd.clear(); L.start(q.day, 9).mine.forEach(function (a) { bd.put(a.id, a.k, a.id === 'king' ? 2 : a.x, a.id === 'king' ? 3 : 4, a.k === 'E' ? { nx: .35 } : null); }); [0, 1, 3, 4].forEach(function (c, i) { bd.put(900 + i, i % 3 ? 'S' : 'R', c, 0); }); say(D.dawn); panel(); sfx('sab-peace');
      wait(900).then(function () { if (dead) return; bd.play([{ n: 'king', x: 2, y: 1.6, at: 0, d: 2.6, line: 1 }], function () { if (dead) return; phase = 'talk'; panel(); $('[data-s="go"]').focus({ preventScroll: true }); }); });
    }
    /* the table: what to give, what to ask for. A miss says why, and holds */
    function table() {
      var B = D.table, two = !!give, e = ask; if (!e) { e = document.createElement('div'); e.className = 'ng-ov'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); host.appendChild(e); ask = e; } var K = two ? B.ask : B.give; e.setAttribute('aria-label', two ? B.q2 : B.q);
      e.innerHTML = '<div class="ng-card"><img class="ng-cp cv" src="' + T.path + 'n3/table.webp" alt=""><div class="ng-cb"><h2>' + (two ? B.q2 : B.q) + '</h2><p class="ng-tp" aria-live="polite">' + (two ? B.p2 : B.p) + '</p><div class="ng-ops">' + Object.keys(K).map(function (k) { return '<button class="ng-o" data-t="' + k + '"><span>' + K[k][0] + '</span><span class="ng-sub">' + K[k][1] + '</span></button>'; }).join('') + '</div></div></div>'; e.querySelector('button').focus({ preventScroll: true }); if (o.say) o.say((two ? B.q2 : B.q) + '. ' + (two ? B.p2 : B.p));
    }
    function chose(k, b) {
      var B = D.table, two = !!give, no = (two ? B.no2 : B.no)[k]; if (k === 'ok') { host.removeChild(ask); ask = null; return finish(); }
      if (no) { b.disabled = true; sfx('sab-no'); ask.querySelector('.ng-tp').textContent = no; if (o.say) o.say(no); ask.querySelector('.ng-o:not([disabled])').focus({ preventScroll: true }); return; }
      if (!two) { give = k; sfx('sab-build'); return table(); }
      sfx('unlock'); ask.querySelector('.ng-cb').innerHTML = '<h2>They shake hands on it</h2><p>' + B.yes + '</p><p>' + B.old + '</p><p class="sm">Source: ' + B.src + '</p><button class="ng-go" data-t="ok">Stand up from the table</button>'; ask.querySelector('.ng-go').focus({ preventScroll: true });
    }
    function finish() { phase = 'end'; var c = !shutAll && q.full < 9; if (c) { q.full++; bd.stores(q.full); } say((q.full === 9 && !shutAll ? D.end[0] : q.full > 4 ? D.end[1].replace('{n}', q.full) : D.end[2]) + (c ? ' ' + D.cart : '')); sfx(q.full > 4 ? 'win' : 'finish'); panel(); bd.draw(); $('[data-s="go"]').focus({ preventScroll: true }); }
    function undo() { if (phase === 'plan' && moved()) { fresh(); sfx('tap'); lay(); look(); panel(); return; } if (phase !== 'plan' || !hist.length) return; var x = hist.pop(); shutAll -= q.shut - x.q.shut; q = x.q; bd.clear(); bd.keep(x.f); fresh(); sfx('tap'); lay(); look(); say(D.day[q.day], 1); panel(); }
    function again() { shutAll = morning.shut; bd.keep(morning.f); day(q.day, morning.full); }
    function advise(own) { var b = L.best(q, 12), same; if (!b.first) return; same = b.first.every(function (p, i) { return p[0] === at[i][0] && p[1] === at[i][1]; }); hint = same ? null : b.first; lead(); if (own !== 1) sfx('tap'); if (!same || own !== 1) say(same ? D.none : D.hint); look(); panel(); }
    function click(e) {
      var b = e.target.closest && e.target.closest('button'); if (!b || b.disabled) return; if (ask) { if (b.hasAttribute('data-t')) chose(b.getAttribute('data-t'), b); return; }
      var a = b.getAttribute('data-a'), s = b.getAttribute('data-s'); if (a) return pick(a);
      if (s === 'out') { if (o.out) o.out(); } else if (s === 'ask') advise(); else if (s === 'undo') { if (phase === 'offer') day(q.day + 1, q.full); else if (phase === 'night') again(); else undo(); }
      else if (s === 'go') { if (phase === 'plan') go(); else if (phase === 'offer') dawn(); else if (phase === 'night') { if (q.day + 1 < days) day(q.day + 1, q.full); else dawn(); } else if (phase === 'talk') table(); else if (phase === 'end') done(q.full, q); }
    }
    function tap(e) {
      if (phase !== 'plan' || e.button > 0) return; var c = can(sel), i = mine(sel), own = at.map(function (p, j) { return [p[0], p[1], j]; }), a = bd.at(e, own, 1), f = bd.at(e, c.filter(function (z) { return z[0] !== at[i][0] || z[1] !== at[i][1]; }));
      if (a && a.d < .55 && !(f && f.d < a.d)) return pick(q.mine[a.c[2]].id); if (f && f.d < .8) { to(f.c); return; } if (a && a.d < .8) pick(q.mine[a.c[2]].id);
    }
    host.addEventListener('click', click); cv.addEventListener('pointerup', tap); bd = board(cv, T.img, still); day(0, 9);
    return { get q() { return q; }, get at() { return at; }, get phase() { return phase; }, get sel() { return sel; }, get said() { return told; }, get ask() { return ask; }, get hint() { return hint; }, get shut() { return shutAll; }, board: bd, out: o.out, to: to, pick: pick, day: day, now: now,
      set: function (f) { f(q); panel(); }, jump: function (p) { phase = p; if (p === 'dawn') dawn(); else if (p === 'night') dusk(''); else panel(); },
      key: function (e) {
        var i = '1234'.indexOf(e.key), v = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key], b;
        if (ask) { b = i >= 0 && ask.querySelectorAll('.ng-o')[i]; if (b) { if (!b.disabled) b.click(); return true; } return false; }
        if (i >= 0) { pick(ORDER[i]); return true; } if (v) { if (phase === 'plan') { i = mine(sel); to([at[i][0] + v[0], at[i][1] + v[1]]); } return true; }
        b = { h: 'ask', u: 'undo', n: 'go' }[String(e.key).toLowerCase()]; if (b) { b = $('[data-s="' + b + '"]'); if (!b.disabled && !b.hidden) b.click(); return true; } return false;
      }, get hand() { return hand(); }, destroy: function () { dead = true; clearTimeout(idle); timers.forEach(clearTimeout); bd.destroy(); host.removeEventListener('click', click); } };
  }
  W.IND_NAGAR_STAND3 = { make: Stand, preview: preview, CAM: CAM };
})(window);
