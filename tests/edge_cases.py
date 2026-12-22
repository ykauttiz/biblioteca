"""Audit stability on Chromium, Firefox or WebKit; no network needed."""
import mimetypes
import os
from pathlib import Path
import json
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

EDITION = json.loads((Path(__file__).resolve().parents[1] / "obra.js").read_text(encoding="utf-8").split("=", 1)[1].strip().rstrip(";"))
PAGE_COUNT = len(EDITION["pages"])

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://biblioteca.test/"
ENGINE = os.getenv("ENGINE", "chromium")


def serve(page, block=()):
    def handle(route):
        path = urlsplit(route.request.url).path.strip("/") or "index.html"
        candidate = (ROOT / path).resolve()
        if path in block or not candidate.is_relative_to(ROOT) or not candidate.is_file():
            return route.fulfill(status=404, body="")
        return route.fulfill(
            path=candidate, content_type=mimetypes.guess_type(path)[0] or "application/octet-stream"
        )
    page.route(BASE + "**", handle)


def load(page):
    serve(page)
    page.goto(BASE)
    expect(page.locator("#loader")).to_have_count(0)


with sync_playwright() as playwright:
    browser = getattr(playwright, ENGINE).launch(executable_path=os.getenv("BROWSER_BIN"))
    # Missing JS and disabled JS must both leave an accessible path to the sample.
    for scripts in (False, True):
        q = browser.new_page(java_script_enabled=scripts, reduced_motion="reduce", viewport={"width":320,"height":568})
        serve(q, ("app.js",) if scripts else ())
        q.goto(BASE)
        q.get_by_role("link", name="Ler em texto").click()
        expect(q.get_by_role("heading", name="O lado das setas", exact=True)).to_be_visible()
        expect(q.get_by_role("heading", name=EDITION["chapters"][-1][1], exact=True)).to_be_visible()
        q.close()

    q = browser.new_page(reduced_motion="reduce", viewport={"width":320,"height":568})
    errors = []
    q.on("pageerror", lambda e: errors.append(str(e)))
    q.add_init_script("""(() => {
      let audioStarts = 0;
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (Audio) {
        const oscillator = Audio.prototype.createOscillator;
        Audio.prototype.createOscillator = function () { audioStarts++; return oscillator.call(this); };
      }
      window.audioStarts = () => audioStarts;
    })()""")
    load(q)
    q.locator(".spine").first.click()
    expect(q.locator("#sound")).to_have_attribute("aria-pressed", "false")
    assert q.evaluate("audioStarts()") == 0
    if q.locator("#sound").is_visible():
        q.click("#sound")
        expect(q.locator("#sound")).to_have_attribute("aria-pressed", "true")
        q.wait_for_function("audioStarts() > 0")
        q.click("#sound")
        expect(q.locator("#sound")).to_have_attribute("aria-pressed", "false")
        q.reload()
        expect(q.locator("#loader")).to_have_count(0)
        assert q.evaluate("audioStarts()") == 0
    q.locator("#volume").focus()
    q.keyboard.press("Enter")
    expect(q.locator("output")).to_have_text(f"1 / {PAGE_COUNT}")
    gear = q.locator("#reader .preferences")
    gear.focus()
    q.keyboard.press("Enter")
    expect(q.locator("#preferences")).to_be_visible()
    q.locator("#pref-size").fill("155")
    q.keyboard.press("Escape")
    expect(gear).to_be_focused()
    q.keyboard.press("ArrowRight")
    expect(q.locator("output")).to_have_text(f"2 / {PAGE_COUNT}")
    assert q.evaluate("document.documentElement.scrollWidth===innerWidth")
    q.keyboard.press("Escape")
    expect(q.locator("#volume")).to_be_focused()
    assert not errors, errors
    q.close()

    # The viewport can change even when the two-page media query does not.
    q = browser.new_page(viewport={"width":390,"height":844})
    serve(q)
    q.goto(BASE)
    q.click("#skip")
    expect(q.locator("#loader")).to_have_count(0)
    q.click("#volume")
    expect(q.locator("output")).to_have_text(f"1 / {PAGE_COUNT}")
    box = q.locator("#pages").bounding_box()
    x, y = box["x"] + box["width"] * .84, box["y"] + box["height"] * .64
    q.mouse.move(x,y)
    q.mouse.down()
    q.mouse.move(x-65,y-6,steps=5)
    expect(q.locator("#pages")).to_have_attribute("aria-busy","true")
    q.set_viewport_size({"width":390,"height":703})
    expect(q.locator("#pages")).not_to_have_attribute("aria-busy","true")
    q.mouse.up()
    expect(q.locator("output")).to_have_text(f"1 / {PAGE_COUNT}")
    q.click("#next")
    expect(q.locator("output")).to_have_text(f"2 / {PAGE_COUNT}")
    q.close()
    print(ENGINE, "OK: texto sem JS, falha de script, áudio optativo, foco e interrupção de gesto.")
