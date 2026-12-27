#!/usr/bin/env python3
"""
100% Original Zero-Copyright Midnight Horror Music-Box -> Dark Synthwave Comeback BGM (Episode 4)
Brand-new key (D Minor / Tritone Ab / E Phrygian) & eerie horror voicings:
  - Act 1–2 (Midnight Town & Briggs Rumor): Haunting detuned Music-Box Lullaby over low fog sub-drone!
  - Act 3–4 (Survivors & Thin Monster Reveal): Slow creeping Heartbeat Sub-Bass + dissonant bowed horror violin!
  - Act 5 (Phase 1 Survival): Frantic industrial heartbeat + dark ominous bass pulse!
  - Exact 0.55s 0.000000 RMS DEAD SILENCE on Monster Grin Loom!
  - Act 6 (Max Brightness Comeback): Blazing Heroic Dark-Synthwave Overdrive & Choir Lead!
  - Act 7 (Sunrise -> Cracked Phone Grin Stinger): Warm dawn chord suddenly freezing into a single detuned music-box chime + sinister sub-drone!
"""
import array
import json
import math
import sys
import wave

SR = 12000
TWO_PI = 2.0 * math.pi


def note_freq(midi):
    return 440.0 * (2.0 ** ((midi - 69) / 12.0))


def synth_bgm(dur, sync, out_wav):
    n = int(math.ceil(dur * SR))
    buf = array.array("h", [0] * (n * 2))

    t_rumor   = sync["t_rumor"]
    t_surv    = sync["t_survivors"]
    t_curfew  = sync["t_curfew"]
    t_tourney = sync["t_tourney_start"]
    t_drop0   = sync["t_drop_start"]
    t_drop1   = sync["t_drop_end"]
    t_victory = sync["t_victory"]
    t_stinger = sync["t_phone_stinger"]
    slomos    = sync.get("slomo_windows", [])

    # Creepy D-minor / Tritone G# music-box lullaby notes!
    mb_notes = [74, 77, 81, 80, 77, 74, 73, 74, 74, 77, 82, 81, 77, 76, 73, 74]
    # Dark D-minor -> Bb -> Gm -> A7 synthwave comeback chords!
    dk_chords = [(38, 50, 53, 57), (34, 46, 50, 53), (43, 50, 55, 58), (45, 52, 57, 61)]
    dk_arp    = [62, 65, 69, 74, 73, 69, 65, 62, 70, 69, 65, 62, 64, 67, 69, 73]
    # Warm dawn resolution chord (D Major)
    dawn_ch   = (50, 57, 62, 66, 69)

    for i in range(n):
        t = i / SR
        if t_drop0 - 0.015 <= t <= t_drop1 + 0.010:
            continue

        slomo_factor = 1.0
        for s0, sp, s1 in slomos:
            if s0 <= t <= s1:
                span = (sp - s0) if t < sp else (s1 - sp)
                u = min(1.0, abs(t - sp) / max(0.05, span))
                f = 0.54 + 0.46 * (u ** 1.4)
                if f < slomo_factor:
                    slomo_factor = f

        lv = rv = 0.0

        if t < t_surv:
            # Haunting Midnight Music-Box Lullaby + Deep Sub-Bass Fog Drone!
            step_t = 0.42
            step = int(t / step_t) % len(mb_notes)
            local = (t % step_t) / step_t
            # Slight eerie pitch warp (detuned antique music box!)
            warp = 1.0 + 0.004 * math.sin(t * 2.1)
            mf = note_freq(mb_notes[step]) * warp
            mb = (math.sin(TWO_PI * mf * t) + 0.35 * math.sin(TWO_PI * mf * 2.01 * t)) * math.exp(-local * 5.2) * 0.24
            # Low ominous fog drone (D1 + A1 + eerie tritone Ab2 shimmer!)
            drone = (
                math.sin(TWO_PI * 36.71 * t) * 0.24
                + math.sin(TWO_PI * 55.0 * t) * 0.14
                + math.sin(TWO_PI * 103.83 * t) * (0.06 + 0.05 * math.sin(t * 0.9))
            )
            # Slow ominous horror string swell during Briggs rumor!
            viola = 0.0
            if t >= t_rumor:
                viola = (math.sin(TWO_PI * 311.13 * t) + 0.5 * math.sin(TWO_PI * 329.63 * t)) * 0.075 * (0.5 + 0.5 * math.sin(t * 1.4))
            lv = drone + viola + mb * 1.15
            rv = drone + viola + mb * 0.85

        elif t < t_tourney:
            # Midnight Curfew & Thin Monster Reveal — Creeping Heartbeat + Bowed Dissonance!
            is_rev = t >= t_curfew
            hb_period = 0.72 if is_rev else 0.88
            hb_u = (t % hb_period) / hb_period
            # Authentic lub-dub heartbeat sub pulse!
            lub = math.sin(TWO_PI * (54.0 - 18.0 * hb_u) * hb_u) * math.exp(-hb_u * 26.0) * 0.38
            dub_u = max(0.0, hb_u - 0.24)
            dub = (math.sin(TWO_PI * (48.0 - 14.0 * dub_u) * dub_u) * math.exp(-dub_u * 28.0) * 0.30) if hb_u >= 0.24 else 0.0
            # Tense dissonant eerie horror violin harmonic!
            screech = (
                math.sin(TWO_PI * (622.25 + 6.0 * math.sin(t * 3.8)) * t) * 0.065
                + math.sin(TWO_PI * 659.25 * t) * 0.045
            ) * (1.25 if is_rev else 0.65)
            drone = math.sin(TWO_PI * 36.71 * t) * 0.22 + math.sin(TWO_PI * 73.42 * t) * 0.10
            lv = drone + lub + dub + screech * 0.85
            rv = drone + lub + dub + screech * 1.15

        elif t < t_victory:
            # Interactive Midnight Spin Blox Survival Showdown!
            is_p2 = t > t_drop1
            bpm = 154.0 if is_p2 else 138.0
            beat = t * bpm / 60.0
            bar = int(beat // 4) % 4
            sub = beat % 1.0
            sixteenth = (beat * 4) % 1.0
            step = int(beat * 4) % 16
            ch = dk_chords[bar]

            bf = note_freq(ch[0] + (12 if is_p2 and int(beat * 2) % 2 == 1 else 0)) * slomo_factor
            bass = (math.sin(TWO_PI * bf * t) + 0.52 * math.sin(TWO_PI * bf * 2.0 * t) + 0.26 * math.sin(TWO_PI * bf * 3.0 * t)) * math.exp(-((beat * 2) % 1.0) * 5.0) * (0.31 if is_p2 else 0.26)
            af = note_freq(dk_arp[step] + (12 if is_p2 else 0)) * slomo_factor
            arp = (math.sin(TWO_PI * af * t) + 0.35 * math.sin(TWO_PI * af * 2.0 * t)) * math.exp(-sixteenth * 7.5) * (0.24 if is_p2 else 0.13)
            kick = math.sin(TWO_PI * (46.0 + 110.0 * math.exp(-sub * 36.0)) * sub) * math.exp(-sub * 16.0) * 0.36 * slomo_factor
            hat = (((i * 1103515245 + 12345) & 0x7FFF) / 16384.0 - 1.0) * math.exp(-((beat + 0.5) % 1.0) * 44.0) * 0.075 * slomo_factor

            lead = 0.0
            if is_p2:
                # Blazing triumphant light-shatter synth lead!
                lf = note_freq(ch[3] + 12) * slomo_factor
                lead = (math.sin(TWO_PI * lf * t) + 0.42 * math.sin(TWO_PI * lf * 2.0 * t)) * math.exp(-sub * 2.6) * 0.14
                if slomo_factor < 0.95:
                    lead += math.sin(TWO_PI * 44.0 * t) * (1.0 - slomo_factor) * 0.46
            else:
                # Unsettling minor-2nd horror dread shimmer while lights go out!
                lead = math.sin(TWO_PI * 622.25 * t) * 0.055 * (0.5 + 0.5 * math.sin(t * 5.0))

            pan = 0.78 if (step % 2 == 0) else 1.22
            lv = bass + kick + hat + lead + arp * pan
            rv = bass + kick + hat + lead + arp * (2.0 - pan)

        else:
            # Sunrise Relief -> SUDDEN CHILLING CRACKED-PHONE GRIN STINGER!
            fade = max(0.0, min(1.0, (dur - t) / 1.1))
            if t < t_stinger:
                u = min(1.0, (t - t_victory) / 1.2)
                pad = sum(math.sin(TWO_PI * note_freq(m) * t) for m in dawn_ch) * 0.078 * u
                shimmer = math.sin(TWO_PI * 1174.66 * t) * math.exp(-((t - t_victory) % 0.65) * 4.5) * 0.14
                lv = (pad + shimmer * 0.9) * fade
                rv = (pad + shimmer * 1.1) * fade
            else:
                # Pure dread silence-under-drone + detuned single horror music-box notes!
                ts = t - t_stinger
                drone = math.sin(TWO_PI * 36.71 * t) * 0.30 + math.sin(TWO_PI * 77.78 * t) * 0.12
                st_notes = [74, 73, 74, 68]
                idx_s = int(ts / 0.68) % len(st_notes)
                loc_s = (ts % 0.68) / 0.68
                mf = note_freq(st_notes[idx_s]) * (1.0 - 0.008 * loc_s)
                mb = math.sin(TWO_PI * mf * t) * math.exp(-loc_s * 4.2) * 0.24
                lv = (drone + mb * 1.15) * fade
                rv = (drone + mb * 0.85) * fade

        buf[i * 2]     = max(-32767, min(32767, int(lv * 19500)))
        buf[i * 2 + 1] = max(-32767, min(32767, int(rv * 19500)))

    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(buf.tobytes())
    print(f"[OK] Synthesized Midnight Horror Music-Box -> Synthwave BGM ({dur:.2f}s) -> {out_wav}")


if __name__ == "__main__":
    dur = float(sys.argv[1])
    sync = json.load(open(sys.argv[2], encoding="utf-8"))
    synth_bgm(dur, sync, sys.argv[3])
