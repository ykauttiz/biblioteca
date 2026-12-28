"""Testa as quatro entradas pelo subdiretório usado em produção."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright, expect
from edition_data import ROOT


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if not self.path.startswith("/biblioteca/"):
            self.send_error(404)
            return
        self.path = self.path[len("/biblioteca"):]
        super().do_GET()


    def do_HEAD(self):
        self.path = self.path.removeprefix("/biblioteca")
        super().do_HEAD()

    def log_message(self, *args):
        pass


server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(ROOT)))
Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}/biblioteca/"
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        context = browser.new_context(reduced_motion="reduce")
        errors = []
        requests = []
        context.on("request", lambda req: requests.append(req.url))
        context.on("response", lambda res: errors.append(res.url) if res.status >= 400 else None)
        page = context.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.add_init_script("""window.violations = [];
            document.addEventListener('securitypolicyviolation',
                event => violations.push(event.effectiveDirective));""")
        for path in ("", "leitura.html", "ensaio/index.html", "ensaio/fontes.html"):
            page.goto(base + path)
            if not path:
                page.wait_for_selector("main.ready")
                page.click("#desk-open")
                page.click('[data-desk-tab="notes"]')
                page.fill("#desk-note", "nota-local-5417")
                page.click("#desk-save")
                expect(page.locator("#desk-status")).to_contain_text("Anotação guardada")
                page.evaluate("""() => {
                    localStorage.setItem('biblioteca-ensaio-continuous-v1',
                        JSON.stringify({chapter:'c41', size:20}));
                    save('size', 120);
                }""")
            elif path == "leitura.html":
                page.click("#reading-larger")
                assert page.evaluate("BibliotecaStorage.forBook('ensaio').read('biblioteca-ensaio-continuous-v1').chapter") == "c41"
            elif path == "ensaio/index.html":
                assert page.evaluate("document.documentElement.style.getPropertyValue('--reading-size')") == "26px"
                expect(page.locator("#p15 img")).to_have_count(1)
            else:
                page.fill("#query", "151")
                expect(page.locator("li:visible")).to_have_count(1)
            assert not page.evaluate("window.violations"), (path, page.evaluate("window.violations"))
        assert not errors, errors
        for url in requests:
            if urlsplit(url).scheme in ("http", "https"):
                assert url.startswith(base) and "nota-local-5417" not in url, url
        browser.close()
finally:
    server.shutdown()
    server.server_close()
print("OK — subdiretório, privacidade, CSP e integração entre livros")
