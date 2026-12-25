/* Sabhyata, age five: the rules of the herd in the rice (docs/35). It plays in Node: tools/check-nagar.js herd.
   Dusk over nine rice fields below the forest. Elephants have come down to eat, and Rudrama Devi has a horse. This one is live.
     a herd                 RUNS STRAIGHT AWAY FROM HER HORSE when it comes near, all of them together; left alone, it walks to the nearest rice
     rice                   is eaten where they stand and trampled where they run. When a field is gone its lamp goes out
     the way home           is an opening in the forest. Near it they smell the trees and go by themselves
     when it is dark        a herd that is still out eats all night: two fields
     a mother with a calf   turns round if the horse comes too close, and the horse shies
     two herds that meet    become one, and they walk towards each other. One big herd is slower and braver: the horse has to come much closer
   Once in the battle the drummers come and stand where the child says; no elephant goes near them.
   Nothing is random and time goes in equal steps, so the same riding always ends the same way. */
(function (W) {
  'use strict';
  var LAMPS = 9, DT = 1 / 30, X = 15.4, Y0 = -11.6, Y1 = 9.7, NEAR = 6.6, BOLD = 3.0, MAD = 3.1, LONG = 75;
  /* the country, the same every evening: x to the right, y up. Nine fields [x, y, half wide, half deep]; what nobody walks through [x, y, wide, deep] */
  var FIELDS = [[-10, 5, 2.5, 1.7], [-4, 5, 2.4, 1.7], [9.5, 5, 2.6, 1.7], [-12, .3, 2.4, 1.7], [-5.6, .3, 2.5, 1.7], [12, .3, 2.4, 1.7], [-9.6, -4.6, 2.5, 1.7], [-3, -4.6, 2.4, 1.7], [9.4, -4.6, 2.6, 1.7]];
  var SOLID = [[3.4, .2, 4.0, 2.5]];
  /* evening by evening. gate: the middle of the opening and how wide it is. rock: more to go round. herds: [x, y, how many, 1 if one is a mother with a calf, seconds before they come out] */
  var EVES = [
    { gate: [0, 3.2], at: [-5, -8.4], rock: [], herds: [[2.6, -8.4, 3]] },
    { gate: [-13, 2.2], rock: [[2.6, 6.2, 1.5, 1.2]], herds: [[12.5, -9, 3]] },
    { gate: [2.6, 2.4], rock: [[-1, 8, 1.4, 1.1], [6.6, 8, 1.4, 1.1]], herds: [[-14, -9.4, 2, 1]] },
    { gate: [14, 2.4], rock: [[4.6, 7.4, 1.5, 1.2]], herds: [[-9, -9.8, 3], [13, -9.8, 3, 0, 11]] },
    { gate: [2.6, 2.2], at: [-.6, -7], join: 1, rock: [[-.8, 8.2, 1.4, 1.1], [3, -4.6, 1.6, 1.2]], herds: [[-5, -9.8, 3], [8, -9.8, 3, 0, 6]] }
  ];
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function start(o) { o = o || {}; return open({ n: o.easy ? 3 : EVES.length, i: 0, calls: o.more ? 2 : 1, lamps: LAMPS, slow: o.easy ? .82 : 1, f: FIELDS.map(function () { return 1; }) }); }
  function eve(q) { return EVES[q.i]; }
  /* the rice that still stands gets up again by the next evening; what is gone is gone */
  function open(q) {
    q.f = q.f.map(function (v) { return v > 0 ? 1 : 0; }); q.t = 0; q.k = 0; q.drum = null; q.over = false; q.log = []; q.h = { x: -1, y: -7, tx: -1, ty: -7, a: Math.PI / 2, shy: 0, sx: 0, sy: 0, go: 0 }; q.e = []; q.map = null; if (!eve(q)) return q; q.h.x = q.h.tx = eve(q).at ? eve(q).at[0] : 3; q.h.y = q.h.ty = eve(q).at ? eve(q).at[1] : -4.2;
    q.g = eve(q).herds.map(function (d, g) { var n = d[2] + (d[3] ? 1 : 0), i; for (i = 0; i < n; i++) q.e.push({ x: d[0] + (i % 2 ? 1 : -1) * .9, y: d[1] + (i > 1 ? -1.1 : .4), vx: 0, vy: 0, a: Math.PI / 2, g: g, k: d[3] && !i ? 'mother' : d[3] && i === n - 1 ? 'calf' : 'cow', home: 0 }); return { wait: d[4] || 0, run: 0, calm: 9, x: d[0], y: d[1], dx: 0, dy: 0, n: n, home: 0, bold: 0, to: -1 }; }); mid(q); return q;
  }
  function solids(q) { return SOLID.concat(eve(q).rock); }
  function out(S, p, r) { for (var i = 0; i < S.length; i++) { var a = S[i][2] + r, b = S[i][3] + r, x = (p.x - S[i][0]) / a, y = (p.y - S[i][1]) / b, d = hyp(x, y); if (d < 1) { if (d < .01) { x = 0; y = -1; d = 1; } p.x = S[i][0] + x / d * a; p.y = S[i][1] + y / d * b; } } }
  function inGate(q, x) { var g = eve(q).gate; return Math.abs(x - g[0]) < g[1]; }
  function edge(q, p, r, free) { p.x = Math.max(-X, Math.min(X, p.x)); p.y = Math.max(Y0, p.y); if (p.y > Y1 - r && !(free && inGate(q, p.x))) p.y = Y1 - r; }
  function mid(q) { q.g.forEach(function (g, n) { var c = 0, x = 0, y = 0; q.e.forEach(function (e) { if (e.g === n && !e.home) { c++; x += e.x; y += e.y; } }); g.n = c; if (c) { g.x = x / c; g.y = y / c; } else g.home = 1; }); }
  function at(q, x, y) { for (var i = 0; i < 9; i++) if (q.f[i] > 0 && Math.abs(x - FIELDS[i][0]) < FIELDS[i][2] && Math.abs(y - FIELDS[i][1]) < FIELDS[i][3]) return i; return -1; }
  function reach(g) { return g.bold ? API.BOLD : NEAR; }
  /* the push one herd feels from the horse and the drums: which way, and how hard. This is the arrow on the page */
  function push(q, g, hx, hy) { var R = reach(g), dx = g.x - hx, dy = g.y - hy, d = Math.max(.01, hyp(dx, dy)), k = q.h.shy > 0 ? 0 : Math.max(0, 1 - d / R), fx = dx / d * k, fy = dy / d * k; if (q.drum) { var ex = g.x - q.drum[0], ey = g.y - q.drum[1], z = Math.max(.01, hyp(ex, ey)), m = Math.max(0, 1 - z / 5.4) * 2.6; fx += ex / z * m; fy += ey / z * m; } d = hyp(fx, fy); return d < .02 ? [0, 0, 0] : [fx / d, fy / d, Math.min(1, d)]; }
  function rice(q, g) { var b = -1, m = 1e9; FIELDS.forEach(function (f, i) { if (q.f[i] <= 0) return; var d = hyp(f[0] - g.x, (f[1] - g.y) * 1.15); if (d < m) { m = d; b = i; } }); return b; }
  function step(q) {
    if (q.over) return q; var h = q.h, S = solids(q), v = 7.6 * DT, d, ev = eve(q); q.t += DT; q.k++;
    if (h.shy > 0) { h.shy -= DT; h.x += h.sx * v * .9; h.y += h.sy * v * .9; h.a = Math.atan2(h.sy, h.sx); h.tx = h.x; h.ty = h.y; h.go = 1; } else { var ax = h.tx - h.x, ay = h.ty - h.y; d = hyp(ax, ay); h.go = d > .12 ? 1 : 0; if (d > .02) { h.x += ax / d * Math.min(d, v); h.y += ay / d * Math.min(d, v); if (d > .12) h.a = Math.atan2(ay, ax); } } out(S, h, .55); edge(q, h, .5);
    /* two herds that meet are one herd from then on */
    if (q.g.length > 1 && !q.g[0].home && !q.g[1].home && hyp(q.g[0].x - q.g[1].x, q.g[0].y - q.g[1].y) < 4.4) { q.e.forEach(function (e) { e.g = 0; }); q.g[1].home = 1; q.g[1].n = 0; q.g[0].bold = 1; q.log.push('join'); mid(q); }
    q.g.forEach(function (g, n) {
      if (g.home) return; if (g.wait > 0) { g.wait -= DT; if (hyp(g.x - h.x, g.y - h.y) > reach(g)) return; g.wait = 0; } var p = push(q, g, h.x, h.y), sp, tx, ty, L = q.e.filter(function (e) { return e.g === n && !e.home; }), gx = ev.gate[0], near = hyp(g.x - gx, g.y - Y1) < 4.2, run = false;
      L.forEach(function (e) { if (e.k === 'mother' && h.shy <= 0 && hyp(e.x - h.x, e.y - h.y) < MAD) { h.shy = 1.5; d = Math.max(.01, hyp(h.x - e.x, h.y - e.y)); h.sx = (h.x - e.x) / d; h.sy = (h.y - e.y) / d; q.log.push('mad'); } });
      if (near && p[2] < .75) { tx = gx - g.x; ty = Y1 + 3 - g.y; d = hyp(tx, ty); tx /= d; ty /= d; sp = 2.4; run = true; } else if (p[2]) { tx = p[0]; ty = p[1]; sp = (1.5 + 3.1 * Math.min(1, p[2] * 1.7)) * (g.bold ? .72 : 1); run = true; g.calm = 0; } else { g.calm += DT; g.to = rice(q, g); var o2 = ev.join ? q.g[1 - n] : null; if (g.calm < 1.1 || g.to < 0) { tx = ty = 0; sp = 0; } else { var f = o2 && !o2.home && !(o2.wait > 0) && hyp(o2.x - g.x, o2.y - g.y) < 10.5 ? [o2.x, o2.y] : FIELDS[g.to]; tx = f[0] - g.x; ty = f[1] - g.y; d = hyp(tx, ty); sp = d < .7 ? 0 : 1.15; if (d) { tx /= d; ty /= d; } } } g.run = run ? 1 : 0; g.dx = tx; g.dy = ty; sp *= q.slow; g.sp = sp;
      L.forEach(function (e) { var ux = tx * sp + (g.x - e.x) * .55, uy = ty * sp + (g.y - e.y) * .55, k = Math.min(1, DT * 5); L.forEach(function (o) { if (o === e) return; var ox = e.x - o.x, oy = e.y - o.y, z = Math.max(.05, hyp(ox, oy)); if (z < 1.75) { ux += ox / z * (1.75 - z) * 2.6; uy += oy / z * (1.75 - z) * 2.6; } }); e.vx += (ux - e.vx) * k; e.vy += (uy - e.vy) * k; e.x += e.vx * DT; e.y += e.vy * DT; if (hyp(e.vx, e.vy) > .35) e.a = Math.atan2(e.vy, e.vx); out(S, e, .75); edge(q, e, .2, 1); if (e.y > Y1 + 1) { e.home = 1; q.log.push('home'); } });
    }); mid(q);
    q.e.forEach(function (e) { if (e.home) return; var i = at(q, e.x, e.y); if (i < 0) return; q.f[i] -= DT * (e.k === 'calf' ? .5 : 1) * (q.g[e.g].run ? .075 : .04); if (q.f[i] <= 0) { q.f[i] = 0; q.lamps--; q.map = null; q.log.push('field' + i); } });
    var late = q.t > LONG; if (q.g.every(function (g) { return g.home; }) || late || !q.lamps) { q.over = true;
      /* dark: a herd that is still out eats all night, two fields of it */
      if (late) q.g.forEach(function (g) { if (g.home) return; for (var k = 0; k < 2; k++) { var i = rice(q, g); if (i >= 0) { q.f[i] = 0; q.lamps--; q.log.push('field' + i); } } }); q.log.push('over'); } return q;
  }
  function go(q, x, y) { if (q.h.shy > 0) return; q.h.tx = Math.max(-X, Math.min(X, x)); q.h.ty = Math.max(Y0, Math.min(Y1, y)); }
  function drum(q, x, y) { if (!q.calls || q.drum) return false; var p = { x: x, y: y }; out(solids(q), p, .8); edge(q, p, .6); q.drum = [p.x, p.y]; q.calls--; return true; }
  /* the shortest way home from anywhere, round the water and, if it can be done, round the rice */
  var GX = 63, GY = 45, C = .5;
  function map(q) {
    if (q.map) return q.map; var D = [], K = [], S = solids(q), i, j, H = [], g = eve(q).gate; for (j = 0; j < GY; j++) for (i = 0; i < GX; i++) { var x = (i - 31) * C, y = Y0 + j * C, c = 1; S.forEach(function (s) { var a = hyp((x - s[0]) / (s[2] + 1.5), (y - s[1]) / (s[3] + 1.5)); if (a < 1) c = 1e6; else if (a < 1.35) c += 1.2; }); FIELDS.forEach(function (f, n) { if (q.f[n] <= 0) return; var a = Math.max(0, Math.abs(x - f[0]) - f[2]), b = Math.max(0, Math.abs(y - f[1]) - f[3]), z = Math.max(a, b); if (!z) c += 7; else if (z < 1.2) c += 2.5; }); K.push(c); D.push(1e9); }
    for (i = 0; i < GX; i++) if (Math.abs((i - 31) * C - g[0]) < g[1] - .6) { D[(GY - 3) * GX + i] = 0; H.push((GY - 3) * GX + i); } var B = [H], b = 0; while (b < B.length) { var L = B[b] || []; for (i = 0; i < L.length; i++) { var u = L[i]; if (Math.floor(D[u]) !== b && D[u] !== b) continue; var ux = u % GX, uy = (u / GX) | 0; for (j = 0; j < 8; j++) { var ox = [1, -1, 0, 0, 1, 1, -1, -1][j], oy = [0, 0, 1, -1, 1, -1, 1, -1][j], vx = ux + ox, vy = uy + oy; if (vx < 0 || vy < 0 || vx >= GX || vy >= GY) continue; var w = vy * GX + vx, z = D[u] + K[w] * (j > 3 ? 1.414 : 1); if (z < D[w] && z < 5e5) { D[w] = z; var f = Math.floor(z); (B[f] = B[f] || []).push(w); } } } b++; } return (q.map = D);
  }
  function dist(q, x, y) { var i = Math.round(x / C) + 31, j = Math.round((y - Y0) / C); if (i < 0 || j < 0 || i >= GX || j >= GY) return 1e9; return map(q)[j * GX + i]; }
  function way(q, g) { var b = null, m = 1e12, k; for (k = 0; k < 32; k++) { var a = k * Math.PI / 16, v = dist(q, g.x + Math.cos(a) * 1.5, g.y + Math.sin(a) * 1.5) + dist(q, g.x + Math.cos(a) * 3, g.y + Math.sin(a) * 3); if (v < m) { m = v; b = a; } } return b; }
  /* where to ride now: which herd, where to stand behind it, and the next bit of road there that does not frighten it the wrong way */
  function tip(q) {
    var b = -1, m = 1e9, h = q.h; q.g.forEach(function (g, n) { if (g.home) return; var v = dist(q, g.x, g.y); if (q.last === n) v -= 12; if (g.wait > 0) v += 500; else { var i = at(q, g.x, g.y); if (i >= 0 && q.f[i] < .55 && !g.run) v -= 100; } if (v < m) { m = v; b = n; } }); if (b < 0) return null; q.last = b; var g = q.g[b], a = way(q, g), R = reach(g), mum = q.e.some(function (e) { return e.g === b && e.k === 'mother' && !e.home; }), r = mum ? 4.7 : R * .56, s = { herd: b, x: g.x - Math.cos(a) * r, y: g.y - Math.sin(a) * r, way: a }, p = { x: s.x, y: s.y }; out(solids(q), p, .6); edge(q, p, .5); s.x = p.x; s.y = p.y;
    var ha = Math.atan2(h.y - g.y, h.x - g.x), sa = a + Math.PI, da = Math.atan2(Math.sin(sa - ha), Math.cos(sa - ha)), hd = hyp(h.x - g.x, h.y - g.y); s.nx = s.x; s.ny = s.y; if (Math.abs(da) > .55) { var o = ha + (da > 0 ? 1 : -1) * Math.min(Math.abs(da), .7), ro = R + 1; if (hd < R * .9) ro = R + 1.6; s.nx = g.x + Math.cos(o) * ro; s.ny = g.y + Math.sin(o) * ro; if (s.ny < Y0 || Math.abs(s.nx) > X) { s.nx = Math.max(-X, Math.min(X, s.nx)); s.ny = Math.max(Y0, s.ny); } } return s;
  }
  function copy(q) { var z = JSON.parse(JSON.stringify(q, function (k, v) { return k === 'map' ? null : v; })); return z; }
  var API = W.IND_NAGAR_HERD = { LAMPS: LAMPS, DT: DT, FIELDS: FIELDS, SOLID: SOLID, EVES: EVES, X: X, Y0: Y0, Y1: Y1, NEAR: NEAR, BOLD: BOLD, MAD: MAD, LONG: LONG, start: start, open: open, eve: eve, solids: solids, step: step, go: go, drum: drum, push: push, reach: reach, tip: tip, way: way, at: at, copy: copy };
  if (typeof module !== 'undefined' && module.exports) module.exports = W.IND_NAGAR_HERD;
})(typeof window !== 'undefined' ? window : {});
