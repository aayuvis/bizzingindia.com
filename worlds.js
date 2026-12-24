/* worlds.js — THE FIFTEEN WORLDS, and the colours each one gives the app.

   THE LOOK (owner, 24 Dec 2026: "look at bizzingpath and new bizzing bee and make overall ui change").
   A world is three things now: its COLOUR on the one button and everything that marks "now"; its
   PAINTING, day and night, across the top of Today and in the picker; and its LOOP of music. The page
   behind the words is plain, in every world, so a child reads words on a solid ground — the old ambient
   layer (worlds-art.js, 64 KB gzipped on every phone, 14 moving things behind the text) is retired.

   Each world is written as ONE accent and two companions for the day, and the same for the night. Every
   other colour is worked out here, and moved until its text reads (4.5 to 1 or better on every surface it
   can sit on), so a sixteenth world needs one row and nothing else. tools/check-contrast.js measures the
   result on pixels in all fifteen, day and night.

   EDITORIAL (CLAUDE.md, docs/05): every world carries a `credit` naming its tradition and its place.
   Nothing sacred is decoration: Pujo is pandal craft and the ekchala murti as its potters build it. */
(function () {
  'use strict';
  function hx(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function mix(a, b, t) {
    var A = hx(a), B = hx(b), s = '#', i, v;
    for (i = 0; i < 3; i++) { v = Math.round(A[i] + (B[i] - A[i]) * t).toString(16); s += (v.length < 2 ? '0' : '') + v; }
    return s;
  }
  function lum(h) { var c = hx(h); return c.reduce(function (s, v, i) { v /= 255;
    v = v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function ratio(x, y) { var A = lum(x), B = lum(y); return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05); }
  /* the smallest step of `a` toward `b` that reads at `min` on every one of `on` */
  function until(a, b, on, min) {
    for (var t = 0; t <= 1; t += 0.03) {
      var c = mix(a, b, t), ok = true;
      for (var i = 0; i < on.length; i++) if (ratio(c, on[i]) < min) { ok = false; break; }
      if (ok) return c;
    }
    return b;
  }
  var W = [
    { id: 'delhi6', name: 'Delhi 6', region: 'Purani Dilli, Delhi',
      note: 'Jalebi spirals, wheeling kabootar and rickshaw bells in the lanes of Chandni Chowk.',
      credit: 'Purani Dilli street life — Chandni Chowk & the Red Fort sandstone, Delhi. Drawn in-house.',
      t: { accent: '#ba4a2a', accent2: '#e9a13b', festive: '#2e7d6e' },
      n: { accent: '#f0a55c', accent2: '#ffd08a', festive: '#5fbfa8' } },
    { id: 'mumbai', name: 'Mumbai Bustle', region: 'Mumbai, Maharashtra',
      note: 'Local trains, dabbawala tiffins and a necklace of lights along Marine Drive.',
      credit: 'Mumbai city life — local trains, dabbawalas, monsoon and art-deco Marine Drive. Drawn in-house.',
      t: { accent: '#256d85', accent2: '#f2b90d', festive: '#d94e63' },
      n: { accent: '#6fc6e0', accent2: '#ffcf4d', festive: '#ff8fa3' } },
    { id: 'pujo', name: 'Durga Pujo', region: 'Kolkata, West Bengal',
      /* Pandal craft AND the murti it is built for, in the traditional ekchala.
         She never animates and is never interactive — see pjDurga(). */
      note: 'Bamboo pandals rising, the dhaak keeping time, and Ma Durga in the ekchala with her lion.',
      credit: 'Durga Pujo, Kolkata — pandal craft in bamboo, cloth and light, and the ekchala murti as the Kumartuli potters build it in Ganga clay. Drawn in-house.',
      t: { accent: '#c1272d', accent2: '#e8b00e', festive: '#ee7a3b' },
      n: { accent: '#ff8f6b', accent2: '#ffd45e', festive: '#ffab5e' } },
    { id: 'dallake', name: 'Dal Lake', region: 'Srinagar, Kashmir',
      note: 'A shikara glides through mirror water while chinar leaves drift down.',
      credit: 'Dal Lake, shikara craft and Kashmiri papier-mâché florals — Srinagar, Kashmir. Drawn in-house.',
      t: { accent: '#33718a', accent2: '#d9822b', festive: '#b04a3a' },
      n: { accent: '#79c2dc', accent2: '#ffc077', festive: '#e08a76' } },
    { id: 'rajasthan', name: 'Forts of Rajasthan', region: 'Rajasthan',
      note: 'Kites loop over jharokha windows and a camel caravan walks the golden sand.',
      credit: 'Jharokha stonework, bandhani and leheriya — Rajasthan. Drawn in-house.',
      t: { accent: '#2d5f9e', accent2: '#dfa032', festive: '#d8447c' },
      n: { accent: '#8fb4e8', accent2: '#ffc861', festive: '#ff86b4' } },
    { id: 'madhubani', name: 'Madhubani', region: 'Mithila, Bihar',
      note: 'Fish, lotuses and suns, double-outlined, painted by women on village walls.',
      credit: 'In the idiom of Madhubani (Mithila) painting — Mithila, Bihar. A living tradition painted by Mithila women; rendered in-house until a Mithila artist is commissioned.',
      t: { accent: '#c63c28', accent2: '#e2951f', festive: '#2f6f5e' },
      n: { accent: '#ef7f68', accent2: '#ffc06a', festive: '#63b79e' } },
    { id: 'taj', name: 'Taj Mahal', region: 'Agra, Uttar Pradesh',
      note: 'Marble catching the dawn, flowers set in stone, a garden in perfect halves.',
      credit: 'Pietra-dura inlay and char-bagh geometry of the Taj Mahal — Agra, Uttar Pradesh. Drawn in-house.',
      t: { accent: '#8c5a74', accent2: '#c99a4b', festive: '#3e7c6f' },
      n: { accent: '#d1a0bb', accent2: '#e8c88a', festive: '#7fc0b1' } },
    { id: 'cricket', name: 'Cricket Fever', region: 'All of India',
      /* Deliberately team-agnostic and league-agnostic (no trademarks). */
      note: 'Floodlights on, scoreboard ticking, a six sailing over the rope.',
      credit: 'Cricket — India’s shared festival, every gully and maidan. Drawn in-house; no team or league marks.',
      t: { accent: '#1e7a46', accent2: '#efb71e', festive: '#e0483f' },
      n: { accent: '#4fd08a', accent2: '#ffd75e', festive: '#ff8f86' } },
    { id: 'bollywood', name: 'Bollywood', region: 'Mumbai, Maharashtra',
      note: 'Hand-painted posters, marquee bulbs chasing and one dramatic shimmer.',
      credit: 'Hand-painted film-poster and marquee craft of Hindi cinema — Bombay’s poster painters. Drawn in-house.',
      t: { accent: '#c42a6c', accent2: '#f0a519', festive: '#2c63a8' },
      n: { accent: '#ff77ab', accent2: '#ffc45e', festive: '#7ba6ef' } },
    { id: 'antariksh', name: 'Antariksh', region: 'Sriharikota to the stars',
      /* No space-agency name, logo or insignia — our own rocket silhouette. */
      note: 'Countdown, lift-off — a rocket climbs from the coast into a field of stars.',
      credit: 'India’s space adventure — countdowns, launch arcs and tracking dishes. Drawn in-house; no agency marks.',
      t: { accent: '#27407f', accent2: '#e8862b', festive: '#5b4fc0' },
      n: { accent: '#8fa6ef', accent2: '#ffab5e', festive: '#a394ff' } },
    { id: 'diwali', name: 'Diwali Nights', region: 'All of India',
      /* SACRED-SAFE: diyas, phuljhari, rangoli, toran — never deities as decor. */
      note: 'Rows of diyas flickering, phuljhari sparks and rangoli at every doorstep.',
      credit: 'Diya, rangoli and toran craft of Diwali — celebrated across India. Drawn in-house; no deities as decor.',
      t: { accent: '#b3541e', accent2: '#f0ac29', festive: '#8a3a69' },
      n: { accent: '#ffb454', accent2: '#ffd479', festive: '#e58ab5' } },
    { id: 'holi', name: 'Holi Hai', region: 'All of India',
      note: 'Clouds of gulal blooming, pichkari arcs, white kurtas turning rainbow.',
      credit: 'Gulal and pichkari play of Holi — celebrated across India. Drawn in-house.',
      t: { accent: '#c43ba0', accent2: '#efb61c', festive: '#2f9e62' },
      n: { accent: '#ff8ad4', accent2: '#ffce5e', festive: '#5fd497' } },
    { id: 'truck', name: 'Truck Art', region: 'Highway India',
      note: 'Marigolds, painted eyes and PHIR MILENGE on the tailboard of a singing truck.',
      credit: 'Indian truck art — painted-lorry workshops of Punjab, Rajasthan and Namakkal, Tamil Nadu. Rendered in-house until a truck-art ustaad is commissioned.',
      t: { accent: '#0f6bb4', accent2: '#f2b211', festive: '#e0345c' },
      n: { accent: '#5cb3ee', accent2: '#ffcb52', festive: '#ff7d9c' } },
    { id: 'dance', name: 'Dances of India', region: 'Many traditions, all India',
      /* Generic dancer silhouettes across forms — never deity iconography. */
      note: 'Ghungroo bells, graceful mudras and footwork drawing its own rhythm line.',
      credit: 'Dance traditions of India — ghungroo, mudra and rhythm across many forms. Drawn in-house; no deity iconography.',
      t: { accent: '#a62b52', accent2: '#d99c27', festive: '#2f7a72' },
      n: { accent: '#ef7e9e', accent2: '#ffc85f', festive: '#63bdb2' } },
    { id: 'patterns', name: 'Patterns of India', region: 'Many regions',
      note: 'Bandhani dots, ajrakh blocks, phulkari threads — India printed, tied and woven.',
      credit: 'Bandhani — Kutch & Rajasthan · Ajrakh — Kutch, Gujarat · Phulkari — Punjab · Kolam — Tamil Nadu · Ikat — Odisha & Telangana. Rendered in-house until artisans are commissioned.',
      t: { accent: '#29527a', accent2: '#c98a2b', festive: '#b23a48' },
      n: { accent: '#87aede', accent2: '#e4b565', festive: '#e4808c' } }
  ];

  var INK = '#15171b', NIGHT = '#0b0d10';
  function day(t) {
    var acc = until(t.accent, '#000000', ['#ffffff'], 4.7), ground = mix('#f5f6f8', acc, 0.055), card2 = mix('#f3f4f6', acc, 0.06),
        soft = mix('#ffffff', acc, 0.12), tint = mix('#ffffff', t.accent2, 0.26), on = ['#ffffff', ground, card2, soft, tint];
    return { ground: ground, ground2: ground, card: '#ffffff', card2: card2, tint: tint, text: INK, text2: '#343a44',
      muted: until('#6a7280', INK, on, 4.9), accent: acc, 'on-accent': '#ffffff', 'accent-soft': soft, 'accent-ink': until(acc, INK, on, 4.9),
      accent2: t.accent2, accent3: t.festive, festive: t.festive, mist: mix('#dfe2e7', acc, 0.08), good: '#1b7a45', bad: '#b8322b',
      'good-soft': '#dff3e6', 'bad-soft': '#fde6e3', 'good-ink': '#155f36', 'bad-ink': '#8f2620', dot: 'transparent', line: 'rgba(21,23,27,.07)', line2: 'rgba(21,23,27,.15)' };
  }
  function night(n) {
    var a = n.accent, ground = mix(NIGHT, a, 0.075), card = mix('#14171c', a, 0.1), card2 = mix('#1e222a', a, 0.14),
        soft = mix(card, a, 0.2), tint = mix('#14171c', n.accent2, 0.2), on = [card, ground, card2, soft, tint];
    var acc = until(a, '#ffffff', [NIGHT, card, card2], 6.4);
    return { ground: ground, ground2: ground, card: card, card2: card2, tint: tint, text: '#f4f5f6', text2: '#d5d9df',
      muted: until('#a3aab5', '#ffffff', on, 5), accent: acc, 'on-accent': NIGHT, 'accent-soft': soft, 'accent-ink': until(acc, '#ffffff', on, 4.9),
      accent2: n.accent2, accent3: n.festive, festive: n.festive, mist: mix('#2c313a', a, 0.1), good: '#5bd08a', bad: '#ff8f84',
      'good-soft': '#17382a', 'bad-soft': '#45201d', 'good-ink': '#8be8b1', 'bad-ink': '#ffb3ab', dot: 'transparent', line: 'rgba(255,255,255,.08)', line2: 'rgba(255,255,255,.17)' };
  }
  function rule(sel, p) { return sel + '{' + Object.keys(p).map(function (k) { return '--' + k + ':' + p[k]; }).join(';') + '}\n'; }
  var css = W.map(function (w) {
    var sel = ':root[data-world="' + w.id + '"]';
    return rule(sel + ':not([data-mode="night"])', day(w.t)) + rule(sel + '[data-mode="night"]', night(w.n));
  }).join('');
  var st = document.createElement('style'); st.id = 'worlds'; st.textContent = css; document.head.appendChild(st);

  /* ALL FIFTEEN IN THE PICKER, under the family's one rule (standard §7; FIX-INDIA §2): worlds 1–2 are open to
     everyone, the rest open with the family plan or for 240 coins, and worlds 1–6 each hold two avatar packs
     (economy.js WORLD_ORDER, avatar-catalogue.js). The order is the rule. */
  var list = ['delhi6', 'madhubani', 'diwali', 'pujo', 'cricket', 'antariksh', 'mumbai', 'rajasthan', 'taj', 'holi',
              'dallake', 'bollywood', 'truck', 'dance', 'patterns'].map(function (id) {
    return W.filter(function (w) { return w.id === id; })[0];
  }).map(function (w) { return { id: w.id, name: w.name, region: w.region, note: w.note, credit: w.credit, full: true, tokens: day(w.t), night: night(w.n), tile: '' }; });
  window.IND_WORLDS = {
    list: list,
    get: function (id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; },
    /* the world's painting for the strip on Today: the mode on screen only, phone copy under 900px */
    plate: function (id, isNight) {
      var k = id + (isNight ? '-night' : '-day');
      return (window.IND_WORLD_BG || []).indexOf(k) < 0 ? '' : ((window.innerWidth || 1280) <= 900 ? 'art/worlds/sm/' : 'art/worlds/') + k + '.jpg';
    }
  };
})();
