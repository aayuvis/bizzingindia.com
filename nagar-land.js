/* Sabhyata, age thirteen: the rules of the landing (docs/35). It plays in Node: tools/check-nagar.js land.
   The last ninety metres above the Moon, seen from the side. There is no air: nothing slows the lander but its own engines.
     the engine      pushes against the fall while it is held, along the way the lander stands, and burns fuel
     leaning         moves it sideways; let go, and it stands up again. What sideways speed it has, it keeps
     a landing       is soft at two metres a second or less, one metre a second or less sideways, upright, with all its feet on level ground
     a hard landing  bends a leg. Anything faster, or on a slope or a boulder, and it tips over
     the gold line   is how high a full push would only just stop it: `late` below it is too late
   After a landing that failed the child changes one thing and flies again, and it stays changed: stronger legs, quicker turns, a better
   map (it starts nearer to level ground), an eye for speed (over level ground it stops its own drift). Once, it can hold itself still and look.
   Five landings, nine lamps, new each time: straight down; a sideways speed; boulders; a crater, and dust; one engine that is weaker.
   Equal steps, nothing random: the same hands always land the same way. */
(function (W) {
  'use strict';
  var LAMPS = 9, DT = 1 / 60, G = 1.62, PUSH = 4.4, LEAN = .44, TURN = .95, FEET = 4.6, SOFT = 2, HARD = 3.4, SIDE = 1, X0 = 50, TOP = 104, FIX = ['legs', 'turn', 'map', 'eye'];
  /* at: x, height, sideways, down. land: the ground, points joined by straight lines. stones: x and size. pull: the lean a weak engine gives */
  var DAYS = [
    { n: 1, fuel: 11, at: [0, 90, 0, -4], land: [[-60, 6], [-44, 4], [-34, 0], [34, 0], [46, 5], [60, 7]], stones: [] },
    { n: 2, fuel: 11, at: [-38, 90, 5, -4], land: [[-60, 9], [-40, 7], [-24, 12], [-8, 9], [1, 0], [36, 0], [44, 8], [60, 12]], stones: [] },
    { n: 2, fuel: 10, at: [-12, 90, 2.5, -5], land: [[-60, 5], [-46, 0], [40, 0], [50, 7], [60, 10]], stones: [[-30, 3], [-22, 2], [-9, 2.4], [-1, 3.4], [8, 2], [15, 2.8]] },
    { n: 2, fuel: 10.5, dust: 15, at: [36, 90, -4, -6], land: [[-60, 12], [-40, 14], [-31, 10], [-23, -4], [3, -4], [10, 11], [18, 14], [34, 8], [46, 12], [60, 14]], stones: [] },
    { n: 2, fuel: 10.5, pull: .11, at: [40, 92, -7, -8], land: [[-60, 16], [-48, 13], [-42, 4], [-16, 4], [-11, 16], [-5, 24], [2, 20], [10, 6], [24, 10], [40, 4], [60, 9]], stones: [[14, 3], [29, 2.4]] }
  ];
  function start(o) { o = o || {}; return open({ n: o.easy ? 3 : DAYS.length, i: 0, calls: o.more ? 2 : 1, lamps: LAMPS, easy: !!o.easy, fix: o.easy ? { legs: 1, eye: 1 } : {} }); }
  function day(q) { return DAYS[q.i]; }
  function open(q) { var d = day(q); q.x = d.at[0]; q.y = d.at[1]; q.vx = d.at[2]; q.vy = d.at[3]; q.a = 0; q.fuel = d.fuel; q.t = 0; q.k = 0; q.on = false; q.lean = 0; q.over = null; q.still = 0;
    if (q.fix.map) { var L = level(q), b = null, i, w; for (i = 0; i < L.length; i++) { w = L[i][1] - L[i][0]; if (w > 6 && (!b || Math.abs((L[i][0] + L[i][1]) / 2 - q.x) < Math.abs(b - q.x))) b = (L[i][0] + L[i][1]) / 2; } if (b != null) { q.x += (b - q.x) * .55; q.vx *= .5; } } return q; }
  /* how high the ground is, boulders and all */
  function bare(q, x) { var L = day(q).land, i; if (x <= L[0][0]) return L[0][1]; for (i = 1; i < L.length; i++) if (x <= L[i][0]) return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * (x - L[i - 1][0]) / (L[i][0] - L[i - 1][0]); return L[L.length - 1][1]; }
  function ground(q, x) { var h = bare(q, x); day(q).stones.forEach(function (s) { var d = Math.abs(x - s[0]) / s[1]; if (d < 1) h = Math.max(h, bare(q, s[0]) + s[1] * 1.15 * Math.sqrt(1 - d * d)); }); return h; }
  /* the highest thing under its feet, and whether all of it is level. Looked up every five centimetres once, because the dots ask it a thousand times */
  var FAST = [], NX = Math.round(2 * (X0 + 12) / .05);
  function under(q, x) {
    var T = FAST[q.i], k, u, a, h, hi, lo; if (!T) { T = FAST[q.i] = { hi: new Float64Array(NX + 1), d: new Float64Array(NX + 1) }; for (k = 0; k <= NX; k++) { a = k * .05 - X0 - 12; hi = -99; lo = 99; for (u = -FEET; u <= FEET + .01; u += FEET / 4) { h = ground(q, a + u); hi = Math.max(hi, h); lo = Math.min(lo, h); } T.hi[k] = hi; T.d[k] = hi - lo; } }
    k = Math.max(0, Math.min(NX, Math.round((x + X0 + 12) / .05))); return { h: T.hi[k], flat: T.d[k] < (q.fix.legs ? 1.9 : 1.1) };
  }
  function limit(q) { return q.fix.legs ? HARD : SOFT; }
  function hold(q, on, lean) { q.on = !!on; q.lean = Math.max(-1, Math.min(1, lean || 0)); }
  function step(q) {
    if (q.over) return q;
    if (q.still > 0) { if (q.on) q.still = 0; else { q.still = Math.max(0, q.still - DT); q.vx *= .93; q.vy *= .93; q.a *= .93; if (Math.abs(q.vx) + Math.abs(q.vy) < .05) q.vx = q.vy = 0; q.x += q.vx * DT; q.y += q.vy * DT; q.t += DT; q.k++; return q; } }
    var d = day(q), want = q.lean * LEAN, turn = TURN * (q.fix.turn ? 2.5 : 1) * DT, on = q.on && q.fuel > 0, u;
    /* the speed eye: over level ground, when nobody steers, it leans against its own drift */
    if (q.fix.eye && !q.lean && on && (u = under(q, q.x + q.vx * .8)).flat && q.y - u.h < 34) want = Math.max(-LEAN, Math.min(LEAN, -q.vx * .32 - (d.pull || 0)));
    q.a += Math.max(-turn, Math.min(turn, want - q.a)); if (on) { var a = q.a + (d.pull || 0); q.vx += Math.sin(a) * PUSH * DT; q.vy += Math.cos(a) * PUSH * DT; q.fuel = Math.max(0, q.fuel - DT); }
    q.vy -= G * DT; q.x += q.vx * DT; q.y += q.vy * DT; q.t += DT; q.k++; if (q.y > TOP) { q.y = TOP; if (q.vy > 0) q.vy = 0; } if (Math.abs(q.x) > X0) { q.x = X0 * (q.x < 0 ? -1 : 1); q.vx = 0; }
    u = under(q, q.x); if (q.y <= u.h && q.vy <= 0) { q.y = u.h; q.over = judge(q, u); } return q;
  }
  function judge(q, u) {
    var v = -q.vy, s = Math.abs(q.vx), L = limit(q), why = !u.flat ? 'slope' : s > SIDE + (q.fix.legs ? .6 : 0) ? 'side' : v > L ? 'fast' : Math.abs(q.a) > .30 ? 'tilt' : '', how = !why ? 'soft' : why === 'fast' && v <= L + 1.4 || why === 'side' && s <= 2 && v <= L ? 'hard' : 'crash', n = day(q).n;
    return { how: how, why: why, v: v, side: s, lost: how === 'soft' ? 0 : how === 'hard' ? 1 : n };
  }
  /* the height above the ground at which a full push from now would only just stop it */
  function late(q) { var v = -q.vy; return v <= 1.4 ? 0 : (v * v - 1.4 * 1.4) / (2 * (PUSH * Math.cos(q.a) - G)); }
  /* where it would come down with the engine off, and how fast */
  function fall(q) { var x = q.x, y = q.y, vx = q.vx, vy = q.vy, P = [], k; for (k = 0; k < 1800; k++) { vy -= G * DT; x += vx * DT; y += vy * DT; if (Math.abs(x) > X0) { x = X0 * (x < 0 ? -1 : 1); vx = 0; } if (k % 20 === 0) P.push([x, y]); var u = under(q, x); if (y <= u.h) return { x: x, y: u.h, v: -vy, flat: u.flat, path: P }; } return { x: x, y: y, v: -vy, flat: false, path: P }; }
  /* the level places, for the better map */
  var LEV = {};
  function level(q) { var key = q.i + (q.fix.legs ? 'l' : ''), L = LEV[key], a = null, x; if (L) return L; L = LEV[key] = []; for (x = -X0; x <= X0; x += .5) { if (under(q, x).flat && Math.abs(bare(q, x + 1) - bare(q, x - 1)) < .3) { if (a == null) a = x; } else if (a != null) { if (x - a > 1) L.push([a, x - .5, bare(q, (a + x) / 2)]); a = null; } } if (a != null) L.push([a, X0, bare(q, (a + X0) / 2)]); return L; }
  /* the adviser: which level place is nearest to where it is drifting; go there first, high enough to clear what lies between, and then come down */
  function tip(q) {
    var L = level(q), z = q.x + q.vx * 5, to = 0, best = 1e9, i, c, d, m, w, u = under(q, q.x), h = q.y - u.h, v = -q.vy, p = day(q).pull || 0, far, vx, lean, hill = -99, x, safe;
    for (i = 0; i < L.length; i++) { w = L[i][1] - L[i][0]; m = Math.min(5, w / 2); c = Math.max(L[i][0] + m, Math.min(L[i][1] - m, z)); d = Math.abs(c - z) + (w < 9 ? 12 : 0); if (d < best) { best = d; to = c; } }
    far = to - q.x; for (x = Math.min(q.x, to); x <= Math.max(q.x, to) + .1; x += 1) hill = Math.max(hill, under(q, x).h);
    vx = Math.abs(far) < 2 ? 0 : Math.max(-7, Math.min(7, far * .34)); if (h < 6) vx = 0; lean = Math.max(-1, Math.min(1, ((vx - q.vx) * .40 - p) / LEAN)); if (Math.abs(vx - q.vx) < .25) lean = -p / LEAN;
    safe = h < 1.5 ? .9 : Math.min(11, Math.sqrt(.9 * .9 + 2 * 1.35 * (h - 1.5))); if (Math.abs(far) > 5) safe = Math.min(safe, Math.max(0, (q.y - hill - 6)) / Math.max(1, Math.abs(far) / Math.max(1.5, Math.abs(q.vx))) + 1);
    return { on: v > safe || Math.abs(vx - q.vx) > 1.4 && v > 0 && Math.abs(q.a - lean * LEAN) < .2, lean: Math.abs(lean) < .06 ? 0 : lean, to: to };
  }
  function call(q) { if (!q.calls || q.over || q.y - under(q, q.x).h < 4) return false; q.calls--; q.still = 7; q.on = false; q.lean = 0; return true; }
  function copy(q) { var z = {}, k; for (k in q) z[k] = q[k]; z.fix = {}; for (k in q.fix) z.fix[k] = q.fix[k]; return z; }
  W.IND_NAGAR_LAND = { LAMPS: LAMPS, DT: DT, G: G, PUSH: PUSH, LEAN: LEAN, FEET: FEET, SOFT: SOFT, SIDE: SIDE, X0: X0, TOP: TOP, FIX: FIX, DAYS: DAYS, start: start, open: open, day: day, bare: bare, ground: ground, under: under, limit: limit, hold: hold, step: step, late: late, fall: fall, level: level, tip: tip, call: call, copy: copy };
  if (typeof module !== 'undefined' && module.exports) module.exports = W.IND_NAGAR_LAND;
})(typeof window !== 'undefined' ? window : {});
