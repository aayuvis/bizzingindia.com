/* Sabhyata, age eight: the rules of Shivaji's lights (docs/35). It plays in Node: tools/check-nagar.js lights.
   Night, the sea, and a fort on an island. EVERY SHIP SAILS STRAIGHT TO THE NEAREST LIGHT. That is the whole of it.
   The harbour light is always on, so every ship comes home: the friends, and the grey ones with nobody aboard. Light a lamp
   on the rocks and whoever is nearer to it than to the harbour goes there instead, and stops on the rocks.
     a grey ship    must end on rocks; in the harbour it breathes on one lamp of the fort, and the lamp goes out
     a friend       must come home; on the rocks, somebody takes one lamp off the wall and rows out to fetch them
   A line that meets a rock ends there. On the last nights a bell rings when the ships are half way, and the lamps can be
   changed once. On the hardest night the tide is out by then, and the low rocks are above the water.
   Nothing is random: where every ship will end is worked out from the lamps, and drawn on the sea before the child says go. */
(function (W) {
  'use strict';
  var LAMPS = 9, HOME = [0, 2], REEF = 1.5;
  /* night by night. posts: where a lamp can be lit, each on its own reef. rocks: [x, y, how wide]; low: under the water until
     the bell. ships: [x, y, 1 for a friend]. bell: how far everybody has sailed when it rings (0: no bell). plan: one way that
     loses nobody, before the bell and after it. Found by tools/find-lights.js, which measures how hard each one is */
  var NIGHTS = [
    { flames: 1, bell: 0, posts: [[-11, 19.2], [-4.6, 7.9], [5, 13.1]], rocks: [[-3.8, 15.3, 1.6]], low: [], ships: [[11.2, 14.2]], plan: [[2], [2]] },
    { flames: 1, bell: 0, posts: [[-7.6, 14.2], [4.4, 19.9], [10.7, 15.7], [9.9, 6]], rocks: [[-.7, 8, 1.2]], low: [], ships: [[-10.7, 6.5], [-7.8, 18.5], [6.6, 12.6, 1]], plan: [[0], [0]] },
    { flames: 2, bell: 0, posts: [[.5, 11.7], [4.7, 16], [-10.4, 17.6], [10.2, 9.7], [-5, 17.6]], rocks: [[10.8, 18.5, 1.8], [-8.2, 13.7, 1.1]], low: [], ships: [[-11.9, 8.5, 1], [-9.9, 23.6], [-7.9, 8.7, 1], [9.5, 5.9], [11.8, 25.3]], plan: [[1, 3], [1, 3]] },
    { flames: 2, bell: 9.6, posts: [[7.8, 10.6], [5.9, 20.2], [-1.2, 8.7], [-7, 4.8], [-3.7, 16.9], [-8.8, 19.9]], rocks: [[.2, 14.4, 1.7], [-7.3, 14.9, 1.7], [7, 15.2, 1.1]], low: [], ships: [[-9.9, 11.5], [-1.8, 20.5, 1], [-1.6, 24.8, 1], [11.2, 5.5], [11.9, 19.5]], plan: [[0, 3], []] },
    { flames: 3, bell: 8, posts: [[11.2, 4.6], [-10, 20.3], [-.1, 20.4], [0, 7.6], [3.4, 15.2], [-11, 9.7], [-5.1, 20.4]], rocks: [[-7.2, 13.5, 1.2], [-10.9, 14.2, 1.6]], low: [[-8.3, 6.8, 1.3], [7.7, 17.9, 1.3], [7, 4.7, 1.8]], ships: [[-11.8, 5.8], [-.5, 24.1], [4.4, 19.6, 1], [6.5, 23.4, 1], [9.8, 15.1], [10, 25.4, 1], [11.6, 8.5]], plan: [[0, 5], [1, 5]] }
  ];
  function start(o) { o = o || {}; return { n: o.easy ? Math.min(3, NIGHTS.length) : NIGHTS.length, i: 0, on: [], calls: o.more ? 2 : 1, led: -1, lamps: LAMPS }; }
  function night(q) { return NIGHTS[q.i]; }
  function flames(q) { return night(q).flames; }
  function lit(q, i) { return q.on.indexOf(i) >= 0; }
  function left(q) { return flames(q) - q.on.length; }
  function can(q, i) { return !!night(q).posts[i] && (lit(q, i) || left(q) > 0); }
  function tap(q, i) { if (!can(q, i)) return false; if (lit(q, i)) q.on = q.on.filter(function (k) { return k !== i; }); else q.on = q.on.concat([i]).sort(); return true; }
  function far(a, b, c, d) { return Math.sqrt((a - c) * (a - c) + (b - d) * (b - d)); }
  /* the nearest light from here: -1 is the harbour */
  function nearest(q, x, y) { var b = -1, d = far(x, y, HOME[0], HOME[1]); q.on.forEach(function (i) { var p = night(q).posts[i], e = far(x, y, p[0], p[1]); if (e < d) { d = e; b = i; } }); return b; }
  /* everything a ship can stop on, before the bell (h 0) or after it (h 1) */
  function stones(q, h) { var N = night(q); return N.posts.map(function (p) { return [p[0], p[1], REEF]; }).concat(N.rocks, h ? N.low || [] : []); }
  /* straight on from (x, y) towards (tx, ty), at most `go` far: how far it gets, and whether a rock stopped it */
  function leg(x, y, tx, ty, S, go) {
    var L = far(x, y, tx, ty), ux = L ? (tx - x) / L : 0, uy = L ? (ty - y) / L : 0, t = Math.min(L, go), hit = false; S.forEach(function (s) {
      var dx = s[0] - x, dy = s[1] - y, along = dx * ux + dy * uy, off = dx * dx + dy * dy - along * along, r2 = s[2] * s[2]; if (off >= r2) return; var a = along - Math.sqrt(r2 - off), z = along + Math.sqrt(r2 - off); if (z < 0) return; if (a < 0) a = 0; if (a <= t) { t = a; hit = true; }
    }); return { x: x + ux * t, y: y + uy * t, t: t, hit: hit, there: !hit && t >= L - 1e-9 };
  }
  /* the ships as they stand: h is which half of the night it is */
  function begin(q) { return { h: 0, s: night(q).ships.map(function (s) { return { x: s[0], y: s[1], f: !!s[2], end: null }; }) }; }
  /* one half of the night for one ship: where it goes, to which light, and how it ends if it ends */
  function half(q, h, s, i) {
    if (s.end) return { x: s.x, y: s.y, f: s.f, end: s.end, to: s.to }; var N = night(q), led = q.led === i, to = led ? -1 : nearest(q, s.x, s.y), p = to < 0 ? HOME : N.posts[to], g = leg(s.x, s.y, p[0], p[1], led ? [] : stones(q, h), h || !N.bell ? 1e9 : N.bell);
    return { x: g.x, y: g.y, f: s.f, to: to, end: g.hit ? 'rock' : g.there ? 'home' : null };
  }
  function sail(q, m) { return { h: 1, s: m.s.map(function (s, i) { return half(q, m.h, s, i); }) }; }
  /* the line drawn on the sea: from here, to where the bell finds it (when there is one ahead), to where it will end if no lamp is changed */
  function line(q, m, i) { var s = m.s[i], a = half(q, m.h, s, i), pts = [[s.x, s.y], [a.x, a.y]], bell = null, z = a; if (!a.end) { bell = [a.x, a.y]; z = half(q, 1, a, i); pts.push([z.x, z.y]); } return { pts: pts, bell: bell, end: z.end, to: z.to, ok: right(s.f, z.end) }; }
  function right(f, end) { return f ? end === 'home' : end === 'rock'; }
  function lost(q, m) { var n = 0; m.s.forEach(function (s, i) { if (!line(q, m, i).ok) n++; }); return Math.min(q.lamps, n); }
  /* the pilot boat: one friend is rowed home whatever the lamps say. Once in the whole battle */
  function lead(q, m, i) { if (!q.calls || !m.s[i] || !m.s[i].f || m.s[i].end || q.led >= 0) return false; q.led = i; q.calls--; return true; }
  /* after the bell the best lamps depend on where the ships have really come to: try them all, and change as little as possible */
  function best(q, m) {
    var n = night(q).posts.length, f = flames(q), b = q.on, v = -1, z = copy(q), all = [[]], i; (function more(s, k) { for (; k < n; k++) { var t = s.concat(k); all.push(t); if (t.length < f) more(t, k + 1); } })([], 0);
    all.forEach(function (s) { z.on = s; var ok = m.s.length - lost(Object.assign({}, z, { lamps: 99 }), m), d = 0; for (i = 0; i < n; i++) if ((s.indexOf(i) >= 0) !== (q.on.indexOf(i) >= 0)) d++; ok -= d * .01; if (ok > v + 1e-9) { v = ok; b = s; } }); return b;
  }
  /* the next lamp an old sailor would touch: [post, 1 to light it or 0 to put it out] */
  function tip(q, m) { var P = m.h ? best(q, m) : night(q).plan[0], i; for (i = 0; i < q.on.length; i++) if (P.indexOf(q.on[i]) < 0) return [q.on[i], 0]; for (i = 0; i < P.length; i++) if (!lit(q, P[i])) return [P[i], 1]; return null; }
  function copy(q) { return Object.assign({}, q, { on: q.on.slice() }); }
  function next(q, m) { var z = copy(q); z.lamps -= m.s.filter(function (s) { return !right(s.f, s.end); }).length; z.lamps = Math.max(0, z.lamps); z.on = []; z.led = -1; z.i++; return z; }
  /* the hardest a night can be read: the whole night with these lamps before the bell and those after it. How many ships end right */
  function whole(q, a, b) { var z = copy(q), m; z.on = a; m = sail(z, begin(z)); if (night(q).bell) { z.on = b; m = sail(z, m); } return m.s.filter(function (s) { return right(s.f, s.end); }).length; }
  var api = { LAMPS: LAMPS, HOME: HOME, REEF: REEF, NIGHTS: NIGHTS, start: start, night: night, flames: flames, lit: lit, left: left, can: can, tap: tap, nearest: nearest, stones: stones, begin: begin, sail: sail, line: line, right: right, lost: lost, lead: lead, best: best, tip: tip, next: next, copy: copy, whole: whole };
  W.IND_NAGAR_LIGHTS = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
