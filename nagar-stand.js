/* Sabhyata: the stand at the gate (docs/35). The Grey Army is Vismriti, the Forgetting, in the shape of an army: mist
   in empty armour, nobody's soldiers and nobody's country. Four animals from the seal meet it. Nothing is random: what
   will get through is written over each lane before the child says go, and a lost lamp is a lamp to light again.
   A Katha, our own story: the page says so. Pashupati is called once, comes, and is never steered. */
(function (W) {
  'use strict';
  var B = { view: [[-.99998, .00638, 0, 2.84888], [.00012, .01914, .99982, -6.05243], [.00638, .9998, -.01914, -54.91349]], f: .83333, asp: 1.70316, fw: .56 };
  var DIM = { a: [673, 448, 336.5, 353.7, 2102, 24.723], e: [691, 449, 345.5, 352.3, 2099, 22.787] };
  var N = ['elephant', 'rhino', 'buffalo', 'tiger'], LANES = ['s', 'g', 'w'], LX = { s: 11, g: 2.3, w: -5.6 };
  var POW = { elephant: { shield: 3, runner: 2, arrow: 1, shadow: 1, flood: 2 }, rhino: { shield: 2, runner: 1, arrow: 3, shadow: 1, flood: 0 }, buffalo: { shield: 1, runner: 3, arrow: 2, shadow: 1, flood: 2 }, tiger: { shield: 1, runner: 2, arrow: 1, shadow: 3, flood: 0 } };
  var WHO = { elephant: ['The elephant', 'breaks shields'], rhino: ['The rhino', 'arrows bounce off'], buffalo: ['The buffalo', 'outruns runners'], tiger: ['The tiger', 'sees in the mist'] };
  var FOE = { shield: 'Shield wall', runner: 'Runners', arrow: 'Archers', shadow: 'Mist walkers', flood: 'The flood' }, LANE = { s: 'the stream', g: 'the gate', w: 'the reeds' };
  var WAVES = [{ g: 'runner', w: 'shield' }, { s: 'shadow', g: 'shield' }, { s: 'flood', g: 'shield', w: 'arrow' }];
  var HOME = { elephant: 5.2, tiger: -1.8, rhino: -6.4, buffalo: 10.2 }, HINT = ['Send an animal to meet each line. Lanes turn gold when they are held.', 'The ones that charged must rest. Who is left?', 'The hardest comes last: the army, and the flood with it.'];
  /* what gets through a lane, out of 3. The whole of the battle's arithmetic */
  function left(q, l) { var t = WAVES[q.i][l], n = 3; N.forEach(function (a) { if (q.at[a] === l) n -= q.called ? 3 : Math.max(POW[a][t], q.cubes ? 2 : 0); }); if (l === 'g') n--; return Math.max(0, n); }

  function board(cv, load, still) {
    var g = cv.getContext('2d'), V = B.view, w = 1600, h = 940, t = 0, last = 0, raf = 0, dead = false, rnd = Math.random, A = {}, C = [], P = [], S = { flood: 0, call: 0, fog: 0, lost: 0 }, G = { flood: 0, call: 0, fog: 0, lost: 0 }, sp = { flood: .5, call: .7, fog: .8, lost: 3.2 };
    var LAMP = [[15.3, 1.9, 7.9], [5.6, 1.9, 7.9], [3.2, 1.9, 7.9], [-3.2, 1.9, 7.9], [-5.6, 1.9, 7.9], [-16.2, 1.9, 7.9], [-28.6, 1.9, 7.9]];
    var cl = function (v) { return Math.max(0, Math.min(1, v)); }, ez = function (x) { return x * x * (3 - 2 * x); }, near = function (x, y) { return 3.1 + (x - 3.1) * Math.min(1, (55 - y) / 19); };
    function pj(x, y, z) { var q = V.map(function (r) { return r[0] * x + r[1] * y + r[2] * z + r[3]; }), d = -q[2]; return [(.5 + B.f * q[0] / d) * w, (.5 - B.f * B.asp * q[1] / d) * h, d]; }
    function soft(c0, c1) { var c = document.createElement('canvas'), x, r; c.width = c.height = 128; x = c.getContext('2d'); r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, c0); r.addColorStop(.45, c1); r.addColorStop(1, c1.replace(/[\d.]+\)$/, '0)')); x.fillStyle = r; x.fillRect(0, 0, 128, 128); return c; }
    var MIST = soft('rgba(178,170,190,.55)', 'rgba(150,142,165,.24)'), GOLD = soft('rgba(255,226,150,1)', 'rgba(255,160,50,.30)'), FIRE = soft('rgba(255,214,130,.95)', 'rgba(255,120,30,.22)'), DUST = soft('rgba(196,140,104,.5)', 'rgba(150,96,74,.2)');
    function puff(n, x, y, z, o) { if (still) return; for (var i = 0; i < n; i++) P.push({ x: x + (rnd() - .5) * (o.w || 4), y: y + (rnd() - .5) * 1.5, z: z + rnd() * (o.h || 1.6), vx: rnd() - .5, vz: (o.up || .5) * (.4 + rnd()), s: (o.s || 2.2) * (.6 + rnd() * .8), l: 0, m: 2 * (.6 + rnd() * .8), k: o.k || 0 }); }
    function spr(n, x, y, z, k, a) { var s = DIM[N.indexOf(n) >= 0 ? 'a' : 'e'], im = img('s-' + n); if (!im.ok || a <= 0) return; var p = pj(x, y, z), q = s[5] / p[2] * w / s[4] * k; g.globalAlpha = a; g.drawImage(im, p[0] - s[2] * q, p[1] - s[3] * q, s[0] * q, s[1] * q); g.globalAlpha = 1; }
    function glow(c, x, y, z, r, a) { var p = pj(x, y, z), q = r / p[2] * B.f * w; g.globalAlpha = a; g.drawImage(c, p[0] - q, p[1] - q, q * 2, q * 2); g.globalAlpha = 1; }
    function img(n) { var m = load(n); if (still && !m.ok && !m.ng) { m.ng = 1; m.addEventListener('load', function () { setTimeout(draw, 0); }); } return m; }
    function pic(n, x, y, a, b) { var m = img(n); if (m.ok) g.drawImage(m, x, y, a, b); }
    function mode(m) { g.globalCompositeOperation = m; }
    function draw() {
      if (dead) return; mode('source-over'); g.fillStyle = '#3a2438'; g.fillRect(0, 0, w, h); pic('sky', 0, 0, w, h); var f = img('pash');
      if (S.call > .01 && f.ok) { var e = ez(S.call), y0 = h * .012, ph = h * .97 - y0, pw = ph * f.width / f.height, py = y0 + h * .05 * (1 - S.call) + (still ? 0 : Math.sin(t * .7) * h * .004), px = w * .578 - pw / 2; g.fillStyle = 'rgba(34,18,44,' + .8 * e + ')'; g.fillRect(0, 0, w, h); mode('lighter'); g.globalAlpha = e * .2; g.drawImage(GOLD, px - pw * .45, py - ph * .2, pw * 1.9, ph * 1.4); g.globalAlpha = e * .95; g.drawImage(f, px, py, pw, ph); g.globalAlpha = 1; mode('source-over'); }
      pic('city', 0, 0, w, h); if (S.flood > .01) { g.globalAlpha = ez(cl(S.flood)); pic('flood', 0, 0, w * B.fw, h); g.globalAlpha = 1; }
      if (S.lost > .02) { mode('saturation'); g.fillStyle = 'rgba(128,128,128,' + cl(S.lost / 9 * .85) + ')'; g.fillRect(0, 0, w, h); mode('source-over'); }
      if (S.call > .01) { mode('lighter'); g.globalAlpha = .13 * ez(S.call); g.drawImage(GOLD, w * -.1, h * .2, w * 1.3, h * 1.1); g.globalAlpha = 1; mode('source-over'); }
      var out = Math.round(S.lost / 9 * LAMP.length); mode('lighter'); LAMP.forEach(function (l, i) { if (i * 3 % LAMP.length >= out) glow(FIRE, l[0], l[1], l[2], 1.5 + (still ? 0 : .16 * Math.sin(t * 9 + i * 2) + .12 * Math.sin(t * 23 + i)), .62); }); mode('source-over');
      LAMP.forEach(function (l, i) { if (i * 3 % LAMP.length < out) { glow(MIST, l[0], l[1], l[2] - .3, 1.7, 1); glow(MIST, l[0], l[1], l[2] - .6, 1.3, 1); } });
      var Q = []; N.forEach(function (n) { var a = A[n]; if (a) Q.push([a.y, function () { if (a.glow > .02) { mode('lighter'); glow(GOLD, a.x, a.y - .3, 1.8, 4.6, a.glow * .55); mode('source-over'); } spr(n, a.x, a.y, a.run ? Math.abs(Math.sin(t * 9 + a.x)) * .22 : 0, 1, a.a); }]); });
      C.forEach(function (c) { Q.push([c.y, function () { spr(c.t, near(c.x, c.y) + (still ? 0 : Math.sin(t * .8 + c.o) * .06), c.y, still ? 0 : Math.abs(Math.sin(t * (c.go ? 4.4 : .9) + c.o)) * (c.go ? .1 : .03), .86, c.a); }]); });
      P.forEach(function (p) { Q.push([p.y, function () { var k = p.l / p.m, a = Math.sin(Math.PI * cl(k)); if (p.k === 1) { mode('lighter'); glow(GOLD, p.x, p.y, p.z, p.s * .12, a * .9); mode('source-over'); } else glow(p.k === 2 ? DUST : MIST, p.x, p.y, p.z, p.s * (1 + k), a * .64); }]); });
      Q.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (q) { q[1](); });
      if (S.fog > .01) for (var i = 0; i < 9; i++) glow(MIST, (i * 5.3 + t * (.25 + i % 3 * .12)) % 40 - 17, 41 + i % 4 * 1.6, .7 + i % 3 * .5, 4.4, S.fog * .62);
    }
    function ease(o, dt) { if (!o.to) return; Object.keys(o.to).forEach(function (k) { var d = o.to[k] - o[k], m = (o.sp && o.sp[k] || (k === 'a' || k === 'glow' ? 1.8 : 7)) * dt; if (Math.abs(d) <= m) { o[k] = o.to[k]; delete o.to[k]; if (o.end && !Object.keys(o.to).length) { var f = o.end; o.end = 0; f(); } } else o[k] += Math.sign(d) * m; }); }
    function step(dt) {
      t += dt; Object.keys(S).forEach(function (k) { var d = G[k] - S[k], m = sp[k] * dt; S[k] = Math.abs(d) < m ? G[k] : S[k] + Math.sign(d) * m; }); N.forEach(function (n) { if (A[n]) ease(A[n], dt); }); C.forEach(function (c) { ease(c, dt); }); C = C.filter(function (c) { return !(c.dead && c.a <= 0); });
      P.forEach(function (p) { p.l += dt; p.x += p.vx * dt; p.z += p.vz * dt; }); P = P.filter(function (p) { return p.l < p.m; }); if (S.call > .3 && rnd() < dt * 26) P.push({ x: (rnd() - .5) * 34, y: 8 + rnd() * 30, z: rnd() * 5, vx: (rnd() - .5) * .5, vz: .5 + rnd(), s: 1 + rnd() * 2.4, l: 0, m: 2 + rnd() * 3, k: 1 });
    }
    function settle() { if (!still) return; Object.assign(S, G); N.map(function (n) { return A[n]; }).concat(C).forEach(function (o) { if (o) { Object.assign(o, o.to || {}); o.to = {}; if (o.end) { var f = o.end; o.end = 0; f(); } } }); C = C.filter(function (c) { return !c.dead; }); draw(); }
    function loop(n) { if (dead) return; raf = W.requestAnimationFrame(loop); if (n - last < 20) return; step(Math.min(.05, (n - last) / 1000 || 0)); last = n; draw(); }
    function size() { var r = cv.getBoundingClientRect(); if (r.width < 2) return; w = cv.width = Math.min(1600, Math.max(640, Math.round(r.width * Math.min(2, W.devicePixelRatio || 1)))); h = cv.height = Math.round(w / B.asp); draw(); }
    size(); W.addEventListener('resize', size); if (!still) raf = W.requestAnimationFrame(loop);
    return {
      draw: draw, set: function (o) { Object.assign(G, o); settle(); },
      beast: function (n, o) { var a = A[n] || (A[n] = { x: 0, y: 20, a: 0, glow: 0, to: {} }); if (o.jump) { Object.assign(a, o.jump); a.to = {}; } if (o.to) a.to = Object.assign({}, a.to, o.to); if (o.sp) a.sp = o.sp; if ('run' in o) a.run = o.run; if ('end' in o) a.end = o.end; settle(); },
      wave: function (L) { C = []; LANES.forEach(function (l) { if (L[l] && L[l] !== 'flood') for (var r = 0; r < 3; r++) C.push({ lane: l, r: r, t: L[l], x: LX[l] + (rnd() - .5) * .4, y: 50 + r * 1.2, a: L[l] === 'shadow' ? .82 : 1, o: rnd() * 6, go: 1, to: { y: 36.6 + r * 2.3 }, sp: { y: 6.5 - r * .4 } }); }); settle(); },
      march: function () { C.forEach(function (c) { c.to = { y: 35.4 + c.r * 2 }; c.sp = { y: 1.4 }; }); },
      fall: function (l, n) { var k = 0; C.forEach(function (c) { if (c.lane === l && !c.dead && k < n) { k++; c.dead = 1; c.to = { a: 0, y: c.y + 2 }; c.sp = { a: 1.1, y: 3 }; puff(12, near(c.x, c.y), c.y - .2, .3, { w: 5, s: 1.9, h: 2, up: .9 }); puff(26, near(c.x, c.y), c.y, .4, { w: 5, k: 1, s: 1.7, up: 1.8, h: 2 }); } }); settle(); },
      pass: function (l) { C.forEach(function (c) { if (c.lane === l && !c.dead) { c.dead = 1; c.to = { a: 0, y: 19 }; c.sp = { a: .42, y: 8 }; puff(9, c.x, 28, .5, { w: 5, s: 2.6 }); } }); settle(); },
      dust: function (x, y) { puff(7, x, y, .1, { w: 3, k: 2, s: 1.3, h: .4, up: .3 }); }, spark: function (x) { puff(26, x, 33, .5, { w: 3, k: 1, s: 1.8, h: 3, up: 1.6 }); },
      spot: function (l) { var p = pj(LX[l], 34, 6.2); return [p[0] / w, p[1] / h]; }, destroy: function () { dead = true; W.cancelAnimationFrame(raf); W.removeEventListener('resize', size); }
    };
  }

  /* o: { still, sfx, seal, cubes, easy, out } → done(lamps of 9) */
  function Stand(host, o, done) {
    var q, run = 0, dead = false, timers = [], still = o.still, T = W.IND_NAGAR_TOWN;
    host.innerHTML = '<div class="ng-st"><div class="ng-stpic"><button class="ng-ib ng-out" data-s="out" aria-label="Leave the stand"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><canvas aria-hidden="true"></canvas><div class="ng-lanes"></div><p class="ng-chg"></p></div><div class="ng-side ng-stside"><p class="ng-lampn"></p><p class="ng-say" aria-live="polite"></p><div class="ng-beasts"></div><div class="ng-row"><button class="ng-b" data-s="call"></button><button class="ng-b" data-s="wake"></button></div><button class="ng-go" data-s="go"></button></div></div>';
    var $ = function (c) { return host.querySelector(c); }, bd = board($('canvas'), T.img, still);
    function wait(ms) { return new Promise(function (r) { timers.push(setTimeout(r, still ? 60 : ms)); }); }
    function free(a) { return q.tired.indexOf(a) < 0; }
    function say(x) { $('.ng-say').textContent = x; }
    function lay() { N.forEach(function (a) { var l = q.at[a], m = N.filter(function (b) { return q.at[b] === l; }), i = m.indexOf(a), n = m.length; bd.beast(a, { to: l ? { x: LX[l] + (i - (n - 1) / 2) * 3.1, y: 28 - Math.abs(i - (n - 1) / 2) * .6, a: 1 } : { x: HOME[a], y: 15.5, a: free(a) ? 1 : .45 }, sp: { x: 13, y: 13 }, run: still ? 0 : 1, end: function () { bd.beast(a, { run: 0 }); } }); }); }
    function next() { q.pick = N.filter(function (a) { return free(a) && !q.at[a]; })[0] || N.filter(free)[0]; }
    function draw() {
      var on = q.phase === 'plan', foc = document.activeElement && host.contains(document.activeElement) ? document.activeElement.getAttribute('data-k') : null;
      $('.ng-beasts').innerHTML = N.map(function (a, i) { var t = !free(a), l = q.at[a]; return '<button class="ng-beast" data-k="b' + i + '" data-a="' + a + '" aria-pressed="' + (q.pick === a && on) + '"' + (t || !on ? ' disabled' : '') + '><img src="' + T.path + 'b-' + a + '.webp" alt=""><span><b>' + WHO[a][0] + '</b><small>' + (t ? 'is resting' : l ? 'holds ' + LANE[l] : WHO[a][1]) + '</small></span></button>'; }).join('');
      $('.ng-lanes').innerHTML = LANES.filter(function (l) { return on && WAVES[q.i][l]; }).map(function (l) { var n = left(q, l), p = bd.spot(l), t = FOE[WAVES[q.i][l]]; return '<button class="ng-lane' + (n ? '' : ' ok') + '" data-k="l' + l + '" data-l="' + l + '" style="left:clamp(72px,calc(' + (p[0] * 100).toFixed(1) + '% * var(--k) - var(--o)),calc(100% - 72px));top:' + (p[1] * 100).toFixed(1) + '%" aria-label="' + t + ' at ' + LANE[l] + '. ' + (n ? n + ' of 3 get through' : 'Held') + '. Send ' + (q.pick ? WHO[q.pick][0].toLowerCase() : 'an animal') + ' here"><b>' + t + '</b><span>' + (n ? n + ' get through' : 'Held') + '</span></button>'; }).join('');
      $('.ng-lampn').innerHTML = '<b>' + q.lamps + '</b> of 9 lamps lit'; $('.ng-chg').textContent = q.phase === 'end' ? 'The mist has gone' : 'Charge ' + (q.i + 1) + ' of ' + q.n;
      var c = $('[data-s="call"]'), w = $('[data-s="wake"]'), go = $('[data-s="go"]'); c.disabled = !on || q.call; c.innerHTML = '<b>Call Pashupati</b><small>' + (q.call ? 'He has come and gone' : 'Once. All four, at full strength') + '</small>';
      w.hidden = !o.seal; w.disabled = !on || q.woke || !q.tired.length; w.innerHTML = '<b>Use the seal</b><small>' + (q.woke ? 'Used' : q.tired.length ? 'Wakes one tired animal, once' : 'Nobody is tired yet') + '</small>';
      go.textContent = q.phase === 'end' ? 'Back to the city' : on ? 'Let them come' : 'Hold on…'; go.disabled = q.phase === 'run'; if (foc) { var f = host.querySelector('[data-k="' + foc + '"]'); if (f && !f.disabled) f.focus({ preventScroll: true }); }
    }
    function open() { bd.wave(WAVES[q.i]); bd.set({ flood: WAVES[q.i].s === 'flood' ? .85 : 0, fog: 1 }); q.at = {}; next(); q.phase = 'plan'; lay(); say(HINT[q.i]); draw(); }
    function charge() {
      var L = WAVES[q.i], res = LANES.filter(function (l) { return L[l]; }).map(function (l) { return [l, left(q, l)]; }), lost = Math.min(q.lamps, res.reduce(function (a, r) { return a + r[1]; }, 0));
      q.phase = 'run'; draw(); say('Here they come.'); bd.march(); o.sfx('sab-turn');
      wait(700).then(function () { if (dead) return; N.forEach(function (a) { if (q.at[a]) { bd.beast(a, { to: { y: 34.6 }, sp: { y: 11 }, run: 1 }); if (!still) for (var k = 0; k < 5; k++) timers.push(setTimeout(bd.dust, k * 110, LX[q.at[a]], 28 + k * 1.3)); } }); return wait(620); })
        .then(function () { if (dead) return; res.forEach(function (r) { if (L[r[0]] === 'flood') bd.set({ flood: r[1] / 3 * .85 }); else bd.fall(r[0], 3 - r[1]); bd.spark(LX[r[0]]); }); o.sfx('sab-build'); return wait(900); })
        .then(function () { if (dead) return; res.forEach(function (r) { if (r[1]) bd.pass(r[0]); }); N.forEach(function (a) { bd.beast(a, { run: 0 }); }); q.lamps -= lost; return wait(lost ? 700 : 10); })
        .then(function () { if (dead) return; bd.set({ lost: 9 - q.lamps }); draw(); o.sfx(lost ? 'sab-no' : 'sab-wake'); say(lost ? lost + (lost === 1 ? ' lamp goes dark, and with it ' : ' lamps go dark, and with them ') + (['', 'a song', 'two songs', 'the names of three streets'][lost] || 'a whole street of names') + '.' : 'Held. Not one lamp went out.'); return wait(1900); })
        .then(function () {
          if (dead) return; q.tired = q.called ? [] : N.filter(function (a) { return q.at[a]; }); q.called = false; N.forEach(function (a) { bd.beast(a, { to: { glow: 0 } }); }); bd.set({ call: 0 }); if (++q.i < q.n) return open();
          q.i = q.n - 1; q.at = {}; q.tired = []; q.phase = 'end'; bd.set({ fog: 0, flood: 0 }); lay(); draw(); say(q.lamps === 9 ? 'Every lamp is lit. The whole city will remember tonight.' : q.lamps > 4 ? 'The gate held, with ' + q.lamps + ' lamps. In the morning people come to light the others again.' : 'Few lamps are left, but the city stands. You can meet them again whenever you like, knowing more.'); $('[data-s="go"]').focus({ preventScroll: true });
        });
    }
    function click(e) {
      var b = e.target.closest && e.target.closest('button'); if (!b || b.disabled) return; var a = b.getAttribute('data-a'), l = b.getAttribute('data-l'), s = b.getAttribute('data-s');
      if (a) { if (q.at[a]) { delete q.at[a]; lay(); } q.pick = a; o.sfx('tap'); draw(); }
      else if (l) send(l); else if (s === 'go') { if (q.phase === 'end') done(q.lamps); else if (q.phase === 'plan') charge(); }
      else if (s === 'out') { if (o.out) o.out(); }
      else if (s === 'call') { q.call = q.called = true; q.tired = []; bd.set({ call: 1 }); N.forEach(function (x) { bd.beast(x, { to: { glow: 1 } }); }); lay(); next(); say('Pashupati is here. For this one charge all four animals stand at full strength.'); o.sfx('unlock'); draw(); }
      else if (s === 'wake') { var x = q.tired.pop(); q.woke = true; q.pick = x; bd.beast(x, { to: { glow: 1 } }); lay(); say(WHO[x][0] + ' wakes.'); o.sfx('medal'); draw(); }
    }
    function send(l) { if (q.phase !== 'plan' || !q.pick || !WAVES[q.i][l]) return; q.at[q.pick] = l; o.sfx('sab-road'); lay(); next(); draw(); }
    host.addEventListener('click', click);
    q = { i: 0, n: o.easy ? 2 : 3, at: {}, tired: [], lamps: 9, call: false, called: false, woke: false, cubes: o.cubes, phase: 'plan', pick: 'elephant' }; N.forEach(function (a) { bd.beast(a, { jump: { x: HOME[a], y: 15.5, a: 1, glow: 0 } }); }); open();
    return { get q() { return q; }, out: o.out, key: function (e) { var i = '1234'.indexOf(e.key), l = { ArrowLeft: 's', ArrowUp: 'g', ArrowDown: 'g', ArrowRight: 'w' }[e.key]; if (i >= 0 && e.key) { var b = host.querySelector('[data-a="' + N[i] + '"]'); if (b && !b.disabled) b.click(); return true; } if (l) { send(l); return true; } return false; }, destroy: function () { dead = true; timers.forEach(clearTimeout); bd.destroy(); host.removeEventListener('click', click); } };
  }
  W.IND_NAGAR_STAND = { make: Stand, left: left, WAVES: WAVES, POW: POW };
})(window);
