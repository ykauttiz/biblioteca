"""Verify cached reading after network loss on a real HTTP origin."""
from browser_wait import wait_until
import os
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[1]

class Handler(SimpleHTTPRequestHandler):
    updated = False
    disconnected = False

    def do_GET(self):
        if Handler.disconnected:
            self.send_error(503)
            return
        if Handler.updated and self.path == "/sw.js":
            source = (root / "sw.js").read_text(encoding="utf-8")
            body = source.replace('const CACHE = "', 'const CACHE = "next-', 1).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/javascript")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

server=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        context=browser.new_context()
        page=context.new_page()
        page.goto(url+"leitura.html")
        wait_until(page, "navigator.serviceWorker.controller !== null",timeout=60000)
        # A complete update must wait for the reader, then activate just once.
        Handler.updated = True
        page.evaluate("BibliotecaOffline.prepare()")
        wait_until(page, "BibliotecaOffline.state().update", timeout=15000)
        wait_until(page, "async () => !!(await navigator.serviceWorker.ready).waiting")
        with page.expect_navigation(wait_until="load", timeout=15000):
            page.evaluate("BibliotecaOffline.applyUpdate()")
        wait_until(page, "async () => (await caches.keys()).some(k=>k.startsWith('next-'))")
        # A service worker can still use the network under browser emulation.
        # Also disconnect the origin so a network fallback cannot mask a miss.
        Handler.disconnected = True
        context.set_offline(True)
        page.reload()
        expect(page.locator("#plain-reader section")).to_have_count(14)
        page.click("#reading-theme")
        expect(page.locator("html")).to_have_attribute("data-reading-theme","paper")
        page.goto(url+"index.html?pagina=10&edicao=setas-ampliada-2026-12")
        page.wait_for_selector("main.ready")
        wait_until(page, "reader.open && !opening && !motion && focusPage===10")
        assert page.evaluate("navigator.serviceWorker.controller !== null")
        page.goto(url+"ensaio/index.html#p300")
        expect(page.locator("#p300")).to_be_visible()
        assert page.locator("#p15 img").evaluate("img=>img.naturalWidth>0")
        page.goto(url+"index.html?pagina=15&edicao=ensaio-2026-12")
        wait_until(page, "reader.open && !opening && !motion && focusPage===15 && activeBook.id==='ensaio' && last===essayEdition.pages.length+1")
        page.click("#pages figure img")
        expect(page.locator("#diagramZoom")).to_be_visible()
        for suffix in ("", "?v=rev2"):
            size = page.evaluate("""async href => (await (await fetch(href)).blob()).size""",
                                 url+"ensaio/e-se-couber-mais.epub"+suffix)
            assert size == (root/"ensaio/e-se-couber-mais.epub").stat().st_size
        page.goto(url+"ensaio/fontes.html")
        page.fill("#query","151")
        expect(page.locator("li:visible")).to_have_count(1)
        page.click("li:visible a:first-child")
        expect(page.locator("#p151")).to_be_visible()
        browser.close()
finally:
    server.shutdown()
print("OK — offline reading")
