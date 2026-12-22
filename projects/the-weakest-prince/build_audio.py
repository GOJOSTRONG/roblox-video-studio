#!/usr/bin/env python3
"""
Master Audio Builder for 'The Weakest Summoner In Purrfect Harvest (Part 1)'
Includes: fast retention signature VO, 136 BPM heroic action score, subtle mid-climax Subscribe click-ding,
and dramatic Void Crystal smash sub-bass boom + ominous Part 2 cliffhanger drone!
100% pure Python stdlib + FFmpeg (works identically on Termux, GitHub Actions, Windows, macOS).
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
BGM_GEN = os.path.join(STUDIO_DIR, "scripts", "generate_heroic_action_bgm.py")

SCRIPT_JSON = os.path.join(PROJ_DIR, "script-timed.json")
VO_RAW = os.path.join(AUDIO_DIR, "vo-raw.wav")
VO_SIG = os.path.join(AUDIO_DIR, "vo-signature.wav")
WORDS_JSON = os.path.join(AUDIO_DIR, "vo-words.json")
SRT_OUT = os.path.join(STUDIO_DIR, "export", "subtitles", "the-weakest-prince.srt")
BGM_12K = os.path.join(AUDIO_DIR, "bgm-heroic-12k.wav")
BGM_48K = os.path.join(AUDIO_DIR, "bgm-heroic.wav")
MIX_RAW = os.path.join(AUDIO_DIR, "master-raw.wav")
MIX_OUT = os.path.join(AUDIO_DIR, "master-mix.wav")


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


def overlay_story_sfx(wav_path, t_sub_click, t_void_smash, dur):
    """Add subtle mid-story Subscribe click-ding & dramatic Part 2 Void Crystal smash boom + ominous drone."""
    with wave.open(wav_path, "rb") as wf:
        params = wf.getparams()
        sr, ch, nf = wf.getframerate(), wf.getnchannels(), wf.getnframes()
        pcm = array.array("h")
        pcm.frombytes(wf.readframes(nf))

    # 1. Subtle crisp Subscribe button click + soft 2-note bell ding (tasteful, non-intrusive!)
    c0 = max(0, int(t_sub_click * sr))
    c1 = min(nf, int((t_sub_click + 0.55) * sr))
    for f in range(c0, c1):
        dt = (f - c0) / sr
        click = math.sin(2 * math.pi * 1650 * dt) * math.exp(-dt * 75.0) * 0.14
        ding1 = math.sin(2 * math.pi * 1046.5 * dt) * math.exp(-dt * 12.0) * 0.13
        ding2 = (math.sin(2 * math.pi * 1567.98 * (dt - 0.085)) * math.exp(-(dt - 0.085) * 9.0) * 0.16) if dt > 0.085 else 0.0
        add = int((click + ding1 + ding2) * 32767)
        for c in range(ch):
            idx = f * ch + c
            pcm[idx] = max(-32767, min(32767, pcm[idx] + add))

    # 2. Dramatic Void Crystal Smash Boom + Crystal Shatter Shimmer + Eerie Dark Tritone Cliffhanger Drone!
    v0 = max(0, int(t_void_smash * sr))
    v1 = nf
    for f in range(v0, v1):
        dt = (f - v0) / sr
        # Duck heroic triumph slightly into dark suspense bed after Void Crystal shatters!
        dark_blend = min(1.0, dt / 0.25)
        keep = 1.0 - 0.62 * dark_blend

        # Sub-bass pitch-drop boom (96Hz -> 34Hz)
        freq_drop = 34.0 + 62.0 * math.exp(-dt * 4.2)
        boom = math.sin(2 * math.pi * freq_drop * dt) * math.exp(-dt * 1.85) * 0.52

        # Sharp crystalline shatter transient (high metallic ring)
        shatter = (
            (math.sin(2 * math.pi * 2420 * dt) + 0.6 * math.sin(2 * math.pi * 3710 * dt))
            * math.exp(-dt * 16.0) * 0.18
        )

        # Eerie ominous dark minor/tritone swell (55Hz A1 + 77.78Hz Eb2 + pulsing 110Hz) straight through TO BE CONTINUED!
        swell = min(1.0, dt / 0.85) * (0.90 + 0.10 * math.sin(2 * math.pi * 2.2 * dt))
        fade_out = 1.0 if (dur - (t_void_smash + dt)) > 0.35 else max(0.0, (dur - (t_void_smash + dt)) / 0.35)
        drone = (
            0.22 * math.sin(2 * math.pi * 55.0 * dt)
            + 0.14 * math.sin(2 * math.pi * 77.78 * dt)
            + 0.09 * math.sin(2 * math.pi * 110.0 * dt + 0.4)
        ) * swell * fade_out

        add_l = int((boom + shatter + drone) * 32767)
        add_r = int((boom + shatter * 0.92 + drone) * 32767)
        idx = f * ch
        pcm[idx] = max(-32767, min(32767, int(pcm[idx] * keep) + add_l))
        if ch > 1:
            pcm[idx + 1] = max(-32767, min(32767, int(pcm[idx + 1] * keep) + add_r))

    with wave.open(wav_path, "wb") as wf:
        wf.setparams(params)
        wf.writeframes(pcm.tobytes())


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
    print("[1/4] Synthesizing fast punchy signature voiceover...", flush=True)
    subprocess.run([
        sys.executable, TTS_SCRIPT, SCRIPT_JSON,
        "--out-wav", VO_RAW, "--out-json", WORDS_JSON, "--out-srt", SRT_OUT, "--concurrency", "4",
    ], check=True)

    # Exact channel signature 1.09x retention sparkle
    subprocess.run([
        FFMPEG, "-y", "-v", "error", "-i", VO_RAW,
        "-af", "asetrate=48000*1.09,aresample=48000,atempo=0.91743119",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", VO_SIG,
    ], check=True)

    with open(WORDS_JSON, encoding="utf-8") as f:
        wd = json.load(f)
    sm = {s["id"]: s for s in wd["segments"]}
    dur = float(wd["duration"])

    drop_s0, drop_s1 = sm["drop"]["start"], sm["drop"]["end"]
    train_s = sm["p03"]["start"]
    boulder_t = sm["p05"]["start"] + (sm["p05"]["end"] - sm["p05"]["start"]) * 0.72
    dodge_t = sm["p07"]["start"]
    crown_t = sm["p08"]["start"]
    vic_t = sm["p09"]["start"]

    # Exact synchronized SFX timestamps matching scene.js!
    t_sub_click = dur * 0.61 + 1.55
    t_void_smash = sm["p10"]["start"] + (sm["p10"]["end"] - sm["p10"]["start"]) * 0.24

    print(f"[2/4] Synthesizing 136 BPM heroic score + Void Cliffhanger ({dur:.2f}s, silence {drop_s0:.2f}..{drop_s1:.2f}s)...", flush=True)
    subprocess.run([
        sys.executable, BGM_GEN,
        "--out", BGM_12K,
        "--duration", f"{dur:.3f}",
        "--train-start", f"{train_s:.3f}",
        "--boulder-t", f"{boulder_t:.3f}",
        "--silence-start", f"{drop_s0:.3f}",
        "--silence-end", f"{drop_s1:.3f}",
        "--dodge-t", f"{dodge_t:.3f}",
        "--crown-t", f"{crown_t:.3f}",
        "--victory-t", f"{vic_t:.3f}",
    ], check=True)

    subprocess.run([
        FFMPEG, "-y", "-v", "error", "-i", BGM_12K,
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", BGM_48K,
    ], check=True)

    overlay_story_sfx(BGM_48K, t_sub_click, t_void_smash, dur)

    print("[3/4] Mixing signature voice + sidechain-ducked score & Void Cliffhanger SFX...", flush=True)
    fc = (
        "[0:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=1.18,asplit=2[vo_m][vo_s];"
        "[1:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=0.80[bg_p];"
        "[bg_p][vo_s]sidechaincompress=threshold=0.025:ratio=4.2:attack=30:release=240:makeup=1[bg_d];"
        "[vo_m][bg_d]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.94[mix]"
    )
    subprocess.run([
        FFMPEG, "-y", "-v", "error", "-i", VO_SIG, "-i", BGM_48K,
        "-filter_complex", fc, "-map", "[mix]",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_RAW,
    ], check=True)

    print("[4/4] Mastering to -14 LUFS / -1.5 dBTP and hard-zeroing silence drop...", flush=True)
    subprocess.run([
        FFMPEG, "-y", "-v", "error", "-i", MIX_RAW,
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_OUT,
    ], check=True)

    final_dur, drop_rms = zero_silence_window(MIX_OUT, drop_s0, drop_s1)
    if os.path.exists(BGM_12K):
        os.remove(BGM_12K)
    print(f"[DONE] Master Audio -> {MIX_OUT} ({final_dur:.2f}s | drop {drop_s0:.2f}..{drop_s1:.2f}s RMS={drop_rms:.6f} | subClick={t_sub_click:.2f}s | voidSmash={t_void_smash:.2f}s)")


if __name__ == "__main__":
    main()
