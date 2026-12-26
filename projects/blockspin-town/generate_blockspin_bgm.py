#!/usr/bin/env python3
"""
100% Original Zero-Copyright Multi-Act Procedural BGM Synthesizer (Pure Python Stdlib)
for 'In This Town: BlockSpin' (projects/blockspin-town).

Synthesizes at 12,000 Hz stereo (4x fast on Termux/CI) -> upsampled smoothly to 48 kHz:
  - Act 1 (Town Montage): Playful bouncy synth-marimba & funky bassline
  - Act 2 (Gary $0.01 & Age-10 Losses): Comedic droopy lo-fi minor plucks + bully brass sting
  - Act 3 (1v1 Tournament Phase 1): Driving 142 BPM original neon chiptune-synthwave
  - Silence Drop (drop_reveal): Exact 0.000000 RMS hard silence!
  - Act 4 (NEO MASTER Awakening + Slow-Mo Ramps): Electric synthwave arps + bass pitch dip on slow-mo!
  - Act 5 (Pure Epic Victory): Triumphant uplifting brass-synth victory fanfare
"""
import array
import json
import math
import sys
import wave

SR = 12000


def note_freq(midi):
    return 440.0 * (2.0 ** ((midi - 69) / 12.0))


def synth_bgm(dur, sync, out_wav):
    n = int(math.ceil(dur * SR))
    buf = array.array("h", [0] * (n * 2))

    t_penny = sync["t_gary_penny"]
    t_bully = sync["t_briggs_bully"]
    t_tourney = sync["t_tourney_start"]
    t_drop0 = sync["t_drop_start"]
    t_drop1 = sync["t_drop_end"]
    t_victory = sync["t_victory"]
    slomos = sync.get("slomo_windows", [])  # list of [v0, vPeak, v1]

    # Precompute musical scales (100% original progressions)
    # Act 1: C major playful bounce (C - G - Am - F)
    act1_chords = [(48, 60, 64, 67), (43, 59, 62, 67), (45, 60, 64, 69), (41, 57, 60, 65)]
    act1_mel = [72, 76, 79, 76, 74, 79, 76, 72, 76, 79, 81, 79, 76, 74, 72, 76]

    # Act 2: Comedic sad A-minor / F / Dm / E7 droop
    act2_chords = [(45, 57, 60, 64), (41, 53, 57, 60), (38, 50, 53, 57), (40, 52, 56, 59)]

    # Act 3-4: Original 142 BPM Esports Synthwave (Dm - Bb - C - Am)
    battle_chords = [(38, 50, 57, 62), (34, 46, 53, 58), (36, 48, 55, 60), (33, 45, 52, 57)]
    battle_arp = [62, 65, 69, 74, 69, 65, 72, 69, 65, 69, 74, 77, 74, 69, 65, 62]

    # Act 5: Triumphant F - G - C - C victory fanfare!
    vic_chords = [(41, 53, 60, 65), (43, 55, 62, 67), (48, 60, 64, 67), (48, 60, 67, 72)]

    two_pi = 2.0 * math.pi
    phase_acc = 0.0

    for i in range(n):
        t = i / SR

        # Exact zero silence drop!
        if t_drop0 - 0.015 <= t <= t_drop1 + 0.010:
            continue

        # Check slow-mo pitch warp factor during Act 4
        slomo_factor = 1.0
        for s0, sp, s1 in slomos:
            if s0 <= t <= s1:
                span = (sp - s0) if t < sp else (s1 - sp)
                u = min(1.0, abs(t - sp) / max(0.05, span))
                f = 0.58 + 0.42 * (u ** 1.4)
                if f < slomo_factor:
                    slomo_factor = f

        l_val = 0.0
        r_val = 0.0

        if t < t_penny:
            # --- ACT 1: Playful Bouncy Arcade Town ---
            bpm = 122.0
            beat = t * bpm / 60.0
            bar = int(beat // 4) % 4
            sub = beat % 1.0
            step = int(beat * 2) % 16
            ch = act1_chords[bar]

            # Marimba-pluck melody
            mf = note_freq(act1_mel[step])
            env_m = math.exp(-((beat * 2) % 1.0) * 6.5)
            mel = (math.sin(two_pi * mf * t) + 0.35 * math.sin(two_pi * mf * 2 * t)) * env_m * 0.24

            # Funky bouncy bass
            bf = note_freq(ch[0])
            env_b = math.exp(-sub * 4.5)
            bass = (math.sin(two_pi * bf * t) + 0.28 * math.sin(two_pi * bf * 2 * t)) * env_b * 0.28

            # Warm pad chord
            pad = sum(math.sin(two_pi * note_freq(m) * t) for m in ch[1:]) * 0.06

            # Light crisp kick/snare pulse
            kick = math.sin(two_pi * (55.0 + 95.0 * math.exp(-sub * 32.0)) * sub) * math.exp(-sub * 18.0) * 0.22 if (int(beat) % 2 == 0) else 0.0
            l_val = bass + pad + kick + mel * 0.85
            r_val = bass + pad + kick + mel * 1.15

        elif t < t_tourney:
            # --- ACT 2: Comedic Sad $0.01 -> Rising Bully Tension ---
            u_bully = max(0.0, min(1.0, (t - t_bully) / 2.0))
            bpm = 88.0 + 24.0 * u_bully
            beat = t * bpm / 60.0
            bar = int(beat // 4) % 4
            sub = beat % 1.0
            ch = act2_chords[bar]

            # Droopy detuned bass + quirky sad pluck
            detune = 1.0 - 0.018 * math.exp(-sub * 3.0) * (1.0 - u_bully)
            bf = note_freq(ch[0]) * detune
            bass = math.sin(two_pi * bf * t) * math.exp(-sub * 3.0) * 0.24
            pluck_f = note_freq(ch[1 + (int(beat) % 3)]) * (1.0 - 0.012 * (1.0 - u_bully))
            pluck = math.sin(two_pi * pluck_f * t) * math.exp(-sub * 5.5) * 0.16
            # Tension pulse rises as Briggs shoves the tournament ticket!
            pulse = math.sin(two_pi * note_freq(45) * t) * math.exp(-((beat * 2) % 1.0) * 9.0) * 0.20 * u_bully
            l_val = bass + pluck * 1.1 + pulse
            r_val = bass + pluck * 0.9 + pulse

        elif t < t_victory:
            # --- ACT 3 & 4: High-Energy Original 142 BPM Esports Synthwave ---
            is_phase2 = t > t_drop1
            bpm = 148.0 if is_phase2 else 138.0
            beat = t * bpm / 60.0
            bar = int(beat // 4) % 4
            sub = beat % 1.0
            sixteenth = (beat * 4) % 1.0
            step = int(beat * 4) % 16
            ch = battle_chords[bar]

            # Driving octave synth bass (pitch warps smoothly on slow-mo!)
            bf = note_freq(ch[0] + (12 if (int(beat * 2) % 2 == 1) else 0)) * slomo_factor
            saw_b = (math.sin(two_pi * bf * t) + 0.45 * math.sin(two_pi * bf * 2 * t) + 0.22 * math.sin(two_pi * bf * 3 * t))
            bass = saw_b * math.exp(-((beat * 2) % 1.0) * 5.0) * (0.28 if is_phase2 else 0.24)

            # Fast neon arpeggio (brighter & wider stereo after NEO MASTER awakening!)
            af = note_freq(battle_arp[step] + (12 if is_phase2 and (step % 4 == 0) else 0)) * slomo_factor
            arp_env = math.exp(-sixteenth * 7.5)
            arp = (math.sin(two_pi * af * t) + 0.42 * math.sin(two_pi * af * 3 * t)) * arp_env * (0.22 if is_phase2 else 0.15)

            # Punchy four-on-the-floor esports kick
            kick = math.sin(two_pi * (48.0 + 110.0 * math.exp(-sub * 36.0)) * sub) * math.exp(-sub * 16.0) * 0.34 * slomo_factor
            # Hi-hat tick on offbeats
            hat_env = math.exp(-((beat + 0.5) % 1.0) * 45.0)
            hat = (((i * 1103515245 + 12345) & 0x7FFF) / 16384.0 - 1.0) * hat_env * 0.08 * slomo_factor

            # Heroic lead synth layer in Phase 2
            lead = 0.0
            if is_phase2:
                lf = note_freq(ch[3] + 12) * slomo_factor
                lead = (math.sin(two_pi * lf * t) + 0.3 * math.sin(two_pi * lf * 2 * t)) * 0.10
                # Extra sub-bass rumble during slow-mo!
                if slomo_factor < 0.95:
                    lead += math.sin(two_pi * 46.0 * t) * (1.0 - slomo_factor) * 0.45

            pan = 0.75 if (step % 2 == 0) else 1.25
            l_val = bass + kick + hat + lead + arp * pan
            r_val = bass + kick + hat + lead + arp * (2.0 - pan)

        else:
            # --- ACT 5: Pure Epic Victory Fanfare ---
            vt = t - t_victory
            bar = min(3, int(vt // 1.4))
            ch = vic_chords[bar]
            env_f = min(1.0, vt / 0.18) * max(0.0, 1.0 - max(0.0, t - (dur - 0.65)) / 0.65)
            brass = 0.0
            for m in ch:
                f = note_freq(m)
                brass += (math.sin(two_pi * f * t) + 0.40 * math.sin(two_pi * f * 2 * t) + 0.18 * math.sin(two_pi * f * 3 * t)) * 0.11
            shimmer = math.sin(two_pi * note_freq(84) * t) * (0.5 + 0.5 * math.sin(two_pi * 6.0 * vt)) * 0.08
            l_val = (brass + shimmer) * env_f
            r_val = (brass + shimmer * 0.85) * env_f

        # Smooth fade out last 0.35s
        if t > dur - 0.35:
            fade = max(0.0, (dur - t) / 0.35)
            l_val *= fade
            r_val *= fade

        buf[i * 2] = max(-32000, min(32000, int(l_val * 24000)))
        buf[i * 2 + 1] = max(-32000, min(32000, int(r_val * 24000)))

    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(buf.tobytes())
    print(f"[OK] Synthesized 100% original zero-copyright BGM ({dur:.2f}s) -> {out_wav}")


if __name__ == "__main__":
    dur = float(sys.argv[1])
    sync = json.load(open(sys.argv[2], encoding="utf-8"))
    out_wav = sys.argv[3]
    synth_bgm(dur, sync, out_wav)
