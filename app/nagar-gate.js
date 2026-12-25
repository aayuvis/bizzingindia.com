/* Sabhyata, age one: the rules of the stand at the gate (docs/35). It plays in Node: tools/check-nagar.js gate.
   Three roads come over the plain to the wall of Dholavira, four squares on each. A battalion walks down each road, and
   it is a number: so many soldiers of mist. YOU PUT THINGS IN THEIR LINE. Whatever stands on a square meets them there and
   the number goes down; whoever is left at the wall puts out that road's lamps. That is the whole of it.
     an animal    turns back two, and four of the ones it is best against
     a wall       turns back one, and holds them in a heap: whoever stands right behind it counts twice
     water        from the reservoir, over one whole row: two of everybody who wades it
   In the fifth charge a second battalion follows the first, one square behind. Animals and water meet them both; a wall falls
   to the first who hit it. Runners jump it, so it is still standing for whoever comes after them. That is the whole difficulty.
   Nothing is random: what every road will come to is worked out from what stands on it, and written there before the child
   says go, and while they walk. */
(function (W) {
  'use strict';
  var LANES = ['s', 'g', 'w'], ROWS = 4, LAMPS = 3;
  var BEST = { elephant: 'shield', buffalo: 'runner', rhino: 'arrow', tiger: 'shadow' };
  /* charge by charge: who comes down which road (and who comes behind them), and what the child has by then */
  var WAVES = [
    { foes: { g: [['shield', 4]] }, have: ['elephant'], plan: [['elephant', 'g', 2]] },
    { foes: { g: [['shield', 6]], w: [['runner', 4]] }, have: ['elephant', 'buffalo', 'wall1'], plan: [['elephant', 'g', 2], ['wall1', 'g', 1], ['buffalo', 'w', 2]] },
    { foes: { s: [['arrow', 4]], g: [['shield', 8]], w: [['runner', 5]] }, have: ['elephant', 'buffalo', 'rhino', 'wall1', 'water'], plan: [['rhino', 's', 2], ['elephant', 'g', 2], ['wall1', 'g', 1], ['buffalo', 'w', 2], ['water', 'g', 0]] },
    { foes: { s: [['shadow', 5]], g: [['shield', 8]], w: [['arrow', 8]] }, have: ['elephant', 'buffalo', 'rhino', 'tiger', 'wall1', 'wall2', 'water'], plan: [['elephant', 'g', 2], ['wall1', 'g', 1], ['rhino', 'w', 2], ['wall2', 'w', 1], ['water', 'g', 0], ['tiger', 's', 1], ['buffalo', 's', 2]] },
    { foes: { s: [['shield', 9]], g: [['arrow', 4], ['shield', 8]], w: [['runner', 3], ['shadow', 4]] }, have: ['elephant', 'buffalo', 'rhino', 'tiger', 'wall1', 'wall2', 'water'], plan: [['wall1', 's', 1], ['elephant', 's', 2], ['rhino', 'g', 1], ['wall2', 'g', 2], ['buffalo', 'g', 3], ['tiger', 'w', 1], ['water', 'g', 0]] }
  ];
  function isWall(a) { return /^wall/.test(a || ''); }
  function start(o) {
    o = o || {}; return { n: o.easy ? 3 : WAVES.length, more: o.cubes ? ['wall3'] : [], calls: o.seal ? 2 : 1, i: 0, at: {}, called: false, lamps: { s: LAMPS, g: LAMPS, w: LAMPS } };
  }
  function wave(q) { return WAVES[q.i]; }
  function groups(q, l) { return wave(q).foes[l] || []; }
  function deep(q) { return LANES.some(function (l) { return groups(q, l).length > 1; }); }
  function have(q) { return wave(q).have.concat(wave(q).have.indexOf('wall1') >= 0 ? q.more : []); }
  function lamps(q) { return q.lamps.s + q.lamps.g + q.lamps.w; }
  function on(q, l, r) { var k; for (k in q.at) if (q.at[k][1] === r && (k === 'water' || q.at[k][0] === l)) return k; return null; }
  /* water needs its whole row; everybody else a square of a road that somebody is coming down */
  function can(q, a, l, r) { if (have(q).indexOf(a) < 0 || !groups(q, l).length || r < 0 || r >= ROWS) return false; for (var k in q.at) if (k !== a && q.at[k][1] === r && (a === 'water' || k === 'water' || q.at[k][0] === l)) return false; return true; }
  function put(q, a, l, r) { if (!can(q, a, l, r)) return false; q.at[a] = [l, r]; return true; }
  /* one battalion on one square: how many turn to mist there, and why. `held`: a wall stopped these very soldiers one square
     ago; `down`: the walls that have already fallen */
  function meet(q, t, l, r, held, down) {
    var a = on(q, l, r); if (!a || down[a]) return null;
    if (isWall(a)) return t === 'runner' ? { a: a, n: 0, how: 'jump' } : t === 'shadow' ? { a: a, n: 0, how: 'through' } : { a: a, n: 1, how: 'wall' };
    if (a === 'water') return t === 'shadow' ? { a: a, n: 0, how: 'through' } : { a: a, n: 2, how: 'water' };
    var n = BEST[a] === t ? 4 : 2, how = BEST[a] === t ? 'best' : 'meet'; if (t === 'arrow' && a !== 'rhino' && !held) { n = 1; how = 'arrow'; } if (held) { n *= 2; how = 'heap'; } if (q.called) n *= 2;
    return { a: a, n: n, how: how };
  }
  /* the walk. `m`: the beat that comes next, how many are left of each battalion, where a wall last stopped it, the fallen walls */
  function begin(q) { var m = { k: 0, n: {}, stop: {}, down: {} }; LANES.forEach(function (l) { m.n[l] = groups(q, l).map(function (g) { return g[1]; }); m.stop[l] = groups(q, l).map(function () { return -9; }); }); return m; }
  function beats(q) { return ROWS + (deep(q) ? 1 : 0); }
  function same(m) { var z = { k: m.k, n: {}, stop: {}, down: Object.assign({}, m.down) }; LANES.forEach(function (l) { z.n[l] = m.n[l].slice(); z.stop[l] = m.stop[l].slice(); }); return z; }
  /* one beat: the first battalion comes to square k, the one behind it to square k - 1 */
  function beat(q, m, only) {
    var out = []; LANES.forEach(function (l) {
      if (only && l !== only) return; groups(q, l).forEach(function (g, j) {
        var r = m.k - j, x; if (r < 0 || r >= ROWS || !m.n[l][j]) return; x = meet(q, g[0], l, r, m.stop[l][j] === r - 1, m.down); if (!x) return;
        x.n = Math.min(m.n[l][j], x.n); m.n[l][j] -= x.n; if (x.how === 'wall') { m.down[x.a] = j + 1; m.stop[l][j] = r; } x.l = l; x.j = j; x.r = r; x.t = g[0]; x.left = m.n[l][j]; out.push(x);
      });
    }); m.k++; return out;
  }
  /* a road, walked to the end: every meeting on it, and who is left at the wall */
  function road(q, l, m) { var z = m ? same(m) : begin(q), out = [], n = beats(q); while (z.k < n) out = out.concat(beat(q, z, l)); return { steps: out, by: z.n[l], left: z.n[l].reduce(function (a, b) { return a + b; }, 0) }; }
  function copy(q) { var a = {}, k; for (k in q.at) a[k] = q.at[k].slice(); return Object.assign({}, q, { at: a, lamps: Object.assign({}, q.lamps) }); }
  /* what this one, put here, would change on every road: the number written on the square. While they walk it can only go in front of them */
  function gain(q, a, l, r, m) { var x = copy(q), y; delete x.at[a]; if (!can(x, a, l, r) || m && r < m.k) return null; y = copy(x); put(y, a, l, r); return LANES.reduce(function (s, k) { return s + road(x, k, m).left - road(y, k, m).left; }, 0); }
  function lost(q, m) { var o = {}; LANES.forEach(function (l) { o[l] = Math.min(q.lamps[l], road(q, l, m).left); }); return o; }
  /* the next thing an old hand would do: what the plan has and the field has not */
  function tip(q) { var P = wave(q).plan, i; for (i = 0; i < P.length; i++) { var a = q.at[P[i][0]]; if (!a || a[0] !== P[i][1] && P[i][0] !== 'water' || a[1] !== P[i][2]) return P[i]; } return null; }
  function next(q) { var z = copy(q), L = lost(q); LANES.forEach(function (l) { z.lamps[l] -= L[l]; }); z.at = {}; z.called = false; z.i++; return z; }
  var api = { LANES: LANES, ROWS: ROWS, WAVES: WAVES, BEST: BEST, start: start, wave: wave, groups: groups, deep: deep, have: have, lamps: lamps, on: on, can: can, put: put, begin: begin, beats: beats, beat: beat, road: road, gain: gain, lost: lost, tip: tip, next: next, copy: copy, isWall: isWall };
  W.IND_NAGAR_GATE = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
