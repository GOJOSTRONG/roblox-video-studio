#!/usr/bin/env python3
"""
Master 3-Bus Grand Arena Heist Audio Builder (Episode 8: spinblox-trophy)
  - Voiceover: Pre-generated lowered-pitch (-3.5%) Gemini 3.8 Flash TTS (`vo-gemini.mp3`)
    (Zero API key needed in CI; always regenerates export/subtitles/spinblox-trophy.srt!)
  - Lyria BGM:
      * Cold Open -> Arena Lore -> Rigged Finals -> Twist #1:
          `the_unplayed_lobby.mp3` (tense cinematic buildup, voice-forward 0.15 pre-duck)
      * EXACT 0.62s 0.000000 RMS DEAD SILENCE (`drop_silence`)
      * Twist #2 (Chef Cat holds the Golden Trophy!) -> Finale:
          Explosive drop into `last_life_victory.mp3` (heroic anime victory anthem!)
  - Real Studio Foley + Synced 60 FPS Spin Blox SFX -> -14 LUFS / -1.5 dBTP stereo master!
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
SFX_SCRIPT = os.path.join(PROJ_DIR, "synthesize_trophy_sfx.py")

SCRIPT_JSON  = os.path.join(PROJ_DIR, "script-timed.json")
MATCHES_JSON = os.path.join(SIM_DIR, "matches-timeline.json")
SYNC_JSON    = os.path.join(SIM_DIR, "timeline-sync.json")

VO_GEMINI  = os.path.join(AUDIO_DIR, "vo-gemini.mp3")
VO_SIG     = os.path.join(AUDIO_DIR, "vo-signature.wav")
WORDS_JSON = os.path.join(AUDIO_DIR, "vo-words.json")
SRT_OUT    = os.path.join(STUDIO_DIR, "export", "subtitles", "spinblox-trophy.srt")
SFX_12K    = os.path.join(AUDIO_DIR, "sfx-12k.wav")
BGM_MASTER = os.path.join(AUDIO_DIR, "bgm-arena-master.wav")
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
    if not os.path.exists(MATCHES_JSON):
        print("[1/4] Simulating pure-mechanics 60 FPS Grand Finals...", flush=True)
        subprocess.run(["node", SIM_SCRIPT], check=True)
    else:
        print(f"[1/4] Reusing verified 60 FPS match -> {MATCHES_JSON}", flush=True)

    assert os.path.exists(VO_GEMINI) and os.path.exists(WORDS_JSON), (
        f"Missing {VO_GEMINI} or {WORDS_JSON}! Run generate_gemini_tts.py locally first."
    )
    print(f"[2/4] Preparing lowered-pitch Gemini 3.8 Flash TTS master -> {VO_GEMINI}", flush=True)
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

    def find_word_t(sub, seg_id, fallback):
        for w in words:
            if w.get("seg") != seg_id:
                continue
            wt = w.get("text", "").lower().strip(".,!?—-\"'")
            if sub in wt:
                return float(w["start"])
        return fallback

    t_coldopen     = 0.0
    t_world        = sm["s01_world"]["start"]
    t_tyranny      = sm["s02_tyranny"]["start"]
    t_rule42       = sm["s03_rule42"]["start"]
    t_gary_enter   = sm["s04_gary_enter"]["start"]
    t_match_rig    = sm["s05_match_rig"]["start"]
    t_comeback     = sm["s06_comeback"]["start"]
    t_twist1       = sm["s07_twist1"]["start"]
    t_drop0        = sm["drop_silence"]["start"]
    t_drop1        = sm["drop_silence"]["end"]
    t_twist2       = sm["s08_twist2"]["start"]
    t_twist2_rev   = find_word_t("holding", "s08_twist2", sm["s08_twist2"]["end"] - 0.9)
    t_payoff       = sm["s09_payoff"]["start"]
    t_dishes       = find_word_t("dishes", "s09_payoff", t_payoff + 4.5)
    t_outro        = find_word_t("turns", "s09_payoff", dur - 4.4)

    sync = {
        "duration": round(dur, 4),
        "t_coldopen": round(t_coldopen, 4),
        "t_world": round(t_world, 4),
        "t_tyranny": round(t_tyranny, 4),
        "t_rule42": round(t_rule42, 4),
        "t_gary_enter": round(t_gary_enter, 4),
        "t_match_rig": round(t_match_rig, 4),
        "t_comeback": round(t_comeback, 4),
        "t_twist1": round(t_twist1, 4),
        "t_drop_start": round(t_drop0, 4),
        "t_drop_end": round(t_drop1, 4),
        "t_twist2": round(t_twist2, 4),
        "t_twist2_reveal": round(t_twist2_rev, 4),
        "t_payoff": round(t_payoff, 4),
        "t_dishes": round(t_dishes, 4),
        "t_outro": round(t_outro, 4),
    }
    json.dump(sync, open(SYNC_JSON, "w", encoding="utf-8"), indent=2)

    print("[3/4] Mixing Lyria Suspense Arena Score -> 0.62s Dead Silence -> Heroic Victory Anthem + Foley...", flush=True)
    sys.path.insert(0, os.path.join(STUDIO_DIR, "scripts"))
    from studio_audio_pack import build_lyria_multimood_bgm, build_real_foley_layer  # noqa: E402

    subprocess.run([sys.executable, SFX_SCRIPT, str(dur), MATCHES_JSON, SYNC_JSON, SFX_12K], check=True)

    cues = [
        {
            "file": "the_unplayed_lobby.mp3",
            "start": 0.0, "end": t_drop0 - 0.02, "offset": 4.0,
            "vol": 0.68, "fade_in": 0.35, "fade_out": 0.45,
        },
        {
            "file": "last_life_victory.mp3",
            "start": t_twist2_rev - 0.08, "end": dur, "offset": 8.0,
            "vol": 0.84, "fade_in": 0.14, "fade_out": 0.60,
        },
    ]
    build_lyria_multimood_bgm(cues, dur, BGM_MASTER)

    foley_events = [
        # Grand Arena brass war-horn fanfare on Cold Open & World Reveal
        {"file": "soundmarker33-war-horn-and-drums-512545.mp3", "t": 0.02, "dur": 3.2, "vol": 0.34, "fade_in": 0.05, "fade_out": 0.55},
        # Rule #42 heavy marble seal impact
        {"file": "dragon-studio-hard-heavy-impact-515256.mp3", "t": t_rule42 + 2.35, "dur": 1.6, "vol": 0.52, "fade_out": 0.4},
        # Briggs smug gloating laugh during rigged start
        {"file": "universfield-men-laughing-03-242216.mp3", "t": t_match_rig + 3.8, "dur": 1.85, "vol": 0.36, "fade_in": 0.08, "fade_out": 0.35},
        # Gary's 3 back-to-back cyan anime energy ribbon whips!
        {"file": "daviddumaisaudio-sword-slash-and-swing-185432.mp3", "t": t_comeback + 1.4, "dur": 1.2, "vol": 0.44},
        {"file": "dragon-studio-whoosh-effect-382717.mp3", "t": t_comeback + 2.8, "dur": 0.55, "vol": 0.48},
        {"file": "daviddumaisaudio-sword-slash-and-swing-185432.mp3", "t": t_comeback + 4.1, "dur": 1.2, "vol": 0.46},
        # Briggs slamming Rule #43 red button
        {"file": "dragon-studio-heavy-impact-loud-515259.mp3", "t": t_twist1 + 2.25, "dur": 1.7, "vol": 0.52, "fade_out": 0.4},
        # Twist #2 Chef Cat trophy shockwave + Briggs hologram shattering into glowing embers!
        {"file": "dragon-studio-heavy-impact-loud-515259.mp3", "t": t_twist2_rev, "dur": 1.6, "vol": 0.58, "fade_out": 0.4},
        {"file": "stu9-large-break-363165.mp3", "t": t_payoff + 0.15, "dur": 1.8, "vol": 0.50, "fade_out": 0.4},
        # New Town Laws golden sparkle + celebration
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": t_payoff + 1.6, "dur": 1.7, "vol": 0.48},
    ]
    build_real_foley_layer(foley_events, dur, SFX_MASTER)

    print("[4/4] Voice-forward sidechain ducking, -14 LUFS stereo master & 0.000000 RMS silence...", flush=True)
    fc = (
        "[0:a]aresample=48000,aformat=channel_layouts=stereo,volume=1.18,asplit=2[vo_main][vo_sc];"
        "[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.16[bgm_pre];"
        "[bgm_pre][vo_sc]sidechaincompress=threshold=0.025:ratio=3.2:attack=15:release=260[bgm_duck];"
        "[2:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.44[foley];"
        "[3:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.38[micro];"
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
    print(f"[OK] Master Episode 8 Audio -> {MIX_OUT}")
    print(f"     Duration={final_dur:.2f}s | drop_silence RMS={drop_rms:.6f} | sync={SYNC_JSON}")
    assert drop_rms < 1e-6, f"Dead silence RMS too high: {drop_rms}"


if __name__ == "__main__":
    main()
