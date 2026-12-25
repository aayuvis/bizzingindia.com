/* Sabhyata: the night watch (docs/35 §10). The battle of every age that has none of its own, fought on the streets of the
   child's OWN city: what was built, and where, decides it. These are its rules; no DOM, no chance. The same city always
   meets the same night, and what will happen is on the page before the child says go.

   The Grey Army is Vismriti, the Forgetting: nobody inside the armour. It comes in groups, by the streets, to the middle of
   the city, and every lamp it passes goes out. A lantern at a corner stops two of every group that passes it: so one lantern
   where two ways meet does the work of two. A yard stops one of a group that walks along its wall. Lanterns move between
   charges. A herd (kind 'herd') is real elephants after the grain; drums turn them round and nobody is hurt. */
(function (W) {
  'use strict';
  var STOP = 2;
  var key = function (c) { return c[0] + ',' + c[1]; };
  function rectOf(st) { return st.rect || [0, 0, 4, 4]; }
  function mid(st) { return st.mid || (st.rect ? [3, 3] : [2, 2]); }
  /* the two plots on either side of a stretch of street */
  function sides(a, b) { return a[0] === b[0] ? [[a[0] - .5, (a[1] + b[1]) / 2], [a[0] + .5, (a[1] + b[1]) / 2]] : [[(a[0] + b[0]) / 2, a[1] - .5], [(a[0] + b[0]) / 2, a[1] + .5]]; }
  function ring(st) {
    var r = rectOf(st), L = [], i, j; for (j = r[1] - .5; j <= r[3] + .5; j++) L.push([r[2] + .5, j]); for (i = r[2] - .5; i >= r[0] - .5; i--) L.push([i, r[3] + .5]); for (j = r[3] - .5; j >= r[1] - .5; j--) L.push([r[0] - .5, j]); for (i = r[0] + .5; i < r[2] + .5; i++) L.push([i, r[1] - .5]); return L;
  }
  function plots(st) { var o = {}; st.b.forEach(function (x) { if (key(x.at) !== key(mid(st))) o[key(x.at)] = x; }); return o; }
  /* the shortest way in from a corner; of all the shortest ways, the one past the most lamps */
  function route(st, E, lit) {
    var m = mid(st), P = plots(st), G = [[m[0] - .5, m[1] - .5], [m[0] - .5, m[1] + .5], [m[0] + .5, m[1] - .5], [m[0] + .5, m[1] + .5]], best = null;
    G.forEach(function (g) {
      var dx = Math.sign(g[0] - E[0]), dy = Math.sign(g[1] - E[1]), n = Math.abs(g[0] - E[0]) + Math.abs(g[1] - E[1]), memo = {};
      function go(c) {
        if (key(c) === key(g)) return { v: 0, p: [c] }; var k = key(c), o = null; if (memo[k]) return memo[k];
        [[dx, 0], [0, dy]].forEach(function (d) { if (d[0] && c[0] === g[0] || d[1] && c[1] === g[1] || !d[0] && !d[1]) return; var q = [c[0] + d[0], c[1] + d[1]], r = go(q), v = r.v + sides(c, q).filter(function (s) { return P[key(s)] && (!lit || lit[key(s)]); }).length; if (!o || v > o.v) o = { v: v, p: [c].concat(r.p) }; });
        return (memo[k] = o);
      }
      var r = go(E); if (!best || n < best.n || n === best.n && r.v > best.v) best = { n: n, v: r.v, p: r.p };
    });
    return best.p;
  }
  /* one group walks: who is stopped, and where, and which lamps go out */
  function walk(st, g, lamps, lit) {
    var P = plots(st), n = g.n, out = [], stops = [], i, seen = {};
    for (i = 0; i < g.path.length; i++) {
      if (lamps[key(g.path[i])] && n) { var k = Math.min(STOP, n); n -= k; stops.push([i, k, 'lamp']); }
      if (i + 1 >= g.path.length || !n) continue;
      sides(g.path[i], g.path[i + 1]).forEach(function (s) { var x = P[key(s)]; if (x && x.p === 'kiln' && !seen[key(s)] && n) { seen[key(s)] = 1; n--; stops.push([i + .5, 1, 'yard', s]); } });
      if (n) sides(g.path[i], g.path[i + 1]).forEach(function (s) { if (P[key(s)] && lit[key(s)]) out.push([i + .5, key(s)]); });
    }
    return { left: n, stops: stops, out: out };
  }
  /* what a plan comes to: every group, every lamp. `mid` says the middle itself went dark */
  function judge(st, groups, lamps, lit) {
    var gone = {}, reach = false, R = groups.map(function (g) { var r = walk(st, g, lamps, lit); r.out.forEach(function (o) { gone[o[1]] = 1; }); if (r.left) reach = true; return r; });
    return { groups: R, gone: Object.keys(gone), mid: reach && lit.mid !== 0, lost: Object.keys(gone).length + (reach && lit.mid !== 0 ? 1 : 0) };
  }
  function choose(L, n, f) { (function go(i, a) { if (a.length === n || i === L.length) { f(a); return; } go(i + 1, a.concat([L[i]])); if (L.length - i > n - a.length) go(i + 1, a); })(0, []); }
  /* every corner on somebody's way: the only places a lantern can do anything */
  function corners(groups) { var o = {}, L = []; groups.forEach(function (g) { g.path.forEach(function (c) { if (!o[key(c)]) { o[key(c)] = 1; L.push(c); } }); }); return L; }
  /* the best there is, and what an ordinary plan comes to: what the page's help draws on, and what the night is chosen by */
  function solve(st, groups, n, lit) {
    var L = corners(groups), best = null, sum = 0, k = 0, count = {}, i; L.forEach(function (c) { count[key(c)] = groups.filter(function (g) { return g.path.some(function (q) { return key(q) === key(c); }); }).length * 10 - Math.min.apply(null, groups.map(function (g) { var a = g.path.map(key).indexOf(key(c)); return a < 0 ? 99 : a; })); });
    var cap = n > 3 ? 11 : 13; if (L.length > cap) L = L.sort(function (a, b) { return count[key(b)] - count[key(a)]; }).slice(0, cap);
    choose(L, Math.min(n, L.length), function (a) { var o = {}; for (i = 0; i < a.length; i++) o[key(a[i])] = 1; var j = judge(st, groups, o, lit).lost; sum += j; k++; if (!best || j < best.lost) best = { lost: j, at: a }; });
    return { lost: best.lost, at: best.at, mean: sum / k };
  }
  /* who comes, and from where. Tried in a fixed order from this city's own number; the night kept is the hardest one that a
     good plan can still hold */
  function wave(st, i, o, lit) {
    var E = ring(st), seed = (st.age * 7 + i * 5 + st.b.length * 3 + (o.seed || 0)) % E.length, best = null, t, a, size = o.herd ? [[2], [3], [2, 2]] : (st.b.length < 11 ? (o.n > 3 ? [[[3], [2, 2]], [[3, 3], [4, 2]], [[4, 3], [3, 3, 2], [3, 2, 2]]] : [[[2], [3]], [[3, 2], [4], [2, 2]], [[3, 3], [4, 2], [3, 2, 2]]]) : o.n > 3 ? [[[4], [3, 2]], [[4, 4], [3, 3, 2]], [[4, 3, 2], [5, 4, 2], [4, 4, 3]]] : [[[3], [2, 2]], [[4, 2], [3, 3]], [[4, 3, 2], [5, 4], [3, 3, 2]]])[Math.min(i, 2)], total = st.b.length, soft = o.easy ? 1 : 0, most = o.easy || o.herd ? 0 : i < 2 ? 1 : total > 8 ? 2 : 1;
    var none = 0; for (t = 0; t < (total > 24 ? 5 : 9); t++) for (a = 0; a < size.length; a++) {
      var S = size[a], gs = S.map(function (n, q) { var e = E[(seed + t * 3 + q * Math.round(E.length / S.length + (t % 2))) % E.length]; return { n: Math.max(1, n - soft), at: e, path: route(st, e, lit) }; });
      if (gs.some(function (g, q) { return gs.some(function (h, z) { return z > q && Math.abs(g.at[0] - h.at[0]) + Math.abs(g.at[1] - h.at[1]) < 2; }); })) continue;
      none = judge(st, gs, {}, lit).lost; if (none < 2) continue; var s = solve(st, gs, o.n, lit), v = s.mean * 2 + none * .3 - s.lost * 3 - Math.max(0, s.lost - most) * 20 + (gs.length > 1 ? 1 : 0); if (!best || v > best.v) best = { v: v, gs: gs, s: s, none: none };
    }
    if (!best) { var e0 = E[seed], g0 = [{ n: 2, at: e0, path: route(st, e0, lit) }]; best = { gs: g0, s: solve(st, g0, o.n, lit), none: judge(st, g0, {}, lit).lost }; }
    return best;
  }
  /* o: { n lanterns, easy, herd, seed, waves } */
  function start(st, o) {
    var lit = { mid: 1 }; st.b.forEach(function (x) { if (key(x.at) !== key(mid(st))) lit[key(x.at)] = 1; });
    var q = { st: st, o: { n: o.n || 3, easy: !!o.easy, herd: !!o.herd, seed: o.seed || 0 }, i: 0, waves: o.waves || (o.herd ? 1 : o.easy ? 2 : 3), lit: lit, all: Object.keys(lit).length, at: {}, bird: 0, phase: 'plan' }; set(q); return q;
  }
  function set(q) { var w = wave(q.st, q.i, q.o, q.lit); q.groups = w.gs; q.best = w.s; q.none = w.none; q.at = {}; }
  function count(q) { return Object.keys(q.lit).filter(function (k) { return q.lit[k]; }).length; }
  function used(q) { return Object.keys(q.at).length; }
  /* a lantern goes down, or comes back */
  function toggle(q, c) { var k = key(c); if (q.at[k]) { delete q.at[k]; return 'back'; } if (used(q) >= q.o.n) return 'none'; if (!corners(q.groups).some(function (x) { return key(x) === k; })) return 'off'; q.at[k] = 1; return 'down'; }
  /* Mithu, once: he flies at the biggest group, and three of it turn to look */
  function bird(q) { if (q.bird) return null; q.bird = 1; var r = judge(q.st, q.groups, q.at, q.lit).groups, g = q.groups.slice().sort(function (a, b) { return r[q.groups.indexOf(b)].left - r[q.groups.indexOf(a)].left || b.n - a.n; })[0]; g.n = Math.max(0, g.n - 3); g.bird = 1; q.best = solve(q.st, q.groups, q.o.n, q.lit); return g; }
  function look(q) { return judge(q.st, q.groups, q.at, q.lit); }
  function charge(q) { var j = look(q); j.gone.forEach(function (k) { q.lit[k] = 0; }); if (j.mid) q.lit.mid = 0; return j; }
  function next(q) { q.i++; if (q.i >= q.waves) { q.phase = 'end'; q.groups = []; return false; } set(q); return true; }
  var api = { STOP: STOP, key: key, ring: ring, route: route, walk: walk, judge: judge, corners: corners, solve: solve, start: start, toggle: toggle, bird: bird, look: look, charge: charge, next: next, count: count, used: used, mid: mid, rect: rectOf, sides: sides };
  W.IND_NAGAR_WATCH = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
