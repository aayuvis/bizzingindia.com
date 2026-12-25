#!/usr/bin/env node
/* Looks for maps for Khusrau's song (app/nagar-song.js), and measures how hard each one is.
   node tools/find-song.js <night 1-5> <seconds> <seed> */
const S = require('../app/nagar-song.js'), [night, secs, seed0] = process.argv.slice(2).map(Number), N = 7; let seed = seed0 || 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, int = n => Math.floor(rnd() * n), shuf = a => a.map(x => [rnd(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
/* what each night is made of: singers a beat, mists awake, mists asleep and when they wake, how many squares nothing gets past */
const KIND = { 1: { sing: 2, mist: 1, sleep: [], wall: [6, 9], edge: 1 }, 2: { sing: 2, mist: 1, sleep: [], wall: [5, 8] }, 3: { sing: 3, mist: 2, sleep: [], wall: [4, 7] }, 4: { sing: 2, mist: 1, sleep: [3, 4], wall: [6, 9] }, 5: { sing: 3, mist: 2, sleep: [3, 4], wall: [5, 8] } }[night];
function map() {
  const g = Array(N * N).fill('.'), xy = i => [i % N, i / N | 0]; let w = KIND.wall[0] + int(KIND.wall[1] - KIND.wall[0] + 1);
  if (rnd() < .8) { const x = int(N - 1), y = int(N - 1); [[0, 0], [1, 0], [0, 1], [1, 1]].slice(0, rnd() < .5 ? 2 : 4).forEach(d => { g[(y + d[1]) * N + x + d[0]] = '#'; w--; }); } for (let t = 0; w > 0 && t < 60; t++) { const i = int(N * N); if (g[i] === '.') { g[i] = rnd() < .3 ? 'D' : 'T'; w--; } }
  const M = [], far = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); for (let t = 0; M.length < KIND.mist + KIND.sleep.length && t < 200; t++) { const i = int(N * N), c = xy(i); if (g[i] !== '.' || M.some(m => far(m, c) < 4)) continue; if (KIND.edge && c[0] % (N - 1) && c[1] % (N - 1)) continue; M.push([c[0], c[1], M.length < KIND.mist ? 0 : KIND.sleep[M.length - KIND.mist]]); } if (M.length < KIND.mist + KIND.sleep.length) return null;
  let L = 0; for (const i of shuf([...g.keys()])) { if (L >= 9) break; const c = xy(i); if (g[i] !== '.' || M.some(m => far(m, c) < 2) || S.NEAR[i].filter(k => g[k] === 'o').length > 1) continue; g[i] = 'o'; L++; } if (L < 9) return null;
  const R = []; for (let y = 0; y < N; y++) R.push(g.slice(y * N, y * N + N).join('')); return { sing: KIND.sing, map: R, mist: M };
}
const at = m => { S.NIGHTS.length = 0; S.NIGHTS.push(m); return S.start({}); };
const go = (m, f) => { let q = at(m), b = 0; while (!S.done(q) && b++ < 30) { f(q); q = S.step(q).q; } return [q.lamps, b, q.took]; };
const P = {
  think: q => { S.think(q).first.forEach(i => S.tap(q, i)); },                                   /* thinking ahead */
  one: q => { for (let k = 0; k < 3; k++) { const L = S.few(q, 1); if (L.length) S.tap(q, L[0]); } },     /* the best roof for now, one at a time */
  front: q => { const g = S.sung(q); shuf([...g.keys()].filter(i => S.free(q, i) && S.NEAR[i].some(k => g[k] === 1))).slice(0, S.left(q)).forEach(i => S.tap(q, i)); },   /* sing wherever the mist is about to go */
  any: q => { shuf([...q.g.keys()].filter(i => S.free(q, i))).slice(0, S.left(q)).forEach(i => S.tap(q, i)); } };
const mean = (m, f, n) => { let t = 0; for (let i = 0; i < n; i++) t += go(m, f)[0]; return t / n; };
module.exports = { P, go, mean, at };
if (require.main === module) { const out = [], end = Date.now() + secs * 1000; let n = 0; while (Date.now() < end) { const m = map(); if (!m) continue; n++; const fr = mean(m, P.front, 5); if (fr > (night === 1 ? 9 : night === 2 ? 8.4 : 7) || night === 2 && fr < 6) continue; const t = go(m, P.think); if (t[0] < 9) continue; const o = go(m, P.one), f = mean(m, P.front, 30), a = mean(m, P.any, 20); out.push({ s: (night === 1 ? f + (9 - Math.abs(t[1] - 2)) : night === 2 ? (o[0] > 5 && o[0] < 9 ? 5 : 0) + (t[1] === 3 ? 3 : 0) + 3 - Math.abs(f - 7) : 9 - f + (9 - o[0]) * 1.2 + (t[1] > 3 ? 1.5 : 0) + (t[1] > 4 ? 1 : 0)), think: t.join('/'), one: o.join('/'), front: +f.toFixed(1), any: +a.toFixed(1), m }); } out.sort((a, b) => b.s - a.s); console.log(n, 'maps', out.length, 'good'); out.slice(0, 5).forEach(o => console.log(JSON.stringify(o))); }
