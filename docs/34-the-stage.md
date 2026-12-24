# 34 — The stage (owner, 24 Dec 2026: every game at five times the quality, look and pull)

Every game is played on one screen, `app/stage.js`: a bright colour, one character, one dark button. It
follows the games of the new Bizzing Bee and keeps India's own things — a kolam on the ground, marigold
petals at a good end, Mithu, Gattu and Mor. `docs/32-games-contract.md` is still the rule for what an
engine reports and what pays; this is what the child sees.

## The three pages, all drawn by the stage

| Page | What is on it | Never |
|---|---|---|
| **Start** | the character, the name (huge), one line on how, the long count ("12 of 36 places found"), what the game must know (language, topic, who plays), the level, **Play** | a second set-up page inside the engine |
| **Board** | top row: ✕ · what this round is + progress · right first time · sound. Below it, the game | a title, a counter, progress or a "Leave" of the engine's own |
| **End** | the number, as big as the page allows; coins; what is new; *Look at these again*, each a door; Play again · Try level N · Change level | a streak, a rank, a prize by chance |

`own: true` on a registration (Sabhyata) opts out: a whole world draws its own chrome.

## What a registration may say

```js
setup: [{ id: 'lang', ask: 'Language', def: 'hi', options: [{ id: 'hi', label: 'हिन्दी', sub: 'Hindi', lang: 'hi' }, …] }],  // or a function returning it
set:   { of: 36, noun: 'places found' },          // the long count; `of` may be a function, or absent ("112 words found")
```

Three options or fewer sit in a row; more open a sheet. The choice is kept per child and arrives as
`opts.setup = { lang: 'ta' }`. `opts.again` is up to 20 item ids this child missed and has not yet put
right: **ask up to three of them first**. `opts.answer` may also carry `label` (what the end page calls the
item), `lang` (its script), `door` (`'#/state/KL'`, a real page about it) and `set` (the id the long count
keeps, when it is not the item's own; `false` when nothing new was found). `opts.met` lists the ids already in the long count. `done` may carry `facts: [{ n: 7, t: 'captures' }]` for a game with
no questions, and `head`.

## What an engine calls

`var ST = window.IND_STAGE.use(host, opts);` — then `ST.progress(i, n)`, `ST.title(name, sub)`,
`ST.answers(list)` / `ST.mark(el, right, picked)`, `ST.miss({ answer, teach, src }, next)`,
`ST.right({ answer, teach, hold }, next)`, `ST.ask({ head, options }, pick)`, `ST.pal()`, `ST.mood()`,
`ST.room()` / `ST.onRoom(fn)`. The header of `stage.js` says what each does. The engine draws straight into
`host` (a flex column that fills the stage): no card round the board, no background of its own unless the
board *is* a thing (a slate, a carrom board, a map).

Colours are the stage's tokens (`--g --g2 --gi --block --edge --soft --btn --btn-t --ok --no --k1…--k7`),
day and night. Type is the app's one face, 900 and tight for what matters. A block is solid, radius 20–24,
with a 5–6px edge under it. No hairlines, no glass, no gradients, no emoji as pictures.

## The bar for every game

1. **One thing on the screen, and it is the biggest thing.** The board takes all the room there is
   (`ST.onRoom`). A round never scrolls at 360 × 640, 390 × 844, 820 × 1180 or 1280 × 800.
2. **Playing within one tap of Play.** No rules page: the first item is the easiest, and the first time ever
   the game shows the move once (a hand, a glow) on that item.
3. **A right answer gives something**: the picture, the sound or one fact the child did not have (≤ 14 words,
   from the app's sourced data) — never only "correct".
4. **A miss teaches in place**: the right answer is marked on the board, above the sheet, and the sheet says
   why in one line. It comes back once more before the round ends (a retry is not reported again).
5. **A round has a shape**: up to three from `opts.again`, then new ones, easiest first, then a last one that
   is a little grander than the rest. Six to ten items; three to five minutes.
6. **Each level is a different thing to do**, not the same thing with harder words.
7. **The board answers a touch at once** (< 100 ms), things move with a purpose (150–400 ms) and then stop.
   Nothing loops for decoration. Calm and reduced motion: straight to the end state.
8. **The character is in the game**, not beside it: it walks the river, climbs the ladder, carries the token.
9. **Touch and keyboard, both whole**, and the words for a screen reader.
10. **Something grows from day to day**: the long count, and where it can be shown on the board, shown.

Never: streaks, multipliers, "in a row", lives lost, a clock a child did not choose, a prize by chance,
coins for finishing, a heritage game that pays, a deity or a real person as a game's character, a boundary
that moves, a fact typed from memory.

## What holds it

`tools/check-stage.js` (every game, five sizes, day and night: fits, touch, 13px, AA, one page before the
board, keys, no errors) · `tools/check-games.js` (the host: levels, pay, the sheet, `setup`, `again`, `mute`) ·
`check-motivation games` · each engine's own `check-<game>.js`.
