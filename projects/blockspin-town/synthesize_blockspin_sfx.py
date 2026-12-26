#!/usr/bin/env python3
"""
100% Original Event-Synced BlockSpin Arcade SFX & Foley Synthesizer (Pure Python Stdlib)
for 'In This Town: BlockSpin' (projects/blockspin-town).

Reads assets/sim/matches-timeline.json + assets/sim/timeline-sync.json and stamps
every crisp custom BlockSpin SFX onto the exact video millisecond:
  - Tactile rotate click & hard-drop punch thud
  - Line clear chords (Single / Double / Triple / blazing 4-note Quad blast!)
  - Cyber FM T-Spin resonance shimmer + rising pentatonic Combo chimes
  - Garbage incoming alarm + neon laser whoosh + heavy block stack thud
  - Slow-mo bass time-warp down/up sweep + impact shock boom
  - Coin/Quarter clink ($0.25), sad tiny penny ping ($0.01), $100,000 cash cascade
  - 3-2-1-GO countdown beeps, K.O. stadium impact, and procedural crowd gasp/cheer!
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
        # Blazing 4-Line Quad Blast!
        add_tone(buf, n, t, 0.45, 120, 42, amp=0.52, wave_type="sine", decay=4.0, pan=pan)
        for j, f in enumerate((523.25, 659.25, 783.99, 1046.50, 1318.5)):
            add_tone(buf, n, t + j * 0.035, 0.42, f, f * 1.06, amp=0.30, wave_type="fm", decay=3.8, pan=pan)
    elif kind == "tspin":
        # Iconic Cyber T-Spin Warp Shimmer!
        add_tone(buf, n, t, 0.48, 380, 1520, amp=0.36, wave_type="fm", decay=3.2, pan=pan)
        add_tone(buf, n, t + 0.05, 0.46, 760, 2280, amp=0.28, wave_type="tri", decay=3.6, pan=pan)
        add_tone(buf, n, t, 0.35, 135, 48, amp=0.48, wave_type="sine", decay=4.2, pan=pan)
    elif kind == "combo":
        pent = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5]
        cf = pent[min(len(pent) - 1, max(0, int(extra)))]
        add_tone(buf, n, t, 0.22, cf, cf * 1.08, amp=0.26, wave_type="tri", decay=5.5, pan=pan)
    elif kind == "garbage_out":
        # Laser whoosh across boards!
        add_tone(buf, n, t, 0.32, 920, 260, amp=0.26, wave_type="fm", decay=4.5, pan=pan)
        add_noise(buf, n, t, 0.24, amp=0.14, decay=6.0, hp=True, pan=pan)
    elif kind == "garbage_in":
        add_tone(buf, n, t, 0.24, 150, 44, amp=0.40, wave_type="sine", decay=6.5, pan=pan)
    elif kind == "slomo_in":
        # Deep cinematic tape-stop bass warp!
        add_tone(buf, n, t, 0.42, 260, 46, amp=0.58, wave_type="sine", decay=2.6, pan=0.0)
        add_noise(buf, n, t, 0.28, amp=0.16, decay=5.0, hp=False, pan=0.0)
    elif kind == "slomo_peak":
        # Sub-bass impact shock + crystalline ring!
        add_tone(buf, n, t, 0.55, 110, 34, amp=0.72, wave_type="sine", decay=3.2, pan=0.0)
        add_tone(buf, n, t, 0.38, 1760, 880, amp=0.24, wave_type="fm", decay=4.5, pan=0.0)
    elif kind == "slomo_out":
        add_tone(buf, n, t, 0.28, 70, 320, amp=0.34, wave_type="tri", decay=4.2, pan=0.0)
    elif kind == "quarter_clink":
        # Crisp shiny $0.25 silver quarter clink!
        add_tone(buf, n, t, 0.28, 2637.0, 2637.0, amp=0.34, wave_type="sine", decay=5.2, pan=0.0)
        add_tone(buf, n, t + 0.06, 0.36, 3520.0, 3520.0, amp=0.32, wave_type="sine", decay=4.4, pan=0.0)
    elif kind == "penny_ping":
        # Tiny sad comedic $0.01 drop!
        add_tone(buf, n, t, 0.20, 440, 310, amp=0.30, wave_type="tri", decay=4.8, pan=0.0)
        add_tone(buf, n, t + 0.16, 0.32, 310, 215, amp=0.28, wave_type="tri", decay=3.8, pan=0.0)
    elif kind == "cash_pop":
        add_tone(buf, n, t, 0.18, 1318.5, 1318.5, amp=0.24, wave_type="sine", decay=6.0, pan=0.0)
        add_tone(buf, n, t + 0.07, 0.28, 1760.0, 1760.0, amp=0.26, wave_type="sine", decay=5.0, pan=0.0)
    elif kind == "countdown":
        add_tone(buf, n, t, 0.16, 587.33, 587.33, amp=0.34, wave_type="square", decay=6.0, pan=0.0)
    elif kind == "go_horn":
        add_tone(buf, n, t, 0.38, 1174.66, 1174.66, amp=0.42, wave_type="fm", decay=3.5, pan=0.0)
        add_tone(buf, n, t, 0.35, 180, 75, amp=0.45, wave_type="sine", decay=4.2, pan=0.0)
    elif kind == "ko":
        # Massive K.O. Arena Shock Boom + Stadium Cheer!
        add_tone(buf, n, t, 0.72, 130, 32, amp=0.82, wave_type="sine", decay=2.4, pan=0.0)
        add_noise(buf, n, t, 0.45, amp=0.36, decay=4.0, hp=False, pan=0.0)
        add_noise(buf, n, t + 0.18, 1.80, amp=0.22, decay=1.4, hp=False, pan=0.0)
    elif kind == "victory_cash":
        # $100,000 Cha-Ching Cascade!
        notes = [1046.5, 1318.5, 1568.0, 2093.0, 2637.0, 3136.0]
        for j, f in enumerate(notes):
            add_tone(buf, n, t + j * 0.065, 0.34, f, f * 1.01, amp=0.28, wave_type="sine", decay=4.2, pan=(j % 2 - 0.5) * 0.5)
        add_noise(buf, n, t + 0.10, 2.10, amp=0.20, decay=1.2, hp=False, pan=0.0)


def build_sfx(dur, matches, sync, out_wav):
    n = int(math.ceil(dur * SR))
    fbuf = [0.0] * (n * 2)

    # 1. Gary-first home losses & town comparison SFX (exact VO timestamps!)
    t_gp = sync["t_gary_play"]
    stamp_sfx(fbuf, n, "harddrop", t_gp + 0.45, side=1)
    stamp_sfx(fbuf, n, "harddrop", t_gp + 1.05, side=1)
    stamp_sfx(fbuf, n, "garbage_out", t_gp + 1.85, side=2)
    stamp_sfx(fbuf, n, "garbage_in", t_gp + 2.45, side=1)
    stamp_sfx(fbuf, n, "ko", sync.get("t_boom_loss", t_gp + 3.6), side=1)
    stamp_sfx(fbuf, n, "penny_ping", sync.get("t_boom_loss", t_gp + 3.6) + 0.75)

    stamp_sfx(fbuf, n, "cash_pop", sync["t_compare_1"] + 1.6)
    stamp_sfx(fbuf, n, "quarter_clink", sync["t_cat_quarter"] + 1.15)
    stamp_sfx(fbuf, n, "cash_pop", sync["t_compare_2"] + 0.4)
    stamp_sfx(fbuf, n, "cash_pop", sync["t_briggs_flex"] + 0.5)
    stamp_sfx(fbuf, n, "cash_pop", sync["t_tom_pro"] + 0.6)

    # 3-2-1-GO! Countdown right at start of s07_tourney_start -> GO horn exact on "GO!"
    t_go = sync.get("t_go_word", sync["t_tourney_start"] + 0.65)
    t_c0 = sync["t_tourney_start"]
    stamp_sfx(fbuf, n, "countdown", t_c0 + 0.02)
    stamp_sfx(fbuf, n, "countdown", t_c0 + (t_go - t_c0) * 0.36)
    stamp_sfx(fbuf, n, "countdown", t_c0 + (t_go - t_c0) * 0.70)
    stamp_sfx(fbuf, n, "go_horn", t_go)

    # Awakening sub-bass boom right after 0.52s silence drop!
    stamp_sfx(fbuf, n, "slomo_peak", sync["t_drop_end"] + 0.04)

    # 2. Exact piecewise-anchored event-synced SFX from real tournament1v1 simulation!
    t_sim = matches["tournament1v1"]
    sw_vt = t_sim["switchMatchVt"]
    p1_anc = sync.get("p1_anchors", [[0.0, sync["tourney_p1_start"]], [sw_vt, sync["tourney_p1_end"]]])
    p2_anc = sync.get("p2_anchors", [[sw_vt, sync["tourney_p2_start"]], [t_sim["koMatchVt"], sync["tourney_p2_end"]]])

    def interp_anc(anc, mvt):
        if mvt <= anc[0][0]:
            return anc[0][1]
        for i in range(1, len(anc)):
            if mvt <= anc[i][0]:
                a0, b0 = anc[i - 1], anc[i]
                u = (mvt - a0[0]) / max(1e-5, b0[0] - a0[0])
                return a0[1] + u * (b0[1] - a0[1])
        return anc[-1][1] + (mvt - anc[-1][0])

    def map_match_vt_to_video(mvt):
        return interp_anc(p1_anc, mvt) if mvt < sw_vt else interp_anc(p2_anc, mvt)

    last_click = -1.0
    for ev in t_sim["events"]:
        vt = map_match_vt_to_video(ev["matchVt"])
        # Never leak SFX inside exact silence drop!
        if sync["t_drop_start"] - 0.02 <= vt <= sync["t_drop_end"] + 0.02:
            continue
        et = ev["type"]
        if et == "move":
            continue  # Keep rotate/harddrop crisp without clutter
        if et == "rotate":
            if vt - last_click < 0.09:
                continue
            last_click = vt
        stamp_sfx(fbuf, n, et, vt, side=ev.get("side", 0), extra=ev.get("combo", 0))

    # 3. Act 5 Victory phone drop & $100,000 payout cascade!
    tv = sync["t_victory"]
    stamp_sfx(fbuf, n, "harddrop", tv + 1.55)  # Briggs drops PurrfectPhone!
    stamp_sfx(fbuf, n, "victory_cash", tv + 4.35)

    # Soft-clip & write 16-bit stereo WAV
    pcm = array.array("h", [0] * (n * 2))
    for i in range(n * 2):
        v = math.tanh(fbuf[i] * 0.92)
        pcm[i] = max(-32000, min(32000, int(v * 30000)))

    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"[OK] Synthesized event-synced zero-copyright BlockSpin SFX ({dur:.2f}s) -> {out_wav}")


if __name__ == "__main__":
    dur = float(sys.argv[1])
    matches = json.load(open(sys.argv[2], encoding="utf-8"))
    sync = json.load(open(sys.argv[3], encoding="utf-8"))
    out_wav = sys.argv[4]
    build_sfx(dur, matches, sync, out_wav)
