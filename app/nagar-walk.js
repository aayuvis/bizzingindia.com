/* Sabhyata, age eleven: the walk to the sea (docs/35). The rules, with no screen and nothing random, so tools/check-nagar.js can walk it in Node.
   A stretch is a count of eight steps and then rounds. In a round the road plays eight steps and the child plays the same eight. Every village that
   joins adds ONE beat to what was there, so a round is the last one and a little more. Time is given in, never read here. */
(function (W) {
  'use strict';
  var BAR = 8, SLIP = 1, WIN = .19, LATE = .14, DAYS = [
    /* see: 2 every mark is on the road, 1 only empty rings, 0 nothing but what was heard */
    { slot: .37, see: 2, rounds: ['L...L...', 'L...L.L.', 'L.L.L.L.'] },
    { slot: .36, see: 2, rounds: ['L...H...', 'L...H.H.', 'L.L.H.H.', 'L.LLH.H.'] },
    { slot: .36, see: 1, rounds: ['L.H.....', 'L.H.L...', 'L.H.LH..', 'L.HHLH..'] },
    { slot: .36, see: 0, rounds: ['H...L...', 'H..LL...', 'H..LL.H.', 'HH.LL.H.', 'HH.LL.HL'] },
    /* three they know, and then the song changes, and it is quicker */
    { slot: .36, see: 0, change: 3, quick: .32, rounds: ['L.LLH.H.', 'L.HHLH..', 'HH.LL.H.', 'L..H....', 'L..H..L.', 'L..HH.L.', 'L..HH.LH'] }
  ];
  function start(o) { o = o || {}; return { i: 0, n: o.easy ? 3 : 5, lamps: 9, easy: !!o.easy, slow: 0, show: 0, late: 0, on: false, over: null }; }
  function day(q) { return DAYS[q.i]; }
  function slot(q, r) { var d = day(q); return (d.change != null && r >= d.change ? d.quick : d.slot) * (q.easy ? 1.2 : 1) * (q.slow ? 1.3 : 1); }
  function win(q) { return WIN * (q.easy || q.slow ? 1.3 : 1); }
  function see(q) { return q.show ? 2 : day(q).see; }
  /* one stretch, laid out in time: every beat, whose it is, and where each round begins */
  function open(q) {
    var t = BAR * slot(q, 0), k; q.B = []; q.R = []; q.k = 0; q.t = 0; q.on = true; q.over = null; q.stray = [];
    day(q).rounds.forEach(function (p, r) {
      var s = slot(q, r), old = r ? day(q).rounds[r - 1] : '', R = { r: r, p: p, s: s, call: t, you: t + BAR * s, end: t + 2 * BAR * s, slips: 0, held: null, fresh: -1 };
      for (k = 0; k < BAR; k++) if (p[k] !== '.' && (day(q).change != null && r <= day(q).change ? false : r && p[k] !== old[k])) R.fresh = k;
      [0, 1].forEach(function (you) { for (k = 0; k < BAR; k++) if (p[k] !== '.') q.B.push({ t: t + (k + you * BAR) * s, hand: p[k], you: !!you, r: r, k: k, fresh: k === R.fresh, done: 0 }); });
      q.R.push(R); t = R.end;
    });
    q.end = t; return q;
  }
  /* where the walk is at time t: how many steps have been taken, though the song may have changed its pace */
  function steps(q, t) { var s0 = slot(q, 0), n = BAR, i, R; if (t < q.R[0].call) return t / s0; for (i = 0; i < q.R.length; i++) { R = q.R[i]; if (t < R.end || i === q.R.length - 1) return n + (t - R.call) / R.s; n += 2 * BAR; } }
  function round(q, t) { for (var i = 0; i < q.R.length; i++) if (t < q.R[i].end) return q.R[i]; return q.R[q.R.length - 1]; }
  /* time goes on: a beat nobody played is a slip, and a round is closed when its last beat can no longer be played */
  function step(q, t) {
    if (!q.on) return []; var got = [], w = win(q); q.t = t;
    t -= q.late; q.B.forEach(function (b) { if (b.you && !b.done && t > b.t + w) { b.done = -1; q.R[b.r].slips++; got.push(['miss', b]); } });
    q.R.forEach(function (R) { if (R.held == null && t > R.end - R.s + w) { R.held = R.slips <= SLIP; got.push([R.held ? 'held' : 'lost', R]); } });
    if (t > q.end) { q.on = false; var bad = q.R.filter(function (R) { return !R.held; }).length, lost = Math.min(3, bad); q.lamps = Math.max(0, q.lamps - lost); q.over = { bad: bad, lost: lost }; got.push(['over', q.over]); }
    return got;
  }
  /* a hand comes down. A slow telephone, or a child who is always a little late, is measured from the hits and allowed for (`late`), never punished.
     While the road plays its eight, a hand may practise and nothing is counted */
  function tap(q, hand, t) {
    if (!q.on) return null; var w = win(q), best = null, near = null; t -= q.late;
    q.B.forEach(function (b) { if (!b.you || b.done) return; var d = Math.abs(b.t - t); if (d <= w) { if (b.hand === hand && (!best || d < Math.abs(best.t - t))) best = b; if (!near || d < Math.abs(near.t - t)) near = b; } });
    if (best) { best.done = 1; best.off = t - best.t; q.late = Math.max(-LATE / 2, Math.min(LATE, q.late + best.off * .3)); return ['hit', best]; }
    if (near) { near.done = -1; q.R[near.r].slips++; return ['hand', near]; }   /* the right moment and the wrong hand */
    var R = round(q, t); if (t < R.you - w || R.held != null) return ['free', null]; R.slips++; q.stray.push(t); return ['stray', R];
  }
  /* back to the beginning of one round, for somebody who stopped in the middle of it */
  function rewind(q, z) { q.B.forEach(function (b) { if (b.r >= z.r) b.done = 0; }); q.R.forEach(function (R) { if (R.r >= z.r) { R.slips = 0; R.held = null; } }); q.stray = q.stray.filter(function (t) { return t < z.call; }); q.t = z.call; return q; }
  function again(q) { q.lamps += q.over ? q.over.lost : 0; return open(q); }
  function longest(q) { return q.R.reduce(function (a, R) { return Math.max(a, R.p.replace(/\./g, '').length); }, 0); }
  function copy(q) { return JSON.parse(JSON.stringify(q)); }
  var api = { DAYS: DAYS, BAR: BAR, SLIP: SLIP, start: start, day: day, slot: slot, win: win, see: see, open: open, steps: steps, round: round, step: step, tap: tap, rewind: rewind, again: again, longest: longest, copy: copy };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else W.IND_NAGAR_WALK = api;
})(typeof window !== 'undefined' ? window : this);
