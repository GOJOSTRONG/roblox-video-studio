#!/usr/bin/env python3
"""
100% Original Dopamine-Boosting Kitchen & BlockSpin Buffet SFX Synthesizer
Zero copyrighted samples — every sound synthesized deterministically in pure Python:
  - Restaurant Service Bell DING-DING! + Joyous Register CHA-CHING! synced to EVERY winner!
  - Rising Dopamine Pentatonic Xylophone/Bell Combo Pitch Ladder (C5->D5->E5->G5->A5->C6->E6->G6!)
  - Comical Low Growling Tummy Rumble (Gary starving + Phase 1 trigger!)
  - Metallic Pirate Hook CLINK-CLINK! taps (Captain Hooks scene!)
  - Bubbly Magic Potion POP-FIZZ! (Alchemist Zara scene!)
  - Magical Starfruit Cake Bite CRUNCH + Sparkle Shimmer!
  - Soapy Rubber-Glove Dish Sponge SQUEAK-SQUEAK! (Briggs dishwashing penalty!)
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


def stamp_service_bell_feast(buf, n, t, tier="med"):
    """Dopamine-packed Restaurant Service Bell DING-DING! + Crisp CHA-CHING! + Sparkling Food-Rain Arpeggio!"""
    # Crisp kitchen service bell DING-DING! (overtone-rich brass chime)
    for k, dt in enumerate((0.0, 0.095)):
        bt = t + dt
        f_base = 1760.0 if k == 0 else 2349.32
        add_tone(buf, n, bt, 0.56, f_base, f_base, amp=0.50, wave_type="sine", decay=3.6, pan=-0.12 + k * 0.24)
        add_tone(buf, n, bt, 0.42, f_base * 2.0, f_base * 2.0, amp=0.28, wave_type="sine", decay=5.2, pan=-0.12 + k * 0.24)
        add_tone(buf, n, bt, 0.28, f_base * 2.76, f_base * 2.76, amp=0.14, wave_type="sine", decay=7.0, pan=0.0)
    # Crisp register drawer zip + sparkling chime cascade for raining cakes & pies!
    add_noise(buf, n, t + 0.03, 0.075, amp=0.30, decay=11.0, hp=True, pan=-0.15)
    ladder = [1046.5, 1174.66, 1318.5, 1568.0, 1760.0, 2093.0, 2349.32, 2637.0]
    reps = 4 if tier == "small" else (5 if tier == "med" else (7 if tier == "big" else 8))
    for j in range(reps):
        st = t + 0.14 + j * 0.052
        f = ladder[j % len(ladder)]
        add_tone(buf, n, st, 0.34, f, f * 1.015, amp=0.26, wave_type="tri", decay=4.6, pan=(j % 2 - 0.5) * 0.65)
    if tier == "royal":
        # Colossal Royal Buffet Jackpot Bell + Sparkle Fanfare!
        for j, f in enumerate((1046.5, 1318.5, 1568.0, 2093.0, 2637.0, 3136.0, 3520.0)):
            add_tone(buf, n, t + 0.22 + j * 0.06, 0.65, f, f * 1.01, amp=0.34, wave_type="sine", decay=3.0, pan=(j % 2 - 0.5) * 0.7)
        add_noise(buf, n, t + 0.20, 2.20, amp=0.22, decay=1.3, hp=True, pan=0.0)


def stamp_tummy_rumble(buf, n, t):
    """Comical cartoonish hungry stomach growl!"""
    add_tone(buf, n, t,        0.34, 92,  62, amp=0.46, wave_type="fm", decay=3.2, pan=0.0)
    add_tone(buf, n, t + 0.24, 0.30, 118, 72, amp=0.42, wave_type="fm", decay=3.6, pan=0.0)
    add_tone(buf, n, t + 0.44, 0.24, 84,  54, amp=0.36, wave_type="sine", decay=4.0, pan=0.0)


def stamp_hook_clinks(buf, n, t):
    """Metallic pirate hook tapping glass phone screen: CLINK-CLINK-CLINK!"""
    for k, dt in enumerate((0.0, 0.22, 0.44, 0.66)):
        f = 2480 + (k % 2) * 320
        add_tone(buf, n, t + dt, 0.14, f, f * 0.97, amp=0.34, wave_type="sine", decay=9.5, pan=0.28)
        add_tone(buf, n, t + dt, 0.09, f * 1.82, f * 1.8, amp=0.20, wave_type="tri", decay=11.0, pan=0.28)


def stamp_potion_pop(buf, n, t):
    """Bubbly alchemist potion cork POP + fizzle!"""
    add_tone(buf, n, t, 0.10, 220, 740, amp=0.42, wave_type="sine", decay=10.0, pan=0.2)
    for k, f in enumerate((620, 840, 1080, 1340)):
        add_tone(buf, n, t + 0.09 + k * 0.06, 0.10, f, f * 1.25, amp=0.22, wave_type="sine", decay=12.0, pan=0.25)


def stamp_cake_bite(buf, n, t):
    """Satisfying Starfruit Cake bite + warm golden sparkle!"""
    add_noise(buf, n, t, 0.09, amp=0.38, decay=11.0, hp=True, pan=0.0)
    add_tone(buf, n, t + 0.04, 0.16, 440, 880, amp=0.32, wave_type="tri", decay=6.5, pan=0.0)


def stamp_sponge_squeaks(buf, n, t):
    """Hilarious soapy rubber-glove dishwashing sponge SQUEAK-SQUEAK!"""
    for k, dt in enumerate((0.0, 0.34, 0.68, 1.05)):
        f0 = 1450 if k % 2 == 0 else 1720
        add_tone(buf, n, t + dt, 0.16, f0, f0 * 1.38, amp=0.32, wave_type="sine", decay=7.0, pan=0.22)
        add_noise(buf, n, t + dt + 0.04, 0.12, amp=0.14, decay=8.5, hp=True, pan=0.22)


def stamp_sfx(buf, n, kind, t, side=0, extra=0):
    pan = -0.35 if side == 1 else (0.35 if side == 2 else 0.0)
    # Dopamine Pentatonic Combo Pitch Ladder!
    pent = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5, 1568.0]
    if kind == "rotate":
        add_tone(buf, n, t, 0.042, 780, 1220, amp=0.14, wave_type="tri", decay=11.0, pan=pan)
    elif kind == "harddrop":
        add_tone(buf, n, t, 0.095, 195, 62, amp=0.34, wave_type="sine", decay=9.0, pan=pan)
        add_noise(buf, n, t, 0.042, amp=0.14, decay=14.0, hp=True, pan=pan)
    elif kind == "clear1":
        f = pent[min(len(pent) - 1, max(0, int(extra)))]
        add_tone(buf, n, t, 0.24, f, f * 1.12, amp=0.30, wave_type="tri", decay=5.2, pan=pan)
    elif kind == "clear2":
        for j, f in enumerate((587.33, 739.99, 880.0)):
            add_tone(buf, n, t + j * 0.032, 0.28, f, f * 1.03, amp=0.28, wave_type="tri", decay=4.8, pan=pan)
    elif kind == "clear3":
        add_tone(buf, n, t, 0.36, 140, 52, amp=0.44, wave_type="sine", decay=4.5, pan=pan)
        for j, f in enumerate((659.25, 880.0, 1046.5, 1318.5)):
            add_tone(buf, n, t + j * 0.030, 0.34, f, f * 1.04, amp=0.32, wave_type="fm", decay=4.2, pan=pan)
    elif kind in ("clear4", "tspin"):
        add_tone(buf, n, t, 0.48, 125, 42, amp=0.56, wave_type="sine", decay=3.8, pan=pan)
        for j, f in enumerate((523.25, 659.25, 783.99, 1046.5, 1318.5, 1568.0)):
            add_tone(buf, n, t + j * 0.032, 0.44, f, f * 1.06, amp=0.32, wave_type="fm", decay=3.6, pan=pan)
    elif kind == "combo":
        cf = pent[min(len(pent) - 1, max(0, int(extra)))]
        add_tone(buf, n, t, 0.26, cf, cf * 1.08, amp=0.30, wave_type="sine", decay=5.0, pan=pan)
        add_tone(buf, n, t + 0.02, 0.22, cf * 2.0, cf * 2.04, amp=0.16, wave_type="tri", decay=6.0, pan=pan)
    elif kind == "garbage_out":
        add_tone(buf, n, t, 0.32, 920, 260, amp=0.26, wave_type="fm", decay=4.5, pan=pan)
        add_noise(buf, n, t, 0.22, amp=0.14, decay=6.0, hp=True, pan=pan)
    elif kind == "garbage_in":
        add_tone(buf, n, t, 0.24, 150, 44, amp=0.40, wave_type="sine", decay=6.5, pan=pan)
    elif kind == "slomo_in":
        add_tone(buf, n, t, 0.42, 260, 46, amp=0.58, wave_type="sine", decay=2.6, pan=0.0)
        add_noise(buf, n, t, 0.26, amp=0.16, decay=5.0, hp=False, pan=0.0)
    elif kind == "slomo_peak":
        add_tone(buf, n, t, 0.54, 112, 34, amp=0.72, wave_type="sine", decay=3.2, pan=0.0)
        add_tone(buf, n, t, 0.36, 1760, 880, amp=0.24, wave_type="fm", decay=4.5, pan=0.0)
    elif kind == "slomo_out":
        add_tone(buf, n, t, 0.28, 74, 340, amp=0.34, wave_type="tri", decay=4.2, pan=0.0)
    elif kind == "sad_cracker":
        add_tone(buf, n, t, 0.20, 420, 290, amp=0.28, wave_type="tri", decay=4.8, pan=0.0)
        add_tone(buf, n, t + 0.16, 0.32, 290, 196, amp=0.26, wave_type="tri", decay=3.8, pan=0.0)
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

    # 1. Opening festival cake bell + Starving Gary tummy rumble!
    stamp_service_bell_feast(fbuf, n, sync["t_hook_feast"], "med")
    stamp_tummy_rumble(fbuf, n, sync["t_gary_hungry"] + 1.2)
    stamp_sfx(fbuf, n, "sad_cracker", sync["t_gary_hungry"] + 3.2)

    # 2. THREE HILARIOUS DISTINCT FOOD-STALL DEFEATS (Bacon Bob, Captain Hooks, Alchemist Zara!)
    stamp_sfx(fbuf, n, "harddrop", sync["t_bob_ko"] - 0.65, side=2)
    stamp_sfx(fbuf, n, "ko", sync["t_bob_ko"], side=1)
    stamp_sfx(fbuf, n, "sad_cracker", sync["t_bob_ko"] + 0.30)

    stamp_hook_clinks(fbuf, n, sync["t_hooks_start"] + 1.2)
    stamp_sfx(fbuf, n, "ko", sync["t_hooks_ko"], side=1)
    stamp_sfx(fbuf, n, "sad_cracker", sync["t_hooks_ko"] + 0.28)

    stamp_potion_pop(fbuf, n, sync["t_zara_start"] + 0.85)
    stamp_sfx(fbuf, n, "ko", sync["t_zara_ko"], side=1)
    stamp_sfx(fbuf, n, "sad_cracker", sync["t_zara_ko"] + 0.28)

    # 3. VIP FEAST MONTAGE — EXACT DING-DING! + CHA-CHING! SYNCED TO EVERY VISUAL WIN FRAME!
    stamp_sfx(fbuf, n, "clear3", sync["t_pearl_ko"] - 0.55, side=1)
    stamp_sfx(fbuf, n, "ko", sync["t_pearl_ko"], side=2)
    stamp_service_bell_feast(fbuf, n, sync["t_pearl_ko"] + 0.05, "med")

    stamp_sfx(fbuf, n, "harddrop", sync["t_cat_ko"] - 0.85, side=1)
    stamp_sfx(fbuf, n, "clear1", sync["t_cat_ko"] - 0.45, side=1, extra=4)
    stamp_sfx(fbuf, n, "ko", sync["t_cat_ko"], side=2)
    stamp_service_bell_feast(fbuf, n, sync["t_cat_ko"] + 0.05, "small")

    stamp_sfx(fbuf, n, "clear4", sync["t_tom_ko"] - 0.50, side=1)
    stamp_sfx(fbuf, n, "ko", sync["t_tom_ko"], side=2)
    stamp_service_bell_feast(fbuf, n, sync["t_tom_ko"] + 0.05, "big")

    stamp_sfx(fbuf, n, "clear3", sync["t_briggs_ko"] - 0.50, side=1)
    stamp_sfx(fbuf, n, "ko", sync["t_briggs_ko"], side=2)
    stamp_service_bell_feast(fbuf, n, sync["t_briggs_ko"] + 0.05, "big")

    # Chef Cat's quiet Starfruit Cake shimmer clue!
    add_tone(fbuf, n, sync["t_cake_clue"], 0.45, 1318.5, 1568.0, amp=0.22, wave_type="sine", decay=4.5, pan=-0.2)
    add_tone(fbuf, n, sync["t_cake_clue"] + 0.14, 0.50, 1760.0, 2093.0, amp=0.22, wave_type="sine", decay=4.2, pan=-0.2)

    # 4. GRAND KITCHEN COLOSSEUM — 3-2-1-GO + PHASE 1 + STARFRUIT BITE + COMEBACK + DISHWASHING!
    t_tourney = sync["t_tourney_start"]
    t_drop0   = sync["t_drop_start"]
    t_drop1   = sync["t_drop_end"]
    t_victory = sync["t_victory"]

    for idx, dt_c in enumerate((0.0, 0.40, 0.80)):
        stamp_sfx(fbuf, n, "countdown", t_tourney + dt_c)
    stamp_sfx(fbuf, n, "go_horn", t_tourney + 1.22)

    # Phase 1 tummy growl + Starfruit Cake bite right before the exact 0.000000 RMS silence drop!
    stamp_tummy_rumble(fbuf, n, t_drop0 - 2.6)
    stamp_cake_bite(fbuf, n, t_drop0 - 0.42)

    # Event-synced gameplay SFX mapped onto the authentic Grand Buffet Final!
    gf = matches["grandBuffetFinal"]
    sw_vt = gf["switchMatchVt"]
    ko_vt = gf["koMatchVt"]
    p1_dur = max(0.5, (t_drop0 - (t_tourney + 0.85)))
    p2_dur = max(0.5, (t_victory - t_drop1))

    def vt_to_real(vt):
        if vt <= sw_vt:
            return (t_tourney + 0.85) + (vt / max(0.1, sw_vt)) * p1_dur
        return t_drop1 + ((vt - sw_vt) / max(0.1, ko_vt - sw_vt)) * p2_dur

    last_hd = -9.0
    p1_streak_step = 0
    for ev in gf["events"]:
        rt = vt_to_real(ev["matchVt"])
        if t_drop0 - 0.02 <= rt <= t_drop1 + 0.02:
            continue
        et = ev["type"]
        if et == "harddrop":
            if rt - last_hd < 0.14:
                continue
            last_hd = rt
            stamp_sfx(fbuf, n, "harddrop", rt, side=ev["side"])
        elif et in ("clear1", "clear2", "clear3", "clear4", "tspin", "garbage_out", "garbage_in"):
            # Escalating dopamine xylophone pitch ladder on Gary's post-cake streak!
            if ev["side"] == 1 and rt > t_drop1 and et.startswith("clear"):
                stamp_sfx(fbuf, n, "combo", rt + 0.03, side=1, extra=p1_streak_step)
                p1_streak_step += 1
            stamp_sfx(fbuf, n, et, rt, side=ev["side"], extra=p1_streak_step)
        elif et == "combo":
            stamp_sfx(fbuf, n, "combo", rt, side=ev["side"], extra=ev.get("combo", 1) + 1)

    for m in gf["slomoMarks"]:
        t0 = vt_to_real(m["startVt"])
        tp = vt_to_real(m["matchVt"])
        t1 = vt_to_real(m["endVt"])
        if t0 > t_drop1:
            stamp_sfx(fbuf, n, "slomo_in", t0)
            stamp_sfx(fbuf, n, "slomo_peak", tp)
            stamp_sfx(fbuf, n, "slomo_out", max(tp + 0.18, t1 - 0.12))

    # 5. ROYAL BUFFET VICTORY DING-DING! + BRIGGS SOAPY DISH SPONGE SQUEAKS!
    stamp_sfx(fbuf, n, "ko", t_victory)
    stamp_service_bell_feast(fbuf, n, t_victory + 0.08, "royal")
    stamp_service_bell_feast(fbuf, n, t_victory + 1.45, "big")
    stamp_sponge_squeaks(fbuf, n, sync["t_briggs_dishes"])

    # Hard-zero silence drop window in SFX bus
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
    print(f"[OK] Synthesized Dopamine Buffet SFX ({dur:.2f}s) -> {out_wav}")


if __name__ == "__main__":
    dur = float(sys.argv[1])
    matches = json.load(open(sys.argv[2], encoding="utf-8"))
    sync = json.load(open(sys.argv[3], encoding="utf-8"))
    build_sfx(dur, matches, sync, sys.argv[4])
