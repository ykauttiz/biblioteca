"""Continuous reader: themes, typography, persistence and mobile overflow."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto((ROOT / "leitura.html").as_uri())
    expect(page.locator("#reading-theme")).to_have_text("Escuro")
    expect(page.locator("#reading-resume")).to_be_hidden()
    page.click("#reading-theme")
    expect(page.locator("html")).to_have_attribute("data-reading-theme", "paper")
    page.click(".reading-actions .primary")
    page.wait_for_function("document.querySelector('#reading-resume').hidden === false")
    page.click("#reading-larger")
    page.wait_for_function("document.documentElement.style.getPropertyValue('--reading-size') === '22px'")
    page.wait_for_timeout(400)
    page.reload()
    expect(page.locator("#reading-theme")).to_have_text("Papel")
    expect(page.locator("#reading-resume")).to_be_visible()
    page.set_viewport_size({"width": 320, "height": 640})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    browser.close()
print("OK — continuous reader")
