"""Check that every local HTML dependency is present in the offline manifest."""
import json,re
from pathlib import Path
from html.parser import HTMLParser
root=Path(__file__).resolve().parents[1]
files=set(json.loads(re.search(r"const FILES=(\[.*?\]);",(root/"sw.js").read_text(),re.S).group(1)))
class Assets(HTMLParser):
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        value=attrs.get("src") if tag in ("script","img") else attrs.get("href") if tag=="link" else None
        if value and not value.startswith(("#","http:","https:","data:","//")):
            full=(root/Path(name).parent/value).resolve().relative_to(root).as_posix()
            assert full in files, f"Missing offline asset: {value}"
for name in ("index.html","leitura.html","ensaio/index.html","ensaio/fontes.html"):
    Assets().feed((root/name).read_text())
for css in [p for p in files if p.split("?")[0].endswith(".css")]:
    path=root/css.split("?")[0]
    for asset in re.findall(r"url\(\s*[\x27\x22]?([^\x27\x22)]+)",path.read_text()):
        if asset.startswith(("data:","https:","http:","#")): continue
        resolved=(path.parent/asset.strip().split("?")[0]).resolve().relative_to(root).as_posix()
        assert resolved in {p.split("?")[0] for p in files}, f"Missing CSS asset: {resolved}"
for name in files:
    assert (root/name.split("?")[0]).is_file(),name
print("OK — offline manifest")
