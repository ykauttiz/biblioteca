"""Verifica caminhos locais, âncoras e dependências sem acesso à rede."""
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
PAGES = ("index.html", "leitura.html", "ensaio/index.html", "ensaio/fontes.html")
linked = set()


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.policy = {}
        self.private = False
        self.ids = set()
        self.urls = []
        self.scripts = []
        self.path = path
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        props = dict(attrs)
        if tag == "meta" and props.get("http-equiv") == "Content-Security-Policy":
            for directive in props["content"].split(";"):
                name, *values = directive.split()
                self.policy[name] = values
        if tag == "meta" and props.get("name") == "referrer":
            self.private = props.get("content") == "no-referrer"
        if tag in ("script", "link"):
            assert self.policy, (self.path, "Política deve vir antes dos recursos")
        if tag == "script" and not props.get("src"):
            assert props.get("type") == "application/json", self.path
        if tag == "a" and props.get("target") == "_blank":
            assert {"noopener", "noreferrer"} <= set(props.get("rel", "").split()), self.path
        if key := props.get("id"):
            assert key not in self.ids, (self.path, "ID duplicado", key)
            self.ids.add(key)
        for key in ("src", "href", "poster"):
            if url := props.get(key):
                self.urls.append(url)
        if tag == "script" and props.get("src"):
            self.scripts.append(urlsplit(props["src"]).path)


pages = {ROOT / name: Page(ROOT / name) for name in PAGES}


def check(source, value):
    url = urlsplit(value)
    if url.netloc == "ykauttiz.github.io" and url.path.startswith("/biblioteca/"):
        url = url._replace(path=url.path.removeprefix("/biblioteca/") or "index.html")
        source = ROOT / "index.html"
    elif url.scheme or url.netloc:
        return
    path = (source.parent / unquote(url.path)).resolve() if url.path else source
    assert path.is_relative_to(ROOT), (source, value)
    if path.is_dir():
        if source.suffix == ".md":
            linked.add(path)
            return
        path /= "index.html"
    assert path.is_file(), (source, value)
    if path in pages and url.fragment:
        assert unquote(url.fragment) in pages[path].ids, (source, value)
    linked.add(path)


for source, page in pages.items():
    assert page.private, source
    for name in ("default-src", "base-uri", "object-src", "form-action"):
        assert page.policy.get(name) == ["'none'"], (source, name)
    for name in ("script-src", "worker-src", "connect-src", "font-src", "media-src"):
        assert page.policy.get(name) == ["'self'"], (source, name)
    for value in page.urls:
        check(source, value)

for source in (ROOT / "README.md", ROOT / "docs/README.md", ROOT / "docs/leitura.md", ROOT / "obra/README.md", ROOT / "ensaio/README.md"):
    for value in re.findall(r'(?:\]\(|(?:src|href)=")([^")\s]+)', source.read_text(encoding="utf-8")):
        check(source, value)

for period in ("manha", "tarde", "noite", "madrugada"):
    assert (ROOT / f"assets/music/{period}.mp3").stat().st_size > 0
for pattern in ("*.css", "*.js"):
    unused = set((ROOT / "src").rglob(pattern)) - linked
    assert not unused, unused

scripts = pages[ROOT / "index.html"].scripts
assert len(set(scripts)) == len(scripts)
for chain in (("storage", "preferences", "app"), ("catalogo", "app", "controls"),
              ("indice", "caderno", "atlas", "acervo")):
    order = [scripts.index(f"src/js/{name}.js") for name in chain]
    assert order == sorted(order), chain
print(f"{len(pages)} entradas e {len(linked)} destinos locais conferidos.")
