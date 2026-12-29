#!/usr/bin/env python3
"""
Master 3-Bus Zack D. Films Trivia Audio Builder (Episode 9: orange-cat-genetics)
================================================================================
  - Voiceover: Pre-generated lowered-pitch (-3.5%) Gemini 3.8 Flash TTS (`vo-gemini.mp3`)
  - Word-locked millisecond timestamps exported into `timeline-sync.json` so every
    chromosome drop, morph wave, MOM/DAD collar, and SFX hits on exact spoken syllables!
  - Lyria BGM: `the_unplayed_lobby.mp3` -> exact 0.60s 0.000000 RMS silence -> `last_life_victory.mp3`
  - Real Studio Foley + Word-Synced Zack SFX -> -14 LUFS / -1.5 dBTP stereo master!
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

SFX_SCRIPT = os.path.join(PROJ_DIR, "synthesize_genetics_sfx.py")
SYNC_JSON  = os.path.join(SIM_DIR, "timeline-sync.json")

VO_GEMINI  = os.path.join(AUDIO_DIR, "vo-gemini.mp3")
VO_SIG     = os.path.join(AUDIO_DIR, "vo-signature.wav")
WORDS_JSON = os.path.join(AUDIO_DIR, "vo-words.json")
SRT_OUT    = os.path.join(STUDIO_DIR, "export", "subtitles", "orange-cat-genetics.srt")
SFX_GEN    = os.path.join(AUDIO_DIR, "sfx-genetics.wav")
BGM_MASTER = os.path.join(AUDIO_DIR, "bgm-genetics-master.wav")
SFX_MASTER = os.path.join(AUDIO_DIR, "sfx-foley-master.wav")
MIX_RAW    = os.path.join(AUDIO_DIR, "master-raw.wav")
MIX_OUT    = os.path.join(AUDIO_DIR, "master-mix.wav")


def zero_silence_window(wav_path, t0, t1):
    with wave.open(wav_path, "rb") as wf:
        params = wf.getparams()
        sr, ch, nf = wf.getframerate(), wf.getnchannels(), wf.getnframes()
        pcm = array.array("h")
        pcm.frombytes(wf.readframes(nf))
    f0 = max(0, int(round((t0 - 0.010) * sr)))
    f1 = min(nf, int(round((t1 + 0.008) * sr)))
    for i in range(f0 * ch, f1 * ch):
        pcm[i] = 0
    with wave.open(wav_path, "wb") as wf:
        wf.setparams(params)
        wf.writeframes(pcm.tobytes())
    sq = sum(pcm[i] * pcm[i] for i in range(f0 * ch, f1 * ch))
    return nf / sr, math.sqrt(sq / max(1, (f1 - f0) * ch)) / 32768.0


def write_srt_from_words(words, out_path):
    def fmt(sec):
        ms = int(round(sec * 1000))
        h = ms // 3600000; ms %= 3600000
        m = ms // 60000; ms %= 60000
        s = ms // 1000; ms %= 1000
        return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"
    with open(out_path, "w", encoding="utf-8") as sf:
        for ci, i in enumerate(range(0, len(words), 3), 1):
            ch = words[i:i + 3]
            if ch:
                sf.write(f"{ci}\n{fmt(ch[0]['start'])} --> {fmt(ch[-1]['end'])}\n{' '.join(x['text'] for x in ch)}\n\n")


def main():
    assert os.path.exists(VO_GEMINI) and os.path.exists(WORDS_JSON), (
        f"Missing {VO_GEMINI} or {WORDS_JSON}! Run generate_gemini_tts.py locally first."
    )
    print(f"[1/3] Preparing lowered-pitch Gemini 3.8 Flash TTS master -> {VO_GEMINI}", flush=True)
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", VO_GEMINI,
        "-af", "highpass=f=60,acompressor=threshold=-18dB:ratio=2.2:attack=12:release=140:makeup=2dB,aresample=48000",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", VO_SIG,
    ], check=True)

    wd = json.load(open(WORDS_JSON, encoding="utf-8"))
    write_srt_from_words(wd.get("words", []), SRT_OUT)
    sm = {s["id"]: s for s in wd["segments"]}
    dur = float(wd["duration"])
    words = wd.get("words", [])
    print(f"  [voice] Engine={wd.get('engine')} | Pitch={wd.get('pitch_factor')}x | Duration={dur:.2f}s | Words={len(words)}", flush=True)

    def find_word_t(sub, seg_id, fallback, occurrence=1):
        hits = 0
        for w in words:
            if w.get("seg") != seg_id:
                continue
            wt = w.get("text", "").lower().strip(".,!?—-\"'")
            if wt == sub or (len(sub) >= 4 and sub in wt):
                hits += 1
                if hits == occurrence:
                    return float(w["start"])
        return fallback

    t_hook            = 0.0
    t_hook_four       = find_word_t("four", "s00_hook", 3.75)
    t_hook_girl       = find_word_t("girl", "s00_hook", 6.79)
    t_dive            = sm["s01_dive"]["start"]
    t_dive_zoom       = find_word_t("zoom", "s01_dive", 10.87)
    t_gene            = sm["s02_gene"]["start"]
    t_gene_x          = find_word_t("only", "s02_gene", 19.05)
    t_male            = sm["s03_male"]["start"]
    t_male_orange_x   = find_word_t("orange", "s03_male", 27.29, occurrence=1)
    t_female_calico   = sm["s04_female_calico"]["start"]
    t_female_one_x    = find_word_t("orange", "s04_female_calico", 35.67, occurrence=1)
    t_female_second_x = find_word_t("second", "s04_female_calico", 36.81, occurrence=1)
    t_calico_morph    = find_word_t("calico", "s04_female_calico", 40.03)
    t_drop0           = sm["drop_silence"]["start"]
    t_drop1           = sm["drop_silence"]["end"]
    t_double_lock     = sm["s05_double_lock"]["start"]
    t_twice           = find_word_t("twice", "s05_double_lock", 45.04)
    t_double_mom      = find_word_t("mom", "s05_double_lock", 47.42)
    t_double_dad      = find_word_t("dad", "s05_double_lock", 49.26)
    t_stinger         = sm["s06_stinger_loop"]["start"]
    t_stinger_dad     = find_word_t("dad", "s06_stinger_loop", 54.05)
    t_calico_stinger  = find_word_t("calico", "s06_stinger_loop", 58.05)

    sync = {
        "duration": round(dur, 4),
        "t_hook": round(t_hook, 4),
        "t_hook_four": round(t_hook_four, 4),
        "t_hook_girl": round(t_hook_girl, 4),
        "t_dive": round(t_dive, 4),
        "t_dive_zoom": round(t_dive_zoom, 4),
        "t_gene": round(t_gene, 4),
        "t_gene_x": round(t_gene_x, 4),
        "t_male": round(t_male, 4),
        "t_male_orange_x": round(t_male_orange_x, 4),
        "t_female_calico": round(t_female_calico, 4),
        "t_female_one_x": round(t_female_one_x, 4),
        "t_female_second_x": round(t_female_second_x, 4),
        "t_calico_morph": round(t_calico_morph, 4),
        "t_drop_start": round(t_drop0, 4),
        "t_drop_end": round(t_drop1, 4),
        "t_double_lock": round(t_double_lock, 4),
        "t_twice": round(t_twice, 4),
        "t_double_mom": round(t_double_mom, 4),
        "t_double_dad": round(t_double_dad, 4),
        "t_stinger": round(t_stinger, 4),
        "t_stinger_dad": round(t_stinger_dad, 4),
        "t_calico_stinger": round(t_calico_stinger, 4),
    }
    json.dump(sync, open(SYNC_JSON, "w", encoding="utf-8"), indent=2)

    print("[2/3] Mixing Lyria Score -> 0.60s Dead Silence -> Uplifting Reveal + Word-Locked Zack SFX...", flush=True)
    sys.path.insert(0, os.path.join(STUDIO_DIR, "scripts"))
    from studio_audio_pack import build_lyria_multimood_bgm, build_real_foley_layer  # noqa: E402

    subprocess.run([sys.executable, SFX_SCRIPT, str(dur), SYNC_JSON, SFX_GEN], check=True)

    cues = [
        {
            "file": "the_unplayed_lobby.mp3",
            "start": 0.0, "end": t_drop0 - 0.02, "offset": 6.0,
            "vol": 0.66, "fade_in": 0.25, "fade_out": 0.35,
        },
        {
            "file": "last_life_victory.mp3",
            "start": t_twice - 0.06, "end": dur, "offset": 12.0,
            "vol": 0.78, "fade_in": 0.18, "fade_out": 0.55,
        },
    ]
    build_lyria_multimood_bgm(cues, dur, BGM_MASTER)

    foley_events = [
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": t_dive_zoom - 0.05, "dur": 0.75, "vol": 0.36},
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": t_gene_x, "dur": 1.10, "vol": 0.28, "fade_out": 0.35},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": t_male - 0.08, "dur": 0.55, "vol": 0.34},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": t_female_calico - 0.08, "dur": 0.55, "vol": 0.36},
        {"file": "dragon-studio-hard-heavy-impact-515256.mp3", "t": t_twice + 0.26, "dur": 1.10, "vol": 0.34, "fade_out": 0.45},
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": t_twice + 0.34, "dur": 1.45, "vol": 0.34, "fade_out": 0.45},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": t_stinger + 0.06, "dur": 0.70, "vol": 0.36},
    ]
    build_real_foley_layer(foley_events, dur, SFX_MASTER)

    print("[3/3] Sidechain ducking BGM cleanly under voice & mastering to -14 LUFS...", flush=True)
    subprocess.run([
        "ffmpeg", "-y", "-v", "error",
        "-i", VO_SIG, "-i", BGM_MASTER, "-i", SFX_MASTER, "-i", SFX_GEN,
        "-filter_complex",
        "[0:a]asplit=2[vo_mix][vo_sc];"
        "[1:a]volume=0.145[bgm_pre];"
        "[bgm_pre][vo_sc]sidechaincompress=threshold=0.020:ratio=5.5:attack=22:release=260[bgm_duck];"
        "[2:a]volume=0.62[fol];"
        "[3:a]volume=0.58[sfx];"
        "[vo_mix][bgm_duck][fol][sfx]amix=inputs=4:duration=first:normalize=0[mix]",
        "-map", "[mix]", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_RAW,
    ], check=True)

    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", MIX_RAW,
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=9,aresample=48000",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_OUT,
    ], check=True)

    fin_dur, drop_rms = zero_silence_window(MIX_OUT, t_drop0, t_drop1)
    assert drop_rms < 1e-6, f"Dead silence failed: RMS={drop_rms}"
    print(f"[DONE] Master Audio Ready -> {MIX_OUT} ({fin_dur:.2f}s | Drop RMS={drop_rms:.6f})", flush=True)


if __name__ == "__main__":
    main()
