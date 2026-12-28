"""Exercise text-aware navigation and interrupt both phases of the shelf return."""
from browser_wait import wait_until
from pathlib import Path
import os
from playwright.sync_api import sync_playwright, expect

url = (Path(__file__).resolve().parents[1] / "index.html").as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (1280, 390):
        page = browser.new_page(viewport={"width": width, "height": 800})
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.goto(url)
        page.click("#skip")
        page.wait_for_selector("main.ready")
        page.click("#volume")
        wait_until(page, "!opening && !motion")
        page.keyboard.press("PageDown")
        wait_until(page, "column(1).scrollTop > 0")
        page.evaluate("column(1).scrollTop = column(1).scrollHeight")
        page.keyboard.press("PageDown")
        wait_until(page, "focusPage === 2 && !motion")
        page.keyboard.press("m")
        expect(page.locator("#mark")).to_have_attribute("aria-pressed", "true")
        page.keyboard.press("PageUp")
        wait_until(page, "focusPage === 1 && !motion && column(1).scrollTop > 0")
        expect(page.locator("#mark")).to_have_attribute("aria-pressed", "false")
        page.evaluate("closeReader(); closeReader(); turn(true)")
        wait_until(page, "closing && motion && motion.rigid && !pending")
        wait_until(page, "closing && flight && reader.inert")
        page.set_viewport_size({"width": width, "height": 670})
        expect(page.locator("#volume")).to_be_focused()
        assert page.evaluate("!reader.inert && !closing && !flight && !motion && !reader.open")
        page.click("#volume")
        wait_until(page, "!opening && !motion && focusPage === 2")
        page.evaluate("closeReader()")
        page.emulate_media(reduced_motion="reduce")
        expect(page.locator("#volume")).to_be_focused()
        page.emulate_media(reduced_motion="no-preference")
        page.click("#essay")
        wait_until(page, "opening || motion")
        assert "ensaio/capa.jpg" in page.evaluate("getComputedStyle(document.querySelector('#pages .cover')).backgroundImage")
        wait_until(page, "reader.open && !opening && !motion && activeBook.id==='ensaio' && last===essayEdition.pages.length+1")
        page.click("#next")
        page.evaluate("turn(true); turn(false); closeReader(); closeReader()")
        wait_until(page, "!reader.open && !motion && !closing && !flight")
        expect(page.locator("#essay")).to_be_focused()
        assert page.locator("#pages .moving").count() == 0
        page.click("#volume")
        wait_until(page, "reader.open && !opening && !motion && focusPage===2 && last===109")
        assert page.evaluate("getComputedStyle(reader).getPropertyValue('--jacket').includes('obra/capa.jpg')")
        assert not errors, errors
        print(width, "OK", flush=True)
        page.close()
    browser.close()
