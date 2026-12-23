#!/usr/bin/env python3
"""CI-compatible audio builder entry point for carry-my-bags-ep1-real-world."""
import subprocess
import sys
from pathlib import Path

PROJ_DIR = Path(__file__).resolve().parent
STUDIO_DIR = PROJ_DIR.parent.parent

cmd = [
    sys.executable,
    str(PROJ_DIR / "build_vo_mix.py"),
    "--timing", str(PROJ_DIR / "blender" / "Timing.json"),
    "--out-dir", str(PROJ_DIR / "assets" / "audio"),
    "--srt-out", str(STUDIO_DIR / "export" / "subtitles" / "carry-my-bags-ep1-real-world.srt"),
    "--ass-out", str(PROJ_DIR / "qc" / "karaoke.ass"),
]
raise SystemExit(subprocess.call(cmd))
