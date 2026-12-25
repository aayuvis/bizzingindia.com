/* Bizzing India — PLAY · Panchang (games spec §4.4, docs/32, docs/34).

   A calendar is something you turn. The year is a wheel of twelve coloured months that fills the stage; the
   royal elephant carries each festival round it and sets it down in its month, so by the end of a round the
   child has filled a year of their own. Five levels, five different things to do:

     L1 Kab?       A name, a line about it, and its emblem on the elephant's head. Drag the elephant to a month,
                   or tap the month, or walk it round with the arrows and press Enter. Festivals of two months
                   first, then of one; the last comes more than once a year, and wants every one of its months.
     L2 Mausam     One month, many names. The elephant brings a whole bundle — the harvests and new years that
                   share a month — to the wheel; then the wheel gives way to India and each name goes home to the
                   state that keeps it. "One April, six names."
     L3 Chaand     Turn the moon. First Diwali: the child turns the moon round the year and sees it come back a
                   little early, and early again, and then late, by the extra month. Then the holidays that follow
                   the moon alone, on their dates in the Government of India's own holiday lists: the last years
                   are on the rim, and the child carries the moon on to where the next year falls. Right is
                   nearer than half a year's step. Every distance is worked out HERE from the listed dates.
     L4 Kyon?      What many families do: a festival, four pictures, each with a line of a festival's own entry.
     L5 Mera saal  The family's own year. Month by month the child sets down what their family keeps, and a
                   birthday, a wedding, a journey. "Ask your family." Never marked, never paid, NEVER STORED:
                   a family's festivals say what it believes, and that stays in the room.

   EVERY FACT IS data-utsav.js's or data-festival-dates.js's. A festival's window is its own `months[]`; a
   placement is right when it lands inside it. A festival whose window is the whole year (Eid follows a purely
   lunar calendar) is not asked at L1 — any month would be "right"; it is what L3 is about. L1 asks only one- and
   two-month windows (and the one that wants them all), at least half of them one-month, so a child tapping at
   random lands under 15% (P1; tools/check-panchang.js holds it).

   EDITORIAL (binding, docs/05): faiths from the inside; every festival is shown at the same size, in the same
   colours and the same type, with one flat emblem of a thing people make, eat, light or throw that day — never a
   deity, never a person — and the order is shuffled: no festival is first or brightest by default. "In many
   families…", and "ask your family". Entries the data flags needs_review appear only in tester mode — or, as on
   the Utsav pages, to everyone once the owner has opened the game.

   THE MAP in L2 is IND_MAP's own (the Survey of India depiction, J&K whole), byte for byte; only a state's fill
   tints, and nothing about a boundary moves.

   The game registers review: true — the year's windows and the Kyon? lines go to the named reviewer first
   (games spec §7). The owner opened it to every child before review on 9 Oct 2026 (`open`, never a sign-off),
   and the host's page says no reviewer has checked it.

   Contract (docs/32): engine(host, opts, done). opts.answer() once per item at the first attempt; the host plays
   right/wrong. A miss HOLDS on the stage's sheet until Aage, and the item comes back once more before the round
   ends (a retry is not reported again). Plain script, no modules. */

(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : null;
  if (!W) return;
  var D = W.document;

  var CSS = [
    '.pc{position:absolute;top:0;bottom:0;left:calc(50% - 50vw);width:100vw;overflow:hidden;color:var(--gi);font-family:var(--body);-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}',
    '.pc.alone{--g:#FF9F5A;--g2:#FFB57F;--gi:#14161A;--btn:#14161A;--btn-t:#FFFDF8;--block:#FFFDF8;--edge:rgba(20,22,26,.2);--soft:rgba(20,22,26,.13);--ok:#8BE04E;--text:#14161A;',
    '  --k1:#FFC233;--k2:#FF8FB1;--k3:#9DB8FF;--k4:#C6F065;--k5:#FFB07A;--k6:#C9A7FF;--k7:#7FE3F2;position:relative;left:0;width:100%;border-radius:22px;background:var(--g)}',
    '[data-mode="night"] .pc.alone{--g:#66351A;--g2:#7E4322;--gi:#F7F5EF;--btn:#FFC233;--btn-t:#14161A;--block:#1D2127;--edge:rgba(0,0,0,.42);--soft:rgba(255,255,255,.15);--text:#F7F5EF}',
    /* the question */
    '.pc-ask{position:absolute;left:0;right:0;top:0;z-index:3;display:flex;flex-direction:column;align-items:center;gap:5px;box-sizing:border-box;padding:4px 16px 12px;text-align:center}.pc-ask.away{visibility:hidden}',
    '.pc-kick{margin:0;font:700 17px/1.2 var(--body);color:var(--gi)}',
    '.pc-row{display:flex;align-items:center;justify-content:center;gap:10px;max-width:100%}',
    '.pc-q{margin:0;min-width:0;font:900 clamp(36px,11vw,58px)/.98 var(--display);letter-spacing:-.05em;color:var(--gi);text-wrap:balance}',
    '.pc-q.long{font-size:clamp(26px,7.4vw,42px);letter-spacing:-.04em;line-height:1.02}',
    '.pc-scr{margin:0;font-weight:700;font-size:19px;line-height:1.45;color:var(--gi)}',
    '.pc-clue{margin:0;max-width:34em;font:600 16px/1.34 var(--body);color:var(--gi);text-wrap:balance}',
    '.pc-say{flex:none;display:grid;place-items:center;width:48px;height:48px;padding:0;border:0;border-radius:50%;background:var(--soft);color:var(--gi);cursor:pointer}.pc-say svg{width:24px;height:24px}',
    '.pc-pal{flex:none;width:66px;height:66px;margin:-4px 0}.pc-pal img{display:block;width:100%;height:100%}',
    '.pc-names{display:flex;flex-wrap:wrap;justify-content:center;gap:7px;margin:2px 0 0;padding:0;list-style:none}',
    '.pc-names li{display:flex;align-items:center;gap:7px;padding:4px 13px 4px 4px;border-radius:21px;background:var(--soft);font:800 15.5px/1.1 var(--body);color:var(--gi)}',
    '.pc-disc{display:block;box-sizing:border-box;border-radius:50%;background:#FFF6E2}.pc-disc svg{display:block;width:100%;height:100%}.pc-names .pc-disc{width:32px;height:32px;padding:4px}',
    '.pc-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-width:104px;min-height:52px;padding:6px 20px;border:0;border-radius:19px;background:var(--btn);color:var(--btn-t);font:900 20px/1.05 var(--display);letter-spacing:-.02em;cursor:pointer;box-shadow:0 4px 0 var(--edge)}',
    '.pc-say:focus-visible,.pc-btn:focus-visible,.pc-do:focus-visible,.pc-chip:focus-visible{outline:4px solid var(--gi);outline-offset:3px}',
    '.pc-say:active,.pc-btn:active,.pc-do:active,.pc-chip:active{transform:translateY(3px)}',
    /* the wheel */
    '.pc-board{position:absolute;left:0;top:0;z-index:2;transform-origin:50% 0;touch-action:none;cursor:pointer}.pc-board.move{transition:transform .24s cubic-bezier(.3,.8,.3,1)}',
    '.pc-wheel{position:absolute;left:0;top:0;width:100%;height:100%;display:block;overflow:visible;outline:none}',
    '.pc-shade{fill:var(--edge);stroke:var(--edge);stroke-width:9;stroke-linejoin:round}',
    '.pc-m{stroke-width:9;stroke-linejoin:round;transition:transform .12s ease-out}',
    '.pc-m[data-k="1"]{fill:var(--k1);stroke:var(--k1)}.pc-m[data-k="2"]{fill:var(--k2);stroke:var(--k2)}.pc-m[data-k="3"]{fill:var(--k3);stroke:var(--k3)}.pc-m[data-k="6"]{fill:var(--k6);stroke:var(--k6)}.pc-m[data-k="7"]{fill:var(--k7);stroke:var(--k7)}',
    '.pc-m.pc-focus{fill:#FFFDF8;stroke:#FFFDF8}',
    '.pc-m.pc-no{fill:#B9B4AA;stroke:#B9B4AA}',
    '.pc-m.pc-win{fill:var(--ok);stroke:var(--ok)}',
    '.pc-ml{fill:#14161A;font-family:var(--display);font-weight:900;letter-spacing:-.03em;text-anchor:middle;pointer-events:none}',
    '.pc-ring{fill:none;stroke:var(--gi);stroke-width:4.5;pointer-events:none}',
    '.pc-got{pointer-events:none}.pc-got circle.d{fill:#FFF6E2;stroke:#14161A;stroke-opacity:.16;stroke-width:1.4}.pc-got.new,.pc-got.hop{animation:pc-pop .34s cubic-bezier(.2,1.5,.4,1) both;transform-box:fill-box;transform-origin:50% 50%}',
    '.pc-more{fill:#14161A;font:900 11px var(--display);text-anchor:middle}',
    '.pc-date1{pointer-events:none}.pc-date1 circle{fill:#14161A}.pc-date1 text{fill:#FFFDF8;font:900 14px var(--display);letter-spacing:-.04em;text-anchor:middle}.pc-date1.win circle{fill:var(--ok);stroke:#14161A;stroke-width:2.5}.pc-date1.win text{fill:#14161A}.pc-date1.dv circle{fill:#FFFDF8;stroke:#14161A;stroke-width:2}.pc-date1.dv text{fill:#14161A}',
    '.pc-you{fill:none;stroke:#14161A;stroke-width:3;stroke-dasharray:3 4;pointer-events:none}',
    '.pc-moon{pointer-events:none}',
    /* what stands on the board */
    '.pc-air{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}',
    '.pc-ele{position:absolute;left:0;top:0;width:var(--ew);height:var(--ew);margin:calc(var(--ew)*-.5) 0 0 calc(var(--ew)*-.5);will-change:transform}',
    '.pc-ele>span{display:block;position:relative;width:100%;height:100%}.pc-ele.walk>span{animation:pc-walk .24s ease-in-out infinite}.pc-ele.yes>span{animation:pc-joy .5s ease-out}.pc-ele.oh>span{animation:pc-tilt .5s ease-out}',
    '.pc-ele img{display:block;width:100%;height:100%;filter:drop-shadow(0 5px 4px rgba(20,22,26,.25))}.pc-ele.flip img{transform:scaleX(-1)}',
    '.pc-load{position:absolute;left:50%;bottom:79%;display:flex;justify-content:center;transform:translateX(-50%)}.pc-load .pc-disc{flex:none;width:calc(var(--ew)*.62);height:calc(var(--ew)*.62);padding:calc(var(--ew)*.07);box-shadow:0 4px 0 var(--edge)}',
    '.pc-load.many .pc-disc{width:calc(var(--ew)*.44);height:calc(var(--ew)*.44);padding:calc(var(--ew)*.05);margin:0 calc(var(--ew)*-.045)}',
    '.pc-pic{position:absolute;left:50%;top:50%;width:44%;height:44%;margin:-22% 0 0 -22%;border-radius:50%;box-sizing:border-box;background:#FFF6E2;border:5px solid #FFF6E2;overflow:hidden;animation:pc-pop .3s cubic-bezier(.2,1.4,.5,1) both}.pc-pic img{display:block;width:100%;height:100%;object-fit:cover}.pc-pic svg{display:block;box-sizing:border-box;width:100%;height:100%;padding:13%}',
    '.pc-hub{position:absolute;left:25%;top:25%;width:50%;height:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;pointer-events:none}.pc-hub>*{pointer-events:auto}',
    '.pc-hub b{display:block;font:900 calc(var(--u)*27)/1 var(--display);letter-spacing:-.045em;color:var(--gi);pointer-events:none;white-space:nowrap}.pc-hub b.sm{font-size:max(16px,calc(var(--u)*17));letter-spacing:-.03em;line-height:1.08;white-space:normal}.pc-hub i{font:800 max(14px,calc(var(--u)*13.5))/1.1 var(--body);font-style:normal;color:var(--gi);pointer-events:none}',
    /* L2: whose home is it */
    '.pc-india{position:absolute;left:0;top:0;width:100%;height:100%;display:block;overflow:visible;outline:none}',
    '.pc-land{fill:var(--block);stroke:none}.pc-under{fill:var(--edge);stroke:none}',
    '.pc-st{fill:var(--block);stroke:var(--gi);stroke-opacity:.42;stroke-width:1;vector-effect:non-scaling-stroke;stroke-linejoin:round}',
    '.pc-st.pc-lit{fill:var(--k1)}.pc-st.pc-in{fill:var(--k6)}.pc-st.pc-no{fill:#B9B4AA}.pc-st.pc-ok{fill:var(--ok)}.pc-st.pc-hot{fill:var(--k7)}',
    '.pc-lab{fill:#14161A;stroke:#FFFDF8;stroke-opacity:.94;paint-order:stroke;stroke-linejoin:round;font-family:var(--display);font-weight:900;letter-spacing:-.02em;text-anchor:middle;pointer-events:none}',
    '.pc-cur{fill:none;stroke:var(--gi);stroke-width:4;vector-effect:non-scaling-stroke;pointer-events:none}',
    /* L4: what families do */
    '.pc-does{position:absolute;left:0;top:0;z-index:2;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;box-sizing:border-box}',
    '.pc-do{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;min-width:0;min-height:0;margin:0;padding:10px 10px 12px;border:0;border-radius:24px;background:var(--k1);color:#14161A;box-shadow:0 6px 0 var(--edge);font:700 16px/1.2 var(--body);text-align:center;cursor:pointer;overflow:hidden}',
    '.pc-do:nth-child(2){background:var(--k2)}.pc-do:nth-child(3){background:var(--k3)}.pc-do:nth-child(4){background:var(--k7)}',
    '.pc-do .pc-disc{flex:0 1 auto;width:var(--dw,104px);height:var(--dw,104px);padding:calc(var(--dw,104px)*.12)}.pc-do span{display:block;min-width:0}',
    '.pc-do em{position:absolute;left:10px;top:9px;font:900 17px/1 var(--display)}',
    '.pc-does.judged{display:flex;justify-content:center}.pc-does.judged .pc-do{display:none;flex:0 1 calc(50% - 6px)}.pc-does.judged .pc-do.pc-win,.pc-does.judged .pc-do.pc-no{display:flex}',
    '.pc-do.pc-win{background:var(--ok)}.pc-do.pc-no{background:#CFCABF;color:#14161A}.pc-do.pc-no .pc-disc{opacity:.55}',
    /* L5: this month's days */
    '.pc-tray{position:absolute;left:0;right:0;bottom:0;z-index:3;display:flex;flex-wrap:wrap;justify-content:center;align-content:flex-start;gap:6px;box-sizing:border-box;padding:0 8px 10px}',
    '.pc-chip{display:flex;flex-direction:column;align-items:center;gap:4px;box-sizing:border-box;width:84px;height:88px;margin:0;padding:5px 0 2px;border:0;border-radius:18px;background:var(--soft);color:var(--gi);font:700 13px/1.08 var(--body);letter-spacing:-.02em;cursor:pointer;overflow:hidden}',
    '[data-mode="night"] .pc-chip{background:rgba(255,255,255,.11)}[data-mode="night"] .pc-chip[aria-pressed="true"]{background:var(--block)}',
    '.pc-chip .pc-disc{flex:none;width:46px;height:46px;padding:6px}.pc-chip[aria-pressed="true"]{background:var(--block);color:var(--text);box-shadow:0 4px 0 var(--edge)}.pc-chip[aria-pressed="true"] .pc-disc{background:var(--ok)}',
    '.pc-chip.more .pc-disc{display:grid;place-items:center;background:var(--gi);color:var(--g);font:900 20px/1 var(--display)}',
    '.pc-tip{position:absolute;left:50%;bottom:14px;z-index:5;transform:translateX(-50%);box-sizing:border-box;width:max-content;max-width:calc(100% - 28px);margin:0;padding:11px 18px;border-radius:18px;background:var(--block);color:var(--text);box-shadow:0 4px 0 var(--edge);font:700 16px/1.25 var(--body);text-align:center;pointer-events:none}.pc-tip[hidden]{display:none}.gx-held .pc-tip{display:none}',
    '.pc-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
    /* a wide screen: the question on the left, the year has the rest, and the sheet comes up under the question */
    '.pc.wide .pc-ask{right:auto;width:var(--aw,360px);align-items:flex-start;text-align:left;gap:11px;padding:12px 10px 20px 26px}',
    '.pc.wide .pc-row,.pc.wide .pc-names{justify-content:flex-start}.pc.wide .pc-row{flex-wrap:wrap}',
    '.pc.wide .pc-kick{font-size:19px}.pc.wide .pc-q{font-size:clamp(38px,3.9vw,62px)}.pc.wide .pc-q.long{font-size:clamp(30px,3vw,44px)}.pc.wide .pc-clue{font-size:18.5px}.pc.wide .pc-scr{font-size:24px}.pc.wide .pc-names li{font-size:18px}.pc.wide .pc-names .pc-disc{width:40px;height:40px;padding:5px}',
    '.pc.wide .pc-pal{width:112px;height:112px}.pc.wide .pc-do{font-size:19px}.pc.wide .pc-does{gap:16px}',
    '.pc.wide .pc-tray{right:auto;width:var(--aw,360px);bottom:auto;justify-content:flex-start;padding:0 0 0 24px;gap:8px}',
    '.pc.wide .pc-tip{left:26px;bottom:24px;transform:none;max-width:calc(var(--aw) - 20px);text-align:left}',
    '.pc.low .pc-chip{width:84px;height:78px;padding:3px 0 1px;gap:2px}.pc.low .pc-chip .pc-disc{width:38px;height:38px;padding:5px}.pc.low .pc-done{min-width:0;min-height:44px;padding:4px 12px;font-size:16px;border-radius:15px}.pc.low[data-mode="mera"] .pc-row{flex-wrap:nowrap}.pc.low[data-mode="mera"] .pc-q{font-size:24px}.pc.low[data-mode="mera"] .pc-tip{display:none}',
    '.pc.low .pc-ask{gap:4px;padding-top:2px}.pc.low .pc-q{font-size:30px}.pc.low .pc-q.long{font-size:22px}.pc.low .pc-kick{font-size:15px}.pc.low .pc-clue{font-size:14.5px;line-height:1.25}.pc.low .pc-scr{font-size:16px}.pc.low .pc-pal{display:none}.pc.low .pc-do{font-size:14.5px;gap:4px;padding:5px 8px}.pc.low .pc-names li{font-size:14px;padding:2px 10px 2px 2px}.pc.low .pc-names .pc-disc{width:26px;height:26px;padding:3px}',
    '.pc-side>.gx-sheet{justify-content:flex-start;padding-left:calc(50vw - 50vw + 18px)}.pc-side>.gx-sheet .gx-card{width:var(--pc-aw,380px)}',
    '@media (max-height:480px){.pc-side>.gx-sheet .gx-card{max-height:calc(100vh - 58px);margin-bottom:6px;padding:12px 14px;border-radius:22px}.pc-side .gx-card .gm-ans{font-size:21px}.pc-side .gx-card .gm-teach{margin-top:4px;font-size:14.5px;line-height:1.3}.pc-side .gx-card .gm-src{margin-top:4px;font-size:13px;line-height:1.25}.pc-side .gx-card .gm-aage{position:sticky;bottom:0;min-height:46px;margin-top:8px;font-size:19px;border-radius:16px}}',
    '@keyframes pc-walk{50%{transform:translateY(-7%) rotate(3deg)}}@keyframes pc-joy{35%{transform:translateY(-16%) rotate(-5deg)}}@keyframes pc-tilt{40%{transform:rotate(-10deg)}}@keyframes pc-pop{from{transform:scale(.3);opacity:0}to{transform:none;opacity:1}}',
    '.pc.still *{animation:none!important;transition:none!important}',
    '@media (prefers-reduced-motion:reduce){.pc *{animation:none!important;transition:none!important}}'
  ].join('\n');
  /* THE EMBLEMS. One small flat drawing for every festival, all the same size on the same cream disc, none
     brighter than another: a thing people make, eat, light, ring or throw that day, taken from the festival's own
     entry in data-utsav.js. Never a deity, never a person. */
  var INK = '#14161A', CREAM = '#FFF6E2';
  function P(d, f, x) { return '<path d="' + d + '" fill="' + (f || 'none') + '"' + (x || '') + '/>'; }
  function C(x, y, r, f, m) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (f || 'none') + '"' + (m || '') + '/>'; }
  function R(x, y, w, h, r, f, m) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + f + '"' + (m || '') + '/>'; }
  function L(d, c, w, m) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (m || '') + '/>'; }
  function T(s, t) { return '<g transform="' + t + '">' + s + '</g>'; }
  function turn(n, f) { var s = ''; for (var i = 0; i < n; i++) s += f(360 / n * i, i); return s; }
  var RED = '#D93A2B', MAR = '#9C1F2E', ORA = '#FF7A1F', YEL = '#FFC21A', GRN = '#2E9B57', LEAF = '#6DB33F', TEA = '#12A594', BLU = '#3E63DD', SKY = '#6CC4F5', PNK = '#F4568F', PUR = '#8A4FD0', BRN = '#8A4A24', CLAY = '#C8642F', GLD = '#EDA80C', WHT = '#FFFFFF', STL = '#B9C2CE';
  function flame(x, y, k) { return T(P('M0-14C2-7 9-3 9 5A9 9 0 01-9 5C-9 1-6-1-5-5-3-3-2-2-1 0 1-4 1-9 0-14z', ORA) + P('M0-2C1 1 4 3 4 7A4 4 0 01-4 7C-4 4-1 2 0-2z', YEL), 'translate(' + x + ' ' + y + ') scale(' + (k || 1) + ')'); }
  function leaf(x, y, a, k, c) { return T(P('M0 0C7-6 7-16 0-24C-7-16-7-6 0 0z', c || GRN), 'translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + (k || 1) + ')'); }
  var ART = {
    'lohri': L('M14 53l36-9M14 44l36 9', BRN, 7) + flame(32, 29, 1.55) + C(10, 27, 3.5, WHT, ' stroke="#D9B45B" stroke-width="2"') + C(54, 24, 3.5, WHT, ' stroke="#D9B45B" stroke-width="2"') + C(47, 10, 3.5, WHT, ' stroke="#D9B45B" stroke-width="2"') + C(16, 11, 3.5, WHT, ' stroke="#D9B45B" stroke-width="2"'),
    'makar-sankranti': P('M34 4l19 20-19 21-19-21z', PNK) + P('M34 4v41L15 24z', BLU) + L('M34 4v41M15 24h38', INK, 1.8) + L('M34 45c-8 4 6 8-4 15', INK, 2) + P('M27 49l7 3-7 4zM41 49l-7 3 7 4z', YEL),
    'pongal': P('M21 30h22c9 3 14 8 14 15 0 9-11 15-25 15S7 54 7 45c0-7 5-12 14-15z', CLAY) + L('M11 45c12 6 30 6 42 0', YEL, 3.6, ' stroke-dasharray=".1 6.600"') + R(17, 25, 30, 7, 3.5, BRN) + P('M18 26c-7-6 0-13 6-10 2-9 15-9 17-1 6-3 12 4 6 11v14c0 4-6 4-6 0v-9H25v5c0 5-7 5-7 0z', WHT, ' stroke="#E2C58A" stroke-width="2"') + L('M27 9c-3-3 2-5 0-8M38 9c-3-3 2-5 0-8', STL, 2.4),
    'prakash-purab-gobind-singh': P('M18 34c-3-11 9-14 14-24 5 10 17 13 14 24z', GLD) + L('M32 11V4', GLD, 3) + R(12, 33, 40, 22, 2, '#F3C9A2') + P('M26 55V45a6 6 0 0112 0v10z', BRN) + L('M10 36c10 8 34 8 44 0', RED, 2) + C(16, 40, 2.8, YEL) + C(24, 42.5, 2.8, PNK) + C(32, 43, 2.8, YEL) + C(40, 42.5, 2.8, PNK) + C(48, 40, 2.8, YEL) + R(8, 54, 48, 5, 2, BRN),
    'losar': L('M22 17c-4-4 4-7 0-12M32 15c-4-4 4-7 0-12M42 17c-4-4 4-7 0-12', STL, 3) + C(20, 30, 8, WHT, ' stroke="#D9B98A" stroke-width="2"') + C(44, 30, 8, WHT, ' stroke="#D9B98A" stroke-width="2"') + C(32, 27, 9, WHT, ' stroke="#D9B98A" stroke-width="2"') + L('M32 20v6M28 22l3 4M36 22l-3 4', '#D9B98A', 1.8) + P('M7 33h50c0 14-10 24-25 24S7 47 7 33z', TEA) + L('M11 41c12 6 30 6 42 0', YEL, 3.4),
    'maha-shivaratri': leaf(32, 40, 0, 1.4, GRN) + leaf(31, 41, -72, 1.15, LEAF) + leaf(33, 41, 72, 1.15, LEAF) + L('M32 40V10M31 41L10 34M33 41l21-7M32 40c0 8-1 13-4 19', '#1C5F35', 2.4),
    'holi': P('M4 53c3-18 9-25 14-25s11 7 14 25z', PNK) + P('M32 53c3-18 9-25 14-25s11 7 14 25z', BLU) + P('M17 57c4-21 10-29 15-29s11 8 15 29z', YEL) + C(17, 16, 4.5, PNK) + C(32, 10, 5.5, GRN) + C(47, 16, 4.5, ORA) + C(24, 21, 2.5, BLU) + C(41, 22, 2.5, PUR) + C(9, 24, 2.5, GRN) + C(56, 24, 2.5, PNK),
    'hola-mohalla': P('M20 58c-3-16 0-28 8-36l-1-13 9 8c10 1 17 9 21 21l-7 8-12-5c-3 4-1 9 1 17z', BRN) + P('M27 9l1 13C20 30 17 42 20 58h-9C8 40 13 22 27 9z', INK) + C(39, 27, 2.6, WHT) + L('M52 38l-9-10M38 41l5-13M43 28l-13-4', GLD, 2.6),
    'chapchar-kut': L('M20 6v52M44 6v52', GRN, 7) + L('M6 21h52M6 43h52', LEAF, 7) + L('M17 14h6M17 32h6M17 52h6M41 14h6M41 32h6M41 52h6M12 18v6M32 18v6M52 18v6M12 40v6M32 40v6M52 40v6', '#1C5F35', 2.2),
    'ugadi-gudi-padwa': L('M32 12v48', BRN, 4.5) + P('M18 20h28v25c-5 5-8-2-14 3-6-5-9 2-14-3z', PNK) + P('M18 20h28v7H18z', GLD) + P('M18 36h28v4H18z', YEL) + P('M25 5h14l4 15H21z', CLAY) + L('M22 16h20', '#E9A06F', 2.4) + leaf(20, 26, 200, .55, GRN) + leaf(44, 26, 160, .55, GRN),
    'navroz': P('M7 30c9-16 27-15 36 0-9 15-27 16-36 0z', ORA) + P('M41 30l15-12c-3 8-3 16 0 24z', RED) + C(17, 27, 2.6, INK) + L('M26 21c4 6 4 12 0 18M33 24c2 4 2 8 0 12', YEL, 2.8) + C(20, 53, 5.5, GLD) + C(33, 54, 5.5, GLD) + C(46, 53, 5.5, GLD),
    'mahavir-jayanti': P('M25 24c-10-4-17 4-15 14 2 9 9 13 15 10 6 3 13-1 15-10 2-10-5-18-15-14z', RED) + L('M25 24c0-5 1-8 4-11', BRN, 3) + leaf(30, 17, 60, .6, GRN) + C(43, 27, 5, PUR) + C(52, 28, 5, PUR) + C(47, 36, 5, PUR) + C(56, 37, 4.5, PUR) + C(51, 44, 5, PUR) + L('M48 23c0-4 2-7 5-9', GRN, 2.6) + P('M4 48h56c-3 8-12 11-28 11S7 56 4 48z', GRN),
    'baisakhi': L('M32 60V26M26 60C25 46 20 38 13 31M38 60c1-14 6-22 13-29', '#B07A12', 3) + [[32, 9, 0], [13, 15, -28], [51, 15, 28]].map(function (g) { return T(P('M0-6c4 4 4 9 0 12-4-3-4-8 0-12z', GLD) + [0, 7, 14].map(function (y) { return P('M-1 ' + (y + 6) + 'c-7-1-9-5-8-10 5 0 8 4 8 10zM1 ' + (y + 6) + 'c7-1 9-5 8-10-5 0-8 4-8 10z', GLD); }).join(''), 'translate(' + g[0] + ' ' + g[1] + ') rotate(' + g[2] + ')'); }).join('') + L('M24 49h16', RED, 4.5),
    'bihu': P('M12 22c12-8 28-8 40 0v24c-12 8-28 8-40 0z', RED) + L('M18 19l7 30 7-32 7 32 7-30', YEL, 2.4) + '<ellipse cx="12" cy="34" rx="6" ry="13" fill="#F6E3BC"/><ellipse cx="52" cy="34" rx="6" ry="13" fill="#F6E3BC"/><ellipse cx="12" cy="34" rx="2.6" ry="6" fill="' + INK + '"/><ellipse cx="52" cy="34" rx="2.6" ry="6" fill="' + INK + '"/>' + L('M12 21C16 6 48 6 52 21', BRN, 2.6),
    'vishu': L('M32 4v44M32 12l-10 6M32 12l11 6M32 26l-9 5M32 26l10 5', LEAF, 2.6) + leaf(27, 14, -100, .62, GRN) + leaf(37, 14, 100, .62, GRN) + [[21, 20, 6.5], [43, 20, 6.5], [32, 22, 6.5], [23, 33, 6], [42, 33, 6], [32, 36, 6], [27, 45, 5], [38, 45, 5], [32, 54, 4.5]].map(function (c) { return C(c[0], c[1], c[2], YEL) + C(c[0], c[1], c[2] * .38, ORA); }).join(''),
    'puthandu': P('M22 18c14-9 31 2 31 21 0 13-14 21-27 16C10 49 7 28 22 18z', YEL) + P('M40 18c9 4 13 12 13 21 0 9-7 16-15 17 8-11 9-26 2-38z', ORA) + L('M24 18c0-5 1-8 4-11', BRN, 3.4) + leaf(28, 11, 78, 1.05, GRN) + P('M8 52c4-1 7 1 8 5-4 1-7-1-8-5z', GRN),
    'poila-boishakh': R(13, 8, 40, 48, 4, RED) + R(13, 8, 9, 48, 4, MAR) + R(28, 17, 19, 12, 2, CREAM) + L('M32 21h11M32 25h7', BRN, 1.8) + L('M10 42h46', WHT, 3) + C(37, 42, 4, WHT) + P('M35 44l-4 9M39 44l4 9', 'none', ' stroke="#fff" stroke-width="2.4" stroke-linecap="round"'),
    'ram-navami': P('M17 14h30l-4 42a3 3 0 01-3 3H24a3 3 0 01-3-3z', '#DCEBF5', ' stroke="#8FB5CC" stroke-width="2.4"') + P('M19.500 28h25l-2.600 28h-19.800z', '#E08A2B') + C(27, 25, 3.4, GRN) + C(35, 26, 3.4, GRN) + L('M38 27L48 4', LEAF, 3.4) + P('M44 12l14-4-5 12z', YEL),
    'buddha-purnima': C(32, 27, 22, YEL) + C(25, 21, 3.5, '#F1AE0A') + C(39, 32, 5, '#F1AE0A') + C(28, 35, 2.6, '#F1AE0A') + [12, 32, 52].map(function (x) { return P('M' + (x - 8) + ' 52h16c-1 5-4 7-8 7s-7-2-8-7z', CLAY) + flame(x, 46, .5); }).join(''),
    'thrissur-pooram': L('M32 28v32', GLD, 3.6) + P('M5 32C6 15 17 8 32 8s26 7 27 24z', PNK) + P('M20 32C21 17 26 8 32 8s11 9 12 24z', YEL) + P('M5 32c4 6 9 6 13 0 5 6 10 6 14 0 4 6 9 6 14 0 4 6 9 6 13 0z', GRN) + C(32, 6, 3.4, GLD) + L('M10 38v5M18 38v7M46 38v7M54 38v5', GLD, 2.6),
    'ratha-yatra': P('M14 25L32 5l18 20z', RED) + P('M26 11l6-6 6 6 3 14H23z', YEL) + L('M32 5V1', RED, 2.4) + R(17, 25, 30, 18, 1, GRN) + P('M27 43V35a5 5 0 0110 0v8z', INK) + R(12, 41, 40, 5, 2, YEL) + [20, 44].map(function (x) { return C(x, 51, 8.5, BRN) + C(x, 51, 5.4, YEL) + L('M' + (x - 6) + ' 51h12M' + x + ' 45v12', BRN, 1.8) + C(x, 51, 2, BRN); }).join('') + L('M52 43c4 0 5 3 9 2', INK, 2.4),
    'teej': L('M4 10c18 4 38 4 56-2', BRN, 6) + leaf(12, 10, 200, .7, GRN) + leaf(33, 11, 165, .62, LEAF) + leaf(54, 8, 160, .7, GRN) + L('M21 12v34M44 11v35', INK, 2.2) + C(21, 22, 3.6, ORA) + C(44, 22, 3.6, ORA) + C(21, 32, 3.6, YEL) + C(44, 32, 3.6, YEL) + R(13, 45, 39, 7, 3, PNK),
    'raksha-bandhan': L('M3 38c9-9 12-3 18-6M61 38c-9-9-12-3-18-6', RED, 4) + turn(8, function (a) { return T('<ellipse cx="0" cy="-13" rx="5.6" ry="7.500" fill="' + PNK + '"/>', 'translate(32 32) rotate(' + a + ')'); }) + C(32, 32, 11, YEL) + C(32, 32, 6, TEA) + C(32, 32, 2.4, WHT),
    'janmashtami': L('M8 3l17 22M56 3L39 25M32 3v20', BRN, 3) + P('M17 31h30c7 12 0 27-15 27S10 43 17 31z', BLU) + C(22, 45, 2.6, WHT) + C(32, 48, 2.6, WHT) + C(42, 45, 2.6, WHT) + R(15, 25, 34, 8, 4, '#2B47A8') + P('M18 27c0-7 6-9 10-7 4-4 13-2 13 2 5-1 7 3 5 6v9c0 4-6 4-6 0v-6H24v3c0 4-6 4-6 0z', '#FFE889', ' stroke="#D9B45B" stroke-width="1.6"'),
    'ganesh-chaturthi': P('M32 6c3 12 21 17 21 34 0 10-9 14-21 14s-21-4-21-14C11 23 29 18 32 6z', '#F7D488') + L('M32 12v40M31 16C22 24 19 36 22 51M33 16c9 8 12 20 9 35M28 20C16 28 13 34 14 46M36 20c12 8 15 14 14 26', '#C99334', 2) + P('M6 52c14-4 38-4 52 0-6 6-15 8-26 8S12 58 6 52z', GRN),
    'onam': C(32, 32, 27, GRN) + turn(16, function (a) { return T(C(0, -21.500, 5, ORA), 'translate(32 32) rotate(' + a + ')'); }) + C(32, 32, 18.500, YEL) + turn(12, function (a) { return T(C(0, -14, 4.2, PNK), 'translate(32 32) rotate(' + a + ')'); }) + C(32, 32, 11, WHT) + turn(8, function (a) { return T(C(0, -6.500, 3.4, PUR), 'translate(32 32) rotate(' + a + ')'); }) + C(32, 32, 4, YEL),
    'paryushana': P('M31 5c-4 5-8 18-9 27L10 45l10 12 11-10z', '#C98452') + P('M33 5c4 5 8 18 9 27l12 13-10 12-11-10z', '#B36F40') + P('M12 43l11 11-6 6L5 48z', WHT, ' stroke="#D9B98A" stroke-width="2"') + P('M52 43L41 54l6 6 12-12z', WHT, ' stroke="#D9B98A" stroke-width="2"'),
    'nuakhai': P('M12 38c1-14 11-20 20-20s19 6 20 20z', WHT, ' stroke="#D9B98A" stroke-width="2"') + L('M24 28l2 3M33 24l-1 4M40 30l-3 2M30 33l3 1M19 35l3-1M44 35l2 1', '#D9B98A', 2.2) + P('M5 37h54c-2 14-12 21-27 21S7 51 5 37z', GRN) + L('M32 38v19M32 57C24 52 18 46 15 39M32 57c8-5 14-11 17-18', '#1C5F35', 1.8) + L('M36 17c4-8 10-11 19-11', LEAF, 2.4) + [[42, 11], [48, 8], [54, 9], [46, 14], [52, 13]].map(function (c) { return '<ellipse cx="' + c[0] + '" cy="' + c[1] + '" rx="3.400" ry="2" fill="' + GLD + '"/>'; }).join(''),
    'navratri': L('M12 52L50 12', RED, 7.500) + L('M52 52L14 12', TEA, 7.500) + L('M17 47l3-3M27 36l3-3M37 26l3-3M46 17l2-2', YEL, 7.500, ' stroke-linecap="butt"') + L('M47 47l-3-3M37 36l-3-3M26 25l-3-3M18 17l-2-2', PNK, 7.500, ' stroke-linecap="butt"') + C(12, 57, 4, GLD) + C(52, 57, 4, GLD) + C(51, 9, 3, GLD) + C(13, 9, 3, GLD),
    'durga-puja': P('M6 30C10 14 22 14 32 4c10 10 22 10 26 26z', RED) + P('M20 30c1-9 7-11 12-17 5 6 11 8 12 17z', YEL) + R(8, 30, 48, 27, 1, PUR) + P('M21 57V42a11 11 0 0122 0v15z', '#FFE9A8') + P('M21 34c4 9 18 9 22 0l3 5c-6 9-22 9-28 0z', ORA) + R(9, 31, 6, 26, 1, PNK) + R(49, 31, 6, 26, 1, PNK) + L('M8 30h48', GLD, 4, ' stroke-dasharray="1 5.700"') + C(32, 4, 2.8, GLD),
    'vijayadashami': R(8, 45, 48, 11, 3, BLU) + R(12, 47.500, 40, 6, 1, WHT) + R(8, 45, 9, 11, 3, BLU) + R(12, 33, 42, 11, 3, RED) + R(18, 35.500, 32, 6, 1, WHT) + R(45, 33, 9, 11, 3, RED) + R(10, 21, 40, 11, 3, GRN) + R(14, 23.500, 32, 6, 1, WHT) + R(10, 21, 8, 11, 3, GRN) + turn(9, function (a) { return T(C(0, -6.500, 4, ORA), 'translate(30 13) rotate(' + a + ')'); }) + C(30, 13, 5, YEL),
    'diwali': flame(32, 20, 1.35) + P('M5 34c14 7 40 7 54 0-1 15-12 24-27 24S6 49 5 34z', CLAY) + P('M5 34c14 7 40 7 54 0-6-5-48-5-54 0z', '#8E3E17') + L('M12 46c12 6 28 6 40 0', YEL, 3.6, ' stroke-dasharray=".1 6.600"'),
    'karva-chauth': C(38, 25, 17, YEL) + C(33, 20, 2.8, '#F1AE0A') + C(43, 30, 3.6, '#F1AE0A') + C(29, 35, 20, 'rgba(255,255,255,.55)', ' stroke="' + BRN + '" stroke-width="5"') + L('M19 22v26M24.500 18v34M30 17v36M35.500 18v34M41 23v24M12 30h34M12 35.500h34M12 41h34', BRN, 1.3),
    'chhath': T(turn(9, function (a, i) { return i < 9 ? T(R(-2, -29, 4, 8, 2, ORA), 'rotate(' + (-80 + i * 20) + ')') : ''; }) + P('M-17 0a17 17 0 0134 0z', ORA) + P('M-11 0a11 11 0 0122 0z', YEL), 'translate(32 37)') + P('M3 39c5-5 9-5 14.500 0 5 5 9.500 5 14.500 0 5-5 9.500-5 14.500 0 5 5 9.500 5 14.500 0v8c0 7-7 12-14 12H17c-7 0-14-5-14-12z', BLU) + L('M10 50c4-3 8-3 11 0s7 3 11 0 8-3 11 0 7 3 11 0', SKY, 2.8),
    'wangala': [[-52, 1], [-26, 0], [0, 1], [26, 0], [52, 1]].map(function (f) { return T('<ellipse cx="0" cy="-25" rx="6.200" ry="16" fill="' + (f[1] ? ORA : TEA) + '"/>' + '<ellipse cx="0" cy="-36" rx="4.200" ry="5.500" fill="' + INK + '"/>' + L('M0-10V-38', WHT, 1.6), 'translate(32 48) rotate(' + f[0] + ')'); }).join('') + P('M10 45c12-7 32-7 44 0v11c-12-6-32-6-44 0z', RED) + L('M14 48.500c11-5 25-5 36 0', YEL, 3.6, ' stroke-dasharray=".1 6"'),
    'guru-nanak-gurpurab': C(32, 33, 27, STL) + C(32, 33, 22.500, '#DDE3EA') + C(24, 38, 11.500, '#E3A04F') + C(21, 35, 1.8, BRN) + C(27, 41, 2, BRN) + C(22, 43, 1.5, BRN) + C(42, 24, 8, GLD, ' stroke="' + STL + '" stroke-width="2.500"') + C(25, 19, 7, LEAF, ' stroke="' + STL + '" stroke-width="2.500"') + C(44, 42, 7, WHT, ' stroke="' + STL + '" stroke-width="2.500"'),
    'christmas-india': turn(5, function (a) { return T(P('M0-29L7-9.700 0 0z', RED) + P('M0-29L-7-9.700 0 0z', YEL), 'translate(32 31) rotate(' + a + ')'); }) + C(32, 31, 4.500, WHT) + L('M32 1V4M22 54l-2 8M42 54l2 8', PNK, 3) + L('M32 48v13', GRN, 3),
    'eid-ul-fitr': P('M40 3a13 13 0 100 23A15 15 0 0140 3z', GLD) + P('M11 34c1-7 11-9 21-9s20 2 21 9z', '#FFF1C4', ' stroke="#E2C58A" stroke-width="2"') + L('M17 32c3-4 6 1 9-2s6 1 9-2 7 2 11 1M22 28c3-2 6 1 9-1s6 0 9 0', '#D99A2B', 2) + P('M6 34h52c-1 14-11 24-26 24S7 48 6 34z', PUR) + L('M11 43c12 6 30 6 42 0', WHT, 3, ' stroke-dasharray=".1 6"')
  };
  /* a family's own days, for My year */
  var OWN = [
    { id: 'own-birthday', name: 'A birthday', art: R(12, 32, 40, 24, 5, PNK) + P('M12 37c4 6 8 6 10 0 3 6 7 6 10 0 3 6 7 6 10 0 2 6 6 6 10 0v-2c0-3-2-4-5-4H17c-3 0-5 1-5 4z', WHT) + L('M22 31V22M32 31V20M42 31V22', TEA, 4) + flame(22, 16, .42) + flame(32, 14, .42) + flame(42, 16, .42) },
    { id: 'own-wedding', name: 'A wedding', art: turn(14, function (a, i) { return T(C(0, -20, 5.4, i % 2 ? YEL : ORA), 'translate(32 28) rotate(' + a + ')'); }) + turn(6, function (a) { return T(C(0, -5, 4, RED), 'translate(32 52) rotate(' + a + ')'); }) + C(32, 52, 3.4, YEL) },
    { id: 'own-journey', name: 'A journey', art: L('M24 18v-6a4 4 0 014-4h8a4 4 0 014 4v6', BRN, 4) + R(8, 18, 48, 36, 7, TEA) + L('M20 18v36M44 18v36', '#0C6F64', 4) + R(27, 31, 10, 9, 2, YEL) }
  ];
  function emblem(id, cls) {
    var a = ART[id]; if (!a) for (var i = 0; i < OWN.length; i++) if (OWN[i].id === id) a = OWN[i].art;
    return '<svg class="' + (cls || 'pc-em') + '" viewBox="0 0 64 64" aria-hidden="true">' + (a || '') + '</svg>';
  }
  /* WHAT MANY FAMILIES DO: a line of the festival's own entry, word for word (tools/check-panchang.js `verbatim`
     looks each one up in data-utsav.js) — never written here. */
  var DOES = {
    'lohri': 'throw popcorn and sesame sweets into the flames',
    'makar-sankranti': 'people fly kites all day',
    'pongal': 'Rice and milk are boiled in a pot until they bubble right over the edge',
    'prakash-purab-gobind-singh': 'Gurdwaras are lit up, people sing all day',
    'losar': 'everyone eats a noodle soup with surprises hidden in the dumplings',
    'maha-shivaratri': 'bel leaves are offered',
    'holi': 'throw colour at everyone else',
    'hola-mohalla': 'watch riders on horses do things that look impossible',
    'chapchar-kut': 'a dance done between long bamboo poles that clap together',
    'ugadi-gudi-padwa': 'a bright cloth on a pole with a copper pot on top',
    'navroz': 'a special table is laid out with things that mean good luck',
    'mahavir-jayanti': 'nobody eats anything that had to be harmed',
    'baisakhi': 'the wheat is in, and bhangra and giddha are danced in the fields',
    'bihu': 'the big dance, with a drum and a buffalo-horn pipe',
    'vishu': 'a grown-up leads you to a table with your eyes shut, and then you open them',
    'puthandu': 'raw mango, neem flower, jaggery and chilli in one dish',
    'poila-boishakh': 'Shops open a brand-new account book',
    'ram-navami': 'people drink a sweet cardamom drink made specially for it',
    'buddha-purnima': 'Temples are lit with lamps, people give food away',
    'thrissur-pooram': 'swap enormous silk parasols above their heads',
    'ratha-yatra': 'pulled along the road by the crowd, on long ropes, by hand',
    'teej': 'swings are hung from the trees',
    'raksha-bandhan': 'ties a thread on her brother\u2019s wrist',
    'janmashtami': 'on this day there is butter everywhere',
    'ganesh-chaturthi': 'He is woken, fed modaks, sung to, and then carried in a procession to the water',
    'onam': 'flower carpets at every door and a feast eaten off a banana leaf',
    'paryushana': 'everyone goes to everyone they know and asks to be forgiven',
    'nuakhai': 'The first rice of the new crop is cooked, offered, and then eaten by the family together',
    'navratri': 'everyone dances in circles until very late',
    'durga-puja': 'People build enormous decorated rooms called pandals',
    'vijayadashami': 'put your books, your instrument or your tools out to be blessed',
    'diwali': 'puts little lamps outside on the darkest night of the month',
    'karva-chauth': 'look at the moon through a sieve',
    'chhath': 'stand in the river at sunset and again at sunrise and hold up offerings to the sun',
    'wangala': 'Rows of dancers move together with long drums slung across them',
    'guru-nanak-gurpurab': 'there is singing from before it gets light, and everybody eats together for free',
    'christmas-india': 'paper stars are hung outside every house',
    'eid-ul-fitr': 'there is a sweet milky vermicelli dish that only turns up on this day'
  };
  /* WHO ELSE DOES IT TOO. A line is never offered as a wrong answer for a festival whose families might well say
     "but we do that". The sieve on the side of caution: anything near enough is left out. */
  var ALSO = {
    'lohri': ['makar-sankranti', 'bihu', 'holi'], 'makar-sankranti': ['pongal', 'lohri', 'raksha-bandhan'], 'pongal': ['makar-sankranti', 'onam', 'nuakhai', 'chhath'],
    'prakash-purab-gobind-singh': ['guru-nanak-gurpurab', 'baisakhi', 'hola-mohalla', 'diwali'], 'guru-nanak-gurpurab': ['prakash-purab-gobind-singh', 'baisakhi', 'hola-mohalla', 'diwali', 'christmas-india'],
    'maha-shivaratri': ['teej', 'ganesh-chaturthi'], 'holi': ['hola-mohalla'], 'hola-mohalla': ['prakash-purab-gobind-singh', 'guru-nanak-gurpurab', 'baisakhi'],
    'ugadi-gudi-padwa': ['puthandu', 'vishu'], 'navroz': ['vishu', 'puthandu', 'ugadi-gudi-padwa', 'losar', 'poila-boishakh'],
    'mahavir-jayanti': ['paryushana', 'buddha-purnima', 'ram-navami', 'navratri'], 'baisakhi': ['lohri', 'bihu'], 'bihu': ['wangala', 'baisakhi'],
    'vishu': ['puthandu', 'navroz', 'ugadi-gudi-padwa'], 'puthandu': ['ugadi-gudi-padwa', 'vishu'], 'poila-boishakh': ['diwali', 'puthandu', 'ugadi-gudi-padwa', 'vishu'],
    'ram-navami': ['ugadi-gudi-padwa', 'maha-shivaratri'], 'buddha-purnima': ['diwali', 'mahavir-jayanti', 'paryushana', 'prakash-purab-gobind-singh', 'guru-nanak-gurpurab', 'karva-chauth', 'christmas-india', 'eid-ul-fitr'],
    'teej': ['onam', 'janmashtami', 'raksha-bandhan'], 'raksha-bandhan': ['karva-chauth'], 'janmashtami': ['holi'],
    'ganesh-chaturthi': ['durga-puja', 'ratha-yatra', 'mahavir-jayanti'], 'onam': ['vishu', 'puthandu', 'pongal', 'diwali', 'ugadi-gudi-padwa'],
    'paryushana': ['nuakhai', 'mahavir-jayanti', 'eid-ul-fitr'], 'nuakhai': ['pongal', 'bihu', 'wangala', 'onam', 'lohri', 'makar-sankranti'],
    'navratri': ['durga-puja', 'vijayadashami', 'janmashtami'], 'durga-puja': ['ganesh-chaturthi', 'navratri', 'vijayadashami', 'diwali'],
    'vijayadashami': ['navratri', 'durga-puja', 'poila-boishakh', 'diwali'], 'diwali': ['prakash-purab-gobind-singh', 'guru-nanak-gurpurab', 'buddha-purnima', 'bihu', 'christmas-india', 'mahavir-jayanti'],
    'karva-chauth': ['teej', 'eid-ul-fitr'], 'chhath': ['makar-sankranti', 'pongal'], 'wangala': ['bihu'], 'christmas-india': ['diwali'], 'eid-ul-fitr': ['raksha-bandhan', 'pongal'], 'ratha-yatra': [],
    'losar': [], 'chapchar-kut': [], 'thrissur-pooram': []
  };
  /* the app's own paintings that are truly OF the festival — the bonfire of Dulla Bhatti, the king come home at
     Onam, the garba, the bamboo dance, the hundred drums, the valley gods at Kullu, the bathing of the cows */
  var PLATE = { 'lohri': 'story/sm/fk-dulla-bhatti', 'chapchar-kut': 'story/sm/fk-chapchar-kut', 'wangala': 'story/sm/fk-wangala', 'onam': 'story/sm/fk-mahabali',
    'bihu': 'story/sm/fk-bihu-goru', 'navratri': 'story/sm/fk-garba-lamp', 'vijayadashami': 'story/sm/fk-kullu-dussehra' };
  function injectCSS() {
    if (!D || D.getElementById('pc-css')) return;
    var s = D.createElement('style'); s.id = 'pc-css'; s.textContent = CSS; D.head.appendChild(s);
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function count(s) { return String(s || '').split(/\s+/).filter(function (w) { return /[A-Za-z0-9]/.test(w); }).length; }
  function sentences(s) { return (String(s || '').match(/[^.!?]+[.!?]+["\u201d\u2019]?/g) || []).map(function (x) { return x.trim(); }); }
  function capital(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function listOf(n) { return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]; }
  var WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  function word(n) { return WORDS[n] || String(n); }

  /* the Gregorian months, from the platform rather than typed */
  var MONTHS = (function () {
    var out = [];
    for (var i = 0; i < 12; i++) {
      var d = new Date(2001, i, 15), L, S;
      try { L = d.toLocaleString('en-GB', { month: 'long' }); S = d.toLocaleString('en-GB', { month: 'short' }); } catch (e) { L = S = String(i + 1); }
      out.push({ long: L, short: S.replace(/\.$/, '').slice(0, 4) });
    }
    return out;
  })();
  var NAMES_A_MONTH = new RegExp('\\b(' + MONTHS.map(function (m) { return m.long; }).join('|') + ')\\b');
  function monthIdx(name) {
    for (var i = 0; i < 12; i++) if (MONTHS[i].long.toLowerCase() === String(name).toLowerCase()) return i;
    return -1;
  }
  function windowOf(f) {
    var w = [];
    (f.months || []).forEach(function (m) { var i = monthIdx(m); if (i >= 0 && w.indexOf(i) < 0) w.push(i); });
    return w.sort(function (a, b) { return a - b; });
  }
  function windowText(w) {
    if (w.length === 12) return 'any month of the year';
    var n = w.map(function (i) { return MONTHS[i].long; });
    return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' or ' + n[n.length - 1];
  }
  /* the separate times of the year a window has: April and October are two, October and November one */
  function times(w) {
    var out = [];
    w.forEach(function (m) { var l = out[out.length - 1]; if (l && l[l.length - 1] === m - 1) l.push(m); else out.push([m]); });
    if (out.length > 1 && out[0][0] === 0 && out[out.length - 1].slice(-1)[0] === 11) { out[0] = out.pop().concat(out[0]); }
    return out;
  }

  /* a festival's own script, in its own face — and romanised where the app has no face */
  function langOf(s, f) {
    var c = s.charCodeAt(0), st = f.states || [];
    if (c >= 0x0900 && c <= 0x097F) return st[0] === 'MH' || (st.indexOf('MH') >= 0 && /\u00b7/.test(f.script)) ? 'mr' : 'hi';
    if (c >= 0x0980 && c <= 0x09FF) return st[0] === 'AS' ? 'as' : 'bn';
    if (c >= 0x0A00 && c <= 0x0A7F) return 'pa';
    if (c >= 0x0A80 && c <= 0x0AFF) return 'gu';
    if (c >= 0x0B00 && c <= 0x0B7F) return 'or';
    if (c >= 0x0B80 && c <= 0x0BFF) return 'ta';
    if (c >= 0x0C00 && c <= 0x0C7F) return 'te';
    if (c >= 0x0C80 && c <= 0x0CFF) return 'kn';
    if (c >= 0x0D00 && c <= 0x0D7F) return 'ml';
    if (c >= 0x0600 && c <= 0x06FF) return 'ur';
    return null;   /* Tibetan and anything else the app has no face for: the roman name stands */
  }
  function scriptHTML(f) {
    if (!f.script) return '';
    return String(f.script).split(/\s*\u00b7\s*/).map(function (p) {
      var lang = langOf(p, f); return lang ? '<span lang="' + lang + '">' + esc(p) + '</span>' : '';
    }).filter(Boolean).join(' \u00b7 ');
  }

  /* dates, from the government's lists */
  var DAY = 864e5;
  function utc(iso) { var q = String(iso).split('-').map(Number); return Date.UTC(q[0], q[1] - 1, q[2]); }
  function dayText(t) { var d = new Date(t); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()].long; }
  function dayShort(t) { var d = new Date(t); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()].short; }
  function daysIn(y, m) { return new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); }
  function degOf(t) { var d = new Date(t), m = d.getUTCMonth(); return -105 + 30 * (m + (d.getUTCDate() - 0.5) / daysIn(d.getUTCFullYear(), m)); }
  function dateAt(deg, y) { var u = (((deg + 105) % 360) + 360) % 360 / 30, m = Math.min(11, Math.floor(u)); return Date.UTC(y, m, Math.min(daysIn(y, m), Math.floor((u - m) * daysIn(y, m)) + 1)); }
  function earlierBy(a, b) {   /* how many days earlier in its year b falls than a did in a's */
    var A = new Date(utc(a)), B = new Date(utc(b));
    return Math.round((Date.UTC(B.getUTCFullYear(), A.getUTCMonth(), A.getUTCDate()) - utc(b)) / DAY);
  }
  function moved(by, again) { var n = Math.abs(by); return n + (n === 1 ? ' day ' : ' days ') + (by > 0 ? 'earlier' : 'later') + (again ? ' again' : ''); }

  var MODES = ['kab', 'mausam', 'chaand', 'kyon', 'mera'];
  var MODE_ALIAS = { kab: 'kab', when: 'kab', mausam: 'mausam', season: 'mausam', harvest: 'mausam', chaand: 'chaand', moon: 'chaand',
    kyon: 'kyon', why: 'kyon', mera: 'mera', 'mera saal': 'mera', mine: 'mera', my: 'mera' };
  var TITLE = { kab: ['Kab?', 'when it comes'], mausam: ['Mausam', 'many names'], chaand: ['Chaand', 'turn the moon'], kyon: ['Kyon?', 'what families do'], mera: ['Mera saal', 'my year'] };
  /* the harvests and the new years, by what their own entries say of themselves */
  var HARVEST = /harvest|new year|new-year|year begins|first day of the year|different name in almost every state/i;
  /* the ones whose own entries say they come more than once in a year */
  var TWICE = { bihu: 1, navratri: 1 };
  var TINT = [3, 2, 7, 1, 6, 3, 2, 7, 1, 6, 2, 7];     /* the months' colours: neighbours always differ, and none is the green of an answer */
  var R1 = 196, R0 = 104, RT = 66;                      /* the wheel in its own 400 units: rim, hub, and the elephant's path */
  var I_SAY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9a4.2 4.2 0 010 6M18.6 6.4a8 8 0 010 11.2"/></svg>';
  var ELE = 'art/av/royal_elephant.webp';
  var ELEPHANT = '<div class="pc-ele"><span><img src="' + ELE + '" alt=""><span class="pc-load"></span></span></div>';
  function disc(id) { return '<span class="pc-disc">' + emblem(id) + '</span>'; }
  var SHOWN = {};

  function panchang(host, opts, done) {
    opts = opts || {};
    injectCSS();
    var U = W.IND_UTSAV, stage = W.IND_STAGE.use(host, opts);
    var still = !!(opts.calm || opts.reduced), full = host.classList.contains('gx-body');
    var dead = false, finished = false;
    function finish(res) { if (finished) return; finished = true; teardown(); done(res); }
    var tester = !!opts.tester;
    try { tester = tester || /[?&]tester=1\b/.test(W.location.search) || !!(W.IND_STORE && W.IND_STORE.loadDevice && W.IND_STORE.loadDevice('tester', false) === true); } catch (e) {}

    var level = Math.max(1, Math.min(5, parseInt(opts.level, 10) || 1));
    var scope = opts.scope && (opts.scope.mode || opts.scope.set) ? opts.scope : null;
    var mode = scope && MODE_ALIAS[String(scope.mode || '').toLowerCase()] || MODES[level - 1];
    if (scope && typeof scope.mode === 'number') mode = MODES[Math.max(1, Math.min(5, scope.mode)) - 1];
    var only = scope && scope.set && scope.set.length ? scope.set : null;
    var met = {}; (opts.met || []).forEach(function (c) { met[c] = 1; });
    var again = (opts.again || []).map(String);

    /* every festival the game may show: a window from data, reviewed or in tester mode — or every one, as the
       Utsav pages already show them, once the owner has opened the game (9 Oct 2026) */
    var opened = (W.IND_GAMES || []).some(function (g) { return g && g.id === 'panchang' && g.open && g.open.by === 'owner'; });
    var ALLF = ((U && U.festivals) || []).filter(function (f) { return f && f.id && f.name && windowOf(f).length && (!f.needs_review || tester || opened); });
    var FEST = ALLF.filter(function (f) { return !only || only.indexOf(f.id) >= 0; });
    var BY = {}; ALLF.forEach(function (f) { BY[f.id] = f; });
    function door(id) { return BY[id] ? '#/festival/' + id : '#/utsav'; }
    function months(w) { return w.map(function (i) { return MONTHS[i].long; }); }

    /* one line about a festival, never one that names a month (that is the question) */
    function clueOf(f) { var s = sentences(f.kid)[0] || ''; return NAMES_A_MONTH.test(s) ? '' : s; }
    /* what is said once it is in its place: the entry's own next line if it is short, else what families do */
    function factOf(f, not) {
      var s = sentences(f.kid)[1] || '', l = sentences(f.kid).slice(1).concat(sentences(f.big)).filter(function (x) { var n = count(x); return n > 4 && n < 16 && !NAMES_A_MONTH.test(x) && x.indexOf('"') < 0; });
      if (not) { l = l.filter(function (x) { return x.toLowerCase().indexOf(not) < 0; }); if (s.toLowerCase().indexOf(not) >= 0) s = ''; if (!l.length && (!s || count(s) > 16)) return clueOf(f).toLowerCase().indexOf(not) < 0 ? clueOf(f) : ''; }
      if (s && count(s) <= 16) return s;
      return l[0] || (DOES[f.id] ? capital(DOES[f.id]) + '.' : s || clueOf(f));
    }

    /* ------------------------------------------------------------------ the round
       up to three this child missed last time first, then what they have not placed before */
    function order(pool, prefix, key) {
      key = key || function (f) { return f.id; };
      var back = [];
      again.forEach(function (id) { if (id.indexOf(prefix) !== 0 || back.length > 2) return; pool.forEach(function (f) { if (prefix + key(f) === id && back.indexOf(f) < 0) back.push(f); }); });
      var rest = shuffle(pool.filter(function (f) { return back.indexOf(f) < 0; }));
      rest.sort(function (a, b) { return (met[a.id] || 0) - (met[b.id] || 0); });
      return { back: back, rest: rest };
    }
    function wheelItem(f) {
      var w = windowOf(f), c = clueOf(f);
      return { kind: 'wheel', id: 'when:' + f.id, set: f.id, f: f, win: w, skill: 'panchang.when', load: [f.id], label: f.name, door: door(f.id), clue: c,
        speak: f.name + '. Which month does it come in?', answer: f.name + (w.length > 1 ? ' comes in ' : ' is in ') + windowText(w), teach: factOf(f) };
    }
    function buildKab() {
      var ok = FEST.filter(function (f) { return windowOf(f).length <= 2; }), o = order(ok, 'when:'), N = 9;
      var pick = o.back.slice(), sing = o.rest.filter(function (f) { return windowOf(f).length === 1; }), dbl = o.rest.filter(function (f) { return windowOf(f).length === 2; });
      var have = pick.filter(function (f) { return windowOf(f).length === 1; }).length;
      var s = sing.slice(0, Math.max(0, 5 - have)); s = s.concat(sing.slice(s.length, s.length + Math.max(0, N - pick.length - s.length - dbl.length)));
      var d = dbl.slice(0, Math.max(0, N - pick.length - s.length));
      /* hold the round to the P1 line: the windows' total may be at most 1.6 a card */
      var all = pick.concat(d, s), tot = function (a) { return a.reduce(function (n, f) { return n + windowOf(f).length; }, 0); };
      while (d.length && tot(all) > 1.6 * all.length) { d.pop(); all = pick.concat(d, s); }
      var out = all.map(wheelItem);
      /* the last one comes more than once a year, by its own entry — and wants every one of its times */
      var tw = order(FEST.filter(function (f) { return TWICE[f.id] && times(windowOf(f)).length > 1; }), 'when:');
      var g = tw.back.concat(tw.rest)[0];
      if (g) {
        var it = wheelItem(g), t = times(it.win), n = t.length;
        it.times = t; it.got = [];
        it.kick = 'It comes ' + (n === 2 ? 'twice' : word(n) + ' times') + ' a year. Find ' + (n === 2 ? 'both' : 'all ' + word(n));
        it.speak = g.name + ' comes ' + word(n) + ' times a year. Find ' + (n === 2 ? 'both.' : 'all ' + word(n) + '.');
        it.answer = capital(word(n)) + ' times a year: ' + listOf(t.map(function (x) { return months(x).join(' or '); }));
        out.push(it);
      }
      return out;
    }

    /* L2: the festivals that share a month, and the state each is at home in */
    var MAP = W.IND_MAP && W.IND_MAP.paths && W.IND_MAP.anchors ? W.IND_MAP : null, GEO = (W.IND_GEO && W.IND_GEO.states) || {};
    function stName(c) { return (GEO[c] && GEO[c].name) || c; }
    function groupOf(m) {
      var hv = FEST.filter(function (f) { return HARVEST.test((f.kid || '') + ' ' + (f.big || '')); });
      var fs = hv.filter(function (f) { var w = windowOf(f); return w.length <= 3 && w.indexOf(m) >= 0; });
      if (fs.length < 3) fs = fs.concat(hv.filter(function (f) { var w = windowOf(f); return w.length === 4 && w.indexOf(m) >= 0; }));
      if (fs.length < 2) return null;
      var homes = {}, used = {}, lit = [];
      fs.forEach(function (f) {
        var own = (f.states || []).filter(function (c) { return MAP && MAP.paths[c] && !used[c] && !fs.some(function (g) { return g !== f && (g.states || []).indexOf(c) >= 0; }); });
        var c = /different name in almost every state/i.test(f.big) ? own[0] : (f.states || [])[0];
        if (!c || used[c] || !MAP || !MAP.paths[c]) c = own[0];
        if (c) { homes[f.id] = c; used[c] = 1; lit.push(c); }
      });
      /* three more lit states that keep none of these by their entries: a tap at random is seldom right */
      var free = MAP ? Object.keys(MAP.paths).filter(function (c) { var b = (MAP.bbox || {})[c]; return GEO[c] && b && Math.min(b[2], b[3]) > 60 && !fs.some(function (g) { return (g.states || []).indexOf(c) >= 0; }); }) : [];
      return { m: m, fs: fs, homes: homes, lit: shuffle(lit.concat(shuffle(free).slice(0, 3))), done: {} };
    }
    function homeClue(f) {
      var bad = [];
      Object.keys(GEO).forEach(function (c) { stName(c).split(/[^A-Za-z]+/).forEach(function (w) { if (w.length > 3 && !/^(pradesh|islands|nagar|haveli|west)$/i.test(w)) bad.push(w.slice(0, 5).toLowerCase()); }); });
      return sentences(f.kid).filter(function (s) { var t = s.toLowerCase(); return count(s) > 4 && count(s) < 24 && !NAMES_A_MONTH.test(s) && !bad.some(function (w) { return t.indexOf(w) >= 0; }); })[0] || '';
    }
    function buildMausam() {
      var gs = []; for (var m = 0; m < 12; m++) { var g = groupOf(m); if (g) gs.push(g); }
      /* two of the months that hold three names or more, the smaller bundle first; what was missed last time brings its month back */
      var out = [], many = gs.filter(function (g) { return g.fs.length > 2; }), back = [], pick;
      if (many.length < 2) many = gs;
      again.forEach(function (id) { var k = id.replace(/^season:/, ''); if (k === id) return; many.forEach(function (g) { if (back.length < 2 && back.indexOf(g) < 0 && (MONTHS[g.m].long.toLowerCase() === k || g.fs.some(function (f) { return f.id === k; }))) back.push(g); }); });
      pick = back.concat(shuffle(many.filter(function (g) { return back.indexOf(g) < 0; }))).slice(0, 2).sort(function (a, b) { return a.fs.length - b.fs.length; });
      var been = {};      /* Bihu comes in January and in April: it goes home once, and is there already the second time */
      pick.forEach(function (g) {
        var w = windowOf(g.fs[0]).filter(function (m) { return g.fs.every(function (f) { return windowOf(f).indexOf(m) >= 0; }); }), mn = MONTHS[g.m].long;
        out.push({ kind: 'wheel', id: 'season:' + mn.toLowerCase(), set: g.fs[0].id, bunch: g.fs, win: w, skill: 'panchang.season', load: g.fs.map(function (f) { return f.id; }), label: mn, door: '#/utsav',
          speak: listOf(g.fs.map(function (f) { return f.name; })) + '. Which month holds them all?', answer: mn + ' holds them all', teach: 'One season, ' + word(g.fs.length) + ' names. Now take each one home.' });
        shuffle(g.fs).forEach(function (f) {
          if (!g.homes[f.id]) return;
          if (been[f.id]) { g.done[f.id] = 1; return; } been[f.id] = 1;
          var c = homeClue(f);
          out.push({ kind: 'home', id: 'season:' + f.id, set: f.id, f: f, g: g, skill: 'panchang.season', label: f.name, door: door(f.id), clue: c,
            speak: f.name + '. Which lit state is it at home in?', answer: f.name.split(' \u00b7 ')[0] + ' is kept in ' + stName(g.homes[f.id]) + (f.states.length > 1 ? ', and in ' + word(f.states.length - 1) + ' more' : ''), teach: factOf(f, c.toLowerCase() || null) });
        });
        var l = out[out.length - 1]; if (l.kind === 'home') { l.last = true; l.teach = 'One ' + mn + ', ' + word(g.fs.length) + ' names for a harvest or a new year.'; }
      });
      return out;
    }

    /* L3: the moon. Every figure here is data-festival-dates.js's. DRIFT is the average over every pair of years
       the lists hold, for the holidays that follow the moon alone; right is nearer than half of it */
    var FD = W.IND_FESTIVAL_DATES || null, HOLS = [], DRIFT = 0, DAYS = 0, HALF = 0;
    ((FD && FD.holidays) || []).forEach(function (h) {
      var ds = (h.dates || []).filter(function (d) { return d && d.date && (d.sources || []).some(function (x) { return x && x.url; }); }).slice().sort(function (a, b) { return a.year - b.year; });
      if (ds.length > 3) HOLS.push({ h: h, ds: ds, moon: h.calendar === 'hijri' });
    });
    (function () {
      var n = 0, s = 0;
      HOLS.forEach(function (x) { if (x.moon) x.ds.forEach(function (d, i) { if (i && d.year === x.ds[i - 1].year + 1) { n++; s += earlierBy(x.ds[i - 1].date, d.date); } }); });
      if (n) { DRIFT = s / n; DAYS = Math.round(DRIFT); HALF = Math.floor(DRIFT / 2); }
    })();
    function shortName(h) { return (h.utsav && BY[h.utsav] ? BY[h.utsav].name : h.name).split(/ \u00b7 | \(/)[0]; }
    function step(x, i) { return earlierBy(x.ds[i - 1].date, x.ds[i].date); }
    function moonItem(x, i, from) {
      var d = x.ds[i], n = shortName(x.h), by = step(x, i), L = FD.lists && FD.lists[d.year];
      return { kind: 'moon', id: 'moon:' + x.h.id + ':' + d.year, set: x.h.utsav && BY[x.h.utsav] ? x.h.utsav : x.h.id, skill: 'panchang.moon', x: x, i: i, from: from, by: by, right: utc(d.date),
        label: n + ' ' + d.year, door: x.h.utsav && BY[x.h.utsav] ? door(x.h.utsav) : '#/utsav', speak: n + '. Where does it fall in ' + d.year + '? Carry the moon there.',
        teach: x.moon ? (FD.why && FD.why.text) || '' : 'An extra month every few years keeps ' + n + ' in its season.',
        src: (L ? 'Source: Government of India holiday list for ' + d.year + ', DoPT O.M. ' + L.om + ', ' + L.issued + '.' : '') +
          (x.moon ? ' Decided by the moon\u2019s sighting; the government list may move by a day.' : '') + movedText(d) + movedText(x.ds[i - 1]) };
    }
    function movedText(d) {
      if (!d || !d.moved || !d.moved.length) return '';
      return ' In ' + d.year + ' the list was changed after it came out: ' + d.moved.map(function (m) { return 'to ' + dayText(utc(m.to)); }).join(', then ') + '.';
    }
    function buildChaand() {
      if (!DAYS) return [];
      var hs = shuffle(HOLS.filter(function (x) { return x.moon && (!only || only.indexOf(x.h.id) >= 0); })), out = [], want = hs.length > 2 ? [3, 2, 2] : [3, 3, 3];
      hs.slice(0, 3).forEach(function (x, k) {
        var n = want[k], lo = 2, hi = x.ds.length - n, s = lo + Math.floor(Math.random() * Math.max(1, hi - lo + 1));
        again.forEach(function (id) { var m = /^moon:(.+):(\d+)$/.exec(id); if (m && m[1] === x.h.id) x.ds.forEach(function (d, i) { if (d.year === +m[2] && i >= lo) s = Math.min(i, Math.max(lo, x.ds.length - n)); }); });
        for (var i = s; i < s + n && i < x.ds.length; i++) out.push(moonItem(x, i, Math.max(0, s - 2)));
      });
      /* Diwali first, to turn and to see: early, early again, then late by the extra month. And Diwali last: the
         year after an extra month, when it is early again */
      var dv = HOLS.filter(function (x) { return x.h.id === 'diwali'; })[0];
      if (dv && !only) {
        var st = [], leap = [];
        dv.ds.forEach(function (d, i) { if (i > 2 && step(dv, i) < 0 && step(dv, i - 1) > 0 && step(dv, i - 2) > 0) st.push(i - 3); if (i > 2 && step(dv, i) > 0 && step(dv, i - 1) < 0) leap.push(i); });
        if (leap.length) { var l = leap[Math.floor(Math.random() * leap.length)]; out.push(moonItem(dv, l, l - 3)); }
        if (st.length && !scope) out.unshift({ kind: 'turn', x: dv, i: st[Math.floor(Math.random() * st.length)], k: 0, speak: 'Diwali. Turn the moon round the year and see where Diwali comes.' });
      }
      return out;
    }

    /* L4: what many families do */
    function buildKyon() {
      var pool = FEST.filter(function (f) { return DOES[f.id]; }), o = order(pool, 'why:'), used = {};
      return o.back.concat(o.rest).slice(0, 8).map(function (f) {
        var bad = [f.id].concat(Object.keys(ALSO).filter(function (d) { return ALSO[d].indexOf(f.id) >= 0; }));
        var o2 = shuffle(ALLF.filter(function (g) { return DOES[g.id] && bad.indexOf(g.id) < 0; }));
        o2.sort(function (a, b) { return (used[a.id] || 0) - (used[b.id] || 0); });
        o2 = o2.slice(0, 3); o2.forEach(function (g) { used[g.id] = (used[g.id] || 0) + 1; });
        return { kind: 'does', id: 'why:' + f.id, set: f.id, f: f, skill: 'panchang.why', label: f.name, door: door(f.id), options: shuffle([f].concat(o2)), win: windowOf(f), load: [f.id],
          speak: f.name + '. What do many families do?', answer: f.name + (windowOf(f).length === 12 ? ' comes in any month' : windowOf(f).length > 1 ? ' comes in ' + windowText(windowOf(f)) : ' is in ' + windowText(windowOf(f))), teach: f.ask && count(f.ask) <= 18 ? f.ask : factOf(f, DOES[f.id].toLowerCase()), more: f.ask || '' };
      });
    }
    var queue = mode === 'kab' ? buildKab() : mode === 'mausam' ? buildMausam() : mode === 'chaand' ? buildChaand() : mode === 'kyon' ? buildKyon() : [];
    var TOTAL = queue.filter(function (q) { return q.kind !== 'turn'; }).length;

    /* ------------------------------------------------------------------ the page */
    host.innerHTML = '<div class="pc' + (full ? '' : ' alone') + (still ? ' still' : '') + '" data-level="' + level + '" data-mode="' + mode + '"' + (DAYS ? ' data-drift="' + DAYS + '"' : '') + '>' +
      '<div class="pc-board"></div><div class="pc-ask"></div><p class="pc-tip" hidden></p><p class="pc-live" aria-live="polite"></p></div>';
    var root = host.querySelector('.pc'), board = host.querySelector('.pc-board'), ask = host.querySelector('.pc-ask'), tipEl = host.querySelector('.pc-tip'), live = host.querySelector('.pc-live');
    function $(s) { return host.querySelector(s); }
    function $$(s) { return Array.prototype.slice.call(host.querySelectorAll(s)); }
    function sfx(k) { if (W.IND_SFX) W.IND_SFX.play(k); }

    /* one clock for everything that moves; it stands still while the tab is hidden */
    var jobs = [], raf = 0, last = 0;
    function spin() { if (!raf && !dead) raf = W.requestAnimationFrame(frame); }
    function frame(t) {
      raf = 0; if (dead) return;
      if (D.hidden) { last = 0; raf = W.requestAnimationFrame(frame); return; }
      var dt = last ? Math.min(60, t - last) : 16; last = t;
      jobs.slice().forEach(function (j) { if (j.off) return; j.t += dt; if (j.step) j.step(Math.min(1, j.t / j.ms)); if (j.t >= j.ms) { j.off = 1; if (j.end) j.end(); } });
      jobs = jobs.filter(function (j) { return !j.off; });
      if (jobs.length) spin(); else last = 0;
    }
    function run(ms, step, end) { var j = { t: 0, ms: ms, step: step, end: end }; jobs.push(j); spin(); return j; }
    function after(ms, fn) { if (still) fn(); else run(ms, null, fn); }
    function onVis() { last = 0; }

    /* ------------------------------------------------------------------ the wheel */
    function pt(r, deg) { var a = deg * Math.PI / 180; return [200 + r * Math.cos(a), 200 + r * Math.sin(a)]; }
    function mid(m) { return -90 + 30 * m; }
    function tileD(m) {      /* one month: drawn a little small, its own thick round stroke gives it soft corners and a gap */
      var a0 = -105 + 30 * m + 1.9, a1 = a0 + 26.2, r1 = R1 - 5, r0 = R0 + 5, g = 1.5, p1 = pt(r1, a0), p2 = pt(r1, a1), p3 = pt(r0, a1 - g), p4 = pt(r0, a0 + g), f = function (p) { return p[0].toFixed(2) + ',' + p[1].toFixed(2); };
      return 'M' + f(p1) + ' A' + r1 + ',' + r1 + ' 0 0 1 ' + f(p2) + ' L' + f(p3) + ' A' + r0 + ',' + r0 + ' 0 0 0 ' + f(p4) + ' Z';
    }
    function wheelSVG(moon) {
      var s = '<svg class="pc-wheel" viewBox="0 0 400 400" tabindex="0" role="application" aria-label="' + (moon ? 'The year as a wheel, January at the top. Arrow keys carry the moon a day at a time, up and down by five; Enter sets it down.' :
        'The year as a wheel, January at the top. Arrow keys walk the elephant from month to month, Enter sets down what it carries.') + '"><g transform="translate(0 6)" aria-hidden="true">';
      for (var i = 0; i < 12; i++) s += '<path class="pc-shade" d="' + tileD(i) + '"/>';
      s += '</g>';
      for (i = 0; i < 12; i++) s += '<path class="pc-m" data-m="' + i + '" data-k="' + TINT[i] + '" d="' + tileD(i) + '"><title>' + esc(MONTHS[i].long) + '</title></path>';
      for (i = 0; i < 12; i++) { var p = pt(moon ? 124 : 174, mid(i)); s += '<text class="pc-ml" x="' + p[0].toFixed(1) + '" y="' + (p[1] + (moon ? 5.5 : 7)).toFixed(1) + '" font-size="' + (moon ? 16 : 20) + '">' + esc(MONTHS[i].short) + '</text>'; }
      return s + '<g class="pc-sets"></g><g class="pc-dates"></g><g class="pc-over"></g></svg>';
    }
    function tile(m) { return $('.pc-m[data-m="' + m + '"]'); }
    function mark(m, c) { var t = tile(m); if (t) t.classList.add(c); }
    function clearMarks() { $$('.pc-m').forEach(function (e) { e.classList.remove('pc-win', 'pc-no', 'pc-focus'); }); var o = $('.pc-over'); if (o) o.innerHTML = ''; focusM = -1; }
    function focusOn(m) {
      focusM = m; $$('.pc-m').forEach(function (e, i) { e.classList.toggle('pc-focus', i === m); });
      var o = $('.pc-over'); if (o) o.innerHTML = m < 0 ? '' : '<path class="pc-ring" d="' + tileD(m) + '" transform="translate(200 200) scale(1.035) translate(-200 -200)" stroke-linejoin="round"/>';
    }
    /* what has been set down in the year: each month's emblems, side by side, all one size within the month */
    var placed = []; for (var pm = 0; pm < 12; pm++) placed.push([]);
    var SLOT = [[], [[134, 0]], [[136, -7.6], [136, 7.6]], [[147, -6.3], [147, 6.3], [121, 0]], [[148, -5.6], [148, 5.6], [122, -6.8], [122, 6.8]], [[149, -9.2], [149, 0], [149, 9.2], [124, -5.5], [124, 5.5]], [[149, -9.2], [149, 0], [149, 9.2], [124, -10], [124, 0], [124, 10]]];
    var SIZE = [0, 40, 33, 27, 25, 22, 21];
    function drawSets(fresh, hop) {
      var g = $('.pc-sets'); if (!g) return;
      g.innerHTML = placed.map(function (l, m) {
        var n = Math.min(6, l.length), s = SIZE[n];
        return l.slice(0, 6).map(function (id, i) {
          var p = pt(SLOT[n][i][0], mid(m) + SLOT[n][i][1]), q = s * 0.76, more = i === 5 && l.length > 6;
          return '<g class="pc-got' + (fresh === m && i === n - 1 || fresh === 'all' ? ' new' : '') + '" data-m="' + m + '" data-id="' + esc(id) + '"><circle class="d" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + s / 2 + '"/>' +
            (more ? '<text class="pc-more" x="' + p[0].toFixed(1) + '" y="' + (p[1] + 4).toFixed(1) + '">+' + (l.length - 5) + '</text>' :
              '<svg x="' + (p[0] - q / 2).toFixed(1) + '" y="' + (p[1] - q / 2).toFixed(1) + '" width="' + q.toFixed(1) + '" height="' + q.toFixed(1) + '"' + emblem(id).slice(4)) + '</g>';
        }).join('');
      }).join('');
    }
    function put(m, ids) { ids.forEach(function (id) { if (placed[m].indexOf(id) < 0) placed[m].push(id); }); drawSets(m); }

    /* THE ELEPHANT. It stands in the middle of the year with what it carries on its head; it walks out to a month,
       or round the rim from month to month */
    var ele = null, P0 = { a: -90, r: 0 }, walkJob = null, Du = 1;
    function stand(p) {
      P0 = p; if (!ele) return;
      var k = Math.min(1, p.r / RT), xy = pt(p.r, p.a), s = 1 - 0.36 * k;
      ele.style.transform = 'translate(' + (xy[0] * Du).toFixed(1) + 'px,' + ((xy[1] + 24 * (1 - k)) * Du).toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
    }
    function walk(to, ms, end) {
      if (walkJob) { walkJob.off = 1; walkJob = null; }
      if (!ele) { if (end) end(); return; }
      var a = { a: P0.a, r: P0.r }; if (a.r < 6) a.a = to.a;
      var da = to.long != null ? to.long : ((to.a - a.a + 540) % 360) - 180; if (to.r < 6) da = 0;
      var dx = pt(to.r, a.a + da)[0] - pt(a.r, a.a)[0]; if (Math.abs(dx) > 6) ele.classList.toggle('flip', dx < 0);
      if (still || !ms) { stand({ a: a.a + da, r: to.r }); if (end) end(); return; }
      ele.classList.add('walk');
      walkJob = run(ms, function (k) { var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; stand({ a: a.a + da * e, r: a.r + (to.r - a.r) * e }); }, function () { walkJob = null; if (ele) ele.classList.remove('walk'); stand({ a: a.a + da, r: to.r }); if (end) end(); });
    }
    /* on the map of L2 it waits in the open sea and walks straight to a state (places here are the board's own pixels) */
    var S0 = [0, 0];
    function sea() { return [box.w * 0.115, box.h * 0.88]; }
    function onMap(p, s) { S0 = p; if (ele) ele.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px) scale(' + (s || 1) + ')'; }
    function atState(c) { var a = MAP.anchors[c], k = box.w / LAND.w; return [(a[0] - LAND.x) * k, (a[1] - LAND.y) * k]; }
    function goTo(p, ms, end) {
      if (walkJob) { walkJob.off = 1; walkJob = null; }
      var a = S0; if (!ele || still || !ms) { onMap(p); if (end) end(); return; }
      if (Math.abs(p[0] - a[0]) > 6) ele.classList.toggle('flip', p[0] < a[0]); ele.classList.add('walk');
      walkJob = run(ms, function (k) { var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; onMap([a[0] + (p[0] - a[0]) * e, a[1] + (p[1] - a[1]) * e]); }, function () { walkJob = null; if (ele) ele.classList.remove('walk'); onMap(p); if (end) end(); });
    }
    function feel(k) { var e = ele || $('.pc-pal'); if (!e || still) return; e.classList.remove('yes', 'oh'); void e.offsetWidth; e.classList.add(k); }
    function carry(ids) {
      if (!ele) return; var l = ele.querySelector('.pc-load');
      l.className = 'pc-load' + (ids.length > 1 ? ' many' : ''); l.innerHTML = ids.slice(0, 4).map(disc).join('');
    }
    function picture(id) {      /* what the month keeps: the app's own painting of the festival where there is one, or its emblem, in the same round frame */
      var a = $('.pc-air'), o = $('.pc-pic'); if (o) o.remove(); if (!a || !id) return;
      var d = D.createElement('div'); d.className = 'pc-pic'; d.innerHTML = PLATE[id] ? '<img src="art/' + PLATE[id] + '.jpg" alt="">' : emblem(id);
      a.insertBefore(d, a.firstChild);
    }

    /* ------------------------------------------------------------------ the board: the wheel, India, or four pictures */
    var view = '', W0 = 360, H0 = 600, wide = false, aw = 360, box = { x: 0, y: 0, w: 1, h: 1 };
    function setView(v) {
      if (view === v) return; view = v; root.setAttribute('data-view', v); ele = null; board.className = 'pc-board'; board.style.transform = '';
      if (v === 'wheel') {
        board.innerHTML = wheelSVG(false) + '<div class="pc-air">' + ELEPHANT + '</div>';
        ele = $('.pc-ele'); drawSets(); stand({ a: -90, r: 0 });
      } else if (v === 'moon') board.innerHTML = wheelSVG(true) + '<div class="pc-hub"></div>';
      else if (v === 'india') { board.innerHTML = indiaSVG() + '<div class="pc-air">' + ELEPHANT + '</div>'; ele = $('.pc-ele'); }
      else { board.innerHTML = '<div class="pc-does" role="group" aria-label="What do many families do?"></div>'; }
    }
    function size() {
      if (!full) {
        var bar = D.querySelector('[data-bz=tabbar]'), foot = bar && W.getComputedStyle(bar).position === 'fixed' ? bar.getBoundingClientRect().height : 0;
        root.style.height = Math.max(430, Math.min(820, W.innerHeight - foot - Math.max(0, Math.min(W.innerHeight * 0.4, root.getBoundingClientRect().top)) - 12)) + 'px';
      }
      W0 = root.clientWidth || 360; H0 = root.clientHeight || 480;
      wide = W0 >= 680 && W0 > H0 * 1.02; aw = Math.round(Math.max(270, Math.min(430, W0 * (H0 < 430 ? 0.37 : 0.31))));
      root.classList.toggle('wide', wide); root.classList.toggle('low', H0 < 430);
      root.style.setProperty('--aw', aw + 'px'); host.style.setProperty('--pc-aw', aw + 'px'); host.classList.toggle('pc-side', wide && full);
      measure();
    }
    var trayH = 0;
    function measure() {
      var top = wide ? 14 : ask.offsetHeight, x0 = wide ? aw + 14 : 7, w = W0 - x0 - (wide ? 22 : 7), h = H0 - top - (wide ? 20 : 12);
      trayH = 0;
      if (view === 'does') {
        var ch = Math.min(h - 6, wide ? 640 : 740), cw = Math.min(w - (wide ? 8 : 18), wide ? 860 : 700);
        box = { x: x0 + (w - cw) / 2, y: top + Math.max(0, (h - ch) / (wide ? 2 : 3)), w: cw, h: ch };
        root.style.setProperty('--dw', Math.round(Math.max(52, Math.min(170, ch / 2 - (wide ? 84 : 98), cw / 2 - 40))) + 'px');
        var g = $('.pc-does'); if (g) { g.style.width = cw + 'px'; g.style.height = g.classList.contains('judged') ? 'auto' : ch + 'px'; g.style.gridAutoRows = g.classList.contains('judged') ? 'auto' : 'minmax(0,1fr)'; }
      } else if (view === 'india' && MAP) {
        var s = Math.min(w / LAND.w, h / LAND.h); box = { x: x0 + (w - LAND.w * s) / 2, y: top + (h - LAND.h * s) / 2, w: LAND.w * s, h: LAND.h * s };
      } else {
        if (mode === 'mera' && !wide && it && it.kind === 'mine') trayH = Math.min(h - Math.min(w, h * 0.56), 294);
        var d = Math.min(w, h - trayH); if (!wide && d > 640) d = 640;
        box = { x: x0 + (w - d) / 2, y: top + (trayH ? 0 : (h - d) / 2), w: d, h: d };
      }
      Du = box.w / 400;
      board.style.left = box.x + 'px'; board.style.top = box.y + 'px'; board.style.width = box.w + 'px'; board.style.height = box.h + 'px';
      root.style.setProperty('--u', Du + 'px'); root.style.setProperty('--ew', Math.round(112 * Du) + 'px');
      if (view === 'india') { root.style.setProperty('--ew', Math.round(Math.max(64, Math.min(118, box.w * 0.21))) + 'px'); onMap(lock ? S0 : sea()); labels(); } else stand(P0); if (mode === 'mera') tray();
    }
    /* THE SHEET MUST NOT HIDE THE ANSWER: on a phone the board moves up, and gets a little smaller if it must */
    function sheetTop() {
      var c = host.querySelector('.gx-sheet .gx-card'); if (!c) return H0;
      return c.offsetParent || c.offsetHeight ? Math.min(H0, W.innerHeight - c.offsetHeight - root.getBoundingClientRect().top - (parseFloat(W.getComputedStyle(c).marginBottom) || 0)) : H0;
    }
    function clearSheet() {
      var bot = sheetTop() - 8, h = view === 'does' ? $('.pc-does').offsetHeight : box.h;
      board.classList.add('move');
      if (host.classList.contains('pc-side') || bot >= H0 - 12 || box.y + h <= bot) { ask.classList.remove('away'); board.style.transform = ''; return; }
      var top = ask.offsetHeight - 6; if (bot - top < h) { ask.classList.add('away'); top = 4; }
      var k = Math.min(1, (bot - top) / h), y = top + Math.max(0, (bot - top - h * k) / 2) - box.y;
      board.style.transform = 'translateY(' + y.toFixed(1) + 'px) scale(' + k.toFixed(3) + ')';
    }

    /* ------------------------------------------------------------------ India, for L2 */
    var LAND = { x: 38, y: 21, w: 928, h: 1071 };
    if (MAP && MAP.bbox) (function () {
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      Object.keys(MAP.paths).forEach(function (c) { var b = MAP.bbox[c]; if (!b) return; x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[0] + b[2]); y1 = Math.max(y1, b[1] + b[3]); });
      LAND = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    })();
    function indiaSVG() {
      var s = '<svg class="pc-india" viewBox="' + [LAND.x, LAND.y, LAND.w, LAND.h].join(' ') + '" tabindex="0" role="application" aria-label="Map of India, the Survey of India depiction. Arrow keys move between the lit states, Enter chooses.">' +
        '<path class="pc-under" d="' + MAP.outline + '" transform="translate(0 12)"/><path class="pc-land" d="' + MAP.outline + '"/>';
      Object.keys(MAP.paths).forEach(function (c) { s += '<path class="pc-st" data-c="' + c + '" d="' + MAP.paths[c] + '"/>'; });
      return s + '<g class="pc-labs"></g></svg>';
    }
    function st(c) { return $('.pc-st[data-c="' + c + '"]'); }
    function paint(c, k) { var e = st(c); if (e) e.setAttribute('class', 'pc-st' + (k ? ' ' + k : '')); }
    var curS = null, noS = null;
    function labels() {      /* the lit states' names; a festival that has come home has its emblem and its name there instead */
      var g = $('.pc-labs'); if (!g || !it || !it.g) return;
      var G = it.g, px = LAND.w / box.w, fs = (wide ? 17 : 14.5) * px, ds = (wide ? 50 : 36) * px, homeOf = {}, boxes = [], out = '';
      G.fs.forEach(function (f) { if (G.done[f.id]) homeOf[G.homes[f.id]] = f; });
      G.lit.forEach(function (c) { if (homeOf[c]) { var a = MAP.anchors[c]; boxes.push([a[0] - ds / 2, a[1] - ds / 2, a[0] + ds / 2, a[1] + ds / 2]); } });
      G.lit.slice().sort(function (a, b) { return MAP.anchors[a][1] - MAP.anchors[b][1]; }).forEach(function (c) {
        var a = MAP.anchors[c], f = homeOf[c], t = f ? f.name.split(' \u00b7 ')[0] : stName(c), w = t.length * fs * 0.56 + 6 * px, h = fs * 1.15, o = f ? ds / 2 + h * 0.62 : 0;
        var tries = [[0, o], [0, -o || -h], [0, h], [w / 2 + (f ? ds / 2 : 0), 0], [-w / 2 - (f ? ds / 2 : 0), 0], [w * 0.4, h], [-w * 0.4, h], [w * 0.4, -h], [-w * 0.4, -h], [0, o + h], [0, -o - h]], best = null;
        tries.forEach(function (d, i) {
          var x = Math.max(LAND.x + w / 2 - 6 * px, Math.min(LAND.x + LAND.w - w / 2 + 6 * px, a[0] + d[0])), y = a[1] + d[1], b = [x - w / 2, y - h / 2, x + w / 2, y + h / 2], hit = i * 40;
          boxes.forEach(function (q) { var ox = Math.min(b[2], q[2]) - Math.max(b[0], q[0]), oy = Math.min(b[3], q[3]) - Math.max(b[1], q[1]); if (ox > 0 && oy > 0) hit += ox * oy; });
          if (!best || hit < best.hit) best = { hit: hit, x: x, y: y, b: b };
        });
        boxes.push(best.b);
        if (f) out += '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="' + ds / 2 + '" fill="#FFF6E2" stroke="#14161A" stroke-width="' + 1.6 * px + '"/><svg x="' + (a[0] - ds * 0.38) + '" y="' + (a[1] - ds * 0.38) + '" width="' + ds * 0.76 + '" height="' + ds * 0.76 + '"' + emblem(f.id).slice(4);
        out += '<text class="pc-lab" data-l="' + c + '"' + (f ? ' data-f="' + esc(f.id) + '"' : '') + ' x="' + best.x.toFixed(1) + '" y="' + (best.y + fs * 0.35).toFixed(1) + '" font-size="' + fs.toFixed(1) + '" stroke-width="' + (4 * px).toFixed(1) + '">' + esc(t) + '</text>';
      });
      if (curS) out += '<circle class="pc-cur" cx="' + MAP.anchors[curS][0] + '" cy="' + MAP.anchors[curS][1] + '" r="' + (wide ? 34 : 26) * px + '"/>';
      g.innerHTML = out;
    }
    function litAt(cx, cy) {
      var svg = $('.pc-india'), m = svg.getScreenCTM().inverse(), p = svg.createSVGPoint(); p.x = cx; p.y = cy; p = p.matrixTransform(m);
      var k = LAND.w / box.w, hit = null, best = 40 * k, e = D.elementFromPoint(cx, cy), on = e && e.getAttribute && e.getAttribute('data-c');
      if (on && it.g.lit.indexOf(on) >= 0) return { c: on };
      it.g.lit.forEach(function (c) { var a = MAP.anchors[c], d = Math.hypot(a[0] - p.x, a[1] - p.y); if (d < best) { best = d; hit = c; } });
      return { c: hit, off: on };
    }

    /* ------------------------------------------------------------------ the moon, for L3 */
    function moonDisc(x, y, r, ph) {
      var a = Math.cos(2 * Math.PI * ph), rx = Math.abs(a) * r, wax = ph < 0.5, thin = ph < 0.25 || ph > 0.75;
      return '<circle cx="' + x + '" cy="' + y + '" r="' + (r + 3) + '" fill="#14161A"/><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#4A5266"/>' +
        '<path d="M' + x + ',' + (y - r) + ' A' + r + ',' + r + ' 0 0 ' + (wax ? 1 : 0) + ' ' + x + ',' + (y + r) + ' A' + rx.toFixed(2) + ',' + r + ' 0 0 ' + (wax === thin ? 0 : 1) + ' ' + x + ',' + (y - r) + 'Z" fill="#FFE9A3"/>';
    }
    var moonDeg = 0, moonT = 0, RD = 157, RM = 184, CRESCENT = 0.13;      /* the years on the inner track, the moon on the rim outside them */
    function drawMoonAt(deg, ph) { moonDeg = deg; var o = $('.pc-over'); if (!o) return; var p = pt(RM, deg); o.innerHTML = '<g class="pc-moon">' + moonDisc(+p[0].toFixed(1), +p[1].toFixed(1), 19, ph) + '</g>'; }
    function yearDot(t, cls) { var p = pt(RD, degOf(t)), y = String(new Date(t).getUTCFullYear()).slice(2); return '<g class="pc-date1 ' + (cls || '') + '" data-y="' + new Date(t).getUTCFullYear() + '"><circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="13"/><text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 5).toFixed(1) + '">' + y + '</text></g>'; }
    function drawDots(x, from, to, winI) { var g = $('.pc-dates'), s = ''; for (var i = from; i < to; i++) s += yearDot(utc(x.ds[i].date), i === winI ? 'win' : ''); if (g) g.innerHTML = s; }
    function hub(h) { var e = $('.pc-hub'); if (e) e.innerHTML = h; }
    function setMoon(t) {
      moonT = t; drawMoonAt(degOf(t), CRESCENT);
      var b = $('.pc-hub b'); if (b) b.textContent = dayShort(t); else hub('<i>' + it.x.ds[it.i].year + '</i><b>' + esc(dayShort(t)) + '</b><button type="button" class="pc-btn" data-pc="here">Here</button>');
      live.textContent = dayText(t);
    }
    function moonBy(n) { var y = it.x.ds[it.i].year, t = moonT + n * DAY, a = Date.UTC(y, 0, 1), z = Date.UTC(y, 11, 31); setMoon(t < a ? z : t > z ? a : t); }

    /* Diwali, to turn and to see */
    var turnP = 0;
    function turnTo(p) {
      var x = it.x, a = degOf(utc(x.ds[it.i + it.k].date)), b = degOf(utc(x.ds[it.i + it.k + 1].date)), back = step(x, it.i + it.k + 1) > 0, tot = 360 + (b - a);
      turnP = Math.max(0, Math.min(1, p)); drawMoonAt(a + tot * turnP, (turnP * (back ? 12 : 13)) % 1);      /* a moon a month; one more in the year with the extra month */
    }
    function drawTurn() {
      var x = it.x, i = it.i + it.k, by = it.k ? step(x, i) : 0, end = it.k === 3;
      drawDots(x, it.i, i + 1); drawMoonAt(degOf(utc(x.ds[i].date)), 0);
      hub('<i>' + x.ds[i].year + '</i><b>' + esc(dayShort(utc(x.ds[i].date))) + '</b><button type="button" class="pc-btn" data-pc="' + (end ? 'on' : 'turn') + '">' + (end ? 'Aage \u2192' : 'Turn') + '</button>');
      var t = !it.k ? 'Turn the moon once round the year. Where will Diwali come next?' : by > 0 ? (it.k > 1 ? 'Early again: ' : 'The moon came back early: ') + moved(by) + '.' : capital(moved(by)) + '! An extra month came in, and Diwali is back in its season.';
      $('.pc-clue').textContent = t; live.textContent = x.ds[i].year + ', ' + dayText(utc(x.ds[i].date)) + '. ' + t;
    }
    function turnOn() {
      if (lock || !it || it.kind !== 'turn') return;
      if (it.k >= 3) { next(); return; }
      lock = true; sfx('move'); var from = turnP;
      var land = function () { it.k++; turnP = 0; lock = false; sfx('tap'); drawTurn(); };
      if (still) { land(); return; }
      run(Math.max(200, 1100 * (1 - from)), function (k) { turnTo(from + (1 - from) * (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2)); }, land);
    }

    /* ------------------------------------------------------------------ the question */
    var it = null, lock = false, missed = false, asked = 0, firstRight = 0, doneN = 0, focusM = -1, kb = false, ended = false;
    function say(t) { return '<button type="button" class="pc-say" data-act="say" data-t="' + esc(t) + '" data-l="en-IN" aria-label="Hear it">' + I_SAY + '</button>'; }
    function pal() { return '<span class="pc-pal"><img src="' + ELE + '" alt=""></span>'; }
    function head(name, t, extra) { return '<div class="pc-row">' + (extra || '') + '<h2 class="pc-q' + (name.length > 13 ? ' long' : '') + '">' + esc(name) + '</h2>' + (t ? say(t) : '') + '</div>'; }
    function drawAsk() {
      var h = '', sc;
      ask.classList.remove('away');
      if (it.kind === 'wheel' && it.bunch) {
        h = '<p class="pc-kick">One month, ' + word(it.bunch.length) + ' names</p><div class="pc-row"><h2 class="pc-q long">Which month holds them all?</h2></div><ul class="pc-names">' +
          it.bunch.map(function (f) { return '<li>' + disc(f.id) + esc(f.name.split(' \u00b7 ')[0]) + '</li>'; }).join('') + '</ul>';
      } else if (it.kind === 'wheel') {
        sc = scriptHTML(it.f);
        h = '<p class="pc-kick">' + esc(it.kick || 'Which month?') + '</p>' + head(it.f.name, it.f.name.replace(/ \u00b7 /g, ', ') + '. ' + it.clue) + (sc && sc.replace(/<[^>]+>/g, '').length < 26 ? '<p class="pc-scr">' + sc + '</p>' : '') + (it.clue ? '<p class="pc-clue">' + esc(it.clue) + '</p>' : '');
      } else if (it.kind === 'home') {
        h = '<p class="pc-kick">' + esc(MONTHS[it.g.m].long) + '. Where is it at home?</p>' + head(it.f.name.split(' \u00b7 ')[0], it.f.name.split(' \u00b7 ')[0] + '. ' + it.clue) + (it.clue ? '<p class="pc-clue">' + esc(it.clue) + '</p>' : '');
      } else if (it.kind === 'moon') {
        h = '<p class="pc-kick">Where does it fall in ' + it.x.ds[it.i].year + '?</p>' + head(shortName(it.x.h), '', pal());
      } else if (it.kind === 'turn') {
        h = '<p class="pc-kick">Follow the moon</p>' + head(shortName(it.x.h), '', pal()) + '<p class="pc-clue"></p>';
      } else if (it.kind === 'does') {
        sc = scriptHTML(it.f);
        h = '<p class="pc-kick">In many families, what happens?</p>' + head(it.f.name, it.f.name.replace(/ \u00b7 /g, ', '), pal()) + (sc && wide ? '<p class="pc-scr">' + sc + '</p>' : '');
      } else if (it.kind === 'mine') {
        h = '<p class="pc-kick">Nothing here is marked. Ask your family</p><div class="pc-row" style="width:100%;justify-content:space-between"><h2 class="pc-q' + (MONTHS[it.m].long.length > 7 ? ' long' : '') + '">' + esc(MONTHS[it.m].long) + '</h2><button type="button" class="pc-btn pc-done" data-pc="done">This is our year</button></div>';
      }
      ask.innerHTML = h;
    }
    function tip(t) { tipEl.textContent = t || ''; tipEl.hidden = !t; }

    /* ------------------------------------------------------------------ items */
    function sweep() {
      clearMarks(); tip(''); picture(null); board.style.transform = ''; ask.classList.remove('away'); noS = null; curS = null;
      if (it && it.kind === 'home' && !missed) it.g.done[it.f.id] = 1;
      if (missed && view === 'wheel') drawSets();
    }
    function next() {
      if (dead) return;
      sweep();
      if (it && missed && !it.retry) {
        /* once more before the round ends: before the last one — for a name that has to go home, while its month
           is still on the table */
        var r = {}; Object.keys(it).forEach(function (k) { r[k] = it[k]; }); r.retry = true; if (r.got) r.got = [];
        var at = Math.max(0, queue.length - 1);
        if (r.g) { at = 0; queue.forEach(function (q, i) { if (q.g === r.g) at = i; }); }
        if (r.kind === 'moon') { at = 0; while (queue[at] && queue[at].x === r.x) at++; at = Math.min(at, Math.max(0, queue.length - 1)); }
        queue.splice(at, 0, r);
      }
      missed = false; it = queue.shift() || null; lock = false;
      if (walkJob) { walkJob.off = 1; walkJob = null; if (ele) ele.classList.remove('walk'); }   /* a quick Aage: the elephant must not walk on into the next question, and stand on a state the child has to tap */
      if (!it) { lastLook(); return; }
      setView(it.kind === 'does' ? 'does' : it.kind === 'home' ? 'india' : it.kind === 'moon' || it.kind === 'turn' ? 'moon' : 'wheel');
      board.classList.remove('move'); drawAsk(); measure();
      stage.progress(doneN, doneN + 1 + queue.length - (it.kind === 'turn' ? 1 : 0));
      live.textContent = it.speak;
      if (it.kind === 'wheel') { carry(it.load); stand({ a: -90, r: 0 }); if (PLATE[it.load[0]] && W.Image) { var im = new W.Image(); im.src = 'art/' + PLATE[it.load[0]] + '.jpg'; } }
      else if (it.kind === 'home') { Object.keys(MAP.paths).forEach(function (c) { paint(c, it.g.lit.indexOf(c) >= 0 ? 'pc-lit' : ''); }); it.g.fs.forEach(function (f) { if (it.g.done[f.id]) paint(it.g.homes[f.id], 'pc-in'); }); labels(); carry([it.f.id]); onMap(sea()); }
      else if (it.kind === 'turn') drawTurn();
      else if (it.kind === 'moon') { drawDots(it.x, it.from, it.i); hub(''); setMoon(startAt()); if (!SHOWN.moon && !scope) { SHOWN.moon = 1; hinting = true; tip('Drag the moon to where it falls, then press Here'); run(5200, null, hideHand); } }
      else drawDoes();
    }
    /* the moon starts where the last year was, in the year that is asked */
    function startAt() { return dateAt(degOf(utc(it.x.ds[it.i - 1].date)), it.x.ds[it.i].year); }
    function drawDoes() {
      var g = $('.pc-does'); g.className = 'pc-does';
      g.innerHTML = it.options.map(function (f, i) { return '<button type="button" class="pc-do" data-pc="do" data-id="' + esc(f.id) + '"><em aria-hidden="true">' + (i + 1) + '</em>' + disc(f.id) + '<span>' + esc(capital(DOES[f.id])) + '</span></button>'; }).join('');
      measure();
    }
    function report(right) {
      if (it.retry) { if (right) sfx('tap'); return; }
      asked++; if (right) firstRight++;
      if (typeof opts.answer === 'function') { try { opts.answer({ id: it.id, right: right, firstTry: true, skill: it.skill, objective: null, set: it.set, label: it.label, door: it.door }); } catch (e) {} }
    }
    function good(card, show) { doneN++; report(true); after(show || 0, function () { if (!dead) { feel('yes'); stage.right(card, next); } }); }
    function bad(card, show) { missed = true; doneN++; report(false); card.head = card.head || 'Not quite.'; after(show || 0, function () { if (!dead) { feel('oh'); stage.miss(card, next); } }); }

    /* a month is chosen: it changes at once, the elephant walks there and sets down what it carries */
    function place(m) {
      if (dead || !it || lock || stage.busy() || m < 0 || m > 11 || it.kind !== 'wheel') return;
      var t = null; tip(''); hideHand();
      if (it.times) {
        it.times.forEach(function (x, i) { if (x.indexOf(m) >= 0) t = i; });
        if (t != null && it.got.indexOf(t) >= 0) return;
        if (t != null) {
          it.got.push(t); it.times[t].forEach(function (k) { mark(k, 'pc-win'); }); focusM = -1; var o = $('.pc-over'); if (o) o.innerHTML = '';
          put(m, it.load); if (it.got.length < it.times.length) { sfx('tap'); walk({ a: mid(m), r: RT }, 240); live.textContent = MONTHS[m].long + ', ' + it.got.length + ' of ' + it.times.length; return; }
        }
      }
      lock = true; focusOn(-1);
      var ok = it.times ? t != null : it.win.indexOf(m) >= 0, id = it.load.length === 1 ? it.load[0] : null;
      if (ok) {
        (it.times ? [] : it.win).forEach(function (k) { mark(k, 'pc-win'); });
        walk({ a: mid(m), r: RT }, 260, function () { if (dead) return; carry([]); put(m, it.load); if (id) picture(id); good({ answer: it.answer, teach: it.teach, ms: it.bunch ? 2200 : 2800 }); });
      } else {
        mark(m, 'pc-no');
        /* then on to the right one, the short way round, so the child sees how far off it was */
        var near = it.win.slice().sort(function (a, b) { return Math.abs(((a - m + 18) % 12) - 6) - Math.abs(((b - m + 18) % 12) - 6); })[0], cardOf = it;
        walk({ a: mid(m), r: RT }, 240, function () {
          if (dead) return;
          bad({ head: 'Not quite. Not ' + MONTHS[m].long + '.', answer: it.answer, teach: it.teach });
          var hops = Math.abs(((near - m + 18) % 12) - 6);
          walk({ a: mid(near), r: RT }, 160 + 110 * hops, function () { if (dead || it !== cardOf) return; it.win.forEach(function (k) { mark(k, 'pc-win'); }); carry([]); shown(near, it.load); });
          if (still) return; it.win.forEach(function (k) { mark(k, 'pc-win'); });
        });
      }
    }
    /* after a miss the emblem is only shown in its month: it is the child's to place when it comes back */
    function shown(m, ids) { var keep = placed.map(function (l) { return l.slice(); }); put(m, ids); placed = keep; if (it.times) it.times.forEach(function (x) { x.forEach(function (k) { placed[k] = placed[k].filter(function (q) { return it.load.indexOf(q) < 0; }); }); }); }

    function takeHome(c, off) {
      if (dead || !it || lock || stage.busy() || it.kind !== 'home') return;
      var G = it.g, home = G.homes[it.f.id], f; hideHand();
      if (!c) { tip(off ? 'Tap one of the lit states' : ''); return; }
      f = G.fs.filter(function (x) { return G.homes[x.id] === c; })[0];
      if (c !== home && f && G.done[f.id]) { tip(stName(c) + ' has ' + f.name.split(' \u00b7 ')[0]); return; }
      if (c !== home && (it.f.states || []).indexOf(c) >= 0) { tip('Families in ' + stName(c) + ' keep it too. Look for another'); return; }
      lock = true; tip(''); curS = null;
      var stop = function (s) { var p = atState(s), w = Math.max(64, Math.min(118, box.w * 0.21)); return [p[0] > box.w * 0.72 ? p[0] - w * 0.75 : p[0] + w * 0.75, p[1] + w * 0.1]; };
      if (c === home) { paint(c, 'pc-ok'); goTo(stop(c), 340, function () { if (dead) return; carry([]); G.done[it.f.id] = 1; labels(); good({ answer: it.answer, teach: it.teach, ms: it.last ? 3600 : 2600 }); }); }
      else {
        paint(c, 'pc-no'); labels(); var was = it;
        goTo(stop(c), 300, function () {
          if (dead) return; bad({ head: 'Not quite. Not ' + stName(c) + '.', answer: it.answer, teach: it.teach });
          paint(home, 'pc-ok'); goTo(stop(home), 420, function () { if (dead || it !== was) return; carry([]); G.done[it.f.id] = 1; labels(); G.done[it.f.id] = 0; });
        });
      }
    }

    function here() {
      if (dead || !it || lock || stage.busy() || it.kind !== 'moon') return;
      lock = true; hideHand();
      var off = Math.round((moonT - it.right) / DAY), ok = Math.abs(off) <= HALF, you = moonDeg, to = degOf(it.right), same = it.i - 1 > it.from && it.by > 0 && step(it.x, it.i - 1) > 0;
      var land = function () {
        if (dead) return;
        drawDots(it.x, it.from, it.i + 1, it.i); var o = $('.pc-over'), p = pt(RD, you);
        if (o) o.innerHTML = ok ? '' : '<circle class="pc-you" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="15"/>';
        hub('<i>' + it.x.ds[it.i].year + '</i><b>' + esc(dayShort(it.right)) + '</b><b class="sm">' + esc(moved(it.by)) + '</b>');
        var card = { answer: dayText(it.right) + ', ' + moved(it.by, same), teach: it.teach, src: it.src, ms: 5200 };
        if (ok) good(card); else { card.head = 'Not quite. You put it on ' + dayText(moonT) + '.'; bad(card); }
      };
      if (still) { land(); return; }
      run(260, function (k) { drawMoonAt(you + (to - you) * k, CRESCENT); }, land);
    }

    function choose(id) {
      if (dead || !it || lock || stage.busy() || it.kind !== 'does') return;
      lock = true; var ok = id === it.f.id, g = $('.pc-does');
      $$('.pc-do').forEach(function (b) { var x = b.getAttribute('data-id'); if (x === it.f.id) b.classList.add('pc-win'); else if (x === id) b.classList.add('pc-no'); b.setAttribute('aria-disabled', 'true'); });
      after(140, function () {
        if (dead) return; g.classList.add('judged'); measure();
        if (ok) { put(windowOf(it.f)[0], windowOf(it.f).length < 12 ? [it.f.id] : []); good({ answer: it.answer, teach: it.teach, ms: 3400 }); }
        else bad({ head: 'Not quite. That is ' + BY[id].name.split(' \u00b7 ')[0] + '.', answer: capital(DOES[it.f.id]), teach: it.answer + '. ' + (it.more || it.teach) });
      });
    }

    /* ------------------------------------------------------------------ the last look: the year that was filled */
    function lastLook() {
      var any = placed.some(function (l) { return l.length; });
      if (scope || !asked || (mode !== 'chaand' && !any)) { end(); return; }
      lock = true; ended = true; root.setAttribute('data-end', '1'); stage.progress(1, 1); tip('');
      if (mode === 'chaand') { tenYears(); return; }
      setView('wheel'); ask.innerHTML = '<p class="pc-kick">Every festival in its month</p><div class="pc-row"><h2 class="pc-q">Your year</h2></div>'; ask.classList.remove('away'); measure();
      Object.keys(met).forEach(function (id) { var f = BY[id]; if (f && windowOf(f).length <= 2 && !placed.some(function (l) { return l.indexOf(id) >= 0; })) placed[windowOf(f)[0]].push(id); });
      drawSets('all'); carry([]); tour(end);
    }
    /* the elephant goes once round the year */
    function tour(fin) {
      stand({ a: -90, r: RT }); last = 0;
      if (still) { run(2200, null, fin); return; }
      var at = -1; ele.classList.add('walk');
      run(2300, function (k) { stand({ a: -90 + 360 * k, r: RT }); var m = Math.min(11, Math.floor(k * 12)); if (m !== at) { at = m; $$('.pc-got[data-m="' + m + '"]').forEach(function (e) { e.classList.remove('new'); void e.getBoundingClientRect(); e.classList.add('hop'); }); } }, function () { if (dead) return; if (ele) ele.classList.remove('walk'); feel('yes'); run(500, null, fin); });
    }
    /* ten years at once: one that follows the moon alone walks through the year, and Diwali stays in its season */
    function tenYears() {
      var a = HOLS.filter(function (x) { return x.moon; })[0], b = HOLS.filter(function (x) { return x.h.id === 'diwali'; })[0];
      if (!a || !b) { end(); return; }
      setView('moon'); hub('');
      ask.innerHTML = '<p class="pc-kick">' + a.ds[0].year + ' to ' + a.ds[a.ds.length - 1].year + '</p><div class="pc-row"><h2 class="pc-q long">' + esc(shortName(a.h)) + ' walks through the year. ' + esc(shortName(b.h)) + ' stays in its season.</h2></div>'; ask.classList.remove('away'); measure();
      var show = function (n) {
        var s = ''; for (var i = 0; i < n; i++) s += yearDot(utc(a.ds[i].date)) + yearDot(utc(b.ds[Math.min(i, b.ds.length - 1)].date), 'dv'); $('.pc-dates').innerHTML = s;
        hub('<i>' + esc(shortName(a.h)) + '</i><b>' + a.ds[n - 1].year + '</b>');
      };
      last = 0; var n = 0, N = a.ds.length;
      if (still) { show(N); run(2600, null, end); return; }
      run(2400, function (k) { var q = Math.max(1, Math.ceil(k * N)); if (q !== n) { n = q; show(n); } }, function () { run(1400, null, end); });
    }
    function end() {
      var pct = asked ? firstRight / asked : 0;
      finish({ win: asked > 0 && pct >= 0.5, score: firstRight, asked: asked, firstTryRight: firstRight, level: level,
        levelNext: asked ? (pct < 0.5 ? Math.max(1, level - 1) : pct >= 0.8 ? Math.min(5, level + 1) : level) : level });
    }

    /* ------------------------------------------------------------------ L5: my year. In this room only */
    var page = 0;
    function mine(m) {
      if (ended) return;
      it = { kind: 'mine', m: ((m % 12) + 12) % 12 }; page = 0; if (view !== 'wheel') setView('wheel');
      drawAsk(); clearMarks(); focusOn(it.m); measure(); carry([]);
      walk({ a: mid(it.m), r: RT }, 220); live.textContent = MONTHS[it.m].long + '. Which of these does your family keep?';
    }
    function tray() {
      var t = $('.pc-tray'); if (!t) { t = D.createElement('div'); t.className = 'pc-tray'; t.setAttribute('role', 'group'); root.appendChild(t); }
      if (!it || it.kind !== 'mine') { t.innerHTML = ''; return; }
      if (wide) { t.style.top = (ask.offsetHeight + 4) + 'px'; t.style.height = (H0 - ask.offsetHeight - 14) + 'px'; } else { t.style.top = ''; t.style.height = trayH + 'px'; }
      var w = (wide ? aw - 24 : W0 - 16), gap = wide ? 8 : 6, cw = 84, ch = H0 < 430 ? 78 : 88, cols = Math.max(3, Math.floor((w + gap) / (cw + gap))), rows = Math.max(1, Math.floor(((wide ? H0 - ask.offsetHeight - 14 : trayH - 10) + gap) / (ch + gap)));
      var all = order5(it.m), per = cols * rows, pages = 1, list = all;
      if (all.length > per) { pages = Math.ceil(all.length / (per - 1)); page = page % pages; list = all.slice(page * (per - 1), (page + 1) * (per - 1)); }
      t.setAttribute('aria-label', MONTHS[it.m].long);
      t.innerHTML = list.map(function (f) { return '<button type="button" class="pc-chip" data-pc="chip" data-id="' + esc(f.id) + '" aria-pressed="' + (placed[it.m].indexOf(f.id) >= 0) + '">' + disc(f.id) + '<span>' + esc(f.name.split(' \u00b7 ')[0].replace(/^Guru Gobind Singh /, '').replace(/ in India$/, '')) + '</span></button>'; }).join('') +
        (pages > 1 ? '<button type="button" class="pc-chip more" data-pc="more"><span class="pc-disc">+</span><span>More</span></button>' : '');
    }
    var ORD = {};
    function order5(m) { return ORD[m] || (ORD[m] = shuffle(FEST.filter(function (f) { return windowOf(f).indexOf(m) >= 0; })).concat(OWN)); }
    function toggle(id) {
      if (!it || it.kind !== 'mine') return;
      var l = placed[it.m], i = l.indexOf(id), b = $$('.pc-chip').filter(function (c) { return c.getAttribute('data-id') === id; })[0];
      if (i >= 0) l.splice(i, 1); else l.push(id);
      if (b) b.setAttribute('aria-pressed', i < 0 ? 'true' : 'false'); sfx('tap'); drawSets(i < 0 ? it.m : -1); tip('');
    }
    function ourYear() {
      if (ended) return; ended = true; root.setAttribute('data-end', '1'); tip('');
      var n = placed.reduce(function (a, l) { return a + l.length; }, 0), k = placed.filter(function (l) { return l.length; }).length;
      var fin = function () { finish({ win: false, asked: 0, firstTryRight: 0, level: level, levelNext: level, unscored: true, head: n ? 'Our year' : 'Ask your family', facts: n ? [{ n: n, t: n === 1 ? 'day we keep' : 'days we keep' }, { n: k, t: k === 1 ? 'month' : 'months' }] : [] }); };
      if (!n) { fin(); return; }
      it = null; clearMarks(); ask.innerHTML = '<p class="pc-kick">Every home keeps its own</p><div class="pc-row"><h2 class="pc-q">Our year</h2></div>'; measure(); tour(fin);
    }

    /* ------------------------------------------------------------------ hands: drag, tap, keys */
    function units(e) { var r = board.getBoundingClientRect(), k = r.width / 400; return [(e.clientX - r.left) / k - 200, (e.clientY - r.top) / k - 200]; }
    function polar(p) { return { r: Math.hypot(p[0], p[1]), a: Math.atan2(p[1], p[0]) * 180 / Math.PI }; }
    function monthOf(q, from) { return q.r < from || q.r > R1 + 34 ? -1 : (Math.floor((((q.a + 105) % 360) + 360) % 360 / 30)) % 12; }
    var drag = null;
    function pd(e) {
      if (e.button > 0 || !it || lock || stage.busy() || ended || e.target.closest('button')) return;
      if (it.kind === 'does') return;
      hideHand(); kb = false;
      if (it.kind === 'home') { var br = board.getBoundingClientRect(), near = Math.hypot(e.clientX - br.left - S0[0], e.clientY - br.top - S0[1]) < 56; drag = { id: e.pointerId, home: 1, ele: near, x: e.clientX, y: e.clientY }; if (!near) hot(e); }
      else {
        var q = polar(units(e)); drag = { id: e.pointerId, q: q, a: q.a, x: e.clientX, y: e.clientY, ele: q.r < R0 - 4 };
        if (it.kind === 'moon') { if (q.r < R0 - 6) { drag = null; return; } setMoon(dateAt(q.a, it.x.ds[it.i].year)); }
        else if (it.kind === 'turn') { if (it.k >= 3) { drag = null; return; } }
        else if (it.kind === 'wheel') { if (!drag.ele) focusOn(monthOf(q, R0 - 4)); }
      }
      try { board.setPointerCapture(e.pointerId); } catch (er) {}
      if (e.cancelable) e.preventDefault();
    }
    function hot(e) { var h = litAt(e.clientX, e.clientY).c; $$('.pc-st.pc-hot').forEach(function (s) { s.classList.remove('pc-hot'); }); if (h && !it.g.fs.some(function (f) { return it.g.done[f.id] && it.g.homes[f.id] === h; })) st(h).classList.add('pc-hot'); }
    function pmv(e) {
      if (!drag || e.pointerId !== drag.id || !it) return;
      if (drag.home) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) drag.go = true;
        if (drag.ele && drag.go) { var r = board.getBoundingClientRect(); onMap([e.clientX - r.left, e.clientY - r.top + 34], 0.8); }
        if (!drag.ele || drag.go) hot(e); return;
      }
      var q = polar(units(e)), d;
      if (it.kind === 'moon') { if (q.r > 40) setMoon(dateAt(q.a, it.x.ds[it.i].year)); }
      else if (it.kind === 'turn') {
        d = ((q.a - drag.a + 540) % 360) - 180; drag.a = q.a; if (lock || q.r < 30) return;
        turnTo(turnP + d / 350); if (turnP >= 0.985) { drag = null; turnOn(); }
      } else if (it.kind === 'wheel') {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) drag.go = true;
        if (drag.ele && drag.go) { if (walkJob) { walkJob.off = 1; walkJob = null; } stand({ a: q.a, r: Math.min(q.r, 108) }); }
        if (!drag.ele || drag.go) { d = monthOf(q, drag.ele ? 74 : R0 - 8); if (d !== focusM) focusOn(d); }
      }
    }
    function pup(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var g = drag; drag = null; if (!it) return;
      if (g.home) { $$('.pc-st.pc-hot').forEach(function (s) { s.classList.remove('pc-hot'); }); if (g.ele && !g.go) return; var h = litAt(e.clientX, e.clientY); takeHome(h.c, h.off); if (g.ele && !lock) goTo(sea(), 200); return; }
      if (it.kind === 'mine') { var m0 = monthOf(polar(units(e)), R0 - 8); if (m0 >= 0) { sfx('tap'); mine(m0); } return; }
      if (it.kind !== 'wheel') return;
      var m = monthOf(polar(units(e)), g.ele ? 74 : R0 - 8);
      if (g.ele && !g.go) m = -1;
      if (m >= 0) place(m); else { focusOn(-1); if (g.ele && g.go) walk({ a: P0.a, r: 0 }, 200); }
    }
    function pcl() { if (!drag) return; var g = drag; drag = null; $$('.pc-st.pc-hot').forEach(function (s) { s.classList.remove('pc-hot'); }); if (it && it.kind === 'home' && g.ele) goTo(sea(), 200); if (it && it.kind === 'wheel') { focusOn(-1); if (g.ele) walk({ a: P0.a, r: 0 }, 200); } }
    /* NO GHOST CLICK: a touch is answered when it lifts; the browser's own click after it could press Aage on the
       sheet that has just come up under the finger */
    function te(e) { if (e.cancelable && !(e.target.closest && e.target.closest('button'))) e.preventDefault(); }
    function click(e) {
      var b = e.target.closest && e.target.closest('[data-pc]'); if (!b || !root.contains(b)) return;
      var a = b.getAttribute('data-pc'); kb = e.detail === 0;
      if (a === 'do') choose(b.getAttribute('data-id'));
      else if (a === 'here') here();
      else if (a === 'turn') turnOn();
      else if (a === 'on') { if (it && it.kind === 'turn') next(); }
      else if (a === 'chip') toggle(b.getAttribute('data-id'));
      else if (a === 'more') { page++; tray(); }
      else if (a === 'done') ourYear();
    }
    function key(e) {
      if (dead || !host.isConnected || e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target, k = e.key, go = k === 'Enter' || k === ' ', dir = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (ended) { if (go && mode !== 'mera') { e.preventDefault(); if (!e.repeat) end(); } return; }
      if (!it || lock || stage.busy()) return;
      var ctl = t && t.closest && t.closest('button,a,summary'); if (ctl && go) return;      /* a control's own press */
      if (it.kind === 'wheel') {
        if (dir) { e.preventDefault(); kb = true; tip(''); hideHand(); focusOn(focusM < 0 ? (dir > 0 ? 0 : 11) : (focusM + dir + 12) % 12); walk({ a: mid(focusM), r: RT }, 130); live.textContent = MONTHS[focusM].long; }
        else if (go && focusM >= 0) { e.preventDefault(); if (!e.repeat) { kb = true; place(focusM); } }
      } else if (it.kind === 'home') {
        if (dir) { e.preventDefault(); var l = it.g.lit.slice().sort(function (a, b) { return MAP.anchors[a][1] - MAP.anchors[b][1]; }), i = l.indexOf(curS); curS = l[i < 0 ? (dir > 0 ? 0 : l.length - 1) : (i + dir + l.length) % l.length]; labels(); live.textContent = stName(curS); }
        else if (go && curS) { e.preventDefault(); if (!e.repeat) takeHome(curS); }
      } else if (it.kind === 'moon') {
        if (dir) { e.preventDefault(); hideHand(); moonBy(k === 'ArrowUp' ? 5 : k === 'ArrowDown' ? -5 : dir); }
        else if (go) { e.preventDefault(); if (!e.repeat) here(); }
      } else if (it.kind === 'turn') { if (go || k === 'ArrowRight') { e.preventDefault(); if (!e.repeat) turnOn(); } }
      else if (it.kind === 'does') {
        var o = $$('.pc-do'), c = o.indexOf(D.activeElement);
        if (/^[1-4]$/.test(k) && o[+k - 1]) { e.preventDefault(); choose(o[+k - 1].getAttribute('data-id')); }
        else if (dir) { e.preventDefault(); dir = k === 'ArrowDown' ? 2 : k === 'ArrowUp' ? -2 : dir; o[c < 0 ? 0 : Math.max(0, Math.min(3, c + dir))].focus({ preventScroll: true }); }
      } else if (it.kind === 'mine' && dir && !(ctl && ctl.classList.contains('pc-chip') && k !== 'ArrowRight' && k !== 'ArrowLeft')) { e.preventDefault(); mine(it.m + dir); }
    }

    /* the first time ever: what to do, said once, with the elephant leaning toward the year */
    var hinting = false;
    function hideHand() { if (hinting) { hinting = false; tip(''); } }
    function firstTime() {
      if (scope || SHOWN[mode] || (opts.met && opts.met.length && mode === 'kab')) return;
      SHOWN[mode] = 1;
      var t = { kab: 'Drag the elephant, or tap a month', mausam: 'Drag the elephant, or tap a month', mera: 'Tap a month, then what your family keeps in it' }[mode];
      if (t && !(mode === 'mera' && !wide)) { hinting = true; tip(t); run(5200, null, hideHand); }
    }

    board.addEventListener('pointerdown', pd); board.addEventListener('pointermove', pmv); board.addEventListener('pointerup', pup); board.addEventListener('pointercancel', pcl);
    board.addEventListener('touchend', te, { passive: false });
    host.addEventListener('click', click);
    D.addEventListener('keydown', key);
    D.addEventListener('visibilitychange', onVis);
    function teardown() {
      if (dead) return; dead = true;
      if (raf) W.cancelAnimationFrame(raf); jobs = [];
      D.removeEventListener('keydown', key); D.removeEventListener('visibilitychange', onVis);
      host.removeEventListener('click', click); host.classList.remove('pc-side');
      if (!opts.stage) stage.destroy();
    }

    stage.title(TITLE[mode][0], TITLE[mode][1]);
    if (mode !== 'mera' && !queue.length) {
      setView('wheel'); ask.innerHTML = '<h2 class="pc-q long">Nothing to ask here yet</h2>'; size();
      stage.show('<div class="gm-right"><p class="gm-teach">The dates this level needs have not loaded.</p><button type="button" class="btn gm-aage" data-gm="aage">Aage \u2192</button></div>', end);
      return teardown;
    }
    if (mode === 'mera') { setView('wheel'); it = { kind: 'mine', m: 0 }; size(); mine(0); } else { size(); next(); size(); }
    firstTime();
    var seen = '';
    stage.onRoom(function (r) {
      if (dead) return;
      var now = W.innerWidth + 'x' + W.innerHeight + ':' + root.clientWidth + 'x' + root.clientHeight;
      if (now !== seen) { seen = now; size(); }
      if (r.sheet) clearSheet();
    });
    return teardown;
  }

  W.IND_GAMES = W.IND_GAMES || [];
  W.IND_GAMES.push({
    id: 'panchang',
    name: 'Panchang',
    sub: 'turn the festival year',
    blurb: 'A twelve-month wheel and the festivals of every home — when they come, what families do, and your own year.',
    how: 'Drag the elephant to a month, or tap the month.',
    practised: 'The shape of the year: what comes when, where it is at home, and why the dates move.',
    icon: 'clock',
    minutes: 4,
    tag: 'Utsav',
    teaches: true,
    levels: ['when: the month', 'harvest and new year', 'the moon’s drift', 'what families do', 'my year (never marked)'],
    set: { of: 40, noun: 'days placed in the year' },
    review: true,
    /* OPENED BY THE OWNER BEFORE REVIEW (9 Oct 2026): still unsigned, open to every child */
    open: { to: 'everyone', by: 'owner', on: '2026-10-09', who: 'a reviewer from each festival\u2019s own tradition',
      why: 'Owner, 9 Oct 2026: \u201copen them all to everyone now, like the gita\u201d \u2014 the publisher\u2019s decision, never a reviewer\u2019s sign-off.' },
    c: '#c2563a',
    c2: '#e9a13b',
    engine: panchang
  });
})();
