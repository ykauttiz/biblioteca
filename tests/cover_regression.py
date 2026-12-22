"""Regression for board geometry, interrupted animation, native close and rapid reentry."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
EDITION = json.loads((ROOT / "obra.js").read_text(encoding="utf-8").split("=", 1)[1].strip().rstrip(";"))
COUNT = len(EDITION["pages"])
URL = os.getenv("BIBLIOTECA_URL") or (ROOT / "index.html").as_uri()

def open_book(page):
    page.click("#volume")
    expect(page.locator("output")).to_contain_text(str(COUNT))
    expect(page.locator("#pages")).not_to_have_attribute("aria-busy", "true")

def closed(page):
    expect(page.locator("#reader")).not_to_be_visible()
    expect(page.locator("#pages .face")).to_have_count(0)
    expect(page.locator("#pages .lifted")).to_have_count(0)
    expect(page.locator("#pages")).not_to_have_attribute("aria-busy", "true")
    expect(page.locator("#volume")).to_be_visible()
    assert page.evaluate("motion === null && flight === null && pointer === null && pending === null && !opening")

def jump_last(page):
    page.click("#index-open")
    page.fill("#folio", str(COUNT))
    page.click("#jump button")
    expect(page.locator("output")).to_contain_text(str(COUNT))
    page.wait_for_function("!motion && !opening && pair(position).includes(leaves.length)")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width, height in [(390,844), (320,568), (844,390), (1280,800)]:
        for reduced in ["no-preference", "reduce"]:
            page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion=reduced)
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(URL)
            if reduced != "reduce":
                page.click("#skip")
            expect(page.locator("#loader")).to_have_count(0, timeout=12000)
            # Closing during the initial lift must not leave an invisible shelf book.
            if reduced != "reduce":
                page.click("#volume")
                page.wait_for_function("opening")
                page.evaluate("closeReader()")
                closed(page)
            open_book(page)
            jump_last(page)
            page.click("#next")
            expect(page.locator("output")).to_have_text("Fim")
            board = page.locator("#pages .face.board")
            expect(board).to_have_count(1)
            expect(board.locator(".reverse-cover")).to_be_visible()
            assert board.evaluate("el => getComputedStyle(el).transform === 'none'")
            assert board.evaluate("""el => {
                const b=el.getBoundingClientRect(), p=el.parentElement.getBoundingClientRect();
                return b.width > 0 && b.height > 0 &&
                       Math.abs(b.x+b.width/2-p.x-p.width/2) < 2 &&
                       b.y >= p.y-2 && b.bottom <= p.bottom+2;
            }""")
            assert board.locator(".reverse-cover").evaluate("el => el.scrollHeight <= el.clientHeight + 2")
            page.click(".back")
            closed(page)
            open_book(page)
            # Closing while a paper turn is in flight, including queued requests.
            page.evaluate("document.querySelector('#next').click(); document.querySelector('#next').click(); closeReader()")
            closed(page)
            open_book(page)
            page.keyboard.press("Escape")
            closed(page)
            # Native dialog close path.
            open_book(page)
            page.evaluate("reader.close()")
            closed(page)
            assert not errors, errors
            page.close()
            print(width, height, reduced, "OK", flush=True)
    browser.close()
