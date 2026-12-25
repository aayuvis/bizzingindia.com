# 35 · Sabhyata: one city, thirteen ages

Owner, 25 Dec 2026: "Start building the game now" and "The buildings must evolve with age". This replaces the old
Sabhyata on Play. The old engine is still whole: it is **the long game** (`sabhyatalong`), opened from Sabhyata's
first page and nowhere else.

## The promise

You build one city on twenty-five plots and carry its plan through thirteen ages, from Dholavira to Bengaluru. In every
age **every kind of building is built a new way**: a mud-brick courtyard home becomes a thatched house, a brick
monastery-town house, a chawl, a flat with solar panels. The plots stay; the city on them changes. The look back slides
through all of it on the same street.

## How it plays

- A season: build (three works) → the season turns → what came of it shows on the town → at most one thing happens.
- Rains, winter, summer. The first age is three years, every other age two. Year two floods; year three is dry.
- Six stores: water, grain, the age's building stuff (bricks, logs, stone, teak, steel …), the age's fine goods (beads,
  iron, cargo, chips …), stories, families.
- Nine kinds: home, field, water, store, yard, craft, market, stories, one great work. Where a thing stands matters:
  water beside a field, smoke beside a home, high ground, the river bank, craft beside the market.
- **Evolving.** The plan arrives in its old form. Rebuild one of a kind by hand and the child has learned it; when the
  season turns the neighbours copy it, one after another. A new form costs half to change and does more than the old.
- **Keeping.** At the turn of an age the child chooses one building that will never change. It tells a story each season.
- Four lamps an age: the whole town in the new way, families at home, the great work, the age's trouble held.
  Age one: the great gate, families, nobody leaving in the dry year, the stand at the gate.
- The road (one an age): three stops, two ways each, both work; a real place and a sourced fact at the end.
- Three riddles an age, from the campaign, each with its source. A miss shows the answer and why, and holds.
- The seal is brushed out of the mud in age one, and wakes a tired animal at the stand.
- **The stand**: a battle inside the game. The Grey Army is the Forgetting in the shape of an army, with nobody inside
  the armour. Elephant, rhino, buffalo and tiger each answer one kind of line; Pashupati may be called once and is
  never steered.

## Rules that bind

1. **No enemy is a people.** Raids by human armies are out of both games. Troubles are fire, flood, storm, cyclone,
   drought, heat, locusts, elephants, and the mist. `check-nagar words`, `check-sabhyata camp-raids`.
2. **Nothing is random.** The same choices give the same city. `check-nagar rules`.
3. **It can always be won**: an adviser that sees what the child sees lights every lamp of every age, and a town that
   arrives with one home can still light three.
4. **Every age × kind has its own picture and its own name.** `check-nagar evolve`.
5. **Facts are paths** (`dholavira.fact`, `surat.more.2`) into `data-sabhyata.js`, never typed. What buildings are called
   and how they are drawn is ours, and *About this game* says a historian has not checked it (`needs_review`).
6. It fits: nothing scrolls, 44px, 13px, AA, five sizes, day and night, finger, mouse and keys. `check-nagar page,play`.

## Files

| file | what |
|---|---|
| `nagar-rules.js` | the arithmetic, and Mithu's advice. Runs in Node |
| `data-nagar.js` | thirteen ages: names, roads, troubles, the seal |
| `nagar-town.js` | the town on its canvas |
| `nagar-stand.js` | the stand |
| `nagar.js` | the screens, the order of things, the save (`india.nagar.v1`) |
| `nagar-art.js`, `art/nagar/` | 146 rendered pictures and their anchors, `t/` for the shelf. Generated: do not edit |

Keys: 1–9 choose · arrows move · Enter builds · N next season · M asks Mithu · U undoes · Esc puts it down.

## Open

- A historian for the building names and drawings; a character artist for faces.
- The stand is in age one only. Later ages hold their troubles with what the city has kept.
