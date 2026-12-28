"""Dados usados pelo próprio leitor de páginas."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def load_edition(folder):
    source = (ROOT / folder / "obra.js").read_text(encoding="utf-8")
    return json.loads(source.split("=", 1)[1].strip().rstrip(";"))
