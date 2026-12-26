"""Confere as 300 páginas, o EPUB, a retomada e a separação entre livros."""
import json
import os
from pathlib import Path
from zipfile import ZipFile
import xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
book = root / 'ensaio'
data = json.loads((book/'paginas.json').read_text(encoding='utf-8'))
assert len(data) == len(set(p['title'] for p in data)) == len(set(p['text'] for p in data)) == 300
with ZipFile(book/'e-se-couber-mais.epub') as epub:
    assert epub.testzip() is None
    parts = [ET.fromstring(epub.read(f'EPUB/text/ch{i:03}.xhtml')) for i in range(2,32)]
    text = ' '.join(' '.join(x.itertext()) for x in parts)
    normal = ' '.join(text.split())
    assert sum(len(list(x.iterfind('.//{*}img'))) for x in parts) == 4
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
        open_book('#essay',300,1)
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
        open_book('#essay',300,15)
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
        t.click('#p15 img')
        expect(t.locator('#diagramZoom')).to_be_visible()
        t.click('#diagramZoom button')
        t.goto((root/'index.html').as_uri()+'?pagina=300&edicao=ensaio-2026-12')
        t.wait_for_function('reader.open && !opening && !motion && focusPage===300', timeout=14000)
        assert not errors, errors
        t.close()
        print(w,h,'OK')
    legacy=b.new_page(reduced_motion="reduce")
    legacy.add_init_script("""localStorage.setItem("ensaio-v1-last","15"); localStorage.setItem("ensaio-v1-size","24"); localStorage.setItem("ensaio-v1-mark","17");""")
    legacy.goto((book/"index.html").as_uri())
    expect(legacy.locator("#reading-resume")).to_be_visible()
    expect(legacy.locator("#reading-fita")).to_contain_text("17")
    legacy.click("#reading-resume")
    legacy.wait_for_function("Math.abs(document.querySelector('#p15 p').getBoundingClientRect().top-document.querySelector('.reading-bar').offsetHeight-12)<35")
    assert legacy.evaluate("document.documentElement.style.getPropertyValue('--reading-size')")=="24px"
    b.close()
