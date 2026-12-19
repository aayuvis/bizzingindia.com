"""The hand-written half of the two literature shelves (read by tools/build-sahitya.py).

What is typed here, and only this: a work's title, which shelf it sits on, its badge, its age, the
markers that find it in its source, who made the English and when (as the edition's own title page
says), a line of that English chosen as a practice clue — and, where no English is public domain, the
app's plain words about the passage (`gloss`), which every screen labels as the app's own and never
sets as a quotation. Every line OF THE WORK is cut out of its source by the builder.

The badge (docs/05 §1): a poem or a story as it is told is katha; a song that lives in homes and
schools today is aaj; a writer's life is itihaas (sahitya_authors.py). A work is needs_review until a
reader of its language has checked it: copied faithfully from an online edition is not the same thing
as read by somebody who reads it. Writers' English (Naidu, Toru Dutt) is the original itself.
"""
import urllib.parse


def ws(lang, title):
    t = title.replace(' ', '_')
    return {'url': 'https://%s.wikisource.org/wiki/%s' % (lang, urllib.parse.quote(t)),
            'fetch': 'https://%s.wikisource.org/w/index.php?action=render&title=%s' % (lang, urllib.parse.quote(t)),
            'kind': 'html'}


def ws_raw(lang, title):
    t = title.replace(' ', '_')
    return {'url': 'https://%s.wikisource.org/wiki/%s' % (lang, urllib.parse.quote(t)),
            'fetch': 'https://%s.wikisource.org/w/index.php?action=raw&title=%s' % (lang, urllib.parse.quote(t)),
            'kind': 'wikitext'}


def pg(n):
    return {'url': 'https://www.gutenberg.org/ebooks/%d' % n,
            'fetch': 'https://www.gutenberg.org/cache/epub/%d/pg%d.txt' % (n, n), 'kind': 'gutenberg'}


def ia(ident, fname):
    return {'url': 'https://archive.org/details/%s' % ident,
            'fetch': 'https://archive.org/download/%s/%s' % (ident, fname), 'kind': 'ocr'}


# the English editions, said once each
RYDER_1912 = dict(src=pg(16659), title='Kalidasa: Translations of Shakuntala and Other Works', translator='Arthur W. Ryder',
                  translatorDied=1938, published=1912,
                  edition="Everyman's Library no. 629, London: J. M. Dent & Sons; first issue of this edition 1912")
RYDER_1925 = dict(src=ia('panchatantra035159mbp', 'panchatantra035159mbp_djvu.txt'), title='The Panchatantra',
                  translator='Arthur W. Ryder', translatorDied=1938, published=1925,
                  edition='Translated from the Sanskrit; the translator’s preface is dated Berkeley, July 1925')
BROWN = dict(src=ia('in.ernet.dli.2015.367308', '2015.367308.The-Verses_djvu.txt'), title='The Verses of Vemana',
             translator='C. P. Brown', translatorDied=1884, published=1829,
             edition='Book I, verse 16; first published 1829, reprinted Madras: Audi Saraswaty Nilaya Press, 1911')

WORKS = [
    # ========================================================== KAVITA — the poetry shelf
    dict(shelf='kavita', id='vemana-salt', author='vemana', form='poem', badge='katha', age=8,
         title='Salt and camphor', titleOrig='ఉప్పు కప్పురంబు', lang='te', language='Telugu',
         orig=dict(src=ws('te', 'వేమన పద్యాలు/ఉ'), title='వేమన పద్యాలు (the verses of Vemana)',
                   edition='Telugu Wikisource, the verses arranged by their first letter',
                   start='ఉప్పు కప్పురంబు నొక్కపోలికనుండుఁ', nth=2, end='విశ్వదాభిరామ వినర వేమ!', tight=True),
         eng=dict(BROWN, start='16. Salt and camphor are of one semblance', end='thus do the excellent differ from other men',
                  prose=True, apparatus=[(r'^16\. ', '')]),
         clue='if you examine and try the flavors, their tastes are diverse', needs_review=True),

    dict(shelf='kavita', id='kalidasa-megha-ashadha', author='kalidasa', form='poem', badge='katha', age=9,
         title='The Cloud-Messenger: the first cloud of the rains', titleOrig='मेघदूतम्', lang='sa', language='Sanskrit',
         orig=dict(src=ws_raw('sa', 'मेघदूतम्/मेघदूतम् - पूर्वमेघ:'), title='मेघदूतम् — पूर्वमेघः, verse 1.2',
                   edition='Sanskrit Wikisource', poem_id='2'),
         eng=dict(RYDER_1912, start='Some months were gone; the lonely lover', end='As an elephant attacks a bank of earth in play.'),
         clue='Had loosed his golden bracelet day by day', needs_review=True),

    dict(shelf='kavita', id='kalidasa-megha-message', author='kalidasa', form='poem', badge='katha', age=9,
         title='The Cloud-Messenger: carry my message', titleOrig='मेघदूतम्', lang='sa', language='Sanskrit',
         orig=dict(src=ws_raw('sa', 'मेघदूतम्/मेघदूतम् - पूर्वमेघ:'), title='मेघदूतम् — पूर्वमेघः, verse 1.7',
                   edition='Sanskrit Wikisource', poem_id='7'),
         eng=dict(RYDER_1912, start='O cloud, the parching spirit stirs thy pity;', end="From Shiva's crescent bathes the palaces in light."),
         clue='Rich-gardened Alaka, where radiance bright', needs_review=True,
         # the cloud's road, in the words of Ryder's own introduction to the poem (cut, not typed: `routeFrom`)
         routeFrom=dict(RYDER_1912, start='The peak from which he starts is probably', end='straight north to the upper Ganges and the Himalaya.', prose=True,
                        after='The peak from which he starts', upto='and the Himalaya.'),
         route=['near the modern Nagpore', 'the Nerbudda River', 'the city of Ujjain', 'the upper Ganges', 'the Himalaya']),

    dict(shelf='kavita', id='andal-margazhi', author='andal', form='song', badge='aaj', age=8,
         title='Thiruppavai, the first song: Margazhi', titleOrig='திருப்பாவை', lang='ta', language='Tamil',
         orig=dict(src=ws('ta', 'நாலாயிரத் திவ்வியப் பிரபந்தம்/திருப்பாவை'),
                   title='நாலாயிரத் திவ்வியப் பிரபந்தம் — திருப்பாவை, pasuram 1', edition='Tamil Wikisource',
                   start='மார்கழித் திங்கள் மதிநிறைந்த நன்னாளால்;', end='பாரோர் புகழப் படிந்தேலோ ரெம்பாவாய். (1)',
                   tight=True, apparatus=[(r' \(1\)$', '')]),
         gloss=('It is the month of Margazhi, and on this good day the moon is full. Come and bathe, you girls of the '
                'cowherds’ village, in your bright jewels! The son of Nandagopa, Yashoda’s young lion — dark as a '
                'rain-cloud, with lotus-red eyes and a face like the shining moon — Narayana himself will give us the '
                'drum we have come to ask for. Come, and the whole world will praise us.'),
         clue='Come and bathe, you girls of the cowherds’ village', needs_review=True),

    dict(shelf='kavita', id='narsinh-vaishnav', author='narsinh', form='song', badge='aaj', age=8,
         title='Vaishnav jan to', titleOrig='વૈષ્ણવજન તો', lang='gu', language='Gujarati',
         orig=dict(src=ws('gu', 'વૈષ્ણવજન તો તેને રે કહીયે'), title='વૈષ્ણવજન તો તેને રે કહીયે — pad 117',
                   edition='Gujarati Wikisource', start='વૈષ્ણવજન તો તેને રે કહીયે, જે પીડ પરાઈ જાણે રે.',
                   end='ધન ધન જનની તેની રે.', tight=True),
         gloss=('Call that person one of God’s own who feels the pain of others — who helps people in trouble, and '
                'never lets pride into their mind. Who bows to everyone in the world and speaks ill of nobody; who keeps '
                'what they say, what they do and what they think steady. Blessed, blessed is the mother of such a person.'),
         clue='who feels the pain of others', needs_review=True),

    dict(shelf='kavita', id='bharati-aathichoodi', author='bharati', form='saying', badge='aaj', age=8,
         title='The New Aathichoodi: ten lines', titleOrig='புதிய ஆத்திசூடி', lang='ta', language='Tamil',
         orig=dict(src=ws('ta', 'பாரதியாரின் பல்வகைப் பாடல்கள்/1. புதிய ஆத்திச்சூடி'),
                   title='பாரதியாரின் பல்வகைப் பாடல்கள் — 1. புதிய ஆத்திச்சூடி', edition='Tamil Wikisource',
                   start='அச்சம் தவிர்.', end='ஒற்றுமை வலிமையாம்.', apparatus=[(r' (5|10)$', '')]),
         gloss=('Leave fear behind. Never let your courage slip. Growing weak is a shame. Giving is a strength. Make your '
                'body strong. Love good food. Think high thoughts. Walk tall, like a bull. Rule your five senses. '
                'Standing together is strength.'),
         clue='Leave fear behind', needs_review=True),

    dict(shelf='kavita', id='iqbal-dua', author='iqbal', form='poem', badge='aaj', age=8,
         title='A Child’s Prayer', titleOrig='بچے کی دُعا', lang='ur', language='Urdu', year='1902',
         orig=dict(src=ws('ur', 'بچے کی دُعا'), title='بچے کی دُعا (1902)', edition='Urdu Wikisource',
                   start='لب پہ آتی ہے دعا بن کے تمنا میری', end='نیک جو راہ ہو اس رہ پہ چلانا مجھ کو', tight=True),
         gloss=('My wish comes to my lips as a prayer: O God, let my life be like a candle. Let the dark of the world go '
                'because I am in it; let everywhere grow bright where I shine. Let me make my homeland lovely, the way a '
                'flower makes a garden lovely. Let my life be like the moth’s, O Lord — let me love the candle of '
                'knowledge. Let my work be to stand by the poor, and to love those who hurt and those who are weak. My '
                'God, keep me from what is wrong, and lead me on the road that is good.'),
         clue='let me love the candle of knowledge', needs_review=True),

    dict(shelf='kavita', id='ghalib-playground', author='ghalib', form='poem', badge='katha', age=9,
         title='A children’s playground', titleOrig='بازیچۂ اطفال', lang='ur', language='Urdu',
         orig=dict(src=ws('ur', 'دیوان غالب/غزلیات/ردیف ے'), title='دیوان غالب — غزلیات، ردیف ے، ghazal 239, its first couplet',
                   edition='Urdu Wikisource', start='بازیچۂ اطفال ہے دنیا مرے آگے', end='ہوتا ہے شب و روز تماشا مرے آگے', tight=True),
         gloss=('The world is a children’s playground in front of me; night and day, there is a show going on in front of me.'),
         clue='night and day, there is a show going on', needs_review=True),

    dict(shelf='kavita', id='tagore-mind', author='tagore', form='poem', badge='katha', age=9,
         title='Where the mind is without fear', titleOrig='চিত্ত যেথা ভয়শূন্য', lang='bn', language='Bengali',
         orig=dict(src=ws('bn', 'নৈবেদ্য (রবীন্দ্রনাথ ঠাকুর)/৭২'), title='নৈবেদ্য (Naivedya), poem 72',
                   edition='Bengali Wikisource, from the Visva-Bharati printing',
                   start='চিত্ত যেথা ভয়শূন্য, উচ্চ যেথা শির,', end='ভারতেরে সেই স্বর্গে করো জাগরিত।', tight=True),
         eng=dict(src=pg(7164), title='Gitanjali (Song Offerings)', ownEnglish=True, published=1912,
                  edition='Poem 35; prose translations made by the author from the original Bengali, with an introduction by W. B. Yeats',
                  start='Where the mind is without fear and the head is held high;',
                  end='Into that heaven of freedom, my Father, let my country awake.', prose=True),
         clue='Where knowledge is free', needs_review=True),

    dict(shelf='kavita', id='tagore-paper-boats', author='tagore', form='poem', badge='katha', age=8,
         title='Paper Boats', titleOrig='কাগজের নৌকা', lang='bn', language='Bengali',
         orig=None,   # CUT: Shishu (1903), its Bengali original, is not on Bengali Wikisource — never filled in from memory
         eng=dict(src=pg(6520), title='The Crescent Moon', ownEnglish=True, published=1913,
                  edition='Translated from the original Bengali by the author; London and New York: Macmillan, 1913',
                  start='Day by day I float my paper boats one by one down the running', end='baskets full of dreams.', prose=True),
         clue='In big black letters I write my name on them', needs_review=True),

    dict(shelf='kavita', id='naidu-coromandel', author='naidu', form='poem', badge='katha', age=8,
         title='Coromandel Fishers', lang='en', language='English', year='1905',
         orig=dict(src=pg(680), title='The Golden Threshold, with an introduction by Arthur Symons',
                   edition='Project Gutenberg, from the edition whose dedication is dated Hyderabad, 1905',
                   start='Rise, brothers, rise, the wakening skies pray', end='where the low sky mates with the sea.',
                   join_indented=True),
         clue='The sea is our mother, the cloud is our brother', needs_review=False),

    dict(shelf='kavita', id='naidu-palanquin', author='naidu', form='poem', badge='katha', age=8,
         title='Palanquin Bearers', lang='en', language='English', year='1905',
         orig=dict(src=pg(680), title='The Golden Threshold, with an introduction by Arthur Symons',
                   edition='Project Gutenberg, from the edition whose dedication is dated Hyderabad, 1905',
                   start='Lightly, O lightly we bear her along,', end='We bear her along like a pearl on a string.', end_nth=2),
         clue='She sways like a flower in the wind of our song', needs_review=False),

    dict(shelf='kavita', id='dutt-casuarina', author='toru', form='poem', badge='katha', age=9,
         title='Our Casuarina Tree', lang='en', language='English',
         orig=dict(src=pg(23245), title='Ancient Ballads and Legends of Hindustan, with an introductory memoir by Edmund Gosse',
                   edition='London: Kegan Paul, Trench & Co., 1885; the first two of its five stanzas',
                   start='Like a huge Python, winding round and round', end='The water-lilies spring, like snow enmassed.'),
         clue='A grey baboon sits statue-like alone', needs_review=False),

    dict(shelf='kavita', id='basavanna-vachana', author='basavanna', form='saying', badge='katha', age=8,
         title='Do not steal, do not kill', titleOrig='ಕಳಬೇಡ, ಕೊಲಬೇಡ', lang='kn', language='Kannada',
         orig=dict(src=ws('kn', 'ಕಳಬೇಡ, ಕೊಲಬೇಡ, ಹುಸಿಯ'), title='ಕಳಬೇಡ, ಕೊಲಬೇಡ, ಹುಸಿಯ — vachana 235', edition='Kannada Wikisource',
                   start='ಕಳಬೇಡ', end='ಕೂಡಲಸಂಗಮದೇವರನೊಲಿಸುವ ಪರಿ.', apparatus=[(r' 235$', '')]),
         gloss=('Do not steal. Do not kill. Do not tell lies. Do not fly into a rage. Do not look down on other people. Do '
                'not praise yourself. Do not run down the person in front of you. This is how to be clean inside; this '
                'is how to be clean outside; this is the way to win the love of our lord Kudalasangama.'),
         clue='This is how to be clean inside', needs_review=True),

    dict(shelf='kavita', id='dnyaneshwar-pasaydan', author='dnyaneshwar', form='song', badge='aaj', age=8,
         title='Pasaydan: the gift asked for', titleOrig='पसायदान', lang='mr', language='Marathi',
         orig=dict(src=ws('mr', 'पसायदान'), title='पसायदान — ovis 1 and 2', edition='Marathi Wikisource',
                   start='आतां विश्वात्मके देवे, येणे वाग्यज्ञे तोषावे,', end='मैत्र जीवांचे ||२||', tight=True),
         gloss=('Now may God, the soul of the whole world, be pleased with this offering of words — and, being pleased, give '
                'me this gift: let the crookedness of those who do wrong fall away from them, let their love of doing good '
                'grow, and let every living being be bound to every other in friendship.'),
         clue='let every living being be bound to every other in friendship', needs_review=True),

    dict(shelf='kavita', id='asan-flower', author='asan', form='poem', badge='katha', age=9,
         title='The Fallen Flower', titleOrig='വീണപൂവ്', lang='ml', language='Malayalam', year='1907',
         orig=dict(src=ws('ml', 'വീണ പൂവ്'), title='വീണപൂവ് (1907), stanzas 1 and 2', edition='Malayalam Wikisource',
                   start='ഹാ! പുഷ്പമേ, അധികതുംഗപദത്തിലെത്ര', end='ട്ടാലാപമാർന്നു മലരേ, ദലമർമ്മരങ്ങൾ 2', tight=True,
                   apparatus=[(r' (1|2)$', '')]),
         gloss=('Ah, flower! How you shone up there on the high branch, like a queen — and when one thinks where your glory '
                'was, and where you lie now, surely nothing bright on earth lasts. When you were a baby, the creeper that '
                'bore you looked after you lovingly, keeping you in a cradle of soft new leaves; the gentle breeze rocked '
                'your little cradle, and the rustling leaves sang you lullabies, little flower.'),
         clue='the rustling leaves sang you lullabies', needs_review=True),

    # ========================================================== SAHITYA — the literature shelf
    dict(shelf='sahitya', id='panchatantra-princes', author='vishnusharman', form='tales', badge='katha', age=8,
         title='Three princes who would not learn', titleOrig='पञ्चतन्त्रम्', lang='sa', language='Sanskrit',
         orig=dict(src=ws('sa', 'पञ्चतन्त्रम् ०१'), title='पञ्चतन्त्रम् — कथामुखम् (the introduction)', edition='Sanskrit Wikisource',
                   start='तद्यथाऽनुश्रूयते।', end='नामानो बभूवुः।', prose=True),
         eng=dict(RYDER_1925, start='And this is how it happened.', end='blockheads.', prose=True),
         clue='There lived a king named Immortal-Power', needs_review=True),

    dict(shelf='sahitya', id='panchatantra-five', author='vishnusharman', form='tales', badge='katha', age=8,
         title='Five books in six months', titleOrig='पञ्चतन्त्रम्', lang='sa', language='Sanskrit',
         orig=dict(src=ws('sa', 'पञ्चतन्त्रम् ०१'), title='पञ्चतन्त्रम् — कथामुखम् (the introduction)', edition='Sanskrit Wikisource',
                   start='अथासौ राजा तां ब्राह्मणस्यासम्भाव्यां प्रतिज्ञां', end='बालबोधनार्थं भूतले प्रवृत्तम्।', prose=True,
                   after='विष्णुशर्मणापि', upto='बालबोधनार्थं भूतले प्रवृत्तम्।'),
         eng=dict(RYDER_1925, start='Meanwhile, Vishnusharman took the boys, went', end='young.', prose=True,
                  drop=[r'^16 THE PANCHATANTRA$'], upto='awakening of intelligence in the young.'),
         clue='made them learn by heart five books', needs_review=True,
         books=['The Loss of Friends', 'The Winning of Friends', 'Crows and Owls', 'Loss of Gains', 'Ill-considered Action']),

    dict(shelf='sahitya', id='shakuntala-trees', author='kalidasa', form='play', badge='katha', age=9,
         title='Shakuntala says goodbye to the trees', titleOrig='अभिज्ञानशाकुन्तलम्', lang='sa', language='Sanskrit',
         orig=dict(src=ws('sa', 'अभिज्ञानशाकुन्तलम्/चतुर्थोऽङ्कः'), title='अभिज्ञानशाकुन्तलम् — चतुर्थोऽङ्कः (Act IV), verse 9',
                   edition='Sanskrit Wikisource', start='सन्निहितास्तपोवनतरवः', end='सर्वैरनुज्ञायताम् ॥९॥', tight=True),
         eng=dict(RYDER_1912, start='O trees of the pious grove, in which the fairies dwell,', end='Oh, speed her on her road!'),
         clue='She would not drink till she had wet', needs_review=True),

    dict(shelf='sahitya', id='shakuntala-farewell', author='kalidasa', form='play', badge='katha', age=9,
         title='A father says goodbye', titleOrig='अभिज्ञानशाकुन्तलम्', lang='sa', language='Sanskrit',
         orig=dict(src=ws('sa', 'अभिज्ञानशाकुन्तलम्/चतुर्थोऽङ्कः'), title='अभिज्ञानशाकुन्तलम् — चतुर्थोऽङ्कः (Act IV), verse 6',
                   edition='Sanskrit Wikisource', start='यास्यत्यद्य शकुन्तलेति', end='तनयाविश्लेषदुःखैर्नवैः ॥६॥', tight=True),
         eng=dict(RYDER_1912, start='Shakuntala must go to-day;', end='The pangs of parting from his child at home?'),
         clue='I dare not speak a loving word', needs_review=True),

    dict(shelf='sahitya', id='tagore-kabuliwala', author='tagore', form='story', badge='katha', age=8,
         title='Kabuliwala', titleOrig='কাবুলিওয়ালা', lang='bn', language='Bengali',
         orig=dict(src=ws('bn', 'গল্পগুচ্ছ (প্রথম খণ্ড)/কাবুলিওয়ালা'), title='গল্পগুচ্ছ (Galpaguchchha), volume 1 — কাবুলিওয়ালা',
                   edition='Bengali Wikisource, from the Visva-Bharati printing', start='আমার পাঁচ বছর বয়সের ছোটো মেয়ে মিনি',
                   end='কেবলই বকে, দিনরাত বকে।”', prose=True),
         gloss=('Mini is five years old, and she cannot stay quiet for a single moment — her mother tries to hush her, but '
                'her father cannot bear to. One morning she runs into his room to tell him that Ramdayal the doorkeeper '
                'calls a crow by the wrong word: he says kauwa, so he cannot know anything. Before her father can '
                'explain that the world has many languages, she is on to the next thing: Bhola says it rains because an '
                'elephant up in the sky sprays water out of its trunk.'),
         clue='Ramdayal the doorkeeper calls a crow by the wrong word', needs_review=True),

    dict(shelf='sahitya', id='gandhi-kettle', author='gandhi', form='memoir', badge='katha', age=8,
         title='The word was kettle', titleOrig='બચપણ', lang='gu', language='Gujarati',
         orig=dict(src=ws('gu', 'સત્યના પ્રયોગો અથવા આત્મકથા/ભાગ પહેલો:૨. બચપણ'),
                   title='સત્યના પ્રયોગો અથવા આત્મકથા — ભાગ પહેલો, ૨. બચપણ (Part I, chapter 2, Childhood)',
                   edition='Gujarati Wikisource', start='હાઇસ્‍કૂલના પહેલા જ વર્ષનો, પરીક્ષા વખતનો એક બનાવ',
                   end='મને બીજા છોકરાઓમાંથી ચોરી કરતાં કદી ન આવડ્યું.', prose=True),
         gloss=('In my first year at high school something happened at examination time that is worth writing down. '
                'Mr Giles, the inspector of education, came to inspect the school, and he dictated five words to the boys '
                'of the first class. One of them was kettle, and I spelt it wrong. The teacher nudged me with the tip of '
                'his boot to warn me — but I did not take the hint. It never occurred to me that he wanted me to copy the '
                'spelling from the slate of the boy next to me: I had thought the teacher was there to make sure we did '
                'not copy. Every other boy got all five words right, and I alone was the dunce! Afterwards the teacher '
                'explained my foolishness to me, but it made no difference. I never learned how to copy from other boys.'),
         clue='I never learned how to copy from other boys', needs_review=True),

    dict(shelf='sahitya', id='premchand-idgah', author='premchand', form='story', badge='katha', age=8,
         title='Idgah', titleOrig='ईदगाह', lang='hi', language='Hindi',
         orig=dict(src=ws('hi', 'मानसरोवर १/ईदगाह'), title='मानसरोवर १ (1947) — ईदगाह', edition='Hindi Wikisource',
                   start='रमज़ान के पूरे तीस रोज़ के बाद आज ईद आई है।', end='ईदगाह जाने की तैयारियाँ हो रही हैं।',
                   prose=True, sentences=6),
         gloss=('After the thirty days of Ramzan, Eid has come at last. What a lovely morning it is — the trees are a '
                'strange new green, the fields are bright, the sky has a strange new red in it, and the sun looks as if it '
                'is wishing the whole world a happy Eid. The village is full of bustle: everybody is getting ready to go '
                'to the Idgah.'),
         clue='the sun looks as if it is wishing the whole world', needs_review=True),
]

# a work whose original is not in yet is left off the shelf — never filled in from memory
PENDING = [w['id'] for w in WORKS if not w.get('orig')]
WORKS = [w for w in WORKS if w.get('orig')]
