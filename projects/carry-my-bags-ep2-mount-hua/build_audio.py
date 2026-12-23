#!/usr/bin/env python3
"""Wrapper calling build_vo_mix.py with default Carry My Bags Episode 2 paths."""
import subprocess
import sys
from pathlib import Path

PROJ = Path(__file__).resolve().parent
REPO = PROJ.parent.parent
SLUG = PROJ.name

cmd = [
    sys.executable,
    str(PROJ / "build_vo_mix.py"),
    "--timing", str(PROJ / "blender" / "Timing.json"),
    "--out-dir", str(PROJ / "assets" / "audio"),
    "--srt-out", str(REPO / "export" / "subtitles" / f"{SLUG}.srt"),
    "--ass-out", str(REPO / "export" / "subtitles" / f"{SLUG}.ass"),
] + sys.argv[1:]

subprocess.run(cmd, check=True)
