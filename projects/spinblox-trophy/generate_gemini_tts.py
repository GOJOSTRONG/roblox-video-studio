#!/usr/bin/env python3
"""
Gemini 3.8 Flash TTS Voiceover & Lowered-Pitch Sculptor (Episode 8: spinblox-trophy)
====================================================================================
Calls `models/gemini-3.8-flash-tts` (`Charon`, pure transcript-only input so ZERO
stage directions are read aloud!), trims edge silence, applies clean cinematic
lowered pitch (-3.5% / 0.965x with tempo preserved!), adds a 1.35s cold-open visual
lead-in, stitches the exact 0.62s dead silence drop, aligns every word onto vocal
energy islands, and exports:
  - projects/spinblox-trophy/assets/audio/vo-gemini.mp3  (compact 192k MP3 for CI)
  - projects/spinblox-trophy/assets/audio/vo-words.json  (word + segment timestamps)
  - export/subtitles/spinblox-trophy.srt
"""
import array
import base64
import json
import math
import os
import re
import subprocess
import time
import urllib.request
import wave

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
STUDIO_DIR = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
AUDIO_DIR = os.path.join(PROJ_DIR, "assets", "audio")
CACHE_DIR = os.path.join(AUDIO_DIR, "gemini-cache")
os.makedirs(CACHE_DIR, exist_ok=True)
os.makedirs(os.path.join(STUDIO_DIR, "export", "subtitles"), exist_ok=True)

SCRIPT_JSON = os.path.join(PROJ_DIR, "script-timed.json")
VO_MP3      = os.path.join(AUDIO_DIR, "vo-gemini.mp3")
VO_WAV_TMP  = os.path.join(AUDIO_DIR, "vo-gemini-full.wav")
WORDS_JSON  = os.path.join(AUDIO_DIR, "vo-words.json")
SRT_OUT     = os.path.join(STUDIO_DIR, "export", "subtitles", "spinblox-trophy.srt")

TARGET_SR = 48000
COLD_OPEN_LEAD_IN = 1.35  # 1.35s rapid visual flashes before "Never drop the cup."


def load_api_key():
    k = os.environ.get("GEMINI_API_KEY", "").strip()
    if k:
        return k
    p = os.path.expanduser("~/.gemini/config/google-tts-key.txt")
    if os.path.exists(p):
        return open(p, encoding="utf-8").read().strip()
    raise RuntimeError("Missing GEMINI_API_KEY or ~/.gemini/config/google-tts-key.txt")


def call_gemini_tts(api_key, model, voice_name, text, out_raw_path):
    fallback_models = [model, "gemini-3.8-flash-lite-tts", "gemini-3.1-flash-tts-preview"]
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
                return f"{mdl}:{mime}"
            except Exception as e:
                last_err = e
                if "429" in str(e):
                    print(f"  [quota 429 on {mdl}] switching to next Gemini Flash TTS sibling...", flush=True)
                    break
                print(f"  [retry {attempt}/2 on {mdl}] {e}", flush=True)
                time.sleep(3.0)
    raise RuntimeError(f"Gemini TTS failed across all sibling models: {last_err}")


def normalize_pitch_and_trim_wav(in_wav, out_wav, tempo=1.0, pitch_factor=0.965):
    """
    Applies clean -3.5% lowered pitch (asetrate=48000*0.965 -> aresample=48000 ->
    atempo=tempo/0.965 to preserve exact natural speaking rhythm) and trims edge silence.
    """
    tmp = out_wav + ".tmp.wav"
    comp_tempo = max(0.55, min(1.85, tempo / max(0.5, pitch_factor)))
    af = (
        f"aresample={TARGET_SR},"
        f"asetrate={TARGET_SR}*{pitch_factor:.5f},"
        f"aresample={TARGET_SR},"
        f"atempo={comp_tempo:.5f},"
        f"highpass=f=60,dynaudnorm=f=150:g=9:m=5"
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
            first_i = max(0, i - int(0.04 * TARGET_SR))
            break
    for i in range(n, 0, -win):
        c = pcm[max(0, i - win):i]
        if c and max(abs(x) for x in c) > thresh:
            last_i = min(n, i + int(0.06 * TARGET_SR))
            break
    trimmed = pcm[first_i:last_i]
    fade_n = min(int(0.014 * TARGET_SR), len(trimmed) // 4)
    for i in range(fade_n):
        g = i / float(max(1, fade_n))
        trimmed[i] = int(trimmed[i] * g)
        trimmed[-1 - i] = int(trimmed[-1 - i] * g)

    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(TARGET_SR)
        wf.writeframes(trimmed.tobytes())
    return trimmed, len(trimmed) / float(TARGET_SR)


def align_words_to_speech_energy(pcm, text, seg_id, t_offset):
    raw_tokens = [tok for tok in text.strip().split() if tok]
    if not raw_tokens:
        return []
    dur = len(pcm) / float(TARGET_SR)
    step = int(0.020 * TARGET_SR)
    energies = []
    for i in range(0, len(pcm), step):
        c = pcm[i:min(len(pcm), i + step)]
        energies.append(math.sqrt(sum(x * x for x in c) / max(1, len(c))) / 32768.0)

    weights = [1.0 if e > 0.015 else 0.07 for e in energies]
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

    tok_w = []
    for tok in raw_tokens:
        clean = re.sub(r"[^a-zA-Z0-9]", "", tok)
        base = max(1.8, len(clean) ** 0.85)
        if "..." in tok:
            base += 2.2
        elif tok.endswith((".", "!", "?")):
            base += 1.5
        elif tok.endswith(","):
            base += 0.85
        tok_w.append(base)
    sum_tw = sum(tok_w) or 1.0

    out = []
    acc = 0.0
    for tok, tw in zip(raw_tokens, tok_w):
        w0 = (acc / sum_tw) * total_w
        acc += tw
        w1 = (acc / sum_tw) * total_w
        ts0 = t_offset + w2t(w0)
        ts1 = t_offset + max(w2t(w0) + 0.08, w2t(w1))
        disp = tok.replace("...", "").strip() or tok
        out.append({"text": disp, "start": round(ts0, 4), "end": round(ts1, 4), "seg": seg_id})
    return out


def write_srt(words, path_out):
    def fmt(sec):
        ms = int(round(sec * 1000))
        h = ms // 3600000; ms %= 3600000
        m = ms // 60000; ms %= 60000
        s = ms // 1000; ms %= 1000
        return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"
    lines = []
    idx = 1
    for i in range(0, len(words), 3):
        ch = words[i:i + 3]
        if ch:
            lines.append(f"{idx}\n{fmt(ch[0]['start'])} --> {fmt(ch[-1]['end'])}\n{' '.join(w['text'] for w in ch)}\n")
            idx += 1
    with open(path_out, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))


def main():
    api_key = load_api_key()
    cfg = json.load(open(SCRIPT_JSON, encoding="utf-8"))
    model = cfg.get("engine", "gemini-3.8-flash-tts")
    voice = cfg.get("voice", "Charon")
    pitch_factor = float(cfg.get("pitch_factor", 0.965))

    print(f"=== GENERATING EPISODE 8 VOICEOVER ({model} / voice={voice} / pitch={pitch_factor:.3f}x) ===", flush=True)
    full_pcm = array.array("h")
    segments_out = []
    words_out = []
    cursor = 0.0

    # 1.35s Cold-Open visual snap lead-in before "Never drop the cup."
    full_pcm.extend([0] * int(round(COLD_OPEN_LEAD_IN * TARGET_SR)))
    cursor += COLD_OPEN_LEAD_IN

    for seg in cfg["segments"]:
        sid = seg["id"]
        if "silence" in seg:
            sdur = float(seg["silence"])
            full_pcm.extend([0] * int(round(sdur * TARGET_SR)))
            segments_out.append({"id": sid, "start": round(cursor, 4), "end": round(cursor + sdur, 4), "silence": sdur})
            print(f"  [SILENCE] {sid:14s} | {cursor:6.2f}s -> {cursor + sdur:6.2f}s ({sdur:.2f}s)", flush=True)
            cursor += sdur
            continue

        text = seg["text"]
        tempo = float(seg.get("tempo", 1.0))
        raw_wav = os.path.join(CACHE_DIR, f"{sid}.raw.wav")
        clean_wav = os.path.join(CACHE_DIR, f"{sid}.clean.wav")
        if os.path.exists(raw_wav) and os.path.getsize(raw_wav) > 15000:
            mime = "cached-wav"
            print(f"  [CACHE]   {sid:14s} | reusing cached audio", flush=True)
        else:
            print(f"  [TTS]     {sid:14s} | calling {model} (tempo={tempo:.2f}x, pitch={pitch_factor:.3f}x)...", flush=True)
            mime = call_gemini_tts(api_key, model, voice, text, raw_wav)
            time.sleep(3.0)
        pcm, sdur = normalize_pitch_and_trim_wav(raw_wav, clean_wav, tempo=tempo, pitch_factor=pitch_factor)

        t0 = cursor
        t1 = cursor + sdur
        full_pcm.extend(pcm)
        words_out.extend(align_words_to_speech_energy(pcm, text, sid, t0))
        segments_out.append({"id": sid, "start": round(t0, 4), "end": round(t1, 4), "text": text})
        print(f"            {sid:14s} | OK ({mime}) | {t0:6.2f}s -> {t1:6.2f}s ({sdur:.2f}s)", flush=True)
        cursor = t1

        pa = float(seg.get("pause_after", 0.0))
        if pa > 0:
            full_pcm.extend([0] * int(round(pa * TARGET_SR)))
            cursor += pa

    with wave.open(VO_WAV_TMP, "wb") as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(TARGET_SR)
        wf.writeframes(full_pcm.tobytes())

    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", VO_WAV_TMP,
        "-ac", "2", "-ar", str(TARGET_SR), "-c:a", "libmp3lame", "-b:a", "192k", VO_MP3,
    ], check=True)
    os.remove(VO_WAV_TMP)

    meta = {
        "engine": model,
        "voice": voice,
        "pitch_factor": pitch_factor,
        "duration": round(cursor, 4),
        "segments": segments_out,
        "words": words_out,
    }
    json.dump(meta, open(WORDS_JSON, "w", encoding="utf-8"), indent=2)
    write_srt(words_out, SRT_OUT)
    sz_kb = os.path.getsize(VO_MP3) / 1024.0
    print(f"\n[OK] Lowered-pitch Gemini 3.8 TTS complete -> {VO_MP3} ({sz_kb:.1f} KB, {cursor:.2f}s, {len(words_out)} words)")


if __name__ == "__main__":
    main()
