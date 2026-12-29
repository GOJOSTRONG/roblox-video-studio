#!/usr/bin/env python3
"""
3-Bus Multi-Voice Comedy & Magic Audio Master (projects/cahboo-poc-30s)
=======================================================================
CI-safe (zero API keys needed in CI; consumes committed `vo-multicast.mp3` +
`vo-words.json` built via `scripts/build_multicast_audio.py`).
  1. Multi-Cast Gemini 3.8 Flash TTS (`Charon`, `Fenrir`, `Aoede`, `Puck`)
  2. 3-Mood Lyria BGM:
       - Cozy Workshop Setup (`cold_tea_and_open_windows.mp3`)
       - Rising Sword vs Arcane Magic Tension (`terminal_dissonance.mp3`)
       - EXACT 0.55s 0.000000 RMS DEAD SILENCE (`drop_silence`)
       - Explosive Heroic Finale (`last_life_victory.mp3`)
  3. Nonstop Real CC0 Studio Foley & Comedy Punctuation (every ~1.2-2.0s)
  4. Stereo -14.0 LUFS / -1.5 dBTP Master (`master-mix.wav` + `master-preview.mp3`)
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
SIM_DIR = os.path.join(PROJ_DIR, "assets", "sim")
os.makedirs(AUDIO_DIR, exist_ok=True)
os.makedirs(SIM_DIR, exist_ok=True)

VO_MP3 = os.path.join(AUDIO_DIR, "vo-multicast.mp3")
WORDS_JSON = os.path.join(AUDIO_DIR, "vo-words.json")
SYNC_JSON = os.path.join(SIM_DIR, "timeline-sync.json")

VO_SIG = os.path.join(AUDIO_DIR, "vo-signature.wav")
BGM_WAV = os.path.join(AUDIO_DIR, "bgm-multimood.wav")
FOLEY_WAV = os.path.join(AUDIO_DIR, "sfx-foley.wav")
MIX_RAW = os.path.join(AUDIO_DIR, "master-raw.wav")
MIX_OUT = os.path.join(AUDIO_DIR, "master-mix.wav")
PREVIEW_MP3 = os.path.join(AUDIO_DIR, "master-preview.mp3")


def zero_silence_window(wav_path, t0, t1):
    with wave.open(wav_path, "rb") as wf:
        params = wf.getparams()
        sr, ch, nf = wf.getframerate(), wf.getnchannels(), wf.getnframes()
        pcm = array.array("h")
        pcm.frombytes(wf.readframes(nf))
    f0 = max(0, int(round((t0 - 0.008) * sr)))
    f1 = min(nf, int(round((t1 + 0.006) * sr)))
    for i in range(f0 * ch, f1 * ch):
        pcm[i] = 0
    with wave.open(wav_path, "wb") as wf:
        wf.setparams(params)
        wf.writeframes(pcm.tobytes())
    sq = sum(pcm[i] * pcm[i] for i in range(f0 * ch, f1 * ch))
    return nf / sr, math.sqrt(sq / max(1, (f1 - f0) * ch)) / 32768.0


def main():
    assert os.path.exists(VO_MP3) and os.path.exists(WORDS_JSON), (
        f"Missing {VO_MP3} or {WORDS_JSON}! Run scripts/build_multicast_audio.py projects/cahboo-poc-30s locally first."
    )

    wd = json.load(open(WORDS_JSON, encoding="utf-8"))
    dur = float(wd["duration"])
    sm = {s["id"]: s for s in wd["segments"]}

    sync = {
        "duration": round(dur, 4),
        "t_hook": round(sm["s01_hook"]["start"], 4),
        "t_briggs_mock": round(sm["s02_briggs_mock"]["start"], 4),
        "t_mira_cry": round(sm["s03_mira_cry"]["start"], 4),
        "t_gary_calm": round(sm["s04_gary_calm"]["start"], 4),
        "t_briggs_charge": round(sm["s05_briggs_charge"]["start"], 4),
        "t_eight_runes": round(sm["s06_eight_runes"]["start"], 4),
        "t_drop_start": round(sm["drop_silence"]["start"], 4),
        "t_drop_end": round(sm["drop_silence"]["end"], 4),
        "t_clash": round(sm["s07_clash_shock"]["start"], 4),
        "t_mira_joy": round(sm["s08_mira_joy"]["start"], 4),
        "t_gary_outro": round(sm["s09_gary_outro"]["start"], 4),
    }
    with open(SYNC_JSON, "w", encoding="utf-8") as f:
        json.dump(sync, f, indent=2)

    print(f"[1/4] Conditioning 4-voice Gemini 3.8 Flash TTS ({dur:.2f}s)...", flush=True)
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", VO_MP3,
        "-af", "highpass=f=65,acompressor=threshold=-17dB:ratio=2.2:attack=10:release=120:makeup=2dB,aresample=48000",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", VO_SIG,
    ], check=True)

    sys.path.insert(0, os.path.join(STUDIO_DIR, "scripts"))
    from studio_audio_pack import build_lyria_multimood_bgm, build_real_foley_layer

    t_charge = sync["t_briggs_charge"]
    t_runes = sync["t_eight_runes"]
    t_drop0 = sync["t_drop_start"]
    t_drop1 = sync["t_drop_end"]
    t_clash = sync["t_clash"]
    t_joy = sync["t_mira_joy"]

    print("[2/4] Crossfading 3-Mood Lyria BGM (Cozy -> Tense -> 0.55s Silence -> Heroic)...", flush=True)
    bgm_cues = [
        {
            "file": "cold_tea_and_open_windows.mp3",
            "start": 0.0, "end": t_charge + 0.10, "offset": 2.0,
            "vol": 0.62, "fade_in": 0.25, "fade_out": 0.55,
        },
        {
            "file": "terminal_dissonance.mp3",
            "start": t_charge - 0.15, "end": t_drop0 - 0.02, "offset": 5.0,
            "vol": 0.70, "fade_in": 0.25, "fade_out": 0.15,
        },
        {
            "file": "last_life_victory.mp3",
            "start": t_drop1, "end": dur, "offset": 10.0,
            "vol": 0.84, "fade_in": 0.08, "fade_out": 0.65,
        },
    ]
    build_lyria_multimood_bgm(bgm_cues, dur, BGM_WAV)

    print("[3/4] Layering Nonstop Real CC0 Comedy & Magic Foley Punctuation...", flush=True)
    foley_events = [
        # Cozy workshop magic sparkle intro + twig thought bubble pop
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": 0.10, "dur": 1.4, "vol": 0.34, "fade_out": 0.4},
        {"file": "floraphonic-wood-smash-3-170418.mp3", "t": max(1.6, sync["t_hook"] + 1.8), "dur": 0.65, "vol": 0.38, "fade_out": 0.2},
        # Briggs mocking camera whip + cocky laugh
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_briggs_mock"] - 0.06, "dur": 0.42, "vol": 0.42},
        {"file": "universfield-men-laughing-03-242216.mp3", "t": sync["t_briggs_mock"] + 1.55, "dur": 1.25, "vol": 0.30, "fade_in": 0.06, "fade_out": 0.30},
        # Mira comic drop & crying whoosh
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_mira_cry"] - 0.04, "dur": 0.45, "vol": 0.40},
        # Gary calm reveal sparkle on broken stick crystal!
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": sync["t_gary_calm"] + 0.55, "dur": 1.6, "vol": 0.40, "fade_out": 0.35},
        # Briggs draws greatsword metallic unsheathe + slash wind!
        {"file": "daviddumaisaudio-super-long-unsheathing-sword-scrape-185436.mp3", "t": t_charge - 0.05, "dur": 1.6, "vol": 0.44, "fade_out": 0.30},
        {"file": "daviddumaisaudio-sword-slash-and-swing-185432.mp3", "t": t_charge + 1.50, "dur": 0.85, "vol": 0.42},
        # 8 Arcane Rune Circles erupting around Gary!
        {"file": "chisper-magic-portal-close-645306.mp3", "t": t_runes + 0.15, "dur": 1.9, "vol": 0.50, "fade_out": 0.35},
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": t_runes + 0.85, "dur": 1.6, "vol": 0.48, "fade_out": 0.20},
        # EXPLOSIVE SWORD-VS-ARCANE-SHIELD CLANG + SHOCKWAVE BOOM right at drop_end!
        {"file": "u_fe12rqkbth-sword-clash-241729.mp3", "t": t_drop1, "dur": 1.35, "vol": 0.68, "fade_out": 0.30},
        {"file": "dragon-studio-heavy-impact-loud-515259.mp3", "t": t_drop1 + 0.03, "dur": 1.50, "vol": 0.62, "fade_out": 0.40},
        # Briggs blasted backward & crashing onto wooden floor!
        {"file": "stu9-large-break-363165.mp3", "t": t_clash + 1.35, "dur": 1.10, "vol": 0.44, "fade_out": 0.30},
        # Mira joyful sparkle pop + Heroic Outro shimmer!
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": t_joy, "dur": 1.5, "vol": 0.42, "fade_out": 0.40},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_gary_outro"] - 0.05, "dur": 0.45, "vol": 0.38},
    ]
    build_real_foley_layer(foley_events, dur, FOLEY_WAV)

    print("[4/4] Sidechain-ducking & mastering to -14.0 LUFS stereo...", flush=True)
    fc = (
        "[0:a]asplit=2[vo_mix][vo_sc];"
        "[1:a]volume=0.16[bgm_pre];"
        "[bgm_pre][vo_sc]sidechaincompress=threshold=0.03:ratio=4.5:attack=15:release=220[bgm_duck];"
        "[2:a]volume=0.82[sfx_pre];"
        "[vo_mix][bgm_duck][sfx_pre]amix=inputs=3:duration=first:dropout_transition=0:normalize=0,"
        "alimiter=limit=0.89:attack=3:release=40[m]"
    )
    subprocess.run([
        "ffmpeg", "-y", "-v", "error",
        "-i", VO_SIG, "-i", BGM_WAV, "-i", FOLEY_WAV,
        "-filter_complex", fc, "-map", "[m]",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_RAW,
    ], check=True)

    # Loudness normalize to -14.0 LUFS / -1.5 dBTP
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", MIX_RAW,
        "-af", "loudnorm=I=-14.0:TP=-1.5:LRA=9",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_OUT,
    ], check=True)

    # Stamp exact 0.000000 RMS dead silence window AFTER loudnorm so zero noise leaks in!
    total_dur, drop_rms = zero_silence_window(MIX_OUT, t_drop0, t_drop1)
    assert drop_rms == 0.0, f"Silence drop not 0.000000 RMS! Got {drop_rms}"

    # Export light MP3 audition file (never commit *.wav!)
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", MIX_OUT,
        "-c:a", "libmp3lame", "-b:a", "192k", PREVIEW_MP3,
    ], check=True)

    for tmpf in (VO_SIG, BGM_WAV, FOLEY_WAV, MIX_RAW):
        if os.path.exists(tmpf):
            os.remove(tmpf)

    print(f"[OK] Master audio ready -> {MIX_OUT} ({total_dur:.2f}s | silence RMS={drop_rms:.6f})", flush=True)


if __name__ == "__main__":
    main()
