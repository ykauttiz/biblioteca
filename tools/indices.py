"""Mantém os sumários do GitHub alinhados às edições de leitura."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://ykauttiz.github.io/biblioteca/"
BOOKS = (
    ("obra", "Romance de formação", "leitura.html", "o-lado-das-setas.epub"),
    ("ensaio", "Ensaio", "ensaio/index.html", "e-se-couber-mais.epub"),
)


def render(folder, genre, path, epub):
    source = (ROOT / folder / "obra.js").read_text(encoding="utf-8")
    data = json.loads(source.split("=", 1)[1].strip().rstrip(";"))
    chapters = data["chapters"]
    topics = dict(data.get("topics", []))
    count = len(data["pages"])
    unit = "seções" if topics else "capítulos"
    lines = [
        "<!-- Gerado por tools/indices.py. Edite a obra e execute tools/build.py. -->",
        "[← Biblioteca](../README.md)　·　[Guia de leitura](../docs/leitura.md)",
        "",
        f'# {data["title"]}',
        "",
        f'<img align="right" width="152" src="capa.jpg" alt="Capa de {data["title"]}">',
        "",
        f'**{data["author"]}** · {genre}',
        "",
        f"{len(chapters)} {unit} · {count:,} páginas digitais".replace(",", "."),
        "",
        f"[Ler no navegador]({SITE}{path})　·　[Baixar EPUB]({SITE}{folder}/{epub})",
    ]
    if topics:
        lines.extend(["", f"[Índice de fontes]({SITE}ensaio/fontes.html) · {len(topics)} temas"])
    lines.extend(["", '<br clear="all">', "", "## Sumário", "",
                  "Os links abrem a leitura contínua. As páginas correspondem à edição interativa."])
    for i, (start, title) in enumerate(chapters, 1):
        end = chapters[i][0] - 1 if i < len(chapters) else count
        if start in topics:
            lines.extend(["", f"### {topics[start]}"])
        if start in topics or i == 1:
            lines.extend(["", "| Páginas | Leitura |", "| ---: | --- |"])
        label = title.replace("|", r"\|")
        lines.append(f"| {start}–{end} | [{label}]({SITE}{path}#c{i}) |")
    lines.extend(["", "## Arquivos da obra", ""])
    if topics:
        lines.extend(["[Páginas](paginas.json) · [Referências](artigos.json) · [Editor](editar.py)"])
    else:
        lines.append("Os originais seguem a ordem dos capítulos. [Editor](edicao.py)")
        lines.append("")
        lines.append(" · ".join(f"[{n:02}]({n:02}.txt)" for n in range(1, len(chapters) + 1)))
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    for book in BOOKS:
        target = ROOT / book[0] / "README.md"
        expected = render(*book)
        if args.check:
            if not target.exists() or target.read_text(encoding="utf-8") != expected:
                raise SystemExit(f"Atualize {target} com python tools/indices.py")
        else:
            target.write_text(expected, encoding="utf-8")
