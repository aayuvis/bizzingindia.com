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
  /* who has a family to work it. After the first age enough fields to feed everybody come first, then the order things were built in: a child
     who plants a field because the town is hungry must not see it stand empty while families leave */
  function working(s) {
    var n = s.F, r = [], f = s.age > 1 ? Math.ceil(s.F * 3 / 8) : 0; if (f) s.b.forEach(function (x) { if (x.p === 'field' && f > 0 && n > 0) { r.push(x); f--; n--; } });
    s.b.forEach(function (x) { if (P[x.p].w && n > 0 && r.indexOf(x) < 0) { r.push(x); n--; } }); return r;
  }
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
    var s = { age: o.age, gift: o.gift || '', idea: o.idea || '', iron: o.iron ? 1 : 0, t: 0, W: 0, G: 8 + (o.easy ? 4 : 0), B: 12 + (o.easy ? 4 : 0), K: 1, S: 2, F: 0, hands: 3, left: 0, dry: 0, held: null, easy: !!o.easy, plan: 1, b: b };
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
    if (p === 'gate' && s.plan && !plan(Object.assign({}, s, { b: s.b.concat({ p: 'gate', at: c, f: s.age }) }))) return 'plan';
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
    if (s.plan && (!x || re && old(s).indexOf(x) >= 0) && wants(s, p, c)) o.push(['+plan']);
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
  /* THE PLAN OF AN AGE (26 Dec 2026). Every later age was won with the same eight buildings in its first year, and its second had nothing
     in it: so each age asks for a shape of its own on the ground, one the arriving town does not have, and a building can be picked up and
     put somewhere else. Twelve shapes, twelve different ways to look at the same twenty-five plots. A shape is a list of [plot, the kinds
     that will do]; `e` is a plot that must stay empty. They are this game's, and claim nothing about the city */
  var F5 = [0, 1, 2, 3, 4], ANY = KINDS;
  function some(n, L) { if (!n) return [[]]; return L.reduce(function (o, x, i) { return o.concat(some(n - 1, L.slice(i + 1)).map(function (r) { return [x].concat(r); })); }, []); }
  function orders(L) { return L.length < 2 ? [L] : L.reduce(function (o, x, i) { return o.concat(orders(L.slice(0, i).concat(L.slice(i + 1))).map(function (r) { return [x].concat(r); })); }, []); }
  function grid(f) { var o = []; F5.forEach(function (r) { F5.forEach(function (c) { var x = f(r, c); if (x) o = o.concat(x); }); }); return o; }
  function sides(r, c) { return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(function (q) { return q[0] >= 0 && q[1] >= 0 && q[0] < 5 && q[1] < 5; }); }
  function inside(r, c) { return r > 0 && c > 0 && r < 4 && c < 4; }
  function with_(k, L) { return L.map(function (c) { return [c, [k]]; }); }
  var SHAPE = {
    2: function () { return grid(function (r, c) { return some(3, sides(r, c)).map(function (t) { return { n: [[[r, c], ['tree']]].concat(with_('home', t)) }; }); }); },
    3: function () { return some(3, [[0, 0], [0, 4], [4, 0], [4, 4]]).map(function (t) { return { n: with_('tree', t) }; }); },
    4: function () { var seen = {}, O = orders(['home', 'home', 'tree', 'store']).filter(function (q) { return seen[q] ? 0 : seen[q] = 1; }); return grid(function (r, c) { return r < 4 && c < 4 && O.map(function (q) { return { n: q.map(function (k, i) { return [[r + (i >> 1), c + (i & 1)], [k]]; }) }; }); }); },
    5: function () { return F5.map(function (r) { return { n: with_('field', [[r, 4], [r, 3], [r, 2], [r, 1]]) }; }); },
    6: function () { return grid(function (r, c) { return inside(r, c) && [{ e: [r, c], n: grid(function (a, b) { return Math.max(Math.abs(a - r), Math.abs(b - c)) === 1 && [[[a, b], ANY]]; }) }]; }); },
    7: function () { var K = ['market', 'home', 'market', 'home', 'market']; return F5.reduce(function (o, i) { return o.concat([{ n: K.map(function (k, j) { return [[i, j], [k]]; }) }, { n: K.map(function (k, j) { return [[j, i], [k]]; }) }]); }, []); },
    8: function () { return grid(function (r, c) { return inside(r, c) && [{ n: [[[r, c], ['tank']]].concat(with_('field', sides(r, c))) }]; }); },
    9: function () { return some(3, F5).reduce(function (o, t) { return o.concat(orders(['store', 'beads', 'market']).map(function (q) { return { n: q.map(function (k, i) { return [[t[i], 4], [k]]; }) }; })); }, []); },
    10: function () { return grid(function (r, c) { return [[2, 3], [3, 2]].filter(function (z) { return r + z[0] <= 5 && c + z[1] <= 5; }).map(function (z) { return { n: with_('home', F5.slice(0, z[0]).reduce(function (o, a) { return o.concat(F5.slice(0, z[1]).map(function (b) { return [r + a, c + b]; })); }, [])) }; }); }); },
    11: function () { var K = ['field', 'beads', 'home', 'market'], o = []; F5.forEach(function (i) { [0, 1].forEach(function (z) { [K, K.slice().reverse()].forEach(function (q) { o.push({ n: q.map(function (k, j) { return [[i, z + j], [k]]; }) }, { n: q.map(function (k, j) { return [[z + j, i], [k]]; }) }); }); }); }); return o; },
    12: function () { return grid(function (r, c) { return r < 3 && c < 3 && [{ n: [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return [[r + (i / 3 | 0), c + i % 3], [i % 2 ? 'field' : 'home']]; }) }]; }); },
    13: function () { return grid(function (r, c) { return some(2, sides(r, c)).map(function (t) { return { n: with_('tank', [[r, c]].concat(t)) }; }); }); }
  }, MADE = {};
  function shapes(a) { return MADE[a] || (MADE[a] = SHAPE[a] ? SHAPE[a]() : []); }
  /* how near the town is to its plan: of all the places the shape could lie, the one that takes least to finish. Only the new way counts,
     or a building kept from long ago; the great work never moves, so a shape cannot want its plot for something else */
  var memo = { b: null };
  function plan(s) { if (memo.b !== s.b || memo.n !== s.b.length || memo.a !== s.age || memo.p !== s.plan) memo = { b: s.b, n: s.b.length, a: s.age, p: s.plan, q: nearest(s) }; return memo.q; }
  /* does the plan want this kind here? */
  function wants(s, p, c) { var q = plan(s); return !!q && q.need.some(function (n) { return n[0][0] === c[0] && n[0][1] === c[1] && n[1].indexOf(p) >= 0; }); }
  function nearest(s) {
    var L = s.plan ? shapes(s.age) : [], G = {}, best = null; if (!L.length) return null; s.b.forEach(function (x) { G[x.at[0] * 5 + x.at[1]] = x; });
    L.forEach(function (q) {
      var w = 0, n = 0, i, x, c; if (q.e) { x = G[q.e[0] * 5 + q.e[1]]; if (!x) n++; else if (x.p === 'gate') return; else w += 1; }
      for (i = 0; i < q.n.length; i++) { c = q.n[i]; x = G[c[0][0] * 5 + c[0][1]]; if (!x) w += 1; else if (c[1].indexOf(x.p) >= 0) { if (now(s, x) || x.keep || x.p === 'gate') n++; else w += .4; } else if (x.p === 'gate') return; else w += 1.1; if (best && w >= best.w) return; }
      best = { w: w, n: n, of: q.n.length + (q.e ? 1 : 0), need: q.n, e: q.e || null };
    });
    if (best) best.done = best.n === best.of; return best;
  }
  /* pick one up and put it somewhere else, for one work and nothing more; onto another, and the two change places */
  function canMove(s, a, c) { var x = at(s, a), y = c && at(s, c); return over(s) ? 'over' : s.age < 2 || !x || x.p === 'gate' ? 'no' : s.hands < 1 ? 'hands' : c && (x === y || y && y.p === 'gate') ? 'taken' : ''; }
  function move(s, a, c) { var x = at(s, a), y = at(s, c); s.hands--; s.b = s.b.map(function (z) { return z === x ? Object.assign({}, x, { at: c.slice() }) : z === y ? Object.assign({}, y, { at: a.slice() }) : z; }); return at(s, c); }

  /* what the new place would be worth to it, as if it were not standing in the old one */
  function fits(s, a, c) { var x = at(s, a), y = at(s, c), z = Object.assign({}, s, { plan: 0, b: s.b.filter(function (b) { return b !== x && b !== y; }) }); return (wants(s, x.p, c) ? [['+plan']] : []).concat(worth(z, x.p, c).filter(function (w) { return w[0] !== '+first'; })); }
  /* do what the advice says, on a copy: build, move or take down */
  function act(s, m) { s = Object.assign({}, s, { b: s.b.slice() }); if (m.clear) clear(s, m.at); else if (m.from) move(s, m.from, m.at); else put(s, m.p, m.at); return s; }

  /* the lamps of an age. The first age's fourth is won at the gate, at night (nagar-stand.js) */
  function lamps(s) {
    var g = of(s, 'gate').length > 0, f = s.F >= fam(s), q = plan(s);
    if (s.age === 1) return [g, f, over(s) && s.dry === 0]; var n = s.b.length > 0 && !old(s).length;
    return q ? [n && f, q.done, g, s.held === true] : [n, f && learned(s, 'home'), g, s.held === true];   /* a game saved before there were plans keeps the lamps it had */
  }

  /* WHAT NEXT? Mithu's advice, and the solver check-nagar plays every age with: look one work ahead, play the
     seasons out, keep the best. Deterministic; nothing the page would not show. */
  var SRC = 15;
  function value(s0) {
    var s = s0, A = AGE[s.age], T = A.t, tgt = fam(s), bad = 0, can8 = 0, v; while (!over(s)) { if (s.age > 1 && !can8 && s.hands > 0 && s.B >= P.gate.c && s.K >= P.gate.k && s.S >= P.gate.s) can8 = 1; s = step(s).s; bad += s.gone; if (s.t - s0.t > 5) break; }
    var g = of(s, 'gate').length; v = Math.min(s.F, tgt) * 9 + Math.max(0, s.F - tgt) - bad * 9 + (g ? 60 : can8 ? 50 : Math.min(s.K, 3) * 4 + Math.min(s.S, 6) * 2.5 + Math.min(s.B, 14) * 1.2) + Math.min(room(s), tgt + 1) * 2.2;
    /* until the great work stands: somebody making each of the three things it is built from */
    if (s.age > 1) { var on = working(s0); v += SRC * (g ? 3 : ['kiln', 'beads', 'tree'].filter(function (p) { return on.some(function (x) { return x.p === p; }); }).length); }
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
    var first = s.t === 0 && (s.age === 1 ? ['tank', 'kiln'] : ['tank']).filter(function (p) { return !of(s, p).length && s.B >= P[p].c; })[0], only = first ? [first] : KINDS, base = value(s), Q = plan(s), raised = of(s, 'gate').length > 0, room1 = 25 - s.b.length - (Q && Q.e && !at(s, Q.e) ? 1 : 0)   /* a middle that must stay empty is no plot */, last = !raised && room1 === 1   /* the last plot is the great work's */, best = null, bv = first ? -1e9 : base + (s.age === 1 && s.t < 3 ? .3 : .8)   /* in the first year anything that helps is worth a child's while: no season is sat out */;
    only.forEach(function (p) { for (var i = 0; i < 25; i++) { var c = [i / 5 | 0, i % 5]; if (can(s, p, c) || p !== 'gate' && (last || !raised && room1 < 1) && !at(s, c)) continue; var z = Object.assign({}, s, { b: s.b.slice() }); put(z, p, c); var v = value(z) + worth(s, p, c).filter(function (w) { return w[0][0] === '+'; }).length * .4; if (Q) { var q = plan(z); if (!q) continue; v += (Q.w - q.w) * 1.5 - (Q.done && !q.done ? 40 : 0); } if (v > bv) { bv = v; best = { p: p, at: c }; } } });
    return best || (!room1 && !raised ? spare(s, Q) : null) || (s.age > 1 && room1 === (raised ? 0 : 1) ? swap(s, Q, base) : null) || toward(s, Q);
  }
  /* no plot left, and one is needed: the one building the town would miss least comes down (it costs no work) */
  function spare(s, Q) {
    var want = {}, best = null, bv = -1e9, g = rest(s).gone; if (Q) Q.need.forEach(function (q) { want[q[0]] = q[1]; });
    s.b.forEach(function (x) { if (x.keep || canClear(s, x.at) || want[x.at] && want[x.at].indexOf(x.p) >= 0 || of(s, x.p).length < 2) return; var z = Object.assign({}, s, { b: s.b.slice() }), v; clear(z, x.at); v = value(z) - (rest(z).gone > g ? 50 : 0); if (v > bv) { bv = v; best = { p: x.p, at: x.at, clear: 1 }; } });
    return best;
  }
  /* a full town that will go hungry, or stay small: is there one building it would do better with another in place of? */
  function swap(s, Q, base) {
    var t = spare(s, Q), ok = false; if (!t) return null; var z = Object.assign({}, s, { b: s.b.slice() }); clear(z, t.at);
    KINDS.forEach(function (p) { if (ok || p === 'gate' || p === t.p || can(z, p, t.at)) return; var y = Object.assign({}, z, { b: z.b.slice() }); put(y, p, t.at); if (value(y) > base + 3) ok = true; });
    return ok ? t : null;
  }
  /* the next step to the plan: what is already standing is moved before anything is bought, and the great work is never starved for it */
  function toward(s, Q) {
    if (!Q || Q.done) return null; var raised = of(s, 'gate').length > 0, i, j, c, x, y, z, k, v, best, bv, want = {}, free = [], gone = rest(s).gone;
    Q.need.forEach(function (q) { want[q[0]] = q[1]; }); var placed = function (b) { return want[b.at] && want[b.at].indexOf(b.p) >= 0; };
    for (i = 0; i < 25; i++) { c = [i / 5 | 0, i % 5]; if (!at(s, c) && !want[c] && String(c) !== String(Q.e)) free.push(c); }
    var safe = function (t) { var w = Object.assign({}, s, { b: s.b.slice() }); if (t.from) move(w, t.from, t.at); else put(w, t.p, t.at); return rest(w).gone <= gone ? t : null; };
    for (i = 0; i < Q.need.length; i++) {
      c = Q.need[i][0]; k = Q.need[i][1]; x = at(s, c); if (x && k.indexOf(x.p) >= 0) continue;
      y = s.b.filter(function (b) { return b.p !== 'gate' && k.indexOf(b.p) >= 0 && !placed(b); }); y = y.filter(function (b) { return String(b.at) === String(Q.e); })[0] || y.filter(function (b) { return now(s, b) || b.keep; })[0] || y[0];
      if (y && !canMove(s, y.at, c)) { z = safe({ p: y.p, from: y.at, at: c }); if (z) return z; }
      if (!x) { best = null; bv = -1e9; for (j = 0; j < k.length; j++) if (k[j] !== 'gate' && !can(s, k[j], c) && (raised || s.B - P[k[j]].c >= P.gate.c)) { z = safe({ p: k[j], at: c }); if (!z) continue; y = Object.assign({}, s, { b: s.b.slice() }); put(y, k[j], c); v = value(y); if (v > bv) { bv = v; best = z; } } if (best) return best; }
      else if (free.length && !canMove(s, c, free[0])) { z = safe({ p: x.p, from: c, at: free[0] }); if (z) return z; }
      else if (!free.length) return spare(s, Q);
    }
    if (Q.e && (x = at(s, Q.e))) return free.length && !canMove(s, Q.e, free[0]) ? safe({ p: x.p, from: Q.e, at: free[0] }) : canClear(s, Q.e) ? null : { p: x.p, at: Q.e, clear: 1 };
    return null;
  }
  var api = { P: P, KINDS: KINDS, NEXT: NEXT, AGE: AGE, WATER: WATER, start: start, can: can, put: put, canClear: canClear, canFetch: canFetch, fetch: fetch, HAND: HAND, clear: clear, worth: worth, step: step, lamps: lamps, tip: tip, value: value,
    of: of, at: at, near: near, room: room, rooms: rooms, wcap: wcap, gcap: gcap, working: working, kind: kind, year: year, dryYear: dryYear, over: over, len: len, now: now, old: old, learned: learned, change: change, IDEAS: IDEAS, ready: ready, fam: fam, rest: rest, plan: plan, shapes: shapes, canMove: canMove, move: move, fits: fits, wants: wants, act: act, able: able, give: give, high: high, bank: bank, water: water };
  W.IND_NAGAR_RULES = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
