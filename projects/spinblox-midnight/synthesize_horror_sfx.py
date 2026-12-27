#!/usr/bin/env python3
"""
100% Original Midnight Horror & Interactive Spin Blox SFX Synthesizer (Episode 4)
Zero copyrighted samples — synthesized deterministically:
  - Deep eerie Midnight Clocktower Bell Tolls (BONG... BONG...)!
  - Flickering Streetlamp Electric Buzz-Snap & Lights-Out Power Cut!
  - Sinister Low Shadow Lurch & Creaking Whisper Whoosh whenever Monster closes in!
  - Tense 1 Hz Curfew Clock Ticks & Chef Cat sharp warning HISS!
  - Massive Sub-Bass + Mid-Grit Twist Detonation Boom right after 0.000000 RMS silence!
  - Blinding Crystalline Light-Blast Shatter Chimes when Gary blasts the Monster back!
  - Eerie Cracked-Phone Static Glitch + Horror Violin Stinger on the final grin reveal!
"""
import array
import json
import math
import sys
import wave

SR = 12000
TWO_PI = 2.0 * math.pi


def add_tone(buf, n, t0, dur, f0, f1=None, amp=0.35, wave_type="sine", decay=6.0, pan=0.0):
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
        if wave_type == "sine":
            s = math.sin(ph)
        elif wave_type == "square":
            s = 0.7 if math.sin(ph) >= 0 else -0.7
        elif wave_type == "tri":
            s = (2.0 / math.pi) * math.asin(math.sin(ph))
        elif wave_type == "fm":
            s = math.sin(ph + 2.4 * math.sin(ph * 2.5))
        else:
            s = math.sin(ph) + 0.4 * math.sin(ph * 2.0)
        val = s * env * amp
        buf[idx * 2] += val * lg
        buf[idx * 2 + 1] += val * rg


def add_noise(buf, n, t0, dur, amp=0.25, decay=8.0, hp=False, pan=0.0):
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
        s = (rnd - prev) * 0.68 if hp else (rnd * 0.4 + prev * 0.6)
        prev = rnd
        u = k / max(1, cnt)
        env = math.exp(-u * decay) * min(1.0, k / max(1.0, SR * 0.005))
        val = s * env * amp
        buf[idx * 2] += val * lg
        buf[idx * 2 + 1] += val * rg


def stamp_church_bell(buf, n, t, amp=0.44):
    """Deep ominous Gothic midnight clocktower toll (BONG!)."""
    for f, a, dec in ((146.83, amp, 2.2), (293.66, amp * 0.55, 2.8), (352.0, amp * 0.35, 3.6), (587.33, amp * 0.22, 4.4)):
        add_tone(buf, n, t, 2.4, f, f * 0.996, amp=a, wave_type="sine", decay=dec, pan=0.0)


def stamp_lamp_flicker_off(buf, n, t, pan=0.0):
    """Electric streetlamp buzz-spark + chilling power-cut THUNK!"""
    add_noise(buf, n, t, 0.14, amp=0.28, decay=10.0, hp=True, pan=pan)
    add_tone(buf, n, t, 0.12, 120, 60, amp=0.30, wave_type="square", decay=11.0, pan=pan)
    add_tone(buf, n, t + 0.10, 0.24, 180, 42, amp=0.45, wave_type="sine", decay=7.5, pan=pan)


def stamp_monster_boom(buf, n, t, amp=0.68):
    """Chilling sub-bass + mid-grit horror reveal boom (audible on phone speakers!)."""
    add_tone(buf, n, t, 0.95, 58, 30, amp=amp, wave_type="sine", decay=2.6, pan=0.0)
    add_tone(buf, n, t, 0.55, 116, 62, amp=amp * 0.58, wave_type="fm", decay=4.2, pan=0.0)
    add_tone(buf, n, t, 0.42, 622, 587, amp=amp * 0.22, wave_type="tri", decay=3.6, pan=0.15)
    add_noise(buf, n, t, 0.36, amp=amp * 0.32, decay=5.5, hp=False, pan=0.0)


def stamp_light_shatter(buf, n, t, power=1.0):
    """Blinding golden-cyan light-blast shattering darkness backward!"""
    add_tone(buf, n, t, 0.44, 150, 48, amp=0.52 * power, wave_type="sine", decay=3.8, pan=-0.1)
    for j, f in enumerate((880.0, 1174.66, 1396.91, 1760.0, 2349.32)):
        add_tone(buf, n, t + j * 0.028, 0.48, f, f * 1.04, amp=0.30 * power, wave_type="sine", decay=3.6, pan=(j % 2 - 0.5) * 0.6)


def stamp_cat_hiss(buf, n, t):
    """Sharp protective cat warning hiss at the pitch-black shadow!"""
    add_noise(buf, n, t, 0.34, amp=0.38, decay=4.2, hp=True, pan=-0.28)
    add_tone(buf, n, t, 0.26, 2200, 1480, amp=0.18, wave_type="fm", decay=6.0, pan=-0.28)


def stamp_sfx(buf, n, kind, t, side=0, extra=0):
    pan = -0.35 if side == 1 else (0.35 if side == 2 else 0.0)
    pent = [587.33, 698.46, 880.0, 1046.5, 1174.66, 1396.91, 1760.0, 2093.0]
    if kind == "harddrop":
        add_tone(buf, n, t, 0.09, 185, 58, amp=0.32, wave_type="sine", decay=9.5, pan=pan)
    elif kind == "clear1":
        f = pent[min(len(pent) - 1, max(0, int(extra)))]
        add_tone(buf, n, t, 0.22, f, f * 1.1, amp=0.28, wave_type="tri", decay=5.5, pan=pan)
    elif kind == "clear2":
        for j, f in enumerate((587.33, 739.99, 880.0)):
            add_tone(buf, n, t + j * 0.03, 0.26, f, f * 1.03, amp=0.28, wave_type="tri", decay=5.0, pan=pan)
    elif kind == "clear3":
        stamp_light_shatter(buf, n, t, 0.88)
    elif kind in ("clear4", "tspin"):
        stamp_light_shatter(buf, n, t, 1.15)
    elif kind == "garbage_out":
        add_tone(buf, n, t, 0.28, 920 if side == 1 else 320, 280 if side == 1 else 78, amp=0.26, wave_type="fm", decay=4.8, pan=pan)
    elif kind == "garbage_in":
        add_tone(buf, n, t, 0.26, 145, 38, amp=0.46, wave_type="sine", decay=6.0, pan=pan)
        if side == 1:
            stamp_lamp_flicker_off(buf, n, t + 0.02, pan=-0.2)
    elif kind == "slomo_in":
        add_tone(buf, n, t, 0.42, 240, 44, amp=0.58, wave_type="sine", decay=2.6, pan=0.0)
    elif kind == "slomo_peak":
        stamp_light_shatter(buf, n, t, 1.2)
    elif kind == "slomo_out":
        add_tone(buf, n, t, 0.28, 74, 340, amp=0.34, wave_type="tri", decay=4.2, pan=0.0)
    elif kind == "countdown":
        add_tone(buf, n, t, 0.16, 440.0, 440.0, amp=0.34, wave_type="square", decay=6.2, pan=0.0)
    elif kind == "go_horn":
        stamp_monster_boom(buf, n, t, 0.54)
    elif kind == "ko":
        add_tone(buf, n, t, 0.65, 130, 32, amp=0.76, wave_type="sine", decay=2.6, pan=0.0)
        add_noise(buf, n, t, 0.40, amp=0.34, decay=4.2, hp=False, pan=0.0)


def build_sfx(dur, matches, sync, out_wav):
    n = int(math.ceil(dur * SR))
    fbuf = [0.0] * (n * 2)

    # 1. Cold-Open 4 Rapid Horror Shutter Booms + Midnight Clocktower Bells + Deadbolt Lock!
    t_dr = sync.get("t_drone", 3.4)
    for k in range(4):
        tk0 = (k / 4.0) * t_dr
        add_noise(fbuf, n, tk0, 0.10, amp=0.34, decay=14.0, hp=True, pan=(k % 2 - 0.5) * 0.4)
        add_tone(fbuf, n, tk0, 0.24, 92, 34, amp=0.46, wave_type="sine", decay=6.0, pan=0.0)
    stamp_church_bell(fbuf, n, t_dr + 0.3, 0.42)
    stamp_lamp_flicker_off(fbuf, n, t_dr + 2.2)
    # Sharp metallic deadbolt lock click when narrator says "locks their bedroom door"!
    add_tone(fbuf, n, t_dr + 4.2, 0.06, 1480, 920, amp=0.36, wave_type="square", decay=18.0, pan=-0.2)
    add_tone(fbuf, n, t_dr + 4.32, 0.08, 620, 420, amp=0.34, wave_type="tri", decay=14.0, pan=-0.2)

    # 2. Briggs First Loss Rumor -> Lights Snap Out + Pitch-Black Monster Grin Boom!
    stamp_sfx(fbuf, n, "ko", sync["t_briggs_ko"], side=1)
    stamp_lamp_flicker_off(fbuf, n, sync["t_briggs_ko"] + 0.08)
    stamp_monster_boom(fbuf, n, sync["t_rumor_grin"], 0.66)

    # 3. Tonight's Survivors (Pearl & Tom light-clear safe chimes!)
    stamp_light_shatter(fbuf, n, sync["t_pearl_ko"], 0.72)
    stamp_light_shatter(fbuf, n, sync["t_tom_ko"], 0.78)

    # 4. Gary Curfew Phone Buzz + Chef Cat Hiss + Windowpane Claw-Tap & Towering Monster Reveal Boom!
    for bz in (0.0, 0.22):
        add_tone(fbuf, n, sync["t_curfew"] + 0.55 + bz, 0.16, 158, 152, amp=0.34, wave_type="square", decay=6.5, pan=-0.15)
    stamp_cat_hiss(fbuf, n, sync["t_cat_hiss"])
    # Eerie windowpane claw-tap + glass creak right before reveal boom!
    for ct in (0.0, 0.18, 0.34):
        add_tone(fbuf, n, sync["t_monster_reveal"] - 0.45 + ct, 0.05, 1920, 1280, amp=0.30, wave_type="tri", decay=22.0, pan=0.1)
    stamp_monster_boom(fbuf, n, sync["t_monster_reveal"], 0.74)

    # 5. Interactive Midnight Spin Blox Survival Showdown!
    t_tourney = sync["t_tourney_start"]
    t_drop0   = sync["t_drop_start"]
    t_drop1   = sync["t_drop_end"]
    t_victory = sync["t_victory"]

    for dt_c in (0.0, 0.38, 0.76):
        stamp_sfx(fbuf, n, "countdown", t_tourney + dt_c)
    stamp_sfx(fbuf, n, "go_horn", t_tourney + 1.12)

    # Crisp 1 Hz doom clock tick during Phase 1 tension!
    tk = t_tourney + 1.5
    while tk < t_drop0 - 0.3:
        add_tone(fbuf, n, tk, 0.035, 1950, 1200, amp=0.14, wave_type="tri", decay=22.0, pan=0.0)
        tk += 0.95

    sf = matches["midnightSurvivalFinal"]
    sw_vt, ko_vt = sf["switchMatchVt"], sf["koMatchVt"]
    p1_dur = max(0.5, t_drop0 - (t_tourney + 0.85))
    p2_dur = max(0.5, t_victory - t_drop1)

    def vt_to_real(vt):
        if vt <= sw_vt:
            return (t_tourney + 0.85) + (vt / max(0.1, sw_vt)) * p1_dur
        return t_drop1 + ((vt - sw_vt) / max(0.1, ko_vt - sw_vt)) * p2_dur

    # Massive Sub-Bass + Light Detonation right as silence drop breaks!
    stamp_monster_boom(fbuf, n, t_drop1 + 0.02, 0.64)
    stamp_light_shatter(fbuf, n, t_drop1 + 0.05, 0.92)

    last_hd = -9.0
    p1_step = 0
    for ev in sf["events"]:
        rt = vt_to_real(ev["matchVt"])
        if t_drop0 - 0.02 <= rt <= t_drop1 + 0.02:
            continue
        et = ev["type"]
        if et == "harddrop":
            if rt - last_hd < 0.15:
                continue
            last_hd = rt
            stamp_sfx(fbuf, n, "harddrop", rt, side=ev["side"])
        elif et in ("clear1", "clear2", "clear3", "clear4", "tspin", "garbage_out", "garbage_in"):
            if ev["side"] == 1 and rt > t_drop1 and et.startswith("clear"):
                p1_step += 1
            stamp_sfx(fbuf, n, et, rt, side=ev["side"], extra=p1_step)

    for m in sf["slomoMarks"]:
        t0, tp, t1 = vt_to_real(m["startVt"]), vt_to_real(m["matchVt"]), vt_to_real(m["endVt"])
        if t0 > t_drop1:
            stamp_sfx(fbuf, n, "slomo_in", t0)
            stamp_sfx(fbuf, n, "slomo_peak", tp)
            stamp_sfx(fbuf, n, "slomo_out", max(tp + 0.16, t1 - 0.12))

    # 6. Sunrise Banishment -> CHILLING CRACKED-PHONE GLITCH & FINAL GRIN STINGER BOOM!
    stamp_light_shatter(fbuf, n, t_victory, 1.25)
    t_st = sync["t_phone_stinger"]
    add_noise(fbuf, n, t_st, 0.18, amp=0.38, decay=9.0, hp=True, pan=0.0)
    stamp_monster_boom(fbuf, n, t_st + 0.95, 0.78)
    add_tone(fbuf, n, t_st + 0.95, 1.15, 740.0, 784.0, amp=0.22, wave_type="tri", decay=2.2, pan=0.0)

    # Hard-zero silence drop window
    i0 = max(0, int(round((t_drop0 - 0.015) * SR)))
    i1 = min(n, int(round((t_drop1 + 0.010) * SR)))
    for i in range(i0 * 2, i1 * 2):
        fbuf[i] = 0.0

    pcm = array.array("h", [max(-32767, min(32767, int(math.tanh(v) * 26500))) for v in fbuf])
    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"[OK] Synthesized Midnight Horror & Spin Blox SFX ({dur:.2f}s) -> {out_wav}")


if __name__ == "__main__":
    dur = float(sys.argv[1])
    matches = json.load(open(sys.argv[2], encoding="utf-8"))
    sync = json.load(open(sys.argv[3], encoding="utf-8"))
    build_sfx(dur, matches, sync, sys.argv[4])
