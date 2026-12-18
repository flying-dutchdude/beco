"""Builds index.html from src/app.html, src/data.js, src/app.js and the assets in src/.
Usage: python3 src/build.py  (run from the repo root)."""
import json, pathlib
R = pathlib.Path(__file__).resolve().parent
html = (R / 'app.html').read_text()
js = (R / 'data.js').read_text() + '\n' + (R / 'app.js').read_text()
rep = {
    '__FONT__': (R / 'font.txt').read_text().strip(),
    '__LOGO_FULL__': (R / 'logo_full.txt').read_text().strip(),
    '__LOGO_APP__': (R / 'logo_app.txt').read_text().strip(),
    '__GEO__': (R / 'geo.json').read_text().strip(),
    '__APP_JS__': js,
}
for k, v in rep.items():
    html = html.replace(k, v)
(R.parent / 'index.html').write_text(html)
print('index.html', len(html))
