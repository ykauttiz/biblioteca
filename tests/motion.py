"""Exercise text-aware navigation and interrupt both phases of the shelf return."""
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
        page.wait_for_function("!opening && !motion")
        page.keyboard.press("PageDown")
        page.wait_for_function("column(1).scrollTop > 0")
        page.evaluate("column(1).scrollTop = column(1).scrollHeight")
        page.keyboard.press("PageDown")
        page.wait_for_function("focusPage === 2 && !motion")
        page.keyboard.press("m")
        expect(page.locator("#mark")).to_have_attribute("aria-pressed", "true")
        page.keyboard.press("PageUp")
        page.wait_for_function("focusPage === 1 && !motion && column(1).scrollTop > 0")
        expect(page.locator("#mark")).to_have_attribute("aria-pressed", "false")
        page.evaluate("closeReader(); closeReader(); turn(true)")
        page.wait_for_function("closing && motion && motion.rigid && !pending")
        page.wait_for_function("closing && flight && reader.inert")
        page.set_viewport_size({"width": width, "height": 670})
        expect(page.locator("#volume")).to_be_focused()
        assert page.evaluate("!reader.inert && !closing && !flight && !motion && !reader.open")
        page.click("#volume")
        page.wait_for_function("!opening && !motion && focusPage === 2")
        page.evaluate("closeReader()")
        page.emulate_media(reduced_motion="reduce")
        expect(page.locator("#volume")).to_be_focused()
        assert not errors, errors
        print(width, "OK", flush=True)
        page.close()
    browser.close()
