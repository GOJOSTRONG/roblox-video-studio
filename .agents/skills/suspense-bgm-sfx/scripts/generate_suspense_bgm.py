#!/data/data/com.termux/files/usr/bin/env python3
"""
Deterministic Procedural Suspense BGM & Plot-Twist SFX Synthesizer.
Generates a 48kHz stereo 16-bit WAV soundtrack tailored to a plot-twist arc:
  Act 1 (Cozy/Playful Roblox-Sim Pluck Bed)
  -> Tension Riser
  -> Decoy Climax Golden Swell
  -> Unease Pitch Drop
  -> Mandatory Hard Silence Drop (0.0 amplitude)
  -> Deep Multi-Harmonic Horror Boom + Dark Suspense Drone + Sundown Clock Ticks
  -> Clue-Callback Shutter/Glitch Snaps

Zero external dependencies (uses only Python stdlib: math, struct, wave, json, argparse).
"""

import argparse
import json
import math
import struct
import wave


def seeded_noise(idx: int) -> float:
    """Deterministic white noise in [-1.0, 1.0] without global random state."""
    x = (idx * 1103515245 + 12345) & 0x7FFFFFFF
    x = ((x >> 16) ^ x) * 0x45D9F3B & 0x7FFFFFFF
    return (x / 1073741823.5) - 1.0


def soft_clip(x: float, ceiling: float = 0.88) -> float:
    """Smooth tanh soft limiter keeping true peak safely below -1 dBTP."""
    return ceiling * math.tanh(x / ceiling)


def generate_track(cfg: dict, out_path: str) -> dict:
    sr = int(cfg.get("sample_rate", 48000))
    duration = float(cfg.get("duration", 65.8))
    master_gain = float(cfg.get("master_gain", 0.72))

    riser_start = float(cfg.get("riser_start", 26.6))
    decoy_hit = float(cfg.get("decoy_hit", 34.0))
    unease_start = float(cfg.get("unease_start", 41.2))
    silence_start = float(cfg.get("silence_start", 46.03))
    silence_end = float(cfg.get("silence_end", 46.63))
    boom_time = float(cfg.get("boom_time", 46.68))
    kitten_snap = float(cfg.get("kitten_snap", 54.9))
    callbacks = [float(t) for t in cfg.get("callbacks", [61.2, 61.65, 62.1])]

    total_samples = int(round(duration * sr))
    tau = 2.0 * math.pi

    # Cozy progression (C major -> G major -> Am -> F major, Roblox farm-sim warmth)
    # Frequencies in Hz: [bass, root, third, fifth, melody_hi]
    cozy_chords = [
        (130.81, 261.63, 329.63, 392.00, 523.25),  # C
        (196.00, 293.66, 392.00, 493.88, 587.33),  # G
        (110.00, 220.00, 261.63, 329.63, 440.00),  # Am
        (174.61, 261.63, 349.23, 440.00, 523.25),  # F
    ]
    arp_pattern = [1, 2, 3, 4, 3, 2, 1, 3]
    beat_dur = 0.50  # 120 BPM

    buf = bytearray(total_samples * 4)  # stereo 16-bit PCM

    peak_abs = 0.0
    act1_sq = 0.0
    act1_n = 0
    sil_sq = 0.0
    sil_n = 0
    twist_sq = 0.0
    twist_n = 0

    # Precompute loop-safe phase helpers
    for i in range(total_samples):
        t = i / sr

        # Strict hard silence window right before true twist
        if silence_start <= t < silence_end:
            sil_n += 1
            struct.pack_into("<hh", buf, i * 4, 0, 0)
            continue

        left = 0.0
        right = 0.0

        # ==============================================================
        # ACT 1 & 2 (0.0 -> silence_start): Cozy Farm -> Tension -> Decoy Win -> Unease
        # ==============================================================
        if t < silence_start:
            # Smooth fade out of cozy music as unease takes over
            cozy_env = 1.0
            if t < 0.15:
                cozy_env = t / 0.15
            elif t > unease_start:
                cozy_env = max(0.0, 1.0 - (t - unease_start) / 1.8)
            elif t > riser_start:
                # Duck cozy bed slightly while riser takes focus
                cozy_env = max(0.35, 1.0 - 0.65 * (t - riser_start) / max(0.1, decoy_hit - riser_start))

            if cozy_env > 0.001:
                step = int(t / (beat_dur * 0.5))  # eighth notes
                chord_idx = (step // 8) % len(cozy_chords)
                chord = cozy_chords[chord_idx]
                sub_t = t - step * (beat_dur * 0.5)

                # Warm marimba/kalimba pluck arpeggio (phone-speaker audible!)
                note_freq = chord[arp_pattern[step % 8]]
                pluck_env = math.exp(-sub_t * 10.5)
                pluck = (
                    0.55 * math.sin(tau * note_freq * t)
                    + 0.25 * math.sin(tau * note_freq * 2.0 * t) * math.exp(-sub_t * 18.0)
                    + 0.10 * math.sin(tau * note_freq * 3.0 * t) * math.exp(-sub_t * 25.0)
                ) * pluck_env

                # Warm bass pulse on quarter beats
                q_t = t % beat_dur
                bass_env = math.exp(-q_t * 4.5)
                bass = (
                    0.70 * math.sin(tau * chord[0] * t)
                    + 0.30 * math.sin(tau * chord[0] * 2.0 * t)
                ) * bass_env

                # Gentle warm pad chord
                pad = (
                    math.sin(tau * chord[1] * t)
                    + 0.8 * math.sin(tau * chord[2] * t)
                    + 0.7 * math.sin(tau * chord[3] * t)
                ) * 0.045

                pan = 0.18 if (step % 2 == 0) else -0.18
                sig_l = (pluck * (0.20 * (1.0 - pan)) + bass * 0.16 + pad) * cozy_env
                sig_r = (pluck * (0.20 * (1.0 + pan)) + bass * 0.16 + pad) * cozy_env
                left += sig_l
                right += sig_r

            # Tension Riser (riser_start -> decoy_hit)
            if riser_start <= t < decoy_hit + 0.15:
                prog = min(1.0, max(0.0, (t - riser_start) / max(0.1, decoy_hit - riser_start)))
                # Rising gacha synth sweep + rapid heartbeat pulse
                sweep_f = 180.0 + 720.0 * (prog ** 2.2)
                sweep_env = (prog ** 1.4) * 0.22
                sweep = (
                    0.65 * math.sin(tau * sweep_f * t)
                    + 0.35 * math.sin(tau * sweep_f * 1.5 * t)
                ) * sweep_env

                # Accelerating snare/tick pulse
                tick_rate = 2.0 + 10.0 * (prog ** 1.7)
                tick_phase = (t - riser_start) * tick_rate
                tick_frac = tick_phase - math.floor(tick_phase)
                tick_env = math.exp(-tick_frac * 28.0) * (0.08 + 0.22 * prog)
                tick = (
                    0.6 * math.sin(tau * 1400.0 * t) + 0.4 * seeded_noise(i)
                ) * tick_env

                left += sweep + tick * 0.9
                right += sweep + tick * 1.1

            # Decoy Climax Golden Explosion (decoy_hit -> unease_start)
            if decoy_hit <= t < silence_start:
                dt = t - decoy_hit
                if dt < 6.5:
                    # Triumphant golden major-9th shimmer chord + punchy drop
                    hit_boom = (
                        math.sin(tau * (95.0 * math.exp(-dt * 2.5) + 48.0) * dt) * 0.45
                        + math.sin(tau * 180.0 * dt) * 0.20 * math.exp(-dt * 9.0)
                    ) * math.exp(-dt * 2.2)
                    shimmer_env = min(1.0, dt / 0.08) * math.exp(-dt * 0.55)
                    # Golden Cmaj9 shimmer
                    shimmer = (
                        math.sin(tau * 523.25 * t)
                        + 0.85 * math.sin(tau * 659.25 * t)
                        + 0.80 * math.sin(tau * 783.99 * t)
                        + 0.70 * math.sin(tau * 987.77 * t)
                        + 0.65 * math.sin(tau * 1174.66 * t)
                    ) * 0.065 * shimmer_env
                    left += hit_boom + shimmer * 1.05
                    right += hit_boom + shimmer * 0.95

            # Unease / Dread Transition (unease_start -> silence_start)
            if t >= unease_start:
                udt = t - unease_start
                u_prog = min(1.0, udt / max(0.1, silence_start - unease_start))
                # High thin cinematic ear-ringing + descending ominous pitch
                ring_f = 2480.0 - 120.0 * u_prog
                ring = math.sin(tau * ring_f * t) * 0.045 * math.sin(math.pi * min(1.0, u_prog))
                drop_f = 135.0 - 55.0 * u_prog
                drop_pad = (
                    0.7 * math.sin(tau * drop_f * t)
                    + 0.4 * math.sin(tau * (drop_f * 1.414) * t)
                ) * 0.14 * u_prog
                # Hard fade to zero in the last 20ms before silence_start to avoid clicks
                edge = min(1.0, (silence_start - t) / 0.02)
                left += (ring + drop_pad) * edge
                right += (ring + drop_pad) * edge

        # ==============================================================
        # ACT 3 (silence_end -> duration): HORROR BOOM + SUSPENSE DRONE + CLOCK + CALLBACKS
        # ==============================================================
        else:
            tdt = t - silence_end
            fade_in = min(1.0, tdt / 0.015)
            # Crisp 30ms end fade to avoid loop click
            fade_out = min(1.0, (duration - t) / 0.03)
            env_io = fade_in * fade_out

            # 1. Deep Layered Plot-Twist Horror Boom at boom_time
            if t >= boom_time:
                bdt = t - boom_time
                if bdt < 4.0:
                    # Pitch-dropping sub + upper harmonics for phone speaker punch
                    bf = 42.0 + 78.0 * math.exp(-bdt * 4.5)
                    b_sub = math.sin(tau * bf * bdt) * math.exp(-bdt * 1.35) * 0.58
                    b_mid = math.sin(tau * (bf * 2.02) * bdt) * math.exp(-bdt * 2.2) * 0.30
                    b_grit = math.sin(tau * (bf * 3.98) * bdt) * math.exp(-bdt * 6.0) * 0.16
                    b_crack = seeded_noise(i) * math.exp(-bdt * 32.0) * 0.35
                    boom = b_sub + b_mid + b_grit + b_crack
                    left += boom
                    right += boom

            # 2. Dark Detuned Suspense Drone + Eerie Bowed Tritone Violin
            drone_env = min(1.0, tdt / 0.65)
            lfo = 0.72 + 0.28 * math.sin(tau * 0.28 * tdt)
            # Dark D-minor / Tritone (D1=36.7, D2=73.4, Ab2=103.8, D3=146.8, Eb3=155.6)
            d_low = (
                0.50 * math.sin(tau * 55.0 * t)
                + 0.42 * math.sin(tau * 55.6 * t)   # beating detune
                + 0.35 * math.sin(tau * 110.0 * t)
                + 0.28 * math.sin(tau * 155.56 * t)  # tritone tension!
            ) * 0.15 * drone_env * lfo

            # Eerie high horror string harmonic (swells harder after kitten_snap!)
            hi_boost = 1.0 + (0.85 if t >= kitten_snap else 0.0)
            hi_vib = 1.0 + 0.004 * math.sin(tau * 5.2 * t)
            d_hi_l = (
                0.55 * math.sin(tau * 622.25 * hi_vib * t)
                + 0.45 * math.sin(tau * 659.25 * t)  # minor-second rub!
            ) * 0.048 * drone_env * hi_boost
            d_hi_r = (
                0.55 * math.sin(tau * 623.80 * hi_vib * t)
                + 0.45 * math.sin(tau * 657.80 * t)
            ) * 0.048 * drone_env * hi_boost

            left += (d_low + d_hi_l) * env_io
            right += (d_low + d_hi_r) * env_io

            # 3. Sundown Danger Clock Tick (1 Hz alternating tick-tock)
            if t >= boom_time + 0.4:
                c_pos = t - (boom_time + 0.4)
                c_idx = int(c_pos)
                c_frac = c_pos - c_idx
                if c_frac < 0.06:
                    c_freq = 2150.0 if (c_idx % 2 == 0) else 1780.0
                    c_env = math.exp(-c_frac * 95.0) * 0.18
                    tick_sig = (0.75 * math.sin(tau * c_freq * c_frac) + 0.25 * seeded_noise(i)) * c_env
                    left += tick_sig * (1.1 if c_idx % 2 == 0 else 0.85)
                    right += tick_sig * (0.85 if c_idx % 2 == 0 else 1.1)

            # 4. Kitten Purr-Stop Horror Sting at kitten_snap
            if t >= kitten_snap:
                kdt = t - kitten_snap
                if kdt < 1.6:
                    # Sharp metallic scrape / violin screech accent
                    k_env = min(1.0, kdt / 0.03) * math.exp(-kdt * 2.4)
                    k_sig = (
                        0.55 * math.sin(tau * (880.0 + 140.0 * kdt) * t)
                        + 0.45 * math.sin(tau * (932.33 + 120.0 * kdt) * t)
                    ) * 0.14 * k_env
                    left += k_sig
                    right += k_sig * 0.9

            # 5. Clue-Callback Camera Shutter / Glitch Snaps
            for idx_cb, cb_t in enumerate(callbacks):
                if cb_t <= t < cb_t + 0.14:
                    cb_dt = t - cb_t
                    cb_env = math.exp(-cb_dt * 42.0)
                    cb_tone = math.sin(tau * (260.0 + idx_cb * 90.0) * cb_dt) * 0.35
                    cb_noise = seeded_noise(i + idx_cb * 997) * math.exp(-cb_dt * 70.0) * 0.55
                    snap = (cb_tone + cb_noise) * cb_env * 0.65
                    left += snap
                    right += snap

        # Apply master gain + soft peak limiter (safe <= -1.1 dBTP)
        out_l = soft_clip(left * master_gain, 0.88)
        out_r = soft_clip(right * master_gain, 0.88)

        a_max = max(abs(out_l), abs(out_r))
        if a_max > peak_abs:
            peak_abs = a_max

        mono = 0.5 * (out_l + out_r)
        if t < silence_start:
            act1_sq += mono * mono
            act1_n += 1
        elif t >= silence_end:
            twist_sq += mono * mono
            twist_n += 1

        struct.pack_into(
            "<hh",
            buf,
            i * 4,
            int(max(-32767, min(32767, round(out_l * 32767)))),
            int(max(-32767, min(32767, round(out_r * 32767)))),
        )

    with wave.open(out_path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(buf)

    def rms_db(sq: float, n: int) -> float:
        if n <= 0 or sq <= 0.0:
            return -120.0
        return round(20.0 * math.log10(math.sqrt(sq / n)), 2)

    return {
        "out": out_path,
        "duration_s": round(total_samples / sr, 3),
        "sample_rate": sr,
        "channels": 2,
        "peak_linear": round(peak_abs, 4),
        "peak_dbfs": round(20.0 * math.log10(max(1e-9, peak_abs)), 2),
        "act1_rms_db": rms_db(act1_sq, act1_n),
        "silence_samples": sil_n,
        "silence_rms_db": rms_db(sil_sq, sil_n),
        "twist_rms_db": rms_db(twist_sq, twist_n),
    }


def main():
    p = argparse.ArgumentParser(description="Generate procedural plot-twist suspense BGM WAV")
    p.add_argument("--out", required=True, help="Output WAV path")
    p.add_argument("--config", help="Optional JSON cue config file")
    p.add_argument("--duration", type=float, default=65.8)
    p.add_argument("--master-gain", type=float, default=0.72)
    p.add_argument("--riser-start", type=float, default=26.6)
    p.add_argument("--decoy-hit", type=float, default=34.0)
    p.add_argument("--unease-start", type=float, default=41.2)
    p.add_argument("--silence-start", type=float, default=46.03)
    p.add_argument("--silence-end", type=float, default=46.63)
    p.add_argument("--boom-time", type=float, default=46.68)
    p.add_argument("--kitten-snap", type=float, default=54.9)
    p.add_argument("--callbacks", default="61.2,61.65,62.1", help="Comma-separated callback hit times")
    args = p.parse_args()

    cfg = {
        "duration": args.duration,
        "master_gain": args.master_gain,
        "riser_start": args.riser_start,
        "decoy_hit": args.decoy_hit,
        "unease_start": args.unease_start,
        "silence_start": args.silence_start,
        "silence_end": args.silence_end,
        "boom_time": args.boom_time,
        "kitten_snap": args.kitten_snap,
        "callbacks": [float(x.strip()) for x in args.callbacks.split(",") if x.strip()],
    }
    if args.config:
        with open(args.config, "r", encoding="utf-8") as f:
            cfg.update(json.load(f))

    stats = generate_track(cfg, args.out)
    print(json.dumps(stats, indent=2))


if __name__ == "__main__":
    main()
