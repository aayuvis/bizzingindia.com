/* Sabhyata, age six: the rules of Khusrau's song (docs/35). It plays in Node: tools/check-nagar.js song.
   Night over the flat roofs of Delhi, and the Forgetting has come as a mist. Every beat IT CREEPS TO EVERY ROOF BESIDE IT.
     a roof that sings      is safe, and stays safe
     a mist with nowhere    left to go, because singing roofs, water, trees and the edge of the town are all round it, lifts
     a roof with a lamp     has somebody asleep on it, so nobody can sing there; if the mist gets there the lamp goes out
   Each beat the child has a few singers to send up; once in the battle Khusrau sings himself, and the four roofs round him sing too.
   Later nights have a mist that is still asleep: it wakes on a beat that is written on it.
   Nothing is random, and how many beats each lamp has left is worked out from where the singers stand, before anybody presses go. */
(function (W) {
  'use strict';
  var LAMPS = 9, N = 7, NB = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  /* night by night, seven roofs by seven. # water, T trees, D a dome: nothing creeps over them and nobody sings there. o a lamp.
     mist: [x, y, the beat it wakes on (0: it is awake)]. sing: how many singers a beat. Found by tools/find-song.js, which measures them */
  var NIGHTS = [
    { sing: 2, map: ['o..T..o', '...o...', '.o...o.', '..##...', '..##.o.', '...o...', '..T..oo'], mist: [[0, 6, 0]] },
    { sing: 2, map: ['T......', '.o.o..o', '...oT..', '.T.o.T.', '.oo....', '##....o', 'oT.D...'], mist: [[3, 5, 0]] },
    { sing: 3, map: ['.......', '.oo..o.', '.....o.', '.o.##o.', '...##..', '......o', '....o.o'], mist: [[1, 5, 0], [6, 0, 0]] },
    { sing: 2, map: ['....o.T', '...To..', 'D.T.T..', '.o.D...', 'o...T..', '....oo.', 'T..oDoo'], mist: [[6, 4, 0], [2, 5, 3], [2, 1, 4]] },
    { sing: 3, map: ['..o.o..', '...oo..', '.......', '.T.....', 'T..oo..', '.o.o.##', '..o.T..'], mist: [[1, 1, 0], [6, 2, 0], [5, 6, 3], [0, 6, 4]] }
  ];
  function start(o) { o = o || {}; var q = { n: o.easy ? 3 : NIGHTS.length, i: 0, calls: o.more ? 2 : 1, lamps: LAMPS }; return open(q); }
  function open(q) { var M = NIGHTS[q.i], L = 0; q.beat = 0; q.took = 0; q.set = []; q.big = -1; q.g = []; q.sleep = []; if (!M) return q; M.map.join('').split('').forEach(function (c, i) { q.g[i] = c === '.' ? 0 : c === 'o' ? (L++ < q.lamps ? 4 : 0) : 9; }); M.mist.forEach(function (m) { if (m[2]) q.sleep.push([m[1] * N + m[0], m[2]]); else q.g[m[1] * N + m[0]] = 1; }); return q; }
  /* g: 0 a roof · 1 mist · 2 a roof that sings · 4 a lamp · 9 nothing gets past */
  function night(q) { return NIGHTS[q.i]; }
  function near(i) { var x = i % N, y = (i / N) | 0, L = []; NB.forEach(function (d) { var a = x + d[0], b = y + d[1]; if (a >= 0 && b >= 0 && a < N && b < N) L.push(b * N + a); }); return L; }
  var NEAR = []; (function () { for (var i = 0; i < N * N; i++) NEAR.push(near(i)); })();
  function asleep(q, i) { for (var k = 0; k < q.sleep.length; k++) if (q.sleep[k][0] === i) return q.sleep[k][1]; return 0; }
  function left(q) { return night(q).sing - q.set.length; }
  function free(q, i) { return q.g[i] === 0 && !asleep(q, i); }
  function can(q, i) { return q.set.indexOf(i) >= 0 || free(q, i) && left(q) > 0 && plus(q).indexOf(i) < 0; }
  function tap(q, i) { if (!can(q, i)) return false; q.set = q.set.indexOf(i) >= 0 ? q.set.filter(function (k) { return k !== i; }) : q.set.concat([i]); return true; }
  /* where Khusrau stands this beat, and the roofs that sing because he does */
  function plus(q) { return q.big < 0 ? [] : [q.big].concat(NEAR[q.big]).filter(function (i) { return free(q, i); }); }
  function big(q, i) { if (q.big >= 0) { q.big = -1; q.calls++; return i < 0; } if (!q.calls || !free(q, i)) return false; q.big = i; q.calls--; var P = plus(q); q.set = q.set.filter(function (k) { return P.indexOf(k) < 0; }); return true; }
  /* the roofs as they will be while the mist moves: those singing now, and those about to */
  function sung(q) { var g = q.g.slice(); q.set.concat(plus(q)).forEach(function (i) { g[i] = 2; }); return g; }
  /* a mist with nowhere to go lifts. A lamp it has put out does not come back */
  function lift(g, sleep) { var seen = {}, up = []; g.forEach(function (v, i) { if (v !== 1 || seen[i]) return; var S = [i], P = [], out = false; seen[i] = 1; while (S.length) { var c = S.pop(); P.push(c); NEAR[c].forEach(function (k) { if (g[k] === 1 && !seen[k]) { seen[k] = 1; S.push(k); } else if (g[k] === 0 || g[k] === 4) out = true; }); } if (!out) up = up.concat(P); }); up.forEach(function (i) { g[i] = 0; }); return up; }
  /* one beat: who sings, what lifts, what is taken, who wakes */
  function step(q) {
    var z = Object.assign({}, q, { set: [], big: -1, beat: q.beat + 1 }), g = sung(q), up = lift(g), took = [], lamps = [], woke = []; if (!g.some(function (v) { return v === 1; })) up = up.slice();
    g.forEach(function (v, i) { if (v === 1) NEAR[i].forEach(function (k) { if ((g[k] === 0 || g[k] === 4) && took.indexOf(k) < 0 && up.indexOf(k) < 0) took.push(k); }); }); took.forEach(function (i) { if (g[i] === 4) lamps.push(i); g[i] = 1; });
    z.sleep = q.sleep.filter(function (s) { if (s[1] > z.beat) return true; if (g[s[0]] === 0) { g[s[0]] = 1; woke.push(s[0]); } return false; }); up = up.concat(lift(g));
    z.g = g; z.took = q.took + took.length; z.lamps = q.lamps - lamps.length; return { q: z, up: up, took: took, lamps: lamps, woke: woke };
  }
  function done(q) { return !q.sleep.length && q.g.indexOf(1) < 0; }
  /* how many beats until the mist reaches each roof if nobody else sings (nothing there: it never does). What is asleep counts from when it wakes */
  function when(q) {
    var g = sung(q), T = [], Q = [], b, i, max = 60; var z = { g: g.slice(), sleep: q.sleep.slice() }; for (b = 1; b < max; b++) { var h = z.g, up = lift(h), took = []; h.forEach(function (v, k) { if (v === 1) NEAR[k].forEach(function (j) { if ((h[j] === 0 || h[j] === 4) && up.indexOf(j) < 0 && took.indexOf(j) < 0) took.push(j); }); }); took.forEach(function (k) { if (T[k] == null) T[k] = b; h[k] = 1; }); z.sleep = z.sleep.filter(function (s) { if (s[1] > q.beat + b) return true; if (h[s[0]] === 0) h[s[0]] = 1; return false; }); lift(h); if (!z.sleep.length && h.indexOf(1) < 0) break; } return T;
  }
  function lampsOf(q) { var L = []; q.g.forEach(function (v, i) { if (v === 4) L.push(i); }); return L; }
  /* how good a place is: lamps still lit, then lamps that will stay lit, then time, then roofs */
  function worth(q) { var T = when(q), v = q.lamps * 1000, n = 0; lampsOf(q).forEach(function (i) { if (T[i] == null) v += 100; else v += Math.min(9, T[i]) * 4; }); T.forEach(function (t) { if (t != null) n++; }); return v - n * 3 - q.took; }
  /* the roofs worth thinking about: near the mist, or beside a lamp it can reach */
  function some(q) { var T = when(q), L = []; q.g.forEach(function (v, i) { if (free(q, i) && T[i] != null && T[i] <= 4 && q.set.indexOf(i) < 0 && plus(q).indexOf(i) < 0) L.push(i); }); return L; }
  /* the best few of them, each tried alone */
  function few(q, n) { return some(q).map(function (i) { return [i, worth(Object.assign({}, q, { set: q.set.concat(i) }))]; }).sort(function (a, b) { return b[1] - a[1] || a[0] - b[0]; }).slice(0, n).map(function (x) { return x[0]; }); }
  /* what an old singer would do: look `deep` beats ahead, keeping the best few ways (`wide`) at each. Gives the roofs for this beat */
  function think(q, wide, deep, narrow) {
    var B = [{ q: q, first: null, v: 0 }], best = null, d; wide = wide || 12; deep = deep || 7;
    for (d = 0; d < deep; d++) { var C = [], seen = {}; B.forEach(function (b) { if (done(b.q)) { C.push(b); return; } var S = few(b.q, narrow || 13), P = [[]]; (function more(s, k) { for (; k < S.length; k++) { var t = s.concat(S[k]); P.push(t); if (t.length < left(b.q)) more(t, k + 1); } })([], 0); if (P.length > 1) P = P.filter(function (p) { return p.length === Math.min(left(b.q), S.length); });
      P.forEach(function (p) { var z = Object.assign({}, b.q, { set: b.q.set.concat(p) }), n = step(z).q, key = n.g.join('') + n.lamps; if (seen[key]) return; seen[key] = 1; C.push({ q: n, first: b.first || p, v: worth(n) }); }); });
      C.forEach(function (c) { if (done(c.q)) c.v = c.q.lamps * 1000 + 950 - c.q.took; }); C.sort(function (a, b) { return b.v - a.v; }); B = C.slice(0, wide); if (B.every(function (b) { return done(b.q); })) break; }
    best = B[0]; return { first: best ? best.first || [] : [], lamps: best ? best.q.lamps : q.lamps, v: best ? best.v : 0 };
  }
  function tip(q) { if (left(q) <= 0) return null; var t = think(q); return t.first.length ? t.first[0] : null; }
  function next(q) { return open(Object.assign({}, q, { i: q.i + 1 })); }
  function copy(q) { return Object.assign({}, q, { g: q.g.slice(), set: q.set.slice(), sleep: q.sleep.slice() }); }
  var api = { N: N, LAMPS: LAMPS, NIGHTS: NIGHTS, NEAR: NEAR, start: start, open: open, night: night, asleep: asleep, left: left, free: free, can: can, tap: tap, plus: plus, big: big, sung: sung, step: step, done: done, when: when, lampsOf: lampsOf, worth: worth, some: some, few: few, think: think, tip: tip, next: next, copy: copy };
  W.IND_NAGAR_SONG = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
