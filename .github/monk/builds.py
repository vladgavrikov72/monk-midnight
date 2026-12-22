"""Read the three public Method talent guides. Python 3.9+, no dependencies.

Run with --require-match to reject even a valid, newly changed talent string.
Normally a recognized change is emitted for independent tree validation. If one
page or title is ambiguous, current.json stays untouched and exit status is 1.
"""
import argparse
import json
import os
import re
import sys
import tempfile
import unicodedata
from html.parser import HTMLParser
from pathlib import Path
from urllib.request import HTTPRedirectHandler, Request, build_opener

HERE = Path(__file__).resolve().parent
DIST = HERE.parent.parent / 'jademist' / 'dist'
SPECS = {'mistweaver': 270, 'brewmaster': 268, 'windwalker': 269}
HEROES = {'Проводник Небожителей': 'conduit-of-the-celestials',
          'Мастер гармонии': 'master-of-harmony', 'Шадо-Пан': 'shado-pan'}
TITLES = {
    'mistweaver': {
        'raid-standard': 'Raid (Conduit of the Celestials)',
        'raid-sheilun': "Raid (Conduit of the Celestials - Sheilun's Gift)",
        'raid-harmony': 'Raid (Master of Harmony)',
        'mplus-standard': 'Mythic+ (Conduit of the Celestials)',
        'mplus-damage': 'Mythic+ (Conduit of the Celestials) - Damage Oriented',
        'mplus-harmony': 'Mythic+ (Master of Harmony)',
    },
    'brewmaster': {
        'raid-standard': 'Raid Standard / Defensive (Shado-Pan)',
        'raid-damage': 'Raid Advanced / Offensive (Shado-Pan)',
        'raid-harmony': 'Raid Defensive (Master of Harmony)',
        'mplus-standard': 'Mythic+ Standard (Shado-Pan)',
        'mplus-harmony': 'Mythic+ (Master of Harmony)',
    },
    'windwalker': {
        'raid-standard': 'Shado-Pan Single Target',
        'mplus-standard': 'Shado-Pan Mythic+',
        'raid-conduit': 'Conduit Single Target',
        'mplus-conduit': 'Conduit Mythic+',
    },
}
ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
MAX_BYTES = 2_000_000


def require(condition, message):
    if not condition:
        raise ValueError(message)


def source(spec):
    require(spec in SPECS, 'Unknown specialization')
    return 'https://www.method.gg/guides/' + spec + '-monk/talents'


def signature(title):
    # Only presentation differences are ignored. New qualifiers require review.
    title = unicodedata.normalize('NFKC', title).casefold().replace('’', "'")
    title = re.sub(r'\b(?:mythic|m)\s*\+', 'mplus', title)
    return ' '.join(re.findall(r"[^\W_]+", title.replace("'", ''), re.UNICODE))


class Page(HTMLParser):
    """Keep guide version, canonical URL and explicitly bounded build blocks."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.cards, self.patches, self.urls = [], [], []
        self.depth, self.card = 0, None
        self.capture, self.parts = None, []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        classes = (values.get('class') or '').split()
        if tag == 'link' and values.get('rel') == 'canonical':
            self.urls.append(values.get('href'))
        if tag == 'span' and 'guide-patch' in classes:
            self.capture, self.parts = 'span', []
        if tag == 'div':
            if 'df-talent-block' in classes:
                require(self.card is None, 'Nested talent blocks')
                self.card = {'h3': [], 'pre': [], 'hero': [], 'codes': []}
            if self.card is not None:
                self.depth += 1
        if self.card is None:
            return
        if tag in ('h3', 'pre'):
            require(self.capture is None, 'Ambiguous build heading')
            self.capture, self.parts = tag, []
        if self.capture == 'h3':
            self.card['hero'].extend(c[len('hero-node-icon--'):]
                                     for c in classes if c.startswith('hero-node-icon--'))
        if 'talent-embed' in classes:
            self.card['codes'].append(values.get('data-talent'))

    def handle_data(self, text):
        if self.capture:
            self.parts.append(text)

    def handle_endtag(self, tag):
        if self.capture == tag:
            text = ' '.join(''.join(self.parts).split())
            if tag == 'span':
                self.patches.append(text)
            elif tag == 'h3':
                self.card[tag].append(re.sub(r'\s*Recommended$', '', text, flags=re.I))
            else:
                self.card[tag].append(text)
            self.capture = None
        if self.card is not None and tag == 'div':
            self.depth -= 1
            if self.depth == 0:
                require(self.capture is None, 'Unclosed build fields')
                self.cards.append(self.card)
                self.card = None


def read_guide(dist, spec):
    path = dist / ('data.js' if spec == 'mistweaver' else spec + '.js')
    match = re.fullmatch(r'\s*const\s+GUIDE\s*=\s*(\{.*\})\s*;?\s*', path.read_text('utf-8'), re.S)
    require(match, 'Expected one GUIDE JSON object in ' + path.name)
    doc = json.loads(match[1])
    require(doc.get('spec') == spec, 'Wrong local specialization')
    return doc['builds']


def verify_header(code, spec):
    require(isinstance(code, str) and re.fullmatch('[A-Za-z0-9+/]{76,512}', code),
            'Unexpected export format')
    bits = sum(ALPHABET.index(c) << (6 * n) for n, c in enumerate(code[:4]))
    require((bits & 255) == 2 and (bits >> 8) == SPECS[spec], 'Wrong export header')


def extract(spec, body, baseline, require_match=False):
    url = source(spec)
    ids = {signature(title): key for key, title in TITLES[spec].items()}
    reference = {b['id']: b for b in baseline}
    require(len(baseline) == len(reference) == len(ids) and set(reference) == set(TITLES[spec]),
            'Guide IDs differ from the supported set')
    page = Page()
    page.feed(body)
    page.close()
    require(page.card is None and len(page.cards) == len(ids), 'Incomplete or changed card set')
    require(page.urls == [url], 'Canonical URL mismatch')
    require(len(page.patches) == 1, 'Missing or ambiguous patch')
    version = re.fullmatch(r'Patch (\d+\.\d+\.\d+)', page.patches[0])
    require(version, 'Unrecognized patch')
    patch = version[1]
    require(all(b['patch'] == patch and b['source'] == url for b in baseline),
            'Patch or source mismatch: ' + patch)
    previous_codes = {b['code']: b['id'] for b in baseline}
    require(len(previous_codes) == len(reference), 'Duplicate baseline code')
    found, codes, changes = {}, set(), []
    for card in page.cards:
        require(all(len(row) == 1 for row in card.values()), 'Missing or duplicate build fields')
        title = card['h3'][0]
        key = ids.get(signature(title))
        require(key is not None and key not in found, 'Unknown or duplicate build heading')
        prior = reference[key]
        require(HEROES.get(prior['hero']) == card['hero'][0], 'Hero mismatch for ' + key)
        code = card['codes'][0]
        require(code == card['pre'][0], 'Copy text differs from embed for ' + key)
        verify_header(code, spec)
        require(code not in codes, 'Repeated talent code')
        require(previous_codes.get(code, key) == key, 'Code moved from a different build')
        codes.add(code)
        if code != prior['code']:
            require(not require_match, 'Talent string changed for ' + key)
            changes.append(key)
        found[key] = {'id': key, 'code': code, 'title': title}
    require(set(found) == set(reference), 'Missing build ID')
    # Emit the guide's stable order after, never during, semantic matching.
    return {'url': url, 'patch': patch, 'builds': [found[key] for key in reference]}, changes


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def get_page(url):
    request = Request(url, headers={'Accept': 'text/html', 'User-Agent': 'MonkBuildFeed/1.0'})
    with build_opener(NoRedirect).open(request, timeout=16) as response:
        require(response.status == 200 and response.headers.get_content_type() == 'text/html',
                'Expected a public HTML guide')
        data = response.read(MAX_BYTES + 1)
        require(len(data) <= MAX_BYTES, 'Guide exceeds size limit')
        return data.decode('utf-8')


def refresh(dist, dest, get=get_page, require_match=False):
    content, report = {}, []
    for spec in SPECS:
        baseline = read_guide(dist, spec)
        content[spec], changes = extract(spec, get(source(spec)), baseline, require_match)
        report.append(f"{spec} {content[spec]['patch']} {len(baseline)-len(changes)}/{len(baseline)} unchanged"
                      + ('; changed: ' + ', '.join(changes) if changes else ''))
    require(len({v['patch'] for v in content.values()}) == 1, 'Mixed patches')
    with tempfile.NamedTemporaryFile('w', encoding='utf-8', dir=dest.parent, delete=False) as tmp:
        tmp.write(json.dumps(content, ensure_ascii=False, indent=2) + '\n')
    try:
        os.chmod(tmp.name, 0o644)
        os.replace(tmp.name, dest)
    finally:
        Path(tmp.name).unlink(missing_ok=True)
    return report


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--dist', type=Path, default=DIST)
    args.add_argument('--output', type=Path, default=HERE / 'current.json')
    args.add_argument('--require-match', action='store_true')
    cfg = args.parse_args()
    try:
        print(*refresh(cfg.dist, cfg.output, require_match=cfg.require_match), sep='\n')
    except (OSError, ValueError, KeyError, TypeError) as error:
        print('No update. ' + str(error), file=sys.stderr)
        sys.exit(1)
