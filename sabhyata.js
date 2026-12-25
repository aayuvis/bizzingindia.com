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
    { id: 'slow',     name: 'Slow',     ms: 4500, what: 'a turn every 4.5 seconds' },
    { id: 'standard', name: 'Standard', ms: 3000, what: 'a turn every 3 seconds' },
    { id: 'quick',    name: 'Quick',    ms: 1800, what: 'a turn every 1.8 seconds' }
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
    '.si{display:inline-block;width:1.3em;height:1.3em;vertical-align:-.27em;font-style:normal;flex:none}',
    '.si svg{display:block;width:100%;height:100%}',
    '.si u{position:absolute;width:0;height:0;overflow:hidden;font-size:0;text-decoration:none}',
    /* ============================== BUTTONS — one filled button on a screen, everything else a quiet block */
    '.sab-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:10px 20px;border:0;border-radius:18px;background:var(--card2);color:var(--text);font-weight:800;font-size:16px;line-height:1.2;text-align:center;cursor:pointer;transition:transform .15s}',
    '.sab-btn:active,.sab-act:active,.sab-tile:active{transform:translateY(2px)}',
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
    '.sab-gap,.sab-ctop .gap{flex:1 1 auto}',
    '.sab-res,.sab-cityres{display:flex;gap:8px;flex:none;min-width:0}',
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
    '.sab-seabed{fill:none;stroke:#FFFDF8;stroke-width:4px;vector-effect:non-scaling-stroke;stroke-linecap:round;stroke-dasharray:1 11}',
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
    '.sab-badgel{display:inline-block;margin:0 0 12px;padding:7px 13px 7px 8px;border-radius:14px;background:var(--card2);color:var(--text);font-weight:800;font-size:14px;line-height:1.25}',
    '.sab-cbadge2{display:inline-block;margin:0 0 8px;font-weight:800;font-size:14px;line-height:1.3;color:var(--muted)}',
    '.sab-cbadge2 .si,.sab-badgel .si{width:22px;height:22px}',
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
    '.sab-dirs .sab-btn{flex:1 1 40% !important}',
    '.sab-resface .si{width:84px;height:84px}',
    '.sab-over.lit .sab-know{width:100%}',
    '.sab-over.lit .sab-know p{color:var(--gi)}',
    '.sab-over.lit .sab-souv .sab-know p{color:var(--text2)}',
    '.sab-otop{position:absolute;top:14px;right:16px;left:16px;z-index:3;display:flex;justify-content:space-between;pointer-events:none}',
    '.sab-otop>*{pointer-events:auto}',
    '.sab-ot{display:flex;flex-direction:column;justify-content:center;gap:14px;padding:84px clamp(24px,4.5vw,72px) 32px}',
    '.sab-ot h1{margin:0;font-weight:900;font-size:clamp(56px,7.4vw,104px);line-height:.86;letter-spacing:-.055em}',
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
    '#sab-cityhost{position:absolute;top:0;right:0;bottom:0;left:0;z-index:20;overflow:hidden}',
    '#sab-cityhost:empty{display:none}',
    '.sab-city{position:absolute;top:0;right:0;bottom:0;left:0}',
    '.sab-scene{position:absolute;top:0;right:0;bottom:0;left:0;overflow:hidden;background:#E6D3A2}',
    '.sab-ctop{position:absolute;top:0;left:0;right:0;height:var(--bar);z-index:14;display:flex;align-items:center;gap:12px;padding:0 16px;background:var(--g);color:var(--gi)}',
    '.sab-leave{flex:none;display:grid;place-items:center;width:48px;height:48px;border:0;border-radius:50%;background:var(--block);color:var(--text);cursor:pointer;padding:0}',
    '.sab-leave span{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0}',
    '.sab-nameplate{min-width:0;flex:0 1 auto}',
    '.sab-nameplate b{display:block;font-weight:900;font-size:30px;line-height:1;letter-spacing:-.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.sab-nameplate span{display:block;margin-top:5px;font-weight:700;font-size:14px;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.sab-nameplate span .si{width:18px;height:18px}',
    '.sab-bell{position:relative;flex:none;display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 16px 0 12px;border:0;border-radius:18px;background:var(--block);color:var(--text);font-weight:800;font-size:16px;cursor:pointer}',
    '.sab-bell u{min-width:28px;height:28px;padding:0 7px;border-radius:14px;background:var(--sun);color:#14161A;font-weight:900;font-size:16px;line-height:28px;text-align:center;text-decoration:none}',
    '.sab-view{position:absolute;top:var(--bar);right:0;bottom:0;left:0;overflow:auto;scrollbar-width:none;cursor:grab;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}',
    '.sab-view::-webkit-scrollbar{display:none}',
    '.sab-view.grabbing{cursor:grabbing}',
    '.sab-cam{position:relative;overflow:hidden}',
    '.iskit .sab-cam{display:grid;place-items:center;min-width:100%;min-height:100%;width:max-content;padding:190px 210px 230px;transform:none !important}',
    '.sab-kitboard{position:relative;overflow:visible}',
    '.sab-kitinner{position:absolute;left:0;top:0;transform-origin:0 0}',
    '.sab-kitpins{position:absolute;top:0;right:0;bottom:0;left:0;pointer-events:none}',
    '.sab-kitpins>*{pointer-events:auto}',
    '.sab-kitpins .sab-plots{pointer-events:none}',
    '.kit-land{position:absolute;display:block;pointer-events:none;z-index:0}',
    '.kit-p{position:absolute;transform:translate(-50%,-100%);pointer-events:none}',
    '.kit-shadow{position:absolute;transform:translate(-50%,-50%);border-radius:50%;background:rgba(40,24,10,.24);pointer-events:none}',
    '.kit-ghost{opacity:.85}',
    '.sab-kitbar{position:absolute;right:16px;top:calc(var(--bar) + 16px);z-index:7;display:flex;flex-direction:column;align-items:center;gap:8px}',
    '.sab-kitbar button{display:grid;place-items:center;width:48px;height:48px;border:0;border-radius:50%;background:var(--block);color:var(--text);font-weight:900;font-size:24px;line-height:1;cursor:pointer;padding:0}',
    '.sab-kitbar button u{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0;text-decoration:none}',
    '.sab-kitbar .z{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0}',
    '.sab-compass{width:48px;height:48px}',
    '.sab-compass svg{display:block;width:48px;height:48px}',
    '.sab-compass circle{fill:var(--block)}',
    '.sab-compass .n{fill:#D4380D}',
    '.sab-compass .s{fill:var(--mistc)}',
    '.sab-compass text{font-weight:900;font-size:15px;fill:var(--text);text-anchor:middle;font-family:var(--body,system-ui,sans-serif)}',
    /* the foot of the city: build, grow, and the year */
    '.sab-cbar{position:absolute;right:16px;bottom:16px;z-index:8;display:flex;align-items:stretch;gap:10px}',
    '.sab-dhandle{display:flex;align-items:center;gap:10px;min-height:88px;padding:8px 24px 10px 16px;border:0;border-radius:26px;border-bottom:6px solid var(--edge);background:var(--block);color:var(--text);font-weight:900;font-size:24px;letter-spacing:-.025em;cursor:pointer}',
    '.sab-dhandle em{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--ok);color:var(--ok-t);font-style:normal}',
    '.sab-dhandle em .si{width:26px;height:26px;vertical-align:0}',
    '.sab-dhandle img{width:44px;height:44px;object-fit:contain}',
    '.sab-grow{display:flex;align-items:center;min-height:88px;padding:8px 20px 10px;border:0;border-radius:26px;border-bottom:6px solid var(--edge);background:var(--block);color:var(--text);cursor:pointer;text-align:left}',
    '.sab-grow .gl{display:flex;flex-direction:column;gap:7px;min-width:148px}',
    '.sab-grow b{font-weight:900;font-size:19px;line-height:1;letter-spacing:-.02em;white-space:nowrap}',
    '.sab-grow b .si{width:18px;height:18px;margin-right:3px}',
    '.sab-grow small{font-weight:700;font-size:14px;line-height:1.1;white-space:nowrap;color:var(--muted)}',
    '.sab-grow small .si{width:18px;height:18px}',
    '.sab-pros{display:block;height:12px;border-radius:6px;background:var(--soft);overflow:hidden}',
    '.sab-pros i{display:block;height:100%;border-radius:6px;background:var(--ok);transition:width .4s ease-out}',
    '.sab-grow.can,.sab-grow.earned{background:var(--ok);color:var(--ok-t)}',
    '.sab-grow.can small{color:var(--ok-t)}',
    '.sab-grow.can .sab-pros{background:rgba(20,22,26,.2)}',
    '.sab-grow.can .sab-pros i{background:#14161A}',
    '.sab-cityturn{display:flex}',
    '.sab-cityturn .sab-act{min-width:210px;min-height:88px;flex-direction:column;gap:7px;padding:10px 24px;border-radius:26px;border-bottom:6px solid var(--edge);background:var(--btn);color:var(--btn-t)}',
    '.sab-cityturn .lbl{font-weight:900;font-size:26px;line-height:1;letter-spacing:-.03em;white-space:nowrap}',
    '.sab-cityturn em{display:flex;gap:9px;font-style:normal;font-weight:800;font-size:14px;line-height:1;font-variant-numeric:tabular-nums;white-space:nowrap}',
    '.sab-cityturn em .si{width:18px;height:18px}',
    '.sab-cityrep{position:absolute;left:50%;top:calc(var(--bar) + 12px);z-index:6;transform:translateX(-50%);max-width:calc(100% - 200px);width:max-content}',
    '.sab-npgoal{position:absolute;left:16px;bottom:16px;z-index:7;display:flex;align-items:center;gap:12px;width:min(390px,30vw);min-height:88px;padding:10px 14px 10px 10px;border:0;border-radius:26px;border-bottom:6px solid var(--edge);background:var(--block);color:var(--text);text-align:left;cursor:pointer}',
    '.sab-npgoal .face{width:60px;height:60px;object-fit:contain;flex:none}',
    '.sab-npgoal .tx{flex:1;min-width:0}',
    '.sab-npgoal b{display:block;font-weight:900;font-size:20px;line-height:1.08;letter-spacing:-.02em}',
    '.sab-npgoal i{display:block;margin-top:5px;font-style:normal;font-weight:700;font-size:14px;line-height:1.2;color:var(--muted)}',
    '.sab-npgoal i .si{display:inline-block;width:18px;height:18px;margin:0}',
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
    '.sab-drawer{position:absolute;left:0;right:0;bottom:0;z-index:12;padding:14px 16px calc(14px + var(--safe));background:var(--block);color:var(--text);border-radius:28px 28px 0 0;animation:sabrisein .2s ease-out}',
    '.sab-dhead{display:flex;align-items:center;gap:10px;margin-bottom:12px}',
    '.sab-dtabs{display:flex;gap:8px;flex:1;min-width:0;overflow-x:auto;scrollbar-width:none}',
    '.sab-dtabs::-webkit-scrollbar,.sab-dtiles::-webkit-scrollbar{display:none}',
    '.sab-dtab{flex:none;min-height:46px;padding:0 16px;border:0;border-radius:23px;background:var(--card2);color:var(--text);font-weight:800;font-size:16px;cursor:pointer;white-space:nowrap}',
    '.sab-dtab i{margin-left:6px;font-style:normal;font-weight:700;font-size:14px;color:var(--muted)}',
    '.sab-dtab.on{background:var(--btn);color:var(--btn-t)}',
    '.sab-dtab.on i{color:var(--btn-t)}',
    '.sab-dhint{display:none}',
    '.sab-dclose{flex:none;width:48px;height:48px;border:0;border-radius:50%;background:var(--card2);color:var(--text);font-size:20px;cursor:pointer;display:grid;place-items:center;padding:0}',
    '.sab-drow{display:none}',
    '.sab-drawer .sab-grow{display:none}',
    '.sab-dtiles{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;scroll-snap-type:x proximity;-webkit-overflow-scrolling:touch}',
    '.sab-tile{position:relative;flex:0 0 148px;scroll-snap-align:start;display:flex;flex-direction:column;align-items:center;gap:6px;min-height:178px;padding:10px 10px 12px;border:0;border-radius:22px;background:var(--card2);color:var(--text);text-align:center;cursor:pointer;transition:transform .15s}',
    '.sab-tile .art{position:relative;display:flex;align-items:flex-end;justify-content:center;width:100%;height:82px}',
    '.sab-tile .art img{max-width:100px;max-height:82px;object-fit:contain}',
    '.sab-tile .art.crop{border-radius:16px;overflow:hidden;width:104px}',
    '.sab-tile .art.crop img{width:104px;height:82px;max-width:none;max-height:none;object-fit:cover}',
    '.sab-tile .art u{position:absolute;right:-4px;top:-2px;min-width:26px;height:26px;padding:0 6px;border-radius:13px;background:var(--btn);color:var(--btn-t);font-weight:900;font-size:14px;line-height:26px;text-decoration:none}',
    '.sab-tile b{font-weight:900;font-size:16px;line-height:1.08;letter-spacing:-.01em}',
    '.sab-tile .c,.sab-tile .g{font-weight:800;font-size:15px;line-height:1.2;white-space:nowrap}',
    '.sab-tile .c .si,.sab-tile .g .si{width:20px;height:20px}',
    '.sab-tile .g{padding:3px 9px;border-radius:10px;background:var(--ok);color:var(--ok-t)}',
    '.sab-tile .c.lock,.sab-tile .c.short{white-space:normal;font-size:14px;color:var(--muted)}',
    '.sab-tile .c.struck{display:none}',
    '.sab-tile.on{background:var(--sun);color:#14161A}',
    '.sab-tile.poor .art img,.sab-tile.locked .art img{filter:grayscale(.75);opacity:.7}',
    '.sab-tile.locked{cursor:default}',
    '.sab-ptile .pmrow{display:flex;gap:8px}',
    '.sab-ptile .pm,.sab-pcrew .pm,.sab-station .pm{display:grid;place-items:center;width:48px;height:48px;border:0;border-radius:16px;background:var(--card);color:var(--text);font-weight:900;font-size:26px;line-height:1;cursor:pointer;padding:0}',
    '.sab-ptile .pm:disabled,.sab-pcrew .pm:disabled,.sab-station .pm:disabled{opacity:.4;cursor:default}',
    '.sab-plotpv{display:none}',
    /* holding a piece */
    '.sab-holdbar{position:absolute;left:16px;right:16px;bottom:16px;z-index:12;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:26px;border-bottom:6px solid var(--edge);background:var(--block);color:var(--text);max-width:980px;margin:0 auto}',
    '.sab-holdbar>img{width:72px;height:72px;object-fit:contain;flex:none}',
    '.sab-holdbar .hb{flex:1;min-width:0}',
    '.sab-holdbar .hb>b{display:block;font-weight:900;font-size:21px;line-height:1.05;letter-spacing:-.02em}',
    '.sab-holdbar .pv{display:flex;flex-wrap:wrap;gap:3px 12px;margin-top:5px;font-weight:700;font-size:15px;line-height:1.3;color:var(--text2)}',
    '.sab-holdbar .pv .si{width:19px;height:19px}',
    '.sab-holdbar .pv .ok,.sab-holdbar .pv .best{font-weight:900;color:var(--up)}',
    '.sab-holdbar .pv .no{font-weight:900;color:var(--warnt)}',
    '.sab-holdbar .keys{margin-top:5px;font-weight:700;font-size:14px;color:var(--muted)}',
    '.sab-holdbar kbd{display:inline-block;padding:1px 7px;border-radius:7px;background:var(--card2);font:800 13px/1.5 inherit;font-family:inherit;color:var(--text)}',
    '.sab-hbtn{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:56px;padding:0 18px;border:0;border-radius:18px;background:var(--card2);color:var(--text);font-weight:800;font-size:16px;cursor:pointer}',
    '.sab-hbtn.best{background:var(--btn);color:var(--btn-t);font-weight:900;font-size:18px}',
    /* on the ground: where it may stand, where it stands best, how far the city reaches */
    '.sab-glow,.sab-reachline{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}',
    '.sab-reachline{z-index:900}',
    '.sab-reachline path{fill:none;stroke:#FFFDF8;stroke-width:5;stroke-linejoin:round;stroke-linecap:round;stroke-dasharray:2 14;opacity:.85}',
    '.sab-glow{z-index:950}',
    '.sab-glowc{fill:#8BE04E;opacity:.42}',
    '.sab-glowbest{fill:#FFC233;opacity:.95}',
    '.sab-bestpin{position:absolute;z-index:4;transform:translate(-50%,-100%);display:flex;align-items:center;justify-content:center;gap:4px;min-width:44px;height:44px;padding:0 14px;border-radius:22px;background:#FFC233;color:#14161A;font-weight:900;font-size:16px;line-height:1;white-space:nowrap;border:0;cursor:pointer}',
    /* a site: what could stand here now, standing there faintly, with its price */
    '.sab-siteghost{position:absolute;transform:translate(-50%,-100%);opacity:.5;pointer-events:none}',
    '.sab-sitebtn{position:absolute;z-index:3;transform:translate(-50%,-50%);display:flex;align-items:center;gap:8px;min-height:54px;padding:4px 16px 4px 5px;border:0;border-radius:27px;background:#FFFDF8;color:#14161A;font-weight:900;font-size:17px;line-height:1;white-space:nowrap;cursor:pointer;border-bottom:5px solid rgba(20,22,26,.35)}',
    '.sab-sitebtn .pl{position:relative;display:grid;place-items:center;width:46px;height:44px;flex:none}',
    '.sab-sitebtn .pl img{max-width:44px;max-height:42px;width:auto;height:auto}',
    '.sab-sitebtn .pl svg{position:absolute;right:-6px;bottom:-3px;width:22px;height:22px;padding:3px;border-radius:50%;background:#8BE04E;color:#14161A}',
    '.sab-sitebtn .si{width:22px;height:22px}',
    '.sab-btn .ct{white-space:nowrap}',
    '.sab-btn.go .ct{padding:5px 8px 5px 12px;border-radius:15px;background:#FFFDF8;color:#14161A;font-size:16px}',
    '.sab-sitebtn.want{background:#FFC233}',
    '.gm .sab-sitebtn{padding:4px 7px 3px;border-radius:29px;min-width:58px;justify-content:center}',
    '.gm .sab-sitebtn .ct{display:none}',
    '.gm .iskit .sab-scafbtn em{display:block;width:max-content;font-size:14px;padding:6px 10px;text-align:center}',
    '.gm .iskit .sab-scafbtn em .ct{display:block;margin-top:3px;font-size:13px}',
    '.gm .iskit .sab-scafbtn em .si{width:15px;height:15px}',
    '.sab-scafbtn .si svg>circle:first-child{fill:#FFFDF8}',          /* a gold coin on a gold pill is only its own ink */
    '.shelfup .sab-siteghost,.shelfup .sab-sitebtn,.holding .sab-sitebtn,.shelfup .sab-cbar,.holding .sab-cbar,.shelfup .sab-npgoal,.holding .sab-npgoal{display:none}',
    /* a building's own panel: picture, what it gives, what it costs, one button */
    '.sab-panelart{display:grid;place-items:end center;height:190px;margin:-28px -28px 20px;padding:14px;background:var(--g2);border-radius:30px 30px 0 0;overflow:hidden}',
    '.sab-panelart img{max-height:176px;max-width:70%;object-fit:contain}',
    '.sab-panelart.crop{padding:0}',
    '.sab-panelart.crop img{width:100%;height:100%;max-width:none;max-height:none;object-fit:cover}',
    '.sab-ledger{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 14px}',
    '.sab-ledger>div{padding:14px 16px;border-radius:20px;background:var(--card2)}',
    '.sab-ledger span{display:block;font-weight:800;font-size:14px;line-height:1.2;color:var(--muted)}',
    '.sab-ledger b{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:6px;font-weight:900;font-size:25px;line-height:1.1;letter-spacing:-.02em;color:var(--text)}',
    '.sab-ledger .si{width:27px;height:27px;margin-left:2px}',
    '.sab-ledger b.say{display:block;font-weight:800;font-size:17px;line-height:1.3;letter-spacing:0}',
    '.sab-ledger b.say .si{width:20px;height:20px}',
    '.sab-ledger .up b{color:var(--up)}',
    '.sab-why{margin:0 0 6px !important;font-weight:700}',
    '.sab-pcart{display:block;height:150px;margin:0 auto 12px;object-fit:contain}',
    '.sab-pgive{margin:0 0 12px;font-weight:900;font-size:24px;line-height:1.2;color:var(--up)}',
    '.sab-pgive span{font-weight:700;font-size:15px;color:var(--muted)}',
    '.sab-pcrews{display:grid;gap:8px;margin-top:12px}',
    '.sab-pcrew{display:flex;align-items:center;gap:12px;padding:8px 10px;border-radius:20px;background:var(--card2)}',
    '.sab-pcrew img{width:48px;height:48px;object-fit:contain;flex:none}',
    '.sab-pcrew>span{flex:1;min-width:0}',
    '.sab-pcrew b{display:block;font-weight:900;font-size:17px;line-height:1.15}',
    '.sab-pcrew i{display:block;font-style:normal;font-weight:700;font-size:14px;line-height:1.3;color:var(--muted)}',
    '.sab-pcrew .pmrow{flex:none;display:flex;align-items:center;gap:8px}',
    '.sab-pcrew .pmrow em{min-width:24px;font-style:normal;font-weight:900;font-size:22px;text-align:center}',
    '.sab-pledger{display:grid;gap:6px;margin:0 0 12px}',
    '.sab-pledger div{display:flex;gap:10px;align-items:baseline;padding:10px 14px;border-radius:16px;background:var(--card2)}',
    '.sab-pledger b{flex:none;min-width:78px;font-weight:900;font-size:18px}',
    '.sab-pledger .si{width:22px;height:22px}',
    '.sab-pledger i{font-style:normal;font-weight:700;font-size:15px;line-height:1.35;color:var(--text2)}',
    '.sab-pledger .bonus b{color:var(--up)}',
    '.sab-pledger .per{display:block;padding:0;background:none;font-weight:800;font-size:14px;color:var(--muted)}',
    /* what stands on the board and can be tapped: the monument, its scaffold, a hidden thing */
    '.sab-plots{position:absolute;top:0;right:0;bottom:0;left:0;pointer-events:none}',
    '.sab-scafbtn,.sab-monstand{position:absolute;left:50%;bottom:16%;height:52%;transform:translateX(-50%);display:block;border:0;background:none;padding:0;cursor:pointer;pointer-events:auto}',
    '.sab-scafbtn:disabled{cursor:default}',
    '.sab-scafbtn img{display:block;height:100%;width:auto;margin:0 auto;transform-origin:50% 100%;transition:transform .5s ease-out}',
    '.sab-scafbtn.building.st1 img{transform:scaleY(.62)}',
    '.sab-scafbtn.building.st2 img{transform:scaleY(.82)}',
    '.sab-scafbtn em,.sab-monstand em{position:absolute;left:50%;top:calc(100% + 4px);transform:translateX(-50%);display:flex;align-items:center;gap:5px;padding:7px 13px;border-radius:15px;background:#FFFDF8;color:#14161A;font-style:normal;font-weight:900;font-size:15px;line-height:1.1;white-space:nowrap}',
    '.sab-scafbtn em .si,.sab-monstand em .si{width:20px;height:20px}',
    '.sab-scafbtn.can em{background:#FFC233}',
    '.painted .sab-scafbtn{height:36%}',
    '.sab-scafbtn.building em{background:linear-gradient(90deg,#8BE04E var(--pc,0%),#FFFDF8 var(--pc,0%))}',
    '.sab-monstand{height:auto;width:min(22%,150px)}',
    '.sab-monstand .niche{display:block;width:72%;margin:0 auto;aspect-ratio:3/4;border-radius:999px 999px 8px 8px;border:5px solid #E9D3A1;background-size:cover;background-position:center}',
    '.sab-monstand .plinth{display:block;width:100%;height:auto;margin-top:-6%}',
    '.sab-monstand em{background:#FFC233}',
    '.sab-trespot{position:absolute;width:48px;height:48px;margin:-24px 0 0 -24px;border:0;background:none;cursor:pointer;display:grid;place-items:center;z-index:2;pointer-events:auto}',
    '.sab-trespot .glint{font-size:20px;color:#FFF3C4;opacity:0;animation:sabspark 5s ease-in-out infinite}',
    '@keyframes sabspark{0%,70%,100%{opacity:0;transform:scale(.6)}80%{opacity:1;transform:scale(1.15)}88%{opacity:0;transform:scale(.6)}}',
    '.sab-plot{position:absolute;bottom:2%;width:15%;min-width:56px;min-height:48px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;padding:0;border:0;background:none;cursor:pointer;pointer-events:auto;color:#14161A;font-weight:900;font-size:14px;line-height:1.1}',
    '.sab-plot img{display:block;width:88%;height:auto;max-height:86px;object-fit:contain}',
    '.sab-plot img.ghost{opacity:.55;filter:grayscale(.8)}',
    '.sab-plot>i{display:none}',
    '.sab-plot em{display:flex;align-items:center;gap:4px;padding:6px 11px;border-radius:15px;background:#FFFDF8;color:#14161A;font-style:normal;font-weight:900;font-size:15px;line-height:1;white-space:nowrap}',
    '.sab-plot em .si{width:20px;height:20px}',
    '.sab-plot.poor{opacity:.75}',
    '.sab-plot .short{display:none}',
    '.sab-plot.built{pointer-events:none}',
    '.sab-plot.teach{pointer-events:auto}',
    '.sab-plot.rise img{animation:sabrise .6s cubic-bezier(.2,.8,.3,1.12)}',
    '@keyframes sabrise{from{transform:translateY(26px) scale(.5);opacity:0}to{transform:none;opacity:1}}',
    '.sab-plot .pbell{position:absolute;top:-10px;right:0;width:32px;height:32px}',
    '.sab-plot .pbell .si{width:32px;height:32px}',
    '.sab-hero{display:block}',
    /* somebody lives here: the crowd at its work, and the street */
    '.sab-kcrowd{position:absolute;left:0;top:0;width:0;height:0}',
    '.sab-kworker{position:absolute;height:54px;width:auto;transform:translate(-50%,-100%);pointer-events:none}',
    '.sab-walk{position:absolute;width:0;height:0;pointer-events:none;animation:sabgo var(--t,20s) linear infinite}',
    '.sab-walk img{position:absolute;left:0;bottom:0;height:var(--h,50px);width:auto;transform:translateX(-50%)}',
    '.sab-walk img.b{opacity:0;animation:sabfaceb var(--t,20s) steps(1) infinite;animation-delay:inherit}',
    '.sab-walk img.a{animation:sabfacea var(--t,20s) steps(1) infinite;animation-delay:inherit}',
    '.sab-walk img.m{transform:translateX(-50%) scaleX(-1)}',
    '@keyframes sabgo{0%{transform:translate(0,0)}46%,50%{transform:translate(var(--dx),var(--dy))}96%,100%{transform:translate(0,0)}}',
    '@keyframes sabfacea{0%{opacity:1}48%{opacity:0}98%{opacity:1}100%{opacity:1}}',
    '@keyframes sabfaceb{0%{opacity:0}48%{opacity:1}98%{opacity:0}100%{opacity:0}}',
    '.sab-boatk{position:absolute;transform:translate(-50%,-70%);pointer-events:none;animation:sabmoor 5s ease-in-out infinite alternate}',
    '@keyframes sabmoor{from{margin-top:0}to{margin-top:-4px}}',
    '.sab-yatri{position:absolute;width:0;height:0;z-index:2;pointer-events:none}',
    '.sab-yatri img{position:absolute;left:-22px;bottom:-3px;height:58px;width:auto}',
    '.sab-yatri.flip{transform:scaleX(-1)}',
    '.sab-yatri.walking img{animation:sabtrot .45s ease-in-out infinite alternate}',
    '@keyframes sabtrot{from{transform:translateY(0)}to{transform:translateY(-5px)}}',
    /* the evening: one flat veil over the land, and every lamp above it */
    '.sab-dusk{display:none;position:absolute;left:-1100px;top:-720px;right:-1100px;bottom:-720px;z-index:90000;background:#17235C;opacity:.5;pointer-events:none}',
    '[data-mode="night"] .sab-dusk{display:block}',
    '[data-mode="night"] .sab-scene.iskit{background:#8A7E63}',
    '.sab-lampg{display:none;position:absolute;width:86px;height:56px;margin:-34px 0 0 -43px;border-radius:50%;z-index:90001;pointer-events:none;background:radial-gradient(ellipse,rgba(255,214,120,.95) 0,rgba(255,190,80,.55) 30%,rgba(255,180,60,0) 70%)}',
    '[data-mode="night"] .sab-lampg{display:block}',
    /* something is coming: said in a colour that is not red */
    '.sab-alarm{position:absolute;left:50%;top:calc(var(--bar) + 12px);transform:translateX(-50%);z-index:9;max-width:calc(100% - 160px);padding:12px 20px;border-radius:22px;background:var(--warnb);color:var(--warnt);text-align:center;pointer-events:none}',
    '.sab-alarm b{display:block;font-weight:900;font-size:19px;line-height:1.15}',
    '.sab-alarm b .si{width:22px;height:22px}',
    '.sab-alarm span{display:block;margin-top:3px;font-weight:700;font-size:15px;line-height:1.3}',
    '.sab-alarm.ready{background:var(--ok);color:var(--ok-t)}',
    '.sab-raksha{display:inline-flex;flex-direction:column;align-items:flex-start;gap:2px;min-height:48px;padding:8px 16px;border:0;border-radius:18px;background:var(--warnb);color:var(--warnt);text-align:left;cursor:pointer}',
    '.sab-raksha.ready{background:var(--ok);color:var(--ok-t)}',
    '.sab-raksha b{font-weight:900;font-size:16px}',
    '.sab-raksha span{font-weight:700;font-size:14px}',
    /* ============================== A PAINTED CITY: the plate fills the same window, under the same controls */
    '.sab-scene.painted{background:#5B4A33}',
    '.painted .sab-view{overflow:auto}',
    '.painted .sab-cam{position:relative;width:max-content;min-width:100%;min-height:100%;overflow:hidden;transform:none !important}',
    '.painted .sab-plate{position:relative;aspect-ratio:3/2;height:max(calc(100vh - var(--bar)),66.67vw);height:max(calc(100dvh - var(--bar)),66.67vw);margin:0 auto}',
    '.gm .painted .sab-plate{height:max(calc(100vh - var(--bar) + 130px),calc(66.67vw + 90px));height:max(calc(100dvh - var(--bar) + 130px),calc(66.67vw + 90px))}',   /* taller than the window, so its lowest plots can be pulled out from under the buttons */
    '.painted .sab-plate>.sab-hero{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}',
    '.painted .sab-hero.dim{filter:saturate(.45) brightness(1.02)}',
    '[data-mode="night"] .painted .sab-hero{filter:brightness(.62) saturate(.9)}',
    '.sab-greens{display:none}',
    '.sab-praja{position:absolute;top:0;right:0;bottom:0;left:0;pointer-events:none}',
    '.sab-walker,.sab-stand,.sab-cross{position:absolute;width:auto}',
    '.sab-walker{left:-14%;bottom:2%;height:12%;animation:sabwalk 18s linear infinite,sabwbob .7s ease-in-out infinite alternate}',
    '@keyframes sabwalk{from{left:-14%}to{left:104%}}',
    '@keyframes sabwbob{from{transform:translateY(0)}to{transform:translateY(-1.5%)}}',
    '.sab-walker.onroad,.sab-stand.onroad,.sab-cross.onroad{bottom:auto;transform:translate(-50%,-100%)}',
    '.sab-walker.onroad,.sab-cross.onroad{left:auto}',
    '.sab-cross{bottom:13.5%;left:-24%;height:15%;animation:sabwalk 38s linear infinite}',
    '.sab-moor{position:absolute;right:2%;bottom:3%;height:15%;width:auto;animation:sabbob 4.5s ease-in-out infinite}',
    '.sab-smoke{display:none}',
    '.sab-bird{position:absolute;top:10%;left:-8%;width:30px;opacity:.8;animation:sabfly 24s linear infinite}',
    '@keyframes sabfly{0%{left:-8%;top:14%}50%{top:6%}100%{left:104%;top:11%}}',
    '.sab-crew{position:absolute;left:0;right:0;bottom:0;z-index:12;display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;padding:16px 76px calc(16px + var(--safe)) 16px;border-radius:28px 28px 0 0;background:var(--block);color:var(--text);animation:sabrisein .2s ease-out}',
    '.sab-crew::-webkit-scrollbar{display:none}',
    '.sab-crew .sab-dclose{position:absolute;right:16px;top:16px}',
    '.sab-station{position:relative;flex:0 0 150px;display:flex;flex-direction:column;align-items:center;gap:7px;padding:10px;border-radius:22px;background:var(--card2)}',
    '.sab-station>img{height:70px;width:auto}',
    '.sab-station>b{position:absolute;right:10px;top:8px;min-width:32px;height:32px;padding:0 8px;border-radius:16px;background:var(--btn);color:var(--btn-t);font-weight:900;font-size:17px;line-height:32px;text-align:center}',
    '.sab-station>i{font-style:normal;font-weight:900;font-size:16px;line-height:1.1}',
    '.sab-station .srow{display:flex;gap:8px}',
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
    '.sab-thread{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}',
    '.sab-thread line{stroke:#FFC233;stroke-width:5;stroke-linecap:round;stroke-dasharray:3 11}',
    '.sab-thread circle{fill:none;stroke:#FFC233;stroke-width:5}',
    '.sab-threadtag{position:absolute;transform:translate(-50%,calc(-100% - 104px));display:flex;flex-direction:column;gap:3px;max-width:280px;padding:10px 14px;border-radius:18px;background:#14161A;color:#FFFDF8;font-weight:800;font-size:15px;line-height:1.3}',
    '.sab-threadtag .si{width:20px;height:20px}',
    '.sab-petals{position:fixed;top:0;right:0;bottom:0;left:0;z-index:95;pointer-events:none;overflow:hidden}',
    '.sab-petals i{position:absolute;top:-5%;width:18px;height:18px;border-radius:70% 0 70% 0;animation:sabpetal 2.6s ease-in forwards}',
    '@keyframes sabpetal{0%{opacity:0;transform:translate(0,0) rotate(0)}10%{opacity:1}100%{opacity:0;transform:translate(var(--dx),108vh) rotate(540deg)}}',
    /* ============================== THE PHONE: the same screen, the thumb's half of it doing the work */
    '.sab-wrap.gm{--bar:122px;--dock:calc(96px + var(--safe))}',
    '.gm .sab-bar,.gm .sab-ctop{flex-wrap:wrap;align-content:flex-start;gap:8px;padding:9px 10px 0}',
    '.gm .sab-era{flex:1 1 0}',
    '.gm .sab-era b{font-size:23px}',
    '.gm .sab-era>span{font-size:13px}',
    '.gm .sab-gap,.gm .sab-ctop .gap{display:none}',
    '.gm .sab-bar .sab-res,.gm .sab-ctop .sab-cityres{order:9;flex:1 0 100%;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}',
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
    '.gm .sab-ot h1{font-size:clamp(54px,17.5vw,104px)}',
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
    '.gm .sab-ctop .sab-nameplate{flex:1 1 0}',
    '.gm .sab-ctop .sab-nameplate b{font-size:26px}',
    '.gm .sab-ctop .sab-nameplate span{font-size:13px}',
    '.gm .sab-bell{padding:0 10px}',
    '.gm .sab-bell .t{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0}',
    '.gm .sab-kitbar{right:10px;top:calc(var(--bar) + 10px);gap:6px}',
    '.gm .sab-npgoal{left:10px;right:10px;width:auto;bottom:calc(var(--dock) + 2px);min-height:72px;padding:6px 12px 6px 8px;border-radius:24px}',
    '.gm .sab-npgoal .face{width:48px;height:48px}',
    '.gm .sab-npgoal b{font-size:18px}',
    '.gm .sab-cbar{left:10px;right:10px;bottom:calc(10px + var(--safe));gap:7px}',
    '.gm .sab-dhandle,.gm .sab-grow,.gm .sab-cityturn .sab-act{min-height:76px;border-radius:22px;border-bottom-width:5px}',
    '.gm .sab-dhandle{flex:0 1 84px;flex-direction:column;justify-content:center;gap:4px;padding:6px 8px;font-size:17px}',
    '.gm .sab-dhandle em{width:34px;height:34px}',
    '.gm .sab-dhandle em .si{width:20px;height:20px}',
    '.gm .sab-grow{flex:1 1 104px;padding:6px 10px}',
    '.gm .sab-grow .gl{min-width:0;width:100%;gap:6px}',
    '.gm .sab-grow b{font-size:16px}',
    '.gm .sab-grow b .lng,.gm .sab-grow small .lng{display:none}',
    '.gm .sab-grow small{font-size:13px}',
    '.gm .sab-cityturn{flex:1.45 1 150px}',
    '.gm .sab-cityturn .sab-act{width:100%;min-width:0;padding:6px 8px}',
    '.gm .sab-cityturn .lbl{font-size:22px}',
    '.gm .sab-cityturn em{font-size:13px;gap:6px}',
    '.gm .sab-cityturn em .si{width:16px;height:16px}',
    '.gm .sab-cityrep{max-width:calc(100% - 140px);left:10px;transform:none}',
    '.gm .sab-alarm{left:10px;right:68px;max-width:none;transform:none}',
    '.gm .sab-calllist{left:0;right:0;top:auto;bottom:0;width:auto;max-width:none;max-height:70%;border-radius:28px 28px 0 0;border-bottom:0;padding:16px 14px calc(16px + var(--safe))}',
    /* a card stands on the dock: Build, Grow and the year stay under the thumb while it is read */
    '.gm .sab-calllist{left:8px;right:8px;bottom:calc(var(--dock) + 4px);max-height:min(62%,calc(100% - var(--bar) - var(--dock) - 14px));border-radius:28px;padding:14px}',
    '.gm .sab-drawer{padding:12px 10px calc(12px + var(--safe))}',
    '.gm .sab-dtab{padding:0 14px;font-size:15px}',
    '.gm .sab-tile{flex-basis:132px;min-height:170px}',
    '.gm .sab-holdbar{left:0;right:0;bottom:0;flex-wrap:wrap;gap:10px;padding:14px 14px calc(12px + var(--safe));border-radius:28px 28px 0 0;border-bottom:0}',
    '.gm .sab-holdbar>img{width:56px;height:56px}',
    '.gm .sab-holdbar .sab-hbtn{flex:1 1 auto;padding:0 8px;white-space:nowrap}',
    '.gm .sab-holdbar .hb{flex:1 1 calc(100% - 70px)}',
    '.gm .sab-hbtn{flex:1 1 0;padding:0 8px}',
    '.gm .sab-hbtn.best{flex:1.4 1 0}',
    '.gm .iskit .sab-cam{padding:170px 150px 220px}',
    '.gm .sab-works,.gm .sab-slots{grid-template-columns:1fr}',
    '.gm .sab-ledger b{font-size:22px}',
    '.gm .sab-ledger b.say{font-size:16px}',
    '.gm .sab-panelart img{max-height:146px}',
    '.gm .sab-panelart.crop img{max-height:none}',
    '.gm .vidya .chead{min-height:72px}',
    '.gm .vidya .chead .sab-gap{display:block}',
    '@media (max-height:700px) and (max-width:599px){.gm .sab-over.lit .sab-card{padding-top:14px}.gm .sab-over.lit .sab-flame{width:92px}.gm .sab-over.lit .sab-tally{font-size:15px;margin-bottom:8px}.gm .sab-over.lit .sab-lamps{margin:0 0 10px}.gm .sab-over.lit .sab-souv{gap:12px;padding:12px 14px}.gm .sab-over.lit .sab-souv p{font-size:15px;line-height:1.32}.gm .sab-over.lit .row{margin-top:8px}}',
    '@media (max-width:374px){.gm .sab-chip small{display:none}.gm .sab-cityturn em{display:none}.gm .sab-grow small{display:none}.gm .sab-ot h1{font-size:58px}}',
    '@media (min-width:600px){.gm .sab-zoom{position:fixed;right:16px;bottom:calc(var(--dock) + 14px)}.gm .sab-goal{flex-wrap:wrap}.gm .sab-coach,.gm .sab-npgoal{right:auto;width:min(520px,calc(100% - 20px))}.gm .sab-over{align-items:center;padding:24px}.gm .sab-card{margin:auto;border-radius:30px;padding:28px}.gm .sab-cardart,.gm .sab-panelart{width:calc(100% + 56px);margin:-28px -28px 20px;height:230px}.gm #sab-turn{width:300px}.gm.novidya #sab-turn{width:300px}.gm .sab-cbar{left:auto}.gm .sab-dhandle{flex:none;min-width:104px}.gm .sab-grow{flex:none;min-width:190px}.gm .sab-cityturn{flex:none;min-width:230px}.gm .sab-calllist{left:10px;right:auto;bottom:auto;top:calc(var(--bar) + 10px);width:400px;border-radius:28px}.gm .sab-grow b .lng,.gm .sab-grow small .lng{display:inline}.gm .sab-over.open .sab-card{grid-template-rows:minmax(280px,42vh) auto}.gm .sab-ot h1{font-size:104px}.gm .sab-lampmap{grid-template-columns:1fr 1.2fr}.gm .sab-lamps i{width:32px;height:32px}}',
    '@media (max-height:520px){.sab-wrap.gm{--bar:62px;--dock:calc(72px + var(--safe))}.gm .sab-bar,.gm .sab-ctop{flex-wrap:nowrap;align-content:center;padding:7px 10px}.gm .sab-bar .sab-res,.gm .sab-ctop .sab-cityres{order:0;flex:0 0 auto;display:flex}.gm .sab-chip small{display:none}.gm .sab-coach{right:auto;width:360px;bottom:calc(10px + var(--safe))}.gm .sab-npgoal{right:auto;width:330px;bottom:calc(10px + var(--safe));min-height:62px}.gm .sab-goal{display:none}.gm #sab-turn{width:210px;min-height:62px}.gm.novidya #sab-turn{width:210px}.gm .sab-tabs{left:auto;right:228px}.gm .sab-tab{min-height:62px}.gm .sab-npgoal .face{width:40px;height:40px}.gm .sab-npgoal i{white-space:nowrap}.gm .sab-advisebtn{min-height:62px}.gm .sab-zoom{position:fixed;right:10px;bottom:auto;top:calc(var(--bar) + 10px)}.gm .sab-cbar{left:auto;width:auto}.gm .sab-dhandle,.gm .sab-grow,.gm .sab-cityturn .sab-act{min-height:62px}.gm .sab-cityturn{min-width:150px}.gm .sab-over{padding:14px}.gm .sab-card.pic{display:flex;max-width:780px;padding:0;overflow:hidden}.gm .sab-card.pic .sab-cbody{flex:1;min-width:0;overflow:auto;scrollbar-width:none;padding:22px}.gm .sab-card.pic .sab-cardart,.gm .sab-card.pic .sab-panelart{flex:0 0 36%;width:36%;height:auto;min-height:0;margin:0;border-radius:0}.gm .sab-over.lit .sab-card{display:grid;grid-template-columns:minmax(250px,.8fr) 1fr;grid-template-rows:auto auto auto auto;gap:0 26px;align-content:center;align-items:center;max-width:820px}.gm .sab-over.lit .sab-card>*{grid-column:1;margin-bottom:6px}.gm .sab-over.lit .sab-flame{width:120px;margin:0 auto 6px}.gm .sab-over.lit h3{font-size:40px}.gm .sab-over.lit .sab-card>.sab-souv{grid-column:2;grid-row:1/span 2;margin:0}.gm .sab-over.lit .sab-card>.row{grid-column:2;grid-row:3;margin:10px 0 0}.gm .sab-over.lit .sab-card>.sab-coinline{grid-column:2;grid-row:4;margin:8px 0 0}.gm .sab-over.lit .sab-card>.sab-know{grid-column:2;margin:0}.gm .sab-over.open .sab-card{grid-template-columns:.8fr 1fr;grid-template-rows:auto}.gm .sab-ot h1{font-size:60px}.gm .sab-drawer .sab-tile{min-height:140px}.gm .sab-tile .art{height:56px}.gm .sab-tile .art img{max-height:56px}.gm .sab-tray{right:232px;padding:10px 12px calc(10px + var(--safe));border-radius:0 28px 0 0}.gm .sab-now{position:fixed;right:10px;bottom:calc(92px + var(--safe))}.gm .sab-over.open .sab-lamps{flex-wrap:nowrap;gap:4px}.gm .sab-over.open .sab-lamps i{width:26px;height:26px}.gm .sab-over .sab-miss{display:grid;grid-template-columns:1fr 150px;column-gap:18px;align-items:start;padding:16px 18px}.gm .sab-over .sab-miss>*{grid-column:1}.gm .sab-over .sab-miss>.sab-btn{grid-column:2;grid-row:1/span 3;width:100%;margin:0}.gm .sab-card .sab-mq{margin-bottom:8px}.gm .sab-tray .sab-who{display:flex;align-items:center;gap:12px;min-height:46px;padding-right:52px}.gm .sab-tray .sab-who b{font-size:24px}.gm .sab-tray .sab-who span{margin:0;font-size:14px;white-space:nowrap}.gm .sab-tray .sab-enter{order:0;flex:2 1 220px;min-height:64px;padding:6px 12px 6px 6px;font-size:18px}.gm .sab-tray .sab-act{min-height:64px;padding:6px 4px;flex:1 1 74px}.gm .sab-tray .sab-act .sab-tico{display:none}.gm .sab-tray .sab-act.sq{top:6px;right:8px;flex:none}.gm.picked #sab-turn{display:block}.gm .iskit .sab-cam{padding:90px 150px 110px}.gm .sab-calllist{left:10px;right:auto;bottom:auto;top:calc(var(--bar) + 8px);width:380px;max-height:calc(100% - var(--bar) - 16px);border-radius:28px}}',
    '@media (max-width:1180px){.sab-wrap:not(.gm) .sab-tab span{display:none}.sab-wrap:not(.gm) .sab-tab{padding:0 12px}.sab-wrap:not(.gm) .sab-chip small{display:none}}',
    '@media (max-width:1080px){.sab-wrap:not(.gm) .sab-realm{display:none}.sab-wrap:not(.gm) .sab-grow .gl{min-width:120px}}',
    /* still: every end state, and nothing on its way there */
    '@media (prefers-reduced-motion: reduce){.sab-wrap *,.sab-wrap *::before,.sab-wrap *::after{animation:none !important;transition:none !important}.sab-diya,.sab-swirl,.sab-ringfx{opacity:.8}}',
    ':root[data-motion="reduce"] .sab-wrap *,:root[data-calm] .sab-wrap *{animation:none !important;transition:none !important}'
  ].join('\n');

  /* ---- living cities (sabhyata-master E.2, E.3, E.6 #13–#14) ----
     The board's living layers (light under the pieces; a box per working piece among them),
     the map's movers and the monument's glow. Every one is pointer-events:none and
     aria-hidden, and nothing here is drawn over a word. */
  var LIVE_CSS = [
    '.sab-live{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}',
    '.sab-live *{pointer-events:none}',
    '.sab-live.under{z-index:88}',            /* over the ground and the dimmed far land, under every piece */
    '.sab-live.among{width:0;height:0}',      /* no stacking context: each box sorts with the pieces */
    '.sab-lv{position:absolute;transform:translate(-50%,-100%)}',
    '.sab-lv>.sz{display:block;width:100%;height:auto;visibility:hidden}',
    '.sab-lv i{position:absolute;display:block;font-style:normal}',
    /* just built: the piece settles onto its plot, once, and a ring of dust goes out */
    '.kit-p.kit-new{animation:sabsettle .8s cubic-bezier(.25,.8,.35,1) both;transform-origin:50% 100%}',
    '@keyframes sabsettle{0%{transform:translate(-50%,-100%) translateY(-16px) scale(.92);opacity:.2}' +
      '60%{transform:translate(-50%,-100%) translateY(1.5px) scale(1.015);opacity:1}100%{transform:translate(-50%,-100%)}}',
    '.sab-dust{width:70%;height:22%;margin:-11% 0 0 -35%;border-radius:50%;border:3px solid rgba(190,150,100,.75);' +
      'animation:sabdust .8s ease-out both}',
    '@keyframes sabdust{from{transform:scale(.45);opacity:.9}to{transform:scale(1.45);opacity:0}}',
    /* working: smoke where a karigar is at the bench, light on the water, cloth in the wind */
    '.sab-lsmoke{width:0;height:0}',
    '.sab-lsmoke b{position:absolute;left:-5px;top:-5px;width:10px;height:10px;border-radius:50%;' +
      'background:radial-gradient(circle,rgba(120,112,108,.62),rgba(120,112,108,0) 70%);animation:sablsmoke 5.1s ease-in infinite}',
    '@keyframes sablsmoke{0%{opacity:0;transform:translate(0,0) scale(.6)}15%{opacity:.9}100%{opacity:0;transform:translate(8px,-34px) scale(2.2)}}',
    '.sab-glint{width:9px;height:2.4px;margin:-1.2px 0 0 -4.5px;border-radius:50%;background:#fffdf2;opacity:.6;' +
      'box-shadow:0 0 3px rgba(255,255,255,.8);animation:sabglint 3.4s ease-in-out infinite}',
    '@keyframes sabglint{0%,100%{opacity:.12;transform:scaleX(.7)}50%{opacity:.9;transform:scaleX(1.1)}}',
    '.sab-flag{width:1.6px;height:13px;margin:-13px 0 0 -.8px;background:#4a3420}',
    '.sab-flag b{position:absolute;left:1.6px;top:0;width:12px;height:8px;background:#c4452f;' +
      'clip-path:polygon(0 0,100% 50%,0 100%);transform-origin:0 50%;animation:sabflag 2.4s ease-in-out infinite alternate}',
    '@keyframes sabflag{from{transform:skewY(-8deg) scaleX(1)}to{transform:skewY(7deg) scaleX(.82)}}',
    '.sab-sacks{left:0;top:0;width:100%;height:100%}',
    '.sab-sacks b{position:absolute;width:8px;height:9px;margin:-9px 0 0 -4px;border-radius:45% 45% 22% 22%;' +
      'background:linear-gradient(180deg,#e2c588,#c9a464);box-shadow:inset 0 0 0 1px rgba(110,80,40,.7)}',
    /* lamps at the doors come on at night, and only at night */
    '.sab-dlamp{display:none;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;' +
      'background:radial-gradient(circle,rgba(255,244,196,.98) 0,rgba(255,200,90,.7) 26%,rgba(255,180,60,0) 70%)}',
    ':root[data-mode="night"] .sab-dlamp,:root[data-bz-dark] .sab-dlamp{display:block}',
    /* grown: the land a growth reaches lights once; the outskirts are homes nobody bought */
    '.sab-newcell{fill:rgba(255,184,60,.5);stroke:#ffd270;stroke-width:1.4;animation:sabnewcell 2.6s ease-out both}',
    '@keyframes sabnewcell{0%{opacity:0}18%{opacity:1}100%{opacity:0}}',
    '.sab-outskirts{position:absolute;left:0;top:0;width:0;height:0}',   /* no stacking context: its homes sort with the board's */
    '.kit-p.sab-ohouse{filter:saturate(.8) brightness(.97);opacity:.92}',
    /* the monument's light, on the board and on the map: a slow breath, never a pulse */
    '.sab-mglow{animation:sabmglow 7s ease-in-out infinite alternate}',
    '@keyframes sabmglow{from{opacity:.78}to{opacity:1}}',
    '#sab-carts,#sab-mglows{pointer-events:none}',
    '.sab-cart image{filter:drop-shadow(0 1px 1px rgba(30,20,10,.35))}',
    /* a hidden tab holds every living thing where it stands */
    '.sab-hidden *,.sab-hidden *::before,.sab-hidden *::after{animation-play-state:paused!important}',
    /* reduced motion and Calm: everything stands still, and is still drawn */
    '.sab-still *,.sab-still *::before,.sab-still *::after{animation:none!important;transition:none!important}',
    '@media (prefers-reduced-motion: reduce){.sab-live *,.kit-p.kit-new,.sab-mglow{animation:none!important}}',
    ':root[data-motion="reduce"] .sab-live *,:root[data-motion="reduce"] .kit-p.kit-new,:root[data-motion="reduce"] .sab-mglow,' +
      ':root[data-calm] .sab-live *,:root[data-calm] .kit-p.kit-new,:root[data-calm] .sab-mglow{animation:none!important}'
  ].join('\n');

  var cssIn = false;
  function injectCSS() {
    if (cssIn) return; cssIn = true;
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
          var it = BY_PART[b.p]; if (it && it.g === of) n++;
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
    /* what a catalogue item still owes the realm in goods, or null */
    function goodLock(it) {
      if (!it || !it.needsGood) return null;
      return canSupply(it.needsGood) ? null : it.needsGood;
    }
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
        '<h3>' + esc(nameOf(x)) + ' — every turn</h3>' +
        rows +
        '<p class="tiny">And ' + popOf(id) + ' praja eat ' + appetite +
        ' 🌾 a turn. Everything above is one pass of the same arithmetic the city is paid by — ' +
        'if this card and the coins ever disagree, the card is the bug.</p>' +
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
        var pk0 = costOf(BLD.prakara.cost, 'building');
        var canHelp = (jobOpen(wid, 'rakshak') && spareHand(wid)) ||
          (sysOn('buildings') && ((kitOn(wid) && !G.kitOpen) ||
            (!kitOn(wid) && !G.sites[wid].bld.prakara && BLD.prakara.era <= G.era && canPay(pk0))));
        if (have < need && sysOn('jobs') && sysOn('city') && canHelp) {
          if (city !== wid) return A('Something is coming to ' + wn + ': the gate needs ' + need + ' and has ' + have + '. Go in and set a watch.', 'city', wid,
            { label: 'Go in', short: 'a watch at ' + wn });
          /* only while a hand is left to move: a gate that has every hand on it already is done
             asking, and the year comes (a tap that changed nothing was a loop, not a step) */
          if (jobOpen(wid, 'rakshak') && spareHand(wid)) return A('Put a rakshak on the gate — ' + have + ' of ' + need + ' so far.', 'watch', wid,
            { label: 'Add a rakshak', short: 'a rakshak at ' + wn });
          if (sysOn('buildings') && kitOn(wid) && !G.kitOpen) return A('A watch needs a wall to stand on — build one from the Defence shelf.', 'shelf', wid,
            { label: 'Open Defence', short: 'a wall at ' + wn, tab: 'guard' });
          /* a city with no drawn board has its rampart on the build plots */
          var pk = costOf(BLD.prakara.cost, 'building');
          if (sysOn('buildings') && !kitOn(wid) && !G.sites[wid].bld.prakara && BLD.prakara.era <= G.era && canPay(pk))
            return A('Every hand in ' + wn + ' is on the gate — a prakara is worth two more (' + costStr(pk) + ').', 'build', wid,
              { b: 'prakara', label: 'Raise the prakara', short: 'a wall at ' + wn });
        }
      }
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
          'call', city, { saw: city + ':' + hj.name, k: hk, label: hk === 'quest' ? 'Hear them' : hk === 'hero' ? 'Meet them' : 'Sit the panchayat', short: hj.name.toLowerCase() + ' in ' + nameOf(byId[city]) });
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
          canPay(rc) ? 'road' : 'turn', fading.id, { from: ff.id, to: fading.id, label: canPay(rc) ? 'Build the road' : 'Agla Saal',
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
          ' — spend a year, and the tellers earn more.', 'turn', zz.id, { label: 'Agla Saal', short: 'katha to wake ' + nameOf(zz) });
      }
      var far = SITES.filter(function (x) { return onMap(x) && !awake(x.id) && !isHer(x.id); })[0];
      if (far && sysOn('road')) {
        var fr = nearAwake(far.id);
        if (fr && canPay(rc)) return A(nameOf(far) + ' is found but unreached — a road from ' + nameOf(fr) + ' (' + costStr(rc) + ') lets you wake it.',
          'road', far.id, { from: fr.id, to: far.id, label: 'Build the road', short: 'road to ' + nameOf(far) });
        if (fr) return A('A road to ' + nameOf(far) + ' needs ' + costStr(rc) + ' — spend a year, and the karigars make more.',
          'turn', far.id, { label: 'Agla Saal', short: 'kala for the road to ' + nameOf(far) });
      }
      var gap = netGap();
      if (gap && sysOn('road')) return A(nameOf(byId[gap[1]]) + ' is awake but on no road of yours — join it to ' + nameOf(byId[gap[0]]) + ' (' + costStr(rc) + ').',
        canPay(rc) ? 'road' : 'turn', gap[1], { from: gap[0], to: gap[1], label: canPay(rc) ? 'Build the road' : 'Agla Saal',
          short: 'road to ' + nameOf(byId[gap[1]]) });
      if (hiddenSites().length && sysOn('explore')) {
        if (G.explorers.length) return A('Your explorer is out in the mist, lamp in hand — spend a year and they walk on.', 'turn', null,
          { label: 'Agla Saal', short: 'the explorer walks' });
        var from = explorerFrom();
        if (from && G.res.anna >= T.exploreCost) return A('There is country nobody has walked yet. Send an explorer from ' + nameOf(from) +
          ' (' + T.exploreCost + ' 🌾).', 'explore', from.id, { from: from.id, label: 'Send an explorer', short: 'send an explorer' });
        if (from) return A('An explorer needs ' + T.exploreCost + ' 🌾 for the road — spend a year and the fields fill.', 'turn', null,
          { label: 'Agla Saal', short: 'grain for an explorer' });
      }
      /* 3¼ — THE CHAPTER'S GOAL, part by part (E5): the first part not yet true, as a thing to do */
      var cr = G.camp ? campAdvise(A, 'rest') : null;
      if (cr) return cr;
      /* 3½ — THE AGE'S GOAL, part by part, before the clock runs out (owner, 9 Oct 2026) */
      if (G.goal && !G.goal.met && !G.camp) {
        var gd = ageGoalDef(G.goal.era), gneed = gd ? goalNeed(gd) : {}, ghave = goalHave(), left = G.goal.due - G.t;
        if (gneed.water && ghave.water < gneed.water && sysOn('buildings') && mSaw['goal:water'] !== G.t) {
          var wc = city && kitOn(city) && !isHer(city) ? byId[city] : SITES.filter(function (x) { return onMap(x) && awake(x.id) && !isHer(x.id) && kitOn(x.id); })[0];
          if (wc) {
            if (city === wc.id) return A('The age’s goal needs water (' + ghave.water + ' of ' + gneed.water + ') — open the Water shelf and dig a well.', 'shelf', wc.id,
              { saw: 'goal:water', label: 'Open Water', short: 'a well in ' + nameOf(wc) + ' · ' + left + ' turns', tab: 'water' });
            return A(gd.title + ' comes in ' + left + ' turns — the realm needs ' + gneed.water + ' wells or tanks. Dig one in ' + nameOf(wc) + '.', 'city', wc.id,
              { label: 'Go in', short: 'a well in ' + nameOf(wc) + ' · ' + left + ' turns' });
          }
        }
        /* the goal asks for more grain than the stores can hold: the lid has to rise first */
        if (gneed.grain && gneed.grain > storeCap() && sysOn('buildings') && mSaw['goal:grain'] !== G.t) {
          if (sysOn('vidya') && !G.tech.plough && !G.proj && TECH_BY.plough && techOpenFor(TECH_BY.plough)) return A('The stores hold ' + storeCap() + ' 🌾 and ' + gd.title.toLowerCase() + ' needs ' + gneed.grain +
            ' — learn the Plough (' + costStr(techCost(TECH_BY.plough)) + '), and a granary can be built.', canPay(techCost(TECH_BY.plough)) ? 'learn' : 'turn', null,
            { t: 'plough', label: canPay(techCost(TECH_BY.plough)) ? 'Begin the Plough' : 'Agla Saal', short: 'a granary · ' + left + ' turns' });
          var gcity = SITES.filter(function (x) { return onMap(x) && awake(x.id) && !isHer(x.id) && kitOn(x.id) && !G.sites[x.id].bld.granary; })[0];
          if (gcity) return A('The stores hold ' + storeCap() + ' 🌾 and the goal needs ' + gneed.grain + ' — build a granary or store in ' + nameOf(gcity) + '.',
            city === gcity.id ? 'shelf' : 'city', gcity.id, { saw: city === gcity.id ? 'goal:grain' : '', label: city === gcity.id ? 'Open Workshops' : 'Go in', short: 'a granary · ' + left + ' turns', tab: 'work' });
        }
        if (gneed.guard && ghave.guard < gneed.guard && sysOn('jobs')) {
          var gc0 = SITES.filter(function (x) { return onMap(x) && awake(x.id) && !isHer(x.id) && jobOpen(x.id, 'rakshak'); })[0];
          if (gc0) {
            if (city === gc0.id) return A('The age’s goal needs watchers (' + ghave.guard + ' of ' + gneed.guard + ') — put a rakshak on the gate.', 'watch', gc0.id,
              { label: 'Add a rakshak', short: 'a watch in ' + nameOf(gc0) });
            return A(gd.title + ' comes in ' + left + ' turns — set a watch in ' + nameOf(gc0) + '.', 'city', gc0.id, { label: 'Go in', short: 'a watch in ' + nameOf(gc0) });
          }
        }
      }
      /* 4 — the economy, once the lamps of the age are all reached */
      if (restless()) return A('The realm is restless — reach somewhere unlike home and it lifts.', 'turn', null,
        { label: 'Agla Saal', short: 'somewhere unlike home' });
      var growable = SITES.filter(function (x) {
        var q = G.sites[x.id];
        return inEra(x) && awake(x.id) && !isHer(x.id) && q.lv < T.maxLevel && canPay(growCostOf(x.id));
      })[0];
      var villager = SITES.filter(function (x) {
        return onMap(x) && awake(x.id) && !isHer(x.id) && villageRoom(x.id) > 0 && !mSaw['novillage:' + x.id] && canPay(costOf(VILLAGE_COST, 'building'));
      })[0];
      if (villager && sysOn('buildings')) return A(nameOf(villager) + ' has grown enough to found a village on open land nearby (' +
        costStr(costOf(VILLAGE_COST, 'building')) + ').', 'village', villager.id, { label: 'Found a village', short: 'a village for ' + nameOf(villager) });
      if (growable && sysOn('grow') && city === growable.id) return A(nameOf(growable) + ' is ready for level ' + (G.sites[growable.id].lv + 1) + ' (' +
        costStr(growCostOf(growable.id)) + ').', 'grow', growable.id, { label: 'Grow it', short: 'grow ' + nameOf(growable) });
      if (growable && sysOn('grow') && sysOn('city')) return A(nameOf(growable) + ' can grow to level ' + (G.sites[growable.id].lv + 1) +
        ' — step inside and grow it.', 'city', growable.id, { label: 'Go in', short: 'grow ' + nameOf(growable) });
      var open = TECHS.filter(function (t) { return techOpenFor(t) && !G.tech[t.id] && canPay(techCost(t)); })[0];
      /* the school's doors are the child's to choose from; asked again with them open, he begins one */
      if (open && !G.proj && sysOn('vidya')) return techOpen
        ? A('Begin ' + open.name + ' (' + costStr(techCost(open)) + ').', 'learn', null, { t: open.id, label: 'Begin ' + open.name, short: open.name })
        : A('The school could begin ' + open.name + '.', 'vidya', null, { label: 'Open Vidya', short: open.name });
      var ask = Object.keys(G.req || {})[0];
      if (ask && canSupply(G.req[ask].want) && sysOn('sea')) return A('Somebody overseas is waiting on a road you already have.', 'world', null,
        { label: 'The sea roads', short: 'a ship is waiting' });
      if (G.era < maxEra() && !G.camp) return A(Math.max(0, ERAS[G.era].katha - Math.floor(G.res.katha)) + ' more 📜 turns the age — spend a year, and every teller earns.',
        'turn', null, { label: 'Agla Saal', short: '📜 for the next age' });
      return A('Nothing needs you this minute — spend a year and let the stores fill.', 'turn', null,
        { label: 'Agla Saal', short: 'Agla Saal' });
    }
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
          if (fi > -2) return A(nm(G.disp.a) + ' and ' + nm(G.disp.b) + ' have quarrelled — sit the panchayat.', 'peace', G.disp.a,
            { i: fi, label: 'Sit the panchayat', short: 'the panchayat' });
        }
        var open = Object.keys(G.req || {}).filter(function (pid) { return canSupply(G.req[pid].want); })[0];
        if (open && sysOn('sea')) return A(partnerName(open) + ' is asking for ' + G.req[open].want + ', and a road of yours reaches it — send it.',
          'fill', null, { p: open, label: 'Send it', short: 'a ship for ' + partnerName(open) });
        for (var i = 0; i < P.length; i++) {
          var p = P[i];
          if (p.k === 'tech' && sysOn('vidya') && !G.proj && techOpenFor(TECH_BY[p.id]) && canPay(techCost(TECH_BY[p.id])))
            return A('Begin ' + p.label + ' in Vidya (' + costStr(techCost(TECH_BY[p.id])) + ') — the school works while you do everything else.',
              'learn', null, { t: p.id, label: 'Begin ' + p.label, short: p.label });
          if (p.k === 'mon' && live(p.at) && G.sites[p.at].lv >= 3 && !G.sites[p.at].monB && monAllowed(p.at) &&
              worksRunning() < worksCap() && canPay(costOf(T.monCost[byId[p.at].era], 'monument')))
            return A('Lay the foundation at ' + nm(p.at) + ' (' + costStr(costOf(T.monCost[byId[p.at].era], 'monument')) + ') — it rises while you work.',
              'mon', p.at, { label: 'Begin the monument', short: 'the monument at ' + nm(p.at) });
        }
        return null;
      }
      P.forEach(function (p) {
        var q = G.sites[p.at || p.id] || null;
        if (p.k === 'tech') {
          var td = TECH_BY[p.id]; if (!td || !sysOn('vidya')) return;
          if (G.proj) { ADD(A('The school is at work on ' + ((TECH_BY[G.proj.id] || {}).name || 'its lesson') + ' — spend a year, and it gets closer.',
            'turn', null, { label: 'Agla Saal', short: 'the school is at work' })); return; }
          if (!techOpenFor(td)) return;
          var tc = techCost(td);
          ADD(canPay(tc) ? A('Begin ' + td.name + ' in Vidya (' + costStr(tc) + ').', 'learn', null, { t: p.id, label: 'Begin ' + td.name, short: td.name })
                         : A(td.name + ' ' + shortOf(tc) + ' — spend a year, and the tellers earn it.', 'turn', null, { label: 'Agla Saal', short: td.name }));
        } else if (p.k === 'riti') {
          var rd = RITI_BY[p.id]; if (!rd || !ritiOpenFor(rd)) return;
          var rc2 = costOf(rd.cost, 'riti');
          ADD(canPay(rc2) ? A('Take up ' + rd.name + ' in Riti (' + costStr(rc2) + ').', 'adopt', null, { r: p.id, label: 'Take up ' + rd.name, short: rd.name })
                          : A(rd.name + ' ' + shortOf(rc2) + ' — spend a year.', 'turn', null, { label: 'Agla Saal', short: rd.name }));
        } else if (p.k === 'pol') {
          if (polOpen().indexOf(p.id) >= 0) ADD(A('Put ' + p.label + ' — it is one tap in the Riti slots.', 'slot', null,
            { p: p.id, label: 'Put it in force', short: p.label }));
        } else if (p.k === 'bld') {
          if (!live(p.at)) return;
          var bc = costOf(BLD[p.id].cost, 'building');
          ADD(canPay(bc) ? A('Build a ' + BLD[p.id].name.toLowerCase() + ' in ' + nm(p.at) + ' (' + costStr(bc) + ').', 'build', p.at,
                             { b: p.id, label: 'Build the ' + BLD[p.id].name.toLowerCase(), short: BLD[p.id].name + ' in ' + nm(p.at) })
                         : A('The ' + BLD[p.id].name.toLowerCase() + ' in ' + nm(p.at) + ' ' + shortOf(bc) + ' — spend a year.', 'turn', p.at,
                             { label: 'Agla Saal', short: BLD[p.id].name + ' in ' + nm(p.at) }));
        } else if (p.k === 'lv' || (p.k === 'mon' && q && q.lv < 3)) {
          if (!live(p.at) || q.lv >= T.maxLevel) return;
          var gc = growCostOf(p.at);
          ADD(canPay(gc) ? A('Grow ' + nm(p.at) + ' to level ' + (q.lv + 1) + ' (' + costStr(gc) + ').', 'grow', p.at,
                             { label: 'Grow ' + nm(p.at), short: 'grow ' + nm(p.at) })
                         : A('Growing ' + nm(p.at) + ' ' + shortOf(gc) + ' — spend a year, and the kisan bring it in.', 'turn', p.at,
                             { label: 'Agla Saal', short: 'grow ' + nm(p.at) }));
        } else if (p.k === 'mon') {
          if (!live(p.at) || !monAllowed(p.at)) return;
          if (q.monB) { ADD(A(byId[p.at].works[2].charAt(0).toUpperCase() + byId[p.at].works[2].slice(1) + ' is rising — stage ' + monStage(p.at) +
            ' of ' + T.monStages + '. Spend a year; karigars in ' + nm(p.at) + ' make it faster.', 'turn', p.at, { label: 'Agla Saal', short: 'the monument rises' })); return; }
          var mc = costOf(T.monCost[byId[p.at].era], 'monument');
          if (worksRunning() >= worksCap()) { ADD(A('The masons are all out on another great work — spend a year.', 'turn', null, { label: 'Agla Saal', short: 'the masons' })); return; }
          ADD(canPay(mc) ? A('Lay the foundation at ' + nm(p.at) + ' (' + costStr(mc) + ').', 'mon', p.at, { label: 'Begin the monument', short: 'the monument' })
                         : A('The monument at ' + nm(p.at) + ' ' + shortOf(mc) + ' — spend a year.', 'turn', p.at, { label: 'Agla Saal', short: 'the monument' }));
        } else if (p.k === 'teacher') {
          if (!live(p.at)) return;
          if (!G.sites[p.at].bld.gurukul) {
            var gk = costOf(BLD.gurukul.cost, 'building');
            ADD(canPay(gk) ? A('A teacher needs a school: build a gurukul in ' + nm(p.at) + ' (' + costStr(gk) + ').', 'build', p.at,
                               { b: 'gurukul', label: 'Build the gurukul', short: 'a gurukul in ' + nm(p.at) })
                           : A('The gurukul in ' + nm(p.at) + ' ' + shortOf(gk) + ' — spend a year.', 'turn', p.at, { label: 'Agla Saal', short: 'a gurukul' }));
            return;
          }
          var cd = (G.quizAt[p.at] || -999) + quizCdNow() - G.t;
          if (quiz && quiz.at === p.at) { ADD(A('The teacher in ' + nm(p.at) + ' is waiting for your answer.', 'quiz', p.at,
            { label: 'Answer the teacher', short: 'the teacher waits' })); return; }
          ADD(cd > 0 ? A('The teacher in ' + nm(p.at) + ' rests ' + cd + (cd === 1 ? ' turn' : ' turns') + ' — spend a year.', 'turn', p.at,
                         { label: 'Agla Saal', short: 'the teacher rests' })
                     : A('Ask the teacher in ' + nm(p.at) + ' a question — about any city you have woken.', 'quiz', p.at,
                         { label: 'Ask the teacher', short: 'the teacher in ' + nm(p.at) }));
        } else if (p.k === 'fill') {
          var want = p.id ? [p.id] : Object.keys(G.camp.partners || {});
          var asking = want.filter(function (pid) { return (G.req || {})[pid]; })[0];
          if (asking && canSupply(G.req[asking].want)) ADD(A(partnerName(asking) + ' is asking — send it.', 'fill', null, { p: asking, label: 'Send it', short: partnerName(asking) }));
          else if (asking) ADD(A(partnerName(asking) + ' wants ' + G.req[asking].want + ' — and no road of yours reaches it yet.', 'turn', null,
            { label: 'Agla Saal', short: G.req[asking].want }));
          else ADD(A('The next ship will come — spend a year.', 'turn', null, { label: 'Agla Saal', short: 'the next ship' }));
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
            : A('A road to ' + nm(cand.id) + ' needs ' + costStr(rcost) + ' — spend a year.', 'turn', cand.id, { label: 'Agla Saal', short: 'kala for a road' }));
        } else if (p.k === 'calm') {
          if (live(p.at) && dusty(p.at)) ADD(A(nm(p.at) + ' is gathering dust — step inside and tend it.', 'city', p.at, { label: 'Go in', short: 'tend ' + nm(p.at) }));
        } else if (p.k === 'utsav') {
          if (!live(p.at) || !sysOn('utsav')) return;
          if (G.utsav > 0) { ADD(A('The last utsav is still being talked about — spend a year, then hold one in ' + nm(p.at) + '.', 'turn', p.at,
            { label: 'Agla Saal', short: 'an utsav soon' })); return; }
          var uc = utsavCost();
          ADD(canPay(uc) ? A('Hold an utsav in ' + nm(p.at) + ' (' + costStr(uc) + ').', 'utsav', p.at, { label: 'Hold the utsav', short: 'an utsav in ' + nm(p.at) })
                         : A('An utsav in ' + nm(p.at) + ' ' + shortOf(uc) + ' — spend a year.', 'turn', p.at, { label: 'Agla Saal', short: 'an utsav' }));
        } else if (p.k === 'told') {
          ADD(A('Mithu has more of this age to tell — spend a year, and the story goes on.', 'turn', null,
            { label: 'Agla Saal', short: 'the story goes on' }));
        } else if (p.k === 'settled') {
          ADD(A('A quarrel will come — when it does, sit the panchayat. Spend a year.', 'turn', null, { label: 'Agla Saal', short: 'the panchayat' }));
        } else if (p.k === 'fed') {
          var last = (G.camp.anna || []).slice(-1)[0];
          var feedAt = null, most = 0;
          SITES.forEach(function (x) {
            if (!inEra(x) || !live(x.id)) return;
            var jj = jobsOf(x.id), spare = (jj.karigar || 0) + (jj.kathakar || 0);
            if (spare > most) { most = spare; feedAt = x.id; }
          });
          if (last < 0 && feedAt) ADD(A('The stores fell last year — put one more pair of hands to farming in ' + nm(feedAt) + '. Everyone eats.', 'feed', feedAt,
            { label: 'One more kisan', short: 'feed the builders' }));
          else ADD(A('Keep the stores rising — ' + fedRun() + ' of ' + p.n + ' years so far. Spend a year.', 'turn', null,
            { label: 'Agla Saal', short: 'the stores rising' }));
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
    function doAdvice() {
      var look = function () { return [JSON.stringify(G), city, sel, techOpen, !!overlay, openCall && openCall.id + openCall.k, quiz && quiz.at].join('|'); };
      var was = look(), ad = adviceStep();
      if (!dead && ad.act !== 'turn' && ad.act !== 'advance' && look() === was) stepTurn();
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
          say('A rakshak takes the gate at ' + nameOf(at) + ' — drums and a torch, ready.', 'sab-good');
          return ad;
        }
        case 'call': showCall(ad.go, ad.k); paintCity(); return ad;
        case 'shelf': G.kitOpen = true; G.kitTab = ad.tab || null; paintCity(); return ad;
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
          say('One more kisan in ' + nameOf(byId[ad.go]) + ' — everyone eats, and the builders most of all.', 'sab-good');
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
      var out = { head: ch ? 'Lamp ' + ch.n + ' · ' + ch.title : (G.mode === 'short' ? 'Short game · ' : 'This age · ') + ERAS[G.era].name,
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
        '<span class="sab-gchip' + (l[0] === l[1] ? ' ok' : '') + '" title="places of this age awake">' + (l[0] === l[1] ? '✓ ' : '🪔') + '<span><b>' + l[0] + '</b> of ' + l[1] + ' lamps</span></span>' +
        (g.katha ? '<span class="sab-gchip" title="katha this age asks before it can turn">📜<b>' + g.katha + '</b></span>' : '') +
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
    /* where a built piece stands on the screen right now */
    function pieceScreen(id, b) {
      var inr = D.getElementById('sab-kitinner'), C = (W.IND_KIT_CITIES || {})[id], K2 = W.IND_KIT;
      if (!inr || !C || !K2) return null;
      var d = K2.def(b.p), L = (d && d.d[0]) || 1, B = (d && d.d[1]) || 1;
      var r = inr.getBoundingClientRect(), k = parseFloat(inr.getAttribute('data-k')) || 1;
      var c = K2.turn(b.x, b.y, L, B, G.kitRot || 0, C.gw, C.gh), a = K2.anchor(c.x, c.y, L, B);
      var ox = ((G.kitRot || 0) % 2 ? C.gw : C.gh) * K2.W;
      return { x: r.left + (a.x + ox) * k, y: r.top + (a.y + KIT_HEAD * K2.RISE - K2.H) * k };
    }
    function floatYields() {
      if (city && kitOn(city)) {
        var q = kitOf(city), at = adjMap(q.kit), shown = 0;
        q.kit.forEach(function (b) {
          if (shown > 14) return;
          var it = BY_PART[b.p]; if (!it) return;
          var y = { anna: (it.give || {}).anna || 0, kala: (it.give || {}).kala || 0, katha: (it.give || {}).katha || 0 };
          var aj = adjFor(city, b, at).pay;
          y.anna += aj.anna; y.kala += aj.kala; y.katha += aj.katha;
          var s = yieldStr(y), pt = s && pieceScreen(city, b);
          if (pt) { floatAt(pt.x, pt.y, s); shown++; }
        });
        return;
      }
      if (city) return;
      SITES.forEach(function (x) {
        if (!onMap(x) || !awake(x.id) || isHer(x.id)) return;
        var y = yieldOf(x), s = yieldStr(y), pt = s && siteScreen(x);
        if (pt) floatAt(pt.x, pt.y - 18, s);
      });
    }
    /* ADJACENCY, SHOWN (master E.1, C8): golden threads from a piece to the neighbours that
       boost it, while it is held over a cell and for a moment after it lands */
    var threadT = null, threadTimed = false;
    function showThreads(id, b, ms) {
      var lay = D.getElementById('sab-floats'); if (!lay) return;
      var old = D.getElementById('sab-threads'); if (old) old.parentNode.removeChild(old);
      clearTimeout(threadT); threadTimed = false;
      if (!b) return;
      var others = kitOf(id).kit.filter(function (o) { return !(o.p === b.p && o.x === b.x && o.y === b.y); });
      var r = adjFor(id, b, adjMap(others));
      var from = pieceScreen(id, b); if (!from) return;
      var lines = '', tags = '';
      r.why.forEach(function (w) {
        (w['with'] || []).forEach(function (o) {
          var to = pieceScreen(id, o); if (!to) return;
          lines += '<line x1="' + from.x.toFixed(1) + '" y1="' + from.y.toFixed(1) + '" x2="' + to.x.toFixed(1) + '" y2="' + to.y.toFixed(1) + '"/>' +
            '<circle cx="' + to.x.toFixed(1) + '" cy="' + to.y.toFixed(1) + '" r="5"/>';
        });
        tags += '<span>' + esc(yieldStr(w.pay).replace(/^\+?/, '+')) + (w.n > 1 ? ' ×' + w.n : '') + ' · ' + esc(w.why) + '</span>';
      });
      if (!lines && !tags) return;
      var wrap = D.createElement('div');
      wrap.id = 'sab-threads';
      wrap.innerHTML = '<svg class="sab-thread" width="100%" height="100%">' + lines + '</svg>' +
        (tags ? '<div class="sab-threadtag" style="left:' + Math.round(from.x) + 'px;top:' + Math.round(from.y) + 'px">' + ico(tags) + '</div>' : '');
      lay.appendChild(wrap);
      if (ms) { threadTimed = true; threadT = setTimeout(function () { threadTimed = false; if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }, ms); }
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
        'your festivals are kept. Nothing was taken to get it. It sends something home every few turns, ' +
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
      bldSeen = null; VZ = { x: 0, y: 0, w: 1000, h: 1100 };
      G = fresh(); G.mode = m === 'short' ? 'short' : 'long'; goalInit(true);
      showOverlay(null);
      shell(); bindHud(); zlevel = 1; openFraming(); armClock();
      say(G.mode === 'short' ? 'The short game: three ages, from Dholavira to the Great Sabha.'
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
      bldSeen = null; VZ = { x: 0, y: 0, w: 1000, h: 1100 };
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
          '<p class="tiny">About ' + esc(ch.minutes) + ' minutes · ' + ch.turns + ' turns is good time, and more is fine.</p></details>', 'story');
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
          P.push({ k: 'bld', at: at, id: b, ok: !!(G.sites[at] && G.sites[at].bld[b]), label: (BLD[b] || {}).name + ' · ' + nm(at) });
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
      (w.utsav || []).forEach(function (at) { P.push({ k: 'utsav', at: at, ok: !!G.camp.utsav[at], label: 'an utsav in ' + nm(at) }); });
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
          ' — sit the panchayat.', 'mist');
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
        say('The rains hold off over ' + nameOf(byId[b.akal.at]) + ' — an akal. The fields bring in half until the clouds return.', 'mist');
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
        say('The mist is patient, and so are we — ten more turns. The lamp will still light.', 'sab-good');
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
          '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Aage →</button></div>', 'ask');
        if (W.IND_SFX && !(opts && typeof opts.answer === 'function')) W.IND_SFX.play('right');
      } else {
        showOverlay('<div class="sab-beat">' + mithuFace(84) + '<div><div class="mono">Mithu asks · one try</div>' +
          '<p class="sab-riddleq">' + esc(r.q) + '</p></div></div>' +
          '<div class="gm-miss sab-miss" role="status"><b>Not quite.</b> The answer: <span class="gm-ans">' + esc(r.a) + '</span>' +
          (chose && chose.why ? '<p class="gm-teach">“' + esc(pick) + '” — ' + esc(chose.why) + '.</p>' : '') +
          (teach ? '<p class="gm-teach">' + esc(teach.t) + '</p><p class="gm-teach sab-csrc">From ' + esc(teach.src) + '</p>' : '') +
          '<button class="sab-btn go gm-aage" data-sab-act="ovclose" data-gm="aage">Aage →</button></div>', 'ask');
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
          '<br>' + right + ' of ' + rset.length + ' riddles right first time · ' + (G.t + 1) + ' turns</p>' +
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
      var bd = BLD[bid], qy = G.sites[id];
      if (!bd || !qy || qy.bld[bid] || bd.era > G.era) return false;
      if (G.camp && !sysOn('buildings')) return false;
      var bc = costOf(bd.cost, 'building');
      if (!canPay(bc)) { say('The ' + bd.name.toLowerCase() + ' ' + shortOf(bc) + '.', ''); return false; }
      pay(bc); qy.bld[bid] = true; touch(id); G.score += 15;
      say(bd.name + ' raised in ' + nameOf(byId[id]) + '.', 'warm');
      return true;
    }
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
        (hands ? hands + ' karigar' + (hands > 1 ? 's' : '') + ' on the work — put more hands here and it rises faster.'
               : 'No karigars here yet — assign some and the work speeds up.'), 'warm');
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
            : (resume.mode === 'short' ? 'Your short game' : 'Your long game') + ' · ' + ERAS[resume.era || 0].name) +
          ' · turn ' + ((resume.t || 0) + 1) + '</span>' + ar + '</button>' : '';
      showOverlay('<div class="sab-otop">' +
          '<button class="sab-ib" data-act="go" data-v="play" aria-label="Leave Sabhyata for Play">' + ic('close', 22) + '</button>' +
          '<button class="sab-ib gx-snd" data-bz-act="sound" aria-label="' + (snd ? 'Turn sound off' : 'Turn sound on') + '">' + (si ? si[snd ? 'on' : 'off'] : ic(snd ? 'sound' : 'mute', 22)) + '</button></div>' +
        '<div class="sab-opic"><img class="pic" src="' + (artOf(goes) || artOf(FIRST) || '') + '" alt=""><img class="mithu" src="art/mithu.webp" alt=""></div>' +
        '<div class="sab-ot"><h1>Sabhyata</h1>' +
        '<p class="one">India sleeps under a grey mist that makes the land forget. Wake it, lamp by lamp. Nothing is ever conquered here — only reached.</p>' +
        '<div class="sab-modes">' + cont + camp + '</div>' +
        '<div class="sab-lampline">' + lampRow(0) + '<b>' + n + ' of ' + (CAMP.chapters || []).length + ' lamps lit</b></div>' +
        '<div class="sab-modes2' + (short ? ' one' : '') + '">' +
          '<button class="sab-btn sab-modebtn q" data-sab-act="mode" data-m="short"><b>Short game</b><span>Three ages · about an hour</span></button>' +
          (short ? '' : '<button class="sab-btn sab-modebtn q" data-sab-act="mode" data-m="long"><b>Long game</b><span>All thirteen ages · many hours</span></button>') +
        '</div>' +
        '<p class="tiny sab-bandline">Set for ' + esc(BAND_NAME[BAND]) + (BAND === '11-12' ? '. Everything is on.' :
          BAND === '8-10' ? '. Buildings, quests and Vidya are on; the rest waits.' : '. Exploring, roads and waking; the world waits for you.') + '</p></div>', 'open');
    }
    /* THE DIORAMAS (tools/gen-sabhyata-dioramas.py): the same city as a tilted
       board-game plate — high three-quarter view, terrain to the edges, the
       monument at the centre by compositional contract. The city scene prefers
       the plate; the eye-level painting stays as the fallback and as the card
       art on wake overlays. */
    /* THE TEST RENDERER. With the kit switched on, a city is not a painting
       with sprites pinned to it — it is built, cell by cell, out of the parts
       in tools/city-kit.json. Everything the game already knows stays true:
       the building sites, the monument and the yatri are traced in plate
       percent, and kitPt puts each one on the very cell the ground under it
       was built from, so nothing drifts. Off by default; ?kit=1 turns it on
       and the painted plate comes straight back when it is off. */
    function kitOn(id) {
      /* THE DATA DECIDES, AND ONLY THE DATA. A city has a built board if a
         board was drawn for it; there is no mode to be in and nothing to
         remember. Twenty-three cities keep their paintings because no kit has
         been made for them yet, which is a gap in the art and not a setting. */
      return !!(W.IND_KIT && W.IND_KIT_CITIES &&
                W.IND_KIT_CITIES[id] && W.IND_KIT.def('hs-hut-round'));
    }

    /* ============================================================
       THE CITY IS BUILT, NOT FOUND.
       The land is free — its ground, its water, its streets, its trees. Every
       building on it was bought by a child and put somewhere on purpose, and
       every one of them gives the city something back every turn. What is on
       offer is the city's own: its age, how far it has grown, what it is FOR,
       and in a few cases the one thing only that city ever had.
       ============================================================ */
    /* How much room there is. Asked in two places — the city render and the
       shelf, which are different functions — so it is one helper, not a local
       that only one of them can see. */
    function tightScreen() { return (W.innerWidth || 1024) < 700; }

    var BUILD = W.IND_KIT_BUILD || { items: [], groups: [], reach: {} };
    var BY_PART = {};
    (BUILD.items || []).forEach(function (it) { BY_PART[it.p] = it; });

    function kitOf(id) {                    /* what this city has built */
      var q = G.sites[id];
      if (!q.kit) q.kit = [];
      if (!q.tiles) q.tiles = {};
      return q;
    }

    function reachOf(id) {
      var q = G.sites[id];
      return REACH[q.lv] || (BUILD.reach && BUILD.reach[q.lv]) || 5;
    }

    /* ==================================================================
       A CITY GROWS IN A DIRECTION
       ==================================================================
       Reach was a radius: grow, and the buildable circle widened evenly on every
       side. Nothing about that is a decision — there is no version of it a player can
       get wrong, so there is no version they can get right. Settling toward the water
       or away from it, along the road or up the rise, is the oldest strategic choice a
       town makes, and Dholavira's own three nested parts are the evidence.

       So each level gained asks WHICH WAY, and the chosen side reaches further. This
       is not a boundary: nothing is drawn, coloured or claimed, and the ground is the
       same neutral wash it always was. It is which way the streets went. */
    var DIRS = [{ id: 'n', name: 'north' }, { id: 'e', name: 'east' },
                { id: 's', name: 'south' }, { id: 'w', name: 'west' }];
    var DIR_BONUS = 5;
    function dirOfCell(id, cx, cy) {
      var C = (W.IND_KIT_CITIES || {})[id];
      if (!C || !C.centre) return null;
      var dx = cx - C.centre[0], dy = cy - C.centre[1];
      if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'e' : 'w';
      return dy >= 0 ? 's' : 'n';
    }
    function reachTo(id, cx, cy) {
      var q = G.sites[id], grown = q.grown || [], d = dirOfCell(id, cx, cy);
      return reachOf(id) + (d && grown.indexOf(d) >= 0 ? DIR_BONUS : 0);
    }

    /* Everything a child may be shown for THIS city, right now. Four gates,
       and the last one is the reason Dholavira's reservoirs are not on
       Vaishali's menu. */
    function offered(id) {
      var q = G.sites[id], x = byId[id];
      return (BUILD.items || []).filter(function (it) {
        if (x.era < it.era[0] || x.era > it.era[1]) return false;
        if (G.era < it.era[0]) return false;
        if (q.lv < it.lv) return false;
        if (it.kind !== '*' && it.kind !== x.kind) return false;
        if (it.only && it.only.indexOf(id) < 0) return false;
        return true;
      });
    }

    /* WHAT RESEARCH STILL OWES THIS ITEM. Returns the tech's name if it is
       not finished yet, else null. The shop SHOWS a locked thing rather than
       hiding it: a child who cannot see the forge has no reason to want iron,
       and research that unlocks nothing visible is research nobody does. */
    function techLock(it) {
      if (!it || !it.tech || G.tech[it.tech]) return null;
      var t = null;
      TECHS.forEach(function (t2) { if (t2.id === it.tech) t = t2; });
      return t ? t.name : it.tech;
    }

    /* Does this city have the thing that houses this kind of person? A role
       already on the payroll always counts as open — the gate decides what may
       be ADDED, never what is taken away from a save made before it existed. */
    function jobOpen(id, jid) {
      var role = null;
      (BUILD.jobs || []).forEach(function (r) { if (r.j === jid) role = r; });
      if (!role) return false;
      var x = byId[id], q = G.sites[id];
      /* a chapter that opens the watch before the walls: "a watch, not an army" (ch 2) */
      if (G.camp && !sysOn('buildings') && ((campCh() || {}).jobs || []).indexOf(jid) >= 0) return true;
      if (x.era < role.era[0] || x.era > role.era[1]) return (q.jobs && q.jobs[jid] > 0);
      if (!role.need) return true;
      if ((q.jobs && q.jobs[jid] > 0)) return true;
      var got = false;
      (role.need.bld || []).forEach(function (b) { if (q.bld && q.bld[b]) got = true; });
      if (!got && role.need.part && kitOn(id)) {
        role.need.part.forEach(function (pp) { if (builtCount(id, pp) > 0) got = true; });
      }
      return got;
    }
    /* what a city is still missing before it can put this kind of person to
       work — said as a thing to build, because that is the answer */
    function jobNeed(id, jid) {
      var role = null;
      (BUILD.jobs || []).forEach(function (r) { if (r.j === jid) role = r; });
      if (!role || !role.need) return '';
      var names = [];
      (role.need.bld || []).forEach(function (b) { if (BLD[b]) names.push(BLD[b].name || b); });
      (role.need.part || []).forEach(function (pp) {
        var d = W.IND_KIT && W.IND_KIT.def(pp); if (d) names.push(d.name);
      });
      if (!names.length) return '';
      return 'needs ' + names.slice(0, 3).join(', or ');
    }

    function builtCount(id, p) {
      var q = kitOf(id), n = 0;
      q.kit.forEach(function (b) { if (b.p === p) n++; });
      return n;
    }

    /* Can this piece stand on this cell? Six ways to say no, and the caller
       shows the child whichever one applies rather than a dead tap. */
    function canPlace(id, it, cx, cy) {
      var K2 = W.IND_KIT, q = kitOf(id), def = K2 && K2.def(it.p);
      if (!def) return 'no such piece';
      if (K2.reach(id, cx, cy) > reachTo(id, cx, cy)) return 'too far out — the city has not grown that way yet';
      var L = def.d[0] || 1, B = def.d[1] || 1, a, b2;
      for (a = 0; a < L; a++) {
        for (b2 = 0; b2 < B; b2++) {
          var t = K2.terrain(id, cx + a, cy + b2);
          if (!t) return 'off the edge of the land';
          if (it.on === 'road' && t !== 'road') return 'this one belongs on the street';
          if (it.on !== 'road' && t === 'road') return 'not across the street';
          if (t === 'water') return 'that is water';
          if (it.on === 'shore' && K2.terrain(id, cx, cy) !== 'shore')
            return 'it must touch the water';
          if (occupied(id, cx + a, cy + b2)) return 'something already stands there';
          if (monGround(id, cx + a, cy + b2)) return 'that ground is kept for the monument';
        }
      }
      /* `only` fences a thing to its city; `many` says the city may have as
         many as it likes. A crop belongs to one city AND is sown all over it. */
      if (it.only && !it.many && builtCount(id, it.p) >= 1)
        return 'a city has only one of these';
      var tl = techLock(it);
      if (tl) return 'nobody here knows how yet — study ' + tl + ' first';
      /* AND SOME THINGS NEED STUFF THE REALM HAS TO REACH FIRST.
         Research gated what a city KNEW how to make; nothing gated what it had to make
         it FROM, so a shipyard could be raised in a realm whose roads touched no timber
         and a kiln in one that reached no clay. `needs` on a catalogue item names a good
         (see regions/goodNames) and the road network has to reach it. It is the same
         scarcity khushi measures, asked as a hard question rather than a soft one. */
      var gl = goodLock(it);
      if (gl) return 'nothing on your roads brings ' + gl + ' yet';
      if (!canPay(costOf(it.cost, 'building'))) return 'not enough yet';
      return null;
    }

    function occupied(id, cx, cy) {
      var q = kitOf(id), K2 = W.IND_KIT, hit = false;
      var all = q.kit.concat(((W.IND_KIT_CITIES || {})[id] || {}).wild || []);
      all.forEach(function (b) {
        if (hit) return;
        var d = K2.def(b.p); if (!d) return;
        var L = d.d[0] || 1, B = d.d[1] || 1;
        if (cx >= b.x && cx < b.x + L && cy >= b.y && cy < b.y + B) hit = true;
      });
      return hit;
    }

    /* what the built city adds, every turn, forever */
    /* ==================================================================
       ADJACENCY — what a thing is worth depends on what stands next to it
       ==================================================================
       The board looked like a city-builder and behaved like a form: kitYield()
       summed every piece's `give` and never read its coordinates, so a workshop
       paid the same in the middle of the bazaar as alone in the sand. Every rule
       lives in data-kit-build.js `adjacency` next to the claim it makes about how
       a city worked; this is only the arithmetic.

       ONE FUNCTION ANSWERS BOTH QUESTIONS, and it has to. "What does this city
       earn?" and "what would this piece earn if I put it here?" must never be able
       to disagree, or the preview becomes a lie that teaches the wrong rule. So
       adjacency takes an optional extra piece and is called speculatively by the
       plot preview with exactly the code the yield uses. */
    var ADJ = BUILD.adjacency || [];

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

    /* every cell a piece covers. Footprints come from the part's own dims, read the
       same way canPlace() reads them, so a thing can never occupy cells for placement
       and different cells for payment. */
    function footprint(b) {
      var K2 = W.IND_KIT, def = K2 && K2.def(b.p), out = [];
      var L = (def && def.d[0]) || 1, B = (def && def.d[1]) || 1, a, c;
      for (a = 0; a < L; a++) for (c = 0; c < B; c++) out.push([b.x + a, b.y + c]);
      return out;
    }
    function groupOf(b) { var it = BY_PART[b.p]; return it ? it.g : null; }

    /* WHAT STANDS NEXT TO WHAT. Built once per question rather than per piece: a
       city with forty pieces was forty scans of forty pieces, every turn, for every
       city. */
    function adjMap(pieces) {
      var at = {};
      pieces.forEach(function (b) {
        var g = groupOf(b); if (!g) return;
        footprint(b).forEach(function (c) {
          var k = c[0] + ',' + c[1];
          (at[k] || (at[k] = [])).push({ g: g, b: b });
        });
      });
      return at;
    }
    var NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];   /* orthogonal; a channel does not run diagonally */

    /* what one piece earns from where it stands. `at` is the occupancy map of every
       OTHER piece, so a piece never counts itself as its own neighbour. */
    function adjFor(id, b, at) {
      var out = { anna: 0, kala: 0, katha: 0, watch: 0 }, why = [];
      var g = groupOf(b); if (!g) return { pay: out, why: why };
      var K2 = W.IND_KIT, mine = {};
      footprint(b).forEach(function (c) { mine[c[0] + ',' + c[1]] = 1; });
      ADJ.forEach(function (r) {
        if (r.g !== g) return;
        var hits = 0, seen = {}, mates = [];
        footprint(b).forEach(function (c) {
          if (r.ter) {
            /* terrain is asked of the cell the piece STANDS on, not its neighbours */
            if (K2 && K2.terrain(id, c[0], c[1]) === r.ter) hits++;
            return;
          }
          NB.forEach(function (d) {
            var nx = c[0] + d[0], ny = c[1] + d[1], k = nx + ',' + ny;
            if (mine[k]) return;                   /* its own other half is not a neighbour */
            (at[k] || []).forEach(function (o) {
              if (o.g !== r.of) return;
              var oid = o.b.p + '@' + o.b.x + ',' + o.b.y;
              if (seen[oid]) return;               /* a 2x2 neighbour is ONE neighbour */
              seen[oid] = 1; hits++; mates.push(o.b);
            });
          });
        });
        if (!hits) return;
        var n = Math.min(hits, r.cap || 1);
        Object.keys(r.pay).forEach(function (k) { out[k] += r.pay[k] * n; });
        why.push({ n: n, why: r.why, pay: r.pay, 'with': mates.slice(0, n) });
      });
      return { pay: out, why: why };
    }

    /* the city's whole adjacency purse, and optionally what one more piece would add */
    function adjTotal(id, extra) {
      var q = kitOf(id), pieces = q.kit.slice();
      if (extra) pieces.push(extra);
      var at = adjMap(pieces);
      var out = { anna: 0, kala: 0, katha: 0, watch: 0 };
      pieces.forEach(function (b) {
        var r = adjFor(id, b, at);
        ['anna', 'kala', 'katha', 'watch'].forEach(function (k) { out[k] += r.pay[k]; });
      });
      return out;
    }
    /* WHAT THIS PLOT WOULD BE WORTH — the preview, answered by the same arithmetic
       that pays out, including what the new piece does for its neighbours and not
       only what they do for it. */
    function adjPreview(id, part, cx, cy) {
      var it = BY_PART[part]; if (!it) return null;
      var before = adjTotal(id);
      var cand = { p: part, x: cx, y: cy };
      var after = adjTotal(id, cand);
      var own = adjFor(id, cand, adjMap(kitOf(id).kit));
      var d = {};
      ['anna', 'kala', 'katha', 'watch'].forEach(function (k) { d[k] = after[k] - before[k]; });
      return { base: it.give || {}, bonus: d, why: own.why };
    }

    function kitYield(id) {
      var q = kitOf(id), out = { anna: 0, kala: 0, katha: 0 };
      q.kit.forEach(function (b) {
        var it = BY_PART[b.p]; if (!it || !it.give) return;
        ['anna', 'kala', 'katha'].forEach(function (k) {
          if (it.give[k]) out[k] += it.give[k];
        });
      });
      /* and what the arrangement itself is worth */
      var a = adjTotal(id);
      out.anna += a.anna; out.kala += a.kala; out.katha += a.katha;
      return out;
    }

    function kitPop(id) {
      var q = kitOf(id), n = 0;
      q.kit.forEach(function (b) {
        var it = BY_PART[b.p]; if (it && it.pop) n += it.pop;
      });
      return n;
    }

    function kitWatch(id) {
      var q = kitOf(id), n = adjTotal(id).watch;   /* wall joined to wall is a rampart */
      q.kit.forEach(function (b) {
        var it = BY_PART[b.p]; if (it && it.watch) n += it.watch;
      });
      return n;
    }

    /* the piece the child is holding, and where it would land */
    var hold = null;    /* { p, cell:{x,y}, f } */
    var lastTap = { id: null, t: 0 };   /* for the double tap, counted by us */

    function kitPt(id, at) {
      if (!at || !kitOn(id)) return at;
      return W.IND_KIT.mapPct(id, at[0], at[1], G.kitRot || 0, KIT_HEAD);
    }

    var KIT_HEAD = 5;   /* sky above the tallest piece, in height units */


    /* ==================================================================
       THE CITY UX PASS (sabhyata-master D.1, E.6 #5–#11)
       ================================================================== */
    /* the cells a child may build on right now: inside the reach, on dry ground */
    function legalCells(id) {
      var C = (W.IND_KIT_CITIES || {})[id], K2 = W.IND_KIT, out = [];
      if (!C || !K2) return out;
      for (var y = 0; y < C.gh; y++) {
        for (var x = 0; x < C.gw; x++) {
          var t = K2.terrain(id, x, y);
          if (!t || t === 'water') continue;
          if (K2.reach(id, x, y) > reachTo(id, x, y)) continue;
          if (monGround(id, x, y)) continue;           /* kept for the monument */
          out.push([x, y]);
        }
      }
      return out;
    }
    /* the centre of a cell in the board's own (unscaled) pixels, whichever way it faces */
    function cellPx(id, x, y) {
      var C = (W.IND_KIT_CITIES || {})[id], K2 = W.IND_KIT;
      var c = K2.turn(x, y, 1, 1, G.kitRot || 0, C.gw, C.gh), a = K2.anchor(c.x, c.y, 1, 1);
      return { x: a.x + ((G.kitRot || 0) % 2 ? C.gw : C.gh) * K2.W, y: a.y + KIT_HEAD * K2.RISE - K2.H };
    }
    /* what the HUD covers at each edge of the city, so "on screen" means "where a finger can go" */
    /* where the board begins inside the land that surrounds it: the land runs on past the board on
       every side (kit.js K.land), and the view may be panned out over it */
    function boardOff() {
      var b = D.querySelector('#sab-view .sab-kitboard');
      return b ? { x: b.offsetLeft, y: b.offsetTop } : { x: 0, y: 0 };
    }
    /* what the controls cover at each edge of the city, measured, so "on screen" means "where a
       finger can go" — the view itself starts under the band */
    function cityPad() {
      var v = kitView(), vr = v && v.getBoundingClientRect(), P5 = { t: 14, b: 20, l: 12, r: 12 };
      if (!vr) return P5;
      ['.sab-cbar', '.sab-npgoal', '.sab-holdbar', '.sab-drawer'].forEach(function (q) {
        var el = D.querySelector('#sab-cityhost ' + q), r = el && el.getBoundingClientRect();
        if (r && r.height) P5.b = Math.max(P5.b, vr.bottom - r.top + 8);
      });
      if (!gm) P5.r = 76;
      return P5;
    }
    /* A CITY OPENS ON ITS HEART, AT A ZOOM THAT SHOWS ITS WHOLE REACH (D.1 #4, C5). It used to
       open at 200% on the monument's cell — in Dholavira that is the reservoir — with 18 of 72
       buildable cells on screen and every nearby tap answering "too far out". Now the zoom is the
       largest step that fits every legal cell inside the part of the window the HUD leaves free,
       and the view is centred on them. */
    function kitFrame(id) {
      var v = kitView(), inr = D.getElementById('sab-kitinner');
      if (!v || !inr || !kitOn(id) || city !== id) return;
      W.IND_KIT.fit(D);
      var cells = legalCells(id); if (!cells.length) return;
      var K2 = W.IND_KIT, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      cells.forEach(function (c) {
        var p = cellPx(id, c[0], c[1]);
        x0 = Math.min(x0, p.x - K2.W); x1 = Math.max(x1, p.x + K2.W);
        y0 = Math.min(y0, p.y - K2.H * 2); y1 = Math.max(y1, p.y + K2.H);
      });
      var pad = cityPad();
      var vw = v.clientWidth - pad.l - pad.r, vh = v.clientHeight - pad.t - pad.b;
      if (vw < 50 || vh < 50) return;
      var k = parseFloat(inr.getAttribute('data-k')) || 1, base = k / (G.kitZ || 1);
      var need = Math.min(vw / (x1 - x0), vh / (y1 - y0)) / base, pick = ZOOMS[0];
      pick = Math.max(ZOOMS[0], Math.min(ZOOMS[ZOOMS.length - 1], need * (gm ? 1.28 : 1.1), 2));
      if (Math.abs(pick - (G.kitZ || 1)) > 1e-6) { G.kitZ = pick; paintCity(); W.IND_KIT.fit(D); }
      v = kitView(); inr = D.getElementById('sab-kitinner'); if (!v || !inr) return;
      k = parseFloat(inr.getAttribute('data-k')) || 1;
      var off = boardOff();
      v.scrollLeft = Math.max(0, off.x + (x0 + x1) / 2 * k - pad.l - vw / 2);
      v.scrollTop = Math.max(0, off.y + (y0 + y1) / 2 * k - pad.t - vh / 2);
      /* what a child can see and reach as the city opens, in the board's own units: the sites are
         offered inside it, clear of the controls */
      var vr = v.getBoundingClientRect(), bx = function (px, py) { return [(px - vr.left + v.scrollLeft - off.x) / k, (py - vr.top + v.scrollTop - off.y) / k]; };
      var a = bx(vr.left + 8, vr.top + 8), b = bx(vr.right - 8, vr.bottom - pad.b), hud = [], sig = [id, k.toFixed(3), G.kitRot || 0, vr.width, vr.height].join('|');
      ['.sab-kitbar', '.sab-cityrep', '.sab-alarm'].forEach(function (q) {
        var el = D.querySelector('#sab-cityhost ' + q), r = el && el.getBoundingClientRect();
        if (r && r.height) { var p = bx(r.left, r.top), p2 = bx(r.right, r.bottom); hud.push([p[0], p[1], p2[0], p2[1]]); }
      });
      if (!frame || frame.sig !== sig) { frame = { id: id, sig: sig, k: k, free: [a[0], a[1], b[0], b[1]], hud: hud }; paintCity(); }
    }
    var frame = null;
    function kitFrameSoon(id) {
      var go = function () { if (city === id) kitFrame(id); };
      if (W.requestAnimationFrame) W.requestAnimationFrame(function () { go(); setTimeout(go, 120); });
      else go();
    }
    /* THE MONUMENT STANDS ON DRY LAND NEAR THE HEART (D.2 d). Its pin was the painted plate's
       point mapped onto the grid, which in Dholavira is inside the reservoir. Now it is the
       nearest two-by-two of open land a short walk from the heart, and that ground is kept. */
    var monCache = {};
    function monCell(id) {
      if (monCache[id] !== undefined) return monCache[id];
      var C = (W.IND_KIT_CITIES || {})[id], K2 = W.IND_KIT;
      if (!C || !K2 || !C.centre) return (monCache[id] = null);
      var wild = {};
      (C.wild || []).forEach(function (b) {
        var d = K2.def(b.p), L = (d && d.d[0]) || 1, B = (d && d.d[1]) || 1;
        for (var a = 0; a < L; a++) for (var c = 0; c < B; c++) wild[(b.x + a) + ',' + (b.y + c)] = 1;
      });
      var best = null, bd = 1e9;
      for (var y = 0; y < C.gh - 1; y++) {
        for (var x = 0; x < C.gw - 1; x++) {
          var ok = true;
          for (var i = 0; i < 2 && ok; i++) for (var j = 0; j < 2 && ok; j++) {
            if (K2.terrain(id, x + i, y + j) !== 'land' || wild[(x + i) + ',' + (y + j)]) ok = false;
          }
          if (!ok) continue;
          var r = Math.abs(x - C.centre[0]) + Math.abs(y - C.centre[1]);
          var score = Math.abs(r - 3) * 10 + r;      /* a short walk from the heart, never on it */
          if (score < bd) { bd = score; best = [x, y]; }
        }
      }
      return (monCache[id] = best);
    }
    function monGround(id, x, y) {
      if (!kitOn(id)) return false;
      var m = monCell(id);
      return !!(m && x >= m[0] && x <= m[0] + 1 && y >= m[1] && y <= m[1] + 1);
    }
    /* the monument's pin, as a percentage of the board — the south corner of its 2x2 */
    function monPin(id) {
      var m = monCell(id), C = (W.IND_KIT_CITIES || {})[id], K2 = W.IND_KIT;
      if (!m || !C || !K2) return null;
      var c = K2.turn(m[0], m[1], 2, 2, G.kitRot || 0, C.gw, C.gh), a = K2.anchor(c.x, c.y, 2, 2);
      var box = K2.boardBox(C.gw, C.gh, KIT_HEAD), ox = ((G.kitRot || 0) % 2 ? C.gw : C.gh) * K2.W;
      return [(a.x + ox) / box.w * 100, (a.y + KIT_HEAD * K2.RISE) / box.h * 100];
    }
    /* THE REACH, OUTLINED (D.1 #4, E.2): a brass line round the land the city may build on, so
       how far it has grown is a thing you see, and growing visibly pushes it out */
    function reachOutline(id, w, h) {
      var C = (W.IND_KIT_CITIES || {})[id]; if (!C || !w) return '';
      var inR = function (x, y) {
        return x >= 0 && y >= 0 && x < C.gw && y < C.gh && W.IND_KIT.reach(id, x, y) <= reachTo(id, x, y);
      };
      var segs = '';
      for (var y = 0; y < C.gh; y++) {
        for (var x = 0; x < C.gw; x++) {
          if (!inR(x, y)) continue;
          var c0 = cellPx(id, x, y);
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
            if (inR(x + d[0], y + d[1])) return;
            /* the shared edge: halfway to the neighbour, half a cell along the other axis */
            var n = cellPx(id, x + d[0], y + d[1]), o = cellPx(id, x + d[1], y + d[0]);
            var mx = (c0.x + n.x) / 2, my = (c0.y + n.y) / 2, vx = (o.x - c0.x) / 2, vy = (o.y - c0.y) / 2;
            segs += 'M' + (mx - vx).toFixed(1) + ' ' + (my - vy).toFixed(1) + 'L' + (mx + vx).toFixed(1) + ' ' + (my + vy).toFixed(1);
          });
        }
      }
      return '<svg data-key="reach" class="sab-reachline' + (G.reachPulse === id ? ' grow' : '') + '" width="' + w + '" height="' + h + '"' +
        ' viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true"><path d="' + segs + '"/></svg>';
    }
    /* A COMPASS ON THE BOARD (D.1 #9): Grow asks north, east, south or west of a board that
       turns, so the board says which way north is, whichever way it faces */
    function compassHTML(id) {
      var C = (W.IND_KIT_CITIES || {})[id]; if (!C || !C.centre) return '';
      var p0 = cellPx(id, C.centre[0], C.centre[1]), p1 = cellPx(id, C.centre[0], C.centre[1] - 1);
      var ang = Math.atan2(p1.x - p0.x, -(p1.y - p0.y)) * 180 / Math.PI;
      var lab = function (t, deg) {
        var r = (ang + deg) * Math.PI / 180;
        return '<text x="' + (28 + Math.sin(r) * 19).toFixed(1) + '" y="' + (28 - Math.cos(r) * 19 + 4).toFixed(1) + '">' + t + '</text>';
      };
      return '<div class="sab-compass" role="img" aria-label="Compass: north is ' +
        (Math.abs(ang) < 45 ? 'up' : ang >= 45 && ang < 135 ? 'to the right' : ang <= -45 && ang > -135 ? 'to the left' : 'down') +
        ' on this board"><svg viewBox="0 0 56 56" width="56" height="56">' +
        '<circle cx="28" cy="28" r="26"/>' +
        '<g transform="rotate(' + ang.toFixed(1) + ' 28 28)"><path class="n" d="M28 9 L32 28 L24 28Z"/><path class="s" d="M28 47 L32 28 L24 28Z"/></g>' +
        lab('N', 0) + lab('E', 90) + lab('S', 180) + lab('W', 270) + '</svg></div>';
    }
    /* HOLDING A PIECE KEEPS ITS CONTROLS (D.1 #5, C6): picking a tile used to close the shelf
       and take Rotate and Put back with it. The bar stays while anything is held. */
    function holdBarHTML(id) {
      if (!hold || !kitOn(id)) return '';
      var def = W.IND_KIT.def(hold.p); if (!def) return '';
      var pv = hold.cell ? adjPreview(id, hold.p, hold.cell.x, hold.cell.y) : null, line = '';
      if (pv) {
        var bad = canPlace(id, BY_PART[hold.p], hold.cell.x, hold.cell.y);
        if (bad) line = '<span class="no">' + esc(bad) + '</span>';
        else {
          var y = {}; ['anna', 'kala', 'katha'].forEach(function (k) { y[k] = (pv.base[k] || 0) + (pv.bonus[k] || 0); });
          line = '<span class="ok">here: ' + esc(yieldStr(y) || 'nothing extra — try it beside something') + '</span>' +
            pv.why.map(function (w) { return '<span class="why">' + esc(w.why) + '</span>'; }).join('');
        }
      } else line = '<span>Tap a glowing cell to place it</span>';
      var gb = glowFor(id);
      if (gb && gb.best) {
        var by = {}; ['anna', 'kala', 'katha', 'watch'].forEach(function (k) { by[k] = ((gb.best.pv && gb.best.pv.base[k]) || 0) + ((gb.best.pv && gb.best.pv.bonus[k]) || 0); });
        line += '<span class="best">★ best spot: ' + esc(yieldStr(by) || 'beside the heart') + ' · ' + gb.cells.length + ' places</span>';
      } else if (gb) line += '<span class="no">nowhere it can go yet — grow the city, or put it back</span>';
      return '<div class="sab-holdbar" data-key="holdbar" role="status">' +
        '<img src="' + (W.IND_KIT.src(hold.p, hold.f || 0) || '') + '" alt="">' +
        '<div class="hb"><b>Holding: ' + esc(def.name) + '</b><div class="pv">' + line + '</div>' +
        (tightScreen() ? '' : '<div class="keys"><kbd>←↑→↓</kbd> move · <kbd>Enter</kbd> place · <kbd>R</kbd> rotate · <kbd>Esc</kbd> put back · drag to look around</div>') +
        '</div>' + (gb && gb.best ? '<button class="sab-hbtn best" data-sab-act="kitbest" aria-label="Place it on the best spot">★ Place it</button>' : '') +
        '<button class="sab-hbtn" data-sab-act="kitturnp" aria-label="Rotate the piece you are holding">⟲ Rotate</button>' +
        '<button class="sab-hbtn" data-sab-act="kitdrop" aria-label="Put the piece back on the shelf">✕ Put back</button></div>';
    }
    /* WHAT THE NEXT LEVEL BRINGS, shown locked with the level that opens it (D.1 #9) */
    function offeredNext(id) {
      var q = G.sites[id], x = byId[id];
      if (q.lv >= T.maxLevel) return [];
      return (BUILD.items || []).filter(function (it) {
        if (!(it.lv > q.lv)) return false;
        if (x.era < it.era[0] || x.era > it.era[1] || G.era < it.era[0]) return false;
        if (it.kind !== '*' && it.kind !== x.kind) return false;
        if (it.only && it.only.indexOf(id) < 0) return false;
        return true;
      });
    }
    /* THE GROWTH MOMENT (E.2): the reach ring pushes out, and the new pieces are named, with
       their pictures, on an "Unlocked" card — they were on the shelf, locked, all along */
    function unlockedCard(id, dirName) {
      var q = G.sites[id], fresh2 = offered(id).filter(function (it) { return it.lv === q.lv; });
      var was = (BUILD.reach && BUILD.reach[q.lv - 1]) || 5, now = reachOf(id);
      G.reachPulse = id;
      setTimeout(function () { if (G.reachPulse === id) { G.reachPulse = null; } }, 2600);
      showOverlay('<div class="mono">' + esc(nameOf(byId[id])) + ' · level ' + q.lv + '</div>' +
        '<h3>Unlocked</h3>' +
        '<p>The land it may build on reaches ' + now + ' steps from the heart now, not ' + was + (dirName ? ', and further still to the ' + esc(dirName) : '') + '.</p>' +
        (fresh2.length ? '<div class="sab-unlock">' + fresh2.slice(0, 8).map(function (it) {
          var d = W.IND_KIT.def(it.p);
          return '<span><img src="' + ((it.tile && W.IND_KIT.hasField(it.p) ? 'art/kit/_ground/' + it.p + '.jpg' : W.IND_KIT.src(it.p, 0)) || '') + '" alt="">' +
            '<b>' + esc(d ? d.name : it.p) + '</b><i>' + esc(yieldStr(it.give) || (it.pop ? '+' + it.pop + ' 👤' : '')) + '</i></span>';
        }).join('') + '</div>' : '<p class="tiny">Nothing new on the shelf at this level — but the city has more room.</p>') +
        '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Build with them</button></div>');
    }

    /* ==================================================================
       THE SECOND PASS (owner, 9 Oct 2026): "the city is limited… difficult to place
       buildings… the cities are too small… building has no payoff… I should be able to
       expand… there are not strong enough external threats… a goal to look forward to."
       ================================================================== */

    /* BIGGER CITIES. Reach was 7 · 10 · 14 over three levels; a level-1 city now has room for
       a real first quarter, and two more levels carry it to the edge of its land. */
    var REACH = { 1: 10, 2: 13, 3: 16, 4: 19, 5: 23 };
    /* PROSPERITY: what has been built fills the meter, and a full meter makes the next growth
       free — building is how a city earns its size, not only grain */
    var PROS = [0, 4, 8, 13, 19, 26];
    function prosperity(id) {
      var q = G.sites[id]; if (!q) return 0;
      return (q.kit || []).length + Object.keys(q.bld || {}).filter(function (b) { return q.bld[b]; }).length;
    }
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

    /* EVERY CELL THE HELD PIECE MAY STAND ON GLOWS, and the best one is named with what it
       would earn there. Computed once per piece and city state, not on every hover. */
    var glowCache = null;
    function glowFor(id) {
      if (!hold || !kitOn(id)) return null;
      var q = kitOf(id), it = BY_PART[hold.p]; if (!it) return null;
      var key = [id, hold.p, q.kit.length, q.lv, (q.grown || []).join(''), G.kitRot || 0, Math.floor(G.res.anna), Math.floor(G.res.kala)].join('|');
      if (glowCache && glowCache.key === key) return glowCache;
      var C = (W.IND_KIT_CITIES || {})[id], cells = [], best = null, bestV = -1e9;   /* a cell that earns nothing extra is still the best there is */
      for (var y = 0; y < C.gh; y++) {
        for (var x = 0; x < C.gw; x++) {
          if (canPlace(id, it, x, y)) continue;
          cells.push([x, y]);
          var pv = adjPreview(id, hold.p, x, y), v = 0;
          ['anna', 'kala', 'katha', 'watch'].forEach(function (k) { v += ((pv && pv.base[k]) || 0) + ((pv && pv.bonus[k]) || 0); });
          var d = W.IND_KIT.reach(id, x, y);
          var score = v * 100 - d;            /* the most it earns; then the nearest the heart */
          if (score > bestV) { bestV = score; best = { x: x, y: y, pv: pv, v: v }; }
        }
      }
      glowCache = { key: key, cells: cells, best: best };
      return glowCache;
    }
    function glowSVG(id, w, h) {
      var gl = glowFor(id); if (!gl || !gl.cells.length) return '';
      var poly = function (x, y) {
        var c = cellPx(id, x, y), a = cellPx(id, x + 1, y), b = cellPx(id, x, y + 1);
        var vx = { x: (a.x - c.x) / 2, y: (a.y - c.y) / 2 }, vy = { x: (b.x - c.x) / 2, y: (b.y - c.y) / 2 };
        return [[c.x - vx.x - vy.x, c.y - vx.y - vy.y], [c.x + vx.x - vy.x, c.y + vx.y - vy.y],
                [c.x + vx.x + vy.x, c.y + vx.y + vy.y], [c.x - vx.x + vy.x, c.y - vx.y + vy.y]]
          .map(function (pt) { return pt[0].toFixed(1) + ',' + pt[1].toFixed(1); }).join(' ');
      };
      var out = gl.cells.map(function (c) { return '<polygon class="sab-glowc" points="' + poly(c[0], c[1]) + '"/>'; }).join(''), top = '';
      if (gl.best) {
        var bc = cellPx(id, gl.best.x, gl.best.y);
        var y0 = {}; ['anna', 'kala', 'katha', 'watch'].forEach(function (k) { y0[k] = ((gl.best.pv && gl.best.pv.base[k]) || 0) + ((gl.best.pv && gl.best.pv.bonus[k]) || 0); });
        out += '<polygon class="sab-glowbest" points="' + poly(gl.best.x, gl.best.y) + '"/>';
        void bc; void y0; void top;
      }
      return '<svg data-key="glow" class="sab-glow" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' + out + '</svg>';
    }
    /* THE BEST SPOT'S NAME, as a pin over everything — a tall building never hides it, and a
       tap on it places the piece there */
    function bestPinHTML(id, w, h) {
      var gl = glowFor(id); if (!gl || !gl.best || !w) return '';
      var bc = cellPx(id, gl.best.x, gl.best.y), y0 = {};
      ['anna', 'kala', 'katha', 'watch'].forEach(function (k) { y0[k] = ((gl.best.pv && gl.best.pv.base[k]) || 0) + ((gl.best.pv && gl.best.pv.bonus[k]) || 0); });
      return '<button class="sab-bestpin" data-sab-act="kitbest" style="left:' + (bc.x / w * 100).toFixed(2) + '%;top:' + ((bc.y - 8) / h * 100).toFixed(2) + '%"' +
        ' aria-label="The best spot for it: ' + esc(yieldStr(y0) || 'a good place') + ' every year — place it here">★ ' + esc(yieldStr(y0) || 'best') + '</button>';
    }
    /* place the held piece on a cell, through the one tap path */
    function placeAt(cx, cy) { if (city && hold) putDown(cx, cy); }

    /* THE CITY FILLS IN AS IT GROWS: at each new level its people raise two homes of the age
       on open land at the new edge — the board is visibly busier, and the praja have homes */
    function townFillsIn(id) {
      var homes = offered(id).filter(function (it) { return it.g === 'home' && !it.tech; })
        .sort(function (a, b) { return (a.cost.anna || 0) + (a.cost.kala || 0) - (b.cost.anna || 0) - (b.cost.kala || 0); });
      if (!homes.length) return 0;
      var it = homes[0], C = (W.IND_KIT_CITIES || {})[id], K2 = W.IND_KIT, q = kitOf(id), put = 0;
      var d = K2.def(it.p), L = (d && d.d[0]) || 1, B = (d && d.d[1]) || 1;
      var cand = [];
      for (var y = 0; y < C.gh; y++) for (var x = 0; x < C.gw; x++) {
        var ok = true;
        for (var a = 0; a < L && ok; a++) for (var b = 0; b < B && ok; b++) {
          var t = K2.terrain(id, x + a, y + b);
          if (t !== 'land' || occupied(id, x + a, y + b) || monGround(id, x + a, y + b) ||
              K2.reach(id, x + a, y + b) > reachTo(id, x + a, y + b)) ok = false;
        }
        if (ok) cand.push([x, y, K2.reach(id, x, y)]);
      }
      /* near the new edge, and spread out rather than in a clump */
      cand.sort(function (u, v) { return v[2] - u[2]; });
      for (var i = 0; i < cand.length && put < 2; i++) {
        var c = cand[i];
        if (q.kit.some(function (o) { return Math.abs(o.x - c[0]) + Math.abs(o.y - c[1]) < 3; })) continue;
        q.kit.push({ p: it.p, x: c[0], y: c[1], f: (c[0] + c[1]) % 4 }); put++;
      }
      return put;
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
    function waterOf(id) {
      var q = G.sites[id], n = q.bld && q.bld.stepwell ? 1 : 0;
      (q.kit || []).forEach(function (b) { var it = BY_PART[b.p]; if (it && it.g === 'water') n++; });
      return n;
    }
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
          if (sysOn('grow') && q.lv > 1) { q.lv--; shrank.push(nameOf(x)); }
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
          '<p><b>Nothing is lost for good.</b> The goal is offered again: ' + (G.goal.due - G.t) + ' turns.</p>' +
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
      return '<span class="sab-gchip sab-gclock' + (left <= 10 ? ' near' : '') + '" title="' + esc(d.title) + '">⏳ ' + esc(d.title) + ' in <b>' + left + '</b> turns</span>' +
        goalLine(d);
    }
    /* a scroll that serves the goal: the next part of it, at a city that can do it */
    function goalQuest(here) {
      if (!G.goal || G.goal.met || G.camp) return null;
      var d = ageGoalDef(G.goal.era); if (!d) return null;
      var need = goalNeed(d), have = goalHave();
      if (need.water && have.water < need.water && kitOn(here.id) && sysOn('buildings') && !waterOf(here.id)) return { kind: 'water', target: null };
      if (need.grain && have.grain < need.grain) return { kind: 'store', target: null, n: need.grain };
      return null;
    }

    function kitBoard(id, pins) {
      var q = kitOf(id);
      var ghost = null;
      if (hold && hold.cell) {
        ghost = { p: hold.p, x: hold.cell.x, y: hold.cell.y, f: hold.f || 0,
                  ok: !canPlace(id, BY_PART[hold.p], hold.cell.x, hold.cell.y) };
      }
      var r = W.IND_KIT.city(id, {
        rot: G.kitRot || 0, scale: 1, headroom: KIT_HEAD, pad: 0,
        built: liveBuilt(id, q.kit), tiles: q.tiles, reach: reachOf(id), ghost: ghost,
        inReach: function (x, y) { return W.IND_KIT.reach(id, x, y) <= reachTo(id, x, y); }
      });
      /* PINNED TO THE BOARD, NOT TO THE FRAME.
         The monument, the treasure and the plot markers are placed at a
         PERCENTAGE OF THE BOARD — kitPt returns exactly that. They used to be
         hung on .sab-cam, which is the frame: the frame does not change when
         you zoom but the board does, so every zoom slid the monument across
         the city and it ended up standing in the water. They live inside
         .sab-kitboard now, which fit() sizes to the board exactly, so a
         percentage means what it says at every zoom. */
      return '<div class="sab-hero sab-kitboard"><div class="sab-kitinner" id="sab-kitinner"' +
        ' data-z="' + (G.kitZ || 1) + '" style="width:' + r.w + 'px;height:' + r.h +
        'px">' + r.html + reachOutline(id, r.w, r.h) + (hold ? glowSVG(id, r.w, r.h) : '') + kitCrowd(id) + liveBoard(id, r.w, r.h) + siteGhosts(id) + duskHTML(id) + '</div>' +
        '<div class="sab-kitpins">' + (pins || '') + (hold ? bestPinHTML(id, r.w, r.h) : sitePins(id, r.w, r.h)) + '</div></div>';
    }

    /* THE PRAJA STAND ON THE WORK THEY DO.
       The crew was four numbers on four chips: a child moved a person from the
       fields to the workshop and nothing on the board moved. Now every
       assigned worker is drawn AT one of the buildings that employs them —
       kisan out among the crops, karigar at the kiln, a dwarpal on his gate —
       so moving a person moves a person, and a workshop with nobody in it
       looks like a workshop with nobody in it.

       They are painted on, not played: aria-hidden, no pointer events, so
       tapping a worker opens the building underneath them, which is what a
       child means by tapping a worker. */
    function kitCrowd(id) {
      var K2 = W.IND_KIT, C = (W.IND_KIT_CITIES || {})[id];
      if (!K2 || !C) return '';
      var q2 = kitOf(id), jt = jobsOf(id), rot = G.kitRot || 0;
      var ox = (rot % 2 ? C.gw : C.gh) * K2.W, oy = KIT_HEAD * K2.RISE;
      /* every built thing, and every sown field, as a place somebody could be */
      var placed = q2.kit.map(function (b) {
        var d = K2.def(b.p);
        return { p: b.p, x: b.x, y: b.y, L: (d && d.d[0]) || 1, B: (d && d.d[1]) || 1 };
      });
      Object.keys(q2.tiles || {}).forEach(function (key) {
        var xy = key.split(',');
        placed.push({ p: q2.tiles[key], x: +xy[0], y: +xy[1], L: 1, B: 1 });
      });
      var out = '';
      (BUILD.jobs || []).forEach(function (r) {
        var n = jt[r.j] || 0, sp = spOf(r.j);
        if (!n || !sp) return;
        var spots = placed.filter(function (b) {
          return (r.at || []).some(function (a2) {
            return a2.slice(-1) === '-' ? b.p.indexOf(a2) === 0 : a2 === b.p;
          });
        });
        if (!spots.length) return;
        /* spread them over the places there are; more workers than benches
           means they double up, which is what a crowded workshop looks like */
        for (var i = 0; i < Math.min(n, 12); i++) {
          var b2 = spots[i % spots.length];
          /* A PIECE STANDS ON THE SOUTH VERTEX OF ITS OWN FOOTPRINT, bottom
             centre, which is what translate(-50%,-100%) means on .kit-p. A
             worker has to be hung the same way or they are not on the ground
             at all — a pixel offset put the first lot in mid-air over the
             wrong cell. Turn the real footprint, take its anchor, then lift
             half a tile so they stand in the middle of the front edge rather
             than balanced on its corner. */
          var c2 = K2.turn(b2.x, b2.y, b2.L, b2.B, rot, C.gw, C.gh);
          var a2 = K2.anchor(c2.x, c2.y, c2.L, c2.B);
          /* two on one spot must not be one on top of the other */
          var jig = Math.floor(i / spots.length);
          var px = a2.x + ox + (jig ? (jig % 2 ? 13 : -13) : 0);
          var py = a2.y + oy - K2.H + (jig ? -5 * Math.ceil(jig / 2) : 0);
          out += '<img class="sab-kworker" data-key="k' + r.j + i + '" src="' + sp + '" alt=""' +
            ' data-at="' + b2.p + '" data-cell="' + b2.x + ',' + b2.y + '"' +
            ' style="left:' + px.toFixed(1) + 'px;top:' + py.toFixed(1) + 'px">';
        }
      });
      out += streetLife(id);
      return out ? '<div class="sab-kcrowd" data-key="crowd" aria-hidden="true">' + out + '</div>' : '';
    }

    /* THE STREETS ARE WALKED. People, a cow, a cart pace the straight runs of the city's own roads,
       there and back, facing the way they go (the kit draws every figure from four sides) — more of
       them as the city fills. Placed by arithmetic on the road's own cells, so a repaint finds the
       same people where it left them; under calm or reduced motion they stand where they are. */
    var STREET = [['fg-kisan', 46], ['an-cow', 42], ['fg-yatri', 46], ['fg-vendor', 46], ['vh-cart-bullock', 60], ['fg-kisan', 46],
      ['an-goat', 28], ['fg-yatri', 46], ['fg-boatman', 46], ['an-ox', 44], ['fg-vendor', 46], ['an-dog', 24], ['fg-kisan', 46], ['fg-yatri', 46], ['vh-cart-bullock', 60], ['an-buffalo', 42]];
    var segCache = {};
    function streetSegs(id) {
      var q = G.sites[id], C = (W.IND_KIT_CITIES || {})[id], K2 = W.IND_KIT;
      var key = [id, q.lv, (q.grown || []).join('')].join('|');
      if (segCache.key === key) return segCache.segs;
      var segs = [], near = function (p) { var x = Math.round(p[0]), y = Math.round(p[1]); return K2.reach(id, x, y) <= reachTo(id, x, y) + 3; };
      /* a slanting street is a staircase of cells: walk the middles of its steps, and a run is
         straight for as long as every step stays within a third of a cell of the line */
      K2.roadLines(C, function (x, y) { return [x, y]; }).lines.forEach(function (l) {
        var m = l.slice(1).map(function (p, n) { return [(p[0] + l[n][0]) / 2, (p[1] + l[n][1]) / 2]; }), i = 0;
        var flat = function (a, b) {
          var A = m[a], B = m[b], dx = B[0] - A[0], dy = B[1] - A[1], n = Math.hypot(dx, dy) || 1;
          for (var q = a + 1; q < b; q++) if (Math.abs((m[q][0] - A[0]) * dy - (m[q][1] - A[1]) * dx) / n > .36) return false;
          return true;
        };
        while (i < m.length - 1) {
          var j = i + 1;
          while (j < m.length - 1 && j - i < 9 && flat(i, j + 1)) j++;
          if (j - i >= 2 && near(m[i]) && near(m[j])) segs.push([m[i], m[j]]);
          i = j;
        }
      });
      segs.sort(function (u, v) { return Math.hypot(v[1][0] - v[0][0], v[1][1] - v[0][1]) - Math.hypot(u[1][0] - u[0][0], u[1][1] - u[0][1]); });
      segCache = { key: key, segs: segs };
      return segs;
    }
    function streetLife(id) {
      var K2 = W.IND_KIT, C = (W.IND_KIT_CITIES || {})[id], q = G.sites[id], rot = G.kitRot || 0, segs = streetSegs(id), out = '';
      if (q.zzz || !segs.length) return '';
      var many = Math.min(gm ? 11 : 16, Math.max(3, Math.round(popOf(id) * .9)));
      for (var w = 0; w < many; w++) {
        var sg = segs[w % segs.length], who = STREET[w % STREET.length];
        if (!K2.have(who[0]) || w >= segs.length * 3) continue;
        var back = Math.floor(w / segs.length) % 2, from = back ? sg[1] : sg[0], to = back ? sg[0] : sg[1];
        var A = cellPx(id, from[0], from[1]), B2 = cellPx(id, to[0], to[1]), dx = B2.x - A.x, dy = B2.y - A.y;
        var len = Math.hypot(dx, dy), t = Math.round(len / (who[0].slice(0, 2) === 'vh' ? 15 : 19) * 2 + 3), side = (w % 2 ? 7 : -7);
        var face = function (x, y) { return x > 0 ? (y > -3 ? 0 : 1) : (y > -3 ? 3 : 2); };
        var c = K2.turn((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 1, 1, rot, C.gw, C.gh);
        out += '<div class="sab-walk" data-key="w' + w + '" style="left:' + (A.x + side).toFixed(1) + 'px;top:' + (A.y + 5).toFixed(1) + 'px;z-index:' + (1000 + Math.round(K2.depth(c, 0) * 4) + 1) +
          ';--dx:' + dx.toFixed(1) + 'px;--dy:' + dy.toFixed(1) + 'px;--t:' + t + 's;--h:' + who[1] + 'px;animation-delay:-' + ((w * 5.3) % t).toFixed(1) + 's">' +
          '<img class="a" src="' + K2.src(who[0], face(dx, dy)) + '" alt=""><img class="b" src="' + K2.src(who[0], face(-dx, -dy)) + '" alt=""></div>';
      }
      return out;
    }
    /* THE EVENING: one flat veil over the whole of the land, and every home's lamp above it */
    function duskHTML(id) {
      var K2 = W.IND_KIT, C = (W.IND_KIT_CITIES || {})[id], rot = G.kitRot || 0, out = '';
      if (G.sites[id].zzz) return '<div class="sab-dusk" data-key="veil"></div>';
      kitOf(id).kit.forEach(function (b) {
        if (!/^(hs|bd|wa)-/.test(b.p)) return;
        var d = K2.def(b.p), L = (d && d.d[0]) || 1, B = (d && d.d[1]) || 1, c = K2.turn(b.x, b.y, L, B, rot, C.gw, C.gh), a = K2.anchor(c.x, c.y, c.L, c.B);
        out += '<i class="sab-lampg" data-key="l' + b.x + ',' + b.y + '" style="left:' + (a.x + (rot % 2 ? C.gw : C.gh) * K2.W).toFixed(1) + 'px;top:' + (a.y + KIT_HEAD * K2.RISE - 4).toFixed(1) + 'px"></i>';
      });
      return '<div class="sab-dusk" data-key="veil"></div>' + out;
    }

    /* ==================================================================
       WHAT CAN STAND HERE NOW, SHOWN ON THE CITY ITSELF. Up to three or four things the stores
       can pay for today, each standing faintly on the best ground for it with its price on a pill:
       tap one and its panel says what it costs and gives, with one button. What the age's goal
       asks for comes first, then a home, a workshop, a field. The shelf still has everything.
       ================================================================== */
    var siteCache = {};
    function sitesFor(id) {
      if (!kitOn(id) || !sysOn('buildings') || hold || G.sites[id].zzz || !frame || frame.id !== id) return [];
      var q = kitOf(id), key = [id, q.kit.length, q.lv, (q.grown || []).join(''), G.t, Math.floor(G.res.anna), Math.floor(G.res.kala), Math.floor(G.res.katha), gm, frame.sig].join('|');
      if (siteCache.key === key) return siteCache.list;
      var need = {}, gd = G.goal && !G.goal.met && !G.camp ? ageGoalDef(G.goal.era) : null;
      if (gd) { var nd = goalNeed(gd), hv = goalHave(); if (nd.water && hv.water < nd.water && !waterOf(id)) need.water = 1; if (nd.guard && hv.guard < nd.guard) need.guard = 1; }
      var list = offered(id).filter(function (it) { return W.IND_KIT.have(it.p) && !techLock(it) && canPay(costOf(it.cost, 'building')) && !(it.only && !it.many && builtCount(id, it.p)); });
      var had = {}; q.kit.forEach(function (b) { var g = groupOf(b); had[g] = (had[g] || 0) + 1; });
      var order = ['water', 'guard', 'home', 'work', 'field', 'learn', 'great'].sort(function (a, b) {
        return (need[b] || 0) - (need[a] || 0) || (had[a] || 0) - (had[b] || 0);
      });
      /* every pill keeps clear of the others, of the controls and of the scaffold, at the size the
         city opens at — so each can be read and each can be pressed */
      var out = [], taken = frame.hud.slice(), max = gm ? 3 : 4, mp = !G.sites[id].mon && monPin(id), bb = W.IND_KIT.boardBox((W.IND_KIT_CITIES[id]).gw, (W.IND_KIT_CITIES[id]).gh, KIT_HEAD);
      if (mp) {
        var mx = mp[0] * bb.w / 100, my = mp[1] * bb.h / 100, mw = Math.max(bb.h * .09, (gm ? 74 : 128) / frame.k);
        taken.push([mx - mw, my - bb.h * .168, mx + mw, my + bb.h * .032 + (gm ? 58 : 50) / frame.k]);
      }
      order.some(function (g) {
        var inG = list.filter(function (it) { return it.g === g && (need[g] || it.bld || it.pop || Object.keys(it.give || {}).length); });
        if (!inG.length) return false;
        /* the one of its kind the city has least of, and then the one that gives most */
        var worth = function (it) { var v = 0; Object.keys(it.give || {}).forEach(function (k) { v += it.give[k]; }); return v + (it.pop || 0) + (it.watch || 0); };
        inG.sort(function (a, b) { return builtCount(id, a.p) - builtCount(id, b.p) || worth(b) - worth(a); });
        var it = inG[0], d = W.IND_KIT.def(it.p), L = (d && d.d[0]) || 1, B = (d && d.d[1]) || 1;
        var hw = (gm ? 30 : 40 + 13 * costOfText(it).length) / frame.k, hh = 30 / frame.k;
        var at = bestCell(id, it.p, function (x, y) {
          var p = cellPx(id, x, y), px = p.x, py = p.y + (L + B - 2) * W.IND_KIT.H / 2, f = frame.free;
          if (px - hw < f[0] || px + hw > f[2] || py - hh < f[1] || py + hh > f[3]) return true;
          return taken.some(function (t) { return px + hw > t[0] && px - hw < t[2] && py + hh > t[1] && py - hh < t[3]; });
        });
        if (!at) return false;
        var pc = cellPx(id, at.x, at.y), pcy = pc.y + (L + B - 2) * W.IND_KIT.H / 2;
        taken.push([pc.x - hw, pcy - hh, pc.x + hw, pcy + hh]);
        out.push({ p: it.p, x: at.x, y: at.y, L: L, B: B, want: !!need[g] });
        return out.length >= max;
      });
      siteCache = { key: key, list: out };
      return out;
    }
    /* the ground where this piece earns most, nearest the heart — the same sum the glow shows */
    function costOfText(it) { return costStr(costOf(it.cost, 'building')).replace(/[^0-9+]/g, ''); }
    function bestCell(id, part, clash) {
      var C = (W.IND_KIT_CITIES || {})[id], it = BY_PART[part], best = null, bv = -1e9;
      for (var y = 0; y < C.gh; y++) for (var x = 0; x < C.gw; x++) {
        if (clash && clash(x, y)) continue;
        if (canPlace(id, it, x, y)) continue;
        var pv = adjPreview(id, part, x, y), v = 0;
        ['anna', 'kala', 'katha', 'watch'].forEach(function (k) { v += ((pv && pv.base[k]) || 0) + ((pv && pv.bonus[k]) || 0); });
        v = v * 100 - W.IND_KIT.reach(id, x, y);
        if (v > bv) { bv = v; best = { x: x, y: y }; }
      }
      return best;
    }
    function siteGhosts(id) {
      var K2 = W.IND_KIT, C = (W.IND_KIT_CITIES || {})[id], rot = G.kitRot || 0;
      return sitesFor(id).map(function (t) {
        var src = K2.src(t.p, 0), d = K2.def(t.p); if (!src || !d) return '';
        var c = K2.turn(t.x, t.y, t.L, t.B, rot, C.gw, C.gh), a = K2.anchor(c.x, c.y, c.L, c.B), Hu = d.d[2] || 0;
        return '<img class="sab-siteghost" data-key="sg' + t.p + t.x + ',' + t.y + '" alt="" src="' + (BY_PART[t.p].tile && K2.hasField(t.p) ? K2.src(t.p, 0) : src) + '" style="left:' + (a.x + (rot % 2 ? C.gw : C.gh) * K2.W + K2.artNudge(c.L, c.B)).toFixed(1) +
          'px;top:' + (a.y + KIT_HEAD * K2.RISE).toFixed(1) + 'px;width:' + (K2.box(c.L, c.B, Hu).w * K2.fill(t.p)).toFixed(1) + 'px;z-index:' + (1000 + Math.round(K2.depth(c, Hu) * 4)) + '">';
      }).join('');
    }
    function sitePins(id, w, h) {
      var K2 = W.IND_KIT, C = (W.IND_KIT_CITIES || {})[id], rot = G.kitRot || 0;
      return sitesFor(id).map(function (t) {
        var c = K2.turn(t.x, t.y, t.L, t.B, rot, C.gw, C.gh), a = K2.anchor(c.x, c.y, c.L, c.B), nm = (K2.def(t.p) || {}).name;
        return '<button class="sab-sitebtn' + (t.want ? ' want' : '') + '" data-key="sb' + t.p + t.x + ',' + t.y + '" data-sab-act="site" data-p="' + t.p + '" data-x="' + t.x + '" data-y="' + t.y + '"' +
          ' style="left:' + ((a.x + (rot % 2 ? C.gw : C.gh) * K2.W) / w * 100).toFixed(2) + '%;top:' + ((a.y + KIT_HEAD * K2.RISE - (c.L + c.B) * K2.H / 2) / h * 100).toFixed(2) + '%"' +
          ' aria-label="Build here: ' + esc(nm) + ', ' + esc(words(costStr(costOf(BY_PART[t.p].cost, 'building')))) + '"><span class="pl"><img src="' + K2.src(t.p, 0) + '" alt="">' + ic('plus', 16) + '</span><span class="ct">' + esc(costStr(costOf(BY_PART[t.p].cost, 'building'))) + '</span></button>';
      }).join('');
    }
    /* A BUILDING'S OWN PANEL: its picture, what it costs, what it gives, one button */
    function buildPanel(id, part, x, y) {
      var it = BY_PART[part], d = it && W.IND_KIT.def(part); if (!d) return;
      var c = costOf(it.cost, 'building'), pv = adjPreview(id, part, x, y), g = {};
      ['anna', 'kala', 'katha', 'watch'].forEach(function (k) { g[k] = ((pv && pv.base[k]) || 0) + ((pv && pv.bonus[k]) || 0); });
      var gives = [yieldStr(g), it.pop ? '+' + it.pop + ' 👤' : ''].filter(Boolean).join(' ') || 'a stronger city';
      var crop = it.tile && W.IND_KIT.hasField(part), what = firstSay(it.what), why = ((pv && pv.why) || []).map(function (w) { return '<p>' + esc(yieldStr(w.pay)) + ' · ' + esc(w.why) + '</p>'; }).join('');
      showOverlay('<div class="sab-panelart' + (crop ? ' crop' : '') + '"><img src="' + (crop ? 'art/kit/_ground/' + part + '.jpg' : W.IND_KIT.src(part, 0)) + '" alt=""></div>' +
        '<h3>' + esc(d.name) + '</h3><p>' + esc(what[0]) + '</p>' +
        '<div class="sab-ledger"><div><span>Costs</span><b>' + esc(costStr(c)) + '</b></div><div class="gv"><span>Gives, every year</span><b>' + esc(gives) + '</b></div></div>' +
        '<div class="row"><button class="sab-btn go" data-sab-act="buildsite" data-p="' + part + '" data-x="' + x + '" data-y="' + y + '"' + (canPay(c) ? '' : ' disabled') + '>' + (canPay(c) ? 'Build it here' : esc(shortOf(c))) + '</button>' +
        '<button class="sab-btn" data-sab-act="sitemove" data-p="' + part + '">Somewhere else</button></div>' +
        (why || what[1] ? '<details class="sab-know"><summary>Know more</summary>' + (what[1] ? '<p>' + esc(what[1]) + '</p>' : '') + why + '</details>' : ''), 'panel');
    }

    function plotPanel(id, bid) {
      var bd = BLD[bid]; if (!bd) return;
      var c = costOf(bd.cost, 'building'), sh = canPay(c) ? '' : shortOf(c), src = spOf(bid), w = firstSay(bd.what);
      showOverlay((src ? '<div class="sab-panelart"><img src="' + src + '" alt=""></div>' : '') +
        '<h3>' + esc(bd.name) + '</h3><div class="sab-ledger"><div><span>Costs</span><b>' + esc(costStr(c)) + '</b></div><div class="gv"><span>What it does</span><b class="say">' + esc(w[0]) + '</b></div></div>' +
        '<div class="row"><button class="sab-btn go" data-sab-act="build" data-b="' + bid + '"' + (sh ? ' disabled' : '') + '>' + (sh ? esc(sh) : 'Build it here') + '</button>' +
        '<button class="sab-btn" data-sab-act="ovclose">Not now</button></div>' + (w[1] ? '<details class="sab-know"><summary>Know more</summary><p>' + esc(w[1]) + '</p></details>' : ''), 'panel');
    }

    /* THE SHOP IS A DRAWER, not a page. Forty-three rows down the page pushed
       the city off the screen, and you cannot place a thing you cannot see.
       So: a handle on the board, and when it is pulled, one shelf of icon
       tiles across the bottom — art, name, price, what it gives. The board
       stays visible above it, because the board is the point. */
    /* GROWING IS A CITY THING, AND EVERY CITY CAN DO IT.
       It used to sit on the realm map beside Route and Utsav, which are realm
       things; a level is the city's own reach and its own menu, so it is
       decided while looking at the city. Moving it, though, it was parked
       inside the build shelf — and the build shelf only exists on the kit
       board, for eight cities, behind ?kit=1. Everywhere else growing simply
       vanished. It lives on its own now, so the city view can always show it
       whatever is drawing the city. */
    function growBtn(id) {
      var q = kitOf(id), x = byId[id];
      if (!q || q.lv >= T.maxLevel || q.zzz || q.her || !sysOn('grow')) return '';
      var gc = growCostOf(id), free = prosFull(id), pr = prosperity(id), pn = prosNeed(id);
      /* THE PROSPERITY METER: what has been built fills it, and full, the next growth is free */
      var meter = '<span class="sab-pros" aria-hidden="true"><i style="width:' + Math.min(100, Math.round(pr / pn * 100)) + '%"></i></span>';
      return '<button class="sab-grow' + (canPay(gc) ? ' can' : '') + (free ? ' earned' : '') +
        '" data-sab-act="grow"' + (canPay(gc) ? '' : ' aria-disabled="true"') +
        ' aria-label="Grow ' + esc(nameOf(x)) + ' to level ' + (q.lv + 1) +
        ' — the land it may build on widens, and more is offered. Prosperity ' + Math.min(pr, pn) + ' of ' + pn +
        (free ? ' — the city has earned it: free' : '. Costs ' + esc(costStr(gc)) + ', or build until the meter is full') + '">' +
        '<span class="gl"><b>\u2b06 Grow<span class="lng"> to level ' + (q.lv + 1) + '</span></b>' + meter +
        '<small>' + (free ? 'It is free now' : canPay(gc) ? esc(costStr(gc)) : Math.min(pr, pn) + ' of ' + pn + '<span class="lng"> built</span> or ' + esc(costStr(gc))) + '</small></span></button>';
    }

    /* `part`: the handle that opens the shelf (it stands in the foot of the city), or the shelf */
    function kitDrawer(id, part) {
      /* WHAT THIS GAME HAS ON: no shelf before buildings; a chapter that has only opened the
         watch gets the People shelf with its own two jobs (ch 2: kisan and rakshak) */
      if (!sysOn('buildings') && !sysOn('jobs')) return '';
      var q = kitOf(id), x = byId[id], list = sysOn('buildings') ? offered(id) : [];
      var narrow = tightScreen();
      /* a city with nothing left on offer still has a level to gain, so the
         shelf standing empty must not take Grow down with it */
      if (!list.length) return '';
      var open = !!G.kitOpen;
      var byG = {};
      list.forEach(function (it) { (byG[it.g] = byG[it.g] || []).push(it); });
      /* PEOPLE ARE A SHELF IN THE SHOP. Arranging the crew used to live only
         on four chips pinned to the corners of the board, which is a fine
         place to SEE them and a poor place to discover them — nothing there
         says a workshop is what buys you a karigar. They get a tab, with the
         locked ones showing what to build. */
      var campJobs = (G.camp && campCh() && campCh().jobs) || null;
      var crew = (BUILD.jobs || []).filter(function (r) {
        var x2 = byId[id];
        if (campJobs && campJobs.indexOf(r.j) < 0) return false;
        return x2.era >= r.era[0] && x2.era <= r.era[1] && spOf(r.j);
      }).map(function (r) { return { job: r, g: 'people' }; });
      if (!list.length && crew.length) list = crew;     /* the People-only shelf */
      if (crew.length) byG.people = crew;
      var groups = (BUILD.groups || []).filter(function (g) { return byG[g[0]]; });
      if (!groups.length) return '';
      var tab = (G.kitTab && byG[G.kitTab]) ? G.kitTab : groups[0][0];
      var held = hold ? W.IND_KIT.def(hold.p) : null;

      var grow = growBtn(id);

      if (part === 'handle') return open ? '' : '<button class="sab-dhandle' + (open ? ' open' : '') +
        '" data-sab-act="kitopen" aria-expanded="' + open + '"' +
        ' aria-label="' + (open ? 'Close the build shelf' : 'Open the build shelf \u2014 ' +
          list.length + ' things this city may build') + '">' +
        (held ? '<img src="' + (W.IND_KIT.src(hold.p, 0) || '') + '" alt="">' : '<em>\u271a</em>') +
        '<b>' + (held ? esc(held.name) : 'Build') + '</b></button>';
      /* WHAT THIS PLOT IS WORTH, before the coin is spent.
         An adjacency rule that cannot be seen is a rule a child can only discover by
         accident, and most never will — so the moment a piece is held over a cell the
         board says what it would pay there and WHY, in the rule's own words. Every
         number comes from adjPreview(), which is the same arithmetic that pays out;
         a preview computed a second way would eventually disagree with the city and
         teach the wrong lesson with total confidence. */
      var pv = (held && hold.cell) ? adjPreview(id, hold.p, hold.cell.x, hold.cell.y) : null;
      var note = '';
      if (pv) {
        var bad = canPlace(id, BY_PART[hold.p], hold.cell.x, hold.cell.y);
        var sum = ['anna', 'kala', 'katha'].map(function (k) {
          var tot = (pv.base[k] || 0) + (pv.bonus[k] || 0);
          if (!tot) return '';
          return '<b>' + ICON[k] + ' +' + tot + '</b>' +
                 (pv.bonus[k] ? '<i>' + (pv.base[k] || 0) + ' + ' + pv.bonus[k] + ' for where it stands</i>' : '');
        }).filter(Boolean).join('');
        note = '<div class="sab-plotpv' + (bad ? ' no' : '') + '">' +
          (bad ? '<span class="sab-pvno">' + esc(bad) + '</span>'
               : (sum || '<span class="sab-pvno">Nothing extra here \u2014 try it beside something.</span>')) +
          (bad ? '' : pv.why.map(function (w) {
            return '<span class="sab-pvwhy">' + esc(w.why) + (w.n > 1 ? ' \u00d7' + w.n : '') + '</span>';
          }).join('')) + '</div>';
      }
      /* the lift button lives with the shelf, because moving a thing is the same
         decision as placing it, made a second time with more information */
      /* the plot's worth now rides the holding bar, by the finger (holdBarHTML); moving a
         building is a door on its own card — on the board it sat under Grow (D.1 #8) */
      note = '';
      if (!open) return '';

      var tabs = groups.map(function (g) {
        return '<button class="sab-dtab' + (g[0] === tab ? ' on' : '') +
          '" data-sab-act="kittab" data-g="' + g[0] + '"' +
          ' aria-label="' + esc(g[1]) + ' \u2014 ' + esc(g[2]) + '">' + esc(g[1]) +
          '<i>' + byG[g[0]].length + '</i></button>';
      }).join('');

      var jt = jobsOf(id), popNow = popOf(id), busy = 0;
      JOB_IDS.forEach(function (j2) { busy += jt[j2]; });

      /* NEXT LEVEL, SHOWN LOCKED (D.1 #9): Grow's reward can be seen coming */
      var nextTiles = tab === 'people' ? '' : offeredNext(id).filter(function (it) { return it.g === tab; }).map(function (it) {
        var dn = W.IND_KIT.def(it.p);
        return '<button class="sab-tile locked next" disabled aria-label="' + esc(dn ? dn.name : it.p) +
          ' — opens when the city grows to level ' + it.lv + '">' +
          '<span class="art' + (it.tile ? ' crop' : '') + '"><img src="' + ((it.tile && W.IND_KIT.hasField(it.p) ? 'art/kit/_ground/' + it.p + '.jpg'
            : W.IND_KIT.src(it.p, 0)) || '') + '" alt=""></span><b>' + esc(dn ? dn.name : it.p) + '</b>' +
          '<span class="c lock">🔒 level ' + it.lv + '</span></button>';
      }).join('');
      var tiles = byG[tab].map(function (it) {
        /* A PERSON IS NOT A PIECE. They cost no coin — the scarce thing is a
           free pair of hands — so their tile counts heads and carries the
           same two buttons the corner chips do, and says what to build when
           the city has nowhere to put them yet. */
        if (it.job) {
          var r = it.job, jd = DATA.jobs[r.j], open2 = jobOpen(id, r.j);
          var have = jt[r.j] || 0;
          var canAdd = open2 && (busy < popNow || (jt.kisan > 0 && r.j !== 'kisan'));
          return '<div class="sab-tile sab-ptile' + (open2 ? '' : ' locked') + '"' +
            ' role="group" aria-label="' + esc(jd.name) + '. ' + esc(jd.what) +
            (open2 ? '' : '. ' + esc(jobNeed(id, r.j))) + '">' +
            '<span class="art"><img src="' + spOf(r.j) + '" alt="">' +
            (have ? '<u>' + have + '</u>' : '') + '</span>' +
            '<b>' + esc(jd.name) + '</b>' +
            (open2
              ? '<span class="pmrow">' +
                  '<button class="pm" data-sab-act="job" data-j="' + r.j + '" data-d="-1"' +
                  (have ? '' : ' disabled') + ' aria-label="One fewer ' + esc(jd.name) + '">\u2212</button>' +
                  '<button class="pm" data-sab-act="job" data-j="' + r.j + '" data-d="1"' +
                  (canAdd ? '' : ' disabled') + ' aria-label="One more ' + esc(jd.name) + '">+</button>' +
                '</span>'
              : '<span class="c lock">' + esc(jobNeed(id, r.j)) + '</span>') +
            (r.j === 'kisan' || !jd.guard ? '' : '<span class="g">+' + jd.guard + '\ud83d\udee1\ufe0f</span>') +
            '</div>';
        }
        var def = W.IND_KIT.def(it.p), n = builtCount(id, it.p);
        var done = it.only && !it.many && n >= 1;
        var lock = techLock(it);
        var poor = !done && !lock && !canPay(costOf(it.cost, 'building'));
        var short = poor ? shortOf(costOf(it.cost, 'building')) : '';
        var give = ['anna', 'kala', 'katha'].filter(function (k) { return it.give && it.give[k]; })
          .map(function (k) { return '+' + it.give[k] + ICON[k]; }).join(' ');
        if (it.pop) give += (give ? ' ' : '') + '+' + it.pop + '\ud83d\udc64';
        return '<button class="sab-tile' + (hold && hold.p === it.p ? ' on' : '') +
          (poor ? ' poor' : '') + (lock ? ' locked' : '') +
          '" data-sab-act="kitpick" data-p="' + it.p + '"' +
          (done || lock ? ' disabled' : '') + (poor ? ' aria-disabled="true"' : '') +
          ' aria-label="' + esc(def ? def.name : it.p) + '. ' + esc(it.what) +
          ' Costs ' + esc(costStr(costOf(it.cost, 'building'))) +
          (done ? '. Already built.' : lock ? '. Locked until the city studies ' + esc(lock) + '.'
                : poor ? '. Not enough yet.' : '') + '">' +
          /* a crop's tile shows the crop: the piece art for a field is the flat
             ground tile, which tells a child nothing about what they are sowing */
          '<span class="art' + (it.tile ? ' crop' : '') + '"><img src="' +
          ((it.tile && W.IND_KIT.hasField(it.p) ? 'art/kit/_ground/' + it.p + '.jpg'
            : W.IND_KIT.src(it.p, 0)) || '') + '" alt="">' +
          (n ? '<u>' + n + '</u>' : '') + '</span>' +
          '<b>' + esc(def ? def.name : it.p) + '</b>' +
          (lock ? '<span class="c lock">\ud83d\udd12 ' + esc(lock) + '</span>'
                : '<span class="c' + (poor ? ' struck' : '') + '">' + esc(costStr(costOf(it.cost, 'building'))) + '</span>') +
          (short ? '<span class="c short">' + esc(short) + '</span>' : '') +
          (give && !lock ? '<span class="g">' + give + '</span>' : '') + '</button>';
      }).join('');

      return '<div class="sab-drawer" data-key="drawer" id="sab-sec-build" role="group" aria-label="Build">' +
          /* On a phone the tab row cannot carry the reach readout and Grow as
             well; squeezed onto one line the tabs shrank to two letters. There,
             Grow takes its own line and the readout goes, because the tabs are
             what the row is for. */
          '<div class="sab-dhead"><div class="sab-dtabs">' + tabs + '</div>' +
          (narrow ? '' : '<span class="sab-dhint" title="How far from the city\u2019s heart it may build">lv ' +
            q.lv + ' \u00b7 reach ' + reachOf(id) + '</span>' + grow) +
          '<button class="sab-dclose" data-sab-act="kitopen" aria-label="Close the build shelf">\u2715</button></div>' +
          (narrow && grow ? '<div class="sab-drow">' + grow + '</div>' : '') +
          '<div class="sab-dtiles">' + tiles + nextTiles + '</div>' +
        '</div>';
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
      return { t: 'The panchayat sits · ' + G.disp.left + (G.disp.left === 1 ? ' turn' : ' turns'),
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
            (cd > 0 ? 'The teacher rests (' + cd + (cd === 1 ? ' turn)' : ' turns)') : 'Ask me one (+' +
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
          '>Hold the utsav here (' + utsavCost().anna + ' 🌾 + ' + utsavCost().kala + ' 🛠️)</button>';
      } else if (qq2.kind === 'riddle') {
        h2 += '<p class="sab-riddleq"><b>' + esc(askList(s2)[0].q) + '</b></p>' +
          (riddleMiss ? missCard(riddleMiss, 'qriddleaage') : riddleOptions(s2).map(function (o, oi) {
            return '<button class="sab-btn sab-ropt" ' +
              'data-sab-act="qriddle" data-o="' + esc(o) + '" aria-keyshortcuts="' + (oi + 1) + '">' + esc(o) + '</button>';
          }).join(''));
      } else if (qq2.kind === 'water') {
        h2 += '<button class="sab-btn go" data-sab-act="kitwater">Open the Water shelf</button>' +
          '<p class="tiny sab-note">A well or a tank anywhere in this city closes the scroll (+' + T.reward.water + ' 📜).</p>';
      } else if (qq2.kind === 'store') {
        h2 += '<p class="tiny sab-note">' + Math.floor(G.res.anna) + ' of ' + qq2.n + ' 🌾 so far — farms and kisan fill it; the scroll closes itself (+' + T.reward.store + ' 📜).</p>';
      } else {
        h2 += '<p class="tiny sab-note">This one is done out on the map — the scroll will close itself.</p>';
      }
      return { t: esc(FOLK[s2.kind]) + ' asks', h: h2 };
    }
    /* The city's own turn strip: what you have, and the year. Deliberately the same
       markup and the same handler as the bar's - a second Agla Saal that behaved even
       slightly differently from the first would be a worse bug than not having one. */
    function cityTurnBar() {
      var waiting = decisionList().length;
      return '<div class="sab-cityturn"><button class="sab-act txt go" data-sab-act="turn"' + (G.won || overlay ? ' disabled' : '') +
        ' aria-label="Agla Saal — spend a year, without leaving this city' + (waiting ? '. ' + waiting + ' waiting for you first' : '') + '">' +
        '<span class="lbl">Agla Saal</span><em>' + turnWill() + '</em></button></div>';
    }
    /* the band over a city: the way out, whose city this is, what wants you, what you have */
    function cityBand(id) {
      var s = byId[id], q = G.sites[id], snd = !(W.IND_SFX_MUTED && W.IND_SFX_MUTED()), si = W.IND_STAGE && W.IND_STAGE.icon, net = netOf();
      return '<div class="sab-ctop"><button class="sab-leave" data-sab-act="leave" aria-label="Leave ' + esc(nameOf(s)) + ' and go back to the map">' + ic('back', 24) + '<span>the map</span></button>' +
        '<div class="sab-nameplate"><b>' + esc(nameOf(s)) + (G.capital === id ? ' \u2605' : '') + '</b><span>Level ' + q.lv + ' \u00b7 ' + popOf(id) + ' people</span></div>' +
        cityBell(id) + '<span class="gap"></span>' +
        '<div class="sab-res sab-cityres">' + ['anna', 'kala', 'katha'].map(function (k) {
          var d = aYear(net[k]);
          return '<button class="sab-chip" data-key="c' + k + '" data-sab-act="resmean" data-k="' + k + '" aria-label="' + RES_NAME[k] + ': ' + Math.floor(G.res[k]) + '. What it is for">' + ICON[k] + Math.floor(G.res[k]) +
            '<small' + (d < 0 ? ' class="neg"' : '') + '>' + (d >= 0 ? '+' : '') + d + '</small></button>';
        }).join('') + '</div>' +
        '<button class="sab-ib gx-snd" data-key="snd" data-bz-act="sound" aria-label="' + (snd ? 'Turn sound off' : 'Turn sound on') + '">' + (si ? si[snd ? 'on' : 'off'] : ic(snd ? 'sound' : 'mute', 22)) + '</button></div>';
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
            ? '<p class="tiny sab-note">The monument stands — +2 📜 every turn, and the mist can never touch this town.</p>'
            : !monAllowed(id)
              ? '<p class="tiny sab-note">A place to wake and to tell — in this story it is never a monument to build.</p>'
            : q2.lv >= 3
              ? '<p>The city is big enough. Raise it on the scaffolding out there, or here:</p>' +
                '<button class="sab-btn go" data-sab-act="mon"' + (canPay(mc) ? '' : ' disabled') +
                '>Build the monument<span class="ct">' + costStr(mc) + '</span></button>'
              : '<p class="tiny sab-note">A level-3 city may raise its monument. Grow first.</p>') };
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
          (q2.mon ? '' : '<p class="tiny sab-note">The city as it could be — raise the monument, ' +
            'the scaffolding comes down, and the colours come back.</p>') };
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
                   s: cd2 > 0 ? 'resting for ' + cd2 + (cd2 === 1 ? ' turn' : ' turns') : 'earn \ud83d\udcdc by answering',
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
    function kitCalls(id) {
      var list = callList(id);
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
          list.map(function (c) {
            return '<button class="sab-callrow' + (c.hot ? ' hot' : '') +
              '" data-sab-act="call" data-c="' + c.k + '">' +
              '<span class="ic">' + ic(c.i, 24) + '</span>' +
              '<span class="tx"><b>' + c.t + '</b><i>' + c.s + '</i></span>' +
              (c.hot ? '<em>\u25cf</em>' : '') + '<span class="go">\u203a</span></button>';
          }).join('') + '</div>' : '');
    }

    function dioOf(id) {
      var m = W.IND_SABHYATA_DIO || [];
      return m.indexOf(id) >= 0 ? 'art/sabhyata/dio/' + id + '.jpg' : null;
    }
    /* per-city anchor tuning against the plates: where the contract and the
       painting disagree (a monument that landed off-centre, a moor that wants
       the other bank), the override wins. Styles are inline CSS fragments. */
    /* ==================================================================
       THE PLATE ATLAS — data-plates.js traced off every painting.

       Before this, the praja were scattered at random percentages and strolled
       in straight lines across roofs, water and fields alike. Now every plate
       carries its own vector map: the roads are the only ground anyone walks,
       the greens breathe where the painter put greenery, and the monument
       rises on its painted spot. A plate with no atlas keeps the old free
       walk, so a new painting is never broken.
       ================================================================== */
    function plateOf(id) {
      var A = W.IND_PLATES || {};
      var a = A[id];
      return (a && a.roads && a.roads.length) ? a : null;
    }
    var SNAP = 2.4;      /* road points this close are the same junction */
    var graphCache = {};
    function roadGraph(id) {
      if (graphCache[id]) return graphCache[id];
      var a = plateOf(id); if (!a) return null;
      var nodes = [], adj = [];
      function nodeAt(x, y) {
        for (var i = 0; i < nodes.length; i++) {
          if (Math.abs(nodes[i][0] - x) < SNAP && Math.abs(nodes[i][1] - y) < SNAP) return i;
        }
        nodes.push([x, y]); adj.push([]); return nodes.length - 1;
      }
      a.roads.forEach(function (rd) {
        var prev = -1;
        rd.forEach(function (pt) {
          var i = nodeAt(pt[0], pt[1]);
          if (prev >= 0 && prev !== i) {
            var w = Math.hypot(nodes[i][0] - nodes[prev][0], nodes[i][1] - nodes[prev][1]);
            adj[prev].push({ to: i, w: w }); adj[i].push({ to: prev, w: w });
          }
          prev = i;
        });
      });
      return (graphCache[id] = { nodes: nodes, adj: adj });
    }
    function nearestNode(g, x, y) {
      var best = -1, bd = 1e9;
      for (var i = 0; i < g.nodes.length; i++) {
        var d = Math.hypot(g.nodes[i][0] - x, g.nodes[i][1] - y);
        if (d < bd) { bd = d; best = i; }
      }
      return { i: best, d: bd };
    }
    /* Dijkstra over the little road graph — a few dozen nodes, so it is
       instant and the walk always follows a street that exists */
    function roadPath(g, a, b) {
      if (a === b) return [a];
      var N = g.nodes.length, dist = [], prev = [], seen = [], i;
      for (i = 0; i < N; i++) { dist.push(1e9); prev.push(-1); seen.push(false); }
      dist[a] = 0;
      for (var k = 0; k < N; k++) {
        var u = -1, bd = 1e9;
        for (i = 0; i < N; i++) if (!seen[i] && dist[i] < bd) { bd = dist[i]; u = i; }
        if (u < 0 || u === b) break;
        seen[u] = true;
        for (i = 0; i < g.adj[u].length; i++) {
          var e = g.adj[u][i];
          if (dist[u] + e.w < dist[e.to]) { dist[e.to] = dist[u] + e.w; prev[e.to] = u; }
        }
      }
      if (dist[b] >= 1e9) return null;
      var out = [], c = b;
      while (c >= 0) { out.unshift(c); c = prev[c]; }
      return out;
    }
    /* one @keyframes per road, so a walker paces a real street in pure CSS —
       no per-frame JS, and a repaint never resets anybody mid-stride */
    function roadKeyframes(id) {
      var a = plateOf(id); if (!a) return '';
      return a.roads.map(function (rd, ri) {
        var L = 0, d = [0], i;
        for (i = 1; i < rd.length; i++) {
          L += Math.hypot(rd[i][0] - rd[i - 1][0], rd[i][1] - rd[i - 1][1]); d.push(L);
        }
        if (!L) return '';
        var fwd = rd.map(function (pt, i2) {
          return (d[i2] / L * 50).toFixed(2) + '%{left:' + pt[0] + '%;top:' + pt[1] + '%}';
        }).join('');
        var back = rd.slice().reverse().map(function (pt, i2) {
          var dd = L - d[rd.length - 1 - i2];
          return (50 + dd / L * 50).toFixed(2) + '%{left:' + pt[0] + '%;top:' + pt[1] + '%}';
        }).join('');
        return '@keyframes sabrd-' + id + '-' + ri + '{' + fwd + back + '}';
      }).join('');
    }
    /* the green places breathe: a soft leaf-coloured wash over the polygons
       the painter filled with garden, grove, field and orchard */
    function greenLayer(id) {
      var a = (W.IND_PLATES || {})[id];
      if (!a || !a.greens || !a.greens.length) return '';
      return '<svg class="sab-greens" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
        a.greens.map(function (poly, i) {
          return '<polygon points="' + poly.map(function (pt) { return pt[0] + ',' + pt[1]; }).join(' ') +
            '" style="animation-delay:-' + (i * 1.7).toFixed(1) + 's"/>';
        }).join('') + '</svg>';
    }
    var DIO_TUNE = {
      /* Ajanta's "monument" is the cave crescent in the upper half of its
         plate; the bamboo stands against the cliff, not in the gorge */
      ajanta: { scaf: 'bottom:34%;height:42%' }
    };
    /* respect the system's reduced-motion ask: the world stands calm and the
       game plays identically — every mover is presentation, never state */
    var REDUCED = !!(opts && opts.reduced) || !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
    /* which built buildings this sitting has already seen standing, so the
       rise animation greets a NEW building once and never replays on a loaded
       save or a routine repaint */
    var bldSeen = null;
    function bldSeenInit() {
      if (bldSeen) return;
      bldSeen = {};
      SITES.forEach(function (s2) {
        var q2 = G.sites[s2.id];
        if (q2 && q2.bld) {
          for (var b2 in q2.bld) { if (q2.bld[b2]) bldSeen[s2.id + ':' + b2] = 1; }
        }
      });
    }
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
             (kitOn(id) ? kitPop(id) : 0) - (q.away || 0) + (q.came || 0));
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
      note('anna', kA, j.kisan + ' kisan' + (spec === 'kisan' ? ' \u00d72, this city\u2019s own trade' : ''));
      note('kala', kB, j.karigar + ' karigar' + (spec === 'karigar' ? ' \u00d72, this city\u2019s own trade' : ''));
      note('katha', kC, j.kathakar + ' kathakar' + (spec === 'kathakar' ? ' \u00d72, this city\u2019s own trade' : ''));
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
      if (kitOn(x.id)) {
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
      if (q.bld.granary) { out.anna += 1; note('anna', 1, 'the granary'); }
      if (q.bld.workshop) { out.kala += 1; note('kala', 1, 'the workshop'); }
      if (q.bld.gurukul) { out.katha += 1; note('katha', 1, 'the gurukul'); }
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
      if (qq.kind === 'carry')  return 'We need ' + T.eventAsk + ' kala of good craft brought in along the roads.';
      if (qq.kind === 'utsav')  return 'The season has been long. Hold an utsav here, in ' + here.name + ' itself.';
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
        '</b> are quarrelling — enter either town and sit the panchayat (' + G.disp.left + (G.disp.left === 1 ? ' turn' : ' turns') + ' left).';
      var fading = SITES.filter(function (x) { return inEra(x) && G.sites[x.id].fade >= 0; })[0];
      if (fading) return 'The mist is over <b>' + esc(fading.name) + '</b> — route it, or hold an utsav.';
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
        return 'Earn katha to wake <b>' + esc(zz.name) + '</b> — quests and lean-season help pay best.';
      }
      var m3 = SITES.filter(function (x) { return inEra(x) && awake(x.id) && !isHer(x.id) && G.sites[x.id].lv >= 3 && !G.sites[x.id].mon; })[0];
      if (m3 && canPay(costOf(T.monCost[m3.era], 'monument')))
        return '<b>' + esc(m3.name) + '</b> could raise its monument — enter the city. Stone remembers.';
      var un = TECHS.filter(function (t) { return t.era <= G.era && !G.tech[t.id] && canPay(costOf(t.cost, 'tech')); })[0];
      if (un) return 'The age has learning to buy — open <b>Vidya</b> (' + esc(un.name) + ' is affordable).';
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
          '<div class="sab-era"><b id="sab-eraname"></b><span><i id="sab-eradate"></i><i class="tn"> · turn <i id="sab-turnno">1</i></i></span></div>' +
          '<div class="sab-ages" id="sab-ages" role="img"></div>' +
          '<div class="sab-res" id="sab-res" aria-live="off"></div>' +
          '<span class="sab-gap"></span>' +
          '<div class="sab-tabs" id="sab-tabs">' +
            '<button class="sab-tab" data-sab-act="tabtech" id="sab-tabtech" aria-pressed="false" aria-label="Vidya — what this age can learn">' + ic('book', 24) + '<span>Vidya</span></button>' +
          '</div>' +
          '<div class="sab-globals">' +
            '<button class="sab-ib gx-snd" data-bz-act="sound" aria-label="' + (snd ? 'Turn sound off' : 'Turn sound on') + '">' + (si ? si[snd ? 'on' : 'off'] : ic(snd ? 'sound' : 'mute', 22)) + '</button>' +
            '<button class="sab-ib" id="sab-menu" aria-expanded="false" aria-label="More">' + ic('menu', 24) + '</button>' +
          '</div>' +
          /* the rest, folded away: opened by the menu, closed by anything else */
          '<div class="sab-more" id="sab-more" hidden>' +
            '<button class="sab-act txt" id="sab-tech">' + ic('book', 22) + 'Vidya</button>' +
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
        patch(tb, '<span class="lbl">Agla Saal<em>' + turnWill() + '</em></span>');
        tb.setAttribute('aria-label', 'Agla Saal — the next year. It should bring ' + words(turnWill().replace(/<[^>]*>/g, '')).trim() + (waiting ? '. ' + waiting + ' waiting for you first' : ''));
        tb.disabled = !!(G.won || overlay);
        tb.title = turnMs() ? 'Take the next turn now' : 'The world waits — press to spend a year';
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
        var items = [];
        if (G.warn && byId[G.warn.id]) {
          var dw = defenceOf(G.warn.id);
          /* SHORT ENOUGH TO READ AT A GLANCE. A rail row that wraps and then truncates
             mid-sentence ("Something comes to… Dholavira — 6 turns,") is worse than no
             row at all: it costs the board its space and still does not say the thing. */
          items.push({ p: 0, k: 'warn', go: G.warn.id,
            t: '⚠ ' + nameOf(byId[G.warn.id]) + ' · ' +
               Math.max(0, G.warn.at - G.t) + ' turns · gate ' + dw.total });
        }
        if (G.disp) items.push({ p: 1, k: 'disp', go: G.disp.a,
          t: '⚡ ' + nameOf(byId[G.disp.a]) + ' & ' + nameOf(byId[G.disp.b]) + ' · panchayat' });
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
          return '<div class="sab-railrow p' + i3.p + '">' +
            '<button class="sab-railgo" data-sab-act="railgo" data-g="' + (i3.go || '') + '">' +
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
                    : (BLD[h4.id] ? BLD[h4.id].name : 'something');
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
          ', ' + (d >= 0 ? '+' : '') + d + ' a turn. What it is for">' + ICON[k] + now +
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

    /* ---- inside a built city: what each piece is doing ---- */
    /* WHERE EACH THING HAPPENS ON ITS OWN DRAWING, as fractions of the painting's box, read
       off the art in art/kit/<part>/0.png: the kiln's vent, the bead-maker's roof furnace,
       the workshop's oven, each pool of water, the bazaar's tallest pole. The box is sized
       by the browser from the same image, so a fraction lands on the feature itself. */
    var LIVE_SMOKE = { 'bd-kiln': [[0.5, 0.17]], 'bd-har-bead': [[0.63, 0.1]], 'bd-workshop': [[0.75, 0.42]],
                       'bd-forge': [[0.36, 0.2]] };
    var LIVE_WATER = { 'wa-har-well': [[0.42, 0.26], [0.55, 0.31]], 'wa-well': [[0.42, 0.62], [0.56, 0.66]],
                       'wa-well-pulley': [[0.46, 0.55]], 'wa-reservoir': [[0.49, 0.63], [0.52, 0.79]],
                       'wa-kund': [[0.43, 0.46], [0.56, 0.53]], 'wa-tank': [[0.66, 0.34], [0.5, 0.4]],
                       'wa-basin': [[0.45, 0.4], [0.6, 0.5], [0.4, 0.58]], 'bd-stepwell': [[0.44, 0.7], [0.54, 0.76]] };
    var LIVE_FLAG = { 'bd-bazaar': [0.64, 0.03] };
    var LIVE_STORE = { 'bd-granary': 1, 'bd-har-store': 1, 'bd-warehouse': 1 };
    var LIVE_SETTLE = 800;                              /* ms a new piece takes to settle */
    var liveSeen = null, liveSeenG = null, liveGrow = {};
    function pkey(b) { return b.p + '@' + b.x + ',' + b.y; }
    /* which pieces this sitting has already seen standing: a loaded save never settles again */
    function liveSeenInit() {
      if (liveSeen && liveSeenG === G) return;
      liveSeen = {}; liveSeenG = G; liveGrow = {};
      SITES.forEach(function (s2) {
        ((G.sites[s2.id] || {}).kit || []).forEach(function (b) { liveSeen[s2.id + ':' + pkey(b)] = 0; });
      });
    }
    /* a piece's moment starts when the board can be SEEN: homes a growth raises behind the
       "Unlocked" card settle when the card is put away, not underneath it */
    function liveAge(id, b) {
      var k = id + ':' + pkey(b);
      if (liveSeen[k] == null) {
        if (STILL) liveSeen[k] = 0;
        else if (overlay) return 0;
        else liveSeen[k] = Date.now();
      }
      return liveSeen[k] ? Date.now() - liveSeen[k] : 1e9;
    }
    /* JUST BUILT: the board is handed a copy of a new piece marked with how far into its
       settle it is, so a repaint mid-settle carries on rather than starting again */
    function liveBuilt(id, kit) {
      liveSeenInit();
      return kit.map(function (b) {
        var age = liveAge(id, b);
        return age < LIVE_SETTLE ? { p: b.p, x: b.x, y: b.y, f: b.f, anim: Math.round(age) } : b;
      });
    }
    /* who is at work where — the same spread kitCrowd stands them in, so smoke rises
       exactly where a karigar is drawn at the bench */
    function liveStaffed(id) {
      var q2 = kitOf(id), jt = jobsOf(id), on = {};
      (BUILD.jobs || []).forEach(function (r) {
        var n = jt[r.j] || 0; if (!n) return;
        var spots = q2.kit.filter(function (b) {
          return (r.at || []).some(function (a2) { return a2.slice(-1) === '-' ? b.p.indexOf(a2) === 0 : a2 === b.p; });
        });
        for (var i = 0; i < Math.min(n, 12) && i < spots.length; i++) on[pkey(spots[i])] = 1;
      });
      return on;
    }
    /* A BOX THE SIZE OF THE PIECE'S PAINTING, placed exactly where kit.js places the piece and
       one step above it in the painter's order. Its height comes from a hidden copy of the
       same image, so the browser — not a typed number — says how tall the drawing is. */
    function liveBox(id, b, inner) {
      var K2 = W.IND_KIT, C = (W.IND_KIT_CITIES || {})[id], rot = G.kitRot || 0;
      var d = K2.def(b.p); if (!d || !C) return '';
      var L = d.d[0] || 1, B = d.d[1] || 1, Hu = d.d[2] || 0;
      var c = K2.turn(b.x, b.y, L, B, rot, C.gw, C.gh), a = K2.anchor(c.x, c.y, c.L, c.B);
      var src = K2.src(d.id, K2.face(b.f, rot, 4)); if (!src) return '';
      var x = a.x + (rot % 2 ? C.gw : C.gh) * K2.W + K2.artNudge(c.L, c.B), y = a.y + KIT_HEAD * K2.RISE;
      var w = K2.box(c.L, c.B, Hu).w * K2.fill(d.id), zi = 1000 + Math.round(K2.depth(c, Hu) * 4) + 1;
      return '<div class="sab-lv" data-key="lv' + pkey(b) + '" style="left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;width:' + w.toFixed(1) +
        'px;z-index:' + zi + '"><img class="sz" src="' + src + '" alt="">' + inner + '</div>';
    }
    function livePt(f, extra) {
      return 'left:' + (f[0] * 100).toFixed(1) + '%;top:' + (f[1] * 100).toFixed(1) + '%' + (extra ? ';' + extra : '');
    }
    /* THE GROWTH MOMENT, ON THE GROUND: the land a growth has just reached lights once */
    function liveNewLand(id) {
      var q = G.sites[id], K2 = W.IND_KIT, C = (W.IND_KIT_CITIES || {})[id];
      var now = { lv: q.lv, grown: (q.grown || []).slice() }, was = liveGrow[id];
      if (!was) { liveGrow[id] = { lv: now.lv, grown: now.grown, at: 0, cells: [] }; return null; }
      if (now.lv > was.lv || now.grown.length > was.grown.length) {
        var cells = [], t0 = Date.now(), keep = was.pending || (was.at && t0 - was.at < 2600) ? was.cells : [];
        var rWas = function (x, y) {
          var dd = dirOfCell(id, x, y);
          return (REACH[was.lv] || (BUILD.reach && BUILD.reach[was.lv]) || 5) + (dd && was.grown.indexOf(dd) >= 0 ? DIR_BONUS : 0);
        };
        for (var y = 0; y < C.gh; y++) for (var x = 0; x < C.gw; x++) {
          var t = K2.terrain(id, x, y); if (!t || t === 'water') continue;
          var dr = K2.reach(id, x, y);
          if (dr <= reachTo(id, x, y) && dr > rWas(x, y)) cells.push([x, y]);
        }
        liveGrow[id] = { lv: now.lv, grown: now.grown, at: 0, pending: true, cells: keep.concat(cells) };
      }
      var g = liveGrow[id];
      /* the land lights when the board is in view again — after the "Unlocked" card; a card
         that opens over a light already lit puts it back to wait */
      if (overlay && g.at && Date.now() - g.at < 2600) { g.at = 0; g.pending = true; }
      if (g.pending && !overlay) { g.pending = false; g.at = Date.now(); }
      return g.at && Date.now() - g.at < 2600 && g.cells.length ? g : null;
    }
    /* A CITY THAT HAS GROWN SHOWS IT: past the reach line the outskirts fill in with homes
       nobody bought — four more at every level — on open land, never on a road, the water
       or anything standing. The same cells every repaint, so the ring never shuffles. */
    function liveOutskirts(id) {
      var q = G.sites[id], K2 = W.IND_KIT, C = (W.IND_KIT_CITIES || {})[id];
      var want = Math.min(18, ((q.lv || 1) - 1) * 4);
      if (want <= 0 || q.zzz || !C) return [];
      var block = {};
      (C.wild || []).concat(q.kit).forEach(function (b) {
        var d = K2.def(b.p), L = (d && d.d[0]) || 1, B = (d && d.d[1]) || 1;
        for (var a = -1; a <= L; a++) for (var c = -1; c <= B; c++) block[(b.x + a) + ',' + (b.y + c)] = 1;
      });
      var cand = [];
      for (var y = 0; y < C.gh; y++) for (var x = 0; x < C.gw; x++) {
        if (K2.terrain(id, x, y) !== 'land' || block[x + ',' + y]) continue;
        var over = K2.reach(id, x, y) - reachTo(id, x, y);
        if (over < 1 || over > 4) continue;
        cand.push([x, y, over * 240 + K2.jit(x, y) % 997]);   /* near the edge, but scattered */
      }
      cand.sort(function (u, v) { return u[2] - v[2]; });
      var out = [];
      for (var i = 0; i < cand.length && out.length < want; i++) {
        var cc = cand[i];
        if (out.some(function (o) { return Math.abs(o[0] - cc[0]) + Math.abs(o[1] - cc[1]) < 3; })) continue;
        out.push(cc);
      }
      return out;
    }
    /* the outskirts are drawn as the city's own homes — the cheapest two its age offers — a
       little smaller and quieter than the ones a child bought, in the board's painter's order */
    function liveOutskirtsHTML(id) {
      var K2 = W.IND_KIT, C = (W.IND_KIT_CITIES || {})[id], rot = G.kitRot || 0;
      var cells = liveOutskirts(id); if (!cells.length) return '';
      var homes = offered(id).filter(function (it) { return it.g === 'home' && !it.tech && !it.only && K2.have(it.p); })
        .sort(function (u, v) { return (u.cost.anna || 0) + (u.cost.kala || 0) - (v.cost.anna || 0) - (v.cost.kala || 0); }).slice(0, 2);
      if (!homes.length) return '';
      var ox = (rot % 2 ? C.gw : C.gh) * K2.W, oy = KIT_HEAD * K2.RISE, out = '';
      cells.forEach(function (c, n) {
        var part = homes[n % homes.length].p, d = K2.def(part); if (!d) return;
        var tc = K2.turn(c[0], c[1], 1, 1, rot, C.gw, C.gh), a = K2.anchor(tc.x, tc.y, 1, 1);
        var Hu = d.d[2] || 0, w = K2.box(1, 1, Hu).w * K2.fill(part) * 0.84;
        var zi = 1000 + Math.round(K2.depth({ x: tc.x, y: tc.y, L: 1, B: 1 }, Hu) * 4);
        var src = K2.src(part, K2.face(K2.jit(c[0], c[1]) % 4, rot, 4)); if (!src) return;
        var sh = K2.shadowFor(a.x + ox, a.y + oy, w);
        out += '<div class="kit-shadow sab-oshadow" data-key="os' + c[0] + ',' + c[1] + '" style="left:' + sh.x.toFixed(1) + 'px;top:' + sh.y.toFixed(1) + 'px;width:' + sh.w.toFixed(1) +
            'px;height:' + sh.h.toFixed(1) + 'px;z-index:' + (zi - 1) + '"></div>' +
          '<img class="kit-p sab-ohouse" data-key="oh' + c[0] + ',' + c[1] + '" data-live="outskirt" alt="" src="' + src + '" style="left:' + (a.x + ox).toFixed(1) + 'px;top:' + (a.y + oy).toFixed(1) +
            'px;width:' + w.toFixed(1) + 'px;z-index:' + zi + '">';
      });
      return out ? '<div class="sab-outskirts" data-key="outsk" aria-hidden="true">' + out + '</div>' : '';
    }
    /* THE LIVING LAYERS of a built board. UNDER the pieces, light on the ground: the
       monument's glow and the land a growth has just reached. AMONG them, in the painter's
       order: the outskirts, and one box per piece that is doing something — smoke where a
       karigar is at the bench, light on the water, a pennant over the bazaar, the granary's
       sacks as the stores fill, a lamp at each door after dark, and the dust of a piece
       that has just been set down. A sleeping city does none of it. */
    function liveBoard(id, w, h) {
      var K2 = W.IND_KIT, C = (W.IND_KIT_CITIES || {})[id];
      if (!K2 || !C || !w) return '';
      liveSeenInit();
      var q = kitOf(id), alive = !q.zzz, under = '', boxes = '', i;
      /* the monument's glow, on the ground round its plinth (E.2) */
      if (liveMonStands(byId[id])) {
        var mp = monPin(id);
        if (mp) {
          var gx = mp[0] / 100 * w, gy = mp[1] / 100 * h - K2.H * 2;
          under += '<radialGradient id="sabkglowg"><stop offset="0" stop-color="#ffd76a" stop-opacity=".5"/>' +
            '<stop offset=".62" stop-color="#ffc94e" stop-opacity=".34"/><stop offset="1" stop-color="#ffc94e" stop-opacity="0"/></radialGradient>' +
            '<ellipse class="sab-mglow" data-live="monglow" cx="' + gx.toFixed(1) + '" cy="' + gy.toFixed(1) + '" rx="' + (K2.W * 5) + '" ry="' + (K2.H * 5) + '" fill="url(#sabkglowg)"/>';
        }
      }
      var nl = liveNewLand(id);
      if (nl) {
        var ago = Date.now() - nl.at;
        nl.cells.forEach(function (c) {
          var p = cellPx(id, c[0], c[1]);
          under += '<polygon class="sab-newcell" data-live="newland" style="animation-delay:-' + ago + 'ms" points="' +
            [[p.x, p.y - K2.H], [p.x + K2.W, p.y], [p.x, p.y + K2.H], [p.x - K2.W, p.y]].map(function (v) { return v[0].toFixed(1) + ',' + v[1].toFixed(1); }).join(' ') + '"/>';
        });
      }
      var staffed = alive ? liveStaffed(id) : {};
      var sacksN = Math.round(Math.max(0, Math.min(1, (G.res.anna || 0) / Math.max(1, storeCap()))) * 4);
      for (i = 0; i < q.kit.length; i++) {
        var b = q.kit[i], at = ' data-at="' + pkey(b) + '"', d0 = (i % 5) * 0.9, fx = '';
        var age = liveAge(id, b);
        if (age < LIVE_SETTLE) fx += '<i class="sab-dust" data-live="new"' + at + ' style="' + livePt([0.5, 0.97], 'animation-delay:-' + Math.round(age) + 'ms') + '"></i>';
        if (alive) {
          if (LIVE_SMOKE[b.p] && staffed[pkey(b)]) {
            LIVE_SMOKE[b.p].forEach(function (f) {
              fx += '<i class="sab-lsmoke" data-live="smoke"' + at + ' style="' + livePt(f) + '">' + [0, 1, 2].map(function (j) {
                return '<b style="animation-delay:-' + (d0 + j * 1.7).toFixed(1) + 's"></b>'; }).join('') + '</i>';
            });
          }
          if (LIVE_WATER[b.p]) {
            fx += LIVE_WATER[b.p].map(function (f, j) {
              return '<i class="sab-glint" data-live="water"' + at + ' style="' + livePt(f, 'animation-delay:-' + (d0 + j * 1.3).toFixed(1) + 's') + '"></i>'; }).join('');
          }
          if (LIVE_FLAG[b.p]) fx += '<i class="sab-flag" data-live="flag"' + at + ' style="' + livePt(LIVE_FLAG[b.p]) + '"><b style="animation-delay:-' + d0.toFixed(1) + 's"></b></i>';
          if (LIVE_STORE[b.p] && sacksN) {
            var sk = '';
            for (var s2 = 0; s2 < sacksN; s2++) sk += '<b style="' + livePt([0.1 + s2 * 0.075, 0.9 + s2 * 0.022]) + '"></b>';
            fx += '<i class="sab-sacks" data-live="store"' + at + ' data-n="' + sacksN + '">' + sk + '</i>';
          }
          if (/^hs-/.test(b.p)) fx += '<i class="sab-dlamp" data-live="lamp"' + at + ' style="' + livePt([0.5, 0.96]) + '"></i>';
        }
        if (fx) boxes += liveBox(id, b, fx);
      }
      return (under ? '<svg class="sab-live under" data-key="lunder" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' + under + '</svg>' : '') +
        liveOutskirtsHTML(id) +
        (boxes ? '<div class="sab-live among" data-key="lamong" aria-hidden="true">' + boxes + '</div>' : '');
    }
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
                 (q.dry > 0 ? ' · AKAL — the rains hold off' : '') +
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
        if (sysOn('road')) b.push(tile('route', 'road', 'Route', costStr(costOf({ kala: T.routeCost }, 'route'))));
        if (sysOn('utsav')) b.push(tile('utsav', 'lamp', 'Utsav',
          G.utsav > 0 ? G.utsav + (G.utsav === 1 ? ' turn' : ' turns') : utsavCost().anna + ' \ud83c\udf3e + ' + utsavCost().kala + ' \ud83d\udee0\ufe0f',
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
      paintHud(); SITES.forEach(paintSite); paintRoutes(); paintVillages(); paintFog(); paintExplorers();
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
    var av = { x: 50, y: 84 };   /* the yatri's feet, in plate % */
    var walkTimer = null;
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

    function cityHTML(id) {
      var s = byId[id], q = G.sites[id];
      /* THE CITY IS THE WINDOW. One band over it (cityBand), the city under that as large as the
         screen allows, and three things at the foot: build, grow, the year. The same frame holds a
         built board and a painted plate, so no city is a different game. */
      var j = jobsOf(id), pop = popOf(id), spec = JOB_OF_KIND[s.kind];

      /* THE PAINTING IS A STAGE. The city's own praja walk across it — one
         figure per assigned worker, so moving a person onto a job visibly
         puts a person on the street — birds cross the sky, and until the
         monument is raised it stands in bamboo scaffolding over the dimmed
         scene. Presentation only (aria-hidden, pointer-events none): the
         same game, now watchable. Walk phases are clocked off real time so
         the 3s repaints never reset anyone mid-stride. */
      var KITC = kitOn(id), heroArt = dioOf(id) || artOf(id), atlas = plateOf(id), narrow = gm;
      var tune = (dioOf(id) && DIO_TUNE[id]) || {};
      var walkers = '', wi = 0, nowS = Date.now() / 1000;
      /* the kit board already stands its own praja on its own roads, drawn
         at the board's scale; pinning raster sprites over them would be two
         crowds in two sizes on one street */
      if (!q.zzz && !KITC) {
        /* THE PRAJA KEEP TO THE STREETS. Every walker is pinned to one of
           the plate's own traced roads and paces it end to end; the rest
           stand at spots that lie ON a road or in the plaza. Nobody crosses
           a roof, a field or the water any more. */
        var stops = [];
        if (atlas) {
          atlas.roads.forEach(function (rd) {
            for (var si = 0; si < rd.length; si += 2) stops.push(rd[si]);
          });
          if (atlas.plaza) { stops.push(atlas.plaza); stops.push(atlas.plaza); }
        }
        JOB_IDS.forEach(function (jid) {
          var spw = spOf(jid); if (!spw) return;
          for (var k = 0; k < Math.min(j[jid], 5) && wi < 12; k++) {
            wi++;
            var ht = 9 + (wi % 4) * 2;
            if (!REDUCED && wi % 3 === 0 && atlas) {
              var ri = wi % atlas.roads.length;
              var dur = 54 + ((wi * 11) % 34);
              walkers += '<img class="sab-walker onroad" src="' + spw + '" alt="" style="' +
                'animation-name:sabrd-' + id + '-' + ri + ',sabwbob;' +
                'animation-duration:' + dur + 's,1.4s;' +
                'animation-delay:-' + ((nowS + wi * 3.7) % dur).toFixed(2) + 's,0s;' +
                'height:' + ht + '%">';
            } else if (!REDUCED && wi % 3 === 0) {
              var dur2 = 48 + ((wi * 9) % 28);
              walkers += '<img class="sab-walker" src="' + spw + '" alt="" style="' +
                'animation-duration:' + dur2 + 's,1.4s;' +
                'animation-delay:-' + ((nowS + wi * 3.7) % dur2).toFixed(2) + 's,0s;' +
                'bottom:' + (1.5 + (wi % 5) * 2.2) + '%;height:' + ht + '%">';
            } else if (stops.length) {
              var sp2 = stops[(wi * 7) % stops.length];
              walkers += '<img class="sab-stand onroad" src="' + spw + '" alt="" style="' +
                'left:' + sp2[0] + '%;top:' + sp2[1] + '%;height:' + ht + '%;' +
                'animation-delay:-' + ((nowS + wi) % 5).toFixed(1) + 's">';
            } else {
              walkers += '<img class="sab-stand" src="' + spw + '" alt="" style="' +
                'left:' + (7 + ((wi * 17) % 80)) + '%;' +
                'bottom:' + (2 + (wi % 5) * 2.4) + '%;height:' + ht + '%;' +
                'animation-delay:-' + ((nowS + wi) % 5).toFixed(1) + 's">';
            }
          }
        });
      }
      var birds = REDUCED ? '' :
        '<svg class="sab-bird" viewBox="0 0 24 12" style="animation-duration:26s;animation-delay:-' +
          (nowS % 26).toFixed(1) + 's"><path d="M2 8 Q7 2 12 7 Q17 2 22 8" fill="none" stroke="#2e2e40" stroke-width="1.6" stroke-linecap="round"/></svg>' +
        '<svg class="sab-bird" viewBox="0 0 24 12" style="width:19px;animation-duration:34s;animation-delay:-' +
          ((nowS + 12) % 34).toFixed(1) + 's;opacity:.6"><path d="M2 8 Q7 2 12 7 Q17 2 22 8" fill="none" stroke="#2e2e40" stroke-width="1.6" stroke-linecap="round"/></svg>';
      /* THE SCAFFOLD IS THE BUTTON. At level 3 the bamboo itself is how you
         raise the monument — it glows when the coins reach, wears its cost,
         and one tap brings it down and the colours back. Below level 3 it
         stands quiet with the reason on it. */
      var scaf = '';
      if (!q.mon && spOf('scaffold') && sysOn('monuments') && monAllowed(id)) {
        var mc0 = costOf(T.monCost[s.era], 'monument');
        /* the atlas knows where the monument belongs on this painting; on the built board it
           stands on dry land a short walk from the heart (monCell, D.2 d) */
        var mpt = KITC ? (monPin(id) || (atlas ? kitPt(id, atlas.mon) : null)) : (atlas ? kitPt(id, atlas.mon) : null);
        var scafCSS = (tune.scaf && !KITC) ? tune.scaf
          : (mpt ? 'left:' + mpt[0].toFixed(2) + '%;top:' + mpt[1].toFixed(2) +
              '%;bottom:auto;transform:translate(-50%,' + (KITC ? '-84%' : '-62%') + ')' +
              (KITC ? ';height:20%' : '') : '');
        var scafStyle = scafCSS ? ' style="' + scafCSS + '"' : '';
        if (q.monB) {
          /* THE WORK IN HAND. The bamboo climbs in three visible stages and
             the bar under it fills — a monument is a season's labour now,
             and a raid at the wrong moment costs you a stage. */
          var stg = monStage(id);
          scaf = '<button class="sab-scafbtn building st' + stg + '"' +
            ' style="' + scafCSS + ';--pc:' + (monPct(id) * 100).toFixed(1) + '%"' +
            ' data-sab-act="cjump" data-t="sab-sec-works"' +
            ' aria-label="' + esc(s.works[2]) + ' — rising, stage ' + stg + ' of ' + T.monStages + '">' +
            '<img src="' + spOf('scaffold') + '" alt=""><em>raising \u00b7 stage ' + stg +
            ' of ' + T.monStages + '</em></button>';
        } else if (q.lv >= 3) {
          scaf = '<button class="sab-scafbtn' + (canPay(mc0) ? ' can' : '') + '"' + scafStyle + ' data-sab-act="mon"' +
            (canPay(mc0) ? '' : ' disabled') +
            ' aria-label="Begin the monument — ' + esc(s.works[2]) + ' (' + costStr(mc0) + ')">' +
            '<img src="' + spOf('scaffold') + '" alt=""><em>' +
            (canPay(mc0) ? 'Begin it! ' : '') + '<span class="ct">' + costStr(mc0) + '</span></em></button>';
        } else {
          scaf = '<button class="sab-scafbtn"' + scafStyle + ' data-sab-act="cjump" data-t="sab-sec-works"' +
            ' aria-label="' + esc(s.works[2]) + ' — a level-3 city may raise it">' +
            '<img src="' + spOf('scaffold') + '" alt=""><em>grows at level 3</em></button>';
        }
      } else if (q.mon && KITC) {
        /* MONUMENTS STICK (sabhyata-master D.2 a). In the drawn cities a finished monument was
           drawn as NOTHING: the scaffold went and empty water was left. It stands now, where the
           scaffold stood — the city's own painting in a stone niche on the kit's plinth, with its
           star and its name — and stays for the rest of the game. */
        var mpt2 = monPin(id) || (atlas ? kitPt(id, atlas.mon) : null);
        var monCSS = mpt2 ? 'left:' + mpt2[0].toFixed(2) + '%;top:' + mpt2[1].toFixed(2) +
          '%;bottom:auto;transform:translate(-50%,-84%)' : '';
        scaf = '<button class="sab-monstand" data-sab-act="cjump" data-t="sab-sec-works"' +
          (monCSS ? ' style="' + monCSS + '"' : '') +
          ' aria-label="' + esc(s.works[2]) + ' — the monument stands; this city never fades">' +
          (artOf(id) ? '<span class="niche" style="background-image:url(' + artOf(id) + ')"></span>' : '') +
          '<img class="plinth" src="art/kit/mn-plinth/0.png" alt="">' +
          '<em>\u2605 ' + esc(s.works[2]) + '</em></button>';
      }
      /* DUST ON THE HORIZON. When something is coming for this city the
         plate says so, names it, and counts the watch it has against the
         watch it needs — twenty seconds to put hands on the gate. */
      var alarm = '';
      if (G.warn && G.warn.id === id) {
        var wr = null; (DATA.raids || []).forEach(function (r3) { if (r3.id === G.warn.raid) wr = r3; });
        var dfn = defenceOf(id);
        var need = (wr ? wr.str : 5) + Math.floor(G.era / 3) + (keyCity(id) ? 2 : 0);
        alarm = '<div class="sab-alarm' + (dfn.total >= need ? ' ready' : '') + '" role="status">' +
          '<b>\u26a0 ' + esc(wr ? wr.warn : 'Something is coming') + '</b>' +
          '<span>' + Math.max(0, G.warn.at - G.t) + ' turns \u00b7 the gate holds ' + dfn.total +
          ' of ' + need + (dfn.help ? ' (' + dfn.help + ' marching in)' : '') + '</span></div>';
      }
      /* turn the view a quarter, and step the zoom: buttons and nothing else (the founder's rule).
         "TURN" read as "end the turn" (D.1 #6), so it says View and wears a camera. */
      var kitbar = KITC ? '<div class="sab-kitbar" data-key="kitbar">' + compassHTML(id) +
          '<button data-sab-act="kitturn" class="sab-viewbtn" aria-label="Turn the view a quarter — the camera, not the year">' + ic('turn', 24) + '<u>\u27f3 View</u></button>' +
          '<button data-sab-act="kitzoom" data-d="1" aria-label="Zoom in">' + ic('plus', 24) + '</button>' +
          '<button data-sab-act="kitzoom" data-d="-1" aria-label="Zoom out">' + ic('minus', 24) + '</button>' +
          '<span class="z">' + Math.round((G.kitZ || 1) * 100) + '%</span></div>' : '';
      var gp = goalParts(), ad = advise();
      /* MITHU COMES IN TOO: his one next step, and the tap that does it */
      var mithuBtn = '<button class="sab-npgoal" data-sab-act="advise" aria-label="Mithu: ' + esc(ad.why) + '"><img class="face" src="art/mithu.webp" alt="">' +
          '<span class="tx"><b>' + esc(ad.label) + '</b><i>🪔 ' + gp.lamps + (gp.katha ? ' · 📜 ' + gp.katha : '') + (gp.roads ? ' · 🛤 ' + gp.roads : '') +
          (G.goal && !G.goal.met && !G.camp ? ' · ⏳ ' + Math.max(0, G.goal.due - G.t) + ' turns' : '') + '</i></span>' + ic('next', 24) + '</button>';
      /* hearth smoke and a cart on the street — the town breathes */
      var breath = '';
      if (!REDUCED && !q.zzz) {
        breath = '<span class="sab-smoke" style="left:26%;top:34%;animation-delay:-' + (nowS % 6.5).toFixed(1) + 's"></span>' +
          '<span class="sab-smoke" style="left:57%;top:28%;animation-delay:-' + ((nowS + 2.3) % 6.5).toFixed(1) + 's"></span>' +
          '<span class="sab-smoke" style="left:74%;top:38%;animation-delay:-' + ((nowS + 4.1) % 6.5).toFixed(1) + 's"></span>' +
          (spOf('cart') ? (function () {
            /* THE CART KEEPS TO THE CART ROAD. It used to slide dead
               straight across the picture at a fixed height, over walls,
               water and rooftops alike; now it rolls the plate's widest
               traced street — which on every plate is the one the painter
               drew for carts. */
            if (atlas) {
              var wide = 0, ws = -1;
              atlas.roads.forEach(function (rd, ri2) {
                var xs = rd.map(function (pt) { return pt[0]; });
                var span = Math.max.apply(null, xs) - Math.min.apply(null, xs);
                if (span > ws) { ws = span; wide = ri2; }
              });
              return '<img class="sab-cross onroad" src="' + spOf('cart') + '" alt="" style="' +
                'animation-name:sabrd-' + id + '-' + wide + ';animation-duration:64s;' +
                'animation-delay:-' + ((nowS + 9) % 64).toFixed(1) + 's">';
            }
            return '<img class="sab-cross" src="' + spOf('cart') + '" alt="" style="animation-delay:-' +
              ((nowS + 9) % 38).toFixed(1) + 's">';
          })() : '');
      }
      /* THE BUILD PLOTS. The buildings were rows of text under the painting;
         now the painting is the build board — Civ's own move. An unbuilt
         plot is a ghost of the thing with its cost, a real button firing
         the same 'build' action as the rows below (which stay: they carry
         the full explanations). A built one stands on the scene for good,
         and rises once, the first time this sitting sees it. */
      bldSeenInit();
      /* THE BUILDINGS STAND WHERE THEY BELONG. A row of plots along the
         bottom edge put the granary on the street; the atlas now carries a
         site for each one, read off the painting — the granary in the
         middle of the largest field, the stepwell by the water, the bazaar
         on the longest street, the rampart at the town's outer edge, the
         fort inside the gate. Plates without an atlas keep the old row. */
      var plots = '', PLOT_X = [0.5, 14.4, 28.3, 42.2, 56.1, 70, 84], plotPts = [];
      var spots = (atlas && atlas.spots) || null;
      Object.keys(BLD).filter(function (b2) {
        if (BLD[b2].era > G.era) return false;
        /* With the shelf on the board, an unbuilt plot is a second shop
           that does not know the era rules: it was still offering era-0
           Dholavira a thatched granary. What is BUILT keeps its plot,
           because that plot is the door you tap to use it. */
        if (KITC && !q.bld[b2]) return false;
        return true;
      }).slice(0, 7).forEach(function (bid, pi) {
          var bd = BLD[bid], bsp = spOf(bid), left = PLOT_X[pi];
          var at = kitPt(id, spots && spots[bid]);
          var pos = at ? 'left:' + at[0] + '%;top:' + at[1] + '%;bottom:auto;transform:translate(-50%,-100%)'
                       : 'left:' + left + '%';
          plotPts.push(at ? [at[0], at[1]] : [left + 7.5, 98]);
          var art2 = bsp ? '<img' + (q.bld[bid] ? '' : ' class="ghost"') + ' src="' + bsp + '" alt="">'
                         : '<span style="font-size:26px">' + bd.icon + '</span>';
          if (q.bld[bid]) {
            var rise = !bldSeen[id + ':' + bid];
            bldSeen[id + ':' + bid] = 1;
            /* the built gurukul is a door, not a decoration: tap it to ask
               the teacher — the bell rings when a question is ready */
            if (bid === 'gurukul') {
              var ready = (G.quizAt[id] || -999) + quizCdNow() - G.t <= 0;
              plots += '<button class="sab-plot built teach' + (rise && !REDUCED ? ' rise' : '') +
                '" style="' + pos + '" data-sab-act="' + (ready ? 'quizstart' : 'cjump') + '"' +
                (ready ? '' : ' data-t="sab-sec-guru"') +
                ' aria-label="The gurukul — ' + (ready ? 'the teacher will take a question' : 'the teacher rests') + '">' +
                art2 + (ready && !REDUCED ? '<b class="pbell">🔔</b>' : '') +
                '<i>' + esc(bd.name) + '</i></button>';
            } else {
              plots += '<div class="sab-plot built' + (rise && !REDUCED ? ' rise' : '') +
                '" style="' + pos + '" title="' + esc(bd.what) + '">' + art2 +
                '<i>' + esc(bd.name) + '</i></div>';
            }
          } else {
            var c2 = costOf(bd.cost, 'building'), sh2 = canPay(c2) ? '' : shortOf(c2);
            plots += '<button class="sab-plot' + (sh2 ? ' poor' : '') + '" style="' + pos + '" data-sab-act="plot" data-b="' + bid + '"' +
              ' aria-label="Build the ' + esc(bd.name) + ' — ' + esc(bd.what) + (sh2 ? '. It ' + esc(words(sh2)) : '') + '">' + art2 +
              '<em>' + esc(costStr(c2)) + '</em></button>';
          }
        });
      /* a port keeps its boat moored — the city's kind, visible at a glance */
      var moor = (PORTS.indexOf(id) >= 0 && spOf('boat'))
        ? '<img class="sab-moor" src="' + spOf('boat') + '" alt="">' : '';
      /* KHAZANA — the city's hidden treasure. A real artifact (sourced),
         tucked at a spot on the plate: the folk whisper a hint below the
         scene, a faint glint betrays it to a patient eye, and it can only
         be found while the city LIVES — the fold takes unfound treasures
         into memory with it. The spot is a real >=44px button, reachable
         by tab as well as by hunting (accessibility is not a spoiler). */
      var trez = (DATA.treasures || {})[id], treHunt = '';
      if (trez && !G.tre[id]) {
        /* NEVER TWO BUTTONS ON ONE SPOT (C7): where the hiding place falls on the scaffold,
           the glint waits beside it instead — still on the plate, still findable */
        var tx = trez.x, ty = trez.y, ma = atlas && !KITC ? atlas.mon : null;
        if (!KITC) {
          var pw = narrow ? 14 : 9;      /* a plot is at least 48px wide, a bigger share of a phone's plate */
          var boxes = plotPts.map(function (pp) { return [pp[0] - pw, pp[1] - 20, pp[0] + pw, pp[1] + 2]; });
          if (ma && !q.mon) boxes.push([ma[0] - 13, ma[1] - 44, ma[0] + 13, ma[1] + 6]);
          var clear = function (x, y) {
            return x > 4 && x < 96 && y > 8 && y < 92 && boxes.every(function (b) { return x + 4 < b[0] || x - 4 > b[2] || y + 5 < b[1] || y - 5 > b[3]; });
          };
          if (!clear(tx, ty)) {
            var cand = null;
            [8, 14, 20, 26, 32].some(function (d) {
              return [[d, 0], [-d, 0], [0, -d], [0, d], [d, -d], [-d, -d], [d, d], [-d, d]].some(function (o) {
                if (clear(trez.x + o[0], trez.y + o[1])) { cand = [trez.x + o[0], trez.y + o[1]]; return true; }
                return false;
              });
            });
            if (cand) { tx = cand[0]; ty = cand[1]; }
          }
        }
        treHunt = '<button class="sab-trespot" style="left:' + tx + '%;top:' + ty + '%"' +
          ' data-sab-act="khazana" aria-label="Search here"><span class="glint">✦</span></button>';
      }
      /* WALK MODE: the child's yatri (a tales-shelf buddy walks as the
         piece; sacred and real figures never do — the explorer walks
         instead) stands on the plate. Tap the plate or press the arrows
         and they WALK there; the camera follows; walking onto the glint
         digs the khazana. */
      var yb2 = buddyPiece();
      var ySrc2 = (yb2 && yb2.tier === 'tales' && yb2.src) || spOf('explorer');
      var yatri = ySrc2 ? '<div class="sab-yatri" id="sab-yatri" style="left:' + av.x +
        '%;top:' + av.y + '%"><img src="' + ySrc2 + '" alt=""></div>' : '';
      var yav = kitPt(id, [av.x, av.y]);
      if (KITC) yatri = ySrc2 ? '<div class="sab-yatri" id="sab-yatri" style="left:' +
        yav[0].toFixed(2) + '%;top:' + yav[1].toFixed(2) + '%"><img src="' + ySrc2 +
        '" alt=""></div>' : '';
      var rep = reportHTML(), crewOn = !KITC && !!G.kitOpen;
      var king = inKingdomOf(id);
      return '<div class="sab-city" data-key="city-' + id + '" role="dialog" aria-label="' + esc(nameOf(s)) + (king ? ', in ' + esc(G.kingdoms[king].name) : '') + '">' +
        '<div class="sab-scene' + (KITC ? ' iskit full' : ' painted') + (G.kitOpen ? ' shelfup' : '') + (hold && KITC ? ' holding' : '') + (narrow ? ' tight' : '') + '">' +
        cityBand(id) +
        (atlas && !KITC ? '<style>' + roadKeyframes(id) + '</style>' : '') +
        '<div class="sab-view" id="sab-view"><div class="sab-cam" id="sab-cam">' +
          (KITC ? kitBoard(id, scaf + treHunt + '<div class="sab-plots">' + plots + '</div>' + yatri)
            : '<div class="sab-plate"><img class="sab-hero' + (q.mon ? '' : ' dim') + '" src="' + heroArt + '" alt="">' + greenLayer(id) +
              '<div class="sab-praja" aria-hidden="true">' + breath + walkers + birds + moor + '</div>' +
              scaf + treHunt + '<div class="sab-plots">' + plots + '</div>' + yatri + '</div>') +
        '</div></div>' +
        alarm + kitbar + (rep && !alarm ? '<div class="sab-cityrep">' + rep + '</div>' : '') + mithuBtn +
        '<div class="sab-cbar">' + (KITC ? kitDrawer(id, 'handle') : crewHandle(id)) + growBtn(id) + cityTurnBar() + '</div>' +
        kitCalls(id) + (KITC ? holdBarHTML(id) + (hold ? '' : kitDrawer(id)) : crewOn ? crewDrawer(id, j, pop, spec) : '') +
        '</div></div>';
    }
    /* A PAINTED CITY HAS NO SHELF — its plots stand on the painting with their prices — but it has
       people, and this is where they are put to work */
    function crewOf(id) { var j = jobsOf(id); return JOB_IDS.filter(function (jid) { return (jobOpen(id, jid) || j[jid] > 0) && spOf(jid); }); }
    function crewHandle(id) {
      if (G.kitOpen || !crewOf(id).length || !sysOn('jobs')) return '';
      return '<button class="sab-dhandle" data-sab-act="kitopen" aria-expanded="false" aria-label="The people of ' + esc(nameOf(byId[id])) + ' and their work"><em>👤</em><b>People</b></button>';
    }
    function crewDrawer(id, j, pop, spec) {
      var total = 0; JOB_IDS.forEach(function (k) { total += j[k]; });
      return '<div class="sab-crew" data-key="crew" role="group" aria-label="People">' + crewOf(id).map(function (jid) {
        var jd = DATA.jobs[jid], up = total < pop || (j.kisan > 0 && jid !== 'kisan');
        return '<div class="sab-station" data-key="st' + jid + '"><img src="' + spOf(jid) + '" alt=""><b>' + j[jid] + '</b><i>' + esc(jd.name) + (jid === spec ? ' ×2' : '') + '</i><span class="srow">' +
          '<button class="pm" data-sab-act="job" data-j="' + jid + '" data-d="-1"' + (j[jid] ? '' : ' disabled') + ' aria-label="One fewer ' + esc(jd.name) + ' — ' + esc(jd.what) + '">−</button>' +
          '<button class="pm" data-sab-act="job" data-j="' + jid + '" data-d="1"' + (up ? '' : ' disabled') + ' aria-label="One more ' + esc(jd.name) + ' — ' + esc(jd.what) + '">+</button></span></div>';
      }).join('') + '<button class="sab-dclose" data-sab-act="kitopen" aria-label="Close">' + ic('close', 20) + '</button></div>';
    }
    /* THE CITY IS A PAGE, NOT A POPUP. It used to render absolutely positioned
       inside the map box — overflow hidden, 64vh tall — so its details could not
       scroll and the buttons at the bottom were simply unreachable on a phone.
       It renders in normal document flow now, the map hidden while you are inside:
       the page itself scrolls, like every other screen in the app. Autofocus runs
       on the way IN only — refocusing on every repaint threw keyboard users back
       to the top button, which read as "the buttons are inaccessible". */
    var cityOpened = false, cityReturnY = 0;
    function paintCity() {
      var hostEl = D.getElementById('sab-cityhost');
      var stage = D.getElementById('sab-stage');
      var open = !!city;
      stage.style.display = open ? 'none' : '';
      /* replacing a block this large lets the browser's scroll anchoring re-guess
         the position — a job tap mid-panel lurched the page 400px. Pin it. */
      var keepY = W.scrollY;
      /* WHERE YOU WERE LOOKING SURVIVES THE REPAINT.
         paintCity replaces the whole city, so .sab-view is a NEW element every
         time and its scroll starts at zero — which means hiring a worker,
         placing a hut or opening the bell threw the camera back to the empty
         top-left corner of the land. Harmless while the board was a small
         panel at 100%; unusable full-screen at 200%. */
      var vOld = D.getElementById('sab-view');
      var keepV = vOld ? { l: vOld.scrollLeft, t: vOld.scrollTop } : null;
      patch(hostEl, open ? cityHTML(city) : '');
      if (keepV && open && D.getElementById('sab-view') !== vOld) {
        /* AFTER THE BOARD IS SIZED, NOT BEFORE. fit() is what gives the board
           its width and height; until it has run the fresh view has nothing to
           scroll, so a scrollLeft set here is clamped straight back to zero.
           Fit first, restore second, and once more on the next frame because
           the images inside are still arriving. */
        var put = function () {
          var vNew = D.getElementById('sab-view');
          if (!vNew) return;
          if (W.IND_KIT) W.IND_KIT.fit(D);
          vNew.scrollLeft = keepV.l; vNew.scrollTop = keepV.t;
        };
        put();
        if (W.requestAnimationFrame) W.requestAnimationFrame(put);
      }
      /* THE BUILT CITY TAKES THE WINDOW, so the page behind it must not
         scroll under it — a fixed surface over a scrolling page is how you
         get a city that slides away when a thumb brushes the edge. */
      try {
        D.body.classList.toggle('sab-full', !!open);
      } catch (e0) {}
      paintSheet();   /* the sheet is the city's nav while inside */
      /* pin on repaint AND on the way out — swapping a page-sized block either way
         lets scroll anchoring re-guess, and "leave" was landing the page at 0 */
      if (open && cityOpened) W.scrollTo(0, keepY);
      if (open && !cityOpened) {
        cityOpened = true; cityReturnY = keepY;
        /* the way out lives on the bar now — land the focus on its Map pill */
        var f = hostEl.querySelector('.sab-leave');
        if (f) f.focus({ preventScroll: true });
        if (!kitOn(city)) plateLook();
      }
      /* the held piece's threads follow it (C8); with empty hands they go */
      if (open && hold && hold.cell && kitOn(city)) showThreads(city, { p: hold.p, x: hold.cell.x, y: hold.cell.y, f: hold.f || 0 }, 0);
      else if (!threadTimed || !city || overlay || G.callAt || G.callsOpen || G.kitOpen) showThreads(null);   /* the why goes as soon as something else is opened */
      if (!open && cityOpened) {
        cityOpened = false;
        /* walking out shows you the map — deliberately. The page collapses to the
           top as the panel unmounts, and the map lives there; scrolling the stage
           into view makes that the designed landing rather than an accident. */
        requestAnimationFrame(function () {
          var st3 = D.getElementById('sab-stage');
          if (st3) st3.scrollIntoView({ block: 'nearest' });
        });
      }
    }

    /* ================================================================
       WALK MODE — the yatri, the camera, and walking-as-touching.
       The camera is scale(1.22) + a translate that chases the yatri,
       CLAMPED so the plate always covers the frame (when the yatri
       pushes an edge, that edge sits flush — the build plots at the
       bottom stay reachable). Touch walks, arrows walk (both, house
       rule), and arriving within reach of the treasure spot digs it.
       ================================================================ */
    /* the painted plate is as tall as the window and wider than a phone: it is panned like the built
       board, and it opens on its own heart. The view follows the yatri when they walk out of it. */
    function plateLook() {
      var v = kitView(), pl = D.querySelector('#sab-view .sab-plate'), at = plateOf(city), p = (at && (at.mon || at.plaza)) || [50, 50];
      if (!v || !pl) return;
      v.scrollLeft = pl.offsetLeft + pl.offsetWidth * p[0] / 100 - v.clientWidth / 2;
      v.scrollTop = pl.offsetHeight * p[1] / 100 - v.clientHeight * .45;
      /* and every place to build is up out of the buttons, as far as the painting allows */
      var bar = D.querySelector('.sab-cbar'), goal = D.querySelector('.sab-npgoal'), vt = v.getBoundingClientRect().top, lo = 0, hi = 1e9;
      [].forEach.call(pl.querySelectorAll('.sab-plot'), function (x) { var r = x.getBoundingClientRect(); lo = Math.max(lo, r.bottom); hi = Math.min(hi, r.top); });
      var clear = Math.min(bar ? bar.getBoundingClientRect().top : 1e9, gm && goal ? goal.getBoundingClientRect().top : 1e9) - 10;
      if (lo > clear && hi < 1e9) v.scrollTop += Math.min(lo - clear, Math.max(0, hi - vt - 8));
    }
    function camFollow() {
      var v = kitView(), pl = city && !kitOn(city) && D.querySelector('#sab-view .sab-plate'); if (!v || !pl) return;
      var x = pl.offsetLeft + pl.offsetWidth * av.x / 100, y = pl.offsetHeight * av.y / 100, l = v.scrollLeft, t = v.scrollTop;
      if (x < l + 70) l = x - 140; else if (x > l + v.clientWidth - 70) l = x - v.clientWidth + 140;
      if (y < t + 90) t = y - 160; else if (y > t + v.clientHeight - 190) t = y - v.clientHeight + 260;
      if (l !== v.scrollLeft || t !== v.scrollTop) { try { v.scrollTo({ left: l, top: t, behavior: STILL ? 'auto' : 'smooth' }); } catch (e) { v.scrollLeft = l; v.scrollTop = t; } }
    }
    function arrive() {
      if (!city) return;
      var tz = (DATA.treasures || {})[city];
      if (tz && !G.tre[city] && Math.hypot(tz.x - av.x, tz.y - av.y) < 9) findKhazana();
    }
    /* THE YATRI WALKS THE STREETS. A tap is a destination, not a teleport:
       the nearest road node to where you stand is joined to the nearest node
       to where you tapped, Dijkstra finds the way between them, and the walk
       follows that street. The last few steps may leave the road — you step
       off the path to reach a doorway or dig a khazana — but never more than
       a short hop. A plate with no atlas keeps the old straight line. */
    var walkQ = null;
    function walkStep() {
      var el = D.getElementById('sab-yatri');
      if (!el || !walkQ || !walkQ.length) {
        walkQ = null; walkTimer = null;
        if (el) el.classList.remove('walking');
        arrive(); return;
      }
      var pt = walkQ.shift();
      var dx = pt[0] - av.x, dist = Math.hypot(dx, pt[1] - av.y);
      if (dx) el.classList.toggle('flip', dx < 0);
      av.x = pt[0]; av.y = pt[1];
      var dur = Math.max(0.18, dist / 26);
      el.style.transition = 'left ' + dur + 's linear,top ' + dur + 's linear';
      el.classList.add('walking');
      el.style.left = av.x + '%'; el.style.top = av.y + '%';
      camFollow();
      walkTimer = setTimeout(walkStep, dur * 1000 + 30);
    }
    function walkTo(px, py) {
      var el = D.getElementById('sab-yatri');
      if (!el || !city) return;
      px = Math.max(3, Math.min(97, px)); py = Math.max(8, Math.min(96, py));
      if (walkTimer) { clearTimeout(walkTimer); walkTimer = null; }
      walkQ = null;
      var route = [], g = roadGraph(city);
      if (g && g.nodes.length) {
        var from = nearestNode(g, av.x, av.y), to = nearestNode(g, px, py);
        var path = roadPath(g, from.i, to.i);
        if (path) {
          for (var i = 0; i < path.length; i++) route.push(g.nodes[path[i]].slice());
          /* the last hop off the street, kept short so nobody wanders */
          if (to.d > 1.5) {
            var last = route[route.length - 1];
            var hop = Math.min(to.d, 10) / to.d;
            route.push([last[0] + (px - last[0]) * hop, last[1] + (py - last[1]) * hop]);
          }
        }
      }
      if (!route.length) route = [[px, py]];
      if (REDUCED) {   /* no motion: they simply stand at the end of the road */
        var end = route[route.length - 1];
        el.style.transition = 'none';
        if (end[0] !== av.x) el.classList.toggle('flip', end[0] < av.x);
        av.x = end[0]; av.y = end[1];
        el.style.left = av.x + '%'; el.style.top = av.y + '%';
        camFollow(); arrive(); return;
      }
      walkQ = route;
      walkStep();
    }
    function findKhazana() {
      if (!city || G.tre[city]) return;
      var tz = (DATA.treasures || {})[city];
      if (!tz) return;
      G.tre[city] = true; G.score += 30; G.res.katha += 20;
      /* no coin here: one pay door, for learning (games spec §1.2) */
      var tzs = byId[city];
      fxAt(tzs.x, tzs.y, 'glory');
      showOverlay('<div class="mono">Khazana \u2014 found</div>' +
        '<h3>' + esc(tz.name) + '</h3><p>' + esc(tz.what) + '</p>' +
        '<p class="sab-gain">+20 \ud83d\udcdc</p>' +
        '<details class="sab-know"><summary>Know more</summary><p>' + esc(tz.src) + '</p></details>' +
        '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Into the pothi</button></div>');
      say('Khazana! ' + tz.name + ' found at ' + nameOf(tzs) + '.', 'warm');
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
      return '<div class="sab-city vidya" data-key="vidya" role="dialog" aria-label="Vidya — what the age knows">' +
        '<div class="chead"><button class="sab-leave" data-sab-act="techclose" aria-label="Back to the map">' + ic('back', 24) + '</button><h3>Vidya</h3>' +
        '<span class="sab-gap"></span><span class="sab-chip" data-key="ck">' + ICON.katha + Math.floor(G.res.katha) + '</span></div>' +
        H('What the age knows how to do', 'Build the thing first and the learning comes quicker.') +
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
          return H('Khazana — ' + Object.keys(G.tre || {}).length + ' of ' + tot + ' treasures found', 'Every living city hides one real thing. A patient eye catches the glint.');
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
          (q.mon ? 'its monument still stands, and stone remembers: +1 📜 each turn, forever.'
                 : 'its stones still hold the story.') + '</p>' +
          '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Leave a lamp</button></div>');
        return;
      }
      if (name === 'city' && !q.zzz) { if (city !== sel) G.kitOpen = false;   /* a city is seen before its shelf is */
        city = sel; riddleWrong = false; riddleMiss = null;
        /* Contained, a board half again as wide as it is tall sits inside a
           phone's frame as a postage stamp with grey all round. A phone opens
           the city already leaning in, and pans; a desktop sees all of it. */
        /* the board is half again as wide as it is tall, so on a phone even a
           width-filling zoom leaves bands top and bottom; 2x covers the frame
           and the child pans from there */
        /* A CITY OPENS LEANED IN. At 100% the whole board fits and every
           building is a thumbnail; the city is a place you stand in, so it
           opens at 200% and you pan. The buttons take you back out. */
        if (G.kitZ == null) G.kitZ = 2;
        /* AND LOOKING AT SOMETHING. Leaned in to 200%, a board scrolled to 0,0
           opens on the empty corner of the land with the town somewhere off
           the bottom right. Look at the MONUMENT — in a city with nothing
           built yet the build heart is bare ground, and opening on a screen of
           empty sand tells a child nothing about where they are. The monument
           in its scaffolding is the one thing every city has from the start.
           Its cell is whatever cell its traced plate point falls in. */
        /* AND LOOKING AT THE HEART, with the whole reach on screen (kitFrame, C5) */
        if (kitOn(sel) && W.IND_KIT) kitFrameSoon(sel);
        av = { x: 50, y: 84 };   /* you arrive at the city gate, street-side */
        if (walkTimer) { clearTimeout(walkTimer); walkTimer = null; }
        touch(sel); paintCity(); return; }
      if (name === 'village') { var vr0 = foundVillage(sel); if (vr0) say('A village waits — ' + vr0 + '.', ''); return; }
      if (name === 'explore' && !q.zzz) {
        var hid = hiddenSites();
        if (!hid.length) return say('There is nothing left unfound in this age.', '');
        if (G.res.anna < T.exploreCost) return say('An explorer needs provisions — ' + T.exploreCost + ' anna for the road.', '');
        /* the explorer walks toward the NEAREST unfound place; where they arrive is
           discovered, and the fog opens along their path as they go */
        var near = null, best = 1e9;
        hid.forEach(function (t2) {
          var dx = t2.x - s.x, dy = t2.y - s.y, d2 = dx * dx + dy * dy;
          if (d2 < best) { best = d2; near = t2; }
        });
        pay({ anna: T.exploreCost }); G.score += 10; touch(sel);
        G.explorers.push({ from: sel, target: near.id, x: s.x, y: s.y });
        say('An explorer sets out from ' + s.name + ', lamp in hand, into the mist.', 'warm');
      }
      if (name === 'grow' && !q.zzz && q.lv < T.maxLevel) {
        var gcost = growCostOf(sel), cost = gcost.anna || 0, earned = prosFull(sel);
        if (G.res.anna < cost) return say('Not enough anna yet — ' + shortOf(gcost) + '. Or build: a full prosperity meter grows the city for free.', '');
        if (cost) pay({ anna: cost }); else undoPoint();
        blip('grow'); q.lv++; G.score += 10; touch(sel);
        if (earned) say(nameOf(s) + ' earned its growth — everything built here made it prosper.', 'warm');
        fxAt(s.x, s.y, 'grow');
        /* AND IT GROWS SOMEWHERE. The level is the reward; the direction is the
           decision, and it is asked at the moment it is earned. */
        /* the city's own words, not Dholavira's in every city (D.1 #9) */
        var growFact = sel === 'dholavira' ? refLine('dholavira.more.2') : null;
        showOverlay('<h3>' + esc(nameOf(s)) + ' grows — which way?</h3>' +
          '<p>The town may build further out on the side you choose.' +
          (kitOn(sel) ? ' The compass on the board shows which way north is.' : '') + '</p>' +
          '<div class="row sab-dirs">' + DIRS.map(function (d2) {
            var had = (q.grown || []).indexOf(d2.id) >= 0;
            return '<button class="sab-btn' +
              '" data-sab-act="growdir" data-d="' + d2.id + '" data-c="' + sel + '">' +
              d2.name.charAt(0).toUpperCase() + d2.name.slice(1) + (had ? ' ✓' : '') +
              '</button>';
          }).join('') + '</div>' + (growFact ? factHTML(growFact.badge, growFact.t, growFact.src) : ''));
        say(s.name + ' grows \u2014 the land it may build on widens, and the '
            + 'shelf has more on it.', 'warm');
        if (city === sel) paintCity();
      }
      if (name === 'route') {
        if (!canPay(costOf({ kala: T.routeCost }, 'route'))) return say('Routes take kala — grow a craft town, or wait for the workshops.', '');
        targeting = true; say('Choose where the road from ' + s.name + ' should go.', '');
      }
      if (name === 'utsav' && G.utsav <= 0) {
        if (G.res.anna < utsavCost().anna || G.res.kala < utsavCost().kala)
          return say('An utsav needs both grain and craft — the whole village brings something.', '');
        pay(utsavCost());
        G.res.katha += T.utsavKatha; G.utsav = utsavCdNow(); G.score += 15; touch(sel);
        if (G.camp) (G.camp.utsav || (G.camp.utsav = {}))[sel] = G.t + 1;   /* where the chapter's festival was held */
        SITES.forEach(function (t) { var w = G.sites[t.id]; if (w.fade >= 0) { w.fade = -1; w.idle = 0; } });
        fxAt(s.x, s.y, 'utsav');
        say('Utsav at ' + s.name + '! Songs carry far — the mist pulls back from every fading lamp.', 'warm');
        var uq = G.quests[sel];
        if (uq && uq.kind === 'utsav') finishQuest(sel, 'The whole town danced.');
      }
      if (name === 'wake' && q.zzz) {
        if (needsRoad(sel)) return say(s.name + ' needs a road first — a story has to travel to be heard.', '');
        if (G.res.katha < wakeCost(sel)) return say((G.sites[sel].deep ? 'This one has slept through an age and asks more — ' : '') +
          'not enough katha yet. Stories are earned by helping and holding utsavs.', '');
        pay({ katha: wakeCost(sel) }); deed('wake'); G.sites[sel].deep = 0;
        G.sites[sel].litAt = G.t; blip('wake');    /* for the replay */ q.zzz = false; q.fade = -1; q.idle = 0; q.neg = 0; G.score += 25;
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
      if (!canPay(rc)) { targeting = false; return say('Not enough kala for this road.', ''); }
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
      if (!canAdvance()) return;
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
        if (near && G.sites[near.id].lv < T.maxLevel) G.sites[near.id].lv++;
        folded.push({ from: s, to: near });
      });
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

    function maybeEnd() {
      /* never over the top of an open card: waking the LAST lamp shows that place's
         own fact, and the ending was painting straight over it — the one story a
         child had waited twenty lamps for, swallowed by the applause. The close
         button calls back here, so the ending is only ever deferred, not lost. */
      if (overlay) return;
      if (G.won || G.camp) return;
      /* THE SHORT GAME ENDS where it said it would: three ages, every place of the third awake */
      if (maxEra() < ERAS.length - 1) {
        if (G.era < maxEra() || !eraDone()) return;
        G.won = true; G.roads = ['short']; wipe();
        showOverlay(mascot('mithu', 'happy', 100) +
          '<div class="mono">The short game · three ages lit</div>' +
          '<h3>From Dholavira to the Great Sabha</h3>' +
          '<p>Three ages of India reached and woken — the first cities, the river towns, and one vast realm ' +
          'joined by roads. Not one place was conquered: every one was reached.</p>' +
          '<p class="tiny">The long game goes on for ten more ages, and Mithu’s Lamps tells them one chapter at a time.</p>' +
          '<div class="row"><button class="sab-btn go" data-sab-act="finish">Take a bow</button></div>');
        return;
      }
      if (G.era < ERAS.length - 1) return;
      var roads = victoriesWon();
      if (!roads.length) return;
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
      /* AND THE TOWERS THEMSELVES. kitWatch has been summing the `watch` on
         built pieces since the kit shipped and nothing ever read it, so a
         watchtower cost 26 kala and did nothing at all. It counts now. */
      var wall = (q2.bld.prakara ? T.wallGuard : 0) + (q2.bld.durg ? T.fortGuard : 0) +
                 (kitOn(id) ? kitWatch(id) : 0);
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
        return r2.era[0] <= G.era && G.era <= r2.era[1];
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
          'Put rakshaks on the gate, or raise a wall.', 'mist');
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
      /* a building is thrown down — the fort is the last thing to go */
      var order = ['bazaar', 'workshop', 'gurukul', 'granary', 'stepwell', 'prakara', 'durg'];
      for (var bi = 0; bi < order.length; bi++) {
        if (q2.bld[order[bi]]) {
          delete q2.bld[order[bi]];
          if (bldSeen) delete bldSeen[w.id + ':' + order[bi]];
          hurt.push('the ' + DATA.buildings[order[bi]].name.toLowerCase() + ' is thrown down');
          break;
        }
      }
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
            '. Rakshaks, a prakara, a road from a neighbour \u2014 any of them would have held it.', 'mist');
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
      anna: '+2 \ud83c\udf3e to the nearest city, every turn',
      kala: '+2 \ud83d\udee0\ufe0f to the nearest city, every turn',
      katha: '+2 \ud83d\udcdc to the nearest city, every turn',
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
      var A = (W.IND_PLATES || {})[id], K2 = W.IND_KIT;
      if (!A || !A.mon || !K2) return 0;
      var c = K2.cellOf(A.mon[0], A.mon[1]);
      if (!c) return 0;
      var at = adjMap(kitOf(id).kit), n = 0, seen = {};
      NB.concat([[0, 0]]).forEach(function (d) {
        (at[(c.x + d[0]) + ',' + (c.y + d[1])] || []).forEach(function (o) {
          if (o.g !== 'guard') return;
          var k = o.b.p + '@' + o.b.x + ',' + o.b.y;
          if (seen[k]) return; seen[k] = 1; n++;
        });
      });
      return Math.min(n, 2);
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
      if (overlay) return;
      if (!forced && (pause || city || techOpen)) return;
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
          var spd = T.exploreSpeed * (G.tech.satellite ? 2 : 1) * (dedEff('exodus') ? 2 : 1);
          if (d <= spd) { ex.x = t2.x; ex.y = t2.y; ex.done = true; arrived.push(ex.target); }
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
      else if (!G.warn && sysOn('raids') && G.t - G.lastraid >= T.raidEvery && !(G.calmUntil > G.t)) {   /* ahimsa holds */
        raiseWarning();
      }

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
          say('The rains hold off over ' + nameOf(dt) + ' — an akal. The fields bring in half until the clouds return; a stepwell would have held water.', 'mist');
        } else G.lastakal = G.t;
      }
      SITES.forEach(function (s) {
        var qd = G.sites[s.id];
        if (qd && qd.dry > 0) {
          qd.dry--;
          if (qd.dry === 0) say('The clouds break over ' + nameOf(s) + ' — the akal ends and the fields drink.', 'warm');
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
              ' — enter either town and sit the panchayat.', 'mist');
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
    /* PAN AND ZOOM. A city you build in is a city you move around inside, and
       scrollbars are not how anyone does that. Drag the board to pan, with a
       finger or with the mouse. ZOOM IS THE + AND \u2212 BUTTONS AND NOTHING
       ELSE — see the note by kitWheel's grave for why the wheel, the pinch
       and the double-tap all lost it. */
    var ZOOMS = [0.4, 0.52, 0.66, 0.82, 1, 1.3, 1.7, 2.2, 2.8];

    function kitView() { return D.getElementById('sab-view'); }

    function kitZoomTo(z, ax, ay) {
      var v = kitView(); if (!v) return;
      var old = G.kitZ || 1;
      z = Math.max(ZOOMS[0], Math.min(ZOOMS[ZOOMS.length - 1], z));
      if (Math.abs(z - old) < 0.001) return;
      /* keep the point under the pointer under the pointer */
      var r = v.getBoundingClientRect();
      var off = boardOff();
      var px = (ax == null ? r.width / 2 : ax - r.left) + v.scrollLeft - off.x;
      var py = (ay == null ? r.height / 2 : ay - r.top) + v.scrollTop - off.y;
      G.kitZ = z;
      paintCity();
      var v2 = kitView(); if (!v2) return;
      W.IND_KIT.fit(D);
      var k = z / old; off = boardOff();
      v2.scrollLeft = px * k + off.x - (ax == null ? r.width / 2 : ax - r.left);
      v2.scrollTop = py * k + off.y - (ay == null ? r.height / 2 : ay - r.top);
    }

    /* One step of the + or \u2212 button. No pointer position any more:
       with the buttons the only way in, the thing to hold still is the middle
       of the view, which is what kitZoomTo does when it is given nothing. */
    function kitStep(d) {
      /* the city opens at the size that shows its whole reach, which is rarely a step: the next
         step up or down from wherever it is */
      var now = G.kitZ || 1, to = null;
      (d > 0 ? ZOOMS : ZOOMS.slice().reverse()).some(function (z) { if (d > 0 ? z > now * 1.08 : z < now / 1.08) { to = z; return true; } return false; });
      if (to) kitZoomTo(to);
    }

    var drag = null;

    function kitPointerDown(e) {
      var v = kitView();
      if (!v || !city) return;     /* holding a piece no longer pins the view (C6) */
      if (e.target.closest && e.target.closest('[data-sab-act]')) return;
      if (!v.contains(e.target)) return;
      drag = { x: e.clientX, y: e.clientY, sl: v.scrollLeft, st: v.scrollTop, moved: 0 };
      v.classList.add('grabbing');
    }
    function kitPointerMove(e) {
      if (!drag) return;
      var v = kitView(); if (!v) { drag = null; return; }
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
      v.scrollLeft = drag.sl - dx;
      v.scrollTop = drag.st - dy;
      if (drag.moved > 6) swallowClick = true;   /* a drag is not a tap */
    }
    function kitPointerUp() {
      var v = kitView();
      if (v) v.classList.remove('grabbing');
      drag = null;
    }
    /* ZOOM IS A DECISION, NOT A TWITCH — the same rule the realm map was
       given, for the same reason, now that the city board has a zoom of its
       own. The wheel and the pinch stepped the level, so a trackpad scroll or
       a clumsy two-finger drag kept yanking the city nearer and farther
       mid-thought, and a double-tap meant to enter a building zoomed instead.
       Zooming belongs to the + and \u2212 buttons and to nothing else. The
       wheel scrolls the page like everywhere else, and any number of fingers
       on the board can only pan it.

       This does NOT cost the keyboard its zoom (house rule: every game works
       by key as well as by finger). The buttons are real buttons — Tab reaches
       them and Enter presses them — so both hands still work; what is gone is
       zooming BY ACCIDENT. */

    /* A tap on the board is a placement, not a walk. The board's own scale
       lives on the element, so the sum works at every zoom and every turn. */
    /* THE CARD A BUILDING OPENS.
       A thing a child paid for and placed should be able to say what it is
       afterwards. This is that: the piece's own art, what it is, what it pays
       every turn, and — the part that makes a building matter — who it lets
       the city put to work, with the same two buttons that arrange the crew
       anywhere else. Ends with the count, so the answer to "why build a
       second workshop" is visible rather than asserted. */
    var openPiece = null;   /* the card on screen, so hiring from it redraws it */
    function showPiece(id, pc) {
      var it = BY_PART[pc.p], def = W.IND_KIT && W.IND_KIT.def(pc.p);
      if (!def) return;
      openPiece = { id: id, pc: pc };
      var q2 = G.sites[id], jt = jobsOf(id), popNow = popOf(id), busy = 0;
      JOB_IDS.forEach(function (j2) { busy += jt[j2]; });
      var give = '';
      if (it && it.give) {
        give = ['anna', 'kala', 'katha'].filter(function (k2) { return it.give[k2]; })
          .map(function (k2) { return '+' + it.give[k2] + ' ' + ICON[k2]; }).join('  ');
      }
      var extra = [];
      if (it && it.pop) extra.push('+' + it.pop + ' \ud83d\udc64 room to live');
      if (it && it.watch) extra.push('+' + it.watch + ' \ud83d\udee1\ufe0f on the gate');
      if (it && it.bld && BLD[it.bld]) extra.push('counts as a ' + (BLD[it.bld].name || it.bld));

      /* who this building is the reason for */
      var here = (BUILD.jobs || []).filter(function (r) {
        return (r.at || []).some(function (a2) {
          return a2.slice(-1) === '-' ? pc.p.indexOf(a2) === 0 : a2 === pc.p;
        });
      });
      var crewHtml = here.filter(function (r) { return spOf(r.j); }).map(function (r) {
        var jd = DATA.jobs[r.j], have = jt[r.j] || 0, open2 = jobOpen(id, r.j);
        var canAdd = open2 && (busy < popNow || (jt.kisan > 0 && r.j !== 'kisan'));
        return '<div class="sab-pcrew">' +
          '<img src="' + spOf(r.j) + '" alt="">' +
          '<span><b>' + esc(jd.name) + '</b><i>' + esc(jd.what) + '</i></span>' +
          '<span class="pmrow">' +
            '<button class="pm" data-sab-act="job" data-j="' + r.j + '" data-d="-1"' +
            (have ? '' : ' disabled') + ' aria-label="One fewer ' + esc(jd.name) + '">\u2212</button>' +
            '<em>' + have + '</em>' +
            '<button class="pm" data-sab-act="job" data-j="' + r.j + '" data-d="1"' +
            (canAdd ? '' : ' disabled') + ' aria-label="One more ' + esc(jd.name) + '">+</button>' +
          '</span></div>';
      }).join('');

      var n = builtCount(id, pc.p);
      /* BASE + EACH BONUS WITH ITS REASON (E.1, C8): what it stands next to keeps paying, and
         the card says so, rule by rule, from the same arithmetic the city is paid by */
      var others = kitOf(id).kit.filter(function (o) { return !(o.p === pc.p && o.x === pc.x && o.y === pc.y); });
      var adjr = adjFor(id, pc, adjMap(others));
      var ledger = (give || adjr.why.length) ? '<div class="sab-pledger">' +
        (give ? '<div><b>' + give + '</b><i>its own work</i></div>' : '') +
        adjr.why.map(function (w) {
          return '<div class="bonus"><b>' + esc(yieldStr(w.pay)) + (w.n > 1 ? ' ×' + w.n : '') + '</b><i>' + esc(w.why) + '</i></div>';
        }).join('') + '<div class="per">every turn</div></div>' : '';
      var liftFee = {};
      Object.keys((it && it.cost) || {}).forEach(function (k) { var v = Math.ceil(it.cost[k] / 3); if (v) liftFee[k] = v; });
      showOverlay(
        '<div class="mono">' + esc(nameOf(byId[id])) + '</div>' +
        '<h3>' + esc(def.name) + '</h3>' +
        '<img class="sab-pcart" src="' + (W.IND_KIT.src(pc.p, 0) || '') + '" alt="">' +
        (it ? '<p>' + esc(it.what) + '</p>' : '') + ledger +
        (extra.length ? '<p class="tiny">' + esc(extra.join(' \u00b7 ')) + '</p>' : '') +
        (crewHtml ? '<div class="sab-pcrews"><div class="mono">Who works here</div>' + crewHtml + '</div>' : '') +
        (n > 1 ? '<p class="tiny">' + n + ' of these stand in the city.</p>' : '') +
        '<div class="row"><button class="sab-btn go" data-sab-act="ovclose">Back to the city</button>' +
        (pc.tile ? '' : '<button class="sab-btn" data-sab-act="piecemove" aria-label="Lift it and set it down somewhere better — ' +
          esc(costStr(liftFee) || 'free') + '">⇲ Move it <span class="tiny">' + esc(costStr(liftFee) || 'free') + '</span></button>') + '</div>');
    }

    /* which built thing stands on this cell, if any */
    function pieceAt(id, cx, cy) {
      var q2 = kitOf(id), K2 = W.IND_KIT, found = null;
      q2.kit.forEach(function (b) {
        var d = K2.def(b.p); if (!d) return;
        var L = d.d[0] || 1, B = d.d[1] || 1;
        if (cx >= b.x && cx < b.x + L && cy >= b.y && cy < b.y + B) found = b;
      });
      if (found) return found;
      var t = q2.tiles && q2.tiles[cx + ',' + cy];
      return t ? { p: t, x: cx, y: cy, tile: true } : null;
    }

    /* lift a built piece for a third of what it cost, and hold it like a new one */
    function liftPiece(id, b) {
      var it = BY_PART[b.p];
      var fee = {};
      Object.keys((it && it.cost) || {}).forEach(function (k) {
        var v = Math.ceil(it.cost[k] / 3); if (v) fee[k] = v;
      });
      if (Object.keys(fee).length && !canPay(fee))
        return say('Lifting it costs ' + costStr(fee) + ' — not yet.', '');
      if (Object.keys(fee).length) pay(fee);
      var q = kitOf(id);
      q.kit = q.kit.filter(function (o) { return !(o.p === b.p && o.x === b.x && o.y === b.y); });
      hold = { p: b.p, cell: { x: b.x, y: b.y }, f: b.f || 0 };
      G.moving = false;
      touch(id);
      say('Lifted. Put it somewhere it is worth more.', 'warm');
      paintCity(); paintAll();
    }

    function kitTap(e) {
      if (!city || !kitOn(city)) return false;
      var inr = D.getElementById('sab-kitinner');
      if (!inr || !inr.contains(e.target)) return false;
      var r = inr.getBoundingClientRect();
      var k = parseFloat(inr.getAttribute('data-k')) || 1;
      var cell = W.IND_KIT.cellAtPx(city, (e.clientX - r.left) / k,
                                    (e.clientY - r.top) / k,
                                    G.kitRot || 0, 1, KIT_HEAD);
      if (!cell) return true;
      /* HANDS EMPTY, A TAP ASKS WHAT THIS IS. Everything a child had bought
         and put down was mute afterwards — the shop said what it would give
         and then the board never mentioned it again. Tapping one opens its
         card: what it is, what it pays every turn, and who it lets the city
         put to work. */
      if (!hold) {
        var pc = pieceAt(city, cell.x, cell.y);
        /* in move mode a tap LIFTS rather than explains */
        if (pc && G.moving) { liftPiece(city, pc); return true; }
        if (pc) showPiece(city, pc);
        return true;
      }
      return putDown(cell.x, cell.y);
    }
    /* THE ONE DOOR A PIECE IS SET DOWN THROUGH — a tap on the ground, the best spot, a site's panel */
    function putDown(cx, cy) {
      var cell = { x: cx, y: cy }, it = BY_PART[hold.p];
      var why = canPlace(city, it, cell.x, cell.y);
      if (why) { say('Not there — ' + why + '.', ''); paintCity(); return true; }
      /* WHAT IT EARNS, measured before it lands by the same arithmetic that pays (E.1, C8) */
      var pvp = adjPreview(city, it.p, cell.x, cell.y), earnY = {};
      ['anna', 'kala', 'katha', 'watch'].forEach(function (k) { earnY[k] = ((pvp && pvp.base[k]) || 0) + ((pvp && pvp.bonus[k]) || 0); });
      pay(costOf(it.cost, 'building'));
      var q2 = kitOf(city);
      if (it.tile) {                     /* a field IS the ground it replaces */
        q2.tiles[cell.x + ',' + cell.y] = it.p;
      }
      q2.kit.push({ p: it.p, x: cell.x, y: cell.y, f: hold.f || 0 });
      if (it.bld) q2.bld[it.bld] = true;   /* the seven keep their old powers */
      G.score += 6;
      touch(city);
      say((W.IND_KIT.def(it.p) || {}).name + ' stands in ' + nameOf(byId[city]) + '.', 'warm');
      if (!canPay(costOf(it.cost, 'building'))) hold = null;   /* out of coin: hands empty */
      blip('build');
      paintCity(); paintAll();
      /* AT THE FINGER: the yield rises off the piece, and the threads show who boosted it */
      var placed = { p: it.p, x: cell.x, y: cell.y, f: q2.kit[q2.kit.length - 1].f };
      var ptp = pieceScreen(city, placed);
      if (ptp) floatAt(ptp.x, ptp.y, (yieldStr(earnY) ? yieldStr(earnY) + ' <small>every year</small>' : it.pop ? '+' + it.pop + ' 👤' : esc((W.IND_KIT.def(it.p) || {}).name) + ' stands'), 'big');
      showThreads(city, placed, 2400);
      return true;
    }

    /* the held piece follows the finger, so a child sees where it will land */
    function kitHover(e) {
      if (!city || !hold || !kitOn(city)) return;
      if (drag && drag.moved > 6) return;          /* a pan is not a move of the piece */
      var inr = D.getElementById('sab-kitinner');
      if (!inr || !inr.contains(e.target)) return;
      var r = inr.getBoundingClientRect();
      var k = parseFloat(inr.getAttribute('data-k')) || 1;
      var cell = W.IND_KIT.cellAtPx(city, (e.clientX - r.left) / k,
                                    (e.clientY - r.top) / k,
                                    G.kitRot || 0, 1, KIT_HEAD);
      if (!cell) return;
      if (hold.cell && hold.cell.x === cell.x && hold.cell.y === cell.y) return;
      hold.cell = cell;
      paintCity();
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
      if (kitTap(e)) return;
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
        if (a === 'site' && city) { buildPanel(city, actEl.getAttribute('data-p'), +actEl.getAttribute('data-x'), +actEl.getAttribute('data-y')); return; }
        if (a === 'buildsite' && city) {
          var sp7 = actEl.getAttribute('data-p'), sx = +actEl.getAttribute('data-x'), sy = +actEl.getAttribute('data-y');
          showOverlay(null); hold = { p: sp7, f: 0 }; putDown(sx, sy); hold = null; paintCity(); paintAll(); return;
        }
        if (a === 'sitemove' && city) { showOverlay(null); hold = { p: actEl.getAttribute('data-p'), f: 0 }; G.kitOpen = false; paintCity(); return; }
        if (a === 'leave') { city = null; riddleWrong = false; riddleMiss = null; quiz = null; paintCity(); paintAll(); return; }
        if (a === 'khazana' && city && !G.tre[city]) {
          /* the glint calls: the yatri walks to the spot and digs on
             arrival (tab to it and press Enter, and they walk the same
             walk). Only if there is no yatri to send does the find
             happen in place. */
          var tz = (DATA.treasures || {})[city];
          if (tz) { if (D.getElementById('sab-yatri')) walkTo(tz.x, tz.y); else findKhazana(); }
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
        if (a === 'plot' && city) { plotPanel(city, actEl.getAttribute('data-b')); return; }
        if (a === 'build' && city) {
          if (overlay) showOverlay(null);
          buildIn(city, actEl.getAttribute('data-b'));
          paintCity(); paintAll(); return;
        }
        /* WHICH WAY THE CITY GREW */
        if (a === 'growdir') {
          var gd = actEl.getAttribute('data-d'), gc2 = actEl.getAttribute('data-c');
          var gq = G.sites[gc2];
          if (gq) {
            if (!gq.grown) gq.grown = [];
            if (gq.grown.indexOf(gd) < 0) gq.grown.push(gd);
            var dn = '';
            DIRS.forEach(function (d3) { if (d3.id === gd) dn = d3.name; });
            say(nameOf(byId[gc2]) + ' spreads ' + dn + ' — there is room to build that way now.', 'warm');
          }
          overlay = null; patch(D.getElementById('sab-ovhost'), '');
          paintAll(); if (city) paintCity();
          if (gq && kitOn(gc2)) {
            var homesUp = townFillsIn(gc2);
            if (homesUp) say(nameOf(byId[gc2]) + ' grows: ' + homesUp + ' new homes go up at its edge, and more people walk its streets.', 'warm');
            glowCache = null;
            if (city === gc2) { unlockedCard(gc2, dn); paintCity(); kitFrameSoon(gc2); }
          }
          return;
        }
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
        /* the move door is on the piece's own card now — "Move a building" sat under Grow */
        if (a === 'piecemove' && city && openPiece) {
          var opc = openPiece.pc, oid = openPiece.id;
          showOverlay(null); liftPiece(oid, opc); return;
        }
        if (a === 'kitmove' && city) {
          G.moving = !G.moving;
          if (G.moving) hold = null;
          say(G.moving ? 'Tap something you have built to lift it — it costs a third of its price to set down again.'
                       : '', '');
          paintCity(); return;
        }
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
            return '<li><b>turn ' + (l.t + 1) + '</b> ' + esc(l.s) + '</li>';
          }).join('');
          /* AND THE REPLAY: which lamp lit when, which is the emotional payoff of a
             game that spans five thousand years and was nowhere on screen. */
          var lit = SITES.filter(function (x) { return G.sites[x.id].litAt != null; })
            .sort(function (a8, b8) { return G.sites[a8.id].litAt - G.sites[b8.id].litAt; })
            .map(function (x) {
              return '<li><b>turn ' + (G.sites[x.id].litAt + 1) + '</b> ' + esc(nameOf(x)) + ' woke</li>';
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
            '<p class="sab-say">' + { anna: 'Feeds your people. Every one of them eats, every year.', kala: 'Builds: homes, workshops, wells and roads.', katha: 'Lights lamps, learns Vidya and turns the age.' }[rk] + '</p>' +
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
              (r3 ? '<span class="sab-need">asking now — ' + Math.max(0, r3.due - G.t) + ' turns left</span>' : ''),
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
        if (a === 'kitturn') {
          G.kitRot = ((G.kitRot || 0) + 1) % 4;
          paintCity(); paintAll(); return;
        }
        /* zoom is the board's own, not the yatri camera's: a city you can
           build in is a city you must be able to lean into */
        if (a === 'kitzoom') { kitStep(+actEl.getAttribute('data-d') || 1); return; }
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
        if (a === 'leave' && city) { city = null; riddleWrong = false; riddleMiss = null; quiz = null; paintCity(); paintAll(); return; }
        if (a === 'kitpick') {
          var pid2 = actEl.getAttribute('data-p');
          /* a piece you cannot afford says why, never silently fails */
          var pit = BY_PART[pid2], pcost = pit ? costOf(pit.cost, 'building') : null;
          if (pcost && !canPay(pcost) && !(hold && hold.p === pid2)) {
            var pr0 = actEl.getBoundingClientRect();
            floatAt(pr0.left + pr0.width / 2, pr0.top, esc(shortOf(pcost)), 'short');
            say(((W.IND_KIT.def(pid2) || {}).name || 'That') + ' ' + shortOf(pcost) + ' — the farms and workshops make more every year.', '');
            return;
          }
          hold = (hold && hold.p === pid2) ? null : { p: pid2, cell: null, f: 0 };
          if (hold) G.kitOpen = false;   /* hands full: out of the way of the land */
          paintCity(); return;
        }
        if (a === 'kitdrop') { hold = null; paintCity(); return; }
        if (a === 'kitwater' && city) { G.callAt = null; G.callsOpen = false; G.kitOpen = true; G.kitTab = 'water'; paintCity(); return; }
        /* ONE TAP ON THE BEST SPOT (owner: "difficult to place buildings") */
        if (a === 'kitbest' && city && hold) { var gb = glowFor(city); if (gb && gb.best) placeAt(gb.best.x, gb.best.y); return; }
        if (a === 'village' && sel) { var vw = foundVillage(sel); if (vw) say('A village waits — ' + vw + '.', ''); return; }
        if (a === 'kitopen') { G.kitOpen = !G.kitOpen; paintCity(); return; }
        if (a === 'kittab') { G.kitTab = actEl.getAttribute('data-g'); paintCity(); return; }
        if (a === 'kitturnp') { if (hold) hold.f = ((hold.f || 0) + 1) % 4; paintCity(); return; }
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
        if (a === 'restart2') { wipe(); FREE0 = null; G = fresh(); goalInit(true); sel = null; kbd = null; targeting = false; bldSeen = null;
          overlay = null; VZ = { x: 0, y: 0, w: 1000, h: 1100 };
          shell(); bindHud(); zlevel = 1; fitFound(true); say('A new dawn at Dholavira.', 'warm'); return; }
        if (a === 'ovclose') { showOverlay(null); paintAll(); if (city) paintCity(); maybeEnd(); return; }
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
      /* inside a city, the plate itself is ground: tap it and the yatri
         walks there. The camera rect (transformed) maps the tap back to
         plate coordinates exactly, because the transform is scale+pan. */
      if (city) {
        var scn = e.target.closest ? e.target.closest('.sab-scene') : null;
        if (scn) {
          var camEl = D.getElementById('sab-cam');
          var rr = (camEl || scn).getBoundingClientRect();
          if (rr.width) walkTo((e.clientX - rr.left) / rr.width * 100,
                               (e.clientY - rr.top) / rr.height * 100);
        }
        return;
      }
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
      /* THE TURN HAS A KEY, everywhere, even standing in a city — the house rule is
         that everything works by finger AND by key, and the turn is now the most
         used verb in the game. */
      if ((e.key === ' ' || e.key === 'Spacebar') && !overlay && !quiz) { eat(); stepTurn(); return; }
      if ((e.key === 'n' || e.key === 'N') && !overlay) { eat(); gotoNextDecision(); return; }
      if ((e.key === 'z' || e.key === 'Z') && !overlay) { eat(); undoNow(); return; }
      if (city) {
        /* Escape unwinds one thing at a time, innermost first: put the held
           piece back, then close the city. Closing the city while a child is
           holding a hut is not what Escape means. */
        if (e.key === 'Escape' && G.callAt) {
          eat(); G.callAt = null; openCall = null; G.callsOpen = true; paintCity(); return;
        }
        if (e.key === 'Escape' && G.callsOpen) { eat(); G.callsOpen = false; paintCity(); return; }
        if (e.key === 'Escape' && hold) { eat(); hold = null; paintCity(); return; }
        if (e.key === 'Escape') { eat(); city = null; riddleWrong = false; riddleMiss = null; quiz = null; paintCity(); paintAll(); return; }
        /* the arrows walk the yatri — the keyboard walks too (house rule) */
        /* HOLDING A PIECE, THE ARROWS MOVE IT. Every game here works by
           finger AND by key, and a builder that only takes taps is half a
           builder. Enter sets it down, Esc puts it back, R turns it. */
        if (hold && kitOn(city)) {
          var C2 = (W.IND_KIT_CITIES || {})[city];
          if (!hold.cell) hold.cell = { x: C2.centre[0], y: C2.centre[1] };
          var mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0],
                     ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
          if (mv) {
            eat();
            hold.cell.x = Math.max(0, Math.min(C2.gw - 1, hold.cell.x + mv[0]));
            hold.cell.y = Math.max(0, Math.min(C2.gh - 1, hold.cell.y + mv[1]));
            paintCity();
            W.IND_KIT.lookSoon(city, G.kitRot || 0, KIT_HEAD, [hold.cell.x, hold.cell.y]);
            return;
          }
          if (e.key === 'Enter' || e.key === ' ') {
            eat();
            putDown(hold.cell.x, hold.cell.y);
            return;
          }
          if (e.key === 'r' || e.key === 'R') { eat(); hold.f = ((hold.f || 0) + 1) % 4; paintCity(); return; }
          if (e.key === 'Escape') { eat(); hold = null; paintCity(); return; }
        }
        if (e.key === 'ArrowLeft')  { eat(); walkTo(av.x - 12, av.y); return; }
        if (e.key === 'ArrowRight') { eat(); walkTo(av.x + 12, av.y); return; }
        if (e.key === 'ArrowUp')    { eat(); walkTo(av.x, av.y - 10); return; }
        if (e.key === 'ArrowDown')  { eat(); walkTo(av.x, av.y + 10); return; }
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
      if (G.won || dead || overlay) return;
      blip('turn');
      tick(true);
      paintAll(); if (city) paintCity();
      floatYields();
    }

    /* WHAT IS WAITING ON A DECISION THAT CAN BE MISSED. Not the whole bell: a
       monument you could start is not urgent, and stopping the world for it would
       stop the world for ever. These three have deadlines — the help that expires,
       the quarrel that festers, the blow that lands — and they are exactly the
       things the running clock used to decide on the player's behalf. */
    function pendingDecision() {
      if (G.ev) return 'a neighbour is asking for grain';
      if (G.disp) return 'a quarrel wants your panchayat';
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
        var bd = BLD[head.id];
        if (!bd || q.bld[head.id] || bd.era > G.era) { q.plan.shift(); return planStep(id); }
        var c = costOf(bd.cost, 'building');
        if (!canPay(c)) return;
        pay(c); q.bld[head.id] = true; touch(id); G.score += 15; q.plan.shift();
        say(bd.name + ' raised in ' + nameOf(byId[id]) + ' — it was next in the plan.', 'warm');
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
    goalInit(false);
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
      bldSeen = null; VZ = { x: 0, y: 0, w: 1000, h: 1100 };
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
    /* crossing the phone/desktop breakpoint changes where the crew stands and
       what the banner says, so the city is repainted when it happens */
    var lastNarrow = (W.innerWidth || 1024) < 700, rsz = null;
    W.addEventListener('resize', function () {
      clearTimeout(rsz);
      rsz = setTimeout(function () {
        var n = (W.innerWidth || 1024) < 700;
        if (n !== lastNarrow) { lastNarrow = n; if (city) paintCity(); }
        if (W.IND_KIT) W.IND_KIT.fit(D);
      }, 160);
    });
    host.addEventListener('pointermove', kitHover);
    host.addEventListener('pointerdown', kitPointerDown);
    host.addEventListener('pointerdown', onCallDown);
    host.addEventListener('pointerup', onCallUp);
    D.addEventListener('pointermove', kitPointerMove);
    D.addEventListener('pointerup', kitPointerUp);
    D.addEventListener('pointercancel', kitPointerUp);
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
                  next: gotoNextDecision, plan: planAdd, paint: paintAll,
                  act: function (id, name) { sel = id; act(name); },
                  kity: kitYield, adjPrev: adjPreview, adj: adjTotal,
                  terrain: function (id, x, y) { return W.IND_KIT.terrain(id, x, y); },
                  river: riverAnna, reachTo: reachTo, monShelter: monShelter,
                  lift: liftPiece,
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
                  goodLock: goodLock, sisters: sisters, remembered: remembered,
                  zoom: zoomTo,
                  canPlace: function (id, part, x, y) {
                    return canPlace(id, BY_PART[part], x, y); },
                  adv: advance, foldPlan: function (e) { return foldPlan(e).map(function (x) { return x.id; }); },
                  /* the campaign, the bands and the city pass — for tools/check-sabhyata.js */
                  chapter: startChapter, campStep: campStep, lamps: lampsRec, mithu: doAdvice, sysOn: sysOn,
                  band: function () { return BAND; }, mode: startMode, goal: goalParts, legal: legalCells,
                  monCell: monCell, cellPx: cellPx, refLine: refLine, chapterOpen: function (n) { return chapterOpen(chapter(n)); },
                  threats: function () { return threatPool().map(function (r) { return r.id; }); },
                  campParts: function () { return campParts(); }, campWon: campWon, campAdvise: function () { return advise(); },
                  epilogue: function () { return allLit() ? epilogueHTML() : null; }, monAllowed: monAllowed,
                  uncheckedLine: UNCHECKED,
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
      dead = true;
      /* the window goes back to being a page — including when the game is left from
         inside a full city, which used to leave the page unable to scroll */
      D.body.classList.remove('sab-mapfull');
      D.body.classList.remove('sab-full');
      clearInterval(timer);
      liveEnd();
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
