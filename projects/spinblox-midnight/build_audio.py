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

    print("[3/4] Assembling Multi-Mood Google Lyria BGM + Real Recorded Foley SFX Pack...", flush=True)
    sys.path.insert(0, os.path.join(STUDIO_DIR, "scripts"))
    from studio_audio_pack import build_lyria_multimood_bgm, build_real_foley_layer, lyria_path  # noqa: E402

    subprocess.run([sys.executable, SFX_SCRIPT, str(dur), MATCHES_JSON, SYNC_JSON, SFX_12K], check=True)

    bgm_master = os.path.join(AUDIO_DIR, "bgm-lyria-master.wav")
    sfx_master = os.path.join(AUDIO_DIR, "sfx-foley-master.wav")

    if lyria_path("midnight_window_seat.mp3"):
        cues = [
            # Acts 0-5: Dreamy uncanny midnight liminal bed -> hard stop into 0.000000 RMS dead silence!
            {"file": "midnight_window_seat.mp3", "start": 0.0, "end": t_drop0 - 0.01, "offset": 0.0, "vol": 1.00, "fade_in": 0.08, "fade_out": 0.06},
            # Act 6: Slams into high-energy Lyria duel/comeback right after dead silence!
            {"file": "last_life_victory.mp3", "start": t_drop1 + 0.01, "end": t_victory + 0.45, "offset": 12.0, "vol": 1.08, "fade_in": 0.05, "fade_out": 0.55},
            # Act 7 Part A: Warm golden dawn relief via Lyria emotional bed!
            {"file": "cold_tea_and_open_windows.mp3", "start": t_victory - 0.15, "end": t_phone_stinger + 0.35, "offset": 3.0, "vol": 0.96, "fade_in": 0.45, "fade_out": 0.45},
            # Act 7 Part B: Eerie quiet midnight outro tail on the 11:59 cracked-phone grin stinger!
            {"file": "midnight_window_seat.mp3", "start": t_phone_stinger, "end": dur, "offset": 62.5, "vol": 0.92, "fade_in": 0.25, "fade_out": 0.85},
        ]
        build_lyria_multimood_bgm(cues, dur, bgm_master)
        bgm_input = bgm_master
        bgm_vol = "0.25"
        print("  [bgm] Assembled 3-Track Multi-Mood Google Lyria BGM (midnight -> comeback -> dawn -> stinger)", flush=True)
    else:
        subprocess.run([sys.executable, BGM_SCRIPT, str(dur), SYNC_JSON, BGM_12K], check=True)
        bgm_input = BGM_12K
        bgm_vol = "0.31"

    slomo_peaks = [w[1] for w in slomo_windows]
    foley_events = [
        # Cold-open snappy shutter transition whooshes
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": 0.88, "vol": 0.52},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": 1.76, "vol": 0.52},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": 2.62, "vol": 0.56},
        # Briggs K.O. shatter & window grin horror breath + heavy impact
        {"file": "stu9-large-break-363165.mp3", "t": t_briggs_ko, "dur": 1.2, "vol": 0.58},
        {"file": "dragon-studio-hard-heavy-impact-515256.mp3", "t": t_rumor_grin, "dur": 1.8, "vol": 0.68},
        {"file": "alesiadavina-horror-sound-monster-breath-189934.mp3", "t": t_rumor_grin + 0.35, "offset": 0.5, "dur": 2.4, "vol": 0.38, "fade_in": 0.15, "fade_out": 0.45},
        # Madam Pearl & Baker Tom bright rescue chimes
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": t_pearl_ko, "dur": 1.4, "vol": 0.55},
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": t_tom_ko, "dur": 1.4, "vol": 0.55},
        # Gary window sash pry + monster growl on the glass!
        {"file": "dragon-studio-opening-door-450444.mp3", "t": t_monster_reveal - 0.15, "dur": 1.4, "vol": 0.62},
        {"file": "dragon-studio-monster-growl-376892.mp3", "t": t_monster_reveal + 0.15, "offset": 0.2, "dur": 2.0, "vol": 0.48, "fade_in": 0.08, "fade_out": 0.45},
        # Massive plot-twist slam right AFTER 0.000000 RMS dead silence!
        {"file": "dragon-studio-heavy-impact-loud-515259.mp3", "t": t_drop1 + 0.01, "dur": 1.9, "vol": 0.85, "fade_in": 0.01, "fade_out": 0.40},
        # Chilling 11:59 cracked-phone grin dark portal undertone + soft monster breath
        {"file": "alesiadavina-dark-portal-opening-sound-effect-demonic-drone-543157.mp3", "t": t_phone_stinger, "offset": 1.0, "dur": max(1.0, dur - t_phone_stinger - 0.3), "vol": 0.32, "fade_in": 0.35, "fade_out": 0.90},
        {"file": "alesiadavina-horror-sound-monster-breath-189934.mp3", "t": min(dur - 2.0, t_phone_stinger + 2.2), "offset": 1.2, "dur": 2.0, "vol": 0.30, "fade_in": 0.20, "fade_out": 0.55},
    ]
    # Add real light-banish sparkle & portal-banish impacts on Gary's 3 slow-mo comeback blasts!
    for j, sp in enumerate(slomo_peaks[:3]):
        foley_events.append({"file": "humordome-fairy-sparkle-451415.mp3", "t": sp, "dur": 1.5, "vol": 0.65})
        if j == 2:
            foley_events.append({"file": "chisper-magic-portal-close-645306.mp3", "t": sp + 0.06, "dur": 2.2, "vol": 0.72})
            foley_events.append({"file": "stu9-large-break-363165.mp3", "t": sp, "dur": 1.4, "vol": 0.65})
        else:
            foley_events.append({"file": "dragon-studio-hard-heavy-impact-515256.mp3", "t": sp, "dur": 1.2, "vol": 0.58})

    build_real_foley_layer(foley_events, dur, sfx_master, base_sfx_wav=SFX_12K, base_vol=0.65)
    print(f"  [sfx] Layered {len(foley_events)} real recorded studio foley cues over Spin Blox game SFX", flush=True)

    print("[4/4] Mixing 3-bus master -> -14 LUFS & exact 0.000000 RMS silence drop...", flush=True)
    fc = (
        "[0:a]aresample=48000,volume=1.18,asplit=2[vo][vo_sc];"
        f"[1:a]aresample=48000,volume={bgm_vol}[bgm_raw];"
        "[bgm_raw][vo_sc]sidechaincompress=threshold=0.025:ratio=3.2:attack=15:release=180:makeup=1[bgm_duck];"
        "[2:a]aresample=48000,volume=0.68[sfx];"
        "[vo][bgm_duck][sfx]amix=inputs=3:duration=first:dropout_transition=0:normalize=0,"
        "loudnorm=I=-14:TP=-1.5:LRA=9"
    )
    subprocess.run([
        "ffmpeg", "-y", "-v", "error",
        "-i", VO_SIG, "-i", bgm_input, "-i", sfx_master,
        "-filter_complex", fc,
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_RAW,
    ], check=True)

    os.replace(MIX_RAW, MIX_OUT)
    out_dur, drop_rms = zero_silence_window(MIX_OUT, t_drop0, t_drop1)
    print(f"[DONE] Spin Blox Midnight Horror 60FPS Audio Ready -> {MIX_OUT} ({out_dur:.2f}s) | drop_reveal RMS = {drop_rms:.6f}")


if __name__ == "__main__":
    main()
