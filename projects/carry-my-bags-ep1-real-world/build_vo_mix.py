#!/usr/bin/env python3
"""
3-Bus Studio Audio Engine, Locked Channel Voiceover & Active-Word Karaoke
Generator for 'Carry My Bags — Episode 1: The E-Rank System & The Real World'.

Matches the exact broadcast vocal chain and 3-bus architecture of carry-my-bags-ep1/ep2:
  1. Bus 1 (VO_SIG): Locked channel voice en-US-AndrewMultilingualNeural (+16% rate, +38Hz pitch),
     EXACTLY resampled to 48 kHz stereo BEFORE the 1.09x sparkle pitch lift
     (aresample=48000 -> asetrate=48000*1.09 -> aresample=48000 -> atempo=0.91743119),
     slot-locked to blender/Timing.json so every sentence and karaoke word stays frame-locked.
  2. Bus 2 (BGM_BED): Orchestral/acoustic stems (soft_synth, uneasy_strings, lonely_piano,
     bamboo_flute, epic_heroic, riser) — ONLY BGM is sidechain-ducked under VO_SIG!
  3. Bus 3 (SFX_BUS): UNDUCKED studio foley & frame-exact animation SFX synced directly to
     the exact Blender keyframes in blender/timeline.mjs (water drips, Awakening Crystal
     gold spark, 80 kg pack slam, muddy footsteps, campfire, cloth blade-wipes, metallic coin
     toss & scatter, strap snap, rolling steel canteen, camera flash, capsule lid slam,
     Mount Hua Qi resonance, 11:47 clock tick, pneumatic lid hiss, 2-frame golden eyes boom,
     and HUD glass shatter).
  4. Mastering: -14 LUFS / -1.65 dBTP (leaving AAC inter-sample headroom <= -1.0 dBTP) with
     sample-accurate 0.000000 RMS enforcement across all 3 silence drops AFTER mastering.
"""

import argparse
import asyncio
import hashlib
import json
import math
import os
import re
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

SR = 48000
CH = 2

# Permanently ban legacy corrupted Wikimedia SFX clips
BANNED_SFX = {
    "stone_impact.mp3", "metal_scrape.mp3", "rubble_crash.mp3", "coins_clink.mp3",
    "wind_chime.mp3", "whispers.mp3", "camera_shutter.mp3", "cave_drip.mp3",
    "battle_crowd.mp3", "gasp.mp3",
}

IMPACT_WORDS = {
    "TRASH", "BAGS", "REVOKED", "UNMEASURABLE", "ERROR", "LOCKED", "TWELVE",
    "FORTY", "POWER", "GOLDEN", "STRAY", "DOG", "NEVER", "WOKE", "PACK",
    "MULE", "INK", "QI", "SYSTEM", "CRIMSON", "KING", "CONTRACT", "BLAZING",
    "QUEST", "LOGOUT", "REWARD", "NEON", "BLUE", "GRIND", "GRINDER", "SHOCK",
    "BLAZED", "PART", "TWO", "WORLD", "MOUNT", "HUA", "QUESTION", "MARKS",
}


def clean_alnum(s):
    return re.sub(r"[^a-z0-9']+", "", (s or "").lower())


def fmt_srt_time(sec):
    ms = max(0, int(round(sec * 1000)))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def fmt_ass_time(sec):
    cs = max(0, int(round(sec * 100)))
    h, cs = divmod(cs, 360000)
    m, cs = divmod(cs, 6000)
    s, cs = divmod(cs, 100)
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def ass_escape(text):
    return (text or "").replace("\\", "\\\\").replace("{", "\\{").replace("}", "\\}")


def write_wav(path, pcm_i16):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(CH)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm_i16.astype("<i2").tobytes())


def decode_audio(path, filter_str=None):
    cmd = ["ffmpeg", "-nostdin", "-v", "error", "-i", str(path)]
    if filter_str:
        cmd += ["-af", filter_str]
    cmd += ["-f", "s16le", "-ar", str(SR), "-ac", str(CH), "-"]
    raw = subprocess.check_output(cmd)
    return np.frombuffer(raw, dtype="<i2").copy().reshape(-1, CH)


def energy_bounds(pcm_i16, thresh_db=-42.0, win_s=0.01):
    n = len(pcm_i16)
    if n == 0:
        return 0, 0
    win = max(1, int(SR * win_s))
    thr = (10.0 ** (thresh_db / 20.0)) * 32767.0
    mono = np.abs(pcm_i16.astype(np.float32)).mean(axis=1)
    first = 0
    for i in range(0, n, win):
        if mono[i : i + win].mean() >= thr:
            first = max(0, i - int(SR * 0.012))
            break
    last = n
    for i in range(n - win, -1, -win):
        if mono[i : i + win].mean() >= thr:
            last = min(n, i + win + int(SR * 0.022))
            break
    if last <= first:
        return 0, n
    return first, last


# ---------------------------------------------------------------------------
# Clean 48 kHz Tactile Micro-Foley Generator (Replaces repetitive ping.mp3!)
# ---------------------------------------------------------------------------
def build_tactile_foley(foley_dir):
    foley_dir = Path(foley_dir)
    foley_dir.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(42)

    def save_mono(name, sig):
        peak = float(np.abs(sig).max()) if len(sig) else 1.0
        if peak > 1e-6:
            sig = sig * (0.90 / peak)
        st = np.stack([sig, sig], axis=1)
        p = foley_dir / name
        write_wav(p, np.clip(st * 32767.0, -32767, 32767).astype("<i2"))
        return str(p)

    # 1. Realistic water drip into tin bucket (upward-chirping bubble resonance)
    t = np.arange(int(SR * 0.14)) / SR
    f_drip = 640.0 + 1350.0 * (1.0 - np.exp(-t * 38.0))
    phase = 2.0 * np.pi * np.cumsum(f_drip) / SR
    drip = np.sin(phase) * np.exp(-t * 36.0) * np.minimum(1.0, t / 0.003)
    tin = 0.22 * np.sin(2 * np.pi * 1180 * t) * np.exp(-t * 24.0)
    save_mono("water_drip.wav", drip + tin)

    # 2. Crisp leather bootlace pull / cloth cinch
    t = np.arange(int(SR * 0.24)) / SR
    n = rng.standard_normal(len(t))
    # Band-shape via difference + moving average
    bp = np.diff(n, prepend=0)
    k = np.ones(14) / 14.0
    cloth = np.convolve(bp, k, mode="same") * np.sin(np.pi * t / 0.24) ** 1.4
    save_mono("cloth_pull.wav", cloth)

    # 3. Rhythmic cloth wiping steel blade (soft airy scrape)
    t = np.arange(int(SR * 0.30)) / SR
    n = rng.standard_normal(len(t))
    k = np.ones(10) / 10.0
    wipe = np.convolve(np.diff(n, prepend=0), k, mode="same")
    ring = 0.08 * np.sin(2 * np.pi * 2450 * t) * np.exp(-((t - 0.12) / 0.07) ** 2)
    env = np.sin(np.pi * t / 0.30) ** 1.3
    save_mono("blade_wipe.wav", wipe * env + ring)

    # 4. Single metallic copper coin drop on stone (two quick micro-bounces)
    t = np.arange(int(SR * 0.45)) / SR
    coin = np.zeros_like(t)
    for hit_t, amp in [(0.0, 1.0), (0.145, 0.46), (0.225, 0.20)]:
        m = t >= hit_t
        dt = t[m] - hit_t
        modes = (
            np.sin(2 * np.pi * 4120 * dt) * np.exp(-dt * 18.0)
            + 0.72 * np.sin(2 * np.pi * 6380 * dt) * np.exp(-dt * 24.0)
            + 0.45 * np.sin(2 * np.pi * 9140 * dt) * np.exp(-dt * 32.0)
        )
        coin[m] += amp * modes * np.minimum(1.0, dt / 0.001)
    save_mono("coin_drop.wav", coin)

    # 5. Cascading silver coins scattering across hard white guild tile
    t = np.arange(int(SR * 1.45)) / SR
    scat = np.zeros_like(t)
    hits = [0.0, 0.04, 0.09, 0.14, 0.19, 0.25, 0.31, 0.38, 0.46, 0.54, 0.63, 0.74, 0.86, 1.00, 1.16]
    for idx, ht in enumerate(hits):
        m = t >= ht
        dt = t[m] - ht
        f0 = 3700.0 + (idx % 5) * 430.0
        amp = (0.95 - 0.55 * (ht / 1.25)) * (0.75 + 0.25 * ((idx * 7) % 3) / 2.0)
        sig = (
            np.sin(2 * np.pi * f0 * dt) * np.exp(-dt * 19.0)
            + 0.65 * np.sin(2 * np.pi * (f0 * 1.54) * dt) * np.exp(-dt * 26.0)
            + 0.35 * np.sin(2 * np.pi * (f0 * 2.27) * dt) * np.exp(-dt * 34.0)
        )
        scat[m] += amp * sig * np.minimum(1.0, dt / 0.001)
    save_mono("coin_scatter.wav", scat)

    # 6. Sharp leather strap snap (tight fibrous crack + tear)
    t = np.arange(int(SR * 0.22)) / SR
    n = rng.standard_normal(len(t))
    snap = n * np.exp(-t * 48.0) * 0.9 + np.sin(2 * np.pi * 165 * t) * np.exp(-t * 32.0) * 0.6
    tear = np.convolve(np.diff(n, prepend=0), np.ones(8) / 8.0, mode="same") * np.exp(-((t - 0.04) / 0.04) ** 2) * 0.5
    save_mono("strap_snap.wav", snap + tear)

    # 7. Hollow steel canteen clattering, rolling across tile & stopping against shoe (1.72s)
    t = np.arange(int(SR * 1.78)) / SR
    cant = np.zeros_like(t)
    # Initial bounce impacts (89.68 -> 90.40) + rolling rattle + soft leather stop at 1.66s
    bounces = [(0.0, 1.0), (0.24, 0.65), (0.44, 0.42), (0.62, 0.28), (0.82, 0.20), (1.04, 0.16), (1.28, 0.13), (1.52, 0.10)]
    for ht, amp in bounces:
        m = t >= ht
        dt = t[m] - ht
        hollow = (
            np.sin(2 * np.pi * 685 * dt) * np.exp(-dt * 16.0)
            + 0.65 * np.sin(2 * np.pi * 1240 * dt) * np.exp(-dt * 22.0)
            + 0.42 * np.sin(2 * np.pi * 2390 * dt) * np.exp(-dt * 30.0)
            + 0.20 * rng.standard_normal(len(dt)) * np.exp(-dt * 65.0)
        )
        cant[m] += amp * hollow
    # Dull leather shoe stop thud at 1.66s
    m_stop = t >= 1.66
    dt_s = t[m_stop] - 1.66
    cant[m_stop] += 0.55 * (np.sin(2 * np.pi * 210 * dt_s) * np.exp(-dt_s * 34.0) + 0.35 * np.sin(2 * np.pi * 790 * dt_s) * np.exp(-dt_s * 42.0))
    save_mono("canteen_roll.wav", cant)

    # 8. Crisp mechanical wall clock tick (short wood/metal escapement click)
    t = np.arange(int(SR * 0.09)) / SR
    tick = (
        0.85 * np.sin(2 * np.pi * 1850 * t) * np.exp(-t * 140.0)
        + 0.55 * np.sin(2 * np.pi * 3650 * t) * np.exp(-t * 190.0)
        + 0.45 * rng.standard_normal(len(t)) * np.exp(-t * 220.0)
    )
    save_mono("clock_tick.wav", tick)

    # 9. Pneumatic hydraulic capsule hiss (smooth cold-mist release, 1.45s)
    t = np.arange(int(SR * 1.45)) / SR
    n = rng.standard_normal(len(t))
    # Smooth pink-ish filtered air hiss
    air = np.convolve(np.diff(n, prepend=0), np.ones(6) / 6.0, mode="same")
    env = np.minimum(1.0, t / 0.06) * np.exp(-t * 2.1)
    tone = 0.06 * np.sin(2 * np.pi * (420 - 110 * t) * t) * np.exp(-t * 3.0)
    save_mono("air_hiss.wav", air * env + tone)

    # 10. Harmonic golden Mount Hua Qi resonance hum (warm crystalline chord, 3.2s)
    t = np.arange(int(SR * 3.2)) / SR
    env = np.minimum(1.0, t / 0.35) * np.minimum(1.0, (3.2 - t) / 0.70)
    trem = 0.88 + 0.12 * np.sin(2 * np.pi * 2.4 * t)
    qi = (
        0.55 * np.sin(2 * np.pi * 146.83 * t)
        + 0.38 * np.sin(2 * np.pi * 220.0 * t)
        + 0.28 * np.sin(2 * np.pi * 293.66 * t)
        + 0.18 * np.sin(2 * np.pi * 440.0 * t)
        + 0.10 * np.sin(2 * np.pi * 587.33 * t)
    ) * env * trem
    save_mono("qi_pulse.wav", qi)

    # 11. Dimensional Portal Opening Rift Tear (deep sub tear + rising vortex resonance + plasma crackle, 2.35s)
    t = np.arange(int(SR * 2.35)) / SR
    sub_f = 98.0 * np.exp(-t * 1.15) + 34.0
    sub_ph = 2.0 * np.pi * np.cumsum(sub_f) / SR
    sub_tear = np.sin(sub_ph) * np.minimum(1.0, t / 0.04) * np.exp(-t * 1.35)
    swirl_f = 180.0 + 520.0 * (1.0 - np.exp(-t * 1.6))
    swirl_ph = 2.0 * np.pi * np.cumsum(swirl_f) / SR
    vortex = (0.42 * np.sin(swirl_ph) + 0.24 * np.sin(swirl_ph * 1.5)) * np.sin(np.pi * np.minimum(1.0, t / 2.25)) ** 1.1
    n = rng.standard_normal(len(t))
    whoosh_air = np.convolve(np.diff(n, prepend=0), np.ones(18) / 18.0, mode="same")
    whoosh_air *= np.minimum(1.0, t / 0.18) * np.exp(-t * 1.2) * 1.3
    crackle = (np.abs(n) > 2.8).astype(np.float32) * n * np.exp(-t * 2.2) * 0.45
    save_mono("portal_open.wav", sub_tear * 0.95 + vortex * 0.60 + whoosh_air + crackle)

    # 12. Pure Quartz Crystal Shimmer Cascade (sparkling bell harmonics, 1.35s)
    t = np.arange(int(SR * 1.35)) / SR
    crys = np.zeros_like(t)
    notes = [(0.00, 1567.98, 0.72), (0.07, 2093.00, 0.85), (0.14, 2637.02, 0.92), (0.22, 3135.96, 0.80), (0.31, 4186.01, 0.65)]
    for st_n, freq, amp in notes:
        m = t >= st_n
        dt = t[m] - st_n
        bell = (
            np.sin(2 * np.pi * freq * dt) * np.exp(-dt * 4.2)
            + 0.45 * np.sin(2 * np.pi * (freq * 2.003) * dt) * np.exp(-dt * 7.5)
            + 0.22 * np.sin(2 * np.pi * (freq * 2.996) * dt) * np.exp(-dt * 11.0)
        )
        crys[m] += amp * bell * np.minimum(1.0, dt / 0.003)
    save_mono("crystal_shimmer.wav", crys)

    # 13. Ethereal Awakening Crystal Resonance Drone (4.0s loopable aura)
    t = np.arange(int(SR * 4.0)) / SR
    env = np.minimum(1.0, t / 0.35) * np.minimum(1.0, (4.0 - t) / 0.45)
    shim = 0.82 + 0.18 * np.sin(2 * np.pi * 3.2 * t)
    chum = (
        0.48 * np.sin(2 * np.pi * 293.66 * t)
        + 0.36 * np.sin(2 * np.pi * 440.0 * t)
        + 0.28 * np.sin(2 * np.pi * 587.33 * t)
        + 0.16 * np.sin(2 * np.pi * 880.0 * t)
        + 0.12 * np.sin(2 * np.pi * 1318.5 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 1.5 * t))
    ) * env * shim
    save_mono("crystal_hum.wav", chum)

    # 14. Crisp Metallic Coin Jingle / Pocket Clink & Payout Chime (0.85s)
    t = np.arange(int(SR * 0.85)) / SR
    jng = np.zeros_like(t)
    for ht, f0, amp in [(0.00, 4420.0, 0.90), (0.075, 5180.0, 0.78), (0.16, 4860.0, 0.62), (0.28, 5620.0, 0.48), (0.42, 4950.0, 0.34)]:
        m = t >= ht
        dt = t[m] - ht
        clink = (
            np.sin(2 * np.pi * f0 * dt) * np.exp(-dt * 15.0)
            + 0.62 * np.sin(2 * np.pi * (f0 * 1.48) * dt) * np.exp(-dt * 21.0)
            + 0.38 * np.sin(2 * np.pi * (f0 * 2.19) * dt) * np.exp(-dt * 28.0)
        )
        jng[m] += amp * clink * np.minimum(1.0, dt / 0.001)
    save_mono("coin_jingle.wav", jng)

    # 15. Futuristic Holographic Credit Tally Ticks (+48,000 CR climb, 1.15s)
    t = np.arange(int(SR * 1.15)) / SR
    ctk = np.zeros_like(t)
    for i in range(14):
        ht = i * 0.072
        m = t >= ht
        dt = t[m] - ht
        f0 = 1480.0 + i * 115.0
        ctk[m] += (0.55 + 0.03 * i) * np.sin(2 * np.pi * f0 * dt) * np.exp(-dt * 68.0) * np.minimum(1.0, dt / 0.001)
    save_mono("counter_tick.wav", ctk)

    # 16. Sleek Holographic Rank Card Materialize Swoosh + Lock Chime (0.38s)
    t = np.arange(int(SR * 0.38)) / SR
    f_sw = 520.0 + 1650.0 * (1.0 - np.exp(-t * 14.0))
    sw = np.sin(2 * np.pi * np.cumsum(f_sw) / SR) * np.minimum(1.0, t / 0.02) * np.exp(-t * 12.0) * 0.65
    lock = np.sin(2 * np.pi * 2349.3 * t) * np.exp(-((t - 0.08) / 0.09) ** 2) * 0.45
    n = rng.standard_normal(len(t))
    air = np.convolve(np.diff(n, prepend=0), np.ones(8) / 8.0, mode="same") * np.exp(-t * 18.0) * 0.45
    save_mono("holo_pop.wav", sw + lock + air)

    # 17. Crisp Boot Tap on Polished Guild Hall Marble Tile (0.16s)
    t = np.arange(int(SR * 0.16)) / SR
    n = rng.standard_normal(len(t))
    step = (
        0.75 * np.sin(2 * np.pi * 195 * t) * np.exp(-t * 48.0)
        + 0.55 * np.sin(2 * np.pi * 880 * t) * np.exp(-t * 72.0)
        + 0.48 * n * np.exp(-t * 85.0)
    )
    save_mono("marble_step.wav", step)

    # 18. Deep Resonant Mount Hua Bronze Temple Bell (2.8s)
    t = np.arange(int(SR * 2.8)) / SR
    bell = (
        0.65 * np.sin(2 * np.pi * 196.0 * t) * np.exp(-t * 1.15)
        + 0.42 * np.sin(2 * np.pi * 392.4 * t) * np.exp(-t * 1.75)
        + 0.28 * np.sin(2 * np.pi * 587.8 * t) * np.exp(-t * 2.40)
        + 0.18 * np.sin(2 * np.pi * 932.3 * t) * np.exp(-t * 3.80)
    ) * np.minimum(1.0, t / 0.006)
    save_mono("temple_bell.wav", bell)

    # 19. Mystical Vibrating Mount Hua Sword Steel Resonance Hum (2.6s)
    t = np.arange(int(SR * 2.6)) / SR
    env = np.minimum(1.0, t / 0.22) * np.minimum(1.0, (2.6 - t) / 0.35)
    trem = 0.78 + 0.22 * np.sin(2 * np.pi * 14.0 * t)
    sw = (
        0.55 * np.sin(2 * np.pi * 440.0 * t)
        + 0.40 * np.sin(2 * np.pi * 659.25 * t)
        + 0.30 * np.sin(2 * np.pi * 1318.5 * t)
        + 0.20 * np.sin(2 * np.pi * 1760.0 * t)
    ) * env * trem
    save_mono("sword_hum.wav", sw)

    return foley_dir


async def synth_all_segments(segments, voice, default_rate, default_pitch, cache_dir):
    import edge_tts

    cache_dir.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(3)

    async def synth_one(seg):
        text = (seg.get("text") or "").strip()
        if not text:
            return seg["id"], None, []
        rate = seg.get("rate") or default_rate
        pitch = seg.get("pitch") or default_pitch
        key = hashlib.sha1(f"{voice}|{rate}|{pitch}|{text}".encode()).hexdigest()[:16]
        mp3 = cache_dir / f"{seg['id']}-{key}.mp3"
        meta = cache_dir / f"{seg['id']}-{key}.json"
        if mp3.exists() and meta.exists() and mp3.stat().st_size > 400:
            return seg["id"], mp3, json.loads(meta.read_text(encoding="utf-8"))
        async with sem:
            last_err = None
            for attempt in range(5):
                try:
                    comm = edge_tts.Communicate(
                        text, voice, rate=rate, pitch=pitch, boundary="WordBoundary"
                    )
                    words = []
                    with open(mp3, "wb") as f:
                        async for chunk in comm.stream():
                            if chunk["type"] == "audio":
                                f.write(chunk["data"])
                            elif chunk["type"] == "WordBoundary":
                                st = chunk["offset"] / 1e7
                                words.append(
                                    {
                                        "text": chunk["text"],
                                        "start": st,
                                        "end": st + chunk["duration"] / 1e7,
                                    }
                                )
                    if not words or mp3.stat().st_size < 400:
                        raise RuntimeError("empty TTS output")
                    meta.write_text(json.dumps(words, indent=2), encoding="utf-8")
                    print(f"  [tts] {seg['id']}: {len(words)} words", flush=True)
                    return seg["id"], mp3, words
                except Exception as exc:
                    last_err = exc
                    await asyncio.sleep(2.0 * (attempt + 1))
            raise RuntimeError(f"Edge TTS failed for {seg['id']}: {last_err}")

    results = await asyncio.gather(*(synth_one(s) for s in segments))
    return {sid: (mp3, words) for sid, mp3, words in results}


def attach_punctuation(words, text):
    # Split em-dash compounds ("world—high" -> "world—", "high") so WordBoundary never duplicates the second word!
    toks = [t for t in re.split(r"\s+", (text or "").replace("—", "— ")) if t]
    ci = 0
    out = []
    for w in words:
        raw = (w.get("text") or "").strip()
        kw = clean_alnum(raw)
        disp = raw
        if ci < len(toks):
            for j in range(ci, min(len(toks), ci + 4)):
                kt = clean_alnum(toks[j])
                if kt == kw or (kw and kw in kt):
                    disp = toks[j]
                    ci = j + 1
                    break
        w2 = dict(w)
        w2["display"] = disp
        out.append(w2)
    return out


def build_karaoke_chunks(words, silence_windows):
    chunks = []
    cur = []

    def flush():
        nonlocal cur
        if not cur:
            return
        st = cur[0]["start"]
        en = cur[-1]["end"]
        for sa, sb in silence_windows:
            if en > sa and st < sa:
                en = max(st + 0.08, sa - 0.03)
        chunks.append({"start": st, "end": en, "words": cur})
        cur = []

    for w in words:
        if cur:
            prev = cur[-1]
            same_seg = prev["seg"] == w["seg"]
            gap = w["start"] - prev["end"]
            cur_chars = sum(len(x["display"]) for x in cur) + len(cur)
            ends_sentence = prev["display"].endswith((".", "!", "?", "—", ":"))
            if (
                not same_seg
                or gap > 0.35
                or len(cur) >= 3
                or (cur_chars + len(w["display"]) > 22 and len(cur) >= 2)
                or ends_sentence
            ):
                flush()
        cur.append(w)
    flush()
    return chunks


def write_srt(chunks, srt_path):
    srt_path.parent.mkdir(parents=True, exist_ok=True)
    lines = []
    for idx, ch in enumerate(chunks, 1):
        txt = " ".join(w["display"] for w in ch["words"])
        lines.append(f"{idx}\n{fmt_srt_time(ch['start'])} --> {fmt_srt_time(ch['end'])}\n{txt}\n")
    srt_path.write_text("\n".join(lines), encoding="utf-8")


def write_karaoke_ass(chunks, ass_path):
    ass_path.parent.mkdir(parents=True, exist_ok=True)
    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Karaoke,Lilita One,66,&H00FFFFFF,&H004DE1FF,&H000D0807,&HAA000000,0,0,0,0,100,100,1,0,1,7,4,2,78,78,320,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    events = []
    for ch in chunks:
        ws = ch["words"]
        total_chars = sum(len(w["display"]) for w in ws) + max(0, len(ws) - 1)
        scale_fit = min(100, int(100 * (21.0 / max(21.0, total_chars))))
        for i, w in enumerate(ws):
            st = w["start"]
            en = ws[i + 1]["start"] if i + 1 < len(ws) else ch["end"]
            if en <= st + 0.02:
                en = st + 0.04
            parts = []
            for j, tok in enumerate(ws):
                upper = tok["display"].upper()
                esc = ass_escape(upper)
                if j == i:
                    is_imp = clean_alnum(upper).upper() in IMPACT_WORDS
                    col = "&H006442FF&" if is_imp else "&H004DE1FF&"
                    pop = min(114, scale_fit + (10 if is_imp else 6))
                    parts.append(
                        f"{{\\c{col}\\fscx{pop}\\fscy{pop}}}{esc}{{\\c&H00FFFFFF&\\fscx{scale_fit}\\fscy{scale_fit}}}"
                    )
                else:
                    parts.append(f"{{\\c&H00FFFFFF&\\fscx{scale_fit}\\fscy{scale_fit}}}{esc}")
            text_line = " ".join(parts)
            events.append(f"Dialogue: 0,{fmt_ass_time(st)},{fmt_ass_time(en)},Karaoke,,0,0,0,,{text_line}")
    ass_path.write_text(header + "\n".join(events) + "\n", encoding="utf-8")


def render_track_bus(cues, total_dur, out_wav, label):
    valid = []
    for c in cues:
        fpath, start_s, dur_s, vol, fi, fo, loop_it, trim_s = c
        if not fpath or not Path(fpath).exists() or dur_s <= 0.02:
            continue
        assert Path(fpath).name not in BANNED_SFX, f"Banned SFX: {fpath}"
        valid.append((str(fpath), float(start_s), float(dur_s), float(vol), float(fi), float(fo), bool(loop_it), float(trim_s)))

    total_samples = int(round(total_dur * SR))
    canvas = np.zeros((total_samples, CH), dtype=np.float32)
    decode_cache = {}

    for fpath, start_s, dur_s, vol, fi, fo, loop_it, trim_s in valid:
        if fpath not in decode_cache:
            decode_cache[fpath] = decode_audio(fpath).astype(np.float32)
        src = decode_cache[fpath]
        if len(src) == 0:
            continue
        s0 = max(0, int(round(trim_s * SR)))
        if s0 >= len(src):
            s0 = 0
        need = int(round(min(dur_s, max(0.03, total_dur - start_s)) * SR))
        if need <= 0:
            continue
        tail = src[s0:]
        if loop_it and len(tail) < need:
            reps = (need // max(1, len(src))) + 2
            seg = np.concatenate([tail] + [src] * reps, axis=0)[:need].copy()
        else:
            seg = tail[:need].copy()
        n = len(seg)
        if n == 0:
            continue
        if fi > 0.004:
            fn = min(int(round(fi * SR)), max(1, int(n * 0.45)))
            seg[:fn] *= np.linspace(0.0, 1.0, fn, dtype=np.float32)[:, None]
        if fo > 0.004:
            fn = min(int(round(fo * SR)), max(1, int(n * 0.45)))
            seg[-fn:] *= np.linspace(1.0, 0.0, fn, dtype=np.float32)[:, None]
        seg *= vol
        pos0 = max(0, int(round(start_s * SR)))
        pos1 = min(total_samples, pos0 + n)
        if pos1 > pos0:
            canvas[pos0:pos1] += seg[: pos1 - pos0]

    write_wav(out_wav, np.clip(canvas, -32767.0, 32767.0).astype("<i2"))
    print(f"  [{label}] Mixed {len(valid)} clean studio cues (sample-accurate 48 kHz) -> {Path(out_wav).name}", flush=True)


def main():
    ap = argparse.ArgumentParser(description="Build 3-bus studio VO + ducked BGM + frame-exact SFX mix")
    ap.add_argument("--timing", required=True, help="Path to blender/Timing.json")
    ap.add_argument("--bed", default="", help="Optional legacy Review.flac fallback (unused when 3-bus stems present)")
    ap.add_argument("--out-dir", required=True, help="Output directory for master-mix.wav & vo-words.json")
    ap.add_argument("--srt-out", required=True, help="Output SRT path")
    ap.add_argument("--ass-out", required=True, help="Output ASS karaoke path")
    ap.add_argument("--voice", default="en-US-AndrewMultilingualNeural")
    ap.add_argument("--rate", default="+16%")
    ap.add_argument("--pitch", default="+38Hz")
    ap.add_argument("--skip-tts", action="store_true", help="Build BGM + SFX buses only (no TTS)")
    args = ap.parse_args()

    timing_path = Path(args.timing).resolve()
    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    cache_dir = out_dir / ".tts-cache"
    foley_dir = out_dir / ".tactile-foley"

    repo = Path(__file__).resolve().parent.parent.parent
    bgm_dir = repo / "projects" / "carry-my-bags-ep1" / "assets" / "bgm"
    sfx_dir = repo / "projects" / "carry-my-bags-ep1" / "assets" / "sfx"
    ui_sfx_dir = repo / ".agents" / "skills" / "media-use" / "audio" / "assets" / "sfx"

    def bgm(name):
        p = bgm_dir / name
        return str(p) if p.exists() else None

    def sfx(name):
        assert name not in BANNED_SFX, f"Banned SFX: {name}"
        for d in (sfx_dir, ui_sfx_dir, foley_dir):
            p = d / name
            if p.exists() and p.stat().st_size > 200:
                return str(p)
        return None

    timing = json.loads(timing_path.read_text(encoding="utf-8"))
    duration = float(timing["duration"])
    total_samples = int(round(duration * SR))
    segments = timing["script"]
    silence_windows = [
        (float(s["start"]), float(s["end"]))
        for s in segments
        if s.get("silence") or s.get("silence_drop")
    ]

    print("[0/4] Generating crisp 48 kHz tactile micro-foley WAVs...", flush=True)
    build_tactile_foley(foley_dir)

    # -----------------------------------------------------------------------
    # [1/4] BUS 1: LOCKED SIGNATURE VOICEOVER (TRUE 48 kHz BEFORE 1.09x LIFT!)
    # -----------------------------------------------------------------------
    vo_wav = out_dir / "vo-signature.wav"
    all_words = []
    seg_report = []

    if args.skip_tts:
        write_wav(vo_wav, np.zeros((total_samples, CH), dtype="<i2"))
    else:
        print(f"[1/4] Synthesizing {sum(1 for s in segments if (s.get('text') or '').strip())} segments (true 48 kHz +16%/+38Hz/1.09x)...", flush=True)
        synthed = asyncio.run(synth_all_segments(segments, args.voice, args.rate, args.pitch, cache_dir))
        vo_canvas = np.zeros((total_samples, CH), dtype=np.float32)

        # CRITICAL: Resample 24kHz Edge TTS MP3 -> 48kHz stereo FIRST so asetrate=48000*1.09 is exact 1.09x pitch!
        base_chain = "aresample=48000,aformat=channel_layouts=stereo,asetrate=48000*1.09,aresample=48000"

        for idx, seg in enumerate(segments):
            text = (seg.get("text") or "").strip()
            if not text:
                continue
            mp3, raw_words = synthed[seg["id"]]
            s_start = float(seg["start"])
            s_end = float(seg["end"])
            next_is_silence = idx + 1 < len(segments) and bool(
                segments[idx + 1].get("silence") or segments[idx + 1].get("silence_drop")
            )
            guard = 0.08 if (next_is_silence or idx == len(segments) - 1) else min(0.24, float(seg.get("pause", 0.35)) * 0.55)
            max_slot = max(0.40, (s_end - s_start) - guard)

            # Natural 1.00x speed with exact 1.09x sparkle pitch
            pcm = decode_audio(mp3, f"{base_chain},atempo=0.91743119")
            a, b = energy_bounds(pcm)
            lead_s = a / SR
            trimmed = pcm[a:b]
            dur_s = len(trimmed) / SR

            tempo = 1.0
            if dur_s > max_slot:
                tempo = min(1.24, (dur_s / max_slot) * 1.01)
                eff_atempo = 0.91743119 * tempo
                pcm2 = decode_audio(mp3, f"{base_chain},atempo={eff_atempo:.6f}")
                a2, b2 = energy_bounds(pcm2)
                lead_s = a2 / SR
                trimmed = pcm2[a2:b2]
                dur_s = len(trimmed) / SR

            max_samp = int(round(max_slot * SR))
            if len(trimmed) > max_samp:
                trimmed = trimmed[:max_samp].copy()
                fade = min(400, len(trimmed))
                trimmed[-fade:] = (trimmed[-fade:].astype(np.float32) * np.linspace(1.0, 0.0, fade)[:, None]).astype("<i2")
                dur_s = len(trimmed) / SR

            # Slight natural offset on final line so it lands cleanly after the 164.80s Master Tom shock cut
            offset_in_slot = 0.14 if seg["id"] == "rw_s15_end" else 0.0
            pos0 = int(round((s_start + offset_in_slot) * SR))
            pos1 = min(total_samples, pos0 + len(trimmed))
            if pos1 > pos0:
                vo_canvas[pos0:pos1] += trimmed[: pos1 - pos0].astype(np.float32)

            enriched = attach_punctuation(raw_words, text)
            for w in enriched:
                wst = max(0.0, (w["start"] / tempo) - lead_s)
                wen = max(wst + 0.05, (w["end"] / tempo) - lead_s)
                abs_st = min(s_start + offset_in_slot + max_slot - 0.05, s_start + offset_in_slot + wst)
                abs_en = min(s_start + offset_in_slot + max_slot, s_start + offset_in_slot + wen)
                all_words.append(
                    {
                        "text": w["text"],
                        "display": w["display"],
                        "start": round(abs_st, 3),
                        "end": round(abs_en, 3),
                        "seg": seg["id"],
                    }
                )
            seg_report.append(
                {"id": seg["id"], "start": s_start, "end": s_end, "speech_dur": round(dur_s, 3), "tempo": round(tempo, 3)}
            )
            print(f"  [slot] {seg['id']:16s} {s_start:6.2f}-{s_end:6.2f}s (slot={s_end-s_start:5.2f}s | speech={dur_s:5.2f}s | tempo={tempo:.3f}x)", flush=True)

        write_wav(vo_wav, np.clip(vo_canvas, -32767, 32767).astype("<i2"))

    # -----------------------------------------------------------------------
    # [2/4] BUS 2: ORCHESTRAL / ACOUSTIC BGM BED (SIDECHAIN-DUCKED UNDER VO)
    # -----------------------------------------------------------------------
    print("[2/4] Building BGM bed matching carry-my-bags-ep1/ep2 channel balance...", flush=True)
    bgm_wav = out_dir / "bgm-bed.wav"
    bgm_cues = [
        # Act I: City Gate + Awakening Crystal + Porter Law (0.00 -> 32.10)
        (bgm("soft_synth.mp3"),     0.00, 14.50, 0.21, 0.20, 1.40, True, 0.0),
        (bgm("uneasy_strings.mp3"), 12.60, 19.90, 0.21, 1.20, 1.10, True, 0.0),
        # Act II: 5:30 AM Room -> Guild Hall -> 80kg Pack -> Campfire -> Payout (32.10 -> 84.95)
        (bgm("lonely_piano.mp3"),   31.60, 18.80, 0.23, 0.90, 1.10, True, 0.0),
        (bgm("uneasy_strings.mp3"), 49.40, 28.40, 0.21, 0.90, 1.10, True, 0.0),
        (bgm("lonely_piano.mp3"),   76.80, 9.20,  0.22, 0.80, 0.90, True, 0.0),
        # Act III: Snapped Strap & Public Firing -> Rainy Alley -> Capsule Slam Riser (84.95 -> 133.35)
        (bgm("uneasy_strings.mp3"), 85.00, 23.00, 0.23, 0.70, 1.20, True, 0.0),
        (bgm("lonely_piano.mp3"),   107.20, 20.60, 0.23, 0.90, 1.20, True, 0.0),
        (bgm("soft_synth.mp3"),     126.50, 6.83, 0.22, 0.50, 0.05, True, 0.0),
        (sfx("riser.mp3"),          128.55, 4.78, 0.34, 0.45, 0.03, False, 2.0),
        # Act V-A: Mount Hua Crimson Silk Sleep & Master Tom (134.00 -> 149.45)
        (bgm("bamboo_flute.mp3"),   134.02, 15.40, 0.25, 0.45, 0.10, True, 0.0),
        # Act V-B: Mount Hua Pavilion Plum Blossoms & Ancient Sword Hum -> Silence #3 (150.00 -> 156.28)
        (bgm("bamboo_flute.mp3"),   150.02, 6.24, 0.26, 0.20, 0.08, True, 4.5),
        # Act V-C: Blazing Golden Eyes & Rank Unmeasurable Climax (157.00 -> 173.50)
        (bgm("epic_heroic.mp3"),    157.02, 16.45, 0.32, 0.06, 1.40, True, 0.0),
    ]
    render_track_bus(bgm_cues, duration, bgm_wav, "BGM")

    # -----------------------------------------------------------------------
    # [3/4] BUS 3: UNDUCKED FRAME-EXACT STUDIO FOLEY & SFX (SYNCED TO timeline.mjs!)
    # -----------------------------------------------------------------------
    print("[3/4] Placing frame-exact studio foley synced to Blender timeline.mjs...", flush=True)
    sfx_wav = out_dir / "sfx-bus.wav"
    sfx_cues = [
        # --- Sc 01 (0.00-12.90): Rainy Alley, Pure Cyan Portal Opening Rift Tear & Crystal Core Shimmers ---
        (sfx("alley_rain.mp3"),       0.00, 12.90, 0.26, 0.15, 0.45, True, 8.10),
        (sfx("portal_hum.mp3"),       0.20, 12.60, 0.22, 0.35, 0.50, True, 0.15),
        (sfx("holo_pop.wav"),         1.32,  0.38, 0.38, 0.005, 0.08, False, 0.0),   # subtle wrist glow raise
        (sfx("portal_open.wav"),      6.65,  2.35, 0.78, 0.01,  0.22, False, 0.0),   # Portal begins tearing open!
        (sfx("whoosh-cinematic.mp3"), 7.45,  2.15, 0.54, 0.08,  0.25, False, 1.50),  # 'blue gates tore open'
        (sfx("electric_spark.mp3"),   8.32,  0.42, 0.56, 0.005, 0.10, False, 0.0),   # Rift arc crackle on 'tore open'
        (sfx("crystal_shimmer.wav"),  9.92,  1.35, 0.64, 0.01,  0.20, False, 0.0),   # Monster core macro crystal shimmer!
        (sfx("chime.mp3"),           10.35,  0.90, 0.46, 0.01,  0.22, False, 0.0),   # Core crystalline ring
        (sfx("crystal_shimmer.wav"), 11.75,  1.10, 0.52, 0.01,  0.20, False, 0.0),   # 'priceless cores' sparkle!

        # --- Sc 02 (12.90-26.10): Awakening Crystal Hum, B-Rank Shimmer, Clue 1 Gold Spark (20.97) -> Grey Lock (22.60) ---
        (sfx("crystal_hum.wav"),     12.90, 12.60, 0.22, 0.35,  0.45, True, 0.0),    # Quartz hall crystalline hum
        (sfx("holo_pop.wav"),        15.20,  0.38, 0.58, 0.005, 0.08, False, 0.0),   # B-rank card materializes
        (sfx("crystal_shimmer.wav"), 15.25,  1.35, 0.72, 0.005, 0.22, False, 0.0),   # Radiant B-rank crystal chord!
        (sfx("sparkle.mp3"),         15.30,  1.20, 0.52, 0.01,  0.25, False, 0.0),
        (sfx("chime.mp3"),           15.35,  0.90, 0.46, 0.01,  0.20, False, 0.0),
        (sfx("electric_spark.mp3"),  20.97,  0.38, 0.72, 0.005, 0.08, False, 0.0),   # EXACT frame 629-631 gold vein!
        (sfx("crystal_shimmer.wav"), 20.97,  0.65, 0.68, 0.005, 0.14, False, 0.0),   # Gold crystal flash harmonic
        (sfx("holo_pop.wav"),        22.52,  0.38, 0.62, 0.005, 0.08, False, 0.0),   # FIRST REVEAL of RANK E card!
        (sfx("error.mp3"),           22.60,  0.72, 0.95, 0.005, 0.14, False, 0.52),  # RANK E POWER 12 LOCKED

        # --- Sc 03 (26.10-32.10): Rank Ladder Holo Sweep -> Empty Pack Shoulder Swing (30.31) ---
        (sfx("holo_pop.wav"),        26.15,  0.38, 0.56, 0.005, 0.08, False, 0.0),
        (sfx("crystal_shimmer.wav"), 26.35,  1.25, 0.46, 0.01,  0.25, False, 0.0),
        (sfx("whoosh-short.mp3"),    30.31,  0.45, 0.48, 0.005, 0.10, False, 0.105),
        (sfx("bag_thud.mp3"),        30.74,  0.48, 0.56, 0.005, 0.12, False, 0.01),

        # --- Sc 04 (32.10-40.10): 5:30 AM Leaky Room Drips (33.12, 34.14, 35.16) & Bootlaces (38.05) ---
        (sfx("alley_rain.mp3"),      32.10,  8.00, 0.16, 0.25,  0.35, True, 8.10),
        (sfx("water_drip.wav"),      33.12,  0.14, 0.56, 0.002, 0.02, False, 0.0),
        (sfx("water_drip.wav"),      34.14,  0.14, 0.56, 0.002, 0.02, False, 0.0),
        (sfx("water_drip.wav"),      35.16,  0.14, 0.52, 0.002, 0.02, False, 0.0),
        (sfx("cloth_pull.wav"),      38.05,  0.24, 0.55, 0.005, 0.04, False, 0.0),

        # --- Sc 05 (40.10-49.90): Guild Hall Marble Steps + VIP Green Scanner Arch (41.20) ---
        (sfx("marble_step.wav"),     40.55,  0.16, 0.42, 0.002, 0.02, False, 0.0),
        (sfx("marble_step.wav"),     41.05,  0.16, 0.42, 0.002, 0.02, False, 0.0),
        (sfx("notification.mp3"),    41.20,  0.85, 0.52, 0.01,  0.20, False, 0.0),
        (sfx("holo_pop.wav"),        41.35,  0.38, 0.44, 0.005, 0.08, False, 0.0),
        (sfx("marble_step.wav"),     41.60,  0.16, 0.40, 0.002, 0.02, False, 0.0),
        (sfx("marble_step.wav"),     42.15,  0.16, 0.40, 0.002, 0.02, False, 0.0),

        # --- Sc 06 (49.90-62.60): Blue Gate, Briggs Throws 80kg Pack (51.85) -> CHEST SLAM (52.17) -> Portal March ---
        (sfx("alley_rain.mp3"),      49.90, 12.70, 0.24, 0.20,  0.40, True, 8.10),
        (sfx("portal_hum.mp3"),      49.90, 12.70, 0.22, 0.25,  0.40, True, 0.15),
        (sfx("whoosh-short.mp3"),    51.85,  0.36, 0.68, 0.005, 0.06, False, 0.105), # EXACT pack release
        (sfx("bag_thud.mp3"),        52.17,  0.76, 0.92, 0.005, 0.14, False, 0.01),  # EXACT chest slam (f=1565)
        (sfx("impact-bass-2.mp3"),   52.17,  1.25, 0.70, 0.005, 0.28, False, 0.02),
        (sfx("mud_splash.mp3"),      52.20,  0.60, 0.44, 0.005, 0.14, False, 0.35),
        (sfx("mock_laugh.mp3"),      54.15,  1.65, 0.32, 0.08,  0.30, False, 0.05),
        (sfx("portal_open.wav"),     56.35,  2.20, 0.56, 0.05,  0.35, False, 0.0),   # Portal vortex surge on entry!
        # Rhythmic muddy boot steps in 06C (56.60..62.00)
        (sfx("mud_splash.mp3"),      56.75,  0.38, 0.30, 0.01,  0.08, False, 0.35),
        (sfx("mud_splash.mp3"),      57.95,  0.38, 0.30, 0.01,  0.08, False, 0.35),
        (sfx("mud_splash.mp3"),      59.15,  0.38, 0.30, 0.01,  0.08, False, 0.35),
        (sfx("mud_splash.mp3"),      60.35,  0.38, 0.30, 0.01,  0.08, False, 0.35),
        (sfx("mud_splash.mp3"),      61.55,  0.38, 0.28, 0.01,  0.08, False, 0.35),

        # --- Sc 07 (62.60-77.40): Dungeon Campfire, Core Shimmer, Blade Scrubbing, Copper Coin Drop & Pocket Clink ---
        (sfx("campfire.mp3"),        62.60, 14.80, 0.28, 0.30,  0.45, True, 0.10),
        (sfx("crystal_shimmer.wav"), 64.10,  1.20, 0.42, 0.02,  0.22, False, 0.0),   # Briggs splitting glowing core
        (sfx("blade_wipe.wav"),      66.85,  0.30, 0.56, 0.01,  0.05, False, 0.0),
        (sfx("blade_wipe.wav"),      67.42,  0.30, 0.56, 0.01,  0.05, False, 0.0),
        (sfx("blade_wipe.wav"),      67.98,  0.30, 0.56, 0.01,  0.05, False, 0.0),
        (sfx("blade_wipe.wav"),      68.54,  0.30, 0.56, 0.01,  0.05, False, 0.0),
        (sfx("blade_wipe.wav"),      69.10,  0.30, 0.52, 0.01,  0.05, False, 0.0),
        (sfx("whoosh-short.mp3"),    70.64,  0.22, 0.32, 0.005, 0.05, False, 0.12),  # coin flicked
        (sfx("coin_drop.wav"),       71.17,  0.45, 0.84, 0.002, 0.06, False, 0.0),   # EXACT stone hit & bounce!
        (sfx("coin_jingle.wav"),     74.40,  0.65, 0.52, 0.005, 0.12, False, 0.0),   # Gary pockets coin calmly

        # --- Sc 08 (77.40-84.95): Payout Contrast — Briggs +48,000 CR Coin Cascade vs Gary +40 CR Lone Coin ---
        (sfx("counter_tick.wav"),    77.65,  1.15, 0.62, 0.01,  0.10, False, 0.0),   # Rapid +48,000 CR counter tally!
        (sfx("chime.mp3"),           78.00,  0.90, 0.62, 0.005, 0.20, False, 0.0),
        (sfx("coin_jingle.wav"),     78.45,  0.85, 0.72, 0.005, 0.15, False, 0.0),   # Rich metallic gold payout cascade!
        (sfx("crystal_shimmer.wav"), 78.65,  1.10, 0.48, 0.01,  0.20, False, 0.0),
        (sfx("click-soft.mp3"),      81.80,  0.30, 0.65, 0.005, 0.05, False, 0.0),   # cold flat 40 CR click
        (sfx("coin_drop.wav"),       82.10,  0.42, 0.58, 0.002, 0.08, False, 0.0),   # lone dull 40 CR clink

        # --- Sc 09 (84.95-95.00): Strap Snap (89.00) -> Crate Drop -> Canteen Roll (89.68-91.36) -> Flash & Laugh (93.62) ---
        (sfx("strap_snap.wav"),      89.00,  0.22, 0.85, 0.002, 0.04, False, 0.0),   # EXACT frayed strap snap
        (sfx("bag_thud.mp3"),        89.38,  0.65, 0.78, 0.005, 0.14, False, 0.01),  # freight crate crash
        (sfx("canteen_roll.wav"),    89.68,  1.78, 0.74, 0.005, 0.06, False, 0.0),   # EXACT bounce + roll to boss shoe (91.36)!
        (sfx("click.mp3"),           93.62,  0.26, 0.75, 0.002, 0.04, False, 0.0),   # EXACT camera flash peak (93.62)!
        (sfx("mock_laugh.mp3"),      92.95,  1.80, 0.36, 0.08,  0.30, False, 0.05),

        # --- Sc 10 (95.00-107.55): Boss Scatters Silver Coins (95.85->96.42) -> Crimson CONTRACT REVOKED (101.68) ---
        (sfx("whoosh-short.mp3"),    95.85,  0.32, 0.56, 0.005, 0.06, False, 0.105),
        (sfx("coin_scatter.wav"),    96.42,  1.45, 0.90, 0.005, 0.15, False, 0.0),   # EXACT coins hitting white tile!
        (sfx("coin_jingle.wav"),     97.20,  0.85, 0.62, 0.005, 0.15, False, 0.0),   # Trailing metallic silver coins settling!
        (sfx("holo_pop.wav"),       101.62,  0.38, 0.64, 0.005, 0.08, False, 0.0),
        (sfx("error.mp3"),          101.68,  0.76, 1.15, 0.005, 0.14, False, 0.52),  # EXACT crimson REVOKED flare!
        (sfx("glitch-2.mp3"),       101.70,  0.90, 0.52, 0.01,  0.20, False, 0.02),

        # --- Sc 11 (107.55-119.60): Rainy Scrap Alley, Capsule Crystal Hum & 3 Heavy Stair Steps ---
        (sfx("alley_rain.mp3"),     107.55, 19.10, 0.32, 0.25,  0.40, True, 8.10),
        (sfx("crystal_hum.wav"),    108.40,  7.00, 0.20, 0.30,  0.40, True, 0.0),    # Battered capsule cyan crystalline hum
        (sfx("crystal_shimmer.wav"),112.10,  1.25, 0.48, 0.02,  0.22, False, 0.0),   # Clue 3 plum blossom shimmer
        (sfx("gravel_crunch.mp3"),  116.00,  0.32, 0.45, 0.005, 0.06, False, 0.0),   # stair step 1
        (sfx("gravel_crunch.mp3"),  117.08,  0.32, 0.45, 0.005, 0.06, False, 0.0),   # stair step 2
        (sfx("gravel_crunch.mp3"),  118.16,  0.32, 0.45, 0.005, 0.06, False, 0.0),   # stair step 3

        # --- Sc 12 (119.60-133.35): Clock 11:42 -> Heartbeat -> LID SLAM (127.31) -> Glitch -> Portal Ink Vortex ---
        (sfx("clock_tick.wav"),     120.00,  0.09, 0.52, 0.002, 0.02, False, 0.0),
        (sfx("clock_tick.wav"),     121.00,  0.09, 0.52, 0.002, 0.02, False, 0.0),
        (sfx("heartbeat.mp3"),      122.90,  3.80, 0.36, 0.20,  0.30, True, 0.42),
        (sfx("whoosh-short.mp3"),   127.06,  0.28, 0.62, 0.005, 0.04, False, 0.105),
        (sfx("lid_slam.mp3"),       127.31,  0.46, 0.96, 0.005, 0.08, False, 0.095), # EXACT canopy slam (f=3819)!
        (sfx("impact-bass-2.mp3"),  127.31,  1.35, 0.78, 0.005, 0.28, False, 0.02),
        (sfx("holo_pop.wav"),       127.55,  0.38, 0.60, 0.005, 0.08, False, 0.0),
        (sfx("glitch-2.mp3"),       127.62,  0.90, 0.58, 0.01,  0.18, False, 0.02),  # SIGNAL OVERRIDE HUD
        (sfx("error.mp3"),          128.45,  0.65, 0.85, 0.005, 0.12, False, 0.52),
        (sfx("portal_open.wav"),    128.95,  2.35, 0.68, 0.05,  0.30, False, 0.0),   # Ink portal vortex opens!
        (sfx("whoosh-cinematic.mp3"), 129.00, 4.30, 0.52, 0.20, 0.04, False, 1.85),  # Ink vortex pull -> SILENCE #1!

        # --- [SILENCE DROP #1: 133.35-134.00] ---

        # --- Sc 13 (134.00-149.45): Waking Up in Another World -> Trapped Quest Panel (Logout Locked + Neon-Blue ????!) ---
        (sfx("cloth_pull.wav"),     134.72,  0.24, 0.56, 0.005, 0.04, False, 0.0),   # Gary jolts awake on crimson silk!
        (sfx("temple_bell.wav"),    135.20,  2.80, 0.54, 0.005, 0.45, False, 0.0),   # Ethereal Mount Hua other-world bell!
        (sfx("portal_hum.mp3"),     135.00, 14.30, 0.12, 0.50,  0.40, True, 0.15),
        (sfx("holo_pop.wav"),       141.32,  0.38, 0.68, 0.005, 0.08, False, 0.0),   # SYSTEM QUEST panel snaps open!
        (sfx("notification.mp3"),   141.36,  0.85, 0.58, 0.01,  0.20, False, 0.0),   # Quest chime!
        (sfx("error.mp3"),          143.80,  0.76, 1.05, 0.005, 0.14, False, 0.52),  # LOGOUT DENIED / CANNOT LOG OUT buzz!
        (sfx("glitch-2.mp3"),       143.85,  0.85, 0.56, 0.01,  0.18, False, 0.02),
        (sfx("electric_spark.mp3"), 146.15,  0.42, 0.72, 0.005, 0.08, False, 0.0),   # Neon-blue REWARD: ???? flicker surge!
        (sfx("crystal_shimmer.wav"),146.20,  1.35, 0.58, 0.01,  0.25, False, 0.0),
        (sfx("electric_spark.mp3"), 147.85,  0.42, 0.66, 0.005, 0.08, False, 0.0),   # Continued neon-blue electrical crackle!

        # --- [SILENCE DROP #2: 149.45-150.00] ---

        # --- Sc 14 (150.00-156.28): Fearless Grinder Smirk -> Gripping & Drawing Mount Hua Sword ---
        (sfx("qi_pulse.wav"),       150.20,  3.00, 0.46, 0.25,  0.55, False, 0.0),   # Quiet simmering resolve
        (sfx("whoosh-short.mp3"),   153.20,  0.45, 0.58, 0.005, 0.10, False, 0.08),  # Gripping & lifting sword!
        (sfx("sword_hum.wav"),      153.30,  2.60, 0.76, 0.10,  0.22, False, 0.0),   # Vibrating Mount Hua ancient sword hum!
        (sfx("crystal_shimmer.wav"),153.55,  1.35, 0.54, 0.02,  0.25, False, 0.0),
        (sfx("chime.mp3"),          154.70,  0.90, 0.46, 0.01,  0.20, False, 0.0),

        # --- [SILENCE DROP #3: 156.28-157.00] ---

        # --- Sc 15 (157.00-173.50): 2-Frame Glowing Eyes Grind (157.00) -> Master Tom Shocked (164.80) -> Part 2 (169.85)! ---
        (sfx("impact-bass-1.mp3"),  157.00,  1.65, 0.96, 0.005, 0.35, False, 0.045), # EXACT 2-frame B&W glowing eyes snap!
        (sfx("electric_spark.mp3"), 157.00,  0.42, 0.72, 0.005, 0.08, False, 0.0),
        (sfx("qi_pulse.wav"),       157.05,  3.20, 0.68, 0.08,  0.65, False, 0.0),
        (sfx("holo_pop.wav"),       159.55,  0.38, 0.56, 0.005, 0.08, False, 0.0),   # Flickering Quest Panel beside grinding stance
        (sfx("electric_spark.mp3"), 160.20,  0.42, 0.58, 0.005, 0.08, False, 0.0),
        (sfx("impact-bass-2.mp3"),  164.80,  1.50, 0.86, 0.005, 0.32, False, 0.02),  # Hard cut SHOCK sting on Master Tom!
        (sfx("whoosh-cinematic.mp3"), 164.80, 1.40, 0.52, 0.02, 0.25, False, 1.60),
        (sfx("impact-bass-1.mp3"),  170.55,  2.40, 0.92, 0.005, 0.75, False, 0.045), # EPIC PART 2 cliffhanger bass slam!
        (sfx("crystal_shimmer.wav"),170.60,  1.35, 0.64, 0.01,  0.28, False, 0.0),
        (sfx("temple_bell.wav"),    170.65,  2.80, 0.58, 0.005, 0.65, False, 0.0),
    ]
    render_track_bus(sfx_cues, duration, sfx_wav, "SFX")

    # -----------------------------------------------------------------------
    # [4/4] 3-BUS MIX (VO + DUCKED BGM + UNDUCKED SFX) + -14 LUFS + EXACT SILENCE
    # -----------------------------------------------------------------------
    print("[4/4] Mixing 3 buses (VO + sidechain-ducked BGM + unducked SFX) & mastering to -14 LUFS / -1.65 dBTP...", flush=True)
    if args.skip_tts:
        fc = "[1:a]volume=0.84[bgm_lv];[2:a]volume=0.92[sfx_lv];[bgm_lv][sfx_lv]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95,loudnorm=I=-14:TP=-1.65:LRA=11,aresample=48000[out]"
    else:
        fc = (
            "[0:a]asplit=2[vo_main][vo_sc];"
            "[1:a][vo_sc]sidechaincompress=threshold=0.022:ratio=4.8:attack=22:release=300:makeup=1.0[bgm_duck];"
            "[vo_main]volume=1.18[vo_lv];"
            "[bgm_duck]volume=0.84[bgm_lv];"
            "[2:a]volume=0.94[sfx_lv];"
            "[vo_lv][bgm_lv][sfx_lv]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.95,"
            "loudnorm=I=-14:TP=-1.65:LRA=11,aresample=48000[out]"
        )

    raw_master = subprocess.check_output(
        [
            "ffmpeg", "-nostdin", "-v", "error",
            "-i", str(vo_wav),
            "-i", str(bgm_wav),
            "-i", str(sfx_wav),
            "-filter_complex", fc,
            "-map", "[out]",
            "-t", f"{duration:.6f}",
            "-f", "s16le", "-ar", str(SR), "-ac", str(CH), "-",
        ]
    )
    master = np.frombuffer(raw_master, dtype="<i2").copy().reshape(-1, CH)
    if len(master) < total_samples:
        master = np.vstack([master, np.zeros((total_samples - len(master), CH), dtype="<i2")])
    else:
        master = master[:total_samples]

    # Sample-accurate 0.000000 RMS enforcement across all 3 silence drops AFTER loudnorm
    for sa, sb in silence_windows:
        ia = max(0, int(round(sa * SR)))
        ib = min(total_samples, int(round(sb * SR)))
        ramp = min(240, ia)
        if ramp > 0:
            master[ia - ramp : ia] = (
                master[ia - ramp : ia].astype(np.float32) * np.linspace(1.0, 0.0, ramp)[:, None]
            ).astype("<i2")
        master[ia:ib] = 0
        ramp_out = min(240, total_samples - ib)
        if ramp_out > 0:
            master[ib : ib + ramp_out] = (
                master[ib : ib + ramp_out].astype(np.float32) * np.linspace(0.0, 1.0, ramp_out)[:, None]
            ).astype("<i2")
        peak = int(np.abs(master[ia:ib]).max()) if ib > ia else 0
        assert peak == 0, f"Silence drop {sa}-{sb} leaked peak={peak}"
        print(f"  [SILENCE] {sa:6.2f}-{sb:6.2f}s ({(sb-sa)*1000:.0f}ms) -> RMS=0.000000", flush=True)

    master_wav = out_dir / "master-mix.wav"
    write_wav(master_wav, master)

    if not args.skip_tts:
        chunks = build_karaoke_chunks(all_words, silence_windows)
        write_srt(chunks, Path(args.srt_out))
        write_karaoke_ass(chunks, Path(args.ass_out))
        meta_out = {
            "duration": duration,
            "voice": args.voice,
            "segments": seg_report,
            "words": all_words,
            "karaoke_chunks": chunks,
            "silence_windows": silence_windows,
        }
        (out_dir / "vo-words.json").write_text(json.dumps(meta_out, indent=2), encoding="utf-8")
        print(f"[DONE] Master audio: {master_wav} ({duration:.2f}s, {len(all_words)} words, {len(chunks)} karaoke chunks)")
    else:
        print(f"[DONE] BGM/SFX master: {master_wav} ({duration:.2f}s)")


if __name__ == "__main__":
    main()
