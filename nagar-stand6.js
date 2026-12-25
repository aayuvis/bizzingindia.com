/* Sabhyata, age six: Khusrau's song (docs/35). Night over the flat roofs of Delhi, seven by seven, and a mist that creeps to every
   roof beside it. The child sends singers up: a roof that sings is safe, and a mist with nowhere left to go lifts. The rules are
   nagar-song.js; this draws them. On every roof with a lamp is written how many beats it has left, and the number changes as the
   singers go up; the roofs the mist will take next are already paling. Nothing is random.
   The mist is Vismriti, the Forgetting, and nobody. Khusrau is seen from behind, sings once, and no line is put in his mouth.
   The words are in data-nagar.js, STANDS[6]. */
(function (W) {
  'use strict';
  var R = W.IND_NAGAR_SONG, PW = 1224, PH = 1512, U = 36, CW = 4 * U, CH = 3.2 * U, LX = .95 * U, LY = -.90 * U;
  function cl(v) { return Math.max(0, Math.min(1, v)); }

  /* the roofs. Everything has its place in the plate's own pixels: roof i stands at (cx(i), cy(i)) from the middle */
  function board(cv, load, still, moved) {
    var g = cv.getContext('2d'), A = W.IND_NAGAR_ART.k6, w = 0, h = 0, s = 1, ox = 0, oy = 0, t = 0, last = 0, raf = 0, dead = false, dpr = 1, rnd = Math.random, P = [], C = [], V = null, plate = 1, bars = [], glad = 0;
    function cx(i) { return (i % 7 - 3) * CW; } function cy(i) { return ((i / 7 | 0) - 3) * CH; }
    for (var i = 0; i < 49; i++) C.push({ fog: 0, to: 0, next: 0, sing: 0, up: 0, lamp: 0, s: i * 1.7 % 6.28 });
    function soft(a, b) { var c = document.createElement('canvas'), x, r; c.width = c.height = 96; x = c.getContext('2d'); r = x.createRadialGradient(48, 48, 0, 48, 48, 48); r.addColorStop(0, a); r.addColorStop(.45, b); r.addColorStop(1, b.replace(/[\d.]+\)$/, '0)')); x.fillStyle = r; x.fillRect(0, 0, 96, 96); return c; }
    /* a torn piece of mist: soft lumps, lit from above and grey below, with arms that reach out past the roof it sits on */
    function cloud(seed) {
      var c = document.createElement('canvas'), x, q = seed, i, j; function z() { q = q * 16807 % 2147483647; return q / 2147483647; } c.width = 300; c.height = 250; x = c.getContext('2d');
      function lump(X, Y, r, v, a) { var k = x.createRadialGradient(X, Y, 0, X, Y, r); k.addColorStop(0, 'rgba(' + v + ',' + (v - 4) + ',' + Math.min(255, v + 20) + ',' + a + ')'); k.addColorStop(.55, 'rgba(' + (v - 6) + ',' + (v - 10) + ',' + Math.min(255, v + 18) + ',' + a * .55 + ')'); k.addColorStop(1, 'rgba(' + (v - 20) + ',' + (v - 12) + ',' + (v + 8) + ',0)'); x.fillStyle = k; x.fillRect(X - r, Y - r, r * 2, r * 2); }
      for (i = 0; i < 16; i++) lump(150 + (z() - .5) * 130, 140 + (z() - .5) * 70, 34 + z() * 22, 118 + z() * 20 | 0, .34);
      for (i = 0; i < 9; i++) { var a = z() * 6.283, X = 150, Y = 128, turn = (z() - .5) * .5; for (j = 0; j < 9; j++) { X += Math.cos(a) * 12; Y += Math.sin(a) * 8.5; a += turn; lump(X, Y, 25 - j * 2, 176 + z() * 44 | 0, .30 - j * .018); } }
      for (i = 0; i < 20; i++) { var b = z() * 6.283, d = Math.sqrt(z()); lump(150 + Math.cos(b) * d * 66, 112 + Math.sin(b) * d * 42, 13 + z() * 17, 214 + z() * 26 | 0, .30); } return c;
    }
    var CL = [cloud(11), cloud(707), cloud(4021), cloud(90001)], GOLD = soft('rgba(255,226,140,1)', 'rgba(255,176,60,.34)'), FIRE = soft('rgba(255,236,170,1)', 'rgba(255,140,40,.34)'), DARK = soft('rgba(8,10,24,.60)', 'rgba(8,10,24,.34)'), HAZE = soft('rgba(44,40,84,.96)', 'rgba(48,44,92,.80)');
    function img(n) { var m = load('n6/' + n); if (still && !m.ok && !m.ng) { m.ng = 1; m.addEventListener('load', function () { setTimeout(draw, 0); }); } return m; }
    function X(v) { return ox + v * s; } function Y(v) { return oy + v * s; }
    function mode(m) { g.globalCompositeOperation = m; }
    function blob(c, x, y, r, a, flat) { if (a <= 0) return; g.globalAlpha = cl(a); g.drawImage(c, X(x) - r * s, Y(y) - r * s * (flat || 1), r * 2 * s, r * 2 * s * (flat || 1)); g.globalAlpha = 1; }
    function spr(n, x, y, k, a, lift) { var c = A.people.c[n], m = img('people'); if (!m.ok || a <= 0) return; var z = A.people.k * k * s; g.globalAlpha = cl(a); g.drawImage(m, c[0], c[1], c[2], c[3], X(x) - c[4] * z, Y(y) - c[5] * z - (lift || 0) * s, c[2] * z, c[3] * z); g.globalAlpha = 1; }
    function flame(x, y, k, n) { var f = still ? 0 : Math.sin(t * 9 + n * 2) * .10 + Math.sin(t * 23 + n) * .06; k *= s; [['#FF8A1E', 1, 1], ['#FFD65A', .66, .72], ['#FFFBE6', .34, .44]].forEach(function (c) { var a = k * .62 * c[1], b = k * (2.3 + f) * c[2], y0 = Y(y) + k * .16, x0 = X(x), top = x0 + f * k * .8; g.fillStyle = c[0]; g.beginPath(); g.moveTo(top, y0 - b); g.bezierCurveTo(x0 + a * .5, y0 - b * .6, x0 + a * 1.25, y0 - b * .3, x0, y0); g.bezierCurveTo(x0 - a * 1.25, y0 - b * .3, x0 - a * .5, y0 - b * .6, top, y0 - b); g.fill(); }); }
    /* the mist over one roof: `a` how thick. It leans a little, and never sits still */
    function mist(i, a) { if (a <= .01) return; var x = cx(i), y = cy(i), c = C[i], k; blob(HAZE, x, y + 4, 104, a, .86); for (k = 0; k < 3; k++) { var q = still ? 0 : Math.sin(t * (.5 + k * .17) + c.s + k * 2) * 9, u = CL[(i + k) % 4], W0 = (216 + k * 26) * s, H0 = (190 + k * 14) * s; g.globalAlpha = cl(a * (.96 - k * .22)); g.drawImage(u, X(x + q * 1.5) - W0 / 2, Y(y - 4 - k * 11 + q * .4) - H0 / 2, W0, H0); } g.globalAlpha = 1; }
    function note(x, y, k, a) { g.globalAlpha = cl(a); g.fillStyle = '#FFE08A'; g.strokeStyle = '#FFE08A'; g.lineWidth = 3.2 * k * s; g.beginPath(); g.ellipse(X(x), Y(y), 6.4 * k * s, 4.8 * k * s, -.4, 0, 6.3); g.fill(); g.beginPath(); g.moveTo(X(x) + 5.4 * k * s, Y(y) - k * s); g.lineTo(X(x) + 5.4 * k * s, Y(y) - 24 * k * s); g.lineTo(X(x) + 14 * k * s, Y(y) - 19 * k * s); g.stroke(); g.globalAlpha = 1; }
    /* the number on a lamp: beats until the mist is there, or a tick when it never will be */
    function badge(x, y, n, kind) {
      var r = Math.max(10.5 * dpr, s * 25), a = Math.max(r * 1.12, X(x)), b = Y(y); g.lineCap = g.lineJoin = 'round'; g.fillStyle = kind === 'ok' ? '#FFC233' : kind === 'moon' ? '#5B6BD8' : n < 2 ? '#FF8A5C' : '#14161A'; g.strokeStyle = kind === 'ok' || n < 2 && kind !== 'moon' ? '#14161A' : '#fff'; g.lineWidth = r * .16; g.beginPath(); g.arc(a, b, r, 0, 6.3); g.fill(); g.stroke();
      if (kind === 'ok') { g.lineWidth = r * .24; g.beginPath(); g.moveTo(a - r * .42, b + r * .04); g.lineTo(a - r * .10, b + r * .36); g.lineTo(a + r * .46, b - r * .34); g.stroke(); return; }
      g.fillStyle = n < 2 && kind !== 'moon' ? '#14161A' : '#fff'; g.font = '800 ' + (r * 1.28).toFixed(1) + 'px "Hanken Grotesk",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), a, b + r * .06);
    }
    function draw() {
      if (dead || w < 2) return; mode('source-over'); g.fillStyle = '#0b0d1c'; g.fillRect(0, 0, w, h); var m = img('d' + plate), i, c, k; if (m.ok) g.drawImage(m, X(-PW / 2), Y(-PH / 2), PW * s, PH * s); if (!V) return;
      /* warm light first, under everybody */
      mode('lighter'); for (i = 0; i < 49; i++) { c = C[i]; if (c.sing > .02) blob(GOLD, cx(i), cy(i), 104, c.sing * (.40 + (still ? 0 : Math.sin(t * 2.4 + c.s) * .05)), .82); if (c.lamp > .02) blob(FIRE, cx(i) + LX, cy(i) + LY + 6, 88, c.lamp * .62, .86); } mode('source-over');
      /* the fence: singing roofs that touch, even at a corner, are one song */
      g.lineCap = 'round'; for (i = 0; i < 49; i++) if (C[i].sing > .5) [1, 6, 7, 8].forEach(function (d) { var j = i + d; if (j > 48 || C[j].sing < .5 || Math.abs(j % 7 - i % 7) > 1) return; var a = [cx(i), cy(i) + 14], b = [cx(j), cy(j) + 14], n = 5, z; for (z = 1; z < n; z++) { var u = (z + (still ? 0 : (t * .9) % 1)) / n; if (u >= 1) continue; g.globalAlpha = .95; g.fillStyle = '#FFD15A'; g.beginPath(); g.arc(X(a[0] + (b[0] - a[0]) * u), Y(a[1] + (b[1] - a[1]) * u), Math.max(1.8 * dpr, 5.2 * s), 0, 6.3); g.fill(); } }); g.globalAlpha = 1;
      for (i = 0; i < 49; i++) {
        c = C[i]; if (c.up > .01) { mode('lighter'); blob(GOLD, cx(i), cy(i) - 30, 90, c.up * .5); mode('source-over'); }
        if (c.sing > .01) { k = still ? 0 : Math.abs(Math.sin(t * 3.1 + c.s)) * 4; blob(DARK, cx(i) + 4, cy(i) + 18, 60, c.sing * .8, .6); spr(V.big === i ? 3 : i % 3, cx(i), cy(i) + (V.big === i ? 14 : 4), (V.big === i ? 1.12 : 1.30) * (.9 + .1 * c.sing), c.sing, k * (V.big === i ? .6 : 1)); }
        if (c.lamp > .02) { g.globalAlpha = cl(c.lamp); flame(cx(i) + LX, cy(i) + LY, 15, i); g.globalAlpha = 1; }
        if (c.next > .01) { k = still ? .75 : .62 + Math.sin(t * 2.2 + c.s) * .18; mist(i, c.next * k * .55); g.strokeStyle = 'rgba(232,238,255,' + (c.next * k).toFixed(2) + ')'; g.lineWidth = Math.max(1.6 * dpr, 4 * s); g.setLineDash([12 * s, 12 * s]); g.lineDashOffset = still ? 0 : -t * 14 * s; g.strokeRect(X(cx(i) - 58), Y(cy(i) - 52), 116 * s, 92 * s); g.setLineDash([]); }
      }
      for (i = 0; i < 49; i++) mist(i, C[i].fog);
      V.sleep.forEach(function (z) { mist(z[0], .50 + (still ? 0 : Math.sin(t * 1.1) * .08)); });
      P.forEach(function (p) { var a = Math.min(1, p.l / p.m * 1.6) * Math.min(1, (p.m - p.l) * 6); if (p.k === 1) note(p.x, p.y, p.s, a); else { mode(p.k === 2 ? 'lighter' : 'source-over'); blob(p.k === 2 ? GOLD : CL[p.n], p.x, p.y, p.s * (p.k === 2 ? 1 : 1.6 - p.l / p.m * .6), a * (p.k === 2 ? .9 : .6)); mode('source-over'); } });
      if (V.show) { V.lamps.forEach(function (z) { badge(cx(z[0]) - 44, cy(z[0]) - 36, z[1], z[1] == null ? 'ok' : ''); }); V.sleep.forEach(function (z) { badge(cx(z[0]), cy(z[0]) - 4, z[1], 'moon'); }); }
    }
    function tick(n) { if (dead) return; var d = Math.min(.05, (n - (last || n)) / 1000); last = n; t += d; C.forEach(function (c, i) { ['fog', 'next', 'sing', 'lamp'].forEach(function (k) { var a = c[k + 'To'] || 0, v = k === 'fog' ? 2.0 : 5; c[k] += Math.max(-d * v, Math.min(d * v, a - c[k])); }); c.up = Math.max(0, c.up - d * 1.1); if (c.sing > .8 && rnd() < d * .55) puff(i, 1, 1); }); P = P.filter(function (p) { p.l -= d; p.x += p.vx * d; p.y += p.vy * d; return p.l > 0; }); draw(); raf = W.requestAnimationFrame(tick); }
    function puff(i, k, n) { if (still) return; for (; n > 0; n--) { var m = k === 1 ? 1.5 + rnd() * .8 : .9 + rnd() * .8; P.push({ x: cx(i) + (rnd() - .5) * (k === 1 ? 70 : 96), y: cy(i) + (rnd() - .5) * 40 - (k === 1 ? 46 : 0), vx: (rnd() - .5) * 26, vy: k === 1 ? -44 - rnd() * 24 : k === 2 ? -30 - rnd() * 60 : -52 - rnd() * 40, l: m, m: m, k: k, n: rnd() * 4 | 0, s: k === 1 ? .9 + rnd() * .6 : k === 2 ? 10 + rnd() * 14 : 46 + rnd() * 30 }); } }
    function settle() { if (still) { C.forEach(function (c) { ['fog', 'next', 'sing', 'lamp'].forEach(function (k) { c[k] = c[k + 'To'] || 0; }); c.up = 0; }); draw(); } }
    function size() {
      var r = cv.parentNode.getBoundingClientRect(); dpr = Math.min(2, W.devicePixelRatio || 1); w = cv.width = Math.max(2, Math.round(r.width * dpr)); h = cv.height = Math.max(2, Math.round(r.height * dpr)); cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
      var GW = 7 * CW + 16, GH = 7 * CH + 30, m = 62 * dpr; s = Math.min(w / GW, h / GH); ox = w / 2; oy = h / 2 + 5 * s;
      /* the way out stands in the corner: the first roof keeps clear of it, by going down when there is room, else to the side */
      if (ox - 3 * CW * s < m && oy - 3 * CH * s < m + 8 * dpr) { if (h - GH * s > m - 12 * dpr) oy = h - GH * s / 2 + 5 * s; else { s = Math.min((w - m + 26 * dpr) / GW, h / GH); ox = w - GW * s / 2; oy = h / 2 + 5 * s; } } draw(); if (moved) moved();
    }
    var ro = W.ResizeObserver ? new W.ResizeObserver(size) : null; if (ro) ro.observe(cv.parentNode); else W.addEventListener('resize', size); if (!still) raf = W.requestAnimationFrame(tick);
    return { size: size, settle: settle, puff: puff, draw: draw, glow: function (i) { C[i].up = 1; },
      night: function (n) { plate = n; C.forEach(function (c) { c.fog = c.next = c.sing = 0; }); P = []; },
      see: function (v) { V = v; v.g.forEach(function (k, i) { var c = C[i]; c.fogTo = k === 1 ? 1 : 0; c.singTo = k === 2 ? 1 : 0; c.lampTo = k === 4 ? 1 : 0; c.nextTo = v.next.indexOf(i) >= 0 ? 1 : 0; }); settle(); },
      roof: function (i) { return [(X(cx(i)) - CW * s / 2) / dpr, (Y(cy(i) - 4) - CH * s / 2) / dpr, CW * s / dpr, CH * s / dpr]; },
      destroy: function () { dead = true; W.cancelAnimationFrame(raf); if (ro) ro.disconnect(); else W.removeEventListener('resize', size); } };
  }

  var BACK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 6l-6 6 6 6"/></svg>', HAND = '<svg class="ng-hand" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11V4.6a1.6 1.6 0 0 1 3.2 0V10l5.6 1.2c1.2.3 2 1.3 1.9 2.5l-.4 3.9c-.2 1.9-1.8 3.4-3.7 3.4h-3.2c-1.2 0-2.3-.5-3-1.400L5 15.200c-.6-.8-.4-1.900.4-2.400.7-.5 1.600-.4 2.200.200L9 14.200z" fill="#fff" stroke="#14161A" stroke-width="1.500" stroke-linejoin="round"/></svg>';
  function Stand(host, o, done) {
    var T = W.IND_NAGAR_TOWN, D = o.D, still = o.still, q = R.start(o), phase = 'plan', hint = null, aim = false, dead = false, timers = [], told = '', tries = 0, bd, morning = null, tall = [], lastSleep = false;
    host.innerHTML = '<div class="ng-st ng-st4 ng-st1 ng-st6"><div class="ng-rain ng-field"><canvas role="img" aria-label="' + D.aria + '"></canvas><div class="ng-sqs"></div><button class="ng-ib ng-out" data-s="out" aria-label="Leave the roofs">' + BACK + '</button></div><div class="ng-side ng-stside"><h2 class="ng-nm">' + D.name + '</h2><div class="ng-hd"><p class="ng-lampn"></p><p class="ng-ch"></p></div><p class="ng-say" aria-live="polite"></p><ul class="ng-fleet"></ul><p class="ng-fires"></p><div class="ng-do"><button class="ng-b" data-s="ask" data-k="ask"></button><button class="ng-b" data-s="call" data-k="call"></button><button class="ng-go" data-s="go" data-k="go"></button></div></div></div>';
    var $ = function (c) { return host.querySelector(c); }, $$ = function (c) { return [].slice.call(host.querySelectorAll(c)); };
    function sfx(k) { o.sfx(k); } function wait(ms) { return new Promise(function (r) { timers.push(setTimeout(r, still ? 25 : ms)); }); }
    function say(x) { told = x; $('.ng-say').textContent = x; if (o.say) o.say(x); }
    function plan() { return phase === 'plan'; }
    /* what one more beat would do, and how long every lamp has */
    function ahead() { return R.step(q); }
    function safe() { var T0 = R.when(q); return R.lampsOf(q).every(function (i) { return T0[i] == null; }); }
    function roofs(show) { var T0 = R.when(q), n = show ? ahead() : null; bd.see({ g: R.sung(q), big: q.big, next: n ? n.took : [], sleep: q.sleep.map(function (z) { return [z[0], z[1] - q.beat]; }), lamps: R.lampsOf(q).map(function (i) { return [i, T0[i]]; }), show: show }); }
    function place() { $$('.ng-rf').forEach(function (b) { var p = bd.roof(+b.getAttribute('data-r')), H = Math.max(44, p[3]); b.style.left = p[0].toFixed(1) + 'px'; b.style.top = (p[1] - (H - p[3]) / 2).toFixed(1) + 'px'; b.style.width = Math.max(44, p[2]).toFixed(1) + 'px'; b.style.height = H.toFixed(1) + 'px'; }); }
    function what(i, T0, S) { var v = S[i], z = R.asleep(q, i), n; if (z) { n = z - q.beat; return 'mist, asleep. It wakes in ' + n + (n === 1 ? ' beat' : ' beats'); } if (v === 1) return 'mist'; if (v === 2) return q.set.indexOf(i) >= 0 ? 'singers, going up now. Take them away.' : 'singing'; n = T0[i]; var c = n == null ? 'the mist does not come here' : 'the mist is here in ' + n + (n === 1 ? ' beat' : ' beats'); return v === 4 ? 'a lamp, and somebody asleep: ' + c : 'empty: ' + c; }
    function press() {
      var T0 = R.when(q), S = R.sung(q); $('.ng-sqs').innerHTML = plan() ? q.g.map(function (v, i) { if (v === 9) return ''; var on = q.set.indexOf(i) >= 0, tip = hint === i; return '<button class="ng-rf' + (on ? ' on' : '') + (tip ? ' tip' : '') + (aim && R.free(q, i) ? ' aim' : '') + '" data-r="' + i + '" data-k="r' + i + '" tabindex="' + (i === cur ? 0 : -1) + '" aria-pressed="' + on + '" aria-label="Row ' + ((i / 7 | 0) + 1) + ', roof ' + (i % 7 + 1) + ': ' + what(i, T0, S) + '">' + (tip ? HAND : '') + '</button>'; }).join('') : ''; place();
    }
    var cur = 24;
    function panel() {
      var on = plan(), run = phase === 'run', after = phase === 'after', end = phase === 'end', foc = document.activeElement && host.contains(document.activeElement) ? document.activeElement.getAttribute('data-k') : null, N = R.night(q), n = on ? ahead() : null, sf = safe(), L = R.lampsOf(q), T0 = R.when(q), ok = L.filter(function (i) { return T0[i] == null; }).length, i, x = '', lost = n ? n.lamps.length : 0, took = n ? n.took.length : 0;
      $('.ng-lampn').innerHTML = '<b>' + q.lamps + '</b> of 9 lamps lit'; $('.ng-ch').textContent = end ? 'Nearly morning' : 'Night ' + (q.i + 1) + ' of ' + q.n; $('.ng-fleet').hidden = end; $('.ng-fires').hidden = end || after;
      if (!end) $('.ng-fleet').innerHTML = after ? '' : [['mist', D.mist, took ? D.takes[took === 1 ? 0 : 1].replace('{n}', took) : q.g.indexOf(1) < 0 && q.sleep.length ? D.sleeps : D.stuck, !took], ['lamp', D.lamp, sf ? D.allsafe : D.some.replace('{n}', ok).replace('{m}', L.length), sf]].map(function (c) { return '<li class="' + (c[3] ? 'ok' : '') + '"><img src="' + T.path + 'n6/t-' + c[0] + '.webp" alt=""><span><b>' + c[1] + '</b><small>' + c[2] + '</small></span></li>'; }).join('');
      for (i = 0; i < N.sing; i++) x += '<i' + (i < R.left(q) ? ' class="on"' : '') + '></i>'; $('.ng-fires').innerHTML = '<span>' + (R.left(q) ? D.hand : D.sent) + '</span><b role="img" aria-label="' + R.left(q) + ' of ' + N.sing + ' to send">' + x + '</b>';
      var a = $('[data-s="ask"]'), c = $('[data-s="call"]'), go = $('[data-s="go"]'), own = on && q.i > 3 && !tries; a.hidden = end || after && !morning.lost; a.disabled = run || on && (hint != null || own || sf || !R.left(q)); a.innerHTML = after ? 'This night again' : 'Show me one' + (own ? '<small>After one try</small>' : '');
      c.hidden = after || end; c.disabled = !on || q.big < 0 && !q.calls; c.innerHTML = aim ? 'Not now' : q.big >= 0 ? D.back : D.call + '<small>' + (q.calls ? D.once : D.used) + '</small>';
      go.disabled = run; go.innerHTML = end ? 'Back to the city' : after ? (q.i + 1 < q.n ? 'Next night' : 'See the morning') : run ? 'The mist is moving' : (sf ? D.till : D.go) + '<small>' + (sf ? (L.length ? D.allsafe : D.dark) : lost ? lost + (lost === 1 ? ' lamp' : ' lamps') + ' will go out' : R.left(q) && !hint ? 'With ' + R.left(q) + ' still to send' : D.noloss) + '</small>';
      var sd = $('.ng-stside'), up = W.innerHeight > W.innerWidth; if (up !== tall[0] || W.innerWidth !== tall[1]) tall = [up, W.innerWidth, 0]; sd.style.minHeight = ''; if (up) { tall[2] = Math.min(W.innerHeight * .5, Math.max(tall[2], sd.offsetHeight)); sd.style.minHeight = tall[2] + 'px'; }
      press(); if (foc) { var f = host.querySelector('[data-k="' + foc + '"]'); if (f && !f.disabled && !f.hidden) f.focus({ preventScroll: true }); }
    }
    function begin() { phase = 'plan'; hint = null; aim = false; R.open(q); morning = { lamps: q.lamps, calls: q.calls, lost: 0 }; lastSleep = false; bd.night(q.i + 1); if (!q.i) hint = R.tip(q); say(D.night[q.i]); roofs(true); panel(); }
    function tap(i) {
      if (!plan()) return false; cur = i; if (aim) { if (!R.big(q, i)) { say(D.cannot); sfx('sab-no'); return false; } aim = false; hint = null; sfx('unlock'); R.plus(q).forEach(function (k) { bd.puff(k, 1, 4); bd.glow(k); }); say(D.sings); roofs(true); panel(); return true; }
      var v = q.g[i], was = q.set.indexOf(i) >= 0, before = R.when(q); if (R.asleep(q, i)) { say(D.nosleep); sfx('sab-no'); return false; } if (v === 4) { say(D.nolamp); sfx('sab-no'); return false; } if (v === 1) { say(D.nomist); sfx('sab-no'); return false; } if (v === 2 || R.plus(q).indexOf(i) >= 0) { say(D.already); return false; }
      if (!was && !R.left(q)) { say(D.full); sfx('sab-no'); return false; } R.tap(q, i); hint = null; if (was) sfx('tap'); else { sfx('sab-wake'); bd.puff(i, 1, 4); }
      var now = R.when(q), L = R.lampsOf(q), more = L.filter(function (k) { return before[k] != null && now[k] == null; }).length, later = L.filter(function (k) { return before[k] != null && now[k] > before[k]; }).length; say(was ? D.down : safe() ? D.good : more ? D.shut[more === 1 ? 0 : 1].replace('{n}', more) : later ? D.later[later === 1 ? 0 : 1].replace('{n}', later) : D.up); roofs(true); panel(); return true;
    }
    /* one beat. When every lamp is safe the rest of the night goes by itself */
    function beat() {
      var all = safe(), n = ahead(), sang = q.set.length || q.big >= 0; phase = 'run'; hint = null; aim = false; sfx(sang ? 'sab-wake' : 'sab-turn'); R.sung(q).forEach(function (v, i) { if (v === 2) bd.puff(i, 1, still ? 0 : 1); }); say(D.go1); panel();
      wait(260).then(function () {
        if (dead) return; if (n.lamps.length && n.lamps.some(function (i) { return R.lampsOf(q).indexOf(i) >= 0; })) lastSleep = q.beat > 0 && !!R.night(q).mist.some(function (m) { return m[2] && m[2] <= q.beat; }); q = n.q; if (n.took.length) sfx('sab-road'); n.up.forEach(function (i) { bd.puff(i, 0, 3); bd.puff(i, 2, 4); bd.glow(i); }); n.took.forEach(function (i) { bd.puff(i, 0, 1); }); n.lamps.forEach(function (i) { bd.puff(i, 0, 3); }); n.woke.forEach(function (i) { bd.puff(i, 0, 4); }); roofs(false); if (n.up.length) sfx('unlock'); if (n.lamps.length) sfx('sab-no');
        return wait(all ? 520 : 900).then(function () { if (dead) return; if (R.done(q) || !q.g.some(function (v) { return v === 1; }) && !q.sleep.length) return after(); if (all && safe()) return beat(); phase = 'plan'; say(n.woke.length ? D.woke : n.lamps.length ? D.out[n.lamps.length === 1 ? 0 : 1].replace('{n}', n.lamps.length) : n.up.length ? D.lifts : R.night(q).sing === 3 ? D.more3 : D.more); roofs(true); panel(); });
      });
    }
    function after() { morning.lost = morning.lamps - q.lamps; phase = 'after'; roofs(false); sfx(morning.lost ? 'finish' : 'win'); say(morning.lost ? D.lost[morning.lost === 1 ? 0 : 1].replace('{n}', morning.lost) + ' ' + (lastSleep ? D.why.sleep : q.i === 2 || q.i === 4 ? D.why.two : D.why.chase) : D.safe[q.i % D.safe.length]); panel(); $('[data-s="go"]').focus({ preventScroll: true }); }
    function onward() { tries = 0; if (q.i + 1 < q.n) { q.i++; return begin(); } phase = 'end'; var n = q.lamps; q.g = q.g.map(function (v) { return v === 1 ? 0 : v; }); q.sleep = []; roofs(false); say(n === 9 ? D.end[0] : (n > 4 ? D.end[1] : D.end[2]).replace('{n}', n)); sfx(n > 4 ? 'win' : 'finish'); panel(); $('[data-s="go"]').focus({ preventScroll: true }); }
    function again() { tries++; q.lamps = morning.lamps; q.calls = morning.calls; begin(); }
    function call() { if (aim) { aim = false; say(D.night[q.i]); panel(); return; } if (q.big >= 0) { R.big(q, -1); say(D.down); roofs(true); panel(); return; } if (!q.calls) return; aim = true; hint = null; say(D.where); panel(); }
    function advise() { var t = R.tip(q); if (t == null) { say(D.none); return; } hint = t; cur = t; sfx('tap'); say(D.tip); panel(); }
    function click(e) {
      var b = e.target.closest && e.target.closest('button'); if (!b || b.disabled) return; var r = b.getAttribute('data-r'), s = b.getAttribute('data-s');
      if (r != null) tap(+r); else if (s === 'out') { if (o.out) o.out(); } else if (s === 'ask') { if (phase === 'after') again(); else advise(); } else if (s === 'call') call(); else if (s === 'go') { if (plan()) beat(); else if (phase === 'after') onward(); else if (phase === 'end') done(q.lamps); }
    }
    host.addEventListener('click', click); bd = board($('canvas'), T.img, still, function () { if (bd && phase === 'plan') place(); }); bd.size(); begin();
    function step(v) { var on = document.activeElement && document.activeElement.getAttribute('data-r'); if (on != null) cur = +on; var x = cur % 7 + v[0], y = (cur / 7 | 0) + v[1]; while (x >= 0 && y >= 0 && x < 7 && y < 7 && q.g[y * 7 + x] === 9) { x += v[0]; y += v[1]; } if (x < 0 || y < 0 || x > 6 || y > 6) return; cur = y * 7 + x; $$('.ng-rf').forEach(function (b) { b.tabIndex = +b.getAttribute('data-r') === cur ? 0 : -1; }); var b = $('[data-r="' + cur + '"]'); if (b) b.focus({ preventScroll: true }); }
    return { get q() { return q; }, get phase() { return phase; }, get said() { return told; }, get hint() { return hint; }, board: bd, out: o.out, tap: tap, jump: function (i) { q.i = i; tries = 0; q.lamps = 9; begin(); }, set: function (f) { f(q); roofs(true); panel(); },
      key: function (e) { var v = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key], b; if (v) { step(v); return true; } b = { h: 'ask', c: 'call', n: 'go' }[String(e.key).toLowerCase()]; if (b) { b = $('[data-s="' + b + '"]'); if (!b.disabled && !b.hidden) b.click(); return true; } return false; },
      destroy: function () { dead = true; timers.forEach(clearTimeout); bd.destroy(); host.removeEventListener('click', click); } };
  }
  W.IND_NAGAR_STAND6 = { make: Stand };
})(window);
