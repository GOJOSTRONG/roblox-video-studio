#!/usr/bin/env python3
"""
Master Audio, Custom Sprites & 3-Minute Duration Lock Builder for 'In This Town: CAT KING'.
1. Regenerates all 24 custom v5 sprites (build_cat_king_sprites.py)
2. Synthesizes signature channel voiceover (en-US-AndrewMultilingualNeural + 1.09x pitch sparkle!)
3. Calibrates cleanly under YouTube's 3:00 (178.5s) cap if needed, scaling vo-words.json + .srt + segments identically!
4. Synthesizes custom 3-minute orchestral Cat King BGM & event-synced SFX (12kHz -> 48kHz)
5. Mixes sidechain-ducked score + voiceover, masters to -14 LUFS / -1.5 dBTP, and hard-zeroes BOTH silence drops to 0.000000 RMS!
"""
import array
import json
import math
import os
import subprocess
import sys
import wave

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
STUDIO_DIR = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
AUDIO_DIR = os.path.join(PROJ_DIR, "assets", "audio")
os.makedirs(AUDIO_DIR, exist_ok=True)
os.makedirs(os.path.join(STUDIO_DIR, "export", "subtitles"), exist_ok=True)

SPRITE_SCRIPT = os.path.join(PROJ_DIR, "build_cat_king_sprites.py")
TTS_SCRIPT = os.path.join(STUDIO_DIR, ".agents", "skills", "edge-tts-voiceover", "scripts", "tts_timed.py")
if not os.path.exists(TTS_SCRIPT):
    TTS_SCRIPT = os.path.expanduser("~/.agents/skills/edge-tts-voiceover/scripts/tts_timed.py")
BGM_GEN = os.path.join(PROJ_DIR, "generate_cat_king_bgm.py")

SCRIPT_JSON = os.path.join(PROJ_DIR, "script-timed.json")
VO_RAW = os.path.join(AUDIO_DIR, "vo-raw.wav")
VO_SIG = os.path.join(AUDIO_DIR, "vo-signature.wav")
WORDS_JSON = os.path.join(AUDIO_DIR, "vo-words.json")
SRT_OUT = os.path.join(STUDIO_DIR, "export", "subtitles", "cat-king.srt")
BGM_12K = os.path.join(AUDIO_DIR, "bgm-cat-king-12k.wav")
BGM_48K = os.path.join(AUDIO_DIR, "bgm-cat-king.wav")
MIX_RAW = os.path.join(AUDIO_DIR, "master-raw.wav")
MIX_OUT = os.path.join(AUDIO_DIR, "master-mix.wav")

FFMPEG = "ffmpeg"
MAX_SHORTS_CAP = 178.2  # Safe exact ~3:00 target under YouTube's strict 180.0s Shorts cap!


def fmt_srt_time(sec):
    ms = max(0, int(round(sec * 1000)))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def write_srt_from_words(words, srt_path):
    lines = []
    idx = 1
    chunk = []
    for w in words:
        chunk.append(w)
        last_txt = chunk[-1].get("text") or chunk[-1].get("word") or ""
        if len(chunk) >= 4 or last_txt.endswith((".", "!", "?", "—")):
            t0 = chunk[0]["start"]
            t1 = max(t0 + 0.15, chunk[-1]["end"])
            txt = " ".join((x.get("text") or x.get("word") or "") for x in chunk)
            lines.append(f"{idx}\n{fmt_srt_time(t0)} --> {fmt_srt_time(t1)}\n{txt}\n")
            idx += 1
            chunk = []
    if chunk:
        t0, t1 = chunk[0]["start"], max(chunk[0]["start"] + 0.15, chunk[-1]["end"])
        txt = " ".join((x.get("text") or x.get("word") or "") for x in chunk)
        lines.append(f"{idx}\n{fmt_srt_time(t0)} --> {fmt_srt_time(t1)}\n{txt}\n")
    with open(srt_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))


def zero_silence_window(wav_path, t_start, t_end):
    with wave.open(wav_path, "rb") as wf:
        params = wf.getparams()
        sr, ch, nf = wf.getframerate(), wf.getnchannels(), wf.getnframes()
        pcm = array.array("h")
        pcm.frombytes(wf.readframes(nf))
    f0 = max(0, int(round((t_start - 0.015) * sr)))
    f1 = min(nf, int(round((t_end + 0.010) * sr)))
    for i in range(f0 * ch, f1 * ch):
        pcm[i] = 0
    with wave.open(wav_path, "wb") as wf:
        wf.setparams(params)
        wf.writeframes(pcm.tobytes())
    sq = sum(pcm[i] * pcm[i] for i in range(f0 * ch, f1 * ch))
    return nf / sr, math.sqrt(sq / max(1, (f1 - f0) * ch)) / 32768.0


def main():
    print("[0/4] Generating 24 custom CAT KING v5 sprites & world textures...", flush=True)
    subprocess.run([sys.executable, SPRITE_SCRIPT], check=True)

    print("[1/4] Synthesizing signature channel voiceover (en-US-AndrewMultilingualNeural)...", flush=True)
    subprocess.run([
        sys.executable, TTS_SCRIPT, SCRIPT_JSON,
        "--out-wav", VO_RAW, "--out-json", WORDS_JSON, "--out-srt", SRT_OUT, "--concurrency", "4",
    ], check=True)

    with open(WORDS_JSON, encoding="utf-8") as f:
        wd = json.load(f)
    raw_dur = float(wd["duration"])

    # Compute gentle tempo factor ONLY if raw_dur > MAX_SHORTS_CAP (keeps exact 1.09x brand pitch sparkle!)
    speed = 1.0
    if raw_dur > MAX_SHORTS_CAP:
        speed = min(1.22, raw_dur / (MAX_SHORTS_CAP - 0.6))
        print(f"  [Calibrate] Raw VO={raw_dur:.2f}s -> applying gentle tempo {speed:.4f}x -> target {raw_dur/speed:.2f}s (<= 3:00 cap!)", flush=True)

    # Signature 1.09x pitch sparkle combined seamlessly with exact 3:00 tempo calibration!
    eff_atempo = 0.91743119 * speed
    subprocess.run([
        FFMPEG, "-y", "-v", "error", "-i", VO_RAW,
        "-af", f"asetrate=48000*1.09,aresample=48000,atempo={eff_atempo:.6f}",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", VO_SIG,
    ], check=True)

    if abs(speed - 1.0) > 1e-4:
        wd["duration"] = round(raw_dur / speed, 4)
        for s in wd.get("segments", []):
            s["start"] = round(s["start"] / speed, 4)
            s["end"] = round(s["end"] / speed, 4)
        for w in wd.get("words", []):
            w["start"] = round(w["start"] / speed, 4)
            w["end"] = round(w["end"] / speed, 4)
        with open(WORDS_JSON, "w", encoding="utf-8") as f:
            json.dump(wd, f, indent=2)
        write_srt_from_words(wd.get("words", []), SRT_OUT)

    sm = {s["id"]: s for s in wd["segments"]}
    dur = float(wd["duration"])

    tiger_egg_t = sm["s02"]["start"] + (sm["s02"]["end"] - sm["s02"]["start"]) * 0.36
    scanner_t   = sm["s03"]["start"] + (sm["s03"]["end"] - sm["s03"]["start"]) * 0.68
    rain_start  = sm["s05"]["start"]
    hatch_t     = sm["s06"]["start"] + 0.25
    arena_start = sm["s07"]["start"]
    d1_s, d1_e  = sm["drop_twist1"]["start"], sm["drop_twist1"]["end"]
    evelyn_t    = sm["s11"]["start"] + 1.8
    tom_t       = sm["s12"]["start"] + 1.2
    portal_t    = sm["s13"]["start"] + 0.4
    sub_click_t = sm["s12"]["start"] + 2.4
    d2_s, d2_e  = sm["drop_twist3"]["start"], sm["drop_twist3"]["end"]

    print(
        f"[2/4] Synthesizing 3-min Cat King score ({dur:.2f}s | drop1={d1_s:.2f}..{d1_e:.2f}s | drop2={d2_s:.2f}..{d2_e:.2f}s)...",
        flush=True,
    )
    subprocess.run([
        sys.executable, BGM_GEN,
        "--out", BGM_12K,
        "--duration", f"{dur:.3f}",
        "--tiger-egg-t", f"{tiger_egg_t:.3f}",
        "--scanner-t", f"{scanner_t:.3f}",
        "--rain-start", f"{rain_start:.3f}",
        "--hatch-t", f"{hatch_t:.3f}",
        "--arena-start", f"{arena_start:.3f}",
        "--drop1-s", f"{d1_s:.3f}",
        "--drop1-e", f"{d1_e:.3f}",
        "--evelyn-t", f"{evelyn_t:.3f}",
        "--tom-t", f"{tom_t:.3f}",
        "--portal-t", f"{portal_t:.3f}",
        "--sub-click-t", f"{sub_click_t:.3f}",
        "--drop2-s", f"{d2_s:.3f}",
        "--drop2-e", f"{d2_e:.3f}",
    ], check=True)

    subprocess.run([
        FFMPEG, "-y", "-v", "error", "-i", BGM_12K,
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", BGM_48K,
    ], check=True)

    print("[3/4] Mixing signature voice + sidechain-ducked Cat King score...", flush=True)
    fc = (
        "[0:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=1.18,asplit=2[vo_m][vo_s];"
        "[1:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=0.84[bg_p];"
        "[bg_p][vo_s]sidechaincompress=threshold=0.025:ratio=4.2:attack=30:release=240:makeup=1[bg_d];"
        "[vo_m][bg_d]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.94[mix]"
    )
    subprocess.run([
        FFMPEG, "-y", "-v", "error", "-i", VO_SIG, "-i", BGM_48K,
        "-filter_complex", fc, "-map", "[mix]",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_RAW,
    ], check=True)

    print("[4/4] Mastering to -14 LUFS / -1.5 dBTP & hard-zeroing BOTH twist silence drops...", flush=True)
    subprocess.run([
        FFMPEG, "-y", "-v", "error", "-i", MIX_RAW,
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_OUT,
    ], check=True)

    final_dur, rms1 = zero_silence_window(MIX_OUT, d1_s, d1_e)
    final_dur, rms2 = zero_silence_window(MIX_OUT, d2_s, d2_e)
    if os.path.exists(BGM_12K):
        os.remove(BGM_12K)
    print(f"[DONE] Master Audio -> {MIX_OUT} ({final_dur:.2f}s | drop1 RMS={rms1:.6f} | drop2 RMS={rms2:.6f})")


if __name__ == "__main__":
    main()
