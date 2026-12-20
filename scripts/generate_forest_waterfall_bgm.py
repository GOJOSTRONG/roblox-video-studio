#!/usr/bin/env python3
"""
Procedural Atmospheric Orchestral Fantasy + Forest Ambush + Roaring Waterfall Cliffhanger Score.
100% pure Python stdlib (zero numpy, LUT sine @ 12kHz -> FFmpeg 48kHz).
Acts:
  - Aerial Town & Gentle Blind Prince (0..betrayal_t): Warm celesta + airy flute + soft strings
  - Stepmother Betrayal & Forest Trap (betrayal_t..silence_start): Low ominous cello ostinato + eerie forest wind
  - Hard Silence Drop (silence_start..silence_end): Pure zeroed tension beat
  - Game Cats Forest Battle (silence_end..waterfall_t): Fast 138 BPM heroic taiko + bass + bright strings + Subscribe click-ding
  - Thunder Falls Slip & Part 2 Cliffhanger (waterfall_t..duration): Roaring procedural waterfall cascade + deep sub-bass plunge boom!
"""
import argparse
import array
import math
import struct
import wave

SR = 12000
LUT_N = 4096
SIN_LUT = [math.sin(2.0 * math.pi * i / LUT_N) for i in range(LUT_N)]


def fsin(phase):
    return SIN_LUT[int(phase * LUT_N) & (LUT_N - 1)]


def note_hz(midi):
    return 440.0 * (2.0 ** ((midi - 69) / 12.0))


def synthesize(args):
    dur = args.duration
    n = int(dur * SR)
    buf_l = [0.0] * n
    buf_r = [0.0] * n

    betrayal_t = args.betrayal_t
    forest_t = args.forest_t
    sil0 = args.silence_start
    sil1 = args.silence_end
    wf_t = args.waterfall_t
    sub_click_t = args.sub_click_t
    slip_t = args.slip_t

    # Deterministic LCG noise generator for realistic forest wind & roaring waterfall cascade!
    seed = 133742
    lp_wind = 0.0
    lp_water1 = 0.0
    lp_water2 = 0.0

    # Gentle medieval town harp/celesta arpeggio (D minor / F major fairy-tale chords)
    town_chords = [
        [62, 69, 74, 77],  # Dm
        [58, 65, 70, 74],  # Bb
        [60, 67, 72, 76],  # C
        [65, 72, 77, 81],  # F
    ]
    # Dark betrayal cello notes
    dark_notes = [45, 46, 45, 43, 45, 48, 46, 43]
    # Heroic battle minor progression
    battle_chords = [
        [50, 57, 62, 65],  # Dm
        [46, 53, 58, 62],  # Bb
        [48, 55, 60, 64],  # C
        [45, 52, 57, 61],  # A7
    ]

    beat_dur = 60.0 / 138.0

    for i in range(n):
        t = i / SR
        if sil0 <= t <= sil1:
            continue

        # Fast deterministic white noise [-1, 1]
        seed = (1664525 * seed + 1013904223) & 0xFFFFFFFF
        wn = (seed / 2147483648.0) - 1.0
        lp_wind = lp_wind * 0.96 + wn * 0.04
        lp_water1 = lp_water1 * 0.84 + wn * 0.16
        lp_water2 = lp_water2 * 0.94 + wn * 0.06

        sl = 0.0
        sr_v = 0.0

        # ACT 1: Aerial Town & Gentle Mute/Blind Prince Theme
        if t < betrayal_t:
            fade = min(1.0, t / 0.6) * min(1.0, (betrayal_t - t) / 0.8)
            ci = int(t / 2.4) % len(town_chords)
            ch = town_chords[ci]
            # Warm airy string pad
            pad = (
                0.11 * fsin(t * note_hz(ch[0] - 12))
                + 0.09 * fsin(t * note_hz(ch[1]))
                + 0.07 * fsin(t * note_hz(ch[2]) + 0.25)
            )
            # Sparkling celesta arpeggio
            step_t = t % 0.40
            ni = int(t / 0.40) % 4
            hz = note_hz(ch[ni] + 12)
            cel = (fsin(t * hz) + 0.3 * fsin(t * hz * 2.0)) * math.exp(-step_t * 6.5) * 0.14
            # Gentle airy flute melody
            f_hz = note_hz(ch[(int(t / 1.2) + 2) % 4] + 12)
            flute = fsin(t * f_hz + 0.012 * fsin(t * 5.2)) * 0.08 * (0.65 + 0.35 * fsin(t * 0.8))
            sl += (pad + cel * 0.85 + flute * 1.1) * fade
            sr_v += (pad + cel * 1.15 + flute * 0.9) * fade

        # ACT 2: Cruel Stepmother Betrayal & Deep Whispering Forest Suspense
        elif t < sil0:
            dt2 = t - betrayal_t
            fade = min(1.0, dt2 / 0.6) * min(1.0, (sil0 - t) / 0.35)
            ni = int(dt2 / 1.4) % len(dark_notes)
            hz = note_hz(dark_notes[ni])
            # Deep ominous cello drone + bow vibrato
            cello = (
                0.19 * fsin(t * hz)
                + 0.11 * fsin(t * hz * 2.0 + 0.1)
                + 0.05 * fsin(t * hz * 3.0)
            ) * (0.82 + 0.18 * fsin(t * 3.4))
            # Suspenseful clock-like pizzicato pulse
            p_dt = dt2 % 0.55
            p_hz = note_hz(dark_notes[(ni + 2) % len(dark_notes)] + 24)
            pizz = fsin(t * p_hz) * math.exp(-p_dt * 15.0) * 0.12
            # Rising forest wind & pre-ambush riser
            wind = lp_wind * (0.28 if t >= forest_t else 0.10)
            riser = 0.0
            if t > sil0 - 3.2:
                ru = (t - (sil0 - 3.2)) / 3.2
                riser = fsin(t * (140.0 + 380.0 * ru * ru)) * ru * 0.14
            sl += (cello + pizz + wind + riser) * fade
            sr_v += (cello + pizz * 0.85 + wind * 1.15 + riser) * fade

        # ACT 3: Game Cats Forest Battle Climax -> Thunder Falls Slip & Cliffhanger!
        else:
            dt3 = t - sil1
            in_wf = t >= wf_t
            battle_gain = 1.0 if not in_wf else max(0.28, 1.0 - (t - wf_t) / 2.2)

            # Fast 138 BPM Heroic Taiko & Bass Action Bed
            b_idx = int(dt3 / beat_dur)
            b_dt = dt3 - b_idx * beat_dur
            ci = (b_idx // 4) % len(battle_chords)
            ch = battle_chords[ci]

            # Punchy taiko kick on beats 0, 2, 2.5
            kick = 0.0
            if b_idx % 2 == 0 or (b_idx % 4 == 3 and b_dt < 0.18):
                kf = 48.0 + 95.0 * math.exp(-b_dt * 26.0)
                kick = fsin(b_dt * kf) * math.exp(-b_dt * 14.0) * 0.34

            # Driving strings ostinato
            sub_dt = dt3 % (beat_dur * 0.5)
            st_hz = note_hz(ch[b_idx % 4] + 12)
            ost = (fsin(t * st_hz) + 0.45 * fsin(t * st_hz * 2.0)) * math.exp(-sub_dt * 9.0) * 0.15
            bass = fsin(t * note_hz(ch[0] - 12)) * 0.18

            sl += (kick + ost * 1.1 + bass) * battle_gain
            sr_v += (kick + ost * 0.9 + bass) * battle_gain

            # Roaring Thunder Falls Waterfall Ambience (swells dramatically as Gary nears & plunges over the falls!)
            if t >= wf_t - 1.5:
                wf_u = min(1.0, (t - (wf_t - 1.5)) / 2.5)
                wf_roar = (lp_water1 * 0.32 + lp_water2 * 0.48) * wf_u * (1.0 if t < slip_t else 1.35)
                sl += wf_roar * 0.95
                sr_v += wf_roar * 1.05

            # Massive Sub-Bass Cliffhanger Plunge Boom & Eerie Lingering Chord!
            if t >= slip_t:
                sdt = t - slip_t
                boom_f = 32.0 + 70.0 * math.exp(-sdt * 3.8)
                boom = fsin(sdt * boom_f) * math.exp(-sdt * 1.45) * 0.50
                # Dramatic dark minor swell holding through TO BE CONTINUED
                fade_end = 1.0 if (dur - t) > 0.35 else max(0.0, (dur - t) / 0.35)
                cliff_pad = (
                    0.18 * fsin(t * 55.0)
                    + 0.13 * fsin(t * 82.41)
                    + 0.10 * fsin(t * 130.81)
                ) * min(1.0, sdt / 0.65) * fade_end
                sl += boom + cliff_pad
                sr_v += boom + cliff_pad

        # Subtle Crisp Mid-Story Subscribe Click + 2-Note Chime Ding!
        if sub_click_t <= t <= sub_click_t + 0.55:
            cdt = t - sub_click_t
            clk = fsin(cdt * 1650.0) * math.exp(-cdt * 70.0) * 0.15
            d1 = fsin(cdt * 1046.5) * math.exp(-cdt * 12.0) * 0.14
            d2 = (fsin((cdt - 0.085) * 1567.98) * math.exp(-(cdt - 0.085) * 9.0) * 0.17) if cdt > 0.085 else 0.0
            sl += clk + d1 + d2
            sr_v += clk + d1 + d2

        buf_l[i] = max(-0.95, min(0.95, sl))
        buf_r[i] = max(-0.95, min(0.95, sr_v))

    pcm = array.array("h")
    for i in range(n):
        pcm.append(int(buf_l[i] * 32767))
        pcm.append(int(buf_r[i] * 32767))

    with wave.open(args.out, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"[BGM] Synthesized atmospheric town/forest/waterfall score -> {args.out} ({dur:.2f}s @ {SR}Hz)")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--duration", type=float, required=True)
    ap.add_argument("--betrayal-t", type=float, required=True)
    ap.add_argument("--forest-t", type=float, required=True)
    ap.add_argument("--silence-start", type=float, required=True)
    ap.add_argument("--silence-end", type=float, required=True)
    ap.add_argument("--waterfall-t", type=float, required=True)
    ap.add_argument("--slip-t", type=float, required=True)
    ap.add_argument("--sub-click-t", type=float, required=True)
    synthesize(ap.parse_args())


if __name__ == "__main__":
    main()
