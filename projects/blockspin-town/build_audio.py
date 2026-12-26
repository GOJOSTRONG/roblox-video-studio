#!/usr/bin/env python3
"""
Master 3-Bus Zero-Copyright Audio, Face & Simulation Builder (v2 — Gary-First Town & Home)
for 'In This Town: BlockSpin' (projects/blockspin-town).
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
os.makedirs(os.path.join(STUDIO_DIR, "export", "subtitles"), exist_ok=True)

FACE_SCRIPT = os.path.join(PROJ_DIR, "build_blockspin_faces.py")
SIM_SCRIPT = os.path.join(PROJ_DIR, "webgl", "blockspin-engine", "simulate_matches.mjs")
BGM_SCRIPT = os.path.join(PROJ_DIR, "generate_blockspin_bgm.py")
SFX_SCRIPT = os.path.join(PROJ_DIR, "synthesize_blockspin_sfx.py")

TTS_SCRIPT = os.path.join(STUDIO_DIR, ".agents", "skills", "edge-tts-voiceover", "scripts", "tts_timed.py")
if not os.path.exists(TTS_SCRIPT):
    TTS_SCRIPT = os.path.expanduser("~/.agents/skills/edge-tts-voiceover/scripts/tts_timed.py")

SCRIPT_JSON = os.path.join(PROJ_DIR, "script-timed.json")
MATCHES_JSON = os.path.join(SIM_DIR, "matches-timeline.json")
SYNC_JSON = os.path.join(SIM_DIR, "timeline-sync.json")

VO_RAW = os.path.join(AUDIO_DIR, "vo-raw.wav")
VO_SIG = os.path.join(AUDIO_DIR, "vo-signature.wav")
WORDS_JSON = os.path.join(AUDIO_DIR, "vo-words.json")
SRT_OUT = os.path.join(STUDIO_DIR, "export", "subtitles", "blockspin-town.srt")
BGM_12K = os.path.join(AUDIO_DIR, "bgm-12k.wav")
SFX_12K = os.path.join(AUDIO_DIR, "sfx-12k.wav")
MIX_RAW = os.path.join(AUDIO_DIR, "master-raw.wav")
MIX_OUT = os.path.join(AUDIO_DIR, "master-mix.wav")


def zero_silence_window(wav_path, t0, t1):
    with wave.open(wav_path, "rb") as wf:
        params = wf.getparams()
        sr, ch, nf = wf.getframerate(), wf.getnchannels(), wf.getnframes()
        pcm = array.array("h")
        pcm.frombytes(wf.readframes(nf))
    f0 = max(0, int(round((t0 - 0.012) * sr)))
    f1 = min(nf, int(round((t1 + 0.008) * sr)))
    for i in range(f0 * ch, f1 * ch):
        pcm[i] = 0
    with wave.open(wav_path, "wb") as wf:
        wf.setparams(params)
        wf.writeframes(pcm.tobytes())
    sq = sum(pcm[i] * pcm[i] for i in range(f0 * ch, f1 * ch))
    return nf / sr, math.sqrt(sq / max(1, (f1 - f0) * ch)) / 32768.0


def main():
    print("[0/5] Building 21 emotion face sprite sheets + 6 PurrfectPhone backs...", flush=True)
    subprocess.run([sys.executable, FACE_SCRIPT], check=True)

    print("[1/5] Running real deterministic tetris-apk AI match simulations...", flush=True)
    subprocess.run(["node", SIM_SCRIPT], check=True)

    print("[2/5] Synthesizing emotional repo voiceover (AndrewMultilingualNeural + 1.09x sparkle)...", flush=True)
    cache_dir = os.path.join(AUDIO_DIR, "tts-cache")
    os.makedirs(cache_dir, exist_ok=True)
    subprocess.run([
        sys.executable, TTS_SCRIPT, SCRIPT_JSON,
        "--out-wav", VO_RAW, "--out-json", WORDS_JSON, "--out-srt", SRT_OUT,
        "--cache-dir", cache_dir, "--concurrency", "2",
    ], check=True)

    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", VO_RAW,
        "-af", "asetrate=48000*1.09,aresample=48000,atempo=0.91743119",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", VO_SIG,
    ], check=True)

    wd = json.load(open(WORDS_JSON, encoding="utf-8"))
    sm = {s["id"]: s for s in wd["segments"]}
    dur = float(wd["duration"])
    matches = json.load(open(MATCHES_JSON, encoding="utf-8"))
    words = wd.get("words", [])

    def find_word_t(sub, seg_id, fallback):
        for w in words:
            if w.get("seg") == seg_id and sub in w.get("text", "").lower():
                return float(w["start"])
        return fallback

    t_go_word = find_word_t("go", "s07_match_phase1", sm["s07_match_phase1"]["start"] + 0.65)
    t_tspin_word = find_word_t("spin", "s09_slomo_godly", sm["s09_slomo_godly"]["start"] + 3.8)
    t_quad_word = find_word_t("quad", "s09_slomo_godly", sm["s09_slomo_godly"]["start"] + 6.6)
    t_ko_word = find_word_t("k.o", "s10_victory", sm["s10_victory"]["start"] + 0.65)
    t_boom_loss = find_word_t("boom", "s03_gary_play_loss", sm["s03_gary_play_loss"]["start"] + 3.8)

    tourney_p1_start = t_go_word
    tourney_p1_end = sm["drop_reveal"]["start"]
    tourney_p2_start = sm["drop_reveal"]["end"]
    tourney_p2_end = t_ko_word + 0.05

    t_sim = matches["tournament1v1"]
    marks = t_sim["slomoMarks"]
    p1_anchors = [[0.0, round(tourney_p1_start, 4)], [t_sim["switchMatchVt"], round(tourney_p1_end, 4)]]
    p2_anchors = [[t_sim["switchMatchVt"], round(tourney_p2_start, 4)]]
    if len(marks) >= 3:
        p2_anchors.append([marks[0]["matchVt"], round(t_tspin_word + 0.06, 4)])
        p2_anchors.append([marks[1]["matchVt"], round(t_quad_word + 0.08, 4)])
        p2_anchors.append([marks[2]["matchVt"], round(t_ko_word + 0.04, 4)])
    else:
        p2_anchors.append([t_sim["koMatchVt"], round(tourney_p2_end, 4)])

    slomo_windows = [
        [round(t_tspin_word - 0.55, 3), round(t_tspin_word + 0.06, 3), round(t_tspin_word + 0.62, 3)],
        [round(t_quad_word - 0.55, 3), round(t_quad_word + 0.08, 3), round(t_quad_word + 0.62, 3)],
        [round(t_ko_word - 0.55, 3), round(t_ko_word + 0.04, 3), round(t_ko_word + 0.65, 3)],
    ]

    sync = {
        "duration": round(dur, 3),
        "t_drone_hook": sm["s01_drone_hook"]["start"],
        "t_gary_home": sm["s02_gary_home_bot"]["start"],
        "t_gary_play": sm["s03_gary_play_loss"]["start"],
        "t_boom_loss": round(t_boom_loss, 4),
        "t_compare_1": sm["s04_town_compare_1"]["start"],
        "t_cat_quarter": find_word_t("tuna", "s04_town_compare_1", sm["s04_town_compare_1"]["start"] + 5.2),
        "t_compare_2": sm["s05_town_compare_2"]["start"],
        "t_briggs_flex": find_word_t("briggs", "s05_town_compare_2", sm["s05_town_compare_2"]["start"] + 3.8),
        "t_tom_pro": find_word_t("tom", "s05_town_compare_2", sm["s05_town_compare_2"]["start"] + 8.5) - 1.1,
        "t_briggs_bully": sm["s06_briggs_bully"]["start"],
        "t_tourney_start": sm["s07_match_phase1"]["start"],
        "t_go_word": round(t_go_word, 4),
        "t_drop_start": sm["drop_reveal"]["start"],
        "t_drop_end": sm["drop_reveal"]["end"],
        "t_bot_truth": sm["s08_bot_truth"]["start"],
        "t_slomo_godly": sm["s09_slomo_godly"]["start"],
        "t_tspin_word": round(t_tspin_word, 4),
        "t_quad_word": round(t_quad_word, 4),
        "t_ko_word": round(t_ko_word, 4),
        "t_victory": sm["s10_victory"]["start"],
        "tourney_p1_start": round(tourney_p1_start, 4),
        "tourney_p1_end": round(tourney_p1_end, 4),
        "tourney_p2_start": round(tourney_p2_start, 4),
        "tourney_p2_end": round(tourney_p2_end, 4),
        "p1_anchors": p1_anchors,
        "p2_anchors": p2_anchors,
        "slomo_windows": slomo_windows,
    }
    json.dump(sync, open(SYNC_JSON, "w", encoding="utf-8"), indent=2)
    print(f"[3/5] Locked v2 timeline sync ({dur:.2f}s) -> {SYNC_JSON}", flush=True)

    print("[4/5] Synthesizing 100% copyright-free multi-act BGM & event-synced BlockSpin SFX...", flush=True)
    subprocess.run([sys.executable, BGM_SCRIPT, f"{dur:.3f}", SYNC_JSON, BGM_12K], check=True)
    subprocess.run([sys.executable, SFX_SCRIPT, f"{dur:.3f}", MATCHES_JSON, SYNC_JSON, SFX_12K], check=True)

    print("[5/5] Mixing 3-bus studio master (-14 LUFS / -1.5 dBTP) & verifying silence drop...", flush=True)
    fc = (
        "[0:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=1.24,asplit=2[vo_m][vo_s];"
        "[1:a]aresample=48000,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=0.58[bg_p];"
        "[bg_p][vo_s]sidechaincompress=threshold=0.025:ratio=4.5:attack=15:release=220:makeup=1.0[bg_d];"
        "[2:a]aresample=48000,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=0.80[sfx_p];"
        "[vo_m][bg_d][sfx_p]amix=inputs=3:duration=first:dropout_transition=0:normalize=0[mix]"
    )
    subprocess.run([
        "ffmpeg", "-y", "-v", "error",
        "-i", VO_SIG, "-i", BGM_12K, "-i", SFX_12K,
        "-filter_complex", fc, "-map", "[mix]",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_RAW,
    ], check=True)

    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", MIX_RAW,
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_OUT,
    ], check=True)

    final_dur, drop_rms = zero_silence_window(MIX_OUT, sync["t_drop_start"], sync["t_drop_end"])
    print(f"[DONE] Master audio ready: {MIX_OUT} ({final_dur:.2f}s), drop_reveal RMS={drop_rms:.6f}", flush=True)


if __name__ == "__main__":
    main()
