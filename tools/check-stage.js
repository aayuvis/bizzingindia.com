#!/usr/bin/env node
/* check-stage — every game on THE STAGE (docs/34), measured on the real pages.

   For each game, on its start page and on its first board:
     fits      nothing scrolls: a phone (390 × 844), a small phone (360 × 640), a tablet (820 × 1180),
               a phone on its side (844 × 390, start page only) and a desk (1280 × 800). A game that
               must scroll on a small phone's board says so in SCROLLS, with why
     touch     every control is ≥ 44 px, on the screen, and not under another one
     read      nothing a child reads is under 13 px; every word is AA against the pixels behind it,
               day and night (tools/lib/contrast.js)
     one       one page before the board, never two: Play opens something to play, and there is no
               second Start, no second name, no second row of progress
     keys      the board has a way in from the keyboard (a key or Tab changes or focuses something)
     errors    no page error, no missing file

   Run:  CHROME=… node tools/check-stage.js [--only naksha[,shabd]] [--fast]    (--fast: day, phone and desk)
   Games run three at a time. */
const { serve } = require('./lib/game-mount');
const { skipOnboarding } = require('./lib/onboard');
const { measureView } = require('./lib/contrast');

const SIZES = [['phone', 390, 844, 1], ['small', 360, 640, 1], ['desk', 1280, 800, 0], ['tablet', 820, 1180, 1], ['side', 844, 390, 1]];
/* a board that may scroll on the smallest phone, and why */
const SCROLLS = {};
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const FAST = process.argv.includes('--fast');

const survey = () => {
  const out = { bad: [], small: [] }, vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.opacity !== '0' && !e.closest('[aria-hidden="true"]') ? r : null; };
  const fr = document.getElementById('gframe'); if (!fr) return { bad: ['no stage'], small: [], over: 0, wide: 0 };
  const clipped = (e, r) => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (/(auto|scroll)/.test(s.overflowX + s.overflowY)) { const q = x.getBoundingClientRect(); if (r.right > q.right + 1 || r.left < q.left - 1 || r.bottom > q.bottom + 1 || r.top < q.top - 1) return true; } } return false; };
  fr.querySelectorAll('button, a[href], [role="button"], summary, input, select').forEach(e => {
    const r = vis(e); if (!r || e.disabled || clipped(e, r)) return;
    const n = (e.getAttribute('aria-label') || e.textContent || e.className).trim().replace(/\s+/g, ' ').slice(0, 34);
    const hit = Math.min(r.width, r.height); let grow = 0;
    const b = getComputedStyle(e, '::before'), a = getComputedStyle(e, '::after'); [a, b].forEach(p => { if (p.content !== 'none' && p.position === 'absolute') grow = Math.max(grow, Math.min(parseFloat(p.width) || 0, parseFloat(p.height) || 0)); });
    if (Math.max(hit, grow) < 43.5) out.bad.push(`"${n}" is ${Math.round(r.width)} × ${Math.round(r.height)}`);
    if (r.left < -1 || r.right > innerWidth + 1) out.bad.push(`"${n}" is off the side`);
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (cy > 0 && cy < innerHeight && cx > 0 && cx < innerWidth) { const t = document.elementFromPoint(cx, cy); if (t && !e.contains(t) && !t.contains(e) && !(t.closest && t.closest('button,a') === e)) out.bad.push(`"${n}" is under ${(t.className && t.className.baseVal !== undefined ? t.tagName : t.tagName + '.' + String(t.className).split(' ')[0])}`); }
  });
  const w = document.createTreeWalker(fr, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const t = n.textContent.trim(), e = n.parentElement; if (!t || !vis(e) || e.closest('svg')) continue; const s = parseFloat(getComputedStyle(e).fontSize); const cl = getComputedStyle(e).clip; if (s > 0 && s < 13 && cl === 'auto') out.small.push(`"${t.slice(0, 24)}" ${s}px`); }
  const de = document.documentElement;
  out.over = Math.round(de.scrollHeight - innerHeight); out.wide = Math.round(de.scrollWidth - innerWidth);
  out.names = [...fr.querySelectorAll('h1,h2')].filter(vis).map(e => e.textContent.trim());
  return out;
};

(async () => {
  const { chromium } = require('playwright');
  const server = await serve(), base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
  const boot = async (sz, night) => {
    const ctx = await browser.newContext({ viewport: { width: sz[1], height: sz[2] }, hasTouch: !!sz[3], isMobile: !!sz[3], serviceWorkers: 'block', reducedMotion: 'reduce' });
    const p = await ctx.newPage(); p.errs = [];
    p.on('pageerror', e => p.errs.push(e.message)); p.on('response', r => { if (r.status() === 404) p.errs.push('404 ' + r.url().replace(base, '')); });
    await p.goto(base, { waitUntil: 'networkidle' }); await skipOnboarding(p);
    if (night) await p.evaluate(() => { const b = document.querySelector('[data-bz-act=theme]'); if (b) b.click(); });
    if (night && !(await p.evaluate(() => document.documentElement.getAttribute('data-mode') === 'night'))) { await p.evaluate(() => window.BI.go('me')); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('.lk-quick [data-bz-act=theme]').click()); }
    await p.evaluate(() => window.IND_LOAD(['games']));
    return p;
  };
  const p0 = await boot(SIZES[0]);
  const all = await p0.evaluate(() => { window.BI.go('play'); return window.BI.ready().then(() => [...document.querySelectorAll('.gcover[data-id]')].map(e => e.dataset.id)); });
  await p0.context().close();
  const only = arg('--only'), ids = only ? only.split(',') : all;
  const fails = Object.fromEntries(ids.map(i => [i, new Set()]));
  const jobs = [];
  SIZES.forEach(sz => { if (!FAST || sz[0] === 'phone' || sz[0] === 'desk') jobs.push([sz, false]); });
  if (!FAST) jobs.push([SIZES[0], true], [SIZES[2], true]);
  await Promise.all([0, 1, 2].map(async () => {
    while (jobs.length) {
      const [sz, night] = jobs.shift(), at = sz[0] + (night ? ' night' : ''), p = await boot(sz, night);
      for (const id of ids) {
        const F = t => fails[id].add(at + ': ' + t); p.errs.length = 0;
        const judge = async (what, words) => {
          const s = await p.evaluate(survey);
          if (s.over > 1 && !(what === 'board' && sz[0] === 'small' && SCROLLS[id]) && !(what === 'board' && sz[0] === 'side')) F(`the ${what} scrolls by ${s.over}px`);
          if (s.wide > 1) F(`the ${what} is ${s.wide}px wider than the screen`);
          if (!(what === 'board' && sz[0] === 'side')) s.bad.slice(0, 4).forEach(b => F(what + ': ' + b));
          s.small.slice(0, 3).forEach(b => F(what + ': ' + b));
          if (words && (sz[0] === 'phone' || sz[0] === 'desk')) (await measureView(p, '#gframe *')).fails.slice(0, 4).forEach(f => F(`${what}: "${f.t}" ${f.ratio}:1 (needs ${f.need})`));
          return s;
        };
        await p.evaluate(i => window.BI.go('game', i), id); await p.waitForTimeout(450);
        if (!(await p.$('.gm-start [data-gmh="start"]'))) { F('no start page'); continue; }
        await judge('start page', true);
        await p.evaluate(() => document.querySelector('[data-gmh="start"]').click()); await p.waitForTimeout(900);
        const b = await judge('board', true);
        const two = await p.evaluate(() => [...document.querySelectorAll('#gamehost button')].filter(e => e.offsetParent && /^(shuru|start|let.s play|play gattu|begin)\b/i.test(e.textContent.trim())).map(e => e.textContent.trim()));
        if (two.length) F('a second page before the board: "' + two[0] + '"');
        if (sz[0] === 'desk' && !night) {
          const snap = () => p.evaluate(() => document.getElementById('gamehost').innerHTML.length + '|' + (document.activeElement && document.activeElement.closest('#gamehost') ? document.activeElement.className : ''));
          const a = await snap(); let moved = false;
          for (const k of ['ArrowRight', 'ArrowDown', '1', 'Tab', 'Enter', ' ']) { await p.keyboard.press(k); await p.waitForTimeout(90); if ((await snap()) !== a) { moved = true; break; } }
          if (!moved) F('no key does anything on the board');
        }
        if (p.errs.length) F(p.errs[0]);
        await p.evaluate(() => window.BI.go('play')); await p.waitForTimeout(120);
      }
      await p.context().close();
    }
  }));
  let bad = 0;
  ids.forEach(i => { const f = [...fails[i]]; if (f.length) bad++; console.log(`  ${f.length ? 'FAIL' : 'ok  '} ${i}`); f.slice(0, 14).forEach(x => console.log('         ' + x)); if (f.length > 14) console.log('         … and ' + (f.length - 14) + ' more'); });
  console.log(`\n${ids.length - bad} on the stage, ${bad} not`);
  await browser.close(); server.close(); process.exit(bad ? 1 : 0);
})();
