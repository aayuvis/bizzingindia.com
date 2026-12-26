/* Bizzing India — SABHYATA (सभ्यता), the civilization game.

   An Age-of-Empires-shaped game rebuilt around this project's own rules (docs/16):

     · You win by CONNECTING, never conquering. Growth is lines and lights — routes
       between real places — and no boundary is drawn, coloured or moved, ever. The
       map underneath is one neutral terrain wash (CLAUDE.md, the boundary rules).
     · The enemy is VISMRITI, the Forgetting — the app's own grey mist. No people,
       no army, no faces. A place the mist takes falls ASLEEP; nothing is destroyed,
       and waking it back is the game.
     · Collaboration is a verb: events ask you to send grain down your own roads,
       and helping is always the profitable move.

   Content comes from data-sabhyata.js (real sites, projected coordinates, sourced
   facts). Registered in window.IND_GAMES like every Mela engine — host, done,
   teardown — and honours the house rules: full keyboard AND touch play,
   prefers-reduced-motion, no lives, no shaming.

   STORAGE. The app's Store seam lives inside app.js's closure and is not reachable
   from a Mela engine, so the save uses its own localStorage key with the same
   swallow-errors discipline. When the Vite migration makes the seam importable
   (docs/07 §1), this moves behind it — the snapshot shape is already seam-friendly.

   Plain script, no modules, no build. */

(function () {
  'use strict';

  var W = typeof window !== 'undefined' ? window : null;
  if (!W) return;
  var D = W.document || null;
  if (!D) return;

  /* v2: jobs, fog, explorers and kingdoms changed the save's meaning — a clean
     start at Dholavira is kinder than a half-migrated world (founder's call). */
  var SAVE_KEY = 'india.sabhyata.v2';
  /* A TURN IS THREE SECONDS. At one second the coins piled up faster than a child
     could decide what they meant — the numbers moved and the game did not. Every
     per-turn constant below reads as turns, so slowing the clock slowed the whole
     world by the same breath. */
  var TICK_MS = 3000;

  /* THE CLOCK IS A SETTING NOW, AND ONE OF ITS SETTINGS STOPS IT.
     Three seconds was the right answer to "the numbers move faster than a child can
     read them" and the wrong answer to "I am not making strategic decisions", because
     both have the same cause: a clock that runs whether or not anyone has decided
     anything. A world that moves on its own can only ever be reacted to — every
     quarrel, raid and lean season arrives as an interruption, and the player spends
     the game putting out fires they did not choose.

     SOCHNA — thinking — is the default: nothing happens until Agla Saal is pressed.
     That is the whole difference between a strategy game and a game of catch. The
     live speeds stay for anyone who wants the world breathing on its own, and the
     old three seconds is still one of them. */
  var SPEEDS = [
    { id: 'sochna',   name: 'Sochna',   ms: 0,    what: 'the world waits for you' },
    { id: 'slow',     name: 'Slow',     ms: 4500, what: 'a year every 4.5 seconds' },
    { id: 'standard', name: 'Standard', ms: 3000, what: 'a year every 3 seconds' },
    { id: 'quick',    name: 'Quick',    ms: 1800, what: 'a year every 1.8 seconds' }
  ];
  var SPEED_BY = {}; SPEEDS.forEach(function (x) { SPEED_BY[x.id] = x; });
  var SPEED_DEFAULT = 'sochna';

  /* ---- tuning, in one place ---- */
  var T = {
    /* a generous opening (master E.5): enough katha that the first city found can be woken
       the turn its road is built — S2, a child following only Mithu wakes a city in 10 turns */
    startRes:   { anna: 40, kala: 40, katha: 20 },
    growCost:   [0, 25, 60, 110, 170],   /* to reach level 2 · 3 · 4 · 5 (free when prosperity is full) */
    maxLevel:   5,
    routeCost:  30,                 /* kala */
    wakeCost:   35,                 /* katha */
    utsavCost:  { anna: 20, kala: 20 },
    utsavKatha: 40,
    utsavCd:    60,                 /* seconds */
    fadeIdle:   30,                 /* awake+unconnected seconds before fading starts */
    fadeLen:    25,                 /* fading seconds before sleep */
    eventEvery: 40,                 /* mean seconds between help events */
    eventAsk:   25,                 /* anna asked for */
    eventKatha: 30,                 /* katha earned by helping */
    eventLen:   20,                 /* seconds to answer */
    questMax:   3,                  /* live quest scrolls at once */
    questGap:   18,                 /* seconds between new scrolls appearing */
    reward: { carry: 40, road: 35, wake: 50, utsav: 35, riddle: 30, peace: 45, water: 30, store: 25 },  /* katha */

    negAfter:   75,                 /* seconds untouched before a city turns dusty (yields halve) */
    stepwellX:  3,                  /* stepwell stretches that */
    dispEvery:  50,                 /* seconds between quarrels */
    dispGrace:  75,                 /* unresolved this long and both towns start to fade */
    capCost:    { anna: 40, kala: 40 },
    monCost:    [ { anna: 40, kala: 40, katha: 20 },   /* monument cost by era */
                  { anna: 50, kala: 50, katha: 30 },
                  { anna: 60, kala: 60, katha: 40 },
                  { anna: 70, kala: 70, katha: 50 },
                  { anna: 80, kala: 80, katha: 60 },
                  { anna: 85, kala: 85, katha: 65 },
                  { anna: 90, kala: 90, katha: 70 },
                  { anna: 95, kala: 95, katha: 75 },
                  { anna: 100, kala: 100, katha: 80 },
                  { anna: 105, kala: 105, katha: 85 },
                  { anna: 110, kala: 110, katha: 90 },
                  { anna: 115, kala: 115, katha: 95 },
                  { anna: 120, kala: 120, katha: 100 } ],
    akalEvery:  70,                 /* seconds between droughts, somewhere (era 2+) */
    akalLen:    40,                 /* turns an akal holds unless a stepwell stands */
    quizPay:    10,                 /* gurukul trivia, own city */
    quizFarPay: 15,                 /* with Brahmi script, about other cities */
    quizCd:     25,                 /* seconds between questions per city */

    eat:        0.25,               /* anna per citizen per turn — the balance */
    /* RAKSHA — the defence of the realm, the game's new spine.
       Fewer raids, each one an event: dust on the horizon first, then the
       blow. What arrives has a STRENGTH; what meets it is the watch on the
       gate, the rampart, the fort, and whatever the neighbours can send down
       a road in time. Lose and the city is hurt in ways you can see. */
    raidEvery:  30,                 /* ticks between one threat and the next */
    warnTicks:  7,                  /* dust on the horizon before the blow */
    warnTower:  13,                 /* with a watchtower wonder, twice the warning */
    raidBase:   6,                  /* coins carried off at strength 1, before era */
    wallGuard:  2,                  /* a prakara is worth this many rakshaks */
    fortGuard:  4,                  /* a durg is worth this many */
    helpRange:  260,                /* map units a neighbour's rakshaks can march */
    keyWeight:  3,                  /* capital, seats and ports are hit this much more */
    sackSleep:  3,                  /* sackings a city can take before it sleeps */
    /* NOTHING GREAT IS INSTANT. Research and monuments now take time — the
       one change that turns paying into planning. Both run on their own
       clock, which keeps ticking while you stand in a city or the Vidya
       panel, so a build you started is a build you can watch. */
    techTicks:  8,                  /* base ticks to learn a thing (+2 an era) */
    techEra:    2,
    techSchool: 0.22,               /* each gurukul shortens it, to a floor */
    techFloor:  0.34,
    monTicks:   12,                 /* base ticks to raise a monument (+2 an era) */
    monEra:     2,
    monHand:    0.07,               /* each karigar in the city speeds the work */
    monFloor:   0.5,
    monStages:  3,                  /* foundation, walls, the top stone */
    heroAt:     3,                  /* city level where a great one may rise */
    exploreCost: 20,                /* anna — provisions for the road */
    exploreSpeed: 55,               /* map-units an explorer walks each turn */
    kingdomEra: 1,                  /* kingdoms begin with the janapadas */
    kingdomMin: 3                   /* cities (incl. the seat) a crown needs connected */
  };

  /* ==================================================================
     STYLE — injected once, scoped under .sab-
     ================================================================== */
  var CSS = [
    /* ============================== THE TOKENS — the stage's own (docs/33, docs/34; app/stage.js), day and night */
    '.sab-wrap{--g:#D8C08A;--g2:#E4D1A6;--g3:#C9AE72;--gi:#14161A;--btn:#14161A;--btn-t:#FFFDF8;--block:#FFFDF8;--edge:rgba(20,22,26,.2);--soft:rgba(20,22,26,.1);--ok:#8BE04E;--ok-t:#14161A;--no:#B3261E;--no-soft:#FFE0DA;--text:#14161A;--text2:#343A44;--muted:#50555F;--card:#FFFDF8;--card2:#F1EDE3;--mistc:#CFD2DA;--mist-t:#2C313B;--up:#1E6B2B;--down:#8A3B12;--line:rgba(20,22,26,.16);--accent:#14161A;--accent2:#8A5A00;--accent3:#1E6B2B;--warnb:#DED7F4;--warnt:#2E2456;--sun:#FFC233}',
    '.sab-wrap{font-family:var(--body,system-ui,sans-serif);color:var(--text);-webkit-tap-highlight-color:transparent;letter-spacing:0}',
    '[data-mode="night"] .sab-wrap{--g:#43371A;--g2:#554722;--g3:#332A13;--gi:#F7F5EF;--btn:#FFC233;--btn-t:#14161A;--block:#1D2127;--edge:rgba(0,0,0,.42);--soft:rgba(255,255,255,.13);--no:#FF9A8F;--no-soft:#4A2320;--text:#F7F5EF;--text2:#D9DCE2;--muted:#B9BEC8;--card:#1D2127;--card2:#2B3038;--mistc:#3A414B;--mist-t:#E3E6EC;--up:#A6E88A;--down:#FFB48F;--line:rgba(255,255,255,.18);--accent:#FFC233;--accent2:#FFD27A;--accent3:#A6E88A;--warnb:#3B3366;--warnt:#ECE6FF}',
    '.sab-wrap *,.sab-wrap *::before,.sab-wrap *::after{box-sizing:border-box}',
    '.sab-wrap [hidden],.sab-wrap[hidden]{display:none !important}',
    '.sab-wrap button{font-family:inherit;letter-spacing:0;text-transform:none}',
    '.sab-wrap :focus-visible{outline:3px solid var(--gi);outline-offset:3px}',
    '.sab-wrap .mono,.sab-wrap .tiny{font-family:inherit;letter-spacing:0;text-transform:none}',
    '.sab-wrap .tiny{font-size:14px;line-height:1.45;color:var(--muted)}',
    '.sab-wrap .mono{font-weight:800;font-size:14px;line-height:1.3;color:var(--muted)}',
    /* a sign: one drawn coin where the painters wrote one character. The character stays for a reader, at no size */
    '.si>img{display:block;width:100%;height:100%;object-fit:contain}',
    '.si{display:inline-block;width:1.3em;height:1.3em;vertical-align:-.27em;font-style:normal;flex:none}',
    '.si svg{display:block;width:100%;height:100%}',
    '.si u{position:absolute;width:0;height:0;overflow:hidden;font-size:0;text-decoration:none}',
    /* ============================== BUTTONS — one filled button on a screen, everything else a quiet block */
    '.sab-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:10px 20px;border:0;border-radius:18px;background:var(--card2);color:var(--text);font-weight:800;font-size:16px;line-height:1.2;text-align:center;cursor:pointer;transition:transform .15s}',
    '.sab-btn:active,.sab-act:active{transform:translateY(2px)}',
    '.sab-btn:disabled,.sab-act:disabled{opacity:.5;cursor:default;transform:none}',
    '.sab-btn.go{background:var(--btn);color:var(--btn-t);min-height:60px;padding:12px 26px;font-size:19px;font-weight:900;border-radius:20px;border-bottom:5px solid var(--edge)}',
    '.sab-act{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:48px;padding:8px 18px;border:0;border-radius:18px;background:var(--block);color:var(--text);font-weight:800;font-size:16px;line-height:1.15;cursor:pointer;transition:transform .15s}',
    '.sab-act.sq{width:48px;height:48px;padding:0;flex:none}',
    '.sab-tico{width:44px;height:44px;border-radius:16px;display:grid;place-items:center;flex:none;background:var(--soft);color:var(--text)}',
    '.sab-tico svg{width:26px;height:26px}',
    '.sab-badge{position:absolute;top:-6px;right:-4px;min-width:26px;height:26px;padding:0 7px;border-radius:13px;background:var(--sun);color:#14161A;font-weight:900;font-size:14px;line-height:26px;text-align:center}',
    '.sab-ib{display:grid;place-items:center;width:48px;height:48px;flex:none;border:0;border-radius:50%;background:var(--block);color:var(--text);cursor:pointer;padding:0;transition:transform .15s}',
    '.sab-ib:active{transform:translateY(2px)}',
    /* ============================== THE MAP, THE WHOLE WINDOW */
    'body.sab-mapfull,body.sab-full{overflow:hidden}',
    'body.sab-mapfull #gamehost,body.sab-full #gamehost{z-index:auto}',
    '.sab-wrap{position:fixed;top:0;right:0;bottom:0;left:0;z-index:70;margin:0;background:var(--g);--bar:76px;--dock:0px;--safe:env(safe-area-inset-bottom,0px)}',
    '.sab-side{display:contents}',
    '.sab-stage{position:absolute;top:0;right:0;bottom:0;left:0;overflow:hidden;background:#BFDDE2;touch-action:none}',
    '[data-mode="night"] .sab-stage{background:#1B2A3A}',
    '.sab-stage>svg{display:block;width:100%;height:100%}',
    /* the top band: the way out, the age, what you have, and the few doors */
    '.sab-bar{position:absolute;top:0;left:0;right:0;height:var(--bar);z-index:6;display:flex;align-items:center;gap:12px;padding:0 16px;background:var(--g);color:var(--gi)}',
    '.sab-exit{display:grid;place-items:center;width:48px;height:48px;flex:none;border:0;border-radius:50%;background:var(--block);color:var(--text);cursor:pointer;padding:0}',
    '.sab-exit span{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0}',
    '.sab-era{min-width:0}',
    '.sab-era b{display:block;font-weight:900;font-size:27px;line-height:1;letter-spacing:-.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.sab-era>span{display:block;margin-top:5px;font-weight:700;font-size:14px;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.sab-gap{flex:1 1 auto}',
    '.sab-res{display:flex;gap:8px;flex:none;min-width:0}',
    '.sab-chip{position:relative;display:inline-flex;align-items:center;gap:9px;min-height:52px;padding:4px 16px 4px 8px;border:0;border-radius:18px;background:var(--block);color:var(--text);font-weight:900;font-size:24px;line-height:1;letter-spacing:-.02em;white-space:nowrap;cursor:pointer;font-variant-numeric:tabular-nums}',
    '.sab-chip .si{width:36px;height:36px;vertical-align:0}',
    '.sab-chip small{font-weight:800;font-size:14px;letter-spacing:0;color:var(--up)}',
    '.sab-chip small.neg{color:var(--down)}',
    '.sab-chip small.cap{display:none}',
    '.sab-chip.full small.cap{display:inline;color:var(--down)}',
    '.sab-chip.sab-moved{animation:sabbump .42s ease-out}',
    '.sab-delta{position:absolute;right:8px;top:100%;z-index:3;margin-top:4px;padding:5px 10px;border-radius:12px;background:var(--btn);color:var(--btn-t);font-weight:900;font-size:16px;line-height:1;pointer-events:none;animation:sabdelta 1.7s ease-out forwards}',
    '@keyframes sabbump{0%{transform:scale(1)}40%{transform:scale(1.1)}100%{transform:scale(1)}}',
    '@keyframes sabdelta{0%{opacity:0;transform:translateY(-8px)}14%,74%{opacity:1;transform:none}100%{opacity:0;transform:translateY(6px)}}',
    '.sab-restless{background:var(--warnb);color:var(--warnt)}',
    '.sab-restless small{color:var(--warnt)}',
    '.sab-tabs{display:flex;gap:8px;flex:none}',
    '.sab-tab{position:relative;display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 16px 0 12px;border:0;border-radius:18px;background:var(--block);color:var(--text);font-weight:800;font-size:16px;cursor:pointer}',
    '.sab-tab[aria-pressed="true"]{background:var(--btn);color:var(--btn-t)}',
    '.sab-globals{display:flex;align-items:center;gap:8px;flex:none}',
    '.sab-ages{display:flex;align-items:center;gap:5px;flex:none;margin-left:6px}',
    '.sab-ages i{width:13px;height:13px;border-radius:50%;background:var(--soft)}',
    '.sab-ages i.q{background:var(--muted)}',
    '.sab-ages i.g{background:var(--sun)}',
    '.sab-ages i.now{width:19px;height:19px;background:var(--btn)}',
    '@media (max-width:1560px){.sab-ages{display:none}}',
    '.gm .sab-ages{display:none}',
    '.sab-more{position:absolute;top:calc(100% + 8px);right:16px;z-index:9;display:flex;flex-direction:column;gap:8px;width:280px;padding:14px;border-radius:24px;border-bottom:6px solid var(--edge);background:var(--block)}',
    '.sab-more .sab-act{justify-content:flex-start;background:var(--card2);width:100%}',
    '.sab-more .sab-speed{min-height:48px;width:100%;padding:0 14px;border:0;border-radius:18px;background:var(--card2);color:var(--text);font:800 16px/1.2 inherit;font-family:inherit}',
    /* MITHU, ONE LINE AT A TIME: what he says, and the one tap that does it */
    '.sab-coach{position:absolute;left:16px;bottom:16px;z-index:5;width:min(430px,30vw);display:flex;flex-direction:column;gap:8px;pointer-events:none}',
    '.sab-coach>*{pointer-events:auto}',
    '.sab-goal{display:flex;flex-wrap:wrap;gap:6px;align-items:center;order:-1}',
    '.sab-goal .sab-ghead{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0}',
    '.sab-gchip{display:inline-flex;align-items:center;gap:6px;min-height:34px;padding:4px 13px 4px 5px;border-radius:17px;background:var(--block);color:var(--text);font-weight:800;font-size:15px;line-height:1.1}',
    '.sab-gchip .si{width:24px;height:24px;vertical-align:0}',
    '.sab-gchip.ok{background:var(--ok);color:var(--ok-t);padding-left:8px}',
    '.sab-gchip.ok .si{width:18px;height:18px}',
    '.sab-gchip.pad{padding-left:13px}',
    '.sab-gchip b{font-weight:900}',
    '.sab-gnext{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0}',
    '.sab-advise{display:flex}',
    '.sab-advise>.sab-btn{display:none}',
    '.sab-advisebtn{flex:1;display:flex;align-items:center;gap:12px;min-height:88px;padding:10px 14px 10px 10px;border:0;border-radius:24px;border-bottom:6px solid var(--edge);background:var(--block);color:var(--text);text-align:left;cursor:pointer;transition:transform .15s}',
    '.sab-advisebtn:active{transform:translateY(2px)}',
    '.sab-advisebtn .face{width:64px;height:64px;flex:none;object-fit:contain}',
    '.sab-advisebtn .tx{flex:1;min-width:0;font-weight:700;font-size:16px;line-height:1.25;color:var(--text2)}',
    '.sab-advisebtn .sab-doit{display:block;margin-bottom:3px;font-weight:900;font-size:21px;line-height:1.08;letter-spacing:-.02em;color:var(--text)}',
    '.sab-advisebtn .ar{width:44px;height:44px;flex:none;display:grid;place-items:center;border-radius:50%;background:var(--soft)}',
    '.sab-guide{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0;margin:0}',
    /* the turn: the one filled button, and it says what the year will bring */
    '#sab-turn{position:fixed;right:16px;bottom:16px;z-index:8;min-width:224px;min-height:88px;padding:12px 26px 10px;border-radius:26px;border-bottom:6px solid var(--edge);background:var(--btn);color:var(--btn-t)}',
    '#sab-turn .lbl{display:flex;flex-direction:column;align-items:center;gap:7px;font-weight:900;font-size:27px;line-height:1;letter-spacing:-.03em;white-space:nowrap}',
    '#sab-turn .lbl em{display:flex;gap:10px;font-style:normal;font-weight:800;font-size:15px;letter-spacing:0;font-variant-numeric:tabular-nums}',
    '#sab-turn .si{width:20px;height:20px;vertical-align:-.3em;margin-left:3px}',
    '.sab-now{position:fixed;right:16px;bottom:116px;z-index:8;display:flex;flex-direction:column;align-items:flex-end;gap:10px}',
    '#sab-next{min-width:0;height:52px;width:auto;padding:0 16px 0 18px;border-radius:26px;background:var(--sun);color:#14161A;font-weight:900;font-size:17px;gap:8px}',
    '#sab-next:disabled{display:none}',
    '[data-mode="night"] #sab-next{background:var(--block);color:var(--sun)}',
    '#sab-adv{min-height:60px;background:var(--ok);color:var(--ok-t);font-size:19px;font-weight:900;border-bottom:5px solid var(--edge)}',
    '#sab-adv em{font-style:normal;font-size:15px;margin-left:8px}',
    '.sab-zoom{position:fixed;right:16px;top:calc(var(--bar) + var(--demo,0px) + 16px);z-index:4;display:flex;flex-direction:column;gap:8px}',
    '.sab-zoom .sab-btn{width:48px;height:48px;min-height:48px;padding:0;border-radius:50%;background:var(--block)}',
    /* what wants you, worst first: a colour for a warning, and it is never red */
    '.sab-rail{position:absolute;right:16px;bottom:252px;z-index:5;width:min(300px,20vw);display:flex;flex-direction:column;gap:8px}',
    '.sab-railrow{display:flex;border-radius:18px;background:var(--block);color:var(--text);overflow:hidden;animation:sabslide .25s ease-out}',
    '.sab-railgo{flex:1;min-width:0;min-height:52px;padding:8px 4px 8px 12px;border:0;background:none;color:inherit;font-weight:800;font-size:15px;line-height:1.25;text-align:left;cursor:pointer}',
    '.sab-railgo .si{width:26px;height:26px;margin-right:4px;vertical-align:-.5em}',
    '.sab-railx{width:44px;flex:none;border:0;background:none;color:inherit;font-weight:800;font-size:22px;line-height:1;cursor:pointer}',
    '.sab-railrow.p0,.sab-railrow.p0 .sab-railgo{background:var(--warnb);color:var(--warnt)}',
    '@keyframes sabslide{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}',
    /* what just happened, said once under the band and then gone */
    '.sab-strip{position:absolute;left:50%;top:calc(var(--bar) + 12px);transform:translateX(-50%);z-index:5;display:flex;flex-direction:column;align-items:center;gap:8px;max-width:min(620px,calc(100% - 640px));pointer-events:none}',
    '.sab-feed{margin:0;padding:11px 18px;border-radius:20px;background:var(--block);color:var(--text);font-weight:700;font-size:16px;line-height:1.3;text-align:center;transition:opacity .3s}',
    '.sab-feed:empty,.sab-reportslot:empty{display:none}',
    '.sab-feed .si{width:20px;height:20px}',
    '.sab-feed.mist{background:var(--mistc);color:var(--mist-t)}',
    '.sab-strip.gone .sab-feed{opacity:0}',
    '.sab-report{display:inline-flex;align-items:center;flex-wrap:wrap;justify-content:center;gap:4px 10px;min-height:44px;padding:8px 18px;border:0;border-radius:20px;background:var(--block);color:var(--text);font-weight:700;font-size:15px;line-height:1.3;cursor:pointer;pointer-events:auto}',
    '.sab-report i{font-style:normal;font-weight:900}',
    '.sab-report b{font-weight:900}',
    '.sab-report .si{width:20px;height:20px}',
    '.sab-report .up{color:var(--up)}',
    '.sab-report .dn{color:var(--down)}',
    /* the places awake, on a wide screen */
    '.sab-realm{position:absolute;left:16px;top:calc(var(--bar) + 16px);z-index:5;width:260px;max-height:calc(100% - var(--bar) - 210px);overflow:auto;scrollbar-width:none;display:flex;flex-direction:column;gap:6px;padding:14px;border-radius:24px;border-bottom:6px solid var(--edge);background:var(--block)}',
    '.sab-realm::-webkit-scrollbar{display:none}',
    '.sab-realmhd{margin:0 0 4px 4px;font-weight:900;font-size:19px;letter-spacing:-.02em;line-height:1.1;color:var(--text)}',
    '.sab-realmrow{display:grid;grid-template-columns:44px 1fr auto;grid-template-rows:auto auto;column-gap:10px;align-items:center;min-height:56px;padding:6px 10px 6px 6px;border:0;border-radius:16px;background:var(--card2);color:var(--text);text-align:left;cursor:pointer}',
    '.sab-realmrow img{grid-row:1/3;width:44px;height:40px;object-fit:contain}',
    '.sab-realmrow b{align-self:end;font-weight:900;font-size:16px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.sab-realmrow i{grid-column:3;grid-row:1/3;font-style:normal;font-weight:900;font-size:20px;line-height:1;color:var(--text)}',
    '.sab-realmrow s{grid-column:2;align-self:start;margin-top:2px;text-decoration:none;font-weight:700;font-size:13px;line-height:1.2;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.sab-realmasleep{margin:4px 4px 0;font-weight:700;font-size:14px;line-height:1.35;color:var(--muted)}',
    /* the chosen place */
    '.sab-tray{position:absolute;left:16px;bottom:16px;z-index:7;width:min(560px,calc(100% - 280px));display:flex;flex-wrap:wrap;gap:8px;padding:18px;border-radius:28px;border-bottom:6px solid var(--edge);background:var(--block);animation:sabrisein .22s ease-out}',
    '@keyframes sabrisein{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}',
    '.sab-tray .sab-who{flex:1 0 100%;padding-right:56px}',
    '.sab-who b{display:block;font-weight:900;font-size:30px;line-height:1;letter-spacing:-.035em}',
    '.sab-who span{display:block;margin-top:6px;font-weight:700;font-size:15px;line-height:1.3;color:var(--muted)}',
    '.sab-who .si{width:20px;height:20px}',
    '.sab-tray .sab-act{flex:1 1 0;min-width:92px;min-height:84px;flex-direction:column;gap:6px;padding:10px 6px;background:var(--card2);font-size:15px}',
    '.sab-tray .sab-act .sab-tico{width:34px;height:34px;border-radius:0;background:none}',
    '.sab-tray .sab-act .lbl{display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center}',
    '.sab-tray .sab-act .lbl em{font-style:normal;font-weight:700;font-size:13px;line-height:1.2;color:var(--muted)}',
    '.sab-tray .sab-act .lbl .si{width:18px;height:18px}',
    '.sab-tray .sab-act.go{background:var(--ok);color:var(--ok-t)}',
    '.sab-tray .sab-act.go .lbl em{color:var(--ok-t)}',
    '.sab-tray .sab-act.go .sab-tico{color:var(--ok-t)}',
    '.sab-tray .sab-act.sq{position:absolute;top:14px;right:14px;width:44px;min-width:44px;height:44px;min-height:44px;border-radius:50%;padding:0;flex:none}',
    '.sab-enter{order:-1;flex:1 0 100%;display:flex;align-items:center;gap:12px;min-height:68px;padding:8px 20px 8px 12px;border:0;border-radius:22px;border-bottom:5px solid var(--edge);background:var(--btn);color:var(--btn-t);font-weight:900;font-size:22px;letter-spacing:-.02em;text-align:left;cursor:pointer}',
    '.sab-tray .sab-who{order:-2}',
    '.sab-enter .sab-tico{background:none;color:inherit}',
    '.sab-enter .lbl{flex:1;display:flex;flex-direction:column;gap:3px}',
    '.sab-enter .lbl em{font-style:normal;font-weight:700;font-size:14px;letter-spacing:0}',
    '.sab-help{display:none}',
    /* ============================== THE LAND ON THE MAP: one wash, no line inside it, nothing on it that moves */
    '.sab-terr{fill:#EBD59C;stroke:#EBD59C;stroke-width:1.2;pointer-events:none}',
    '[data-mode="night"] .sab-terr{fill:#5C5230;stroke:#5C5230}',
    '.sab-river{fill:none;stroke:#6FB7D0;stroke-width:3px;vector-effect:non-scaling-stroke;stroke-linecap:round;pointer-events:none}',
    '[data-mode="night"] .sab-river{stroke:#3F6E88}',
    '.sab-bed{fill:none;stroke:#FFFDF8;stroke-width:9px;vector-effect:non-scaling-stroke;stroke-linecap:round}',
    '.sab-route{fill:none;stroke:#B4713A;stroke-width:5px;vector-effect:non-scaling-stroke;stroke-linecap:round}',
    '.sab-route.asked{stroke:#E8590C}',
    '.sab-site{cursor:pointer;pointer-events:none;outline:none}',
    '.sab-site .hit{pointer-events:all}',
    '.sab-site .halo{display:none}',
    '.sab-site.sel .halo,.sab-site.kbd .halo,.sab-site:focus-visible .halo{display:inline;fill:#FFC233;stroke:none;opacity:.95}',
    '.sab-site.kbd .halo,.sab-site:focus-visible .halo{fill:#FFFDF8;stroke:#14161A;stroke-width:3}',
    '.sab-site.asleep .sab-cityimg{opacity:.62;filter:grayscale(1)}',
    '.sab-site.dustyv .sab-cityimg,.sab-site.fading .sab-cityimg{filter:grayscale(.55)}',
    '.sab-lab rect{fill:#FFFDF8}',
    '.sab-lab text{fill:#14161A;font-weight:900;font-size:16px;letter-spacing:-.01em;font-family:var(--body,system-ui,sans-serif)}',
    '.sab-site.asleep .sab-lab rect{fill:#E3E5EB}',
    '.sab-site.sel .sab-lab rect{fill:#FFC233}',
    '.sab-mk{pointer-events:none}',
    '.sab-mist{pointer-events:none}',
    '#sab-fogrect{fill:#CDD1D9}',
    '[data-mode="night"] #sab-fogrect{fill:#272D38}',
    '.sab-cloud path{fill:#E9EBF0}',
    '[data-mode="night"] .sab-cloud path{fill:#343B48}',
    '.sab-cloud{animation:sabcloud 34s ease-in-out infinite alternate}',
    '.sab-cloud.b{animation-duration:47s;animation-direction:alternate-reverse}',
    '@keyframes sabcloud{from{transform:translateX(-26px)}to{transform:translateX(26px)}}',
    '.sab-exwalk image{animation:sabbob 1s ease-in-out infinite}',
    '@keyframes sabbob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2.5px)}}',
    '.sab-ringfx{fill:none;stroke:#FFC233;stroke-width:5;animation:sabringfx .9s ease-out forwards}',
    '@keyframes sabringfx{from{opacity:1;transform:scale(.3)}to{opacity:0;transform:scale(2.4)}}',
    '.sab-diya{animation:sabdiya 1.6s ease-out forwards}',
    '@keyframes sabdiya{from{opacity:1;transform:translateY(0) scale(1)}to{opacity:0;transform:translateY(-60px) scale(.8)}}',
    '.sab-swirl{animation:sabswirl 1.8s ease-in-out forwards}',
    '@keyframes sabswirl{0%{opacity:0;transform:scale(.4)}30%{opacity:.8}100%{opacity:0;transform:scale(1.5)}}',
    '.sab-o1{stop-color:#F1E8D0}',
    '.sab-o2{stop-color:#9FD2DF}',
    '[data-mode="night"] .sab-o1{stop-color:#2B2A26}',
    '[data-mode="night"] .sab-o2{stop-color:#1B3346}',
    '.sab-era i{font-style:normal}',
    /* ============================== THE CARD — a sheet that comes up on a phone, a solid block in the middle on a desk */
    '.sab-over{position:fixed;top:0;right:0;bottom:0;left:0;z-index:80;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(20,22,26,.6);overflow:auto;overscroll-behavior:contain}',
    '.sab-card{position:relative;width:100%;max-width:560px;max-height:100%;overflow:auto;scrollbar-width:none;margin:auto;padding:28px;border-radius:30px;background:var(--card);color:var(--text);animation:sabrisein .22s ease-out}',
    '.sab-card::-webkit-scrollbar{display:none}',
    '.sab-card.w1{max-width:620px}',
    '.sab-card.w2{max-width:1000px}',
    '.sab-card h3{margin:2px 0 12px;font-weight:900;font-size:36px;line-height:1;letter-spacing:-.035em;text-wrap:balance}',
    '.sab-card h4{margin:14px 0 6px;font-weight:900;font-size:20px;line-height:1.1;letter-spacing:-.02em}',
    '.sab-card p{margin:0 0 12px;font-size:17px;line-height:1.45;color:var(--text2);text-wrap:pretty}',
    '.sab-card p.tiny{font-size:15px;color:var(--muted)}',
    '.sab-card p b,.sab-card p strong{color:var(--text)}',
    '.sab-card .row{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}',
    '.sab-card .row .sab-btn{flex:1 1 180px}',
    '.sab-card .row .sab-btn.go{flex:2 1 220px}',
    '.sab-cardart{display:block;width:calc(100% + 56px);max-width:none;margin:-28px -28px 20px;height:min(230px,22vh);object-fit:cover;border-radius:30px 30px 0 0}',
    '.sab-cbadge2{display:inline-block;margin:0 0 8px;font-weight:800;font-size:14px;line-height:1.3;color:var(--muted)}',
    '.sab-cbadge2 .si{width:22px;height:22px}',
    '.sab-made{display:inline-block;padding:3px 9px;border-radius:9px;background:var(--card2);color:var(--muted);font-weight:700;font-size:13px;line-height:1.3}',
    '.sab-unchecked{display:block;margin:0 0 12px;font-style:normal;font-weight:700;font-size:14px;line-height:1.4;color:var(--muted)}',
    /* a fact: its first line, and the rest of it behind "Know more" */
    '.sab-cfactbox,.sab-cfact{margin:0 0 12px;padding:16px 18px;border-radius:20px;background:var(--card2);color:var(--text)}',
    '.sab-card .row+.sab-cfactbox{margin-top:16px}',
    '.sab-cfactbox p,.sab-cfact,.sab-cfact p{margin:0;font-size:16px;line-height:1.45;color:var(--text)}',
    '.sab-cfact{line-height:1.45}',
    '.sab-cfactbox details,.sab-cfact details{margin-top:4px}',
    '.sab-cfactbox summary,.sab-cfact summary,.sab-know summary{display:inline-flex;align-items:center;min-height:44px;font-weight:900;font-size:16px;color:var(--text);cursor:pointer;list-style:none;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:2px}',
    '.sab-cfactbox summary::-webkit-details-marker,.sab-cfact summary::-webkit-details-marker,.sab-know summary::-webkit-details-marker{display:none}',
    '.sab-csrc{margin-top:8px !important;font-weight:700;font-size:14px !important;line-height:1.4 !important;color:var(--muted) !important}',
    '.sab-know{margin:0 0 4px}',
    /* the story: a face, a few big words */
    '.sab-beat{display:flex;gap:18px;align-items:flex-start;margin-bottom:14px}',
    '.sab-beat>div:first-child,.sab-camphead>div:first-child{flex:none;margin:0 !important}',
    '.sab-beat>div:last-child,.sab-camphead>div:last-child{flex:1;min-width:0}',
    '.sab-say{margin:6px 0 0 !important;font-weight:800;font-size:23px !important;line-height:1.24 !important;letter-spacing:-.015em;color:var(--text) !important}',
    '.sab-riddleq{margin:6px 0 0 !important;font-weight:900;font-size:27px !important;line-height:1.14 !important;letter-spacing:-.025em;color:var(--text) !important}',
    '.sab-riddleq b{font-weight:900}',
    '.sab-told{padding:14px 18px;border-radius:20px;background:var(--mistc);color:var(--mist-t) !important;font-weight:700}',
    '.sab-gface{width:84px;height:84px;display:grid;place-items:center;border-radius:28px;background:var(--sun);color:#14161A;font-weight:900;font-size:44px;line-height:1}',
    '.sab-camphead{display:flex;gap:18px;align-items:center;margin-bottom:12px}',
    '.sab-camphead h3{margin:4px 0 6px}',
    '.sab-hook{font-weight:800;font-size:21px !important;line-height:1.28 !important;letter-spacing:-.01em;color:var(--text) !important}',
    '.sab-guidecard{display:flex;gap:14px;align-items:center;margin:0 0 12px;padding:14px 16px;border-radius:22px;background:var(--card2)}',
    '.sab-guidecard .sab-gface{width:64px;height:64px;border-radius:22px;font-size:34px;flex:none}',
    '.sab-guidecard b{font-weight:900;font-size:19px}',
    '.sab-guidecard p{margin:4px 0 0;font-size:15px;line-height:1.35}',
    '.sab-goalline{padding:14px 18px;border-radius:20px;background:var(--g2);color:var(--gi) !important;font-weight:700}',
    '.sab-goalline b{color:inherit !important}',
    '.sab-goalline span{display:block;margin-top:4px;font-weight:700;font-size:15px}',
    '.sab-ropts{display:grid;gap:10px;margin-top:18px}',
    '.sab-ropt{justify-content:flex-start;min-height:68px;padding:12px 20px 12px 12px;border-radius:22px;background:var(--card2);border-bottom:5px solid var(--edge);font-size:19px;text-align:left}',
    '.sab-ropt i{width:42px;height:42px;flex:none;display:grid;place-items:center;border-radius:14px;background:var(--card);font-style:normal;font-weight:900;font-size:18px}',
    '[class].gm-miss.sab-miss{position:static;margin:0;border:0;box-shadow:none;animation:none;padding:20px;border-radius:24px;background:var(--no-soft);color:var(--text);font-size:18px;line-height:1.35}',
    '.sab-miss>b{color:var(--no);font-weight:900}',
    '.sab-miss .gm-ans{display:block;margin:4px 0 8px;font-weight:900;font-size:28px;line-height:1.08;letter-spacing:-.025em}',
    '.sab-miss .gm-teach{margin:0 0 8px;font-size:16px;line-height:1.42;color:var(--text)}',
    '.sab-miss .gm-teach.sab-csrc{color:var(--text2) !important}',
    '.sab-miss .gm-aage{margin-top:10px;width:100%}',
    '.sab-yes{display:flex;align-items:center;gap:16px;margin:0 0 14px;padding:18px 20px;border-radius:24px;background:var(--ok);color:var(--ok-t)}',
    '.sab-yes b{display:block;font-weight:900;font-size:30px;line-height:1.05;letter-spacing:-.03em}',
    '.sab-yes span{display:block;margin-top:5px;font-weight:800;font-size:17px}',
    '.sab-coinline{margin-top:10px !important}',
    '.sab-heroface{width:110px;height:120px;object-fit:contain;float:right;margin:0 0 8px 14px}',
    '.sab-log{list-style:none;margin:0 0 16px;padding:0;display:grid;gap:6px}',
    '.sab-log li{padding:11px 14px;border-radius:16px;background:var(--card2);font-weight:700;font-size:15px;line-height:1.35;color:var(--text2)}',
    '.sab-log li b{font-weight:900;color:var(--text);margin-right:6px}',
    '.sab-gain{font-weight:900 !important;font-size:19px !important;color:var(--text) !important}',
    '.sab-or{margin:22px 0 0 !important;font-weight:800;color:var(--text) !important}',
    '.sab-ropt span b{display:block;font-weight:900;font-size:19px;line-height:1.15}',
    '.sab-ropt span small{display:block;margin-top:4px;font-weight:700;font-size:15px;line-height:1.3;color:var(--muted)}',
    '.sab-card .sab-works{grid-template-columns:1fr;margin-bottom:14px}',
    '.sab-card .sab-work{background:var(--card2);border-bottom:0}',
    '.sab-card .sab-work .mk{background:var(--card)}',
    '.sab-brk{padding:12px 0;border-bottom:2px solid var(--soft)}',
    '.sab-brk b{display:block;font-weight:900;font-size:19px;line-height:1.2}',
    '.sab-brk span{display:block;font-size:15px;font-weight:700;color:var(--muted);line-height:1.4}',
    '.sab-brk i{font-style:normal}',
    /* the opening: a picture, a name, one big button */
    '.sab-over.open{padding:0;background:var(--g);display:block;overflow:auto}',
    '.sab-over.open .sab-card{max-width:none;min-height:100%;max-height:none;margin:0;padding:0;border-radius:0;background:var(--g);color:var(--gi);display:grid;grid-template-columns:1.15fr 1fr;animation:none;overflow:visible}',
    '.sab-opic{position:relative;overflow:hidden;min-height:260px;background:var(--g3)}',
    '.sab-opic .k{position:absolute;left:0;top:0;transform-origin:0 0}',
    '.sab-opic .mithu{position:absolute;right:5%;bottom:-2%;width:clamp(150px,19vw,280px)}',
    '.sab-opic .pic{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;transform:scale(1.1)}',
    '.sab-modes2.one{grid-template-columns:1fr}',
    '.sab-modebtn.q{min-height:72px;grid-template-columns:1fr}',
    '.sab-modebtn.q b{font-size:20px}',
    '.sab-lampline{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px}',
    '.sab-lampline>b{font-weight:800;font-size:16px}',
    '.sab-mface{flex:none}',
    '.sab-mface img{display:block;width:100%;height:auto}',
    '.sab-cardart{object-position:50% 40%}',
    '.sab-cardart.asleep{filter:grayscale(1) brightness(1.08)}',
    '.sab-cardart.woke{animation:sabwake 1s ease-out}',
    '@keyframes sabwake{0%,20%{filter:grayscale(1) brightness(1.1)}100%{filter:none}}',
    '.sab-woke{display:flex;align-items:center;gap:12px}',
    '.sab-woke svg{flex:none;animation:sabflame .5s cubic-bezier(.2,.9,.3,1.25) both .3s;transform-origin:50% 80%}',
    '.sab-resface .si{width:84px;height:84px}',
    '.sab-over.lit .sab-know{width:100%}',
    '.sab-over.lit .sab-know p{color:var(--gi)}',
    '.sab-over.lit .sab-souv .sab-know p{color:var(--text2)}',
    '.sab-otop{position:absolute;top:14px;right:16px;left:16px;z-index:3;display:flex;justify-content:space-between;pointer-events:none}',
    '.sab-otop>*{pointer-events:auto}',
    '.sab-ot{display:flex;flex-direction:column;justify-content:center;gap:14px;padding:84px clamp(24px,4.5vw,72px) 32px}',
    '.sab-ot h1{margin:0;font-weight:900;font-size:clamp(48px,5.6vw,84px);line-height:.9;letter-spacing:-.055em}',
    '.sab-ot .one{margin:0 0 6px;font-weight:700;font-size:20px;line-height:1.35;color:var(--gi)}',
    '.sab-modes{display:grid;gap:12px;margin:0}',
    '.sab-modebtn{display:grid;grid-template-columns:1fr auto;align-items:center;gap:2px 14px;width:100%;min-height:76px;padding:14px 20px;border-radius:24px;border-bottom:6px solid var(--edge);background:var(--block);text-align:left}',
    '.sab-modebtn b{font-weight:900;font-size:23px;line-height:1.05;letter-spacing:-.025em}',
    '.sab-modebtn span{grid-column:1;font-weight:700;font-size:15px;line-height:1.35;color:var(--muted)}',
    '.sab-modebtn .ar{grid-column:2;grid-row:1/3;width:48px;height:48px;display:grid;place-items:center;border-radius:50%;background:var(--soft);color:inherit}',
    '.sab-modebtn.go{min-height:116px;padding:20px 24px;border-radius:28px;background:var(--btn);color:var(--btn-t)}',
    '.sab-modebtn.go b{font-size:34px;letter-spacing:-.035em}',
    '.sab-modebtn.go span{color:var(--btn-t);font-size:16px}',
    '.sab-modebtn.go .ar{background:var(--btn-t);color:var(--btn);width:60px;height:60px}',
    '.sab-lamps{display:flex;flex-wrap:wrap;gap:5px;align-items:center}',
    '.sab-lamps i{width:26px;height:26px;display:block}',
    '.sab-lamps i svg{display:block;width:100%;height:100%}',
    '.sab-lamps b{margin-left:8px;font-weight:800;font-size:16px}',
    '.sab-modes2{display:grid;grid-template-columns:1fr 1fr;gap:12px}',
    '.sab-bandline{margin:0;font-weight:700;font-size:14px !important;line-height:1.4;color:var(--gi) !important}',
    /* a lamp is lit: the whole screen, the flame first */
    '.sab-over.lit{padding:0;background:var(--g);display:block;overflow:auto}',
    '.sab-over.lit .sab-card{max-width:760px;max-height:none;min-height:100%;margin:0 auto;padding:28px 24px 32px;border-radius:0;background:var(--g);color:var(--gi);text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;animation:none}',
    '.sab-over.lit h3{font-size:clamp(44px,7vw,76px);line-height:.92;letter-spacing:-.05em;margin:8px 0 10px;color:var(--gi)}',
    '.sab-over.lit p{color:var(--gi)}',
    '.sab-flame{position:relative;width:200px;height:200px;margin:0 auto}',
    '.sab-flame svg{display:block;width:100%;height:100%}',
    '.sab-flame .f{transform-origin:50% 62%;animation:sabflame .7s cubic-bezier(.2,.9,.3,1.25) both .15s}',
    '.sab-flame .r{transform-origin:50% 40%;animation:sabglowup .7s ease-out both .25s}',
    '@keyframes sabflame{from{transform:scale(0)}to{transform:none}}',
    '@keyframes sabglowup{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:none}}',
    '.sab-over.lit .sab-lamps{justify-content:center;margin:4px 0 14px}',
    '.sab-over.lit .sab-lamps i{width:36px;height:36px}',
    '.sab-over.lit .sab-lamps i.new{animation:sabbump .5s ease-out .5s}',
    '.sab-tally{font-weight:800;font-size:18px !important;margin:0 0 16px !important}',
    '.sab-souv{display:flex;gap:16px;align-items:flex-start;width:100%;margin:0 0 12px;padding:18px 20px;border-radius:26px;border-bottom:6px solid var(--edge);background:var(--block);color:var(--text);text-align:left}',
    '.sab-souvart{flex:none;width:128px;height:128px;border-radius:20px;overflow:hidden;background:var(--card2);display:grid;place-items:center}',
    '.sab-souvart img{width:100%;height:100%;object-fit:cover}',
    '.sab-souv b{display:block;font-weight:900;font-size:22px;line-height:1.1;letter-spacing:-.02em;margin:3px 0 6px}',
    '.sab-souv p,.sab-over.lit .sab-souv p{margin:0;font-size:16px;line-height:1.4;color:var(--text2)}',
    '.sab-over.lit .sab-cfactbox{width:100%;background:var(--block);text-align:left}',
    '.sab-over.lit .row{width:100%;justify-content:center}',
    /* the lamp-map */
    '.sab-lampmap{display:grid;grid-template-columns:minmax(260px,1fr) 1.2fr;gap:20px;align-items:start}',
    '.sab-lampmap>svg{width:100%;height:auto;border-radius:24px;background:#BFDDE2}',
    '[data-mode="night"] .sab-lampmap>svg{background:#1B2A3A}',
    '.sab-lmland path{fill:#EBD59C;stroke:#EBD59C;stroke-width:1.2}',
    '[data-mode="night"] .sab-lmland path{fill:#5C5230;stroke:#5C5230}',
    '.sab-lmn{font-weight:900;font-size:34px;fill:#14161A;font-family:var(--body,system-ui,sans-serif)}',
    '[data-mode="night"] .sab-lmn{fill:#F7F5EF}',
    '.sab-lmlist{list-style:none;margin:0;padding:0;display:grid;gap:8px}',
    '.sab-lmrow{display:grid;grid-template-columns:44px 1fr auto;gap:12px;align-items:center;min-height:64px;padding:8px 10px;border-radius:20px;background:var(--card2)}',
    '.sab-lmrow .n{width:44px;height:44px;display:grid;place-items:center;border-radius:15px;background:var(--card);font-weight:900;font-size:20px}',
    '.sab-lmrow.lit .n{background:var(--sun);color:#14161A}',
    '.sab-lmrow .t b{display:block;font-weight:900;font-size:17px;line-height:1.15}',
    '.sab-lmrow .t i{display:block;margin-top:3px;font-style:normal;font-weight:700;font-size:14px;line-height:1.3;color:var(--muted)}',
    '.sab-lmrow .sab-btn{min-height:48px;padding:8px 18px;font-size:16px;background:var(--card);border-bottom:0;border-radius:16px}',
    '.sab-lmrow .sab-btn.go{background:var(--btn)}',
    '.sab-hall{margin-top:18px}',
    '.sab-hall ul{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:8px}',
    '.sab-hall li{padding:14px 16px;border-radius:20px;background:var(--card2);font-size:16px;line-height:1.35}',
    '.sab-hall li p{margin:6px 0 0}',
    /* a list of small things said as chips */
    '.sab-mile{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}',
    '.mch{display:inline-flex;align-items:center;gap:6px;min-height:38px;padding:6px 14px;border-radius:14px;background:var(--card2);color:var(--text);font-weight:800;font-size:15px;line-height:1.2}',
    '.mch.done{background:var(--ok);color:var(--ok-t)}',
    '.mch.star{background:var(--sun);color:#14161A}',
    '.mch.next{background:var(--g2);color:var(--gi)}',
    /* ============================== THE CITY, THE WHOLE WINDOW */
    /* ---- a city: the short game's page (nagar.js), and the few things only this game has on it ---- */
    '.sab-foeway{stroke:#4B4F63;fill:none;stroke-linecap:round}.sab-foemist{fill:url(#sabgrey)}.sab-foepill{fill:#14161A}.sab-foet{fill:#FFFDF8;font:800 14px var(--body,sans-serif)}#sab-foe [data-sab-act]{cursor:pointer}',
    '.sab-foechip{display:none}@media (max-width:599px){.gm .sab-goal .sab-foechip{display:inline-flex;align-items:center;background:#14161A;color:#FFFDF8;border:0;font:inherit;cursor:pointer}.sab-railrow.foe{display:none!important}}@media (max-height:520px) and (min-width:600px){.gm .sab-rail{width:176px}.gm .sab-railrow .sab-railgo{font-size:14px;padding:6px 4px 6px 12px}}.sab-foeis{filter:brightness(.5) saturate(1.3)}.sab-railrow.foe,.sab-railrow.foe .sab-railgo{background:#14161A!important}.sab-railrow.foe .sab-railgo,.sab-railrow.foe .sab-railx{color:#FFFDF8!important}.ng .sab-foebar{text-align:left;cursor:pointer;pointer-events:auto;background:#14161A!important;color:#FFFDF8!important}.ng .sab-foebar span,.ng .sab-foebar b{color:#FFFDF8}.ng .sab-foebar i{font-style:normal}@media (max-width:699px),(max-height:520px){.ng .sab-foebar{display:flex;gap:8px;align-items:center;min-height:44px;padding:5px 15px!important}.ng .sab-foebar b,.ng .sab-foebar span{font-size:15px;white-space:nowrap}.ng .sab-foebar i{display:none}}.sab-ready{list-style:none;margin:0;padding:0;display:grid;gap:8px}.sab-ready li{display:grid;grid-template-columns:28px minmax(0,1fr);gap:10px;align-items:center;line-height:1.3}.sab-ready i{width:28px;height:28px;border-radius:50%;box-shadow:inset 0 0 0 3px rgba(20,22,26,.3);font-style:normal;font-weight:900;display:grid;place-items:center}.sab-ready li.ok i{background:#FFC233;color:#14161A;box-shadow:none}.sab-kept{font-weight:700;font-size:18px}.sab-kept b{font-size:52px;font-weight:900;letter-spacing:-.05em;line-height:.9}.sab-won{font-weight:800}',
    '.ng .ng-p.wait img.pc{opacity:.5}.sab-ng .ng-ttl i{font-style:normal}.sab-ng .ng-pic>canvas{cursor:pointer}.sab-ng.holding .ng-pic>canvas{cursor:copy}',
    '.ng .ng-top .sab-bell{min-height:46px;border-radius:16px;background:var(--card);padding:0 14px 0 11px;font-size:15px}.ng .ng-top .sab-bell.hot{background:var(--gold);color:#14161A}.ng .ng-top .sab-bell u{min-width:24px;height:24px;line-height:24px;padding:0 6px;border-radius:12px;font-size:14px;background:#14161A;color:#fff}',
    '.ng-warn{position:absolute;z-index:2;top:calc(70px + env(safe-area-inset-top));left:12px;max-width:min(420px,calc(100% - 24px));background:#8C2F1C;color:#fff;border-radius:18px;padding:9px 16px;font-size:16px;line-height:1.25;font-weight:800}.ng-warn b,.ng-warn span{display:block}.ng-warn span{font-size:14px;font-weight:700}.ng-warn.ready{background:#1E6B2B}',
    '.ng-pins{position:absolute;top:0;right:0;bottom:0;left:0;z-index:1;pointer-events:none}.ng-pins>*{pointer-events:auto}.ng .ng-dir{position:absolute;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:var(--gold)!important;color:#14161A!important;display:grid;place-items:center;padding:0}',
    '.sab-ng .sab-calllist{left:12px;top:70px;bottom:auto;right:auto;width:380px;max-width:calc(100% - 24px);max-height:calc(100% - 90px);z-index:6}.ng .sab-calllist .sab-callrow{background:var(--card2)}',
    '.ng .sab-grow{align-items:stretch!important;text-align:center;min-width:112px}.ng .sab-grow.can{background:var(--card)!important}.ng .sab-grow.earned{background:var(--gold)!important;color:#14161A!important}.ng .sab-grow small{display:flex;gap:3px;align-items:center;justify-content:center;white-space:nowrap}.ng .sab-grow small img{width:17px;height:17px}.ng .sab-grow small u{text-decoration:none}.ng .sab-grow .sab-pros{display:block;height:7px;border-radius:4px;background:rgba(20,22,26,.22);margin:4px 0 3px;overflow:hidden}.ng .sab-grow .sab-pros i{display:block;height:100%;border-radius:4px;background:var(--ok)}.ng .sab-grow.earned .sab-pros i{background:#14161A}',
    '.sab-ng .ng-act{grid-template-columns:auto auto minmax(0,1fr)}.sab-ng .ng-act.n2{grid-template-columns:auto minmax(0,1fr)}.sab-ng .ng-act.n1{grid-template-columns:minmax(0,1fr)}.sab-ng .ng-b,.sab-ng .ng-go{padding-left:14px!important;padding-right:14px!important}',
    '.sab-ng .ng-sayr{grid-template-columns:minmax(0,1fr) auto}.sab-ng .ng-sayr .ng-b{min-height:44px;padding:4px 14px!important;font-size:15px}',
    '.ng .ng-job{justify-content:space-between;gap:3px;padding:6px 4px 7px!important}.ng .ng-job .who{display:flex;align-items:flex-end;justify-content:center;gap:4px;flex:1;min-height:0;width:100%}.ng .ng-job .who img{height:100%;max-height:74px;min-height:0;width:auto;max-width:60%;object-fit:contain}.ng .ng-job .who b{font-size:24px;font-weight:900;letter-spacing:-.03em}.ng .ng-job .nm{font-size:14px}.ng .ng-job .pmrow{display:flex;gap:5px;width:100%}.ng .ng-job .pm{flex:1;min-height:44px;border-radius:13px;background:var(--g2);font-weight:900;font-size:22px;line-height:1;padding:0}.ng .ng-job .pm:disabled{opacity:.45}.ng .ng-job.shut .who img{opacity:.4}.ng .ng-job em{white-space:normal;line-height:1.15;min-height:44px}',
    '.sab-ng .ng-shelf.ppl{grid-template-columns:repeat(2,minmax(0,1fr))}.sab-ng .sab-here{align-content:start;flex:1;overflow:auto;scrollbar-width:none}',
    '.sab-ng .mch.done{background:#1E6B2B;color:#fff}.gm .sab-card.pic .sab-panelart{place-items:center}',
    '.sab-over .ng-gains{display:grid;gap:6px;margin:0 0 14px}.sab-over .ng-gain{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px;align-items:center;background:var(--card2);border-radius:16px;padding:8px 14px;font-weight:700;font-size:15px;line-height:1.25}.sab-over .ng-gain b{font-weight:900;font-size:19px;white-space:nowrap}.sab-over .ng-gain img{width:26px;height:26px;vertical-align:-6px;margin-left:2px}',
    '.sab-over .sab-lamps4{display:grid;font-size:17px;margin:0 0 18px}.sab-over .sab-lamps4 .ng-l{border-color:var(--muted)}',
    '@media (max-aspect-ratio:1/1){.sab-ng .ng-shelf.ppl{grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:minmax(82px,auto)}.ng .ng-job{display:grid!important;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto;column-gap:4px;text-align:left}.ng .ng-job .who{grid-row:1;height:34px;width:auto}.ng .ng-job .who b{font-size:19px}.ng .ng-job .nm{align-self:center}.ng .ng-job .pmrow,.ng .ng-job em{grid-column:1/-1}.sab-ng .ng-act{gap:5px}.ng .sab-grow{min-width:96px}.sab-ng .sab-here{max-height:240px}}',
    '@media (max-width:699px) and (max-aspect-ratio:1/1){.ng .ng-top{gap:5px;left:8px;right:8px}.ng .ng-top .sab-bell{padding:0 11px}.ng .ng-top .sab-bell .t{display:none}.sab-ng .ng-ttl{padding:5px 11px}.sab-ng .ng-ttl b{font-size:16px}.sab-ng .ng-ttl i{display:none}.sab-ng .ng-lb{padding:0 9px;gap:3px}.sab-ng .ng-l{width:13px;height:13px;border-width:2.500px}.ng-warn{top:calc(62px + env(safe-area-inset-top));font-size:14.5px;padding:7px 13px}.ng-warn span{font-size:13.5px}.sab-ng .sab-calllist{position:fixed;left:0;right:0;top:auto;bottom:0;width:auto;max-width:none;max-height:78%;border-radius:26px 26px 0 0;border-bottom:0;padding:14px 14px calc(16px + env(safe-area-inset-bottom))}}',
    '@media (max-height:520px) and (min-aspect-ratio:1/1){.ng .ng-top .sab-bell .t{display:none}.sab-ng .ng-shelf.ppl{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.ng .ng-job{display:flex!important;flex-direction:column;padding:4px 5px 5px!important;border-radius:14px;gap:2px}.ng .ng-job .who{align-items:center}.ng .ng-job .who b{font-size:18px}.ng .ng-job .nm{font-size:13px;line-height:1}.ng .ng-job .pmrow{gap:4px}.ng .ng-job em{font-size:13px;line-height:1.05}.sab-ng .ng-act{gap:5px}.ng-warn{top:62px;font-size:14px}.ng .sab-grow{min-width:92px}.sab-ng .ng-dir{width:48px;height:48px;margin:-24px 0 0 -24px}}',
    '#sab-cityhost{position:absolute;top:0;right:0;bottom:0;left:0;z-index:20;overflow:hidden}',
    '#sab-cityhost:empty{display:none}',
    '.sab-city{position:absolute;top:0;right:0;bottom:0;left:0}',
    '.sab-leave{flex:none;display:grid;place-items:center;width:48px;height:48px;border:0;border-radius:50%;background:var(--block);color:var(--text);cursor:pointer;padding:0}',
    '.sab-leave span{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0}',
    '.sab-nameplate{min-width:0;flex:0 1 auto}',
    '.sab-nameplate b{display:block;font-weight:900;font-size:30px;line-height:1;letter-spacing:-.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.sab-nameplate span{display:block;margin-top:5px;font-weight:700;font-size:14px;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.sab-nameplate span .si{width:18px;height:18px}',
    '.sab-bell{position:relative;flex:none;display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 16px 0 12px;border:0;border-radius:18px;background:var(--block);color:var(--text);font-weight:800;font-size:16px;cursor:pointer}',
    '.sab-bell u{min-width:28px;height:28px;padding:0 7px;border-radius:14px;background:var(--sun);color:#14161A;font-weight:900;font-size:16px;line-height:28px;text-align:center;text-decoration:none}',
    /* the foot of the city: build, grow, and the year */
    /* things to do here, and a card in the same place */
    '.sab-calllist{position:absolute;left:16px;top:calc(var(--bar) + 12px);z-index:13;width:380px;max-width:calc(100% - 32px);max-height:calc(100% - var(--bar) - 130px);overflow:auto;scrollbar-width:none;display:flex;flex-direction:column;gap:8px;padding:16px;border-radius:28px;border-bottom:6px solid var(--edge);background:var(--block);color:var(--text);animation:sabrisein .2s ease-out}',
    '.sab-calllist::-webkit-scrollbar{display:none}',
    '.sab-callhead{margin:2px 4px 4px;font-weight:900;font-size:24px;line-height:1;letter-spacing:-.03em}',
    '.sab-callrow{display:grid;grid-template-columns:44px 1fr auto;align-items:center;gap:12px;min-height:66px;padding:8px 14px 8px 10px;border:0;border-radius:20px;background:var(--card2);color:var(--text);text-align:left;cursor:pointer}',
    '.sab-callrow .ic{display:grid;place-items:center;width:44px;height:44px;border-radius:15px;background:var(--card)}',
    '.sab-callrow.hot .ic{background:var(--sun);color:#14161A}',
    '.sab-callrow b{display:block;font-weight:900;font-size:18px;line-height:1.15;letter-spacing:-.01em}',
    '.sab-callrow i{display:block;margin-top:3px;font-style:normal;font-weight:700;font-size:14px;line-height:1.3;color:var(--muted)}',
    '.sab-callrow i.si{display:inline-block;margin:0;width:18px;height:18px}',
    '.sab-callrow em{display:none}',
    '.sab-callrow .go{font-size:26px;font-weight:900;line-height:1}',
    '.sab-callbar{display:flex;align-items:center;justify-content:space-between;gap:10px}',
    '.sab-callback{align-self:flex-start;min-height:44px;padding:0 16px;border:0;border-radius:16px;background:var(--card2);color:var(--text);font-weight:800;font-size:15px;cursor:pointer}',
    '.sab-cardtitle{margin:6px 2px 4px;font-weight:900;font-size:28px;line-height:1.02;letter-spacing:-.035em}',
    '.sab-cardbody{font-size:16px;line-height:1.42;color:var(--text2)}',
    '.sab-cardbody p{margin:0 0 12px}',
    '.sab-cardbody img{max-width:100%;border-radius:18px}',
    '.sab-cardbody .sab-btn{width:100%;margin:0 0 8px !important}',
    '.sab-note{color:var(--muted)}',
    '.sab-treshint{margin:0 0 12px;padding:14px 16px;border-radius:20px;background:var(--g2);color:var(--gi);font-weight:700;font-size:16px;line-height:1.4}',
    /* the shelf */
    '.sab-dclose{flex:none;width:48px;height:48px;border:0;border-radius:50%;background:var(--card2);color:var(--text);font-size:20px;cursor:pointer;display:grid;place-items:center;padding:0}',
    '.sab-pcrew .pm{display:grid;place-items:center;width:48px;height:48px;border:0;border-radius:16px;background:var(--card);color:var(--text);font-weight:900;font-size:26px;line-height:1;cursor:pointer;padding:0}',
    '.sab-pcrew .pm:disabled{opacity:.4;cursor:default}',
    /* holding a piece */
    /* on the ground: where it may stand, where it stands best, how far the city reaches */
    /* a site: what could stand here now, standing there faintly, with its price */
    '.sab-btn .ct{white-space:nowrap}',
    '.sab-btn.go .ct{padding:5px 8px 5px 12px;border-radius:15px;background:#FFFDF8;color:#14161A;font-size:16px}',
    '.sab-scafbtn .si svg>circle:first-child{fill:#FFFDF8}',          /* a gold coin on a gold pill is only its own ink */
    /* a building's own panel: picture, what it gives, what it costs, one button */
    '.sab-panelart{display:grid;place-items:end center;height:190px;margin:-28px -28px 20px;padding:14px;background:var(--g2);border-radius:30px 30px 0 0;overflow:hidden}',
    '.sab-panelart img{max-height:176px;max-width:70%;object-fit:contain}',
    '.sab-ledger{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 14px}',
    '.sab-ledger>div{padding:14px 16px;border-radius:20px;background:var(--card2)}',
    '.sab-ledger span{display:block;font-weight:800;font-size:14px;line-height:1.2;color:var(--muted)}',
    '.sab-ledger b{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:6px;font-weight:900;font-size:25px;line-height:1.1;letter-spacing:-.02em;color:var(--text)}',
    '.sab-ledger .si{width:27px;height:27px;margin-left:2px}',
    '.sab-ledger b.say{display:block;font-weight:800;font-size:17px;line-height:1.3;letter-spacing:0}',
    '.sab-ledger b.say .si{width:20px;height:20px}',
    '.sab-ledger .up b{color:var(--up)}',
    '.sab-pcrew{display:flex;align-items:center;gap:12px;padding:8px 10px;border-radius:20px;background:var(--card2)}',
    '.sab-pcrew img{width:48px;height:48px;object-fit:contain;flex:none}',
    '.sab-pcrew>span{flex:1;min-width:0}',
    '.sab-pcrew b{display:block;font-weight:900;font-size:17px;line-height:1.15}',
    '.sab-pcrew i{display:block;font-style:normal;font-weight:700;font-size:14px;line-height:1.3;color:var(--muted)}',
    '.sab-pcrew .pmrow{flex:none;display:flex;align-items:center;gap:8px}',
    '.sab-pcrew .pmrow em{min-width:24px;font-style:normal;font-weight:900;font-size:22px;text-align:center}',
    /* what stands on the board and can be tapped: the monument, its scaffold, a hidden thing */
    '.sab-scafbtn{position:absolute;left:50%;bottom:16%;height:52%;transform:translateX(-50%);display:block;border:0;background:none;padding:0;cursor:pointer;pointer-events:auto}',
    '.sab-scafbtn:disabled{cursor:default}',
    '.sab-scafbtn img{display:block;height:100%;width:auto;margin:0 auto;transform-origin:50% 100%;transition:transform .5s ease-out}',
    '.sab-scafbtn.building.st1 img{transform:scaleY(.62)}',
    '.sab-scafbtn.building.st2 img{transform:scaleY(.82)}',
    '.sab-scafbtn em{position:absolute;left:50%;top:calc(100% + 4px);transform:translateX(-50%);display:flex;align-items:center;gap:5px;padding:7px 13px;border-radius:15px;background:#FFFDF8;color:#14161A;font-style:normal;font-weight:900;font-size:15px;line-height:1.1;white-space:nowrap}',
    '.sab-scafbtn em .si{width:20px;height:20px}',
    '.sab-scafbtn.can em{background:#FFC233}',
    '.painted .sab-scafbtn{height:36%}',
    '.sab-scafbtn.building em{background:linear-gradient(90deg,#8BE04E var(--pc,0%),#FFFDF8 var(--pc,0%))}',
    '.sab-trespot{position:absolute;width:48px;height:48px;margin:-24px 0 0 -24px;border:0;background:none;cursor:pointer;display:grid;place-items:center;z-index:2;pointer-events:auto}',
    '.sab-trespot .glint{font-size:20px;color:#FFF3C4;opacity:0;animation:sabspark 5s ease-in-out infinite}',
    '@keyframes sabspark{0%,70%,100%{opacity:0;transform:scale(.6)}80%{opacity:1;transform:scale(1.15)}88%{opacity:0;transform:scale(.6)}}',
    '@keyframes sabrise{from{transform:translateY(26px) scale(.5);opacity:0}to{transform:none;opacity:1}}',
    /* somebody lives here: the crowd at its work, and the street */
    '@keyframes sabgo{0%{transform:translate(0,0)}46%,50%{transform:translate(var(--dx),var(--dy))}96%,100%{transform:translate(0,0)}}',
    '@keyframes sabfacea{0%{opacity:1}48%{opacity:0}98%{opacity:1}100%{opacity:1}}',
    '@keyframes sabfaceb{0%{opacity:0}48%{opacity:1}98%{opacity:0}100%{opacity:0}}',
    '@keyframes sabmoor{from{margin-top:0}to{margin-top:-4px}}',
    '@keyframes sabtrot{from{transform:translateY(0)}to{transform:translateY(-5px)}}',
    /* the evening: one flat veil over the land, and every lamp above it */
    /* something is coming: said in a colour that is not red */
    '.sab-alarm{position:absolute;left:50%;top:calc(var(--bar) + 12px);transform:translateX(-50%);z-index:9;max-width:calc(100% - 160px);padding:12px 20px;border-radius:22px;background:var(--warnb);color:var(--warnt);text-align:center;pointer-events:none}',
    '.sab-alarm b{display:block;font-weight:900;font-size:19px;line-height:1.15}',
    '.sab-alarm b .si{width:22px;height:22px}',
    '.sab-alarm span{display:block;margin-top:3px;font-weight:700;font-size:15px;line-height:1.3}',
    '.sab-alarm.ready{background:var(--ok);color:var(--ok-t)}',
    /* ============================== A PAINTED CITY: the plate fills the same window, under the same controls */
    '.gm .painted .sab-plate{height:max(calc(100vh - var(--bar) + 130px),calc(66.67vw + 90px));height:max(calc(100dvh - var(--bar) + 130px),calc(66.67vw + 90px))}',   /* taller than the window, so its lowest plots can be pulled out from under the buttons */
    '@keyframes sabwalk{from{left:-14%}to{left:104%}}',
    '@keyframes sabwbob{from{transform:translateY(0)}to{transform:translateY(-1.5%)}}',
    '@keyframes sabfly{0%{left:-8%;top:14%}50%{top:6%}100%{left:104%;top:11%}}',
    /* ============================== VIDYA: what the age knows, in the same solid blocks */
    '#sab-cityhost .sab-city.vidya{overflow:auto;background:var(--g);padding:0 16px 32px}',
    '.sab-city.vidya .chead{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:14px;min-height:var(--bar);margin:0 -16px 12px;padding:10px 16px;background:var(--g);color:var(--gi)}',
    '.sab-city.vidya .chead h3{margin:0;font-weight:900;font-size:34px;line-height:1;letter-spacing:-.045em}',
    '.sab-city.vidya .chead .mono{color:var(--gi)}',
    '.sab-city.vidya>*:not(.chead){max-width:1080px;margin-left:auto;margin-right:auto}',
    '.sab-vh{margin-top:26px;margin-bottom:4px;font-weight:900;font-size:26px;line-height:1.05;letter-spacing:-.035em;color:var(--gi)}',
    '.sab-vsub{margin:0 0 10px;font-weight:700;font-size:16px;line-height:1.4;color:var(--gi)}',
    '.sab-works{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:10px}',
    '.sab-rung{grid-column:1/-1;margin:14px 0 2px;font-weight:900;font-size:20px;letter-spacing:-.02em;color:var(--gi)}',
    '.sab-work{display:flex;flex-direction:column;gap:10px;padding:12px;border-radius:24px;border-bottom:6px solid var(--edge);background:var(--block);color:var(--text)}',
    '.sab-work>.top{display:flex;gap:12px;align-items:flex-start}',
    '.sab-work .sab-vthumb{width:96px;height:72px;flex:none;object-fit:cover;border-radius:16px}',
    '.sab-work .mk{width:48px;height:48px;flex:none;display:grid;place-items:center;border-radius:16px;background:var(--card2);font-style:normal;font-weight:900;font-size:20px}',
    '.sab-work.built .mk{background:var(--ok);color:var(--ok-t)}',
    '.sab-work .nm{display:block;font-weight:900;font-size:19px;line-height:1.1;letter-spacing:-.02em}',
    '.sab-work .wh{display:block;margin-top:4px;font-weight:700;font-size:15px;line-height:1.35;color:var(--text2)}',
    '.sab-need,.sab-eu,.sab-opens{display:block;margin-top:5px;font-weight:800;font-size:14px;line-height:1.3;color:var(--muted)}',
    '.sab-eu{color:var(--up)}',
    '.sab-work .sab-btn{width:100%;margin-top:auto}',
    '.sab-work .sab-btn .si{width:22px;height:22px}',
    '.sab-work.sab-shut{background:var(--g2);color:var(--gi);border-bottom-color:transparent}',
    '.sab-work.sab-shut .wh,.sab-work.sab-shut .sab-need{color:var(--gi)}',
    '.sab-work.sab-shut .sab-vthumb{filter:grayscale(1);opacity:.75}',
    '.sab-beads{display:flex;gap:6px;margin-top:8px}',
    '.sab-beads i{width:18px;height:18px;border-radius:50%;background:var(--soft)}',
    '.sab-beads i.on{background:var(--sun)}',
    '.sab-projbar{position:relative;display:block;height:26px;border-radius:13px;background:var(--card2);overflow:hidden}',
    '.sab-projbar i{position:absolute;left:0;top:0;bottom:0;width:var(--pc,0%);background:var(--ok)}',
    '.sab-projbar b{position:relative;display:block;text-align:center;font-weight:900;font-size:15px;line-height:26px}',
    '.sab-slots{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:10px}',
    '.sab-slot{padding:16px;border-radius:24px;border-bottom:6px solid var(--edge);background:var(--block);color:var(--text)}',
    '.sab-slot b{display:block;font-weight:900;font-size:19px}',
    '.sab-slot>span{display:block;margin:4px 0 10px;font-weight:700;font-size:15px;line-height:1.35;color:var(--text2)}',
    '.sab-polpick{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}',
    '.sab-polpick .sab-btn{min-height:48px;padding:8px 14px;font-size:15px}',
    /* ============================== WHAT RISES: numbers from the thing that earned them, threads between neighbours */
    '.sab-floats{position:fixed;top:0;right:0;bottom:0;left:0;z-index:78;pointer-events:none;overflow:hidden}',
    '.sab-float{position:absolute;transform:translate(-50%,-100%);display:flex;align-items:center;gap:5px;padding:7px 14px 7px 12px;border-radius:19px;background:#14161A;color:#FFFDF8;font-weight:900;font-size:20px;line-height:1;white-space:nowrap;animation:sabup 1.8s ease-out forwards}',
    '.sab-float .si{width:26px;height:26px;vertical-align:0}',
    '.sab-float.big{font-size:26px;padding:10px 18px}',
    '.sab-float.short{background:#CFC4F2;color:#2E2456;font-size:17px}',
    '.sab-float.still{animation:none}',
    '@keyframes sabup{0%{opacity:0;transform:translate(-50%,-70%)}12%{opacity:1;transform:translate(-50%,-110%)}76%{opacity:1;transform:translate(-50%,-160%)}100%{opacity:0;transform:translate(-50%,-190%)}}',
    '.sab-petals{position:fixed;top:0;right:0;bottom:0;left:0;z-index:95;pointer-events:none;overflow:hidden}',
    '.sab-petals i{position:absolute;top:-5%;width:18px;height:18px;border-radius:70% 0 70% 0;animation:sabpetal 2.6s ease-in forwards}',
    '@keyframes sabpetal{0%{opacity:0;transform:translate(0,0) rotate(0)}10%{opacity:1}100%{opacity:0;transform:translate(var(--dx),108vh) rotate(540deg)}}',
    /* ============================== THE PHONE: the same screen, the thumb's half of it doing the work */
    '.sab-wrap.gm{--bar:122px;--dock:calc(96px + var(--safe))}',
    '.gm .sab-bar{flex-wrap:wrap;align-content:flex-start;gap:8px;padding:9px 10px 0}',
    '.gm .sab-era{flex:1 1 0}',
    '.gm .sab-era b{font-size:23px}',
    '.gm .sab-era>span{font-size:13px}',
    '.gm .sab-gap{display:none}',
    '.gm .sab-bar .sab-res{order:9;flex:1 0 100%;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}',
    '.gm .sab-bar .sab-res.four{grid-template-columns:repeat(4,1fr)}',
    '.gm .sab-chip{min-height:46px;padding:2px 6px 2px 5px;gap:6px;font-size:20px;border-radius:16px;justify-content:center}',
    '.gm .sab-chip .si{width:28px;height:28px}',
    '.gm .sab-chip small{font-size:13px}',
    '.gm .sab-res.four .sab-chip small{display:none}',
    '.gm .sab-tabs{position:fixed;left:10px;bottom:calc(10px + var(--safe));z-index:8;gap:8px}',
    '.gm .sab-tab{flex-direction:column;justify-content:center;gap:3px;width:72px;min-height:76px;padding:0;border-radius:22px;border-bottom:5px solid var(--edge);font-size:14px}',
    '.gm .sab-tab.x{display:none}',
    '.gm .sab-more{right:10px;left:10px;width:auto;top:calc(100% + 6px)}',
    '.gm .sab-coach{left:10px;right:10px;bottom:calc(var(--dock) + 2px);width:auto}',
    '.gm .sab-advisebtn{min-height:78px;padding:7px 12px 7px 8px}',
    '.gm .sab-advisebtn .face{width:54px;height:54px}',
    '.gm .sab-advisebtn .sab-doit{font-size:19px}',
    '.gm .sab-advisebtn .tx{font-size:15px}',
    '.gm .sab-goal{gap:5px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}',
    '.gm .sab-goal::-webkit-scrollbar{display:none}',
    '.gm .sab-goal .sab-gchip{flex:none;white-space:nowrap}',
    '.gm .sab-gchip{min-height:32px;font-size:14px}',
    '.gm .sab-tray .sab-act.sq{width:48px;min-width:48px;height:48px;min-height:48px;flex:none}',
    '.gm #sab-turn{right:10px;left:auto;bottom:calc(10px + var(--safe));min-width:0;width:calc(100% - 102px);min-height:76px;padding:8px 10px;border-radius:22px;border-bottom-width:5px}',
    '.gm.novidya #sab-turn{width:calc(100% - 20px)}',
    '.gm #sab-turn .lbl{font-size:25px;gap:6px}',
    '.gm #sab-turn .lbl em{font-size:14px;gap:8px}',
    '.gm .sab-now{position:static;flex-direction:row;flex-wrap:wrap;justify-content:flex-end;align-self:flex-end;gap:8px;order:-2}',
    '.gm #sab-next{height:48px;font-size:16px}',
    '.gm #sab-adv{min-height:48px;font-size:16px;border-bottom-width:0}',
    '.gm #sab-adv.same{display:none}',
    '.gm .sab-zoom{position:absolute;right:0;top:auto;bottom:calc(100% + 8px);gap:6px}',
    '.gm .sab-era .tn{display:none}',
    '.gm .sab-rail{left:10px;right:auto;bottom:auto;top:calc(var(--bar) + 10px);width:min(270px,calc(100% - 150px))}',
    '.gm .sab-railrow:nth-child(n+3){display:none}',
    '.gm .sab-strip{top:calc(var(--bar) + 10px);left:10px;right:10px;transform:none;max-width:none}',
    '.gm .sab-feed{font-size:15px;padding:10px 16px}',
    '.gm .sab-realm{display:none}',
    '.gm .sab-tray{left:0;right:0;bottom:0;width:auto;z-index:9;padding:16px 14px calc(14px + var(--safe));border-radius:28px 28px 0 0;border-bottom:0}',
    '.gm .sab-tray .sab-act{min-width:74px;min-height:80px;padding:8px 4px;font-size:14px;border-radius:18px}',
    '.gm .sab-tray .sab-act .lbl em{font-size:13px}',
    '.gm.picked .sab-coach,.gm.picked #sab-turn,.gm.picked .sab-tabs,.gm.picked .sab-zoom,.gm.picked #sab-next{display:none}',
    '.gm .sab-over{align-items:flex-end;padding:40px 0 0}',
    '.sab-foedone .sab-card .row{position:sticky;bottom:0;z-index:2;padding:12px 0;background:linear-gradient(rgba(255,253,248,0),var(--card) 12px);box-shadow:0 30px 0 var(--card)}',   /* the last card is long: its way on is always in sight */
    '.gm .sab-card{margin:auto 0 0;padding:24px 18px calc(20px + var(--safe));border-radius:30px 30px 0 0}',
    '.gm .sab-card h3{font-size:32px}',
    '.gm .sab-cardart{width:calc(100% + 36px);margin:-24px -18px 16px;height:170px}',
    '.gm .sab-panelart{margin:-24px -18px 16px;height:170px}',
    '.gm .sab-say{font-size:21px !important}',
    '.gm .sab-riddleq{font-size:24px !important}',
    '.gm .sab-beat{gap:12px}',
    '.gm .sab-gface{width:64px;height:64px;border-radius:22px;font-size:34px}',
    '.gm .sab-lampmap{grid-template-columns:1fr}',
    '.gm .sab-over.open{padding:0}',
    '.gm .sab-over.open .sab-card{grid-template-columns:1fr;grid-template-rows:minmax(200px,34vh) auto;margin:0;padding:0;border-radius:0}',
    '.gm .sab-opic{min-height:0}',
    '.gm .sab-opic .mithu{width:clamp(120px,32vw,210px);right:3%}',
    '.gm .sab-ot{justify-content:flex-start;gap:12px;padding:18px 16px calc(20px + var(--safe));width:100%;max-width:640px;margin:0 auto}',
    '.gm .sab-ot h1{font-size:clamp(42px,12.4vw,84px)}',
    '.gm .sab-ot .one{font-size:18px;margin:0}',
    '.gm .sab-modebtn{min-height:72px;padding:12px 16px}',
    '.gm .sab-modebtn.go{min-height:104px;padding:16px 18px}',
    '.gm .sab-modebtn.go b{font-size:29px}',
    '.gm .sab-lamps i{width:21px;height:21px}',
    '.gm .sab-lamps{gap:3px}',
    '.gm .sab-over.lit{padding:0}',
    '.gm .sab-over.lit .sab-card{margin:0 auto;padding:20px 14px calc(20px + var(--safe));border-radius:0}',
    '.gm .sab-flame{width:150px;height:150px}',
    '.gm .sab-over.lit .sab-lamps i{width:22px;height:22px}',
    '.gm .sab-souvart{width:96px;height:96px}',
    '.gm .sab-bell{padding:0 10px}',
    '.gm .sab-bell .t{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0}',
    '.gm .sab-alarm{left:10px;right:68px;max-width:none;transform:none}',
    /* a card stands on the dock: Build, Grow and the year stay under the thumb while it is read */
    '.gm .sab-works,.gm .sab-slots{grid-template-columns:1fr}',
    '.gm .sab-ledger b{font-size:22px}',
    '.gm .sab-ledger b.say{font-size:16px}',
    '.gm .sab-panelart img{max-height:146px}',
    '.gm .vidya .chead{min-height:72px}',
    '.gm .vidya .chead .sab-gap{display:block}',
    '@media (max-height:700px) and (max-width:599px){.gm .sab-over.lit .sab-card{padding-top:14px}.gm .sab-over.lit .sab-flame{width:92px}.gm .sab-over.lit .sab-tally{font-size:15px;margin-bottom:8px}.gm .sab-over.lit .sab-lamps{margin:0 0 10px}.gm .sab-over.lit .sab-souv{gap:12px;padding:12px 14px}.gm .sab-over.lit .sab-souv p{font-size:15px;line-height:1.32}.gm .sab-over.lit .row{margin-top:8px}}',
    '@media (max-width:374px){.gm .sab-chip small{display:none}.gm .sab-ot h1{font-size:44px}}',
    '@media (min-width:600px){.gm .sab-zoom{position:fixed;right:16px;bottom:calc(var(--dock) + 14px)}.gm .sab-goal{flex-wrap:wrap}.gm .sab-coach{right:auto;width:min(520px,calc(100% - 20px))}.gm .sab-over{align-items:center;padding:24px}.gm .sab-card{margin:auto;border-radius:30px;padding:28px}.gm .sab-cardart,.gm .sab-panelart{width:calc(100% + 56px);margin:-28px -28px 20px;height:230px}.gm #sab-turn{width:300px}.gm.novidya #sab-turn{width:300px}.gm .sab-over.open .sab-card{grid-template-rows:minmax(280px,42vh) auto}.gm .sab-ot h1{font-size:104px}.gm .sab-lampmap{grid-template-columns:1fr 1.2fr}.gm .sab-lamps i{width:32px;height:32px}}',
    '@media (max-height:520px){.sab-wrap.gm{--bar:62px;--dock:calc(72px + var(--safe))}.gm .sab-bar{flex-wrap:nowrap;align-content:center;padding:7px 10px}.gm .sab-bar .sab-res{order:0;flex:0 0 auto;display:flex}.gm .sab-chip small{display:none}.gm .sab-coach{right:auto;width:360px;bottom:calc(10px + var(--safe))}.gm .sab-goal{display:none}.gm #sab-turn{width:210px;min-height:62px}.gm.novidya #sab-turn{width:210px}.gm .sab-tabs{left:auto;right:228px}.gm .sab-tab{min-height:62px}.gm .sab-advisebtn{min-height:62px}.gm .sab-zoom{position:fixed;right:10px;bottom:auto;top:calc(var(--bar) + 10px)}.gm .sab-over{padding:14px}.gm .sab-card.pic{display:flex;max-width:780px;padding:0;overflow:hidden}.gm .sab-card.pic .sab-cbody{flex:1;min-width:0;overflow:auto;scrollbar-width:none;padding:22px}.gm .sab-card.pic .sab-cardart,.gm .sab-card.pic .sab-panelart{flex:0 0 36%;width:36%;height:auto;min-height:0;margin:0;border-radius:0}.gm .sab-over.lit .sab-card{display:grid;grid-template-columns:minmax(250px,.8fr) 1fr;grid-template-rows:auto auto auto auto;gap:0 26px;align-content:center;align-items:center;max-width:820px}.gm .sab-over.lit .sab-card>*{grid-column:1;margin-bottom:6px}.gm .sab-over.lit .sab-flame{width:120px;margin:0 auto 6px}.gm .sab-over.lit h3{font-size:40px}.gm .sab-over.lit .sab-card>.sab-souv{grid-column:2;grid-row:1/span 2;margin:0}.gm .sab-over.lit .sab-card>.row{grid-column:2;grid-row:3;margin:10px 0 0}.gm .sab-over.lit .sab-card>.sab-coinline{grid-column:2;grid-row:4;margin:8px 0 0}.gm .sab-over.lit .sab-card>.sab-know{grid-column:2;margin:0}.gm .sab-over.open .sab-card{grid-template-columns:.8fr 1fr;grid-template-rows:auto}.gm .sab-ot h1{font-size:60px}.gm .sab-tray{right:232px;padding:10px 12px calc(10px + var(--safe));border-radius:0 28px 0 0}.gm .sab-now{position:fixed;right:10px;bottom:calc(92px + var(--safe))}.gm .sab-over.open .sab-lamps{flex-wrap:nowrap;gap:4px}.gm .sab-over.open .sab-lamps i{width:26px;height:26px}.gm .sab-over .sab-miss{display:grid;grid-template-columns:1fr 150px;column-gap:18px;align-items:start;padding:16px 18px}.gm .sab-over .sab-miss>*{grid-column:1}.gm .sab-over .sab-miss>.sab-btn{grid-column:2;grid-row:1/span 3;width:100%;margin:0}.gm .sab-tray .sab-who{display:flex;align-items:center;gap:12px;min-height:46px;padding-right:52px}.gm .sab-tray .sab-who b{font-size:24px}.gm .sab-tray .sab-who span{margin:0;font-size:14px;white-space:nowrap}.gm .sab-tray .sab-enter{order:0;flex:2 1 220px;min-height:64px;padding:6px 12px 6px 6px;font-size:18px}.gm .sab-tray .sab-act{min-height:64px;padding:6px 4px;flex:1 1 74px}.gm .sab-tray .sab-act .sab-tico{display:none}.gm .sab-tray .sab-act.sq{top:6px;right:8px;flex:none}.gm.picked #sab-turn{display:block}}',
    '@media (max-width:1180px){.sab-wrap:not(.gm) .sab-tab span{display:none}.sab-wrap:not(.gm) .sab-tab{padding:0 12px}.sab-wrap:not(.gm) .sab-chip small{display:none}}',
    '@media (max-width:1080px){.sab-wrap:not(.gm) .sab-realm{display:none}}',
    /* still: every end state, and nothing on its way there */
    '@media (prefers-reduced-motion: reduce){.sab-wrap *,.sab-wrap *::before,.sab-wrap *::after{animation:none !important;transition:none !important}.sab-diya,.sab-swirl,.sab-ringfx{opacity:.8}}',
    ':root[data-motion="reduce"] .sab-wrap *,:root[data-calm] .sab-wrap *{animation:none !important;transition:none !important}'
  ].join('\n');

  /* ---- living cities (sabhyata-master E.2, E.3, E.6 #13–#14) ----
     The board's living layers (light under the pieces; a box per working piece among them),
     the map's movers and the monument's glow. Every one is pointer-events:none and
     aria-hidden, and nothing here is drawn over a word. */
  var LIVE_CSS = [
    '.sab-live.under{z-index:88}',            /* over the ground and the dimmed far land, under every piece */
    '.sab-live.among{width:0;height:0}',      /* no stacking context: each box sorts with the pieces */
    /* just built: the piece settles onto its plot, once, and a ring of dust goes out */
    '@keyframes sabsettle{0%{transform:translate(-50%,-100%) translateY(-16px) scale(.92);opacity:.2}' +
      '60%{transform:translate(-50%,-100%) translateY(1.5px) scale(1.015);opacity:1}100%{transform:translate(-50%,-100%)}}',
    '.sab-dust{width:70%;height:22%;margin:-11% 0 0 -35%;border-radius:50%;border:3px solid rgba(190,150,100,.75);' +
      'animation:sabdust .8s ease-out both}',
    '@keyframes sabdust{from{transform:scale(.45);opacity:.9}to{transform:scale(1.45);opacity:0}}',
    /* working: smoke where a karigar is at the bench, light on the water, cloth in the wind */
    '.sab-lsmoke b{position:absolute;left:-5px;top:-5px;width:10px;height:10px;border-radius:50%;' +
      'background:radial-gradient(circle,rgba(120,112,108,.62),rgba(120,112,108,0) 70%);animation:sablsmoke 5.1s ease-in infinite}',
    '@keyframes sablsmoke{0%{opacity:0;transform:translate(0,0) scale(.6)}15%{opacity:.9}100%{opacity:0;transform:translate(8px,-34px) scale(2.2)}}',
    '.sab-glint{width:9px;height:2.4px;margin:-1.2px 0 0 -4.5px;border-radius:50%;background:#fffdf2;opacity:.6;' +
      'box-shadow:0 0 3px rgba(255,255,255,.8);animation:sabglint 3.4s ease-in-out infinite}',
    '@keyframes sabglint{0%,100%{opacity:.12;transform:scaleX(.7)}50%{opacity:.9;transform:scaleX(1.1)}}',
    '.sab-flag b{position:absolute;left:1.6px;top:0;width:12px;height:8px;background:#c4452f;' +
      'clip-path:polygon(0 0,100% 50%,0 100%);transform-origin:0 50%;animation:sabflag 2.4s ease-in-out infinite alternate}',
    '@keyframes sabflag{from{transform:skewY(-8deg) scaleX(1)}to{transform:skewY(7deg) scaleX(.82)}}',
    '.sab-sacks b{position:absolute;width:8px;height:9px;margin:-9px 0 0 -4px;border-radius:45% 45% 22% 22%;' +
      'background:linear-gradient(180deg,#e2c588,#c9a464);box-shadow:inset 0 0 0 1px rgba(110,80,40,.7)}',
    /* lamps at the doors come on at night, and only at night */
    '.sab-dlamp{display:none;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;' +
      'background:radial-gradient(circle,rgba(255,244,196,.98) 0,rgba(255,200,90,.7) 26%,rgba(255,180,60,0) 70%)}',
    /* grown: the land a growth reaches lights once; the outskirts are homes nobody bought */
    '@keyframes sabnewcell{0%{opacity:0}18%{opacity:1}100%{opacity:0}}',
    '.sab-outskirts{position:absolute;left:0;top:0;width:0;height:0}',   /* no stacking context: its homes sort with the board's */
    /* the monument's light, on the board and on the map: a slow breath, never a pulse */
    '.sab-mglow{animation:sabmglow 7s ease-in-out infinite alternate}',
    '@keyframes sabmglow{from{opacity:.78}to{opacity:1}}',
    '#sab-carts,#sab-mglows{pointer-events:none}',
    '.sab-cart image{filter:drop-shadow(0 1px 1px rgba(30,20,10,.35))}',
    /* a hidden tab holds every living thing where it stands */
    '.sab-hidden *,.sab-hidden *::before,.sab-hidden *::after{animation-play-state:paused!important}',
    /* reduced motion and Calm: everything stands still, and is still drawn */
    '.sab-still *,.sab-still *::before,.sab-still *::after{animation:none!important;transition:none!important}',
    '@media (prefers-reduced-motion: reduce){.sab-mglow{animation:none!important}}',
    ':root[data-motion="reduce"] .sab-live *,:root[data-motion="reduce"] .kit-p.kit-new,:root[data-motion="reduce"] .sab-mglow,' +
      ':root[data-calm] .sab-mglow{animation:none!important}'
  ].join('\n');

  var cssIn = false;
  function injectCSS() {
    if (cssIn) return; cssIn = true;
    if (W.IND_NAGAR_STYLES) W.IND_NAGAR_STYLES();   /* a city is drawn on the short game's own page */
    var s = D.createElement('style'); s.textContent = CSS + '\n' + LIVE_CSS; D.head.appendChild(s);
  }

  /* ==================================================================
     THE PATCH — a repaint that keeps what is already on the screen
     ==================================================================
     "On Sabhyata every action or click refreshes the game to home and then back" (owner). Every
     tap used to throw the city away and write it again as a string: a thousand pictures re-made,
     the scroll put back a frame later, every walker sent home, and a finger that came up on a
     button that no longer existed. Nothing is thrown away any more. The same strings are built —
     the painters stay as simple as they were — and `patch` walks the new tree beside the live one
     and touches only what differs: the same <img>, the same button, the same scroll, the same
     animation mid-step. `check-sabhyata jumps` holds a city's nodes to that through a build, a
     hire, a turn and a grow.

       - an element is the same one if its tag and its key agree: `data-key`, else its id, else
         the verb it carries (data-sab-act and its argument), else an image's own address;
       - an attribute is written only when the SOURCE changed, so what the game set live on the
         element (the board's scale, the walker's feet) survives;
       - a style that differs only in `animation-delay` is the same style: those delays carry the
         wall clock so that a fresh element joins mid-step, and an old one is mid-step already. */
  var KEYS = ['data-key', 'id', 'data-sab-act', 'data-sab', 'src'], ARGS = ['data-g', 'data-p', 'data-j', 'data-d', 'data-c', 'data-b', 'data-t', 'data-m', 'data-k', 'data-o', 'data-i'];
  function keyOf(n) {
    if (n._k !== undefined) return n._k;
    var k = n.nodeName;
    if (n.nodeType === 1) for (var i = 0; i < KEYS.length; i++) {
      var v = n.getAttribute(KEYS[i]);
      if (v == null || v === '') continue;
      k += '|' + v;
      if (KEYS[i] === 'data-sab-act') ARGS.forEach(function (a) { var w = n.getAttribute(a); if (w != null) k += ',' + w; });
      break;
    }
    return (n._k = k);
  }
  function noDelay(s) { return String(s || '').replace(/animation-delay:[^;"]*;?/g, ''); }
  function attrsOf(n) { var o = {}, a = n.attributes, i; for (i = 0; i < a.length; i++) o[a[i].name] = a[i].value; return o; }
  function sync(o, n) {
    var was = o._a || attrsOf(o), now = attrsOf(n), k;
    for (k in was) if (!(k in now)) o.removeAttribute(k);
    for (k in now) {
      if (was[k] === now[k]) continue;
      if (k === 'style' && was.style != null && noDelay(was.style) === noDelay(now.style)) { now.style = was.style; continue; }
      if (k === 'style') {                      /* only the properties the source names change */
        var keep = {}, live = o.style;
        ['transform', 'width', 'height', 'left', 'top'].forEach(function (p) { if (live[p] && !(new RegExp('(^|;)\\s*' + p + '\\s*:').test(now.style)) && !(new RegExp('(^|;)\\s*' + p + '\\s*:').test(was.style || ''))) keep[p] = live[p]; });
        o.setAttribute('style', now.style);
        for (var q in keep) live[q] = keep[q];
      } else o.setAttribute(k, now[k]);
    }
    o._a = now;
  }
  function mark(n) { if (n.nodeType !== 1) return n; n._a = attrsOf(n); n._once = n.getAttribute('data-once'); keyOf(n); for (var c = n.firstChild; c; c = c.nextSibling) mark(c); return n; }
  function kids(o, n) {
    var a = o.firstChild, b = n.firstChild, nx, look, byKey = null;
    while (b) {
      nx = b.nextSibling;
      while (a && a.nodeType === 1 && a.hasAttribute('data-keep')) a = a.nextSibling;
      if (a && keyOf(a) === keyOf(b)) { one(a, b); a = a.nextSibling; }
      else {
        if (!byKey) { byKey = {}; for (look = a; look; look = look.nextSibling) if (!(look.nodeType === 1 && look.hasAttribute('data-keep'))) (byKey[keyOf(look)] = byKey[keyOf(look)] || []).push(look); }
        var pool = byKey[keyOf(b)] || [], hit = null;
        while (pool.length && !hit) { hit = pool.shift(); if (hit._used || hit.parentNode !== o) hit = null; }
        if (hit) { hit._used = 1; if (hit !== a) o.insertBefore(hit, a); else a = a.nextSibling; one(hit, b); }
        else o.insertBefore(mark(b), a);
      }
      b = nx;
    }
    while (a) { nx = a.nextSibling; if (!(a.nodeType === 1 && a.hasAttribute('data-keep'))) o.removeChild(a); a = nx; }
    for (a = o.firstChild; a; a = a.nextSibling) if (a._used) a._used = 0;
  }
  function one(o, n) {
    if (o.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
    sync(o, n); o._k = undefined; keyOf(o);
    if (n.hasAttribute('data-once') && o._once === n.getAttribute('data-once')) return;   /* a drawing that is the same drawing */
    o._once = n.getAttribute('data-once');
    kids(o, n);
  }
  function patch(el, html) {
    if (!el) return;
    html = ico(html || '');
    if (el._h === html && el.firstChild) return;
    el._h = html;
    var t = D.createElement(el.nodeName);
    if (el.namespaceURI === 'http://www.w3.org/2000/svg') { t = D.createElement('div'); t.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg">' + html + '</svg>'; t = t.firstChild; }
    else { t = D.createElement('template'); t.innerHTML = html; t = t.content; }
    kids(el, t);
  }

  /* ==================================================================
     THE SIGNS — no emoji as pictures
     ==================================================================
     The painters write grain, craft and stories as one character each (they are also what a
     screen reader and every check reads). On its way to the screen the character becomes a drawn
     coin: one solid disc, one dark shape, the same on every phone, readable on any ground by day
     and by night. Inside an attribute it becomes the word. */
  var K0 = '#14161A';
  function disc(c, d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="' + c + '"/>' + d + '</svg>'; }
  function flat(d) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; }
  function ln(d, w) { return '<path d="' + d + '" fill="none" stroke="' + K0 + '" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function cu(d, w) { return flat('<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 3) + '" stroke-linecap="round" stroke-linejoin="round"/>'); }
  function fl(d) { return '<path d="' + d + '" fill="' + K0 + '"/>'; }
  var SIGN = {
    '🌾': ['grain', disc('#FFC233', ln('M12 20V10', 1.9) + fl('M12 11c-2.7 0-4-1.7-4-3.8 2.7 0 4 1.7 4 3.8zM12 11c2.7 0 4-1.7 4-3.8-2.7 0-4 1.7-4 3.8zM12 15.6c-2.7 0-4-1.7-4-3.8 2.7 0 4 1.7 4 3.8zM12 15.6c2.7 0 4-1.7 4-3.8-2.7 0-4 1.7-4 3.8zM12 8c-1.5-1.2-1.5-3.3 0-4.6 1.5 1.3 1.5 3.4 0 4.6z'))],
    '🛠': ['craft', disc('#FF8A5B', '<g transform="rotate(-42 12 12)" fill="' + K0 + '"><rect x="10.7" y="9" width="2.6" height="11" rx="1.3"/><rect x="6.6" y="4.6" width="10.8" height="5.2" rx="1.5"/></g>')],
    '📜': ['stories', disc('#C9B4FF', fl('M7 5.4h8.2A2.8 2.8 0 0 1 18 8.2v8.2a2.4 2.4 0 0 1-2.4 2.4H9.4A2.4 2.4 0 0 1 7 16.4z') + '<path d="M10 9.4h5M10 12.4h5M10 15.4h3" stroke="#C9B4FF" stroke-width="1.5" stroke-linecap="round"/>')],
    '🪔': ['lamp', disc('#FFDf9E', fl('M4.8 13h14.4c0 3.6-3.2 5.8-7.2 5.8S4.8 16.6 4.8 13z') + '<path d="M12 3.8c2.6 2.7 3 4.8 1.9 6.4-.9 1.3-2.9 1.3-3.8 0C9 8.6 9.4 6.5 12 3.800z" fill="#D4380D"/>')],
    '🛤': ['roads', disc('#8FD9C4', ln('M8 19c0-4 8-4 8-8 0-3-4-3-4-6', 3))],
    '⏳': ['time', disc('#FFC4DA', ln('M8 5.500h8M8 18.500h8', 2) + fl('M8.6 6h6.800c0 3-2.2 4.2-3.4 6 1.2 1.8 3.4 3 3.4 6H8.600c0-3 2.2-4.2 3.4-6-1.2-1.8-3.4-3-3.4-6z'))],
    '👤': ['people', disc('#A9D3FF', '<circle cx="12" cy="8.8" r="3.6" fill="' + K0 + '"/>' + fl('M5.4 19c.5-3.8 3.2-5.7 6.6-5.700s6.1 1.9 6.6 5.700z'))],
    '🛡': ['watch', disc('#BFE58A', fl('M12 4l6.5 2.200v4.900c0 4-2.6 7-6.5 8.7-3.9-1.7-6.5-4.7-6.5-8.700V6.200z'))],
    '🔒': ['locked', disc('#DAD3C2', '<rect x="6.5" y="10.5" width="11" height="8" rx="2" fill="' + K0 + '"/>' + ln('M8.8 10.500V8.600a3.2 3.2 0 0 1 6.4 0v1.9', 2))],
    '⚠': ['coming', disc('#CFC4F2', ln('M12 6v7', 2.8) + '<circle cx="12" cy="17.3" r="1.7" fill="' + K0 + '"/>')],
    '⚡': ['quarrel', disc('#FFB08A', fl('M13.6 3.800L6.8 13h4.300l-1 7.200L17.2 11h-4.400z'))],
    '⚓': ['sea road', disc('#9AD4EC', ln('M12 8.500V19M6 13.500c.4 3.4 2.8 5.5 6 5.500s5.6-2.1 6-5.500M9 11h6', 2) + '<circle cx="12" cy="6.4" r="1.9" fill="none" stroke="' + K0 + '" stroke-width="1.9"/>')],
    '🌫': ['mist', disc('#D5D8DF', ln('M6 9h9M8.5 12.500H18M6 16h8', 2.2))],
    '👑': ['capital', disc('#FFC233', fl('M5 8l3.6 3L12 5.6 15.4 11 19 8l-1.5 9h-11z'))],
    '🔍': ['look', disc('#A9D3FF', '<circle cx="11" cy="11" r="4.2" fill="none" stroke="' + K0 + '" stroke-width="2.2"/>' + ln('M14.3 14.300L18 18', 2.4))],
    '🔔': ['ready', disc('#FFC233', fl('M12 4.500c3 0 4.6 2.2 4.6 5v3.200l1.6 2.800H5.800l1.6-2.800V9.500c0-2.8 1.6-5 4.6-5z') + '<circle cx="12" cy="17.6" r="1.7" fill="' + K0 + '"/>')],
    '🪙': ['coins', disc('#FFC233', '<circle cx="12" cy="12" r="7" fill="none" stroke="' + K0 + '" stroke-width="2"/><circle cx="12" cy="12" r="2.2" fill="' + K0 + '"/>')],
    '🧭': ['today', disc('#8FD9C4', fl('M16.8 7.200l-3 6.6-6.6 3 3-6.600z'))],
    '🧱': ['brick', disc('#FF9E7A', fl('M5.5 8h6v3.500h-6zM12.5 8h6v3.500h-6zM9 12.500h6V16H9z'))],
    '🏺': ['pot', disc('#FF9E7A', fl('M9.5 5h5v1.800c2.5 1 3.5 3 3.5 5.2 0 3-2 5.5-3.5 7h-5C8 17.5 6 15 6 12c0-2.2 1-4.2 3.5-5.200z'))],
    '⚖': ['scales', disc('#C9B4FF', ln('M12 5v13.500M8.5 18.500h7M6 8h12M6 8l-2 5h4zM18 8l-2 5h4z', 1.7))],
    '💧': ['water', disc('#9AD4EC', fl('M12 4c3.3 4 5 6.6 5 9.200a5 5 0 0 1-10 0C7 10.6 8.7 8 12 4z'))],
    '🏰': ['fort', disc('#DAD3C2', fl('M5.5 18.500V7h2.600v2h2.600V7h2.600v2h2.600V7h2.600v11.500h-5v-3.500h-3v3.500z'))],
    '🚪': ['door', disc('#FF9E7A', fl('M8 5h8v14H8z') + '<circle cx="14" cy="12.3" r="1.1" fill="#FF9E7A"/>')],
    '🏹': ['bow', disc('#BFE58A', ln('M8 5c6 1.5 9.5 5 11 11M8 5l11 11M6 18l7-7', 1.9))],
    '❤': ['khushi', disc('#FF9FBC', fl('M12 18.6C8.600 16 5.800 13.700 5.800 10.700A3.300 3.300 0 0 1 12 9.100a3.300 3.300 0 0 1 6.200 1.600c0 3-2.800 5.300-6.200 7.900z'))],
    '★': ['', flat('<path d="M12 2.600l2.9 6.1 6.7.8-4.9 4.6 1.3 6.600L12 17.400l-6 3.3 1.3-6.600L2.4 9.500l6.7-.8z" fill="currentColor"/>')],
    '✓': ['', cu('M5 12.800l4.6 4.600L19.2 7', 3.6)],
    '✕': ['', cu('M6 6l12 12M18 6L6 18', 3.4)],
    '⬆': ['', cu('M12 20V5M5.5 11.500L12 5l6.5 6.5', 3.4)],
    '✚': ['', cu('M12 4.500v15M4.5 12h15', 3.6)],
    '⟲': ['', cu('M5 5v5.500h5.500M5.5 10a7.5 7.5 0 1 1-.7 5', 2.8)],
    '⟳': ['', cu('M19 5v5.500h-5.500M18.5 10a7.5 7.5 0 1 0 .7 5', 2.8)],
    '↺': ['', cu('M5 5v5.500h5.500M5.5 10a7.5 7.5 0 1 1-.7 5', 2.8)],
    '↶': ['', cu('M9 5L4.5 9.5 9 14M5 9.500h8.500a5.5 5.5 0 0 1 0 11H10', 2.8)],
    '⏸': ['', cu('M8.5 5.500v13M15.5 5.500v13', 4)],
    '▶': ['', flat('<path d="M7 4.500l12.5 7.500L7 19.500z" fill="currentColor"/>')],
    '⚑': ['', flat('<path d="M6 3.500v17" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M7 4.500h11.500l-3 4 3 4H7z" fill="currentColor"/>')]
  };
  /* the three things a city makes are the short game's own pictures (nagar.js): a sheaf, what this age
     builds with, a storyteller's cloth. One picture for one thing, on every page of either game. */
  function resSign(age) {
    var N = W.IND_NAGAR, im = function (f) { return '<img src="art/nagar/' + f + '.webp" alt="">'; };
    SIGN['🌾'][1] = im('i-grain'); SIGN['📜'][1] = im('i-story'); SIGN['🛠'][1] = im('i-' + (N && N.AGES[age] ? N.AGES[age].B[1] : 'brick'));
  }
  var VS = String.fromCharCode(0xFE0F) + '?';      /* the mark that asks for the coloured picture */
  var SIGN_RE = new RegExp('(<style[\\s\\S]*?<\\/style>|<text[\\s\\S]*?<\\/text>|<[^>]*>)|(' + Object.keys(SIGN).join('|') + ')' + VS, 'g');
  var WORD_RE = new RegExp('(' + Object.keys(SIGN).filter(function (k) { return SIGN[k][0]; }).join('|') + ')' + VS, 'g');
  function words(s) { return String(s).replace(WORD_RE, function (m, k) { return SIGN[k][0]; }); }
  function ico(html) {
    return String(html).replace(SIGN_RE, function (m, tag, k) {
      if (tag) return tag.charAt(1) === '/' ? tag : words(tag);
      return '<i class="si"><u>' + k + '</u>' + SIGN[k][1] + '</i>';
    });
  }

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* through the app's Store seam: a save belongs to ONE child of the household */
  var ST = function () { return window.IND_STORE || { kidGet: function (k) { return localStorage.getItem(k); }, kidSet: function (k, v) { localStorage.setItem(k, v); }, kidDel: function (k) { localStorage.removeItem(k); } }; };
  function load() { try { return JSON.parse(ST().kidGet(SAVE_KEY) || 'null'); } catch (e) { return null; } }
  /* ONE KEY, TWO SLOTS, AND THE LAMPS. The household backup carries exactly this key, so the
     campaign lives inside it rather than beside it: the free game at the top level (as every
     save before it), and under `lamps` the lamps lit, the chapters paid, the riddles answered
     right — and the chapter in progress, so starting a chapter never overwrites a long game
     and starting again never puts a lit lamp out. */
  var LAMPS = null;
  function save(g) {
    try {
      var lam = LAMPS || {};
      if (g && g.camp) {
        lam.run = g.won ? null : g; lam.last = 'camp';
        var cur = load() || {};
        cur.lamps = lam;
        ST().kidSet(SAVE_KEY, JSON.stringify(cur));
      } else if (g) {
        lam.last = 'free';
        g.lamps = lam;
        var str = JSON.stringify(g);
        delete g.lamps;
        ST().kidSet(SAVE_KEY, str);
      }
    } catch (e) {}
  }
  /* a finished or restarted FREE game: its slot empties, and the lamps stay lit */
  function wipe() {
    try {
      if (LAMPS) ST().kidSet(SAVE_KEY, JSON.stringify({ lamps: LAMPS }));
      else ST().kidDel(SAVE_KEY);
    } catch (e) {}
  }

  /* ==================================================================
     THE ENGINE
     ================================================================== */
  function sabhyata(host, opts, done) {
    injectCSS();
    var DATA = W.IND_SABHYATA, M = W.IND_MAP;
    if (!DATA || !M) { host.innerHTML = '<div class="sab-card">Sabhyata could not load its data.</div>'; return function () {}; }

    var SITES = DATA.sites, ERAS = DATA.eras;
    var byId = {}; SITES.forEach(function (s) { byId[s.id] = s; });
    /* keyboard order: roughly north-west to south-east, the direction history moved here */
    var order = SITES.slice().sort(function (a, b) { return (a.y - b.y) || (a.x - b.x); }).map(function (s) { return s.id; });

    var YIELD = { kheti: 'anna', shilpa: 'kala', vidya: 'katha' };
    var ICON = { anna: '🌾', kala: '🛠️', katha: '📜' };
    var RI = { anna: 'wheat', kala: 'hammer', katha: 'scroll' };

    /* ---- game state: a plain JSON snapshot, deliberately ---- */
    var G = null;
    var FIRST = 'dholavira';     /* where every journey begins — see needsRoad() */
    function fresh() {
      var st = {};
      SITES.forEach(function (s) { st[s.id] = { lv: 1, zzz: s.era > 0 || s.id !== FIRST, fade: -1, idle: 0, seen: false,
                                                bld: {}, mon: false, neg: 0, jobs: null, hero: null,
                                                /* `plan` is the city's build queue — see queueStep() */
                                                plan: [],
                                                found: s.id === FIRST }; });
      st[FIRST].seen = true;
      return { era: 0, res: { anna: T.startRes.anna, kala: T.startRes.kala, katha: T.startRes.katha },
               sites: st, routes: [], t: 0, utsav: 0, ev: null, score: 0, won: false,
               quests: {}, qdone: 0, lastq: 0,
               tech: {}, proj: null, rt: 0, warn: null, wonders: {}, capital: null, disp: null, lastd: 0, quizAt: {}, quizN: 0,
               kingdoms: {}, lastraid: 0, explorers: [],
               darshan: {}, sutra: {}, tre: {}, lastakal: 0, lastdarshan: 0, calmUntil: 0,
               /* the clock is the player's now: which speed, and whether the world
                  stops itself when something is waiting on a decision */
               speed: SPEED_DEFAULT, autoPause: true,
               /* the second tree, the cards it opens, and what is in force */
               riti: {}, pol: [], peaceMade: 0,
               /* the world beyond the map: who is asking, who is pleased, what has
                  been sold often enough to be cheap, and where there is a street of
                  ours overseas */
               req: {}, fav: {}, sold: {}, diaspora: {},
               /* the age's own tally, whether the last age was thin, what a golden age
                  dedicated itself to, and the record of the ages already passed */
               deeds: {}, dark: false, ded: null, ages: [], log: [], hushed: {},
               delta: null,
               /* which game this is: the long one (13 ages), the short one (3), or a campaign chapter */
               mode: 'long' };
    }

    /* ---- rules helpers ---- */
    function inEra(s) { return s.era <= G.era && inScope(s); }
    function found(id) { var q = G.sites[id]; return q && q.found; }
    function onMap(s) { return inEra(s) && found(s.id); }
    function hiddenSites() { return SITES.filter(function (x) { return inEra(x) && !found(x.id); }); }
    function connected(id) {
      return G.routes.some(function (r) { return r[0] === id || r[1] === id; });
    }
    function awake(id) { var q = G.sites[id]; return q && !q.zzz; }
    /* THE FIRST CITY NEEDS NO ROAD. "A story has to travel to be heard" is why a
       sleeping town waits for a road — but Dholavira is where the story starts, so
       nothing has to travel to it. Before this, a child who let it drift into the mist
       in the first minute, with nothing else yet found, was asked for a road that had
       nowhere to go: no road, no explorer from a sleeping city, no katha with nothing
       awake to earn it. A game over that never said so. */
    function needsRoad(id) { return id !== firstId() && !connected(id); }
    /* a road could be laid from here: somewhere else is on the map (tryRoute's own rule) */
    function roadable(id) { return SITES.some(function (o) { return o.id !== id && onMap(o); }); }
    function routed(a, b) {
      return G.routes.some(function (r) { return (r[0] === a && r[1] === b) || (r[0] === b && r[1] === a); });
    }
    /* CITIES RENAME ACROSS THE AGES — that is the truth of Indian cities:
       Pataliputra answers to Patna, Kashi to Banaras to Varanasi, Bombay to
       Mumbai. nameOf() gives the name the current age uses; the old names
       are announced when the age turns, never erased. */
    function nameOf(s) {
      var n = s.name;
      (s.renames || []).forEach(function (r) { if (r.era <= G.era) n = r.name; });
      return n;
    }
    /* HERITAGE — the answer to "too many cities". Two full ages after its own,
       an awake city folds into memory: its people walk to a living neighbour
       (which grows), its monument keeps shining and still earns katha, and
       nothing there needs tending again. The causes are the ages themselves —
       rivers shift, rains move, roads go elsewhere — NEVER war (docs/05 §7:
       the only antagonist in this game is the impersonal mist). */
    function isHer(id) { var q = G.sites[id]; return !!(q && q.her); }
    function eraDone() {
      return SITES.every(function (s) { return !inEra(s) || (found(s.id) && awake(s.id)); });
    }
    function canAdvance() {
      if (!(G.era < maxEra() && sysOn('advance'))) return false;
      /* the age's goal met turns the age too (owner, 9 Oct 2026) */
      if (G.goal && G.goal.met && G.goal.era === G.era) return true;
      return eraDone() && G.res.katha >= ERAS[G.era].katha;
    }
    function allAwake() { return SITES.every(function (s) { return awake(s.id); }); }

    /* ================================================================
       QUESTS — the game's sense of direction. A folk of the city asks for
       something the verbs can already do; the scroll badge on the lamp is
       the "come here" and the reward is katha, the era-gating currency —
       so quests ARE the road to the next age, not a side dish.
       ================================================================ */
    var FOLK = { kheti: 'the granary keeper', shilpa: 'the master builder', vidya: 'the teacher' };
    var BLD = DATA.buildings, TECHS = DATA.techs, PORTS = DATA.ports || [];
    var RITI = DATA.riti || [], POLS = DATA.policies || [];
    var POL_BY = {}; POLS.forEach(function (x) { POL_BY[x.id] = x; });
    var TECH_BY = {}; TECHS.forEach(function (x) { TECH_BY[x.id] = x; });
    var RITI_BY = {}; RITI.forEach(function (x) { RITI_BY[x.id] = x; });

    /* ==================================================================
       THE TREES — what is open, what it costs, and what doing the thing is worth
       ==================================================================
       Research was a flat list gated only by the age, so "open" meant nothing except
       "old enough", and the order was never forced by anything. `needs` makes it a
       tree, and the tree is what turns a shopping list into a route. */
    function techOpenFor(t) {
      if (!t || t.era > G.era) return false;
      if (!doorShown('doors', t.id)) return false;
      return (t.needs || []).every(function (n) { return !!G.tech[n]; });
    }
    function ritiOpenFor(r) {
      if (!r || r.era > G.era) return false;
      if (campOff('riti') || !doorShown('ritiDoors', r.id)) return false;
      return (r.needs || []).every(function (n) { return !!(G.riti || {})[n]; });
    }
    /* A CHAPTER SHOWS ITS OWN DOORS (E2): "two doors — learn the script, then the edicts". In a
       campaign chapter Vidya, Riti and the policy slots offer only what the chapter names;
       free play offers everything, as it always did. */
    function doorShown(key, id) {
      if (!G || !G.camp) return true;
      var ch = campCh(); return !!ch && (ch[key] || []).indexOf(id) >= 0;
    }
    function techMissing(t) {
      return (t.needs || []).filter(function (n) { return !G.tech[n]; })
        .map(function (n) { return TECH_BY[n] ? TECH_BY[n].name : n; });
    }
    function ritiMissing(r) {
      return (r.needs || []).filter(function (n) { return !(G.riti || {})[n]; })
        .map(function (n) { return RITI_BY[n] ? RITI_BY[n].name : n; });
    }

    /* A WIDE REALM SHOULD NOT MAKE LEARNING FREE. Costs were flat, so by the middle
       ages a big network bought every door the turn it opened and the tree stopped
       being a choice. The price now rises gently with how much there is to teach. */
    function techScale() {
      var woke = SITES.filter(function (x) { return inEra(x) && awake(x.id); }).length;
      return 1 + Math.max(0, woke - 3) * 0.06;
    }
    function techCost(t) {
      var c = costOf(t.cost, 'tech'), out = {};
      Object.keys(c).forEach(function (k) { out[k] = Math.round(c[k] * techScale()); });
      return out;
    }

    /* ==================================================================
       EUREKA — doing the thing part-learns the thing
       ==================================================================
       The best teaching mechanic in the genre, and it belongs in a learning app more
       than it does in a strategy game: a child who has sown three fields has already
       met the reason the plough matters, and the research should say so rather than
       asking them to read it off a card. Every `boost` in the data names something
       countable, and every name below is counted — a boost whose `of` nothing reads
       would silently never fire. */
    function eurekaCount(of) {
      var n = 0;
      if (of === 'routes') return G.routes.length;
      if (of === 'woken') return SITES.filter(function (x) { return inEra(x) && awake(x.id); }).length;
      if (of === 'monuments') return SITES.filter(function (x) { return G.sites[x.id].mon; }).length;
      if (of === 'ports') return G.routes.filter(function (r) {
        return PORTS.indexOf(r[0]) >= 0 || PORTS.indexOf(r[1]) >= 0; }).length;
      if (of === 'peace') return G.peaceMade || 0;
      /* otherwise it is a build group: count the pieces of that group on every board */
      SITES.forEach(function (x) {
        if (!inEra(x)) return;
        (G.sites[x.id].kit || []).forEach(function (b) {
          var it = BY_PART[b.p]; if (it && (it.g === of || (of === 'work' && /^(market|store|guard)$/.test(it.g)))) n++;
        });
      });
      return n;
    }
    /* how much of this research is already paid for by what the player has done */
    function eurekaPct(t) {
      if (!t || !t.boost) return 0;
      var have = eurekaCount(t.boost.of);
      if (have < t.boost.n) return 0;
      return Math.min(0.9, t.boost.by);
    }

    /* ==================================================================
       POLICIES — reversible, because a child should be able to change their mind
       ================================================================== */
    function polSlots() { return 1 + Math.floor(Object.keys(G.riti || {}).length / 3); }
    function polHeld() { return (G.pol || []).filter(Boolean); }
    function polEff(key) {
      var v = 0, seen = false;
      polHeld().forEach(function (pid) {
        var c = POL_BY[pid];
        if (c && c.eff && c.eff[key] != null) { seen = true; v = c.eff[key]; }
      });
      return seen ? v : null;
    }
    function polOpen() {
      return RITI.filter(function (r) { return (G.riti || {})[r.id]; })
                 .map(function (r) { return r.gives; });
    }

    /* ==================================================================
       GOODS AND KHUSHI — variety, not volume
       ==================================================================
       Every city produced the same three numbers, so one more road was worth exactly
       what any other road was worth: eight farming towns beat four farms, two
       workshops and two schools, which is the opposite of the lesson a trade game
       should teach. A good is a category (the city's own kind, crossed with the part
       of the country it stands in) and a realm's contentment is how many DIFFERENT
       ones its roads reach. */
    var REGIONS = DATA.regions || {}, GOODNM = DATA.goodNames || {};
    function goodOf(id) {
      var x = byId[id]; if (!x) return null;
      var nm = GOODNM[x.kind], rg = REGIONS[x.state];
      return (nm && rg) ? (nm + ' of the ' + rg) : null;
    }
    /* which goods the realm can actually reach: a city on no road trades with nobody,
       so its good does not count -- that is what makes a road to somewhere DIFFERENT
       the interesting move rather than another road to somewhere the same. */
    function goodsReached() {
      var out = {};
      SITES.forEach(function (x) {
        if (!inEra(x) || !awake(x.id)) return;
        if (!connected(x.id) && G.capital !== x.id) return;
        var g = goodOf(x.id); if (g) out[g] = (out[g] || 0) + 1;
      });
      return out;
    }
    function khushiWant() {
      var arr = DATA.khushi || [];
      var w = arr[Math.min(G.era, arr.length - 1)] || 1;
      if (G && G.camp) {
        /* NEVER PROMISE WHAT THE MAP CANNOT DELIVER (master F, E7): a chapter asks for no more
           kinds of thing than its own living places can make */
        var kinds = {};
        SITES.forEach(function (x) { if (inEra(x) && !isHer(x.id)) { var g = goodOf(x.id); if (g) kinds[g] = 1; } });
        w = Math.min(w, Math.max(1, Object.keys(kinds).length));
      }
      return w;
    }
    function khushiHave() { return Object.keys(goodsReached()).length; }
    /* short of variety the realm grows restless. It is never shamed and always
       fixable by reaching somewhere new -- docs/16: a fading thing is sad, not scary. */
    /* A GENEROUS OPENING (master E.5, C9): a lone first city has nothing to be short of — it
       is the whole realm, and "0/1 restless" from turn one cost it its only grain. Restlessness
       waits until there is a second living place to compare home with. */
    function restless() {
      if (campOff('goods')) return 0;      /* goods are chapter 7's lesson: before it, nobody is restless */
      if (G.era === 0 && SITES.filter(function (x) { return inEra(x) && awake(x.id) && !isHer(x.id); }).length <= 1) return 0;
      return Math.max(0, khushiWant() - khushiHave());
    }

    /* WHY IS IT SEVEN — the card. Built from the ledger yieldOf fills on its own pass,
       so what a child reads and what the city pays can never disagree. */
    function yieldCard(id) {
      var x = byId[id]; if (!x) return;
      var led = [], y = yieldOf(x, led);
      if (!y) {
        showOverlay('<h3>' + esc(nameOf(x)) + '</h3><p>It is asleep, and earns nothing until it is woken.</p>' +
          '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Back</button></div>');
        return;
      }
      var rows = ['anna', 'kala', 'katha'].map(function (k) {
        var mine = led.filter(function (l) { return l.k === k && l.n; });
        if (!mine.length && !y[k]) return '';
        return '<div class="sab-brk"><b>' + ICON[k] + ' ' + y[k] + '</b>' +
          mine.map(function (l) {
            return '<span>' + (l.n > 0 ? '+' : '') + l.n + ' <i>' + esc(l.why) + '</i></span>';
          }).join('') + '</div>';
      }).filter(Boolean).join('');
      var appetite = Math.round(popOf(id) * T.eat * (polEff('eat') || 1) * 10) / 10;
      showOverlay('<div class="mono">Where the numbers come from</div>' +
        '<h3>' + esc(nameOf(x)) + ' — every year</h3>' +
        rows +
        '<p class="tiny">And ' + popOf(id) + ' people eat ' + appetite +
        ' 🌾 a year. This is exactly what the city is paid.</p>' +
        '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">I see</button></div>');
    }

    /* ==================================================================
       THE TURN'S OWN REPORT, AND THE ONE THING TO DO NEXT
       ==================================================================
       The feed is a single line and the world keeps talking over it, so everything that
       happened in a turn was announced and then immediately overwritten. A digest keeps
       the turn's three most important facts where they can be read at leisure.

       And the advisor answers the question the founder's note was really asking. "I'm
       not making strategic decisions" is partly a systems problem, which the other
       forty-nine items address, and partly this: a child who does not know what the
       game wants next does nothing, and doing nothing looks exactly like a game with
       nothing in it. */
    function digest(line) {
      if (!G.log) G.log = [];
      G.log.unshift({ t: G.t, s: line });
      if (G.log.length > 40) G.log.length = 40;
    }
    /* ONE SUGGESTION, never a list: a list is another thing to read.
       MITHU LEADS (sabhyata-master C.4 #2, B6). Following him for ninety turns used to give one
       city awake and grain at 0: his line pointed at nothing, his tap selected nothing, and he
       ranked a technology above "the age can turn". Now every line names an action, his tap DOES
       it (or takes you to the place it is about), and he ranks the age turn, then whatever is
       asking for help, then the next lamp, then the economy. When there is genuinely nothing to
       do, the action is the year itself — never a dead tap. */
    function advise() {
      var A = function (why, actn, go, x) {
        var o = { why: why, act: actn, go: go || null, label: 'Do it', short: '' };
        Object.keys(x || {}).forEach(function (k) { o[k] = x[k]; });
        return o;
      };
      var rc = costOf({ kala: T.routeCost }, 'route');
      /* 1 — the age turn, the one decision that cannot wait for anything else */
      if (canAdvance()) return A('Every lamp of this age is lit. The age can turn.', 'advance', null,
        { label: 'Turn the age', short: 'turn the age' });
      /* 2 — whoever is asking: a lean season, then the decisions with deadlines */
      if (G.ev && byId[G.ev.id]) return A(nameOf(byId[G.ev.id]) + ' is asking for grain — send ' + T.eventAsk + ' 🌾 down the road.',
        G.res.anna >= T.eventAsk ? 'help' : 'select', G.ev.id, { label: 'Send the grain', short: 'grain for ' + nameOf(byId[G.ev.id]) });
      /* a warning is answered at the gate: go in, put a watch on it, then let the year come */
      if (G.warn && byId[G.warn.id] && awake(G.warn.id)) {
        var wid = G.warn.id, wn = nameOf(byId[wid]), wr = null;
        (DATA.raids || []).forEach(function (r3) { if (r3.id === G.warn.raid) wr = r3; });
        var need = (wr ? wr.str : 5) + Math.floor(G.era / 3) + (keyCity(wid) ? 2 : 0), have = defenceOf(wid).total;
        /* a gate that is ready needs nothing more: on to the next lamp */
        var yard = city === wid && !!placeable(wid, 'kiln');
        var canHelp = (jobOpen(wid, 'rakshak') && spareHand(wid)) || (sysOn('buildings') && !!placeable(wid, 'kiln'));
        if (have < need && sysOn('jobs') && sysOn('city') && canHelp) {
          if (city !== wid) return A('Something is coming to ' + wn + ': the gate needs ' + need + ' and has ' + have + '. Go in and set a watch.', 'city', wid,
            { label: 'Go in', short: 'a watch at ' + wn });
          /* only while a hand is left to move: a gate that has every hand on it already is done
             asking, and the year comes (a tap that changed nothing was a loop, not a step) */
          if (jobOpen(wid, 'rakshak') && spareHand(wid)) return A('Put a guard on the gate — ' + have + ' of ' + need + ' so far.', 'watch', wid,
            { label: 'Add a guard', short: 'a guard at ' + wn });
          if (yard) return ADplace(A, wid, 'kiln', 'Every hand in ' + wn + ' is busy. ' + cap1(withAn(kindName('kiln'))) + ' is worth 2 more on watch.', 'a wall at ' + wn);
        }
        /* nothing can be done this minute: say what would help and what it still needs, not something else */
        var kc = costOf(BY_PART.kiln.cost, 'building');
        if (have < need && !canHelp && sysOn('buildings') && bestFor(wid, 'kiln') && !canPay(kc)) return A('Something is coming to ' + wn + ': the gate needs ' + need + ' and has ' + have + '. ' + cap1(withAn(kindName('kiln'))) + ' would help. It ' + shortOf(kc) + ': spend a year.', 'turn', wid,
          { label: 'Next year', short: 'a watch at ' + wn });
      }
      /* ground paid for and not yet pointed at: the arrows are on the picture, and he can point too */
      if (city && G.sites[city].ask) { var wy = waysOf(city), w9 = wy.filter(function (d) { return d.id === 's'; })[0] || wy[0]; return A('Which way should ' + nameOf(byId[city]) + ' grow? Press an arrow, or ask me.', 'way', city, { d: w9.id, label: 'You choose, Mithu', short: 'which way ' + nameOf(byId[city]) + ' grows' }); }
      /* IN A CHAPTER, the goal's urgent parts first: a quarrel to sit, a ship to answer, a school
         or a great work to begin while the coins are there (they run on their own clock) */
      var ce = G.camp ? campAdvise(A, 'early') : null;
      if (ce) return ce;
      /* the things waiting in a city you are not standing in (you can see the bell in this one) —
         in a chapter, the goal's own parts say these, by name */
      /* IN THE CITY YOU ARE IN, HE DOES THE THING (24 Dec 2026). With something waiting in two cities he
         used to send the child from one to the other and back for ever (found by following him through the
         long game: turn 36, Sanchi and Ajanta), because he only ever named the city they were NOT in. And
         each thing is pointed at once a year (`mSaw`, set when his tap is pressed): a scroll left open is
         the child's to answer, and Mithu goes on. */
      var here = city && !G.camp && awake(city) && !isHer(city) && !(G.warn && G.warn.id === city) ? cityJobsWaiting(city) : [];
      for (var hi = 0; hi < here.length; hi++) {
        var hj = here[hi], hk = { Panchayat: 'quarrel', Quest: 'quest', Teacher: 'guru', 'Great one': 'hero' }[hj.name];
        if (mSaw[city + ':' + hj.name] === G.t) continue;
        if (hj.act === 'mon') return A(nameOf(byId[city]) + ' is ready for its great work (' + costStr(costOf(T.monCost[byId[city].era], 'monument')) + ') — lay the foundation.',
          'mon', city, { saw: city + ':' + hj.name, label: 'Begin the monument', short: 'the monument at ' + nameOf(byId[city]) });
        if (hj.name === 'Teacher') return A('The teacher in ' + nameOf(byId[city]) + ' has a question for you.', 'quiz', city,
          { saw: city + ':' + hj.name, label: 'Ask the teacher', short: 'the teacher’s question' });
        if (hk && !(openCall && openCall.id === city && openCall.k === hk && G.callAt)) return A(
          hk === 'quest' ? 'Somebody in ' + nameOf(byId[city]) + ' is asking you something.' : hk === 'hero' ? 'A great one has come to ' + nameOf(byId[city]) + '.' : 'A quarrel is waiting for you in ' + nameOf(byId[city]) + '.',
          'call', city, { saw: city + ':' + hj.name, k: hk, label: hk === 'quest' ? 'Hear them' : hk === 'hero' ? 'Meet them' : 'Settle the quarrel', short: hj.name.toLowerCase() + ' in ' + nameOf(byId[city]) });
      }
      var L = decisionList().filter(function (x) { return !(city && x.id === city) && !(G.warn && x.id === G.warn.id) && mSaw[x.id + ':go'] !== G.t; });
      if (L.length && !G.camp) return A(nameOf(byId[L[0].id]) + ' wants you — ' + L[0].why + '.',
        sysOn('city') && awake(L[0].id) && !isHer(L[0].id) ? 'city' : 'select', L[0].id,
        { saw: L[0].id + ':go', label: 'Go there', short: nameOf(byId[L[0].id]) + ' — ' + L[0].why });
      /* 3 — the next lamp: hold what is fading, wake what is reached, reach what is found, find */
      var fading = SITES.filter(function (x) {
        return onMap(x) && awake(x.id) && !isHer(x.id) && G.sites[x.id].fade >= 0 && !connected(x.id);
      })[0];
      if (fading && sysOn('road')) {
        var ff = nearAwake(fading.id);
        if (ff) return A('The mist is thickening over ' + nameOf(fading) + ' — a road holds it (' + costStr(rc) + ').',
          canPay(rc) ? 'road' : 'turn', fading.id, { from: ff.id, to: fading.id, label: canPay(rc) ? 'Build the road' : 'Next year',
            short: 'road to ' + nameOf(fading) });
      }
      var zz = SITES.filter(function (x) { return onMap(x) && !awake(x.id) && !needsRoad(x.id); })[0];
      if (zz && sysOn('wake')) {
        var wc = wakeCost(zz.id);
        if (G.res.katha >= wc) return A((connected(zz.id) ? 'A road already reaches ' + nameOf(zz) + '.'
                                                         : nameOf(zz) + ' is where the story began — it needs no road.') +
                                        ' Wake it and its story is yours.', 'wake', zz.id,
          { label: 'Wake ' + nameOf(zz), short: 'wake ' + nameOf(zz) });
        return A('Waking ' + nameOf(zz) + ' takes ' + wc + ' 📜 and you have ' + Math.floor(G.res.katha) +
          ' — spend a year, and the tellers earn more.', 'turn', zz.id, { label: 'Next year', short: 'stories to wake ' + nameOf(zz) });
      }
      var far = SITES.filter(function (x) { return onMap(x) && !awake(x.id) && !isHer(x.id); })[0];
      if (far && sysOn('road')) {
        var fr = nearAwake(far.id);
        if (fr && canPay(rc)) return A(nameOf(far) + ' is found but unreached — a road from ' + nameOf(fr) + ' (' + costStr(rc) + ') lets you wake it.',
          'road', far.id, { from: fr.id, to: far.id, label: 'Build the road', short: 'road to ' + nameOf(far) });
        if (fr) return A('A road to ' + nameOf(far) + ' needs ' + costStr(rc) + ' — spend a year, and the makers make more.',
          'turn', far.id, { label: 'Next year', short: 'craft for the road to ' + nameOf(far) });
      }
      var gap = netGap();
      if (gap && sysOn('road')) return A(nameOf(byId[gap[1]]) + ' is awake but on no road of yours — join it to ' + nameOf(byId[gap[0]]) + ' (' + costStr(rc) + ').',
        canPay(rc) ? 'road' : 'turn', gap[1], { from: gap[0], to: gap[1], label: canPay(rc) ? 'Build the road' : 'Next year',
          short: 'road to ' + nameOf(byId[gap[1]]) });
      if (hiddenSites().length && sysOn('explore')) {
        if (G.explorers.length) return A('Your explorer is out in the mist, and will find somewhere new ' + walkLeft() + '.', 'turn', null,
          { label: 'Next year', short: 'the explorer walks' });
        var from = explorerFrom();
        if (from && G.res.anna >= T.exploreCost) return A('There is country nobody has walked yet. Send an explorer from ' + nameOf(from) +
          ' (' + T.exploreCost + ' 🌾).', 'explore', from.id, { from: from.id, label: 'Send an explorer', short: 'send an explorer' });
        if (from) return A('An explorer needs ' + T.exploreCost + ' 🌾 for the road — spend a year and the fields fill.', 'turn', null,
          { label: 'Next year', short: 'grain for an explorer' });
      }
      /* 3¼ — THE CHAPTER'S GOAL, part by part (E5): the first part not yet true, as a thing to do */
      var cr = G.camp ? campAdvise(A, 'rest') : null;
      if (cr) return cr;
      /* 3½ — THE AGE'S GOAL, part by part, before the clock runs out (owner, 9 Oct 2026) */
      if (G.goal && !G.goal.met && !G.camp) {
        var gd = ageGoalDef(G.goal.era), gneed = gd ? goalNeed(gd) : {}, ghave = goalHave(), left = G.goal.due - G.t;
        if (gneed.water && ghave.water < gneed.water && sysOn('buildings') && mSaw['goal:water'] !== G.t) {
          var wc = city && !isHer(city) && placeable(city, 'tank') ? byId[city] : SITES.filter(function (x) { return onMap(x) && awake(x.id) && !isHer(x.id) && placeable(x.id, 'tank'); })[0];
          if (wc) {
            if (city === wc.id) return ADplace(A, wc.id, 'tank', 'The age’s goal needs water (' + ghave.water + ' of ' + gneed.water + '). Build ' + withAn(kindName('tank')) + '.', 'water in ' + nameOf(wc) + ' · ' + left + ' years');
            return A(gd.title + ' comes in ' + left + ' years — the realm needs water kept in ' + gneed.water + ' places. Build ' + withAn(kindName('tank')) + ' in ' + nameOf(wc) + '.', 'city', wc.id,
              { label: 'Go in', short: 'water in ' + nameOf(wc) + ' · ' + left + ' years' });
          }
        }
        /* the goal asks for more grain than the stores can hold: the lid has to rise first */
        if (gneed.grain && gneed.grain > storeCap() && sysOn('buildings') && mSaw['goal:grain'] !== G.t) {
          if (sysOn('vidya') && !G.tech.plough && !G.proj && TECH_BY.plough && techOpenFor(TECH_BY.plough)) return A('The stores hold ' + storeCap() + ' 🌾 and ' + gd.title.toLowerCase() + ' needs ' + gneed.grain +
            ' — learn the Plough (' + costStr(techCost(TECH_BY.plough)) + '), and a granary can be built.', canPay(techCost(TECH_BY.plough)) ? 'learn' : 'turn', null,
            { t: 'plough', label: canPay(techCost(TECH_BY.plough)) ? 'Begin the Plough' : 'Next year', short: 'a granary · ' + left + ' years' });
          var gcity = SITES.filter(function (x) { return onMap(x) && awake(x.id) && !isHer(x.id) && !G.sites[x.id].bld.granary && placeable(x.id, 'store'); })[0];
          if (gcity) return city === gcity.id ? ADplace(A, gcity.id, 'store', 'The stores hold ' + storeCap() + ' 🌾 and the goal needs ' + gneed.grain + '. Build ' + withAn(kindName('store')) + '.', 'a store · ' + left + ' years')
            : A('The stores hold ' + storeCap() + ' 🌾 and the goal needs ' + gneed.grain + ' — build ' + withAn(kindName('store')) + ' in ' + nameOf(gcity) + '.', 'city', gcity.id, { label: 'Go in', short: 'a store · ' + left + ' years' });
        }
        if (gneed.guard && ghave.guard < gneed.guard && sysOn('jobs')) {
          var gc0 = SITES.filter(function (x) { return onMap(x) && awake(x.id) && !isHer(x.id) && jobOpen(x.id, 'rakshak'); })[0];
          if (gc0) {
            if (city === gc0.id) return A('The age’s goal needs watchers (' + ghave.guard + ' of ' + gneed.guard + ') — put a guard on the gate.', 'watch', gc0.id,
              { label: 'Add a guard', short: 'a watch in ' + nameOf(gc0) });
            return A(gd.title + ' comes in ' + left + ' years — set a watch in ' + nameOf(gc0) + '.', 'city', gc0.id, { label: 'Go in', short: 'a watch in ' + nameOf(gc0) });
          }
        }
      }
      /* 4 — the economy, once the lamps of the age are all reached */
      if (restless()) return A('The realm is restless — reach somewhere unlike home and it lifts.', 'turn', null,
        { label: 'Next year', short: 'somewhere unlike home' });
      var growable = SITES.filter(function (x) {
        var q = G.sites[x.id];
        return inEra(x) && awake(x.id) && !isHer(x.id) && q.lv < T.maxLevel && canPay(growCostOf(x.id));
      })[0];
      var villager = SITES.filter(function (x) {
        return onMap(x) && awake(x.id) && !isHer(x.id) && villageRoom(x.id) > 0 && !mSaw['novillage:' + x.id] && canPay(costOf(VILLAGE_COST, 'building'));
      })[0];
      if (villager && sysOn('buildings')) return A(nameOf(villager) + ' has grown enough to found a village on open land nearby (' +
        costStr(costOf(VILLAGE_COST, 'building')) + ').', 'village', villager.id, { label: 'Found a village', short: 'a village for ' + nameOf(villager) });
      /* IN A CITY WITH ROOM AND THE MEANS, he names the one building worth most here, and where */
      if (city && awake(city) && !isHer(city) && sysOn('buildings')) { var nb = nextBuilding(city); if (nb) return ADplace(A, city, nb, cap1(withAn(kindName(nb))) + ' would do well in ' + nameOf(byId[city]) + '. ' + BY_PART[nb].what + '.', kindName(nb).toLowerCase() + ' in ' + nameOf(byId[city])); }
      if (growable && sysOn('grow') && city === growable.id) return A(nameOf(growable) + ' is ready for level ' + (G.sites[growable.id].lv + 1) + ' (' +
        costStr(growCostOf(growable.id)) + ').', 'grow', growable.id, { label: 'Grow it', short: 'grow ' + nameOf(growable) });
      if (growable && sysOn('grow') && sysOn('city')) return A(nameOf(growable) + ' can grow to level ' + (G.sites[growable.id].lv + 1) +
        ' — step inside and grow it.', 'city', growable.id, { label: 'Go in', short: 'grow ' + nameOf(growable) });
      var open = TECHS.filter(function (t) { return techOpenFor(t) && !G.tech[t.id] && canPay(techCost(t)); })[0];
      /* the school's doors are the child's to choose from; asked again with them open, he begins one */
      if (open && !G.proj && sysOn('vidya')) return techOpen
        ? A('Begin ' + open.name + ' (' + costStr(techCost(open)) + ').', 'learn', null, { t: open.id, label: 'Begin ' + open.name, short: open.name })
        : A('The school could begin ' + open.name + '.', 'vidya', null, { label: 'Open Ideas', short: open.name });
      var ask = Object.keys(G.req || {})[0];
      if (ask && canSupply(G.req[ask].want) && sysOn('sea')) return A('Somebody overseas is waiting on a road you already have.', 'world', null,
        { label: 'The sea roads', short: 'a ship is waiting' });
      if (G.era < maxEra() && !G.camp) return A(Math.max(0, ERAS[G.era].katha - Math.floor(G.res.katha)) + ' more 📜 turns the age — spend a year, and every teller earns.',
        'turn', null, { label: 'Next year', short: '📜 for the next age' });
      return A('Nothing needs you this minute — spend a year and let the stores fill.', 'turn', null,
        { label: 'Next year', short: 'next year' });
    }
    function cap1(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
    /* can this kind be built, or an old one changed, in this city today? the plot, or null */
    function placeable(id, p) { var c = bestFor(id, p); return c && canPay(priceOf(id, p, c[0], c[1])) ? c : null; }
    /* the building this city would gain most from: a kind it has none of first, then an old kind to be
       changed to this age's way, then whatever earns most on the plots that are left */
    function nextBuilding(id) {
      /* three a year is plenty: then the year turns, and the child sees what they gave (he once filled a rich
         city with five markets before he let the year move) */
      if (G.mb && G.mb[0] === G.t && G.mb[1] >= 3) return null;
      var few = G.res.anna < 40 ? 2.5 : 1, order = ['field', 'tank', 'home', 'store', 'beads', 'tree', 'market', 'kiln'], miss = null, old = null, best = null, bs = 0;
      order.forEach(function (p) {
        var c = placeable(id, p); if (!c) return;
        var was = plotAt(id, c[0], c[1]);
        if (!builtCount(id, p)) { miss = miss || p; return; }
        if (was) { if (!learned(id, p)) old = old || p; return; }
        if (!learned(id, p)) { old = old || p; return; }
        var pv = adjPreview(id, p, c[0], c[1]), n = pv.base.pop / 2 - builtCount(id, p) * .6; KEYS4.forEach(function (k) { n += (pv.bonus[k] * 1.2 + pv.base[k] / (k === 'watch' ? 4 : 1)) * (k === 'anna' ? few : 1); });
        if (n > bs) { bs = n; best = p; }
      });
      return miss || old || best;
    }
    /* one step of his: the building in the child's hand and its plot glowing; pressed again, he sets it down */
    function ADplace(A, id, p, why, short) { var held = hold && hold.p === p && hold.best; return A(why, 'place', id, { p: p, label: held ? 'Build it there' : 'Build ' + withAn(kindName(p)), short: short }); }
    /* MITHU LEADS THROUGH THE CHAPTER (E5, C.4 #2). Each part of the goal that is not yet true
       becomes one thing to do, and his tap does it — the very function the child's own button
       calls. 'early' is what should not wait (a quarrel, a ship, a school or a great work that
       runs on its own clock); 'rest' is everything else, the doable before the waiting. */
    function campAdvise(A, phase) {
      var ch = campCh(); if (!ch || G.camp.done) return null;
      var P = campParts(ch).filter(function (p) { return !p.ok; });
      var nm = function (id) { return byId[id] ? nameOf(byId[id]) : id; };
      var live = function (id) { return awake(id) && !isHer(id); };
      var doable = [], waiting = [];
      var ADD = function (adv) { if (adv) (adv.act === 'turn' ? waiting : doable).push(adv); };
      if (phase === 'early') {
        if (G.disp && sysOn('quarrels')) {
          var fi = G.tech.panchayat ? -1 : -2;
          if (fi === -2) G.disp.fix.forEach(function (fx, i) { if (fi === -2 && canPay(costOf(fx.cost, 'peace'))) fi = i; });
          if (fi > -2) return A(nm(G.disp.a) + ' and ' + nm(G.disp.b) + ' have quarrelled. Go in and settle it.', 'peace', G.disp.a,
            { i: fi, label: 'Settle the quarrel', short: 'the quarrel' });
        }
        var open = Object.keys(G.req || {}).filter(function (pid) { return canSupply(G.req[pid].want); })[0];
        if (open && sysOn('sea')) return A(partnerName(open) + ' is asking for ' + G.req[open].want + ', and a road of yours reaches it — send it.',
          'fill', null, { p: open, label: 'Send it', short: 'a ship for ' + partnerName(open) });
        for (var i = 0; i < P.length; i++) {
          var p = P[i];
          if (p.k === 'tech' && sysOn('vidya') && !G.proj && techOpenFor(TECH_BY[p.id]) && canPay(techCost(TECH_BY[p.id])))
            return A('Begin ' + p.label + ' in Ideas (' + costStr(techCost(TECH_BY[p.id])) + ') — the school works while you do everything else.',
              'learn', null, { t: p.id, label: 'Begin ' + p.label, short: p.label });
          if (p.k === 'mon' && live(p.at) && G.sites[p.at].lv >= 3 && !G.sites[p.at].monB && monAllowed(p.at) &&
              worksRunning() < worksCap() && canPay(costOf(T.monCost[byId[p.at].era], 'monument')))
            return A('Lay the foundation at ' + nm(p.at) + ' (' + costStr(costOf(T.monCost[byId[p.at].era], 'monument')) + ') — it rises while you work.',
              'mon', p.at, { label: 'Begin the monument', short: 'the monument at ' + nm(p.at) });
        }
        return null;
      }
      /* every plot is taken: the ground has to open before anything more can stand here */
      var noRoom = function (id, kind) {
        if (bestFor(id, kind) || G.sites[id].lv >= T.maxLevel) return false;
        var g0 = growCostOf(id);
        ADD(canPay(g0) ? A('Every plot in ' + nm(id) + ' is taken. Grow it (' + costStr(g0) + '), and there is room.', 'grow', id, { label: 'Grow ' + nm(id), short: 'grow ' + nm(id) })
          : A('Every plot in ' + nm(id) + ' is taken, and growing it ' + shortOf(g0) + '. Spend a year.', 'turn', id, { label: 'Next year', short: 'grow ' + nm(id) }));
        return true;
      };
      P.forEach(function (p) {
        var q = G.sites[p.at || p.id] || null;
        if (p.k === 'tech') {
          var td = TECH_BY[p.id]; if (!td || !sysOn('vidya')) return;
          if (G.proj) { ADD(A('The school is at work on ' + ((TECH_BY[G.proj.id] || {}).name || 'its lesson') + ' — spend a year, and it gets closer.',
            'turn', null, { label: 'Next year', short: 'the school is at work' })); return; }
          if (!techOpenFor(td)) return;
          var tc = techCost(td);
          ADD(canPay(tc) ? A('Begin ' + td.name + ' in Ideas (' + costStr(tc) + ').', 'learn', null, { t: p.id, label: 'Begin ' + td.name, short: td.name })
                         : A(td.name + ' ' + shortOf(tc) + ' — spend a year, and the tellers earn it.', 'turn', null, { label: 'Next year', short: td.name }));
        } else if (p.k === 'riti') {
          var rd = RITI_BY[p.id]; if (!rd || !ritiOpenFor(rd)) return;
          var rc2 = costOf(rd.cost, 'riti');
          ADD(canPay(rc2) ? A('Take up ' + rd.name + ' in Riti (' + costStr(rc2) + ').', 'adopt', null, { r: p.id, label: 'Take up ' + rd.name, short: rd.name })
                          : A(rd.name + ' ' + shortOf(rc2) + ' — spend a year.', 'turn', null, { label: 'Next year', short: rd.name }));
        } else if (p.k === 'pol') {
          if (polOpen().indexOf(p.id) >= 0) ADD(A('Put ' + p.label + ' — it is one tap in the Riti slots.', 'slot', null,
            { p: p.id, label: 'Put it in force', short: p.label }));
        } else if (p.k === 'bld') {
          if (!live(p.at)) return;
          if (noRoom(p.at, NC.KIND_OF[p.id])) return;
          var bc = bldCost(p.at, p.id);
          ADD(canPay(bc) ? A('Build ' + withAn(bldName(p.id)) + ' in ' + nm(p.at) + ' (' + costStr(bc) + ').', 'build', p.at,
                             { b: p.id, label: 'Build the ' + bldName(p.id).toLowerCase(), short: bldName(p.id) + ' in ' + nm(p.at) })
                         : A('The ' + bldName(p.id).toLowerCase() + ' in ' + nm(p.at) + ' ' + shortOf(bc) + ' — spend a year.', 'turn', p.at,
                             { label: 'Next year', short: bldName(p.id) + ' in ' + nm(p.at) }));
        } else if (p.k === 'lv' || (p.k === 'mon' && q && q.lv < 3)) {
          if (!live(p.at) || q.lv >= T.maxLevel) return;
          var gc = growCostOf(p.at);
          ADD(canPay(gc) ? A('Grow ' + nm(p.at) + ' to level ' + (q.lv + 1) + ' (' + costStr(gc) + ').', 'grow', p.at,
                             { label: 'Grow ' + nm(p.at), short: 'grow ' + nm(p.at) })
                         : A('Growing ' + nm(p.at) + ' ' + shortOf(gc) + ' — spend a year, and the farmers bring it in.', 'turn', p.at,
                             { label: 'Next year', short: 'grow ' + nm(p.at) }));
        } else if (p.k === 'mon') {
          if (!live(p.at) || !monAllowed(p.at)) return;
          if (q.monB) { ADD(A(byId[p.at].works[2].charAt(0).toUpperCase() + byId[p.at].works[2].slice(1) + ' is rising — stage ' + monStage(p.at) +
            ' of ' + T.monStages + '. Spend a year; makers in ' + nm(p.at) + ' make it faster.', 'turn', p.at, { label: 'Next year', short: 'the monument rises' })); return; }
          var mc = costOf(T.monCost[byId[p.at].era], 'monument');
          if (worksRunning() >= worksCap()) { ADD(A('The masons are all out on another great work — spend a year.', 'turn', null, { label: 'Next year', short: 'the masons' })); return; }
          ADD(canPay(mc) ? A('Lay the foundation at ' + nm(p.at) + ' (' + costStr(mc) + ').', 'mon', p.at, { label: 'Begin the monument', short: 'the monument' })
                         : A('The monument at ' + nm(p.at) + ' ' + shortOf(mc) + ' — spend a year.', 'turn', p.at, { label: 'Next year', short: 'the monument' }));
        } else if (p.k === 'teacher') {
          if (!live(p.at)) return;
          if (!G.sites[p.at].bld.gurukul) {
            if (noRoom(p.at, 'tree')) return;
            var gk = bldCost(p.at, 'gurukul');
            ADD(canPay(gk) ? A('A teacher needs a school: build ' + withAn(kindName('tree')) + ' in ' + nm(p.at) + ' (' + costStr(gk) + ').', 'build', p.at,
                               { b: 'gurukul', label: 'Build ' + withAn(kindName('tree')), short: kindName('tree').toLowerCase() + ' in ' + nm(p.at) })
                           : A('The ' + kindName('tree').toLowerCase() + ' in ' + nm(p.at) + ' ' + shortOf(gk) + ' — spend a year.', 'turn', p.at, { label: 'Next year', short: 'a school' }));
            return;
          }
          var cd = (G.quizAt[p.at] || -999) + quizCdNow() - G.t;
          if (quiz && quiz.at === p.at) { ADD(A('The teacher in ' + nm(p.at) + ' is waiting for your answer.', 'quiz', p.at,
            { label: 'Answer the teacher', short: 'the teacher waits' })); return; }
          ADD(cd > 0 ? A('The teacher in ' + nm(p.at) + ' rests ' + cd + (cd === 1 ? ' year' : ' years') + ' — spend a year.', 'turn', p.at,
                         { label: 'Next year', short: 'the teacher rests' })
                     : A('Ask the teacher in ' + nm(p.at) + ' a question — about any city you have woken.', 'quiz', p.at,
                         { label: 'Ask the teacher', short: 'the teacher in ' + nm(p.at) }));
        } else if (p.k === 'fill') {
          var want = p.id ? [p.id] : Object.keys(G.camp.partners || {});
          var asking = want.filter(function (pid) { return (G.req || {})[pid]; })[0];
          if (asking && canSupply(G.req[asking].want)) ADD(A(partnerName(asking) + ' is asking — send it.', 'fill', null, { p: asking, label: 'Send it', short: partnerName(asking) }));
          else if (asking) ADD(A(partnerName(asking) + ' wants ' + G.req[asking].want + ' — and no road of yours reaches it yet.', 'turn', null,
            { label: 'Next year', short: G.req[asking].want }));
          else ADD(A('The next ship will come — spend a year.', 'turn', null, { label: 'Next year', short: 'the next ship' }));
        } else if (p.k === 'goods' || (p.k === 'calm' && restless())) {
          var have = goodsReached(), cand = null;
          SITES.forEach(function (x) {
            if (cand || !inEra(x) || !awake(x.id) || connected(x.id)) return;
            var g = goodOf(x.id); if (g && !have[g]) cand = x;
          });
          var fromC = cand ? nearAwake(cand.id) : null, rcost = costOf({ kala: T.routeCost }, 'route');
          if (cand && fromC && fromC.id !== cand.id) ADD(canPay(rcost)
            ? A('A road to ' + nm(cand.id) + ' reaches ' + goodOf(cand.id) + ' — something your realm has none of.', 'road', cand.id,
                { from: fromC.id, to: cand.id, label: 'Build the road', short: 'road to ' + nm(cand.id) })
            : A('A road to ' + nm(cand.id) + ' needs ' + costStr(rcost) + ' — spend a year.', 'turn', cand.id, { label: 'Next year', short: 'craft for a road' }));
        } else if (p.k === 'calm') {
          if (live(p.at) && dusty(p.at)) ADD(A(nm(p.at) + ' is gathering dust — step inside and tend it.', 'city', p.at, { label: 'Go in', short: 'tend ' + nm(p.at) }));
        } else if (p.k === 'utsav') {
          if (!live(p.at) || !sysOn('utsav')) return;
          if (G.utsav > 0) { ADD(A('The last festival is still being talked about — spend a year, then hold one in ' + nm(p.at) + '.', 'turn', p.at,
            { label: 'Next year', short: 'a festival soon' })); return; }
          var uc = utsavCost();
          ADD(canPay(uc) ? A('Hold a festival in ' + nm(p.at) + ' (' + costStr(uc) + ').', 'utsav', p.at, { label: 'Hold the festival', short: 'a festival in ' + nm(p.at) })
                         : A('A festival in ' + nm(p.at) + ' ' + shortOf(uc) + ' — spend a year.', 'turn', p.at, { label: 'Next year', short: 'a festival' }));
        } else if (p.k === 'told') {
          ADD(A('Mithu has more of this age to tell — spend a year, and the story goes on.', 'turn', null,
            { label: 'Next year', short: 'the story goes on' }));
        } else if (p.k === 'settled') {
          ADD(A('A quarrel will come. When it does, go in and settle it. Spend a year.', 'turn', null, { label: 'Next year', short: 'the quarrel' }));
        } else if (p.k === 'fed') {
          var last = (G.camp.anna || []).slice(-1)[0];
          var feedAt = null, most = 0;
          SITES.forEach(function (x) {
            if (!inEra(x) || !live(x.id)) return;
            var jj = jobsOf(x.id), spare = (jj.karigar || 0) + (jj.kathakar || 0);
            if (spare > most) { most = spare; feedAt = x.id; }
          });
          if (last < 0 && feedAt) ADD(A('The stores fell last year — put one more pair of hands to farming in ' + nm(feedAt) + '. Everyone eats.', 'feed', feedAt,
            { label: 'One more farmer', short: 'feed the builders' }));
          else ADD(A('Keep the stores rising — ' + fedRun() + ' of ' + p.n + ' years so far. Spend a year.', 'turn', null,
            { label: 'Next year', short: 'the stores rising' }));
        }
      });
      return doable[0] || waiting[0] || null;
    }
    /* a pair of hands in this town not yet on the gate */
    function spareHand(id) {
      var j = jobsOf(id), tot = 0;
      JOB_IDS.forEach(function (k) { tot += j[k] || 0; });
      return tot < popOf(id) || j.kisan > 0 || j.karigar > 0 || j.kathakar > 0;
    }
    /* the living, roaded place nearest to `id` — where a road to it should start */
    function nearAwake(id) {
      var t = byId[id], best = null, bd = 1e12, mem = null, md = 1e12;
      SITES.forEach(function (x) {
        if (x.id === id || !onMap(x) || !awake(x.id)) return;
        var d = (x.x - t.x) * (x.x - t.x) + (x.y - t.y) * (x.y - t.y);
        if (isHer(x.id)) { if (d < md) { md = d; mem = x; } return; }
        if (d < bd) { bd = d; best = x; }
      });
      return best || mem;                       /* a living town before a memory */
    }
    /* an awake place left off every road while another could reach it; in a chapter that
       asks for ONE network, the nearest pair across the gap */
    function netGap() {
      var ch = campCh();
      var ids = ch ? (campNet(ch) || (ch.win || {}).routed || []) : [];
      var seed = ids.filter(function (i) { return awake(i) && !isHer(i); })[0];
      if (ch && campNet(ch) && seed && !oneNetwork(ids)) {
        var seen = {}, stack = [seed]; seen[seed] = 1;
        while (stack.length) {
          var a = stack.pop();
          G.routes.forEach(function (r) { var b = r[0] === a ? r[1] : r[1] === a ? r[0] : null; if (b && !seen[b]) { seen[b] = 1; stack.push(b); } });
        }
        var best = null, bd = 1e12;
        ids.forEach(function (i) { if (seen[i] || !awake(i)) return;
          ids.forEach(function (j) { if (!seen[j] || !awake(j)) return;
            var d = Math.pow(byId[i].x - byId[j].x, 2) + Math.pow(byId[i].y - byId[j].y, 2);
            if (d < bd) { bd = d; best = [j, i]; } }); });
        if (best) return best;
      }
      var lone = SITES.filter(function (x) {
        return onMap(x) && awake(x.id) && !isHer(x.id) && !connected(x.id) && (ch ? ids.indexOf(x.id) >= 0 : x.id !== firstId());
      })[0];
      if (!lone) return null;
      /* to a living town of the chapter, never a road spent on a memory */
      var n = null, nd = 1e12;
      SITES.forEach(function (x) {
        if (x.id === lone.id || !onMap(x) || !awake(x.id) || isHer(x.id)) return;
        if (ch && ids.indexOf(x.id) < 0) return;
        var d = Math.pow(x.x - lone.x, 2) + Math.pow(x.y - lone.y, 2);
        if (d < nd) { nd = d; n = x; }
      });
      return n ? [n.id, lone.id] : null;
    }
    /* an explorer leaves from the living town nearest the unwalked country */
    function explorerFrom() {
      var hid = hiddenSites(), best = null, bd = 1e12;
      SITES.forEach(function (x) {
        if (!onMap(x) || !awake(x.id) || isHer(x.id)) return;
        hid.forEach(function (h) {
          var d = (x.x - h.x) * (x.x - h.x) + (x.y - h.y) * (x.y - h.y);
          if (d < bd) { bd = d; best = x; }
        });
      });
      return best;
    }
    /* HIS TAP IS THE STEP. Whatever he just said, pressing him does it — or, when the step is
       a decision only the child can make inside a city, takes them through the door. */
    /* NEVER A DEAD TAP, whatever he advises: if his step left the whole game exactly as it was, the
       year itself goes by — so following him always moves the story on */
    /* AN EXPLORER IS NEVER OUT FOR MORE THAN THREE YEARS (26 Dec 2026). Lothal to Kalibangan was five, and a child
       pressed the same button five times under the same words. Now he says how long, and the number comes down. */
    function walkSpeed(ex) { return Math.max(T.exploreSpeed, ex.sp || 0) * (G.tech.satellite ? 2 : 1) * (dedEff('exodus') ? 2 : 1); }
    function walkLeft() {
      var n = Math.min.apply(0, G.explorers.map(function (ex) { var t = byId[ex.target]; return t ? Math.max(1, Math.ceil(Math.hypot(t.x - ex.x, t.y - ex.y) / walkSpeed(ex) - .001)) : 1; }));
      return n === 1 ? 'next year' : 'in ' + n + ' years';
    }
    function doAdvice() {
      var look = function () { return [JSON.stringify(G), city, sel, techOpen, !!overlay, openCall && openCall.id + openCall.k, quiz && quiz.at].join('|'); };
      var was = look(), had = sel && !city, ad = adviceStep();
      if (!dead && ad.act !== 'turn' && ad.act !== 'advance' && look() === was) stepTurn();
      /* THE PANEL HE USED IS PUT AWAY (26 Dec 2026). Sending the explorer opened the city's panel, which covers
         Mithu, the goals and the year's button, so the very first thing a child did left them with no next step. */
      if (!had && sel && !city && /^(explore|road|wake|utsav|grow)$/.test(ad.act)) { sel = null; targeting = false; paintAll(); }
      return ad;
    }
    function adviceStep() {
      var ad = advise();
      var at = ad.go && byId[ad.go] ? byId[ad.go] : null;
      if (at) fxAt(at.x, at.y, 'grow');
      if (ad.saw) mSaw[ad.saw] = G.t;
      /* a step that happens out on the map is shown on the map: step out of the city first */
      if (city && /^(road|explore|wake|select|village)$/.test(ad.act)) {
        city = null; riddleWrong = false; riddleMiss = null; quiz = null; hold = null; paintCity();
      }
      switch (ad.act) {
        case 'watch': {
          var jw = jobsOf(ad.go), tw = 0;
          JOB_IDS.forEach(function (j2) { tw += jw[j2]; });
          if (tw < popOf(ad.go)) jw.rakshak++;
          else if (jw.kisan > 0) { jw.kisan--; jw.rakshak++; }
          else if (jw.karigar > 0) { jw.karigar--; jw.rakshak++; }
          else if (jw.kathakar > 0) { jw.kathakar--; jw.rakshak++; }
          touch(ad.go); saveSoon(); paintCity(); paintAll();
          say('A guard takes the gate at ' + nameOf(at) + ' — drums and a torch, ready.', 'sab-good');
          return ad;
        }
        case 'call': showCall(ad.go, ad.k); paintCity(); return ad;
        case 'way': growTo(ad.go, ad.d); paintAll(); if (city) paintCity(); return ad;
        case 'place': {
          if (city !== ad.go) { sel = ad.go; targeting = false; act('city'); }
          G.kitTab = null;
          if (hold && hold.p === ad.p && hold.best) { if (putDown(hold.best[0], hold.best[1])) G.mb = [G.t, G.mb && G.mb[0] === G.t ? G.mb[1] + 1 : 1]; return ad; }
          hold = { p: ad.p, best: bestFor(ad.go, ad.p) }; curs = null; blip('tap');
          say(plotAt(ad.go, hold.best[0], hold.best[1]) ? 'Change this one to ' + withAn(kindName(ad.p)) + '. The others will copy it.' : cap1(withAn(kindName(ad.p))) + ' would do well here. ' + BY_PART[ad.p].what + '.', '');
          paintCity(); return ad;
        }
        case 'village': { var vr = foundVillage(ad.go); if (vr) { mSaw['novillage:' + ad.go] = 1; say('A village waits — ' + vr + '.', ''); } return ad; }
        case 'advance': advance(); return ad;
        case 'help': helpEvent(); paintAll(); return ad;
        case 'city': sel = ad.go; targeting = false; act('city'); return ad;
        case 'select': sel = ad.go; targeting = false; if (at) zoomTo(at); paintAll(); return ad;
        case 'wake': sel = ad.go; targeting = false; act('wake'); return ad;
        case 'road': sel = ad.from; targeting = false; tryRoute(ad.to); return ad;
        case 'explore': sel = ad.from; targeting = false; act('explore'); return ad;
        case 'vidya': { var tb = D.getElementById('sab-tech'); if (tb) tb.click(); return ad; }
        case 'world': act2('world'); return ad;
        /* the chapter's verbs (campAdvise): the same functions the child's own buttons call */
        case 'learn': beginTech(ad.t); paintAll(); if (techOpen) paintTech(); return ad;
        case 'adopt': adoptRiti(ad.r); paintAll(); if (techOpen) paintTech(); return ad;
        case 'slot': {
          var si = 0; for (var s0 = 0; s0 < polSlots(); s0++) if (!(G.pol || [])[s0]) { si = s0; break; }
          slotPol(ad.p, si); paintAll(); if (techOpen) paintTech(); return ad;
        }
        case 'build': buildIn(ad.go, ad.b); paintAll(); if (city) paintCity(); return ad;
        case 'grow': sel = ad.go; targeting = false; act('grow'); return ad;
        case 'mon': beginMon(ad.go); paintAll(); if (city) paintCity(); return ad;
        case 'utsav': sel = ad.go; targeting = false; act('utsav'); return ad;
        case 'fill': fillRequest(ad.p); paintAll(); return ad;
        case 'peace': settleQuarrel(ad.i); paintAll(); if (city) paintCity(); return ad;
        case 'quiz': {
          sel = ad.go; targeting = false;
          if (city !== ad.go) act('city');
          /* a question already on the board waits for its answer: Mithu never re-rolls it */
          if (!(quiz && quiz.at === ad.go)) quizStart(ad.go);
          showCall(ad.go, 'guru');          /* and the teacher's card is open, with the question on it */
          paintCity(); return ad;
        }
        case 'feed': {
          var jf = jobsOf(ad.go);
          if (jf.karigar > 0) jf.karigar--; else if (jf.kathakar > 0) jf.kathakar--; else return ad;
          jf.kisan++; touch(ad.go); saveSoon(); paintAll(); if (city) paintCity();
          say('One more farmer in ' + nameOf(byId[ad.go]) + ' — everyone eats, and the builders most of all.', 'sab-good');
          return ad;
        }
        default: stepTurn(); return ad;
      }
    }

    /* THE GOAL STRIP (master C.4 #4, E.5): always on screen, so a child knows what this age
       wants — the lamps lit, the katha the age asks, and the one next thing. */
    function goalParts() {
      var ch = campCh(), ad = advise();
      var want = ch ? ((ch.win || {}).awake || []).map(function (id) { return byId[id]; }).filter(Boolean)
                    : SITES.filter(function (x) { return x.era === G.era && inScope(x); });
      var lit = want.filter(function (x) { return awake(x.id) && !isHer(x.id); }).length;
      var out = { head: ch ? 'Lamp ' + ch.n + ' · ' + ch.title : (G.mode === 'short' ? 'Three ages · ' : 'This age · ') + ERAS[G.era].name,
                  lamps: lit + '/' + want.length, katha: null, roads: null, next: ad.short || ad.label };
      if (!ch && G.era < maxEra()) out.katha = Math.floor(G.res.katha) + '/' + ERAS[G.era].katha;
      if (ch && (ch.win.routed || ch.win.network)) {
        var ids = ch.win.routed || campNet(ch);
        out.roads = ids.filter(function (id) { return connected(id); }).length + '/' + ids.length;
      }
      /* and every other part of the chapter's goal, ticked as it comes true (E5) */
      if (ch) out.parts = campParts(ch).filter(function (p) { return p.k !== 'awake' && p.k !== 'routed' && !(p.k === 'vic' && sysOn('endings')); });
      return out;
    }
    function goalHTML() {
      var g = goalParts(), l = g.lamps.split('/');
      return '<span class="sab-ghead">' + esc(g.head) + '</span>' +
        (foe() ? '<button class="sab-gchip sab-foechip" data-sab-act="foe"><b>' + esc(foeName(foe())) + '</b>&nbsp;' + esc(foeLeft(foe())) + '</button>' : '') +
        '<span class="sab-gchip' + (l[0] === l[1] ? ' ok' : '') + '" title="places of this age awake">' + (l[0] === l[1] ? '✓ ' : '🪔') + '<span><b>' + l[0] + '</b> of ' + l[1] + ' lamps</span></span>' +
        (g.katha ? '<span class="sab-gchip" title="stories this age asks before it can turn">📜<b>' + g.katha + '</b></span>' : '') +
        (g.roads ? '<span class="sab-gchip" title="places on a road">🛤<span><b>' + g.roads + '</b> on roads</span></span>' : '') +
        (g.parts || []).filter(function (p) { return !p.ok; }).slice(0, 2).map(function (p) { return '<span class="sab-gchip pad">' + esc(p.label) + '</span>'; }).join('') +
        goalStripExtra() +
        '<span class="sab-gnext">next: <b>' + esc(g.next) + '</b></span>';
    }

    /* THE TURN REPORT (master E.5): one line after each Agla Saal, never a modal. The numbers
       are the turn's own delta; the words are what happened in it. Tapping it explains. */
    var turnNotes = [];
    function tnote(t) { if (t && turnNotes.indexOf(t) < 0) turnNotes.push(t); }
    function reportHTML() {
      var r = G.report;
      if (!r || r.at !== G.t) return '';
      var nums = ['anna', 'kala', 'katha'].filter(function (k) { return r.d[k]; }).map(function (k) {
        return '<b class="' + (r.d[k] < 0 ? 'dn' : 'up') + '">' + (r.d[k] > 0 ? '+' : '') + r.d[k] + ' ' + ICON[k] + '</b>';
      }).join(' ');
      return '<button class="sab-report" data-sab-act="yields" aria-label="What this year brought — tap for where the numbers come from">' +
        '<i>Year ' + (G.t + 1) + '</i>' + (nums || '<b>no change</b>') +
        (r.n.length ? '<span>· ' + esc(r.n.slice(0, 2).join(' · ')) + '</span>' : '') + '</button>';
    }

    /* FLOATING YIELDS (master E.1): "+2 🌾" rises from the thing that earned it — the piece
       just placed, or every city at Agla Saal — in a layer above the game, so a repaint never
       swallows it. Reduced motion still shows it, standing still. */
    function floatAt(x, y, html, cls) {
      var lay = D.getElementById('sab-floats'); if (!lay || x == null) return;
      var el = D.createElement('span');
      el.className = 'sab-float' + (cls ? ' ' + cls : '') + (REDUCED ? ' still' : '');
      el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px';
      el.innerHTML = ico(html);
      lay.appendChild(el);
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, REDUCED ? 1600 : 1900);
    }
    function yieldStr(y) {
      return ['anna', 'kala', 'katha', 'watch'].filter(function (k) { return y && y[k]; }).map(function (k) {
        return (y[k] > 0 ? '+' : '') + y[k] + ' ' + (ICON[k] || '🛡️');
      }).join(' ');
    }
    /* the harvest, on the buildings that made it (inside a city), or over every city (on the map) */
    function floatYields() {
      if (city) {
        if (!town) return;
        var kit = liveKit(city), ev = [];
        kit.forEach(function (b) { var g = pieceGives(city, b), a = adjFor(city, b, kit).pay, y = {}; ['anna', 'kala', 'katha'].forEach(function (k) { y[k] = g[k] + a[k]; }); ev = ev.concat(gainsAt([b.x, b.y], y)); });
        if (G.sites[city].mon) ev.push({ at: [NC.C, NC.C], r: 'katha', n: 2 });
        var tw = town; seasonPass();
        if (STILL) return;
        seasonT.push(setTimeout(function () { if (town === tw) tw.float(ev.slice(0, 16), iconOf); }, 1500));
        return;
      }
      SITES.forEach(function (x) {
        if (!onMap(x) || !awake(x.id) || isHer(x.id)) return;
        var y = yieldOf(x), s = yieldStr(y), pt = s && siteScreen(x);
        if (pt) floatAt(pt.x, pt.y - 18, s);
      });
    }

    /* ==================================================================
       A SHORTER GAME — starting somewhere other than the beginning
       ==================================================================
       Thirteen ages is a beautiful shape and far too long for one sitting with a
       nine-year-old: the only way in was Dholavira, 3300 BCE, with all of India unseen,
       and anything past the third age was simply never reached by most players. A
       scenario hands over a realm that already works and starts the clock in the middle,
       which is also the only way a child ever sees the later ages at all.

       It builds the realm out of the SAME rules the long game does — the sites of those
       ages woken, roads between them, the era's own techs learned — rather than a
       hand-written save, so a scenario can never drift from the game it is a slice of. */
    var SCENARIOS = [
      { id: 'maurya', era: 2, name: 'The Great Sabha',
        blurb: 'Begin with the Mauryan roads already laid and the script already cut. About twenty minutes.' },
      { id: 'chola',  era: 4, name: 'Temples and the Sea',
        blurb: 'Begin in the south with the ports open and the sea roads busy. About twenty minutes.' }
    ];
    function startScenario(id) {
      var sc = null; SCENARIOS.forEach(function (x) { if (x.id === id) sc = x; });
      if (!sc) return;
      G = fresh();
      G.era = sc.era;
      /* everything of this age and before is found and awake */
      var live = [];
      SITES.forEach(function (x) {
        if (x.era > G.era) return;
        var q = G.sites[x.id];
        q.found = true; q.seen = true;
        /* the ages fold the old cities into memory exactly as advance() would */
        if (x.era <= G.era - 2 && !x.renames) { q.her = true; q.mon = true; }
        else { q.zzz = false; live.push(x.id); }
      });
      /* a road network, built by the game's own rule: nearest neighbour outward */
      for (var i = 1; i < live.length; i++) G.routes.push([live[i - 1], live[i]]);
      /* the learning of the ages already passed */
      TECHS.forEach(function (t) { if (t.era < G.era) G.tech[t.id] = true; });
      RITI.forEach(function (r) { if (r.era < G.era) G.riti[r.id] = true; });
      G.pol = polOpen().slice(0, polSlots());
      G.res = { anna: 120, kala: 120, katha: 80 };
      settleAll();
      goalInit(true);
      sel = null; city = null; techOpen = false; overlay = null;
      armClock(); shell(); fitFound();
      say(sc.name + ' — the realm is already standing. Take it on.', 'warm');
    }

    /* ==================================================================
       THE AGE'S OWN VERDICT — era score, golden ages, and the way back
       ==================================================================
       Thirteen ages passed with no opinion about any of them: clear the gate and the age
       was simply over, so the middle of a five-thousand-year game had no stakes at all.
       You could not lose and you could not excel, only continue.

       THE COMEBACK IS IN THE ARITHMETIC, and that is the part that matters. A thin age
       lowers the bar for the next one, so a bad stretch is the setup for a good one
       rather than the start of a slide. A game for children has to build that in rather
       than hope for it. */
    var DEEDS = DATA.deeds || [], DEDS = DATA.dedications || [], VICS = DATA.victories || [];
    var DEED_BY = {}; DEEDS.forEach(function (d) { DEED_BY[d.id] = d; });

    function deed(id, n) {
      if (!G.deeds) G.deeds = {};
      G.deeds[id] = (G.deeds[id] || 0) + (n || 1);
    }
    function eraScore() {
      var t = 0;
      Object.keys(G.deeds || {}).forEach(function (k) {
        var d = DEED_BY[k]; if (d) t += d.n * G.deeds[k];
      });
      return t;
    }
    function eraBar() {
      var arr = DATA.eraBar || [];
      var base = arr[Math.min(G.era, arr.length - 1)] || 20;
      return Math.max(6, base - (G.dark ? Math.round(base * 0.3) : 0));
    }
    function golden() { return eraScore() >= eraBar(); }
    function dedEff(id) { return G.ded === id; }

    /* ==================================================================
       FOUR ROADS TO AN ENDING
       ==================================================================
       One victory — light every lamp — is a completion checklist: one thing to do and
       one order to do it in, so nothing chosen along the way changes how you win. */
    function vicMemory() { return allAwake(); }
    function vicLearning() {
      return TECHS.every(function (t) { return !!G.tech[t.id]; }) &&
             RITI.every(function (r) { return !!(G.riti || {})[r.id]; });
    }
    function vicSea() {
      var portsOk = PORTS.every(function (id) {
        return !byId[id] || !inEra(byId[id]) || connected(id) || isHer(id);
      });
      return portsOk && (DATA.partners || []).every(function (x) {
        return (G.diaspora || {})[x.id];
      });
    }
    function vicStone() {
      var eras = {};
      SITES.forEach(function (x) { if (G.sites[x.id].mon) eras[x.era] = 1; });
      for (var e = 0; e <= G.era; e++) if (!eras[e]) return false;
      return true;
    }
    function victoriesWon() {
      var out = [];
      if (vicMemory()) out.push('memory');
      if (vicLearning()) out.push('learning');
      if (vicSea()) out.push('sea');
      if (vicStone()) out.push('stone');
      return out;
    }

    /* ==================================================================
       PARTNERS — somebody else who wants something, and remembers
       ==================================================================
       The only force in this game with any intent was the mist, and the mist wants one
       thing and never negotiates, so every decision the player made was against
       arithmetic. Partners are overseas and are never enemies (docs/16 §1 refuses the
       external enemy, and rightly): they ask, they pay, they remember, and they can be
       disappointed. That is intent, and it is enough of it.

       FAVOUR is the memory. It rises when a request is filled and drifts down when one
       is missed — never below zero, because a partner who can be lost for good is a
       punishment a child cannot come back from, and this game does not do those. */
    var PARTNERS = DATA.partners || [];
    function partnersNow() {
      return PARTNERS.filter(function (x) { return G.era >= x.era[0] && G.era <= x.era[1]; });
    }
    function favour(id) { return (G.fav || {})[id] || 0; }
    function canSupply(want) { return !!goodsReached()[want]; }

    /* A REQUEST IS A DEADLINE WITH A REASON. It asks for a good — something your roads
       may or may not reach — which is what makes reaching WIDE pay twice: once in
       khushi, once here. */
    function askPartner() {
      var live = partnersNow().filter(function (x) { return !(G.req || {})[x.id]; });
      if (!live.length) return;
      var pick = live[Math.floor(Math.random() * live.length)];
      if (!G.req) G.req = {};
      G.req[pick.id] = { at: G.t, due: G.t + 18, want: pick.wants,
                         pay: 30 + G.era * 5 };
      say(pick.name + ' sends word — they are asking for ' + pick.wants + '.', 'warm');
    }
    /* filling one, which is only possible if a road actually reaches the thing */
    function fillRequest(pid) {
      var r = (G.req || {})[pid], pd = null;
      PARTNERS.forEach(function (x) { if (x.id === pid) pd = x; });
      if (!r || !pd) return;
      if (!canSupply(r.want)) { say('No road of yours reaches ' + r.want + ' yet.', ''); return; }
      var price = marketPrice(r.want);
      var paid = Math.round(r.pay * price);
      G.res.katha += paid; G.score += 30; deed('fill');
      if (!G.fav) G.fav = {};
      G.fav[pid] = favour(pid) + 1;
      G.sold = G.sold || {};
      G.sold[r.want] = (G.sold[r.want] || 0) + 1;      /* the market notices */
      delete G.req[pid];
      /* the chapter counts its requests filled, and the partner asks again soon if it is needed */
      if (G.camp) { G.camp.fills = G.camp.fills || {}; G.camp.nextAsk = G.camp.nextAsk || {};
        G.camp.fills[pid] = (G.camp.fills[pid] || 0) + 1; G.camp.nextAsk[pid] = G.t + 3; }
      say(pd.name + ' is well pleased — ' + paid + ' 📜, and they will ask again.', 'warm');
      maybeDiaspora(pid);
    }

    /* THE PRICE OF A THING FALLS AS YOU SELL MORE OF IT. Supply and demand, which is
       the one bit of economics a ten-year-old can feel rather than be told, and a
       bridge to the sibling app about money. Never below a third: a good you have
       specialised in should still be worth carrying. */
    function marketPrice(good) {
      var sold = (G.sold || {})[good] || 0;
      return Math.max(0.34, 1 - sold * 0.08);
    }

    /* DIASPORA — growth that is emphatically not territory. A partner who has been
       well served long enough asks for a quarter of its own, and thereafter sends a
       gift home every few turns. Nothing is settled, claimed or coloured; somebody
       else's city has an Indian street in it, which is how this actually happened. */
    function maybeDiaspora(pid) {
      if (favour(pid) < 3) return;
      if (!G.diaspora) G.diaspora = {};
      if (G.diaspora[pid]) return;
      G.diaspora[pid] = { at: G.t };
      var pd = null; PARTNERS.forEach(function (x) { if (x.id === pid) pd = x; });
      G.score += 60;
      showOverlay('<div class="mono">A street of your own, far away</div>' +
        '<h3>' + esc(pd ? pd.name : '') + ' makes room</h3>' +
        '<p>Traders from your roads have been coming so long that ' + esc(pd ? pd.name : 'they') +
        ' has given them a quarter of their own — a street where your language is spoken and ' +
        'your festivals are kept. Nothing was taken to get it. It sends something home every few years, ' +
        'for as long as it stands.</p>' +
        '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Good</button></div>');
    }
    function diasporaGift() {
      var n = Object.keys(G.diaspora || {}).length;
      if (!n) return;
      if (G.t % 10 !== 0) return;
      G.res.katha += n * 3; G.res.kala += n * 2;
      say('Word and goods home from ' + n + ' quarter' + (n > 1 ? 's' : '') + ' overseas.', 'warm');
    }

    /* ==================================================================
       THE SISTER REALMS — the one competitor that is not one
       ==================================================================
       The genre's tension comes from other players wanting what you want. Every version
       of that which fits on this map is forbidden and should be: a rival janapada that
       can be beaten is the external enemy docs/16 §1 refuses, and it is somebody's
       ancestor besides.

       So the sisters are janapadas whose lamps are not yours to light and whose troubles
       are not yours to cause. They ask for help, and the SHARED METER only ever goes up
       — theirs rising lifts yours too. It is the shape of competition with the sign
       flipped: you watch somebody else's number and you are glad when it moves. That is
       a thing worth teaching a nine-year-old about neighbours, and it costs the design
       nothing, because the mist was always the only adversary this game needed. */
    function sisters() {
      /* drawn from the roster itself: places of this age that are not on your roads.
         They are not entities with saves — they are the rest of India, getting on with
         it, which is exactly what they were historically. */
      return SITES.filter(function (x) {
        return inEra(x) && found(x.id) && !connected(x.id) && !awake(x.id);
      }).slice(0, 3);
    }
    function remembered() {
      var lit = SITES.filter(function (x) { return inEra(x) && awake(x.id); }).length;
      var all = SITES.filter(function (x) { return inEra(x); }).length || 1;
      return { lit: lit, all: all, pct: Math.round(lit / all * 100) };
    }

    /* ==================================================================
       WHAT A REALM CAN DO AT ONCE
       ==================================================================
       Nothing capped the number of great works in flight, so a rich realm started
       every monument in the same turn and the decision "which city does the great
       thing this age" never came up. */
    function worksCap() { return 1 + Math.floor(G.era / 4); }
    function worksRunning() {
      return SITES.filter(function (x) { return G.sites[x.id].monB; }).length;
    }

    /* DIMINISHING RETURNS. Every bonus in this game was additive and permanent, and
       the kingdom's +1 of everything to every connected city meant the mid-game
       collapsed into inevitability: there was no decision left because everything was
       already paid for. The sum of the STACKED bonuses (not the city's own work) is
       softened once it runs away. */
    function soften(n) {
      if (n <= 4) return n;
      return 4 + Math.round((n - 4) * 0.6);
    }

    /* UPKEEP. A road cost kala once and then nothing for five thousand years, so a
       sprawling network was strictly better than a considered one and pruning was
       never a move. Roads past the first few ask a little grain each turn. */
    function upkeep() {
      var free = 4 + G.era;
      return Math.max(0, G.routes.length - free) * 0.2;
    }

    /* AND THE STORES HAVE A LID. Hoarding anna was strictly optimal -- nothing ever
       asked the player to spend -- so the granaries were a wall to stand behind
       rather than a thing to use. */
    function storeCap() {
      var g = 0;
      SITES.forEach(function (x) { if (inEra(x) && G.sites[x.id].bld.granary) g++; });
      return 120 + G.era * 20 + g * 40 + (polEff('noFade') ? 60 : 0);
    }
    /* THE FOUR JOBS ARE NOT FOUR ANY MORE. Every count, split and shrink used
       to name kisan/karigar/kathakar/rakshak in a literal array, in six
       places, so adding a role meant finding all six. Read the roster once. */
    var JOB_IDS = Object.keys(DATA.jobs);

    /* THE PAINTINGS (tools/gen-sabhyata-art.py). Each city's painting shows it at its
       height with its monument at the centre — and the game shows it DESATURATED until
       the monument is raised. The same picture, remembered into colour: the whole game
       in one CSS filter. Art is optional by construction: no manifest entry, no img. */
    /* stroke icons: the app's own IND_ICON set where it fits, plus a few drawn for
       the game in the identical idiom (24-box, 1.7 stroke, round caps) */
    var SAB_PATHS = {
      wheat:  '<path d="M12 21V8M12 8c-3 0-5-2-5-5 3 0 5 2 5 5zM12 8c3 0 5-2 5-5-3 0-5 2-5 5zM12 13c-3 0-5-2-5-5 3 0 5 2 5 5zM12 13c3 0 5-2 5-5-3 0-5 2-5 5z"/>',
      hammer: '<path d="M14 4l6 6-2 2-6-6zM12 6L4 14l3 3 8-8M6.5 16.5L4 21"/>',
      scroll: '<path d="M6 4h10a2 2 0 012 2v12a2 2 0 002 2H8a2 2 0 01-2-2V4zM6 4a2 2 0 00-2 2v2h4M9 9h6M9 13h6"/>',
      shield: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
      peace:  '<path d="M7 12l3 3 7-7M4 15c2 4 5 6 8 6s6-2 8-6"/>',
      road:   '<path d="M4 20C8 14 16 10 20 4M9 6l2 2M14 17l2 2"/>',
      anchor: '<circle cx="12" cy="5" r="2"/><path d="M12 7v14M5 13H3a9 9 0 0018 0h-2M8 10h8"/>',
      list:   '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
      menu:   '<path d="M4 7h16M4 12h16M4 17h16"/>',
      close:  '<path d="M6 6l12 12M18 6L6 18"/>',
      back:   '<path d="M19 12H5M11 5l-7 7 7 7"/>',
      sound:  '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9a4.2 4.2 0 010 6M18.6 6.4a8 8 0 010 11.2"/>',
      mute:   '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16.5 9.5l5 5M21.5 9.5l-5 5"/>',
      turn:   '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.2"/>',
      tick:   '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
      next:   '<path d="M5 12h13M13 7l5 5-5 5"/>',
      plus:   '<path d="M12 5v14M5 12h14"/>',
      minus:  '<path d="M5 12h14"/>',
      whole:  '<path d="M4 11l8-7 8 7M6 10v10h12V10"/>',
      heart:  '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.7A4 4 0 0119 10c0 5.6-7 10-7 10z"/>',
      crown:  '<path d="M4 17l1-9 4.5 4L12 5l2.5 7L19 8l1 9zM4 20h16"/>'
    };
    function ic(name, size) {
      if (SAB_PATHS[name])
        return '<svg viewBox="0 0 24 24" width="' + (size || 22) + '" height="' + (size || 22) +
          '" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          SAB_PATHS[name] + '</svg>';
      return W.IND_ICON ? W.IND_ICON(name, size || 22) : '';
    }

    /* what waits inside a city — the number on the Enter tile, and the in-city nav */
    function cityJobsWaiting(id) {
      var out = [];
      if (isHer(id)) return out;      /* memory has no chores */
      if (inDispute(id)) out.push({ act: 'cjump', t: 'sab-sec-quarrel', icon: 'peace', name: 'Panchayat', hot: true });
      if (G.quests[id]) out.push({ act: 'cjump', t: 'sab-sec-quest', icon: 'scroll', name: 'Quest' });
      var q = G.sites[id];
      if (q && !q.zzz) {
        if (q.lv >= 3 && !q.mon && !q.monB && worksRunning() < worksCap() && monAllowed(id) && canPay(costOf(T.monCost[byId[id].era], 'monument')))
          out.push({ act: 'mon', t: 'sab-sec-works', icon: 'temple', name: 'Monument' });
        if (q.bld.gurukul && (G.quizAt[id] || -999) + quizCdNow() - G.t <= 0)
          out.push({ act: 'quizstart', t: 'sab-sec-guru', icon: 'book', name: 'Teacher' });
        if (q.hero) out.push({ act: 'cjump', t: 'sab-sec-hero', icon: 'star', name: 'Great one' });
      }
      return out;
    }

    function artOf(id) {
      var m = W.IND_SABHYATA_ART || [];
      return m.indexOf(id) >= 0 ? 'art/sabhyata/' + id + '.jpg' : null;
    }
    /* THE SPRITES (tools/gen-sabhyata-sprites.py) — the little painted figures
       that make the board live: carts on the roads, boats on the rivers,
       walking explorers, towns that visibly grow, praja crossing their own
       city painting. Same fallback contract as the paintings: no manifest
       entry, no sprite, and the plain shapes carry on — a missing file is a
       quieter board, never a broken one. All motion is the game's own
       (transform animation over a fixed still), never generated. */
    function spOf(id) {
      var m = W.IND_SABHYATA_SPRITES || [];
      return m.indexOf(id) >= 0 ? 'art/sabhyata/sp/' + id + '.png' : null;
    }
    /* THE COMPANION COMES ALONG (the character framework): the child's chosen
       buddy joins the yatra. A fictional tales-shelf buddy IS the walking
       piece — the tortoise explores India. A sacred figure or a real person
       travels AT the explorer's side as a small companion chip, never as the
       piece. */
    function buddyPiece() {
      try {
        var bid = (W.BI && W.BI.S && W.BI.S.buddy) || null;
        if (!bid || !W.IND_ART_SRC) return null;
        var src = W.IND_ART_SRC(bid);
        if (!src) return null;
        return { src: src, tier: (W.IND_BUDDY_TIER && W.IND_BUDDY_TIER(bid)) || 'tales' };
      } catch (e) { return null; }
    }
    /* mid-run rewards go to the shell's economy through one capped event */
    function grant(n, why) {
      try { W.dispatchEvent(new CustomEvent('ind-reward', { detail: { n: n, why: why } })); } catch (e) {}
    }
    /* ONE PAY DOOR (games spec §1.2, sabhyata-master E6): a riddle answered right at the first
       try is reported to the host, which pays `answer` 1 through the family's wallet. A new age,
       a monument, a thread, a treasure and the win pay nothing: they are play, not learning. */
    function reportAnswer(id, right) {
      try { if (opts && typeof opts.answer === 'function') { opts.answer({ id: id, right: !!right, firstTry: true, skill: 'sabhyata.riddle' }); return; } } catch (e) {}
      if (right) grant(1, 'a riddle, answered first time');
    }

    /* ==================================================================
       BANDS, MODES AND THE SYSTEMS MASK (sabhyata-master C.4 #5–#6, Part F E1–E13)
       ==================================================================
       Every child from 4 to 12 used to get all thirteen ages and every system at once, and the
       Mela card called hours "12 min". Now the host's age band decides what is ON, and the start
       screen offers three honest lengths: the campaign (Mithu's Lamps, a chapter at a time), a
       short game (three ages) and the long one. A campaign chapter narrows it further: one new
       system a chapter, never more (the onboarding ladder). `sysOn()` is the one question every
       spawner and every button asks, so a chapter cannot start with a system its preset turns off
       (tools/check-sabhyata.js `camp-mask`). */
    var CAMP = W.IND_SABHYATA_CAMPAIGN || { chapters: [] };
    var BAND = (opts && /^(4-7|8-10|11-12)$/.test(String(opts.band || ''))) ? opts.band : '11-12';
    var BAND_SYS = {
      '4-7':  ['explore', 'road', 'wake', 'riddles', 'city', 'advance'],
      '8-10': ['explore', 'road', 'wake', 'riddles', 'city', 'advance', 'buildings', 'grow', 'jobs', 'monuments',
               'capital', 'quests', 'vidya', 'events', 'utsav', 'khazana']
    };
    var BAND_NAME = { '4-7': 'ages 4–7', '8-10': 'ages 8–10', '11-12': 'ages 11–12' };
    function chapter(n) {
      var out = null;
      (CAMP.chapters || []).forEach(function (c) { if (c.n === n) out = c; });
      return out;
    }
    function sysOn(name) {
      /* IN THE CAMPAIGN THE CHAPTER DECIDES (master Part F, age bands): each chapter introduces
         one system to every band — chapter 2's wilds reach a seven-year-old too, as drums and
         lanterns. The age bands shape FREE play; they never take a chapter's own lesson away. */
      if (G && G.camp) {
        var ch = chapter(G.camp.ch);
        if (!ch || (ch.systems || []).indexOf(name) < 0) return false;
        /* the one place a band narrows a chapter: chapter 3 comes to ages 4–7 with its
           Edicts already learned and no tree to climb (master F, age bands) */
        var bb = bandOf(ch);
        return !(bb.systemsOff && bb.systemsOff.indexOf(name) >= 0);
      }
      var b = BAND_SYS[BAND];
      if (b && b.indexOf(name) < 0) return false;
      return true;
    }
    /* a system the CAMPAIGN gates that free play never did (goods, favour, riti, endings): off
       only inside a chapter that has not opened it, so free play is exactly what it was */
    function campOff(name) { return !!(G && G.camp && !sysOn(name)); }
    function bandOf(x) { return (x && x.byBand && x.byBand[BAND]) || {}; }
    /* TESTER MODE is the host's device setting (?tester=1). A reviewer-flagged chapter opens
       there — or for everyone once the owner has opened it before review (9 Oct 2026, "open
       them all to everyone now, like the gita"): `open` is the publisher's decision, never a
       sign-off, so `review` stays true and the chapter says so on its card (uncheckedNote). */
    function tester() {
      try {
        if (opts && opts.tester != null) return !!opts.tester;
        if (/[?&]tester=1/.test(W.location.search || '')) return true;
        return !!(W.BI && W.BI.Store && W.BI.Store.loadDevice('tester', false) === true);
      } catch (e) { return false; }
    }
    function ownerOpened(ch) { return !!(ch && ch.open && ch.open.to === 'everyone' && ch.open.by === 'owner'); }
    /* chapters 4–13 are for 8 and up (master F, age bands; docs/05 §3) */
    function forOlder(ch) { return BAND === '4-7' && ((ch && ch.age) || (ch && ch.n > 3 ? 8 : 4)) >= 8; }
    function chapterOpen(ch) {
      if (!ch || ch.status !== 'open' || !ch.preset) return false;
      if (ch.review && !ownerOpened(ch) && !tester()) return false;
      if (forOlder(ch)) return false;
      return true;
    }
    var UNCHECKED = 'Not yet checked by a reviewer — opened by the family who made this app.';
    function uncheckedNote(ch) {
      return ch && ch.review ? '<p class="tiny sab-unchecked" role="note">' + esc(UNCHECKED) + '</p>' : '';
    }
    /* LINES A BAND DOES NOT SEE (the campaign's `withhold`): a site's fact, a `more` line, or its
       teacher's Nth question. Free play is untouched. */
    function withheld(key) {
      if (!G || !G.camp) return false;
      var w = (CAMP.withhold || {})[BAND] || [];
      return w.indexOf(key) >= 0;
    }
    /* the first line of a place's own telling this band may read — its fact, else a `more` */
    function factFor(s) {
      if (!withheld(s.id + '.fact')) return s.fact;
      var out = '';
      (s.more || []).some(function (m, i) { if (!withheld(s.id + '.more.' + i)) { out = m; return true; } return false; });
      return out;
    }
    function maxEra() {
      if (G && G.camp) return G.era;
      if (BAND === '4-7' || (G && G.mode === 'short')) return Math.min(2, ERAS.length - 1);
      return ERAS.length - 1;
    }
    /* a campaign chapter is a slice of India: only its own places are in play */
    function inScope(s) { return !(G && G.camp && G.camp.scope && !G.camp.scope[s.id]); }
    function firstId() { return (G && G.camp && G.camp.first) || FIRST; }
    function lampsRec() {
      if (!LAMPS) LAMPS = { lit: {}, paid: {}, right: {}, star: {}, run: null };
      ['lit', 'paid', 'right', 'star'].forEach(function (k) { if (!LAMPS[k]) LAMPS[k] = {}; });
      return LAMPS;
    }

    /* A FACT IS A REFERENCE. The campaign file holds no history: `kashi.more.0`,
       `eras.1.aha`, `treasures.dholavira` are read here, with the entry's own sources. */
    function refLine(ref) {
      if (!ref) return null;
      var p = String(ref).split('.');
      if (p[0] === 'eras') {
        var e = ERAS[+p[1]]; if (!e) return null;
        /* the age's own note — "…and in 1947, India is free" is the data's line, not ours */
        if (p[2] === 'note') return e.note ? { t: e.note, title: e.name, src: 'Sabhyata age ' + (+p[1] + 1) + ', ' + e.name + ' (' + e.dates + ')', badge: 'itihaas' } : null;
        if (!e.aha) return null;
        return { t: e.aha.text, title: e.aha.title, src: 'Sabhyata age ' + (+p[1] + 1) + ', ' + e.name, badge: 'itihaas' };
      }
      if (p[0] === 'treasures') {
        var tz = (DATA.treasures || {})[p[1]]; if (!tz) return null;
        return { t: tz.what, title: tz.name, src: tz.src, badge: 'itihaas', site: p[1] };
      }
      /* a thread's bead and a darshan, each with its own source line */
      if (p[0] === 'sutras') {
        var th = null; (DATA.sutras || []).forEach(function (x) { if (x.id === p[1]) th = x; });
        var bd = th && th.beats[+p[2]]; if (!bd) return null;
        return { t: bd.text, title: th.name, src: bd.src, badge: bd.frame || 'itihaas', site: bd.site };
      }
      if (p[0] === 'darshan') {
        var dv = null; (DATA.darshan || []).forEach(function (x) { if (x.id === p[1]) dv = x; });
        if (!dv) return null;
        return { t: dv.text, title: dv.name, src: (dv.sources || []).join(' · '), badge: dv.frame || 'itihaas', site: dv.site };
      }
      var s = byId[p[0]]; if (!s) return null;
      var t = p[1] === 'fact' ? s.fact : (p[1] === 'more' ? (s.more || [])[+p[2]] : null);
      if (!t) return null;
      /* the place's sources, all of them: the data keeps them per place, not per line, and
         guessing which one backs which line would be a citation nobody made */
      return { t: t, src: (s.sources || []).join(' · '), badge: s.frame || 'itihaas', site: s.id };
    }
    function badgeOf(b) {
      return b === 'katha' ? '🪔 Katha — a story as it is told' : b === 'aaj' ? '🧭 Aaj — how it lives today' : '📜 Itihaas — what evidence shows';
    }
    /* A FACT IS ITS FIRST SENTENCE, UNDER ITS BADGE — and the rest of it, with where it comes from,
       is one tap further on ("Know more"). Every word is the data's own; nothing is left out. */
    function firstSay(t) {
      var m = /^([\s\S]{24,}?[.!?])["”’)]?\s+(?=[A-Z0-9“"‘(])/.exec(String(t || ''));
      var a = m ? m[0].replace(/\s+$/, '') : String(t || '');
      return [a, String(t || '').slice(m ? m[0].length : a.length)];
    }
    function factHTML(badge, t, src, title) {
      var p = firstSay(t);
      return '<div class="sab-cfactbox">' + (badge ? '<span class="sab-cbadge2">' + esc(badgeOf(badge)) + (title ? ' · ' + esc(title) : '') + '</span>' : '') +
        '<p>' + esc(p[0]) + '</p>' + (p[1] || src ? '<details><summary>Know more</summary>' + (p[1] ? '<p>' + esc(p[1]) + '</p>' : '') +
          (src ? '<p class="sab-csrc">' + esc(src) + '</p>' : '') + '</details>' : '') + '</div>';
    }
    function factBox(ref) {
      var r = refLine(ref);
      return r ? factHTML(r.badge, r.t, r.src) : '';
    }
    /* the painting of a place, at the head of the card that is about it */
    function cardArt(id, cls) {
      var a = id && artOf(id);
      return a ? '<img class="sab-cardart' + (cls ? ' ' + cls : '') + '" src="' + a + '" alt="">' : '';
    }
    function lampRow(nw) {
      var rec = lampsRec();
      return '<div class="sab-lamps" role="img" aria-label="' + Object.keys(rec.lit).length + ' of ' + (CAMP.chapters || []).length + ' lamps lit">' +
        (CAMP.chapters || []).map(function (c) { return '<i' + (c.n === nw ? ' class="new"' : '') + '>' + lampSVG(!!rec.lit[c.n], 26) + '</i>'; }).join('') + '</div>';
    }
    function guideOf(ch, who) {
      if (who === 'mithu' || !ch || !ch.guide) return { name: 'Mithu', face: mascot('mithu', 'talk', 58), note: '' };
      var place = ch.guide.place && byId[ch.guide.place] ? nameOf(byId[ch.guide.place]) : 'these places';
      return { name: ch.guide.name,
               face: '<div class="sab-gface" aria-hidden="true"><span>' + esc(ch.guide.name.charAt(0)) + '</span></div>',
               note: ch.guide.name + ' is made up. ' + place + ' is real.' };
    }

    /* ---- starting: the three lengths, and the campaign's chapters ---- */
    function startMode(m) {
      sel = null; city = null; techOpen = false; hold = null; targeting = false; kbd = null; quiz = null;
      VZ = { x: 0, y: 0, w: 1000, h: 1100 };
      G = fresh(); G.mode = m === 'short' ? 'short' : 'long'; goalInit(true);
      showOverlay(null);
      shell(); bindHud(); zlevel = 1; openFraming(); armClock();
      say(G.mode === 'short' ? 'Three ages, from Dholavira to the Great Sabha.'
                             : 'A new dawn at Dholavira — all thirteen ages ahead.', 'warm');
    }
    /* THE PRESET (E1). `awake` wakes free with its card still to read (chapters 1–2); `live` is
       carried in from the chapter before — found, awake, already told; `heritage` is a list, or
       'rest': every earlier place not otherwise named, awake and lit with its monument shown
       (E11 — India Remembers asks every place awake). `techs`/`riti` are a list or 'before' (every
       door of the earlier ages); `mon`, `lv` and `pol` carry a raised monument, a grown city and a
       custom in force. */
    function presetIds(P, key, era) {
      var v = P[key];
      if (v === 'before') {
        var src = key === 'techs' ? TECHS : RITI;
        return src.filter(function (x) { return x.era < era; }).map(function (x) { return x.id; });
      }
      return v || [];
    }
    function startChapter(n) {
      var ch = chapter(n);
      if (!chapterOpen(ch)) return false;
      var P = ch.preset, sc = {}, named = {};
      G = fresh(); G.mode = 'camp'; G.era = ch.era; G.speed = 'sochna';
      [].concat(P.awake || [], P.live || [], P.foundAsleep || [], P.unfound || []).forEach(function (id) { named[id] = 1; });
      var her = P.heritage === 'rest'
        ? SITES.filter(function (x) { return x.era < ch.era && !named[x.id]; }).map(function (x) { return x.id; })
        : (P.heritage || []);
      Object.keys(named).concat(her).forEach(function (id) { sc[id] = 1; });
      G.camp = { ch: n, scope: sc, first: P.first || (P.awake || [])[0] || (P.live || [])[0] || FIRST,
                 fired: {}, asked: {}, q: [], struck: {}, done: false, extra: 0,
                 /* what the chapter's goal counts (E5): requests filled, utsavs held, the teacher's
                    right answers, quarrels settled, and the grain's turn-by-turn */
                 fills: {}, utsav: {}, taught: {}, settled: 0, anna: [], partners: {}, nextAsk: {} };
      SITES.forEach(function (x) {
        var q = G.sites[x.id];
        q.zzz = true; q.found = false; q.seen = false; q.her = false; q.mon = false;
      });
      her.forEach(function (id) {
        var q = G.sites[id]; if (!q) return;
        q.found = true; q.seen = true; q.her = true; q.mon = true; q.zzz = false;
      });
      (P.awake || []).forEach(function (id) { var q = G.sites[id]; if (q) { q.found = true; q.zzz = false; q.seen = false; } });
      (P.live || []).forEach(function (id) { var q = G.sites[id]; if (q) { q.found = true; q.zzz = false; q.seen = true; } });
      (P.foundAsleep || []).forEach(function (id) { var q = G.sites[id]; if (q) q.found = true; });
      (P.mon || []).forEach(function (id) { var q = G.sites[id]; if (q) q.mon = true; });
      Object.keys(P.lv || {}).forEach(function (id) { var q = G.sites[id]; if (q) q.lv = P.lv[id]; });
      (P.routes || []).forEach(function (r) { G.routes.push([r[0], r[1]]); });
      presetIds(P, 'techs', ch.era).concat(bandOf(ch).techs || []).forEach(function (t) { G.tech[t] = true; });
      presetIds(P, 'riti', ch.era).forEach(function (r) { G.riti[r] = true; });
      G.pol = (P.pol || []).slice();
      /* THE GREAT ONES AND THE THREADS OF EARLIER AGES WERE MET IN EARLIER CHAPTERS: a chapter
         hears its own age's darshan and its own age's beads, never the Buddha again in the age
         of the Taj */
      (DATA.darshan || []).forEach(function (d) { if (d.era < ch.era) G.darshan[d.id] = true; });
      (DATA.sutras || []).forEach(function (t3) {
        t3.beats.forEach(function (bd, bi) { if (bd.era < ch.era) G.sutra[t3.id + ':' + bi] = true; });
      });
      if (P.capital) G.capital = P.capital;
      G.res = { anna: P.res.anna, kala: P.res.kala, katha: P.res.katha };
      G.lastraid = 0;
      sel = null; city = null; techOpen = false; hold = null; targeting = false; kbd = null; quiz = null;
      VZ = { x: 0, y: 0, w: 1000, h: 1100 };
      showOverlay(null);
      shell(); bindHud(); zlevel = 1; openFraming(); armClock();
      var rec = lampsRec(); rec.run = null;
      /* the hook, read aloud by Mithu, and the guide's card that says she is made up */
      var gd = guideOf(ch, ch.guide.id);
      showOverlay(cardArt(ch.anchor) +
        '<div class="mono">Mithu’s Lamps · chapter ' + ch.n + ' of ' + CAMP.chapters.length + '</div>' +
        '<h3>' + esc(ch.title) + '</h3>' + uncheckedNote(ch) +
        hookHTML(bandOf(ch).hook || ch.hook) +
        '<p class="sab-goalline"><b>The lamp lights when:</b> ' + esc(bandOf(ch).goal || ch.goal) + '</p>' +
        '<div class="sab-guidecard">' + gd.face + '<div><b>' + esc(ch.guide.name) + '</b> <span class="sab-made">made up — the places are real</span>' +
          '<p>' + esc(ch.guide.who) + '.</p></div></div>' +
        '<div class="row"><button class="sab-btn go" data-sab-act="campgo">Light the lamp</button><button class="sab-btn" data-sab-act="lampmap">The lamp-map</button></div>' +
        '<details class="sab-know"><summary>Know more</summary><p class="tiny">' + esc(badgeOf(ch.badge)) + '</p><p class="tiny">' + esc(ch.guide.note) + '</p>' +
          '<p class="tiny">About ' + esc(ch.minutes) + ' minutes · ' + ch.turns + ' years is good time, and more is fine.</p></details>', 'story');
      return true;
    }
    /* Mithu's hook: its opening said large, the rest of it one tap away */
    function hookHTML(t) {
      var a = firstSay(t), b = a[1] ? firstSay(a[1]) : ['', ''], big = a[0].length < 70 && b[0] ? a[0] + ' ' + b[0] : a[0];
      var rest = String(t).slice(String(t).indexOf(big) === 0 ? big.length : 0).trim();
      return '<p class="sab-hook">“' + esc(big) + (rest ? '' : '”') + '</p>' +
        (rest ? '<details class="sab-know"><summary>Read on</summary><p>' + esc(rest) + '”</p></details>' : '');
    }
    function nextChapter() {
      var rec = lampsRec(), out = null;
      (CAMP.chapters || []).forEach(function (c) { if (!out && chapterOpen(c) && !rec.lit[c.n]) out = c; });
      return out || chapter(1);
    }

    /* ---- the beats: authored, in order, never random (E4) ---- */
    function campCh() { return G && G.camp ? chapter(G.camp.ch) : null; }
    function oneNetwork(ids) {
      if (!ids.length) return true;
      var seen = {}, stack = [ids[0]]; seen[ids[0]] = 1;
      while (stack.length) {
        var a = stack.pop();
        G.routes.forEach(function (r) {
          var b = r[0] === a ? r[1] : r[1] === a ? r[0] : null;
          if (b && !seen[b]) { seen[b] = 1; stack.push(b); }
        });
      }
      return ids.every(function (id) { return seen[id]; });
    }
    /* the chapter's network: a list, or 'all' — every living city, and the lamps it asks for */
    function campNet(ch) {
      var w = (ch && ch.win) || {};
      if (w.network !== 'all') return w.network || null;
      var out = {};
      SITES.forEach(function (x) { if (inEra(x) && awake(x.id) && !isHer(x.id)) out[x.id] = 1; });
      (w.awake || []).forEach(function (id) { out[id] = 1; });
      return Object.keys(out);
    }
    /* how many turns running the realm's grain has not fallen ("keep the builders fed") */
    function fedRun() {
      var a = (G.camp && G.camp.anna) || [], n = 0;
      for (var i = a.length - 1; i >= 0 && a[i] >= 0; i--) n++;
      return n;
    }
    function taughtAt(at) {
      var t = (G.camp.taught || {})[at] || {}, n = 0;
      Object.keys(t).forEach(function (k) { n += t[k]; });
      return { about: Object.keys(t).length, right: n };
    }
    function partnerName(pid) { var o = pid; PARTNERS.forEach(function (x) { if (x.id === pid) o = x.name; }); return o; }
    function fillsDone(f) {
      var fl = G.camp.fills || {}, tot = 0, dis = 0;
      Object.keys(fl).forEach(function (k) { tot += fl[k]; if (fl[k] > 0) dis++; });
      if (f.per) return Object.keys(f.per).every(function (k) { return (fl[k] || 0) >= f.per[k]; });
      return tot >= (f.n || 0) && dis >= (f.distinct || 0);
    }
    /* THE GOAL, PART BY PART (E5). One list serves three readers, so they cannot disagree: the
       win (every part true), the goal strip (a chip a part), and Mithu (the first part not yet
       true, said as the thing to do next). */
    function campParts(ch) {
      ch = ch || campCh(); if (!ch || !G.camp) return [];
      var w = ch.win || {}, P = [];
      var nm = function (id) { return byId[id] ? nameOf(byId[id]) : id; };
      if (w.awake) {
        var lit = w.awake.filter(function (id) { return awake(id) && !isHer(id); }).length;
        P.push({ k: 'awake', ok: lit === w.awake.length, label: '🪔 lamps ' + lit + '/' + w.awake.length });
      }
      if (w.routed) {
        var rd = w.routed.filter(function (id) { return connected(id); }).length;
        P.push({ k: 'routed', ok: rd === w.routed.length, label: '🛤 roads ' + rd + '/' + w.routed.length });
      }
      var net = campNet(ch);
      if (net) P.push({ k: 'network', ok: oneNetwork(net), label: w.network === 'all' ? 'every living city on one road' : 'one road for all ' + net.length });
      (w.techs || []).forEach(function (id) { P.push({ k: 'tech', id: id, ok: !!G.tech[id], label: (TECH_BY[id] || {}).name || id }); });
      (w.riti || []).forEach(function (id) { P.push({ k: 'riti', id: id, ok: !!(G.riti || {})[id], label: (RITI_BY[id] || {}).name || id }); });
      (w.pol || []).forEach(function (id) { P.push({ k: 'pol', id: id, ok: polHeld().indexOf(id) >= 0, label: '“' + ((POL_BY[id] || {}).name || id) + '” in force' }); });
      Object.keys(w.bld || {}).forEach(function (at) {
        w.bld[at].forEach(function (b) {
          P.push({ k: 'bld', at: at, id: b, ok: !!(G.sites[at] && G.sites[at].bld[b]), label: bldName(b) + ' · ' + nm(at) });
        });
      });
      Object.keys(w.lv || {}).forEach(function (at) {
        var lv = G.sites[at] ? G.sites[at].lv : 1;
        P.push({ k: 'lv', at: at, n: w.lv[at], ok: awake(at) && lv >= w.lv[at], label: nm(at) + ' level ' + Math.min(lv, w.lv[at]) + '/' + w.lv[at] });
      });
      (w.mon || []).forEach(function (at) { P.push({ k: 'mon', at: at, ok: !!(G.sites[at] && G.sites[at].mon), label: '★ ' + byId[at].works[2] }); });
      if (w.teacher) {
        var tg = taughtAt(w.teacher.at), want = w.teacher.about || w.teacher.right, have = w.teacher.about ? tg.about : tg.right;
        P.push({ k: 'teacher', at: w.teacher.at, ok: have >= want,
                 label: nm(w.teacher.at) + '’s teacher ' + Math.min(have, want) + '/' + want + (w.teacher.about ? ' cities' : ' right') });
      }
      if (w.fills) {
        if (w.fills.per) Object.keys(w.fills.per).forEach(function (pid) {
          var got = (G.camp.fills || {})[pid] || 0;
          P.push({ k: 'fill', id: pid, ok: got >= w.fills.per[pid], label: partnerName(pid) + ' ' + Math.min(got, w.fills.per[pid]) + '/' + w.fills.per[pid] });
        });
        else {
          var fl = G.camp.fills || {}, tot = 0, dis = 0;
          Object.keys(fl).forEach(function (k) { tot += fl[k]; if (fl[k] > 0) dis++; });
          P.push({ k: 'fill', ok: fillsDone(w.fills), label: 'requests ' + Math.min(tot, w.fills.n) + '/' + w.fills.n + ' · from ' + Math.min(dis, w.fills.distinct) + '/' + w.fills.distinct + ' partners' });
        }
      }
      if (w.goods) P.push({ k: 'goods', n: w.goods, ok: khushiHave() >= w.goods, label: 'kinds of thing ' + Math.min(khushiHave(), w.goods) + '/' + w.goods });
      (w.utsav || []).forEach(function (at) { P.push({ k: 'utsav', at: at, ok: !!G.camp.utsav[at], label: 'a festival in ' + nm(at) }); });
      (w.calm || []).forEach(function (at) { P.push({ k: 'calm', at: at, ok: awake(at) && !isHer(at) && !dusty(at) && !restless(), label: nm(at) + ' content' }); });
      if (w.settled) P.push({ k: 'settled', n: w.settled, ok: G.camp.settled >= w.settled, label: 'quarrels settled ' + Math.min(G.camp.settled, w.settled) + '/' + w.settled });
      if (w.fed) P.push({ k: 'fed', n: w.fed, ok: fedRun() >= w.fed, label: 'stores rising ' + Math.min(fedRun(), w.fed) + '/' + w.fed + ' years' });
      (w.vic || []).forEach(function (v) {
        var vd = null; VICS.forEach(function (x) { if (x.id === v) vd = x; });
        P.push({ k: 'vic', id: v, ok: victoriesWon().indexOf(v) >= 0, label: vd ? vd.name : v });
      });
      /* AND THE AGE'S STORY TOLD TO ITS END: a quick realm used to light the lamp before the
         twist arrived, skipping its riddles and the chapter's stop with them. The lamp waits
         for every riddle this band is asked (they come on their own; the year brings them). */
      var rq = sysOn('riddles') ? riddlesOf(ch) : [];
      if (rq.length) {
        var told = rq.filter(function (r) { return G.camp.asked[r.id]; }).length;
        P.push({ k: 'told', ok: told === rq.length, label: 'Mithu’s riddles ' + told + '/' + rq.length });
      }
      return P;
    }
    function campWon() {
      var P = campParts();
      return P.length > 0 && P.every(function (p) { return p.ok; });
    }
    /* a riddle a band is asked (chapter 3's first is never asked of ages 4–7) */
    function riddleFor(r) { return !!r && (!r.bands || r.bands.indexOf(BAND) >= 0); }
    function riddlesOf(ch) { return (ch.riddles || []).filter(riddleFor); }
    /* a beat as this band hears it: `byBand` may change what is said and which line backs it */
    function beatFor(b) {
      var o = {}, k, bb = bandOf(b);
      for (k in b) if (Object.prototype.hasOwnProperty.call(b, k)) o[k] = b[k];
      for (k in bb) if (Object.prototype.hasOwnProperty.call(bb, k)) o[k] = bb[k];
      return o;
    }
    function beatDue(b) {
      var on = String(b.on || ''), i = on.indexOf(':'), k = i < 0 ? on : on.slice(0, i), v = i < 0 ? '' : on.slice(i + 1);
      /* a scripted quarrel needs a road out of its town to sit on, and no other quarrel open */
      if (b.quarrel && sysOn('quarrels') && (G.disp || !awake(b.quarrel.a) || !connected(b.quarrel.a))) return false;
      if (k === 'start') return true;
      if (k === 'after') return !!G.camp.fired[v] && !G.camp.q.length && !overlay;
      if (k === 'found') return found(v);
      if (k === 'awake') return awake(v) && !isHer(v);
      if (k === 'routed') return found(v) && awake(v) && connected(v);
      if (k === 'struck') return !!G.camp.struck[v];
      if (k === 'turn') return G.t >= +v;
      if (k === 'win') return campWon();
      if (k === 'learned') return !!G.tech[v];
      if (k === 'built') { var bp = v.split('.'); return !!(G.sites[bp[0]] && G.sites[bp[0]].bld[bp[1]]); }
      if (k === 'raising') return !!(G.sites[v] && (G.sites[v].monB || G.sites[v].mon));
      if (k === 'mon') return !!(G.sites[v] && G.sites[v].mon);
      if (k === 'filled') return ((G.camp.fills || {})[v] || 0) > 0;
      if (k === 'utsav') return !!(G.camp.utsav || {})[v];
      if (k === 'settled') return (G.camp.settled || 0) > 0;
      if (k === 'taught') return taughtAt(v).right > 0;
      if (k === 'adopted') return !!(G.riti || {})[v];
      return false;
    }
    /* a request from a partner the chapter has introduced (E7: the data's partners of the age) */
    function campAsk(pid) {
      var pd = null; partnersNow().forEach(function (x) { if (x.id === pid) pd = x; });
      if (!pd) return;
      if (!G.req) G.req = {};
      if (G.req[pid]) return;
      G.req[pid] = { at: G.t, due: G.t + 18, want: pd.wants, pay: 30 + G.era * 5 };
      say(pd.name + ' sends word — they are asking for ' + pd.wants + '.', 'warm');
    }
    /* a partner the chapter's goal still needs */
    function campWants(pid) {
      var ch = campCh(), f = ch && ch.win && ch.win.fills;
      if (!f) return false;
      if (f.per) return ((G.camp.fills || {})[pid] || 0) < (f.per[pid] || 0);
      return !fillsDone(f);
    }
    function campQuarrel(qd) {
      var a = qd.a, b = qd.b;
      if (!routed(a, b)) {
        b = null;
        G.routes.forEach(function (r) { if (!b && (r[0] === a || r[1] === a)) b = r[0] === a ? r[1] : r[0]; });
      }
      if (!b) return;
      var tpl = DATA.disputes[qd.tpl || 0] || DATA.disputes[0];
      G.disp = { a: a, b: b, over: tpl.over, fix: tpl.fix, left: T.dispGrace, scripted: 1 };
      G.lastd = G.t;
      say(nameOf(byId[a]) + ' and ' + nameOf(byId[b]) + ' have quarrelled over ' + tpl.over +
          '. Go in and settle it.', 'mist');
    }
    function fireBeat(b) {
      G.camp.fired[b.id] = G.t + 1;
      /* the twist: a place found standing awake, unroaded, and the grey gathering (beat 4) */
      if (b.mist) {
        var q = G.sites[b.mist];
        if (q && q.found) {
          q.zzz = false; q.seen = true; q.litAt = G.t; q.fade = 0; q.idle = 0;
          var r0 = null; (DATA.raids || []).forEach(function (r) { if (r.id === (b.warn || 'mist')) r0 = r; });
          say((r0 ? r0.warn : 'The grey is thickening at the edges') + ' — ' + nameOf(byId[b.mist]) + ' is awake, and alone.', 'mist');
        }
      }
      if (b.raid) {
        if (sysOn('raids') && awake(b.raid.at) && !isHer(b.raid.at)) {
          G.warn = { id: b.raid.at, raid: b.raid.id, at: G.t + (b.raid['in'] || 4), lead: b.raid['in'] || 4, scripted: 1 };
          G.lastraid = G.t;
        } else G.camp.struck[b.raid.id] = 1;   /* ages 4–7: a told card, drums and lanterns, nothing to defend */
      }
      /* a ship that asks (the sea roads, E7) — and asks again until the goal has its answer */
      if (b.ask && sysOn('sea')) [].concat(b.ask).forEach(function (pid) { (G.camp.partners || (G.camp.partners = {}))[pid] = 1; campAsk(pid); });
      /* an akal told at one town: the rains hold off, the fields bring in half, and they return */
      if (b.akal && G.sites[b.akal.at] && awake(b.akal.at)) {
        G.sites[b.akal.at].dry = b.akal.len || T.akalLen; G.lastakal = G.t;
        fxAt(byId[b.akal.at].x, byId[b.akal.at].y, 'mist');
        say('The rains hold off over ' + nameOf(byId[b.akal.at]) + ' — a drought. The fields bring in half until the clouds return.', 'mist');
      }
      if (b.quarrel && sysOn('quarrels')) campQuarrel(b.quarrel);
      G.camp.q.push('beat:' + b.id);
      if (b.riddle && sysOn('riddles') && riddleFor(riddleById(b.riddle))) G.camp.q.push('riddle:' + b.riddle);
    }
    function campStep() {
      if (!G || !G.camp || !G.camp.started || G.camp.done || dead) return;
      var ch = campCh(); if (!ch) return;
      (ch.beats || []).forEach(function (b) {
        if (G.camp.fired[b.id] || b.on === 'win') return;
        if (beatDue(b)) fireBeat(b);
      });
      if (overlay) return;
      if (G.camp.q.length) { showCampItem(G.camp.q.shift()); return; }
      if (campWon()) { campFinish(); return; }
      /* SOFT DEADLINES (master F, Length): missing one never loses the chapter */
      if (G.t >= ch.turns + G.camp.extra * 10 && !G.camp.saidLate) {
        G.camp.saidLate = 1; G.camp.extra++;
        say('The mist is patient, and so are we — ten more years. The lamp will still light.', 'sab-good');
      }
    }
    function showCampItem(item) {
      var ch = campCh(); if (!ch) return;
      var kind = item.split(':')[0], id = item.split(':')[1];
      if (kind === 'riddle') return campRiddle(id);
      var b = null; (ch.beats || []).forEach(function (x) { if (x.id === id) b = x; });
      if (!b) return;
      b = beatFor(b);
      var gd = guideOf(ch, b.who);
      var told = '';
      if (b.raid && !sysOn('raids')) {
        var rr = null; (DATA.raids || []).forEach(function (r) { if (r.id === b.raid.id) rr = r; });
        if (rr) told = '<p class="sab-told">' + esc(rr.warn) + '… and ' + esc(rr.fended || 'the town keeps watch, and all is well') + '.</p>';
      }
      var r1 = refLine(b.ref), woke = /^awake:/.test(String(b.on || '')) ? String(b.on).slice(6) : '';
      showOverlay(cardArt(woke || (r1 && r1.site) || ch.anchor, woke ? 'woke' : '') +
        (woke && byId[woke] ? '<h3 class="sab-woke">' + lampSVG(true, 46) + '<span>' + esc(nameOf(byId[woke])) + ' is awake</span></h3>' : '') +
        '<div class="sab-beat">' + gd.face + '<div><div class="mono">' + esc(gd.name) +
        (gd.note ? ' <span class="sab-made">' + esc(gd.note) + '</span>' : '') + '</div>' +
        '<p class="sab-say">“' + esc(b.say) + '”</p></div></div>' + told +
        factBox(b.ref) + factBox(b.ref2) +
        '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">' +
          (b.riddle && sysOn('riddles') && riddleFor(riddleById(b.riddle)) && !G.camp.asked[b.riddle] ? 'Mithu has a riddle →' : 'Onward') + '</button></div>', 'story');
    }
    function riddleById(rid) {
      var out = null;
      (CAMP.chapters || []).forEach(function (c) { (c.riddles || []).forEach(function (r) { if (r.id === rid) out = r; }); });
      return out;
    }
    function riddleOpts(r) {
      var o = [r.a].concat((r.o || []).map(function (x) { return x.t; })), seed = 0;
      for (var i = 0; i < r.id.length; i++) seed = (seed * 31 + r.id.charCodeAt(i)) % 233280;
      for (var j = o.length - 1; j > 0; j--) {
        var k = Math.floor((seed = (seed * 9301 + 49297) % 233280) / 233280 * (j + 1));
        var t = o[j]; o[j] = o[k]; o[k] = t;
      }
      return o;
    }
    /* MITHU DELIVERS THE RIDDLES (E13): the question shown, one try scores, a miss shows the
       answer and the line it came from — and waits for Aage */
    function campRiddle(rid) {
      var r = riddleById(rid); if (!r) return;
      G.camp.asking = rid;
      showOverlay('<div class="sab-beat">' + mithuFace(84) + '<div><div class="mono">Mithu asks · one try</div>' +
        '<p class="sab-riddleq"><b>' + esc(r.q) + '</b></p></div></div>' +
        '<div class="sab-ropts">' + riddleOpts(r).map(function (o, i) {
          return '<button class="sab-btn sab-ropt" data-sab-act="criddle" data-r="' + esc(rid) + '" data-o="' + esc(o) + '"' +
            ' aria-keyshortcuts="' + (i + 1) + '"><i>' + (i + 1) + '</i>' + esc(o) + '</button>';
        }).join('') + '</div>', 'ask');
    }
    /* Mithu himself, as the app draws him everywhere */
    function mithuFace(px) { return '<div class="sab-mface" style="width:' + px + 'px"><img src="art/mithu.webp" alt=""></div>'; }
    function campAnswer(rid, pick) {
      var r = riddleById(rid); if (!r || G.camp.asked[rid]) return;
      var right = pick === r.a, rec = lampsRec();
      G.camp.asked[rid] = right ? 'right' : 'miss';
      /* ONE PAY DOOR: the host pays `answer` 1 for a first-try right; a replay of a riddle
         already answered right pays no second coin through the fallback */
      if (opts && typeof opts.answer === 'function') reportAnswer('sabhyata.' + rid, right);
      else if (right && !rec.right[rid]) grant(1, 'a riddle, answered first time');
      if (right) { rec.right[rid] = true; G.res.katha += T.reward.riddle; G.score += 20; }
      var teach = refLine(r.aRef);
      var chose = null; (r.o || []).forEach(function (x) { if (x.t === pick) chose = x; });
      if (right) {
        showOverlay('<div class="sab-yes">' + mithuFace(84) + '<div><b>Yes — ' + esc(r.a) + '.</b><span>+' + T.reward.riddle + ' 📜 stories</span></div></div>' +
          factBox(r.aRef) +
          '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Go on →</button></div>', 'ask');
        if (W.IND_SFX && !(opts && typeof opts.answer === 'function')) W.IND_SFX.play('right');
      } else {
        showOverlay('<div class="sab-beat">' + mithuFace(84) + '<div><div class="mono">Mithu asks · one try</div>' +
          '<p class="sab-riddleq">' + esc(r.q) + '</p></div></div>' +
          '<div class="gm-miss sab-miss" role="status"><b>Not quite.</b> The answer: <span class="gm-ans">' + esc(r.a) + '</span>' +
          (chose && chose.why ? '<p class="gm-teach">“' + esc(pick) + '” — ' + esc(chose.why) + '.</p>' : '') +
          (teach ? '<p class="gm-teach">' + esc(teach.t) + '</p><p class="gm-teach sab-csrc">From ' + esc(teach.src) + '</p>' : '') +
          '<button class="sab-btn go gm-aage" data-sab-act="ovclose" data-gm="aage">Go on →</button></div>', 'ask');
      }
      saveSoon();
    }
    /* ---- the payoff: the lamp, the souvenir, the aha, and the one `stop` ---- */
    function payStop(ch) {
      var rec = lampsRec();
      if (rec.paid[ch.n]) return false;
      /* "with every riddle shown" (master F, Length and pay) — every riddle THIS band is asked */
      var shown = riddlesOf(ch).every(function (r) { return G.camp.asked[r.id]; });
      if (!shown && sysOn('riddles')) return false;
      rec.paid[ch.n] = true;
      var who = 'sabhyata.lamp' + ch.n;
      try {
        if (opts && typeof opts.stop === 'function') { opts.stop({ id: who, chapter: ch.n }); return true; }
        if (opts && typeof opts.earn === 'function') { opts.earn('stop', who); return true; }
      } catch (e) {}
      /* THE ONE FALLBACK. Until the host passes a `stop` hook, a chapter's lamp is the only
         thing that dispatches the old mid-run event — once per chapter per child, with its
         kind, so the host can pay it as `stop` 5 (docs/32, games spec §1.2). */
      try { W.dispatchEvent(new CustomEvent('ind-reward', { detail: { n: 5, kind: 'stop', once: who, why: 'lamp ' + ch.n + ' of Mithu’s Lamps' } })); } catch (e2) {}
      return true;
    }
    function allLit() {
      var rec = lampsRec();
      return (CAMP.chapters || []).length > 0 && (CAMP.chapters || []).every(function (c) { return !!rec.lit[c.n]; });
    }
    function campFinish() {
      var ch = campCh(); if (!ch || G.camp.done) return;
      var end = null; (ch.beats || []).forEach(function (b) { if (b.on === 'win') end = b; });
      if (end && !G.camp.fired[end.id]) { G.camp.fired[end.id] = G.t + 1; showCampItem('beat:' + end.id); return; }
      G.camp.done = true;
      var rec = lampsRec(), first = !rec.lit[ch.n];
      rec.lit[ch.n] = rec.lit[ch.n] || (G.t + 1);
      var good = G.t + 1 <= (ch.star || ch.turns);
      if (good) rec.star[ch.n] = true;
      var paid = payStop(ch);
      rec.run = null;
      G.won = true;
      save(G);
      var aha = refLine(ch.payoff.aha), sv = refLine(ch.payoff.souvenir);
      var rset = riddlesOf(ch);
      var right = rset.filter(function (r) { return G.camp.asked[r.id] === 'right'; }).length;
      /* A LAMP IS LIT: the whole screen, the flame first, then what it is called, then the row it
         joins — and the keepsake from the place. What the age leaves behind is one tap further. */
      showOverlay(flameSVG() +
        '<h3>The lamp is lit</h3>' +
        '<p class="sab-tally"><b>' + esc(ch.title) + '</b> · lamp ' + ch.n + ' of ' + CAMP.chapters.length + (good ? ' · <span style="white-space:nowrap">☆ in good time</span>' : '') +
          '<br>' + right + ' of ' + rset.length + ' riddles right first time · ' + (G.t + 1) + ' years</p>' +
        lampRow(ch.n) +
        (sv ? '<div class="sab-souv"><div class="sab-souvart" aria-hidden="true"><img src="' + (artOf(sv.site) || '') + '" alt=""></div><div>' +
          '<div class="mono">Your keepsake from ' + esc(nameOf(byId[sv.site])) + '</div>' +
          '<b>' + esc(sv.title) + '</b>' + (function () { var p5 = firstSay(sv.t); return '<p>' + esc(p5[0]) + '</p><details class="sab-know"><summary>Know more</summary>' +
            (p5[1] ? '<p>' + esc(p5[1]) + '</p>' : '') + '<p class="sab-csrc">' + esc(sv.src) + '</p></details>'; })() + '</div></div>' : '') +
        '<div class="row">' + (allLit() && CAMP.epilogue
          ? '<button class="sab-btn go" data-sab-act="epilogue">' + esc(CAMP.epilogue.title) + ' →</button>' +
            '<button class="sab-btn" data-sab-act="lampmap">See the lamp-map</button>'
          : '<button class="sab-btn go" data-sab-act="lampmap">See the lamp-map</button>') + '</div>' +
        (paid ? '<p class="tiny sab-coinline">🪙 A lamp lit and every riddle asked — the chapter’s coins go to the family wallet.</p>' : '') +
        '<details class="sab-know"><summary>What ' + esc(ch.guide.name) + ' says goodbye with</summary>' +
          '<p class="sab-say">“' + esc(ch.payoff.guideBye) + '”</p>' +
          (aha ? '<div class="sab-cfactbox"><span class="sab-cbadge2">What the age leaves behind · ' + esc(aha.title) + '</span><p>' + esc(aha.t) + '</p></div>' : '') + '</details>', 'lit');
      if (W.IND_SFX) W.IND_SFX.play('win');
      paintAll(); petalsFall(); return;
      paintAll();
    }
    /* the flame, as big as a hand: a clay lamp in flat blocks, its flame rising once and then still */
    function flameSVG() {
      return '<div class="sab-flame" aria-hidden="true"><svg viewBox="0 0 200 200">' +
        '<circle class="r" cx="100" cy="86" r="84" fill="#FFE08A"/><circle class="r" cx="100" cy="86" r="58" fill="#FFF3C4"/>' +
        '<g class="f"><path d="M100 18C132 58 134 84 126 104a27 27 0 0 1-52 0C66 84 68 58 100 18z" fill="#FF8A3D"/><path d="M100 58c15 20 17 32 13 44a13.500 13.500 0 0 1-26 0c-4-12-2-24 13-44z" fill="#FFD84D"/></g>' +
        '<path d="M26 122h148c-4 34-34 54-74 54s-70-20-74-54z" fill="#B4532A"/><path d="M26 122h148c-1 7-3 13-6 18H32c-3-5-5-11-6-18z" fill="#8A3A1C"/><rect x="66" y="172" width="68" height="13" rx="6.500" fill="#8A3A1C"/></svg></div>';
    }
    /* marigold petals, once, over a real ending — and none at all under calm or reduced motion */
    function petalsFall() {
      if (STILL) return;
      var wr = D.getElementById('sabwrap'); if (!wr) return;
      var b = D.createElement('div'), h = '', C5 = ['#FF8A3D', '#FFC233', '#FF9FBC', '#FFFDF8'];
      for (var i = 0; i < 26; i++) h += '<i style="left:' + ((i * 37) % 100) + '%;background:' + C5[i % 4] + ';--dx:' + (((i * 53) % 120) - 60) + 'px;animation-delay:' + ((i * 71) % 900) + 'ms"></i>';
      b.className = 'sab-petals'; b.setAttribute('aria-hidden', 'true'); b.innerHTML = h; wr.appendChild(b);
      setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 3800);
    }
    /* EPILOGUE — ALL THIRTEEN LAMPS (master F). Mithu's lamp-map full; each guide waves once with
       the line they gave over their keepsake (made up, never about history); the data's `tellers`
       bead, verbatim, as the last card; and a question to take home (docs/05 §5). */
    function epilogueHTML() {
      var E = CAMP.epilogue || {}, rec = lampsRec();
      var tl = refLine(E.tellers);
      var waves = (CAMP.chapters || []).filter(function (c) { return rec.lit[c.n] && c.guide && c.payoff; }).map(function (c) {
        var sv = refLine(c.payoff.souvenir);
        return '<li><b>' + esc(c.guide.name) + '</b> <span class="sab-made">made up — the places are real</span>' +
          '<p class="tiny">“' + esc(c.payoff.guideBye) + '”' + (sv ? ' — ' + esc(sv.title) + ', from ' + esc(nameOf(byId[sv.site])) : '') + '</p></li>';
      }).join('');
      return '<div class="sab-camphead">' + mithuFace(96) + '<div><div class="mono">Mithu’s Lamps · the epilogue</div>' +
          '<h3>' + esc(E.title || 'All Thirteen Lamps') + '</h3><span class="sab-cbadge2">' + esc(badgeOf('itihaas')) + '</span></div></div>' +
        '<p class="sab-hook">“' + esc(E.mithu || '') + '”</p>' +
        (waves ? '<div class="sab-hall sab-waves"><div class="mono">They wave goodbye</div><ul>' + waves + '</ul></div>' : '') +
        (tl ? '<div class="sab-cfactbox"><span class="sab-cbadge2">' + esc(badgeOf(E.tellersBadge || tl.badge)) + ' · ' + esc(tl.title) + '</span>' +
          '<p>' + esc(tl.t) + '</p><p class="sab-csrc">' + esc(tl.src) + '</p></div>' : '') +
        (E.ask ? '<p class="sab-goalline"><b>Ask your family:</b> ' + esc(E.ask) + '</p>' : '') +
        (E.unlocks ? '<p class="tiny">' + esc(E.unlocks) + '</p>' : '') +
        '<div class="row"><button class="sab-btn go" data-sab-act="lampmap">The lamp-map</button>' +
          (G && G.camp && G.camp.done ? '<button class="sab-btn" data-sab-act="finish">Finish</button>' : '') + '</div>';
    }
    function lampSVG(lit, size) {
      return '<svg viewBox="0 0 40 40" width="' + size + '" height="' + size + '" aria-hidden="true">' +
        (lit ? '<path d="M20 2C27 10.500 28 16 26 20.500a6.500 6.500 0 0 1-12 0C12 16 13 10.500 20 2z" fill="#FF8A3D"/><path d="M20 11c3 4 3.600 6.500 2.700 9a3 3 0 0 1-5.400 0c-.9-2.500-.3-5 2.700-9z" fill="#FFE08A"/>' : '') +
        (lit ? '' : '<path d="M20 2C27 10.500 28 16 26 20.500a6.500 6.500 0 0 1-12 0C12 16 13 10.500 20 2z" fill="#14161A" opacity=".22"/>') +
        '<path d="M4 24h32c-1 8-7 13-16 13S5 32 4 24z" fill="' + (lit ? '#B4532A' : '#8F8977') + '"/><path d="M4 24h32c-.2 1.800-.7 3.400-1.500 5h-29c-.8-1.600-1.300-3.200-1.500-5z" fill="' + (lit ? '#8A3A1C' : '#767061') + '"/></svg>';
    }
    /* MITHU'S LAMP-MAP and the HALL OF LAMPS: thirteen lamps on the one neutral wash of the
       map (terrain, never territory — no line between states, nothing that moves) */
    function lampMapHTML() {
      var rec = lampsRec();
      var terr = Object.keys(M.paths).map(function (c) { return '<path d="' + M.paths[c] + '"/>'; }).join('');
      var pins = (CAMP.chapters || []).map(function (c) {
        var s = byId[c.anchor]; if (!s) return '';
        var lit = !!rec.lit[c.n], open = chapterOpen(c);
        return '<g transform="translate(' + (s.x - 36) + ',' + (s.y - 40) + ')">' +
          (lit ? '<circle cx="36" cy="36" r="46" fill="#FFF3C4"/>' : '') +
          '<g transform="scale(1.8)">' + lampSVG(lit, 40).replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</g>' +
          '<text x="36" y="98" text-anchor="middle" class="sab-lmn' + (open ? ' open' : '') + '">' + c.n + '</text></g>';
      }).join('');
      var rows = (CAMP.chapters || []).map(function (c) {
        var lit = !!rec.lit[c.n], open = chapterOpen(c);
        /* an honest reason on every lamp that will not open (docs/26: every lock says how to open) */
        var state = lit ? (rec.star[c.n] ? 'lit ☆' : 'lit') : open ? 'ready'
          : forOlder(c) && c.status === 'open' ? 'for 8 and up' : c.status === 'open' ? 'waits for a reviewer' : 'coming';
        return '<li class="sab-lmrow' + (lit ? ' lit' : '') + '">' +
          '<span class="n">' + c.n + '</span><span class="t"><b>' + esc(c.title) + '</b><i>' +
          esc((c.guide && c.guide.name ? c.guide.name + ' · ' : '') + state) + '</i>' +
          (open && c.review ? '<i class="sab-unchecked">' + esc(UNCHECKED) + '</i>' : '') + '</span>' +
          (open ? '<button class="sab-btn' + (lit ? '' : ' go') + '" data-sab-act="campstart" data-n="' + c.n + '">' +
            (lit ? 'Play again' : 'Play') + '</button>' : '') + '</li>';
      }).join('');
      var hall = (CAMP.chapters || []).filter(function (c) { return rec.lit[c.n] && c.payoff; }).map(function (c) {
        var sv = refLine(c.payoff.souvenir); if (!sv) return '';
        return '<li><b>' + esc(sv.title) + '</b> <span class="tiny">from ' + esc(nameOf(byId[sv.site])) + ', lamp ' + c.n + '</span>' +
          '<p class="tiny">' + esc(sv.t) + '</p><p class="sab-csrc">' + esc(sv.src) + '</p></li>';
      }).join('');
      var lit = Object.keys(rec.lit).length;
      return '<div class="mono">Mithu’s lamp-map · thirteen ages, thirteen lamps</div>' +
        '<h3>' + lit + ' of ' + (CAMP.chapters || []).length + ' lamps lit</h3>' +
        '<div class="sab-lampmap"><svg viewBox="' + (M.viewBox || '0 0 1000 1100') + '" aria-label="Mithu’s lamp-map">' +
          '<g class="sab-lmland">' + terr + '</g>' + pins + '</svg>' +
          '<ol class="sab-lmlist">' + rows + '</ol></div>' +
        (hall ? '<div class="sab-hall"><div class="mono">The Hall of Lamps</div><ul>' + hall + '</ul></div>' : '') +
        '<div class="row">' + (function () {
          var nx = nextChapter();
          return (allLit() && CAMP.epilogue ? '<button class="sab-btn go" data-sab-act="epilogue">' + esc(CAMP.epilogue.title) + '</button>' : '') +
            (nx && chapterOpen(nx) && !rec.lit[nx.n] ? '<button class="sab-btn go" data-sab-act="campstart" data-n="' + nx.n + '">Chapter ' + nx.n + ': ' + esc(nx.title) + '</button>' : '') +
            (G && G.camp && G.camp.done ? '<button class="sab-btn" data-sab-act="finish">Finish</button>'
                                         : '<button class="sab-btn" data-sab-act="ovclose">Back</button>');
        })() + '</div>';
    }

    /* ---- the verbs, each in one place: a button and Mithu's tap call the same function, so
       what Mithu does for a child is exactly what the child's own tap would have done ---- */
    function beginTech(tid) {
      var td = TECH_BY[tid];
      if (!td || G.tech[tid] || td.era > G.era) return false;
      if (G.camp && !sysOn('vidya')) return false;
      if (!techOpenFor(td)) { say(td.name + ' waits on ' + techMissing(td).join(' and ') + '.', ''); return false; }
      var tc = techCost(td);
      if (!canPay(tc)) return false;
      if (G.proj) { say('The school is already at work on ' + ((TECH_BY[G.proj.id] || {}).name || 'something') +
        '. One thing at a time.', 'warm'); return false; }
      pay(tc);
      G.proj = { id: tid, at: G.rt, dur: techDur(td) };
      say(td.name + ' — the school begins. ' + (schools() ? schools() + ' gurukul' + (schools() > 1 ? 's' : '') +
        ' at work; it' : 'It') + ' will take a while.', 'warm');
      return true;
    }
    function adoptRiti(rid2) {
      var rd = RITI_BY[rid2];
      if (!rd || (G.riti || {})[rid2]) return false;
      if (!ritiOpenFor(rd)) { say(rd.name + ' waits on ' + ritiMissing(rd).join(' and ') + '.', ''); return false; }
      var rc = costOf(rd.cost, 'riti');
      if (!canPay(rc)) return false;
      pay(rc);
      if (!G.riti) G.riti = {};
      G.riti[rid2] = true; G.score += 25; deed('riti');
      say(rd.name + ' — the realm takes it up. ' + (POL_BY[rd.gives] || {}).name +
          ' is yours to slot.', 'warm');
      return true;
    }
    function slotPol(pidw, slot) {
      if (!G.pol) G.pol = [];
      if (polOpen().indexOf(pidw) < 0 || campOff('riti') || !doorShown('pols', pidw)) return false;
      /* swapping is free, on purpose: a nine-year-old must be able to change
         their mind about how their realm works */
      var was = G.pol.indexOf(pidw);
      if (was >= 0) G.pol[was] = null;
      G.pol[slot || 0] = pidw;
      say((POL_BY[pidw] || {}).name + ' — in force.', 'warm');
      return true;
    }
    function buildIn(id, bid) {
      var q = G.sites[id], p = NC.KIND_OF[bid]; if (!p || !q || q.bld[bid]) return false;
      return buildKind(id, p);
    }
    /* the seven powers, in the words and at the price of the building that gives them */
    function bldName(bid) { return kindName(NC.KIND_OF[bid]); }
    function bldCost(id, bid) { return costOf(BY_PART[NC.KIND_OF[bid]].cost, 'building'); }
    /* A PLACE OF WORSHIP IS NEVER A MONUMENT TO BUILD in the campaign, and Harmandir Sahib and
       the Taj never are (master F, ch 5 and ch 8 reviewer flags): the button is not there at
       all — a lamp that is woken and told, never a power-up. Free play is the reviewer's call. */
    function monAllowed(id) {
      if (!G || !G.camp) return true;
      if (!sysOn('monuments')) return false;
      var ch = campCh();
      return (CAMP.noMonument || []).concat((ch && ch.noMonument) || []).indexOf(id) < 0;
    }
    function beginMon(id) {
      var qm = G.sites[id], sm = byId[id];
      if (!qm || !sm || qm.mon || qm.monB || qm.lv < 3 || !monAllowed(id)) return false;
      if (worksRunning() >= worksCap()) {
        say('The realm can raise ' + worksCap() + ' great work' + (worksCap() > 1 ? 's' : '') +
            ' at a time, and the masons are all out. Which city gets this age is the decision.', '');
        return false;
      }
      var mc = costOf(T.monCost[sm.era], 'monument');
      if (!canPay(mc)) return false;
      pay(mc);
      qm.monB = { at: G.rt, dur: monDur(id) };
      var hands = jobsOf(id).karigar;
      say('The foundation is laid at ' + nameOf(sm) + '. ' +
        (hands ? hands + ' maker' + (hands > 1 ? 's' : '') + ' on the work — put more hands here and it rises faster.'
               : 'No makers here yet — assign some and the work speeds up.'), 'warm');
      return true;
    }
    /* the panchayat: -1 is the five who sit together (free with the Panchayat), else a fix */
    function settleQuarrel(di) {
      if (!G.disp) return false;
      if (di >= 0) { var fx = costOf(G.disp.fix[di].cost, 'peace'); if (!canPay(fx)) return false; pay(fx); }
      else if (!G.tech.panchayat) return false;
      var pa = nameOf(byId[G.disp.a]), pb = nameOf(byId[G.disp.b]);
      touch(G.disp.a); touch(G.disp.b);
      G.disp = null; G.lastd = G.t;
      G.res.katha += T.reward.peace * (polEff('peace') || 1); G.score += 40;
      G.peaceMade = (G.peaceMade || 0) + 1; deed('peace'); blip('peace');
      if (G.camp) G.camp.settled = (G.camp.settled || 0) + 1;
      say('The panchayat rises: ' + pa + ' and ' + pb + ' shake on it. Peace pays. +' + T.reward.peace + ' 📜', 'warm');
      return true;
    }
    /* the teacher's question: any seen city's (with the script), never a line this band skips */
    function quizStart(id) {
      var pool = [];
      SITES.forEach(function (x) {
        if (!G.sites[x.id].seen || !x.ask) return;
        if (!G.tech.script && x.id !== id) return;
        for (var qi2 = 0; qi2 < askList(x).length; qi2++) if (!withheld(x.id + '.q.' + qi2)) pool.push({ id: x.id, qi: qi2 });
      });
      if (!pool.length) return false;
      var pick2 = pool[(G.quizN + G.t) % pool.length];
      quiz = { at: id, of: pick2.id, qi: pick2.qi }; riddleWrong = false; riddleMiss = null; G.quizN++;
      return true;
    }
    /* a chapter is fifteen minutes, so its teacher rests three turns and its festival eight —
       free play keeps its own long rests */
    function quizCdNow() { return G && G.camp ? 3 : T.quizCd; }
    function utsavCdNow() { return G && G.camp ? 8 : T.utsavCd; }

    /* ---- the start screen: Campaign · Short · Long, with honest minutes ---- */
    function startScreen(resume) {
      var nx = nextChapter(), rec = lampsRec();
      var short = BAND === '4-7', n = Object.keys(rec.lit).length, ar = '<span class="ar">' + ic('next', 26) + '</span>';
      var snd = !(W.IND_SFX_MUTED && W.IND_SFX_MUTED()), si = W.IND_STAGE && W.IND_STAGE.icon;
      /* the picture is the place the big button goes to */
      var goes = resume && resume.camp ? (chapter(resume.camp.ch) || {}).anchor : resume ? (SITES.filter(function (x) { return x.era === (resume.era || 0); })[0] || {}).id : nx && nx.anchor;
      var camp = '<button class="sab-btn' + (resume ? '' : ' go') + ' sab-modebtn" data-sab-act="mode" data-m="camp" data-n="' + (nx ? nx.n : 1) + '">' +
          '<b>Mithu’s Lamps</b><span>' + (nx ? 'Chapter ' + nx.n + ', ' + esc(nx.title) + ' · ' : '') + 'about 15–20 minutes a chapter</span>' + ar + '</button>';
      var cont = resume ? '<button class="sab-btn go sab-modebtn" data-sab-act="mode" data-m="resume"><b>Carry on</b><span>' +
          esc(resume.camp ? 'Mithu’s Lamps · chapter ' + resume.camp.ch
            : (resume.mode === 'short' ? 'Three ages' : 'All thirteen ages') + ' · ' + ERAS[resume.era || 0].name) +
          ' · year ' + ((resume.t || 0) + 1) + '</span>' + ar + '</button>' : '';
      showOverlay('<div class="sab-otop">' +
          '<button class="sab-ib" data-act="go" data-v="play" aria-label="Leave Sabhyata for Play">' + ic('close', 22) + '</button>' +
          '<button class="sab-ib gx-snd" data-bz-act="sound" aria-label="' + (snd ? 'Turn sound off' : 'Turn sound on') + '">' + (si ? si[snd ? 'on' : 'off'] : ic(snd ? 'sound' : 'mute', 22)) + '</button></div>' +
        '<div class="sab-opic"><img class="pic" src="' + (artOf(goes) || artOf(FIRST) || '') + '" alt=""><img class="mithu" src="art/mithu.webp" alt=""></div>' +
        '<div class="sab-ot"><h1>The long game</h1>' +
        '<p class="one">India sleeps under a grey mist that makes the land forget. Wake it, lamp by lamp. Nothing is ever conquered here — only reached.</p>' +
        '<div class="sab-modes">' + cont + camp + '</div>' +
        '<div class="sab-lampline">' + lampRow(0) + '<b>' + n + ' of ' + (CAMP.chapters || []).length + ' lamps lit</b></div>' +
        '<div class="sab-modes2' + (short ? ' one' : '') + '">' +
          '<button class="sab-btn sab-modebtn q" data-sab-act="mode" data-m="short"><b>Three ages</b><span>About an hour</span></button>' +
          (short ? '' : '<button class="sab-btn sab-modebtn q" data-sab-act="mode" data-m="long"><b>All thirteen ages</b><span>Many hours</span></button>') +
        '</div>' +
        '<p class="tiny sab-bandline">Set for ' + esc(BAND_NAME[BAND]) + (BAND === '11-12' ? '. Everything is on.' :
          BAND === '8-10' ? '. Buildings, quests and ideas are on; the rest waits.' : '. Exploring, roads and waking; the world waits for you.') + '</p></div>', 'open');
    }
    /* ==================================================================
       THE CITY — the short game's city, on fixed plots, and it grows
       ==================================================================
       "The cities should look like the short game cities with fixed areas for buildings… cities can
       expand… currently it looks like playing two different games" (owner, 25 Dec 2026). So there is
       one kind of city in Sabhyata. The same painter draws it (nagar-town.js), the same nine
       buildings stand in it, in the form of the age they were built in, and the rules of its ground
       are in one file with no page in it (nagar-cities.js): seven plots by seven, the middle one kept
       for the great work, three by three open at the start, one row and one column more at each
       growth, on the side the child chooses. The painted cities and the free board are gone. */
    var NC = W.IND_NAGAR_CITIES, BY_PART = NC.BY, NK = W.IND_NAGAR, NPATH = 'art/nagar/', KEYS4 = ['anna', 'kala', 'katha', 'watch'];
    var KINDS9 = ['home', 'field', 'tank', 'store', 'kiln', 'beads', 'market', 'tree', 'gate'];
    var SHORT9 = { home: 'Home', field: 'Field', tank: 'Water', store: 'Store', kiln: 'Yard', beads: 'Workshop', market: 'Market', tree: 'School', gate: 'Great work' };
    function ageNow() { return Math.max(1, Math.min(13, G.era + 1)); }
    /* a kind's own name in an age: a tank is a reservoir, then a stepwell, then a dam and its canal */
    function kindName(p, age) { return NK.AGES[age || ageNow()].f[p][0]; }
    function withAn(n) { return /^the /i.test(n) ? n.charAt(0).toLowerCase() + n.slice(1) : /s$/.test(n) && !/ss$/.test(n) ? n.toLowerCase() : (/^[aeiou]/i.test(n) ? 'an ' : 'a ') + n.toLowerCase(); }
    /* the short game's own small pictures, for the same things */
    function nic(k) {
      var f = k === 'anna' ? 'i-grain' : k === 'kala' ? 'i-' + NK.AGES[ageNow()].B[1] : k === 'katha' ? 'i-story' : k === 'pop' ? 'i-family' : k === 'water' ? 'i-water' : 's-shield';
      return '<img src="' + NPATH + f + '.webp" alt="">';
    }
    var WORD9 = { anna: 'grain', kala: 'craft', katha: 'stories', watch: 'on watch', pop: 'people' };

    /* what this city has built. A city that has just woken is given the homes and the field it
       already had; a save from before the fixed plots is carried across, whole (NC.carry) */
    function kitOf(id) {
      var q = G.sites[id];
      if (!q.kit) q.kit = [];
      if (q.v !== 1 && !q.zzz) settle(id, q);
      return q;
    }
    function settle(id, q) {
      var had = q.kit.length || Object.keys(q.bld || {}).some(function (b) { return q.bld[b]; });
      /* its streets are as old as the city is: changing them is the child's to do */
      var age = Math.min(ageNow(), byId[id].era + (q.her ? 2 : 1)), back = null, n;
      if (had) back = NC.carry(id, q, age);
      else { NC.wake(id, q, age, !sysOn('buildings')); for (n = 1; n < q.lv; n++) townFillsIn(id); }
      if (back) ['anna', 'kala', 'katha'].forEach(function (k) { G.res[k] += back[k]; });
      syncBld(id);
    }
    function settleAll() { SITES.forEach(function (x) { var q = G.sites[x.id]; if (q && !q.zzz) { kitOf(x.id); syncBld(x.id); } }); }
    /* THE SEVEN POWERS ARE READ OFF WHAT STANDS (a stepwell, a granary, a gurukul…): one record of
       a city, so what a child sees and what the rules count can never disagree */
    function syncBld(id) { var q = G.sites[id]; if (q && q.v === 1) q.bld = NC.powers(q, G.era); }
    /* the pieces on open ground; what a hard season cut off waits outside, and comes back with the ground */
    function liveKit(id) { var q = kitOf(id), r = NC.open(q); return q.kit.filter(function (b) { return NC.inside(r, b.x, b.y); }); }
    function builtCount(id, p) { return liveKit(id).filter(function (b) { return b.p === p; }).length; }
    function plotAt(id, x, y) { return kitOf(id).kit.filter(function (b) { return b.x === x && b.y === y; })[0] || null; }
    function older(b) { return !!b && b.f < ageNow(); }
    /* this age's form of a kind, already learned in this city: the others will copy it */
    function learned(id, p) { return liveKit(id).some(function (b) { return b.p === p && !older(b); }); }

    /* Does this city have the thing that houses this kind of person? A role already on the payroll
       always counts as open — the gate decides what may be ADDED, never what is taken away. */
    function roleOf(jid) { return NC.JOBS.filter(function (r) { return r.j === jid; })[0] || null; }
    function jobOpen(id, jid) {
      var role = roleOf(jid), q = G.sites[id];
      if (!role) return false;
      /* a chapter that opens the watch before the walls: "a watch, not an army" (ch 2) */
      if (G.camp && !sysOn('buildings') && ((campCh() || {}).jobs || []).indexOf(jid) >= 0) return true;
      if (!role.need || (q.jobs && q.jobs[jid] > 0)) return true;
      return role.need.some(function (p) { return builtCount(id, p) >= (role.n || 1); });
    }
    /* what a city is still missing before it can put this kind of person to work */
    function jobNeed(id, jid) {
      var role = roleOf(jid); if (!role || !role.need) return '';
      return 'needs ' + (role.n > 1 ? role.n + ' × ' + kindName(role.need[0]).toLowerCase() : withAn(kindName(role.need[0])));
    }

    /* A PRICE. Changing an old building to this age's form costs half; moving one, a third */
    function part(c, n) { var o = {}; Object.keys(c).forEach(function (k) { var v = Math.ceil(c[k] / n); if (v) o[k] = v; }); return o; }
    function priceOf(id, p, x, y) { var b = x == null ? null : plotAt(id, x, y); return costOf(part(BY_PART[p].cost, b && b.p === p && older(b) ? 2 : 1), 'building'); }
    function moveFee(p) { return part(BY_PART[p].cost, 3); }
    /* Can this stand on this plot? The child is told whichever reason applies, never a dead tap. */
    function canPlace(id, it, x, y, free) {
      if (NC.great(x, y)) return 'the middle is kept for the great work';
      if (!NC.inside(NC.open(kitOf(id)), x, y)) return 'the city has not grown that far yet';
      var b = plotAt(id, x, y);
      if (b && (b.p !== it.p || !older(b))) return 'something stands there already';
      if (!free && !canPay(priceOf(id, it.p, x, y))) return shortOf(priceOf(id, it.p, x, y));
      return null;
    }

    /* ==================================================================
       THE RIVERS DO SOMETHING NOW
       ==================================================================
       data-sabhyata.js drew every great river of India from its real course and then
       said, in its own comment, "Terrain only — nothing interactive, nothing
       gamified." That was the boundary rule being applied one step too far. What
       CLAUDE.md forbids is a BORDER that draws, pulses, moves or gets conquered; a
       river that waters the town beside it is not a border, it is the reason the town
       is there. Every janapada on the map is on a river because that is where you
       could grow enough to have a city at all, and a game about Indian civilization
       in which the Ganga is wallpaper has thrown away its best teacher.

       So: a site within RIVER_NEAR map-units of a real course is riverine. It earns
       one more anna, and a drought cannot close its throat (see akal). Nothing is
       coloured, nothing is claimed, and the geometry is the same neutral wash it
       always was. */
    var RIVER_NEAR = 26;          /* map units — the map is ~1000 across */
    var riverCache = {};
    /* distance from a point to a segment, which is the only honest way to ask
       "is this town ON the river" of a polyline traced from a real course */
    function segDist(px, py, ax, ay, bx, by) {
      var dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
      var t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
      var cx = ax + t * dx, cy = ay + t * dy;
      return Math.sqrt((px - cx) * (px - cx) + (py - cy) * (py - cy));
    }
    function onRiver(id) {
      if (riverCache[id] != null) return riverCache[id];
      var s2 = byId[id];
      if (!s2) return (riverCache[id] = null);
      var best = Infinity, which = null;
      (DATA.rivers || []).forEach(function (r) {
        for (var i = 0; i < r.p.length - 1; i++) {
          var d = segDist(s2.x, s2.y, r.p[i][0], r.p[i][1], r.p[i + 1][0], r.p[i + 1][1]);
          if (d < best) { best = d; which = r.n; }
        }
      });
      return (riverCache[id] = (best <= RIVER_NEAR ? which : null));
    }
    /* what the river is worth to this city, in anna. Zero is an answer. */
    function riverAnna(id) { return onRiver(id) ? 1 : 0; }

    /* ---- where it stands decides what more it gives (NC.ADJ): the short game's lesson, kept ---- */
    var NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];   /* a street apart, never a corner */
    function groupOf(b) { var it = BY_PART[b.p]; return it ? it.g : null; }
    function adjFor(id, b, kit) {
      var out = { pay: { anna: 0, kala: 0, katha: 0, watch: 0 }, why: [] }, g = groupOf(b);
      NC.ADJ.forEach(function (r) {
        if (r.g !== g) return;
        var n = 0, w = [];
        if (r.ter) n = NC.terrain(id, b.x, b.y) === r.ter ? 1 : 0;
        else NB.forEach(function (d) {
          var x = b.x + d[0], y = b.y + d[1];
          if (r.of === 'great') { if (NC.great(x, y) && G.sites[id].mon) n++; return; }
          kit.forEach(function (o) { if (o.x === x && o.y === y && groupOf(o) === r.of) { n++; w.push(o); } });
        });
        n = Math.min(n, r.cap || 1); if (!n) return;
        Object.keys(r.pay).forEach(function (k) { out.pay[k] += r.pay[k] * n; });
        out.why.push({ n: n, pay: r.pay, why: r.why, 'with': w.slice(0, n) });
      });
      return out;
    }
    function adjSum(id, kit) {
      var t = { anna: 0, kala: 0, katha: 0, watch: 0 };
      kit.forEach(function (b) { var a = adjFor(id, b, kit).pay; KEYS4.forEach(function (k) { t[k] += a[k]; }); });
      return t;
    }
    function adjTotal(id) { return adjSum(id, liveKit(id)); }
    /* one building's own work. Built or changed in a newer way than the city was founded with, it gives one more */
    function pieceGives(id, b) {
      var it = BY_PART[b.p], g = { anna: 0, kala: 0, katha: 0, watch: it.watch || 0, pop: it.pop && !b.own ? it.pop : 0 }, main = it.pop ? 'pop' : 'anna';
      ['anna', 'kala', 'katha'].forEach(function (k) { if (it.give[k]) { g[k] = it.give[k]; main = k; } });
      if (b.f > byId[id].era + 1) g[main] += 1;
      return g;
    }
    /* WHAT THIS PLOT WOULD BE WORTH, by the same sum that pays: the thing itself, and what it does for its neighbours */
    function adjPreview(id, p, x, y, from) {
      var kit = liveKit(id).filter(function (b) { return !(b.x === x && b.y === y) && !(from && b.x === from[0] && b.y === from[1]); });
      var b = { p: p, x: x, y: y, f: ageNow() }, a0 = adjSum(id, kit), a1 = adjSum(id, kit.concat([b])), base = pieceGives(id, b), bonus = {}, why = adjFor(id, b, kit).why;
      KEYS4.forEach(function (k) { bonus[k] = a1[k] - a0[k]; });
      kit.forEach(function (o) {
        if (Math.abs(o.x - x) + Math.abs(o.y - y) !== 1) return;
        var had = adjFor(id, o, kit).why.map(function (w) { return w.why; });
        adjFor(id, o, kit.concat([b])).why.forEach(function (w) { if (had.indexOf(w.why) < 0 && !why.some(function (v) { return v.why === w.why; })) why.push(w); });
      });
      return { base: base, bonus: bonus, why: why };
    }
    function kitSum(id, k) { var kit = liveKit(id), n = 0; kit.forEach(function (b) { n += pieceGives(id, b)[k]; }); return n; }
    function kitYield(id) {
      var a = adjTotal(id), out = {};
      ['anna', 'kala', 'katha'].forEach(function (k) { out[k] = kitSum(id, k) + a[k]; });
      return out;
    }
    function kitPop(id) { return kitSum(id, 'pop'); }
    function kitWatch(id) { return kitSum(id, 'watch') + adjTotal(id).watch; }
    /* THE BEST PLOT for a thing: the most it would earn there, then the nearest the middle. An old
       building of the same kind counts as a plot when there is no room left */
    function bestFor(id, p) {
      var q = kitOf(id), best = null, bs = -1e9;
      NC.plots(q).forEach(function (c) {
        if (canPlace(id, BY_PART[p], c[0], c[1], true)) return;
        var pv = adjPreview(id, p, c[0], c[1]), v = 0; KEYS4.forEach(function (k) { v += pv.bonus[k]; });
        var s = v * 100 - Math.abs(c[0] - NC.C) - Math.abs(c[1] - NC.C) - (plotAt(id, c[0], c[1]) ? 5000 : 0) - NC.view(p, c[0], c[1]);
        if (s > bs) { bs = s; best = c; }
      });
      return best;
    }
    function freePlots(id) { var q = kitOf(id); return NC.plots(q).filter(function (c) { return !plotAt(id, c[0], c[1]); }); }

    /* the piece the child is holding, and where it would land. `from` = a building being moved */
    var hold = null, curs = null, justBuilt = null, justOpen = null;
    var lastTap = { id: null, t: 0 };   /* for the double tap, counted by us */

    /* PROSPERITY: what has been built fills the meter, and a full meter makes the next growth
       free — building is how a city earns its size, not only grain */
    var PROS = [0, 6, 12, 19, 28, 40];
    function prosperity(id) { return G.sites[id] ? liveKit(id).length : 0; }
    function prosNeed(id) { var q = G.sites[id]; return PROS[Math.min(q.lv, PROS.length - 1)]; }
    function prosFull(id) { var q = G.sites[id]; return q.lv < T.maxLevel && prosperity(id) >= prosNeed(id); }
    function growCostOf(id) {
      var q = G.sites[id];
      return prosFull(id) ? { anna: 0 } : costOf({ anna: T.growCost[q.lv] }, 'grow');
    }
    /* what a price still needs, said as the shortfall: "needs 12 more 🛠️" */
    function shortOf(c) {
      var out = [];
      Object.keys(c || {}).forEach(function (k) {
        var miss = Math.ceil(c[k] - Math.floor(G.res[k] || 0));
        if (miss > 0) out.push(miss + ' more ' + (ICON[k] || k));
      });
      return out.length ? 'needs ' + out.join(' + ') : '';
    }
    /* THE CITY FILLS IN AS IT GROWS: two more people come with every level, and here is their home,
       on the new ground */
    function townFillsIn(id) {
      var q = kitOf(id), r = NC.open(q), was = NC.open({ lv: q.lv - 1, grown: q.grown }), free = freePlots(id);
      var c = free.filter(function (p) { return !NC.inside(was, p[0], p[1]); })[0] || free[0]; void r;
      if (!c) return 0;
      q.kit.push({ p: 'home', x: c[0], y: c[1], f: ageNow(), own: 1 }); justBuilt = [c[0], c[1]];
      return 1;
    }
    /* which ways a city can still go, as it looks on the screen */
    function waysOf(id) { var r = NC.open(G.sites[id]); return NC.DIRS.filter(function (d) { return (d.x < 0 ? r[0] > 0 : r[2] < NC.N - 1) && (d.y < 0 ? r[1] > 0 : r[3] < NC.N - 1); }); }
    /* the ground opens the way the child points. A growth paid for and not yet pointed waits (q.ask) */
    function growTo(id, d) {
      var q = kitOf(id), was = NC.open(q), way = NC.DIRS.filter(function (x) { return x.id === d; })[0]; if (!q.ask || !way) return;
      q.ask = 0; q.grown = (q.grown || []).slice(0, q.lv - 2); while (q.grown.length < q.lv - 2) q.grown.push(NC.FILL[q.grown.length]); q.grown.push(d);
      justOpen = NC.plots(q).filter(function (c) { return !NC.inside(was, c[0], c[1]); });
      var up = townFillsIn(id); syncBld(id); touch(id); blip('grow');
      say(nameOf(byId[id]) + ' has ' + justOpen.length + ' new plots' + (up ? ', and the first new home is up' : '') + '.' + (NC.open(q)[3] === NC.N - 1 && was[3] < NC.N - 1 ? ' It has reached the ' + (NC.land(id) === 'coast' ? 'sea' : 'water') + '.' : ''), 'warm');
    }
    /* THE NEIGHBOURS COPY: change one by hand, and when the year turns the others of its kind follow.
       Where a child has no buildings to choose (ages 4 to 7) the town keeps up with its age by itself */
    function copyKinds(id) {
      var q = kitOf(id), age = ageNow(), done = [], was = 0;
      Object.keys(BY_PART).forEach(function (p) {
        if (sysOn('buildings') && !learned(id, p)) return;
        liveKit(id).forEach(function (b) { if (b.p === p && b.f < age) { was = b.f; b.f = age; done.push([b.x, b.y]); } });
      });
      if (done.length) q.copied = { at: G.t, c: done, was: was };
      return done.length;
    }

    /* ==================================================================
       VILLAGES — the realm grows by roads and towns, never by borders
       ==================================================================
       A grown city may found a village on open land within a day's walk: a small lamp on
       the map, joined to its mother town by a road, adding a little grain and craft every
       year. One village a level past the first. Nothing is claimed, nothing is drawn round
       anything — a dot and a road, which is all a village ever was on a map. */
    var VILLAGE_COST = { anna: 30, kala: 20 };
    function villagesOf(id) { return (G.villages || []).filter(function (v) { return v.from === id; }); }
    function villageRoom(id) { var q = G.sites[id]; return Math.max(0, (q.lv || 1) - 1) - villagesOf(id).length; }
    function landAt(x, y) {
      var paths = D.querySelectorAll('#sab-terrg path');
      if (!paths.length) return true;
      var svg = D.querySelector('#sab-stage svg'), pt = svg && svg.createSVGPoint ? svg.createSVGPoint() : null;
      if (!pt) return true;
      pt.x = x; pt.y = y;
      for (var i = 0; i < paths.length; i++) { try { if (paths[i].isPointInFill(pt)) return true; } catch (e) { return true; } }
      return false;
    }
    function villageSpot(id) {
      var s = byId[id], taken = SITES.map(function (x) { return [x.x, x.y]; })
        .concat((G.villages || []).map(function (v) { return [v.x, v.y]; }));
      var out = null;
      [52, 66, 80].some(function (r) {
        for (var a = 0; a < 12; a++) {
          var ang = (a * 30 + villagesOf(id).length * 47) * Math.PI / 180;
          var x = s.x + Math.cos(ang) * r, y = s.y + Math.sin(ang) * r;
          if (!landAt(x, y)) continue;
          if (taken.some(function (t) { return Math.hypot(t[0] - x, t[1] - y) < 34; })) continue;
          out = { x: Math.round(x), y: Math.round(y) }; return true;
        }
        return false;
      });
      return out;
    }
    function foundVillage(id) {
      var q = G.sites[id];
      if (!q || q.zzz || isHer(id) || !sysOn('buildings')) return 'not here';
      if (villageRoom(id) <= 0) return q.lv < 2 ? 'a city must grow to level 2 first' : 'grow the city again for another village';
      var c = costOf(VILLAGE_COST, 'building');
      if (!canPay(c)) return shortOf(c);
      var spot = villageSpot(id); if (!spot) return 'there is no open land near enough';
      pay(c);
      if (!G.villages) G.villages = [];
      G.villages.push({ id: 'v' + (G.villages.length + 1), from: id, x: spot.x, y: spot.y, t: G.t });
      touch(id); G.score += 15;
      fxAt(spot.x, spot.y, 'utsav');
      say('A village grows up near ' + nameOf(byId[id]) + ', joined to it by a road — a little more grain and craft every year.', 'warm');
      paintVillages(); paintAll();
      return null;
    }
    function paintVillages() {
      var g = D.getElementById('sab-villages'); if (!g) return;
      var sp = spOf('city1'), k = pxUnit();
      patch(g, (G.villages || []).map(function (v, vi) {
        var s = byId[v.from]; if (!s || !onMap(s)) return '';
        var mx = (s.x + v.x) / 2, my = (s.y + v.y) / 2 - 8;
        return '<path class="sab-bed" data-key="vb' + vi + '" d="M' + s.x + ' ' + s.y + ' Q' + mx + ' ' + my + ' ' + v.x + ' ' + v.y + '"/>' +
          '<path class="sab-route sab-vroad" data-key="vr' + vi + '" d="M' + s.x + ' ' + s.y + ' Q' + mx + ' ' + my + ' ' + v.x + ' ' + v.y + '"/>' +
          '<g class="sab-vill" data-key="v' + vi + '" role="img" aria-label="a village of ' + esc(nameOf(s)) + '" transform="translate(' + v.x + ' ' + v.y + ') scale(' + k.toFixed(3) + ')">' +
          (sp ? '<image href="' + sp + '" x="-18" y="-26" width="36" height="30"/>' : '<circle r="6" fill="#FFC233"/>') + '</g>';
      }).join(''));
    }

    /* ==================================================================
       THE AGE'S GOAL AND ITS CLOCK (owner, 9 Oct 2026)
       ==================================================================
       Each age names one pressure in the data's own sourced words — the long drying that
       archaeologists read at Dholavira, the flood layer at Hastinapura, the rains failing, the
       sea turning — a deadline, and what a realm needs to be ready for it. Meet it and the age
       turns; miss it and the unready cities shrink a level and the stores thin, while the
       ready ones hold. Never game over: the goal is offered again. Nobody is the enemy. */
    function ageGoalDef(era) {
      var list = DATA.ageGoals || [];
      var g = null; list.forEach(function (x) { if (x.era === era) g = x; });
      return g;
    }
    function goalInit(fresh2) {
      if (G.camp) { G.goal = null; return; }
      var d = ageGoalDef(G.era);
      if (!d) { G.goal = null; return; }
      if (!fresh2 && G.goal && G.goal.era === G.era) return;
      G.goal = { era: G.era, start: G.t, due: G.t + d.turns, met: false, missed: 0 };
    }
    function goalNeed(d) {
      var n = {};
      Object.keys(d.need || {}).forEach(function (k) {
        if ((k === 'water' || k === 'guard') && !sysOn('buildings')) return;   /* 4–7: roads and grain only */
        n[k] = d.need[k];
        /* with no granaries to build, never ask for more than the stores can hold */
        if (k === 'grain' && !sysOn('buildings')) n[k] = Math.min(n[k], storeCap() - 20);
      });
      return n;
    }
    function waterOf(id) { return builtCount(id, 'tank'); }
    function goalHave() {
      var living = SITES.filter(function (x) { return inEra(x) && awake(x.id) && !isHer(x.id); });
      /* the largest group of living cities one road network joins */
      var bestNet = 0, seen = {};
      living.forEach(function (x) {
        if (seen[x.id]) return;
        var stack = [x.id], n = 0; seen[x.id] = 1;
        while (stack.length) {
          var a = stack.pop(); n++;
          G.routes.forEach(function (r) {
            var b = r[0] === a ? r[1] : r[1] === a ? r[0] : null;
            if (b && !seen[b] && awake(b) && !isHer(b)) { seen[b] = 1; stack.push(b); }
          });
        }
        bestNet = Math.max(bestNet, n);
      });
      var water = 0, guard = 0;
      living.forEach(function (x) { water += waterOf(x.id); guard += defenceOf(x.id).own + defenceOf(x.id).wall; });
      return { joined: bestNet, water: water, guard: guard, grain: Math.floor(G.res.anna) };
    }
    function goalMet() {
      if (!G.goal) return false;
      var d = ageGoalDef(G.goal.era); if (!d) return false;
      var need = goalNeed(d), have = goalHave();
      return Object.keys(need).every(function (k) { return have[k] >= need[k]; });
    }
    function goalLine(d) {
      var need = goalNeed(d), have = goalHave(), NM = { joined: 'cities joined', water: 'wells or tanks', guard: 'on watch', grain: '🌾 stored' };
      var left = Object.keys(need).filter(function (k) { return have[k] < need[k]; });
      if (!left.length) return '<span class="sab-gchip ok">✓ ready for it</span>';
      return left.map(function (k) {      /* what is done is done: only what is still wanted takes a chip */
        return '<span class="sab-gchip pad">' +
          Math.min(have[k], need[k]) + '/' + need[k] + ' ' + NM[k] + '</span>';
      }).join('');
    }
    function pressureText(d) {
      if (d.ref) { var r = refLine(d.ref); return r ? { t: r.t, src: r.src } : null; }
      var rd = null; (DATA.raids || []).forEach(function (x) { if (x.id === d.raid) rd = x; });
      return rd ? { t: rd.warn + '. ' + rd.what + '.', src: '' } : null;
    }
    /* called at the end of every turn */
    function goalTick() {
      if (!G.goal || G.camp || G.won) return;
      var d = ageGoalDef(G.goal.era); if (!d || G.goal.era !== G.era) { goalInit(true); return; }
      if (!G.goal.met && goalMet()) {
        G.goal.met = true; G.res.katha += 40; G.score += 60;
        tnote('the age’s goal is met');
        showOverlay(mascot('mithu', 'happy', 80) + '<div class="mono">The age’s goal · met</div>' +
          '<h3>' + esc(d.title) + ' — the realm is ready</h3>' +
          '<p>Your cities are joined and stocked before the trouble came. +40 📜 — and the age can turn now: ' +
          'press <b>Turn the age</b> when you are ready.</p>' +
          '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Shabash!</button></div>');
        return;
      }
      if (!G.goal.met && G.t >= G.goal.due) {
        /* THE CONSEQUENCE: strong, felt, and never the end */
        var held = [], shrank = [];
        SITES.forEach(function (x) {
          if (!inEra(x) || !awake(x.id) || isHer(x.id)) return;
          var q = G.sites[x.id];
          var ready = q.mon || G.capital === x.id || (connected(x.id) && (waterOf(x.id) > 0 || defenceOf(x.id).total > 0 || !sysOn('buildings')));
          if (ready) { held.push(nameOf(x)); return; }
          if (sysOn('grow') && q.lv > 1) { kitOf(x.id); q.lv--; q.ask = 0; syncBld(x.id); shrank.push(nameOf(x)); }
          else shrank.push(nameOf(x));
        });
        var lostA = Math.floor(G.res.anna * 0.4), lostK = Math.floor(G.res.kala * 0.2);
        G.res.anna -= lostA; G.res.kala -= lostK;
        G.goal.missed++; G.goal.due = G.t + Math.max(30, Math.round(d.turns * 0.7));
        tnote(d.title.toLowerCase() + ' came');
        var pt = pressureText(d);
        showOverlay(mascot('vismriti', null, 80) + '<div class="mono">' + esc(d.title) + '</div>' +
          '<h3>' + esc(d.title) + ' came before the realm was ready</h3>' +
          (pt ? '<div class="sab-cfactbox"><p>' + esc(pt.t) + '</p>' + (pt.src ? '<p class="sab-csrc">' + esc(pt.src) + '</p>' : '') + '</div>' : '') +
          '<p>' + (held.length ? '<b>' + esc(held.join(', ')) + '</b> ' + (held.length === 1 ? 'was' : 'were') + ' ready and held. ' : '') +
          (shrank.length ? '<b>' + esc(shrank.join(', ')) + '</b> ' + (sysOn('grow') ? 'grew smaller' : 'had a hard season') + '. ' : '') +
          'The stores lost ' + lostA + ' 🌾 and ' + lostK + ' 🛠️.</p>' +
          '<p><b>Nothing is lost for good.</b> The goal is offered again: ' + (G.goal.due - G.t) + ' years.</p>' +
          '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Try again</button></div>');
      }
    }
    /* the goal for the strip: what it is, how long is left, and each part */
    function goalStripExtra() {
      /* THE FOUR ROADS TO AN ENDING, checked live — chapter 13's one new system */
      if (G.camp) {
        if (!sysOn('endings')) return '';
        var won = victoriesWon();
        return VICS.map(function (v) {
          return '<span class="sab-gchip' + (won.indexOf(v.id) >= 0 ? ' ok' : '') + '" title="' + esc(v.what) + '">' +
            (won.indexOf(v.id) >= 0 ? '✓ ' : '○ ') + esc(v.name) + '</span>';
        }).join('');
      }
      if (!G.goal) return '';
      var d = ageGoalDef(G.goal.era); if (!d) return '';
      if (G.goal.met) return '<span class="sab-gchip ok">✓ ' + esc(d.title) + ': ready — the age can turn</span>';
      var left = Math.max(0, G.goal.due - G.t);
      return '<span class="sab-gchip sab-gclock' + (left <= 10 ? ' near' : '') + '" title="' + esc(d.title) + '">⏳ ' + esc(d.title) + ' in <b>' + left + '</b> years</span>' +
        goalLine(d);
    }
    /* a scroll that serves the goal: the next part of it, at a city that can do it */
    function goalQuest(here) {
      if (!G.goal || G.goal.met || G.camp) return null;
      var d = ageGoalDef(G.goal.era); if (!d) return null;
      var need = goalNeed(d), have = goalHave();
      if (need.water && have.water < need.water && sysOn('buildings') && !waterOf(here.id)) return { kind: 'water', target: null };
      if (need.grain && have.grain < need.grain) return { kind: 'store', target: null, n: need.grain };
      return null;
    }

    /* ==================================================================
       THE CITY'S SCREEN — the short game's own page (nagar.js: `.ng`), with this game's words
       ==================================================================
       The town on one side; on the other what you have, four lamps, what just happened, nine
       buildings, and one dark button. Nothing scrolls, nothing covers the town. */
    /* THE CITY'S FOUR LAMPS: each is a rule of the game that is already true */
    function cityLamps(id) {
      var q = kitOf(id), s = byId[id], lm = [];
      if (sysOn('grow')) lm.push([q.lv >= 3, 'A big town, level 3', 'Level ' + q.lv + ' now']);
      lm.push([connected(id), 'On a road to another city', 'Build it from the map']);
      lm.push([waterOf(id) > 0, 'Water kept for a dry year', kindName('tank')]);
      if (sysOn('monuments') && monAllowed(id)) lm.push([!!q.mon, s.works[2].charAt(0).toUpperCase() + s.works[2].slice(1), q.monB ? 'Stage ' + monStage(id) + ' of ' + T.monStages : 'The great work']);
      else if (sysOn('jobs')) lm.push([defenceOf(id).total > 0, 'Somebody keeps watch', 'Put a person on the gate']);
      return lm;
    }
    function lampsList(id) {
      return cityLamps(id).map(function (g) { return '<li><i class="ng-l' + (g[0] ? ' on' : '') + '"></i><span>' + esc(g[1]) + (g[2] && !g[0] ? '<small>' + esc(g[2]) + '</small>' : '') + '</span></li>'; }).join('');
    }
    function resTile(k, n, cap, d, name, act) {
      return '<button class="ng-r" data-key="r' + k + '" data-sab-act="' + (act || 'resmean') + '" data-k="' + k + '" aria-label="' + name + ': ' + n + (cap ? ' of ' + cap : '') + (d ? ', ' + (d > 0 ? 'plus ' : 'minus ') + Math.abs(d) + ' next year' : '') + '">' + nic(k) +
        /* the lid on the stores is said when it is nearly reached: before that, what matters is what a year adds */
        '<b>' + n + (cap && (k !== 'anna' || n >= cap * .8) ? '<i>/' + cap + '</i>' : '') + (d && !(k === 'anna' && n >= cap * .8) ? '<em class="' + (d < 0 ? 'bad' : '') + '">' + (d > 0 ? '+' : '−') + Math.abs(d) + '</em>' : '<em></em>') + '</b><span>' + name + '</span></button>';
    }
    function threatTo(id) {
      if (!G.warn || G.warn.id !== id) return null;
      var wr = (DATA.raids || []).filter(function (r) { return r.id === G.warn.raid; })[0];
      return { r: wr, left: Math.max(0, G.warn.at - G.t), need: (wr ? wr.str : 5) + Math.floor(G.era / 3) + (keyCity(id) ? 2 : 0) };
    }
    function priceHTML(c) { return Object.keys(c).filter(function (k) { return c[k]; }).map(function (k, i, all) { return all.length > 2 ? '<span class="pr"><u>' + c[k] + '</u>' + nic(k) + '</span>' : '<u>' + c[k] + '</u>' + nic(k); }).join('') || 'Free'; }   /* a price in three parts keeps each number with its picture and may take two lines */
    function plain(c) { return Object.keys(c).filter(function (k) { return c[k]; }).map(function (k) { return c[k] + ' ' + WORD9[k]; }).join(', ') || 'free'; }
    /* the nine buildings, as the short game's shelf shows them */
    function shelfHTML(id) {
      var q = kitOf(id), age = ageNow(), s = byId[id], tip = G.tipKind;
      return '<div class="ng-shelf" data-key="shelf" role="group" aria-label="Build">' + KINDS9.map(function (p, i) {
        if (p === 'gate') {
          var ok = sysOn('monuments') && monAllowed(id), mc = costOf(T.monCost[s.era], 'monument'), ready = ok && !q.mon && !q.monB && q.lv >= 3;
          return '<button class="ng-p gate' + (ready && !canPay(mc) ? ' dear' : ready || q.mon || !ok ? '' : ' wait') + '" data-key="pgate" data-sab-act="great" aria-label="' + esc(s.works[2]) + ', the great work of ' + esc(nameOf(s)) + '">' +
            '<img class="pc" src="' + NPATH + 't/' + NC.mon(id) + '.webp" alt=""><b class="lg">' + esc(s.works[2].replace(/^the /i, '').replace(/^./, function (c) { return c.toUpperCase(); })) + '</b><b class="sh">Great work</b><em>' +
            (q.mon ? 'Raised' : q.monB ? 'Stage ' + monStage(id) + ' of ' + T.monStages : !ok ? 'Its story' : q.lv < 3 ? 'At level 3' : priceHTML(mc)) + '</em></button>';
        }
        var nw = !learned(id, p) && liveKit(id).some(function (b) { return b.p === p; }), c = costOf(part(BY_PART[p].cost, nw ? 2 : 1), 'building'), dear = !canPay(c);
        return '<button class="ng-p ' + p + (dear ? ' dear' : '') + (tip === p && !(hold && hold.p === p) ? ' tip' : '') + '" data-key="p' + p + '" data-sab-act="kitpick" data-p="' + p + '" aria-pressed="' + !!(hold && hold.p === p) + '" aria-keyshortcuts="' + (i + 1) + '"' +
          ' aria-label="' + esc(kindName(p)) + ', ' + plain(c) + (nw ? '. Change an old one to the new way' : '') + '">' + (nw ? '<i>New</i>' : '') +
          '<img class="pc" src="' + W.IND_NAGAR_TOWN.shelf(p, age) + '" alt=""><b class="lg">' + esc(kindName(p)) + '</b><b class="sh">' + SHORT9[p] + '</b><em>' + priceHTML(c) + '</em></button>';
      }).join('') + '</div>';
    }
    /* WHO WORKS WHERE. A person costs no coin: the scarce thing is a free pair of hands */
    var FACE9 = { kisan: 'p0', karigar: 'p5', kathakar: 'p2', rakshak: 'p3', dwarpal: 'p4', dhanurdhar: 'p1' };
    function crewOf(id) {
      if (!sysOn('jobs')) return [];
      var only = (G.camp && campCh() && campCh().jobs) || null, j = jobsOf(id);
      return JOB_IDS.filter(function (jid) { return !only || only.indexOf(jid) >= 0 || j[jid] > 0; });
    }
    function crewHTML(id) {
      var j = jobsOf(id), pop = popOf(id), spec = JOB_OF_KIND[byId[id].kind], busy = 0; JOB_IDS.forEach(function (k) { busy += j[k]; });
      return '<div class="ng-shelf ppl" data-key="crew" role="group" aria-label="People and their work">' + crewOf(id).map(function (jid) {
        var jd = DATA.jobs[jid], open2 = jobOpen(id, jid), up = open2 && (busy < pop || (j.kisan > 0 && jid !== 'kisan'));
        return '<div class="ng-p ng-job' + (open2 ? '' : ' shut') + '" data-key="st' + jid + '"><span class="who"><img src="' + (spOf(jid) || NPATH + FACE9[jid] + '.webp') + '" alt=""><b>' + (open2 ? j[jid] : '') + '</b></span><b class="nm">' + esc(jd.name) + (jid === spec ? ' ×2' : '') + '</b>' +
          (open2 ? '<span class="pmrow"><button class="pm" data-sab-act="job" data-j="' + jid + '" data-d="-1"' + (j[jid] ? '' : ' disabled') + ' aria-label="One fewer ' + esc(jd.name) + '. ' + esc(jd.what) + '">−</button>' +
            '<button class="pm" data-sab-act="job" data-j="' + jid + '" data-d="1"' + (up ? '' : ' disabled') + ' aria-label="One more ' + esc(jd.name) + '. ' + esc(jd.what) + '">+</button></span>'
            : '<em>' + esc(jobNeed(id, jid)) + '</em>') + '</div>';
      }).join('') + '</div>';
    }
    function growBtn(id) {
      var q = kitOf(id), x = byId[id];
      if (q.lv >= T.maxLevel || q.zzz || q.her || !sysOn('grow')) return '';
      var gc = growCostOf(id), free = prosFull(id), pr = prosperity(id), pn = prosNeed(id);
      return '<button class="ng-b sab-grow' + (canPay(gc) ? ' can' : '') + (free ? ' earned' : '') + '" data-key="grow" data-sab-act="grow"' + (canPay(gc) && !q.ask ? '' : ' aria-disabled="true"') +
        ' aria-label="Grow ' + esc(nameOf(x)) + ' to level ' + (q.lv + 1) + ': one more row of plots. ' + Math.min(pr, pn) + ' of ' + pn + ' built' + (free ? ', and it is free now' : '. Costs ' + esc(plain(gc)) + ', or build until the meter is full') + '">' +
        '<span>Grow</span><span class="sab-pros" aria-hidden="true"><i style="width:' + Math.min(100, Math.round(pr / pn * 100)) + '%"></i></span><small>' + (free ? 'Free now' : canPay(gc) ? priceHTML(gc) : Math.min(pr, pn) + ' of ' + pn + ' built') + '</small></button>';
    }
    var ARROW4 = { n: 'M12 20V5M5 12l7-7 7 7', s: 'M12 4v15M5 12l7 7 7-7', w: 'M20 12H5M12 5l-7 7 7 7', e: 'M4 12h15M12 5l7 7-7 7' };
    function cityHTML(id) {
      var s = byId[id], q = kitOf(id), pop = popOf(id), ad = advise(), dfn = defenceOf(id), th = threatTo(id), net = netOf(), king = inKingdomOf(id);
      var snd = !(W.IND_SFX_MUTED && W.IND_SFX_MUTED()), si = W.IND_STAGE && W.IND_STAGE.icon, people = G.kitTab === 'people' || !sysOn('buildings'), crew = crewOf(id).length, ways = q.ask ? waysOf(id) : [];
      var top = '<div class="ng-top" data-key="top"><button class="ng-ib sab-leave" data-sab-act="leave" aria-label="Leave ' + esc(nameOf(s)) + ' and go back to the map">' + ic('back', 24) + '</button>' +
        '<div class="ng-ttl sab-nameplate"><b>' + esc(nameOf(s)) + (G.capital === id ? ' ★' : '') + '</b><span>' + (q.zzz ? 'Asleep' : 'Level ' + q.lv + '<i> · year ' + (G.t + 1) + '</i>') + '</span></div>' + cityBell(id) + '<span class="ng-sp"></span>' +
        '<button class="ng-lb" data-key="lb" data-sab-act="citylamps" aria-label="' + cityLamps(id).filter(function (g) { return g[0]; }).length + ' of ' + cityLamps(id).length + ' lamps lit in this city. See them">' + cityLamps(id).map(function (g) { return '<i class="ng-l' + (g[0] ? ' on' : '') + '"></i>'; }).join('') + '</button>' +
        '<button class="ng-ib gx-snd" data-key="snd" data-bz-act="sound" aria-label="' + (snd ? 'Turn sound off' : 'Turn sound on') + '">' + (si ? si[snd ? 'on' : 'off'] : ic(snd ? 'sound' : 'mute', 22)) + '</button></div>';
      var alarm = th ? '<div class="ng-warn sab-alarm' + (dfn.total >= th.need ? ' ready' : '') + '" data-key="alarm" role="status"><b>' + esc(th.r ? th.r.warn : 'Something is coming') + '</b><span>In ' + th.left + (th.left === 1 ? ' year' : ' years') + ' · ' + dfn.total + ' of ' + th.need + ' on watch' + (dfn.help ? ', ' + dfn.help + ' from your neighbours' : '') + '</span></div>' : '';
      var fo = foe(), fr = fo && fo.id === id ? readyFor(fo) : null; if (fr && !th) alarm = '<button class="ng-warn sab-alarm sab-foebar" data-key="foe" data-sab-act="foe"><b>' + esc(foeName(fo) + ' ' + foeLeft(fo)) + '</b><span>' + (fr.list.length ? fr.list.filter(function (x) { return x[0]; }).length + ' of ' + fr.list.length + ' ready<i>. See what will help</i>' : 'See what is coming') + '</span></button>';
      var dirs = ways.map(function (d) { return '<button class="ng-dir" data-key="dir' + d.id + '" data-sab-act="growdir" data-d="' + d.id + '" data-c="' + id + '" aria-label="Grow ' + d.name + (d.y > 0 ? ', toward the water' : ', away from the water') + '"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + ARROW4[d.id] + '"/></svg></button>'; }).join('');
      var glint = (DATA.treasures || {})[id] && !G.tre[id] && !q.zzz ? '<button class="sab-trespot" data-key="tre" data-sab-act="khazana" aria-label="Something glints here. Look closer"><span class="glint">✦</span></button>' : '';
      var call = q.ask ? '' : '<button class="ng-call" data-key="call" data-sab-act="advise" aria-label="Mithu: ' + esc(words(ad.why)) + ' Press to do it"><img class="face" src="art/mithu.webp" alt=""><span>' + esc(ad.label) + '</span></button>';
      var res = resTile('anna', Math.floor(G.res.anna), storeCap(), aYear(net.anna), 'Grain') + resTile('kala', Math.floor(G.res.kala), 0, aYear(net.kala), 'Craft') + resTile('katha', Math.floor(G.res.katha), 0, aYear(net.katha), 'Stories') +
        resTile('pop', pop, 0, 0, 'People', 'people') + resTile('watch', dfn.total, th ? th.need : 0, 0, 'On watch', 'people') + resTile('water', waterOf(id), 0, 0, 'Water', 'citylamps');
      var saying = q.ask ? 'Which way should ' + nameOf(s) + ' grow? Press an arrow.' : feed || ad.why;
      return '<div class="ng sab-ng' + (q.zzz ? ' zzz' : '') + (hold ? ' holding' : '') + '" data-key="city-' + id + '" role="dialog" aria-label="' + esc(nameOf(s)) + (king ? ', in ' + esc(G.kingdoms[king].name) : '') + '"><div class="ng-in">' +
        '<div class="ng-pic" data-key="pic">' + top + alarm + '<div class="ng-pins" data-key="pins">' + dirs + glint + '</div>' + call + '</div>' +
        '<div class="ng-side" data-key="side"><div class="ng-res" data-key="res">' + res + '</div><ul class="ng-goals" data-key="goals">' + lampsList(id) + '</ul>' +
          '<div class="ng-sayr" data-key="sayr"><p class="ng-say" aria-live="polite">' + esc(saying) + '</p>' + (hold ? '<button class="ng-b" data-sab-act="kitdrop">Put away</button>' : canUndo() ? '<button class="ng-b" data-sab-act="undo">Undo</button>' : '<span></span>') + '</div>' +
          (q.zzz ? '<div class="ng-shelf" data-key="none"></div>' : people && crew ? crewHTML(id) : sysOn('buildings') ? shelfHTML(id) : '<div class="ng-ops sab-here" data-key="here">' + callRows(id) + '</div>') +
          '<div class="ng-act' + (!sysOn('buildings') || !crew ? (sysOn('grow') && q.lv < T.maxLevel ? ' n2' : ' n1') : q.lv >= T.maxLevel || !sysOn('grow') ? ' n2' : '') + '" data-key="act">' + (crew && sysOn('buildings') ? '<button class="ng-b sab-ppl" data-key="ppl" data-sab-act="people" aria-pressed="' + people + '"><span>' + (people ? 'Build' : 'People') + '</span></button>' : '') + growBtn(id) +
            '<button class="ng-go sab-agla" data-key="go" data-sab-act="turn"' + (G.won || overlay ? ' disabled' : '') + ' aria-label="Next year: spend a year, without leaving this city">Next year<small>Stay in this city</small></button></div>' +
        '</div></div>' + kitCalls(id) + '</div>';
    }

    /* ---- the town itself: the short game's painter, given this city's ground ---- */
    var town = null, townAt = null, townCv = null, seasonT = [];
    /* what the painter asks of a set of rules (nagar-rules.js has the short game's) */
    var TOWN_RULES = {
      P: { home: {}, field: {}, tank: {}, store: {}, kiln: {}, beads: {}, market: {}, tree: {}, gate: {} },
      can: function (s, p, c) { return city && BY_PART[p] ? hold && hold.from ? (plotAt(city, c[0], c[1]) ? 'full' : canPlace(city, BY_PART[p], c[0], c[1], true)) : canPlace(city, BY_PART[p], c[0], c[1]) : 'no'; },
      worth: function (s, p, c) { if (!city || !BY_PART[p]) return []; var pv = adjPreview(city, p, c[0], c[1], hold && hold.from), n = 0; KEYS4.forEach(function (k) { n += pv.bonus[k]; }); return n > 0 ? [['+' + n]] : []; },
      at: function (s, c) { return s.b.filter(function (b) { return b.at[0] === c[0] && b.at[1] === c[1]; })[0] || null; },
      working: function (s) { return s.b; }, wcap: function () { return 1; }
    };
    /* what a held building would earn on a plot, in words, by the plot itself */
    function plotWords(p, c) {
      if (!city || !BY_PART[p]) return [];
      var why = canPlace(city, BY_PART[p], c[0], c[1], !!(hold && hold.from)), pv, out = [], sum = [];
      if (why) return [[words(why).replace(/^./, function (x) { return x.toUpperCase(); }), 1]];
      pv = adjPreview(city, p, c[0], c[1], hold && hold.from);
      KEYS4.forEach(function (k) { var n = pv.base[k] + pv.bonus[k]; if (n) sum.push('+' + n + ' ' + WORD9[k]); }); if (pv.base.pop) sum.unshift('+' + pv.base.pop + ' people');
      if (sum.length) out.push([sum.join(', ')]);
      pv.why.slice(0, 2).forEach(function (w) { out.push([w.why]); });
      return out;
    }
    function townState(id) {
      var q = kitOf(id), r = NC.open(q), age = ageNow(), m = NC.mon(id), b = q.kit.map(function (x) { return { p: x.p, at: [x.x, x.y], f: x.f, idle: !NC.inside(r, x.x, x.y) }; });
      var g = { p: 'gate', at: [NC.C, NC.C], f: age };
      /* THE GREAT WORK stands in the middle of its city: a plinth from the first day, then the thing itself, rising inside its scaffold, then the thing */
      if (q.mon || !monAllowed(id)) g.id = m;
      else if (q.monB) { var st = monStage(id); g.id = m; g.under = 'plinth'; g.cut = [0, .22, .55, .84][st]; g.over = 'scaf' + 'abc'.charAt(st - 1); }
      else g.id = 'plinth';
      b.push(g);
      return { rect: r, room: q.ask ? 1 : 0, land: NC.land(id), pave: NC.pave(age), age: age, t: G.t, W: 1, F: popOf(id), b: b };
    }
    function dropTown() { seasonT.forEach(clearTimeout); seasonT = []; if (town) town.destroy(); if (townCv && townCv.parentNode) townCv.parentNode.removeChild(townCv); town = townAt = townCv = null; }
    function mountTown() {
      var box = city && D.querySelector('#sab-cityhost .sab-ng .ng-pic'), fresh2 = false;
      if (!box) return dropTown();
      if (townAt !== city || !townCv || townCv.parentNode !== box) {
        dropTown(); fresh2 = true;
        townCv = D.createElement('canvas'); townCv.id = 'sab-town'; townCv.setAttribute('data-keep', '1'); townCv.setAttribute('role', 'application'); townCv.setAttribute('tabindex', '0');
        box.insertBefore(townCv, box.firstChild); townAt = city;
        town = W.IND_NAGAR_TOWN.make(townCv, { rules: TOWN_RULES, still: STILL, words: plotWords, sized: pinPlaces, pad: function () { return gm ? [58, 62] : [40, 40]; } });
      }
      var q = G.sites[city];
      townCv.setAttribute('aria-label', nameOf(byId[city]) + ', ' + NC.plots(q).length + ' plots. Choose something to build, then use the arrow keys and Enter, or tap a plot');
      town.show(townState(city), fresh2 ? { last: 'summer', fresh: 1 } : {});
      if (justOpen) { town.lit(justOpen); justOpen = null; }
      if (justBuilt) { if (!fresh2) town.grew(justBuilt); justBuilt = null; }
      if (q.copied && q.copied.at === G.t) { town.copy(q.copied.c, q.copied.was); delete q.copied; }
      var fo = foe(); holdUp(); town.dusk(q.zzz ? .55 : fo && fo.id === city ? Math.max(0, .36 - .12 * (fo.at - G.t)) : 0);   /* the evening comes nearer with them */
    }
    /* the thing in the hand, the plot under the finger, and the one plot worth pointing at */
    function holdUp() {
      if (!town) return; if (!hold) return town.hold(null, curs, null);
      town.hold(hold.p, hold.cell ? [hold.cell.x, hold.cell.y] : null, hold.best || null);
    }
    /* the arrows of a growth and the lost treasure stand on the picture, wherever the picture has put them */
    function pinPlaces() {
      var box = townCv && townCv.parentNode; if (!box || !town || !city) return;
      var r = box.getBoundingClientRect(), q = G.sites[city], o = NC.open(q), set = function (el, c) { if (!el) return; var p = town.spot(c); el.style.left = Math.round(Math.max(32, Math.min(r.width - 32, p[0] - r.left))) + 'px'; el.style.top = Math.round(Math.max(94, Math.min(r.height - 92, p[1] - r.top))) + 'px'; };
      NC.DIRS.forEach(function (d) { set(box.querySelector('[data-key="dir' + d.id + '"]'), [d.x < 0 ? o[0] - .95 : o[2] + .95, d.y < 0 ? o[1] - .95 : o[3] + .95]); });
      set(box.querySelector('.sab-trespot'), NC.treasure(city, q));
    }
    /* AGLA SAAL, SEEN: the rains cross the city, then the harvest rises off the buildings that made it */
    function seasonPass() {
      if (!town) return; seasonT.forEach(clearTimeout); seasonT = [];
      var tw = town, dry = G.sites[city].dry > 0; tw.season('rains', dry);
      if (STILL) return;
      seasonT.push(setTimeout(function () { if (town === tw) tw.season('winter', dry); }, 1300), setTimeout(function () { if (town === tw) tw.season('summer', dry); }, 3000));
    }
    var openPiece = null;   /* the card on screen, so hiring from it redraws it */
    /* THE CARD A BUILDING OPENS: what it is, what it pays every year and why, who works there, and
       the three things that can be done with it. */
    function showPiece(id, b) {
      var it = BY_PART[b.p], jt = jobsOf(id), pop = popOf(id), busy = 0, k; JOB_IDS.forEach(function (j2) { busy += jt[j2]; });
      openPiece = { id: id, pc: b };
      var g = pieceGives(id, b), own = {}, live2 = NC.inside(NC.open(kitOf(id)), b.x, b.y), adj = adjFor(id, b, liveKit(id));
      KEYS4.forEach(function (k2) { if (g[k2]) own[k2] = g[k2]; }); if (b.own && it.pop) own.pop = it.pop; else if (g.pop) own.pop = g.pop;
      var row = function (y, w) { return '<div class="ng-gain"><b>' + Object.keys(y).filter(function (k3) { return y[k3]; }).map(function (k3) { return '+' + y[k3] + nic(k3) + '<span class="sr-only">' + WORD9[k3] + '</span>'; }).join(' ') + '</b><span>' + esc(w) + '</span></div>'; };
      var crew = !sysOn('jobs') ? '' : NC.JOBS.filter(function (r) { return r.at.indexOf(b.p) >= 0 && spOf(r.j); }).slice(0, 2).map(function (r) {
        var jd = DATA.jobs[r.j], op = jobOpen(id, r.j), up = op && (busy < pop || (jt.kisan > 0 && r.j !== 'kisan')); if (!op) return '';
        return '<div class="sab-pcrew"><img src="' + spOf(r.j) + '" alt=""><span><b>' + esc(jd.name) + '</b><i>' + esc(jd.what) + (jd.hi ? ' In Hindi: ' + esc(jd.hi) + '.' : '') + '</i></span><span class="pmrow"><button class="pm" data-sab-act="job" data-j="' + r.j + '" data-d="-1"' + (jt[r.j] ? '' : ' disabled') + ' aria-label="One fewer ' + esc(jd.name) + '">−</button><em>' + jt[r.j] + '</em>' +
          '<button class="pm" data-sab-act="job" data-j="' + r.j + '" data-d="1"' + (up ? '' : ' disabled') + ' aria-label="One more ' + esc(jd.name) + '">+</button></span></div>';
      }).join('');
      var can = sysOn('buildings') && !G.sites[id].zzz, old = older(b), nc = priceOf(id, b.p, b.x, b.y), fee = moveFee(b.p);
      var teach = b.p === 'tree' && G.sites[id].bld.gurukul ? '<button class="sab-btn" data-sab-act="cjump" data-t="sab-sec-guru">Ask the teacher</button>' : '';
      k = !live2 ? 'This ground is lost for now. It comes back when the city grows again.' : (b.p === 'field' && b.f <= byId[id].era + 1 && NC.CROP[id] ? NC.CROP[id] : it.what) + '.';
      showOverlay('<div class="sab-panelart"><img src="' + NPATH + 't/' + W.IND_NAGAR_TOWN.pic({ p: b.p, f: b.f, at: [b.x, b.y] }, null, 'winter') + '.webp" alt=""></div><h3>' + esc(kindName(b.p, b.f)) + '</h3><p>' + esc(k) + '</p>' +
        (live2 ? '<div class="ng-gains">' + row(own, 'every year') + adj.why.map(function (w) { return row(w.pay, w.why); }).join('') + '</div>' : '') + crew +
        '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Good</button>' + teach +
        (can && old ? '<button class="sab-btn" data-sab-act="piecenew"' + (canPay(nc) ? '' : ' disabled') + '>Change it to ' + esc(withAn(kindName(b.p))) + ' <span class="ct">' + costStr(nc) + '</span></button>' : '') +
        (can ? '<button class="sab-btn" data-sab-act="piecemove">Move it <span class="ct">' + esc(costStr(fee) || 'free') + '</span></button>' : '') +
        (can && !b.own ? '<button class="sab-btn" data-sab-act="piececlear">Take it down</button>' : '') + '</div>', 'panel');
    }
    /* a building from the shelf, into the hand: its best plot glows, every other says what it would earn there */
    function pickKind(p) {
      if (hold && hold.p === p && !hold.from) { hold = null; say('Put away.', ''); paintCity(); return; }
      var b = bestFor(city, p), c = b ? priceOf(city, p, b[0], b[1]) : costOf(BY_PART[p].cost, 'building');
      if (!b) { blip('no'); say('No empty plot is left. Grow the city, or take something down.', ''); paintCity(); return; }
      if (!canPay(c)) { blip('no'); say(cap1(withAn(kindName(p))) + ' ' + shortOf(c) + '. The fields and workshops make more every year.', ''); paintCity(); return; }
      hold = { p: p, best: b }; curs = null; G.tipKind = null; blip('tap');
      say(plotAt(city, b[0], b[1]) ? 'Tap an old one, and it changes to ' + withAn(kindName(p)) + '.' : kindName(p) + '. ' + BY_PART[p].what + '. Tap a plot.', '');
      paintCity();
    }
    /* a tap on a plot with empty hands */
    function lookAt(x, y) {
      var id = city, b = plotAt(id, x, y);
      if (NC.great(x, y)) { curs = null; showCall(id, 'works'); paintCity(); return; }
      if (b) { curs = null; blip('tap'); showPiece(id, b); holdUp(); return; }
      curs = [x, y]; holdUp();
      say(sysOn('buildings') ? (NC.terrain(id, x, y) === 'land' ? 'An empty plot. Choose something to build here.' : 'An empty plot by the water. A field or a market does best here.') : 'An empty plot.');
      paintCity();
    }
    /* THE ONE DOOR A BUILDING IS SET DOWN THROUGH: a tap, the arrow keys, or Mithu's own hand */
    function putDown(x, y) {
      var id = city, q = kitOf(id), it = BY_PART[hold.p], from = hold.from, was = plotAt(id, x, y), fee = from ? moveFee(hold.p) : priceOf(id, hold.p, x, y), pv, sum = {}, why;
      why = from && was ? 'something stands there already' : canPlace(id, it, x, y, true) || (canPay(fee) ? null : shortOf(fee));
      if (why) { blip('no'); hold.cell = { x: x, y: y }; say(why.charAt(0).toUpperCase() + why.slice(1) + '.', ''); paintCity(); return false; }
      undoPoint();
      pv = adjPreview(id, hold.p, x, y, from); KEYS4.forEach(function (k) { sum[k] = pv.base[k] + pv.bonus[k]; });
      pay(fee);
      if (from) { var mv = plotAt(id, from[0], from[1]); mv.x = x; mv.y = y; }
      else if (was) was.f = ageNow();
      else { q.kit.push({ p: hold.p, x: x, y: y, f: ageNow() }); G.score += BLD[it.bld] ? 15 : 6; }
      syncBld(id); touch(id); hold = null; curs = null; justBuilt = [x, y]; G.tipKind = null; blip('build');
      var many = was ? liveKit(id).filter(function (b) { return b.p === it.p && older(b); }).length : 0, nm = kindName(it.p);
      say(was ? nm + ', the new way.' + (many ? ' When the year turns, the other ' + (many === 1 ? 'one' : many) + ' will change too.' : '')
        : from ? nm + ' stands here now.' : nm + '. ' + (it.pop ? 'Room for ' + pv.base.pop + ' more people.' : yieldWords(sum) + ' a year.') + (pv.why[0] ? ' ' + pv.why[0].why + '.' : ''), 'warm');
      paintCity(); paintAll();
      if (town && !from) town.float(gainsAt([x, y], sum, it.pop ? pv.base.pop : 0), iconOf);
      return true;
    }
    function yieldWords(y) { return KEYS4.filter(function (k) { return y[k]; }).map(function (k) { return y[k] + ' ' + WORD9[k]; }).join(' and '); }
    function gainsAt(at, y, pop) { var o = KEYS4.filter(function (k) { return y[k]; }).map(function (k) { return { at: at, r: k, n: y[k] }; }); if (pop) o.push({ at: at, r: 'pop', n: pop }); return o; }
    function iconOf(k) { return nic(k).replace(/^.*nagar\/|\.webp.*$/g, ''); }
    /* ONE CITY FOR EVERYBODY WHO BUILDS IN IT: Mithu, the plan and the great one build the same thing on the same plots */
    function buildKind(id, p) {
      var it = BY_PART[p], c = it && bestFor(id, p), was = c && plotAt(id, c[0], c[1]), fee = c && priceOf(id, p, c[0], c[1]);
      if (!it || (G.camp && !sysOn('buildings'))) return false;
      if (!c) { say(nameOf(byId[id]) + ' has no empty plot. Grow the city, and there will be room.', ''); return false; }
      if (!canPay(fee)) { say(kindName(p) + ' ' + shortOf(fee) + '.', ''); return false; }
      pay(fee); if (was) was.f = ageNow(); else kitOf(id).kit.push({ p: p, x: c[0], y: c[1], f: ageNow() });
      syncBld(id); touch(id); G.score += 15; if (city === id) justBuilt = c;
      say(kindName(p) + ' built in ' + nameOf(byId[id]) + '.', 'warm');
      return true;
    }
    function takeDown(id, b) {
      undoPoint(); var q = kitOf(id), c = part(BY_PART[b.p].cost, 2);
      q.kit = q.kit.filter(function (o) { return o !== b && !(o.x === b.x && o.y === b.y); }); Object.keys(c).forEach(function (k) { G.res[k] += c[k]; });
      syncBld(id); say('An empty plot again. ' + plain(c).replace(/^./, function (x) { return x.toUpperCase(); }) + ' came back.', '');
    }

    /* ================================================================
       THE CALLS — everything in this city that wants a decision.

       These used to be a column of cards UNDER the board, so the city was a
       page you scrolled: the board at the top, and the master builder's
       question somewhere below the fold. On the built board the city is the
       whole screen and nothing hangs beneath it, so each of these is raised
       when it is asked for — from the bell, which says how many are waiting.

       Each builder returns { t: what to call it, h: the card itself } and is
       used BOTH ways: the painted plates still lay them out down the page, the
       built board raises them one at a time. One copy of the markup, so the
       two cannot drift apart.
       ================================================================ */
    function callHero(id) {
      var s2 = byId[id], q2 = G.sites[id], hd = DATA.heroes[s2.kind];
      var hface = spOf({ kheti: 'hero-annadata', shilpa: 'hero-sthapati', vidya: 'hero-acharya' }[s2.kind]);
      var king2 = inKingdomOf(id);
      var h2 = (hface ? '<img class="sab-heroface" src="' + hface + '" alt="">' : '') +
        '<p><b>' + esc(hd.deed) + '</b> — ' + esc(hd.deedWhat) + '.</p>' +
        '<button class="sab-btn go" data-sab-act="deed">Ask for the great deed</button>';
      if (G.era >= T.kingdomEra && !king2)
        h2 += '<button class="sab-btn" data-sab-act="crown"' +
          (reach(id).filter(function (o) { return awake(o); }).length + 1 >= T.kingdomMin ? '' : ' disabled') +
          '>Or: crown ' + esc(s2.name) + ' — found a kingdom</button>' +
          '<p class="tiny">A crown needs ' + T.kingdomMin +
          ' awake towns joined by roads. Every town the roads reach shares the kingdom’s strength (+1 of everything).</p>';
      return { t: motif('peacock', 22) + esc(hd.name) + ' is here · ' + esc(hd.gift), h: h2 };
    }
    function callQuarrel(id) {
      var s2 = byId[id], other = byId[G.disp.a === id ? G.disp.b : G.disp.a];
      return { t: 'The panchayat sits · ' + G.disp.left + (G.disp.left === 1 ? ' year' : ' years'),
        h: '<p>' + esc(s2.name) + ' and ' + esc(other.name) + ' have quarrelled over ' + esc(G.disp.over) +
          '. The road between them carries nothing until it is settled.</p>' +
          (G.tech.panchayat
            ? '<button class="sab-btn go" data-sab-act="peace" data-i="-1">Let the five settle it (free — the Panchayat)</button>'
            : G.disp.fix.map(function (f, i) {
                var c = costOf(f.cost, 'peace');
                return '<button class="sab-btn go" data-sab-act="peace" data-i="' + i + '"' +
                  (canPay(c) ? '' : ' disabled') + '>' + esc(f.what) + '<span class="ct">' + costStr(c) + '</span></button>';
              }).join('')) };
    }
    function callGuru(id) {
      var cd = Math.max(0, (G.quizAt[id] || -999) + quizCdNow() - G.t);
      return { t: 'The gurukul',
        h: (quiz && quiz.at === id
          ? '<p>' + (quiz.of !== id ? 'About <b>' + esc(byId[quiz.of].name) + '</b>: ' : '') + esc(askList(byId[quiz.of])[quiz.qi || 0].q) + '</p>' +
            (riddleMiss ? missCard(riddleMiss, 'quizaage') : riddleOptions(byId[quiz.of], quiz.qi).map(function (o) {
              return '<button class="sab-btn sab-ropt" data-sab-act="quiz" data-o="' + esc(o) + '">' + esc(o) + '</button>';
            }).join(''))
          : '<p>The teacher will take a question' + (G.tech.script ? ' about any woken city' : '') + '.</p>' +
            '<button class="sab-btn" data-sab-act="quizstart"' + (cd > 0 ? ' disabled' : '') + '>' +
            (cd > 0 ? 'The teacher rests (' + cd + (cd === 1 ? ' year)' : ' years)') : 'Ask me one (+' +
              ((G.tech.script ? T.quizFarPay : T.quizPay) * (G.tech.press ? 2 : 1)) + ' 📜)') + '</button>') };
    }
    function callQuest(id) {
      var s2 = byId[id], qq2 = G.quests[id];
      var h2 = '<p>' + esc(questText(qq2, s2)) + '</p>';
      if (qq2.kind === 'carry') {
        h2 += '<button class="sab-btn go" data-sab-act="qcarry"' +
          (connected(id) && G.res.kala >= T.eventAsk ? '' : ' disabled') + '>Bring it in (' + T.eventAsk + ' 🛠️)</button>' +
          (!connected(id) ? '<p class="tiny">It needs a road into the city first.</p>' : '');
      } else if (qq2.kind === 'utsav') {
        h2 += '<button class="sab-btn go" data-sab-act="qutsav"' +
          (G.utsav <= 0 && G.res.anna >= utsavCost().anna && G.res.kala >= utsavCost().kala ? '' : ' disabled') +
          '>Hold the festival here (' + utsavCost().anna + ' 🌾 + ' + utsavCost().kala + ' 🛠️)</button>';
      } else if (qq2.kind === 'riddle') {
        h2 += '<p class="sab-riddleq"><b>' + esc(askList(s2)[0].q) + '</b></p>' +
          (riddleMiss ? missCard(riddleMiss, 'qriddleaage') : riddleOptions(s2).map(function (o, oi) {
            return '<button class="sab-btn sab-ropt" ' +
              'data-sab-act="qriddle" data-o="' + esc(o) + '" aria-keyshortcuts="' + (oi + 1) + '">' + esc(o) + '</button>';
          }).join(''));
      } else if (qq2.kind === 'water') {
        h2 += '<button class="sab-btn go" data-sab-act="kitwater">Build ' + withAn(kindName('tank')) + '</button>' +
          '<p class="tiny sab-note">Water anywhere in this city closes the scroll (+' + T.reward.water + ' 📜).</p>';
      } else if (qq2.kind === 'store') {
        h2 += '<p class="tiny sab-note">' + Math.floor(G.res.anna) + ' of ' + qq2.n + ' 🌾 so far — farms and farmers fill it; the scroll closes itself (+' + T.reward.store + ' 📜).</p>';
      } else {
        h2 += '<p class="tiny sab-note">This one is done out on the map — the scroll will close itself.</p>';
      }
      return { t: esc(FOLK[s2.kind]) + ' asks', h: h2 };
    }
    /* WHAT THE CITY IS FAMOUS FOR — its three works and the monument. */
    function callWorks(id) {
      var s2 = byId[id], q2 = G.sites[id];
      var mc = costOf(T.monCost[s2.era], 'monument');
      return { t: 'What this city is for',
        h: '<div class="sab-mile">' +
          (s2.works || []).slice(0, 2).map(function (w2, i2) {
            return '<span class="mch' + (q2.lv > i2 ? ' done' : (q2.lv === i2 ? ' next' : '')) + '">' +
              (q2.lv > i2 ? '✓ ' : '') + esc(w2) + '</span>';
          }).join('') +
          '<span class="mch' + (q2.mon ? ' star' : (q2.lv >= 3 ? ' next' : '')) + '">★ ' +
          esc(s2.works[2]) + '</span></div>' +
          (q2.mon
            ? '<p class="tiny sab-note">The monument stands — +2 📜 every year, and the mist can never touch this town.</p>'
            : !monAllowed(id)
              ? '<p class="tiny sab-note">A place to wake and to tell — in this story it is never a monument to build.</p>'
            : q2.lv >= 3
              ? '<p>The city is big enough. It rises on the middle plot.</p>' +
                '<button class="sab-btn go" data-sab-act="mon"' + (canPay(mc) ? '' : ' disabled') +
                '>Build it<span class="ct">' + costStr(mc) + '</span></button>'
              : '<p class="tiny sab-note">At level 3 the middle plot is ready for it. Grow first.</p>') };
    }
    /* THE CITY'S OWN TELLING — the facts, and the whisper that hides a treasure. */
    function callAbout(id) {
      var s2 = byId[id], q2 = G.sites[id];
      if (!q2.seen) return { t: esc(nameOf(s2)), h: '<p class="tiny sab-note">Nobody has walked here yet.</p>' };
      var trez = (DATA.treasures || {})[id];
      return { t: esc(nameOf(s2)),
        h: (W.IND_CITY_PHOTO_HTML ? W.IND_CITY_PHOTO_HTML(id) : '') +
          (withheld(id + '.fact') ? '' : factHTML(s2.frame || 'itihaas', s2.fact, (s2.sources || []).join(' · '))) +
          (s2.more || []).map(function (mf, mi) { if (withheld(id + '.more.' + mi)) return ''; var fp = firstSay(mf);
            return '<div class="sab-cfact">' + esc(fp[0]) + (fp[1] ? '<details><summary>Know more</summary>' + esc(fp[1]) + '</details>' : '') + '</div>'; }).join('') +
          (trez && !(q2.tre && q2.tre.got)
            ? '<div class="sab-treshint">🔍 ' + esc(FOLK[s2.kind]) + ' whispers: “' +
              esc(trez.hint) + '”</div>' : '') +
          (q2.mon ? '' : '<p class="tiny sab-note">The city as it could be — raise its great work, ' +
            'and the colours come back.</p>') };
    }
    /* Which of them are waiting, cheaply — the bell only needs to count.

       SAY WHAT THE ROW DOES, in the words a child would use. The first go at
       this named each one the way the game's own voice names it — "the master
       builder asks", "what this city is for", "its telling" — and a list of
       three of those is a riddle, not a menu: nothing tells you what happens
       if you press one. A row is a door; label it with the room. */
    function callList(id) {
      var q2 = G.sites[id], s2 = byId[id], nm2 = esc(nameOf(s2)), out = [];
      if (G.quests[id])
        out.push({ k: 'quest', t: 'Answer a question', s: 'from ' + esc(FOLK[s2.kind]),
                   i: 'scroll', hot: true });
      if (inDispute(id))
        out.push({ k: 'quarrel', t: 'Settle a quarrel', s: 'the road is shut until you do',
                   i: 'peace', hot: true });
      if (q2.hero && !q2.hero.gone && !q2.hero.used)
        out.push({ k: 'hero', t: 'Meet ' + esc(DATA.heroes[s2.kind].name),
                   s: esc(DATA.heroes[s2.kind].gift), i: 'crown', hot: true });
      if (q2.bld.gurukul) {
        var cd2 = (G.quizAt[id] || -999) + quizCdNow() - G.t;
        out.push({ k: 'guru', t: 'Ask the teacher',
                   s: cd2 > 0 ? 'resting for ' + cd2 + (cd2 === 1 ? ' year' : ' years') : 'earn \ud83d\udcdc by answering',
                   i: 'scroll', hot: !!(quiz && quiz.at === id) || cd2 <= 0 });
      }
      if (G.capital !== id && sysOn('capital') && !q2.zzz)
        out.push({ k: 'cap', t: 'Make ' + nm2 + ' the capital', s: costStr(T.capCost), i: 'crown', hot: false });
      out.push({ k: 'works', t: 'What ' + nm2 + ' is famous for',
                 s: 'its three great works', i: 'hammer', hot: false });
      out.push({ k: 'about', t: 'About ' + nm2,
                 s: 'what really happened here', i: 'road', hot: false });
      return out;
    }
    function callCard(id, k) {
      if (k === 'hero') return callHero(id);
      if (k === 'quarrel') return callQuarrel(id);
      if (k === 'guru') return callGuru(id);
      if (k === 'quest') return callQuest(id);
      if (k === 'works') return callWorks(id);
      if (k === 'cap') return { t: 'The seat of the realm', h: '<p>' + (G.capital ? 'The capital is at ' + esc(nameOf(byId[G.capital])) + '. Moving it here costs the move itself.'
          : 'A capital never gathers dust, never quarrels, and adds +1 of everything.') + '</p><button class="sab-btn go" data-sab-act="cap"' + (canPay(T.capCost) ? '' : ' disabled') + '>Make it the capital<span class="ct">' + costStr(T.capCost) + '</span></button>' };
      return callAbout(id);
    }
    var openCall = null;   /* the call on screen, so acting on it redraws it */
    var mSaw = {};         /* what Mithu has already pointed at, and in which year: once each, never a loop */
    /* WHAT WENT WRONG, WHERE IT WENT WRONG.
       A row that does nothing is the worst thing this list can do, and the way
       it happens is a handler throwing halfway: the panel stays open, the card
       never appears, and nothing anywhere says so. Anything thrown while
       opening a card is caught, written to the diagnostics ring a parent can
       copy, and shown IN the panel where the finger already is. */
    var callErr = '';
    function callTrouble(where, err) {
      callErr = where + ': ' + ((err && err.message) || err || 'something went wrong');
      try { if (W.IND_DIAG && W.IND_DIAG.push) W.IND_DIAG.push('city', callErr); } catch (e3) {}
    }
    /* A ROW ANSWERS THE TAP ITSELF.
       Everything else in this game is driven by one delegated click on the
       host, and everywhere else that is fine. These rows are reported dead on
       a real device while every headless engine I have here says they are
       pressed and answered — so the click is going missing somewhere I cannot
       see. Rather than keep guessing at which engine and which property, the
       rows take pointerdown and pointerup themselves: press on the row, lift
       on the same row, and it opens. The click that may or may not follow is
       ignored, so it can never open twice. */
    var callDown = null, callTapAt = 0;
    /* Anything that answers a call — a riddle option, a peace offer, a quiz —
       has to leave the card showing the ANSWER rather than the question it
       just replaced. Called by those actions once the state has moved. */
    function refreshCall() {
      if (!openCall || !city || !G.callAt) return;
      var still = callList(openCall.id).some(function (c) { return c.k === openCall.k; });
      if (!still) { G.callAt = null; openCall = null; }
    }
    /* THE CARD OPENS WHERE THE LIST WAS.
       It used to be raised as a modal over the whole screen, which put the
       overlay host, its z-index and its stacking context between a child's
       finger and the answer — three things that can each go wrong on an engine
       I cannot test here, and the failure looks identical to a dead button.
       The panel is already on screen and already works: the card takes its
       place, with a way back to the list. Nothing new has to render for it. */
    function showCall(id, k) {
      callErr = '';
      openCall = { id: id, k: k };
      G.callAt = k;
      G.callsOpen = false;
    }
    /* THE BELL. Hidden work, visibly counted: how many things in this city are
       waiting on the child, and one tap to see them. */
    function cityBell(id) {
      var hot = callList(id).filter(function (c) { return c.hot; }).length, on = !!G.callsOpen || !!G.callAt;
      return '<button class="sab-bell' + (hot ? ' hot' : '') + '" data-sab-act="calls" aria-expanded="' + on + '" aria-label="' +
        (hot ? hot + ' thing' + (hot > 1 ? 's' : '') + ' in this city are waiting on you' : 'Things to do in this city') + '">' + ic('list', 24) + '<span class="t">To do</span>' + (hot ? '<u>' + hot + '</u>' : '') + '</button>';
    }
    function callRows(id) {
      return callList(id).map(function (c) {
        return '<button class="sab-callrow' + (c.hot ? ' hot' : '') + '" data-sab-act="call" data-c="' + c.k + '"><span class="ic">' + ic(c.i, 24) + '</span>' +
          '<span class="tx"><b>' + c.t + '</b><i>' + c.s + '</i></span>' + (c.hot ? '<em>\u25cf</em>' : '') + '<span class="go">\u203a</span></button>';
      }).join('');
    }
    function kitCalls(id) {
      var open2 = !!G.callsOpen;
      var at = G.callAt, card = null;
      if (at) {
        /* the card, built where it is shown — and if building it throws, the
           panel says so instead of the tap seeming to do nothing at all */
        try { card = callCard(id, at); }
        catch (e4) { callTrouble('opening ' + at, e4); card = null; }
      }
      if (at) {
        return '<div class="sab-calllist iscard" role="group" aria-label="' +
          esc(nameOf(byId[id])) + '">' +
          '<div class="sab-callbar"><button class="sab-callback" data-sab-act="callback">\u2190 Things to do</button>' +
            '<button class="sab-dclose" data-sab-act="callshut" aria-label="Close">' + ic('close', 20) + '</button></div>' +
          (card
            ? '<h4 class="sab-cardtitle">' + card.t + '</h4>' +
              '<div class="sab-cardbody">' + card.h + '</div>'
            : '<div class="sab-cardbody"><p>Sorry — this one would not open.</p>' +
              '<p class="tiny">' + esc(callErr) + '</p>' +
              '<p class="tiny">A grown-up can copy this from ' +
              'Me \u2192 Grown-ups and send it on.</p></div>') +
          '</div>';
      }
      return (open2 ? '<div class="sab-calllist" role="group" aria-label="Things to do in ' +
          esc(nameOf(byId[id])) + '">' +
          '<div class="sab-callbar"><div class="sab-callhead">Things to do here</div><button class="sab-dclose" data-sab-act="callshut" aria-label="Close">' + ic('close', 20) + '</button></div>' +
          callRows(id) + '</div>' : '');
    }

    /* respect the system's reduced-motion ask: the world stands calm and the
       game plays identically — every mover is presentation, never state */
    var REDUCED = !!(opts && opts.reduced) || !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
    /* THE APP'S OWN ART, REUSED (the founder's note: reuse what is already here).
       Mithu the storyteller opens the game and takes the bow, Vismriti itself appears
       when the mist takes a town, the motif set dresses the kingdom and hero cards,
       and the icon glyphs replace loose emoji where a fit exists. All guarded — the
       game renders fine without any of them, same as every Mela engine. */
    function mascot(kind, mood, size) {
      var fn = kind === 'mithu' ? W.MITHU : kind === 'vismriti' ? W.VISMRITI : W.GATTU;
      if (!fn) return '';
      return '<div style="width:' + size + 'px;margin:0 auto 6px">' + fn(mood) + '</div>';
    }
    function motif(name, size) {
      return (W.IND_MOTIF && W.IND_MOTIF[name])
        ? '<span style="display:inline-block;width:' + size + 'px;vertical-align:middle">' + W.IND_MOTIF[name] + '</span> ' : '';
    }
    function glyph(name, fallback) {
      return W.IND_ICON ? W.IND_ICON(name, 16) : fallback;
    }

    /* ---- money: one place understands discounts, affording and paying ---- */
    /* what waking THIS place costs, which is no longer one number for the whole map */
    function wakeCost(id) {
      var q = G.sites[id] || {};
      /* with nothing else awake there is nowhere to earn katha, so the first city,
         the one way back, asks nothing — never destroyed, always recoverable (docs/16) */
      if (id === firstId() && !SITES.some(function (x) {
        return x.id !== firstId() && inEra(x) && awake(x.id) && !isHer(x.id); })) return 0;
      return Math.round(T.wakeCost * (1 + (q.deep || 0) * 0.4));
    }
    function costOf(c, kind) {
      var f = 1;
      if (kind === 'building' && G.tech.brick) f = 2 / 3;
      if (kind === 'monument' && G.tech.temple) f = 2 / 3;
      if (kind === 'route' && G.tech.roads) f = 1 / 2;
      if (kind === 'route' && G.tech.railway) f = f / 2;     /* iron roads stack */
      if (kind === 'utsav' && G.tech.chahbagh) f = 1 / 2;    /* the town is already outdoors */
      /* and what the realm has decided to be — the other half of polEff's promise */
      if (kind === 'route' && polEff('routeCut')) f *= polEff('routeCut');
      if (kind === 'utsav' && polEff('utsavCut')) f *= polEff('utsavCut');
      var out = {};
      Object.keys(c).forEach(function (k) { out[k] = Math.ceil(c[k] * f); });
      return out;
    }
    function canPay(c) { return Object.keys(c).every(function (k) { return G.res[k] >= c[k]; }); }
    /* EVERY SPEND THE PLAYER MAKES MEETS HERE, and that had to be made true before
       undo could work: six of them used to reach into G.res directly — grow, wake,
       utsav, explore, the era advance and the quest cart — so an undo hooked here
       would silently have covered half the game. One door for money leaving is worth
       having on its own; it is also the only place a snapshot belongs.

       The world's own appetite (the per-turn eating in tick) deliberately does NOT
       come through here: the mist and the granary are not purchases, and nothing that
       happens to the player may ever be undone by them. */
    function pay(c) {
      undoPoint();
      Object.keys(c).forEach(function (k) { G.res[k] -= c[k]; });
      saveSoon();
    }
    /* A RELOAD LOSES NOTHING (sabhyata-master D.2 c, C4): the game saved only every fifth turn,
       so a reload could take back a finished monument and every piece placed since. It saves on
       every spend (here), every turn, a monument, and the moment the page hides. */
    var saveT = null;
    function saveSoon() {
      if (saveT) return;
      saveT = setTimeout(function () { saveT = null; if (G && !dead) save(G); }, 250);
    }
    /* the utsav's price goes through the same discount door as everything
       else — the Char Bagh halves it */
    function utsavCost() { return costOf(T.utsavCost, 'utsav'); }
    function costStr(c) {
      return Object.keys(c).map(function (k) { return c[k] + ' ' + ICON[k]; }).join(' + ');
    }

    /* a touched city is a remembered city: any deliberate act resets its neglect */
    function touch(id) { var q = G.sites[id]; if (q) q.neg = 0; }
    function negLimit(id) {
      var q = G.sites[id];
      return T.negAfter * (q.bld.stepwell ? T.stepwellX : 1);
    }
    function dusty(id) {
      var q = G.sites[id];
      return !q.zzz && !q.her && !q.mon && G.capital !== id && q.neg >= negLimit(id);
    }
    function inDispute(id) { return G.disp && (G.disp.a === id || G.disp.b === id); }

    /* ================================================================
       THE PRAJA. A city is its people: 2 + 2·level of them (+1 with a
       granary), each with a job the player allocates — kisan, karigar,
       kathakar, rakshak. Workers in the city's own speciality count
       double (Lothal breeds bead-makers), rakshaks earn nothing and are
       worth everything when the boar find the wheat, and every citizen
       eats. Production minus appetite is the whole balance of the game.
       ================================================================ */
    var JOB_OF_KIND = { kheti: 'kisan', shilpa: 'karigar', vidya: 'kathakar' };
    function popOf(id) {
      var q = G.sites[id];
      /* every home built is one more pair of hands — the reason a child
         builds huts before they build anything clever */
      /* `away` and `came` are migration's ledger: pop is otherwise derived from the
         level and the board, so people leaving had nowhere to be recorded. */
      return Math.max(2, 2 + q.lv * 2 + (q.bld.granary ? 1 : 0) +
             (q.zzz ? 0 : kitPop(id)) - (q.away || 0) + (q.came || 0));
    }
    /* default split, and the top-up rule when the town grows: new hands farm first —
       which is also the deadlock guarantee: kisan exist from the first minute */
    function jobsOf(id) {
      var q = G.sites[id], x = byId[id], pop = popOf(id);
      if (!q.jobs) {
        q.jobs = { kisan: 2, karigar: 0, kathakar: 1, rakshak: 0 };
        q.jobs[JOB_OF_KIND[x.kind]] += pop - 3 > 0 ? 1 : 0;
      }
      /* a save written before a role existed has no count for it */
      JOB_IDS.forEach(function (j2) { if (typeof q.jobs[j2] !== 'number') q.jobs[j2] = 0; });
      var total = 0;
      JOB_IDS.forEach(function (j2) { total += q.jobs[j2]; });
      if (total < pop) { q.jobs.kisan += pop - total; total = pop; }  /* newcomers farm */
      while (total > pop) {                                   /* shrink fairly */
        var big = JOB_IDS.slice().sort(function (a, b) { return q.jobs[b] - q.jobs[a]; })[0];
        q.jobs[big]--; total--;
      }
      return q.jobs;
    }
    /* ==================================================================
       MIGRATION — pressure without a border
       ==================================================================
       The genre's version of this flips cities between empires when one side's culture
       outweighs the other's, and it is the one mechanic here that could not be ported
       as it stands: it is territory changing hands, drawn on a map, which CLAUDE.md
       forbids outright. What is worth keeping is the PRESSURE -- that a place nobody
       tends loses its people to a place somebody does.

       So it runs on this game's own fiction instead of on food. A dusty or fading town
       loses a pair of hands to a thriving town its own road reaches. Nothing is
       conquered, nothing changes colour, nobody is shamed: somebody walks down a road
       that already exists, toward the town that is being looked after. And it reverses
       the moment the neglected town is tended again, because `away` is a ledger and not
       a wound. */
    function migrate() {
      var leaving = null, going = null;
      SITES.forEach(function (x) {
        if (!inEra(x) || !awake(x.id)) return;
        var q = G.sites[x.id];
        if (q.her) return;
        var sad = dusty(x.id) || q.fade >= 0;
        if (sad && popOf(x.id) > 2 && !leaving) leaving = x.id;
      });
      if (!leaving) return;
      /* somewhere its own road actually goes */
      var near = reach(leaving) || [];
      near.forEach(function (id) {
        if (going || id === leaving) return;
        var q2 = G.sites[id];
        if (!awake(id) || q2.her || dusty(id) || q2.fade >= 0) return;
        going = id;
      });
      if (!going) return;
      var ql = G.sites[leaving], qg = G.sites[going];
      ql.away = (ql.away || 0) + 1;
      qg.came = (qg.came || 0) + 1;
      ql.jobs = null; qg.jobs = null;          /* re-split both crews */
      say('A family walks from ' + nameOf(byId[leaving]) + ' to ' + nameOf(byId[going]) +
          ' — tend a town and its people stay.', 'mist');
    }

    function inKingdomOf(id) {
      var seats = Object.keys(G.kingdoms);
      for (var i = 0; i < seats.length; i++) {
        if (seats[i] === id || reach(seats[i]).indexOf(id) >= 0) return seats[i];
      }
      return null;
    }
    /* everything a road can reach from here — a kingdom is a connected realm */
    function reach(from) {
      var seen = {}, queue = [from];
      while (queue.length) {
        var at = queue.pop();
        G.routes.forEach(function (r) {
          var next = r[0] === at ? r[1] : r[1] === at ? r[0] : null;
          if (next && !seen[next]) { seen[next] = true; queue.push(next); }
        });
      }
      return Object.keys(seen);
    }

    /* ---- what a city actually brings in each turn, all rules in one place ---- */
    /* ==================================================================
       WHY IS IT SEVEN? — the yield, itemised
       ==================================================================
       Every rule in this game meets in yieldOf, and a child was shown only its answer.
       A number with no derivation cannot be played to: you cannot tell whether the road
       or the granary or the plough did that, so you cannot decide what to do next, and
       the whole system stays a black box that hands out coins. The genre's answer is a
       tooltip that takes the number apart, and it is most of how players ever learn how
       any of it works.

       The ledger is filled by the SAME PASS that computes the total — a second function
       that explained the first would drift from it, and an explanation that disagrees
       with the payout teaches the wrong rule with perfect confidence. */
    function yieldOf(x, led) {
      var note = led ? function (k, n, why) {
        if (!n) return;
        led.push({ k: k, n: n, why: why });
      } : function () {};
      var q = G.sites[x.id];
      /* a heritage city asks nothing and gives one thing: its monument keeps
         telling its story. Stone remembers — that rule outlives the city. */
      if (q.her) return q.mon ? { anna: 0, kala: 0, katha: 1 } : null;
      if (q.zzz || q.fade >= 0) return null;
      var conn = connected(x.id) && !inDispute(x.id);
      var out = { anna: 0, kala: 0, katha: 0 };
      var j = jobsOf(x.id), spec = JOB_OF_KIND[x.kind];
      var kA = j.kisan * (spec === 'kisan' ? 2 : 1);
      var kB = j.karigar * (spec === 'karigar' ? 2 : 1);
      var kC = j.kathakar * (spec === 'kathakar' ? 2 : 1);
      out.anna += kA; out.kala += kB; out.katha += kC;
      note('anna', kA, j.kisan + (j.kisan === 1 ? ' farmer' : ' farmers') + (spec === 'kisan' ? ' \u00d72, this city\u2019s own trade' : ''));
      note('kala', kB, j.karigar + (j.karigar === 1 ? ' maker' : ' makers') + (spec === 'karigar' ? ' \u00d72, this city\u2019s own trade' : ''));
      note('katha', kC, j.kathakar + (j.kathakar === 1 ? ' storyteller' : ' storytellers') + (spec === 'kathakar' ? ' \u00d72, this city\u2019s own trade' : ''));
      if (conn) ['anna', 'kala', 'katha'].forEach(function (k) {
        if (out[k]) { out[k] += 1; note(k, 1, 'on a road'); }
      });
      /* WHAT THE CITY ITSELF MAKES is above this line; everything below is a BONUS
         stacked on top, and those are what ran away. They are gathered and softened
         together so no single one has to be nerfed and the city's own hands always
         pay in full. */
      var st = { anna: 0, kala: 0, katha: 0 };
      if (q.hero && !q.hero.gone) st[YIELD[x.kind]] += 2;
      if (inKingdomOf(x.id)) { st.anna += 1; st.kala += 1; st.katha += 1; }
      /* what was BUILT on the board pays out too — a wheat field is not
         scenery, it is one more 🌾 every turn for as long as it is sown */
      {
        var ky = kitYield(x.id);
        out.anna += ky.anna; out.kala += ky.kala; out.katha += ky.katha;
        var adjp = adjTotal(x.id);
        note('anna', ky.anna - adjp.anna, 'what is built here');
        note('kala', ky.kala - adjp.kala, 'what is built here');
        note('katha', ky.katha - adjp.katha, 'what is built here');
        note('anna', adjp.anna, 'how it is arranged');
        note('kala', adjp.kala, 'how it is arranged');
        note('katha', adjp.katha, 'how it is arranged');
      }
      /* THE RIVER FEEDS THE TOWN BESIDE IT — terrain, not territory */
      out.anna += riverAnna(x.id); note('anna', riverAnna(x.id), 'on the ' + (onRiver(x.id) || 'river'));
      /* WHAT THE REALM HAS DECIDED TO BE. Every policy effect is read here or in
         costOf, so a card can never be a promise nothing keeps. */
      if (polEff('annaKind') === x.kind) out.anna += 1;
      if (polEff('kalaKind') === x.kind) out.kala += 1;
      if (polEff('katha')) out.katha += polEff('katha');
      if (conn && polEff('kathaRouted')) out.katha += polEff('kathaRouted');
      if (conn && dedEff('pilgrimage')) out.katha += 1;    /* the age dedicated to walking */
      if (conn && polEff('kalaRouted')) out.kala += polEff('kalaRouted');
      if (conn && polEff('port') && PORTS.indexOf(x.id) >= 0) {
        var pb = polEff('port');
        out.anna += pb; out.kala += pb; out.katha += pb;
      }
      if (polEff('kingdom') && inKingdomOf(x.id)) {
        out.anna += polEff('kingdom'); out.katha += polEff('kingdom');
      }
      if (q.bld.bazaar && conn) { st.anna += 1; st.kala += 1; st.katha += 1; }
      if (G.tech.plough && x.kind === 'kheti') out.anna += 1;
      if (G.tech.iron && x.kind === 'shilpa') out.kala += 1;
      if (G.tech.zero && x.kind === 'vidya') out.katha += 1;
      if (G.tech.monsoon && conn && PORTS.indexOf(x.id) >= 0) { out.anna += 2; out.kala += 2; out.katha += 2; }
      /* the later ladder's doors */
      if (G.tech.paper && x.kind === 'vidya') out.katha += 1;
      if (G.tech.charkha && x.kind === 'shilpa') out.kala += 1;
      if (G.tech.ship && conn && PORTS.indexOf(x.id) >= 0) { out.anna += 1; out.kala += 1; out.katha += 1; }
      if (G.tech.harit && x.kind === 'kheti') out.anna += 2;
      /* the stacked bonuses, softened once they run away */
      out.anna += soften(st.anna); out.kala += soften(st.kala); out.katha += soften(st.katha);
      note('anna', soften(st.anna), 'the hero, the crown and the bazaar' + (st.anna > 4 ? ' (softened)' : ''));
      note('kala', soften(st.kala), 'the hero, the crown and the bazaar' + (st.kala > 4 ? ' (softened)' : ''));
      note('katha', soften(st.katha), 'the hero, the crown and the bazaar' + (st.katha > 4 ? ' (softened)' : ''));
      /* A REALM SHORT OF VARIETY IS RESTLESS, and a restless town works slower. Never
         a punishment that cannot be undone: reach somewhere unlike home and it lifts. */
      if (restless()) {
        var rf = Math.max(0.5, 1 - restless() * 0.15);
        note('anna', -(out.anna - Math.floor(out.anna * rf)), 'restless \u2014 short of ' + restless() + ' kinds of thing');
        note('kala', -(out.kala - Math.floor(out.kala * rf)), 'restless');
        note('katha', -(out.katha - Math.floor(out.katha * rf)), 'restless');
        out.anna = Math.floor(out.anna * rf); out.kala = Math.floor(out.kala * rf);
        out.katha = Math.floor(out.katha * rf);
      }
      /* what the land itself gives, once a scout has found it */
      var wg = wonderYield(x.id);
      out.anna += wg.anna; out.kala += wg.kala; out.katha += wg.katha;
      if (q.mon) out.katha += 2;
      if (G.capital === x.id) { out.anna += 1; out.kala += 1; out.katha += 1; }
      /* ITS VILLAGES: a little grain and craft from each, down their own roads */
      var nv = villagesOf(x.id).length;
      if (nv) { out.anna += nv; out.kala += nv; note('anna', nv, nv === 1 ? 'its village' : 'its ' + nv + ' villages'); note('kala', nv, 'its villages'); }
      /* an akal (drought) halves the fields until the rains return */
      if (q.dry > 0) out.anna = Math.floor(out.anna / 2);
      if (dusty(x.id)) Object.keys(out).forEach(function (k) { out[k] = Math.floor(out[k] / 2); });
      return out;
    }

    function questText(qq, here) {
      var t = qq.target ? byId[qq.target] : null;
      if (qq.kind === 'road')   return 'Our traders ask for a road between ' + here.name + ' and ' + t.name + '.';
      if (qq.kind === 'wake')   return 'They say ' + t.name + ' sleeps under the mist. Reach it, and tell its story again.';
      if (qq.kind === 'carry')  return 'We need ' + T.eventAsk + ' 🛠️ of good craft, brought in along the roads.';
      if (qq.kind === 'utsav')  return 'The season has been long. Hold a festival here, in ' + here.name + ' itself.';
      if (qq.kind === 'riddle') return 'A question, traveller — answer it and the telling is yours to keep.';
      if (qq.kind === 'water')  return 'The dry years are coming. Dig us a well or a tank here, in ' + here.name + ' — the age’s goal needs water.';
      if (qq.kind === 'store')  return 'Fill the granaries: ' + qq.n + ' 🌾 in store before the trouble comes.';
      return '';
    }

    function spawnQuest() {
      if (Object.keys(G.quests).length >= T.questMax) return;
      if (G.t - G.lastq < T.questGap) return;
      var homes = SITES.filter(function (x) {
        return inEra(x) && awake(x.id) && !isHer(x.id) && !G.quests[x.id];
      });
      if (!homes.length) return;
      var here = homes[(G.t * 13) % homes.length];
      /* A SCROLL THAT SERVES THE AGE'S GOAL comes first: the next part of it, here */
      var gq = goalQuest(here);
      if (gq) { G.quests[here.id] = gq; G.lastq = G.t;
        say(FOLK[here.kind] + ' of ' + here.name + ' ask for something the age’s goal needs — the scroll is on the map.', 'warm'); return; }
      var kinds = [];
      var sleeping = SITES.filter(function (x) { return onMap(x) && !awake(x.id); });
      var unroaded = SITES.filter(function (x) {
        return inEra(x) && awake(x.id) && !isHer(x.id) && x.id !== here.id && !routed(here.id, x.id);
      });
      if (unroaded.length) kinds.push('road');
      if (sleeping.length) kinds.push('wake');
      if (connected(here.id)) kinds.push('carry', 'utsav');
      if (here.ask && G.sites[here.id].seen) kinds.push('riddle');
      if (!kinds.length) return;
      var kind = kinds[(G.t * 7 + here.name.length) % kinds.length];
      var target = kind === 'road' ? unroaded[(G.t * 3) % unroaded.length].id
                 : kind === 'wake' ? sleeping[(G.t * 3) % sleeping.length].id : null;
      G.quests[here.id] = { kind: kind, target: target };
      G.lastq = G.t;
      say(FOLK[here.kind] + ' of ' + here.name + ' has a request — the scroll is on the map.', 'warm');
    }

    function finishQuest(id, extra) {
      var qq = G.quests[id]; if (!qq) return;
      delete G.quests[id];
      var pay = T.reward[qq.kind] || 30;
      G.res.katha += pay; G.qdone++; G.score += 30;
      say((extra || 'Done!') + ' ' + byId[id].name + ' is glad — the story travels. +' + pay + ' \ud83d\udcdc', 'warm');
    }

    /* road/wake scrolls complete themselves the moment the world satisfies them */
    function checkQuests() {
      Object.keys(G.quests).forEach(function (id) {
        var qq = G.quests[id];
        if (qq.kind === 'road' && routed(id, qq.target)) finishQuest(id, 'The road is walked.');
        if (qq.kind === 'wake' && awake(qq.target)) finishQuest(id, byId[qq.target].name + ' is awake.');
        if (qq.kind === 'water' && waterOf(id) > 0) finishQuest(id, 'The water is kept.');
        if (qq.kind === 'store' && G.res.anna >= (qq.n || 0)) finishQuest(id, 'The granaries are full.');
      });
    }

    /* ---- the guide line: the game always says what it would do next ---- */
    function hint() {
      if (G.disp) return '<b>' + esc(byId[G.disp.a].name) + '</b> and <b>' + esc(byId[G.disp.b].name) +
        '</b> are quarrelling — enter either town and settle it (' + G.disp.left + (G.disp.left === 1 ? ' year' : ' years') + ' left).';
      var fading = SITES.filter(function (x) { return inEra(x) && G.sites[x.id].fade >= 0; })[0];
      if (fading) return 'The mist is over <b>' + esc(fading.name) + '</b> — route it, or hold a festival.';
      if (G.ev) return '<b>' + esc(byId[G.ev.id].name) + '</b> asks for grain — tap it (or press H) to help.';
      var dust = SITES.filter(function (x) { return inEra(x) && dusty(x.id); })[0];
      if (dust) return '<b>' + esc(dust.name) + '</b> is dusty and earning half — visit it, grow it, or build there.';
      /* "enter the city" only ever names a city that can be entered: a sleeping one cannot */
      var hero1 = SITES.filter(function (x) { var q2 = G.sites[x.id]; return inEra(x) && awake(x.id) && q2.hero && !q2.hero.used && !q2.hero.gone; })[0];
      if (hero1) return 'A great one waits in <b>' + esc(hero1.name) + '</b> — enter the city and ask for the deed.';
      var qid = Object.keys(G.quests).filter(function (id) { return awake(id); })[0];
      if (qid) return 'A scroll waits at <b>' + esc(byId[qid].name) + '</b> — enter the city and take the quest.';
      var hid2 = hiddenSites();
      /* an explorer leaves from an awake city — never send a child to do it from a sleeping one */
      if (hid2.length && !G.explorers.length &&
          SITES.some(function (x) { return inEra(x) && awake(x.id) && !isHer(x.id); }))
        return 'Somewhere out in the mist lies <b>' + (hid2.length === 1 ? 'one more place' : 'more of India') +
          '</b> — select a city and send an explorer (' + T.exploreCost + ' \ud83c\udf3e).';
      if (G.explorers.length) return 'Your explorer is out walking the mist — the fog opens where the lamp goes.';
      var zz = SITES.filter(function (x) { return onMap(x) && !awake(x.id); })[0];
      if (zz) {
        if (needsRoad(zz.id)) return 'Build a road toward <b>' + esc(zz.name) + '</b> — it sleeps under the mist.';
        if (G.res.katha >= wakeCost(zz.id)) return '<b>' + esc(zz.name) + '</b> ' + (connected(zz.id) ? 'is reached' : 'needs no road') +
          ' — wake it (' + (wakeCost(zz.id) ? wakeCost(zz.id) + ' \ud83d\udcdc' : 'free') + ').';
        return 'Earn stories to wake <b>' + esc(zz.name) + '</b> — quests and lean-season help pay best.';
      }
      var m3 = SITES.filter(function (x) { return inEra(x) && awake(x.id) && !isHer(x.id) && G.sites[x.id].lv >= 3 && !G.sites[x.id].mon; })[0];
      if (m3 && canPay(costOf(T.monCost[m3.era], 'monument')))
        return '<b>' + esc(m3.name) + '</b> could raise its monument — enter the city. Stone remembers.';
      var un = TECHS.filter(function (t) { return t.era <= G.era && !G.tech[t.id] && canPay(costOf(t.cost, 'tech')); })[0];
      if (un) return 'This age has ideas to learn. Open <b>Ideas</b> (' + esc(un.name) + ' is affordable).';
      if (canAdvance()) return 'The age is complete — press <b>Turn the age</b>.';
      if (G.era < ERAS.length - 1)
        return (ERAS[G.era].katha - Math.floor(G.res.katha)) + ' more \ud83d\udcdc to the next age — quest scrolls are the fastest way.';
      return 'Every lamp of this age burns. Grow the cities tall.';
    }

    /* ---- transient ui state (not saved) ---- */
    var sel = null, targeting = false, kbd = null, feed = '', feedCls = '', overlay = null, pause = false;
    var timer = null, dead = false;

    /* GOOD NEWS SOUNDS GOOD (sabhyata-master B4, D.1 #3). The game called its good news `warm`,
       and `warm` is what the host's quiz watcher read as a near-miss: every build, grow, monument
       and Undo played the app's WRONG sound and shook the city 183 px. Good news is `sab-good`. */
    function say(t, cls) {
      if (t) digest(t); feed = t; feedCls = cls === 'warm' ? 'sab-good' : (cls || ''); paintFeed(); }

    /* ================================================================
       RENDER — the board is drawn once; ticks only PATCH attributes.
       Rebuilding 20 nodes of SVG every second made older tablets sweat,
       and it also stole focus mid-keyboard-navigation, which broke the
       house keyboard rule in the ugliest possible way.
       ================================================================ */
    /* A PLACE ON THE MAP IS DRAWN IN SCREEN PIXELS. One group, set on the place and scaled by the
       inverse of the zoom (applyLabels), so a town, its name and its marks are the same size
       wherever you are standing: a town is a finger wide on a phone, and a name is 14px or more. */
    var CLOUDP = 'M-34 10a13 13 0 0 1 2-25.800A20 20 0 0 1 4-24a15 15 0 0 1 25 9.500A12.500 12.500 0 0 1 28 10z';
    function siteSVG(s) {
      var mk = function (cls, x, y, inner) { return '<g class="sab-mk ' + cls + '" style="display:none" transform="translate(' + x + ' ' + y + ')">' + inner + '</g>'; };
      var disc2 = function (c, d) { return '<circle r="13" fill="' + c + '"/>' + d; };
      return '<g class="sab-site" id="sab-' + s.id + '" data-sab="' + s.id + '" tabindex="-1" role="button" aria-label="' + esc(s.name) + '">' +
        '<g class="sab-in" transform="translate(' + s.x + ',' + s.y + ')">' +
        '<circle class="hit" r="30" cy="-10" fill="none"/>' +
        '<ellipse class="halo" cy="2" rx="38" ry="17"/>' +
        '<image class="sab-cityimg" href="' + (spOf('city1') || '') + '" x="-27" y="-40" width="54" height="46" preserveAspectRatio="xMidYMax meet"/>' +
        '<path class="mistv sab-mist" d="' + CLOUDP + '" fill="#DADDE4"/>' +
        mk('sab-qb', 24, -40, disc2('#C9B4FF', '<path d="M0-6.500v7" stroke="#14161A" stroke-width="3.400" stroke-linecap="round"/><circle cy="5.600" r="2" fill="#14161A"/>')) +
        mk('sab-db', -24, -40, disc2('#FFB08A', '<path d="M1.800-8.500L-5 1h4l-1 7.500L5-1.500H1.200z" fill="#14161A"/>')) +
        mk('sab-cb', -24, 6, disc2('#FFC233', '<path d="M-7-4l3.600 3L0-6.400 3.400-1 7-4 5.500 5h-11z" fill="#14161A"/>')) +
        /* THE MAP SHOWS A MONUMENT (sabhyata-master D.2 b): a star once it stands, the bamboo of a
           scaffold while it rises */
        mk('sab-mb monglyph', 26, 4, disc2('#FFC233', '<path d="M0-7.500l2.300 4.700 5.200.700-3.800 3.600.9 5.100L0 4.100l-4.600 2.500.9-5.100-3.800-3.600 5.200-.7z" fill="#14161A"/>')) +
        mk('sab-mbb monglyph', 26, 4, disc2('#FFFDF8', '<path d="M-5 6V-6M0 6V-7M5 6V-6M-7-2H7M-7 3H7" stroke="#8E6636" stroke-width="2.200" stroke-linecap="round" fill="none"/>')) +
        '<g class="sab-lab"><rect rx="10" height="25" y="-12.500"/><text text-anchor="middle" y="5.500">' + esc(s.name) + '</text></g>' +
        '</g></g>';
    }
    function routeSVG(r, i) {
      var a = byId[r[0]], b = byId[r[1]];
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - 24;   /* a gentle bow, like a road, not a wire */
      var d = 'M' + a.x + ' ' + a.y + ' Q' + mx + ' ' + my + ' ' + b.x + ' ' + b.y;
      /* A ROAD THAT IS CARRYING SOMETHING LOOKS LIKE IT. Carts already roll every route; the road
         that reaches a good a partner is asking for is laid in a warmer colour, so the ask is a
         thing you can see on the map instead of a line of text in a panel. */
      var asked = '';
      var wants = {};
      Object.keys(G.req || {}).forEach(function (pid) { wants[G.req[pid].want] = 1; });
      if (wants[goodOf(r[0])] || wants[goodOf(r[1])]) asked = ' asked';
      return '<path class="sab-bed" data-key="b' + i + '" d="' + d + '"/><path class="sab-route live' + asked +
        '" id="sabr-' + i + '" d="' + d + '"/>';
    }

    function board() {
      var terr = Object.keys(M.paths).map(function (c) {
        return '<path class="sab-terr" d="' + M.paths[c] + '"/>';
      }).join('');
      return '<svg viewBox="' + (M.viewBox || '0 0 1000 1100') + '" role="application" aria-label="Sabhyata board — the map of India">' +
        /* what lies round the land: sea in the south, and open ground fading into it in the north —
           one soft wash with no edge anywhere, because nothing outside this map is being drawn */
        '<defs><linearGradient id="sabsea" gradientUnits="userSpaceOnUse" x1="0" y1="330" x2="0" y2="640">' +
          '<stop class="sab-o1" offset="0"/><stop class="sab-o2" offset="1"/></linearGradient>' +
          '<radialGradient id="sabgrey"><stop offset="0" stop-color="#6E6B85" stop-opacity=".85"/><stop offset=".55" stop-color="#8A87A0" stop-opacity=".5"/><stop offset="1" stop-color="#8A87A0" stop-opacity="0"/></radialGradient>' +
          '<radialGradient id="sabhole"><stop offset=".58" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>' +
        '<rect class="sab-sea" x="-3000" y="-3000" width="7000" height="7100" fill="url(#sabsea)"/>' +
        /* one neutral wash for every state — terrain, not territory. Nothing here is
           interactive, nothing changes colour, no line is drawn inside it and none ever moves:
           the boundary rules are absolute, and this game keeps clear of them by construction. */
        '<g id="sab-terrg">' + terr + '</g>' +
        /* the rivers: smoothed polylines in the terrain layer — under the fog, over
           the wash, never interactive. A child who follows the Ganga finds Kashi. */
        '<g>' + (DATA.rivers || []).map(function (rv) {
          var d2 = 'M' + rv.p[0][0] + ' ' + rv.p[0][1];
          for (var ri = 1; ri < rv.p.length - 1; ri++) {
            var mx2 = (rv.p[ri][0] + rv.p[ri + 1][0]) / 2, my2 = (rv.p[ri][1] + rv.p[ri + 1][1]) / 2;
            d2 += ' Q' + rv.p[ri][0] + ' ' + rv.p[ri][1] + ' ' + mx2 + ' ' + my2;
          }
          var lp = rv.p[rv.p.length - 1];
          d2 += ' L' + lp[0] + ' ' + lp[1];
          return '<path class="sab-river" id="sabrv-' + esc(rv.n).replace(/\s+/g, '-') + '" d="' + d2 + '">' +
            '<title>' + esc(rv.n) + '</title></path>';
        }).join('') + '</g>' +
        /* the boats live UNDER the fog on purpose: a river the mist still holds
           carries its trade unseen, and clearing the fog reveals a world that
           was already moving — which is the truest thing this game says */
        '<g id="sab-boats"></g>' +
        /* THE FOG IS VISMRITI'S OWN. Undiscovered land sits under a grey veil with
           holes of clear light punched around every found place and every walking
           explorer — the world is revealed by going and looking, which is the whole
           point of the explorers. The mask is rebuilt each paint; twenty circles. */
        '<mask id="sabfog"><rect x="-3000" y="-3000" width="7000" height="7100" fill="#fff"/>' +
        '<g id="sab-fogholes"></g></mask>' +
        '<rect id="sab-fogrect" x="-3000" y="-3000" width="7000" height="7100" opacity=".62" ' +
          'mask="url(#sabfog)" pointer-events="none"/>' +
        /* Vismriti breathes: flat clouds that keep to the grey (paintFog), never over a found place */
        '<g id="sab-clouds" pointer-events="none"></g>' +
        '<g id="sab-mglows" pointer-events="none"></g>' +
        '<g id="sab-routes">' + G.routes.map(routeSVG).join('') + '</g>' +
        '<g id="sab-villages"></g>' +
        '<g id="sab-carts"></g>' +
        '<g id="sab-explorers"></g>' +
        '<g id="sab-sites">' + SITES.map(siteSVG).join('') + '</g>' +
        '<g id="sab-foe"></g>' +
        '<g id="sab-fx" pointer-events="none"></g>' +
        '</svg>';
    }

    /* ================================================================
       ZOOM AND PAN. The board is a viewBox window onto the 1000x1100
       map: the corner buttons (and + - 0 on a keyboard) step the zoom,
       drag to pan. A drag longer than a thumb-tremor swallows the click
       it ends with, so panning across a lamp does not select it.
       ================================================================ */
    var VZ = { x: 0, y: 0, w: 1000, h: 1100 };
    /* THE MAP OPENS ZOOMED TO YOUR WORLD, not to all of India — a fresh game is one
       lamp in the fog, and a whole-subcontinent view makes it a dot in a grey sea.
       Fit the found sites (plus a walking explorer) with generous margin; the whole
       map is one \u2302 away. */
    /* THREE LEVELS OF ZOOM, no in-between (the founder's spec): NEAR is one
       neighbourhood of lamps, REGION frames everything revealed so far, ALL is
       the whole subcontinent — mostly Vismriti's grey until you have earned it.
       The map opens at REGION and stays zoomed in; the buttons and the
       keyboard STEP between the levels instead of free-scaling, and the
       drag pan is fenced to the land you have revealed — the mist is not a
       place you can wander, only a place you can send explorers into. */
    var zlevel = 1;                       /* 0 near · 1 region · 2 all */
    /* THE WINDOW MATCHES THE BOX. The viewBox was always portrait (h = w*1.1),
       so on a wide desktop the map letterboxed into a narrow strip between
       grey gutters. At NEAR and REGION the window now takes the stage's own
       shape (clamped: never wider than 2:1, never taller than portrait), so
       the land fills the full width. ALL stays portrait — whole India is a
       portrait country. Phones compute >1.1 and clamp back to 1.1: unchanged. */
    /* THE GAME WINDOW (CSS: "THE GAME WINDOW"). On a wide landscape screen the board is
       the whole window and the HUD floats on it in two side columns and a top strip. The
       window then takes the stage's own shape at every zoom level, and what it FITS is
       not the stage but the clear ground between the columns — so at the opening view
       no panel lies on the country. */
    /* THE PHONE IS A GAME WINDOW TOO (CSS: "THE PHONE"). Below the landscape desktop the
       game used to be a page: header, title card, a two-row HUD, and a map in what was
       left. Selecting a city inserted its card ABOVE the map, the map dropped 260px, and
       the second tap of the double tap landed on empty country — on a phone a city could
       not be entered at all. Now every screen gets the whole window; `gm` is the phone's
       arrangement of it, the HUD a column at the top and a dock at the bottom. */
    var gw = false, gm = false, GW_TOP = 66, GW_BOT = 24;
    function gwSide() { return Math.round(Math.max(220, Math.min(310, (W.innerWidth || 1200) * 0.21))); }
    function gwSet() {
      var wrapEl = D.getElementById('sabwrap');
      if (!wrapEl) return;
      var iw = W.innerWidth || 0, ih = W.innerHeight || 1;
      gw = !dead;
      gm = gw && !(iw >= 900 && iw / ih >= 1.15);
      wrapEl.classList.toggle('gw', gw);
      wrapEl.classList.toggle('gm', gm);
      wrapEl.classList.toggle('novidya', !!G && !sysOn('vidya'));
      if (W.IND_DEMO) { wrapEl.style.top = '44px'; wrapEl.style.setProperty('--demo', '44px'); }      /* the sample child's own strip stays readable */
      D.body.classList.toggle('sab-mapfull', gw);
    }
    /* THE CLEAR GROUND: the part of the window no panel covers. On a wide screen it is
       between the two columns and under the beam, fixed numbers. On a phone the top
       column grows and shrinks with what Mithu is saying, and the chosen place's sheet
       rises over the bottom of the map — so there it is measured, every time. */
    function gwIns() {
      var st = D.getElementById('sab-stage');
      if (!st) return { l: 10, r: 10, t: 10, b: 90 };
      var sr = st.getBoundingClientRect(), I = { l: gm ? 8 : 16, r: gm ? 8 : 16, t: 10, b: gm ? 10 : 16 };
      /* the country starts under the bar: the board itself runs behind it, to the window's edge */
      var ba = D.querySelector('#sabwrap .sab-bar'); if (ba) I.t = Math.max(10, ba.getBoundingClientRect().bottom - sr.top + 10);
      var box = function (q) {
        var el = D.querySelector('#sabwrap ' + q), r = el && !el.hidden && el.getBoundingClientRect();
        return r && r.height && r.width ? r : null;
      };
      if (!gm) {
        var re = box('.sab-realm'), co = box('.sab-coach'), tn = box('#sab-turn');
        if (re || co) I.l = Math.max(re ? re.right : 0, co ? co.right : 0) - sr.left + 14;
        if (tn) I.r = sr.right - tn.left + 14;
        /* what is happening is told down the right side: its column is kept clear whether or not it is up now */
        I.r = Math.max(I.r, Math.min(300, sr.width * .2) + 16 + 12);
        return I;
      }
      ['#sab-turn', '#sab-tabs', '.sab-coach', '#sab-sheet'].forEach(function (q) {
        var r = box(q); if (r && r.top > sr.top + sr.height * .35) I.b = Math.max(I.b, sr.bottom - r.top + 8);
      });
      return I;
    }
    function gwFit(b) {
      var st1 = D.getElementById('sab-stage');
      var Wd = st1 ? st1.clientWidth : 0, Ht = st1 ? st1.clientHeight : 0;
      if (!Wd || !Ht) return;
      var I = gwIns(), aw = Math.max(160, Wd - I.l - I.r), ah = Math.max(160, Ht - I.t - I.b);
      var s = Math.min(aw / (b.x1 - b.x0), ah / (b.y1 - b.y0));
      VZ.w = Wd / s; VZ.h = Ht / s;
      VZ.x = (b.x0 + b.x1) / 2 - (I.l + aw / 2) / s;
      VZ.y = (b.y0 + b.y1) / 2 - (I.t + ah / 2) / s;
      /* said where a check can read it: the ground the map was fitted to */
      var wr = D.getElementById('sabwrap');
      if (wr) ['l', 'r', 't', 'b'].forEach(function (k) { wr.style.setProperty('--gw-' + k, Math.round(I[k]) + 'px'); });
    }
    /* the country's own box, read once off the paths it is drawn with, so the whole of it fills
       the ground it is given and none of the drawing's empty margin does */
    var landB = null;
    function landBox() {
      if (landB) return landB;
      var b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
      [].forEach.call(D.querySelectorAll('#sab-stage path.sab-terr'), function (el) {
        var q; try { q = el.getBBox(); } catch (e) { return; }
        if (!q || !q.width) return;
        b.x0 = Math.min(b.x0, q.x); b.y0 = Math.min(b.y0, q.y); b.x1 = Math.max(b.x1, q.x + q.width); b.y1 = Math.max(b.y1, q.y + q.height);
      });
      if (!(b.x1 > b.x0)) return { x0: 0, y0: 0, x1: 1000, y1: 1100 };
      return (landB = { x0: b.x0 - 12, y0: b.y0 - 12, x1: b.x1 + 12, y1: b.y1 + 12 });
    }
    function gwZoom(at) {
      if (zlevel === 2) { gwFit(landBox()); return; }
      var b = revealedBox(), cx, cy, r;
      if (zlevel === 0) {
        cx = at ? at.x : VZ.x + VZ.w / 2; cy = at ? at.y : VZ.y + VZ.h / 2; r = 150;
      } else {
        /* never closer than a region is: one lamp in the Rann is not a view of India */
        cx = (b.x0 + b.x1) / 2; cy = (b.y0 + b.y1) / 2;
        r = Math.max(260, (b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2);
        gwFit({ x0: cx - Math.max(260, (b.x1 - b.x0) / 2), y0: cy - Math.max(260, (b.y1 - b.y0) / 2),
                x1: cx + Math.max(260, (b.x1 - b.x0) / 2), y1: cy + Math.max(260, (b.y1 - b.y0) / 2) });
        return;
      }
      gwFit({ x0: cx - r, y0: cy - r, x1: cx + r, y1: cy + r });
    }
    function vasp() {
      if (gw) {
        var stg = D.getElementById('sab-stage');
        return stg && stg.clientWidth ? stg.clientHeight / stg.clientWidth : 0.6;
      }
      if (zlevel === 2) return 1.1;
      var st = D.getElementById('sab-stage');
      var w2 = st ? st.clientWidth : 0;
      if (!w2) return 1.1;
      return Math.max(0.5, Math.min(1.1, (W.innerHeight * 0.66) / w2));
    }
    function revealedBox() {
      var pts = SITES.filter(onMap).map(function (x) { return [x.x, x.y]; });
      G.explorers.forEach(function (ex) { pts.push([ex.x, ex.y]); });
      var fo = foe(); if (fo && byId[fo.id]) { var fz = foeSpot(fo); pts.push([fz[1], fz[2]]); }
      if (!pts.length) pts = [[500, 550]];
      var xs = pts.map(function (q2) { return q2[0]; }), ys = pts.map(function (q2) { return q2[1]; });
      var M2 = 150;                       /* breathing room past the last lamp */
      return { x0: Math.max(-60, Math.min.apply(0, xs) - M2),
               y0: Math.max(-60, Math.min.apply(0, ys) - M2),
               x1: Math.min(1060, Math.max.apply(0, xs) + M2),
               y1: Math.min(1160, Math.max.apply(0, ys) + M2) };
    }
    function zoomTo(level, at) {
      zlevel = Math.max(0, Math.min(2, level));
      if (gw) { gwZoom(at); vzClamp(); vzApply(); return; }
      if (zlevel === 2) { VZ = { x: 0, y: 0, w: 1000, h: 1100 }; vzApply(); return; }
      var b = revealedBox();
      var cx = at ? at.x : VZ.x + VZ.w / 2, cy = at ? at.y : VZ.y + VZ.h / 2;
      if (zlevel === 0) {
        VZ.w = 280;
      } else {
        var span = Math.max(b.x1 - b.x0 - 100, (b.y1 - b.y0 - 100) / vasp());
        VZ.w = Math.max(380, Math.min(1000, span + 180));
        cx = (b.x0 + b.x1) / 2; cy = (b.y0 + b.y1) / 2;
      }
      VZ.h = VZ.w * vasp();
      VZ.x = cx - VZ.w / 2; VZ.y = cy - VZ.h / 2;
      vzClamp(); vzApply();
    }
    /* region fit — the map's home framing; also called when explorers arrive
       somewhere new, but only while the player IS at region level, so a chosen
       near or all view is never yanked away mid-look */
    /* THE MAP OPENS ON THE MAP. It used to open at zlevel 1, framed on the handful of
       places found so far — which in the first age is one city in the Rann and reads as
       a picture of Gujarat rather than a game about India. A child cannot plan a road to
       somewhere they cannot see. Region framing still follows discoveries; it just no
       longer starts by throwing the country away. */
    function fitFound(force) {
      if (force || zlevel === 1) zoomTo(1);
    }
    function openFraming() {
      var b = revealedBox();
      zoomTo((b.x1 - b.x0) > 520 ? 1 : 2);
    }
    var rsTm = null, rsW = W.innerWidth;
    function onResize() {
      clearTimeout(rsTm);
      rsTm = setTimeout(function () {
        if (dead) return;
        var was = gw, wasM = gm; gwSet();
        /* a new width is a new screen, and the map is fitted to it; a phone's address bar sliding
           away only changes the height, and the map must not move for that */
        var wide = Math.abs(W.innerWidth - rsW) > 2; rsW = W.innerWidth;
        if (was !== gw || wasM !== gm || (gw && wide && zlevel)) zoomTo(zlevel); else { vzClamp(); vzApply(); }
      }, 200);
    }
    W.addEventListener('resize', onResize);
    var panning = null, swallowClick = false;
    /* THE INVERSE OF THE ZOOM — MEASURED, NOT ASSUMED.
       The first cut used VZ.w / 1000, which is the right answer only when the board is
       width-constrained. It is not: the map is 1000x1100 in a frame far wider than it
       is tall, so preserveAspectRatio fits it by HEIGHT and the pixels-per-unit come
       off VZ.h. Dividing by the wrong axis left the names still growing as you leaned
       in — 18px out, 48px in — with a scale attribute on every one of them that looked
       exactly right.

       So ask the element. `meet` scales by whichever axis binds, and the ratio between
       what binds now and what bound at the full view IS the number wanted, whatever
       shape the frame happens to be. */
    /* one map unit of the board's own drawing, in screen pixels, turned upside down: what a thing
       drawn in pixels is scaled by to stay that size at this zoom */
    function pxUnit() {
      var st = D.getElementById('sab-stage'), w = st ? st.clientWidth : 0;
      return w && VZ.w ? VZ.w / w : 1;
    }
    /* AND NAMES NEVER PILE UP. History clusters — Kashi and Pataliputra are twenty units apart —
       so every town is given its size from the room it has (never under 34px, never over 80), and
       each name takes the first free side of its own town: the side the data asks for, then under,
       over, right, left. Rank decides who chooses first: the place in hand, the one being warned
       about, then awake places, then the rest. A name with no free side waits until you lean in —
       it is never shortened and never shrunk, and the town is always still there to tap. */
    function applyLabels() {
      var k = pxUnit(), px = 1 / k, vis = [], i;
      var want = gm ? [44, 50, 58, 64] : [50, 62, 74, 80];
      SITES.forEach(function (s2) {
        if (!onMap(s2)) return;
        var g = D.getElementById('sab-' + s2.id); if (!g) return;
        var rank = sel === s2.id ? 0 : (G.warn && G.warn.id === s2.id) ? 1 : awake(s2.id) ? 2 : 3;
        vis.push({ s: s2, g: g, rank: rank, x: s2.x * px, y: s2.y * px, w: want[Math.min(3, G.sites[s2.id].zzz ? 0 : (G.sites[s2.id].lv || 1) - 1)] });
      });
      vis.forEach(function (a) {
        var near = 1e9;
        vis.forEach(function (b) { if (a !== b) near = Math.min(near, Math.hypot(a.x - b.x, a.y - b.y)); });
        a.w = Math.max(34, Math.min(a.w, near * 1.05)); a.h = a.w * .84;
        a.g.querySelector('.sab-in').setAttribute('transform', 'translate(' + a.s.x + ',' + a.s.y + ') scale(' + k.toFixed(4) + ')');
        var im = a.g.querySelector('.sab-cityimg');
        im.setAttribute('width', a.w.toFixed(1)); im.setAttribute('height', a.h.toFixed(1));
        im.setAttribute('x', (-a.w / 2).toFixed(1)); im.setAttribute('y', (6 - a.h).toFixed(1));
        a.g.querySelector('.halo').setAttribute('rx', (a.w * .62).toFixed(1));
        a.g.querySelector('.hit').setAttribute('r', Math.max(24, a.w * .56).toFixed(1));
        a.g.querySelector('.hit').setAttribute('cy', (-a.h * .35).toFixed(1));
      });
      var towns = vis.map(function (a) { return { a: a, l: a.x - a.w * .42, r: a.x + a.w * .42, t: a.y + 6 - a.h * .86, b: a.y + 6 }; });
      vis.sort(function (a, b) { return a.rank - b.rank; });
      var placed = [], X0 = VZ.x * px + 4, X1 = (VZ.x + VZ.w) * px - 4;
      vis.forEach(function (a) {
        var lab = a.g.querySelector('.sab-lab'), tx = lab.querySelector('text'), rc = lab.querySelector('rect');
        if (!a.g._w) { lab.style.display = ''; try { a.g._w = tx.getComputedTextLength(); } catch (e) {} a.g._w = a.g._w || a.s.name.length * 9; }
        var w = a.g._w + 18, H = 25, put = null;
        rc.setAttribute('width', w.toFixed(1)); rc.setAttribute('x', (-w / 2).toFixed(1));
        var at = { n: [0, 6 - a.h - 11], s: [0, 22], e: [a.w * .44 + w / 2 + 4, -a.h * .25], w: [-a.w * .44 - w / 2 - 4, -a.h * .25] };
        [a.s.lab || 'n', 's', 'n', 'e', 'w'].some(function (d) {
          var b = { l: a.x + at[d][0] - w / 2, r: a.x + at[d][0] + w / 2, t: a.y + at[d][1] - H / 2, b: a.y + at[d][1] + H / 2 };
          var hit = function (o) { return o.a !== a && !(o.r < b.l - 2 || o.l > b.r + 2 || o.b < b.t - 2 || o.t > b.b + 2); };
          if (placed.some(hit) || towns.some(hit)) return false;
          var off = Math.max(0, X0 - b.l) - Math.max(0, b.r - X1);      /* never half off the glass */
          if (off && (Math.abs(off) > w * .45 || (d !== 'n' && d !== 's'))) return false;
          if (off) { b.l += off; b.r += off; if (placed.some(hit) || towns.some(hit)) return false; }
          put = [at[d][0] + off, at[d][1]]; placed.push(b); return true;
        });
        if (!put && !a.rank) { put = at.s; placed.push({ l: a.x - w / 2, r: a.x + w / 2, t: a.y + 10, b: a.y + 35 }); }
        lab.style.display = put ? '' : 'none';
        if (put) lab.setAttribute('transform', 'translate(' + put[0].toFixed(1) + ' ' + put[1].toFixed(1) + ')');
      });
      var ks = k.toFixed(3), kin = D.querySelectorAll('#sab-explorers .k');
      for (i = 0; i < kin.length; i++) kin[i].setAttribute('transform', 'scale(' + ks + ')');
      var vl = D.querySelectorAll('#sab-villages .sab-vill');
      for (i = 0; i < vl.length; i++) vl[i].setAttribute('transform', vl[i].getAttribute('transform').replace(/scale\([^)]*\)/, 'scale(' + ks + ')'));
      live.movers.forEach(placeMover);
    }
    function vzApply() {
      var svg = D.querySelector('#sab-stage svg');
      if (svg) svg.setAttribute('viewBox', VZ.x.toFixed(1) + ' ' + VZ.y.toFixed(1) + ' ' + VZ.w.toFixed(1) + ' ' + VZ.h.toFixed(1));
      applyLabels();
    }
    function vzClamp() {
      VZ.h = VZ.w * vasp();
      if (gw) {
        /* the fence, measured against the clear ground: you can pan until the edge of
           what you have revealed reaches the edge of a column, and no further */
        var stc = D.getElementById('sab-stage');
        var Wc = stc ? stc.clientWidth : 0, Hc = stc ? stc.clientHeight : 0;
        if (!Wc || !Hc) return;
        var sc = Wc / VZ.w, Ic = gwIns();
        var bf = zlevel === 2 ? { x0: 0, y0: 0, x1: 1000, y1: 1100 } : revealedBox();
        var sl = Ic.l / sc, sr = (Wc - Ic.r) / sc, stp = Ic.t / sc, sbt = (Hc - Ic.b) / sc;
        if (sr - sl >= bf.x1 - bf.x0) VZ.x = (bf.x0 + bf.x1) / 2 - (sl + sr) / 2;
        else VZ.x = Math.max(bf.x0 - sl, Math.min(bf.x1 - sr, VZ.x));
        if (sbt - stp >= bf.y1 - bf.y0) VZ.y = (bf.y0 + bf.y1) / 2 - (stp + sbt) / 2;
        else VZ.y = Math.max(bf.y0 - stp, Math.min(bf.y1 - sbt, VZ.y));
        return;
      }
      /* the pan fence: at near and region the view stays over revealed land;
         only ALL roams the whole map */
      var bx = zlevel === 2 ? { x0: -60, y0: -60, x1: 1060, y1: 1160 } : revealedBox();
      if (VZ.w >= bx.x1 - bx.x0) VZ.x = (bx.x0 + bx.x1 - VZ.w) / 2;
      else VZ.x = Math.max(bx.x0, Math.min(bx.x1 - VZ.w, VZ.x));
      if (VZ.h >= bx.y1 - bx.y0) VZ.y = (bx.y0 + bx.y1 - VZ.h) / 2;
      else VZ.y = Math.max(bx.y0, Math.min(bx.y1 - VZ.h, VZ.y));
      /* a wide window centred on a western cluster can hang off the map
         sheet; slide it back over the land (never past the sheet's edges) */
      if (zlevel !== 2) {
        if (VZ.w < 1120) VZ.x = Math.max(-60, Math.min(1060 - VZ.w, VZ.x));
        if (VZ.h < 1220) VZ.y = Math.max(-60, Math.min(1160 - VZ.h, VZ.y));
      }
    }
    function vzPoint(e) {
      var svg = D.querySelector('#sab-stage svg'), r = svg.getBoundingClientRect();
      return { x: VZ.x + (e.clientX - r.left) / r.width * VZ.w,
               y: VZ.y + (e.clientY - r.top) / r.height * VZ.h };
    }
    /* ZOOM IS A DECISION, NOT A TWITCH. The wheel and the pinch used to
       step the level, and a trackpad scroll or a clumsy two-finger drag kept
       yanking the world nearer and farther mid-thought. Zooming now belongs
       to the + \u2212 \u2302 buttons (and their keyboard twins); the wheel
       scrolls the page like everywhere else, and any number of fingers on
       the map can only pan it.
       ================================================================ */
    /* A FINGER IS NOT A MOUSE. The drag used to be measured as the sum of every
       wobble, so a thumb resting on a lamp for a quarter-second "dragged" 9px and the
       tap was swallowed as a pan. It is the distance from where the finger landed now,
       and a finger is allowed more tremor than a mouse. */
    var lastPtr = 'mouse';
    function onPointerDown(e) {
      lastPtr = e.pointerType || 'mouse';
      var stage = D.getElementById('sab-stage');
      if (!stage || !stage.contains(e.target)) return;
      if (panning === null) panning = { id: e.pointerId, cx: e.clientX, cy: e.clientY,
                                        sx: e.clientX, sy: e.clientY, moved: 0,
                                        slop: lastPtr === 'mouse' ? 8 : 14 };
    }
    function onPointerMove(e) {
      if (!panning || e.pointerId !== panning.id) return;
      var svg = D.querySelector('#sab-stage svg'); if (!svg) return;
      var r = svg.getBoundingClientRect();
      var dx = (e.clientX - panning.cx) / r.width * VZ.w;
      var dy = (e.clientY - panning.cy) / r.height * VZ.h;
      panning.moved = Math.max(panning.moved, Math.abs(e.clientX - panning.sx) + Math.abs(e.clientY - panning.sy));
      panning.cx = e.clientX; panning.cy = e.clientY;
      if (panning.moved > panning.slop) {
        VZ.x -= dx; VZ.y -= dy; vzClamp(); vzApply();
        swallowClick = true;
      }
    }
    function onPointerUp(e) {
      if (panning && e.pointerId === panning.id) panning = null;
      if (!panning) setTimeout(function () { swallowClick = false; }, 0);
    }

    function shell() {
      settleAll(); resSign(ageNow());
      var snd = !(W.IND_SFX_MUTED && W.IND_SFX_MUTED()), si = W.IND_STAGE && W.IND_STAGE.icon;
      host.innerHTML = ico('<div class="sab-wrap" id="sabwrap">' +
        /* ONE BAND, THEN THE MAP. The band says where you are and what you have, and holds the way
           out; Mithu says the one next thing by the thumb, beside the one filled button. Everything
           else is behind the menu, and the map has every pixel that is left. */
        '<div class="sab-side">' +
        '<div class="sab-bar">' +
          '<button class="sab-exit" data-act="go" data-v="play" aria-label="Leave Sabhyata for Play">' + ic('close', 22) + '</button>' +
          /* TIME, SAID. Dates stay RANGES (docs/16 §3) — an interpolated single year would be a
             precision the evidence does not have — so the turn count carries the passing time. */
          '<div class="sab-era"><b id="sab-eraname"></b><span><i id="sab-eradate"></i><i class="tn"> · year <i id="sab-turnno">1</i></i></span></div>' +
          '<div class="sab-ages" id="sab-ages" role="img"></div>' +
          '<div class="sab-res" id="sab-res" aria-live="off"></div>' +
          '<span class="sab-gap"></span>' +
          '<div class="sab-tabs" id="sab-tabs">' +
            '<button class="sab-tab" data-sab-act="tabtech" id="sab-tabtech" aria-pressed="false" aria-label="Ideas — what this age can learn">' + ic('book', 24) + '<span>Ideas</span></button>' +
          '</div>' +
          '<div class="sab-globals">' +
            '<button class="sab-ib gx-snd" data-bz-act="sound" aria-label="' + (snd ? 'Turn sound off' : 'Turn sound on') + '">' + (si ? si[snd ? 'on' : 'off'] : ic(snd ? 'sound' : 'mute', 22)) + '</button>' +
            '<button class="sab-ib" id="sab-menu" aria-expanded="false" aria-label="More">' + ic('menu', 24) + '</button>' +
          '</div>' +
          /* the rest, folded away: opened by the menu, closed by anything else */
          '<div class="sab-more" id="sab-more" hidden>' +
            '<button class="sab-act txt" id="sab-tech">' + ic('book', 22) + 'Ideas</button>' +
            '<button class="sab-act txt" id="sab-world">' + ic('anchor', 22) + 'Sea roads</button>' +
            '<button class="sab-act txt" data-sab-act="digest">' + ic('list', 22) + 'Happenings</button>' +
            '<button class="sab-act txt" data-sab-act="timeline">' + ic('scroll', 22) + 'The ages</button>' +
            '<button class="sab-act txt" id="sab-undo" disabled>↶ Undo</button>' +
            '<button class="sab-act txt" id="sab-pause" aria-pressed="false">⏸ Pause</button>' +
            '<button class="sab-act txt" id="sab-restart">↺ Start again</button>' +
            '<select class="sab-speed" id="sab-speed" aria-label="How fast the world moves">' +
              SPEEDS.map(function (x) { return '<option value="' + x.id + '">' + x.name + '</option>'; }).join('') +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="sab-rail" id="sab-rail"></div>' +
        '<div class="sab-strip" id="sab-strip">' +
          '<div id="sab-report" class="sab-reportslot"></div>' +
          '<p class="sab-feed" id="sab-feed" aria-live="polite"></p>' +
        '</div>' +
        /* WHAT YOU HAVE, AT A GLANCE, where there is room for it: which places are awake, how big,
           and what each is making. A phone has the map itself and the place's own sheet. */
        '<div class="sab-realm" id="sab-realm" hidden></div>' +
        /* MITHU'S LINE. One suggestion, never a list — a list is another thing to read. */
        '<div class="sab-coach">' +
          '<div class="sab-zoom">' +
            '<button class="sab-btn" data-sab-act="zin" aria-label="Zoom in">' + ic('plus', 22) + '</button>' +
            '<button class="sab-btn" data-sab-act="zout" aria-label="Zoom out">' + ic('minus', 22) + '</button>' +
            '<button class="sab-btn z2" data-sab-act="zreset" aria-label="Whole map">' + ic('whole', 22) + '</button></div>' +
          '<div class="sab-now"><button class="sab-act txt" id="sab-adv" hidden></button>' +
            '<button class="sab-act" id="sab-next" aria-label="The next thing that needs you"></button></div>' +
          '<div class="sab-goal" id="sab-goal" role="status" aria-live="off"></div>' +
          '<div class="sab-advise"><button id="sab-advise" class="sab-advisebtn" data-sab-act="advise"></button></div>' +
          '<p class="sab-guide" id="sab-guide"></p>' +
        '</div>' +
        '<button class="sab-act txt go" id="sab-turn"></button>' +
        '</div>' +
        '<div class="sab-tray" id="sab-sheet" hidden></div>' +
        '<div class="sab-stage" id="sab-stage">' + board() +
          '</div>' +
        '<div id="sab-cityhost"></div>' +
        /* THE CARD HOST STANDS BESIDE THE MAP, NOT INSIDE IT (sabhyata-master D.1 #1): inside
           #sab-stage it was hidden with the map whenever a city was open, so every card opened in
           a city was a 0 × 0 box the game still believed was open. */
        '<div id="sab-ovhost"></div>' +
        /* the payoffs rise here, above everything a repaint replaces */
        '<div id="sab-floats" class="sab-floats" aria-hidden="true"></div>' +
        '<p class="sab-help" hidden>Tap a lamp, or move between them with the arrow keys — Enter chooses, ' +
          '<b>1–4</b> fire an action (<b>4</b> steps inside the city), <b>Esc</b> cancels, <b>P</b> pauses. ' +
          'Routes keep a place safe from the mist. ' +
          'Cities gather dust if nobody visits — and a monument, once raised, is never forgotten.</p>' +
        '</div>');
      gwSet();
      paintAll();
    }

    /* ---- patch painters ---- */
    var RES_NAME = { anna: 'Grain', kala: 'Craft', katha: 'Stories' };
    /* what one turn is worth to the whole realm: what every place makes, less what its people eat */
    /* a year's coins are said whole; only less than one keeps its tenth, so nothing says +0 */
    function aYear(n) { return Math.abs(n) >= 1 ? Math.round(n) : Math.round(n * 10) / 10; }
    function netOf() {
      var net = { anna: 0, kala: 0, katha: 0 };
      SITES.forEach(function (x) {
        if (!inEra(x)) return;
        var y = yieldOf(x);
        if (y) { net.anna += y.anna; net.kala += y.kala; net.katha += y.katha; }
        if (!G.sites[x.id].zzz) net.anna -= popOf(x.id) * T.eat;
      });
      return net;
    }
    /* the turn button says what the year will do — the same sum the chips show */
    function turnWill() {
      var net = netOf();
      return ['anna', 'kala', 'katha'].map(function (k) {
        var d = aYear(net[k]);
        return d ? '<span>' + (d > 0 ? '+' : '') + d + ICON[k] + '</span>' : '';
      }).join('') || '<span>one more year</span>';
    }
    function paintHud() {
      var e = ERAS[G.era];
      /* THE ALARM LIVES IN THE BAR. The feed is one line and the world keeps
         talking; a threat on its way must stay on screen until it lands, and
         tapping it takes you straight to the city that needs hands. */
      D.getElementById('sab-eraname').textContent = e.name;
      D.getElementById('sab-eradate').textContent = 'Age ' + (G.era + 1) + ' of ' + ERAS.length + ' · ' + e.dates;
      var tn = D.getElementById('sab-turnno');
      if (tn) tn.textContent = String(G.t + 1);
      var ag = D.getElementById('sab-ages');
      if (ag) {
        var past = G.ages || [];
        patch(ag, ERAS.map(function (_, i) {
          var rec = past.filter(function (a6) { return a6.era === i; })[0];
          var cls = rec ? (rec.good ? 'g' : 'q') : (i === G.era ? 'now' : '');
          return '<i class="' + cls + '"></i>';
        }).join(''));
        ag.setAttribute('aria-label', past.length + ' ages behind you, ' +
          past.filter(function (a7) { return a7.good; }).length + ' of them golden');
        /* and what this age is dedicated to, if anything */
        var dn2 = '';
        DEDS.forEach(function (d) { if (d.id === G.ded) dn2 = d.name; });
        ag.title = 'Score this age: ' + eraScore() + ' of ' + eraBar() +
          (dn2 ? ' · dedicated to ' + dn2 : '') + (G.dark ? ' · the last age was quiet, so this bar is lower' : '');
      }
      /* THE TURN BUTTON. In Sochna it is the only thing that moves the world, so it
         says what is still unanswered; on a live speed there is nothing to press and
         it steps one turn early for anyone who wants to hurry. */
      var tb = D.getElementById('sab-turn');
      if (tb) {
        var waiting = decisionList().length;
        patch(tb, '<span class="lbl">Next year<em>' + turnWill() + '</em></span>');
        tb.setAttribute('aria-label', 'Next year. It should bring ' + words(turnWill().replace(/<[^>]*>/g, '')).trim() + (waiting ? '. ' + waiting + ' waiting for you first' : ''));
        tb.disabled = !!(G.won || overlay);
        tb.title = turnMs() ? 'Go to the next year now' : 'The world waits — press to spend a year';
      }
      var sp = D.getElementById('sab-speed');
      if (sp && sp.value !== G.speed) sp.value = G.speed;
      var ub = D.getElementById('sab-undo');
      if (ub) ub.disabled = !canUndo();
      var nb = D.getElementById('sab-next');
      if (nb) {
        var nw = decisionList().length;
        nb.disabled = !nw;
        patch(nb, '<span>' + nw + ' waiting</span>' + ic('next', 20));
      }
      /* WORST FIRST, and only what is actually live */
      var rail = D.getElementById('sab-rail');
      if (rail) {
        var items = [], fo = foe();
        if (fo) items.push({ p: 0, k: 'foe:' + fo.at + ':' + fo.id, act: 'foe', t: foeName(fo) + ' · ' + nameOf(byId[fo.id]) + ' ' + foeLeft(fo) });
        if (G.warn && byId[G.warn.id]) {
          var dw = defenceOf(G.warn.id);
          /* SHORT ENOUGH TO READ AT A GLANCE. A rail row that wraps and then truncates
             mid-sentence ("Something comes to… Dholavira — 6 turns,") is worse than no
             row at all: it costs the board its space and still does not say the thing. */
          items.push({ p: 0, k: 'warn', go: G.warn.id,
            t: '⚠ ' + nameOf(byId[G.warn.id]) + ' · ' +
               Math.max(0, G.warn.at - G.t) + ' years · gate ' + dw.total });
        }
        if (G.disp) items.push({ p: 1, k: 'disp', go: G.disp.a,
          t: '⚡ ' + nameOf(byId[G.disp.a]) + ' & ' + nameOf(byId[G.disp.b]) + ' · a quarrel' });
        if (G.ev && byId[G.ev.id]) items.push({ p: 2, k: 'ev', go: G.ev.id,
          t: '🌾 ' + nameOf(byId[G.ev.id]) + ' · asking for grain' });
        Object.keys(G.req || {}).forEach(function (pid) {
          var pn2 = ''; PARTNERS.forEach(function (x) { if (x.id === pid) pn2 = x.name; });
          items.push({ p: 3, k: 'req:' + pid, go: null,
            t: '⚓ ' + pn2 + ' · ' + G.req[pid].want +
               (canSupply(G.req[pid].want) ? '' : ' (no road)') });
        });
        SITES.forEach(function (x) {
          if (!onMap(x) || !awake(x.id)) return;
          if (G.sites[x.id].fade >= 0)
            items.push({ p: 2, k: 'fade:' + x.id, go: x.id, t: '🌫 ' + nameOf(x) + ' · the mist' });
        });
        items = items.filter(function (i2) { return !(G.hushed || {})[i2.k]; })
                     .sort(function (a9, b9) { return a9.p - b9.p; }).slice(0, 4);
        patch(rail, items.map(function (i3) {
          return '<div class="sab-railrow p' + i3.p + (i3.act === 'foe' ? ' foe' : '') + '">' +
            '<button class="sab-railgo" data-sab-act="' + (i3.act || 'railgo') + '" data-g="' + (i3.go || '') + '">' +
            esc(i3.t) + '</button>' +
            '<button class="sab-railx" data-sab-act="hush" data-k="' + esc(i3.k) + '" aria-label="Dismiss">✕</button>' +
            '</div>';
        }).join(''));
        rail.hidden = !items.length;
      }

      /* THE REALM, AT A GLANCE. Every awake place, how big, and what it is actually
         making. Built from the same fields the city view reads -- nothing here is a
         second copy of the truth, and a row that says "nothing planned" is telling a
         child the one thing they could not otherwise learn without entering the city
         and looking. The sleeping places are a count, not a list: they are the game's
         subject, and naming them all would give away a map the mist is still keeping. */
      var realm = D.getElementById('sab-realm');
      if (realm) {
        var scoped = Object.keys(G.sites).filter(function (id5) { return byId[id5] && inScope(byId[id5]); });
        var ids = scoped.filter(awake);
        ids.sort(function (a1, b1) {
          if ((G.capital === a1) !== (G.capital === b1)) return G.capital === a1 ? -1 : 1;
          return (G.sites[b1].lv || 0) - (G.sites[a1].lv || 0);
        });
        var asleep = scoped.length - ids.length;
        patch(realm, '<p class="sab-realmhd">' + ids.length +
            (ids.length === 1 ? ' place awake' : ' places awake') + '</p>' +
          ids.map(function (id4) {
            var q4 = G.sites[id4], doing = '', idle = '';
            if (q4.mon || q4.monB) doing = 'raising a monument';
            else if (q4.plan && q4.plan.length) {
              var h4 = q4.plan[0];
              doing = h4.kind === 'monument' ? 'a monument, when it can'
                    : (BLD[h4.id] ? bldName(h4.id) : 'something');
              if (q4.plan.length > 1) doing += ' +' + (q4.plan.length - 1);
            } else { doing = 'nothing planned'; idle = ' idle'; }
            if (q4.fade >= 0) { doing = 'fading'; idle = ' idle'; }
            return '<button class="sab-realmrow' + idle + '" data-sab-act="railgo" data-g="' +
              esc(id4) + '" aria-label="' + esc(nameOf(byId[id4])) + ' — ' + esc(doing) + '">' +
              '<img src="' + (spOf('city' + Math.min(3, q4.lv || 1)) || '') + '" alt="">' +
              '<b>' + esc(nameOf(byId[id4])) + (G.capital === id4 ? ' \u2605' : '') + '</b>' +
              '<i>' + popOf(id4) + ' 👤</i>' +
              '<s>' + esc(doing) + '</s></button>';
          }).join('') +
          (asleep ? '<p class="sab-realmasleep">and ' + asleep +
            (asleep === 1 ? ' place still asleep in the mist' :
                            ' places still asleep in the mist') + '</p>' : ''));
        realm.hidden = !ids.length;
      }
      var av = D.getElementById('sab-advise');
      if (av) {
        var ad = advise();
        patch(av, '<img class="face" src="art/mithu.webp" alt=""><span class="tx"><b class="sab-doit">' + esc(ad.label) + '</b>' + esc(ad.why) + '</span><span class="ar">' + ic('next', 24) + '</span>');
        av.setAttribute('data-go', ad.go || '');
        av.setAttribute('aria-label', 'Mithu: ' + ad.why + ' Press to ' + ad.label.toLowerCase() + '.');
      }
      var gl = D.getElementById('sab-goal');
      if (gl) patch(gl, goalHTML());
      var rp = D.getElementById('sab-report');
      if (rp) patch(rp, reportHTML());
      /* WHAT THIS GAME HAS ON: the books a band or a chapter has not opened are not on the bar */
      [['[data-sab-act="tabtech"]', 'vidya'], ['#sab-tech', 'vidya'], ['[data-sab-act="world"]', 'sea'], ['#sab-world', 'sea']].forEach(function (pr) {
        D.querySelectorAll('#sabwrap ' + pr[0]).forEach(function (el2) { el2.hidden = !sysOn(pr[1]); });
      });
      var spd = D.getElementById('sab-speed');
      if (spd) spd.hidden = !!(G.camp || BAND === '4-7');
      /* the age grades the light on the land — one filter on the whole wash */
      var svgEl = D.querySelector('#sab-stage svg');
      if (svgEl) svgEl.setAttribute('class', 'sab-e' + G.era);
      var net = netOf();
      /* ==============================================================
         THE NUMBERS SAY WHICH ONE MOVED.
         ==============================================================
         There is plenty of ambient motion in this game already — walkers, smoke,
         a swaying tree — and almost none of it is FEEDBACK. Press Agla Saal, the
         core verb of the whole game, and three numbers quietly become three other
         numbers with nothing to say which, or by how much, or that anything
         happened at all. A turn that changes the world without acknowledging the
         press is a button a child stops trusting.

         So a chip that changed carries the delta for a moment and lifts. It is the
         cheapest possible version of the thing, and it is the difference between a
         turn landing and a turn being taken on faith. */
      var dl = (G.delta && G.delta.at === G.t) ? G.delta : null;
      var four = !campOff('goods');
      D.getElementById('sab-res').classList.toggle('four', four);
      patch(D.getElementById('sab-res'), ['anna', 'kala', 'katha'].map(function (k) {
        var d = aYear(net[k]), now = Math.floor(G.res[k]), moved = dl ? dl[k] : 0;
        var full = k === 'anna' && now >= storeCap();
        return '<button class="sab-chip' + (moved ? ' sab-moved' : '') + (full ? ' full' : '') + '" data-key="' + k + '" data-sab-act="resmean" data-k="' + k + '" aria-label="' + RES_NAME[k] + ': ' + now +
          ', ' + (d >= 0 ? '+' : '') + d + ' a year. What it is for">' + ICON[k] + now +
          '<small' + (d < 0 ? ' class="neg"' : '') + '>' + (d >= 0 ? '+' : '') + d + '</small>' +
          (k === 'anna' ? '<small class="cap">of ' + storeCap() + '</small>' : '') +
          (moved ? '<b class="sab-delta' + (moved > 0 ? '' : ' down') + '" data-key="d' + G.t + '">' + (moved > 0 ? '+' : '') + moved + '</b>' : '') + '</button>';
      }).join('') +
      /* KHUSHI ON THE BAR. Variety is a thing the realm can be short of, and a number the player
         cannot see is a rule they cannot play to. */
      (function () {
        if (!four) return '';   /* a chapter before the bazaar has no khushi to show */
        var w = khushiWant(), h = khushiHave(), r2 = restless();
        return '<button class="sab-chip' + (r2 ? ' sab-restless' : '') + '" data-sab-act="khushi" aria-label="Khushi: ' + h + ' of ' + w + ' — ' + (r2 ? 'restless' : 'content') + '">❤' + h + '/' + w + '<small>' + (r2 ? 'restless' : 'content') + '</small></button>';
      })());
      var adv = D.getElementById('sab-adv');
      /* SHOWN ONLY WHEN IT CAN BE PRESSED. It used to sit there greyed for most of
         every age — a permanent slot on a one-line bar, spent on something actionable
         perhaps twice an hour. */
      if (G.era < ERAS.length - 1 && canAdvance()) {
        adv.hidden = false;
        adv.disabled = false; adv.classList.toggle('same', ad.act === 'advance');
        patch(adv, '<span class="lbl">Turn the age<em>' + ERAS[G.era].katha + ' 📜</em></span>');
      } else adv.hidden = true;
    }
    var feedTm = null;
    function paintFeed() {
      var f = D.getElementById('sab-feed');
      if (f) {
        if (f._said !== feed) {               /* said once, then out of the way: Happenings keeps it */
          f._said = feed;
          var st5 = D.getElementById('sab-strip'); if (st5) st5.classList.remove('gone');
          clearTimeout(feedTm); feedTm = setTimeout(function () { var s6 = D.getElementById('sab-strip'); if (s6) s6.classList.add('gone'); }, 6500);
        }
        patch(f, esc(feed)); f.className = 'sab-feed ' + feedCls;
      }
    }
    function paintSite(s) {
      var g = D.getElementById('sab-' + s.id); if (!g) return;
      var q = G.sites[s.id], vis = onMap(s);
      g.style.display = vis ? '' : 'none';
      if (!vis) return;
      g.setAttribute('class', 'sab-site' +
        (q.zzz ? ' asleep' : (q.fade >= 0 ? ' fading' : '')) +
        (q.her ? ' hercity' : '') +
        (dusty(s.id) ? ' dustyv' : '') +
        (sel === s.id ? ' sel' : '') + (kbd === s.id ? ' kbd' : ''));
      g.setAttribute('tabindex', '0');
      g.setAttribute('aria-label', nameOf(s));
      var lbl = g.querySelector('text');
      if (lbl && lbl.textContent !== nameOf(s)) { lbl.textContent = nameOf(s); g._w = 0; }   /* the ages rename cities */
      /* the town grows on the land: hamlet, town, walled city — the one visual the whole game
         turns on, so it lives on the map itself (its size: applyLabels) */
      var img = g.querySelector('.sab-cityimg'), su = spOf('city' + (q.zzz ? 1 : Math.min(3, Math.max(1, q.lv))));
      if (img && su && img.getAttribute('href') !== su) img.setAttribute('href', su);
      var show = function (c, on) { var e2 = g.querySelector(c); if (e2) e2.style.display = on ? '' : 'none'; };
      show('.mistv', q.zzz || q.fade >= 0);
      g.querySelector('.mistv').setAttribute('opacity', q.zzz ? .92 : (Math.min(1, q.fade / T.fadeLen) * .9).toFixed(2));
      show('.sab-qb', G.quests[s.id]);
      show('.sab-db', inDispute(s.id));
      show('.sab-cb', G.capital === s.id);
      show('.sab-mb', q.mon);
      show('.sab-mbb', !q.mon && q.monB);
    }
    function paintFog() {
      var holes = D.getElementById('sab-fogholes');
      if (!holes) return;
      var pts = SITES.filter(onMap).map(function (x) { return [x.x, x.y]; });
      var out = pts.map(function (p) {
        return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="128" fill="url(#sabhole)"/>';
      });
      /* a road is a corridor of clear light for its whole length — with holes only at
         the towns, the middle of every route drowned in grey and "the roads have
         disappeared". Lines AND lights, as designed. */
      G.routes.forEach(function (r) {
        var a = byId[r[0]], b2 = byId[r[1]];
        var mx = (a.x + b2.x) / 2, my = (a.y + b2.y) / 2 - 24;
        pts.push([mx, my]);
        out.push('<path d="M' + a.x + ' ' + a.y + ' Q' + mx + ' ' + my + ' ' + b2.x + ' ' + b2.y +
          '" fill="none" stroke="#000" stroke-width="90" stroke-linecap="round"/>');
      });
      G.explorers.forEach(function (ex) {
        pts.push([ex.x, ex.y]);
        out.push('<circle cx="' + ex.x.toFixed(1) + '" cy="' + ex.y.toFixed(1) + '" r="88" fill="url(#sabhole)"/>');
      });
      out = out.concat(liveFogHoles());   /* a monument holds the mist further off (living cities) */
      patch(holes, out.join(''));
      /* the clouds keep to the grey: one stands wherever nothing has been found nearby */
      patch(D.getElementById('sab-clouds'), CLOUDS.filter(function (c) {
        return pts.every(function (p) { return Math.abs(p[0] - c[0]) > 215 || Math.abs(p[1] - c[1]) > 165; });
      }).map(function (c, i) {
        return '<g data-key="c' + c[0] + '" transform="translate(' + c[0] + ' ' + c[1] + ') scale(' + c[2] + ')"><g class="sab-cloud' + (i % 2 ? ' b' : '') + '"><path d="' + CLOUDP + '"/></g></g>';
      }).join(''));
    }
    var CLOUDS = [[300, 60, 2.400], [520, 170, 2.100], [700, 250, 2.700], [900, 310, 2.200], [430, 380, 2], [620, 440, 2.600], [820, 500, 2.100], [250, 640, 2.200], [470, 590, 2.400],
      [660, 660, 2.900], [880, 700, 2.300], [330, 800, 2.100], [540, 800, 2.200], [740, 860, 2.500], [420, 960, 2], [610, 1010, 2.300], [150, 250, 2.300], [90, 520, 2], [120, 860, 2.400], [930, 930, 2.200], [250, 1040, 2.100]];
    function paintExplorers() {
      var g = D.getElementById('sab-explorers');
      if (!g) return;
      var esp = spOf('explorer'), bp = buddyPiece(), k = pxUnit().toFixed(3);
      patch(g, G.explorers.map(function (ex, i) {
        /* the buddy IS the yatri — the tortoise walks India; a sacred or real companion travels
           alongside, never as the piece */
        var tales = bp && bp.tier === 'tales';
        var body = '<ellipse cy="1" rx="15" ry="6" fill="#FFC233"/>' +
          '<image href="' + (tales ? bp.src : esp) + '" x="-20" y="-42" width="40" height="44" preserveAspectRatio="xMidYMax meet"/>' +
          (bp && !tales ? '<circle r="13" cx="24" cy="-34" fill="#FFFDF8"/><image href="' + bp.src + '" x="14" y="-44" width="20" height="20"/>' : '');
        return '<g class="sab-exwalk" data-key="ex' + i + '" style="transition:transform ' + ((turnMs() || TICK_MS) / 1000) + 's linear;transform:translate(' +
            ex.x.toFixed(1) + 'px,' + ex.y.toFixed(1) + 'px)"><g class="k" transform="scale(' + k + ')">' + body + '</g></g>';
      }).join(''));
    }
    function paintRoutes() {
      var gEl = D.getElementById('sab-routes');
      if (gEl) patch(gEl, G.routes.map(routeSVG).join(''));
      paintLiveMap();   /* the movers re-find their roads (living cities) */
    }

    /* ================================================================
       ---- living cities ---- (sabhyata-master E.2, E.3, E.6 #13–#14)
       ================================================================
       THE LIVING BOARD. Carts work the roads in proportion to what each road carries,
       sails work a road between two ports, a monument glows and holds the mist back, and
       inside a built city every piece shows its state — just built, working, and a city
       that has grown. All presentation, never state: the same game plays underneath.

       ONE CLOCK. A single requestAnimationFrame with delta time moves the map's movers,
       and only while there is something to move and somebody to see it: a hidden tab, an
       open city, the Vidya panel, a paused world, reduced motion or Calm — no frame is
       asked for. Inside a city everything is CSS, and `.sab-still` stops all of it. Still,
       everything is still DRAWN: a cart parked mid-road is a road that carries something.

       NOTHING HERE TOUCHES A BOUNDARY. Movers ride the road the engine drew (`#sabr-i`),
       the glow is a circle round a monument, and the land's wash never moves. Every
       glyph is pointer-events:none and sits under the names, never over them.

       THE RIVERS STILL RUN QUIET (the founder's call): boats shuttling every river under
       the fog pulled the eye off the land and taught nothing, so `#sab-boats` stays empty.
       A sail rides only a road the child built between two ports — a sea road — and a
       port city keeps its one moored boat in its own painting. */
    var CALM = !!(opts && opts.calm), STILL = REDUCED || CALM;
    var LIVE_MAX = 24;                                   /* movers on the map, at most */
    var live = { raf: 0, last: 0, movers: [], sig: '', frames: 0 };
    function isPort(id) { return PORTS.indexOf(id) >= 0; }
    function seaRoad(r) { return isPort(r[0]) && isPort(r[1]); }
    /* WHAT A ROAD CARRIES, said as movers: one on any road between two living places, one
       more when the two make different things (the trade goodsReached counts), one more
       when a partner is asking for what it reaches or it serves the capital */
    function roadTraffic(r) {
      if (!awake(r[0]) || !awake(r[1])) return 0;
      var n = 1, ga = goodOf(r[0]), gb = goodOf(r[1]), wants = {};
      if (ga && gb && ga !== gb) n++;
      Object.keys(G.req || {}).forEach(function (pid) { wants[G.req[pid].want] = 1; });
      if (wants[ga] || wants[gb] || G.capital === r[0] || G.capital === r[1]) n++;
      return n;
    }
    /* every road gets its first mover before any road gets a second, so the cap never
       leaves a living road empty */
    function liveMovers() {
      var want = G.routes.map(roadTraffic), out = [], round, i;
      for (round = 0; round < 3; round++) {
        for (i = 0; i < want.length && out.length < LIVE_MAX; i++) {
          if (want[i] > round) out.push({ i: i, k: round, n: want[i], sea: seaRoad(G.routes[i]) });
        }
      }
      return out;
    }
    function moverSVG(m) {
      var sp = spOf('cart'), body;
      if (m.sea) {
        body = '<path d="M-17-4H17L11 5H-11Z" fill="#6B4A2E"/><path d="M0-4V-31" stroke="#4A3420" stroke-width="2.4"/><path d="M2-30V-7L18-8Z" fill="#FFFDF8"/>';
      } else if (sp) {
        body = '<image href="' + sp + '" x="-23" y="-22" width="46" height="25" preserveAspectRatio="xMidYMax meet"/>';
      } else {
        body = '<rect x="-12" y="-15" width="24" height="10" rx="3" fill="#8A5A34"/><circle cx="-5" cy="-3" r="4" fill="#4A3420"/><circle cx="6" cy="-3" r="4" fill="#4A3420"/>';
      }
      return '<g class="' + (m.sea ? 'sab-sail' : 'sab-cart') + '" data-i="' + m.i + '" data-k="' + m.k + '">' + body + '</g>';
    }
    /* a mover's place: u runs 0..2, out along the road and back (ping-pong) */
    function placeMover(m) {
      if (!m.path || !m.L) return;
      var p = m.u < 1 ? m.u : 2 - m.u, dir = m.u < 1 ? 1 : -1;
      var at = m.path.getPointAtLength(p * m.L);
      var ah = m.path.getPointAtLength(Math.min(m.L, Math.max(0, p * m.L + 3 * dir)));
      var face = ah.x - at.x >= 0 ? 1 : -1;
      var ks = pxUnit() * Math.max(.55, Math.min(1, .62 / pxUnit()));
      m.el.setAttribute('transform', 'translate(' + at.x.toFixed(1) + ' ' + at.y.toFixed(1) + ') scale(' + (face * ks).toFixed(3) + ' ' + ks.toFixed(3) + ')');
    }
    function paintLiveMap() {
      paintMonGlows();
      var g = D.getElementById('sab-carts'); if (!g || !G) return;
      var mv = liveMovers();
      var sig = mv.map(function (m) { return m.i + (m.sea ? 's' : 'c') + m.k + '/' + m.n; }).join(',') + '#' + G.routes.length;
      if (sig !== live.sig || live.g !== g) {   /* a new board is a new layer */
        /* a road keeps its movers where they were when another road is laid */
        var was = {};
        live.movers.forEach(function (m) { was[m.i + ':' + m.k] = m.u; });
        g.innerHTML = mv.map(moverSVG).join('');
        live.sig = sig; live.g = g;
        live.movers = mv;
        mv.forEach(function (m) {
          m.el = g.querySelector('[data-i="' + m.i + '"][data-k="' + m.k + '"]');
          /* still: parked, evenly along the road; moving: spread out and under way */
          m.u = STILL ? (m.k + 1) / (m.n + 1) : (was[m.i + ':' + m.k] != null ? was[m.i + ':' + m.k] : (m.k * 2 / m.n + (m.i * 0.37) % 1) % 2);
        });
      }
      /* the road paths are redrawn with every paint, so the movers re-find theirs */
      live.movers.forEach(function (m) {
        m.path = D.getElementById('sabr-' + m.i);
        m.L = m.path ? m.path.getTotalLength() : 0;
        m.period = Math.max(9000, m.L / 0.012);         /* about twelve map units a second */
        placeMover(m);
      });
      liveKick();
    }
    /* THE MONUMENT GLOWS ON THE MAP (E.3): a warm light round a site whose monument stands,
       breathing slowly (and standing still under reduced motion or Calm) — and the fog keeps
       its distance (liveFogHoles). Only ever a circle round a monument, never a region. */
    /* A MONUMENT GLOWS ONLY WHERE ONE STANDS — and never at a place the campaign will not make a
       monument of (a place of worship, Harmandir Sahib, the Taj: CAMP.noMonument), whatever a
       preset or an old save says about it */
    function liveMonStands(s) {
      var q = G.sites[s.id];
      if (!q || !q.mon || !onMap(s)) return false;
      if (G.camp) {
        var ch = campCh();
        if ((CAMP.noMonument || []).concat((ch && ch.noMonument) || []).indexOf(s.id) >= 0) return false;
      }
      return true;
    }
    function paintMonGlows() {
      var g = D.getElementById('sab-mglows'); if (!g) return;
      var mons = SITES.filter(liveMonStands);
      var sig = mons.map(function (s) { return s.id; }).join(',');
      if (g.getAttribute('data-sig') === sig) return;   /* repainting would restart the breath */
      g.setAttribute('data-sig', sig);
      g.innerHTML = (mons.length ? '<defs><radialGradient id="sabmglowg"><stop offset="0" stop-color="#ffe3a0" stop-opacity=".62"/>' +
        '<stop offset=".5" stop-color="#ffd37a" stop-opacity=".26"/><stop offset="1" stop-color="#ffd37a" stop-opacity="0"/></radialGradient></defs>' : '') +
        mons.map(function (s) {
          return '<circle class="sab-mglow" data-for="' + s.id + '" cx="' + s.x + '" cy="' + s.y + '" r="96" fill="url(#sabmglowg)"/>';
        }).join('');
    }
    function liveFogHoles() {
      return SITES.filter(liveMonStands).map(function (s) {
        return '<circle cx="' + s.x + '" cy="' + s.y + '" r="165" fill="#000"/>';
      });
    }
    function liveRunning() {
      return !STILL && !dead && !D.hidden && !!G && !G.won && !city && !techOpen && !pause && live.movers.length > 0;
    }
    function liveKick() {
      if (live.raf || !liveRunning()) return;
      live.last = 0;
      live.raf = requestAnimationFrame(liveTick);
    }
    function liveStop() {
      if (live.raf) cancelAnimationFrame(live.raf);
      live.raf = 0; live.last = 0;
    }
    function liveTick(ts) {
      live.raf = 0;
      if (!liveRunning()) { live.last = 0; return; }
      /* about thirty frames a second is plenty for a cart; the time between them is the step */
      if (live.last && ts - live.last < 32) { live.raf = requestAnimationFrame(liveTick); return; }
      var dt = live.last ? Math.min(120, ts - live.last) : 0;
      live.last = ts; live.frames++;
      for (var i = 0; i < live.movers.length; i++) {
        var m = live.movers[i];
        if (!m.el || !m.period) continue;
        m.u = (m.u + dt / m.period) % 2;
        placeMover(m);
      }
      live.raf = requestAnimationFrame(liveTick);
    }
    /* hidden = no frame asked for, and the city's CSS life holds where it stands */
    function liveVis() {
      try { host.classList.toggle('sab-hidden', !!D.hidden); } catch (e) {}
      if (D.hidden) liveStop(); else liveKick();
    }
    function liveStart() {
      try { host.classList.toggle('sab-still', STILL); } catch (e) {}
      D.addEventListener('visibilitychange', liveVis);
      liveKick();
    }
    function liveEnd() {
      liveStop();
      D.removeEventListener('visibilitychange', liveVis);
      try { host.classList.remove('sab-still'); host.classList.remove('sab-hidden'); } catch (e) {}
    }
    /* for tools/check-sabhyata.js: is the one clock running, and what does it move */
    W.__SABLIVE = function () {
      return { running: !!live.raf, still: STILL, frames: live.frames, movers: live.movers.map(function (m) {
        return { i: m.i, k: m.k, sea: m.sea, u: m.u }; }) };
    };

    /* event sparks at a point on the board — fire and forget, self-removing */
    /* ==================================================================
       SOUND — one short tone a verb, and nothing else
       ==================================================================
       Connecting two places is the core verb of this whole game and it felt like
       nothing: no weight, no confirmation, no difference between a road laid and a tap
       that missed. Synthesised rather than sampled on purpose — the corpus is already
       760MB of narration and art, and this needs no byte of it.

       It follows prefers-reduced-motion, because a child who has asked for less motion
       has usually asked for less of everything, and it is off until the first real tap
       so no page ever makes a noise a child did not ask for. */
    /* ONE SOUND PATH (games spec §1.5, sabhyata-master B5): the verbs' tones live in sfx.js now,
       so the one mute, Calm mode and the music's ducking apply. No private AudioContext. */
    function blip(kind) {
      if (REDUCED) return;
      try { if (W.IND_SFX) W.IND_SFX.play('sab-' + kind); } catch (e) {}
    }

    function fxAt(x, y, kind) {
      if (STILL) return;
      var g = D.getElementById('sab-fx'); if (!g) return;
      var el = D.createElementNS('http://www.w3.org/2000/svg', 'g');
      el.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + (pxUnit() * 1.500).toFixed(3) + ')');
      var out = '', i;
      if (kind === 'utsav' || kind === 'glory') {
        for (i = 0; i < 6; i++) {
          out += '<g transform="translate(' + (((i * 37) % 52) - 26) + ',0)">' +
            '<circle class="sab-diya" r="3.2" fill="' + (kind === 'glory' ? '#ffe9a8' : '#ffd76e') +
            '" style="animation-delay:' + (i * 0.14) + 's"/></g>';
        }
        out += '<circle class="sab-ringfx" r="18"/>';
      } else if (kind === 'mist') {
        out = '<path class="sab-swirl" d="' + CLOUDP + '" fill="#B9BEC9"/>';
      } else {  /* grow */
        out = '<circle class="sab-ringfx" r="18"/>';
      }
      el.innerHTML = out;
      g.appendChild(el);
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3400);
    }
    /* the pill helper: icon chip, word with the cost tucked under it — and an
       optional waiting-count badge. Compact on purpose: every verb fits one bar. */
    function tile(act, icon, name, cost, opts) {
      opts = opts || {};
      return '<button class="sab-act' + (opts.go ? ' go' : '') + '" data-sab-act="' + act + '"' +
        (opts.attrs || '') + (opts.disabled ? ' disabled' : '') +
        (cost ? ' aria-label="' + name + ' — ' + cost + '"' : '') + '>' +
        (opts.badge ? '<span class="sab-badge' + (opts.hot ? ' hot' : '') + '">' + opts.badge + '</span>' : '') +
        '<span class="sab-tico">' + (icon.charAt(0) === '<' ? icon : ic(icon, 28)) + '</span>' +
        '<span class="lbl">' + name + (cost ? '<em>' + cost + '</em>' : '') + '</span>' +
        '</button>';
    }

    function paintSheet() {
      var sh = D.getElementById('sab-sheet');
      if (!sh) return;

      /* IN THE CITY, THE ROW BECOMES THE CITY'S OWN NAV: the way back, and a tile
         for each thing waiting inside — the same list the Enter badge counted. */
      if (city) { sh.hidden = true; patch(sh, ''); return; }   /* a city is its own window, with its own way out */

      var wr3 = D.getElementById('sabwrap'); if (wr3) wr3.classList.toggle('picked', !!sel);
      if (!sel) { sh.hidden = true; patch(sh, ''); return; }
      var s = byId[sel], q = G.sites[sel];
      var b = [];
      b.push('<div class="sab-who"><b>' + esc(nameOf(s)) + '</b><span>' +
        (q.her ? 'a remembered city — its monument keeps its story'
               : q.zzz ? 'asleep under the mist'
               : ICON[YIELD[s.kind]] + ' level ' + q.lv +
                 (G.capital === sel ? ' · the capital' : '') +
                 (q.mon ? ' · \u2605 its monument stands: this city never fades' : q.monB ? ' · its monument is rising' : '') +
                 (connected(sel) ? ' · on a route' : ' · alone') +
                 (q.dry > 0 ? ' · drought, the rains hold off' : '') +
                 (dusty(sel) ? ' · dusty' : '') +
                 (inDispute(sel) ? ' · in a quarrel' : '')) +
        (targeting ? ' — now choose the other end of the road' : '') + '</span></div>');
      if (q.her) {
        b.push(tile('city', 'lamp', 'Visit the memory', '', { go: true }));
      } else if (q.zzz) {
        /* the dead end the explorer walked into: a found, sleeping city offered only
           Wake — which needs a road — and no way to build one. Roads are undirected,
           so the sleeping town can start its own: Reach it, then Wake it. */
        b.push(tile('route', 'road', 'Reach it', costStr(costOf({ kala: T.routeCost }, 'route'))));
        b.push(tile('yields', 'book', 'Why?', 'where the numbers come from', true));
        b.push(tile('wake', 'sun', 'Wake', needsRoad(sel) ? 'needs a road' : wakeCost(sel) ? wakeCost(sel) + ' 📜' : 'free',
          { go: true, disabled: needsRoad(sel) }));
      } else {
        if (sysOn('road')) b.push(tile('route', 'road', 'Road', costStr(costOf({ kala: T.routeCost }, 'route'))));
        if (sysOn('utsav')) b.push(tile('utsav', 'lamp', 'Festival',
          G.utsav > 0 ? G.utsav + (G.utsav === 1 ? ' year' : ' years') : utsavCost().anna + ' \ud83c\udf3e + ' + utsavCost().kala + ' \ud83d\udee0\ufe0f',
          { disabled: G.utsav > 0 }));
        /* No Enter-city button ON A DESKTOP: the city itself is the button. Double-click
           it, or press Enter with it selected. A tile that says "enter the thing you
           just tapped" is a tile that should not exist — where there is a mouse.
           ON A PHONE IT MUST EXIST. A double tap is invisible until somebody tells you,
           and a city a child cannot find the door to is a game with no inside. So the
           phone's sheet leads with the door, the full width of the thumb. */
        var waiting = cityJobsWaiting(sel).length;
        /* AND ON A DESKTOP TOO (E.6 #10): the double-click was a door nobody was told about */
        if (sysOn('city'))
          b.splice(1, 0, '<button class="sab-enter" data-sab-act="city">' +
            '<span class="sab-tico">' + ic('temple', 28) + '</span>' +
            '<span class="lbl">Enter ' + esc(nameOf(byId[sel])) +
              (waiting ? '<em>' + waiting + (waiting === 1 ? ' thing waits' : ' things wait') + ' inside</em>'
                       : inDispute(sel) ? '<em>a quarrel waits inside</em>' : '') + '</span>' +
            ic('next', 28) + '</button>');
        if (hiddenSites().length && sysOn('explore'))
          b.push(tile('explore', 'run', 'Explorer', T.exploreCost + ' \ud83c\udf3e'));
        /* THE REALM GROWS BY TOWNS: a grown city founds a village on open land nearby */
        if (sysOn('buildings') && q.lv >= 2 && villageRoom(sel) > 0) {
          var vc = costOf(VILLAGE_COST, 'building');
          b.push(tile('village', 'temple', 'Found a village', canPay(vc) ? costStr(vc) : shortOf(vc), { go: canPay(vc) }));
        }
      }
      b.push('<button class="sab-act sq" data-sab-act="close" aria-label="Close">' + ic('close', 20) + '</button>');
      sh.hidden = false; patch(sh, b.join(''));
    }
    /* hint() MERGES INTO MITHU (master C.4 #2): the line under him is no longer a second
       opinion — it says what his tap will do, so the two can never disagree again */
    function paintGuide() {
      var el = D.getElementById('sab-guide');
      if (el) { var ad = advise(); patch(el, 'Next: <b>' + esc(ad.label) + '</b> — ' + esc(ad.short || '')); }
    }
    function paintAll() {
      resSign(ageNow());
      paintHud(); SITES.forEach(paintSite); paintRoutes(); paintVillages(); paintFog(); paintExplorers(); paintFoe();
      paintSheet(); paintFeed(); paintGuide();
      /* which names are worth showing changes when a place wakes or is selected, not
         only when the view moves — so the declutter runs on every repaint too */
      applyLabels();
      /* the campaign's next beat, riddle or ending, whenever the screen is free for it */
      campStep();
    }

    /* ================================================================
       THE CITY, FROM INSIDE. Tap "Enter the city" and the board gives way
       to the town itself: what stands at this level (the works, the real
       ones), the place's own telling to re-read, and whichever folk has a
       scroll. This panel is where carry and riddle quests are resolved —
       the ones that need a decision, not a road.
       ================================================================ */
    var city = null;       /* site id when inside a city */
    var riddleWrong = false, riddleMiss = null;
    /* A RIDDLE TEACHES (games spec §2.1 item 3, sabhyata-master B2/B3/E13): the question is shown,
       ONE try scores, and a miss shows the answer with the line it came from, then waits for Aage.
       It used to show "A question, traveller…" and three options, let a child guess until right,
       and pay in full for the guessing. */
    function missCard(m, act) {
      return '<div class="gm-miss sab-miss" role="status"><b>Not quite.</b> The answer: <span class="gm-ans">' +
        esc(m.ans) + '</span>' + (m.src ? '<p class="gm-teach">From ' + esc(m.src) + '</p>' : '') +
        '<button class="sab-btn go gm-aage" data-sab-act="' + act + '">Aage \u2192</button></div>';
    }
    var quiz = null;       /* { at: gurukul city, of: city the question is about } */

    /* the riddle's options are shuffled by a per-city seed so the right answer's
       POSITION never leaks; the right answer's TEXT the child earned from the
       fact card when the city woke. */
    function askList(s) { return [s.ask].concat(s.asks || []); }
    function riddleOptions(s, qi) {
      var o = askList(s)[qi || 0].o.slice(), seed = s.name.length * 7 + s.x + (qi || 0) * 131;
      for (var i = o.length - 1; i > 0; i--) {
        var j = Math.floor((seed = (seed * 9301 + 49297) % 233280) / 233280 * (i + 1));
        var t = o[i]; o[i] = o[j]; o[j] = t;
      }
      return o;
    }

    /* THE CITY TAKES THE WINDOW, so the page behind it must not scroll under it; the map is hidden
       while you are inside. Autofocus runs on the way IN only: refocusing on every repaint threw
       keyboard users back to the top button. The town's canvas outlives every repaint (data-keep). */
    var cityOpened = false, cityReturnY = 0;
    function paintCity() {
      var hostEl = D.getElementById('sab-cityhost'), stage = D.getElementById('sab-stage'), open = !!city, keepY = W.scrollY;
      stage.style.display = open ? 'none' : '';
      patch(hostEl, open ? cityHTML(city) : '');
      try { D.body.classList.toggle('sab-full', open); } catch (e0) {}
      mountTown();
      if (open && cityOpened) W.scrollTo(0, keepY);
      if (open && !cityOpened) {
        cityOpened = true; cityReturnY = keepY;
        var f = hostEl.querySelector('.sab-leave'); if (f) f.focus({ preventScroll: true });
      }
      if (!open && cityOpened) {
        cityOpened = false; hold = null; curs = null;
        /* walking out shows you the map, deliberately */
        requestAnimationFrame(function () { var st3 = D.getElementById('sab-stage'); if (st3) st3.scrollIntoView({ block: 'nearest' }); });
      }
    }
    function findKhazana() {
      if (!city || G.tre[city]) return;
      var tz = (DATA.treasures || {})[city];
      if (!tz) return;
      G.tre[city] = true; G.score += 30; G.res.katha += 20;
      /* no coin here: one pay door, for learning (games spec §1.2) */
      var tzs = byId[city];
      fxAt(tzs.x, tzs.y, 'glory');
      showOverlay('<div class="mono">A treasure, found</div>' +
        '<h3>' + esc(tz.name) + '</h3><p>' + esc(tz.what) + '</p>' +
        '<p class="sab-gain">+20 \ud83d\udcdc</p>' +
        '<details class="sab-know"><summary>Know more</summary><p>' + esc(tz.src) + '</p></details>' +
        '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Into the pothi</button></div>');
      say('Treasure! ' + tz.name + ' found at ' + nameOf(tzs) + '.', 'warm');
      paintCity();
    }

    /* ---- THE VIDYA PANEL: the tech tree, two doors an era ---- */
    var techOpen = false;
    function techHTML() {
      /* A LOCKED THING IS SHOWN, NOT HIDDEN — the same rule the build shelf already
         follows. A tree whose branches appear only once you can afford them is a list
         with extra steps; seeing what the plough leads to is most of why a child
         wants the plough. So everything in this age and the next is on screen, and
         what is locked says what would open it. */
      var rows = TECHS.slice().filter(function (t) { return doorShown('doors', t.id); })
        .sort(function (a, b) { return a.era - b.era; }).map(function (t, i2, arr) {
        if (t.era > G.era + 1) return '';
        /* THE AGE IS THE RUNG, so the ladder has to be visible as one. A flat column of
           twenty-three rows with "after Iron Tools" written on some of them is an
           annotated list; item 23 asked for a tree, and this is where it was owed. */
        var head = (i2 === 0 || arr[i2 - 1].era !== t.era)
          ? '<div class="sab-rung' + (t.era > G.era ? ' next' : '') + '">' +
            esc(ERAS[t.era] ? ERAS[t.era].name : 'Age ' + (t.era + 1)) +
            (t.era > G.era ? ' \u00b7 not yet' : '') + '</div>'
          : '';
        var have = !!G.tech[t.id], c = techCost(t);
        var soon = t.era > G.era;
        var shut = !soon && !techOpenFor(t);
        var va = artOf('vidya-' + t.id);
        var busy = G.proj && G.proj.id === t.id;
        var eu = eurekaPct(t);
        /* a thing that waits on another sits under it and hangs off it: the
           relationship is the point, and a sentence is the weakest way to draw one */
        return head + workCard(have ? 'built' : busy ? 'now atwork' : 'now', soon || shut, va ? '<img class="sab-vthumb" src="' + va + '" alt="">' : '<span class="mk">' + (have ? ic('tick', 22) : '?') + '</span>',
          t.name, t.what,
          (soon ? '<span class="sab-need">next age</span>'
                : shut ? '<span class="sab-need">after ' + esc(techMissing(t).join(' and ')) + '</span>' : '') +
          (!have && !soon && !shut && eu ? '<span class="sab-eu">⚡ you already know ' +
             Math.round(eu * 100) + '% of this — ' + eurekaCount(t.boost.of) + ' built</span>' : ''),
          busy ? '<span class="sab-projbar" style="--pc:' + (projPct() * 100).toFixed(1) + '%"><i></i><b>at work · ' + Math.round(projPct() * 100) + '%</b></span>'
            : have ? '' : soon || shut ? ''
            : '<button class="sab-btn" data-sab-act="tech" data-t="' + t.id + '"' +
            (canPay(c) && !G.proj ? '' : ' disabled') + '>' + costStr(c) + '</button>');
      }).join('');

      /* ---- RITI: the second tree ---- */
      var ritiRows = RITI.slice().filter(function (r) { return !campOff('riti') && doorShown('ritiDoors', r.id); })
        .sort(function (a, b) { return a.era - b.era; }).map(function (r, i3, arr3) {
        if (r.era > G.era + 1) return '';
        var rhead = (i3 === 0 || arr3[i3 - 1].era !== r.era)
          ? '<div class="sab-rung' + (r.era > G.era ? ' next' : '') + '">' +
            esc(ERAS[r.era] ? ERAS[r.era].name : 'Age ' + (r.era + 1)) +
            (r.era > G.era ? ' \u00b7 not yet' : '') + '</div>'
          : '';
        var have = !!(G.riti || {})[r.id], soon = r.era > G.era;
        var shut = !soon && !ritiOpenFor(r);
        var c = costOf(r.cost, 'riti');
        var card = POL_BY[r.gives] || {};
        return rhead + workCard(have ? 'built' : 'now', soon || shut, '<span class="mk">' + (have ? ic('tick', 22) : ic('scroll', 22)) + '</span>', r.name, r.what,
          '<span class="sab-opens">opens “' + esc(card.name || '') + '”</span>' +
          (soon ? '<span class="sab-need">next age</span>'
                : shut ? '<span class="sab-need">after ' + esc(ritiMissing(r).join(' and ')) + '</span>' : ''),
          have || soon || shut ? '' :
            '<button class="sab-btn" data-sab-act="riti" data-r="' + r.id + '"' + (canPay(c) ? '' : ' disabled') + '>' + costStr(c) + '</button>');
      }).join('');

      /* ---- THE SLOTS. Swapping is free; the cost was the custom, not the card. ---- */
      var open = polOpen();
      var slots = '';
      var n = polSlots(), i;
      for (i = 0; i < n; i++) {
        var inSlot = (G.pol || [])[i];
        var card2 = POL_BY[inSlot];
        slots += '<div class="sab-slot">' +
          '<b>' + (card2 ? esc(card2.name) : 'empty') + '</b>' +
          (card2 ? '<span>' + esc(card2.what) + '</span>' +
                   '<button class="sab-btn" data-sab-act="polclear" data-s="' + i + '">take out</button>'
                 : '<span>Slot ' + (i + 1) + ' — put a custom to work.</span>') +
          '<div class="sab-polpick">' + open.filter(function (pid3) {
            return pid3 !== inSlot && doorShown('pols', pid3);
          }).map(function (pid3) {
            var cd = POL_BY[pid3] || {};
            return '<button class="sab-btn" data-sab-act="pol" data-p="' + pid3 + '" data-s="' + i + '"' +
              ' title="' + esc(cd.what || '') + '">' + esc(cd.name || pid3) + '</button>';
          }).join('') + '</div></div>';
      }
      /* SUTRAS — the threads through the ages, drawn as malas filling bead by
         bead. Only threads the player has actually met appear: an arc is a
         discovery, not a checklist handed out in advance. */
      var threads = (DATA.sutras || []).map(function (t3) {
        var got = t3.beats.filter(function (_, bi) { return G.sutra[t3.id + ':' + bi]; }).length;
        if (!got) return '';
        var whole = got === t3.beats.length;
        return workCard(whole ? 'built' : 'now', false, '<span class="mk">' + (whole ? ic('tick', 22) : got) + '</span>', t3.name, whole ? 'the mala is complete' : got + ' of ' + t3.beats.length + ' beads met',
          '<span class="sab-beads">' + t3.beats.map(function (_, bi) { return '<i' + (G.sutra[t3.id + ':' + bi] ? ' class="on"' : '') + '></i>'; }).join('') + '</span>', '');
      }).join('');
      var H = function (t, sub) { return '<h4 class="sab-vh">' + t + '</h4>' + (sub ? '<p class="sab-vsub">' + sub + '</p>' : ''); };
      return '<div class="sab-city vidya" data-key="vidya" role="dialog" aria-label="Ideas — what the age knows">' +
        '<div class="chead"><button class="sab-leave" data-sab-act="techclose" aria-label="Back to the map">' + ic('back', 24) + '</button><h3>Ideas</h3>' +
        '<span class="sab-gap"></span><span class="sab-chip" data-key="ck">' + ICON.katha + Math.floor(G.res.katha) + '</span></div>' +
        H('What the age knows how to do', 'Learning is vidya in Hindi. Build the thing first and the idea comes quicker.') +
        '<div class="sab-works">' + rows + '</div>' +
        /* a chapter that has not opened Riti shows only its Vidya doors (E2) */
        (campOff('riti') ? '' :
        H('Riti — how your realm does things') +
        '<div class="sab-works">' + ritiRows + '</div>' +
        H('In force', polSlots() + ' slot' + (polSlots() > 1 ? 's' : '') + ', and swapping costs nothing.') +
        '<div class="sab-slots">' + slots + '</div>') +
        (threads ? H('Sutras', 'The threads through the ages.') + '<div class="sab-works">' + threads + '</div>' : '') +
        (function () {
          var tot = Object.keys(DATA.treasures || {}).length;
          if (!tot || campOff('khazana')) return '';   /* the khazana hunt is free play's (master F) */
          return H('Treasures: ' + Object.keys(G.tre || {}).length + ' of ' + tot + ' treasures found', 'Every living city hides one real thing. A patient eye catches the glint.');
        })() + '</div>';
    }
    function workCard(cls, shut, mark, name, what, extra, foot) {
      return '<div class="sab-work ' + cls + (shut ? ' sab-shut' : '') + '"><div class="top">' + mark + '<span><span class="nm">' + esc(name) + '</span><span class="wh">' + esc(what) + '</span>' + extra + '</span></div>' + foot + '</div>';
    }
    var techOpened = false;
    function paintTech() {
      var hostEl = D.getElementById('sab-cityhost');
      var stage = D.getElementById('sab-stage');
      stage.style.display = (techOpen || city) ? 'none' : '';
      if (techOpen) patch(hostEl, techHTML()); else if (!city) patch(hostEl, '');
      var tt = D.getElementById('sab-tabtech');
      if (tt) tt.setAttribute('aria-pressed', String(!!techOpen));
      if (techOpen) D.body.classList.add('sab-full'); else if (!city) D.body.classList.remove('sab-full');
      if (techOpen && !techOpened) {
        techOpened = true;
        var f = hostEl.querySelector('.sab-leave'); if (f) f.focus({ preventScroll: true });
      }
      if (!techOpen) techOpened = false;
    }

    /* ---- overlays: fact cards, era cards, endings, resume ---- */
    var ovN = 0;
    function showOverlay(html, kind) {
      overlay = html;
      if (!html) { openPiece = null; openCall = null; }
      ovN++;
      var pt9 = D.querySelector('#sabwrap .sab-petals'); if (pt9) pt9.parentNode.removeChild(pt9);
      var h2 = D.getElementById('sab-ovhost');
      /* a card that opens on a picture keeps it apart from its words, so a phone on its side can
         set them beside each other and the button is never under the fold */
      var pic = html && html.match(/^(<img class="sab-cardart[^>]*>|<div class="sab-panelart[^>]*><img[^>]*><\/div>)/);
      patch(h2, html ? '<div class="sab-over' + (kind ? ' ' + kind : '') + '" data-key="ov"><div class="sab-card' +
          (/sab-lampmap/.test(html) ? ' w2' : /sab-camphead|sab-beat|sab-ropts/.test(html) ? ' w1' : '') + (pic ? ' pic' : '') +
          '" data-key="c' + ovN + '" role="dialog" aria-modal="true">' + (pic ? pic[1] + '<div class="sab-cbody">' + html.slice(pic[1].length) + '</div>' : html) + '</div></div>' : '');
      if (html) {
        var sc = h2.firstChild; if (sc) sc.scrollTop = 0;
        var f = D.querySelector('#sab-ovhost .sab-btn'); if (f) f.focus({ preventScroll: true });
      }
    }

    /* ================================================================
       ACTIONS
       ================================================================ */
    /* SOME VERBS ARE THE REALM'S, NOT A PLACE'S. act() requires a selected lamp, which
       is right for grow and route and wrong for the sea roads: the world is not
       somewhere on the map. act2 reaches the same dispatcher without pretending a
       city is selected. */
    function act2(name) {
      var el = D.createElement('button');
      el.setAttribute('data-sab-act', name);
      D.getElementById('sabwrap').appendChild(el);
      el.click(); el.remove();
    }

    /* WHAT THIS GAME HAS ON (sysOn): a verb the band or the chapter has not opened yet says so,
       kindly, instead of doing half of something */
    var ACT_SYS = { explore: 'explore', grow: 'grow', utsav: 'utsav', route: 'road', wake: 'wake', city: 'city' };
    function act(name) {
      if (!sel || G.won) return;
      var s = byId[sel], q = G.sites[sel];
      if (ACT_SYS[name] && !sysOn(ACT_SYS[name])) {
        say(G.camp ? 'Not in this chapter — Mithu will open that later.' : 'That waits for an older player.', '');
        return;
      }
      if (name === 'close') { sel = null; targeting = false; paintAll(); return; }
      if (name === 'city' && q.her) {
        /* a heritage city opens as a remembrance, not a to-do list */
        showOverlay('<div class="mono">A remembered city</div>' +
          '<h3>' + esc(nameOf(s)) + '</h3>' +
          (artOf(sel) ? '<img class="sab-cardart" src="' + artOf(sel) + '" alt="">' : '') +
          '<p>' + esc(factFor(s)) + '</p>' +
          '<p class="tiny">The ages turned and its people walked on — but ' +
          (q.mon ? 'its monument still stands, and stone remembers: +1 📜 each year, forever.'
                 : 'its stones still hold the story.') + '</p>' +
          '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Leave a lamp</button></div>');
        return;
      }
      if (name === 'city' && !q.zzz) {
        if (city !== sel) { hold = null; curs = null; G.kitTab = null; G.callAt = null; G.callsOpen = false; }
        city = sel; riddleWrong = false; riddleMiss = null;
        touch(sel); paintCity(); return;
      }
      if (name === 'village') { var vr0 = foundVillage(sel); if (vr0) say('A village waits — ' + vr0 + '.', ''); return; }
      if (name === 'explore' && !q.zzz) {
        var hid = hiddenSites();
        if (!hid.length) return say('There is nothing left unfound in this age.', '');
        if (G.res.anna < T.exploreCost) return say('An explorer needs provisions — ' + T.exploreCost + ' grain for the road.', '');
        /* the explorer walks toward the NEAREST unfound place; where they arrive is
           discovered, and the fog opens along their path as they go */
        var near = null, best = 1e9;
        hid.forEach(function (t2) {
          var dx = t2.x - s.x, dy = t2.y - s.y, d2 = dx * dx + dy * dy;
          if (d2 < best) { best = d2; near = t2; }
        });
        pay({ anna: T.exploreCost }); G.score += 10; touch(sel);
        G.explorers.push({ from: sel, target: near.id, x: s.x, y: s.y, sp: Math.sqrt(best) / 3 });
        say('An explorer sets out from ' + s.name + ', lamp in hand, into the mist.', 'warm');
      }
      if (name === 'grow' && !q.zzz && !q.ask && q.lv < T.maxLevel) {
        kitOf(sel);
        var gcost = growCostOf(sel), cost = gcost.anna || 0, earned = prosFull(sel);
        if (G.res.anna < cost) return say('Not enough grain yet — ' + shortOf(gcost) + '. Or build: a full prosperity meter grows the city for free.', '');
        undoPoint(); if (cost) pay({ anna: cost });
        blip('grow'); q.lv++; G.score += 10; touch(sel);
        if (earned) say(nameOf(s) + ' earned its growth — everything built here made it prosper.', 'warm');
        fxAt(s.x, s.y, 'grow');
        /* AND IT GROWS SOMEWHERE. The level is the reward; the direction is the decision, and it is
           asked on the picture of the city itself. Ground a hard season took back simply returns. */
        if ((q.grown || []).length >= q.lv - 1) { syncBld(sel); say(nameOf(s) + ' takes back the ground it lost.', 'warm'); }
        else { q.ask = 1; hold = null; curs = null; G.kitTab = null; if (city !== sel && sysOn('city')) { act('city'); return; } }
        if (city === sel) paintCity();
      }
      if (name === 'route') {
        if (!canPay(costOf({ kala: T.routeCost }, 'route'))) return say('Roads take craft. Grow a craft town, or wait for the workshops.', '');
        targeting = true; say('Choose where the road from ' + s.name + ' should go.', '');
      }
      if (name === 'utsav' && G.utsav <= 0) {
        if (G.res.anna < utsavCost().anna || G.res.kala < utsavCost().kala)
          return say('A festival needs both grain and craft — the whole village brings something.', '');
        pay(utsavCost());
        G.res.katha += T.utsavKatha; G.utsav = utsavCdNow(); G.score += 15; touch(sel);
        if (G.camp) (G.camp.utsav || (G.camp.utsav = {}))[sel] = G.t + 1;   /* where the chapter's festival was held */
        SITES.forEach(function (t) { var w = G.sites[t.id]; if (w.fade >= 0) { w.fade = -1; w.idle = 0; } });
        fxAt(s.x, s.y, 'utsav');
        say('Festival at ' + s.name + '! Songs carry far — the mist pulls back from every fading lamp.', 'warm');
        var uq = G.quests[sel];
        if (uq && uq.kind === 'utsav') finishQuest(sel, 'The whole town danced.');
      }
      if (name === 'wake' && q.zzz) {
        if (needsRoad(sel)) return say(s.name + ' needs a road first — a story has to travel to be heard.', '');
        if (G.res.katha < wakeCost(sel)) return say((G.sites[sel].deep ? 'This one has slept through an age and asks more — ' : '') +
          'Not enough stories yet. Helping a town earns them, and so does a festival.', '');
        pay({ katha: wakeCost(sel) }); deed('wake'); G.sites[sel].deep = 0;
        G.sites[sel].litAt = G.t; blip('wake');    /* for the replay */ q.zzz = false; kitOf(sel); q.fade = -1; q.idle = 0; q.neg = 0; G.score += 25;
        fxAt(s.x, s.y, 'utsav');
        say(s.name + ' wakes!', 'warm');
        /* in a chapter, the guide's own card tells the place as it wakes — not twice */
        var told = G.camp && (campCh().beats || []).some(function (b5) { return b5.on === 'awake:' + sel; });
        if (!q.seen && told) q.seen = true;
        if (!q.seen) { q.seen = true;
          showOverlay(cardArt(sel, 'woke') +
            '<h3 class="sab-woke">' + lampSVG(true, 46) + '<span>' + esc(s.name) + ' is awake</span></h3>' +
            factHTML((refLine(sel + '.fact') || {}).badge, factFor(s), (s.sources || []).join(' · ')) +
            '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Onward</button></div>', 'story'); }
      }
      paintAll(); maybeEnd();
    }

    function tryRoute(target) {
      var a = sel, b = target;
      if (!a || a === b || !onMap(byId[b])) return;
      if (routed(a, b)) { targeting = false; return say('That road is already walked.', ''); }
      var rc = costOf({ kala: T.routeCost }, 'route');
      if (!canPay(rc)) { targeting = false; return say('Not enough craft for this road.', ''); }
      pay(rc); deed('road'); blip('road'); G.routes.push([a, b]); G.score += 15;
      targeting = false; touch(a); touch(b);
      var q = G.sites[a]; q.idle = 0; if (q.fade >= 0) q.fade = -1;
      var p = G.sites[b]; p.idle = 0; if (p.fade >= 0) p.fade = -1;
      say('A road now runs between ' + byId[a].name + ' and ' + byId[b].name + '. Connected places thrive.', 'warm');
      paintAll(); paintFog();
    }

    /* ==================================================================
       THE AGE IS JUDGED BEFORE THE NEXT ONE BEGINS
       ==================================================================
       This is the one screen the game was most missing. The advance used to hand over an
       aha card and move on, so nothing ever said what the last five hundred years had
       been like, and the arc a child had actually lived was invisible. */
    function ageVerdict(after) {
      var sc = eraScore(), bar = eraBar(), good = sc >= bar;
      var name = ERAS[G.era].name;
      var lines = Object.keys(G.deeds || {}).map(function (k) {
        var d = DEED_BY[k]; if (!d) return '';
        return '<li><b>' + G.deeds[k] + ' ×</b> ' + esc(d.what) + ' <span>' + (d.n * G.deeds[k]) + '</span></li>';
      }).filter(Boolean).join('');
      /* record it, so the timeline can be drawn from what really happened */
      if (!G.ages) G.ages = [];
      G.ages.push({ era: G.era, name: name, score: sc, bar: bar, good: good });
      G.dark = !good;
      G.deeds = {};

      if (!good) {
        G.ded = null;
        showOverlay('<div class="mono">Andhera — a thin age</div>' +
          '<h3>' + esc(name) + ' passes quietly</h3>' +
          '<ul class="sab-log">' + (lines || '<li>very little was done</li>') + '</ul>' +
          '<p>' + sc + ' against ' + bar + '. The mist moves a little faster for a while — ' +
          '<b>and the next age asks less of you</b>, so a quiet age is where a great one starts. ' +
          'Nothing has been lost that cannot be woken.</p>' +
          '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">On, then</button></div>');
        if (after) after();
        return;
      }
      showOverlay('<div class="mono">Swarna yug — a golden age</div>' +
        '<h3>' + esc(name) + ' will be remembered</h3>' +
        '<ul class="sab-log">' + lines + '</ul>' +
        '<p>' + sc + ' against ' + bar + '. Choose what this age is remembered FOR — ' +
        'it holds for the whole of the next one.</p>' +
        '<div class="sab-ropts">' + DEDS.map(function (d) {
          return '<button class="sab-btn sab-ropt" data-sab-act="dedicate" data-d="' + d.id + '"><span><b>' + esc(d.name) + '</b><small>' + esc(d.what) + '</small></span></button>';
        }).join('') + '</div>');
      if (after) after();
    }

    /* WHICH CITIES THE NEXT AGE WILL FOLD (sabhyata-master B1). The rule said "two full ages
       behind" and the code folded ONE behind: turning the first age folded every first-age city,
       left the child with no living city and no explorer, and the next age's places could never
       be found — the game could not be finished. Now: only cities TWO or more ages behind fold,
       and never the last living one. advance() and the warning before it read this one list. */
    function foldPlan(eraAfter) {
      var plan = [];
      SITES.forEach(function (s) {
        var q = G.sites[s.id];
        if (!q || q.zzz || q.her || q.mon || (s.renames && s.renames.length) ||
            s.era > eraAfter - 2 || G.capital === s.id) return;
        plan.push(s);
      });
      var living = SITES.filter(function (s) { var q = G.sites[s.id]; return q && !q.zzz && !q.her && plan.indexOf(s) < 0; });
      if (!living.length && plan.length) {
        /* keep the strongest of them awake: the most grown, then the best connected */
        plan.sort(function (a, b) { return (G.sites[b.id].lv - G.sites[a.id].lv) || (reach(b.id).length - reach(a.id).length); });
        plan.shift();
      }
      return plan;
    }
    var advAsked = false;
    function advance() {
      if (!canAdvance() || fight) return;
      if (bigWaits()) { arrive(true); return; }   /* no age turns before its battle */
      /* SAY IT BEFORE IT HAPPENS: a city about to become a memory is named, with the one thing
         that would keep it (a monument), and the child chooses — never a trap sprung after */
      var plan = foldPlan(G.era + 1);
      if (plan.length && !advAsked) {
        advAsked = true;
        showOverlay('<h3>The age is ready to turn</h3><p>' + plan.map(function (s) {
            return '<b>' + esc(nameOf(s)) + '</b>';
          }).join(', ') + (plan.length === 1 ? ' will become a memory' : ' will become memories') +
          ' when it turns — its people walk to the nearest living town. A monument keeps a city awake for ever.</p>' +
          '<div class="row"><button class="sab-btn go" data-sab-act="advgo">Turn the age</button>' +
          '<button class="sab-btn" data-sab-act="advno">Not yet</button></div>');
        return;
      }
      advAsked = false;
      pay({ katha: Math.min(ERAS[G.era].katha, Math.max(0, Math.floor(G.res.katha))) });
      ageVerdict();
      var aha = ERAS[G.era].aha;
      var AHA_ART = ['vidya-iron', 'vidya-script', 'vidya-zero', 'vidya-monsoon',
                     'vidya-paper', 'vidya-charkha', 'vidya-chahbagh', 'vidya-ship',
                     'vidya-railway', 'vidya-swadeshi', 'vidya-samvidhan', 'vidya-khula'];
      var ea = artOf(AHA_ART[G.era]);
      G.era++; G.score += 50;
      goalInit(true);                 /* the new age names its own pressure and clock */
      if (marchOn()) { march().t0 = G.t; march().n = 0; march().foe = null; }
      void ea;
      var next = ERAS[G.era];
      /* no coin for a new age: one pay door, and it is for learning (games spec §1.2) */

      /* THE AGE TURNS OVER THE CITIES TOO. One full age behind, an awake city
         folds into memory: the rains move, the rivers shift, the roads go
         elsewhere — its people walk to the nearest living neighbour, which
         grows, and its monument keeps shining forever. Capitals are exempt
         (some places are carried), and NOTHING here is a war: the causes are
         the ages themselves, which is the truth of most of these cities. */
      var folded = [];
      /* three things carry a city across the ages: its MONUMENT (raised stone is never forgotten),
         its CONTINUITY (a city with later names, like Kashi-Banaras-Varanasi, never stopped being
         lived in), and the CROWN (the capital is carried). Everything else, two full ages behind,
         folds gently into memory — and never the last living city (foldPlan). */
      foldPlan(G.era).forEach(function (s) {
        var q = G.sites[s.id];
        q.her = true; q.fade = -1; q.idle = 0; q.neg = 0; q.dry = 0;
        if (G.quests[s.id]) delete G.quests[s.id];
        if (q.hero) q.hero.gone = true;
        /* the people walk to the nearest living city, and it grows */
        var near = null, best = 1e9;
        SITES.forEach(function (o) {
          var qo = G.sites[o.id];
          if (o.id === s.id || !qo || qo.zzz || qo.her || !found(o.id)) return;
          var dx = o.x - s.x, dy = o.y - s.y, d2 = dx * dx + dy * dy;
          if (d2 < best) { best = d2; near = o; }
        });
        if (near && G.sites[near.id].lv < T.maxLevel) { var qn = kitOf(near.id); qn.lv++; if ((qn.grown || []).length < qn.lv - 1) townFillsIn(near.id); syncBld(near.id); }
        folded.push({ from: s, to: near });
      });
      settleAll();   /* what each city's buildings give is read again for the new age, at once */
      /* names change with the age — the city is the same city */
      var renamed = [];
      SITES.forEach(function (s) {
        (s.renames || []).forEach(function (r) { if (r.era === G.era && found(s.id)) renamed.push(s); });
      });

      var lines = '';
      if (folded.length) {
        lines += '<p class="tiny">' + folded.map(function (f) {
          return 'The ages turn at <b>' + esc(f.from.name) + '</b> — its people walk to ' +
            (f.to ? '<b>' + esc(nameOf(f.to)) + '</b>' : 'the living towns') +
            (G.sites[f.from.id].mon ? ', and its monument keeps telling its story' : '') + '.';
        }).join(' ') + '</p>';
      }
      if (renamed.length) {
        lines += '<p class="tiny">' + renamed.map(function (s) {
          return '<b>' + esc(s.name) + '</b> now answers to <b>' + esc(nameOf(s)) + '</b> — the city is the same city.';
        }).join(' ') + '</p>';
      }
      showOverlay((ea ? '<img class="sab-cardart" src="' + ea + '" alt="">' : '') +
        '<h3>' + esc(aha.title) + '</h3><p>' + esc(aha.text) + '</p>' +
        '<p><b>' + esc(next.name) + '</b> · ' + esc(next.dates) + '<br>' + esc(next.note) + '</p>' + lines +
        '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Begin</button></div>');
      say('New places wait under the mist. Reach them.', 'mist');
      paintAll();
    }

    /* ================================================================
       THE MARCH (docs/35; owner, 25 Dec 2026: "there was no battle no build up nothing … getting boring")
       ================================================================
       Every age of the long game has a danger you can see coming and a battle you fight yourself, in your own city. A small
       one early on (a hungry herd, or a few grey scouts), then the age's own battle, and after that another small one every
       few years. It walks across the map for three years first, the bell says how far off it is, and what will help is a list
       whose ticks change the battle. An age never turns before its battle. Every enemy is a herd or the Forgetting: nobody's
       ancestors. Nothing is random, nothing is lost for good, and a chapter of the campaign keeps its own dangers. */
    var fight = null, MLEAD = 3, NG = W.IND_NAGAR || {};
    function marchOn() { return !!(W.IND_NAGAR_NIGHT && NG.WATCH) && !G.camp && !G.won && !W.__SAB_PEACE; }   /* the last is a check's, for a check about something else */
    function march() { return G.march || (G.march = { t0: G.t, n: G.t > 0 ? 1 : 0, old: G.t > 6 ? 1 : 0, last: 0, done: {}, foe: null, held: 0 }); }
    function foe() { return marchOn() && march().foe || null; }
    function marchTo(not) {
      var L = SITES.filter(function (x) { return found(x.id) && awake(x.id) && !isHer(x.id) && inScope(x); }).sort(function (a, b) { return liveKit(b.id).length - liveKit(a.id).length || a.id.localeCompare(b.id); });
      return L.length > 1 && L[0].id === not && liveKit(L[1].id).length > 2 ? L[1] : L[0] || null;
    }
    /* a save that is already in its second age and never met the gate meets it first */
    function bigEra() { var m = march(); return G.era === 1 && m.done[0] == null ? 0 : G.era; }
    function standOpen(a) { var d = (NG.STANDS || {})[a]; return !!d && (!d.needs_review || !!d.open || !!(W.IND_STORE && W.IND_STORE.loadDevice && W.IND_STORE.loadDevice('tester', false) === true)); }
    /* the ages with a battle of their own: which stand in data-nagar.js, and what the long game says round it */
    var OWN = {
      rain: { a: 2, make: 'IND_NAGAR_STAND2', name: 'The great rain', card: 'n2/storm', after: 'n2/morning', to: 'A storm is coming to {c}', p: 'Seven days of it, the old people say, like the rain in the story of Braj. You will be the one who digs.', no: 'Not today', left: 'You listened to the rain from indoors', kept: ' in, and dry', won: 'these seven days', icon: '⛈️' },
      river: { a: 3, make: 'IND_NAGAR_STAND3', name: 'An army from the west', card: 'n3/river', after: 'n3/west', to: 'An army is coming to the river', p: 'Seleucus has marched it a very long way. You will stand in its road with the king, and then the two of you will talk.', no: 'Not today', left: 'The king stood at the river without you', kept: ' stores full', won: 'these three days', icon: '🐘' },
      lake: { a: 4, make: 'IND_NAGAR_STAND4', iron: 1, name: 'Grey Army', card: 'n4/king', after: 'n4/lake', no: 'Not tonight', left: 'The king rode without you', kept: ' lamps kept', won: 'this night' },
      lights: { a: 8, make: 'IND_NAGAR_STAND8', name: 'Grey ships', card: 'n8/night', after: 'n8/morning', to: 'Grey ships are coming to the sea fort', p: 'Nobody is aboard them. You will stand on the wall of Sindhudurg, with the lamps, and the fishing boats are still out.', no: 'Not tonight', left: 'The lamps burned without you', kept: ' lamps kept', won: 'these five nights', icon: '⛵' },
      herd5: { a: 5, make: 'IND_NAGAR_STAND5', name: 'A herd in the rice', card: 'n5/night', after: 'n5/morning', to: 'There are elephants in the rice at {c}', p: 'A herd has come out of the forest to eat, and nobody wants to hurt them. Rudrama Devi has ridden out. A herd runs from her horse, and you decide where the horse goes.', no: 'Not today', left: 'They ate well', kept: ' fields kept', won: 'these five evenings', icon: '🐘' },
      song: { a: 6, make: 'IND_NAGAR_STAND6', name: 'A mist', card: 'n6/night', after: 'n6/morning', to: 'A mist is coming to the roofs of Delhi', p: 'It creeps from roof to roof, and where it goes people forget their songs. Amir Khusrau is still awake, and so are you.', no: 'Not tonight', left: 'Delhi slept badly', kept: ' lamps kept', won: 'these five nights', icon: '🎶' },
      walk: { a: 11, make: 'IND_NAGAR_STAND11', name: 'The walk to the sea', card: 'n11/night', after: 'n11/morning', to: 'A long line of people is coming past {c}', p: 'They are walking to the sea to pick up salt, which the law forbids. They will not push, and they will not hit back. You have the drum, and with it you keep them in step.', no: 'Not today', left: 'They walked on without you', kept: ' lamps kept', won: 'these five days', icon: '🥁' },
      wheat: { a: 12, make: 'IND_NAGAR_STAND12', name: 'The wheat that stands', card: 'n12/night', after: 'n12/morning', to: 'The wheat at {c} lies flat', p: 'The ears are so full of grain that the tall stems cannot carry them. M. S. Swaminathan and his team have many kinds of wheat, and each has something good in it. You have five harvests to bring the good things together.', no: 'Not today', left: 'The wheat fell again', kept: ' lamps kept', won: 'these five harvests', icon: '🌾' },
      moon: { a: 13, make: 'IND_NAGAR_STAND13', name: 'Down to the Moon', card: 'n13/night', after: 'n13/morning', to: 'All of {c} is awake tonight', p: 'Vikram is almost down on the Moon. There is nobody on board, and no air to slow it. You have its four engines for the last ninety metres.', no: 'Not tonight', left: 'It landed without you', kept: ' lamps kept', won: 'these five landings', icon: '🌙' },
      bank: { a: 7, make: 'IND_NAGAR_STAND7', name: 'Gaps in the bank', card: 'n7/night', after: 'n7/morning', to: 'The water is coming to {c}', p: 'A great lake is being made between two hills, and the bank still has gaps in it. Krishnadevaraya has sent an elephant from the palace. What she pushes rolls until something stops it, and you choose which way.', no: 'Not today', left: 'The water came through', kept: ' lamps kept', won: 'these five days', icon: '🪨' },
      wells: { a: 9, make: 'IND_NAGAR_STAND9', name: 'The dry road', card: 'n9/night', after: 'n9/morning', to: 'The roads to {c} are dry', p: 'The wells are so far apart that people turn back, and a road that nobody walks is soon forgotten. Ahilyabai Holkar has sent for her diggers. You choose where they dig.', no: 'Not today', left: 'Few people came', kept: ' lamps kept', won: 'these five days', icon: '💧' }
    };
    var OWNAT = { 4: 'herd5', 5: 'song', 6: 'bank', 7: 'lights', 8: 'wells', 10: 'walk', 11: 'wheat', 12: 'moon' };   /* by age, counted from nought */
    function own(f) { return OWN[f.k] || null; }
    function kindOfFoe(big) { var e = bigEra(); return !big ? ((march().n + G.era) % 2 ? 'scout' : 'herd') : e === 0 ? 'gate' : e === 1 && standOpen(2) ? 'rain' : e === 2 && standOpen(3) ? 'river' : e === 3 && standOpen(4) ? 'lake' : OWNAT[e] && standOpen(e + 1) ? OWNAT[e] : 'watch'; }
    function raise(big, lead) {
      var m = march(), k = kindOfFoe(big), to = marchTo(big ? null : m.where); if (!to) return null;
      m.foe = { id: to.id, k: k, big: big ? 1 : 0, era: big ? bigEra() : G.era, at: G.t + lead, lead: Math.max(1, lead) }; m.where = to.id; return m.foe;
    }
    var OMEN = {
      herd: ['Broken branches at the edge of the forest. A hungry herd is on its way to {c}.', 'Big round footprints in the wheat near {c}.', 'The herd is one night away from {c}.'],
      rain: ['The sky over {c} is the wrong colour.', 'The cows of {c} will not lie down.', 'Tomorrow it will rain on {c}, and it will not stop.'],
      river: ['Traders say an army has come over the mountains. It is a long way from {c}, for now.', 'The ferrymen of the great river have pulled their boats up on our side.', 'There are tents on the far bank. The king has sent to {c} for elephants.'],
      herd5: ['There are round footprints in the mud near {c}. Very large ones.', 'The watchers in the fields of {c} heard branches breaking.', 'Something has been eating the rice at {c}. By the armful.'],
      song: ['Traders on the road to {c} have forgotten the song they always sing.', 'In the villages round {c} the grandmothers cannot find the words.', 'There is mist on the river tonight, and it is not the season for it.'],
      walk: ['In {c} salt has become dearer again. It has a tax on it.', 'Travellers tell {c} about an old man with a staff, who walks from village to village.', 'You can hear them from {c} already: drums, and a great many feet.'],
      wheat: ['Every ear of wheat near {c} is heavier than last year.', 'The stems near {c} have begun to lean, and it is not even windy.', 'A wind is coming down from the hills, and nobody at {c} thinks the wheat will stand.'],
      moon: ['Children in {c} are staying up to look at the Moon.', 'Somebody in {c} has hung a sheet on a wall, to show the landing to the whole street.', 'In {c} every window has a lamp in it. Tonight it comes down.'],
      bank: ['It has rained in the hills above {c} for nine days.', 'The streams near {c} are brown, and a little higher every morning.', 'The bank at {c} has gaps in it, and the people below have begun to look up at it.'],
      wells: ['Two parties turned back on the road to {c}. There was no water.', 'In {c} the pots are empty by noon.', 'The road to {c} has grass growing on it. Nobody has walked it for a month.'],
      lights: ['Fishermen near {c} saw sails with nobody under them.', 'The sea fort has asked {c} for oil. A great deal of oil.', 'The grey ships are one night away. The boats of {c} are still out.'],
      grey: ['Travellers say the lamps are going out along the road to {c}.', 'Grey shapes were seen from the roofs of {c} at dusk.', 'One more year. The grey is at the fields of {c}.']
    };
    function omen(f) { var L = OMEN[f.k] || OMEN.grey, i = Math.max(0, Math.min(2, L.length - (f.at - G.t))); return L[i].replace('{c}', nameOf(byId[f.id])); }
    function foeName(f) { return own(f) ? own(f).name : f.k === 'herd' ? 'Elephants' : f.k === 'scout' ? 'Grey scouts' : 'Grey Army'; }
    function foeLeft(f) { var n = Math.max(0, f.at - G.t); return n === 0 ? 'here' : n === 1 ? 'next year' : 'in ' + n + ' years'; }
    /* once a turn */
    function marchTick() {
      if (!marchOn()) return; var m = march(), f = m.foe, since = G.t - m.t0;
      if (f) { if (!awake(f.id) || isHer(f.id)) { var to = marchTo(); if (!to) { m.foe = null; return; } f.id = to.id; } if (f.at > G.t) { tnote(foeName(f) + ' ' + foeLeft(f)); say(omen(f), 'mist'); } return; }
      var c = marchTo(); if (!c) return;
      if (m.done[bigEra()] == null) { if (m.n < 1 ? since >= 1 && liveKit(c.id).length > 2 : m.old || since >= 4) f = raise(m.n >= 1, MLEAD); if (f) m.old = 0; }   /* `old`: a game saved before there were battles has waited long enough, so its first is on the road at once */
      else if (G.t - m.last >= 7) f = raise(false, MLEAD);
      if (f) { blip('no'); say(omen(f), 'mist'); if (!city) fitFound(); }   /* and the map turns to look */
    }
    /* what the child has done that will matter tonight, and what it does there */
    function readyFor(f) {
      var id = f.id, L = [], guard = sysOn('jobs') && jobsOf(id).rakshak + jobsOf(id).dwarpal + jobsOf(id).dhanurdhar > 0, road = connected(id) && G.routes.length > 0, yards = liveKit(id).filter(function (b) { return b.p === 'kiln'; }).length, gate = f.k === 'gate';
      if (own(f)) return { n: 0, list: [] };
      if (sysOn('jobs')) L.push([guard, 'Somebody on watch', (gate ? 'Pashupati can be called twice' : 'one more lantern') + (guard ? '' : '. In the city, press People')]);
      if (sysOn('road')) L.push([road, 'A road to a neighbour', gate ? 'one more wall of bricks' : 'one more lantern']);
      if (!gate && f.k !== 'herd') L.push([yards > 0, yards > 1 ? yards + ' yards' : 'A yard', 'stops one soldier who walks past']);
      return { n: 3 + (guard ? 1 : 0) + (road ? 1 : 0), guard: guard, road: road, list: L };
    }
    function readyHTML(f) { var r = readyFor(f); return r.list.length ? '<ul class="sab-ready">' + r.list.map(function (x) { return '<li class="' + (x[0] ? 'ok' : '') + '"><i aria-hidden="true">' + (x[0] ? '✓' : '') + '</i><span><b>' + esc(x[1]) + '</b> ' + esc(x[2]) + '</span></li>'; }).join('') + '</ul>' : ''; }
    function foeArt(f) { return '<img class="sab-cardart" src="art/nagar/' + (own(f) ? own(f).card : f.k === 'gate' ? 'n1/card' : f.k === 'herd' ? 'herd' : 'watch') + '.webp" alt="">'; }
    /* the bell on the map and in the city: how far, and what would help */
    function foeCard() {
      var f = foe(); if (!f || fight) return; var n = nameOf(byId[f.id]);
      showOverlay(foeArt(f) + '<div class="mono">' + esc(foeName(f) + ' · ' + foeLeft(f)) + '</div><h3>' + (f.k === 'herd' ? 'A herd is coming to ' + esc(n) : own(f) && own(f).to ? esc(own(f).to.replace('{c}', n)) : 'The Forgetting is coming to ' + esc(n)) + '</h3><p>' + esc(f.k === 'herd' ? 'They want the grain. Drums and lanterns turn them round, and nobody is hurt.' : own(f) && own(f).p ? own(f).p : f.k === 'gate' ? 'Grey soldiers, with nobody inside the armour. You will meet them at the gate.' : 'Grey soldiers, with nobody inside the armour. You will meet them in your own streets.') + '</p>' + (readyFor(f).list.length ? '<p><b>What will help</b></p>' + readyHTML(f) : '') +
        '<div class="row"><button class="sab-btn go" data-sab-act="foego">' + (city === f.id ? 'Get ready' : 'Go to ' + esc(n)) + '</button><button class="sab-btn" data-sab-act="ovclose">Back</button></div>');
    }
    /* it is here. `adv`: the child was turning the age, and the age waits for this */
    function arrive(adv) {
      var f = foe(); if (fight || overlay || dead) return false;
      if (adv && (!f || !f.big)) f = raise(true, 0); if (!f || !adv && f.at > G.t) return false; if (adv) f.adv = adv === 2 ? 2 : 1;
      var n = nameOf(byId[f.id]), D0 = own(f) ? NG.STANDS[own(f).a] : null; hold = null; blip('turn');
      showOverlay(foeArt(f) + '<div class="mono">' + esc(D0 ? D0.badge : f.k === 'herd' ? 'Tonight at ' + n : NG.WATCH.badge) + '</div><h3>' + esc(D0 ? D0.h : f.k === 'herd' ? 'The herd is at the fields' : f.k === 'gate' ? 'The Grey Army is at the gate of ' + n : f.k === 'scout' ? 'Grey scouts in the streets of ' + n : 'The Forgetting comes to ' + n) + '</h3>' +
        (D0 ? D0.p : f.k === 'herd' ? ['Hungry elephants have smelled the grain of ' + n + '. Put your drummers where they will meet them.'] : f.k === 'gate' ? ['It is the Forgetting, in the shape of an army. There is nobody inside the armour. Put animals, walls and water in its road, before it puts out the lamps of the city.'] : [(f.adv === 2 ? 'One last night. ' : f.adv ? 'The age cannot turn until this night is over. ' : '') + 'They walk the streets to the middle of the city, and every lamp they pass goes out.', 'Put your lantern bearers on the right corners.']).map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') + readyHTML(f) +
        (D0 && D0.needs_review ? '<p class="tiny">' + esc(D0.note + (D0.open ? ' The family who made this app opened it anyway.' : ' Only testers can see this.')) + '</p>' : '') +
        '<div class="row"><button class="sab-btn go" data-sab-act="fightgo">' + (f.k === 'herd' ? 'Take the drums' : f.k === 'gate' ? 'Stand at the gate' : D0 ? esc(D0.go0) : 'Take the watch') + '</button><button class="sab-btn" data-sab-act="fightno">' + (D0 ? own(f).no : 'Not tonight') + '</button></div>', 'sab-foecard');
      return true;
    }
    function bigWaits() { return marchOn() && march().done[bigEra()] == null && !!marchTo(); }
    function fightGo() {
      var f = foe(); if (!f || fight) return; showOverlay(null); W.IND_NAGAR_STYLES(); var id = f.id, r = readyFor(f), easy = BAND === '4-7', el = D.createElement('div'), st = townState(id), o = { still: STILL, sfx: function (k) { try { if (W.IND_SFX) W.IND_SFX.play(k); } catch (e) {} }, easy: easy, where: nameOf(byId[id]), out: function () { fightOver(0, 1, 1); } };
      el.className = 'ng sab-fight'; el.setAttribute('data-keep', '1'); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', foeName(f) + ' at ' + o.where); var fl = D.getElementById('sab-floats'); if (fl) fl.textContent = ''; D.getElementById('sabwrap').appendChild(el); dropTown();
      var end = function (n, m) { fightOver(n, m); }, nine = function (n) { fightOver(n, 9); }, s;
      if (f.k === 'gate') { o.seal = r.guard; o.cubes = r.road; s = W.IND_NAGAR_STAND.make(el, o, nine); }
      else if (own(f)) { o.iron = !!own(f).iron; o.D = NG.STANDS[own(f).a]; s = W[own(f).make].make(el, o, nine); }
      else { o.st = st; o.n = f.k === 'herd' ? Math.max(2, r.n - 1) : r.n; o.herd = f.k === 'herd'; o.waves = f.k === 'watch' ? 0 : 1; o.seed = G.t; o.paint = { opts: { rules: TOWN_RULES }, show: function (v) { v.show(st, { last: 'winter' }); } }; s = W.IND_NAGAR_NIGHT.make(el, o, function (x) { end(x.lit, x.all); }); }
      fight = { el: el, s: s, f: f };
    }
    function fightOver(n, all, left) {
      var F = fight, f = F ? F.f : foe(), m = march(); if (!f) return; if (F) { fight = null; try { F.s.destroy(); } catch (e) {} if (F.el.parentNode) F.el.parentNode.removeChild(F.el); }
      var share = left ? 0 : n / all, pay2 = left ? 0 : Math.round(((ERAS[f.era].katha || 750) * (f.big ? .14 : .05) + 5) * share), eaten = f.k === 'herd' && !left ? Math.min(Math.floor(G.res.anna * .3), (all - n) * 2) : f.k === 'herd' ? Math.floor(G.res.anna * .15) : 0, nm = nameOf(byId[f.id]);
      m.foe = null; m.n++; m.last = G.t; if (f.big) m.done[f.era] = share; if (share === 1) { m.held++; G.sites[f.id].held = (G.sites[f.id].held || 0) + 1; }
      G.res.katha += pay2; G.score += Math.round((f.big ? 30 : 12) * share); G.res.anna = Math.max(0, G.res.anna - eaten); saveSoon();
      var D0 = own(f) ? NG.STANDS[own(f).a] : null, go = '<div class="row"><button class="sab-btn go" data-sab-act="' + (f.adv === 1 ? 'fightadv' : 'ovclose') + '">' + (f.adv === 1 ? 'Turn the age' : 'Go on') + '</button></div>';
      if (left) showOverlay('<h3>' + (f.k === 'herd' ? 'The herd ate and went home' : D0 ? own(f).left : 'The city kept its doors shut') + '</h3><p>' + (f.k === 'herd' ? eaten + ' grain is gone. They will be back one day.' : D0 ? 'The story is there whenever you want it, on the first page of the short game.' : 'Grey went up and down the streets until dawn. In the morning people lit the lamps again, one from another.') + '</p>' + go);
      else showOverlay((D0 ? '<img class="sab-cardart" src="art/nagar/' + own(f).after + '.webp" alt="">' : '') + '<div class="sab-kept"><b>' + n + '</b> of ' + all + (f.k === 'herd' ? ' plots safe' : D0 ? own(f).kept : ' lamps kept') + '</div><h3>' + esc(D0 ? D0.morning.h : share === 1 ? nm + ' held. All of it.' : share > .5 ? nm + ' stands' : nm + ' is still here') + '</h3>' +
        (D0 ? D0.morning.p : [f.k === 'herd' ? (eaten ? 'They ate ' + eaten + ' grain. ' : '') + 'The herd is back in the forest, and nobody is hurt.' : share === 1 ? 'Not one lamp went out. They will tell this story for years.' : 'The lamps that went out are lit again, one from another. That is how a city remembers.']).map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('') +
        (pay2 ? '<p class="sab-won">+' + pay2 + ' ' + ICON.katha + ' for the story of ' + (D0 ? own(f).won : 'this night') + '</p>' : '') + (D0 ? '<ul class="sab-ready">' + D0.truth.yes.map(function (x) { return '<li class="ok"><i aria-hidden="true">✓</i><span>' + esc(x) + '</span></li>'; }).join('') + '</ul><p><b>Ours:</b> ' + esc(D0.truth.no) + '</p><p class="tiny">Source: ' + esc(D0.sources.join('; ')) + '. ' + (D0.needs_review ? esc(D0.note + (D0.open ? ' The family who made this app opened it anyway.' : '')) : '') + '</p>' : f.k === 'herd' ? '' : '<p class="tiny">' + esc(NG.WATCH.truth) + '</p>') + go, 'sab-foedone');
      if (share > .5) { fxAt(byId[f.id].x, byId[f.id].y, 'utsav'); blip('utsav'); } paintAll(); if (city) paintCity();
    }
    /* from whichever side is emptiest, so they never stand on a neighbour; and a map that is fitted is fitted round them too */
    function foeSpot(f) {
      var s = byId[f.id], best = null, i;
      for (i = 0; i < 12; i++) { var a = i * Math.PI / 6, ax = Math.cos(a), ay = Math.sin(a) * .85, px2 = s.x + ax * 130, py2 = s.y + ay * 130, room = Math.min(160, Math.max(0, px2 - 40), Math.max(0, 960 - px2), Math.max(0, py2 - 40), Math.max(0, 1060 - py2)); SITES.forEach(function (o) { if (o !== s && onMap(o)) room = Math.min(room, Math.hypot(o.x - px2, (o.y - py2) * 1.3)); }); room += ay > .1 ? 25 : ay < -.1 ? -25 : 0; if (!best || room > best[0] + 1) best = [room, ax, ay]; }
      var u = 230 * Math.max(.46, Math.min(1, (f.at - G.t) / f.lead)); return [0, s.x + best[1] * u, s.y + best[2] * u, best[1]];
    }
    /* THE MARCH ON THE MAP: they come out of the mist, a third of the way nearer every year */
    function paintFoe() {
      var g = D.getElementById('sab-foe'); if (!g) return; var f = foe(); if (!f || !byId[f.id]) { patch(g, ''); return; }
      var s = byId[f.id], k = pxUnit(), herd = f.k === 'herd', P = 'art/nagar/w/', z0 = foeSpot(f), x = z0[1], y = z0[2], flip = z0[3] < 0 ? 1 : -1;
      var L = herd ? [['ele0_f', -34, 0, 68, 51], ['ele1_f', 20, 16, 56, 42]] : [['spear_f', -56, -6, 44, 61], ['spear_f', 20, -10, 44, 61], ['banner_f', -8, -10, 62, 89], ['shield_f', -26, 10, 47, 63]];
      patch(g, '<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + s.x + ' ' + s.y + '" class="sab-foeway" style="stroke-width:' + (3 * k).toFixed(2) + ';stroke-dasharray:' + (3 * k).toFixed(2) + ' ' + (8 * k).toFixed(2) + '"/>' +
        '<g class="sab-exwalk" data-key="foe" style="transition:transform .9s ease;transform:translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)"><g class="k" transform="scale(' + k.toFixed(3) + ')" data-sab-act="foe" role="button" aria-label="' + esc(foeName(f) + ', ' + foeLeft(f)) + '"><ellipse cy="4" rx="96" ry="44" class="sab-foemist"/>' + (own(f) && own(f).icon ? '<text class="sab-foet" y="2" text-anchor="middle" style="font-size:34px">' + own(f).icon + '</text>' : '<g' + (herd ? '' : ' class="sab-foeis"') + ' transform="scale(' + flip + ',1)">' + L.map(function (z) { return '<image href="' + P + z[0] + '.webp" x="' + z[1] + '" y="' + (z[2] - z[4] + 12) + '" width="' + z[3] + '" height="' + z[4] + '"/>'; }).join('') + '</g>') +
        '<g transform="translate(0,48)"><rect x="-52" y="-13" width="104" height="26" rx="13" class="sab-foepill"/><text class="sab-foet" y="5" text-anchor="middle">' + esc(foeLeft(f)) + '</text></g></g></g>');
    }

    function maybeEnd() {
      /* never over the top of an open card: waking the LAST lamp shows that place's
         own fact, and the ending was painting straight over it — the one story a
         child had waited twenty lamps for, swallowed by the applause. The close
         button calls back here, so the ending is only ever deferred, not lost. */
      if (overlay || fight) return;
      if (G.won || G.camp) return;
      if (arrive()) return;
      /* THE SHORT GAME ENDS where it said it would: three ages, every place of the third awake */
      if (maxEra() < ERAS.length - 1) {
        if (G.era < maxEra() || !eraDone()) return;
        if (bigWaits()) { arrive(2); return; }
        G.won = true; G.roads = ['short']; wipe();
        showOverlay(mascot('mithu', 'happy', 100) +
          '<div class="mono">Three ages lit</div>' +
          '<h3>From Dholavira to the Great Sabha</h3>' +
          '<p>Three ages of India reached and woken — the first cities, the river towns, and one vast realm ' +
          'joined by roads. Not one place was conquered: every one was reached.</p>' +
          '<p class="tiny">There are ten more ages after these, and Mithu’s Lamps tells them one chapter at a time.</p>' +
          '<div class="row"><button class="sab-btn go" data-sab-act="finish">Take a bow</button></div>');
        return;
      }
      if (G.era < ERAS.length - 1) return;
      var roads = victoriesWon();
      if (!roads.length) return;
      if (bigWaits()) { arrive(2); return; }   /* the last age has its night too */
      G.won = true; G.roads = roads; wipe();
      /* no coin here: one pay door, for learning (games spec §1.2) */
      var vnames = roads.map(function (r5) {
        var v = null; VICS.forEach(function (x) { if (x.id === r5) v = x; });
        return v ? v.name : r5;
      });
      showOverlay(mascot('gattu', 'happy', 110) +
        '<div class="mono">' + esc(vnames.join(' · ')) + '</div>' +
        '<h3>India remembers.</h3>' +
        '<p>From the first brick of Dholavira to this morning’s countdown at Sriharikota — ' +
        'every lamp lit, every road walked, and the mist gone back to the sea. ' +
        'Five thousand years, and not one of these places was taken: every one was reached, ' +
        'and the ones that grew quiet are remembered by their stones.</p>' +
        '<p class="tiny">You got here by ' +
        (vnames.length > 1 ? 'more than one road at once: ' : 'the road of ') +
        esc(vnames.join(', ')) + '. There are ' + VICS.length +
        ' and they do not need the same realm.</p>' +
        ((G.ages || []).length ? '<p class="tiny">' +
          (G.ages.filter(function (a5) { return a5.good; }).length) + ' of your ' +
          G.ages.length + ' ages were golden.</p>' : '') +
        '<div class="row"><button class="sab-btn go" data-sab-act="finish">Take a bow</button></div>');
    }

    /* ================================================================
       THE TICK — one second of the world
       ================================================================ */
    /* ==================================================================
       RAKSHA — the warning, the blow, and what stands in its way.

       House rule, unchanged and load-bearing: nothing here has a face. A
       threat is a banner on the horizon, a line of dust, a rising river.
       What the player sees is the NAME of a real pressure of the age and
       twenty seconds to do something about it.
       ================================================================== */
    function keyCity(id) {
      if (G.capital === id) return true;
      if (G.kingdoms && G.kingdoms[id]) return true;
      return PORTS.indexOf(id) >= 0;
    }
    /* every watcher this city can call on when the dust rises */
    function defenceOf(id) {
      var q2 = G.sites[id]; if (!q2) return { own: 0, wall: 0, help: 0, total: 0, from: [] };
      /* EVERY KIND OF WATCHER, WEIGHED. A rakshak on the wall and a dwarpal
         at the gate are each worth one; a dhanurdhar in the tower is worth
         two. The weight rides on the role in DATA.jobs, so a new role is a
         data change and not an engine change. */
      var jj2 = jobsOf(id), own = 0;
      JOB_IDS.forEach(function (j2) { own += jj2[j2] * (DATA.jobs[j2].guard || 0); });
      /* AND THE YARDS, which the walls are made of: 2 for each, one more side by side */
      var wall = kitWatch(id);
      /* the neighbours march: half the idle watch of every city joined to this
         one by a road short enough to cross in time. Roads are defence. */
      var help = 0, from = [], me = byId[id];
      (G.routes || []).forEach(function (r2) {
        var other = r2[0] === id ? r2[1] : (r2[1] === id ? r2[0] : null);
        if (!other || !G.sites[other] || G.sites[other].zzz) return;
        var o = byId[other];
        if (Math.hypot(o.x - me.x, o.y - me.y) > T.helpRange) return;
        var sent = Math.floor(jobsOf(other).rakshak / 2);
        if (sent > 0) { help += sent; from.push(nameOf(o)); }
      });
      return { own: own, wall: wall, help: help, total: own + wall + help, from: from };
    }
    function threatPool() {
      /* A CAMPAIGN CHAPTER NAMES ITS OWN WILDS (E3): beasts, the river and the mist — never a
         human raid, which the reviewer decides about for free play */
      if (G.camp) {
        var ch = campCh(), allow = (ch && ch.raidPool) || [];
        return (DATA.raids || []).filter(function (r2) { return allow.indexOf(r2.id) >= 0 && r2.kind !== 'human'; });
      }
      return (DATA.raids || []).filter(function (r2) {
        return r2.era[0] <= G.era && G.era <= r2.era[1] && !(marchOn() && r2.kind !== 'nature');   /* the herd and the mist are played by hand now */
      });
    }
    /* DUST ON THE HORIZON. The city is named, the banner is named, and the
       clock starts — this is the twenty seconds the whole defence game
       lives inside. */
    function raiseWarning() {
      var towns = SITES.filter(function (x) { return inEra(x) && awake(x.id) && !isHer(x.id); });
      if (!towns.length) return;
      /* the great cities are the prize: weight them and they come under
         pressure the way real capitals and ports did */
      var bag = [];
      towns.forEach(function (x) {
        var w = keyCity(x.id) ? T.keyWeight : 1;
        for (var i = 0; i < w; i++) bag.push(x);
      });
      var tgt = bag[(G.t * 17 + bag.length) % bag.length];
      var pool = threatPool(); if (!pool.length) return;
      var raid = pool[(G.t * 5) % pool.length];
      /* a park wonder keeps the beasts off; a watchtower doubles the warning */
      if (raid.kind === 'beast' && wonderGuard(tgt.id, 'beast')) return;
      var lead = (wonderGuard(tgt.id, 'watch') ? T.warnTower : T.warnTicks) * (polEff('warn') || 1);
      G.warn = { id: tgt.id, raid: raid.id, at: G.t + lead, lead: lead };
      G.lastraid = G.t;
      fxAt(tgt.x, tgt.y, 'mist');
      say('\u26a0 ' + raid.warn + ' \u2014 ' + nameOf(tgt) + ' has a little time. ' +
          'Put guards on the gate, or raise a wall.', 'mist');
      paintAll();
    }
    /* THE BLOW. Held, and the city has a story worth telling; not held, and
       it is hurt in ways a child can see on the plate. */
    function strikeNow() {
      var w = G.warn; G.warn = null;
      if (!w) return;
      if (G.camp) G.camp.struck[w.raid] = 1;
      var tgt = byId[w.id], q2 = G.sites[w.id];
      if (!tgt || !q2 || q2.zzz || isHer(w.id)) { paintAll(); return; }
      var raid = null; (DATA.raids || []).forEach(function (r2) { if (r2.id === w.raid) raid = r2; });
      if (!raid) { paintAll(); return; }
      var d = defenceOf(w.id);
      var str = raid.str + Math.floor(G.era / 3) + (keyCity(w.id) ? 2 : 0);
      if (d.total >= str) {
        tnote('the watch held at ' + nameOf(tgt));
        var pay2 = 10 + str * 2;
        G.res.katha += pay2; G.score += 15;
        q2.held = (q2.held || 0) + 1;
        fxAt(tgt.x, tgt.y, 'utsav');
        say(raid.what + ' at ' + nameOf(tgt) + ' \u2014 but ' + raid.fended +
            (d.help ? ', and ' + d.from.join(' and ') + ' sent watchers down the road' : '') +
            '. The story is worth ' + pay2 + ' \ud83d\udcdc.', 'warm');
        paintAll(); if (city === w.id) paintCity();
        return;
      }
      /* it is through the gate */
      var short = str - d.total;
      var hurt = [];
      tnote('the gate at ' + nameOf(tgt) + ' did not hold');
      fxAt(tgt.x, tgt.y, 'mist');
      if (raid.hits === 'fade') { if (q2.fade < 0) q2.fade = 0; hurt.push('the lamps gutter'); }
      else {
        /* the loot is felt at any wealth: a flat bite for a young realm and a
           share of the store for a fat one, so a sacking always costs a season */
        var flat = (T.raidBase + G.era * 3) * short / 2;
        var share = G.res[raid.hits] * 0.07 * short;
        var loss = Math.min(G.res[raid.hits] * 0.45, Math.max(3, flat + share)) | 0;
        if (keyCity(w.id)) loss = Math.min(G.res[raid.hits] * 0.6, loss * 2) | 0;
        G.res[raid.hits] = Math.max(0, G.res[raid.hits] - loss);
        hurt.push(loss + ' ' + ICON[raid.hits] + ' carried off');
      }
      /* a building is thrown down — the yards are the last to go, and nobody's home ever is */
      var order = ['market', 'beads', 'tree', 'store', 'tank', 'kiln'], fell = null;
      order.some(function (p) { var l = liveKit(w.id).filter(function (b) { return b.p === p && !b.own; }); fell = l[l.length - 1] || null; return !!fell; });
      if (fell) { q2.kit = q2.kit.filter(function (b) { return b !== fell; }); syncBld(w.id); hurt.push('the ' + kindName(fell.p, fell.f).toLowerCase() + ' is thrown down'); }
      /* and a monument still rising loses a stage — unless a fort shelters it */
      if (q2.monB && !q2.bld.durg) {
        var back = Math.round(q2.monB.dur / T.monStages);
        q2.monB.at = Math.min(G.rt, q2.monB.at + back);
        hurt.push('the scaffolding comes down a stage');
      }
      q2.neg = Math.max(q2.neg, negLimit(w.id));
      q2.sack = (q2.sack || 0) + 1;
      if (q2.sack >= T.sackSleep) {
        q2.zzz = true; q2.sack = 0; q2.jobs = null;
        say(raid.what + ' at ' + nameOf(tgt) + ' \u2014 ' + hurt.join(', ') +
            '. Sacked three times over, the city has gone quiet. Wake it again when you can.', 'mist');
      } else {
        say(raid.what + ' at ' + nameOf(tgt) + ' \u2014 ' + hurt.join(', ') +
            '. It needed ' + str + ' on the gate and had ' + d.total +
            '. Guards, a wall, a road from a neighbour \u2014 any of them would have held it.', 'mist');
      }
      paintAll(); if (city === w.id) paintCity();
    }
    /* ==================================================================
       THE WONDERS OF THE LAND — Bhugol, walked into the game.

       A hundred and twenty two of the four hundred real places on the
       physical map are marked as wonders. They lie hidden on the Sabhyata
       board until a scout walks near one; then it opens its own picture card,
       joins the realm, and gives the nearest city a standing gift for the
       rest of the game. A waterfall turns a wheel; a park keeps the beasts
       off; a lake means the drought never bites; a peak is a watchtower that
       sees the dust two turns early. Nothing is invented: every gift is the
       thing that place actually does for the country around it.
       ================================================================== */
    var WONDER_GIFT = { anna: 'anna', kala: 'kala', katha: 'katha', akal: 'akal', watch: 'watch',
                        beast: 'beast' };
    var WONDER_SAY = {
      anna: '+2 \ud83c\udf3e to the nearest city, every year',
      kala: '+2 \ud83d\udee0\ufe0f to the nearest city, every year',
      katha: '+2 \ud83d\udcdc to the nearest city, every year',
      akal: 'the nearest city never thirsts again',
      watch: 'a watchtower \u2014 the dust is seen twice as early'
    };
    var WONDER_FIND = 90;      /* map units a scout's eye carries */
    function wonderList() {
      var B = W.IND_BHUGOL;
      if (!B) return [];
      if (!wonderList._c) wonderList._c = B.features.filter(function (f) { return f.w; });
      return wonderList._c;
    }
    function wonderById(wid) {
      var l = wonderList();
      for (var i = 0; i < l.length; i++) if (l[i].id === wid) return l[i];
      return null;
    }
    /* a park found is a park that keeps the beasts out of the wheat */
    function giftKind(f) { return f.w === 'anna' && f.t === 'park' ? 'beast' : f.w; }
    function nearestCity(f) {
      var best = null, bd = 1e9;
      SITES.forEach(function (s2) {
        if (!inEra(s2) || !awake(s2.id)) return;
        var d = Math.hypot(s2.x - f.x, s2.y - f.y);
        if (d < bd) { bd = d; best = s2; }
      });
      return best;
    }
    /* the standing gift a city collects from every wonder near it */
    function wonderYield(id) {
      var out = { anna: 0, kala: 0, katha: 0 };
      var me = byId[id]; if (!me) return out;
      Object.keys(G.wonders || {}).forEach(function (wid) {
        var f = wonderById(wid); if (!f) return;
        if (Math.hypot(f.x - me.x, f.y - me.y) > 150) return;
        var k = f.w;
        if (k === 'anna' || k === 'kala' || k === 'katha') out[k] += 2;
      });
      return out;
    }
    function wonderDry(id) {   /* a lake or a wetland: this city never thirsts */
      var me = byId[id]; if (!me) return false;
      var hit = false;
      Object.keys(G.wonders || {}).forEach(function (wid) {
        var f = wonderById(wid); if (!f) return;
        if (f.w === 'akal' && Math.hypot(f.x - me.x, f.y - me.y) <= 150) hit = true;
      });
      return hit;
    }
    /* every step a scout takes, it looks around */
    function scoutLook(ex) {
      if (G.camp) return null;        /* the wonders stay free play (master F: never in the campaign) */
      var found = null;
      wonderList().some(function (f) {
        if (G.wonders[f.id]) return false;
        if ((f.we || 0) > G.era) return false;              /* not known in this age yet */
        if (Math.hypot(f.x - ex.x, f.y - ex.y) > WONDER_FIND) return false;
        found = f; return true;
      });
      if (!found) return null;
      G.wonders[found.id] = G.t;
      G.res.katha += 20; G.score += 25;
      var near = nearestCity(found);
      var pic = (W.IND_BHUGOL_PHOTOS || {})[found.id];
      var art2 = pic ? 'art/bhugol/ph/' + pic.file
        : ((W.IND_BHUGOL_ART || []).indexOf(found.id) >= 0 ? 'art/bhugol/' + found.id + '.jpg' : null);
      var kind = giftKind(found);
      showOverlay('<div class="mono">A wonder of the land</div>' +
        '<h3>' + esc(found.n) + '</h3>' +
        (art2 ? '<img class="sab-cardart" src="' + art2 + '" alt="">' : '') +
        '<p>' + esc(found.f) + '</p>' +
        '<p class="sab-gain">+20 \ud83d\udcdc \u2014 and ' +
        (kind === 'beast' ? 'no beast troubles ' + (near ? esc(nameOf(near)) : 'the towns near it') + ' again'
                          : (WONDER_SAY[kind] || 'a gift for the land')) + '</p>' +
        '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Wonderful</button></div>');
      say('Your scout has found ' + found.n + '!', 'warm');
      return found;
    }

    /* a wonder's standing gift, once the scouts have found it (Bhugol) */
    function wonderGuard(id, kind) {
      var W2 = G.wonders || {};
      var me = byId[id]; if (!me) return false;
      var hit = false;
      Object.keys(W2).forEach(function (wid) {
        var f = wonderById(wid); if (!f) return;
        if (WONDER_GIFT[f.t] !== kind) return;
        if (Math.hypot(f.x - me.x, f.y - me.y) <= 150) hit = true;
      });
      return hit;
    }

    /* ---- the works in hand: what is being learned, what is being raised ---- */
    function schools() {
      var k = 0;
      SITES.forEach(function (s2) { var q2 = G.sites[s2.id]; if (q2 && q2.bld && q2.bld.gurukul) k++; });
      return k;
    }
    function techDur(t) {
      var base = T.techTicks + T.techEra * G.era;
      var cut = Math.max(T.techFloor, 1 - schools() * T.techSchool);
      if (polEff('techCut')) cut *= polEff('techCut');
      if (dedEff('freeinquiry')) cut *= 0.67;    /* the age dedicated to asking */
      /* THE EUREKA IS TIME, NOT COIN. Paying less would say "this was cheap"; finishing
         sooner says "you already knew half of this", which is the true thing. */
      cut *= (1 - eurekaPct(t));
      return Math.max(3, Math.round(base * cut));
    }
    /* WHERE THE WALLS STAND DECIDES HOW FAST THE MONUMENT RISES.
       docs/16 already says the fort shelters a monument still rising — it was true in
       the fiction and nowhere in the arithmetic. A guard piece beside the monument's
       own cell now speeds the work, which gives the walls a placement decision of
       their own: a rampart put where it happened to fit protects nothing in
       particular, and a rampart put around the great work is why the great cities of
       every age raised one first. */
    function monShelter(id) {
      return Math.min(2, liveKit(id).filter(function (b) { return b.p === 'kiln' && Math.abs(b.x - NC.C) + Math.abs(b.y - NC.C) === 1; }).length);
    }
    function monDur(id) {
      var s2 = byId[id];
      var base = T.monTicks + T.monEra * s2.era;
      var cut = Math.max(T.monFloor, 1 - jobsOf(id).karigar * T.monHand);
      cut *= (1 - 0.12 * monShelter(id));      /* walls around the work */
      if (dedEff('monumentality')) cut *= 0.67;   /* the age dedicated to stone */
      return Math.max(6, Math.round(base * cut));
    }
    function projPct() {
      if (!G.proj) return 0;
      return Math.max(0, Math.min(1, (G.rt - G.proj.at) / G.proj.dur));
    }
    function monPct(id) {
      var q2 = G.sites[id];
      if (!q2 || !q2.monB) return 0;
      return Math.max(0, Math.min(1, (G.rt - q2.monB.at) / q2.monB.dur));
    }
    function monStage(id) { return Math.min(T.monStages, Math.floor(monPct(id) * T.monStages) + 1); }
    /* one beat of the workshops and the school, whatever screen is open */
    function progressWorks() {
      G.rt++;
      if (G.proj && projPct() >= 1) {
        var td = null; TECHS.forEach(function (t2) { if (t2.id === G.proj.id) td = t2; });
        G.tech[G.proj.id] = true; G.proj = null; G.score += 30; deed('tech'); blip('learn');
        if (td) say(td.name + ' — learned at last! ' + td.what, 'warm');
        if (techOpen) paintTech();
        paintAll();
      }
      var done = null;
      SITES.forEach(function (s2) {
        var q2 = G.sites[s2.id];
        if (q2 && q2.monB && !q2.mon && monPct(s2.id) >= 1) { q2.mon = true; q2.monB = null; done = s2; saveSoon(); }
      });
      if (done) {
        touch(done.id); G.score += 60; G.res.katha += 10; deed('mon');
        /* no coin here: one pay door, for learning (games spec §1.2) */
        say(done.works[2].charAt(0).toUpperCase() + done.works[2].slice(1) + ' — ' + nameOf(done) +
            ' has raised its monument. Stone remembers.', 'warm');
        if (city === done.id) paintCity();
        paintAll();
      } else if (city && G.sites[city] && G.sites[city].monB) {
        paintBuildBar();
      } else if (G.proj && techOpen) {
        paintProjBar();
      }
    }
    /* cheap in-place refreshes so a full repaint never fights the animation */
    function paintBuildBar() {
      var el = D.querySelector('.sab-scafbtn'); if (!el || !city) return;
      var pc = monPct(city), st2 = monStage(city);
      el.className = 'sab-scafbtn building st' + st2;
      var em = el.querySelector('em');
      if (em) em.textContent = 'raising \u00b7 stage ' + st2 + ' of ' + T.monStages;
      el.style.setProperty('--pc', (pc * 100).toFixed(1) + '%');
    }
    function paintProjBar() {
      var el = D.querySelector('.sab-projbar'); if (!el) return;
      el.style.setProperty('--pc', (projPct() * 100).toFixed(1) + '%');
      var lab = el.querySelector('b');
      if (lab) lab.textContent = Math.round(projPct() * 100) + '%';
    }
    function tick(forced) {
      /* the works advance wherever the player is standing — pause is pause,
         but a city screen no longer freezes the masons and the school */
      if (!(pause || G.won || dead)) progressWorks();
      if (G.won || dead) return;
      /* A CARD ON SCREEN STOPS THE WORLD, ALWAYS. Everything else is only a
         default: `forced` is Agla Saal, and a turn asked for from inside a city
         is the whole point of Sochna — you plan in the city, then spend the turn. */
      if (overlay || fight) return;
      if (!forced && (pause || city || techOpen)) return;
      if (foe() && G.t >= foe().at) { arrive(); return; }
      /* past here the turn is really happening: the undo window closes, and nothing
         inside the turn may open a new one (see undoPoint) */
      tickSeq++; inTick = true;
      /* WHAT THIS TURN DID, measured across the whole turn rather than diffed in the
         painter. The first cut compared each paint against the last one's numbers,
         which looked right and could not work: paintHud runs twice per turn (once at
         the end of tick, once from paintAll), and the second run diffed against the
         values the first had just stored, wiping the marker every time. A delta
         belongs to the turn that earned it. */
      var res0 = { anna: Math.floor(G.res.anna), kala: Math.floor(G.res.kala),
                   katha: Math.floor(G.res.katha) };
      turnNotes = [];
      G.t++;
      SITES.forEach(function (x) { if (awake(x.id) && !isHer(x.id)) { syncBld(x.id); copyKinds(x.id); } });   /* the neighbours copy what a child changed by hand */
      if (G.utsav > 0) G.utsav--;

      /* yields minus appetite — every rule lives in yieldOf, so the HUD, the city
         screen and the tests all read the same arithmetic. Anna floors at zero and
         a hungry turn makes every city dusty at once: the granaries come first. */
      var eaten = 0;
      SITES.forEach(function (s) {
        if (!inEra(s)) return;
        var y = yieldOf(s);
        if (y) { G.res.anna += y.anna; G.res.kala += y.kala; G.res.katha += y.katha; }
        var q = G.sites[s.id];
        void q;
        if (!q.zzz && !q.her) eaten += popOf(s.id) * T.eat * (polEff('eat') || 1);
      });
      eaten += upkeep();                     /* the roads ask a little grain too */
      if (eaten) {
        if (G.res.anna >= eaten) G.res.anna -= eaten;
        else {
          G.res.anna = 0;
          SITES.forEach(function (s) { var q = G.sites[s.id]; if (inEra(s) && !q.zzz) q.neg = Math.max(q.neg, negLimit(s.id)); });
          say('The granaries are empty and every town feels it — put more hands to farming.', 'mist');
        }
      }

      /* THE STORES HAVE A LID, so grain is a thing to use rather than a wall to
         stand behind. Overflow is not lost quietly — it is said out loud, because a
         number that stops moving with no explanation reads as a bug. */
      var cap = storeCap();
      if (G.res.anna > cap) {
        G.res.anna = cap;
        if (!G.saidCap || G.t - G.saidCap > 30) {
          G.saidCap = G.t;
          say('The granaries are full to the roof — spend it, or build somewhere to keep it.', '');
        }
      }

      /* THE WORLD ASKS, AND FORGETS IF IT IS IGNORED. Favour drifts down on a missed
         request and never goes below zero — a partner lost for good is a punishment a
         child cannot come back from, and this game does not do those. */
      if (G.t % 14 === 0 && sysOn('sea') && !G.camp) askPartner();
      /* IN A CHAPTER THE ASKING IS AUTHORED (E7): only the partners a beat has introduced, and
         again a few turns after a request is filled or missed, while the goal still needs them */
      if (G.camp && sysOn('sea')) Object.keys(G.camp.partners || {}).forEach(function (pid) {
        if ((G.req || {})[pid] || !campWants(pid) || G.t < ((G.camp.nextAsk || {})[pid] || 0)) return;
        campAsk(pid);
      });
      Object.keys(G.req || {}).forEach(function (pid) {
        var r = G.req[pid];
        if (G.t < r.due) return;
        delete G.req[pid];
        if (G.camp) (G.camp.nextAsk || (G.camp.nextAsk = {}))[pid] = G.t + 2;
        if (G.fav && G.fav[pid]) G.fav[pid] = Math.max(0, G.fav[pid] - 1);
        var pn = ''; PARTNERS.forEach(function (x) { if (x.id === pid) pn = x.name; });
        say(pn + ' waited, and the ships went elsewhere this season. They will ask again.', 'mist');
      });
      if (sysOn('sea')) diasporaGift();

      /* PRAJA MOVE. A town that cannot feed itself loses a pair of hands to one that
         can. This is population pressure with no border anywhere near it: nobody is
         conquered, nothing changes colour, somebody just walks to where there is food. */
      if (G.t % 8 === 0 && sysOn('buildings')) migrate();

      /* THE PLANS RUN. A city with a queue spends the realm's coin on its own
         next thing, in the order the player set, the moment it can afford it. */
      SITES.forEach(function (s) { if (inEra(s)) planStep(s.id); });

      /* EXPLORERS WALK. Each turn they cover a stretch of country, the fog opening
         around their lamp; arriving, the place is FOUND — visible, asleep, ready
         for a road. Discovery is its own reward: the finding pays katha. */
      if (G.explorers.length) {
        var arrived = [], found2 = null;
        G.explorers.forEach(function (ex) {
          var t2 = byId[ex.target];
          if (!t2 || found(ex.target)) { ex.done = true; return; }
          var dx = t2.x - ex.x, dy = t2.y - ex.y, d = Math.sqrt(dx * dx + dy * dy);
          var spd = walkSpeed(ex);
          if (d <= spd + .01) { ex.x = t2.x; ex.y = t2.y; ex.done = true; arrived.push(ex.target); }
          else { ex.x += dx / d * spd; ex.y += dy / d * spd; }
          if (!found2) found2 = scoutLook(ex);      /* one wonder a turn, at most */
        });
        G.explorers = G.explorers.filter(function (ex) { return !ex.done; });
        arrived.forEach(function (id) {
          var q2 = G.sites[id]; q2.found = true;
          G.res.katha += 15 * (dedEff('exodus') ? 2 : 1); G.score += 20;
          var s2 = byId[id];
          tnote(s2.name + ' found');
          showOverlay(cardArt(id, 'asleep') + '<h3>' + esc(s2.name) + ' — found!</h3>' +
            '<p>It sleeps under the mist. Reach it with a road, then wake it with its own story. The finding is worth ' + 15 * (dedEff('exodus') ? 2 : 1) + ' \ud83d\udcdc.</p>' +
            '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Onward</button></div>');
          say(s2.name + ' is found!', 'warm');
        });
        if (arrived.length) fitFound();
        paintFog(); paintExplorers();
      }

      /* RAIDS. The wilds test the towns — boar in the wheat, an elephant herd at the
         stores, locusts, storms, a push of the mist itself. Never people: every
         human raider is somebody's ancestor, and this game does not do enemies with
         faces. Rakshaks fend a raid off completely, and the fending is always
         gentle — drums, torches, lanterns, mended fences. */
      if (G.warn && G.t >= G.warn.at) { strikeNow(); }
      else if (!G.warn && !foe() && sysOn('raids') && G.t - G.lastraid >= T.raidEvery && !(G.calmUntil > G.t)) {   /* ahimsa holds */
        raiseWarning();
      }

      marchTick();

      /* AKAL — the rains fail somewhere. Impersonal like everything else that
         tests this world: the fields halve until the clouds come back, a
         stepwell makes a town immune, and nobody is ever to blame. */
      if (G.era >= 2 && sysOn('akal') && G.t - (G.lastakal || 0) >= T.akalEvery) {
        var dryable = SITES.filter(function (x) {
          var qx = G.sites[x.id];
          return inEra(x) && awake(x.id) && !isHer(x.id) && x.kind === 'kheti' &&
            !qx.bld.stepwell && !wonderDry(x.id) && !(qx.dry > 0);
        });
        if (dryable.length) {
          var dt = dryable[(G.t * 13) % dryable.length];
          G.sites[dt.id].dry = T.akalLen;
          G.lastakal = G.t;
          fxAt(dt.x, dt.y, 'mist');
          say('The rains hold off over ' + nameOf(dt) + ' — a drought. The fields bring in half until the clouds return; a stepwell would have held water.', 'mist');
        } else G.lastakal = G.t;
      }
      SITES.forEach(function (s) {
        var qd = G.sites[s.id];
        if (qd && qd.dry > 0) {
          qd.dry--;
          if (qd.dry === 0) say('The clouds break over ' + nameOf(s) + ' — the drought ends and the fields drink.', 'warm');
        }
      });

      /* DARSHAN — a great one passes through, and the world receives them.
         Fired once each, era-gated, at their own city; a card with its frame
         badge and sources, and a boon the player never owns or spends. */
      /* one card roughly every 45 real seconds — G.t is a 3-second tick */
      if (!overlay && G.t - (G.lastdarshan || 0) >= 15) {
        var dar = (DATA.darshan || []).filter(function (d) {
          return !G.darshan[d.id] && d.era <= G.era && G.sites[d.site] &&
            found(d.site) && awake(d.site) && !isHer(d.site);
        })[0];
        if (dar) {
          G.darshan[dar.id] = true; G.lastdarshan = G.t; G.score += 30;
          var ds = byId[dar.site];
          /* A TOLD CARD, NEVER A BOON (sabhyata-master C.4 #8, E12). The Buddha, Mahavira, Guru
             Nanak are not power-ups: the card tells, from the inside, in the data's own words, and
             changes nothing in the realm. The boons in data-sabhyata.js wait for the reviewer. */
          fxAt(ds.x, ds.y, 'utsav');
          showOverlay(cardArt(dar.site) + '<h3>' + esc(dar.name) + '</h3>' + factHTML(dar.frame === 'katha' ? 'katha' : 'itihaas', dar.text, (dar.sources || []).join(' · ')) +
            '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Carry it onward</button></div>');
          say('A darshan at ' + nameOf(ds) + '.', 'warm');
        } else {
          /* SUTRA BEATS — the threads through the ages. Each thread fires its
             beads strictly IN ORDER, at its own era and city, on the same
             gentle cadence as the darshans; a finished mala pays a pitara
             draw. The card carries the frame badge, the beads and the source,
             so the arc teaches the way everything here teaches. */
          var nt = null, nb = null, ni = 0;
          (DATA.sutras || []).some(function (t3) {
            /* a thread still waiting for its reviewer stays off in a campaign chapter (E12) */
            if (G.camp && t3.review) return false;
            var i3 = 0;
            while (G.sutra[t3.id + ':' + i3]) i3++;
            var b4 = t3.beats[i3];
            if (b4 && b4.era <= G.era && G.sites[b4.site] && found(b4.site) &&
                (awake(b4.site) || isHer(b4.site))) { nt = t3; nb = b4; ni = i3; return true; }
            return false;
          });
          if (nt) {
            G.sutra[nt.id + ':' + ni] = true; G.lastdarshan = G.t;
            G.score += 25; G.res.katha += 25;
            var wholeMala = nt.beats.every(function (_, bi) { return G.sutra[nt.id + ':' + bi]; });
            /* no coin here: one pay door, for learning (games spec §1.2) */
            var bs = byId[nb.site];
            fxAt(bs.x, bs.y, 'utsav');
            var dots = nt.beats.map(function (_, bi) {
              return '<i' + (G.sutra[nt.id + ':' + bi] ? ' class="on"' : '') + '></i>';
            }).join('');
            showOverlay(cardArt(nb.site) + '<h3>' + esc(nt.name) + '</h3>' +
              '<div class="sab-beads">' + dots +
              '</div><p class="tiny">bead ' + (ni + 1) + ' of ' + nt.beats.length + '</p>' +
              factHTML(nb.frame === 'katha' ? 'katha' : 'itihaas', nb.text, nb.src) +
              '<p class="tiny">+25 📜 — a thread worth telling' +
              (wholeMala ? ' · the mala is complete!' : '') + '</p>' +
              '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Carry it onward</button></div>');
            say('A thread continues at ' + nameOf(bs) + ' — ' + nt.name + '.', 'warm');
          }
        }
      }

      /* A GREAT ONE RISES. A level-3 town may produce a hero — a role, never a named
         ruler: the Annadata, the Sthapati, the Acharya. One great deed each, and a
         quiet gift while they stay. */
      if (sysOn('heroes')) SITES.forEach(function (s) {
        var q = G.sites[s.id];
        if (!inEra(s) || q.zzz || q.her || q.hero || q.lv < T.heroAt) return;
        var hd = DATA.heroes[s.kind];
        q.hero = { used: false, gone: false };
        say(hd.name + ' has risen in ' + s.name + '! Enter the city — a great deed waits.', 'warm');
      });

      /* NEGLECT. A city nobody has touched in a while turns dusty and brings in half —
         even a connected one. Roads keep the mist out; only attention keeps a town
         proud. Monuments and the capital are exempt: some places are remembered for
         you. The stepwell stretches the patience threefold. */
      SITES.forEach(function (s) {
        if (!inEra(s)) return;
        var q = G.sites[s.id];
        if (q.zzz) return;
        q.neg++;
        if (!sysOn('buildings')) { q.neg = 0; return; }   /* dust is a city-keeping lesson; it waits for the cities */
        if (q.neg === negLimit(s.id) && !q.mon && G.capital !== s.id)
          say(s.name + ' is gathering dust — visit it, grow it, or give it work.', 'mist');
      });

      /* QUARRELS. Two towns that share a road fall out over something real — water,
         tolls, stall-space, an old promise. No armies and no winners: while it stands
         the road between them carries nothing, and the player is the panchayat. */
      if (!G.disp && sysOn('quarrels') && G.t - G.lastd >= T.dispEvery) {
        var pairs = G.routes.filter(function (r) {
          return awake(r[0]) && awake(r[1]) && !isHer(r[0]) && !isHer(r[1]) && G.capital !== r[0] && G.capital !== r[1];
        });
        if (pairs.length) {
          var pr = pairs[(G.t * 11) % pairs.length];
          var tpl = DATA.disputes[(G.t * 7) % DATA.disputes.length];
          G.disp = { a: pr[0], b: pr[1], over: tpl.over, fix: tpl.fix, left: T.dispGrace };
          G.lastd = G.t;
          say(byId[pr[0]].name + ' and ' + byId[pr[1]].name + ' have quarrelled over ' + tpl.over +
              ' — enter either town and settle it.', 'mist');
        }
      }
      if (G.disp) {
        G.disp.left--;
        if (G.disp.left <= 0) {
          [G.disp.a, G.disp.b].forEach(function (id) {
            var q = G.sites[id]; if (!q.zzz && q.fade < 0) q.fade = 0;
          });
          say('The quarrel between ' + byId[G.disp.a].name + ' and ' + byId[G.disp.b].name +
              ' hardens, and the mist likes nothing better.', 'mist');
          G.lastd = G.t; G.disp = null;
        }
      }

      /* the mist: an awake place left alone starts to fade; a fading place sleeps.
         Connected places are safe — that is the whole lesson of the game. */
      SITES.forEach(function (s) {
        if (!inEra(s)) return;
        var q = G.sites[s.id];
        if (q.zzz || q.her) return;                 /* memory does not fade twice */
        if (G.tech.satellite) { q.idle = 0; if (q.fade >= 0) q.fade = -1; return; }   /* nothing found is ever lost again */
        /* THE FULL KOSH — something kept back. While there is grain in the stores no
           town slides toward the mist; empty them and the promise lapses, which is
           the point of a treasury rather than a blessing. */
        if (polEff('noFade') && G.res.anna > 0) { q.idle = 0; if (q.fade >= 0) q.fade = -1; return; }
        if (dedEff('penseverance')) { q.idle = 0; if (q.fade >= 0) q.fade = -1; return; }
        if (connected(s.id)) { q.idle = 0; if (q.fade >= 0 && !G.ev) q.fade = -1; return; }
        /* "A road would hold it" — so the mist waits until a road COULD: a city alone
           on the map, with nowhere yet to build to, is not punished for it */
        if (!roadable(s.id)) { q.idle = 0; if (q.fade >= 0) q.fade = -1; return; }
        if (q.fade >= 0) {
          q.fade++;
          if (q.fade >= T.fadeLen) {
            /* DEEP SLEEP. Nothing could really be lost, so nothing was ever tense: a
               town slept and woke for the same price it always cost. A place left to
               sleep through a whole age settles deeper and asks more to wake — still
               never destroyed, still always recoverable, which is the line docs/16
               draws and this stays inside. */
            if (q.zzz) q.deep = (q.deep || 0) + 1;
            q.zzz = true; q.fade = -1; tnote(s.name + ' sleeps');
            showOverlay(mascot('vismriti', null, 90) + '<h3>' + esc(s.name) + ' sleeps.</h3>' +
              '<p>Vismriti has drifted over its lamps — for now. ' + (s.id === FIRST
                ? 'Nothing is lost: this is where the story began, and it wakes without a road.'
                : 'Nothing is lost that a road and a story cannot bring back.') + '</p>' +
              '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Reach it again</button></div>');
            say('The mist has taken ' + s.name + ' — for now. Reach it again.', 'mist'); }
        } else {
          q.idle++;
          if (q.idle >= T.fadeIdle) { q.fade = 0; say('The mist is drifting over ' + s.name + '. A road would hold it.', 'mist'); }
        }
      });

      /* help events — the collaboration verb. Only connected places ask, because the
         request travels by road, and helping pays better than anything else. */
      if (!G.ev && sysOn('events') && G.t % T.eventEvery === Math.floor(T.eventEvery / 2)) {
        var cands = SITES.filter(function (s) { return inEra(s) && awake(s.id) && !isHer(s.id) && connected(s.id); });
        if (cands.length > 1) {
          var pick = cands[(G.t * 7) % cands.length];
          G.ev = { id: pick.id, left: T.eventLen };
          say('A lean season at ' + pick.name + ' — send ' + T.eventAsk + ' 🌾 down the road? (press H, or tap it)', 'mist');
        }
      }
      if (G.ev) {
        G.ev.left--;
        if (G.ev.left <= 0) {
          var q2 = G.sites[G.ev.id];
          if (q2 && !q2.zzz && q2.fade < 0) q2.fade = 0;
          say('The lean season passes hard at ' + byId[G.ev.id].name + '. The mist creeps closer.', 'mist');
          G.ev = null;
        }
      }

      if (sysOn('quests')) spawnQuest();
      checkQuests();

      /* the ending must not wait for a click: a world that becomes complete
         by simply living completes (maybeEnd guards itself against overlays) */
      maybeEnd();

      /* THE WORLD STOPS ITSELF when something has a deadline on it. On a live speed
         the clock used to answer these three on the player's behalf — the grain went
         unsent, the quarrel festered, the blow landed — and losing to a timer you did
         not notice is not a decision anybody made. Sochna has no need of it. */
      if (G.autoPause && turnMs() && !pause) {
        var pd = pendingDecision();
        if (pd) { pause = true; syncPauseBtn(); say('The world waits \u2014 ' + pd + '.', 'warm'); }
      }

      G.delta = { at: G.t,
                  anna: Math.floor(G.res.anna) - res0.anna,
                  kala: Math.floor(G.res.kala) - res0.kala,
                  katha: Math.floor(G.res.katha) - res0.katha };
      SITES.forEach(function (s) { var q5 = G.sites[s.id]; if (inEra(s) && q5.fade === 0 && !q5.zzz) tnote('the mist is over ' + nameOf(s)); });
      if (G.camp) { G.camp.anna = (G.camp.anna || []).concat([G.delta.anna]).slice(-12); }
      if (G.warn && G.warn.at - G.t === G.warn.lead) tnote('something stirs near ' + nameOf(byId[G.warn.id]));
      goalTick();
      G.report = { at: G.t, d: { anna: G.delta.anna, kala: G.delta.kala, katha: G.delta.katha }, n: turnNotes.slice(0, 3) };
      save(G);   /* every turn — not every fifth (C4) */
      inTick = false;
      paintHud(); SITES.forEach(paintSite); paintGuide();
    }

    function helpEvent() {
      if (!G.ev) return;
      if (G.res.anna < T.eventAsk) return say('Not enough grain to send — grow the fields.', '');
      pay({ anna: T.eventAsk }); G.res.katha += T.eventKatha; G.score += 20;
      say(byId[G.ev.id].name + ' eats well, and the story of the help travels further than the grain. +' + T.eventKatha + ' 📜', 'warm');
      G.ev = null; paintHud();
    }

    /* ================================================================
       INPUT — every action reachable by touch AND by keyboard.
       ================================================================ */
    function siteAt(el) {
      while (el && el !== host) { if (el.getAttribute && el.getAttribute('data-sab')) return el.getAttribute('data-sab'); el = el.parentNode; }
      return null;
    }
    /* where a place is on the glass, through the svg's own transform */
    function siteScreen(s) {
      var svg = D.querySelector('#sab-stage svg');
      if (!svg || !svg.getScreenCTM || !svg.createSVGPoint) return null;
      var m = svg.getScreenCTM(); if (!m) return null;
      var pt = svg.createSVGPoint(); pt.x = s.x; pt.y = s.y;
      return pt.matrixTransform(m);
    }
    /* A LAMP IS A FINGER WIDE, NOT A PIXEL WIDE. A town drawn 30px across on a phone
       is a target a thumb misses as often as it hits, and a miss on the map clears the
       choice. A tap that lands on no place takes the nearest one within a fingertip —
       the same 44px every other touch target in the family is held to. */
    var TAP_R = 30;
    function nearSite(e) {
      if (!e || typeof e.clientX !== 'number') return null;
      var stage = D.getElementById('sab-stage');
      if (!stage || !stage.contains(e.target) || actAt(e.target)) return null;
      var best = null, bd = TAP_R * TAP_R;
      SITES.forEach(function (s) {
        if (!onMap(s)) return;
        var p = siteScreen(s); if (!p) return;
        var dx = p.x - e.clientX, dy = p.y - e.clientY, d2 = dx * dx + dy * dy;
        if (d2 <= bd) { bd = d2; best = s.id; }
      });
      return best;
    }
    /* THE CHOSEN PLACE STAYS IN SIGHT. On a phone its sheet rises over the bottom of
       the map, so a town near the bottom would be chosen and then hidden by its own
       card. After the double-tap window (moving sooner would pull the second tap off
       the town) the map glides it into the clear ground. */
    var revealTm = null;
    function revealSel(id) {
      clearTimeout(revealTm);
      revealTm = setTimeout(function () {
        if (dead || city || sel !== id || !byId[id]) return;
        var st = D.getElementById('sab-stage'), p = siteScreen(byId[id]);
        if (!st || !p) return;
        var sr = st.getBoundingClientRect(), I = gwIns(), pad = 28;
        var x0 = sr.left + I.l + pad, x1 = sr.right - I.r - pad, y0 = sr.top + I.t + pad, y1 = sr.bottom - I.b - pad;
        if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) return;
        var sc = st.clientWidth / VZ.w;
        var dx = (p.x < x0 || p.x > x1) ? (p.x - (x0 + x1) / 2) / sc : 0;
        var dy = (p.y < y0 || p.y > y1) ? (p.y - (y0 + y1) / 2) / sc : 0;
        var from = { x: VZ.x, y: VZ.y };
        VZ.x += dx; VZ.y += dy; vzClamp();
        var to = { x: VZ.x, y: VZ.y };
        if (REDUCED || !W.requestAnimationFrame) { vzApply(); return; }
        VZ.x = from.x; VZ.y = from.y;
        var t0 = 0;
        var step = function (ts) {
          if (dead) return;
          if (!t0) t0 = ts;
          var k = Math.min(1, (ts - t0) / 260), e2 = 1 - Math.pow(1 - k, 3);
          VZ.x = from.x + (to.x - from.x) * e2; VZ.y = from.y + (to.y - from.y) * e2; vzApply();
          if (k < 1) W.requestAnimationFrame(step);
        };
        W.requestAnimationFrame(step);
      }, 480);
    }
    function onMouseDown(e) {
      var id = siteAt(e.target);
      if (id) {
        e.preventDefault();
        var g = D.getElementById('sab-' + id);
        if (g) g.focus({ preventScroll: true });
      }
    }
    /* a tap on the town: set down what is in the hand, or look at what stands there */
    function townTap(e) {
      if (!city || !town || e.target !== townCv) return false;
      if (overlay || G.sites[city].ask) return true;
      var c = town.hit(e); if (!c) return true;
      if (G.callAt || G.callsOpen) { G.callAt = null; openCall = null; G.callsOpen = false; paintCity(); return true; }
      if (hold) putDown(c[0], c[1]); else lookAt(c[0], c[1]);
      return true;
    }
    /* the held building follows a mouse, so a child sees where it will stand and what it would earn */
    function townHover(e) {
      if (!hold || !town || e.pointerType !== 'mouse' || e.target !== townCv) return;
      var c = town.hit(e), was = hold.cell; if (!c || (was && was.x === c[0] && was.y === c[1])) return;
      hold.cell = { x: c[0], y: c[1] }; holdUp();
    }
    /* the nearest thing with an action on it, SVG icons included */
    function actAt(el) {
      while (el && el !== host) {
        if (el.getAttribute && el.getAttribute('data-sab-act')) return el;
        el = el.parentNode;
      }
      return null;
    }
    function callRowAt(el) {
      var a = actAt(el);
      return a && a.getAttribute('data-sab-act') === 'call' ? a : null;
    }
    function onCallDown(e) { callDown = city ? callRowAt(e.target) : null; }
    function onCallUp(e) {
      var row = callDown; callDown = null;
      if (!row || !city) return;
      if (callRowAt(e.target) !== row) return;    /* lifted somewhere else */
      callTapAt = Date.now();
      try { showCall(city, row.getAttribute('data-c')); }
      catch (e5) { callTrouble('opening', e5); G.callAt = row.getAttribute('data-c'); }
      paintCity();
    }

    function onClick(e) {
      if (swallowClick) { swallowClick = false; return; }   /* that was a drag, not a tap */
      if (townTap(e)) return;
      /* WALK IT, DO NOT ASK closest().
         Element.closest does not exist on SVG elements in some engines, and
         half the controls in this game have an SVG icon inside them — so a tap
         that landed on the icon rather than the padding fell straight through
         the `e.target.closest ? ... : null` guard and did nothing at all. A
         parentNode walk works on every node there is. */
      var actEl = actAt(e.target);
      if (!actEl || actEl.id !== 'sab-menu') closeMore();
      if (actEl) {
        var a = actEl.getAttribute('data-sab-act');
        if (a === 'tabtech') { D.getElementById('sab-tech').click(); return; }
        if (a === 'zin')  { zoomTo(zlevel - 1, sel && byId[sel] ? byId[sel] : null); return; }
        if (a === 'zout') { zoomTo(zlevel + 1); return; }
        if (a === 'zreset') { zoomTo(2); return; }
        if (a === 'cjump' && city) {      /* a thing standing in the city opens its own card */
          var ck = String(actEl.getAttribute('data-t')).replace('sab-sec-', '');
          if (/^(works|quest|quarrel|hero|guru)$/.test(ck)) { try { showCall(city, ck); } catch (e6) { callTrouble('opening', e6); G.callAt = ck; } paintCity(); }
          return;
        }
        if (a === 'callshut') { G.callAt = null; openCall = null; G.callsOpen = false; paintCity(); return; }
        if (a === 'leave') { city = null; sel = null;   /* back to the whole map, with Mithu and the year on it, not to the panel they came in by */
          riddleWrong = false; riddleMiss = null; quiz = null; paintCity(); paintAll(); return; }
        if (a === 'khazana' && city && !G.tre[city]) {
          findKhazana();
          return;
        }
        if (a === 'job' && city) {
          var jj = jobsOf(city), jid = actEl.getAttribute('data-j'), dd = Number(actEl.getAttribute('data-d'));
          /* a role the city has not built the home for cannot be ADDED to;
             one already on the payroll may still be moved off */
          if (dd > 0 && !jobOpen(city, jid)) {
            say(DATA.jobs[jid].name + ' has nowhere to work yet — ' + jobNeed(city, jid) + '.', 'mist');
            return;
          }
          var total = 0;
          JOB_IDS.forEach(function (j2) { total += jj[j2]; });
          if (dd > 0 && total < popOf(city)) jj[jid]++;
          else if (dd > 0 && jj.kisan > 0 && jid !== 'kisan') { jj.kisan--; jj[jid]++; }   /* full town: new hands come off the fields */
          else if (dd < 0 && jj[jid] > 0) { jj[jid]--; jj.kisan++; }                        /* freed hands farm */
          touch(city); paintCity(); paintAll();
          /* hiring from a building's own card has to change that card, or the
             count under your thumb sits there stale and the button looks dead */
          if (openPiece && overlay) showPiece(openPiece.id, openPiece.pc);
          return;
        }
        if (a === 'deed' && city) {
          var qh = G.sites[city], sh = byId[city];
          if (!qh.hero || qh.hero.used) return;
          var hd = DATA.heroes[sh.kind];
          qh.hero.used = true; touch(city); G.score += 50;
          if (sh.kind === 'kheti') {
            G.res.anna += 120;
            SITES.forEach(function (x) { var w = G.sites[x.id]; if (w) w.neg = 0; });
            say(hd.name + ' brings the Golden Harvest — +120 \ud83c\udf3e, and every town stands proud again.', 'warm');
          } else if (sh.kind === 'shilpa') {
            if (!qh.mon && qh.lv >= 3) { qh.mon = true; saveSoon(); G.res.katha += 10;
              say(hd.name + ' raises ' + sh.works[2] + ' in a single season. Stone remembers.', 'warm');
            } else { G.res.kala += 100; say(hd.name + ' fills the workshops instead — +100 \ud83d\udee0\ufe0f.', 'warm'); }
          } else {
            var un2 = TECHS.filter(function (t) { return t.era <= G.era && !G.tech[t.id]; })[0];
            if (un2) { G.tech[un2.id] = true; say(hd.name + ' teaches ' + un2.name + ' to everyone, freely. ' + un2.what, 'warm'); }
            else { G.res.katha += 100; say(hd.name + ' tells the whole age\u2019s stories in one sitting — +100 \ud83d\udcdc.', 'warm'); }
          }
          paintCity(); paintAll(); return;
        }
        if (a === 'crown' && city) {
          var qc = G.sites[city], sc = byId[city];
          if (!qc.hero || qc.hero.used || G.era < T.kingdomEra || inKingdomOf(city)) return;
          if (reach(city).filter(function (o) { return awake(o); }).length + 1 < T.kingdomMin) return;
          qc.hero.used = true; touch(city); G.score += 80;
          G.kingdoms[city] = { name: 'The Kingdom of ' + sc.name, t: G.t };
          say('\ud83d\udc51 ' + sc.name + ' is crowned! Every town its roads reach now shares the kingdom\u2019s strength.', 'warm');
          paintCity(); paintAll(); return;
        }
        if (a === 'peace' && city && inDispute(city)) {
          settleQuarrel(Number(actEl.getAttribute('data-i')));
          paintCity(); paintAll(); return;
        }
        if (a === 'build' && city) {
          if (overlay) showOverlay(null);
          buildIn(city, actEl.getAttribute('data-b'));
          paintCity(); paintAll(); return;
        }
        /* WHICH WAY THE CITY GROWS */
        if (a === 'growdir') { growTo(actEl.getAttribute('data-c'), actEl.getAttribute('data-d')); paintAll(); if (city) paintCity(); return; }
        /* ==============================================================
           MOVING WHAT IS ALREADY BUILT
           ==============================================================
           A deliberate divergence, and the adjacency rules are what force it. Civ
           will not let you move a district, and that is a fair bargain with an adult
           who knew the rule when they placed it. A child meets the rule FOR THE FIRST
           TIME by placing something in the wrong spot — that is how they learn it —
           and a board where the first four lessons are permanent is a board they stop
           touching. So a thing can be lifted and set down again for a third of its
           price: enough that where it goes still matters, little enough that finding
           out is not a punishment. */
        if (a === 'piecemove' && city && openPiece) { var mv = openPiece.pc; showOverlay(null); hold = { p: mv.p, from: [mv.x, mv.y] }; curs = null; blip('tap'); say('Where should it go? Tap an empty plot.', ''); paintCity(); return; }
        if (a === 'piecenew' && city && openPiece) { var nw = openPiece.pc; showOverlay(null); hold = { p: nw.p }; putDown(nw.x, nw.y); hold = null; return; }
        if (a === 'piececlear' && city && openPiece) { var cl = openPiece.pc; showOverlay(null); takeDown(city, cl); paintAll(); paintCity(); return; }
        /* the great work of a city: its card, from the shelf or from the plinth itself */
        if (a === 'great' && city) { hold = null; showCall(city, 'works'); paintCity(); return; }
        if (a === 'people' && city) { G.kitTab = G.kitTab === 'people' ? null : 'people'; hold = null; curs = null; paintCity(); return; }
        if (a === 'citylamps' && city) { showOverlay('<h3>Four lamps for ' + esc(nameOf(byId[city])) + '</h3><ul class="ng-goals sab-lamps4">' + lampsList(city) + '</ul><div class="row"><button class="sab-btn go" data-sab-act="ovclose">Good</button></div>', 'panel'); return; }
        if (a === 'undo') { undoNow(); return; }
        if (a === 'kitdrop') { hold = null; paintCity(); return; }
        /* ADOPTING A CUSTOM, and slotting the card it opens */
        if (a === 'riti') {
          adoptRiti(actEl.getAttribute('data-r'));
          paintTech(); paintAll(); return;
        }
        if (a === 'pol') {
          slotPol(actEl.getAttribute('data-p'), +actEl.getAttribute('data-s') || 0);
          paintTech(); paintAll(); return;
        }
        if (a === 'polclear') {
          var cs = +actEl.getAttribute('data-s') || 0;
          if (G.pol) G.pol[cs] = null;
          paintTech(); paintAll(); return;
        }
        /* THE WORLD PANEL — who is out there and what they are asking for */
        if (a === 'turn') { stepTurn(); return; }
        if (a === 'railgo') {
          var rg = actEl.getAttribute('data-g');
          if (rg && byId[rg]) { sel = rg; targeting = false; zoomTo(byId[rg]); paintAll(); }
          return;
        }
        if (a === 'hush') {
          if (!G.hushed) G.hushed = {};
          /* G.t + 1, NOT G.t. Storing the turn number as the marker meant a row
             dismissed on turn 0 stored 0, which is falsy, so the filter that hides
             hushed rows never hid it — the button appeared to do nothing, and only on
             the first turn of a game, which is the one turn every child sees. Keeping
             the turn (rather than `true`) leaves room for hushes that expire. */
          G.hushed[actEl.getAttribute('data-k')] = G.t + 1;
          paintAll(); return;
        }
        if (a === 'sisters') {
          var sis = sisters(), rem = remembered();
          showOverlay('<div class="mono">The rest of India</div>' +
            '<h3>' + rem.lit + ' of ' + rem.all + ' lamps lit — ' + rem.pct + '%</h3>' +
            '<p>These places are not yours to light and their troubles are not yours to cause. ' +
            'The meter counts every lamp in India, not only the ones on your roads, and it only ' +
            'ever goes up — so somebody else waking a town is good news here.</p>' +
            (sis.length ? '<ul style="margin:6px 0;padding-left:18px">' + sis.map(function (x) {
              return '<li class="tiny"><b>' + esc(nameOf(x)) + '</b> sleeps, off your roads.</li>';
            }).join('') + '</ul>' : '<p class="tiny">Every place you have found is on a road of yours.</p>') +
            '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Back</button></div>');
          return;
        }
        if (a === 'advise') { doAdvice(); return; }
        if (a === 'digest') {
          var lg = (G.log || []).slice(0, 12).map(function (l) {
            return '<li><b>year ' + (l.t + 1) + '</b> ' + esc(l.s) + '</li>';
          }).join('');
          /* AND THE REPLAY: which lamp lit when, which is the emotional payoff of a
             game that spans five thousand years and was nowhere on screen. */
          var lit = SITES.filter(function (x) { return G.sites[x.id].litAt != null; })
            .sort(function (a8, b8) { return G.sites[a8.id].litAt - G.sites[b8.id].litAt; })
            .map(function (x) {
              return '<li><b>year ' + (G.sites[x.id].litAt + 1) + '</b> ' + esc(nameOf(x)) + ' woke</li>';
            }).join('');
          showOverlay('<div class="mono">What has been happening</div>' +
            '<h3>The last dozen things</h3>' +
            '<ul class="sab-log">' + (lg || '<li>Nothing yet.</li>') + '</ul>' +
            (lit ? '<div class="mono">Every lamp, in the order you lit it</div><ul class="sab-log">' + lit + '</ul>' : '') +
            '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Back</button></div>');
          return;
        }
        /* what one of the three things is for, and where this year's comes from */
        if (a === 'resmean') {
          var rk = actEl.getAttribute('data-k'), rn = netOf()[rk], rd = aYear(rn);
          showOverlay('<div class="sab-resface">' + ICON[rk] + '</div><h3>' + RES_NAME[rk] + '</h3>' +
            '<p class="sab-say">' + { anna: 'Feeds your people. Every one of them eats, every year.', kala: 'Builds: homes, workshops, wells and roads.', katha: 'Lights lamps, pays for ideas and turns the age.' }[rk] + '</p>' +
            '<div class="sab-ledger"><div><span>You have</span><b>' + Math.floor(G.res[rk]) + '</b></div><div><span>Next year</span><b>' + (rd > 0 ? '+' : '') + rd + '</b></div>' +
            (rk === 'anna' ? '<div><span>The stores hold</span><b>' + storeCap() + '</b></div>' : '') + '</div>' +
            '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Good</button><button class="sab-btn" data-sab-act="yields">Where it comes from</button></div>');
          return;
        }
        if (a === 'yields') {
          var yc = actEl.getAttribute('data-c') || city || sel;
          if (!yc) SITES.forEach(function (x) { if (!yc && onMap(x) && awake(x.id) && !isHer(x.id)) yc = x.id; });
          if (yc) yieldCard(yc); return;
        }
        if (a === 'scen') {
          var sid3 = actEl.getAttribute('data-s');
          overlay = null; patch(D.getElementById('sab-ovhost'), '');
          wipe(); startScenario(sid3); return;
        }
        if (a === 'dedicate') {
          G.ded = actEl.getAttribute('data-d');
          var dd3 = null; DEDS.forEach(function (x) { if (x.id === G.ded) dd3 = x; });
          overlay = null; patch(D.getElementById('sab-ovhost'), '');
          say('This age is dedicated to ' + (dd3 ? dd3.name : '') + '. ' + (dd3 ? dd3.what : ''), 'warm');
          paintAll(); return;
        }
        if (a === 'timeline') {
          var past = (G.ages || []).map(function (a4) {
            return workCard(a4.good ? 'built' : '', false, '<span class="mk">' + (a4.good ? '★' : '·') + '</span>', a4.name,
              (a4.good ? 'a golden age' : 'a quiet age') + ' — ' + a4.score + ' of ' + a4.bar, '', '');
          }).join('');
          showOverlay('<div class="mono">The ages behind you</div>' +
            '<h3>Five thousand years, so far</h3>' +
            '<div class="sab-works">' + (past ||
              '<p>The first age is still going.</p>') + '</div>' +
            '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Back</button></div>');
          return;
        }
        if (a === 'world') {
          var rows2 = partnersNow().filter(function (pd2) { return !G.camp || (G.camp.partners || {})[pd2.id]; }).map(function (pd2) {
            var r3 = (G.req || {})[pd2.id];
            var can = canSupply(pd2.wants);
            var pr = Math.round(marketPrice(pd2.wants) * 100);
            return workCard(r3 ? 'now' : '', false, '<span class="mk">' + (G.diaspora && G.diaspora[pd2.id] ? '⚑' : favour(pd2.id) ? '★' : '○') + '</span>', pd2.name, pd2.blurb,
              '<span class="sab-opens">wants ' + esc(pd2.wants) + (campOff('favour') ? '' : ' · paying ' + pr + '% · favour ' + favour(pd2.id)) + '</span>' +
              (r3 ? '<span class="sab-need">asking now — ' + Math.max(0, r3.due - G.t) + ' years left</span>' : ''),
              r3 ? (can ? '<button class="sab-btn go" data-sab-act="fill" data-p="' + pd2.id + '">Send it</button>'
                        : '<span class="sab-need">no road reaches it</span>')
                : campOff('favour') ? '<span class="sab-need">not asking now</span>'
                : '<button class="sab-btn" data-sab-act="envoy" data-p="' + pd2.id + '"' +
                  (G.res.katha >= 20 ? '' : ' disabled') + '>Send an envoy <span class="ct">20 📜</span></button>');
          }).join('');
          showOverlay('<div class="mono">The sea roads</div>' +
            '<h3>Who is out there</h3>' +
            '<p>Nobody here is an enemy and nobody can be.</p>' +
            '<div class="sab-works">' + (rows2 || '<p>No ships this age.</p>') + '</div>' +
            '<details class="sab-know"><summary>Know more</summary><p>They ask, they pay, and they remember — and the price of a thing falls the more of it you sell, so a realm that reaches ' +
            'many different places is worth more than a big one.</p></details>' +
            '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Back</button></div>');
          return;
        }
        if (a === 'fill') { fillRequest(actEl.getAttribute('data-p')); paintAll(); act('world'); return; }
        /* AN ENVOY IS FAVOUR BOUGHT WITH STORIES, not with grain — the only currency
           this game lets you spend on somebody else's goodwill. */
        if (a === 'envoy') {
          var ep = actEl.getAttribute('data-p');
          if (G.res.katha < 20 || campOff('favour')) return;
          pay({ katha: 20 });
          if (!G.fav) G.fav = {};
          G.fav[ep] = favour(ep) + 1;
          var en = ''; PARTNERS.forEach(function (x) { if (x.id === ep) en = x.name; });
          say('An envoy sails for ' + en + ' with a season of stories. Favour ' + favour(ep) + '.', 'warm');
          maybeDiaspora(ep);
          paintAll(); act('world'); return;
        }
        if (a === 'khushi') {
          var gr = goodsReached(), ks = Object.keys(gr).sort();
          showOverlay('<div class="mono">Khushi — what the roads reach</div>' +
            '<h3>' + khushiHave() + ' of ' + khushiWant() + ' kinds of thing</h3>' +
            '<p>A realm is content when its roads reach enough DIFFERENT places — not enough places. ' +
            'Eight farming towns are eight of the same thing; a farm, a workshop and a school are three. ' +
            (restless() ? 'Yours is short by ' + restless() + '. Reach somewhere unlike home and it lifts — ' +
              'nothing is lost meanwhile, the towns just work slower.'
                        : 'Yours has plenty, and every town works at full pace.') + '</p>' +
            (ks.length ? '<ul style="margin:6px 0 0;padding-left:18px">' + ks.map(function (k2) {
              return '<li class="tiny">' + esc(k2) + ' ×' + gr[k2] + '</li>'; }).join('') + '</ul>'
                       : '<p class="tiny">No road reaches anything yet.</p>') +
            '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">I see</button></div>' +
            '<div class="row"><button class="sab-btn" data-sab-act="sisters">And the rest of India</button></div>');
          return;
        }
        if (a === 'calls' && city) {
          if (G.callAt) { G.callAt = null; openCall = null; G.callsOpen = true; }
          else G.callsOpen = !G.callsOpen;
          paintCity(); return;
        }
        if (a === 'callback' && city) {
          G.callAt = null; openCall = null; G.callsOpen = true; paintCity(); return;
        }
        if (a === 'call' && city) {
          /* the row already answered on pointerup; this is the click that
             followed it, and opening the same card twice would close it */
          if (Date.now() - callTapAt < 900) return;
          try { showCall(city, actEl.getAttribute('data-c')); }
          catch (e6) { callTrouble('opening', e6); G.callAt = actEl.getAttribute('data-c'); }
          paintCity(); return;
        }
        if (a === 'kitpick' && city) { pickKind(actEl.getAttribute('data-p')); return; }
        /* a scroll that asks for water: straight to the one building that answers it */
        if (a === 'kitwater' && city) { G.callAt = null; openCall = null; G.callsOpen = false; G.kitTab = null; hold = null; pickKind('tank'); return; }
        if (a === 'village' && sel) { var vw = foundVillage(sel); if (vw) say('A village waits — ' + vw + '.', ''); return; }
        if (a === 'gowarn') {
          if (!G.warn || !byId[G.warn.id]) return;
          sel = G.warn.id; targeting = false;
          act('city'); return;
        }
        if (a === 'mon' && city) {
          beginMon(city);
          paintCity(); paintAll(); return;
        }
        if (a === 'cap' && city) {
          if (!canPay(T.capCost)) return;
          pay(T.capCost);
          var was = G.capital; G.capital = city; touch(city); G.score += 25;
          say(was
            ? 'The capital moves from ' + byId[was].name + ' to ' + byId[city].name + ', as it once moved to Pataliputra.'
            : byId[city].name + ' is the capital now. The realm has a heart.', 'warm');
          paintCity(); paintAll(); return;
        }
        if (a === 'quizstart' && city) {
          quizStart(city); showCall(city, 'guru');
          paintCity(); return;
        }
        if (a === 'quizaage' && city) { G.callAt = null; openCall = null; quiz = null; riddleMiss = null; riddleWrong = false; paintCity(); paintAll(); return; }
        if (a === 'quiz' && city && quiz) {
          if (riddleMiss) return;
          var po = actEl.getAttribute('data-o'), qs = byId[quiz.of], qright = po === askList(qs)[quiz.qi || 0].o[0];
          reportAnswer('ask:' + quiz.of + ':' + (quiz.qi || 0), qright);
          if (qright) {
            var payq = quiz.of === city ? T.quizPay : T.quizFarPay;
            if (G.tech.press) payq *= 2;   /* a thousand copies by morning */
            G.res.katha += payq; G.score += 10; G.quizAt[city] = G.t; touch(city);
            /* the chapter's teacher counts right answers, and the cities they were about (E5) */
            if (G.camp) { var tq = G.camp.taught || (G.camp.taught = {}); tq[city] = tq[city] || {};
              tq[city][quiz.of] = (tq[city][quiz.of] || 0) + 1; }
            say('Well answered — +' + payq + ' \ud83d\udcdc from the gurukul of ' + byId[city].name + '.', 'warm');
            quiz = null; riddleWrong = false; G.callAt = null; openCall = null;
            var gq = actEl.getBoundingClientRect(); floatAt(gq.left + gq.width / 2, gq.top, '+' + payq + ' 📜', 'big');
          } else {
            /* one try: the answer and its source, the teacher rests, and nothing is paid */
            riddleWrong = true; G.quizAt[city] = G.t;
            riddleMiss = { ans: askList(qs)[quiz.qi || 0].o[0], src: (qs.sources || [])[0] || '' };
          }
          paintCity(); paintAll(); return;
        }
        if (a === 'qcarry' && city) {
          if (G.res.kala >= T.eventAsk && connected(city)) {
            pay({ kala: T.eventAsk }); finishQuest(city, 'The carts roll in.');
            paintCity(); paintAll();
          }
          return;
        }
        if (a === 'qutsav' && city) {
          var keep = sel; sel = city; act('utsav'); sel = keep;
          paintCity(); return;
        }
        if (a === 'qriddle' && city) {
          if (riddleMiss) return;
          var pick = actEl.getAttribute('data-o'), site = byId[city], rright = pick === site.ask.o[0];
          reportAnswer('ask:' + city + ':0', rright);
          if (rright) { riddleWrong = false; finishQuest(city, 'Well answered!'); }
          else { riddleWrong = true; riddleMiss = { ans: site.ask.o[0], src: (site.sources || [])[0] || '' }; }
          save(G); paintCity(); paintAll(); return;
        }
        if (a === 'qriddleaage' && city) {
          /* the scroll closes: the telling is learned, and only a first-try answer was ever paid */
          riddleMiss = null; riddleWrong = false;
          if (G.quests[city]) { delete G.quests[city]; G.qdone++; }
          say('Now you know it — ' + byId[city].name + '’s own telling. The next scroll will come.', 'sab-good');
          save(G); paintCity(); paintAll(); return;
        }
        if (a === 'tech') {
          beginTech(actEl.getAttribute('data-t'));
          paintTech(); paintAll(); return;
        }
        if (a === 'techclose') { techOpen = false; paintTech(); paintAll(); return; }
        if (a === 'restart2' && G.camp) { startChapter(G.camp.ch); return; }
        if (a === 'restart2') { wipe(); FREE0 = null; G = fresh(); goalInit(true); sel = null; kbd = null; targeting = false;
          overlay = null; VZ = { x: 0, y: 0, w: 1000, h: 1100 };
          shell(); bindHud(); zlevel = 1; fitFound(true); say('A new dawn at Dholavira.', 'warm'); return; }
        if (a === 'ovclose') { showOverlay(null); paintAll(); if (city) paintCity(); maybeEnd(); return; }
        if (a === 'foe') { foeCard(); return; }
        if (a === 'foego') { var f0 = foe(); showOverlay(null); if (f0 && city !== f0.id) { sel = f0.id; act('city'); } else { paintAll(); if (city) paintCity(); } return; }
        if (a === 'fightgo') { fightGo(); return; }
        if (a === 'fightno') { showOverlay(null); fightOver(0, 1, 1); return; }
        if (a === 'fightadv') { showOverlay(null); paintAll(); advance(); save(G); return; }
        if (a === 'advgo') { showOverlay(null); advance(); save(G); return; }
        if (a === 'advno') { advAsked = false; showOverlay(null); paintAll(); return; }
        if (a === 'finish') {
          showOverlay(null);
          /* the result contract (docs/32): no second currency, and the riddles it asked */
          var asked2 = G.camp ? Object.keys(G.camp.asked).length : 0;
          var right2 = G.camp ? Object.keys(G.camp.asked).filter(function (k) { return G.camp.asked[k] === 'right'; }).length : 0;
          if (typeof done === 'function') done({ win: true, score: G.score, asked: asked2, firstTryRight: right2, level: (opts && opts.level) || 1 });
          return;
        }
        /* THE START SCREEN'S THREE LENGTHS, and the campaign's own doors */
        if (a === 'mode') {
          var mm = actEl.getAttribute('data-m');
          if (mm === 'resume') { resumeGame(); return; }
          if (mm === 'camp') {
            var rc0 = lampsRec().run, cn = +actEl.getAttribute('data-n') || 1;
            if (rc0 && rc0.camp && rc0.camp.ch === cn && !rc0.won) { G = rc0; resumeGame(true); return; }
            startChapter(cn); return;
          }
          if (FREE0 && FREE0.mode === mm && !FREE0.won) { G = FREE0; resumeGame(true); return; }
          startMode(mm); return;
        }
        if (a === 'campstart') { startChapter(+actEl.getAttribute('data-n') || 1); return; }
        if (a === 'campgo') { G.camp.started = true; showOverlay(null); paintAll(); return; }
        if (a === 'lampmap') { showOverlay(lampMapHTML()); return; }
        if (a === 'epilogue') { if (allLit()) showOverlay(epilogueHTML()); return; }
        if (a === 'criddle' && G.camp) { campAnswer(actEl.getAttribute('data-r'), actEl.getAttribute('data-o')); return; }
        return act(a);
      }
      if (city) return;
      var id = siteAt(e.target) || nearSite(e);
      if (id) {
        if (G.ev && id === G.ev.id) return helpEvent();
        if (targeting) return tryRoute(id);
        /* ENTERING IS A DOUBLE TAP, AND WE COUNT IT OURSELVES.
           The browser's own dblclick could not be used: selecting a city
           repaints the map, which replaces the very node the second click
           would have landed on, so no dblclick ever fired on a city that
           was not ALREADY selected — a child had to double-click twice, once
           to select and once to enter, which is not what double-click means.
           Timing the two taps here works whatever the repaint does, and gives
           touch the same gesture, which dblclick never reliably did. */
        var now = Date.now();
        var again = lastTap.id === id && now - lastTap.t < 450;
        lastTap = { id: id, t: now };
        var qd = G.sites[id];
        /* ON A PHONE, A TAP ON THE PLACE YOU HAVE ALREADY CHOSEN GOES IN — at any
           pace. A double tap is a gesture you have to be told about; "tap it, then tap
           it again" is the one every phone already taught. */
        if (!again && lastPtr !== 'mouse' && sel === id && qd && !qd.zzz && !overlay) again = true;
        if (again && qd && !qd.zzz && qd.fade < 0) {
          lastTap = { id: null, t: 0 };
          sel = id; kbd = id; act('city');
          return;
        }
        sel = id; kbd = id; paintAll();
        if (gm) revealSel(id);
        return;
      }
      if (targeting) { targeting = false; say('Road put away.', ''); paintSheet(); }
    }
    /* Listens in the CAPTURE phase, because the app shell also listens on the document
       and its Escape means "go home" — attached before this engine existed, so bubble
       order cannot be won. Capture runs first; every key the game actually consumes is
       stopped there, and every key it does not falls through to the shell untouched.
       So Esc closes the city, then cancels a route, then clears the selection — and
       only with nothing left open does it hand you back to the app. A door, then a
       door, then the front door. */
    function onKey(e) {
      if (dead) return;
      var eat = function () { e.preventDefault(); e.stopPropagation(); };
      if (fight) { if (e.key === 'Escape') { eat(); if (!fight.s.key(e)) fight.s.out(); } else if (fight.s.key(e)) eat(); return; }
      /* THE TURN HAS A KEY, everywhere, even standing in a city — the house rule is
         that everything works by finger AND by key, and the turn is now the most
         used verb in the game. */
      if ((e.key === ' ' || e.key === 'Spacebar') && !overlay && !quiz) { eat(); stepTurn(); return; }
      if ((e.key === 'n' || e.key === 'N') && !overlay) { eat(); gotoNextDecision(); return; }
      if ((e.key === 'z' || e.key === 'Z') && !overlay) { eat(); undoNow(); return; }
      if (city) {
        /* Escape unwinds one thing at a time, innermost first: the card, the list, the thing in the hand,
           the plot pointed at, and only then the city */
        if (e.key === 'Escape' && overlay) { eat(); showOverlay(null); paintAll(); paintCity(); maybeEnd(); return; }
        if (e.key === 'Escape' && G.callAt) {
          eat(); G.callAt = null; openCall = null; G.callsOpen = true; paintCity(); return;
        }
        if (e.key === 'Escape' && G.callsOpen) { eat(); G.callsOpen = false; paintCity(); return; }
        if (e.key === 'Escape' && (hold || curs)) { eat(); hold = null; curs = null; paintCity(); return; }
        if (e.key === 'Escape') { eat(); city = null; sel = null; riddleWrong = false; riddleMiss = null; quiz = null; paintCity(); paintAll(); return; }
        if (overlay) { if (e.key === 'Enter') { var f7 = D.activeElement; if (!f7 || !f7.closest || !f7.closest('#sab-ovhost')) { eat(); var g7 = D.querySelector('#sab-ovhost [data-sab-act]'); if (g7) g7.click(); } } return; }
        /* A GROWTH IS POINTED WITH THE SAME ARROWS THAT ARE ON THE PICTURE */
        if (G.sites[city].ask) { var gd7 = { ArrowUp: 'n', ArrowDown: 's', ArrowLeft: 'w', ArrowRight: 'e' }[e.key]; if (gd7) { eat(); if (waysOf(city).some(function (d) { return d.id === gd7; })) { growTo(city, gd7); paintAll(); paintCity(); } } return; }
        /* THE ARROWS MOVE OVER THE PLOTS, Enter builds or looks, 1 to 9 pick from the shelf (nagar.js has the same keys) */
        var mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key], op = NC.open(G.sites[city]);
        if (mv) {
          eat(); var c7 = hold ? (hold.cell ? [hold.cell.x, hold.cell.y] : hold.best) : curs, n7 = c7 ? [Math.max(op[0], Math.min(op[2], c7[0] + mv[0])), Math.max(op[1], Math.min(op[3], c7[1] + mv[1]))] : [NC.C, op[3]];
          if (hold) hold.cell = { x: n7[0], y: n7[1] }; else curs = n7; holdUp();
          var at7 = plotAt(city, n7[0], n7[1]); say('Row ' + (n7[0] - op[0] + 1) + ', plot ' + (n7[1] - op[1] + 1) + '. ' + (hold ? plotWords(hold.p, n7).map(function (w) { return w[0]; }).join('. ') : NC.great(n7[0], n7[1]) ? byId[city].works[2] : at7 ? kindName(at7.p, at7.f) : 'Empty') + '.', '');
          paintCity(); if (townCv) townCv.focus({ preventScroll: true }); return;
        }
        if (e.key === 'Enter' && (D.activeElement === townCv || D.activeElement === D.body)) {
          var p7 = hold ? (hold.cell ? [hold.cell.x, hold.cell.y] : hold.best) : curs; if (!p7) return;
          eat(); if (hold) putDown(p7[0], p7[1]); else lookAt(p7[0], p7[1]); return;
        }
        if (/^[1-9]$/.test(e.key) && sysOn('buildings') && !G.sites[city].zzz) { eat(); var k7 = KINDS9[+e.key - 1]; if (k7 === 'gate') { hold = null; showCall(city, 'works'); paintCity(); } else pickKind(k7); return; }
        if (e.key === 'm' || e.key === 'M') { eat(); doAdvice(); return; }
        return;   /* inside the city, buttons are tabbable and Esc is the door */
      }
      if (techOpen) {
        if (e.key === 'Escape') { eat(); techOpen = false; paintTech(); paintAll(); }
        return;
      }
      if (overlay) {
        /* number keys pick a riddle's option (docs/32); Enter never guesses for you */
        var ropts = D.querySelectorAll('#sab-ovhost [data-sab-act="criddle"]');
        if (ropts.length) {
          var ki = +e.key;
          if (ki >= 1 && ki <= ropts.length) { eat(); ropts[ki - 1].click(); }
          else if (e.key === 'Enter' || e.key === 'Escape') eat();
          return;
        }
        if (e.key === 'Enter' || e.key === 'Escape') { eat(); var f = D.querySelector('#sab-ovhost [data-sab-act]'); if (f) f.click(); }
        return;
      }
      var k = e.key;
      if (k === '+' || k === '=') { eat(); zoomTo(zlevel - 1, kbd && byId[kbd] ? byId[kbd] : null); return; }
      if (k === '-' || k === '_') { eat(); zoomTo(zlevel + 1); return; }
      if (k === '0') { eat(); VZ = { x: 0, y: 0, w: 1000, h: 1100 }; vzApply(); return; }
      if (k === 'p' || k === 'P') { eat(); return togglePause(); }
      if (k === 'h' || k === 'H') { eat(); return helpEvent(); }
      if (k === 'Escape') {
        if (!targeting && !sel) return;            /* nothing open: the shell may take it home */
        eat(); targeting = false; sel = null; paintAll(); return;
      }
      if (k === 'Enter' || k === ' ') {
        if (kbd) { eat();
          if (targeting) return tryRoute(kbd);
          sel = kbd; paintAll(); }
        return;
      }
      if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'Tab' && !e.shiftKey) { eat(); step(1); return; }
      if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'Tab') { eat(); step(-1); return; }
      if (sel && k === '5') { eat(); act('explore'); return; }
      if (sel && k >= '1' && k <= '4') {
        eat();
        var q = G.sites[sel];
        if (q.zzz) { if (k === '1') act('wake'); return; }
        if (k === '1') act('grow'); if (k === '2') act('route'); if (k === '3') act('utsav');
        if (k === '4') act('city');
      }
    }
    function step(dir) {
      var vis = order.filter(function (id) { return onMap(byId[id]); });
      var i = vis.indexOf(kbd); i = i < 0 ? 0 : (i + dir + vis.length) % vis.length;
      kbd = vis[i];
      /* keyboard is the one place the reveal is WANTED: arrows move you to a lamp,
         and a lamp you cannot see is not navigation. Pointer focus never scrolls. */
      var el = D.getElementById('sab-' + kbd); if (el) el.focus();
      SITES.forEach(paintSite);
    }
    function syncPauseBtn() {
      var b = D.getElementById('sab-pause');
      if (!b) return;
      b.textContent = pause ? '▶ Play' : '⏸ Pause';
      b.setAttribute('aria-label', pause ? 'Play' : 'Pause');
      b.setAttribute('aria-pressed', String(pause));
      b.hidden = !turnMs();          /* in Sochna there is nothing to pause */
      liveKick();                    /* a world played again rolls its carts again */
    }
    function togglePause() {
      pause = !pause;
      syncPauseBtn();
      say(pause ? 'The world holds its breath.' : '', '');
    }

    /* ================================================================
       THE CLOCK — how long a turn is, and who decides it passes
       ================================================================ */
    function turnMs() { return (SPEED_BY[G.speed] || SPEED_BY.standard).ms; }
    function armClock() {
      if (timer) { clearInterval(timer); timer = null; }
      var ms = turnMs();
      if (ms && !D.hidden) timer = setInterval(tick, ms);
    }
    function setSpeed(id) {
      if (!SPEED_BY[id]) return;
      G.speed = id;
      if (!turnMs()) pause = false;      /* a stopped world cannot also be paused */
      armClock(); syncPauseBtn(); paintAll();
      say(SPEED_BY[id].name + ' — ' + SPEED_BY[id].what + '.', '');
    }
    /* AGLA SAAL — next year. One turn, asked for, from wherever you are standing. */
    function stepTurn() {
      if (G.won || dead || overlay || fight) return;
      blip('turn');
      tick(true);
      paintAll(); if (city) paintCity();
      floatYields(); arrive();
    }

    /* WHAT IS WAITING ON A DECISION THAT CAN BE MISSED. Not the whole bell: a
       monument you could start is not urgent, and stopping the world for it would
       stop the world for ever. These three have deadlines — the help that expires,
       the quarrel that festers, the blow that lands — and they are exactly the
       things the running clock used to decide on the player's behalf. */
    function pendingDecision() {
      if (G.ev) return 'a neighbour is asking for grain';
      if (G.disp) return 'a quarrel to settle';
      if (G.warn) return 'something is coming to ' + nameOf(byId[G.warn.id]);
      return null;
    }

    /* ================================================================
       UNDO — one spend, taken back
       ================================================================
       Civ does not have this and should not: an adult who mis-clicks has chosen
       badly and that is the game. A nine-year-old who mis-taps has been robbed of
       sixty anna by a finger, and the session ends there. So every purchase — and
       only a purchase, which is why the hook is inside pay() where all six of them
       meet — leaves a snapshot behind, good until the turn turns. In Sochna that is
       exactly as long as the decision itself. */
    /* AND IT MUST NOT REWIND THE WORLD. The first cut snapshotted inside pay() and
       allowed the undo for the rest of the turn, which meant a purchase made early in
       a turn could be taken back AFTER the raid that landed later in it — undoing the
       mist, which is precisely what this must never do. Two rules close it:

         · a snapshot is only taken OUTSIDE a turn, so the queue's own spending (which
           the player already authorised when they set the plan) leaves none, and
         · the snapshot dies the moment a turn passes, counted by a sequence number
           rather than G.t, so nothing that happened in a turn can ever be inside the
           window that undoes it.

       What is left is exactly the misclick: the spend you have not yet lived with. */
    var undoSnap = null, tickSeq = 0, inTick = false;
    function undoPoint() {
      if (inTick) return;
      try { undoSnap = { seq: tickSeq, g: JSON.parse(JSON.stringify(G)) }; } catch (e) { undoSnap = null; }
    }
    function canUndo() { return !!(undoSnap && undoSnap.seq === tickSeq && !G.won); }
    function undoNow() {
      if (!canUndo()) return;
      G = undoSnap.g; undoSnap = null;
      sel = null; targeting = false; hold = null;
      armClock(); paintAll(); if (city) paintCity();
      say('Taken back.', 'warm');
    }

    /* THE NEXT THING THAT WANTS YOU. Civ's blinking End Turn, which is really a
       promise: you will never have to hunt the map for what you forgot. */
    function decisionList() {
      var out = [];
      if (G.warn && byId[G.warn.id]) out.push({ id: G.warn.id, why: 'a warning' });
      if (G.disp) out.push({ id: G.disp.a, why: 'a quarrel' });
      SITES.forEach(function (s) {
        if (!onMap(s) || !awake(s.id)) return;
        var w = cityJobsWaiting(s.id);
        if (w.length) out.push({ id: s.id, why: w[0].name.toLowerCase() });
      });
      return out.filter(function (x, i, a) {
        return byId[x.id] && a.findIndex(function (y) { return y.id === x.id; }) === i;
      });
    }
    function gotoNextDecision() {
      var L = decisionList();
      if (!L.length) { say('Nothing is waiting — the realm is yours to shape.', 'warm'); return; }
      var next = L.find(function (x) { return x.id !== sel; }) || L[0];
      sel = next.id; targeting = false;
      zoomTo(byId[next.id]); paintAll();
      say(nameOf(byId[next.id]) + ' — ' + next.why + '.', '');
    }

    /* THE CITY'S PLAN — Civ's production queue, which is the difference between
       deciding once and deciding forty times. Buildings and the monument queue
       here because neither needs a cell chosen; what goes on the board is placed
       by hand, because placing it IS the decision (see the adjacency rules). */
    function planStep(id) {
      var q = G.sites[id];
      if (!q || q.zzz || q.her || !q.plan || !q.plan.length) return;
      var head = q.plan[0];
      if (head.kind === 'building') {
        if (!NC.KIND_OF[head.id] || q.bld[head.id] || !bestFor(id, NC.KIND_OF[head.id])) { q.plan.shift(); return planStep(id); }
        if (!placeable(id, NC.KIND_OF[head.id])) return;
        buildKind(id, NC.KIND_OF[head.id]); q.plan.shift();
        say(bldName(head.id) + ' built in ' + nameOf(byId[id]) + '. It was next in the plan.', 'warm');
      } else if (head.kind === 'monument') {
        /* a monument is the city's own work (monB), not the realm's research slot */
        if (q.mon || q.monB || !monAllowed(id)) { q.plan.shift(); return; }
        if (q.lv < 3) return;                       /* wait for the town to grow */
        var mc = costOf(T.monCost[byId[id].era], 'monument');
        if (!canPay(mc)) return;
        pay(mc); q.monB = { at: G.rt, dur: monDur(id) };
        touch(id); q.plan.shift();
        say('The foundation is laid at ' + nameOf(byId[id]) + ' \u2014 it was next in the plan.', 'warm');
      }
    }
    function planAdd(id, kind, what) {
      var q = G.sites[id]; if (!q) return;
      if (!q.plan) q.plan = [];
      if (q.plan.length >= 4) { say('Four things is a plan; five is a wish.', ''); return; }
      if (q.plan.some(function (x) { return x.kind === kind && x.id === what; })) return;
      q.plan.push({ kind: kind, id: what });
      say('Added to the plan at ' + nameOf(byId[id]) + '.', '');
    }

    /* ================================================================
       BOOT — resume a saved sabhyata or begin at Dholavira
       ================================================================ */
    var saved = load();
    LAMPS = (saved && saved.lamps) || null; lampsRec();
    /* the free game's slot and the campaign's chapter in progress, each resumable on its own */
    var FREE0 = (saved && !saved.won && saved.sites && saved.sites[FIRST]) ? saved : null;
    if (FREE0) delete FREE0.lamps;
    var RUN0 = (LAMPS.run && !LAMPS.run.won && LAMPS.run.sites && LAMPS.run.camp) ? LAMPS.run : null;
    G = FREE0 || fresh();
    /* saves from before the quest scrolls simply gain empty ones */
    G.quests = G.quests || {}; G.qdone = G.qdone || 0; G.lastq = G.lastq || 0;
    G.tech = G.tech || {}; G.capital = G.capital || null; G.disp = G.disp || null;
    G.lastd = G.lastd || 0; G.quizAt = G.quizAt || {}; G.quizN = G.quizN || 0;
    G.rt = G.rt || 0; if (G.proj === undefined) G.proj = null;
    if (G.warn === undefined) G.warn = null; G.wonders = G.wonders || {};
    G.kingdoms = G.kingdoms || {}; G.lastraid = G.lastraid || 0; G.explorers = G.explorers || [];
    /* the later ages' fields, absent on older saves — and the later ages'
       CITIES, which an old save has never heard of: they arrive asleep under
       the mist, exactly as a fresh world would hold them */
    G.darshan = G.darshan || {}; G.sutra = G.sutra || {}; G.tre = G.tre || {}; G.lastakal = G.lastakal || 0;
    G.lastdarshan = G.lastdarshan || 0; G.calmUntil = G.calmUntil || 0;
    G.villages = G.villages || [];
    goalInit(false); march();
    SITES.forEach(function (s) {
      if (!G.sites[s.id]) G.sites[s.id] = { lv: 1, zzz: true, fade: -1, idle: 0, seen: false,
        found: false, bld: {}, mon: false, neg: 0, jobs: null, hero: null };
      var q = G.sites[s.id];
      q.her = q.her || false; q.dry = q.dry || 0;
    });
    SITES.forEach(function (x) { var q = G.sites[x.id]; if (q) { q.bld = q.bld || {}; q.mon = !!q.mon; q.neg = q.neg || 0;
      q.jobs = q.jobs || null; q.hero = q.hero || null;
      /* saves from before the fog: what the era had already brought in counts as found */
      if (q.found === undefined) q.found = x.era <= G.era; } });
    shell();
    /* THE START SCREEN (master C.4 #6): Campaign · Short · Long with honest minutes, and the game
       in progress first when there is one. A child is in Chapter 1 within one tap. */
    var RESUME = (LAMPS.last === 'camp' && RUN0) ? RUN0 : (FREE0 || RUN0);
    function resumeGame(already) {
      if (!already) G = RESUME || G;
      sel = null; city = null; techOpen = false; hold = null; targeting = false; kbd = null; quiz = null;
      VZ = { x: 0, y: 0, w: 1000, h: 1100 };
      if (G.camp) G.camp.started = true;
      showOverlay(null);
      shell(); bindHud(); zlevel = 1; openFraming(); armClock();
      say('Welcome back. The lamps kept burning while you were away.', 'warm');
    }
    startScreen(RESUME);
    /* HUD buttons are re-created whenever shell() rebuilds the DOM (a restart does),
       so their listeners bind per-shell — bound once at boot, a restarted game's
       HUD was a row of dead buttons. */
    function closeMore() {
      var m = D.getElementById('sab-more');
      if (m && !m.hidden) {
        m.hidden = true;
        var b = D.getElementById('sab-menu');
        if (b) b.setAttribute('aria-expanded', 'false');
      }
    }
    function bindHud() {
      D.getElementById('sab-adv').addEventListener('click', advance);
      D.getElementById('sab-pause').addEventListener('click', function () { togglePause(); closeMore(); });
      D.getElementById('sab-turn').addEventListener('click', stepTurn);
      D.getElementById('sab-world').addEventListener('click', function () { closeMore(); act2('world'); });
      /* THE MENU. Everything that is not the map lives behind it, and it shuts the
         moment anything inside it is used — a drawer left hanging open is the same
         stolen screen the bar used to take, only now it is the player's fault. */
      D.getElementById('sab-menu').addEventListener('click', function (e2) {
        e2.stopPropagation();
        var m = D.getElementById('sab-more');
        m.hidden = !m.hidden;
        D.getElementById('sab-menu').setAttribute('aria-expanded', String(!m.hidden));
      });
      D.getElementById('sab-next').addEventListener('click', gotoNextDecision);
      D.getElementById('sab-undo').addEventListener('click', function () { undoNow(); closeMore(); });
      D.getElementById('sab-speed').addEventListener('change', function (e2) { setSpeed(e2.target.value); closeMore(); });
      D.getElementById('sab-tech').addEventListener('click', function () {
        closeMore();
        techOpen = !techOpen; if (techOpen) { city = null; quiz = null; } paintTech(); });
      D.getElementById('sab-restart').addEventListener('click', function () {
        city = null; techOpen = false; paintCity(); paintTech();
        showOverlay('<h3>Start the sabhyata again?</h3>' +
          '<p>The whole journey begins afresh at Dholavira, and this one is forgotten. There is no undo.</p>' +
          '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Keep playing</button>' +
          '<button class="sab-btn" data-sab-act="restart2">Start again</button></div>' +
          '<p class="sab-or">Or begin in the middle, with a realm that already works:</p>' +
          '<div class="sab-ropts">' + SCENARIOS.map(function (sc2) {
            return '<button class="sab-btn sab-ropt" data-sab-act="scen" data-s="' + sc2.id + '"><span><b>' + esc(sc2.name) + '</b><small>' + esc(sc2.blurb) + '</small></span></button>';
          }).join('') + '</div>');
      });
      var st2 = D.getElementById('sab-stage');
      st2.addEventListener('pointerdown', onPointerDown);
    }
    bindHud();
    openFraming();
    host.addEventListener('mousedown', onMouseDown);
    host.addEventListener('click', onClick);
    D.addEventListener('pointermove', onPointerMove);
    host.addEventListener('pointermove', townHover);
    host.addEventListener('pointerdown', onCallDown);
    host.addEventListener('pointerup', onCallUp);
    /* Going into a city is handled in onClick, which counts the two taps
       itself — see the note there on why the browser's dblclick cannot do it.
       A dblclick listener is still wanted for one thing only: stopping the
       browser selecting the label text under a fast double tap. */
    host.addEventListener('dblclick', function (e) {
      if (!city && siteAt(e.target)) e.preventDefault();
    });
    D.addEventListener('pointerup', onPointerUp);
    D.addEventListener('pointercancel', onPointerUp);
    /* keys live on the document: focus often rests on the page body, and a game whose
       keyboard only works after a click is a game with no keyboard (house rule). The
       teardown removes it, and `dead` guards the gap. */
    D.addEventListener('keydown', onKey, true);
    /* a debug window, not an API — the same idiom the carrom board uses, so a
       headless check can read the real clock instead of guessing at pixels */
    W.__SABG = function () { return G; };
    /* a check has to be able to PLAY, not just look: one turn, one speed, one undo */
    W.__SABDO = { turn: stepTurn, speed: setSpeed, undo: undoNow,
                  next: gotoNextDecision, plan: planAdd, paint: paintAll, repaint: function () { paintAll(); paintCity(); },
                  act: function (id, name) { sel = id; act(name); },
                  kity: kitYield, adjPrev: adjPreview, adj: adjTotal,
                  terrain: NC.terrain, open: function (id) { return NC.open(kitOf(id)); }, plots: function (id) { return NC.plots(kitOf(id)); }, best: bestFor, gives: pieceGives, put: function (p, x, y) { hold = { p: p }; return putDown(x, y); },
                  town: function () { return town; }, hold: function () { return hold; }, build: buildKind, look: lookAt, growTo: growTo, priceKind: priceOf, settle: settleAll, next9: nextBuilding,
                  river: riverAnna, monShelter: monShelter,
                  techOpen: techOpenFor, ritiOpen: ritiOpenFor, techCost: techCost,
                  eureka: eurekaPct, eurekaN: eurekaCount, techDur: techDur,
                  polEff: polEff, polSlots: polSlots, polOpen: polOpen,
                  good: goodOf, goods: goodsReached, khushi: function () {
                    return { want: khushiWant(), have: khushiHave(), restless: restless() }; },
                  worksCap: worksCap, worksRunning: worksRunning, upkeep: upkeep,
                  storeCap: storeCap, migrate: migrate, soften: soften,
                  partners: partnersNow, favour: favour, ask: askPartner,
                  fill: fillRequest, price: marketPrice, canSupply: canSupply,
                  act2: act2,
                  eraScore: eraScore, eraBar: eraBar, golden: golden, deed: deed,
                  verdict: ageVerdict, vics: victoriesWon, wakeCost: wakeCost,
                  dedEff: dedEff, scenario: startScenario, scenarios: function () { return SCENARIOS; },
                  advise: advise, yieldLedger: function (id) {
                    var led = []; var y = yieldOf(byId[id], led); return { y: y, led: led }; },
                  digestLog: function () { return G.log || []; },
                  sisters: sisters, remembered: remembered,
                  zoom: zoomTo,
                  canPlace: function (id, part, x, y) {
                    return canPlace(id, BY_PART[part], x, y); },
                  adv: advance, foldPlan: function (e) { return foldPlan(e).map(function (x) { return x.id; }); },
                  /* the campaign, the bands and the city pass — for tools/check-sabhyata.js */
                  chapter: startChapter, campStep: campStep, lamps: lampsRec, mithu: doAdvice, sysOn: sysOn,
                  band: function () { return BAND; }, mode: startMode, goal: goalParts, legal: function (id, p) { return NC.plots(kitOf(id)).filter(function (c) { return !canPlace(id, BY_PART[p], c[0], c[1]); }); },
                  refLine: refLine, chapterOpen: function (n) { return chapterOpen(chapter(n)); },
                  threats: function () { return threatPool().map(function (r) { return r.id; }); },
                  campParts: function () { return campParts(); }, campWon: campWon, campAdvise: function () { return advise(); },
                  epilogue: function () { return allLit() ? epilogueHTML() : null; }, monAllowed: monAllowed,
                  uncheckedLine: UNCHECKED,
                  march: march, foe: foe, raise: raise, arrive: arrive, fight: function () { return fight; }, fightOver: fightOver, ready: function () { return foe() && readyFor(foe()); },
                  sel: function () { return sel; } };
    W.__SAB = function () {
      return { t: G.t, rt: G.rt, won: !!G.won, pause: pause, dead: dead,
               overlay: !!overlay, city: city, techOpen: techOpen, warn: G.warn,
               era: G.era, proj: G.proj,
               speed: G.speed, turnMs: turnMs(), canUndo: canUndo(),
               waiting: decisionList().length,
               quiz: quiz ? { at: quiz.at, of: quiz.of, qi: quiz.qi || 0 } : null };
    };
    armClock();
    syncPauseBtn();
    liveStart();
    /* A HIDDEN TAB IS A STOPPED WORLD (games spec §1.5, sabhyata-master B7): the live speeds kept
       ticking behind another tab, so a child came back to a different year. Hidden = no turns,
       and the game is saved; shown = the clock resumes where it stood. */
    function onVis() {
      if (D.hidden) { if (timer) { clearInterval(timer); timer = null; } if (G && !G.won) save(G); }
      else if (!dead) armClock();
    }
    function onHide() { if (G && !G.won && !dead) save(G); }
    D.addEventListener('visibilitychange', onVis);
    W.addEventListener('pagehide', onHide);

    return function teardown() {
      dead = true; if (fight) { try { fight.s.destroy(); } catch (e9) {} fight = null; }
      /* the window goes back to being a page — including when the game is left from
         inside a full city, which used to leave the page unable to scroll */
      D.body.classList.remove('sab-mapfull');
      D.body.classList.remove('sab-full');
      clearInterval(timer);
      liveEnd(); dropTown();
      if (G && !G.won) save(G);
      clearTimeout(saveT);
      D.removeEventListener('visibilitychange', onVis);
      W.removeEventListener('pagehide', onHide);
      host.removeEventListener('mousedown', onMouseDown);
      host.removeEventListener('click', onClick);
      D.removeEventListener('pointermove', onPointerMove);
      D.removeEventListener('pointerup', onPointerUp);
      D.removeEventListener('pointercancel', onPointerUp);
      D.removeEventListener('keydown', onKey, true);
      W.removeEventListener('resize', onResize);
      clearTimeout(rsTm);
    };
  }

  /* ==================================================================
     REGISTRY — push, never replace: games.js owns the array.
     ================================================================== */
  if (!W.IND_GAMES) W.IND_GAMES = [];
  W.IND_GAMES.push({
    /* HONEST LENGTHS (master C.4 #6): a campaign chapter is 15–20 minutes; the long game is
       hours and says so on its own start screen. The card no longer says 12. */
    /* since docs/35 this is THE LONG GAME, opened from Sabhyata's own first page and nowhere else */
    id: 'sabhyatalong', own: true, hide: true, name: 'The long game', icon: 'map', minutes: 20, tag: 'Civilization',
    sub: 'Mithu’s Lamps — a chapter in about 15–20 minutes',
    c: '#8a5a2b', c2: '#d9a23d',
    blurb: 'Grow the first cities, wake five thousand years of India lamp by lamp — and hold back the Forgetting. Nothing is conquered here; everything is reached.',
    /* the cover is the game's own Kashi painting with the lamp-road drawn over it */
    scene: '<svg viewBox="0 0 100 70" aria-hidden="true" preserveAspectRatio="xMidYMid slice">' +
      '<image href="art/sabhyata/kashi.jpg" x="0" y="0" width="100" height="70" preserveAspectRatio="xMidYMid slice"/>' +
      '<path d="M20 52 Q35 30 52 38 Q70 46 82 24" fill="none" stroke="#fff3d0" stroke-width="2.5" stroke-dasharray="1 6" stroke-linecap="round"/>' +
      '<circle cx="20" cy="52" r="5" fill="#ffd76e"/><circle cx="52" cy="38" r="4" fill="#ffd76e"/>' +
      '<circle cx="82" cy="24" r="6" fill="#fff3d0"/><circle cx="82" cy="24" r="10" fill="none" stroke="#fff3d0" stroke-opacity=".5"/></svg>',
    engine: sabhyata
  });
})();
