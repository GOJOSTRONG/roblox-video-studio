#!/usr/bin/env python3
"""
5-Voice Childhood School Comedy -> Growing-Up Audio Master (projects/always-answer-c)
=====================================================================================
CI-safe (zero API keys needed in CI; consumes committed `vo-multicast.mp3` +
`vo-words.json` built via `scripts/build_multicast_audio.py`).
  1. 5 Distinct Gemini 3.8 Flash Voices:
       - `narrator` (Charon): Warm comedic-reflective older You
       - `gary` (Puck): Energetic young/older Gary
       - `mermer` (Orus): Playful troublemaker best friend Mermer
       - `briggs` (Fenrir): Dramatic honor-roll rival Briggs
       - `clara` (Aoede): Kind classroom teacher Ms. Clara
  2. 4-Chapter Lyria BGM Crossfading (`2:25–2:35`, zero looping needed!):
       - Act 1–2 Playful Sunlit Classroom Nostalgia (`cold_tea_and_open_windows.mp3`)
       - Act 3 Growing-Up Dusk Exam Tension         (`the_unplayed_lobby.mp3`)
       - EXACT 0.65s 0.000000 RMS DEAD SILENCE      (`drop_silence`)
       - Act 4 Twist Flashback -> Honest Realization (`midnight_window_seat.mp3` -> `last_life_victory.mp3`)
  3. Nonstop Real CC0 School & Comedy Foley Punctuation (bell, pencil snap, paper swap whooshes, laughs!)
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
        f"Missing {VO_MP3} or {WORDS_JSON}! Run scripts/build_multicast_audio.py projects/always-answer-c first."
    )

    wd = json.load(open(WORDS_JSON, encoding="utf-8"))
    dur = float(wd["duration"])
    sm = {s["id"]: s for s in wd["segments"]}

    sync = {
        "duration": round(dur, 4),
        "t_hook":            round(sm["s01_hook"]["start"], 4),
        "t_setup":           round(sm["s02_setup"]["start"], 4),
        "t_speedrun":        round(sm["s03_speedrun"]["start"], 4),
        "t_clara_swap":      round(sm["s04_clara_swap"]["start"], 4),
        "t_shock":           round(sm["s05_shock"]["start"], 4),
        "t_montage":         round(sm["s06_montage"]["start"], 4),
        "t_briggs_cry":      round(sm["s07_briggs_cry"]["start"], 4),
        "t_mermer_joke":     round(sm["s08_mermer_joke"]["start"], 4),
        "t_coasting":        round(sm["s09_coasting"]["start"], 4),
        "t_timeskip":        round(sm["s10_timeskip"]["start"], 4),
        "t_final_rules":     round(sm["s11_final_rules"]["start"], 4),
        "t_blank_panic":     round(sm["s12_blank_panic"]["start"], 4),
        "t_drop_start":      round(sm["drop_silence"]["start"], 4),
        "t_drop_end":        round(sm["drop_silence"]["end"], 4),
        "t_twist":           round(sm["s13_twist"]["start"], 4),
        "t_mermer_whisper":  round(sm["s14_mermer_whisper"]["start"], 4),
        "t_lesson":          round(sm["s15_lesson"]["start"], 4),
        "t_outro":           round(sm["s16_outro"]["start"], 4),
    }
    with open(SYNC_JSON, "w", encoding="utf-8") as f:
        json.dump(sync, f, indent=2)

    VO_PITCH = 1.10  # Bright, lively storytelling voice pitch (+10% / ~+1.65 semitones, duration-locked!)
    print(f"[1/4] Conditioning & pitch-lifting ({VO_PITCH:.2f}x) 5-voice Gemini 3.8 Flash TTS ({dur:.2f}s)...", flush=True)
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", VO_MP3,
        "-af", (
            f"aresample=48000,asetrate={int(round(48000 * VO_PITCH))},aresample=48000,"
            f"atempo={1.0 / VO_PITCH:.6f},"
            "highpass=f=75,acompressor=threshold=-17dB:ratio=2.2:attack=10:release=120:makeup=2dB"
        ),
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", VO_SIG,
    ], check=True)

    sys.path.insert(0, os.path.join(STUDIO_DIR, "scripts"))
    from studio_audio_pack import build_lyria_multimood_bgm, build_real_foley_layer

    t_mont = sync["t_montage"]
    t_skip = sync["t_timeskip"]
    t_drop0 = sync["t_drop_start"]
    t_drop1 = sync["t_drop_end"]
    t_lesson = sync["t_lesson"]

    print("[2/4] Crossfading 5-Chapter Lyria BGM (Nostalgic School -> Montage -> Dusk Exam -> 0.65s Silence -> Reveal & Resolution)...", flush=True)
    bgm_cues = [
        {
            "file": "cold_tea_and_open_windows.mp3",
            "start": 0.0, "end": t_mont + 0.50, "offset": 1.5,
            "vol": 0.62, "fade_in": 0.20, "fade_out": 0.85,
        },
        {
            "file": "cold_tea_and_open_windows.mp3",
            "start": t_mont - 0.35, "end": t_skip + 0.40, "offset": 18.0,
            "vol": 0.66, "fade_in": 0.70, "fade_out": 0.90,
        },
        {
            "file": "the_unplayed_lobby.mp3",
            "start": t_skip - 0.35, "end": t_drop0 - 0.02, "offset": 10.0,
            "vol": 0.70, "fade_in": 0.75, "fade_out": 0.16,
        },
        {
            "file": "midnight_window_seat.mp3",
            "start": t_drop1, "end": t_lesson + 4.5, "offset": 2.0,
            "vol": 0.74, "fade_in": 0.08, "fade_out": 0.95,
        },
        {
            "file": "last_life_victory.mp3",
            "start": t_lesson + 3.8, "end": dur, "offset": 14.0,
            "vol": 0.78, "fade_in": 0.85, "fade_out": 0.95,
        },
    ]
    build_lyria_multimood_bgm(bgm_cues, dur, BGM_WAV)

    print("[3/4] Layering Snappy Real CC0 School & Comedy Foley Punctuation...", flush=True)
    foley_events = [
        # 5s Cold Open Hook: 10/10 stamp slam, pencil snap, smug chime, dusk thud!
        {"file": "floraphonic-wood-smash-3-170418.mp3", "t": 0.35, "dur": 0.45, "vol": 0.42, "fade_out": 0.15},
        {"file": "stu9-large-break-363165.mp3", "t": 1.45, "dur": 0.50, "vol": 0.40, "fade_out": 0.18},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": 2.50, "dur": 0.35, "vol": 0.36},
        {"file": "dragon-studio-hard-heavy-impact-515256.mp3", "t": 4.00, "dur": 0.65, "vol": 0.42, "fade_out": 0.25},
        # Act 1 Setup & Speedrun
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": sync["t_setup"] + 0.10, "dur": 1.1, "vol": 0.28, "fade_out": 0.35},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_speedrun"] + 3.2, "dur": 0.35, "vol": 0.36},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_speedrun"] + 4.4, "dur": 0.35, "vol": 0.38},
        # Clue 1: Exchange papers paper-slide whoosh + textbook prop thump!
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_clara_swap"] + 2.4, "dur": 0.42, "vol": 0.42},
        {"file": "floraphonic-wood-smash-3-170418.mp3", "t": sync["t_clara_swap"] + 4.1, "dur": 0.45, "vol": 0.34, "fade_out": 0.15},
        # Classmates shocked!
        {"file": "dragon-studio-hard-heavy-impact-515256.mp3", "t": sync["t_shock"] + 3.6, "dur": 0.60, "vol": 0.44, "fade_out": 0.20},
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": sync["t_shock"] + 5.8, "dur": 1.3, "vol": 0.34, "fade_out": 0.35},
        # Act 2 Quiz Montage Whip Cuts
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_montage"] + 1.8, "dur": 0.36, "vol": 0.40},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_montage"] + 4.0, "dur": 0.36, "vol": 0.40},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_montage"] + 6.2, "dur": 0.36, "vol": 0.40},
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": sync["t_montage"] + 9.4, "dur": 1.2, "vol": 0.36, "fade_out": 0.35},
        # Briggs pencil snap & comedy breakdown!
        {"file": "stu9-large-break-363165.mp3", "t": sync["t_briggs_cry"] + 0.35, "dur": 0.60, "vol": 0.50, "fade_out": 0.20},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_briggs_cry"] + 6.2, "dur": 0.38, "vol": 0.38},
        # Mermer cocky laugh & coasting years
        {"file": "universfield-men-laughing-03-242216.mp3", "t": sync["t_mermer_joke"] + 0.45, "dur": 1.25, "vol": 0.26, "fade_in": 0.05, "fade_out": 0.30},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_coasting"] - 0.04, "dur": 0.40, "vol": 0.36},
        # Act 3 Clock Time-Skip Whoosh -> Exam Hall Door & Paper Thump
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_timeskip"] + 0.8, "dur": 0.48, "vol": 0.42},
        {"file": "dragon-studio-opening-door-450444.mp3", "t": sync["t_timeskip"] + 5.2, "dur": 1.10, "vol": 0.34, "fade_out": 0.30},
        {"file": "floraphonic-wood-smash-3-170418.mp3", "t": sync["t_final_rules"] + 4.8, "dur": 0.45, "vol": 0.32, "fade_out": 0.16},
        # POST-SILENCE TWIST DETONATION & BEHIND-TEXTBOOK ERASER FLASHBACK!
        {"file": "dragon-studio-heavy-impact-loud-515259.mp3", "t": t_drop1, "dur": 1.35, "vol": 0.56, "fade_out": 0.45},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_twist"] + 3.2, "dur": 0.40, "vol": 0.42},
        {"file": "floraphonic-wood-smash-3-170418.mp3", "t": sync["t_twist"] + 5.4, "dur": 0.42, "vol": 0.34, "fade_out": 0.15},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_mermer_whisper"] + 1.8, "dur": 0.35, "vol": 0.38},
        # Lesson Learned: Pink eraser set down cleanly + Textbook opens flat!
        {"file": "floraphonic-wood-smash-3-170418.mp3", "t": sync["t_lesson"] + 6.5, "dur": 0.45, "vol": 0.32, "fade_out": 0.18},
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": sync["t_outro"] + 0.6, "dur": 1.6, "vol": 0.34, "fade_out": 0.50},
    ]
    build_real_foley_layer(foley_events, dur, FOLEY_WAV)

    print("[4/4] Sidechain-ducking & mastering to -14.0 LUFS stereo...", flush=True)
    fc = (
        "[0:a]asplit=2[vo_mix][vo_sc];"
        "[1:a]volume=0.15[bgm_pre];"
        "[bgm_pre][vo_sc]sidechaincompress=threshold=0.03:ratio=4.6:attack=15:release=220[bgm_duck];"
        "[2:a]volume=0.78[sfx_pre];"
        "[vo_mix][bgm_duck][sfx_pre]amix=inputs=3:duration=first:dropout_transition=0:normalize=0,"
        "alimiter=limit=0.89:attack=3:release=40[m]"
    )
    subprocess.run([
        "ffmpeg", "-y", "-v", "error",
        "-i", VO_SIG, "-i", BGM_WAV, "-i", FOLEY_WAV,
        "-filter_complex", fc, "-map", "[m]",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_RAW,
    ], check=True)

    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", MIX_RAW,
        "-af", "loudnorm=I=-14.0:TP=-1.5:LRA=9",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_OUT,
    ], check=True)

    total_dur, drop_rms = zero_silence_window(MIX_OUT, t_drop0, t_drop1)
    assert drop_rms == 0.0, f"Silence drop not 0.000000 RMS! Got {drop_rms}"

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
