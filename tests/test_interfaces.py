"""test_interfaces.py — each JS module exports its documented interface.

Text-level checks (per explicit requirement, JS is never executed): a table
of (file, [required substrings]) drives one parametrized test that asserts
each documented export signature appears in the module source.
"""

import pytest

# (relative file path, [substrings that must appear in the file text])
INTERFACES: list[tuple[str, list[str]]] = [
    ("js/sim/rng.js", ["export function createRng", "export function randomSeed"]),
    ("js/sim/grid.js", ["export function createGrid", "EMPTY", "ALIVE", "FRONTIER", "HUSK"]),
    ("js/sim/colony.js", ["export function createColonies"]),
    ("js/sim/engine.js", ["export function createEngine", "seedAt", "step", "clear"]),
    ("js/sim/stats.js", ["colonyCount", "generation", "coveragePercent"]),
    ("js/render/palette.js", ["#d4ff00"]),
    ("js/render/renderer.js", ["export function createRenderer"]),
    ("js/ui/input.js", ["export function bindInput"]),
    ("js/ui/hud.js", ["export function createHud"]),
    ("js/main.js", ["CELL_SIZE"]),
]


@pytest.mark.parametrize("relpath,required", INTERFACES, ids=[f for f, _ in INTERFACES])
def test_module_exports_interface(relpath: str, required: list[str], read_text) -> None:
    """The module's source contains every documented interface string."""
    text = read_text(relpath)
    missing = [needle for needle in required if needle not in text]
    assert missing == [], f"{relpath} is missing interface strings: {missing}"
