/* Bizzing India — the river of time's age maps: which places stand on each age's map, the places
   beyond today's outline, and each age's named zones of influence.

   Moved out of app.js (19 Dec 2026) so the phone's first screen does not carry them: only an age's map
   reads them (app.js timeLens), and that screen loads the map group this file rides in. Byte for byte
   the tables app.js held, with their own notes. */
(function () {
  var W = window;
  /* which Sabhyata sites stand on each age's map (same 1000x1100 frame), and
     which Sabhyata era index to use so a city wears its name OF THAT AGE —
     Kashi is Banaras under the sultans and Varanasi today; Bombay only
     becomes Mumbai in the takeoff. The facts behind every pin are the
     sites' own, already written and sourced in data-sabhyata. */
  var TIME_SITES = {
    harappa: ['dholavira', 'lothal', 'rakhigarhi', 'kalibangan'],
    vedic: ['hastinapura', 'kashi', 'ujjain', 'vaishali'],
    'buddha-age': ['vaishali', 'kashi', 'pataliputra', 'sanchi'],
    maurya: ['pataliputra', 'sanchi', 'dhauli', 'ujjain', 'sopara'],
    gupta: ['pataliputra', 'nalanda', 'mathura', 'ujjain', 'ajanta'],
    souths: ['madurai', 'muziris', 'sopara', 'ajanta'],
    chola: ['thanjavur', 'mamallapuram', 'madurai'],
    'temple-builders': ['konark', 'thanjavur', 'mamallapuram', 'madurai'],
    'sultanate-mughal': ['delhi', 'agra', 'hampi'],
    'marathas-sikhs': ['amritsar', 'surat', 'delhi'],
    colonial: ['mumbai', 'kolkata', 'surat', 'delhi'],
    freedom: ['ahmedabad', 'delhi', 'amritsar', 'kolkata'],
    modern: ['chandigarh', 'delhi', 'mumbai', 'kolkata'],
    'naya-bharat': ['bengaluru', 'sriharikota', 'mumbai', 'ahmedabad']
  };
  /* cities of the story that stand BEYOND today's outline, on the soft
     wider-subcontinent wash — the ages spilled past every modern border,
     and the First Cities map without Harappa and Mohenjo-daro is a hole.
     Facts are sourced here directly (they have no Sabhyata site to lean
     on, because the game keeps to today's India); a pin is a place and a
     telling, never a boundary. */
  var TIME_XSITES = {
    harappa: [
      { id: 'x-harappa', x: 95, y: 250, name: 'Harappa',
        fact: 'The city on the old Ravi that gave the whole civilization its name — excavated from 1921 under Daya Ram Sahni, the first of the great Indus cities to be dug.',
        more: ['In the 1850s railway builders crushed thousands of its ancient bricks for track ballast — walls that had stood four thousand years went under the Lahore–Multan line.',
               'Its little carved seals carry a script no one alive can read — the writing of the first cities is still a locked door.'],
        sources: ['Possehl, The Indus Civilization: A Contemporary Perspective (2002)', 'Cunningham’s 1872 ASI report (the ballast loss); the undeciphered Indus script'] },
      { id: 'x-mohenjo', x: -35, y: 440, name: 'Mohenjo-daro',
        fact: 'The largest city of the Indus world, on the lower Indus in Sindh — home of the Great Bath, dug from 1922 and a UNESCO World Heritage Site since 1980.',
        more: ['Its streets run in a neat grid, with brick-covered drains beneath them — careful town planning, four and a half thousand years ago.',
               'The little bronze “Dancing Girl”, hand on hip, was found here — one of the oldest cast-bronze figures anywhere, and still full of attitude.'],
        sources: ['UNESCO World Heritage listing: Archaeological Ruins at Moenjodaro (1980)', 'Marshall, Mohenjo-daro and the Indus Civilization (1931); the Dancing Girl (National Museum, New Delhi)'] }
    ],
    'buddha-age': [
      { id: 'x-taxila', x: 60, y: 165, name: 'Takshashila',
        fact: 'The great crossroads city of Gandhara on the Uttarapatha road, remembered as a centre of learning — its mounds, dug by John Marshall over two decades, are a UNESCO World Heritage Site.',
        more: ['The Jataka tales are full of princes and students sent off to Takshashila to study — it is the boarding school of the old stories.',
               'Tradition also places Panini here — the grammarian whose rulebook of Sanskrit is still studied with awe.'],
        sources: ['Marshall, Taxila (1951); UNESCO World Heritage listing: Taxila (1980)', 'Jataka tales (Takkasila as the seat of learning); the Panini tradition (Katha frame)'] }
    ],
    'marathas-sikhs': [
      { id: 'x-lahore', x: 165, y: 228, name: 'Lahore',
        fact: 'Maharaja Ranjit Singh took Lahore in 1799 and made it the capital of the Sikh Empire — the court that held the Punjab together for half a century.',
        more: ['For a time the Koh-i-noor diamond sat in Ranjit Singh’s treasury at Lahore, worn on his arm on the greatest days.',
               'The Mughals loved this city too — Lahore’s great fort and the Shalimar Gardens are a World Heritage Site today.'],
        sources: ['Khushwant Singh, A History of the Sikhs, Vol. 1 (2004)', 'UNESCO World Heritage listing: Fort and Shalamar Gardens in Lahore (1981)'] }
    ]
  };
  TIME_XSITES.maurya = TIME_XSITES['buddha-age'];
  /* every zone carries a NAME a child can tap for — broad-strokes labels
     (a river country, a heartland, a coast), never a border and never a
     claim of one: the callout says so in words every time */
  var TIME_ZONES = {
    harappa: [[150, 480, 130, 'Around Dholavira and Lothal'], [275, 300, 140, 'Around Rakhigarhi and Kalibangan'],
      [40, 380, 150, 'Towards Harappa and Mohenjo-daro']],
    vedic: [[240, 280, 150, 'The Sapta Sindhu country'], [420, 400, 160, 'The Ganga\u2013Yamuna doab'],
      [60, 300, 120, 'Towards the northwest passes']],
    'buddha-age': [[576, 457, 150, 'Magadha'], [460, 430, 130, 'Kashi and Kosala']],
    maurya: [[576, 457, 190, 'Magadha, the heart'], [360, 400, 190, 'The northern plains'],
      [280, 570, 180, 'Malwa and the west'], [350, 760, 150, 'The southern reaches'],
      [60, 300, 150, 'Towards Gandhara']],
    gupta: [[576, 457, 170, 'The Gupta heartland'], [400, 410, 170, 'The northern plains'], [300, 550, 120, 'Malwa']],
    souths: [[360, 970, 120, 'The Tamil country'], [302, 807, 130, 'The southern Deccan'],
      [210, 730, 120, 'The Konkan coast'], [420, 700, 120, 'The eastern Deccan']],
    chola: [[390, 950, 140, 'The Kaveri delta \u2014 the Chola heart'], [430, 860, 120, 'The coast the ships knew'],
      [340, 1000, 100, 'The Pandya south']],
    'temple-builders': [[387, 956, 110, 'The Kaveri delta'], [302, 807, 120, 'The Deccan of the Chalukyas'],
      [500, 610, 110, 'Kalinga, of Konark'], [190, 560, 110, 'The western kingdoms'], [680, 560, 110, 'Bengal']],
    'sultanate-mughal': [[326, 347, 180, 'Delhi, the seat'], [460, 450, 190, 'The Gangetic plain'],
      [300, 610, 160, 'Malwa and the Deccan edge'], [620, 480, 150, 'Bengal']],
    'marathas-sikhs': [[215, 690, 170, 'The Maratha country'], [252, 237, 130, 'The Sikh Punjab'],
      [330, 560, 140, 'Malwa and the trade routes']],
    colonial: [[400, 550, 300, 'Under colonial rule'], [620, 450, 240, 'Under colonial rule'],
      [250, 750, 200, 'Under colonial rule']],
    freedom: [[400, 550, 300, 'The freedom movement, everywhere'], [620, 450, 240, 'The freedom movement, everywhere'],
      [250, 750, 200, 'The freedom movement, everywhere']],
    modern: [[400, 550, 300, 'The young Republic'], [620, 450, 240, 'The young Republic'],
      [250, 750, 200, 'The young Republic']],
    'naya-bharat': [[400, 550, 300, 'India in the takeoff'], [620, 450, 240, 'India in the takeoff'],
      [421, 860, 110, 'To the stars from Sriharikota']]
  };
  W.IND_TIME_MAP = { sites: TIME_SITES, xsites: TIME_XSITES, zones: TIME_ZONES };
})();
