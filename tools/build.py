"""Gera as edições e só então atualiza o cache da biblioteca."""
import argparse
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--epub", action="store_true", help="Recria também os dois EPUBs")
args = parser.parse_args()


def run(*arguments):
    subprocess.run([sys.executable, *arguments], cwd=ROOT, check=True)


run("obra/edicao.py", *(["--epub"] if args.epub else []))
run("ensaio/editar.py", *([] if args.epub else ["--web-only"]))
run("tools/indices.py")
run("tools/manifest.py")
