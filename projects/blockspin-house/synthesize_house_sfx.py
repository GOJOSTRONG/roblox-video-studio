#!/usr/bin/env python3
"""
100% Original Interactive House-Upgrade & 60 FPS BlockSpin SFX Synthesizer (Episode 3)
Zero copyrighted samples — every sound synthesized deterministically:
  - Joyous House-Drop THUMP + Sparkling Upgrade Chime DING-DING! synced to EVERY house pop-in!
  - Comical hollow Cardboard Box flop + tin can clatter!
  - Pirate metal hook CLINK-CLINK!
  - Adorable Chef Cat "ACHOO!" sneeze right before the exact 0.000000 RMS silence drop!
  - Rising Dopamine Pentatonic Combo Pitch Ladder during Gary's Sky Castle comeback!
  - Comical private Raincloud thunder-puff + pitter-patter raindrops on Briggs!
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
            s = math.sin(ph + 2.2 * math.sin(ph * 2.5))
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
        s = (rnd - prev) * 0.65 if hp else (rnd * 0.4 + prev * 0.6)
        prev = rnd
        u = k / max(1, cnt)
        env = math.exp(-u * decay) * min(1.0, k / max(1.0, SR * 0.006))
        val = s * env * amp
        buf[idx * 2] += val * lg
        buf[idx * 2 + 1] += val * rg


def stamp_house_upgrade(buf, n, t, tier="med"):
    """Satisfying Cartoon House Drop THUMP + Sparkling Upgrade Chime DING-DING!"""
    add_tone(buf, n, t, 0.24, 155, 52, amp=0.46, wave_type="sine", decay=7.5, pan=0.0)
    add_tone(buf, n, t + 0.04, 0.14, 320, 680, amp=0.30, wave_type="tri", decay=8.5, pan=0.0)
    for k, dt in enumerate((0.08, 0.17)):
        fb = 1760.0 if k == 0 else 2349.32
        add_tone(buf, n, t + dt, 0.46, fb, fb, amp=0.46, wave_type="sine", decay=3.8, pan=-0.12 + k * 0.24)
        add_tone(buf, n, t + dt, 0.34, fb * 2.0, fb * 2.0, amp=0.22, wave_type="sine", decay=5.2, pan=-0.12 + k * 0.24)
    ladder = [932.33, 1046.5, 1174.66, 1396.91, 1568.0, 1864.66, 2093.0, 2349.32]
    reps = 4 if tier == "small" else (6 if tier == "med" else 8)
    for j in range(reps):
        add_tone(buf, n, t + 0.20 + j * 0.048, 0.32, ladder[j % len(ladder)], ladder[j % len(ladder)] * 1.01, amp=0.25, wave_type="tri", decay=4.6, pan=(j % 2 - 0.5) * 0.65)
    if tier == "castle":
        for j, f in enumerate((932.33, 1174.66, 1396.91, 1864.66, 2349.32, 2793.83, 3136.0)):
            add_tone(buf, n, t + 0.24 + j * 0.055, 0.68, f, f * 1.01, amp=0.34, wave_type="sine", decay=2.8, pan=(j % 2 - 0.5) * 0.72)


def stamp_cardboard_flop(buf, n, t):
    """Comical hollow cardboard thump + rolling tin can clatter!"""
    add_tone(buf, n, t, 0.16, 145, 72, amp=0.42, wave_type="tri", decay=8.0, pan=-0.1)
    add_noise(buf, n, t, 0.12, amp=0.22, decay=10.0, hp=False, pan=-0.1)
    for k, dt in enumerate((0.28, 0.44, 0.58)):
        add_tone(buf, n, t + dt, 0.14, 1620 + k * 210, 1480 + k * 190, amp=0.28, wave_type="fm", decay=9.0, pan=0.25)


def stamp_cat_sneeze(buf, n, t):
    """Adorable quick cat inhale + comic 'ACHOO!' sneeze pop!"""
    add_tone(buf, n, t, 0.16, 620, 1280, amp=0.22, wave_type="sine", decay=5.0, pan=-0.2)
    add_noise(buf, n, t + 0.17, 0.15, amp=0.44, decay=11.0, hp=True, pan=-0.2)
    add_tone(buf, n, t + 0.17, 0.16, 1420, 480, amp=0.36, wave_type="tri", decay=9.5, pan=-0.2)


def stamp_raincloud_drizzle(buf, n, t):
    """Comical tiny thunder-puff + gentle pitter-patter raindrops on Briggs!"""
    add_tone(buf, n, t, 0.36, 98, 46, amp=0.40, wave_type="fm", decay=4.0, pan=0.0)
    add_noise(buf, n, t + 0.05, 0.32, amp=0.20, decay=5.0, hp=False, pan=0.0)
    for k in range(14):
        dt = 0.25 + k * 0.16
        f = 1320 + ((k * 237) % 620)
        add_tone(buf, n, t + dt, 0.08, f, f * 0.72, amp=0.18, wave_type="sine", decay=14.0, pan=((k % 3) - 1) * 0.25)


def stamp_sfx(buf, n, kind, t, side=0, extra=0):
    pan = -0.35 if side == 1 else (0.35 if side == 2 else 0.0)
    pent = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5, 1568.0]
    if kind == "rotate":
        add_tone(buf, n, t, 0.040, 800, 1240, amp=0.14, wave_type="tri", decay=11.0, pan=pan)
    elif kind == "harddrop":
        add_tone(buf, n, t, 0.095, 195, 62, amp=0.34, wave_type="sine", decay=9.0, pan=pan)
        add_noise(buf, n, t, 0.040, amp=0.14, decay=14.0, hp=True, pan=pan)
    elif kind == "clear1":
        f = pent[min(len(pent) - 1, max(0, int(extra)))]
        add_tone(buf, n, t, 0.22, f, f * 1.12, amp=0.28, wave_type="tri", decay=5.4, pan=pan)
    elif kind == "clear2":
        for j, f in enumerate((587.33, 739.99, 880.0)):
            add_tone(buf, n, t + j * 0.032, 0.26, f, f * 1.03, amp=0.28, wave_type="tri", decay=4.8, pan=pan)
    elif kind == "clear3":
        add_tone(buf, n, t, 0.36, 140, 52, amp=0.44, wave_type="sine", decay=4.5, pan=pan)
        for j, f in enumerate((659.25, 880.0, 1046.5, 1318.5)):
            add_tone(buf, n, t + j * 0.030, 0.34, f, f * 1.04, amp=0.32, wave_type="fm", decay=4.2, pan=pan)
    elif kind in ("clear4", "tspin"):
        add_tone(buf, n, t, 0.48, 125, 42, amp=0.58, wave_type="sine", decay=3.8, pan=pan)
        for j, f in enumerate((523.25, 659.25, 783.99, 1046.5, 1318.5, 1568.0)):
            add_tone(buf, n, t + j * 0.032, 0.44, f, f * 1.06, amp=0.34, wave_type="fm", decay=3.6, pan=pan)
    elif kind == "combo":
        cf = pent[min(len(pent) - 1, max(0, int(extra)))]
        add_tone(buf, n, t, 0.26, cf, cf * 1.08, amp=0.30, wave_type="sine", decay=5.0, pan=pan)
        add_tone(buf, n, t + 0.02, 0.20, cf * 2.0, cf * 2.04, amp=0.15, wave_type="tri", decay=6.0, pan=pan)
    elif kind == "garbage_out":
        add_tone(buf, n, t, 0.30, 920, 260, amp=0.26, wave_type="fm", decay=4.5, pan=pan)
        add_noise(buf, n, t, 0.20, amp=0.14, decay=6.0, hp=True, pan=pan)
    elif kind == "garbage_in":
        add_tone(buf, n, t, 0.24, 150, 44, amp=0.42, wave_type="sine", decay=6.5, pan=pan)
    elif kind == "slomo_in":
        add_tone(buf, n, t, 0.42, 260, 46, amp=0.58, wave_type="sine", decay=2.6, pan=0.0)
    elif kind == "slomo_peak":
        add_tone(buf, n, t, 0.54, 112, 34, amp=0.72, wave_type="sine", decay=3.2, pan=0.0)
        add_tone(buf, n, t, 0.36, 1760, 880, amp=0.24, wave_type="fm", decay=4.5, pan=0.0)
    elif kind == "slomo_out":
        add_tone(buf, n, t, 0.28, 74, 340, amp=0.34, wave_type="tri", decay=4.2, pan=0.0)
    elif kind == "sad_box":
        add_tone(buf, n, t, 0.20, 420, 290, amp=0.28, wave_type="tri", decay=4.8, pan=0.0)
        add_tone(buf, n, t + 0.16, 0.30, 290, 196, amp=0.26, wave_type="tri", decay=3.8, pan=0.0)
    elif kind == "countdown":
        add_tone(buf, n, t, 0.16, 587.33, 587.33, amp=0.34, wave_type="square", decay=6.0, pan=0.0)
    elif kind == "go_horn":
        add_tone(buf, n, t, 0.38, 1174.66, 1174.66, amp=0.42, wave_type="fm", decay=3.5, pan=0.0)
        add_tone(buf, n, t, 0.35, 180, 75, amp=0.45, wave_type="sine", decay=4.2, pan=0.0)
    elif kind == "ko":
        add_tone(buf, n, t, 0.65, 130, 32, amp=0.76, wave_type="sine", decay=2.6, pan=0.0)
        add_noise(buf, n, t, 0.40, amp=0.34, decay=4.2, hp=False, pan=0.0)


def build_sfx(dur, matches, sync, out_wav):
    n = int(math.ceil(dur * SR))
    fbuf = [0.0] * (n * 2)

    # 1. Opening house drop chime + Gary cardboard flap flop & tin can clatter!
    stamp_house_upgrade(fbuf, n, sync["t_hook_boom"], "med")
    stamp_cardboard_flop(fbuf, n, sync["t_gary_box"] + 1.8)

    # 2. Early Losses (Bacon Bob Cottage + Captain Hooks metal hook clinks!)
    stamp_sfx(fbuf, n, "ko", sync["t_bob_ko"], side=1)
    stamp_house_upgrade(fbuf, n, sync["t_bob_ko"] + 0.08, "small")
    for k, dt in enumerate((0.0, 0.22, 0.44)):
        add_tone(fbuf, n, sync["t_hooks_start"] + 0.9 + dt, 0.12, 2480 + (k % 2) * 320, 2400, amp=0.32, wave_type="sine", decay=9.5, pan=0.28)
    stamp_sfx(fbuf, n, "ko", sync["t_hooks_ko"], side=1)
    stamp_sfx(fbuf, n, "sad_box", sync["t_hooks_ko"] + 0.26)

    # 3. Town House Upgrade Montage (Chef Cat Condo, Pearl Villa, Tom Mansion, Briggs Penthouse!)
    for ko_k, tier in (("t_cat_ko", "small"), ("t_pearl_ko", "med"), ("t_tom_ko", "big"), ("t_briggs_ko", "big")):
        stamp_sfx(fbuf, n, "ko", sync[ko_k], side=2)
        stamp_house_upgrade(fbuf, n, sync[ko_k] + 0.05, tier)

    # 4. Interactive Sky Castle 60 FPS Showdown!
    t_tourney = sync["t_tourney_start"]
    t_drop0   = sync["t_drop_start"]
    t_drop1   = sync["t_drop_end"]
    t_victory = sync["t_victory"]

    for dt_c in (0.0, 0.36, 0.72):
        stamp_sfx(fbuf, n, "countdown", t_tourney + dt_c)
    stamp_sfx(fbuf, n, "go_horn", t_tourney + 1.08)

    # Chef Cat adorable sneeze right before the 0.000000 RMS silence drop!
    stamp_cat_sneeze(fbuf, n, t_drop0 - 0.44)

    sf = matches["skyCastleFinal"]
    sw_vt = sf["switchMatchVt"]
    ko_vt = sf["koMatchVt"]
    p1_dur = max(0.5, t_drop0 - (t_tourney + 0.80))
    p2_dur = max(0.5, t_victory - t_drop1)

    def vt_to_real(vt):
        if vt <= sw_vt:
            return (t_tourney + 0.80) + (vt / max(0.1, sw_vt)) * p1_dur
        return t_drop1 + ((vt - sw_vt) / max(0.1, ko_vt - sw_vt)) * p2_dur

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
                stamp_sfx(fbuf, n, "combo", rt + 0.025, side=1, extra=p1_step)
                p1_step += 1
                if et in ("clear3", "clear4"):
                    stamp_house_upgrade(fbuf, n, rt + 0.06, "small")
            stamp_sfx(fbuf, n, et, rt, side=ev["side"], extra=p1_step)

    for m in sf["slomoMarks"]:
        t0 = vt_to_real(m["startVt"])
        tp = vt_to_real(m["matchVt"])
        t1 = vt_to_real(m["endVt"])
        if t0 > t_drop1:
            stamp_sfx(fbuf, n, "slomo_in", t0)
            stamp_sfx(fbuf, n, "slomo_peak", tp)
            stamp_sfx(fbuf, n, "slomo_out", max(tp + 0.16, t1 - 0.12))

    # 5. Royal Sky Castle Victory Drop + Comical Private Raincloud on Briggs!
    stamp_sfx(fbuf, n, "ko", t_victory)
    stamp_house_upgrade(fbuf, n, t_victory + 0.08, "castle")
    stamp_raincloud_drizzle(fbuf, n, sync["t_briggs_rain"])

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
    print(f"[OK] Synthesized Interactive House & BlockSpin SFX ({dur:.2f}s) -> {out_wav}")


if __name__ == "__main__":
    dur = float(sys.argv[1])
    matches = json.load(open(sys.argv[2], encoding="utf-8"))
    sync = json.load(open(sys.argv[3], encoding="utf-8"))
    build_sfx(dur, matches, sync, sys.argv[4])
