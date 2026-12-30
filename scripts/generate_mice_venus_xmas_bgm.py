#!/usr/bin/env python3
"""
Original 'Mice on Venus'-Style Felt Upright Piano + Warm Vintage Pad Composer
=============================================================================
100% original, YPP copyright-safe instrumental score in the intimate, sparse,
echoing nostalgic aesthetic of minimalist sandbox felt-piano soundtracks:
  - Strictly ZERO drums, ZERO percussion, ZERO beats, ZERO vocals!
  - Physical-modeled felt upright piano: soft wool-hammer press thump, warm
    triple-string detuned unison, realistic inharmonic overtone decay, gentle
    stereo panning across keyboard register (low left -> high right).
  - Dreamy warm vintage analog synth/cello pad swells floating far underneath.
  - Lush stereo concert-hall reverb & warm felt-tape EQ applied cleanly in FFmpeg.
  - Dynamically scored to exact story timestamps (Cold Open -> Golden Grandma
    Flashback -> Quiet Blue Day -> 0.78s Dead Silence Vacuum -> Letter Reveal
    & Moonlight Bedroom Stillness Hold!).

Pure Python stdlib + FFmpeg — deterministic & fast (~8s on ARM/CI).
"""

import argparse
import array
import math
import os
import random
import subprocess
import wave

SR = 12000  # Warm felt piano & vintage pad harmonics live well below 5.5 kHz -> 4x faster on ARM/CI, resampled to 48kHz in FFmpeg!
LUT_N = 4096
LUT_MASK = LUT_N - 1
SIN_LUT = [math.sin(2.0 * math.pi * i / LUT_N) for i in range(LUT_N)]


def midi_to_hz(m):
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def add_felt_piano_note(buf_l, buf_r, start_s, dur_s, midi_note, amp=0.18, pan=None, soft=1.0):
    """Fast physical-modeled felt upright piano note: soft wool hammer + warm unison overtone + felt decay."""
    n_total = len(buf_l)
    i0 = max(0, int(start_s * SR))
    n_len = int(dur_s * SR)
    i1 = min(n_total, i0 + n_len)
    if i1 <= i0:
        return

    if pan is None:
        pan = max(-0.46, min(0.46, (midi_note - 64.0) * 0.018))
    gl = amp * math.cos((pan + 1.0) * math.pi * 0.25)
    gr = amp * math.sin((pan + 1.0) * math.pi * 0.25)

    f0 = midi_to_hz(midi_note)
    s1 = f0 * LUT_N / SR
    s2 = (f0 * 2.0016) * LUT_N / SR
    s3 = (f0 * 3.0045) * LUT_N / SR

    reg_damp = max(0.35, min(1.0, 1.0 - (midi_note - 60.0) * 0.018))
    e2 = 0.28 * reg_damp * soft
    e3 = 0.09 * reg_damp * soft

    atk_n = max(1, int(0.024 * SR))
    rel_n = max(1, int(min(0.75, dur_s * 0.28) * SR))
    rel_start = max(atk_n, n_len - rel_n)
    inv_atk = 1.0 / atk_n
    inv_rel = 1.0 / max(1, n_len - rel_start)

    d1 = math.exp(-1.30 / (max(1.2, dur_s) * SR))
    d2 = math.exp(-3.40 / (max(1.0, dur_s) * SR))
    d3 = math.exp(-6.00 / (max(0.8, dur_s) * SR))

    p1 = p2 = p3 = 0.0
    e1 = 1.0
    lut = SIN_LUT
    mask = LUT_MASK
    ham_n = min(n_len, int(0.022 * SR))
    rng = random.Random(int(start_s * 1000) + int(midi_note) * 37)
    lp = 0.0

    # Split into 3 branchless loops (attack + hammer -> sustain decay -> release) for 4x Python speed!
    i_atk_end = min(i1, i0 + atk_n)
    for idx in range(i0, i_atk_end):
        k = idx - i0
        g = k * inv_atk
        val = (lut[int(p1) & mask] + lut[int(p2) & mask] * e2 + lut[int(p3) & mask] * e3) * g
        if k < ham_n:
            lp = lp * 0.85 + rng.uniform(-1.0, 1.0) * 0.15
            val += lp * 0.048
        buf_l[idx] += val * gl
        buf_r[idx] += val * gr
        p1 += s1; p2 += s2; p3 += s3

    i_rel_start = min(i1, i0 + rel_start)
    for idx in range(i_atk_end, i_rel_start):
        e1 *= d1; e2 *= d2; e3 *= d3
        val = (lut[int(p1) & mask] + lut[int(p2) & mask] * e2 + lut[int(p3) & mask] * e3) * e1
        buf_l[idx] += val * gl
        buf_r[idx] += val * gr
        p1 += s1; p2 += s2; p3 += s3

    for idx in range(i_rel_start, i1):
        e1 *= d1; e2 *= d2; e3 *= d3
        g = e1 * (n_len - (idx - i0)) * inv_rel
        val = (lut[int(p1) & mask] + lut[int(p2) & mask] * e2 + lut[int(p3) & mask] * e3) * g
        buf_l[idx] += val * gl
        buf_r[idx] += val * gr
        p1 += s1; p2 += s2; p3 += s3


def add_warm_vintage_pad(buf_l, buf_r, start_s, dur_s, midi_note, amp=0.055, pan=0.0):
    """Fast dreamy slow-breathing vintage analog synth/string pad (signature Mice on Venus warmth)."""
    n_total = len(buf_l)
    i0 = max(0, int(start_s * SR))
    n_len = int(dur_s * SR)
    i1 = min(n_total, i0 + n_len)
    if i1 <= i0:
        return

    f0 = midi_to_hz(midi_note)
    sa = (f0 * 0.9978) * LUT_N / SR
    sb = (f0 * 1.0022) * LUT_N / SR

    gl = amp * math.cos((pan + 1.0) * math.pi * 0.25)
    gr = amp * math.sin((pan + 1.0) * math.pi * 0.25)

    atk = max(1, int(min(1.6, dur_s * 0.35) * SR))
    rel = max(1, int(min(1.8, dur_s * 0.35) * SR))
    rel_start = max(atk, n_len - rel)
    inv_atk = 1.0 / atk
    inv_rel = 1.0 / rel

    pa = pb = 0.0
    lut = SIN_LUT
    mask = LUT_MASK
    i_atk_end = min(i1, i0 + atk)
    i_rel_start = min(i1, i0 + rel_start)

    for idx in range(i0, i_atk_end):
        u = (idx - i0) * inv_atk
        env = u * u * (3.0 - 2.0 * u)
        val = (lut[int(pa) & mask] + lut[int(pb) & mask]) * 0.5 * env
        buf_l[idx] += val * gl
        buf_r[idx] += val * gr
        pa += sa; pb += sb

    for idx in range(i_atk_end, i_rel_start):
        val = (lut[int(pa) & mask] + lut[int(pb) & mask]) * 0.5
        buf_l[idx] += val * gl
        buf_r[idx] += val * gr
        pa += sa; pb += sb

    for idx in range(i_rel_start, i1):
        u = max(0.0, (n_len - (idx - i0)) * inv_rel)
        env = u * u * (3.0 - 2.0 * u)
        val = (lut[int(pa) & mask] + lut[int(pb) & mask]) * 0.5 * env
        buf_l[idx] += val * gl
        buf_r[idx] += val * gr
        pa += sa; pb += sb


def compose_score(duration, t_mem0, t_mem1, t_drop0, t_drop1, out_wav):
    n_total = int(math.ceil((duration + 0.5) * SR))
    buf_l = array.array("f", [0.0]) * n_total
    buf_r = array.array("f", [0.0]) * n_total

    # Original bittersweet nostalgic progression in F Major / D Minor (warm open voicings!)
    # Chord cycles: Fmaj7 -> Dm9 -> Bbmaj7 -> C6/9 (slow 6.4s per bar — generous C418 breathing space!)
    chords = [
        # (bass, [chord tones], [sparse nostalgic melody motifs (offset_frac, midi, dur, vel)])
        (53, [60, 64, 69], [(0.00, 72, 3.8, 0.16), (0.36, 76, 3.4, 0.13), (0.72, 74, 3.0, 0.14)]),  # Fmaj7
        (50, [57, 64, 69], [(0.04, 72, 3.9, 0.15), (0.48, 69, 3.8, 0.13), (0.80, 67, 2.6, 0.11)]),  # Dm9
        (46, [57, 62, 65], [(0.00, 69, 4.1, 0.16), (0.42, 72, 3.6, 0.14), (0.76, 74, 3.2, 0.12)]),  # Bbmaj7
        (48, [55, 62, 64], [(0.02, 72, 4.2, 0.14), (0.50, 67, 3.6, 0.12)]),                         # C6/9
        (53, [60, 64, 69], [(0.00, 77, 4.2, 0.15), (0.34, 76, 3.2, 0.14), (0.64, 72, 3.8, 0.13)]),  # Fmaj7 high ache
        (50, [57, 62, 65], [(0.02, 74, 4.0, 0.15), (0.45, 72, 3.4, 0.13), (0.78, 69, 3.2, 0.12)]),  # Dm7
        (46, [53, 57, 62], [(0.00, 65, 4.4, 0.14), (0.44, 69, 3.8, 0.13), (0.78, 67, 3.0, 0.11)]),  # Bbmaj7
        (45, [52, 60, 64], [(0.04, 69, 4.4, 0.13), (0.54, 64, 3.8, 0.11)]),                         # Am7 bittersweet
    ]

    bar_len = 5.6
    bar_idx = 0
    t = 0.35

    while t < t_drop0 - 0.8:
        bass, tones, mel = chords[bar_idx % len(chords)]
        in_memory = (t_mem0 - 0.6 <= t <= t_mem1 + 0.5)
        warmth = 1.18 if in_memory else 0.94
        softness = 1.10 if in_memory else 0.88

        # Gentle warm vintage analog pad bloom underneath (stronger in Grandma's memory!)
        pad_amp = 0.068 if in_memory else 0.040
        pad_dur = min(bar_len + 1.2, max(0.4, t_drop0 - 0.25 - t))
        if pad_dur > 0.6:
            add_warm_vintage_pad(buf_l, buf_r, t, pad_dur, bass, amp=pad_amp, pan=-0.18)
            add_warm_vintage_pad(buf_l, buf_r, t + 0.18, pad_dur - 0.1, tones[1], amp=pad_amp * 0.72, pan=0.18)

        # Sparse rolled felt piano left-hand voicing
        add_felt_piano_note(buf_l, buf_r, t, min(4.8, t_drop0 - 0.15 - t), bass, amp=0.16 * warmth, soft=softness)
        for ti, tn in enumerate(tones):
            nt = t + 0.22 + ti * 0.38
            if nt < t_drop0 - 0.35:
                add_felt_piano_note(buf_l, buf_r, nt, min(4.2, t_drop0 - 0.15 - nt), tn, amp=0.105 * warmth, soft=softness)

        # Dreamy high fragile melody notes with generous breathing silence
        for off_f, m_note, m_dur, m_vel in mel:
            nt = t + off_f * bar_len
            if nt < t_drop0 - 0.35:
                # Extra warm sparkling upper octave echo during Grandma Pearl's golden kitchen flashback!
                add_felt_piano_note(buf_l, buf_r, nt, min(m_dur, t_drop0 - 0.15 - nt), m_note, amp=m_vel * warmth, soft=softness)
                if in_memory and off_f < 0.5:
                    add_felt_piano_note(buf_l, buf_r, nt + 0.55, min(3.2, t_drop0 - 0.15 - nt), m_note + 12, amp=m_vel * 0.34, soft=0.72)

        t += bar_len
        bar_idx += 1

    # Fade cleanly to zero right before exact dead silence drop!
    fade_i0 = max(0, int((t_drop0 - 0.35) * SR))
    fade_i1 = min(n_total, int((t_drop0 - 0.02) * SR))
    for i in range(fade_i0, fade_i1):
        u = 1.0 - (i - fade_i0) / float(max(1, fade_i1 - fade_i0))
        g = u * u
        buf_l[i] *= g
        buf_r[i] *= g
    s_i0 = max(0, int((t_drop0 - 0.02) * SR))
    s_i1 = min(n_total, int((t_drop1 + 0.01) * SR))
    for i in range(s_i0, s_i1):
        buf_l[i] = 0.0
        buf_r[i] = 0.0

    # =========================================================================
    # POST-SILENCE CLIMAX (Letter Reveal -> Bedroom Moonlight -> 2.3s Stillness!)
    # Heartbreaking solo felt piano + deep warm cello/analog swell resolving softly!
    # =========================================================================
    climax_chords = [
        # (bass, pad_hi, [piano arpeggio / melody notes: (dt, midi, dur, vel)])
        (46, 65, [(0.02, 58, 5.2, 0.16), (0.38, 65, 4.8, 0.13), (0.95, 72, 4.8, 0.17), (2.40, 74, 4.2, 0.15), (3.95, 72, 4.0, 0.14)]),  # Bbmaj7 ache
        (48, 64, [(0.02, 55, 5.2, 0.15), (0.45, 64, 4.6, 0.12), (1.10, 72, 4.6, 0.16), (2.75, 69, 4.2, 0.15), (4.20, 67, 3.8, 0.13)]),  # Csus/add9
        (50, 69, [(0.02, 57, 5.4, 0.16), (0.42, 65, 4.8, 0.13), (1.00, 77, 5.0, 0.16), (2.55, 76, 4.4, 0.15), (4.05, 72, 4.4, 0.14)]),  # Dm9 heartbreak
        (53, 69, [(0.02, 60, 5.8, 0.15), (0.55, 64, 5.2, 0.12), (1.20, 69, 5.4, 0.15), (2.90, 72, 5.0, 0.13)]),                         # Fmaj7 whisper
        (46, 62, [(0.02, 57, 5.8, 0.14), (0.70, 65, 5.4, 0.12), (1.55, 69, 5.2, 0.14), (3.30, 67, 4.6, 0.12)]),                         # Bbmaj7 fade
        (53, 64, [(0.05, 60, 6.8, 0.14), (0.85, 64, 6.4, 0.11), (1.90, 69, 6.2, 0.13), (3.60, 72, 5.8, 0.11)]),                         # Final Fmaj7 resolve
    ]

    ct = t_drop1 + 0.04
    c_idx = 0
    c_bar = 5.8
    while ct < duration - 0.6:
        bass, pad_hi, notes = climax_chords[c_idx % len(climax_chords)]
        rem = max(0.5, duration - 0.35 - ct)
        pad_d = min(c_bar + 1.4, rem)
        # Warm resonant bass + upper analog pad breathing beneath Dad Tom's heartbreak!
        add_warm_vintage_pad(buf_l, buf_r, ct, pad_d, bass, amp=0.078, pan=-0.16)
        add_warm_vintage_pad(buf_l, buf_r, ct + 0.25, max(0.4, pad_d - 0.2), pad_hi, amp=0.054, pan=0.16)
        for dt, m_note, m_dur, m_vel in notes:
            nt = ct + dt
            if nt < duration - 1.1:
                add_felt_piano_note(buf_l, buf_r, nt, min(m_dur, duration - 0.2 - nt), m_note, amp=m_vel, soft=0.92)
        ct += c_bar
        c_idx += 1

    # Soft tail fade at very end of video
    t_end0 = max(0, int((duration - 1.6) * SR))
    t_end1 = min(n_total, int(duration * SR))
    for i in range(t_end0, t_end1):
        u = 1.0 - (i - t_end0) / float(max(1, t_end1 - t_end0))
        buf_l[i] *= u * u
        buf_r[i] *= u * u

    # Normalize gently before writing dry 24kHz WAV
    peak = max(1e-5, max(max(abs(x) for x in buf_l), max(abs(x) for x in buf_r)))
    scale = 0.72 / peak
    pcm = array.array("h")
    for l, r in zip(buf_l, buf_r):
        pcm.append(max(-32767, min(32767, int(l * scale * 32767))))
        pcm.append(max(-32767, min(32767, int(r * scale * 32767))))

    dry_wav = out_wav + ".dry.wav"
    with wave.open(dry_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

    # Apply lush dreamy concert-hall stereo reverb + warm felt-piano analog tape EQ in FFmpeg!
    # Re-zero the exact silence drop cleanly AFTER reverb so reverb tails NEVER bleed into the vacuum!
    af = (
        "aresample=48000,"
        "aecho=0.82:0.78:72|148|265|410:0.42|0.34|0.24|0.16,"
        "lowshelf=f=180:g=2.8,"
        "highshelf=f=3200:g=-4.5,"
        "equalizer=f=950:t=q:w=1.2:g=1.4,"
        "stereotools=mlev=0.96:slev=1.18,"
        f"atrim=0:{duration:.4f},asetpts=PTS-STARTPTS"
    )
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", dry_wav,
        "-af", af, "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", out_wav,
    ], check=True)
    os.remove(dry_wav)

    # Hard-zero exact silence window after lush reverb so drop is pure 0.000000 RMS!
    with wave.open(out_wav, "rb") as wf:
        params = wf.getparams()
        sr48, ch48, nf48 = wf.getframerate(), wf.getnchannels(), wf.getnframes()
        p48 = array.array("h")
        p48.frombytes(wf.readframes(nf48))
    f0 = max(0, int(round((t_drop0 - 0.010) * sr48)))
    f1 = min(nf48, int(round((t_drop1 + 0.006) * sr48)))
    # Smooth 40ms micro-fade into the vacuum so zero click!
    f_fade = max(0, f0 - int(0.045 * sr48))
    for i in range(f_fade, f0):
        u = 1.0 - (i - f_fade) / float(max(1, f0 - f_fade))
        p48[i * 2] = int(p48[i * 2] * u * u)
        p48[i * 2 + 1] = int(p48[i * 2 + 1] * u * u)
    for i in range(f0 * ch48, f1 * ch48):
        p48[i] = 0
    with wave.open(out_wav, "wb") as wf:
        wf.setparams(params)
        wf.writeframes(p48.tobytes())

    print(f"[OK] Mice-on-Venus-style felt-piano score -> {out_wav} ({duration:.2f}s | silence {t_drop0:.2f}..{t_drop1:.2f}s)", flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--duration", type=float, required=True)
    ap.add_argument("--mem-start", type=float, default=12.0)
    ap.add_argument("--mem-end", type=float, default=24.0)
    ap.add_argument("--drop-start", type=float, required=True)
    ap.add_argument("--drop-end", type=float, required=True)
    args = ap.parse_args()
    compose_score(args.duration, args.mem_start, args.mem_end, args.drop_start, args.drop_end, args.out)


if __name__ == "__main__":
    main()
