"""Regression: search, private notes, progress, export, and reload."""
from browser_wait import wait_until
import os
import json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    context = browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce", accept_downloads=True)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto((ROOT / "index.html").as_uri())
    page.wait_for_selector("main.ready")
    page.click("#desk-open")
    expect(page.locator("#desk")).to_be_visible()
    page.fill("#desk-query", "onibus")
    expect(page.locator("#desk-results article").first).to_be_visible()
    expect(page.locator("#desk-results mark").first).to_be_visible()
    page.get_by_role("button", name="Guardar trecho", exact=True).first.click()
    expect(page.locator("#desk-status")).to_contain_text("Anotação guardada")
    page.locator("#desk-results button").first.click()
    expect(page.locator("#reader")).to_be_visible()
    wait_until(page, "!opening && !motion && position > 0")
    page.click("#next")
    wait_until(page, "!motion")
    expected_page = page.evaluate("focusPage")
    page.click("#index-open")
    page.click("#desk-from-reader")
    page.click('[data-desk-tab="notes"]')
    page.fill("#desk-note", "<script>texto privado</script>")
    page.click("#desk-save")
    expect(page.locator("#desk-note-list")).to_contain_text("<script>texto privado</script>")
    expect(page.locator("#desk-note-list script")).to_have_count(0)
    page.click('[data-desk-tab="data"]')
    with page.expect_download() as info:
        page.click("#desk-export")
    assert info.value.suggested_filename == "biblioteca-caderno.json"
    with page.expect_download() as backup:
        page.click("#desk-backup")
    assert backup.value.suggested_filename == "biblioteca-backup.json"
    malformed = json.loads(backup.value.path().read_bytes())
    malformed["data"]["biblioteca-setas-ampliada-v1"] = "999999"
    page.set_input_files("#desk-restore-all", {
        "name": "invalido.json", "mimeType": "application/json",
        "buffer": json.dumps(malformed).encode()
    })
    expect(page.locator("#desk-status")).to_contain_text("Página da fita inválida")
    original = json.loads(backup.value.path().read_bytes())
    invalid = dict(original, data=dict(original["data"]))
    invalid["data"]["biblioteca-settings-v1"] = json.dumps({"font": ["book"]})
    page.set_input_files("#desk-restore-all", {
        "name": "ajustes.json", "mimeType": "application/json",
        "buffer": json.dumps(invalid).encode()
    })
    expect(page.locator("#desk-status")).to_contain_text("Preferências inválidas")
    previous = page.evaluate("localStorage.getItem('biblioteca-caderno-v1')")
    page.evaluate("""() => {
        localStorage.setItem("biblioteca-caderno-v1-draft", "rascunho");
        window.originalWrite = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
            if (key === "biblioteca-caderno-v1") throw Error("quota");
            return window.originalWrite.call(this, key, value);
        };
    }""")
    large = json.loads(info.value.path().read_bytes())
    large["notes"] = [{"id": i + 1, "text": "漢" * 2000, "page": 1} for i in range(350)]
    payload = json.dumps(large, ensure_ascii=False).encode()
    assert len(payload) > 2_000_000
    page.once("dialog", lambda dialog: dialog.accept())
    page.set_input_files("#desk-import", {
        "name": "grande.json", "mimeType": "application/json", "buffer": payload
    })
    expect(page.locator("#desk-status")).to_contain_text("Gravação cancelada")
    assert page.evaluate("localStorage.getItem('biblioteca-caderno-v1')") == previous
    assert page.evaluate("localStorage.getItem('biblioteca-caderno-v1-draft')") == "rascunho"
    page.evaluate("() => { Storage.prototype.setItem = window.originalWrite; }")
    with page.expect_download() as unchanged:
        page.click("#desk-export")
    assert unchanged.value.path().read_bytes() == info.value.path().read_bytes()
    with page.expect_download() as txt:
        page.click("#desk-export-text")
    assert txt.value.suggested_filename == "biblioteca-anotacoes.txt"
    page.once("dialog", lambda dialog: dialog.accept())
    with page.expect_navigation(wait_until="load"):
        page.set_input_files("#desk-restore-all", str(backup.value.path()))
    page.wait_for_selector("main.ready")
    page.reload()
    page.wait_for_selector("main.ready")
    page.click("#desk-open")
    expect(page.locator("#desk-progress")).to_contain_text(f"Página {expected_page} de")
    page.click('[data-desk-tab="notes"]')
    expect(page.locator("#desk-note-list")).to_contain_text("texto privado")
    page.fill("#desk-note-filter", "PRIVADO")
    expect(page.locator("#desk-note-list article")).to_have_count(1)
    page.once("dialog", lambda dialog: dialog.accept())
    page.locator("#desk-note-list button.danger").first.click()
    expect(page.locator("#desk-note-list article")).to_have_count(0)
    page.get_by_role("button", name="Desfazer exclusão").click()
    expect(page.locator("#desk-note-list article")).to_have_count(2)
    page.click('[data-desk-tab="search"]')
    page.fill("#desk-query", "de")
    page.get_by_role("button", name="Ver mais resultados").click()
    assert page.locator("#desk-results article").count() > 40
    page.click('[data-desk-tab="notes"]')
    other = page.context.new_page()
    other.goto((ROOT / "index.html").as_uri())
    other.wait_for_selector("main.ready")
    page.fill("#desk-note", "Reflexão salva enquanto outra aba está aberta")
    page.click("#desk-save")
    other.click("#desk-open")
    other.click('[data-desk-tab="notes"]')
    expect(other.locator("#desk-note-list")).to_contain_text("Reflexão salva")
    page.fill("#desk-note", "Rascunho não confirmado")
    other.goto("about:blank")
    other.close()
    assert "Reflexão salva" in page.evaluate("localStorage.getItem(BibliotecaStorage.keys.notebook)")
    page.reload()
    page.wait_for_selector("main.ready")
    page.click("#desk-open")
    expect(page.locator("#desk-note")).to_have_value("Rascunho não confirmado")
    page.click("#desk-resume")
    wait_until(page, "!opening && !motion")
    assert page.evaluate("focusPage") == expected_page
    page.goto((ROOT / "index.html").as_uri() + "?pagina=10&edicao=setas-ampliada-2026-12")
    wait_until(page, "reader.open && !opening && !motion && focusPage===10")
    page.click('#index-open')
    page.click('#desk-from-reader')
    page.click('[data-desk-tab="data"]')
    page.once('dialog', lambda dialog: dialog.accept())
    page.click('#desk-clear')
    page.goto((ROOT / 'index.html').as_uri())
    page.wait_for_selector('main.ready')
    page.click('#desk-open')
    expect(page.locator('#desk-progress')).to_contain_text('Sua leitura começa aqui')
    assert not errors, errors
    browser.close()
print("OK — caderno, busca sem acentos, persistência, exportação e retomada")
