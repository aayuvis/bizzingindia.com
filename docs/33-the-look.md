# 33 — THE LOOK

Owner, 24 December 2026: *"Look at Bizzing Path and new Bizzing Bee and make overall UI change."*
Both had moved to one design: numbers lead, names are huge, blocks are solid, and a page does one
thing. This is that design in Bizzing India. It replaces Bee's old chrome (docs/29 §3–§6) and
Home's three rows (docs/24). The old look is the commit `03967dc4`.

## The rules

1. **A number or a name leads.** A tab's name is the biggest thing on its page: 40px or more,
   weight 900, tight. No kicker line above it.
2. **One face.** Hanken Grotesk, 400 to 900, for everything in Latin script. Indian scripts keep
   their own faces (docs/05): unchanged, never tightened, never letter-spaced.
3. **Sentence case.** No capitals set in CSS, no letter-spacing.
4. **Solid blocks.** No hairline boxes, no shadows, no gradients behind words. A block is a colour
   on the page's colour.
5. **One filled button on Today, and one thing to do on a page.** Everything else is a row or a tile.
6. **Say what it costs up front**: minutes, hours, cards, coins. No line that explains the screen.
7. **Floors.** Nothing a child reads is under 13px (most is 16–19). Every control is at least 44px.
8. **A page that does one thing has the whole screen.** A story, a verse, a lesson, a drill, My Feed
   and a game show no tabs and no corner, only their own way back.

## The shell (`app/shell.js`, `app/look.css`)

- **Five tabs**: Today · India · Learn · Play · Me. A 240px rail on a desk, a bar under the thumb on
  a phone. `TAB_OF` says which tab each screen lights.
- **The corner**: coins, search, the child. On a phone it sits beside the page's name and scrolls
  away with it; on a desk it is the foot of the rail, with night and the grown-ups' lock.
- **There is no ☰.** What it held is on **Me**: the child and three numbers, then night · sound ·
  grown-ups, then a row for each door (Collection, Shop, Worlds, Family language, Settings, Help,
  Privacy, the Hive), then medals and progress.
- **Learn has four rooms**, one tap apart: Courses · Languages · Stories · Values. They were two
  tabs, a door and a ☰ row.
- **Today** is one Continue (`nextStep()`, unchanged), then the day's cards, five minutes, the week
  with the rank, a word, three numbers, a verse and a line of links.
- **My Feed is a deck**: one card at a time, a swipe, an arrow key or a button, and it still ends
  (docs/30). Today says how many cards are left.
- **Sign-up** asks one question a screen, in the page's biggest type, with the cost (1 of 5) on top.

## Worlds

A world is a palette and a painting now, not a wallpaper. `app/worlds.js` computes fifteen palettes,
day and night, to AA; the world's painting is the strip at the top of Today. `worlds-art.js` and the
fourteen display faces it needed are gone, which is where most of the first screen's lost weight
came from.

## The family's code

`app/family/` still carries the wallet, the activity feed, the avatar engine and the feed engine byte
for byte. `bizzing-shell.js` and `.css` are no longer carried: the shell is India's own, in the shape
of the new Bee and Path.

## What holds it

| check | holds |
|---|---|
| `check-standard shell` | the rules above, measured on every tab: two sizes, day and night |
| `check-standard tabs` | the five tabs, which tab each screen lights, Learn's four rooms |
| `check-standard drawer` | Me holds every door, by keys too |
| `check-family topbar` | the rail, the bar, the corner, the Hive, and a drill with the whole screen |
| `check-home anatomy` | Today's blocks, in order |
| `check-feed screen`, `keys` | one card at a time, the card and its buttons on one screen, the end |
| `check-reading words` | words, painting and page-turn on the first screen, at six sizes |
