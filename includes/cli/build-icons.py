"""Builds the icon font: only the Phosphor icons the code uses (PRD Decisions Log 85). Runs on a developer machine, never on the server.

    python includes/cli/build-icons.py --check    every icon in the code is in the font (no packages needed)
    python includes/cli/build-icons.py            rebuild (needs: pip install fonttools brotli)

An icon is any "ph-name" in a .php or .js file. Every icon goes into all three weights, because some
class names are put together at run time and the weight cannot be read from the code.
Output: assets/css/icons.css and assets/css/fonts/icons-{weight}-{hash}.woff2. Never edit them by hand.
"""
import base64
import hashlib
import re
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CSS_FILE = ROOT / 'assets/css/icons.css'
FONT_DIR = ROOT / 'assets/css/fonts'
SOURCE = 'https://cdn.jsdelivr.net/npm/@phosphor-icons/web@2.1.1/src'
SKIPPED = ('assets/js/vendor/', 'storage/', 'uploads/', 'data/', 'docs/')
NOT_ICONS = {'ph-bold', 'ph-fill'}

# weight: class, font family, font file, SRI hash of its style.css
WEIGHTS = {
    'regular': ('ph', 'Phosphor', 'Phosphor', '6p9AefaqUhEVheRlj1mpAkbngHXy9mbYMrIdcIt4Jlc9lOLIablJq3bBsLOjGwZ7'),
    'bold': ('ph-bold', 'Phosphor-Bold', 'Phosphor-Bold', 'nblAP2mo2pVPyMQZDw9Xy9Cwgs9lowushAYep4w5+Q9kF4Ibf3n0B/gCMVdR+Vqy'),
    'fill': ('ph-fill', 'Phosphor-Fill', 'Phosphor-Fill', 'pPVoXE8ft+zxKtxIDDI7SfTK6y95NHm4qa+hKEg/hs8VkjW5IP+9/dGOPCbDpUPl'),
}


def used_icons():
    names = {}
    for path in sorted([*ROOT.rglob('*.php'), *ROOT.rglob('*.js')]):
        relative = path.relative_to(ROOT).as_posix()
        if relative.startswith(SKIPPED):
            continue
        for name in re.findall(r'(?<![\w-])ph-[a-z](?:[a-z0-9-]*[a-z0-9])?', path.read_text(encoding='utf-8')):
            if name not in NOT_ICONS:
                names.setdefault(name, relative)
    return names


def check():
    css = CSS_FILE.read_text(encoding='utf-8') if CSS_FILE.is_file() else ''
    built = set(re.findall(r'\.ph\.(ph-[a-z0-9-]+):before', css))
    used = used_icons()
    for name in sorted(set(used) - built):
        print(f'Missing: {name} ({used[name]})')
    for font in re.findall(r'url\("(fonts/[^"]+)"\)', css):
        if not (CSS_FILE.parent / font).is_file():
            print(f'Missing file: {font}')
            return 1
    if set(used) - built:
        print('Run: python includes/cli/build-icons.py')
        return 1
    print(f'OK: {len(used)} icons in use, all in the font.')
    return 0


def download(url):
    for attempt in range(10):
        try:
            with urllib.request.urlopen(url, timeout=20) as response:
                return response.read()
        except OSError:
            if attempt == 9:
                raise
            time.sleep(1)


def build_weight(weight, names):
    from fontTools import subset
    from fontTools.ttLib import TTFont

    css_class, family, file, sri = WEIGHTS[weight]
    css_bytes = download(f'{SOURCE}/{weight}/style.css')
    if base64.b64encode(hashlib.sha384(css_bytes).digest()).decode() != sri:
        raise SystemExit(f'{weight}/style.css does not match its SRI hash')
    codes = dict(re.findall(r'\.(ph-[a-z0-9-]+):before\s*\{\s*content:\s*"\\([0-9a-f]+)"', css_bytes.decode('utf-8')))
    unknown = sorted(set(names) - set(codes))
    if unknown:
        raise SystemExit('Not a Phosphor icon: ' + ', '.join(f'{name} ({names[name]})' for name in unknown))

    font = TTFont(BytesIO(download(f'{SOURCE}/{weight}/{file}.woff2')))
    options = subset.Options()
    options.flavor = 'woff2'
    options.layout_features = []
    options.hinting = False
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=[int(codes[name], 16) for name in names])
    subsetter.subset(font)
    missing = [name for name in names if int(codes[name], 16) not in font.getBestCmap()]
    if missing:
        raise SystemExit(f'{weight} has no glyph for: ' + ', '.join(missing))
    font.flavor = 'woff2'
    font.recalcTimestamp = False
    output = BytesIO()
    font.save(output)
    data = output.getvalue()
    font_name = f'icons-{weight}-{hashlib.sha256(data).hexdigest()[:10]}.woff2'
    rules = [
        f'@font-face {{ font-family: "{family}"; src: url("fonts/{font_name}") format("woff2"); font-weight: normal; font-style: normal; font-display: block; }}',
        f'.{css_class} {{ font-family: "{family}" !important; speak: never; font-style: normal; font-weight: normal; font-variant: normal; '
        'text-transform: none; line-height: 1; letter-spacing: 0; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }',
        *(f'.{css_class}.{name}:before {{ content: "\\{codes[name]}"; }}' for name in sorted(names)),
    ]
    return font_name, data, '\n'.join(rules)


def build():
    names = used_icons()
    with ThreadPoolExecutor() as pool:
        results = list(pool.map(lambda weight: build_weight(weight, names), WEIGHTS))
    FONT_DIR.mkdir(exist_ok=True)
    for old in FONT_DIR.glob('icons-*.woff2'):
        old.unlink()
    for font_name, data, _ in results:
        (FONT_DIR / font_name).write_bytes(data)
        print(f'{font_name}: {len(data)} bytes')
    header = '/* Phosphor Icons 2.1.1 (MIT), only the icons in use. Built by includes/cli/build-icons.py; do not edit. */'
    CSS_FILE.write_text('\n'.join([header, *(rules for _, _, rules in results)]) + '\n', encoding='utf-8', newline='\n')
    return check()


if __name__ == '__main__':
    sys.exit(check() if '--check' in sys.argv else build())
