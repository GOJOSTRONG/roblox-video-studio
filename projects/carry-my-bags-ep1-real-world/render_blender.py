#!/usr/bin/env python3
"""Convenience launcher to run the local Blender 5.3 render for Episode 1."""
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BLEND = ROOT / "blender" / "The Real World.blend"
SCRIPT = ROOT / "blender" / "render_movie.py"
BLENDER = os.environ.get("BLENDER_BIN", r"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe")

if __name__ == "__main__":
    cmd = [BLENDER, "-b", str(BLEND), "--python-exit-code", "1", "-P", str(SCRIPT)]
    if len(sys.argv) > 1:
        cmd += ["--", *sys.argv[1:]]
    raise SystemExit(subprocess.call(cmd))
