"""Import rules that keep connectors pluggable (checked on every commit)."""

import ast
from pathlib import Path

APP = Path(__file__).resolve().parent.parent / "app"
CONNECTORS = APP / "connectors"


def imports(path: Path) -> set[str]:
    found = set()
    for node in ast.walk(ast.parse(path.read_text())):
        if isinstance(node, ast.Import):
            found |= {alias.name for alias in node.names}
        elif isinstance(node, ast.ImportFrom) and node.module:
            found.add(node.module)
    return found


def modules(folder: Path):
    return [path for path in folder.rglob("*.py") if "__pycache__" not in path.parts]


def test_only_start_up_knows_the_connectors():
    allowed = {APP / "main.py"}
    offenders = [
        path.relative_to(APP)
        for path in modules(APP)
        if CONNECTORS not in path.parents
        and path not in allowed
        and any(name.startswith("app.connectors") for name in imports(path))
    ]
    assert offenders == []


def test_connectors_only_use_the_registry_interface():
    for path in modules(CONNECTORS):
        if path.name == "__init__.py":
            continue
        internal = {name for name in imports(path) if name.startswith("app.")}
        assert internal <= {"app.registry"}, path.name


def test_no_dynamic_code_loading():
    forbidden = {"importlib", "pkgutil", "importlib.metadata", "runpy"}
    for path in modules(APP):
        tree = ast.parse(path.read_text())
        assert not imports(path) & forbidden, path.name
        calls = {node.func.id for node in ast.walk(tree) if isinstance(node, ast.Call) and isinstance(node.func, ast.Name)}
        assert not calls & {"__import__", "exec", "eval"}, path.name
