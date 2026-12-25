#!/usr/bin/env node
/* Files that are in app/ but are never requested by the app, so tools/deploy.sh leaves them off
   the live site (the repo keeps them). GitHub Pages stops at 1 GB published (owner, 4 Oct 2026:
   "where can we reduce size?"), and the first thing to go is what nobody can ever download.

   TODAY: the long game's old city board. Since 25 Dec 2026 every city of Sabhyata is drawn by the
   short game's painter (nagar-town.js, docs/35 §9), so the board's tiles (art/kit) and
   the painted plates (art/sabhyata/dio) are loaded by nobody — except the few single
   pictures other games name in full (a cow, a boat, a teacher). The rule reads the app itself: a
   picture is left off only when no script or page that IS published says its path, and nothing is
   left off at all if index.html loads the old board again.

   node tools/unpublished.js          paths relative to app/, one per line
   node tools/unpublished.js --sum    how many, how big */
'use strict';
const fs = require('fs'), path = require('path');
const APP = path.join(__dirname, '..', 'app');
const BOARD = ['kit.js', 'kit-demo.html', 'city-kit-data.js', 'data-kit-cities.js', 'data-kit-build.js', 'data-plates.js',
  'kit-art-manifest.js', 'kit-svg-manifest.js', 'kit-tile-manifest.js', 'kit-ground-manifest.js', 'sabhyata-dio-manifest.js'];
const walk = d => fs.existsSync(path.join(APP, d)) ? fs.readdirSync(path.join(APP, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]) : [];

function list() {
  const off = BOARD.filter(f => fs.existsSync(path.join(APP, f)));
  const html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');
  if (off.some(f => html.includes('"' + f + '"') || html.includes('"' + f + '?'))) return [];
  const text = fs.readdirSync(APP).filter(f => /\.(js|html|css|webmanifest|json)$/.test(f) && !off.includes(f) && !/^sw-precache/.test(f))
    .map(f => fs.readFileSync(path.join(APP, f), 'utf8')).join('\n');
  const named = new Set(text.match(/art\/(?:kit|sabhyata\/dio)\/[\w./-]+/g) || []);
  /* a path put together in code ('art/kit/' + id) could be anything: then the folder stays whole */
  const built = d => new RegExp("['\"`]" + d.replace('/', '\\/') + "\\/['\"`$]").test(text);
  /* PICTURES ONLY. The board's own scripts sit at the top of the live site, beside the Schedule app's
     files, and deploy.sh refuses to take any top-level name away because it cannot tell whose it was.
     That guard is worth more than eleven small files nobody loads, so they stay published. */
  return [].concat(...['art/kit', 'art/sabhyata/dio'].map(d => built(d) ? [] : walk(d).filter(f => !named.has(f)))).sort();
}
module.exports = { list };

if (require.main === module) {
  const l = list();
  if (process.argv.includes('--sum')) {
    const b = l.reduce((a, p) => a + fs.statSync(path.join(APP, p)).size, 0);
    console.log(l.length + ' files, ' + (b / 1e6).toFixed(1) + ' MB left off the live site');
  } else process.stdout.write(l.join('\n') + (l.length ? '\n' : ''));
}
