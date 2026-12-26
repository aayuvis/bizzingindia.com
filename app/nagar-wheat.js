/* Sabhyata, age twelve: the wheat that stands (docs/35). A plant is five parts, from the top down: whiskers, ear, leaves, stem, roots. A cross takes
   the top of one plant and the bottom of another, and the child says where. Then the weather comes, and each thing that comes looks at one part.
   Nothing is random and nothing is hidden: the new plant is drawn before it is grown. No DOM: this runs in Node too. */
(function (W) {
  'use strict';
  var LAMPS = 9, PARTS = ['awn', 'ear', 'leaf', 'stem', 'root'], N = PARTS.length;
  /* seeds: the plants to begin with, 1 where a part is good. need: the parts the weather will look at. cross: the seasons there are. far: the seed that a letter brings */
  var DAYS = [
    { need: '01010', cross: 1, seeds: ['01001', '00010'], far: '01010' },
    { need: '01110', cross: 2, seeds: ['01001', '10100', '00010'], far: '00110' },
    { need: '11001', cross: 2, seeds: ['00001', '01010', '10110'], far: '11000' },
    { need: '11110', cross: 3, seeds: ['01010', '10000', '00100', '01011'], far: '01100' },
    { need: '11111', cross: 3, seeds: ['00100', '11001', '01010', '00001'], far: '00110' }
  ];
  function day(q) { return DAYS[q.i]; }
  function start(o) { o = o || {}; var q = { i: 0, n: o.easy ? 3 : DAYS.length, lamps: LAMPS, calls: o.more ? 2 : 1, easy: !!o.easy }; open(q); return q; }
  function open(q) { q.row = day(q).seeds.slice(); q.made = []; q.left = day(q).cross; q.far = false; }
  function mix(a, b, cut) { return a.slice(0, cut) + b.slice(cut); }
  /* the parts of this plant that the weather will find wanting */
  function miss(q, p) { var L = [], d = day(q).need; for (var i = 0; i < N; i++) if (d[i] === '1' && p[i] !== '1') L.push(i); return L; }
  function can(q, a, b, cut) { return q.left > 0 && a !== b && q.row[a] != null && q.row[b] != null && cut > 0 && cut < N && q.row.indexOf(mix(q.row[a], q.row[b], cut)) < 0; }
  function grow(q, a, b, cut) { if (!can(q, a, b, cut)) return false; q.row.push(mix(q.row[a], q.row[b], cut)); q.made.push({ a: a, b: b, cut: cut }); q.left--; return true; }
  function back(q) { var m = q.made.pop(); if (!m) return false; q.row.pop(); if (m.far) { q.far = false; q.calls++; } else q.left++; return true; }
  function letter(q) { if (!q.calls || q.far) return false; q.calls--; q.far = true; q.row.push(day(q).far); q.made.push({ far: true }); return true; }
  function best(q) { var b = 0, m = 99; q.row.forEach(function (p, i) { var k = miss(q, p).length; if (k <= m) { m = k; b = i; } }); return b; }
  /* the fewest pieces of the plants in the row that together make what is needed, from the top down: [[row, from, to], ...] */
  function pieces(q) {
    var d = day(q).need, at = [[]], i, r, j; for (i = 0; i < N; i++) { if (!at[i]) continue; for (r = q.row.length - 1; r >= 0; r--) { for (j = i; j < N && (d[j] !== '1' || q.row[r][j] === '1'); j++) { /* as far down as it is good */ } for (var e = j; e > i; e--) if (!at[e] || at[e].length > at[i].length + 1) at[e] = at[i].concat([[r, i, e]]); } } return at[N] || null;
  }
  function short(q) { var P = pieces(q); return P ? Math.max(0, P.length - 1 - q.left) : 9; }
  /* what to do next: [top, bottom, cut], 'sow', 'back', 'letter' */
  function tip(q) { var P = pieces(q); if (P && P.length === 1) return 'sow'; if (!P || P.length - 1 > q.left) return q.made.length ? 'back' : 'letter'; return [P[0][0], P[1][0], P[0][2]]; }
  function sow(q) { var k = best(q), L = miss(q, q.row[k]); q.over = { plant: k, miss: L, lost: Math.min(3, L.length) }; return q.over; }
  function copy(q) { var c = {}; Object.keys(q).forEach(function (k) { c[k] = Array.isArray(q[k]) ? q[k].slice() : q[k]; }); return c; }
  var API = { DAYS: DAYS, LAMPS: LAMPS, PARTS: PARTS, N: N, start: start, open: open, day: day, mix: mix, miss: miss, can: can, grow: grow, back: back, letter: letter, best: best, pieces: pieces, short: short, tip: tip, sow: sow, copy: copy };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  W.IND_NAGAR_WHEAT = API;
})(typeof window === 'undefined' ? global : window);
