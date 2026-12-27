#!/usr/bin/env python3
"""
Precision Procedural Gameplay & Footstep SFX Layer (Episode 5 — Spin Blox Hallway)
Synthesizes crisp tile footsteps synced to walk/sprint phases, Spin Blox piece drops & clears,
fluorescent ceiling bulb pops, elevator floor dings, and smartphone buzzes — designed to sit
cleanly underneath our 24 real recorded studio foley SFX (scream, heavy impacts, door slam,
monster breath/growl/roar, whooshes, glass break, sparkle blasts).
"""
import array
import json
import math
import sys
import wave

SR = 12000
TWO_PI = 2.0 * math.pi


def add_tone(buf, n, t0, dur, f0, f1=None, amp=0.32, wtype="sine", decay=6.0, pan=0.0):
    if f1 is None:
        f1 = f0
    i0 = int(round(t0 * SR))
    cnt = int(round(dur * SR))
    lg = 1.0 - max(0.0, pan) * 0.45
    rg = 1.0 - max(0.0, -pan) * 0.45
    ph = 0.0
    for k in range(cnt):
        idx = i0 + k
        if idx < 0 or idx >= n:
            continue
        u = k / max(1, cnt)
        f = f0 + (f1 - f0) * u
        ph += TWO_PI * f / SR
        env = math.exp(-u * decay) * min(1.0, k / max(1.0, SR * 0.004))
        if wtype == "sine":
            s = math.sin(ph)
        elif wtype == "tri":
            s = (2.0 / math.pi) * math.asin(math.sin(ph))
        elif wtype == "square":
            s = 0.7 if math.sin(ph) >= 0 else -0.7
        else:
            s = math.sin(ph + 2.1 * math.sin(ph * 2.4))
        v = s * env * amp
        buf[idx * 2] += v * lg
        buf[idx * 2 + 1] += v * rg


def add_noise(buf, n, t0, dur, amp=0.22, decay=9.0, hp=False, pan=0.0):
    i0 = int(round(t0 * SR))
    cnt = int(round(dur * SR))
    lg = 1.0 - max(0.0, pan) * 0.45
    rg = 1.0 - max(0.0, -pan) * 0.45
    seed = (i0 * 7919 + 1337) & 0x7FFFFFFF
    prev = 0.0
    for k in range(cnt):
        idx = i0 + k
        if idx < 0 or idx >= n:
            continue
        seed = (seed * 1103515245 + 12345) & 0x7FFFFFFF
        rnd = (seed / 1073741824.0) - 1.0
        s = (rnd - prev) * 0.70 if hp else (rnd * 0.4 + prev * 0.6)
        prev = rnd
        u = k / max(1, cnt)
        env = math.exp(-u * decay) * min(1.0, k / max(1.0, SR * 0.004))
        v = s * env * amp
        buf[idx * 2] += v * lg
        buf[idx * 2 + 1] += v * rg


def stamp_footstep(buf, n, t, heavy=False, pan=0.0):
    """Crisp wet-tile corridor sneaker/heel footstep with subtle concrete slap."""
    amp = 0.30 if heavy else 0.18
    add_tone(buf, n, t, 0.075, 165 if heavy else 195, 58, amp=amp, wtype="sine", decay=11.0, pan=pan)
    add_noise(buf, n, t, 0.055, amp=amp * 0.65, decay=14.0, hp=True, pan=pan)


def stamp_phone_buzz(buf, n, t):
    for dt in (0.0, 0.22):
        add_tone(buf, n, t + dt, 0.15, 152, 148, amp=0.30, wtype="square", decay=2.5, pan=0.0)
        add_tone(buf, n, t + dt, 0.15, 304, 296, amp=0.14, wtype="sine", decay=3.0, pan=0.0)


def stamp_elevator_ding(buf, n, t, pitch=1.0):
    f1, f2 = 1318.5 * pitch, 1046.5 * pitch
    add_tone(buf, n, t, 0.85, f1, f1, amp=0.34, wtype="sine", decay=2.8)
    add_tone(buf, n, t + 0.26, 1.05, f2, f2, amp=0.32, wtype="sine", decay=2.5)


def stamp_bulb_pop(buf, n, t, pan=0.0):
    add_noise(buf, n, t, 0.09, amp=0.32, decay=11.0, hp=True, pan=pan)
    add_tone(buf, n, t, 0.08, 420, 95, amp=0.28, wtype="fm", decay=10.0, pan=pan)


def stamp_game_sfx(buf, n, kind, t, side=0, extra=0):
    pan = -0.35 if side == 1 else (0.35 if side == 2 else 0.0)
    pent = [587.33, 698.46, 880.0, 1046.5, 1174.66, 1396.91, 1760.0]
    if kind == "rotate":
        add_tone(buf, n, t, 0.045, 720, 880, amp=0.11, wtype="tri", decay=14.0, pan=pan)
    elif kind == "harddrop":
        add_tone(buf, n, t, 0.085, 185, 58, amp=0.26, wtype="sine", decay=9.5, pan=pan)
    elif kind == "clear1":
        f = pent[min(len(pent) - 1, max(0, int(extra)))]
        add_tone(buf, n, t, 0.20, f, f * 1.08, amp=0.25, wtype="tri", decay=5.5, pan=pan)
    elif kind == "clear2":
        for j, f in enumerate((587.33, 739.99, 880.0)):
            add_tone(buf, n, t + j * 0.028, 0.24, f, f * 1.03, amp=0.25, wtype="tri", decay=5.0, pan=pan)
    elif kind in ("clear3", "clear4", "tspin"):
        for j, f in enumerate((698.46, 880.0, 1046.5, 1396.91, 1760.0)):
            add_tone(buf, n, t + j * 0.025, 0.34, f, f * 1.03, amp=0.28, wtype="sine", decay=3.8, pan=pan)
    elif kind == "garbage_hit":
        add_tone(buf, n, t, 0.22, 130, 44, amp=0.34, wtype="fm", decay=6.0, pan=pan)
        stamp_bulb_pop(buf, n, t + 0.03, pan=-pan)


def main():
    dur = float(sys.argv[1])
    matches = json.load(open(sys.argv[2], encoding="utf-8"))
    sync = json.load(open(sys.argv[3], encoding="utf-8"))
    out_wav = sys.argv[4]

    n = int(math.ceil(dur * SR))
    buf = [0.0] * (n * 2)

    t_blackout  = sync["t_blackout"]
    t_pearl     = sync["t_pearl"]
    t_tom       = sync["t_tom"]
    t_briggs    = sync["t_briggs"]
    t_phone_drop = sync["t_briggs_drop"]
    t_gary_walk = sync["t_gary_walk"]
    t_steps     = sync["t_first_steps"]
    t_sprint    = sync["t_sprint_start"]
    t_exit      = sync["t_exit_start"]
    t_drop0     = sync["t_drop_start"]
    t_drop1     = sync["t_drop_end"]
    t_elev      = sync["t_elevator_start"]
    t_buzz_end  = sync["t_final_buzz"]

    # Ceiling blackout bulb clicks during Act 1
    for k in range(6):
        stamp_bulb_pop(buf, n, t_blackout + 2.2 + k * 0.72, pan=((k % 2) - 0.5) * 0.5)

    # Pearl calm walking footsteps (Earth-gravity ~1.85 Hz stride)
    t_f = t_pearl + 1.0
    step_i = 0
    while t_f < t_tom - 1.2:
        stamp_footstep(buf, n, t_f, heavy=False, pan=-0.15 if step_i % 2 == 0 else 0.15)
        t_f += 0.54
        step_i += 1
    stamp_elevator_ding(buf, n, t_tom - 1.1, 1.0)

    # Briggs Phone 3-bounce Earth-gravity clatter (g=9.81, e=0.44 => t_impacts: 0.44s, 0.82s, 0.99s!)
    for dt_b, a_b in ((0.0, 0.24), (0.44, 0.34), (0.82, 0.22), (0.99, 0.14)):
        add_tone(buf, n, t_phone_drop + dt_b, 0.08, 680, 260, amp=a_b, wtype="fm", decay=11.0)
        add_noise(buf, n, t_phone_drop + dt_b, 0.06, amp=a_b * 0.7, decay=12.0, hp=True)

    # Gary floor 4 phone buzz + accelerating walking -> echoing heavy footsteps -> full-speed sprint!
    stamp_phone_buzz(buf, n, t_gary_walk + 2.4)
    t_f = t_gary_walk + 4.8
    idx = 0
    while t_f < t_sprint:
        heavy = t_f >= t_steps
        dt_step = 0.48 if not heavy else max(0.28, 0.46 - (t_f - t_steps) * 0.04)
        stamp_footstep(buf, n, t_f, heavy=heavy, pan=-0.22 if idx % 2 == 0 else 0.22)
        t_f += dt_step
        idx += 1

    # Full-speed athletic sprint footsteps right up to sneaker skid-stop at t_drop0!
    t_f = t_sprint + 0.15
    idx = 0
    while t_f < t_drop0 - 0.18:
        stamp_footstep(buf, n, t_f, heavy=True, pan=-0.26 if idx % 2 == 0 else 0.26)
        t_f += 0.265
        idx += 1

    # Act 7 sprint-back footsteps into elevator!
    t_f = t_drop1 + 5.8
    idx = 0
    while t_f < t_elev - 0.15:
        stamp_footstep(buf, n, t_f, heavy=True, pan=-0.26 if idx % 2 == 0 else 0.26)
        t_f += 0.255
        idx += 1

    # Elevator floor dings (4 -> 3 -> 2) & chilling final "1 FT AWAY" phone buzz!
    stamp_elevator_ding(buf, n, t_elev + 2.6, 1.0)
    stamp_elevator_ding(buf, n, t_elev + 4.2, 0.94)
    stamp_phone_buzz(buf, n, t_buzz_end)

    # Map authentic Spin Blox match gameplay events cleanly into the active windows!
    def map_short_match(key, seg0, seg1):
        m = matches[key]
        mdur = max(0.1, float(m["duration"]))
        for ev in m.get("events", []):
            et = seg0 + (float(ev["t"]) / mdur) * (seg1 - seg0)
            if t_drop0 - 0.05 <= et <= t_drop1 + 0.05:
                continue
            stamp_game_sfx(buf, n, ev["type"], et, side=ev.get("side", 1), extra=ev.get("lines", 1))

    map_short_match("pearlFloor3Walk", t_pearl + 2.0, t_tom - 1.5)
    map_short_match("tomFloor2Save",   t_tom + 0.6,   t_briggs - 0.8)
    map_short_match("briggsFloor4Drop", t_briggs + 2.5, t_phone_drop)

    # Main corridor survival match mapped across Act 5 + Act 6 (s05 -> drop_reveal)!
    sf = matches["corridorSurvivalFinal"]
    m_dur = max(1.0, float(sf["duration"]))
    span = max(2.0, (t_drop0 - 0.15) - t_sprint)
    for ev in sf.get("events", []):
        et = t_sprint + (float(ev["matchVt"]) / m_dur) * span
        if t_drop0 - 0.05 <= et <= t_drop1 + 0.05:
            continue
        if ev["type"] == "move":
            continue
        stamp_game_sfx(buf, n, ev["type"], et, side=ev.get("side", 1), extra=ev.get("lines", 1))

    # Hard-zero dead silence window
    f0 = max(0, int(round((t_drop0 - 0.02) * SR)))
    f1 = min(n, int(round((t_drop1 + 0.015) * SR)))
    for i in range(f0 * 2, f1 * 2):
        buf[i] = 0.0

    pcm = array.array("h", [max(-32767, min(32767, int(math.tanh(v) * 26000))) for v in buf])
    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"[OK] Synthesized Episode 5 Footsteps & Spin Blox Gameplay SFX ({dur:.2f}s) -> {out_wav}")


if __name__ == "__main__":
    main()
