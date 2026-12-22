"""Exercise music, clock, saved settings and the folding sheet over HTTP."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
from threading import Thread
from playwright.sync_api import sync_playwright, expect

PAGE_COUNT = len(json.loads((Path(__file__).resolve().parents[1] / "obra.js").read_text(encoding="utf-8").split("=", 1)[1].strip().rstrip(";"))["pages"])

root = Path(__file__).resolve().parents[1]
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),
                                  args=["--autoplay-policy=no-user-gesture-required"])
    page = browser.new_page(viewport={"width": 390, "height": 844},
                            timezone_id="Asia/Tokyo", has_touch=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(9000)
    page.goto(f"http://127.0.0.1:{server.server_port}/")
    page.click("#skip")
    page.wait_for_selector("main.ready")
    page.click("#sound")
    assert page.evaluate("brasilia.format(new Date('2026-12-11T20:05:12Z'))") == "17:05:12"
    assert page.evaluate("[0,5,6,11,12,17,18,23].map(period)") == [
        "madrugada", "madrugada", "manha", "manha", "tarde", "tarde", "noite", "noite"]
    page.click("main .gear")
    page.click("#sections button:last-child")
    for key,label in [("manha","Manhã"),("tarde","Tarde"),("noite","Noite"),("madrugada","Madrugada")]:
        page.get_by_role("button", name=label, exact=True).click()
        page.wait_for_function("key=>document.documentElement.dataset.playing===key",arg=key)
    page.click("#sections button:first-child")
    page.locator("#pref-size").press("End")
    page.locator("#pref-line").press("End")
    page.click("text=Noturno")
    page.click("#sections button:nth-child(2)")
    page.click("text=Alta")
    page.click("#pref-seconds")
    page.click("#pref-intro")
    page.click("#done")
    page.reload()
    page.wait_for_selector("main.ready")
    assert page.evaluate("[prefs.size,prefs.line,prefs.paper,prefs.quality,prefs.seconds,prefs.track]") == [155,155,'dark','high',True,'madrugada']
    page.tap("#volume")
    expect(page.locator("output")).to_have_text(f"1 / {PAGE_COUNT}")
    box = page.locator("#pages").bounding_box()
    page.mouse.move(box['x']+box['width']*.95,box['y']+box['height']*.85)
    page.mouse.down()
    page.mouse.move(box['x']+box['width']*.52,box['y']+box['height']*.65,steps=5)
    expect(page.locator(".lifted")).to_have_count(1)
    assert page.locator(".flat").evaluate("e=>e.style.clipPath.startsWith('polygon')")
    page.mouse.up()
    expect(page.locator("output")).to_have_text(f"2 / {PAGE_COUNT}")
    assert page.locator("article").evaluate("e=>e.scrollHeight>e.clientHeight && getComputedStyle(e).overflowY==='auto'")
    page.locator("article").evaluate("e => e.scrollTop = 160")
    assert page.locator("article").evaluate("e=>e.scrollTop===160")
    page.click("#reader .gear")
    page.click("#defaults")
    page.click("#done")
    expect(page.locator("output")).to_have_text(f"2 / {PAGE_COUNT}")
    assert page.evaluate("prefs.track==='auto' && prefs.size===100")
    assert not errors,errors
    print("OK — clock, audio, preferences and curl")
    browser.close()
    server.shutdown()
