"""test_html.py — index.html parses and the module graph is intact.

Checks (all text-level, no JS execution, stdlib html.parser only):
  1. index.html parses cleanly via an error-collecting HTMLParser subclass.
  2. Every src/href referenced in index.html resolves to an existing file.
  3. Every `import ... from` path in each JS module resolves to an existing
     file (catches a broken ES-module graph without executing JS).
"""

import re
from html.parser import HTMLParser
from pathlib import Path

# Elements that never take a closing tag.
_VOID_ELEMENTS = frozenset(
    "area base br col embed hr img input link meta param source track wbr".split()
)

_IMPORT_RE = re.compile(r"""import\s+[^;]*?\bfrom\s+['"]([^'"]+)['"]""")

_EXTERNAL_PREFIXES = ("http://", "https://", "//", "mailto:", "data:", "#")


class _CollectingParser(HTMLParser):
    """HTMLParser subclass that records structural errors instead of ignoring them."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.errors: list[str] = []
        self._stack: list[str] = []

    def handle_starttag(self, tag: str, attrs) -> None:
        if tag not in _VOID_ELEMENTS:
            self._stack.append(tag)

    def handle_endtag(self, tag: str) -> None:
        if tag in _VOID_ELEMENTS:
            return
        if not self._stack:
            self.errors.append(f"unexpected closing tag </{tag}>")
        elif self._stack[-1] != tag:
            self.errors.append(
                f"mismatched </{tag}>; innermost open tag is <{self._stack[-1]}>"
            )
        else:
            self._stack.pop()

    def finish(self) -> None:
        self.close()
        if self._stack:
            self.errors.append(f"unclosed tags at EOF: {self._stack}")


class _RefCollector(HTMLParser):
    """Collects every src/href attribute value seen in the document."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.refs: list[str] = []

    def handle_starttag(self, tag: str, attrs) -> None:
        for name, value in attrs:
            if name in ("src", "href") and value:
                self.refs.append(value)


def test_index_html_parses(repo_root: Path, read_text) -> None:
    """index.html is well-formed per stdlib html.parser."""
    parser = _CollectingParser()
    parser.feed(read_text("index.html"))
    parser.finish()
    assert parser.errors == [], f"index.html structural errors: {parser.errors}"


def test_html_references_resolve(repo_root: Path, read_text) -> None:
    """Every src/href in index.html points at an existing file."""
    collector = _RefCollector()
    collector.feed(read_text("index.html"))
    collector.close()
    assert collector.refs, "index.html references no assets at all"
    missing = []
    for ref in collector.refs:
        if ref.startswith(_EXTERNAL_PREFIXES):
            continue
        relpath = ref.split("#", 1)[0].split("?", 1)[0]
        if not (repo_root / relpath).is_file():
            missing.append(ref)
    assert missing == [], f"index.html references missing files: {missing}"


def test_js_imports_resolve(repo_root: Path, shipped_files, read_text) -> None:
    """Every relative `import ... from '...'` in each JS module resolves."""
    problems = []
    js_files = [f for f in shipped_files if f.suffix == ".js"]
    assert js_files, "no JS files found in shipped_files"
    for js_file in js_files:
        rel = js_file.relative_to(repo_root)
        for spec in _IMPORT_RE.findall(read_text(str(rel))):
            if not spec.startswith("."):
                problems.append(f"{rel}: non-relative import '{spec}'")
                continue
            if not (js_file.parent / spec).resolve().is_file():
                problems.append(f"{rel}: import '{spec}' does not resolve")
    assert problems == [], "broken module graph:\n" + "\n".join(problems)


_DOM_ID_RE = re.compile(
    r"""getElementById\(\s*['"]([^'"]+)['"]\s*\)"""
    r"""|querySelector\(\s*['"]#([A-Za-z_][\w-]*)['"]\s*\)"""
)


class _IdCollector(HTMLParser):
    """Collects every id attribute value seen in the document."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: list[str] = []

    def handle_starttag(self, tag: str, attrs) -> None:
        for name, value in attrs:
            if name == "id" and value:
                self.ids.append(value)


def test_js_dom_ids_bind_to_index_html(repo_root: Path, shipped_files, read_text) -> None:
    """Every element id the JS looks up exists (exactly once) in index.html.

    Text-level only: scans shipped JS for getElementById("...") and
    querySelector("#...") literals and checks them against the id attributes
    declared in index.html. Catches renamed/removed ids and duplicate ids,
    which would otherwise fail silently at runtime.
    """
    collector = _IdCollector()
    collector.feed(read_text("index.html"))
    collector.close()
    declared = collector.ids
    duplicates = sorted({i for i in declared if declared.count(i) > 1})
    assert duplicates == [], f"duplicate ids in index.html: {duplicates}"

    problems = []
    referenced_any = False
    for js_file in (f for f in shipped_files if f.suffix == ".js"):
        rel = js_file.relative_to(repo_root)
        for match in _DOM_ID_RE.finditer(read_text(str(rel))):
            dom_id = match.group(1) or match.group(2)
            referenced_any = True
            if dom_id not in declared:
                problems.append(f"{rel}: looks up #{dom_id}, not declared in index.html")
    assert referenced_any, "no DOM id lookups found in any shipped JS file"
    assert problems == [], "unbound DOM ids:\n" + "\n".join(problems)
