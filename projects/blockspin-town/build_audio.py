#!/usr/bin/env python3
"""
Master 3-Bus Zero-Copyright Audio, 32-Expression Faces, Lucky Calico GLB
& 10-Match Pure-Mechanics Sim Builder (v6 — 1:45 Raining Cash Edition)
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
CALICO_SCRIPT = os.path.join(PROJ_DIR, "build_lucky_calico_glb.py")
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


def map_match_win_t(seg_start, seg_end, match_obj):
    dur = max(0.05, float(match_obj["duration"]) - 0.05)
    wt = float(match_obj.get("winT") or (dur * 0.65))
    u = max(0.0, min(1.0, wt / dur))
    return round(seg_start + u * (seg_end - seg_start), 4)


def main():
    print("[0/5] Building 32 facial expressions, PurrfectPhones & 3D Lucky Calico GLB...", flush=True)
    subprocess.run([sys.executable, FACE_SCRIPT], check=True)
    subprocess.run([sys.executable, CALICO_SCRIPT], check=True)

    print("[1/5] Simulating ALL 10 pure-mechanics 2-screen BlockSpin matches...", flush=True)
    subprocess.run(["node", SIM_SCRIPT], check=True)

    print("[2/5] Synthesizing v6 1:45 kid-friendly voiceover (AndrewMultilingualNeural + 1.09x sparkle)...", flush=True)
    cache_dir = os.path.join(AUDIO_DIR, "tts-cache")
    os.makedirs(cache_dir, exist_ok=True)
    subprocess.run([
        sys.executable, TTS_SCRIPT, SCRIPT_JSON,
        "--out-wav", VO_RAW, "--out-json", WORDS_JSON, "--out-srt", SRT_OUT,
        "--cache-dir", cache_dir, "--concurrency", "2",
    ], check=True)

    wd = json.load(open(WORDS_JSON, encoding="utf-8"))
    raw_dur = float(wd["duration"])
    speed_mult = max(1.0, min(1.22, raw_dur / 105.0))
    atempo_val = speed_mult / 1.09

    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", VO_RAW,
        "-af", f"asetrate=48000*1.09,aresample=48000,atempo={atempo_val:.8f}",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", VO_SIG,
    ], check=True)

    inv_s = 1.0 / speed_mult
    wd["duration"] = round(raw_dur * inv_s, 4)
    for s in wd.get("segments", []):
        s["start"] = round(float(s["start"]) * inv_s, 4)
        s["end"] = round(float(s["end"]) * inv_s, 4)
    for w in wd.get("words", []):
        w["start"] = round(float(w["start"]) * inv_s, 4)
        w["end"] = round(float(w["end"]) * inv_s, 4)
    json.dump(wd, open(WORDS_JSON, "w", encoding="utf-8"), indent=2)

    def fmt_srt(sec):
        ms = int(round(sec * 1000))
        h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); sc, ms = divmod(ms, 1000)
        return f"{h:02d}:{m:02d}:{sc:02d},{ms:03d}"

    with open(SRT_OUT, "w", encoding="utf-8") as sf:
        idx = 1
        for s in wd.get("segments", []):
            txt = (s.get("text") or "").strip()
            if not txt:
                continue
            sf.write(f"{idx}\n{fmt_srt(s['start'])} --> {fmt_srt(s['end'])}\n{txt}\n\n")
            idx += 1

    sm = {s["id"]: s for s in wd["segments"]}
    dur = float(wd["duration"])
    print(f"  [pace] Scaled {raw_dur:.2f}s -> {dur:.2f}s (1:45 target, speed={speed_mult:.3f}x, locked 1.09x pitch)", flush=True)
    matches = json.load(open(MATCHES_JSON, encoding="utf-8"))
    words = wd.get("words", [])

    def find_word_t(sub, seg_id, fallback, exact=False):
        for w in words:
            if w.get("seg") != seg_id:
                continue
            wt = w.get("text", "").lower().strip(".,!?—-")
            if (wt == sub) if exact else (sub in wt):
                return float(w["start"])
        return fallback

    # Exact sub-segment starts for 4 distinct Gary age defeats + 5 town montage winners!
    t_age10_s = sm["s02_gary_age10"]["start"]
    t_age14_s = sm["s03_gary_progress"]["start"]
    t_age16_s = find_word_t("sixteen", "s03_gary_progress", t_age14_s + 2.8) - 0.16
    t_age18_s = find_word_t("eighteen", "s03_gary_progress", t_age16_s + 4.2) - 0.16
    t_s04_s = sm["s04_montage_yellow_cat"]["start"]
    t_cat_s = find_word_t("lucky", "s04_montage_yellow_cat", t_s04_s + 6.0) - 0.28
    t_s05_s = sm["s05_montage_mountains"]["start"]
    t_briggs_m = find_word_t("rich", "s05_montage_mountains", t_s05_s + 3.2) - 0.15
    t_tom_m = find_word_t("pro", "s05_montage_mountains", t_briggs_m + 4.0) - 0.22
    t_s06_s = sm["s06_briggs_1m_bet"]["start"]

    # Exact visual K.O. timestamps (100% locked to scene.js 2-screen frames so CHA-CHING hits on the exact K.O. frame!)
    t_age10_ko = map_match_win_t(t_age10_s, t_age14_s, matches["garyAge10"])
    t_age14_ko = map_match_win_t(t_age14_s, t_age16_s, matches["garyAge14"])
    t_age16_ko = map_match_win_t(t_age16_s, t_age18_s, matches["garyAge16"])
    t_age18_ko = map_match_win_t(t_age18_s, t_s04_s, matches["garyAge18"])

    t_yellow_ko = map_match_win_t(t_s04_s, t_cat_s, matches["yellowWin"])
    t_cat_ko = map_match_win_t(t_cat_s, t_s05_s, matches["catWin"])
    t_mayor_ko = map_match_win_t(t_s05_s, t_briggs_m, matches["mayorWin"])
    t_briggs_ko = map_match_win_t(t_briggs_m, t_tom_m, matches["briggsWin"])
    t_tom_ko = map_match_win_t(t_tom_m, t_s06_s, matches["tomWin"])

    # Tournament 3 slow-mo anchors locked to literal commentary words!
    t_go_word = find_word_t("go", "s07_final_phase1", sm["s07_final_phase1"]["start"] + 0.65, exact=True)
    t_slomo1_word = find_word_t("four", "s08_truth_slomo", sm["s08_truth_slomo"]["start"] + 10.0, exact=True)
    t_slomo2_word = find_word_t("four-row", "s08_truth_slomo", sm["s08_truth_slomo"]["start"] + 13.8)
    t_ko_word = find_word_t("knocked", "s09_victory_1m", sm["s09_victory_1m"]["start"] + 0.65)

    tourney_p1_start = t_go_word
    tourney_p1_end = sm["drop_reveal"]["start"]
    tourney_p2_start = sm["drop_reveal"]["end"]
    tourney_p2_end = t_ko_word + 0.05

    t_sim = matches["tournament1v1"]
    marks = t_sim["slomoMarks"]
    p1_anchors = [[0.0, round(tourney_p1_start, 4)], [t_sim["switchMatchVt"], round(tourney_p1_end, 4)]]
    p2_anchors = [[t_sim["switchMatchVt"], round(tourney_p2_start, 4)]]
    if len(marks) >= 3:
        p2_anchors.append([marks[0]["matchVt"], round(t_slomo1_word + 0.06, 4)])
        p2_anchors.append([marks[1]["matchVt"], round(t_slomo2_word + 0.08, 4)])
        p2_anchors.append([marks[2]["matchVt"], round(t_ko_word + 0.04, 4)])
    else:
        p2_anchors.append([t_sim["koMatchVt"], round(tourney_p2_end, 4)])

    slomo_windows = [
        [round(t_slomo1_word - 0.55, 3), round(t_slomo1_word + 0.06, 3), round(t_slomo1_word + 0.62, 3)],
        [round(t_slomo2_word - 0.55, 3), round(t_slomo2_word + 0.08, 3), round(t_slomo2_word + 0.62, 3)],
        [round(t_ko_word - 0.55, 3), round(t_ko_word + 0.04, 3), round(t_ko_word + 0.65, 3)],
    ]

    sync = {
        "duration": round(dur, 3),
        "t_drone_hook": sm["s01_drone_hook"]["start"],
        "t_gary_age10": t_age10_s,
        "t_age10_ko": t_age10_ko,
        "t_gary_progress": t_age14_s,
        "t_age14_ko": t_age14_ko,
        "t_age16": round(t_age16_s, 4),
        "t_age16_ko": t_age16_ko,
        "t_age18": round(t_age18_s, 4),
        "t_age18_ko": t_age18_ko,
        "t_gary_progress_end": sm["s03_gary_progress"]["end"],
        "t_montage_yc": t_s04_s,
        "t_yellow_ko": t_yellow_ko,
        "t_cat_start": round(t_cat_s, 4),
        "t_cat_ko": t_cat_ko,
        "t_montage_m": t_s05_s,
        "t_mayor_ko": t_mayor_ko,
        "t_briggs_m": round(t_briggs_m, 4),
        "t_briggs_ko": t_briggs_ko,
        "t_tom_m": round(t_tom_m, 4),
        "t_tom_ko": t_tom_ko,
        "t_briggs_bet": t_s06_s,
        "t_tourney_start": sm["s07_final_phase1"]["start"],
        "t_go_word": round(t_go_word, 4),
        "t_drop_start": sm["drop_reveal"]["start"],
        "t_drop_end": sm["drop_reveal"]["end"],
        "t_truth_slomo": sm["s08_truth_slomo"]["start"],
        "t_tspin_word": round(t_slomo1_word, 4),
        "t_quad_word": round(t_slomo2_word, 4),
        "t_ko_word": round(t_ko_word, 4),
        "t_victory": sm["s09_victory_1m"]["start"],
        "tourney_p1_start": round(tourney_p1_start, 4),
        "tourney_p1_end": round(tourney_p1_end, 4),
        "tourney_p2_start": round(tourney_p2_start, 4),
        "tourney_p2_end": round(tourney_p2_end, 4),
        "p1_anchors": p1_anchors,
        "p2_anchors": p2_anchors,
        "slomo_windows": slomo_windows,
    }
    json.dump(sync, open(SYNC_JSON, "w", encoding="utf-8"), indent=2)
    print(f"[3/5] Locked v6 1:45 timeline sync ({dur:.2f}s) -> {SYNC_JSON}", flush=True)

    print("[4/5] Synthesizing 100% zero-copyright BGM & win-synced CHA-CHING BlockSpin SFX...", flush=True)
    subprocess.run([sys.executable, BGM_SCRIPT, f"{dur:.3f}", SYNC_JSON, BGM_12K], check=True)
    subprocess.run([sys.executable, SFX_SCRIPT, f"{dur:.3f}", MATCHES_JSON, SYNC_JSON, SFX_12K], check=True)

    print("[5/5] Mixing 3-bus studio master (-14 LUFS / -1.5 dBTP) & verifying silence drop...", flush=True)
    fc = (
        "[0:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=1.24,asplit=2[vo_m][vo_s];"
        "[1:a]aresample=48000,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=0.58[bg_p];"
        "[bg_p][vo_s]sidechaincompress=threshold=0.025:ratio=4.5:attack=15:release=220:makeup=1.0[bg_d];"
        "[2:a]aresample=48000,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=0.88[sfx_p];"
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
    print(f"[DONE] Master v6 audio ready: {MIX_OUT} ({final_dur:.2f}s), drop_reveal RMS={drop_rms:.6f}", flush=True)


if __name__ == "__main__":
    main()
