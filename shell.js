/* shell.js — THE SHELL (docs/33). Five tabs, one page at a time.

   Owner, 24 Dec 2026: "look at bizzingpath and new bizzing bee and make overall ui change". The new Bee
   put away the top bar, the ☰ drawer and the second row of tabs, and so does India:

     Today · India · Learn · Play · Me     a bar under the thumb on a phone, a rail on the left on a desk
     the corner                            coins, search and the child's face — on the five tab pages (phone),
                                           at the foot of the rail with night and grown-ups (desk)
     everything else                       a page with its own way back; a page where the child is DOING one
                                           thing (a story, a lesson, a game, a verse, the day's cards) has
                                           no tabs at all, so the thing has the whole screen (`focus`)

   What ☰ held has a door: Me lists the Collection, the Shop, the worlds, Settings, Grown-ups, Help, Privacy
   and the Hive; Learn holds the languages, the stories and Moral Science; Today holds the day's cards.

   Every part the checks and the app look for keeps its data-bz name from the family shell (tab, tabbar,
   coins, theme, lock, kid, hive, search, content), and the buttons answer to data-bz-act, bound once. The
   app/family/ copy of the old shell is Bizzing_Schedule's and is no longer loaded here. */
(function () {
  'use strict';
  var HIVE = 'https://aayuvis.github.io/Bizzing_Schedule/';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* solid when it is where you are, a line when it is not: a tab is told by shape as well as colour */
  var P = {
    today: ['<path d="M4 11.2 12 4l8 7.2V19a1.6 1.6 0 0 1-1.6 1.6h-3.6v-5.4H9.2v5.4H5.6A1.6 1.6 0 0 1 4 19Z"/>', 1],
    map: ['<path d="M3.6 6.6 9 4l6 2.6 5.4-2.4v13.2L15 20l-6-2.6-5.4 2.4Z"/><path class="cut" d="M9 4v13.4M15 6.6V20"/>', 1],
    learn: ['<path d="M2.6 9.2 12 4.6l9.4 4.6L12 13.8Z"/><path d="M6.4 11.4v4.8c1.6 1.5 3.6 2.2 5.6 2.2s4-.7 5.6-2.2v-4.8L12 14.2Z"/>', 1],
    play: ['<path d="M7 7h10a5 5 0 0 1 4.9 6l-.6 2.9a2.7 2.7 0 0 1-4.6 1.3L14.9 15H9.1l-1.8 2.2a2.7 2.7 0 0 1-4.6-1.3L2.1 13A5 5 0 0 1 7 7Z"/><path class="cut" d="M8 9.6v3.2M6.4 11.2h3.2M15.6 10h.01M17.6 12h.01"/>', 1],
    me: ['<circle cx="12" cy="8.2" r="4.2"/><path d="M4.4 20.4a7.6 7.6 0 0 1 15.2 0Z"/>', 1],
    search: ['<circle cx="11" cy="11" r="6.4"/><path d="m16 16 4.4 4.4"/>'],
    sun: ['<circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M5.4 5.4 7 7M17 17l1.6 1.6M2.6 12h2.2M19.2 12h2.2M5.4 18.6 7 17M17 7l1.6-1.6"/>'],
    moon: ['<path d="M20 14.4A8.2 8.2 0 0 1 9.6 4a8.2 8.2 0 1 0 10.4 10.4Z"/>'],
    lock: ['<rect x="5" y="10.6" width="14" height="9.8" rx="2.6"/><path d="M8.4 10.6V7.9a3.6 3.6 0 0 1 7.2 0v2.7"/>'],
    coin: ['<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="4.6"/>'],
    hive: ['<path d="M12 2.8 20 7.4v9.2l-8 4.6-8-4.6V7.4Z"/><path d="M12 8.4 15.2 10.2v3.6L12 15.6l-3.2-1.8v-3.6Z"/>'],
    x: ['<path d="M6 6l12 12M18 6 6 18"/>']
  };
  function icon(n, size, on) {
    var p = P[n] || P.today;
    return '<svg class="lk-ic' + (on && p[1] ? ' solid' : '') + '" viewBox="0 0 24 24" width="' + (size || 24) + '" height="' + (size || 24) +
      '" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p[0] + '</svg>';
  }
  var KIND = { home: 'today', map: 'map', paath: 'learn', khel: 'play', me: 'me' };

  function tabs(o, bz) {
    return o.tabs.map(function (t) {
      var on = t.id === o.active;
      return '<a class="lk-tab" ' + 'data-bz="tab" ' + 'data-v="' + esc(t.id) + '" href="' + esc(t.href) + '"' + (on ? ' aria-current="page"' : '') + '>' +
        icon(KIND[t.id], bz ? 26 : 27, on) + '<span>' + esc(t.label) + '</span></a>';
    }).join('');
  }
  function shell(o) {
    var face = o.kid && o.kid.avatar ? '<img src="' + esc(o.kid.avatar) + '" alt="" width="44" height="44">' : '';
    return '<aside class="lk-rail" data-bz="rail"><a class="lk-brand" data-bz="brand" href="#/home" aria-label="Bizzing ' + esc(o.name) + ' — Today">' +
        '<img src="' + esc(o.mascot) + '" alt="" width="44" height="44"><span>Bizzing <b>' + esc(o.name) + '</b></span></a>' +
        '<nav class="lk-tabs" data-bz="tabs" aria-label="Main">' + tabs(o, true) + '</nav></aside>' +
      '<div class="lk-acts" data-bz="header" role="group" aria-label="Your things">' +
        '<button class="lk-coins" data-bz="coins" data-bz-act="coins" aria-label="' + (o.coins || 0) + ' Bizzing coins — where they came from">' + icon('coin', 22) + '<span>' + (o.coins || 0) + '</span></button>' +
        '<button class="lk-ib lk-desk" data-bz="theme" data-bz-act="theme" aria-label="' + (o.dark ? 'Day colours' : 'Night colours') + '">' + icon(o.dark ? 'sun' : 'moon') + '</button>' +
        '<button class="lk-ib lk-desk" data-bz="lock" data-bz-act="lock" aria-label="Grown-ups (needs the PIN)">' + icon('lock') + '</button>' +
        '<a class="lk-ib" data-bz="search" href="#/search" aria-label="Search">' + icon('search') + '</a>' +
        '<button class="lk-kid" data-bz="kid" data-bz-act="kid" aria-label="' + esc((o.kid && o.kid.name) || 'Child') + ' — your menu, and who is playing">' + face + '</button>' +
      '</div>' +
      '<main class="lk-main" data-bz="content" id="main" tabindex="-1">' + (o.content || '') + '</main>' +
      '<nav class="lk-bar" data-bz="tabbar" aria-label="Main">' + tabs(o, false) + '</nav>';
  }

  /* ------------------------------------------------------------- the parts of a tab page */
  /* a tab page opens with its name, big; the second line is the page's own words for itself */
  function head(o) {
    return '<header class="lk-head" data-bz="phead">' + '<h1>' + esc(o.title) + '</h1>' + (o.tag ? '<p class="lk-tag">' + o.tag + '</p>' : '') + '</header>';
  }
  /* two to four rooms of one tab, as pills under its name; the one you are in is filled */
  function rooms(list, active, label) {
    return '<nav class="lk-rooms" data-bz="subnav" aria-label="' + esc(label) + '">' + list.map(function (r) {
      return '<a class="lk-room" href="' + esc(r.href) + '"' + (r.id === active ? ' aria-current="page"' : '') + '>' + esc(r.label) + '</a>'; }).join('') + '</nav>';
  }
  function meter(pct) { return '<span class="lk-meter" aria-hidden="true"><i style="width:' + Math.max(0, Math.min(100, pct || 0)) + '%"></i></span>'; }
  function stat(n, label, href) {
    var t = href ? 'a' : 'div';
    return '<' + t + ' class="lk-stat"' + (href ? ' href="' + esc(href) + '"' : '') + '><b>' + esc(n) + '</b><span>' + esc(label) + '</span></' + t + '>';
  }
  var GO = '<svg class="lk-go" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg>';
  /* a line in a list of doors: a picture or an icon, its name, one quiet line, and the whole row is the button */
  function row(o) {
    var t = o.href ? 'a' : 'button';
    return '<' + t + ' class="lk-row"' + (o.href ? ' href="' + esc(o.href) + '"' : '') + (o.attrs || '') + '>' +
      '<span class="lk-ric">' + (o.icon || '') + '</span><span class="lk-rt"><b>' + esc(o.label) + '</b>' + (o.sub ? '<span>' + esc(o.sub) + '</span>' : '') + '</span>' +
      GO + '</' + t + '>';
  }

  /* ------------------------------------------------------------- one set of listeners, once */
  var bound = null;
  function bind(on) {
    if (bound) { bound = on; return; }
    bound = on;
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-bz-act]'); if (!t) return;
      var a = t.getAttribute('data-bz-act'), f = bound['on' + a.charAt(0).toUpperCase() + a.slice(1)];
      if (f) { e.preventDefault(); f(e); }
    });
  }

  /* ------------------------------------------------------------- THE DECK: cards turned one at a time
     The strip scrolls sideways and stops on a card, so a finger, a trackpad, the arrow keys and the two buttons
     all do the same thing and nothing has to be caught. `at` is told which card is on screen. */
  function deck(strip, on) {
    var cards = strip.children, cur = -1, tick = 0, off = false;
    function at() { return Math.max(0, Math.min(cards.length - 1, Math.round(strip.scrollLeft / Math.max(1, strip.clientWidth)))); }
    function tell() { tick = 0; var i = at(); if (off || i === cur) return; cur = i; on.at(i, cards[i]); }
    function scroll() { if (!tick) tick = requestAnimationFrame(tell); }
    function to(i, still) {
      i = Math.max(0, Math.min(cards.length - 1, i));
      strip.scrollTo({ left: i * strip.clientWidth, behavior: still || on.still ? 'auto' : 'smooth' });
    }
    function key(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); to(at() + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); to(at() - 1); }
    }
    function size() { to(Math.max(0, cur), true); }
    strip.addEventListener('scroll', scroll, { passive: true }); document.addEventListener('keydown', key); window.addEventListener('resize', size);
    return { to: to, at: at, tell: tell,
      off: function () { off = true; strip.removeEventListener('scroll', scroll); document.removeEventListener('keydown', key); window.removeEventListener('resize', size); } };
  }

  window.IND_SHELL = { GO: GO, shell: shell, bind: bind, head: head, rooms: rooms, meter: meter, stat: stat, row: row, icon: icon, deck: deck, HIVE: HIVE };
})();
