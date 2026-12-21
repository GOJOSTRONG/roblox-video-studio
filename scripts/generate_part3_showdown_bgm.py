#!/usr/bin/env python3
"""
Procedural Cinematic Score & Authentic Naruto Log-Exchange SFX for 'Blind Prince Part 3 (Finale)'.
100% pure Python stdlib (zero numpy, LUT sine @ 12kHz -> FFmpeg 48kHz).
Acts & Synchronized SFX:
  - Act 0 (0..hug_t): Dramatic Coronation Night Part 2 Recap chord & heroic pulse
  - Act 1 (hug_t..silence_start): Deceptively sweet fake-reunion celesta turning icy ominous + blade-draw SHING! + riser
  - Hard Silence Drop (silence_start..silence_end, 0.55s): Pure 0.000 silence
  - Act 2 (silence_end..crown_t): Authentic Naruto POOF! smoke burst + Hyoshigi wooden log THUNK/CLACK! -> 142 BPM heroic shinobi battle score + Lightning disarm zap + Subscribe chime + Glacial ice lock slam!
  - Act 3 (crown_t..duration): Majestic emotional Royal Crowning Orchestral Fanfare (soaring major brass, warm strings, golden sky-lantern bells!)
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

    hug_t = args.hug_t
    blade_t = args.blade_t
    sil0 = args.silence_start
    sil1 = args.silence_end
    poof_t = args.poof_t
    disarm_t = args.disarm_t
    sub_click_t = args.sub_click_t
    frost_t = args.frost_t
    crown_t = args.crown_t

    seed = 94127
    lp_smoke = 0.0

    # Deceptive fake-sweet chords turning ominous
    hug_chords = [[62, 69, 74, 77], [58, 65, 70, 74], [57, 64, 69, 73], [55, 62, 67, 70]]
    # Heroic 142 BPM shinobi-fantasy battle progression
    battle_chords = [[50, 57, 62, 69], [46, 53, 58, 65], [48, 55, 60, 67], [45, 52, 57, 64]]
    # Triumphant Royal Crowning Major Fanfare (F -> Bb -> C -> F!)
    crown_chords = [[53, 60, 65, 69], [58, 65, 70, 74], [60, 67, 72, 76], [53, 60, 65, 72]]

    beat_dur = 60.0 / 142.0

    for i in range(n):
        t = i / SR
        if sil0 <= t <= sil1:
            continue

        seed = (1664525 * seed + 1013904223) & 0xFFFFFFFF
        wn = (seed / 2147483648.0) - 1.0
        lp_smoke = lp_smoke * 0.80 + wn * 0.20

        sl = 0.0
        sr_v = 0.0

        # ACT 0: Part 2 Recap Cold-Open
        if t < hug_t:
            fade = min(1.0, t / 0.20) * min(1.0, (hug_t - t) / 0.35)
            p_dt = t % 0.42
            kick = fsin(p_dt * (52.0 + 82.0 * math.exp(-p_dt * 24.0))) * math.exp(-p_dt * 14.0) * 0.24
            pad = 0.16 * fsin(t * 73.42) + 0.12 * fsin(t * 146.83) + 0.09 * fsin(t * 220.0)
            sl += (kick + pad) * fade
            sr_v += (kick + pad) * fade

        # ACT 1: Fake Tears Hug -> Hidden Blade Draw SHING! -> Pre-Drop Riser
        elif t < sil0:
            dt1 = t - hug_t
            fade = min(1.0, dt1 / 0.45) * min(1.0, (sil0 - t) / 0.25)
            if t < blade_t:
                ci = int(dt1 / 2.2) % len(hug_chords)
                ch = hug_chords[ci]
                st = dt1 % 0.42
                hz = note_hz(ch[int(dt1 / 0.42) % 4] + 12)
                cel = (fsin(t * hz) + 0.3 * fsin(t * hz * 2.0)) * math.exp(-st * 6.5) * 0.13
                pad = 0.11 * fsin(t * note_hz(ch[0] - 12)) + 0.08 * fsin(t * note_hz(ch[1]))
                sl += (cel * 0.9 + pad) * fade
                sr_v += (cel * 1.1 + pad) * fade
            else:
                dt_b = t - blade_t
                # Cold ominous low cello drone + dissonant high tension violin
                cello = 0.20 * fsin(t * 55.0) + 0.12 * fsin(t * 110.0) + 0.08 * fsin(t * 116.54)
                # Razor-sharp metallic silver blade draw SHING! right at blade_t
                shing = 0.0
                if dt_b < 0.65:
                    shing = (
                        fsin(dt_b * (2850.0 + 620.0 * dt_b)) * math.exp(-dt_b * 7.5) * 0.18
                        + fsin(dt_b * 4120.0) * math.exp(-dt_b * 9.5) * 0.10
                    )
                riser = 0.0
                if t > sil0 - 2.6:
                    ru = (t - (sil0 - 2.6)) / 2.6
                    riser = fsin(t * (135.0 + 420.0 * ru * ru)) * ru * 0.17
                sl += (cello + shing + riser) * fade
                sr_v += (cello + shing + riser) * fade

        # ACT 2: NARUTO LOG EXCHANGE POOF! + WOOD THUNK! -> HEROIC 142 BPM ELEMENTAL SHOWDOWN!
        elif t < crown_t:
            dt2 = t - sil1
            fade = min(1.0, (crown_t - t) / 0.55)
            b_idx = int(dt2 / beat_dur)
            b_dt = dt2 - b_idx * beat_dur
            ci = (b_idx // 4) % len(battle_chords)
            ch = battle_chords[ci]

            # Punchy anime taiko battle percussion
            kick = 0.0
            if b_idx % 2 == 0 or (b_idx % 4 == 3 and b_dt < 0.16):
                kf = 52.0 + 102.0 * math.exp(-b_dt * 26.0)
                kick = fsin(b_dt * kf) * math.exp(-b_dt * 14.0) * 0.34
            # Fast shinobi shamisen/string plucks
            sub_dt = dt2 % (beat_dur * 0.5)
            st_hz = note_hz(ch[b_idx % 4] + 12)
            ost = (fsin(t * st_hz) + 0.45 * fsin(t * st_hz * 2.0)) * math.exp(-sub_dt * 10.5) * 0.15
            bass = fsin(t * note_hz(ch[0] - 12)) * 0.18

            # 1) AUTHENTIC NARUTO SUBSTITUTION POOF! SMOKE BURST + WOOD-BLOCK CLACK/THUNK!
            kawarimi_fx = 0.0
            if poof_t <= t <= poof_t + 0.85:
                pdt = t - poof_t
                # Crisp white-smoke POOF puff burst (0..0.38s)
                poof_noise = lp_smoke * math.exp(-pdt * 9.5) * 0.62
                poof_body = fsin(pdt * (165.0 * math.exp(-pdt * 5.5) + 48.0)) * math.exp(-pdt * 10.0) * 0.42
                kawarimi_fx += poof_noise + poof_body
                # Classic anime resonant wooden log THUNK / Hyoshigi CLACK (+0.11s when blade jams into wood!)
                if pdt >= 0.11:
                    wdt = pdt - 0.11
                    wood_thunk = (
                        fsin(wdt * 680.0) * math.exp(-wdt * 28.0) * 0.34
                        + fsin(wdt * 1190.0) * math.exp(-wdt * 36.0) * 0.24
                        + fsin(wdt * 240.0) * math.exp(-wdt * 18.0) * 0.28
                    )
                    kawarimi_fx += wood_thunk

            # 2) LIGHTNING CAT DISARM ELECTRIC CRACK + STEEL CLANG!
            zap_fx = 0.0
            if disarm_t <= t <= disarm_t + 0.60:
                zdt = t - disarm_t
                zap_fx = (
                    wn * math.exp(-zdt * 12.0) * 0.35
                    + fsin(zdt * 1980.0) * math.exp(-zdt * 11.0) * 0.18
                    + fsin(zdt * (820.0 * math.exp(-zdt * 4.0))) * math.exp(-zdt * 9.0) * 0.22
                )

            # 3) FROST GUARDIAN CAT GLACIAL ICE-LOCK SLAM & CRYSTALLINE SHIMMER!
            frost_fx = 0.0
            if frost_t <= t <= frost_t + 0.95:
                fdt = t - frost_t
                slam = fsin(fdt * (34.0 + 78.0 * math.exp(-fdt * 4.5))) * math.exp(-fdt * 2.2) * 0.48
                ice_chime = (
                    fsin(fdt * 2093.0) * math.exp(-fdt * 6.5) * 0.12
                    + fsin(fdt * 2637.0) * math.exp(-fdt * 7.5) * 0.10
                )
                frost_fx = slam + ice_chime

            sl += (kick + ost * 1.1 + bass + kawarimi_fx + zap_fx + frost_fx) * fade
            sr_v += (kick + ost * 0.9 + bass + kawarimi_fx + zap_fx + frost_fx) * fade

        # ACT 3: MAJESTIC TRIUMPHANT ROYAL CROWNING FINALE (LONG LIVE KING GARY!)
        else:
            dt3 = t - crown_t
            fade = min(1.0, dt3 / 0.70) * (1.0 if (dur - t) > 0.40 else max(0.0, (dur - t) / 0.40))
            ci = int(dt3 / 2.8) % len(crown_chords)
            ch = crown_chords[ci]
            # Warm triumphant orchestral brass & soaring strings
            orch = (
                0.17 * fsin(t * note_hz(ch[0] - 12))
                + 0.14 * fsin(t * note_hz(ch[0]))
                + 0.11 * fsin(t * note_hz(ch[1]))
                + 0.09 * fsin(t * note_hz(ch[2]))
                + 0.07 * fsin(t * note_hz(ch[3]) + 0.01 * fsin(t * 4.5))
            )
            # Sparkling golden lantern harp arpeggio
            h_dt = dt3 % 0.36
            h_hz = note_hz(ch[int(dt3 / 0.36) % 4] + 12)
            harp = (fsin(t * h_hz) + 0.35 * fsin(t * h_hz * 2.0)) * math.exp(-h_dt * 5.2) * 0.14
            sl += (orch + harp * 0.88) * fade
            sr_v += (orch + harp * 1.12) * fade

        # Crisp Mid-Story Subscribe Click + 2-Note Chime!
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
    print(f"[BGM] Synthesized Part 3 Showdown + Naruto Log Jutsu score -> {args.out} ({dur:.2f}s @ {SR}Hz)")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--duration", type=float, required=True)
    ap.add_argument("--hug-t", type=float, required=True)
    ap.add_argument("--blade-t", type=float, required=True)
    ap.add_argument("--silence-start", type=float, required=True)
    ap.add_argument("--silence-end", type=float, required=True)
    ap.add_argument("--poof-t", type=float, required=True)
    ap.add_argument("--disarm-t", type=float, required=True)
    ap.add_argument("--sub-click-t", type=float, required=True)
    ap.add_argument("--frost-t", type=float, required=True)
    ap.add_argument("--crown-t", type=float, required=True)
    synthesize(ap.parse_args())


if __name__ == "__main__":
    main()
