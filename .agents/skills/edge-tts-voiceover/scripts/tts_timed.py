#!/data/data/com.termux/files/usr/bin/env python3
"""
Pause-accurate Edge TTS voiceover builder with word-level timings.

Each script segment (a sentence or dramatic fragment) is synthesized separately with
Edge TTS WordBoundary events, its leading/trailing silence is trimmed by energy, and
an EXACT pause (seconds) is inserted after it. This makes pauses follow the text
precisely instead of relying on the TTS engine's own sentence gaps.

Outputs:
  --out-wav    48 kHz stereo 16-bit master voiceover
  --out-json   {"duration", "segments":[{id,tag,text,start,end}], "words":[{text,start,end,seg,tag}]}
  --out-srt    optional segment-level SRT

Script JSON format:
{
  "voice": "en-US-AndrewMultilingualNeural",
  "defaults": {"rate": "+8%", "pitch": "+16Hz"},
  "segments": [
    {"id": "s01", "text": "In this town, you farm to feed your cats.", "pause": 0.30, "tag": "act1"},
    {"id": "drop", "silence": 0.60},
    {"id": "r01", "text": "...", "pause": 0.35, "rate": "-2%", "pitch": "+8Hz", "tag": "reveal"}
  ]
}
If "pause" is omitted it is derived from the final punctuation:
  "..." -> 0.55s | . ! ? -> 0.40s | , ; : -> 0.20s | otherwise 0.12s
"""

import argparse
import array
import asyncio
import hashlib
import json
import math
import os
import subprocess
import wave

import edge_tts

SR = 48000
CH = 2


def default_pause(text):
    t = text.rstrip()
    if t.endswith("...") or t.endswith("\u2026"):
        return 0.55
    if t[-1:] in ".!?":
        return 0.40
    if t[-1:] in ",;:":
        return 0.20
    return 0.12


async def synth_segment(seg, cache_dir, sem):
    key = hashlib.sha1(f"{seg['voice']}|{seg['rate']}|{seg['pitch']}|{seg['text']}".encode()).hexdigest()[:16]
    mp3 = os.path.join(cache_dir, f"{seg['id']}-{key}.mp3")
    meta = mp3 + ".json"
    if os.path.exists(mp3) and os.path.exists(meta) and os.path.getsize(mp3) > 500:
        with open(meta, encoding="utf-8") as f:
            return mp3, json.load(f)
    async with sem:
        last_err = None
        for attempt in range(5):
            try:
                comm = edge_tts.Communicate(seg["text"], seg["voice"], rate=seg["rate"],
                                            pitch=seg["pitch"], boundary="WordBoundary")
                words = []
                with open(mp3, "wb") as f:
                    async for chunk in comm.stream():
                        if chunk["type"] == "audio":
                            f.write(chunk["data"])
                        elif chunk["type"] == "WordBoundary":
                            st = chunk["offset"] / 1e7
                            words.append({"text": chunk["text"], "start": st,
                                          "end": st + chunk["duration"] / 1e7})
                if not words or os.path.getsize(mp3) < 500:
                    raise RuntimeError("empty synthesis")
                with open(meta, "w", encoding="utf-8") as f:
                    json.dump(words, f)
                print(f"  [tts] {seg['id']}: {len(words)} words", flush=True)
                return mp3, words
            except Exception as e:  # network hiccups: retry with backoff
                last_err = e
                await asyncio.sleep(2.0 * (attempt + 1))
        raise RuntimeError(f"TTS failed for {seg['id']}: {last_err}")


def decode_pcm(mp3):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", mp3, "-f", "s16le", "-ac", str(CH),
                          "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return array.array("h", raw)


def energy_bounds(pcm, thresh_db=-42.0, win_s=0.01):
    """Return (first_active_sample_frame, last_active_sample_frame) by RMS window energy."""
    frames = len(pcm) // CH
    win = int(SR * win_s)
    thr = (10 ** (thresh_db / 20.0)) * 32767.0
    thr2 = thr * thr
    first, last = None, None
    for w0 in range(0, frames, win):
        w1 = min(frames, w0 + win)
        s = 0.0
        seg = pcm[w0 * CH:w1 * CH]
        for v in seg[::2]:  # left channel is enough
            s += v * v
        rms2 = s / max(1, (w1 - w0))
        if rms2 > thr2:
            if first is None:
                first = w0
            last = w1
    if first is None:
        return 0, frames
    return first, last


def build(script_path, out_wav, out_json, out_srt=None, cache_dir=None, concurrency=4):
    with open(script_path, encoding="utf-8") as f:
        spec = json.load(f)
    voice = spec.get("voice", "en-US-AndrewMultilingualNeural")
    dflt = spec.get("defaults", {})
    segs = []
    for s in spec["segments"]:
        s = dict(s)
        if "silence" not in s:
            s.setdefault("voice", voice)
            s.setdefault("rate", dflt.get("rate", "+0%"))
            s.setdefault("pitch", dflt.get("pitch", "+0Hz"))
            s.setdefault("tag", dflt.get("tag", "vo"))
            if "pause" not in s:
                s["pause"] = default_pause(s["text"])
        segs.append(s)

    cache_dir = cache_dir or os.path.join(os.path.dirname(os.path.abspath(out_wav)), ".tts-cache")
    os.makedirs(cache_dir, exist_ok=True)

    async def run_all():
        sem = asyncio.Semaphore(concurrency)
        tasks = [synth_segment(s, cache_dir, sem) for s in segs if "silence" not in s]
        return await asyncio.gather(*tasks)

    results = iter(asyncio.run(run_all()))

    master = array.array("h")
    t_cursor = 0.0
    seg_out, words_out = [], []
    for s in segs:
        if "silence" in s:
            n = int(round(s["silence"] * SR))
            master.extend(array.array("h", bytes(n * CH * 2)))
            seg_out.append({"id": s["id"], "tag": "silence", "text": "", "start": t_cursor,
                            "end": t_cursor + s["silence"]})
            t_cursor += s["silence"]
            continue
        mp3, words = next(results)
        pcm = decode_pcm(mp3)
        f0, f1 = energy_bounds(pcm)
        # Never cut inside a word: keep a small pad around the first/last word boundary.
        f0 = max(0, min(f0, int((words[0]["start"] - 0.03) * SR)) - int(0.02 * SR))
        f1 = min(len(pcm) // CH, max(f1, int((words[-1]["end"] + 0.04) * SR)) + int(0.05 * SR))
        clip = array.array("h", pcm[f0 * CH:f1 * CH])
        # Apply 4ms micro-fade at both ends of clip to prevent any splice click
        fade_frames = min(int(0.004 * SR), len(clip) // (2 * CH))
        for fi in range(fade_frames):
            g = fi / max(1, fade_frames)
            for ch_i in range(CH):
                clip[fi * CH + ch_i] = int(clip[fi * CH + ch_i] * g)
                end_idx = (len(clip) // CH - 1 - fi) * CH + ch_i
                clip[end_idx] = int(clip[end_idx] * g)
        lead = f0 / SR
        seg_start = t_cursor
        for w in words:
            words_out.append({"text": w["text"], "start": round(seg_start + w["start"] - lead, 3),
                              "end": round(seg_start + w["end"] - lead, 3), "seg": s["id"], "tag": s["tag"]})
        master.extend(clip)
        t_cursor += len(clip) / CH / SR
        seg_out.append({"id": s["id"], "tag": s["tag"], "text": s["text"], "start": round(seg_start, 3),
                        "end": round(t_cursor, 3)})
        pause_n = int(round(s["pause"] * SR))
        master.extend(array.array("h", bytes(pause_n * CH * 2)))
        t_cursor += s["pause"]

    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(CH)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(master.tobytes())

    duration = len(master) / CH / SR
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump({"duration": round(duration, 3), "segments": seg_out, "words": words_out}, f, indent=1)

    if out_srt:
        def ts(x):
            ms = int(round(x * 1000))
            return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
        with open(out_srt, "w", encoding="utf-8") as f:
            k = 1
            for s in seg_out:
                if s["tag"] == "silence":
                    continue
                f.write(f"{k}\n{ts(s['start'])} --> {ts(s['end'])}\n{s['text']}\n\n")
                k += 1
    print(f"[ok] {out_wav} ({duration:.2f}s, {len(words_out)} words, {len(seg_out)} segments)")
    return duration


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Pause-accurate Edge TTS with word timings")
    ap.add_argument("script")
    ap.add_argument("--out-wav", required=True)
    ap.add_argument("--out-json", required=True)
    ap.add_argument("--out-srt")
    ap.add_argument("--cache-dir")
    ap.add_argument("--concurrency", type=int, default=4)
    a = ap.parse_args()
    build(a.script, a.out_wav, a.out_json, a.out_srt, a.cache_dir, a.concurrency)
