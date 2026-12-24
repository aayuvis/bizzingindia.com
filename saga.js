/* Bizzing India — GATTU AUR VISMRITI, the saga (games spec §2.2; docs/32, docs/34).

   A told story (🪔 Katha, on every page of it) that strings the Play games into one journey. Act 1,
   The Fading Village, is data-saga.js: an invented village, Amwa, where the grey mist — Vismriti,
   the Forgetting, impersonal, never a villain, never sacred — has settled on five ordinary things.

     #/saga        the map, and the map is the page: the village grey under its mist, in colour where
                   it is remembered, Gattu on the path at the place that comes next
     #/saga/<n>    one place, filling the stage: the scene, a line or two at a time and a tap to go
                   on; then its round, one of the app's own games on its own stage; then the colour
                   coming back from the centre outwards, with the village's people in it

   Both are drawn on THE STAGE (stage.js) with its own frame and ✕, like every other game; the same
   map is what the Play card opens. The pictures are drawn here, in one function a place, bare or
   told — an invented village, so nothing on it is a real place, a boundary or a shrine.

   THE RULES IT KEEPS
     · RESTORE = the skill shown: ≥ 50% first-try right at the chosen level (the owner's rule),
       over at least MIN_ASKED judged items. A retry after a miss never counts. Below that the
       mist thins (kept, never lost) and nothing is taken away.
     · PAY, through the app's one earn() only (games spec §1.2): `answer` 1 per first-try right,
       at most 10 a round and once per item a day; `stop` 5 once per chapter per child when it is
       restored. Nothing for watching a scene, finishing, replaying or losing. No second currency.
     · The round's evidence is the engine's own reports (opts.answer). An engine that has not
       learned to report yet is read from done({asked, firstTryRight|score}); one that reports
       neither is said plainly — the round could not tell, so nothing is restored on a guess.
     · G5: the act's text needs the named reviewer's sign-off (acts[].review). Until then every
       page of it says so, once, in a line that unfolds.
     · No lives, no streaks, no countdowns of its own; under Calm and reduced motion nothing here
       moves; every control is a button or a link (keyboard AND touch), ≥ 44 px.

   The host (app.js) hands it, through init(): state() — this child's S.saga — save, toast, esc,
   icon, tester, earn, error, band, calm, reduced. It touches no storage itself. */
(function (W, D) {
  'use strict';
  if (!W || !D) return;

  var H = null, seq = 0;
  var MIN_ASKED = 3, PAY_CAP = 10, RESTORE = 0.5, OFFER = 0.8, THIN_MAX = 3;
  /* what a round's engines draw on beyond the games group (the 'game' route waits for all of them) */
  var ENGINE_GROUPS = ['content', 'voice', 'map', 'bhasha'];

  /* --------------------------------------------------------------- the data */
  function data() { return W.IND_SAGA || null; }
  function act() { var d = data(); return d && d.acts && d.acts[0] || null; }
  function chapters() { var d = data(); return (d && d.chapters) || []; }
  function chap(n) {
    var k = parseInt(String(n == null ? '' : n), 10);
    if (!(k >= 1) || String(k) !== String(n).trim()) return null;
    return chapters().filter(function (c) { return c.n === k; })[0] || null;
  }
  function scriptOf(c) { return c && (W.IND_SAGA_SCRIPT || {})[c.script] || { intro: [], win: [], lose: [] }; }
  function gameById(id) { return (W.IND_GAMES || []).filter(function (g) { return g.id === id; })[0] || null; }
  /* the chapter plays `engine`; `fallback` only when `engine` is not on this device at all */
  function engineOf(c) {
    var g = gameById(c.engine);
    if (g && typeof g.engine === 'function') return g;
    g = c.fallback ? gameById(c.fallback) : null;
    return g && typeof g.engine === 'function' ? g : null;
  }

  /* --------------------------------------------------------------- the gate (G5) */
  function tester() {
    if (H) return !!H.tester();
    try { return !!(W.IND_STORE && W.IND_STORE.loadDevice('tester', false) === true); } catch (e) { return false; }
  }
  function reviewed() { var a = act(), r = a && a.review; return !!(r && r.status === 'reviewed' && r.by); }
  /* OPENED BY THE OWNER BEFORE REVIEW (9 Oct 2026, "open them all to everyone now, like the gita"):
     the act's `open`, the publisher's decision — never a sign-off; every saga page then says so */
  function ownerOpened() { var a = act(), o = a && a.open; return !!(o && o.by); }
  function isOpen() { return tester() || reviewed() || ownerOpened(); }
  /* the badge every page of the story wears; and, until it is signed, the one line that says so — with
     it, in the same chip, and it unfolds. g: the round's game, when that has not been read either */
  function note(g) {
    var b = '<span class="badge katha sg-badge">🪔 Katha</span>';
    if (reviewed()) return '<div class="sg-note">' + b + '</div>';
    if (!ownerOpened()) return '<details class="sg-note sg-draft"><summary>' + b + 'tester mode</summary><p><b>Tester mode.</b> This act has not been signed off by its reviewer yet; children do not see it.</p></details>';
    return '<details class="sg-note sg-draft"><summary>' + b + 'not yet checked</summary><p><b>Not yet checked by its reviewer.</b> Amwa, Gattu and Mithu are made up. The person who reads what this app tells children has not read this story yet' +
      (g && g.review && g.open ? ', nor ' + esc(g.name) : '') + '; the family who made the app opened it anyway. Ask a grown-up if anything seems wrong.</p></details>';
  }

  /* --------------------------------------------------------------- this child's record
     S.saga = { done:{n:day}, paid:{n:1}, thin:{n:0..3}, lvl:1..5, seen:{n:1}, read:1, pd:{d, ids{}} } */
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function rec() {
    var s = H.state();
    s.done = s.done || {}; s.paid = s.paid || {}; s.thin = s.thin || {}; s.seen = s.seen || {};
    if (!(s.lvl >= 1 && s.lvl <= 5)) s.lvl = 1;
    if (!s.pd || s.pd.d !== today()) s.pd = { d: today(), ids: {} };
    return s;
  }
  function restored(n) { return !!rec().done[n]; }
  function unlocked(c) { return c.n === 1 || restored(c.n - 1); }
  function nextChapter() {
    var cs = chapters();
    for (var i = 0; i < cs.length; i++) if (!restored(cs[i].n)) return cs[i];
    return null;
  }

  /* --------------------------------------------------------------- small helpers */
  function esc(s) { return H ? H.esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function icon(n, s) { return H && H.icon ? H.icon(n, s) : ''; }
  function sfx(k) { if (W.IND_SFX) try { W.IND_SFX.play(k); } catch (e) {} }
  function muted() { return !!(W.IND_SFX_MUTED && W.IND_SFX_MUTED()); }
  function reduced() {
    if (H && H.reduced && H.reduced()) return true;
    return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function calm() { return !!(H && H.calm && H.calm()); }

  /* --------------------------------------------------------------- THE DRAWINGS
     Amwa is invented, so nothing here is a real place: no boundary, no lettering, no shrine. Every
     place is drawn once, in a box 400 × 300 with the ground line at 168, by a function that takes
     `told`: the bare place, or the same place with its people and its life back. The same drawing is
     the picture a scene is told over and the small one on the map. */
  function R(x, y, w, h, r, f, a) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + f + '"' + (a ? ' ' + a : '') + '/>'; }
  function E(x, y, rx, ry, f, a) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '"' + (a ? ' ' + a : '') + '/>'; }
  function P(d, f, a) { return '<path d="' + d + '" fill="' + f + '"' + (a ? ' ' + a : '') + '/>'; }
  function S(d, c, w, a) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (a ? ' ' + a : '') + '/>'; }
  function G(x, y, s, inner, cls, i) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + (cls ? '<g class="' + cls + '"' + (i != null ? ' style="--i:' + (0.12 * i).toFixed(2) + 's"' : '') + '>' + inner + '</g>' : inner) + '</g>'; }
  var INK = '#2B2333';

  /* one of the village: ordinary and various; nobody is a type. sit: on the ground; back: seen from behind */
  function folk(x, y, s, o, i) {
    var k = o.skin || '#A9683F', hr = o.hair || INK, t = o.top, l = o.low || t, h = '', dy = o.sit ? 30 : 0;
    if (o.sit) h += E(0, -7, 25, 11, l) + P('M-17-8C-20-34-13-43 0-43 13-43 20-34 17-8Z', t);
    else h += E(-7, -1, 6.5, 3.6, k) + E(7, -1, 6.5, 3.6, k) + P('M-13-50H13L17-4Q0 2-17-4Z', l) + P('M-16-42C-18-64-10-73 0-73 10-73 18-64 16-42Q0-36-16-42Z', t);
    var Y = function (a) { return a + dy; };
    if (o.drape) h += P('M-13 ' + Y(-66) + 'L-3 ' + Y(-73) + 'L17 ' + Y(-42) + 'L11 ' + Y(-36) + 'Z', o.drape);
    h += S('M-14 ' + Y(-62) + 'Q-23 ' + Y(-52) + ' -15 ' + Y(-42), k, 7) +
      S(o.arm === 'up' ? 'M14 ' + Y(-63) + 'Q27 ' + Y(-70) + ' 25 ' + Y(-90) : o.arm === 'out' ? 'M14 ' + Y(-62) + 'Q25 ' + Y(-54) + ' 36 ' + Y(-60) : 'M14 ' + Y(-62) + 'Q23 ' + Y(-52) + ' 15 ' + Y(-42), k, 7);
    if (o.bun) h += E(o.back ? 0 : 11, Y(-101), 7, 6.5, hr);
    if (o.long) h += P('M-15 ' + Y(-88) + 'Q-19 ' + Y(-66) + ' -13 ' + Y(-64) + 'H13Q19 ' + Y(-66) + ' 15 ' + Y(-88) + 'Z', hr);
    h += '<circle cx="0" cy="' + Y(-87) + '" r="14.5" fill="' + (o.back ? hr : k) + '"/>';
    if (!o.back) h += P('M-15 ' + Y(-87) + 'C-17 ' + Y(-104) + ' 17 ' + Y(-104) + ' 15 ' + Y(-87) + 'Q10 ' + Y(-96) + ' 0 ' + Y(-96) + 'Q-10 ' + Y(-96) + ' -15 ' + Y(-87) + 'Z', hr) +
      E(-5, Y(-85), 1.8, 2.2, INK) + E(5, Y(-85), 1.8, 2.2, INK) + S('M-4 ' + Y(-79) + 'Q0 ' + Y(-75.5) + ' 4 ' + Y(-79), INK, 1.8);
    return G(x, y, s, h, 'sg-live', i || 0);
  }
  function lamp(x, y, s, lit, i) {
    return G(x, y, s, (lit ? '<circle cx="0" cy="-9" r="17" fill="#FFD873" opacity=".38"/>' : '') + P('M-12-4Q0 9 12-4Q0 0-12-4Z', '#C65B2C') + E(0, -4, 12, 3.4, '#8E3C1C') +
      (lit ? P('M0-22C6-13 5-6 0-5C-5-6-6-13 0-22Z', '#FFB42E') + P('M0-15C3-10 2.6-7 0-6C-2.6-7-3-10 0-15Z', '#FFF1B8') : ''), lit ? 'sg-live' : '', i);
  }
  /* a rangoli on the ground, drawn flat and laid down by the squash */
  function kolam(x, y, s, c, i, bare) {
    var h = '', k;
    if (bare) return G(x, y, s, '<g transform="scale(1 .42)"><circle r="25" fill="none" stroke="#CDAE78" stroke-width="3" stroke-dasharray="1 9" stroke-linecap="round"/></g>');
    h += '<circle r="30" fill="#FFF8E7"/>';
    for (k = 0; k < 8; k++) h += '<path d="M0-6C-9-13-8-23 0-29C8-23 9-13 0-6Z" fill="' + c[k % 2] + '" transform="rotate(' + (k * 45) + ')"/>';
    for (k = 0; k < 8; k++) h += '<circle cx="0" cy="-25" r="3.4" fill="' + c[2] + '" transform="rotate(' + (k * 45 + 22.5) + ')"/>';
    return G(x, y, s, '<g transform="scale(1 .42)">' + h + '<circle r="8" fill="' + c[2] + '"/></g>', 'sg-live', i || 0);
  }
  function garland(x, y, w, n, drop) {
    var h = '', k, c = ['#FF9F2E', '#FFC233'];
    for (k = 0; k <= n; k++) { var t = k / n; h += '<circle cx="' + (x + w * t).toFixed(1) + '" cy="' + (y + 4 * drop * t * (1 - t)).toFixed(1) + '" r="4.4" fill="' + c[k % 2] + '"/>'; }
    return h;
  }
  function house(x, w, h, wall, roof, door, told) {
    var y = 168, m = x + w / 2, t = '', k;
    t += R(x, y - h, w, h, 3, wall) + R(x, y - 13, w, 13, 2, 'rgba(90,40,20,.24)') +
      P('M' + (x - 9) + ' ' + (y - h + 5) + 'L' + (x + 11) + ' ' + (y - h - 27) + 'H' + (x + w - 11) + 'L' + (x + w + 9) + ' ' + (y - h + 5) + 'Z', roof);
    for (k = 1; k < 5; k++) t += S('M' + (x + 11 + (w - 22) * k / 5).toFixed(1) + ' ' + (y - h - 25) + 'L' + (x - 9 + (w + 18) * k / 5).toFixed(1) + ' ' + (y - h + 3), 'rgba(70,20,10,.22)', 2.4);
    t += P('M' + (m - 14) + ' ' + y + 'V' + (y - 38) + 'Q' + m + ' ' + (y - 54) + ' ' + (m + 14) + ' ' + (y - 38) + 'V' + y + 'Z', door) + S('M' + m + ' ' + (y - 42) + 'V' + (y - 2), 'rgba(0,0,0,.22)', 2);
    t += R(x + 7, y - 42, 14, 15, 3, '#5D4630') + R(x + w - 21, y - 42, 14, 15, 3, '#5D4630');
    if (told) t += '<g class="sg-live" style="--i:.3s">' + garland(m - 19, y - 46, 38, 8, 5) + [0, 1, 2, 3, 4].map(function (j) { return P('M' + (m - 17 + j * 8.5 - 3) + ' ' + (y - 42) + 'l3 11 3-11Z', '#3F9A4A'); }).join('') + '</g>';
    return t;
  }
  function tree(x, y, s, c) { c = c || ['#4F9A45', '#5FAE52']; return G(x, y, s, R(-5, -26, 10, 28, 4, '#7A4A25') + E(0, -44, 30, 26, c[0]) + E(-12, -52, 17, 14, c[1]) + E(14, -56, 14, 12, c[1])); }

  var PINKS = ['#E4572E', '#FFC233', '#7A3FC9'], BLUES = ['#1B9E77', '#FF8FB1', '#2F6FDE'], GOLDS = ['#E8458C', '#FF9F2E', '#1B9E77'];
  var ART = {
    1: function (told) {     /* the doorways: a rangoli at every door */
      var h = house(4, 88, 74, '#F6D9A2', '#C4552F', '#2F7F86', told) + house(104, 88, 82, '#F2A9A0', '#B5472A', '#7A4A25', told) + house(204, 88, 76, '#BFE0D2', '#C4552F', '#9A3B4C', told) + house(304, 88, 82, '#F8E6BE', '#B5472A', '#3F6FA8', told);
      [48, 148, 248, 348].forEach(function (x, i) { h += kolam(x, 192, 0.86, [PINKS, BLUES, GOLDS, PINKS][i], i, !told); });
      if (!told) return h + folk(148, 254, 0.86, { top: '#D9487A', low: '#D9487A', drape: '#FFC233', bun: 1, hair: '#6B6470', arm: 'out' }) + G(181, 200, 0.7, E(0, 0, 13, 5, '#8E3C1C') + E(0, -2, 10, 3.4, '#FFC233'));
      return h + kolam(206, 258, 1.55, BLUES, 2) + folk(134, 262, 0.84, { sit: 1, top: '#D9487A', low: '#D9487A', drape: '#FFC233', bun: 1, hair: '#6B6470', arm: 'out' }, 3) +
        folk(282, 258, 0.66, { sit: 1, top: '#2F6FDE', low: '#1F4FA8', skin: '#8D5430' }, 4) + folk(252, 288, 0.66, { sit: 1, top: '#FF9F2E', low: '#C4552F', long: 1, skin: '#B87445' }, 5) + folk(178, 292, 0.66, { sit: 1, top: '#1B9E77', low: '#14715A', skin: '#A9683F' }, 6);
    },
    2: function (told, mini) {     /* the bus at the turning, and its board */
      var h = mini ? E(200, 236, 190, 34, '#8B8794') : R(-1600, 206, 3600, 62, 0, '#8B8794') + S('M-1600 237H2000', '#F4EFE2', 4, 'stroke-dasharray="34 30"');
      h += G(30, 206, 1, P('M-13 0V-26A13 13 0 0 1 13-26V0Z', '#FFFDF8') + P('M-13-26A13 13 0 0 1 13-26Z', '#FFC233'));
      h += R(92, 82, 120, 16, 5, '#7A4A25') + R(100, 66, 34, 22, 5, '#2F6FDE') + R(138, 60, 30, 28, 5, '#C4552F') + R(172, 68, 32, 20, 5, '#1B9E77');
      h += R(70, 92, 262, 122, 20, '#F7B13C') + R(70, 172, 262, 24, 0, '#D9502E') + R(70, 162, 262, 6, 0, '#FFF3D6');
      [86, 132, 178, 224].forEach(function (x) { h += R(x, 108, 38, 42, 8, '#CDEBF5'); });
      h += P('M276 108H314Q322 108 322 116V158H276Z', '#CDEBF5') + R(258, 74, 72, 26, 7, '#7A4A25') + R(262, 78, 64, 18, 4, '#FFFDF8') + E(326, 186, 6, 6, '#FFF3B0');
      if (told) {
        h += '<g class="sg-live" style="--i:.1s">' + ['#E4572E', '#1B9E77', '#2F6FDE'].map(function (c, i) { return R(267 + i * 19, 84, 15, 6, 3, c); }).join('') + '</g>';
        [['#A9683F', INK], ['#8D5430', '#6B6470'], ['#B87445', INK], ['#7A4526', INK]].forEach(function (f, i) { h += '<g class="sg-live" style="--i:' + (0.2 + i * 0.1) + 's"><circle cx="' + (105 + i * 46) + '" cy="134" r="12" fill="' + f[0] + '"/>' + P('M' + (92 + i * 46) + ' 133C' + (92 + i * 46) + ' 117 ' + (118 + i * 46) + ' 117 ' + (118 + i * 46) + ' 133Q' + (105 + i * 46) + ' 124 ' + (92 + i * 46) + ' 133Z', f[1]) + E(101 + i * 46, 135, 1.6, 2, INK) + E(109 + i * 46, 135, 1.6, 2, INK) + S('M' + (102 + i * 46) + ' 140q3 3 6 0', INK, 1.6) + '</g>'; });
        h += '<g class="sg-live" style="--i:.5s">' + garland(80, 104, 242, 26, 9) + '</g>';
      }
      [118, 280].forEach(function (x) { h += '<circle cx="' + x + '" cy="212" r="23" fill="#2B2333"/><circle cx="' + x + '" cy="212" r="9" fill="#CFCBD8"/>'; });
      if (told) h += folk(48, 276, 0.92, { top: '#1B9E77', low: '#EFE6D2', arm: 'up' }, 5) + folk(352, 270, 0.94, { top: '#7A3FC9', low: '#7A3FC9', drape: '#FF8FB1', long: 1, arm: 'out', skin: '#B87445' }, 6) + G(386, 272, 1, R(-13, -26, 26, 26, 6, '#C4552F') + S('M-6-26V-33H6V-26', '#7A4A25', 3.4), 'sg-live', 7) +
        folk(306, 284, 0.62, { top: '#FFC233', low: '#2F6FDE', arm: 'up', skin: '#8D5430' }, 8) + folk(92, 288, 0.9, { top: '#D9487A', low: '#D9487A', drape: '#FFF3D6', bun: 1, hair: '#B9B4C0', arm: 'up' }, 7);
      return h;
    },
    3: function (told) {     /* the shop at the corner, with everything outside it */
      var h = R(82, 50, 236, 120, 4, '#F2C98A') + R(82, 50, 236, 14, 4, '#B5472A') + R(104, 92, 192, 78, 4, '#6B3A1F') + R(104, 132, 192, 38, 0, '#C98A4B') + R(98, 128, 204, 9, 4, '#8E5A2C');
      [120, 146, 172].forEach(function (x, i) { h += R(x, 100, 20, 24, 4, ['#FFC233', '#7FB7D9', '#E88FA8'][i]); });
      for (var i = 0; i < 8; i++) h += P('M' + (74 + i * 31.5) + ' 66h31.5v16a15.75 11 0 0 1-31.5 0Z', i % 2 ? '#FFF6E3' : '#D9402E');
      if (told) h += '<g class="sg-live" style="--i:.2s">' + garland(80, 94, 240, 26, 6) + '</g>' + folk(248, 176, 0.86, { top: '#FFFDF8', low: '#C98A4B', arm: 'up', hair: '#6B6470' }, 2) + R(210, 132, 86, 38, 0, '#C98A4B') + R(206, 128, 96, 9, 4, '#8E5A2C');
      /* what he has put out: pots, sugar, a bucket of water, marigolds, lamps, kites */
      h += G(58, 206, 1, E(0, -12, 21, 16, '#C65B2C') + E(0, -27, 11, 4, '#8E3C1C') + E(0, -40, 15, 12, '#D9703C') + E(0, -51, 8, 3, '#8E3C1C'));
      h += G(110, 214, 1, P('M-22 0C-27-26-17-34-14-37H14C17-34 27-26 22 0Z', '#EDE0C4') + E(0, -36, 14, 5, '#FFFDF8') + S('M-14-31Q0-26 14-31', '#C4A46C', 3));
      h += G(292, 212, 1, P('M-18-32H18L13 0H-13Z', '#7FB7D9') + E(0, -32, 18, 5.4, '#CDEBF5') + S('M-18-32Q0-58 18-32', '#5E7F93', 3));
      h += G(344, 214, 1, P('M-26-14H26Q22 2 0 2-22 2-26-14Z', '#A5713A') + [[-15, -17], [0, -21], [15, -17], [-7, -27], [8, -27]].map(function (p, j) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="8" fill="' + (j % 2 ? '#FFC233' : '#FF9F2E') + '"/>'; }).join(''));
      h += lamp(162, 218, 1, told, 3) + lamp(200, 224, 1, told, 4) + lamp(238, 218, 1, told, 5);
      h += G(46, 118, 1, P('M0-26L20 0 0 26-20 0Z', '#7A3FC9') + S('M0-26V26M-20 0H20', '#FFFDF8', 2.4) + S('M0 26Q8 36 0 46', '#7A3FC9', 3));
      if (!told) return h + G(354, 124, 1, P('M0-24L18 0 0 24-18 0Z', '#1B9E77') + S('M0-24V24M-18 0H18', '#FFFDF8', 2.4)) + folk(200, 176, 0.86, { top: '#FFFDF8', low: '#C98A4B', hair: '#6B6470' }) + R(150, 132, 100, 38, 0, '#C98A4B') + R(150, 128, 100, 9, 4, '#8E5A2C');
      return h + S('M330 244Q372 150 362 60', '#FFFDF8', 1.8) + G(362, 38, 1, P('M0-26L20 0 0 26-20 0Z', '#1B9E77') + S('M0-26V26M-20 0H20', '#FFFDF8', 2.4), 'sg-live', 6) +
        folk(314, 286, 0.92, { top: '#2F6FDE', low: '#EFE6D2', arm: 'up', skin: '#8D5430' }, 5) + folk(110, 288, 0.64, { top: '#E8458C', low: '#7A3FC9', long: 1, arm: 'out' }, 7);
    },
    4: function (told) {     /* the mango tree, where the telling happens */
      var h = P('M176 214C186 170 180 130 160 104L186 112 200 84 214 112 242 100C222 130 214 170 226 214Z', '#7A4A25') +
        E(200, 62, 150, 58, '#2F7A3E') + E(104, 74, 64, 42, '#2F7A3E') + E(300, 74, 62, 42, '#2F7A3E') + E(142, 34, 66, 40, '#3F9A4A') + E(246, 28, 74, 42, '#3F9A4A') + E(196, 62, 60, 30, '#55B257') + E(96, 60, 34, 20, '#55B257') + E(304, 58, 34, 20, '#55B257');
      [[92, 92], [130, 52], [176, 88], [222, 50], [262, 90], [314, 82], [196, 22], [286, 36]].forEach(function (p, i) { h += G(p[0], p[1], 1, S('M0-9V-2', '#2B5E31', 2.4) + P('M0-3C8-3 10 8 2 13-6 12-8 2 0-3Z', told ? '#FFB42E' : '#8FBF5A'), told ? 'sg-live' : '', i % 4); });
      h += E(200, 222, 122, 22, '#B06A3C') + R(78, 208, 244, 14, 0, '#B06A3C') + E(200, 208, 122, 22, '#D98F55');
      if (!told) return h;
      h += '<circle cx="292" cy="140" r="34" fill="#FFD873" opacity=".35" class="sg-live"/>' + G(292, 118, 1, S('M0-14V0', '#4A2F1B', 2.6) + R(-9, 0, 18, 6, 2, '#4A2F1B') + R(-8, 6, 16, 22, 4, '#FFE08A') + R(-9, 28, 18, 5, 2, '#4A2F1B') + P('M0 11C5 17 4 23 0 24-4 23-5 17 0 11Z', '#FF9F2E'), 'sg-live', 0);
      h += folk(200, 214, 0.92, { sit: 1, top: '#FFFDF8', low: '#EFE6D2', hair: '#D9D5DE', arm: 'up' }, 1);
      [[96, 268, '#E4572E', '#B5472A', 0, '#8D5430'], [150, 284, '#2F6FDE', '#1F4FA8', 1, '#A9683F'], [206, 290, '#FFC233', '#C98A1B', 0, '#B87445'], [262, 284, '#D9487A', '#A82F58', 1, '#7A4526'], [314, 268, '#1B9E77', '#14715A', 0, '#A9683F']].forEach(function (f, i) { h += folk(f[0], f[1], 0.72, { sit: 1, back: 1, top: f[2], low: f[3], bun: f[4], skin: f[5] }, 2 + i); });
      return h + [[60, 150], [340, 176], [40, 214], [364, 120], [128, 150]].map(function (p, i) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.6" fill="#FFF1A8" class="sg-live" style="--i:' + (0.8 + i * 0.15) + 's"/>'; }).join('');
    },
    5: function (told) {     /* the courtyard, its lamps waiting */
      var h = house(-6, 84, 66, told ? '#C98A5A' : '#A98A6E', '#7A3320', '#4A2F1B', 0) + house(316, 84, 66, told ? '#C98A5A' : '#A98A6E', '#7A3320', '#4A2F1B', 0) + R(78, 122, 238, 46, 0, '#B8794A') + R(78, 116, 238, 9, 3, '#8E4A2A');
      [116, 166, 216, 266].forEach(function (x) { h += P('M' + x + ' 168V146Q' + (x + 14) + ' 130 ' + (x + 28) + ' 146V168Z', '#6B3A1F'); });
      h += E(200, 232, 196, 62, '#8E5A34') + E(200, 226, 196, 62, '#D9A66B') + E(200, 226, 150, 44, '#E8BC82');
      if (told) h += '<g class="sg-live">' + garland(70, 104, 130, 15, 14) + garland(200, 104, 126, 15, 14) + '</g>';
      h += told ? kolam(200, 226, 2.15, PINKS, 0) : kolam(200, 226, 2.15, PINKS, 0, 1);
      for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2 + 0.26; h += lamp((200 + Math.cos(a) * 118).toFixed(1), (228 + Math.sin(a) * 37).toFixed(1), 0.78, told, 1 + i * 0.4); }
      [[112, 178, '#2F6FDE', 0, '#8D5430'], [156, 172, '#D9487A', 1, '#A9683F'], [200, 170, '#FFFDF8', 0, '#7A4526'], [244, 172, '#1B9E77', 1, '#B87445'], [288, 178, '#FF9F2E', 0, '#A9683F']].forEach(function (f, j) { h += folk(f[0], f[1] + 14, 0.7, { sit: 1, top: f[2], low: f[2] === '#FFFDF8' ? '#EFE6D2' : f[2], bun: f[3], skin: f[4], hair: j === 2 ? '#D9D5DE' : INK, arm: told && j % 2 === 0 ? 'up' : '' }, 3 + j); });
      [[66, 280, '#7A3FC9', 1], [118, 294, '#E4572E', 0], [282, 294, '#2F6FDE', 1], [334, 280, '#D9487A', 0]].forEach(function (f, j) { h += folk(f[0], f[1], 0.8, { sit: 1, back: 1, top: f[2], low: f[2], bun: f[3] }, 5 + j); });
      return h;
    }
  };
  /* the sky, the far fields and the ground behind each place: its own hour of the festival day */
  var SKY = { 1: ['#C6EBF3', '#A9CF6B', '#EBCB8C', '#FFDB7A'], 2: ['#9BDDF2', '#A9CF6B', '#D3E08F', '#FFE79A'], 3: ['#FFE0AE', '#C5CC6B', '#E9BF7C', '#FFB65C'], 4: ['#6A559F', '#55508C', '#5B8A4C', '#FF9A6B'], 5: ['#262C60', '#2E3A63', '#8A6A48', '#FFF1C4'] };
  function frac(x) { x = Math.sin(x) * 43758.5453; return x - Math.floor(x); }
  function backdrop(n, w, h, hy, s) {
    var c = SKY[n], o = R(0, 0, w, h, 0, c[0]), i, r = Math.min(w, h);
    if (n === 4) o += R(0, hy - 74 * s, w, 76 * s, 0, '#F28D67') + R(0, hy - 112 * s, w, 40 * s, 0, '#B26A8C');
    if (n === 5) for (i = 0; i < 26; i++) o += '<circle cx="' + (frac(i * 12.9898 + 4) * w).toFixed(0) + '" cy="' + (frac(i * 78.233 + 9) * hy * 0.86).toFixed(0) + '" r="' + (1.4 + i % 3 * 0.7) + '" fill="#FFF6DC"/>';
    o += '<circle cx="' + (w * (n === 4 ? 0.2 : 0.8)).toFixed(0) + '" cy="' + (n === 4 ? hy - 36 * s : Math.max(60, hy * 0.3)).toFixed(0) + '" r="' + (r * 0.075).toFixed(0) + '" fill="' + c[3] + '"/>';
    if (n < 4) o += [[0.16, 0.2, 1], [0.62, 0.12, 0.8]].map(function (p) { return G((w * p[0]).toFixed(0), (hy * p[1] + 40).toFixed(0), r / 520 * p[2], E(0, 0, 46, 17, '#FFFFFF') + E(-16, -11, 22, 17, '#FFFFFF') + E(16, -14, 26, 20, '#FFFFFF')); }).join('');
    for (i = -1; i < w / (170 * s) + 1; i++) o += E(((i + 0.5) * 170 * s).toFixed(0), (hy + 14 * s).toFixed(0), 120 * s, (30 + (i * 37 % 3 + 3) % 3 * 9) * s, c[1]);
    o += R(0, hy - 1, w, h - hy + 1, 0, c[2]);
    for (i = 0; i < w / (120 * s) + 1; i++) { var tx = (i * 120 + (i % 2) * 34) * s; if (Math.abs(tx - w / 2) > 205 * s) o += tree(tx.toFixed(0), (hy + (6 + i * 7 % 22) * s).toFixed(0), s * (0.9 + i % 3 * 0.18), n > 3 ? ['#2F5F45', '#3A7050'] : null); }
    return o;
  }
  /* the mist: flat grey cloud with a curl in it; an impersonal thing, and nothing in it looks back */
  function puff(x, y, s, k, cls) {
    return '<g transform="translate(' + (+x).toFixed(0) + ' ' + (+y).toFixed(0) + ') scale(' + (+s).toFixed(3) + ')"><g class="sg-puff' + (cls || '') + '" data-k="' + k + '" style="animation-delay:-' + (k * 1.7).toFixed(1) + 's">' +
      '<path d="M-92 26C-112 22-112-8-86-12-84-38-48-46-32-30-20-56 30-54 40-28 62-40 92-24 88 0 108 4 106 28 88 28Z" fill="var(--sg-m' + (k % 2 + 1) + ')"/>' +
      '<path d="M-58 8C-58-10-32-12-30 2-29 12-44 13-44 4M8 10C6-14 44-16 46 4 47 18 26 20 26 6" fill="none" stroke="var(--sg-m3)" stroke-width="5" stroke-linecap="round"/></g></g>';
  }

  /* --------------------------------------------------------------- THE MAP
     The map is the page. A path winds through Amwa from place to place; the whole village is drawn
     twice, grey underneath and in colour on top, and the colour shows only through round holes: one
     round every place that is remembered, and a small one that goes with Gattu wherever he walks. */
  var lift = null;          /* the chapter just restored: its colour comes back on the map */
  var LABEL = { 1: 'The doorways', 2: 'The bus', 3: 'The shop', 4: 'The mango tree', 5: 'The courtyard' };
  function labelOf(c) { return LABEL[c.n] || c.title; }
  function clamp(a, x, b) { return Math.max(a, Math.min(b, x)); }

  function geometry(w, h, n) {
    var tall = h > w * 0.95, g = { w: w, h: h, tall: tall, at: [], s: 0 }, i, cols, top;
    if (tall) {
      /* two columns, up the screen; the scale is what the tighter of the two directions leaves */
      top = 56; g.s = clamp(0.3, Math.min((w * 0.5) / 400, (h - top - 40) / (n / 2 + 0.62) / 262), 1.05);
      var pic = 262 * g.s, first = h - 38 - 38 * g.s, last = Math.min(first - 40, top + pic);
      cols = [0.265, 0.735];
      for (i = 0; i < n; i++) g.at.push({ x: w * cols[i % 2], y: first - (first - last) * i / Math.max(1, n - 1) });
    } else {
      g.s = clamp(0.24, Math.min((w * 0.94) / (n * 0.86) / 400 * 1.18, (h - 60) * 0.6 / 252), 1.1);
      var low = h - 42 - 38 * g.s, high = Math.max(262 * g.s + 8, h * 0.52), m = 212 * g.s + 6;
      for (i = 0; i < n; i++) g.at.push({ x: m + (w - 2 * m) * i / Math.max(1, n - 1), y: i % 2 ? high : low });
    }
    /* the path: in from the edge, through every place, along the ground */
    var d, p0 = g.at[0];
    if (tall) {
      d = 'M' + f(w * 0.62) + ' ' + f(h + 30) + 'Q' + f(w * 0.56) + ' ' + f(p0.y + 14) + ' ' + f(p0.x) + ' ' + f(p0.y + 2);
      for (i = 1; i < n; i++) { var a = g.at[i - 1], b = g.at[i], side = i % 2 ? 1 : -1; d += 'C' + f(a.x + side * w * 0.3) + ' ' + f(a.y + 6) + ' ' + f(b.x - side * w * 0.3) + ' ' + f(b.y + 8) + ' ' + f(b.x) + ' ' + f(b.y + 2); }
    } else {
      d = 'M-30 ' + f(p0.y + 6) + 'L' + f(p0.x) + ' ' + f(p0.y + 2);
      for (i = 1; i < n; i++) { var a1 = g.at[i - 1], b1 = g.at[i], q = (b1.x - a1.x) * 0.52; d += 'C' + f(a1.x + q) + ' ' + f(a1.y + 2) + ' ' + f(b1.x - q) + ' ' + f(b1.y + 2) + ' ' + f(b1.x) + ' ' + f(b1.y + 2); }
    }
    g.d = d; g.tw = clamp(16, 44 * g.s, 40);
    return g;
  }
  function f(x) { return (+x).toFixed(1); }
  /* the village the places sit in: fields, a river going off north-west, the well with a chip out of its
     rim, the grove. told: which places are drawn alive */
  function village(g, told, id) {
    var w = g.w, h = g.h, o = R(0, 0, w, h, 0, '#C9DB7E'), i, k, seed = 11;
    var rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    o += P('M0 ' + f(h * 0.2) + 'C' + f(w * 0.3) + ' ' + f(h * 0.12) + ' ' + f(w * 0.6) + ' ' + f(h * 0.3) + ' ' + w + ' ' + f(h * 0.2) + 'V' + h + 'H0Z', '#DCD98A') + P('M0 ' + f(h * 0.62) + 'C' + f(w * 0.36) + ' ' + f(h * 0.5) + ' ' + f(w * 0.62) + ' ' + f(h * 0.74) + ' ' + w + ' ' + f(h * 0.58) + 'V' + h + 'H0Z', '#EBD595');
    /* ploughed fields */
    for (i = 0; i < 9; i++) {
      var fx = rnd() * w, fy = rnd() * h, fw = (70 + rnd() * 70) * (0.6 + g.s), fh = fw * 0.42, c = ['#B7CF62', '#E0C46E', '#A5C65C'][i % 3], ln = '';
      for (k = 1; k < 5; k++) ln += S('M' + f(-fw / 2 + 10) + ' ' + f(-fh / 2 + fh * k / 5) + 'H' + f(fw / 2 - 10), 'rgba(70,90,30,.2)', 2.4);
      o += '<g transform="translate(' + f(fx) + ' ' + f(fy) + ') rotate(' + f(rnd() * 24 - 12) + ')">' + R(f(-fw / 2), f(-fh / 2), f(fw), f(fh), 14, c) + ln + '</g>';
    }
    o += S('M' + f(-30) + ' ' + f(h * 0.02) + 'C' + f(w * 0.12) + ' ' + f(h * 0.1) + ' ' + f(w * 0.1) + ' ' + f(g.tall ? h * 0.2 : h * 0.3) + ' ' + f(-30) + ' ' + f(g.tall ? h * 0.3 : h * 0.52), '#7CC7E6', f(26 + 26 * g.s)) + S('M' + f(-30) + ' ' + f(h * 0.02) + 'C' + f(w * 0.12) + ' ' + f(h * 0.1) + ' ' + f(w * 0.1) + ' ' + f(g.tall ? h * 0.2 : h * 0.3) + ' ' + f(-30) + ' ' + f(g.tall ? h * 0.3 : h * 0.52), '#A8DDF1', f(8 + 6 * g.s));
    o += S(g.d, '#C79B5C', f(g.tw + 8)) + S(g.d, '#F4DFB0', f(g.tw)) + S(g.d, '#D9B676', 3, 'stroke-dasharray="1 15"');
    /* trees where nothing else is */
    for (i = 0; i < 60; i++) {
      var tx = rnd() * w, ty = rnd() * (h - 20) + 20, ok = true;
      for (k = 0; k < g.at.length; k++) if (Math.abs(tx - g.at[k].x) < 205 * g.s && ty > g.at[k].y - 250 * g.s && ty < g.at[k].y + 66) ok = false;
      for (k = 0; k < g.pts.length; k++) if (Math.abs(tx - g.pts[k].x) < g.tw + 14 && ty > g.pts[k].y - g.tw && ty < g.pts[k].y + 60 * g.s + g.tw) ok = false;
      if (ok) o += tree(f(tx), f(ty), f(0.5 + g.s * 0.55 + rnd() * 0.2), i % 3 ? null : ['#3F8A46', '#55A851']);
    }
    var wx = g.tall ? w * 0.5 : w * 0.5, wy = g.tall ? (g.at[1].y + g.at[2].y) / 2 + 8 : h * 0.2;
    if (g.tall || h > 420) o += G(f(wx), f(wy), f(0.5 + g.s * 0.7), E(0, 8, 32, 14, '#8D8478') + R(-32, -6, 64, 14, 0, '#8D8478') + E(0, -6, 32, 14, '#B9B0A2') + E(0, -6, 22, 9, '#4B5E73') + P('M18-15L31-9 22-2Z', '#4B5E73') + S('M-26-8V-46M26-8V-46M-34-44H34', '#7A4A25', 5) + S('M0-44V-18', '#7A4A25', 2));
    for (i = 0; i < g.at.length; i++) {
      var p = g.at[i], n = i + 1, t = told(n);
      o += '<g data-pl="' + n + '" data-told="' + (t ? 1 : 0) + '">' + E(f(p.x), f(p.y - 58 * g.s), f(208 * g.s), f(66 * g.s), n === 2 ? 'none' : '#EAD29A') +
        '<g transform="translate(' + f(p.x - 200 * g.s) + ' ' + f(p.y - 262 * g.s) + ') scale(' + g.s.toFixed(3) + ')">' + (ART[n] ? ART[n](t, true) : '') + '</g></g>';
    }
    return o;
  }

  /* one map, drawn into any stage: #/saga, and the Play card */
  function drawMap(host, ST) {
    var cs = chapters(), a = act(), up = lift, walkTo, dead = false, raf = 0, still = calm() || reduced(), uid = 'sgk' + (++seq);
    lift = null;
    var nx = nextChapter(), done = cs.filter(function (c) { return restored(c.n); }).length;
    host.innerHTML = '<div class="sg-map" data-done="' + done + '"><h1 class="sg-sr">Gattu aur Vismriti: ' + esc(a ? a.title : 'the saga') + '</h1><div class="sg-lay"></div><div class="sg-pins"></div>' +
      '<div class="sg-gattu" aria-hidden="true"><img class="sg-mi" src="art/mithu.webp" alt=""><img class="sg-ga" src="art/gattu.webp" alt=""></div>' + note() + foot() + '</div>';
    var map = host.firstChild, lay = map.querySelector('.sg-lay'), pinBox = map.querySelector('.sg-pins'), who = map.querySelector('.sg-gattu'), g = null, path = null, L = [], pos = 0;
    ST.title(a ? a.title : 'The saga');
    ST.progress(done, cs.length, done + ' of ' + cs.length + ' places remembered');

    function foot() {
      if (nx) return '<div class="sg-foot"><a class="btn big sg-go" href="#/saga/' + nx.n + '"><span>' + (rec().thin[nx.n] ? 'One more telling: ' : 'Next: ') + esc(labelOf(nx).replace(/^The/, 'the')) + '</span>' + W.IND_STAGE.icon.more + '</a></div>';
      return '<div class="sg-foot' + (up && !still ? ' late' : '') + '"><div class="sg-whole"><img src="art/gattu_happy.webp" alt=""><b>Amwa remembers.</b><p>' + esc(a && a.recovers || '') + '</p></div></div>';
    }
    function lit(n) { return restored(n) && n !== up; }
    function rOf(n) { return Math.max(112, 250 * g.s); }
    function paint() {
      if (dead) return;
      var w = map.clientWidth, h = map.clientHeight, fh = map.querySelector('.sg-foot').offsetHeight || 0;
      if (!w || !h) return;
      g = geometry(w, h - fh, cs.length);
      var box = 'viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true"';
      /* measured on a path that is never drawn */
      lay.innerHTML = '<svg ' + box + '><path d="' + g.d + '" fill="none"/></svg>';
      path = lay.querySelector('path');
      var T = path.getTotalLength(), k, s;
      g.pts = []; for (k = 0; k <= 60; k++) { s = path.getPointAtLength(T * k / 60); g.pts.push({ x: s.x, y: s.y, l: T * k / 60 }); }
      L = g.at.map(function (p) { var best = 0, bd = 1e9; for (var j = 0; j <= 400; j++) { var q = path.getPointAtLength(T * j / 400), dd = (q.x - p.x) * (q.x - p.x) + (q.y - p.y - 2) * (q.y - p.y - 2); if (dd < bd) { bd = dd; best = T * j / 400; } } return best; });
      var over = R(0, 0, w, h, 0, '#C9DB7E');
      var holes = cs.map(function (c) { return lit(c.n) || (c.n === up && still) ? '<circle data-hole="' + c.n + '" cx="' + f(g.at[c.n - 1].x) + '" cy="' + f(g.at[c.n - 1].y - 92 * g.s) + '" r="' + f(rOf(c.n)) + '"/>' : c.n === up ? '<circle data-hole="' + c.n + '" cx="' + f(g.at[c.n - 1].x) + '" cy="' + f(g.at[c.n - 1].y - 92 * g.s) + '" r="0"/>' : ''; }).join('');
      if (!nx && !up) holes += '<circle cx="' + f(w / 2) + '" cy="' + f(h / 2) + '" r="' + f(w + h) + '"/>';
      var fog = '';
      cs.forEach(function (c) {
        if (lit(c.n)) return;
        var p = g.at[c.n - 1], th = Math.min(THIN_MAX, rec().thin[c.n] || 0), y = p.y - 118 * g.s, q = [[-128, 46, 0.74], [128, 34, 0.8], [36, -74, 0.7], [-96, -48, 0.6], [30, 84, 0.66]].slice(0, 5 - th);
        fog += '<g class="sg-fog t' + th + (c.n === up && still ? ' gone' : '') + '" data-fog="' + c.n + '">' + q.map(function (m, j) { return puff(p.x + m[0] * g.s * 1.1, y + m[1] * g.s, m[2] * g.s * 1.25, j); }).join('') + '</g>';
      });
      lay.innerHTML = '<svg class="sg-grey" ' + box + '>' + over + village({ w: w, h: h, tall: g.tall, at: g.at, s: g.s, d: g.d, tw: g.tw, pts: g.pts }, function () { return false; }) + '<path class="sg-p" d="' + g.d + '" fill="none"/></svg>' +
        '<svg class="sg-colour" ' + box + '><defs><clipPath id="' + uid + '">' + holes + '<circle data-hole="g" r="0"/></clipPath></defs><g clip-path="url(#' + uid + ')">' + over +
          village({ w: w, h: h, tall: g.tall, at: g.at, s: g.s, d: g.d, tw: g.tw, pts: g.pts }, function (n) { return restored(n); }) + '</g></svg>' +
        '<svg class="sg-mist" ' + box + '>' + fog + '</svg>';
      path = lay.querySelector('.sg-p');
      pins(w);
      g.gs = clamp(56, 172 * g.s, 124); who.style.width = who.style.height = f(g.gs) + 'px';
      stand(walkTo != null ? walkTo : rest(up || (nx ? nx.n : cs.length)));
      who.hidden = !nx && !up;
    }
    /* he waits in front of the place that comes next, his feet on the path (once all are told he sits by the words) */
    function rest(n) { return L[n - 1]; }
    function stand(l) {
      pos = l;
      var p = path.getPointAtLength(l), c = lay.querySelector('[data-hole="g"]');
      who.style.transform = 'translate(' + f(clamp(2, p.x - g.gs / 2, map.clientWidth - g.gs - 2)) + 'px,' + f(p.y + 32 * g.s - g.gs * 0.96) + 'px)';
      if (c) { c.setAttribute('cx', f(p.x)); c.setAttribute('cy', f(p.y - g.gs * 0.36)); c.setAttribute('r', f(g.gs * 1.12)); }
    }
    function tween(ms, step, end) {
      var t0 = 0;
      raf = requestAnimationFrame(function go(t) { if (dead) return; if (!t0) t0 = t; var p = Math.min(1, (t - t0) / ms); step(p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2, p); if (p < 1) raf = requestAnimationFrame(go); else if (end) end(); });
    }
    function pins(w) {
      pinBox.innerHTML = cs.map(function (c) {
        var p = g.at[c.n - 1], d = restored(c.n), open = unlocked(c), now = nx && nx.n === c.n && !up;
        var bw = Math.max(120, 330 * g.s), bh = Math.max(96, 236 * g.s), x = clamp(4, p.x - bw / 2, w - bw - 4);
        var at = ' style="left:' + f(x) + 'px;top:' + f(p.y - bh + 34 * g.s + 36) + 'px;width:' + f(bw) + 'px;height:' + f(bh) + 'px"', aria = 'Chapter ' + c.n + ': ' + c.title + (d ? ', remembered' : open ? ', still in the mist' : ', opens after chapter ' + (c.n - 1));
        var inner = '<span class="sg-pinlab"><i class="sg-dot">' + (d ? W.IND_STAGE.icon.tick : open ? c.n : icon('lock', 14) || '·') + '</i>' + esc(labelOf(c)) + '</span>';
        return open ? '<a class="sg-pin' + (d ? ' done' : '') + (now ? ' now' : '') + '" data-n="' + c.n + '" href="#/saga/' + c.n + '"' + at + ' aria-label="' + esc(aria) + '">' + inner + '</a>'
          : '<button type="button" class="sg-pin locked" data-sg="locked" data-n="' + c.n + '"' + at + ' aria-label="' + esc(aria) + '">' + inner + '</button>';
      }).join('');
    }
    /* the colour coming back, and then the walk to the next place */
    function story() {
      if (!up) return;
      var hole = lay.querySelector('[data-hole="' + up + '"]'), fog = lay.querySelector('[data-fog="' + up + '"]'), n = up;
      if (still) { up = null; paint(); return; }
      setTimeout(function () {
        if (dead) return;
        if (fog) fog.setAttribute('class', 'sg-fog gone');
        tween(nx ? 1100 : 2000, function (e) { hole.setAttribute('r', f((nx ? rOf(n) : map.clientWidth + map.clientHeight) * e)); }, function () {
          var from = pos; up = null;
          if (!nx) { pins(map.clientWidth); who.hidden = true; map.querySelector('.sg-foot').classList.remove('late'); return; }
          var to = rest(nx.n);
          tween(clamp(900, Math.abs(to - from) * 5, 2400), function (e, p) { stand(from + (to - from) * e); who.firstChild.style.transform = who.lastChild.style.transform = 'translateY(' + f(-Math.abs(Math.sin(p * Math.PI * 5)) * 7) + 'px)'; }, function () { walkTo = null; pins(map.clientWidth); });
        });
      }, 450);
    }
    var click = function (e) {
      var el = e.target.closest && e.target.closest('[data-sg="locked"]');
      if (!el) return;
      e.preventDefault();
      var b = chap(+el.getAttribute('data-n') - 1);
      if (H.toast) H.toast('Still in the mist. It opens once ' + labelOf(b).replace(/^The/, 'the') + ' is remembered.');
    };
    /* the arrows go from place to place, Enter opens one */
    var key = function (e) {
      if (!map.isConnected || e.metaKey || e.ctrlKey || e.altKey) return;
      var s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!s) return;
      var all = pinBox.querySelectorAll('.sg-pin'), at = Array.prototype.indexOf.call(all, D.activeElement);
      e.preventDefault();
      all[at < 0 ? (nx ? nx.n - 1 : 0) : clamp(0, at + s, all.length - 1)].focus({ preventScroll: true });
    };
    map.addEventListener('click', click); D.addEventListener('keydown', key);
    var size = '';
    ST.onRoom(function () {
      var r = ST.room(), z = r.h + '|' + host.clientWidth;
      map.style.height = (r.h + 14) + 'px';
      if (z !== size) { size = z; paint(); }
    });
    story();
    return function () { dead = true; cancelAnimationFrame(raf); D.removeEventListener('keydown', key); };
  }

  /* --------------------------------------------------------------- A CHAPTER (#/saga/<n>)
     home (a place already remembered) · scene · ready · play · result · after (its last lines) */
  var run = null;           /* { n, phase, i, rights, asked, reports, ids, items, paidN, coins, out } */
  function freshRun(n) { return { n: n, phase: restored(n) ? 'home' : 'scene', i: 0, rights: 0, asked: 0, reports: 0, ids: {}, items: [], paidN: 0, coins: 0, out: null }; }

  /* the scene a line or two at a time: a beat is cut only between sentences */
  function lines(beats) {
    var out = [];
    (beats || []).forEach(function (b, k) {
      var who = b[0], t = String(b[1] || '');
      if (who === 'vismriti') { out.push({ who: who, k: k, bits: t.split('…').map(function (s) { return s.trim(); }).filter(Boolean) }); return; }
      var cur = '', first = true, put = function () { if (cur) { out.push({ who: who, k: k, t: cur, first: first }); first = false; cur = ''; } };
      t.replace(/([.!?…]["”’]?)\s+/g, '$1\u0001').split('\u0001').forEach(function (s) {
        if (cur && (cur + ' ' + s).length > 92) put();
        cur = cur ? cur + ' ' + s : s;
      });
      put();
    });
    return out;
  }
  function beatsNow(c) { var s = scriptOf(c); return lines(run.phase === 'after' ? s.win : s.intro); }

  /* ---------------- the picture: grey underneath, in colour on top, the mist over both */
  var pic = null, FIT = { 1: 1.14, 2: 1.12, 3: 1.08, 4: 1.14, 5: 1.08 };           /* how much of a phone's width each place takes */
  function paintPic(c, told, alive) {
    var st = D.querySelector('#sg-root .sg-stage'), box = st && st.querySelector('.sg-pic');
    if (!box) return;
    var w = st.clientWidth, h = st.clientHeight, n = c.n;
    if (!w || !h) return;
    /* the place stands in the room above the words; the room is reserved, so it never jumps between lines */
    /* a phone on its side has the words on the right and the place on the left */
    var side = h < 480 && w > h, keep = side ? 0 : Math.min(h * 0.46, w < 700 ? 262 : 284), free = h - keep, mid = side ? w * 0.22 : w / 2;
    var s = Math.min(side ? w * 0.42 / 400 : w * (w < 700 ? FIT[n] || 1.12 : w < 1000 ? 0.94 : 0.62) / 400, (free - 12) / (w < 700 ? 268 : 296), 2.2), ox = mid - 200 * s, oy = Math.max(side ? 4 : w < 700 ? 54 : 10, (free - 296 * s) * (side ? 0.8 : 0.5));
    var art = function (t) { return backdrop(n, w, h, oy + 150 * s, s) + '<g transform="translate(' + f(ox) + ' ' + f(oy) + ') scale(' + s.toFixed(3) + ')">' + (ART[n] ? ART[n](t) : '') + '</g>'; };
    var vb = 'viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true"', th = Math.min(THIN_MAX, rec().thin[n] || 0), cx = mid, cy = oy + 150 * s, q = [];
    [[-0.47, 0.3, 1.1], [0.46, 0.2, 1.15], [0.2, -0.5, 0.95], [-0.36, -0.36, 0.95], [0.3, 0.52, 0.95], [-0.08, 0.6, 0.8]].slice(0, 6 - th).forEach(function (m, j) {
      q.push(puff(cx + m[0] * Math.max(w * 0.86, 400 * s), cy + m[1] * 260 * s, m[2] * s, j, m[0] < 0 ? ' l' : ' r')); });
    box.innerHTML = '<svg class="sg-grey" ' + vb + '>' + art(false) + '</svg>' +
      (told ? '<svg class="sg-colour' + (alive ? ' alive' : '') + '" ' + vb + '>' + art(true) + '</svg>' : '') +
      (told && !alive ? '' : '<svg class="sg-mist" ' + vb + '><g class="sg-fog t' + th + '" data-fog="' + n + '">' + q.join('') + '</g></svg>');
    box.setAttribute('data-told', told ? '1' : '0');
    pic = { box: box, told: told, cx: cx, cy: cy, r: Math.ceil(Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy))) + 4 };
  }
  /* the before and after of a place: the colour comes back from the middle outwards, the mist goes, and
     its people arrive. Under calm or reduced motion it is simply so */
  function reveal(c) {
    var still = calm() || reduced(), st = D.querySelector('#sg-root .sg-stage');
    paintPic(c, true, !still);
    if (still || !pic) { if (st) st.setAttribute('data-lit', '1'); return; }
    var col = pic.box.querySelector('.sg-colour'), fog = pic.box.querySelector('.sg-fog'), at = ' at ' + f(pic.cx) + 'px ' + f(pic.cy) + 'px)', R0 = pic.r, r = run;
    var clip = function (px) { col.style.webkitClipPath = col.style.clipPath = 'circle(' + px + 'px' + at; };
    clip(0); st.classList.add('sg-hush');
    void col.getBoundingClientRect();
    setTimeout(function () { if (run !== r || !col.isConnected) return; col.classList.add('grow'); clip(R0); fog.setAttribute('class', 'sg-fog gone'); }, 380);
    setTimeout(function () { if (st.isConnected) st.classList.remove('sg-hush'); }, 1700);
    setTimeout(function () { if (!col.isConnected) return; st.setAttribute('data-lit', '1'); col.style.webkitClipPath = col.style.clipPath = ''; var m = pic && pic.box.querySelector('.sg-mist'); if (m) m.remove(); }, 2700);
  }

  /* ---------------- the words under it */
  var FACE = { gattu: { scene: 'art/gattu.webp', after: 'art/gattu_happy.webp', lose: 'art/gattu_think.webp', ready: 'art/gattu.webp', home: 'art/gattu_happy.webp' }, mithu: 'art/mithu.webp' };
  function face(who, mood) { return '<img class="sg-face" src="' + (who === 'mithu' ? FACE.mithu : FACE.gattu[mood] || FACE.gattu.scene) + '" alt="" draggable="false">'; }
  function lvlName() { var g = gameById('saga'), l = g && g.levels; return rec().lvl + (l ? ' · ' + l[rec().lvl - 1] : ''); }
  function talk(c) {
    var R1 = run, L, x, I = W.IND_STAGE.icon;
    if (R1.phase === 'scene' || R1.phase === 'after') {
      L = beatsNow(c); x = L[Math.min(R1.i, L.length - 1)] || { who: 'gattu', t: '' };
      var last = R1.i >= L.length - 1, fog = x.who === 'vismriti';
      var words = fog ? '<p class="sg-line sg-fade">' + x.bits.map(function (s, j) { return '<span class="f' + Math.min(3, j) + '">' + esc(s) + '…</span>'; }).join(' ') + '</p>' : '<p class="sg-line">' + esc(x.t) + '</p>';
      return '<div class="sg-talk who-' + esc(x.who) + (fog ? ' fog' : '') + '" data-who="' + esc(x.who) + '">' + (fog ? '' : face(x.who, R1.phase)) + '<div class="sg-card" aria-live="polite">' +
        '<b class="sg-who">' + (fog ? 'In the mist' : x.who === 'mithu' ? 'Mithu' : 'Gattu') + '</b>' + words +
        '<div class="sg-act"><button type="button" class="gx-ib" data-sg="prev" aria-label="Back a line"' + (R1.i ? '' : ' hidden') + '>' + icon('back', 22) + '</button>' +
        (R1.phase === 'scene' && !last ? '<button type="button" class="btn ghost sg-skip" data-sg="ready">Skip</button>' : '') +
        (last ? (R1.phase === 'after' ? '<button type="button" class="btn sg-primary" data-act="go" data-v="saga">Back to the village</button>' : '<button type="button" class="btn sg-primary" data-sg="ready">Your turn</button>')
              : '<button type="button" class="btn sg-primary" data-sg="next">Go on</button>') + '</div></div></div>';
    }
    if (R1.phase === 'home') return '<div class="sg-talk who-gattu">' + face('gattu', 'home') + '<div class="sg-card"><h2 class="sg-big">Remembered.</h2><p class="sg-sub">' + esc(c.skill || '') + '</p>' +
      '<div class="sg-act"><button type="button" class="btn ghost" data-sg="scene">Hear the story</button><button type="button" class="btn sg-primary" data-sg="ready">Play again</button></div></div></div>';
    if (R1.phase === 'ready') {
      var g = engineOf(c);
      return '<div class="sg-talk who-gattu">' + face('gattu', 'ready') + '<div class="sg-card"><h2 class="sg-big">' + (rec().thin[c.n] ? 'One more telling?' : 'Your turn.') + '</h2>' +
        (g ? '<p class="sg-sub">' + esc(c.skill || '') + ' ' + (restored(c.n) ? '' : 'Half right first time brings the colour back.') + '</p>' +
             '<div class="sg-act"><button type="button" class="btn ghost sg-lv" data-sg="lvl" aria-haspopup="dialog" aria-label="How hard: level ' + esc(lvlName()) + '. Change it">' + esc(lvlName()) + I.more + '</button><button type="button" class="btn sg-primary" data-sg="begin">Play</button></div>'
           : '<p class="sg-sub">This chapter’s game has not arrived on this device yet. It will be here after the next update.</p>') + '</div></div>';
    }
    /* the result: restored, or one more telling */
    var o = R1.out || {}, won = !!o.restored, held = !won && restored(c.n), lose = lines(scriptOf(c).lose).filter(function (y) { return y.who === 'gattu'; })[0], doors = {}, met = R1.items.filter(function (y) { return !y.first && !doors[y.label] && (doors[y.label] = 1); }).slice(0, 2);
    if (met[1] && W.innerWidth < 560 && (met[0].label + met[1].label).length > 16) met.length = 1;   /* one whole name rather than two cut ones */
    return '<div class="sg-talk sg-result ' + (won ? 'won' : 'again') + ' who-gattu" role="status">' + face('gattu', won ? 'after' : 'lose') + '<div class="sg-card">' +
      '<h2 class="sg-big">' + (won ? 'The colour comes back.' : held ? 'It is still remembered.' : 'The mist thins a little.') + '</h2>' +
      (o.src === 'none' ? '<p class="sg-sub">This round could not tell the story what you got right, so the mist stays where it is. It will be able to soon.</p>'
        : '<p class="sg-tally"><b>' + o.rights + ' of ' + o.asked + '</b> <span>right<br>first time' + (o.asked < MIN_ASKED ? ', too few to tell' : '') + '</span>' + (o.coins ? '<span class="gx-pay">' + I.coin + '+' + o.coins + '<i> coins</i></span>' : '') + '</p>') +
      (won || !lose || o.src === 'none' ? '' : '<p class="sg-sub">' + esc(lose.t) + '</p>') +
      (met.length ? '<div class="gx-met sg-met"><h3>Look again</h3><ul>' + met.map(function (y) { var t = y.lang ? '<span lang="' + esc(y.lang) + '">' + esc(y.label) + '</span>' : '<span>' + esc(y.label) + '</span>'; return '<li>' + (y.door ? '<a href="' + esc(y.door) + '">' + t + I.more + '</a>' : '<span>' + t + '</span>') + '</li>'; }).join('') + '</ul></div>' : '') +
      (o.dropped ? '<p class="sg-sub">Next time: level ' + esc(lvlName()) + '.</p>' : '') +
      '<div class="sg-act">' + (won ? (o.offer ? '<button type="button" class="btn ghost sg-up" data-sg="up">Level ' + (o.level + 1) + ' next</button>' : '') + '<button type="button" class="btn sg-primary" data-sg="after">Go on</button>'
        : '<button type="button" class="btn ghost" data-act="go" data-v="saga">The map</button><button type="button" class="btn sg-primary" data-sg="again">One more telling</button>') + '</div></div></div>';
  }

  /* ---------------- read to me: a clip when one has been recorded, else this device's own voice */
  var clip = null;
  function hush() { if (clip) { try { clip.pause(); } catch (e) {} clip = null; } try { if (W.speechSynthesis) W.speechSynthesis.cancel(); } catch (e) {} }
  function canRead() { return !!(W.speechSynthesis && W.SpeechSynthesisUtterance); }
  function read(c) {
    hush();
    if (!rec().read || muted() || !run || (run.phase !== 'scene' && run.phase !== 'after')) return;
    var L = beatsNow(c), x = L[run.i], k = x && 'saga-' + c.script + '-' + (run.phase === 'after' ? 'win' : 'intro') + '-' + x.k;
    if (!x) return;
    if (W.IND_VOICE && W.IND_VOICE.indexOf(k) >= 0) { if (x.first || x.bits) try { clip = new W.Audio('voice/' + k + '.mp3'); clip.play().catch(function () {}); } catch (e) {} return; }
    if (!canRead()) return;
    try { var u = new W.SpeechSynthesisUtterance(x.bits ? x.bits.join(' … ') : x.t); u.lang = 'en-IN'; u.rate = x.bits ? 0.72 : 0.94; u.pitch = x.who === 'mithu' ? 1.25 : 1; W.speechSynthesis.speak(u); } catch (e) {}
  }

  /* --------------------------------------------------------------- the round */
  var td = null, ST = null;
  function stopRound() {
    var t = td; td = null;
    if (typeof t === 'function') { try { t(); } catch (e) {} }
    else if (t && t.destroy) { try { t.destroy(); } catch (e) {} }
  }
  function root() {
    var r = D.getElementById('sg-root');
    return r && run && r.getAttribute('data-n') === String(run.n) ? r : null;
  }
  function frameEl() { var r = D.getElementById('sg-root'); return r && r.querySelector('.gframe'); }
  function onAnswer(r) {
    var R1 = run, fr = frameEl();
    if (!R1 || R1.phase !== 'play' || !r) return;
    var g = R1.game || {}, id = (g.id || 'g') + ':' + (r.id != null ? String(r.id) : '#' + R1.asked);
    if (R1.ids[id]) return;              /* one report per item: a retry after a miss never counts */
    R1.ids[id] = 1; R1.reports++; R1.asked++;
    var ok = !!r.right && r.firstTry !== false;
    if (ok) R1.rights++;
    if (r.label) R1.items.push({ label: r.label, lang: r.lang, door: r.door, first: ok });
    sfx(ok ? 'right' : 'wrong');
    /* the stage answers as it does for every game */
    if (fr) {
      fr.classList.remove('gf-yes', 'gf-no'); void fr.offsetWidth; fr.classList.add(ok ? 'gf-yes' : 'gf-no');
      setTimeout(function () { fr.classList.remove('gf-yes', 'gf-no'); }, 650);
      if (ST && !calm() && !reduced()) ST.mood(ok ? 'cheer' : 'oops');
      var rc = fr.querySelector('.gf-rights');
      if (!rc && R1.rights) { fr.querySelector('.gx-snd').insertAdjacentHTML('beforebegin', '<span class="gf-rights" aria-live="polite"></span>'); rc = fr.querySelector('.gf-rights'); }
      if (rc) rc.innerHTML = W.IND_STAGE.icon.tick + R1.rights + '<span> right first time</span>';
    }
    /* PAY: answer 1 per first-try right, ≤ 10 a round, once per item a day — the one wallet */
    if (ok && R1.paidN < PAY_CAP) {
      var s = rec();
      if (!s.pd.ids[id]) {
        s.pd.ids[id] = 1; H.save();
        var got = H.earn('answer', 'the saga') || 0;
        if (got) { R1.paidN++; R1.coins += got; }
      }
    }
  }
  function onDone(c, res) {
    var R1 = run;
    if (!R1 || R1.phase !== 'play' || R1.n !== c.n) return;
    res = res || {};
    var rights, asked, src;
    if (R1.reports) { rights = R1.rights; asked = R1.asked; src = 'answers'; }
    else if (typeof res.asked === 'number' && res.asked > 0) {
      asked = Math.round(res.asked);
      /* firstTryRight is the count; a score is read as one only when it can be a count of those
         items — 600 "points" over 6 items is points, and points are not first-try rights */
      var cnt = typeof res.firstTryRight === 'number' ? res.firstTryRight : res.score;
      if (typeof cnt === 'number' && cnt >= 0 && cnt <= asked && cnt === Math.round(cnt)) { rights = cnt; src = 'done'; }
      else { rights = 0; asked = 0; src = 'none'; }
    } else { rights = 0; asked = 0; src = 'none'; }
    rights = Math.max(0, Math.min(Math.round(rights), asked));
    var s = rec(), lvl = s.lvl, pct = asked ? rights / asked : 0;
    var won = src !== 'none' && asked >= MIN_ASKED && pct >= RESTORE;
    var o = { restored: won, rights: rights, asked: asked, src: src, level: lvl, coins: R1.coins, stop: 0, offer: false, dropped: false };
    if (won) {
      /* only a place that was still grey has a colour to bring back on the map */
      if (!s.done[c.n]) { s.done[c.n] = today(); lift = c.n; }
      s.thin[c.n] = 0;
      /* stop 5, once per chapter per child */
      if (!s.paid[c.n]) { s.paid[c.n] = 1; H.save(); var st5 = H.earn('stop', 'chapter ' + c.n + ' remembered') || 0; o.stop = st5; o.coins += st5; }
      sfx('unlock');
    } else {
      if (src !== 'none' && !restored(c.n)) s.thin[c.n] = Math.min(THIN_MAX, (s.thin[c.n] || 0) + 1);
      sfx('finish');
    }
    /* THE LEVEL RULE (docs/32): < 50% drops one, ≥ 80% OFFERS the next, never forces it */
    if (src !== 'none' && asked) {
      if (pct < RESTORE && lvl > 1) { s.lvl = lvl - 1; o.dropped = true; }
      else if (pct >= OFFER && lvl < 5) o.offer = true;
    }
    H.save();
    stopRound();
    R1.out = o; R1.phase = 'result';
    paint(c);
    try { W.scrollTo(0, 0); } catch (e) {}
  }
  /* the round is one of the app's own games, on its own stage: its colour, its character, its title */
  function startRound(c) {
    var g = engineOf(c), fr = frameEl(), host = fr && fr.querySelector('.gx-body'), R1 = run;
    if (!g || !host) return;
    R1.game = g; R1.rights = 0; R1.asked = 0; R1.reports = 0; R1.ids = {}; R1.items = []; R1.paidN = 0; R1.coins = 0; R1.out = null;
    stage(g.id, true);
    host.innerHTML = '';
    ST.title(g.name, 'level ' + rec().lvl);
    var go = function () {
      if (run !== R1 || R1.phase !== 'play' || !host.isConnected || td) return;
      var called = false, set = {};
      (typeof g.setup === 'function' ? g.setup() : g.setup || []).forEach(function (q) { set[q.id] = q.def || (q.options[0] || {}).id; });
      try {
        td = g.engine(host, { id: g.id, stage: ST, setup: set, again: [], skin: null, level: rec().lvl, band: H.band ? H.band() : '8-10',
          scope: c.opts || null, answer: onAnswer, stop: function () { return false; }, calm: calm(), reduced: reduced() }, function (res) {
          if (called) return; called = true;
          setTimeout(function () { onDone(c, res); }, 0);
        });
      } catch (e) {
        stopRound();
        host.innerHTML = '<div class="gx-block sg-hold"><h2>This round could not open.</h2><button type="button" class="btn" data-sg="again">Try again</button></div>';
      }
    };
    if (W.IND_LOAD) W.IND_LOAD(ENGINE_GROUPS).then(go, go); else go();
  }
  /* the frame wears the saga's colours for the story and the game's for the round */
  function stage(id, playing) {
    var fr = frameEl(), host = fr.querySelector('.gx-body'), e = D.documentElement;
    if (ST) ST.destroy();
    fr.setAttribute('data-look', W.IND_STAGE.key(id));
    fr.classList.remove('gx-over', 'gf-yes', 'gf-no'); fr.classList[playing ? 'add' : 'remove']('is-play');
    var rc = fr.querySelector('.gf-rights'); if (rc) rc.remove();
    fr.querySelector('.gx-prog').innerHTML = '';
    e.style.setProperty('--sg', W.IND_STAGE.colour(id, e.getAttribute('data-mode') === 'night'));
    ST = W.IND_STAGE.make(host, { id: id, frame: fr });
    return ST;
  }

  /* --------------------------------------------------------------- painting and verbs */
  var was = '';
  function paint(c) {
    var r = root();
    if (!r) return;
    var ph = run.phase, fr = frameEl(), host = fr.querySelector('.gx-body');
    r.setAttribute('data-phase', ph);
    if (ph === 'play') { hush(); was = ''; startRound(c); return; }
    if (was !== 'story') {                     /* the picture stays up from line to line */
      stage('saga', false);
      scenery(host, c, true);
      was = 'story';
      if (ph !== 'result' || !run.out.restored) paintPic(c, restored(c.n) && ph !== 'scene');
    }
    var S1 = host.querySelector('.sg-stage'), say = host.querySelector('.sg-say'), told = restored(c.n) && ph !== 'scene';
    S1.setAttribute('data-phase', ph);
    say.innerHTML = talk(c);
    if (ph === 'result' && run.out.restored && !run.shown) { run.shown = 1; reveal(c); }
    else if (!pic || !pic.box.isConnected || pic.told !== told) paintPic(c, told);
    ST.title(c.title);
    if (ph === 'scene' || ph === 'after') { var L = beatsNow(c); ST.progress(run.i, L.length, 'Line ' + (run.i + 1) + ' of ' + L.length); }
    else ST.progress(ph === 'ready' ? 1 : 1, 1, ph === 'ready' ? 'The story is told: now the round' : 'Chapter ' + c.n);
    S1.classList.toggle('sg-first', ph === 'scene' && run.i === 0);
    var rd = host.querySelector('.sg-read');
    if (rd) { rd.hidden = ph !== 'scene' && ph !== 'after'; rd.setAttribute('aria-pressed', rec().read ? 'true' : 'false'); rd.innerHTML = (rec().read ? W.IND_STAGE.icon.on : W.IND_STAGE.icon.off) + 'Read to me'; }
    read(c);
    var b = say.querySelector('.sg-primary');
    if (b) try { b.focus({ preventScroll: true }); } catch (e) {}
  }
  function verb(v, el) {
    if (!root()) return false;
    var c = chap(run.n);
    if (!c) return false;
    if (v === 'next') { run.i = Math.min(run.i + 1, beatsNow(c).length - 1); sfx('tap'); }
    else if (v === 'prev') run.i = Math.max(0, run.i - 1);
    else if (v === 'ready') { run.phase = 'ready'; rec().seen[c.n] = 1; H.save(); }
    else if (v === 'scene') { run.phase = 'scene'; run.i = 0; }
    else if (v === 'after') { run.phase = 'after'; run.i = 0; }
    else if (v === 'again') { run.phase = 'ready'; was = ''; }
    else if (v === 'begin') run.phase = 'play';
    else if (v === 'read') { rec().read = rec().read ? 0 : 1; H.save(); if (rec().read && muted() && H.toast) H.toast('The sound is off. Turn it on at the top.'); }
    else if (v === 'lvl') {
      var g = gameById('saga'), l = (g && g.levels) || [1, 2, 3, 4, 5].map(String);
      ST.ask({ head: 'How hard?', cols: 'one', now: String(rec().lvl), options: l.map(function (t, i) { return { id: String(i + 1), label: (i + 1) + ' · ' + t }; }) }, function (x) { if (x) level(+x, c); });
      return true;
    }
    else if (v === 'up') { level(Math.min(5, rec().lvl + 1)); el.disabled = true; el.innerHTML = W.IND_STAGE.icon.tick + 'Level ' + rec().lvl; return true; }
    else return false;
    paint(c);
    return true;
  }
  function level(n, c) { if (n >= 1 && n <= 5) { rec().lvl = n; H.save(); if (c && run.phase === 'ready') paint(c); } }

  /* --------------------------------------------------------------- the two screens, each in a stage of its own */
  function framed(n, back, label) {
    return '<div id="sg-root" class="sg"' + (n ? ' data-n="' + n + '" data-phase="' + run.phase + '"' : '') + '>' + W.IND_STAGE.frame({ id: 'saga' }, { sound: !muted(),
      back: '<button class="backlink gf-back" data-act="go" data-v="' + back + '" aria-label="' + label + '">' + W.IND_STAGE.icon.x + ' ' + label + '</button>' }) + '</div>';
  }
  /* what a stage says when there is no story to show on it yet */
  function hold() {
    return '<div class="gx-block sg-hold"><h1>Being read before it opens</h1><p>Gattu and Mithu’s journey is written: the first act, in a village called Amwa. A person who looks after ' +
      'what this app tells children is reading it first. It opens here the day they have.</p><button class="btn" data-act="go" data-v="play">Back to Play</button></div>';
  }
  function deep(c) {
    var b = chap(c.n - 1), to = nextChapter() || b;
    return '<div class="sg-talk who-gattu">' + face('gattu', 'lose') + '<div class="sg-card"><h1 class="sg-big">Still deep in the mist.</h1><p class="sg-sub"><b>' + esc(c.title) + '</b> opens once <b>' + esc(b.title) + '</b> is remembered.</p>' +
      '<div class="sg-act"><a class="btn sg-primary" href="#/saga/' + to.n + '">Go to ' + esc(labelOf(to).replace(/^The/, 'the')) + '</a></div></div></div>';
  }
  /* a place filling the stage: its picture, the line on top of it, the words under it */
  function scenery(host, c, read, words) {
    host.innerHTML = '<div class="sg-stage"><div class="sg-pic"></div><div class="sg-over"><h1 class="sg-title">' + esc(c.title) + '</h1><div class="sg-tools">' + note(engineOf(c)) +
      (read && canRead() ? '<button type="button" class="sg-read" data-sg="read"></button>' : '') + '</div></div><div class="sg-say">' + (words || '') + '</div></div>';
    var size = '', st = host.firstChild;
    ST.onRoom(function () {
      var q = ST.room(), z = q.h + '|' + host.clientWidth;
      st.style.height = (q.h + 14) + 'px';
      if (z !== size) { size = z; if (pic && pic.box.isConnected) paintPic(c, pic.told); }
    });
  }
  function screen(arg) {
    var c = arg == null || arg === '' ? null : chap(arg);
    if (!data() || !W.IND_STAGE) return '<div class="card"><h1>The saga</h1><p>The story did not load. It may be the connection. Once it has loaded once, it works offline.</p><button class="btn" data-act="go" data-v="play">Back to Play</button></div>';
    if (arg != null && arg !== '' && !c) return H.error('That chapter is not in the saga. The map has every one.');
    if (!c || !isOpen() || !unlocked(c)) { if (!c || !isOpen()) run = null; else run = freshRun(c.n); return framed(c && isOpen() ? c.n : 0, c ? 'saga' : 'play', c ? 'Back to the map' : 'Back to Play'); }
    /* a new visit is a new telling: a result stays only while the child is still on it (a repaint);
       arriving from anywhere else — the map, a link — starts the chapter afresh */
    var arriving = !/^#\/saga\//.test(W.location.hash) || W.location.hash.split('/')[2] !== String(c.n);
    if (!run || run.n !== c.n || left || (arriving && run.phase !== 'scene')) run = freshRun(c.n);
    left = false;
    if (run.phase === 'play') run.phase = 'ready';   /* a repaint mid-round starts the round again, never half of one */
    return framed(c.n, 'saga', 'Back to the map');
  }
  var left = false;
  function mount(arg) {
    var fr = frameEl(), e = D.documentElement, c = arg == null ? null : chap(arg), off = null;
    if (!fr) return function () {};
    /* the page is the stage, edge to edge, with nothing of the app's round it — as app.js does for a game */
    e.setAttribute('data-stage', ''); e.setAttribute('data-focus', '');
    e.style.setProperty('--gx-ban', W.IND_DEMO ? '44px' : '0px');
    stage('saga', false); was = '';
    var host = fr.querySelector('.gx-body');
    if (!isOpen()) host.innerHTML = hold();
    else if (!c) off = drawMap(host, ST);
    else if (!unlocked(c)) { scenery(host, c, false, deep(c)); paintPic(c, false); ST.title(c.title); }
    else {
      paint(c);
      var click = function (ev) {
        var el = ev.target.closest && ev.target.closest('[data-sg]');
        if (el && el.closest('#sg-root')) { if (!el.disabled) { ev.preventDefault(); verb(el.getAttribute('data-sg'), el); } return; }
        /* a tap anywhere on the picture goes on */
        if (run && (run.phase === 'scene' || run.phase === 'after') && !ST.busy() && ev.target.closest && ev.target.closest('.sg-stage') && !ev.target.closest('button,a,summary,details')) forward();
      };
      var key = function (ev) {
        if (!root() || ST.busy() || ev.metaKey || ev.ctrlKey || ev.altKey || run.phase === 'play') return;
        var on = ev.target && ev.target.closest && ev.target.closest('button,a,summary'), story = run.phase === 'scene' || run.phase === 'after';
        if (story && (ev.key === 'ArrowRight' || ((ev.key === ' ' || ev.key === 'Enter') && !on))) { ev.preventDefault(); forward(); }
        else if (story && ev.key === 'ArrowLeft') { ev.preventDefault(); verb('prev'); }
        else if (run.phase === 'ready' && /^[1-5]$/.test(ev.key)) { ev.preventDefault(); level(+ev.key, chap(run.n)); }
      };
      var forward = function () { var b = host.querySelector('.sg-primary'); if (b) b.click(); };
      D.addEventListener('click', click); D.addEventListener('keydown', key);
      off = function () { D.removeEventListener('click', click); D.removeEventListener('keydown', key); };
    }
    return function () { hush(); if (off) off(); stopRound(); if (ST) { ST.destroy(); ST = null; } left = !!run && !/^#\/saga\//.test(W.location.hash); pic = null; };
  }

  /* --------------------------------------------------------------- the Play card (IND_GAMES)
     The flagship card opens the same map on the stage it was given; each place is a link to its
     own route (#/saga/<n>), so Back walks map → chapter → map and never leaves the app. */
  function playEngine(host, opts, done) {
    if (!H || !data()) { host.innerHTML = '<div class="gx-block sg-hold"><p>The saga is still loading. Try again in a moment.</p></div>'; return function () {}; }
    if (!isOpen()) { host.innerHTML = hold(); return function () { host.innerHTML = ''; }; }
    if (opts && opts.level >= 1 && opts.level <= 5) { rec().lvl = opts.level; H.save(); }
    var s = W.IND_STAGE.use(host, opts), off = drawMap(host, s);
    return function () { off(); host.innerHTML = ''; };
  }
  function register() {
    if (!W.IND_GAMES) W.IND_GAMES = [];
    if (gameById('saga')) return;
    var card = {
      id: 'saga', name: 'Gattu aur Vismriti', sub: 'Gattu’s journey across India',
      blurb: 'A grey mist has settled on a village on the night of its festival. Tell it back, one place at a time — every place is a real game.',
      icon: 'book', minutes: 15, tag: 'Katha', teaches: true,
      how: 'A grey mist sits on Amwa. Walk with Gattu, play each place’s round, and its colour comes back.',
      practised: 'One story, five games: patterns, places, festivals and the endings of stories.',
      levels: ['gentle', 'steady', 'stretch', 'hard', 'hardest'],
      engine: playEngine
    };
    /* G5: review stays true until the act is signed, and the card stays hidden outside tester mode
       (the hub skips `hide`) — both read live, so a sign-off or ?tester=1 needs no rebuild */
    Object.defineProperty(card, 'review', { enumerable: true, get: function () { return !reviewed(); }, set: function () {} });
    Object.defineProperty(card, 'hide', { enumerable: true, get: function () { return !isOpen(); }, set: function () {} });
    Object.defineProperty(card, 'open', { enumerable: true, get: function () { var a = act(); return ownerOpened() ? a.open : null; }, set: function () {} });
    W.IND_GAMES.push(card);
  }

  /* --------------------------------------------------------------- style, once */
  var CSS = [
    '.sg{--sg-m1:#DAD7E3;--sg-m2:#C9C5D6;--sg-m3:#ACA6BE;--sg-mt:#E6E3EC}',
    '[data-mode="night"] .sg-map,[data-mode="night"] .sg-stage{--sg-m1:#6E6A82;--sg-m2:#5E5A73;--sg-m3:#8D88A3}',
    '.sg-map,.sg-stage{--sg-m1:#DAD7E3;--sg-m2:#C9C5D6;--sg-m3:#ACA6BE;position:relative;flex:none;width:100vw;margin:0 calc(50% - 50vw) -14px;overflow:hidden;overflow:clip;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}',
    '.sg-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}',
    '.sg-lay svg,.sg-pic svg{position:absolute;left:0;top:0;width:100%;height:100%;display:block}',
    /* the same drawing, before and after */
    '.sg-grey{filter:grayscale(1) contrast(.68) brightness(1.16) sepia(.34) hue-rotate(205deg) saturate(1.15)}[data-mode="night"] .sg-grey{filter:grayscale(1) contrast(.7) brightness(.56) sepia(.34) hue-rotate(205deg) saturate(1.15)}',
    '[data-mode="night"] .sg-colour{filter:brightness(.84)}',
    '.sg-fog{opacity:.96}.sg-fog.t1{opacity:.84}.sg-fog.t2{opacity:.72}.sg-fog.t3{opacity:.6}.sg-fog.gone{opacity:0;transition:opacity 1.3s ease .2s}',
    '.sg-fog.gone .sg-puff.l{transform:translateX(-160px)}.sg-fog.gone .sg-puff.r{transform:translateX(160px)}.sg-fog.gone .sg-puff{animation:none;transition:transform 1.5s ease-in}',
    '@keyframes sgdrift{0%,100%{transform:translateX(-9px)}50%{transform:translateX(11px)}}.sg-puff{animation:sgdrift 9s ease-in-out infinite}',
    /* the map */
    '.sg-pins{position:absolute;left:0;top:0;width:100%;height:100%}',
    '.sg-pin{position:absolute;display:flex;align-items:flex-end;justify-content:center;box-sizing:border-box;padding:0;border:0;background:none;color:#14161A;text-decoration:none;cursor:pointer;font:inherit;border-radius:28px;touch-action:manipulation}',
    '.sg-pinlab{display:inline-flex;align-items:center;gap:7px;min-height:34px;padding:3px 13px 3px 4px;box-sizing:border-box;border-radius:18px;background:#FFFDF8;color:#14161A;font:900 16px/1.1 var(--display);letter-spacing:-.02em;white-space:nowrap;box-shadow:0 4px 0 rgba(20,22,26,.24)}',
    '.sg-dot{flex:none;display:grid;place-items:center;width:27px;height:27px;border-radius:50%;background:#E6E3EC;color:#14161A;font:900 16px/1 var(--display);font-style:normal}.sg-dot svg{width:16px;height:16px}',
    '.sg-pin.done .sg-dot{background:#8BE04E}.sg-pin.now .sg-dot{background:#14161A;color:#FFC233}.sg-pin.now .sg-pinlab{background:#FFC233}',
    '.sg-pin.locked .sg-pinlab{background:#E6E3EC;color:#4A4658;box-shadow:none}.sg-pin.locked .sg-dot{background:#CFCBD9}',
    '.sg-pin:focus-visible{outline:none}.sg-pin:focus-visible .sg-pinlab{outline:4px solid #14161A;outline-offset:3px}.sg-pin:active .sg-pinlab{transform:translateY(3px)}',
    '@keyframes sgcall{0%,100%{transform:none}50%{transform:translateY(-6px)}}.sg-pin.now .sg-pinlab{animation:sgcall 1.5s ease-in-out infinite}',
    '.sg-gattu{position:absolute;left:0;top:0;pointer-events:none;z-index:3}.sg-ga{display:block;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 6px 4px rgba(20,22,26,.24))}.sg-mi{position:absolute;left:-26%;top:-14%;width:52%;height:52%;object-fit:contain}',
    '.sg-foot{position:absolute;left:0;right:0;bottom:0;z-index:4;display:flex;justify-content:center;padding:8px 14px calc(14px + env(safe-area-inset-bottom));pointer-events:none}.sg-foot>*{pointer-events:auto}',
    '.sg-go svg{width:22px;height:22px}',
    '.sg-foot{transition:opacity .4s}.sg-foot.late{opacity:0}.sg-gattu[hidden]{display:none}.sg-whole{position:relative;min-height:64px;box-sizing:border-box;padding:12px 24px 12px 104px;border-radius:24px;background:var(--block);color:var(--text);text-align:left}.sg-whole img{position:absolute;left:4px;bottom:0;height:104px;width:auto}.sg-whole b{font:900 28px/1.05 var(--display);letter-spacing:-.035em}.sg-whole p{margin:3px 0 0;font:600 16px/1.3 var(--body);text-wrap:balance}',
    /* the badge, and the one line on it */
    '.sg-note{position:absolute;left:14px;top:8px;z-index:6;max-width:min(400px,calc(100vw - 28px));color:#14161A;font:700 14px/1.2 var(--body)}',
    '.sg-note .sg-badge{display:inline-flex;align-items:center;min-height:28px;margin:0;padding:3px 11px;border-radius:14px;background:#FFF1C9;color:#5A3300;font:800 14px/1 var(--body);box-shadow:none;border:0}',
    '.sg-draft summary{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px 0 8px;box-sizing:border-box;border-radius:22px;background:#FFFDF8;cursor:pointer;list-style:none;text-decoration:underline;text-underline-offset:3px}.sg-draft summary::-webkit-details-marker{display:none}.sg-draft summary .sg-badge{text-decoration:none}',
    '.sg-draft summary:focus-visible{outline:4px solid #14161A;outline-offset:2px}',
    '.sg-draft summary{white-space:nowrap}.sg-tools .sg-draft{flex:none}.sg-draft:not([open]) p{display:none}.sg-draft p{position:absolute;left:0;top:100%;width:min(400px,calc(100vw - 28px));box-sizing:border-box;margin:6px 0 0;padding:14px 16px;border-radius:20px;background:#FFFDF8;color:#14161A;font:500 15px/1.42 var(--body);box-shadow:0 6px 0 rgba(20,22,26,.2)}.sg-draft p b{color:inherit}',
    /* a chapter */
    '.sg-over{position:absolute;left:14px;right:14px;top:8px;z-index:5;display:flex;flex-direction:column;align-items:flex-start;gap:10px;pointer-events:none}.sg-over>*{pointer-events:auto}',
    '.sg-tools{order:-1;display:flex;align-items:flex-start;justify-content:space-between;gap:8px;width:100%;pointer-events:none}.sg-tools>*{pointer-events:auto}.sg-tools .sg-note{position:relative;left:auto;top:auto}',
    '.sg-read{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px 0 10px;border:0;border-radius:22px;background:#FFFDF8;color:#14161A;font:800 15px/1 var(--body);cursor:pointer}.sg-read[hidden]{display:none}.sg-read svg{width:20px;height:20px}.sg-read[aria-pressed="true"]{background:#14161A;color:#FFC233}.sg-read:focus-visible{outline:4px solid #14161A;outline-offset:2px}',
    '.sg-title{display:none;margin:0;padding:10px 18px 12px;border-radius:24px;background:#FFC233;color:#14161A;font:900 clamp(32px,9vw,64px)/.98 var(--display);letter-spacing:-.05em;text-wrap:balance;max-width:min(100%,22em);box-sizing:border-box}',
    '.sg-first .sg-title{display:block}',
    '.sg-say{position:absolute;left:0;right:0;bottom:0;z-index:4;padding:0 14px calc(14px + env(safe-area-inset-bottom));transition:opacity .35s,transform .35s}',
    '.sg-hush .sg-say,.sg-hush .sg-over{opacity:0;pointer-events:none}.sg-hush .sg-say{transform:translateY(30px)}',
    '.sg-talk{position:relative;max-width:860px;margin:0 auto}',
    '.sg-face{position:absolute;bottom:calc(100% - 18px);left:6px;height:clamp(104px,19vh,200px);width:auto;pointer-events:none;filter:drop-shadow(0 7px 5px rgba(20,22,26,.26))}.who-mithu .sg-face{left:auto;right:6px}',
    '.sg-card{position:relative;display:flex;flex-direction:column;padding:16px 18px 14px;border-radius:28px;background:var(--block);color:var(--text);box-shadow:0 6px 0 rgba(20,22,26,.26)}',
    '.sg-who{font:900 16px/1 var(--display);letter-spacing:-.02em;color:#B3410F}.who-mithu .sg-who{color:#1B7A3D}[data-mode="night"] .sg-who{color:#FFB07A}[data-mode="night"] .who-mithu .sg-who{color:#8FE388}',
    '.sg-line{margin:6px 0 0;min-height:3.75em;font:800 clamp(20px,5.4vw,27px)/1.25 var(--display);letter-spacing:-.022em;color:inherit;text-wrap:pretty}',
    '.sg-talk.fog .sg-card{background:#E6E3EC;color:#2F2B3C}.sg-talk.fog .sg-who{color:#4A4658}.sg-fade .f1{color:#4A4560}.sg-fade .f2{color:#57526C}.sg-fade .f3{color:#625D77}.sg-fade{letter-spacing:0;font-weight:700}',
    '[data-mode="night"] .sg-talk.fog .sg-card{background:#3B3850;color:#F1EFF7}[data-mode="night"] .sg-talk.fog .sg-who{color:#CFCBDD}[data-mode="night"] .sg-fade .f1{color:#DDDAE8}[data-mode="night"] .sg-fade .f2{color:#C9C5D8}[data-mode="night"] .sg-fade .f3{color:#B8B3CA}',
    '.sg-act{display:flex;align-items:center;gap:10px;margin-top:12px}.sg-act .btn{min-height:56px;padding:8px 18px}.sg-act .btn.ghost{background:var(--card2)}.sg-act .sg-primary{flex:1 1 0;min-width:0}.sg-act .gx-ib[hidden]{display:none}.sg-act .gx-ib{width:56px;height:56px;color:var(--text);background:var(--card2)}',
    '.sg-act .btn.ghost svg{width:18px;height:18px}',
    '.sg-big{margin:0;font:900 clamp(28px,8vw,42px)/1 var(--display);letter-spacing:-.045em;color:inherit;text-wrap:balance}',
    '.sg-sub{margin:7px 0 0;font:600 17px/1.35 var(--body);color:var(--text2)}',
    '.sg-tally{display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px;margin:8px 0 0;font:800 19px/1.2 var(--body);color:inherit}.sg-tally b{font:900 40px/1 var(--display);letter-spacing:-.05em}.sg-tally>span:not(.gx-pay){font:800 17px/1.1 var(--body)}.sg-tally .gx-pay i{font-style:normal}.sg-tally .gx-pay{margin-left:auto;padding:0 15px;min-height:42px;font-size:17px!important}',
    '.sg-met{display:flex;align-items:center;gap:10px;width:100%;margin-top:10px;text-align:left}.gx .sg-met h3{flex:none;color:var(--text2);margin:0}.sg-met ul{flex:1 1 0;flex-wrap:nowrap;justify-content:flex-start;min-width:0}.sg-met li{flex:1 1 0;max-width:max-content;min-width:0}.gx .sg-met a,.gx .sg-met li>span{background:var(--card2);max-width:100%;font-size:15px}.gx .sg-met a>span,.sg-met li>span>span{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.gx .sg-act .sg-up svg{width:18px;height:18px}.gx .sg-up[disabled]{opacity:1}',
    '.sg-hold{margin:auto;padding:26px;max-width:560px;text-align:center}.sg-hold h1,.sg-hold h2{margin:0 0 10px;font:900 32px/1.05 var(--display);letter-spacing:-.04em;color:var(--text)}.sg-hold p{margin:0 0 18px;font:500 17px/1.45 var(--body);color:var(--text2)}',
    /* the colour coming back, and the people in it arriving */
    '.sg-colour.grow{transition:clip-path 2.1s cubic-bezier(.45,.05,.3,1),-webkit-clip-path 2.1s cubic-bezier(.45,.05,.3,1)}',
    '@keyframes sgarrive{0%{opacity:0;transform:translateY(16px) scale(.6)}65%{transform:translateY(-4px) scale(1.05)}100%{opacity:1;transform:none}}',
    '.sg-colour.alive .sg-live{transform-box:fill-box;transform-origin:50% 100%;animation:sgarrive .55s cubic-bezier(.3,1.2,.5,1) both;animation-delay:calc(1.1s + var(--i,0s))}',
    '@media (min-width:900px){.sg-pinlab{font-size:19px;min-height:40px;padding-right:16px;border-radius:21px}.sg-dot{width:32px;height:32px;font-size:18px}.sg-face{left:-30px;height:clamp(150px,27vh,240px)}.who-mithu .sg-face{right:-20px}.sg-card{padding:20px 26px 18px}.sg-line{min-height:2.5em}.sg-act{justify-content:flex-end}.sg-act .sg-primary{flex:0 0 240px}.sg-act .gx-ib{margin-right:auto}}',
    '@media (max-height:520px) and (min-width:560px){.sg-say{left:44%}.sg-over{right:auto;width:calc(44% - 20px)}.sg-tools{flex-wrap:wrap}.sg-title{font-size:26px!important}.sg-line{min-height:0;font-size:19px}.sg-face{display:none}.sg-card{padding:10px 16px}.sg-act{margin-top:8px}.sg-title{font-size:30px}.sg-big{font-size:26px}}',
    '@media (max-width:430px){.sg-tally .gx-pay i{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}}',
    '@media (max-width:380px){.sg-draft summary{padding:0 11px 0 6px;gap:6px}.sg-pinlab{font-size:15px;padding-right:10px}.sg-act{gap:8px}.sg-act .btn{padding:8px 13px;font-size:18px}.sg-sub{font-size:16px}.sg-card{padding:13px 14px 12px}.sg-read{padding:0 11px 0 8px}}',
    /* nothing here moves under calm or reduced motion */
    '@media (prefers-reduced-motion:reduce){.sg *,.sg-map *,.sg-stage *{animation:none!important;transition:none!important}}',
    'html[data-calm] .sg-map *,html[data-calm] .sg-stage *,html[data-motion="reduce"] .sg-map *,html[data-motion="reduce"] .sg-stage *{animation:none!important;transition:none!important}'
  ].join('\n');
  function injectCSS() {
    if (D.getElementById('sg-css')) return;
    var s = D.createElement('style'); s.id = 'sg-css'; s.textContent = CSS;
    D.head.appendChild(s);
  }

  /* --------------------------------------------------------------- the seam */
  W.IND_SAGA_UI = {
    ready: false,
    init: function (host) { H = host; this.ready = true; },
    open: isOpen,
    /* #/saga and #/saga/<n> */
    screen: function (arg) {
      injectCSS();
      if (!H) return '';
      if (W.IND_LOAD && arg != null && arg !== '') W.IND_LOAD(ENGINE_GROUPS).catch(function () {});
      return screen(arg);
    },
    mount: function (arg) { injectCSS(); return mount(arg == null || arg === '' ? null : arg); },
    /* for tools/check-saga.js: what a chapter would play, and the rules' numbers */
    engineOf: function (n) { var c = chap(n); var g = c && engineOf(c); return g ? g.id : null; },
    lines: lines,
    rules: { MIN_ASKED: MIN_ASKED, PAY_CAP: PAY_CAP, RESTORE: RESTORE, OFFER: OFFER }
  };
  injectCSS();
  register();
})(typeof window !== 'undefined' ? window : null, typeof document !== 'undefined' ? document : null);
