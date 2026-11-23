"""Bundle the admin prototype into one self-contained HTML file.

    python3 admin-prototype/build.py              # dist/admin.html, a full document
    python3 admin-prototype/build.py --fragment   # no <html>/<head> wrapper, for artifact publishing

Logos come from the site prototype so both stay on the same files.
"""
import argparse
import base64
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
IMAGES = HERE.parent / 'prototype' / 'assets' / 'images'
OUT = HERE / 'dist' / 'admin.html'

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


def inline_logo(match):
    path = IMAGES / f'{match.group(1)}.webp'
    if not path.exists():
        sys.exit(f'missing image: {path}')
    return 'src="data:image/webp;base64,' + base64.b64encode(path.read_bytes()).decode() + '"'


def build(fragment):
    page = (HERE / 'index.html').read_text(encoding='utf-8')
    for marker, name in (('/*@styles*/', 'styles.css'), ('/*@data*/', 'data.js'), ('/*@app*/', 'app.js')):
        page = page.replace(marker, (HERE / name).read_text(encoding='utf-8'))
    page = re.sub(r'src="(logo-(?:black|white))"', inline_logo, page)
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(page if fragment else DOCUMENT.format(page=page), encoding='utf-8')
    print(f'{OUT.relative_to(HERE.parent)} · {OUT.stat().st_size // 1024} KB')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--fragment', action='store_true')
    build(parser.parse_args().fragment)
