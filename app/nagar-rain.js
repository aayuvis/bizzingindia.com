/* Sabhyata, age two: the seven days of rain (docs/35, the seven days of rain). This file is the streams, the ditches and the walking, and
   nothing that draws: tools/check-nagar.js plays it in Node. nagar-stand2.js is the picture and the screen.
   One rule for the water: it runs down its own course until it meets a ditch, and then it takes the ditch. So where it will run is known
   before a ditch is dug, and the page can say so (`plan`). One rule for the people: they walk to the hill, and never through water. The road each
   of them would take is always known too, and the place where the water cuts it (`road`, `cut`). Nothing here is random. Whoever cannot get there by
   evening is fetched in the night, wet and safe. Nobody is ever lost.
   Places are in units: x to the right, y from the hill (0) to the river (32). Two cells to a unit. */
(function (W) {
  'use strict';
  var N = 64, M = N * N, WIDE = 1.05, CUT = 4000, WAIT = 130, DIGS = 3;
  /* the four dry beds, all of them going down to the river */
  var BED = [[[4.5, 13.2], [3.6, 20], [4.2, 32]], [[12, 15], [11, 21], [12.4, 32]], [[20.4, 16], [21.6, 22], [20.6, 32]], [[27.6, 13], [28.8, 21], [27.8, 32]]];
  /* the streams, and the way each takes if nobody helps it. e and f are old spill-ways: water only finds them when the bed beside them is choked.
     nagar-stand2's painting was made with these same lines in it */
  var RUN = { a: [[0, 9.2], [6, 9.8], [14, 10.9], [22, 11.8], [27.6, 13.4]], b: [[32, 8.4], [25, 8.6], [17, 9.2], [11, 10.3], [12, 15]], c: [[0, 6.9], [8, 7.2], [12.6, 7.7], [14.6, 9.2]], d: [[32, 6.6], [24, 6.9], [19.6, 7.5], [17.6, 9]], e: [[4.1, 17.2], [8, 18.6], [11.1, 20.6]], f: [[28.2, 17.6], [24.4, 19], [21.5, 21.4]] };
  var ON = { a: ['B3', 27.6, 13.4], b: ['B1', 12, 15], c: ['a', 15.4, 11.1], d: ['b', 17.3, 9.2], e: ['B1', 11.1, 20.6], f: ['B2', 21.5, 21.4] };
  /* nine to bring in: where each waits, the day it reaches the plain, and what it is */
  var WHO = [
    { id: 'cows', x: 16.4, y: 27, day: 1 }, { id: 'potter', x: 24.6, y: 26.4, day: 2 }, { id: 'calves', x: 7.6, y: 25.4, day: 3 }, { id: 'cart', x: 17, y: 24.4, day: 3 },
    { id: 'family', x: 8, y: 22.6, day: 4 }, { id: 'buffalo', x: 24.8, y: 24, day: 5 }, { id: 'drum', x: 16.4, y: 19.4, day: 6 }, { id: 'babies', x: 8, y: 16.6, day: 6 }, { id: 'elders', x: 23.6, y: 17.4, day: 7 }];
  /* the seven days: which streams run, how high the river stands, and what comes down: a tree or rocks across a bed, or a bank that slips into
     whatever ditch the child has made on that side. (kind, x, y, half-length, half-width, the bed it chokes, the spill-way) */
  var DAY = [
    { q: 'a', river: 30.8 }, { q: 'ab', river: 30.2 }, { q: 'ab', river: 28.9, fall: ['tree', 3.7, 19, 1.9, .8, 'B0', 'e'] }, { q: 'abc', river: 27.2 },
    { q: 'abc', river: 25.6, fall: ['rocks', 28.6, 19.4, 1.8, .9, 'B3', 'f'] }, { q: 'abc', river: 24, fall: ['mud', 4.7, 11.7, 1.9, .8] }, { q: 'abcd', river: 22.4, fall: ['mud', 27.6, 11.2, 1.9, .8] }];

  /* one good ditch for each day: what the cowherds dig in the night if somebody was left out, so that no morning starts from a muddle */
  var SHOW = [[[4.8, 9.7], [4.4, 13.6]], [[27.7, 8.5], [27.7, 13.4]], [[4, 15.9], [1.6, 17.6], [1.5, 20], [3.7, 21.8]], [[3, 7], [2.8, 9.5]], [[28.3, 16.6], [30.7, 18.2], [30.8, 20.4], [28.6, 22.2]], [[2, 6.9], [1.8, 9.4], [1.7, 11.7], [2.5, 13.5], [4, 15]], [[30.1, 6.7], [30.3, 11.2], [29.6, 13.4], [28.2, 15.4]]], GOOD = null;

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  /* a line on the land: its points, and how far along it each of them is */
  function line(id, kind, P) { var L = [0], i; for (i = 1; i < P.length; i++) L.push(L[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { id: id, kind: kind, P: P, L: L, len: L[L.length - 1] }; }
  /* the nearest place on it: how far off, how far along, and where */
  function near(C, x, y, from, to) {
    var b = { d: 1e9 }, i, P = C.P; from = from || 0; if (to == null) to = C.len;
    for (i = 1; i < P.length; i++) { var l = C.L[i] - C.L[i - 1]; if (!l || C.L[i] < from || C.L[i - 1] > to) continue; var dx = (P[i][0] - P[i - 1][0]) / l, dy = (P[i][1] - P[i - 1][1]) / l, t = clamp((x - P[i - 1][0]) * dx + (y - P[i - 1][1]) * dy, Math.max(0, from - C.L[i - 1]), Math.min(l, to - C.L[i - 1])), a = P[i - 1][0] + dx * t, c = P[i - 1][1] + dy * t, d = hyp(x - a, y - c); if (d < b.d) b = { d: d, s: C.L[i - 1] + t, x: a, y: c, c: C.id }; }
    return b;
  }
  function spot(C, s) { for (var i = 1; i < C.P.length - 1 && C.L[i] < s; i++); var t = clamp((s - C.L[i - 1]) / (C.L[i] - C.L[i - 1] || 1), 0, 1); return [C.P[i - 1][0] + (C.P[i][0] - C.P[i - 1][0]) * t, C.P[i - 1][1] + (C.P[i][1] - C.P[i - 1][1]) * t]; }
  /* where two lines cross: how far along each */
  function cross(A, B) {
    var out = [], i, j; for (i = 1; i < A.P.length; i++) for (j = 1; j < B.P.length; j++) { var p = A.P[i - 1], r = [A.P[i][0] - p[0], A.P[i][1] - p[1]], q = B.P[j - 1], s = [B.P[j][0] - q[0], B.P[j][1] - q[1]], z = r[0] * s[1] - r[1] * s[0]; if (Math.abs(z) < 1e-9) continue; var t = ((q[0] - p[0]) * s[1] - (q[1] - p[1]) * s[0]) / z, u = ((q[0] - p[0]) * r[1] - (q[1] - p[1]) * r[0]) / z; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) out.push([A.L[i - 1] + t * (A.L[i] - A.L[i - 1]), B.L[j - 1] + u * (B.L[j] - B.L[j - 1])]); }
    return out;
  }
  function start(o) {
    o = o || {}; var s = { day: 0, easy: !!o.easy, C: {}, ditch: [], n: 0, fall: [], who: [], left: 0, t: 0, phase: 'day', wiped: 0 }, k;
    BED.forEach(function (P, i) { s.C['B' + i] = line('B' + i, 'bed', P); }); for (k in RUN) s.C[k] = line(k, k < 'e' ? 'run' : 'spill', RUN[k]);
    for (k in ON) s.C[k].to = [ON[k][0], near(s.C[ON[k][0]], ON[k][1], ON[k][2]).s];
    s.who = WHO.map(function (a) { return { id: a.id, x: a.x, y: a.y, day: a.day, at: 'wait' }; }); morning(s); return s;
  }
  function river(s) { return DAY[s.day].river; }
  function hands(s) { return DIGS + (s.easy ? 2 : 0); }
  function mend(s) { if (!GOOD) { GOOD = [{ ditch: [], fall: [], n: 0 }]; for (var g = start({}), d = 0; d < 6; d++) { dig(g, SHOW[d]); g.who.forEach(function (a) { a.at = a.day <= d + 1 ? 'in' : 'wait'; }); GOOD.push({ ditch: g.ditch.slice(), fall: g.fall.slice(), n: g.n }); g.day++; morning(g); } } var m = GOOD[s.day]; s.ditch = m.ditch.slice(); s.fall = m.fall.slice(); s.n = Math.max(s.n, m.n); }
  function morning(s) {
    var f = DAY[s.day].fall; s.wiped = 0;
    if (f) { f = f.slice(); if (f[0] === 'mud') { var left = f[1] < 16, x = null; s.ditch.forEach(function (d) { for (var u = 0; u < d.len; u += .2) { var p = spot(d, u); if (Math.abs(p[1] - f[2]) < .3 && p[0] < 16 === left) x = p[0]; } }); if (x != null) f[1] = clamp(x, 2.4, 29.6); s.fall.push(f); s.ditch = s.ditch.filter(function (d) { for (var u = 0; u < d.len; u += .2) if (inside(f, spot(d, u))) { s.wiped++; return false; } return true; }); for (var n = -1; n !== s.wiped;) { n = s.wiped; s.ditch = s.ditch.filter(function (d) { if (!d.to || course(s, d.to[0])) return true; s.wiped++; return false; }); } } else s.fall.push(f); }   /* and whatever ran into it is gone too */
    s.left = hands(s); s.t = 0; s.since = 0; s.phase = 'day'; s.keep = { ditch: s.ditch.slice(), who: s.who.map(function (a) { return Object.assign({}, a); }) }; if (!sane(look(s), river(s)) && !s.mended) { s.mended = true; s.fall.pop(); mend(s); morning(s); }
  }
  function inside(f, p) { return hyp((p[0] - f[1]) / f[3], (p[1] - f[2]) / f[4]) < 1; }
  /* nobody digs through a tree: the line goes round it */
  function round(s, p) { s.fall.forEach(function (f) { var dx = (p[0] - f[1]) / (f[3] + .25), dy = (p[1] - f[2]) / (f[4] + .25), r = hyp(dx, dy); if (r < 1) { if (r < .02) { dx = f[1] < 16 ? -1 : 1; dy = 0; r = 1; } p = [f[1] + dx / r * (f[3] + .25), f[2] + dy / r * (f[4] + .25)]; } }); return p; }
  function course(s, id) { return s.C[id] || s.ditch.filter(function (d) { return d.id === id; })[0]; }

  /* the way one stream runs, from where it comes in to the river: the places it passes, and the pieces of course it takes */
  function follow(s, src) {
    var c = src, u = 0, P = [], bits = [], run = 0, r = river(s), g = 0, i;
    function put(p) { var l = P[P.length - 1]; if (l) { var d = hyp(p[0] - l[0], p[1] - l[1]); if (d < .02) return; run += d; } P.push([p[0], p[1], run]); }
    while (g++ < 30) {
      var C = course(s, c), end = C.len, to = C.to || null, wet = false; if (to) to = [to[0], to[1]];
      s.ditch.forEach(function (d) { if (d.id === c || C.n && d.n < C.n) return; (d.meets[c] || []).forEach(function (m) { if (m[0] > u - .05 && m[0] <= end + .05) { end = Math.min(end, m[0]); to = [d.id, m[1]]; } }); });
      s.fall.forEach(function (f) { if (f[5] !== c) return; var q = near(C, RUN[f[6]][0][0], RUN[f[6]][0][1]).s; if (q >= u - .05 && q < end) { end = q; to = [f[6], 0]; } else if (u > q && u < near(C, f[1], f[2] + f[4]).s + .25) { end = u; to = [f[6], 0]; } });
      var a = spot(C, u), b = spot(C, end), Q = [a]; for (i = 1; i < C.P.length - 1; i++) if (C.L[i] > u && C.L[i] < end) Q.push(C.P[i]); Q.push(b);
      for (i = 0; i < Q.length && !wet; i++) { if (i && Q[i][1] > r) { var k = (r - Q[i - 1][1]) / (Q[i][1] - Q[i - 1][1]); if (k > 0) put([Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * k, r]); wet = true; } else if (Q[i][1] > r) wet = true; else put(Q[i]); }
      bits.push([c, u, end]); if (wet || !to) break; c = to[0]; u = to[1];
    }
    return { k: src, P: P, bits: bits };
  }
  function stamp(P, w, f) { for (var i = 1; i < P.length; i++) { var a = P[i - 1], b = P[i], l = hyp(b[0] - a[0], b[1] - a[1]) || 1e-6, dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, x0 = Math.max(0, Math.floor(2 * (Math.min(a[0], b[0]) - w))), x1 = Math.min(N - 1, Math.ceil(2 * (Math.max(a[0], b[0]) + w))), y0 = Math.max(0, Math.floor(2 * (Math.min(a[1], b[1]) - w))), y1 = Math.min(N - 1, Math.ceil(2 * (Math.max(a[1], b[1]) + w))); for (var j = y0; j <= y1; j++) for (var k = x0; k <= x1; k++) { var x = (k + .5) / 2 - a[0], y = (j + .5) / 2 - a[1], t = clamp(x * dx + y * dy, 0, l), d = hyp(x - dx * t, y - dy * t); if (d < w) f(j * N + k, d, dx, dy, (a[2] || 0) + t); } } }
  /* the whole plain, as it is now or as it would be: the streams, what is wet, and how far every place is from the hill. Walking close to water
     counts as further, and through it as much further, so one map gives everybody's road and the place where it is cut */
  var ST = [[1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [-1, 1, 14], [1, -1, 14], [-1, -1, 14]];
  function look(s, lim) {
    var L = { routes: DAY[s.day].q.split('').map(function (k) { return follow(s, k); }), wet: new Uint8Array(M), far: new Int32Array(M) }, cost = new Int16Array(M).fill(10), i, j, c, r = river(s), Q = [], n = 0, top = 0;
    L.routes.forEach(function (R) { stamp(R.P, 2.4, function (c, d) { if (d < WIDE) L.wet[c] = 1; else if (cost[c] < 30) cost[c] = 30; }); });
    for (j = Math.floor(r * 2); j < N; j++) for (i = 0; i < N; i++) L.wet[j * N + i] = 1;
    s.fall.forEach(function (f) { for (j = 0; j < N; j++) for (i = 0; i < N; i++) if (inside(f, [(i + .5) / 2, (j + .5) / 2])) cost[j * N + i] = 200; });
    L.far.fill(1 << 28); function push(c, d) { L.far[c] = d; (Q[d] = Q[d] || []).push(c); if (d > top) top = d; }
    for (i = 10; i < 54; i++) push(9 * N + i, 0);
    for (n = 0; n <= top && !(n > lim); n++) { var B = Q[n]; if (!B) continue; Q[n] = null; for (i = 0; i < B.length; i++) { c = B[i]; if (L.far[c] !== n) continue; var x = c % N, y = (c - x) / N; for (j = 0; j < 8; j++) { var e = ST[j], a = x + e[0], b = y + e[1]; if (a < 1 || b < 9 || a > N - 2 || b > N - 1) continue; var m = b * N + a, d = n + Math.round((L.wet[m] ? CUT / 2 : cost[m]) * e[2] / 10); if (d < L.far[m]) push(m, d); } } }
    s.now = L; return L;
  }
  function cell(x, y) { return clamp(Math.floor(y * 2), 0, N - 1) * N + clamp(Math.floor(x * 2), 0, N - 1); }
  /* the road from a place to the hill: its places, and the first one that is under water, if there is one */
  function road(L, x, y) {
    var c = cell(x, y), P = [], cut = null, g = 0; while (L.far[c] > 0 && g++ < 300) { var b = c, m = L.far[c], i = c % N, j = (c - i) / N; ST.forEach(function (e) { var a = i + e[0], d = j + e[1]; if (a < 0 || d < 0 || a >= N || d >= N) return; var q = d * N + a; if (L.far[q] < m) { m = L.far[q]; b = q; } }); if (b === c) break; c = b; var p = [(c % N + .5) / 2, (Math.floor(c / N) + .5) / 2]; if (L.wet[c] && !cut) cut = p; P.push(p); }
    P.push([P.length ? P[P.length - 1][0] : x, 3.6]); return { P: P, cut: cut };
  }
  function dryAt(L, a) { return L.far[cell(a.x, a.y)] < CUT / 2; }
  function due(s) { return s.who.filter(function (a) { return a.day <= s.day + 1 && (a.at === 'wait' || a.at === 'go'); }); }

  /* every stream comes to the river. A ditch that would send one round in a ring is not dug */
  function sane(L, r) { return L.routes.every(function (R) { var p = R.P[R.P.length - 1]; return p && p[1] > r - 1.2 && R.bits.length < 14; }); }

  /* where the streams are now, or the beds: the nearest place on them */
  function onWater(s, p, L) { var b = { d: 1e9 }; (L || s.now).routes.forEach(function (R) { R.bits.forEach(function (z) { var q = near(course(s, z[0]), p[0], p[1], z[1], z[2]); if (q.d < b.d) b = q; }); }); return b; }
  function onBed(s, p) { var b = { d: 1e9 }; BED.forEach(function (x, i) { var q = near(s.C['B' + i], p[0], p[1]); if (q.d < b.d) b = q; }); return b; }
  /* what a line drawn by a finger would do, before anything is dug. ok, or why not: `start` (it does not touch the water), `end` (it goes nowhere),
     `up` (water does not run uphill). The line is forgiven a good deal: it may begin a little off the stream, run a little past the bed, or be drawn
     from the bed up to the water */
  function plan(s, pts, lim) {
    var P = [], i, a, b, q, e, r = river(s); pts.forEach(function (p) { p = round(s, p); var l = P[P.length - 1]; if (!l || hyp(p[0] - l[0], p[1] - l[1]) > .35) P.push(p); }); if (!P.length) return { ok: false, why: 'start', P: P };
    var one = P[0], two = P[P.length - 1]; if (P.length > 1 && onWater(s, two).d < 2 && two[1] < one[1] - 1 && (onWater(s, one).d > 2 || onBed(s, one).d < 1.4)) P.reverse();
    q = onWater(s, P[0]); if (q.d > 2.2) { for (i = 1; i < P.length; i++) { q = onWater(s, P[i]); if (q.d < 1) break; } if (i >= P.length) return { ok: false, why: 'start', P: P }; P = P.slice(i); }
    a = q; P[0] = [a.x, a.y]; function gone(p) { return hyp(p[0] - a.x, p[1] - a.y); }
    function finish(p, wide) { if (p[1] > r - .9) return { x: p[0], y: Math.min(p[1], r + .6), c: null, s: 0 }; var u = onBed(s, p), w = onWater(s, p); if (w.d < Math.min(wide, u.d - .2) && gone(p) > 2.2 && !(w.c === a.c && w.s < a.s + 2)) return w; return u.d < wide && gone(p) > 1.2 ? u : null; }
    e = P.length > 1 ? finish(P[P.length - 1], 1.9) : null; if (!e) { var run = 0; for (i = P.length - 1; i > 0 && run < 4; i--) { if ((e = finish(P[i], .8))) break; run += hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); } if (e) P = P.slice(0, i + 1); }
    if (!e) return { ok: false, why: P.length > 3 && P[P.length - 1][1] < a.y - .8 ? 'up' : 'end', P: P, a: a }; if (e.y < a.y + .3) return { ok: false, why: 'up', P: P, a: a };
    if (P.length > 2 && hyp(P[P.length - 1][0] - e.x, P[P.length - 1][1] - e.y) < .8) P.pop(); P.push([e.x, e.y]);
    var d = line('x' + (s.n + 1), 'ditch', P); d.n = s.n + 1; d.to = e.c ? [e.c, e.s] : null; d.meets = {}; d.meets[a.c] = [[a.s, 0]];
    Object.keys(s.C).map(function (k) { return s.C[k]; }).concat(s.ditch).forEach(function (C) { cross(C, d).forEach(function (m) { if (m[1] > .5 && m[1] < d.len - .5) (d.meets[C.id] = d.meets[C.id] || []).push(m); }); });
    var was = s.now, L; s.ditch.push(d); L = look(s, lim); s.ditch.pop(); s.now = was; if (!sane(L, r)) return { ok: false, why: 'end', P: P, a: a }; var D = due(s);
    return { ok: true, d: d, P: P, a: a, e: e, now: L, free: D.filter(function (x) { return dryAt(L, x); }), news: D.filter(function (x) { return dryAt(L, x) && !dryAt(was, x); }), cut: D.filter(function (x) { return !dryAt(L, x); }) };
  }
  /* dig it. Gives back what `plan` said, with ok false and nothing dug if there is no strength left */
  function dig(s, pts) { var p = plan(s, pts); if (!p.ok) return p; if (s.left < 1) return { ok: false, why: 'tired', P: p.P }; s.n++; s.left--; s.ditch.push(p.d); s.now = p.now; s.since = 0; return p; }
  /* one ditch the old herder would dig: worked out for the plain as it is, whatever has been dug before. The shortest that gives everybody a dry
     road; or else the one that gives it to most; or else the one that leaves the least water to cross. `think` does it a little at a time, so that
     asking never stops the picture; .best is null when nobody needs one */
  function think(s) {
    var D = due(s), T = [], L = s.now, r = river(s), was = 0, free = 0, i = 0, deep = 0, H = { done: false, best: null, step: step }; D.forEach(function (a) { if (dryAt(L, a)) free++; was += Math.min(L.far[cell(a.x, a.y)], 1e6); }); if (free === D.length) { H.done = true; return H; }
    L.routes.forEach(function (R) {
      R.bits.forEach(function (z) { var C = course(s, z[0]); for (var u = z[1] + .3; u < z[2]; u += 1.3) { var p = spot(C, u); if (p[0] < 2.4 || p[0] > 29.8 || p[1] > r - 2 || s.fall.some(function (f) { return inside(f, p); })) continue;
        BED.forEach(function (x, k) { var B = s.C['B' + k]; for (var v = .5; v < B.len; v += 2) add(p, spot(B, v), 11, 0); });
        L.routes.forEach(function (R2) { if (R2 !== R) R2.bits.forEach(function (y) { var B = course(s, y[0]); for (var v = y[1] + .4; v < y[2]; v += 1.6) add(p, spot(B, v), 8, 2); }); }); } }); });
    function add(p, e, far, more) { var l = hyp(e[0] - p[0], e[1] - p[1]); if (e[0] < 1.4 || e[0] > 30.6 || e[1] > r - .5 || e[1] < p[1] + .8 || l < 2 || l > far || s.fall.some(function (f) { return inside([0, f[1], f[2], f[3] + .4, f[4] + .5], e); })) return; T.push([l + more, p, e]); }
    T.sort(function (a, b) { return a[0] - b[0]; }); T.length = Math.min(T.length, 420);
    function step(ms) {
      var t0 = Date.now(); while (!H.done) {
        if (i >= T.length) { if (deep || H.best) { H.done = true; break; } deep = 1; i = 0; if (!T.length) { H.done = true; break; } }
        var c = T[i++], P = [], k; for (k = 0; k <= 8; k++) P.push([c[1][0] + (c[2][0] - c[1][0]) * k / 8, c[1][1] + (c[2][1] - c[1][1]) * k / 8]); var q = plan(s, P, deep ? null : CUT / 2);
        if (q.ok && !deep && q.free.length > free) { free = q.free.length; H.best = q.P; if (free === D.length) H.done = true; }
        if (q.ok && deep) { var n = 0; D.forEach(function (a) { n += Math.min(q.now.far[cell(a.x, a.y)], 1e6); }); if (n < was - CUT / 2) { was = n; H.best = q.P; } }
        if (ms && Date.now() - t0 >= ms) break;
      } return H;
    }
    return H;
  }
  function hint(s) { return think(s).step().best; }

  /* one tick, about a hundred and forty to a second. A family sets out when its road has been dry for a moment, and stops if water comes across it */
  function tick(s, hold) {
    if (hold) return null; s.t++; s.since++; if (s.since < WAIT) return null; var ev = null;
    s.who.forEach(function (a) {
      if (a.at !== 'wait' && a.at !== 'go' || a.day > s.day + 1) return; if (!dryAt(s.now, a)) { a.at = 'wait'; return; } if (a.at === 'wait') { a.at = 'go'; ev = ev || ['go', a]; return; }
      var P = road(s.now, a.x, a.y).P, e = P[Math.min(P.length - 1, 4)], dx = e[0] - a.x, dy = e[1] - a.y, l = hyp(dx, dy) || 1; a.x += dx / l * .05; a.y += dy / l * .05; if (a.y < 4.9) { a.at = 'in'; ev = ['in', a]; }
    }); return ev;
  }
  /* the night: the cowherds go out with lamps for anybody who is still out there. If there was somebody, they mend the ditches too */
  function night(s) {
    var last = s.day === 6, got = due(s), out = got.length > 0; got.forEach(function (a) { a.at = 'wet'; });
    if (last) s.phase = 'end'; else { s.day++; s.mended = out; if (out) mend(s); morning(s); } return got;
  }
  /* today's digging again, from the morning */
  function again(s) { s.ditch = s.keep.ditch.slice(); s.who = s.keep.who.map(function (a) { return Object.assign({}, a); }); s.left = hands(s); s.t = s.since = 0; look(s); }
  /* and if the ditches are such a muddle that no one more would help: the morning the cowherds would have made */
  function rescue(s) { var w = s.who; mend(s); s.day && w.forEach(function (a) { if (a.at === 'go') a.at = 'wait'; }); morning(s); return SHOW[s.day]; }
  function dry(s) { return s.who.filter(function (a) { return a.at === 'in'; }).length; }
  /* did what came down this morning change anything for the child? */
  function hit(s) { var f = DAY[s.day].fall; if (!f) return true; if (f[0] === 'mud') return s.wiped > 0; return s.now.routes.some(function (R) { return R.bits.some(function (z) { return z[0] === f[6]; }); }); }
  var api = { N: N, WIDE: WIDE, BED: BED, RUN: RUN, WHO: WHO, DAY: DAY, SHOW: SHOW, start: start, tick: tick, plan: plan, dig: dig, think: think, hint: hint, rescue: rescue, road: road, stamp: stamp, look: look, night: night, again: again, hands: hands, dry: dry, due: due, river: river, cell: cell, dryAt: dryAt, onWater: onWater, spot: spot, hit: hit };
  W.IND_NAGAR_RAIN = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
