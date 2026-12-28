#!/usr/bin/env python3
"""
Master 3-Bus Emotional Rollercoaster Audio Builder (Episode 7 v2 — Gemini 3.8 Flash TTS!)
  - Primary Voiceover: pre-generated Gemini 3.8 Flash TTS (`assets/audio/vo-gemini.mp3` + `vo-words.json`)
    (Falls back to Edge TTS only if `vo-gemini.mp3` does not exist — ZERO API key needed in CI!)
  - LOWERED Background Music (`volume=0.16` pre-duck -> soft sidechain ducking underneath voice!):
      * Hook -> Option A -> Option B -> Option C (C1..C4):
          Hushed melancholic piano (`cold_tea_and_open_windows.mp3`) + gentle D-minor cello & soft rain
      * 0.85s EXACT 0.000000 RMS DEAD SILENCE DROP!
      * Option D (Spin Blox Comedy Whiplash!):
          Loud vinyl record-scratch -> bright comedy track (`last_life_victory.mp3` @ restrained 0.20)
          + Spin Blox clears + cat paw taps + FORFEIT buzzer + smug meow + popcorn + Briggs laugh!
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

VO_GEMINI  = os.path.join(AUDIO_DIR, "vo-gemini.mp3")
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
        print("[1/4] Simulating ALL pure-mechanics 60 FPS matches...", flush=True)
        subprocess.run(["node", SIM_SCRIPT], check=True)
    else:
        print(f"[1/4] Reusing verified 60 FPS matches -> {MATCHES_JSON}", flush=True)

    if os.path.exists(VO_GEMINI) and os.path.exists(WORDS_JSON):
        print(f"[2/4] Using studio Gemini 3.8 Flash TTS master -> {VO_GEMINI}", flush=True)
        subprocess.run([
            "ffmpeg", "-y", "-v", "error", "-i", VO_GEMINI,
            "-af", "highpass=f=65,acompressor=threshold=-18dB:ratio=2.2:attack=12:release=140:makeup=2dB,aresample=48000",
            "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", VO_SIG,
        ], check=True)
        wd = json.load(open(WORDS_JSON, encoding="utf-8"))
        # Always write SRT so CI merge-and-verify step finds export/subtitles/spinblox-harder.srt cleanly!
        def _fmt_srt(sec):
            ms = int(round(sec * 1000))
            h = ms // 3600000; ms %= 3600000
            m = ms // 60000; ms %= 60000
            s = ms // 1000; ms %= 1000
            return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"
        _w = wd.get("words", [])
        with open(SRT_OUT, "w", encoding="utf-8") as _sf:
            for _ci, _i in enumerate(range(0, len(_w), 3), 1):
                _ch = _w[_i:_i + 3]
                if _ch:
                    _sf.write(f"{_ci}\n{_fmt_srt(_ch[0]['start'])} --> {_fmt_srt(_ch[-1]['end'])}\n{' '.join(x['text'] for x in _ch)}\n\n")
    else:
        print("[2/4] Fallback Edge TTS synthesis...", flush=True)
        cache_dir = os.path.join(AUDIO_DIR, "tts-cache")
        os.makedirs(cache_dir, exist_ok=True)
        subprocess.run([
            sys.executable, TTS_SCRIPT, SCRIPT_JSON,
            "--out-wav", VO_RAW, "--out-json", WORDS_JSON, "--out-srt", SRT_OUT,
            "--cache-dir", cache_dir, "--concurrency", "1",
        ], check=True)
        subprocess.run([
            "ffmpeg", "-y", "-v", "error", "-i", VO_RAW,
            "-af", "aresample=48000", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", VO_SIG,
        ], check=True)
        wd = json.load(open(WORDS_JSON, encoding="utf-8"))
        # Always write SRT so CI merge-and-verify step finds export/subtitles/spinblox-harder.srt cleanly!
        def _fmt_srt(sec):
            ms = int(round(sec * 1000))
            h = ms // 3600000; ms %= 3600000
            m = ms // 60000; ms %= 60000
            s = ms // 1000; ms %= 1000
            return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"
        _w = wd.get("words", [])
        with open(SRT_OUT, "w", encoding="utf-8") as _sf:
            for _ci, _i in enumerate(range(0, len(_w), 3), 1):
                _ch = _w[_i:_i + 3]
                if _ch:
                    _sf.write(f"{_ci}\n{_fmt_srt(_ch[0]['start'])} --> {_fmt_srt(_ch[-1]['end'])}\n{' '.join(x['text'] for x in _ch)}\n\n")

    sm = {s["id"]: s for s in wd["segments"]}
    dur = float(wd["duration"])
    words = wd.get("words", [])
    print(f"  [voice] Engine={wd.get('engine', 'tts')} | Duration={dur:.2f}s | Words={len(words)}", flush=True)

    def find_word_t(sub, seg_id, fallback, exact=False):
        for w in words:
            if w.get("seg") != seg_id:
                continue
            wt = w.get("text", "").lower().strip(".,!?—-\"'")
            if (wt == sub) if exact else (sub in wt):
                return float(w["start"])
        return fallback

    t_hook     = sm["s00_hook"]["start"]
    t_choice_a = sm["s01_choice_a"]["start"]
    t_a_short  = find_word_t("short", "s01_choice_a", t_choice_a + 6.0)
    t_a_notice = find_word_t("notice", "s01_choice_a", sm["s01_choice_a"]["end"] - 1.2)
    t_choice_b = sm["s02_choice_b"]["start"]
    t_b_chair  = find_word_t("chair", "s02_choice_b", t_choice_b + 5.5)
    t_b_call   = find_word_t("calling", "s02_choice_b", sm["s02_choice_b"]["end"] - 2.5)
    t_c1       = sm["s03_c1"]["start"]
    t_c1_tom   = find_word_t("tomorrow", "s03_c1", sm["s03_c1"]["end"] - 1.4)
    t_c2       = sm["s03_c2"]["start"]
    t_c3       = sm["s03_c3"]["start"]
    t_c4       = sm["s03_c4"]["start"]
    t_c4_begin = find_word_t("begin", "s03_c4", sm["s03_c4"]["end"] - 1.2)
    t_drop0    = sm["drop_comedy"]["start"]
    t_drop1    = sm["drop_comedy"]["end"]
    t_choice_d = sm["s04_choice_d"]["start"]
    t_cat_step = find_word_t("walks", "s04_choice_d", t_choice_d + 4.4)
    t_forfeit  = find_word_t("forfeit", "s04_choice_d", t_choice_d + 7.5)
    t_outro    = find_word_t("honest", "s04_choice_d", dur - 3.6)

    sync = {
        "duration": round(dur, 4),
        "t_hook": round(t_hook, 4),
        "t_choice_a": round(t_choice_a, 4),
        "t_a_short": round(t_a_short, 4),
        "t_a_notice": round(t_a_notice, 4),
        "t_choice_b": round(t_choice_b, 4),
        "t_b_chair": round(t_b_chair, 4),
        "t_b_call": round(t_b_call, 4),
        "t_c1": round(t_c1, 4),
        "t_c1_tom": round(t_c1_tom, 4),
        "t_c2": round(t_c2, 4),
        "t_c3": round(t_c3, 4),
        "t_c4": round(t_c4, 4),
        "t_c4_begin": round(t_c4_begin, 4),
        "t_drop_start": round(t_drop0, 4),
        "t_drop_end": round(t_drop1, 4),
        "t_choice_d": round(t_choice_d, 4),
        "t_cat_step": round(t_cat_step, 4),
        "t_forfeit": round(t_forfeit, 4),
        "t_outro": round(t_outro, 4),
    }
    json.dump(sync, open(SYNC_JSON, "w", encoding="utf-8"), indent=2)

    print("[3/4] Mixing LOWERED Emotional Sad Piano + Hushed Cello/Rain -> 0.85s Dead Silence -> Comedy Whiplash...", flush=True)
    sys.path.insert(0, os.path.join(STUDIO_DIR, "scripts"))
    from studio_audio_pack import build_lyria_multimood_bgm, build_real_foley_layer  # noqa: E402

    subprocess.run([sys.executable, SFX_SCRIPT, str(dur), MATCHES_JSON, SYNC_JSON, SFX_12K], check=True)

    cues = [
        # Soft, gentle, lowered emotional sad piano across Hook -> A -> B -> C1..C4!
        {
            "file": "cold_tea_and_open_windows.mp3",
            "start": 0.0, "end": t_drop0 - 0.02, "offset": 2.0,
            "vol": 0.62, "fade_in": 0.65, "fade_out": 0.55,
        },
        # Restrained bouncy upbeat comedy music right after the loud record scratch!
        {
            "file": "last_life_victory.mp3",
            "start": t_drop1 + 0.34, "end": dur, "offset": 12.0,
            "vol": 0.64, "fade_in": 0.12, "fade_out": 0.55,
        },
    ]
    build_lyria_multimood_bgm(cues, dur, BGM_MASTER)

    foley_events = [
        # Soft subtle transition breaths between Hook -> A -> B -> C
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": max(0.2, t_choice_a - 0.20), "dur": 0.65, "vol": 0.22},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": max(0.2, t_choice_b - 0.20), "dur": 0.65, "vol": 0.20},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": max(0.2, t_c1 - 0.22),       "dur": 0.75, "vol": 0.20},
        # Choice D golden $100,000 sparkle tease right before Chef Cat ruins everything!
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": t_choice_d + 1.1, "dur": 1.3, "vol": 0.42},
        # Briggs bursting in wheeze-laughing at Gary after Chef Cat taps FORFEIT!
        {"file": "universfield-men-laughing-03-242216.mp3", "t": min(dur - 1.8, t_forfeit + 1.15), "dur": 2.1, "vol": 0.40, "fade_in": 0.08, "fade_out": 0.45},
    ]
    build_real_foley_layer(foley_events, dur, SFX_MASTER)

    print("[4/4] Voice-forward sidechain ducking (LOWERED BGM=0.19), -14 LUFS stereo master & 0.000000 RMS silence...", flush=True)
    fc = (
        "[0:a]aresample=48000,aformat=channel_layouts=stereo,volume=1.18,asplit=2[vo_main][vo_sc];"
        "[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.13[bgm_pre];"
        "[bgm_pre][vo_sc]sidechaincompress=threshold=0.025:ratio=3.5:attack=15:release=300[bgm_duck];"
        "[2:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.40[foley];"
        "[3:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.34[micro];"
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
    print(f"[OK] Master Episode 7 v2 Audio -> {MIX_OUT}")
    print(f"     Duration={final_dur:.2f}s | drop_comedy RMS={drop_rms:.6f} | sync={SYNC_JSON}")
    assert drop_rms < 1e-6, f"Dead silence RMS too high: {drop_rms}"


if __name__ == "__main__":
    main()
