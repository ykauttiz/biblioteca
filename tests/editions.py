"""Verifica navegação, metadados, repetição literal e sincronismo das edições."""
from collections import Counter
from zipfile import ZipFile
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import json
import re

ROOT = Path(__file__).resolve().parents[1]

class Reader(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids, self.links, self.scripts = [], [], []
        self.total, self.paragraphs = 0, []
        self.in_chapter = False

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if 'id' in attr:
            self.ids.append(attr['id'])
        if tag == 'html':
            self.total = int(attr['data-pages'])
        if tag == 'a' and attr['href'].startswith('#'):
            self.links.append(attr['href'][1:])
        if tag == 'script' and 'src' in attr:
            self.scripts.append(attr['src'])
        if tag == 'section':
            self.in_chapter = True
            self.paragraphs.append(0)
        if tag == 'p' and self.in_chapter:
            self.paragraphs[-1] += 1

    def handle_endtag(self, tag):
        if tag == 'section':
            self.in_chapter = False

for js, html in [('obra/obra.js','leitura.html'), ('ensaio/obra.js','ensaio/index.html')]:
    edition = json.loads((ROOT/js).read_text().split('=',1)[1].strip().rstrip(';'))
    source = (ROOT/html).read_text()
    # A folha de rosto abre o EPUB antes das entradas do sumário.
    archive, = (ROOT / js).parent.glob("*.epub")
    with ZipFile(archive) as epub:
        nav = ET.fromstring(epub.read("EPUB/nav.xhtml"))
        links = nav.findall(".//{*}nav[@id='toc']//{*}a")
        assert ["".join(a.itertext()) for a in links] == [edition["title"]] + [
            title for _, title in edition["chapters"]
        ]
        for i, link in enumerate(links, 1):
            path = link.get("href").split("#")[0]
            assert path == f"text/ch{i:03}.xhtml" and "EPUB/" + path in epub.namelist()
    ranges = re.findall(r'<a href="#c(\d+)">[^<]+<small class="folios">(\d+)–(\d+)</small>', source)
    starts = [n for n, _ in edition["chapters"]] + [len(edition["pages"]) + 1]
    assert starts[0] == 1 and all(a < b for a, b in zip(starts, starts[1:]))
    assert ranges == [(str(i), str(a), str(b - 1)) for i, (a, b) in enumerate(zip(starts, starts[1:]), 1)]
    reader = Reader()
    reader.feed(source)
    counts = json.loads(re.search(r'<script id="page-counts" type="application/json">(.*?)</script>',source)[1])
    assert reader.total == len(edition['pages']) == len(counts)
    assert reader.total % 2 == 0
    assert len(reader.ids) == len(set(reader.ids))
    assert set(reader.links) <= set(reader.ids)
    assert not any('obra.js' in script for script in reader.scripts)
    assert counts == [page.count('<p>') for _,page in edition['pages']]
    assert min(counts) > 0
    starts = [n-1 for n,_ in edition['chapters']] + [len(counts)]
    assert reader.paragraphs == [sum(counts[a:b]) for a,b in zip(starts,starts[1:])]
    print(edition['title'],reader.total,'páginas e',len(reader.paragraphs),'seções')

data = json.loads((ROOT/'ensaio/paginas.json').read_text())
assert [i for i,p in enumerate(data,1) if p.get('topic')] == [n for n,_ in edition['topics']]
assert all(urlsplit(p['source']).scheme == 'https' and urlsplit(p['source']).hostname for p in data)
assert len(data) == len({p['title'].casefold().strip() for p in data})
paragraphs = Counter(' '.join(p.casefold().split()) for item in data for p in item['text'].split('\n\n') if len(p.split())>=25)
repeated = [p[:80] for p,c in paragraphs.items() if c>1]
assert not repeated, repeated
print('Sem parágrafos integrais repetidos com 25 palavras ou mais.')

# Os três formatos usam a mesma numeração. Uma referência por página também
# precisa levar à passagem certa se o leitor estiver com o JavaScript desligado.
class SourceList(HTMLParser):
    def __init__(self):
        super().__init__()
        self.references = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "li":
            self.references.append([int(attrs["data-page"])])
        if tag == "a" and self.references and len(self.references[-1]) < 3:
            self.references[-1].append(attrs["href"])

guide = SourceList()
guide.feed((ROOT / "ensaio/fontes.html").read_text())
assert guide.references == [[n, f"index.html#p{n}", p["source"]] for n,p in enumerate(data,1)]
articles = json.loads((ROOT / "ensaio/artigos.json").read_text())
assert set(articles) == {p["source"] for p in data if urlsplit(p["source"]).hostname == "pubmed.ncbi.nlm.nih.gov"}
assert all(title.strip() and not title.isdecimal() for title in articles.values())
print(len(guide.references), "ligações para o ensaio e",len(articles),"títulos do PubMed.")
