"""Print an nginx Content-Security-Policy header that allows only the page's own inline scripts."""
import base64
import hashlib
import pathlib
import re
import sys

SCRIPT = re.compile(r'<script>(.*?)</script>', re.DOTALL)


def script_hashes(html):
    for body in SCRIPT.findall(html):
        digest = hashlib.sha256(body.encode('utf-8')).digest()
        yield f"'sha256-{base64.b64encode(digest).decode()}'"


def policy(html):
    hashes = ' '.join(script_hashes(html))
    if not hashes:
        sys.exit('no inline script found; the page layout changed')
    return '; '.join([
        "default-src 'none'",
        f'script-src {hashes}',
        "style-src 'unsafe-inline' https://fonts.googleapis.com",
        'font-src https://fonts.gstatic.com',
        "img-src 'self' data:",
        "base-uri 'none'",
        "form-action 'none'",
        "frame-ancestors 'none'",
    ])


if __name__ == '__main__':
    html = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8')
    print(f'add_header Content-Security-Policy "{policy(html)}" always;')
