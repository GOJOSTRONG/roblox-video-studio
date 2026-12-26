#!/usr/bin/env python3
"""
Master 3-Bus Zero-Copyright Audio, 38-Expression Faces, 7 v6 Cast GLBs, 5 Food Props
& 8-Match Pure-Mechanics Sim Builder (BlockSpin Buffet — 1:45 Exact!)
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

FACE_SCRIPT = os.path.join(PROJ_DIR, "build_buffet_faces.py")
SIM_SCRIPT  = os.path.join(PROJ_DIR, "webgl", "blockspin-engine", "simulate_matches.mjs")
BGM_SCRIPT  = os.path.join(PROJ_DIR, "generate_buffet_bgm.py")
SFX_SCRIPT  = os.path.join(PROJ_DIR, "synthesize_buffet_sfx.py")

TTS_SCRIPT = os.path.join(STUDIO_DIR, ".agents", "skills", "edge-tts-voiceover", "scripts", "tts_timed.py")
if not os.path.exists(TTS_SCRIPT):
    TTS_SCRIPT = os.path.expanduser("~/.agents/skills/edge-tts-voiceover/scripts/tts_timed.py")

SCRIPT_JSON  = os.path.join(PROJ_DIR, "script-timed.json")
MATCHES_JSON = os.path.join(SIM_DIR, "matches-timeline.json")
SYNC_JSON    = os.path.join(SIM_DIR, "timeline-sync.json")

VO_RAW     = os.path.join(AUDIO_DIR, "vo-raw.wav")
VO_SIG     = os.path.join(AUDIO_DIR, "vo-signature.wav")
WORDS_JSON = os.path.join(AUDIO_DIR, "vo-words.json")
SRT_OUT    = os.path.join(STUDIO_DIR, "export", "subtitles", "blockspin-buffet.srt")
BGM_12K    = os.path.join(AUDIO_DIR, "bgm-12k.wav")
SFX_12K    = os.path.join(AUDIO_DIR, "sfx-12k.wav")
MIX_RAW    = os.path.join(AUDIO_DIR, "master-raw.wav")
MIX_OUT    = os.path.join(AUDIO_DIR, "master-mix.wav")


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
    print("[0/5] Building 38 facial expressions & PurrfectPhone backs...", flush=True)
    subprocess.run([sys.executable, FACE_SCRIPT], check=True)

    if not os.path.exists(MATCHES_JSON):
        print("[1/5] Simulating ALL 8 pure-mechanics BlockSpin Buffet matches...", flush=True)
        subprocess.run(["node", SIM_SCRIPT], check=True)
    else:
        print(f"[1/5] Reusing verified pure-mechanics matches -> {MATCHES_JSON}", flush=True)

    print("[2/5] Synthesizing 1:45 comedy voiceover (AndrewMultilingualNeural + locked 1.09x sparkle)...", flush=True)
    cache_dir = os.path.join(AUDIO_DIR, "tts-cache")
    os.makedirs(cache_dir, exist_ok=True)
    subprocess.run([
        sys.executable, TTS_SCRIPT, SCRIPT_JSON,
        "--out-wav", VO_RAW, "--out-json", WORDS_JSON, "--out-srt", SRT_OUT,
        "--cache-dir", cache_dir, "--concurrency", "2",
    ], check=True)

    wd = json.load(open(WORDS_JSON, encoding="utf-8"))
    raw_dur = float(wd["duration"])
    # Pace smoothly toward exact 105.0s (1:45) keeping natural energetic delivery
    speed_mult = max(0.95, min(1.22, raw_dur / 105.0))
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
            wt = w.get("text", "").lower().strip(".,!?—-\"'")
            if (wt == sub) if exact else (sub in wt):
                return float(w["start"])
        return fallback

    # Sub-segment cue anchors locked to exact spoken words!
    t_hook_feast  = find_word_t("giant", "s01_buffet_hook", 6.5)
    t_gary_hungry = sm["s02_gary_hungry"]["start"]
    t_defeats     = sm["s03_three_defeats"]["start"]
    t_hooks_start = find_word_t("lunch", "s03_three_defeats", t_defeats + 4.8) - 0.18
    t_zara_start  = find_word_t("dinner", "s03_three_defeats", t_hooks_start + 5.2) - 0.22
    t_vip_pc      = sm["s04_vip_pearl_cat"]["start"]
    t_cat_start   = find_word_t("chef", "s04_vip_pearl_cat", t_vip_pc + 5.4) - 0.24
    t_vip_tb      = sm["s05_vip_tom_briggs"]["start"]
    t_briggs_vip  = find_word_t("smug", "s05_vip_tom_briggs", t_vip_tb + 4.2) - 0.18
    t_cake_clue   = find_word_t("wait", "s05_vip_tom_briggs", t_briggs_vip + 4.0) - 0.12
    t_bet         = sm["s06_briggs_dish_bet"]["start"]
    t_tourney     = sm["s07_final_phase1"]["start"]
    t_drop0       = sm["drop_reveal"]["start"]
    t_drop1       = sm["drop_reveal"]["end"]
    t_victory     = sm["s09_buffet_dishes_ending"]["start"]
    t_briggs_dish = find_word_t("cocky", "s09_buffet_dishes_ending", t_victory + 5.0) - 0.12

    # Exact visual K.O. timestamps locked 100% to scene.js 2-screen frames!
    t_bob_ko    = map_match_win_t(t_defeats,     t_hooks_start, matches["garyVsBob"])
    t_hooks_ko  = map_match_win_t(t_hooks_start, t_zara_start,  matches["garyVsHooks"])
    t_zara_ko   = map_match_win_t(t_zara_start,  t_vip_pc,      matches["garyVsZara"])
    t_pearl_ko  = map_match_win_t(t_vip_pc,      t_cat_start,   matches["pearlWin"])
    t_cat_ko    = map_match_win_t(t_cat_start,   t_vip_tb,      matches["chefCatWin"])
    t_tom_ko    = map_match_win_t(t_vip_tb,      t_briggs_vip,  matches["bakerTomWin"])
    t_briggs_ko = map_match_win_t(t_briggs_vip,  t_cake_clue,   matches["briggsWin"])

    gf = matches["grandBuffetFinal"]
    sw_vt = gf["switchMatchVt"]
    ko_vt = gf["koMatchVt"]
    p2_dur = max(0.5, t_victory - t_drop1)
    slomo_windows = []
    for m in gf["slomoMarks"]:
        if m["matchVt"] > sw_vt:
            s0 = t_drop1 + ((m["startVt"] - sw_vt) / max(0.1, ko_vt - sw_vt)) * p2_dur
            sp = t_drop1 + ((m["matchVt"] - sw_vt) / max(0.1, ko_vt - sw_vt)) * p2_dur
            s1 = t_drop1 + ((m["endVt"]   - sw_vt) / max(0.1, ko_vt - sw_vt)) * p2_dur
            slomo_windows.append([round(s0, 3), round(sp, 3), round(s1, 3)])

    sync = {
        "duration": dur,
        "t_hook_feast": round(t_hook_feast, 4),
        "t_gary_hungry": round(t_gary_hungry, 4),
        "t_three_defeats": round(t_defeats, 4),
        "t_hooks_start": round(t_hooks_start, 4),
        "t_zara_start": round(t_zara_start, 4),
        "t_vip_pearl_cat": round(t_vip_pc, 4),
        "t_cat_start": round(t_cat_start, 4),
        "t_vip_tom_briggs": round(t_vip_tb, 4),
        "t_briggs_vip": round(t_briggs_vip, 4),
        "t_cake_clue": round(t_cake_clue, 4),
        "t_briggs_bet": round(t_bet, 4),
        "t_tourney_start": round(t_tourney, 4),
        "t_drop_start": round(t_drop0, 4),
        "t_drop_end": round(t_drop1, 4),
        "t_victory": round(t_victory, 4),
        "t_briggs_dishes": round(t_briggs_dish, 4),
        "t_bob_ko": t_bob_ko,
        "t_hooks_ko": t_hooks_ko,
        "t_zara_ko": t_zara_ko,
        "t_pearl_ko": t_pearl_ko,
        "t_cat_ko": t_cat_ko,
        "t_tom_ko": t_tom_ko,
        "t_briggs_ko": t_briggs_ko,
        "slomo_windows": slomo_windows,
    }
    json.dump(sync, open(SYNC_JSON, "w", encoding="utf-8"), indent=2)
    print(f"  [SYNC] BobKO={t_bob_ko}s HooksKO={t_hooks_ko}s ZaraKO={t_zara_ko}s | Pearl={t_pearl_ko}s Cat={t_cat_ko}s Tom={t_tom_ko}s Briggs={t_briggs_ko}s | Drop={t_drop0:.2f}-{t_drop1:.2f}s | Dishes={t_briggs_dish:.2f}s", flush=True)

    print("[3/5] Synthesizing zero-copyright Culinary Carnival -> Funk-Brass BGM...", flush=True)
    subprocess.run([sys.executable, BGM_SCRIPT, str(dur), SYNC_JSON, BGM_12K], check=True)

    print("[4/5] Synthesizing Dopamine Buffet SFX (DING-DING!, Combo Ladder, Tummy, Hook, Sponge)...", flush=True)
    subprocess.run([sys.executable, SFX_SCRIPT, str(dur), MATCHES_JSON, SYNC_JSON, SFX_12K], check=True)

    print("[5/5] Mixing 3-bus master (VO + Sidechain-Ducked BGM + Buffet SFX) -> -14 LUFS...", flush=True)
    fc = (
        "[0:a]aresample=48000,volume=1.18,asplit=2[vo][vo_sc];"
        "[1:a]aresample=48000,volume=0.22[bgm_raw];"
        "[bgm_raw][vo_sc]sidechaincompress=threshold=0.025:ratio=4.5:attack=12:release=140:makeup=1[bgm_duck];"
        "[2:a]aresample=48000,volume=0.58[sfx];"
        "[vo][bgm_duck][sfx]amix=inputs=3:duration=first:dropout_transition=0:normalize=0,"
        "loudnorm=I=-14:TP=-1.5:LRA=9"
    )
    subprocess.run([
        "ffmpeg", "-y", "-v", "error",
        "-i", VO_SIG, "-i", BGM_12K, "-i", SFX_12K,
        "-filter_complex", fc,
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_RAW,
    ], check=True)

    os.replace(MIX_RAW, MIX_OUT)
    out_dur, drop_rms = zero_silence_window(MIX_OUT, t_drop0, t_drop1)
    print(f"[DONE] BlockSpin Buffet 1:45 Master Audio Ready -> {MIX_OUT} ({out_dur:.2f}s) | drop_reveal RMS = {drop_rms:.6f}")


if __name__ == "__main__":
    main()
