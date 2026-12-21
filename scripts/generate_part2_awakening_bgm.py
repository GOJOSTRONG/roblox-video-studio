#!/usr/bin/env python3
"""
Procedural Cinematic Score for 'In This Town: The Blind Cat Summoner Prince (Part 2)'.
100% pure Python stdlib (zero numpy, LUT sine @ 12kHz -> FFmpeg 48kHz).
Acts:
  - Act 1 (0..cabin_t): Soft rushing Waterfall Basin shore ambience + gentle hopeful harp swell
  - Act 2 (cabin_t..coronation_t): Warm cozy hearth crackle + touching acoustic piano & strings for Tactile Sign Language
  - Act 3 (coronation_t..awake_t): Dark Coronation Night organ/cello drone + distant solemn cathedral bell
  - Act 4 (awake_t..silence_start): Electric 136 BPM soaring heroic Cat Summoner Awakening theme + lightning crack + Subscribe click-ding!
  - Hard Silence Drop (silence_start..silence_end): Pure zeroed Coronation crown-lowering beat
  - Act 5 (silence_end..duration): Explosive Coronation Entrance riser -> colossal royal brass & sub-bass snap boom for Part 3 cliffhanger!
"""
import argparse
import array
import math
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

    basin_t = args.basin_t
    cabin_t = args.cabin_t
    coro_t = args.coronation_t
    awake_t = args.awake_t
    sil0 = args.silence_start
    sil1 = args.silence_end
    snap_t = args.snap_t
    sub_click_t = args.sub_click_t
    light_t = args.lightning_t

    seed = 77319
    lp_water = 0.0
    lp_fire = 0.0

    # Warm emotional F major / D minor piano & harp chords (Cabin & Tactile Sign Language!)
    warm_chords = [
        [53, 60, 65, 69],  # F
        [50, 57, 62, 65],  # Dm
        [46, 53, 58, 62],  # Bb
        [48, 55, 60, 64],  # C
    ]
    # Dark Coronation Night cello & cathedral bell notes
    coro_notes = [45, 48, 46, 45, 43, 45, 41, 43]
    # Soaring heroic Cat Summoner Awakening chords (D minor -> F -> Bb -> C -> A7)
    hero_chords = [
        [50, 57, 62, 69],  # Dm9
        [53, 60, 65, 72],  # F
        [46, 53, 58, 65],  # Bb
        [48, 55, 60, 67],  # C
    ]
    beat_dur = 60.0 / 136.0

    for i in range(n):
        t = i / SR
        if sil0 <= t <= sil1:
            continue

        seed = (1664525 * seed + 1013904223) & 0xFFFFFFFF
        wn = (seed / 2147483648.0) - 1.0
        lp_water = lp_water * 0.89 + wn * 0.11
        lp_fire = lp_fire * 0.94 + wn * 0.06
        crackle = wn * 0.30 if (seed & 0x3FF) == 1 else 0.0

        sl = 0.0
        sr_v = 0.0

        # ACT 0: Part 1 Flashback Preview (0..basin_t) — Dramatic waterfall roar + plunge sub-boom!
        if t < basin_t:
            fade = min(1.0, t / 0.18) * min(1.0, (basin_t - t) / 0.35)
            wf_roar = lp_water * 0.56
            plunge_t = basin_t * 0.45
            p_boom = 0.0
            if t >= plunge_t:
                pdt = t - plunge_t
                p_boom = fsin(pdt * (36.0 + 74.0 * math.exp(-pdt * 4.2))) * math.exp(-pdt * 1.8) * 0.46
            susp = 0.14 * fsin(t * 73.42) + 0.10 * fsin(t * 110.0)
            sl += (wf_roar * 0.94 + p_boom + susp) * fade
            sr_v += (wf_roar * 1.06 + p_boom + susp) * fade

        # ACT 1: Rocky Waterfall Basin Shore & Rescue by Mister Tom
        elif t < cabin_t:
            dt1 = t - basin_t
            fade = min(1.0, dt1 / 0.45) * min(1.0, (cabin_t - t) / 0.65)
            water = lp_water * 0.32
            # Soft hopeful low string swell + delicate harp plucks
            ci = int(dt1 / 2.2) % len(warm_chords)
            ch = warm_chords[ci]
            pad = 0.11 * fsin(t * note_hz(ch[0])) + 0.08 * fsin(t * note_hz(ch[2]))
            st = dt1 % 0.55
            hz = note_hz(ch[int(dt1 / 0.55) % 4] + 12)
            harp = fsin(t * hz) * math.exp(-st * 6.0) * 0.12
            sl += (water * 0.92 + pad + harp * 0.85) * fade
            sr_v += (water * 1.08 + pad + harp * 1.15) * fade

        # ACT 2: Hidden Valley Cabin + Tactile Sign Language (Heartfelt Emotional Core!)
        elif t < coro_t:
            dt2 = t - cabin_t
            fade = min(1.0, dt2 / 0.6) * min(1.0, (coro_t - t) / 0.7)
            ci = int(dt2 / 2.6) % len(warm_chords)
            ch = warm_chords[ci]
            # Warm acoustic piano arpeggio + silky high violin pad
            p_dt = dt2 % 0.44
            p_hz = note_hz(ch[int(dt2 / 0.44) % 4] + 12)
            piano = (fsin(t * p_hz) + 0.35 * fsin(t * p_hz * 2.0)) * math.exp(-p_dt * 4.8) * 0.16
            strings = (
                0.12 * fsin(t * note_hz(ch[0]))
                + 0.09 * fsin(t * note_hz(ch[1] + 12) + 0.01 * fsin(t * 4.2))
                + 0.07 * fsin(t * note_hz(ch[3] + 12))
            ) * (0.72 + 0.28 * min(1.0, dt2 / 8.0))
            hearth = (lp_fire * 0.09 + crackle * 0.35) if dt2 < 8.5 else 0.0
            sl += (piano * 0.92 + strings + hearth) * fade
            sr_v += (piano * 1.08 + strings + hearth) * fade

        # ACT 3: 1 Month Later — Coronation Night & Stepmother's Crocodile Tears
        elif t < awake_t:
            dt3 = t - coro_t
            fade = min(1.0, dt3 / 0.55) * min(1.0, (awake_t - t) / 0.55)
            ni = int(dt3 / 1.5) % len(coro_notes)
            hz = note_hz(coro_notes[ni])
            # Ominous royal cello & low pipe-organ suspense bed
            cello = (
                0.19 * fsin(t * hz)
                + 0.11 * fsin(t * hz * 2.0)
                + 0.06 * fsin(t * hz * 3.0)
            ) * (0.85 + 0.15 * fsin(t * 3.0))
            # Solemn distant coronation bell toll every 3.2s
            b_dt = dt3 % 3.2
            bell = (
                fsin(t * 220.0) * math.exp(-b_dt * 1.8) * 0.11
                + fsin(t * 523.25) * math.exp(-b_dt * 3.4) * 0.06
            )
            sl += (cello + bell) * fade
            sr_v += (cello + bell * 0.9) * fade

        # ACT 4: Sunlit Canyon Awakening — 1-by-1 Elemental Cats Dopamine Escalation!
        elif t < sil0:
            dt4 = t - awake_t
            fade = min(1.0, dt4 / 0.45) * min(1.0, (sil0 - t) / 0.30)
            b_idx = int(dt4 / beat_dur)
            b_dt = dt4 - b_idx * beat_dur
            ci = (b_idx // 4) % len(hero_chords)
            ch = hero_chords[ci]

            # Punchy heroic taiko & sub pulse
            kick = 0.0
            if b_idx % 2 == 0 or (b_idx % 4 == 3 and b_dt < 0.16):
                kf = 50.0 + 98.0 * math.exp(-b_dt * 26.0)
                kick = fsin(b_dt * kf) * math.exp(-b_dt * 13.5) * 0.33

            # Shimmering soaring arpeggio + heroic brass fifths
            sub_dt = dt4 % (beat_dur * 0.5)
            arp_hz = note_hz(ch[b_idx % 4] + 12)
            arp = (fsin(t * arp_hz) + 0.40 * fsin(t * arp_hz * 2.0)) * math.exp(-sub_dt * 8.5) * 0.15
            brass = (
                0.15 * fsin(t * note_hz(ch[0] - 12))
                + 0.10 * fsin(t * note_hz(ch[1]))
                + 0.07 * fsin(t * note_hz(ch[2] + 12))
            )

            # Lightning shatter snap crack SFX when Lightning_Cat shatters the pine stump!
            zap = 0.0
            if light_t <= t <= light_t + 0.55:
                zdt = t - light_t
                zap = (wn * math.exp(-zdt * 11.0) * 0.36) + fsin(zdt * (840.0 * math.exp(-zdt * 4.0))) * math.exp(-zdt * 9.0) * 0.22

            # Riser right into the Coronation Silence Drop!
            riser = 0.0
            if t > sil0 - 2.4:
                ru = (t - (sil0 - 2.4)) / 2.4
                riser = fsin(t * (130.0 + 360.0 * ru * ru)) * ru * 0.15

            sl += (kick + arp * 1.1 + brass + zap + riser) * fade
            sr_v += (kick + arp * 0.9 + brass + zap + riser) * fade

        # ACT 5: Return to Coronation Archway -> Explosive Summoner Seal Cliffhanger Boom!
        else:
            dt5 = t - sil1
            fade_end = 1.0 if (dur - t) > 0.35 else max(0.0, (dur - t) / 0.35)
            if t < snap_t:
                # Tense heroic march building straight into Gary's Coronation Snap!
                u = min(1.0, dt5 / max(0.5, snap_t - sil1))
                p_dt = dt5 % 0.42
                pulse = fsin(p_dt * (54.0 + 70.0 * math.exp(-p_dt * 24.0))) * math.exp(-p_dt * 14.0) * (0.20 + 0.16 * u)
                riser = fsin(t * (110.0 + 340.0 * u * u)) * u * 0.16
                pad = 0.13 * fsin(t * 73.42) + 0.10 * fsin(t * 110.0)
                sl += (pulse + riser + pad) * fade_end
                sr_v += (pulse + riser + pad) * fade_end
            else:
                # COLOSSAL ROYAL SUMMONER SEAL BOOM + SOARING CLIFFHANGER BRASS CHORD!
                sdt = t - snap_t
                boom_f = 34.0 + 78.0 * math.exp(-sdt * 3.8)
                boom = fsin(sdt * boom_f) * math.exp(-sdt * 1.35) * 0.52
                # Crisp finger-snap crack at sdt=0
                snap_fx = (wn * math.exp(-sdt * 48.0) * 0.40) if sdt < 0.12 else 0.0
                # Massive triumphant D-minor / heroic royal brass swell
                b_idx = int(sdt / beat_dur)
                b_dt = sdt - b_idx * beat_dur
                kick = fsin(b_dt * (48.0 + 90.0 * math.exp(-b_dt * 25.0))) * math.exp(-b_dt * 13.0) * 0.28 if (b_idx % 2 == 0) else 0.0
                epic_chord = (
                    0.18 * fsin(t * 73.42)
                    + 0.14 * fsin(t * 146.83)
                    + 0.11 * fsin(t * 220.00)
                    + 0.09 * fsin(t * 293.66)
                    + 0.07 * fsin(t * 440.00)
                ) * min(1.0, sdt / 0.45)
                sl += (boom + snap_fx + kick + epic_chord) * fade_end
                sr_v += (boom + snap_fx + kick + epic_chord) * fade_end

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
    print(f"[BGM] Synthesized Part 2 Awakening score -> {args.out} ({dur:.2f}s @ {SR}Hz)")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--duration", type=float, required=True)
    ap.add_argument("--basin-t", type=float, required=True)
    ap.add_argument("--cabin-t", type=float, required=True)
    ap.add_argument("--coronation-t", type=float, required=True)
    ap.add_argument("--awake-t", type=float, required=True)
    ap.add_argument("--lightning-t", type=float, required=True)
    ap.add_argument("--silence-start", type=float, required=True)
    ap.add_argument("--silence-end", type=float, required=True)
    ap.add_argument("--snap-t", type=float, required=True)
    ap.add_argument("--sub-click-t", type=float, required=True)
    synthesize(ap.parse_args())


if __name__ == "__main__":
    main()
