#!/usr/bin/env python3
"""
Episode 3 Master Audio Mixer (-14 LUFS):
Combines:
  - Synthesized vo-ep3-chipmunk.wav (with exact zeroed 0.55s silence drop)
  - Procedurally generated suspense-to-triumph BGM (muted hard during silence drop!)
  - Real studio SFX WAV kit (whoosh, pop, ting, snap, break, hit, drop, camera, click)
  - Real Purrfect Harvest game audio cues (CatMeow_Kitten, CatMeow_Mystic, CatPurr_Soft, HatchShatterBoom, HatchFanfare_High)
Outputs: projects/ep3-five-town-mega-gala/assets/audio/ep3-master-mix.wav
"""
import json
import math
import os
import subprocess
import sys
import wave
import numpy as np

STUDIO_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
AUDIO_DIR = os.path.join(PROJ_DIR, "assets", "audio")
WORDS_JSON = os.path.join(AUDIO_DIR, "vo-words-ep3.json")
VO_WAV = os.path.join(AUDIO_DIR, "vo-ep3-chipmunk.wav")
SUITE_SFX = os.path.join(STUDIO_DIR, ".agents", "skills", "roblox-shorts-skill-suite", "template", "audio", "sfx-kit")
PROMO_SFX = os.path.join(STUDIO_DIR, "PurrfectHarvest_Promo", "Assets", "Audio")
BGM_GEN = os.path.join(STUDIO_DIR, ".agents", "skills", "suspense-bgm-sfx", "scripts", "generate_suspense_bgm.py")
RAW_MIX = os.path.join(AUDIO_DIR, "ep3-master-raw.wav")
OUT_MIX = os.path.join(AUDIO_DIR, "ep3-master-mix.wav")
SR = 48000


def find_ffmpeg():
    try:
        subprocess.run(["ffmpeg", "-version"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
        return "ffmpeg"
    except Exception:
        base = os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "WinGet", "Packages")
        for r, _, files in os.walk(base):
            if "ffmpeg.exe" in files:
                return os.path.join(r, "ffmpeg.exe")
    raise RuntimeError("ffmpeg not found")


FFMPEG = find_ffmpeg()


def load_wav(path):
    with wave.open(path, "rb") as w:
        sr, ch, nf = w.getframerate(), w.getnchannels(), w.getnframes()
        raw = np.frombuffer(w.readframes(nf), dtype="<i2").astype(np.float32) / 32768.0
    data = np.stack([raw, raw], axis=1) if ch == 1 else raw.reshape(-1, ch)[:, :2]
    if sr != SR:
        new_n = int(round(len(data) * SR / sr))
        t0 = np.linspace(0, 1, len(data))
        t1 = np.linspace(0, 1, new_n)
        data = np.stack([np.interp(t1, t0, data[:, 0]), np.interp(t1, t0, data[:, 1])], axis=1)
    return data


def synth_water_geyser(dur_s=2.4):
    """Energetic rising water geyser whoosh + splash burst."""
    n = int(SR * dur_s)
    t = np.arange(n, dtype=np.float32) / SR
    rng = np.random.default_rng(303)
    noise = rng.normal(0, 1, n).astype(np.float32)
    # Simple low-pass smoothing + swelling envelope
    k = np.ones(14, dtype=np.float32) / 14.0
    whoosh = np.convolve(noise, k, mode="same")
    env = np.minimum(1.0, t / 0.25) * np.exp(-1.1 * np.maximum(0.0, t - 0.5))
    sub = np.sin(2 * np.pi * (55.0 + 35.0 * np.exp(-2.0 * t)) * t) * np.exp(-2.2 * t)
    mono = (whoosh * 0.55 + sub * 0.55) * env
    return np.stack([mono, mono], axis=1)


def synth_bell_dong(dur_s=2.2):
    """Deep resonant brass pier clocktower Dong!"""
    n = int(SR * dur_s)
    t = np.arange(n, dtype=np.float32) / SR
    freqs = [(146.8, 1.0, 1.3), (293.6, 0.55, 1.8), (440.0, 0.35, 2.4), (587.3, 0.22, 3.0), (880.0, 0.14, 4.2)]
    mono = np.zeros(n, dtype=np.float32)
    for f, amp, dec in freqs:
        mono += amp * np.sin(2 * np.pi * f * t) * np.exp(-dec * t)
    mono *= np.minimum(1.0, t / 0.008)
    mono /= max(0.001, np.max(np.abs(mono)))
    return np.stack([mono, mono], axis=1)


def main():
    with open(WORDS_JSON, encoding="utf-8") as f:
        wd = json.load(f)
    sm = {s["id"]: s for s in wd["segments"]}
    vo = load_wav(VO_WAV)
    n_samples = len(vo)
    dur = n_samples / SR
    drop_s0, drop_s1 = sm["drop"]["start"], sm["drop"]["end"]

    # Build energetic suspense-to-triumph BGM (uses repo's Sprout_and_Purr + procedural twist shift!)
    bgm_bus = np.zeros((n_samples, 2), dtype=np.float32)
    sprout_p = os.path.join(PROMO_SFX, "Sprout_and_Purr.wav")
    if os.path.exists(sprout_p):
        src = load_wav(sprout_p)[: int(27.0 * SR)]
        xf = int(0.6 * SR)
        pos = 0
        while pos < n_samples:
            ch = src.copy()
            if pos > 0:
                ch[:xf] *= np.linspace(0, 1, xf, dtype=np.float32)[:, None]
            e = min(n_samples, pos + len(ch))
            bgm_bus[pos:e] += ch[: e - pos]
            if e < n_samples:
                ts = max(0, e - xf)
                bgm_bus[ts:e] *= np.linspace(1, 0, e - ts, dtype=np.float32)[:, None]
            pos += len(src) - xf

    # Duck BGM cleanly under voice (~0.14) and HARD MUTE during the 0.55s silence drop!
    t_arr = np.arange(n_samples, dtype=np.float32) / SR
    bgm_env = np.full(n_samples, 0.15, dtype=np.float32)
    # Build tension slight dip before drop, boost slightly during epic Act 2 triumph
    bgm_env[(t_arr >= sm["e3_10"]["start"]) & (t_arr < drop_s0)] = 0.09
    bgm_env[(t_arr >= sm["e3_14"]["start"]) & (t_arr < sm["e3_20"]["end"])] = 0.21
    # HARD ZERO SILENCE across drop window!
    d0 = max(0, int(round((drop_s0 - 0.03) * SR)))
    d1 = min(n_samples, int(round((drop_s1 + 0.01) * SR)))
    bgm_env[d0:d1] = 0.0
    bgm_bus *= bgm_env[:, None]

    # Add deep suspense tension riser leading into drop
    riser_p = os.path.join(PROMO_SFX, "HatchTensionRiser.wav")
    sfx_bus = np.zeros((n_samples, 2), dtype=np.float32)

    def put(buf, at_s, gain=0.45):
        pk = max(0.001, float(np.max(np.abs(buf))))
        d = (buf / pk) * gain
        i0 = int(round(at_s * SR))
        i1 = min(n_samples, i0 + len(d))
        if i1 > i0 and i0 >= 0:
            sfx_bus[i0:i1] += d[: i1 - i0]

    def put_file(folder, fname, at_s, gain=0.42):
        p = os.path.join(folder, fname)
        if os.path.exists(p):
            put(load_wav(p), at_s, gain)

    # Beat-synced studio SFX + real Purrfect Harvest SFX!
    put_file(SUITE_SFX, "whoosh-1.wav", sm["e3_01"]["start"], 0.34)
    put_file(PROMO_SFX, "CatMeow_Kitten.wav", sm["e3_02"]["start"] + 0.3, 0.36)
    put_file(SUITE_SFX, "snap.wav", sm["e3_03"]["start"] + 0.15, 0.36)
    put_file(SUITE_SFX, "click.wav", sm["e3_04"]["start"] + 0.20, 0.34)
    put_file(SUITE_SFX, "break.wav", sm["e3_05"]["start"] + 1.80, 0.50)
    put_file(SUITE_SFX, "drop.wav", sm["e3_05"]["start"] + 2.40, 0.42)
    put_file(SUITE_SFX, "camera.wav", sm["e3_06"]["start"] + 0.35, 0.34)
    put_file(SUITE_SFX, "ting.wav", sm["e3_07"]["start"] + 0.40, 0.34)
    put_file(SUITE_SFX, "pop.wav", sm["e3_08"]["start"] + 0.25, 0.36)
    put_file(SUITE_SFX, "click.wav", sm["e3_09"]["start"] + 0.40, 0.30)
    if os.path.exists(riser_p):
        r_buf = load_wav(riser_p)
        put(r_buf, max(0.0, drop_s0 - len(r_buf) / SR), 0.28)

    # Post-silence DETONATION!
    put(synth_bell_dong(2.2), sm["e3_11"]["start"], 0.62)
    put_file(SUITE_SFX, "hit.wav", sm["e3_11"]["start"], 0.48)
    put_file(PROMO_SFX, "CatMeow_Mystic.wav", sm["e3_12"]["start"] + 0.60, 0.40)
    put_file(PROMO_SFX, "HatchTextShine.wav", sm["e3_13"]["start"] + 0.30, 0.38)
    put(synth_water_geyser(2.6), sm["e3_14"]["start"], 0.56)
    put_file(PROMO_SFX, "HatchShatterBoom.wav", sm["e3_14"]["start"] + 0.08, 0.42)

    # 3-beat HUSS! HUSS! HUSS! rapid anime whooshes!
    h_st = sm["e3_15"]["start"]
    h_dur = max(0.9, sm["e3_15"]["end"] - h_st)
    for k, wf in enumerate(("whoosh-1.wav", "whoosh-2.wav", "whoosh-3.wav")):
        put_file(SUITE_SFX, wf, h_st + k * (h_dur / 3.1), 0.48)
        put_file(SUITE_SFX, "hit.wav", h_st + k * (h_dur / 3.1) + 0.04, 0.32)

    put_file(SUITE_SFX, "pop.wav", sm["e3_16"]["start"] + 0.4, 0.34)
    put_file(SUITE_SFX, "ting.wav", sm["e3_16"]["start"] + 1.5, 0.36)
    put_file(SUITE_SFX, "hit.wav", sm["e3_17"]["start"] + 2.0, 0.50)
    put_file(SUITE_SFX, "drop.wav", sm["e3_17"]["start"] + 2.4, 0.45)
    put_file(PROMO_SFX, "HatchFanfare_High.wav", sm["e3_18"]["start"] + 0.6, 0.42)
    put_file(PROMO_SFX, "CatPurr_Soft.wav", sm["e3_18"]["start"] + 1.4, 0.38)

    # 5-hat pop stack!
    h5_st = sm["e3_19"]["start"] + 2.6
    for k in range(5):
        put_file(SUITE_SFX, "pop.wav", h5_st + k * 0.22, 0.42)

    put_file(SUITE_SFX, "snap.wav", sm["e3_20"]["start"] + 0.3, 0.38)
    put_file(SUITE_SFX, "whoosh-3.wav", sm["e3_20"]["start"] + 3.4, 0.46)
    put_file(SUITE_SFX, "camera.wav", sm["e3_21"]["start"] + 1.2, 0.36)

    # Enforce true zero digital silence in drop window across ALL buses!
    sfx_bus[d0:d1] = 0.0
    vo[d0:d1] = 0.0

    mix = vo * 1.15 + bgm_bus + sfx_bus
    mix = np.tanh(mix * 1.04) * 0.92
    with wave.open(RAW_MIX, "wb") as wf:
        wf.setparams((2, 2, SR, n_samples, "NONE", "NONE"))
        wf.writeframes(np.clip(mix * 32767.0, -32767, 32767).astype("<i2").tobytes())

    subprocess.run([
        FFMPEG, "-loglevel", "error", "-y", "-i", RAW_MIX,
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
        "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2",
        OUT_MIX,
    ], check=True)

    # Re-zero exact silence window after loudnorm so silence drop stays dead silent!
    final = load_wav(OUT_MIX)
    final[d0:d1] = 0.0
    with wave.open(OUT_MIX, "wb") as wf:
        wf.setparams((2, 2, SR, len(final), "NONE", "NONE"))
        wf.writeframes(np.clip(final * 32767.0, -32767, 32767).astype("<i2").tobytes())
    print(f"[OK] Episode 3 master audio mix: {OUT_MIX} ({dur:.2f}s, -14 LUFS, zeroed drop {drop_s0:.2f}..{drop_s1:.2f}s)")


if __name__ == "__main__":
    main()
