"""Cross-engine smoke test and motion accessibility."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = getattr(pw, os.environ.get("ENGINE", "chromium")).launch()
    page = browser.new_page(viewport={"width": 1280, "height": 900}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto((ROOT / "index.html").as_uri())
    page.wait_for_selector("main.ready")
    expect(page.locator(".shelf-glimmer")).to_be_hidden()
    expect(page.locator("#feature-read")).to_be_visible()
    expect(page.locator("#feature-stats")).to_have_text(page.evaluate("edition.chapters.length + ' capítulos · ' + edition.pages.length + ' páginas'"))
    page.click("#feature-read")
    expect(page.locator("#reader")).to_be_visible()
    page.wait_for_function("!opening && !motion")
    page.click("#next")
    page.wait_for_function("!motion")
    page.click("#index-open")
    page.click("#desk-from-reader")
    page.fill("#desk-query", "onibus")
    expect(page.locator("#desk-results article").first).to_be_visible()
    assert not errors, errors
    browser.close()
print("OK — cross-engine reader and reduced motion")
