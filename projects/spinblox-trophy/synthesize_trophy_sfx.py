#!/usr/bin/env python3
"""
Pure-Python Stdlib 12 kHz Micro-SFX Bed for Episode 8 (projects/spinblox-trophy).
Synthesizes crisp Spin Blox piece clicks, 4-row combo anime energy charges,
tuna-lid foil pop (Clue #2), Rule #43 panic alarm ping, golden confetti chimes,
and Chef Cat's triumphant tiny gavel tap + meow!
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
    i1 = min(len(buf), i0 + n)
    ph = 0.0
    for i in range(i0, i1):
        u = (i - i0) / max(1, n)
        freq = f0 + (f1 - f0) * u
        ph += 2.0 * math.pi * freq / SR
        if wave_type == "tri":
            s = (2.0 / math.pi) * math.asin(math.sin(ph))
        elif wave_type == "sq":
            s = 0.65 if math.sin(ph) >= 0 else -0.65
        else:
            s = math.sin(ph)
        env = math.exp(-decay * u) * min(1.0, u * 40.0)
        buf[i] += s * amp * env


def add_noise_burst(buf, t0, dur, amp, decay=10.0, seed=17):
    i0 = max(0, int(round(t0 * SR)))
    n = int(round(dur * SR))
    i1 = min(len(buf), i0 + n)
    x = seed & 0xFFFFFFFF
    for i in range(i0, i1):
        u = (i - i0) / max(1, n)
        x = (1664525 * x + 1013904223) & 0xFFFFFFFF
        rnd = (x / 2147483648.0) - 1.0
        env = math.exp(-decay * u) * min(1.0, u * 35.0)
        buf[i] += rnd * amp * env


def add_meow(buf, t0, amp=0.52):
    # Cute bright Chef Cat victorious "MEOW!"
    add_tone(buf, t0, 0.34, 640.0, 1080.0, amp * 0.72, "sine", decay=3.2)
    add_tone(buf, t0 + 0.14, 0.36, 1080.0, 560.0, amp * 0.85, "tri", decay=4.5)
    add_tone(buf, t0 + 0.02, 0.42, 1280.0, 1520.0, amp * 0.25, "sine", decay=5.5)


def main():
    dur = float(sys.argv[1])
    matches_path = sys.argv[2]
    sync_path = sys.argv[3]
    out_wav = sys.argv[4]

    n_samples = int(math.ceil(dur * SR))
    buf = [0.0] * n_samples
    sync = json.load(open(sync_path, encoding="utf-8"))
    matches = json.load(open(matches_path, encoding="utf-8"))
    gf = matches["matches"]["grandFinalsRigged"]

    # 1. Cold-open 4 rhythmic shutter hits (0.0 -> 3.0s)
    for k, ts in enumerate((0.05, 0.78, 1.50, 2.25)):
        add_tone(buf, ts, 0.22, 140.0, 42.0, 0.46, "sine", decay=11.0)
        add_noise_burst(buf, ts, 0.07, 0.24, decay=28.0, seed=31 + k * 7)

    # 2. Rule #42 brass gavel seal stamp
    t_r42 = sync["t_rule42"] + 2.4
    add_tone(buf, t_r42, 0.40, 180.0, 44.0, 0.58, "sine", decay=7.0)
    add_tone(buf, t_r42, 0.25, 520.0, 390.0, 0.22, "tri", decay=9.0)

    # 3. Live Spin Blox hard-drop ticks & 4-row combo energy surges synced to match window!
    t_match0 = sync["t_match_rig"] + 0.5
    t_match1 = sync["t_twist1"] + 3.2
    match_span = max(2.0, t_match1 - t_match0)
    sim_dur = max(1.0, float(gf.get("koTime") or gf.get("duration") or 16.0))

    for ev in gf.get("events", []):
        et = t_match0 + (float(ev["t"]) / sim_dur) * match_span
        if et >= sync["t_drop_start"] - 0.08:
            continue
        if ev["type"] == "harddrop":
            add_tone(buf, et, 0.045, 340.0 if ev["side"] == "left" else 280.0, 120.0, 0.14, "tri", decay=34.0)
        elif ev["type"] == "rigged_junk":
            add_tone(buf, et, 0.35, 190.0, 58.0, 0.52, "sq", decay=8.0)
            add_noise_burst(buf, et, 0.22, 0.28, decay=12.0, seed=99)
        elif ev["type"] == "clear":
            ln = int(ev.get("lines", 1))
            if ln >= 3:
                # Big anime cyan energy chord + rising chime!
                for j, f in enumerate((523.25, 659.25, 783.99, 1046.5)):
                    add_tone(buf, et + j * 0.035, 0.38, f, f * 1.06, 0.24, "sine", decay=5.5)
                add_tone(buf, et, 0.28, 130.0, 48.0, 0.38, "sine", decay=9.0)
            else:
                add_tone(buf, et, 0.14, 587.3, 880.0, 0.18, "sine", decay=14.0)

    # 4. Clue #2 tiny foil tuna-can pop behind Gary's back!
    t_tuna = sync["t_match_rig"] + (sync["t_comeback"] - sync["t_match_rig"]) * 0.56
    add_tone(buf, t_tuna, 0.07, 1450.0, 2100.0, 0.28, "sine", decay=26.0)
    add_noise_burst(buf, t_tuna + 0.02, 0.08, 0.18, decay=22.0, seed=123)

    # 5. Twist #1 Rule #43 panic red-button buzzer + alarm ping
    t_btn = sync["t_twist1"] + 2.3
    add_tone(buf, t_btn, 0.24, 920.0, 460.0, 0.38, "sq", decay=7.0)
    add_tone(buf, t_btn + 0.18, 0.32, 160.0, 42.0, 0.52, "sine", decay=8.0)

    # 6. Twist #2 0.38s callback triple camera-shutter tick + massive golden boom + victory chimes!
    t_cb = sync["t_drop_end"] + 0.05
    for k in range(3):
        add_noise_burst(buf, t_cb + k * 0.12, 0.045, 0.30, decay=35.0, seed=200 + k)
    t_cat = sync["t_twist2_reveal"]
    add_tone(buf, t_cat, 0.55, 118.0, 34.0, 0.72, "sine", decay=5.5)
    add_meow(buf, t_cat + 0.22, amp=0.58)

    # 7. Payoff hologram dissolve sparkle + golden confetti pop + final tiny Chef Cat gavel tap!
    t_pay = sync["t_payoff"]
    for k, f in enumerate((523.25, 659.25, 783.99, 1046.5, 1318.5)):
        add_tone(buf, t_pay + 0.2 + k * 0.06, 0.45, f, f * 1.03, 0.22, "sine", decay=4.8)
    add_tone(buf, min(dur - 1.2, sync["t_payoff"] + 3.2), 0.14, 1180.0, 920.0, 0.34, "tri", decay=18.0)
    add_meow(buf, min(dur - 0.85, dur - 1.05), amp=0.52)

    pcm = array.array("h", [max(-32767, min(32767, int(v * 26000))) for v in buf])
    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"[SFX] Synthesized Episode 8 12k micro-SFX bed -> {out_wav} ({dur:.2f}s)")


if __name__ == "__main__":
    main()
