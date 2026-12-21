#!/usr/bin/env python3
"""
CAT KING — Pure-Python Stdlib 3-Minute Cinematic Orchestral BGM & Event-Synced SFX Synthesizer
===============================================================================================
Synthesizes at 12,000 Hz (4x faster on CPU, upsampled cleanly to 48 kHz stereo by FFmpeg),
zero numpy required!

Musical & SFX Arc:
  - Act 1 (Hallway & Briggs): Regal D-minor strings + thunder crack + Flame-Tiger roar + scanner glitch
  - Act 2 (Belltower Storm):  Gentle rain noise + tender piano/cello + shell-crack + kitten purr
  - Act 3 (Colosseum Trial):  War-drums + tension riser -> HARD SILENCE DROP #1 -> Golden Eye chime + 40 Hz sub-bass bow boom!
  - Act 4 (Tom & Portal):     Urgent strings -> Commander armor clang + cyan vortex tear + Subscribe click
  - Act 5 (CAT KING Finale):  Climbing riser -> HARD SILENCE DROP #2 -> Titanic D-major royal choir drop + flames + final warm purr!
"""

import argparse
import array
import math
import os
import random
import wave

SR = 12000


def clamp(v, lo, hi):
    return lo if v < lo else (hi if v > hi else v)


def env_ad(t, a, d):
    if t < 0.0:
        return 0.0
    if t < a:
        return t / max(1e-4, a)
    return math.exp(-(t - a) / max(1e-4, d))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--duration", type=float, required=True)
    ap.add_argument("--tiger-egg-t", type=float, default=12.0)
    ap.add_argument("--scanner-t", type=float, default=26.0)
    ap.add_argument("--rain-start", type=float, default=44.0)
    ap.add_argument("--hatch-t", type=float, default=56.0)
    ap.add_argument("--arena-start", type=float, default=68.0)
    ap.add_argument("--drop1-s", type=float, default=88.0)
    ap.add_argument("--drop1-e", type=float, default=88.8)
    ap.add_argument("--evelyn-t", type=float, default=108.0)
    ap.add_argument("--tom-t", type=float, default=118.0)
    ap.add_argument("--portal-t", type=float, default=128.0)
    ap.add_argument("--sub-click-t", type=float, default=121.0)
    ap.add_argument("--drop2-s", type=float, default=156.0)
    ap.add_argument("--drop2-e", type=float, default=156.8)
    args = ap.parse_args()

    n_frames = int(round(args.duration * SR))
    buf_l = [0.0] * n_frames
    buf_r = [0.0] * n_frames

    rng = random.Random(4207)

    # Chord progression frequencies (Hz)
    # D minor regal (D3, F3, A3) -> Bb (Bb2, D3, F3) -> C (C3, E3, G3) -> A (A2, C#3, E3)
    prog_minor = [
        (146.83, 174.61, 220.00, 73.42),
        (116.54, 146.83, 174.61, 58.27),
        (130.81, 164.81, 196.00, 65.41),
        (110.00, 138.59, 164.81, 55.00),
    ]
    # Heroic Royal D Major Finale (D3, F#3, A3, D4) -> G -> A -> D
    prog_king = [
        (146.83, 185.00, 220.00, 73.42),
        (196.00, 246.94, 293.66, 98.00),
        (220.00, 277.18, 329.63, 110.00),
        (146.83, 185.00, 220.00, 73.42),
    ]

    # Pre-filter gentle noise state for rain/fire/portal textures
    lp1 = 0.0
    lp2 = 0.0

    for i in range(n_frames):
        t = i / SR

        # Hard silence masks around BOTH twist drops!
        if (args.drop1_s - 0.02 <= t <= args.drop1_e + 0.01) or (args.drop2_s - 0.02 <= t <= args.drop2_e + 0.01):
            continue

        # White & low-passed pink-ish noise
        wn = rng.uniform(-1.0, 1.0)
        lp1 = lp1 * 0.86 + wn * 0.14
        lp2 = lp2 * 0.96 + lp1 * 0.04

        # Fade-in/out envelope
        master_env = min(1.0, t / 0.8) * min(1.0, max(0.0, (args.duration - t) / 1.4))

        # Determine active musical act
        sl = 0.0
        sr_v = 0.0

        if t < args.rain_start:
            # ACT 1: Crownfall Academy Regal Suspense (D-minor warm strings + subtle pulse)
            ch = prog_minor[int(t / 4.2) % 4]
            pulse = 0.72 + 0.28 * math.sin(t * math.pi * 1.4)
            pad = (
                0.28 * math.sin(math.tau * ch[0] * t)
                + 0.22 * math.sin(math.tau * ch[1] * t + 0.4)
                + 0.18 * math.sin(math.tau * ch[2] * t + 0.9)
                + 0.30 * math.sin(math.tau * ch[3] * t)
            ) * 0.24 * pulse
            sl += pad * 0.96
            sr_v += pad * 1.04

        elif t < args.arena_start:
            # ACT 2: Midnight Belltower Storm (Gentle Rain + Tender Solo Piano & Cello!)
            ch = prog_minor[int(t / 4.8) % 4]
            rain = (lp1 * 0.65 + wn * 0.12) * 0.14
            cello = (math.sin(math.tau * ch[3] * t) + 0.35 * math.sin(math.tau * ch[3] * 2.0 * t)) * 0.14
            # Soft melancholic piano arpeggio every 1.2s
            bt = t % 1.2
            note_f = ch[int(t / 1.2) % 3] * 2.0
            piano = math.sin(math.tau * note_f * t) * math.exp(-bt * 3.8) * 0.14
            sl += rain * 1.05 + cello + piano * 0.92
            sr_v += rain * 0.95 + cello + piano * 1.08

        elif t < args.drop1_s:
            # ACT 3A: Grand Colosseum War-Drums & Tension Riser!
            ch = prog_minor[int(t / 3.2) % 4]
            bt = t % 0.62
            drum = math.sin(math.tau * (66.0 - 28.0 * min(1.0, bt * 5.0)) * bt) * math.exp(-bt * 11.0) * 0.34
            riser_p = clamp((t - (args.drop1_s - 6.0)) / 6.0, 0.0, 1.0)
            riser = math.sin(math.tau * (220.0 + riser_p * 340.0) * t) * (0.04 + 0.14 * riser_p)
            strings = (math.sin(math.tau * ch[0] * t) + 0.7 * math.sin(math.tau * ch[2] * t) + 0.8 * math.sin(math.tau * ch[3] * t)) * 0.14
            sl += drum + strings + riser
            sr_v += drum + strings + riser

        elif t < args.drop2_s:
            # ACT 3B & 4: Post-Twist #1 Awe -> Evelyn Fury -> Commander Tom Heroic Cyan Portal -> Riser #2!
            ch = prog_minor[int(t / 3.4) % 4]
            hero_boost = 1.25 if t >= args.tom_t else 1.0
            strings = (
                0.32 * math.sin(math.tau * ch[0] * t)
                + 0.25 * math.sin(math.tau * ch[1] * t)
                + 0.28 * math.sin(math.tau * ch[2] * t)
                + 0.35 * math.sin(math.tau * ch[3] * t)
            ) * 0.24 * hero_boost
            # Urgent rhythmic ostinato pulse
            bt = t % 0.45
            ost = math.sin(math.tau * ch[0] * 2.0 * t) * math.exp(-bt * 9.0) * 0.12
            # Portal shimmering choir drone during cyan portal!
            p_shimmer = 0.0
            if args.portal_t <= t <= args.drop2_s:
                p_shimmer = (math.sin(math.tau * 587.33 * t) + 0.5 * math.sin(math.tau * 880.0 * t)) * 0.075
            # Final climbing riser 5.5s before Twist #3 drop!
            r2 = clamp((t - (args.drop2_s - 5.5)) / 5.5, 0.0, 1.0)
            riser2 = math.sin(math.tau * (240.0 + r2 * 440.0) * t) * (0.18 * r2)
            sl += strings + ost + p_shimmer * 1.1 + riser2
            sr_v += strings + ost + p_shimmer * 0.9 + riser2

        else:
            # ACT 5: CAT KING TRIUMPHANT ROYAL FINALE (D Major Full Choir + Golden Harmonics + Soft Resolve!)
            dt_k = t - args.drop2_e
            ch = prog_king[int(dt_k / 3.6) % 4]
            choir = (
                0.34 * math.sin(math.tau * ch[0] * t)
                + 0.30 * math.sin(math.tau * ch[1] * t)
                + 0.28 * math.sin(math.tau * ch[2] * t)
                + 0.38 * math.sin(math.tau * ch[3] * t)
                + 0.18 * math.sin(math.tau * ch[2] * 2.0 * t)
            ) * 0.34
            # Golden shimmering bells
            bt = dt_k % 1.4
            bell = (math.sin(math.tau * 1174.66 * t) + 0.4 * math.sin(math.tau * 1760.0 * t)) * math.exp(-bt * 4.2) * 0.09
            # Subtle triumphant crimson-gold flame crackle bed
            fire = lp2 * 0.16 * max(0.0, 1.0 - dt_k / 18.0)
            sl += choir * 0.96 + bell * 1.1 + fire
            sr_v += choir * 1.04 + bell * 0.9 + fire

        # =====================================================================
        # EVENT-SYNCED CINEMATIC SFX OVERLAYS
        # =====================================================================

        # 1. Briggs's Flame-Tiger Thunder Crack & Low Roar
        dt = t - args.tiger_egg_t
        if 0.0 <= dt <= 1.8:
            roar = (math.sin(math.tau * (92.0 - 22.0 * dt) * dt) + 0.5 * lp2) * env_ad(dt, 0.03, 0.48) * 0.55
            sl += roar; sr_v += roar

        # 2. Scanner Glitch Ping (9999+ -> ERR -> cold flat 0.0 buzzer!)
        dt = t - args.scanner_t
        if 0.0 <= dt <= 0.95:
            if dt < 0.32:
                gl = math.sin(math.tau * (1480.0 + 420.0 * math.sin(dt * 80.0)) * dt) * 0.22
            else:
                gl = math.sin(math.tau * 165.0 * dt) * env_ad(dt - 0.32, 0.01, 0.25) * 0.28
            sl += gl; sr_v += gl

        # 3. Rooftop Egg Shell Crack + Soft Kitten Purr!
        dt = t - args.hatch_t
        if 0.0 <= dt <= 2.4:
            crack = wn * env_ad(dt, 0.004, 0.045) * 0.42
            purr = math.sin(math.tau * 56.0 * dt) * (0.5 + 0.5 * math.sin(math.tau * 26.0 * dt)) * env_ad(dt - 0.35, 0.20, 0.85) * 0.22
            sl += crack + purr; sr_v += crack + purr

        # 4. TWIST #1 DETONATION: Golden Eye Shimmer + Soft Purr -> Titanic 40 Hz Sub-Bass Bow Boom!
        dt = t - args.drop1_e
        if 0.0 <= dt <= 2.6:
            chime = (math.sin(math.tau * 1318.5 * dt) + 0.6 * math.sin(math.tau * 1760.0 * dt)) * env_ad(dt, 0.01, 0.55) * 0.30
            boom = math.sin(math.tau * (58.0 - 20.0 * min(1.0, dt * 1.2)) * dt) * env_ad(dt - 0.14, 0.02, 0.80) * 0.72
            sl += chime + boom; sr_v += chime + boom

        # 5. Evelyn Ruby Aura Burst
        dt = t - args.evelyn_t
        if 0.0 <= dt <= 1.6:
            whoosh = (lp1 * 0.85 + math.sin(math.tau * 78.0 * dt) * 0.4) * env_ad(dt, 0.06, 0.45) * 0.45
            sl += whoosh; sr_v += whoosh

        # 6. Commander Tom Gold Pauldron Reveal Clang + Cyan Portal Tear!
        dt = t - args.tom_t
        if 0.0 <= dt <= 1.2:
            clang = (math.sin(math.tau * 620.0 * dt) + 0.5 * math.sin(math.tau * 980.0 * dt)) * env_ad(dt, 0.006, 0.32) * 0.30
            sl += clang; sr_v += clang
        dt = t - args.portal_t
        if 0.0 <= dt <= 2.4:
            vortex = (math.sin(math.tau * (110.0 + 180.0 * math.exp(-dt * 1.4)) * dt) + lp1 * 0.7) * env_ad(dt, 0.12, 0.75) * 0.42
            sl += vortex * 1.1; sr_v += vortex * 0.9

        # 7. Subtle Crisp Subscribe Bell Click!
        dt = t - args.sub_click_t
        if 0.0 <= dt <= 0.45:
            ding = (math.sin(math.tau * 1046.5 * dt) + 0.45 * math.sin(math.tau * 1568.0 * dt)) * env_ad(dt, 0.005, 0.14) * 0.26
            sl += ding; sr_v += ding

        # 8. TWIST #3 CAT KING AWAKENING: Titanic Sub-Bass Impact + Royal Crown Chime Cascade!
        dt = t - args.drop2_e
        if 0.0 <= dt <= 3.2:
            boom2 = math.sin(math.tau * (62.0 - 24.0 * min(1.0, dt * 1.0)) * dt) * env_ad(dt, 0.015, 0.95) * 0.78
            shatter = wn * env_ad(dt, 0.008, 0.14) * 0.36
            crown_ch = (math.sin(math.tau * 1174.66 * dt) + 0.5 * math.sin(math.tau * 1760.0 * dt) + 0.4 * math.sin(math.tau * 2349.3 * dt)) * env_ad(dt - 0.12, 0.02, 0.75) * 0.28
            sl += boom2 + shatter + crown_ch
            sr_v += boom2 + shatter + crown_ch

        # 9. Final Warm Kitten Purr in Last 1.6s Hold!
        dt = t - (args.duration - 1.55)
        if 0.0 <= dt <= 1.35:
            purr_end = math.sin(math.tau * 54.0 * dt) * (0.5 + 0.5 * math.sin(math.tau * 24.0 * dt)) * env_ad(dt, 0.18, 0.55) * 0.24
            sl += purr_end; sr_v += purr_end

        buf_l[i] = clamp(sl * master_env, -0.96, 0.96)
        buf_r[i] = clamp(sr_v * master_env, -0.96, 0.96)

    pcm = array.array("h")
    for l_v, r_v in zip(buf_l, buf_r):
        pcm.append(int(l_v * 32767.0))
        pcm.append(int(r_v * 32767.0))

    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with wave.open(args.out, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f"[BGM] Synthesized 3-min Cat King orchestral score & SFX -> {args.out} ({args.duration:.2f}s @ {SR}Hz)")


if __name__ == "__main__":
    main()
