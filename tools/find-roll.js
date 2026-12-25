#!/usr/bin/env node
/* Finds the five days of the king's lake (app/nagar-roll.js). node tools/find-roll.js <day 1-5> [seconds] [seed]
   A good day: it can be done in exactly the pushes it has and not in fewer, there are very few ways to do it, and a child who always
   closes a gap when one can be closed does not get there. `count` and `greedy` are what tools/check-nagar.js measures the shipped days with. */
const R = require('../app/nagar-roll.js');
function put(map, push) { R.DAYS.length = 0; R.DAYS.push({ map, push }); return R.start({}); }
/* how many ways of pushing there are, and how many close every gap: every order counted, stopping at a cap */
function count(q, cap) { let all = 0, good = 0; (function go(z) { if (all > (cap || 400000)) return; const M = R.left(z) > 0 && R.gaps(z) ? R.moves(z) : []; if (!M.length) { all++; if (!R.gaps(z)) good++; return; } M.forEach(m => { const c = R.copy(z); R.push(c, m[0], m[1]); go(c); }); })(q); return { all, good }; }
/* always the push that closes a gap now; if there is none, the first that can be made */
function greedy(q, rnd) { while (R.left(q) > 0 && R.gaps(q)) { const M = R.moves(q); if (!M.length) break; const g = M.filter(m => R.roll(q, m[0], m[1]).how === 'gap'), L = g.length ? g : M, m = L[rnd ? Math.floor(rnd() * L.length) : 0]; R.push(q, m[0], m[1]); } return R.gaps(q); }
module.exports = { count, greedy, put };
if (require.main === module) {
  const N = +process.argv[2] || 1, secs = +process.argv[3] || 40; let seed = +process.argv[4] || 11; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647, ri = n => Math.floor(rnd() * n);
  /* gaps, boulders, rocks, mud, ditches, pushes at least and at most */
  const W = [[1, 1, 6, 0, 0, 2, 2], [1, 2, 7, 0, 0, 3, 3], [2, 3, 6, 3, 0, 4, 4], [2, 4, 6, 1, 1, 5, 5], [3, 4, 7, 2, 0, 6, 7]][N - 1], T = Date.now(); let best = [], tried = 0;
  while (Date.now() - T < secs * 1000) {
    const g = Array(56).fill('.'); for (let x = 0; x < 8; x++) g[x] = '#'; const G = W[0] > 2 ? [[1, 3, 5], [1, 3, 6], [1, 4, 6], [2, 4, 6]][ri(4)] : []; G.forEach(x => { g[x] = 'G'; }); while (G.length < W[0]) { const x = 1 + ri(6); if (!G.includes(x) && !G.includes(x - 1) && !G.includes(x + 1)) { G.push(x); g[x] = 'G'; } }
    const drop = (c, n) => { while (n > 0) { const i = 8 + ri(48); if (g[i] !== '.') continue; if (c === 'o' && (i / 8 | 0) < 2) continue; g[i] = c; n--; } }; drop('#', W[2]); drop('m', W[3]); drop('d', W[4]); drop('o', W[1]); drop('E', 1);
    const map = []; for (let y = 0; y < 7; y++) map.push(g.slice(y * 8, y * 8 + 8).join('')); tried++;
    let q = put(map, W[6]), b = R.best(q, 6000); if (b.open || b.way.length < W[5]) continue; const p = b.way.length; q = put(map, p); const used = new Set(b.way.map(w => w[0])); if (R.moves(q).length < 3) continue;
    const c = count(q, 60000); if (c.all > 60000 || c.good < 1) continue; let gr = 0; for (let k = 0; k < 6; k++) gr += greedy(put(map, p), k ? rnd : null); if (N > 2 && gr < 4) continue;
    /* no dead things: every boulder either moves in the answer or stops one */
    const s = p * 3 + Math.log10(c.all / c.good) * 6 + gr * .5 - (W[1] - used.size) * 2; best.push([s, p, c.good + '/' + c.all, gr, map, b.way]); best.sort((a, z) => z[0] - a[0]); best.length = Math.min(best.length, 4);
  }
  console.log(`day ${N}: ${tried} tried`); best.forEach(b => console.log(b[0].toFixed(1), 'pushes', b[1], 'ways', b[2], 'greedy leaves', b[3], JSON.stringify(b[5]) + '\n' + JSON.stringify(b[4]) + '\n' + b[4].join('\n') + '\n'));
}
