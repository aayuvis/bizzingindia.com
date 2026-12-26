/* Bizzing India — PLAY · Kaal Nadi, the River of Time (games spec §5.1; docs/32, docs/34).

   History is a river, and the river is the board: it runs from long ago to now, down a phone and
   across a desk, with stepping stones for the moments and a tortoise who walks them. A moment is a
   PICTURE and three or four words; its date and its story are what a child gets for placing it.

     L1  which came first      two pictures, one tap
     L2  three in order        tap what came first, then next: the pictures move onto their stones
     L3  on the river          five moments stand with their dates; which stone is the new one's?
     L4  before or after       a landmark stands mid-river; send each moment upstream or down
     L5  out of place          a row in order but for one: find it, and watch it go home
     and every round ends with the river the child made: walk it once, stone by stone, and read it.

   EDITORIAL (docs/05, binding — this file writes no history):
   - Every card is a `moments[]` entry of app/data-itihaas.js, read at run time: its sentence, its
     `when` exactly as written, and its era's `sources[]`. The span used for ordering is PARSED from
     that `when`; a `when` the parser cannot read ("the years after") is not dealt at all.
   - PLATES gives each moment its picture and its short title. A title is made of the moment's own
     words (check-kaalnadi `titles`), never holds a year, and the line said on a right answer is cut
     from the app's text, letter for letter. A picture is the app's own plate of that very place or
     thing, or a scene drawn here from its painted kit. A moment with no picture that belongs to it
     is not dealt.
   - Contested chronology is never scored: a `when` the data marks as argued stands only in the
     "Historians are still arguing" line on the walk, with nothing to tap.
   - Sensitive topics are not in this game: an era gated to 11+, flagged needs_review or carrying a
     partition_gate is left out whole, and so is any moment whose words touch Partition, caste,
     famine, communal or colonial violence.
   - 📜 Itihaas on every round. The card set waits for the named reviewer (review: true).

   Contract (docs/32): engine(host, opts, done); opts.answer() once per item at its first attempt;
   a missed item comes back once before the round ends and is not reported again. */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : null;
  if (!W) return;
  var D = W.document;

  /* ================================================================ THE PICTURES
     id: [short title, the line said when it is placed, picture, what the picture shows]
     The line is cut from the moment's own sentence or its era's page. ct = the time map's city
     plates, sab = Sabhyata's, story = a story's plate, bh = Bhugol's, draw = a scene below. */
  var PLATES = {
    'harappa.0': ['Big planned cities', 'straight streets and drains running underneath', 'ct/x-harappa', 'Harappa'],
    'harappa.1': ['Harappan beads travel by ship', 'turn up in Mesopotamia, far to the west', 'ct/lothal', 'the dock at Lothal'],
    'harappa.2': ['Dholavira stores the monsoon', 'a desert city that farmed the rain', 'ct/dholavira', 'Dholavira'],
    'harappa.3': ['The cities slowly empty', 'the rivers may have shifted, the rains grown thin', 'ct/x-mohenjo', 'Mohenjo-daro'],
    'harappa.4': ['Digging up a lost city', 'one of the great surprises of archaeology', 'ct/rakhigarhi', 'a dig at Rakhigarhi'],
    'vedic.2': ['Learning to work iron', 'their plain grey pottery still turns up in digs', 'sab/vidya-iron', 'an iron-worker’s fire'],
    'vedic.3': ['The Upanishads', 'long conversations full of questions', 'draw/gurukul', 'a teacher in the forest'],
    'vedic.4': ['UNESCO lists Vedic chanting', 'the sound itself, still being handed on', 'draw/chant', 'children learning by ear'],
    'buddha-age.0': ['Sixteen big states', 'some ruled by kings, some by assemblies', 'sab/vaishali', 'the assembly at Vaishali'],
    'buddha-age.3': ['India’s first coins', 'silver pieces punched with tiny marks', 'draw/coins', 'punch-marked silver'],
    'maurya.0': ['Chandragupta Maurya takes the throne', 'with his sharp adviser Chanakya beside him', 'sab/pataliputra', 'Pataliputra'],
    'maurya.1': ['A Greek ambassador comes to stay', 'Chandragupta faces Seleucus, one of Alexander’s generals', 'ct/pataliputra', 'Pataliputra’s walls'],
    'maurya.2': ['Ashoka becomes emperor', 'the lions from the top of his pillar at Sarnath are the emblem on your passport', 'ct/sanchi', 'Sanchi, begun in his time'],
    'maurya.3': ['The Kalinga war changes Ashoka', 'he says so himself, in stone', 'ct/dhauli', 'the edict rock at Dhauli'],
    'maurya.5': ['The Mauryan empire ends', 'overthrown by his own general', 'ct/vaishali', 'the old pillar at Vaishali'],
    'gupta.0': ['The Gupta line begins', 'Chandragupta I begins the Gupta line in Magadha', 'bh/ganga-at-patna-br', 'the Ganga in Magadha'],
    'gupta.1': ['The age of the poet Kalidasa', 'Kalidasa wrote plays people still perform', 'draw/cloud', 'the cloud in his poem'],
    'gupta.2': ['Faxian walks from China', 'writes down what he sees', 'draw/faxian', 'a walker in the mountains'],
    'gupta.3': ['Aryabhata says the Earth spins', 'here is the length of the year, very nearly right', 'story/sci-aryabhata', 'Aryabhata teaching'],
    'gupta.4': ['Painting the Ajanta caves', 'faces you can still read across fifteen centuries', 'sab/ajanta', 'the caves at Ajanta'],
    'gupta.5': ['The Gupta empire fades', 'the numbers, the poems and the paintings stay', 'ct/ajanta', 'the caves at Ajanta'],
    'souths.0': ['Tamil poets of the Sangam', 'about love, war, rain and the sea', 'sab/madurai', 'poets at Madurai'],
    'souths.2': ['Temples carved at Mamallapuram', 'whole temples out of living rock', 'ct/mamallapuram', 'the shore at Mamallapuram'],
    'souths.4': ['Vijayanagara is founded', 'one of the largest cities on Earth', 'sab/hampi', 'the market at Hampi'],
    'souths.5': ['Vijayanagara is abandoned', 'Hampi’s ruins are what remains', 'ct/hampi', 'the ruins at Hampi'],
    'chola.0': ['The Cholas begin their climb', 'Vijayalaya takes Thanjavur', 'bh/kaveri-delta-tn', 'the Kaveri delta'],
    'chola.1': ['A village draws names from a pot', 'the rules for choosing their committees', 'sab/vidya-panchayat', 'a village meeting'],
    'chola.2': ['The great temple at Thanjavur', 'its tower among the tallest things ever raised in India till then', 'ct/thanjavur', 'the temple at Thanjavur'],
    'chola.3': ['Ships across the Bay of Bengal', 'the boldest overseas strike of any Indian kingdom', 'sab/vidya-monsoon', 'a ship under sail'],
    'chola.4': ['Rajendra builds a new capital', 'the town of the Chola who took the Ganga', 'sab/vidya-temple', 'a temple going up'],
    'chola.5': ['Casting the great bronzes', 'a wax model, a clay mould, molten metal', 'draw/bronze', 'a bronze workshop'],
    'temple-builders.0': ['Xuanzang studies at Nalanda', 'its towers and its thousands of students', 'sab/nalanda', 'Nalanda'],
    'temple-builders.1': ['Kailasa is cut from rock', 'it was carved down, starting from the top of the cliff', 'draw/kailasa', 'a temple cut into a cliff'],
    'temple-builders.2': ['Pala kings found Vikramashila', 'students come from Tibet, China and Southeast Asia', 'ct/nalanda', 'Nalanda, which they also kept'],
    'temple-builders.3': ['The Khajuraho temples', 'gods, dancers, musicians and everyday life', 'draw/khajuraho', 'a temple with many towers'],
    'temple-builders.4': ['Atisha crosses to Tibet', 'he is remembered to this day', 'bh/nathu-la-sk', 'a mountain pass'],
    'temple-builders.5': ['Konark, the giant chariot', 'twelve pairs of carved wheels', 'ct/konark', 'Konark'],
    'sultanate-mughal.0': ['The Delhi Sultanate begins', 'the Qutub Minar is already rising over the city', 'sab/delhi', 'the Qutub Minar'],
    'sultanate-mughal.1': ['Razia Sultan rules Delhi', 'centuries before most of the world would try it', 'story/it-razia-sultan', 'Razia at court'],
    'sultanate-mughal.2': ['Babur begins the Mughal line', 'writes honestly about all of it in his diary', 'sab/vidya-chahbagh', 'a garden in four parts'],
    'sultanate-mughal.3': ['Akbar hosts his debates', 'asked scholars of every faith to argue in front of him', 'story/ab-shorter-line', 'Akbar’s court'],
    'sultanate-mughal.4': ['Craftsmen raise the Taj Mahal', 'white marble that changes colour with the light', 'ct/agra', 'the Taj Mahal'],
    'marathas-sikhs.0': ['The line of Gurus begins', 'a kitchen where everyone eats together', 'story/sk-langar-akbar', 'a langar'],
    'marathas-sikhs.1': ['Lachit turns back a fleet', 'On the Brahmaputra at Saraighat', 'draw/saraighat', 'boats on the Brahmaputra'],
    'marathas-sikhs.2': ['Shivaji is crowned', 'built a state from mountains the empires could not hold', 'draw/raigad', 'a hill fort'],
    'marathas-sikhs.3': ['The Khalsa is founded', 'Guru Gobind Singh founds the Khalsa at Anandpur', 'draw/khanda', 'the Khanda'],
    'marathas-sikhs.4': ['Maratha power spreads', 'much of India answers to Pune', 'bh/western-ghats-sahyadri-mh', 'the Sahyadri hills'],
    'marathas-sikhs.5': ['Ranjit Singh rules from Lahore', 'wearing the Koh-i-noor on his arm', 'ct/x-lahore', 'Lahore'],
    'modern.0': ['The Constitution comes into force', 'every adult, one vote, from the very start', 'sab/vidya-samvidhan', 'the Constitution'],
    'modern.1': ['The first general election', 'many voting by picture symbols', 'draw/ballot', 'a ballot box'],
    'modern.2': ['The Green Revolution', 'turn food shortage into food surplus', 'sab/vidya-harit', 'fields and a canal'],
    'modern.3': ['Aryabhata, the satellite', 'becomes India’s first, launched into orbit', 'sab/vidya-satellite', 'building the satellite'],
    'modern.4': ['Mangalyaan reaches Mars', 'on the first attempt — no country had done that before', 'draw/mars', 'the craft going round Mars'],
    'modern.5': ['Chandrayaan lands on the Moon', 'the first craft from any country to reach there', 'draw/moon', 'a lander on the Moon'],
    /* argued over: never dealt, only named on the walk */
    'vedic.0': ['The hymns of the Rigveda are composed'],
    'buddha-age.1': ['Siddhartha becomes the Buddha'],
    'buddha-age.4': ['The Buddha’s followers gather at Rajgir']
  };
  var DIRS = { ct: 'art/itihaas/ct/', sab: 'art/sabhyata/', story: 'art/story/', bh: 'art/bhugol/' };

  /* the scenes with no plate: the app's painted kit on a drawn ground, flat and solid */
  function im(src, x, y, w, h) { return '<image href="' + src + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/>'; }
  function scene(body, sky) { return '<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="160" height="100" fill="' + sky + '"/>' + body + '</svg>'; }
  function hill(d, f) { return '<path d="' + d + '" fill="' + f + '"/>'; }
  function coin(x, y, r, marks) { return '<circle cx="' + x + '" cy="' + (y + 2.5) + '" r="' + r + '" fill="#7C8794"/><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#D5DCE3"/><circle cx="' + x + '" cy="' + y + '" r="' + (r - 3) + '" fill="none" stroke="#A9B4BF" stroke-width="1.6"/><g transform="translate(' + x + ' ' + y + ')" stroke="#5B6672" stroke-width="2.2" fill="none" stroke-linecap="round">' + marks + '</g>'; }
  var SUN = (function () { var o = '<circle r="3.4"/>', i, a; for (i = 0; i < 8; i++) { a = i * Math.PI / 4; o += '<path d="M' + (6 * Math.cos(a)).toFixed(1) + ' ' + (6 * Math.sin(a)).toFixed(1) + 'L' + (9.5 * Math.cos(a)).toFixed(1) + ' ' + (9.5 * Math.sin(a)).toFixed(1) + '"/>'; } return o; }());
  var DRAW = {
    gurukul: function () { return scene(hill('M0 62Q40 44 84 58T160 50V100H0Z', '#5FA85A') + hill('M0 78Q60 66 160 76V100H0Z', '#86C36B') + im('art/kit/bd-gurukul/0.png', 4, 8, 104, 88) + im('art/kit/fg-acharya/0.png', 104, 30, 46, 62), '#FFD98A'); },
    chant: function () { return scene('<g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M38 34Q28 20 38 6M26 40Q8 20 26 0M122 34Q132 20 122 6M134 40Q152 20 134 0"/></g>' + hill('M0 74Q80 56 160 74V100H0Z', '#F1B24A') + im('art/kit/fg-teacher/0.png', 30, 14, 100, 82), '#7FB6E8'); },
    coins: function () { return scene(hill('M0 66H160V100H0Z', '#8E4B2B') + '<path d="M0 66H160" stroke="#6E3517" stroke-width="3"/>' + coin(46, 60, 25, SUN) + coin(116, 62, 24, '<path d="M-10 7L-5 -3L0 7M0 7L5 -3L10 7M-11 7H11"/>') + coin(82, 38, 22, '<path d="M0 -9V9M-9 0H9"/><circle cx="-6" cy="-6" r="1.4"/><circle cx="6" cy="-6" r="1.4"/><circle cx="-6" cy="6" r="1.4"/><circle cx="6" cy="6" r="1.4"/>') + coin(82, 80, 17, '<path d="M-7 2Q0 -9 7 2M-4 5Q0 -1 4 5"/>'), '#E9A34C'); },
    faxian: function () { return scene(im('art/bhugol/lamayuru-moonland-la.jpg', -9, 0, 178, 100) + im('art/kit/fg-pilgrim/0.png', 52, 22, 58, 74), '#F3DDB4'); },
    cloud: function () { return scene(im('art/bhugol/satpura-range-mp.jpg', -9, 0, 178, 100) + '<g fill="#6E7FA8"><circle cx="52" cy="36" r="17"/><circle cx="76" cy="27" r="22"/><circle cx="102" cy="35" r="18"/><path d="M44 36H112V53H44Q36 53 36 45T44 36Z"/></g><g fill="#93A3C8"><circle cx="50" cy="31" r="11"/><circle cx="73" cy="20" r="15"/><circle cx="99" cy="29" r="11"/></g>' +
      '<g stroke="#5B79B8" stroke-width="2.4" stroke-linecap="round"><path d="M52 60l-3 8M66 60l-3 8M80 60l-3 8M94 60l-3 8M108 60l-3 8"/></g>', '#BFD6E8'); },
    bronze: function () { return scene(hill('M0 60H160V100H0Z', '#B5713A') + im('art/sabhyata/sp/workshop.png', -2, -2, 118, 96) + im('art/kit/fg-karigar/0.png', 92, 34, 60, 62), '#F7C873'); },
    kailasa: function () {
      return scene('<path d="M0 24H160V100H0Z" fill="#B9774A"/><path d="M0 24L22 12L58 20L92 9L130 18L160 10V26H0Z" fill="#C98A58"/><path d="M34 100V38H126V100Z" fill="#6B3E22"/>' +
        '<path d="M50 100V72H60V60H68V48H74V40H86V48H92V60H100V72H110V100Z" fill="#E3B383"/><path d="M74 40Q80 28 86 40Z" fill="#E3B383"/><g fill="#8E5731"><path d="M74 100V82H86V100ZM56 88h8v12h-8zM96 88h8v12h-8z"/><path d="M50 72h60v3H50zM60 60h40v3H60zM68 48h24v3H68z"/></g>' +
        '<g fill="#5FA85A"><circle cx="16" cy="13" r="8"/><circle cx="27" cy="11" r="6"/><circle cx="140" cy="12" r="8"/><circle cx="150" cy="8" r="6"/></g>', '#9ED3F0'); },
    khajuraho: function () { return scene('<circle cx="128" cy="24" r="12" fill="#FFF0B8"/>' + hill('M0 66Q80 50 160 64V100H0Z', '#7DBB63') + im('art/kit/mn-plinth/0.png', 24, 2, 112, 96), '#FFB27A'); },
    saraighat: function () { return scene(im('art/bhugol/brahmaputra-as.jpg', -9, 0, 178, 100) + im('art/sabhyata/sp/boat.png', 78, 30, 72, 44) + im('art/kit/vh-boat-river/0.png', 6, 36, 66, 62), '#9FD0E8'); },
    khanda: function () { return scene('<path d="M0 0H160V100H0Z" fill="#1F4E8C"/><circle cx="80" cy="50" r="45" fill="#2C66B0"/>' + im('art/av/khanda.webp', 38, 8, 84, 84), '#1F4E8C'); },
    ballot: function () {
      return scene(hill('M0 72H160V100H0Z', '#4E9E77') + '<path d="M42 44H118L112 92H48Z" fill="#7C8896"/><path d="M38 34H122V46H38Z" fill="#96A2AF"/><path d="M62 39H98" stroke="#2B323A" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M66 6H94V38H66Z" fill="#FFFDF8" stroke="#D5CDB8" stroke-width="1.5"/><path d="M80 12l2.6 5.6 6 .7-4.5 4.1 1.3 6-5.4-3-5.4 3 1.3-6-4.5-4.1 6-.7Z" fill="#E4572E"/>' +
        '<g fill="none" stroke="#FFFDF8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M56 58h12v14H56zM59 58v-3h6v3"/><circle cx="80" cy="66" r="8"/><path d="M80 60v12M74 66h12M96 74V58M96 58q7 3 6 9q-6 0-6-9"/></g>', '#BFE3F5'); },
    raigad: function () {
      return scene(im('art/bhugol/western-ghats-sahyadri-mh.jpg', -9, 0, 178, 100) + '<path d="M18 100L40 56Q80 42 122 56L146 100Z" fill="#7E5A3A"/><path d="M40 56Q80 42 122 56L126 64Q80 50 36 64Z" fill="#6C9A4E"/><path d="M50 52V32h8v5h7v-5h8v5h14v-5h8v5h7v-5h8V52Z" fill="#D9BE93"/><path d="M50 52h60v5H50z" fill="#A88559"/><path d="M78 60L96 68L70 77L100 87L74 100" fill="none" stroke="#C9A274" stroke-width="4.5" stroke-linejoin="round"/><path d="M34 70l10 6M118 68l8 7M40 88l8 5M116 90l10 4" stroke="#6A4A2F" stroke-width="3" stroke-linecap="round"/><path d="M73 57V46q7-9 14 0v11z" fill="#4A2F1C"/>' +
        '<path d="M80 37V8" stroke="#4A2F1C" stroke-width="2.6" stroke-linecap="round"/><path d="M81 9L112 14L100 20L110 27L81 24Z" fill="#F07A1E"/>', '#F6D9A2'); },
    mars: function () {
      return scene('<g fill="#fff"><circle cx="16" cy="20" r="1.3"/><circle cx="40" cy="8" r="1"/><circle cx="30" cy="82" r="1.3"/><circle cx="150" cy="86" r="1.2"/><circle cx="10" cy="58" r="1"/></g><circle cx="112" cy="52" r="33" fill="#D9582F"/><path d="M86 34q22 8 38-7q10 6 15 14q-20 14-52 6zM82 62q22-8 38 4t22 0q-6 14-22 18q-28 0-38-22z" fill="#B7431F"/><ellipse cx="112" cy="52" rx="62" ry="17" transform="rotate(-16 112 52)" fill="none" stroke="#9FC4F2" stroke-width="1.8" stroke-dasharray="4 5"/>' +
        '<g transform="translate(46 64) rotate(-16)"><path d="M-11 -10H11V10H-11Z" fill="#F2B632"/><path d="M-11 -10H11V-4H-11Z" fill="#D9971C"/><path d="M12 -8h26V8H12z" fill="#2C4C8C"/><path d="M20 -8V8M29 -8V8M12 0h26" stroke="#7FA2E0" stroke-width="1.4"/><path d="M-11 0h-6" stroke="#E7EAF0" stroke-width="3"/><path d="M-17 -10q-9 10 0 20z" fill="#E7EAF0"/></g>', '#141A33'); },
    moon: function () {
      return scene('<g fill="#fff"><circle cx="20" cy="16" r="1.4"/><circle cx="52" cy="8" r="1"/><circle cx="68" cy="24" r="1.3"/><circle cx="146" cy="44" r="1.3"/><circle cx="34" cy="36" r="1"/></g><circle cx="122" cy="24" r="15" fill="#3E8FD8"/><path d="M110 18q8-8 15-3q-2 8-9 6q-3 6-7 3zM124 30q8-3 9 2q-4 5-8 4z" fill="#7CC46B"/>' +
        hill('M0 70Q50 56 100 66T160 62V100H0Z', '#C9CDD6') + '<g fill="#A9AEBA"><ellipse cx="24" cy="84" rx="14" ry="5"/><ellipse cx="136" cy="80" rx="12" ry="4"/><ellipse cx="108" cy="92" rx="9" ry="3"/></g>' +
        '<g stroke="#5B4A20" stroke-width="3" stroke-linecap="round"><path d="M62 68L50 84M94 68L106 84M70 70V84M86 70V84"/></g><g fill="#5B4A20"><ellipse cx="50" cy="85" rx="6" ry="2"/><ellipse cx="106" cy="85" rx="6" ry="2"/></g><path d="M56 46H100V70H56Z" fill="#F2B632"/><path d="M56 46H100V52H56Z" fill="#D9971C"/><path d="M78 46V32M70 34h16" stroke="#E7EAF0" stroke-width="3" stroke-linecap="round"/><path d="M40 48h14v16H40zM102 48h14v16h-14z" fill="#2C4C8C"/><path d="M47 48v16M109 48v16" stroke="#7FA2E0" stroke-width="1.6"/>', '#141A33'); }
  };
  function picURL(c) { var p = c.pic.split('/'); return DIRS[p[0]] ? DIRS[p[0]] + p[1] + '.jpg' : null; }
  function picHTML(c) { var u = picURL(c); return u ? '<img src="' + u + '" alt="" draggable="false" decoding="async">' : DRAW[c.pic.split('/')[1]](); }

  /* ================================================================ STYLE
     The stage's own blocks and tokens. Water, sand and stone are this game's three colours. */
  var CSS = [
    '.kn{--kw:#3FA9F5;--kw2:#9AD8FF;--ks:#F8E3A6;--kst:#F4EFE2;--kste:#C3B695;position:relative;flex:1 1 auto;min-height:0;overflow:visible;color:var(--gi);-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}',
    '[data-mode="night"] .kn{--kw:#1D6FB0;--kw2:#4E9CD6;--ks:#6D5B30;--kst:#D9D2C0;--kste:#8E8367}',
    '.kn>*{position:absolute;box-sizing:border-box}',
    '.kn-river{left:-14px;top:0;pointer-events:none;overflow:visible}.kn-river path{fill:none;stroke-linecap:round;stroke-linejoin:round}',
    '.kn-river .b{stroke:var(--ks)}.kn-river .w{stroke:var(--kw)}.kn-river .r{stroke:var(--kw2);stroke-width:4;stroke-dasharray:18 46;animation:kn-flow 2.6s linear infinite}.kn-river .p{stroke:var(--gi);stroke-width:5}.kn-river circle{fill:var(--k1);stroke:var(--gi);stroke-width:5}',
    '@keyframes kn-flow{to{stroke-dashoffset:-128}}',
    '.kn-q{left:0;right:0;top:0;z-index:3}.kn-q .gx-q{font-size:clamp(26px,7.2vw,46px)}.kn-q small{display:block;margin-top:4px;font:700 17px/1.25 var(--body);letter-spacing:0;color:var(--gi)}',
    '@media (max-height:480px){.kn-q .gx-q{font-size:27px}.kn-q small{display:none}}',
    /* a moment: its picture first, three or four words, and its date once it is placed */
    '.kn-card{left:0;top:0;display:flex;flex-direction:column;padding:5px;border:0;border-radius:22px;background:var(--block);color:var(--text);box-shadow:0 6px 0 var(--edge);text-align:left;cursor:pointer;overflow:hidden;font-family:var(--body);z-index:4;touch-action:manipulation;',
    '  transform:translate(var(--x),var(--y));transition:transform .32s cubic-bezier(.25,.9,.3,1.06),width .32s cubic-bezier(.25,.9,.3,1),height .32s cubic-bezier(.25,.9,.3,1),opacity .2s,background-color .2s}',
    '.kn-card[data-drag]{touch-action:none}.kn-card[disabled]{cursor:default;color:var(--text)}',
    '.kn-pic{position:relative;flex:1 1 0;min-height:0;min-width:0;border-radius:17px;overflow:hidden;background:var(--card2);pointer-events:none}.kn-pic img,.kn-pic svg{position:absolute;left:0;top:0;width:100%;height:100%;display:block;object-fit:cover}',
    '.kn-words{flex:none;display:flex;flex-direction:column;justify-content:center;gap:2px;padding:6px 8px 5px;pointer-events:none;min-width:0}',
    '.kn-t{font-family:var(--display);font-weight:900;font-size:var(--fs,18px);line-height:1.1;letter-spacing:-.02em;color:inherit;text-wrap:balance}',
    '.kn-when{display:none;font:800 var(--fd,14px)/1.15 var(--body);color:var(--when,#0B6B53)}[data-mode="night"] .kn-when{--when:#77DEC4}.kn-card.dated .kn-when{display:block}',
    '.kn-card.wide{flex-direction:row}.kn-card.wide .kn-pic{flex:0 0 var(--pw)}.kn-card.wide .kn-words{flex:1 1 0;padding:2px 8px 2px 12px}',
    '.kn-card.wee{border-radius:18px}.kn-card.wee .kn-pic{border-radius:14px}.kn-card.wee .kn-words{padding:3px 5px 2px}.kn-card.wee.wide .kn-words{padding:0 6px 0 9px}',
    '.kn-card.ok{background:var(--ok);color:#14161A;z-index:5}.kn-card.ok .kn-when{color:#14161A}.kn-card.no{background:var(--no-soft)}',
    '.kn-card.in{opacity:0;transition:none}.kn-card.gone{opacity:0;pointer-events:none}.kn-card.lift{z-index:20;transition:width .2s,height .2s;box-shadow:0 16px 0 var(--edge)}',
    '.kn-card:not([disabled]):active{transform:translate(var(--x),calc(var(--y) + 4px));box-shadow:0 2px 0 var(--edge)}.kn-card.lift:active{transform:translate(var(--x),var(--y));box-shadow:0 16px 0 var(--edge)}',
    '@media (hover:hover){.kn-card:not([disabled]):hover{transform:translate(var(--x),calc(var(--y) - 4px))}.kn-card.lift:hover{transform:translate(var(--x),var(--y))}}',
    '.kn .kn-f:focus-visible{outline:5px solid var(--gi);outline-offset:3px}',
    /* stepping stones, and the places a moment can go */
    '.kn-stone{display:grid;place-items:center;border:0;padding:0;border-radius:50%;background:var(--kst);box-shadow:0 5px 0 var(--kste);color:#14161A;font:900 22px/1 var(--display);z-index:2;transition:transform .15s,background-color .15s}',
    'button.kn-stone{cursor:pointer;z-index:6}button.kn-stone:after{content:"";width:34%;height:34%;border-radius:50%;background:#14161A;opacity:.9}',
    '@media (hover:hover){button.kn-stone:hover{background:var(--k1);transform:scale(1.14)}}.kn-stone.hot{background:var(--k1);transform:scale(1.14)}',
    '.kn-stone.set{background:var(--k1)}',
    '.kn-zone{display:flex;align-items:center;justify-content:center;gap:10px;border:0;border-radius:26px;background:var(--soft);color:var(--gi);font:900 var(--zf,30px)/1 var(--display);letter-spacing:-.03em;cursor:pointer;z-index:2;transition:background-color .15s,color .15s}',
    '.kn-zone svg{width:1em;height:1em;flex:none}@media (hover:hover){.kn-zone:hover{background:var(--k1);color:#14161A}}.kn-zone.hot{background:var(--k1);color:#14161A}',
    '.kn-slot{border-radius:22px;background:var(--soft);z-index:1}.kn-slot.hot{background:var(--k1)}',
    '.kn-end{z-index:2;font:800 14px/1.05 var(--body);color:var(--gi);text-align:center;pointer-events:none}',
    '.kn-pal{z-index:7;left:0;top:0;pointer-events:none;transform:translate(var(--x),var(--y));transition:transform .5s cubic-bezier(.3,.8,.3,1)}.kn-pal .gx-pal{display:block;height:100%}',
    '.kn-foot{left:0;right:0;z-index:8;display:flex;justify-content:center;align-items:center;gap:14px}.kn-foot .btn{width:min(100%,460px);min-height:58px;font-size:22px}',
    '.kn-hand{z-index:30;width:46px;height:46px;pointer-events:none;transform:translate(var(--x),var(--y));transition:transform .45s cubic-bezier(.3,.8,.3,1)}.kn-hand svg{width:100%;height:100%;filter:drop-shadow(0 4px 3px rgba(20,22,26,.35))}.kn-hand.tap svg{animation:kn-tap .4s ease-out}@keyframes kn-tap{40%{transform:scale(.8)}}',
    /* the walk: every moment of the round on one winding river */
    '.kn-disc{border:0;padding:0;background:none;color:var(--gi);display:flex;flex-direction:column;align-items:center;gap:7px;z-index:4;cursor:pointer;transform:scale(0);opacity:0;transition:transform .28s cubic-bezier(.3,1.5,.5,1),opacity .15s}.kn-disc.up{transform:none;opacity:1}',
    '.kn-disc i{display:block;width:var(--d);height:var(--d);border-radius:50%;overflow:hidden;position:relative;border:5px solid var(--block);box-sizing:border-box;box-shadow:0 5px 0 var(--edge);background:var(--block)}.kn-disc i img,.kn-disc i svg{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}',
    '.kn-disc span{font:800 13px/1.08 var(--body);text-align:center;border-radius:9px;padding:3px 7px;background:var(--block);color:var(--text)}.kn-disc[aria-current="true"] i{border-color:var(--gi)}.kn-disc[aria-current="true"] span{background:var(--gi);color:var(--g)}',
    '.kn-read{z-index:5;display:grid;grid-template-columns:104px minmax(0,1fr);grid-template-rows:auto 1fr auto;gap:4px 12px;padding:10px 14px 10px 10px;overflow:hidden;align-items:center}.kn-read .kn-pic{height:72px}.kn-read>div{min-width:0}.kn-read p,.kn-read small{grid-column:1/-1;padding:0 0 0 4px}',
    '.kn-read.side{grid-template-columns:min(38%,330px) minmax(0,1fr);gap:4px 20px}.kn-read.side .kn-pic{grid-row:1/4;height:100%}.kn-read.side>div{align-self:end}.kn-read.side p,.kn-read.side small{grid-column:2;padding:0}.kn-read.side p{align-self:start}',
    '.kn-read.bare{grid-template-columns:minmax(0,1fr)!important}.kn-read.bare .kn-pic{display:none}.kn-read.bare p,.kn-read.bare small{grid-column:1}',
    '.kn-read b{display:block;font:900 clamp(20px,2.2vw,28px)/1.06 var(--display);letter-spacing:-.025em}.kn-read em{display:block;margin-top:2px;font:800 15px/1.2 var(--body);font-style:normal;color:#0B6B53}[data-mode="night"] .kn-read em{color:#77DEC4}.kn-read p{margin:0;font:500 17px/1.32 var(--body);color:var(--text);align-self:start}.kn-read small{font:500 13px/1.25 var(--body);color:var(--muted);align-self:end}',
    '.kn-arg{left:0;right:0;z-index:3;margin:0;font:600 14px/1.3 var(--body);color:var(--gi);text-align:center;text-wrap:balance}.kn-arg b{font-weight:900}',
    '.kn-wait{position:static;margin:auto;max-width:560px;padding:26px;text-align:center}.kn-wait h3{margin:0 0 8px;font:900 28px/1.05 var(--display);letter-spacing:-.03em}.kn-wait p{margin:0 0 18px;font:500 17px/1.4 var(--body)}.kn.sit{display:flex}',
    '.kn.calm *,.kn.calm{transition:none!important;animation:none!important}',
    '@media (prefers-reduced-motion:reduce){.kn *{transition:none!important;animation:none!important}}'
  ].join('\n');
  function injectCSS() {
    if (!D || D.getElementById('kn-css')) return;
    var s = D.createElement('style'); s.id = 'kn-css'; s.textContent = CSS;
    (D.head || D.documentElement).appendChild(s);
  }

  /* ================================================================ HELPERS */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function tester() { try { return !!(W.IND_STORE && W.IND_STORE.loadDevice('tester', false) === true); } catch (e) { return false; } }
  function tap() { try { if (W.IND_SFX) W.IND_SFX.play('tap'); } catch (e) {} }
  function focusSoft(el) { if (el && el.focus) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } } }

  /* ============================================================ THE CARD SET
     Read from the data on every call: nothing is cached across a data change. */

  var NOW = 2100;   /* "to now", "today": an open end, never a claimed year */
  var SENSITIVE = /\b(partition|caste|castes|famines?|riots?|massacres?|communal|killed|kills|uprising|violence|executions?|jail(ed|s)?)\b/i;
  var VAGUE = /same time|years after|centuries that follow|early centuries/i;

  /* "about 2600–1900 BCE" → {lo:-2600, hi:-1900, approx:true}. Years BCE are negative.
     Returns null for anything it cannot read honestly. Exported for the check. */
  function parseWhen(s) {
    s = String(s || '');
    if (!s || VAGUE.test(s)) return null;
    var approx = /about|around|c\.|sometime|by |onwards|from /i.test(s);
    var bce = /BCE/.test(s), m, lo, hi;
    var sign = function (n, isB) { return isB ? -n : n; };
    /* the Ns, the Ns and Ms, the Ns to Ms (decades and centuries) */
    if ((m = /the (\d{2,4})s(?:\s+(?:and|to)\s+(?:the\s+)?(\d{2,4})s)?/.exec(s))) {
      var a = +m[1], b = m[2] ? +m[2] : null;
      if (b != null && b < 100) b = Math.floor(a / 100) * 100 + b;       /* "1960s and 70s" */
      var span = function (n) { return n % 100 === 0 ? 99 : 9; };
      lo = sign(a, bce); hi = b != null ? sign(b + span(b), bce) : sign(a + span(a), bce);
      if (lo > hi) { var t = lo; lo = hi; hi = t; }
      return { lo: lo, hi: hi, approx: true };
    }
    /* an explicit range, with an era on either side: "300 BCE–200 CE", "1951–52" */
    if ((m = /(\d{2,4})\s*(BCE|CE)?\s*[–-]\s*(\d{2,4})\s*(BCE|CE)?/.exec(s))) {
      var x = +m[1], y = +m[3];
      var xb = m[2] ? m[2] === 'BCE' : (m[4] ? m[4] === 'BCE' : bce);
      var yb = m[4] ? m[4] === 'BCE' : xb;
      if (!xb && !yb && y < 100 && x >= 100) y = Math.floor(x / 100) * 100 + y;
      lo = sign(x, xb); hi = sign(y, yb);
      if (lo > hi) { var t2 = lo; lo = hi; hi = t2; }
      return { lo: lo, hi: hi, approx: approx };
    }
    /* a single year (the last 3–4 digit number: "15 August 1947", "December 2024") */
    var all = s.match(/\d{3,4}/g);
    if (all && all.length) {
      var yv = sign(+all[all.length - 1], bce);
      return { lo: yv, hi: yv, approx: approx };
    }
    return null;
  }
  /* "about" widens a point a little either way: the data says it is approximate, so the
     game must not mark a child wrong by a year the data never claimed. */
  function fuzz(r) {
    if (!r || !r.approx) return r;
    var f = r.lo < 0 ? 25 : 10;
    return { lo: r.lo - f, hi: r.hi + f, approx: true };
  }
  function contested(s) { return /argu/i.test(String(s || '')); }
  function eraOut(e) { return !!(e.needs_review || (e.gate && e.gate >= 11) || e.partition_gate); }

  function cardSet() {
    var I = W.IND_ITIHAAS, out = { cards: [], arguing: [], dropped: [] };
    if (!I || !I.eras) return out;
    I.eras.forEach(function (e) {
      (e.moments || []).forEach(function (m, i) {
        var id = e.id + '.' + i;
        var base = { id: id, era: e.id, eraTitle: e.title, what: m.what, when: m.when,
          sources: (e.sources || []).slice(), badge: 'itihaas' };
        if (eraOut(e)) { out.dropped.push({ id: id, why: 'era held for review' }); return; }
        if (SENSITIVE.test(m.what) || SENSITIVE.test(m.when)) { out.dropped.push({ id: id, why: 'sensitive' }); return; }
        if (!base.sources.length) { out.dropped.push({ id: id, why: 'no sources' }); return; }
        if (contested(m.when)) { base.contested = true; out.arguing.push(base); return; }
        var r = parseWhen(m.when);
        if (!r) { out.dropped.push({ id: id, why: 'no readable date' }); return; }
        var p = PLATES[id] || []; base.title = p[0] || ''; base.line = p[1] || ''; base.pic = p[2] || ''; base.shows = p[3] || '';
        base.lo = r.lo; base.hi = r.hi; base.approx = r.approx;
        var f = fuzz(r); base.flo = f.lo; base.fhi = f.hi;
        out.cards.push(base);
      });
    });
    return out;
  }
  /* strictly before, with no overlap even after the "about" widening */
  function before(a, b) { return a.fhi < b.flo; }
  function clearOf(list, c) { for (var i = 0; i < list.length; i++) if (!(before(list[i], c) || before(c, list[i]))) return false; return true; }

  /* ============================================================ THE ENGINE */
  var LEVELS = ['which came first', 'three in order', 'find its place on the river', 'before or after', 'find the one out of place'];
  var MODES = ['pehle', 'kadi', 'nadi', 'kaise', 'todo'];
  var HANDSVG = '<svg viewBox="0 0 46 46" aria-hidden="true"><path d="M17 41c-5-5-9-11-12-16-1.6-3 1.6-5.4 4.2-3.2L14 26V8.5a3.5 3.5 0 017 0V19l1-.2a3.2 3.2 0 013.6 1.7l.2.5.6-.1a3.2 3.2 0 013.5 1.800l.2.6h.6c2 0 3.4 1.5 3.4 3.5 0 6-1 10-4 14.200z" fill="#FFFDF8" stroke="#14161A" stroke-width="2.6" stroke-linejoin="round"/></svg>';
  var ARROW = { up: '<path d="M12 20V5M5 11l7-7 7 7"/>', down: '<path d="M12 4v15M5 13l7 7 7-7"/>', left: '<path d="M20 12H5M11 5l-7 7 7 7"/>', right: '<path d="M4 12h15M13 5l7 7-7 7"/>', mid: '<path d="M4 12h16M8 7l-5 5 5 5M16 7l5 5-5 5"/>' };
  function arrow(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ARROW[k] + '</svg>'; }

  function engine(host, opts, done) {
    injectCSS();
    opts = opts || {};
    var ST = W.IND_STAGE.use(host, { id: 'kaalnadi', stage: opts.stage });
    var level = Math.max(1, Math.min(5, parseInt(opts.level, 10) || 1));
    var scope = opts.scope || null;
    if (scope && scope.mode) { var mi = MODES.indexOf(scope.mode); if (mi >= 0) level = mi + 1; else if (+scope.mode >= 1 && +scope.mode <= 5) level = +scope.mode; }
    var report = typeof opts.answer === 'function' ? opts.answer : function () {};
    var calm = !!(opts.calm || opts.reduced);
    var dead = false, finished = false, asked = 0, ftr = 0, items = [], k = 0, now = null, offs = [], timers = [];
    var KN = host.__knState = { level: level, phase: 'start', item: null, retry: false };

    function on(t, ev, fn, o) { t.addEventListener(ev, fn, o || false); offs.push(function () { t.removeEventListener(ev, fn, o || false); }); }
    function later(ms, fn) { var t = W.setTimeout(function () { if (!dead) fn(); }, ms); timers.push(t); return t; }

    host.innerHTML = '<div class="kn' + (calm ? ' calm' : '') + '" data-level="' + level + '"></div>';
    var root = host.querySelector('.kn');

    function sorry(head, text) {
      root.classList.add('sit');
      root.innerHTML = '<div class="kn-wait gx-block" role="status"><h3>' + head + '</h3><p>' + text + '</p><button type="button" class="btn" data-kn="leave">Back</button></div>';
      on(root, 'click', function (e) { if (e.target.closest('[data-kn="leave"]')) finish(); });
      return teardown;
    }
    /* REVIEW GATE: the card set opens only in tester mode until the reviewer signs (docs/05 §6) —
       or the owner opens it before review (REG.open, 9 Oct 2026), as now */
    if (REG.review && !(REG.open && REG.open.by) && !tester() && !opts.preview) return sorry('The River of Time is with its reviewer', 'A historian has to check every moment on it before it opens. It will be here soon.');

    var SET = cardSet(), POOL = SET.cards.filter(function (c) { return c.pic; });
    if (scope && scope.set && scope.set.length) {
      var want = {}; scope.set.forEach(function (x) { want[x] = 1; });
      POOL = POOL.filter(function (c) { return want[c.id] || want[c.era]; });
    }
    function byId(id) { for (var i = 0; i < POOL.length; i++) if (POOL[i].id === id) return POOL[i]; return null; }
    items = build(level);
    if (!items.length) return sorry('Not enough moments for this level yet', 'The history pages have not loaded, or this chapter has too few dated moments.');
    var total = items.length, seen = [];
    KN.items = items;

    /* ------------------------------------------------------------- the round
       What a child has not met yet comes up more often; what was missed last time comes first;
       the first item is the easiest there is and the last is a little grander. */
    function met() { try { var p = W.IND_STORE.loadProfile(); return (p && p.met && p.met.kaalnadi) || {}; } catch (e) { return {}; } }
    function deck() {
      var m = met(), fresh = shuffle(POOL.filter(function (c) { return !m[c.id]; })), old = shuffle(POOL.filter(function (c) { return m[c.id]; })), out = [];
      while (fresh.length || old.length) { if (fresh.length) out.push(fresh.shift()); if (fresh.length) out.push(fresh.shift()); if (old.length) out.push(old.shift()); }
      return out;
    }
    function years(a, b) { return before(a, b) ? b.flo - a.fhi : before(b, a) ? a.flo - b.fhi : -1; }
    /* n moments with f among them, each at least `gap` clear years from the next, in order */
    function withFocus(f, n, gap, pool) {
      for (var g = gap; g >= 0; g = g > 20 ? Math.floor(g / 2) : g - 20) {
        for (var t = 0; t < 12; t++) {
          var got = [f], bag = shuffle(pool || POOL);
          for (var i = 0; i < bag.length && got.length < n; i++) if (got.every(function (x) { return x !== bag[i] && years(x, bag[i]) >= Math.max(0, g); })) got.push(bag[i]);
          if (got.length === n) return inTime(got);
        }
        if (g === 0) break;
      }
      return null;
    }
    function inTime(a) { return a.slice().sort(function (x, y) { return x.lo - y.lo; }); }
    function mixed(a) { for (var t = 0; t < 20; t++) { var s = shuffle(a); if (s.some(function (x, i) { return x !== a[i]; })) return s; } return a.slice().reverse(); }

    function build(L) {
      var out = [], d = deck(), used = {}, i, f, o;
      var again = (opts.again || []).map(String).filter(function (id) { return id.indexOf('kn' + L + ':') === 0; }).slice(0, 3)
        .map(function (id) { var ids = id.slice(4).split(/[|@^]/); return { focus: byId(ids[0]), ids: ids }; }).filter(function (a) { return a.focus; });
      function next() { while (d.length) { var c = d.shift(); if (!used[c.id]) { used[c.id] = 1; return c; } } return null; }
      function add(n, make) {
        for (var i = 0, guard = 0; out.length < n && guard < 90; guard++) {
          var a = again.shift(), f = a ? a.focus : next(); if (!f) { if (!POOL.length || guard > 60) break; d = shuffle(POOL); used = {}; continue; }
          used[f.id] = 1;
          var it = make(f, out.length, a);
          if (it) out.push(it);
        }
      }
      if (L === 1) add(8, function (f, i) {
        var last = i === 7, o = withFocus(f, last ? 3 : 2, [1200, 700, 400, 250, 120, 60, 30, 150][i]);
        return o && { kind: 'first', focus: f, order: o, cards: shuffle(o), key: o[0], id: 'kn1:' + f.id + '|' + ids(o, f) };
      });
      if (L === 2) add(6, function (f, i) {
        var o = withFocus(f, i === 5 ? 4 : 3, [600, 350, 200, 120, 60, 120][i]);
        return o && { kind: 'order', focus: f, order: o, cards: mixed(o), key: f, id: 'kn2:' + f.id + '|' + ids(o, f) };
      });
      if (L === 3) {
        /* the stones already in the water leave room for what was missed last time */
        var owed = again.map(function (a) { return a.focus; }), marks = spread(5);
        for (i = 0; i < 60 && marks && !owed.every(function (c) { return fits(c, marks); }); i++) marks = spread(5) || marks;
        if (marks) for (i = 0; i < 8; i++) {
          /* the first one lands in the widest stretch of water */
          var tries = [], a = again.shift();
          if (a && !fits(a.focus, marks)) { again.push(a); a = null; if (again.length > 3) again.shift(); }
          f = a ? a.focus : null;
          if (!f) { for (o = 0; o < d.length && tries.length < (i ? 1 : 10); o++) if (!used[d[o].id] && fits(d[o], marks)) tries.push(d[o]);
            if (!tries.length) { used = {}; marks.forEach(function (m) { used[m.id] = 1; }); tries = d.filter(function (c) { return !used[c.id] && fits(c, marks); }).slice(0, 1); }
            f = tries.sort(function (x, y) { return near(y, marks) - near(x, marks); })[0]; }
          if (!f) break;
          used[f.id] = 1;
          out.push({ kind: 'place', focus: f, key: f, marks: marks.slice(), order: inTime(marks.concat([f])), id: 'kn3:' + f.id });
          marks = inTime(marks.concat([f]));
          /* the last one has six moments standing, where there is room for six pictures */
          if ((i !== 6 || ST.room().h < 600) && marks.length > 5) { var drop = shuffle(marks.filter(function (m) { return m !== f; }))[0]; marks = marks.filter(function (m) { return m !== drop; }); }
        }
      }
      if (L === 4) {
        var A = landmark(null), B = landmark(A);
        if (A && B) {
          add(3, side([A])); add(6, side([B]));
          add(9, side(inTime([A, B])));
        }
      }
      if (L === 5) add(6, function (f, i) {
        for (var t = 0; t < 30; t++) {
          var o = withFocus(f, i < 3 ? 4 : 5, [400, 250, 150, 200, 100, 50][i]); if (!o) return null;
          var from = o.indexOf(f), to = Math.floor(Math.random() * o.length);
          if (Math.abs(from - to) < 2) continue;
          var row = o.slice(); row.splice(from, 1); row.splice(to, 0, f);
          var fixes = row.filter(function (_, i) { var rest = row.filter(function (_, j) { return j !== i; }); return rest.every(function (x, j) { return !j || before(rest[j - 1], x); }); }).length;
          if (fixes === 1) return { kind: 'odd', focus: f, key: f, order: o, cards: row, id: 'kn5:' + f.id + '|' + ids(o, f) };
        }
        return null;
      });
      return out;

      function ids(o, f) { return o.filter(function (c) { return c !== f; }).map(function (c) { return c.id; }).join('|'); }
      function fits(c, list) { return list.indexOf(c) < 0 && clearOf(list, c); }
      function near(c, list) { return Math.min.apply(null, list.map(function (m) { return years(c, m); })); }
      function spread(n) {
        var s = inTime(POOL), best = null;
        for (var g = 120; g >= 0; g -= 20) for (var t = 0; t < 30; t++) {
          var got = [];
          for (var i = 0; i < n; i++) { var part = s.slice(Math.floor(i * s.length / n), Math.floor((i + 1) * s.length / n)), c = part[Math.floor(Math.random() * part.length)]; if (c && got.every(function (x) { return years(x, c) >= g; })) got.push(c); }
          if (got.length === n) return got;
          if (!best || got.length > best.length) best = got;
        }
        return best && best.length >= 3 ? best : null;
      }
      function landmark(not) {
        var bag = shuffle(POOL.filter(function (c) {
          if (not && !(years(c, not) >= 150)) return false;
          var b = 0, a = 0; POOL.forEach(function (x) { if (before(x, c)) b++; else if (before(c, x)) a++; });
          return b >= 4 && a >= 4; }));
        var c = bag[0] || (not ? null : POOL[0]); if (c) used[c.id] = 1; return c;
      }
      /* the zones are filled in turn, so three moments never all go the same way */
      function side(marks) {
        var want = shuffle(marks.length === 2 ? [0, 1, 2] : [0, 1, Math.random() < .5 ? 0 : 1]);
        function zoneOf(c) { return marks.filter(function (m) { return before(m, c); }).length; }
        return function (f) {
          if (!fits(f, marks)) return null;
          var z = zoneOf(f), at = want.indexOf(z);
          /* not the side that is wanted: this one waits at the front of the deck, and one that is on that side is looked for by name */
          if (at < 0) { var ok = function (c) { return c !== f && !used[c.id] && fits(c, marks) && want.indexOf(zoneOf(c)) >= 0; }, g = d.filter(ok)[0] || shuffle(POOL).filter(ok)[0]; if (g) { used[f.id] = 0; d.unshift(f); f = g; used[f.id] = 1; z = zoneOf(f); at = want.indexOf(z); } }
          if (at >= 0) want.splice(at, 1);
          return { kind: 'side', focus: f, key: f, marks: marks, zone: z, order: inTime(marks.concat([f])), id: 'kn4:' + f.id + '@' + marks.map(function (m) { return m.id; }).join('|') };
        };
      }
    }

    /* ----------------------------------------------------------- reporting */
    function judge(right) {
      var it = now.item;
      [].concat(it.order).forEach(function (c) { if (seen.indexOf(c) < 0) seen.push(c); });
      if (it.retry) { ST.mood(right ? 'cheer' : 'oops'); return; }
      asked++; if (right) ftr++;
      var f = it.focus, at = f.id.split('.');
      try { report({ id: it.id, right: !!right, firstTry: true, skill: it.kind, objective: null, label: f.title, door: '#/era/' + at[0] + '|moments:' + at[1], set: f.id }); } catch (e) {}
      /* a missed one comes back once, before the last */
      if (!right && items.filter(function (x) { return x.retry; }).length < 3) {
        var r = {}, p; for (p in it) r[p] = it[p];
        r.retry = true; if (it.kind === 'first' || it.kind === 'order') r.cards = mixed(it.order.slice()); if (it.kind === 'first') r.cards = shuffle(it.order);
        items.splice(Math.max(k + 1, items.length - 1), 0, r); total = items.length;
      }
    }
    function finish() {
      if (finished) return;
      finished = true;
      var ratio = asked ? ftr / asked : 0;
      var next = !asked ? level : ratio >= 0.8 ? Math.min(5, level + 1) : ratio >= 0.5 ? level : Math.max(1, level - 1);
      KN.phase = 'done';
      cleanup();
      if (typeof done === 'function') done({ win: asked > 0 && ratio >= 0.5, score: ftr, asked: asked, firstTryRight: ftr, level: level, levelNext: next });
    }
    function advance() { if (dead) return; k++; if (k >= items.length) walk(); else show(); }
    function fact(c) { return '<b>' + esc(c.when) + '</b>' + (c.line ? ' — ' + esc(c.line) : ''); }
    function src(c) { return 'Itihaas · from “' + c.eraTitle + '”'; }
    function settle(right, x) {
      KN.phase = right ? 'right' : 'miss';
      var it = now.item; now.settled = true;
      it.order.forEach(function (c) { put(c, { dated: 1, off: 1, ok: c === it.key }); });
      only(it.order);
      dropAll('.kn-stone,.kn-zone,.kn-slot,.kn-foot,.kn-end,.kn-hand');
      if (right) ST.right({ answer: x.answer, teachHTML: fact(it.key), ms: calm ? 3000 : 2300 }, advance);
      else ST.miss({ answer: x.answer, teachHTML: x.teach || fact(it.key), src: src(it.key) }, advance);
      lay();
    }

    /* ------------------------------------------------------------- pieces */
    var els = {}, pal = null, room = { w: 340, h: 560, sheet: 0 };
    function mk(cls, html, tag) { var e = D.createElement(tag || 'div'); e.className = cls; if (html) e.innerHTML = html; if (tag === 'button') e.type = 'button'; root.appendChild(e); return e; }
    function dropAll(sel) { [].forEach.call(root.querySelectorAll(sel), function (e) { e.remove(); }); }
    function put(c, s) {
      s = s || {};
      var e = els[c.id];
      if (!e) {
        e = els[c.id] = mk('kn-card kn-f in', '<span class="kn-pic">' + picHTML(c) + '</span><span class="kn-words"><b class="kn-t">' + esc(c.title) + '</b><span class="kn-when">' + esc(c.when) + '</span></span>', 'button');
        e.setAttribute('data-id', c.id); e.__c = c; e.__new = true;
      }
      e.classList.toggle('dated', !!s.dated); e.classList.toggle('ok', !!s.ok); e.classList.toggle('no', !!s.no);
      e.disabled = !!s.off;
      if (s.drag) e.setAttribute('data-drag', '1'); else e.removeAttribute('data-drag');
      return e;
    }
    function only(list) {
      Object.keys(els).forEach(function (id) {
        if (list.some(function (c) { return c.id === id; })) return;
        var e = els[id]; delete els[id]; e.classList.add('gone'); e.disabled = true;
        if (calm) e.remove(); else later(220, function () { e.remove(); });
      });
    }
    /* how big the words can be: the longest word must fit across, and the lines down */
    var cx = null;
    function lines(text, px, wide) {
      cx = cx || D.createElement('canvas').getContext('2d');
      cx.font = '900 ' + px + 'px "Hanken Grotesk",system-ui,sans-serif';
      var n = 1, at = 0, sp = cx.measureText(' ').width;
      var ws = String(text).split(' ').map(function (w) { return cx.measureText(w).width * .985; });
      for (var i = 0; i < ws.length; i++) { if (ws[i] > wide) return 99; if (at && at + sp + ws[i] > wide) { n++; at = ws[i]; } else at += (at ? sp : 0) + ws[i]; }
      return n;
    }
    function size(e, x, y, w, h) {
      var c = e.__c, dated = e.classList.contains('dated'), wide = w / h > (h > 230 ? 2.1 : 1.55), wee = Math.min(w, h) < 122;
      var pad = wee ? 16 : 23, pw = wide ? Math.min(w * .47, (h - 10) * 1.5) : 0, tw;
      /* the picture gives way before a long word is cut */
      if (wide) while (pw > 40 && lines(c.title, 14, w - pw - 10 - pad) > 9) pw -= 4;
      tw = wide ? w - pw - 10 - pad : w - 10 - (wee ? 10 : 18);
      var fd = Math.max(13, Math.min(22, Math.round((wide ? h * .11 : w * .056))));
      var dl = dated ? lines(c.when, fd, tw) * fd * 1.16 + 2 : 0;
      var max = Math.min(52, wide ? h * .26 : w * .1 + 4), fs = Math.max(13, max), ln;
      for (; fs > 13; fs -= .5) { ln = lines(c.title, fs, tw); if (ln < (fs > 17 ? 4 : 99) && ln * fs * 1.1 + dl <= (wide ? h - 14 : h * (dated ? .5 : .42))) break; }
      fs = Math.max(13, fs);
      e.classList.toggle('wide', wide); e.classList.toggle('wee', wee);
      e.style.setProperty('--fs', fs + 'px'); e.style.setProperty('--fd', fd + 'px'); e.style.setProperty('--pw', Math.round(pw) + 'px');
      e.style.setProperty('--x', Math.round(x) + 'px'); e.style.setProperty('--y', Math.round(y) + 'px');
      e.style.width = Math.round(w) + 'px'; e.style.height = Math.round(h) + 'px';
      e.__r = { x: x, y: y, w: w, h: h };
      if (e.__new) { e.__new = false; void e.offsetWidth; if (calm) e.classList.remove('in'); else W.requestAnimationFrame(function () { e.classList.remove('in'); }); }
    }
    function box(e, x, y, w, h) { e.style.left = Math.round(x) + 'px'; e.style.top = Math.round(y) + 'px'; e.style.width = Math.round(w) + 'px'; e.style.height = Math.round(h) + 'px'; e.__r = { x: x, y: y, w: w, h: h }; }
    function palAt(x, y, h) {
      if (!pal) { pal = mk('kn-pal', ST.pal()); }
      pal.style.height = Math.round(h) + 'px'; pal.style.width = Math.round(h) + 'px';
      pal.style.setProperty('--x', Math.round(x - h / 2) + 'px'); pal.style.setProperty('--y', Math.round(y - h / 2) + 'px');
      pal.style.display = h < 30 ? 'none' : '';
    }
    /* the river through a list of points, with its sand, its water and its light */
    function river(pts, wide, posts) {
      var r = root.querySelector('.kn-river'), W2 = room.w + 28;
      if (!r) { r = D.createElementNS('http://www.w3.org/2000/svg', 'svg'); r.setAttribute('class', 'kn-river'); r.setAttribute('aria-hidden', 'true'); root.insertBefore(r, root.firstChild); }
      r.setAttribute('width', W2); r.setAttribute('height', room.h); r.setAttribute('viewBox', '-14 0 ' + W2 + ' ' + room.h);
      var d = curve(pts);
      r.innerHTML = '<path class="b" d="' + d + '" stroke-width="' + (wide + Math.max(12, wide * .3)) + '"/><path class="w" d="' + d + '" stroke-width="' + wide + '"/>' +
        '<path class="r" d="' + d + '" transform="translate(' + (-wide * .22) + ' ' + (wide * .16) + ')"/><path class="r" style="animation-delay:-1.3s" d="' + d + '" transform="translate(' + (wide * .2) + ' ' + (-wide * .18) + ')"/>' +
        (posts || []).map(function (p) { return '<path class="p" d="M' + p[0] + ' ' + p[1] + 'L' + p[2] + ' ' + p[3] + '"/><circle cx="' + p[2] + '" cy="' + p[3] + '" r="9"/>'; }).join('');
      return r.querySelector('.w');
    }
    function curve(p) {
      var d = 'M' + p[0][0].toFixed(1) + ' ' + p[0][1].toFixed(1);
      for (var i = 0; i < p.length - 1; i++) {
        var a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
        d += 'C' + [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map(function (v) { return v.toFixed(1); }).join(' ');
      }
      return d;
    }
    function wavy(vert, at, amp, from, to, bends) {
      var out = [], n = bends || 5;
      for (var i = 0; i <= n; i++) { var t = from + (to - from) * i / n, o = at + (i % 2 ? amp : -amp); out.push(vert ? [o, t] : [t, o]); }
      return out;
    }

    /* ----------------------------------------------------------------- show */
    function ask(t, sub) {
      var q = root.querySelector('.kn-q'); if (!q) q = mk('kn-q');
      var h = '<h2 class="gx-q">' + esc(t) + '</h2>' + (sub ? '<small>' + esc(sub) + '</small>' : '');
      if (q.innerHTML !== h) q.innerHTML = h;
    }
    function show() {
      if (dead) return;
      var it = items[k];
      now = { item: it, slots: [], settled: false };
      KN.phase = 'ask'; KN.item = it; KN.retry = !!it.retry;
      ST.progress(k, total); ST.mood('');
      dropAll('.kn-stone,.kn-zone,.kn-slot,.kn-foot,.kn-end,.kn-hand');
      var extra = it.retry && !(it.kind === 'place' && room.h < 600) ? 'One more go at this one' : '';   /* on a small phone the river needs the line */
      if (it.kind === 'first') {
        only(it.cards); it.cards.forEach(function (c, i) { pickable(put(c), i, c); });
        ask(it.cards.length > 2 ? 'Three now. Which came first?' : 'Which came first?', extra);
      } else if (it.kind === 'order') {
        only(it.cards); it.cards.forEach(function (c, i) { pickable(put(c, { drag: 1 }), i, c); });
        now.slots = it.cards.map(function () { return null; });
        now.slotEls = it.cards.map(function (_, i) { mk('kn-slot').setAttribute('data-slot', i); return root.lastChild; });
        now.stones = it.cards.map(function (_, i) { return mk('kn-stone', String(i + 1)); });
        askOrder(extra);
      } else if (it.kind === 'place') {
        only(it.order); it.marks.forEach(function (c) { put(c, { dated: 1, off: 1 }); });
        var e = put(it.focus, { drag: 1 }); e.removeAttribute('data-pick'); e.setAttribute('aria-label', it.focus.title + ' — choose its stone on the river');
        now.stones = []; for (var i = 0; i <= it.marks.length; i++) {
          var s = mk('kn-stone kn-f', '', 'button'); s.setAttribute('data-gap', i);
          s.setAttribute('aria-label', !i ? 'Before ' + it.marks[0].title : i === it.marks.length ? 'After ' + it.marks[i - 1].title : 'Between ' + it.marks[i - 1].title + ' and ' + it.marks[i].title);
          now.stones.push(s); }
        ask('Where does it go?', extra);
      } else if (it.kind === 'side') {
        only(it.order); it.marks.forEach(function (c) { put(c, { dated: 1, off: 1 }); });
        var f = put(it.focus, { drag: 1 }); f.removeAttribute('data-pick'); f.setAttribute('aria-label', it.focus.title);
        now.zones = (it.marks.length > 1 ? ['Before', 'Between', 'After'] : ['Before', 'After']).map(function (t, i, all) {
          var z = mk('kn-zone kn-f', '', 'button'); z.setAttribute('data-zone', i); z.__t = t; z.__k = i === 0 ? 0 : i === all.length - 1 ? 2 : 1;
          z.setAttribute('aria-label', t + (t === 'Between' ? ' the two' : ' ' + (i ? it.marks[it.marks.length - 1] : it.marks[0]).title)); return z; });
        ask(it.marks.length > 1 ? 'Before, between or after?' : 'Before or after?', extra);
      } else if (it.kind === 'odd') {
        only(it.cards); it.cards.forEach(function (c, i) { pickable(put(c), i, c); });
        now.stones = it.cards.map(function () { return mk('kn-stone'); });
        ask('Which is out of place?', extra);
      }
      if (it.kind !== 'first' && it.kind !== 'side') { now.ends = [mk('kn-end', 'long ago'), mk('kn-end', 'now')]; }
      lay(); coach(); warm();
    }
    function pickable(e, i, c) { e.setAttribute('data-pick', i); e.setAttribute('aria-label', c.title); }
    function askOrder(extra) {
      var it = now.item, left = now.slots.indexOf(null), foot = root.querySelector('.kn-foot');
      ask(left < 0 ? 'Is that the order?' : left === 0 ? 'What came first?' : left === it.cards.length - 1 ? 'And last?' : 'And next?', extra || (left < 0 ? 'Tap a picture to take it back' : ''));
      if (left < 0 && !foot) mk('kn-foot', '<button type="button" class="btn kn-f" data-kn="lock">Done</button>');
      if (left >= 0 && foot) foot.remove();
    }
    /* the next pictures, fetched while this one is being looked at */
    function warm() { for (var i = k + 1; i < Math.min(items.length, k + 3); i++) (items[i].order || []).forEach(function (c) { var u = picURL(c); if (u) { var im = new Image(); im.src = u; } }); }

    /* the move, shown once: a hand taps each thing that can be tapped, all of them alike */
    function coach() {
      if (k || now.item.retry || opts.scope) return;
      var key = 'kn_seen', was = {};
      try { was = W.IND_STORE.loadDevice(key, {}) || {}; if (was[level]) return; was[level] = 1; W.IND_STORE.saveDevice(key, was); } catch (e) { return; }
      if (calm) return;
      var it = now.item, stops = [].slice.call(root.querySelectorAll(it.kind === 'place' ? 'button.kn-stone' : it.kind === 'side' ? '.kn-zone' : '.kn-card[data-pick]')).slice(0, 5);
      if (!stops.length) return;
      later(700, function () {
        if (KN.phase !== 'ask' || k || now.touched) return;
        var h = mk('kn-hand', HANDSVG), i = 0;
        h.setAttribute('aria-hidden', 'true');
        var go = function () {
          if (!h.parentNode) return;
          if (i >= stops.length || now.touched) { h.remove(); return; }
          var r = stops[i++].__r; h.style.setProperty('--x', Math.round(r.x + r.w / 2 - 8) + 'px'); h.style.setProperty('--y', Math.round(r.y + r.h * .62) + 'px');
          h.classList.remove('tap'); later(470, function () { void h.offsetWidth; h.classList.add('tap'); }); later(900, go);
        };
        go();
      });
    }

    /* -------------------------------------------------------------- layout
       One set of rules for every screen: the river runs down a tall screen and across a wide one. */
    function lay() {
      if (dead || !now) return;
      root.style.height = room.h + 'px';
      if (now.walk) { layWalk(); return; }
      var w = room.w, h = room.h, tall = w < h * 1.12 || (now.settled && w < 700), it = now.item, q = root.querySelector('.kn-q'), top;
      q.style.display = now.settled ? 'none' : ''; q.style.textAlign = tall ? 'left' : 'center'; q.style.paddingRight = tall && (it.kind === 'order' || it.kind === 'odd' || it.cards && it.cards.length > 2) ? '84px' : '';
      top = now.settled ? 4 : q.offsetHeight + (h < 560 ? 8 : 16);
      if (now.settled) return laySettled(w, h, tall, it.order);
      if (it.kind === 'first') return layFirst(w, h, top, tall, it.cards);
      if (it.kind === 'order') return layOrder(w, h, top, tall, it);
      if (it.kind === 'place') return layPlace(w, h, top, tall, it);
      if (it.kind === 'side') return laySide(w, h, top, tall, it);
      return layRow(w, h, top, tall, it.cards, now.stones, now.ends);
    }
    function el(c) { return els[c.id]; }
    function layFirst(w, h, top, tall, cs) {
      var n = cs.length, A = h - top - 8, gap, cw, ch, i;
      if (tall) {
        var P = Math.min(96, Math.max(54, A * .1)); gap = n > 2 ? 14 : P; ch = Math.min((A - gap * (n - 1)) / n, w * .82); cw = Math.min(w, ch * 1.62); if (w < 560) cw = w;
        var y0 = top + (A - (ch * n + gap * (n - 1))) / 2;
        cs.forEach(function (c, i) { size(el(c), (w - cw) / 2 + (cw < w - 60 ? (i % 2 ? 26 : -26) : 0), y0 + i * (ch + gap), cw, ch); });
        river([[w * .9, -50], [w * .8, top + ch * .4], [w * .46, h * .5], [w * .22, h * .8], [w * .36, h + 60]], Math.min(120, w * .2));
        if (n > 2) palAt(w - P * .4, top - P * .3, P * .9); else palAt(w / 2, y0 + ch + gap / 2 - 4, P * 1.06);
      } else {
        P = Math.min(190, w * .13, A * .5); gap = n > 2 ? 26 : P + 12; cw = Math.min((w - gap * (n - 1)) / n, A * 1.22); ch = Math.min(A - 10, cw * .98);
        var x0 = (w - (cw * n + gap * (n - 1))) / 2; y0 = top + (A - ch) / 2;
        cs.forEach(function (c, i) { size(el(c), x0 + i * (cw + gap), y0, cw, ch); });
        river(wavy(false, y0 + ch * .56, h * .05, -60, w + 60, 6), Math.min(130, h * .17));
        palAt(n > 2 ? w - P * .5 : w / 2, n > 2 ? top * .5 : y0 + ch * .5, n > 2 ? Math.min(P, top * 1.05) : P);
      }
    }
    /* places in order along the river: down the page beside it, or across the page above it */
    function spots(n, x, y, w, h, tall) {
      var out = [], i, g;
      if (tall) { g = Math.max(6, Math.min(18, h * .022)); var ch = Math.min((h - g * (n - 1)) / n, w * .74), y0 = y + (h - ch * n - g * (n - 1)) / 2, rw = Math.min(74, Math.max(46, w * .14));
        for (i = 0; i < n; i++) out.push({ x: x + rw + 12, y: y0 + i * (ch + g), w: w - rw - 12, h: ch, sx: x + rw / 2, sy: y0 + i * (ch + g) + ch / 2, r: Math.min(50, rw - 2) }); }
      else { g = Math.max(12, Math.min(26, w * .02)); var cw = Math.min((w - g * (n - 1)) / n, h * 1.05, 420), x0 = x + (w - cw * n - g * (n - 1)) / 2, rh = Math.min(96, Math.max(54, h * .19)); ch = Math.min(h - rh - 14, cw * 1.34); y0 = y + Math.max(0, (h - ch - rh - 14) / 2);
        for (i = 0; i < n; i++) out.push({ x: x0 + i * (cw + g), y: y0, w: cw, h: ch, sx: x0 + i * (cw + g) + cw / 2, sy: y0 + ch + 14 + rh / 2, r: Math.min(56, rh - 14) }); }
      return out;
    }
    function alongRiver(sp, tall, w, h) {
      var a = sp[0], b = sp[sp.length - 1];
      return tall ? river(wavy(true, a.sx, 5, now.settled ? -40 : Math.max(a.y + 22, a.r / 2), h + 60, 6), Math.min(62, a.r + 12)) : river(wavy(false, a.sy, 6, -60, w + 60, 8), Math.min(84, a.r + 24));
    }
    function layRow(w, h, top, tall, cs, stones, ends) {
      var sp = spots(cs.length, 0, top, w, h - top - 8, tall);
      cs.forEach(function (c, i) { size(el(c), sp[i].x, sp[i].y, sp[i].w, sp[i].h); });
      (stones || []).forEach(function (s, i) { box(s, sp[i].sx - sp[i].r / 2, sp[i].sy - sp[i].r / 2, sp[i].r, sp[i].r); });
      alongRiver(sp, tall, w, h); endsAt(ends, sp, tall, w, h);
      if (tall) palAt(w - 40, top / 2 - 4, Math.min(84, top * .95)); else palAt(Math.max(56, sp[0].x + 30), top / 2, Math.min(120, top * 1.15));
    }
    function endsAt(ends, sp, tall, w, h) {
      if (!ends) return;
      var a = sp[0], b = sp[sp.length - 1];
      ends.forEach(function (e, i) { var s = i ? b : a;
        if (tall) { box(e, 0, i ? Math.min(h - 18, s.sy + s.r / 2 + 9) : Math.max(0, s.sy - s.r / 2 - 38), a.sx * 2, 30); e.style.display = s.h < 96 ? 'none' : ''; e.style.color = '#14161A'; }
        else { box(e, i ? Math.min(w - 74, s.sx + s.r / 2 + 14) : Math.max(0, s.sx - s.r / 2 - 88), s.sy - 9, 74, 18); e.style.color = '#14161A'; e.style.display = s.w < 190 ? 'none' : ''; } });
    }
    function laySettled(w, h, tall, cs) {
      /* where the card has taken the room, the ones either side of it are what matters */
      var fit = Math.max(3, Math.floor(tall ? (h - 6) / 62 : w / 116)), k0;
      if (cs.length > fit) { k0 = Math.max(0, Math.min(cs.length - fit, cs.indexOf(now.item.key) - Math.floor(fit / 2))); cs = cs.slice(k0, k0 + fit); }
      cs.forEach(function (c) { if (!el(c)) put(c, { dated: 1, off: 1, ok: c === now.item.key }); }); only(cs);
      var sp = spots(cs.length, 0, 4, w, h - 10, tall);
      cs.forEach(function (c, i) { size(el(c), sp[i].x, sp[i].y, sp[i].w, sp[i].h); });
      alongRiver(sp, tall, w, h);
      var at = cs.indexOf(now.item.key), s = sp[at];
      palAt(s.sx, s.sy - (tall ? 0 : 6), Math.min(tall ? s.r + 26 : s.r + 44, s.h * .95));
    }
    function layOrder(w, h, top, tall, it) {
      var n = it.cards.length, A = h - top - 8, full = now.slots.indexOf(null) < 0, two = tall && n > 3 && w < 560, hh, sp, i;
      hh = tall ? Math.min(A * .4, two ? A * .44 : (w / n) * 1.32) : Math.min(A * .42, 300); if (two) hh = A * .42;
      if (h < 420) hh = A * .46;
      sp = spots(n, 0, top, w, A - hh - (tall ? 14 : 10), tall);
      sp.forEach(function (s, i) { box(now.slotEls[i], s.x, s.y, s.w, s.h); box(now.stones[i], s.sx - s.r / 2, s.sy - s.r / 2, s.r, s.r); now.stones[i].classList.toggle('set', !!now.slots[i]); });
      alongRiver(sp, tall, w, h);
      var y = top + A - hh, g = tall ? 8 : 22, cw, ch, cols = two ? 2 : n;
      cw = Math.min((w - g * (cols - 1)) / cols, tall ? 260 : hh * 1.3); ch = two ? (hh - g) / 2 : hh; var x0 = (w - cw * cols - g * (cols - 1)) / 2;
      it.cards.forEach(function (c, i) {
        var at = now.slots.indexOf(c), s = sp[at];
        if (at >= 0) size(el(c), s.x, s.y, s.w, s.h); else size(el(c), x0 + (i % cols) * (cw + g), y + Math.floor(i / cols) * (ch + g), cw, ch);
      });
      var foot = root.querySelector('.kn-foot'); if (foot) { foot.style.top = Math.round(y + (hh - 64) / 2) + 'px'; }
      endsAt(now.ends, sp, tall, w, h);
      var nx = now.slots.indexOf(null), t = sp[nx < 0 ? n - 1 : nx], ph = tall ? Math.min(84, top) : Math.min(120, top * 1.15);
      if (tall) palAt(w - 40, top / 2 - 4, Math.min(84, top * .95)); else palAt(Math.max(56, sp[0].x + 30), top / 2, ph);
      if (full && tall) palAt(w / 2, y + hh - 26, Math.min(70, hh * .3));
    }
    function layPlace(w, h, top, tall, it) {
      var n = it.marks.length, A = h - top - 8, posts = [], c = el(it.focus), i, P, r;
      if (tall) {
        var hh = Math.min(200, Math.max(h < 600 ? 84 : 92, A * .19)), L = A - hh - 14, cx = w / 2, rw = Math.min(110, Math.max(58, w * .17)); r = Math.min(70, Math.max(46, w * .13)); P = (L - r - 4) / n;
        var lw = Math.min(w / 2 - rw / 2 - 12, 300), y0 = top + 2 + r / 2;
        it.marks.forEach(function (m, i) {
          var y = y0 + (i + .5) * P, ch = Math.min(2 * P - 12, (2.5 * P + r / 2 - 12) / 1.5, lw * 1.1), ty = Math.max(top, Math.min(top + L - ch, y - ch / 2)), left = i % 2 === 0;
          size(el(m), left ? cx - rw / 2 - 12 - lw : cx + rw / 2 + 12, ty, lw, ch);
          posts.push([left ? cx - rw / 2 - 14 : cx + rw / 2 + 14, y, cx, y]);
        });
        now.stones.forEach(function (s, i) { box(s, cx - r / 2, y0 + i * P - r / 2, r, r); });
        river(wavy(true, cx, 5, top + rw / 2 - 6, top + L - rw / 2 + 12, 7), rw, posts);
        var ph = Math.min(96, hh * .86), cw = Math.min(w - ph - 10, 520), x0 = (w - ph - 10 - cw) / 2;
        size(c, x0 + ph + 10, top + A - hh, cw, hh); palAt(x0 + ph / 2, top + A - hh / 2, ph);
        box(now.ends[0], cx + rw / 2 + 8, top - 2, 70, 16); box(now.ends[1], cx + (n % 2 ? 1 : -1) * (rw / 2 + 8) - (n % 2 ? 0 : 70), top + L - 18, 70, 16);
        now.ends[0].style.textAlign = 'left'; now.ends[1].style.textAlign = n % 2 ? 'left' : 'right'; now.ends[0].style.display = P < 78 ? 'none' : ''; now.ends[1].style.display = P < 78 ? 'none' : '';
      } else {
        /* a phone on its side: the picture in hand stands beside the river, not under it */
        var low = h < 460, ox = low ? Math.min(230, w * .28) : 0;
        hh = low ? A : Math.min(170, Math.max(84, A * .25)); L = low ? A : A - hh - 16; r = Math.min(66, Math.max(44, L * .13)); rw = Math.min(96, r + (low ? 14 : 28)); var cy = top + L / 2;
        P = (w - ox - r - 8) / n; var lh = (L - rw) / 2 - (low ? 8 : 12); x0 = ox + 4 + r / 2;
        it.marks.forEach(function (m, i) {
          var x = x0 + (i + .5) * P, cw = Math.min(2 * P - 18, (2.5 * P + r / 2 - 14) / 1.5, lh * 1.9), up = i % 2 === 0, tx = Math.max(ox, Math.min(w - cw, x - cw / 2));
          size(el(m), tx, up ? top : cy + rw / 2 + (low ? 8 : 12), cw, lh);
          posts.push([x, up ? cy - rw / 2 - 14 : cy + rw / 2 + 14, x, cy]);
        });
        now.stones.forEach(function (s, i) { box(s, x0 + i * P - r / 2, cy - r / 2, r, r); });
        river(low ? wavy(false, cy, 4, ox + rw / 2, w + 60, 9) : wavy(false, cy, 5, -60, w + 60, 9), rw, posts);
        if (low) { size(c, 0, top + 34, ox - 18, A - 34); palAt(ox - 52, top + 12, 62); }
        else { cw = Math.min(480, w * .5); size(c, (w - cw) / 2, top + A - hh, cw, hh); palAt((w - cw) / 2 - hh * .55, top + A - hh / 2, hh * .92); }
        now.ends[0].style.display = 'none'; now.ends[1].style.display = 'none';
      }
    }
    function laySide(w, h, top, tall, it) {
      var n = now.zones.length, m = it.marks.length, A = h - top - 8, f = el(it.focus), i, z, g;
      if (tall) {
        var hh = Math.min(230, Math.max(104, A * .23)), L = A - hh - 16; g = h < 600 ? 8 : 12;
        var zh = Math.max(60, Math.min(L * (m > 1 ? .17 : .27), 170)), mh = Math.min((L - zh * n - g * (n + m - 1)) / m, w * .6), rw = Math.min(74, Math.max(46, w * .14)), y = top + Math.max(0, (L - zh * n - mh * m - g * (n + m - 1)) / 2);
        for (i = 0; i < n; i++) {
          z = now.zones[i]; z.innerHTML = arrow(z.__k === 0 ? 'up' : z.__k === 2 ? 'down' : 'mid') + '<span>' + z.__t + '</span>'; z.style.setProperty('--zf', Math.min(44, zh * .42) + 'px');
          if (z.__k === 1) z.innerHTML = '<span>Between</span>';
          box(z, rw + 12, y, w - rw - 12, zh); y += zh + g;
          if (i < m) { size(el(it.marks[i]), rw + 12, y, w - rw - 12, mh); now['my' + i] = y + mh / 2; y += mh + g; }
        }
        river(wavy(true, rw / 2, 5, top + 26, h - hh - 44, 6), Math.min(62, rw));
        palAt(rw / 2, m > 1 ? (now.my0 + now.my1) / 2 : now.my0, Math.min(92, rw + 22));
        var cw = Math.min(w, 560); size(f, (w - cw) / 2, top + A - hh, cw, hh);
      } else {
        var low = h < 460, ox = low ? Math.min(230, w * .28) : 0, W1 = w - ox;
        hh = low ? A : Math.min(260, Math.max(100, A * .4)); L = low ? A : A - hh - 18; g = low ? 10 : 18; var rh = Math.min(84, Math.max(44, L * .2)), ch = L - rh - 12, mw = Math.min(ch * 1.3, W1 * (m > 1 ? .2 : .3)), zw = Math.min((W1 - mw * m - g * (n + m - 1)) / n, 420), x = ox + (W1 - zw * n - mw * m - g * (n + m - 1)) / 2;
        for (i = 0; i < n; i++) {
          z = now.zones[i]; z.innerHTML = z.__k === 0 ? arrow('left') + '<span>Before</span>' : z.__k === 2 ? '<span>After</span>' + arrow('right') : '<span>Between</span>'; z.style.setProperty('--zf', Math.min(m > 1 ? 34 : 50, zw * .16) + 'px');
          box(z, x, top, zw, ch); x += zw + g;
          if (i < m) { size(el(it.marks[i]), x, top, mw, ch); now['mx' + i] = x + mw / 2; x += mw + g; }
        }
        river(wavy(false, top + ch + 12 + rh / 2, 5, -60, w + 60, 8), Math.min(74, rh));
        palAt(m > 1 ? (now.mx0 + now.mx1) / 2 : now.mx0, top + ch + 6 + rh / 2, rh + 26);
        cw = Math.min(hh * 2.3, w * .62); if (low) size(f, 0, top, ox - 18, A - rh - 12); else size(f, (w - cw) / 2, top + A - hh, cw, hh);
      }
    }

    /* ----------------------------------------------------------- answering */
    function pick(c) {
      var it = now.item;
      if (KN.phase !== 'ask' || !c) return;
      now.touched = true;
      if (it.kind === 'first') {
        var ok = c === it.order[0]; judge(ok);
        var o = it.order;
        return settle(ok, { answer: o[0].title, teach: '<b>' + esc(o[0].when) + '</b> — this came first. ' + o.slice(1).map(function (c) { return '“' + esc(c.title) + '” came later: ' + esc(c.when) + '.'; }).join(' ') });
      }
      if (it.kind === 'odd') {
        ok = c === it.focus; judge(ok);
        var i = it.order.indexOf(it.focus);
        return settle(ok, { answer: it.focus.title, teach: '<b>' + esc(it.focus.when) + '</b> — ' + where(it, i) + '.' });
      }
      if (it.kind === 'order') { var at = now.slots.indexOf(c); tap(); if (at >= 0) now.slots[at] = null; else now.slots[now.slots.indexOf(null)] = c; tidy(at >= 0); }
    }
    function where(it, i) { var a = it.order[i - 1], b = it.order[i + 1]; function t(c) { return '“' + esc(c.title) + '”'; } return a && b ? 'after ' + t(a) + ' and before ' + t(b) : a ? 'after ' + t(a) : 'before ' + t(b); }
    /* the last picture has only one stone left: it goes there by itself — unless it was just taken back */
    function tidy(took) {
      var it = now.item, left = now.slots.filter(function (s) { return !s; }).length;
      if (left === 1 && !took) { now.slots[now.slots.indexOf(null)] = it.cards.filter(function (c) { return now.slots.indexOf(c) < 0; })[0]; }
      it.cards.forEach(function (c) { var s = now.slots.indexOf(c); el(c).setAttribute('aria-label', c.title + (s >= 0 ? ', on stone ' + (s + 1) : '')); });
      askOrder(it.retry ? 'One more go at this one' : ''); lay();
      var b = root.querySelector('[data-kn="lock"]'); if (b) b.focus({ preventScroll: true });
    }
    function lock() {
      var it = now.item; if (KN.phase !== 'ask' || it.kind !== 'order' || now.slots.indexOf(null) >= 0) return;
      var ok = it.order.every(function (c, i) { return now.slots[i] === c; }); judge(ok);
      settle(ok, { answer: ok ? it.key.title : 'First: ' + it.order[0].title, teach: '<b>' + esc(it.order[0].when) + '</b>. Then ' + it.order.slice(1).map(function (c) { return '“' + esc(c.title) + '”, ' + esc(c.when); }).join('; then ') + '.' });
    }
    function place(i) {
      var it = now.item; if (KN.phase !== 'ask' || (it.kind !== 'place' && it.kind !== 'side')) return;
      now.touched = true;
      var at = it.order.indexOf(it.focus), ok = it.kind === 'side' ? i === it.zone : i === at; judge(ok);
      settle(ok, { answer: it.focus.title, teach: '<b>' + esc(it.focus.when) + '</b> — ' + where(it, at) + '.' });
    }
    function onClick(e) {
      if (moved) { moved = false; return; }
      var t = e.target.closest ? e.target.closest('button') : null; if (!t || !root.contains(t) || t.disabled) return;
      if (t.hasAttribute('data-kn')) { var a = t.getAttribute('data-kn'); if (a === 'lock') lock(); else if (a === 'end') finish(); return; }
      if (t.hasAttribute('data-disc')) { tap(); visit(+t.getAttribute('data-disc')); return; }
      if (KN.phase !== 'ask') return;
      if (t.hasAttribute('data-gap')) place(+t.getAttribute('data-gap'));
      else if (t.hasAttribute('data-zone')) place(+t.getAttribute('data-zone'));
      else if (t.hasAttribute('data-pick')) pick(t.__c);
    }

    /* ------------------------------------------------------------- dragging */
    var drag = null, moved = false;
    function onDown(e) {
      if (KN.phase !== 'ask' || drag || (e.button && e.button > 0)) return;
      var c = e.target.closest && e.target.closest('.kn-card[data-drag]'); if (!c) return;
      now.touched = true;
      drag = { el: c, id: e.pointerId, x: e.clientX, y: e.clientY, r: c.__r, on: false };
    }
    function targets() { var it = now.item; return it.kind === 'order' ? now.slotEls : it.kind === 'place' ? now.stones : it.kind === 'side' ? now.zones : []; }
    function under(x, y) {
      var b = root.getBoundingClientRect(), best = null, bd = 1e9, px = x - b.left, py = y - b.top;
      targets().forEach(function (t, i) {
        var r = t.__r, dx = Math.max(r.x - px, 0, px - r.x - r.w), dy = Math.max(r.y - py, 0, py - r.y - r.h), d = Math.sqrt(dx * dx + dy * dy);
        if (d < bd) { bd = d; best = i; }
      });
      return bd <= (now.item.kind === 'place' ? 46 : 14) ? best : null;
    }
    function onMove(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) { if (dx * dx + dy * dy < 64) return; drag.on = true; drag.el.classList.add('lift'); }
      if (e.cancelable) e.preventDefault();
      drag.el.style.setProperty('--x', Math.round(drag.r.x + dx) + 'px'); drag.el.style.setProperty('--y', Math.round(drag.r.y + dy) + 'px');
      var u = under(e.clientX, e.clientY); targets().forEach(function (t, i) { t.classList.toggle('hot', i === u); });
    }
    function onUp(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag; drag = null; if (!d.on) return;
      moved = true; W.setTimeout(function () { moved = false; }, 60);
      d.el.classList.remove('lift'); targets().forEach(function (t) { t.classList.remove('hot'); });
      var u = e.type === 'pointercancel' ? null : under(e.clientX, e.clientY), it = now.item, c = d.el.__c;
      if (it.kind === 'order') {
        var at = now.slots.indexOf(c); tap();
        if (u == null) { if (at >= 0) now.slots[at] = null; } else { var was = now.slots[u]; now.slots[u] = c; if (at >= 0 && at !== u) now.slots[at] = was; }
        tidy(u == null);
      } else if (u != null) place(u); else lay();
    }

    /* ------------------------------------------------------------- the keys */
    function onKey(e) {
      if (dead) return;
      if (!host.isConnected) { teardown(); return; }
      if (ST.busy() || e.metaKey || e.ctrlKey || e.altKey) return;
      var key = e.key, all = [].slice.call(root.querySelectorAll('.kn-f:not([disabled])')), it = now && now.item;
      if (now && now.walk) {
        if (/^Arrow/.test(key)) { e.preventDefault(); visit(Math.max(0, Math.min(now.walk.length - 1, now.at + (/Right|Down/.test(key) ? 1 : -1)))); }
        return;
      }
      if (KN.phase !== 'ask' || !it) return;
      if (it.kind === 'place' || it.kind === 'side') all = all.filter(function (b) { return !b.classList.contains('kn-card'); });
      var at = all.indexOf(D.activeElement);
      if (/^[1-9]$/.test(key) && +key <= all.length) { e.preventDefault(); now.touched = true; all[+key - 1].click(); return; }
      if (key === 'Backspace' && it.kind === 'order') { for (var i = now.slots.length - 1; i >= 0; i--) if (now.slots[i]) { e.preventDefault(); pick(now.slots[i]); break; } return; }
      if (/^Arrow/.test(key) && all.length) { e.preventDefault(); now.touched = true; all[at < 0 ? 0 : (at + (/Right|Down/.test(key) ? 1 : -1) + all.length) % all.length].focus({ preventScroll: true }); return; }
      if (key === 'Enter' && at < 0 && it.kind === 'order' && !/^(BUTTON|A)$/.test((D.activeElement || {}).tagName || '')) { e.preventDefault(); lock(); }
    }

    /* ---------------------------------------------------------------- the walk
       What the round made: its moments in order on one winding river. The tortoise walks it once;
       then a child may stop at any of them and read what happened, and how it is known. */
    function walk() {
      KN.phase = 'walk'; KN.item = null;
      only([]); dropAll('.kn-stone,.kn-zone,.kn-slot,.kn-foot,.kn-end,.kn-hand');
      ST.progress(total, total); ST.mood('');
      var focus = {}; items.forEach(function (i) { focus[i.focus.id] = 1; });
      var cap = room.h < 620 && room.w < 700 ? 8 : 10, list = seen.filter(function (c) { return focus[c.id]; }).concat(shuffle(seen.filter(function (c) { return !focus[c.id]; })));
      list = inTime(list.filter(function (c, i) { return list.indexOf(c) === i; }).slice(0, cap));
      now = { walk: list, at: -1, item: null };
      ask('Your river of time');
      now.discs = list.map(function (c, i) { var b = mk('kn-disc kn-f', '<i>' + picHTML(c) + '</i><span>' + esc(c.when) + '</span>', 'button'); b.setAttribute('data-disc', i); b.setAttribute('aria-label', c.title + ', ' + c.when); return b; });
      now.read = mk('kn-read gx-block'); now.read.setAttribute('aria-live', 'polite');
      var arg = SET.arguing.length ? shuffle(SET.arguing)[0] : null;
      if (arg) { now.arg = mk('kn-arg', '<b>Historians are still arguing</b> about when ' + esc((PLATES[arg.id] || [arg.what])[0].replace(/^The /, 'the ')) + '.', 'p'); now.arg.setAttribute('data-arguing', arg.id); }
      mk('kn-foot', '<button type="button" class="btn kn-f" data-kn="end">Done</button>');
      lay();
      if (calm) { now.discs.forEach(function (d) { d.classList.add('up'); }); visit(list.length - 1); return; }
      list.forEach(function (c, i) { later(350 + i * 420, function () { if (!now.walk) return; now.discs[i].classList.add('up'); if (!now.stopped) { visit(i, true); tick(); } }); });
      root.querySelector('[data-kn="end"]').focus({ preventScroll: true });
    }
    function tick() { try { if (W.IND_SFX) W.IND_SFX.play('tick'); } catch (e) {} }
    function visit(i, byItself) {
      if (!now.walk || !now.walk[i]) return;
      if (!byItself) { now.stopped = true; now.discs.forEach(function (d) { d.classList.add('up'); }); }
      now.at = i; var c = now.walk[i];
      now.discs.forEach(function (d, j) { if (j === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      now.read.innerHTML = '<span class="kn-pic">' + picHTML(c) + '</span><div><b>' + esc(c.title) + '</b><em>' + esc(c.when) + '</em></div><p>' + esc(c.what) + '</p><small>' + esc(src(c)) + (c.shows ? ' · picture: ' + esc(c.shows) : '') + '</small>';
      fitRead();
      palTo(i);
    }
    /* the whole sentence, always: the words give way before the box does */
    /* the words as large as the card will take; where it is a low one, the picture gives them room first */
    function fitRead() {
      var R = now.read, p = R.querySelector('p'), side = R.classList.contains('side'), z; if (!p) return;
      R.style.gridTemplateColumns = ''; R.classList.remove('bare');
      function full() { return R.scrollHeight > R.clientHeight + 1; }
      for (z = side ? 23 : 18; z >= 15; z -= .5) { p.style.fontSize = z + 'px'; if (!full()) return; }
      if (side) R.style.gridTemplateColumns = '20% minmax(0,1fr)';
      for (z = 17; z >= 13; z -= .5) { p.style.fontSize = z + 'px'; if (!full()) return; }
      R.classList.add('bare');
    }
    function palTo(i) { var p = now.pts && now.pts[Math.max(0, i)]; if (p) { var z = Math.min(84, now.d * .74); palAt(Math.min(room.w - z * .4, p[0] + now.d * .62), p[1] - now.d * .2, z); } }
    function layWalk() {
      var w = room.w, h = room.h, n = now.walk.length, q = root.querySelector('.kn-q'), foot = 66, tall = w < 700, top;
      q.style.display = ''; q.style.textAlign = tall ? 'left' : 'center'; q.style.paddingRight = ''; top = q.offsetHeight + 10;
      var low = h < 460, ox = low ? Math.min(290, w * .36) : 0, W1 = w - ox; tall = tall || low;
      now.read.classList.toggle('side', !tall);
      var ah = now.arg ? (tall && !low ? 40 : 24) : 0, rh = low ? h - top - foot - 4 : tall ? Math.max(204, Math.min(230, h * .26)) : Math.max(150, Math.min(240, h * .27)), L = low ? h - top - ah : h - top - foot - rh - ah - 18;
      var cols = low || w > h ? Math.ceil(n / 2) : tall ? (n > 6 ? 4 : 3) : Math.max(3, Math.ceil(n / 3)); if (n <= cols) cols = n;
      var rows = Math.ceil(n / cols), dy = L / rows, step = W1 / cols; if (rows < 2) dy = Math.min(dy, 260);
      now.d = Math.max(44, Math.min(150, step - 18, dy - 44)); now.pts = [];
      var flow = [], y0 = top + Math.max(0, (L - dy * rows) / 2);
      for (var i = 0; i < n; i++) {
        var r = Math.floor(i / cols), inRow = r === rows - 1 ? n - r * cols : cols, cI = i % cols, x = r % 2 ? w - (cI + .5) * step : ox + (cI + .5) * step, y = y0 + r * dy + now.d / 2 + 2 + (cI % 2 ? Math.min(12, dy * .08) : 0);
        now.pts.push([x, y]); var b = now.discs[i]; b.style.setProperty('--d', Math.round(now.d) + 'px'); box(b, x - (step - 6) / 2, y - now.d / 2, step - 6, dy - 6); b.style.height = 'auto';
      }
      flow.push([ox ? ox : -50, now.pts[0][1] + 6]);
      for (i = 0; i < n; i++) { if (i && i % cols === 0) { var side = Math.floor(i / cols) % 2 ? w + 4 : ox - 4; flow.push([side, (now.pts[i - 1][1] + now.pts[i][1]) / 2]); } flow.push(now.pts[i]); }
      var lastL = Math.floor((n - 1) / cols) % 2; flow.push([lastL ? (ox || -50) : w + 50, now.pts[n - 1][1] + 8]);
      river(flow, Math.max(30, Math.min(64, now.d * .56)));
      var y1 = low ? top : h - foot - rh - ah - 4, rw = low ? ox - 20 : Math.min(w, 860), ft = root.querySelector('.kn-foot'); box(now.read, low ? 0 : (w - rw) / 2, y1, rw, rh);
      if (now.arg) { now.arg.style.top = Math.round(low ? h - 22 : y1 + rh + 8) + 'px'; now.arg.style.left = ox + 'px'; }
      ft.style.top = Math.round(h - foot + 2) + 'px'; ft.style.right = low ? (w - ox + 20) + 'px' : '';
      if (now.at >= 0) visit(now.at, true); else palTo(0);
    }

    on(root, 'click', onClick);
    on(root, 'pointerdown', onDown);
    on(W, 'pointermove', onMove, { passive: false });
    on(W, 'pointerup', onUp); on(W, 'pointercancel', onUp);
    on(D, 'keydown', onKey);
    ST.onRoom(function (r) { room = r; if (!dead) lay(); });
    show();

    function cleanup() { dead = true; offs.forEach(function (f) { try { f(); } catch (e) {} }); offs = []; timers.forEach(function (t) { W.clearTimeout(t); }); }
    function teardown() { finished = true; cleanup(); if (!opts.stage) ST.destroy(); }
    teardown.destroy = teardown;
    return teardown;
  }

  /* the data a round reads, loaded on demand when the host mounted this before its groups */
  function needs(groups, ready, eng) {
    var wrap = function (host, opts, done) {
      if (ready() || !W.IND_LOAD) return eng(host, opts, done);
      var td = null, gone = false;
      host.innerHTML = '<p role="status" style="text-align:center;padding:40px 0;color:var(--muted)">Opening…</p>';
      var go = function () { if (!gone && host.isConnected) td = eng(host, opts, done); };
      W.IND_LOAD(groups).then(go, go);
      var t = function () { gone = true; if (typeof td === 'function') td(); };
      t.destroy = t;
      return t;
    };
    return wrap;
  }

  var REG = {
    id: 'kaalnadi', name: 'Kaal Nadi', sub: 'put history in order on the River of Time',
    blurb: 'Moments from the app\'s history pages, as pictures: say which came first and set them on the river.',
    icon: 'map', minutes: 4, tag: 'Itihaas', c: '#1f6f9f', c2: '#3aa0a0',
    teaches: true, review: true,
    /* OPENED BY THE OWNER BEFORE REVIEW: still review: true (nobody has signed), open to every child;
       the host says so on the game's page */
    open: { to: 'everyone', by: 'owner', on: '2026-10-09', who: 'a historian',
      why: 'Owner, 9 Oct 2026: \u201copen them all to everyone now, like the gita\u201d \u2014 the publisher\u2019s decision, never a reviewer\u2019s sign-off.' },
    how: 'What came first? Put moments from history in order, from long ago to now.', practised: 'Which came first, from the first cities to the Moon.',
    levels: LEVELS,
    set: { of: function () { return cardSet().cards.filter(function (c) { return c.pic; }).length; }, noun: 'moments placed on the river' },
    engine: needs(['content', 'games'], function () { return !!(W.IND_ITIHAAS && W.IND_STAGE); }, engine)
  };
  /* the check reads the card set the engine reads — one implementation */
  REG.engine.cardSet = cardSet; REG.engine.parseWhen = parseWhen; REG.engine.before = before;
  REG.engine.plates = PLATES; REG.engine.picURL = picURL; REG.engine.scenes = DRAW;
  W.IND_GAMES = W.IND_GAMES || [];
  W.IND_GAMES.push(REG);
})();
