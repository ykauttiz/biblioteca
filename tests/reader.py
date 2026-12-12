"""Run with python tests/reader.py after installing Playwright and Chromium."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

url = (Path(__file__).resolve().parents[1] / "index.html").as_uri()
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for w, h in [(1280, 800), (390, 844), (320, 568), (844, 390)]:
        page = browser.new_page(viewport={"width": w, "height": h}, has_touch=w < 500)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(6500)
        page.goto(url)
        if w != 1280:
            page.click("#skip")
        expect(page.locator("#loader")).to_have_count(0, timeout=7000)
        page.click("#about")
        page.click(".close")
        page.click("#sound")
        page.tap("#volume") if w < 500 else page.click("#openBook")
        counter = page.locator("output")
        first = "1 – 2 / 6" if w == 1280 else "1 / 6"
        second = "3 – 4 / 6" if w == 1280 else "2 / 6"
        expect(counter).to_have_text(first)
        page.click("#next")
        expect(counter).to_have_text(second)
        page.click("#mark")
        page.click(".back")
        page.click("#volume")
        expect(counter).to_have_text(second)
        page.keyboard.press("ArrowLeft")
        expect(counter).to_have_text(first)
        if w in (1280,390):
            # Stress repeated actions without waiting between clicks.
            page.evaluate("""for (let n=0;n<15;n++) document.querySelector('#next').click()""")
            expect(counter).to_have_text("5 – 6 / 6" if w==1280 else "3 / 6")
            page.click("#prev")
            page.click(".back")
            page.click("#volume")
            expect(counter).to_have_text(second)
            # Drag the previous page back into view.
            box=page.locator("#pages").bounding_box()
            y=box["y"]+box["height"]*.82
            page.mouse.move(box["x"]+box["width"]*.08,y)
            page.mouse.down()
            page.mouse.move(box["x"]+box["width"]*.87,y-40,steps=8)
            page.mouse.up()
            expect(counter).to_have_text(first)
        page.keyboard.press("Escape")
        expect(page.locator("#reader")).not_to_be_visible()
        assert not errors, errors
        print(w, h, "OK", flush=True)
        page.close()
    browser.close()
