/* Sabhyata, age nine: the rules of Ahilyabai's wells (docs/35). It plays in Node: tools/check-nagar.js wells.
   The dry months in Malwa. Parties of travellers want to cross a country eight squares wide and seven deep, and
     A TRAVELLER CAN WALK THREE SQUARES WITHOUT WATER.
   The child has a few wells to dig, and each party then finds its own shortest way from water to water. Hills cannot be crossed and rock cannot be
   dug; beside a river there is always water, and it is crossed at the ford. Once in the battle Ahilyabai has a rest house built, and from there
   people can walk six squares. A party that cannot get there turns back, and a road that nobody walks is forgotten: one lamp.
   Nothing is random, and how far each party gets is worked out from where the wells are, before anybody sets out. */
(function (W) {
  'use strict';
  var LAMPS = 9, X = 8, Y = 7, GO = 3, REST = 6;
  /* . earth  ^ a hill  : rock, walked but not dug  ~ the river  = the ford. who: the party, from, to. plan: ways that serve everybody, for the
     hints (tools/find-wells.js finds and measures them) */
  var DAYS = [
    { wells: 2, map: ['........', '........', '........', '........', '..^^^.^.', '..^.^...', '........'], who: [[0, 0, 22]], plan: [[2, 5], [2, 12], [2, 19]] },
    { wells: 3, map: ['........', '........', '......^.', '.^^...^^', '.^....^^', '.......^', '........'], who: [[1, 40, 23], [0, 5, 50]], plan: [[13, 19, 34], [13, 19, 43], [13, 28, 34]] },
    { wells: 3, map: ['...^^..:', '....^:::', '..^^...:', '..:::...', '.:.:.^..', '.:...^^.', '.:...^..'], who: [[2, 23, 24], [1, 39, 17]], plan: [[29, 34, 36], [29, 34, 44], [30, 34, 36]] },
    { wells: 3, map: ['^^.....:', '...^.^.:', '..^^.^..', '~=~^....', '..~~....', '..:~~~~~', '..::::..'], who: [[0, 50, 12], [3, 15, 2], [2, 39, 8]], plan: [[3, 9, 20], [3, 10, 20], [4, 10, 14]] },
    { wells: 4, map: [':::...^.', '^^......', '........', '...^:...', '..^^::..', '...::^..', '...^^^..'], who: [[0, 4, 43], [1, 50, 39], [2, 55, 25], [3, 48, 46]], plan: [[18, 21, 31, 33], [18, 21, 33, 38]] }
  ];
  function at(x, y) { return y * X + x; }
  function day(q) { return DAYS[q.i]; }
  function near(i) { var x = i % X, y = i / X | 0, L = []; [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(function (d) { var a = x + d[0], b = y + d[1]; if (a >= 0 && b >= 0 && a < X && b < Y) L.push(at(a, b)); }); return L; }
  var NEAR = []; (function () { for (var i = 0; i < X * Y; i++) NEAR.push(near(i)); })();
  function start(o) { o = o || {}; return open({ n: o.easy ? 3 : DAYS.length, i: 0, calls: o.more ? 2 : 1, lamps: LAMPS }); }
  function open(q) { var D = DAYS[q.i]; q.set = []; q.rest = -1; q.g = D ? D.map.join('').split('') : []; return q; }
  function walk(q, i) { return q.g[i] !== '^' && q.g[i] !== '~'; }
  function river(q, i) { return q.g[i] === '=' || walk(q, i) && NEAR[i].some(function (k) { return q.g[k] === '~' || q.g[k] === '='; }); }
  function place(q, i) { return day(q).who.some(function (p) { return p[1] === i || p[2] === i; }); }
  /* where a well can be dug: earth, dry, and nobody's town */
  function free(q, i) { return q.g[i] === '.' && !place(q, i) && !river(q, i); }
  function left(q) { return day(q).wells - q.set.length; }
  function can(q, i) { return q.set.indexOf(i) >= 0 || free(q, i) && i !== q.rest && left(q) > 0; }
  function tap(q, i) { if (!can(q, i)) return false; q.set = q.set.indexOf(i) >= 0 ? q.set.filter(function (k) { return k !== i; }) : q.set.concat([i]); return true; }
  function rest(q, i) { if (q.rest >= 0) { q.rest = -1; q.calls++; return i < 0; } if (!q.calls || !free(q, i)) return false; q.rest = i; q.calls--; q.set = q.set.filter(function (k) { return k !== i; }); return true; }
  /* how far somebody can walk from this square: nothing, three, or six */
  function water(q, i) { return i === q.rest ? REST : q.set.indexOf(i) >= 0 || river(q, i) ? GO : 0; }
  /* squares to go, water or no water */
  function far(q, to) { var D = [], Q = [to], i; D[to] = 0; while (Q.length) { i = Q.shift(); NEAR[i].forEach(function (k) { if (D[k] == null && walk(q, k)) { D[k] = D[i] + 1; Q.push(k); } }); } return D; }
  /* one party's road: the shortest from water to water, or the one that gets nearest. {path, ok, short: squares still to go, drops: water left at each step, seen: where they could get to} */
  function road(q, n) {
    var p = day(q).who[n], from = p[1], to = p[2], D = far(q, to), best = {}, Q = [[from, GO, null, 0]], seen = {}, end = null, near1 = null, c, h; best[from] = GO;
    for (h = 0; h < Q.length && !end; h++) { c = Q[h]; seen[c[0]] = 1; if (c[0] === to) { end = c; break; } if (!near1 || D[c[0]] < D[near1[0]]) near1 = c; if (!c[1]) continue; NEAR[c[0]].forEach(function (k) { if (!walk(q, k)) return; var w = Math.max(c[1] - 1, water(q, k)); if (best[k] != null && best[k] >= w) return; best[k] = w; Q.push([k, w, c, c[3] + 1]); }); }
    c = end || near1; var L = [], W1 = []; for (h = c; h; h = h[2]) { L.unshift(h[0]); W1.unshift(h[1]); } return { path: L, drops: W1, ok: !!end, short: end ? 0 : D[c[0]] };
  }
  /* every square a party can get to with the water there is, and what is left when they arrive */
  function reach(q, n) { var from = day(q).who[n][1], B = {}, Q = [[from, GO]], h, c; B[from] = GO; for (h = 0; h < Q.length; h++) { c = Q[h]; if (B[c[0]] > c[1] || !c[1]) continue; NEAR[c[0]].forEach(function (k) { if (!walk(q, k)) return; var w = Math.max(c[1] - 1, water(q, k)); if (B[k] != null && B[k] >= w) return; B[k] = w; Q.push([k, w]); }); } return B; }
  function roads(q) { return day(q).who.map(function (p, n) { return road(q, n); }); }
  function worth(q) { return roads(q).reduce(function (v, r) { return v + (r.ok ? 100 : -r.short * 4); }, 0); }
  function whole(q, set) { var z = copy(q); z.set = set; return roads(z).every(function (r) { return r.ok; }); }
  /* the next thing to do on the way to a plan: a well to dig, or one to fill in. The plan nearest to what is there already */
  function tip(q) { var P = day(q).plan.slice().sort(function (a, b) { function n(p) { return q.set.filter(function (i) { return p.indexOf(i) >= 0; }).length; } return n(b) - n(a); })[0], bad, add; if (roads(q).every(function (r) { return r.ok; })) return null; add = P.filter(function (i) { return q.set.indexOf(i) < 0 && i !== q.rest; }); bad = q.set.filter(function (i) { return P.indexOf(i) < 0; }); if (!add.length) return null; return left(q) > 0 ? add[0] : bad.length ? bad[0] : null; }
  /* they set out: a lamp for each party that turns back */
  function go(q) { var R = roads(q), n = R.filter(function (r) { return !r.ok; }).length; return { roads: R, lost: Math.min(n, q.lamps), lamps: Math.max(0, q.lamps - n) }; }
  function copy(q) { return Object.assign({}, q, { set: q.set.slice(), g: q.g.slice() }); }
  var api = { X: X, Y: Y, LAMPS: LAMPS, GO: GO, REST: REST, DAYS: DAYS, NEAR: NEAR, at: at, start: start, open: open, day: day, walk: walk, river: river, place: place, free: free, left: left, can: can, tap: tap, rest: rest, water: water, far: far, road: road, reach: reach, roads: roads, worth: worth, whole: whole, tip: tip, go: go, copy: copy };
  W.IND_NAGAR_WELLS = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
