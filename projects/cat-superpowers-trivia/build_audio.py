#!/usr/bin/env python3
"""
4-Voice Multi-Mood Comedy & Science Audio Master (projects/cat-superpowers-trivia)
=================================================================================
CI-safe (zero API keys needed in CI; consumes committed `vo-multicast.mp3` +
`vo-words.json` built via `scripts/build_multicast_audio.py`).
  1. Multi-Cast Gemini 3.8 Flash TTS (`Charon`, `Fenrir`, `Aoede`, `Puck`)
  2. 4-Chapter Lyria BGM Crossfading (>100s runtime, zero looping needed!):
       - Act 1 Cozy Library & Liquid Cat Gag  (`cold_tea_and_open_windows.mp3`)
       - Act 2 Starlight Superpowers          (`midnight_window_seat.mp3`)
       - Act 3 Night Vision & Twist Buildup   (`the_unplayed_lobby.mp3`)
       - EXACT 0.60s 0.000000 RMS DEAD SILENCE (`drop_silence`)
       - Act 4 Domesticator Twist & Victory   (`last_life_victory.mp3`)
  3. Nonstop Real CC0 Comedy, Magic & Science Foley Punctuation (~32 cues!)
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
        f"Missing {VO_MP3} or {WORDS_JSON}! Run scripts/build_multicast_audio.py projects/cat-superpowers-trivia first."
    )

    wd = json.load(open(WORDS_JSON, encoding="utf-8"))
    dur = float(wd["duration"])
    assert dur > 100.0, f"Requested >100s cat trivia video, got {dur:.2f}s!"
    sm = {s["id"]: s for s in wd["segments"]}

    sync = {
        "duration": round(dur, 4),
        "t_hook":            round(sm["s01_hook"]["start"], 4),
        "t_briggs_scoff":    round(sm["s02_briggs_scoff"]["start"], 4),
        "t_gary_clue1":      round(sm["s03_gary_clue1"]["start"], 4),
        "t_fact1_liquid":    round(sm["s04_fact1_liquid"]["start"], 4),
        "t_briggs_stuck":    round(sm["s05_briggs_stuck"]["start"], 4),
        "t_fact2_ears":      round(sm["s06_fact2_ears"]["start"], 4),
        "t_fact3_gravity":   round(sm["s07_fact3_gravity"]["start"], 4),
        "t_fact4_purr":      round(sm["s08_fact4_purr"]["start"], 4),
        "t_fact5_night":     round(sm["s09_fact5_night"]["start"], 4),
        "t_briggs_challenge": round(sm["s10_briggs_challenge"]["start"], 4),
        "t_gary_trigger":    round(sm["s11_gary_trigger"]["start"], 4),
        "t_drop_start":      round(sm["drop_silence"]["start"], 4),
        "t_drop_end":        round(sm["drop_silence"]["end"], 4),
        "t_twist_reveal":    round(sm["s12_twist_reveal"]["start"], 4),
        "t_briggs_melt":     round(sm["s13_briggs_melt"]["start"], 4),
        "t_mira_laugh":      round(sm["s14a_mira_laugh"]["start"], 4),
        "t_gary_outro":      round(sm["s14b_gary_outro"]["start"], 4),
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

    t_f2 = sync["t_fact2_ears"]
    t_f5 = sync["t_fact5_night"]
    t_drop0 = sync["t_drop_start"]
    t_drop1 = sync["t_drop_end"]

    print("[2/4] Crossfading 4-Chapter Lyria BGM (Cozy -> Starlight -> Mystery -> 0.60s Silence -> Victory)...", flush=True)
    bgm_cues = [
        {
            "file": "cold_tea_and_open_windows.mp3",
            "start": 0.0, "end": t_f2 + 0.35, "offset": 2.0,
            "vol": 0.62, "fade_in": 0.35, "fade_out": 0.80,
        },
        {
            "file": "midnight_window_seat.mp3",
            "start": t_f2 - 0.35, "end": t_f5 + 0.35, "offset": 3.0,
            "vol": 0.66, "fade_in": 0.70, "fade_out": 0.80,
        },
        {
            "file": "the_unplayed_lobby.mp3",
            "start": t_f5 - 0.35, "end": t_drop0 - 0.02, "offset": 6.0,
            "vol": 0.72, "fade_in": 0.65, "fade_out": 0.16,
        },
        {
            "file": "last_life_victory.mp3",
            "start": t_drop1, "end": dur, "offset": 8.0,
            "vol": 0.84, "fade_in": 0.08, "fade_out": 0.85,
        },
    ]
    build_lyria_multimood_bgm(bgm_cues, dur, BGM_WAV)

    print("[3/4] Layering Nonstop Real CC0 Comedy, Magic & Science Foley Punctuation...", flush=True)
    foley_events = [
        # s01 Hook: starlight observatory shimmer + dramatic whoosh
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": 0.18, "dur": 1.6, "vol": 0.34, "fade_out": 0.45},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_hook"] + 3.2, "dur": 0.45, "vol": 0.36},
        # s02 Briggs scoff + laugh + goblet knock gag!
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_briggs_scoff"] - 0.05, "dur": 0.42, "vol": 0.38},
        {"file": "universfield-men-laughing-03-242216.mp3", "t": sync["t_briggs_scoff"] + 0.30, "dur": 1.35, "vol": 0.28, "fade_in": 0.05, "fade_out": 0.35},
        {"file": "floraphonic-wood-smash-3-170418.mp3", "t": sync["t_briggs_scoff"] + 4.4, "dur": 0.55, "vol": 0.34, "fade_out": 0.20},
        # s03 Gary slow-blink clue shimmer!
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": sync["t_gary_clue1"] + 1.4, "dur": 1.5, "vol": 0.38, "fade_out": 0.40},
        # s04 Fact 1 Liquid Cat: whisker scanner portal chime + glide whoosh
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_fact1_liquid"] - 0.04, "dur": 0.45, "vol": 0.38},
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": sync["t_fact1_liquid"] + 3.2, "dur": 1.6, "vol": 0.36, "fade_out": 0.40},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_fact1_liquid"] + 7.4, "dur": 0.50, "vol": 0.40},
        # s05 Briggs jams his armored shoulders inside the wooden whisker gate!
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_briggs_stuck"] + 1.2, "dur": 0.40, "vol": 0.40},
        {"file": "dragon-studio-armor-impact-from-sword-393843.mp3", "t": sync["t_briggs_stuck"] + 2.55, "dur": 0.90, "vol": 0.54, "fade_out": 0.25},
        {"file": "floraphonic-wood-smash-3-170418.mp3", "t": sync["t_briggs_stuck"] + 2.60, "dur": 0.80, "vol": 0.46, "fade_out": 0.22},
        {"file": "stu9-large-break-363165.mp3", "t": sync["t_briggs_stuck"] + 5.2, "dur": 0.70, "vol": 0.34, "fade_out": 0.25},
        # s06 Fact 2 32 Ear Muscles Radar: twin arcane sonic radar pings!
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_fact2_ears"] - 0.04, "dur": 0.42, "vol": 0.38},
        {"file": "chisper-magic-portal-close-645306.mp3", "t": sync["t_fact2_ears"] + 2.4, "dur": 1.6, "vol": 0.38, "fade_out": 0.35},
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": sync["t_fact2_ears"] + 6.5, "dur": 1.6, "vol": 0.38, "fade_out": 0.40},
        # s07 Fact 3 53 Spine Bones Mid-Air 0.3s Righting Reflex!
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_fact3_gravity"] + 1.1, "dur": 0.45, "vol": 0.42},
        {"file": "daviddumaisaudio-sword-slash-and-swing-185432.mp3", "t": sync["t_fact3_gravity"] + 4.8, "dur": 0.75, "vol": 0.38, "fade_out": 0.25},
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": sync["t_fact3_gravity"] + 7.6, "dur": 1.4, "vol": 0.40, "fade_out": 0.35},
        # s08 Fact 4 25-150 Hz Bone-Healing Purr 5-Layer Tunnel!
        {"file": "chisper-magic-portal-close-645306.mp3", "t": sync["t_fact4_purr"] + 2.2, "dur": 2.0, "vol": 0.44, "fade_out": 0.45},
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": sync["t_fact4_purr"] + 5.8, "dur": 1.8, "vol": 0.44, "fade_out": 0.40},
        {"file": "chisper-magic-portal-close-645306.mp3", "t": sync["t_fact4_purr"] + 9.2, "dur": 1.6, "vol": 0.40, "fade_out": 0.40},
        # s09 Fact 5 Nose Print + Retractable Claws (metallic unsheathe!) + Night Vision!
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_fact5_night"] - 0.04, "dur": 0.42, "vol": 0.38},
        {"file": "daviddumaisaudio-super-long-unsheathing-sword-scrape-185436.mp3", "t": sync["t_fact5_night"] + 3.6, "dur": 1.35, "vol": 0.36, "fade_out": 0.35},
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": sync["t_fact5_night"] + 7.5, "dur": 1.6, "vol": 0.42, "fade_out": 0.35},
        # s10 Briggs challenge armor stomp + whoosh
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_briggs_challenge"] - 0.05, "dur": 0.45, "vol": 0.40},
        {"file": "dragon-studio-hard-heavy-impact-515256.mp3", "t": sync["t_briggs_challenge"] + 2.8, "dur": 0.80, "vol": 0.36, "fade_out": 0.25},
        # s11 Gary quiet trigger into EXACT 0.60s SILENCE DROP!
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": sync["t_gary_trigger"] + 1.8, "dur": 1.0, "vol": 0.34, "fade_out": 0.35},
        # s12 MIND-BLOWING PLOT TWIST IMPACT right at t_drop_end!
        {"file": "dragon-studio-heavy-impact-loud-515259.mp3", "t": t_drop1, "dur": 1.45, "vol": 0.60, "fade_out": 0.45},
        {"file": "chisper-magic-portal-close-645306.mp3", "t": t_drop1 + 0.08, "dur": 1.8, "vol": 0.48, "fade_out": 0.40},
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": sync["t_twist_reveal"] + 5.8, "dur": 1.7, "vol": 0.44, "fade_out": 0.40},
        # s13 Briggs willpower melts & offers golden salmon platter!
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_briggs_melt"] - 0.04, "dur": 0.45, "vol": 0.38},
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": sync["t_briggs_melt"] + 4.2, "dur": 1.6, "vol": 0.42, "fade_out": 0.40},
        # s14a Mira victory laugh + s14b Gary final punchline shimmer!
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": sync["t_mira_laugh"], "dur": 1.5, "vol": 0.40, "fade_out": 0.40},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": sync["t_gary_outro"] - 0.04, "dur": 0.45, "vol": 0.38},
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": max(0.0, dur - 1.6), "dur": 1.4, "vol": 0.38, "fade_out": 0.50},
    ]
    build_real_foley_layer(foley_events, dur, FOLEY_WAV)

    print("[4/4] Sidechain-ducking & mastering to -14.0 LUFS stereo...", flush=True)
    fc = (
        "[0:a]asplit=2[vo_mix][vo_sc];"
        "[1:a]volume=0.15[bgm_pre];"
        "[bgm_pre][vo_sc]sidechaincompress=threshold=0.03:ratio=4.6:attack=15:release=220[bgm_duck];"
        "[2:a]volume=0.80[sfx_pre];"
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

    # Stamp exact 0.000000 RMS dead silence drop AFTER loudnorm!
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
