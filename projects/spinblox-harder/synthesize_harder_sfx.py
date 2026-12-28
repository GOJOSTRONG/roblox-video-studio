#!/usr/bin/env python3
"""
Pure-Python Stdlib 12 kHz Emotional Rollercoaster SFX & Soft Sad Cello/Rain Bed (Episode 7 v2)
Tuned to sit softly underneath Gemini 3.8 Flash TTS (lowered background music/ambience!):
  - Gentle window rainfall across Hook -> Option A -> Option B -> Option C
  - Warm hushed slow D-minor cello swells underneath Option B & Option C's 4 sad scenes
  - Soft antique pendulum clock ticks during Option C (time slipping away!)
  - Tender single-note teardrop chimes on key emotional impacts (empty chair, tomorrow, begin)
  - ZERO Spin Blox sounds in Options A & B (they are pure relatable real-life moments!)
  - LOUD VINYL RECORD SCRATCH after the 0.85s dead silence drop -> Option D Spin Blox comedy!
  - Option D Spin Blox drops/clears + cat paw taps + FORFEIT buzzer + smug cat meow + popcorn pops!
"""
import array
import json
import math
import random
import sys
import wave

SR = 12000


def clamp(x, lo=-1.0, hi=1.0):
    return lo if x < lo else (hi if x > hi else x)


def add_tone(buf, t0, dur, f0, f1, amp, kind="sine"):
    i0 = max(0, int(t0 * SR))
    n = max(1, int(dur * SR))
    i1 = min(len(buf), i0 + n)
    ph = 0.0
    for i in range(i0, i1):
        u = (i - i0) / float(n)
        f = f0 + (f1 - f0) * u
        ph += 2.0 * math.pi * f / SR
        env = math.sin(min(1.0, u / 0.08) * math.pi * 0.5) * ((1.0 - u) ** 1.35)
        if kind == "sine":
            s = math.sin(ph)
        elif kind == "tri":
            s = (2.0 / math.pi) * math.asin(math.sin(ph))
        elif kind == "saw":
            s = 2.0 * ((ph / (2.0 * math.pi)) % 1.0) - 1.0
        elif kind == "cello":
            vib = 1.0 + 0.004 * math.sin(2.0 * math.pi * 4.5 * (i / SR))
            p2 = ph * vib
            s = 0.62 * math.sin(p2) + 0.25 * math.sin(2.0 * p2) + 0.11 * math.sin(3.0 * p2)
            env = math.sin(min(1.0, u / 0.25) * math.pi * 0.5) * math.sin(min(1.0, (1.0 - u) / 0.30) * math.pi * 0.5)
        else:
            s = math.sin(ph)
        buf[i] += s * amp * env


def add_rain_bed(buf, t0, t1, amp=0.036):
    i0 = max(0, int(t0 * SR))
    i1 = min(len(buf), int(t1 * SR))
    rng = random.Random(7702)
    lp = 0.0
    lp2 = 0.0
    total = max(1, i1 - i0)
    for idx in range(i0, i1):
        u = (idx - i0) / float(total)
        env = min(1.0, u / 0.03) * min(1.0, (1.0 - u) / 0.02)
        n = rng.uniform(-1.0, 1.0)
        lp = lp * 0.74 + n * 0.26
        lp2 = lp2 * 0.93 + lp * 0.07
        drop = rng.uniform(0.30, 0.65) if rng.random() < 0.0014 else 0.0
        buf[idx] += (lp * 0.52 - lp2 * 0.24 + drop * 0.30) * amp * env


def add_record_scratch(buf, t0, amp=0.68):
    i0 = max(0, int(t0 * SR))
    dur = 0.38
    n = int(dur * SR)
    i1 = min(len(buf), i0 + n)
    rng = random.Random(9921)
    ph = 0.0
    for i in range(i0, i1):
        u = (i - i0) / float(n)
        f = (420.0 + (u / 0.28) * 1950.0) if u < 0.28 else (2370.0 * ((1.0 - (u - 0.28) / 0.72) ** 1.8) + 120.0)
        ph += 2.0 * math.pi * f / SR
        s = 0.62 * math.sin(ph) + 0.32 * math.sin(ph * 2.03) + 0.22 * rng.uniform(-1.0, 1.0)
        env = math.sin(min(1.0, u / 0.06) * math.pi * 0.5) * ((1.0 - u) ** 0.75)
        buf[i] += s * amp * env


def add_cat_meow(buf, t0, amp=0.42):
    i0 = max(0, int(t0 * SR))
    dur = 0.46
    n = int(dur * SR)
    i1 = min(len(buf), i0 + n)
    ph = 0.0
    for i in range(i0, i1):
        u = (i - i0) / float(n)
        f = 560.0 + 360.0 * math.sin(u * math.pi * 0.85) - 180.0 * (u ** 2)
        ph += 2.0 * math.pi * f / SR
        s = 0.55 * math.sin(ph) + 0.30 * math.sin(2.0 * ph) + 0.15 * math.sin(3.0 * ph)
        env = math.sin(min(1.0, u / 0.16) * math.pi * 0.5) * ((1.0 - u) ** 1.1)
        buf[i] += s * amp * env


def add_error_buzz(buf, t0, amp=0.44):
    add_tone(buf, t0, 0.14, 210.0, 195.0, amp, "saw")
    add_tone(buf, t0, 0.14, 152.0, 140.0, amp * 0.75, "saw")
    add_tone(buf, t0 + 0.16, 0.28, 155.0, 96.0, amp * 1.05, "saw")
    add_tone(buf, t0 + 0.16, 0.28, 112.0, 72.0, amp * 0.72, "tri")


def main():
    dur = float(sys.argv[1])
    matches_path = sys.argv[2]
    sync_path = sys.argv[3]
    out_wav = sys.argv[4]

    sync = json.load(open(sync_path, encoding="utf-8"))
    matches = json.load(open(matches_path, encoding="utf-8"))
    n_samples = int((dur + 0.2) * SR)
    buf = [0.0] * n_samples

    t_b = sync["t_choice_b"]
    t_c1 = sync["t_c1"]
    t_c2 = sync["t_c2"]
    t_c3 = sync["t_c3"]
    t_c4 = sync["t_c4"]
    t_drop0 = sync["t_drop_start"]
    t_drop1 = sync["t_drop_end"]
    t_d = sync["t_choice_d"]
    t_cat_step = sync["t_cat_step"]
    t_forfeit = sync["t_forfeit"]

    # 1. Soft atmospheric rainfall during Hook -> A -> B -> C (stops dead at t_drop0!)
    add_rain_bed(buf, 0.0, max(0.1, t_drop0 - 0.06), amp=0.036)

    # 2. Hushed warm D-minor cello swells underneath Option B & Option C's 4 sad scenes (gentle so voice leads!)
    cello_prog = [
        (t_b + 0.8,  5.6, [146.83, 220.00, 349.23], 0.055),
        (t_b + 6.2,  max(2.5, t_c1 - (t_b + 6.2)), [116.54, 174.61, 293.66], 0.060),
        (t_c1 + 0.2, max(3.5, t_c2 - t_c1), [146.83, 220.00, 349.23], 0.072),
        (t_c2 + 0.1, max(3.5, t_c3 - t_c2), [116.54, 174.61, 293.66], 0.080),
        (t_c3 + 0.1, max(3.5, t_c4 - t_c3), [130.81, 196.00, 329.63], 0.085),
        (t_c4 + 0.1, max(2.2, t_drop0 - t_c4 - 0.14), [110.00, 164.81, 261.63], 0.090),
    ]
    for ts, td, freqs, amp in cello_prog:
        if ts < t_drop0 - 0.2 and td > 0.4:
            for fi, fr in enumerate(freqs):
                add_tone(buf, ts, min(td, t_drop0 - ts - 0.06), fr, fr * 0.998, amp * (0.85 if fi == 0 else 0.56), "cello")

    # 3. Soft antique pendulum clock ticks across Option C (missed time!)
    tk = t_c1 + 0.8
    tick_hi = True
    while tk < t_drop0 - 1.8:
        add_tone(buf, tk, 0.042, 1140.0 if tick_hi else 860.0, 400.0, 0.042, "tri")
        tick_hi = not tick_hi
        tk += 1.0

    # 4. Tender piano teardrop chimes on emotional turning points (A notice, B empty chair, C transitions!)
    for tc in (sync["t_a_short"], sync["t_b_chair"], t_c1, t_c2, t_c3, t_c4):
        add_tone(buf, tc, 1.4, 587.33, 585.0, 0.082, "sine")
        add_tone(buf, tc + 0.02, 1.1, 880.00, 876.0, 0.042, "sine")

    # 5. LOUD VINYL RECORD SCRATCH right after 0.85s dead silence drop -> Option D Spin Blox comedy whiplash!
    add_record_scratch(buf, t_drop1 + 0.02, amp=0.68)

    # 6. Option D fast happy Spin Blox drops -> hilarious cat paw taps -> FORFEIT buzzer -> smug meow -> popcorn!
    m_d = matches["choiceD_catForfeit"]
    d_span = max(3.0, (t_forfeit + 1.8) - (t_d + 0.5))
    d_scale = d_span / max(1.0, m_d["duration"])
    for ev in m_d["events"]:
        et = t_d + 0.50 + ev["t"] * d_scale
        if et >= dur - 0.4:
            continue
        tp = ev["type"]
        if tp == "harddrop":
            add_tone(buf, et, 0.05, 340.0, 160.0, 0.10, "tri")
        elif tp.startswith("clear") or tp == "tspin":
            add_tone(buf, et, 0.18, 740.0, 1220.0, 0.15, "sine")

    for k in range(5):
        add_tone(buf, t_cat_step + k * 0.22, 0.075, 420.0 + k * 55.0, 180.0, 0.26, "tri")

    add_error_buzz(buf, t_forfeit - 0.05, amp=0.46)
    add_cat_meow(buf, t_forfeit + 0.68, amp=0.44)
    for pk in range(7):
        add_tone(buf, t_forfeit + 0.12 + pk * 0.11, 0.045, 920.0 + (pk % 3) * 260.0, 260.0, 0.19, "sine")

    pcm = array.array("h", [int(clamp(v, -0.98, 0.98) * 32767.0) for v in buf])
    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"[OK] Synthesized Episode 7 v2 Emotional Rollercoaster SFX ({dur:.2f}s @ 12kHz) -> {out_wav}")


if __name__ == "__main__":
    main()
