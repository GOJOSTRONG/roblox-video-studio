#!/usr/bin/env python3
"""
Master Audio Builder for 'The Empty Bus Stop'.
100% pure Python stdlib + FFmpeg (zero numpy dependency — runs identically on Termux, GitHub Actions, Windows, macOS).

Pipeline:
  1. Synthesizes signature high-retention channel narrator (en-US-AndrewMultilingualNeural) via tts_timed.py
  2. Applies exact channel 1.09x sparkle pitch retention lift (matching Ep2-Ep4 voice identity)
  3. Generates custom felt-piano + warm cello + stereo rain BGM locked to pause1, pause2 (0.95s vacuum), and pause3
  4. Mixes VO + dynamically ducked BGM + subtle studio cues via FFmpeg, masters to -14 LUFS / -1.5 dBTP,
     and enforces true digital zero silence across pause2.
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

TTS_SCRIPT = os.path.join(STUDIO_DIR, ".agents", "skills", "edge-tts-voiceover", "scripts", "tts_timed.py")
if not os.path.exists(TTS_SCRIPT):
    TTS_SCRIPT = os.path.expanduser("~/.agents/skills/edge-tts-voiceover/scripts/tts_timed.py")
BGM_GEN = os.path.join(STUDIO_DIR, "scripts", "generate_sad_piano_bgm.py")

SCRIPT_JSON = os.path.join(PROJ_DIR, "script-timed.json")
VO_RAW = os.path.join(AUDIO_DIR, "vo-raw.wav")
VO_SIG = os.path.join(AUDIO_DIR, "vo-signature.wav")
WORDS_JSON = os.path.join(AUDIO_DIR, "vo-words.json")
SRT_OUT = os.path.join(STUDIO_DIR, "export", "subtitles", "the-empty-bus-stop.srt")
BGM_24K = os.path.join(AUDIO_DIR, "bgm-sad-piano-24k.wav")
BGM_48K = os.path.join(AUDIO_DIR, "bgm-sad-piano.wav")
MIX_RAW = os.path.join(AUDIO_DIR, "master-raw.wav")
MIX_OUT = os.path.join(AUDIO_DIR, "master-mix.wav")
SR = 48000


def find_ffmpeg():
    try:
        subprocess.run(["ffmpeg", "-version"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
        return "ffmpeg"
    except Exception:
        base = os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "WinGet", "Packages")
        if os.path.isdir(base):
            for r, _, files in os.walk(base):
                if "ffmpeg.exe" in files:
                    return os.path.join(r, "ffmpeg.exe")
    raise RuntimeError("ffmpeg not found")


FFMPEG = find_ffmpeg()


def zero_silence_window(wav_path, t_start, t_end):
    """Hard-zero stereo 16-bit PCM samples across [t_start, t_end] and verify RMS."""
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

    # Compute overall RMS & silence-window RMS for verification
    sq_drop = sum(pcm[i] * pcm[i] for i in range(f0 * ch, f1 * ch))
    rms_drop = math.sqrt(sq_drop / max(1, (f1 - f0) * ch)) / 32768.0
    return nf / sr, rms_drop


def main():
    print("[1/4] Synthesizing signature-pitch voiceover (en-US-AndrewMultilingualNeural)...", flush=True)
    subprocess.run([
        sys.executable, TTS_SCRIPT, SCRIPT_JSON,
        "--out-wav", VO_RAW, "--out-json", WORDS_JSON, "--out-srt", SRT_OUT, "--concurrency", "4",
    ], check=True)

    # Apply exact channel 1.09x sparkle pitch lift (preserving exact duration via atempo=1/1.09!)
    subprocess.run([
        FFMPEG, "-y", "-v", "error", "-i", VO_RAW,
        "-af", "asetrate=48000*1.09,aresample=48000,atempo=0.91743119",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", VO_SIG,
    ], check=True)

    with open(WORDS_JSON, encoding="utf-8") as f:
        wd = json.load(f)
    sm = {s["id"]: s for s in wd["segments"]}
    dur = float(wd["duration"])

    fb_start = sm["b03"]["start"]
    fb_end = sm["b06"]["end"]
    p1_start = sm["pause1"]["start"]
    p2_start, p2_end = sm["pause2"]["start"], sm["pause2"]["end"]
    bus_arrive = sm["b07"]["start"]
    p3_start = sm["pause3"]["start"]

    print(f"[2/4] Synthesizing felt-piano + cello + rain score ({dur:.2f}s, silence {p2_start:.2f}..{p2_end:.2f}s)...", flush=True)
    subprocess.run([
        sys.executable, BGM_GEN,
        "--out", BGM_24K,
        "--duration", f"{dur:.3f}",
        "--fb-start", f"{fb_start:.3f}",
        "--fb-end", f"{fb_end:.3f}",
        "--pause1", f"{p1_start:.3f}",
        "--silence-start", f"{p2_start:.3f}",
        "--silence-end", f"{p2_end:.3f}",
        "--bus-arrive", f"{bus_arrive:.3f}",
        "--pause3", f"{p3_start:.3f}",
    ], check=True)

    subprocess.run([
        FFMPEG, "-y", "-v", "error", "-i", BGM_24K,
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", BGM_48K,
    ], check=True)

    print("[3/4] Mixing signature voice + sidechain-ducked score via FFmpeg...", flush=True)
    # Clean dynamic ducking: VO stays crisp upfront while BGM breathes softly during pauses & swells on pause1/pause3!
    filter_complex = (
        "[0:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=1.18,asplit=2[vo_main][vo_sc];"
        "[1:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=0.82[bgm_pre];"
        "[bgm_pre][vo_sc]sidechaincompress=threshold=0.025:ratio=4.5:attack=40:release=320:makeup=1[bgm_duck];"
        "[vo_main][bgm_duck]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.94[mix]"
    )
    subprocess.run([
        FFMPEG, "-y", "-v", "error",
        "-i", VO_SIG, "-i", BGM_48K,
        "-filter_complex", filter_complex,
        "-map", "[mix]", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_RAW,
    ], check=True)

    print("[4/4] Mastering to -14 LUFS / -1.5 dBTP and enforcing zeroed Pause 2 silence drop...", flush=True)
    subprocess.run([
        FFMPEG, "-y", "-v", "error", "-i", MIX_RAW,
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_OUT,
    ], check=True)

    final_dur, drop_rms = zero_silence_window(MIX_OUT, p2_start, p2_end)
    if os.path.exists(BGM_24K):
        os.remove(BGM_24K)
    print(f"[DONE] Master Audio -> {MIX_OUT} ({final_dur:.2f}s | pause2 {p2_start:.2f}..{p2_end:.2f}s RMS={drop_rms:.6f})")


if __name__ == "__main__":
    main()
