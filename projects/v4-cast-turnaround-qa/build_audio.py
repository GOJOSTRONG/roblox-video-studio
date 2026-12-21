#!/usr/bin/env python3
"""Lightweight audio/metadata stub for the v4 3D GLB Turnaround QA project."""
import json
import os
import wave

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
AUDIO_DIR = os.path.join(PROJ_DIR, "assets", "audio")
SUB_DIR = os.path.join(REPO_ROOT, "export", "subtitles")
os.makedirs(AUDIO_DIR, exist_ok=True)
os.makedirs(SUB_DIR, exist_ok=True)

wav_path = os.path.join(AUDIO_DIR, "master-mix.wav")
with wave.open(wav_path, "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(48000)
    wf.writeframes(b"\x00\x00\x00\x00" * 4800)  # 0.1s silence

with open(os.path.join(AUDIO_DIR, "vo-words.json"), "w", encoding="utf-8") as f:
    json.dump({"duration": 1.0, "words": []}, f)

with open(os.path.join(SUB_DIR, "v4-cast-turnaround-qa.srt"), "w", encoding="utf-8") as f:
    f.write("1\n00:00:00,000 --> 00:00:01,000\nStudio turnaround inspection.\n")

print("[OK] Turnaround QA stub artifacts ready.")
