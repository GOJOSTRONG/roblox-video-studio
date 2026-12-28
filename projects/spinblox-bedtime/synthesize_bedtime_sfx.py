#!/usr/bin/env python3
"""
Pure-Python Zero-Dependency 12 kHz Micro-SFX Layer (Episode 6 — Bedtime Horror)
Generates exact timestamp-locked UI & physical micro-foley cues (clock ticks, lamp switch
click, shutter knocks, glass finger taps, Spin Blox piece drops/clears/KOs, low sub booms)
to layer cleanly beneath the real recorded foley SFX and terminal_dissonance.mp3!
"""
import array
import json
import math
import sys
import wave

SR = 12000


def add_tone(buf, t0, dur, f0, f1, amp, wave_type="sine", decay=6.0):
    i0 = max(0, int(round(t0 * SR)))
    n = int(round(dur * SR))
    n = min(n, len(buf) - i0)
    if n <= 0:
        return
    phase = 0.0
    for k in range(n):
        u = k / max(1, n - 1)
        freq = f0 + (f1 - f0) * u
        phase += 2.0 * math.pi * freq / SR
        env = math.exp(-decay * u) * min(1.0, k / 18.0)
        if wave_type == "sine":
            s = math.sin(phase)
        elif wave_type == "tri":
            s = (2.0 / math.pi) * math.asin(math.sin(phase))
        else:
            s = 1.0 if math.sin(phase) >= 0 else -1.0
        buf[i0 + k] += amp * env * s


def add_noise_burst(buf, t0, dur, amp, decay=18.0, seed=17):
    i0 = max(0, int(round(t0 * SR)))
    n = min(int(round(dur * SR)), len(buf) - i0)
    if n <= 0:
        return
    x = seed & 0x7FFFFFFF
    for k in range(n):
        x = (1103515245 * x + 12345) & 0x7FFFFFFF
        rnd = (x / 1073741824.0) - 1.0
        u = k / max(1, n - 1)
        buf[i0 + k] += amp * math.exp(-decay * u) * rnd


def main():
    dur = float(sys.argv[1])
    matches = json.load(open(sys.argv[2], encoding="utf-8"))
    sync = json.load(open(sys.argv[3], encoding="utf-8"))
    out_wav = sys.argv[4]

    n_samples = int(math.ceil(dur * SR))
    buf = [0.0] * n_samples

    # 1. Daytime Spin Blox pleasant crisp chimes during Act 1
    t_day = sync["t_daytime"]
    t_sun = sync["t_sunset"]
    day_sim = matches["daytimeFriendlyWin"]
    day_span = max(1.0, (t_sun - 1.0) - (t_day + 5.2))
    for ev in day_sim.get("events", []):
        if ev["type"] == "harddrop" and ev["side"] == 1:
            et = t_day + 5.2 + (ev["t"] / max(0.1, day_sim["duration"])) * day_span
            add_tone(buf, et, 0.06, 460, 290, 0.14, "tri", 18.0)
        elif ev["type"].startswith("clear") and ev["side"] == 1:
            et = t_day + 5.2 + (ev["t"] / max(0.1, day_sim["duration"])) * day_span
            add_tone(buf, et, 0.22, 660, 990, 0.22, "sine", 7.0)

    # 2. Sunset wooden shutter slams & deadbolt lock clicks!
    t_shutter = sync["t_shutters"]
    for i, off in enumerate((0.0, 0.45, 0.92)):
        add_noise_burst(buf, t_shutter + off, 0.08, 0.36, 22.0, 101 + i)
        add_tone(buf, t_shutter + off, 0.14, 150, 62, 0.42, "sine", 14.0)
    # Metallic deadbolt lock click
    add_tone(buf, t_shutter + 1.55, 0.05, 1650, 1100, 0.28, "sq", 26.0)
    add_tone(buf, t_shutter + 1.66, 0.06, 2100, 1450, 0.26, "sq", 24.0)

    # 3. Bedroom lamp switch click & ominous bedside clock ticks leading into 12:00!
    t_bed = sync["t_gary_bed"]
    t_l1 = sync["t_loss1"]
    add_tone(buf, t_bed + 0.35, 0.04, 1900, 900, 0.28, "sq", 32.0)
    # Clock ticks counting up to 12:00
    tick_t = max(t_bed + 0.8, t_l1 - 4.0)
    k = 0
    while tick_t < t_l1 - 0.15:
        add_tone(buf, tick_t, 0.035, 1400 if k % 2 == 0 else 1120, 700, 0.20, "tri", 38.0)
        tick_t += 0.50
        k += 1
    # Midnight chime toll at 12:00 sharp!
    add_tone(buf, t_l1, 1.35, 220.0, 218.0, 0.34, "sine", 2.8)
    add_tone(buf, t_l1, 0.90, 440.0, 437.0, 0.18, "sine", 4.0)

    # 4. Midnight Loss Streak 1, 2, 3 live game drop ticks, garbage slams & loss buzzers!
    for key, t_start, t_end in [
        ("midnightLoss1", sync["t_loss1"] + 0.4, sync["t_window_eyes"] - 0.2),
        ("midnightLoss2", sync["t_loss2"] + 0.2, sync["t_glass_tap"] - 0.2),
        ("midnightLoss3", sync["t_loss3"] + 0.2, sync["t_lamp_dies"] - 0.1),
    ]:
        sim = matches[key]
        span = max(1.0, t_end - t_start)
        for ev in sim.get("events", []):
            et = t_start + (ev["t"] / max(0.1, sim["duration"])) * span
            if ev["type"] == "harddrop":
                add_tone(buf, et, 0.045, 380, 190, 0.14, "tri", 22.0)
            elif ev["type"] == "garbage_in" and ev["side"] == 1:
                add_tone(buf, et, 0.18, 125, 48, 0.36, "sine", 10.0)
                add_noise_burst(buf, et, 0.08, 0.20, 20.0, 333)
            elif ev["type"] == "ko":
                # Chilling low descending loss buzzer!
                add_tone(buf, et, 0.48, 220, 78, 0.44, "sq", 5.5)
                add_tone(buf, et, 0.65, 92, 38, 0.52, "sine", 4.2)

    # 5. Crisp eerie TAP... TAP... TAP... on glass windowpane!
    t_tap = sync["t_glass_tap"]
    for i, off in enumerate((0.0, 0.38, 0.76)):
        add_tone(buf, t_tap + off, 0.045, 2450, 1750, 0.42, "sine", 34.0)
        add_noise_burst(buf, t_tap + off, 0.03, 0.26, 40.0, 500 + i)

    # 6. Bedside lamp buzz & pop dying right before silence drop!
    t_lamp = sync["t_lamp_dies"]
    add_tone(buf, t_lamp - 0.22, 0.18, 120, 118, 0.26, "sq", 6.0)
    add_noise_burst(buf, t_lamp, 0.09, 0.46, 28.0, 777)
    add_tone(buf, t_lamp, 0.14, 620, 95, 0.34, "sine", 18.0)

    # 7. Sub-bass terror boom right after 0.58s dead silence when monster stands beside bed!
    t_m = sync["t_drop_end"] + 0.02
    add_tone(buf, t_m, 1.45, 72, 34, 0.72, "sine", 2.4)
    add_noise_burst(buf, t_m, 0.16, 0.32, 16.0, 888)

    # 8. Subtle chilling low pulse when peeking under the broken bed at the very end!
    t_under = sync["t_under_bed"]
    add_tone(buf, t_under, 1.40, 64, 36, 0.52, "sine", 2.5)

    # Zero out exact silence drop window so SFX never leaks into dead silence!
    d0 = max(0, int(round((sync["t_drop_start"] - 0.015) * SR)))
    d1 = min(n_samples, int(round((sync["t_drop_end"] + 0.008) * SR)))
    for i in range(d0, d1):
        buf[i] = 0.0

    pcm = array.array("h", [max(-32000, min(32000, int(v * 26000))) for v in buf])
    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"[OK] Synthesized bedtime micro-SFX -> {out_wav} ({dur:.2f}s @ 12kHz)")


if __name__ == "__main__":
    main()
