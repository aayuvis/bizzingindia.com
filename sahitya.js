/* Bizzing India — Sahitya and Kavita: the works, as a course reads them.

   The two literature courses (Indian Literature, Indian Poetry — data-paath-sahitya.js) are laid over
   two sourced shelves, data-sahitya.js (stories, plays, novels, memoirs) and data-kavita.js (poems).
   This file is the one place that turns a row of either into what Paathshala shows: a card in a stop,
   a banner's words, a card in the take-home pack. It writes no words of its own about a work — every
   line on a card is the work's own record — and it never quotes anything the record has not fetched.

   TWO KINDS OF REFERENCE, read by paath.js before it asks the host:
     kv   a work: its original in its own script and face, a public-domain English (the author's own,
          or a translation published before 1930 by somebody who died before 1965), or — where there
          is no such English — the app's plain words about it, labelled so and never set as a quote
     lk   a writer: who, when, what, from cited sources (Itihaas); a writer still in copyright is here
          as exactly that and nothing more, with no line of their work

   A PICTURE ONLY WHEN ONE WAS MADE FOR IT. tools/gen-sahitya-art.py writes sahitya-art-manifest.js; a
   work or writer listed there has a painting at art/sahitya/<id>.jpg. Until then a card is
   typographic — the work's opening words in its own script — which is the content, not a stand-in.
   A writer the app already draws (Tagore, Sarojini Naidu, Gandhi) wears that drawing. */
(function (W, D) {
  'use strict';

  var FORM = { poem: 'A poem', story: 'A story', play: 'From a play', novel: 'From a novel',
               memoir: 'From a memoir', song: 'A song', saying: 'Sayings', tales: 'From a book of tales' };

  function shelves() { return [W.IND_SAHITYA || {}, W.IND_KAVITA || {}]; }
  function find(key, id) {
    var f = null;
    shelves().forEach(function (s) { (s[key] || []).forEach(function (x) { if (x.id === id) f = x; }); });
    return f;
  }
  function work(id) { return find('works', id); }
  function author(id) { return find('authors', id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* a painting names its tradition and region wherever it is captioned (docs/05) */
  function credit(id) { var c = (W.IND_SAHITYA_ART_CREDIT || {})[id]; return c ? ' — painted in the ' + c + ' style' : ''; }
  function painted(id) {
    return (W.IND_SAHITYA_ART || []).indexOf(id) >= 0 ? 'art/sahitya/' + id + '.jpg' : null;
  }
  /* the drawing the app already has of a real person, at the size a card wants */
  function face(av, n) {
    if (!av) return '';
    if (W.IND_AV_WEBP && W.IND_AV_WEBP.indexOf(av) >= 0)
      return '<img src="art/av/' + (n <= 96 ? 'sm/' : '') + av + '.webp" width="' + n + '" height="' + n +
        '" alt="" loading="lazy" decoding="async">';
    return W.IND_AVATAR ? W.IND_AVATAR(av, n) : '';
  }
  /* the first words of the original, cut at a word, for a plate and a banner */
  function opening(t, max) {
    var line = String(t || '').split('\n')[0].replace(/[।॥|,;:—–-]+\s*$/, '').trim();
    max = max || 26;
    if (line.length <= max) return line;
    var w = line.split(/\s+/), o = w[0];
    for (var i = 1; i < w.length && (o + ' ' + w[i]).length <= max; i++) o += ' ' + w[i];
    return o + '…';
  }
  function byline(x, a) {
    return (a ? a.name : '') + (x.language ? ' · ' + x.language : '') + (x.year ? ' · ' + x.year : '');
  }
  /* who put it into English, said the way a book's title page says it */
  function enCredit(x, a) {
    var s = x.enSource || {};
    if (!x.en) return '';
    if (s.ownEnglish) return (a ? a.name + '’s own English' : 'The author’s own English') + ', ' + s.title + ' (' + s.published + ').';
    return 'Translated by ' + s.translator + ', ' + s.title + ' (' + s.published + ').';
  }

  function look(kind, id) {
    if (kind === 'kv') {
      var x = work(id); if (!x) return null;
      var a = author(x.author), art = painted(x.id);
      return { name: x.title, sub: byline(x, a), art: art, face: '', alts: [],
               script: opening(x.original), lang: x.lang || '', cap: art ? x.title + credit(x.id) : '' };
    }
    if (kind === 'lk') {
      var y = author(id); if (!y) return null;
      var art2 = painted(y.id);
      return { name: y.name, sub: y.when || '', art: art2, face: art2 ? '' : face(y.avatar, 56), alts: [],
               script: y.nameOrig || '', lang: y.lang || '', cap: art2 ? y.name : '' };
    }
    return null;
  }

  function card(kind, id) {
    if (kind === 'kv') {
      var x = work(id); if (!x) return null;
      var a = author(x.author);
      var c = { kind: 'kv', kindLabel: FORM[x.form] || 'A work', cls: 'kv', title: x.title,
                sub: byline(x, a), art: painted(x.id), face: '', script: x.original, lang: x.lang || '',
                plate: { t: opening(x.original), lang: x.lang || '' }, extra: x.roman || '',
                body: x.en || x.gloss || '', audio: '', deep: null, clue: x.clue || '' };
      /* where the English came from, on the card — a sheet of words with no name on it is the
         uncredited thing docs/05 forbids. The app's own words say they are the app's. */
      c.note = x.en ? enCredit(x, a)
        : 'In plain words — written for this app from the ' + x.language + ', not a translation, and not yet ' +
          'checked by somebody who reads ' + x.language + '. Ask somebody at home who does.';
      /* the Sanskrit is Wikisource's, letter for letter, typos and all — and no Sanskrit reader has
         checked it yet; the card says so, as every Gita page does (19 Dec 2026) */
      if (x.lang === 'sa') c.note += ' The Sanskrit is copied exactly as Wikisource prints it, and a Sanskrit reader has not checked it yet.';
      if (x.story) c.deep = { v: 'story', arg: x.story, label: 'Read the story the app tells about this' };
      return c;
    }
    if (kind === 'lk') {
      var y = author(id); if (!y) return null;
      var art = painted(y.id);
      /* the name in its own script is the plate; it is not printed a second time under the heading */
      var d = { kind: 'lk', kindLabel: 'A writer', cls: 'kv lk',
                title: y.name, sub: (y.language || '') + (y.when ? ' · ' + y.when : ''), art: art,
                face: art ? '' : face(y.avatar, 140), script: '', lang: y.lang || '',
                plate: y.nameOrig ? { t: y.nameOrig, lang: y.lang || '' } : null,
                extra: '', body: y.life || '', audio: '', deep: null, clue: '' };
      d.note = y.copyright
        ? 'Their words are still in copyright, so this app shows none of them — only who they are. A library has their books.'
        : 'What we know about their life, and where it is written down, is in the sources at the foot of the course.';
      if (y.story) d.deep = { v: 'story', arg: y.story, label: 'Read the story the app tells about them' };
      return d;
    }
    return null;
  }

  /* THE TAKE-HOME PACK'S POEM CARDS. Each carries its original in its own script (the lang decides the
     face, as everywhere), its English, and where both came from, because paper cannot be tapped for a
     source. Built from the records at print time, so a card cannot drift from the work. */
  function packCards(ids) {
    return ids.map(function (id) {
      var x = work(id); if (!x) return '';
      var a = author(x.author);
      return '<div class="pk-verse pk-kv" data-kv="' + esc(x.id) + '">' +
        '<p class="pk-sa"' + (x.lang ? ' lang="' + esc(x.lang) + '"' : '') + '>' + esc(x.original) + '</p>' +
        (x.roman ? '<p class="pk-tr">' + esc(x.roman) + '</p>' : '') +
        '<p class="pk-en">' + esc(x.en || x.gloss || '') + '</p>' +
        '<p class="pk-at">' + esc(x.title + ' — ' + byline(x, a)) + '. ' +
          esc(x.en ? enCredit(x, a) : 'The English is the app’s plain words, not a translation.') + ' ' +
          esc((x.originalSource || {}).title || '') + '.</p></div>';
    }).filter(Boolean).join('');
  }

  var CSS = '.pl-card.kv .pl-script{font-size:19px;line-height:1.8;margin:2px 0 10px}' +
    '.pl-card.kv .pl-text{white-space:pre-line}' +
    '.pl-card.kv .pl-plate.words span{font-size:clamp(26px,5.2vw,40px)}' +
    /* Nastaliq stacks its letters down and to the left: it needs far more line than Devanagari does */
    '.pl-card.kv .pl-script:lang(ur){text-align:right;line-height:2.6}' +
    '.pk-kv .pk-sa:lang(ur){line-height:2.6;text-align:right}' +
    '.pk-kv .pk-sa{white-space:pre-line}.pk-kv .pk-en{white-space:pre-line}';
  function styles() {
    if (!D || D.getElementById('kv-css')) return;
    var s = D.createElement('style'); s.id = 'kv-css'; s.textContent = CSS; D.head.appendChild(s);
  }
  if (D && D.head) styles();

  W.IND_SAHITYA_UI = { look: look, card: card, packCards: packCards, work: work, author: author, opening: opening };
})(window, typeof document !== 'undefined' ? document : null);
