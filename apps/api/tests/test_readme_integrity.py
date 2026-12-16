"""Automated checks proving README.md matches repo paths, tests, economics, SVGs, and leaks no secrets."""
from __future__ import annotations

import re
import subprocess
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
README_PATH = ROOT / "README.md"
TESTS_DIR = ROOT / "apps" / "api" / "tests"
ASSETS_DIR = ROOT / "docs" / "assets"


def test_readme_exists_and_cites_existing_files():
    assert README_PATH.exists()
    text = README_PATH.read_text(encoding="utf-8")

    # Check markdown images, HTML <img src="..."> targets, and backticked repo paths
    candidates = set(re.findall(r"!\[[^\]]*\]\(([^)]+)\)", text))
    candidates.update(re.findall(r'<img[^>]+src="([^"]+)"', text))
    for match in re.findall(r"`([a-zA-Z0-9_./-]+\.(?:py|yaml|json|csv|tsx|ts|svg|png|md|example))`", text):
        candidates.add(match)

    assert len(candidates) >= 20
    for rel in candidates:
        if rel.startswith(("http://", "https://", "#")):
            continue
        assert (ROOT / rel).exists(), f"README references missing path: {rel}"


def test_all_svg_infographics_are_valid_xml():
    svgs = list(ASSETS_DIR.glob("*.svg"))
    assert len(svgs) >= 4
    for svg in svgs:
        tree = ET.parse(svg)
        assert tree.getroot().tag.endswith("svg")


def test_readme_cited_tests_exist_in_test_suite():
    readme = README_PATH.read_text(encoding="utf-8")
    cited = set(re.findall(r"\b(test_[a-z0-9_]+)\b(?!\.py)", readme))
    assert len(cited) >= 10

    defined: set[str] = set()
    for tf in TESTS_DIR.glob("test_*.py"):
        src = tf.read_text(encoding="utf-8")
        defined.update(re.findall(r"def (test_[a-z0-9_]+)\(", src))

    missing = cited - defined
    assert not missing, f"README cites unknown test functions: {sorted(missing)}"


def test_readme_contains_accurate_core_numbers():
    readme = README_PATH.read_text(encoding="utf-8")
    for token in ("5.2", "1.64", "7.61", "7,300", "54,800", "0.37", "18.25", "73.00", "3.30"):
        assert token in readme, f"Missing expected number '{token}' in README.md"


def test_no_groq_api_keys_in_tracked_or_unignored_files():
    out = subprocess.check_output(
        ["git", "ls-files", "--cached", "--others", "--exclude-standard"],
        cwd=ROOT,
        text=True,
    )
    for rel in out.splitlines():
        p = ROOT / rel
        if not p.is_file() or p.suffix in {".png", ".jpg", ".mp4", ".db"}:
            continue
        content = p.read_text(encoding="utf-8", errors="ignore")
        assert not re.search(r"gsk_[A-Za-z0-9]{20,}", content), f"Potential Groq API key found in {rel}"
