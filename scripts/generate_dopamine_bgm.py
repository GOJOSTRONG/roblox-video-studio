#!/usr/bin/env python3
"""
144 BPM High-Dopamine Hyper-Phonk / Kawaii Future-Bass BGM Synthesizer (48 kHz Stereo WAV).

Designed specifically for viral high-retention Roblox / Anime Shorts (zero sleepy elevator music!):
  - Act 1 (Hyper-Bounce): Sidechained 808 kick + 1/16th & 1/32nd trap hi-hat ratchets +
    classic viral Phonk Cowbell riff + sparkly Kawaii 16th-note arpeggio
  - Tension Riser: Accelerating 1/8 -> 1/16 -> 1/32 snare build + pitch-climbing hypersaw riser
  - Silence Drop: True digital zero vacuum (0.55s) right before the plot-twist detonation
  - Act 2 Super-Drop: Massive 48Hz sub-impact boom + noise crash into 7-voice detuned Euphoric
    Supersaw festival chords + four-on-the-floor pumping kick + soaring high-octave Kawaii lead
    + optional 3-hit HUSS! bass-chop stutters!
"""

import argparse
import math
import os
import wave
import numpy as np

SR = 48000


def midi_hz(m):
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def add_stereo(buf, sig, start_s, gain=1.0, pan=0.0):
    i0 = int(round(start_s * SR))
    if i0 >= len(buf) or i0 + len(sig) <= 0:
        return
    src0 = max(0, -i0)
    dst0 = max(0, i0)
    n = min(len(sig) - src0, len(buf) - dst0)
    if n <= 0:
        return
    l_g = gain * math.sqrt(0.5 * (1.0 - max(-1.0, min(1.0, pan))))
    r_g = gain * math.sqrt(0.5 * (1.0 + max(-1.0, min(1.0, pan))))
    chunk = sig[src0 : src0 + n]
    if chunk.ndim == 1:
        buf[dst0 : dst0 + n, 0] += chunk * l_g
        buf[dst0 : dst0 + n, 1] += chunk * r_g
    else:
        buf[dst0 : dst0 + n] += chunk * gain


def synth_kick(dur=0.26, punch=1.0):
    t = np.arange(int(SR * dur), dtype=np.float32) / SR
    f = 47.0 + (155.0 * punch) * np.exp(-38.0 * t)
    ph = 2.0 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-9.5 * t)
    click = np.sin(2.0 * np.pi * 1600.0 * t) * np.exp(-160.0 * t) * 0.35
    return np.tanh((body + click) * 1.45).astype(np.float32)


def synth_snare(rng, dur=0.19, bright=1.0):
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    noise = rng.normal(0, 1, n).astype(np.float32)
    # High-pass feel via first-order difference blend
    hp = np.concatenate([[0.0], np.diff(noise)]) * 0.7 + noise * 0.3
    tone = np.sin(2.0 * np.pi * (215.0 * np.exp(-12.0 * t) + 150.0) * t) * np.exp(-26.0 * t)
    clap_env = np.exp(-19.0 * t) * (1.0 + 0.35 * np.exp(-((t - 0.014) / 0.004) ** 2))
    return np.tanh((hp * clap_env * 0.75 * bright + tone * 0.55) * 1.3).astype(np.float32)


def synth_hat(rng, dur=0.055, open_hat=False):
    if open_hat:
        dur = 0.22
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    noise = rng.normal(0, 1, n).astype(np.float32)
    # Crisp metallic high-pass shimmer
    hp = np.concatenate([[0.0, 0.0], np.diff(noise, n=2)]) * 0.55
    env = np.exp((-14.0 if open_hat else -68.0) * t)
    return (hp * env).astype(np.float32)


def synth_cowbell(midi, dur=0.22):
    """Iconic viral Phonk TR-808 tuned cowbell (two detuned square waves + snappy percussive decay)."""
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    f1 = midi_hz(midi)
    f2 = f1 * 1.482  # classic 808 metallic cowbell ratio!
    # Band-limited 3-harmonic square approximation (smooth, never harsh aliasing)
    w1 = np.sin(2 * np.pi * f1 * t) + 0.33 * np.sin(6 * np.pi * f1 * t) + 0.16 * np.sin(10 * np.pi * f1 * t)
    w2 = np.sin(2 * np.pi * f2 * t) + 0.33 * np.sin(6 * np.pi * f2 * t)
    env = np.minimum(1.0, t / 0.0025) * (0.65 * np.exp(-22.0 * t) + 0.35 * np.exp(-7.5 * t))
    return np.tanh((w1 * 0.65 + w2 * 0.42) * env * 1.2).astype(np.float32)


def synth_kawaii_pluck(midi, dur=0.18):
    """Sparkly bright Kawaii/Chiptune pluck synth (audible & joyful on phone speakers!)."""
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    f = midi_hz(midi)
    # Bright bell + triangle + subtle 2nd/3rd octave sparkle
    sig = (
        0.65 * np.sin(2 * np.pi * f * t)
        + 0.38 * np.sin(4 * np.pi * f * t) * np.exp(-10.0 * t)
        + 0.20 * np.sin(6 * np.pi * f * t) * np.exp(-18.0 * t)
        + 0.12 * np.sin(8 * np.pi * f * t) * np.exp(-24.0 * t)
    )
    env = np.minimum(1.0, t / 0.003) * np.exp(-13.5 * t)
    return (sig * env).astype(np.float32)


def synth_808_bass(midi, dur):
    """Warm saturated 808 sub bass with punchy attack."""
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    f = midi_hz(midi)
    ph = 2 * np.pi * f * t
    sig = np.sin(ph) + 0.35 * np.sin(2 * ph) * np.exp(-4.0 * t) + 0.14 * np.sin(3 * ph) * np.exp(-7.0 * t)
    env = np.minimum(1.0, t / 0.008) * np.minimum(1.0, (dur - t) / 0.03) * np.exp(-1.4 * t)
    return np.tanh(sig * 1.65 * env).astype(np.float32)


def synth_supersaw_chord(midis, dur, beat_sec):
    """7-voice detuned wide stereo Euphoric Supersaw chords with pumping sidechain envelope!"""
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    out = np.zeros((n, 2), dtype=np.float32)
    detunes = [-0.011, -0.006, -0.0025, 0.0, 0.0025, 0.006, 0.011]
    pans = [-0.85, -0.55, -0.25, 0.0, 0.25, 0.55, 0.85]
    for m in midis:
        f0 = midi_hz(m)
        for dt, pan in zip(detunes, pans):
            f = f0 * (1.0 + dt)
            # Smooth 5-harmonic band-limited sawtooth
            ph = 2 * np.pi * f * t
            w = (
                np.sin(ph)
                + 0.50 * np.sin(2 * ph)
                + 0.33 * np.sin(3 * ph)
                + 0.22 * np.sin(4 * ph)
                + 0.14 * np.sin(5 * ph)
            ) * (0.042 / len(midis))
            out[:, 0] += w * math.sqrt(0.5 * (1.0 - pan))
            out[:, 1] += w * math.sqrt(0.5 * (1.0 + pan))
    # Pumping sidechain ducking on every quarter-note beat!
    beat_pos = (t % beat_sec) / beat_sec
    sidechain = 0.20 + 0.80 * np.power(np.minimum(1.0, beat_pos / 0.45), 1.4)
    env = np.minimum(1.0, t / 0.015) * np.minimum(1.0, (dur - t) / 0.04) * sidechain
    out *= env[:, None]
    return np.tanh(out * 1.25).astype(np.float32)


def synth_lead_note(midi, dur):
    """Soaring bright Anime-Festival lead synth with gentle vibrato."""
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    f = midi_hz(midi)
    vib = 1.0 + 0.0055 * np.sin(2 * np.pi * 6.2 * t) * np.minimum(1.0, t / 0.12)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    w = 0.65 * np.sin(ph) + 0.36 * np.sin(2 * ph) + 0.22 * np.sin(3 * ph) + 0.12 * np.sin(4 * ph)
    env = np.minimum(1.0, t / 0.01) * np.minimum(1.0, (dur - t) / 0.03) * (0.75 + 0.25 * np.exp(-6 * t))
    return np.tanh(w * env * 1.15).astype(np.float32)


def synth_riser(rng, dur):
    """High-energy pitch-climbing hypersaw + noise sweep leading into silence drop."""
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    u = t / max(0.01, dur)
    f = 220.0 * np.power(9.0, u ** 1.35)
    ph = 2 * np.pi * np.cumsum(f) / SR
    saw = (np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) * (u ** 1.5) * 0.45
    noise = rng.normal(0, 1, n).astype(np.float32)
    hp = np.concatenate([[0.0], np.diff(noise)]) * (u ** 2.2) * 0.38
    return np.tanh((saw + hp) * 1.2).astype(np.float32)


def synth_drop_boom(rng, dur=1.4):
    """Massive Super-Drop impact boom + sparkling cymbal crash!"""
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    f = 42.0 + 130.0 * np.exp(-11.0 * t)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-2.6 * t) * 0.95
    crash = np.concatenate([[0.0], np.diff(rng.normal(0, 1, n).astype(np.float32))]) * np.exp(-3.4 * t) * 0.42
    return np.tanh((sub + crash) * 1.35).astype(np.float32)


def generate_dopamine_bgm(out_path, duration, silence_start, silence_end, huss_start=None, bpm=144.0):
    rng = np.random.default_rng(404)
    n_samples = int(math.ceil(duration * SR))
    buf = np.zeros((n_samples, 2), dtype=np.float32)

    beat = 60.0 / bpm       # 0.4167s @ 144 BPM
    step16 = beat / 4.0     # 0.1042s
    bar = beat * 4.0        # 1.6667s

    # Viral F#m -> D -> A -> E chord progression (4-bar cycle)
    roots = [42, 38, 45, 40]  # F#2, D2, A2, E2
    chords = [
        [66, 69, 73, 76],  # F#m7
        [62, 66, 69, 73],  # Dmaj7
        [64, 69, 73, 76],  # A
        [64, 68, 71, 76],  # E
    ]
    # Catchy viral Phonk Cowbell motif (16 steps per bar, 2 bars repeating)
    cowbell_riff = [
        (0, 78), (2, 78), (3, 81), (6, 83), (8, 81), (10, 78), (12, 76), (14, 78),
        (16, 74), (18, 78), (19, 81), (22, 85), (24, 83), (26, 81), (28, 78), (30, 76),
    ]
    # Soaring euphoric Super-Drop anime lead melody (across 4 bars = 16 beats)
    lead_melody = [
        (0.0, 81, 0.75), (0.75, 85, 0.75), (1.5, 88, 1.0), (2.5, 85, 0.5), (3.0, 83, 1.0),
        (4.0, 81, 0.75), (4.75, 83, 0.75), (5.5, 85, 1.0), (6.5, 81, 0.5), (7.0, 78, 1.0),
        (8.0, 81, 0.75), (8.75, 85, 0.75), (9.5, 88, 0.75), (10.25, 90, 0.75), (11.0, 88, 1.0),
        (12.0, 87, 0.75), (12.75, 85, 0.75), (13.5, 83, 1.0), (14.5, 85, 0.5), (15.0, 88, 1.0),
    ]

    kick_act1 = synth_kick(0.24, 1.0)
    kick_drop = synth_kick(0.28, 1.25)
    snare_main = synth_snare(rng, 0.18, 1.0)
    hat_c = synth_hat(rng, 0.048, False)
    hat_o = synth_hat(rng, 0.20, True)

    riser_start = max(0.0, silence_start - 5.2)

    # --- SECTION 1: ACT 1 HYPER-PHONK / KAWAII BOUNCE (0.0 -> silence_start) ---
    t_bar = 0.0
    bar_idx = 0
    while t_bar < silence_start:
        ci = bar_idx % 4
        # Punchy trap/phonk kick pattern
        for kb in (0.0, 1.5, 2.5, 3.25 if bar_idx % 2 == 1 else 2.5):
            kt = t_bar + kb * beat
            if kt < silence_start - 0.15:
                add_stereo(buf, kick_act1, kt, gain=0.68)
        # Crispy claps on 2 and 4
        for sb in (1.0, 3.0):
            st = t_bar + sb * beat
            if st < riser_start:
                add_stereo(buf, snare_main, st, gain=0.46)
        # 1/16th trap hi-hats + viral 1/32nd triplet stutters on beat 4!
        for s in range(16):
            ht = t_bar + s * step16
            if ht >= silence_start - 0.08:
                break
            vel = 0.22 if s % 2 == 0 else 0.13
            if s in (6, 14):
                add_stereo(buf, hat_o, ht, gain=0.18, pan=0.25)
            elif s in (12, 13) and bar_idx % 2 == 1:
                # 1/32nd rapid ratchet roll!
                add_stereo(buf, hat_c, ht, gain=0.20, pan=-0.2)
                add_stereo(buf, hat_c, ht + step16 * 0.5, gain=0.18, pan=0.2)
            else:
                add_stereo(buf, hat_c, ht, gain=vel, pan=(-0.15 if s % 2 else 0.15))

        # 808 Sub Bass
        add_stereo(buf, synth_808_bass(roots[ci] - 12, bar * 0.92), t_bar, gain=0.48)

        # Sparkly Kawaii 16th-note arpeggio
        ch_notes = chords[ci]
        for s in range(16):
            at = t_bar + s * step16
            if at >= silence_start - 0.05:
                break
            note_m = ch_notes[(s + bar_idx) % len(ch_notes)] + (12 if s % 4 == 3 else 0)
            add_stereo(buf, synth_kawaii_pluck(note_m, 0.16), at, gain=0.18, pan=math.sin(s * 0.8) * 0.45)

        # Viral Phonk Cowbell Hook every 2 bars!
        if bar_idx % 2 == 0:
            for stp, midi in cowbell_riff:
                ct = t_bar + stp * step16
                if ct < riser_start:
                    add_stereo(buf, synth_cowbell(midi, 0.21), ct, gain=0.24, pan=-0.12)

        t_bar += bar
        bar_idx += 1

    # --- SECTION 2: TENSION RISER (accelerating snare roll 1/8 -> 1/16 -> 1/32 + hypersaw sweep!) ---
    r_dur = silence_start - riser_start
    if r_dur > 0.5:
        add_stereo(buf, synth_riser(rng, r_dur), riser_start, gain=0.52)
        rt = riser_start
        while rt < silence_start - 0.05:
            prog = (rt - riser_start) / r_dur
            sub_div = beat * (0.5 if prog < 0.45 else 0.25 if prog < 0.78 else 0.125)
            add_stereo(buf, synth_snare(rng, 0.12, 1.25), rt, gain=0.20 + 0.42 * prog)
            rt += sub_div

    # --- SECTION 3: DOPAMINE SUPER-DROP (silence_end -> duration)! ---
    drop_t = silence_end
    add_stereo(buf, synth_drop_boom(rng, 1.5), drop_t, gain=0.92)

    t_bar = drop_t
    bar_idx = 0
    while t_bar < duration:
        ci = bar_idx % 4
        # Massive 7-voice Euphoric Supersaw Festival Chords!
        add_stereo(buf, synth_supersaw_chord(chords[ci], min(bar, duration - t_bar), beat), t_bar, gain=0.68)
        # Four-on-the-floor pounding festival kick + extra syncopated kick!
        for kb in (0.0, 1.0, 2.0, 3.0, 3.5):
            add_stereo(buf, kick_drop, t_bar + kb * beat, gain=0.78 if kb < 3.4 else 0.52)
        # Big snappy claps on 2 & 4
        for sb in (1.0, 3.0):
            add_stereo(buf, snare_main, t_bar + sb * beat, gain=0.58)
        # Rapid bright festival hi-hats
        for s in range(16):
            ht = t_bar + s * step16
            add_stereo(buf, hat_o if s % 4 == 2 else hat_c, ht, gain=0.22 if s % 2 == 0 else 0.14, pan=(0.25 if s % 2 else -0.25))
        # Driving pumping 808 sub bass
        for hb in (0.0, 2.0):
            add_stereo(buf, synth_808_bass(roots[ci] - 12, beat * 1.9), t_bar + hb * beat, gain=0.56)
        # Double-time sparkly Kawaii octave arps
        ch_notes = chords[ci]
        for s in range(16):
            nm = ch_notes[s % len(ch_notes)] + (12 if s % 2 == 1 else 0)
            add_stereo(buf, synth_kawaii_pluck(nm, 0.14), t_bar + s * step16, gain=0.21, pan=math.cos(s * 0.9) * 0.55)
        # Soaring Anime Festival Lead Melody (4-bar cycle)
        if bar_idx % 4 == 0:
            for mb, midi, mlen in lead_melody:
                nt_t = t_bar + mb * beat
                if nt_t < duration - 0.1:
                    add_stereo(buf, synth_lead_note(midi, mlen * beat * 0.94), nt_t, gain=0.28, pan=0.06)
        # Cowbell hype accents on drop bars 2 & 4
        if bar_idx % 2 == 1:
            for stp, midi in cowbell_riff[:8]:
                add_stereo(buf, synth_cowbell(midi, 0.19), t_bar + stp * step16, gain=0.22, pan=-0.18)

        t_bar += bar
        bar_idx += 1

    # Optional 3-Hit HUSS! Bass-Chop Stutters!
    if huss_start is not None:
        for k in range(3):
            ht = huss_start + k * 0.34
            add_stereo(buf, kick_drop, ht, gain=0.85)
            add_stereo(buf, synth_cowbell(85 + k * 2, 0.22), ht, gain=0.38)

    # Enforce HARD DIGITAL ZERO across the exact silence drop window!
    d0 = max(0, int(round(silence_start * SR)))
    d1 = min(n_samples, int(round(silence_end * SR)))
    buf[d0:d1] = 0.0

    # Gentle tail safety fade (last 0.15s) & punchy limiter
    fade = min(n_samples, int(0.15 * SR))
    buf[-fade:] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)[:, None]
    buf = np.tanh(buf * 1.15) * 0.88

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    with wave.open(out_path, "wb") as wf:
        wf.setparams((2, 2, SR, n_samples, "NONE", "NONE"))
        wf.writeframes(np.clip(buf * 32767.0, -32767, 32767).astype("<i2").tobytes())

    rms_act1 = float(np.sqrt(np.mean(buf[:d0] ** 2))) if d0 > 0 else 0.0
    rms_drop = float(np.sqrt(np.mean(buf[d0:d1] ** 2))) if d1 > d0 else 0.0
    rms_act2 = float(np.sqrt(np.mean(buf[d1:] ** 2))) if d1 < n_samples else 0.0
    peak = float(np.max(np.abs(buf)))
    print(f"[DOPAMINE BGM] Saved {out_path} ({duration:.2f}s @ {bpm:.0f} BPM | Act1 RMS={rms_act1:.3f}, Silence RMS={rms_drop:.6f}, SuperDrop RMS={rms_act2:.3f}, Peak={peak:.3f})")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--duration", type=float, required=True)
    ap.add_argument("--silence-start", type=float, required=True)
    ap.add_argument("--silence-end", type=float, required=True)
    ap.add_argument("--huss-start", type=float, default=None)
    ap.add_argument("--bpm", type=float, default=144.0)
    args = ap.parse_args()
    generate_dopamine_bgm(args.out, args.duration, args.silence_start, args.silence_end, args.huss_start, args.bpm)


if __name__ == "__main__":
    main()
