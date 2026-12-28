"""Cross-engine smoke test and motion accessibility."""
from browser_wait import wait_until
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = getattr(pw, os.environ.get("ENGINE", "chromium")).launch(executable_path=os.getenv("BROWSER_BIN"))
    page = browser.new_page(viewport={"width": 1280, "height": 900}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto((ROOT / "index.html").as_uri())
    page.wait_for_selector("main.ready")
    expect(page.locator(".shelf-glimmer")).to_be_hidden()
    wait_until(page, "Array.from(document.querySelectorAll(\x27.set\x27)).every(s => s.children.length > 0)")
    assert page.evaluate("Array.from(document.querySelectorAll(\x27.set .spine\x27)).every(s => s.getBoundingClientRect().height > 20)")
    page.click("#volume")
    expect(page.locator("#reader")).to_be_visible()
    wait_until(page, "!opening && !motion")
    page.click("#next")
    wait_until(page, "!motion")
    page.click("#index-open")
    page.click("#desk-from-reader")
    page.fill("#desk-query", "onibus")
    expect(page.locator("#desk-results article").first).to_be_visible()
    assert not errors, errors
    browser.close()
print("OK — cross-engine reader and reduced motion")
