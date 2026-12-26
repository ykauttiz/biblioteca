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
    assert sum(len(list(x.iterfind('.//{*}img'))) for x in parts) == 8
    for entry in data:
        assert ' '.join(entry['text'].split()) in normal, entry['title']
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for w,h in [(320,568),(844,390),(1280,800)]:
        t=b.new_page(viewport=dict(width=w,height=h),reduced_motion="reduce")
        errors=[]
        t.on("pageerror",lambda e:errors.append(str(e)))
        t.set_default_timeout(5000)
        t.goto((root/'index.html').as_uri())
        t.click('#essay')
        assert t.locator('article').count()==len(data)
        texts=t.locator('article').evaluate_all("all=>all.map(a=>Array.from(a.querySelectorAll('p:not(.signature)'),p=>p.textContent).join(' '))")
        assert [' '.join(a.split()) for a in texts]==[' '.join(p['text'].split()) for p in data]
        t.click('#start')
        t.click('#next')
        t.click('#pin')
        t.click('#toc')
        t.fill('#query','maquina das duas camas')
        t.locator('#matches a').first.click()
        expect(t.locator('#num')).to_have_value('251')
        t.fill('#num','300')
        t.press('#num','Enter')
        expect(t.locator('#p300')).to_be_visible()
        t.click('#next')
        t.click('#saved')
        expect(t.locator('#num')).to_have_value('2')
        t.click('#settings')
        t.check('#night')
        t.check('#flow')
        t.keyboard.press('Escape')
        t.keyboard.press('ArrowRight')
        expect(t.locator('#num')).to_have_value('3')
        assert t.evaluate('document.documentElement.scrollWidth <= innerWidth')
        t.reload()
        expect(t.locator('#num')).to_have_value('3')
        assert not errors,errors
        t.close()
    b.close()
print("OK — 300 páginas, oito desenhos e três formatos de tela")
