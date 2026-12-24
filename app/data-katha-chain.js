/* Bizzing India — Katha Chain: which tales may be cut into panels (games spec §5.3, §7).

   PROPOSALS, AWAITING THE NAMED REVIEWER. Nothing here is signed. Until `signedBy` is filled
   in by the reviewer (docs/05 §6), Katha Chain registers with review: true and opens only in
   tester mode (?tester=1). The reviewer may strike any line; a struck line is simply not dealt.

   HOW THE LIST WAS CHOSEN — by explicit rule, never inferred per story at run time:
     1. collection is one of the folk, animal and wit collections:
          panchatantra · panch-more   (Panchatantra, and a few Hitopadesha tales)
          jataka · jataka-more        (Jataka tales: the animals' stories)
          chatur                      (Tenali Raman, Gopal Bhar, Gonu Jha, Vikram and the Vetala)
          birbal                      (Akbar and Birbal)
     2. badge is 🪔 katha — never 📜 itihaas (history is never shuffled into fiction), never 🧭 aaj
     3. not needs_review
     4. no sacred figure in the cast (any avatar on a 'sacred' shelf of IND_AVATAR_PACKS)
     5. struck by hand where the turn of the tale is a sacred or devotional episode (below)

   STRUCK, with the reason, for the reviewer to confirm:
     wt.tenali-vikatakavi — the goddess is a central figure (rule 4)
     jt.hare-moon         — the turn is the hare's self-offering to a divine visitor (rule 5)

   Regional folk tales (desh, desh-more and the regional shelves) are not proposed yet: many of
   them centre a deity or a sacred place, and that call is a per-story reading for the reviewer,
   not a rule. Sacred narratives stay in the reader and the epic serial (spec §5.3). */
window.IND_KATHA_CHAIN = {
  signedBy: null,          /* the named reviewer, and the date, when signed */
  rule: 'collection in panchatantra|panch-more|jataka|jataka-more|chatur|birbal · badge katha · no sacred cast',
  katha_chain: {
    /* Panchatantra */
    'pt.lion-rabbit': true,
    'pt.monkey-crocodile': true,
    'pt.talkative-tortoise': true,
    'pt.blue-jackal': true,
    /* More Panchatantra (and the Hitopadesha) */
    'pt.mongoose-baby': true,
    'pt.four-friends': true,
    'pt.mice-iron': true,
    'pt.crane-crab': true,
    'pt.elephants-rabbits': true,
    'pt.two-headed-bird': true,
    'pt.lion-makers': true,
    'pt.drum-jackal': true,
    'pt.monkey-wedge': true,
    'pt.singing-donkey': true,
    /* Jataka */
    'jt.quails-net': true,
    'jt.banyan-deer': true,
    /* More Jataka */
    'jt.golden-goose': true,
    'jt.woodpecker-lion': true,
    'jt.elephant-dog': true,
    'jt.nandivisala': true,
    'jt.monkey-gardener': true,
    'jt.crocodile-rock': true,
    'jt.parrot-figtree': true,
    'jt.partridge-elders': true,
    'jt.quail-fire': true,
    'jt.guttila-veena': true,
    'jt.three-birds-king': true,
    'jt.trees-together': true,
    /* The Clever Ones */
    'wt.gopal-smell': true,
    'wt.tenali-thieves': true,
    'wt.tenali-dolls': true,
    'wt.gonu-brinjal': true,
    'wt.kashmir-carry': true,
    'wt.vetala-tree': true,
    'wt.tenali-book': true,
    /* Akbar and Birbal */
    'ab.shorter-line': true,
    'ab.khichdi': true,
    'ab.crows': true
  },
  /* THE STORYBOARD: five pictures for each tale, in the order the tale tells them. One picture is
       [the scene it comes from, its caption, what is drawn]
     The caption is the tale's own words, cut out of that scene and never rewritten (check-katha holds
     every one to its scene). What is drawn is a ground and who stands on it, in the small language
     games-katha.js reads: "who x foot height", then f turned round, p= pose, m= mood. A tale that ends
     hard is drawn no further than its own words go: the bird with two heads stops at the fruit, the
     tortoise at his shout, the golden deer standing quietly. The reviewer reads these too. */
  boards: {
    'jt.golden-goose': [
      [0, 'left behind a wife and three daughters', 'room|mother 38 108 86 p=hold m=sad|daughter 78 110 74 m=sad|girl 110 112 66 m=sad|girl2 138 114 66 m=sad'],
      [2, 'he shook one feather loose onto the step', 'village|step 104 114 26|gold 50 108 88|feather 108 96 38 v=gold'],
      [3, 'The roof got mended', 'grass|house 106 106 94 v=new|girl 28 112 66 p=up m=laugh|girl2 58 116 66 p=up m=laugh'],
      [6, 'turned into an ordinary white feather', 'room|mother 54 112 96 p=open m=wow|feather 108 60 34|feather 134 88 30 r=40|feather 102 102 28 r=-30|feather 134 112 26 r=80'],
      [7, 'went away down the road', 'road/e|house 28 84 48 v=new|bald 98 110 78']
    ],
    'jt.woodpecker-lion': [
      [0, 'something sharp went in sideways and stuck', 'grass|tree 128 96 96|lion 66 114 92|boom 112 104 28'],
      [1, 'That is a bone', 'forest|lion 42 116 78|stick 134 82 9|wood 126 80 58 f|say 88 50 48 v=1 f|bone 86 33 14'],
      [3, 'took hold of the bone, braced her feet', 'forest|lion 48 118 104|wood 124 96 66 f|bone 82 80 18'],
      [4, 'walked off into the long grass', 'grass|lion 104 100 64|reeds 24 118 62|reeds 74 120 58|reeds 138 118 66|reeds 50 112 44'],
      [7, 'started tapping for grubs', 'wood|tree 120 122 136|stick 74 94 11|wood 74 92 76']
    ],
    'jt.elephant-dog': [
      [1, 'pushed a little more rice over the edge', 'stable|royal 54 110 100|pot 104 110 30|dog 134 114 48 f'],
      [2, 'The dog came every day', 'stable|royal 62 112 104|dog 122 74 56 r=-16|heart 112 30 22'],
      [3, 'carried him off to his village', 'road|hut 134 84 56|farmer 54 112 92 p=point|dog 104 92 46'],
      [4, 'The elephant did not eat that night', 'stable/n|royal 44 112 92|think 112 64 60|dog 114 46 26|pot 126 114 32'],
      [7, 'The dog came back up the road', 'road|royal 44 106 88|dog 120 112 60 f|heart 90 44 22']
    ],
    'jt.nandivisala': [
      [0, 'A man raised a calf from a baby', 'village|man 48 112 92 p=open|ox 112 112 62|heart 82 40 20'],
      [3, 'They lined the carts up on the road', 'road|crowd 80 88 32|carts 106 114 46|ox 28 116 58'],
      [5, 'The ox did not move a hair', 'road|crowd 80 84 32|ox 56 114 94|man 126 114 82 p=up m=cross'],
      [6, 'put his head over the fence', 'grass/e|ox 48 102 84|fence 50 116 38|man 124 114 86 m=sad'],
      [8, 'the whole road began to move', 'road|carts 46 112 46|ox 128 114 76|cloud 24 118 12|cloud 82 118 12|man 98 78 40 p=up m=laugh']
    ],
    'jt.monkey-gardener': [
      [0, 'full of young saplings, planted in rows', 'garden|sap 16 92 34|sap 42 92 34|sap 68 92 34|sap 94 92 34|sap 16 114 38|sap 48 114 38|sap 80 114 38|gardener 130 112 88 p=point'],
      [1, 'Water the saplings this evening', 'garden|mango 134 104 104|gardener 42 114 94 p=point|bucket 82 116 34|monkey 122 114 72'],
      [4, 'according to the size of its roots', 'garden|monkey 42 114 92|think 112 72 68|root 114 58 44'],
      [6, 'Every single tree came up', 'garden|root 18 88 50 r=-20|monkey 50 114 70|root 86 88 54 r=20|monkey 122 114 70|root 150 90 48 r=-14'],
      [7, 'a garden of wilted sticks', 'garden|wilt 14 92 32|wilt 42 92 32|wilt 70 92 32|wilt 20 116 36|wilt 56 116 36|gardener 122 114 96 p=hold m=sad']
    ],
    'jt.crocodile-rock': [
      [0, 'bank, rock in the middle, island', 'river|island 136 92 46|fig 138 80 56|rock 92 104 30|monkey 26 108 70'],
      [2, 'settled himself on top of the rock', 'water/e|rock 84 116 56|lying 88 74 28'],
      [4, 'HEY, ROCK!', 'river/e|monkey 34 112 86|rock 122 108 40|lying 122 80 26 f|say 88 46 46 v=1|bang 88 32 24'],
      [5, 'in his best rock voice', 'water/e|rock 62 118 50|lying 62 82 30 v=open|say 124 44 40'],
      [7, 'slid off into the water', 'water/e|rock 34 96 46|lying 100 100 30 r=16|splash 72 116 32|splash 134 118 32']
    ],
    'jt.parrot-figtree': [
      [0, 'a thousand birds lived in it', 'river|fig 82 114 138|parrot 50 62 34|crow 108 56 32|quail 80 92 26|part 116 84 24 f|quail 22 42 26 w|parrot 82 38 28|crow 134 112 34|part 34 108 26'],
      [1, 'grey wood and holes', 'grass|bare 84 114 128|parrot 44 44 40'],
      [2, 'A goose with wings the colour of morning', 'dry|bare 34 110 108|parrot 22 40 32|dawn 104 110 100'],
      [7, 'a green haze came out', 'grass/e|bare 84 114 128|haze 84 114 128|parrot 46 46 40|dawn 134 114 52 f'],
      [8, 'The figs came back that season', 'forest|fig 116 114 128|parrot 44 110 84|plums 84 116 16|plums 16 116 14']
    ],
    'jt.partridge-elders': [
      [1, 'taking the good shade', 'grass|tree 92 104 130|eleph 90 114 80|monkey 24 114 46'],
      [4, 'scratch my stomach on it', 'field|eleph 80 98 90|sap 80 114 46'],
      [5, 'ate the topmost shoot off it', 'grass|sap 108 114 66|monkey 58 114 96'],
      [7, 'I dropped that seed right here', 'dry|part 54 66 72 w|seed 112 108 34'],
      [8, 'like that in a stack', 'forest|eleph 80 117 74|monkey 80 50 38|part 80 16 16']
    ],
    'jt.quail-fire': [
      [0, 'on the forest floor sat a quail chick', 'forest|reeds 20 104 54|nest 80 112 46|quail 80 98 66|reeds 140 108 60'],
      [1, 'the forest caught', 'ridge|blaze 80 66 50|pig 40 114 54|deer 110 114 76'],
      [3, 'he watched them go', 'forest/e|quail 104 62 48 w|quail 142 38 36 w|nest 38 114 38|quail 38 102 52'],
      [5, 'Fire — go somewhere else.', 'ridge|blaze 132 106 96|nest 40 114 40|quail 40 102 58|say 76 44 40'],
      [7, 'in a green circle in a black forest', 'black|ring 80 114 54|nest 80 106 34|quail 80 96 52']
    ],
    'jt.guttila-veena': [
      [1, 'One of them, Musila, was frighteningly good', 'room|pupil 58 112 94 p=hold|veena 60 106 46|notes 114 62 44|notes 138 92 34'],
      [2, 'Let the city decide', 'town|pupil 44 112 92 p=point m=cross|tansen 116 114 94'],
      [4, 'Musila played first', 'hall|pupil 80 82 74 p=hold|veena 82 78 32|crowd 80 112 44'],
      [6, 'broke one string off his veena', 'hall|tansen 34 112 76|veena 98 106 74 v=4'],
      [8, 'touched his teacher\'s feet', 'hall|tansen 108 114 100|pupil 38 116 78 p=hold r=34']
    ],
    'jt.three-birds-king': [
      [0, 'found three eggs in three different places', 'forest|king 42 114 96 p=open m=wow|eggs 110 112 46'],
      [3, 'The eldest, an owl', 'hall/n|king 32 114 70|stick 108 108 10|owl 98 106 98'],
      [4, 'The second, a parrot', 'hall/n|king 128 114 70|stick 56 90 8|parrot 56 116 104'],
      [6, 'the people who never get past the gate', 'town|gate 44 108 104|poor 92 114 70 m=sad|mother 122 114 66 m=sad|boy 146 116 50 m=sad'],
      [7, 'written on gold plate', 'hall|tablet 34 72 56|tablet 80 72 56|tablet 126 72 56|courtier 48 116 50|king 104 116 58 p=point']
    ],
    'jt.trees-together': [
      [1, 'Stand in the wood with the others', 'wood|tree 24 108 86|tree 66 104 86|tree 108 104 86|tree 146 108 86|tree 44 120 78|tree 88 120 78|tree 130 120 78'],
      [3, 'a whole field going spare', 'field|sun 34 48 34|bloom 100 114 104'],
      [5, 'the sky went the colour of a bruise', 'field/s|cloud 34 48 48 v=storm|cloud 112 40 56 v=storm|wind 60 90 44|bloom 126 114 62'],
      [6, 'with their roots in the air', 'field/s|uproot 34 96 88 r=80|uproot 74 116 78 r=84'],
      [7, 'the whole wood took it together', 'wood/s|tree 20 110 92 r=9|tree 62 108 92 r=9|tree 106 110 92 r=9|tree 146 110 92 r=9|wind 60 66 52|tree 40 122 80 r=9|tree 86 122 80 r=9']
    ],
    'pt.mongoose-baby': [
      [0, 'The mongoose slept curled against the cradle', 'room/n|cradle 100 104 66|mongoose 52 116 58 m=sleep|zzz 34 52 30'],
      [2, 'the baby was asleep', 'door|mother 40 104 82|cradle 116 114 72'],
      [3, 'The mongoose met him at the doorway', 'door|man 42 108 92 p=open m=wow|mongoose 118 114 66 f'],
      [6, 'on the floor, was a snake', 'room|cradle 54 104 72 v=up|snake 108 116 32'],
      [7, 'put his front feet on the man\'s knee', 'room|man 104 112 92 p=sit m=sad|mongoose 48 114 60 r=-16']
    ],
    'pt.four-friends': [
      [1, 'a deer came crashing through the reeds', 'river|reeds 30 106 70|reeds 124 106 74|deer 78 110 90|reeds 54 120 62|reeds 106 122 58'],
      [3, 'He is in a net', 'grass/e|deer 72 112 66|net 72 114 64|crow 136 54 44'],
      [5, 'held two feathers in his fists', 'sky|raven 80 98 92 w|mouse 64 60 46'],
      [7, 'The mouse chewed.', 'grass/e|deer 118 112 66|net 118 114 62|mouse 46 114 88|cut 82 108 18'],
      [9, 'He limped out in front of the hunter', 'grass/e|tortoise 24 114 44|deer 72 112 80|hunter 130 114 88 p=point']
    ],
    'pt.mice-iron': [
      [1, 'Keep this for me', 'town|trader 32 114 88 p=open|merchant 130 114 88|beam 81 118 40'],
      [2, 'The mice ate it.', 'store|merchant 48 114 96 p=open m=sad|think 118 66 62|mouse 121 50 36'],
      [4, 'he took the boy to the river', 'river|trader 34 112 90 p=point|boy 74 116 68'],
      [5, 'hawks carry boys', 'over|hawk 76 66 60 w|boy 82 112 62 p=up m=wow'],
      [7, 'The beam came out', 'store|beam 82 90 72|sack 30 114 52|sack 134 114 52|sack 66 118 46|sack 98 118 44']
    ],
    'pt.crane-crab': [
      [1, 'standing very still with his head down', 'pond|crane 84 112 96 r=16|fish 38 108 16 f'],
      [4, 'Two fish a trip', 'sky|egret 56 94 72 w|fish 118 42 18|fish 122 58 18'],
      [6, 'Let me ride on your neck', 'pond|crane 48 108 94|crab 118 112 54'],
      [7, 'a great many fish bones', 'dry|egret 78 58 50 w|crab 70 38 20|fishbones 34 96 28|fishbones 86 110 32|fishbones 134 94 28|fishbones 40 118 26|fishbones 128 118 26'],
      [8, 'set the crab down in the shallows', 'pond|crane 34 82 62|splash 98 116 26|crab 100 108 58']
    ],
    'pt.elephants-rabbits': [
      [1, 'burrows collapsed under them', 'dry|eleph 124 88 58|eleph 58 104 92|squash 26 116 16|squash 98 118 18|squash 142 110 14'],
      [3, 'He climbed up onto a high rock', 'grass|tall 82 118 74|rabbit 82 54 50'],
      [6, 'the full moon lay on it', 'water/n|moon 112 38 32|moonlake 100 82 26|eleph 38 116 74'],
      [7, 'the moon shattered', 'water/n|shatter 100 84 34|eleph 42 114 94|rabbit 130 116 54'],
      [8, 'drank from the river instead', 'river|eleph 38 106 84|eleph 82 118 74']
    ],
    'pt.two-headed-bird': [
      [1, 'a red one, the sweet kind', 'river|twins 58 114 82|red 122 112 40'],
      [2, 'Give me a piece', 'forest|twins 84 116 84|red 130 52 22|say 32 42 34 f'],
      [3, 'the left head went quiet', 'river/e|twins 84 116 84 l|cloud 34 40 20 v=storm'],
      [4, 'a fruit of a different sort', 'dry|twins 104 114 82|grey 32 114 38'],
      [6, 'It ate the grey fruit.', 'dry/s|twins 88 116 84|grey 44 54 22']
    ],
    'pt.lion-makers': [
      [2, 'a heap of old bones', 'forest|one 22 100 70|two 56 94 70|three 104 94 70|four 138 100 70|bones 80 119 24'],
      [3, 'a complete skeleton standing in the clearing', 'forest|one 36 114 86 p=up|skel 106 114 86'],
      [4, 'now there was a lion', 'forest|two 34 112 86 p=up|lion 146 92 96 r=-90'],
      [6, 'up the nearest tree like a squirrel', 'forest|tree 80 122 146|four 80 66 64 p=up'],
      [7, 'over the hill and out of sight', 'grass|one 100 78 36 p=up m=wow|two 122 76 34 p=up m=wow|three 142 80 34 p=up m=wow|lion 48 116 100']
    ],
    'pt.drum-jackal': [
      [0, 'out of the trees into an open field', 'grass|tree 14 104 100|tree 44 96 88|jackal 102 114 84'],
      [1, 'a noise that stopped his heart', 'grass|bush 122 112 60|boom 122 70 56|jackal 42 114 80'],
      [3, 'He got about thirty paces', 'grass|bush 20 92 32|wind 78 56 44|jackal 110 114 82'],
      [5, 'In the bushes lay a war drum', 'forest|bush 146 96 50|bush 60 94 50|drum 104 112 84|jackal 32 114 64'],
      [6, 'a whole sack of the army\'s food', 'field|drum 146 92 40|sack 112 114 74|jackal 46 114 94']
    ],
    'pt.monkey-wedge': [
      [1, 'watching from the wall for days', 'yard|monkey 34 52 48|monkey 80 50 48|monkey 126 52 48|carpenter 52 116 62|saw 92 114 24|carpenter 130 116 62'],
      [2, 'a wooden wedge hammered into the split', 'yard|log 80 108 44 v=wedge|tools 126 118 22'],
      [3, 'sat himself down astride the log', 'yard|log 80 116 40 v=wedge|monkey 72 98 74'],
      [5, 'the wedge came out', 'yard|log 80 116 40 v=shut|boom 112 86 44|monkey 58 88 70 r=-14|wedge 114 50 30 r=24'],
      [6, 'the monkey went up the wall', 'yard|monkey 114 58 60 r=12|carpenter 32 114 88 p=up m=wow|carpenter 74 116 80 p=point m=laugh']
    ],
    'pt.singing-donkey': [
      [1, 'I know a cucumber field', 'grass/n|jackal 36 114 80|donkey 106 114 84|cuke 82 74 18'],
      [3, 'I would like to sing', 'field/n|moon 34 46 36|cuke 28 116 28|donkey 92 106 92|cuke 124 118 28'],
      [6, 'lay down comfortably on the far side', 'grass/n|fence 44 104 56|jackal 146 98 78 r=-82'],
      [7, 'put his head back, and let go', 'grass/n|lit 134 92 52|donkey 46 114 84 s|notes 106 56 36|notes 132 40 30'],
      [8, 'walked home very slowly that night', 'road/n|moon 28 34 24|hut 138 82 44|donkey 72 112 82 d']
    ],
    'wt.gopal-smell': [
      [0, 'eat his dry roti', 'town|shop 108 104 92|step 38 118 22|poor 38 108 82 p=sit'],
      [1, 'You owe me eight rupees', 'town|seller 44 114 98 p=point m=cross|ledger 86 86 28|poor 128 114 86 m=sad'],
      [2, 'marched off to the court', 'road|palace 118 86 74|seller 34 114 72 p=point m=cross|poor 78 114 72 m=sad'],
      [4, 'held it up beside the shopkeeper\'s ear', 'court|gopal 40 114 96 p=point|seller 122 114 94 m=wow|coins 82 74 40'],
      [6, 'The Raja laughed so hard', 'court|gopal 26 116 60|seller 134 116 60 m=sad|raja 80 112 98 p=up m=laugh']
    ],
    'wt.tenali-thieves': [
      [0, 'four men, whispering', 'garden/n|thief 26 106 76|thief 62 102 76|thief 98 102 76|thief 134 106 76|bush 40 120 36|bush 118 120 36'],
      [2, 'into the well with it', 'garden/n|well 122 112 76|tenali 44 114 96 p=point m=wow'],
      [3, 'carried box after box out to the well', 'grass/n|well 136 104 60|tenali 36 114 84 p=hold|wife 84 114 84 p=hold|box 36 100 26|box 84 100 26'],
      [5, 'They emptied that well all night', 'garden/n|well 80 104 80|thief 28 114 80 p=point|bucket 52 96 26|thief 132 114 80 p=up|bucket 122 54 26|splash 100 116 22'],
      [6, 'never been so beautifully watered', 'garden|sun 134 40 30|tenali 36 114 88 p=up m=laugh|thief 84 98 52 m=sad|thief 116 98 52 m=sad|sap 74 116 30|brinjal 98 116 24|sap 122 116 30|brinjal 146 116 24']
    ],
    'wt.tenali-dolls': [
      [1, 'He unwrapped three dolls.', 'court|scholar 32 114 90 p=open|bench 108 116 30|dolls 108 94 50'],
      [2, 'The ministers weighed them', 'hall|beam 80 108 74|courtier 22 114 72|courtier 138 114 72'],
      [4, 'It came straight out of the other ear', 'court|dollear 84 112 98'],
      [5, 'It came out of the mouth', 'town|crowd 80 110 40|dollmouth 80 92 80'],
      [6, 'The thread went in, and stopped, and stayed', 'hall/n|dollstay 74 112 98|pile 126 114 30']
    ],
    'wt.gonu-brinjal': [
      [1, 'The KING of vegetables!', 'court|raja 44 114 96 p=up m=laugh|plate 114 110 22|brinjal 112 102 62'],
      [2, 'The brinjal wears a crown on its head', 'court|gonu 34 114 84 p=point|brinjal 106 114 82|crown 116 46 30'],
      [3, 'Never let it in the kitchen again', 'room|raja 42 114 96 p=point m=cross|brinjal 120 104 50 v=bad r=70'],
      [5, 'A minister pointed straight at him', 'hall|scholar 44 114 94 p=point m=cross|gonu 122 114 84 m=wow'],
      [6, 'I am not the brinjal\'s servant', 'court|raja 116 112 90 p=up m=laugh|gonu 42 114 92 p=open m=laugh']
    ],
    'jt.quails-net': [
      [0, 'throw his net over the lot of them', 'field|hunter 128 114 92 p=up|quail 24 114 34|quail 56 116 34|quail 84 114 34 f|net 56 78 44 r=-12'],
      [2, 'A hundred quails carried it over the hedge', 'sky|netup 80 82 48|quail 24 70 38 w|quail 52 62 38 w|quail 80 58 38 w|quail 108 62 38 w|quail 136 70 38 w|bush 50 122 30|bush 100 122 30'],
      [3, 'untangling his own net', 'grass|thorn 110 112 66|net 110 104 50|hunter 38 114 94 p=open m=sad'],
      [4, 'You always flap too hard.', 'field|quail 38 112 86|quail 122 112 86 f|boom 80 54 40'],
      [5, 'the net did not move', 'field|quail 32 110 40|quail 60 106 40 f|quail 88 110 40|quail 116 106 40 f|net 76 116 74']
    ],
    'wt.kashmir-carry': [
      [1, 'will you carry me?', 'road|farmer 46 114 86 p=point|trader 112 114 98|ask 80 42 32'],
      [3, 'a field of ripe wheat', 'field|wheat 22 96 54|wheat 62 92 54|wheat 102 92 54|wheat 142 96 54|farmer 48 118 64 p=point|trader 100 118 70'],
      [4, 'At the crossroads the farmer stopped', 'road|sign 80 104 84|farmer 32 114 82|trader 130 114 90 m=wow'],
      [5, 'At home the farmer told his daughter', 'room|farmer 44 112 90 p=open|daughter 112 114 90 m=laugh'],
      [7, 'was standing in the doorway by then', 'door|trader 40 104 86 m=wow|daughter 110 114 84 p=open']
    ],
    'wt.vetala-tree': [
      [1, 'hung upside down in the branches', 'wood/n|bare 100 124 150|vetala 62 104 80'],
      [2, 'You may not speak.', 'grass/n|bare 132 112 116|vetala 104 88 62|king 42 114 88 p=up m=wow'],
      [3, 'the vetala talked all the way', 'wood/n|vetala 28 94 64|king 62 114 92|say 124 42 38'],
      [5, 'Twenty-four times Vikram walked back to the tree', 'grass/n|bare 124 106 112|vetala 118 62 36|king 34 114 62'],
      [7, 'as the trees thinned out', 'grass/e|sun 130 64 40|tree 14 90 52|tree 40 84 40|vetala 60 98 62|king 88 114 90']
    ],
    'jt.banyan-deer': [
      [0, 'The herds ran until they dropped', 'grass|horse 132 90 54|deer 26 110 64|deer 66 116 70|deer 104 114 64'],
      [2, 'one deer would draw the short lot', 'forest|deer 30 112 74|deer 130 112 74|lots 80 114 40'],
      [4, 'asked him to send somebody in her place', 'wood|deer 46 114 100 h=gold|deer 124 116 68'],
      [5, 'found the golden deer standing quietly', 'yard|king 34 114 88 m=wow|deer 108 112 90 h=gold'],
      [7, 'Your life is yours.', 'grass|king 40 114 92 p=open m=laugh|deer 106 114 86 h=gold|parrot 144 56 40|quail 78 38 28 w']
    ],
    'wt.tenali-book': [
      [0, 'trailing servants and certificates', 'hall|courtier 94 110 66|courtier 120 114 66|books 146 114 48|scholar 42 114 98 p=up'],
      [3, 'a bundle of dried sesame stalks', 'room/n|tenali 40 114 92 p=open|stalks 108 112 56'],
      [4, 'bearing the silk bundle', 'court|tenali 80 98 88 p=hold|bundle 80 112 52'],
      [6, 'his horse was gone', 'road/e|scholar 92 78 58|horse 92 114 78'],
      [7, 'Tenali untied the silk', 'hall|raja 124 104 84 p=up m=laugh|tenali 34 112 88 p=open m=laugh|bundle 80 118 24|stalks 82 108 34']
    ],
    'pt.lion-rabbit': [
      [1, 'the animals, trembling together', 'forest|lion 132 108 84|deer 26 110 66|monkey 56 114 60|rabbit 84 116 48'],
      [4, 'walking as slowly as he possibly could', 'road|sun 130 46 36|rabbit 66 114 86'],
      [5, 'YOU ARE LATE!', 'forest|lion 52 116 108|rabbit 128 116 50|bang 112 52 38'],
      [8, 'an old stone well, deep and still', 'grass|rabbit 26 114 56|lion 134 110 76|well 80 114 86'],
      [9, 'The well roared back, louder', 'grass/e|boom 104 70 60|lion 44 112 98|well 110 116 80']
    ],
    'pt.monkey-crocodile': [
      [1, 'dropped him a handful of jamuns', 'river|jamun 38 110 122|monkey 38 58 52|plums 80 66 20|croc 116 116 72'],
      [5, 'climbed onto his back', 'river|jamun 16 82 60|lying 90 110 34|monkey 82 86 62'],
      [6, 'in the deepest water, the crocodile stopped', 'water/s|lying 72 112 38|monkey 62 84 68|bang 128 50 34'],
      [8, 'swam him all the way back', 'river/e|jamun 22 90 76|lying 100 110 34 f|monkey 108 86 60 f'],
      [9, 'From the top branch he called down', 'river/e|jamun 60 124 152|monkey 58 56 62|lying 132 112 32 f|say 114 40 34']
    ],
    'pt.talkative-tortoise': [
      [1, 'The lake shrank to mud', 'dry|goose 26 100 76|goose 134 100 76 f|tortoise 80 116 70'],
      [2, 'I will bite the middle', 'dry|tortoise 48 116 92|think 114 66 62|stick 120 24 6|tortoise 120 44 22'],
      [4, 'Up they went.', 'sky|goose 20 70 62 w|goose 140 70 62 w f|stick 80 25 7|tortoise 80 74 52'],
      [5, 'The birds are so clever!', 'over|goose 46 50 34 w|goose 114 50 34 w f|stick 80 26 5|tortoise 80 54 30|crowd 80 110 52'],
      [6, 'IT WAS MY IDEA!', 'sky|boom 80 104 108|tortoise 80 106 92']
    ],
    'pt.blue-jackal': [
      [0, 'straight into a dyer\'s enormous vat', 'town/n|jackal 80 78 70 r=-18|vat 80 118 76|splash 32 76 26|splash 128 72 26'],
      [1, 'a deep and glorious indigo blue', 'town|vat 134 110 48|jackal 62 114 100 h=blue'],
      [2, 'KNEEL', 'forest|rock 82 114 44|jackal 82 82 74 h=blue|lion 28 116 60|tiger 136 116 50 f'],
      [4, 'a pack of jackals began to howl', 'ridge/n|moon 112 48 44|jackal 30 112 54 h=dark|jackal 66 116 60 h=dark|jackal 104 114 52 h=dark'],
      [5, 'ran for his life, blue as ever', 'wood/n|lion 32 112 72|tiger 74 92 38|jackal 122 116 80 h=blue']
    ],
    'ab.shorter-line': [
      [0, 'he drew a long line across the floor', 'floor|akbar 42 94 84|line 80 106 9 v=100'],
      [2, 'They crouched down and squinted at it', 'floor|courtier 34 92 66|courtier 80 90 66|courtier 126 92 66|line 80 108 9 v=100'],
      [3, 'took the chalk, and did one thing', 'floor|line 80 112 9 v=100|birbal 80 104 98'],
      [4, 'a second line right beside the first', 'floor|birbal 134 66 54|line 80 78 9 v=74|line 80 102 9 v=146'],
      [5, 'Akbar laughed until he had to sit down', 'court|birbal 128 110 70|akbar 62 116 104']
    ],
    'ab.khichdi': [
      [1, 'stood there, all night, shaking', 'water/n|poor 80 128 104 m=sad|tide 80 122 38'],
      [2, 'a lamp burning in a window far away', 'water/n|palace 108 62 60|lamp 108 54 24|poor 30 126 52|tide 0 122 14'],
      [3, 'The man was sent away with nothing', 'road|palace 28 86 60|poor 96 114 88 m=sad'],
      [5, 'hung the pot of khichdi', 'court|highpot 104 114 112|birbal 36 114 80'],
      [7, 'paid him double', 'court|akbar 34 114 90|poor 126 114 92 p=open m=laugh|coins 72 114 36|coins 90 116 36']
    ],
    'ab.crows': [
      [0, 'Akbar was watching crows squabble', 'yard|crow 28 52 42|crow 62 50 42|crow 96 52 42|akbar 124 116 84'],
      [1, 'The court smiled', 'hall|courtier 24 112 78|courtier 58 116 82|birbal 136 110 62|courtier 94 112 78'],
      [2, 'Ninety-five thousand, four hundred and sixty-three', 'court|birbal 42 114 98|think 112 70 68|crow 96 50 20|crow 116 42 20|crow 132 52 20|crow 114 62 18'],
      [4, 'the extra crows are visiting relatives', 'over|raven 30 58 48 w|raven 74 40 46 w|raven 124 56 48 w|raven 52 88 42 w|raven 104 86 42 w'],
      [5, 'gave up and laughed', 'court|birbal 126 114 78|akbar 50 114 104|crow 94 116 34']
    ]
  }
};
