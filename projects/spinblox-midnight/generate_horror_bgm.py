#!/usr/bin/env python3
"""
Episode 4 ("Spin Blox Midnight") BGM Wrapper -> 100% Original "Numbers-Vibe" Bedroom Lo-Fi Synth BGM (Horror Mode).
Delegates directly to the shared studio lo-fi synth engine (`scripts/generate_lofi_numbers_bgm.py`)
so Episode 4 and all future episodes share the unmistakable dreamy nostalgic "In This Town..." groove
while remaining 100% original (zero copyright / 0% Content ID match / full YPP monetization).
"""
import json
import os
import sys

STUDIO_DIR = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
sys.path.insert(0, os.path.join(STUDIO_DIR, "scripts"))
from generate_lofi_numbers_bgm import synth_lofi_numbers_bgm  # noqa: E402


if __name__ == "__main__":
    dur = float(sys.argv[1])
    sync = json.load(open(sys.argv[2], encoding="utf-8"))
    synth_lofi_numbers_bgm(dur, sync, sys.argv[3], mood="horror")
