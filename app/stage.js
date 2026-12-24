/* Bizzing India — THE STAGE (docs/34). One screen every game is played on.

   A game is one bright colour, one character and one dark button. This file draws what every game
   shares and no engine should draw again: the start page, the top row (the way out, how far along, how
   many right first time, sound), the answers, the sheet that holds a miss until Aage, the end page, the
   tiles on Play. app.js keeps the rules (levels, pay, what is counted); this file only shows them.

   An engine asks for it once:   var ST = window.IND_STAGE.use(host, opts);
     ST.progress(i, n)           i answered so far of n — the segments in the top row
     ST.title('Rajdhani', 'capitals')   what this round is
     ST.answers(list, o)         the answer blocks as HTML; ST.mark(el, right, picked) colours them
     ST.miss({answer, teach, door}, next)     holds until Aage (button, Enter or Space)
     ST.right({answer, teach, hold}, next)    says what was right; goes on by itself unless it holds
     ST.ask({head, options}, pick)            a choice in a sheet
     ST.pal('cheer')             the character, as HTML; ST.mood('cheer'|'oops'|'think'|'') moves it
     ST.room()                   { w, h } the board may use on this screen, so a round never scrolls
     ST.onRoom(fn)               called now, on every resize, and when a sheet opens or shuts
   Mounted without a host (a check), the same calls work and draw inside the engine's own element. */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : null;
  if (!W) return;
  var D = W.document;

  /* THE LOOKS: one colour (day, its lighter disc, night, its disc), one character. Colours live here and
     nowhere else. No deity and nobody real is ever a game's character. */
  var LOOKS = {
    gyanpati:    ['#FFC233', '#FFD466', '#5A420A', '#6E510F', 'art/av/pt_lion.webp'],
    shabd:       ['#FF8FB1', '#FFABC5', '#64263F', '#7A3050', 'art/mithu.webp'],
    naksha:      ['#4FC3F7', '#7AD3FA', '#123F5C', '#184F73', 'art/av/pt_crow.webp'],
    panchang:    ['#FF9F5A', '#FFB57F', '#66351A', '#7E4322', 'art/av/royal_elephant.webp'],
    kaalnadi:    ['#4FD1B0', '#77DEC4', '#0F4A3C', '#155C4B', 'art/av/pt_tortoise.webp'],
    akshar:      ['#B9E04A', '#CDEC72', '#38480F', '#465A15', 'art/av/pt_mouse.webp'],
    katha:       ['#A996FF', '#BFB0FF', '#3B2F78', '#4A3C92', 'art/av/pt_jackal.webp'],
    rangoli:     ['#E59BFF', '#EDB6FF', '#4E2166', '#612C7E', 'art/av/mor.webp'],
    ludo:        ['#8FA8FF', '#A9BDFF', '#26336F', '#304085', 'art/av/pt_monkey.webp'],
    carrom:      ['#EDB56B', '#F3C78C', '#543613', '#694519', 'art/av/pt_rabbit.webp'],
    pallanguzhi: ['#5FD0E0', '#86DDE9', '#0F4650', '#155864', 'art/gattu.webp'],
    saga:        ['#FF8A66', '#FFA587', '#6A2C1B', '#823824', 'art/gattu.webp'],
    sabhyata:    ['#D8C08A', '#E4D1A6', '#43371A', '#554722', 'art/mithu.webp'],
    gully:       ['#8BD17C', '#A6DD9A', '#24481C', '#2E5A24', 'art/av/pt_monkey.webp'],
    geet:        ['#FFB3D1', '#FFC6DD', '#5E2440', '#743050', 'art/mithu.webp'],
    any:         ['#FFC233', '#FFD466', '#5A420A', '#6E510F', 'art/gattu.webp']
  };
  var ALIAS = { saapsidi: 'ludo', pachisi: 'ludo', triviamaster: 'gyanpati', statehunt: 'naksha', festival: 'panchang', jataka: 'katha' };
  /* only the two mascots were painted with moods; every other character moves instead */
  var FACES = { 'art/gattu.webp': { cheer: 'art/gattu_happy.webp', oops: 'art/gattu_think.webp', think: 'art/gattu_think.webp', wow: 'art/gattu_wow.webp' },
                'art/av/mor.webp': { cheer: 'art/peacock-cheer.webp', oops: 'art/peacock-oops.webp', think: 'art/peacock-think.webp', wow: 'art/peacock-wave.webp' } };
  function key(id) { id = ALIAS[id] || id; return LOOKS[id] ? id : 'any'; }
  function who(id, mood) { var c = LOOKS[key(id)][4]; return (FACES[c] && FACES[c][mood]) || c; }

  /* the ground's own pattern: a pulli kolam, dots and the line that goes round them, tone on tone */
  function kolam(ink, op) {
    return "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='76' height='76'%3E%3Cg fill='none' stroke='%23" + ink + "' stroke-width='2.2' stroke-opacity='" + op +
      "'%3E%3Cpath d='M38 0C38 21 21 38 0 38M38 0C38 21 55 38 76 38M38 76C38 55 21 38 0 38M38 76C38 55 55 38 76 38'/%3E%3C/g%3E%3Cg fill='%23" + ink + "' fill-opacity='" + op +
      "'%3E%3Ccircle cx='38' cy='38' r='3'/%3E%3Ccircle cx='0' cy='0' r='3'/%3E%3Ccircle cx='76' cy='0' r='3'/%3E%3Ccircle cx='0' cy='76' r='3'/%3E%3Ccircle cx='76' cy='76' r='3'/%3E%3C/g%3E%3C/svg%3E\")";
  }

  function rules() {
    var out = [], id;
    for (id in LOOKS) {
      out.push('[data-look="' + id + '"]{--g:' + LOOKS[id][0] + ';--g2:' + LOOKS[id][1] + '}');
      out.push('[data-mode="night"] [data-look="' + id + '"],[data-mode="night"][data-look="' + id + '"]{--g:' + LOOKS[id][2] + ';--g2:' + LOOKS[id][3] + '}');
    }
    /* the end page is gold whatever was played */
    out.push('.gx.gx-over{--g:#FFC233;--g2:#FFD566}[data-mode="night"] .gx.gx-over{--g:#5A420A;--g2:#735510}');
    return out;
  }

  var CSS = [
    /* the colours a block, a word and a button take on a stage. The app's own tokens are set again here, so
       an engine that draws from tokens follows without knowing */
    '.gx,.gx-cv{--gi:#14161A;--btn:#14161A;--btn-t:#FFFDF8;--block:#FFFDF8;--edge:rgba(20,22,26,.2);--soft:rgba(20,22,26,.13);--ok:#8BE04E;--ok-t:#14161A;--no:#B3261E;--no-soft:#FFE0DA;',
    '  --k1:#FFC233;--k2:#FF8FB1;--k3:#9DB8FF;--k4:#C6F065;--k5:#FFB07A;--k6:#C9A7FF;--k7:#7FE3F2;--comb:' + kolam('fff', '.2') + '}',
    '.gx{--text:#14161A;--text2:#343A44;--muted:#50555F;--card:#FFFDF8;--card2:#F1EDE3;--ground:#FFFDF8;--ground2:#F1EDE3;--mist:#DDD7C9;--accent:#14161A;--on-accent:#FFFDF8;--accent-soft:#F1EDE3;--accent-ink:#14161A;',
    '  --accent2:#FFC233;--good:#1B7A3D;--good-soft:#DDF5C9;--good-ink:#155F36;--bad:#B3261E;--bad-soft:#FFE0DA;--bad-ink:#8F2620;--line:rgba(20,22,26,.1);--line2:rgba(20,22,26,.2)}',
    '[data-mode="night"] .gx,[data-mode="night"] .gx-cv{--gi:#F7F5EF;--btn:#FFC233;--btn-t:#14161A;--block:#1D2127;--edge:rgba(0,0,0,.42);--soft:rgba(255,255,255,.15);--ok:#8BE04E;--no:#FF9A8F;--no-soft:#4A2320;--comb:' + kolam('fff', '.06') + '}',
    '[data-mode="night"] .gx{--text:#F7F5EF;--text2:#D9DCE2;--muted:#B9BEC8;--card:#1D2127;--card2:#2B3038;--ground:#1D2127;--ground2:#2B3038;--mist:#3A414B;--accent:#FFC233;--on-accent:#14161A;--accent-soft:#2B3038;--accent-ink:#FFC233;',
    '  --good:#8FE388;--good-soft:#24401B;--good-ink:#B7F0A6;--bad:#FF9A8F;--bad-soft:#4A2320;--bad-ink:#FFC1B9;--line:rgba(255,255,255,.1);--line2:rgba(255,255,255,.2)}',
    /* the page is the stage: edge to edge, the colour to the very bottom */
    'html[data-stage] body{background:var(--sg,#FFC233)}',
    'html[data-stage] .lk-main{max-width:none;padding:0;margin:0}',
    'html[data-stage] .wrap{max-width:none;padding:0;margin:0}',
    '.gx{position:relative;display:flex;flex-direction:column;min-height:100vh;min-height:calc(100dvh - var(--gx-ban,0px));color:var(--gi);font-family:var(--body);overflow:hidden;overflow:clip;isolation:isolate;',
    '  background:var(--comb) 50% 0,radial-gradient(circle at 50% 50%,var(--g2) 0 min(46vw,38vh),transparent calc(min(46vw,38vh) + 1px)),var(--g);transition:background-color .2s}',
    /* the top row: the way out · what this is and how far along · right first time · sound */
    '.gx-top{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:10px;padding:10px 14px 8px;min-height:66px;box-sizing:border-box;background:linear-gradient(var(--g) 70%,transparent)}',
    '.gx.is-play .gx-top{background:var(--g)}',
    '.gx-top .gf-back,.gx-ib{flex:none;display:flex;align-items:center;justify-content:center;width:48px;height:48px;min-height:48px;margin:0;padding:0;border:0;border-radius:50%;background:var(--soft);color:var(--gi);cursor:pointer;font-size:0;gap:0;box-shadow:none}',
    '.gx-top .gf-back svg,.gx-ib svg{width:22px;height:22px}',
    '.gx-mid{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:7px}',
    '.gx-name{font:900 17px/1.1 var(--display);letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--gi)}.gx-name small{font:600 14px/1.1 var(--body);letter-spacing:0;opacity:.82}',
    '.gx-prog{display:flex;gap:4px}.gx-prog:empty{display:none}.gx-prog i{flex:1;height:9px;border-radius:5px;background:var(--soft)}.gx-prog i.d{background:var(--gi)}.gx-prog i.n{background:var(--block);box-shadow:0 0 0 2px var(--gi)}',
    '.gx-prog.bar{display:block;height:9px;border-radius:5px;background:var(--soft);overflow:hidden}.gx-prog.bar i{display:block;height:100%;background:var(--gi)}',
    '.gx .gf-rights{flex:none;display:inline-flex;align-items:center;gap:6px;min-width:48px;height:48px;margin:0;padding:0 14px;box-sizing:border-box;justify-content:center;border-radius:24px;border:0;background:var(--gi);color:var(--g);font:900 20px/1 var(--display);letter-spacing:-.02em}',
    '.gx .gf-rights span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}.gx .gf-rights svg{width:16px;height:16px}',
    '[data-mode="night"] .gx .gf-rights{background:var(--soft);color:var(--gi)}',
    '.gx .gf-rights.up{animation:gx-pop .4s cubic-bezier(.2,1.6,.4,1)}',
    /* the body: everything an engine draws */
    '.gx-body{position:relative;flex:1 1 auto;display:flex;flex-direction:column;width:100%;max-width:1180px;margin:0 auto;padding:0 14px 14px;box-sizing:border-box;min-width:0}',
    '.gx-body>*{min-width:0}.gx-body.gx-held{padding-bottom:calc(var(--gx-sheet,0px) + 16px)}',
    '.gx .gx-foot{align-self:stretch;position:sticky;bottom:0;z-index:12;display:flex;flex-direction:column;align-items:center;gap:10px;margin:auto -14px 0;padding:10px 14px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(transparent,var(--g) 22%)}',
    /* the one button, and the quiet one beside it */
    '.gx .btn,.gx-btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:56px;padding:10px 26px;border:0;border-radius:22px;background:var(--btn);color:var(--btn-t);font:900 20px/1.1 var(--display);letter-spacing:-.02em;cursor:pointer;box-shadow:none;text-decoration:none;text-align:center}',
    '.gx .btn.big,.gx .gm-go,.gx .gm-aage{width:min(100%,460px);min-height:64px;font-size:24px;border-radius:24px}',
    '.gx .btn.ghost,.gx-btn.alt{background:var(--block);color:var(--text)}',
    '.gx .btn:active,.gx-ans:active,.gx .gm-lvl:active{transform:translateY(3px)}',
    '.gx .btn:focus-visible,.gx-ans:focus-visible,.gx-ib:focus-visible,.gx .gf-back:focus-visible,.gx .gm-lvl:focus-visible,.gx-opt:focus-visible{outline:4px solid var(--gi);outline-offset:3px}',
    '.gx .btn small{font:600 15px/1.15 var(--body);letter-spacing:0;opacity:.85}',
    /* words on the ground, and a block to put a board on */
    '.gx-q{margin:0;font:900 clamp(26px,6.6vw,44px)/1.06 var(--display);letter-spacing:-.035em;color:var(--gi);text-wrap:balance}',
    '.gx-lead{margin:0;font:600 17px/1.35 var(--body);color:var(--gi);text-wrap:balance}',
    '.gx-block{background:var(--block);color:var(--text);border-radius:24px;box-shadow:0 6px 0 var(--edge)}',
    /* the answers */
    '.gx-anss{display:grid;gap:12px;width:min(100%,760px);margin:0 auto}.gx-anss.two{grid-template-columns:repeat(2,minmax(0,1fr))}',
    '@media (min-width:760px){.gx-anss{grid-template-columns:repeat(2,minmax(0,1fr))}.gx-anss.one{grid-template-columns:minmax(0,1fr)}.gx-anss.three{grid-template-columns:repeat(3,minmax(0,1fr))}}',
    '.gx-ans{position:relative;display:flex;align-items:center;gap:13px;min-height:62px;padding:9px 14px 9px 10px;border:0;border-radius:20px;background:var(--block);box-shadow:0 5px 0 var(--edge);color:var(--text);text-align:left;font:700 18px/1.22 var(--body);cursor:pointer}',
    '.gx-ans-k{flex:none;width:42px;height:42px;border-radius:13px;display:grid;place-items:center;font:900 19px/1 var(--display);color:#14161A;background:var(--k1)}',
    '.gx-ans:nth-child(2) .gx-ans-k{background:var(--k2)}.gx-ans:nth-child(3) .gx-ans-k{background:var(--k3)}.gx-ans:nth-child(4) .gx-ans-k{background:var(--k4)}.gx-ans:nth-child(5) .gx-ans-k{background:var(--k5)}.gx-ans:nth-child(6) .gx-ans-k{background:var(--k6)}',
    '.gx-ans-t{min-width:0}.gx-ans-t small{display:block;font:600 14px/1.3 var(--body);color:var(--muted)}',
    '.gx-ans.right{background:var(--ok);color:var(--ok-t)}.gx-ans.right .gx-ans-k{background:#14161A;color:#fff}.gx-ans.right small{color:#14161A}',
    '.gx-ans.wrong{background:var(--no-soft)}.gx-ans.wrong .gx-ans-k{background:var(--no);color:var(--block)}.gx-ans.dim{opacity:.5;box-shadow:none}',
    '.gx-ans[disabled]{cursor:default}',
    /* the character: it stands by the question, and moves with the answer */
    '.gx-pal{display:inline-block;flex:none;line-height:0;pointer-events:none;user-select:none}.gx-pal img{display:block;width:auto;height:100%;max-width:100%;object-fit:contain;filter:drop-shadow(0 7px 6px rgba(20,22,26,.22))}',
    '.gx-pal.cheer{animation:gx-jump .7s cubic-bezier(.3,1.5,.5,1)}.gx-pal.oops{animation:gx-tilt .6s ease-out}',
    /* the sheet: up from the bottom; the board above it stays in sight, so the answer can be seen where it is */
    '.gx-sheet{position:fixed;left:0;right:0;bottom:0;z-index:60;display:flex;justify-content:center;pointer-events:none}',
    '.gx-card{pointer-events:auto;box-sizing:border-box;width:min(620px,100%);max-height:72vh;overflow:auto;padding:22px 22px calc(18px + env(safe-area-inset-bottom));border-radius:30px 30px 0 0;background:var(--block);color:var(--text);box-shadow:0 -8px 40px rgba(20,22,26,.26);animation:gx-up .22s cubic-bezier(.2,.8,.2,1) both}',
    '.gx-sheet[data-kind="right"] .gx-card{background:var(--ok);color:#14161A;--text:#14161A;--text2:#14161A;--muted:#14161A}',
    '.gx-card .gm-miss,.gx-card .gm-right{margin:0;padding:0;border:0;border-radius:0;background:none;position:static;box-shadow:none;text-align:left}',
    '.gx-card .gm-miss>b:first-child,.gx-card .gm-right>b:first-child{display:block;font:700 16px/1.2 var(--body);color:var(--no);margin-bottom:4px}.gx-card .gm-right>b:first-child{color:#14161A}',
    '.gx-card .gm-ans{display:block;font:900 clamp(26px,7vw,34px)/1.08 var(--display);letter-spacing:-.035em;color:var(--text);text-wrap:balance}',
    '.gx-card .gm-teach{margin:8px 0 0;font:500 17px/1.42 var(--body);color:var(--text2)}',
    '.gx-card .gm-src{margin:6px 0 0;font:500 14px/1.35 var(--body);color:var(--muted)}',
    '.gx-card .gm-aage,.gx-card .gx-btn{width:100%;margin-top:16px}.gx-sheet[data-kind="right"] .btn{background:#14161A;color:#FFFDF8}',
    '.gx-sheet.ask{top:0;pointer-events:auto;align-items:flex-end;background:rgba(20,22,26,.5)}',
    '@media (min-width:900px){.gx-card{border-radius:30px;margin-bottom:20px}.gx-sheet.ask{align-items:center}}',
    '.gx-card h2{margin:0 0 14px;font:900 28px/1.05 var(--display);letter-spacing:-.035em;color:var(--text)}',
    '.gx-opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.gx-opts.one{grid-template-columns:minmax(0,1fr)}',
    '@media (max-height:520px){.gx-card{max-height:94vh;padding-top:16px}.gx-card h2{margin-bottom:10px;font-size:22px}.gx-opts{grid-template-columns:repeat(3,minmax(0,1fr))}.gx-opt{min-height:56px;font-size:17px}}',
    '.gx-opt{display:flex;flex-direction:column;justify-content:center;gap:2px;min-height:64px;padding:10px 14px;border:0;border-radius:18px;background:var(--card2);color:var(--text);font:800 19px/1.25 var(--body);text-align:left;cursor:pointer}',
    '.gx-opt small{font:600 14px/1.25 var(--body);color:var(--muted)}.gx-opt[aria-pressed="true"]{background:var(--gi);color:var(--block)}.gx-opt[aria-pressed="true"] small{color:inherit;opacity:.85}',
    /* THE START PAGE */
    '.gm-start{flex:1 1 auto;display:flex;flex-direction:column;align-items:stretch;justify-items:stretch;gap:0;padding:0;text-align:left}',
    '.gm-start .gx-hero{flex:1 1 0;min-height:96px;max-height:340px;display:flex;align-items:flex-end;justify-content:center;margin:0 0 6px}.gm-start .gx-hero .gx-pal{height:100%;max-height:300px;min-height:96px}',
    '.gm-start .gx-pal{height:min(30vh,280px)}',
    '.gm-start .gm-name{margin:0;font:900 clamp(46px,14vw,92px)/.92 var(--display);letter-spacing:-.055em;color:var(--gi);text-wrap:balance}.gm-start .gm-name.long{font-size:clamp(36px,10.6vw,72px);letter-spacing:-.05em}',
    '.gm-start .gf-how{margin:10px 0 0;font:600 17px/1.35 var(--body);color:var(--gi);max-width:44ch}',
    '.gx-row{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;box-sizing:border-box;min-height:54px;margin-top:10px;padding:8px 16px;border:0;border-radius:18px;background:var(--soft);color:var(--gi);font:700 16px/1.25 var(--body);text-align:left;cursor:pointer}',
    '.gx-row b{margin-left:auto;font:900 19px/1.15 var(--display);letter-spacing:-.02em}.gx-row svg{flex:none;width:20px;height:20px}',
    '.gx-seg{display:flex;gap:8px;margin-top:10px}.gx-seg button{flex:1;min-height:52px;padding:6px 8px;border:0;border-radius:18px;background:var(--soft);color:var(--gi);font:800 16px/1.15 var(--body);cursor:pointer}.gx-seg button small{display:block;font:600 13px/1.2 var(--body)}',
    '.gx-seg button[aria-pressed="true"]{background:var(--block);color:var(--text);box-shadow:0 4px 0 var(--edge)}',
    '.gx-meter{margin-top:12px}.gx-meter p{display:flex;align-items:baseline;gap:7px;margin:0 0 6px;font:600 15px/1.2 var(--body);color:var(--gi)}.gx-meter b{font:900 24px/1 var(--display);letter-spacing:-.03em}',
    '.gx-meter i{display:block;height:10px;border-radius:6px;background:var(--soft);overflow:hidden}.gx-meter i u{display:block;height:100%;min-width:0;border-radius:6px;background:var(--gi);transition:width .6s cubic-bezier(.2,.8,.2,1)}',
    '.gx .gm-lvls{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin:14px 0 0;width:100%}',
    '.gx .gm-lvl{position:relative;display:grid;place-items:center;min-height:58px;padding:0;border:0;border-radius:18px;background:var(--soft);color:var(--gi);box-shadow:none;cursor:pointer}',
    '.gx .gm-lvl b{font:900 24px/1 var(--display);letter-spacing:-.03em;margin:0}.gx .gm-lvl span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}',
    '.gx .gm-lvl.on{background:var(--block);color:var(--text);box-shadow:0 5px 0 var(--edge)}.gx .gm-lvl svg{position:absolute;right:6px;top:6px;width:14px;height:14px}',
    '.gx .gm-means{margin:9px 0 0;min-height:21px;font:600 16px/1.3 var(--body);color:var(--gi);text-align:left}',
    '.gx .gm-keys{margin:0;font:600 14px/1.3 var(--body);color:var(--gi);opacity:.85;display:none}',
    '.gx .gf-unchecked{margin:12px 0 0;padding:0;border-radius:0;background:none;color:var(--gi);font:500 14px/1.4 var(--body)}.gx .gf-unchecked summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:6px;font-weight:700;text-decoration:underline;text-underline-offset:3px}.gx .gf-unchecked b{color:inherit}.gx .gf-unchecked p{margin:0 0 8px}',
    '.gx .gf-ways{margin:10px 0 0;gap:8px}.gx .gf-ways .pill{min-height:44px;border:0;background:var(--soft);color:var(--gi);font-weight:700}.gx .gf-ways .pill.on{background:var(--block);color:var(--text)}',
    '@media (min-width:900px){.gm-start{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,480px);column-gap:56px;align-content:center;align-items:center;max-width:1040px;margin:0 auto;width:100%}',
    '  .gm-start .gx-hero{grid-row:1/3;max-height:none;height:min(62vh,520px);align-items:center}.gm-start .gx-hero .gx-pal{max-height:min(58vh,480px)}.gm-start .gx-foot{position:static;align-self:start;margin:22px 0 0;padding:0;background:none;align-items:stretch}.gx .gm-start .gm-go{width:100%}.gx .gm-keys{display:block}}',
    /* THE END PAGE: the number is the page */
    '.gx .gf-finish{flex:1 1 auto;display:flex;flex-direction:column;align-items:center;gap:0;padding:0;text-align:center}',
    '.gx-end-main{flex:1 1 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;width:100%;padding:6px 0 12px}',
    '.gx .gf-finish .gx-pal{height:clamp(96px,17vh,190px);animation-iteration-count:2}',
    '.gx .gf-finish h2{margin:0;font:900 clamp(34px,9.4vw,64px)/.98 var(--display);letter-spacing:-.05em;color:var(--gi);text-wrap:balance}',
    '.gx .gf-tally{display:flex;align-items:flex-end;justify-content:center;gap:clamp(18px,5vw,30px);margin:0;max-width:none;font:900 clamp(22px,6.6vw,38px)/.98 var(--display);letter-spacing:-.035em;color:var(--gi);text-align:left}',
    '.gx .gf-tally>b{font-size:clamp(112px,36vw,210px);line-height:.76;letter-spacing:-.075em}.gx .gf-tally b b{font:inherit}',
    '.gx .gf-finish p{max-width:46ch;margin:0;font:600 16px/1.35 var(--body);color:var(--gi)}',
    '.gx .gf-finish p.gf-tally{font:900 clamp(22px,6.6vw,38px)/.98 var(--display);max-width:none}',
    '.gx-pay{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 20px;border-radius:22px;background:#14161A;color:#FFC233!important;font:900 19px/1 var(--display)!important;letter-spacing:-.02em}.gx-pay svg{width:18px;height:18px}',
    '.gx-facts{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:0;padding:0;list-style:none}.gx-facts li{min-width:92px;padding:12px 14px;border-radius:20px;background:var(--soft);color:var(--gi);font:600 14px/1.2 var(--body)}.gx-facts b{display:block;font:900 30px/1 var(--display);letter-spacing:-.04em;margin-bottom:3px}',
    '.gx-met{width:min(100%,620px);text-align:center}.gx-met h3{margin:6px 0 8px;font:800 16px/1.2 var(--body);color:var(--gi)}.gx-met ul{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:0;padding:0;list-style:none}',
    '.gx-met a,.gx-met li>span{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:6px 14px;box-sizing:border-box;border-radius:16px;background:var(--block);color:var(--text);font:700 16px/1.2 var(--body);text-decoration:none}.gx-met a svg{width:16px;height:16px;flex:none}',
    '.gx .gf-acts{display:flex;flex-direction:column;align-items:center;gap:10px;width:100%;margin:0}.gx .gf-acts .btn{width:min(100%,460px)}.gx .gf-acts .btn:first-child{min-height:64px;font-size:24px}.gx .gf-acts .pair{display:flex;gap:10px;width:min(100%,460px)}.gx .gf-acts .pair .btn{flex:1;width:auto;min-height:54px;font-size:18px;padding:8px 12px}',
    /* a right answer: the whole stage goes green for a moment, and petals fall at a good end */
    '.gx.gf-yes{--g:#8BE04E;--g2:#A9EE78}[data-mode="night"] .gx.gf-yes{--g:#2C5A17;--g2:#38701E}.gframe.gx.gf-yes,.gframe.gx.gf-no{animation:none}.gx.gf-no .gx-mid{animation:gx-shake .4s ease-out}',
    '.gx-petals{position:absolute;left:0;top:0;right:0;bottom:0;overflow:hidden;pointer-events:none;z-index:40}.gx-petals i{position:absolute;top:-30px;width:16px;height:22px;border-radius:70% 10% 70% 30%;animation:gx-fall 2.8s linear forwards}',
    '@keyframes gx-pop{0%{transform:scale(1)}45%{transform:scale(1.22)}100%{transform:scale(1)}}@keyframes gx-jump{0%,100%{transform:none}35%{transform:translateY(-16%) rotate(-4deg)}70%{transform:translateY(0) rotate(3deg)}}',
    '@keyframes gx-tilt{0%,100%{transform:none}40%{transform:rotate(-9deg)}}@keyframes gx-shake{0%,100%{transform:none}25%{transform:translateX(-7px)}60%{transform:translateX(6px)}}@keyframes gx-up{from{transform:translateY(46px);opacity:.3}to{transform:none;opacity:1}}',
    '@keyframes gx-fall{to{transform:translate(var(--dx),110vh) rotate(var(--r))}}',
    '@media (prefers-reduced-motion:reduce){.gx,.gx *{animation:none!important;transition:none!important}}html[data-calm] .gx .gx-pal,html[data-calm] .gx-card{animation:none}',
    /* a short screen (a phone on its side): the start page is two columns and the character gives way */
    '@media (max-height:520px) and (min-width:560px){.gm-start{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);column-gap:28px;align-items:center}.gm-start .gx-hero{display:none}.gm-start .gx-foot{position:static;margin:0;padding:0;background:none}.gx .gm-start .gm-name{font-size:36px}.gx .gm-lvl{min-height:46px}.gx .gm-lvls{margin-top:10px}.gx-top{min-height:0;padding:6px 14px 4px}.gx .gf-tally>b{font-size:96px}.gx .gf-finish .gx-pal{display:none}}',
    '@media (max-width:899px) and (max-height:700px){.gm-start .gx-hero{min-height:0;flex:0 1 84px}.gm-start .gx-hero .gx-pal{min-height:0}.gm-start .gm-name{font-size:42px}.gm-start .gf-how{font-size:16px}.gx .gm-lvl{min-height:50px}.gx .gf-finish .gx-pal{height:76px}}',
    /* A TILE ON PLAY: the game's colour, its thing, its character */
    '.gx-cv{position:relative;display:block;width:100%;overflow:hidden;background:var(--comb) 50% 0,radial-gradient(circle at 74% 62%,var(--g2) 0 34%,transparent calc(34% + 1px)),var(--g)}',
    '.gx-cv svg.gx-pr{position:absolute;left:0;top:0;width:100%;height:100%;color:inherit;filter:none}.gx-cv .gx-ch{position:absolute;right:3%;bottom:-3%;height:80%;width:auto;filter:drop-shadow(0 6px 5px rgba(20,22,26,.22))}',
    '.gx-cv text{font-weight:800}'
  ].concat(rules()).join('\n');
  function css() {
    if (D.getElementById('gx-css')) return;
    var s = D.createElement('style'); s.id = 'gx-css'; s.textContent = CSS; D.head.appendChild(s);
  }
  css();

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function svg(d, s) { return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="' + (s || 2.6) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var IC = {
    x: svg('<path d="M6 6l12 12M18 6L6 18"/>'), tick: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 3.4), more: svg('<path d="M9 6l6 6-6 6"/>', 3),
    on: svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9a4.2 4.2 0 010 6M18.6 6.4a8 8 0 010 11.2"/>', 2.2), off: svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16.5 9.5l5 5M21.5 9.5l-5 5"/>', 2.2),
    coin: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.6"/>', 2.4)
  };
  function img(id, mood) { return '<img src="' + who(id, mood) + '" alt="" draggable="false">'; }
  function pal(id, mood) { return '<span class="gx-pal' + (mood ? ' ' + mood : '') + '" data-pal="' + key(id) + '" aria-hidden="true">' + img(id, mood) + '</span>'; }

  /* ------------------------------------------------------------ the frame app.js puts round an engine */
  function frame(g, o) {
    var k = key(g.id);
    return '<div class="gframe gx" id="gframe" data-look="' + k + '">' +
      '<div class="gx-top">' + o.back +
        '<div class="gx-mid"><b class="gx-name"></b><div class="gx-prog"></div></div>' +
        '<button type="button" class="gx-ib gx-snd" data-bz-act="sound" aria-label="' + (o.sound ? 'Turn sound off' : 'Turn sound on') + '">' + (o.sound ? IC.on : IC.off) + '</button>' +
      '</div><div class="gx-body" id="gamehost"></div></div>';
  }

  /* the choices a game asks for before it starts, on the start page and nowhere else:
     g.setup = [{ id, ask, options: [{ id, label, sub, lang }], many }]; three or fewer sit in a row, more open a sheet */
  function setupHTML(list, val) {
    return (list || []).map(function (q) {
      var cur = q.options.filter(function (x) { return x.id === val[q.id]; })[0] || q.options[0];
      if (q.options.length <= 3) return '<div class="gx-seg" role="group" aria-label="' + esc(q.ask) + '">' + q.options.map(function (x) {
        return '<button type="button" data-gmh="set" data-q="' + esc(q.id) + '" data-v="' + esc(x.id) + '" aria-pressed="' + (x === cur) + '">' + label(x) + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</button>'; }).join('') + '</div>';
      return '<button type="button" class="gx-row" data-gmh="ask" data-q="' + esc(q.id) + '" aria-haspopup="dialog"><span>' + esc(q.ask) + '</span><b>' + label(cur) + '</b>' + IC.more + '</button>';
    }).join('');
  }
  function label(x) { return x.lang ? '<span lang="' + esc(x.lang) + '">' + esc(x.label) + '</span>' : esc(x.label); }

  /* THE START PAGE: its name, who you play with, one line on how, the level, and Play */
  function start(g, o) {
    var lv = o.levels, n = o.pick, m = o.met;
    return '<div class="gm-start"><div class="gx-hero">' + pal(g.id) + '</div><div class="gx-st">' +
      '<h1 class="gm-name' + (g.name.length > 11 ? ' long' : '') + '">' + esc(g.name) + '</h1>' +
      '<p class="gf-how">' + esc(o.how) + '</p>' +
      (m && m.of ? '<div class="gx-meter"><p><b>' + m.n + '</b> of ' + m.of + ' ' + esc(m.noun) + '</p><i><u style="width:' + Math.round(100 * m.n / m.of) + '%"></u></i></div>'
        : m && m.n ? '<div class="gx-meter"><p><b>' + m.n + '</b> ' + esc(m.noun) + '</p></div>' : '') +
      setupHTML(o.setup, o.val) + (o.ways || '') +
      (lv ? '<div class="gm-lvls" role="radiogroup" aria-label="Choose your level">' + lv.map(function (t, i) {
          var l = i + 1;
          return '<button type="button" class="gm-lvl' + (l === n ? ' on' : '') + '" role="radio" aria-checked="' + (l === n) + '" data-gmh="lvl" data-l="' + l + '" aria-label="Level ' + l + ': ' + esc(t) + (o.good[l] ? ', done well' : '') + '"><b>' + l + '</b><span>' + esc(t) + '</span>' + (o.good[l] ? IC.tick : '') + '</button>';
        }).join('') + '</div><p class="gm-means" aria-live="polite"><b>Level ' + n + '</b> · ' + esc(lv[n - 1]) + '</p>' : '') +
      '</div><div class="gx-foot"><button type="button" class="btn gm-go" data-gmh="start">Play</button>' +
      '<p class="gm-keys">' + (lv ? 'Keys 1–5 choose a level, Enter plays.' : 'Enter plays.') + '</p>' + (o.note || '') + '</div></div>';
  }

  /* THE END PAGE. It says only what the host saw: how many right first time, what was paid, what is new,
     what to look at again — with a door to each. "Shabash" is the host's call (80%), never this file's. */
  function finish(g, o) {
    var met = function (head, list) {
      return list.length ? '<section class="gx-met"><h3>' + head + '</h3><ul>' + list.map(function (x) {
        var t = x.lang ? '<span lang="' + esc(x.lang) + '">' + esc(x.label) + '</span>' : esc(x.label);
        return '<li>' + (x.door ? '<a href="' + esc(x.door) + '">' + t + IC.more + '</a>' : '<span>' + t + '</span>') + '</li>'; }).join('') + '</ul></section>' : '';
    };
    return '<div class="gf-finish" role="status"><div class="gx-end-main">' + pal(g.id, o.cheer ? 'cheer' : 'think') +
      (o.asked ? '<p class="gf-tally"><b>' + o.right + '</b><span>of ' + o.asked + ' right<br>first time</span></p>' : '') +
      '<h2>' + esc(o.head) + '</h2>' +
      (o.coins ? '<p class="gx-pay">' + IC.coin + '+' + o.coins + ' coins</p>' : '') +
      (o.facts && o.facts.length ? '<ul class="gx-facts">' + o.facts.map(function (f) { return '<li><b>' + esc(f.n) + '</b>' + esc(f.t) + '</li>'; }).join('') + '</ul>' : '') +
      (o.sc != null ? '<p class="gf-score">' + (o.isBest && o.was != null ? '<b>' + o.sc + '</b> — a new best' : 'Your best is <b>' + Math.max(o.sc, o.was || 0) + '</b>') + '</p>' : '') +
      (o.met && o.met.plus ? '<p class="gx-new"><b>' + o.met.plus + ' new</b> · ' + o.met.n + (o.met.of ? ' of ' + o.met.of : '') + ' ' + esc(o.met.noun) + '</p>' : '') +
      (o.practised ? '<p class="gx-prac"><b>What you practised:</b> ' + esc(o.practised) + '</p>' : '') +
      (o.fun ? '<p class="gf-fun">Played for fun — no coins</p>' : '') + (o.unscored ? '<p class="gf-unscored">This round is for exploring — it was not scored, and your level stays.</p>' : '') +
      (o.lvl ? '<p class="gf-lvl">' + esc(o.lvl) + '</p>' : '') + met('Look at these again', o.again || []) + '</div>' +
      '<div class="gx-foot"><div class="gf-acts">' +
        (o.offer ? '<button class="btn gm-up" data-gmh="up" data-l="' + o.offer + '"><span>Try level ' + o.offer + '?<small style="display:block">' + esc(o.offerSays) + '</small></span></button>'
                 : '<button class="btn" id="gfagain" data-gmh="again">Play again</button>') +
        '<div class="pair">' + (o.offer ? '<button class="btn ghost" id="gfagain" data-gmh="again">Play again</button>' : o.levels ? '<button class="btn ghost" data-gmh="menu">Change level</button>' : '') +
        '<button class="btn ghost" data-act="go" data-v="play">Back to Play</button></div></div></div></div>';
  }

  function petals(at) {
    var b = D.createElement('div'), c = ['#FF9F2E', '#FFC233', '#FF7A3D', '#FFD98A', '#E8458C'], h = '', i;
    for (i = 0; i < 26; i++) h += '<i style="left:' + ((i * 37) % 100) + '%;background:' + c[i % 5] + ';animation-delay:' + ((i * 7) % 13) / 10 + 's;--dx:' + (((i * 53) % 90) - 45) + 'px;--r:' + (200 + (i * 97) % 500) + 'deg"></i>';
    b.className = 'gx-petals'; b.setAttribute('aria-hidden', 'true'); b.innerHTML = h; at.appendChild(b);
    setTimeout(function () { b.remove(); }, 4300);
  }

  /* -------------------------------------------------------------------- what an engine holds */
  function make(host, o) {
    o = o || {};
    var fr = o.frame || null, look = key(o.id || ''), open = null, watch = [], offs = [], dead = false;
    var q = function (s) { return fr ? fr.querySelector(s) : null; };
    var on = function (t, e, f, c) { t.addEventListener(e, f, c); offs.push(function () { t.removeEventListener(e, f, c); }); };
    var bar = function () {                                   /* what the open sheet covers */
      var c = open && open.el.querySelector('.gx-card'); return c && !open.ask ? c.getBoundingClientRect().height : 0; };
    var room = function () {
      var r = host.getBoundingClientRect(), top = fr ? q('.gx-top').getBoundingClientRect().height + (parseFloat(D.documentElement.style.getPropertyValue('--gx-ban')) || 0) : Math.max(0, r.top);
      var cs = W.getComputedStyle(host), pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
      return { w: Math.max(200, host.clientWidth - pad), h: Math.max(200, W.innerHeight - top - (parseFloat(cs.paddingBottom) || 0)), sheet: bar() };
    };
    var tell = function () { if (dead) return; var b = bar(); host.classList.toggle('gx-held', !!b); host.style.setProperty('--gx-sheet', b + 'px'); var r = room(); host.style.setProperty('--gx-h', r.h + 'px'); watch.forEach(function (f) { f(r); }); };
    on(W, 'resize', tell);
    function shut() { if (!open) return; var s = open; open = null; clearTimeout(s.t); D.removeEventListener('keydown', s.key, true); D.removeEventListener('visibilitychange', s.vis); s.el.remove(); tell(); }
    /* one sheet at a time. A key still down from the answer never presses it: Enter counts from its own press */
    function sheet(kind, body, next, s) {
      shut(); s = s || {};
      var el = D.createElement('div'), born = Date.now(), done = false;
      el.className = 'gx-sheet' + (s.ask ? ' ask' : ''); el.setAttribute('data-kind', kind); el.innerHTML = '<div class="gx-card"' + (s.ask ? ' role="dialog" aria-modal="true" aria-label="' + esc(s.ask) + '"' : '') + '>' + body + '</div>';
      host.appendChild(el);
      var fin = function (v) { if (done) return; done = true; shut(); if (next && !dead) next(v); };
      open = { el: el, ask: !!s.ask, fin: fin, left: s.ms || 0, at: Date.now() };
      var me = open;
      me.vis = function () { if (!s.ms || open !== me) return; clearTimeout(me.t); if (!D.hidden) me.t = setTimeout(fin, 700); };
      D.addEventListener('visibilitychange', me.vis);
      me.key = function (e) {
        if (open !== me || e.metaKey || e.ctrlKey || e.altKey) return;
        if (s.ask) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fin(null); } return; }
        if (e.key === 'Enter' || e.key === ' ') {
          var t = e.target, link = t && t.closest && t.closest('.gx-sheet a, .gx-top button'); if (link) return;
          e.preventDefault(); e.stopPropagation(); if (!e.repeat && Date.now() - born > 160) fin();
        } else if (!/^(Tab|Shift|Escape)$/.test(e.key)) e.stopPropagation();      /* the board is held */
      };
      D.addEventListener('keydown', me.key, true);
      el.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-gm],[data-opt]');
        if (b && b.hasAttribute('data-opt')) { e.stopPropagation(); fin(b.getAttribute('data-opt')); }
        else if (b) { e.stopPropagation(); fin(); }
        else if (s.ask && e.target === el) fin(null);
        else if (s.ms && !e.target.closest('a')) fin();
      });
      if (s.ms) me.t = setTimeout(fin, s.ms);
      var f = el.querySelector(s.ask ? '[aria-pressed="true"],[data-opt]' : '.gm-aage'); if (f) f.focus({ preventScroll: true });
      tell(); return el;
    }
    function words(kind, h, x) {
      return '<div class="' + (kind === 'miss' ? 'gm-miss' : 'gm-right') + '" role="status"><b>' + h + '</b> <span class="gm-ans">' + (x.answerHTML || (x.lang ? '<span lang="' + esc(x.lang) + '">' + esc(x.answer) + '</span>' : esc(x.answer))) + '</span>' +
        (x.teach || x.teachHTML ? '<p class="gm-teach">' + (x.teachHTML || esc(x.teach)) + '</p>' : '') + (x.src ? '<p class="gm-src">' + esc(x.src) + '</p>' : '') +
        (kind === 'miss' || x.hold ? '<button type="button" class="btn gm-aage" data-gm="aage">Aage →</button>' : '') + '</div>';
    }
    var api = {
      look: look,
      progress: function (i, n, label) {
        var p = q('.gx-prog'); if (!p) return; i = Math.max(0, i | 0); n = Math.max(1, n | 0);
        p.setAttribute('role', 'img'); p.setAttribute('aria-label', label || (Math.min(n, i + 1) + ' of ' + n));
        p.classList.toggle('bar', n > 16);
        p.innerHTML = n > 16 ? '<i style="width:' + Math.round(100 * i / n) + '%"></i>' : new Array(n).join('.').split('.').map(function (_, k) { return '<i class="' + (k < i ? 'd' : k === i ? 'n' : '') + '"></i>'; }).join('');
      },
      title: function (t, sub) { var e = q('.gx-name'); if (e) e.innerHTML = esc(t) + (sub ? ' <small>' + esc(sub) + '</small>' : ''); },
      answers: function (list, x) {
        x = x || {};
        return '<div class="gx-anss ' + (x.cols || '') + '" role="group" aria-label="' + esc(x.label || 'Answers') + '">' + list.map(function (a, i) {
          a = typeof a === 'string' ? { label: a } : a;
          return '<button type="button" class="gx-ans" data-i="' + i + '"' + (a.id != null ? ' data-id="' + esc(a.id) + '"' : '') + '><span class="gx-ans-k" aria-hidden="true">' + (i + 1) + '</span><span class="gx-ans-t"' + (a.lang ? ' lang="' + esc(a.lang) + '"' : '') + '>' + (a.html || esc(a.label)) + (a.sub ? '<small>' + esc(a.sub) + '</small>' : '') + '</span></button>'; }).join('') + '</div>';
      },
      mark: function (el, right, picked) {
        Array.prototype.forEach.call(el.querySelectorAll('.gx-ans'), function (b, i) {
          b.disabled = true; b.classList.add(i === right ? 'right' : i === picked ? 'wrong' : 'dim');
          var k = b.querySelector('.gx-ans-k'); if (i === right) k.innerHTML = IC.tick; else if (i === picked) k.innerHTML = IC.x;
          if (i === right) b.setAttribute('aria-label', b.textContent.trim() + ' — the answer');
        });
      },
      miss: function (x, next) { return sheet('miss', words('miss', x.head || 'Not quite.', x), next); },
      right: function (x, next) { return sheet('right', words('right', x.head || 'Yes!', x), next, x.hold ? {} : { ms: x.ms || (x.teach || x.teachHTML ? 2600 : 1100) }); },
      ask: function (x, pick) {
        return sheet('ask', '<h2>' + esc(x.head) + '</h2><div class="gx-opts ' + (x.cols || '') + '">' + x.options.map(function (a) {
          return '<button type="button" class="gx-opt" data-opt="' + esc(a.id) + '" aria-pressed="' + (a.id === x.now) + '">' + label(a) + (a.sub ? '<small>' + esc(a.sub) + '</small>' : '') + '</button>'; }).join('') + '</div>', pick, { ask: x.head });
      },
      show: function (html, next) { return sheet('info', html, next); },
      shut: shut, busy: function () { return !!open; },
      pal: function (mood) { return pal(look, mood); },
      mood: function (m) {
        Array.prototype.forEach.call((fr || host).querySelectorAll('.gx-pal'), function (p) {
          p.className = 'gx-pal'; void p.offsetWidth; if (m) p.classList.add(m);
          var im = p.querySelector('img'), src = who(p.getAttribute('data-pal'), m); if (im && im.getAttribute('src') !== src) im.src = src; });
      },
      room: room, onRoom: function (f) { watch.push(f); f(room()); }, fit: tell,
      destroy: function () { dead = true; shut(); while (offs.length) offs.pop()(); watch = []; }
    };
    return api;
  }

  /* ------------------------------------------------------------------ the tiles on Play: each game's thing */
  var B = 'var(--block)', I = 'var(--gi)';
  function rr(x, y, w, h, r, f, t) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + f + '"' + (t ? ' transform="' + t + '"' : '') + '/>'; }
  function cc(x, y, r, f, m) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '" ' + (m || '') + '/>'; }
  function tx(x, y, s, t, f, l) { return '<text x="' + x + '" y="' + y + '" font-size="' + s + '" text-anchor="middle" fill="' + (f || I) + '"' + (l ? ' lang="' + l + '" style="font-family:var(--' + { hi: 'deva', ta: 'tamil', pa: 'gurmukhi', bn: 'bengali' }[l] + ')"' : ' style="font-family:var(--display);font-weight:900"') + '>' + t + '</text>'; }
  var INK = '#14161A';
  var PROP = {
    gyanpati: function () { var o = '', i; for (i = 0; i < 5; i++) o += rr(12, 84 - i * 17, 26 + i * 11, 13, 5, i === 4 ? I : B); return o + tx(47, 27, 13, '?', 'var(--g)'); },
    shabd: function () { return rr(10, 14, 60, 26, 10, B) + tx(40, 32.5, 17, 'पानी', 'var(--text,#14161A)', 'hi') + rr(20, 45, 64, 25, 10, 'var(--k1)') + tx(52, 62.5, 15, 'ਪਾਣੀ', INK, 'pa') + rr(8, 75, 72, 25, 10, 'var(--k7)') + tx(44, 91.5, 11, 'தண்ணீர்', INK, 'ta'); },
    naksha: function () { return cc(44, 56, 34, B) + '<circle cx="44" cy="56" r="26" fill="none" stroke="' + I + '" stroke-width="2.5" stroke-dasharray="2 8.2"/><path d="M44 34l8 22-8 22-8-22z" fill="' + I + '"/><path d="M44 34l8 22H36z" fill="#E4572E"/>' + cc(44, 56, 3, B); },
    panchang: function () { var o = '', i, a, b, p = function (d, r) { return (46 + r * Math.cos(d)).toFixed(1) + ' ' + (56 + r * Math.sin(d)).toFixed(1); }, k = ['--k1', '--k2', '--k3', '--k4', '--k5', '--k6', '--k7'];
      for (i = 0; i < 12; i++) { a = i * Math.PI / 6; b = a + Math.PI / 6 - .05; o += '<path d="M' + p(a, 17) + 'L' + p(a, 38) + 'A38 38 0 0 1 ' + p(b, 38) + 'L' + p(b, 17) + 'A17 17 0 0 0 ' + p(a, 17) + '" fill="' + (i === 9 ? I : i % 2 ? B : 'var(' + k[i % 7] + ')') + '"/>'; }
      return o + cc(46, 56, 13, 'var(--k1)') + cc(51, 52.5, 11, 'var(--g)'); },
    kaalnadi: function () { return '<path d="M-6 24C34 8 60 34 40 54S16 90 60 116" fill="none" stroke="' + B + '" stroke-width="24"/><path d="M-6 24C34 8 60 34 40 54S16 90 60 116" fill="none" stroke="var(--g)" stroke-width="2.4" stroke-dasharray="9 8"/>' +
      [[16, 20, 1], [47, 40, 2], [28, 74, 3]].map(function (s) { return cc(s[0], s[1], 11, I) + tx(s[0], s[1] + 4.6, 13, s[2], 'var(--g)'); }).join(''); },
    akshar: function () { return rr(12, 14, 74, 78, 10, '#7A4A22') + rr(18, 20, 62, 66, 5, '#20352E') + tx(34, 46, 24, 'ক', '#FFFDF8', 'bn') + tx(64, 46, 24, 'க', '#FFFDF8', 'ta') + tx(34, 78, 24, 'ਕ', '#FFFDF8', 'pa') + tx(64, 78, 24, 'क', '#FFFDF8', 'hi') + '<path d="M60 92l20 8-20 3z" fill="' + B + '"/>'; },
    katha: function () { return [[10, 26, -8, '--k2', 1], [32, 18, 0, '--k1', 2], [54, 26, 8, '--k7', 3]].map(function (c) { return '<g transform="rotate(' + c[2] + ' ' + (c[0] + 18) + ' 60)">' + rr(c[0], c[1], 37, 56, 7, B) + rr(c[0] + 4, c[1] + 4, 29, 32, 5, 'var(' + c[3] + ')') + tx(c[0] + 18.5, c[1] + 51, 13, c[4], 'var(--text,#14161A)') + '</g>'; }).join(''); },
    rangoli: function () { var o = '', i; for (i = 0; i < 8; i++) o += '<path d="M46 56C36 42 38 26 46 18C54 26 56 42 46 56" fill="' + (i % 2 ? 'var(--k1)' : B) + '" transform="rotate(' + i * 45 + ' 46 56)"/>'; for (i = 0; i < 8; i++) o += cc(46, 13, 3.4, I, 'transform="rotate(' + (i * 45 + 22.5) + ' 46 56)"'); return o + cc(46, 56, 8, '#E4572E'); },
    ludo: function () { return rr(14, 22, 52, 52, 13, B, 'rotate(-12 40 48)') + [[27, 37], [40, 48], [53, 59], [50, 34], [30, 62]].map(function (p) { return cc(p[0], p[1], 5, I, 'transform="rotate(-12 40 48)"'); }).join('') + [['#E4572E', 20], ['#1B9E77', 42], ['#FFC233', 64]].map(function (t) { return cc(t[1], 94, 8, t[0], 'stroke="' + B + '" stroke-width="3"'); }).join(''); },
    carrom: function () { return cc(30, 74, 16, B) + cc(30, 74, 9, 'none', 'stroke="' + I + '" stroke-width="2.4"') + '<path d="M44 60L70 34" stroke="' + I + '" stroke-width="3" stroke-dasharray="3 7" stroke-linecap="round"/>' + [[56, 22, '#D6263B'], [40, 16, INK], [72, 14, '#FFF3D6'], [66, 36, INK], [48, 36, '#FFF3D6']].map(function (p) { return cc(p[0], p[1], 9.5, p[2]) + cc(p[0], p[1], 5, 'none', 'stroke="' + (p[2] === '#FFF3D6' ? '#B98B3E' : '#fff') + '" stroke-opacity=".5" stroke-width="1.6"'); }).join(''); },
    pallanguzhi: function () { var o = rr(6, 26, 84, 58, 20, '#8A5526'), r, c, k; for (r = 0; r < 2; r++) for (c = 0; c < 3; c++) { o += cc(22 + c * 26, 42 + r * 26, 11, '#5B3312'); for (k = 0; k < [3, 5, 2, 4, 1, 3][r * 3 + c]; k++) o += '<ellipse cx="' + (18 + c * 26 + (k % 3) * 4) + '" cy="' + (39 + r * 26 + (k > 2 ? 6 : 0)) + '" rx="3" ry="2.1" fill="#FFF3D6"/>'; } return o; },
    saga: function () { return '<path d="M8 96C40 92 12 62 44 58S52 26 84 22" fill="none" stroke="' + B + '" stroke-width="6" stroke-dasharray="1 13" stroke-linecap="round"/>' + [[10, 95], [43, 58], [80, 23]].map(function (p, i) { return cc(p[0], p[1], 9, i === 2 ? B : I) + (i < 2 ? '<path d="M' + (p[0] - 3.6) + ' ' + p[1] + 'l2.7 2.9 4.8-5.4" stroke="var(--g)" stroke-width="2.4" fill="none" stroke-linecap="round"/>' : ''); }).join(''); },
    gully: function () { return cc(34, 78, 15, '#E4572E') + '<path d="M24 67a15 15 0 0110 25M46 69a15 15 0 00-13 24" stroke="' + B + '" stroke-width="2" fill="none"/>' + [20, 42, 64].map(function (x, i) { return rr(x, 22 + (i === 1 ? -6 : 0), 15, 34, 4, B); }).join(''); },
    geet: function () { return '<path d="M30 80V32l38-8v46" fill="none" stroke="' + I + '" stroke-width="6" stroke-linejoin="round"/>' + '<ellipse cx="21" cy="81" rx="11" ry="8.5" fill="' + I + '"/><ellipse cx="59" cy="71" rx="11" ry="8.5" fill="' + I + '"/>' + cc(16, 34, 4, B) + cc(80, 48, 4, B); }
  };
  function cover(id) {
    var k = key(id);
    return '<span class="gart gx-cv" data-look="' + k + '"><svg class="gx-pr" viewBox="0 0 160 110" preserveAspectRatio="xMinYMid slice" aria-hidden="true">' + (PROP[k] ? PROP[k]() : '') + '</svg><img class="gx-ch" src="' + who(k) + '" alt="" loading="lazy" decoding="async"></span>';
  }

  W.IND_STAGE = { LOOKS: LOOKS, key: key, who: who, frame: frame, start: start, finish: finish, cover: cover, petals: petals, make: make, pal: pal, icon: IC,
    colour: function (id, night) { return LOOKS[key(id)][night ? 2 : 0]; },
    /* what the host handed over, or one of its own for an engine mounted alone */
    use: function (host, opts) { return (opts && opts.stage) || make(host, { id: opts && opts.id }); } };
}());
