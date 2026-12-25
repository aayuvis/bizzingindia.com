/* Sabhyata: the night watch, the screen (docs/35 §10; its rules are nagar-watch.js). The child's own city at night, drawn by
   the city's own painter, with the Grey Army on its streets. One thing to do: put a lantern on a corner. Before the child
   says go, the page shows who will be stopped and which lamps would go out. Both games open it. */
(function (W) {
  'use strict';
  var R = W.IND_NAGAR_WATCH, PATH = 'w/', TAU = Math.PI * 2;
  var ART = (W.IND_NAGAR_ART || {}).w || {};
  function many(n, one, more) { return n + ' ' + (n === 1 ? one : more || one + 's'); }
  var BACK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  /* the words of a night, and of a herd */
  var SAY = {
    grey: { title: 'The night watch', unit: 'lamps lit', one: 'lamp', out: 'go out', who: 'Grey Army',
      hint: ['Tap a corner on their way to put a lantern there. A lantern stops two.', 'Two ways in tonight. Where they meet, one lantern does the work of two.', 'The last and the longest. Lanterns can go anywhere you like.'],
      held: 'Held. Not one lamp went out.', lost: ['One lamp is out. People will light it again in the morning.', '{n} lamps are out. People will light them again in the morning.'], mid: 'They reached the middle, and for a while nobody can remember a single story.',
      end: ['Every lamp is still lit. The city will talk about tonight for years.', 'The city kept {n} of its {m} lamps. In the morning the others are lit again.', 'Few lamps are left, but the city stands, and it will know more next time.'] },
    herd: { title: 'Elephants in the field', unit: 'plots safe', one: 'plot', out: 'would be trampled', who: 'herd',
      hint: ['Hungry elephants are coming for the grain. A drummer with a lantern turns two of them round.'],
      held: 'Drums and lanterns, and the whole herd turns for the forest. Nobody is hurt.', lost: ['One plot is trampled. Then they turn for the forest.', '{n} plots are trampled. Then they turn for the forest.'], mid: 'They reached the grain and ate well.',
      end: ['The herd has gone back to the forest, and the grain is safe.', 'The herd has gone back to the forest. {n} of {m} plots are safe.', 'The herd ate well tonight. The city will be ready for it next time.'] }
  };
  /* o: { st, n, easy, herd, seed, waves, paint: { opts, show(town) }, where, still, sfx, say, out, first } → done({ lit, all }) */
  function Night(host, o, done) {
    var T = W.IND_NAGAR_TOWN, still = !!o.still, L = o.herd ? SAY.herd : SAY.grey, q = R.start(o.st, o), dead = false, timers = [], F = [], P = [], run = null, cur = null, tipAt = null, t = 0, darkAt = {}, town, told = '';
    host.innerHTML = '<div class="ng-st ng-st2 ng-st5"><div class="ng-rain"><canvas tabindex="0" role="application"></canvas><button class="ng-ib ng-out" data-s="out" aria-label="Leave the watch">' + BACK + '</button></div><div class="ng-side ng-stside"><h2 class="ng-nm">' + L.title + '</h2><div class="ng-week"></div><p class="ng-say" aria-live="polite"></p><div class="ng-lans"></div><div class="ng-do"><button class="ng-b" data-s="bird" data-k="bird"></button><button class="ng-b" data-s="tip" data-k="tip">Show me a corner</button><button class="ng-go" data-s="go" data-k="go"></button></div></div></div>';
    var $ = function (c) { return host.querySelector(c); }, cv = $('canvas'); cv.setAttribute('aria-label', L.title + (o.where ? ' at ' + o.where : '') + '. The city from above, at night. Tap a corner to put a lantern there. By keys: the arrows move between corners, Space puts a lantern down or takes it back, H shows a good corner, M sends Mithu, N lets them come');
    function sfx(k) { o.sfx(k); } function wait(ms) { return new Promise(function (r) { timers.push(setTimeout(r, still ? 40 : ms)); }); }
    function say(x) { told = x; $('.ng-say').textContent = x; if (o.say) o.say(x); }

    /* ---- who stands where ---- */
    function outward(c) { var r = R.rect(q.st); return c[0] > r[2] ? [1, 0] : c[1] > r[3] ? [0, 1] : c[0] < r[0] ? [-1, 0] : [0, -1]; }
    var GAP = .46, KIND = ['banner', 'shield', 'spear', 'bow', 'spear'];
    /* where somebody is, `s` corners along a way in; before the first corner they are still outside */
    function along(g, s) {
      var p = g.path, d = outward(p[0]), i; if (s <= 0) return { c: [p[0][0] - d[0] * s, p[0][1] - d[1] * s], d: [-d[0], -d[1]] }; i = Math.min(p.length - 2, Math.floor(s)); if (p.length < 2) return { c: p[0].slice(), d: [-d[0], -d[1]] };
      var a = p[i], b = p[i + 1], f = Math.min(1.45, s - i); return { c: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], d: [b[0] - a[0], b[1] - a[1]] };
    }
    function muster() { F = []; q.groups.forEach(function (g, gi) { for (var k = 0; k < g.n; k++) F.push({ g: gi, k: k, s: -2.6 - k * GAP - gi * .25, to: -.42 - k * GAP, a: 0, o: k * 1.7 + gi, kind: o.herd ? 'ele' + (k + gi) % 2 : k === 0 && g.n > 3 ? 'banner' : KIND[1 + (k + gi) % 4] }); }); if (still) F.forEach(function (f) { f.s = f.to; f.a = 1; }); }
    function puff(c, n, kind) { if (still) return; for (var i = 0; i < n; i++) P.push({ c: [c[0] + (Math.random() - .5) * .28, c[1] + (Math.random() - .5) * .28], z: Math.random() * 60, vz: 24 + Math.random() * 60, r: (kind ? 7 : 26) * (.6 + Math.random() * .8), k: kind, l: 0, m: .7 + Math.random() * .8 }); }

    /* ---- the picture: sprites go into the town's own order, lights go over the dusk ---- */
    var SOFT = null, plan = R.look(q);
    function soften(pen) { SOFT = { gold: pen.soft(255, 206, 110), warm: pen.soft(255, 164, 66), grey: pen.soft(150, 146, 176), spark: pen.soft(255, 236, 170) }; }
    function spr(pen, n, x, y, a, flip) { var d = ART['w-' + n], m = pen.img(PATH + n), U = pen.U * (n.slice(0, 3) === 'ele' ? 1.15 : 1.42); if (!d || !m.ok || a <= 0) return; pen.g.save(); pen.g.globalAlpha = a; pen.g.translate(x, y); if (flip) pen.g.scale(-1, 1); pen.g.drawImage(m, -d.x * d.w * U, -d.y * d.h * U, d.w * U, d.h * U); pen.g.restore(); }
    function foot(pen, f) { var z = along(q.groups[f.g], f.s); if (f.back) z.d = [-z.d[0], -z.d[1]]; return { c: z.c, d: z.d, p: pen.at(z.c) }; }
    function bob(f) { return still ? 0 : Math.abs(Math.sin(t * (run ? 5 : 1.5) + f.o)) * (o.herd ? 2.5 : run ? 5 : 2); }
    function ring(pen, c, r, col, wd, fill) { var p = pen.at(c); pen.g.beginPath(); pen.g.ellipse(p[0], p[1], r, r * .5, 0, 0, TAU); if (fill) { pen.g.fillStyle = fill; pen.g.fill(); } pen.g.lineWidth = wd; pen.g.strokeStyle = col; pen.g.stroke(); }
    function extra(Q, pen) {
      if (!SOFT) soften(pen); var g = pen.g;
      Object.keys(q.at).forEach(function (k) { var c = k.split(',').map(Number); Q.push([c[0] + c[1] + .02, function () { var p = pen.at(c); spr(pen, 'bearer', p[0], p[1], 1); }]); });
      F.forEach(function (f) { if (f.a <= 0) return; var z = foot(pen, f); Q.push([z.c[0] + z.c[1] + .03, function () { var up = z.d[0] < 0 || z.d[1] < 0; spr(pen, f.kind + (up ? '_b' : '_f'), z.p[0], z.p[1] - bob(f), f.a, z.d[0] !== 0); }]); });
    }
    function over(pen) {
      var g = pen.g, i; if (!SOFT) return;
      /* moonlight: the whole picture goes blue and deep, and only then are the lamps lit */
      if (q.phase !== 'end') { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#5A6CB4'; g.fillRect(0, 0, pen.w, pen.h); g.restore(); }
      if (q.phase === 'plan') {                                  /* the ways in, on the ground: whole as far as somebody walks, then faint */
        q.groups.forEach(function (gr, gi) { var r = plan.groups[gi], end = r.left ? 99 : r.stops.length ? r.stops[r.stops.length - 1][0] : 99, i, m = R.mid(q.st), pts = [along(gr, -.7).c].concat(gr.path); if (r.left) pts.push(m);
          for (i = 0; i + 1 < pts.length; i++) { var a = pen.at(pts[i]), b = pen.at(pts[i + 1]), on = i - 1 < end; g.save(); g.lineCap = 'round'; g.lineWidth = pen.px(on ? 5 : 3); g.strokeStyle = on ? '#DCD8FF' : 'rgba(255,214,120,.7)'; if (!on) g.setLineDash([pen.px(2), pen.px(8)]); else if (!still) { g.setLineDash([pen.px(12), pen.px(9)]); g.lineDashOffset = -t * pen.px(26); } g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.restore(); } });
        R.corners(q.groups).forEach(function (c) { if (!q.at[R.key(c)]) ring(pen, c, pen.px(12), '#14161A', pen.px(2.5), '#FFFDF8'); });
        if (tipAt) ring(pen, tipAt, pen.px(21) + (still ? 0 : Math.sin(t * 5) * pen.px(3)), '#FFC233', pen.px(5));
      }
      if (cur) ring(pen, cur, pen.px(20), '#FFFDF8', pen.px(4));
      F.forEach(function (f) { if (f.a > 0) { var z = foot(pen, f), up = z.d[0] < 0 || z.d[1] < 0; g.save(); g.globalCompositeOperation = 'lighter'; spr(pen, f.kind + (up ? '_b' : '_f'), z.p[0], z.p[1] - bob(f), f.a * (o.herd ? .2 : .62), z.d[0] !== 0); g.restore(); } });
      g.save(); g.globalCompositeOperation = 'lighter'; var doom = {}; if (q.phase === 'plan') plan.gone.forEach(function (k) { doom[k] = 1; });
      q.st.b.forEach(function (x) { var k = R.key(x.at), m = k === R.key(R.mid(q.st)) ? 'mid' : k, p = pen.at(x.at), lit = q.lit[m] && !darkAt[m], w = (m === 'mid' ? 1.5 : 1) * (still ? 1 : 1 + .05 * Math.sin(t * 7 + p[0])); if (!lit) return; var a = doom[m] || m === 'mid' && plan.mid && q.phase === 'plan' ? .14 : .52; g.globalAlpha = a; g.drawImage(SOFT.warm, p[0] - 92 * w, p[1] - 74 * w, 184 * w, 112 * w); g.globalAlpha = a * 1.1; g.drawImage(SOFT.spark, p[0] - 20, p[1] - 34, 40, 34); });
      Object.keys(q.at).forEach(function (k) { var p = pen.at(k.split(',').map(Number)), w = still ? 1 : 1 + .06 * Math.sin(t * 8 + p[0]); g.globalAlpha = .75; g.drawImage(SOFT.gold, p[0] - 105 * w, p[1] - 58 * w, 210 * w, 110 * w); g.globalAlpha = 1; g.drawImage(SOFT.spark, p[0] - 15 - 34 * w, p[1] - 78 - 34 * w, 68 * w, 68 * w); });
      P.forEach(function (p) { if (!p.k) return; var z = pen.at(p.c), u = p.l / p.m; g.globalAlpha = 1 - u; g.drawImage(SOFT.spark, z[0] - p.r, z[1] - p.z - p.r, p.r * 2, p.r * 2); }); g.restore();
      g.save(); q.st.b.forEach(function (x) { var k = R.key(x.at), m = k === R.key(R.mid(q.st)) ? 'mid' : k, p = pen.at(x.at); if (q.lit[m] && !darkAt[m]) return; g.globalAlpha = .62; g.drawImage(SOFT.grey, p[0] - 100, p[1] - 74 + (still ? 0 : Math.sin(t * .9 + p[0]) * 4), 200, 116); });
      P.forEach(function (p) { if (p.k) return; var z = pen.at(p.c), u = p.l / p.m; g.globalAlpha = Math.sin(Math.PI * u) * .8; g.drawImage(SOFT.grey, z[0] - p.r * (1 + u), z[1] - p.z - p.r * (1 + u), p.r * 2 * (1 + u), p.r * 2 * (1 + u)); }); g.globalAlpha = 1;
      if (q.phase === 'plan') q.groups.forEach(function (gr, gi) {   /* what each group comes to, over its heads */
        var z = pen.at(along(gr, -.42 - (gr.n - 1) * GAP / 2).c), r = plan.groups[gi], big = pen.px(17), sm = pen.px(14), x, w, h = pen.px(27), tx = r.left ? r.left + (r.left === 1 ? ' gets in' : ' get in') : gr.n ? (gr.n === 1 ? '1' : gr.n === 2 ? 'Both' : 'All ' + gr.n) + (o.herd ? ' turned' : ' stopped') : 'Nobody left'; pen.font(sm); w = g.measureText(tx).width + pen.px(20); x = Math.max(-pen.x / pen.k + w / 2 + pen.px(6), Math.min((pen.w - pen.x) / pen.k - w / 2 - pen.px(6), z[0])); var y = Math.max(-pen.y / pen.k + pen.px(74), Math.min((pen.h - pen.y) / pen.k - pen.px(18), z[1] + (outward(gr.path[0])[0] + outward(gr.path[0])[1] > 0 ? pen.px(24) : -166)));
        g.fillStyle = r.left ? '#14161A' : '#FFC233'; pen.round(x - w / 2, y - h / 2, w, h, h * .42); g.fill(); g.fillStyle = r.left ? '#FFFDF8' : '#14161A'; g.textAlign = 'center'; g.fillText(tx, x, y + pen.px(.6)); void big; });
      if (run && run.bird != null) { var bm = pen.img('../mithu'); void bm; }
      g.restore();
    }

    /* ---- the side ---- */
    function panel() {
      plan = R.look(q); var on = q.phase === 'plan', lit = R.count(q), left = q.o.n - R.used(q), foc = document.activeElement && host.contains(document.activeElement) ? document.activeElement.getAttribute('data-k') : null, b = $('[data-s="bird"]'), g = $('[data-s="go"]'), i, h = '';
      $('.ng-week').innerHTML = '<p class="ng-lampn"><b>' + lit + '</b> of ' + q.all + ' ' + L.unit + '</p>' + (q.waves > 1 ? '<ol aria-label="Charge ' + Math.min(q.waves, q.i + 1) + ' of ' + q.waves + '">' + [0, 1, 2].slice(0, q.waves).map(function (i) { return '<li class="' + (q.phase === 'end' || i < q.i ? 'was' : i === q.i ? 'on' : '') + '">' + (i + 1) + '</li>'; }).join('') + '</ol>' : '');
      for (i = 0; i < q.o.n; i++) h += '<i class="' + (i < left ? 'on' : '') + '"></i>'; $('.ng-lans').innerHTML = '<span>' + (q.phase === 'end' ? '' : left ? many(left, 'lantern') + ' to put down' : 'Every lantern is out. Tap one to take it back') + '</span><b aria-hidden="true">' + h + '</b>'; $('.ng-lans').hidden = q.phase === 'end';
      b.hidden = $('[data-s="tip"]').hidden = q.phase === 'end'; b.disabled = !on || !!q.bird; b.innerHTML = '<b>Send Mithu</b><small>' + (q.bird ? 'He has been' : 'Once. Turns three away') + '</small>'; $('[data-s="tip"]').disabled = !on || !left;
      g.disabled = q.phase === 'run'; g.innerHTML = q.phase === 'end' ? 'Back to ' + (o.where || 'the city') : on ? 'Let them come<small>' + (plan.lost ? many(plan.lost, L.one) + ' ' + (o.herd ? L.out : plan.lost === 1 ? 'would go out' : 'would go out') : o.herd ? 'Every plot is safe' : 'Not one lamp would go out') + '</small>' : 'Hold on…';
      if (foc) { var f = host.querySelector('[data-k="' + foc + '"]'); if (f && !f.disabled && !f.hidden) f.focus({ preventScroll: true }); } if (town && still) town.draw();
    }
    function open(line) { q.phase = 'plan'; tipAt = null; plan = R.look(q); muster(); say(line || L.hint[Math.min(q.i, L.hint.length - 1)]); panel(); }
    function tap(c) {
      if (q.phase !== 'plan') return; var r = R.toggle(q, c); tipAt = null; if (r === 'down') { sfx('sab-wake'); puff(c, 10, 1); } else if (r === 'back') sfx('tap'); else sfx('sab-no'); panel();
      say(r === 'off' ? 'Nobody is coming past that corner.' : r === 'none' ? 'Every lantern is out already. Tap one to take it back.' : plan.lost ? many(plan.lost, L.one) + (o.herd ? ' would be trampled.' : ' would go out.') : o.herd ? 'That turns every one of them.' : 'That holds them all.');
    }
    function charge() {
      var j = R.look(q), clock = 0; q.phase = 'run'; cur = tipAt = null; panel(); say(o.herd ? 'Here they come. Drums!' : 'Here they come.'); sfx('sab-turn');
      /* the front ones meet the first lantern, the next ones the next */
      q.groups.forEach(function (g, gi) { var st = [], r = j.groups[gi]; r.stops.forEach(function (x) { for (var n = 0; n < x[1]; n++) st.push(x[0]); }); F.filter(function (f) { return f.g === gi; }).forEach(function (f, k) { f.stop = k < st.length ? st[k] : null; }); });
      var ev = []; j.groups.forEach(function (r, gi) { r.out.forEach(function (x) { ev.push({ g: gi, s: x[0], k: x[1] }); }); }); var v = 1.55;
      if (still) { F.forEach(function (f) { f.a = f.back = 0; }); return finish(j); }
      run = { tick: function (dt) {
        clock += dt; F.forEach(function (f) { var g = q.groups[f.g], end = g.path.length - 1 + (j.groups[f.g].left && f.stop == null ? .9 : 0); if (f.back) { f.s -= dt * v * 1.15; if (f.s < -1) f.a -= dt * 1.5; return; } if (f.gone) { f.a -= dt * 2.6; return; } f.s += dt * v;
          if (f.stop != null && f.s >= f.stop) { f.s = f.stop; sfx('sab-build'); puff(along(g, f.s).c, 14, 1); if (o.herd) f.back = 1; else { f.gone = 1; puff(along(g, f.s).c, 5, 0); } }
          else if (f.stop == null && f.s >= end) { f.gone = 1; puff(along(g, f.s).c, 8, 0); if (!darkAt.mid && j.mid) { darkAt.mid = 1; sfx('sab-no'); } } });
        ev.forEach(function (e) { if (e.done) return; if (F.some(function (f) { return f.g === e.g && !f.gone && !f.back && f.s >= e.s; })) { e.done = 1; if (!darkAt[e.k]) { darkAt[e.k] = 1; sfx('sab-no'); puff(e.k.split(',').map(Number), 6, 0); } } });
        if (F.every(function (f) { return f.a <= 0; }) || clock > 14) finish(j);
      } };
    }
    function finish(j) {
      run = null; R.charge(q); darkAt = {}; panel(); sfx(j.lost ? 'sab-no' : 'medal'); say(j.lost ? L.lost[j.lost === 1 ? 0 : 1].replace('{n}', j.lost) + (j.mid ? ' ' + L.mid : '') : L.held);
      wait(j.lost ? 2600 : 1900).then(function () {
        if (dead) return; if (R.next(q)) return open(); var n = R.count(q), all = n === q.all; F = []; town.dusk(0); q.phase = 'end'; panel(); sfx(n > q.all / 2 ? 'win' : 'finish'); say(L.end[all ? 0 : n > q.all / 2 ? 1 : 2].replace('{n}', n).replace('{m}', q.all)); $('[data-s="go"]').focus({ preventScroll: true });
      });
    }
    function show() { var b = q.best.at.filter(function (c) { return !q.at[R.key(c)]; })[0]; if (!b) { q.at = {}; b = q.best.at[0]; } if (!b) { say('You already have enough. Let them come.'); return; } tipAt = b; sfx('tap'); say('Try the corner with the gold ring.'); panel(); }
    function bird() { var g = R.bird(q); if (!g) return; sfx('medal'); var gi = q.groups.indexOf(g), a = F.filter(function (f) { return f.g === gi; }); a.slice(g.n).forEach(function (f) { puff(along(g, f.s).c, 12, 1); }); F = F.filter(function (f) { return f.g !== gi || f.k < g.n; }); panel(); say(o.herd ? 'Mithu flaps and squawks, and three of them walk away.' : 'Mithu calls out their own names to them, and three of them stop to remember.'); }

    /* ---- hands ---- */
    function corner(e) { var r = cv.getBoundingClientRect(), best = null, bd = 1e9; R.corners(q.groups).forEach(function (c) { var p = town.spot(c), d = Math.hypot(p[0] - e.clientX, (p[1] - e.clientY) * 1.3); if (d < bd) { bd = d; best = c; } }); void r; return bd < 40 ? best : null; }
    function down(e) { if (q.phase !== 'plan' || e.button > 0) return; e.preventDefault(); cv.focus({ preventScroll: true }); cur = null; var c = corner(e); if (c) tap(c); else say('Tap a white ring. Those are the corners they pass.'); }
    function click(e) { var b = e.target.closest && e.target.closest('button'); if (!b || b.disabled) return; var s = b.getAttribute('data-s'); if (s === 'out') { if (o.out) o.out(); } else if (s === 'bird') bird(); else if (s === 'tip') show(); else if (s === 'go') { if (q.phase === 'plan') charge(); else if (q.phase === 'end') done({ lit: R.count(q), all: q.all }); } }
    host.addEventListener('click', click); cv.addEventListener('pointerdown', down);
    town = T.make(cv, Object.assign({ still: still, bare: 1, busy: 1, wide: 1.13, extra: extra, over: over, pad: function () { return [64, 30]; }, tick: function (dt) {
      t += dt; F.forEach(function (f) { if (f.a < 1 && !f.gone && !f.back) f.a = Math.min(1, f.a + dt * 1.6); if (!run && f.s < f.to) f.s = Math.min(f.to, f.s + dt * 1.5); }); P.forEach(function (p) { p.l += dt; p.z += p.vz * dt; }); P = P.filter(function (p) { return p.l < p.m; }); if (run) run.tick(dt);
    } }, (o.paint || {}).opts || {})); (o.paint || {}).show(town); town.dusk(.12); open(o.first);
    return { get q() { return q; }, get said() { return told; }, get plan() { return plan; }, town: town, out: o.out, ask: null, tap: tap, spot: function (c) { return town.spot(c); },
      key: function (e) {
        var m = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key], r = R.rect(q.st); if (m && q.phase === 'plan') { cur = cur ? [Math.max(r[0] - .5, Math.min(r[2] + .5, cur[0] + m[0])), Math.max(r[1] - .5, Math.min(r[3] + .5, cur[1] + m[1]))] : q.groups[0].path[0].slice(); cv.focus({ preventScroll: true }); if (still) town.draw(); say(R.corners(q.groups).some(function (c) { return R.key(c) === R.key(cur); }) ? q.at[R.key(cur)] ? 'A lantern stands here.' : 'They pass this corner.' : 'Nobody passes this corner.'); return true; }
        if ((e.key === ' ' || e.key === 'Enter') && document.activeElement === cv) { if (cur) tap(cur); return true; } var b = { h: 'tip', m: 'bird', n: 'go' }[e.key.toLowerCase()]; if (b) { b = $('[data-s="' + b + '"]'); if (!b.disabled && !b.hidden) b.click(); return true; } return !!m;
      }, destroy: function () { dead = true; timers.forEach(clearTimeout); town.destroy(); host.removeEventListener('click', click); } };
  }
  W.IND_NAGAR_NIGHT = { make: Night };
})(window);
