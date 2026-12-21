#!/usr/bin/env python3
"""
CAT KING — Audio Prep Stub for Gate 2 Detailed Scene Preview.
(Replaced by full 3-minute en-US-AndrewMultilingualNeural + orchestral BGM/SFX master once scenes are approved!)
"""
import json
import os
import wave

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
AUDIO_DIR = os.path.join(PROJ_DIR, "assets", "audio")
SUB_DIR = os.path.join(REPO_ROOT, "export", "subtitles")
os.makedirs(AUDIO_DIR, exist_ok=True)
os.makedirs(SUB_DIR, exist_ok=True)

with wave.open(os.path.join(AUDIO_DIR, "master-mix.wav"), "wb") as wf:
    wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(48000)
    wf.writeframes(b"\x00\x00\x00\x00" * 4800)

with open(os.path.join(AUDIO_DIR, "vo-words.json"), "w", encoding="utf-8") as f:
    json.dump({"duration": 178.0, "words": []}, f)

with open(os.path.join(SUB_DIR, "cat-king.srt"), "w", encoding="utf-8") as f:
    f.write("1\n00:00:00,000 --> 00:00:02,000\nIn this town, CAT KING.\n")

print("[OK] Cat King Gate 2 preview stub audio ready.")
