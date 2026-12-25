/* Sabhyata, age three: the rules of five hundred elephants (docs/35). It plays in Node: tools/check-nagar.js line.
   A field five lanes wide and six deep, the river at the top and nine stores of grain at the bottom. Companies come
   over the river and walk down; yours stand in the way. Nobody is hit and nobody falls. Three rules, each out of an
   old book (data-nagar.js STANDS[3]):
     riders       two steps a turn, and round what is in front of them; horses will not stay next to an elephant
     long spears  one step a turn, straight on; they push what is in front, and give way only to an elephant at their side
     a road home  whoever gives way goes back over the river. Stand on that road and they have nowhere to go but through
   Nothing is random. What each company will do is worked out from where yours stand, and drawn before the child says go. */
(function (W) {
  'use strict';
  var X = 5, Y = 5, STORES = 9;
  /* yours: where each begins the day, and how far it goes in a turn */
  var MINE = [{ id: 'king', k: 'E', x: 2, y: 4, m: 2 }, { id: 'e1', k: 'E', x: 0, y: 3, m: 1 }, { id: 'e2', k: 'E', x: 4, y: 3, m: 1 }, { id: 'bow', k: 'A', x: 2, y: 3, m: 2 }];
  /* theirs: day by day, [turn it is on the water, lane, kind] */
  var DAYS = [
    { t: 5, who: ['king', 'e1', 'e2'], at: { king: [2, 3], e1: [1, 4], e2: [3, 4] }, come: [[0, 0, 'R'], [0, 4, 'R'], [1, 2, 'R'], [1, 4, 'R'], [2, 4, 'R']] },
    { t: 6, who: ['king', 'e1', 'e2', 'bow'], come: [[0, 0, 'S'], [0, 4, 'S'], [2, 1, 'R'], [2, 3, 'R'], [3, 0, 'R'], [3, 4, 'R']] },
    { t: 7, who: ['king', 'e1', 'e2', 'bow'], come: [[0, 0, 'S'], [0, 1, 'S'], [0, 4, 'S'], [2, 3, 'R'], [2, 4, 'R'], [3, 0, 'R'], [3, 3, 'R'], [4, 1, 'R'], [4, 4, 'R']] }
  ];
  function on(L, x, y) { for (var i = 0; i < L.length; i++) if (L[i].x === x && L[i].y === y) return L[i]; return null; }
  function copy(q) { return { day: q.day, turn: q.turn, t: q.t, come: q.come, mine: q.mine.map(function (a) { return { id: a.id, k: a.k, x: a.x, y: a.y, m: a.m }; }), foes: q.foes.map(function (f) { return { id: f.id, k: f.k, x: f.x, y: f.y }; }), full: q.full, home: q.home, shut: q.shut }; }
  function start(day, full, o) {
    var D = (o && o.days || DAYS)[day], q = { day: day, turn: 0, t: D.t, come: D.come, mine: MINE.filter(function (a) { return D.who.indexOf(a.id) >= 0; }).map(function (a) { var p = D.at && D.at[a.id]; return { id: a.id, k: a.k, x: p ? p[0] : a.x, y: p ? p[1] : a.y, m: a.m }; }), foes: [], full: full == null ? STORES : full, home: 0, shut: 0 };
    land(q); return q;
  }
  function land(q) { q.come.forEach(function (c, i) { if (c[0] === q.turn) q.foes.push({ id: q.day * 20 + i, k: c[2], x: c[1], y: -1 }); }); }
  /* an elephant next to this place (for riders), or at its side (for long spears) */
  function near(M, x, y, side) { for (var i = 0; i < M.length; i++) { var a = M[i]; if (a.k !== 'E') continue; var dx = Math.abs(a.x - x), dy = Math.abs(a.y - y); if (side ? dy === 0 && dx === 1 : dx + dy <= 1) return a; } return null; }
  /* the first company in front of the archers, up to three away, stands still this turn */
  function pinned(q) { var o = null, b = q.mine.filter(function (a) { return a.k === 'A'; })[0]; if (b) for (var d = 1; d <= 3 && !o; d++) o = on(q.foes, b.x, b.y - d); return o; }
  /* where one of yours can go this turn */
  function reach(q, a, from) {
    var s = from || a, seen = {}, out = [[s.x, s.y, 0]], i, d; seen[s.x + ',' + s.y] = 1;
    for (i = 0; i < out.length; i++) { if (out[i][2] === a.m) continue; for (d = 0; d < 4; d++) { var x = out[i][0] + [0, 0, -1, 1][d], y = out[i][1] + [-1, 1, 0, 0][d]; if (x < 0 || x >= X || y < 0 || y >= Y || seen[x + ',' + y] || on(q.foes, x, y)) continue; var w = on(q.mine, x, y); if (w && w !== a && w.id !== a.id) continue; seen[x + ',' + y] = 1; out.push([x, y, out[i][2] + 1]); } }
    return out;
  }
  /* the turn goes by: what everybody does, in order, nearest the grain first. Returns the new field and what happened */
  function go(q0) {
    var q = copy(q0), M = q.mine, pin = pinned(q), log = [];
    function step(f, x, y, how) { f.x = x; f.y = y; log.push({ f: f.id, how: how, x: x, y: y }); }
    /* she is pushed back a step; two deep, she holds; at the last row she has to stand aside */
    function push(a, force) {
      var y = a.y + 1, d = a.x < 2 ? 1 : -1;
      if (y < Y && !on(M, a.x, y) && !on(q.foes, a.x, y)) { a.y = y; log.push({ a: a.id, how: 'back', x: a.x, y: a.y }); return true; }
      if (y < Y && !force) return false;
      for (var i = 0; i < 2; i++, d = -d) { var x = a.x + d; if (x >= 0 && x < X && !on(M, x, a.y) && !on(q.foes, x, a.y)) { a.x = x; log.push({ a: a.id, how: 'aside', x: a.x, y: a.y }); return true; } }
      return false;
    }
    function off(f) { q.foes.splice(q.foes.indexOf(f), 1); }
    function ahead(f, how, force) {
      var y = f.y + 1; if (y >= Y) { q.full = Math.max(0, q.full - 1); log.push({ f: f.id, how: 'grain', x: f.x, y: Y }); off(f); return false; }
      if (on(q.foes, f.x, y)) return false; var a = on(M, f.x, y); if (a && !push(a, force)) return false; step(f, f.x, y, how); return true;
    }
    q.foes.slice().sort(function (a, b) { return b.y - a.y || a.x - b.x; }).forEach(function (f) {
      var give = f.y >= 0 && near(M, f.x, f.y, f.k === 'S'), i;
      if (give) {
        if (f.y === 0 || !on(M, f.x, f.y - 1)) { q.home++; log.push({ f: f.id, how: 'home', x: f.x, y: f.y, by: give.id }); off(f); return; }
        q.shut++; log.push({ f: f.id, how: 'shut', x: f.x, y: f.y }); for (i = 0; i < 2; i++) if (!ahead(f, 'rush', true)) break; return;
      }
      if (f === pin) { log.push({ f: f.id, how: 'pin', x: f.x, y: f.y }); return; }
      if (f.k === 'S') { if (!ahead(f, 'walk') && q.foes.indexOf(f) >= 0) log.push({ f: f.id, how: 'wait', x: f.x, y: f.y }); return; }
      var moved = 0;
      for (i = 0; i < 2; i++) {
        var free = function (x, y) { return x >= 0 && x < X && (y >= Y || !on(M, x, y) && !on(q.foes, x, y)); };
        if (free(f.x, f.y + 1)) { if (!ahead(f, 'ride')) { moved++; break; } moved++; continue; }
        /* round: the side with an open way on; then the side nearer the middle */
        var d = f.x < 2 ? 1 : -1, c = f.y < 0 ? [] : [d, -d].filter(function (e) { return free(f.x + e, f.y); }), best = c.filter(function (e) { return free(f.x + e, f.y + 1); })[0]; if (best == null) best = c[0];
        if (best == null || moved && log[log.length - 1].how === 'round' ) break; step(f, f.x + best, f.y, 'round'); moved++;
      }
      if (!moved && q.foes.indexOf(f) >= 0) log.push({ f: f.id, how: 'wait', x: f.x, y: f.y });
    });
    q.turn++; q.log = log; if (q.turn >= q.t) { q.foes.forEach(function (f) { log.push({ f: f.id, how: 'dusk', x: f.x, y: f.y }); }); q.foes = []; } else land(q); return q;
  }
  function done(q) { return q.turn >= q.t; }
  /* every way to place yours this turn */
  function plans(q) {
    var out = [], M = q.mine; (function next(i, at) {
      if (i === M.length) { out.push(at.slice()); return; }
      var saved = M.map(function (a) { return [a.x, a.y]; }), R; at.forEach(function (p, j) { M[j].x = p[0]; M[j].y = p[1]; }); R = reach(q, M[i], { x: saved[i][0], y: saved[i][1] }); saved.forEach(function (p, j) { M[j].x = p[0]; M[j].y = p[1]; });
      R.forEach(function (p) { if (at.some(function (z) { return z[0] === p[0] && z[1] === p[1]; })) return; next(i + 1, at.concat([[p[0], p[1]]])); });
    })(0, []); return out;
  }
  function place(q, P) { var z = copy(q); z.mine.forEach(function (a, i) { a.x = P[i][0]; a.y = P[i][1]; }); return z; }
  function worth(q) { var v = q.full * 100 - q.shut * 30 + q.home * 12; q.foes.forEach(function (f) { v -= (f.y + 1) * 3 + (f.k === 'S' ? 4 : 0); }); return v; }
  /* the best this day can still end, looking `wide` ways at once; and the first thing to do */
  function best(q, wide) {
    var B = [{ q: q, first: null }]; while (!done(B[0].q)) {
      var N = {}, L = []; B.forEach(function (b) { plans(b.q).forEach(function (P) { var z = go(place(b.q, P)), k = z.full + '|' + z.shut + '|' + z.mine.map(function (a) { return a.x + a.y * X; }) + '|' + z.foes.map(function (f) { return f.id + ':' + (f.x + f.y * X); }); if (N[k]) return; N[k] = 1; L.push({ q: z, first: b.first || P, v: worth(z) }); }); });
      L.sort(function (a, b) { return b.v - a.v; }); B = L.slice(0, wide || 30);
    } return B[0];
  }
  var api = { X: X, Y: Y, STORES: STORES, DAYS: DAYS, MINE: MINE, start: start, go: go, done: done, reach: reach, plans: plans, place: place, best: best, near: near, pinned: pinned, on: on, copy: copy, worth: worth };
  W.IND_NAGAR_LINE = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
