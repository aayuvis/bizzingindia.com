#!/usr/bin/env python3
"""Build app/data-kavita.js and app/data-sahitya.js — the two literature shelves — from their sources.

NEVER TYPED. Every line of an author's work in those two files is cut out of a page fetched from
Wikisource, Project Gutenberg or the Internet Archive, by the markers below, and written as it was
found. The markers are the only thing typed here, and a marker that does not match is a hard failure,
never a fallback. What IS written here, by hand, is said to be: a work's title, the facts about a
writer (each with the page it came from), and — where no English is public domain — the app's plain
words about a passage, which every screen labels as the app's and never sets as a quotation.

PUBLIC DOMAIN ONLY. A work is quoted only if its writer died before 1965 (India's rule is sixty years
after death), and an English translation is quoted only if it was published before 1930 by somebody
who also died before 1965 — or it is the writer's own English. A writer still in copyright is on the
shelf as a fact card with no line of their work. tools/check-paath.js (`kavya`) holds all of it.

    python3 tools/build-sahitya.py --cache DIR            # fetch what is missing (politely), build
    python3 tools/build-sahitya.py --cache DIR --offline  # build only from what DIR already holds

The cache holds the fetched pages by a hash of their URL, outside the repo: a source is the page, and
the page is what the URL in sources[] names. Wikimedia rate-limits hard; the fetcher waits it out.
"""
import argparse, hashlib, html, json, os, re, sys, time, urllib.request, urllib.parse, urllib.error

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(ROOT, 'app')
ACCESSED = '2026-12-19'
UA = 'BizzingIndia-sources/1.0 (educational app; sourcing public-domain texts)'

# ------------------------------------------------------------------------------------------ fetching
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

def cached(cache, src, offline):
    fn = os.path.join(cache, hashlib.sha1(src['fetch'].encode()).hexdigest() + '.src')
    if os.path.exists(fn) and os.path.getsize(fn) > 200:
        return open(fn, encoding='utf-8').read()
    if offline:
        sys.exit('not in the cache, and --offline: ' + src['fetch'])
    for i in range(10):
        try:
            r = urllib.request.urlopen(urllib.request.Request(src['fetch'], headers={'User-Agent': UA}), timeout=90)
            body = r.read().decode('utf-8', 'replace')
            open(fn, 'w', encoding='utf-8').write(body)
            time.sleep(8)
            return body
        except urllib.error.HTTPError as e:
            if e.code == 429 or e.code >= 500:
                time.sleep(int(e.headers.get('retry-after') or 30) + 10 * i); continue
            sys.exit('HTTP %d for %s' % (e.code, src['fetch']))
    sys.exit('gave up on ' + src['fetch'])

# ------------------------------------------------------------------------------------------ to text
def html_text(s):
    s = re.sub(r'(?is)<(script|style).*?</\1>', '', s)
    s = re.sub(r'(?i)<br\s*/?>', '\n', s)
    s = re.sub(r'(?i)</(p|div|poem|h\d|li|tr|dd|dt)>', '\n', s)
    s = re.sub(r'<[^>]+>', '', s)
    return html.unescape(s)

def normal(kind, raw):
    s = raw.replace('\r', '')
    if kind == 'html': s = html_text(s)
    if kind == 'wikitext': s = re.sub(r'(?i)<br\s*/?>', '', s)
    s = s.replace('\u200b', '').replace('\ufeff', '').replace('\u00a0', ' ')
    lines = [re.sub(r'[ \t]+', ' ', l).strip() for l in s.split('\n')]
    return lines

def cut(lines, start, end, nth=1, end_nth=1):
    """the lines from the nth one that contains `start` to the end_nth after it that contains `end`"""
    hits = [i for i, l in enumerate(lines) if start in l]
    if len(hits) < nth: sys.exit('start marker not found: %r' % start)
    a = hits[nth - 1]
    k = 0
    for b in range(a, len(lines)):
        if end in lines[b]:
            k += 1
            if k == end_nth: return lines[a:b + 1]
    sys.exit('end marker not found after %r: %r' % (start, end))

def verse(lines, drop=()):
    """a poem: its lines, blank lines kept as one stanza break, apparatus dropped"""
    out = []
    for l in lines:
        if any(re.search(d, l) for d in drop): continue
        if not l:
            if out and out[-1] != '': out.append('')
            continue
        out.append(l)
    while out and out[-1] == '': out.pop()
    return '\n'.join(out)

def prose(lines, drop=(), ocr=False, whole=''):
    """prose: hard-wrapped lines joined into paragraphs. For OCR, a word broken across a line with a
       hyphen is joined again (`Vishnu-` + `sharman`) and doubled spaces are single — reflow, never a
       change of word."""
    paras, cur = [], []
    for l in lines:
        if any(re.search(d, l) for d in drop): continue
        if not l:
            if cur: paras.append(cur); cur = []
            continue
        cur.append(l)
    if cur: paras.append(cur)
    out = []
    for p in paras:
        t = ''
        for l in p:
            if ocr and t.endswith('-') and l[:1].islower():
                # a hyphen at a line's end is the printer's unless the book spells the word with one
                # somewhere it is not broken across a line ("Ill-considered" stays; "Vishnu-sharman" joins)
                left = re.findall(r'(\w+)-$', t)[0] if re.search(r'\w+-$', t) else ''
                right = re.findall(r'^(\w+)', l)[0] if re.match(r'\w+', l) else ''
                if left and right and re.search(r'(?i)\b' + re.escape(left + '-' + right) + r'\b', whole):
                    t = t + l
                else:
                    t = t[:-1] + l
            else: t = (t + ' ' + l) if t else l
        t = re.sub(r' +', ' ', t)
        if ocr: t = re.sub(r' ([;:,.!?])', r'\1', t)
        out.append(t.strip())
    return '\n\n'.join(out)

def italics(s):
    return re.sub(r'_([^_\n]+)_', r'\1', s)     # Gutenberg's _italic_ is markup, not text

def first_sentences(t, n):
    parts = re.findall(r'[^।!?]+[।!?]', t)
    return ''.join(parts[:n]).strip()

# ------------------------------------------------------------------------------------------ the shelf

def translit_sa(text):
    try:
        from indic_transliteration import sanscript
        from indic_transliteration.sanscript import transliterate
    except Exception:
        sys.exit('the Sanskrit works carry IAST made by indic_transliteration: pip install indic_transliteration')
    return transliterate(text, sanscript.DEVANAGARI, sanscript.IAST)

def trim(text, o):
    """a passage that starts or ends inside a line: `after` and `upto` are substrings of the text itself"""
    if o.get('after'):
        i = text.find(o['after'])
        if i < 0: sys.exit('after-marker not found: %r' % o['after'])
        text = text[i:]
    if o.get('upto'):
        i = text.find(o['upto'])
        if i < 0: sys.exit('upto-marker not found: %r' % o['upto'])
        text = text[:i + len(o['upto'])]
    for pat, rep in o.get('apparatus', ()):     # an edition's line numbers, never a word of the text
        text = re.sub(pat, rep, text, flags=re.M)
    return text.strip()

def passage(raw, kind, o):
    if o.get('join_indented'):                 # a long line the printer broke and indented
        raw = re.sub(r'\n {4,}(?=\S)', ' ', raw.replace('\r', ''))
    L = normal(kind, raw)
    seg = cut(L, o['start'], o['end'], o.get('nth', 1), o.get('end_nth', 1))
    if o.get('tight'): seg = [l for l in seg if l]
    if o.get('prose'): text = prose(seg, o.get('drop', ()), kind == 'ocr', raw)
    else: text = verse(seg, o.get('drop', ()))
    if o.get('sentences'): text = first_sentences(text, o['sentences'])
    return trim(text, o)

def build(cache, offline):
    from sahitya_works import WORKS        # the hand-written half: titles, markers, plain words
    from sahitya_authors import AUTHORS    # writers' lives, each with the page it came from
    shelves = {'kavita': {'authors': [], 'works': []}, 'sahitya': {'authors': [], 'works': []}}
    seen_authors = set()
    for a in AUTHORS:
        shelves[a['shelf']]['authors'].append({k: v for k, v in a.items() if k != 'shelf'})
        seen_authors.add(a['id'])
    for w in WORKS:
        rec = {k: v for k, v in w.items() if k not in ('shelf', 'orig', 'eng', 'routeFrom')}
        if w['author'] not in seen_authors: sys.exit('%s: no author record %s' % (w['id'], w['author']))
        o = w['orig']
        raw = cached(cache, o['src'], offline)
        if 'poem_id' in o:
            m = re.search(r'<poem id="%s">(.*?)</poem>' % o['poem_id'], raw, re.S)
            if not m: sys.exit('%s: poem %s not found' % (w['id'], o['poem_id']))
            text = trim(verse(normal('wikitext', m.group(1))), o)
        else:
            text = passage(raw, o['src']['kind'], o)
        rec['original'] = text
        rec['originalSource'] = {'title': o['title'], 'url': o['src']['url'], 'edition': o['edition'], 'accessed': ACCESSED}
        if w.get('lang') == 'sa': rec['roman'] = translit_sa(text)
        e = w.get('eng')
        if e:
            rawe = cached(cache, e['src'], offline)
            rec['en'] = italics(passage(rawe, e['src']['kind'], e))
            rec['enSource'] = {k: v for k, v in e.items() if k in ('title', 'translator', 'translatorDied', 'published', 'edition', 'ownEnglish')}
            rec['enSource'].update({'url': e['src']['url'], 'accessed': ACCESSED})
        rec['sources'] = [rec['originalSource']] + ([rec['enSource']] if e else [])
        if w.get('routeFrom'):                 # a list the order task uses: each item must be in the cited text
            r = w['routeFrom']
            rtext = passage(cached(cache, r['src'], offline), r['src']['kind'], r)
            for item in w['route']:
                if item not in rtext: sys.exit('%s: route item %r is not in the cited passage' % (w['id'], item))
            rec['routeText'] = rtext
            rec['routeSource'] = {'title': r['title'], 'url': r['src']['url'], 'edition': r['edition'], 'accessed': ACCESSED}
            rec['sources'].append(rec['routeSource'])
        if w.get('books'):
            for b in w['books']:
                if b not in rec.get('en', ''): sys.exit('%s: book %r is not in the quoted English' % (w['id'], b))
        shelves[w['shelf']]['works'].append(rec)

    HEAD = {
      'kavita': ('IND_KAVITA', 'Indian Poetry (Kavita): the poems the course reads'),
      'sahitya': ('IND_SAHITYA', 'Indian Literature (Sahitya): the stories, plays and memoirs the course reads'),
    }
    for k, (glob, what) in HEAD.items():
        body = json.dumps(shelves[k], ensure_ascii=False, indent=1)
        out = ('/* GENERATED by tools/build-sahitya.py from fetched sources — do not hand-edit.\n'
               '   %s.\n'
               '   Every `original` and every `en` was cut out of the page its source names and written as found;\n'
               '   nothing here was typed from memory. `gloss` is the app\'s own plain words where no English is\n'
               '   public domain, and every screen says so. Change a work in tools/sahitya_works.py, then rerun. */\n'
               'window.%s = %s;\n') % (what, glob, body)
        open(os.path.join(APP, 'data-%s.js' % k), 'w', encoding='utf-8').write(out)
        print('data-%s.js: %d writers, %d works' % (k, len(shelves[k]['authors']), len(shelves[k]['works'])))

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--cache', required=True)
    ap.add_argument('--offline', action='store_true')
    a = ap.parse_args()
    os.makedirs(a.cache, exist_ok=True)
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    build(a.cache, a.offline)
