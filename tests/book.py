"""Confere a integridade do texto nas três edições."""
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1]
book = root / "obra"
edition = json.loads((root / "obra.js").read_text(encoding="utf-8").split("=", 1)[1].strip().rstrip(";"))
pages = edition["pages"]
plain = (root / "leitura.html").read_text(encoding="utf-8")
source = sorted(book.glob("[0-9][0-9].txt"))
assert len(source) == len(edition["chapters"])
assert len(pages) % 2 == 0


def paragraphs(fragment):
    return [" ".join("".join(p.itertext()).split())
            for p in ET.fromstring(fragment).iterfind(".//{*}p")]


words = 0
with ZipFile(book / "o-lado-das-setas.epub") as epub:
    assert epub.testzip() is None
    assert epub.read("EPUB/media/capa.jpg") == (book / "capa.jpg").read_bytes()
    for n, (file, (start, label)) in enumerate(zip(source, edition["chapters"]), 1):
        title, *text = file.read_text(encoding="utf-8").strip().split("\n\n")
        text = [" ".join(p.split()) for p in text]
        assert label.endswith(title) and start % 2 == 1
        group = [html for chapter, html in pages if chapter == label]
        assert pages[start - 1][1] == group[0]
        assert paragraphs("<div>" + "".join(group) + "</div>") == text
        assert paragraphs(plain.split(f'<section id="c{n}">')[1].split("</section>")[0]
                          .replace("<h2>", "<div><h2>", 1) + "</div>") == text
        digital = paragraphs(epub.read(f"EPUB/text/ch{n+1:03}.xhtml"))
        if n == len(source):
            assert digital.pop() == edition["author"]
        assert digital == text, title
        words += len(re.findall(r"\w+(?:[-’']\w+)*", " ".join(text)))
print(f"{words} palavras em {len(pages)} páginas. Texto idêntico nas três edições.")
