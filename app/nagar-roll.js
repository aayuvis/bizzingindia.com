/* Sabhyata, age seven: the rules of the king's lake (docs/35). It plays in Node: tools/check-nagar.js roll.
   Krishnadevaraya is having a great lake made between two hills, and the water is coming. There are gaps in the bank and boulders on the ground.
     a boulder an elephant pushes   ROLLS UNTIL SOMETHING STOPS IT: the bank, a rock, a tree or another boulder
     a gap in the bank              is closed by the boulder that rolls into it
     the elephant                   has to be able to walk to the other side of the boulder, and there must be room for her there
     mud                            stops a boulder where it lies, and it can be pushed on from there
     a ditch                        is filled by the first boulder that rolls in, and is ground from then on
   A day has a number of pushes, printed; then the water comes, and every gap still open puts out one lamp. There are nine gaps in five days.
   Once in the battle the masons set one stone where the child says. Any push can be taken back. Nothing is random. */
(function (W) {
  'use strict';
  var LAMPS = 9, X = 8, Y = 7, DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  /* . ground, # rock or tree or hill, G a gap in the bank (the top row is the bank), m mud, d a ditch, o a boulder, E the elephant. Found by tools/find-roll.js */
  var DAYS = [
    { push: 2, map: ['######G#', '#.......', '..E..#..', '...o...#', '.......#', '........', '##....#.'] },
    { push: 3, map: ['######G#', '........', '.o.o....', '....E#..', '.#......', '#.##..#.', '..#.....'] },
    { push: 4, map: ['####G#G#', '#.......', '.o.o.#..', '#.....m.', '....E.o.', '#...m.m.', '.....##.'] },
    { push: 5, map: ['#G#G####', '........', '#oo.....', 'md....o.', '..#E.#..', '......o.', '..#..##.'] },
    { push: 7, map: ['#G##G#G#', '..E..m.#', '.......#', '..#..o..', '.o.o#.#.', '........', '..mo#..#'] }
  ];
  function start(o) { o = o || {}; return open({ n: o.easy ? 3 : DAYS.length, i: 0, calls: o.more ? 2 : 1, lamps: LAMPS }); }
  function day(q) { return DAYS[q.i]; }
  function open(q) { q.g = []; q.b = []; q.e = 0; q.used = 0; q.back = []; q.stone = -1; if (!day(q)) return q; day(q).map.join('').split('').forEach(function (c, i) { q.g[i] = c === 'o' || c === 'E' ? '.' : c; if (c === 'o') q.b.push(i); if (c === 'E') q.e = i; }); return q; }
  function on(q, i) { return q.b.indexOf(i); }
  function solid(q, i) { return q.g[i] === '#' || q.g[i] === 'S' || i === q.stone; }
  function next(i, d) { var x = i % X + DIR[d][0], y = (i / X | 0) + DIR[d][1]; return x < 0 || y < 0 || x >= X || y >= Y ? -1 : y * X + x; }
  /* where she can walk: not through rock, water, a boulder, an open gap or a ditch */
  function walk(q) { var S = [q.e], seen = {}; seen[q.e] = 1; while (S.length) { var i = S.pop(), d, k; for (d = 0; d < 4; d++) { k = next(i, d); if (k < 0 || seen[k] || solid(q, k) || q.g[k] === 'G' || q.g[k] === 'd' || on(q, k) >= 0) continue; seen[k] = 1; S.push(k); } } return seen; }
  /* one push: the squares the boulder rolls over, and how it ends */
  function roll(q, n, d) { var i = q.b[n], P = [i], k; for (;;) { k = next(i, d); if (k < 0 || solid(q, k) || on(q, k) >= 0 && k !== q.b[n]) return { path: P, how: 'stop' }; i = k; P.push(i); if (q.g[i] === 'G') return { path: P, how: 'gap' }; if (q.g[i] === 'd') return { path: P, how: 'ditch' }; if (q.g[i] === 'm') return { path: P, how: 'mud' }; } }
  function can(q, n, d, w) { var i = q.b[n], b = next(i, (d + 2) % 4), k = next(i, d); if (q.used >= day(q).push || b < 0 || !(w || walk(q))[b]) return false; return k >= 0 && !solid(q, k) && on(q, k) < 0; }
  function moves(q) { var w = walk(q), L = []; q.b.forEach(function (b, n) { for (var d = 0; d < 4; d++) if (can(q, n, d, w)) L.push([n, d]); }); return L; }
  function keep(q) { return { g: q.g.slice(), b: q.b.slice(), e: q.e, used: q.used, stone: q.stone, calls: q.calls }; }
  function push(q, n, d) {
    if (!can(q, n, d)) return null; q.back.push(keep(q)); var r = roll(q, n, d), z = r.path[r.path.length - 1]; q.used++; q.e = r.path[r.path.length - 2];
    if (r.how === 'gap') { q.g[z] = 'S'; q.b.splice(n, 1); } else if (r.how === 'ditch') { q.g[z] = '.'; q.b.splice(n, 1); } else q.b[n] = z; return r;
  }
  function undo(q) { var k = q.back.pop(); if (!k) return false; q.g = k.g; q.b = k.b; q.e = k.e; q.used = k.used; q.stone = k.stone; q.calls = k.calls; return true; }
  function free(q, i) { return q.g[i] === '.' && on(q, i) < 0 && i !== q.e && i !== q.stone; }
  function stone(q, i) { if (!q.calls || !free(q, i)) return false; q.back.push(keep(q)); q.stone = i; q.g[i] = '#'; q.calls--; return true; }
  function gaps(q) { return q.g.filter(function (c) { return c === 'G'; }).length; }
  function left(q) { return day(q).push - q.used; }
  function id(q) { var w = walk(q), m = 99, k; for (k in w) m = Math.min(m, +k); return q.g.join('') + q.b.slice().sort(function (a, b) { return a - b; }).join() + '/' + m; }
  function copy(q) { return { n: q.n, i: q.i, calls: q.calls, lamps: q.lamps, g: q.g.slice(), b: q.b.slice(), e: q.e, used: q.used, stone: q.stone, back: [] }; }
  /* the pushes that close the most gaps from here, the shortest way: every way to push, looked at in order */
  function best(q, cap) {
    var Q = [copy(q)], seen = {}, h = 0, top = { open: gaps(q), way: [] }; Q[0].way = []; seen[id(q)] = 1; cap = cap || 60000;
    while (h < Q.length && h < cap) { var z = Q[h++], g = gaps(z); if (g < top.open) { top = { open: g, way: z.way }; if (!g) break; } if (left(z) < 1 || g - left(z) >= top.open) continue; moves(z).forEach(function (m) { var c = copy(z); push(c, m[0], m[1]); c.back = []; var k = id(c); if (seen[k]) return; seen[k] = 1; c.way = z.way.concat([[z.b[m[0]], m[1]]]); Q.push(c); }); }
    top.looked = h; return top;
  }
  /* the next push: [where the boulder lies, which way]; 'back' when a push has to be taken back first; null when nothing is better than waiting */
  function tip(q) { var t = best(q); if (!t.open || !q.back.length) return t.way[0] || null; var z = copy(q); z.back = q.back.slice(); while (z.back.length) { undo(z); if (best(z).open < t.open) return 'back'; } return t.way[0] || null; }
  function go(q) { var o = gaps(q); return { open: o, lost: Math.min(q.lamps, o), lamps: q.lamps - Math.min(q.lamps, o) }; }
  W.IND_NAGAR_ROLL = { LAMPS: LAMPS, X: X, Y: Y, DIR: DIR, DAYS: DAYS, start: start, open: open, day: day, next: next, on: on, solid: solid, walk: walk, roll: roll, can: can, moves: moves, push: push, undo: undo, free: free, stone: stone, gaps: gaps, left: left, best: best, tip: tip, go: go, copy: copy, id: id };
  if (typeof module !== 'undefined' && module.exports) module.exports = W.IND_NAGAR_ROLL;
})(typeof window !== 'undefined' ? window : {});
