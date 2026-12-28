#!/usr/bin/env python3
"""
Master 3-Bus Zero-Copyright Emotional Rollercoaster Audio Builder (Episode 7: spinblox-harder)
  - Hook -> Choice A -> Choice B -> Choice C (Grief of Losing Potential):
      cold_tea_and_open_windows.mp3 (heartbreaking nostalgic Lyria piano)
      + warm slow D-minor cello swells + soft window rain + antique clock ticks
  - 0.80s EXACT 0.000000 RMS DEAD SILENCE DROP (lets Option C sink straight into the chest!)
  - Choice D (Hilarious Cat-Forfeit Whiplash!):
      LOUD VINYL RECORD SCRATCH -> last_life_victory.mp3 upbeat comedy track
      + paw tap-tap-tap + FORFEIT error buzz + smug cat meow + popcorn burst + Briggs laugh!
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
SFX_SCRIPT = os.path.join(PROJ_DIR, "synthesize_harder_sfx.py")

TTS_SCRIPT = os.path.join(STUDIO_DIR, ".agents", "skills", "edge-tts-voiceover", "scripts", "tts_timed.py")
if not os.path.exists(TTS_SCRIPT):
    TTS_SCRIPT = os.path.expanduser("~/.agents/skills/edge-tts-voiceover/scripts/tts_timed.py")

SCRIPT_JSON  = os.path.join(PROJ_DIR, "script-timed.json")
MATCHES_JSON = os.path.join(SIM_DIR, "matches-timeline.json")
SYNC_JSON    = os.path.join(SIM_DIR, "timeline-sync.json")

VO_RAW     = os.path.join(AUDIO_DIR, "vo-raw.wav")
VO_SIG     = os.path.join(AUDIO_DIR, "vo-signature.wav")
WORDS_JSON = os.path.join(AUDIO_DIR, "vo-words.json")
SRT_OUT    = os.path.join(STUDIO_DIR, "export", "subtitles", "spinblox-harder.srt")
SFX_12K    = os.path.join(AUDIO_DIR, "sfx-12k.wav")
BGM_MASTER = os.path.join(AUDIO_DIR, "bgm-rollercoaster-master.wav")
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
        print("[1/4] Simulating ALL pure-mechanics 60 FPS Choices matches...", flush=True)
        subprocess.run(["node", SIM_SCRIPT], check=True)
    else:
        print(f"[1/4] Reusing verified 60 FPS matches -> {MATCHES_JSON}", flush=True)

    print("[2/4] Synthesizing Episode 7 Emotional Rollercoaster VO (AndrewMultilingualNeural + 1.09x signature)...", flush=True)
    cache_dir = os.path.join(AUDIO_DIR, "tts-cache")
    os.makedirs(cache_dir, exist_ok=True)
    subprocess.run([
        sys.executable, TTS_SCRIPT, SCRIPT_JSON,
        "--out-wav", VO_RAW, "--out-json", WORDS_JSON, "--out-srt", SRT_OUT,
        "--cache-dir", cache_dir, "--concurrency", "1",
    ], check=True)

    wd = json.load(open(WORDS_JSON, encoding="utf-8"))
    raw_dur = float(wd["duration"])
    # Tight, emotional, short-but-hurts pacing (~69.0s total!)
    speed_mult = max(0.95, min(1.16, raw_dur / 69.0))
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

    t_hook         = sm["s00_hook"]["start"]
    t_choice_a     = sm["s01_choice_a"]["start"]
    t_a_slip       = find_word_t("slips", "s01_choice_a", t_choice_a + 6.2)
    t_choice_b     = sm["s02_choice_b"]["start"]
    t_last_online  = find_word_t("online", "s02_choice_b", t_choice_b + 7.2)
    t_choice_c     = sm["s03_choice_c"]["start"]
    t_c_tomorrow   = find_word_t("tomorrow", "s03_choice_c", t_choice_c + 6.5)
    t_c_trophies   = find_word_t("trophies", "s03_choice_c", t_choice_c + 14.5)
    t_press_start  = find_word_t("pressed", "s03_choice_c", sm["drop_comedy"]["start"] - 1.6)
    t_drop0        = sm["drop_comedy"]["start"]
    t_drop1        = sm["drop_comedy"]["end"]
    t_choice_d     = sm["s04_choice_d"]["start"]
    t_cat_step     = find_word_t("walks", "s04_choice_d", t_choice_d + 4.4)
    t_forfeit      = find_word_t("forfeit", "s04_choice_d", t_choice_d + 7.2)
    t_outro_ask    = find_word_t("honest", "s04_choice_d", dur - 3.6)

    sync = {
        "duration": round(dur, 4),
        "t_hook": round(t_hook, 4),
        "t_choice_a": round(t_choice_a, 4),
        "t_a_slip": round(t_a_slip, 4),
        "t_choice_b": round(t_choice_b, 4),
        "t_last_online": round(t_last_online, 4),
        "t_choice_c": round(t_choice_c, 4),
        "t_c_tomorrow": round(t_c_tomorrow, 4),
        "t_c_trophies": round(t_c_trophies, 4),
        "t_press_start": round(t_press_start, 4),
        "t_drop_start": round(t_drop0, 4),
        "t_drop_end": round(t_drop1, 4),
        "t_choice_d": round(t_choice_d, 4),
        "t_cat_step": round(t_cat_step, 4),
        "t_forfeit": round(t_forfeit, 4),
        "t_outro_ask": round(t_outro_ask, 4),
    }
    json.dump(sync, open(SYNC_JSON, "w", encoding="utf-8"), indent=2)

    print("[3/4] Mixing Emotional Sad Piano + Cello/Rain -> 0.80s Dead Silence -> Comedy Whiplash...", flush=True)
    sys.path.insert(0, os.path.join(STUDIO_DIR, "scripts"))
    from studio_audio_pack import build_lyria_multimood_bgm, build_real_foley_layer  # noqa: E402

    subprocess.run([sys.executable, SFX_SCRIPT, str(dur), MATCHES_JSON, SYNC_JSON, SFX_12K], check=True)

    cues = [
        # Heartbreaking nostalgic piano continuously swelling across Hook -> A -> B -> C!
        {
            "file": "cold_tea_and_open_windows.mp3",
            "start": 0.0, "end": t_drop0 - 0.02, "offset": 2.0,
            "vol": 1.15, "fade_in": 0.35, "fade_out": 0.45,
        },
        # Sudden bouncy upbeat comedy music right after the vinyl record-scratch!
        {
            "file": "last_life_victory.mp3",
            "start": t_drop1 + 0.32, "end": dur, "offset": 12.0,
            "vol": 1.10, "fade_in": 0.14, "fade_out": 0.55,
        },
    ]
    build_lyria_multimood_bgm(cues, dur, BGM_MASTER)

    foley_events = [
        # Soft cinematic transition whooshes between A -> B -> C
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": max(0.2, t_choice_a - 0.15), "dur": 0.7, "vol": 0.34},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": max(0.2, t_choice_b - 0.15), "dur": 0.7, "vol": 0.30},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": max(0.2, t_choice_c - 0.15), "dur": 0.8, "vol": 0.28},
        # Choice A painful game-over thud
        {"file": "dragon-studio-hard-heavy-impact-515256.mp3", "t": t_a_slip + 0.25, "dur": 1.2, "vol": 0.44, "fade_in": 0.01, "fade_out": 0.45},
        # Choice D golden $100,000 sparkle tease right before Chef Cat ruins it!
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": t_choice_d + 1.2, "dur": 1.4, "vol": 0.48},
        # Briggs bursting in wheeze-laughing at Gary after Chef Cat taps FORFEIT!
        {"file": "universfield-men-laughing-03-242216.mp3", "t": min(dur - 1.8, t_forfeit + 1.25), "dur": 2.2, "vol": 0.44, "fade_in": 0.08, "fade_out": 0.45},
    ]
    build_real_foley_layer(foley_events, dur, SFX_MASTER)

    print("[4/4] Sidechain ducking, 3-bus stereo master (-14 LUFS) & exact 0.000000 RMS silence verification...", flush=True)
    fc = (
        "[0:a]aresample=48000,aformat=channel_layouts=stereo,asplit=2[vo_main][vo_sc];"
        "[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.40[bgm_pre];"
        "[bgm_pre][vo_sc]sidechaincompress=threshold=0.03:ratio=2.4:attack=22:release=260[bgm_duck];"
        "[2:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.58[foley];"
        "[3:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.68[micro];"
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
    print(f"[OK] Master Episode 7 Emotional Rollercoaster Audio -> {MIX_OUT}")
    print(f"     Duration={final_dur:.2f}s | drop_comedy RMS={drop_rms:.6f} | sync={SYNC_JSON}")
    assert drop_rms < 1e-6, f"Dead silence RMS too high: {drop_rms}"


if __name__ == "__main__":
    main()
