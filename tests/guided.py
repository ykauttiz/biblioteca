"""Testa o guia, a troca de capítulos e a fita na última página."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width, height in ((320, 568), (390, 844), (844, 390), (1280, 760)):
        tab = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
        errors = []
        tab.on("pageerror", lambda e: errors.append(str(e)))
        tab.goto((ROOT / "leitura.html").as_uri())
        tab.click("#reading-guide")
        expect(tab.locator("section:first-of-type p:first-of-type")).to_have_class("guide-current")
        tab.keyboard.press("ArrowRight")
        expect(tab.locator(".guide-current")).to_have_count(1)
        tab.evaluate("document.querySelector('#c2 p').click()")
        expect(tab.locator("#c2 p").first).to_have_class("guide-current")
        tab.keyboard.press("ArrowLeft")
        expect(tab.locator("#c1 p").last).to_have_class("guide-current")
        tab.evaluate("document.querySelector('section:last-of-type p:last-of-type').click()")
        expect(tab.locator("#reading-bookmark")).to_have_attribute("aria-label", "Marcar página 108 no livro")
        tab.click("#reading-bookmark")
        expect(tab.locator("#reading-bookmark")).to_have_attribute("aria-pressed", "true")
        assert tab.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert tab.evaluate("document.querySelector('.guide-current').getBoundingClientRect().top >= document.querySelector('.reading-bar').offsetHeight")
        tab.keyboard.press("Escape")
        expect(tab.locator("#guide-dock")).to_be_hidden()
        expect(tab.locator(".guide-current")).to_have_count(0)
        assert not errors, errors
        tab.close()
    browser.close()
print("OK — guia de leitura e fita compartilhada")
