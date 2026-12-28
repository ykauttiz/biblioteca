"""Continuous reader: themes, typography, persistence and mobile overflow."""
from browser_wait import wait_until
import os
import re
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
    # Sem botão de retomada: a página abre sempre no começo.
    expect(page.locator("#reading-resume")).to_have_count(0)
    expect(page.locator(".reading-actions a")).to_have_count(2)
    expect(page.locator(".reading-actions button")).to_have_count(0)
    page.click("#reading-theme")
    expect(page.locator("html")).to_have_attribute("data-reading-theme", "paper")
    page.click(".reading-actions .primary")
    expect(page).to_have_url(re.compile(r"#c1$"))
    page.click("#reading-larger")
    wait_until(page, "document.documentElement.style.getPropertyValue('--reading-size') === '22px'")
    page.wait_for_timeout(400)
    page.reload()
    expect(page.locator("#reading-theme")).to_have_text("Papel")
    expect(page.locator("#reading-resume")).to_have_count(0)
    expect(page.locator("#reading-fita")).to_be_hidden()
    page.click("#reading-bookmark")
    expect(page.locator("#reading-fita")).to_be_visible()
    assert page.evaluate("JSON.parse(localStorage.getItem(\"biblioteca-settings-v1\")).size") == 105
    assert page.evaluate("JSON.parse(localStorage.getItem(\"biblioteca-settings-v1\")).paper") == "ivory"
    page.set_viewport_size({"width": 320, "height": 640})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    browser.close()
print("OK — continuous reader")
