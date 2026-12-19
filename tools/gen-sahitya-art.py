#!/usr/bin/env python3
"""Paint the two literature courses: a cover for each, and one painting per work on their shelves.

Sibling of tools/gen-epic-art.py — the same call, the same two tiers, the same rules — with its own
manifest, app/sahitya-art-manifest.js, which the app reads: a work, or a course cover, listed there is
painted at app/art/sahitya/<id>.jpg; one that is not falls back to its own words in its own script
(sahitya.js) or to a painting the app already has (data-paath-sahitya.js). So the courses are finished
before this has ever run, and pick the paintings up the moment it has.

    export GEMKEY=...  IMG_MODEL=...           # read from the environment; never written in this repo
    python3 tools/gen-sahitya-art.py           # resumable: skips what exists, then writes the manifest
    python3 tools/gen-sahitya-art.py --only kavita-cover,vemana-salt
    python3 tools/gen-sahitya-art.py --print-prompt andal-margazhi      # no API call
    python3 tools/gen-sahitya-art.py --manifest-only

TWO TIERS. masters/sahitya/<id>.jpg is near-native (the book), outside app/, so a deploy never ships it;
app/art/sahitya/<id>.jpg is 900x506 q80, what the app serves.

THE RULES EVERY PROMPT CARRIES (docs/05; data-paath-sahitya.js):
  * NO LETTERING. No words, letters, numerals or signs anywhere in a painting: the poem is on the card
    in its own script and face, set by the app, and generated type in an Indic script would break the
    rule that a script is set correctly or not at all. Said positively, as gen-epic-art.py learned to.
  * NO DEITY AS A PORTRAIT. A devotional song is painted as the people who sing it — girls at a kolam
    before dawn, a lamp, a crowd walking together — never a god's face filling a thumbnail.
  * THE TRADITION IS NAMED, AND THE REGION. Every painting is asked for in one folk or classical idiom,
    and the idiom and region go into the alt line (`credit`), because uncredited texture is forbidden.
  * ORDINARY, VARIOUS PEOPLE. Mixed ages, skin tones and dress, nobody a caricature or a type; no caste
    or religious marker used as shorthand for a person.
  * A REAL WRITER IS NOT PORTRAYED. The app already draws Tagore, Sarojini Naidu and Gandhi; a painting
    of a work shows the work's own scene, not its author's face.
"""
import argparse, base64, io, json, os, subprocess, sys, time, urllib.error, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, 'app', 'art', 'sahitya')
MASTER_DIR = os.path.join(ROOT, 'masters', 'sahitya')
MANIFEST = os.path.join(ROOT, 'app', 'sahitya-art-manifest.js')
ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent'
DEFAULT_MODEL = os.environ.get('IMG_MODEL', '')      # named at run time, never in this file
WIDTH, HEIGHT, QUALITY, MASTER_QUALITY = 900, 506, 80, 92

RULES = ('One single continuous painted scene filling the frame edge to edge, 16:9 landscape, warm, gentle and '
         'beautiful, for a children’s book. Every surface is pure painted image: plain cloth, plain walls, plain sky, '
         'unmarked paper and blank book pages. The people are ordinary and various — young and old, a range of real '
         'Indian skin tones and everyday dress — with kind, natural faces, and nobody is a type. ')

def P(idiom, region, scene):
    return ('A painting in the %s tradition of %s, faithful to that idiom’s own line, palette and patterning. %s'
            'The painting shows: %s' % (idiom, region, RULES, scene))

# id -> (idiom, region, scene). The idiom and region are also the credit in the alt line.
ART = {
  'kavita-cover': ('Madhubani', 'Mithila, Bihar',
      'a family on a moonlit courtyard reading poems aloud to one another — a grandmother, a father, two children '
      'and a neighbour — with a lamp, a neem tree, birds asleep in its branches, and a crescent moon.'),
  'sahitya-cover': ('Pattachitra', 'Odisha',
      'children of many kinds reading together under a great banyan tree, books open on their knees, while '
      'the animals of the Panchatantra — a tortoise, a crow, a deer and a mouse — sit listening among the roots.'),
  'vemana-salt': ('Kalamkari', 'Andhra Pradesh',
      'two small earthen bowls side by side on a wooden plank, one heaped with white salt and one with white '
      'camphor, looking exactly alike, and a curious child leaning in to taste and smell them.'),
  'kalidasa-megha-ashadha': ('Gond', 'Madhya Pradesh',
      'a lonely young man on a forested hilltop in the Vindhya hills at the first day of the rains, looking up at '
      'a huge dark rain-cloud that nudges the peak the way a playful elephant butts a bank of earth.'),
  'kalidasa-megha-message': ('Gond', 'Madhya Pradesh',
      'a great rain-cloud sailing north across India, seen from far above: the Vindhya hills, the winding Narmada '
      'river, a city of temples, and far away the white Himalaya — a long journey drawn as one patterned map.'),
  'andal-margazhi': ('temple-mural', 'Tamil Nadu',
      'girls of a village at dawn in the cold month of Margazhi, walking to a lotus pond to bathe, carrying brass '
      'lamps, past doorsteps freshly drawn with white kolam patterns, under a full moon fading into morning.'),
  'narsinh-vaishnav': ('Rogan', 'Kutch, Gujarat',
      'a village street where people quietly help one another — someone carrying a neighbour’s heavy load, someone '
      'sharing water with a tired traveller, an old woman being helped across a step — and nobody looking proud.'),
  'bharati-aathichoodi': ('temple-mural', 'Tamil Nadu',
      'Tamil children running and playing in the open on a bright morning, standing tall and unafraid, one '
      'helping a smaller one up, a pot of food shared on a mat, a bullock walking proudly beside them.'),
  'iqbal-dua': ('Lucknow miniature', 'Awadh, Uttar Pradesh',
      'a schoolyard at morning assembly, children standing in rows with their hands raised in prayer, and one child '
      'holding a small lit candle whose light spreads across the whole yard, moths circling it gently.'),
  'ghalib-playground': ('Delhi miniature', 'Delhi',
      'an old Delhi courtyard seen from a balcony, where children fly kites, spin tops and play, while an elderly '
      'man in a cap sits watching them with an amused smile, a mango beside him.'),
  'tagore-mind': ('Kalighat', 'Bengal',
      'a child walking forward with head held high along a road into a wide bright morning, an open book under '
      'one arm, the walls along the road low and broken open so the fields beyond are free to see.'),
  'basavanna-vachana': ('Mysore painting', 'Karnataka',
      'people of a twelfth-century Karnataka town gathered in a pillared hall to listen and talk as equals — '
      'weavers, farmers, a potter, women and men side by side — a lamp burning, the river Krishna beyond.'),
  'dnyaneshwar-pasaydan': ('Warli', 'Maharashtra',
      'a great circle of people, animals and birds holding hands and dancing together in friendship around a '
      'single lamp, the circle widening to take in everyone, fields and huts all around.'),
  'asan-flower': ('Kerala mural', 'Kerala',
      'a single beautiful flower fallen on the ground beneath the creeper that bore it, the creeper’s leaves curled '
      'over it like a cradle, a gentle breeze, morning light, and a child kneeling to look at it.'),
  'naidu-coromandel': ('Kalamkari', 'the Coromandel coast',
      'fishermen pushing their catamarans out into the sea at dawn, nets over their shoulders, gulls overhead, '
      'coconut palms on the shore, the sky waking pink over the water.'),
  'naidu-palanquin': ('Deccani miniature', 'Hyderabad',
      'four bearers carrying a decorated palanquin lightly along a road, swaying as they walk and sing, its curtain '
      'drawn, flowers falling, a river and a dawn sky beyond.'),
  'dutt-casuarina': ('Patua scroll', 'Bengal',
      'a huge old casuarina tree in a Bengal garden with a flowering crimson creeper winding round its trunk, a grey '
      'langur sitting on its crest at sunrise, birds and bees, sleepy cows walking out, water-lilies on a tank.'),
  'panchatantra-princes': ('Pattachitra', 'Odisha',
      'an old teacher sitting under a tree telling stories to three young princes who have stopped fidgeting to '
      'listen, with the animals of his stories painted around them in the border.'),
  'panchatantra-five': ('Pattachitra', 'Odisha',
      'five small story scenes in one painted panel — friends parting, friends meeting, crows and owls, a monkey '
      'and a crocodile, and a mongoose by a cradle — around a teacher and three listening princes.'),
  'shakuntala-trees': ('Kangra miniature', 'Himachal Pradesh',
      'a young woman in a forest hermitage watering the roots of young trees from a pot before she drinks herself, '
      'a fawn at her side, cuckoos in the branches, flowering creepers all around.'),
  'shakuntala-farewell': ('Kangra miniature', 'Himachal Pradesh',
      'an old hermit at the edge of a forest grove watching his foster-daughter walk away along the path, his '
      'hand raised in farewell, the trees and a little fawn turned towards her.'),
  'tagore-kabuliwala': ('Kalighat', 'Bengal',
      'a five-year-old girl at an upstairs window in an old Calcutta house, calling out excitedly to a tall, kind '
      'fruit-seller in a turban walking in the street below with a bag on his back and boxes of grapes.'),
  'gandhi-kettle': ('Rogan', 'Kutch, Gujarat',
      'a village schoolroom of long ago, boys sitting in rows on the floor with slates on their knees, seen from the '
      'back of the room, while a visiting inspector in a coat reads out words and a brass kettle stands on a shelf.'),
  'premchand-idgah': ('Madhubani', 'Mithila, Bihar',
      'village children walking happily along a country road at sunrise on the morning of Eid, in their best '
      'clothes, towards a fair with stalls of sweets and toys, mango trees and fields on either side.'),
}

def check_stop():
    if os.path.exists(os.path.join(ROOT, 'tools', '.artstop')):
        print('tools/.artstop present — halted deliberately. Delete it to resume.'); sys.exit(0)

def known_ids():
    """the covers, then every work on the two shelves, read through node exactly as the page reads them"""
    js = ("global.window={};require('./app/data-kavita.js');require('./app/data-sahitya.js');"
          "console.log(JSON.stringify([].concat(window.IND_KAVITA.works,window.IND_SAHITYA.works).map(w=>w.id)))")
    ids = json.loads(subprocess.check_output(['node', '-e', js], cwd=ROOT))
    return ['kavita-cover', 'sahitya-cover'] + ids

def to_jpeg(raw, path, master):
    from PIL import Image
    im = Image.open(io.BytesIO(raw)).convert('RGB')
    os.makedirs(os.path.dirname(master), exist_ok=True)
    im.save(master, 'JPEG', quality=MASTER_QUALITY, optimize=True, progressive=True)
    w, h = im.size; t = WIDTH / HEIGHT
    if w / h > t: nw = int(round(h * t)); im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    elif w / h < t: nh = int(round(w / t)); im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
    im.resize((WIDTH, HEIGHT), Image.LANCZOS).save(path, 'JPEG', quality=QUALITY, optimize=True, progressive=True)

def generate(prompt, key, model):
    body = json.dumps({'contents': [{'parts': [{'text': prompt}]}]}).encode()
    last = None
    for attempt in range(3):
        req = urllib.request.Request(ENDPOINT % model, data=body,
                                     headers={'Content-Type': 'application/json', 'X-goog-api-key': key})
        try:
            with urllib.request.urlopen(req, timeout=240) as r:
                data = json.load(r)
            for part in data['candidates'][0]['content']['parts']:
                if 'inlineData' in part: return base64.b64decode(part['inlineData']['data'])
            raise RuntimeError('no image returned')
        except urllib.error.HTTPError as e:
            last = 'HTTP %s' % e.code
            if e.code in (429, 500, 502, 503, 504): time.sleep(4 * 2 ** attempt); continue
            raise RuntimeError(last)
        except Exception as e:
            last = str(e)[:160]; time.sleep(4 * 2 ** attempt)
    raise RuntimeError(last or 'failed')

def write_manifest(ids):
    lines = ['/* GENERATED by tools/gen-sahitya-art.py — do not hand-edit.',
             '   The literature courses\' paintings that exist on disk, as ids: a work or a course cover',
             '   listed here has art/sahitya/<id>.jpg. Until the generator has run this is empty, and every card, banner',
             '   and board falls back to the work\'s own words in its own script, or to a painting the app already has. */',
             'window.IND_SAHITYA_ART = [' + ', '.join("'%s'" % i for i in ids) + '];',
             '/* each painting\'s tradition and region, for its alt line (docs/05: a folk-art tradition is credited) */',
             'window.IND_SAHITYA_ART_CREDIT = {' + ', '.join("'%s': '%s, %s'" % (i, ART[i][0], ART[i][1]) for i in ids) + '};', '']
    open(MANIFEST, 'w', encoding='utf-8').write('\n'.join(lines))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only'); ap.add_argument('--model', default=DEFAULT_MODEL)
    ap.add_argument('--manifest-only', action='store_true'); ap.add_argument('--print-prompt')
    a = ap.parse_args()
    ids = known_ids()
    missing = [i for i in ids if i not in ART]
    if missing: sys.exit('no prompt for: ' + ', '.join(missing) + ' — write one in ART before painting')
    if a.print_prompt: print(P(*ART[a.print_prompt])); return
    os.makedirs(OUT_DIR, exist_ok=True)
    if not a.manifest_only:
        if not a.model: sys.exit('no image model: set IMG_MODEL or pass --model (no model is named in this repo)')
        key = os.environ.get('GEMKEY')
        if not key: sys.exit('GEMKEY not set')
        check_stop()
        force = set((a.only or '').split(',')) - {''}
        for i in ids:
            if force and i not in force: continue
            path = os.path.join(OUT_DIR, i + '.jpg')
            if i not in force and os.path.exists(path) and os.path.getsize(path) > 4000: continue
            try:
                to_jpeg(generate(P(*ART[i]), key, a.model), path, os.path.join(MASTER_DIR, i + '.jpg'))
                print('made  ', i, '%.0f kB' % (os.path.getsize(path) / 1024), flush=True)
            except Exception as e:
                print('FAIL  ', i, e, flush=True)
            time.sleep(1)
    have = [i for i in ids if os.path.exists(os.path.join(OUT_DIR, i + '.jpg'))]
    write_manifest(have)
    print('%d of %d painted; manifest written' % (len(have), len(ids)))

if __name__ == '__main__':
    main()
