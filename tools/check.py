"""Valida o repositório localmente e na integração contínua."""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def run(*args):
    subprocess.run(args, cwd=ROOT, check=True)


for directory in ("src", "obra", "ensaio", "tests", "tools", "."):
    folder = ROOT / directory
    paths = folder.glob("*") if directory == "." else folder.rglob("*")
    for path in sorted(paths):
        if path.suffix in {".js", ".cjs", ".mjs"}:
            run("node", "--check", path)
        elif path.suffix == ".py":
            compile(path.read_bytes(), str(path), "exec")

for name in ("book", "editions", "connections", "cache_manifest"):
    run(sys.executable, f"tests/{name}.py")
run(sys.executable, "tools/indices.py", "--check")
run(sys.executable, "tools/manifest.py", "--check")
run("node", "tests/storage.cjs")
