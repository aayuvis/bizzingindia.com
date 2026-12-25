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

1. **No enemy is a people.** Raids by human armies are out of both games. (The one stand that meets a real raid, the night of
   the lake, is closed to children until a historian signs it.) Troubles are fire, flood, storm, cyclone,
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
| `nagar-stand.js` | the stand of age one |
| `nagar-stand4.js` | the night of the lake, age four. Its rules run in Node |
| `nagar.js` | the screens, the order of things, the save (`india.nagar.v1`) |
| `nagar-art.js`, `art/nagar/` | rendered pictures and their anchors, `t/` for the shelf, `n4/` for age four. Generated: do not edit |

Keys: 1–9 choose · arrows move · Enter builds · N next season · M asks Mithu · U undoes · Esc puts it down.

## Age four: an idea, the iron, and the night of the lake

**An idea** (open to all). As the age begins a child takes one of three, for good: *a sign for nothing* (changing a building
costs 1 less), *books, copied out* (a storyteller tells 1 more) or *the length of the year* (a watered field gives 1 more).
**The iron** (open to all). From the fourth season: two posts of iron, and a slider through 1,600 years. One turns to dust.
The other tells a story a season, for good. The real pillar stands in Delhi, and the page says that meeting it here is ours.

**The night of the lake** (`nagar-stand4.js`, words in `data-nagar.js` `STANDS[4]`). Skandagupta has two places to hold in one
night: a mountain pass, and the burst wall of the lake Sudarshana. Three watches (two for ages 4 to 7), the whole night's needs
written up from the start, five companies and the king. Changing place costs a watch on the road, except for the horses. A watch
short at the lake makes the hole wider. The king adds 2 where he stands, and once he may **trust somebody with the lake**:
somebody who tells the truth, somebody calm, or somebody the town loves. `check-nagar lake` plays every plan there is: the king
alone never keeps all nine lamps (the best is eight), and any of the three can.

What it rests on, all from Fleet's *Corpus Inscriptionum Indicarum* III (1888), and nothing from memory: the Junagadh rock (no. 14)
for the lake that burst at night, the people awake all night, the king who thought for days and nights about whom to trust,
Parnadatta and Chakrapalita, the two months of work, the hundred cubits and the swans; the Bhitari pillar (no. 13) for the night on
the bare ground and the Hunas; the Eran boar (no. 36) for the temple in a Huna king's first year. **Ours, and said so on the last
page:** that both fell on one night, the companies, the numbers, the choice.

Rules for any stand with a real person in it:

1. **Closed until a historian signs** (`needs_review`), or the owner opens it (`open: { by: 'owner' }`), which is never a sign-off:
   the page then says nobody has checked it. A tester (`?tester=1`) has it on the first page. `check-nagar play` holds the door.
2. **The hero has no face.** We do not know it. Seen from behind, small, by banner and parasol.
3. **Nobody is shown falling.** Raiders are far off, without faces, and ride home. No word for killing. The last page says what
   became of them afterwards, because raiders and neighbours can be the same people.
4. **The choice that wins is a kindness or a trust, never more force**, and it comes from the source itself.

## Pictures and models

Rendered in Blender for this game. Every model by somebody else is credited in `app/art/nagar/CREDITS.md` and in the game, *About
this game → Who made the models* (`CREDITS`). CC BY asks for that; `check-nagar words` holds the two lists together.

## Open

- A historian for the building names and drawings; a character artist for faces.
- Stands in ages two, three and five to thirteen. Until then those ages hold their troubles with what the city has kept.
- A historian for the night of the lake (below). Until one signs, or the owner opens it, no child can reach it.
