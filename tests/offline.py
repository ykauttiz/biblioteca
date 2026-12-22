"""Verify cached reading after network loss on a real HTTP origin."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        context=browser.new_context()
        page=context.new_page()
        page.goto(url+"leitura.html")
        page.wait_for_function("navigator.serviceWorker.controller !== null",timeout=60000)
        context.set_offline(True)
        page.reload()
        expect(page.locator("#plain-reader section")).to_have_count(14)
        page.click("#reading-theme")
        expect(page.locator("html")).to_have_attribute("data-reading-theme","paper")
        page.goto(url+"index.html")
        page.wait_for_selector("main.ready")
        expect(page.locator("#volume")).to_be_visible()
        browser.close()
finally:
    server.shutdown()
print("OK — offline reading")
