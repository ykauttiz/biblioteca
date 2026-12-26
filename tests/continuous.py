"""Continuous reader: themes, typography, persistence and mobile overflow."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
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
    page.evaluate("""() => { const p=document.querySelectorAll("#plain-reader section")[2].querySelector("p"); localStorage.setItem("biblioteca-shared-position-v1",JSON.stringify({source:"interactive",anchor:p.textContent.trim().slice(0,180),updated:Date.now()})); }""")
    page.goto((ROOT / "leitura.html").as_uri())
    page.click("#reading-resume")
    page.wait_for_function("""() => Math.abs(document.querySelectorAll("#plain-reader section")[2].querySelector("p").getBoundingClientRect().top-document.querySelector(".reading-bar").offsetHeight-12)<30""")
    assert page.evaluate("JSON.parse(localStorage.getItem(\"biblioteca-settings-v1\")).size") == 105
    assert page.evaluate("JSON.parse(localStorage.getItem(\"biblioteca-settings-v1\")).paper") == "ivory"
    page.set_viewport_size({"width": 320, "height": 640})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    browser.close()
print("OK — continuous reader")
