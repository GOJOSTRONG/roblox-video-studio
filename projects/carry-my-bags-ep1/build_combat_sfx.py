#!/usr/bin/env python3
"""
Clean 48 kHz Stereo Studio Combat & Cultivation Foley Synthesizer for Carry My Bags Ep 1.
Replaces ALL corrupted/mismatched Wikimedia files (no riveting machines, no sharpening mills,
no podcast recordings, no mall chatter, no random coin jingles!).
Every generated WAV is deterministic, zero-artifact, DC-free, and peak-safe (< 0.90).
"""
import array
import math
import os
import random
import wave

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
SFX_DIR = os.path.join(PROJ_DIR, "assets", "sfx")
os.makedirs(SFX_DIR, exist_ok=True)
SR = 48000


def write_stereo_wav(name, samples_l, samples_r):
    path = os.path.join(SFX_DIR, name)
    n = min(len(samples_l), len(samples_r))
    # Peak normalize gently to <= 0.88 if exceeding
    peak = max(1e-6, max(max(abs(x) for x in samples_l[:n]), max(abs(x) for x in samples_r[:n])))
    gain = 0.86 / peak if peak > 0.86 else 1.0
    pcm = array.array("h")
    for i in range(n):
        vl = max(-32767, min(32767, int(samples_l[i] * gain * 32767)))
        vr = max(-32767, min(32767, int(samples_r[i] * gain * 32767)))
        pcm.append(vl)
        pcm.append(vr)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    rms = math.sqrt(sum(x * x for x in samples_l[:n]) / max(1, n)) * gain
    print(f"  [CLEAN SFX] {name:26s} {n/SR:5.2f}s | RMS={rms:.3f}")


def make_sword_clash(seed, base_hz, dur=0.42):
    """Crisp real steel-on-steel parry transient + metallic ring decay (zero riveting rattle)."""
    rng = random.Random(seed)
    n = int(SR * dur)
    L, R = [0.0] * n, [0.0] * n
    # Authentic inharmonic forged steel blade partials
    partials = [
        (base_hz * 1.00, 0.34, 7.5),
        (base_hz * 1.47, 0.28, 9.2),
        (base_hz * 2.13, 0.22, 12.0),
        (base_hz * 2.89, 0.16, 15.5),
        (base_hz * 3.71, 0.11, 20.0),
        (base_hz * 4.92, 0.07, 26.0),
    ]
    lp = 0.0
    for i in range(n):
        t = i / SR
        # Ultra-short 14ms hardened steel impact snap
        snap_env = math.exp(-t * 145.0)
        noise = rng.uniform(-1.0, 1.0)
        lp = lp * 0.65 + noise * 0.35
        hp = noise - lp
        bite = hp * snap_env * 0.95
        # Subtle low wrist-guard thump
        thump = math.sin(2.0 * math.pi * (145.0 - 55.0 * min(1.0, t * 25.0)) * t) * math.exp(-t * 48.0) * 0.32
        ring_l = 0.0
        ring_r = 0.0
        for freq, amp, dec in partials:
            e = math.exp(-t * dec) * min(1.0, t / 0.0025)
            ring_l += math.sin(2.0 * math.pi * freq * t) * amp * e
            ring_r += math.sin(2.0 * math.pi * (freq * 1.003) * t + 0.4) * amp * e
        fade = min(1.0, (dur - t) / 0.04)
        L[i] = (bite + thump + ring_l) * fade
        R[i] = (bite * 0.94 + thump + ring_r) * fade
    return L, R


def make_sword_slash_whoosh(seed=42, dur=0.28):
    """Fast razor air-cut sweep for millisecond flash-steps & plum-blossom blade swings."""
    rng = random.Random(seed)
    n = int(SR * dur)
    L, R = [0.0] * n, [0.0] * n
    s1, s2 = 0.0, 0.0
    for i in range(n):
        t = i / SR
        u = t / dur
        env = math.sin(math.pi * u) ** 1.4
        # Sweeping resonant bandpass via simple state-variable style smoothing
        w = rng.uniform(-1.0, 1.0)
        cutoff = 0.08 + 0.36 * math.sin(math.pi * u)
        s1 += cutoff * (w - s1)
        s2 += (cutoff * 0.42) * (s1 - s2)
        band = (s1 - s2) * 3.4
        whistle = math.sin(2.0 * math.pi * (520.0 + 980.0 * math.sin(math.pi * u)) * t) * 0.14
        pan_l = 0.72 + 0.28 * (1.0 - u)
        pan_r = 0.72 + 0.28 * u
        L[i] = (band + whistle) * env * pan_l
        R[i] = (band + whistle) * env * pan_r
    return L, R


def make_qi_meridian_pulse(dur=3.2):
    """Deep warm Mount Hua cultivation Qi resonance + gentle crystalline chime harmonics."""
    n = int(SR * dur)
    L, R = [0.0] * n, [0.0] * n
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.35) * min(1.0, (dur - t) / 0.55)
        swell = 0.65 + 0.35 * math.sin(2.0 * math.pi * 0.9 * t)
        sub = math.sin(2.0 * math.pi * 98.0 * t) * 0.36
        fifth = math.sin(2.0 * math.pi * 147.0 * t) * 0.24
        octv = math.sin(2.0 * math.pi * 196.0 * t) * 0.18
        shimmer_l = math.sin(2.0 * math.pi * 587.33 * t) * 0.09 * (0.5 + 0.5 * math.sin(2.0 * math.pi * 2.1 * t))
        shimmer_r = math.sin(2.0 * math.pi * 589.50 * t + 0.7) * 0.09 * (0.5 + 0.5 * math.cos(2.0 * math.pi * 2.1 * t))
        L[i] = (sub + fifth + octv + shimmer_l) * env * swell
        R[i] = (sub + fifth + octv + shimmer_r) * env * swell
    return L, R


def make_boulder_fist_hit(seed=77, dur=0.55):
    """Heavy dry granite punch impact + crisp rock crunch (zero metallic clang!)."""
    rng = random.Random(seed)
    n = int(SR * dur)
    L, R = [0.0] * n, [0.0] * n
    lp1, lp2 = 0.0, 0.0
    for i in range(n):
        t = i / SR
        # Deep punch body pitch-drop 115Hz -> 44Hz
        f_body = 44.0 + 72.0 * math.exp(-t * 36.0)
        body = math.sin(2.0 * math.pi * f_body * t) * math.exp(-t * 9.5) * 0.85
        # Filtered low-mid stone crunch
        w = rng.uniform(-1.0, 1.0)
        lp1 = lp1 * 0.78 + w * 0.22
        lp2 = lp2 * 0.92 + w * 0.08
        crunch = (lp1 - lp2 * 0.4) * math.exp(-t * 24.0) * 1.15
        grit = (w * 0.22) * math.exp(-((t - 0.045) / 0.035) ** 2)
        fade = min(1.0, (dur - t) / 0.06)
        L[i] = (body + crunch + grit) * fade
        R[i] = (body + crunch * 0.95 - grit * 0.6) * fade
    return L, R


def make_army_charge_roar(seed=108, dur=4.5):
    """Low marching rumble + wind rush + distant battlefield swell (clean, zero brass band!)."""
    rng = random.Random(seed)
    n = int(SR * dur)
    L, R = [0.0] * n, [0.0] * n
    lp_a, lp_b = 0.0, 0.0
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.45) * min(1.0, (dur - t) / 0.55)
        w = rng.uniform(-1.0, 1.0)
        lp_a = lp_a * 0.96 + w * 0.04
        lp_b = lp_b * 0.88 + w * 0.12
        # Heavy rhythmic war march pulse (~3.2 steps/sec)
        cadence = 0.55 + 0.45 * (max(0.0, math.sin(2.0 * math.pi * 1.65 * t)) ** 4)
        rumble = lp_a * 5.2 * cadence
        wind = (lp_b - lp_a) * 1.6 * (0.7 + 0.3 * math.sin(2.0 * math.pi * 0.4 * t))
        drum = math.sin(2.0 * math.pi * 56.0 * t) * (max(0.0, math.sin(2.0 * math.pi * 1.65 * t)) ** 6) * 0.32
        L[i] = (rumble + wind + drum) * env
        R[i] = (rumble * 0.96 + wind * 1.04 + drum) * env
    return L, R


def make_system_unlock_chime(dur=1.35):
    """Clean ascending holographic golden-cyan System [LOG OUT] unlock chord."""
    n = int(SR * dur)
    L, R = [0.0] * n, [0.0] * n
    notes = [(523.25, 0.00), (659.25, 0.08), (783.99, 0.16), (1046.50, 0.25)]
    for i in range(n):
        t = i / SR
        vl, vr = 0.0, 0.0
        for freq, t0 in notes:
            if t >= t0:
                dt = t - t0
                e = min(1.0, dt / 0.012) * math.exp(-dt * 2.8)
                vl += (math.sin(2.0 * math.pi * freq * dt) * 0.26 + math.sin(2.0 * math.pi * freq * 2.0 * dt) * 0.06) * e
                vr += (math.sin(2.0 * math.pi * (freq * 1.002) * dt + 0.2) * 0.26 + math.sin(2.0 * math.pi * freq * 2.0 * dt) * 0.06) * e
        fade = min(1.0, (dur - t) / 0.12)
        L[i] = vl * fade
        R[i] = vr * fade
    return L, R


def main():
    print("[CLEAN FOLEY] Generating crisp 48 kHz combat & cultivation WAVs for Ep 1...")
    write_stereo_wav("sword_clash_1.wav", *make_sword_clash(11, 1880.0, 0.40))
    write_stereo_wav("sword_clash_2.wav", *make_sword_clash(22, 2240.0, 0.36))
    write_stereo_wav("sword_clash_3.wav", *make_sword_clash(33, 1620.0, 0.44))
    write_stereo_wav("sword_slash_whoosh.wav", *make_sword_slash_whoosh(42, 0.26))
    write_stereo_wav("qi_meridian_pulse.wav", *make_qi_meridian_pulse(3.2))
    write_stereo_wav("boulder_fist_hit.wav", *make_boulder_fist_hit(77, 0.55))
    write_stereo_wav("army_charge_roar.wav", *make_army_charge_roar(108, 4.5))
    write_stereo_wav("system_unlock_chime.wav", *make_system_unlock_chime(1.35))
    print("[DONE] All 8 clean Episode 1 studio combat/cultivation SFX generated!")


if __name__ == "__main__":
    main()
