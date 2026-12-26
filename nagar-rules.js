/* Sabhyata: the rules of the city (docs/35). No dice and no DOM: what the page forecasts is what happens.

   THE BUILDINGS CHANGE WITH THE AGE. A building remembers the age it was built in (`f`). When the age turns,
   the whole plan comes along in its old form. Learn the new way of ONE of a kind by hand and, when the season
   turns, the neighbours copy it. A building of this age does something its older self could not (NEW, WATER). A
   child may keep one building an age exactly as it was: it goes on standing, and tells a story every season.

   A season: works are spent, then step(). W water · G grain · B building stuff · K fine goods · S stories · F families. */
(function (W) {
  'use strict';
  /* what each kind costs, whether a family must work there, and the least it does in any age */
  var P = {
    home:   { c: 2 },
    field:  { c: 1, w: 1 },
    tank:   { c: 4 },
    store:  { c: 3 },
    kiln:   { c: 2, w: 1 },
    beads:  { c: 3, w: 1 },
    market: { c: 3, w: 1 },
    tree:   { c: 1, w: 1 },
    gate:   { c: 8, k: 3, s: 6 }
  };
  var KINDS = ['home', 'field', 'tank', 'store', 'kiln', 'beads', 'market', 'tree', 'gate'];
  var NEXT = ['rains', 'winter', 'summer'];
  /* the water of each age does its own thing, because it really did: see data-nagar.js for the words
     each: water every season · catch: more in the rains · keep: holds more · next: waters the fields beside it ·
     all: waters every field · sure: fills even when the rains fail · joy: a family more comes · sip: homes beside it
     drink from it · half: summer takes half · tale: a story a season */
  var WATER = { 2: { each: 1 }, 3: { next: 1 }, 4: { tale: 1 }, 5: { keep: 4, catch: 2 }, 6: { sure: 1 }, 7: { next: 1, each: 1 }, 8: { joy: 1 },
                9: { sip: 1 }, 10: { half: 1 }, 11: { each: 1, tale: 1 }, 12: { all: 1 }, 13: { each: 1, joy: 1 } };
  /* families to reach, by age; and the one trouble the age is known for (told a year before it comes)
     need: hands = works left unspent · W, S, K, B = in store · kind = that many of a kind, in this age's form */
  var AGE = [null,
    { years: 3, fam: 8 },
    { years: 2, fam: 9,  t: { id: 'flood',    at: 3, need: { hands: 2 }, lose: { G: 5, B: 3 } } },
    { years: 2, fam: 9,  t: { id: 'elephant', at: 4, need: { hands: 2 }, lose: { G: 7 } } },
    { years: 2, fam: 10, t: { id: 'locust',   at: 4, need: { hands: 2 }, lose: { G: 7 } } },
    { years: 2, fam: 10, t: { id: 'cyclone',  at: 3, need: { kind: 'home', n: 3 }, lose: { F: 2, B: 3 } } },
    { years: 2, fam: 10, t: { id: 'storm',    at: 3, need: { hands: 2 }, lose: { B: 6 } } },
    { years: 2, fam: 11, t: { id: 'dry',      at: 5, need: { W: 6 }, lose: { F: 2 }, dry: 1 } },
    { years: 2, fam: 11, t: { id: 'mist',     at: 4, need: { S: 5 }, lose: { S: 4, F: 1 } } },
    { years: 2, fam: 11, t: { id: 'fire',     at: 5, need: { W: 7 }, lose: { B: 6, K: 2 } } },
    { years: 2, fam: 12, t: { id: 'fire',     at: 4, need: { W: 5 }, lose: { B: 6, K: 2 } } },
    { years: 2, fam: 12, t: { id: 'forget',   at: 5, need: { S: 7 }, lose: { S: 4, F: 1 } } },
    { years: 2, fam: 12, t: { id: 'drought',  at: 5, need: { W: 6 }, lose: { F: 2 }, dry: 1 } },
    { years: 2, fam: 13, t: { id: 'heat',     at: 5, need: { W: 7 }, lose: { F: 2 } } }
  ];
  var by = function (a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1; };
  var high = function (s, c) { return s.age === 1 && c[0] === 0 && c[1] > 0 && c[1] < 4; };
  var bank = function (s, c) { return s.age === 1 ? c[1] === 0 || c[1] === 4 : c[1] === 4; };
  var of = function (s, p) { return s.b.filter(function (x) { return x.p === p; }); };
  var at = function (s, c) { return s.b.filter(function (x) { return x.at[0] === c[0] && x.at[1] === c[1]; })[0] || null; };
  var near = function (s, c, p) { return s.b.some(function (x) { return x.p === p && by(x.at, c); }); };
  var near1 = function (s, c, p) { return s.b.some(function (x) { return x.p === p && by(x.at, c) && now(s, x); }); };
  /* this age's form, and only in an age that has a new form to have */
  function now(s, x) { return s.age > 1 && x.f === s.age; }
  function water(s) { return WATER[s.age] || {}; }
  function has(s, k) { return of(s, 'tank').some(function (x) { return now(s, x); }) && water(s)[k] || 0; }
  function len(s) { return AGE[s.age].years * 3; }
  function over(s) { return s.t >= len(s); }
  function kind(s) { return NEXT[s.t % 3]; }
  function year(s) { return Math.floor(s.t / 3) + 1; }
  function dryYear(s) { return s.age === 1 ? year(s) === 3 : !!(AGE[s.age].t && AGE[s.age].t.dry && year(s) === 2); }
  function rooms(s, h) { return (now(s, h) ? 3 : 2) - (smoky(s, h.at) ? 1 : 0); }
  /* smoke: an old kiln beside a home. From the second age the new yards are built with a chimney, away from the wind */
  function smoky(s, c) { return s.b.some(function (x) { return x.p === 'kiln' && by(x.at, c) && !now(s, x); }); }
  function room(s) { return of(s, 'home').reduce(function (n, h) { return n + rooms(s, h); }, 0); }
  function wcap(s) { return 2 + of(s, 'tank').reduce(function (n, x) { return n + 6 + (now(s, x) ? water(s).keep || 0 : 0); }, 0); }
  function gcap(s) { return 8 + of(s, 'store').reduce(function (n, x) { return n + 10 + (now(s, x) ? 4 : 0); }, 0); }
  function working(s) { var n = s.F, r = []; s.b.forEach(function (x) { if (P[x.p].w && n > 0) { r.push(x); n--; } }); return r; }
  /* the kinds whose new form this town has learned (one stands), and those still built the old way */
  function learned(s, p) { return s.age === 1 || s.b.some(function (x) { return x.p === p && now(s, x) && !x.keep; }); }
  function old(s) { return s.age === 1 ? [] : s.b.filter(function (x) { return x.p !== 'gate' && x.f !== s.age && !x.keep; }); }
  /* the ideas of the fourth age, one to a child, for good: zero (count it first: a change costs 1 less) · books (a storyteller
     tells 1 more) · year (a field sown on the right day gives 1 more). And `iron`, once found: a story a season that never rusts */
  var IDEAS = ['zero', 'books', 'year'];
  function change(p, s) { return Math.max(1, Math.ceil(P[p].c / 2) - (s && s.idea === 'zero' ? 1 : 0)); }

  function start(o) {
    o = o || {};
    if (!o.age || o.age === 1) return { age: 1, t: 0, W: 2, G: 6 + (o.easy ? 4 : 0), B: 12 + (o.easy ? 4 : 0), K: 0, S: 0, F: 2, hands: 3, left: 0, dry: 0, held: null, easy: !!o.easy, fam: 12,
      b: [{ p: 'home', at: [2, 1], f: 1 }, { p: 'field', at: [3, 0], f: 1 }] };
    /* the plan comes along: everything but the great work, which stays where it was raised */
    var b = (o.b || []).filter(function (x) { return x.p !== 'gate'; }).map(function (x) { return { p: x.p, at: x.at.slice(), f: x.f || 1, keep: x.keep || 0 }; });
    if (!b.some(function (x) { return x.p === 'home'; })) b.push({ p: 'home', at: free(b), f: o.age - 1, keep: 0 });
    if (!b.some(function (x) { return x.p === 'field'; })) b.push({ p: 'field', at: free(b), f: o.age - 1, keep: 0 });
    var s = { age: o.age, gift: o.gift || '', idea: o.idea || '', iron: o.iron ? 1 : 0, t: 0, W: 0, G: 8 + (o.easy ? 4 : 0), B: 12 + (o.easy ? 4 : 0), K: 1, S: 2, F: 0, hands: 3, left: 0, dry: 0, held: null, easy: !!o.easy, b: b };
    s.fam = Math.min(WATER[o.age].joy ? 18 : 15, Math.max(AGE[o.age].fam, 3 * of(s, 'home').length)); s.W = Math.min(wcap(s), 6); s.F = Math.min(6, Math.max(3, Math.min(o.F || 4, room(s)))); return s;
  }
  function free(b) { for (var i = 0; i < 25; i++) { var c = [(i * 7 + 12) % 25 / 5 | 0, (i * 7 + 12) % 5]; if (!b.some(function (x) { return x.at[0] === c[0] && x.at[1] === c[1]; })) return c; } return [2, 2]; }

  /* what a road, a riddle or a friend gives, or costs. `able` says whether the town has it to give */
  function able(s, g) { return Object.keys(g).every(function (k) { return s[k] + g[k] >= 0; }); }
  function give(s, g) { s = Object.assign({}, s, { b: s.b.slice() }); Object.keys(g).forEach(function (k) { s[k] = Math.max(0, k === 'W' ? Math.min(wcap(s), s.W + g.W) : s[k] + g[k]); }); return s; }

  /* may this go here? '' or the reason. A building of the same kind in an old form may be rebuilt where it stands */
  function can(s, p, c) {
    if (over(s)) return 'over';
    var x = at(s, c), q = P[p], re = x && x.p === p && old(s).indexOf(x) >= 0;
    if (x && !re) return 'taken';
    if (s.hands < 1) return 'hands';
    if (re) return s.B < change(p, s) ? 'B' : '';
    if (p === 'gate' && of(s, 'gate').length) return 'one';
    if (s.B < q.c) return 'B'; if (s.K < (q.k || 0)) return 'K'; if (s.S < (q.s || 0)) return 'S';
    return '';
  }
  function put(s, p, c) {
    var q = P[p], x = at(s, c); s.hands--;
    if (x) { s.B -= change(p, s); s.b = s.b.map(function (y) { return y === x ? { p: p, at: x.at, f: s.age, keep: 0 } : y; }); return at(s, c); }
    s.B -= q.c; s.K -= q.k || 0; s.S -= q.s || 0; x = { p: p, at: c.slice(), f: s.age, keep: 0 }; s.b.push(x); return x;
  }
  /* take one down: a plot back and one of what it was made of. Never the last home, never the great work */
  function canClear(s, c) { var x = at(s, c); return !over(s) && x && x.p !== 'gate' && !(x.p === 'home' && of(s, 'home').length < 2) ? '' : 'no'; }
  function clear(s, c) { var x = at(s, c); s.b = s.b.filter(function (y) { return y !== x; }); s.B++; return x; }

  /* NOBODY IS EVER STUCK (owner, 25 Dec 2026: "I need wood to build and there is no wood"). A yard makes building stuff and
     costs building stuff, so a town that spent its last could never build again. Now one work fetches two by hand, whenever
     there is too little to build with: a yard's price for one work, and the next work builds the yard */
  var HAND = 2;
  function canFetch(s) { return !over(s) && s.hands > 0 && s.B < 4; }
  function fetch(s) { s.hands--; s.B += HAND; return s; }

  /* what this spot is worth: codes the page turns into words. + is good, - is a warning */
  function worth(s, p, c) {
    var o = [], x = at(s, c), re = x && x.p === p;
    if (s.age > 1 && p !== 'gate') { if (re) o.push(['+new', p]); else if (!learned(s, p)) o.push(['+first', p]); }
    if (p === 'tank') { if (bank(s, c)) o.push(['+W2']); if (near(s, c, 'field')) o.push(['+Gtank']); }
    if (p === 'field') { if (near(s, c, 'tank')) o.push(['+Gfield']); if (bank(s, c)) o.push(['+Gbank']); }
    if (p === 'store' && s.age === 1) o.push([high(s, c) ? '+safe' : '-flood']);
    if (p === 'kiln' && s.age === 1 && near(s, c, 'home')) o.push(['-smoke']);
    if (p === 'home' && smoky(s, c)) o.push(['-smoky']);
    if (p === 'beads' && near(s, c, 'market')) o.push(['+K']);
    if (p === 'market' && near(s, c, 'beads')) o.push(['+Kb']);
    if (p === 'tree' && near(s, c, 'home')) o.push(['+S']);
    if (p === 'home' && near(s, c, 'tree')) o.push(['+Sb']);
    return o;
  }

  /* does the town meet what the trouble asks? */
  function ready(s) {
    var t = AGE[s.age].t; if (!t) return true; var n = t.need;
    if (n.hands) return s.hands >= n.hands;
    if (n.kind) return of(s, n.kind).filter(function (x) { return now(s, x); }).length >= n.n;
    return ['W', 'S', 'K', 'B', 'G'].every(function (k) { return !n[k] || s[k] >= n[k]; });
  }

  /* one season: the new state, and every small thing that happened, and where */
  function step(s0) {
    var s = Object.assign({}, s0, { b: s0.b.slice() }), ev = [], k = kind(s), y = year(s), on = working(s), wa = water(s), T = AGE[s.age].t, dry = dryYear(s);
    var say = function (x, r, n) { if (n) ev.push({ at: x.at, r: r, n: n }); }, isOn = function (x) { return on.indexOf(x) >= 0; };
    s.trial = null;
    /* the trouble comes first, and meets what was ready */
    if (T && s.t === T.at) {
      s.held = ready(s); s.trial = { id: T.id, held: s.held };
      if (!s.held) { var L = T.lose; if (s.easy) L = { G: L.G >> 1, B: L.B >> 1, K: L.K >> 1, S: L.S >> 1, F: L.F ? 1 : 0 }; ['G', 'B', 'K', 'S'].forEach(function (r) { if (L[r]) s[r] = Math.max(0, s[r] - L[r]); }); s.tLost = L.F || 0; }
    }
    if (s.iron) s.S += 1;
    s.b.forEach(function (x) {
      var n;
      if (x.keep) { s.S += 1; say(x, 'S', 1); }
      if (x.p === 'tank' && now(s, x)) { if (wa.each) { s.W += wa.each; say(x, 'W', wa.each); } if (wa.tale) { s.S += 1; say(x, 'S', 1); } }
      if (!isOn(x)) return;
      if (x.p === 'kiln') { n = 5 + (now(s, x) ? 2 : 0); s.B += n; say(x, 'B', n); }
      if (x.p === 'beads') { n = 1 + (near(s, x.at, 'market') ? 1 : 0) + (now(s, x) ? 1 : 0); s.K += n; say(x, 'K', n); }
      if (x.p === 'tree') { n = 1 + (near(s, x.at, 'home') ? 1 : 0) + (now(s, x) ? 1 : 0) + (s.idea === 'books' ? 1 : 0); s.S += n; say(x, 'S', n); }
    });
    if (k === 'rains') {
      of(s, 'tank').forEach(function (x) { var nw = now(s, x), n = dry && !(nw && wa.sure) ? 1 : 4 + (bank(s, x.at) ? 2 : 0) + (nw ? wa.catch || 0 : 0); s.W += n; say(x, 'W', n); });
      if (!of(s, 'tank').length && !dry) s.W += 2;
      if (s.age === 1 && y === 2) of(s, 'store').forEach(function (x) { if (!high(s, x.at)) { var n = Math.min(5, s.G); s.G -= n; say(x, 'G', -n); } });
    }
    s.over = Math.max(0, s.W - wcap(s)); s.W = Math.min(s.W, wcap(s));
    if (k === 'winter') {
      of(s, 'field').forEach(function (x) {
        if (!isOn(x)) return; var n = 1, freeW = has(s, 'all') || has(s, 'next') && near1(s, x.at, 'tank');
        if (freeW || s.W > 0) { if (!freeW) s.W--; n = 3 + (near(s, x.at, 'tank') ? 1 : 0) + (bank(s, x.at) ? 1 : 0) + (now(s, x) ? 1 : 0) + (s.gift === 'plough' ? 1 : 0) + (s.idea === 'year' ? 1 : 0); }
        s.G += n; say(x, 'G', n);
      });
      of(s, 'market').forEach(function (x) {
        if (!isOn(x) || s.K <= 0) return; var n = Math.max(0, s.K - (s.keepK || 0)), up = now(s, x) ? 2 : 1; s.K -= n; s.B += n; s.G += n * up + (s.gift === 'cubes' ? 1 : 0); say(x, 'B', n); say(x, 'G', n * up + (s.gift === 'cubes' ? 1 : 0));
      });
    }
    var gone = 0;
    if (k === 'summer') {
      var need = Math.ceil(s.F / 2); if (has(s, 'half')) need = Math.ceil(need / 2);
      if (has(s, 'sip')) need = Math.max(0, need - of(s, 'home').filter(function (h) { return near1(s, h.at, 'tank'); }).length);
      if (s.W < need) gone = need - s.W; s.W = Math.max(0, s.W - need);
    }
    var eat = Math.ceil(s.F / 2); if (s.G < eat) gone += eat - s.G; s.G = Math.max(0, s.G - eat);
    s.spoil = Math.max(0, s.G - gcap(s)); s.G = Math.min(s.G, gcap(s));
    s.thirst = k === 'summer' && gone > 0 && s.W === 0; gone += s.tLost || 0; s.tLost = 0;
    gone = Math.min(gone, s.F - 1); s.F -= gone; s.left += gone; s.gone = gone; if (s.age === 1 && y === 3) s.dry += gone;
    s.came = 0;
    if (!gone && s.G > 0) { s.came = Math.max(0, Math.min(room(s) - s.F, 1 + (of(s, 'tree').some(isOn) ? 1 : 0) + (has(s, 'joy') ? 1 : 0))); s.F += s.came; }
    /* the neighbours copy whatever has been learned */
    s.copied = [];
    if (s.age > 1) { var kn = {}; s.b.forEach(function (x) { if (now(s, x) && !x.keep) kn[x.p] = 1; }); s.b = s.b.map(function (x) { if (kn[x.p] && !x.keep && x.f !== s.age) { s.copied.push(x.at); return { p: x.p, at: x.at, f: s.age, keep: 0 }; } return x; }); }
    s.t++; s.hands = 3; return { s: s, ev: ev, k: k, y: y, dry: dry };
  }

  /* the town as it will be at the end of the age if nothing more is built, and the first loss on the way there */
  function rest(s) { var first = null, n = 0, sum = 0; while (!over(s)) { var r = step(s), g = r.s.gone - (r.s.trial && !r.s.trial.held && AGE[s.age].t.lose.F ? AGE[s.age].t.lose.F : 0); if (!first && g > 0) first = { n: r.s.gone, k: r.k, in: n, dry: r.dry, y: r.y, thirst: r.s.thirst }; sum += g; s = r.s; n++; } return { F: s.F, lamps: lamps(s), loss: first, gone: sum }; }
  /* families to reach. In the first age, more than would come if a child built nothing after the year Mithu shows; later, the homes that came along, full, and in their
     new form (a town that arrives with its homes fills them by itself) */
  function fam(s) { return Math.max(4, (s.fam || AGE[s.age].fam) - (s.easy ? 2 : 0)); }
  /* the lamps of an age. The first age's fourth is won at the gate, at night (nagar-stand.js) */
  function lamps(s) {
    var g = of(s, 'gate').length > 0, f = s.F >= fam(s) && learned(s, 'home');
    return s.age === 1 ? [g, f, over(s) && s.dry === 0] : [s.b.length > 0 && !old(s).length, f, g, s.held === true];
  }

  /* WHAT NEXT? Mithu's advice, and the solver check-nagar plays every age with: look one work ahead, play the
     seasons out, keep the best. Deterministic; nothing the page would not show. */
  function value(s0) {
    var s = s0, A = AGE[s.age], T = A.t, tgt = fam(s), bad = 0, v; while (!over(s)) { s = step(s).s; bad += s.gone; if (s.t - s0.t > 5) break; }
    var g = of(s, 'gate').length; v = Math.min(s.F, tgt) * 9 + Math.max(0, s.F - tgt) - bad * 9 + (g ? 60 : Math.min(s.K, 3) * 4 + Math.min(s.S, 6) * 2.5 + Math.min(s.B, 14) * 1.2) + Math.min(room(s), tgt + 1) * 2.2;
    v += Math.min(s.W, 10) * .5 + Math.min(s.G, 14) * .3;
    if (s.age > 1) v -= old(s).length * 1.5 + KINDS.filter(function (p) { return p !== 'gate' && of(s, p).length && !learned(s, p); }).length * 9;
    if (T && s0.t <= T.at) v += s.held === true ? 40 : s.held === false ? -30 : 0;
    return v;
  }
  function tip(s) {
    if (over(s) || s.hands < 1) return null;
    var T = AGE[s.age].t; if (T && s.t === T.at && T.need.hands && s.hands <= T.need.hands && !s.held) return null;
    /* before the first rains there are two things to do in Dholavira: something to keep them in, and something to make
       bricks with. (Told to begin with the story tree, a child who did everything Mithu said watched the water go by
       and a family leave, thirsty.) */
    var first = s.age === 1 && s.t === 0 && ['tank', 'kiln'].filter(function (p) { return !of(s, p).length && s.B >= P[p].c; })[0], only = first ? [first] : KINDS, base = value(s), best = null, bv = first ? -1e9 : base + (s.age === 1 && s.t < 3 ? .3 : .8)   /* in the first year anything that helps is worth a child's while: no season is sat out */;
    only.forEach(function (p) { for (var i = 0; i < 25; i++) { var c = [i / 5 | 0, i % 5]; if (can(s, p, c)) continue; var z = Object.assign({}, s, { b: s.b.slice() }); put(z, p, c); var v = value(z) + worth(s, p, c).filter(function (w) { return w[0][0] === '+'; }).length * .4; if (v > bv) { bv = v; best = { p: p, at: c }; } } });
    return best;
  }
  var api = { P: P, KINDS: KINDS, NEXT: NEXT, AGE: AGE, WATER: WATER, start: start, can: can, put: put, canClear: canClear, canFetch: canFetch, fetch: fetch, HAND: HAND, clear: clear, worth: worth, step: step, lamps: lamps, tip: tip, value: value,
    of: of, at: at, near: near, room: room, rooms: rooms, wcap: wcap, gcap: gcap, working: working, kind: kind, year: year, dryYear: dryYear, over: over, len: len, now: now, old: old, learned: learned, change: change, IDEAS: IDEAS, ready: ready, fam: fam, rest: rest, able: able, give: give, high: high, bank: bank, water: water };
  W.IND_NAGAR_RULES = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
