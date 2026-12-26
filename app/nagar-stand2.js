/* Sabhyata, age two: the seven days of rain (docs/35), the picture and the screen. The rules are nagar-rain.js.
   A painting of Braj from high in front, the water drawn on it live (WebGL, or a plain canvas without it), and one
   thing to do: draw a ditch, and the water follows it. The field says everything before it happens (owner, 26 Dec 2026, "I don't understand
   seven days of rain"): whose turn it is, the road they would walk, a red cross where the water stops them, and, while the finger is still
   down, where the water would go and who could walk then. Krishna is called once, comes, and is never steered; he is not
   drawn here, only the light he stands in. The rain is the trouble and nobody is the enemy. Nobody is ever lost: whoever
   is cut off is fetched in the night. The words and their sources are data-nagar.js STANDS[2]. */
(function (W) {
  'use strict';
  var R = W.IND_NAGAR_RAIN, SE = .743145, N = R.N;
  /* the painting: which part of the land it covers, in units (right, and down the page) */
  var X0 = -8, S0 = -17, PW = 48, PH = 44;
  /* where each stands under the hill, and how each picture sits: width, height, and where its feet are down it */
  var SLOT = { cows: [6.4, 1.6], cart: [25.6, 2.4], buffalo: [19.4, 1.2], drum: [11.8, 1.0], potter: [9.4, 4.7], calves: [14.6, 4.9], family: [4.6, 4.6], babies: [19.8, 4.8], elders: [24.6, 5.2] };
  /* and where each goes when they walk out into the morning */
  var OUT = { cows: [4.6, 12.6], family: [10.6, 12.4], cart: [17.2, 13.6], buffalo: [23.6, 12.8], potter: [28.8, 13.2], calves: [7.4, 18.8], drum: [13.6, 19], babies: [19.8, 18.8], elders: [25.8, 19] };
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ez(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }

  /* ---- the water, on the graphics chip: the rules' 64 × 64 cells made smooth, wet and moving ---- */
  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FS = ['precision highp float;uniform sampler2D D,M;uniform vec3 V;uniform float T,R,L,Q;',
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}',
    'float m(vec2 p){return n(p)*.62+n(p*2.3+4.1)*.38;}',
    'vec4 B(vec2 u){vec2 p=u*64.-.5,i=floor(p),f=p-i,a=f*f,b=a*f,w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*a+3.*b)/6.,w2=(1.+3.*f+3.*a-3.*b)/6.,w3=b/6.,g0=w0+w1,g1=w2+w3,h0=(i-.5+w1/g0)/64.,h1=(i+1.5+w3/g1)/64.;',
    'return g0.y*(g0.x*texture2D(D,h0)+g1.x*texture2D(D,vec2(h1.x,h0.y)))+g1.y*(g0.x*texture2D(D,vec2(h0.x,h1.y))+g1.x*texture2D(D,h1));}',
    'vec2 U(vec2 f){return clamp(f/32.,vec2(.008),vec2(.992));}',
    'void main(){vec2 s=vec2(gl_FragCoord.x-V.x,Q-gl_FragCoord.y-V.y)/V.z,f=vec2(s.x,s.y/.743145);vec4 d=B(U(f));float w=d.r*.8,g=d.g*2.4-1.6;',
    /* the cut earth, lit from the left */
    'float gx=B(U(f+vec2(.5,0.))).g*2.4-1.6,gy=B(U(f+vec2(0.,.5))).g*2.4-1.6,li=(g-gx)*-1.1+(g-gy)*-.9,gr=m(f*3.1),cut=smoothstep(-.07,-.34,g+(gr-.5)*.12),pil=smoothstep(.035,.12,g+(gr-.5)*.05);',
    'vec3 mud=mix(vec3(.36,.235,.14),vec3(.17,.10,.06),smoothstep(-.1,-.75,g));mud=mix(mud,vec3(.43,.29,.17),pil*(1.-cut));mud*=(.72+.5*gr)*(1.+clamp(li,-.55,.9));float ma=max(cut*.95,pil*.80);',
    /* the water: two layers sliding with the stream, light on the ripples, foam at the edge and where it runs */
    'vec2 v=(d.ba-.5)*2.;float sp=length(v),t0=fract(T*.42),t1=fract(T*.42+.5),x=abs(t0*2.-1.);vec2 q=f*vec2(1.0,1.45),e=vec2(.20,.26);',
    'float a0=m(q-v*t0*3.2),a1=m(q-v*t1*3.2+9.7),rp=mix(a0,a1,x),rq=mix(m(q-v*t0*3.2+e),m(q-v*t1*3.2+9.7+e),x),sl=(rp-rq);',
    'float we=w+(rp-.5)*.035,wa=smoothstep(.022,.062,we);vec3 col=mix(vec3(.33,.45,.42),vec3(.075,.215,.275),smoothstep(.04,.30,w));',
    'col+=vec3(.62,.78,.88)*(clamp(sl*mix(.95,1.7,smoothstep(.08,.5,sp)),-.07,.34)+.05);float fo=smoothstep(.022,.05,we)*(1.-smoothstep(.05,.095,we))*.34+smoothstep(.60,.80,rp)*smoothstep(.10,.55,sp)*.62;col=mix(col,vec3(.90,.95,.96),clamp(fo,0.,.85));',
    'float ri=0.;for(int k=0;k<2;k++){vec2 c=f*(.95+.35*float(k))+float(k)*5.3,i=floor(c);float z=h(i+3.),t=fract(T*.8+z);vec2 o=vec2(.3+.4*h(i+1.),.3+.4*h(i+2.));ri+=smoothstep(.055,0.,abs(length(c-i-o)-t*.34))*(1.-t)*step(.35,h(i+floor(T*.8+z)));}col+=ri*R*.30;',
    'float wb=wa*mix(.80,.96,smoothstep(.04,.2,w));vec3 c=mix(mud*ma,col,wb);float a=ma*(1.-wb)+wb;c=mix(mud*ma*(1.-wb)+col*wb,c,0.);c*=mix(vec3(1.),vec3(1.30,1.14,.92),L);a*=1.-texture2D(M,vec2((s.x+8.)/48.,(s.y+17.)/44.)).r;c*=1.-texture2D(M,vec2((s.x+8.)/48.,(s.y+17.)/44.)).r;gl_FragColor=vec4(c,a);}'].join('\n');
  function chip() {
    var c = document.createElement('canvas'), g = null; try { g = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false }); } catch (e) { g = null; } if (!g) return null;
    function sh(t, src) { var s = g.createShader(t); g.shaderSource(s, src); g.compileShader(s); return g.getShaderParameter(s, g.COMPILE_STATUS) ? s : null; }
    var a = sh(g.VERTEX_SHADER, VS), b = sh(g.FRAGMENT_SHADER, FS); if (!a || !b) return null; var p = g.createProgram(); g.attachShader(p, a); g.attachShader(p, b); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return null; g.useProgram(p);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); var at = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(at); g.vertexAttribPointer(at, 2, g.FLOAT, false, 0, 0);
    function tex(u, unit) { var t = g.createTexture(); g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t); [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]].forEach(function (x) { g.texParameteri(g.TEXTURE_2D, x[0], x[1]); }); g.uniform1i(g.getUniformLocation(p, u), unit); return t; }
    tex('D', 0); tex('M', 1); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); var U = {}; ['V', 'T', 'R', 'L', 'Q'].forEach(function (k) { U[k] = g.getUniformLocation(p, k); }); var ok = true; c.addEventListener('webglcontextlost', function (e) { e.preventDefault(); ok = false; });
    return { el: c, get ok() { return ok && !g.isContextLost(); }, mask: function (im) { g.activeTexture(g.TEXTURE1); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); },
      draw: function (w, h, ox, oy, k, D, t, rain, light) { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } g.viewport(0, 0, w, h); g.activeTexture(g.TEXTURE0); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, N, N, 0, g.RGBA, g.UNSIGNED_BYTE, D); g.uniform3f(U.V, ox, oy, k); g.uniform1f(U.T, t); g.uniform1f(U.R, rain); g.uniform1f(U.L, light); g.uniform1f(U.Q, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3); },
      free: function () { var x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } };
  }

  /* ---- the picture ---- */
  function board(cv, q, load, still, hooks) {
    var g = cv.getContext('2d'), A = (W.IND_NAGAR_ART || {}).r2 || {}, gl = chip(), masked = false, small = document.createElement('canvas'), sx = small.getContext('2d'), DATA = new Uint8Array(N * N * 4), w = 0, h = 0, k = 10, ox = 0, oy = 0, t = 0, last = 0, raf = 0, dead = false, P = [], rnd = Math.random, F = {};
    var S = { lift: 0, dawn: 0, night: 0, rain: .55 }, G = { lift: 0, dawn: 0, night: 0, rain: .55 }, SP = { lift: .42, dawn: .55, night: 1.5, rain: .5 }, cur = null, hint = null, hintAt = 0, ghost = null; small.width = small.height = N;
    function soft(a, b) { var c = document.createElement('canvas'), x, r; c.width = c.height = 64; x = c.getContext('2d'); r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, a); r.addColorStop(.45, b); r.addColorStop(1, b.replace(/[\d.]+\)$/, '0)')); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return c; }
    var GOLD = soft('rgba(255,232,160,1)', 'rgba(255,176,64,.34)'), DUST = soft('rgba(150,120,92,.7)', 'rgba(120,94,70,.26)');
    function img(n) { var m = load('n2/' + n); if (still && !m.ok && !m.ng) { m.ng = 1; m.addEventListener('load', function () { setTimeout(draw, 0); }); } return m; }
    function X(x) { return ox + x * k; } function Y(y) { return oy + y * SE * k; } function Ys(s) { return oy + s * k; }
    function full(n, a, dy) { var m = img(n); if (!m.ok || a <= 0) return; g.globalAlpha = a; g.drawImage(m, X(X0), Ys(S0 + (dy || 0)), PW * k, PH * k); g.globalAlpha = 1; }
    function mode(m) { g.globalCompositeOperation = m; }
    function glow(c, x, y, rx, ry, a) { g.globalAlpha = a; g.drawImage(c, x - rx, y - ry, rx * 2, ry * 2); g.globalAlpha = 1; }
    function spr(n, x, y, a, tilt, z) { var c = A[n], m = img('r-' + n); if (!c || !m.ok || a <= 0) return; z = (z || 1) * k; g.save(); g.globalAlpha = a; g.translate(X(x), Y(y)); if (tilt) g.rotate(tilt); g.drawImage(m, -c.x * c.w * z, -c.y * c.h * z, c.w * z, c.h * z); g.restore(); }
    /* the water as it is drawn: how deep every little square is now, how deep it should be, which way it runs, and when it gets there. The rules say
       where the streams run; here it takes a moment to arrive, and the old way takes a moment to empty */
    var NOW = new Float32Array(N * N), TO = new Float32Array(N * N), AT = new Float32Array(N * N), VX = new Float32Array(N * N), VY = new Float32Array(N * N), CUTS = new Float32Array(N * N), clock = 0;
    function water2() {
      var s = q.s, L = s.now, r = R.river(s), c, x, y, was = TO.slice(), run = new Float32Array(N * N).fill(1e9), d, near = 1e9, gone = 1e9; TO.fill(0); CUTS.fill(0);
      L.routes.forEach(function (Z) { R.stamp(Z.P, 1.15, function (c, o, dx, dy, at) { var w = .36 * (1 - Math.pow(o / 1.15, 2)); if (w > TO[c]) { TO[c] = w; VX[c] = dx; VY[c] = dy; } if (at < run[c]) run[c] = at; }); });
      for (c = 0; c < N * N; c++) { x = c % N; y = (c - x) / N / 2; if (y >= r - .2) { d = .3 + .04 * (y - r); if (d > TO[c]) { TO[c] = Math.min(.7, d); VX[c] = .25; VY[c] = 0; run[c] = 0; } } }
      R.BED.forEach(function (B) { R.stamp(B, 1, function (c, o) { var y = Math.floor(c / N) / 2; if (y > r - 1.7 && TO[c] < .28) { TO[c] = .28 * (1 - o * o * .6); run[c] = 0; } }); });
      s.ditch.forEach(function (D) { R.stamp(D.P, 1.9, function (c, o) { var z = o < 1.05 ? -.62 * (1 - ez((o - .45) / .6)) : .15 * (1 - ez((o - 1.3) / .6)); if (z < 0 ? z < CUTS[c] : CUTS[c] >= 0 && z > CUTS[c]) CUTS[c] = z; }); });
      for (c = 0; c < N * N; c++) { if (TO[c] > .05 && was[c] <= .05 && run[c] < near) near = run[c]; }
      for (c = 0; c < N * N; c++) { if (TO[c] > .05 && NOW[c] <= .05) AT[c] = clock + Math.max(0, run[c] - near) / 17; else if (TO[c] <= .05 && was[c] > .05) AT[c] = clock + .25; }
    }
    function pour(dt) { clock += dt; for (var c = 0; c < N * N; c++) { if (AT[c] > clock) continue; var d = TO[c] - NOW[c]; NOW[c] += still ? d : d * Math.min(1, dt * (d > 0 ? 7 : 2.4)); } }
    function pack() {
      var s = q.s, i, c, x, y, e, w1, dry = S.dawn, r = R.river(s); for (c = 0, i = 0; c < N * N; c++, i += 4) {
        x = c % N; y = (c - x) / N / 2; e = y > r - 1.5 ? c - x + clamp(x, 5, N - 6) : c;   /* the river runs on past both sides of the field */
        w1 = NOW[e] * (dry ? 1 - dry * (1 - ez((y - 29) / 2)) : 1);   /* when the rain stops the streams drain and the river goes home */
        DATA[i] = clamp(w1 / .8, 0, 1) * 255; DATA[i + 1] = clamp((CUTS[c] + 1.6) / 2.4, 0, 1) * 255; DATA[i + 2] = clamp(VX[c] * .32 + .5, 0, 1) * 255; DATA[i + 3] = clamp(VY[c] * .32 + .5, 0, 1) * 255; } }
    function water() {
      pack(); if (gl && gl.ok) {
        if (!masked) { var m = img('mask'); if (m.ok) { try { gl.mask(m); } catch (e) {} masked = true; } }
        var f = Math.min(1, Math.sqrt(520000 / (w * h))), a = Math.max(2, Math.round(w * f)), b = Math.max(2, Math.round(h * f)); f = a / w; gl.draw(a, b, ox * f, oy * f, k * f, DATA, t % 500, S.rain * (1 - S.dawn), S.dawn); g.drawImage(gl.el, 0, 0, w, h); return;
      }
      var I = sx.createImageData(N, N), i, W0, d; for (i = 0; i < N * N * 4; i += 4) { W0 = DATA[i] / 255 * .8; d = DATA[i + 1] / 255 * 2.4 - 1.6; if (W0 > .03) { I.data[i] = 62; I.data[i + 1] = 104; I.data[i + 2] = 120; I.data[i + 3] = clamp(W0 * 9, 0, .9) * 255; } else { I.data[i] = d < 0 ? 62 : 112; I.data[i + 1] = d < 0 ? 38 : 78; I.data[i + 2] = d < 0 ? 24 : 48; I.data[i + 3] = clamp(d < 0 ? -d * 1.8 : d * 5, 0, .85) * 255; } } sx.putImageData(I, 0, 0); g.drawImage(small, X(0), Y(0), 32 * k, 32 * SE * k);
    }
    /* where each group is drawn: on the land where the rules have it, and in its own place once it is under the hill. Nobody is on the plain before
       the day they reach it */
    function here(a) { return a.at === 'in' || a.at === 'wet' || a.day <= q.s.day + 1; }
    function place(a, dt) { var o = F[a.id] || (F[a.id] = { x: a.x, y: a.y, a: 0 }), to = a.at === 'in' || a.at === 'wet' ? SLOT[a.id] : [a.x, a.y]; o.a = here(a) ? still ? 1 : Math.min(1, o.a + dt * 1.6) : 0; if (q.out) to = OUT[a.id]; var dx = to[0] - o.x, dy = to[1] - o.y, l = Math.sqrt(dx * dx + dy * dy), v = (a.at === 'wet' ? 13 : q.out ? 4.5 : 8) * dt; if (still || l < v) { o.x = to[0]; o.y = to[1]; o.go = 0; } else { o.x += dx / l * v; o.y += dy / l * v; o.go = 1; } if (a.at === 'go') o.go = 1; return o; }
    function crowd() {
      var L = [], s = q.s; s.who.forEach(function (a) { var o = F[a.id]; if (!o || !o.a) return; L.push([o.y, function () { var b = still || !o.go ? 0 : Math.sin(t * 9 + a.x); spr(a.id, o.x, o.y - Math.abs(b) * .16, o.a, b * .022, .8 + .2 * o.a); }]); });
      s.fall.forEach(function (f) { L.push([f[2] + .3, function () { spr(f[0], f[1], f[2] + .3, 1); }]); });
      return L.sort(function (a, b) { return a[0] - b[0]; });
    }
    function px(n) { return n * (W.devicePixelRatio > 1 ? Math.min(2, W.devicePixelRatio) : 1); }   /* so many points on the page */
    /* a name beside its people, and what is the matter with them */
    function tag(x, y, a, bad) { var f = px(w / px(1) < 520 ? 13.5 : 15.5), wd, h1 = f * 1.75; g.font = '800 ' + f + 'px "Hanken Grotesk",sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; wd = g.measureText(a).width + f * 1.3; x = clamp(x, wd / 2 + 4, w - wd / 2 - 4); g.fillStyle = bad ? '#14161A' : '#FFC233'; g.beginPath(); if (g.roundRect) g.roundRect(x - wd / 2, y - h1 / 2, wd, h1, h1 / 2); else g.rect(x - wd / 2, y - h1 / 2, wd, h1); g.fill(); g.fillStyle = bad ? '#fff' : '#14161A'; g.fillText(a, x, y + f * .06); }
    /* the road somebody would take. Gold when it is dry; white, with a red cross where the water is, when it is not */
    var CR = []; function roads() {
      CR = []; if (!q.live || q.s.phase !== 'day') return; var L = ghost && ghost.now || q.s.now; R.due(q.s).forEach(function (a) {
        var Z = R.road(L, a.x, a.y), P = Z.P, ok = !Z.cut, i, rad = Math.max(px(2.1), k * .2), run = 0, past = false, next = .7 + (ok && !still ? 1.3 - t * 2 % 1.3 : 0); if (P.length < 2) return;
        for (i = 1; i < P.length; i++) { var A = P[i - 1], B = P[i], d = Math.sqrt(Math.pow(B[0] - A[0], 2) + Math.pow(B[1] - A[1], 2)); if (Z.cut && B === Z.cut) past = true; for (; next <= run + d; next += 1.3) { var u = d ? (next - run) / d : 0, x = X(A[0] + (B[0] - A[0]) * u), y = Y(A[1] + (B[1] - A[1]) * u); g.globalAlpha = past ? .5 : 1; g.fillStyle = '#14161A'; g.beginPath(); g.arc(x, y, rad * 1.55, 0, 7); g.fill(); g.fillStyle = ok ? '#FFC233' : '#fff'; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); g.globalAlpha = 1; } run += d; }
        if (Z.cut) CR.push(Z.cut); });
    }
    function crosses() { if (q.live) CR.forEach(function (c, i) { for (var j = 0; j < i; j++) if (Math.abs(CR[j][0] - c[0]) + Math.abs(CR[j][1] - c[1]) < 1.6) return; stopHere(X(c[0]), Y(c[1])); }); }
    function stopHere(x, y) { var r = Math.max(px(12), k * .95) * (still ? 1 : 1 + .06 * Math.sin(t * 4)); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * 1.18, 0, 7); g.fill(); g.fillStyle = '#C4321C'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = r * .3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - r * .4, y - r * .4); g.lineTo(x + r * .4, y + r * .4); g.moveTo(x + r * .4, y - r * .4); g.lineTo(x - r * .4, y + r * .4); g.stroke(); }
    function names() { if (!q.live) return; var L = ghost && ghost.now || q.s.now; R.due(q.s).forEach(function (a) { var o = F[a.id]; if (o && o.a > .6) tag(X(o.x), Y(o.y) + k * 1.15 + px(9), q.names[a.id], !R.dryAt(L, a)); }); }
    /* the dry beds, while there is somebody to help: arrows running down them to the river */
    function beds() {
      if (!q.live || !R.due(q.s).some(function (a) { return !R.dryAt(q.s.now, a); })) return; var r = R.river(q.s), big = hint || ghost; R.BED.forEach(function (B, n) { if (q.s.now.routes.some(function (Z) { return Z.bits.some(function (b) { return b[0] === 'B' + n; }); })) return; var C = q.s.C['B' + n]; for (var u = .6 + (still ? 0 : t * 1.5 % 2.4); u < C.len; u += 2.4) { var p = R.spot(C, u), z = k * .52; if (p[1] > r - .8 || q.s.fall.some(function (f) { return Math.abs(p[0] - f[1]) < f[3] && Math.abs(p[1] - f[2]) < f[4] + .5; })) continue; g.globalAlpha = (big ? 1 : .8) * Math.min(1, u, 1.2); g.strokeStyle = 'rgba(20,14,8,.75)'; g.lineCap = g.lineJoin = 'round'; for (var i = 0; i < 2; i++) { g.lineWidth = k * (i ? .26 : .5); if (i) g.strokeStyle = '#FFE08A'; g.beginPath(); g.moveTo(X(p[0]) - z, Y(p[1]) - z * .55); g.lineTo(X(p[0]), Y(p[1]) + z * .35); g.lineTo(X(p[0]) + z, Y(p[1]) - z * .55); g.stroke(); } g.globalAlpha = 1; } });
    }
    /* where the water would go, before it is dug */
    function would() {
      if (!ghost) return; var P = ghost.P, ok = ghost.ok, c = ok ? ghost.cut.length ? '#fff' : '#FFC233' : 'rgba(255,255,255,.85)';
      if (ok) { apart(q.s.now, ghost.now, function (L) { line(L, 'rgba(96,66,40,.72)', k * 1.9); }); apart(ghost.now, q.s.now, flowing); }
      if (P.length > 1) { line(P, 'rgba(20,14,8,.7)', k * .95); line(P, c, k * .5, ok ? null : [k * .8, k * .8]); }
    }
    /* the stretches of water that one plain has and the other has not */
    function apart(A1, B1, f) {
      A1.routes.forEach(function (Z) { var L = Z.P, on = [], i; for (i = 1; i < L.length; i++) { var A = L[i - 1], B = L[i], n = Math.max(1, Math.ceil((B[2] - A[2]) / .6)); for (var j = 0; j <= n; j++) { var x = A[0] + (B[0] - A[0]) * j / n, y = A[1] + (B[1] - A[1]) * j / n; if (B1.wet[R.cell(x, y)]) { if (on.length > 1) f(on); on = []; } else on.push([x, y]); } } if (on.length > 1) f(on); });
    }
    function flowing(L) { line(L, 'rgba(120,196,240,.62)', k * 1.5); g.save(); g.lineDashOffset = still ? 0 : -t * k * 5; line(L, '#EAF7FF', k * .34, [k * .9, k * 1.3]); g.restore(); }
    /* a hand that shows it: from the water to the dry bed, again and again until somebody does it */
    var HAND = W.Path2D ? new W.Path2D('M9 21.5c-1.6-1.9-3.6-4.6-4.9-6.5-.7-1-.4-2 .4-2.5.8-.5 1.7-.2 2.4.5L8.500 14.600V4.300c0-1 .7-1.8 1.700-1.800s1.700.8 1.700 1.800v5.200c.3-.5.9-.8 1.500-.8.8 0 1.400.5 1.600 1.200.3-.4.8-.6 1.300-.6.9 0 1.500.6 1.600 1.400.2-.1.500-.2.800-.2.9 0 1.600.7 1.600 1.700v4.300c0 1.900-.5 3.500-1.500 5z') : null;
    function show() {
      if (!hint || !q.live || down()) return; var P = hint, L = [0], i, u = still ? 1 : clamp((t - hintAt) % 3.1 / 2.1, 0, 1), n, a; for (i = 1; i < P.length; i++) L.push(L[i - 1] + Math.sqrt(Math.pow(P[i][0] - P[i - 1][0], 2) + Math.pow(P[i][1] - P[i - 1][1], 2))); n = ez(u) * L[L.length - 1]; var D = [P[0]]; for (i = 1; i < P.length; i++) { if (L[i] <= n) { D.push(P[i]); continue; } a = (n - L[i - 1]) / (L[i] - L[i - 1]); D.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * a, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * a]); break; }
      line(P, 'rgba(20,14,8,.55)', k * .7); line(P, '#fff', k * .26, [k * .5, k * .75]); if (D.length > 1) { line(D, 'rgba(20,14,8,.8)', k * .95); line(D, '#FFC233', k * .5); } ring(P[0], '#FFC233'); var e = D[D.length - 1], z = Math.max(px(38), k * 3.1) / 24;
      if (HAND) { g.save(); g.translate(X(e[0]) - 10 * z, Y(e[1]) - 2.6 * z); g.scale(z, z); g.lineJoin = 'round'; g.fillStyle = '#fff'; g.strokeStyle = '#14161A'; g.lineWidth = 1.7; g.fill(HAND); g.stroke(HAND); g.restore(); }
    }
    function ring(p, c) { g.lineWidth = Math.max(px(3), k * .3); g.strokeStyle = 'rgba(20,14,8,.75)'; g.beginPath(); g.arc(X(p[0]), Y(p[1]), k * 1.02 + px(2), 0, 7); g.stroke(); g.strokeStyle = c; g.beginPath(); g.arc(X(p[0]), Y(p[1]), k * 1.02, 0, 7); g.stroke(); }
    function sticks() { var s = q.s; g.lineCap = 'round'; s.who.forEach(function (a) { var o = F[a.id], z = SLOT[a.id], i; if (!o || o.go || a.at !== 'in' && a.at !== 'wet') return; for (i = -1; i < 2; i++) { g.strokeStyle = i ? '#6d4a26' : '#8a6233'; g.lineWidth = Math.max(1.5, k * .15); g.beginPath(); g.moveTo(X(z[0] + i * 1.25 + .2), Y(z[1]) - k * 1.3); g.lineTo(X(z[0] + i * 1.7), Ys(-1.7 + .3 * (i & 1))); g.stroke(); } }); }
    function rainy() {
      if (S.rain < .03) return; var i, n = still ? 70 : Math.round(150 * S.rain + 40), a = .30 * Math.min(1, S.rain + .25) * (1 - S.dawn); g.strokeStyle = 'rgba(214,232,248,' + a.toFixed(3) + ')'; g.lineWidth = Math.max(1, k * .07); g.beginPath(); for (i = 0; i < n; i++) { var r = i * .618034 % 1, u = i * .381966 % 1, v = 1.5 + (i % 5) * .22, y = ((u + t * v) % 1) * (h * 1.15) - h * .08, x = ((r + t * .05) % 1) * (w * 1.1) - h * .02 * (y / h), l = h * (.035 + .02 * (i % 3)); g.moveTo(x, y); g.lineTo(x - l * .10, y + l); } g.stroke();
      if (S.lift > .5) { g.strokeStyle = 'rgba(226,240,250,' + (.42 * S.rain * (1 - S.dawn)).toFixed(3) + ')'; g.lineWidth = Math.max(1, k * .10); g.beginPath(); for (i = 0; i < 74; i++) { var e = i / 73 * 2 - 1, X1 = 16 + e * 16.6, y0 = -3.5 + 1.5 * (1 - Math.pow(Math.abs(e), 5)) - 2.6 * Math.pow(Math.abs(e), 6), p = (i * .618 + t * 1.7) % 1, y1 = y0 + p * 7.2; g.moveTo(X(X1), Ys(y1)); g.lineTo(X(X1), Ys(y1 + 1.1)); } g.stroke(); }
    }
    function line(L, c, wd, dash) { g.save(); g.strokeStyle = c; g.lineWidth = wd; g.lineCap = g.lineJoin = 'round'; if (dash) g.setLineDash(dash); g.beginPath(); L.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1])); }); g.stroke(); g.restore(); }
    function draw() {
      if (dead || w < 2) return; mode('source-over'); g.fillStyle = '#1d2a22'; g.fillRect(0, 0, w, h); var sh = !still && S.lift > .02 && S.lift < .9 && G.lift ? Math.sin(t * 46) * k * .07 : 0; g.save(); g.translate(0, sh);
      full('braj', 1); if (S.dawn > 0) full('dawn', S.dawn); water(); var e = ez(S.lift), C = crowd(), up = -2.6 + 8 * (1 - e);
      if (e > 0) { mode('lighter'); glow(GOLD, X(16), Ys(1.4), k * 15, k * 6.2, .42 * e); glow(GOLD, X(16), Ys(-.2), k * (3 + (still ? 0 : .14 * Math.sin(t * 2.1))), k * 6, .85 * e); mode('source-over'); }
      C.forEach(function (c) { if (c[0] < 5.9) c[1](); }); if (e > .5) sticks();
      if (S.lift < .12) full('down', 1 - S.lift / .12); if (S.lift > 0) full('up', Math.min(1, S.lift / .12) * (S.dawn ? Math.min(1, S.lift / .12) : 1), up);
      beds(); would(); roads();
      C.forEach(function (c) { if (c[0] >= 5.9) c[1](); }); names(); crosses(); show();
      P.forEach(function (p) { var u = p.l / p.m; if (p.k) { g.globalAlpha = 1 - u; g.fillStyle = '#4a2f1b'; g.beginPath(); g.arc(X(p.x), Y(p.y) - p.z * k, k * p.r, 0, 7); g.fill(); g.globalAlpha = 1; } else glow(DUST, X(p.x), Ys(p.y), k * p.r * (1 + u), k * p.r * (.6 + u * .5), Math.sin(Math.PI * u) * .75); });
      if (S.night > 0) { g.fillStyle = 'rgba(10,16,44,' + (.62 * S.night).toFixed(3) + ')'; g.fillRect(-9, -9, w + 18, h + 18); mode('lighter'); if (e > 0) glow(GOLD, X(16), Ys(0), k * 13, k * 5.6, .5 * S.night * e); q.s.who.forEach(function (a) { var o = F[a.id]; if (a.at === 'wet' && o && o.go) { glow(GOLD, X(o.x), Y(o.y) - k, k * 4.2, k * 3.2, .8 * S.night); glow(GOLD, X(o.x) + k * 1.6, Y(o.y) - k * 1.6, k * 1.1, k * 1.1, 1); } }); mode('source-over'); }
      if (S.dawn > 0) { mode('soft-light'); g.fillStyle = 'rgba(255,206,120,' + (.42 * S.dawn).toFixed(3) + ')'; g.fillRect(-9, -9, w + 18, h + 18); mode('source-over'); }   /* the first sun in a week, on everybody */
      rainy(); if (cur && q.live) ring(cur, cur[2] ? '#FFC233' : '#fff'); g.restore();
    }
    function step(dt) {
      t += dt; Object.keys(S).forEach(function (n) { var d = G[n] - S[n], m = SP[n] * dt; S[n] = still || Math.abs(d) < m ? G[n] : S[n] + Math.sign(d) * m; }); q.s.who.forEach(function (a) { place(a, dt); }); pour(dt);
      if (!still && G.lift && S.lift > .03 && S.lift < .8 && rnd() < .7) P.push({ x: 1 + rnd() * 30, y: 4.4 - 6 * ez(S.lift) + rnd(), r: 1.6 + rnd() * 1.8, l: 0, m: .9 + rnd() * .7 });
      P.forEach(function (p) { p.l += dt; if (p.k) { p.x += p.vx * dt; p.z += p.vz * dt; p.vz -= 14 * dt; if (p.z < 0) p.l = p.m; } else p.y += dt * .9; }); P = P.filter(function (p) { return p.l < p.m; }); if (hooks.tick) hooks.tick(dt);
    }
    function loop(n) { if (dead) return; raf = W.requestAnimationFrame(loop); if (n - last < 28) return; step(Math.min(.06, (n - last) / 1000 || 0)); last = n; draw(); }
    /* all of the field is on the page, whatever its shape, and the painting fills the rest */
    function size() { var r = cv.getBoundingClientRect(), d = Math.min(2, W.devicePixelRatio || 1); if (r.width < 2) return; w = cv.width = Math.round(r.width * d); h = cv.height = Math.round(r.height * d); k = Math.max(Math.min(w / 32.4, h / 32.6), w / PW, h / PH); ox = clamp(w / 2 - 16 * k, w - (X0 + PW) * k, -X0 * k); oy = clamp(h - 24.9 * k, h - (S0 + PH) * k, -S0 * k); draw(); }
    function at(e) { var r = cv.getBoundingClientRect(), d = w / r.width; return [((e.clientX - r.left) * d - ox) / k, ((e.clientY - r.top) * d - oy) / k / SE]; }
    var ro = W.ResizeObserver ? new W.ResizeObserver(size) : null; if (ro) ro.observe(cv); else W.addEventListener('resize', size); function down() { return !!ghost; } q.s.who.forEach(function (a) { place(a, 9); }); water2(); for (var c0 = 0; c0 < N * N; c0++) NOW[c0] = TO[c0]; size(); if (!still) raf = W.requestAnimationFrame(loop);
    return { at: at, draw: draw, state: S, set: function (o) { Object.assign(G, o); if (still) { step(1); draw(); } }, cursor: function (c) { cur = c; if (still) draw(); }, get cur() { return cur; }, hint: function (L) { hint = L; hintAt = t; if (still) draw(); }, get hinted() { return !!hint; }, ghost: function (p) { ghost = p; if (still) draw(); }, get showing() { return ghost; }, water: function () { water2(); if (still) { pour(1); draw(); } }, chip: function () { return !!(gl && gl.ok); },
      mud: function (x, y) { if (still) return; for (var i = 0; i < 3; i++) P.push({ k: 1, x: x, y: y, z: .2, vx: (rnd() - .5) * 5, vz: 3 + rnd() * 3, r: .09 + rnd() * .10, l: 0, m: .7 }); }, step: step,
      /* where a place on the land is on the page, for the checks and for a tap that is not a finger's */
      spot: function (x, y) { var r = cv.getBoundingClientRect(), d = w / r.width; return [r.left + X(x) / d, r.top + Y(y) / d]; },
      destroy: function () { dead = true; W.cancelAnimationFrame(raf); if (ro) ro.disconnect(); else W.removeEventListener('resize', size); if (gl) gl.free(); } };
  }

  var BACK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  /* o: { still, sfx, easy, D, out } → done(how many came in dry, of nine). D is the words: data-nagar.js STANDS[2] */
  function Stand(host, o, done) {
    var D = o.D, T = W.IND_NAGAR_TOWN, still = o.still, q = { s: R.start({ easy: o.easy }), live: false, out: false, names: D.who }, phase = 'before', dead = false, timers = [], bd, down = null, spade = null, pin = null, said = '', idle = 0, brain = null, asked = false, tries = 0, slow = 0;
    host.innerHTML = '<div class="ng-st ng-st2"><div class="ng-rain"><canvas tabindex="0" role="application"></canvas><button class="ng-ib ng-out" data-s="out" aria-label="Leave the stand">' + BACK + '</button></div><div class="ng-side ng-stside"><h2 class="ng-nm">' + D.name + '</h2><div class="ng-week"></div><ul class="ng-nine"></ul><p class="ng-say" aria-live="polite"></p><div class="ng-dug"></div><div class="ng-do"><button class="ng-b" data-s="ask" data-k="ask"></button><button class="ng-b" data-s="again" data-k="again"></button><button class="ng-go" data-s="go" data-k="go"></button></div></div></div>';
    var $ = function (c) { return host.querySelector(c); }, cv = $('canvas'); cv.style.touchAction = 'none'; cv.setAttribute('aria-label', D.aria);
    function sfx(k) { o.sfx(k); } function wait(ms) { return new Promise(function (r) { timers.push(setTimeout(r, still ? 60 : ms)); }); } function rain(v) { if (W.IND_SFX && W.IND_SFX.rain && !still) W.IND_SFX.rain(v); }
    function say(x, quiet) { if (x === said) return; said = x; $('.ng-say').textContent = x; if (o.say && !quiet) o.say(x); }
    function n9() { return R.dry(q.s); }
    function low(n) { return n.charAt(0).toLowerCase() + n.slice(1); }
    function list(L, mid) { var a = L.map(function (x, i) { var n = D.who[x.id]; return i || mid ? low(n) : n; }); return a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0]; }
    function put(x, free, cut) { return x.replace(/\{(free|cut)\}/g, function (m, k, i) { var L = k === 'free' ? free : cut; return L && L.length ? list(L, i > 0 && !/[.!] $/.test(x.slice(0, i))) : ''; }); }
    function cutOff() { return R.due(q.s).filter(function (a) { return !R.dryAt(q.s.now, a); }); }
    function state(a) { return a.at === 'in' ? ['in', 'in, and dry'] : a.at === 'wet' ? ['wet', 'in, wet and safe'] : a.day > q.s.day + 1 || !q.live && phase !== 'night' ? ['', 'coming on day ' + a.day] : R.dryAt(q.s.now, a) ? ['go', 'walking in'] : ['cut', 'cut off by the water']; }
    var seen = '';
    function panel(force) {
      var s = q.s, end = phase === 'end' || phase === 'dawn', on = phase === 'day', due = R.due(s), key = [phase, s.day, s.left, bd && bd.hinted, asked, s.who.map(function (a) { return state(a)[0]; })].join(), i; if (key === seen && !force) return; seen = key;
      var foc = document.activeElement && host.contains(document.activeElement) ? document.activeElement.getAttribute('data-k') : null;
      $('.ng-week').innerHTML = '<p class="ng-lampn"><b>' + n9() + '</b> of 9 in, and dry</p><ol aria-label="Day ' + (s.day + 1) + ' of 7">' + R.DAY.map(function (d, i) { return '<li class="' + (end || i < s.day ? 'was' : i === s.day && phase !== 'before' ? 'on' : '') + '">' + (i + 1) + '</li>'; }).join('') + '</ol>';
      $('.ng-nine').innerHTML = s.who.map(function (a) { var z = state(a); return '<li class="' + z[0] + '" title="' + D.who[a.id] + ': ' + z[1] + '"><img src="' + T.path + 'n2/t-' + a.id + '.webp" alt=""><span class="sr-only">' + D.who[a.id] + ': ' + z[1] + '</span></li>'; }).join('');
      var pips = ''; for (i = 0; i < R.hands(s); i++) pips += '<i' + (i < s.left ? ' class="on"' : '') + '></i>'; $('.ng-dug').innerHTML = on ? '<span>' + (s.left === 1 ? '1 ditch' : s.left + ' ditches') + ' left today</span><b aria-hidden="true">' + pips + '</b>' : ''; $('.ng-dug').hidden = !on;
      var a = $('[data-s="ask"]'), b = $('[data-s="again"]'), c = $('[data-s="go"]'), out = on && due.length > 0; a.hidden = b.hidden = !on; a.innerHTML = D.askb; a.disabled = asked || !cutOff().length || !s.left; b.innerHTML = 'Start this day again'; b.disabled = s.left >= R.hands(s) && !s.who.some(function (x, i) { return x.at !== s.keep.who[i].at; });
      c.className = out ? 'ng-b ng-late' : 'ng-go'; c.disabled = phase === 'lift' || phase === 'night' || phase === 'dawn';
      c.innerHTML = phase === 'before' ? D.call : phase === 'lift' ? 'Look up…' : phase === 'under' ? D.come : phase === 'end' ? 'Out into the morning' : phase === 'dawn' ? 'It stops…' : phase === 'night' ? 'Night…' : out ? 'Let the night come<small>' + D.left.replace('{who}', list(due)) + '</small>' : (s.day === 6 ? 'The last night' : 'On to day ' + (s.day + 2)) + '<small>' + D.clear + '</small>';
      if (foc) { var f = host.querySelector('[data-k="' + foc + '"]'); if (f && !f.disabled && !f.hidden) f.focus({ preventScroll: true }); }
    }
    /* the rules run a few ticks for every picture */
    function ticks(n) { for (var i = 0; i < n; i++) { var ev = R.tick(q.s, phase !== 'day'); if (ev && ev[0] === 'in') { sfx('sab-build'); idle = 0; var d = R.due(q.s), c = cutOff(); say(D.who[ev[1].id] + ': in, and dry.' + (d.length ? c.length ? ' ' + put(D.still, null, c) : '' : ' ' + D.all)); if (!d.length) bd.hint(null); } else if (ev && ev[0] === 'go') sfx('sab-road'); } }
    function tick(dt) { if (dead || phase !== 'day') return; ticks(4); panel(); idle += dt; if (brain && !brain.done) brain.step(5); if (!bd.hinted && !bd.showing && !down && !spade && !pin && q.s.left && idle > (o.easy ? 1 : q.s.day ? tries ? 9 : 16 : .6) && cutOff().length) offer(); }
    /* with motion turned off nothing moves by itself: after each ditch everything is simply where it ends up */
    function settle() { if (!still) return; for (var i = 0; i < 40 && (i < 1 || R.due(q.s).some(function (a) { return R.dryAt(q.s.now, a); })); i++) ticks(120); bd.water(); bd.step(1); bd.draw(); panel(true); }
    function think() { brain = cutOff().length ? R.think(q.s) : null; }
    /* the hand comes by itself on the first morning, for the youngest every morning, and for anybody who has sat and looked for a while */
    function offer(ask) {
      if (!cutOff().length || !q.s.left) return; var L = q.s.day === 0 && !q.s.ditch.length ? R.SHOW[0] : null; if (!L) { if (!brain) think(); L = ask || still ? brain.step().best : brain.done ? brain.best : null; if (!L && !brain.done) return; }
      if (!L) { if (!ask) { idle = -30; return; } L = R.rescue(q.s); bd.water(); say(D.mended); } else if (ask) say(D.ask); bd.hint(L); asked = !!ask || asked; panel(true);
    }
    function day() {
      phase = 'day'; q.live = true; idle = 0; tries = 0; asked = false; pin = down = spade = null; bd.ghost(null); bd.hint(null); bd.water(); think(); var s = q.s, c = cutOff(); q.s.phase = 'day';
      say((s.mended && s.day ? D.mend + ' ' : '') + (!c.length ? put(D.dry, R.due(s)) : R.hit(s) || s.day === 3 ? D.day[s.day] : put(D.plain, null, c))); bd.set({ night: 0, rain: .55 + s.day * .065 }); rain(.5 + s.day * .08); panel(true); if (still) { settle(); if (!s.day || o.easy) offer(); }
    }
    function lift() { phase = 'lift'; panel(true); say(D.lift); sfx('unlock'); bd.set({ lift: 1 }); wait(2900).then(function () { if (dead) return; phase = 'under'; say(D.quote); panel(true); $('[data-s="go"]').focus({ preventScroll: true }); }); }
    function night() {
      phase = 'night'; q.live = false; bd.hint(null); bd.ghost(null); bd.cursor(null); down = spade = pin = null; var last = q.s.day === 6, was = q.s.day, got; sfx('sab-turn'); bd.set({ night: 1 }); panel(true);
      wait(700).then(function () { if (dead) return; got = R.night(q.s); say(got.length ? D.fetch.replace('{who}', list(got)) : last ? D.last : D.night[was % D.night.length]); bd.water(); panel(true); return wait(got.length ? 4000 : 2700); })
        .then(function () { if (dead) return; if (!last) return day(); phase = 'dawn'; panel(true); rain(0); bd.set({ night: 0, rain: 0 }); q.s.phase = 'end'; say(D.stop); return wait(1300).then(function () { if (dead) return; q.out = true; bd.set({ dawn: 1 }); sfx('sab-peace'); return wait(3600); }).then(function () { if (dead) return; bd.set({ lift: 0 }); return wait(2700); }).then(function () { if (dead) return; phase = 'end';   /* everybody is out before the hill comes down */ if (still) { bd.step(1); bd.draw(); } var n = n9(); sfx(n > 4 ? 'win' : 'finish'); say(n === 9 ? D.end[0] : n ? D.end[1].replace('{n}', n) : D.end[2]); panel(true); $('[data-s="go"]').focus({ preventScroll: true }); }); });
    }
    /* what a line would do, said while the finger is still down; and what it did, when it is lifted */
    function would(P) { var z = R.plan(q.s, P); if (!q.s.left) { say(D.tired, 1); return z; } bd.ghost(z); say(!z.ok ? D.no[z.why] : !z.cut.length ? z.news.length ? put(D.good, z.news) : D.more : z.news.length ? put(D.some, z.news, z.cut) : put(D.bad, null, z.cut), 1); return z; }
    function dig(P) {
      var had = cutOff().length, z = R.dig(q.s, P); bd.ghost(null); bd.cursor(null); idle = 0; if (!z.ok) { tries++; sfx('tap'); say(D.no[z.why] || D.tired); panel(true); return z; }
      bd.hint(null); asked = false; sfx('sab-road'); z.P.forEach(function (p, i) { if (i < 9) bd.mud(p[0], p[1]); }); bd.water(); var c = cutOff(); if (c.length >= had) tries++; think(); say(!c.length ? had ? put(D.went, z.news) : D.more : z.news.length ? put(D.half, z.news, c) : put(q.s.left ? D.nope : D.tired, null, c)); panel(true); settle(); return z;
    }
    function inside(p) { return [clamp(p[0], .3, 31.7), clamp(p[1], 6.2, R.river(q.s) + .5)]; }
    function start(e) { if (phase !== 'day' || down || e.button > 0) return; e.preventDefault(); cv.focus({ preventScroll: true }); try { cv.setPointerCapture(e.pointerId); } catch (x) {} var p = inside(bd.at(e)); down = { id: e.pointerId, P: [p], at: 0 }; spade = null; bd.hint(null); idle = 0; bd.cursor([p[0], p[1], R.onWater(q.s, p).d < 2.2 ? 1 : 0]); if (R.onWater(q.s, p).d >= 2.2 && !pin) say(D.no.start, 1); }
    function move(e) { if (!down || e.pointerId !== down.id) return; e.preventDefault(); var p = inside(bd.at(e)), l = down.P[down.P.length - 1]; idle = 0; if (Math.sqrt(Math.pow(p[0] - l[0], 2) + Math.pow(p[1] - l[1], 2)) < .4) return; down.P.push(p); bd.cursor([p[0], p[1], 1]); var n = Date.now(); if (n - down.at < Math.min(90, slow * 3)) { down.late = 1; return; } down.at = n; down.late = 0; would(down.P); slow = Date.now() - n; }
    /* a line, or two touches: one on the water, one where it should go */
    function stop(e) {
      if (!down || e.pointerId !== down.id) return; var P = down.P; down = null; if (e.type === 'pointercancel') { bd.ghost(null); bd.cursor(null); return; }
      if (P.length < 3) { if (pin) { P = [pin, P[P.length - 1]]; pin = null; dig(P); } else if (R.onWater(q.s, P[0]).d < 2.2) { pin = P[0]; bd.ghost(null); bd.cursor([pin[0], pin[1], 1]); say(D.touch); } else { bd.cursor(null); say(D.no.start); } return; }
      pin = null; dig(P);
    }
    /* by the keys: the arrows move the ring, Space begins a ditch and Space ends it */
    function spadeTo(dx, dy) { var a = bd.cur || [5, 9.8, 0], b = inside([a[0] + dx, a[1] + dy]); idle = 0; bd.hint(null); bd.cursor([b[0], b[1], spade ? 1 : 0]); if (spade) { spade.push(b); would(spade); } panel(); }
    function click(e) {
      var b = e.target.closest && e.target.closest('button'); if (!b || b.disabled) return; var s = b.getAttribute('data-s');
      if (s === 'out') { if (o.out) o.out(); } else if (s === 'ask') { sfx('tap'); pin = null; bd.cursor(null); offer(true); } else if (s === 'again') { sfx('tap'); R.again(q.s); day(); }
      else if (s === 'go') { if (phase === 'before') lift(); else if (phase === 'under') { sfx('sab-road'); day(); } else if (phase === 'day') night(); else if (phase === 'end') done(n9(), q.s); }
    }
    host.addEventListener('click', click); cv.addEventListener('pointerdown', start); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', stop); cv.addEventListener('pointercancel', stop);
    bd = board(cv, q, T.img, still, { tick: tick }); say(D.begin); panel(true); rain(.5);
    return { get q() { return q.s; }, get phase() { return phase; }, get said() { return said; }, board: bd, out: o.out, day: day, dig: dig, offer: offer, set: function (f) { f(q.s); bd.water(); panel(true); if (still) bd.draw(); }, jump: function (p) { phase = p; panel(true); }, ask: null,
      key: function (e) {
        var v = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (phase !== 'day') return !!v;
        if (v) { if (document.activeElement !== cv) cv.focus({ preventScroll: true }); spadeTo(v[0], v[1]); return true; }
        if ((e.key === ' ' || e.key === 'Enter') && document.activeElement === cv) { var c = (bd.cur || [5, 9.8]).slice(0, 2); if (spade) { var P = spade; spade = null; dig(P); } else { spade = [c]; bd.hint(null); bd.cursor([c[0], c[1], 1]); say(R.onWater(q.s, c).d < 2.2 ? D.spade : D.no.start); } return true; }
        var b = { h: 'ask', u: 'again', n: 'go' }[e.key.toLowerCase()]; if (b) { b = $('[data-s="' + b + '"]'); if (!b.disabled && !b.hidden) b.click(); return true; } return false;
      }, destroy: function () { dead = true; timers.forEach(clearTimeout); rain(0); bd.destroy(); host.removeEventListener('click', click); } };
  }
  W.IND_NAGAR_STAND2 = { make: Stand };
})(window);
