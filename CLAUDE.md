# CLAUDE.md — Bizzing India

Read this first, then [CONCEPT.md](CONCEPT.md).

## What this is

**Bizzing India** (bizzingindia.com) — a story-first web app teaching Indian kids 4–12 the
history, faiths, mythology, geography and Hindi of India. Sibling to
[Bizzing Bee](https://github.com/aayuvis/Bizzing-Bee); primary audience is the Indian
diaspora, secondary is India.

A working app in `app/` (no build step), with the docs as its spec. `npm test` is the gate.

## Working style (the user's pace)

Inherited from Bizzing Bee, and it holds here:

- **Work autonomously.** Move through the whole request list without stopping to confirm
  routine steps. Stop only for a real fork, a destructive or outward-facing action, or
  missing information you genuinely can't infer.
- **Multitask.** Background long jobs; make independent edits and searches in parallel.
- **Bias to action, then verify.** Prefer doing over asking; verify headlessly rather than
  asking the user to check.
- **Batch and ship.** Group related edits into one commit with a clear message.
- **Keep reasoning tight.**

## Hard rules

### Editorial (the big one)

[docs/05-editorial-policy.md](docs/05-editorial-policy.md) is **binding**, not aspirational.
The short version:

1. **Every content object gets a badge** — 🪔 Katha (a story as it's told) / 📜 Itihaas (what
   evidence shows) / 🧭 Aaj (how it lives today). Assign it before writing a word.
2. **Never write history from memory.** Fill `sources[]` on every Itihaas and Dharma object.
   If you can't cite it, cut it.
3. **Never invent** a scripture quotation, a date, an inscription, or an archaeological
   finding. Not even a plausible one.
4. **Faiths are presented from the inside** — as adherents understand and practise them.
   Never ranked, never compared to judge. Never "myth" as a synonym for "false."
5. **Internal diversity is the point.** A Tamil, Bengali, Gujarati and Punjabi childhood look
   genuinely different. Say "in many families…" and "ask your family."
6. **Sensitive topics** (caste, Partition, communal conflict, colonial violence, contested
   chronology) are for a human author with a named reviewer. Draft flagged
   `needs_review: true`; never publish directly.
7. **Nothing sacred to anyone is ever the antagonist.** Vismriti — the Forgetting — is an
   impersonal grey mist, deliberately.
8. **Never imply Hindi = Indian.** Large parts of the audience are Tamil, Telugu, Gujarati,
   Punjabi, Bengali, Marathi households.

### Product & code

- **Every game needs BOTH keyboard AND touch controls.** Non-negotiable, inherited from
  Bizzing Bee.
- **Never leak the answer** in on-screen text for any quiz or Hindi drill.
- **Entitlements are server-authoritative** — read from the DB via RLS, never a client flag.
- **Back never leaves the app.** Every screen is a route, `#/<view>/<arg>`, written by `go()`;
  `#/continue` opens the one next thing (the Hive's door). A new screen is routable by being
  a `case` in `render()` — there is no second list. **The way back is the way you came** (owner, 19 Dec
  2026): a door inside the page that crosses into another part of the app (a course lesson → a story, a
  state → a story, a feed card → anything) records its source (`view.from`, carried in the history entry),
  and the screen's own Back pill then names that source and returns there (`wireBack`, `backfrom`); moving
  within one part (`FAMILY`) or by the tab bar keeps the part's own Back. `tools/check-trust.js` holds it
  (`back`, `wayback` — every route read off `render()`).
- **Coins are for learning, in the family's one wallet** (`app/family/bizzing-wallet.js`, docs/23):
  `earn('answer'|'stop'|'contest'|'mastery')` at 1 · 5 · 10 · 20, ≤ 100 a day. Never for
  time, taps, self-report, dice or luck; only a game in `TEACHES` pays. Rank counts mastery
  evidence, never coins. Nothing is random (no draws — a child chooses at a printed price).
  No streak counts — "good days this week". A wrong answer holds until Continue. A bonus mode or
  theme (the hard Gyanpati ladder, Rangoli's kolam and Diwali chalk) is a *second* way to play a game
  whose free way stays whole — bought at its printed price, switched in the game's own title card
  (owner, 4 Oct 2026; `check-standard modes`).
  `tools/check-rewards.js` holds all of it.
- **THE LOOK** (docs/33, owner 24 Dec 2026, in the shape of the new Bizzing Bee and Bizzing Path): a
  number or a name leads, huge and tight; one face (Hanken Grotesk, 400–900) beside the scripts' own;
  sentence case; solid blocks, no hairlines, no shadows; one filled button on Today; say the cost up
  front (minutes, hours, cards, coins) and never explain a screen; nothing a child reads under 13px, no
  control under 44px; a page doing one thing (story, verse, lesson, drill, feed, game) has the whole
  screen and only its own way back. Styles: `tokens.css`, `look.css`; chrome: `shell.js`; palettes:
  `worlds.js`. `check-standard shell` measures it on every tab, two sizes, day and night.
- **Today is one Continue and seven small things, and Continue is one function** (docs/33, docs/24):
  the world's painting, ONE Continue, the day's cards, five minutes, the week with the rank, a word, three
  numbers, a verse, a line of links — nothing else. `nextStep()` decides the next thing for Continue *and* `#/continue`;
  never add a second "next". `?demo` runs in `demo.js`'s in-memory sandbox and never touches
  the real household. `tools/check-home.js` holds all of it.
- **A household, not a device** (docs/25): `Store.kidKey()` decides whose key a thing is — the
  first child keeps the old keys, later ones get `.<id>`. Switching child reloads the page.
  Only the seam files touch `localStorage`; engines use `window.IND_STORE`. The chrome is
  `shell.js` (docs/33): five tabs Today · India · Learn · Play · Me — a rail on a desk, a bar under the
  thumb on a phone; Learn's rooms are Courses · Languages · Stories · Values; there is no ☰, everything
  of the child's is a row on Me, and My Feed opens from Today. `bizzing.activity` gets
  active minutes and milestones, never from the demo. `tools/check-family.js` holds it.
- **My Feed ends, and nothing in it is typed** (docs/30): `tools/build-feed.js` cuts 16,093 cards
  (doubled, owner 10 Oct 2026) from the corpus — several honest angles per object, each with a `src`
  that must resolve, nothing needs_review or gated 11+ (the owner-opened Gita, 10+, and the owner-opened
  Hindi passages — behind Hindi's reading rung — are the exceptions, as their pages are), no two ≥ 80% the
  same words, no question whose words hold its answer, never a story's or night's last scene — on the
  Gurukul rank as the level (≥ 100 per rank, 340–3,781 today) plus 3,995
  with no level (a game card only for what Play shows). ONE
  engine: the family's `family/bizzing-feed.js` (byte for byte, via `bridge.js`), drawn as a deck, one card at a time; `app/feed.js` only
  adapts India's signals to it, and asks it again until no object has more than two cards a session. A card's facts are read from corpus paths, never typed, and its door opens on that very
  thing — `#/<view>/<arg>|<focus>` puts a card for it first — never a tool's front door. About twenty a session, mostly at the child's rank, then a finished card; lazy
  groups by level, only those the session needs. No likes, counts, streaks, autoplay or sound
  before a tap; a first miss asks once more, a second names the answer and why and holds until
  Continue; only a right answer on the first try pays, once, as `answer`. A grown-up can
  switch it off behind the PIN. Change the corpus → rerun `node tools/build-feed.js`.
  `tools/check-feed.js` holds it.
- **Every game is built to one contract** (docs/32, games spec §1, owner 9 Oct 2026): an engine
  reports each judged item once through `opts.answer` and ends with `done({asked, firstTryRight,…})`;
  the host alone counts, sounds (one per answer), pays (`answer` 1 per first-try right, ≤ 10 a round,
  once per item a day; `stop` 5 once per chapter via `opts.stop`; nothing for finishing; heritage games
  never) and runs the level chip (≥ 50% keeps, < 50% drops, ≥ 80% offers). A miss holds with the
  `.gm-miss` card until Aage. Play shows ≤ 13 cards, one in one out; a `review: true` game opens only in
  tester mode until signed — or until the owner opens it before review with `open: {by:'owner'}` (9 Oct
  2026: Panchang, Kaal Nadi, Katha Chain, the saga, Akshar's other scripts — "like the gita"), which is
  never a sign-off and puts "Not yet checked by its reviewer" on the game's page (`.gf-unchecked`).
  `check-games` holds the host; each engine has its own `check-<game>`.
- **Every game is played on THE STAGE** (docs/34, owner 24 Dec 2026): `app/stage.js` draws the start page, the
  top row, the answers, the miss sheet and the end page for all of them — one bright colour and one character a
  game (`LOOKS`, nowhere else), one dark button, no set-up page inside an engine (`setup` on the registration),
  nothing scrolls. What a child missed is handed to the next round (`opts.again`) and the start page keeps a long
  count (`set`), never a streak. `check-stage` measures every game at five sizes, day and night.
- **Sabhyata is one city through thirteen ages, and every building changes with the age** (docs/35, owner 25 Dec
  2026): `nagar*.js` and `art/nagar/`; the old engine is `sabhyatalong`, reached only from its first page. Nine kinds ×
  thirteen ages, each with its own picture and name; learn one by hand and the neighbours copy it; the child keeps one
  building unchanged at each turn. **The long game's 31 cities are this same city** (owner, 25 Dec 2026):
  one painter, one page, one shelf of nine, fixed plots round a middle kept for the great work; a city opens at 8 plots and
  grows to 48, a row and a column at a time, on the side the child points at (`nagar-cities.js`). Never a second city system. Nothing is random, no enemy is a people (in either game; age four's *night of the lake*, which meets a real raid, was opened to every child by the owner on 25 Dec 2026 before a historian had read it, "like the gita", never a sign-off, and says so on the page: `STANDS`, docs/35; age two's *seven days of rain*, where Krishna is called and never steered or drawn, was opened the same day in the same way, before a reader of the Puranas had; age three's *five hundred elephants*, where Chandragupta
  and Chanakya stand in Seleucus's road and then make a treaty, *the herd in the rice* (five, the one that is live), *Khusrau's song* (six), *the king's lake* (seven), *Shivaji's lights* (eight), *Ahilyabai's wells* (nine), *the wheat that stands* (twelve; a plant scientist signs it) and *down to the Moon* (thirteen, live too; a space scientist signs it) were opened to every child by the owner on 26 Dec 2026 in the same way, never a sign-off; **only *the walk to the sea* (eleven, colonial rule; nobody in it strikes or is struck) is shut to children until a historian of the freedom movement signs it or the owner opens it**; each battle asks for a different kind of thinking, and its checks are one entry in `tools/lib/nagar-own.js`), facts are paths into
  `data-sabhyata.js`. **Every age of the long game has a danger seen coming for three years and a battle the child fights in their own city, and no
  age turns before it** (owner, 25 Dec 2026, "getting boring"; docs/35 *The march*; `check-sabhyata march`). **A battle is things put
  in their road, and the field itself says what each will do before it happens** (owner, 25 Dec 2026, "I dont understand what
  is happening"; and a battle's first minute explains itself: words that stay, a hand on the first move, nothing before the child has acted, 26 Dec 2026; the city's own first year is shown the same way, and a thing to press never has only a Hindi name: docs/35 *The first minutes of the city*; and each later age asks for a shape of its own on the ground, words and lamp held to agree by `check-nagar plan`, a building can be moved for one work, and a full town still has a plot for its great work; age one's stand is the pattern: `nagar-gate.js`, `check-nagar gate`). `check-nagar` holds the short game, `check-sabhyata` the long one's cities.
- **Medals, sound and the game frame** (docs/26): medals only from what the app saw, each
  celebrated once; the stage gives every game a how-to, sound, motion and an end page;
  `sfx.js` makes its sounds (no audio files) under the one mute; every lock says how to open.
  Play is the ONE painted game hub (`#/mela`, `#/khel` are old names); every game ends on the
  stage's end page and stays until the child chooses. A new
  rank is a ceremony, once, with its sash — earned, never sold. `tools/check-motivation.js` holds it.
- **Reading screens are a spread on a landscape screen** (docs/31, owner 4 Oct 2026): the story
  reader, an epic card and a Gita verse share one layout chosen by the screen's *shape* — painting
  left and words right when landscape; picture capped at 38% upright on a tablet; on a phone a
  band that never collapses, words never clipped, the page-turn pinned above the tab bar. Nothing
  is drawn over a painting. A swipe presses the same `[data-swipe]` button a tap would (so it
  cannot skip a question); a painting opens full screen. `tools/check-reading.js` holds it at six sizes.
- **The landing works as a page**: tonight's story plays inside its hero card, beside Start free
  — no mock-ups, no feature grid; it names the ages (4 to 12), and below the hero shows exactly three
  photographs of the app — a story, the map, a lesson — made by `tools/gen-landing-shots.js` from the
  sample child, never drawn (owner, 4 Oct 2026) (`check-home firstlearn`). A phone is sent nothing beyond the
  shell before its first tap, service worker included (`check-platform untouched`).
- **The first screen carries only the shell** (docs/27). New data goes in a `<template id="lazy-…">`
  group in index.html, never as a shell `<script>`; a screen lists its groups in `NEEDS`. Home
  reads `shell-index.js` (generated by stamp.sh — never hand-edit). Budget on a phone: 1.5 MB,
  JS 400 KB gzipped; `check-platform weight` holds it.
- **Nothing ships untested — but the deploy does not wait** (owner, 3 Oct 2026: every push comes
  from one chat). Run the checks for what you changed, deploy, and let CI run the whole `npm test`
  on the push; fix forward if it goes red. `deploy.sh` only *says* whether the tree has been
  through `npm test`. **A deploy never rolls back another branch's**: every gh-pages commit says
  `Deployed-From: <sha>`, and `tools/live-guard.sh` refuses unless HEAD contains what is live —
  merge it first (`check-deploy` holds it). Contrast is measured on pixels in every world, day and night (`check-contrast`);
  facts are linted (`check-facts`). The report card is Time · Progress · Mastery.
- **Nothing that changes the child sits on the child's page.** Starting again, backups and
  the report card are behind the grown-ups' PIN, which the screen calls a deterrent. The
  developer unlock exists only in tester mode (`?tester=1`), never in front of a child.
- **Child data is minimal by construction**: first name and an *age band*, never a birthdate,
  no child email, photo, location or free text. COPPA + GDPR-K + India's DPDP Act 2023 (which
  covers under-18s and bars behavioural tracking and targeted ads at children). No ads, ever.
- **Map boundaries** — the app uses the **Survey of India depiction everywhere**, for every
  user in every locale. **J&K is shown whole**, as India depicts it. There is no
  region-varying geometry. Pre-modern boundaries on the time slider are **soft zones of
  influence**, never crisp modern borders. **Never animate or gamify a boundary** — no
  border draws itself, pulses, gets conquered or moves as a reward. Reviewed before shipping.
  One mark is allowed (owner, 4 Oct 2026): the state the next story will light **glows on its
  fill** — a static warm wash, its outline drawn exactly as its neighbours', nothing moving, gone
  once it is lit (`check-home frontier`).
  Known geometry gaps to fix before launch (Telangana, Ladakh, Lakshadweep) are listed in
  [docs/07-tech-architecture.md](docs/07-tech-architecture.md#7-the-living-map-technically).
- **Every Hindi telling is a draft until a named Hindi pedagogue signs its story** — the owner opened
  them before that review (10 Oct 2026, "like the gita": `IND_BHASHA_PASSAGES_REVIEW.open`, written by
  `tools/story-hindi.js --passages`, never a sign-off), so every screen that shows one — the story reader,
  an epic card, Bhasha's reading rung — carries `HI_NOTE`: "Hindi telling — not yet checked by a Hindi teacher."
- **Devanagari is set correctly or not at all** — real Devanagari face (Mukta / Noto Sans
  Devanagari), unbroken shirorekha, ~10–15% larger than Latin, line-height ≥ 1.7, never
  letter-spaced, never faked with a Latin "Sanskrit-look" font, never decorative squiggle.
- **Folk art traditions are credited.** Named artist where commissioned; the tradition and
  region named always. Never uncredited texture.
- **Never** put a real model identifier in commits, PRs, code, or any pushed artefact.
- **Video lives in [Bizzing-Videos](https://github.com/aayuvis/Bizzing-Videos) now**, not
  here — see [docs/14-video.md](docs/14-video.md). It *reads* this repo through its own
  `pipeline/sources.js` and keeps no copy of the narration or the art, because nothing on
  the channel is invented for the channel: a child who watches a video and then opens the
  app meets the same tortoise, and a copy is a thing that can drift. **Change a story's
  text, hook, moral or narration and every film built from it is stale.**
- **No Veo videos. No generated motion at all for story films.** Films are composited
  locally from generated sprites and plates. Generative *image* models stay in the pipeline
  and draw the sprites, plates and model sheets; generated *motion* is out, because a model
  with no scene cannot guarantee a structural fact ("both geese are holding the stick") and
  four rounds proved it can only be asked for. Before starting video work on **any** Bizzing
  property, read `docs/02-production-brief.md` in Bizzing-Videos. Every trap in it was paid
  for once already.

## Courses (Paathshala)

Thirteen courses, 468 hours, laid over the corpus rather than written from scratch — see
[docs/20-courses.md](docs/20-courses.md), and [docs/21-gita.md](docs/21-gita.md) for the
Gita module specifically. **Indian Poetry (Kavita) and Indian Literature (Sahitya)** (owner, 19 Dec
2026; courses 12 and 13, 24 h each, docs/20 §12) quote only what `tools/build-sahitya.py` cuts from a
fetched page between markers — never typed — and only public domain (writer dead before 1965; a
translation's translator too, and pre-1930): a writer still in copyright is met with sourced facts and
no line. Every work is set in its own script; where no free English exists the card shows the app's
plain words, labelled as such and as unchecked; Sanskrit says it is Wikisource's, letter for letter,
and unchecked. Paintings wait for `tools/gen-sahitya-art.py` (needs the Gemini key; prompts only).
`check-paath kavya` holds it. Four rules bind anyone touching them:

- **A check on the same day as its teaching is practice, not learning.** `ledger()` in
  `app/paath.js` is the only door into the mastery record, and it writes only when the
  check happens on a later day. The grown-up's report shows objectives, never minutes.
- **A course may only quote a verse that already exists, sourced, in `data-shlok.js`** — or,
  for the advanced Gita course, in the built 700 (`data-gita-NN.js`, as `gv` refs). Arjuna's
  Questions is built on the five Gita verses in `data-shlok.js` and says so. Anywhere a
  course wants a verse it does not have, `needsVerse` renders an honest screen.
- **Sensitive modules carry `needsReview` and do not publish.** Colonial rule, Partition,
  contested claims in the history of science. The Gita course is the owner's exception (4 Oct 2026):
  it is **Course 1**, open, still flagged, and says on screen that a Sanskrit reader has not checked it.
  The Gita is **two courses** (owner, 4 Oct 2026): **Arjuna's Questions** (Basic, 42 h) and **The Whole
  Gita** (Advanced, 52 weeks, all 700 verses once, in order — `tools/build-gita-year.js` →
  `data-paath-gita-year.js`, never typed). The advanced one draws as a year journey (`layout: 'year'`):
  this week's painting, a weeks ring, eighteen chapter tiles with a dot per week. Basic's door leads to
  Advanced; Advanced's door to the free Gita. `check-paath verses` holds the 700, `atlas` the journey.
- **A verse is set in its own script.** The courses cite Tamil and Pali alongside Sanskrit
  on purpose — the same quality in three traditions is the lesson — so the take-home pack
  derives each card's language from its collection. Setting Thirukkural in a Devanagari
  face is the `docs/05` script rule broken, and `script` in check-paath.js holds it.

- **A part is three stages, and the third one is locked.** Learn it, test yourself, make
  something — and the project does not open until the test passes. Making the thing is how
  a child keeps what they learned; it is not a way round showing that they learned it.
- **The app never claims to have marked what it cannot mark.** A project has a workshop
  half done in the app (`app/karya.js`) and a paper half done away from it. What a rule can
  decide — a word the course holds, a traced letter, four things in order — is decided
  completely and counts. What it cannot decide is **kept, never scored**: no photograph of a
  child's handwriting leaves the device and no program grades it. And for the one in the
  middle — *write your own name*, which this app cannot spell-check — it checks the
  **script** (every vowel sign hung on a consonant, every halant between two letters) and
  says on screen which of the two it did. A child told "correct" about their own name by a
  program that does not know their name has been lied to.
- **Nothing in the workshop touches the mastery record.** `ledger()` in `app/paath.js` is
  still the only door, and `karya.js` has no handle on it.
- **A reference that resolves is not a link that works.** Every check was green while 47
  links ended in "Not found" and 74 stops were empty. `tools/qc-paath.js` clicks through
  every stop, question and link in a real browser and must exit 0. A stop with nothing in
  the corpus to show is held for a reviewer and says so — never filled from memory.

`tools/check-paath.js` holds all of it — hours = modules × 3, every corpus reference
resolves, nothing sensitive claims to be finished, the project is gated, and the app's
claim about how it marked a thing matches what it actually did.

- **The whole Gita is built from sources and chanted by a labelled computer voice** (docs/21 §8,
  owner 3 Oct 2026): `app/gita.js`, `#/gita` · `#/gitach/<n>` · `#/gitav/<c.v>`. All 700 verses come
  out of `tools/build-gita.js` (never typed); English is Besant 1922 / Swarupananda 1909, titles
  Swarupananda's; the guru's lines are instructions, never a gloss. A child's reading of each verse
  sits under Besant: drafted by a computer from the two translations only, through
  `tools/lib/gita-gloss-lint.js`, flagged `needs_review`, and labelled so on the page (`check-gita readings`). Every verse says it is a
  computer voice and how a blind second listener checked it; a file in `voice/gita/human/` replaces
  it. Change a verse and its chant is stale (`check-gita voice`). The microphone opens only from
  Record, the clip never leaves the device and is never scored; nothing pays coins. **The owner opened it
  to every child on 4 Oct 2026, before the Sanskrit review** ("deploy as is"; review.json `open` — the
  publisher's decision, never recorded as a sign-off): every page says the text has not been checked by a
  Sanskrit reader until someone has, and the owner will record the verses themselves over the coming year.
  `tools/check-gita.js` (`gate`).
- **The family's shared code is copied, never edited** (docs/29): `app/family/` holds
  Bizzing_Schedule's `bizzing-wallet.js`, `bizzing-activity.js`, `bizzing-avatars.js` and `.css`,
  `bizzing-feed.js` and `.css` byte for byte (the shell is India's own, docs/33); `family/bridge.js` hands them to the classic scripts. Avatars are the family's
  96 = 12 × 8 at 2/3/2/1 (`avatar-catalogue.js`, validated in `check-standard`); worlds 1–2 are
  free and the rest open with the family plan or 240 coins. **The Collection is Bee's** (owner, 5 Oct
  2026): one page, three tabs — Medals · Avatars · Worlds with their counts, opening on Medals (`#/medals` is
  its tab; the avatar menu's *Collections* line goes straight to it, *My progress* to `#/me` — 11 Oct 2026) —
  each pack naming its world, every card carrying exactly one thing to do (Wear · Wearing · its printed
  price · or the reason it is locked), and Print my cards for the child's own. **Mor, the peacock on the
  app icon, is a free avatar** — the first Common of pack 1, as Bizzy Bee is Bee's; the Royal Elephant
  stepped into `arch`, kept and still drawn (`check-family collection`). Music is composed in code
  (`music/engine.js`, `music/CREDITS.md`), lazy, ducked under the voice, off in Calm mode.
  `tools/check-standard.js` holds the v2 standard.

## Architecture (planned)

Vanilla ES modules + Vite + PWA · Supabase (Auth/Postgres/RLS) · Stripe (+ Razorpay/UPI for
India) · content as versioned JSON on a CDN with bundled offline fallback · design tokens
shared with Bizzing Bee via its `ds-src` package. Full detail in
[docs/07-tech-architecture.md](docs/07-tech-architecture.md).

Two things to preserve from Bizzing Bee: the `state → render()` + `data-act` dispatch idiom
(the team is fluent in it), and offline-first as a hard requirement. Two things to change:
build with Vite and ES modules from day one, and put **all** storage behind the `Store` seam
from the first commit — the "Phase 1 linchpin" of Bizzing Bee's commercialization roadmap,
free if done first.

## Branch

Development happens on `claude/bizzingindia-github-pages-8qsv38` unless told otherwise.

## Commit trailer

```
Co-Authored-By: Claude <noreply@anthropic.com>
```
