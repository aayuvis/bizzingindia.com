/* Bizzing India — PLAY · Akshar, letters in the family's own script (docs/34, the stage; docs/32, what pays).

   A child reads, builds and writes in THEIR FAMILY'S script. It is never "Hindi = Indian": the start page
   offers all nine scripts, each in its own letters, the family's tongue already chosen (data-tongue.js → its
   Bhasha pack), and Hindi only when no tongue is set (CLAUDE.md rule 8). A tongue whose letters the app does
   not hold yet chooses nothing: the game asks.

   One slate, one mouse, solid blocks. Each level is its own little game:
     1  hear it, pick it      a letter is heard; it is one of two, then three, then four blocks. The last
                              one is a word with its picture: which letter does it begin with?
     2  put the vowel sign on the letter stands on the slate; a sign is dropped on it, the syllable is
                              shaped as one and said as one
     3  build the word        a picture and a sound; its pieces go up in order
     4  twins and pairs       find the odd one out among letters that look alike; hear one of the two that
                              are confused; join two letters into one
     5  write it              trace the letter in chalk — ONLY where likhna.js can draw the guide
                              (Devanagari); any other script spells a longer word by ear, and says why

   WHICH LETTERS LOOK ALIKE is measured, never typed: every letter of the script is drawn once, small and
   unseen, in the face the child reads, and the shapes are compared (looks()). ब and व, ক and ফ, த and ந,
   ਹ and ਰ come out by themselves, in all nine scripts.

   DATA: every letter, sign, conjunct and word comes from the Bhasha script modules and packs at run time.
   Typed here: the nine names and letter counts the start page needs before a pack is loaded (LIST), held
   equal to the packs by check-akshar `names`.

   THE RENDERING RULE (critical). Every syllable or word a child SEES is one shaped text string — a single
   text node in an element carrying its `lang` (dir="rtl" for Urdu), in the script's real face (app.css
   :lang()). The blocks are input only; the slate always shows shaped text, so the shirorekha stays unbroken,
   ि sits before its consonant and Tamil signs reorder. Nothing sets letter-spacing; line-height ≥ 1.7. Its
   size is fitted to the ink the font really draws, so every script stands equally large and centred. The
   target is never on screen while it is being built: only its sound and its roman name.

   REVIEW: Devanagari is released. The owner opened every other script before a native reader checked it
   (9 Oct 2026) — a publisher's decision, never a sign-off: the choice, the board and the sheet all say so. */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : null;
  if (!W) return;
  var D = W.document;

  var CSS = [
    '.ak{--slate:#20352E;--frame:#7A4A22;--chalk:#FFFDF8;--chalk2:#C9DDD0;--dust:rgba(255,253,248,.3);position:relative;display:flex;flex-direction:column;gap:12px;width:100%;flex:none;font-family:var(--body);-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}',
    '[data-mode="night"] .ak{--slate:#14231E;--frame:#5E3A1C}',
    '.ak.wide{flex-direction:row;gap:16px}',
    /* the slate: a thing on the stage, dark and flat, in its wooden frame */
    '.ak-slate{position:relative;box-sizing:border-box;flex:1 1 0;min-width:0;min-height:0;display:flex;flex-direction:column;gap:4px;padding:18px;border-radius:26px;background:var(--slate);color:var(--chalk);box-shadow:inset 0 0 0 9px var(--frame),0 6px 0 var(--edge);transition:box-shadow .12s}',
    '.ak-slate.drop{box-shadow:inset 0 0 0 9px #FFC233,0 6px 0 var(--edge)}',
    '.ak-side{flex:none;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0}',
    '.ak.full .ak-side,.ak.bare .ak-slate{display:none}',
    /* what is asked: the sound first, its name in roman beside it */
    '.ak-ask{flex:none;display:flex;align-items:center;justify-content:center;gap:14px;min-height:0}',
    '.ak-ask.big{flex:1 1 0;padding-right:var(--mr,0)}',
    '.ak-ask i{font-style:normal;display:block;font:700 clamp(17px,calc(var(--bs,50px)*.3),26px)/1.2 var(--body);color:var(--chalk2)}',
    '.ak-ask b,.ak-nm{display:block;font:900 34px/1.04 var(--display);letter-spacing:-.03em;color:var(--chalk);overflow-wrap:anywhere}',
    '.ak-ask.big b{font-size:clamp(40px,var(--bs,60px),120px)}.ak-ask.big b.long{font-size:clamp(28px,calc(var(--bs,60px)*.6),64px)}',
    '.ak-hear{flex:none;width:60px;height:60px;padding:0;border:0;border-radius:50%;display:grid;place-items:center;background:#FFC233;color:#14161A;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.35)}',
    '.ak-hear svg{width:54%;height:54%}.ak-ask.big .ak-hear{width:var(--hs,96px);height:var(--hs,96px)}',
    '.ak-hear:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.35)}',
    '.ak-hear.on svg{animation:ak-say .5s ease-out 2}',
    /* the big shaped display: ONE text node, its lang on the same element */
    '.ak-show{position:relative;flex:1 1 0;min-width:0;min-height:0;display:grid;place-items:center;border-radius:18px}',
    '.ak-sgn{display:inline-block;margin:0 .35em 0 .1em}',   /* a sign on its own hangs over its width: the next word stands clear */
    '.ak.held .ak-ask+.ak-show:not(.two):not(.join){margin-right:var(--mr,0)}',   /* the answer stands beside the mouse, never behind it */
    '.ak-show.two{grid-template-columns:repeat(2,minmax(0,1fr))}.ak-show.join{grid-template-columns:minmax(0,1fr) 30px minmax(0,1fr)}',
    '.ak-show.two>span,.ak-show.join>span{position:relative;width:100%;height:100%;min-width:0;min-height:0}',
    '.ak-glyph,.ak-word,.ak-t{position:absolute;left:50%;top:50%;display:block;white-space:nowrap;font-weight:700;transform:translate(-50%,-50%);pointer-events:none}',   /* its line box is far taller than its ink: it must never take a neighbour's tap */
    '.ak-glyph,.ak-word{color:var(--chalk)}.ak .good{color:#C4F27E}',
    '.ak [lang]{line-height:1.8}.ak [lang="ur"]{line-height:2.3}',
    '.ak-empty{width:min(72%,340px);height:62%;max-height:150px;border-radius:22px;border:4px dashed var(--chalk2);opacity:.75}',
    '.ak-plus{font:900 34px/1 var(--display);color:var(--chalk2);text-align:center}',
    '.ak-slots{flex:none;display:flex;gap:8px;justify-content:center}.ak-slots i{width:34px;height:10px;border-radius:5px;background:var(--dust)}.ak-slots i.f{background:#FFC233}',
    '.ak-made{flex:none;display:flex;gap:12px;justify-content:center;min-height:0;padding-right:var(--mr,0);color:var(--chalk2);overflow:hidden}.ak-made [lang]{font-size:23px;line-height:1.7;font-weight:600}.ak-made:empty{display:none}',
    '.ak-pic{flex:none;display:grid;place-items:center;width:var(--ps,84px);height:var(--ps,84px);border-radius:24%;background:#FFF3D6}.ak-pic svg,.ak-pic img{display:block;width:80%;height:80%;object-fit:contain}',
    /* right: the letter takes the whole slate, with a word that uses it */
    '.ak-tell{flex:none;display:flex;align-items:center;justify-content:center;gap:16px;min-height:0;padding:0 var(--mr,0) 6px 6px}.ak-tell>div{min-width:0}',
    '.ak-tell .ak-w2{display:block;font-size:34px;line-height:1.7;font-weight:700;color:var(--chalk);white-space:nowrap}.ak-tell small{display:block;font:700 18px/1.25 var(--body);color:var(--chalk2)}.ak-tell small.en{color:var(--chalk);font-size:20px}',
    '.ak-nm{text-align:center;flex:none;font-size:clamp(40px,11vw,64px)}',
    '.ak.wide .ak-tell .ak-w2{font-size:42px}',
    '.ak-after{flex:none;display:flex;flex-direction:column;justify-content:center;gap:8px;min-width:0;min-height:18%}.ak-after>.ak-show{flex:none;height:auto}',
    '.ak.wide.full .ak-slate{flex-direction:row;gap:0}.ak.wide.full .ak-after{flex:0 0 44%;gap:18px;padding-bottom:4%}.ak.wide.full .ak-after .ak-nm{font-size:clamp(48px,7vw,92px)}.ak.wide.full .ak-tell{flex-wrap:wrap;padding:0 24px}.ak.wide.full .ak-tell small{font-size:22px}.ak.wide.full .ak-tell small.en{font-size:28px!important}.ak.wide.full.duo .ak-slate{flex-direction:column}.ak.wide.full.duo .ak-after{flex:none}',
    /* the blocks */
    '.ak-tiles{flex:1 1 0;min-height:0;display:grid;gap:12px}',
    '.ak-tile{position:relative;display:grid;place-items:center;min-width:0;min-height:0;margin:0;padding:0;border:0;border-radius:24px;background:var(--tc,#FFC233);color:#14161A;box-shadow:0 6px 0 var(--edge);cursor:grab;touch-action:none;transition:transform .12s,box-shadow .12s,opacity .15s}',
    '.ak-tile:active,.ak-tile.lift{transform:translateY(-5px);box-shadow:0 13px 0 var(--edge)}.ak-tile.drag{cursor:grabbing;transition:none;z-index:20;box-shadow:0 16px 0 var(--edge)}',
    '.ak-tile:disabled{cursor:default}.ak-tile.used{opacity:0}.ak-tile.dim{opacity:.4}',
    '.ak-tile.ok{background:var(--ok);color:#14161A;opacity:1}.ak-tile.no{background:var(--no-soft);color:var(--text);opacity:1;transform:rotate(-3deg) scale(.94)}',
    '.ak-k{position:absolute;left:9px;top:9px;display:none;place-items:center;min-width:28px;height:28px;border-radius:9px;background:rgba(20,22,26,.14);font:900 16px/1 var(--display);color:inherit}',
    '.ak-tile.ok .ak-k{display:grid;background:#14161A;color:#fff;width:32px;height:32px;border-radius:50%}.ak-k svg{width:19px;height:19px}',
    '@media (min-width:900px) and (hover:hover){.ak-k{display:grid}}',
    '.ak-bite{position:absolute;border-radius:50%;background:var(--g);width:var(--b);height:var(--b)}',
    '.ak-foot{flex:none;display:flex;gap:12px;justify-content:center}.ak-foot .btn{flex:1 1 0;max-width:420px}.ak-foot .btn.ghost{flex:0 1 128px;padding:10px 14px}.ak-foot .btn:disabled{opacity:1;background:var(--soft);color:var(--gi)}',
    '.ak-note{flex:none;margin:0;font:600 14px/1.3 var(--body);color:var(--gi);text-align:center}',
    '.ak-tile:focus-visible{outline:4px solid var(--gi);outline-offset:3px}.ak-hear:focus-visible,.ak-show:focus-visible{outline:4px solid #FFC233;outline-offset:4px}',
    '.ak-model{display:none}.ak.wide:not(.held) .ak-model{flex:1 1 0;min-height:0;display:flex;flex-direction:column;border-radius:26px;background:var(--k1);color:#14161A;box-shadow:0 6px 0 var(--edge);padding:12px}.ak-model .ak-tell{padding:0 0 10px}.ak-model .ak-tell .ak-w2,.ak-model .ak-tell small{color:#14161A}',
    '.ak.held #tSay,.ak.held[data-kind="trace"] .ak-ask,.ak.held .ak-slots,.ak.held:not(.wide) .ak-ask .ak-pic{display:none}.ak.held:not(.wide) .ak-ask .ak-hear{width:48px;height:48px}.ak.held:not(.wide) .ak-ask b{font-size:26px}',
    /* writing it: the letter in faint chalk, the child's own chalk over it */
    '.ak-trace{position:relative;flex:none;margin:0 auto;border-radius:18px;background:rgba(255,253,248,.05)}',
    '.ak-trace canvas{position:absolute;left:0;top:0;width:100%;height:100%;touch-action:none;border-radius:18px;cursor:crosshair}',
    '.ak-trace canvas:focus-visible{outline:4px solid #FFC233}',
    '.ak-trace .tpen{position:absolute;width:20px;height:20px;margin:-10px 0 0 -10px;box-sizing:border-box;border-radius:50%;border:3px solid #FFC233;pointer-events:none}.ak-trace .tpen.on{background:#FFC233}',
    '.ak[data-kind="trace"] .ak-slate{justify-content:space-evenly}.ak.full .ak-slate{justify-content:flex-start}',
    '#tSay{flex:none;margin:0;font:600 15px/1.3 var(--body);color:var(--chalk2);text-align:center;padding-right:var(--mr,0)}',
    /* the mouse carries, nibbles and stands by */
    '.ak-mouse{position:absolute;left:0;top:0;z-index:15;height:var(--ms,90px);width:var(--ms,90px);pointer-events:none;transition:transform .28s cubic-bezier(.3,.7,.3,1)}',
    '.ak-mouse .gx-pal{height:100%}.ak-mouse.run .gx-pal{animation:ak-run .14s linear 2 alternate}.ak-mouse.eat .gx-pal{animation:ak-eat .16s linear 4 alternate}',
    '.ak-hand{position:absolute;left:0;top:0;z-index:16;width:58px;height:58px;pointer-events:none}',
    '@keyframes ak-run{from{transform:rotate(-6deg)}to{transform:rotate(6deg) translateY(-7%)}}@keyframes ak-eat{from{transform:none}to{transform:translate(-5%,3%) rotate(-5deg)}}@keyframes ak-say{50%{transform:scale(1.25)}}',
    '.ak.still *,.ak.still{transition:none!important;animation:none!important}',
    '@media (prefers-reduced-motion:reduce){.ak *{transition:none!important;animation:none!important}}',
    '@media (max-height:660px){.ak,.ak-side,.ak-tiles{gap:9px}.ak-slate{padding:15px}.ak .btn{min-height:50px}}'
  ].join('');
  function injectCSS() {
    if (!D || D.getElementById('ak-css')) return;
    var s = D.createElement('style'); s.id = 'ak-css'; s.textContent = CSS;
    (D.head || D.documentElement).appendChild(s);
  }

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function tester() { try { return !!(W.IND_STORE && W.IND_STORE.loadDevice('tester', false) === true); } catch (e) { return false; } }
  function tap() { try { if (W.IND_SFX) W.IND_SFX.play('tap'); } catch (e) {} }
  function focusSoft(el) { if (el && el.focus) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } } }
  function muted() { try { return !!(W.IND_SFX_MUTED && W.IND_SFX_MUTED()); } catch (e) { return false; } }

  /* ------------------------------------------------------------ scripts and packs */
  /* what the start page needs before any pack is loaded: id, its name in its own script, in English, how many
     letters it teaches. In the alphabetical order of the English names — no script leads. */
  var LIST = [['bn', 'বাংলা', 'Bengali', 44], ['gu', 'ગુજરાતી', 'Gujarati', 45], ['hi', 'हिन्दी', 'Hindi', 44], ['kn', 'ಕನ್ನಡ', 'Kannada', 47], ['mr', 'मराठी', 'Marathi', 45],
    ['pa', 'ਪੰਜਾਬੀ', 'Punjabi', 42], ['ta', 'தமிழ்', 'Tamil', 34], ['te', 'తెలుగు', 'Telugu', 47], ['ur', 'اردو', 'Urdu', 46]];
  function row(id) { return LIST.filter(function (x) { return x[0] === id; })[0]; }
  function packs() { var P = W.IND_PACKS || {}; return LIST.map(function (x) { return P[x[0]]; }).filter(Boolean); }
  function scriptOf(p) { return p && W.IND_SCRIPTS ? W.IND_SCRIPTS[p.script] : null; }
  function isDeva(p) { return !!(p && /^devanagari/.test(p.script)); }
  /* released: Devanagari. Everything else waited for a native reader until the owner opened every script
     before review (9 Oct 2026) — the publisher's decision, never a sign-off, and said on screen. */
  var OWNER_OPEN = { to: 'everyone', by: 'owner', on: '2026-10-09' };
  function open(p) { return isDeva(p) || tester() || !!(OWNER_OPEN && OWNER_OPEN.by); }
  function rtl(p) { var s = scriptOf(p); return !!(s && s.direction === 'rtl'); }
  /* likhna.js draws its guide in the Devanagari face only — that is the whole of the stroke
     data this app has, so tracing exists for Devanagari and for nothing else (A4) */
  function canTrace(p) { return isDeva(p) && !!(W.IND_LIKHNA && W.IND_LIKHNA.mount); }
  /* the family's tongue → its pack. null when the tongue has no pack (Malayalam, Odia…) */
  function tonguePack(opts) {
    var tid = (opts && opts.tongue) || (W.BI && W.BI.S && W.BI.S.tongue) || null;
    if (!tid) return { set: false, pack: 'hi' };
    var t = W.IND_TONGUE && W.IND_TONGUE.get ? W.IND_TONGUE.get(tid) : null, pid = (t && t.pack) || tid;
    return { set: true, tongue: t, en: (t && t.en) || '', pack: row(pid) ? pid : null };
  }
  function langOpts() {
    return LIST.map(function (x) { return { id: x[0], label: x[1], lang: x[0], sub: x[2] + (/^(hi|mr)$/.test(x[0]) || tester() ? '' : ' · not yet checked') }; });
  }
  /* the one question the start page asks (docs/34 `setup`) */
  function setup() {
    var tp = tonguePack(), list = langOpts();
    if (!tp.pack) list.unshift({ id: 'pick', label: 'Choose', sub: tp.en ? tp.en + ' letters are not here yet' : 'Which do you read?' });
    return [{ id: 'lang', ask: 'Letters', def: tp.pack || 'pick', options: list }];
  }
  /* the long count: the letters of the scripts this child has begun */
  function mine() { var S = (W.BI && W.BI.S) || {}; return (S.met && S.met.akshar) || {}; }
  function countOf() {
    var on = {}, k, S = (W.BI && W.BI.S) || {}, sum = 0;
    for (k in mine()) on[k.split(':')[0]] = 1;
    on[(S.gset && S.gset.akshar && S.gset.akshar.lang) || tonguePack().pack || ''] = 1;
    LIST.forEach(function (x) { if (on[x[0]]) sum += x[3]; });
    return sum;
  }
  function textEl(p, txt, cls, tag, attr) {
    /* THE rendering rule: one element, one text node, its lang (and dir) on it */
    return '<' + (tag || 'span') + ' class="' + cls + '" lang="' + esc(p.id) + '"' + (rtl(p) ? ' dir="rtl"' : '') + (attr ? ' ' + attr : '') + ' data-ak-text>' + esc(txt) + '</' + (tag || 'span') + '>';
  }

  var audioEl = null;
  function hush() { if (audioEl) { try { audioEl.pause(); } catch (e) {} audioEl = null; } try { if (W.speechSynthesis) W.speechSynthesis.cancel(); } catch (e) {} }
  function clip(key, p) {
    /* the pack's own voice first ('hi/l-13' → 'mr/l-13' for Marathi), then the script's */
    var c = key ? [W.IND_BHASHA && W.IND_BHASHA.audioFor ? W.IND_BHASHA.audioFor(key, p) : key, key] : [], i;
    for (i = 0; i < c.length; i++) if (c[i] && (!W.IND_VOICE || W.IND_VOICE.indexOf(c[i]) >= 0)) return c[i];
    return null;
  }
  function say(key, text, p, onlyClip) {
    if (muted()) return;
    hush();
    function tts() {
      try {
        if (onlyClip || !text || !W.speechSynthesis || !W.SpeechSynthesisUtterance) return;
        var u = new W.SpeechSynthesisUtterance(text); u.lang = p.id + '-IN'; u.rate = 0.8; W.speechSynthesis.speak(u);
      } catch (e) {}
    }
    var k = clip(key, p); if (!k) return tts();
    try {
      var a = new W.Audio('voice/' + k + '.mp3?v=' + (W.IND_BUILD || '1'));
      audioEl = a; a.onerror = tts;
      var pr = a.play(); if (pr && pr.catch) pr.catch(function () {});
    } catch (e) { tts(); }
  }

  /* ------------------------------------------------------------ the pictures a word is built for
     Drawn here, flat and solid, for words whose meaning is one plain thing; animals are the app's own
     paintings. Keyed by the gloss's head word ("lion — the Gir lion" → lion), so every script's pack is
     pictured by the one table. A word with no drawing of exactly its meaning has none, and says it in words. */
  var INK = '#14161A', RED = '#E4572E', YEL = '#FFC233', BLU = '#4F8DF7', SKY = '#9CC8FF', GRN = '#3F9E4D', BRN = '#8A5526', TAN = '#D9A066', CRM = '#FFF3D6', WHT = '#FFFFFF', PNK = '#FF8FB1';
  function pp(d, f, x) { return '<path d="' + d + '" fill="' + (f || 'none') + '"' + (x || '') + '/>'; }
  function pc(x, y, r, f) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"/>'; }
  function pe(x, y, a, b, f) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + f + '"/>'; }
  function pr(x, y, w, h, r, f) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + f + '"/>'; }
  function pl(d, c, w) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function wheels(y, a, b) { return pc(a, y, 5, INK) + pc(a, y, 2, CRM) + pc(b, y, 5, INK) + pc(b, y, 2, CRM); }
  var DRAW = {
    house: function () { return pr(9, 21, 30, 21, 2, '#F2B65C') + pp('M24 5L3 23h42z', RED) + pr(19, 28, 10, 14, 2, BRN) + pr(31, 27, 5, 6, 1, SKY); },
    water: function () { return pp('M13 8h22l-3 34H16z', '#DDEEFF') + pp('M14 18h20l-2 24H16z', BLU) + pl('M17 23q3.5-3 7 0t7 0', SKY, 2); },
    milk: function () { return pp('M19 4h10v7l5 7v22a3 3 0 01-3 3H17a3 3 0 01-3-3V18l5-7z', '#BFD9F2') + pp('M14 22h20v18a3 3 0 01-3 3H17a3 3 0 01-3-3z', WHT) + pr(18, 3, 12, 5, 2, BLU); },
    fish: function () { return pp('M34 24L46 13v22z', '#E8792B') + pe(21, 24, 18, 12, '#FF9F2E') + pc(11, 21, 2.6, INK) + pl('M19 16q5 8 0 16', '#E8792B', 2.4); },
    moon: function () { return pp('M31 6A19 19 0 1031 42 15.5 15.5 0 0131 6z', YEL); },
    star: function () { return pp('M24 3l6.2 13.4 14.6 1.8-10.8 10L36.9 43 24 35.7 11.1 43 14 28.2 3.2 18.2 17.8 16.400z', YEL); },
    sun: function () { var o = '', i; for (i = 0; i < 8; i++) o += '<path d="M24 2l3.6 8h-7.200z" fill="#FF9F2E" transform="rotate(' + i * 45 + ' 24 24)"/>'; return o + pc(24, 24, 12, YEL); },
    cloud: function () { return pc(16, 27, 10, '#C9DDF2') + pc(29, 21, 13, '#C9DDF2') + pc(37, 29, 8, '#C9DDF2') + pr(9, 27, 34, 11, 5.5, '#C9DDF2'); },
    rain: function () { return pc(16, 19, 8, '#9DB4CC') + pc(27, 14, 10, '#9DB4CC') + pc(35, 20, 7, '#9DB4CC') + pr(10, 18, 30, 9, 4.5, '#9DB4CC') + pl('M15 32l-2 7M25 32l-2 9M35 32l-2 7', BLU, 3.2); },
    tree: function () { return pr(20.5, 27, 7, 18, 2, BRN) + pc(24, 16, 13, GRN) + pc(13, 22, 8, GRN) + pc(35, 22, 8, GRN); },
    flower: function () { var o = pl('M24 26v19', GRN, 3.5) + pp('M24 41c5-8 11-7 13-6-2 5-7 8-13 6z', GRN), i; for (i = 0; i < 6; i++) o += '<ellipse cx="24" cy="8.5" rx="5.5" ry="7.5" fill="' + PNK + '" transform="rotate(' + i * 60 + ' 24 18)"/>'; return o + pc(24, 18, 5.5, YEL); },
    leaf: function () { return pp('M7 41C2 18 20 4 43 6c1 24-13 38-36 35z', GRN) + pl('M8 40L32 17M17 31V20M25 24h9', '#2A7337', 2.4); },
    boat: function () { return pp('M4 30h40l-7 12H11z', BRN) + pr(22.5, 5, 3, 25, 1, INK) + pp('M27 7l14 19H27z', CRM) + pp('M21 11v15H9z', RED) + pl('M3 45q5-3 10 0t11 0 11 0 10 0', BLU, 2.4); },
    river: function () { return pr(3, 5, 42, 38, 8, '#8BD17C') + pp('M17 5h13c5 9-13 12-7 21 5 7 12 9 11 17H13c1-8-9-10-10-19C2 15 19 14 17 5z', BLU) + pl('M18 24q3 3 6 5M21 34q3 2 5 4', WHT, 2); },
    mountain: function () { return pp('M2 42L18 11l9 16 5-8 14 23z', '#7B8FA6') + pp('M18 11l5.5 9.8-4 2.2-4-2-3.5 2z', WHT); },
    road: function () { return pr(3, 5, 42, 38, 8, '#8BD17C') + pp('M19 5h10l10 38H9z', '#50555F') + pl('M24 9v5M24 20v6M24 32v7', CRM, 3); },
    book: function () { return pp('M24 12C18 7 10 7 4 9v30c6-2 14-2 20 3z', RED) + pp('M24 12c6-5 14-5 20-3v30c-6-2-14-2-20 3z', '#F07A54') + pp('M24 14c-5-4-11-4-16-3v24c5-1 11-1 16 3z', CRM) + pp('M24 14c5-4 11-4 16-3v24c-5-1-11-1-16 3z', WHT) + pl('M12 18q5-1 8 1M12 24q5-1 8 1M28 19q4-2 8-1M28 25q4-2 8-1', '#B9AE94', 1.8); },
    pen: function () { return '<g transform="rotate(45 24 24)">' + pr(19.5, 1, 9, 30, 3, BLU) + pp('M19.5 31h9L24 45z', CRM) + pp('M22.4 40h3.200L24 45z', INK) + pr(19.5, 6, 9, 3, 0, WHT) + '</g>'; },
    paper: function () { return pp('M10 3h20l9 9v33H10z', WHT) + pp('M30 3l9 9h-9z', '#C9DDF2') + pl('M16 20h16M16 27h16M16 34h10', '#9DB4CC', 2.4); },
    mango: function () { return pp('M27 9c12 0 18 11 15 21-3 9-13 14-22 12C9 39 4 31 8 25c3-4 7-4 10-8 2-4 4-8 9-8z', '#FFB02E') + pp('M41 23c2 12-9 20-21 19 9-2 17-8 21-19z', '#F2852A') + pl('M28 10V4', BRN, 3) + pp('M29 8c3-6 9-6 12-4-3 5-8 6-12 4z', GRN); },
    banana: function () { return pp('M9 9c1 17 12 27 32 25 2 0 3 3 1 5C24 48 4 34 4 11c1-3 5-4 5-2z', YEL) + pp('M4 11c1-3 5-4 5-2l.300 4L4.2 14z', BRN); },
    apple: function () { return pp('M24 15c-5-5-18-3-18 11 0 10 7 18 13 18 2 0 3-1 5-1s3 1 5 1c6 0 13-8 13-18 0-14-13-16-18-11z', RED) + pl('M24 15c0-5 1-8 4-11', BRN, 3) + pp('M27 10c3-5 9-5 11-4-2 5-7 6-11 4z', GRN); },
    potato: function () { return pp('M12 14c8-9 24-7 29 3s0 22-12 25S6 40 5 30c0-7 3-12 7-16z', '#C99A5B') + pc(17, 22, 1.8, BRN) + pc(29, 18, 1.8, BRN) + pc(33, 29, 1.8, BRN) + pc(21, 33, 1.8, BRN); },
    onion: function () { return pp('M24 4c0 8 18 12 18 25 0 9-8 14-18 14S6 38 6 29C6 16 24 12 24 4z', '#C2558A') + pl('M24 13c-7 9-9 19-5 29M24 13c7 9 9 19 5 29', '#E9A6C6', 2.2); },
    carrot: function () { return pp('M14 15c8-4 16 0 18 6L10 45c-3 0-5-2-5-4z', '#FF8A2B', ' transform="rotate(8 20 28)"') + pp('M27 17c0-8 4-12 9-14-1 5 0 6-2 8 3-1 6-1 9 1-5 4-10 7-16 5z', GRN) + pl('M15 28l5 4M20 22l5 4', '#D9661A', 2); },
    egg: function () { return pp('M24 4c9 0 15 14 15 24S32 44 24 44 9 38 9 28 15 4 24 4z', '#FFF1DE') + pp('M36 18c4 14-2 25-15 26 11 2 18-6 18-16 0-3-1-7-3-10z', '#E9CFA9'); },
    plate: function () { return pc(24, 24, 20, '#C7CFDA') + pc(24, 24, 13, '#E7ECF2')  + pl('M15 22a10 10 0 017-7', WHT, 2.6); },
    spoon: function () { return '<g transform="rotate(40 24 24)">' + pe(24, 11, 7.5, 10, '#AEB8C6') + pe(24, 11, 4.5, 7, '#D5DCE6') + pr(22, 20, 4, 26, 2, '#AEB8C6') + '</g>'; },
    tea: function () { return pp('M7 18h27v13a11 11 0 01-11 11h-5A11 11 0 017 31z', WHT) + pl('M34 22h3a5 5 0 010 11h-4', WHT, 3.6) + pp('M10 21h21v4H10z', '#A8622C') + pl('M15 13q-3-3 0-6M25 13q-3-3 0-6', '#9DB4CC', 2.6); },
    key: function () { return '<g transform="rotate(-40 24 24)"><path d="M12 14a10 10 0 100 20 10 10 0 000-20zm0 6a4 4 0 110 8 4 4 0 010-8z" fill="' + YEL + '" fill-rule="evenodd"/>' + pr(20, 21.5, 26, 5, 2, YEL) + pr(35, 24, 4, 9, 1, YEL) + pr(41, 24, 4, 7, 1, YEL) + '</g>'; },
    door: function () { return pr(10, 3, 28, 42, 3, '#5E3717') + pr(13, 6, 22, 39, 2, TAN) + pr(16, 10, 16, 12, 2, BRN) + pr(16, 26, 16, 14, 2, BRN) + pc(31, 24, 1.9, YEL); },
    window: function () { return pr(6, 6, 36, 36, 4, BRN) + pr(10, 10, 13, 13, 1, SKY) + pr(25, 10, 13, 13, 1, SKY) + pr(10, 25, 13, 13, 1, SKY) + pr(25, 25, 13, 13, 1, SKY); },
    chair: function () { return pr(11, 3, 5, 42, 2, BRN) + pr(11, 5, 16, 5, 2, TAN) + pr(11, 13, 16, 5, 2, TAN) + pr(11, 25, 26, 6, 2, TAN) + pr(32, 28, 5, 17, 2, BRN); },
    table: function () { return pr(3, 15, 42, 7, 3, TAN) + pr(8, 22, 5, 22, 2, BRN) + pr(35, 22, 5, 22, 2, BRN); },
    bed: function () { return pr(3, 9, 5, 34, 2, BRN) + pr(40, 19, 5, 24, 2, BRN) + pr(5, 28, 38, 9, 2, TAN) + pr(9, 19, 12, 8, 4, WHT) + pp('M22 20h17a3 3 0 013 3v6H20z', RED); },
    bus: function () { return pr(3, 10, 42, 27, 6, RED) + pr(7, 15, 9, 9, 2, SKY) + pr(18.5, 15, 9, 9, 2, SKY) + pr(30, 15, 11, 9, 2, SKY) + pr(3, 28, 42, 3, 0, YEL) + wheels(38, 13, 35); },
    train: function () { return pr(4, 8, 40, 27, 6, BLU) + pp('M31 8h7a6 6 0 016 6v12H31z', '#2F63C9') + pr(8, 13, 8, 8, 2, CRM) + pr(19, 13, 8, 8, 2, CRM) + pr(34, 13, 7, 8, 2, CRM) + pr(4, 27, 40, 3, 0, YEL) + pc(13, 38, 4, INK) + pc(24, 38, 4, INK) + pc(35, 38, 4, INK) + pr(2, 42, 44, 3, 1, '#7B8FA6'); },
    car: function () { return pp('M12 22l5-10h15l7 10z', '#2F63C9') + pp('M17 21l3-6h4v6zM26 21v-6h5l4 6z', SKY) + pr(3, 21, 42, 14, 5, BLU) + pc(42, 27, 2, YEL) + wheels(36, 13, 35); },
    bicycle: function () { return '<g fill="none" stroke="' + INK + '" stroke-width="3">' + '<circle cx="11.5" cy="32" r="8.5"/><circle cx="36.5" cy="32" r="8.5"/></g>' + pl('M11.5 32L19 18h13l4.5 14M19 18l5 14 8-14M11.5 32H24M32 18l-1-6h5M16 14h6', RED, 3); },
    aeroplane: function () { return pp('M3 27l28-8c7-2 13-2 14 1s-5 6-12 8L8 34z', '#D5DCE6') + pp('M22 22L14 6h6l14 13zM22 30l4 13h5l3-16z', BLU) + pp('M4 27L2 16h5l6 8z', RED); },
    umbrella: function () { return pp('M3 25C4 12 13 5 24 5s20 7 21 20c-4-4-9-4-11 0-3-4-7-4-10 0-3-4-7-4-10 0-2-4-7-4-11 0z', RED) + pl('M24 24v15a4 4 0 008 0', INK, 3) + pl('M24 5V2', INK, 3); },
    cap: function () { return pp('M8 30C7 17 15 10 24 10s17 7 16 20z', BLU) + pp('M7 29h34c6 0 6 6 0 6H14c-6 0-10-2-7-6z', '#2F63C9') + pc(24, 10, 2.4, YEL); },
    shirt: function () { return pp('M16 6l-13 8 5 10 5-3v23h22V21l5 3 5-10-13-8c-3 5-13 5-16 0z', BLU) + pp('M16 6c3 5 13 5 16 0l-2-1c-3 3-9 3-12 0z', '#2F63C9') + pc(24, 20, 1.6, WHT) + pc(24, 27, 1.6, WHT) + pc(24, 34, 1.6, WHT); },
    lamp: function () { return pp('M3 27c6-3 36-3 42 0-2 11-10 16-21 16S5 38 3 27z', '#C0562F') + pe(24, 27, 21, 4, '#8A3A1E') + pp('M24 3c8 10 8 14 6 18-2 3-10 3-12 0-2-4-2-8 6-18z', '#FF9F2E') + pp('M24 11c4 5 4 8 3 10s-5 2-6 0-1-5 3-10z', '#FFE27A'); },
    fire: function () { return pp('M25 2c2 9 15 14 13 28-1 9-7 14-14 14S10 39 10 30c0-7 5-9 6-15 3 1 4 4 4 7 5-5 6-12 5-20z', RED) + pp('M25 21c1 5 7 7 6 14-1 5-4 7-7 7s-7-2-7-7c0-4 3-5 4-8 1 1 2 2 2 3 2-3 2-6 2-9z', YEL); },
    clock: function () { return pc(24, 24, 20, RED) + pc(24, 24, 15.5, WHT) + pl('M24 24V14M24 24l7 4', INK, 3) + pc(24, 24, 2.2, INK); },
    eye: function () { return pp('M2 24C11 9 37 9 46 24 37 39 11 39 2 24z', WHT, ' stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"') + pc(24, 24, 9, BRN) + pc(24, 24, 4.5, INK) + pc(27, 21, 2, WHT); },
    ear: function () { return pp('M30 5C18 2 9 11 11 23c1 7 5 7 5 13 0 8 11 10 13 1 1-6 9-9 9-19 0-7-3-12-8-13z', '#C98A5B') + pl('M31 18c0-7-12-9-13 0 0 5 5 4 5 9s-3 5-3 8', '#8A5526', 2.8); },
    nose: function () { return pp('M26 4c-1 12-12 21-14 28-2 8 6 9 9 7 2 4 8 4 10 0 6 2 9-4 6-10-4-7-6-14-6-25z', '#C98A5B') + pl('M15 33c1-2 4-2 5 0M29 33c1-2 4-2 5 0', '#7A4A22', 2.8); },
    mouth: function () { return pp('M3 21c8-9 15-9 21-5 6-4 13-4 21 5-6 13-14 18-21 18S9 34 3 21z', '#D6455A') + pp('M9 21c10-2 20-2 30 0-4 8-9 11-15 11S13 29 9 21z', '#6B1626') + pp('M12 21c8-1 16-1 24 0l-2 4H14z', WHT); },
    tooth: function () { return pp('M12 5c5-2 8 2 12 2s7-4 12-2c7 3 6 13 3 20-2 5-2 18-6 18-5 0-3-13-9-13s-4 13-9 13c-4 0-4-13-6-18C6 18 5 8 12 5z', WHT) + pp('M36 5c7 3 6 13 3 20-2 5-2 18-6 18-1 0-2-1-2-3 4-9 8-22 3-35z', '#D5DCE6'); },
    hand: function () { var k = '#C98A5B'; return pr(11, 11, 6.5, 20, 3.2, k) + pr(18, 5, 6.5, 25, 3.2, k) + pr(25, 6, 6.5, 24, 3.2, k) + pr(32, 11, 6, 19, 3, k) + pp('M11 25h27v8c0 7-5 12-13 12S11 40 11 33z', k) + pp('M12 36C6 33 3 27 4 24s5-3 7 1l3 5z', k); },
    foot: function () { var k = '#C98A5B'; return pp('M14 2h13v22c6 4 16 5 17 12 0 6-4 7-9 7H18c-6 0-7-4-6-10 2-8 2-20 2-31z', k) + pl('M37 34v4M42 35v3', BRN, 2); },
    heart: function () { return pp('M24 43C9 32 3 25 3 16 3 9 8 5 13 5c5 0 9 3 11 7 2-4 6-7 11-7 5 0 10 4 10 11 0 9-6 16-21 27z', RED); },
    cat: function () { return pp('M8 6l11 7h10l11-7v18c0 11-7 18-16 18S8 35 8 24z', '#F2A65A') + pp('M11 11l6 4-5 4zM37 11l-6 4 5 4z', PNK) + pc(17, 24, 2.6, INK) + pc(31, 24, 2.6, INK) + pp('M21.5 29h5L24 32z', '#D6455A') + pl('M24 32c-1 3-4 3-5 2M24 32c1 3 4 3 5 2M4 27l8 1M4 33l8-1M44 27l-8 1M44 33l-8-1', INK, 1.8); },
    bird: function () { return pp('M4 14c8-4 14 0 17 6 6 1 15-2 25-10-1 15-9 27-23 27-9 0-14-6-13-14 0-4-2-7-6-9z', BLU) + pp('M22 22c7 1 13-1 18-6-2 11-10 16-17 14z', '#2F63C9') + pp('M3 14l6-3 2 5z', '#FF9F2E') + pc(12.5, 15.5, 1.8, INK) + pl('M22 37l-2 7M28 36v7', '#FF9F2E', 2.6); },
    snake: function () { return pl('M8 40h26c9 0 9-11 0-11H16c-9 0-9-12 0-12h13', GRN, 7) + pp('M27 12c8-5 16-2 17 4s-9 8-17 5z', GRN) + pc(36, 15, 1.7, INK) + pl('M43 18l4 1', RED, 2); },
    butterfly: function () { return pp('M23 22C18 4 3 4 3 14c0 8 8 11 13 11-6 1-10 6-7 12s13 4 14-9z', '#FF8A2B') + pp('M25 22C30 4 45 4 45 14c0 8-8 11-13 11 6 1 10 6 7 12s-13 4-14-9z', '#FF8A2B') + pc(11, 14, 3, YEL) + pc(37, 14, 3, YEL) + pr(22, 13, 4, 26, 2, INK) + pl('M23 13c-1-5-4-7-6-8M25 13c1-5 4-7 6-8', INK, 1.8); }
  };
  DRAW.home = DRAW.house; DRAW.hill = DRAW.mountain; DRAW['oil lamp'] = DRAW.lamp;
  var PIC_IMG = {
    elephant: 'art/pt_elephant.png', lion: 'art/av/sm/pt_lion.webp', monkey: 'art/av/sm/pt_monkey.webp', crow: 'art/av/sm/pt_crow.webp',
    tortoise: 'art/av/sm/pt_tortoise.webp', rabbit: 'art/av/sm/pt_rabbit.webp', mouse: 'art/av/sm/pt_mouse.webp', deer: 'art/pt_deer.png',
    crocodile: 'art/pt_crocodile.png', peacock: 'art/av/sm/mor.webp', parrot: 'art/mithu.webp', cow: 'art/kit/an-cow/0.png',
    horse: 'art/kit/an-horse/0.png', camel: 'art/kit/an-camel/0.png', goat: 'art/kit/an-goat/0.png', buffalo: 'art/kit/an-buffalo/0.png', dog: 'art/kit/an-dog/3.png'
  };
  var SWATCH = { red: '#D3302A', blue: '#2F5FD0', green: '#2E9A4A', yellow: '#F2C21B', black: '#1B1B1B', white: '#FFFFFF', pink: '#F28DBB', purple: '#7D3FB8', brown: '#7B4A26', orange: '#F07D1A' };
  var NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  function head(w) { return String(w.en || '').toLowerCase().split(/\s+[—–(]|,|;/)[0].replace(/[^a-z ]/g, '').trim(); }
  function gloss(w) { return String(w.en || '').split(/\s[—–-]\s|\s\(/)[0]; }
  function picOf(w) {
    if (!w) return '';
    var h = head(w), n = typeof w.value === 'number' ? w.value : NUM[h], i, o = '';
    if (w.theme === 'colours') return SWATCH[h] ? '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4c9 0 18 4 19 14 1 9-3 17-10 21-6 4-15 5-21 0C5 34 3 26 5 18 8 9 15 4 24 4z" fill="' + SWATCH[h] + '" stroke="#8C8064" stroke-width="1.5"/></svg>' : '';
    if (w.theme === 'numbers') {
      if (!(n >= 1 && n <= 10 && n === Math.floor(n))) return '';
      for (i = 0; i < n; i++) o += n <= 3 ? pc(24 - (n - 1) * 7.5 + i * 15, 24, n === 1 ? 11 : 6.5, RED) : n <= 5 ? pc(24 - (n - 1) * 4.6 + i * 9.2, 24, 4, RED) : pc(6 + (i % 5) * 9, i < 5 ? 17 : 31, 4, RED);
      return '<svg viewBox="0 0 48 48" aria-hidden="true">' + o + '</svg>';
    }
    if (DRAW[h]) return '<svg viewBox="0 0 48 48" aria-hidden="true">' + DRAW[h]() + '</svg>';
    return PIC_IMG[h] ? '<img src="' + PIC_IMG[h] + '" alt="" draggable="false">' : '';
  }

  /* ------------------------------------------------------------ the letters, and which look alike */
  var VOWELISH = /^[aeiouāīūṛ]/i;
  function letters(s) {
    return (s.vowels || []).filter(function (v) { return !v.sign; }).concat(s.consonants || [])
      .filter(function (x) { return x && x.char && x.name; });
  }
  function faceOf(p) {
    var e = D.createElement('span'); e.setAttribute('lang', p.id); e.style.cssText = 'position:absolute;visibility:hidden'; D.body.appendChild(e);
    var f = W.getComputedStyle(e).fontFamily; e.remove(); return f;
  }
  var SIM = {};
  /* every letter drawn once at 40px in the face the child reads; how much of the ink two of them share */
  function looks(p) {
    if (SIM[p.id]) return SIM[p.id];
    var ls = letters(scriptOf(p)), at = {}, ink = [], c = D.createElement('canvas'), g; c.width = c.height = 64;
    try { g = c.getContext('2d', { willReadFrequently: true }); } catch (e) {}
    if (g) {
      g.font = '600 40px ' + faceOf(p); g.textAlign = 'center';
      ls.forEach(function (l, i) {
        g.clearRect(0, 0, 64, 64); g.fillText(l.char, 32, 42);
        var d = g.getImageData(0, 0, 64, 64).data, o = new Float32Array(1024), x, y;
        for (y = 0; y < 64; y++) for (x = 0; x < 64; x++) o[(y >> 1) * 32 + (x >> 1)] += d[(y * 64 + x) * 4 + 3];
        ink.push(o); at[l.char] = i;
      });
    }
    var memo = {};
    var sim = function (a, b) {
      var i = at[a.char], j = at[b.char], k, m = 0, u = 0; if (i == null || j == null) return 0;
      if (i > j) { k = i; i = j; j = k; }
      if (memo[i + ',' + j] != null) return memo[i + ',' + j];
      for (k = 0; k < 1024; k++) { m += Math.min(ink[i][k], ink[j][k]); u += Math.max(ink[i][k], ink[j][k]); }
      return (memo[i + ',' + j] = u ? m / u : 0);
    };
    var pairs = [], i, j;
    for (i = 0; i < ls.length; i++) for (j = i + 1; j < ls.length; j++) if (fair(ls[i], ls[j])) pairs.push([sim(ls[i], ls[j]), ls[i], ls[j]]);
    pairs.sort(function (a, b) { return b[0] - a[0]; });
    return (SIM[p.id] = { sim: sim, pairs: pairs.slice(0, 22) });
  }
  /* two letters a child may be asked to tell apart by ear: never श and ष, which most families say alike */
  function fair(a, b) { return a.char !== b.char && a.name !== b.name && !(/^[śṣ]$/.test(a.r || '') && /^[śṣ]$/.test(b.r || '')); }

  function words(p) {
    var B = W.IND_BHASHA;
    return (p.lexicon || []).filter(function (w) { return w.word && w.en && !/\s|[-–—]/.test(w.word) && B.clusters(w.word).length >= 2; });
  }
  function signs(s) { return (s.matras || []).filter(function (m) { return m.grid !== false && m.vowel && VOWELISH.test(m.vowel); }); }
  function bases(s) {
    /* the bhasha engine's own rule: never a letter that carries no matra in a word (Devanagari ङ ञ) */
    var skip = s.matraBaseSkip || [];
    return (s.consonants || []).filter(function (c) { return c.r && !VOWELISH.test(c.r) && !/[ʿ’']/.test(c.r) && skip.indexOf(c.char) < 0; });
  }
  /* the letters of a word, first the one this child has not read yet: what the long count keeps */
  function letterIn(p, w) {
    var ls = letters(scriptOf(p)).map(function (l) { return l.char; }), met = mine(), first = null, i, ch;
    for (i = 0; i < w.length; i++) { ch = w.charAt(i); if (ls.indexOf(ch) < 0) continue; if (!met[p.id + ':' + ch]) return ch; first = first || ch; }
    return first || ls[0];
  }
  /* a word that begins with this letter, pictured if the app can draw it, short if it can be */
  function wordFor(p, ch) {
    var B = W.IND_BHASHA, all = words(p).filter(function (w) { return w.word.charAt(0) === ch && w.word.length > 1 && B.clusters(w.word).length <= 4; });
    var pic = all.filter(picOf), l = (pic.length ? pic : all).slice(0, 4);
    return l.length ? l[rnd(l.length)] : null;
  }

  var ROUND = [8, 8, 6, 8, 5];
  /* a round: up to three this child missed last time, then new ones in the order of the script's own chart,
     easiest first, and a last one a little grander than the rest */
  function build(L, p, n, again) {
    var s = scriptOf(p), out = [], B = W.IND_BHASHA, i;
    if (!s || !B) return out;
    n = n || ROUND[L - 1];
    var pre = 'ak' + L + ':' + p.id + ':', back = (again || []).filter(function (x) { return String(x).indexOf(pre) === 0; }).map(function (x) { return x.slice(pre.length); });
    var ls = letters(s), met = mine(), by = {}, LK = looks(p);
    ls.forEach(function (l) { by[l.char] = l; });
    var known = function (l) { return !!met[p.id + ':' + l.char]; };
    /* the letters to ask: the missed, then the next few on the chart, then old friends */
    var choose = function (k) {
      var got = back.map(function (c) { return by[c]; }).filter(Boolean).slice(0, 3), has = function (l) { return got.indexOf(l) >= 0; };
      var fresh = ls.filter(function (l) { return !known(l) && !has(l); }), old = shuffle(ls.filter(function (l) { return known(l) && !has(l); }));
      var nf = old.length ? Math.ceil((k - got.length) * 0.7) : k - got.length;
      got = got.concat(shuffle(fresh.slice(0, nf + 3)).slice(0, nf));
      return got.concat(old, fresh).filter(function (l, j, a) { return a.indexOf(l) === j; }).slice(0, k);
    };
    /* the other blocks: at first letters that look nothing like it, later the ones that do */
    var others = function (t, k, near) {
      var o = ls.filter(function (x) { return fair(x, t); }).sort(function (a, b) { return LK.sim(b, t) - LK.sim(a, t); });
      return shuffle(near ? o.slice(0, k + 2) : o.slice(Math.floor(o.length / 2))).slice(0, k);
    };
    var hear = function (t, k, near, word) {
      var o = shuffle([t].concat(others(t, k - 1, near)));
      return { kind: 'hear', target: t, options: o, answer: o.indexOf(t), word: word || null, id: pre + t.char, base: t.char, label: t.char };
    };
    if (L === 1) {
      var picks = choose(n);
      picks.slice(0, n - 1).forEach(function (t, j) { out.push(hear(t, [2, 3, 3][j] || 4, j > 3)); });
      /* the last: a word, its picture — which letter does it begin with? */
      var used = picks.slice(0, n - 1), ends = shuffle(words(p).filter(function (w) { return by[w.word.charAt(0)] && w.word.length > 1 && picOf(w) && used.indexOf(by[w.word.charAt(0)]) < 0; }));
      out.push(ends.length ? hear(by[ends[0].word.charAt(0)], 4, true, ends[0]) : hear(picks[n - 1], 4, true));
    } else if (L === 2) {
      var cs = bases(s), ms = signs(s), pairs = [];
      if (ms.length < 3 || !cs.length) return out;
      var allC = cs, find = function (syl) { var r = null; allC.forEach(function (c) { ms.forEach(function (m) { if (c.char + m.sign === syl) r = [c, m]; }); }); return r; };
      pairs = back.map(find).filter(Boolean).slice(0, 3);
      /* two letters a round, each dressed in one sign after another: barakhadi, a letter at a time */
      var alive = {}; words(p).forEach(function (w) { alive[w.word.charAt(0)] = 1; });
      cs = cs.filter(function (c) { return alive[c.char]; });   /* a letter some word begins with: ங and ञ come later, in words */
      var hold = cs.filter(function (c) { return !known(c); }).slice(0, 5).concat(shuffle(cs).slice(0, 3)), two = shuffle(hold).slice(0, 2), left = n - pairs.length;
      if (two[0] === two[1]) two[1] = cs[(cs.indexOf(two[0]) + 1) % cs.length];
      two.forEach(function (c, h) {
        var k = h ? left - Math.ceil(left / 2) : Math.ceil(left / 2), half = Math.ceil(ms.length / 2);
        var pool = shuffle(ms.slice(0, half)).concat(shuffle(ms.slice(half))); if (h) pool = shuffle(ms);
        for (i = 0; i < k; i++) pairs.push([c, pool[i % pool.length]]);
      });
      pairs.filter(function (x, j, a) { return a.map(function (y) { return y[0].char + y[1].sign; }).indexOf(x[0].char + x[1].sign) === j; }).forEach(function (x, j, all) {
        var c = x[0], m = x[1], at = ms.indexOf(m), last = j === all.length - 1, k = Math.min(ms.length, last ? 6 : j < 2 ? 3 : 4);
        var rest = ms.filter(function (y) { return y !== m; }).sort(function (a, b) { return Math.abs(ms.indexOf(a) - at) - Math.abs(ms.indexOf(b) - at); });
        var o = j < 3 ? shuffle(rest.slice(Math.min(2, Math.max(0, rest.length - k + 1)))).slice(0, k - 1) : rest.slice(0, 1).concat(shuffle(rest.slice(1))).slice(0, k - 1);
        out.push({ kind: 'matra', cons: c, target: m, tiles: shuffle([m].concat(o)), syll: c.char + m.sign, roman: B.syllableRoman ? B.syllableRoman(s, c, m.vowel) : c.r + m.vowel,
          audio: s.audioNs + '/bk-' + c.name + '-' + m.name, id: pre + c.char + m.sign, base: c.char, label: c.char + m.sign });
      });
    } else if (L === 3 || (L === 5 && !canTrace(p))) {
      /* level 5 without a tracing guide is spelling by ear: longer words, no roman, more pieces to choose from */
      var ear = L === 5, len = function (w) { return B.clusters(w.word).length; };
      var ws = words(p).filter(function (w) { var c = len(w); return ear ? c >= 3 && c <= 5 : c <= 3; }), pool = [];
      if (ear && ws.length < n) ws = words(p).filter(function (w) { return len(w) <= 5; });
      words(p).forEach(function (w) { B.clusters(w.word).forEach(function (cl) { if (pool.indexOf(cl) < 0) pool.push(cl); }); });
      var was = back.map(function (x) { return ws.filter(function (w) { return w.word === x; })[0]; }).filter(Boolean).slice(0, 3);
      var isNew = function (w) { return was.indexOf(w) < 0; }, twos = shuffle(ws.filter(function (w) { return isNew(w) && len(w) === 2; })), long = shuffle(ws.filter(function (w) { return isNew(w) && len(w) > 2; }));
      var pic1 = function (l) { return l.filter(picOf).concat(l.filter(function (w) { return !picOf(w); })); };
      twos = ear ? [] : pic1(twos); long = pic1(long);
      var mid = Math.max(0, n - was.length - 2), list = was.concat(ear ? long.slice(0, n - was.length) : twos.slice(0, mid).concat(long.slice(0, 2)));
      if (list.length < n) list = list.concat(ws.filter(function (w) { return list.indexOf(w) < 0; })).slice(0, n);
      list.slice(0, n).forEach(function (w, j) {
        var parts = B.clusters(w.word), more = shuffle(pool.filter(function (cl) { return parts.indexOf(cl) < 0; })).slice(0, ear || j === n - 1 ? 3 : j < 2 ? 1 : 2);
        out.push({ kind: 'word', ear: ear, word: w, parts: parts, tiles: shuffle(parts.concat(more)), id: pre + w.word, base: letterIn(p, w.word), label: w.word });
      });
    } else if (L === 4) {
      var tw = LK.pairs.slice(), cj = (s.hardConjuncts || []).filter(function (x) { return x.char && x.parts && x.parts.length === 2; }), nj = cj.length < 3 ? 0 : 3;
      var pairOf = function (id) { var a = id.split('~'); return a.length === 2 && by[a[0]] && by[a[1]] ? [1, by[a[0]], by[a[1]]] : null; };
      var backP = back.map(pairOf).filter(Boolean).slice(0, 2), backJ = back.map(function (x) { return cj.filter(function (c) { return c.char === x; })[0]; }).filter(Boolean).slice(0, 1);
      /* measured alike, the easier of them first; a pair is asked once a round */
      var bag = shuffle(tw.slice(8)).slice(0, 4).concat(shuffle(tw.slice(0, 8))), np = n - nj, got = [];
      backP.concat(bag, tw).forEach(function (x) { if (got.length < np && !got.some(function (y) { return y[1] === x[1] && y[2] === x[2]; })) got.push(x); });
      got.forEach(function (x, j) {
        var f = Math.random() < 0.5, t = x[f ? 1 : 2], o = x[f ? 2 : 1], id = pre + x[1].char + '~' + x[2].char, a, k, at;
        if (j < Math.ceil(np / 2)) {
          k = j ? 9 : 6; at = rnd(k); a = []; for (i = 0; i < k; i++) a.push(i === at ? t : o);
          out.push({ kind: 'odd', target: t, twin: o, options: a, answer: at, id: id, base: t.char, label: t.char });
        } else { a = shuffle([t, o]); out.push({ kind: 'pair', target: t, twin: o, options: a, answer: a.indexOf(t), id: id, base: t.char, label: t.char }); }
      });
      if (nj) backJ.concat(shuffle(cj.filter(function (x) { return backJ.indexOf(x) < 0; }))).slice(0, nj).forEach(function (t, j) {
        var o = shuffle([t].concat(shuffle(cj.filter(function (x) { return x.char !== t.char && x.parts.join() !== t.parts.join(); })).slice(0, j === nj - 1 ? 3 : 2)));
        out.push({ kind: 'join', target: t, options: o, answer: o.indexOf(t), id: pre + t.char, base: by[t.parts[0]] ? t.parts[0] : letterIn(p, t.char), label: t.char });
      });
    } else if (L === 5) {
      choose(n).forEach(function (t) { out.push({ kind: 'trace', target: t, id: pre + t.char, base: t.char, label: t.char }); });
    }
    return out;
  }

  var MODES = ['Suno aur Chuno', 'Barakhadi', 'Shabd Banao', 'Jodakshar', 'Likho'];
  var LEVELS = ['hear it, pick it', 'put the vowel sign on', 'build a word', 'twins and joined letters', 'write it'];
  var TITLE = ['Hear and pick', 'Vowel signs', 'Build a word', 'Twins', 'Write it'];
  var SKILL = { hear: 'hear', matra: 'barakhadi', word: 'word', odd: 'twins', pair: 'twins', join: 'conjunct', trace: 'trace' };
  var EAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 010 6M18.3 6.4a8 8 0 010 11.2"/></svg>';
  var HAND = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M20 4c3 0 4 2 4 4v12l12 3c4 1 6 4 5 8l-2 10c-1 3-3 5-6 5H22c-3 0-5-1-7-4L6 30c-2-3 2-6 5-4l5 4V8c0-2 1-4 4-4z" fill="#FFFDF8" stroke="#14161A" stroke-width="3" stroke-linejoin="round"/></svg>';

  function engine(host, opts, done) {
    injectCSS();
    opts = opts || {};
    var ST = W.IND_STAGE.use(host, opts), ownST = !opts.stage;
    var level = Math.max(1, Math.min(5, parseInt(opts.level, 10) || 1));
    var report = typeof opts.answer === 'function' ? opts.answer : function () {};
    var still = !!(opts.calm || opts.reduced || (W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches));
    var dead = false, finished = false, asked = 0, ftr = 0, items = [], k = 0, offs = [], rafs = [], traceOff = null, token = 0;
    var tp = tonguePack(opts);
    /* A5: what the start page was told; with none, the family's tongue; Hindi only when no tongue is set */
    var selId = opts.setup && opts.setup.lang ? opts.setup.lang : tp.pack || 'pick';
    if (opts.scope && opts.scope.set && opts.scope.set.length && (W.IND_PACKS || {})[opts.scope.set[0]]) selId = opts.scope.set[0];
    var sm = opts.scope && opts.scope.mode ? MODES.map(function (m) { return m.toLowerCase(); }).indexOf(String(opts.scope.mode).toLowerCase()) : -1;
    if (sm >= 0) level = sm + 1;
    var S = host.__akState = { level: level, phase: 'load', pack: selId, item: null, placed: [] };
    var P = null, it = null, room = null, root, slate, side, mouse, tilesEl, footEl;

    function on(t, ev, fn, o) { t.addEventListener(ev, fn, o || false); offs.push(function () { t.removeEventListener(ev, fn, o || false); }); }
    /* a wait that stops while the page is hidden, and dies with the item it belongs to */
    function wait(ms, fn) {
      var acc = 0, last = null, mine_ = token;
      function step(t) {
        if (dead || mine_ !== token) return;
        if (D.hidden) { last = null; rafs.push(W.requestAnimationFrame(step)); return; }
        if (last != null) acc += Math.min(100, t - last);
        last = t; if (acc >= ms) { fn(); return; }
        rafs.push(W.requestAnimationFrame(step));
      }
      rafs = rafs.slice(-20); rafs.push(W.requestAnimationFrame(step));
    }
    function $(s) { return root.querySelector(s); }
    function all(s) { return [].slice.call(root.querySelectorAll(s)); }
    function rel(el) { var a = el.getBoundingClientRect(), b = root.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; }
    /* where a thing is laid out, whatever an animation is doing with it: blocks pop in, and fly to the slate */
    function laid(el) { var x = 0, y = 0, e = el; while (e && e !== root) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight }; }
    function anim(el, frames, ms, cb, ease) {
      if (still || !el || !el.animate) { if (cb) cb(); return null; }
      var a = el.animate(frames, { duration: ms, easing: ease || 'cubic-bezier(.3,.7,.3,1)', fill: 'both' }), did = false, t = token;
      var end = function () { if (did) return; did = true; if (!dead && t === token && cb) cb(); try { a.cancel(); } catch (e) {} };
      a.onfinish = end; W.setTimeout(end, ms + 140); return a;
    }
    function pop(el) { if (el) anim(el, [{ transform: 'scale(.55)' }, { transform: 'scale(1.08)', offset: 0.7 }, { transform: 'none' }], 260); }

    host.innerHTML = '<div class="ak' + (still ? ' still' : '') + '" data-level="' + level + '"><div class="ak-slate"></div><div class="ak-side"><div class="ak-tiles"></div><div class="ak-foot"></div></div>' +
      '<span class="ak-mouse" aria-hidden="true">' + ST.pal() + '</span></div>';
    root = host.querySelector('.ak'); slate = $('.ak-slate'); side = $('.ak-side'); tilesEl = $('.ak-tiles'); footEl = $('.ak-foot'); mouse = $('.ak-mouse');

    /* --------------------------------------------------------------- the room, and the size of a letter */
    var cv = D.createElement('canvas').getContext('2d');
    /* THE SIZE OF A LETTER: its ink, as the font draws it, fills its box and stands in the middle of it — so
       a Nastaliq word and a Devanagari letter are equally large, whatever their line boxes say */
    function fit(el) {
      var box = el.parentNode, r = box.getBoundingClientRect(), cs = W.getComputedStyle(el), txt = el.textContent;
      if (!r.width || !r.height || !txt) return;
      var fw = +el.getAttribute('data-fw') || 0.8, fh = +el.getAttribute('data-fh') || 0.72, cap = +el.getAttribute('data-cap') || 400, size;
      cv.font = cs.fontWeight + ' 100px ' + cs.fontFamily;
      var m = cv.measureText(txt), a = m.actualBoundingBoxAscent || 70, d = m.actualBoundingBoxDescent || 10, l = m.actualBoundingBoxLeft || 0, w = m.actualBoundingBoxRight || m.width;
      /* the box as it is laid out, not as an animation is holding it */
      size = Math.max(16, Math.min(cap, 100 * box.offsetWidth * fw / Math.max(1, l + w), 100 * box.offsetHeight * fh / Math.max(1, a + d)));
      var A = m.fontBoundingBoxAscent, B = m.fontBoundingBoxDescent;
      /* on a block the line box, which is taller than the ink, stays on the block too: what is behind the letter is the block */
      if (A != null && el.classList.contains('ak-t')) size = Math.max(16, Math.min(size, 50 * box.offsetHeight / ((A + B) * 0.45 + Math.abs((A - B) / 2 + (d - a) / 2))));
      el.style.fontSize = size.toFixed(1) + 'px';
      if (A != null) el.style.transform = 'translate(-50%,-50%) translate(' + ((m.width / 2 - (w - l) / 2) * size / 100).toFixed(1) + 'px,' + (-((A - B) / 2 + (d - a) / 2) * size / 100).toFixed(1) + 'px)';
    }
    var SHARE = { hear: 0.62, pair: 0.62, matra: 0.4, word: 0.42, join: 0.46, odd: 0.76, trace: 0.13 }, WIDE = { hear: 0.5, pair: 0.54, matra: 0.42, word: 0.46, join: 0.48, odd: 0.6, trace: 0.3 };
    function grid(n, w, h, gap) {
      var best = null, c, r, tw, th, v;
      for (c = 1; c <= n; c++) { r = Math.ceil(n / c); tw = (w - gap * (c - 1)) / c; th = (h - gap * (r - 1)) / r; v = Math.min(tw, th * 1.15) - (c * r - n) * 6; if (!best || v > best.v) best = { v: v, c: c, r: r, empty: c * r - n }; }
      return best;
    }
    function layout(r) {
      room = r || room; if (!root || !room) return;
      var held = room.sheet > 0, H = Math.max(180, room.h - (held ? 12 : 0)), Wd = room.w, kind = it ? it.kind : '';   /* room.h has already left the sheet out */
      var wide = Wd >= 560 && Wd / (H + room.sheet) > 1.02, full = S.phase === 'right', bare = held && !wide && /^(hear|pair|odd|join)$/.test(kind);
      root.classList.toggle('wide', wide); root.classList.toggle('full', full); root.classList.toggle('bare', bare); root.classList.toggle('duo', kind === 'odd' || kind === 'pair'); root.classList.toggle('held', held);
      root.style.height = H + 'px';
      if (!it) return;
      var gap = H < 600 ? 9 : 12, foot = footEl.innerHTML && !held ? 64 + gap : 0, note = side.querySelector('.ak-note'); if (note) { note.style.display = held ? 'none' : ''; }
      footEl.style.display = foot ? '' : 'none';
      if (wide) { side.style.width = Math.round(Wd * (WIDE[kind] || 0.5)) + 'px'; side.style.height = ''; }
      else { side.style.width = ''; side.style.height = bare ? '100%' : kind === 'trace' ? 'auto' : Math.round(H * (held ? 0.5 : SHARE[kind] || 0.5)) + 'px'; }
      var n = tilesEl.children.length, tr = tilesEl.getBoundingClientRect();
      tilesEl.style.display = n ? '' : 'none';
      if (n) {
        var g = kind === 'odd' && n === 9 ? { c: 3, r: 3 } : grid(n, tr.width || Wd, tilesEl.offsetHeight || 200, gap);
        tilesEl.style.gridTemplateColumns = 'repeat(' + g.c + ',minmax(0,1fr))'; tilesEl.style.gridTemplateRows = 'repeat(' + g.r + ',minmax(0,1fr))';
        tilesEl.lastElementChild.style.gridColumn = g.empty ? 'span ' + (g.empty + 1) : '';
      }
      var sr = bare ? { width: Wd, height: H } : slate.getBoundingClientRect(), ms = Math.round(Math.max(58, Math.min(sr.height * (full ? 0.24 : 0.4), sr.width * (wide && !full && /^(odd|hear|pair)$/.test(kind) ? 0.44 : !wide && !full && kind === 'matra' ? 0.2 : 0.27), 190)));
      root.style.setProperty('--ms', ms + 'px'); root.style.setProperty('--mr', Math.round(ms * 0.82) + 'px');
      root.style.setProperty('--hs', Math.round(Math.max(76, Math.min(sr.height * 0.42, sr.width * 0.28, 170))) + 'px'); root.style.setProperty('--bs', Math.round(Math.min(sr.height * 0.3, sr.width * 0.16)) + 'px');
      root.style.setProperty('--ps', Math.round(Math.max(60, Math.min(sr.height * (full ? 0.24 : 0.3), sr.width * (full ? 0.34 : 0.3), 200))) + 'px');
      if (kind === 'trace' && !full) { var tb = $('.ak-trace'); if (tb) { var q = Math.floor(Math.min(slate.clientWidth - 36, slate.clientHeight - 36 - ($('#tSay').offsetHeight + $('.ak-ask').offsetHeight + (held ? 0 : 10)))); tb.style.width = tb.style.height = q + 'px'; } }
      all('[data-ak-text][data-fw]').forEach(fit);
      home();
    }
    /* where the mouse stands: the corner of the slate, on its frame */
    function home(now) {
      if (root.classList.contains('bare')) return;
      var s = rel(slate), m = mouse.offsetWidth; put(s.x + s.w - m - 6, s.y + s.h - m - 3, now);
    }
    function put(x, y) { mouse.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)'; }
    function run(x, y, cls) { put(x, y); if (!still) { mouse.classList.remove('run', 'eat'); void mouse.offsetWidth; mouse.classList.add(cls || 'run'); } }

    /* ----------------------------------------------------------------- the round */
    function start() {
      P = (W.IND_PACKS || {})[selId];
      if (!P || !open(P)) return pickScript();
      S.pack = P.id;
      var go = function () {
        if (dead || S.phase !== 'load') return;
        items = build(level, P, ROUND[level - 1], opts.again);
        if (!items.length) { level = S.level = 1; items = build(1, P, ROUND[0], opts.again); }
        ST.title(level === 5 && !canTrace(P) ? 'Spell by ear' : TITLE[level - 1], P.name.en);
        k = 0; show();
      };
      /* the face first: the letters are measured in it, and none is ever shown in another */
      var f = faceOf(P), txt = letters(scriptOf(P)).map(function (l) { return l.char; }).join('');
      var t = W.setTimeout(go, 2500); offs.push(function () { W.clearTimeout(t); });
      if (D.fonts && D.fonts.load) Promise.all([D.fonts.load('600 40px ' + f, txt), D.fonts.load('700 40px ' + f, txt)]).then(go, go); else go();
    }
    /* a family whose letters the app does not hold: it asks, it never guesses (A5) */
    function pickScript() {
      S.phase = 'pick'; mouse.style.display = 'none';
      slate.innerHTML = '<div class="ak-ask big" style="padding:0;flex-direction:column"><b style="font-size:34px;text-align:center">Which letters do you read?</b><button type="button" class="btn" data-ak="pick" style="background:#FFC233;color:#14161A">Choose</button></div>';
      side.style.display = 'none'; layout();
      ST.ask({ head: 'Which letters do you read?', options: langOpts() }, function (v) { if (!v) { focusSoft($('[data-ak="pick"]')); return; } selId = v; side.style.display = ''; mouse.style.display = ''; S.phase = 'load'; start(); });
    }

    function hearBtn() { return '<button type="button" class="ak-hear" data-ak="hear" aria-label="Hear it again">' + EAR + '</button>'; }
    function askRow(line, name, big, more) { return '<div class="ak-ask' + (big ? ' big' : '') + '">' + (more || '') + hearBtn() + '<div><i>' + line + '</i>' + (name ? '<b' + (name.length > 6 ? ' class="long"' : '') + '>' + esc(name) + '</b>' : '') + '</div></div>'; }
    function big(txt, cls, fw, fh, cap) { return textEl(P, txt, cls, 'span', 'data-fw="' + fw + '" data-fh="' + fh + '"' + (cap ? ' data-cap="' + cap + '"' : '')); }
    function tile(i, txt, fw, fh, attr, label) {
      return '<button type="button" class="ak-tile" ' + attr + '="' + i + '" style="--tc:var(--k' + (it.kind === 'odd' ? 7 : [1, 2, 3, 4, 5, 6][i % 6]) + ')"' + (label ? ' aria-label="' + esc(label) + '"' : '') + '><span class="ak-k" aria-hidden="true">' + (i + 1) + '</span>' + big(txt, 'ak-t', fw, fh, 260) + '</button>';
    }
    function unchecked() { return !isDeva(P) && !tester(); }
    function uncheckedLine() { return 'Not yet checked by a native ' + P.name.en + ' reader.'; }

    function show() {
      if (dead) return;
      token++; it = items[k]; S.item = it; S.k = k; S.n = items.length; S.placed = []; S.phase = 'ask';
      ST.progress(k, items.length); ST.mood('');
      root.setAttribute('data-kind', it.kind);
      var t = it.target, tiles = '', foot = '', h = '', dirA = rtl(P) ? ' dir="rtl"' : '';
      if (it.kind === 'hear' || it.kind === 'pair') {
        h = it.word ? askRow(esc(gloss(it.word)) + ' begins with', it.word.roman, true, picOf(it.word) ? '<span class="ak-pic">' + picOf(it.word) + '</span>' : '') : askRow('Which one says', t.name, true);
        tiles = it.options.map(function (o, i) { return tile(i, o.char, 0.62, 0.62, 'data-opt'); }).join('');
      } else if (it.kind === 'odd') {
        h = '<div class="ak-ask big"><div><b class="long" style="text-align:center">Find the odd one out</b></div></div>';
        tiles = it.options.map(function (o, i) { return tile(i, o.char, 0.6, 0.6, 'data-opt'); }).join('');
      } else if (it.kind === 'matra') {
        h = askRow('Make it say', it.roman) + '<div class="ak-show" data-ak="letter">' + big(it.cons.char, 'ak-glyph', 0.56, 0.74, 330) + '</div><div class="ak-made" aria-label="Made so far">' + madeHTML() + '</div>';
        tiles = it.tiles.map(function (m, i) { return tile(i, '◌' + m.sign, 0.62, 0.72, 'data-tile', 'vowel sign ' + m.name); }).join('');
      } else if (it.kind === 'word') {
        var pic = picOf(it.word);
        h = askRow(it.ear ? 'Listen, then build' : pic ? 'Build it' : 'Build the word for', it.ear || !pic ? gloss(it.word) : it.word.roman, false, pic ? '<span class="ak-pic">' + pic + '</span>' : '') +
          '<div class="ak-show"><span class="ak-empty"></span></div><div class="ak-slots"' + dirA + ' aria-hidden="true">' + it.parts.map(function () { return '<i></i>'; }).join('') + '</div>';
        tiles = it.tiles.map(function (x, i) { return tile(i, x, 0.7, 0.66, 'data-tile'); }).join('');
        foot = '<button type="button" class="btn ghost" data-ak="back">Undo</button><button type="button" class="btn" data-ak="check" disabled>Check</button>';
      } else if (it.kind === 'join') {
        h = '<div class="ak-ask"><div><b style="font-size:24px;text-align:center;padding-top:6px">Two letters join into one</b></div></div><div class="ak-show join"><span>' + big(t.parts[0], 'ak-glyph', 0.72, 0.7, 260) + '</span><em class="ak-plus" aria-hidden="true">+</em><span>' + big(t.parts[1], 'ak-glyph', 0.72, 0.7, 260) + '</span></div><div style="flex:none;height:8%"></div>';
        tiles = it.options.map(function (o, i) { return tile(i, o.char, 0.68, 0.66, 'data-opt'); }).join('');
      } else if (it.kind === 'trace') {
        h = askRow('Write', t.name) + '<div class="ak-trace"><canvas id="tGuide" width="512" height="512"></canvas><canvas id="tInk" width="512" height="512" tabindex="0" role="application" aria-label="Write the letter here: a finger, or the arrow keys and Space"></canvas></div><p id="tSay">Follow the faint letter.</p>';
        foot = '<button type="button" class="btn ghost" data-ak="clear">Wipe</button><button type="button" class="btn" data-ak="check">Check</button>';
      }
      slate.innerHTML = h; tilesEl.innerHTML = tiles; footEl.innerHTML = foot;
      if (it.kind === 'word') tilesEl.setAttribute('dir', rtl(P) ? 'rtl' : 'ltr'); else tilesEl.removeAttribute('dir');
      tilesEl.setAttribute('role', 'group'); tilesEl.setAttribute('aria-label', it.kind === 'matra' ? 'Vowel signs' : it.kind === 'word' ? 'Pieces' : 'Letters');
      var nt = side.querySelector('.ak-note'); if (nt) nt.remove();
      var md = side.querySelector('.ak-model'); if (md) md.remove();
      if (it.kind === 'trace') {
        var mw = wordFor(P, t.char);
        side.insertAdjacentHTML('afterbegin', '<div class="ak-model" aria-hidden="true"><div class="ak-show">' + big(t.char, 'ak-t', 0.7, 0.7) + '</div>' + (mw ? '<div class="ak-tell">' + (picOf(mw) ? '<span class="ak-pic">' + picOf(mw) + '</span>' : '') + '<div>' + textEl(P, mw.word, 'ak-w2') + '<small>' + esc(mw.roman) + '</small></div></div>' : '') + '</div>');
        side.insertAdjacentHTML('beforeend', '<p class="ak-note">This checks the shape, not the order of your strokes. A grown-up can show you the order.</p>');
      } else if (it.ear && k === 0) side.insertAdjacentHTML('beforeend', '<p class="ak-note">Writing with a guide is for Devanagari only, so level 5 in ' + esc(P.name.en) + ' is spelling by ear.' + (unchecked() ? ' ' + uncheckedLine() : '') + '</p>');
      else if (unchecked()) side.insertAdjacentHTML('beforeend', '<p class="ak-note ak-unchecked">' + esc(uncheckedLine()) + '</p>');
      layout(ST.room());
      if (it.kind === 'trace') { try { traceOff = W.IND_LIKHNA.mount(t); chalk(); } catch (e) { traceOff = null; } }
      if (!still) all('.ak-tile').forEach(function (el, i) { anim(el, [{ transform: 'translateY(26px) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], 200 + i * 35); });
      hint();
      wait(180, speak);
      focusSoft($('[data-opt],[data-tile],#tInk'));
    }
    /* likhna draws its guide for a light page; on the slate the guide is faint chalk and the child's ink is chalk */
    function chalk(col) {
      var g = D.getElementById('tGuide').getContext('2d'), c = D.getElementById('tInk').getContext('2d');
      g.clearRect(0, 0, 512, 512); g.fillStyle = col || 'rgba(255,253,248,.24)'; g.fillText(it.target.char, 256, 268); c.strokeStyle = '#FFC233';
    }
    var made = [];
    function madeHTML() { return made.map(function (x) { return textEl(P, x, ''); }).join(''); }
    function speak() {
      if (!it) return; var b = $('.ak-hear'); if (b && !still) { b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); }
      if (it.kind === 'hear' && it.word || it.kind === 'word') say(it.word.audio, it.word.word, P);
      else if (it.kind === 'matra') say(it.audio, it.syll, P);
      else if (/^(hear|pair|trace)$/.test(it.kind)) say(it.target.audio, it.target.char, P);
    }
    /* until this level has been done well once, the first item shows the move: a hand, once */
    function hint() {
      var ok = W.BI && W.BI.S && W.BI.S.lvlok && W.BI.S.lvlok.akshar && W.BI.S.lvlok.akshar[level];
      if (k || ok || opts.scope || it.kind === 'trace') return;
      var h = D.createElement('span'), a = rel(tilesEl), b = rel(slate), drag = /^(matra|word)$/.test(it.kind); h.className = 'ak-hand'; h.setAttribute('aria-hidden', 'true'); h.innerHTML = HAND; root.appendChild(h);
      var x0 = a.x + a.w / 2 - 20, y0 = a.y + a.h / 2 - 10, x1 = drag ? b.x + b.w / 2 : x0, y1 = drag ? b.y + b.h * 0.62 : y0;
      /* between the blocks, so that it names none of them, and where it covers no letter */
      var ls = [].map.call(tilesEl.querySelectorAll('.ak-t'), function (e) { var b = e.parentNode, q = laid(b), g = D.createRange(), t, r = b.getBoundingClientRect(), c = r.width ? b.offsetWidth / r.width : 1; g.selectNodeContents(e); t = g.getBoundingClientRect(); return { x: q.x + (t.left - r.left) * c, w: t.width * c, y: q.y + (t.top - r.top) * c, h: t.height * c }; }), best = 1e9;   /* measured, not guessed: a block still rising carries its letter with it, at its own size */
      /* the likely gaps first; wide letters (Telugu) can fill all of those, so then every place there is, smaller at the last */
      var near = [[0.5, 0.8, 0.9, 0.333, 0.667, 0.2, 0.1], [0.5, 0.333, 0.667]], far = [[], []], i;
      for (i = 0; i <= 25; i++) far[0].push(i / 25); for (i = 0; i <= 20; i++) far[1].push(i / 20);
      [[58, near], [42, near], [42, far], [32, far]].some(function (c) {
        var z = c[0];
        return c[1][0].some(function (fx) {
          return c[1][1].some(function (fy) {
            var x = a.x + a.w * fx - z / 2 + (z > 50 ? 9 : 0), y = a.y + a.h * fy - z * 0.2, over = 0;
            if (x < 0 || x + z > root.offsetWidth || y + z > root.offsetHeight) return false;
            ls.forEach(function (q) { over += Math.max(0, Math.min(x + z, q.x + q.w) - Math.max(x, q.x)) * Math.max(0, Math.min(y + z, q.y + q.h * 0.8) - Math.max(y, q.y + q.h * 0.2)); });
            if (over < best - 1) { best = over; x0 = x; y0 = y; h.style.width = h.style.height = z + 'px'; }
            return over < 1;
          });
        });
      });
      if (best >= 1) { h.remove(); return; }   /* no room at all: a hint that hides a letter is worse than none */
      if (!drag) { x1 = x0; y1 = y0; }
      h.style.transform = 'translate(' + x0 + 'px,' + y0 + 'px)';
      var gone = function () { if (h.parentNode) h.remove(); };
      if (still) { on(root, 'pointerdown', gone); on(D, 'keydown', gone); wait(2600, gone); return; }
      wait(700, function () {
        var f = function (x, y, s, o) { return { transform: 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')', opacity: o }; };
        anim(h, drag ? [f(x0, y0 + 10, 1, 0), f(x0, y0, 1, 1), f(x0, y0, 0.84, 1), f(x1, y1, 0.84, 1), f(x1, y1, 1, 1), f(x1, y1 - 8, 1, 0)] : [f(x0, y0 + 10, 1, 0), f(x0, y0, 1, 1), f(x0, y0, 0.8, 1), f(x0, y0, 1, 1), f(x0, y0, 0.8, 1), f(x0, y0 + 8, 1, 0)], 1900, gone, 'ease-in-out');
      });
      h.style.opacity = 0; on(root, 'pointerdown', gone); on(D, 'keydown', gone);
    }

    /* ----------------------------------------------------------- judging */
    function judge(right) {
      if (it.reported) { ST.mood(still ? '' : right ? 'cheer' : 'oops'); return; }
      it.reported = true; asked++; if (right) ftr++;
      var ch = it.kind === 'word' ? '#/wordcard/' + encodeURIComponent(P.id + ':' + it.word.word) : it.kind === 'matra' ? '#/chart/' + P.id + '|' + it.target.sign : '#/chart/' + P.id + '|' + it.base;
      try { report({ id: it.id, right: !!right, firstTry: true, skill: 'akshar.' + SKILL[it.kind], objective: null, label: it.label, lang: P.id, door: ch, set: P.id + ':' + it.base }); } catch (e) {}
      if (!right) {
        /* it comes back once, before the last one; its second try is practice, never reported */
        var c = {}, q; for (q in it) c[q] = it[q]; c.back = true;
        items.splice(Math.max(k + 1, items.length - 1), 0, c);
      }
    }
    /* RIGHT: the mouse carries it up, and it takes the whole slate — with something the child did not have */
    function win(el) {
      S.phase = 'right';
      judge(true);
      var t = it.target, w = null, main = '', name = '', tell = '', later = null;
      if (it.kind === 'odd' || it.kind === 'pair') {
        main = '<div class="ak-show two"><span>' + big(t.char, 'ak-glyph good', 0.7, 0.6, 300) + '</span><span>' + big(it.twin.char, 'ak-glyph', 0.7, 0.6, 300) + '</span></div>';
        name = '<div class="ak-show two" style="flex:none;height:auto"><b class="ak-nm good">' + esc(t.name) + '</b><b class="ak-nm">' + esc(it.twin.name) + '</b></div>';
        later = [it.twin.audio, it.twin.char];
      } else {
        w = it.word || (it.kind === 'join' ? (t.word ? words(P).filter(function (x) { return x.word === t.word; })[0] || { word: t.word, roman: '', en: '' } : null) : it.kind === 'matra' ? null : wordFor(P, t.char));
        main = '<div class="ak-show">' + big(it.kind === 'word' ? it.word.word : it.kind === 'matra' ? it.syll : t.char, it.kind === 'word' ? 'ak-word' : 'ak-glyph', 0.8, 0.8) + '</div>';
        name = '<b class="ak-nm">' + esc(it.kind === 'word' ? it.word.roman : it.kind === 'matra' ? it.roman : it.kind === 'join' ? t.name.replace(/-j$/, '') : t.name) + '</b>';
        if (it.kind === 'word') tell = (picOf(w) ? '<span class="ak-pic">' + picOf(w) + '</span>' : '') + '<div><small class="en" style="font-size:26px">' + esc(gloss(w)) + '</small></div>';
        else if (w) { tell = (picOf(w) ? '<span class="ak-pic">' + picOf(w) + '</span>' : '') + '<div>' + textEl(P, w.word, 'ak-w2') + '<small>' + esc(w.roman) + '</small>' + (w.en ? '<small class="en">' + esc(gloss(w)) + '</small>' : '') + '</div>'; later = [w.audio, w.word]; }
        if (it.kind === 'matra') { made.push(it.syll); made = made.slice(-7); tell = '<div class="ak-made" style="padding:0">' + madeHTML() + '</div>'; }
      }
      var reveal = function () {
        slate.innerHTML = main + '<div class="ak-after">' + name + (tell ? '<div class="ak-tell">' + tell + '</div>' : '') + '</div>';
        slate.setAttribute('role', 'status');
        layout(); pop($('.ak-show'));
        if (it.kind === 'word' ) say(w.audio, w.word, P); else if (it.kind === 'matra') say(it.audio, it.syll, P); else if (it.kind === 'join' && !clip(t.audio, P)) say(w && w.audio, w ? w.word : t.char, P);
        else { say(t.audio, t.char, P); if (later) wait(1050, function () { say(later[0], later[1], P); }); }
        S.at = Date.now(); wait(later || w ? 2700 : 2000, next);
      };
      var kids = all('.ak-tile'); kids.forEach(function (x) { x.disabled = true; });
      if (el && it.kind !== 'matra') { el.classList.add('ok'); kids.forEach(function (x) { if (x !== el) x.classList.add('dim'); }); }
      if (still) return reveal();
      if (it.kind === 'join') {
        var a = $('.ak-show.join').children; anim(a[0], [{ transform: 'none' }, { transform: 'translateX(32%) scale(.8)', opacity: 0.2 }], 300); anim(a[2], [{ transform: 'none' }, { transform: 'translateX(-32%) scale(.8)', opacity: 0.2 }], 300); a[1].style.opacity = 0;
      }
      if (!el) return wait(120, reveal);
      carry(el, reveal);
    }
    /* a block goes up to the slate: the mouse runs to it and brings it */
    function carry(el, then, from) {
      var a = rel(el), sh = $('.ak-show') || slate, b = rel(sh), m = mouse.offsetWidth, dx = b.x + b.w / 2 - a.x - a.w / 2, dy = b.y + b.h / 2 - a.y - a.h / 2, f = from || { x: 0, y: 0 };
      if (still) { then(); return; }
      if (!from) { mouse.style.transition = 'none'; put(a.x + a.w - m * 0.7, a.y + a.h - m * 0.8); void mouse.offsetWidth; mouse.style.transition = ''; }
      run(b.x + b.w - m - 6, b.y + b.h - m + 6); el.style.zIndex = 14;
      var tk = token;
      anim(el, [{ transform: 'translate(' + f.x + 'px,' + f.y + 'px) scale(1.04)', opacity: 1 }, { transform: 'translate(' + (dx + f.x) / 2 + 'px,' + ((dy + f.y) / 2 - 14) + 'px) scale(.9)', opacity: 1 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.5)', opacity: 0.3 }],
        from ? 150 : 260, function () { el.style.zIndex = ''; if (tk === token) { home(); then(); } });
    }
    /* WRONG: the right one is marked where it is, the mouse nibbles the wrong one away, the sheet says why */
    function lose(x, el) {
      S.phase = 'miss'; judge(false);
      all('.ak-tile').forEach(function (b, i) {
        b.disabled = true; b.classList.remove('used', 'lift');
        var ok = it.options ? i === it.answer : it.kind === 'matra' ? it.tiles[i] === it.target : it.parts && it.parts.indexOf(it.tiles[i]) >= 0;
        if (ok) { b.classList.add('ok'); b.querySelector('.ak-k').innerHTML = it.kind === 'word' ? it.parts.indexOf(it.tiles[i]) + 1 : W.IND_STAGE.icon.tick; b.setAttribute('aria-label', (b.getAttribute('aria-label') || b.textContent.replace(/^\d/, '')) + ' — the answer'); }
        else b.classList.add(b === el ? 'no' : 'dim');
      });
      if (it.kind === 'matra') $('.ak-show').innerHTML = big(it.syll, 'ak-glyph good', 0.56, 0.74, 330);
      if (it.kind === 'word') { $('.ak-show').innerHTML = big(it.word.word, 'ak-word good', 0.8, 0.7, 200); }
      ST.miss({ answerHTML: x.ans, teachHTML: x.teach, src: unchecked() ? uncheckedLine() : '' }, next);
      wait(380, function () { say(x.a, x.s, P); });
      if (el && !still) {
        var a = laid(el), m = mouse.offsetWidth; run(Math.min(a.x + a.w - m * 0.55, root.offsetWidth - m + 4), a.y + Math.max(0, a.h - m) * 0.5, 'eat');
        [[0.97, 0.3, 0.3], [0.94, 0.62, 0.26], [0.74, 0.04, 0.26]].forEach(function (q, i) {
          wait(260 + i * 150, function () { var b = D.createElement('i'), s = Math.min(a.w, a.h) * q[2] * 1.1; b.className = 'ak-bite'; b.style.cssText = '--b:' + s + 'px;left:' + (a.w * q[0] - s / 2) + 'px;top:' + (a.h * q[1] - s / 2) + 'px'; el.appendChild(b); });
        });
      }
    }
    function next() {
      if (dead) return; token++;
      if (traceOff) { try { traceOff(); } catch (e) {} traceOff = null; }
      hush(); slate.removeAttribute('role'); mouse.classList.remove('run', 'eat'); k++;
      if (k >= items.length) finish(); else show();
    }
    function finish() {
      if (finished) return;
      finished = true; S.phase = 'over'; ST.progress(items.length, items.length);
      var r = asked ? ftr / asked : 0, nx = !asked ? level : r >= 0.8 ? Math.min(5, level + 1) : r >= 0.5 ? level : Math.max(1, level - 1);
      cleanup();
      if (typeof done === 'function') done({ win: asked > 0 && r >= 0.5, asked: asked, firstTryRight: ftr, level: level, levelNext: nx });
    }
    var say2 = function (l) { return textEl(P, l.char, '') + ' says ' + esc(l.name) + '.'; };

    function pick(i, el, from) {
      if (S.phase !== 'ask' || !it.options || !it.options[i]) return;
      var o = it.options[i], t = it.target; el = el || all('[data-opt]')[i];
      if (i === it.answer) { if (from) { S.phase = 'fly'; carry(el, function () { win(null); }, from); } else win(el); return; }
      if (it.kind === 'join') lose({ ans: textEl(P, t.char, ''), teach: textEl(P, t.parts[0], '') + ' and ' + textEl(P, t.parts[1], '') + ' join into ' + textEl(P, t.char, '') + (t.word ? ' — you meet it in ' + textEl(P, t.word, '') : '') + '.', a: t.audio, s: t.char }, el);
      else if (it.word) lose({ ans: textEl(P, it.word.word, ''), teach: esc(it.word.roman) + ' begins with ' + textEl(P, t.char, '') + ' (' + esc(t.name) + '), not ' + textEl(P, o.char, '') + ' (' + esc(o.name) + ').', a: it.word.audio, s: it.word.word }, el);
      else if (it.kind === 'odd') lose({ ans: textEl(P, t.char, ''), teach: say2(t) + ' All the others are ' + textEl(P, it.twin.char, '') + ', ' + esc(it.twin.name) + '.', a: t.audio, s: t.char }, el);
      else lose({ ans: textEl(P, t.char, ''), teach: say2(t) + ' You picked ' + textEl(P, o.char, '') + ', ' + esc(o.name) + '.', a: t.audio, s: t.char }, el);
    }
    /* the built display — always ONE text node, set fresh, never pieces glued together */
    function paintBuilt() {
      var sh = $('.ak-show'), txt = S.placed.map(function (i) { return it.tiles[i]; }).join('');
      sh.innerHTML = txt ? big(txt, 'ak-word', 0.8, 0.7, 220) : '<span class="ak-empty"></span>';
      if (txt) fit(sh.firstChild);
      all('.ak-slots i').forEach(function (e, j) { e.classList.toggle('f', j < S.placed.length); });
      all('[data-tile]').forEach(function (e, j) { var u = S.placed.indexOf(j) >= 0; e.disabled = u; e.classList.toggle('used', u); });
      var ck = $('[data-ak="check"]'), fullUp = S.placed.length === it.parts.length; ck.disabled = !fullUp; if (fullUp) focusSoft(ck);
    }
    function place(i, el, from) {
      if (S.phase !== 'ask' || !it.tiles || it.tiles[i] == null) return;
      el = el || all('[data-tile]')[i];
      if (it.kind === 'matra') {
        /* the sign snaps on; the syllable is shaped as one, said as one, and judged */
        S.phase = 'fly'; S.placed = [it.tiles[i]]; tap();
        carry(el, function () {
          var m = it.tiles[i], ok = m.sign === it.target.sign, sh = $('.ak-show');
          sh.innerHTML = big(it.cons.char + m.sign, 'ak-glyph', 0.56, 0.74, 330); fit(sh.firstChild); pop(sh);
          if (ok) { el.classList.add('used'); say(it.audio, it.syll, P); if (still) return win(null); wait(420, function () { win(null); }); return; }
          S.phase = 'ask';
          var s = scriptOf(P), made_ = W.IND_BHASHA.syllableRoman ? W.IND_BHASHA.syllableRoman(s, it.cons, m.vowel) : it.cons.r + m.vowel;
          lose({ ans: textEl(P, it.syll, ''), teach: textEl(P, it.cons.char, '') + ' with ' + textEl(P, '◌' + it.target.sign, 'ak-sgn') + ' says ' + esc(it.roman) + '. You made ' + textEl(P, it.cons.char + m.sign, '') + ', ' + esc(made_) + '.', a: it.audio, s: it.syll }, el);
        }, from);
        return;
      }
      if (S.placed.indexOf(i) >= 0 || S.placed.length >= it.parts.length) return;
      S.placed.push(i); tap(); el.disabled = true;
      /* a piece that is a whole syllable of the chart has its own clip; a piece without one stays quiet */
      pieceSound(it.tiles[i]);
      carry(el, function () { if (S.phase === 'ask') { paintBuilt(); pop($('.ak-show')); } }, from);
    }
    function pieceSound(t) {
      var s = scriptOf(P), c = letters(s).filter(function (l) { return l.char === t.charAt(0); })[0], m = t.length === 2 && (s.matras || []).filter(function (x) { return x.sign === t.charAt(1); })[0];
      if (!c) return; if (t.length === 1) say(c.audio, t, P, true); else if (m) say(s.audioNs + '/bk-' + c.name + '-' + m.name, t, P, true);
    }
    function undo() { if (S.phase === 'ask' && it.kind === 'word' && S.placed.length) { S.placed.pop(); tap(); paintBuilt(); focusSoft($('[data-tile]:not(:disabled)')); } }
    function check() {
      if (S.phase !== 'ask') return;
      if (it.kind === 'word') {
        if (S.placed.length !== it.parts.length) return;
        var w = it.word;
        if (S.placed.map(function (i) { return it.tiles[i]; }).join('') === w.word) { paintBuilt(); win(null); return; }
        lose({ ans: textEl(P, w.word, ''), teach: esc(w.roman) + ' — ' + esc(gloss(w)) + '. ' + it.parts.map(function (x) { return textEl(P, x, ''); }).join(' · '), a: w.audio, s: w.word });
      } else if (it.kind === 'trace') {
        var res = null; try { res = W.IND_LIKHNA.check(); } catch (e) {}
        if (!res) return;   /* nothing drawn yet: likhna says so, nothing is judged */
        if (res.pass) win(null);
        else { chalk('rgba(139,224,78,.72)'); lose({ ans: textEl(P, it.target.char, ''), teach: res.coverage < 0.72 ? 'Some of the letter is still faint. Go over the whole of it.' : 'Your chalk went outside the letter. Try to stay on it.', a: it.target.audio, s: it.target.char }); }
      }
    }

    /* ------------------------------------------------------------ hands and keys */
    var drag = null, dragged = false;
    function act(el, from) { if (el.hasAttribute('data-opt')) pick(+el.getAttribute('data-opt'), el, from); else place(+el.getAttribute('data-tile'), el, from); }
    on(root, 'click', function (e) {
      if (dragged) { dragged = false; return; }
      if (S.phase === 'right') { if (S.at && Date.now() - S.at > 350) { S.at = 0; next(); } return; }
      var b = e.target.closest('[data-ak]'), v = b && b.getAttribute('data-ak');
      if (v === 'hear') speak(); else if (v === 'check') check(); else if (v === 'back') undo(); else if (v === 'pick') pickScript();
      else if (v === 'clear') { try { W.IND_LIKHNA.clear(); } catch (e2) {} } else if (v === 'letter' && S.phase === 'ask') say(it.cons.audio, it.cons.char, P);
      if (b) return;
      var tl = e.target.closest('.ak-tile'); if (tl && !tl.disabled) { act(tl); return; }
      if (it && it.kind === 'word' && S.phase === 'ask' && e.target.closest('.ak-show')) undo();
    });
    function overSlate(x, y) { var r = slate.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }
    on(root, 'pointerdown', function (e) {
      if (S.phase !== 'ask' || (e.button != null && e.button > 0)) return;
      var el = e.target.closest('.ak-tile'); if (!el || el.disabled) return;
      dragged = false; drag = { el: el, x: e.clientX, y: e.clientY, id: e.pointerId, go: false };
    });
    on(W, 'pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.go && Math.abs(dx) + Math.abs(dy) > 9) { drag.go = true; drag.el.classList.add('drag'); tap(); }
      if (drag.go) { e.preventDefault(); drag.dx = dx; drag.dy = dy; drag.el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.06)'; slate.classList.toggle('drop', overSlate(e.clientX, e.clientY)); }
    }, { passive: false });
    function drop(e) {
      if (!drag || (e.pointerId != null && e.pointerId !== drag.id)) return;
      var d = drag; drag = null; if (!d.go) return;
      dragged = true; W.setTimeout(function () { dragged = false; }, 60);
      d.el.classList.remove('drag'); d.el.style.transform = ''; slate.classList.remove('drop');
      if (e.type === 'pointerup' && S.phase === 'ask' && overSlate(e.clientX, e.clientY)) act(d.el, { x: d.dx, y: d.dy });
      else anim(d.el, [{ transform: 'translate(' + d.dx + 'px,' + d.dy + 'px)' }, { transform: 'none' }], 180);
    }
    on(W, 'pointerup', drop); on(W, 'pointercancel', drop);
    on(D, 'keydown', function (e) {
      if (dead || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!host.isConnected) { teardown(); return; }
      if (ST.busy()) return;
      var key = e.key, ae = D.activeElement, onBtn = ae && ae.tagName === 'BUTTON' && root.contains(ae);
      if (ae && ae.closest && ae.closest('.gx-top')) return;
      if (S.phase === 'right') { if ((key === 'Enter' || key === ' ') && !e.repeat && S.at && Date.now() - S.at > 250) { e.preventDefault(); S.at = 0; next(); } return; }
      if (S.phase !== 'ask' || !it) return;
      if (/^[1-9]$/.test(key)) { e.preventDefault(); if (it.options) pick(+key - 1); else if (it.tiles) place(+key - 1); return; }
      if (key === 'r' || key === 'R') { e.preventDefault(); speak(); return; }
      if (key === 'Backspace') { if (it.kind === 'word') { e.preventDefault(); undo(); } else if (it.kind === 'trace') { e.preventDefault(); try { W.IND_LIKHNA.clear(); } catch (e2) {} } return; }
      if (key === 'Enter' && !onBtn && (it.kind === 'word' || it.kind === 'trace')) { e.preventDefault(); check(); return; }
      if (/^Arrow/.test(key) && it.kind !== 'trace') {
        var b = all('.ak-tile:not(:disabled)'), i = b.indexOf(ae), c = +(tilesEl.style.gridTemplateColumns.match(/repeat\((\d+)/) || [0, 1])[1];
        if (!b.length) return; e.preventDefault();
        if (rtl(P) && it.kind === 'word' && /Left|Right/.test(key)) key = key === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
        focusSoft(b[i < 0 ? 0 : (i + (key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : key === 'ArrowDown' ? c : -c) + b.length * 9) % b.length]);
      }
    });
    ST.onRoom(layout);
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(function () { if (!dead && it) layout(); });
    start();

    function cleanup() {
      dead = true; hush();
      if (traceOff) { try { traceOff(); } catch (e) {} traceOff = null; }
      offs.forEach(function (f) { try { f(); } catch (e) {} }); offs = [];
      rafs.forEach(function (id) { try { W.cancelAnimationFrame(id); } catch (e) {} });
      if (ownST) ST.destroy();
    }
    function teardown() { finished = true; cleanup(); }
    teardown.destroy = teardown;
    return teardown;
  }

  /* the data a round reads, loaded on demand when the host mounted this before its groups */
  function needs(groups, ready, eng) {
    return function (host, opts, done) {
      if (ready() || !W.IND_LOAD) return eng(host, opts, done);
      var td = null, gone = false;
      host.innerHTML = '<p role="status" style="text-align:center;margin:auto;font:700 20px var(--body)">Opening…</p>';
      var go = function () { if (!gone && host.isConnected) td = eng(host, opts, done); };
      W.IND_LOAD(groups).then(go, go);
      var t = function () { gone = true; if (typeof td === 'function') td(); };
      t.destroy = t;
      return t;
    };
  }

  var REG = {
    id: 'akshar', name: 'Akshar', sub: 'the letters your family reads',
    blurb: 'Hear a letter, put a vowel sign on, build a word, tell the twins apart, write it — in the script your family reads.',
    icon: 'script', minutes: 4, tag: 'Bhasha', c: '#2f5d50', c2: '#9a6a3c',
    teaches: true, review: false,   /* Devanagari is released; the engine says it of every other script */
    levels: LEVELS, setup: setup, set: { of: countOf, noun: 'letters read' },
    engine: needs(['bhasha', 'voice'], function () { return !!(W.IND_PACKS && W.IND_BHASHA && W.IND_LIKHNA); }, engine)
  };
  REG.engine.packs = packs; REG.engine.open = open; REG.engine.canTrace = canTrace; REG.engine.tonguePack = tonguePack; REG.engine.build = build; REG.engine.LIST = LIST;
  REG.engine.letters = function (p) { return letters(scriptOf(p)); }; REG.engine.looks = looks; REG.engine.picOf = picOf; REG.engine.words = words;
  W.IND_GAMES = W.IND_GAMES || [];
  W.IND_GAMES.push(REG);
})();
