/* Sabhyata, age eleven: the walk to the sea (docs/35). It is live, and it is about rhythm and memory: the road plays eight steps, and the child
   plays the same eight, with two hands (a drum and a pair of cymbals). The beats lie on the road and come to the ring under the drummer's feet;
   plain road is theirs, gold cloth is yours. Every village that joins adds one beat. Later the marks lose their colour, then they are gone. When
   the hand is wrong the line falls out of step, and walks on: nobody is hurt, nobody hits back, and there is nobody to fight. A late telephone is
   allowed for. It can be stopped at any moment. The rules are nagar-walk.js. The words are in data-nagar.js, STANDS[11]. */
(function (W) {
  'use strict';
  var R = W.IND_NAGAR_WALK, STEP = .42, WIDE = 18, HIGH = 7.3, FLOOR = 1.05, EL = Math.sin(16 * Math.PI / 180), LANE = -1.02, HALF = .76, GOOD = '#5BE3A1', BAD = '#FF6B57', GOLD = '#FFC233', INK = '#14161A';
  var KIND = ['a', 'c', 'b', 'e', 'f', 'a', 'd', 'b', 'g', 'f', 'a', 'e', 'c', 'b', 'd', 'a', 'f', 'g'], AIR = [null, null, null, '#8E93C4', '#FFE2C4'];
  function cl(v) { return Math.max(0, Math.min(1, v)); }
  function ez(v) { v = cl(v); return v * v * (3 - 2 * v); }

  function board(cv, load) {
    var g = cv.getContext('2d'), A = W.IND_NAGAR_ART.k11, w = 0, h = 0, u = 1, dpr = 1, q = null, t = 0, view = {}, ppl = [], fx = [], sheet = {}, tail = 0, tailTo = 0, hop = 0, beat = {}, dist = 0;
    function img(n) { var m = load('n11/' + n); if (!m.ok && !m.ng) { m.ng = 1; m.addEventListener('load', function () { setTimeout(draw, 0); }); } return m; }
    function X(x) { return w * (w > h * 1.3 ? .40 : .38) + x * u; } function Y(y, z) { return h - (FLOOR + (y || 0) * EL + (z || 0)) * u; }
    /* the people, in the light of the hour */
    function kit(d) { var m = img('kit'); if (!m.ok) return null; if (!AIR[d]) return m; if (!sheet[d]) { var c = sheet[d] = document.createElement('canvas'), x = c.getContext('2d'); c.width = m.naturalWidth; c.height = m.naturalHeight; x.drawImage(m, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = AIR[d]; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0); } return sheet[d]; }
    function who(m, n, x, y, up, a) { var c = A.c[n]; if (!c) return; var k = u / A.k, px = X(x), py = Y(y) - (up || 0) * u; if (px < -u || px > w + u) return; g.globalAlpha = .30 * (a == null ? 1 : a); g.fillStyle = '#1a1208'; g.beginPath(); g.ellipse(px + .06 * u, Y(y), .30 * u, .085 * u, 0, 0, 6.3); g.fill(); g.globalAlpha = a == null ? 1 : a; g.drawImage(m, c[0], c[1], c[2], c[3], px - c[4] * k, py - c[5] * k, c[2] * k, c[3] * k); g.globalAlpha = 1; }
    function fr(p) { return ((Math.floor(p * 8) % 8) + 8) % 8; }
    /* a beat: the skin of a drum, or a cymbal; never told by colour alone */
    function mark(x, y, r, hand, how, a) {
      var ry = r * .62; g.save(); g.translate(x, y); g.globalAlpha = a == null ? 1 : a;
      if (how === 'ring') { g.beginPath(); g.ellipse(0, 0, r * .86, ry * .86, 0, 0, 6.3); g.lineWidth = r * .26; g.strokeStyle = INK; g.stroke(); g.lineWidth = r * .14; g.strokeStyle = '#fff'; g.stroke(); g.restore(); return; }
      g.fillStyle = 'rgba(20,12,4,.42)'; g.beginPath(); g.ellipse(r * .10, ry * .26, r * 1.04, ry * 1.04, 0, 0, 6.3); g.fill();
      if (hand === 'L') { g.fillStyle = '#6E1B0C'; g.beginPath(); g.ellipse(0, 0, r, ry, 0, 0, 6.3); g.fill(); g.fillStyle = '#F4E6C6'; g.beginPath(); g.ellipse(0, -ry * .07, r * .80, ry * .78, 0, 0, 6.3); g.fill(); g.fillStyle = '#1B1310'; g.beginPath(); g.ellipse(0, -ry * .07, r * .36, ry * .35, 0, 0, 6.3); g.fill(); }
      else { var f = g.createRadialGradient(-r * .3, -ry * .5, r * .05, 0, 0, r); f.addColorStop(0, '#FFF6CF'); f.addColorStop(.45, '#F2B632'); f.addColorStop(1, '#9A5A0C'); g.fillStyle = f; g.beginPath(); g.ellipse(0, 0, r, ry, 0, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(110,60,6,.55)'; g.lineWidth = Math.max(1, r * .05); [.78, .58].forEach(function (k) { g.beginPath(); g.ellipse(0, 0, r * k, ry * k, 0, 0, 6.3); g.stroke(); }); g.fillStyle = '#FFE9A2'; g.beginPath(); g.ellipse(0, -ry * .10, r * .27, ry * .30, 0, 0, 6.3); g.fill(); }
      if (how === 'hit') { g.lineWidth = r * .22; g.strokeStyle = GOOD; g.beginPath(); g.ellipse(0, 0, r * 1.08, ry * 1.08, 0, 0, 6.3); g.stroke(); } if (how === 'miss') { g.lineCap = 'round'; [[INK, .46], [BAD, .26]].forEach(function (z) { g.lineWidth = r * z[1]; g.strokeStyle = z[0]; g.beginPath(); g.moveTo(-r * .62, -ry * .62); g.lineTo(r * .62, ry * .62); g.moveTo(r * .62, -ry * .62); g.lineTo(-r * .62, ry * .62); g.stroke(); }); }
      g.restore();
    }
    /* a label under the cloth: it stays on the screen for as long as its piece of road does */
    function tag(x, x1, txt, bg, fg) { var f = Math.max(14 * dpr, .19 * u), y = Y(LANE - HALF) + f * 1.75; g.font = '800 ' + f + 'px "Hanken Grotesk",system-ui,sans-serif'; var a = g.measureText(txt).width + f * 1.1, b = f * 1.55; if (x + a > w) return; if (x + a > x1) x = x1 - a; if (x + a < 0) return; g.fillStyle = bg; g.beginPath(); if (g.roundRect) g.roundRect(x, y - b, a, b, b / 2); else g.rect(x, y - b, a, b); g.fill(); g.fillStyle = fg; g.textBaseline = 'middle'; g.fillText(txt, x + f * .55, y - b / 2 + f * .04); }
    function cloth(x0, x1, a, b, col) { if (x1 < 0 || x0 > w) return; g.fillStyle = col; g.fillRect(x0, Y(a), x1 - x0, Y(b) - Y(a)); }
    function draw() {
      if (w < 2 || !q) return; var d = q.i, s = q.R ? R.steps(q, t) : 0, run = view.phase === 'run' || view.phase === 'pause', D = s * STEP, sk = img('s' + (d + 1)), rd = img('r' + (d + 1)), m = kit(d), i, now, see = R.see(q);
      g.fillStyle = '#9CC4DE'; g.fillRect(0, 0, w, h); if (sk.ok) { var kw = Math.max(w * 1.25, h * 1.5), kh = kw * sk.naturalHeight / sk.naturalWidth, off = (kw - w) * cl(q.end ? t / q.end : 0); g.drawImage(sk, -off, Math.min(0, Y(0, 4.4) - kh * .96), kw, kh); }
      if (rd.ok) { var tw = WIDE * u, x0 = -((dist + D) * u % tw); x0 += X(0) - 9 * u; while (x0 > 0) x0 -= tw; for (; x0 < w; x0 += tw) g.drawImage(rd, x0, h - HIGH * u, tw + 1, HIGH * u); }
      /* gold cloth on the road where it is the child's turn */
      if (run) q.R.forEach(function (z) {
        var n0 = R.BAR + z.r * 2 * R.BAR, a = X((n0 + R.BAR - .5 - s) * STEP + .06), b = X((n0 + 2 * R.BAR - .5 - s) * STEP + .06), c = X((n0 - .5 - s) * STEP + .06), k; if (b < 0 || c > w) return;
        cloth(a, b, LANE + HALF, LANE - HALF, z.held ? 'rgba(91,227,161,.62)' : z.held === false ? 'rgba(255,107,87,.50)' : 'rgba(255,194,51,.80)'); cloth(a, b, LANE + HALF, LANE + HALF - .08, INK); cloth(a, b, LANE - HALF + .08, LANE - HALF, INK); cloth(c, a, LANE + HALF, LANE - HALF, 'rgba(20,14,8,.40)');
        g.fillStyle = 'rgba(20,22,26,.55)'; for (k = 0; k < R.BAR; k++) { g.beginPath(); g.ellipse(X((n0 + R.BAR + k - s) * STEP + .06), Y(LANE), .030 * u, .02 * u, 0, 0, 6.3); g.fill(); }
        if (t < z.end) { if (t < z.you) tag(Math.max(c, 8 * dpr), a - 8 * dpr, view.D.listen, INK, '#fff'); tag(Math.max(a, 8 * dpr), b, view.D.yours, GOLD, INK); }
      });
      if (run) { var r = .196 * u, z = q.B.filter(function (b) { return Math.abs(b.t - t) < 6; }); z.forEach(function (b) { var n = R.BAR + b.r * 2 * R.BAR + b.k + (b.you ? R.BAR : 0), x = X((n - s) * STEP + .06), y = Y(LANE); if (x < -r * 2 || x > w + r * 2) return; if (!b.you) { if (b.fresh) { g.strokeStyle = '#fff'; g.lineWidth = r * .24; g.beginPath(); g.ellipse(x, y, r * 1.32, r * .84, 0, 0, 6.3); g.stroke(); } return mark(x, y, r, b.hand, b.t < t ? 'hit' : '', b.t < t ? .55 : 1); } if (b.done) return mark(x, y, r, b.hand, b.done > 0 ? 'hit' : 'miss'); if (see === 2) mark(x, y, r, b.hand); else if (see === 1) mark(x, y, r, b.hand, 'ring'); }); }
      /* the ring under the drummer's feet: this is where, and this is when */
      var pu = run ? 1 - (s % 2) / 2 : 0, rx = X(.06), ry = Y(LANE); if (run) [[INK, .115], [view.flash > 0 ? (view.ok ? GOOD : BAD) : '#fff', .065]].forEach(function (z) { g.beginPath(); g.ellipse(rx, ry, (.285 + .025 * pu * pu) * u, (.19 + .014 * pu * pu) * u, 0, 0, 6.3); g.lineWidth = z[1] * u; g.strokeStyle = z[0]; g.stroke(); });
      if (!m) return;
      /* everybody, the ones furthest from us first */
      var walk = run || view.phase === 'end' ? s / 4 : .25, L = ppl.map(function (p, k) { var c = Math.floor(k / 4), row = [1, 3, 0, 2][k % 4], j = ez(p.j), bx = -.74 - c * .60 - (row % 2) * .27 + ((k * 37) % 7 - 3) * .02, x = bx - tail * (.7 + c * .12) * ez((c + 1) / 2), y = .02 + row * .46, sx = p.at - D, sy = 2.35 + (k % 2) * .5; return { n: p.k, x: sx + (x - sx) * j, y: sy + (y - sy) * j, ph: j < .02 ? .25 : walk + (row % 2 ? .5 : 0) + tail * (.13 + (k * 5 % 8) / 8) }; });
      L.push({ n: 'bapu', x: 1.02, y: .62, ph: walk }, { n: 'me', x: 0, y: -.22, ph: walk, me: 1 }); L.sort(function (a, b) { return b.y - a.y; });
      L.forEach(function (p) { var st = p.me && view.hand && view.press > 0 ? view.hand.toLowerCase() : ''; who(m, p.n + fr(p.ph) + st, p.x, p.y, hop > 0 && !p.me && p.n !== 'bapu' ? Math.abs(Math.sin(hop * 9 + p.x)) * .10 * hop : 0); });
      fx.forEach(function (f) { var k = f.t / f.T; g.globalAlpha = 1 - k; if (f.k === 'dust') { g.fillStyle = 'rgba(214,180,130,.8)'; g.beginPath(); g.ellipse(X(f.x) - k * u * .3, Y(f.y) - k * u * .25, (.08 + .20 * k) * u, (.05 + .13 * k) * u, 0, 0, 6.3); g.fill(); } else { g.strokeStyle = f.c; g.lineWidth = .06 * u * (1 - k); g.beginPath(); g.ellipse(rx, ry, (.26 + .5 * k) * u, (.17 + .34 * k) * u, 0, 0, 6.3); g.stroke(); } g.globalAlpha = 1; });
      if (run && t < q.R[0].call) { now = Math.ceil((q.R[0].call - t) / R.slot(q, 0) / 2); g.font = '900 ' + Math.round(.95 * u) + 'px "Hanken Grotesk",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = .16 * u; g.strokeStyle = INK; g.strokeText(now, w / 2, h * .24); g.fillStyle = '#fff'; g.fillText(now, w / 2, h * .24); g.textAlign = 'left'; }
    }
    function size() { var r = cv.getBoundingClientRect(); if (r.width < 2) return; dpr = Math.min(2, W.devicePixelRatio || 1); w = cv.width = Math.round(r.width * dpr); h = cv.height = Math.round(r.height * dpr); u = Math.max(h / 5.9, w / 8.4); if (h / u > HIGH - .02) u = h / (HIGH - .02); draw(); }
    var ro = W.ResizeObserver ? new W.ResizeObserver(size) : null; if (ro) ro.observe(cv); else W.addEventListener('resize', size);
    return {
      set: function (Q, v) { q = Q; view = v; }, time: function (x) { t = x; }, draw: draw, size: size, load: function (n) { img('s' + n); img('r' + n); },
      /* the line as it is when a stretch begins */
      crowd: function (n) { ppl = []; for (var i = 0; i < n; i++) ppl.push({ k: KIND[i % KIND.length], j: 1, at: 0 }); tail = tailTo = 0; fx = []; hop = 0; },
      /* two more stand by the road, where the round will end */
      wait: function (at) { for (var i = 0; i < 2; i++) ppl.push({ k: KIND[ppl.length % KIND.length], j: 0, at: at * STEP + .5 + i * .55, go: 0 }); },
      join: function (ok) { ppl.forEach(function (p) { if (p.j < 1) p.go = 1; }); tailTo = ok ? 0 : 1; if (ok) hop = 1; else for (var i = 0; i < 5; i++) fx.push({ k: 'dust', x: -1.0 - i * .4, y: .2 + i % 3 * .5, t: -i * .05, T: .9 }); },
      pop: function (c) { fx.push({ k: 'ring', c: c, t: 0, T: .38 }); },
      move: function (d) { tail += (tailTo - tail) * (1 - Math.exp(-d * 2.2)); hop = Math.max(0, hop - d * .9); ppl.forEach(function (p) { if (p.go && p.j < 1) p.j = Math.min(1, p.j + d / 1.3); }); fx = fx.filter(function (f) { f.t += d; return f.t < f.T; }).map(function (f) { return f; }); },
      settle: function () { tail = tailTo; hop = 0; fx = []; ppl.forEach(function (p) { if (p.go) p.j = 1; }); }, get people() { return ppl.length; }, get tail() { return tailTo; }, spot: function (hand) { var r = cv.getBoundingClientRect(); return [r.left + r.width * (hand === 'L' ? .25 : .75), r.top + r.height * .5]; },
      destroy: function () { if (ro) ro.disconnect(); else W.removeEventListener('resize', size); }
    };
  }

  var BACK = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  var PIC = { L: '<svg viewBox="0 0 64 44" width="58" height="40" aria-hidden="true"><ellipse cx="32" cy="24" rx="30" ry="18" fill="#6E1B0C"/><ellipse cx="32" cy="22" rx="24" ry="14" fill="#F4E6C6"/><ellipse cx="32" cy="22" rx="11" ry="6.4" fill="#1B1310"/></svg>', H: '<svg viewBox="0 0 64 44" width="58" height="40" aria-hidden="true"><ellipse cx="32" cy="24" rx="30" ry="18" fill="#B06A10"/><ellipse cx="32" cy="22" rx="29" ry="17" fill="#F2B632"/><ellipse cx="32" cy="22" rx="20" ry="11.6" fill="none" stroke="#9A5A0C" stroke-width="1.6"/><ellipse cx="32" cy="20.5" rx="8.5" ry="5.4" fill="#FFF1BC"/></svg>' };

  function Stand(host, o, done) {
    var T = W.IND_NAGAR_TOWN, D = o.D, still = o.still, q = R.start(o), phase = 'plan', dead = false, told = '', tries = 0, bd, morning = null, tall = [], raf = 0, t = 0, base = 0, last = 0, foot = -1, played = {}, waited = {}, v = { D: D, phase: 'plan', flash: 0, press: 0, hand: '' };
    host.innerHTML = '<div class="ng-st ng-st4 ng-st1 ng-st05 ng-st11"><div class="ng-rain ng-field"><canvas tabindex="0" role="application" aria-label="' + D.aria + '"></canvas><button class="ng-ib ng-out" data-s="out" aria-label="Leave the road">' + BACK + '</button></div><div class="ng-side ng-stside"><h2 class="ng-nm">' + D.name + '</h2><div class="ng-hd"><p class="ng-lampn"></p><p class="ng-ch"></p></div><p class="ng-say" aria-live="polite"></p><p class="ng-rd" role="img"></p><div class="ng-pads"><button data-hand="L" data-k="L">' + PIC.L + '<b>' + D.hands[0] + '</b><small>' + D.press[0] + '</small></button><button data-hand="H" data-k="H">' + PIC.H + '<b>' + D.hands[1] + '</b><small>' + D.press[1] + '</small></button></div><div class="ng-do"><button class="ng-b" data-s="ask" data-k="ask"></button><button class="ng-b" data-s="slow" data-k="slow"></button><button class="ng-go" data-s="go" data-k="go"></button></div></div></div>';
    var $ = function (c) { return host.querySelector(c); }, cv = $('canvas'), pads = [].slice.call(host.querySelectorAll('.ng-pads button'));
    function sfx(k) { o.sfx(k); } function say(x) { if (x === told) return; told = x; $('.ng-say').textContent = x; if (o.say) o.say(x); } function drum(k, a) { if (W.IND_SFX && W.IND_SFX.drum) W.IND_SFX.drum(k, a); }
    function panel() {
      var run = phase === 'run', after = phase === 'after', end = phase === 'end', plan = phase === 'plan', lost = after && q.over.lost, foc = document.activeElement && host.contains(document.activeElement) ? document.activeElement.getAttribute('data-k') : null, f;
      $('.ng-lampn').innerHTML = '<b>' + q.lamps + '</b> of 9 lamps lit'; $('.ng-ch').textContent = end ? '' : 'Part ' + (q.i + 1) + ' of ' + q.n; rounds();
      $('.ng-pads').hidden = after || end; $('.ng-pads').classList.toggle('one', q.i === 0);
      var a = $('[data-s="ask"]'), s = $('[data-s="slow"]'), go = $('[data-s="go"]'), own = q.i > 3 && !tries; a.hidden = run || phase === 'pause' || end || after && !lost || plan && R.day(q).see === 2; a.disabled = plan && own; a.innerHTML = after ? 'This part again' : (q.show ? D.shown : D.show) + (own ? '<small>After one try</small>' : ''); a.setAttribute('aria-pressed', !!(plan && q.show)); a.classList.toggle('on', !!(plan && q.show));
      s.hidden = run || phase === 'pause' || end || after && !lost; s.innerHTML = q.slow ? D.slowed : D.slow; s.setAttribute('aria-pressed', !!q.slow); s.classList.toggle('on', !!q.slow);
      go.innerHTML = end ? 'Back to the city' : after ? (q.i + 1 < q.n ? 'Walk on' : 'See what came of it') + (lost ? '<small>' + D.leave[lost === 1 ? 0 : 1].replace('{n}', lost) + '</small>' : '') : run ? 'Stop for a moment' : plan ? D.go + '<small>' + D.touch + '</small>' : 'Go on' + '<small>' + D.back + '</small>'; go.classList.toggle('wait', !!lost || run); v.phase = phase;
      var sd = $('.ng-stside'), up = W.innerHeight > W.innerWidth; if (up !== tall[0] || W.innerWidth !== tall[1]) tall = [up, W.innerWidth, 0]; sd.style.minHeight = ''; if (up) { tall[2] = Math.min(W.innerHeight * .5, Math.max(tall[2], sd.offsetHeight)); sd.style.minHeight = tall[2] + 'px'; }
      if (foc) { f = host.querySelector('[data-k="' + foc + '"]'); if (f && !f.disabled && !f.hidden) f.focus({ preventScroll: true }); }
    }
    function rounds() { var e = $('.ng-rd'), L = q.R || []; e.hidden = phase === 'end'; var n = L.filter(function (z) { return z.held; }).length, cur = phase === 'run' || phase === 'pause' ? R.round(q, t).r : -1; e.innerHTML = L.map(function (z) { return '<i class="' + (z.held ? 'ok' : z.held === false ? 'no' : z.r === cur ? 'on' : '') + '">' + (z.held ? '✓' : z.held === false ? '✕' : z.p.replace(/\./g, '').length) + '</i>'; }).join(''); e.setAttribute('aria-label', n + ' of ' + L.length + ' rounds kept in step'); }
    function crowd() { bd.crowd([3, 8, 13, 18, 23][q.i]); }
    function begin(x) { phase = 'plan'; t = 0; foot = -1; played = {}; waited = {}; R.open(q); if (!x) morning = q.lamps; bd.set(q, v); bd.time(0); bd.load(q.i + 1); crowd(); say(D.day[q.i]); panel(); bd.draw(); }
    function clock() { return W.performance.now() / 1000; }
    function ride() { if (phase === 'pause') { var z = R.round(q, t); R.rewind(q, z); t = z.call; foot = -1; Object.keys(played).forEach(function (k) { if (+k.split(':')[0] >= z.r) delete played[k]; }); } if (phase === 'plan' || phase === 'pause') { phase = 'run'; base = clock() - t; last = clock(); panel(); } }
    function pause() { if (phase === 'run') { phase = 'pause'; panel(); bd.draw(); } }
    function news(L) { L.forEach(function (e) {
      if (e[0] === 'miss') { v.flash = .25; v.ok = false; bd.pop(BAD); }
      else if (e[0] === 'held' || e[0] === 'lost') { var ok = e[0] === 'held', z = e[1], d = R.day(q); bd.join(ok); sfx(ok ? 'unlock' : 'sab-no'); if (ok) say(d.change === z.r + 1 ? D.change : z.r + 1 < q.R.length ? D.more[(q.i * 3 + z.r) % D.more.length] : D.last); else say(d.change === z.r + 1 ? D.change : D.out); rounds(); }
      else if (e[0] === 'over') over(); }); }
    /* everything that happens by itself up to time x */
    function pass(x) {
      q.B.forEach(function (b, i) { var k = b.r + ':' + i; if (!b.you && !played[k] && x >= b.t && x < b.t + .4) { played[k] = 1; drum(b.hand, .55); v.other = .2; } });
      q.R.forEach(function (z) { if (!waited[z.r] && x > z.call - .01) { waited[z.r] = 1; bd.wait(R.steps(q, z.end - .001)); rounds(); } });
      var s = Math.floor(R.steps(q, x) / 2); if (s !== foot) { foot = s; drum('S', .5); } t = x; news(R.step(q, x)); bd.time(Math.min(x, q.end));
    }
    function strike(hand, at) { if (phase === 'plan' || phase === 'pause') { v.hand = hand; v.press = .16; drum(hand, 1); lit(hand); bd.draw(); return; } if (phase !== 'run') return; var z = R.tap(q, hand, at == null ? clock() - base : at), ok = z && (z[0] === 'hit' || z[0] === 'free'); drum(hand, 1); v.hand = hand; v.press = .16; lit(hand); if (z && z[0] !== 'free') { v.flash = .22; v.ok = ok; bd.pop(ok ? GOOD : BAD); if (z[0] === 'hand') say(D.other); else if (z[0] === 'stray') say(D.early); } }
    function lit(hand) { pads.forEach(function (b) { if (b.getAttribute('data-hand') === hand) { b.classList.add('dn'); setTimeout(function () { b.classList.remove('dn'); }, 130); } }); }
    function frame() { if (dead) return; raf = W.requestAnimationFrame(frame); var n = clock(), d = Math.min(.1, n - last); last = n; v.flash = Math.max(0, v.flash - d); v.press = Math.max(0, v.press - d); if (phase === 'run') { if (document.hidden) return pause(); pass(n - base); bd.move(d); bd.draw(); } else if (!still && (v.press > 0 || phase === 'after')) { bd.move(d); bd.draw(); } }
    function over() { phase = 'after'; q.lamps = Math.max(0, morning - q.over.lost); sfx(q.over.lost ? 'finish' : 'win'); bd.settle(); say(!q.over.lost ? D.safe[q.i] : D.lost[q.over.lost === 1 ? 0 : 1].replace('{n}', q.over.lost) + ' ' + (q.over.bad > 1 ? D.tired : D.near)); panel(); bd.draw(); $('[data-s="go"]').focus({ preventScroll: true }); }
    function onward() { tries = 0; q.show = 0; if (q.i + 1 < q.n) { q.i++; return begin(); } phase = 'end'; var n = q.lamps; say(n === 9 ? D.end[0] : (n > 4 ? D.end[1] : D.end[2]).replace('{n}', n)); sfx(n > 4 ? 'win' : 'finish'); panel(); bd.draw(); $('[data-s="go"]').focus({ preventScroll: true }); }
    function again() { tries++; q.lamps = morning; begin(1); }
    function point(e) { if (phase === 'after' || phase === 'end') return; var r = cv.getBoundingClientRect(); e.preventDefault(); if (phase !== 'run') { ride(); return; } strike(q.i === 0 || e.clientX - r.left < r.width / 2 ? 'L' : 'H'); }
    function padded(e) { var b = e.target.closest('button'); if (!b) return; e.preventDefault(); strike(b.getAttribute('data-hand')); }
    function click(e) { var b = e.target.closest && e.target.closest('button'); if (!b || b.disabled) return; var k = b.getAttribute('data-s'), hd = b.getAttribute('data-hand'); if (hd) { if (!e.detail) strike(hd); } else if (k === 'out') { if (o.out) o.out(); } else if (k === 'ask') { if (phase === 'after') again(); else { q.show = q.show ? 0 : 1; sfx('tap'); panel(); } } else if (k === 'slow') { q.slow = q.slow ? 0 : 1; sfx('tap'); if (phase === 'plan') R.open(q); panel(); } else if (k === 'go') { if (phase === 'plan' || phase === 'pause') { ride(); cv.focus({ preventScroll: true }); } else if (phase === 'run') pause(); else if (phase === 'after') onward(); else if (phase === 'end') done(q.lamps); } }
    function away() { pause(); }
    host.addEventListener('click', click); cv.addEventListener('pointerdown', point); $('.ng-pads').addEventListener('pointerdown', padded); W.addEventListener('blur', away);
    bd = board(cv, T.img); bd.set(q, v); begin(); bd.size(); raf = W.requestAnimationFrame(frame);
    return { get q() { return q; }, get phase() { return phase; }, get said() { return told; }, get t() { return t; }, board: bd, out: o.out, ride: ride, pause: pause, strike: strike, jump: function (i) { q.i = i; tries = 0; q.show = 0; q.lamps = 9; begin(); },
      /* for the checks: the same walk without waiting for the clock. `hands(q)` gives [when, which] for the whole part; `to` stops early */
      run: function (hands, to) { if (phase !== 'run') { ride(); } base = 1e9; var L = (hands ? hands(q) : []).sort(function (a, b) { return a[0] - b[0]; }), i = 0, x = t; while (phase === 'run' && x < (to || 1e6)) { while (i < L.length && L[i][0] <= x) { if (L[i][0] >= t - .02) strike(L[i][1], L[i][0]); i++; } pass(x); bd.move(.02); x += .02; } if (phase === 'run') { base = clock() - t; pause(); } bd.draw(); return phase; },
      key: function (e) { var k = String(e.key).toLowerCase(), f = document.activeElement, hd = k === 'arrowleft' || k === 'f' ? 'L' : k === 'arrowright' || k === 'j' ? 'H' : ''; if (hd && phase !== 'after' && phase !== 'end') { if (!e.repeat) strike(hd); return true; } var b = { h: 'ask', s: 'slow', n: 'go' }[k]; if (k === ' ' && !(f && f.tagName === 'BUTTON')) b = 'go'; if (b) { b = $('[data-s="' + b + '"]'); if (!b.disabled && !b.hidden) b.click(); return true; } return false; },
      destroy: function () { dead = true; W.cancelAnimationFrame(raf); bd.destroy(); W.removeEventListener('blur', away); host.removeEventListener('click', click); } };
  }
  W.IND_NAGAR_STAND11 = { make: Stand };
})(window);
