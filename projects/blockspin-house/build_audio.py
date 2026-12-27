#!/usr/bin/env python3
"""
Master 3-Bus Zero-Copyright Audio, PurrfectPhone Textures & 60 FPS Pure-Mechanics Sim Builder
Episode 3: "In This Town, Every BlockSpin Win Upgrades Your House!"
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

SIM_SCRIPT = os.path.join(PROJ_DIR, "webgl", "blockspin-engine", "simulate_matches.mjs")
BGM_SCRIPT = os.path.join(PROJ_DIR, "generate_house_bgm.py")
SFX_SCRIPT = os.path.join(PROJ_DIR, "synthesize_house_sfx.py")

TTS_SCRIPT = os.path.join(STUDIO_DIR, ".agents", "skills", "edge-tts-voiceover", "scripts", "tts_timed.py")
if not os.path.exists(TTS_SCRIPT):
    TTS_SCRIPT = os.path.expanduser("~/.agents/skills/edge-tts-voiceover/scripts/tts_timed.py")

SCRIPT_JSON  = os.path.join(PROJ_DIR, "script-timed.json")
MATCHES_JSON = os.path.join(SIM_DIR, "matches-timeline.json")
SYNC_JSON    = os.path.join(SIM_DIR, "timeline-sync.json")

VO_RAW     = os.path.join(AUDIO_DIR, "vo-raw.wav")
VO_SIG     = os.path.join(AUDIO_DIR, "vo-signature.wav")
WORDS_JSON = os.path.join(AUDIO_DIR, "vo-words.json")
SRT_OUT    = os.path.join(STUDIO_DIR, "export", "subtitles", "blockspin-house.srt")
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
    if not os.path.exists(MATCHES_JSON):
        print("[1/4] Simulating ALL 7 pure-mechanics 60 FPS BlockSpin Sky Castle matches...", flush=True)
        subprocess.run(["node", SIM_SCRIPT], check=True)
    else:
        print(f"[1/4] Reusing verified 60 FPS pure-mechanics matches -> {MATCHES_JSON}", flush=True)

    print("[2/4] Synthesizing Episode 3 voiceover (AndrewMultilingualNeural + locked 1.09x sparkle)...", flush=True)
    cache_dir = os.path.join(AUDIO_DIR, "tts-cache")
    os.makedirs(cache_dir, exist_ok=True)
    subprocess.run([
        sys.executable, TTS_SCRIPT, SCRIPT_JSON,
        "--out-wav", VO_RAW, "--out-json", WORDS_JSON, "--out-srt", SRT_OUT,
        "--cache-dir", cache_dir, "--concurrency", "1",
    ], check=True)

    wd = json.load(open(WORDS_JSON, encoding="utf-8"))
    raw_dur = float(wd["duration"])
    speed_mult = max(1.0, min(1.22, raw_dur / 88.0))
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

    sm = {s["id"]: s for s in wd["segments"]}
    dur = float(wd["duration"])
    print(f"  [pace] Scaled {raw_dur:.2f}s -> {dur:.2f}s (target 88s @ 60 FPS, speed={speed_mult:.3f}x, locked 1.09x pitch)", flush=True)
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

    t_hook_boom   = find_word_t("boom", "s01_town_drone", 6.8)
    t_gary_box    = sm["s02_gary_box"]["start"]
    t_early       = sm["s03_early_losses"]["start"]
    t_hooks_start = find_word_t("captain", "s03_early_losses", t_early + 3.8) - 0.25
    t_cat_town    = sm["s04_cat_and_town"]["start"]
    t_pearl_start = find_word_t("madam", "s04_cat_and_town", t_cat_town + 5.8) - 0.16
    t_tom_start   = find_word_t("master", "s04_cat_and_town", t_pearl_start + 3.2) - 0.16
    t_briggs_m    = find_word_t("rich", "s04_cat_and_town", t_tom_start + 3.2) - 0.16
    t_bet         = sm["s05_briggs_bet"]["start"]
    t_tape_clue   = find_word_t("wait", "s05_briggs_bet", t_bet + 10.0) - 0.10
    t_tourney     = sm["s06_final_phase1"]["start"]
    t_drop0       = sm["drop_reveal"]["start"]
    t_drop1       = sm["drop_reveal"]["end"]
    t_victory     = sm["s08_raincloud_ending"]["start"]
    t_briggs_rain = find_word_t("cocky", "s08_raincloud_ending", t_victory + 5.2) - 0.12

    t_bob_ko    = map_match_win_t(t_early,       t_hooks_start, matches["garyVsBob"])
    t_hooks_ko  = map_match_win_t(t_hooks_start, t_cat_town,    matches["garyVsHooks"])
    t_cat_ko    = map_match_win_t(t_cat_town,    t_pearl_start, matches["catCondoWin"])
    t_pearl_ko  = map_match_win_t(t_pearl_start, t_tom_start,   matches["pearlVillaWin"])
    t_tom_ko    = map_match_win_t(t_tom_start,   t_briggs_m,    matches["tomMansionWin"])
    t_briggs_ko = map_match_win_t(t_briggs_m,    t_bet,         matches["briggsPentWin"])

    sf = matches["skyCastleFinal"]
    sw_vt, ko_vt = sf["switchMatchVt"], sf["koMatchVt"]
    p2_dur = max(0.5, t_victory - t_drop1)
    slomo_windows = []
    for m in sf["slomoMarks"]:
        if m["matchVt"] > sw_vt:
            s0 = t_drop1 + ((m["startVt"] - sw_vt) / max(0.1, ko_vt - sw_vt)) * p2_dur
            sp = t_drop1 + ((m["matchVt"] - sw_vt) / max(0.1, ko_vt - sw_vt)) * p2_dur
            s1 = t_drop1 + ((m["endVt"]   - sw_vt) / max(0.1, ko_vt - sw_vt)) * p2_dur
            slomo_windows.append([round(s0, 3), round(sp, 3), round(s1, 3)])

    sync = {
        "duration": dur,
        "t_hook_boom": round(t_hook_boom, 4),
        "t_gary_box": round(t_gary_box, 4),
        "t_early": round(t_early, 4),
        "t_hooks_start": round(t_hooks_start, 4),
        "t_cat_town": round(t_cat_town, 4),
        "t_pearl_start": round(t_pearl_start, 4),
        "t_tom_start": round(t_tom_start, 4),
        "t_briggs_m": round(t_briggs_m, 4),
        "t_briggs_bet": round(t_bet, 4),
        "t_tape_clue": round(t_tape_clue, 4),
        "t_tourney_start": round(t_tourney, 4),
        "t_drop_start": round(t_drop0, 4),
        "t_drop_end": round(t_drop1, 4),
        "t_victory": round(t_victory, 4),
        "t_briggs_rain": round(t_briggs_rain, 4),
        "t_bob_ko": t_bob_ko,
        "t_hooks_ko": t_hooks_ko,
        "t_cat_ko": t_cat_ko,
        "t_pearl_ko": t_pearl_ko,
        "t_tom_ko": t_tom_ko,
        "t_briggs_ko": t_briggs_ko,
        "slomo_windows": slomo_windows,
    }
    json.dump(sync, open(SYNC_JSON, "w", encoding="utf-8"), indent=2)

    print("[3/4] Synthesizing zero-copyright Sky-Town -> Hero Funk BGM & Interactive SFX...", flush=True)
    subprocess.run([sys.executable, BGM_SCRIPT, str(dur), SYNC_JSON, BGM_12K], check=True)
    subprocess.run([sys.executable, SFX_SCRIPT, str(dur), MATCHES_JSON, SYNC_JSON, SFX_12K], check=True)

    print("[4/4] Mixing 3-bus master -> -14 LUFS & exact 0.000000 RMS silence drop...", flush=True)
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
    print(f"[DONE] BlockSpin Sky Castle 60FPS Audio Ready -> {MIX_OUT} ({out_dur:.2f}s) | drop_reveal RMS = {drop_rms:.6f}")


if __name__ == "__main__":
    main()
