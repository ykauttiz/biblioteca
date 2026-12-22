"""Run with python tests/reader.py after installing Playwright and Chromium."""
import os
from datetime import datetime, timezone
from pathlib import Path
import json
from playwright.sync_api import sync_playwright, expect

EDITION = json.loads((Path(__file__).resolve().parents[1] / "obra.js").read_text(encoding="utf-8").split("=", 1)[1].strip().rstrip(";"))
PAGE_COUNT = len(EDITION["pages"])

url = os.getenv("BIBLIOTECA_URL") or (Path(__file__).resolve().parents[1] / "index.html").as_uri()
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for w, h in [(1280, 800), (390, 844), (320, 568), (844, 390)]:
        page = browser.new_page(viewport={"width": w, "height": h}, has_touch=w < 500, timezone_id="Asia/Tokyo")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(6500)
        page.clock.set_fixed_time(datetime(2026, 12, 12, 14, 27, tzinfo=timezone.utc))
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
        expect(page.locator("#brasilia")).to_have_text(page.evaluate("""() =>
            new Intl.DateTimeFormat('pt-BR', {
                timeZone:'America/Sao_Paulo', hour:'2-digit', minute:'2-digit', hourCycle:'h23'
            }).format(new Date())"""))
        page.locator("main .preferences").click()
        expect(page.locator("#preferences")).to_be_visible()
        page.locator("#pref-size").fill("155")
        page.click("text=Noturno")
        page.click("#sections button:nth-child(2)")
        page.get_by_role("button", name="Baixa", exact=True).click()
        expect(page.locator("html")).to_have_attribute("data-quality","low")
        page.click("#sections button:first-child")
        expect(page.locator("html")).to_have_attribute("data-paper", "dark")
        expect(page.locator("#options .range span").first).to_have_text("155%")
        page.keyboard.press("Escape")
        expect(page.locator("main .preferences")).to_be_focused()
        page.click("#signature")
        expect(page.locator("#author")).to_be_visible()
        page.keyboard.press("Escape")
        expect(page.locator("#about")).to_have_count(0)
        page.click("#author-name")
        expect(page.locator("#author")).to_be_visible()
        page.click(".close")
        expect(page.locator("#author-name")).to_be_focused()
        page.click("#sound")
        page.tap("#volume") if w < 500 else page.click("#volume")
        page.wait_for_function("opening && flight !== null",timeout=1500)
        counter = page.locator("output")
        first = f"1 – 2 / {PAGE_COUNT}" if w == 1280 else f"1 / {PAGE_COUNT}"
        second = f"3 – 4 / {PAGE_COUNT}" if w == 1280 else f"2 / {PAGE_COUNT}"
        expect(counter).to_have_text(first)
        page.click("#index-open")
        expect(page.locator("#index-links button")).to_have_count(len(EDITION["chapters"]))
        page.locator("#index-links button").nth(4).click()
        expect(counter).to_contain_text(str(EDITION["chapters"][4][0]))
        page.click("#index-open")
        page.locator("#index-links button").first.click()
        expect(counter).to_have_text(first)
        page.locator("#reader .preferences").click()
        expect(page.locator("#preferences")).to_be_visible()
        expect(page.locator("#pref-size")).to_have_value("155")
        page.click("#sections button:last-child")
        page.locator("#pref-music").fill("25")
        page.keyboard.press("Escape")
        expect(page.locator("#reader")).to_be_visible()
        expect(counter).to_have_text(first)
        box=page.locator("#pages").bounding_box()
        for x,y in [(.5,-.02),(.89,1.03)]:
            page.mouse.click(box["x"]+x*box["width"],box["y"]+y*box["height"])
        assert page.locator("#pages").get_attribute("aria-busy") is None
        expect(counter).to_have_text(first)
        # A normal tap can turn the sheet even away from the edge.
        page.mouse.click(box["x"]+.68*box["width"],box["y"]+.55*box["height"])
        expect(counter).to_have_text(second)
        before = page.locator("#next").bounding_box()
        page.click("#mark")
        after = page.locator("#next").bounding_box()
        assert abs(before["x"] - after["x"]) < 1, (before, after)
        expect(page.locator("#pages .page-ribbon")).to_have_count(1)
        page.click("#restart")
        expect(counter).to_have_text("Capa")
        expect(page.locator("#pages .page-ribbon")).to_have_count(0)
        page.click(".back")
        page.click("#volume")
        expect(counter).to_have_text(second)
        expect(page.locator("#pages .page-ribbon")).to_have_count(1)
        if w == 1280:
            page.click("#focus-toggle")
            expect(page.locator("#focus-toggle")).to_have_attribute("aria-pressed", "true")
            expect(page.locator("#reader")).to_have_class("focused quiet")
            page.keyboard.press("Escape")
            expect(page.locator("#reader")).to_be_visible()
            expect(page.locator("#focus-toggle")).to_have_attribute("aria-pressed", "false")
        page.keyboard.press("ArrowLeft")
        expect(counter).to_have_text(first)
        if w in (1280,390):
            # Stress repeated actions without waiting between clicks.
            page.evaluate("""for (let n=0;n<15;n++) document.querySelector('#next').click()""")
            expect(counter).to_have_text(f"5 – 6 / {PAGE_COUNT}" if w==1280 else f"3 / {PAGE_COUNT}")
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
                page.click("#index-open")
                page.fill("#folio",str(PAGE_COUNT) if label=="Fim" else "1")
                page.click("#jump button")
                page.wait_for_selector("#pages:not([aria-busy])")
                for _ in range(3):
                    if counter.inner_text()==label: break
                    page.evaluate("""dir=>{for(let i=0;i<18;i++) document.querySelector('#'+dir).click()}""",direction)
                    page.wait_for_selector("#pages:not([aria-busy])")
                expect(counter).to_have_text(label)
                expect(page.locator("#pages .face")).to_have_count(1)
                expect(page.locator("#pages .board")).to_be_visible()
                assert page.locator("#pages .board").evaluate("el=>getComputedStyle(el).transform")=="none"
        page.keyboard.press("Escape")
        expect(page.locator("#reader")).not_to_be_visible()
        page.reload()
        page.locator("#skip").click()
        expect(page.locator("#loader")).to_have_count(0)
        page.locator("main .preferences").click()
        expect(page.locator("#pref-size")).to_have_value("155")
        page.click("#sections button:last-child")
        expect(page.locator("#pref-music")).to_have_value("25")
        page.locator("#defaults").click()
        expect(page.locator("#pref-music")).to_have_value("32")
        page.click("#sections button:first-child")
        expect(page.locator("#pref-size")).to_have_value("100")
        assert not errors, errors
        print(w, h, "OK", flush=True)
        page.close()
    phone = browser.new_page(viewport={"width": 360, "height": 800}, has_touch=True, is_mobile=True)
    phone.goto(url)
    phone.tap("#skip")
    expect(phone.locator("#loader")).to_have_count(0)
    phone.tap("#volume")
    expect(phone.locator("output")).to_have_text(f"1 / {PAGE_COUNT}")
    cdp = phone.context.new_cdp_session(phone)
    box = phone.locator("#pages").bounding_box()
    x, y = box["x"] + box["width"] * .84, box["y"] + box["height"] * .67
    def touch(kind, dx=0, dy=0):
        points = [] if kind in ("touchCancel", "touchEnd") else [{"x": x + dx, "y": y + dy}]
        cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": points})
    touch("touchStart")
    touch("touchMove", -32, 2)
    expect(phone.locator("#pages")).to_have_attribute("aria-busy", "true")
    expect(phone.locator("#pages .lifted")).to_have_count(1)
    assert phone.locator("#pages .flat").evaluate("el => el.style.clipPath.startsWith('polygon')")
    touch("touchCancel")
    expect(phone.locator("#pages")).not_to_have_attribute("aria-busy", "true")
    expect(phone.locator("#pages .lifted")).to_have_count(0)
    expect(phone.locator("output")).to_have_text(f"1 / {PAGE_COUNT}")
    touch("touchStart")
    touch("touchMove", -30, 1)
    touch("touchEnd")
    expect(phone.locator("#pages .lifted")).to_have_count(0)
    expect(phone.locator("output")).to_have_text(f"1 / {PAGE_COUNT}")
    touch("touchStart")
    for dx in range(13, 132, 17):
        touch("touchMove", -dx, 5)
    touch("touchEnd")
    expect(phone.locator("output")).to_have_text(f"2 / {PAGE_COUNT}")
    phone.close()
    reduced = browser.new_page(reduced_motion="reduce")
    reduced.goto(url + "?abertura=acervo")
    expect(reduced.locator("#loader")).to_have_count(0)
    reduced.locator("#volume").click()
    expect(reduced.locator("output")).to_have_text(f"1 – 2 / {PAGE_COUNT}")
    reduced.locator("#next").click()
    expect(reduced.locator("output")).to_have_text(f"3 – 4 / {PAGE_COUNT}")
    reduced.close()
    browser.close()
