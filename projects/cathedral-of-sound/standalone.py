"""Make an offline, single-file edition. Python 3 with the standard library suffices."""
from pathlib import Path
from re import sub

root = Path(__file__).resolve().parent
page = (root / 'index.html').read_text(encoding='utf8')
page = page.replace('<html lang="en">', '<html lang="en" data-standalone>')
page = sub(
    r'<link rel="stylesheet" href="([^"]+)"\s*/?>',
    lambda m: '<style>\n' + (root / m[1]).read_text(encoding='utf8') + '\n</style>',
    page,
)
page = sub(
    r'<script src="([^"]+)"></script>',
    lambda m: '<script>\n' + (root / m[1]).read_text(encoding='utf8') + '\n</script>',
    page,
)
assert 'src="src/' not in page and 'href="src/' not in page
(root / 'Cathedral-of-Sound.html').write_text(page, encoding='utf8')
