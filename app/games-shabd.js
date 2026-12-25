/* Bizzing India — SHABD CHALLENGE: meeting words in the family's own language, with Mithu.

   One language, one child, about ten words, and five little games — a level leads with one of them:

     Suno    hear the word, tap its picture
     Dekho   see the picture, find its word (every word can be heard before it is chosen)
     Jodi    four words and five pictures on one board: match them, and the board sorts itself
     Banao   build the word from its akshars
     Khojo   the whole chest: hear it, and find it among words that look like it

   and Parivaar, the family words, on a drawn family tree that fills with the names a family says.
   Every round ends with all of its words on the board at once: Mithu calls each one.

   Nothing here writes a word, a meaning or a transliteration: every row is a pack's own lexicon
   (bhasha.js, data-bhasha-*), with its own clip. The language is the family's when its pack exists
   (BI.S.tongue); otherwise the child chooses on the start page. Hindi is never assumed to be India.

   THE LEAK RULES
     · the picture or meaning a child is asked for is never written beside the question
     · a word to be found is never heard before the answer when only the picture is given
     · a loanword (ghee, bus) shows no roman letters wherever its English is on the board
   HOUSE RULES: keyboard AND touch; reduced motion and Calm go straight to the end state; a miss
   holds until Aage and goes back to the child's Bhasha review; every word carries its lang, so
   app.css sets it in its own face; Urdu runs right to left.
   Contract: docs/32 and docs/34. One answer() a word, at its first attempt. The last board and a
   second try are never reported. Plain script. */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : null;
  if (!W) return;
  var D = W.document || null;

  /* ==================================================================
     STYLE — everything under .sw-, colours from the stage's tokens.
     A picture is always printed on the same warm card, day and night.
     ================================================================== */
  var CSS = [
    '.sw-wrap{--card:#FFF4E0;position:relative;display:grid;grid-template:auto minmax(0,1fr)/minmax(0,1fr);gap:14px;width:100%;min-width:0;color:var(--gi);font-family:var(--body);-webkit-tap-highlight-color:transparent}',
    '.sw-wrap.sw-wrap:focus,.sw-wrap.sw-wrap:focus-visible{outline:0!important;box-shadow:none}.sw-wrap button{font:inherit;color:inherit;border:0;cursor:pointer;margin:0;touch-action:manipulation}.sw-wrap button:focus-visible{outline:4px solid var(--gi);outline-offset:3px}',
    '.sw-top{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 14px;align-items:end;min-width:0;min-height:0}.sw-main{min-width:0;min-height:0;display:flex;flex-direction:column;gap:12px}',
    '.sw-wrap.wide{grid-template:minmax(0,1fr)/minmax(300px,36%) minmax(0,1fr);gap:32px}.sw-wrap.wide .sw-top{grid-template:minmax(0,1fr) auto/minmax(0,1fr);align-items:stretch;justify-items:center;gap:26px}.sw-wrap.wide .sw-card{order:-1;width:100%;max-height:400px;align-self:end}.sw-wrap.wide:not(.held) .sw-card.pic{height:100%}',
    '.sw-wrap.side{grid-template:minmax(0,1fr)/270px minmax(0,1fr);gap:18px}.sw-wrap.side .sw-top{align-self:stretch;align-items:center;gap:0 6px}',
    '.sw-wrap.none{grid-template:minmax(0,1fr)/minmax(0,1fr)}.sw-wrap.none .sw-top{display:none}',

    /* MITHU: he waits on his perch, and goes to the right card himself */
    '.sw-perch{width:76px;height:138px}.sw-wrap.wide .sw-perch{width:132px;height:238px}.sw-wrap.side .sw-perch{width:62px;height:112px}',
    '.sw-mithu{position:absolute;left:0;top:0;z-index:6;pointer-events:none;transform-origin:0 0;transition:transform .44s cubic-bezier(.3,.8,.35,1)}.sw-mithu span{display:block;height:100%}.sw-mithu img{height:114.286%;width:auto;max-width:none;display:block;margin:-16.13% 0 0 -52.82%}',   /* the picture is a 512 square with Mithu in the part of it 248 wide and 448 tall, from 131,40: the margins put him, not the square, in his box */
    '.sw-mithu span.hop{animation:sw-hop .46s cubic-bezier(.3,.6,.4,1)}@keyframes sw-hop{0%,100%{transform:none}45%{transform:translateY(-34%) rotate(-6deg)}}',
    '.sw-mithu span.say{animation:sw-say .34s ease-in-out 3}@keyframes sw-say{0%,100%{transform:none}50%{transform:rotate(3deg) translateY(-3%)}}',

    /* THE CARD: what Mithu says, or what is shown */
    '.sw-card.sw-card{position:relative;align-self:stretch;min-width:0;min-height:138px;border-radius:30px;background:var(--block);color:var(--text);box-shadow:0 6px 0 var(--edge);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:12px 18px;text-align:center;overflow:visible}',
    '.sw-card:before{content:"";position:absolute;left:-13px;bottom:34px;border:9px solid transparent;border-right:16px solid var(--block);border-left:0}.sw-wrap.wide .sw-card:before{left:50%;bottom:-19px;margin-left:-14px;border:14px solid transparent;border-top:20px solid var(--block);border-bottom:0}',
    '.sw-wrap.away .sw-card:before{display:none}.sw-card.pic,.sw-card.pic:before{--block:var(--card)}.sw-card.pic{color:#14161A}button.sw-card:active{transform:translateY(4px);box-shadow:0 2px 0 var(--edge)}',
    '.sw-card.txt .sw-m{font-size:calc(46px*var(--s,1))}.sw-wrap.wide .sw-card.txt .sw-m{font-size:calc(64px*var(--s,1))}.sw-w{display:block;max-width:100%;font-weight:700;white-space:nowrap}.sw-card .sw-w{font-size:calc(56px*var(--s,1))}.sw-wrap.wide .sw-card .sw-w{font-size:calc(92px*var(--s,1))}.sw-ro{display:block;font:700 calc(20px*var(--s,1))/1.25 var(--body);color:var(--text2)}.sw-wrap.wide .sw-card .sw-ro{font-size:calc(28px*var(--s,1))}.sw-card.pic .sw-ro{color:#4A3B2C}',
    '.sw-m{display:block;font:900 calc(30px*var(--s,1))/1.12 var(--display);letter-spacing:-.03em;text-wrap:balance}.sw-wrap.wide .sw-m{font-size:calc(48px*var(--s,1))}',
    '.sw-spk{position:absolute;right:10px;top:10px;width:44px;height:44px;border-radius:50%;background:var(--soft);display:grid;place-items:center;pointer-events:none}.sw-card .sw-spk{background:var(--btn);color:var(--btn-t)}.sw-spk svg{width:22px;height:22px}',
    '.sw-wave{display:flex;align-items:center;gap:7px;height:76px}.sw-wave i{width:11px;border-radius:7px;background:currentColor;height:30%}.sw-wave i:nth-child(2){height:62%}.sw-wave i:nth-child(3){height:100%}.sw-wave i:nth-child(4){height:52%}.sw-wave i:nth-child(5){height:78%}.sw-wave i:nth-child(6){height:34%}.sw-wrap.wide .sw-wave{height:150px;gap:13px}.sw-wrap.wide .sw-wave i{width:21px;border-radius:12px}',
    '.sw-wave.on i{animation:sw-wave .5s ease-in-out 3 alternate}.sw-wave.on i:nth-child(2n){animation-delay:.12s}@keyframes sw-wave{to{height:22%}}',
    '.sw-pic{display:block;width:100%;flex:1 1 0;min-height:0}.sw-pic svg,.sw-pic img{width:100%;height:100%;display:block;object-fit:contain}',

    /* THE ANSWERS: pictures on cards, or words on blocks */
    '.sw-opts{flex:1 1 0;min-height:0;display:grid;gap:14px;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(0,1fr)}.sw-wrap.side .sw-opts{gap:9px}.sw-wrap.wide .sw-opts{gap:18px}.sw-wrap.wide .sw-opts.n6,.sw-wrap.side .sw-opts.n6{grid-template-columns:repeat(3,minmax(0,1fr))}.sw-wrap.side .sw-opts.pics.n4{grid-template-columns:repeat(4,minmax(0,1fr))}',
    /* a picture to name gets the bigger half of a phone, and its words are big too */
    '.sw-wrap.big.w-dekho:not(.wide):not(.side):not(.held){grid-template-rows:minmax(0,.92fr) minmax(0,1fr)}.sw-wrap.big.w-banao:not(.wide):not(.side):not(.held){grid-template-rows:minmax(0,1fr) auto}.sw-wrap.big.w-banao:not(.wide):not(.side) .sw-tray{flex:none;max-height:none;grid-auto-rows:clamp(76px,16.5vh,190px)}.sw-wrap.big.w-banao:not(.wide):not(.side) .sw-slot{height:clamp(72px,12vh,130px)}.sw-wrap.w-dekho .sw-opt .sw-w,.sw-wrap.w-khojo .sw-opt .sw-w{font-size:calc(46px*var(--s,1))}.sw-wrap.wide.w-dekho .sw-opt .sw-w,.sw-wrap.wide.w-khojo .sw-opt .sw-w{font-size:calc(68px*var(--s,1))}.sw-wrap.wide.w-dekho .sw-opt .sw-ro{font-size:22px}',
    '.sw-cell{position:relative;min-width:0;min-height:0;display:flex}.sw-opt.sw-opt{position:relative;flex:1;min-width:0;min-height:0;width:100%;height:100%;border-radius:26px;background:var(--block);color:var(--text);box-shadow:0 6px 0 var(--edge);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px 10px;overflow:hidden;text-align:center;transition:transform .12s,opacity .2s}',
    '.sw-opt.sw-opt.pic{background:var(--card);color:#14161A;padding:4%}.sw-opt:active:not([disabled]){transform:translateY(5px);box-shadow:0 1px 0 var(--edge)}.sw-opt[disabled]{cursor:default}',
    '.sw-opt .sw-w{font-size:calc(38px*var(--s,1))}.sw-opt .sw-ro{font-size:calc(17px*var(--s,1))}.sw-wrap.wide .sw-opt .sw-w{font-size:calc(58px*var(--s,1))}.sw-wrap.wide .sw-opt .sw-ro{font-size:calc(22px*var(--s,1))}.sw-opt .sw-m{font-size:calc(23px*var(--s,1));font-weight:800;letter-spacing:-.02em}.sw-wrap.wide .sw-opt .sw-m{font-size:calc(32px*var(--s,1))}',
    '.sw-mini.sw-mini{position:absolute;right:7px;top:7px;z-index:2;width:44px;height:44px;border-radius:50%;background:var(--soft);display:grid;place-items:center}.sw-mini svg{width:21px;height:21px;color:var(--text)}.sw-cell.hear .sw-opt{padding-top:26px}.told .sw-mini{display:none}',
    '.sw-n{display:none}@media (hover:hover) and (min-width:760px){.sw-n{position:absolute;left:10px;top:10px;z-index:2;min-width:28px;height:28px;border-radius:9px;background:rgba(20,22,26,.1);color:inherit;display:grid;place-items:center;font:900 15px/1 var(--display)}}',
    '.sw-opt.right.sw-opt{background:var(--ok);color:var(--ok-t);opacity:1}.sw-opt.wrong.sw-opt{background:var(--no-soft);color:var(--text);opacity:1}.sw-opt.pic.right{box-shadow:0 0 0 6px var(--ok)}.sw-opt.dim{opacity:.3}.sw-opt.right .sw-ro,.sw-opt.right .sw-m{color:inherit}',
    /* a right answer turns the whole stage green: what was right stands out of it */
    '.sw-wrap.yes .sw-opt.right.sw-opt{background:#FFFDF8;color:#14161A;box-shadow:0 7px 0 rgba(20,60,10,.35)}.sw-wrap.yes .sw-opt.right .sw-ro{color:#4A3B2C}',
    '.sw-cap{display:none;flex:none;max-width:100%}.told .sw-opt.right .sw-cap,.sw-opt.wrong .sw-cap,.sw-opt.open .sw-cap{display:block}.sw-opt.pic .sw-cap .sw-w{font-size:calc(30px*var(--s,1))}.sw-wrap.wide .sw-opt.pic .sw-cap .sw-w{font-size:calc(42px*var(--s,1))}.sw-opt.pic .sw-cap .sw-ro{color:inherit;font-size:16px}',

    /* JODI: words one side, pictures the other; a match slides across to its word */
    '.sw-pairs{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1.06fr) minmax(0,1fr);grid-template-rows:repeat(5,minmax(0,1fr));gap:11px 16px}.sw-wrap.wide .sw-pairs,.sw-wrap.side .sw-pairs{grid-template:repeat(2,minmax(0,1fr))/repeat(5,minmax(0,1fr));gap:22px 16px}.sw-wrap.side .sw-pairs{gap:12px 9px}',
    '.sw-home{position:relative;display:flex;align-items:flex-end;justify-content:flex-start;gap:8px;min-width:0;min-height:0}.sw-home .sw-perch{height:100%;width:auto;aspect-ratio:248/448;flex:none}.sw-home p{margin:0;align-self:center;font:900 19px/1.08 var(--display);letter-spacing:-.03em}.sw-wrap.wide .sw-home{flex-direction:column;align-items:center;justify-content:flex-end}.sw-wrap.wide .sw-home .sw-perch{height:auto;flex:1;min-height:0}.sw-wrap.wide .sw-home p{font-size:25px;text-align:center;align-self:auto}.sw-wrap.side .sw-home p{font-size:15px}',
    '.sw-pairs .sw-opt{transition:transform .42s cubic-bezier(.3,.8,.35,1),opacity .2s;padding:5px 9px}.sw-pairs .sw-opt.pic{padding:5px}.sw-pairs .sw-opt.on{background:var(--btn);color:var(--btn-t);box-shadow:0 6px 0 var(--edge)}.sw-pairs .sw-opt.on .sw-ro{color:inherit}.sw-pairs .sw-opt.pic.on{background:var(--card);color:#14161A;box-shadow:0 0 0 6px var(--gi)}',
    '.sw-pairs .sw-opt.got{background:#FFFDF8;color:#14161A;box-shadow:0 0 0 5px var(--ok-s,#5BB52F)}.sw-pairs .sw-opt.got .sw-ro{color:#4A3B2C}.sw-pairs .sw-opt.told2{box-shadow:0 0 0 5px var(--soft)}.sw-pairs .sw-opt.left{opacity:.35}.sw-pairs .sw-opt .sw-w{font-size:calc(33px*var(--s,1))}.sw-wrap.wide .sw-pairs .sw-opt .sw-w{font-size:calc(46px*var(--s,1))}.sw-pairs .sw-opt .sw-m{font-size:calc(19px*var(--s,1))}.sw-wrap.wide .sw-pairs .sw-opt .sw-m{font-size:calc(25px*var(--s,1))}',

    /* BANAO: places for the akshars, and the akshars */
    '.sw-slots{flex:0 0 auto;display:flex;justify-content:center;gap:9px;min-height:104px}.sw-slot.sw-slot{position:relative;flex:0 1 112px;min-width:0;height:104px;border-radius:22px;background:var(--soft);box-shadow:0 0 0 3px var(--gi) inset;display:grid;place-items:center;padding:0}.sw-slot.now{background:var(--block);color:var(--text)}.sw-slot.full{background:var(--block);color:var(--text);box-shadow:0 6px 0 var(--edge)}.sw-slot .sw-w,.sw-ak .sw-w{font-size:calc(42px*var(--s,1))}',
    '.sw-tray{flex:1 1 0;min-height:0;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));grid-auto-rows:minmax(56px,1fr);gap:12px;align-content:center;max-height:440px}.sw-tray>*{grid-column:span 2}.sw-tray.n4>*{grid-column:span 3}.sw-tray.n5>:nth-child(4){grid-column:2/4}.sw-tray.n7,.sw-tray.n8{grid-template-columns:repeat(8,minmax(0,1fr))}.sw-tray.n7>:nth-child(5){grid-column:2/4}.sw-wrap.wide .sw-tray.n4,.sw-wrap.side .sw-tray.n4{grid-template-columns:repeat(12,minmax(0,1fr));max-height:180px}.sw-wrap.wide .sw-tray.n5,.sw-wrap.side .sw-tray.n5{grid-template-columns:repeat(10,minmax(0,1fr));max-height:180px}.sw-wrap.wide .sw-tray.n5>*,.sw-wrap.side .sw-tray.n5>*{grid-column:span 2}.sw-ak.sw-ak{position:relative;border-radius:24px;background:var(--block);color:var(--text);box-shadow:0 6px 0 var(--edge);display:grid;place-items:center;padding:4px;overflow:hidden}.sw-ak[disabled]{background:var(--soft);box-shadow:none}.sw-ak[disabled] .sw-w,.sw-ak[disabled] .sw-n{visibility:hidden}.sw-ak:active:not([disabled]){transform:translateY(5px)}',
    '.sw-wrap.wide .sw-slot{flex-basis:170px;height:150px}.sw-wrap.wide .sw-slots{min-height:150px;gap:14px}.sw-wrap.wide .sw-slot .sw-w,.sw-wrap.wide .sw-ak .sw-w{font-size:calc(66px*var(--s,1))}.sw-wrap.wide .sw-main{justify-content:center;gap:26px}.sw-wrap.side .sw-slot{height:78px}.sw-wrap.side .sw-slots{min-height:78px}.sw-wrap.side .sw-tray{grid-auto-rows:minmax(52px,1fr);gap:9px}',
    '.sw-whole.sw-whole{flex:0 1 300px;width:100%;min-height:104px;border-radius:26px;background:#FFFDF8;color:#14161A;box-shadow:0 7px 0 rgba(20,60,10,.35);display:grid;place-items:center;padding:6px 14px;text-align:center}.sw-whole .sw-w{font-size:calc(82px*var(--s,1))}.sw-whole .sw-ro{font-size:26px}.sw-wrap.wide .sw-whole .sw-w{font-size:calc(96px*var(--s,1))}.sw-whole .sw-ro{color:#4A3B2C}.sw-wrap.held:not(.wide) .sw-tray{display:none}',
    '.sw-slot.bad{background:var(--no-soft);color:var(--text)}',

    /* THE LAST BOARD: every word of the round */
    '.sw-all{flex:1;min-height:0;display:grid;gap:10px;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(0,1fr)}.sw-wrap.wide .sw-all{grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.sw-wrap.side .sw-all{grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.sw-wrap.wide .sw-all.n10{grid-template-columns:repeat(2,minmax(0,1fr))}.sw-wrap.side .sw-all.n10{grid-template-columns:repeat(5,minmax(0,1fr))}.sw-wrap.side .sw-all.n10 .sw-opt.row{flex-direction:column}.sw-wrap.side .sw-all.n10 .sw-opt.row .sw-pic{flex:1 1 0;height:auto;width:100%}.sw-wrap.side .sw-all.n10 .sw-opt.row .sw-bd{flex:0 0 auto;width:100%}.sw-all .sw-opt{border-radius:20px;padding:4px 8px}.sw-all .sw-opt.row{flex-direction:row;gap:6px}.sw-all .sw-opt.row .sw-pic{flex:0 1 44%;height:88%}.sw-all .sw-opt.row .sw-bd{flex:1;min-width:0}',
    '.sw-all .sw-opt .sw-w{font-size:calc(29px*var(--s,1))}.sw-wrap.wide .sw-all .sw-opt .sw-w{font-size:calc(40px*var(--s,1))}.sw-all .sw-opt .sw-ro,.sw-all .sw-opt .sw-m{font-size:max(13px,calc(15px*var(--s,1)));letter-spacing:0}.sw-all .sw-opt.got{background:var(--ok);color:var(--ok-t);box-shadow:none}.sw-all .sw-opt.got .sw-ro,.sw-all .sw-opt.got .sw-m{color:inherit}.sw-opt.shake,.sw-per.shake{animation:sw-shake .34s}@keyframes sw-shake{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}.sw-per.glow .sw-dsc{stroke:var(--gi);stroke-width:6;fill:#FFC233}.sw-per.glow .sw-fc{animation:sw-pulse .7s ease-in-out infinite alternate}@keyframes sw-pulse{from{transform:scale(.94)}to{transform:scale(1.06)}}.sw-opt.glow{animation:sw-glow .7s ease-in-out infinite alternate}@keyframes sw-glow{from{box-shadow:0 0 0 0 var(--gi)}to{box-shadow:0 0 0 9px var(--gi)}}',
    '.sw-wrap.still .sw-opt.glow{box-shadow:0 0 0 8px var(--gi)}.sw-wrap.w-all .sw-card,.sw-wrap.w-tree .sw-card{min-height:104px}.sw-wrap.w-all:not(.wide) .sw-wave{height:52px}.sw-wrap.w-all:not(.wide) .sw-perch,.sw-wrap.w-tree:not(.wide) .sw-perch{width:58px;height:104px}',

    /* Parivaar: a family tree, father's side and mother's side, and you */
    '.sw-tree{flex:1;min-height:0;display:grid;grid-template:minmax(0,3.05fr) minmax(0,1fr)/repeat(2,minmax(0,1fr));gap:9px}.sw-half{position:relative;min-width:0;min-height:0;border-radius:24px;background:var(--soft);display:grid;grid-template-rows:auto repeat(3,minmax(0,1fr));padding:7px 3px 4px}.sw-half h3{margin:0;font:900 15px/1.2 var(--display);letter-spacing:-.02em;text-align:center;color:var(--gi)}.sw-half:after{content:"";position:absolute;left:50%;top:24%;bottom:14%;width:6px;margin-left:-3px;border-radius:3px;background:var(--g);opacity:.75}',
    '.sw-row{position:relative;z-index:1;display:flex;justify-content:center;min-height:0;min-width:0}.sw-kids{grid-column:1/3;position:relative;display:flex;justify-content:center;border-radius:24px;background:var(--soft);padding:4px 3px;min-height:0}',
    '.sw-per.sw-per{position:relative;flex:1 1 0;max-width:132px;min-width:0;min-height:0;background:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:0 1px;color:var(--gi)}.sw-dsc{fill:var(--card);stroke:none}.sw-fc{flex:1 1 0;min-height:0;width:100%;max-height:118px}.sw-fc svg{width:100%;height:100%;display:block}.sw-pic .sw-dsc{fill:none}.sw-per:active:not([disabled]) .sw-fc{transform:translateY(3px)}',
    '.sw-rel{flex:none;font:700 13px/1.06 var(--body);text-align:center;max-width:100%}.sw-per .sw-tag{flex:none;max-width:100%;padding:0 7px;border-radius:9px;background:#14161A;color:#FFFDF8;font-size:15px;line-height:1.5;font-weight:700;white-space:nowrap}.sw-per.me{pointer-events:none}.sw-per.me .sw-rel{font-weight:900}.sw-per.right .sw-dsc{stroke:var(--ok-s,#3F9A1B);stroke-width:6}.sw-wrap.yes .sw-per.right .sw-dsc{stroke:#14161A}.sw-per.wrong .sw-dsc{stroke:var(--no);stroke-width:6}.told .sw-per.dim{opacity:.34}.sw-per.dim{transition:opacity .2s}',
    '.sw-wrap.wide .sw-tree{grid-template-rows:minmax(0,3.1fr) minmax(0,1fr);gap:14px}.sw-wrap.wide .sw-half h3{font-size:20px}.sw-wrap.wide .sw-rel{font-size:15px}.sw-wrap.wide .sw-per .sw-tag{font-size:19px}.sw-wrap.side .sw-tree{grid-template:minmax(0,1fr)/repeat(2,minmax(0,1fr)) 104px}.sw-wrap.side .sw-kids{grid-column:auto;flex-direction:column}.sw-wrap.side .sw-per{flex-direction:row}.sw-wrap.side .sw-half .sw-rel{display:none}.sw-wrap.side .sw-fc{height:100%;flex:0 1 62px}.sw-wrap.side .sw-kids .sw-rel{flex:1}',
    '.sw-pick{flex:0 0 auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:74px;gap:9px}.sw-wrap.wide .sw-pick{grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:104px}.sw-pick .sw-opt .sw-w{font-size:calc(28px*var(--s,1))}.sw-wrap.wide .sw-pick .sw-opt .sw-w{font-size:calc(38px*var(--s,1))}.sw-wrap.wide .sw-pick .sw-opt .sw-ro{font-size:18px}.sw-wrap.wide .sw-pick .sw-cell.hear .sw-opt{padding:2px 46px 2px 42px}.sw-pick .sw-cell.hear .sw-opt{padding:2px 50px 2px 10px}.sw-pick .sw-mini{top:15px}.sw-pick .sw-opt .sw-ro{font-size:15px}.sw-wrap.side .sw-pick{grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:60px}.sw-wrap.held .sw-pick .sw-opt.dim{opacity:.2}',

    '.sw-wrap.low .sw-card{min-height:96px;padding:6px 14px}.sw-wrap.low .sw-perch{width:56px;height:100px}.sw-wrap.low .sw-card .sw-w{font-size:calc(42px*var(--s,1))}.sw-wrap.low{gap:9px}.sw-wrap.low .sw-opts{gap:9px}.sw-wrap.low .sw-slot{height:76px}.sw-wrap.low .sw-slots{min-height:76px}.sw-wrap.low .sw-pick{grid-auto-rows:60px}.sw-wrap.low .sw-pick .sw-mini{top:8px}',
    '.sw-wrap.held:not(.wide):not(.side) .sw-card{min-height:64px;padding:4px 14px}.sw-wrap.held:not(.wide):not(.side) .sw-perch{width:44px;height:78px}.sw-wrap.held:not(.wide):not(.side) .sw-card .sw-w{font-size:calc(30px*var(--s,1))}.sw-wrap.held:not(.wide):not(.side) .sw-opts .sw-cell.gone{display:none}.sw-wrap.held:not(.wide):not(.side) .sw-opts{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}.sw-wrap.held .sw-pairs{gap:6px 12px}.sw-wrap.held .sw-card{align-self:start}.sw-wrap.wide.held .sw-card{max-height:none}.sw-wrap.held:not(.wide) .sw-pick .sw-cell.gone{display:none}.sw-wrap.held .sw-pick .sw-cap{display:none}',
    /* a miss on a small phone: only the person asked for and the one tapped stay, and they stay big */
    /* a tablet held upright has room for bigger letters */
    '.sw-wrap.roomy .sw-card .sw-w{font-size:calc(76px*var(--s,1))}.sw-wrap.roomy .sw-card .sw-ro{font-size:26px}.sw-wrap.roomy .sw-opt .sw-w{font-size:calc(62px*var(--s,1))}.sw-wrap.roomy .sw-opt .sw-ro{font-size:21px}.sw-wrap.roomy .sw-opt .sw-m{font-size:calc(28px*var(--s,1))}.sw-wrap.roomy .sw-ak .sw-w,.sw-wrap.roomy .sw-slot .sw-w{font-size:calc(66px*var(--s,1))}.sw-wrap.roomy .sw-all .sw-opt .sw-w{font-size:calc(44px*var(--s,1))}.sw-wrap.roomy .sw-all .sw-opt .sw-ro,.sw-wrap.roomy .sw-all .sw-opt .sw-m{font-size:calc(19px*var(--s,1))}.sw-wrap.roomy .sw-pick .sw-opt .sw-w{font-size:calc(34px*var(--s,1))}.sw-wrap.roomy .sw-pick .sw-opt .sw-ro{font-size:16px}.sw-wrap.roomy .sw-home p{font-size:22px}.sw-wrap.roomy .sw-fc{max-height:172px}.sw-wrap.roomy .sw-pick{grid-auto-rows:98px}.sw-wrap.roomy .sw-pick .sw-mini{top:27px}.sw-wrap.roomy .sw-tray{max-height:620px}.sw-wrap.roomy .sw-slot{height:130px}.sw-wrap.roomy .sw-slots{min-height:130px}.sw-wrap.roomy .sw-half h3{font-size:19px}.sw-wrap.roomy .sw-rel{font-size:15px}.sw-wrap.roomy .sw-per .sw-tag{font-size:19px}',
    '.sw-wrap.fold .sw-tree{display:flex}.sw-wrap.fold .sw-half,.sw-wrap.fold .sw-kids{flex:1;display:flex}.sw-wrap.fold .sw-half{flex-direction:column}.sw-wrap.fold .sw-half:after{display:none}.sw-wrap.fold .sw-row{flex:1}.sw-wrap.fold .sw-kids{padding-top:12px}.sw-wrap.fold .sw-per.dim,.sw-wrap.fold .void{display:none}',
    /* …and on a phone held sideways only a strip is left above the sheet: the right card and the tapped one */
    '.sw-wrap.side.held .sw-ro,.sw-wrap.side.held .sw-cap,.sw-wrap.side.held .sw-home,.sw-wrap.side.held .sw-half h3,.sw-wrap.side.held .sw-cell.gone,.sw-wrap.side.held .sw-pairs .sw-opt:not(.right):not(.wrong),.sw-wrap.side.held .sw-spk,.sw-wrap.side.held .sw-tray{display:none}.sw-wrap.side.held .sw-perch{height:60px;width:34px;min-height:0}.sw-wrap.side.held .sw-top{min-height:0}.sw-wrap.side.held .sw-card{min-height:0;height:100%;max-height:78px;padding:2px 12px}.sw-wrap.side.held .sw-card .sw-m{font-size:calc(24px*var(--s,1))}.sw-wrap.low.held .sw-pick{grid-auto-rows:52px}.sw-wrap.low.held .sw-home p{display:none}.sw-wrap.rtl:not(.wide) .sw-mini{right:auto;left:8px}.sw-wrap.rtl:not(.wide) .sw-pick .sw-cell.hear .sw-opt{padding:2px 10px 2px 50px}.sw-wrap.side.held .sw-card .sw-w{font-size:calc(34px*var(--s,1))}.sw-wrap.side.held .sw-opts{grid-template:minmax(0,1fr)/none;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}.sw-wrap.side.held .sw-pairs{display:flex}.sw-wrap.side.held .sw-pairs .sw-opt{flex:1}.sw-wrap.side.held .sw-opt{padding:3px 12px}.sw-wrap.side.held .sw-kids{flex-direction:row;padding:3px}.sw-wrap.side.held .sw-half{padding:3px}.sw-wrap.side.held .sw-slots{min-height:0;height:100%}.sw-wrap.side.held .sw-slot{height:min(72px,100%)}.sw-wrap.side.held.w-tree .sw-main{flex-direction:row}.sw-wrap.side.held .sw-pick{flex:1;display:flex}.sw-wrap.side.held .sw-pick .sw-cell{flex:1}',
    '.sw-hand{position:absolute;z-index:9;width:58px;height:58px;pointer-events:none;animation:sw-hand 3s ease-in-out 2 both}@keyframes sw-hand{0%{opacity:0;transform:translate(0,40px)}15%{opacity:1;transform:none}30%{transform:translateY(10px) scale(.92)}42%{transform:none}70%{opacity:1;transform:translate(var(--hx),0)}100%{opacity:0;transform:translate(var(--hx),30px)}}',
    '.sw-wrap.still *{animation:none!important;transition:none!important}@media (prefers-reduced-motion:reduce){.sw-wrap *{animation:none!important;transition:none!important}}'
  ].join('');
  function injectCSS() {
    if (!D || D.getElementById('sw-css')) return;
    var s = D.createElement('style');
    s.id = 'sw-css';
    s.appendChild(D.createTextNode(CSS));
    (D.head || D.documentElement).appendChild(s);
  }

  /* ==================================================================
     SMALL HELPERS
     ================================================================== */

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function one(a) { return a[Math.floor(Math.random() * a.length)]; }
  function detached(host) {
    return !!(D && D.body && host && host.nodeType === 1 && !D.body.contains(host));
  }
  function scope() {
    var timers = [], offs = [], dead = false;
    return {
      get dead() { return dead; },
      later: function (fn, ms) {
        if (dead) return 0;
        var t = W.setTimeout(function () { if (!dead) fn(); }, ms);
        timers.push(t); return t;
      },
      on: function (target, type, fn) {
        if (!target || !target.addEventListener) return;
        target.addEventListener(type, fn, false);
        offs.push(function () { target.removeEventListener(type, fn, false); });
      },
      kill: function () {
        if (dead) return;
        dead = true;
        for (var i = 0; i < timers.length; i++) W.clearTimeout(timers[i]);
        for (var j = 0; j < offs.length; j++) { try { offs[j](); } catch (e) {} }
        timers = []; offs = [];
      }
    };
  }

  /* ==================================================================
     PACKS — which languages this stall can deal from
     ================================================================== */

  /* Display order for the chips. Anything registered in IND_PACKS that is
     not named here still shows, appended — a tenth pack is a data change
     in bhasha land, never an edit here. */
  var PACK_ORDER = ['hi', 'pa', 'bn', 'mr', 'te', 'ta', 'gu', 'kn', 'ur'];

  function packIds() {
    var P = W.IND_PACKS || {}, out = [], i, k;
    for (i = 0; i < PACK_ORDER.length; i++) if (P[PACK_ORDER[i]]) out.push(PACK_ORDER[i]);
    for (k in P) if (P.hasOwnProperty(k) && out.indexOf(k) < 0) out.push(k);
    return out;
  }
  function packOf(id) { return (W.IND_PACKS || {})[id] || null; }
  function packNative(p) { return (p.name && p.name.native) || p.id; }
  function packEn(p) { return (p.name && p.name.en) || p.id; }
  /* Pack ids double as BCP-47 codes for all nine packs — that is what the
     :lang() rules in app.css key on, so the lang attribute is just the id. */
  function packLang(p) { return p.id; }
  function packDirAttr(p) {
    var s = W.IND_SCRIPTS && W.IND_SCRIPTS[p.script];
    return (s && s.direction === 'rtl') ? ' dir="rtl"' : '';
  }

  /* The family's tongue, if the app knows it AND a pack exists for it.
     data-tongue.js maps tongue → pack (Malayalam etc. have no pack yet). */
  function tonguePackId() {
    var tid = W.BI && W.BI.S && W.BI.S.tongue;
    if (!tid) return null;
    var t = W.IND_TONGUE && W.IND_TONGUE.get ? W.IND_TONGUE.get(tid) : null;
    var pid = (t && t.pack) || tid;
    return packOf(pid) ? pid : null;
  }

  /* ==================================================================
     THE VOICE — the word's own clip (voice/<key>.mp3), and the device's
     voice in the pack's language where a clip will not play
     ================================================================== */

  var audioEl = null, onSay = null;
  function muted() { try { return !!(W.IND_AUDIO && W.IND_AUDIO.state && W.IND_AUDIO.state.muted); } catch (e) { return false; } }
  function hushAudio() {
    if (audioEl) { try { audioEl.pause(); } catch (e) {} audioEl = null; }
    try { if (W.speechSynthesis) W.speechSynthesis.cancel(); } catch (e) {}
  }
  function sayEntry(entry, pack) {
    if (!entry) return;
    hushAudio();
    if (onSay) onSay(entry);
    /* the one mute holds here too: a muted app starts no audio at all (games spec §1.5) */
    if (muted()) return;
    function tts() {
      try {
        if (W.speechSynthesis && W.SpeechSynthesisUtterance) {
          var u = new W.SpeechSynthesisUtterance(entry.word);
          u.lang = packLang(pack) + '-IN';
          u.rate = 0.8;   /* a word being taught, not narration */
          W.speechSynthesis.speak(u);
        }
      } catch (e) {}
    }
    var key = entry.audio;
    if (W.IND_BHASHA && W.IND_BHASHA.audioFor) key = W.IND_BHASHA.audioFor(key, pack);
    if (!key) return tts();
    try {
      /* stamped so a re-recorded clip actually reaches a returning child */
      var a = new W.Audio('voice/' + key + '.mp3?v=' + (W.IND_BUILD || '1'));
      audioEl = a;
      a.onerror = tts;
      /* the music steps back while the word is said (ducking, as the app's own voice does) */
      if (W.IND_AUDIO && W.IND_AUDIO.duck) {
        W.IND_AUDIO.duck(true);
        var undk = function () { try { W.IND_AUDIO.duck(false); } catch (e) {} };
        a.addEventListener('ended', undk); a.addEventListener('pause', undk); a.addEventListener('error', undk);
      }
      var p = a.play();
      if (p && p.catch) p.catch(function () { /* autoplay gate — Mithu's card says it again on a tap */ });
    } catch (e) { tts(); }
  }

  /* ==================================================================
     PICTURES. A word is only ever shown as a picture when the app holds a
     drawing of exactly that meaning: the painted tales animals, the city
     kit, a dab of paint for a colour, dots for a number, and the drawings
     below. A gloss that names two things (sun and sunshine, ox and bull)
     gets no picture rather than a guess. Keyed by the gloss's head word
     ("lion — the Gir lion" → lion), so another pack with the same meaning
     is pictured with no edit here.
     ================================================================== */

  var PIC_IMG = {
    elephant: 'art/pt_elephant.png', lion: 'art/av/sm/pt_lion.webp', monkey: 'art/av/sm/pt_monkey.webp',
    crow: 'art/av/sm/pt_crow.webp', tortoise: 'art/av/sm/pt_tortoise.webp', rabbit: 'art/av/sm/pt_rabbit.webp',
    mouse: 'art/av/sm/pt_mouse.webp', deer: 'art/pt_deer.png', crocodile: 'art/pt_crocodile.png',
    peacock: 'art/av/sm/mor.webp', parrot: 'art/mithu.webp',
    cow: 'art/kit/an-cow/0.png', horse: 'art/kit/an-horse/0.png', camel: 'art/kit/an-camel/0.png',
    goat: 'art/kit/an-goat/0.png', buffalo: 'art/kit/an-buffalo/0.png', dog: 'art/kit/an-dog/3.png',
    tree: 'art/kit/tr-mango/1.png', boat: 'art/kit/vh-boat-river/0.png'
  };
  var PIC_SWATCH = {
    red: '#D3302A', blue: '#2F5FD0', green: '#2E9A4A', yellow: '#F2C21B', black: '#1B1B1B', white: '#FFFFFF',
    pink: '#F28DBB', purple: '#7D3FB8', brown: '#7B4A26', orange: '#F07D1A', grey: '#8A8A8A', gray: '#8A8A8A'
  };
  var NUM_WORD = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  /* the same thing said another way in a gloss: drawn once, so the two can never both be on a board */
  var SAME = { home: 'house', 'cooked rice': 'rice', shoes: 'shoe', 'railway train': 'train', 'oil lamp': 'diya', spectacles: 'glasses', bicycle: 'bicycle', cycle: 'bicycle' };

  function lowEn(e) { return String(e.en || '').toLowerCase(); }
  /* "lion — the Gir lion" → "lion"; "orange (the colour)" → "orange"; "wind, air" → "wind" */
  function glossHead(entry) {
    return lowEn(entry).split(/\s+[—–(]|,|;/)[0].replace(/[^a-z ]/g, '').trim();
  }
  /* the meaning, short enough for a card: what stands before the first dash */
  function gloss(entry) { return String(entry.en || '').split(/\s+[—–]\s+/)[0]; }
  function upper(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  /* ==================================================================
     DRAWINGS — the app's own, drawn in code for this game: one flat, solid,
     outlined picture for each everyday thing the packs name. Keyed by the
     gloss's head word, so a pack with the same meaning is pictured with no
     edit here. A word with two readings (ox and bull) has no drawing.
     p = path · c = circle · e = ellipse · r = rounded box · l = a line
     ================================================================== */
  var K = '#3A2A1E';
  function p(d, f, w) { return '<path d="' + d + '" fill="' + (f || 'none') + '"' + (w === 0 ? ' stroke="none"' : w ? ' stroke-width="' + w + '"' : '') + '/>'; }
  function l(d, s, w) { return '<path d="' + d + '" fill="none" stroke="' + (s || K) + '" stroke-width="' + (w || 3.4) + '"/>'; }
  function c(x, y, r, f, w) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"' + (w === 0 ? ' stroke="none"' : '') + '/>'; }
  function e(x, y, a, b, f, w, t) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + f + '"' + (w === 0 ? ' stroke="none"' : '') + (t ? ' transform="rotate(' + t + ' ' + x + ' ' + y + ')"' : '') + '/>'; }
  function r(x, y, w, h, q, f, s, t) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + q + '" fill="' + f + '"' + (s === 0 ? ' stroke="none"' : '') + (t ? ' transform="rotate(' + t + ' ' + (x + w / 2) + ' ' + (y + h / 2) + ')"' : '') + '/>'; }
  var SK = '#D99A6C', GR = '#5DB34A', GD = '#2F8A3E', RD = '#E4472E', BL = '#4AA8E8', YE = '#FFC933', OR = '#FF9A2E', BR = '#A86A38', WH = '#FFFDF6', PK = '#F58FA8', GY = '#C9D1D6';
  function wheel(x, y, q) { return c(x, y, q, '#33373D') + c(x, y, q * .45, GY); }
  function bowl(top, f) { return top + p('M12 52h76c0 22-16 36-38 36S12 74 12 52z', f || BL) + l('M20 63c14 5 46 5 60 0', WH, 3); }
  function steam(x) { return l('M' + x + ' 26c-6-6 6-9 0-16', '#8A7B6C', 3.4); }
  var DRAW = {
    apple: function () { return p('M50 36C40 24 14 26 14 54c0 22 15 38 25 37 5-1 6-2 11-2s6 1 11 2c10 1 25-15 25-37 0-28-26-30-36-18z', RD) + l('M50 36c-1-11 2-17 7-22', '#7A4A22', 5) + p('M56 24c5-13 18-14 26-12-1 12-13 19-26 12z', GR) + l('M26 48c2-7 6-10 11-10', '#FFB3A3', 4.5); },
    mango: function () { return p('M58 22c22-2 36 16 33 38-3 20-22 32-44 29C28 86 14 76 7 64c12 1 16-8 21-20 5-13 16-21 30-22z', YE) + p('M58 22c22-2 36 16 33 38-2 14-12 24-25 28 10-20 10-46-8-66z', '#FF7E3D', 0) + p('M58 22c22-2 36 16 33 38-3 20-22 32-44 29C28 86 14 76 7 64c12 1 16-8 21-20 5-13 16-21 30-22z') + l('M58 22c0-6 2-10 5-13', '#7A4A22', 5) + p('M60 16C48 4 32 6 26 14c9 9 24 10 34 2z', GR) + l('M36 48c3-6 7-10 12-12', '#FFF0A8', 5); },
    banana: function () { return p('M24 14c-10 34 10 68 58 72 8 0 9-9 2-11C56 68 42 48 40 16c0-6-13-9-16-2z', YE) + l('M32 18c-2 30 14 54 44 62', '#D99A12', 3) + p('M24 14c2-7 15-5 16 2l-1 6c-5-3-11-3-16-2z', '#7A4A22') + c(83, 81, 3.4, '#7A4A22', 0); },
    orange: function () { return c(50, 55, 36, OR) + l('M27 46c4-9 10-13 18-14', '#FFD29A', 5) + p('M50 22c6-14 20-14 28-10-3 11-16 17-28 10z', GR) + l('M50 26v-8', '#7A4A22', 4.5) + c(60, 66, 1.6, '#C96A10', 0) + c(68, 58, 1.6, '#C96A10', 0) + c(54, 76, 1.6, '#C96A10', 0); },
    grapes: function () { var s = '', a = [[32, 40], [50, 40], [68, 40], [41, 55], [59, 55], [50, 70], [50, 40]], i; for (i = 0; i < 6; i++) s += c(a[i][0], a[i][1], 11, '#8E5BD0') + c(a[i][0] - 3, a[i][1] - 4, 2.6, '#D7BDF7', 0); return l('M50 30V12', '#7A4A22', 5) + p('M50 24c4-14 20-14 30-8-4 12-18 16-30 8z', GR) + s; },
    watermelon: function () { return p('M8 38h84c0 28-18 50-42 50S8 66 8 38z', GD) + p('M17 38h66c0 22-14 40-33 40S17 60 17 38z', '#FF5A5F', 0) + [[34, 50], [50, 48], [66, 50], [42, 62], [58, 62]].map(function (q) { return e(q[0], q[1], 2.4, 4, K, 0); }).join(''); },
    pomegranate: function () { return p('M38 18l5 9h14l5-9 3 15c14 5 23 16 23 29 0 18-17 29-38 29S12 80 12 62c0-13 9-24 23-29z', '#D9304A') + l('M26 56c2-7 7-12 13-14', '#FF9DAA', 4.5); },
    potato: function () { return p('M24 32c14-16 40-14 54 4 14 20 6 44-16 48-20 4-40-2-48-18-5-12-1-24 10-34z', '#C99355') + c(40, 46, 2.6, '#8A5A28', 0) + c(60, 40, 2.4, '#8A5A28', 0) + c(56, 66, 2.6, '#8A5A28', 0) + c(34, 64, 2.2, '#8A5A28', 0) + c(74, 58, 2.2, '#8A5A28', 0); },
    onion: function () { return p('M50 30c4-8 3-13 5-20-4-2-8-2-10 0 2 7 1 12 5 20z', '#9DBF5A') + p('M50 26c8 10 38 16 38 38 0 16-16 25-38 25s-38-9-38-25c0-22 30-28 38-38z', '#D06A9A') + l('M50 28c-14 14-18 40-6 60M50 28c14 14 18 40 6 60', '#8E3B68', 3); },
    tomato: function () { return p('M50 32c18-10 39 3 38 27-1 20-18 31-38 31S13 79 12 59c-1-24 20-37 38-27z', RD) + p('M50 34l-8-12 8 4 1-14 4 14 11-5-7 12 11 6-13 1-3 10-6-9-12 4z', GR) + l('M24 54c1-6 4-9 8-11', '#FFB3A3', 4.5); },
    carrot: function () { return p('M52 32c-6-8-8-14-6-22 6 3 8 8 9 13 3-7 8-11 14-12 0 7-3 12-7 16 6-2 12-1 16 3-5 5-12 6-18 5z', GR) + p('M44 32c10-6 24 4 22 16C62 66 40 84 18 92c-3 1-5-1-4-4 6-22 16-46 30-56z', OR) + l('M40 44l12 6M32 58l11 6M26 72l8 4', '#C9601A', 3.4); },
    chilli: function () { return p('M62 26c10 4 12 18 4 32C56 76 38 88 16 88c22-10 28-26 30-44 1-12 8-20 16-18z', RD) + p('M60 30c-4-5-2-11 4-12s13 3 12 9c-3 5-12 6-16 3z', GR) + l('M68 18c1-6 4-9 9-10', GD, 5); },
    egg: function () { return p('M50 10c18 0 32 30 32 50 0 18-14 30-32 30S18 78 18 60c0-20 14-50 32-50z', '#FFF3DC') + l('M32 48c2-9 6-16 11-20', '#FFFFFF', 5); },
    water: function () { return p('M24 12h52l-6 72c0 4-3 6-7 6H37c-4 0-7-2-7-6z', '#EAF6FC') + p('M27 36c8-5 15 5 23 0s15 5 23 0l-4 47c0 3-2 5-5 5H36c-3 0-5-2-5-5z', '#3FA9F0', 0) + p('M24 12h52l-6 72c0 4-3 6-7 6H37c-4 0-7-2-7-6z') + l('M38 50l2 24', '#CDEBFF', 4.5); },
    milk: function () { return p('M38 10h24v12c0 8 12 12 12 26v36c0 4-3 7-7 7H33c-4 0-7-3-7-7V48c0-14 12-18 12-26z', '#DDF0F8') + p('M28 48c8 5 14-4 22 0s14 5 22 0v35c0 4-2 6-5 6H33c-3 0-5-2-5-6z', '#FFFFFF', 0) + p('M38 10h24v12c0 8 12 12 12 26v36c0 4-3 7-7 7H33c-4 0-7-3-7-7V48c0-14 12-18 12-26z') + r(35, 5, 30, 10, 4, '#3F8FE0') + r(37, 58, 26, 16, 4, '#CFE6FF', 0) + l('M50 61c-3 4-4 5-4 7a4 4 0 008 0c0-2-1-3-4-7z', '#3F8FE0', 2.6); },
    tea: function () { return steam(38) + steam(54) + p('M16 38h58l-4 40c-1 7-5 11-12 11H32c-7 0-11-4-12-11z', '#F06A4D') + e(45, 38, 29, 8, '#B5672E') + p('M73 46c18-4 20 26-3 26', 'none', 6) + l('M28 56h32', '#FFD3A6', 4); },
    rice: function () { return bowl(p('M16 52c2-18 14-30 34-30s32 12 34 30z', '#FFFFFF') + l('M34 40l5-3M48 32l6 1M60 42l5 3M44 46l6-1', '#C8BBA6', 3), '#E4574A'); },
    lentils: function () { return bowl(e(50, 52, 38, 11, YE) + c(38, 51, 2.4, '#D9541E', 0) + c(56, 55, 2.4, GD, 0) + c(64, 49, 2.4, '#D9541E', 0), '#8F6AD6'); },
    flatbread: function () { return c(50, 52, 38, '#EBC07C') + [[36, 40, 5], [60, 34, 4], [66, 58, 6], [44, 66, 5], [28, 58, 3.4], [52, 50, 3.4]].map(function (q) { return c(q[0], q[1], q[2], '#B5793A', 0); }).join('') + l('M22 40c5-10 12-15 20-17', '#FFE3B3', 4.5); },
    sweets: function () { return p('M8 74h84c-4 12-20 17-42 17S12 86 8 74z', GY) + c(32, 60, 17, OR) + c(68, 60, 17, OR) + c(50, 36, 17, '#FFAE3D') + [[27, 56], [36, 64], [64, 55], [72, 64], [46, 32], [55, 40]].map(function (q) { return c(q[0], q[1], 2.4, '#B85A10', 0); }).join(''); },
    eye: function () { return p('M6 52c14-24 30-32 44-32s30 8 44 32c-14 22-30 28-44 28S20 74 6 52z', '#FFFFFF') + c(50, 50, 19, '#8A5226') + c(50, 50, 9, '#1D1510', 0) + c(56, 43, 4.4, '#fff', 0) + l('M20 26l-7-8M36 18l-4-9M64 18l4-9M80 26l7-8', K, 4); },
    nose: function () { return p('M44 12c-2 20-6 32-16 46-9 13 1 24 12 20 4 7 16 7 20 0 11 4 21-7 12-20-10-14-14-26-16-46-1-6-11-6-12 0z', SK) + e(41, 71, 5, 3.4, K, 0) + e(59, 71, 5, 3.4, K, 0) + l('M56 26c1 10 3 17 6 23', '#F0C19C', 4); },
    ear: function () { return p('M36 88C22 78 18 58 20 42 23 20 40 10 56 12c20 2 30 20 25 38-3 12-13 15-15 25-2 12-16 22-30 13z', SK) + l('M36 48c0-16 12-22 22-19 11 4 12 18 3 25-6 4-7 9-7 14M42 62c8-2 12-7 10-13', '#8F5330', 4.4); },
    mouth: function () { return p('M10 44c12-14 26-18 34-10 4 3 8 3 12 0 8-8 22-4 34 10-10 26-24 36-40 36S20 70 10 44z', '#E0455E') + p('M20 46c18-7 42-7 60 0-8 16-18 21-30 21S28 62 20 46z', '#5A1420') + p('M23 45c17-6 37-6 54 0l-4 6c-14 4-32 4-46 0z', '#FFFFFF', 0) + e(50, 62, 13, 6, '#FF8FA3', 0); },
    tongue: function () { return p('M8 34c26-10 58-10 84 0-4 18-14 28-20 32H28C22 62 12 52 8 34z', '#5A1420') + p('M14 35c22-7 50-7 72 0l-5 9H19z', '#FFFFFF', 0) + p('M30 52c10-6 30-6 40 0 4 24-6 40-20 40S26 76 30 52z', '#FF7E95') + l('M50 60v18', '#C94B66', 4); },
    tooth: function () { return p('M50 20c10-10 34-10 34 14 0 14-6 20-8 32-2 14-4 24-10 24-8 0-5-26-16-26S42 90 34 90c-6 0-8-10-10-24-2-12-8-18-8-32 0-24 24-24 34-14z', '#FFFFFF') + l('M28 34c1-6 4-9 9-9', '#BFE3F5', 5); },
    hand: function () { return p('M30 92c-8-10-18-22-22-34-2-7 7-11 11-5l9 11V24c0-9 12-9 12 0v20-30c0-9 12-9 12 0v30-26c0-9 12-9 12 0v28-18c0-8 11-8 11 0v34c0 14-4 22-9 30z', SK) + l('M34 70c8-6 20-6 30 0', '#A8683C', 3.4); },
    finger: function () { return p('M36 92c-8-6-18-20-20-32-1-8 8-10 12-3l8 11V14c0-9 13-9 13 0v32c4-5 12-3 13 3 5-4 11-1 11 5 6-2 10 2 10 8 0 14-2 22-8 30z', SK) + l('M39 13h7', '#FFE0C8', 5) + l('M62 50v9M73 56v7', '#A8683C', 3.4); },
    foot: function () { return p('M34 22c14-8 30 0 32 16 2 12-2 20 0 30 2 14-6 22-18 22S30 80 31 68c1-16-14-34 3-46z', SK) + c(32, 17, 8, SK) + c(46, 11, 5.6, SK) + c(57, 13, 5, SK) + c(66, 18, 4.6, SK) + c(73, 26, 4.2, SK); },
    house: function () { return r(20, 44, 60, 46, 4, '#FFE2A8') + p('M8 48L50 12l42 36z', RD) + r(42, 62, 17, 28, 3, '#7A4A22') + r(26, 54, 12, 12, 2, BL) + r(63, 54, 12, 12, 2, BL) + c(55, 77, 1.8, YE, 0); },
    door: function () { return r(20, 8, 60, 84, 5, '#8A5226') + r(28, 16, 44, 76, 3, '#C98A4B') + r(35, 24, 30, 22, 3, '#A86A38') + r(35, 56, 30, 24, 3, '#A86A38') + c(65, 52, 4.4, YE); },
    window: function () { return r(14, 12, 72, 70, 5, '#A86A38') + r(22, 20, 56, 54, 2, '#9ED8F7') + l('M50 20v54M22 47h56', '#A86A38', 6) + l('M30 40l10-12', '#FFFFFF', 4) + r(8, 82, 84, 9, 4, '#8A5226'); },
    chair: function () { return l('M26 60v32M74 60v32', '#7A4A22', 8) + r(24, 8, 52, 44, 8, '#E9803F') + l('M38 16v28M50 16v28M62 16v28', '#A84E1B', 4.4) + r(18, 52, 64, 15, 6, '#F2A05C'); },
    table: function () { return p('M20 48h12l-4 42h-9zM68 48h12l1 42h-9z', '#8A5226') + r(6, 34, 88, 16, 6, '#D0904E') + l('M16 42h40', '#F0BE86', 3.4); },
    bed: function () { return r(6, 20, 12, 68, 4, '#8A5226') + r(82, 40, 12, 48, 4, '#8A5226') + r(12, 56, 76, 20, 5, '#F6EBD9') + p('M40 56h44c4 0 6 2 6 6v12H40z', '#5C8FE8') + r(18, 42, 26, 16, 7, '#FFFFFF'); },
    key: function () { return p('M32 14a22 22 0 100 44 22 22 0 0021-15h27l8 10 8-10-8-8H53A22 22 0 0032 14z', YE) + p('M70 43v14h-8V43zM82 45v18h-8V45z', YE) + c(28, 36, 7, WH); },
    plate: function () { return c(50, 52, 40, GY) + c(50, 52, 29, '#E8EDF0') + l('M30 44c4-8 10-12 18-13', '#FFFFFF', 5); },
    lamp: function () { return p('M44 40h12v34H44z', '#B58A3A') + p('M18 74h64l-8 16H26z', YE) + p('M22 40h56c-2 12-12 18-28 18s-26-6-28-18z', YE) + p('M50 6c10 12 11 20 8 27-3 6-13 6-16 0-3-7-2-15 8-27z', OR) + p('M50 20c4 6 4 9 2 12-1 2-3 2-4 0-2-3-2-6 2-12z', '#FFF0A8', 0); },
    diya: function () { return p('M50 6c12 14 13 24 9 33-4 8-14 8-18 0-4-9-3-19 9-33z', OR) + p('M50 22c5 7 5 11 3 15-1 3-5 3-6 0-2-4-2-8 3-15z', '#FFF0A8', 0) + p('M6 52c14 6 30 0 44 0s30 6 44 0c-4 24-20 36-44 36S10 76 6 52z', '#C9622B') + e(50, 53, 32, 5, '#8E3F16', 0) + l('M24 70c14 7 38 7 52 0', '#FFD29A', 4); },
    light: function () { return p('M50 8c20 0 32 14 32 30 0 16-14 22-16 34H34C32 60 18 54 18 38 18 22 30 8 50 8z', '#FFE066') + r(35, 72, 30, 18, 5, GY) + l('M36 81h28', K, 3) + l('M42 58l-4-18 12 8 12-8-4 18', '#C98A12', 3.4); },
    fan: function () { return l('M50 6v34', K, 7) + p('M50 46C34 40 14 46 8 58c14 8 34 6 42-4z', BL) + p('M50 46c16-6 36 0 42 12-14 8-34 6-42-4z', BL) + p('M46 52c-8 12-6 30 4 38 10-8 12-26 4-38z', BL) + c(50, 49, 11, '#FFE2A8'); },
    spoon: function () { return p('M46 48h8l3 40c0 7-14 7-14 0z', GY) + e(50, 28, 17, 22, '#DDE4E8') + e(50, 27, 9, 13, '#B4BFC6', 0); },
    broom: function () { return l('M66 6L46 48', '#A86A38', 8) + p('M36 42l22 10c4 14 0 30-6 42L12 76c8-8 18-20 24-34z', '#E8B84E') + l('M38 52l16 8', RD, 6) + l('M34 62L24 80M42 66l-8 19M50 68l-6 21', '#A87820', 3); },
    cat: function () { return p('M20 44L16 12l22 14c8-3 16-3 24 0l22-14-4 32c6 10 6 18 4 24-5 14-18 22-34 22S21 82 16 68c-2-6-2-14 4-24z', '#F5A04A') + c(36, 52, 5, K, 0) + c(64, 52, 5, K, 0) + p('M44 62h12l-6 7z', PK) + l('M50 69c-2 6-9 7-12 3M50 69c2 6 9 7 12 3M8 58l16 4M8 72l16-3M92 58l-16 4M92 72l-16-3', K, 3) + l('M42 30v9M50 28v11M58 30v9', '#C0661A', 4); },
    bird: function () { return p('M8 40l14-6c4-14 18-20 30-14 10 5 12 14 11 22 14 4 26 0 31-8 0 26-16 46-42 46C32 80 20 66 20 48z', '#4AA0E4') + p('M44 46c14-2 26 6 30 14-10 10-28 8-34-2-2-5 0-10 4-12z', '#2F6FC0') + c(38, 33, 4.4, K, 0) + p('M8 40l14-7 1 12z', OR) + l('M46 80v12M60 78v14M40 93h12M54 93h12', '#C96A10', 4); },
    fish: function () { return p('M68 50l26-22c2 14 2 30 0 44z', '#FF7E3D') + p('M6 50c14-24 48-34 70 0-22 34-56 24-70 0z', OR) + p('M40 26c8-10 20-10 26-6l-8 14zM42 74c6 8 14 10 22 8l-6-14z', '#FF7E3D') + c(26, 45, 4.8, K, 0) + l('M40 36c8 9 8 19 0 28M54 38c6 8 6 16 0 24', '#C9601A', 3.4); },
    butterfly: function () { return p('M48 46C40 14 10 8 8 28c-1 18 20 24 40 22z', '#F06AA8') + p('M52 46c8-32 38-38 40-18 1 18-20 24-40 22z', '#F06AA8') + p('M48 52C26 48 12 62 18 78c8 14 28 2 30-22z', YE) + p('M52 52c22-4 36 10 30 26-8 14-28 2-30-22z', YE) + c(24, 28, 6, WH) + c(76, 28, 6, WH) + r(45, 32, 10, 48, 5, '#5A3A22') + l('M48 33C44 20 40 14 34 12M52 33c4-13 8-19 14-21', K, 3.4); },
    tiger: function () { return c(20, 26, 11, '#F2902E') + c(80, 26, 11, '#F2902E') + p('M50 14c26 0 38 16 38 40 0 22-16 36-38 36S12 76 12 54c0-24 12-40 38-40z', '#F59B32') + e(50, 70, 20, 15, WH) + c(33, 48, 5, K, 0) + c(67, 48, 5, K, 0) + p('M43 61h14l-7 8z', '#D9506A') + l('M50 69v5M50 74c-3 5-9 5-12 1M50 74c3 5 9 5 12 1', K, 3) + l('M50 16v13M38 18l3 11M62 18l-3 11M13 50l13 3M14 62l13-1M87 50l-13 3M86 62l-13-1', K, 5); },
    snake: function () { return l('M22 84c30 8 60 4 60-12S30 62 30 46s26-10 38-16', K, 20) + l('M22 84c30 8 60 4 60-12S30 62 30 46s26-10 38-16', '#5DB34A', 13) + l('M30 85h4M56 83h4M74 76h1M58 63h4M38 56h2M34 42h2M52 36h4', '#FFE066', 5) + e(74, 26, 14, 11, '#5DB34A', 1, -14) + c(76, 22, 3.2, K, 0) + l('M87 26l9 2M91 27l4 6', '#E4472E', 3); },
    frog: function () { return p('M14 62c-2-22 14-32 36-32s38 10 36 32c-2 18-16 26-36 26S16 80 14 62z', '#6CC24A') + c(30, 28, 13, '#6CC24A') + c(70, 28, 13, '#6CC24A') + c(30, 28, 6.4, WH) + c(70, 28, 6.4, WH) + c(31, 28, 3.4, K, 0) + c(69, 28, 3.4, K, 0) + l('M28 60c12 12 32 12 44 0', K, 4.4) + c(24, 64, 4, PK, 0) + c(76, 64, 4, PK, 0); },
    hen: function () { return p('M36 34C34 20 44 10 54 14c8 3 10 12 8 20 10 6 22 4 28-6 4 34-10 56-36 56-22 0-32-18-18-50z', '#FFFDF6') + p('M40 16c-2-10 6-12 8-6 3-7 11-4 8 5z', RD) + p('M36 26l-14 5 13 6z', OR) + p('M36 38c-6 2-6 10 0 10 4 0 5-6 3-10z', RD) + c(46, 25, 3, K, 0) + p('M52 52c10-4 20 0 24 6-6 12-20 12-26 4-2-4-1-8 2-10z', '#F0DFC4') + l('M46 84v9M58 84v9M40 94h11M53 94h11', '#C96A10', 4); },
    ant: function () { return l('M36 56L22 78M50 58v22M64 56l14 22M36 50L20 38M52 48l-4-14M66 48l12-14M20 40l-10-14M28 36l0-16', K, 4) + e(24, 50, 14, 12, '#8E3B22') + e(48, 54, 12, 9, '#A84A2C') + e(76, 52, 17, 14, '#8E3B22') + c(19, 47, 3, WH, 0); },
    sun: function () { var s = '', i; for (i = 0; i < 12; i++) s += '<path d="M44 15l6-12 6 12z" fill="#FF9A2E" transform="rotate(' + i * 30 + ' 50 50)"/>'; return s + c(50, 50, 28, YE) + l('M34 42c3-6 8-9 14-10', '#FFF0A8', 5); },
    moon: function () { return p('M62 8C38 10 20 28 20 51s18 41 42 41c9 0 17-3 23-7-22-2-38-16-38-34S63 19 84 16C78 11 70 8 62 8z', '#FFE58A') + c(34, 48, 4, '#E8BE4A', 0) + c(42, 70, 5, '#E8BE4A', 0) + c(44, 28, 3, '#E8BE4A', 0); },
    star: function () { return p('M50 6l13 28 31 4-23 21 6 31-27-15-27 15 6-31L6 38l31-4z', YE) + l('M44 32l-4 10-10 2', '#FFF3B8', 5); },
    cloud: function () { return p('M26 78C10 78 4 66 8 55c3-8 10-11 17-10 0-16 12-25 25-24 12 0 20 8 22 18 14-2 23 8 22 20-1 12-10 19-22 19z', '#E6F1F8') + l('M34 40c2-6 7-9 13-9', '#FFFFFF', 5); },
    rain: function () { return p('M28 56C12 56 6 46 9 36c3-8 10-10 16-9C26 14 37 7 49 8c12 0 19 7 21 16 14-2 22 6 21 17-1 10-9 15-19 15z', '#9DB4C6') + [[26, 64], [46, 64], [66, 64], [36, 78], [56, 78], [76, 78]].map(function (q) { return p('M' + q[0] + ' ' + q[1] + 'c-3 5-5 7-5 9a5 5 0 0010 0c0-2-2-4-5-9z', '#3FA0EC', 2.4); }).join(''); },
    rainbow: function () { var s = '', a = [['#E4472E', 42], ['#FF9A2E', 35], ['#FFD23F', 28], ['#5DB34A', 21], ['#3FA0EC', 14]], i, q; s = p('M6 78a44 44 0 0188 0z', K, 0); for (i = 0; i < 5; i++) { q = a[i][1]; s += p('M' + (50 - q) + ' 78a' + q + ' ' + q + ' 0 01' + q * 2 + ' 0z', a[i][0], 0); } return s + p('M42 78a8 8 0 0116 0z', '#FFFDF6', 0) + p('M8 86c-8-2-8-14 2-15 2-8 14-9 17-1 9 0 10 14 1 16z', WH) + p('M72 86c-8-2-8-14 2-15 2-8 14-9 17-1 9 0 10 14 1 16z', WH); },
    lightning: function () { return p('M58 4L18 54h24L32 96l50-56H56z', '#FFD23F'); },
    umbrella: function () { return l('M50 14v66c0 14-18 14-18 1', '#7A4A22', 5.4) + p('M6 54C8 26 26 12 50 12s42 14 44 42c-8-7-16-7-22 0-7-7-15-7-22 0-7-7-15-7-22 0-6-7-14-7-22 0z', '#E4574A') + p('M28 54C30 34 38 18 50 12c12 6 20 22 22 42-7-7-15-7-22 0-7-7-15-7-22 0z', '#FFC933') + l('M50 12V5', K, 4.4); },
    fire: function () { return p('M52 4c4 16 28 26 28 52 0 22-14 36-30 36S20 78 20 58c0-12 6-18 10-26 4 4 6 8 7 13C46 34 52 22 52 4z', '#FF6A2E') + p('M52 40c3 10 14 16 14 30 0 12-7 19-16 19s-16-7-16-18c0-8 5-12 7-17 3 2 4 5 5 7 4-6 6-12 6-21z', YE, 0); },
    snow: function () { var s = '', i; for (i = 0; i < 6; i++) s += '<g transform="rotate(' + i * 60 + ' 50 50)">' + l('M50 50V8M50 24l-10-9M50 24l10-9', '#3F8FD0', 7) + '</g>'; return s + c(50, 50, 7, '#CDEBFF'); },
    book: function () { return p('M50 24C38 14 20 14 8 18v62c12-4 30-4 42 6 12-10 30-10 42-6V18c-12-4-30-4-42 6z', '#3F7FD6') + p('M50 24C40 17 26 17 15 20v52c12-3 25-2 35 6z', '#FFFDF6') + p('M50 24c10-7 24-7 35-4v52c-12-3-25-2-35 6z', '#FFFDF6') + l('M23 32c7-1 13 0 19 3M23 44c7-1 13 0 19 3M58 35c6-3 12-4 19-3M58 47c6-3 12-4 19-3', '#B8A98E', 3.4); },
    pen: function () { return p('M72 6l22 22-46 46-22-22z', '#3F6FD6') + p('M26 52l22 22-6 6-22-22z', YE) + p('M20 58l22 22-32 12z', '#DDE4E8') + l('M10 92l16-16', K, 3) + c(28, 74, 3, K, 0) + l('M80 18L60 38', '#A9C4FF', 4.6) + l('M50 92c8-6 12 4 20 0s12-2 16-4', '#3F6FD6', 4); },
    'school bag': function () { return p('M36 22c0-18 28-18 28 0', 'none', 6) + r(16, 20, 68, 70, 16, '#E4574A') + r(24, 54, 52, 28, 7, '#FF8A66') + r(42, 48, 16, 12, 3, YE) + l('M24 40h52', '#8E2A20', 4); },
    clock: function () { return p('M26 82l-8 11M74 82l8 11', 'none', 7) + c(24, 18, 11, YE) + c(76, 18, 11, YE) + c(50, 52, 37, '#4FB5A4') + c(50, 52, 28, WH) + l('M50 52V32M50 52l13 8', K, 5) + c(50, 52, 3.4, RD, 0); },
    bus: function () { return r(6, 20, 88, 54, 10, '#F4543C') + r(14, 30, 18, 18, 3, '#BDE6FA') + r(38, 30, 18, 18, 3, '#BDE6FA') + r(62, 30, 24, 18, 3, '#BDE6FA') + r(6, 54, 88, 8, 0, YE, 0) + l('M6 54h88M6 62h88', K, 2.6) + wheel(28, 76, 12) + wheel(72, 76, 12); },
    car: function () { return p('M22 46l10-20c2-4 4-6 8-6h26c4 0 7 2 9 5l12 21c6 1 9 5 9 11v12c0 3-2 5-5 5H9c-3 0-5-2-5-5V58c0-7 6-11 18-12z', '#3F8FE0') + p('M30 46l8-17h13v17zM57 46V29h9l10 17z', '#CDEBFF') + c(90, 58, 3.4, YE, 0) + wheel(26, 74, 12) + wheel(74, 74, 12); },
    train: function () { return r(56, 14, 34, 52, 5, '#D9463A') + r(63, 22, 20, 18, 3, '#CDEBFF') + r(12, 38, 50, 28, 7, '#3F7F5A') + p('M18 38V20h14v18z', '#3F7F5A') + r(14, 12, 22, 10, 4, K) + p('M6 66h86v10H6z', '#5A6470') + wheel(22, 80, 10) + wheel(46, 80, 10) + wheel(76, 79, 12) + c(14, 52, 5, YE); },
    aeroplane: function () { return p('M50 4c8 0 11 12 11 24v8l34 22v11L61 58v18l12 9v8L50 87l-23 6v-8l12-9V58L5 69V58l34-22v-8C39 16 42 4 50 4z', '#DDE8F0') + p('M44 18c1-6 11-6 12 0v5H44z', '#3F8FE0') + l('M20 58l16-9M80 58l-16-9', '#E4574A', 5); },
    bicycle: function () { return c(24, 66, 20, 'none') + c(76, 66, 20, 'none') + l('M24 66l14-32h30M24 66h26l18-32M38 34l12 32M76 66L64 26h10', RD, 5.4) + l('M30 32h15M64 26c2-6 12-6 13 2', K, 5.4) + c(50, 66, 5, YE); },
    ship: function () { return r(30, 30, 38, 24, 3, WH) + r(42, 12, 12, 20, 2, RD) + c(38, 42, 3.6, BL) + c(49, 42, 3.6, BL) + c(60, 42, 3.6, BL) + p('M6 52h88L82 78H20z', '#3A4F8F') + p('M2 78c8-6 16 6 24 0s16 6 24 0 16 6 24 0 16 6 24 0v14H2z', '#5BB8EE'); },
    wheel: function () { return c(50, 50, 40, '#8A5226') + c(50, 50, 29, WH) + l('M50 22v56M22 50h56M30 30l40 40M70 30L30 70', '#8A5226', 5) + c(50, 50, 9, YE); },
    shirt: function () { return p('M34 12L6 28l10 22 12-6v46h44V44l12 6 10-22-28-16c-4 9-28 9-32 0z', '#3FA9C8') + p('M34 12c4 9 28 9 32 0l-16 14z', WH) + l('M50 28v60', '#1F6E88', 3.4) + c(50, 42, 2.4, WH, 0) + c(50, 56, 2.4, WH, 0) + c(50, 70, 2.4, WH, 0); },
    cap: function () { return p('M14 60c0-28 14-42 34-42s34 14 34 42z', '#E4574A') + p('M12 60c28-8 54-6 84 6 1 6-3 9-9 8-24-6-50-8-73-4-4 0-5-7-2-10z', '#B93224') + l('M48 18c-6 12-8 26-8 40', '#8E2A20', 3.4) + c(48, 17, 4.4, YE); },
    slippers: function () { return p('M20 12c12-4 22 8 22 28 0 14-3 20-2 32 1 11-4 18-12 18s-13-7-13-18C15 60 6 24 20 12z', '#4FB5A4') + p('M80 12c-12-4-22 8-22 28 0 14 3 20 2 32-1 11 4 18 12 18s13-7 13-18C85 60 94 24 80 12z', '#4FB5A4') + l('M26 22c2 8 8 14 14 18M26 22c-4 8-9 14-13 18M74 22c-2 8-8 14-14 18M74 22c4 8 9 14 13 18', '#E4472E', 5.4); },
    sock: function () { return p('M34 8h32v42c0 8 22 12 24 24 1 10-6 16-16 16H52c-14 0-20-8-20-20z', '#8F6AD6') + r(30, 6, 40, 14, 5, WH) + l('M34 32h32M33 44h33', YE, 5.4) + l('M66 82c8 0 14-3 16-8', '#5A3AA0', 4); },
    shoe: function () { return p('M8 34c8 6 18 5 26-2l22 20c8 6 26 6 34 12 4 3 5 8 4 14H6c-2-16-1-32 2-44z', '#C4582E') + r(5, 74, 90, 12, 5, WH) + l('M40 44l8-8M48 51l8-8M56 57l7-7', WH, 4.4); },
    glasses: function () { return l('M10 44C10 32 14 26 22 24M90 44c0-12-4-18-12-20', K, 5) + c(28, 56, 20, '#CDEBFF') + c(72, 56, 20, '#CDEBFF') + l('M46 52c3-4 6-4 9 0', K, 5) + l('M18 54c1-5 4-8 9-9M62 54c1-5 4-8 9-9', '#FFFFFF', 4.4); },
    bangle: function () { return e(50, 58, 40, 28, YE) + e(50, 54, 29, 18, '#FFFDF6') + [[14, 66], [32, 81], [50, 85], [68, 81], [86, 66]].map(function (q) { return c(q[0], q[1] - 6, 4.4, RD); }).join(''); },
    flower: function () { var s = '', i; for (i = 0; i < 6; i++) s += '<ellipse cx="50" cy="19" rx="12" ry="15" fill="#F06AA8" transform="rotate(' + i * 60 + ' 50 38)"/>'; return l('M50 52v42', GD, 6) + p('M50 80c4-14 18-18 28-14-4 14-16 20-28 14z', GR) + s + c(50, 38, 11, YE); },
    leaf: function () { return p('M14 84C6 40 34 10 88 12c4 50-22 80-66 70z', GR) + l('M12 90C28 62 46 42 70 30M38 58l-4-20M52 44l-1-18M40 57l22 4M54 43l20 1', GD, 4); },
    mountain: function () { return p('M4 88L34 32l16 26 16-34 30 64z', '#7D93A8') + p('M34 32l-10 19 8-3 6 6 5-8zM66 24L56 46l8-3 5 7 5-6 5 5z', '#FFFFFF') + p('M4 88h92', 'none'); },
    sea: function () { return p('M4 34c8-8 16 6 24 0s14-8 22 0 16 6 24 0 14-6 22 0v56H4z', '#3FA0EC') + l('M8 54c8-6 14 6 22 0s14 6 22 0 14 6 22 0 12 4 18 0M8 72c8-6 14 6 22 0s14 6 22 0 14 6 22 0 12 4 18 0', '#CDEBFF', 4.4) + c(76, 16, 9, YE); },
    river: function () { return r(5, 8, 90, 84, 14, '#8CCB6A') + p('M44 8c10 18-26 26-18 44 6 14 34 16 22 40h34c8-24-28-32-32-44-4-14 22-22 12-40z', '#3FA0EC') + c(22, 26, 8, GD) + c(80, 30, 9, GD) + c(20, 74, 7, GD) + l('M42 50c4 6 10 9 16 13', '#CDEBFF', 4); },
    road: function () { return r(5, 8, 90, 84, 14, '#8CCB6A') + p('M40 8h20l22 84H18z', '#5A6068') + l('M50 14v12M50 36v14M50 62v20', '#FFFDF6', 5.4); }
  };
  function drawn(h) { return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g stroke="' + K + '" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">' + DRAW[h]() + '</g></svg>'; }

  /* dots to count, as on a die: at most four to a line, so they stay big */
  function dotsSVG(n) {
    var cols = n < 3 ? n : n < 5 ? 2 : n < 10 ? 3 : 4, rows = Math.ceil(n / cols), s = '', k = 0, y, x, inRow, g = cols > 3 ? 24 : 29;
    for (y = 0; y < rows; y++) for (inRow = Math.min(cols, n - k), x = 0; x < inRow; x++, k++)
      s += '<circle cx="' + (50 + (x - (inRow - 1) / 2) * g) + '" cy="' + (50 + (y - (rows - 1) / 2) * g) + '" r="' + (cols > 3 ? 10 : 12) + '" fill="#E4472E" stroke="' + K + '" stroke-width="3"/>';
    return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">' + s + '</svg>';
  }
  /* a dab of paint, ringed, so white and black both show on the card */
  function swatchSVG(fill) {
    return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
      '<path d="M50 9c18 0 37 9 39 29 2 17-6 33-20 42-12 8-31 9-44 0C11 71 6 54 11 38 16 21 32 9 50 9z" fill="' + fill + '" stroke="' + K + '" stroke-width="3.4"/>' +
      '<path d="M30 30c6-7 15-10 24-9" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/></svg>';
  }
  /* The picture for one lexicon row, or null. `key` is what makes two pictures the same picture:
     two cards on a board may never share one. */
  function picOf(entry) {
    if (!entry) return null;
    var h = glossHead(entry), n;
    h = SAME[h] || h;
    if (entry.theme === 'colours') return PIC_SWATCH[h] ? { kind: 'swatch', key: 'sw:' + h, label: h, fill: PIC_SWATCH[h] } : null;
    if (entry.theme === 'numbers') {
      n = typeof entry.value === 'number' ? entry.value : NUM_WORD[h];
      return n >= 1 && n <= 10 && n === Math.floor(n) ? { kind: 'dots', key: 'n:' + n, label: h || String(n), n: n } : null;
    }
    if (PIC_IMG[h]) return { kind: 'img', key: 'img:' + h, label: h, src: PIC_IMG[h] };
    if (DRAW.hasOwnProperty(h)) return { kind: 'draw', key: 'dr:' + h, label: h, draw: h };
    return null;
  }
  function picHTML(p) {
    if (!p) return '';
    return '<span class="sw-pic">' + (p.kind === 'img' ? '<img src="' + esc(p.src) + '" alt="" draggable="false" decoding="async">' : p.kind === 'draw' ? drawn(p.draw) : p.kind === 'swatch' ? swatchSVG(p.fill) : dotsSVG(p.n)) + '</span>';
  }

  /* ==================================================================
     THE FAMILY — who a family word names, read out of the pack's own
     gloss: "grandmother (mother’s side)" is one person on the tree, and
     "grandmother" alone is either of two, so either is right. A word whose
     gloss says it means different people in different homes is not asked.
     ================================================================== */
  var REL = {   /* face, what the tree writes under it, what a card says */
    ff: ['om', 'his father', 'your father’s father'], fm: ['ow', 'his mother', 'your father’s mother'],
    mf: ['om', 'her father', 'your mother’s father'], mm: ['ow', 'her mother', 'your mother’s mother'],
    feb: ['um', 'elder brother', 'your father’s elder brother'], fyb: ['m', 'younger brother', 'your father’s younger brother'], fs: ['w', 'sister', 'your father’s sister'],
    mb: ['m2', 'brother', 'your mother’s brother'], ms: ['w2', 'sister', 'your mother’s sister'],
    father: ['f', 'father', 'your father'], mother: ['mo', 'mother', 'your mother'],
    eb: ['b', 'elder brother', 'your elder brother'], es: ['g', 'elder sister', 'your elder sister'],
    yb: ['b2', 'younger brother', 'your younger brother'], ys: ['g2', 'younger sister', 'your younger sister'], me: ['me', 'you', 'you']
  };
  function personOf(entry) {
    var s = lowEn(entry).replace(/’/g, "'"), m, both;
    if (!entry || entry.theme !== 'family') return null;
    if (/^mother\b(?!')/.test(s)) return ['mother'];
    if (/^father\b(?!')/.test(s)) return ['father'];
    if ((m = s.match(/^grand(father|mother)\b/))) {
      if (/^grand\w+ in many/.test(s)) return null;
      both = m[1] === 'father' ? ['ff', 'mf'] : ['fm', 'mm'];
      if (/simply/.test(s)) return both;
      return /father's side/.test(s) ? [both[0]] : /mother's side/.test(s) ? [both[1]] : both;
    }
    if (/^uncle/.test(s)) return /father's younger brother/.test(s) ? ['fyb'] : /father's elder brother/.test(s) ? ['feb'] : /father's brother/.test(s) ? ['fyb', 'feb'] : /mother's brother\)/.test(s) ? ['mb'] : null;
    if (/^aunt/.test(s)) return /mother's (younger )?sister/.test(s) ? ['ms'] : /father's sister/.test(s) ? ['fs'] : null;
    if (/^(big|elder) brother/.test(s)) return ['eb'];
    if (/^(big|elder) sister/.test(s)) return ['es'];
    if (/^(little|younger) brother/.test(s)) return ['yb'];
    if (/^(little|younger) sister/.test(s)) return ['ys'];
    if (/^brother\b/.test(s)) return ['eb', 'yb'];
    if (/^sister\b/.test(s)) return ['es', 'ys'];
    return null;
  }
  /* faces drawn plain and various: no mark of faith, caste or marriage on anyone */
  function face(k) {
    var F = {   /* skin, hair, clothes, cut */
      om: ['#C98A5E', '#F2EFE8', '#7D93A8', 'old'], ow: ['#D9A074', '#E4DED4', '#B98AD0', 'bun'], um: ['#B97A4E', '#4A3A32', '#2F8A7A', 'tash'], m: ['#C98A5E', '#2B211C', '#4AA8E8', 'short'],
      w: ['#C98A5E', '#2B211C', '#E4572E', 'long'], m2: ['#A56A43', '#2B211C', '#FF9A2E', 'short'], w2: ['#A56A43', '#2B211C', '#2F8A3E', 'long'], f: ['#B97A4E', '#2B211C', '#3F63C9', 'tash'],
      mo: ['#B97A4E', '#2B211C', '#D63A74', 'bun'], b: ['#B97A4E', '#2B211C', '#E4472E', 'short'], g: ['#B97A4E', '#2B211C', '#8A5BD0', 'tail'], b2: ['#B97A4E', '#2B211C', '#5DB34A', 'short'],
      g2: ['#B97A4E', '#2B211C', '#FF8FB1', 'tails'], me: ['#B97A4E', '#2B211C', '#FFC933', 'bob']
    }[k], s = F[0], h = F[1], t = F[3], small = /^(b2|g2)$/.test(k), o = '';
    o += '<circle class="sw-dsc" cx="50" cy="50" r="47"/>' + p('M14 80.2C20 71 34 69 50 69s30 2 36 11.2A47 47 0 0 1 14 80.2z', F[2]);
    if (t === 'long') o += p('M22 50c0-26 12-36 28-36s28 10 28 36c0 14 1 22 3 28H19c2-6 3-14 3-28z', h);
    if (t === 'bun') o += c(50, 15, 10, h) + p('M24 48c0-22 10-32 26-32s26 10 26 32c0 8-2 12-4 16H28c-2-4-4-8-4-16z', h);
    if (t === 'bob') o += p('M20 48c0-24 12-34 30-34s30 10 30 34c0 8-1 14-4 20H24c-3-6-4-12-4-20z', h);
    if (t === 'tail') o += p('M66 28c18-6 26 12 18 34-3 6-9 4-9-2 2-12 0-18-9-32z', h);
    if (t === 'tails') o += c(19, 40, 10, h) + c(81, 40, 10, h);
    o += r(42, 62, 16, 16, 6, s) + c(28, 48, 5, s) + c(72, 48, 5, s) + c(50, 46, 23, s);
    o += t === 'old' ? p('M27 42c-4-8 0-16 6-18-2 8-2 12-6 18zM73 42c4-8 0-16-6-18 2 8 2 12 6 18z', h) + l('M37 23c8-5 18-5 26 0', h, 5) :
      t === 'short' || t === 'tash' ? p('M26 45c-4-22 9-32 25-32 15 0 27 9 23 32-3-9-7-13-12-15-10 4-22 3-30 0-3 3-5 8-6 15z', h) :
      t === 'bob' ? p('M26 44c0-20 10-28 24-28s24 8 24 28c-8-2-14-4-18-9-6 6-18 9-30 9z', h) : p('M26 46c-1-21 9-31 24-31s25 10 24 31c-7-4-15-11-24-21-9 10-17 17-24 21z', h);
    o += c(41, 48, 3, K, 0) + c(59, 48, 3, K, 0) + l(small || k === 'me' ? 'M41 57c5 6 13 6 18 0' : 'M42 58c5 4 11 4 16 0', K, 3);
    if (t === 'old') o += p('M50 55c-4-4-10-3-13 2 5 3 10 2 13-1 3 3 8 4 13 1-3-5-9-6-13-2z', '#FFFFFF', 2) + '<circle cx="41" cy="48" r="8" fill="none"/><circle cx="59" cy="48" r="8" fill="none"/>' + l('M49 48h2', K, 3);
    if (t === 'bun' && k === 'ow') o += '<circle cx="41" cy="48" r="8" fill="none"/><circle cx="59" cy="48" r="8" fill="none"/>';
    if (t === 'tash') o += p('M50 53c-4-3-10-2-12 2 5 2 9 1 12-1 3 2 7 3 12 1-2-4-8-5-12-2z', h, 1.4);
    return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g stroke="' + K + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">' + o + '</g></svg>';
  }

  /* English borrowed half the Indian kitchen, so some rows have a gloss and a romanisation that are the
     same word — घी "ghee", தோசை "dosa". Beside its English, such a word shows no roman letters. */
  function textLeaks(entry) {
    var ro = String(entry.roman || '').toLowerCase(), en = lowEn(entry);
    return (ro.length > 1 && en.indexOf(ro) >= 0) || (en.length > 1 && ro.indexOf(en) >= 0);
  }
  function clustersOf(word) { return (W.IND_BHASHA && W.IND_BHASHA.clusters && W.IND_BHASHA.clusters(word)) || String(word).split(''); }

  /* ==================================================================
     THE BHASHA REVIEW QUEUE (games spec §4.2.1)
     The child's own Leitner cards live in BI.S.lang[pack].srs, moved only by
     IND_SRS.review. Shabd reads what is due or has slipped there, deals
     about half the round from it, and writes a miss back — so "you will meet
     it again" is a fact: the word is in Bhasha's "Words that slipped" deck
     once its gap is over. A right answer moves a card only when the card was
     already due (a later day); same-day practice never counts as learning.
     Without the app around it (a standalone load), nothing is read or
     written, and the claim is not made.
     ================================================================== */

  var DAY_MS = 24 * 3600 * 1000;
  function bhashaLive() {
    return !!(W.BI && W.BI.S && W.BI.S.lang && W.IND_SRS && W.IND_SRS.review && W.IND_STORE && W.IND_STORE.saveProfile);
  }
  function langRec(packId, make) {
    if (!bhashaLive()) return null;
    var L = W.BI.S.lang, rec = L[packId];
    if (!rec && make) rec = L[packId] = { asked: 0, correct: 0, srs: {}, stages: {}, window: [] };
    if (rec && !rec.srs) rec.srs = {};
    return rec || null;
  }
  /* due words for this pack, as lexicon rows: slipped-and-ready first, then real reviews due */
  function dueWords(pack, lex, now) {
    var rec = langRec(pack.id, false), out = [], seen = {}, byWord = {}, i;
    if (!rec) return out;
    for (i = 0; i < lex.length; i++) byWord[lex[i].word] = lex[i];
    function add(key) {
      var w = String(key).indexOf('word:') === 0 ? key.slice(5) : null;
      if (w && byWord[w] && !seen[w]) { seen[w] = 1; out.push(byWord[w]); }
    }
    try {
      if (W.IND_BHASHA && W.IND_BHASHA.slipped) {
        var sl = W.IND_BHASHA.slipped(pack.id, rec, now);
        for (i = 0; i < sl.length; i++) if (sl[i].ready) add(sl[i].key);
      }
      var cards = [], k;
      for (k in rec.srs) if (rec.srs.hasOwnProperty(k) && k.indexOf('word:') === 0 && W.IND_SRS.box(rec.srs[k]) >= 1) cards.push(rec.srs[k]);
      var due = W.IND_SRS.due(cards, now);
      for (i = 0; i < due.length; i++) add(due[i].key);
    } catch (e) {}
    return out;
  }
  /* the write-back; returns true when the card really went into the queue */
  function writeBack(packId, word, right, now) {
    var rec = langRec(packId, !right);
    if (!rec) return false;
    var key = 'word:' + word, card = rec.srs[key];
    if (right) {
      /* credit only a card that was waiting for today: a later-day check, Bhasha's own rule */
      if (!card || typeof card.due !== 'number' || card.due > now) return false;
      if (card.last && Math.floor(card.last / DAY_MS) === Math.floor(now / DAY_MS)) return false;
    } else if (!card) card = rec.srs[key] = { key: key };
    try {
      W.IND_SRS.review(card, !!right, now);
      W.IND_STORE.saveProfile(W.BI.S);
      return true;
    } catch (e) { return false; }
  }

  /* ==================================================================
     THE ROUND — which words, and which little game each of them is met in
     ================================================================== */

  /* what each level asks (docs/32): the start page says it */
  var LEVELS = [
    'hear a word, tap its picture',
    'see the picture, find its word',
    'match the words with what they mean',
    'build a word from its letters',
    'the whole word chest: hear, read, build'
  ];
  var PLAN = {
    1: [['suno', 6], ['jodi', 4]],
    2: [['suno', 2], ['dekho', 4], ['jodi', 4]],
    3: [['dekho', 2], ['jodi', 4], ['jodi', 4, 1]],
    4: [['khojo', 2], ['jodi', 4, 1], ['banao', 4]],
    5: [['khojo', 3], ['jodi', 4, 1], ['banao', 3]]
  };
  /* Parivaar: hear and tap the person · read and tap · the person is shown, find the word · build it */
  var FPLAN = {
    1: [['tap', 8]],
    2: [['tap', 10]],
    3: [['tap', 4], ['pick', 6]],
    4: [['tap', 2], ['read', 3], ['pick', 2], ['banao', 3]],
    5: [['read', 4], ['khojo', 3], ['banao', 3]]
  };
  /* how far into the chest a level reaches: the packs are in the order a child meets the words */
  var REACH = [80, 140, 220, 380, 100000], REACH_PIC = [26, 48, 100000, 100000, 100000];
  var NAMES = { suno: 'Listen', tap: 'Listen', dekho: 'Find the word', pick: 'Find the word', read: 'Read', jodi: 'Match', banao: 'Build', khojo: 'Listen', all: 'All together', allfam: 'All together' };

  function rowsOf(pack) {
    var L = pack.lexicon || [], out = [], seen = {}, i, w;
    for (i = 0; i < L.length; i++) { w = L[i]; if (w && w.word && w.roman && w.en && !seen[w.word]) { seen[w.word] = 1; out.push(w); } }
    return out;
  }
  function metMap() { try { return (W.BI && W.BI.S && W.BI.S.met && W.BI.S.met.shabd) || {}; } catch (e) { return {}; } }

  /* `n` wrong cards for one word: its own kind first (a food among foods), no two alike in meaning or in picture */
  function others(t, lex, n, x) {
    var heads = {}, pics = {}, out = [], first = {}, said = {}, tp = picOf(t), q, bag;   /* `said`: Kannada's two annas, the brother and the rice, are never on one board */
    said[t.roman] = 1; heads[glossHead(t)] = 1; if (tp) pics[tp.key] = 1; first[clustersOf(t.word)[0]] = 1;
    bag = shuffle(lex.filter(function (c1) { return c1.theme === t.theme; })).concat(shuffle(lex.filter(function (c1) { return c1.theme !== t.theme; })));
    if (x.alike) {   /* words that look like it: a shared first letter, a shared letter, the same length */
      var tc = clustersOf(t.word);
      var like = function (c1) { var cc = clustersOf(c1.word), s = 0, k; if (cc[0] === tc[0]) s += 3; else if (cc[0].charAt(0) === tc[0].charAt(0)) s += 2; for (k = 1; k < cc.length; k++) if (tc.indexOf(cc[k]) > 0) s += 1.5; return s - Math.abs(cc.length - tc.length) * 0.8 - (/\s/.test(c1.word) !== /\s/.test(t.word) ? 3 : 0); };
      bag = bag.map(function (c1) { return [like(c1) + Math.random() * 0.5, c1]; }).sort(function (a, b) { return b[0] - a[0]; }).map(function (z) { return z[1]; });
    }
    [1, 0].forEach(function (strict) {
      for (var i = 0; i < bag.length && out.length < n; i++) {
        q = bag[i]; var p1 = picOf(q), h = glossHead(q), f = clustersOf(q.word)[0];
        if (q.word === t.word || said[q.roman] || heads[h] || (x.pic && !p1) || (p1 && pics[p1.key]) || (strict && x.clear && first[f]) || (x.not && x.not(q))) continue;
        said[q.roman] = 1; heads[h] = 1; if (p1) pics[p1.key] = 1; first[f] = 1; out.push(q);
      }
    });
    return out.length === n ? out : null;
  }

  /* akshars that are not in this word: at the top level, ones that look like the word's own */
  function strays(t, lex, n, close) {
    var tc = clustersOf(t.word), have = {}, out = [], bag = [], base = {};
    tc.forEach(function (k) { have[k] = 1; base[k.charAt(0)] = 1; });
    shuffle(lex).forEach(function (q) { if (!/\s/.test(q.word)) clustersOf(q.word).forEach(function (k) { if (!have[k] && LETTER.test(k)) { have[k] = 1; bag.push(k); } }); });
    if (close) bag = bag.filter(function (k) { return base[k.charAt(0)]; }).concat(bag);
    bag.forEach(function (k) { if (out.length < n && out.indexOf(k) < 0) out.push(k); });
    return out;
  }
  var LETTER = /^[\u0600-\u06FF\u0900-\u0DFF]+$/;
  function buildable(x, lo, hi) { var k = clustersOf(x.word); return k.length >= lo && k.length <= hi && k.every(function (z) { return LETTER.test(z); }); }

  function buildRound(pack, level, x) {
    x = x || {};
    var lex = rowsOf(pack), fam = x.kind === 'parivaar', pre = !!x.pre, met = metMap(), now = Date.now(), pid = pack.id;
    if (fam) lex = lex.filter(personOf);
    if (lex.length < 8) return null;
    var plan = (fam ? FPLAN : PLAN)[level], used = {}, heads = {}, pics = {}, said = {}, steps = [], againN = 0, dueN = 0;
    var again = {}, due = {};
    (x.again || []).forEach(function (id) { if (String(id).indexOf(pid + ':') === 0) again[String(id).slice(pid.length + 1)] = 1; });
    dueWords(pack, lex, now).forEach(function (w) { due[w.word] = 1; });
    var at = 0, all = lex.map(function (w, i) { var p1 = picOf(w); if (p1) at++; return { w: w, i: i, pic: p1, pi: p1 ? at : 1e6, r: Math.random() }; });
    function rank(q) {
      var w = q.w.word;
      if (again[w] && againN < 3) return 0;
      if (due[w] && dueN < 3) return 1;
      return (met[pid + ':' + w] ? 3 : 2) + q.r * 0.9 + (fam && level === 1 ? q.i * 0.04 : 0);
    }
    /* the next n words this little game can use; a word, a meaning and a picture are each met once a round */
    function take(n, ok, wide) {
      var got = [];
      [0, 1].forEach(function (far) {
        all.filter(function (q) { return !used[q.w.word] && ok(q) && (far || fam || again[q.w.word] || due[q.w.word] || (q.pic ? q.pi <= REACH_PIC[level - 1] : q.i < REACH[level - 1])); })
          .sort(function (a, b) { return rank(a) - rank(b); })
          .forEach(function (q) {
            var h = fam ? q.w.word : glossHead(q.w), pk = q.pic && q.pic.key;
            if (got.length >= n || used[q.w.word] || heads[h] || said[q.w.roman] || (pk && pics[pk])) return;
            used[q.w.word] = 1; heads[h] = 1; said[q.w.roman] = 1; if (pk) pics[pk] = 1;
            if (again[q.w.word]) againN++; else if (due[q.w.word]) dueN++;
            got.push(q);
          });
      });
      /* what is being met again comes first, then the shortest word */
      return got.sort(function (a, b) { return (again[a.w.word] ? 0 : 1) - (again[b.w.word] ? 0 : 1) || clustersOf(a.w.word).length - clustersOf(b.w.word).length; }).map(function (q) { return q.w; });
    }
    var pictured = function (q) { return !!q.pic; }, any = function () { return true; };
    plan.forEach(deal);
    function deal(pl) {
      var way = pl[0], n = pl[1], list, wordy = !!pl[2] && !pre;
      if (pre && way === 'khojo') way = fam ? 'tap' : 'suno';
      if (pre && way === 'read') way = 'tap';
      if (way === 'jodi') {
        list = take(n, wordy ? any : pictured);
        if (list.length < 3) return;
        var ps = !wordy && list.every(picOf), left = lex.filter(function (q) { return !used[q.word] && !heads[glossHead(q)] && !said[q.roman]; });
        var d = shuffle(left).filter(function (q) { var p1 = picOf(q); return ps ? p1 && !pics[p1.key] : gloss(q).length < 26; })[0];
        steps.push({ way: 'jodi', items: list, pics: ps, extra: d || null, quiet: wordy });
        return;
      }
      if (way === 'banao') {
        list = take(n, function (q) { return buildable(q.w, 2, pre ? 2 : level === 5 ? 5 : 3) && (!pre || fam || q.pic); });
        if (list.length < n) deal([fam ? 'tap' : 'suno', n - list.length]);   /* too few short words left: hear one instead */
      }
      else if (fam || way === 'khojo') list = take(n, any);
      else list = take(n, pre || level <= 2 ? pictured : any);
      list.forEach(function (t, k) {
        var st = { way: way, items: [t], t: t }, o = null;
        if (way === 'suno') { o = others(t, lex, k > 3 || pre && level > 3 ? 5 : 3, { pic: !!picOf(t) }); st.card = 'word'; st.face = picOf(t) ? 'pic' : 'mean'; }
        else if (way === 'dekho') { o = others(t, lex, 3, { clear: true }); st.card = picOf(t) ? 'pic' : 'mean'; st.face = 'word'; }
        else if (way === 'khojo') { o = others(t, lex, level === 5 && !fam ? 5 : 3, { alike: true }); st.card = 'sound'; st.face = 'word'; }
        else if (way === 'banao') { st.cl = clustersOf(t.word); st.tiles = shuffle(st.cl.concat(strays(t, lex, pre ? 1 : level === 5 ? 3 : 2, level === 5))); }
        else {
          st.who = personOf(t);
          if (way === 'pick') {   /* a word the person could also be called is never a wrong answer */
            st.at = st.who[Math.floor(Math.random() * st.who.length)];
            o = others(t, lex, 3, { not: function (q) { return personOf(q).indexOf(st.at) >= 0; } });
          }
        }
        if (o) { st.opts = shuffle([t].concat(o)); st.answer = st.opts.indexOf(t); }
        else if (/suno|dekho|khojo|pick/.test(way)) return;
        steps.push(st);
      });
    }
    var words = []; steps.forEach(function (s) { words = words.concat(s.items); });
    if (words.length < 4) return null;
    steps.push({ way: fam ? 'allfam' : 'all', items: words });
    return { steps: steps, words: words, again: again, due: due };
  }

  /* ==================================================================
     THE ENGINE
     It reports to the host (docs/32): one answer() a word at its first
     attempt, and done(). The host plays the right and wrong sounds; this
     file only says the words.
     ================================================================== */

  var SPK = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9v6h4l6 5V4L8 9z" fill="currentColor"/><path d="M17 8.5c1.6 2 1.6 5 0 7M19.6 6c3 3.4 3 8.6 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  var WAVE = '<span class="sw-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span>';
  var HAND = '<svg viewBox="0 0 48 48"><path d="M19 26V9a4 4 0 018 0v12l9 2c4 1 5 4 4 8l-2 9H21L10 29c-3-4 2-7 5-5z" fill="#FFFDF8" stroke="#14161A" stroke-width="3" stroke-linejoin="round"/></svg>';

  function shabd(host, opts, done) {
    opts = opts || {};
    injectCSS();
    var ST = W.IND_STAGE.use(host, opts), sc = scope(), finished = false;
    var level = parseInt(opts.level, 10); if (!(level >= 1 && level <= 5)) level = 3;
    var set = opts.setup || {}, still = !!(opts.calm || opts.reduced), pre = opts.band === '4-7';
    var pid = set.lang && packOf(set.lang) ? set.lang : tonguePackId() || 'hi';
    var kind = (opts.scope && opts.scope.mode === 'parivaar') || set.kind === 'parivaar' ? 'parivaar' : 'words';
    var PK = packOf(pid), RD = PK && (buildRound(PK, level, { kind: kind, pre: pre, again: opts.again }) || (kind = 'words', buildRound(PK, level, { kind: kind, pre: pre, again: opts.again })));
    var steps = RD ? RD.steps : [], si = -1, st = null, score = 0, asked = 0, wrote = 0, shape = '', fullH = 0, fullW = 0, roomH = 0, tags = {}, missed = [], el = {}, atEl = null, cur = null;
    var total = RD ? RD.words.length : 0;

    /* the check's seam (tools/check-quiz.js): it holds the answer, which the screen never does */
    var Z = { phase: 'ask', pack: pid, kind: kind, pre: pre, level: level, way: null, ways: steps.map(function (s) { return s.way; }), i: 0, total: total, id: null, right: [], wrong: [],
              score: 0, asked: 0, wroteBack: 0, final: false, said: [], result: null, words: RD ? RD.words.map(function (w) { return w.word; }) : [] };
    host.__shState = Z; host.__shPicOf = picOf;

    host.innerHTML = '<div class="sw-wrap" tabindex="-1"><div class="sw-top"></div><div class="sw-main"></div><div class="sw-mithu" aria-hidden="true"><span><img src="art/mithu.webp" alt="" draggable="false"></span></div></div>';
    el = { wrap: host.firstChild, top: host.querySelector('.sw-top'), main: host.querySelector('.sw-main'), bird: host.querySelector('.sw-mithu') };

    function L(x) { return ' lang="' + packLang(PK) + '"' + packDirAttr(PK); }
    function wHTML(w) { return '<span class="sw-w"' + L() + '>' + esc(w) + '</span>'; }
    function wordy(x, ro) { return wHTML(x.word) + (ro === false ? '' : '<span class="sw-ro">' + esc(x.roman) + '</span>'); }
    function chip(n) { return '<span class="sw-n" aria-hidden="true">' + n + '</span>'; }
    function idOf(x) { return pid + ':' + x.word; }
    function relOf(x) { var w = personOf(x); return w ? REL[w[0]][2] : ''; }

    /* ---- the shape of the screen ---- */
    function setClass() {
      var c1 = 'sw-wrap w-' + (st ? /^(tap|read|pick|allfam)$/.test(st.way) ? 'tree' : st.way : 'x') + (shape === 'wide' ? ' wide' : shape === 'side' ? ' side' : '') + (still ? ' still' : '') +
        (st && st.way === 'jodi' ? ' none' : '') + (st && (st.way === 'dekho' || st.way === 'banao') && el.top.querySelector('.pic') ? ' big' : '') + (shape === 'tall' && fullH < 590 ? ' low' : '') + (shape === 'tall' && fullW >= 640 && fullH >= 900 ? ' roomy' : '') + (el.held ? ' held' + (shape === 'side' || shape === 'tall' && fullH < 590 ? ' fold' : '') : '') + (Z.phase === 'told' || Z.phase === 'miss' ? ' told' : '') + (el.yes ? ' yes' : '') + (packLang(PK) === 'ur' ? ' rtl' : '') + (atEl ? ' away' : '');
      if (el.wrap.className !== c1) el.wrap.className = c1;
    }
    function onRoom(r) {
      var held = !!r.sheet;
      if (!held || !fullH) { fullH = r.h; fullW = r.w; }
      shape = r.w >= 900 && fullH >= 520 ? 'wide' : fullH < 470 && r.w > fullH * 1.4 ? 'side' : 'tall';
      roomH = r.h; el.held = held;
      if (held && shape === 'side') roomH = Math.max(76, W.innerHeight - r.sheet - el.wrap.getBoundingClientRect().top - 10);
      el.wrap.style.height = roomH + 'px';
      setClass(); layPairs(); fit(); seat(false);
    }
    /* letters step down together until every card holds its own */
    function fit() {
      var card = el.top.querySelector('.sw-card'), boxes = [[card, card ? [card] : []]];
      ['.sw-opts', '.sw-pairs', '.sw-all', '.sw-tray', '.sw-slots', '.sw-pick', '.sw-whole'].forEach(function (s) { var b = el.main.querySelector(s); if (b) boxes.push([b, Array.prototype.slice.call(b.querySelectorAll('.sw-opt,.sw-ak,.sw-slot')).concat(s === '.sw-whole' ? [b] : [])]); });
      boxes.forEach(function (b) {
        if (!b[0]) return;
        var s = 1, over = function () { return b[1].some(function (q) {
          if (!q.clientWidth) return false;
          if (q === card) { var a = q.firstElementChild, z = q.querySelector('.sw-ro') || a, R = q.getBoundingClientRect(); if (a.getBoundingClientRect().top < R.top + 1 || z.getBoundingClientRect().bottom > R.bottom - 1) return true; } else
          if (q.scrollHeight > q.clientHeight + 2 && !q.classList.contains('pic')) return true;
          return Array.prototype.some.call(q.querySelectorAll('.sw-w,.sw-m,.sw-ro'), function (w) { return w.scrollWidth > w.clientWidth + 1 || w.scrollWidth > q.clientWidth - 8; }); }); };
        b[0].style.setProperty('--s', 1);
        while (s > 0.42 && over()) { s -= 0.06; b[0].style.setProperty('--s', s.toFixed(2)); }
      });
    }

    /* ---- MITHU: on his perch, or on the right card ---- */
    function seat(hop) {
      var b = el.bird, pr = el.wrap.querySelector('.sw-perch'), W0 = el.wrap.getBoundingClientRect(), r, h, w, s, x, y;
      if (atEl && !el.wrap.contains(atEl)) atEl = null;
      if (!pr && !atEl) { b.style.display = 'none'; return; }
      b.style.display = '';
      h = pr ? Math.max(40, pr.getBoundingClientRect().height) : 90; w = h * 248 / 448;
      b.style.height = h + 'px'; b.style.width = w + 'px';
      if (atEl) {
        r = atEl.getBoundingClientRect(); s = Math.min(1, (shape === 'wide' ? 128 : 84) / h); if (/sw-per/.test(atEl.className)) s *= 0.8;
        x = Math.min(W0.width - w * s + 4, r.right - W0.left - w * s * 0.72); y = Math.max(shape === 'tall' && st.way !== 'jodi' ? -12 : 0, r.top - W0.top - h * s * (el.held ? 0.12 : 0.62));
      } else { r = pr.getBoundingClientRect(); s = 1; x = r.left - W0.left + (r.width - w) / 2; y = r.bottom - W0.top - h; }
      b.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) scale(' + s.toFixed(3) + ')';
      if (hop && !still) { var sp = b.firstChild; sp.className = ''; void sp.offsetWidth; sp.className = 'hop'; }
    }
    function goTo(node) { atEl = node; setClass(); seat(true); }
    onSay = function () {
      if (still || sc.dead) return;
      var sp = el.bird.firstChild, wv = el.top.querySelector('.sw-wave');
      sc.later(function () { sp.className = ''; void sp.offsetWidth; sp.className = 'say'; }, atEl ? 460 : 0);
      if (wv) { wv.classList.remove('on'); void wv.offsetWidth; wv.classList.add('on'); }
    };
    function say(x) {
      /* sound switched off in the middle of a listening card: it shows the sound instead */
      var w = el.top.querySelector('.snd .sw-wave');
      if (w && muted() && Z.phase === 'ask') { w.outerHTML = '<span class="sw-m">' + esc(x.roman) + '</span>'; fit(); }
      Z.said.push(idOf(x)); sayEntry(x, PK);
    }
    /* a card's word, a moment after it is dealt — and never over the next card, for a child who was quicker */
    function soon(x, ms) { var at = si; sc.later(function () { if (at === si && Z.phase === 'ask' && x && (!cur || x === cur)) say(x); }, ms); }

    /* ---- the card beside him ---- */
    function cardHTML(k, x) {
      var ro = !textLeaks(x);
      if (k === 'word') return '<button type="button" class="sw-card" data-go="say" aria-label="Hear it again">' + wordy(x, ro) + '<span class="sw-spk">' + SPK + '</span></button>';
      if (k === 'sound') return '<button type="button" class="sw-card snd" data-go="say" aria-label="Hear it again">' + (muted() ? '<span class="sw-m">' + esc(x.roman) + '</span>' : WAVE) + '<span class="sw-spk">' + SPK + '</span></button>';
      if (k === 'read') return '<div class="sw-card">' + wHTML(x.word) + '</div>';
      if (k === 'rel') return '<div class="sw-card"><span class="sw-m">' + esc(upper(REL[st.at][2])) + '</span></div>';
      var inner = k === 'face' ? '<span class="sw-pic">' + face(REL[personOf(x)[0]][0]) + '</span><span class="sw-ro">' + esc(upper(relOf(x))) + '</span>' : k === 'pic' ? picHTML(picOf(x)) : '<span class="sw-m">' + esc(upper(gloss(x))) + '</span>';
      var spoken = st.way === 'banao', c1 = 'sw-card' + (k === 'mean' ? ' txt' : ' pic');
      return spoken ? '<button type="button" class="' + c1 + '" data-go="say" aria-label="Hear the word">' + inner + '<span class="sw-spk">' + SPK + '</span></button>' : '<div class="' + c1 + '">' + inner + '</div>';
    }
    function top(k, x) { el.top.innerHTML = '<div class="sw-perch"></div>' + cardHTML(k, x); }

    /* ---- the next little game ---- */
    function next() {
      if (sc.dead || Z.phase === 'end') return;
      si++; st = steps[si]; if (ST.mood) ST.mood('');
      if (!st) return finish();
      Z.phase = 'ask'; Z.way = st.way; Z.final = /^all/.test(st.way); el.yes = false; atEl = null; cur = null; el.main.style.height = '';
      ST.title(NAMES[st.way], packEn(PK));
      ST.progress(asked, total + 1);
      setClass();
      if (st.way === 'jodi') pairs(); else if (st.way === 'banao') build(); else if (st.way === 'all') allWords(); else if (/^(tap|read|pick|allfam)$/.test(st.way)) tree(); else choose();
      setClass(); hook(); fit(); seat(false);
      if (D.activeElement === D.body || !host.contains(D.activeElement)) try { el.wrap.focus({ preventScroll: true }); } catch (e) {}
    }
    function hook() {
      Z.i = asked; Z.score = score; Z.asked = asked; Z.wroteBack = wrote; Z.id = st && st.t ? idOf(st.t) : null; Z.right = []; Z.wrong = [];
      if (!st || Z.phase !== 'ask') return;
      var q = function (s) { return Array.prototype.slice.call(el.main.querySelectorAll(s)); };
      if (st.opts) { Z.right = [st.answer]; Z.wrong = [(st.answer + 1) % st.opts.length]; Z.sel = '.sw-opt'; }
      else if (st.way === 'banao') {
        var left = st.tiles.map(function (c1, i) { return { c: c1, i: i }; }); Z.sel = '.sw-ak';
        Z.right = st.cl.map(function (c1) { var k = left.findIndex(function (z) { return z.c === c1; }); return left.splice(k, 1)[0].i; });
        Z.wrong = Z.right.slice().reverse(); if (Z.wrong.map(function (i) { return st.tiles[i]; }).join('') === st.t.word) Z.wrong[0] = left[0].i;
      } else if (st.way === 'jodi') {
        Z.sel = '.sw-opt'; var w = st.items.findIndex(function (z) { return !st.got[z.word]; }), n = st.items.length;
        if (w >= 0) { Z.id = idOf(st.items[w]); Z.right = [w, n + st.cards.indexOf(st.items[w])]; Z.wrong = [w, n + st.cards.findIndex(function (z) { return z !== st.items[w] && !st.got[z.word]; })]; }
      } else if (st.who || st.way === 'allfam') {
        Z.sel = '.sw-per'; var ps = q('.sw-per'), who = st.who || personOf(cur); if (cur) Z.id = idOf(cur);
        ps.forEach(function (b, i) { var p1 = b.getAttribute('data-p'); if (who.indexOf(p1) >= 0) Z.right = [i]; else if (p1 !== 'me' && !Z.wrong.length) Z.wrong = [i]; });
      } else if (st.way === 'all') { Z.sel = '.sw-opt'; Z.id = cur ? idOf(cur) : null; Z.right = [st.cards.indexOf(cur)]; Z.wrong = [st.cards.findIndex(function (z) { return z !== cur && !st.got[z.word]; })]; }
    }

    /* one report a word, at its first attempt */
    function report(x, right, way) {
      asked++; if (right) score++; else missed.push(x);
      var back = writeBack(pid, x.word, right, Date.now()); if (back) wrote++;
      if (typeof opts.answer === 'function') {
        try {
          opts.answer({ id: idOf(x), right: right, firstTry: true, skill: 'shabd.' + (kind === 'parivaar' ? 'parivaar' : way), objective: null, review: !!(RD.again[x.word] || RD.due[x.word]),
                        label: x.word, lang: packLang(PK), door: '#/wordcard/' + encodeURIComponent(idOf(x)), set: idOf(x) });
        } catch (e) {}
      }
      ST.progress(asked, total + 1);
      return back;
    }
    /* RIGHT: the card says so itself, Mithu goes to it and says the word, and the next one comes */
    function yes(x, node) {
      Z.phase = 'told'; el.yes = true; setClass(); fit(); goTo(node); hook();
      sc.later(function () { say(x); }, still ? 0 : 240);
      hold(still ? 1000 : 1900);
    }
    var goOn = null, openAt = 0;
    function hold(ms) { openAt = Date.now() + 260; goOn = sc.later(function () { goOn = null; next(); }, ms); }
    function skip() { if (Z.phase === 'told' && goOn && Date.now() > openAt) { W.clearTimeout(goOn); goOn = null; next(); } }
    /* A MISS holds: the word, how it is said, what it means — and what was tapped */
    function no(x, node, back, other, then) {
      Z.phase = 'miss'; setClass(); fit(); goTo(node); hook();
      var t = '<b>' + esc(x.roman) + '</b> — ' + esc(gloss(x)) + '.' + (other && other.word !== x.word ? ' You tapped <span' + L() + '>' + esc(other.word) + '</span>, ' + esc(gloss(other)) + '.' : '') +
        (kind === 'parivaar' ? ' Many families say it this way. Ask yours.' : back ? ' It is in your Bhasha words, to meet again.' : '');
      var show = function () { if (!sc.dead) { say(x); ST.miss({ answerHTML: '<span' + L() + '>' + esc(x.word) + '</span>', teachHTML: t }, function () { if (!sc.dead) (then || next)(); }); } };
      if (still) show(); else sc.later(show, 420);
    }

    /* ---- LISTEN · FIND THE WORD ---- */
    function optHTML(x, i, f, mini) {
      var ro = f === 'word' && st.way !== 'khojo' && !(st.card === 'mean' && textLeaks(st.t)) && !(st.way === 'pick' && textLeaks(x));
      var inner = f === 'pic' ? picHTML(picOf(x)) + '<span class="sw-cap">' + wordy(x) + '</span>' : f === 'mean' ? '<span class="sw-m">' + esc(upper(gloss(x))) + '</span><span class="sw-cap">' + wordy(x) + '</span>' :
        wordy(x, ro) + '<span class="sw-cap"><span class="sw-ro">' + (st.way === 'pick' ? (ro ? '' : esc(x.roman)) : (ro ? '' : esc(x.roman) + ' · ') + esc(gloss(x))) + '</span></span>';
      return '<div class="sw-cell' + (mini ? ' hear' : '') + '"><button type="button" class="sw-opt ' + f + '" data-i="' + i + '"' + (f === 'pic' ? ' aria-label="' + esc(upper(picOf(x).label)) + '"' : '') + '>' + chip(i + 1) + inner + '</button>' +
        (mini ? '<button type="button" class="sw-mini" data-hear="' + i + '" aria-label="Hear this word">' + SPK + '</button>' : '') + '</div>';
    }
    function choose() {
      top(st.card, st.t);
      var mini = st.way === 'dekho';
      el.main.innerHTML = '<div class="sw-opts n' + st.opts.length + (st.face === 'pic' ? ' pics' : '') + '" role="group" aria-label="' + (st.face === 'pic' ? 'Pictures' : 'Words') + '">' + st.opts.map(function (x, i) { return optHTML(x, i, st.face, mini); }).join('') + '</div>';
      if (st.card !== 'pic' && st.card !== 'mean') soon(st.t, still ? 60 : 320);
      if (!si) hand();
    }
    function pick(i) {
      if (Z.phase !== 'ask' || !st.opts[i]) return;
      noHand();
      var bs = el.main.querySelectorAll('.sw-opt'), right = i === st.answer, x = st.t;
      Array.prototype.forEach.call(bs, function (b, k) { b.disabled = true; var y = k === st.answer || k === i; b.classList.add(k === st.answer ? 'right' : k === i ? 'wrong' : 'dim'); if (!y) b.parentNode.classList.add('gone'); });
      var back = report(x, right, st.way);
      if (st.at) { tags[st.at] = x.word; tagUp(); if (!right) { Array.prototype.forEach.call(el.main.querySelectorAll('.sw-per:not(.glow)'), function (q) { q.classList.add('dim'); }); fold(); } }
      if (right) yes(x, bs[st.answer]); else no(x, bs[st.answer], back, st.opts[i]);
    }

    /* ---- MATCH: four words, five cards; each word has one try, and then the pair is made ---- */
    var sel = null;
    function pairs() {
      st.cards = shuffle(st.items.concat(st.extra ? [st.extra] : [])); st.got = {}; st.spot = st.cards.map(function (_, i) { return i; }); sel = null;
      el.top.innerHTML = '';
      var leak = !st.pics && st.cards.some(textLeaks), w = st.items.map(function (x, i) {
        return '<button type="button" class="sw-opt word" data-i="' + i + '" data-w="' + i + '">' + chip(i + 1) + wordy(x, !leak) + '</button>'; }).join('');
      el.main.innerHTML = '<div class="sw-pairs"><div class="sw-home"><div class="sw-perch"></div><p>Tap a word, then ' + (st.pics ? 'its picture' : 'what it means') + '</p></div>' + w + st.cards.map(function (x, i) {
        return '<button type="button" class="sw-opt ' + (st.pics ? 'pic" aria-label="' + esc(upper(picOf(x).label)) : 'mean') + '" data-i="' + (st.items.length + i) + '" data-c="' + i + '">' + chip(i + 1) + (st.pics ? picHTML(picOf(x)) : '<span class="sw-m">' + esc(upper(gloss(x))) + '</span>') + '</button>'; }).join('') + '</div>';
      layPairs();
      if (!si) hand();
    }
    function layPairs() {
      if (!st || st.way !== 'jodi' || !el.main.firstChild) return;
      var flat = shape === 'wide' || shape === 'side', q = function (s) { return el.main.querySelectorAll(s); }, put = function (b, a, z) { b.style.gridArea = (flat ? z + '/' + a : a + '/' + z); };
      put(q('.sw-home')[0], 1, 1);
      Array.prototype.forEach.call(q('[data-w]'), function (b, i) { put(b, i + 2, 1); });
      Array.prototype.forEach.call(q('[data-c]'), function (b, i) { put(b, st.spot[i] + 1, 2); });
    }
    function tapPair(b) {
      if (Z.phase !== 'ask' || b.disabled) return;
      noHand();
      var isW = b.hasAttribute('data-w'), x = isW ? st.items[+b.getAttribute('data-w')] : st.cards[+b.getAttribute('data-c')];
      if (isW && !st.quiet) say(x);
      if (!sel || sel.w === isW) {
        if (sel) sel.b.classList.remove('on');
        if (sel && sel.b === b) { sel = null; return; }
        sel = { b: b, w: isW, x: x }; b.classList.add('on');
        if (W.IND_SFX && !(isW && !st.quiet)) W.IND_SFX.play('tap');
        return;
      }
      var wd = isW ? x : sel.x, cd = isW ? sel.x : x, wb = isW ? b : sel.b, ok = wd === cd, back;
      sel.b.classList.remove('on'); sel = null;
      back = report(wd, ok, 'pair');
      var cb = el.main.querySelector('[data-c="' + st.cards.indexOf(wd) + '"]');
      if (ok) { join(wd, wb, cb, true); }
      else {
        var bad = el.main.querySelector('[data-c="' + st.cards.indexOf(cd) + '"]');
        cb.classList.add('right'); wb.classList.add('right'); bad.classList.add('wrong');
        no(wd, wb, back, null, function () { Z.phase = 'ask'; cb.classList.remove('right'); wb.classList.remove('right'); bad.classList.remove('wrong'); atEl = null; setClass(); join(wd, wb, cb, false); });
      }
    }
    /* the pair is made: the card slides across to its word, and both stay lit */
    function join(x, wb, cb, ok) {
      var ci = st.cards.indexOf(x), row = st.items.indexOf(x) + 1, was = {}, all = el.main.querySelectorAll('[data-c]');
      st.got[x.word] = 1;
      [wb, cb].forEach(function (b) { b.disabled = true; b.classList.add('got'); if (!ok) b.classList.add('told2'); });
      if (st.spot[ci] !== row) {
        Array.prototype.forEach.call(all, function (b, i) { was[i] = b.getBoundingClientRect(); });
        var o = st.spot.indexOf(row); if (o >= 0) st.spot[o] = st.spot[ci]; st.spot[ci] = row;
        layPairs();
        if (!still) Array.prototype.forEach.call(all, function (b, i) { var n = b.getBoundingClientRect(), dx = was[i].left - n.left, dy = was[i].top - n.top;
          if (dx || dy) { b.style.transition = 'none'; b.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; void b.offsetWidth; b.style.transition = ''; b.style.transform = ''; } });
      }
      if (ok) { goTo(wb); if (st.quiet) sc.later(function () { say(x); }, 200); }
      var left = st.items.filter(function (z) { return !st.got[z.word]; }).length;
      hook();
      if (!left) {
        Z.phase = 'told'; hook(); Array.prototype.forEach.call(all, function (b) { if (!b.classList.contains('got')) { b.disabled = true; b.classList.add('left'); } });
        hold(still ? 700 : 1700);
      }
    }

    /* ---- BUILD ---- */
    function build() {
      st.at2 = st.cl.map(function () { return -1; });
      top(kind === 'parivaar' ? 'face' : picOf(st.t) ? 'pic' : 'mean', st.t);
      el.main.innerHTML = '<div class="sw-slots"' + packDirAttr(PK) + ' role="group" aria-label="The word">' + st.cl.map(function (_, i) { return '<button type="button" class="sw-slot" data-slot="' + i + '" aria-label="Place ' + (i + 1) + '"></button>'; }).join('') + '</div>' +
        '<div class="sw-tray n' + st.tiles.length + '" role="group" aria-label="Letters">' + st.tiles.map(function (c1, i) { return '<button type="button" class="sw-ak" data-i="' + i + '">' + chip(i + 1) + wHTML(c1) + '</button>'; }).join('') + '</div>';
      slots();
      soon(st.t, still ? 60 : 320);
    }
    function slots() {
      var first = st.at2.indexOf(-1);
      Array.prototype.forEach.call(el.main.querySelectorAll('.sw-slot'), function (b, i) {
        var t = st.at2[i], full = t >= 0; b.classList.toggle('full', full); b.classList.toggle('now', i === first); b.disabled = !full;
        if ((b.getAttribute('data-t') || '-1') !== String(t)) { b.innerHTML = full ? wHTML(st.tiles[t]) : ''; b.setAttribute('data-t', t); }
      });
      Array.prototype.forEach.call(el.main.querySelectorAll('.sw-ak'), function (b, i) { b.disabled = st.at2.indexOf(i) >= 0 || first < 0; });
    }
    function lay(i) {
      var at = st.at2.indexOf(-1), b = el.main.querySelectorAll('.sw-ak')[i], r = b.getBoundingClientRect();
      if (Z.phase !== 'ask' || at < 0 || b.disabled) return;
      st.at2[at] = i; slots(); fit(); if (W.IND_SFX) W.IND_SFX.play('tap');
      var s = el.main.querySelectorAll('.sw-slot')[at], n = s.getBoundingClientRect(), w = s.firstChild;
      if (!still) { w.style.transform = 'translate(' + (r.left + r.width / 2 - n.left - n.width / 2) + 'px,' + (r.top + r.height / 2 - n.top - n.height / 2) + 'px)'; void w.offsetWidth; w.style.transition = 'transform .22s ease-out'; w.style.transform = ''; }
      if (st.at2.indexOf(-1) < 0) { if (still) built(); else sc.later(built, 300); }
    }
    function lift(i) { if (Z.phase === 'ask' && st.at2[i] >= 0 && st.at2.indexOf(-1) >= 0) { st.at2[i] = -1; slots(); if (W.IND_SFX) W.IND_SFX.play('tap'); } }
    function built() {
      if (Z.phase !== 'ask' || sc.dead) return;
      var x = st.t, made = st.at2.map(function (i) { return st.tiles[i]; }), ok = made.join('') === st.cl.join(''), back = report(x, ok, 'build');
      Array.prototype.forEach.call(el.main.querySelectorAll('.sw-slot,.sw-ak'), function (b) { b.disabled = true; });
      if (ok) {   /* the akshars close up into the word, set whole */
        el.main.style.height = el.main.offsetHeight + 'px';   /* so nothing above it moves */
        var s = el.main.querySelector('.sw-slots'), w = D.createElement('div'); w.className = 'sw-whole'; w.innerHTML = '<div>' + wordy(x) + '</div>'; s.parentNode.replaceChild(w, s);
        w.parentNode.removeChild(el.main.querySelector('.sw-tray'));
        yes(x, w);
      } else {
        Array.prototype.forEach.call(el.main.querySelectorAll('.sw-slot'), function (b, i) { if (made[i] !== st.cl[i]) b.classList.add('bad'); });
        no(x, el.main.querySelector('.sw-slot:last-child'), back, null);
      }
    }

    /* ---- THE FAMILY TREE ---- */
    function per(p1, i) {
      var r1 = REL[p1], me = p1 === 'me';
      return '<button type="button" class="sw-per' + (me ? ' me' : '') + '" data-p="' + p1 + '" data-i="' + i + '"' + (me ? ' disabled tabindex="-1"' : ' aria-label="' + esc(upper(r1[2])) + '"') + '><span class="sw-fc">' + face(r1[0]) + '</span><span class="sw-rel">' + esc(r1[1]) + '</span></button>';
    }
    function treeHTML() {
      var i = 0, row = function (a) { return '<div class="sw-row">' + a.map(function (p1) { return per(p1, i++); }).join('') + '</div>'; };
      return '<div class="sw-tree"><div class="sw-half"><h3>Father’s side</h3>' + row(['ff', 'fm']) + row(['feb', 'fyb', 'fs']) + row(['father']) + '</div>' +
        '<div class="sw-half"><h3>Mother’s side</h3>' + row(['mf', 'mm']) + row(['mb', 'ms']) + row(['mother']) + '</div>' +
        '<div class="sw-kids">' + ['eb', 'es', 'me', 'yb', 'ys'].map(function (p1) { return per(p1, i++); }).join('') + '</div></div>';
    }
    /* a person once named wears the name: the tree fills with the words this family says */
    function tagUp() {
      Array.prototype.forEach.call(el.main.querySelectorAll('.sw-per'), function (b) {
        var w = tags[b.getAttribute('data-p')], t = b.querySelector('.sw-tag'), rl = b.querySelector('.sw-rel');
        if (!w) { if (t) t.parentNode.removeChild(t); if (rl) rl.style.display = ''; return; }
        if (!t) { t = D.createElement('span'); t.className = 'sw-tag'; t.setAttribute('lang', packLang(PK)); b.appendChild(t); }
        t.textContent = w; if (rl) rl.style.display = 'none';
      });
    }
    /* the parts of the tree with nobody lit: a small phone folds them away under a miss */
    function fold() { Array.prototype.forEach.call(el.main.querySelectorAll('.sw-row,.sw-half,.sw-kids'), function (r) { r.classList.toggle('void', !r.querySelector('.sw-per:not(.dim)')); }); }
    function tree() {
      if (st.way === 'allfam') { tags = {}; call(); }
      else top(st.way === 'tap' ? 'word' : st.way === 'read' ? 'read' : 'rel', st.t);
      el.main.innerHTML = treeHTML() + (st.way === 'pick' ? '<div class="sw-pick" role="group" aria-label="Words">' + st.opts.map(function (x, i) { return optHTML(x, i, 'word', true); }).join('') + '</div>' : '');
      if (st.way === 'pick') { delete tags[st.at]; Array.prototype.forEach.call(el.main.querySelectorAll('.sw-per'), function (b) { b.disabled = true; if (b.getAttribute('data-p') === st.at) b.classList.add('glow'); }); }
      tagUp();
      if (st.way === 'tap') soon(st.t, still ? 60 : 320);
      if (!si) hand();
    }
    function tapPerson(b) {
      var p1 = b.getAttribute('data-p');
      if (Z.phase !== 'ask' || p1 === 'me') return;
      if (st.way === 'allfam') return found(personOf(cur).indexOf(p1) >= 0, b);
      if (!st.who || st.opts) return;
      noHand();
      var ok = st.who.indexOf(p1) >= 0, x = st.t, back = report(x, ok, 'parivaar'), first = null;
      Array.prototype.forEach.call(el.main.querySelectorAll('.sw-per'), function (q) { var hit = st.who.indexOf(q.getAttribute('data-p')) >= 0; q.disabled = true; q.classList.add(hit ? 'right' : q === b ? 'wrong' : 'dim'); if (hit && (!first || q === b)) first = q; });
      st.who.forEach(function (k) { tags[k] = x.word; }); tagUp(); fold();
      if (ok) yes(x, b); else no(x, first, back, null);
    }

    /* ---- ALL TOGETHER: every word of the round on one board, and Mithu calls them. Nothing is reported:
            this is where a word that got away is met again ---- */
    var calls = [], tries = 0;
    function line() { calls = missed.concat(shuffle(st.items.filter(function (x) { return missed.indexOf(x) < 0; }))).slice(0, 8); st.n = calls.length; }
    function call() {
      if (!calls.length) line();
      cur = calls[0]; tries = 0;
      el.top.innerHTML = '<div class="sw-perch"></div>' + cardHTML('sound', cur);
      soon(cur, still ? 60 : 380);
    }
    function allWords() {
      st.cards = shuffle(st.items); st.got = {}; line();
      el.main.innerHTML = '<div class="sw-all n' + st.cards.length + '">' + st.cards.map(function (x, i) { var p1 = picOf(x), show = p1 && level <= 2, leak = textLeaks(x);
        return '<button type="button" class="sw-opt word' + (show ? ' row' : '') + '" data-i="' + i + '">' + chip(i + 1) + (show ? picHTML(p1) : '') + '<span class="sw-bd">' + wordy(x, !leak && level < 5) + '<span class="sw-cap sw-ro">' + esc(gloss(x)) + '</span></span></button>'; }).join('') + '</div>';
      call();
    }
    function found(ok, b) {
      if (Z.phase !== 'ask') return;
      var x = cur;
      if (!ok) {
        tries++; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); if (W.IND_SFX) W.IND_SFX.play('tap');
        if (tries >= 2) glow(x);
        return say(x);
      }
      calls.shift();
      Array.prototype.forEach.call(el.main.querySelectorAll('.glow'), function (q) { q.classList.remove('glow'); });
      if (st.way === 'all') { st.got[x.word] = 1; b.disabled = true; b.classList.add('got'); if (gloss(x).length < 24) b.classList.add('open'); fit(); }
      else { personOf(x).forEach(function (k) { tags[k] = x.word; }); tagUp(); }
      if (W.IND_SFX) W.IND_SFX.play('tap');
      Z.phase = 'locked'; goTo(b);
      if (!calls.length) {
        if (W.IND_STAGE.petals && !still) W.IND_STAGE.petals(el.wrap);
        cur = null; hook(); sc.later(finish, still ? 400 : 1300); return;
      }
      hook();
      sc.later(function () { atEl = null; Z.phase = 'ask'; call(); setClass(); fit(); seat(true); hook(); }, still ? 200 : 760);
    }
    function glow(x) {
      if (st.way === 'all') el.main.querySelectorAll('.sw-opt')[st.cards.indexOf(x)].classList.add('glow');
      else Array.prototype.forEach.call(el.main.querySelectorAll('.sw-per'), function (b) { if (personOf(x).indexOf(b.getAttribute('data-p')) >= 0) b.classList.add('glow'); });
    }

    /* the first time ever: a hand goes over the cards. It never rests on the right one */
    var handEl = null;
    function noHand() { if (handEl) { handEl.parentNode && handEl.parentNode.removeChild(handEl); handEl = null; } }
    function hand() {
      if (still || !opts.stage || !W.BI || Object.keys(metMap()).length) return;
      sc.later(function () {
        var b = el.main.firstChild, r, w;
        if (!b || Z.phase !== 'ask') return;
        r = b.getBoundingClientRect(); w = el.wrap.getBoundingClientRect();
        handEl = D.createElement('span'); handEl.className = 'sw-hand'; handEl.setAttribute('aria-hidden', 'true'); handEl.innerHTML = HAND;
        handEl.style.left = (r.left - w.left + r.width * 0.2) + 'px'; handEl.style.top = (r.top - w.top + r.height * 0.55) + 'px'; handEl.style.setProperty('--hx', Math.round(r.width * 0.5) + 'px');
        el.wrap.appendChild(handEl); sc.later(noHand, 6200);
      }, 60);
    }

    function finish() {
      if (Z.phase === 'end') return;
      Z.phase = 'end'; hushAudio();
      var ratio = asked ? score / asked : 0, n = 0, more = 0, m = metMap(), k;
      for (k in m) if (m.hasOwnProperty(k)) { if (k.indexOf(pid + ':') === 0) n++; else more++; }
      Z.result = { win: asked > 0 && ratio >= 0.5, score: score, asked: asked, firstTryRight: score, level: level,
                   levelNext: ratio >= 0.8 ? Math.min(5, level + 1) : ratio < 0.5 ? Math.max(1, level - 1) : level };
      /* a child who plays in two languages sees this one's own count too; the host says the whole */
      if (n && more && missed.length < 3) Z.result.facts = [{ n: n, t: (n === 1 ? 'word in ' : 'words in ') + packEn(PK) }];
      hook(); host.__shDone = Z.result;
      if (finished) return;
      finished = true; sc.kill(); onSay = null;
      if (typeof done === 'function') done(Z.result);
    }

    /* input ----------------------------------------------------------- */
    sc.on(host, 'click', function (e) {
      if (Z.phase === 'told') { skip(); return; }
      var b = e.target.closest && e.target.closest('button');
      if (!b || b.disabled || Z.phase !== 'ask') return;
      if (b.getAttribute('data-go') === 'say') { noHand(); say(cur || st.t); }
      else if (b.hasAttribute('data-hear')) say(st.opts[+b.getAttribute('data-hear')]);
      else if (b.hasAttribute('data-slot')) lift(+b.getAttribute('data-slot'));
      else if (b.classList.contains('sw-ak')) lay(+b.getAttribute('data-i'));
      else if (b.classList.contains('sw-per')) tapPerson(b);
      else if (b.classList.contains('sw-opt')) { if (st.way === 'jodi') tapPair(b); else if (st.way === 'all') found(st.cards[+b.getAttribute('data-i')] === cur, b); else pick(+b.getAttribute('data-i')); }
    });
    sc.on(host, 'pointerdown', noHand);
    sc.on(D, 'keydown', function (e) {
      if (sc.dead || e.metaKey || e.ctrlKey || e.altKey) return;
      if (detached(host)) { sc.kill(); hushAudio(); return; }
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || ST.busy()) return;
      var k = e.key, list, i;
      if (Z.phase === 'told' && (k === 'Enter' || k === ' ')) { e.preventDefault(); skip(); return; }
      if (Z.phase !== 'ask') return;
      if (/^[0-9]$/.test(k)) {
        i = k === '0' ? 9 : +k - 1;
        list = el.main.querySelectorAll(st.way === 'jodi' ? (sel && sel.w ? '[data-c]' : '[data-w]') : st.way === 'banao' ? '.sw-ak' : st.opts || st.way === 'all' ? '.sw-opt' : '.sw-per:not(.me)');
        if (list[i] && !list[i].disabled) { e.preventDefault(); list[i].click(); }
      } else if (/^[rRsS]$/.test(k)) { if (cur || (st.t && !/^(dekho|read|pick)$/.test(st.way))) say(cur || st.t); }
      else if (k === 'Backspace' && st.way === 'banao') { e.preventDefault(); for (i = st.at2.length - 1; i >= 0; i--) if (st.at2[i] >= 0) { lift(i); break; } }
      else if (/^Arrow/.test(k)) { e.preventDefault(); move(k.slice(5)); }
    });
    /* the arrows go to the nearest card that way */
    function move(dir) {
      var bs = Array.prototype.filter.call(el.wrap.querySelectorAll('button'), function (b) { return !b.disabled && b.offsetParent; }), now = bs.indexOf(D.activeElement), a, best = null, bd = 1e9;
      if (!bs.length) return;
      if (now < 0) { a = el.main.querySelector('button:not([disabled])') || bs[0]; a.focus({ preventScroll: true }); return; }
      a = bs[now].getBoundingClientRect();
      bs.forEach(function (b) {
        if (b === bs[now]) return;
        var r = b.getBoundingClientRect(), dx = (r.left + r.right - a.left - a.right) / 2, dy = (r.top + r.bottom - a.top - a.bottom) / 2, along = dir === 'Right' ? dx : dir === 'Left' ? -dx : dir === 'Down' ? dy : -dy, off = Math.abs(dir === 'Right' || dir === 'Left' ? dy : dx);
        if (along > 4 && along + off * 2.2 < bd) { bd = along + off * 2.2; best = b; }
      });
      if (best) best.focus({ preventScroll: true });
    }

    var stop = function () { finished = true; Z.phase = 'end'; hushAudio(); onSay = null; sc.kill(); if (!opts.stage && ST.destroy) ST.destroy(); };
    stop.destroy = stop;
    if (!steps.length) {
      el.main.innerHTML = '<div class="sw-card"><span class="sw-m">These words have not loaded. Go back to Play and open the game again.</span></div>'; el.bird.style.display = 'none';
      Z.phase = 'none'; return stop;
    }
    /* the pictures of the round, fetched before they are asked for */
    steps.forEach(function (s) { (s.opts || s.items).concat(s.extra || []).forEach(function (x) { var p1 = picOf(x); if (p1 && p1.kind === 'img' && W.Image) { try { new W.Image().src = p1.src; } catch (e) {} } }); });
    ST.onRoom(onRoom);
    next();
    return stop;
  }

  /* ==================================================================
     WHAT THE START PAGE ASKS — the language, and which words
     ================================================================== */
  function setupList() {
    var ids = packIds();
    return [
      { id: 'lang', ask: 'Which language?', def: tonguePackId() || (ids.indexOf('hi') >= 0 ? 'hi' : ids[0]),
        options: ids.map(function (id) { var p1 = packOf(id); return { id: id, label: packNative(p1), lang: packLang(p1), sub: packEn(p1) }; }) },
      { id: 'kind', ask: 'Which words?', def: 'words', options: [{ id: 'words', label: 'Everyday words', sub: 'things, food, animals' }, { id: 'parivaar', label: 'Family words', sub: 'as many families say them' }] }
    ];
  }

  /* the pure parts, for tools/check-quiz.js */
  W.IND_SHABD = { round: buildRound, pic: picOf, person: personOf, rel: REL, leaks: textLeaks, setup: setupList, plan: PLAN, fplan: FPLAN };

  /* ==================================================================
     REGISTRY — after games.js, guarded so a standalone load still works.
     ================================================================== */
  W.IND_GAMES = W.IND_GAMES || [];
  W.IND_GAMES.push({
    id: 'shabd',
    name: 'Shabd Challenge',
    sub: 'words in your family’s language',
    icon: 'script',
    minutes: 4,
    blurb: 'Meet words in your family’s own language with Mithu the parrot: hear them, find them, match them, build them. Nine languages, and a family tree to fill with the names your family says.',
    tag: 'Words',
    teaches: true,
    levels: LEVELS,
    c: '#64263F',
    c2: '#FF8FB1',
    how: 'Mithu says a word. Find it, and he hops to it.',
    practised: 'words you can say at home, and how they are written',
    setup: setupList,
    set: { noun: 'words found' },
    engine: shabd
  });
})();
