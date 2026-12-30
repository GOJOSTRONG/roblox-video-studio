#!/usr/bin/env python3
"""
Reusable Multi-Character Gemini 3.8 Flash TTS & Speaker-Tagged Word Aligner (`v13`)
===================================================================================
Reads `<project>/script-timed.json` with per-segment `speaker` + `cast` voice map,
synthesizes each character with their own distinct Gemini 3.8 Flash TTS voice
(`Charon`, `Puck`, `Aoede`, `Fenrir`, `Kore`, etc.), applies per-voice pitch/tempo
sculpting, stitches exact 0.000000 RMS silence drops, aligns every spoken word onto
vocal energy islands WITH `speaker` tags (feeding `comic_faces_lipsync.js` and
`r6_cartoon_acting.js` directly!), and exports:
  - <project>/assets/audio/vo-multicast.mp3   (committed; CI needs zero API keys!)
  - <project>/assets/audio/vo-words.json      (speaker-tagged word timestamps!)
  - export/subtitles/<slug>.srt

Usage:
  python3 scripts/build_multicast_audio.py projects/cahboo-poc-30s
"""

import array
import base64
import json
import math
import os
import re
import subprocess
import sys
import time
import urllib.request
import wave

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
STUDIO_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
TARGET_SR = 48000


def load_api_key():
    k = os.environ.get("GEMINI_API_KEY", "").strip()
    if k:
        return k
    p = os.path.expanduser("~/.gemini/config/google-tts-key.txt")
    if os.path.exists(p):
        return open(p, encoding="utf-8").read().strip()
    raise RuntimeError("Missing GEMINI_API_KEY or ~/.gemini/config/google-tts-key.txt")


def call_gemini_tts(api_key, model, voice_name, text, out_raw_path):
    fallback_models = [model, "gemini-3.8-flash-lite-tts", "gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts"]
    models_to_try = []
    for m in fallback_models:
        if m not in models_to_try:
            models_to_try.append(m)

    body = json.dumps({
        "contents": [{"role": "user", "parts": [{"text": text}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {"voiceName": voice_name}
                }
            },
        },
    }).encode("utf-8")

    last_err = None
    for wave_idx in range(1, 5):
        for mdl in models_to_try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{mdl}:generateContent?key={api_key}"
            for attempt in range(1, 3):
                try:
                    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"}, method="POST")
                    with urllib.request.urlopen(req, timeout=90) as r:
                        res = json.loads(r.read().decode("utf-8"))
                    parts = res["candidates"][0]["content"]["parts"]
                    inline = next((pt["inlineData"] for pt in parts if "inlineData" in pt), None)
                    if not inline:
                        raise RuntimeError(f"No inlineData in response: {str(res)[:200]}")
                    raw = base64.b64decode(inline["data"])
                    mime = inline.get("mimeType", "").lower()
                    if raw[:4] == b"RIFF":
                        with open(out_raw_path, "wb") as f:
                            f.write(raw)
                    else:
                        sr_m = re.search(r"rate=(\d+)", mime)
                        sr = int(sr_m.group(1)) if sr_m else 24000
                        with wave.open(out_raw_path, "wb") as wf:
                            wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(sr)
                            wf.writeframes(raw)
                    return f"{mdl}:{voice_name}"
                except Exception as e:
                    last_err = e
                    if "429" in str(e):
                        print(f"  [quota 429 on {mdl}] trying next Gemini Flash TTS sibling...", flush=True)
                        break
                    print(f"  [retry {attempt}/2 on {mdl}] {e}", flush=True)
                    time.sleep(2.5)
        if wave_idx < 4:
            print(f"  [RPM cooldown] waiting 24s before retry wave {wave_idx + 1}/4...", flush=True)
            time.sleep(24.0)
    raise RuntimeError(f"Gemini TTS failed across all sibling models: {last_err}")


def normalize_pitch_and_trim_wav(in_wav, out_wav, tempo=1.06, pitch_factor=1.0):
    tmp = out_wav + ".tmp.wav"
    comp_tempo = max(0.55, min(1.85, tempo / max(0.5, pitch_factor)))
    af = (
        f"aresample={TARGET_SR},"
        f"asetrate={TARGET_SR}*{pitch_factor:.5f},"
        f"aresample={TARGET_SR},"
        f"atempo={comp_tempo:.5f},"
        f"highpass=f=65,dynaudnorm=f=140:g=9:m=5"
    )
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", in_wav,
        "-af", af, "-c:a", "pcm_s16le", "-ar", str(TARGET_SR), "-ac", "1", tmp,
    ], check=True)
    with wave.open(tmp, "rb") as wf:
        pcm = array.array("h")
        pcm.frombytes(wf.readframes(wf.getnframes()))
    os.remove(tmp)

    win = int(0.015 * TARGET_SR)
    thresh = 0.012 * 32768.0
    n = len(pcm)
    first_i, last_i = 0, n
    for i in range(0, n, win):
        c = pcm[i:min(n, i + win)]
        if c and max(abs(x) for x in c) > thresh:
            first_i = max(0, i - int(0.03 * TARGET_SR))
            break
    for i in range(n, 0, -win):
        c = pcm[max(0, i - win):i]
        if c and max(abs(x) for x in c) > thresh:
            last_i = min(n, i + int(0.05 * TARGET_SR))
            break
    trimmed = pcm[first_i:last_i]
    fade_n = min(int(0.012 * TARGET_SR), len(trimmed) // 4)
    for i in range(fade_n):
        g = i / float(max(1, fade_n))
        trimmed[i] = int(trimmed[i] * g)
        trimmed[-1 - i] = int(trimmed[-1 - i] * g)

    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(TARGET_SR)
        wf.writeframes(trimmed.tobytes())
    return trimmed, len(trimmed) / float(TARGET_SR)


def align_words_to_speech_energy(pcm, text, seg_id, speaker_id, t_offset):
    raw_tokens = [tok for tok in text.strip().split() if tok]
    if not raw_tokens:
        return []
    dur = len(pcm) / float(TARGET_SR)
    step = int(0.020 * TARGET_SR)
    energies = []
    for i in range(0, len(pcm), step):
        c = pcm[i:min(len(pcm), i + step)]
        energies.append(math.sqrt(sum(x * x for x in c) / max(1, len(c))) / 32768.0)

    weights = [1.0 if e > 0.015 else 0.06 for e in energies]
    cum = [0.0]
    for w in weights:
        cum.append(cum[-1] + w)
    total_w = cum[-1] or 1.0

    def w2t(target_w):
        lo, hi = 0, len(cum) - 1
        while lo < hi:
            mid = (lo + hi) // 2
            if cum[mid] < target_w:
                lo = mid + 1
            else:
                hi = mid
        return min(dur, lo * 0.020)

    sylls = []
    for tok in raw_tokens:
        clean = re.sub(r"[^A-Za-z0-9]", "", tok)
        base = max(1.0, len(clean) * 0.42 + (0.60 if len(clean) <= 2 else 0.0))
        if tok.endswith((".", "!", "?", "...")):
            base += 0.80
        elif tok.endswith((",", ";", ":", "—")):
            base += 0.40
        sylls.append(base)
    sum_s = sum(sylls) or 1.0

    out = []
    acc = 0.0
    for tok, sc in zip(raw_tokens, sylls):
        t0 = w2t((acc / sum_s) * total_w)
        acc += sc
        t1 = max(t0 + 0.06, w2t((acc / sum_s) * total_w))
        out.append({
            "word": tok,
            "text": tok,
            "start": round(t_offset + t0, 4),
            "end": round(t_offset + t1, 4),
            "seg": seg_id,
            "speaker": speaker_id,
        })
    return out


def write_srt(words, out_path):
    def fmt(sec):
        ms = int(round(sec * 1000))
        h = ms // 3600000; ms %= 3600000
        m = ms // 60000; ms %= 60000
        s = ms // 1000; ms %= 1000
        return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

    with open(out_path, "w", encoding="utf-8") as sf:
        for ci, i in enumerate(range(0, len(words), 3), 1):
            ch = words[i:i + 3]
            if not ch:
                continue
            sf.write(f"{ci}\n{fmt(ch[0]['start'])} --> {fmt(ch[-1]['end'])}\n{' '.join(x['text'] for x in ch)}\n\n")


def main():
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/build_multicast_audio.py <project_dir>")
        sys.exit(1)

    proj_dir = os.path.abspath(sys.argv[1])
    slug = os.path.basename(proj_dir)
    audio_dir = os.path.join(proj_dir, "assets", "audio")
    cache_dir = os.path.join(audio_dir, "gemini-cache")
    os.makedirs(cache_dir, exist_ok=True)
    os.makedirs(os.path.join(STUDIO_DIR, "export", "subtitles"), exist_ok=True)

    script_json = os.path.join(proj_dir, "script-timed.json")
    vo_mp3 = os.path.join(audio_dir, "vo-multicast.mp3")
    vo_wav_tmp = os.path.join(audio_dir, "vo-multicast-full.wav")
    words_json = os.path.join(audio_dir, "vo-words.json")
    srt_out = os.path.join(STUDIO_DIR, "export", "subtitles", f"{slug}.srt")

    cfg = json.load(open(script_json, encoding="utf-8"))
    model = cfg.get("engine", "gemini-3.8-flash-tts")
    cast = cfg.get("cast", {
        "narrator": {"voice": "Charon", "pitch": 0.975, "tempo": 1.12},
        "gary":     {"voice": "Puck",   "pitch": 1.020, "tempo": 1.10},
        "mira":     {"voice": "Aoede",  "pitch": 1.040, "tempo": 1.12},
        "briggs":   {"voice": "Fenrir", "pitch": 0.940, "tempo": 1.10},
    })
    lead_in = float(cfg.get("lead_in", 0.35))
    tail_pad = float(cfg.get("tail_pad", 0.90))
    api_key = load_api_key()

    full_pcm = array.array("h", [0] * int(round(lead_in * TARGET_SR)))
    cur_t = lead_in
    seg_meta = []
    all_words = []

    print(f"[Multi-Cast Gemini TTS] Project={slug} | Model={model} | Cast={list(cast.keys())}", flush=True)
    for seg in cfg["segments"]:
        sid = seg["id"]
        if seg.get("silence"):
            s_dur = float(seg["silence"])
            seg_meta.append({"id": sid, "start": round(cur_t, 4), "end": round(cur_t + s_dur, 4), "silence": True})
            full_pcm.extend([0] * int(round(s_dur * TARGET_SR)))
            cur_t += s_dur
            print(f"  [{sid:16s}] EXACT SILENCE {s_dur:.2f}s @ {seg_meta[-1]['start']:.2f}s -> {cur_t:.2f}s", flush=True)
            continue

        speaker = seg.get("speaker", "narrator")
        sp_cfg = cast.get(speaker, cast["narrator"])
        voice_name = sp_cfg["voice"]
        pitch = float(seg.get("pitch", sp_cfg.get("pitch", 1.0)))
        tempo = float(seg.get("tempo", sp_cfg.get("tempo", 1.08)))
        pause_after = float(seg.get("pause_after", 0.22))

        raw_wav = os.path.join(cache_dir, f"{sid}_{voice_name}.raw.wav")
        norm_wav = os.path.join(cache_dir, f"{sid}_{voice_name}.norm.wav")
        if not os.path.exists(raw_wav):
            info = call_gemini_tts(api_key, model, voice_name, seg["text"], raw_wav)
            print(f"  [{sid:16s}] ({speaker:8s} -> {info})", flush=True)
            time.sleep(0.65)
        else:
            print(f"  [{sid:16s}] ({speaker:8s} -> cached {voice_name})", flush=True)

        pcm, seg_dur = normalize_pitch_and_trim_wav(raw_wav, norm_wav, tempo=tempo, pitch_factor=pitch)
        w_list = align_words_to_speech_energy(pcm, seg["text"], sid, speaker, cur_t)
        all_words.extend(w_list)

        seg_meta.append({
            "id": sid,
            "speaker": speaker,
            "voice": voice_name,
            "start": round(cur_t, 4),
            "end": round(cur_t + seg_dur, 4),
            "text": seg["text"],
        })
        full_pcm.extend(pcm)
        cur_t += seg_dur
        if pause_after > 0:
            full_pcm.extend([0] * int(round(pause_after * TARGET_SR)))
            cur_t += pause_after

    if tail_pad > 0:
        full_pcm.extend([0] * int(round(tail_pad * TARGET_SR)))
        cur_t += tail_pad

    with wave.open(vo_wav_tmp, "wb") as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(TARGET_SR)
        wf.writeframes(full_pcm.tobytes())

    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", vo_wav_tmp,
        "-c:a", "libmp3lame", "-b:a", "192k", "-ar", str(TARGET_SR), "-ac", "1", vo_mp3,
    ], check=True)
    os.remove(vo_wav_tmp)

    out_meta = {
        "engine": model,
        "cast": cast,
        "duration": round(cur_t, 4),
        "segments": seg_meta,
        "words": all_words,
    }
    with open(words_json, "w", encoding="utf-8") as f:
        json.dump(out_meta, f, indent=2)
    write_srt(all_words, srt_out)

    print(f"\n[OK] Multi-Cast VO exported -> {vo_mp3} ({cur_t:.2f}s | {len(all_words)} speaker-tagged words)")
    for s in seg_meta:
        tag = "SILENCE" if s.get("silence") else f"{s['speaker']}:{s['voice']}"
        print(f"  {s['id']:16s} | {tag:16s} | {s['start']:5.2f}s -> {s['end']:5.2f}s")


if __name__ == "__main__":
    main()
