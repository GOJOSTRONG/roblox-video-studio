#!/usr/bin/env python3
"""
Master 3-Bus Zero-Copyright Horror Audio & 60 FPS Pure-Mechanics Sim Builder
Episode 4: "In This Town, Every Night You Play Spin Blox to Survive!"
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
BGM_SCRIPT = os.path.join(PROJ_DIR, "generate_horror_bgm.py")
SFX_SCRIPT = os.path.join(PROJ_DIR, "synthesize_horror_sfx.py")

TTS_SCRIPT = os.path.join(STUDIO_DIR, ".agents", "skills", "edge-tts-voiceover", "scripts", "tts_timed.py")
if not os.path.exists(TTS_SCRIPT):
    TTS_SCRIPT = os.path.expanduser("~/.agents/skills/edge-tts-voiceover/scripts/tts_timed.py")

SCRIPT_JSON  = os.path.join(PROJ_DIR, "script-timed.json")
MATCHES_JSON = os.path.join(SIM_DIR, "matches-timeline.json")
SYNC_JSON    = os.path.join(SIM_DIR, "timeline-sync.json")

VO_RAW     = os.path.join(AUDIO_DIR, "vo-raw.wav")
VO_SIG     = os.path.join(AUDIO_DIR, "vo-signature.wav")
WORDS_JSON = os.path.join(AUDIO_DIR, "vo-words.json")
SRT_OUT    = os.path.join(STUDIO_DIR, "export", "subtitles", "spinblox-midnight.srt")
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
        print("[1/4] Simulating ALL 4 pure-mechanics 60 FPS Spin Blox Midnight matches...", flush=True)
        subprocess.run(["node", SIM_SCRIPT], check=True)
    else:
        print(f"[1/4] Reusing verified 60 FPS pure-mechanics matches -> {MATCHES_JSON}", flush=True)

    print("[2/4] Synthesizing Episode 4 horror voiceover (AndrewMultilingualNeural + locked 1.09x sparkle)...", flush=True)
    cache_dir = os.path.join(AUDIO_DIR, "tts-cache")
    os.makedirs(cache_dir, exist_ok=True)
    subprocess.run([
        sys.executable, TTS_SCRIPT, SCRIPT_JSON,
        "--out-wav", VO_RAW, "--out-json", WORDS_JSON, "--out-srt", SRT_OUT,
        "--cache-dir", cache_dir, "--concurrency", "1",
    ], check=True)

    wd = json.load(open(WORDS_JSON, encoding="utf-8"))
    raw_dur = float(wd["duration"])
    speed_mult = max(1.0, min(1.22, raw_dur / 70.0))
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
    print(f"  [pace] Scaled {raw_dur:.2f}s -> {dur:.2f}s (target 70s variable sprint @ 60 FPS, speed={speed_mult:.3f}x, locked 1.09x pitch)", flush=True)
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

    t_drone          = sm["s01_midnight_drone"]["start"]
    t_rumor          = sm["s02_first_lost_rumor"]["start"]
    t_rumor_grin     = find_word_t("pitch", "s02_first_lost_rumor", t_rumor + 4.4) - 0.14
    t_survivors      = sm["s03_tonight_survivors"]["start"]
    t_tom_start      = find_word_t("baker", "s03_tonight_survivors", t_survivors + 4.0) - 0.18
    t_curfew         = sm["s04_gary_curfew"]["start"]
    t_cat_hiss       = find_word_t("hissed", "s04_gary_curfew", t_curfew + 3.4) - 0.15
    t_monster_reveal = find_word_t("pressed", "s04_gary_curfew", t_curfew + 4.6) - 0.12
    t_tourney        = sm["s05_horror_phase1"]["start"]
    t_drop0          = sm["drop_reveal"]["start"]
    t_drop1          = sm["drop_reveal"]["end"]
    t_victory        = sm["s07_sunrise_twist"]["start"]
    t_phone_stinger  = find_word_t("wait", "s07_sunrise_twist", t_victory + 3.2) - 0.14

    t_briggs_ko = map_match_win_t(t_rumor,     t_rumor_grin, matches["briggsMidnightLoss"])
    t_pearl_ko  = map_match_win_t(t_survivors, t_tom_start,  matches["pearlSurvive"])
    t_tom_ko    = map_match_win_t(t_tom_start, t_curfew,     matches["tomSurvive"])

    sf = matches["midnightSurvivalFinal"]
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
        "t_drone": round(t_drone, 4),
        "t_rumor": round(t_rumor, 4),
        "t_rumor_grin": round(t_rumor_grin, 4),
        "t_survivors": round(t_survivors, 4),
        "t_tom_start": round(t_tom_start, 4),
        "t_curfew": round(t_curfew, 4),
        "t_cat_hiss": round(t_cat_hiss, 4),
        "t_monster_reveal": round(t_monster_reveal, 4),
        "t_tourney_start": round(t_tourney, 4),
        "t_drop_start": round(t_drop0, 4),
        "t_drop_end": round(t_drop1, 4),
        "t_victory": round(t_victory, 4),
        "t_phone_stinger": round(t_phone_stinger, 4),
        "t_briggs_ko": t_briggs_ko,
        "t_pearl_ko": t_pearl_ko,
        "t_tom_ko": t_tom_ko,
        "slomo_windows": slomo_windows,
    }
    json.dump(sync, open(SYNC_JSON, "w", encoding="utf-8"), indent=2)

    print("[3/4] Preparing BGM (Lyria studio track if present, else procedural fallback) & Interactive SFX...", flush=True)
    lyria_bgm = os.path.join(AUDIO_DIR, "lyria-bgm.mp3")
    use_lyria = os.path.exists(lyria_bgm)
    if use_lyria:
        bgm_input = lyria_bgm
        bgm_vol = "0.24"
        bgm_eq = ",equalizer=f=2400:t=q:w=1.2:g=-2.5,apad"
        print(f"  [bgm] Using Google Lyria studio track -> {lyria_bgm}", flush=True)
    else:
        subprocess.run([sys.executable, BGM_SCRIPT, str(dur), SYNC_JSON, BGM_12K], check=True)
        bgm_input = BGM_12K
        bgm_vol = "0.31"
        bgm_eq = ""
    subprocess.run([sys.executable, SFX_SCRIPT, str(dur), MATCHES_JSON, SYNC_JSON, SFX_12K], check=True)

    print("[4/4] Mixing 3-bus master -> -14 LUFS & exact 0.000000 RMS silence drop...", flush=True)
    fc = (
        "[0:a]aresample=48000,volume=1.18,asplit=2[vo][vo_sc];"
        f"[1:a]aresample=48000{bgm_eq},volume={bgm_vol}[bgm_raw];"
        "[bgm_raw][vo_sc]sidechaincompress=threshold=0.025:ratio=3.2:attack=15:release=180:makeup=1[bgm_duck];"
        "[2:a]aresample=48000,volume=0.58[sfx];"
        "[vo][bgm_duck][sfx]amix=inputs=3:duration=first:dropout_transition=0:normalize=0,"
        "loudnorm=I=-14:TP=-1.5:LRA=9"
    )
    subprocess.run([
        "ffmpeg", "-y", "-v", "error",
        "-i", VO_SIG, "-i", bgm_input, "-i", SFX_12K,
        "-filter_complex", fc,
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_RAW,
    ], check=True)

    os.replace(MIX_RAW, MIX_OUT)
    out_dur, drop_rms = zero_silence_window(MIX_OUT, t_drop0, t_drop1)
    print(f"[DONE] Spin Blox Midnight Horror 60FPS Audio Ready -> {MIX_OUT} ({out_dur:.2f}s) | drop_reveal RMS = {drop_rms:.6f}")


if __name__ == "__main__":
    main()
