/* Sabhyata, the long game's cities on the short game's ground (docs/35 §9; owner, 25 Dec 2026: "the cities should look
   like the short game cities with fixed areas for buildings… cities can expand").
   One plan for all thirty-one cities: seven plots by seven, the middle one kept for the great work. A city opens as three
   by three and each growth opens one more row and one more column, on the side the child chooses. The same nine kinds of
   building as the short game, drawn by the same painter (nagar-town.js). No DOM here: rules, places, and old saves. */
(function (W) {
  'use strict';
  var N = 7, C = 3, B = (W.IND_SABHYATA || {}).buildings || {}, cost = function (k) { return (B[k] || {}).cost || {}; };
  /* what each kind costs, and what it gives every year. The six with a power of their own take their price from
     data-sabhyata.js, so Mithu, the plan, the campaign and the shelf can never quote two prices */
  var ITEMS = [
    { p: 'home',   g: 'home',   cost: { anna: 12 }, give: {}, pop: 2, what: 'Room for 2 more people' },
    { p: 'field',  g: 'field',  cost: { anna: 6 }, give: { anna: 1 }, what: 'Grain every year' },
    { p: 'tank',   g: 'water',  cost: cost('stepwell'), give: { anna: 1 }, bld: 'stepwell', what: 'Keeps the rain. A dry year cannot hurt a city that has one' },
    { p: 'store',  g: 'store',  cost: cost('granary'), give: { anna: 1 }, bld: 'granary', what: 'Room for more grain, and one more person' },
    { p: 'kiln',   g: 'guard',  cost: cost('prakara'), give: { kala: 1 }, watch: 2, bld: 'prakara', what: 'Craft, and what the walls are made of: 2 more on watch' },
    { p: 'beads',  g: 'work',   cost: cost('workshop'), give: { kala: 1 }, bld: 'workshop', what: 'Craft every year' },
    { p: 'market', g: 'market', cost: cost('bazaar'), give: { kala: 1 }, bld: 'bazaar', what: 'Craft, and 1 more of everything when a road reaches the city' },
    { p: 'tree',   g: 'learn',  cost: cost('gurukul'), give: { katha: 1 }, bld: 'gurukul', what: 'Stories, and a teacher who asks you questions' }
  ];
  var BY = {}; ITEMS.forEach(function (it) { BY[it.p] = it; });
  var KIND_OF = { granary: 'store', workshop: 'beads', gurukul: 'tree', bazaar: 'market', stepwell: 'tank', prakara: 'kiln', durg: 'kiln' };
  /* where a thing stands decides what more it gives. `of` = beside one of that kind; `ter` = on that ground */
  var ADJ = [
    { g: 'field',  of: 'water',  pay: { anna: 1 },  cap: 1, why: 'Beside water, a field gives more' },
    { g: 'field',  ter: 'bank',  pay: { anna: 1 },  cap: 1, why: 'By the river, a field gives more' },
    { g: 'home',   of: 'field',  pay: { anna: 1 },  cap: 1, why: 'The family lives beside its field' },
    { g: 'store',  of: 'field',  pay: { anna: 1 },  cap: 1, why: 'The harvest goes straight into the store' },
    { g: 'work',   of: 'market', pay: { kala: 1 },  cap: 1, why: 'Made here, and sold next door' },
    { g: 'work',   of: 'work',   pay: { kala: 1 },  cap: 1, why: 'Two workshops learn from each other' },
    { g: 'market', ter: 'sea',   pay: { kala: 1 },  cap: 1, why: 'By the sea, the boats load at the stalls' },
    { g: 'learn',  of: 'home',   pay: { katha: 1 }, cap: 1, why: 'The children next door come to listen' },
    { g: 'learn',  of: 'great',  pay: { katha: 1 }, cap: 1, why: 'Beside the great work, there is more to tell' },
    { g: 'home',   of: 'water',  pay: { katha: 1 }, cap: 1, why: 'The street meets at the water, and talks' },
    { g: 'guard',  of: 'guard',  pay: { watch: 1 }, cap: 1, why: 'Two yards side by side build a longer wall' }
  ];
  /* who can be put to work, and what has to stand first */
  var JOBS = [
    { j: 'kisan', at: ['field'] },
    { j: 'karigar', need: ['beads', 'kiln'], at: ['beads', 'kiln', 'store'] },
    { j: 'kathakar', need: ['tree'], at: ['tree', 'market'] },
    { j: 'rakshak', need: ['kiln'], at: ['kiln'] },
    { j: 'dwarpal', need: ['market'], at: ['market'] },
    { j: 'dhanurdhar', need: ['kiln'], n: 2, at: ['kiln'] }
  ];
  /* the ground each city really has: a green river plain, the sea, a dry red land, or rock */
  var LAND = { dholavira: 'dry', lothal: 'coast', sopara: 'coast', mamallapuram: 'coast', konark: 'coast', muziris: 'coast', surat: 'coast', mumbai: 'coast', sriharikota: 'coast', ajanta: 'rock', hampi: 'rock', chandigarh: 'green' };
  /* the great works the short game already has a picture of keep it; the rest are drawn for their city */
  var MON = { vaishali: 'gate2', sanchi: 'gate3', nalanda: 'gate4', thanjavur: 'gate5', delhi: 'gate6', hampi: 'gate7', agra: 'gate8', surat: 'gate9', mumbai: 'gate10', chandigarh: 'gate12', sriharikota: 'gate13' };
  var CROP = {
    dholavira: 'Bajra. It grows where wheat will not', lothal: 'Cotton. The bolls become thread, and thread becomes trade', rakhigarhi: 'Wheat, sown in rows',
    kalibangan: 'Barley. It asks less of a dry soil', hastinapura: 'Sugarcane, tall enough to hide a cart', kashi: 'Til, for the kitchen and for the lamps on the ghats',
    ujjain: 'Chana, low and close-sown', vaishali: 'Rice, in flooded fields'
  };
  /* which way a city can grow, as it looks on the screen. Up and right are away from the water; down and right are toward it */
  var DIRS = [{ id: 'n', name: 'up', x: -1, y: -1 }, { id: 'e', name: 'right', x: -1, y: 1 }, { id: 's', name: 'down', x: 1, y: 1 }, { id: 'w', name: 'left', x: 1, y: -1 }];
  var FILL = ['s', 'n', 'e', 'w'], MAXLV = 5;
  function dir(id) { return DIRS.filter(function (d) { return d.id === id; })[0]; }
  /* the open ground, from the level and the ways chosen: always a square that holds the middle, whatever an old save
     says. A growth paid for and not yet pointed (`ask`) has not opened yet */
  function open(q) {
    var r = [C - 1, C - 1, C + 1, C + 1], g = q.grown || [], n = Math.max(0, Math.min(MAXLV, q.lv || 1) - 1 - (q.ask ? 1 : 0)), i, d;
    for (i = 0; i < n; i++) {
      d = dir(g[i] || FILL[i]) || dir(FILL[i]);
      if ((d.x < 0 && r[0] > 0) || r[2] >= N - 1) r[0]--; else r[2]++;
      if ((d.y < 0 && r[1] > 0) || r[3] >= N - 1) r[1]--; else r[3]++;
    }
    return r;
  }
  function inside(r, x, y) { return x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]; }
  function great(x, y) { return x === C && y === C; }
  function plots(q) { var r = open(q), out = [], x, y; for (y = r[1]; y <= r[3]; y++) for (x = r[0]; x <= r[2]; x++) if (!great(x, y)) out.push([x, y]); return out; }
  function land(id) { return LAND[id] || 'green'; }
  function terrain(id, x, y) { return y === N - 1 ? (land(id) === 'coast' ? 'sea' : 'bank') : 'land'; }
  function mon(id) { return MON[id] || 'mon-' + id; }
  /* how the streets are laid: trodden earth, then paving, then tar, as in the short game */
  function pave(age) { return age < 5 ? 'mud' : age < 10 ? 'pave' : 'tar'; }

  /* AN OLD SAVE COMES ACROSS WHOLE. What stood on the old free board, or on a painting, takes a plot of its own kind;
     what there is no plot for is paid back. `age` = the age its buildings were built in */
  var OLD = { cr: 'field', hs: 'home', bd: 'beads', pr: 'beads', wa: 'tank', wl: 'kiln', fg: 'tree', gnd: 'field',
    'bd-har-store': 'store', 'bd-granary': 'store', 'bd-har-hall': 'tree', 'bd-gurukul': 'tree', 'bd-shrine-small': 'tree', 'bd-observatory': 'tree', 'bd-assembly': 'tree',
    'bd-crane': 'market', 'bd-pavilion-thatch': 'tree', 'bd-stepwell': 'tank', 'bd-kiln': 'kiln', 'bd-forge': 'kiln', 'bd-bazaar': 'market' };
  /* the plots in front of the great work are offered last to anything tall: it should be seen from the street */
  function view(p, x, y) { return /^(home|tree|beads|store|kiln)$/.test(p) && x + y > 2 * C && x + y < 2 * C + 3 && Math.abs(x - y) < 2 && x >= C && y >= C ? 3.4 : 0; }
  function best(id, q, p) {
    var r = open(q), taken = {}, bx = null, bs = -1e9; (q.kit || []).forEach(function (b) { taken[b.x + ',' + b.y] = b.p; });
    plots(q).forEach(function (c) {
      if (taken[c[0] + ',' + c[1]]) return; var s = -Math.abs(c[0] - C) - Math.abs(c[1] - C) + (c[1] === r[3] ? .3 : 0) - view(p, c[0], c[1]);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var o = taken[(c[0] + d[0]) + ',' + (c[1] + d[1])], a = BY[p].g, b = great(c[0] + d[0], c[1] + d[1]) ? 'great' : o && BY[o].g;
        ADJ.forEach(function (w) { if (b && ((w.g === a && w.of === b) || (w.g === b && w.of === a))) s += 2; });
      });
      ADJ.forEach(function (w) { if (w.g === BY[p].g && w.ter && terrain(id, c[0], c[1]) === w.ter) s += 2; });
      if (s > bs) { bs = s; bx = c; }
    });
    return bx;
  }
  /* the powers a city has, read off what stands: never kept twice */
  function powers(q, era) {
    var out = {}, r = open(q), n = 0; (q.kit || []).forEach(function (b) { var it = BY[b.p]; if (!it || !inside(r, b.x, b.y)) return; if (it.bld) out[it.bld] = true; if (b.p === 'kiln') n++; });
    if (n > 1 && era >= 3) out.durg = true; return out;
  }
  /* a city wakes with a few homes and a field already there: it was somebody's town before it was yours */
  function wake(id, q, age, full) { q.kit = []; q.v = 1; (full ? ['home', 'field', 'home', 'tank', 'tree'] : ['home', 'field', 'home']).forEach(function (p) { var c = best(id, q, p); if (c) q.kit.push({ p: p, x: c[0], y: c[1], f: age, own: 1 }); }); return q; }
  function carry(id, q, age) {
    if (q.v === 1) return null; var had = (q.kit || []).slice(), list = [], back = { anna: 0, kala: 0, katha: 0 }, seen = {}, n = 0;
    had.forEach(function (b) { var k = BY[b.p] ? b.p : OLD[b.p] || OLD[String(b.p).split('-')[0]]; if (k) { list.push(k); seen[k] = 1; } });
    Object.keys(q.bld || {}).forEach(function (b) { var k = KIND_OF[b]; if (q.bld[b] && k && !seen[k]) { list.push(k); seen[k] = 1; } });
    if (list.length < 3) { ['home', 'field', 'home'].forEach(function (k) { if (list.length < 3) list.unshift(k); }); }
    /* one of each kind first, then the rest: a power is never what is left out */
    var first = [], rest = []; seen = {}; list.forEach(function (k) { if (seen[k]) rest.push(k); else { seen[k] = 1; first.push(k); } });
    q.kit = []; q.v = 1; delete q.tiles;
    first.concat(rest).forEach(function (k) { var c = best(id, q, k); if (c) q.kit.push({ p: k, x: c[0], y: c[1], f: age }); else { n++; Object.keys(BY[k].cost).forEach(function (r) { back[r] += Math.ceil(BY[k].cost[r] / 2); }); } });
    return n ? back : null;
  }
  /* where the lost treasure lies: just outside the houses, never on a plot, the same place every time */
  function treasure(id, q) { var r = open(q), h = 0, i; for (i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 97; return h % 2 ? [r[0] - .86, r[1] + .1 + h % 3 * .8] : [r[0] + .1 + h % 3 * .8, r[1] - .86]; }

  W.IND_NAGAR_CITIES = { N: N, C: C, ITEMS: ITEMS, BY: BY, ADJ: ADJ, JOBS: JOBS, KIND_OF: KIND_OF, DIRS: DIRS, FILL: FILL, LAND: LAND, MON: MON, CROP: CROP,
    open: open, inside: inside, great: great, plots: plots, land: land, terrain: terrain, mon: mon, pave: pave, best: best, view: view, powers: powers, wake: wake, carry: carry, treasure: treasure };
})(typeof window !== 'undefined' ? window : globalThis);
