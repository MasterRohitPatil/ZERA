"""Zera backend package."""
from __future__ import annotations

import os
from pathlib import Path

if os.environ.get("ZERA_TESTING") != "1":
    from dotenv import load_dotenv

    _pkg_dir = Path(__file__).resolve()
    load_dotenv(_pkg_dir.parents[1] / ".env", override=False)
    load_dotenv(_pkg_dir.parents[3] / ".env", override=False)
