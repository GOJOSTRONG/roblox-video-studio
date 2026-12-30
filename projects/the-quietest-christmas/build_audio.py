#!/usr/bin/env python3
"""
High-Pitch (+10%) 4-Voice + 'Mice on Venus'-Style Felt Piano Audio Master
==========================================================================
Project: `projects/the-quietest-christmas`
CI-safe (zero API keys needed in CI; consumes committed `vo-multicast.mp3` +
`vo-words.json` built locally via `scripts/build_multicast_audio.py`).

  1. 4-Voice High-Pitch Purrfect Squad Cast (duration-locked +10% lift!):
       - `narrator` (Charon -> net 1.10x): Warm high-pitch Older Gary storytelling
       - `gary`     (Puck   -> net 1.19x): Sweet 7-year-old Young Gary
       - `mira`     (Aoede  -> net 1.09x): Loving, tired Mom Mira
       - `tom`      (Fenrir -> net 1.06x): Hardworking, tender Dad Tom
  2. Original 'Mice on Venus'-Style Drumless Felt Upright Piano + Warm Analog Pad
     (`scripts/generate_mice_venus_xmas_bgm.py`), scored live to exact timestamps:
       - Quiet aching Christmas morning -> warm golden Grandma Pearl memory bloom ->
       - EXACT 0.78s 0.000000 RMS DEAD SILENCE VACUUM (`drop_silence`) ->
       - Heartbreaking sparse felt piano + low warm pad climax & 2.3s moonlight hold!
  3. Subtle Realistic Home Foley (3-click phone camera shutter, gentle phone heart
     chimes, soft laptop clicks, paper unfold rustle, real wooden bedroom door creak!)
  4. Stereo -14.0 LUFS / -1.5 dBTP Master (`master-mix.wav` + `master-preview.mp3`)
     + guaranteed `export/subtitles/the-quietest-christmas.srt` regeneration!
"""

import array
import json
import math
import os
import random
import subprocess
import sys
import wave

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
STUDIO_DIR = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
AUDIO_DIR = os.path.join(PROJ_DIR, "assets", "audio")
SIM_DIR = os.path.join(PROJ_DIR, "assets", "sim")
SRT_OUT = os.path.join(STUDIO_DIR, "export", "subtitles", "the-quietest-christmas.srt")
os.makedirs(AUDIO_DIR, exist_ok=True)
os.makedirs(SIM_DIR, exist_ok=True)
os.makedirs(os.path.dirname(SRT_OUT), exist_ok=True)

VO_MP3 = os.path.join(AUDIO_DIR, "vo-multicast.mp3")
WORDS_JSON = os.path.join(AUDIO_DIR, "vo-words.json")
SYNC_JSON = os.path.join(SIM_DIR, "timeline-sync.json")

VO_SIG = os.path.join(AUDIO_DIR, "vo-signature.wav")
BGM_WAV = os.path.join(AUDIO_DIR, "bgm-mice-felt-piano.wav")
HOME_SFX = os.path.join(AUDIO_DIR, "sfx-home-micro.wav")
FOLEY_WAV = os.path.join(AUDIO_DIR, "sfx-foley-all.wav")
MIX_RAW = os.path.join(AUDIO_DIR, "master-raw.wav")
MIX_OUT = os.path.join(AUDIO_DIR, "master-mix.wav")
PREVIEW_MP3 = os.path.join(AUDIO_DIR, "master-preview.mp3")

SR = 48000


def write_srt(words, out_path):
    def fmt(sec):
        ms = int(round(sec * 1000))
        h = ms // 3600000; ms %= 3600000
        m = ms // 60000; ms %= 60000
        s = ms // 1000; ms %= 1000
        return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

    with open(out_path, "w", encoding="utf-8") as sf:
        for ci, i in enumerate(range(0, len(words), 3), 1):
            ch = words[i:i + 3]
            if not ch:
                continue
            sf.write(f"{ci}\n{fmt(ch[0]['start'])} --> {fmt(ch[-1]['end'])}\n{' '.join(x['text'] for x in ch)}\n\n")


def build_home_micro_sfx(dur, sync, out_wav):
    """Synthesize ultra-clean, subtle realistic modern-home micro foley (shutter, phone chimes, typing, paper unfold)."""
    n_total = int(math.ceil(dur * SR))
    bl = array.array("f", [0.0]) * n_total
    br = array.array("f", [0.0]) * n_total
    rng = random.Random(20261225)

    def add_shutter(t0, amp=0.22):
        # Crisp smartphone shutter micro-click (2-pulse damped transient)
        for off, a in ((0.0, amp), (0.042, amp * 0.55)):
            i0 = int((t0 + off) * SR)
            ln = int(0.035 * SR)
            for k in range(ln):
                idx = i0 + k
                if 0 <= idx < n_total:
                    env = math.exp(-k / (0.0055 * SR))
                    v = (rng.uniform(-1, 1) * 0.55 + math.sin(k * 0.38) * 0.45) * env * a
                    bl[idx] += v * 0.95
                    br[idx] += v * 1.05

    def add_phone_chime(t0, freq=1318.5, amp=0.11, pan=0.22):
        # Soft glassy smartphone heart-notification ping (two gentle pure-ish harmonics!)
        i0 = int(t0 * SR)
        ln = int(0.38 * SR)
        gl = amp * (1.0 - pan * 0.4)
        gr = amp * (1.0 + pan * 0.4)
        for k in range(ln):
            idx = i0 + k
            if 0 <= idx < n_total:
                u = k / float(SR)
                env = min(1.0, u / 0.008) * math.exp(-u * 10.5)
                v = (math.sin(2.0 * math.pi * freq * u) * 0.72 + math.sin(2.0 * math.pi * freq * 1.5 * u) * 0.28) * env
                bl[idx] += v * gl
                br[idx] += v * gr

    def add_key_tap(t0, amp=0.045):
        i0 = int(t0 * SR)
        ln = int(0.018 * SR)
        for k in range(ln):
            idx = i0 + k
            if 0 <= idx < n_total:
                env = math.exp(-k / (0.003 * SR))
                v = (rng.uniform(-1, 1) * 0.65 + math.sin(k * 0.62) * 0.35) * env * amp
                bl[idx] += v * 1.15
                br[idx] += v * 0.85

    def add_paper_unfold(t0, dur_s=0.45, amp=0.12):
        # Soft band-limited crisp paper fold rustle!
        i0 = int(t0 * SR)
        ln = int(dur_s * SR)
        prev = 0.0
        hp = 0.0
        for k in range(ln):
            idx = i0 + k
            if 0 <= idx < n_total:
                u = k / float(max(1, ln))
                env = math.sin(u * math.pi) * (0.55 + 0.45 * math.sin(u * 28.0))
                n = rng.uniform(-1.0, 1.0)
                hp = 0.78 * (hp + n - prev)
                prev = n
                v = hp * env * amp
                bl[idx] += v
                br[idx] += v

    # 1. Hook camera flash click (at Clip 2!)
    add_shutter(sync["t_hook"] + 1.55, amp=0.20)

    # 2. Modern tree 6:00 timer subtle switch click + Dad Tom typing subtly in background
    add_key_tap(sync["t_silent_room"] + 0.55, amp=0.14)
    for k in range(18):
        add_key_tap(sync["t_silent_room"] + 3.6 + k * 0.17 + (k % 3) * 0.04, amp=0.042)

    # 3. Mom Mira's 3-click phone camera burst + rising social heart notification chimes!
    t_fl = sync["t_flash_drop"]
    add_shutter(t_fl + 1.55, amp=0.22)
    add_shutter(t_fl + 2.02, amp=0.22)
    add_shutter(t_fl + 2.48, amp=0.22)
    add_phone_chime(t_fl + 4.35, freq=1174.6, amp=0.095, pan=0.25)
    add_phone_chime(t_fl + 4.82, freq=1396.9, amp=0.095, pan=0.30)
    add_phone_chime(t_fl + 5.38, freq=1567.9, amp=0.088, pan=0.20)

    # 4. Dad Tom typing urgently while saying "Give me five minutes, Gary"
    for k in range(16):
        add_key_tap(sync["t_tom_five"] + 0.25 + k * 0.16, amp=0.045)

    # 5. One gentle phone buzz chime during dinner
    add_phone_chime(sync["t_dinner_lie"] + 6.8, freq=1046.5, amp=0.080, pan=0.22)

    # 6. Soft paper pickup rustle right BEFORE the 0.78s dead silence vacuum!
    add_paper_unfold(sync["t_drop_start"] - 0.52, dur_s=0.42, amp=0.11)

    # Ensure strictly ZERO bleed into the exact silence window
    s0 = max(0, int((sync["t_drop_start"] - 0.02) * SR))
    s1 = min(n_total, int((sync["t_drop_end"] + 0.01) * SR))
    for i in range(s0, s1):
        bl[i] = 0.0
        br[i] = 0.0

    pcm = array.array("h")
    for l, r in zip(bl, br):
        pcm.append(max(-32767, min(32767, int(l * 32767))))
        pcm.append(max(-32767, min(32767, int(r * 32767))))
    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def zero_silence_window(wav_path, t0, t1):
    with wave.open(wav_path, "rb") as wf:
        params = wf.getparams()
        sr, ch, nf = wf.getframerate(), wf.getnchannels(), wf.getnframes()
        pcm = array.array("h")
        pcm.frombytes(wf.readframes(nf))
    f0 = max(0, int(round((t0 - 0.008) * sr)))
    f1 = min(nf, int(round((t1 + 0.006) * sr)))
    for i in range(f0 * ch, f1 * ch):
        pcm[i] = 0
    with wave.open(wav_path, "wb") as wf:
        wf.setparams(params)
        wf.writeframes(pcm.tobytes())
    sq = sum(pcm[i] * pcm[i] for i in range(f0 * ch, f1 * ch))
    return nf / sr, math.sqrt(sq / max(1, (f1 - f0) * ch)) / 32768.0


def main():
    assert os.path.exists(VO_MP3) and os.path.exists(WORDS_JSON), (
        f"Missing {VO_MP3} or {WORDS_JSON}! Run scripts/build_multicast_audio.py projects/the-quietest-christmas first."
    )

    wd = json.load(open(WORDS_JSON, encoding="utf-8"))
    dur = float(wd["duration"])
    sm = {s["id"]: s for s in wd["segments"]}

    # Regenerate clean SRT every build so CI merge-and-verify always finds it
    write_srt(wd["words"], SRT_OUT)

    sync = {
        "duration": round(dur, 4),
        "t_hook":            round(sm["s01_hook"]["start"], 4),
        "t_wake_memory":     round(sm["s02_wake_memory"]["start"], 4),
        "t_silent_room":     round(sm["s03_silent_room"]["start"], 4),
        "t_mira_photo":      round(sm["s04_mira_photo"]["start"], 4),
        "t_flash_drop":      round(sm["s05_flash_drop"]["start"], 4),
        "t_tom_pass":        round(sm["s06_tom_pass"]["start"], 4),
        "t_gary_ok":         round(sm["s07_gary_ok"]["start"], 4),
        "t_window_snow":     round(sm["s08_window_snow"]["start"], 4),
        "t_gary_ask":        round(sm["s09_gary_ask"]["start"], 4),
        "t_tom_five":        round(sm["s10_tom_five"]["start"], 4),
        "t_dinner_lie":      round(sm["s11_dinner_lie"]["start"], 4),
        "t_night_find":      round(sm["s12_night_find"]["start"], 4),
        "t_drop_start":      round(sm["drop_silence"]["start"], 4),
        "t_drop_end":        round(sm["drop_silence"]["end"], 4),
        "t_letter_read":     round(sm["s13_letter_read"]["start"], 4),
        "t_bedroom_reveal":  round(sm["s14_bedroom_reveal"]["start"], 4),
        "t_ending_lights":   round(sm["s15_ending_lights"]["start"], 4),
        "t_ending_end":      round(sm["s15_ending_lights"]["end"], 4),
    }
    with open(SYNC_JSON, "w", encoding="utf-8") as f:
        json.dump(sync, f, indent=2)

    # Exact Purrfect Squad +10% High-Pitch Sparkle Lift (duration-locked!)
    VO_PITCH = 1.10
    print(f"[1/4] Conditioning & high-pitch lifting ({VO_PITCH:.2f}x) 4-voice Gemini 3.8 Flash TTS ({dur:.2f}s)...", flush=True)
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", VO_MP3,
        "-af", (
            f"aresample=48000,asetrate={int(round(48000 * VO_PITCH))},aresample=48000,"
            f"atempo={1.0 / VO_PITCH:.6f},"
            "highpass=f=75,acompressor=threshold=-17dB:ratio=2.2:attack=10:release=120:makeup=2dB"
        ),
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", VO_SIG,
    ], check=True)

    print("[2/4] Composing original 'Mice on Venus'-style drumless felt piano + warm vintage pad...", flush=True)
    t_mem0 = sync["t_wake_memory"] + 4.2
    t_mem1 = sync["t_silent_room"] - 0.15
    subprocess.run([
        sys.executable, os.path.join(STUDIO_DIR, "scripts", "generate_mice_venus_xmas_bgm.py"),
        "--out", BGM_WAV,
        "--duration", f"{dur:.4f}",
        "--mem-start", f"{t_mem0:.4f}",
        "--mem-end", f"{t_mem1:.4f}",
        "--drop-start", f"{sync['t_drop_start']:.4f}",
        "--drop-end", f"{sync['t_drop_end']:.4f}",
    ], check=True)

    print("[3/4] Layering subtle home micro-foley + real bedroom door creak...", flush=True)
    build_home_micro_sfx(dur, sync, HOME_SFX)
    sys.path.insert(0, os.path.join(STUDIO_DIR, "scripts"))
    from studio_audio_pack import build_real_foley_layer

    foley_events = [
        # Ultra-delicate nostalgic shimmer on Grandma Pearl's golden kitchen dissolve
        {"file": "humordome-fairy-sparkle-451415.mp3", "t": t_mem0, "dur": 1.35, "vol": 0.05, "fade_in": 0.20, "fade_out": 0.50},
        # Soft laptop lid close thud at 9:00 PM
        {"file": "floraphonic-wood-smash-3-170418.mp3", "t": sync["t_night_find"] + 4.8, "dur": 0.25, "vol": 0.14, "fade_out": 0.12},
        # Real wooden bedroom door gently creaking open as Dad Tom peeks inside!
        {"file": "dragon-studio-opening-door-450444.mp3", "t": sync["t_bedroom_reveal"] + 4.2, "dur": 1.35, "vol": 0.28, "fade_in": 0.08, "fade_out": 0.35},
    ]
    build_real_foley_layer(foley_events, dur, FOLEY_WAV, base_sfx_wav=HOME_SFX, base_vol=0.82)

    print("[4/4] Sidechain-ducking felt piano cleanly & mastering to -14.0 LUFS stereo...", flush=True)
    fc = (
        "[0:a]asplit=2[vo_mix][vo_sc];"
        "[1:a]volume=0.22[bgm_pre];"
        "[bgm_pre][vo_sc]sidechaincompress=threshold=0.025:ratio=3.2:attack=25:release=340[bgm_duck];"
        "[2:a]volume=0.72[sfx_pre];"
        "[vo_mix][bgm_duck][sfx_pre]amix=inputs=3:duration=first:dropout_transition=0:normalize=0,"
        "alimiter=limit=0.89:attack=3:release=40[m]"
    )
    subprocess.run([
        "ffmpeg", "-y", "-v", "error",
        "-i", VO_SIG, "-i", BGM_WAV, "-i", FOLEY_WAV,
        "-filter_complex", fc, "-map", "[m]",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_RAW,
    ], check=True)

    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", MIX_RAW,
        "-af", "loudnorm=I=-14.0:TP=-1.5:LRA=9",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", MIX_OUT,
    ], check=True)

    total_dur, drop_rms = zero_silence_window(MIX_OUT, sync["t_drop_start"], sync["t_drop_end"])
    assert drop_rms == 0.0, f"Silence drop not 0.000000 RMS! Got {drop_rms}"

    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", MIX_OUT,
        "-c:a", "libmp3lame", "-b:a", "192k", PREVIEW_MP3,
    ], check=True)

    for tmpf in (VO_SIG, BGM_WAV, HOME_SFX, FOLEY_WAV, MIX_RAW):
        if os.path.exists(tmpf):
            os.remove(tmpf)

    print(f"[OK] Master audio ready -> {MIX_OUT} ({total_dur:.2f}s | silence RMS={drop_rms:.6f})", flush=True)


if __name__ == "__main__":
    main()
