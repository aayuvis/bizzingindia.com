/* Sabhyata: the town, drawn (docs/35). Finished pictures (art/nagar/, rendered for this game) stacked by distance on
   one canvas, with the season's light over them. Every result is shown on the building that made it.
   It draws and it says which plot was touched; the rules are nagar-rules.js, the words and buttons nagar.js. */
(function (W) {
  'use strict';
  var R = W.IND_NAGAR_RULES, ART = W.IND_NAGAR_ART, PATH = 'art/nagar/', IM = {}, WW = 1600, HH = 1000, GH = 1900, U = 240 / 12.7279, K = U / ART.ppm, waiting = [];
  function img(id) {
    var m = IM[id]; if (m) return m;
    m = IM[id] = new Image(); m.onload = function () { m.ok = 1; waiting.forEach(function (f) { f(); }); }; m.src = PATH + id + '.webp'; return m;
  }
  function rnd() { return Math.random(); }
  function soft(r, g, b) {
    var c = document.createElement('canvas'), x, q; c.width = c.height = 64; x = c.getContext('2d'); q = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',1)'); q.addColorStop(.5, 'rgba(' + r + ',' + g + ',' + b + ',.45)'); q.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
    x.fillStyle = q; x.fillRect(0, 0, 64, 64); return c;
  }
  /* which picture is this building? The age it was built in decides, and nothing else */
  function pic(x, s, last) {
    var f = x.f || 1, k = x.at[0] * 2 + x.at[1];
    if (x.p === 'home') return 'home' + f + (f === 1 ? 'abc'.charAt(k % 3) : 'ab'.charAt(k % 2));
    if (f > 1) return x.p + f;
    if (x.p === 'field') return 'field1' + (last === 'rains' ? 'b' : last === 'winter' ? 'c' : 'a');
    if (x.p === 'tank') { var w = s ? s.W / R.wcap(s) : 1; return 'tank1' + (w < .06 ? 'a' : w < .36 ? 'b' : w < .76 ? 'c' : 'd'); }
    return x.p === 'gate' ? 'gate1b' : x.p + '1';
  }
  /* the picture a shelf shows for a kind in an age */
  function shelf(p, age) { return PATH + 't/' + pic({ p: p, f: age, at: [0, 1] }, null, 'winter') + '.webp'; }

  function Town(cv, o) {
    o = o || {}; var g = cv.getContext('2d'), still = !!o.still, s = null, ground = 'dry', last = 'summer', hold = null, cur = null, hint = null, choose = false;
    var fl = [], puffs = [], ppl = [], late = [], born = {}, clock = 0, t = 0, wet = .1, wetTo = .1, tint = [0, 0, 0], tintTo = [0, 0, 0], dusk = 0, duskTo = 0, raf = 0, dead = false, lastT = 0, V = { k: 1, x: 0, y: 0, d: 1 }, CW = 1, CH = 1;
    var DUST = soft(214, 178, 140), SMOKE = soft(120, 108, 112), GOLD = soft(255, 214, 120);
    var kid = 'c' + (cv.id || ''), key = function (c) { return c[0] + ',' + c[1]; };
    function at(c) { var X = (c[0] - 2) * 9, Y = (c[1] - 2) * 9, h = s && s.age === 1 && c[0] < .52 && c[1] > .4 && c[1] < 3.6 ? 1.5 : 0; return [800 + (Y - X) * .70711 * U, 544.8 + (X + Y) * .353553 * U - h * .866 * U]; }
    /* fit the whole town in, whatever the screen's shape; the plain goes on past the picture's edge */
    function size() {
      var r = cv.getBoundingClientRect(); if (r.width < 2) return; var d = Math.min(2, W.devicePixelRatio || 1); CW = Math.round(r.width * d); CH = Math.round(r.height * d); if (cv.width !== CW || cv.height !== CH) { cv.width = CW; cv.height = CH; }
      var top = 176; if (s) s.b.forEach(function (x) { var q = ART.s[pic(x, s, last)]; if (q) top = Math.min(top, at(x.at)[1] - q[3] * K - 8); }); top = Math.max(-40, top);
      var pad = o.pad ? o.pad() : [0, 0], h = CH - (pad[0] + pad[1]) * d, k = Math.min(CW / 1236, h / (984 - top)); V = { k: k, x: CW / 2 - 800 * k, y: pad[0] * d + (h - (984 + top) * k) / 2 - 0, d: d }; draw();
    }
    function px(n) { return n * V.d / V.k; }        /* n screen pixels, in the picture's own units */
    function spr(n, x, y, sy, a) { var q = ART.s[n], m = img(n); if (!q || !m.ok) return; g.globalAlpha = a; g.drawImage(m, x - q[2] * K, y - q[3] * K * sy, q[0] * K, q[1] * K * sy); g.globalAlpha = 1; }
    function dia(c, m) { var p = at(c); g.beginPath(); g.moveTo(p[0], p[1] - 54 * m); g.lineTo(p[0] + 108 * m, p[1]); g.lineTo(p[0], p[1] + 54 * m); g.lineTo(p[0] - 108 * m, p[1]); g.closePath(); }
    function font(n) { g.font = '800 ' + n + 'px "Hanken Grotesk",system-ui,sans-serif'; g.textBaseline = 'middle'; }
    function round(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    function land(m, a) {
      if (!m.ok || a <= .02) return; g.globalAlpha = a; var x0 = -V.x / V.k, x1 = (CW - V.x) / V.k, y0 = -V.y / V.k, y1 = (CH - V.y) / V.k, i, j;
      for (i = Math.floor(x0 / WW); i * WW < x1; i++) for (j = Math.floor((y0 + 400) / GH); j * GH - 400 < y1; j++) { g.save(); g.translate(i * WW + (i & 1 ? WW : 0), j * GH - 400 + (j & 1 ? GH : 0)); g.scale(i & 1 ? -1 : 1, j & 1 ? -1 : 1); g.drawImage(m, -.5, -.5, WW + 1, GH + 1); g.restore(); }
      g.globalAlpha = 1;
    }
    function lay(c, a, m) { if (a > .01) { g.globalCompositeOperation = m; g.globalAlpha = a; g.fillStyle = c; g.fillRect(-V.x / V.k, -V.y / V.k, CW / V.k, CH / V.k); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } }
    function good(p, c) { return R.worth(s, p, c).some(function (w) { return w[0].charAt(0) === '+' && w[0] !== '+first'; }); }
    function draw() {
      if (dead || !s) return; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#a9785a'; g.fillRect(0, 0, CW, CH); g.setTransform(V.k, 0, 0, V.k, V.x, V.y);
      land(img('g-' + ground), 1); if (ground === 'dry') land(img('g-wet'), wet);
      var i, j, c, p;
      if (hold) for (i = 0; i < 5; i++) for (j = 0; j < 5; j++) {
        c = [i, j]; if (R.can(s, hold, c) && R.can(s, hold, c) !== 'hands' && R.can(s, hold, c) !== hold && R.at(s, c)) continue; if (R.at(s, c) && R.can(s, hold, c)) continue;
        var gd = good(hold, c), bad = !gd && R.worth(s, hold, c).some(function (w) { return w[0].charAt(0) === '-'; });
        dia(c, .93); g.fillStyle = gd ? 'rgba(255,205,96,.46)' : bad ? 'rgba(60,40,60,.36)' : 'rgba(255,240,225,.24)'; g.fill(); if (gd) { g.lineWidth = 3; g.strokeStyle = 'rgba(255,222,140,.95)'; g.stroke(); }
      }
      if (choose) s.b.forEach(function (x) { if (x.p !== 'gate') { dia(x.at, .95); g.fillStyle = 'rgba(255,205,96,.34)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,222,140,.95)'; g.stroke(); } });
      if (hint) { dia(hint, .98); g.lineWidth = px(3.5); g.strokeStyle = '#fff'; g.globalAlpha = still ? 1 : .62 + .38 * Math.sin(t * 4); g.stroke(); g.globalAlpha = 1; }
      if (cur) { dia(cur, .97); var no = hold && R.can(s, hold, cur); g.fillStyle = no ? 'rgba(170,50,40,.5)' : 'rgba(255,226,150,.62)'; g.fill(); g.lineWidth = 5; g.strokeStyle = no ? '#ffb3a3' : '#fff3d0'; g.stroke(); }
      var Q = [], ghost = cur && hold && !R.can(s, hold, cur);
      s.b.forEach(function (x) {
        Q.push([x.at[0] + x.at[1] + x.at[1] * .001, function () {
          var q = at(x.at), b = born[key(x.at)], e = still || b == null ? 1 : Math.max(0, Math.min(1, (clock - b) / .46)), f = e < 1 ? 1 - Math.pow(1 - e, 3) : 1, id = pic(x, s, last), was = b != null && x.was != null && clock < b;
          if (was) return spr(pic({ p: x.p, f: x.was, at: x.at }, s, last), q[0], q[1], 1, 1);
          if (x.p === 'gate' && x.f === 1 && !still && b != null && clock - b < 1.1) id = 'gate1a';
          if (x.keep) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .34; g.drawImage(GOLD, q[0] - 150, q[1] - 90, 300, 170); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
          spr(id, q[0], q[1], e < 1 ? .12 + .88 * f * (1 + .16 * Math.sin(e * 3.14)) : 1, (ghost && x.at[0] === cur[0] && x.at[1] === cur[1] ? .25 : choose && cur && String(x.at) !== String(cur) ? .32 : 1) * Math.min(1, e * 2.5));
        }]);
      });
      if (ghost) Q.push([cur[0] + cur[1] + .01, function () { var q = at(cur); spr(pic({ p: hold, f: s.age, at: cur }, s, last), q[0], q[1], 1, .78); }]);
      ppl.forEach(function (w) { Q.push([w.x + w.y, function () { var q = at([Math.max(s.age === 1 ? .6 : -.5, w.x), w.y]); spr(w.i, q[0], q[1] + (still ? 0 : -Math.abs(Math.sin(w.w)) * 2.2), 1, 1); }]); });
      Q.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (q) { q[1](); });
      puffs.forEach(function (w) { var f = w.t / w.l, r = w.r * (1 + f * 1.6); g.globalAlpha = Math.max(0, w.a * Math.sin(Math.min(1, f * 1.15) * 3.14)); g.drawImage(w.k, w.x - r, w.y - r, r * 2, r * 2); }); g.globalAlpha = 1;
      lay('#7f93bd', tint[0], 'multiply'); lay('#ffd9a0', tint[1], 'multiply'); lay('#c9a27a', tint[2], 'multiply'); lay('#241930', dusk, 'source-over');
      if (tint[0] > .05 && !still) { g.strokeStyle = 'rgba(226,236,255,' + .42 * tint[0] + ')'; g.lineWidth = 1.7; g.beginPath(); for (i = 0; i < 260; i++) { var rx = (i * 137.5 + t * 210) % (WW + 200) - 100, ry = (i * 263.1 + t * (1250 + i % 5 * 90)) % (HH + 80) - 40; g.moveTo(rx, ry); g.lineTo(rx + 7, ry + 34); } g.stroke(); }
      /* a workplace with nobody to work in it says so, on itself */
      if (!o.bare) { var on = R.working(s); s.b.forEach(function (x) { if (!R.P[x.p].w || on.indexOf(x) >= 0) return; var q = at(x.at), r = Math.max(24, px(14)); g.fillStyle = '#14161A'; g.beginPath(); g.arc(q[0], q[1] - 6, r, 0, 7); g.fill(); var m = img('i-family'); if (m.ok) g.drawImage(m, q[0] - r * .95, q[1] - 6 - r * .8, r * 1.6, r * 1.6); g.fillStyle = '#FFC233'; font(r * 1.15); g.textAlign = 'center'; g.fillText('?', q[0] + r * .52, q[1] - 4); }); }
      /* the one a child has pointed at, marked over the roofs: a pin, never only a line on the ground */
      if (cur && !hold && R.at(s, cur)) { p = at(cur); var pt = p[1] - 138 - (still ? 0 : Math.abs(Math.sin(t * 2.6)) * 8), pr = Math.max(17, px(11)); g.fillStyle = '#14161A'; g.beginPath(); g.moveTo(p[0], pt + pr * 2.4); g.lineTo(p[0] - pr * 1.12, pt); g.lineTo(p[0] + pr * 1.12, pt); g.closePath(); g.fill(); g.beginPath(); g.arc(p[0], pt - pr * .2, pr * 1.2, 0, 7); g.fill(); g.fillStyle = '#FFC233'; g.beginPath(); g.arc(p[0], pt - pr * .2, pr * .72, 0, 7); g.fill(); }
      if (cur && hold && o.words) { p = at(cur); var ws = o.words(hold, cur), y = p[1] + 66 + px(12), hh = px(27); ws.forEach(function (w, n) { font(px(14.5)); var tw = g.measureText(w[0]).width + px(20), x = Math.max((px(6) - V.x / V.k) + tw / 2, Math.min((CW - V.x) / V.k - px(6) - tw / 2, p[0])); g.fillStyle = w[1] ? '#8C2F1C' : '#14161A'; round(x - tw / 2, y + n * hh * 1.12 - hh / 2, tw, hh, hh * .42); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(w[0], x, y + n * hh * 1.12 + px(.6)); }); }
      fl.forEach(function (f) {
        if (f.t <= 0) return; var e = Math.min(1, f.t / .3), z = Math.min(1, (f.l - f.t) / .5), y = f.y - 60 - px(30) * (1 - Math.pow(1 - Math.min(1, f.t / f.l), 2)), h = Math.max(48, px(32)), tx = (f.n > 0 ? '+' : '−') + Math.abs(f.n), m = img(f.i); g.globalAlpha = Math.max(0, Math.min(e, z)); font(h * .62);
        var tw = g.measureText(tx).width + h * 1.35; g.fillStyle = f.n > 0 ? '#14161A' : '#8C2F1C'; round(f.x - tw / 2, y - h / 2, tw, h, h / 2); g.fill(); if (m.ok) g.drawImage(m, f.x - tw / 2 + h * .1, y - h * .42, h * .84, h * .84); g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(tx, f.x - tw / 2 + h * .98, y + h * .04); g.globalAlpha = 1;
      });
    }
    function crowd() {
      var n = o.bare ? 0 : Math.min(26, Math.round((s ? s.F : 0) * 2.1)), lo = s && s.age === 1 ? .7 : -.4;
      while (ppl.length < n) { var ax = rnd() < .5; ppl.push({ i: 'p' + [0, 1, 2, 3, 4, 5, 7, 8][rnd() * 8 | 0], ax: ax, x: ax ? lo + rnd() * 3.8 : (s.age === 1 ? 1.5 : .5) + (rnd() * 4 | 0), y: ax ? -.5 + (rnd() * 6 | 0) : -.5 + rnd() * 5, d: rnd() < .5 ? 1 : -1, v: .06 + rnd() * .07, w: rnd() * 6 }); }
      ppl.length = Math.min(ppl.length, n);
    }
    function step(dt) {
      t += dt; clock += dt; wet += (wetTo - wet) * Math.min(1, dt * 1.6); for (var i = 0; i < 3; i++) tint[i] += (tintTo[i] - tint[i]) * Math.min(1, dt * 2); dusk += Math.sign(duskTo - dusk) * Math.min(Math.abs(duskTo - dusk), dt * 1.5);
      ppl.forEach(function (p) {
        p.w += dt * 9; var k = p.ax ? 'x' : 'y', lo = p.ax && s.age === 1 ? .7 : -.5; p[k] += p.d * p.v * dt * 3; if (p[k] > 4.5 || p[k] < lo) { p.d *= -1; p[k] = Math.max(lo, Math.min(4.5, p[k])); }
        var c = p[k] + .5; if (Math.abs(c - Math.round(c)) < .012 && rnd() < .05 && (!p.ax || s.age > 1 || p.x > 1.4)) { p[k] = Math.round(c) - .5; p.ax = !p.ax; p.d = rnd() < .5 ? 1 : -1; }
      });
      if (!o.bare) { var on = R.working(s); s.b.forEach(function (x) { if (x.p === 'kiln' && (x.f === 1 || x.f === 4 || x.f === 6 || x.f === 10) && on.indexOf(x) >= 0 && rnd() < dt * 5) { var q = at(x.at); puffs.push({ k: SMOKE, x: q[0] + 2, y: q[1] - 52, vx: 15 + rnd() * 10, vy: -34 - rnd() * 12, r: 9 + rnd() * 6, a: .34, t: 0, l: 3.4 }); } }); }
      late = late.filter(function (l) { if (clock < l[0]) return true; l[1](); return false; });
      puffs.forEach(function (p) { p.t += dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; }); puffs = puffs.filter(function (p) { return p.t < p.l; }); fl.forEach(function (f) { f.t += dt; }); fl = fl.filter(function (f) { return f.t < f.l; });
    }
    /* thirty pictures a second is plenty for a town at rest, and kind to an old phone */
    function loop(n) { if (dead) return; raf = W.requestAnimationFrame(loop); var busy = fl.length || late.length || puffs.length > 6 || Math.abs(dusk - duskTo) > .01; if (n - lastT < (busy ? 14 : 31)) return; step(Math.min(.05, (n - lastT) / 1000 || 0)); lastT = n; draw(); }
    function kick() { if (still && s) { wet = wetTo; tint = tintTo.slice(); dusk = duskTo; late.forEach(function (l) { l[1](); }); late = []; fl = []; puffs = []; } draw(); }
    function dust(c, n) { if (still) return; var q = at(c); for (var i = 0; i < n; i++) puffs.push({ k: DUST, x: q[0] + (rnd() - .5) * 170, y: q[1] + (rnd() - .2) * 50, vx: (rnd() - .5) * 60, vy: -12 - rnd() * 16, r: 18 + rnd() * 16, a: .5, t: 0, l: .9 + rnd() * .5 }); }
    function hit(e) { var r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) * V.d - V.x) / V.k, y = ((e.clientY - r.top) * V.d - V.y) / V.k, b = null, d = 1.12, i, j; for (i = 0; i < 5; i++) for (j = 0; j < 5; j++) { var q = at([i, j]), z = Math.abs(x - q[0]) / 118 + Math.abs(y - q[1]) / 59; if (z < d) { d = z; b = [i, j]; } } return b; }
    waiting.push(kick); var api = {
      size: size, draw: kick, at: at, hit: hit, pic: pic,
      /* where a plot is on the page, for a tap that is not a finger's: checks, and the coach */
      spot: function (c) { var r = cv.getBoundingClientRect(), q = at(c); return [r.left + (q[0] * V.k + V.x) / V.d, r.top + (q[1] * V.k + V.y) / V.d]; },
      show: function (st, q) { q = q || {}; s = st; if (q.ground) ground = q.ground; if (q.last) last = q.last; if (q.fresh) { ppl = []; born = {}; fl = []; puffs = []; late = []; tint = [0, 0, 0]; tintTo = q.last === 'rains' ? [.3, 0, 0] : [0, q.last === 'summer' ? .2 : .06, 0]; wet = wetTo = q.last === 'rains' ? 1 : q.last === 'winter' ? .4 : .05; } crowd(); size(); },
      hold: function (h, c, t2) { hold = h; cur = c || null; hint = t2 === undefined ? hint : t2; kick(); }, hint: function (c) { hint = c; kick(); }, choose: function (v) { choose = v; hold = cur = hint = null; kick(); }, cur: function () { return cur; },
      grew: function (c) { born[key(c)] = clock; dust(c, 16); kick(); },
      /* the neighbours copy: each keeps its old face until its turn comes, then dust, then the new one */
      copy: function (list, was) { list.forEach(function (c, i) { var x = R.at(s, c), w = clock + 1.1 + i * .2; if (!x || still) return; x.was = was; born[key(c)] = w; late.push([w, function () { dust(c, 12); delete x.was; if (o.pop) o.pop(i); }]); }); kick(); return still ? 0 : 1.1 + list.length * .2; },
      season: function (k, dry) { last = k; wetTo = k === 'rains' ? (dry ? .12 : 1) : k === 'winter' ? (dry ? .05 : .45) : 0; tintTo = k === 'rains' ? [dry ? .18 : .72, 0, dry ? .3 : 0] : k === 'winter' ? [0, .1, dry ? .22 : 0] : [0, .34, dry ? .38 : .1]; if (!still) late.push([clock + 1.7, function () { if (tintTo[0] > .3) tintTo[0] = .3; }]); kick(); },
      float: function (ev, icon) { if (still) return; ev.forEach(function (e, i) { var q = at(e.at); fl.push({ x: q[0], y: q[1], i: icon(e.r), n: e.n, t: -.35 - i * .1, l: 2.1 }); }); },
      dusk: function (v) { duskTo = v; kick(); },
      destroy: function () { dead = true; W.cancelAnimationFrame(raf); var i = waiting.indexOf(kick); if (i >= 0) waiting.splice(i, 1); if (ro) ro.disconnect(); else W.removeEventListener('resize', size); }
    };
    var ro = W.ResizeObserver ? new W.ResizeObserver(size) : null; if (ro) ro.observe(cv); else W.addEventListener('resize', size);
    if (!still) raf = W.requestAnimationFrame(loop);
    return api;
  }
  W.IND_NAGAR_TOWN = { make: Town, shelf: shelf, img: img, path: PATH };
})(window);
