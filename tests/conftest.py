"""conftest.py — shared fixtures for the lichen smoke-test suite.

Defines the repo root path and the canonical set of shipped files
(index.html, style.css, everything under js/) in one place, plus a
helper to read file text. stdlib + pytest only.
"""

from pathlib import Path

import pytest


@pytest.fixture(scope="session")
def repo_root() -> Path:
    """Absolute path to the repository root (parent of tests/)."""
    return Path(__file__).resolve().parent.parent


@pytest.fixture(scope="session")
def shipped_files(repo_root: Path) -> list[Path]:
    """All shipped app files: index.html, style.css, and every .js under js/.

    This is the single source of truth for the shipped-file set used by
    the no-stubs scan and asset checks.
    """
    files = [repo_root / "index.html", repo_root / "style.css"]
    files.extend(sorted((repo_root / "js").rglob("*.js")))
    return files


@pytest.fixture(scope="session")
def read_text(repo_root: Path):
    """Helper fixture: read_text(relative_path) -> file contents as str."""

    def _read(relative_path: str) -> str:
        return (repo_root / relative_path).read_text(encoding="utf-8")

    return _read
