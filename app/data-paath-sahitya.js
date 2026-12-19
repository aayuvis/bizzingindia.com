/* Bizzing India — Paathshala: the two literature courses, Indian Poetry (Kavita) and Indian
   Literature (Sahitya). Owner, 19 Dec 2026: "an Indian literature course and an Indian poetry
   course with top Indian authors' work captured".

   THE SAME COURSE AS EVERY OTHER: parts of four stops and a project, hours = parts x 3, a test on a
   later day (ledger() in paath.js is still the only door to the mastery record), and a project that
   opens only when the test is passed. What is new is the shelf the stops point at:

       kv   a work — data-kavita.js and data-sahitya.js (the `sahitya` group), built by
            tools/build-sahitya.py, which CUTS every line of a poem or a passage out of the page it was
            fetched from. Nothing here or there is a line typed from memory.
       lk   a writer — who, when, what, from the page cited beside it

   PUBLIC DOMAIN ONLY. A work is quoted only if its writer died before 1965; its English only if that
   is the writer's own, or a translation published before 1930 by somebody who also died before 1965.
   Where no English is free, the card shows the app's plain words and SAYS they are the app's, not a
   translation. A writer still in copyright is a card about them and no line of theirs — `kavya` in
   tools/check-paath.js holds all of it.

   NOT HINDI = INDIAN. Between them the two courses read Tamil, Telugu, Kannada, Malayalam, Marathi,
   Gujarati, Sanskrit, Urdu, Bengali, Hindi and Indian English in their own scripts and faces, and meet
   writers of Punjabi, Kashmiri, Odia and Assamese — and every part says "ask at home", because the
   family's own language is the one these cannot hold.

   FAITH FROM THE INSIDE. Andal's song, Narsinh Mehta's and Iqbal's prayer are given as the people who
   sing them hold them, side by side and never ranked. Nothing about caste, Partition or communal
   conflict is in either course: a work whose subject is one of those was left out (the first verse of
   the Ramayana, whose only free English calls the hunter an "outcast", is the one that was cut).

   PICTURES. sahitya-art-manifest.js lists the paintings tools/gen-sahitya-art.py has made. Until then
   each board is a painting the app already has, of a thing the course teaches, and every part's
   banner is its work's own opening words in their own script. */
(function () {
  var P = window.IND_PAATH; if (!P) return;
  var ART = window.IND_SAHITYA_ART || [], CREDIT = window.IND_SAHITYA_ART_CREDIT || {};
  function art(id, fallback) { return ART.indexOf(id) >= 0 ? 'art/sahitya/' + id + '.jpg' : fallback; }
  /* a painted cover's alt line names its tradition and region, from the generator's own record */
  function alt(id, painted, fallback) { return ART.indexOf(id) >= 0 ? painted + ', painted in the ' + CREDIT[id] + ' style' : fallback; }

  var KAVITA = {
    id: 'kavita-course', name: 'Indian Poetry', sub: 'Kavita · poets of many languages, in their own words',
    hours: 24, ages: [8, 12], badge: 'katha', icon: 'script', colour: '#B5476B',
    cover: art('kavita-cover', 'art/story/fk-ghalib-mangoes.jpg'),
    coverAlt: alt('kavita-cover', 'A family reading poems aloud in a moonlit courtyard',
                  'Mirza Ghalib in his Delhi courtyard, from the story of Ghalib and the mangoes'),
    premium: false, ready: 70,
    blurb: 'A couplet in Telugu, a cloud carrying a letter in Sanskrit, a dawn song in Tamil, a child’s prayer in ' +
           'Urdu, a fallen flower in Malayalam — every poem in its own script, with the English beside it.',
    why: 'Poetry is where a language keeps its best sentences, and the diaspora child hears it least. A course ' +
         'that reads each poem in its own script, sourced, is also a course in how many Indias there are.',
    note: 'Every line of a poem here is copied from a public-domain edition and cited; nothing is from memory. ' +
          'Where there is no free English, the app says the English is its own plain words.',
    takeHome: 'poem cards with each poem in its own script, its English and where both come from, a question to ' +
              'ask at the table for every part, something to do at home, and every project brief with room to write.',
    modules: [
      { id: 'k1', name: 'Two lines are enough', hours: 3,
        objective: 'say what a couplet is and read one from two languages',
        talk: 'Is there a saying in our family that is only two lines long? Who says it, and when?',
        home: 'Ask somebody at home for a short saying in the family’s own language. Write it down exactly as they say it.',
        lessons: [
          { k: 't', n: 'Seven words, two lines', m: 25, o: 'say what Thiruvalluvar’s couplets are', use: { sh: ['kural-391', 'kural-100'], lk: ['valluvar'] } },
          { k: 't', n: 'Salt and camphor', m: 25, o: 'say what Vemana’s verse compares, and why', use: { kv: ['vemana-salt'], lk: ['vemana'] } },
          { k: 'p', n: 'Which short poem is it?', m: 20, o: 'tell four short poems apart by their words', use: { kv: ['vemana-salt', 'basavanna-vachana', 'bharati-aathichoodi', 'ghalib-playground'] } },
          { k: 'c', n: 'Say one by heart', m: 15, o: 'say one couplet from memory and what it means', use: {} } ],
        project: { id: 'k1p', name: 'A couplet of your own', m: 95,
          task: { k: 'match', title: 'Which language is it in?',
                  say: 'The opening words of four poems on this course. Pair each with the language it is written in.',
                  pairs: [['ఉప్పు కప్పురంబు నొక్కపోలికనుండుఁ', 'Telugu', 'te'],
                          ['கற்க கசடறக் கற்பவை கற்றபின்', 'Tamil', 'ta'],
                          ['વૈષ્ણવજન તો તેને રે કહીયે', 'Gujarati', 'gu'],
                          ['لب پہ آتی ہے دعا بن کے تمنا میری', 'Urdu', 'ur']],
                  about: ['kv:vemana-salt', 'sh:kural-391', 'kv:narsinh-vaishnav', 'kv:iqbal-dua'] },
          brief: 'Write a couplet of your own — two lines, about one true thing you have noticed, the way Vemana ' +
                 'noticed salt and camphor. Then ask somebody at home to say it back to you in another language.',
          made: 'a two-line poem, and its twin in another language' } },

      { id: 'k2', name: 'A cloud carries a letter', hours: 3,
        objective: 'tell the story of the Cloud-Messenger and trace the cloud’s road',
        talk: 'If you could send a message to somebody far away with anything at all — a cloud, a bird, the wind — what would carry it, and to whom?',
        home: 'Find the place on the map where somebody in our family lives far away. How would a cloud get there from here?',
        lessons: [
          { k: 't', n: 'An exile on a hill', m: 25, o: 'say who is sending the message, and why he cannot go himself', use: { kv: ['kalidasa-megha-ashadha'], lk: ['kalidasa'], it: ['gupta'] } },
          { k: 't', n: 'Carry my message', m: 25, o: 'say what he asks the cloud to do', use: { kv: ['kalidasa-megha-message'] } },
          { k: 'p', n: 'The cloud’s road', m: 20, o: 'name the hills and the river the cloud crosses', use: { bg: ['vindhya-range-mp', 'narmada-river-mp'], kv: ['kalidasa-megha-ashadha', 'kalidasa-megha-message'] } },
          { k: 'c', n: 'Tell the story', m: 15, o: 'tell the Cloud-Messenger to somebody who has never heard it', use: {} } ],
        project: { id: 'k2p', name: 'Send a message by cloud', m: 95,
          task: { k: 'order', title: 'The cloud’s road north',
                  say: 'Arthur Ryder, who put the poem into English in 1912, traced the road the cloud flies. Put his places in order, from the start — in his spellings.',
                  items: ['the Himalaya', 'the city of Ujjain', 'near the modern Nagpore', 'the upper Ganges', 'the Nerbudda River'],
                  answer: ['near the modern Nagpore', 'the Nerbudda River', 'the city of Ujjain', 'the upper Ganges', 'the Himalaya'],
                  about: ['kv:kalidasa-megha-message', 'bg:vindhya-range-mp', 'bg:narmada-river-mp'] },
          brief: 'Write a letter to somebody far away, and draw the road a cloud would take to carry it: the hills, ' +
                 'the rivers and the cities it would pass. Name them the way Kalidasa did, by what is beautiful about each.',
          made: 'a letter and the map of its road' } },

      { id: 'k3', name: 'Songs sung at dawn', hours: 3,
        objective: 'say what Andal’s song and Dnyaneshwar’s prayer ask for, as the people who sing them hold them',
        talk: 'Is there a song somebody in our family sings early in the morning, or at prayer time? What is it asking for?',
        home: 'Ask somebody at home to sing you one morning song or prayer, and ask them who taught it to them.',
        lessons: [
          { k: 't', n: 'Margazhi mornings', m: 25, o: 'say when Andal’s songs are sung, and what the first one asks', use: { kv: ['andal-margazhi'], lk: ['andal'], ge: ['thiruppavai-margazhi'] } },
          { k: 't', n: 'The gift asked for', m: 25, o: 'say what Dnyaneshwar asks for in the Pasaydan', use: { kv: ['dnyaneshwar-pasaydan'], lk: ['dnyaneshwar'] } },
          { k: 'p', n: 'Whose song is it?', m: 20, o: 'tell the songs and prayers of this course apart', use: { kv: ['andal-margazhi', 'dnyaneshwar-pasaydan', 'iqbal-dua', 'narsinh-vaishnav'] } },
          { k: 'c', n: 'What it asks for', m: 15, o: 'say in your own words what one of the songs asks for', use: {} } ],
        project: { id: 'k3p', name: 'The family’s morning song', m: 95,
          task: { k: 'writeOwn', title: 'Write the first line of a song your family sings',
                  clue: 'One line, as it is sung at home',
                  say: 'The board writes Devanagari. If your family’s song is in another script, the app will say so rather than call it wrong — only somebody at home can say whether it is right.' },
          brief: 'Learn one morning song or prayer that somebody in your family sings — all of it, not just the first ' +
                 'line. Write it down in its own script, and under it, in your own words, what it is asking for.',
          made: 'a song your family sings, written down by you',
          share: true } },

      { id: 'k4', name: 'Delhi’s poets, and a child’s prayer', hours: 3,
        objective: 'say who Ghalib and Iqbal were and read the first lines of a poem in Urdu',
        talk: 'Urdu is written from right to left. Does anybody in our family read or write in a script that goes that way?',
        home: 'Find out whether anybody you know can read Urdu. Ask them to read the first two lines of A Child’s Prayer aloud.',
        lessons: [
          { k: 't', n: 'A poet and his mangoes', m: 25, o: 'say who Ghalib was, where he lived, and what he saw in front of him', use: { st: ['fk.ghalib-mangoes'], lk: ['ghalib'], kv: ['ghalib-playground'] } },
          { k: 't', n: 'A child’s prayer', m: 25, o: 'say what the child in Iqbal’s poem asks to be like', use: { kv: ['iqbal-dua'], lk: ['iqbal'] } },
          { k: 'p', n: 'Right to left', m: 20, o: 'find where an Urdu line begins, and say what it hopes for', use: { kv: ['iqbal-dua', 'ghalib-playground', 'tagore-mind', 'kalidasa-megha-message'] } },
          { k: 'c', n: 'The candle and the moth', m: 15, o: 'explain the candle and the moth in Iqbal’s poem', use: {} } ],
        project: { id: 'k4p', name: 'Your own candle', m: 95,
          task: { k: 'write', title: 'Write the word first', clue: 'a story — what Ghalib’s mango story is', target: 'कहानी', roman: 'kahani',
                  say: 'Hindi and Urdu share most of their everyday words and write them in two different scripts. Write this one in Devanagari.' },
          brief: 'Iqbal’s child asks to be like a candle that makes everywhere bright. Write down three things you could ' +
                 'do this week that would make one corner of your home or school a little brighter — then do one.',
          made: 'a list of three bright things, and one of them done' } },

      { id: 'k5', name: 'Poets everyone claims', hours: 3,
        objective: 'say why people of different faiths keep the same poet',
        talk: 'Is there a poet or a singer that people of different faiths in our family both love?',
        home: 'Ask somebody at home whether they know a poem or a song that belongs to everybody, whatever their faith.',
        lessons: [
          { k: 't', n: 'Lalla of Kashmir', m: 25, o: 'say who Lal Ded was and why two communities keep her', use: { st: ['fk.lal-ded'], lk: ['lalded'] } },
          { k: 't', n: 'A song for any home', m: 25, o: 'say why Narsinh Mehta’s song is sung far outside Gujarat', use: { kv: ['narsinh-vaishnav'], lk: ['narsinh'] } },
          { k: 'p', n: 'Who kept it?', m: 20, o: 'say who sings each song or poem today', use: { kv: ['narsinh-vaishnav', 'andal-margazhi', 'iqbal-dua'], st: ['fk.lal-ded'] } },
          { k: 'c', n: 'Everybody’s poet', m: 15, o: 'explain, with an example, how a poet can belong to everybody', use: {} } ],
        project: { id: 'k5p', name: 'A poem for everybody', m: 95,
          task: { k: 'writeOwn', title: 'Write a name in Devanagari',
                  clue: 'The name of a poet or singer your family loves',
                  say: 'The app checks the writing, not the name — it cannot know whom your family loves, and it will not pretend to.' },
          brief: 'Find one poem or song that people of more than one faith in your town or family both know. Copy it ' +
                 'out, say who sings it, and ask two people what it means to them. Write down both answers.',
          made: 'one poem, and two people’s reasons for loving it' } },

      { id: 'k6', name: 'Tagore', hours: 3,
        objective: 'read two of Tagore’s poems, in Bengali and in his own English',
        talk: 'Tagore put his own poems into English. If you wrote a poem, which language would you write it in first?',
        home: 'Ask somebody at home what would make our home a place where the mind is without fear. Write down what they say.',
        lessons: [
          { k: 't', n: 'Where the mind is without fear', m: 25, o: 'say what Tagore hopes his country will wake into', use: { kv: ['tagore-mind'], lk: ['tagore'] } },
          { k: 't', n: 'Who he was', m: 25, o: 'say three things Tagore made', use: { lk: ['tagore'], state: ['WB'] } },
          { k: 'p', n: 'Bengali, and his English', m: 20, o: 'match a line of Bengali to its English', use: { kv: ['tagore-mind', 'iqbal-dua', 'vemana-salt'] } },
          { k: 'c', n: 'Say it in your words', m: 15, o: 'say what Where the mind is without fear asks for, in your own words', use: {} } ],
        project: { id: 'k6p', name: 'Where the mind is without fear — yours', m: 95,
          task: { k: 'write', title: 'Write the word first', clue: 'a word', target: 'शब्द', roman: 'shabd',
                  say: 'Tagore hopes for a place where words come out from the depth of truth. Write the Hindi word for a word.' },
          brief: 'Write your own poem in Tagore’s shape: five lines, each beginning “Where…”, about the school, the home or ' +
                 'the town you would like to wake up in. Read it to somebody at home.',
          made: 'a five-line poem of your own, in Tagore’s shape' } },

      { id: 'k7', name: 'Poems written in English', hours: 3,
        objective: 'say who Sarojini Naidu and Toru Dutt were, and read a poem by each',
        talk: 'Toru Dutt wrote about the tree outside her window. Which tree or place near our home would you write about?',
        home: 'Sit under a tree for ten minutes. Write down five things you see, hear or smell. That is the start of a poem.',
        lessons: [
          { k: 't', n: 'Sons of the sea', m: 25, o: 'say who the fishers in Coromandel Fishers are and what they sing', use: { kv: ['naidu-coromandel'], it: ['sarojini'] } },
          { k: 't', n: 'A tree with a creeper', m: 25, o: 'say what Toru Dutt saw from her window', use: { kv: ['dutt-casuarina'], lk: ['toru'] } },
          { k: 'p', n: 'Hear the rhythm', m: 20, o: 'clap the beat of a poem and say which one it is', use: { kv: ['naidu-palanquin', 'naidu-coromandel', 'dutt-casuarina'] } },
          { k: 'c', n: 'Read it aloud', m: 15, o: 'read one of these poems aloud with its beat', use: {} } ],
        project: { id: 'k7p', name: 'Our tree', m: 95,
          task: { k: 'match', title: 'Who wrote which poem?',
                  say: 'Three poems from this course. Pair each with the poet who wrote it.',
                  pairs: [['Coromandel Fishers', 'Sarojini Naidu'], ['Our Casuarina Tree', 'Toru Dutt'], ['Where the mind is without fear', 'Rabindranath Tagore']],
                  about: ['kv:naidu-coromandel', 'kv:dutt-casuarina', 'it:sarojini'] },
          brief: 'Write a poem about one tree near your home — what lives in it, what happens under it, and who in your ' +
                 'family remembers it. Read it aloud to them.',
          made: 'a poem about a tree you know',
          share: true } },

      { id: 'k8', name: 'The poets still being read', hours: 3,
        objective: 'name four poets of the last hundred years and the languages they wrote in',
        talk: 'Which poet of today do the grown-ups in our family read, or quote? Ask them for one line.',
        home: 'Borrow one book of poems from a library, in any Indian language or in English, and read three poems from it.',
        lessons: [
          { k: 't', n: 'Hindi and Punjabi', m: 25, o: 'say who Mahadevi Varma, Harivansh Rai Bachchan and Amrita Pritam were', use: { lk: ['mahadevi', 'bachchan', 'amrita'] } },
          { k: 't', n: 'Kannada and Malayalam', m: 25, o: 'say who Kuvempu and Kumaran Asan were, and read Asan’s fallen flower', use: { lk: ['kuvempu', 'asan'], kv: ['asan-flower'] } },
          { k: 'p', n: 'Which language?', m: 20, o: 'say which language each poet wrote in', use: { lk: ['mahadevi', 'amrita', 'kuvempu', 'bachchan'], kv: ['asan-flower'] } },
          { k: 'c', n: 'Four poets', m: 15, o: 'name four poets and their languages, from memory', use: {} } ],
        project: { id: 'k8p', name: 'A library poem', m: 95,
          task: { k: 'write', title: 'Write the word first', clue: 'a poem', target: 'कविता', roman: 'kavita',
                  say: 'The word this whole course is about, in Devanagari. In Bengali and Gujarati it is the same word in another script.' },
          brief: 'Copy out one poem you found in a library book, by hand, with the poet’s name and the book it came from. ' +
                 'Learn it by heart and say it at a family gathering.',
          made: 'a poem copied out by hand, and said aloud',
          share: true } }
    ],
    assignments: [
      { id: 'ka1', name: 'One poem a week, read aloud', family: true,
        brief: 'Once a week somebody reads one poem aloud at dinner, in any language. Whoever reads it says what one line means.' }
    ],
    sources: ['Every poem’s original from Wikisource (Telugu, Sanskrit, Tamil, Gujarati, Urdu, Bengali) or Project Gutenberg, cited on its card',
              'English: Rabindranath Tagore’s own (Gitanjali, 1912); Arthur W. Ryder, Kalidasa (1912); C. P. Brown, The Verses of Vemana (1829)',
              'Sarojini Naidu, The Golden Threshold (1905); Toru Dutt, Ancient Ballads and Legends of Hindustan (1885 edition)',
              'Where no English is public domain, the plain words on the card are the app’s own and say so',
              'Writers’ lives from the encyclopedia pages named on each card']
  };

  var SAHITYA = {
    id: 'sahitya-course', name: 'Indian Literature', sub: 'Sahitya · stories, plays and books by India’s great writers',
    hours: 24, ages: [8, 12], badge: 'katha', icon: 'script', colour: '#3E6FB0',
    cover: art('sahitya-cover', 'art/story/pt-four-friends.jpg'),
    coverAlt: alt('sahitya-cover', 'Children reading under a banyan tree among the Panchatantra’s animals',
                  'The four friends of the Panchatantra’s second book, painted for the app’s own telling'),
    premium: false, ready: 65,
    blurb: 'The oldest book ever written for children, a play in seven acts, a little girl who never stops talking ' +
           'and a boy who spends his Eid money on tongs — India’s great books, read in their own languages.',
    why: 'A child who knows the Panchatantra as cartoons has never been told it is a book, with an author and an ' +
         'argument. This course reads the books themselves, from sourced editions, and says who wrote them.',
    note: 'Every passage is copied from a public-domain edition and cited; the plain-words English is labelled as ' +
          'the app’s. Writers still in copyright appear only as who they are.',
    takeHome: 'passage cards in each book’s own script with its English and source, a question to ask at the table ' +
              'for every part, something to do at home, and every project brief with room to write.',
    modules: [
      { id: 's1', name: 'The oldest book written for children', hours: 3,
        objective: 'say what the Panchatantra is, who it says it was written for, and name its five books',
        talk: 'If you had to teach three children who hated lessons everything they needed to know in six months, how would you do it?',
        home: 'Tell somebody at home one Panchatantra story without looking. Then ask them for one they were told as a child.',
        lessons: [
          { k: 't', n: 'Three princes who would not learn', m: 25, o: 'say why the king sent his sons to Vishnusharman', use: { kv: ['panchatantra-princes'], lk: ['vishnusharman'] } },
          { k: 't', n: 'Five books in six months', m: 25, o: 'say how Vishnusharman taught them', use: { kv: ['panchatantra-five'], st: ['pt.lion-rabbit'] } },
          { k: 'p', n: 'Which story is this?', m: 20, o: 'know four Panchatantra stories by their pictures', use: { st: ['pt.talkative-tortoise', 'pt.monkey-crocodile', 'pt.blue-jackal', 'pt.four-friends'] } },
          { k: 'c', n: 'Tell it back', m: 15, o: 'tell the story of how the Panchatantra was made', use: {} } ],
        project: { id: 's1p', name: 'A story with a lesson inside', m: 95,
          task: { k: 'order', title: 'The five books, in order',
                  say: 'Vishnusharman made the princes learn five books. Put them in the order the Panchatantra gives them, in Arthur Ryder’s English.',
                  items: ['Crows and Owls', 'The Winning of Friends', 'Ill-considered Action', 'The Loss of Friends', 'Loss of Gains'],
                  answer: ['The Loss of Friends', 'The Winning of Friends', 'Crows and Owls', 'Loss of Gains', 'Ill-considered Action'],
                  about: ['kv:panchatantra-five', 'st:pt.four-friends'] },
          brief: 'Write a short animal story with a lesson hidden inside it, the way Vishnusharman did — but do not say ' +
                 'the lesson at the end. Tell it to somebody younger and see whether they find it.',
          made: 'an animal story with its lesson hidden' } },

      { id: 's2', name: 'A play in seven acts', hours: 3,
        objective: 'say what happens in the fourth act of Shakuntala and why it is sad',
        talk: 'Have you ever had to say goodbye to a place you loved? What did you say goodbye to first?',
        home: 'Before you next leave somewhere for a long time, say goodbye to one tree or plant there, the way Shakuntala does.',
        lessons: [
          { k: 't', n: 'Goodbye to the trees', m: 25, o: 'say what Shakuntala’s foster-father tells the trees', use: { kv: ['shakuntala-trees'], lk: ['kalidasa'] } },
          { k: 't', n: 'A father says goodbye', m: 25, o: 'say why Kanva cannot speak', use: { kv: ['shakuntala-farewell'], it: ['gupta'] } },
          { k: 'p', n: 'Play, poem or story?', m: 20, o: 'say whether a passage comes from a play, a poem or a story', use: { kv: ['shakuntala-trees', 'kalidasa-megha-ashadha', 'tagore-kabuliwala', 'panchatantra-princes'] } },
          { k: 'c', n: 'Act it', m: 15, o: 'act the goodbye scene with somebody, in your own words', use: {} } ],
        project: { id: 's2p', name: 'Put on the goodbye', m: 95,
          task: { k: 'write', title: 'Write the word first', clue: 'a tree', target: 'पेड़', roman: 'ped',
                  say: 'The trees of the hermitage are the first ones Shakuntala says goodbye to. Write the word in Devanagari.' },
          brief: 'With your family, act the scene where Shakuntala leaves the hermitage: somebody is the father, somebody ' +
                 'the friends, somebody the fawn. Say the lines in your own words. One rehearsal, then perform it.',
          made: 'a scene from a play two thousand years old, acted at home' } },

      { id: 's3', name: 'Kabuliwala', hours: 3,
        objective: 'say who Mini and the man from Kabul are, and read the first lines in Bengali',
        talk: 'Mini thinks the doorkeeper is wrong to call a crow kauwa. How many words for crow does our family know?',
        home: 'Collect the word for crow in every language anybody in your family or class speaks.',
        lessons: [
          { k: 't', n: 'A girl who never stops talking', m: 25, o: 'say who Mini is, and what she tells her father', use: { kv: ['tagore-kabuliwala'], lk: ['tagore'] } },
          { k: 't', n: 'A crow, or a kauwa', m: 25, o: 'say why Mini thinks the doorkeeper is wrong', use: { kv: ['tagore-kabuliwala'], state: ['WB'] } },
          { k: 'p', n: 'Which writer?', m: 20, o: 'say which writer each passage comes from', use: { kv: ['tagore-kabuliwala', 'premchand-idgah', 'shakuntala-farewell'] } },
          { k: 'c', n: 'One word, many languages', m: 15, o: 'explain why there is more than one right word for crow', use: {} } ],
        project: { id: 's3p', name: 'The crow dictionary', m: 95,
          task: { k: 'write', title: 'Write the word first', clue: 'a story', target: 'कहानी', roman: 'kahani',
                  say: 'Kabuliwala is one of the most-loved stories in Bengali. Write the Hindi word for a story.' },
          brief: 'Make a crow dictionary: the word for crow in as many languages as you can find, each in its own script, ' +
                 'with the name of the person who told you. Mini would have argued with every one of them.',
          made: 'a dictionary of one word' } },

      { id: 's4', name: 'Eid in Premchand’s village', hours: 3,
        objective: 'say how Idgah begins and what Hamid buys at the fair',
        talk: 'If you had three coins at a fair, what would you buy — and would you buy anything for somebody else?',
        home: 'Ask somebody at home about a fair or a festival market they went to as a child. What did they buy?',
        lessons: [
          { k: 't', n: 'The morning of Eid', m: 25, o: 'say what the village is doing on Eid morning', use: { kv: ['premchand-idgah'], lk: ['premchand'] } },
          { k: 't', n: 'Eid, as it is kept', m: 25, o: 'say what Eid-ul-Fitr comes at the end of', use: { ut: ['eid-ul-fitr'] } },
          { k: 'p', n: 'Whose morning is it?', m: 20, o: 'tell this passage from others by their words', use: { kv: ['premchand-idgah', 'andal-margazhi', 'tagore-kabuliwala'] } },
          { k: 'c', n: 'What Hamid chose', m: 15, o: 'say what Hamid bought, and why', use: {} } ],
        project: { id: 's4p', name: 'A present for somebody else', m: 95,
          task: { k: 'write', title: 'Write the word first', clue: 'a fair', target: 'मेला', roman: 'mela',
                  say: 'Hamid walks with the other children to the Eid fair. Write the word in Devanagari.' },
          brief: 'Hamid spends his money on something his grandmother needs, not something he wants. Make or find one ' +
                 'small thing somebody in your family needs, and give it to them without being asked.',
          made: 'a present that was not for you' } },

      { id: 's5', name: 'Writers who told the truth about themselves', hours: 3,
        objective: 'say who Gandhi and Premchand were, and what each wrote about',
        talk: 'Would you tell the truth about a mistake you made, in a book everyone could read?',
        home: 'Ask somebody at home about a mistake they made as a child that they are not ashamed to tell now.',
        lessons: [
          { k: 't', n: 'A life written down', m: 25, o: 'say what kind of book Gandhi wrote about his own life, and what happened with the word kettle', use: { it: ['gandhi'], lk: ['gandhi'], kv: ['gandhi-kettle'] } },
          { k: 't', n: 'Stories of ordinary people', m: 25, o: 'say whom Premchand wrote about', use: { lk: ['premchand'], kv: ['premchand-idgah'] } },
          { k: 'p', n: 'Who is this?', m: 20, o: 'know four writers on this course by their pictures and their books', use: { it: ['gandhi', 'sarojini'], lk: ['tagore'], st: ['fk.ghalib-mangoes'] } },
          { k: 'c', n: 'Their own words', m: 15, o: 'say what a memoir is and name one', use: {} } ],
        project: { id: 's5p', name: 'One true page', m: 95,
          task: { k: 'writeOwn', title: 'Write your own name in Devanagari', clue: 'Your name, as you would sign a book',
                  say: 'The app checks the writing — every sign on a letter — not the name: it cannot know how your name is spelled.' },
          brief: 'Write one true page about your own life: a day you remember, a mistake you made, or something you ' +
                 'learned the hard way. Sign it like the writer you are.',
          made: 'one page of your own autobiography' } },

      { id: 's6', name: 'Stories from every corner', hours: 3,
        objective: 'name writers of four more Indian languages and what they wrote',
        talk: 'Which language did your grandparents read stories in when they were children?',
        home: 'Ask a grandparent or an older relative for the name of a book they read as a child.',
        lessons: [
          { k: 't', n: 'Odia and Assamese', m: 25, o: 'say who Fakir Mohan Senapati and Lakshminath Bezbaroa were', use: { lk: ['fakirmohan', 'bezbaroa'] } },
          { k: 't', n: 'Marathi and Tamil', m: 25, o: 'say who Sane Guruji and Kalki were', use: { lk: ['saneguruji', 'kalki'] } },
          { k: 'p', n: 'Which language did they write in?', m: 20, o: 'match each writer to the language they wrote in', use: { lk: ['fakirmohan', 'bezbaroa', 'saneguruji', 'kalki'] } },
          { k: 'c', n: 'Four more languages', m: 15, o: 'name four writers and their languages from memory', use: {} } ],
        project: { id: 's6p', name: 'The family bookshelf', m: 95,
          task: { k: 'match', title: 'Which language did they write in?',
                  say: 'Four writers from this part. Pair each with the language of their books.',
                  pairs: [['Fakir Mohan Senapati', 'Odia'], ['Lakshminath Bezbaroa', 'Assamese'], ['Sane Guruji', 'Marathi'], ['Kalki Krishnamurthy', 'Tamil']],
                  about: ['lk:fakirmohan', 'lk:bezbaroa', 'lk:saneguruji', 'lk:kalki'] },
          brief: 'Make a list of every book anybody in your family remembers reading as a child — the title, the ' +
                 'language and who read it. Find one of them, in a library or a family cupboard.',
          made: 'a list of the books your family grew up on' } },

      { id: 's7', name: 'Writers still being read', hours: 3,
        objective: 'name four writers of the last hundred years and a book by each',
        talk: 'Which book did a grown-up in our family love most when they were your age?',
        home: 'Borrow one book by a writer from this part from a library, and read the first chapter.',
        lessons: [
          { k: 't', n: 'Malgudi and the mountains', m: 25, o: 'say who R. K. Narayan and Ruskin Bond are', use: { lk: ['narayan', 'bond'] } },
          { k: 't', n: 'Malayalam and Hindi', m: 25, o: 'say who Vaikom Muhammad Basheer and Mahadevi Varma were', use: { lk: ['basheer', 'mahadevi'] } },
          { k: 'p', n: 'Who wrote in which language?', m: 20, o: 'say which language each writer wrote in', use: { lk: ['narayan', 'bond', 'basheer', 'mahadevi'] } },
          { k: 'c', n: 'A book by each', m: 15, o: 'name a writer and one of their books, from memory', use: {} } ],
        project: { id: 's7p', name: 'Read the first chapter', m: 95,
          task: { k: 'write', title: 'Write the word first', clue: 'a book', target: 'किताब', roman: 'kitaab',
                  say: 'The thing this part sends you to the library for. Write it in Devanagari.' },
          brief: 'Read the first chapter of a book by one of these writers. Then write three sentences: what happened, ' +
                 'who you liked, and whether you will read the rest.',
          made: 'a first chapter read, and three sentences about it' } },

      { id: 's8', name: 'Your own book', hours: 3,
        objective: 'plan a short book of your own with a beginning, a middle and an end',
        talk: 'If you wrote a book about our family, what would its first sentence be?',
        home: 'Ask everybody at home for one sentence about the family. Put them together and read them aloud.',
        lessons: [
          { k: 't', n: 'How a story starts', m: 25, o: 'say how Premchand and Tagore begin their stories', use: { kv: ['premchand-idgah', 'tagore-kabuliwala'] } },
          { k: 't', n: 'How a teacher tells one', m: 25, o: 'say why Vishnusharman told stories instead of giving lessons', use: { kv: ['panchatantra-princes', 'panchatantra-five'] } },
          { k: 'p', n: 'First lines', m: 20, o: 'know a work by its first lines', use: { kv: ['tagore-kabuliwala', 'premchand-idgah', 'panchatantra-princes', 'shakuntala-trees'] } },
          { k: 'c', n: 'Plan it', m: 15, o: 'say the beginning, the middle and the end of your own book', use: {} } ],
        project: { id: 's8p', name: 'A book of eight pages', m: 95,
          task: { k: 'order', title: 'How a book is made',
                  say: 'Every writer on this course did these. Put them in the order you would do them.',
                  items: ['Write the first line', 'Read it aloud to somebody', 'Decide what happens', 'Write the end', 'Choose who it is about'],
                  answer: ['Choose who it is about', 'Decide what happens', 'Write the first line', 'Write the end', 'Read it aloud to somebody'] },
          brief: 'Fold four sheets of paper into an eight-page book. Write a story in it — in any language — with a ' +
                 'picture on every page and your name on the cover. Give it to somebody to keep.',
          made: 'a book of your own, with your name on it',
          share: true } }
    ],
    assignments: [
      { id: 'sa1', name: 'One chapter a week, aloud', family: true,
        brief: 'Once a week, read one chapter of any book aloud together — taking turns, a page each.' }
    ],
    sources: ['Every passage’s original from Wikisource (Sanskrit, Bengali, Hindi, Gujarati), cited on its card',
              'English: Arthur W. Ryder, The Panchatantra (1925) and Kalidasa: Shakuntala and Other Works (1912)',
              'Where no English is public domain, the plain words on the card are the app’s own and say so',
              'Writers’ lives from the encyclopedia pages named on each card']
  };

  /* after the eleven, in this order; never twice */
  [KAVITA, SAHITYA].forEach(function (C) {
    if (!P.courses.some(function (c) { return c.id === C.id; })) P.courses.push(C);
  });
})();
