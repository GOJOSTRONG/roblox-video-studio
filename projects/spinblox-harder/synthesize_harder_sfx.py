#!/usr/bin/env python3
"""
Pure-Python Stdlib 12 kHz Emotional Rollercoaster SFX & Sad Cello/Rain Synthesizer (Episode 7)
Zero external deps (no numpy). Synthesizes:
  - Soft warm window rainfall ambience (Hook -> Choice A -> Choice B -> Choice C)
  - Warm aching slow D-minor cello string swells underneath Choice B & Choice C's grief peak
  - Subtle antique pendulum clock ticks during Choice C (expired invitations / hourglass!)
  - Crisp Spin Blox piece slide/rotate/hard-drop/clear chimes synced to Choice A & D
  - LOUD VINYL RECORD SCRATCH right after the 0.80s dead silence drop!
  - Hilarious Choice D comedy SFX: cat paw tap-tap-tap, goofy FORFEIT buzzer, smug cat meow & popcorn pops!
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
            # Rich warm bowed cello harmonics + subtle vibrato
            vib = 1.0 + 0.0045 * math.sin(2.0 * math.pi * 4.8 * (i / SR))
            p2 = ph * vib
            s = 0.58 * math.sin(p2) + 0.28 * math.sin(2.0 * p2) + 0.14 * math.sin(3.0 * p2) + 0.06 * math.sin(4.0 * p2)
            env = math.sin(min(1.0, u / 0.22) * math.pi * 0.5) * math.sin(min(1.0, (1.0 - u) / 0.28) * math.pi * 0.5)
        else:
            s = math.sin(ph)
        buf[i] += s * amp * env


def add_rain_bed(buf, t0, t1, amp=0.055):
    i0 = max(0, int(t0 * SR))
    i1 = min(len(buf), int(t1 * SR))
    rng = random.Random(7701)
    lp = 0.0
    lp2 = 0.0
    total = max(1, i1 - i0)
    for idx in range(i0, i1):
        u = (idx - i0) / float(total)
        env = min(1.0, u / 0.03) * min(1.0, (1.0 - u) / 0.02)
        n = rng.uniform(-1.0, 1.0)
        lp = lp * 0.72 + n * 0.28
        lp2 = lp2 * 0.92 + lp * 0.08
        # Gentle patter + occasional soft glass droplet
        drop = 0.0
        if rng.random() < 0.0018:
            drop = rng.uniform(0.35, 0.75)
        buf[idx] += (lp * 0.55 - lp2 * 0.25 + drop * 0.35) * amp * env


def add_record_scratch(buf, t0, amp=0.58):
    # Iconic bright DJ vinyl rip: rapid pitch whip up then sharp downward rip!
    i0 = max(0, int(t0 * SR))
    dur = 0.38
    n = int(dur * SR)
    i1 = min(len(buf), i0 + n)
    rng = random.Random(9921)
    ph = 0.0
    for i in range(i0, i1):
        u = (i - i0) / float(n)
        if u < 0.28:
            f = 420.0 + (u / 0.28) * 1950.0
        else:
            v = (u - 0.28) / 0.72
            f = 2370.0 * ((1.0 - v) ** 1.8) + 120.0
        ph += 2.0 * math.pi * f / SR
        grit = 0.22 * rng.uniform(-1.0, 1.0)
        s = (0.62 * math.sin(ph) + 0.32 * math.sin(ph * 2.03) + grit)
        env = math.sin(min(1.0, u / 0.06) * math.pi * 0.5) * ((1.0 - u) ** 0.75)
        buf[i] += s * amp * env


def add_cat_meow(buf, t0, amp=0.34):
    # Cute cheeky rising-then-falling cartoon cat meow ("mrr-ow!")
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


def add_error_buzz(buf, t0, amp=0.36):
    # Comedic dual-tone game FORFEIT buzzer ("BZZT-BONK!")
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

    t_a = sync["t_choice_a"]
    t_b = sync["t_choice_b"]
    t_c = sync["t_choice_c"]
    t_drop0 = sync["t_drop_start"]
    t_drop1 = sync["t_drop_end"]
    t_d = sync["t_choice_d"]
    t_cat_step = sync["t_cat_step"]
    t_forfeit = sync["t_forfeit"]

    # 1. Soft atmospheric window rainfall across Hook -> A -> B -> C (stops dead at t_drop0!)
    add_rain_bed(buf, 0.0, max(0.1, t_drop0 - 0.06), amp=0.052)

    # 2. Heartbreaking slow warm D-minor cello swells underneath Choice B & Choice C!
    #    Dm (D2/A2/F3) -> Bb (Bb1/F2/D3) -> F (F2/C3/A3) -> C (C2/G2/E3) -> Am (A1/E2/C3) -> Dm
    cello_prog = [
        (t_b + 0.8,  5.2, [146.83, 220.00, 349.23], 0.085),
        (t_b + 5.6,  5.4, [116.54, 174.61, 293.66], 0.095),
        (t_c + 0.4,  5.8, [146.83, 220.00, 349.23], 0.110),
        (t_c + 5.8,  5.8, [116.54, 174.61, 293.66], 0.125),
        (t_c + 11.2, 5.8, [130.81, 196.00, 329.63], 0.130),
        (t_c + 16.6, 5.8, [110.00, 164.81, 261.63], 0.138),
        (t_c + 21.8, max(2.2, t_drop0 - (t_c + 21.8) - 0.12), [146.83, 220.00, 329.63], 0.120),
    ]
    for ts, td, freqs, amp in cello_prog:
        if ts < t_drop0 - 0.2 and td > 0.4:
            for fi, fr in enumerate(freqs):
                add_tone(buf, ts, min(td, t_drop0 - ts - 0.06), fr, fr * 0.998, amp * (0.85 if fi == 0 else 0.58), "cello")

    # 3. Soft antique pendulum clock ticks during Choice C (time slipping away!)
    tk = t_c + 1.2
    tick_hi = True
    while tk < t_drop0 - 2.2:
        add_tone(buf, tk, 0.045, 1180.0 if tick_hi else 890.0, 420.0, 0.065, "tri")
        tick_hi = not tick_hi
        tk += 1.0

    # 4. Tender teardrop piano chime on Choice B ("Last online: 4 years ago") & Choice C reveal
    for tc in (sync["t_last_online"], sync["t_press_start"]):
        add_tone(buf, tc, 1.3, 587.33, 585.0, 0.12, "sine")
        add_tone(buf, tc + 0.02, 1.1, 880.00, 876.0, 0.06, "sine")

    # 5. Choice A Spin Blox piece clicks + painful misdrop thud!
    m_a = matches["choiceA_oneTileSlip"]
    a_span = max(2.0, t_b - t_a - 1.2)
    a_scale = a_span / max(1.0, m_a["duration"])
    for ev in m_a["events"]:
        et = t_a + 0.45 + ev["t"] * a_scale
        if et >= t_b - 0.25:
            continue
        tp = ev["type"]
        if tp == "harddrop":
            add_tone(buf, et, 0.055, 240.0, 110.0, 0.08, "tri")
        elif tp.startswith("clear") or tp == "tspin":
            add_tone(buf, et, 0.16, 620.0, 940.0, 0.11, "sine")
        elif tp == "ko":
            add_tone(buf, et, 0.48, 180.0, 58.0, 0.28, "saw")

    # 6. LOUD VINYL RECORD SCRATCH right after 0.80s dead silence drop -> Choice D comedy whiplash!
    add_record_scratch(buf, t_drop1 + 0.02, amp=0.62)

    # 7. Choice D fast happy Spin Blox drops -> hilarious cat paw taps -> FORFEIT buzzer -> smug meow -> popcorn pops!
    m_d = matches["choiceD_catForfeit"]
    d_span = max(3.0, (t_forfeit + 1.8) - (t_d + 0.5))
    d_scale = d_span / max(1.0, m_d["duration"])
    for ev in m_d["events"]:
        et = t_d + 0.55 + ev["t"] * d_scale
        if et >= dur - 0.4:
            continue
        tp = ev["type"]
        if tp == "harddrop":
            add_tone(buf, et, 0.05, 340.0, 160.0, 0.09, "tri")
        elif tp.startswith("clear") or tp == "tspin":
            add_tone(buf, et, 0.18, 740.0, 1220.0, 0.14, "sine")

    # Cute chaotic cat paw stomp taps right on phone screen!
    for k in range(5):
        add_tone(buf, t_cat_step + k * 0.22, 0.075, 420.0 + k * 55.0, 180.0, 0.22, "tri")

    # Goofy FORFEIT buzzer + smug cat meow + bursting popcorn pops!
    add_error_buzz(buf, t_forfeit - 0.05, amp=0.38)
    add_cat_meow(buf, t_forfeit + 0.72, amp=0.36)
    for pk in range(7):
        add_tone(buf, t_forfeit + 0.12 + pk * 0.11, 0.045, 920.0 + (pk % 3) * 260.0, 260.0, 0.16, "sine")

    pcm = array.array("h", [int(clamp(v, -0.98, 0.98) * 32767.0) for v in buf])
    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"[OK] Synthesized Episode 7 Emotional Rollercoaster SFX ({dur:.2f}s @ 12kHz) -> {out_wav}")


if __name__ == "__main__":
    main()
