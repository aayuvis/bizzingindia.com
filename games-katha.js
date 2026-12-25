/* Bizzing India — PLAY · Katha Chain, a tale put back together (docs/32, docs/34).

   A tale is a box of five pictures. A child plays by looking: the pictures are drawn so that no two
   of one tale can be mistaken for each other, and each carries a few of the tale's own words.

     L1 Chitra Kadi  the box has three empty windows: what happened first, and then, and last.
                     When it is right the doors open and the whole tale goes by, once, in order
     L2 Kadi         a chain of four or five that has come apart: look at each one large, move it
                     along, open the box
     L3 Aage kya?    two pictures and a shut door: which of these is behind it?
     L4 Kisne kaha?  a line from the tale, and three who might have said it
     L5 Seekh        the tale in its box, and three true lessons: which one is this tale's?

   EDITORIAL (docs/05, binding):
   - Only Katha tales, and only those app/data-katha-chain.js flags `katha_chain: true` — a list
     chosen by explicit rule (collection + badge), reviewed, never inferred here. An Itihaas story is
     never shuffled into fiction; an Aaj story is not used; sacred narratives are never cut up.
   - Every caption, line and lesson is the story data's own words (data-stories*.js). Captions are cut
     from their scene in data-katha-chain.js, never rewritten. Narration is the app's recorded clip.
   - Pictures are never numbered before the answer (that would hand over the order).
   - A wrong picture is another tale's real picture; a wrong lesson is another tale's true lesson.
   - Harm is drawn no further than the words go. Nobody here is a sacred figure.
   - The box is in the manner of the kaavad, the painted story-box of Rajasthan, and says so
     (sahapedia.org/evolving-storyline-rajasthans-kaavad, read 24 Dec 2026).
   - The flags await the named reviewer: review: true, opened by the owner before that review.

   Contract: docs/32. One answer() per item at its first attempt; the host counts, sounds and pays.
   What was missed comes back once before the round ends, unreported. Touch and keys both: tap or
   drag; arrows, Space, Enter and the number keys. */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : null;
  if (!W) return;
  var D = W.document;

  /* ================================================================ THE LOOK */
  var CSS = [
    '.kc{--kr:#D8432F;--kr2:#A02B1C;--kin:#43140F;--kgold:#FFC233;position:relative;width:100%;font-family:var(--body);color:var(--gi);-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}',
    '.kc>*{position:absolute;box-sizing:border-box}',
    '.kc-q{left:0;right:0;top:0;z-index:3}.kc-q .gx-q{font-size:clamp(26px,7.2vw,46px)}.kc-q small{display:block;margin-top:4px;font:700 17px/1.25 var(--body);letter-spacing:0;color:var(--gi)}',
    '@media (max-height:480px){.kc-q .gx-q{font-size:27px}.kc-q small{display:none}}',
    /* a picture of the tale, and a few of its words */
    '.kc-panel{left:0;top:0;display:flex;flex-direction:column;padding:5px;border-radius:22px;background:var(--block);color:var(--text);box-shadow:0 6px 0 var(--edge);cursor:pointer;overflow:hidden;z-index:4;touch-action:manipulation;',
    '  transform:translate(var(--x),var(--y));transition:transform .32s cubic-bezier(.25,.9,.3,1.06),width .32s cubic-bezier(.25,.9,.3,1),height .32s cubic-bezier(.25,.9,.3,1),opacity .2s,background-color .2s}',
    '.kc-panel[data-drag]{touch-action:none}.kc-panel[aria-disabled="true"]{cursor:default}',
    '.kc-pic{position:relative;flex:1 1 0;min-height:0;min-width:0;border-radius:17px;overflow:hidden;background:var(--card2);pointer-events:none}.kc-pic>svg,.kc-pic>img{position:absolute;left:0;top:0;width:100%;height:100%;display:block;object-fit:cover}',
    '.kc-words{flex:none;display:flex;align-items:center;gap:6px;padding:5px 4px 4px 8px;min-width:0}',
    '.kc-cap{flex:1;min-width:0;font-family:var(--display);font-weight:800;font-size:var(--fs,18px);line-height:1.14;letter-spacing:-.015em;color:inherit;text-wrap:balance}',
    '.kc-say{position:relative;flex:none;width:44px;height:44px;border:0;padding:0;border-radius:50%;display:grid;place-items:center;background:var(--card2);color:var(--text);cursor:pointer}.kc-say svg{width:24px;height:24px}@media (hover:hover){.kc-say:hover{background:var(--k1);color:#14161A}}.kc-say.on{background:var(--k1);color:#14161A}',
    '.kc-panel.wide{flex-direction:row}.kc-panel.wide .kc-pic{flex:0 0 var(--pw)}.kc-panel.wide .kc-words{flex:1 1 0;flex-direction:column;align-items:flex-start;justify-content:center;gap:4px;padding:0 6px 0 12px}.kc-panel.wide .kc-cap{flex:none;width:100%}.kc-panel.wide.flat .kc-words{flex-direction:row;align-items:center}.kc-panel.wide.flat .kc-cap{flex:1;width:auto}',
    '.kc-panel.wee{padding:4px;border-radius:16px}.kc-panel.wee .kc-pic{border-radius:12px}.kc-panel.wee .kc-words{display:none}',
    '.kc-panel.slim .kc-say{display:none}.kc-panel.slim .kc-words{padding:4px 4px 3px 6px}.kc-panel[data-say]{cursor:pointer}',
    '.kc-panel.ok{background:var(--ok);color:#14161A;z-index:5}.kc-panel.dim{opacity:.45}.kc-panel.in{opacity:0;transition:none}.kc-panel.gone{opacity:0;pointer-events:none}',
    '.kc-panel.look{background:var(--gi);z-index:6}.kc-panel.held{background:var(--k1);z-index:7;box-shadow:0 13px 0 var(--edge)}.kc-panel.hot{background:var(--k1)}',
    '.kc-panel.lift{z-index:20;transition:width .2s,height .2s;box-shadow:0 16px 0 var(--edge)}',
    '.kc-panel:not([aria-disabled="true"]):active{transform:translate(var(--x),calc(var(--y) + 4px));box-shadow:0 2px 0 var(--edge)}.kc-panel.lift:active{transform:translate(var(--x),var(--y));box-shadow:0 16px 0 var(--edge)}',
    '@media (hover:hover){.kc-panel:not([aria-disabled="true"]):hover{transform:translate(var(--x),calc(var(--y) - 4px))}.kc-panel.lift:hover{transform:translate(var(--x),var(--y))}}',
    '.kc .kc-f:focus-visible,.kc button:focus-visible{outline:5px solid var(--gi);outline-offset:3px}',
    '.kc-n{position:absolute;left:0;top:0;width:28px;height:28px;border-radius:14px 0 14px 0;display:grid;place-items:center;background:var(--gi);color:var(--g);font:900 16px/1 var(--display);z-index:2}',
    /* the story box: a red box with a roof, and windows a picture goes into */
    '.kc-box{z-index:1;border-radius:14px;background:var(--kr);box-shadow:0 7px 0 var(--kr2)}.kc-box svg.roof{position:absolute;left:-8px;right:-8px;bottom:100%;width:calc(100% + 16px);height:var(--rf,22px);display:block;margin-bottom:-3px}',
    '.kc-box b{position:absolute;left:12px;right:12px;bottom:0;height:var(--th,0);display:flex;align-items:center;justify-content:center;text-align:center;color:#FFFDF8;font:900 var(--tf,20px)/1.08 var(--display);letter-spacing:-.02em;text-wrap:balance}',
    '.kc-win{z-index:2;border-radius:16px;background:var(--kin);box-shadow:inset 0 0 0 3px var(--kgold)}.kc-win.next{box-shadow:inset 0 0 0 5px var(--kgold)}.kc-win.hot{background:var(--kgold)}',
    /* the shut door of "what happens next" */
    '.kc-leaf{position:absolute;top:0;bottom:0;width:50%;background:var(--kr);overflow:hidden}.kc-leaf svg{position:absolute;left:0;top:0;width:100%;height:100%}.kc-leaf.l{left:0;transform-origin:0 50%;border-radius:12px 0 0 12px}.kc-leaf.r{right:0;transform-origin:100% 50%;border-radius:0 12px 12px 0}',
    '.kc-door{left:0;top:0;z-index:3;border-radius:18px;transform:translate(var(--x),var(--y));transition:background-color .15s}.kc-door.hot .kc-leaf{filter:brightness(1.2)}.kc-door span{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:var(--kgold);color:#14161A;display:grid;place-items:center;font:900 28px/1 var(--display)}',
    /* the one being looked at */
    '.kc-big{left:0;top:0;z-index:3;display:flex;flex-direction:column;padding:6px;border-radius:26px;background:var(--block);color:var(--text);box-shadow:0 6px 0 var(--edge);transform:translate(var(--x),var(--y));overflow:hidden}.kc-big .kc-pic{border-radius:20px}',
    '.kc-big .kc-cap{flex:none;display:flex;align-items:center;justify-content:center;text-align:center;padding:4px 8px 0;height:var(--ch)}.kc-ctl{flex:none;display:grid;grid-template-columns:1fr auto 1fr;gap:8px;padding:6px 2px 2px}',
    '.kc-ctl button{min-height:50px;border:0;border-radius:16px;display:flex;align-items:center;justify-content:center;gap:6px;padding:0 10px;background:var(--card2);color:var(--text);font:800 17px/1 var(--body);cursor:pointer}.kc-ctl button svg{width:22px;height:22px;flex:none}@media (hover:hover){.kc-ctl button:hover{background:var(--k1);color:#14161A}}.kc-ctl button[disabled]{opacity:.35;pointer-events:none}.kc-ctl .kc-say{width:auto;min-width:64px;height:auto;border-radius:16px}',
    '.kc-big.wide{flex-direction:row;gap:14px}.kc-big.wide .kc-pic{flex:0 0 var(--pw)}.kc-big.wide .side{flex:1;display:flex;flex-direction:column;justify-content:center;gap:14px;min-width:0;padding-right:10px}.kc-big.wide .kc-cap{justify-content:flex-start;text-align:left;height:auto;padding:0 4px}.kc-big.wide .kc-ctl{grid-template-columns:1fr 1fr}.kc-big.wide .kc-ctl .kc-say{grid-column:1/3;order:3}.kc-big.low .side{gap:6px}.kc-big.wide.low .kc-ctl{grid-template-columns:1fr auto 1fr}.kc-big.wide.low .kc-ctl .kc-say{grid-column:auto;order:0}',
    '.kc-links{left:0;top:0;z-index:2;pointer-events:none;overflow:visible}.kc-links path{fill:none;stroke:var(--gi);stroke-width:5}.kc-links.gold path{stroke:var(--k1)}',
    '.kc-foot{left:0;right:0;z-index:8;display:flex;justify-content:center}.kc-foot .btn{width:min(100%,460px);min-height:58px;font-size:22px}',
    /* who said it */
    '.kc-talk{left:0;top:0;z-index:6;display:flex;align-items:center;justify-content:center;gap:10px;padding:12px 16px;border-radius:26px;background:var(--block);color:var(--text);box-shadow:0 6px 0 var(--edge);transform:translate(var(--x),var(--y));transition:transform .3s,height .3s,width .3s}.kc-talk p{margin:0;flex:1;font:900 var(--fs,26px)/1.14 var(--display);letter-spacing:-.02em;text-align:center;text-wrap:balance}',
    '.kc-tail{z-index:5;pointer-events:none;overflow:visible;left:0;top:0}.kc-tail path{fill:var(--block)}',
    '.kc-ground{left:0;top:0;border-radius:28px;overflow:hidden;z-index:1;transform:translate(var(--x),var(--y));box-shadow:0 6px 0 var(--edge)}.kc-ground svg{position:absolute;left:0;top:0;width:100%;height:100%}',
    '.kc-who{left:0;top:0;z-index:4;border:0;padding:0;background:none;color:#14161A;cursor:pointer;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;transform:translate(var(--x),var(--y));transition:transform .3s cubic-bezier(.3,1.4,.5,1),opacity .2s;font-family:var(--body)}.kc-who svg{flex:1 1 0;min-height:0;width:100%;overflow:visible}',
    '.kc-who span{flex:none;max-width:100%;padding:7px 11px;border-radius:14px;background:#FFFDF8;box-shadow:0 4px 0 rgba(20,22,26,.28);font:900 var(--fn,18px)/1.05 var(--display);letter-spacing:-.02em;margin-bottom:6px}@media (hover:hover){.kc-who:hover span{background:var(--k1)}}.kc-who.ok span{background:var(--ok)}.kc-who.dim{opacity:.4}.kc-who[disabled]{cursor:default}.kc-who.ok svg{animation:kc-hop .5s ease-out 2}@keyframes kc-hop{40%{transform:translateY(-9%)}}',
    /* the lesson */
    '.kc-opt{left:0;top:0;z-index:4;display:flex;align-items:center;gap:12px;border:0;border-radius:22px;padding:8px 14px 8px 10px;background:var(--block);color:var(--text);box-shadow:0 6px 0 var(--edge);cursor:pointer;text-align:left;transform:translate(var(--x),var(--y));transition:transform .15s,background-color .2s,opacity .2s;font-family:var(--body)}.kc-opt i{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:var(--gi);color:var(--g);font:900 18px/1 var(--display);font-style:normal}',
    '.kc-opt span{flex:1;min-width:0;font-weight:700;font-size:var(--fs,18px);line-height:1.22}.kc-opt.up{flex-direction:column;align-items:flex-start;padding:16px 18px}.kc-opt.up span{flex:none}.kc-opt small{display:block;margin-top:6px;font:700 14px/1.2 var(--body);color:var(--muted)}.kc-opt.ok{background:var(--ok);color:#14161A}.kc-opt.ok small{color:#14161A}.kc-opt.dim{background:var(--soft);color:var(--gi);box-shadow:none}.kc-opt.dim small{color:var(--gi)}',
    '.kc-opt:not([disabled]):active{transform:translate(var(--x),calc(var(--y) + 4px));box-shadow:0 2px 0 var(--edge)}@media (hover:hover){.kc-opt:not([disabled]):hover{transform:translate(var(--x),calc(var(--y) - 4px))}}',
    /* the box opens */
    '.kc-show{left:0;top:0;z-index:9;transform:translate(var(--x),var(--y));transition:transform .3s,width .3s,height .3s;padding:12px;border-radius:20px;background:var(--kr);box-shadow:0 8px 0 var(--kr2);perspective:1100px;cursor:pointer}.kc-show svg.roof{position:absolute;left:-8px;bottom:100%;width:calc(100% + 16px);height:24px;margin-bottom:-3px}',
    '.kc-screen{position:absolute;left:12px;top:12px;right:12px;bottom:12px;border-radius:12px;overflow:hidden;background:var(--kin)}.kc-screen>div{position:absolute;left:0;top:0;right:0;bottom:0;animation:kc-in .28s ease-out both}.kc-screen svg,.kc-screen img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}@keyframes kc-in{from{opacity:0;transform:translateX(9%)}}',
    '.kc-show .kc-leaf{top:12px;bottom:12px;width:calc(50% - 12px);z-index:3;transition:transform .55s cubic-bezier(.5,.1,.3,1),opacity .2s .4s;backface-visibility:hidden}.kc-show .kc-leaf.l{left:12px}.kc-show .kc-leaf.r{right:12px}.kc-show.open .kc-leaf.l{transform:rotateY(-112deg);opacity:0}.kc-show.open .kc-leaf.r{transform:rotateY(112deg);opacity:0}',
    '.kc-line{left:0;right:0;z-index:8;margin:0;display:flex;align-items:center;justify-content:center;text-align:center;color:var(--gi);font:900 var(--fs,26px)/1.12 var(--display);letter-spacing:-.025em;text-wrap:balance}',
    '.kc-credit{left:0;right:0;z-index:2;margin:0;text-align:center;font:600 13px/1.2 var(--body);color:var(--gi)}',
    '.kc-pal{z-index:2;left:0;top:0;pointer-events:none;transform:translate(var(--x),var(--y));transition:transform .4s cubic-bezier(.3,.8,.3,1)}.kc-pal .gx-pal{display:block;height:100%}',
    '.kc-hand{z-index:30;left:0;top:0;width:46px;height:46px;pointer-events:none;transform:translate(var(--x),var(--y));transition:transform .45s cubic-bezier(.3,.8,.3,1)}.kc-hand svg{width:100%;height:100%;filter:drop-shadow(0 4px 3px rgba(20,22,26,.35))}.kc-hand.tap svg{animation:kc-tap .4s ease-out}@keyframes kc-tap{40%{transform:scale(.8)}}',
    '.kc-hear{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px 0 12px;margin-top:8px;border:0;border-radius:14px;background:var(--card2);color:var(--text);font:800 16px/1 var(--body);cursor:pointer}.kc-hear svg{width:22px;height:22px}',
    '.kc-wait{position:static;margin:auto;max-width:560px;padding:26px;text-align:center}.kc-wait h3{margin:0 0 8px;font:900 28px/1.05 var(--display);letter-spacing:-.03em}.kc-wait p{margin:0 0 18px;font:500 17px/1.4 var(--body)}.kc.sit{display:flex}',
    '.kc.calm *,.kc.calm{transition:none!important;animation:none!important}',
    '@media (prefers-reduced-motion:reduce){.kc *{transition:none!important;animation:none!important}}'
  ].join('\n');
  function injectCSS() {
    if (!D || D.getElementById('kc-css')) return;
    var s = D.createElement('style'); s.id = 'kc-css'; s.textContent = CSS;
    (D.head || D.documentElement).appendChild(s);
  }

  /* ================================================================ THE PICTURES
     A panel is a drawn ground with the tale's own characters on it: the app's painted ones (their halo cut
     away, art/games/cut) and, for who the app never painted, flat ones drawn here to stand beside them.
     A picture is written as words —  'river/n | moon 120 26 20 | croc 92 104 40 f'  — a ground, then who and
     what: a name, where it stands (x, foot y), how tall, and how (f turned round, r tilt, o see-through,
     and for a person: p pose, m mood). 160 across, 120 down. */
  var INK = '#4A2417';
  var PIC = { ox: 'av/pt_bull.webp', crow: 'av/pt_crow.webp', jackal: 'av/pt_jackal.webp', lion: 'av/pt_lion.webp', monkey: 'av/pt_monkey.webp', mouse: 'av/pt_mouse.webp',
    rabbit: 'av/pt_rabbit.webp', tortoise: 'av/pt_tortoise.webp', royal: 'av/royal_elephant.webp', akbar: 'av/akbar.webp', birbal: 'av/birbal.webp', tansen: 'av/tansen.webp',
    croc: 'games/cut/croc.webp', deer: 'games/cut/deer.webp', eleph: 'games/cut/eleph.webp', crane: 'games/cut/crane.webp', courtier: 'games/cut/courtier.webp', guard: 'games/cut/guard.webp', parrot: 'games/cut/parrot.webp' };
  var WIDE = { croc: .8, deer: .87, eleph: 1.15, crane: .8, courtier: .6, guard: .73, parrot: .55 };   /* width over height; the painted avatars are square */

  function P(d, f, s, w) { return '<path d="' + d + '" fill="' + (f || 'none') + '"' + (s ? ' stroke="' + s + '" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-linejoin="round"' : '') + '/>'; }
  function C(x, y, r, f, s, w) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"' + (s ? ' stroke="' + s + '" stroke-width="' + (w || 2) + '"' : '') + '/>'; }
  function E(x, y, rx, ry, f, s, w, r) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '"' + (s ? ' stroke="' + s + '" stroke-width="' + (w || 2) + '"' : '') + (r ? ' transform="rotate(' + r + ' ' + x + ' ' + y + ')"' : '') + '/>'; }
  function R(x, y, w, h, r, f, s, sw) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + f + '"' + (s ? ' stroke="' + s + '" stroke-width="' + (sw || 2) + '"' : '') + '/>'; }
  function eye(x, y, s, shut) { s = s || 1; return shut ? P('M' + (x - 5 * s) + ' ' + y + 'q' + 5 * s + ' ' + 5 * s + ' ' + 10 * s + ' 0', '', INK, 2.2 * s) : E(x, y, 5.4 * s, 6.8 * s, '#3A1C14') + C(x + 1.8 * s, y - 2.6 * s, 2.1 * s, '#fff') + C(x - 1.6 * s, y + 2.4 * s, 1.1 * s, '#fff'); }

  /* a person, 100 tall, standing on (0,0) */
  var FOLK = {
    mother:  { top: '#C8325A', low: '#C8325A', hair: 'bun', veil: '#E8728F', trim: '#FFC233' },
    wife:    { top: '#1F8A7A', low: '#1F8A7A', hair: 'bun', veil: '#4DB8A6', trim: '#FFC233' },
    girl:    { top: '#F2A12E', low: '#E0653A', hair: 'plait', small: 1 },
    girl2:   { top: '#5AA9E6', low: '#3C78C2', hair: 'plait', small: 1 },
    daughter:{ top: '#7A4FC0', low: '#F2A12E', hair: 'plait' },
    boy:     { top: '#7CC46B', low: '#F4EFE2', hair: 'short', small: 1 },
    man:     { top: '#F2C14E', low: '#F4EFE2', hair: 'short' },
    farmer:  { top: '#8FB9A8', low: '#F4EFE2', hat: 'wrap', hc: '#E4572E', tash: 1 },
    gardener:{ top: '#7CC46B', low: '#F4EFE2', hat: 'wrap', hc: '#F2C14E' },
    hunter:  { top: '#9A6B3F', low: '#6E4A2B', hat: 'band', hc: '#C8325A', hair: 'short', tash: 1 },
    poor:    { top: '#C9B58F', low: '#E5D8BD', hair: 'short', thin: 1 },
    seller:  { top: '#FFFDF8', low: '#E0D7C2', hat: 'cap', hc: '#E4572E', tash: 1, fat: 1 },
    merchant:{ top: '#A24BB8', low: '#F4EFE2', hat: 'turban', hc: '#FFC233', tash: 1, fat: 1 },
    trader:  { top: '#2F8F9D', low: '#F4EFE2', hat: 'turban', hc: '#F4EFE2' },
    king:    { top: '#B3261E', low: '#F4EFE2', hat: 'crown', hc: '#FFC233', tash: 1, robe: '#FFC233' },
    raja:    { top: '#2C5AA8', low: '#F4EFE2', hat: 'jewel', hc: '#E4572E', tash: 1, robe: '#FFC233' },
    sage:    { top: '#F07A1E', low: '#F07A1E', hair: 'bald', beard: '#fff' },
    scholar: { top: '#F4EFE2', low: '#C8325A', hat: 'turban', hc: '#7A4FC0', tash: 1 },
    pupil:   { top: '#E4572E', low: '#F4EFE2', hair: 'short' },
    tenali:  { top: '#FFFDF8', low: '#F07A1E', hair: 'tuft', sash: '#C8325A' },
    gopal:   { top: '#F2C14E', low: '#F4EFE2', hair: 'bald', fat: 1, sash: '#E4572E' },
    gonu:    { top: '#5AA9E6', low: '#F4EFE2', hat: 'wrap', hc: '#C8325A', tash: 1 },
    thief:   { top: '#3D4552', low: '#2B323A', hat: 'mask', hc: '#2B323A' },
    judge:   { top: '#2B323A', low: '#2B323A', hat: 'turban', hc: '#F4EFE2', beard: '#D9D2C0' },
    carpenter:{ top: '#E9A34C', low: '#6E8FB8', hat: 'wrap', hc: '#4F9E77' },
    one:     { top: '#E4572E', low: '#F4EFE2', hat: 'turban', hc: '#F2C14E' },
    two:     { top: '#3C78C2', low: '#F4EFE2', hat: 'turban', hc: '#C6F065' },
    three:   { top: '#A24BB8', low: '#F4EFE2', hat: 'turban', hc: '#7FE3F2' },
    four:    { top: '#7CC46B', low: '#F4EFE2', hair: 'short' }
  };
  function person(o, pose, mood) {
    var sk = '#E3A875', w = o.fat ? 1.28 : o.thin ? .82 : 1, s = '', b = 15 * w, sh = '#D6915C';
    var arm = function (x, d) {
      var e = { d: [x * 1.5, -20], u: [x * 1.9, -58], p: [x * 2.5, -36], h: [x * .35, -22], w: [x * 2.1, -50] }[d] || [x * 1.5, -20];
      return P('M' + x + ' -36Q' + (x + e[0]) / 1.8 + ' ' + (d === 'u' ? -40 : (-36 + e[1]) / 2 + 4) + ' ' + e[0] + ' ' + e[1], '', INK, 9.5) + P('M' + x + ' -36Q' + (x + e[0]) / 1.8 + ' ' + (d === 'u' ? -40 : (-36 + e[1]) / 2 + 4) + ' ' + e[0] + ' ' + e[1], '', o.top, 6) + C(e[0], e[1], 4, sk, INK, 1.8);
    };
    var ps = { up: ['u', 'u'], point: ['d', 'p'], hold: ['h', 'h'], wave: ['d', 'u'], open: ['p', 'p'] }[pose] || ['d', 'd'], sit = pose === 'sit';
    if (o.hair === 'plait') s += P('M16 -66Q26 -50 20 -34', '', INK, 10) + P('M16 -66Q26 -50 20 -34', '', '#2B1710', 6.5) + C(20, -32, 3.6, '#E4572E', INK, 1.6);
    if (o.veil) s += P('M-26 -60Q-32 -100 0 -101Q32 -100 26 -60Q32 -36 22 -14H-22Q-32 -36 -26 -60Z', o.veil, INK);
    if (sit) s += E(0, -8, 24 * w, 9, o.low, INK) ; else if (o.veil) s += P('M-' + b + ' -40H' + b + 'L' + (b + 5) + ' -3H-' + (b + 5) + 'Z', o.low, INK);
    else s += R(-9 * w, -8, 7, 8, 2, '#5B3312', INK, 1.6) + R(2 * w, -8, 7, 8, 2, '#5B3312', INK, 1.6) + P('M-' + (b - 2) + ' -24H' + (b - 2) + 'L' + (b - 1) + ' -5H-' + (b - 1) + 'Z', o.low, INK);
    s += P('M-' + (b - 3) + ' -42H' + (b - 3) + 'Q' + (b + 1) + ' -28 ' + b + ' -14H-' + b + 'Q-' + (b + 1) + ' -28 -' + (b - 3) + ' -42Z', o.top, INK);
    if (o.robe) s += P('M-3 -42H3V-14H-3Z', o.robe); if (o.sash) s += P('M-' + (b - 3) + ' -40L' + (b - 2) + ' -16', '', o.sash, 5); if (o.trim) s += P('M-' + b + ' -15H' + b, '', o.trim, 3);
    s += arm(-(b - 3), ps[0]) + arm(b - 3, ps[1]);
    /* the head */
    if (o.hair === 'bun' && !o.veil) s += C(0, -98, 8, '#2B1710', INK);
    s += C(-24, -64, 5, sk, INK) + C(24, -64, 5, sk, INK) + E(0, -66, 25, 23, sk, INK);
    if (o.hair !== 'bald' && !o.veil) s += P('M-25 -66Q-28 -92 0 -92Q28 -92 25 -66Q20 -80 6 -82Q-12 -80 -25 -66Z', '#2B1710', INK);
    if (o.veil) s += P('M-24 -66Q-26 -90 0 -90Q26 -90 24 -66Q16 -84 0 -84Q-16 -84 -24 -66Z', '#2B1710') + P('M-27 -58Q-34 -98 0 -99Q34 -98 27 -58Q24 -90 0 -90Q-24 -90 -27 -58Z', o.veil, INK);
    if (o.hair === 'tuft') s += P('M-25 -66Q-27 -86 0 -89Q27 -86 25 -66Q22 -76 16 -80H-16Q-22 -76 -25 -66Z', sk, INK, 0) + P('M0 -90Q-2 -104 10 -104Q6 -98 6 -90Z', '#2B1710', INK) + P('M-6 -80H6M-6 -76H6', '', '#fff', 1.8);
    if (o.hat === 'turban' || o.hat === 'jewel') s += P('M-27 -72Q-32 -100 0 -103Q32 -100 27 -72Q14 -82 0 -80Q-14 -82 -27 -72Z', o.hc, INK) + P('M-24 -82Q0 -86 20 -99M-12 -98Q8 -92 25 -80', '', INK, 1.6);
    if (o.hat === 'jewel') s += P('M0 -84V-112Q8 -106 4 -96Z', '#7CC46B', INK, 1.6) + C(0, -84, 4.2, '#FFC233', INK, 1.6);
    if (o.hat === 'crown') s += P('M-24 -78L-28 -104L-13 -92L0 -110L13 -92L28 -104L24 -78Q0 -86 -24 -78Z', o.hc, INK) + C(0, -90, 3.6, '#E4572E') + C(-14, -87, 2.4, '#3C78C2') + C(14, -87, 2.4, '#3C78C2');
    if (o.hat === 'wrap') s += P('M-26 -72Q-28 -96 0 -97Q28 -96 26 -72Q0 -86 -26 -72Z', o.hc, INK) + P('M22 -80Q36 -82 34 -68Q28 -72 22 -74Z', o.hc, INK) + P('M-20 -82Q0 -92 20 -84', '', INK, 1.5);
    if (o.hat === 'cap') s += P('M-22 -78Q-18 -98 0 -98Q18 -98 22 -78Q0 -86 -22 -78Z', o.hc, INK);
    if (o.hat === 'band') s += P('M-26 -76Q0 -88 26 -76L25 -70Q0 -82 -25 -70Z', o.hc, INK);
    if (o.hat === 'mask') s += P('M-26 -72Q-28 -96 0 -97Q28 -96 26 -72Q0 -80 -26 -72Z', o.hc, INK);
    if (o.beard) s += P('M-20 -58Q-20 -34 0 -32Q20 -34 20 -58Q10 -50 0 -50Q-10 -50 -20 -58Z', o.beard, INK, 1.6);
    var dy = mood === 'sad' ? 2 : 0;
    s += eye(-10, -65 + dy, 1, mood === 'sleep' || mood === 'laugh') + eye(10, -65 + dy, 1, mood === 'sleep' || mood === 'laugh') + E(-17, -54, 4, 2.6, '#EE8D77') + E(17, -54, 4, 2.6, '#EE8D77');
    s += mood === 'sad' ? P('M-16 -77L-6 -80M16 -77L6 -80', '', INK, 2) : mood === 'cross' ? P('M-17 -80L-5 -75M17 -80L5 -75', '', INK, 2.6) : P('M-15 -77Q-10 -80 -5 -77M5 -77Q10 -80 15 -77', '', INK, 2);
    if (o.tash) s += P('M0 -53Q-9 -59 -15 -52Q-7 -48 0 -51Q7 -48 15 -52Q9 -59 0 -53Z', '#2B1710');
    s += mood === 'wow' || mood === 'cross' ? E(0, -47, 3.4, mood === 'wow' ? 4.4 : 3, '#8F2620', INK, 1.4) : mood === 'sad' ? P('M-4 -45Q0 -49 4 -45', '', INK, 2) : mood === 'laugh' ? P('M-7 -50Q0 -38 7 -50Z', '#8F2620', INK, 1.6) : P('M-5 -49Q0 -44 5 -49', '', INK, 2);
    return s;
  }
  /* birds, 60 tall, looking right; w raises the wings */
  function bird(c, o) {
    o = o || {}; var s = '', fly = o.w, neck = o.neck || 0, hx = 12 + neck * .2, hy = -34 - neck, k = o.sick;
    if (!fly) s += P('M-3 -4V0M5 -4V0', '', '#E07B1E', 3);
    s += P('M-14 -20L-32 ' + (fly ? -14 : -26) + 'L-28 -12Z', c.tail || c.b, INK) + E(-1, -16, 18, 13.5, c.b, INK);
    if (c.belly) s += E(4, -13, 11, 9, c.belly);
    if (neck) s += P('M8 -22Q16 ' + (-24 - neck / 2) + ' ' + hx + ' ' + hy, '', INK, 12) + P('M8 -22Q16 ' + (-24 - neck / 2) + ' ' + hx + ' ' + hy, '', c.b, 8.4);
    s += C(hx, hy, 14, c.h || c.b, INK) + (neck ? '' : '');
    if (c.face) s += E(hx + 3, hy + 1, 9.5, 9.5, c.face);
    if (c.crest) s += P('M' + (hx - 9) + ' ' + (hy - 10) + 'Q' + (hx - 14) + ' ' + (hy - 26) + ' ' + (hx + 2) + ' ' + (hy - 22) + 'Q' + (hx + 12) + ' ' + (hy - 20) + ' ' + (hx + 9) + ' ' + (hy - 11) + 'Z', c.crest, INK);
    if (c.ears) s += P('M' + (hx - 12) + ' ' + (hy - 6) + 'L' + (hx - 13) + ' ' + (hy - 21) + 'L' + (hx - 3) + ' ' + (hy - 13) + 'ZM' + (hx + 12) + ' ' + (hy - 6) + 'L' + (hx + 13) + ' ' + (hy - 21) + 'L' + (hx + 3) + ' ' + (hy - 13) + 'Z', c.b, INK);
    if (c.big) s += C(hx - 5, hy, 6.6, '#fff', INK, 1.4) + C(hx + 7, hy, 6.6, '#fff', INK, 1.4) + C(hx - 4, hy, 3.6, '#3A1C14') + C(hx + 6, hy, 3.6, '#3A1C14') + P('M' + (hx - 1) + ' ' + (hy + 5) + 'l5 0l-2.5 6z', '#F2A12E', INK, 1.4);
    else s += P('M' + (hx + 12) + ' ' + (hy - 3) + 'L' + (hx + 12 + (c.bl || 11)) + ' ' + (hy + 3) + 'L' + (hx + 10) + ' ' + (hy + 7) + 'Z', c.beak || '#F07A1E', INK, 1.8) + eye(hx + 3, hy - 1, .82, k) + E(hx - 2, hy + 7, 3, 2, '#EE8D77');
    if (c.wattle) s += E(hx + 12, hy + 12, 3, 4.5, '#E4572E', INK, 1.4);
    s += fly ? P('M-10 -22Q-24 -50 -6 -62Q8 -46 8 -22Z', c.w || c.b, INK) : P('M-12 -22Q4 -26 8 -14Q-2 -4 -12 -8Q-16 -14 -12 -22Z', c.w || c.b, INK);
    return s;
  }
  var BIRD = {
    goose: { b: '#FFFDF8', w: '#E3E6EA', beak: '#F07A1E' }, gold: { b: '#FFC233', w: '#F2A12E', h: '#FFD466', beak: '#F07A1E' }, dawn: { b: '#FFC9A8', w: '#FF9F7A', h: '#FFE0CC', beak: '#F07A1E' }, bald: { b: '#F3D3C2', w: '#E8BBA5', h: '#FFFDF8', beak: '#F07A1E' },
    wood: { b: '#3F7D4E', w: '#2B5A37', h: '#5FA85A', belly: '#E6DDB8', crest: '#E4572E', beak: '#6B7280', bl: 17 },
    quail: { b: '#A9713F', w: '#8A5526', h: '#B98350', belly: '#E8C99A', face: '#F0DDB8', beak: '#6E4A2B', bl: 7 },
    part: { b: '#8A6A4A', w: '#6B4E33', h: '#A9855E', belly: '#D9BE93', face: '#E8D6B5', beak: '#E4572E', bl: 7 },
    owl: { b: '#8A6A4A', w: '#6B4E33', h: '#9A7A58', belly: '#E8D6B5', ears: 1, big: 1 },
    hen: { b: '#D9733A', w: '#B55A28', h: '#E88A50', crest: '#E4572E', wattle: 1, beak: '#F2C14E', bl: 8 },
    hawk: { b: '#7A5230', w: '#5B3A20', h: '#F4EFE2', beak: '#F2C14E' },
    raven: { b: '#39415C', w: '#262C42', h: '#454E6B', beak: '#6B7280', bl: 13 }, egret: { b: '#FFFDF8', w: '#DDE4EE', beak: '#F07A1E', bl: 20 },
    twins: { b: '#3C9FB8', w: '#2C7D93', h: '#5CBBD1', beak: '#F2A12E' }
  };
  /* four legs, 60 tall, looking right */
  function beast(c, o) {
    o = o || {}; var s = '', L = c.long || 0, y = o.low ? 8 : 0;
    s += P('M-' + (24 + L) + ' ' + (-28 + y) + 'Q-' + (42 + L) + ' ' + (c.up ? -56 : -30) + ' -' + (36 + L) + ' ' + (c.up ? -62 : -12), '', INK, c.bushy ? 13 : 8) + P('M-' + (24 + L) + ' ' + (-28 + y) + 'Q-' + (42 + L) + ' ' + (c.up ? -56 : -30) + ' -' + (36 + L) + ' ' + (c.up ? -62 : -12), '', c.b, c.bushy ? 9 : 4.5);
    [-18 - L, -8 - L, 8, 18].forEach(function (x) { s += R(x - 4, -16 + y, 8, 16 - y, 3, c.leg || c.b, INK); });
    s += R(-26 - L, -36 + y, 52 + L, 25, 12, c.b, INK); if (c.belly) s += R(-18 - L, -21 + y, 38 + L, 9, 4, c.belly);
    if (o.pack) s += R(-18, -44 + y, 28, 12, 4, '#C8325A', INK);
    var hx = 27, hy = -46 + y + (o.head || 0);
    if (c.ear === 'long') s += E(hx - 9, hy - 24, 5, 15, c.b, INK, 2, -14) + E(hx + 6, hy - 24, 5, 15, c.b, INK, 2, 12) + E(hx - 9, hy - 23, 2.2, 9, '#F0B7A8', '', 0, -14);
    if (c.ear === 'point') s += P('M' + (hx - 15) + ' ' + (hy - 8) + 'L' + (hx - 13) + ' ' + (hy - 24) + 'L' + (hx - 2) + ' ' + (hy - 14) + 'ZM' + (hx + 14) + ' ' + (hy - 8) + 'L' + (hx + 14) + ' ' + (hy - 24) + 'L' + (hx + 3) + ' ' + (hy - 14) + 'Z', c.b, INK);
    if (c.ear === 'round') s += C(hx - 12, hy - 11, 5, c.b, INK) + C(hx + 11, hy - 11, 5, c.b, INK);
    s += E(hx, hy, 17, 15, c.b, INK) + E(hx + 6, hy + 7, 11, 7.5, c.snout || '#F4E3C8', INK, 1.4) + E(hx + 13, hy + 3, 3.2, 2.4, '#2B1710');
    if (c.ear === 'flop') s += E(hx - 14, hy + 1, 5.5, 11, c.dark || c.b, INK, 2, 14);
    s += eye(hx - 3, hy - 3, .8, o.shut) + eye(hx + 9, hy - 4, .74, o.shut);
    s += o.sing ? E(hx + 8, hy + 10, 4.5, 5.5, '#8F2620', INK, 1.5) : P('M' + (hx + 2) + ' ' + (hy + 10) + 'q5 4 9 0', '', INK, 1.6);
    if (o.red) s += E(hx + 8, hy + 11, 8, 4, '#D6263B') + E(20, -20 + y, 6, 7, '#D6263B');
    return s;
  }
  var BEAST = { dog: { b: '#D9964E', snout: '#F7E2BE', ear: 'flop', dark: '#9A6230', up: 1 }, donkey: { b: '#A7A3B3', snout: '#E9E4EC', ear: 'long' }, mongoose: { b: '#A9855E', snout: '#E8D6B5', ear: 'round', long: 12, bushy: 1, belly: '#CDAE84' }, pig: { b: '#6B5A4E', snout: '#C9A998', ear: 'round' }, tiger: { b: '#F2922E', snout: '#FFF3D6', ear: 'round', belly: '#FFF3D6' } };

  /* things, drawn standing on (0,0): [how tall it is drawn, what it is] */
  function leafy(f, f2) { return R(-6, -44, 12, 44, 4, '#7A4A28', INK) + C(-22, -54, 21, f, INK) + C(22, -56, 21, f, INK) + C(0, -76, 25, f, INK) + E(0, -54, 26, 18, f) + C(-10, -80, 8, f2) + C(20, -62, 7, f2) + C(-24, -58, 6, f2); }
  function dots(a, f, r) { return a.map(function (p) { return C(p[0], p[1], r || 4, f, INK, 1.4); }).join(''); }
  function branchy() { return P('M-7 0Q-3 -30 -5 -48L-26 -74M-5 -48L4 -92M-2 -40L24 -70M14 -58L18 -80M-16 -62L-14 -84M8 0Q3 -26 5 -44', '', INK, 11) + P('M-3 0Q-1 -30 -3 -48L-26 -74M-5 -48L4 -92M-2 -40L24 -70M14 -58L18 -80M-16 -62L-14 -84M4 0Q2 -26 2 -44', '', '#9A8468', 6.5); }
  function bag(f) { return P('M-16 0Q-24 -22 -7 -30H7Q24 -22 16 0Z', f, INK) + P('M-10 -40L-6 -30H6L10 -40Q0 -36 -10 -40Z', f, INK) + P('M-8 -30H8', '', '#7A4A28', 3.4); }
  function head(x, y, f, h) { return C(x, y, 8, f, INK, 1.4) + P('M' + (x - 8.4) + ' ' + (y - 1) + 'Q' + x + ' ' + (y - 15) + ' ' + (x + 8.4) + ' ' + (y - 1) + 'Q' + x + ' ' + (y - 6) + ' ' + (x - 8.4) + ' ' + (y - 1) + 'Z', h, INK, 1.4) + C(x - 3, y + 1.5, 1.2, INK) + C(x + 3, y + 1.5, 1.2, INK); }
  function doll(x, how) {
    var s = E(x, -9, 9, 9, '#C8325A', INK, 1.8) + C(x, -26, 9.5, '#F0C08A', INK, 1.8) + P('M' + (x - 9.6) + ' -27Q' + x + ' -42 ' + (x + 9.6) + ' -27Q' + x + ' -32 ' + (x - 9.6) + ' -27Z', '#2B1710', INK, 1.4) + C(x - 3.5, -25, 1.3, INK) + C(x + 3.5, -25, 1.3, INK) + P('M' + (x - 2.5) + ' -21q2.5 2 5 0', '', INK, 1.3);
    if (how === 'ear') s += P('M' + (x - 26) + ' -36Q' + (x - 16) + ' -22 ' + (x - 9) + ' -26M' + (x + 9) + ' -26Q' + (x + 18) + ' -24 ' + (x + 22) + ' -6', '', '#FFFDF8', 2.6);
    if (how === 'mouth') s += P('M' + (x - 26) + ' -36Q' + (x - 16) + ' -22 ' + (x - 9) + ' -26M' + x + ' -20Q' + (x + 12) + ' -16 ' + (x + 14) + ' -1', '', '#FFFDF8', 2.6);
    if (how === 'stay') s += P('M' + (x - 26) + ' -36Q' + (x - 16) + ' -22 ' + (x - 9) + ' -26', '', '#FFFDF8', 2.6) + P('M' + x + ' -13q-6 -6 -2 -7q2 0 2 2q0 -2 2 -2q4 1 -2 7z', '#FFC233');
    return s;
  }
  function veena(n) {
    var s = P('M-46 -10L40 -30', '', INK, 13) + P('M-46 -10L40 -30', '', '#B5713A', 9) + C(-44, -10, 13, '#D9964E', INK) + C(28, -20, 10, '#D9964E', INK) + P('M40 -30q12 -8 6 -14', '', INK, 6), i;
    for (i = 0; i < n; i++) s += P('M-50 ' + (-14 + i * 1.7) + 'L40 ' + (-34 + i * 1.5), '', '#FFFDF8', 1);
    if (n < 7) for (i = 0; i < Math.min(3, 7 - n); i++) s += P('M' + (-20 + i * 16) + ' ' + (-20 - i * 4) + 'q8 -16 ' + (2 + i * 4) + ' -20q-8 -3 -4 -10', '', '#FFFDF8', 1.6);
    return s;
  }
  function baby(up) { return P('M-30 -26Q-28 -2 0 -2Q28 -2 30 -26Z', '#C98A4B', INK) + P('M-26 0Q0 8 26 0', '', INK, 4) + E(4, -26, 22, 8, '#FFFDF8', INK, 1.6) + C(-12, -32, 9, '#E3A875', INK, 1.8) + P('M-15 -41q3 -5 6 0', '', INK, 2) + (up ? C(-15, -33, 1.5, INK) + C(-9, -33, 1.5, INK) + P('M-15 -29q3 4 6 0z', '#8F2620', INK, 1) + P('M4 -30L0 -46M18 -28L24 -44', '', INK, 8) + P('M4 -30L0 -46M18 -28L24 -44', '', '#E3A875', 5) : P('M-17 -33q2 2 4 0M-11 -33q2 2 4 0', '', INK, 1.5)); }
  function wheel(x, r) { return C(x, -r, r, '#B5713A', INK) + C(x, -r, r * .35, '#5B3312') + P('M' + (x - r) + ' ' + (-r) + 'H' + (x + r) + 'M' + x + ' ' + (-2 * r) + 'V0', '', INK, 1.8); }
  function cart(x) { return R(x - 17, -26, 34, 14, 3, '#C98A4B', INK) + bagAt(x - 7) + bagAt(x + 7) + wheel(x, 9); }
  function bagAt(x) { return P('M' + (x - 8) + ' -26Q' + (x - 9) + ' -40 ' + x + ' -41Q' + (x + 9) + ' -40 ' + (x + 8) + ' -26Z', '#E8D6B5', INK, 1.6); }
  function dome(x, w, f) { return P('M' + (x - w) + ' 0V-34H' + (x + w) + 'V0Z', f, INK) + P('M' + (x - w) + ' -34Q' + (x - w) + ' -54 ' + x + ' -60Q' + (x + w) + ' -54 ' + (x + w) + ' -34Z', '#FFC233', INK) + P('M' + x + ' -60V-68', '', INK, 2.5); }
  function hutS(f, r) { return R(-26, -32, 52, 32, 3, f || '#E8C08A', INK) + P('M-34 -30L0 -62L34 -30Z', r || '#C98A4B', INK) + P('M-8 0V-18Q0 -26 8 -18V0Z', '#5B3312', INK) + P('M-22 -36L-6 -52M-8 -36L0 -46M22 -36L8 -50', '', INK, 1.4); }
  function net(w, h) { var s = '', i; for (i = -w; i < w; i += 9) s += 'M' + i + ' 0L' + (i + h * .8) + ' -' + h + 'M' + (i + h * .8) + ' 0L' + i + ' -' + h; return s; }
  var THING = {
    tree: [100, function () { return leafy('#5FA85A', '#86C36B'); }], fig: [100, function () { return leafy('#5FA85A', '#86C36B') + dots([[-20, -44], [4, -64], [24, -48], [-4, -88], [16, -78]], '#8E4B7A'); }],
    jamun: [100, function () { return leafy('#4F9E57', '#7CC46B') + dots([[-26, -46], [-18, -42], [-22, -38], [16, -46], [24, -42], [20, -37], [0, -64], [6, -60], [-14, -76], [12, -84]], '#5A2C7A', 4.5); }],
    mango: [100, function () { return leafy('#4F9E57', '#7CC46B') + dots([[-22, -42], [6, -58], [24, -46], [-8, -84]], '#FFB02E', 5); }],
    bloom: [100, function () { return leafy('#7CC46B', '#A6DD9A') + dots([[-24, -50], [-8, -66], [12, -58], [26, -62], [0, -90], [-16, -80], [16, -84]], '#FF8FB1', 5); }],
    bare: [100, branchy], fallen: [34, function () { return '<g transform="rotate(84) translate(2 34)">' + branchy() + '</g>'; }],
    sap: [40, function () { return P('M0 0V-26', '', INK, 5) + P('M0 0V-26', '', '#7A4A28', 2.4) + E(-7, -28, 9, 5, '#7CC46B', INK, 1.6, 30) + E(8, -31, 9, 5, '#7CC46B', INK, 1.6, -30) + E(0, -37, 6, 7, '#A6DD9A', INK, 1.6); }],
    root: [52, function () { return '<g transform="translate(0 -14) rotate(-14)">' + THING.sap[1]() + '</g>' + P('M0 -14L-7 -4M1 -14L1 0M2 -14L10 -5M-3 -9L-10 -9', '', INK, 2.4); }],
    wilt: [30, function () { return P('M0 0Q-2 -22 12 -22Q18 -21 18 -12', '', INK, 5) + P('M0 0Q-2 -22 12 -22Q18 -21 18 -12', '', '#A98A4B', 2.4) + E(19, -9, 5, 7, '#C9B26A', INK, 1.5) + E(7, -17, 4, 6, '#C9B26A', INK, 1.5); }],
    bush: [40, function () { return C(-20, -13, 14, '#4F9E57', INK) + C(20, -13, 14, '#4F9E57', INK) + C(0, -20, 19, '#5FA85A', INK) + R(-30, -10, 60, 10, 5, '#4F9E57'); }],
    thorn: [46, function () { return P('M-30 0L-14 -30L-20 -4M-10 0L0 -40L4 -2M12 0L26 -30L30 0M-24 -14H-36M2 -20L14 -28M22 -14L36 -18', '', INK, 5.5) + P('M-30 0L-14 -30L-20 -4M-10 0L0 -40L4 -2M12 0L26 -30L30 0', '', '#8A6A3A', 2.6); }],
    reeds: [50, function () { return P('M-14 0Q-16 -26 -20 -40M-4 0V-48M8 0Q10 -26 16 -42', '', '#3F7D4E', 4) + E(-20, -42, 3.4, 8, '#8A5526', INK, 1.4) + E(-4, -48, 3.4, 8, '#8A5526', INK, 1.4) + E(16, -43, 3.4, 8, '#8A5526', INK, 1.4); }],
    wheat: [50, function () { var s = '', i; for (i = -3; i < 4; i++) s += P('M' + i * 9 + ' 0Q' + i * 10 + ' -26 ' + i * 11 + ' -40', '', '#B98A1E', 3) + E(i * 11, -42, 4, 9, '#FFC233', INK, 1.4); return s; }],
    cuke: [24, function () { return P('M-34 -2Q0 -22 34 -4', '', '#3F7D4E', 4) + E(-18, -8, 13, 6, '#7CC46B', INK, 1.8, -14) + E(14, -9, 13, 6, '#7CC46B', INK, 1.8, 10) + E(-2, -19, 6, 5, '#4F9E57', INK, 1.5); }],
    feather: [40, function (o) { var f = o.v === 'gold' ? '#FFC233' : '#FFFDF8'; return P('M-14 -2Q-14 -34 14 -40Q14 -14 -8 -6Z', f, INK) + P('M-14 0Q-4 -20 10 -34', '', INK, 1.8); }],
    plucked: [16, function () { var s = '', i; for (i = -3; i < 4; i++) s += '<g transform="translate(' + i * 13 + ' ' + (i % 2 ? -3 : 0) + ') scale(.42) rotate(' + i * 22 + ')">' + THING.feather[1]({}) + '</g>'; return s; }],
    house: [62, function (o) { return hutS(o.v === 'new' ? '#FFFDF8' : '#D9B98A', o.v === 'new' ? '#E4572E' : '#9A8468') + (o.v === 'new' ? '' : P('M14 -48L22 -40L14 -38Z', '#5B3312')); }], hut: [62, function () { return hutS(); }],
    lit: [62, function () { return hutS() + R(12, -27, 9, 10, 2, '#FFE07A', INK, 1.6); }],
    palace: [70, function () { return dome(-30, 15, '#F3D9C0') + dome(30, 15, '#F3D9C0') + '<g transform="scale(1.1)">' + dome(0, 17, '#FFE8CF') + '</g>' + P('M-8 0V-18Q0 -30 8 -18V0Z', '#7A3B2A', INK); }],
    shop: [70, function () { return R(-38, -46, 76, 46, 3, '#F0C08A', INK) + R(-30, -20, 60, 20, 2, '#B5713A', INK) + P('M-44 -44L-36 -66H36L44 -44Z', '#E4572E', INK) + P('M-27 -44L-22 -66M-9 -44L-7 -66M9 -44L7 -66M27 -44L22 -66', '', '#FFFDF8', 5) + dots([[-20, -24], [-10, -24], [0, -24], [-15, -32], [-5, -32]], '#F2A12E', 5) + dots([[14, -24], [24, -24], [19, -32]], '#FFFDF8', 5); }],
    gate: [80, function () { return R(-34, -56, 14, 56, 2, '#D9A06A', INK) + R(20, -56, 14, 56, 2, '#D9A06A', INK) + P('M-40 -54Q0 -92 40 -54L34 -48Q0 -76 -34 -48Z', '#E4572E', INK); }],
    step: [16, function () { return R(-34, -8, 68, 8, 2, '#C9BFA8', INK) + R(-26, -16, 52, 8, 2, '#D9D2C0', INK); }],
    well: [52, function (o) { return P('M-24 -18L-22 0H22L24 -18Z', '#A9AEBA', INK) + E(0, -19, 24, 8, o.v === 'face' ? '#3F7FBF' : '#2B3A52', INK) + P('M-20 -20V-50M20 -20V-50M-24 -50H24', '', INK, 6) + P('M-20 -20V-50M20 -20V-50M-24 -50H24', '', '#9A6B3F', 3) + P('M-20 -10h12M4 -8h13M-8 -4h11', '', '#7C8794', 1.8); }],
    bucket: [24, function () { return P('M-11 -18L-8 0H8L11 -18Z', '#9A6B3F', INK) + E(0, -18, 11, 3.6, '#7FC8F5', INK, 1.6) + P('M-11 -18Q0 -34 11 -18', '', INK, 2); }],
    splash: [30, function () { return P('M-20 0Q-26 -18 -14 -24Q-10 -12 -8 -6Q-4 -34 4 -30Q8 -16 8 -6Q16 -22 24 -16Q22 -4 18 0Z', '#7FC8F5', '#3F8FCF', 1.8); }],
    stones: [16, function () { return E(-13, -5, 10, 6, '#A9AEBA', INK) + E(12, -5, 11, 6, '#C9CDD6', INK) + E(0, -11, 10, 6, '#B9BEC8', INK); }],
    drum: [58, function () { return E(-26, -28, 12, 27, '#F4EFE2', INK) + P('M-26 -55H22Q36 -28 22 -1H-26Q-14 -28 -26 -55Z', '#C8325A', INK) + E(-26, -28, 12, 27, '#F4E3C8', INK) + P('M-12 -54L4 -2L14 -54L26 -6', '', '#FFC233', 3); }],
    boom: [50, function () { return P('M0 -50L8 -34L24 -42L20 -25L38 -22L22 -13L30 2L12 -4L2 12L-5 -4L-24 4L-18 -13L-36 -20L-19 -26L-24 -43L-8 -35Z', '#FFC233', INK); }],
    sack: [40, function () { return bag('#C9A26A'); }], coins: [40, function () { return bag('#C8325A') + C(0, -14, 7, '#FFC233', INK, 1.6); }],
    pile: [18, function () { return dots([[-16, -5], [-5, -5], [6, -5], [17, -5], [-10, -12], [1, -12], [12, -12], [-4, -18], [6, -18]], '#FFC233', 6); }],
    cradle: [46, function (o) { return baby(o.v === 'up'); }],
    snake: [20, function () { return P('M-34 -3Q-22 -16 -12 -4T10 -5T30 -4', '', INK, 9) + P('M-34 -3Q-22 -16 -12 -4T10 -5T30 -4', '', '#6B8F3A', 5.6) + E(33, -5, 7, 5, '#6B8F3A', INK, 1.8) + P('M31 -7l4 4M35 -7l-4 4', '', INK, 1.4); }],
    nest: [20, function () { return P('M-28 -14Q-24 2 0 2Q24 2 28 -14Q0 -4 -28 -14Z', '#B98A4B', INK) + P('M-20 -8L-4 -2M-8 -9L12 -2M8 -9L20 -6', '', '#7A4A28', 2); }],
    eggs: [22, function () { return E(-15, -8, 8, 10, '#FFFDF8', INK) + E(15, -8, 8, 10, '#C9E4EA', INK) + E(0, -10, 8, 10, '#F0DDB8', INK); }],
    rock: [36, function () { return P('M-34 0Q-36 -22 -16 -30Q4 -38 22 -28Q38 -20 34 0Z', '#A9AEBA', INK) + P('M-20 -20Q-10 -28 2 -27', '', '#C9CDD6', 4); }], tall: [60, function () { return P('M-24 0L-18 -44Q0 -66 16 -46L26 0Z', '#A98A68', INK) + P('M-10 -40L-6 -10M6 -46L10 -16', '', '#7E6044', 2.4); }],
    burrow: [26, function () { return P('M-30 0Q-26 -26 0 -26Q26 -26 30 0Z', '#C99A5B', INK) + P('M-11 0Q-11 -16 0 -16Q11 -16 11 0Z', '#4A2F1C', INK, 1.8); }], squash: [12, function () { return P('M-32 0Q-24 -12 -8 -6Q4 -13 14 -6Q28 -10 32 0Z', '#C99A5B', INK) + P('M-14 -3L-6 -6M10 -3L18 -5', '', '#4A2F1C', 2); }],
    fish: [18, function () { return P('M-22 -9L-34 -17V-1Z', '#F07A1E', INK) + E(-4, -9, 19, 9, '#FF9F5A', INK) + C(7, -11, 2, INK) + P('M-4 -16Q4 -9 -4 -2', '', INK, 1.5); }],
    bones: [18, function () { return [[-20, 20], [2, -30], [20, 24]].map(function (b) { return '<g transform="translate(' + b[0] + ' -7) rotate(' + b[1] + ')">' + P('M-10 0H10', '', INK, 8) + dots([[-11, -3], [-11, 3], [11, -3], [11, 3]], '#FFFDF8', 3.6) + P('M-10 0H10', '', '#FFFDF8', 4.6) + '</g>'; }).join(''); }],
    fishbones: [16, function () { return [[-16, 0], [14, -4]].map(function (b) { return '<g transform="translate(' + b[0] + ' ' + (b[1] - 6) + ')">' + P('M-13 0H9M-7 -5V5M-1 -6V6M5 -4V4M-13 0l-5 -4M-13 0l-5 4', '', INK, 4.5) + P('M-13 0H9M-7 -5V5M-1 -6V6M5 -4V4M-13 0l-5 -4M-13 0l-5 4', '', '#FFFDF8', 2) + C(12, 0, 4, '#FFFDF8', INK, 1.4) + '</g>'; }).join(''); }],
    skel: [56, function () { return P('M-26 -34H14M-22 -34V-2M-10 -34V-2M4 -34V-2M14 -34V-2M-16 -34q-5 9 0 14M-4 -34q-5 9 0 14M-26 -34L-40 -48', '', INK, 7) + P('M-26 -34H14M-22 -34V-2M-10 -34V-2M4 -34V-2M14 -34V-2M-16 -34q-5 9 0 14M-4 -34q-5 9 0 14M-26 -34L-40 -48', '', '#FFFDF8', 3.4) + E(24, -42, 13, 11, '#FFFDF8', INK) + C(21, -43, 3, INK) + C(29, -43, 3, INK) + P('M18 -35H31', '', INK, 1.6); }],
    crab: [36, function (o) { return P('M-16 -8L-26 0M-13 -5L-19 2M16 -8L26 0M13 -5L19 2M-16 -16L-28 -22M16 -16L28 -22', '', INK, 4) + P('M-28 -22q-10 -6 -4 -14q4 4 6 8q4 -4 6 -2q0 8 -8 8zM28 -22q10 -6 4 -14q-4 4 -6 8q-4 -4 -6 -2q0 8 8 8z', '#E4572E', INK) + E(0, -13, 19, 13, '#F07A4E', INK) + eye(-7, -17, .74) + eye(7, -17, .74) + P('M-5 -7q5 4 10 0', '', INK, 1.7); }],
    log: [30, function (o) { return R(-52, -24, 104, 24, 9, '#B5713A', INK) + E(-50, -12, 6, 12, '#E8C08A', INK) + E(-50, -12, 2.6, 6, 'none', INK, 1.3) + (o.v === 'shut' ? P('M-10 -18H50', '', INK, 2) : P('M-8 -14Q20 -24 52 -23V-9Q20 -8 -8 -14Z', '#4A2F1C') + (o.v === 'wedge' ? P('M14 -34H26L22 -8H18Z', '#FFC233', INK) : '')); }],
    wedge: [28, function () { return P('M-8 -28H8L3 0H-3Z', '#FFC233', INK); }], saw: [22, function () { return P('M-34 -8H12L10 -2L4 -6L-2 -1L-8 -6L-14 -1L-20 -6L-26 -1Z', '#C9CDD6', INK, 1.6) + R(12, -15, 16, 14, 5, '#9A6B3F', INK); }],
    tools: [30, function () { return P('M-16 0L-8 -22', '', INK, 6) + P('M-16 0L-8 -22', '', '#C98A4B', 3) + R(-20, -30, 24, 11, 3, '#8A8F9C', INK) + '<g transform="translate(20 0) scale(.8)">' + THING.saw[1]() + '</g>'; }],
    carts: [42, function (o) { var s = P('M-60 -14H66', '', '#7A4A28', 3), i; for (i = 0; i < 4; i++) s += cart(-54 + i * 38); return s; }], cart1: [42, function () { return P('M14 -16H40', '', INK, 4) + cart(0); }],
    fire: [40, function (o) { return P('M0 -40Q20 -22 17 -8Q14 2 0 2Q-14 2 -17 -8Q-18 -18 -8 -24Q-6 -16 -2 -18Q-4 -30 0 -40Z', '#F07A1E', INK) + P('M1 -20Q10 -10 7 -4Q4 1 0 1Q-6 1 -8 -5Q-8 -10 -3 -13Q-1 -9 1 -20Z', '#FFD466') + P('M-20 4L20 -2M-20 -2L20 4', '', '#7A4A28', 5); }],
    blaze: [70, function () { return [[-46, .9], [-16, 1.25], [18, 1.05], [48, 1.3]].map(function (b) { return '<g transform="translate(' + b[0] + ' 0) scale(' + b[1] + ' ' + b[1] * 1.1 + ')">' + P('M0 -50Q24 -26 18 -4Q14 4 0 4Q-14 4 -18 -4Q-20 -20 -8 -28Q-6 -18 -2 -22Q-4 -38 0 -50Z', '#F07A1E', INK) + P('M1 -24Q10 -10 7 0H-8Q-8 -12 -3 -14Z', '#FFD466') + '</g>'; }).join(''); }],
    pot: [22, function () { return P('M-14 -16Q-22 0 0 0Q22 0 14 -16Z', '#8A5030', INK) + E(0, -17, 15, 4.5, '#FFD98A', INK, 1.8); }],
    highpot: [112, function () { return P('M-34 0L0 -112L34 0', '', INK, 7) + P('M-34 0L0 -112L34 0', '', '#B5713A', 4) + P('M0 -108V-92', '', INK, 2.4) + '<g transform="translate(0 -70)">' + THING.pot[1]() + '</g>' + '<g transform="scale(.62)">' + THING.fire[1]({}) + '</g>'; }],
    lamp: [46, function () { return R(-12, -46, 24, 30, 11, '#4A3560', INK) + P('M-5 -22Q-7 -30 0 -38Q7 -30 5 -22Z', '#FFD466') + C(0, -30, 20, 'rgba(255,212,102,.28)'); }],
    beam: [44, function () { return P('M0 0V-40', '', INK, 9) + P('M0 0V-40', '', '#6B7280', 5) + P('M-42 -36H42', '', INK, 9) + P('M-42 -36H42', '', '#8A93A1', 5) + P('M-38 -34L-46 -12H-30ZM38 -34L46 -12H30Z', '', INK, 1.8) + P('M-50 -12H-26Q-38 0 -50 -12ZM50 -12H26Q38 0 50 -12Z', '#8A93A1', INK) + P('M-14 0H14', '', INK, 6); }],
    bench: [40, function () { return R(-34, -26, 68, 26, 3, '#9A6B3F', INK) + R(-38, -31, 76, 7, 3, '#B5713A', INK); }],
    dolls: [38, function () { return doll(-28) + doll(0) + doll(28); }], dollear: [38, function () { return doll(0, 'ear'); }], dollmouth: [38, function () { return doll(0, 'mouth'); }], dollstay: [38, function () { return doll(0, 'stay'); }],
    thread: [24, function () { return P('M-16 -18q8 -8 16 0t14 2t-8 12t-20 0', '', '#fff', 3) + C(0, -8, 7, '#fff', INK, 1.6); }],
    brinjal: [40, function (o) { return '<g transform="rotate(18)">' + E(0, -14, 12, 16, o.v === 'bad' ? '#8A7F92' : '#6A2C91', INK) + P('M-9 -26Q-4 -34 0 -31Q5 -34 9 -26L4 -24L0 -20L-4 -24Z', '#5FA85A', INK, 1.8) + P('M0 -31V-39', '', INK, 4) + E(-4, -17, 2.6, 6, 'rgba(255,255,255,.45)') + '</g>'; }],
    crown: [24, function () { return P('M-18 0L-20 -20L-8 -11L0 -24L8 -11L20 -20L18 0Z', '#FFC233', INK) + C(0, -5, 2.6, '#E4572E'); }],
    plate: [12, function () { return E(0, -5, 24, 6, '#D9A93A', INK) + E(0, -6, 16, 3, '#FFE07A'); }],
    line: [6, function (o) { var w = +o.v || 60; return P('M-' + w / 2 + ' -2H' + w / 2, '', '#fff', 4.5); }],
    moon: [28, function (o) { return C(0, -14, 14, '#FFF6D0') + C(-4, -17, 3, '#F0E2A8') + C(5, -10, 2.2, '#F0E2A8'); }], cross: [28, function () { return C(0, -14, 14, '#FFF6D0') + P('M-7 -19l5 2M7 -19l-5 2M-4 -7q4 -3 8 0', '', INK, 1.8); }],
    moonlake: [18, function () { return E(0, -8, 26, 8, '#FFF6D0') + P('M-20 -2H18', '', '#FFF6D0', 2.4); }], shatter: [22, function () { return [[-24, -6, 9], [-6, -14, 8], [12, -5, 10], [28, -13, 7], [-14, 0, 7], [4, 2, 6], [36, -2, 6]].map(function (p) { return E(p[0], p[1], p[2], 2.6, '#FFF6D0', '', 0, p[0] / 2); }).join(''); }],
    sun: [30, function () { return C(0, -15, 14, '#FFD466'); }], cloud: [30, function (o) { var f = o.v === 'storm' ? '#5C647A' : '#fff'; return C(-18, -11, 11, f) + C(0, -17, 14, f) + C(19, -11, 11, f) + R(-26, -12, 52, 12, 6, f); }],
    wind: [40, function () { return P('M-40 -30H10q12 0 10 -9t-12 -2M-46 -18H24q12 0 10 8t-12 3M-36 -6H2', '', '#fff', 3.6); }], rain: [40, function () { return P('M-30 -40l-6 14M-10 -36l-6 14M10 -40l-6 14M30 -36l-6 14M-20 -16l-6 14M0 -14l-6 14M20 -16l-6 14', '', '#BFE3F5', 3); }],
    stick: [10, function () { return P('M-54 -4H54', '', INK, 6.5) + P('M-54 -4H54', '', '#B5713A', 3.4); }], staff: [70, function () { return P('M0 0V-70', '', INK, 6) + P('M0 0V-70', '', '#9A6B3F', 3); }],
    net: [44, function () { return P('M-44 0Q-40 -44 0 -44Q40 -44 44 0Z', 'rgba(255,253,248,.18)', '#7A4A28', 3) + P('M-34 0L-6 -44M-18 0L14 -42M0 0L32 -32M18 0L41 -18M34 0L6 -44M18 0L-14 -42M0 0L-32 -32M-18 0L-41 -18', '', '#7A4A28', 2) + dots([[-42, -1], [42, -1], [-22, -1], [22, -1]], '#6B7280', 3); }],
    netup: [34, function () { return P('M-62 -20Q-30 0 0 -10Q30 0 62 -20Q40 14 0 12Q-40 14 -62 -20Z', 'rgba(255,253,248,.2)', '#7A4A28', 3) + P('M-48 -12L-30 10M-30 -6L-8 12M-8 -8L14 12M14 -7L34 8M34 -7L48 0M48 -12L30 10M30 -6L8 12M8 -8L-14 12M-14 -7L-34 8M-34 -7L-48 0', '', '#7A4A28', 1.8); }],
    cut: [20, function () { return P('M-30 -2q8 -12 16 -4t14 -4t14 4t14 -2', '', INK, 4.4) + P('M-30 -2q8 -12 16 -4t14 -4t14 4t14 -2', '', '#C9A26A', 2.4); }],
    vat: [44, function (o) { return P('M-34 -34Q-32 0 0 0Q32 0 34 -34Z', '#8A5030', INK) + E(0, -34, 34, 9, '#2F49C2', INK) + P('M-34 -30Q-36 -14 -28 -12Q-24 -20 -26 -27M20 -26Q22 -8 29 -12Q33 -20 34 -32', '#2F49C2'); }],
    book: [30, function () { return P('M0 -4Q-16 -14 -34 -8V-28Q-16 -32 0 -24Q16 -32 34 -28V-8Q16 -14 0 -4Z', '#FFFDF8', INK) + P('M0 -24V-4M-27 -22Q-16 -25 -6 -20M-27 -16Q-16 -19 -6 -14M27 -22Q16 -25 6 -20M27 -16Q16 -19 6 -14', '', INK, 1.5); }], books: [40, function () { return R(-26, -10, 52, 10, 2, '#C8325A', INK) + R(-22, -20, 46, 10, 2, '#3C78C2', INK) + R(-25, -30, 48, 10, 2, '#FFC233', INK) + R(-19, -40, 40, 10, 2, '#5FA85A', INK); }],
    ledger: [26, function () { return R(-18, -26, 36, 26, 3, '#C8325A', INK) + R(-13, -21, 26, 16, 1, '#FFFDF8') + P('M-9 -16H9M-9 -11H5', '', INK, 1.6); }],
    bundle: [38, function () { return R(-34, -24, 68, 24, 9, '#A24BB8', INK) + P('M-10 -24Q-12 0 -10 0M12 -24Q10 0 12 0', '', '#FFC233', 4) + P('M0 -24Q-14 -40 -4 -38Q2 -34 0 -24Q0 -36 10 -38Q14 -34 0 -24Z', '#FFC233', INK, 1.6); }], stalks: [34, function () { return P('M-36 -6L34 -14M-34 -12L36 -8M-36 -18L30 -4M-30 -2L34 -18', '', INK, 5) + P('M-36 -6L34 -14M-34 -12L36 -8M-36 -18L30 -4M-30 -2L34 -18', '', '#D9BE6A', 2.6) + P('M-6 -22q-6 12 0 22q8 -12 2 -22', '', INK, 4.5) + P('M12 -10q18 -20 26 -8t-14 12', '', '#7A4A28', 3.6); }],
    tablet: [44, function () { return R(-13, -40, 26, 34, 3, '#FFC233', INK) + P('M-7 -32H7M-7 -25H7M-7 -18H3', '', INK, 1.8) + P('M0 -46V-40', '', INK, 2); }],
    red: [22, function () { return C(0, -10, 10, '#E4572E', INK) + P('M0 -20q2 -5 7 -5', '', INK, 2.4) + C(-3, -13, 2.4, 'rgba(255,255,255,.6)'); }], grey: [22, function () { return C(0, -10, 10, '#8A8F9C', INK) + P('M0 -20q2 -5 7 -5', '', INK, 2.4) + dots([[-3, -8], [4, -12]], '#6B7280', 2); }], plums: [16, function () { return dots([[-8, -6], [2, -6], [11, -7], [-3, -13], [6, -13]], '#5A2C7A', 5); }],
    veena: [44, function (o) { return veena(o.v == null ? 7 : +o.v); }], notes: [34, function () { return P('M-12 -6V-28L10 -34V-12', '', INK, 3.6) + E(-16, -6, 5.5, 4, INK) + E(6, -12, 5.5, 4, INK); }],
    crowd: [36, function () { var s = '', i, c = ['#E4572E', '#FFC233', '#3C78C2', '#7CC46B', '#A24BB8', '#C8325A', '#2F8F9D', '#F2A12E'], sk = ['#E3A875', '#C98A5B', '#B5774A']; for (i = 0; i < 16; i++) { var y = i % 2 ? -8 : -20, x = -75 + i * 10; if (i % 2) continue; s += P('M' + (x - 9) + ' 0Q' + (x - 9) + ' -14 ' + x + ' -14Q' + (x + 9) + ' -14 ' + (x + 9) + ' 0Z', c[(i + 3) % 8], INK, 1.4) + head(x, y - 2, sk[i % 3], i % 4 ? c[i % 8] : '#2B1710'); } for (i = 1; i < 16; i += 2) { x = -75 + i * 10; s += P('M' + (x - 10) + ' 6Q' + (x - 10) + ' -4 ' + x + ' -4Q' + (x + 10) + ' -4 ' + (x + 10) + ' 6Z', c[i % 8], INK, 1.4) + head(x, -9, sk[(i + 1) % 3], i % 3 ? c[(i + 5) % 8] : '#2B1710'); } return s; }],
    vetala: [70, function () { return P('M-12 -70Q-26 -40 -14 -18Q0 -6 14 -18Q26 -40 12 -70Q0 -60 -12 -70Z', '#6B5A9A', INK) + P('M-15 -30Q-34 -44 -24 -62Q-16 -50 -12 -56M15 -30Q34 -44 24 -62Q16 -50 12 -56', '#8473B8', INK) + E(0, -17, 16, 14, '#B9D6B0', INK) + eye(-6, -17, .82) + eye(6, -17, .82) + P('M-6 -25Q0 -30 6 -25', '', INK, 1.8); }],
    say: [40, function (o) { return P('M-26 -38H26Q34 -38 34 -30V-16Q34 -8 26 -8H-8L-18 2L-17 -8H-26Q-34 -8 -34 -16V-30Q-34 -38 -26 -38Z', '#FFFDF8', INK) + (o.v ? '' : dots([[-13, -23], [0, -23], [13, -23]], INK, 2.4)); }],
    think: [44, function () { return C(-22, -4, 3, '#FFFDF8', INK, 1.6) + C(-15, -10, 4.6, '#FFFDF8', INK, 1.6) + E(4, -28, 30, 16, '#FFFDF8', INK); }],
    heart: [20, function () { return P('M0 0Q-18 -12 -12 -19Q-5 -24 0 -15Q5 -24 12 -19Q18 -12 0 0Z', '#E4572E', INK); }], ask: [30, function () { return '<text x="0" y="0" text-anchor="middle" font-size="36" font-weight="900" fill="#FFC233" stroke="' + INK + '" stroke-width="2.4" paint-order="stroke">?</text>'; }], bang: [30, function () { return '<text x="0" y="0" text-anchor="middle" font-size="36" font-weight="900" fill="#FF6A4E" stroke="' + INK + '" stroke-width="2.4" paint-order="stroke">!</text>'; }],
    zzz: [30, function () { return P('M-14 -8H-5L-14 0H-5M-2 -20H8L-2 -10H8M9 -32H20L9 -22H20', '', '#fff', 2.8); }], bubbles: [24, function () { return dots([[-6, -4], [4, -12], [-2, -20]], 'rgba(255,255,255,.5)', 3); }],
    fence: [40, function () { return P('M-60 -28H60M-60 -14H60', '', INK, 7) + P('M-60 -28H60M-60 -14H60', '', '#C98A4B', 4) + [-52, -26, 0, 26, 52].map(function (x) { return P('M' + (x - 5) + ' 0V-34L' + x + ' -40L' + (x + 5) + ' -34V0Z', '#D9A06A', INK); }).join(''); }],
    island: [30, function () { return E(0, -8, 40, 14, '#F2DDA0') + E(0, -14, 34, 12, '#A6DD7A'); }], haze: [100, function () { return [[-24, -74, 14], [4, -90, 15], [24, -70, 14], [-10, -58, 12], [16, -52, 11], [-30, -58, 9]].map(function (p) { return C(p[0], p[1], p[2], 'rgba(124,214,107,.72)'); }).join(''); }],
    lying: [32, function (o) { return P('M-40 -8Q-70 -6 -84 -20Q-70 -24 -58 -20L-40 -22Z', '#86A85A', INK) + E(-6, -13, 42, 13, '#86A85A', INK) + P('M-34 -22l5 -8l6 6l6 -8l6 7l6 -8l6 7l6 -7l5 8', '#6B8F3A', INK, 1.6) + P('M-36 -6Q-6 4 30 -5', '', '#F2E3A0', 5) + (o.v === 'open' ? P('M26 -20Q46 -38 74 -38L72 -30Q50 -24 40 -14Q52 -8 72 -8L70 -2Q44 4 24 -4Z', '#93B565', INK) + P('M46 -20l24 -11l-1 5M46 -10l22 1l-3 -4', '#8F2620', '', 0) + P('M52 -23l3 5l3 -7M62 -27l3 5l2 -7M54 -9l2 -5l4 5M63 -8l2 -4l3 4', '#fff', INK, 1) : P('M24 -20Q40 -24 70 -15Q76 -8 68 -3Q44 3 24 -4Z', '#93B565', INK) + P('M34 -7Q52 -3 71 -8', '', INK, 1.7) + C(68, -13, 1.7, INK)) + C(33, -23, 8, '#93B565', INK) + eye(34, -24, .74); }],
    seed: [16, function () { return P('M-22 0Q0 -8 22 0Z', '#A9753F', INK) + E(0, -10, 5, 6.5, '#8E4B7A', INK, 1.8); }], ring: [30, function () { return E(0, -10, 58, 20, '#7CC46B', INK) + P('M-40 -8l3 -8l3 8M34 -6l3 -8l3 8M-14 2l3 -8l3 8M14 -20l3 -7l3 7', '', '#4F9E57', 2.4); }],
    box: [28, function () { return R(-20, -20, 40, 20, 3, '#B5713A', INK) + P('M-22 -18Q-20 -30 0 -30Q20 -30 22 -18Z', '#C98A4B', INK) + R(-4, -20, 8, 8, 2, '#FFC233', INK, 1.6); }],
    uproot: [100, function () { return leafy('#7E9A52', '#9AB36B') + P('M-4 -2L-18 10M-2 0L-6 16M3 0L8 15M5 -2L20 8M-10 5L-20 2', '', INK, 5) + P('M-4 -2L-18 10M-2 0L-6 16M3 0L8 15M5 -2L20 8M-10 5L-20 2', '', '#9A6B3F', 2.4); }],
    sign: [70, function () { return P('M0 0V-68', '', INK, 9) + P('M0 0V-68', '', '#9A6B3F', 5) + P('M2 -62H32L40 -54L32 -46H2ZM-2 -42H-32L-40 -34L-32 -26H-2Z', '#E8C08A', INK); }], lots: [40, function () { return [[-18, 36], [-6, 36], [6, 20], [18, 36]].map(function (b) { return P('M' + b[0] + ' 0V-' + b[1], '', INK, 7) + P('M' + b[0] + ' 0V-' + b[1], '', b[1] < 30 ? '#E4572E' : '#D9BE6A', 4); }).join(''); }],
    tide: [40, function () { return '<rect x="-120" y="-34" width="240" height="60" fill="#2A5C9E"/>' + P('M-90 -34q10 -5 20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0', '', '#6FA8E0', 3) + P('M-60 -16q8 -4 16 0t16 0M20 -14q8 -4 16 0t16 0', '', '#4F86C8', 3); }],
    horse: [70, function () { return '<image href="art/kit/an-horse/0.png" x="-36" y="-68" width="72" height="68"/>'; }], bone: [14, function () { return P('M-14 -6H14', '', INK, 9) + dots([[-15, -9], [-15, -3], [15, -9], [15, -3]], '#FFFDF8', 4) + P('M-14 -6H14', '', '#FFFDF8', 5); }]
  };

  /* the grounds, 160 × 120; the floor is about y 100 */
  var DUSK = false;
  function sky(f) { return '<rect width="160" height="120" fill="' + (DUSK ? '#FFC58A' : f) + '"/>'; }
  function hump(x, y, rx, ry, f) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '"/>'; }
  function ripples(y0, f) { var s = '', i; for (i = 0; i < 9; i++) s += P('M' + ((i * 47) % 150) + ' ' + (y0 + (i * 13) % (118 - y0)) + 'q5 -3 10 0t10 0', '', f || '#8FD0FF', 2); return s; }
  function back(f) { var s = '', i; for (i = 0; i < 6; i++) s += C(4 + i * 31, 46 + (i % 2) * 7, 21, f); return s; }
  var GROUND = {
    forest: function () { return sky('#BFE8D0') + back('#7DBB63') + '<rect y="56" width="160" height="64" fill="#7DBB63"/>' + hump(70, 128, 130, 50, '#A6DD7A'); },
    wood: function () { return sky('#8FC79A') + [6, 36, 70, 104, 140].map(function (x, i) { return R(x, -4, 11, 92, 2, i % 2 ? '#7A5636' : '#6A4A2E'); }).join('') + back('#4F8F57') + hump(80, 130, 130, 48, '#6FAF5A'); },
    field: function () { return sky('#BFE6FA') + hump(120, 74, 80, 22, '#9ED27A') + '<rect y="72" width="160" height="48" fill="#F2CF6B"/>' + P('M0 86H160M0 98H160M0 110H160', '', '#DDB24A', 2.4); },
    grass: function () { return sky('#BFE6FA') + hump(20, 78, 70, 22, '#8CCB6E') + hump(130, 80, 80, 26, '#9ED27A') + '<rect y="78" width="160" height="42" fill="#B5E08A"/>' + P('M20 104l3 -7l3 7M96 112l3 -7l3 7M136 98l3 -7l3 7M58 92l3 -7l3 7', '', '#7DBB63', 2.4); },
    road: function () { return sky('#CDEBF7') + hump(30, 76, 70, 20, '#9ED27A') + hump(140, 76, 70, 24, '#8CCB6E') + '<rect y="74" width="160" height="46" fill="#A6DD7A"/>' + P('M0 92H160V112H0Z', '#E8C48A') + P('M6 102h14M40 102h14M74 102h14M108 102h14M142 102h14', '', '#D3A866', 2.6); },
    dry: function () { return sky('#FBE3B0') + '<rect y="66" width="160" height="54" fill="#D9A867"/>' + P('M10 84l18 6l-6 14M28 90l24 -4l8 14l22 -4M82 96l10 -14l26 2l8 14M118 84l24 -4M60 100l-8 14M126 98l20 10', '', '#A9753F', 2.4); },
    village: function () { return sky('#CDEBF7') + '<g transform="translate(24 76) scale(.62)">' + hutS('#E8C08A', '#C98A4B') + '</g><g transform="translate(138 76) scale(.7)">' + hutS('#F0D0A0', '#B5713A') + '</g><g transform="translate(66 74) scale(.44)">' + leafy('#5FA85A', '#86C36B') + '</g>' + '<rect y="74" width="160" height="46" fill="#EBCB93"/>' + hump(80, 74, 90, 5, '#A6DD7A'); },
    town: function () { return sky('#FFE3B8') + [[0, 34, '#F0B98A'], [34, 44, '#E9D0A0'], [66, 30, '#E7A58E'], [96, 42, '#F3D9C0'], [130, 34, '#E9C48A']].map(function (b) { return R(b[0], 80 - b[1], 33, b[1] + 2, 1, b[2]) + R(b[0] + 8, 88 - b[1], 6, 9, 3, '#8E5731') + R(b[0] + 20, 88 - b[1], 6, 9, 3, '#8E5731'); }).join('') + '<rect y="80" width="160" height="40" fill="#E3C79B"/>'; },
    room: function () { return sky('#F6D7A8') + R(104, 18, 32, 34, 15, '#9ED8F5', '#B5713A', 4) + P('M120 18V52M104 36H136', '', '#B5713A', 2.6) + '<rect y="84" width="160" height="36" fill="#C98A5B"/>' + hump(80, 106, 66, 11, '#C8325A') + hump(80, 106, 54, 7.5, '#E8728F'); },
    door: function () { return sky('#F0C89A') + R(16, 16, 46, 76, 20, '#8FD0F0', '#8E5731', 5) + '<rect x="19" y="66" width="40" height="22" fill="#A6DD7A"/><rect y="88" width="160" height="32" fill="#C98A5B"/>' + P('M80 88V20', '', '#E0B27C', 3); },
    court: function () { return sky('#F6C98F') + [0, 53, 106].map(function (x) { return P('M' + (x + 5) + ' 84V38Q' + (x + 26) + ' 6 ' + (x + 48) + ' 38V84Z', '#FFE8C4'); }).join('') + [0, 51, 104, 155].map(function (x) { return R(x - 2, 22, 9, 64, 2, '#C8505A'); }).join('') + '<rect y="84" width="160" height="36" fill="#D98A5B"/>' + P('M22 120L40 92H120L138 120Z', '#8E2F56') + P('M34 116L47 95H113L126 116Z', '', '#FFC233', 2); },
    hall: function () { return sky('#E9B4C4') + [12, 56, 100, 144].map(function (x) { return R(x - 4, 10, 9, 76, 2, '#F3D9C0'); }).join('') + P('M0 16Q22 34 34 12T78 14T122 12T160 18V0H0Z', '#C8325A') + '<rect y="84" width="160" height="36" fill="#B96A4B"/>'; },
    floor: function () { return sky('#D98A5B') + P('M0 0H160V26H0Z', '#F6C98F') + [0, 53, 106].map(function (x) { return P('M' + (x + 12) + ' 26V14Q' + (x + 26) + ' -4 ' + (x + 42) + ' 14V26Z', '#FFE8C4'); }).join('') + P('M0 26H160', '', '#B5653F', 3) + P('M-10 60L170 48M-10 96L170 80', '', '#C97848', 2); },
    river: function () { return sky('#BFE6FA') + hump(130, 62, 60, 16, '#8CCB6E') + '<rect y="62" width="160" height="58" fill="#4FB3EE"/>' + ripples(68) + P('M0 58Q44 60 58 82T84 120H0Z', '#A6DD7A') + P('M0 58Q44 60 58 82T84 120', '', '#F2DDA0', 5); },
    water: function () { return sky('#CDEBF7') + hump(30, 46, 50, 10, '#8CCB6E') + hump(130, 46, 56, 13, '#7DBB63') + '<rect y="46" width="160" height="74" fill="#4FB3EE"/>' + ripples(54); },
    pond: function () { return sky('#CDEBF7') + hump(20, 60, 60, 16, '#8CCB6E') + hump(140, 60, 60, 18, '#7DBB63') + '<rect y="58" width="160" height="62" fill="#A6DD7A"/>' + hump(84, 96, 72, 24, '#F2DDA0') + hump(84, 97, 67, 20.5, '#4FB3EE') + P('M40 94q5 -3 10 0t10 0M96 106q5 -3 10 0t10 0M106 90q5 -3 10 0t10 0', '', '#8FD0FF', 2); },
    under: function () { return sky('#3C9FDC') + P('M0 0H160V14Q140 20 120 14T80 14T40 14T0 14Z', '#BFE6FA') + hump(80, 128, 110, 24, '#D9BE8A') + P('M20 112Q14 96 22 84T18 60M140 112Q148 98 140 86T146 66', '', '#4F9E77', 5); },
    sky: function () { return sky('#8FD3F7') + '<g transform="translate(26 34) scale(.8)" opacity=".9">' + THING.cloud[1]({}) + '</g><g transform="translate(140 60) scale(.7)" opacity=".9">' + THING.cloud[1]({}) + '</g>' + hump(80, 132, 120, 28, '#9ED27A'); },
    over: function () { return sky('#8FD3F7') + '<g transform="translate(130 26) scale(.7)" opacity=".9">' + THING.cloud[1]({}) + '</g><rect y="84" width="160" height="36" fill="#E3C79B"/>' + [[0, 22, '#F0B98A'], [30, 28, '#E9D0A0'], [104, 26, '#E7A58E'], [134, 20, '#F3D9C0']].map(function (b) { return R(b[0], 88 - b[1], 28, b[1], 1, b[2], INK, 1.4); }).join(''); },
    yard: function () { return sky('#CDEBF7') + '<rect y="44" width="160" height="40" fill="#E9C48A"/>' + P('M0 44H160M0 58H160M0 72H160M24 44V58M70 44V58M118 44V58M46 58V72M96 58V72M142 58V72', '', '#CFA365', 2) + '<rect y="80" width="160" height="40" fill="#EBCB93"/>'; },
    garden: function () { return sky('#CDEBF7') + R(-4, 48, 168, 30, 2, '#E8A06A') + P('M0 56H160', '', '#CF8348', 2.4) + '<rect y="74" width="160" height="46" fill="#A6DD7A"/>' + P('M0 100H160V110H0Z', '#C99A5B'); },
    roof: function () { return sky('#BFE6FA') + '<g transform="translate(26 40) scale(.7)" opacity=".9">' + THING.cloud[1]({}) + '</g>' + P('M-6 104L30 74H130L166 104Z', '#D9653F', INK) + P('M8 96H152M22 85H138M50 74L38 104M80 74V104M110 74L122 104', '', '#B5492A', 2) + '<rect y="103" width="160" height="17" fill="#E8C08A"/>'; },
    ridge: function () { return sky('#FFB05A') + P('M0 60Q40 40 80 56T160 44V120H0Z', '#8E3B2A') + '<rect y="84" width="160" height="36" fill="#B57A3F"/>'; },
    black: function () { return sky('#F3C9A0') + P('M0 64Q40 44 80 58T160 50V120H0Z', '#5C4A48') + [14, 44, 126, 150].map(function (x) { return P('M' + x + ' 84V48M' + x + ' 62l-8 -9M' + x + ' 56l7 -8', '', '#2B2228', 4); }).join('') + '<rect y="82" width="160" height="38" fill="#4A3C3E"/>'; },
    stable: function () { return sky('#C98A5B') + P('M0 30H160M0 56H160', '', '#A9693C', 3) + [18, 80, 142].map(function (x) { return R(x - 5, 0, 10, 90, 2, '#8E5731'); }).join('') + '<rect y="84" width="160" height="36" fill="#F2CF6B"/>' + P('M14 100l10 -4M50 110l10 -5M96 98l10 -4M132 110l10 -5', '', '#DDB24A', 2.6); },
    store: function () { return sky('#B08A6A') + P('M0 24H160M0 48H160M30 24V48M84 24V48M136 24V48M56 0V24M110 0V24M56 48V72M110 48V72', '', '#95704F', 2) + '<rect y="82" width="160" height="38" fill="#8E6A4A"/>'; }
  };
  var LITNIGHT = { room: 1, door: 1, court: 1, hall: 1, store: 1, stable: 1 };
  function stars() { return [[14, 12], [40, 24], [66, 8], [96, 20], [146, 10], [124, 30], [28, 38], [82, 34]].map(function (p) { return C(p[0], p[1], 1.2, '#fff'); }).join(''); }

  /* one drawn thing at its place */
  function put1(tok) {
    var a = tok.trim().split(/\s+/), n = a[0], x = +a[1], y = +a[2], h = +a[3], o = { p: '', m: '' }, f = 1, r = 0, op = 1, hue = '';
    a.slice(4).forEach(function (t) { if (t === 'f') f = -1; else if (t.charAt(1) === '=') { var k = t.charAt(0), v = t.slice(2); if (k === 'r') r = +v; else if (k === 'o') op = +v; else if (k === 'h') hue = v; else o[k] = v; } else o[t] = 1; });
    var body, H;
    if (PIC[n]) {
      var w = (WIDE[n] || 1) * h;
      return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + f + ' 1)"' + (op < 1 ? ' opacity="' + op + '"' : '') + (hue ? ' style="filter:' + ({ blue: 'hue-rotate(195deg) saturate(2.4)', grey: 'grayscale(1) brightness(1.1)', dark: 'brightness(.35)', gold: 'saturate(1.5) brightness(1.12) hue-rotate(5deg)' }[hue] || 'hue-rotate(' + hue + 'deg)') + '"' : '') + '><image href="art/' + PIC[n] + '" x="' + (-w / 2).toFixed(1) + '" y="' + -h + '" width="' + w.toFixed(1) + '" height="' + h + '"/></g>';
    }
    if (FOLK[n]) { H = FOLK[n].small ? 126 : 100; body = person(FOLK[n], o.p, o.m); }
    else if (BIRD[n]) { H = 60; body = n === 'twins' ? twoHeads(o) : bird(BIRD[n], { w: o.w, neck: n === 'egret' ? 22 : /^(goose|gold|dawn|bald)$/.test(n) ? 16 : 0, sick: o.m === 'sleep' }); }
    else if (BEAST[n]) { H = 66; body = beast(BEAST[n], { sing: o.s, red: o.x, shut: o.m === 'sleep', head: o.d ? 18 : 0 }); }
    else if (THING[n]) { H = THING[n][0]; body = THING[n][1](o); }
    else return '';
    var s = h / H;
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + (f * s).toFixed(3) + ' ' + s.toFixed(3) + ')"' + (op < 1 ? ' opacity="' + op + '"' : '') + '>' + body + '</g>';
  }
  /* one body, two necks, two heads: Bharunda */
  function twoHeads(o) {
    var B = BIRD.twins, hd = function (x, y, f, shut) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + f + ' 1)">' + C(0, 0, 11, B.h, INK) + P('M9 -3L21 1L8 6Z', B.beak, INK, 1.7) + eye(2, -1, .74, shut) + P('M-5 -10q-3 -8 3 -9q1 5 5 8', '#FFC233', INK, 1.5) + '</g>'; };
    return P('M-3 -4V0M6 -4V0', '', '#E07B1E', 3) + P('M-14 -20L-34 -30L-30 -10Z', B.w, INK) + E(0, -16, 19, 13.5, B.b, INK) + P('M-6 -22Q-20 -36 -16 -50M8 -22Q22 -34 20 -50', '', INK, 10.5) + P('M-6 -22Q-20 -36 -16 -50M8 -22Q22 -34 20 -50', '', B.b, 7) + hd(-17, -52, -1, o.l) + hd(21, -52, 1, o.k) + P('M-10 -22Q6 -26 8 -14Q0 -4 -10 -8Z', B.w, INK);
  }
  var CACHE = {};
  /* the whole picture, from its words */
  function picture(d) {
    if (CACHE[d]) return CACHE[d];
    var a = d.split('|'), g = a[0].trim().split('/'), n = g[1] === 'n', e = g[1] === 'e', st = g[1] === 's';
    DUSK = e; var s = (GROUND[g[0]] || GROUND.grass)(); DUSK = false;
    s += (n ? '<rect width="160" height="120" fill="#17205E" opacity="' + (LITNIGHT[g[0]] ? '.46' : '.64') + '"/>' + (LITNIGHT[g[0]] || g[0] === 'under' ? '' : stars()) : st ? '<rect width="160" height="120" fill="#4A3A86" opacity=".56"/>' : e ? '<rect width="160" height="120" fill="#FF7A3A" opacity=".16"/>' : '');
    return (CACHE[d] = '<svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + s + a.slice(1).map(put1).join('') + '</svg>');
  }

  /* ================================================================ HELPERS */
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function tester() { try { return !!(W.IND_STORE && W.IND_STORE.loadDevice('tester', false) === true); } catch (e) { return false; } }
  function sfx(k) { try { if (W.IND_SFX) W.IND_SFX.play(k); } catch (e) {} }
  function tap() { sfx('tap'); }
  function muted() { try { return !!(W.IND_SFX_MUTED && W.IND_SFX_MUTED()); } catch (e) { return false; } }
  function up(t) { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); }

  /* ------------------------------------------------------------- the tales */
  function allStories() {
    var out = [], k;
    for (k in W) { if (/^IND_STORIES/.test(k) && Array.isArray(W[k])) out = out.concat(W[k]); }
    return out;
  }
  function flags() { return (W.IND_KATHA_CHAIN && W.IND_KATHA_CHAIN.katha_chain) || {}; }
  /* the ONLY door: flagged by the reviewed list AND badged katha in the story itself */
  function tales() {
    var F = flags();
    return allStories().filter(function (s) { return s && F[s.id] === true && s.badge === 'katha' && !s.needs_review && s.scenes && s.scenes.length >= 4 && board(s).length >= 4; });
  }
  /* the tale's pictures, in its own order (data-katha-chain.js) */
  function board(s) {
    return (((W.IND_KATHA_CHAIN || {}).boards || {})[s.id] || []).map(function (p, n) { return { n: n, i: p[0], cap: p[1], d: p[2], story: s, uid: s.id + '.' + p[0] }; });
  }
  function slug(s) { return String(s.id).replace(/\./g, '-'); }
  /* the told scenes, never Mithu's closing words */
  function beats(s) {
    var out = [];
    s.scenes.forEach(function (sc, i) { if (sc.who !== 'mithu' && sc.text) out.push({ i: i, text: sc.text, art: sc.art || [], who: sc.who }); });
    return out;
  }
  function short(t, max) {
    var parts = String(t).match(/[^.!?…]+[.!?…]+["”’)]*\s*|[^.!?…]+$/g) || [t], out = '';
    for (var i = 0; i < parts.length; i++) { if (out && (out + parts[i]).length > (max || 150)) break; out += parts[i]; }
    return out.trim();
  }
  function clipKey(s, i) { return 'st/' + slug(s) + '-' + i; }
  function hasVoice(k) { return !!(W.IND_VOICE && W.IND_VOICE.indexOf(k) >= 0); }
  var audioEl = null;
  function hush() {
    if (audioEl) { try { audioEl.pause(); } catch (e) {} audioEl = null; }
    try { if (W.speechSynthesis) W.speechSynthesis.cancel(); } catch (e) {}
    [].forEach.call(D.querySelectorAll('.kc-say.on'), function (b) { b.classList.remove('on'); });
  }
  function play(key, btn) {
    if (!key || muted() || !hasVoice(key)) return false;
    var again = btn && btn.classList.contains('on'); hush(); if (again) return true;
    try { var a = new W.Audio('voice/' + key + '.mp3?v=' + (W.IND_BUILD || '1')); audioEl = a; if (btn) { btn.classList.add('on'); a.onended = function () { btn.classList.remove('on'); }; } var p = a.play(); if (p && p.catch) p.catch(function () { if (btn) btn.classList.remove('on'); }); } catch (e) {}
    return true;
  }
  /* a line on its own, read by the device's voice: the recorded clip would say who is speaking */
  function canRead() { return !!(W.speechSynthesis && W.SpeechSynthesisUtterance) && !muted(); }
  function readOut(t) {
    if (!canRead()) return; hush();
    try {
      var u = new W.SpeechSynthesisUtterance(t), v = W.speechSynthesis.getVoices().filter(function (x) { return /^en/i.test(x.lang); });
      u.lang = 'en-IN'; u.rate = .92; u.voice = v.filter(function (x) { return /en[-_]IN/i.test(x.lang); })[0] || null; W.speechSynthesis.speak(u);
    } catch (e) {}
  }
  function plate(s) { var k = slug(s); return (W.IND_STORY_ART && W.IND_STORY_ART.indexOf(k) >= 0) ? 'art/story/' + k + '.jpg' : null; }

  /* WHO SAID IT — only where the data itself attributes the line: the scene's `who` is the
     speaker AND the words beside the quote name that same character. The label is the word
     the story itself uses ("said the monkey"), never a name this file supplies. */
  var NAMES = {
    pt_lion: /lion/i, pt_rabbit: /rabbit|hare/i, pt_deer: /deer|stag/i, pt_monkey: /monkey/i, pt_crocodile: /crocodile/i,
    pt_tortoise: /tortoise/i, pt_heron: /heron|crane|goose|geese/i, pt_crow: /crow|woodpecker|partridge|quail|parrot/i,
    pt_jackal: /jackal/i, pt_bull: /bull|ox/i, pt_elephant: /elephant/i, pt_mouse: /mouse|mice/i,
    akbar: /Akbar/, birbal: /Birbal/, tansen: /Tansen/
  };
  /* the word the tale uses, and how that creature is drawn */
  var DRAWN = { rabbit: 'rabbit', hare: 'rabbit', deer: 'deer', stag: 'deer', crocodile: 'croc', heron: 'crane', crane: 'crane', geese: 'goose', woodpecker: 'wood', partridge: 'part', bull: 'ox', elephant: 'eleph', mice: 'mouse' };
  function lines(s) {
    var out = [];
    s.scenes.forEach(function (sc, i) {
      if (!sc.who || !NAMES[sc.who] || !sc.text) return;
      var m = /^([^“"]{0,60})[“"]([^”"]{14,170})[”"]\s*([^“"]{0,48})/.exec(sc.text);
      if (!m) return;
      var near = (m[1] + ' ' + m[3]), hit = near.match(NAMES[sc.who]);
      if (!hit) return;
      var word = hit[0];
      var label = /^[A-Z]/.test(word) && sc.who.indexOf('pt_') ? word : 'The ' + word.toLowerCase();
      out.push({ story: s, i: i, who: sc.who, drawn: DRAWN[word.toLowerCase()] || word.toLowerCase(), label: label, line: m[2].trim().replace(/[,;:]$/, '') });
    });
    return out;
  }
  function names(label, text) { return new RegExp('\\b' + label.replace(/^The /, '').toLowerCase().replace(/[^a-z]/g, '') + 's?\\b', 'i').test(text); }
  function moralOf(s) { return String(s.moral || '').trim(); }
  function tagsOf(id) {
    var N = W.IND_NEETI_STORIES || {}, t = [], k;
    for (k in N) if (N.hasOwnProperty(k) && (N[k] || []).indexOf(id) >= 0) t.push(k);
    return t;
  }

  /* ============================================================ THE ROUND */
  var MODES = ['Chitra Kadi', 'Kadi', 'Aage kya?', 'Kisne kaha?', 'Seekh'];
  var ROUND = [6, 6, 8, 8, 6];

  /* What was missed last time comes first, then what a child has not met, two for every one they have.
     Easiest first; the last is a little grander. ctx: { again: [item ids], met: { tale id: 1 } } */
  function build(L, band, onlyIds, ctx) {
    ctx = ctx || {};
    var all = tales(), T = all, out = [], n = ROUND[L - 1];
    if (onlyIds && onlyIds.length) T = T.filter(function (s) { return onlyIds.indexOf(s.id) >= 0 || onlyIds.indexOf(s.collection) >= 0; });
    var again = (ctx.again || []).map(String).filter(function (id) { return id.indexOf('kc' + L + ':') === 0; }).slice(0, 3).map(function (id) { var a = id.slice(4).split(':'); return { id: a[0], at: a.slice(1).join(':') }; });
    var met = ctx.met || {}, fresh = shuffle(T.filter(function (s) { return !met[s.id]; })), old = shuffle(T.filter(function (s) { return met[s.id]; })), deck = [];
    while (fresh.length || old.length) { if (fresh.length) deck.push(fresh.shift()); if (fresh.length) deck.push(fresh.shift()); if (old.length) deck.push(old.shift()); }
    again.slice().reverse().forEach(function (a) { var s = T.filter(function (x) { return x.id === a.id; })[0]; if (s) { deck = deck.filter(function (x) { return x !== s; }); deck.unshift(s); } });
    function owed(s) { return again.filter(function (a) { return a.id === s.id; })[0]; }

    if (L === 1 || L === 2) deck.slice(0, n).forEach(function (s, at) {
      var b = board(s), last = at === Math.min(n, deck.length) - 1, want = L === 1 ? (last && band !== '4-7' ? 4 : 3) : (at < 3 || (band === '4-7' && !last) ? 4 : 5);
      var p = b.slice(); while (p.length > want) p.splice(1 + Math.floor(Math.random() * (p.length - 2)), 1);
      out.push({ kind: 'order', story: s, panels: p, start: derange(p), id: 'kc' + L + ':' + s.id });
    });
    if (L === 3) deck.slice(0, n).forEach(function (s, at) {
      var b = board(s), o = owed(s), t = o ? b.map(function (p) { return String(p.i); }).indexOf(o.at) : -1, last = at === Math.min(n, deck.length) - 1;
      if (!(t >= 1 && t < b.length - 1)) t = 1 + Math.floor(Math.random() * (b.length - 2));
      var truth = b[t + 1], mine = {}; b.forEach(function (p) { who(p).forEach(function (w) { mine[w] = 1; }); });
      /* what is wrong here is right somewhere else: another tale's picture, from about the same place in
         it — with strangers in it to begin with, and with the same creatures in it by the end */
      var pool = shuffle(all.filter(function (x) { return x.id !== s.id; })).map(function (x) {
        var ob = board(x), p = ob[Math.max(1, Math.min(ob.length - 1, t + 1))];
        return { p: p, like: who(p).filter(function (w) { return mine[w]; }).length * 2 + (ground(p) === ground(truth) ? 1 : 0) };
      }).filter(function (x) { return x.p.cap !== truth.cap; }).sort(function (a, c) { return at < 2 ? a.like - c.like : c.like - a.like; });
      var opts = [truth].concat(pool.slice(0, last && band !== '4-7' ? 3 : 2).map(function (x) { return x.p; }));
      if (opts.length < 3) return;
      opts = shuffle(opts);
      out.push({ kind: 'next', story: s, before: [b[t - 1], b[t]], truth: truth, options: opts.map(function (p) { return { text: p.cap, from: p.story.id, panel: p }; }), answer: opts.indexOf(truth), id: 'kc3:' + s.id + ':' + b[t].i });
    });
    if (L === 4) {
      var LN = []; all.forEach(function (s) { LN = LN.concat(lines(s)); });
      var mine = [], per = {}; deck.forEach(function (s) { shuffle(lines(s)).forEach(function (l) { var o = owed(s); mine.push(l); l.rank = (o && l.line.slice(0, 24) === o.at ? -100 : 0) + deck.indexOf(s) + mine.length / 1000; }); });
      mine.sort(function (a, b) { return a.rank - b.rank; });
      for (var most = 1; most < 4 && out.length < n; most++) mine.forEach(function (l) {
        if (out.length >= n || l.used || (per[l.story.id] || 0) >= most) return;
        var labels = [l.label.toLowerCase()], last = out.length === n - 1;
        var others = shuffle(LN.filter(function (o) { return o.label.toLowerCase() !== l.label.toLowerCase(); }))
          .sort(function (a, b2) { return (b2.story === l.story ? 1 : 0) - (a.story === l.story ? 1 : 0); });
        var opts = [{ who: l.who, label: l.label, drawn: l.drawn }];
        others.forEach(function (o) { if (opts.length < (last && band !== '4-7' ? 4 : 3) && labels.indexOf(o.label.toLowerCase()) < 0) { labels.push(o.label.toLowerCase()); opts.push({ who: o.who, label: o.label, drawn: o.drawn }); } });
        if (opts.length < 3) return;
        /* the line may not name any option — that would be the answer in the question */
        if (opts.some(function (o) { return names(o.label, l.line); })) return;
        opts = shuffle(opts); l.used = 1; per[l.story.id] = (per[l.story.id] || 0) + 1;
        out.push({ kind: 'who', story: l.story, line: l.line, scene: l.i, options: opts, answer: opts.map(function (o) { return o.label; }).indexOf(l.label), id: 'kc4:' + l.story.id + ':' + l.line.slice(0, 24) });
      });
    }
    if (L === 5) deck.forEach(function (s) {
      if (out.length >= n) return;
      var mo = moralOf(s); if (!mo) return;
      var tg = tagsOf(s.id);
      var dis = shuffle(all.filter(function (o) {
        return o.id !== s.id && moralOf(o) && moralOf(o) !== mo && !tagsOf(o.id).some(function (x) { return tg.indexOf(x) >= 0; });
      })).slice(0, 2);
      if (dis.length < 2) return;
      var b = board(s), opts = shuffle([s].concat(dis));
      out.push({ kind: 'moral', story: s, panels: [b[0], b[Math.floor(b.length / 2)], b[b.length - 1]], options: opts.map(function (o) { return { text: moralOf(o), from: o.id, title: o.title }; }), answer: opts.indexOf(s), id: 'kc5:' + s.id });
    });
    return out;
  }
  function who(p) { return p.d.split('|').slice(1).map(function (t) { return t.trim().split(' ')[0]; }).filter(function (w, i, a) { return (PIC[w] || BIRD[w] || BEAST[w] || FOLK[w]) && a.indexOf(w) === i; }); }
  function ground(p) { return p.d.split('|')[0].split('/')[0]; }
  function derange(p) {
    for (var t = 0; t < 30; t++) { var s = shuffle(p); if (s.some(function (x, i) { return x !== p[i]; })) return s; }
    return p.slice().reverse();
  }

  /* ============================================================ THE ENGINE */
  var HANDSVG = '<svg viewBox="0 0 46 46" aria-hidden="true"><path d="M17 41c-5-5-9-11-12-16-1.6-3 1.6-5.4 4.2-3.2L14 26V8.5a3.5 3.5 0 017 0V19l1-.2a3.2 3.2 0 013.6 1.7l.2.5.6-.1a3.2 3.2 0 013.5 1.800l.2.6h.6c2 0 3.4 1.5 3.4 3.5 0 6-1 10-4 14.200z" fill="#FFFDF8" stroke="#14161A" stroke-width="2.6" stroke-linejoin="round"/></svg>';
  var EAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 19V5L7.5 9.500z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M15.5 9.200a4 4 0 010 5.600M18 6.500a8 8 0 010 11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  var BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7"/></svg>';
  var ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 5l7 7-7 7"/></svg>';
  var ROOF = '<svg class="roof" viewBox="0 0 200 24" preserveAspectRatio="none" aria-hidden="true"><path d="M0 24L16 13H184L200 24Z" fill="#A02B1C"/><path d="M40 14L100 0L160 14Z" fill="#FFC233"/><circle cx="100" cy="8.5" r="3.6" fill="#D8432F"/></svg>';
  /* a painted door: a border, a lotus, a sun */
  function leaf(side) {
    var o = '', i; for (i = -2; i < 3; i++) o += '<path d="M40 80Q' + (30 + i * 6) + ' 62 ' + (40 + i * 11) + ' ' + (50 + Math.abs(i) * 6) + 'Q' + (50 + i * 6) + ' 62 40 80Z" fill="' + (i % 2 ? '#FFFDF8' : '#FF8FA8') + '" stroke="#43140F" stroke-width="1.6"/>';
    return '<i class="kc-leaf ' + side + '"><svg viewBox="0 0 80 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="80" height="120" fill="#D8432F"/><rect x="7" y="7" width="66" height="106" rx="9" fill="none" stroke="#FFC233" stroke-width="3.4"/>' + o +
      '<circle cx="40" cy="27" r="9" fill="#FFC233"/><path d="M40 11V15M40 39V43M24 27H28M52 27H56M29 16L31.5 18.500M48.5 35.500L51 38M51 16L48.5 18.500M31.5 35.500L29 38" stroke="#FFC233" stroke-width="2.8" stroke-linecap="round"/><path d="M18 96H62M26 103H54" stroke="#FFC233" stroke-width="3.4" stroke-linecap="round"/></svg></i>';
  }
  var DOORS = leaf('l') + leaf('r');

  /* the badge, on every answer (docs/05 §1): a story as it is told, never history */
  var KATHA = 'Katha · a story as it is told';

  function engine(host, opts, done) {
    injectCSS();
    opts = opts || {};
    var ST = W.IND_STAGE.use(host, { id: 'katha', stage: opts.stage });
    var level = Math.max(1, Math.min(5, parseInt(opts.level, 10) || 1));
    var scope = opts.scope || null;
    if (scope && scope.mode) { var mi = MODES.map(function (m) { return m.toLowerCase(); }).indexOf(String(scope.mode).toLowerCase()); if (mi >= 0) level = mi + 1; else if (+scope.mode >= 1 && +scope.mode <= 5) level = +scope.mode; }
    var report = typeof opts.answer === 'function' ? opts.answer : function () {};
    var calm = !!(opts.calm || opts.reduced);
    var dead = false, finished = false, asked = 0, ftr = 0, items = [], k = 0, now = null, offs = [], timers = [];
    var KC = host.__kcState = { level: level, phase: 'start', item: null, retry: false };

    function on(t, ev, fn, o) { t.addEventListener(ev, fn, o || false); offs.push(function () { t.removeEventListener(ev, fn, o || false); }); }
    function later(ms, fn) { var t = W.setTimeout(function () { if (!dead) fn(); }, ms); timers.push(t); return t; }

    host.innerHTML = '<div class="kc' + (calm ? ' calm' : '') + '" data-level="' + level + '"></div>';
    var root = host.querySelector('.kc');

    function sorry(head, text) {
      root.classList.add('sit');
      root.innerHTML = '<div class="kc-wait gx-block" role="status"><h3>' + head + '</h3><p>' + text + '</p><button type="button" class="btn" data-kc="leave">Back</button></div>';
      on(root, 'click', function (e) { if (e.target.closest('[data-kc="leave"]')) finish(); });
      return teardown;
    }
    if (REG.review && !(REG.open && REG.open.by) && !tester() && !opts.preview) return sorry('The tales are with their reviewer', 'Which stories may be cut into pictures is a reviewer’s call, and it has not been made yet. Read the tales in Stories meanwhile.');

    items = build(level, opts.band, scope && scope.set, { again: opts.again, met: met() });
    if (!items.length) return sorry('No tale for this yet', 'The stories have not loaded, or none of the chosen tales has enough for this level.');
    KC.items = items;
    function met() { try { var p = W.IND_STORE.loadProfile(); return (p && p.met && p.met.katha) || {}; } catch (e) { return {}; } }

    /* ----------------------------------------------------------- reporting */
    var SKILL = { order: 'katha.sequence', next: 'katha.predict', who: 'katha.speaker', moral: 'katha.moral' };
    function judge(right) {
      var it = now.item;
      if (it.retry) { ST.mood(right ? 'cheer' : 'oops'); return; }
      asked++; if (right) ftr++;
      try { report({ id: it.id, right: !!right, firstTry: true, skill: SKILL[it.kind], objective: null, label: it.story.title, door: '#/story/' + it.story.id, set: it.kind === 'order' ? it.story.id : false });   /* the long count is tales PUT BACK TOGETHER: levels 1 and 2 */ } catch (e) {}
      /* a missed one comes back once, before the last */
      if (!right && items.filter(function (x) { return x.retry; }).length < 3) {
        var r = {}, p; for (p in it) r[p] = it[p];
        r.retry = true; if (r.start) r.start = derange(r.panels);
        if (r.options) { var a = r.options[r.answer]; r.options = shuffle(r.options); r.answer = r.options.indexOf(a); }
        items.splice(Math.max(k + 1, items.length - 1), 0, r);
      }
    }
    function finish() {
      if (finished) return;
      finished = true;
      var r = asked ? ftr / asked : 0;
      var nx = !asked ? level : r >= 0.8 ? Math.min(5, level + 1) : r >= 0.5 ? level : Math.max(1, level - 1);
      KC.phase = 'done'; cleanup();
      if (typeof done === 'function') done({ win: asked > 0 && r >= 0.5, score: ftr, asked: asked, firstTryRight: ftr, level: level, levelNext: nx });
    }
    function next() { if (dead) return; hush(); k++; if (k >= items.length) finish(); else show(); }

    /* ------------------------------------------------------------- pieces */
    var els = {}, pal = null, room = { w: 340, h: 560, sheet: 0 }, cx = null;
    function mk(cls, html, tag) { var e = D.createElement(tag || 'div'); e.className = cls; if (html) e.innerHTML = html; if (tag === 'button') e.type = 'button'; root.appendChild(e); return e; }
    function $(s) { return root.querySelector(s); }
    function dropAll(sel) { [].forEach.call(root.querySelectorAll(sel), function (e) { e.remove(); }); }
    var BITS = '.kc-box,.kc-win,.kc-door,.kc-big,.kc-links,.kc-foot,.kc-talk,.kc-tail,.kc-ground,.kc-who,.kc-opt,.kc-show,.kc-line,.kc-credit,.kc-hand';
    function put(p, s) {
      s = s || {};
      var e = els[p.uid];
      if (!e) {
        e = els[p.uid] = mk('kc-panel in');
        var key = clipKey(p.story, p.i), v = hasVoice(key);
        e.innerHTML = '<span class="kc-pic">' + picture(p.d) + '</span><span class="kc-words"><span class="kc-cap">' + esc(up(p.cap)) + '</span>' + (v ? '<button type="button" class="kc-say" data-say="' + esc(key) + '" aria-label="Hear this part">' + EAR + '</button>' : '') + '</span>';
        e.__p = p; e.__say = v; e.__new = true;
      }
      e.className = 'kc-panel' + (e.__new ? ' in' : '') + (s.off ? '' : ' kc-f') + (s.ok ? ' ok' : '') + (s.dim ? ' dim' : '');
      e.removeAttribute('data-say');
      if (s.off) { e.removeAttribute('role'); e.removeAttribute('tabindex'); e.setAttribute('aria-disabled', 'true'); e.removeAttribute('data-pick'); e.removeAttribute('data-opt'); }
      else { e.setAttribute('role', 'button'); e.tabIndex = 0; e.removeAttribute('aria-disabled'); e.setAttribute('aria-label', up(p.cap)); }
      if (s.drag) e.setAttribute('data-drag', '1'); else e.removeAttribute('data-drag');
      var n = e.querySelector('.kc-n'); if (n) n.remove(); if (s.n) { n = D.createElement('span'); n.className = 'kc-n'; n.textContent = s.n; e.appendChild(n); }
      return e;
    }
    /* a picture that is only there to be looked at can still be heard: tap it */
    function heard(e) { if (!e.__say) return; e.setAttribute('data-say', clipKey(e.__p.story, e.__p.i)); e.setAttribute('role', 'button'); e.tabIndex = 0; e.setAttribute('aria-label', 'Hear this part: ' + up(e.__p.cap)); }
    function el(p) { return els[p.uid]; }
    function only(list) {
      Object.keys(els).forEach(function (id) {
        if (list.some(function (p) { return p.uid === id; })) return;
        var e = els[id]; delete els[id]; e.className = 'kc-panel gone' + (e.classList.contains('wide') ? ' wide' : ''); e.setAttribute('aria-hidden', 'true'); e.removeAttribute('tabindex');
        if (calm) e.remove(); else later(220, function () { e.remove(); });
      });
    }
    /* how many lines these words take at this size, measured, so nothing is ever cut */
    function lines_(text, px, wide, weight) {
      cx = cx || D.createElement('canvas').getContext('2d');
      cx.font = (weight || 900) + ' ' + px + 'px "Hanken Grotesk",system-ui,sans-serif';
      var n = 1, at = 0, sp = cx.measureText(' ').width, ws = String(text).split(' ').map(function (w) { return cx.measureText(w).width; });
      for (var i = 0; i < ws.length; i++) { if (ws[i] > wide) return 99; if (at && at + sp + ws[i] > wide) { n++; at = ws[i]; } else at += (at ? sp : 0) + ws[i]; }
      return n;
    }
    function fit(text, wide, high, max, lh, weight) { var fs = Math.max(14, max); for (; fs > 14; fs -= .5) if (lines_(text, fs, wide, weight) * fs * (lh || 1.14) <= high) break; return Math.max(14, fs); }
    function at(e, x, y, w, h) {
      e.style.setProperty('--x', Math.round(x) + 'px'); e.style.setProperty('--y', Math.round(y) + 'px');
      if (w != null) { e.style.width = Math.round(w) + 'px'; e.style.height = Math.round(h) + 'px'; } e.__r = { x: x, y: y, w: w, h: h };
      if (e.__new) { e.__new = false; void e.offsetWidth; if (calm) e.classList.remove('in'); else W.requestAnimationFrame(function () { e.classList.remove('in'); }); }
    }
    function box(e, x, y, w, h) { e.style.left = Math.round(x) + 'px'; e.style.top = Math.round(y) + 'px'; e.style.width = Math.round(w) + 'px'; e.style.height = Math.round(h) + 'px'; e.__r = { x: x, y: y, w: w, h: h }; }
    /* a picture and its words, side by side or one above the other; or the picture alone */
    function size(e, x, y, w, h, wee) {
      var c = up(e.__p.cap), slim = !wee && w < 190 && w / h <= 1.5, say = e.__say && !slim ? 50 : 0, wide = !wee && w / h > 1.5, flat = wide && h < 118, pw = 0, fs = 16, tw;
      if (wide) {
        pw = Math.min((h - 10) * 1.3334, w * (flat ? .4 : .55)); tw = w - pw - 30 - (flat ? say : 0);
        /* the picture gives way before a long word is cut, and until all the words are in at the smallest they may be */
        var high = h - 16 - (flat ? 0 : say);
        while (pw > 60 && (lines_(c, 15, tw, 800) > 9 || lines_(c, 14, tw, 800) * 14 * 1.14 > high)) { pw -= 4; tw += 4; }
        fs = fit(c, tw, high, Math.min(30, h * .19), 1.14, 800);
      } else if (!wee) { tw = w - 24 - say; fs = fit(c, tw, Math.max(38, Math.min(h * (slim ? .5 : .34), h - 20 - (w - 10) * (slim ? .7 : .62))), Math.min(30, w * .075 + 5), 1.14, 800); }
      e.classList.toggle('wide', wide); e.classList.toggle('flat', flat); e.classList.toggle('wee', !!wee); e.classList.toggle('slim', slim);
      e.style.setProperty('--fs', fs + 'px'); e.style.setProperty('--pw', Math.round(pw) + 'px');
      at(e, x, y, w, h);
    }
    function palAt(x, y, h) {
      if (!pal) { pal = mk('kc-pal', ST.pal()); pal.setAttribute('aria-hidden', 'true'); }
      pal.style.display = h < 34 ? 'none' : ''; pal.style.width = pal.style.height = Math.round(h) + 'px';
      pal.style.setProperty('--x', Math.round(x - h / 2) + 'px'); pal.style.setProperty('--y', Math.round(y - h) + 'px');
    }
    function noPal() { if (pal) pal.style.display = 'none'; }

    /* ----------------------------------------------------------------- show */
    function ask(t, sub) {
      var q = $('.kc-q'); if (!q) q = mk('kc-q');
      var h = '<h2 class="gx-q">' + esc(t) + '</h2>' + (sub ? '<small>' + esc(sub) + '</small>' : '');
      if (q.innerHTML !== h) q.innerHTML = h;
    }
    function show() {
      if (dead) return;
      var it = items[k];
      now = { item: it };
      KC.phase = 'ask'; KC.item = it; KC.retry = !!it.retry;
      ST.progress(k, items.length); ST.mood('');
      dropAll(BITS);
      var extra = it.retry ? 'One more go at this one' : '';
      if (it.kind === 'order' && level === 1) {
        only(it.start); it.start.forEach(function (p) { put(p, { drag: 1 }).setAttribute('data-pick', p.uid); });
        now.slots = it.panels.map(function () { return null; });
        now.box = mk('kc-box', ROOF); now.box.setAttribute('aria-hidden', 'true');
        now.wins = it.panels.map(function () { return mk('kc-win'); });
        askBox();
      } else if (it.kind === 'order') {
        only(it.start); now.order = it.start.slice(); now.look = 0; now.held = false;
        it.start.forEach(function (p) { put(p, { drag: 1 }).setAttribute('data-pick', p.uid); });
        now.links = D.createElementNS('http://www.w3.org/2000/svg', 'svg'); now.links.setAttribute('class', 'kc-links'); now.links.setAttribute('aria-hidden', 'true'); root.appendChild(now.links);
        now.big = mk('kc-big', '<span class="kc-pic"></span><div class="side"><span class="kc-cap"></span><div class="kc-ctl"><button type="button" data-mv="-1">' + BACK + 'Earlier</button><button type="button" class="kc-say" aria-label="Hear this part">' + EAR + '</button><button type="button" data-mv="1">Later' + ON + '</button></div></div>');
        mk('kc-foot', '<button type="button" class="btn kc-f" data-kc="lock">Open the box</button>');
        ask('Mend the chain', extra); lookAt(0);
      } else if (it.kind === 'next') {
        only(it.before); it.before.forEach(function (p) { heard(put(p, { off: 1 })); });
        now.door = mk('kc-door', DOORS + '<span>?</span>');
        it.options.forEach(function (o, i) { put(o.panel, { drag: 1 }).setAttribute('data-opt', i); });
        ask('What happens next?', extra);
      } else if (it.kind === 'who') {
        only([]);
        var g = board(it.story).filter(function (p) { return p.i <= it.scene; }).pop() || board(it.story)[0];
        g = g.d.split('|')[0].trim().replace(/^(water|pond|under|sky|over|river)\b/, 'field');
        now.ground = mk('kc-ground', picture(g)); now.ground.setAttribute('aria-hidden', 'true');
        now.talk = mk('kc-talk', '<p>“' + esc(it.line) + '”</p>' + (canRead() ? '<button type="button" class="kc-say" data-kc="read" aria-label="Hear the line">' + EAR + '</button>' : ''));
        now.who = it.options.map(function (o, i) {
          var b = mk('kc-who kc-f', '<svg viewBox="-42 -104 84 108" preserveAspectRatio="xMidYMax meet" aria-hidden="true">' + put1(o.drawn + ' ' + (BIRD[o.drawn] ? '-4 0 76' : '0 0 100')) + '</svg><span>' + esc(o.label) + '</span>', 'button');
          b.setAttribute('data-opt', i); return b; });
        /* the tale is named, unless its name would name one of them */
        ask('Who said it?', extra || (it.options.some(function (o) { return names(o.label, it.story.title); }) ? '' : 'In “' + it.story.title + '”'));
      } else if (it.kind === 'moral') {
        only(it.panels); it.panels.forEach(function (p) { put(p, { off: 1 }); });
        now.box = mk('kc-box', ROOF + '<b>' + esc(it.story.title) + '</b>');
        now.opts = it.options.map(function (o, i) { var b = mk('kc-opt kc-f', '<i aria-hidden="true">' + (i + 1) + '</i><span>' + esc(o.text) + '</span>', 'button'); b.setAttribute('data-opt', i); return b; });
        ask('What is the lesson?', extra);
      }
      lay(); coach(); warm();
    }
    function askBox() {
      var left = now.slots.indexOf(null), n = now.slots.length, foot = $('.kc-foot'), extra = now.item.retry && !left ? 'One more go at this one' : '';
      ask(left < 0 ? 'Is that how it goes?' : left === 0 ? 'What happened first?' : left === n - 1 ? 'And last?' : 'And then?', extra || (left < 0 ? 'Tap a picture to take it back' : ''));
      now.wins.forEach(function (w, i) { w.classList.toggle('next', i === left); });
      if (left < 0 && !foot) mk('kc-foot', '<button type="button" class="btn kc-f" data-kc="lock">Open the box</button>');
      if (left >= 0 && foot) foot.remove();
    }
    /* the pictures the next rounds need, fetched while this one is being looked at */
    function warm() {
      var it = items[k], p = plate(it.story), seen = {};
      if (it.kind === 'order' && p) new W.Image().src = p;
      (items[k + 1] ? [].concat(items[k + 1].panels || [], items[k + 1].before || [], (items[k + 1].options || []).map(function (o) { return o.panel; })) : []).forEach(function (x) {
        if (x) who(x).forEach(function (w) { if (PIC[w] && !seen[w]) { seen[w] = 1; new W.Image().src = 'art/' + PIC[w]; } }); });
    }

    /* the move, shown once: a hand taps each thing that can be tapped, all of them alike */
    function coach() {
      if (k || now.item.retry || opts.scope) return;
      var key = 'kc_seen', was = {};
      try { was = W.IND_STORE.loadDevice(key, {}) || {}; if (was[level]) return; was[level] = 1; W.IND_STORE.saveDevice(key, was); } catch (e) { return; }
      if (calm) return;
      var stops = level === 2 ? [el(now.order[1]), $('[data-mv="1"]'), $('[data-mv="-1"]')] : [].slice.call(root.querySelectorAll('.kc-panel[data-pick],[data-opt]')).slice(0, 4);
      later(700, function () {
        if (KC.phase !== 'ask' || k || now.touched) return;
        var h = null, i = 0, b = root.getBoundingClientRect();
        var go = function () {
          if (h && !h.parentNode) return;
          if (i >= stops.length || now.touched) { h.remove(); return; }
          var r = stops[i++].getBoundingClientRect(); if (!h) { h = mk('kc-hand', HANDSVG); h.setAttribute('aria-hidden', 'true'); }
          h.style.setProperty('--x', Math.round(r.left - b.left + r.width / 2 - 8) + 'px'); h.style.setProperty('--y', Math.round(r.top - b.top + r.height * .55) + 'px');
          h.classList.remove('tap'); later(470, function () { void h.offsetWidth; h.classList.add('tap'); }); later(900, go);
        };
        go();
      });
    }

    /* -------------------------------------------------------------- layout */
    function lay() {
      if (dead || !now) return;
      root.style.height = room.h + 'px';
      var w = room.w, h = room.h, it = now.item, q = $('.kc-q'), tall = w < h * 1.12, top;
      if (now.show) { q.style.display = 'none'; return layShow(w, h); }
      if (now.settled && it.kind !== 'who') { q.style.display = 'none'; top = 4; tall = w < 700; } else {
        q.style.display = ''; q.style.textAlign = tall ? 'left' : 'center'; q.style.paddingRight = tall && it.kind !== 'who' ? '74px' : ''; top = q.offsetHeight + (h < 560 ? 8 : 14);
        if (now.settled) { q.style.display = 'none'; top = 4; } }
      if (it.kind === 'order') { if (now.settled) layList(w, h, top, tall, it.panels); else if (level === 1) layBox(w, h, top, tall, it); else layChain(w, h, top, tall, it); }
      else if (it.kind === 'next') layNext(w, h, top, tall, it);
      else if (it.kind === 'who') layWho(w, h, top, tall, it);
      else layMoral(w, h, top, tall, it);
    }
    /* the red box and its row of windows; hands back where each picture stands */
    function boxAt(x, y, w, n, wh, title) {
      var g = 8, pad = 10, ww = (w - pad * 2 - g * (n - 1)) / n, th = title ? title.h : 0, out = [];
      box(now.box, x, y, w, wh + pad * 2 + th); now.box.style.setProperty('--th', th + 'px'); if (title) now.box.style.setProperty('--tf', title.f + 'px');
      for (var i = 0; i < n; i++) out.push({ x: x + pad + i * (ww + g), y: y + pad, w: ww, h: wh });
      return out;
    }
    function layBox(w, h, top, tall, it) {
      var n = it.panels.length, roof = 22, full = now.slots.indexOf(null) < 0, bw, wh, by = top + roof, i, y, ch, cw, g;
      bw = tall ? Math.min(w - 12, 620) : Math.min(w - 40, n * (h * .3) + 60); wh = Math.min(((bw - 20 - 8 * (n - 1)) / n) * .75, (h - top) * (tall ? .26 : .33));
      var W1 = boxAt((w - bw) / 2, by, bw, n, wh); now.wins.forEach(function (e, i) { box(e, W1[i].x, W1[i].y, W1[i].w, W1[i].h); });
      y = by + wh + 20 + (tall ? 16 : 26); g = tall ? 11 : 22;
      if (tall) { ch = Math.min((h - y - 8 - g * (n - 1)) / n, 240); cw = Math.min(w, ch * 2.6); if (w < 560) cw = w; var y0 = y + (h - y - 8 - ch * n - g * (n - 1)) / 2; }
      else { cw = Math.min((w - g * (n - 1)) / n, (h - y - 8) * (h < 420 ? 2.2 : 1.22)); ch = h - y - 8; }
      it.start.forEach(function (p, i) {
        var s = now.slots.indexOf(p), r = W1[s];
        if (s >= 0) size(el(p), r.x + 4, r.y + 4, r.w - 8, r.h - 8, true);
        else if (tall) size(el(p), (w - cw) / 2, y0 + i * (ch + g), cw, ch);
        else size(el(p), (w - cw * n - g * (n - 1)) / 2 + i * (cw + g), y, cw, ch);
      });
      var foot = $('.kc-foot'); if (foot) foot.style.top = Math.round(y + (h - y) * (tall ? .6 : .5) - 20) + 'px';
      if (full) palAt(w / 2, y + (h - y) * (tall ? .6 : .5) - 16, Math.min(150, (h - y) * .42)); else if (h < 420) palAt((w + bw) / 2 + 60, by + wh + 16, 84); else palAt((w + bw) / 2 - (tall ? 40 : 70), by - roof + 9, Math.min(tall ? 66 : 96, top + 6));
    }
    function layChain(w, h, top, tall, it) {
      var n = now.order.length, low = h < 420, foot = low ? 0 : 66, g = tall ? 12 : 26, cw, ch, bh, by = top, i, p = now.order[now.look], c = up(p.cap), bw, say = $('.kc-ctl .kc-say');
      if (tall) { cw = Math.min((w - g * (n - 1)) / n, 150); ch = Math.max(48, Math.min(cw * .86, 118)); }
      else { ch = Math.min(h * .27, 190); cw = Math.min((w - (low ? 220 : 0) - g * (n - 1)) / n, ch * 1.3); }
      if (tall && w > 600) cw = Math.min((w - g * (n - 1)) / n, 170), ch = cw * .75;
      var cy = h - foot - ch - (tall ? 12 : 16); bh = cy - by - (tall ? 18 : 22);
      now.big.classList.toggle('wide', !tall); now.big.classList.toggle('low', low);
      if (tall) {
        var cap = 52, ctl = 58; bw = Math.min(w, (bh - cap - ctl - 14) * 1.42 + 12, 720); if (w < 560) bw = w;
        var most = (bw - 12) * .9 + cap + ctl + 14; if (bh > most) { by += (bh - most) * .4; bh = most; }
        now.big.style.setProperty('--ch', cap + 'px'); now.big.style.setProperty('--fs', fit(c, bw - 34, cap - 4, 25, 1.14, 800) + 'px');
      } else { bw = Math.min(w, (bh - 12) * 1.3334 + 400); var pw = Math.min((bh - 12) * 1.3334, bw * .62); now.big.style.setProperty('--pw', Math.round(pw) + 'px'); now.big.style.setProperty('--fs', fit(c, bw - pw - 50, bh - (low ? 74 : 170), 34, 1.14, 800) + 'px'); }
      at(now.big, (w - bw) / 2, by, bw, bh); say.style.display = el(p).__say ? '' : 'none';
      var x0 = (w - cw * n - g * (n - 1) - (low ? 220 : 0)) / 2, d = '';
      now.order.forEach(function (p, i) {
        var e = el(p), hit = i === now.look, x = x0 + i * (cw + g);
        size(e, x, cy + (hit ? -4 : 0), cw, ch, true); e.classList.toggle('look', hit && !now.held); e.classList.toggle('held', hit && now.held);
        if (hit) e.setAttribute('aria-current', 'true'); else e.removeAttribute('aria-current');
        if (i) { var a = x - g, m = cy + ch / 2, r = g / 2 + 4; d += '<path d="M' + (a - 4) + ' ' + m + 'a' + r + ' ' + Math.min(11, r) + ' 0 1 0 ' + r * 2 + ' 0a' + r + ' ' + Math.min(11, r) + ' 0 1 0 ' + (-r * 2) + ' 0"/>'; }
      });
      now.links.setAttribute('width', w); now.links.setAttribute('height', h); now.links.innerHTML = d;
      var F = $('.kc-foot'); F.style.top = Math.round(low ? cy + ch / 2 - 29 : h - foot + 2) + 'px'; F.style.left = low ? Math.round(x0 + cw * n + g * (n - 1) + 24) + 'px' : ''; F.style.width = low ? '196px' : '';
      palAt((w + bw) / 2 - (tall ? 36 : 70), by + 10, Math.min(tall ? 66 : 92, top + 6));
    }
    /* after a miss: the tale in its own order, with its words */
    function layList(w, h, top, tall, ps) {
      var n = ps.length, g = tall ? 7 : 14, i, ch, cw;
      noPal();
      if (tall) { ch = Math.min((h - top - 8 - g * (n - 1)) / n, 130); cw = Math.min(w, 620); ps.forEach(function (p, i) { size(el(p), (w - cw) / 2, top + i * (ch + g), cw, ch); }); }
      else { cw = Math.min((w - g * (n - 1)) / n, 300); ch = Math.min(h - top - 12, cw * .75 + 84); ps.forEach(function (p, i) { size(el(p), (w - cw * n - g * (n - 1)) / 2 + i * (cw + g), top + Math.max(0, (h - top - ch) / 3), cw, ch); }); }
    }
    function layNext(w, h, top, tall, it) {
      var n = it.options.length, g = tall ? 10 : 24, cw, ch, y, i, x0, B0 = it.before, T = it.truth;
      if (now.settled) return layList(w, h, top, tall, [B0[0], B0[1], T]);
      cw = tall ? Math.min((w - g * 2) / 3, 230) : Math.min((w - g * 2) / 3, (h - top) * (h < 420 ? .85 : .5)); ch = Math.min(cw * .75 + (tall ? 56 : 58), (h - top) * (tall ? .32 : .47));
      x0 = (w - cw * 3 - g * 2) / 2; B0.forEach(function (p, i) { size(el(p), x0 + i * (cw + g), top, cw, ch); }); at(now.door, x0 + 2 * (cw + g), top, cw, ch);
      y = top + ch + (tall ? 18 : 28); var px = x0 + 3 * cw + 2 * g - 34;
      if (tall) { ch = Math.min((h - y - 8 - g * (n - 1)) / n, 230); cw = w < 560 ? w : Math.min(w, ch * 2.6); it.options.forEach(function (o, i) { size(el(o.panel), (w - cw) / 2, y + i * (ch + g), cw, ch); }); }
      else { cw = Math.min((w - g * (n - 1)) / n, (h - y - 10) * (h < 420 ? (n > 3 ? 1.45 : 2.3) : 1.3)); ch = h - y - 10; it.options.forEach(function (o, i) { size(el(o.panel), (w - cw * n - g * (n - 1)) / 2 + i * (cw + g), y, cw, ch); }); }
      palAt(px, top + 7, Math.min(tall ? 66 : 92, top + 4));
    }
    function layWho(w, h, top, tall, it) {
      var n = it.options.length, full = h - top - 8, talk, tw = Math.min(w, 860), fs, gy, gh, cw, fh, gw = Math.min(w, 1080), read = $('.kc-talk .kc-say') ? 56 : 0, i;
      talk = Math.max(84, Math.min(full * (now.settled ? .36 : .4), tall ? 250 : 210)); fs = fit('“' + it.line + '”', tw - 40 - read, talk - 26, tall ? 32 : 42, 1.14); talk = Math.min(talk, lines_('“' + it.line + '”', fs, tw - 40 - read) * fs * 1.14 + 34);
      now.talk.style.setProperty('--fs', fs + 'px'); at(now.talk, (w - tw) / 2, top, tw, talk);
      gy = top + talk + 34; gh = h - gy - 10; at(now.ground, (w - gw) / 2, gy - 22, gw, gh + 22);
      /* one row; or, where the ground is tall, one standing behind the others, and everybody bigger */
      var x0, spot = [], back = 0; cw = Math.min((gw - 16) / n, 300);
      if (gh > cw * 1.4 + (w < 700 ? 200 : 300) && tall) {
        back = n - 2; cw = (gw - 16) / 2; fh = Math.min((gh - 24) / 2, cw * 1.3 + 40); x0 = (w - cw * 2) / 2;
        for (i = 0; i < n; i++) spot.push(i < back ? { x: back === 1 ? (w - cw) / 2 : x0 + i * cw, y: gy + gh - fh * 2 - 16 } : { x: x0 + (i - back) * cw, y: gy + gh - fh - 8 });
      } else { fh = Math.min(gh - 6, cw * 1.36 + 44); x0 = (w - cw * n) / 2; for (i = 0; i < n; i++) spot.push({ x: x0 + i * cw, y: gy + gh - fh - 8 }); }
      var fn = Math.max(14, Math.min(24, Math.min.apply(null, it.options.map(function (o) { return fit(o.label, cw - 28, 24, 24, 1.05); }))));
      now.who.forEach(function (b, i) { b.style.setProperty('--fn', fn + 'px'); at(b, spot[i].x + 3, spot[i].y, cw - 6, fh); });
      if (now.settled) {
        var t = now.tail || (now.tail = (function () { var s = D.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'kc-tail'); s.setAttribute('aria-hidden', 'true'); root.appendChild(s); return s; }())), tx = spot[it.answer].x + cw / 2, ty = back && it.answer >= back ? top + talk + 26 : top + talk + 30, bx = Math.max((w - tw) / 2 + 50, Math.min((w + tw) / 2 - 50, tx + (tx < w / 2 ? 24 : -24)));
        t.setAttribute('width', w); t.setAttribute('height', h); t.innerHTML = '<path d="M' + (bx - 17) + ' ' + (top + talk - 6) + 'H' + (bx + 17) + 'L' + tx + ' ' + ty + 'Z"/>';
      }
      noPal();
    }
    function layMoral(w, h, top, tall, it) {
      var n = it.options.length, roof = 22, by = top + roof, full = now.settled, tf, th, bw, wh, y, i, low = h < 420 && w > 600 && !full, W0 = w; if (low) { tall = true; w = w * .46; }
      bw = tall ? Math.min(w - 12, 620) : Math.min(w - 40, 760); tf = fit(it.story.title, bw - 40, 54, tall ? 23 : 28, 1.08); th = lines_(it.story.title, tf, bw - 40) * tf * 1.08 + 12;
      wh = Math.min(((bw - 36) / 3) * .75, full && tall ? h - by - 34 - th : (h - top) * .3); if (low) by += (h - by - wh - 40 - th) / 2.6; if (full && tall) bw = Math.min(bw, wh * 4 + 36);
      var one = full && tall && KC.phase === 'right'; if (full && tall) by += Math.max(0, (h - by - wh - 28 - th - (one ? 130 : 0)) / 2);
      var W1 = boxAt((w - bw) / 2, by, bw, 3, wh, { h: th, f: tf }); it.panels.forEach(function (p, i) { size(el(p), W1[i].x, W1[i].y, W1[i].w, W1[i].h, true); });
      y = by + wh + 20 + th + (tall ? 18 : 28);
      palAt((w + bw) / 2 - (tall ? 40 : 70), by - roof + 9, full ? 0 : Math.min(tall ? 66 : 96, top + 6));
      now.opts.forEach(function (b, i) { b.style.display = full && tall && !(one && i === it.answer) ? 'none' : ''; b.classList.toggle('up', !tall); });
      if (one) { var ob = now.opts[it.answer]; cw = Math.min(w, 700); ob.style.setProperty('--fs', fit(it.options[it.answer].text, cw - 76, 84, 22, 1.22, 700) + 'px'); at(ob, (w - cw) / 2, y, cw, 112); }
      if (full && tall) return;
      var g = tall ? 11 : 20, cw, ch, fs;
      if (low) { y = top; w = W0 * .54 - 16; }
      if (tall) { cw = Math.min(w, 700); ch = Math.min((h - y - 8 - g * (n - 1)) / n, 150); fs = Math.min.apply(null, it.options.map(function (o) { return fit(o.text, cw - 76, ch - 14, 24, 1.22, 700); })); }
      else { cw = Math.min((w - g * (n - 1)) / n, 420); ch = Math.min(h - y - 10, 260); fs = Math.min.apply(null, it.options.map(function (o) { return fit(o.text, cw - 42, ch - 86 - (full ? 24 : 0), 27, 1.22, 700); })); }
      now.opts.forEach(function (b, i) { b.style.setProperty('--fs', fs + 'px'); if (tall) at(b, low ? W0 - cw : (w - cw) / 2, y + i * (ch + g), cw, ch); else at(b, (w - cw * n - g * (n - 1)) / 2 + i * (cw + g), y, cw, ch); });
    }
    function layShow(w, h) {
      var S = now.show, n = S.panels.length, g = w < 560 ? 6 : 14, cr = h > 330 ? 20 : 0, sw = Math.min((w - g * (n - 1)) / n, S.end ? 150 : 180, (h * .19) / .75), sh = sw * .75, ln = S.end ? 0 : (h < 420 ? 44 : 76), roof = 26, y;
      var ph = Math.min(h - roof - sh - ln - cr - 32, (w - 16) * .75), pw = ph * 1.3334; y = roof + Math.max(0, (h - roof - ph - sh - ln - cr - 32) / 2);
      at(S.frame, (w - pw) / 2, y, pw, ph);
      if (S.line) { var t = S.line.textContent; S.line.style.display = ln ? '' : 'none'; S.line.style.setProperty('--fs', fit(t, w - 24, ln - 8, Math.min(36, w * .075), 1.12) + 'px'); S.line.style.top = Math.round(y + ph + 12) + 'px'; S.line.style.height = ln + 'px'; }
      var x0 = (w - sw * n - g * (n - 1)) / 2, sy = y + ph + 18 + ln;
      S.panels.forEach(function (p, i) { var e = el(p); size(e, x0 + i * (sw + g), sy, sw, sh, true); e.classList.toggle('look', i === S.at && !S.end); e.style.opacity = i <= S.at || S.end ? '' : '.35'; });
      S.credit.style.display = cr ? '' : 'none'; S.credit.style.top = Math.round(sy + sh + 12) + 'px';
      noPal();
    }

    /* ----------------------------------------------------------- the box opens
       What a mended tale is for: the doors swing and the whole of it goes by, once, in order,
       and comes to rest on the app's own painting of it. A tap or a key goes straight there. */
    function openBox() {
      var it = now.item, all = board(it.story);
      KC.phase = 'open'; ST.mood('cheer'); hush(); only(all); dropAll(BITS);
      all.forEach(function (p) { put(p, { off: 1 }).style.opacity = ''; });
      var S = now.show = { panels: all, at: -1, end: false };
      S.frame = mk('kc-show', ROOF + '<div class="kc-screen"><div>' + picture(all[0].d) + '</div></div>' + DOORS); S.frame.setAttribute('aria-hidden', 'true');
      S.line = mk('kc-line', '', 'p'); S.line.setAttribute('role', 'status'); S.line.textContent = up(all[0].cap);
      S.credit = mk('kc-credit', 'A story box, after the painted kaavad of Rajasthan', 'p');
      lay();
      if (calm) { S.frame.classList.add('open'); endBox(); return; }
      later(140, function () { S.frame.classList.add('open'); });
      all.forEach(function (p, i) { later(420 + i * 780, function () { if (now.show !== S || S.end) return; S.at = i; if (i) screen(picture(p.d)); S.line.textContent = up(p.cap); sfx('tick'); lay(); }); });
      later(420 + all.length * 780 + 120, function () { if (now.show === S) endBox(); });
    }
    function screen(html) { var s = now.show.frame.querySelector('.kc-screen'), d = D.createElement('div'); d.innerHTML = html; s.appendChild(d); while (s.children.length > 2) s.firstChild.remove(); }
    function endBox() {
      var S = now.show, s = now.item.story, p = plate(s); if (S.end) return;
      S.end = true; S.at = S.panels.length; S.frame.classList.add('open'); if (p) screen('<img src="' + esc(p) + '" alt="">');
      KC.phase = 'right';
      ST.right({ src: KATHA, answer: s.title, teach: short(moralOf(s), 90), ms: calm ? 3400 : 3000 }, next); lay();
    }

    /* ----------------------------------------------------------- answering */
    function q(t) { return '“' + esc(up(t)) + '”'; }
    function hear(s, i) { var key = clipKey(s, i); return hasVoice(key) && !muted() ? '<br><button type="button" class="kc-hear" data-say="' + esc(key) + '">' + EAR + 'Hear that part</button>' : ''; }
    function lock() {
      var it = now.item, got = level === 1 ? now.slots : now.order;
      if (KC.phase !== 'ask' || it.kind !== 'order' || got.indexOf(null) >= 0) return;
      var ok = got.every(function (p, i) { return p === it.panels[i]; }); judge(ok);
      if (ok) return openBox();
      KC.phase = 'miss'; now.settled = true; hush(); dropAll(BITS);
      /* the first place the two orders part */
      for (var i = 0; got[i] === it.panels[i];) i++;
      it.panels.forEach(function (p, j) { put(p, { off: 1, n: j + 1, ok: j === i }); });
      ST.miss({ src: KATHA, answer: 'This is how it goes.', teachHTML: q(it.panels[i].cap) + ' comes before ' + q(got[i].cap) + '.' }, next); lay();
    }
    function choose(i) {
      var it = now.item; if (KC.phase !== 'ask' || !it.options || !it.options[i]) return;
      now.touched = true; now.settled = true; hush(); dropAll('.kc-hand,.kc-door');
      var ok = i === it.answer, o = it.options[it.answer], from = 'In “' + it.story.title + '”'; judge(ok); KC.phase = ok ? 'right' : 'miss';
      if (it.kind === 'next') {
        only(it.before.concat([it.truth])); it.before.forEach(function (p) { put(p, { off: 1 }); }); put(it.truth, { off: 1, ok: 1 });
        if (ok) ST.right({ src: KATHA, answer: up(o.text), teach: from }, next);
        else ST.miss({ src: KATHA, answer: up(o.text), teachHTML: esc(from) + '. The one you chose happens too — in “' + esc(it.options[i].panel.story.title) + '”.' }, next);
      } else if (it.kind === 'who') {
        now.who.forEach(function (b, j) { b.disabled = true; b.classList.add(j === it.answer ? 'ok' : 'dim'); });
        if (ok) ST.right({ src: KATHA, answer: o.label + ' said it', teach: from }, next);
        else ST.miss({ src: KATHA, answer: o.label + ' said it', teachHTML: esc(from) + '.' + hear(it.story, it.scene) }, next);
      } else {
        now.opts.forEach(function (b, j) { b.disabled = true; b.classList.add(j === it.answer ? 'ok' : 'dim'); var s = D.createElement('small'); s.textContent = it.options[j].title; if (j !== it.answer) b.querySelector('span').appendChild(s); });
        if (ok) ST.right({ src: KATHA, answer: it.story.title }, next);
        /* a long lesson is set a size smaller, so the card leaves the box standing */
        else ST.miss({ src: KATHA, answerHTML: o.text.length > 95 ? '<span style="font-size:.8em">' + esc(o.text) + '</span>' : esc(o.text), teachHTML: 'The one you chose is from “' + esc(it.options[i].title) + '”.' }, next);
      }
      lay();
    }
    /* L1: into the next empty window, or back out of the box */
    function pick(p) {
      if (KC.phase !== 'ask' || !p || !now.slots) return;
      now.touched = true; tap(); var s = now.slots.indexOf(p); if (s >= 0) now.slots[s] = null; else now.slots[now.slots.indexOf(null)] = p; tidy(s >= 0);
    }
    /* the last picture has only one window left: it goes in by itself — unless it was just taken out */
    function tidy(took) {
      var it = now.item, left = now.slots.filter(function (s) { return !s; }).length;
      if (left === 1 && !took) now.slots[now.slots.indexOf(null)] = it.start.filter(function (p) { return now.slots.indexOf(p) < 0; })[0];
      it.start.forEach(function (p) { var s = now.slots.indexOf(p); el(p).setAttribute('aria-label', up(p.cap) + (s >= 0 ? ', in window ' + (s + 1) : '')); });
      askBox(); lay();
      var b = $('[data-kc="lock"]'); if (b) b.focus({ preventScroll: true });
    }
    /* L2: look at one; move the one being looked at; or pick it up and tap where it goes */
    function lookAt(i) {
      now.look = i; var p = now.order[i], b = now.big; hush();
      b.querySelector('.kc-pic').innerHTML = picture(p.d); b.querySelector('.kc-cap').textContent = up(p.cap);
      b.querySelector('.kc-say').setAttribute('data-say', clipKey(p.story, p.i));
      b.querySelector('[data-mv="-1"]').disabled = !i; b.querySelector('[data-mv="1"]').disabled = i === now.order.length - 1;
    }
    function swap(a, b) { var o = now.order, t = o[a]; o[a] = o[b]; o[b] = t; tap(); }
    function move(d) { var a = now.look, b = a + d; if (KC.phase !== 'ask' || b < 0 || b >= now.order.length) return; now.touched = true; swap(a, b); lookAt(b); lay(); }
    function tapChain(p) {
      var i = now.order.indexOf(p); if (KC.phase !== 'ask' || i < 0) return; now.touched = true;
      if (now.held && i !== now.look) { swap(now.look, i); now.held = false; lookAt(i); }
      else if (i === now.look) { now.held = !now.held; tap(); }
      else { now.held = false; tap(); lookAt(i); }
      ask(now.held ? 'Now tap where it goes' : 'Mend the chain', now.item.retry ? 'One more go at this one' : ''); lay();
    }

    /* ------------------------------------------------------------- the hand */
    function onClick(e) {
      if (moved) { moved = false; e.stopPropagation(); return; }
      var t = e.target.closest ? e.target : null; if (!t) return;
      var s = t.closest('[data-say]'); if (s) { if (now) now.touched = true; play(s.getAttribute('data-say'), s); return; }
      if (!root.contains(t) || !now) return;
      if (KC.phase === 'open') { endBox(); return; }
      var b = t.closest('[data-kc]'); if (b) { b = b.getAttribute('data-kc'); if (b === 'lock') lock(); else if (b === 'read') { now.touched = true; readOut(now.item.line); } return; }
      if ((b = t.closest('[data-mv]'))) { move(+b.getAttribute('data-mv')); return; }
      if ((b = t.closest('[data-opt]'))) { choose(+b.getAttribute('data-opt')); return; }
      if ((b = t.closest('[data-pick]'))) { if (level === 1) pick(b.__p); else tapChain(b.__p); }
    }
    var drag = null, moved = false;
    function onDown(e) {
      if (KC.phase !== 'ask' || drag || (e.button && e.button > 0) || e.target.closest('.kc-say')) return;
      var c = e.target.closest('.kc-panel[data-drag]'); if (!c) return;
      drag = { el: c, id: e.pointerId, x: e.clientX, y: e.clientY, r: c.__r, on: false };
    }
    function targets() { var it = now.item; return it.kind === 'next' ? [now.door] : level === 1 ? now.wins : now.order.map(el); }
    function under(x, y) {
      var b = root.getBoundingClientRect(), best = null, bd = 1e9, px = x - b.left, py = y - b.top;
      targets().forEach(function (t, i) { if (t === drag.el) return; var r = t.__r, dx = Math.max(r.x - px, 0, px - r.x - r.w), dy = Math.max(r.y - py, 0, py - r.y - r.h), d = Math.sqrt(dx * dx + dy * dy); if (d < bd) { bd = d; best = i; } });
      return bd <= 16 ? best : null;
    }
    function onMove(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) { if (dx * dx + dy * dy < 64) return; drag.on = true; now.touched = true; drag.el.classList.add('lift'); }
      if (e.cancelable) e.preventDefault();
      drag.el.style.setProperty('--x', Math.round(drag.r.x + dx) + 'px'); drag.el.style.setProperty('--y', Math.round(drag.r.y + dy) + 'px');
      drag.over = under(e.clientX, e.clientY); targets().forEach(function (t, i) { t.classList.toggle('hot', i === drag.over); });
    }
    function onUp(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag, it = now.item, p = d.el.__p; if (!d.on) { drag = null; return; }
      moved = true; W.setTimeout(function () { moved = false; }, 60);
      var u = e.type === 'pointercancel' ? null : under(e.clientX, e.clientY); drag = null;
      d.el.classList.remove('lift'); targets().forEach(function (t) { t.classList.remove('hot'); });
      if (it.kind === 'next') { if (u != null) choose(+d.el.getAttribute('data-opt')); else lay(); return; }
      if (level === 1) {
        var s = now.slots.indexOf(p); tap();
        if (u == null) { if (s >= 0) now.slots[s] = null; } else { var was = now.slots[u]; now.slots[u] = p; if (s >= 0 && s !== u) now.slots[s] = was; }
        tidy(u == null); return;
      }
      var a = now.order.indexOf(p); now.held = false; if (u != null && u !== a) { swap(a, u); lookAt(u); } else lookAt(a); lay();
    }

    /* ------------------------------------------------------------- the keys */
    function onKey(e) {
      if (dead) return;
      if (!host.isConnected) { teardown(); return; }
      if (ST.busy() || e.metaKey || e.ctrlKey || e.altKey || !now) return;
      var key = e.key, ae = D.activeElement, act = ae && root.contains(ae) ? ae : null, d = /Right|Down/.test(key) ? 1 : -1;
      if (KC.phase === 'open') { if (/^(Enter| |Escape|Arrow)/.test(key)) { e.preventDefault(); endBox(); } return; }
      if (KC.phase !== 'ask') return;
      if (level === 2 && now.order) {
        if (/^[1-9]$/.test(key) && now.order[+key - 1]) { e.preventDefault(); now.held = false; now.touched = true; lookAt(+key - 1); lay(); focusOn(); return; }
        if (/^Arrow/.test(key)) { e.preventDefault(); if (now.held) move(d); else { now.touched = true; lookAt(Math.max(0, Math.min(now.order.length - 1, now.look + d))); lay(); } focusOn(); return; }
        if ((key === ' ' || key === 'Enter') && act && act.tagName === 'BUTTON') return;
        if (key === ' ') { e.preventDefault(); now.held = !now.held; now.touched = true; tap(); ask(now.held ? 'Now move it with the arrows' : 'Mend the chain'); lay(); focusOn(); return; }
        if (key === 'Enter') { e.preventDefault(); lock(); }
        return;
      }
      var all = [].slice.call(root.querySelectorAll('.kc-f:not([disabled])')), a = all.indexOf(act), picks = [].slice.call(root.querySelectorAll('[data-pick],[data-opt]'));
      if (/^[1-9]$/.test(key) && picks[+key - 1]) { e.preventDefault(); now.touched = true; if (level === 1) { var p = now.item.start[+key - 1]; if (p) pick(p); } else choose(+key - 1); return; }
      if (key === 'Backspace' && now.slots) { for (var i = now.slots.length - 1; i >= 0; i--) if (now.slots[i]) { e.preventDefault(); pick(now.slots[i]); break; } return; }
      if (/^Arrow/.test(key) && all.length) { e.preventDefault(); now.touched = true; all[a < 0 ? 0 : (a + d + all.length) % all.length].focus({ preventScroll: true }); return; }
      if ((key === 'Enter' || key === ' ') && act && act.tagName !== 'BUTTON' && act.classList.contains('kc-f')) { e.preventDefault(); act.click(); return; }
      if (key === 'Enter' && a < 0 && now.slots) { e.preventDefault(); lock(); }
    }
    function focusOn() { el(now.order[now.look]).focus({ preventScroll: true }); }

    on(host, 'click', onClick);
    on(root, 'pointerdown', onDown);
    on(W, 'pointermove', onMove, { passive: false });
    on(W, 'pointerup', onUp); on(W, 'pointercancel', onUp);
    on(D, 'keydown', onKey);
    ST.onRoom(function (r) { room = r; if (!dead) lay(); });
    show();

    function cleanup() { dead = true; hush(); offs.forEach(function (f) { try { f(); } catch (e) {} }); offs = []; timers.forEach(function (t) { W.clearTimeout(t); }); }
    function teardown() { finished = true; cleanup(); if (!opts.stage) ST.destroy(); }
    teardown.destroy = teardown;
    return teardown;
  }

  /* the data a round reads, loaded on demand when the host mounted this before its groups */
  function needs(groups, ready, eng) {
    var wrap = function (host, opts, done) {
      if (ready() || !W.IND_LOAD) return eng(host, opts, done);
      var td = null, gone = false;
      host.innerHTML = '<p role="status" style="text-align:center;padding:40px 0;font-size:17px;color:var(--gi,var(--text))">Opening…</p>';
      var go = function () { if (!gone && host.isConnected) td = eng(host, opts, done); };
      W.IND_LOAD(groups).then(go, go);
      var t = function () { gone = true; if (typeof td === 'function') td(); };
      t.destroy = t;
      return t;
    };
    return wrap;
  }

  var REG = {
    id: 'katha', name: 'Katha Chain', sub: 'put a tale back together, and find its lesson',
    blurb: 'Panchatantra, Jataka, Tenali and Birbal: put the pictures in order, guess what happens next, and pick the lesson.',
    icon: 'book', minutes: 4, tag: 'Kahani', c: '#a5262c', c2: '#e2a93b',
    how: 'Put the pictures of a tale in order. When it is right, the story box opens.',
    practised: 'Reading a story closely: its order, who says what, and its lesson.',
    teaches: true, review: true,
    /* OPENED BY THE OWNER BEFORE REVIEW (9 Oct 2026): still unsigned, open to every child */
    open: { to: 'everyone', by: 'owner', on: '2026-10-09', who: 'a reviewer of the tales',
      why: 'Owner, 9 Oct 2026: \u201copen them all to everyone now, like the gita\u201d \u2014 the publisher\u2019s decision, never a reviewer\u2019s sign-off.' },
    levels: ['fill the story box', 'mend the chain', 'what happens next', 'who said it', 'the lesson'],
    /* the long count: tales put back together */
    set: { of: function () { return tales().length; }, noun: 'tales put back together' },
    engine: needs(['content', 'voice'], function () { return !!(W.IND_STORIES && W.IND_NEETI_STORIES && W.IND_KATHA_CHAIN); }, engine)
  };
  REG.__short = function (t) { return short(t, 150); };
  REG.engine.tales = tales; REG.engine.build = build; REG.engine.lines = lines; REG.engine.beats = beats; REG.engine.board = board; REG.engine.picture = picture; REG.engine.canDraw = function (n) { return !!(PIC[n] || FOLK[n] || BIRD[n] || BEAST[n] || THING[n]); }; REG.engine.grounds = Object.keys(GROUND); REG.engine.sprites = PIC;
  W.IND_GAMES = W.IND_GAMES || [];
  W.IND_GAMES.push(REG);
})();
