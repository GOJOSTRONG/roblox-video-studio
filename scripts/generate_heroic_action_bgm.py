#!/usr/bin/env python3
"""
Fast Deterministic Heroic Anime-Action BGM + Sword/Needle Combat SFX Synthesizer.
100% pure Python stdlib (zero numpy) — runs in ~4-6s on Termux & GitHub Actions!

3-Part Musical Arc:
  - Act 1 (Betrayal): Dark royal strings + heavy taiko thuds
  - Act 2 (Bamboo Training): Pentatonic dojo flute + crisp rhythmic taiko + boulder crack
  - Silence Drop (0.50s): HARD DIGITAL ZERO VACUUM right before the castle gates open
  - Act 3 (Untouchable Comeback): 136 BPM heroic supersaw/strings + driving taiko + dodge whooshes,
    needle weak-spot ting, armor shatter boom, and triumphant crown-catch chord!
"""
import argparse
import array
import math
import os
import random
import wave

SR = 12000
LUT_N = 2048
LUT_MASK = LUT_N - 1
SIN_LUT = [math.sin(2.0 * math.pi * i / LUT_N) for i in range(LUT_N)]


def midi_to_hz(m):
    return 440.0 * (2.0 ** ((m - 69) / 12.0))


def add_taiko(buf_l, buf_r, start_s, f_hi=150.0, f_lo=48.0, dur_s=0.34, amp=0.32):
    """Punchy Japanese taiko / cinematic war drum impact."""
    n_total = len(buf_l)
    i0 = max(0, int(start_s * SR))
    n_len = int(dur_s * SR)
    i1 = min(n_total, i0 + n_len)
    if i1 <= i0:
        return
    p = 0.0
    env = 1.0
    dec = math.exp(-7.5 / (dur_s * SR))
    lut, mask = SIN_LUT, LUT_MASK
    rng = random.Random(int(start_s * 1000) + 19)
    for idx in range(i0, i1):
        k = idx - i0
        u = k / max(1, n_len)
        freq = f_lo + (f_hi - f_lo) * math.exp(-u * 12.0)
        p += freq * LUT_N / SR
        env *= dec
        snap = rng.uniform(-1.0, 1.0) * 0.25 * math.exp(-u * 35.0)
        v = (lut[int(p) & mask] * 0.88 + snap) * env * amp
        buf_l[idx] += v
        buf_r[idx] += v


def add_flute_or_lead(buf_l, buf_r, start_s, dur_s, midi_note, amp=0.14, pan=0.0, bright=0.28):
    """Expressive pentatonic bamboo flute (Act 2) or heroic anime string lead (Act 3)."""
    n_total = len(buf_l)
    i0 = max(0, int(start_s * SR))
    n_len = int(dur_s * SR)
    i1 = min(n_total, i0 + n_len)
    if i1 <= i0:
        return
    f1 = midi_to_hz(midi_note)
    s1 = f1 * LUT_N / SR
    s2 = s1 * 2.0
    s3 = s1 * 3.0
    sv = 5.4 * LUT_N / SR
    gl = amp * math.cos((pan + 1.0) * math.pi * 0.25)
    gr = amp * math.sin((pan + 1.0) * math.pi * 0.25)
    atk = max(1, int(min(0.06, dur_s * 0.22) * SR))
    rel = max(1, int(min(0.18, dur_s * 0.35) * SR))
    rel_s = max(atk, n_len - rel)
    p1 = p2 = p3 = pv = 0.0
    lut, mask = SIN_LUT, LUT_MASK
    for idx in range(i0, i1):
        k = idx - i0
        if k < atk:
            env = k / atk
        elif k > rel_s:
            env = max(0.0, (n_len - k) / max(1, rel))
        else:
            env = 1.0
        vib = 1.0 + 0.006 * lut[int(pv) & mask]
        val = (lut[int(p1) & mask] + bright * lut[int(p2) & mask] + bright * 0.4 * lut[int(p3) & mask]) * env
        buf_l[idx] += val * gl
        buf_r[idx] += val * gr
        p1 += s1 * vib
        p2 += s2 * vib
        p3 += s3 * vib
        pv += sv


def add_whoosh(buf_l, buf_r, start_s, dur_s=0.26, amp=0.26, pan_dir=1.0):
    """Crisp anime dodge / giant greatsword air whoosh."""
    n_total = len(buf_l)
    i0 = max(0, int(start_s * SR))
    n_len = int(dur_s * SR)
    i1 = min(n_total, i0 + n_len)
    rng = random.Random(int(start_s * 1000) + 77)
    lp = 0.0
    for idx in range(i0, i1):
        u = (idx - i0) / max(1, n_len)
        env = math.sin(math.pi * u) ** 1.4
        alpha = 0.08 + 0.45 * math.sin(math.pi * u)
        lp = lp * (1.0 - alpha) + rng.uniform(-1.0, 1.0) * alpha
        pan = (u * 2.0 - 1.0) * 0.65 * pan_dir
        v = lp * env * amp
        buf_l[idx] += v * (0.75 - 0.35 * pan)
        buf_r[idx] += v * (0.75 + 0.35 * pan)


def add_needle_ting(buf_l, buf_r, start_s, midi_note=93, dur_s=0.45, amp=0.26):
    """Razor-sharp gleaming silver needle / weak-spot chime ping."""
    n_total = len(buf_l)
    i0 = max(0, int(start_s * SR))
    n_len = int(dur_s * SR)
    i1 = min(n_total, i0 + n_len)
    f1 = midi_to_hz(midi_note)
    s1 = f1 * LUT_N / SR
    s2 = s1 * 1.498  # metallic ring overtone
    p1 = p2 = 0.0
    env = 1.0
    dec = math.exp(-8.5 / (dur_s * SR))
    lut, mask = SIN_LUT, LUT_MASK
    for idx in range(i0, i1):
        env *= dec
        v = (lut[int(p1) & mask] * 0.72 + lut[int(p2) & mask] * 0.28) * env * amp
        buf_l[idx] += v
        buf_r[idx] += v
        p1 += s1
        p2 += s2


def synthesize(out_wav, duration, train_start, boulder_t, drop_start, drop_end, dodge_t, crown_t, victory_t):
    n_samples = int(round(duration * SR))
    buf_l = array.array("f", [0.0]) * n_samples
    buf_r = array.array("f", [0.0]) * n_samples

    bpm = 136.0
    beat = 60.0 / bpm  # 0.441s

    # --- ACT 1: BETRAYAL (0 -> train_start) — moody E minor royal pulse ---
    t = 0.05
    step = 0
    a1_notes = [52, 55, 59, 64, 59, 55, 57, 59]  # E minor
    while t < train_start - 0.15:
        if step % 2 == 0:
            add_taiko(buf_l, buf_r, t, 130.0, 46.0, 0.32, amp=0.24)
        add_flute_or_lead(buf_l, buf_r, t, beat * 1.1, a1_notes[step % len(a1_notes)], amp=0.11, pan=-0.15, bright=0.35)
        add_flute_or_lead(buf_l, buf_r, t, beat * 1.9, 40 if (step // 4) % 2 == 0 else 43, amp=0.10, pan=0.1, bright=0.18)
        t += beat
        step += 1

    # --- ACT 2: BAMBOO TRAINING (train_start -> drop_start) — E minor pentatonic flute + dojo taiko ---
    t = train_start
    step = 0
    penta = [64, 67, 69, 71, 74, 76, 74, 71, 69, 67, 64, 69]
    while t < drop_start - 0.18:
        max_d = max(0.12, drop_start - 0.04 - t)
        if step % 2 == 0:
            add_taiko(buf_l, buf_r, t, 155.0, 54.0, min(0.28, max_d), amp=0.26)
        else:
            add_taiko(buf_l, buf_r, t, 290.0, 140.0, min(0.10, max_d), amp=0.14)  # crisp woodblock/rim click
        add_flute_or_lead(buf_l, buf_r, t, min(beat * 0.92, max_d), penta[step % len(penta)], amp=0.135, pan=0.12, bright=0.16)
        if step % 4 == 0:
            add_flute_or_lead(buf_l, buf_r, t, min(beat * 3.6, max_d), 40 if (step // 4) % 2 == 0 else 45, amp=0.11, pan=-0.18, bright=0.15)
        t += beat
        step += 1

    # Training whoosh + needle tap boulder crack!
    add_whoosh(buf_l, buf_r, boulder_t - 0.55, 0.24, 0.24, 1.0)
    add_needle_ting(buf_l, buf_r, boulder_t, 95, 0.42, 0.28)
    add_taiko(buf_l, buf_r, boulder_t + 0.05, 190.0, 42.0, 0.36, amp=0.34)

    # --- ACT 3: UNTOUCHABLE COMEBACK (drop_end -> duration) — 136 BPM heroic anime drop! ---
    # Sub-boom right out of silence vacuum!
    add_taiko(buf_l, buf_r, drop_end + 0.02, 185.0, 38.0, 0.52, amp=0.44)
    add_needle_ting(buf_l, buf_r, drop_end + 0.04, 88, 0.55, 0.24)

    t = drop_end + 0.04
    step = 0
    # Triumphant anime heroic progression: Em -> C -> G -> D (driving bass + soaring octaves)
    bass_prog = [40, 40, 40, 40, 36, 36, 36, 36, 43, 43, 43, 43, 38, 38, 38, 38]
    hero_mel = [64, 67, 71, 76, 74, 71, 72, 76, 79, 76, 74, 71, 74, 76, 79, 83]
    while t < duration - 0.6:
        b_note = bass_prog[step % len(bass_prog)]
        m_note = hero_mel[step % len(hero_mel)]
        add_taiko(buf_l, buf_r, t, 165.0, 44.0, 0.30, amp=0.32 if step % 2 == 0 else 0.20)
        add_flute_or_lead(buf_l, buf_r, t, beat * 0.95, b_note, amp=0.17, pan=-0.12, bright=0.32)
        add_flute_or_lead(buf_l, buf_r, t, beat * 0.90, m_note, amp=0.16, pan=0.14, bright=0.42)
        if step % 2 == 0:
            add_flute_or_lead(buf_l, buf_r, t, beat * 1.85, b_note + 12, amp=0.11, pan=-0.25, bright=0.28)
        t += beat
        step += 1

    # Synchronized Combat SFX: Giant Knight dodges + Weak-spot Armor Shatter + Crown Flick!
    add_whoosh(buf_l, buf_r, dodge_t + 0.05, 0.28, 0.32, 1.0)
    add_whoosh(buf_l, buf_r, dodge_t + 0.85, 0.26, 0.30, -1.0)
    add_needle_ting(buf_l, buf_r, dodge_t + 1.85, 96, 0.50, 0.34)
    add_taiko(buf_l, buf_r, dodge_t + 1.92, 210.0, 36.0, 0.55, amp=0.46)  # armor shatter boom!

    add_whoosh(buf_l, buf_r, crown_t + 0.35, 0.24, 0.28, 1.0)
    add_needle_ting(buf_l, buf_r, crown_t + 1.75, 91, 0.55, 0.34)  # crown flick ting!

    # Final triumphant heroic E-major-tinted chord on end_hold
    if victory_t < duration:
        rem = max(0.8, duration - victory_t)
        for mn, pn in ((40, -0.2), (52, -0.1), (59, 0.0), (64, 0.1), (76, 0.2)):
            add_flute_or_lead(buf_l, buf_r, victory_t, rem, mn, amp=0.13, pan=pn, bright=0.35)

    # Hard digital zero across the 0.50s pre-comeback silence drop!
    d0 = max(0, int((drop_start - 0.015) * SR))
    d1 = min(n_samples, int((drop_end + 0.010) * SR))
    for i in range(d0, d1):
        buf_l[i] = 0.0
        buf_r[i] = 0.0

    fo = min(n_samples, int(0.45 * SR))
    pcm = array.array("h", [0]) * (n_samples * 2)
    for i in range(n_samples):
        g = (n_samples - i) / max(1, fo) if i > n_samples - fo else 1.0
        vl = math.tanh(buf_l[i] * 1.15) * g
        vr = math.tanh(buf_r[i] * 1.15) * g
        pcm[2 * i] = int(max(-32767, min(32767, vl * 32000.0)))
        pcm[2 * i + 1] = int(max(-32767, min(32767, vr * 32000.0)))

    os.makedirs(os.path.dirname(os.path.abspath(out_wav)), exist_ok=True)
    with wave.open(out_wav, "wb") as wf:
        wf.setparams((2, 2, SR, n_samples, "NONE", "NONE"))
        wf.writeframes(pcm.tobytes())
    print(f"[BGM] Synthesized 136 BPM heroic anime-action score -> {out_wav} ({duration:.2f}s @ {SR}Hz)")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--duration", type=float, required=True)
    ap.add_argument("--train-start", type=float, default=11.0)
    ap.add_argument("--boulder-t", type=float, default=26.0)
    ap.add_argument("--silence-start", type=float, required=True)
    ap.add_argument("--silence-end", type=float, required=True)
    ap.add_argument("--dodge-t", type=float, default=35.0)
    ap.add_argument("--crown-t", type=float, default=41.0)
    ap.add_argument("--victory-t", type=float, default=47.0)
    args = ap.parse_args()
    synthesize(
        args.out, args.duration, args.train_start, args.boulder_t,
        args.silence_start, args.silence_end, args.dodge_t, args.crown_t, args.victory_t,
    )


if __name__ == "__main__":
    main()
