#!/usr/bin/env python3
"""
Fast Deterministic Felt-Piano + Warm Cello + Rain Ambience WAV Synthesizer.
100% pure Python stdlib (zero numpy required) — runs in ~5-8s even on mobile ARM CPUs!
Synthesized at 12 kHz (clean warm frequency range for felt piano/cello/rain) and resampled to 48 kHz in FFmpeg.
"""
import argparse
import array
import math
import os
import random
import wave

SR = 12000  # Warm felt piano & cello fundamentals/harmonics live well below 6 kHz; ~4x faster on ARM/CI!
LUT_N = 2048
LUT_MASK = LUT_N - 1
SIN_LUT = [math.sin(2.0 * math.pi * i / LUT_N) for i in range(LUT_N)]


def midi_to_hz(m):
    return 440.0 * (2.0 ** ((m - 69) / 12.0))


def add_felt_piano_note(buf_l, buf_r, start_s, dur_s, midi_note, amp=0.15, pan=0.0):
    n_total = len(buf_l)
    i0 = max(0, int(start_s * SR))
    n_len = int(dur_s * SR)
    i1 = min(n_total, i0 + n_len)
    if i1 <= i0:
        return

    f1 = midi_to_hz(midi_note)
    step1 = f1 * LUT_N / SR
    step2 = step1 * 2.0012

    gl = amp * math.cos((pan + 1.0) * math.pi * 0.25)
    gr = amp * math.sin((pan + 1.0) * math.pi * 0.25)

    atk_n = max(1, int(0.022 * SR))
    rel_n = max(1, int(0.32 * SR))
    rel_start = max(atk_n, n_len - rel_n)
    # Multiplicative per-sample decay (zero math.exp inside the inner loop!)
    decay_mul = math.exp(-1.7 / (max(0.8, dur_s) * SR))
    h2_mul = math.exp(-3.8 / (max(0.8, dur_s) * SR))

    p1 = p2 = 0.0
    env = 1.0
    h2 = 0.28
    lut = SIN_LUT
    mask = LUT_MASK
    inv_atk = 1.0 / atk_n
    inv_rel = 1.0 / max(1, n_len - rel_start)

    for idx in range(i0, i1):
        k = idx - i0
        if k < atk_n:
            g = k * inv_atk
        else:
            env *= decay_mul
            g = env
        if k > rel_start:
            g *= (n_len - k) * inv_rel
        h2 *= h2_mul
        val = (lut[int(p1) & mask] + lut[int(p2) & mask] * h2) * g
        buf_l[idx] += val * gl
        buf_r[idx] += val * gr
        p1 += step1
        p2 += step2


def add_cello_pad(buf_l, buf_r, start_s, dur_s, midi_note, amp=0.088, pan=-0.10):
    n_total = len(buf_l)
    i0 = max(0, int(start_s * SR))
    n_len = int(dur_s * SR)
    i1 = min(n_total, i0 + n_len)
    if i1 <= i0:
        return

    f1 = midi_to_hz(midi_note)
    s1 = f1 * LUT_N / SR
    s2 = s1 * 2.0
    sv = 4.4 * LUT_N / SR

    gl = amp * math.cos((pan + 1.0) * math.pi * 0.25)
    gr = amp * math.sin((pan + 1.0) * math.pi * 0.25)

    atk = max(1, int(min(1.0, dur_s * 0.35) * SR))
    rel = max(1, int(min(1.1, dur_s * 0.35) * SR))
    rel_start = max(atk, n_len - rel)
    inv_atk = 1.0 / atk
    inv_rel = 1.0 / rel

    p1 = p2 = pv = 0.0
    lut = SIN_LUT
    mask = LUT_MASK

    for idx in range(i0, i1):
        k = idx - i0
        if k < atk:
            u = k * inv_atk
            env = u * u * (3.0 - 2.0 * u)
        elif k > rel_start:
            u = max(0.0, (n_len - k) * inv_rel)
            env = u * u * (3.0 - 2.0 * u)
        else:
            env = 1.0
        vib = 1.0 + 0.004 * lut[int(pv) & mask]
        val = (lut[int(p1) & mask] * 0.80 + lut[int(p2) & mask] * 0.20) * env
        buf_l[idx] += val * gl
        buf_r[idx] += val * gr
        p1 += s1 * vib
        p2 += s2 * vib
        pv += sv


def add_rain_bed(buf_l, buf_r, duration, fb_start, fb_end, drop_start, drop_end):
    n_total = len(buf_l)
    # Pre-generate 2.0s seamless filtered rain loop (24,000 samples) and tile with envelope!
    loop_n = SR * 2
    rng = random.Random(14062026)
    rl = array.array("f", [0.0]) * loop_n
    rr = array.array("f", [0.0]) * loop_n
    lp_l = lp_r = lp2_l = lp2_r = 0.0
    for i in range(loop_n):
        nl = rng.uniform(-1.0, 1.0)
        nr = rng.uniform(-1.0, 1.0)
        lp_l = lp_l * 0.80 + nl * 0.20
        lp2_l = lp2_l * 0.58 + lp_l * 0.42
        lp_r = lp_r * 0.80 + nr * 0.20
        lp2_r = lp2_r * 0.58 + lp_r * 0.42
        rl[i] = lp2_l * 0.072
        rr[i] = lp2_r * 0.072

    inv_sr = 1.0 / SR
    for i in range(n_total):
        t = i * inv_sr
        if drop_start - 0.04 <= t <= drop_end + 0.02:
            continue
        if fb_start <= t <= fb_end:
            g = 0.14
        elif fb_start - 0.7 <= t < fb_start:
            u = (t - (fb_start - 0.7)) / 0.7
            g = 1.0 - 0.86 * u
        elif fb_end < t <= fb_end + 0.7:
            u = (t - fb_end) / 0.7
            g = 0.14 + 0.86 * u
        else:
            g = 1.0
        if drop_start - 0.25 <= t < drop_start - 0.04:
            g *= max(0.0, (drop_start - 0.04 - t) / 0.21)
        j = i % loop_n
        buf_l[i] += rl[j] * g
        buf_r[i] += rr[j] * g


def add_bus_hiss(buf_l, buf_r, start_s, dur_s=0.65, amp=0.075):
    n_total = len(buf_l)
    i0 = max(0, int(start_s * SR))
    n_len = int(dur_s * SR)
    i1 = min(n_total, i0 + n_len)
    rng = random.Random(int(start_s * 1000) + 7)
    lp = 0.0
    for idx in range(i0, i1):
        u = (idx - i0) / max(1, n_len)
        env = math.sin(math.pi * u) * (1.0 - 0.35 * u)
        lp = lp * 0.68 + rng.uniform(-1.0, 1.0) * 0.32
        v = lp * env * amp
        buf_l[idx] += v * 0.9
        buf_r[idx] += v * 1.1


def synthesize_score(out_wav, duration, fb_start, fb_end, pause1_start, drop_start, drop_end, bus_arrive, pause3_start):
    n_samples = int(round(duration * SR))
    buf_l = array.array("f", [0.0]) * n_samples
    buf_r = array.array("f", [0.0]) * n_samples

    add_rain_bed(buf_l, buf_r, duration, fb_start, fb_end, drop_start, drop_end)

    chords = [
        (50, [62, 65, 69, 72, 69, 65]),  # Dm9
        (46, [58, 62, 65, 69, 65, 62]),  # Bbmaj7
        (41, [57, 60, 65, 67, 65, 60]),  # Fadd9
        (45, [57, 62, 64, 67, 64, 61]),  # Asus4 -> A7
    ]

    bar_len = 4.2
    t_cur = 0.12
    bar_idx = 0
    while t_cur < duration - 2.6:
        if t_cur >= drop_start - 0.55 and t_cur < drop_end:
            t_cur = drop_end + 0.06
            continue
        bass, arp = chords[bar_idx % len(chords)]
        in_fb = fb_start <= t_cur <= fb_end
        in_reveal = t_cur >= drop_end
        base_amp = 0.15 if in_reveal else (0.13 if in_fb else 0.11)
        max_end = drop_start - 0.04 if t_cur < drop_start else duration - 0.15

        bdur = min(bar_len * 0.96, max(0.35, max_end - t_cur))
        if bdur > 0.3:
            add_felt_piano_note(buf_l, buf_r, t_cur, bdur, bass, amp=base_amp * 0.95, pan=-0.22)
            if in_fb or in_reveal:
                add_cello_pad(buf_l, buf_r, t_cur + 0.1, bdur * 0.98, bass, amp=0.075 if in_reveal else 0.056, pan=-0.15)
                if in_reveal:
                    add_cello_pad(buf_l, buf_r, t_cur + 0.25, bdur * 0.92, bass + 12, amp=0.05, pan=0.18)

        step = bar_len / len(arp)
        for j, note in enumerate(arp):
            nt = t_cur + j * step
            if nt >= max_end - 0.15:
                break
            ndur = min(2.3, max(0.25, max_end - nt))
            pan = -0.18 + 0.36 * (j / max(1, len(arp) - 1))
            add_felt_piano_note(buf_l, buf_r, nt, ndur, note, amp=base_amp * (0.95 if j in (0, 3) else 0.72), pan=pan)

        t_cur += bar_len
        bar_idx += 1

    # Pause 1 tender doorway chord
    if pause1_start > 0:
        add_felt_piano_note(buf_l, buf_r, pause1_start - 0.04, 1.9, 57, amp=0.12, pan=-0.1)
        add_felt_piano_note(buf_l, buf_r, pause1_start + 0.04, 1.8, 69, amp=0.13, pan=0.15)
        add_felt_piano_note(buf_l, buf_r, pause1_start + 0.12, 1.7, 74, amp=0.11, pan=0.22)

    # Route 14 bus air-brake & door hiss cues
    if bus_arrive > 0:
        add_bus_hiss(buf_l, buf_r, bus_arrive + 0.4, 0.70, 0.08)
        add_bus_hiss(buf_l, buf_r, max(bus_arrive + 2.5, drop_start - 1.4), 0.55, 0.07)

    # Deep cello + piano strike right after Pause 2 silence drop
    if drop_end > 0 and drop_end < duration - 2.0:
        add_felt_piano_note(buf_l, buf_r, drop_end + 0.05, 4.0, 50, amp=0.18, pan=-0.12)
        add_felt_piano_note(buf_l, buf_r, drop_end + 0.12, 3.6, 65, amp=0.15, pan=0.14)
        add_cello_pad(buf_l, buf_r, drop_end + 0.08, 4.4, 38, amp=0.098, pan=0.0)

    # Pause 3 peaceful resolving cadence
    if pause3_start > 0 and pause3_start < duration:
        rem = max(1.0, duration - pause3_start)
        add_felt_piano_note(buf_l, buf_r, pause3_start + 0.05, rem, 50, amp=0.14, pan=-0.18)
        add_felt_piano_note(buf_l, buf_r, pause3_start + 0.22, rem - 0.15, 57, amp=0.12, pan=-0.05)
        add_felt_piano_note(buf_l, buf_r, pause3_start + 0.40, rem - 0.30, 64, amp=0.12, pan=0.10)
        add_felt_piano_note(buf_l, buf_r, pause3_start + 0.58, rem - 0.45, 69, amp=0.13, pan=0.22)
        add_cello_pad(buf_l, buf_r, pause3_start + 0.10, rem - 0.1, 50, amp=0.075, pan=0.0)

    # Hard digital zero across Pause 2
    d0 = max(0, int((drop_start - 0.02) * SR))
    d1 = min(n_samples, int((drop_end + 0.01) * SR))
    for i in range(d0, d1):
        buf_l[i] = 0.0
        buf_r[i] = 0.0

    fi = min(n_samples, int(0.4 * SR))
    fo = min(n_samples, int(0.8 * SR))
    pcm = array.array("h", [0]) * (n_samples * 2)
    for i in range(n_samples):
        g = 1.0
        if i < fi:
            g = i / max(1, fi)
        elif i > n_samples - fo:
            g = (n_samples - i) / max(1, fo)
        vl = math.tanh(buf_l[i] * 1.18) * g
        vr = math.tanh(buf_r[i] * 1.18) * g
        pcm[2 * i] = int(max(-32767, min(32767, vl * 32000.0)))
        pcm[2 * i + 1] = int(max(-32767, min(32767, vr * 32000.0)))

    os.makedirs(os.path.dirname(os.path.abspath(out_wav)), exist_ok=True)
    with wave.open(out_wav, "wb") as wf:
        wf.setparams((2, 2, SR, n_samples, "NONE", "NONE"))
        wf.writeframes(pcm.tobytes())
    print(f"[BGM] Synthesized felt-piano + cello + rain score -> {out_wav} ({duration:.2f}s @ {SR}Hz)")


def main():
    ap = argparse.ArgumentParser(description="Synthesize sad felt-piano + cello + rain BGM WAV")
    ap.add_argument("--out", required=True)
    ap.add_argument("--duration", type=float, required=True)
    ap.add_argument("--fb-start", type=float, default=14.0)
    ap.add_argument("--fb-end", type=float, default=45.0)
    ap.add_argument("--pause1", type=float, default=38.0)
    ap.add_argument("--silence-start", type=float, required=True)
    ap.add_argument("--silence-end", type=float, required=True)
    ap.add_argument("--bus-arrive", type=float, default=46.0)
    ap.add_argument("--pause3", type=float, default=68.0)
    args = ap.parse_args()
    synthesize_score(
        args.out, args.duration, args.fb_start, args.fb_end,
        args.pause1, args.silence_start, args.silence_end,
        args.bus_arrive, args.pause3,
    )


if __name__ == "__main__":
    main()
