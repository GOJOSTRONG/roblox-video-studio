#!/usr/bin/env python3
"""
100% Original Event-Synced BlockSpin Arcade & Cash-Register Win SFX Synthesizer (v3)
Includes crisp zero-copyright Cash Register Ka-Ching!, paper bill-flutter rustles,
metallic silver quarter clinks, million-dollar jackpot cascades, and event-synced
2-screen gameplay SFX across EVERY character!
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


def stamp_cash_register(buf, n, t, tier="small"):
    """Authentic zero-copyright mechanical Cash Register Ka-Ching! + bill flutter + metallic bell!"""
    # 1. Crisp mechanical drawer slide click + paper bill flutter
    add_noise(buf, n, t, 0.09, amp=0.28, decay=11.0, hp=True, pan=-0.15)
    add_tone(buf, n, t, 0.055, 290, 620, amp=0.24, wave_type="square", decay=14.0, pan=-0.15)
    # 2. Classic bright metallic cash-register double bell CHING!
    bell_t = t + 0.075
    add_tone(buf, n, bell_t, 0.42, 2093.0, 2093.0, amp=0.38, wave_type="sine", decay=4.6, pan=0.15)
    add_tone(buf, n, bell_t, 0.36, 4186.0, 4186.0, amp=0.22, wave_type="sine", decay=5.8, pan=0.15)
    add_tone(buf, n, bell_t + 0.045, 0.48, 2637.0, 2637.0, amp=0.40, wave_type="sine", decay=4.2, pan=0.20)
    if tier in ("med", "big", "pro", "million"):
        # Crisp crisp bill-stack count flutter!
        reps = 3 if tier == "med" else (5 if tier == "big" else (7 if tier == "pro" else 12))
        for j in range(reps):
            bt = bell_t + 0.08 + j * 0.055
            add_noise(buf, n, bt, 0.045, amp=0.22, decay=15.0, hp=True, pan=(j % 2 - 0.5) * 0.5)
            add_tone(buf, n, bt, 0.24, 1568.0 + j * 140.0, 1568.0 + j * 145.0, amp=0.22, wave_type="sine", decay=5.2, pan=(j % 2 - 0.5) * 0.5)
    if tier == "million":
        # Colossal $1,000,000 Jackpot Bell Cascade + Crowd Roar!
        for j, f in enumerate((1046.5, 1318.5, 1568.0, 2093.0, 2637.0, 3136.0, 3520.0)):
            add_tone(buf, n, bell_t + 0.04 + j * 0.06, 0.55, f, f * 1.01, amp=0.30, wave_type="sine", decay=3.4, pan=(j % 2 - 0.5) * 0.6)
        add_noise(buf, n, bell_t + 0.12, 2.40, amp=0.24, decay=1.2, hp=False, pan=0.0)


def stamp_sfx(buf, n, kind, t, side=0, extra=0):
    pan = -0.35 if side == 1 else (0.35 if side == 2 else 0.0)
    if kind == "rotate":
        add_tone(buf, n, t, 0.045, 760, 1180, amp=0.14, wave_type="tri", decay=11.0, pan=pan)
    elif kind == "harddrop":
        add_tone(buf, n, t, 0.095, 190, 58, amp=0.34, wave_type="sine", decay=9.0, pan=pan)
        add_noise(buf, n, t, 0.045, amp=0.14, decay=14.0, hp=True, pan=pan)
    elif kind == "clear1":
        add_tone(buf, n, t, 0.22, 523.25, 659.25, amp=0.28, wave_type="tri", decay=5.5, pan=pan)
    elif kind == "clear2":
        for j, f in enumerate((523.25, 659.25, 783.99)):
            add_tone(buf, n, t + j * 0.035, 0.26, f, f * 1.02, amp=0.26, wave_type="tri", decay=5.0, pan=pan)
    elif kind == "clear3":
        for j, f in enumerate((587.33, 739.99, 880.0, 1174.66)):
            add_tone(buf, n, t + j * 0.032, 0.30, f, f * 1.04, amp=0.28, wave_type="fm", decay=4.5, pan=pan)
    elif kind == "clear4":
        add_tone(buf, n, t, 0.45, 120, 42, amp=0.52, wave_type="sine", decay=4.0, pan=pan)
        for j, f in enumerate((523.25, 659.25, 783.99, 1046.50, 1318.5)):
            add_tone(buf, n, t + j * 0.035, 0.42, f, f * 1.06, amp=0.30, wave_type="fm", decay=3.8, pan=pan)
    elif kind == "tspin":
        add_tone(buf, n, t, 0.48, 380, 1520, amp=0.36, wave_type="fm", decay=3.2, pan=pan)
        add_tone(buf, n, t + 0.05, 0.46, 760, 2280, amp=0.28, wave_type="tri", decay=3.6, pan=pan)
        add_tone(buf, n, t, 0.35, 135, 48, amp=0.48, wave_type="sine", decay=4.2, pan=pan)
    elif kind == "combo":
        pent = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5]
        cf = pent[min(len(pent) - 1, max(0, int(extra)))]
        add_tone(buf, n, t, 0.22, cf, cf * 1.08, amp=0.26, wave_type="tri", decay=5.5, pan=pan)
    elif kind == "garbage_out":
        add_tone(buf, n, t, 0.32, 920, 260, amp=0.26, wave_type="fm", decay=4.5, pan=pan)
        add_noise(buf, n, t, 0.24, amp=0.14, decay=6.0, hp=True, pan=pan)
    elif kind == "garbage_in":
        add_tone(buf, n, t, 0.24, 150, 44, amp=0.40, wave_type="sine", decay=6.5, pan=pan)
    elif kind == "slomo_in":
        add_tone(buf, n, t, 0.42, 260, 46, amp=0.58, wave_type="sine", decay=2.6, pan=0.0)
        add_noise(buf, n, t, 0.28, amp=0.16, decay=5.0, hp=False, pan=0.0)
    elif kind == "slomo_peak":
        add_tone(buf, n, t, 0.55, 110, 34, amp=0.72, wave_type="sine", decay=3.2, pan=0.0)
        add_tone(buf, n, t, 0.38, 1760, 880, amp=0.24, wave_type="fm", decay=4.5, pan=0.0)
    elif kind == "slomo_out":
        add_tone(buf, n, t, 0.28, 70, 320, amp=0.34, wave_type="tri", decay=4.2, pan=0.0)
    elif kind == "quarter_clink":
        add_tone(buf, n, t, 0.28, 2637.0, 2637.0, amp=0.36, wave_type="sine", decay=5.0, pan=0.0)
        add_tone(buf, n, t + 0.06, 0.38, 3520.0, 3520.0, amp=0.34, wave_type="sine", decay=4.2, pan=0.0)
        stamp_cash_register(buf, n, t + 0.12, "small")
    elif kind == "sad_zero":
        add_tone(buf, n, t, 0.20, 440, 310, amp=0.28, wave_type="tri", decay=4.8, pan=0.0)
        add_tone(buf, n, t + 0.16, 0.32, 310, 210, amp=0.26, wave_type="tri", decay=3.8, pan=0.0)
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

    # 1. Gary Age 10 bot losses -> Gary training progress (Age 14 -> 18) SFX!
    t10 = sync["t_gary_age10"]
    stamp_sfx(fbuf, n, "harddrop", t10 + 3.2, side=1)
    stamp_sfx(fbuf, n, "garbage_in", t10 + 4.4, side=1)
    stamp_sfx(fbuf, n, "ko", sync["t_boom10"], side=1)

    tp = sync["t_gary_progress"]
    for dt_c in (1.4, 2.3, 3.3, 4.4, 5.5, 6.6):
        stamp_sfx(fbuf, n, "harddrop", tp + dt_c, side=1)
    stamp_sfx(fbuf, n, "clear2", tp + 3.6, side=1)
    stamp_sfx(fbuf, n, "clear3", tp + 5.7, side=1)
    stamp_sfx(fbuf, n, "ko", sync["t_gary_progress_end"] - 2.6, side=1)
    stamp_sfx(fbuf, n, "sad_zero", sync["t_gary_progress_end"] - 1.5)

    # 2. ALL-CHARACTER 2-SCREEN MONTAGE WINS + JUICY CASH REGISTER SOUNDS ON EVERY SINGLE WIN!
    # Sir Yellow Man ($120 win!)
    stamp_sfx(fbuf, n, "clear3", sync["t_yellow_ko"] - 0.35, side=1)
    stamp_sfx(fbuf, n, "ko", sync["t_yellow_ko"], side=2)
    stamp_cash_register(fbuf, n, sync["t_yellow_ko"] + 0.14, "small")

    # King Tuna Cat ($0.25 paw-slap win!)
    stamp_sfx(fbuf, n, "harddrop", sync["t_cat_ko"] - 0.35, side=1)
    stamp_sfx(fbuf, n, "ko", sync["t_cat_ko"], side=2)
    stamp_sfx(fbuf, n, "quarter_clink", sync["t_cat_ko"] + 0.10)

    # Mayor Sterling ($5,000 win!)
    tm_win = sync["t_montage_m"] + 1.55
    stamp_sfx(fbuf, n, "clear4", tm_win - 0.30, side=1)
    stamp_sfx(fbuf, n, "ko", tm_win, side=2)
    stamp_cash_register(fbuf, n, tm_win + 0.12, "med")

    # Briggs ($25,000 win!)
    tb_win = sync["t_briggs_m"] + 1.75
    stamp_sfx(fbuf, n, "clear3", tb_win - 0.30, side=1)
    stamp_sfx(fbuf, n, "ko", tb_win, side=2)
    stamp_cash_register(fbuf, n, tb_win + 0.12, "big")

    # Commander Tom ($100,000 win!)
    tt_win = sync["t_tom_m"] + 1.85
    stamp_sfx(fbuf, n, "clear4", tt_win - 0.30, side=1)
    stamp_sfx(fbuf, n, "ko", tt_win, side=2)
    stamp_cash_register(fbuf, n, tt_win + 0.12, "pro")

    # Briggs $1,000,000 Bet Cash Stack Slap!
    stamp_cash_register(fbuf, n, sync["t_briggs_bet"] + 7.2, "big")

    # 3. Final $1,000,000 1v1 Countdown + Exact Event-Synced BlockSpin SFX!
    t_go = sync["t_go_word"]
    t_c0 = sync["t_tourney_start"]
    stamp_sfx(fbuf, n, "countdown", t_c0 + 0.02)
    stamp_sfx(fbuf, n, "countdown", t_c0 + (t_go - t_c0) * 0.36)
    stamp_sfx(fbuf, n, "countdown", t_c0 + (t_go - t_c0) * 0.70)
    stamp_sfx(fbuf, n, "go_horn", t_go)
    stamp_sfx(fbuf, n, "slomo_peak", sync["t_drop_end"] + 0.04)

    t_sim = matches["tournament1v1"]
    sw_vt = t_sim["switchMatchVt"]
    p1_anc = sync["p1_anchors"]
    p2_anc = sync["p2_anchors"]

    def interp_anc(anc, mvt):
        if mvt <= anc[0][0]:
            return anc[0][1]
        for i in range(1, len(anc)):
            if mvt <= anc[i][0]:
                a0, b0 = anc[i - 1], anc[i]
                return a0[1] + ((mvt - a0[0]) / max(1e-5, b0[0] - a0[0])) * (b0[1] - a0[1])
        return anc[-1][1] + (mvt - anc[-1][0])

    last_click = -1.0
    for ev in t_sim["events"]:
        vt = interp_anc(p1_anc, ev["matchVt"]) if ev["matchVt"] < sw_vt else interp_anc(p2_anc, ev["matchVt"])
        if sync["t_drop_start"] - 0.02 <= vt <= sync["t_drop_end"] + 0.02:
            continue
        et = ev["type"]
        if et == "move":
            continue
        if et == "rotate":
            if vt - last_click < 0.09:
                continue
            last_click = vt
        stamp_sfx(fbuf, n, et, vt, side=ev.get("side", 0), extra=ev.get("combo", 0))

    # 4. Final $1,000,000 Phone Drop + Colossal Million-Dollar Cash Jackpot Cascade!
    tv = sync["t_victory"]
    stamp_sfx(fbuf, n, "harddrop", tv + 1.55)
    stamp_cash_register(fbuf, n, tv + 4.40, "million")

    pcm = array.array("h", [0] * (n * 2))
    for i in range(n * 2):
        pcm[i] = max(-32000, min(32000, int(math.tanh(fbuf[i] * 0.92) * 30000)))

    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"[OK] Synthesized v3 cash-win & gameplay SFX ({dur:.2f}s) -> {out_wav}")


if __name__ == "__main__":
    build_sfx(
        float(sys.argv[1]),
        json.load(open(sys.argv[2], encoding="utf-8")),
        json.load(open(sys.argv[3], encoding="utf-8")),
        sys.argv[4],
    )
