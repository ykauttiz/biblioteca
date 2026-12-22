"""Measure the Web Audio signal at the destination, including real MP3 decoding."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
from threading import Thread
import os
from playwright.sync_api import sync_playwright, expect

PAGE_COUNT = len(json.loads((Path(__file__).resolve().parents[1] / "obra.js").read_text(encoding="utf-8").split("=", 1)[1].strip().rstrip(";"))["pages"])


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


root = Path(__file__).resolve().parents[1]
handler = partial(QuietHandler, directory=str(root))
with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(viewport={"width": 360, "height": 740}, has_touch=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(8000)
    page.add_init_script("""(() => {
      const connect = AudioNode.prototype.connect;
      let meter;
      AudioNode.prototype.connect = function(destination, ...ports) {
        if (destination === this.context.destination) {
          meter ??= this.context.createAnalyser();
          connect.call(this, meter);
        }
        return connect.call(this, destination, ...ports);
      };
      window.peak = () => {
        if (!meter) return 0;
        const samples = new Float32Array(meter.fftSize);
        meter.getFloatTimeDomainData(samples);
        return samples.reduce((max,v) => Math.max(max,Math.abs(v)), 0);
      };
    })()""")

    def audible(label):
        page.wait_for_function("peak() > 0.0002")
        print(label, "OK", flush=True)

    def silent():
        page.wait_for_timeout(300)
        for _ in range(5):
            assert page.evaluate("peak()") < 0.00001
            page.wait_for_timeout(40)

    page.goto(f"http://127.0.0.1:{server.server_port}/")
    page.tap("#listen")
    audible("Abertura")
    page.tap("#skip")
    page.wait_for_selector("main.ready")
    page.tap("main .gear")
    page.tap("#sections button:last-child")
    page.locator("#pref-effects").fill("0")
    page.wait_for_timeout(500)
    for key, label in [("manha","Manhã"),("tarde","Tarde"),("noite","Noite"),("madrugada","Madrugada")]:
        page.get_by_role("button", name=label, exact=True).tap()
        page.wait_for_function("key=>document.documentElement.dataset.playing===key",arg=key)
        page.wait_for_timeout(2500)  # let the previous track finish fading
        audible(label)
    page.tap("#master")
    expect(page.locator("#master")).to_have_attribute("aria-pressed","false")
    silent()
    page.locator("#pref-music").fill("0")
    page.locator("#pref-effects").fill("80")
    page.tap("#master")
    page.tap("#done")
    page.wait_for_timeout(2500)
    silent()
    page.locator(".spine").first.tap()
    audible("Lombada")
    page.tap("#volume")
    expect(page.locator("output")).to_have_text(f"1 / {PAGE_COUNT}")
    page.wait_for_timeout(400)
    page.tap("#next")
    audible("Papel")
    expect(page.locator("output")).to_have_text(f"2 / {PAGE_COUNT}")
    page.tap("#reader-sound")
    expect(page.locator("#sound")).to_have_attribute("aria-pressed","false")
    silent()
    page.tap("#prev")
    expect(page.locator("output")).to_have_text(f"1 / {PAGE_COUNT}")
    silent()
    page.tap("#reader-sound")
    audible("Retomada")
    page.tap(".back")
    expect(page.locator("#sound")).to_have_attribute("aria-pressed","true")
    assert not errors, errors
    browser.close()
    server.shutdown()
