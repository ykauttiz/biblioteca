"""Aguarda expressões dos testes sem habilitar eval no documento."""
from time import monotonic


def wait_until(page, expression, *, arg=None, timeout=30000):
    deadline = monotonic() + timeout / 1000
    while True:
        if page.evaluate(expression, arg):
            return
        if monotonic() >= deadline:
            raise TimeoutError(f"Condição não atingida em {timeout} ms: {expression}")
        page.wait_for_timeout(16)
