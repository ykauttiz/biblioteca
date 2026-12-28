"""Recalcula dependências das entradas e versão do cache offline."""
import json, re, hashlib
from html.parser import HTMLParser
from pathlib import Path
root = Path(__file__).resolve().parents[1]
sw = root / 'sw.js'
code = sw.read_text()
assets = {'obra/o-lado-das-setas.epub','ensaio/e-se-couber-mais.epub?v=rev2',
          'assets/author.jpg','assets/selo.png'}
class Parser(HTMLParser):
    def handle_starttag(self,tag,attrs):
        attr = dict(attrs)
        path = attr.get('src') if tag in ('script','img') else attr.get('href') if tag=='link' else None
        if path and not path.startswith(('http:', 'https:', '#', 'data:', '//')):
            assets.add((base/path).resolve().relative_to(root).as_posix())
for name in ('index.html','leitura.html','ensaio/index.html','ensaio/fontes.html'):
    assets.add(name)
    base = (root/name).parent
    Parser().feed((root/name).read_text())
for name in sorted(assets):
    path = root/name.split('?')[0]
    if path.suffix == '.css':
        for url in re.findall(r'url\(\s*["\x27]?([^"\x27)]+)',path.read_text()):
            if not url.startswith(('data:', 'http', '#')):
                assets.add((path.parent/url.strip()).resolve().relative_to(root).as_posix())
manifest = json.dumps(sorted(assets), indent=2)
digest = hashlib.sha256(manifest.encode())
for name in sorted(assets):
    digest.update((root/name.split('?')[0]).read_bytes())
code = re.sub(r'const FILES=\[.*?\];','const FILES='+manifest+';',code,flags=re.S)
sw.write_text(re.sub(r'const CACHE = ".*?";',f'const CACHE = "biblioteca-offline-{digest.hexdigest()[:16]}";',code))
