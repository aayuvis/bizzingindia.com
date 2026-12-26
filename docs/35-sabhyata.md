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
- The seal is brushed out of the mud in age one, and with it Pashupati can be called twice at the stand.
- **The stand at the gate**: a battle inside the game, and *the child puts things in their road* (owner, 25 Dec 2026: "I dont
  understand what is happening… we place strategic resources in the line of the upcoming battalion"). See *Age one* below.

## Rules that bind

1. **No enemy is a people.** Raids by human armies are out of both games. (The one stand that meets a real raid, the night of
   the lake, was opened by the owner before a historian had read it, and says so.) Troubles are fire, flood, storm, cyclone,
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
| `nagar-town.js` | the town on its canvas, for both games |
| `nagar-cities.js` | the long game's thirty-one cities on fixed plots: what each kind costs and gives, the open ground, the land, old saves. Runs in Node |
| `sabhyata.js` | the long game: the map, the ages, the roads, and the city's page |
| `nagar-gate.js` | the rules of the stand at the gate, age one. Runs in Node |
| `nagar-stand.js` | its screen, pictures `art/nagar/n1/` |
| `nagar-stand4.js` | the night of the lake, age four. Its rules run in Node |
| `nagar-herd.js`, `nagar-stand5.js` | the herd in the rice, age five: the rules (run in Node), and the screen. The one that is live |
| `nagar-walk.js`, `nagar-stand11.js` | the walk to the sea, age eleven: the rules (run in Node), and the screen |
| `nagar-wheat.js`, `nagar-stand12.js` | the wheat that stands, age twelve: the rules (run in Node), and the screen |
| `nagar-land.js`, `nagar-stand13.js` | down to the Moon, age thirteen: the rules (run in Node), and the screen. The second battle that is live |
| `nagar-roll.js`, `nagar-stand7.js` | the king's lake, age seven: the rules (run in Node), and the screen. The five days were found by `tools/find-roll.js` |
| `nagar-song.js`, `nagar-stand6.js` | Khusrau's song, age six: the rules (run in Node), and the screen |
| `nagar-lights.js`, `nagar-stand8.js` | Shivaji's lights, age eight: the same two |
| `nagar-wells.js`, `nagar-stand9.js` | Ahilyabai's wells, age nine: the same two |
| `tools/lib/nagar-own.js` | the checks of the battles from age five on (three and eight are in `check-nagar.js`): one entry a battle, and the door, link and pages tested the same way for all |
| `nagar.js` | the screens, the order of things, the save (`india.nagar.v1`) |
| `nagar-art.js`, `art/nagar/` | rendered pictures and their anchors, `t/` for the shelf, `n4/` for age four. Generated: do not edit |

Keys: 1–9 choose · arrows move · Enter builds · N next season · M asks Mithu · U undoes · Esc puts it down.

## Age four: an idea, the iron, and the night of the lake

**An idea** (open to all). As the age begins a child takes one of three, for good: *a sign for nothing* (changing a building
costs 1 less), *books, copied out* (a storyteller tells 1 more) or *the length of the year* (a watered field gives 1 more).
**The iron** (open to all). From the fourth season: two posts of iron, and a slider through 1,600 years. One turns to dust.
The other tells a story a season, for good. The real pillar stands in Delhi, and the page says that meeting it here is ours.

**Age one: the stand at the gate** (rules `nagar-gate.js`, screen `nagar-stand.js`, pictures `art/nagar/n1/`). The child is behind the
wall of Dholavira, nine lamps on it. Three roads come over the plain, four squares on each, and a battalion of the Grey Army on each
road: so many soldiers, with the number over them. What stands on a square meets them there, and the number goes down. Who is left at
the wall puts out that road's lamps. The Grey Army is the Forgetting in the shape of an army, with nobody inside the armour.

- What there is to put down: elephant (best for shields), buffalo (runners), rhino (archers), tiger (mist walkers): four of its own
  kind, two of the others. A wall takes one and holds them in a heap, so whoever is right behind it counts double. The reservoir's
  water fills one row over all three roads. Runners jump walls; mist walkers go through walls and water; arrows scare every
  animal but the rhino, unless it is right behind a wall.
- **It never has to be explained, because the field says it.** With a thing in the hand every open square shows what it would do there
  (−4, −2, 0); on every thing that stands, what it will do; at the foot of each road, *Held* or *2 get through*; on the button, how
  many lamps. What the page says is what happens (`check-nagar play`), and nothing is random (`gate`).
- Five charges (three in the easy game), one new thing at a time; the first is one elephant, one road and a hand that points.
- **The fifth is the hard one** (owner, 25 Dec 2026: "can be made more difficult in the 5th round"). A second battalion walks one square behind the
  first. Animals and water meet them both, but a wall falls to whoever hits it first, so what matters is the order down the road. Of the 633,096 ways to
  put all seven things down, 15 hold it without calling Pashupati. "Show me one" opens there after one try; the charge can be tried again as often as wanted.
  After a charge that went wrong it says who got through and what stops them, and the charge can be played again with its lamps back.
- While they walk, what is still in the tray can be put down in front of them, and Pashupati can be called: he comes, every animal
  counts double for that charge, and he is never steered. Once; twice with the seal (short game) or a watch in the city (long game).
  The cube weights, or a road to a neighbour, cut one more wall.
- By tapping, by dragging, or by keys (1–6 a thing, arrows and Enter a square, N lets them come, C calls, H shows one).
- Shown each move it keeps 9 lamps; reading only the numbers keeps about 6 of 9 after four charges and about 4 after the fifth; anywhere at all almost none; nothing 0. A change to a wave
  must keep that (`check-nagar gate`).

**The night of the lake** (`nagar-stand4.js`, words in `data-nagar.js` `STANDS[4]`). Skandagupta has two places to hold in one
night: a mountain pass, and the burst wall of the lake Sudarshana. Three watches (two for ages 4 to 7), the whole night's needs
written up from the start, five companies and the king. Changing place costs a watch on the road, except for the horses. A watch
short at the lake makes the hole wider. The king adds 2 where he stands, and once he may **trust somebody with the lake**:
somebody who tells the truth, somebody calm, or somebody the town loves. `check-nagar lake` plays every plan there is: the king
alone never keeps all nine lamps (the best is eight), and any of the three can. He points to the first move, and to the next when a child sits still (`tip`).

What it rests on, all from Fleet's *Corpus Inscriptionum Indicarum* III (1888), and nothing from memory: the Junagadh rock (no. 14)
for the lake that burst at night, the people awake all night, the king who thought for days and nights about whom to trust,
Parnadatta and Chakrapalita, the two months of work, the hundred cubits and the swans; the Bhitari pillar (no. 13) for the night on
the bare ground and the Hunas; the Eran boar (no. 36) for the temple in a Huna king's first year. **Ours, and said so on the last
page:** that both fell on one night, the companies, the numbers, the choice.

Rules for any stand with a real person in it:

1. **Closed until a historian signs** (`needs_review`), or the owner opens it (`open: { by: 'owner' }`), which is never a sign-off:
   the page then says nobody has checked it. **The owner opened the night of the lake on 25 Dec 2026** ("open the lake battle to everyone,
   like the gita"): it is on Sabhyata's first page for every child, and at the end of age four, where it belongs. Played early it does not
   use up that one. `needs_review` stays true until a named historian signs; take `open` away and both doors shut. `check-nagar play` holds it.
2. **The hero has no face.** We do not know it. Seen from behind, small, by banner and parasol.
3. **Nobody is shown falling.** Raiders are far off, without faces, and ride home. No word for killing. The last page says what
   became of them afterwards, because raiders and neighbours can be the same people.
4. **The choice that wins is a kindness or a trust, never more force**, and it comes from the source itself.

## Age two: the seven days of rain

Rules `nagar-rain.js` (plays in Node), screen `nagar-stand2.js`, words `data-nagar.js` `STANDS[2]`, sound `sfx.js` `rain()`, pictures `art/nagar/n2/`.

**The story.** The cowherds of Braj thank the hill that feeds them; it rains for seven days; Krishna holds the hill up on one hand and
everybody comes in under it. Told from the inside, as 🪔 Katha, with the Vishnu Purana's own words (Wilson, 1840) where words are quoted.

**What a child does.** Calls Krishna, once. He comes, and is never steered, scored, bought or drawn: he is where the light is. Then, each day, somebody
new reaches the plain and the water is between them and the hill. The child draws a line from the water to a dry bed. The water takes the ditch, its old way dries up, and
they walk in. One new thing each day (a second stream, a tree across a bed, a third stream, rocks, a bank that slips into the child's own ditch, and on the last day a stream and a slip
together, where one ditch can carry both). The rain is the trouble and nobody is the enemy: Indra is named only on the last page, where the Purana has the two embrace.

**The field says it before it happens** (owner, 26 Dec 2026, "I don't understand seven days of rain"). The first version was a pool of real water: a child could not tell what a ditch would do, the cows set out
through the water by themselves before anything was dug, day two needed nobody's help, and the old herder's lines were only right for a child who had dug every earlier ditch where he would. Now:

- **One rule for the water** (`follow`): it runs down its own course until it meets a ditch, and then it takes the ditch. **One rule for the people** (`look`, `road`): never through water. Both are known before a ditch is dug (`plan`).
- Only the people of that day are on the plain, each with a name. Their road is dotted to the hill: gold if it is dry, white with **a red cross where the water stops them** if it is not.
- Arrows run down the dry beds. On the first morning a hand draws the first ditch, again and again, until the child does; later it comes when they ask, or after a while of nothing.
- While the finger is down the page shows where the water would go, what would dry up, and says who could walk in then. A line that goes nowhere costs nothing, and the page says why. Two touches do the same as a line.
- Three ditches a day. The old herder works his line out for the plain as it is (`think`), whatever was dug before.

**What cannot go wrong.** Nobody is ever lost: whoever is still outside at dark is fetched that night, wet and safe, and the cowherds mend the ditches, so that no morning starts from a muddle. A day can be begun again.
Nothing is random. When the rain stops everybody walks out first, and then the hill is put back.

**Its door.** **The owner opened it on 25 Dec 2026** ("open the seven days to everyone, like the gita"): it is on Sabhyata's first page for every child, at
the end of age two, and it is age two's battle in the long game. Its first and last page say that nobody who reads the Puranas has checked it. `needs_review` stays
true until somebody signs, by name; take `open` away and the doors shut, and the night watch stands there instead. `check-nagar rain` plays the week by the book, by the old herder, idly, crookedly and carelessly, and holds the page to its word; `check-nagar play` holds the door and plays it by touch and by keys.

## Age three: five hundred elephants

Rules `nagar-line.js` (plays in Node), screen `nagar-stand3.js`, words `data-nagar.js` `STANDS[3]`, pictures `art/nagar/n3/`.

**The story.** Seleucus has crossed the Indus. Chandragupta stands in his road with Chanakya beside him, and after three days the two of them sit down
and agree: land for five hundred elephants. The crossing, the peace, the marriage, the land and the elephants are in Appian and Strabo; what happened in between
nobody wrote down, so the days, the field and the talk are ours and the last page says so. Megasthenes is only said to have visited (Arrian 5.6), never to have been sent.

**What a child does.** Moves the king, two elephants and a company of archers on a field five wide and five deep, with nine grain stores behind them. **What every
company will do is drawn before you press Go**, and changes as you move: white, on; gold, home; red, to a store. Three rules, each out of an old book:
riders will not stay next to an elephant (Arrian); long spears push whatever is in front and give way only at the side; and whoever gives way needs **a road home**, so
shut somebody in and they run straight through you. Archers hold the first company in front of them still. *Ask Chanakya* shows a move, one elephant at a time
with a hand on the field; the first move is shown without asking, and so is any other after fifteen seconds of nothing. Any day can be begun again.

**How it ends.** Not by winning. After two good days Chanakya says to ask for peace while you are strong, and the king rides out alone. At the table the child works out
what Seleucus needs (something that stops horses) and what is worth asking for. A wrong answer says why and stays. Nobody is ever hit and nobody falls: every company that comes over goes home.

**How hard it is**, measured: Chanakya's advice keeps nine of nine; a child who only takes care to lose no store this turn keeps about seven; standing still, none.

**Its door.** The owner opened it on 26 Dec 2026 (*Battles by address*, below): every child meets it on the Battles list, at the end of age three and in
the long game, and its first and last page say that no historian has checked it. With `open` taken away the night watch stands there. `check-nagar line` plays the days; `check-nagar play` holds the door, plays it by touch and by keys, and holds
the page to its word: what it says will happen is what happens. `check-sabhyata march` opens the door for itself and meets it in the long game.

## Age five: the herd in the rice

Rules `nagar-herd.js` (plays in Node), screen `nagar-stand5.js`, words `STANDS[5]`, pictures `art/nagar/n5/`.

**The story.** Rudrama Devi ruled the Kakatiya kingdom from Orugallu (Warangal) from about 1263 to 1289; her father, who had no son, chose her, and she ruled under a king's name,
Rudra-deva Maharaja. People there built lakes, called tanks, to water their fields; Ramappa Lake (1213) still does. That is sourced. Whether she led her army in person is doubted, and the page
says so. The elephants, the drummers and the five evenings are ours, and the last page also says that a wild elephant is dangerous and must never be approached.

**What a child does.** The one battle that is live: a finger on the field, or an arrow held down, and her horse goes there. **A herd runs straight away from her horse**, so the child has to get
behind it with the way home in front. A dashed ring round a herd is how near is near enough, a gold arrow is the way they would run now, white dots are the rice they are walking to, and a ring
round a lamp is how much of that field is left. It can be stopped at any moment. New each evening: open ground; a way home in the corner; a mother with a calf, who turns on the horse if it comes
too close; two herds, the second still among the trees; two herds that want to meet, and are then one ride but slower and much braver. Once in the battle the drummers stand where they are put, and
nothing passes them. A herd still out when it is dark eats two fields.

**How hard it is.** Riding where the gold ring says keeps nine fields; a finger that knows where to go but is a third of a second late keeps about seven and a half; one that taps every two seconds, under
one; running after them, none. The same riding always ends the same way: equal steps, nothing random.

## Age six: Khusrau's song

Rules `nagar-song.js` (plays in Node), screen `nagar-stand6.js`, words `STANDS[6]`, pictures `art/nagar/n6/`, maps from `tools/find-song.js`.

**The story.** Amir Khusrau (1253 to 1325) lived and died in Delhi, wrote mostly in Persian and in Hindavi too, was a disciple of Nizamuddin Auliya and is buried by him,
and qawwali is still sung there in the evenings. That is sourced. The mist, the nine lamps and the five nights are ours, and the last page says so; it also says that many
Hindavi songs called his cannot be shown to be his. No line is put in his mouth. The Qutb Minar stands at the edge of the first picture as it was before 1368, four red storeys.

**What a child does.** The mist creeps **to every roof beside it**. A roof that sings is safe, and a mist with nowhere left to go lifts. A few singers a beat; a number on every
lamp says how many beats it has left as things stand, dashed roofs show where the mist goes next, and the button says how many lamps would go out. Water, trees and domes
stop it too, so the good fence is short and uses them. New each night: one mist; a fence that has to be built ahead of it; two at once; mists that are still asleep and wake on the
number written on them; and four on the last night. Once in the battle Khusrau sings himself, on five roofs at once.

**How hard it is.** Shown each roof a child keeps nine; the best roof for this beat, one at a time, keeps one; running after the mist, under one; anywhere, none.

## Age eight: Shivaji's lights

Rules `nagar-lights.js` (plays in Node), screen `nagar-stand8.js`, words `data-nagar.js` `STANDS[8]`, pictures `art/nagar/n8/`, maps from `tools/find-lights.js`.

**The story.** Shivaji had Sindhudurg built on a small island; the work began in 1664 and took about three years, with Hiroji Indulkar in charge, and there are wells of sweet
water inside. That much is sourced. The lamps on the rocks, the grey ships and the five nights are ours, and the last page says so, and says that a real light by the sea must
never be moved. He is seen from behind and says nothing: no line is put in his mouth. The grey ships have nobody aboard.

**What a child does.** Lights lamps on the rocks, and puts them out again. **Every ship sails straight to the nearest light.** The harbour light is always on, so every ship comes
home unless a lamp on a rock is nearer: a grey ship must end on the rocks, a friend must not. Every ship trails the line it will sail, with a tick or a cross where it ends, and
turns its bow the moment a lamp is lit. Five nights, one new thing each: one lamp and one ship; a friend among them; two lamps; the **bell**, when everybody is half way and the
lamps can be changed; and on the last night the tide is out at the bell, and rocks that were under the water stand above it.

**What it costs.** A ship that ends in the wrong place puts out one of the fort's nine lamps. A friend on the rocks is always fetched, wet and safe. The pilot boat brings one
friend home whatever the lamps say, once. *Show me one* names a lamp; on the last night only after one try. After a night that went badly the same night can be sailed again.

**How hard it is**, measured by counting every arrangement: the nights are held by 1 of 4, 1 of 5, 1 of 16, 3 of 484 and 3 of 4,096. Shown each lamp, a child keeps nine; reading
the lines without thinking of the bell keeps about four and a half; lamps anywhere, none. The last night cannot be held without changing a lamp at the bell.

**Its door.** The owner opened it on 26 Dec 2026 (*Battles by address*, below); every child meets it on the Battles list, at the end of age eight and in the
long game, and it says that no historian has checked it. `check-nagar lights` plays every night; `check-nagar play` holds the door and plays it by touch and by keys (`--only play --play lights` runs that one alone).
All of this is the same for Khusrau's song (`song`) and Ahilyabai's wells (`wells`).

## Age eleven: the walk to the sea

Rules `nagar-walk.js` (runs in Node), screen `nagar-stand11.js`, words `STANDS[11]`, sounds `drum()` in `sfx.js` (made in code, no recording), pictures `art/nagar/n11/` (the people and the five stretches of road are drawn; the skies are public-domain
photographs from Poly Haven). A stretch of road is 18 metres long and joins itself.

**The story.** The sea leaves salt on the beach for nothing, and the law of the time says that nobody may gather it. In 1930 Gandhi and 78 others walk about 385 km to the sea to pick some up, in 24 days. In every village they are met with drums
and cymbals, and thousands join. The child has the drum. **Nobody pushes, nobody hits back, and there is nobody to fight in it:** no police and no soldier is drawn, and what happened to the people who did the same later (more than 60,000 in prison,
hundreds beaten at Dharasana) is said once, in words, on the last page. The drummer, the five parts, the beats and the lamps are ours. No line of any song is written down and no tune is played from memory.

**What a child does.** Keep in step. The road plays eight steps, and on the gold cloth the child plays the same eight with two hands, drum and cymbals. **Every village that joins adds one beat to what was there**, so a round is always the last one
and a little more. In the first two parts every beat lies on the road; in the third only its place does; in the last two nothing does, and it has to be remembered. In the middle of the fifth the song changes and gets quicker, and nobody stops.

**Fair to a slow telephone.** A hand that is always late is measured from its own hits and allowed for, up to 140 ms. One slip in a round is forgiven, playing along while the road plays costs nothing, and *Walk slower* is always there. It needs no sound:
everything that is heard is also seen.

**How hard it is.** Every beat in its place keeps 9 of 9 lamps; a steady hand with a good memory 8.4, with a middling one 7.0; a shaky and forgetful one 4, or 6.3 with every beat shown; a telephone 160 ms late 8.0. Hammering keeps none.

**Who signs it.** A historian of the freedom movement (docs/05, rule 6: colonial rule). Until then the door is shut to children. When the owner opened eight others on 26 Dec 2026, this one was kept shut on purpose.

## Age twelve: the wheat that stands

Rules `nagar-wheat.js` (runs in Node), screen `nagar-stand12.js`, words `STANDS[12]`, pictures `art/nagar/n12/` (the plants are one drawing in five pieces; the skies behind them are public-domain photographs from Poly Haven).

**The story.** The ears are so full of grain that the tall stems cannot carry them, and the whole field lies flat after one windy night. M. S. Swaminathan and his team have many kinds of wheat, and each has something good in it. Tall wheat
falling over, the seed from Mexico, the 17 million tonnes of 1968, rust, deer and whiskers, deep roots, and the harm too much fertiliser did are sourced. The five harvests, the gold line and the lamps are ours, and the last page says so:
a real cross mixes everything, so scientists grow very many plants and test them.

**What a child does.** Breed. A plant has five parts from top to bottom: whiskers, ear, leaves, stem, roots. **The new plant takes its top from one and its bottom from the other, and the child pulls the gold line that says where.** It is
drawn before it is grown, with a tick or a cross on each part this harvest asks for. Growing one costs a season; anything can be taken back. Then the best plant is sown over the whole field and the weather comes, one thing at a time, and
each thing that is missing puts a lamp out. Once, a letter brings a seed that already has two pieces in one.

**Why it needs thinking.** Taking the best-looking cross each time wins the first harvest and fails the last one 39 times in 40, because two good halves that touch in the wrong place cannot be joined later. The question is which plants
belong together, not which one looks best now.

**How hard it is.** Shown each cross, 9 of 9 lamps; the best-looking cross every time keeps 6.3, any cross 1.7, none 0. Of every way to play the third, fourth and fifth harvests, 6 of 446, 28 of 37,956 and 12 of 56,495 lose nothing.

## Age thirteen: down to the Moon

Rules `nagar-land.js` (plays in Node, sixty equal steps a second), screen `nagar-stand13.js`, words `STANDS[13]`, pictures `art/nagar/n13/`.

**The story.** Vikram is ninety metres above the Moon. Nobody is on board, and there is no air. The hero is the team that lost the first Vikram in 2019, found out why, changed what had failed and landed the second on
23 August 2023. That, the hover at about 150 metres, the rover's six wheels and its hundred metres are sourced (Wikipedia, ISRO). The five landings, the gold line, the tired engine and the lamps are ours, and the last page
says so. The real Vikram worked its engines itself, and the page says that too.

**What a child does.** Fly. Hold a finger on the picture and the engines push; slide it and the lander leans (or hold Up, Left and Right). **The gold line is the last height at which a full push still stops it.** The dots are the way it
falls if nobody pushes, and they end in a ring with a tick on level ground or a cross on any other. New each time: straight down; a drift that nothing stops; boulders; a crater whose dust hides the ground; and one tired engine, with the
only good place between two hills. Once, it holds itself still, and the level ground is drawn in green. It can be stopped at any moment.

**After a landing that failed, change one thing.** Stronger legs, quicker turns, a better map, an eye for speed: these are what the real team changed. The change stays for the rest of the battle and the landing is given back, so
whoever falls most ends with the best lander.

**How hard it is.** On first tries, reading the lines keeps 7.7 of 9 and slow hands 3.0; the same slow hands with all four changes keep 9. The last landing goes well for about one quick player in four at the first try. Holding the engines on, or doing nothing, keeps none.

## Age seven: the king's lake

Rules `nagar-roll.js` (plays in Node), screen `nagar-stand7.js`, words `STANDS[7]`, pictures `art/nagar/n7/`, the search for the five days `tools/find-roll.js`.

**The story.** Domingo Paes, a traveller from Portugal, saw Krishnadevaraya's great tank being made at the mouth of two hills, with fifteen or twenty thousand men at work, "looking like ants", and
wrote that it had burst two or three times. That is sourced (Sewell's translation). How the stones were moved is not told, so the elephant, the rolling boulders and the five days are ours. **For the reviewer:**
the same passage of Paes tells of people killed to make the bank hold. A child is not told this, and the game does not hint at it; whether the last page should is the historian's to say.

**What a child does.** Push. **A boulder an elephant pushes rolls until something stops it**: the bank, a rock, a tree, another boulder. Touch a boulder and every road it could take is drawn, with a ring
where it would come to rest; touch the arrow, swipe the boulder, or press an arrow key. A boulder that rolls into a gap closes it. She must be able to walk to the other side of a boulder to push it. New
each day: one boulder; a boulder that has to stop another; mud, which holds a boulder until it is pushed on; a ditch, which swallows one and is ground from then on; three gaps at once. Every push can be
taken back, as often as a child likes: it is a thing to think about, not to be quick at. Once in the battle the masons set a stone.

**How hard it is.** Every day has exactly the pushes it needs and not one more. Of all the ways to push, one in 8 closes every gap on day one, one in 189 on day two, 6 in 3,262, one in 9,336, and on day five 14 in
45,713. A child who always closes the gap that offers keeps three lamps; shown each push, nine. A wrong push can always be mended, and the adviser says when to take one back.

## Age nine: Ahilyabai's wells

Rules `nagar-wells.js` (plays in Node), screen `nagar-stand9.js`, words `STANDS[9]`, pictures `art/nagar/n9/`, days from `tools/find-wells.js`.

**The story.** Ahilyabai Holkar ruled from Maheshwar from 1767 to 1795 and had wells, tanks and rest houses built for travellers, from the Himalayas to the south; the Kashi Vishwanath temple
was built again for her in 1780. That is sourced. The five days and the four parties are ours. The page says that nobody has a complete list of her works, gives no total, and says
nothing about who had broken what. She is seen from behind and says nothing. There is no enemy at all: it is the dry season.

**What a child does.** Digs a few wells, and fills them in again. **A traveller can walk three squares without water**, and every party finds its own way from water to water. Its
road is a line of dots in its own colour, with a tick where it arrives or the number of squares it is short. The party that is chosen shows how far it can get: those squares are blue, so the next well
goes at the edge of the blue. New each day: one party; two whose roads can meet at one well; bare rock, to be walked over and never dug; a river, with water all along it and one
ford; and on the last day four parties and four wells. Once in the battle a rest house: from there people walk six squares. A party that turns back puts out one lamp.

**How hard it is**, by counting every way to dig: 18 of 1,128, 6 of 12,341, 3 of 4,960, 5 of 816 and 2 of 31,465 serve everybody. Shown each well a child keeps nine; the best well for now, one at a
time, keeps one; wells anywhere, none.

## The battles, each with a link

**The first minute of a battle explains itself** (owner, 26 Dec 2026, "I don't understand seven days of rain"). It says what to do in words that stay, shows the first move on the field with a hand, and nothing
happens until the child has done something. What it shows is worked out from the field as it is, never a line written beforehand. `check-nagar play` (`first`) opens each one and leaves it alone.

Owner, 25 Dec 2026: "give me the link to play battle 1 then 2 then 3". **Battles** on Sabhyata's first page lists every one whose door is open, and each has an
address of its own: `#/game/sabhyata|battle1`, `battle2`, `battle3`, `battle4` to `battle9`, and `battle11` to `battle13` (the number is the age). Played from there a battle never uses up the one at the end of its age.
**The owner opened battles 3, 5, 6, 7, 8, 9, 12 and 13 on 26 Dec 2026**, before their reviewers had read them, and kept 11 shut. That is the owner's decision, never a sign-off: each still has `needs_review`, says who opened it, when, and who has still to read it
(`open`), and says on its first and last page that nobody has checked it. An address whose battle is not built, or whose door is shut, opens the list. `check-nagar play` types each address.

## The first minutes of the city

Owner, 25 and 26 Dec 2026: "I don't understand what is happening". The same rule as a battle's first minute, for the city itself.

- **The short game's first year is shown.** The first card lists the four lamps a child is there to light. Then a finger stands on the
  button to press, then on the plot, then on the dark button (or on "Get 2 bricks by hand" when there are no bricks). The words say the
  name that is on the button (a phone's shelf uses short names) and what the thing is for. At year two it says "now you choose", and the
  finger goes. If nothing is pressed for 20 seconds after that, Mithu points once and does nothing for them. `coach()`, `lead()`, `rest()`
  in `nagar.js`; the finger on a plot is drawn by `nagar-town.js` (`hint(c, 1)`).
- **Mithu opens with the reservoir and the kiln**, so the first rains fill something a child has just built. Followed to the letter, year
  one loses no family and sits out no season, whatever the first road gave or took (`check-nagar rules`, 108 first roads).
- **After the finger, a look ahead.** When a season turns and families would have to leave before the age is over, the page says how
  many, when, and whether from thirst or hunger ("Build nothing more, and 2 families would leave next summer, thirsty"), and a building
  says so when it changes that ("But now…", "That helps. Now…", "Now nobody would have to leave"). It is the rules played on with
  nothing more built (`rest()` in `nagar-rules.js`), never a guess. Two or three seasons off, one building can usually still stop it; one
  season off, hardly ever, so then it says "As it stands" and promises nothing.
- **A goal is earned.** A child who followed Mithu for a year and then built nothing for two used to light as many lamps as one who
  built. The first age asks for 12 families (8 came by themselves), later ages for families *in the new homes*, and the dry year counts
  every season of it, not only the summer. Doing nothing lights one lamp at most, in any age (`check-nagar rules`; `play`, `ahead: `).
- **A second year with something in it: the plan of an age** (26 Dec 2026). Played out by the rules, every age after the first was won
  with the same eight buildings in its first three seasons, and the last three had nothing to do. So each of the twelve asks for a shape
  of its own on the ground, one the arriving town does not have: homes on three sides of a grove, rocks in three corners, a square of
  four, a row of fields from the river, a court left open, a street right across, water with an orchard on each side, three on the
  water, a block of six, a line in order, a chessboard of nine, three lakes that touch. The words are `PLAN` in `data-nagar.js`, the
  shapes `SHAPE` in `nagar-rules.js`. They are the game's own puzzles and claim nothing about how a real city was laid out.
  - It is the second lamp. The first now asks for the new way *and* the families, so there are still four. A game saved before plans
    keeps the lamps it had until its next age (`s.plan`).
  - The ground shows it: gold where the right building stands, a pale one where one is wanted, and over the roofs a gold tick or a round
    picture of what belongs there. `plan()` finds the place in the town that takes least to finish, so it follows what the child does.
  - **A building can be picked up and put somewhere else**, for one work and nothing more; onto another, and the two change places.
    Never the great work, and not in the first age.
  - The great work cannot be put where it would make the plan impossible (the middle, in age twelve); the page says why.
- **A full town still gets its great work.** A child who asked Mithu half the time and built the rest by whim filled all twenty-five
  plots, and then he had nowhere to put it: 163 towns in 168. Now he keeps the last plot for it, says which building he would take down,
  and saves up for it. He lights all four lamps in about seven crowded towns in ten (`check-nagar plan`).
- **The food comes first.** Families used to work in the order things were built, so a field planted because the town was hungry stood
  empty while people left. After the first age, enough fields to feed everybody are worked before anything else (`working()`).
- **Four lamps lit, and the age can end.** Nobody has to sit out the seasons that are left; the age's battle still comes.
- **In the long game, what Mithu asks for leaves him on the screen.** Sending the explorer used to open the city's panel over him, the
  goals and the year's button. A panel he opened is put away, and leaving a city goes back to the whole map.
- **An explorer is out three years at most**, and Mithu says how many are left.
- **A thing to press has a name the child knows.** Next year, farmer, maker, teller, guard, festival, grain, craft, stories, ideas,
  treasure. A Hindi word is taught beside its meaning ("In Hindi: kisan"), never the only name a thing has. A press of the button is one
  year, so everything is counted in years, not turns. The page behind "The long game" is called that, and offers three ages or thirteen.
- `check-nagar play` (`year: `) walks the first year by the finger alone, on a phone and on a desk, and reads every button's name in all
  thirteen ages. `check-sabhyata firststeps` follows Mithu through both long games and reads every line for a word nobody has explained.

## The long game's cities are this city

Owner, 25 Dec 2026: "the cities should look like the short game cities with fixed areas for buildings… cities can expand…
currently it looks like playing two different games." So there is one city, used by both games, and all thirty-one cities of the
long game are drawn by it. The free-placement board (docs/18) and the painted plates are gone from the game.

- **The page** is the short game's: the picture, the purse, the shelf of nine, one dark button. `IND_NAGAR_STYLES` puts its styles
  in for both; `nagar-town.js` paints both. The long game adds only what it alone has: the to-do list, the people, Grow.
- **The plan** is seven plots by seven, with the middle one kept for the great work. A city opens as three by three (8 plots) and each
  growth opens one more row and one more column on the side the child points at, with arrows that stand on the picture:
  8 → 15 → 24 → 35 → 48 plots. The view draws back as the ground opens. Nothing is ever placed off a plot.
- **The nine kinds** and their thirteen forms are the same pictures under the same names. What a building gives comes from what stands beside it
  (`ADJ` in `nagar-cities.js`): two workshops side by side, a home beside its field, a tree beside homes. The best plot is ringed.
- **The great work** is the city's own monument: a plinth from the first day, then the thing itself rising inside its scaffold
  in three stages, then the thing. Where the place is one of worship or mourning that a child should not "build" (`monAllowed`), it stands from the start.
- **Buildings change with the age here too.** When an age turns, a child changes one building by hand at half price; the others of its
  kind follow when the year turns. An old one still works.
- **The ground is the real place's**: a river plain, the sea, Dholavira's salt flat, or rock (`LAND`). Water is always on the near side.
- **Old saves come across** (`NC.carry`): each building of an old city becomes the nearest of the nine, on a plot, and nothing that was
  paid for is lost; a city that shrinks keeps what stands outside its ground, dimmed, until it grows back.
- **Dangers and battles**: see the march, below.

`check-sabhyata` holds it: `twoSpots, adjacency, preview` (the promise is the payout), `grow-dir, city-grow, live-grow` (the ground), `city-room, city-hold,
city-frame` (every plot answers a finger on three screens), `look-city, look-panel, jumps` (the page), `live-city, live-still` (its life).

## The march, and the night watch

Owner, 25 Dec 2026: *"I ended the first age in the long game and there was no battle no build up nothing and I am deep into second age and no
action. Getting boring."* It was true: the first danger came at turn 30, only for ages 11 to 12, and settled itself in a line of text.

**The march (long game, free play, every band; `sabhyata.js`, THE MARCH).** Every age has a small danger about year 4 and its own battle about
year 8; after that another small one about every ten years. Each is on the road for three years first: it walks across the map toward its
city, the bell and the city's own page say how far off it is, evening falls a little earlier over the city, and a list says **what will help**.
Every tick on that list changes the battle (somebody on watch: one more lantern; a road: one more; a yard stops one who walks past). **No age
turns before its battle**, so it can never be missed; "Not tonight" always leaves, and the age still turns. A campaign chapter keeps its own dangers.
A save already in its second age that never met the gate meets it first.

| age | its battle |
|---|---|
| 1 | the Grey Army at the gate (`nagar-stand.js`) |
| 2 | the seven days of rain (`nagar-stand2.js`) |
| 3 | five hundred elephants (`nagar-stand3.js`) |
| 4 | the night of the lake (`nagar-stand4.js`) |
| 5 to 9 | the herd in the rice, Khusrau's song, the king's lake, Shivaji's lights, Ahilyabai's wells |
| 13 | down to the Moon |
| 11 | the walk to the sea, when its door is open; until then the watch |
| 12 | the wheat that stands |
| 10 | the night watch |
| small ones | a hungry herd, or a few grey scouts |

**The night watch (both games; rules `nagar-watch.js`, screen `nagar-night.js`).** Fought on the streets of the child's own city, drawn by the city's
own painter. The Grey Army comes in groups by the streets to the middle; every lamp it passes goes out. A lantern on a corner stops two of every
group that passes it, so one lantern where two ways meet does the work of two. The page says who is stopped and which lamps would go out before
the child presses go, and it is never wrong. Three charges, no chance: the same city meets the same night. In the morning the lamps are lit
again. Mithu helps once. A herd is the same page with drums, and nobody is hurt.

What is kept pays stories (up to about a seventh of what the age asks); what is lost is relit, and a herd eats some grain. Nothing is ever lost for good.
`check-nagar watch` plays eighteen cities; `check-nagar play` and `check-sabhyata march, march-fight` play it by touch and by keys.

## The next nine battles (a design; all but 10 are built)

Owner, 25 Dec 2026: "Think of other battles like this but make them more diverse in gameplay." So ages 5 to 13 do not get the three roads again.
**No two battles ask for the same kind of thinking.** What they share is what worked in the stand at the gate: one rule a child can say in a sentence;
the field shows what will happen before it does; five rounds, one new thing each, and the fifth the hard one; nine to keep; try again; nothing random.

| age | battle | what you do | the one rule | the fifth round |
|---|---|---|---|---|
| 5 | Rudrama Devi and the herd in the rice | **drive** (live, by finger or arrows) | the herd runs from her horse | two herds that join if they meet |
| 6 | Khusrau's song over Delhi | **surround** | mist creeps to every roof beside it; a roof that sings is safe; fence it in and it lifts | four mists, two of them asleep |
| 7 | Krishnadevaraya's boulders, Hampi | **push** | a boulder an elephant pushes rolls until something stops it | one boulder has to stop another |
| 8 | Shivaji's lights, Sindhudurg | **lure** | every ship sails to the nearest light: grey ones on to the rocks, friends home | the friends come in among them |
| 9 | Ahilyabai's wells | **connect** | a traveller can walk three squares without water | four parties on the road, and only four wells |
| 10 | Lakshmibai rides out, Jhansi | **slip past** | a lantern sees straight ahead; you move, then they do | somebody small to bring with you |
| 11 | The walk to Dandi | **keep in step** (rhythm and memory; built) | every village that joins makes the line longer and the step harder | the song changes, and nobody stops |
| 12 | Swaminathan's wheat | **find out** (built) | cross two plants, look at the new one before it is grown, work out which belong together | rust, drought, wind and deer in one season |
| 13 | The landing | **land it** (live) | every push costs fuel; after a crash you change one thing | the engine that gave out last time |

With the four that exist (put in their road · turn the water · read their next move · be in two places) that is thirteen battles and thirteen ways to think.

**Tried as bare rules** (25 Dec 2026, no pictures): the lights, 1,296 ways to light the posts and on a good map one is right, while chance brings home
under 2 ships of 6. The song and the wells were tried the same way and are built (above). The herd was tried with riders of six kinds and is built too, and so are the boulders. The wheat was tried by counting every way to cross, and is built. The walk was tried with nine kinds of hand and memory, and is built. The tenth has not been tried.

**What binds them.** All are Katha, our own story round a real person; none may say the person did this. No enemy is a people: in 6 and 8 it is the mist and
grey ships with nobody aboard. The walk to Dandi (11) never lets anybody strike back. **Lakshmibai (10) waits for a historian before a child sees it.**
Before writing words, find a source for each of these or leave it out: that Sindhudurg is entered by a channel between rocks (not found on 25 Dec 2026); that Khusrau was
in Delhi in 1303 (a scholar says his own books leave the siege out); elephants moving stone for the Hampi tank (reported of another dam).
The engine count and causes of the 2019 crash differ between reports, so battle 13 uses only the changes ISRO's chairman named.

**Order.** 8, 6 and 9 first, because their rules were tried (done, 25 Dec 2026); then 5, 7, 13, 12 and 11 (done, 26 Dec 2026); 10 when a historian has read it.

## Pictures and models

Rendered in Blender for this game. Every model by somebody else is credited in `app/art/nagar/CREDITS.md` and in the game, *About
this game → Who made the models* (`CREDITS`). CC BY asks for that; `check-nagar words` holds the two lists together.

## Open

- A historian for the building names and drawings; a character artist for faces.
- A battle of its own, with a known hero, for age ten (*The next nine battles*). Until then it has the night watch.
- A historian for the herd in the rice (age five), Khusrau's song (six), the king's lake (seven, and the passage in Paes named there), Shivaji's lights (eight) and Ahilyabai's wells (nine). A plant scientist for the wheat (twelve) and a space scientist for the Moon (thirteen). All are open to every child by the owner's decision (26 Dec 2026), and say that nobody has checked them.
- A historian of the freedom movement for the walk to the sea (eleven). **Its door is shut to children until one signs, or the owner opens it.**
- A historian for five hundred elephants (age three). Open by the owner's decision, 26 Dec 2026, and says so.
- A reader of the Puranas for the seven days of rain. It is open to every child by the owner's decision, and says on its first and last page that nobody has checked it.
- A historian for the night of the lake (below). It is open to every child by the owner's decision, and says on its first and last page that no
  historian has checked it. A signature takes the line away.
