#!/usr/bin/env python3
"""Zero exact digital silence in the Ep 3 drop window and normalize CPS/VIP for clean visual captions."""
import array
import json
import os
import re
import wave

STUDIO_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
PROJ = os.path.join(STUDIO_DIR, "projects", "ep3-five-town-mega-gala")
WORDS_PATH = os.path.join(PROJ, "assets", "audio", "vo-words-ep3.json")
WAV_PATH = os.path.join(PROJ, "assets", "audio", "vo-ep3-chipmunk.wav")
SRT_PATH = os.path.join(STUDIO_DIR, "export", "subtitles", "ep3-five-town-mega-gala.srt")


def clean_text(t: str) -> str:
    t = re.sub(r"\bC\.P\.S\.?", "CPS", t)
    t = re.sub(r"\bV\.I\.P\.?", "VIP", t)
    return t


def main():
    with open(WORDS_PATH, encoding="utf-8") as f:
        d = json.load(f)

    sm = {s["id"]: s for s in d["segments"]}
    s0, s1 = sm["drop"]["start"], sm["drop"]["end"]

    with wave.open(WAV_PATH, "rb") as wf:
        sr, ch, nf = wf.getframerate(), wf.getnchannels(), wf.getnframes()
        raw = array.array("h", wf.readframes(nf))

    a = max(0, int(round(s0 * sr))) * ch
    b = min(nf, int(round(s1 * sr))) * ch
    for i in range(a, b):
        raw[i] = 0

    with wave.open(WAV_PATH, "wb") as wf:
        wf.setnchannels(ch)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(raw.tobytes())

    for seg in d["segments"]:
        if "text" in seg:
            seg["text"] = clean_text(seg["text"])
    for w in d.get("words", []):
        if "text" in w:
            w["text"] = clean_text(w["text"])

    with open(WORDS_PATH, "w", encoding="utf-8") as f:
        json.dump(d, f, indent=2, ensure_ascii=False)

    with open(SRT_PATH, encoding="utf-8") as f:
        srt_txt = f.read()
    with open(SRT_PATH, "w", encoding="utf-8") as f:
        f.write(clean_text(srt_txt))

    print(f"[OK] Ep3 VO={d['duration']:.2f}s | drop_zeroed={s0:.2f}s..{s1:.2f}s | words={len(d.get('words', []))} | normalized CPS/VIP")


if __name__ == "__main__":
    main()
