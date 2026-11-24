"""Bundle the prototype into one self-contained HTML file.

Styles, script and photos are inlined so the page can be opened from disk,
sent over WhatsApp, or published as a Claude artifact.

    python3 prototype/build.py              # dist/ghazaly.html, a full document
    python3 prototype/build.py --fragment   # no <html>/<head> wrapper, for artifact publishing
"""
import argparse
import base64
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
IMAGES = HERE / 'assets' / 'images'
OUT = HERE / 'dist' / 'ghazaly.html'

DOCUMENT = """<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
</head>
<body>
{page}
</body>
</html>
"""


def inline_image(match):
    path = IMAGES / f'{match.group(1)}.webp'
    if not path.exists():
        sys.exit(f'missing image: {path.relative_to(HERE)}')
    return 'data:image/webp;base64,' + base64.b64encode(path.read_bytes()).decode()


def build(fragment):
    page = (HERE / 'index.html').read_text(encoding='utf-8')
    page = page.replace('{{CSS}}', (HERE / 'styles.css').read_text(encoding='utf-8'))
    page = page.replace('{{JS}}', (HERE / 'app.js').read_text(encoding='utf-8'))
    page = re.sub(r'\{\{IMG:([a-z0-9/-]+)\}\}', inline_image, page)
    if '{{' in page:
        sys.exit('unresolved placeholder in index.html')

    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(page if fragment else DOCUMENT.format(page=page), encoding='utf-8')
    print(f'{OUT.relative_to(HERE.parent)}  {OUT.stat().st_size // 1024} KB')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--fragment', action='store_true', help='skip the html/head wrapper')
    build(parser.parse_args().fragment)
