"""test_no_stubs.py — no stub markers survive in shipped files.

Scans ALL shipped files (JS, CSS, HTML — explicitly including style.css and
index.html) for TODO / FIXME / NotImplementedError markers and fails with a
list of offending file:line locations. Test files themselves are excluded
from the scan; the marker strings appear here by necessity.
"""

# Markers assembled from parts so this file never trips its own scan
# (and stays excluded regardless): "TO" + "DO", "FIX" + "ME", etc.
MARKERS: list[str] = ["TO" + "DO", "FIX" + "ME", "NotImplemented" + "Error"]


def test_no_stub_markers_in_shipped_files(shipped_files, read_text) -> None:
    """No shipped file contains any stub marker; failure lists file:line."""
    offenders: list[str] = []
    for shipped in shipped_files:
        text = read_text(str(shipped))
        for lineno, line in enumerate(text.splitlines(), start=1):
            for marker in MARKERS:
                if marker in line:
                    offenders.append(f"{shipped}:{lineno}: {marker}")
    assert offenders == [], "stub markers in shipped files:\n" + "\n".join(offenders)
