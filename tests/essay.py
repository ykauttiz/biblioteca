"""Confere todas as páginas, o EPUB, a retomada e a separação entre livros."""
import json
import os
from pathlib import Path
from zipfile import ZipFile
import xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
book = root / 'ensaio'
data = json.loads((book/'paginas.json').read_text(encoding='utf-8'))
assert len(data) == len(set(p['title'] for p in data)) == len(set(p['text'] for p in data)) >= 1000
import re
from html import unescape
edition = json.loads((book/'obra.js').read_text(encoding='utf-8').split('=',1)[1].strip().rstrip(';'))
assert len(edition["pages"]) == len(data)
assert [n for n,_ in edition["chapters"]] == list(range(1,len(data)+1,10))
for page, (_, source) in zip(data,edition["pages"]):
    text=' '.join(unescape(p) for p in re.findall(r'<p>(.*?)</p>',source,re.S))
    assert text.split() == page['text'].split(), page['title']
    assert page["source"] in unescape(source)
with ZipFile(book/'e-se-couber-mais.epub') as epub:
    assert epub.testzip() is None
    parts = [ET.fromstring(epub.read(f'EPUB/text/ch{i:03}.xhtml')) for i in range(2,2+len(data)//10)]
    text = ' '.join(' '.join(x.itertext()) for x in parts)
    normal = ' '.join(text.split())
    assert sum(len(list(x.iterfind('.//{*}img'))) for x in parts) == 7
    for entry in data:
        assert ' '.join(entry['text'].split()) in normal, entry['title']
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for w,h in [(320,568),(844,390),(1280,800)]:
        t=b.new_page(viewport=dict(width=w,height=h),reduced_motion="reduce")
        errors = []
        t.on("pageerror", lambda e: errors.append(e.message))
        t.set_default_timeout(12000)
        t.goto((root/'index.html').as_uri())
        t.wait_for_selector('main.ready')
        def open_book(selector, count, page):
            t.click(selector)
            t.wait_for_function(f'reader.open && !opening && !motion && last==={count+1} && focusPage==={page}')
        def close_book():
            t.click('#reader .back')
            t.wait_for_function('!reader.open && !closing')
        open_book('#essay',len(data),1)
        t.click('#index-open')
        t.fill('#folio','15')
        t.press('#folio','Enter')
        t.wait_for_function('!motion && focusPage===15')
        t.click('#mark')
        t.click('#pages figure img')
        expect(t.locator('#diagramZoom')).to_be_visible()
        t.keyboard.press('Escape')
        expect(t.locator('#diagramZoom')).to_be_hidden()
        assert t.evaluate('reader.open && focusPage===15')
        close_book()
        open_book('#volume',108,1)
        assert t.evaluate('bookmark===0')
        close_book()
        open_book('#essay',len(data),15)
        close_book()
        t.click('#desk-open')
        t.click('[data-desk-tab="notes"]')
        t.fill('#desk-note','Notas do ensaio')
        t.select_option('#desk-book','setas')
        expect(t.locator('#desk-note')).to_have_value('')
        t.select_option('#desk-book','ensaio')
        expect(t.locator('#desk-note')).to_have_value('Notas do ensaio')
        t.goto((book/'index.html').as_uri()+'#p15')
        texts=t.locator('.passage').evaluate_all("nodes=>nodes.map(a=>Array.from(a.querySelectorAll('p'),p=>p.textContent).join(' '))")
        assert [' '.join(a.split()) for a in texts]==[' '.join(p['text'].split()) for p in data]
        assert t.locator('.source a').evaluate_all('nodes=>nodes.map(a=>a.getAttribute("href"))') == [p['source'] for p in data]
        assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
        t.fill("#find-text",data[14]["title"])
        t.locator(".hits a").first.click()
        assert t.evaluate("document.querySelector(location.hash).closest('.passage').id") == "p15"
        for n, name in [(562, "sabado"), (679, "canecas"), (722, "hotel")]:
            picture = t.locator(f"#p{n} img")
            expect(picture).to_have_attribute("src", name+".png")
            assert picture.evaluate("img=>img.naturalWidth>0")
        t.locator('#p15 img').evaluate("img=>img.scrollIntoView({block:'start'})")
        t.wait_for_function("document.querySelector('#reading-bookmark').getAttribute('aria-label').includes('15')")
        t.click('#p15 img')
        expect(t.locator('#diagramZoom')).to_be_visible()
        t.click('#diagramZoom button')
        t.goto((root/'index.html').as_uri()+f'?pagina={len(data)}&edicao=ensaio-2026-12')
        t.wait_for_function(f'reader.open && !opening && !motion && focusPage==={len(data)}', timeout=14000)
        assert not errors, errors
        t.close()
        print(w,h,'OK')
    legacy=b.new_page(reduced_motion="reduce")
    for width in (320, 1280):
        guide = b.new_page(viewport=dict(width=width, height=700))
        guide.goto((book/"fontes.html").as_uri())
        rows = guide.locator("li").evaluate_all("""rows=>rows.map(row=>[
            row.firstElementChild.getAttribute("href"), row.lastElementChild.getAttribute("href"),
            row.firstElementChild.textContent.trim()])""")
        assert rows == [[f"index.html#p{n}", p["source"], f"Pág. {n} {p['title']}"]
                        for n,p in enumerate(data,1)]
        assert guide.evaluate("document.body.scrollWidth <= innerWidth")
        for query in ("22023566", "future self-continuity"):
            guide.fill("#query", query)
            expect(guide.locator("li:visible a").last).to_have_attribute("href", "https://pubmed.ncbi.nlm.nih.gov/22023566/")
        guide.fill("#query", "duvida")
        assert guide.locator("li:visible").count() > 0
        guide.fill("#query", f"{len(data)} " + data[-1]["source"].split("/")[2])
        expect(guide.locator("li:visible")).to_have_attribute("data-page",str(len(data)))
        guide.fill("#query", "nenhumresultado000")
        expect(guide.locator("output")).to_have_text("Nenhuma página encontrada")
        guide.click("button")
        expect(guide.locator("li:visible")).to_have_count(len(data))
        guide.close()
    legacy.add_init_script("""localStorage.setItem("ensaio-v1-last","15"); localStorage.setItem("ensaio-v1-size","24"); localStorage.setItem("ensaio-v1-mark","17");""")
    legacy.goto((book/"index.html").as_uri())
    expect(legacy.locator("#reading-resume")).to_be_visible()
    expect(legacy.locator("#reading-fita")).to_contain_text("17")
    legacy.click("#reading-resume")
    legacy.wait_for_function("Math.abs(document.querySelector('#p15 p').getBoundingClientRect().top-document.querySelector('.reading-bar').offsetHeight-12)<35")
    assert legacy.evaluate("document.documentElement.style.getPropertyValue('--reading-size')")=="24px"
    b.close()
