#!/usr/bin/env python3
"""
Zack D. Films-Style Tactile 3D Explainer SFX Synthesizer (Episode 9: orange-cat-genetics)
=========================================================================================
Deterministic pure-Python 48 kHz stereo SFX stem aligned to exact visual beats:
  - Soft studio pop chimes as the 4 male cats & 1 rare female highlight in the lineup
  - Speed-ramp macro microscope dive swoosh into the hair-follicle tunnel
  - Subtle crystal bio-shimmer when floating X & Y chromosomes reveal
  - Crisp tactile mechanical snap-click + warm pigment sweep when Male X^O locks in
  - Dramatic opposing dual-clash crackle when Orange X + Black X form Lucky Calico
  - Exact silence before the Double-Lock!
  - Twin satisfying vault-key CLACK-CLACK + radiant harmonic chord for Rare Orange Girl
  - Clean reverse macro zoom swoosh back to the 5-cat studio loop!
"""
import array
import json
import math
import os
import sys
import wave

SR = 48000


def clamp(v, lo=-1.0, hi=1.0):
    return lo if v < lo else (hi if v > hi else v)


def add_tone(buf, t0, dur, f0, f1, amp, pan=0.0, wave_type="sine", attack=0.006):
    i0 = max(0, int(t0 * SR))
    n = int(dur * SR)
    l_g = math.cos((pan + 1.0) * math.pi * 0.25)
    r_g = math.sin((pan + 1.0) * math.pi * 0.25)
    phase = 0.0
    for k in range(n):
        idx = i0 + k
        if idx >= len(buf) // 2:
            break
        u = k / float(max(1, n - 1))
        freq = f0 * ((f1 / max(1.0, f0)) ** u)
        phase += 2.0 * math.pi * freq / SR
        if wave_type == "sine":
            s = math.sin(phase)
        elif wave_type == "tri":
            s = (2.0 / math.pi) * math.asin(math.sin(phase))
        else:
            s = math.sin(phase) + 0.35 * math.sin(phase * 2.0) + 0.14 * math.sin(phase * 3.0)
        env = min(1.0, (k / max(1.0, attack * SR))) * ((1.0 - u) ** 1.65)
        v = s * env * amp
        buf[idx * 2] += v * l_g
        buf[idx * 2 + 1] += v * r_g


def add_whoosh(buf, t0, dur, amp, pan0=-0.5, pan1=0.5, rise=True):
    i0 = max(0, int(t0 * SR))
    n = int(dur * SR)
    lp = 0.0
    seed = int(t0 * 1000) + 42
    for k in range(n):
        idx = i0 + k
        if idx >= len(buf) // 2:
            break
        u = k / float(max(1, n - 1))
        seed = (seed * 1664525 + 1013904223) & 0xFFFFFFFF
        wn = ((seed / 2147483648.0) - 1.0)
        alpha = 0.04 + 0.28 * (math.sin(u * math.pi) if rise else (1.0 - u))
        lp += alpha * (wn - lp)
        env = math.sin(u * math.pi) ** 1.35
        pan = pan0 + (pan1 - pan0) * u
        l_g = math.cos((pan + 1.0) * math.pi * 0.25)
        r_g = math.sin((pan + 1.0) * math.pi * 0.25)
        v = lp * env * amp
        buf[idx * 2] += v * l_g
        buf[idx * 2 + 1] += v * r_g


def add_lock_click(buf, t0, amp=0.55, pan=0.0):
    add_tone(buf, t0, 0.045, 1680.0, 520.0, amp * 0.72, pan=pan, wave_type="tri", attack=0.001)
    add_tone(buf, t0 + 0.006, 0.095, 290.0, 92.0, amp * 0.85, pan=pan, wave_type="sine", attack=0.002)
    add_tone(buf, t0 + 0.012, 0.14, 1120.0, 1480.0, amp * 0.35, pan=pan, wave_type="sine", attack=0.004)


def main():
    dur = float(sys.argv[1])
    sync = json.load(open(sys.argv[2], encoding="utf-8"))
    out_wav = sys.argv[3]

    total = int(math.ceil((dur + 0.2) * SR))
    buf = [0.0] * (total * 2)

    # 1. Hook: 4 crisp studio count pops + warm golden ding on the 1 rare girl!
    t_hook = sync["t_hook"]
    for i, f in enumerate((523.25, 587.33, 659.25, 783.99)):
        add_tone(buf, t_hook + 0.85 + i * 0.24, 0.16, f, f * 1.02, 0.18, pan=-0.45 + i * 0.3)
    add_tone(buf, sync["t_hook_girl"], 0.48, 1046.5, 1046.5, 0.30, pan=0.0, wave_type="harm")
    add_tone(buf, sync["t_hook_girl"] + 0.04, 0.52, 1318.5, 1318.5, 0.20, pan=0.15)

    # 2. Macro Dive into Fur -> Hair Follicle Tunnel Whoosh!
    add_whoosh(buf, sync["t_dive"] + 1.55, 0.85, 0.48, pan0=-0.4, pan1=0.4, rise=True)
    add_tone(buf, sync["t_dive"] + 1.60, 0.90, 140.0, 460.0, 0.22, wave_type="sine", attack=0.12)

    # 3. Cellular Chromosome Chamber Shimmer Reveal
    t_gene = sync["t_gene"]
    for idx, f in enumerate((523.25, 659.25, 783.99, 1046.5)):
        add_tone(buf, t_gene + 0.12 + idx * 0.11, 0.65, f, f * 1.01, 0.14, pan=-0.3 + idx * 0.2)
    add_tone(buf, sync["t_gene_x"], 0.55, 880.0, 932.3, 0.24, wave_type="harm")

    # 4. Male Cat Cutaway: Whip-pan -> Single Orange X Lock -> Warm Orange Coat Wave!
    add_whoosh(buf, sync["t_male"] - 0.10, 0.32, 0.42, pan0=-0.8, pan1=0.8)
    t_m_lock = sync["t_male"] + 3.45
    add_lock_click(buf, t_m_lock, amp=0.52, pan=-0.15)
    add_whoosh(buf, t_m_lock + 0.10, 0.62, 0.30, pan0=-0.3, pan1=0.3)
    add_tone(buf, t_m_lock + 0.08, 0.72, 330.0, 660.0, 0.24, wave_type="harm")

    # 5. Female Cat Calico Cutaway: Spin Match-Cut -> Orange X + Black X Clash!
    add_whoosh(buf, sync["t_female_calico"] - 0.12, 0.36, 0.46, pan0=0.8, pan1=-0.8)
    t_c_lock1 = sync["t_female_calico"] + 3.55
    t_c_lock2 = sync["t_female_calico"] + 4.35
    add_lock_click(buf, t_c_lock1, amp=0.48, pan=-0.35)
    add_lock_click(buf, t_c_lock2, amp=0.54, pan=+0.35)
    # Opposing mosaic burst chord
    add_tone(buf, t_c_lock2 + 0.06, 0.58, 220.0, 165.0, 0.28, pan=-0.25, wave_type="tri")
    add_tone(buf, t_c_lock2 + 0.08, 0.55, 415.3, 392.0, 0.24, pan=+0.25, wave_type="harm")

    # 6. Double-Lock Reveal (Right AFTER the 0.60s exact silence drop!)
    t_dl = sync["t_double_lock"]
    add_lock_click(buf, t_dl + 0.18, amp=0.58, pan=-0.32)
    add_lock_click(buf, t_dl + 0.46, amp=0.64, pan=+0.32)
    # Radiant golden triumph chord + low sub boom!
    add_tone(buf, t_dl + 0.48, 0.75, 118.0, 46.0, 0.46, wave_type="sine", attack=0.004)
    for idx, f in enumerate((523.25, 659.25, 783.99, 1046.5, 1318.5)):
        add_tone(buf, t_dl + 0.50 + idx * 0.04, 1.15, f, f, 0.16, pan=-0.4 + idx * 0.2, wave_type="harm")

    # 7. Reverse Macro Pull-Out Loop Swoosh!
    add_whoosh(buf, sync["t_stinger"] + 0.08, 0.78, 0.45, pan0=0.4, pan1=-0.4, rise=False)
    add_tone(buf, sync["t_stinger"] + 0.12, 0.72, 520.0, 165.0, 0.18, wave_type="sine", attack=0.05)
    add_tone(buf, sync["t_calico_stinger"], 0.48, 987.77, 1174.66, 0.24, wave_type="harm")

    # Hard zero exact dead silence window!
    d0 = int(max(0, (sync["t_drop_start"] - 0.015) * SR))
    d1 = int(min(total, (sync["t_drop_end"] + 0.010) * SR))
    for i in range(d0 * 2, d1 * 2):
        buf[i] = 0.0

    pcm = array.array("h", [int(clamp(x * 0.85, -0.98, 0.98) * 32767.0) for x in buf])
    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"[SFX] Synthesized Zack-style genetics SFX stem -> {out_wav} ({dur:.2f}s)", flush=True)


if __name__ == "__main__":
    main()
