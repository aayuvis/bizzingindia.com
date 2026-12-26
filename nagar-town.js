/* Sabhyata: the town, drawn (docs/35). Finished pictures (art/nagar/, rendered for this game) stacked by distance on
   one canvas, with the season's light over them. Every result is shown on the building that made it.
   It draws and it says which plot was touched; the rules are nagar-rules.js, the words and buttons nagar.js.
   BOTH GAMES ARE DRAWN HERE (owner, 25 Dec 2026: "currently it looks like playing two different games"). The short game's
   town is five plots by five. A city of the long game hands over its own rules (`o.rules`), the ground that is open
   (`s.rect`, on a plan of seven by seven), its land and how its streets are laid; a piece may name its picture (`id`). */
(function (W) {
  'use strict';
  var R0 = W.IND_NAGAR_RULES, ART = W.IND_NAGAR_ART, PATH = 'art/nagar/', IM = {}, WW = 1600, HH = 1000, GH = 1900, U = 240 / 12.7279, K = U / ART.ppm, waiting = [];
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
    if (x.id) return x.id;
    var f = x.f || 1, k = x.at[0] * 2 + x.at[1];
    if (x.p === 'home') return 'home' + f + (f === 1 ? 'abc'.charAt(k % 3) : 'ab'.charAt(k % 2));
    if (f > 1) return x.p + f;
    if (x.p === 'field') return 'field1' + (last === 'rains' ? 'b' : last === 'winter' ? 'c' : 'a');
    if (x.p === 'tank') { var w = s && !s.rect ? s.W / R0.wcap(s) : 1; return 'tank1' + (w < .06 ? 'a' : w < .36 ? 'b' : w < .76 ? 'c' : 'd'); }
    return x.p === 'gate' ? 'gate1b' : x.p + '1';
  }
  /* the picture a shelf shows for a kind in an age */
  function shelf(p, age) { return PATH + 't/' + pic({ p: p, f: age, at: [0, 1] }, null, 'winter') + '.webp'; }

  function Town(cv, o) {
    o = o || {}; var R = o.rules || R0, g = cv.getContext('2d'), still = !!o.still, s = null, ground = 'dry', last = 'summer', hold = null, lift = null, cur = null, hint = null, point = false, choose = false, PAW = null;
    var fl = [], puffs = [], ppl = [], late = [], glow = [], born = {}, clock = 0, t = 0, wet = .1, wetTo = .1, tint = [0, 0, 0], tintTo = [0, 0, 0], dusk = 0, duskTo = 0, raf = 0, dead = false, lastT = 0, ease = null, draws = 0, V = { k: 1, x: 0, y: 0, d: 1 }, CW = 1, CH = 1;
    var DUST = soft(214, 178, 140), SMOKE = soft(120, 108, 112), GOLD = soft(255, 214, 120);
    var kid = 'c' + (cv.id || ''), key = function (c) { return c[0] + ',' + c[1]; };
    var PEN = { g: g, at: function (c) { return at(c); }, img: img, px: function (n) { return px(n); }, U: U, soft: soft, font: function (n) { font(n); }, round: function (x, y, w, h, r) { round(x, y, w, h, r); }, get k() { return V.k; }, get w() { return CW; }, get h() { return CH; }, get x() { return V.x; }, get y() { return V.y; } };
    /* the open plots, and the middle of the plan */
    function rect() { return s && s.rect || [0, 0, 4, 4]; }
    function mid() { return s && s.rect ? 3 : 2; }
    function at(c) { var X = (c[0] - mid()) * 9, Y = (c[1] - mid()) * 9, h = s && !s.rect && s.age === 1 && c[0] < .52 && c[1] > .4 && c[1] < 3.6 ? 1.5 : 0; return [800 + (Y - X) * .70711 * U, 544.8 + (X + Y) * .353553 * U - h * .866 * U]; }
    /* fit the whole town in, whatever the screen's shape; the plain goes on past the picture's edge */
    function size() {
      var r = cv.getBoundingClientRect(); if (r.width < 2) return; var d = Math.min(2, W.devicePixelRatio || 1); CW = Math.round(r.width * d); CH = Math.round(r.height * d); if (cv.width !== CW || cv.height !== CH) { cv.width = CW; cv.height = CH; }
      var top = 176; if (s) s.b.forEach(function (x) { var q = ART.s[pic(x, s, last)]; if (q) top = Math.min(top, at(x.at)[1] - q[3] * K - 8); }); top = Math.max(-40, top);
      var pad = o.pad ? o.pad() : [0, 0], h = CH - (pad[0] + pad[1]) * d;
      if (s && s.rect) {
        /* a city that grows: its own open ground fills the picture, never closer than three and a half plots across, and the view draws back as it opens */
        var q4 = s.rect, n4 = Math.max(3.5, q4[2] - q4[0] + 1), m4 = at([(q4[0] + q4[2]) / 2, (q4[1] + q4[3]) / 2]), t4 = m4[1] - n4 * 60 - 40, b4 = m4[1] + n4 * 60 + (q4[3] === 6 ? 96 : 34);
        s.b.forEach(function (x) { var q = ART.s[pic(x, null, last)]; if (q) t4 = Math.min(t4, at(x.at)[1] - q[3] * K - 8); });
        var k4 = Math.min(CW / ((n4 * 240 + 40) * (o.wide || 1)), h / ((b4 - t4) * (o.wide || 1))); var N4 = { k: k4, x: CW / 2 - m4[0] * k4, y: pad[0] * d + (h - (b4 + t4) * k4) / 2, d: d };
        if (draws) { ease = [{ k: V.k, x: V.x, y: V.y }, N4, 0]; draws = 0; } else { ease = null; V = N4; } draw(); if (o.sized) o.sized(); return;
      }
      var k = Math.min(CW / (1236 * (o.wide || 1)), h / ((984 - top) * (o.wide || 1))); V = { k: k, x: CW / 2 - 800 * k, y: pad[0] * d + (h - (984 + top) * k) / 2 - 0, d: d }; draw();
    }
    function px(n) { return n * V.d / V.k; }        /* n screen pixels, in the picture's own units */
    function spr(n, x, y, sy, a) { var q = ART.s[n], m = img(n); if (!q || !m.ok) return; g.globalAlpha = a; g.drawImage(m, x - q[2] * K, y - q[3] * K * sy, q[0] * K, q[1] * K * sy); g.globalAlpha = 1; }
    function dia(c, m) { var p = at(c); g.beginPath(); g.moveTo(p[0], p[1] - 54 * m); g.lineTo(p[0] + 108 * m, p[1]); g.lineTo(p[0], p[1] + 54 * m); g.lineTo(p[0] - 108 * m, p[1]); g.closePath(); }
    function font(n) { g.font = '800 ' + n + 'px "Hanken Grotesk",system-ui,sans-serif'; g.textBaseline = 'middle'; }
    function round(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    /* the wide land of a growing city, and over it the streets of the ground that is open, to the kerb and no further */
    var LW = 2200, LH = 1900, LX = -300, LY = -405.2;
    function wide(m) {
      if (!m.ok) return; var x0 = -V.x / V.k, x1 = (CW - V.x) / V.k, y0 = -V.y / V.k, y1 = (CH - V.y) / V.k, i, j;
      for (i = Math.floor((x0 - LX) / LW); i * LW + LX < x1; i++) for (j = Math.floor((y0 - LY) / LH); j * LH + LY < y1; j++) { g.save(); g.translate(LX + i * LW + (i & 1 ? LW : 0), LY + j * LH + (j & 1 ? LH : 0)); g.scale(i & 1 ? -1 : 1, j & 1 ? -1 : 1); g.drawImage(m, -.5, -.5, LW + 1, LH + 1); g.restore(); }
    }
    function quarter(q, m) {
      if (!m.ok) return; var e = .57, a = at([q[0] - e, q[1] - e]), b = at([q[0] - e, q[3] + e]), c = at([q[2] + e, q[3] + e]), d = at([q[2] + e, q[1] - e]);
      g.save(); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.shadowColor = 'rgba(30,18,10,.5)'; g.shadowBlur = 18 * V.k; g.fillStyle = '#6d4a32'; g.fill(); g.shadowBlur = 0; g.clip(); g.drawImage(m, -90, 98.8, 1780, 892); g.restore();
    }
    function land(m, a) {
      if (!m.ok || a <= .02) return; g.globalAlpha = a; var x0 = -V.x / V.k, x1 = (CW - V.x) / V.k, y0 = -V.y / V.k, y1 = (CH - V.y) / V.k, i, j;
      for (i = Math.floor(x0 / WW); i * WW < x1; i++) for (j = Math.floor((y0 + 400) / GH); j * GH - 400 < y1; j++) { g.save(); g.translate(i * WW + (i & 1 ? WW : 0), j * GH - 400 + (j & 1 ? GH : 0)); g.scale(i & 1 ? -1 : 1, j & 1 ? -1 : 1); g.drawImage(m, -.5, -.5, WW + 1, GH + 1); g.restore(); }
      g.globalAlpha = 1;
    }
    function lay(c, a, m) { if (a > .01) { g.globalCompositeOperation = m; g.globalAlpha = a; g.fillStyle = c; g.fillRect(-V.x / V.k, -V.y / V.k, CW / V.k, CH / V.k); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } }
    /* what may go where, and what it is worth there: for a building to be put up, or for one picked up to be put somewhere else */
    function no(c) { return lift ? R.canMove(s, lift, c) : R.can(s, hold, c); }
    function val(p, c) { return lift ? no(c) ? [] : R.fits(s, lift, c) : R.worth(s, p, c); }
    /* THE PLAN, drawn on the ground it asks for: gold where the right building stands, a pale one where it is still wanted. Over the
       roofs a gold tick for each one done, and, where the wrong building stands, the right one in a round window */
    function plan(over) {
      if (o.bare || !s.plan || choose) return; var q = R.plan(s); if (!q) return;
      (q.e ? [[q.e, null]] : []).concat(q.need).forEach(function (n) {
        var c = n[0], x = R.at(s, c), ok = n[1] ? x && n[1].indexOf(x.p) >= 0 : !x, fresh = ok && (!x || x.keep || x.p === 'gate' || x.f === s.age), p = at(c), id = n[1] && n[1].length < 5 ? pic({ p: n[1][0], f: s.age, at: c }, s, last) : null;
        if (!over) { dia(c, .9); if (fresh) { g.fillStyle = 'rgba(255,194,51,.3)'; g.fill(); } g.lineWidth = px(fresh ? 3 : 2.5); g.strokeStyle = ok ? '#FFC233' : '#fff'; g.setLineDash(fresh ? [] : [px(8), px(6)]); g.stroke(); g.setLineDash([]); if (!x && id && !(cur && String(cur) === String(c))) spr(id, p[0], p[1], 1, .42); }
        else if (fresh && x && !hold && !q.done) { var k = Math.max(17, px(9.5)), h = p[1] - 104; g.fillStyle = '#FFC233'; g.beginPath(); g.arc(p[0], h, k, 0, 7); g.fill(); g.lineWidth = px(1.8); g.strokeStyle = '#14161A'; g.stroke(); g.lineWidth = k * .26; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(p[0] - k * .42, h + k * .04); g.lineTo(p[0] - k * .1, h + k * .36); g.lineTo(p[0] + k * .46, h - k * .32); g.stroke(); g.lineCap = 'butt'; }
        else if (!ok && x && id && (!hold || lift && n[1].indexOf(hold) >= 0) && !q.done) { var r = Math.max(34, px(17)), y = p[1] - 104; if (lift) { g.fillStyle = '#14161A'; g.beginPath(); g.arc(p[0], y, r + px(6), 0, 7); g.fill(); g.fillStyle = '#FFC233'; g.beginPath(); g.arc(p[0], y, r + px(4.5), 0, 7); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(p[0], y, r, 0, 7); g.fill(); g.lineWidth = px(2); g.strokeStyle = '#14161A'; g.stroke(); g.save(); g.translate(p[0], y + r * .5); g.scale(r / 118, r / 118); spr(id, 0, 0, 1, 1); g.restore(); }
      });
    }
    function good(p, c) { return val(p, c).some(function (w) { return w[0].charAt(0) === '+' && w[0] !== '+first'; }); }
    function draw() {
      if (dead || !s) return; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#a9785a'; g.fillRect(0, 0, CW, CH); g.setTransform(V.k, 0, 0, V.k, V.x, V.y);
      var q0 = rect(); if (s.rect) { wide(img('l-' + s.land)); quarter(q0, img('q-' + s.pave)); } else { land(img('g-' + ground), 1); if (ground === 'dry') land(img('g-wet'), wet); }
      var i, j, c, p;
      plan();
      if (hold) for (i = q0[0]; i <= q0[2]; i++) for (j = q0[1]; j <= q0[3]; j++) {
        c = [i, j]; if (R.at(s, c) && no(c)) continue;
        var gd = good(hold, c), bad = !gd && val(hold, c).some(function (w) { return w[0].charAt(0) === '-'; });
        dia(c, .93); g.fillStyle = gd ? 'rgba(255,205,96,.46)' : bad ? 'rgba(60,40,60,.36)' : 'rgba(255,240,225,.24)'; g.fill(); if (gd) { g.lineWidth = 3; g.strokeStyle = 'rgba(255,222,140,.95)'; g.stroke(); }
      }
      glow = glow.filter(function (w) { return w[1] > clock; }); glow.forEach(function (w) { dia(w[0], .93); g.globalAlpha = Math.min(1, w[1] - clock); g.fillStyle = 'rgba(255,205,96,.5)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,240,200,.95)'; g.stroke(); g.globalAlpha = 1; });
      if (choose) s.b.forEach(function (x) { if (x.p !== 'gate') { dia(x.at, .95); g.fillStyle = 'rgba(255,205,96,.34)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,222,140,.95)'; g.stroke(); } });
      if (hint) { dia(hint, .98); g.lineWidth = px(3.5); g.strokeStyle = '#fff'; g.globalAlpha = still ? 1 : .62 + .38 * Math.sin(t * 4); g.stroke(); g.globalAlpha = 1; }
      if (cur) { dia(cur, .97); var bar = hold && no(cur); g.fillStyle = bar ? 'rgba(170,50,40,.5)' : 'rgba(255,226,150,.62)'; g.fill(); g.lineWidth = 5; g.strokeStyle = bar ? '#ffb3a3' : '#fff3d0'; g.stroke(); }
      if (lift) { dia(lift, .97); g.lineWidth = px(3); g.strokeStyle = '#fff'; g.setLineDash([px(5), px(5)]); g.stroke(); g.setLineDash([]); }
      var Q = [], ghost = cur && hold && !no(cur);
      s.b.forEach(function (x) {
        Q.push([x.at[0] + x.at[1] + x.at[1] * .001, function () {
          var q = at(x.at), b = born[key(x.at)], e = still || b == null ? 1 : Math.max(0, Math.min(1, (clock - b) / .46)), f = e < 1 ? 1 - Math.pow(1 - e, 3) : 1, id = pic(x, s, last), was = b != null && x.was != null && clock < b;
          if (was) return spr(pic({ p: x.p, f: x.was, at: x.at }, s, last), q[0], q[1], 1, 1);
          if (x.p === 'gate' && x.f === 1 && !still && b != null && clock - b < 1.1) id = 'gate1a';
          if (x.keep) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .34; g.drawImage(GOLD, q[0] - 150, q[1] - 90, 300, 170); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
          if (x.idle) return spr(id, q[0], q[1], 1, .42);            /* ground the mist has taken back: it waits */
          if (x.under) spr(x.under, q[0], q[1], 1, 1);
          if (x.cut != null) { var aq = ART.s[id]; if (aq && x.cut > 0) { var yb = q[1] + (aq[1] - aq[3]) * K, yt = yb - aq[1] * K * x.cut; g.save(); g.beginPath(); g.rect(q[0] - 400, yt, 800, yb - yt + 2); g.clip(); spr(id, q[0], q[1], 1, 1); g.restore(); } if (x.over) spr(x.over, q[0], q[1], 1, 1); return; }
          spr(id, q[0], q[1], e < 1 ? .12 + .88 * f * (1 + .16 * Math.sin(e * 3.14)) : 1, (ghost && x.at[0] === cur[0] && x.at[1] === cur[1] ? .25 : lift && x.at[0] === lift[0] && x.at[1] === lift[1] ? .4 : choose && cur && String(x.at) !== String(cur) ? .32 : 1) * Math.min(1, e * 2.5));
        }]);
      });
      if (ghost) Q.push([cur[0] + cur[1] + .01, function () { var q = at(cur); var up = lift && R.at(s, lift); spr(pic({ p: hold, f: up ? up.f : s.age, at: cur }, s, last), q[0], q[1], 1, .78); }]);
      ppl.forEach(function (w) { Q.push([w.x + w.y, function () { var q = at([Math.max(s.rect ? -.5 : s.age === 1 ? .6 : -.5, w.x), w.y]); spr(w.i, q[0], q[1] + (still ? 0 : -Math.abs(Math.sin(w.w)) * 2.2), 1, 1); }]); });
      if (o.extra) o.extra(Q, PEN);      /* the night watch puts its own people on these streets (nagar-night.js) */
      Q.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (q) { q[1](); });
      puffs.forEach(function (w) { var f = w.t / w.l, r = w.r * (1 + f * 1.6); g.globalAlpha = Math.max(0, w.a * Math.sin(Math.min(1, f * 1.15) * 3.14)); g.drawImage(w.k, w.x - r, w.y - r, r * 2, r * 2); }); g.globalAlpha = 1;
      lay('#7f93bd', tint[0], 'multiply'); lay('#ffd9a0', tint[1], 'multiply'); lay('#c9a27a', tint[2], 'multiply'); lay('#241930', dusk, 'source-over'); if (o.over) o.over(PEN);
      if (tint[0] > .05 && !still) { g.strokeStyle = 'rgba(226,236,255,' + .42 * tint[0] + ')'; g.lineWidth = 1.7; g.beginPath(); for (i = 0; i < 260; i++) { var rx = (i * 137.5 + t * 210) % (WW + 200) - 100, ry = (i * 263.1 + t * (1250 + i % 5 * 90)) % (HH + 80) - 40; g.moveTo(rx, ry); g.lineTo(rx + 7, ry + 34); } g.stroke(); }
      /* a workplace with nobody to work in it says so, on itself */
      if (!o.bare) { var on = R.working(s); s.b.forEach(function (x) { if (!R.P[x.p].w || on.indexOf(x) >= 0) return; var q = at(x.at), r = Math.max(24, px(14)); g.fillStyle = '#14161A'; g.beginPath(); g.arc(q[0], q[1] - 6, r, 0, 7); g.fill(); var m = img('i-family'); if (m.ok) g.drawImage(m, q[0] - r * .95, q[1] - 6 - r * .8, r * 1.6, r * 1.6); g.fillStyle = '#FFC233'; font(r * 1.15); g.textAlign = 'center'; g.fillText('?', q[0] + r * .52, q[1] - 4); }); }
      plan(1);
      /* the one a child has pointed at, marked over the roofs: a pin, never only a line on the ground */
      if (cur && !hold && R.at(s, cur)) { p = at(cur); var pt = p[1] - 138 - (still ? 0 : Math.abs(Math.sin(t * 2.6)) * 8), pr = Math.max(17, px(11)); g.fillStyle = '#14161A'; g.beginPath(); g.moveTo(p[0], pt + pr * 2.4); g.lineTo(p[0] - pr * 1.12, pt); g.lineTo(p[0] + pr * 1.12, pt); g.closePath(); g.fill(); g.beginPath(); g.arc(p[0], pt - pr * .2, pr * 1.2, 0, 7); g.fill(); g.fillStyle = '#FFC233'; g.beginPath(); g.arc(p[0], pt - pr * .2, pr * .72, 0, 7); g.fill(); }
      /* the finger on the plot to tap: over the roofs, because the ground it points at is behind them */
      if (hint && point && !cur) { PAW = PAW || W.Path2D && W.IND_NAGAR_STAND && new W.Path2D(W.IND_NAGAR_STAND.HAND.match(/ d="([^"]+)"/)[1]); if (PAW) { p = at(hint); var pz = px(1) * 1.05; g.save(); g.translate(p[0] - 20 * pz, p[1] - 4 * pz + (still ? 0 : Math.abs(Math.sin(t * 2.6)) * 9 * pz)); g.scale(pz, pz); g.lineJoin = 'round'; g.lineWidth = 3.2; g.fillStyle = '#fff'; g.strokeStyle = '#14161A'; g.fill(PAW); g.stroke(PAW); g.restore(); } }
      if (cur && hold && o.words) { p = at(cur); var ws = o.words(hold, cur), y = p[1] + 66 + px(12), hh = px(27); ws.forEach(function (w, n) { font(px(14.5)); var tw = g.measureText(w[0]).width + px(20), x = Math.max((px(6) - V.x / V.k) + tw / 2, Math.min((CW - V.x) / V.k - px(6) - tw / 2, p[0])); g.fillStyle = w[1] ? '#8C2F1C' : '#14161A'; round(x - tw / 2, y + n * hh * 1.12 - hh / 2, tw, hh, hh * .42); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(w[0], x, y + n * hh * 1.12 + px(.6)); }); }
      fl.forEach(function (f) {
        if (f.t <= 0) return; var e = Math.min(1, f.t / .3), z = Math.min(1, (f.l - f.t) / .5), y = f.y - 60 - px(30) * (1 - Math.pow(1 - Math.min(1, f.t / f.l), 2)), h = Math.max(48, px(32)), tx = (f.n > 0 ? '+' : '−') + Math.abs(f.n), m = img(f.i); g.globalAlpha = Math.max(0, Math.min(e, z)); font(h * .62);
        var tw = g.measureText(tx).width + h * 1.35; g.fillStyle = f.n > 0 ? '#14161A' : '#8C2F1C'; round(f.x - tw / 2, y - h / 2, tw, h, h / 2); g.fill(); if (m.ok) g.drawImage(m, f.x - tw / 2 + h * .1, y - h * .42, h * .84, h * .84); g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(tx, f.x - tw / 2 + h * .98, y + h * .04); g.globalAlpha = 1;
      });
    }
    function crowd() {
      if (s && s.rect) {
        var z = s.rect, w4 = z[2] - z[0] + 1, m4 = o.bare ? 0 : Math.min(30, Math.round(s.F * 1.6));
        ppl = ppl.filter(function (p) { return p.x >= z[0] - .6 && p.x <= z[2] + .6 && p.y >= z[1] - .6 && p.y <= z[3] + .6; });
        while (ppl.length < m4) { var a4 = rnd() < .5; ppl.push({ i: 'p' + [0, 1, 2, 3, 4, 5, 7, 8][rnd() * 8 | 0], ax: a4, x: a4 ? z[0] - .4 + rnd() * (w4 - .2) : z[0] - .5 + (rnd() * (w4 + 1) | 0), y: a4 ? z[1] - .5 + (rnd() * (w4 + 1) | 0) : z[1] - .4 + rnd() * (w4 - .2), d: rnd() < .5 ? 1 : -1, v: .06 + rnd() * .07, w: rnd() * 6 }); }
        ppl.length = Math.min(ppl.length, m4); return;
      }
      var n = o.bare ? 0 : Math.min(26, Math.round((s ? s.F : 0) * 2.1)), lo = s && s.age === 1 ? .7 : -.4;
      while (ppl.length < n) { var ax = rnd() < .5; ppl.push({ i: 'p' + [0, 1, 2, 3, 4, 5, 7, 8][rnd() * 8 | 0], ax: ax, x: ax ? lo + rnd() * 3.8 : (s.age === 1 ? 1.5 : .5) + (rnd() * 4 | 0), y: ax ? -.5 + (rnd() * 6 | 0) : -.5 + rnd() * 5, d: rnd() < .5 ? 1 : -1, v: .06 + rnd() * .07, w: rnd() * 6 }); }
      ppl.length = Math.min(ppl.length, n);
    }
    function step(dt) {
      /* the ground has opened: the view draws back to it in half a second, it does not jump */
      if (ease) { ease[2] = Math.min(1, ease[2] + dt / .55); var u = 1 - Math.pow(1 - ease[2], 3), E = ease[0], T = ease[1], z1 = 1 / (1 / E.k + (1 / T.k - 1 / E.k) * u), m1 = T.k === E.k ? u : (z1 - E.k) / (T.k - E.k); V = { k: z1, x: E.x + (T.x - E.x) * m1, y: E.y + (T.y - E.y) * m1, d: T.d }; if (ease[2] >= 1) { V = T; ease = null; } if (o.sized) o.sized(); }
      t += dt; clock += dt; wet += (wetTo - wet) * Math.min(1, dt * 1.6); for (var i = 0; i < 3; i++) tint[i] += (tintTo[i] - tint[i]) * Math.min(1, dt * 2); dusk += Math.sign(duskTo - dusk) * Math.min(Math.abs(duskTo - dusk), dt * 1.5);
      ppl.forEach(function (p) {
        p.w += dt * 9; var z = rect(), k = p.ax ? 'x' : 'y', hi = (p.ax ? z[2] : z[3]) + .5, lo = s.rect ? (p.ax ? z[0] : z[1]) - .5 : p.ax && s.age === 1 ? .7 : -.5; p[k] += p.d * p.v * dt * 3; if (p[k] > hi || p[k] < lo) { p.d *= -1; p[k] = Math.max(lo, Math.min(hi, p[k])); }
        var c = p[k] + .5; if (Math.abs(c - Math.round(c)) < .012 && rnd() < .05 && (!p.ax || s.rect || s.age > 1 || p.x > 1.4)) { p[k] = Math.round(c) - .5; p.ax = !p.ax; p.d = rnd() < .5 ? 1 : -1; }
      });
      if (!o.bare) { var on = R.working(s); s.b.forEach(function (x) { if (x.p === 'kiln' && (x.f === 1 || x.f === 4 || x.f === 6 || x.f === 10) && on.indexOf(x) >= 0 && rnd() < dt * 5) { var q = at(x.at); puffs.push({ k: SMOKE, x: q[0] + 2, y: q[1] - 52, vx: 15 + rnd() * 10, vy: -34 - rnd() * 12, r: 9 + rnd() * 6, a: .34, t: 0, l: 3.4 }); } }); }
      late = late.filter(function (l) { if (clock < l[0]) return true; l[1](); return false; });
      puffs.forEach(function (p) { p.t += dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; }); puffs = puffs.filter(function (p) { return p.t < p.l; }); fl.forEach(function (f) { f.t += dt; }); fl = fl.filter(function (f) { return f.t < f.l; });
    }
    /* thirty pictures a second is plenty for a town at rest, and kind to an old phone */
    function loop(n) { if (dead) return; raf = W.requestAnimationFrame(loop); if (o.tick) o.tick(Math.min(.05, (n - lastT) / 1000 || 0)); var busy = o.busy || ease || fl.length || late.length || glow.length || puffs.length > 6 || Math.abs(dusk - duskTo) > .01; if (n - lastT < (busy ? 14 : 31)) return; step(Math.min(.05, (n - lastT) / 1000 || 0)); lastT = n; draw(); }
    function kick() { if (still && s) { wet = wetTo; tint = tintTo.slice(); dusk = duskTo; late.forEach(function (l) { l[1](); }); late = []; fl = []; puffs = []; } draw(); }
    function dust(c, n) { if (still) return; var q = at(c); for (var i = 0; i < n; i++) puffs.push({ k: DUST, x: q[0] + (rnd() - .5) * 170, y: q[1] + (rnd() - .2) * 50, vx: (rnd() - .5) * 60, vy: -12 - rnd() * 16, r: 18 + rnd() * 16, a: .5, t: 0, l: .9 + rnd() * .5 }); }
    function hit(e) { var r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) * V.d - V.x) / V.k, y = ((e.clientY - r.top) * V.d - V.y) / V.k, b = null, d = 1.12, z0 = rect(), i, j; for (i = z0[0]; i <= z0[2]; i++) for (j = z0[1]; j <= z0[3]; j++) { var q = at([i, j]), z = Math.abs(x - q[0]) / 118 + Math.abs(y - q[1]) / 59; if (z < d) { d = z; b = [i, j]; } } return b; }
    waiting.push(kick); var api = {
      size: size, draw: kick, at: at, hit: hit, pic: pic,
      /* where a plot is on the page, for a tap that is not a finger's: checks, and the coach */
      spot: function (c) { var r = cv.getBoundingClientRect(), q = at(c); return [r.left + (q[0] * V.k + V.x) / V.d, r.top + (q[1] * V.k + V.y) / V.d]; },
      show: function (st, q) { q = q || {}; draws = !still && !q.fresh && s && s.rect && st.rect && String(s.rect) !== String(st.rect); s = st; if (q.ground) ground = q.ground; if (q.last) last = q.last; if (q.fresh) { ppl = []; born = {}; fl = []; puffs = []; late = []; tint = [0, 0, 0]; tintTo = q.last === 'rains' ? [.3, 0, 0] : [0, q.last === 'summer' ? .2 : .06, 0]; wet = wetTo = q.last === 'rains' ? 1 : q.last === 'winter' ? .4 : .05; } crowd(); size(); },
      /* pick one up: `hold` then says where it would go */
      lift: function (c) { lift = c || null; }, get lifted() { return lift; },
      hold: function (h, c, t2) { hold = h; if (!h) lift = null; cur = c || null; hint = t2 === undefined ? hint : t2; kick(); }, hint: function (c, f) { hint = c; point = !!f; kick(); }, choose: function (v) { choose = v; hold = cur = hint = lift = null; kick(); }, cur: function () { return cur; },
      /* ground that has just opened shows itself for a moment */
      lit: function (list) { glow = still ? [] : list.map(function (c) { return [c, clock + 2.6]; }); kick(); },
      grew: function (c) { born[key(c)] = clock; dust(c, 16); kick(); },
      /* the neighbours copy: each keeps its old face until its turn comes, then dust, then the new one */
      copy: function (list, was) { list.forEach(function (c, i) { var x = R.at(s, c), w = clock + 1.1 + i * .2; if (!x || still) return; x.was = was; born[key(c)] = w; late.push([w, function () { dust(c, 12); delete x.was; if (o.pop) o.pop(i); }]); }); kick(); return still ? 0 : 1.1 + list.length * .2; },
      season: function (k, dry) { last = k; wetTo = k === 'rains' ? (dry ? .12 : 1) : k === 'winter' ? (dry ? .05 : .45) : 0; tintTo = k === 'rains' ? [dry ? .18 : .72, 0, dry ? .3 : 0] : k === 'winter' ? [0, .1, dry ? .22 : 0] : [0, .34, dry ? .38 : .1]; if (!still) late.push([clock + 1.7, function () { if (tintTo[0] > .3) tintTo[0] = .3; }]); kick(); },
      float: function (ev, icon) { if (still) return; ev.forEach(function (e, i) { var q = at(e.at); fl.push({ x: q[0], y: q[1], i: icon(e.r), n: e.n, t: -.35 - i * .1, l: 2.1 }); }); },
      dusk: function (v) { duskTo = v; kick(); },
      /* what the picture is doing now, for the checks: a canvas has no nodes to count */
      seen: function () { var land = Object.keys(born).filter(function (k) { return clock - born[k] < .9 && clock >= born[k]; }).length, m = s.b.filter(function (x) { return x.p === 'gate'; })[0]; return { people: ppl.length, float: fl.map(function (f) { return f.n; }), lit: glow.filter(function (w) { return w[1] > clock; }).length, dust: puffs.length, landing: still ? 0 : land, still: !!still, dusk: dusk, great: m ? (m.id || m.p + m.f) + '|' + (m.under || '') + '|' + (m.cut || '') + '|' + (m.over || '') : '' }; },
      destroy: function () { dead = true; W.cancelAnimationFrame(raf); var i = waiting.indexOf(kick); if (i >= 0) waiting.splice(i, 1); if (ro) ro.disconnect(); else W.removeEventListener('resize', size); }
    };
    var ro = W.ResizeObserver ? new W.ResizeObserver(size) : null; if (ro) ro.observe(cv); else W.addEventListener('resize', size);
    if (!still) raf = W.requestAnimationFrame(loop);
    return api;
  }
  W.IND_NAGAR_TOWN = { make: Town, shelf: shelf, img: img, pic: pic, path: PATH };
})(window);
