"""Check touch targets, viewport edges and overlaps with a bookmark in place."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
SIZES = [
    (320,568), (360,740), (390,844), (430,932), (568,320), (667,375),
    (844,390), (700,500), (701,510), (760,540), (768,1024), (820,1180),
    (1024,600), (1280,800), (1440,900), (1920,1080),
]


def audit(page, selector):
    errors = page.evaluate("""selector => {
      const nodes = [...document.querySelectorAll(selector)].filter(n => n.getClientRects().length);
      const name = n => n.id || n.className || n.tagName;
      const errors = [];
      for (const n of nodes) {
        const r = n.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2);
        if (n.matches("button") && !n.contains(hit)) errors.push("miss " + name(n));
        if (r.left < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5 || r.top < -0.5)
          errors.push("clip " + name(n));
        for (const m of nodes.slice(nodes.indexOf(n) + 1)) {
          // Texto interno e botão formam um único alvo de toque.
          if (n.contains(m) || m.contains(n)) continue;
          const a = m.getBoundingClientRect();
          if (Math.min(r.right,a.right) - Math.max(r.left,a.left) > 1 &&
              Math.min(r.bottom,a.bottom) - Math.max(r.top,a.top) > 1)
            errors.push(name(n) + " overlaps " + name(m));
        }
      }
      return errors;
    }""", selector)
    assert not errors, (page.viewport_size, errors)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(reduced_motion="reduce", has_touch=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto((ROOT / "index.html").as_uri())
    page.wait_for_selector("main.ready")
    page.evaluate("document.fonts.ready")
    for width, height in SIZES:
        page.set_viewport_size(dict(width=width, height=height))
        page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
        audit(page, 'main header button,.brand,#author-name,#volume,#signature,footer time,.edition,#feature-read,#essay')
        page.tap("#volume")
        if page.locator("#mark").get_attribute("aria-pressed") == "false":
            page.tap("#mark")
        expect(page.locator("#restart")).to_be_visible()
        audit(page, '#reader button,#reader .label,#reader output,#reader .clock,#hint,#pages')
        page.tap("#reader .gear")
        page.tap("#sections button:last-child")
        audit(page, '#closePrefs,#sections button,#done,#defaults')
        page.tap("#done")
        page.tap(".back")
        expect(page.locator("#volume")).to_be_visible()
    page.tap("#author-name")
    page.tap("#author a[href='leitura.html']")
    page.get_by_role("link", name="Voltar à estante").tap()
    expect(page.locator("main.ready")).to_be_visible()
    assert not errors, errors
    print("OK", len(SIZES), "viewports")
    browser.close()
