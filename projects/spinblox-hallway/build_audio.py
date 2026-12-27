#!/usr/bin/env python3
"""
Master 3-Bus Zero-Copyright 140s Horror Audio & 60 FPS Pure-Mechanics Builder (Episode 5)
Uses:
  - Locked Channel Narrator (en-US-AndrewMultilingualNeural + locked 1.09x sparkle pitch)
  - 3-Track Multi-Mood Google Lyria Studio BGM seamlessly crossfaded across 140 seconds
  - 28+ Real Recorded Royalty-Free Horror Foley Cues (scream, heavy impacts, door slam,
    monster breath/growl/roar, whooshes, sparkle blasts, magic banish, dark portal drone)
  - Exact 0.60s 0.000000 RMS Digital Dead Silence right before the twist detonation!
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
SFX_SCRIPT = os.path.join(PROJ_DIR, "synthesize_hallway_sfx.py")

TTS_SCRIPT = os.path.join(STUDIO_DIR, ".agents", "skills", "edge-tts-voiceover", "scripts", "tts_timed.py")
if not os.path.exists(TTS_SCRIPT):
    TTS_SCRIPT = os.path.expanduser("~/.agents/skills/edge-tts-voiceover/scripts/tts_timed.py")

SCRIPT_JSON  = os.path.join(PROJ_DIR, "script-timed.json")
MATCHES_JSON = os.path.join(SIM_DIR, "matches-timeline.json")
SYNC_JSON    = os.path.join(SIM_DIR, "timeline-sync.json")

VO_RAW     = os.path.join(AUDIO_DIR, "vo-raw.wav")
VO_SIG     = os.path.join(AUDIO_DIR, "vo-signature.wav")
WORDS_JSON = os.path.join(AUDIO_DIR, "vo-words.json")
SRT_OUT    = os.path.join(STUDIO_DIR, "export", "subtitles", "spinblox-hallway.srt")
SFX_12K    = os.path.join(AUDIO_DIR, "sfx-12k.wav")
BGM_MASTER = os.path.join(AUDIO_DIR, "bgm-lyria-master.wav")
SFX_MASTER = os.path.join(AUDIO_DIR, "sfx-foley-master.wav")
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


def main():
    if not os.path.exists(MATCHES_JSON):
        print("[1/4] Simulating ALL 4 pure-mechanics 60 FPS Spin Blox Hallway matches...", flush=True)
        subprocess.run(["node", SIM_SCRIPT], check=True)
    else:
        print(f"[1/4] Reusing verified 60 FPS matches -> {MATCHES_JSON}", flush=True)

    print("[2/4] Synthesizing Episode 5 140s horror voiceover (AndrewMultilingualNeural + locked 1.09x sparkle)...", flush=True)
    cache_dir = os.path.join(AUDIO_DIR, "tts-cache")
    os.makedirs(cache_dir, exist_ok=True)
    subprocess.run([
        sys.executable, TTS_SCRIPT, SCRIPT_JSON,
        "--out-wav", VO_RAW, "--out-json", WORDS_JSON, "--out-srt", SRT_OUT,
        "--cache-dir", cache_dir, "--concurrency", "1",
    ], check=True)

    wd = json.load(open(WORDS_JSON, encoding="utf-8"))
    raw_dur = float(wd["duration"])
    # Pace cleanly to exact ~140.0s target while locking channel pitch at 1.09x!
    speed_mult = max(0.92, min(1.24, raw_dur / 140.0))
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
    print(f"  [pace] Scaled {raw_dur:.2f}s -> {dur:.2f}s (target 140.0s @ 60 FPS, speed={speed_mult:.3f}x, locked 1.09x pitch)", flush=True)
    words = wd.get("words", [])

    def find_word_t(sub, seg_id, fallback, exact=False):
        for w in words:
            if w.get("seg") != seg_id:
                continue
            wt = w.get("text", "").lower().strip(".,!?—-\"'")
            if (wt == sub) if exact else (sub in wt):
                return float(w["start"])
        return fallback

    t_blackout     = sm["s01_tower_blackout"]["start"]
    t_pearl        = sm["s02_pearl_and_tom"]["start"]
    t_tom          = find_word_t("baker", "s02_pearl_and_tom", t_pearl + 10.5) - 0.35
    t_briggs       = sm["s03_briggs_jumpscare1"]["start"]
    t_briggs_drop  = find_word_t("slipped", "s03_briggs_jumpscare1", t_briggs + 5.5)
    t_jumpscare1   = find_word_t("turned", "s03_briggs_jumpscare1", t_briggs + 11.5) + 0.25
    t_gary_walk    = sm["s04_gary_walk_to_run"]["start"]
    t_first_steps  = find_word_t("heavy", "s04_gary_walk_to_run", t_gary_walk + 9.2)
    t_run_word     = find_word_t("run", "s04_gary_walk_to_run", sm["s05_sprint_and_jumpscare2"]["start"] - 0.5, exact=True)
    t_sprint_start = sm["s05_sprint_and_jumpscare2"]["start"]
    t_jumpscare2   = find_word_t("slammed", "s05_sprint_and_jumpscare2", t_sprint_start + 8.5) - 0.08
    t_exit_start   = sm["s06_exit_trap"]["start"]
    t_ko_lookback  = find_word_t("whipped", "s06_exit_trap", t_exit_start + 9.2)
    t_drop0        = sm["drop_reveal"]["start"]
    t_drop1        = sm["drop_reveal"]["end"]
    t_twist        = sm["s07_twist_jumpscare3"]["start"]
    t_jumpscare3   = find_word_t("unhinged", "s07_twist_jumpscare3", t_twist + 6.2) - 0.05
    t_pivot_escape = find_word_t("spun", "s07_twist_jumpscare3", t_twist + 8.5)
    t_elev_start   = sm["s08_elevator_mirror_loop"]["start"]
    t_final_buzz   = find_word_t("buzzed", "s08_elevator_mirror_loop", t_elev_start + 7.2)
    t_ceiling_rev  = find_word_t("mirror", "s08_elevator_mirror_loop", t_elev_start + 11.5)

    sync = {
        "duration": round(dur, 4),
        "t_blackout": round(t_blackout, 4),
        "t_pearl": round(t_pearl, 4),
        "t_tom": round(t_tom, 4),
        "t_briggs": round(t_briggs, 4),
        "t_briggs_drop": round(t_briggs_drop, 4),
        "t_jumpscare1": round(t_jumpscare1, 4),
        "t_gary_walk": round(t_gary_walk, 4),
        "t_first_steps": round(t_first_steps, 4),
        "t_run_word": round(t_run_word, 4),
        "t_sprint_start": round(t_sprint_start, 4),
        "t_jumpscare2": round(t_jumpscare2, 4),
        "t_exit_start": round(t_exit_start, 4),
        "t_ko_lookback": round(t_ko_lookback, 4),
        "t_drop_start": round(t_drop0, 4),
        "t_drop_end": round(t_drop1, 4),
        "t_twist": round(t_twist, 4),
        "t_jumpscare3": round(t_jumpscare3, 4),
        "t_pivot_escape": round(t_pivot_escape, 4),
        "t_elevator_start": round(t_elev_start, 4),
        "t_final_buzz": round(t_final_buzz, 4),
        "t_ceiling_reveal": round(t_ceiling_rev, 4),
    }
    json.dump(sync, open(SYNC_JSON, "w", encoding="utf-8"), indent=2)

    print("[3/4] Assembling 140s Multi-Mood Google Lyria BGM + Real Recorded Horror Foley Pack...", flush=True)
    sys.path.insert(0, os.path.join(STUDIO_DIR, "scripts"))
    from studio_audio_pack import build_lyria_multimood_bgm, build_real_foley_layer  # noqa: E402

    subprocess.run([sys.executable, SFX_SCRIPT, str(dur), MATCHES_JSON, SYNC_JSON, SFX_12K], check=True)

    # Seamless 140-second 3-track Google Lyria multi-mood score!
    mid_split = min(66.0, t_drop0 * 0.56)
    cues = [
        # Acts 0-4 Part A: Full dreamy liminal midnight Lyria pass!
        {"file": "midnight_window_seat.mp3", "start": 0.0, "end": mid_split + 2.2, "offset": 0.0, "vol": 1.00, "fade_in": 0.08, "fade_out": 2.1},
        # Acts 4-6 Part B: Seamless 2s crossfade into second tense pass right up to 0.000000 RMS dead silence!
        {"file": "midnight_window_seat.mp3", "start": mid_split, "end": t_drop0 - 0.01, "offset": 8.0, "vol": 1.05, "fade_in": 2.1, "fade_out": 0.06},
        # Act 7 Escape: High-adrenaline Lyria comeback bed right after dead silence!
        {"file": "last_life_victory.mp3", "start": t_drop1 + 0.01, "end": t_elev_start + 0.55, "offset": 10.0, "vol": 1.12, "fade_in": 0.05, "fade_out": 0.55},
        # Act 8 Part A: Warm golden safe-elevator relief via Lyria emotional track!
        {"file": "cold_tea_and_open_windows.mp3", "start": t_elev_start - 0.15, "end": t_final_buzz + 0.35, "offset": 4.0, "vol": 0.96, "fade_in": 0.45, "fade_out": 0.40},
        # Act 8 Part B: Eerie midnight outro tail on ceiling-mirror stinger!
        {"file": "midnight_window_seat.mp3", "start": t_final_buzz + 0.10, "end": dur, "offset": 58.0, "vol": 0.92, "fade_in": 0.25, "fade_out": 0.95},
    ]
    build_lyria_multimood_bgm(cues, dur, BGM_MASTER)

    foley_events = [
        # Cold-open snappy transition whooshes
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": 1.05, "vol": 0.54},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": 2.15, "vol": 0.54},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": 3.25, "vol": 0.58},
        # Pearl & Tom safe sparkly rescues
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": t_tom - 1.4, "dur": 1.4, "vol": 0.55},
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": t_briggs - 1.1, "dur": 1.4, "vol": 0.55},
        # Briggs breath + JUMPSCARE #1 (real scream + loud heavy sub impact + monster growl!)
        {"file": "alesiadavina-horror-sound-monster-breath-189934.mp3", "t": max(0.0, t_jumpscare1 - 2.0), "offset": 0.5, "dur": 2.1, "vol": 0.48, "fade_in": 0.15, "fade_out": 0.20},
        {"file": "dragon-studio-heavy-impact-loud-515259.mp3", "t": t_jumpscare1, "dur": 2.0, "vol": 0.88, "fade_in": 0.01, "fade_out": 0.40},
        {"file": "dragon-studio-scary-scream-401725.mp3", "t": t_jumpscare1 + 0.02, "dur": 1.65, "vol": 0.62, "fade_in": 0.01, "fade_out": 0.45},
        # Gary corridor tension breath & overhead shattered glass impacts
        {"file": "alesiadavina-horror-sound-monster-breath-189934.mp3", "t": t_first_steps + 0.5, "offset": 1.5, "dur": 2.8, "vol": 0.34, "fade_in": 0.25, "fade_out": 0.55},
        {"file": "stu9-large-break-363165.mp3", "t": t_sprint_start + 3.2, "dur": 1.2, "vol": 0.56},
        {"file": "stu9-large-break-363165.mp3", "t": t_sprint_start + 5.6, "dur": 1.2, "vol": 0.58},
        # JUMPSCARE #2: Apartment Door 407 slams open + monster roar + heavy impact + swerve whoosh!
        {"file": "dragon-studio-opening-door-450444.mp3", "t": t_jumpscare2 - 0.10, "dur": 1.3, "vol": 0.72},
        {"file": "dragon-studio-hard-heavy-impact-515256.mp3", "t": t_jumpscare2, "dur": 1.6, "vol": 0.82},
        {"file": "freesound_community-monster-roar-6985.mp3", "t": t_jumpscare2 + 0.04, "dur": 1.4, "vol": 0.60, "fade_in": 0.01, "fade_out": 0.35},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": t_jumpscare2 + 0.85, "vol": 0.60},
        # Act 6 4-Row Knockout light burst
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": t_ko_lookback - 0.65, "dur": 1.4, "vol": 0.65},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": t_ko_lookback, "vol": 0.58},
        # Post-Dead-Silence Twist Detonation Slam!
        {"file": "dragon-studio-heavy-impact-loud-515259.mp3", "t": t_drop1 + 0.01, "dur": 2.0, "vol": 0.86, "fade_in": 0.01, "fade_out": 0.45},
        # JUMPSCARE #3: Doorway figure stretches & unhinges jaw at 0 FT!
        {"file": "dragon-studio-monster-growl-376892.mp3", "t": t_jumpscare3 - 0.45, "offset": 0.1, "dur": 1.8, "vol": 0.56, "fade_in": 0.05, "fade_out": 0.35},
        {"file": "dragon-studio-heavy-impact-loud-515259.mp3", "t": t_jumpscare3, "dur": 1.8, "vol": 0.88},
        {"file": "dragon-studio-scary-scream-401725.mp3", "t": t_jumpscare3 + 0.02, "dur": 1.45, "vol": 0.58, "fade_in": 0.01, "fade_out": 0.40},
        # Max-light blast banish + steel elevator door slam!
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": t_pivot_escape + 0.45, "dur": 1.5, "vol": 0.68},
        {"file": "chisper-magic-portal-close-645306.mp3", "t": t_pivot_escape + 0.52, "dur": 2.0, "vol": 0.70},
        {"file": "dragon-studio-hard-heavy-impact-515256.mp3", "t": t_elev_start + 0.15, "dur": 1.4, "vol": 0.72},
        # Chilling Ceiling-Mirror Reveal: dark portal drone + final scream sting!
        {"file": "alesiadavina-dark-portal-opening-sound-effect-demonic-drone-543157.mp3", "t": t_final_buzz, "offset": 1.0, "dur": max(1.0, dur - t_final_buzz - 0.2), "vol": 0.36, "fade_in": 0.40, "fade_out": 0.90},
        {"file": "dragon-studio-heavy-impact-loud-515259.mp3", "t": t_ceiling_rev + 0.35, "dur": 1.8, "vol": 0.84},
        {"file": "dragon-studio-scary-scream-401725.mp3", "t": t_ceiling_rev + 0.38, "dur": 1.55, "vol": 0.55, "fade_in": 0.01, "fade_out": 0.50},
    ]
    build_real_foley_layer(foley_events, dur, SFX_MASTER, base_sfx_wav=SFX_12K, base_vol=0.66)
    print(f"  [sfx] Layered {len(foley_events)} real recorded horror foley cues over footsteps & Spin Blox SFX", flush=True)

    print("[4/4] Mixing 3-bus master -> -14 LUFS & exact 0.000000 RMS silence drop...", flush=True)
    fc = (
        "[0:a]aresample=48000,volume=1.18,asplit=2[vo][vo_sc];"
        "[1:a]aresample=48000,volume=0.25[bgm_raw];"
        "[bgm_raw][vo_sc]sidechaincompress=threshold=0.025:ratio=3.2:attack=15:release=180:makeup=1[bgm_duck];"
        "[2:a]aresample=48000,volume=0.68[sfx];"
        "[vo][bgm_duck][sfx]amix=inputs=3:duration=first:dropout_transition=0:normalize=0,"
        "loudnorm=I=-14:TP=-1.5:LRA=9"
    )
    subprocess.run([
        "ffmpeg", "-y", "-v", "error",
        "-i", VO_SIG, "-i", BGM_MASTER, "-i", SFX_MASTER,
        "-filter_complex", fc,
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_RAW,
    ], check=True)

    os.replace(MIX_RAW, MIX_OUT)
    out_dur, drop_rms = zero_silence_window(MIX_OUT, t_drop0, t_drop1)
    print(f"[DONE] Spin Blox Hallway 140s 60FPS Audio Ready -> {MIX_OUT} ({out_dur:.2f}s) | drop_reveal RMS = {drop_rms:.6f}")


if __name__ == "__main__":
    main()
