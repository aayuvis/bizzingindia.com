#!/usr/bin/env node
/* Looks for days for Ahilyabai's wells (app/nagar-wells.js), and measures how hard each one is.
   node tools/find-wells.js <day 1-5> <seconds> <seed> */
const S = require('../app/nagar-wells.js'), [dayN, secs, seed0] = process.argv.slice(2).map(Number), X = S.X, Y = S.Y, N = X * Y; let seed = seed0 || 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, int = n => Math.floor(rnd() * n);
const KIND = { 1: { who: 1, wells: 2, hill: [5, 8], rock: 0 }, 2: { who: 2, wells: 3, hill: [6, 9], rock: 0 }, 3: { who: 2, wells: 3, hill: [6, 9], rock: 12 }, 4: { who: 3, wells: 3, hill: [5, 8], rock: 7, river: 1 }, 5: { who: 4, wells: 4, hill: [7, 10], rock: 8 } }[dayN];
/* every way to dig `n` wells, counted: squares within three of each other are one step of the road */
function count(D, cap) {
  S.DAYS.length = 0; S.DAYS.push(D); const q = S.start({}), F = []; for (let i = 0; i < N; i++) if (S.free(q, i)) F.push(i); const dist = []; for (let i = 0; i < N; i++) dist.push(S.walk(q, i) ? S.far(q, i) : []); const W = []; for (let i = 0; i < N; i++) if (S.river(q, i)) W.push(i);
  const hop = (a, b) => dist[a][b] != null && dist[a][b] <= S.GO, serve = (p, set) => { const nodes = set.concat(W), seen = new Set(), Q = [p[1]]; while (Q.length) { const c = Q.pop(); if (hop(c, p[2])) return true; for (const n of nodes) if (!seen.has(n) && hop(c, n)) { seen.add(n); Q.push(n); } } return false; };
  /* only squares some party can use, and the hardest party first */
  const P = D.who.slice().sort((a, b) => dist[b[1]][b[2]] - dist[a[1]][a[2]]), good = []; let all = 0; (function more(s, k) { if (s.length === D.wells) { all++; for (const p of P) if (!serve(p, s)) return; good.push(s); return; } for (; k < F.length; k++) { if (cap && good.length > cap) return; more(s.concat(F[k]), k + 1); } })([], 0); return { all, good, F };
}
function map() {
  const g = Array(N).fill('.'), put = (c, n) => { for (let t = 0; n > 0 && t < 80; t++) { const i = int(N); if (g[i] !== '.') continue; g[i] = c; n--; for (const k of S.NEAR[i]) if (n > 0 && g[k] === '.' && rnd() < .5) { g[k] = c; n--; } } };
  if (KIND.river) { let y = 1 + int(Y - 2); const f = 1 + int(X - 2); for (let x = 0; x < X; x++) { g[y * X + x] = x === f ? '=' : '~'; if (x !== f && x + 1 !== f && x < X - 1 && rnd() < .30) { const y2 = Math.max(1, Math.min(Y - 2, y + (rnd() < .5 ? 1 : -1))); if (y2 !== y) { y = y2; g[y * X + x] = '~'; } } } }
  put('^', KIND.hill[0] + int(KIND.hill[1] - KIND.hill[0] + 1)); put(':', KIND.rock); const D = { wells: KIND.wells, map: [], who: [], plan: [] }; for (let y = 0; y < Y; y++) D.map.push(g.slice(y * X, y * X + X).join('')); S.DAYS.length = 0; S.DAYS.push(D); const q = S.start({}), used = [];
  for (let t = 0; D.who.length < KIND.who && t < 300; t++) { const a = int(N), b = int(N), ed = i => i % X === 0 || i % X === X - 1 || i < X || i >= N - X; if (!ed(a) || g[a] !== '.' && g[a] !== ':' || g[b] !== '.' && g[b] !== ':' || used.some(u => Math.abs(u % X - a % X) + Math.abs((u / X | 0) - (a / X | 0)) < 2 || Math.abs(u % X - b % X) + Math.abs((u / X | 0) - (b / X | 0)) < 2)) continue; const d = S.far(q, b)[a]; if (d == null || d < (dayN === 1 ? 8 : 6) || d > 12) continue; D.who.push([D.who.length, a, b]); used.push(a, b); } return D.who.length < KIND.who ? null : D;
}
/* the well that helps most now, then the next: what a child does who does not look ahead */
const greedy = D => { S.DAYS.length = 0; S.DAYS.push(D); const q = S.start({}); while (S.left(q) > 0) { let b = -1, v = -1e9; for (let i = 0; i < N; i++) if (S.free(q, i) && !q.set.includes(i)) { const z = S.copy(q); z.set.push(i); const w = S.worth(z); if (w > v) { v = w; b = i; } } S.tap(q, b); } return S.roads(q).filter(r => r.ok).length; };
const any = (D, n) => { S.DAYS.length = 0; S.DAYS.push(D); let t = 0; for (let k = 0; k < n; k++) { const q = S.start({}), F = []; for (let i = 0; i < N; i++) if (S.free(q, i)) F.push(i); while (S.left(q) > 0) { const i = F[int(F.length)]; if (!q.set.includes(i)) S.tap(q, i); } t += S.roads(q).filter(r => r.ok).length; } return t / n; };
module.exports = { count, greedy, any };
if (require.main === module) {
  const end = Date.now() + secs * 1000, out = []; let n = 0; while (Date.now() < end) { const D = map(); if (!D) continue; n++; const G = greedy(D); if (dayN > 2 && G >= KIND.who - (dayN === 5 ? 1 : 0)) continue; if (dayN === 1 && G < 1) continue; const c = count(D, dayN === 1 ? 400 : 60); if (!c.good.length) continue; if (dayN === 1 ? c.good.length > 40 : c.good.length > (dayN === 2 ? 24 : 12)) continue; D.plan = c.good.slice(0, 3); const a = any(D, 60);
    /* how much is shared: wells that more than one road drinks from */
    const q = (S.DAYS.length = 0, S.DAYS.push(D), S.start({})); q.set = c.good[0].slice(); const R = S.roads(q), use = q.set.map(w => R.filter(r => r.path.includes(w)).length), sh = use.filter(u => u > 1).length, len = R.reduce((x, r) => x + r.path.length - 1, 0);
    out.push({ s: sh * 3 + (KIND.who - G) * 4 + len * .25 - Math.abs(c.good.length - [0, 18, 6, 4, 3, 2][dayN]) * (dayN === 1 ? .5 : 1.2) - (use.includes(0) ? 6 : 0) - a * 2, G, ways: c.good.length + '/' + c.all, a: +a.toFixed(1), use: use.join(''), len, D }); }
  out.sort((a, b) => b.s - a.s); console.log(n + ' tried, ' + out.length + ' kept'); out.slice(0, 5).forEach(o => console.log(`score ${o.s.toFixed(1)} greedy ${o.G}/${KIND.who} ways ${o.ways} any ${o.a} use ${o.use} steps ${o.len}\n` + JSON.stringify(o.D)));
}
