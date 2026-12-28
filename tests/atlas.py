"""Exploração sem alterar a posição e coleção completa em telas estreitas."""
from browser_wait import wait_until
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

url = (Path(__file__).resolve().parents[1] / 'index.html').as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for w,h in [(320,568), (1280,800)]:
        page = browser.new_page(viewport=dict(width=w,height=h), reduced_motion="reduce")
        errors = []
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.goto(url)
        page.click("#volume")
        page.click("#mark")
        page.click("#index-open")
        page.click("#atlas-open")
        page.select_option("#stops", "9")
        expect(page.locator("#glimpse h2")).to_have_text("Seis estrelas")
        page.click("#later")
        assert page.evaluate("position === 1 && bookmark === 1")
        assert page.locator("#atlas").evaluate("el=>el.scrollWidth<=el.clientWidth")
        page.click("#stay")
        expect(page.locator("#page-index")).not_to_be_visible()
        page.keyboard.press("v")
        expect(page.locator("#route")).to_have_value("1")
        page.focus("#route")
        page.keyboard.press("End")
        page.click("#go")
        wait_until(page, "pair(position).includes(leaves.length)")
        assert page.evaluate("bookmark === 1")
        page.click(".back")
        page.click("#desk-open")
        page.click('[data-desk-tab="clues"]')
        page.click("#new-clues")
        assert page.evaluate("""() => {
          if (new Set(catalogue).size !== totalClues || !catalogue.every(Boolean)) return false;
          for (let i=0;i<totalClues;i++) {
            const size=found.size;
            document.querySelectorAll('.spine').forEach(el=>el.click());
            if (found.size === totalClues) return moreClues.disabled;
            if (found.size === size) return false;
            moreClues.click();
          }
          return false;
        }""")
        assert not errors, errors
        page.close()
    browser.close()
print("OK — mapa, fita e pistas")
