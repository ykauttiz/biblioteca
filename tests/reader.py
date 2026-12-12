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
        expect(page.locator("#loader")).to_have_count(0, timeout=12000)
        expect(page.locator(".shelf")).to_have_count(3)
        expect(page.locator("#openBook")).to_have_count(0)
        for row in page.locator(".shelf").all():
            spine=row.locator(".spine").first
            spine.click()
            expect(spine.locator("strong")).to_have_text("?")
            expect(page.locator("#mystery")).to_contain_text("Em breve")
            expect(page.locator("#reader")).not_to_be_visible()
        # Distinct hints at every position and a strictly local shake.
        assert page.evaluate("""() => {
            const spines = [...document.querySelectorAll('.spine')]
            const hints = spines.map(node => {
                node.click()
                return document.querySelector('#mystery span').textContent
            })
            return new Set(hints).size === spines.length &&
                tremors.every(a=>a.effect.target.closest('.shelf')===spines.at(-1).closest('.shelf'))
        }""")
        page.click("#signature")
        expect(page.locator("#author")).to_be_visible()
        page.keyboard.press("Escape")
        page.click("#about")
        page.click(".close")
        page.click("#sound")
        page.tap("#volume") if w < 500 else page.click("#volume")
        counter = page.locator("output")
        first = "1 – 2 / 6" if w == 1280 else "1 / 6"
        second = "3 – 4 / 6" if w == 1280 else "2 / 6"
        expect(counter).to_have_text(first)
        box=page.locator("#pages").bounding_box()
        for x,y in [(.5,-.02),(.89,1.03)]:
            page.mouse.click(box["x"]+x*box["width"],box["y"]+y*box["height"])
        assert page.locator("#pages").get_attribute("aria-busy") is None
        expect(counter).to_have_text(first)
        # A normal tap can turn the sheet even away from the edge.
        page.mouse.click(box["x"]+.68*box["width"],box["y"]+.55*box["height"])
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
            # Drag from inside the text, not just the margin.
            box=page.locator("#pages").bounding_box()
            y=box["y"]+box["height"]*.82
            page.mouse.move(box["x"]+box["width"]*.37,y)
            page.mouse.down()
            page.mouse.move(box["x"]+box["width"]*.87,y-40,steps=8)
            page.mouse.up()
            expect(counter).to_have_text(first)
        # Cover and back cover must always settle on a whole sheet.
        if w in (390,1280):
            for direction, label in [("prev","Capa"),("next","Fim"),("prev","Capa")]:
                for _ in range(10):
                    if counter.inner_text()==label: break
                    page.evaluate("""dir=>{for(let i=0;i<18;i++) document.querySelector('#'+dir).click()}""",direction)
                    page.wait_for_selector("#pages:not([aria-busy])")
                expect(counter).to_have_text(label)
                expect(page.locator("#pages .face")).to_have_count(1)
                expect(page.locator("#pages .board")).to_be_visible()
                assert page.locator("#pages .board").evaluate("el=>getComputedStyle(el).transform")=="none"
        page.keyboard.press("Escape")
        expect(page.locator("#reader")).not_to_be_visible()
        assert not errors, errors
        print(w, h, "OK", flush=True)
        page.close()
    browser.close()
