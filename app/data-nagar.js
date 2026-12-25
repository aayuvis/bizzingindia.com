/* Sabhyata, the city through thirteen ages: its words (docs/35).
   HISTORY IS NEVER TYPED HERE. A fact is a path into data-sabhyata.js, where it has its source (`fact`, `riddles`,
   the raid words). What is typed is the game: what a building is called in its age, what it does in the rules,
   and small choices on a road. needs_review: no historian has checked the names and the drawings yet, and the
   game's About page says so.
   A form: [name, what the new way does]. B and K: what this age builds with, and what it makes. */
(function (W) {
  'use strict';
  var KIND = {
    home: ['Home', 'Room for 2 families'], field: ['Field', '3 grain each winter, if it gets 1 water'], tank: ['Reservoir', 'Catches 4 water in the rains and keeps 6'],
    store: ['Storehouse', 'Keeps 10 more grain from spoiling'], kiln: ['Brick kiln', '5 bricks a season. Smoky beside a home'], beads: ['Bead yard', '1 bead a season, 2 beside the market'],
    market: ['Market', 'Each winter every bead becomes 1 brick and 1 grain'], tree: ['Story tree', '1 story a season, 2 beside a home. Brings families'], gate: ['Great gate', 'The great work of this city']
  };
  /* a stop: [what happens, [one way, gains], [another way, gains]] */
  var A = [null,
    { id: 'dholavira', city: 'Dholavira', site: 'dholavira', ground: 'dry', B: ['bricks', 'brick'], K: ['beads', 'bead'], one: ['brick', 'bead'], f: KIND, great: 'dholavira.more.0',
      say: 'A plain between two streams that run for a few weeks a year. What does it need first?',
      road: { to: 'lothal', from: 'dholavira', by: 'By ox-cart, across the salt', q: 'Why has the town by the sea stopped sending beads?', mark: 'a step', fact: 'lothal.fact',
        stops: [['The salt plain is white and blinding by noon.', ['Wait, and steer by the stars', { S: 2 }], ['Go now, and beat the heat with water', { W: -1, K: 2 }]],
          ['A potter will trade only if your weights match hers. They do: neat stone cubes, each double the last.', ['Trade grain for beads', { G: -2, K: 2 }], ['Help her fire her pots', { B: 3 }]],
          ['The bead-makers have lost the song that keeps their drills in time. Kesar knows half of it.', ['Sing it together', { S: 2 }], ['Mend their kiln with them', { B: -1, K: 2 }]]],
        home: [['cubes', 'The cube weights', 'Fair measure. Every market gives 1 more grain'], ['plough', 'The crossed furrows', 'Two crops share one field. Every field gives 1 more grain when it has water']] } },
    { id: 'vaishali', city: 'Vaishali', site: 'vaishali', ground: 'mud', B: ['timber', 'log'], K: ['iron tools', 'k2'], one: ['timber', 'iron tool'], great: 'vaishali.fact',
      say: 'Forest, a big river, and iron to clear the land with.',
      f: { home: ['Mud-walled hut'], field: ['Rice field'], tank: ['Ring well', 'Draws 1 water every season'], store: ['Thatched barns'], kiln: ['Woodcutters’ yard'], beads: ['Smithy'], market: ['Market under a tree'], tree: ['Teacher’s grove'], gate: ['The assembly hall'] },
      road: { to: 'kashi', from: 'hastinapura', by: 'By ferry and forest path', q: 'Where did everyone go when they followed the rivers east?', mark: 'a boat', fact: 'kashi.fact',
        stops: [['The forest is too thick for bronze. Someone downstream has a darker, harder metal.', ['Trade grain for iron', { G: -2, K: 2 }], ['Go round, and hear the forest’s stories', { S: 2 }]],
          ['The river is wide and brown. The ferry is full.', ['Give your place to a grandmother', { S: 2 }], ['Load timber and pole across', { B: 3 }]],
          ['At sunrise the whole town is on the river steps.', ['Stay for the morning', { S: 2 }], ['Buy fine cloth for home', { G: -2, K: 2 }]]] } },
    { id: 'sanchi', city: 'Sanchi', site: 'sanchi', ground: 'mud', B: ['timber', 'log'], K: ['stonework', 'k3'], one: ['timber', 'polished stone'], great: 'sanchi.fact',
      say: 'One vast realm, and a quiet hill. Someone is writing on rocks.',
      f: { home: ['House with a balcony'], field: ['Barley and oxen'], tank: ['Dam lake', 'Fields beside it drink for free'], store: ['Raised timber granary'], kiln: ['Sawyers’ yard'], beads: ['Stone polishers'], market: ['Striped stalls'], tree: ['The written rock'], gate: ['The great stupa'] },
      road: { to: 'dhauli', from: 'pataliputra', by: 'On foot, with an elephant', q: 'Who writes on rocks when hardly anyone can read?', mark: 'a letter', fact: 'dhauli.fact',
        stops: [['A long road, and the elephant has seen a pond.', ['Let her bathe', { S: 2 }], ['Hurry her on, with grain', { G: -2, B: 4 }]],
          ['Someone at the well asks what the letters say.', ['Read them aloud, slowly', { S: 2 }], ['Teach her the first letter', { S: 1, K: 1 }]],
          ['The words are cut so deep you can read them with your fingers.', ['Trace every one', { S: 2 }], ['Help Ila sharpen her chisels', { K: 2 }]]] } },
    { id: 'nalanda', city: 'Nalanda', site: 'nalanda', ground: 'mud', B: ['bricks', 'brick'], K: ['colours', 'k4'], one: ['brick', 'colour'], great: 'nalanda.fact',
      say: 'Thousands of students, and all of them hungry. The villages must feed the books.',
      f: { home: ['Row house round a court'], field: ['Sugarcane'], tank: ['Monastery tank', 'Tells 1 story a season'], store: ['Brick vaults'], kiln: ['Great brick clamp'], beads: ['Colour-grinders'], market: ['Shops with awnings'], tree: ['Lecture court'], gate: ['The library tower'] },
      road: { to: 'ajanta', from: 'nalanda', by: 'By caravan', q: 'Where does blue come from?', mark: 'a blue dot', fact: 'ajanta.more.2',
        stops: [['The camels will not pass a patch of cane.', ['Share it with them', { G: -1, S: 2 }], ['Load the cane and go', { G: 2 }]],
          ['A trader opens a small bag. Inside is a stone bluer than the sky.', ['Trade grain for it', { G: -2, K: 2 }], ['Ask where it came from', { S: 2 }]],
          ['It is dark in the cave, and the painters need light.', ['Hold the lamp all day', { S: 2 }], ['Grind colours with Nilu', { K: 2 }]]] } },
    { id: 'thanjavur', city: 'Thanjavur', site: 'thanjavur', ground: 'pave', B: ['granite', 'stone'], K: ['bronzes', 'k5'], one: ['block of granite', 'bronze'], great: 'thanjavur.fact',
      say: 'Stone, rice and the sea wind. Share the river fairly, down to the last field.',
      f: { home: ['House with a sitting ledge'], field: ['Paddy and palms'], tank: ['Temple tank', 'Catches 2 more, and keeps 4 more'], store: ['Domed granaries'], kiln: ['Stone-cutters’ yard'], beads: ['Bronze casters'], market: ['Pillared market hall'], tree: ['Temple school'], gate: ['The great temple tower'] },
      road: { to: 'muziris', from: 'mamallapuram', by: 'By ship, on the monsoon', q: 'If one wind takes you out, what brings you home?', mark: 'a sail', fact: 'muziris.fact',
        stops: [['Kayal will not leave until the rope is tied properly.', ['Learn the knot', { S: 2 }], ['Load more stone while you wait', { B: 3 }]],
          ['Big waves. Something has to be tied down.', ['The bronze', { K: 2, G: -1 }], ['The rice', { G: 3 }]],
          ['The whole harbour smells of pepper.', ['Trade rice for pepper', { G: -2, K: 3 }], ['Listen to the sailors', { S: 2 }]]] } },
    { id: 'delhi', city: 'Delhi', site: 'delhi', ground: 'pave', B: ['stone', 'stone'], K: ['paper', 'k6'], one: ['block of stone', 'sheet of paper'], great: 'delhi.more.3',
      say: 'City upon city has stood here. Build on what was already there.',
      f: { home: ['Haveli'], field: ['Mustard and a water wheel'], tank: ['Stepwell', 'Fills even when the rains fail'], store: ['Vaulted stores'], kiln: ['Lime kiln'], beads: ['Paper-makers'], market: ['Domed bazaar'], tree: ['House of learning'], gate: ['The Qutb Minar'] },
      road: { to: 'delhi', from: 'mathura', by: 'Straight down', q: 'What is under Delhi?', mark: 'an arch', fact: 'delhi.more.1',
        stops: [['Hira taps the ground with a stick. Hollow.', ['Dig gently', { S: 2 }], ['Lift out the old stones', { B: 4 }]],
          ['A stepwell. Every flight of stairs is a drier year.', ['Climb down and fill the pots', { W: 3 }], ['Count the steps', { S: 2 }]],
          ['At the bottom, a wall far older than the well.', ['Leave it just as it is', { S: 3 }], ['Draw it on paper', { K: 1, S: 1 }]]] } },
    { id: 'hampi', city: 'Hampi', site: 'hampi', ground: 'pave', B: ['granite', 'stone'], K: ['gems', 'k7'], one: ['block of granite', 'gem'], great: 'hampi.fact',
      say: 'Boulders everywhere, and you cannot move them. Build with them.',
      f: { home: ['Long house with a shop'], field: ['Millet and chillies'], tank: ['Stone aqueduct', 'Draws 1 water a season, and fields beside it drink for free'], store: ['Tiled stone store'], kiln: ['Boulder quarry'], beads: ['Gem-cutters'], market: ['The long bazaar'], tree: ['Poets’ hall'], gate: ['The stone chariot'] },
      road: { to: 'hampi', from: 'mamallapuram', by: 'With pack-bullocks, over the hills', q: 'What makes a pair of scales fair?', mark: 'a pair of scales', fact: 'hampi.more.2',
        stops: [['The bullocks have stopped. They can smell water, and you cannot.', ['Follow them', { W: 2, S: 1 }], ['Rest them, and feed them', { G: -1, S: 2 }]],
          ['A stall-keeper’s scale sounds wrong to Malli.', ['Show him how to mend it', { S: 2 }], ['Weigh your own load again', { K: 2 }]],
          ['A boulder lies across the road.', ['Take the road round it', { S: 2 }], ['Split it for building', { B: 4 }]]] } },
    { id: 'agra', city: 'Agra', site: 'agra', ground: 'pave', B: ['red stone', 'sand'], K: ['marble inlay', 'k8'], one: ['block of red stone', 'piece of inlay'], great: 'agra.fact',
      say: 'Gardens along a river. Follow the water and everything else follows.',
      f: { home: ['House with a window seat'], field: ['Mango orchard'], tank: ['Garden channels', 'Brings 1 more family a season'], store: ['Red stone storehouse'], kiln: ['Marble yard'], beads: ['Inlay workshop'], market: ['Courtyard bazaar'], tree: ['Book workshop'], gate: ['The Taj Mahal'] },
      road: { to: 'amritsar', from: 'agra', by: 'Along the great north road', q: 'How do you feed everyone who comes?', mark: 'a leaf', fact: 'amritsar.fact',
        stops: [['A channel has silted up, and the garden is wilting.', ['Clear it with Bahar', { W: 2 }], ['Plant for shade instead', { S: 2 }]],
          ['One petal of a marble flower is missing.', ['Search the workshop floor', { S: 2 }], ['Cut a new one', { K: 2 }]],
          ['You arrive hungry, with nothing to trade. Nobody asks you to.', ['Sit in the row and eat', { G: 2, S: 1 }], ['Roll bread for the next row', { S: 3 }]]] } },
    { id: 'surat', city: 'Surat', site: 'surat', ground: 'pave', B: ['teak', 'log'], K: ['cargo', 'k9'], one: ['teak log', 'crate'], great: 'surat.fact',
      say: 'Ships under many flags, and one river to land them all.',
      f: { home: ['Merchant’s house'], field: ['Cotton'], tank: ['Courtyard rain tank', 'Homes beside it need no other water'], store: ['Harbour warehouse'], kiln: ['Teak yard'], beads: ['Shipyard'], market: ['Cloth merchants'], tree: ['Account-house'], gate: ['The wharf and the great ship'] },
      road: { to: 'surat', from: 'sopara', by: 'By teak ship', q: 'What did the captains take away, and what stayed?', mark: 'an anchor', fact: 'surat.more.2',
        stops: [['A captain wants to pay with a letter, not silver.', ['Trust the letter', { K: 2 }], ['Ask for teak instead', { B: 4 }]],
          ['A plank is letting in water.', ['Everyone bails', { S: 2 }], ['Moti mends it with teak', { B: -1, S: 1, K: 1 }]],
          ['One ship is carrying pilgrims, not cargo.', ['Let it have the good wind', { S: 3 }], ['Give them water for the voyage', { W: -1, S: 2, K: 1 }]]] } },
    { id: 'mumbai', city: 'Bombay', site: 'mumbai', ground: 'tar', B: ['iron', 'steel'], K: ['cloth', 'k10'], one: ['iron beam', 'roll of cloth'], great: 'mumbai.fact',
      say: 'Seven islands. People are filling in the sea between them.',
      f: { home: ['Chawl'], field: ['Vegetable gardens'], tank: ['Waterworks', 'Summer drinks only half as much'], store: ['Tall grain silos'], kiln: ['Iron foundry'], beads: ['Cotton mill'], market: ['Iron market hall'], tree: ['College'], gate: ['The great station'] },
      road: { to: 'kolkata', from: 'mumbai', by: 'By train, third class', q: 'How does one idea reach a whole country?', mark: 'a wheel', fact: 'kolkata.fact',
        stops: [['Everyone in the carriage speaks a different language.', ['Pass one story down the bench', { S: 3 }], ['Pass the food round', { G: -1, S: 2, K: 1 }]],
          ['The train stops for water in the middle of nowhere.', ['Help fill the engine', { W: -1, B: 4 }], ['Fill your own pots', { W: 2 }]],
          ['The printer has room for one more page.', ['A story for children', { S: 2 }], ['The price of cotton', { K: 2 }]]] } },
    { id: 'ahmedabad', city: 'Ahmedabad', site: 'ahmedabad', ground: 'tar', B: ['mud brick', 'brick'], K: ['homespun', 'k11'], one: ['mud brick', 'spool of thread'], great: 'ahmedabad.fact',
      say: 'Build it all with your own hands, and buy nothing you could make.',
      f: { home: ['Ashram cottage'], field: ['Cotton and vegetables'], tank: ['Village well', 'Draws 1 water and tells 1 story a season'], store: ['Bamboo grain store'], kiln: ['Mud-brick yard'], beads: ['Spinning shed'], market: ['Village market'], tree: ['Night school'], gate: ['The walk to the sea'] },
      road: { to: 'ahmedabad', from: 'surat', by: 'On foot', q: 'How do you win without hitting anyone?', mark: 'a thread', fact: 'ahmedabad.more.1',
        stops: [['Your feet hurt, and the next village is an hour away.', ['Sing', { S: 2 }], ['Stop and spin for a while', { K: 2 }]],
          ['A village has almost nothing, and offers you supper.', ['Eat with them', { G: 1, S: 2 }], ['Cook for them with your grain', { G: -2, S: 3, K: 1 }]],
          ['Someone tells you all to turn round.', ['Sit down, quietly, together', { S: 3 }], ['Keep walking, quietly, together', { S: 2, B: 2 }]]] } },
    { id: 'chandigarh', city: 'Chandigarh', site: 'chandigarh', ground: 'tar', B: ['concrete', 'block'], K: ['milk', 'k12'], one: ['concrete block', 'can of milk'], great: 'chandigarh.fact',
      say: 'A blank sheet of paper, and a whole city to draw on it.',
      f: { home: ['Sector house'], field: ['Wheat and a tractor'], tank: ['Dam and canal', 'Every field drinks for free'], store: ['Steel-roofed godown'], kiln: ['Cement works'], beads: ['Dairy'], market: ['Shopping arcade'], tree: ['Institute of technology'], gate: ['The Open Hand'] },
      road: { to: 'chandigarh', from: 'delhi', by: 'By jeep and country bus', q: 'How do you draw a city that is not there yet?', mark: 'an open hand', fact: 'chandigarh.more.0',
        stops: [['A village already lives where the plan says road.', ['Ask them what they need', { S: 3 }], ['Move the road a little', { B: -1, S: 2, G: 1 }]],
          ['Akash has run out of clean paper.', ['Draw in the dust', { S: 2 }], ['Measure it out in blocks', { B: 4 }]],
          ['A heap of broken plates and bangles by the road.', ['Collect the prettiest', { K: 2 }], ['Ask who is saving them', { S: 2 }]]] } },
    { id: 'bengaluru', city: 'Bengaluru', site: 'bengaluru', ground: 'tar', B: ['steel', 'steel'], K: ['software', 'k13'], one: ['steel beam', 'chip'], great: 'sriharikota.fact',
      say: 'No big river, and new ideas on every street. Look after the lakes.',
      f: { home: ['Apartment tower'], field: ['Greenhouse farm'], tank: ['A lake brought back', 'Draws 1 water, and brings 1 more family a season'], store: ['Cold store on sunlight'], kiln: ['Steel yard, wind and sun'], beads: ['Software campus'], market: ['Metro market'], tree: ['Planetarium'], gate: ['The rocket on its pad'] },
      road: { to: 'sriharikota', from: 'bengaluru', by: 'By lorry, at walking pace', q: 'What do you take with you when you leave the Earth?', mark: 'a star', fact: 'sriharikota.more.0',
        stops: [['The rocket stage is wider than the village street.', ['Everyone helps guide it', { S: 3 }], ['Take the long way', { G: -1, B: 4 }]],
          ['Flamingoes on the lake, and the road runs beside it.', ['Wait until they have eaten', { S: 2 }], ['Count them for the bird people', { S: 1, K: 1 }]],
          ['The countdown stops. Someone has seen a number she does not like.', ['Check everything again', { K: 2 }], ['Thank her, out loud', { S: 3 }]]] } }
  ];
  /* the one trouble each age is known for: the raid whose words it uses, and what the town must have ready */
  var TROUBLE = {
    flood: { raid: 'flood', name: 'A flood', need: 'Leave 2 works free', why: 'to carry the stores to high ground' }, elephant: { raid: 'elephant', name: 'Elephants', need: 'Leave 2 works free', why: 'to guide the herd past with lanterns' },
    locust: { raid: 'locust', name: 'Locusts', need: 'Leave 2 works free', why: 'to drum and smoke the swarm away' }, cyclone: { raid: 'cyclone', name: 'A cyclone', need: 'Have 3 homes built the new way', why: 'strong enough to stand in the wind' },
    storm: { raid: 'storm', name: 'A great storm', need: 'Leave 2 works free', why: 'to lash everything down' }, dry: { raid: 'dryriver', name: 'A dry year', need: 'Have 6 water kept', why: 'so nobody goes thirsty' },
    mist: { raid: 'mist', name: 'The mist', need: 'Have 5 stories to tell', why: 'to relight the lamps with' }, fire: { raid: 'fire', name: 'Fire', need: 'Have {n} water kept', why: 'for the bucket line' },
    forget: { raid: 'forget', name: 'The forgetting', need: 'Have 7 stories to tell', why: 'in the square, to everyone' }, drought: { raid: 'drought', name: 'A drought', need: 'Have 6 water kept', why: 'to last until the clouds come' },
    heat: { raid: 'heat', name: 'A long heat', need: 'Have 7 water kept', why: 'to keep the city cool' }
  };
  var MAP = { dholavira: [.1472, .4683], lothal: [.2046, .5062], hastinapura: [.3673, .3149], kashi: [.5078, .4268], vaishali: [.5677, .4081], pataliputra: [.5679, .4193], sanchi: [.3594, .4753], dhauli: [.5877, .5697], sopara: [.2202, .5911], nalanda: [.5765, .4322],
    ajanta: [.302, .5552], mathura: [.3575, .3637], mamallapuram: [.4285, .7719], thanjavur: [.3988, .8184], muziris: [.3159, .8342], delhi: [.345, .3298], hampi: [.3234, .6956], agra: [.367, .3729], amritsar: [.2786, .2416], surat: [.2211, .5433], mumbai: [.2212, .6043],
    kolkata: [.6588, .5048], ahmedabad: [.2137, .4914], chandigarh: [.3323, .2671], bengaluru: [.3553, .7557], sriharikota: [.4297, .7428] };
  /* the seal: found at another city, and what it shows is not settled. Both are said out loud */
  var SEAL = { name: 'The seal with the horned figure', what: 'A stone seal smaller than a biscuit. Somebody sits on a low seat wearing a horned crown, and around them stand an elephant, a tiger, a rhinoceros and a buffalo.',
    who: 'Some people see Shiva here, as Pashupati, friend of all animals. Others do not. Nobody can be sure, because nobody can read the writing.',
    real: 'The real one was dug up at Mohenjo-daro in 1928–29 and is in the National Museum, New Delhi. Finding it at Dholavira is our story.', src: 'National Museum, New Delhi; J. Marshall, Mohenjo-daro and the Indus Civilization (1931)' };
  /* THE IDEAS OF THE FOURTH AGE: a child takes one, for good (nagar-rules.js IDEAS). The fact under each is a path */
  var IDEAS = {
    zero: { name: 'A sign for nothing', does: 'Changing any building costs 1 less', why: 'With zero, every number has its place, and you can count a whole plan before you begin.', fact: 'who.aryabhata' },
    books: { name: 'Books, copied out', does: 'Every storyteller tells 1 more story a season', why: 'Copy a book and two cities can read it at once.', fact: 'nalanda.more.1' },
    year: { name: 'The length of the year', does: 'Every watered field gives 1 more grain', why: 'Count the days between one rains and the next, and you know when to sow.', fact: 'when.gupta.3' }
  };
  /* THE TREASURE OF THE FOURTH AGE: iron that does not rust. The real one stands in Delhi */
  var IRON = { name: 'The iron that does not rust', q: 'Two posts of iron', p: 'One is ordinary. The other was made by the best smiths of this age. Slide through the years and see.', does: 'It tells 1 story a season, for good', fact: 'delhi.more.0',
    years: ['The year they were made', '400 years later', '800 years later', '1,200 years later', '1,600 years later'], say: ['Both are new, and both shine.', 'Rain has been at the ordinary one.', 'It is red all over now, and flaking.', 'It is thin enough to snap.', 'One is dust. The other is still here.'] };
  /* THE STANDS WITH A REAL PERSON IN THEM. Everything a child reads there is here, with where it comes from.
     needs_review: a historian has not read it. `open` is the owner's to set, { to, by: 'owner', on: 'date', who }, and is never a
     sign-off: the page then says that nobody has checked it yet. Until one or the other, only a tester sees it. */
  var STANDS = {
    2: { needs_review: true, name: 'Seven days of rain',
      /* the owner's decision on 25 Dec 2026 ("open the seven days to everyone, like the gita"), never a sign-off */
      open: { to: 'everyone', by: 'owner', on: '2026-12-25', who: 'a reader of the Puranas' }, badge: '🪔 Katha: as it is told', note: 'Not yet checked by a reader of the Puranas.', by: 'somebody who knows these books',
      h: 'The sky has gone the colour of iron', p: ['The cowherds of Braj have thanked the hill that feeds them, Govardhan, and now it is raining as if a river were falling. Their herds and wagons are scattered over the whole plain.', 'Call Krishna. Then help everybody in.'],
      go0: 'Go to Braj', call: 'Call Krishna', come: 'Come in, quickly', lift: 'He puts one hand under the hill.', quote: '“…enter without delay, and fear not that the mountain will fall.”',
      begin: 'The streams are filling. There is one person to ask.', aria: 'The plain of Braj from above, with the hill at the top and the river at the bottom. Drag to dig a ditch. By keys: the arrows move the spade, Space puts it in the ground, H asks for help, U starts the day again, N lets the night come',
      who: { cows: 'The cows', potter: 'The potter’s family', calves: 'The calves', cart: 'The wagon', family: 'The weaver’s family', buffalo: 'The buffaloes', drum: 'The drummers', babies: 'The mothers', elders: 'The grandparents' },
      day: ['The water cuts the cows off. Start on the stream and draw a ditch down to the old dry bed.', 'A second stream, from the other side. Lead it down before it crosses the plain.', 'A tree has come down across the left-hand bed. Dig a way round it.', 'The river is rising, and new water runs along the foot of the hill. Turn it aside.', 'Rocks have slipped into the right-hand bed. Dig round them.', 'In the night the bank slid into your ditch. Find the water another way.', 'The hardest day, and the grandparents are still out. One more stream to turn.'],
      easy: { 2: 'An easier day. The calves and the wagon are ready. Is their way dry?', 4: 'The buffaloes are ready. Look for water on their way.' },
      clear: 'Let the night come when you like.', tired: 'Everybody’s arms are tired. Let the night come, or start this day again.', ask: 'The old herder draws a line on the ground: “I would dig there.”', spade: ['The spade is in the ground. Move, and it digs.', 'The spade is up.'],
      fetch: '{who}: the river was too close. The cowherds went out with lamps and brought them in, wet and safe.', last: 'The last night. Everybody is under the hill.', night: ['Somebody starts a song under the hill. The rain goes on.', 'The cows are milked, and everybody has a cup.', 'The children ask if his arm is tired. He laughs.', 'They have put their own sticks under the hill, to help him hold it.', 'It is warm and crowded, and it smells of cows.', 'Six nights. Nobody is frightened any more.'],
      stop: 'Listen. It has stopped.', end: ['All nine came in dry, and nobody was left outside.', '{n} came in dry, and the rest were fetched. Nobody was left outside.', 'They all came in soaked, and they all came in. You can try the ditches again.'],
      morning: { h: 'He puts the hill back where it was', p: ['Seven days he held it, and he could have held it alone. In the way many families tell it, the cowherds put their own sticks under it all the same.', 'The day after Diwali, many families build a small hill of food and walk round it to say thank you. Yours may do something else. Ask.'] },
      truth: { h: 'What is told, and what is ours', yes: ['The Bhagavata Purana, the Harivamsha and the Vishnu Purana all tell it: seven days of rain, one hand under the hill, and room for every family, herd and wagon.', 'In the Vishnu Purana the rain is Indra’s, and at the end he and Krishna embrace as friends.', 'At Mamallapuram, by the sea in Tamil Nadu, the whole scene was carved into a rock about 1,350 years ago. Under the hill, somebody is calmly milking a cow.', 'One of his names, Giridhar, means the one who holds up the hill.'],
        no: 'The ditches, the nine groups and the numbers are our game. We do not draw Krishna in it: he is where the light is. You can see him in the story, The Hill That Became an Umbrella.' },
      sources: ['Vishnu Purana, book 5, chapters 11 and 12, translated by H. H. Wilson (1840), where the words in quotation marks come from', 'Bhagavata Purana, book 10, chapters 24 to 27', 'UNESCO World Heritage List no. 249, Group of Monuments at Mahabalipuram (Krishna Mandapa)'] },
    3: { needs_review: true, name: 'Five hundred elephants', badge: '🪔 Katha, built on 📜 Itihaas', note: 'Not yet checked by a historian.', by: 'a historian',
      h: 'An army is at the river', p: ['It is about 305 BCE. Seleucus rules from Babylon almost to India, and he has brought his army to the Indus. Behind you are nine stores of grain, and the winter is coming.', 'You stand with Chandragupta. Chanakya is beside him, and he would always rather talk than fight.'],
      go0: 'Stand at the river', aria: 'The fields by the Indus from above: five lanes, five deep, with the river at the top and nine grain stores at the bottom. By keys: 1 to 4 choose who moves, the arrows move them, N lets everybody go, U takes it back, H asks Chanakya',
      who: { king: 'The king', e1: 'Moti', e2: 'Megh', bow: 'Archers' }, foe: { R: 'Riders', S: 'Long spears' },
      day: ['Horses will not stay next to an elephant. Tap a light field, and bring one up beside them.', 'Long spears push back whoever stands in front. Bring an elephant to their side. The archers hold one company still.', 'Everybody is coming today. The rafts show you who is next.'],
      road: 'Leave them a road home. Somebody who is shut in runs straight through you.',
      hint: 'Chanakya draws in the dust: “I would stand here.”', none: 'Chanakya nods. “I would stay just as you are.”',
      did: { home: ['One company turns for home.', '{n} companies turn for home.'], grain: ['One store is emptied.', '{n} stores are emptied.'], shut: 'They had no road home, so they ran straight through.', pin: 'The archers hold one company still.', quiet: 'Nobody gets past.', push: 'The long spears push you back a field.' },
      night: ['The first day is over. {n} of 9 stores are full.', 'The second day is over. {n} of 9 stores are full.', 'The third day is over. {n} of 9 stores are full.'],
      offer: 'Both armies are tired. Chanakya says: “Ask him to talk now. You are strong enough to be kind.”',
      dawn: 'The king’s elephant walks out alone between the two armies. Nobody throws anything.',
      table: { q: 'What will you give him?', p: 'Seleucus has a war waiting for him, far away in the west. The king he is fighting there has thousands of horses.', give: { eleph: ['Five hundred elephants', 'They eat all day'], gold: ['A cart of gold', 'It takes ten oxen to pull'], grain: ['The grain', 'Nine stores of it'] }, no: { gold: 'He is polite about it. “I have gold. What I need is something that stops horses.”', grain: 'Chanakya coughs. “And what will the city eat?”' },
        q2: 'And what will you ask him for?', p2: 'He is looking at the elephants. He would give a good deal for them.', ask: { land: ['The mountain lands', 'High, cold and full of passes'], horse: ['His horses', 'Fast, and beautifully brushed'], crown: ['His crown', 'A plain white band'] }, no2: { horse: 'Chanakya shakes his head. “Then the mountain passes stay his, and we stand here again next year.”', crown: 'He stands up. Nobody gives that. Chanakya asks him, very politely, to sit down again.' },
        old: 'An old book with Chanakya’s name on it says: “When the advantages derivable from peace and war are of equal character, one should prefer peace.”', src: 'Kautilya’s Arthashastra, book 7, chapter 2, translated by R. Shamasastry (1915). Scholars think several people wrote it, and later than this.', yes: 'Both of them think they have the best of it. That is how you know it is a good one.' },
      end: ['All nine stores, and not one company shut in.', 'Morning, with {n} stores full. It is enough for the winter.', 'A thin winter, and the city is still here. You can stand again, knowing more.'], cart: 'You always left them a road home, so Seleucus sends back a cart of grain.',
      morning: { h: 'Five hundred elephants walk west', p: ['The two families agree on a wedding, and the mountain lands change hands without a battle for them.', 'Later a man called Megasthenes came many times to visit Chandragupta, and wrote down what he saw. Some of it can still be read.'] },
      truth: { h: 'What is true, and what is ours', yes: ['Appian says Seleucus crossed the Indus and fought Chandragupta, until they agreed on peace and a marriage.', 'Strabo says he gave land, and was given five hundred elephants.', 'In 301 BCE he won a great battle in the west. His elephants stood where the other side’s horsemen needed to ride back.', 'Arrian says horses are afraid of elephants.'],
        no: 'Nobody wrote down how the fighting at the river went. The three days, the field, the talk at the table, Moti and Megh are ours. Chanakya’s stories come from books written hundreds of years later. Nobody knows what any of them looked like.' },
      sources: ['Appian, The Syrian Wars 55, translated by Horace White (1899)', 'Strabo, Geography 15.2.9, translated by H. C. Hamilton and W. Falconer', 'Plutarch, Life of Demetrius 29, Dryden translation revised by A. H. Clough', 'Arrian, Anabasis of Alexander 5.6 and 5.10, translated by E. J. Chinnock (1884)', 'Justin 15.4, translated by J. S. Watson'] },
    4: { needs_review: true, name: 'The night of the lake',
      /* the owner's decision on 25 Dec 2026 ("open the lake battle to everyone, like the gita"), never a sign-off */
      open: { to: 'everyone', by: 'owner', on: '2026-12-25', who: 'a historian' }, badge: '🪔 Katha, built on 📜 Itihaas', note: 'Not yet checked by a historian.',
      h: 'Two places need the king tonight', p: ['It has rained for days. The wall of the lake Sudarshana has burst, and the town below it is wide awake. The same night, raiders are coming through the mountain pass.', 'You ride with Skandagupta. Send each company where it is needed most.'],
      go0: 'Ride with the king', place: ['Pass', 'Lake'], watch: ['Dusk', 'Midnight', 'Before dawn'],
      who: { shield: ['Shields'], archer: ['Archers'], horse: ['Horses'], eleph: ['Elephants'], town: ['Townspeople'], king: ['The king'] },
      say: ['Choose a company, then tap the pass or the lake.', 'Most of the raiders come now. Changing place takes a whole watch, but not for the horses.', 'The raiders are tired. The water is not.'],
      go: 'The watch begins.', held: ['The pass holds', 'The hole gets smaller'], kept: ['The raiders turn for home.', 'The hole is smaller.'], lost: ['Some slip past in the dark.', 'The water tears the hole wider.'],
      end: ['All nine lamps. The children will sing about this.', 'Morning, with {n} lamps still lit. The others are lit again from those.', 'A hard night, and the town is still here. You can ride again, knowing more.'],
      trust: { q: 'Whom do you trust with the lake?', p: 'You cannot be in two places. What matters most in the person you choose?', name: 'Chakrapalita',
        of: { truth: ['Somebody who tells the truth', 'Adds 2. Nobody loses a watch on the road'], calm: ['Somebody calm, who keeps their head', 'Adds 3 at the lake'], love: ['Somebody the town loves', 'Adds 2. The townspeople do 1 more'] },
        real: 'The rock says the king thought for many days and nights about who should look after this land, and found just one man, Parnadatta. Parnadatta tested his own son, Chakrapalita, and gave him the city. It was Chakrapalita who had the lake mended.', src: 'the Junagadh rock inscription, translated by J. F. Fleet (1888), no. 14' },
      morning: { h: 'The lake is whole again', p: ['It took two months of work. The rock says the new wall was a hundred cubits long, built to last for all time, with geese, herons and swans on the water.'] },
      truth: { h: 'What is true, and what is ours', yes: ['A rock at Junagadh, in Gujarat, says the lake burst at night after long rain, and that the people stayed awake all night asking what to do.', 'A pillar at Bhitari says Skandagupta once spent a whole night on the bare ground, and that he fought the Hunas.', 'At Eran a temple was built in the first year of a Huna king, Toramana. People who come as raiders can stay as neighbours.'],
        no: 'Putting both on one night is our story: the pillar does not say where or when he met the Hunas. So are the companies, the numbers and your choice. Nobody knows what any of them looked like.' },
      sources: ['J. F. Fleet, Corpus Inscriptionum Indicarum III: Inscriptions of the Early Gupta Kings (1888): no. 14 Junagadh rock (Gupta years 136 to 138, about 455 to 458 CE), no. 13 Bhitari pillar, no. 36 Eran boar'] }
  };
  /* the people whose models are in the pictures, CC BY 4.0: with their links in art/nagar/CREDITS.md */
  var CREDITS = [['Asian Elephant', 'Dhruvin743'], ['Elephant', 'Sandeep Kakani'], ['Broken Elephant Statue at Hampi', 'renderman47'], ['Rhino Animation Walk', 'GremorySaiyan'], ['Tiger', 'Nyilonelycompany'], ['Big Fat Bull Rigged Test Frame', 'Nyilonelycompany'], ['Carabao', 'salarchana55'], ['Charkha', 'Aplis'], ['Animated Rigged Horse With Saddle', 'ayanahmadbutt'], ['Small swan', 'darwinmuseum.ru']];
  /* THE NIGHT WATCH: ours, and it says so. Nobody real is in it, and it claims nothing about any age */
  var WATCH = {
    badge: '🪔 Katha: our own story', h: 'The Forgetting comes by night',
    p: ['Grey soldiers are on the road to {city}. There is nobody inside the armour. They walk the streets to the middle of the city, and every lamp they pass goes out.', 'Put your lantern bearers on the right corners.'],
    morning: { h: 'Morning', p: ['The lamps that went out are lit again, one from another. That is how a city remembers.'] },
    truth: 'The Grey Army is our own story. No real army is meant.'
  };

  W.IND_NAGAR = { needs_review: true, KIND: KIND, AGES: A, TROUBLE: TROUBLE, MAP: MAP, SEAL: SEAL, IDEAS: IDEAS, IRON: IRON, STANDS: STANDS, WATCH: WATCH, CREDITS: CREDITS };
})(window);
