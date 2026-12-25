/* Sabhyata, age two: the seven days of rain (docs/35, the seven days of rain). This file is the land, the water and the walking, and nothing
   that draws: tools/check-nagar.js plays it in Node. nagar-stand2.js is the picture and the screen.
   Water runs downhill and nothing here is random. Every day one thing changes, told that morning; a ditch is the only
   tool. A family or a herd walks as soon as there is a dry way to the hill. Whoever cannot get there by evening waits,
   and whoever the river reaches is fetched in the night, wet and safe. Nobody is ever lost.
   Places are in units: x to the right, y from the hill (0) to the river (32). Two cells to a unit. */
(function (W) {
  'use strict';
  var U = 32, N = 64, M = N * N, DEEP = .62, WIDE = 1.05, WET = .045;
  /* the dry beds, all of them going down to the river */
  var BED = [[[4.5, 13.2], [3.6, 20], [4.2, 32]], [[12, 15], [11, 21], [12.4, 32]], [[20.4, 16], [21.6, 22], [20.6, 32]], [[27.6, 13], [28.8, 21], [27.8, 32]]];
  /* the streams: where each comes from, the way it takes if nobody helps it, and how high its bed is at either end.
     e and f are old spill-ways: water only finds them when the bed beside them is choked */
  var RUN = { a: [[0, 9.2], [6, 9.8], [14, 10.9], [22, 11.8], [27.6, 13.4]], b: [[32, 8.4], [25, 8.6], [17, 9.2], [11, 10.3]], c: [[0, 6.9], [8, 7.2], [12.6, 7.7], [14.6, 9.2]], d: [[32, 6.6], [24, 6.9], [19.6, 7.5], [17.6, 9]], e: [[4.1, 17.2], [8, 18.6], [11.1, 20.6]], f: [[28.2, 17.6], [24.4, 19], [21.5, 21.4]] };
  var END = { a: [5.08, 3.95], b: [5.3, 4.72], c: [5.6, 5.0], d: [5.66, 5.08], e: [3.55, 2.5], f: [3.47, 2.36] };
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ss(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  /* how far from a line, and how far along it */
  function near(P, x, y) { var best = 1e9, at = 0, run = 0, i, L = 0; for (i = 1; i < P.length; i++) { var ax = P[i - 1][0], ay = P[i - 1][1], dx = P[i][0] - ax, dy = P[i][1] - ay, l = Math.sqrt(dx * dx + dy * dy), t = clamp(((x - ax) * dx + (y - ay) * dy) / (l * l), 0, 1), ex = x - ax - t * dx, ey = y - ay - t * dy, d = ex * ex + ey * ey; if (d < best) { best = d; at = L + t * l; } L += l; } return [Math.sqrt(best), at / L]; }
  function base(x, y) { return 7.4 - .22 * y; }
  /* the shape of the land. nagar-stand2's painting was made from these same numbers */
  function ground(x, y) {
    var h = base(x, y) + .5 * ss(1.6, .2, x) + .5 * ss(30.4, 31.8, x), q, k;
    BED.forEach(function (P) { q = near(P, x, y); if (q[0] < 1.7) h = Math.min(h, base(0, y) - .55 * (1 - ss(.35, 1.7, q[0]))); });
    for (k in RUN) { q = near(RUN[k], x, y); var z = END[k]; if (q[0] < 1.4) h = Math.min(h, z[0] + (z[1] - z[0]) * q[1] + .75 * ss(.35, 1.4, q[0])); }
    return h + 1.5 * ss(6, 5.2, y) * ss(2.6, 3.6, x) * ss(29.4, 28.4, x);   /* the floor under the hill stands clear of everything */
  }
  /* nine to bring in: where each waits, the first day it is ready, and what it is */
  var WHO = [
    { id: 'cows', x: 16.4, y: 28.2, day: 1 }, { id: 'potter', x: 24.6, y: 28, day: 2 }, { id: 'calves', x: 8, y: 26.4, day: 3 }, { id: 'cart', x: 17, y: 24.4, day: 3 },
    { id: 'family', x: 8.4, y: 21.6, day: 4 }, { id: 'buffalo', x: 25, y: 23.4, day: 5 }, { id: 'drum', x: 15.6, y: 19.4, day: 6 }, { id: 'babies', x: 7.6, y: 16, day: 6 }, { id: 'elders', x: 23.6, y: 17.4, day: 7 }];
  /* the seven days: the strength of each stream, how high the river stands, and what falls across a bed (x, y, half-length, half-width) */
  var DAY = [
    { q: { a: .28 }, river: 30.8 }, { q: { a: .28, b: .28 }, river: 30.2 }, { q: { a: .28, b: .28 }, river: 28.9, fall: ['tree', 3.7, 19, 1.9, .7] },
    { q: { a: .26, b: .29, c: .20 }, river: 27.2 }, { q: { a: .26, b: .30, c: .20 }, river: 25.4, fall: ['rocks', 28.6, 19.4, 1.8, .9] },
    { q: { a: .27, b: .30, c: .21 }, river: 24, fall: ['mud', 0, 11.7, 1.9, .9] }, { q: { a: .27, b: .28, c: .21, d: .21 }, river: 22.4 }];
  /* one way to do each day: the old herder draws it if you ask. The checks play it too */
  var SHOW = [[[[4.6, 9.6], [4.5, 13.6]]], [[[27.8, 8.6], [27.7, 13.4]]], [[[3.4, 16.4], [1.5, 19], [3.8, 21.6]]], [[[3.6, 7], [4.6, 9.8]]], [[[28.6, 16.8], [30.7, 19.4], [28.8, 22]]], [[[2.8, 9.3], [2, 11.8], [4.2, 14.4]]], [[[28.4, 6.8], [27.8, 8.8]]]];
  function start(o) {
    o = o || {}; var s = { day: 0, easy: !!o.easy, g: new Float32Array(M), dug: new Float32Array(M), hard: new Uint8Array(M), w: new Float32Array(M), u: new Float32Array(M), v: new Float32Array(M), out: new Float32Array(M), way: new Int16Array(M), mark: new Uint16Array(M), strokes: 0, t: 0, fall: [], who: [], left: 0, phase: 'day' }, i, j;
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) { s.g[j * N + i] = ground((i + .5) / 2, (j + .5) / 2); if ((j + .5) / 2 < 6.1 && i > 6 && i < 57) s.hard[j * N + i] = 1; }
    s.who = WHO.map(function (a) { return { id: a.id, x: a.x, y: a.y, day: a.day, at: 'wait', k: 0 }; }); morning(s); return s;
  }
  function river(s) { return DAY[s.day].river; }
  function morning(s) {
    var f = DAY[s.day].fall; if (f && !(s.easy && f[0] !== 'mud')) drop(s, f[1] ? f : slip(s, f)); s.left = hands(s); s.t = 0; s.phase = 'day'; s.keep = { g: s.g.slice(), dug: s.dug.slice(), mark: s.mark.slice(), who: s.who.map(function (a) { return Object.assign({}, a); }), w: s.w.slice() };
  }
  /* how much digging there is today, in units of ditch: everybody who is under the hill lends a hand */
  function hands(s) { return (s.easy ? 13 : 8) + s.who.filter(function (a) { return a.at === 'in'; }).length; }
  function drop(s, f) { s.fall.push(f); for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) { var x = (i + .5) / 2, y = (j + .5) / 2, dx = (x - f[1]) / f[3], dy = (y - f[2]) / f[4], r = Math.sqrt(dx * dx + dy * dy), k = j * N + i; if (r < 1.15) { var top = base(x, y) + .8 * (1 - ss(.7, 1.15, r)); if (top > s.g[k]) { s.g[k] = top; s.dug[k] = Math.max(0, s.dug[k]); } if (r < .95 && f[0] !== 'mud') s.hard[k] = 1; } } }
  /* the bank slips into whatever ditch the child has made on that side: where the water runs hardest along that row */
  function slip(s, f) { var j = Math.floor(f[2] * 2), b = 9, m = 0; for (var i = 2; i < 32; i++) { var c = j * N + i; if (s.v[c] > m) { m = s.v[c]; b = i; } } return ['mud', (b + .5) / 2, f[2], f[3], f[4]]; }
  /* the spade from a to b (`first`: the start of a stroke). Gives back how much of it there was the strength for. The same
     line drawn again goes deeper */
  function dig(s, ax, ay, bx, by, first) {
    var dx = bx - ax, dy = by - ay, l = Math.sqrt(dx * dx + dy * dy), got = Math.min(l, s.left); if (got <= 0) return 0; var k = got / l; bx = ax + dx * k; by = ay + dy * k; s.left -= got; if (first) s.strokes++;
    var x0 = Math.max(0, Math.floor(2 * (Math.min(ax, bx) - 2.4))), x1 = Math.min(N - 1, Math.ceil(2 * (Math.max(ax, bx) + 2.4))), y0 = Math.max(0, Math.floor(2 * (Math.min(ay, by) - 2.4))), y1 = Math.min(N - 1, Math.ceil(2 * (Math.max(ay, by) + 2.4))), P = [[ax, ay], [bx, by]];
    for (var j = y0; j <= y1; j++) for (var i = x0; i <= x1; i++) {
      var c = j * N + i, x = (i + .5) / 2, y = (j + .5) / 2; if (s.hard[c]) continue; var d = near(P, x, y)[0], to = -DEEP * (1 - ss(.45, WIDE, d)), up = .16 * ss(WIDE - .1, WIDE + .25, d) * (1 - ss(WIDE + .35, WIDE + .95, d)), was = s.dug[c], old = s.mark[c] && s.mark[c] !== s.strokes && was < -.3, now = to < 0 ? old ? Math.max(-1.5, was + to * .6) : Math.min(was, to) : was >= 0 ? Math.max(was, up) : was; if (to < -.05 || old) s.mark[c] = s.strokes; s.dug[c] = now; s.g[c] += now - was;
    } return got;
  }
  /* the water: it goes from high to low through the four sides of every cell */
  function flow(s) {
    var g = s.g, w = s.w, u = s.u, v = s.v, o = s.out, i, j, c, f, K = .16, D = .94, Q = DAY[s.day].q, r = Math.floor(river(s) * 2);
    for (var k in Q) { var e = RUN[k][0], ex = e[0] ? N - 1 : 0, ey = Math.floor(e[1] * 2), q = Q[k] * (s.easy ? .85 : 1); for (i = -1; i < 2; i++) w[(ey + i) * N + ex] += q / 3; }
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) { c = j * N + i; f = g[c] + w[c]; u[c] = i < N - 1 ? u[c] * D + K * (f - g[c + 1] - w[c + 1]) : 0; v[c] = j < N - 1 ? v[c] * D + K * (f - g[c + N] - w[c + N]) : 0; }
    for (c = 0; c < M; c++) o[c] = 0;
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) { c = j * N + i; f = u[c]; if (f > 0) o[c] += f; else if (f < 0) o[c + 1] -= f; f = v[c]; if (f > 0) o[c] += f; else if (f < 0) o[c + N] -= f; }
    for (c = 0; c < M; c++) o[c] = o[c] > w[c] ? w[c] / o[c] : 1;
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) { c = j * N + i; if (i < N - 1) { f = u[c] *= o[u[c] > 0 ? c : c + 1]; w[c] -= f; w[c + 1] += f; } if (j < N - 1) { f = v[c] *= o[v[c] > 0 ? c : c + N]; w[c] -= f; w[c + N] += f; } }
    for (c = 0; c < M; c++) w[c] = w[c] > .0003 ? w[c] - .0003 : 0;   /* the ground drinks a little */
    for (j = r; j < N; j++) for (i = 0; i < N; i++) { c = j * N + i; w[c] = Math.max(.02, w[c] + (.34 + .02 * (j - r) - w[c]) * .05); if (w[c] > .7) w[c] = .7; }   /* the river takes whatever reaches it */
  }
  /* the dry ways: how many steps each cell is from the hill, or -1 */
  function ways(s) {
    var d = s.way, w = s.w, q = [], c, i, j, h = 0; d.fill(-1); function wet(c) { return w[c] > WET; }
    function ok(c, i, j) { return i > 0 && j > 0 && i < N - 1 && j < N - 1 && !wet(c) && !wet(c - 1) && !wet(c + 1) && !wet(c - N) && !wet(c + N); }
    for (i = 10; i < 54; i++) { c = 8 * N + i; d[c] = 0; q.push(c); }
    while (h < q.length) { c = q[h++]; i = c % N; j = (c - i) / N; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (m) { var a = i + m[0], b = j + m[1], e = b * N + a; if (a < 0 || b < 0 || a >= N || b >= N || d[e] >= 0 || !ok(e, a, b)) return; d[e] = d[c] + 1; q.push(e); }); }
  }
  function cell(x, y) { return clamp(Math.floor(y * 2), 0, N - 1) * N + clamp(Math.floor(x * 2), 0, N - 1); }
  /* the way in for one who waits, as far as it is dry: a list of places */
  function path(s, a) { var c = cell(a.x, a.y), P = [], d = s.way, n = 0; if (d[c] < 0) return null; while (d[c] > 0 && n++ < 400) { var b = c, m = d[c]; [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, -1]].forEach(function (q) { var e = c + q[0] + q[1] * N; if (e >= 0 && e < M && d[e] >= 0 && d[e] < m) { m = d[e]; b = e; } }); if (b === c) break; c = b; P.push([(c % N + .5) / 2, (Math.floor(c / N) + .5) / 2]); } return P; }
  /* one tick; `still`: only the water moves. A family sets out when its way has been dry for a moment, and stops if water crosses it */
  function tick(s, still) {
    flow(s); if (still) return null; s.t++; if (s.t % 8 === 1) ways(s); var ev = null;
    s.who.forEach(function (a) {
      if (a.at !== 'wait' && a.at !== 'go') return; if (a.day > s.day + 1) return; var dry = s.way[cell(a.x, a.y)] >= 0; a.k = dry ? a.k + 1 : 0;
      if (a.at === 'wait') { if (a.k > 50) { a.at = 'go'; ev = ev || ['go', a]; } return; }
      if (!dry) { if (s.w[cell(a.x, a.y)] < WET * 2) return; }   /* it stands where it is, on the last dry ground */
      var P = dry && path(s, a); if (P && !P.length || a.y < 4.6) { a.at = 'in'; a.y = Math.min(a.y, 4.6); ev = ['in', a]; return; } if (!P) return; var e = P[Math.min(P.length - 1, 5)], dx = e[0] - a.x, dy = e[1] - a.y, l = Math.sqrt(dx * dx + dy * dy) || 1; a.x += dx / l * .045; a.y += dy / l * .045; a.dx = dx / l;
    }); return ev;
  }
  /* the night: the river comes up, and the cowherds go out with lamps for anybody it reaches */
  function night(s) {
    var last = s.day === 6, up = last ? 0 : DAY[s.day + 1].river, got = []; s.who.forEach(function (a) { if (a.at === 'in' || a.at === 'wet') return; if (last || a.y + 1.2 > up) { a.at = 'wet'; got.push(a); } });
    if (last) s.phase = 'end'; else { s.day++; morning(s); } return got;
  }
  /* today's digging again, from the morning */
  function again(s) { var k = s.keep; s.g.set(k.g); s.dug.set(k.dug); s.mark.set(k.mark); s.w.set(k.w); s.u.fill(0); s.v.fill(0); s.who = k.who.map(function (a) { return Object.assign({}, a); }); s.left = hands(s); s.t = 0; }
  function dry(s) { return s.who.filter(function (a) { return a.at === 'in'; }).length; }
  function due(s) { return s.who.filter(function (a) { return a.day <= s.day + 1 && (a.at === 'wait' || a.at === 'go'); }); }
  var api = { U: U, N: N, WET: WET, BED: BED, RUN: RUN, WHO: WHO, DAY: DAY, SHOW: SHOW, ground: ground, base: base, near: near, start: start, tick: tick, ways: ways, path: path, dig: dig, night: night, again: again, hands: hands, dry: dry, due: due, river: river, cell: cell };
  W.IND_NAGAR_RAIN = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
