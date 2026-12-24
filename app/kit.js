/* City Kit — the projection core.
 *
 * One function turns a grid cell into a screen point, and every piece in the
 * kit is placed by it. Nothing computes its own geometry: that is the whole
 * reason 291 parts drawn over two hours can read as one hand.
 *
 * The grid is 2:1 dimetric, not true isometric — a ground tile is 64 x 32 and
 * a height unit rises 32, so every number stays an integer and tiles never
 * develop a seam. A part sized L x B x H is anchored at the SOUTH corner of
 * its footprint diamond, which is the bottom vertex, which is also the bottom
 * centre of its artwork. That single agreement is what lets a painted face
 * and a procedural tile stand on the same board.
 *
 * Turning the board turns every piece with it: the board rotation r is added
 * to the piece's own facing and the sum picks one of its four painted faces.
 * The art cannot disagree with itself across a turn because the four faces
 * were drawn in one image (tools/gen-city-kit-art.py).
 */
(function (W) {
  'use strict';

  var K = {
    W: 32,          /* tile half-width  */
    H: 16,          /* tile half-height */
    RISE: 32,       /* one height unit  */
    UNIT_M: 4,      /* metres per unit  */
    /* Two diamonds that share an edge antialias to a visible hairline, and a
     * whole board of them reads as graph paper. Draw each a whisker larger so
     * the edges overlap instead of meeting. */
    BLEED: 1.035,
    /* A person is not as wide as a house plot. The footprint says which cell
     * they stand in; this says how much of it they fill. Getting this wrong
     * is what made the first board's vendors tower over the roofs. */
    FILL: { fg: 0.52, an: 0.58, pr: 0.68, tr: 0.86, cr: 1, gnd: 1, wa: 1, rd: 1 }
  };

  K.fill = function (id) {
    var k = K.FILL[String(id).split('-')[0]];
    return k == null ? 1 : k;
  };

  K.tokens = {
    ink: '#241a14', cream: '#f3e6cd', white: '#f7f1e4', indigo: '#2f3d78',
    turq: '#3fa89c', water: '#4a86a8', ochre: '#c07a2c', marigold: '#efb34a',
    gold: '#e6c15a', vermilion: '#cf4a34', earth: '#8a5a34', leaf: '#4f8b46',
    stone: '#b9a98c', plum: '#6b4a63'
  };

  /* ---------------------------------------------------------- geometry --- */

  /* Grid point (gx, gy) -> screen point, before any board offset. */
  K.pt = function (gx, gy) {
    return { x: (gx - gy) * K.W, y: (gx + gy) * K.H };
  };

  /* A piece's anchor: the south corner of the cells it covers. */
  K.anchor = function (gx, gy, L, B) {
    return K.pt(gx + L, gy + B);
  };

  /* Turn a footprint on a gw x gh board by r quarter-turns, clockwise on
   * screen. Returns the new origin cell and the new L, B — a 3x1 warehouse
   * becomes 1x3 when the board turns, and its art turns with it. */
  K.turn = function (gx, gy, L, B, r, gw, gh) {
    r = ((r % 4) + 4) % 4;
    if (r === 0) return { x: gx, y: gy, L: L, B: B };
    if (r === 1) return { x: gh - gy - B, y: gx, L: B, B: L };
    if (r === 2) return { x: gw - gx - L, y: gh - gy - B, L: L, B: B };
    return { x: gy, y: gw - gx - L, L: B, B: L };
  };

  /* Painter's order. Ties go to the taller piece so a tower never hides
   * behind the hut in front of it on the same diagonal. */
  K.depth = function (c, H) {
    return (c.x + c.L) + (c.y + c.B) + (H || 0) * 0.001;
  };

  /* The viewBox a part of this size must draw into. Every generator and
   * every traced face is checked against it. */
  K.box = function (L, B, H) {
    return { w: (L + B) * K.W, h: (L + B) * K.H + H * K.RISE };
  };

  /* ------------------------------------------------------------- faces --- */

  /* Which painted face to show: the piece's own facing plus the board's
   * rotation. Radially symmetric parts declare faces:1 and always show 0. */
  K.face = function (facing, r, nfaces) {
    if (!nfaces || nfaces < 2) return 0;
    return ((((facing || 0) + (r || 0)) % 4) + 4) % 4;
  };

  /* ------------------------------------------------------------ shadow --- */

  /* Where a piece's shadow goes.
   *
   * Twice this was derived from the FOOTPRINT — the cell the piece occupies —
   * and twice it looked wrong, because the footprint is a game fact and the
   * drawing is not obliged to fill it. A model draws a building at whatever
   * size it likes inside the frame; the frame gets scaled so its bounding box
   * spans the cell, but that box includes the roof overhang and the sky above
   * it, so the BASE the building actually stands on ends up smaller than its
   * cell and sits somewhere inside it. A footprint-sized shadow then sticks
   * out past the walls on the low side, and that crescent of loose shadow is
   * what reads as a building hovering.
   *
   * So the shadow is taken from the ARTWORK instead: a tight pool right under
   * where the drawing ends, sized to the drawing's own width. It cannot be
   * half a cell out, whatever the model decided to draw. */
  K.shadowFor = function (ax, ay, artW) {
    var w = artW * 0.52;
    return { x: ax, y: ay - w * 0.14, w: w, h: w * 0.42 };
  };

  /* The art is placed by its horizontal CENTRE, but the anchor is the south
   * vertex, and for a footprint that is not square those are not the same
   * point: the box spans -B*W to +L*W about the vertex, so its centre sits
   * (L-B)*W/2 to one side. Square pieces were fine and every 2x1 was off. */
  K.artNudge = function (L, B) { return (L - B) * K.W / 2; };

  /* Contact shadows are generated from the footprint, never drawn into the
   * art — that is why the model sheets are told to float on white. One rule
   * for the whole board means the light never disagrees with itself. */
  K.shadow = function (L, B) {
    var rx = (L + B) * K.W * 0.5, ry = (L + B) * K.H * 0.5;
    return '<svg class="kit-sh" width="' + (rx * 2) + '" height="' + (ry * 2) +
      '" viewBox="' + (-rx) + ' ' + (-ry) + ' ' + (rx * 2) + ' ' + (ry * 2) + '">' +
      '<ellipse cx="0" cy="0" rx="' + (rx * 0.86).toFixed(1) + '" ry="' +
      (ry * 0.86).toFixed(1) + '" fill="#241a14" opacity=".17"/></svg>';
  };

  /* -------------------------------------------------------------- part --- */

  K.parts = null;      /* filled from window.IND_CITY_KIT when present */

  K.def = function (id) {
    if (!K.parts && W.IND_CITY_KIT) {
      K.parts = {};
      W.IND_CITY_KIT.parts.forEach(function (p) {
        K.parts[p[0]] = { id: p[0], name: p[1], cat: p[2], d: p[3],
                          era: p[4], desc: p[5], used: p[6] };
      });
    }
    return (K.parts && K.parts[id]) || null;
  };

  /* PNG masters or traced vector. The masters are what the model actually
   * painted; the trace is a compression of them, and how lossy that trade is
   * has to be visible on the board, not argued about. */
  K.prefer = 'png';

  K.src = function (id, face) {
    var svg = W.IND_KIT_SVG && W.IND_KIT_SVG[id],
        png = W.IND_KIT_ART && W.IND_KIT_ART[id],
        tile = W.IND_KIT_TILES && W.IND_KIT_TILES[id];
    if (tile) return 'art/kit/' + id + '/' + face + '.svg';
    if (K.prefer === 'png' && png) return 'art/kit/' + id + '/' + face + '.png';
    if (svg) return 'art/kit/' + id + '/' + face + '.svg';
    if (png) return 'art/kit/' + id + '/' + face + '.png';
    return null;
  };

  K.have = function (id) { return !!K.src(id, 0); };

  /* which crops have a painted field — the shelf shows it, so a child sees what is being sown */
  K.hasField = function (id) {
    return !!(W.IND_KIT_GROUND && W.IND_KIT_GROUND.indexOf(id) >= 0);
  };

  /* ------------------------------------------------------------- board --- */

  /* layout: [{ p:'hs-hut-round', x:4, y:7, f:0 }, ...]  in board cells.
   * opts: { rot, gw, gh, scale, pad }
   * Returns HTML; the caller drops it into a positioned container. */
  K.board = function (layout, opts) {
    opts = opts || {};
    var rot = ((opts.rot || 0) % 4 + 4) % 4,
        gw = opts.gw || 36, gh = opts.gh || 24,
        s = opts.scale || 1,
        items = [];

    layout.forEach(function (it) {
      var def = K.def(it.p);
      if (!def) return;
      var L = def.d[0] || 1, B = def.d[1] || 1, H = def.d[2] || 0;
      var c = K.turn(it.x, it.y, L, B, rot, gw, gh);
      items.push({ it: it, def: def, c: c, H: H, z: K.depth(c, H) });
    });
    items.sort(function (a, b) { return a.z - b.z; });

    /* the board's own extent, so the caller can size its container */
    var minX = 1e9, maxX = -1e9, maxY = -1e9, minY = 1e9;
    items.forEach(function (o) {
      var a = K.anchor(o.c.x, o.c.y, o.c.L, o.c.B),
          bx = K.box(o.c.L, o.c.B, o.H);
      minX = Math.min(minX, a.x - bx.w / 2); maxX = Math.max(maxX, a.x + bx.w / 2);
      minY = Math.min(minY, a.y - bx.h);     maxY = Math.max(maxY, a.y);
    });
    if (minX > maxX) { minX = maxX = minY = maxY = 0; }
    var pad = opts.pad == null ? 24 : opts.pad,
        ox = -minX + pad, oy = -minY + pad;

    var html = items.map(function (o) {
      var a = K.anchor(o.c.x, o.c.y, o.c.L, o.c.B),
          x = (a.x + ox) * s, y = (a.y + oy) * s,
          face = K.face(o.it.f, rot, 4),
          src = K.src(o.def.id, face),
          bx = K.box(o.c.L, o.c.B, o.H),
          w = bx.w * s;
      var nud = K.artNudge(o.c.L, o.c.B) * s;
      var sc = K.shadowFor(x + nud, y, w);
      var sh = '<div class="kit-shadow" style="left:' + sc.x.toFixed(1) + 'px;top:' +
        sc.y.toFixed(1) + 'px;width:' + sc.w.toFixed(1) +
        'px;height:' + sc.h.toFixed(1) + 'px"></div>';
      if (!src) {
        return sh + '<div class="kit-miss" title="' + o.def.id + '" style="left:' +
          x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;width:' + w.toFixed(1) +
          'px;height:' + (bx.h * s).toFixed(1) + 'px"></div>';
      }
      return sh + '<img class="kit-p" alt="" src="' + src + '" data-kit="' + o.def.id +
        '" style="left:' + (x + nud).toFixed(1) + 'px;top:' + y.toFixed(1) +
        'px;width:' + w.toFixed(1) + 'px">';
    }).join('');

    return { html: html,
             w: Math.ceil((maxX - minX) * s + pad * 2),
             h: Math.ceil((maxY - minY) * s + pad * 2) };
  };

  /* Where a plate-percent lands on the kit board, as a percent of the board.
   * This is the same mapping tools/plate-to-grid.py used to rasterise the
   * plates, kept in one place on purpose: the game's building sites, its
   * scaffold and its yatri are all traced in plate percent, and they have to
   * arrive on exactly the cell the ground was built from. Two copies of this
   * arithmetic would be two cities. */
  K.GRID = { gw: 26, gh: 18, sx: 0.86, sy: 0.94, sy0: 0.03 };

  K.cellOf = function (px, py) {
    var G = K.GRID, u = (px - 50) / 50, v = (py - 50) / 50,
        d = (G.gw - G.gh) / 2 + u * (G.gw + G.gh) / 2 * G.sx,
        sV = (v * 0.5 + 0.5) * (G.gw + G.gh) * G.sy + (G.gw + G.gh) * G.sy0;
    return { x: Math.max(0, Math.min(G.gw - 1, Math.round((sV + d) / 2))),
             y: Math.max(0, Math.min(G.gh - 1, Math.round((sV - d) / 2))) };
  };

  /* board box in board units, for a given rotation and headroom */
  K.boardBox = function (gw, gh, headroom) {
    return { w: (gw + gh) * K.W,
             h: (gw + gh) * K.H + (headroom == null ? 8 : headroom) * K.RISE };
  };

  K.mapPct = function (cid, px, py, rot, headroom) {
    var C = (W.IND_KIT_CITIES || {})[cid];
    if (!C) return [px, py];
    var gw = C.gw, gh = C.gh, hr = headroom == null ? 8 : headroom,
        cell = K.cellOf(px, py),
        c = K.turn(cell.x, cell.y, 1, 1, rot || 0, gw, gh),
        a = K.anchor(c.x, c.y, 1, 1),
        box = K.boardBox(gw, gh, hr),
        ox = (rot % 2 ? gw : gh) * K.W, oy = hr * K.RISE;
    return [(a.x + ox) / box.w * 100, (a.y + oy) / box.h * 100];
  };

  /* A tap lands on a cell, not on a piece. This is K.anchor run backwards:
   * the centre of cell (gx,gy) sits at ((gx-gy)*W + ox, (gx+gy+1)*H + oy), so
   * invert that pair and round. Without it a child can look at the board but
   * not build on it. */
  K.cellAtPx = function (cid, px, py, rot, scale, headroom) {
    var C = (W.IND_KIT_CITIES || {})[cid];
    if (!C) return null;
    var s = scale || 1, hr = headroom == null ? 5 : headroom,
        gw = C.gw, gh = C.gh,
        ox = (rot % 2 ? gw : gh) * K.W, oy = hr * K.RISE,
        u = (px / s - ox) / K.W, w = (py / s - oy) / K.H - 1,
        cx = Math.round((u + w) / 2), cy = Math.round((w - u) / 2);
    /* the cell is in TURNED space; turn it back so the caller gets the cell
       the data is stored under, whatever way the board is facing */
    var back = K.turn(cx, cy, 1, 1, (4 - (rot % 4)) % 4,
                      (rot % 2 ? gh : gw), (rot % 2 ? gw : gh));
    if (back.x < 0 || back.y < 0 || back.x >= gw || back.y >= gh) return null;
    return { x: back.x, y: back.y };
  };

  /* Diamond distance from the city's heart — how a city grows OUT. */
  K.reach = function (cid, x, y) {
    var C = (W.IND_KIT_CITIES || {})[cid];
    if (!C || !C.centre) return 0;
    return Math.abs(x - C.centre[0]) + Math.abs(y - C.centre[1]);
  };

  /* What a cell IS, before anything is built on it: 'water', 'road',
   * 'shore' (dry, but touching water), or 'land'. The build rules speak in
   * exactly these words. */
  K.terrain = function (cid, x, y) {
    var C = (W.IND_KIT_CITIES || {})[cid];
    if (!C || x < 0 || y < 0 || x >= C.gw || y >= C.gh) return null;
    var pid = C.legend[C.ground[y].charAt(x)] || '';
    if (pid.indexOf('wa-') === 0) return 'water';
    if (!C._road) {
      C._road = {};
      C.net.forEach(function (n) { C._road[n[0] + ',' + n[1]] = 1; });
      C._shore = {};
      (C.shore || []).forEach(function (n) {
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
          C._shore[(n[0] + d[0]) + ',' + (n[1] + d[1])] = 1;
        });
      });
    }
    if (C._road[x + ',' + y]) return 'road';
    if (C._shore[x + ',' + y]) return 'shore';
    return 'land';
  };

  /* ------------------------------------------------------------ the land --- */

  /* THE GROUND IS ONE DRAWING (docs/18). It was a sheet of 468 clipped squares of a photograph,
   * with a zigzag of little shore tiles round the water and road tiles whose ends never quite met,
   * floating on nothing: past the last cell there was no land. Now the same grid is read once and
   * drawn as shapes, in grid space, under one isometric matrix, so everything lies flat on the
   * ground by construction:
   *
   *   - every kind of ground is one region, its edge the line through the middle of the cells'
   *     edges (a staircase of cells becomes the straight bank it was standing in for), rounded;
   *   - the river and the fields run on past the board, so the city stands IN a country and there
   *     is no edge of the world to scroll into;
   *   - a road is one line with round corners along the cells the plate traced;
   *   - water sits below its bank; fields have rows; sown plots have a bund round them.
   *
   * Nothing here changes what a cell IS — K.terrain, K.reach and K.cellAtPx read the same grid —
   * so what may be built where is exactly as it was. */
  K.GROUND = {
    'gnd-salt': '#E6D6B4', 'gnd-scrub': '#C9C184', 'gnd-plain': '#C6CE83', 'gnd-grass': '#A3C267',
    'gnd-sand-river': '#E3CB93', 'gnd-mud': '#C39B6C', 'gnd-rock': '#C2B59C', 'gnd-court': '#DCC8A2',
    'wa-river': '#57A6C4', 'wa-canal': '#57A6C4', 'wa-moat': '#57A6C4', 'wa-sea': '#4796BD'
  };
  /* a crop: the soil between, the row, and what stands on it */
  K.CROP = {
    'cr-wheat': ['#E2B24A', '#C58F2C', '#F6D67A'], 'cr-barley': ['#D9C173', '#B79D49', '#F1E2A6'],
    'cr-millet': ['#C9A05A', '#9C7434', '#E8CB8C'], 'cr-cotton': ['#86A95A', '#5E8138', '#FFFDF8'],
    'cr-sugarcane': ['#79A74E', '#507C2E', '#A8CF77'], 'cr-sesame': ['#9DB566', '#738C3F', '#F1EBD0'],
    'cr-gram': ['#8FAE54', '#68863A', '#CBDD86'], 'cr-paddy-green': ['#8DC158', '#62993A', '#C1E48C'],
    'cr-paddy-wet': ['#8CC0B4', '#5E9A5A', '#C1E48C'], 'cr-mustard': ['#A9B84C', '#7E9336', '#FFDD3C'],
    'cr-furrow': ['#B17C4E', '#8F6038', '#CB9A6A']
  };
  K.LAND_PAD = [1100, 720];      /* how far the land runs on past the board, in board pixels */

  function rnd(x, y, n) { var h = (x * 374761393 + y * 668265263 + (n || 0) * 974711) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

  /* the outline of a set of cells as closed loops: through the middle of each edge, so a
     staircase reads as the slope it stands for, then rounded */
  /* corners cut by at most `r`, so a long straight stays straight and only its turn is round */
  function round(pts, r, closed) {
    var n = pts.length, d = '', i;
    function on(a, b) { var l = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1])) || 1, t = Math.min(r, l / 2) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
    function f(p) { return p[0].toFixed(2) + ' ' + p[1].toFixed(2); }
    if (!closed) {
      d = 'M' + f(pts[0]);
      for (i = 1; i < n - 1; i++) d += 'L' + f(on(pts[i], pts[i - 1])) + 'Q' + f(pts[i]) + ' ' + f(on(pts[i], pts[i + 1]));
      return d + 'L' + f(pts[n - 1]);
    }
    for (i = 0; i < n; i++) d += (i ? 'L' : 'M') + f(on(pts[i], pts[(i + n - 1) % n])) + 'Q' + f(pts[i]) + ' ' + f(on(pts[i], pts[(i + 1) % n]));
    return d + 'Z';
  }
  /* points that say nothing (on the straight between their neighbours) go */
  function straight(pts, closed) {
    return pts.filter(function (p, i) {
      if (!closed && (i === 0 || i === pts.length - 1)) return true;
      var a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length];
      return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-6;
    });
  }
  /* a stable jitter, so what is scattered never reshuffles (the outskirts stand by it) */
  K.jit = function (x, y) { return (x * 73856093 ^ y * 19349663) >>> 0; };
  K.outline = function (has, x0, y0, x1, y1, turn, wob, r) {
    var next = {}, k, x, y, d = '';
    function put(ax, ay, bx, by) { var q = ax + ',' + ay; (next[q] = next[q] || []).push([bx, by]); }
    for (y = y0; y < y1; y++) for (x = x0; x < x1; x++) {
      if (!has(x, y)) continue;
      if (!has(x, y - 1)) put(x, y, x + 1, y);
      if (!has(x + 1, y)) put(x + 1, y, x + 1, y + 1);
      if (!has(x, y + 1)) put(x + 1, y + 1, x, y + 1);
      if (!has(x - 1, y)) put(x, y + 1, x, y);
    }
    for (k in next) {
      while (next[k] && next[k].length) {
        var loop = [], cur = k.split(',').map(Number), start = k, guard = 0;
        do {
          var list = next[cur[0] + ',' + cur[1]];
          if (!list || !list.length) break;
          var pick = 0;
          if (list.length > 1 && loop.length) {      /* two corners touching: keep to one shape */
            var pv = loop[loop.length - 1], dx = cur[0] - pv[0], dy = cur[1] - pv[1];
            list.forEach(function (n, i) { if ((n[0] - cur[0]) === -dy && (n[1] - cur[1]) === dx) pick = i; });
          }
          var nx = list.splice(pick, 1)[0];
          loop.push(cur); cur = nx;
        } while ((cur[0] + ',' + cur[1]) !== start && ++guard < 4000);
        if (loop.length < 3) continue;
        /* the middles of the unit edges, straight runs dropped */
        var mid = loop.map(function (p, i) { var q = loop[(i + 1) % loop.length]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; });
        var keep = straight(mid, true);
        if (keep.length < 3) keep = mid;
        if (wob) keep = keep.map(function (p) { return [p[0] + (rnd(p[0] * 2 | 0, p[1] * 2 | 0, 1) - .5) * wob, p[1] + (rnd(p[0] * 2 | 0, p[1] * 2 | 0, 2) - .5) * wob]; });
        d += round(keep.map(function (p) { return turn(p[0], p[1]); }), r || 1.2, true);
      }
    }
    return d;
  };

  /* the road cells as lines: every run between two junctions is one rounded line */
  K.roadLines = function (C, turn) {
    var on = {}, used = {}, d = '';
    C.net.forEach(function (n) { on[n[0] + ',' + n[1]] = 1; });
    function nb(p) {
      return [[1, 0], [0, 1], [-1, 0], [0, -1]].map(function (v) { return [p[0] + v[0], p[1] + v[1]]; })
        .filter(function (q) { return on[q[0] + ',' + q[1]]; });
    }
    function edge(a, b) { return a[0] + a[1] * 100 < b[0] + b[1] * 100 ? a + '|' + b : b + '|' + a; }
    function run(a, b) {
      var line = [a, b]; used[edge(a, b)] = 1;
      for (;;) {
        var c = line[line.length - 1], n = nb(c);
        if (n.length !== 2) break;
        var q = n.filter(function (z) { return !used[edge(c, z)]; })[0];
        if (!q) break;
        used[edge(c, q)] = 1; line.push(q);
      }
      return line;
    }
    var lines = [];
    C.net.forEach(function (n) { var p = [n[0], n[1]], m = nb(p); if (m.length === 2) return; m.forEach(function (q) { if (!used[edge(p, q)]) lines.push(run(p, q)); }); });
    C.net.forEach(function (n) { var p = [n[0], n[1]]; nb(p).forEach(function (q) { if (!used[edge(p, q)]) lines.push(run(p, q)); }); });
    lines.forEach(function (l) {
      /* through the middles of the steps: a staircase of cells is the slanting street it traced */
      var c = l.map(function (p) { return [p[0] + .5, p[1] + .5]; }), pts = [c[0]];
      for (var i = 0; i < c.length - 1; i++) pts.push([(c[i][0] + c[i + 1][0]) / 2, (c[i][1] + c[i + 1][1]) / 2]);
      pts.push(c[c.length - 1]);
      d += round(straight(pts, false).map(function (p) { return turn(p[0], p[1]); }), .8, false);
    });
    /* four street cells in a square are a square, not a ring round a hole */
    var sq = '';
    C.net.forEach(function (n) {
      if (!on[(n[0] + 1) + ',' + n[1]] || !on[n[0] + ',' + (n[1] + 1)] || !on[(n[0] + 1) + ',' + (n[1] + 1)]) return;
      var a = turn(n[0] + .5, n[1] + .5), b = turn(n[0] + 1.5, n[1] + 1.5);
      sq += 'M' + a[0] + ' ' + a[1] + 'H' + b[0] + 'V' + b[1] + 'H' + a[0] + 'Z';
    });
    return { d: d, sq: sq, lines: lines };
  };

  K.ROAD = { 'rd-brick': ['#A85F3D', '#D08A5E', '#B87147'], 'rd-mud': ['#9C7448', '#CBA06C', '#B58A58'], 'rd-stone': ['#8E8370', '#CDC3AE', '#AFA48D'] };

  K.land = function (cid, o) {
    var C = (W.IND_KIT_CITIES || {})[cid], gw = C.gw, gh = C.gh, rot = o.rot, s = o.scale || 1, E = 15;
    var key = [cid, rot, s].join('|'), base = K._land && K._land[key];
    function turn(x, y) { return rot === 1 ? [gh - y, x] : rot === 2 ? [gw - x, gh - y] : rot === 3 ? [y, gw - x] : [x, y]; }
    var PX = K.LAND_PAD[0], PY = K.LAND_PAD[1], w = (gw + gh) * K.W, h = (gw + gh) * K.H + o.oy,
        mat = 'matrix(' + K.W + ' ' + K.H + ' ' + (-K.W) + ' ' + K.H + ' ' + o.ox + ' ' + o.oy + ')';
    if (!base) {
      var kind = function (x, y) { return C.legend[C.ground[Math.max(0, Math.min(gh - 1, y))].charAt(Math.max(0, Math.min(gw - 1, x)))]; };
      var count = {}, x, y, k;
      for (y = 0; y < gh; y++) for (x = 0; x < gw; x++) { k = kind(x, y); count[k] = (count[k] || 0) + 1; }
      var land = Object.keys(count).filter(function (q) { return q.indexOf('gnd-') === 0; }).sort(function (a, b) { return count[b] - count[a]; });
      var ground = land[0] || 'gnd-plain', out = [], defs = '';
      var roads = K.roadLines(C, turn), rc = K.ROAD[C.road] || K.ROAD['rd-mud'];
      /* a river runs on past the board for ever; a field or a scrub patch peters out */
      var off = function (a, b) { return Math.max(-a, a - gw + 1, -b, b - gh + 1, 0); };
      var region = function (id, wob) { return K.outline(function (a, b) { var f = off(a, b); return f < 4 && kind(a, b) === id && (!f || rnd(a >> 1, b >> 1, 3) > f * .22); }, -E, -E, gw + E, gh + E, turn, wob, 1.1); };
      out.push('<rect x="' + (-PX) + '" y="' + (-PY) + '" width="' + (w + PX * 2) + '" height="' + (h + PY * 2) + '" fill="' + K.GROUND[ground] + '"/>');
      out.push('<g transform="' + mat + '">');
      Object.keys(count).forEach(function (id) {
        if (id === ground || id.indexOf('wa-') === 0) return;
        if (id.indexOf('cr-') === 0) {
          var c = K.CROP[id] || K.CROP['cr-furrow'], pid = 'kf-' + id;
          defs += K.cropPattern(pid, c, rot);
          out.push('<path d="' + region(id, .5) + '" fill="' + c[1] + '" transform="translate(.06 .06)"/><path d="' + region(id, .5) + '" fill="url(#' + pid + ')"/>');
        } else out.push('<path d="' + region(id, .7) + '" fill="' + (K.GROUND[id] || '#C6CE83') + '"/>');
      });
      /* the water: its bank, then the water a step below it */
      var wet = K.outline(function (a, b) { return a >= -E && b >= -E && a < gw + E && b < gh + E && kind(a, b).indexOf('wa-') === 0; }, -E, -E, gw + E, gh + E, turn, 0, 1.8);
      if (wet) {
        var wc = K.GROUND[Object.keys(count).filter(function (q) { return q.indexOf('wa-') === 0; })[0]] || '#57A6C4';
        defs += '<clipPath id="kwet"><path d="' + wet + '"/></clipPath>';
        out.push('<path d="' + wet + '" fill="none" stroke="#D9BE86" stroke-width=".8" stroke-linejoin="round"/>');
        out.push('<path d="' + wet + '" fill="#9A7B4A"/><g clip-path="url(#kwet)"><path d="' + wet + '" transform="translate(.24 .24)" fill="' + wc + '"/>' +
          '<path d="' + wet + '" transform="translate(.24 .24)" fill="none" stroke="#8FCBDD" stroke-width=".55" stroke-linejoin="round"/></g>');
        var rip = '';
        for (y = -E; y < gh + E; y++) for (x = -E; x < gw + E; x++) {
          if (rnd(x, y, 5) > .24 || [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(function (v) { return kind(x + v[0], y + v[1]).indexOf('wa-') !== 0; })) continue;
          var t = turn(x + rnd(x, y, 6), y + rnd(x, y, 7)), l = .16 + rnd(x, y, 8) * .2;
          rip += 'M' + (t[0] - l).toFixed(2) + ' ' + (t[1] + l).toFixed(2) + 'L' + (t[0] + l).toFixed(2) + ' ' + (t[1] - l).toFixed(2);
        }
        if (rip) out.push('<path d="' + rip + '" fill="none" stroke="#BFE4EE" stroke-width=".07" stroke-linecap="round"/>');
      }
      /* the streets, and the bridge they become over water */
      out.push('<path d="' + roads.sq + '" fill="' + rc[1] + '" stroke="' + rc[0] + '" stroke-width=".66" stroke-linejoin="round"/>' +
        '<path d="' + roads.d + '" fill="none" stroke="' + rc[0] + '" stroke-width=".66" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="' + roads.sq + '" fill="' + rc[1] + '" stroke="' + rc[1] + '" stroke-width=".52" stroke-linejoin="round"/>' +
        '<path d="' + roads.d + '" fill="none" stroke="' + rc[1] + '" stroke-width=".52" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="' + roads.d + '" fill="none" stroke="' + rc[2] + '" stroke-width=".5" stroke-dasharray=".05 .3"/>' +
        (wet ? '<g clip-path="url(#kwet)"><path d="' + roads.d + '" fill="none" stroke="#5E4327" stroke-width=".74" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<path d="' + roads.d + '" fill="none" stroke="#C39A66" stroke-width=".58" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<path d="' + roads.d + '" fill="none" stroke="#9A7344" stroke-width=".58" stroke-dasharray=".04 .2"/></g>' : ''));
      out.push('</g>');
      /* what grows by itself: tufts and stones on open ground, in board pixels so they stand up */
      var tuft = '', stone = '', road = {};
      C.net.forEach(function (n) { road[n[0] + ',' + n[1]] = 1; });
      for (y = -E; y < gh + E; y++) for (x = -E; x < gw + E; x++) {
        var g = kind(x, y); if (g.indexOf('gnd-') || road[x + ',' + y]) continue;
        var r = rnd(x, y, 9); if (r > .2) continue;
        var u = turn(x + .15 + rnd(x, y, 10) * .7, y + .15 + rnd(x, y, 11) * .7), px = (u[0] - u[1]) * K.W + o.ox, py = (u[0] + u[1]) * K.H + o.oy;
        if (r < .13) tuft += 'M' + px.toFixed(1) + ' ' + py.toFixed(1) + 'l-4 -6M' + px.toFixed(1) + ' ' + py.toFixed(1) + 'l0 -8M' + px.toFixed(1) + ' ' + py.toFixed(1) + 'l4 -6';
        else stone += '<ellipse cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" rx="' + (3 + r * 12).toFixed(1) + '" ry="' + (1.8 + r * 7).toFixed(1) + '"/>';
      }
      out.push('<path d="' + tuft + '" fill="none" stroke="#7E9A48" stroke-width="2.2" stroke-linecap="round"/><g fill="#B5A27A">' + stone + '</g>');
      base = { defs: defs, body: out.join('') };
      (K._land = K._land || {})[key] = base;
    }
    /* what the child has sown, plot by plot, and the land not reached yet, a little paler */
    var plots = '', pd = '';
    var seen = {};
    Object.keys(o.tiles || {}).forEach(function (q) {
      var id = o.tiles[q], c = K.CROP[id]; if (!c) return;
      var xy = q.split(',').map(Number), t0 = turn(xy[0], xy[1]), t1 = turn(xy[0] + 1, xy[1] + 1), X = Math.min(t0[0], t1[0]), Y = Math.min(t0[1], t1[1]);
      if (!seen[id]) { seen[id] = 1; pd += K.cropPattern('ks-' + id, c, 0); }
      plots += '<rect x="' + (X + .04) + '" y="' + (Y + .04) + '" width=".96" height=".96" rx=".16" fill="#7C5732"/>' +
        '<rect x="' + (X + .02) + '" y="' + (Y + .02) + '" width=".9" height=".9" rx=".16" fill="#A97C4C"/>' +
        '<rect x="' + (X + .1) + '" y="' + (Y + .1) + '" width=".74" height=".74" rx=".1" fill="url(#ks-' + id + ')"/>';
    });
    var far = '';
    var inR = o.inReach || (o.reach != null && C.centre ? function (x, y) { return K.reach(cid, x, y) <= o.reach; } : null);
    if (inR) {
      var ring = K.outline(function (a, b) { return a >= 0 && b >= 0 && a < gw && b < gh && inR(a, b); }, 0, 0, gw, gh, turn, 0, .9);
      far = '<path fill-rule="evenodd" d="M' + (-60) + ' ' + (-60) + 'H' + (gw + gh + 60) + 'V' + (gw + gh + 60) + 'H-60Z' + ring + '" fill="#F4EEDD" opacity=".25"/>';
    }
    return '<svg class="kit-land" data-key="land" aria-hidden="true" width="' + (w + PX * 2) * s + '" height="' + (h + PY * 2) * s + '" viewBox="' + (-PX) + ' ' + (-PY) + ' ' + (w + PX * 2) + ' ' + (h + PY * 2) +
      '" style="left:' + (-PX * s) + 'px;top:' + (-PY * s) + 'px"><defs>' + base.defs + '</defs><g data-once="' + key + '">' + base.body + '</g><defs data-key="pd">' + pd + '</defs><g data-key="far" transform="' + mat + '">' + far + plots + '</g></svg>';
  };
  /* trees past the last cell, in groves, never in the water; the same ones every visit */
  K.groves = function (cid) {
    var C = (W.IND_KIT_CITIES || {})[cid]; if (!C) return [];
    if (C._groves) return C._groves;
    var kinds = [], out = [], E = 11;
    (C.wild || []).forEach(function (w) { var d = K.def(w.p); if (kinds.indexOf(w.p) < 0 && d && d.d[0] === 1) kinds.push(w.p); });
    if (!kinds.length) return (C._groves = out);
    function wet(x, y) { return (C.legend[C.ground[Math.max(0, Math.min(C.gh - 1, y))].charAt(Math.max(0, Math.min(C.gw - 1, x)))] || '').indexOf('wa-') === 0; }
    for (var y = -E; y < C.gh + E; y++) for (var x = -E; x < C.gw + E; x++) {
      if (x > -2 && y > -2 && x < C.gw + 1 && y < C.gh + 1) continue;
      if (rnd(Math.floor(x / 4), Math.floor(y / 4), 21) < .74 || rnd(x, y, 22) < .52) continue;
      if (wet(x, y) || wet(x + 2, y) || wet(x - 2, y) || wet(x, y + 2) || wet(x, y - 2)) continue;
      out.push({ p: kinds[Math.floor(rnd(x, y, 23) * kinds.length)], x: x, y: y, f: Math.floor(rnd(x, y, 24) * 4) });
    }
    return (C._groves = out.slice(0, 90));
  };
  /* rows of a crop, lying on the ground: soil, the row, and heads along it */
  K.cropPattern = function (id, c, rot) {
    var out = '';
    for (var i = 0; i < 4; i++) {
      out += '<rect x="0" y="' + (i * .25 + .13) + '" width="1" height=".1" fill="' + c[1] + '"/>';
      for (var j = 0; j < 4; j++) out += '<circle cx="' + (j * .25 + (i % 2 ? .06 : .18)) + '" cy="' + (i * .25 + .12) + '" r=".052" fill="' + c[2] + '"/>';
    }
    return '<pattern id="' + id + '" width="1" height="1" patternUnits="userSpaceOnUse"' + (rot % 2 ? ' patternTransform="rotate(90)"' : '') + '><rect width="1" height="1" fill="' + c[0] + '"/>' + out + '</pattern>';
  };


  /* A whole city: the land, then everything that stands on it, one painter's order, one anchor rule. */
  K.city = function (cid, opts) {
    opts = opts || {};
    var C = (W.IND_KIT_CITIES || {})[cid];
    if (!C) return { html: '<p class="kit-none">no grid for ' + cid + '</p>', w: 0, h: 0 };
    var rot = ((opts.rot || 0) % 4 + 4) % 4, s = opts.scale || 1,
        gw = C.gw, gh = C.gh, pad = opts.pad == null ? 0 : opts.pad,
        out = [];

    /* extent: the whole board's diamond, not just what happens to stand on it */
    var W2 = (rot % 2 ? gh : gw), H2 = (rot % 2 ? gw : gh);
    var ox = H2 * K.W + pad, oy = pad, tall = opts.headroom == null ? 10 : opts.headroom;
    oy += tall * K.RISE;

    function at(gx, gy, L, B) {
      var a = K.anchor(gx, gy, L, B);
      return { x: (a.x + ox) * s, y: (a.y + oy) * s };
    }

    /* --- the ground: ONE drawing, not five hundred tiles --------------- */
    out.push(K.land(cid, { rot: rot, scale: s, ox: ox, oy: oy, tiles: opts.tiles, inReach: opts.inReach,
                           reach: opts.reach }));

    /* --- everything that stands up ------------------------------------- */
    var items = [];
    /* A bought FIELD is ground, not a thing standing on ground. It goes into
       the city's built list because that is what pays out every turn, but it
       must be drawn once — as the ground it replaced. Drawn twice, the flat
       piece sits on top of the painted rows and hides them, which is exactly
       what made every crop read as a green lozenge. */
    var standing = (opts.built || []).filter(function (b2) {
      return !(opts.tiles && opts.tiles[b2.x + ',' + b2.y] === b2.p);
    });
    (C.wild || []).concat(standing).forEach(function (it) {
      var def = K.def(it.p);
      if (!def) return;
      var L = def.d[0] || 1, B = def.d[1] || 1, H = def.d[2] || 0;
      var c = K.turn(it.x, it.y, L, B, rot, gw, gh);
      items.push({ it: it, def: def, c: c, H: H, z: K.depth(c, H) });
    });
    /* and the country beyond the board: groves of the same trees the city's own plate has */
    K.groves(cid).forEach(function (it) {
      var def = K.def(it.p); if (!def) return;
      var c = K.turn(it.x, it.y, 1, 1, rot, gw, gh);
      items.push({ it: it, def: def, c: c, H: def.d[2] || 0, z: K.depth(c, 0) });
    });
    /* the ghost the child is holding, drawn on the board it will land on */
    if (opts.ghost && opts.ghost.p) {
      var gd = K.def(opts.ghost.p);
      if (gd) {
        var gc = K.turn(opts.ghost.x, opts.ghost.y, gd.d[0] || 1, gd.d[1] || 1, rot, gw, gh);
        items.push({ it: { p: opts.ghost.p, f: opts.ghost.f || 0, ghost: 1,
                           ok: opts.ghost.ok }, def: gd, c: gc,
                     H: gd.d[2] || 0, z: K.depth(gc, gd.d[2] || 0) + 0.5 });
      }
    }
    items.sort(function (a, b) { return a.z - b.z; });
    items.forEach(function (o) {
      var p = at(o.c.x, o.c.y, o.c.L, o.c.B),
          src = K.src(o.def.id, K.face(o.it.f, rot, 4)),
          k = K.fill(o.def.id),
          w = K.box(o.c.L, o.c.B, o.H).w * s * k,
          zi = 1000 + Math.round(o.z * 4);
      var nudge = K.artNudge(o.c.L, o.c.B) * s;
      var sh = K.shadowFor(p.x + nudge, p.y, w);
      /* `data-key` names a piece by what it is and where it stands, so a repaint (sabhyata's
         patch) keeps the very same picture on screen instead of drawing the city again */
      var key = (o.it.ghost ? 'g' : o.def.id + '@' + o.it.x + ',' + o.it.y);
      out.push('<div class="kit-shadow" data-key="s' + key + '" style="left:' + sh.x.toFixed(1) + 'px;top:' +
        sh.y.toFixed(1) + 'px;width:' + sh.w.toFixed(1) +
        'px;height:' + sh.h.toFixed(1) + 'px;z-index:' + (zi - 1) + '"></div>');
      if (!src) return;
      /* `anim`: a piece just built, and how many ms into settling it is (sabhyata's living
         cities) — a repaint mid-settle carries on instead of starting again */
      out.push('<img class="kit-p' + (o.it.ghost ? ' kit-ghost' + (o.it.ok ? ' ok' : ' no') : '') +
        (o.it.anim != null ? ' kit-new' : '') +
        '" alt="" data-key="p' + key + '" src="' + src + '" data-kit="' + o.def.id +
        '" title="' + o.def.name + '" style="left:' + (p.x + nudge).toFixed(1) + 'px;top:' +
        p.y.toFixed(1) + 'px;width:' + w.toFixed(1) + 'px;z-index:' + zi +
        (o.it.anim != null ? ';animation-delay:-' + o.it.anim + 'ms' : '') + '">');
    });

    return { html: out.join(''),
             w: Math.ceil(((gw + gh) * K.W) * s + pad * 2),
             h: Math.ceil(((gw + gh) * K.H + tall * K.RISE) * s + pad * 2) };
  };

  K.css = [
    '.kit-stage{position:relative;overflow:hidden}',
    '.kit-p{position:absolute;transform:translate(-50%,-100%);',
    '  image-rendering:auto;pointer-events:none;user-select:none}',
    '.kit-shadow{position:absolute;transform:translate(-50%,-50%);',
    '  border-radius:50%;background:rgba(36,26,20,.17);pointer-events:none}',
    '.kit-miss{position:absolute;transform:translate(-50%,-100%);',
    '  border:1px dashed rgba(207,74,52,.7);background:rgba(207,74,52,.08)}',
    '.kit-land{position:absolute;display:block;pointer-events:none;z-index:0}',
    '.kit-ghost{opacity:.72;filter:drop-shadow(0 0 6px rgba(233,161,59,.9))}',
    '.kit-ghost.no{filter:grayscale(1) drop-shadow(0 0 6px rgba(207,74,52,.95));opacity:.5}'
  ].join('\n');

  /* The board is built at true board pixels and then scaled to whatever box
   * it has been given, so one arithmetic serves a phone and a desktop. */
  K.fit = function (root) {
    var els = (root || document).querySelectorAll('.sab-kitinner');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], box = el.parentNode;
      /* Measure the box's PARENT, never the box. fit() sets the box's own
         width, so measuring the box feeds its last answer back into the next
         one and the scale runs away — it reached 15170x before this line. */
      /* CONTAIN, not just fit-to-width. On a wide screen a board fitted only
         by its width comes out taller than the window and the city scrolls
         vertically at 100%, which is not what 100% should mean. */
      var host = (box.closest && box.closest('.sab-view')) || box.parentNode || box;
      var bw = host.clientWidth || host.offsetWidth;
      var bh = host.clientHeight || host.offsetHeight;
      /* A BOARD WITH NO HEIGHT IS AN INVISIBLE BOARD.
         .sab-kitboard hides its overflow and its only child is absolutely
         positioned, so its height comes ENTIRELY from the line at the foot of
         this loop. Every `continue` below used to skip that line, and the
         board collapsed to nothing — a flat sheet of background where a city
         should be, with the HUD floating on top of it and no clue why. When
         the frame cannot be measured yet, leave the board its natural size and
         come back on the next frame rather than leaving it at zero. */
      if (!bw) { K.later(root); continue; }
      var w = parseFloat(el.style.width) || 1;
      /* fit to the box, then multiply by however far the child has zoomed in.
         Past 1 the board is bigger than its window and the window scrolls —
         which is how a city becomes something you move around inside. */
      var z = parseFloat(el.getAttribute('data-z')) || 1;
      var hh = parseFloat(el.style.height) || 1;
      /* ground tiles are drawn a whisker over size so their edges overlap
         rather than hairline, and that whisker is enough to put a scrollbar
         on a board that should exactly fit */
      /* CONTAIN IN A PANEL, COVER ON A FULL SCREEN.
         In a panel with a page under it, 100% should mean "the whole board
         fits" — anything else put a scrollbar on a board that had room. A
         full-screen city is the opposite promise: the city IS the window, and
         a contained board leaves a dead band of nothing under it on a phone,
         where the board is far wider than it is tall. There, fill the frame
         and let the child pan. */
      var full = box.closest && box.closest('.sab-scene.full');
      var bleed = K.BLEED,
          base = !bh ? bw / (w * bleed)
               : full ? Math.max(bw / (w * bleed), bh / (hh * bleed))
                      : Math.min(bw / (w * bleed), bh / (hh * bleed));
      var k = base * z;
      if (!(k > 0.02 && k < 12)) {              /* a scale that absurd is a bug */
        /* Show the board unscaled rather than not at all — AND SAY SO. Every
           tap on the board is converted through data-k; leaving a stale scale
           on the element while clearing its transform means a finger lands on
           a cell that is not under it, and a piece is placed somewhere else or
           nowhere. The readout must always describe the board as it is drawn. */
        el.style.transform = '';
        el.setAttribute('data-k', '1');
        box.style.width = ''; box.style.height = (hh || 1) + 'px';
        K.later(root);
        continue;
      }
      el.style.transform = 'scale(' + k.toFixed(5) + ')';
      el.setAttribute('data-k', k.toFixed(5));
      box.style.height = (parseFloat(el.style.height) * k).toFixed(1) + 'px';
      box.style.width = (w * k).toFixed(1) + 'px';
    }
  };

  /* Zoomed in, the window shows whatever corner the scroll happens to sit on,
   * and a board's north corner is empty ground. Put the city's heart in the
   * middle of the window instead — or the cell the child is holding a piece
   * over, which is the thing they are actually looking at. */
  K.lookAt = function (cid, rot, headroom, cell) {
    var C = (W.IND_KIT_CITIES || {})[cid];
    var inr = document.getElementById('sab-kitinner');
    if (!C || !inr) return;
    /* Nearest ancestor that actually SCROLLS. Content overflowing is not the
       same as scrolling: .sab-cam overflows and ignores scrollLeft, while its
       parent is the one with overflow:auto. Ask the computed style. */
    var box = inr.parentNode;
    while (box && box !== document.body && box !== document.documentElement) {
      var ov = W.getComputedStyle ? W.getComputedStyle(box) : null;
      if (ov && /auto|scroll/.test(ov.overflowX + ' ' + ov.overflowY) &&
          (box.scrollWidth > box.clientWidth + 2 ||
           box.scrollHeight > box.clientHeight + 2)) break;
      box = box.parentNode;
    }
    if (!box || box === document.body || box === document.documentElement) return;
    var k = parseFloat(inr.getAttribute('data-k')) || 1,
        hr = headroom == null ? 5 : headroom,
        at = cell || C.centre || [C.gw / 2 | 0, C.gh / 2 | 0],
        c = K.turn(at[0], at[1], 1, 1, rot || 0, C.gw, C.gh),
        a = K.anchor(c.x, c.y, 1, 1),
        ox = ((rot || 0) % 2 ? C.gw : C.gh) * K.W;
    /* the board may stand inside land that runs on past it: count from where it stands */
    var bd = inr.parentNode, bx = bd && bd !== box ? bd.offsetLeft : 0, by = bd && bd !== box ? bd.offsetTop : 0;
    box.scrollLeft = Math.max(0, bx + (a.x + ox) * k - box.clientWidth / 2);
    box.scrollTop = Math.max(0, by + (a.y + hr * K.RISE) * k - box.clientHeight / 2);
  };

  /* the city repaint replaces the scene, which resets its scroll to zero, so the
     look has to happen after the browser has actually laid the new one out */
  /* try again next frame, once — used when the frame has no size to measure
     yet, which happens while a fixed full-screen surface is still settling */
  K.later = function (root) {
    if (K._soon) return;
    K._soon = true;
    var go = function () { K._soon = false; K.fit(root || document); };
    if (W.requestAnimationFrame) W.requestAnimationFrame(function () { setTimeout(go, 60); });
    else setTimeout(go, 60);
  };

  K.lookSoon = function (cid, rot, headroom, cell) {
    var go = function () { K.fit(document); K.lookAt(cid, rot, headroom, cell); };
    if (W.requestAnimationFrame) W.requestAnimationFrame(function () { go(); go(); });
    else go();
  };

  K.autofit = function () {
    if (K._af) return;
    K._af = 1;
    var run = function () { K.fit(document); };
    if (W.ResizeObserver) {
      var ro = new ResizeObserver(run);
      if (document.body) ro.observe(document.body);
    }
    W.addEventListener('resize', run);
    new MutationObserver(run).observe(document.documentElement,
      { childList: true, subtree: true });
    run();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { K.autofit(); });
  } else { K.autofit(); }

  W.IND_KIT = K;
})(window);
