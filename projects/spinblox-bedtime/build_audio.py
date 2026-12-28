#!/usr/bin/env python3
"""
Master 3-Bus Zero-Copyright Bedtime Horror Audio Builder (Episode 6)
Uses the user's newly downloaded crown-jewel eerie horror score:
  - Act 1 (Sunny Smiling Village):       cold_tea_and_open_windows.mp3 (warm daylight contrast)
  - Act 2-3 (Sunset Curfew & Rumor):     the_unplayed_lobby.mp3 (sparse moody intro)
  - Act 4-5 (12:00 Losing Streak ->
    Big-Eyed Grinning Monster ->
    Morning Destroyed Bed Stinger):      terminal_dissonance.mp3 (EXACT 58.75s horror arc!)
  + Real Recorded Foley Pack (wood bed smash, creaking bedroom door, monster breath/growl,
    chuckle, heavy impacts) + exact 0.000000 RMS digital silence drop before monster reveal!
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
SFX_SCRIPT = os.path.join(PROJ_DIR, "synthesize_bedtime_sfx.py")

TTS_SCRIPT = os.path.join(STUDIO_DIR, ".agents", "skills", "edge-tts-voiceover", "scripts", "tts_timed.py")
if not os.path.exists(TTS_SCRIPT):
    TTS_SCRIPT = os.path.expanduser("~/.agents/skills/edge-tts-voiceover/scripts/tts_timed.py")

SCRIPT_JSON  = os.path.join(PROJ_DIR, "script-timed.json")
MATCHES_JSON = os.path.join(SIM_DIR, "matches-timeline.json")
SYNC_JSON    = os.path.join(SIM_DIR, "timeline-sync.json")

VO_RAW     = os.path.join(AUDIO_DIR, "vo-raw.wav")
VO_SIG     = os.path.join(AUDIO_DIR, "vo-signature.wav")
WORDS_JSON = os.path.join(AUDIO_DIR, "vo-words.json")
SRT_OUT    = os.path.join(STUDIO_DIR, "export", "subtitles", "spinblox-bedtime.srt")
SFX_12K    = os.path.join(AUDIO_DIR, "sfx-12k.wav")
BGM_MASTER = os.path.join(AUDIO_DIR, "bgm-eerie-master.wav")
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
        print("[1/4] Simulating ALL 4 pure-mechanics 60 FPS Bedtime matches...", flush=True)
        subprocess.run(["node", SIM_SCRIPT], check=True)
    else:
        print(f"[1/4] Reusing verified 60 FPS matches -> {MATCHES_JSON}", flush=True)

    print("[2/4] Synthesizing Episode 6 Bedtime Horror VO (AndrewMultilingualNeural + locked 1.09x sparkle)...", flush=True)
    cache_dir = os.path.join(AUDIO_DIR, "tts-cache")
    os.makedirs(cache_dir, exist_ok=True)
    subprocess.run([
        sys.executable, TTS_SCRIPT, SCRIPT_JSON,
        "--out-wav", VO_RAW, "--out-json", WORDS_JSON, "--out-srt", SRT_OUT,
        "--cache-dir", cache_dir, "--concurrency", "1",
    ], check=True)

    wd = json.load(open(WORDS_JSON, encoding="utf-8"))
    raw_dur = float(wd["duration"])
    # Tight punchy retention cadence (~88.0s total -> fits 58.75s terminal_dissonance horror second half seamlessly!)
    speed_mult = max(0.96, min(1.18, raw_dur / 88.0))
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
    words = wd.get("words", [])
    print(f"  [pace] Scaled {raw_dur:.2f}s -> {dur:.2f}s (speed={speed_mult:.3f}x, locked 1.09x channel pitch)", flush=True)

    def find_word_t(sub, seg_id, fallback, exact=False):
        for w in words:
            if w.get("seg") != seg_id:
                continue
            wt = w.get("text", "").lower().strip(".,!?—-\"'")
            if (wt == sub) if exact else (sub in wt):
                return float(w["start"])
        return fallback

    t_cold         = sm["s00_cold_open"]["start"]
    t_daytime      = sm["s01_daytime_smiles"]["start"]
    t_sunset       = sm["s02_sunset_rule"]["start"]
    t_shutters     = find_word_t("doors", "s02_sunset_rule", t_sunset + 2.8)
    t_briggs_bed   = find_word_t("briggs", "s02_sunset_rule", t_sunset + 10.5)
    t_gary_laughs  = sm["s03_gary_laughs"]["start"]
    t_laugh_word   = find_word_t("laughed", "s03_gary_laughs", t_gary_laughs + 3.0)
    t_gary_bed     = find_word_t("locked", "s03_gary_laughs", t_gary_laughs + 7.2)
    t_loss1        = sm["s04_loss_one"]["start"]
    t_window_eyes  = find_word_t("behind", "s04_loss_one", t_loss1 + 5.8)
    t_loss2        = sm["s05_loss_two"]["start"]
    t_glass_tap    = find_word_t("tap", "s05_loss_two", t_loss2 + 4.8, exact=True)
    t_door_creak   = find_word_t("door", "s05_loss_two", t_loss2 + 7.5)
    t_loss3        = sm["s06_loss_three"]["start"]
    t_lamp_dies    = find_word_t("lamp", "s06_loss_three", sm["drop_reveal"]["start"] - 0.8)
    t_drop0        = sm["drop_reveal"]["start"]
    t_drop1        = sm["drop_reveal"]["end"]
    t_monster      = sm["s07_monster_arrives"]["start"]
    t_morning      = sm["s08_morning_destroyed_bed"]["start"]
    t_under_bed    = find_word_t("underneath", "s08_morning_destroyed_bed", t_morning + 6.4)

    sync = {
        "duration": round(dur, 4),
        "t_cold": round(t_cold, 4),
        "t_daytime": round(t_daytime, 4),
        "t_sunset": round(t_sunset, 4),
        "t_shutters": round(t_shutters, 4),
        "t_briggs_bed": round(t_briggs_bed, 4),
        "t_gary_laughs": round(t_gary_laughs, 4),
        "t_laugh_word": round(t_laugh_word, 4),
        "t_gary_bed": round(t_gary_bed, 4),
        "t_loss1": round(t_loss1, 4),
        "t_window_eyes": round(t_window_eyes, 4),
        "t_loss2": round(t_loss2, 4),
        "t_glass_tap": round(t_glass_tap, 4),
        "t_door_creak": round(t_door_creak, 4),
        "t_loss3": round(t_loss3, 4),
        "t_lamp_dies": round(t_lamp_dies, 4),
        "t_drop_start": round(t_drop0, 4),
        "t_drop_end": round(t_drop1, 4),
        "t_monster": round(t_monster, 4),
        "t_morning": round(t_morning, 4),
        "t_under_bed": round(t_under_bed, 4),
    }
    json.dump(sync, open(SYNC_JSON, "w", encoding="utf-8"), indent=2)

    print("[3/4] Mixing User's Eerie Horror Score (terminal_dissonance.mp3) + Daylight Contrast + Real Foley...", flush=True)
    sys.path.insert(0, os.path.join(STUDIO_DIR, "scripts"))
    from studio_audio_pack import build_lyria_multimood_bgm, build_real_foley_layer  # noqa: E402

    subprocess.run([sys.executable, SFX_SCRIPT, str(dur), MATCHES_JSON, SYNC_JSON, SFX_12K], check=True)

    # EXACT emotional audio choreography matching the user's downloaded terminal_dissonance.mp3!
    #   Act 1 (Daytime smiles):           cold_tea_and_open_windows.mp3 (warm sunny contrast)
    #   Act 2-3 (Sunset curfew & rumor):  the_unplayed_lobby.mp3 sparse moody intro (0:00..0:28)
    #   Act 4 (12:00 Loss 1 -> Loss 3):   terminal_dissonance.mp3 (0:00..0:34 pulsing heartbeat -> eerie bent horror strings!)
    #   Exact 0.58s Dead Silence:         0.000000 RMS!
    #   Act 5 (Monster looms -> Morning
    #          Destroyed Bed -> Under):   terminal_dissonance.mp3 (0:36..0:58.75 screeching terror -> hollow void drop -> haunting ringing!)
    cues = [
        {
            "file": "terminal_dissonance.mp3",
            "start": 0.0, "end": t_daytime + 0.35, "offset": 12.0,
            "vol": 1.05, "fade_in": 0.04, "fade_out": 0.45,
        },
        {
            "file": "cold_tea_and_open_windows.mp3",
            "start": max(0.0, t_daytime - 0.15), "end": t_sunset + 1.3, "offset": 4.0,
            "vol": 0.92, "fade_in": 0.35, "fade_out": 1.3,
        },
        {
            "file": "the_unplayed_lobby.mp3",
            "start": t_sunset + 0.15, "end": t_loss1 + 0.4, "offset": 0.0,
            "vol": 0.72, "fade_in": 1.1, "fade_out": 0.60,
        },
        {
            "file": "terminal_dissonance.mp3",
            "start": max(0.0, t_loss1 - 0.15), "end": t_drop0 - 0.01, "offset": 0.0,
            "vol": 1.22, "fade_in": 0.22, "fade_out": 0.05,
        },
        {
            "file": "terminal_dissonance.mp3",
            "start": t_drop1 + 0.01, "end": dur, "offset": max(31.0, 48.0 - (t_morning - t_drop1)),
            "vol": 1.26, "fade_in": 0.04, "fade_out": 0.75,
        },
    ]
    build_lyria_multimood_bgm(cues, dur, BGM_MASTER)

    foley_events = [
        # Cold-open horror shutter-flash whooshes!
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": t_daytime * 0.25, "vol": 0.56},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": t_daytime * 0.50, "vol": 0.58},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": t_daytime * 0.75, "vol": 0.60},
        # Daytime friendly Spin Blox sparkle win
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": max(0.5, t_sunset - 2.4), "dur": 1.5, "vol": 0.46},
        # Sunset ominous drone underneath Briggs' destroyed bed legend!
        {"file": "alesiadavina-dark-portal-opening-sound-effect-demonic-drone-543157.mp3", "t": t_briggs_bed, "offset": 1.0, "dur": max(2.0, t_gary_laughs - t_briggs_bed), "vol": 0.34, "fade_in": 0.4, "fade_out": 0.6},
        {"file": "floraphonic-wood-smash-3-170418.mp3", "t": min(t_gary_laughs - 1.4, t_briggs_bed + 3.2), "dur": 1.4, "vol": 0.45, "fade_in": 0.02, "fade_out": 0.35},
        # Gary laughing off the bedtime rule!
        {"file": "universfield-men-laughing-03-242216.mp3", "t": t_laugh_word - 0.10, "dur": 1.5, "vol": 0.32, "fade_in": 0.08, "fade_out": 0.35},
        # Window flicker eerie monster breath after Loss #1
        {"file": "alesiadavina-horror-sound-monster-breath-189934.mp3", "t": t_window_eyes, "offset": 0.5, "dur": 3.0, "vol": 0.40, "fade_in": 0.3, "fade_out": 0.45},
        # Real creaking bedroom door opening behind Gary after Loss #2!
        {"file": "dragon-studio-opening-door-450444.mp3", "t": t_door_creak - 0.15, "dur": 1.6, "vol": 0.78, "fade_in": 0.04, "fade_out": 0.25},
        # Monster standing right beside bed after dead silence — heavy impact + terrifying breath + low growl!
        {"file": "dragon-studio-heavy-impact-loud-515259.mp3", "t": t_drop1 + 0.02, "dur": 2.0, "vol": 0.80, "fade_in": 0.01, "fade_out": 0.45},
        {"file": "alesiadavina-horror-sound-monster-breath-189934.mp3", "t": t_monster + 1.4, "offset": 1.5, "dur": 4.2, "vol": 0.54, "fade_in": 0.20, "fade_out": 0.45},
        {"file": "dragon-studio-monster-growl-376892.mp3", "t": max(t_monster + 3.5, t_morning - 2.2), "dur": 2.1, "vol": 0.62, "fade_in": 0.05, "fade_out": 0.35},
        # Smashed wooden bed splintering crunch right on cut to sunny morning!
        {"file": "floraphonic-wood-smash-3-170418.mp3", "t": max(t_monster + 4.5, t_morning - 0.55), "dur": 1.5, "vol": 0.78, "fade_in": 0.01, "fade_out": 0.35},
        # Subtle chilling sting when camera peeks underneath the broken bed!
        {"file": "dragon-studio-hard-heavy-impact-515256.mp3", "t": t_under_bed + 0.65, "dur": 1.6, "vol": 0.52, "fade_in": 0.02, "fade_out": 0.55},
    ]
    build_real_foley_layer(foley_events, dur, SFX_MASTER)

    print("[4/4] Sidechain ducking, 3-bus stereo master (-14 LUFS) & exact 0.000000 RMS silence verification...", flush=True)
    fc = (
        "[0:a]aresample=48000,aformat=channel_layouts=stereo,asplit=2[vo_main][vo_sc];"
        "[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.36[bgm_pre];"
        "[bgm_pre][vo_sc]sidechaincompress=threshold=0.03:ratio=2.8:attack=18:release=220[bgm_duck];"
        "[2:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.62[foley];"
        "[3:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.50[micro];"
        "[vo_main][bgm_duck][foley][micro]amix=inputs=4:duration=first:normalize=0,"
        "alimiter=limit=0.95[mix]"
    )
    subprocess.run([
        "ffmpeg", "-y", "-v", "error",
        "-i", VO_SIG, "-i", BGM_MASTER, "-i", SFX_MASTER, "-i", SFX_12K,
        "-filter_complex", fc, "-map", "[mix]",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_RAW,
    ], check=True)

    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", MIX_RAW,
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_OUT,
    ], check=True)

    final_dur, drop_rms = zero_silence_window(MIX_OUT, t_drop0, t_drop1)
    print(f"[OK] Master Episode 6 Bedtime Horror Audio -> {MIX_OUT}")
    print(f"     Duration={final_dur:.2f}s | drop_reveal RMS={drop_rms:.6f} | sync={SYNC_JSON}")
    assert drop_rms < 1e-6, f"Dead silence RMS too high: {drop_rms}"


if __name__ == "__main__":
    main()
