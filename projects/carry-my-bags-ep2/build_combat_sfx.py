#!/usr/bin/env python3
"""
Clean 48 kHz Stereo Studio Boss/Red-Gate/Combat/Quiet-Capsule Foley Synthesizer for Carry My Bags Ep 2.
Zero corrupted legacy Wikimedia files — every generated WAV is deterministic, crisp, and peak-safe (< 0.88).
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
    print(f"  [CLEAN SFX] {name:28s} {n/SR:5.2f}s | RMS={rms:.3f}")


def make_sword_clash(seed, base_hz, dur=0.40):
    rng = random.Random(seed)
    n = int(SR * dur)
    L, R = [0.0] * n, [0.0] * n
    partials = [
        (base_hz * 1.00, 0.34, 7.5), (base_hz * 1.47, 0.28, 9.2),
        (base_hz * 2.13, 0.22, 12.0), (base_hz * 2.89, 0.16, 15.5),
        (base_hz * 3.71, 0.11, 20.0), (base_hz * 4.92, 0.07, 26.0),
    ]
    lp = 0.0
    for i in range(n):
        t = i / SR
        snap_env = math.exp(-t * 145.0)
        noise = rng.uniform(-1.0, 1.0)
        lp = lp * 0.65 + noise * 0.35
        bite = (noise - lp) * snap_env * 0.95
        thump = math.sin(2.0 * math.pi * (145.0 - 55.0 * min(1.0, t * 25.0)) * t) * math.exp(-t * 48.0) * 0.32
        rl, rr = 0.0, 0.0
        for freq, amp, dec in partials:
            e = math.exp(-t * dec) * min(1.0, t / 0.0025)
            rl += math.sin(2.0 * math.pi * freq * t) * amp * e
            rr += math.sin(2.0 * math.pi * (freq * 1.003) * t + 0.4) * amp * e
        fade = min(1.0, (dur - t) / 0.04)
        L[i] = (bite + thump + rl) * fade
        R[i] = (bite * 0.94 + thump + rr) * fade
    return L, R


def make_sword_slash_whoosh(seed=42, dur=0.26):
    rng = random.Random(seed)
    n = int(SR * dur)
    L, R = [0.0] * n, [0.0] * n
    s1, s2 = 0.0, 0.0
    for i in range(n):
        t = i / SR
        u = t / dur
        env = math.sin(math.pi * u) ** 1.4
        w = rng.uniform(-1.0, 1.0)
        cutoff = 0.08 + 0.36 * math.sin(math.pi * u)
        s1 += cutoff * (w - s1)
        s2 += (cutoff * 0.42) * (s1 - s2)
        band = (s1 - s2) * 3.4
        whistle = math.sin(2.0 * math.pi * (540.0 + 1020.0 * math.sin(math.pi * u)) * t) * 0.14
        L[i] = (band + whistle) * env * (0.72 + 0.28 * (1.0 - u))
        R[i] = (band + whistle) * env * (0.72 + 0.28 * u)
    return L, R


def make_red_gate_alarm(dur=2.4):
    """Urgent A-Rank Red Gate scanner warning pulse + ominous low sub-drone."""
    n = int(SR * dur)
    L, R = [0.0] * n, [0.0] * n
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.05) * min(1.0, (dur - t) / 0.20)
        cyc = (t * 2.5) % 1.0
        beep_env = math.exp(-cyc * 7.5) if cyc < 0.6 else 0.0
        freq = 880.0 if cyc < 0.28 else 660.0
        beep = (math.sin(2.0 * math.pi * freq * t) * 0.30 + math.sin(2.0 * math.pi * freq * 1.5 * t) * 0.08) * beep_env
        sub = math.sin(2.0 * math.pi * 62.0 * t) * 0.34 * (0.7 + 0.3 * math.sin(2.0 * math.pi * 2.5 * t))
        L[i] = (beep + sub) * env
        R[i] = (beep * 0.95 + sub) * env
    return L, R


def make_goblin_cleaver_slam(seed=91, dur=1.25):
    """Colossal 7-foot war-cleaver crushing obsidian stone — massive sub drop + rock fracture rumble."""
    rng = random.Random(seed)
    n = int(SR * dur)
    L, R = [0.0] * n, [0.0] * n
    lp1, lp2 = 0.0, 0.0
    for i in range(n):
        t = i / SR
        f_sub = 32.0 + 98.0 * math.exp(-t * 24.0)
        sub = math.sin(2.0 * math.pi * f_sub * t) * math.exp(-t * 3.8) * 0.92
        # Heavy iron blade slap transient
        w = rng.uniform(-1.0, 1.0)
        lp1 = lp1 * 0.82 + w * 0.18
        lp2 = lp2 * 0.95 + w * 0.05
        slap = (w - lp1) * math.exp(-t * 68.0) * 0.72
        rumble = lp2 * 3.6 * math.exp(-t * 3.2)
        crack = (lp1 - lp2) * 1.9 * math.exp(-t * 9.5)
        fade = min(1.0, (dur - t) / 0.14)
        L[i] = (sub + slap + rumble + crack) * fade
        R[i] = (sub + slap * 0.92 + rumble * 1.04 + crack * 0.88) * fade
    return L, R


def make_pauldron_dent_crunch(seed=55, dur=0.68):
    """Brutal armored gold pauldron crumple + steel blade snap crack!"""
    rng = random.Random(seed)
    n = int(SR * dur)
    L, R = [0.0] * n, [0.0] * n
    lp = 0.0
    for i in range(n):
        t = i / SR
        w = rng.uniform(-1.0, 1.0)
        lp = lp * 0.74 + w * 0.26
        dent = math.sin(2.0 * math.pi * (190.0 - 95.0 * min(1.0, t * 14.0)) * t) * math.exp(-t * 14.0) * 0.72
        crunch = (w - lp) * math.exp(-t * 38.0) * 0.85
        # Secondary blade snap crack at t=0.14s
        dt2 = max(0.0, t - 0.14)
        snap2 = (
            math.sin(2.0 * math.pi * 2480.0 * dt2) * 0.34
            + math.sin(2.0 * math.pi * 3920.0 * dt2) * 0.22
            + (w - lp) * 0.85
        ) * (math.exp(-dt2 * 45.0) if t >= 0.14 else 0.0)
        fade = min(1.0, (dur - t) / 0.07)
        L[i] = (dent + crunch + snap2) * fade
        R[i] = (dent + crunch * 0.90 + snap2 * 1.05) * fade
    return L, R


def make_quiet_capsule_hiss(seed=104, dur=2.2):
    """Soft, calm pneumatic capsule seal release + subtle gentle chime for the quiet 2:00 awakening!"""
    rng = random.Random(seed)
    n = int(SR * dur)
    L, R = [0.0] * n, [0.0] * n
    s1, s2 = 0.0, 0.0
    for i in range(n):
        t = i / SR
        w = rng.uniform(-1.0, 1.0)
        s1 = s1 * 0.55 + w * 0.45
        s2 = s2 * 0.85 + s1 * 0.15
        hiss_env = min(1.0, t / 0.18) * math.exp(-max(0.0, t - 0.25) * 2.2)
        hiss = (s1 - s2) * hiss_env * 0.62
        # Soft mechanical click latch at t=0.05s
        dt_c = max(0.0, t - 0.05)
        latch = math.sin(2.0 * math.pi * 420.0 * dt_c) * (math.exp(-dt_c * 85.0) if t >= 0.05 else 0.0) * 0.28
        # Gentle quiet warm bell at t=0.85s
        dt_b = max(0.0, t - 0.85)
        bell = (math.sin(2.0 * math.pi * 587.33 * dt_b) * 0.16 + math.sin(2.0 * math.pi * 880.0 * dt_b) * 0.08) * (
            min(1.0, dt_b / 0.04) * math.exp(-dt_b * 2.1) if t >= 0.85 else 0.0
        )
        fade = min(1.0, (dur - t) / 0.20)
        L[i] = (hiss + latch + bell) * fade
        R[i] = (hiss * 0.96 + latch + bell * 1.02) * fade
    return L, R


def make_qi_meridian_pulse(dur=3.0):
    """Warm calm golden Mount Hua Qi hum for Gary's quiet palm flame realization & heroic aura."""
    n = int(SR * dur)
    L, R = [0.0] * n, [0.0] * n
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.35) * min(1.0, (dur - t) / 0.55)
        swell = 0.65 + 0.35 * math.sin(2.0 * math.pi * 0.85 * t)
        sub = math.sin(2.0 * math.pi * 98.0 * t) * 0.34
        fifth = math.sin(2.0 * math.pi * 147.0 * t) * 0.22
        octv = math.sin(2.0 * math.pi * 196.0 * t) * 0.16
        shL = math.sin(2.0 * math.pi * 587.33 * t) * 0.09 * (0.5 + 0.5 * math.sin(2.0 * math.pi * 2.0 * t))
        shR = math.sin(2.0 * math.pi * 589.50 * t + 0.7) * 0.09 * (0.5 + 0.5 * math.cos(2.0 * math.pi * 2.0 * t))
        L[i] = (sub + fifth + octv + shL) * env * swell
        R[i] = (sub + fifth + octv + shR) * env * swell
    return L, R


def make_crown_knock_ping(seed=66, dur=0.75):
    """Crisp iron crown knocked spinning off the Goblin King's head and bouncing on obsidian stone!"""
    rng = random.Random(seed)
    n = int(SR * dur)
    L, R = [0.0] * n, [0.0] * n
    hits = [(0.00, 1.0, 920.0), (0.32, 0.55, 1140.0), (0.52, 0.32, 1080.0)]
    for i in range(n):
        t = i / SR
        vl, vr = 0.0, 0.0
        for t0, amp, f0 in hits:
            if t >= t0:
                dt = t - t0
                e = math.exp(-dt * 15.0)
                vl += (math.sin(2.0 * math.pi * f0 * dt) * 0.42 + math.sin(2.0 * math.pi * f0 * 1.63 * dt) * 0.25) * amp * e
                vr += (math.sin(2.0 * math.pi * (f0 * 1.005) * dt + 0.3) * 0.42 + math.sin(2.0 * math.pi * f0 * 1.63 * dt) * 0.25) * amp * e
                if dt < 0.025:
                    vl += rng.uniform(-0.35, 0.35) * amp * (1.0 - dt / 0.025)
                    vr += rng.uniform(-0.35, 0.35) * amp * (1.0 - dt / 0.025)
        fade = min(1.0, (dur - t) / 0.08)
        L[i] = vl * fade
        R[i] = vr * fade
    return L, R


def make_boulder_fist_hit(seed=77, dur=0.55):
    rng = random.Random(seed)
    n = int(SR * dur)
    L, R = [0.0] * n, [0.0] * n
    lp1, lp2 = 0.0, 0.0
    for i in range(n):
        t = i / SR
        f_body = 42.0 + 76.0 * math.exp(-t * 36.0)
        body = math.sin(2.0 * math.pi * f_body * t) * math.exp(-t * 9.5) * 0.86
        w = rng.uniform(-1.0, 1.0)
        lp1 = lp1 * 0.78 + w * 0.22
        lp2 = lp2 * 0.92 + w * 0.08
        crunch = (lp1 - lp2 * 0.4) * math.exp(-t * 24.0) * 1.15
        fade = min(1.0, (dur - t) / 0.06)
        L[i] = (body + crunch) * fade
        R[i] = (body + crunch * 0.94) * fade
    return L, R


def main():
    print("[CLEAN FOLEY] Generating crisp 48 kHz Boss / Red-Gate / Combat / Quiet-Capsule WAVs for Ep 2...")
    write_stereo_wav("sword_clash_1.wav",        *make_sword_clash(11, 1880.0, 0.40))
    write_stereo_wav("sword_clash_2.wav",        *make_sword_clash(22, 2240.0, 0.36))
    write_stereo_wav("sword_clash_3.wav",        *make_sword_clash(33, 1620.0, 0.44))
    write_stereo_wav("sword_slash_whoosh.wav",   *make_sword_slash_whoosh(42, 0.26))
    write_stereo_wav("red_gate_alarm.wav",       *make_red_gate_alarm(2.4))
    write_stereo_wav("goblin_cleaver_slam.wav",  *make_goblin_cleaver_slam(91, 1.25))
    write_stereo_wav("pauldron_dent_crunch.wav", *make_pauldron_dent_crunch(55, 0.68))
    write_stereo_wav("quiet_capsule_hiss.wav",   *make_quiet_capsule_hiss(104, 2.2))
    write_stereo_wav("qi_meridian_pulse.wav",    *make_qi_meridian_pulse(3.0))
    write_stereo_wav("crown_knock_ping.wav",     *make_crown_knock_ping(66, 0.75))
    write_stereo_wav("boulder_fist_hit.wav",     *make_boulder_fist_hit(77, 0.55))
    print("[DONE] All 11 clean Episode 2 studio SFX generated!")


if __name__ == "__main__":
    main()
