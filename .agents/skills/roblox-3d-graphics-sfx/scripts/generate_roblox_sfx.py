#!/data/data/com.termux/files/usr/bin/env python3
"""
Event-Synced Roblox Simulator & Storytelling SFX Track Generator.
Synthesizes crisp, layered, phone-speaker-audible Roblox sound effects directly at exact
word/segment timestamps into a 48kHz stereo 16-bit WAV stem.

Supported SFX events:
  - coin_clink      : Classic Roblox Pet Simulator metallic coin sparkle ding
  - cat_purr_chime  : Playful cozy sparkle chime + soft purr vibration
  - pop_5k          : Bouncy Roblox egg hatch pop + cheeky dual chime
  - gacha_spin      : Accelerating gacha wheel ticks + upward tension glint
  - egg_crack       : Sharp brittle eggshell fracture snaps
  - mythic_hatch    : Blinding golden chord burst + crystal glass shatter + sub punch
  - mayor_thud      : Heavy cobblestone knee impact + tumbling golden top-hat clatter
  - twist_boom      : Deep layered horror sub-boom + mid-grit crack
  - purr_stop       : Eerie record/purr flatline + dissonant high horror violin sting
  - shutter_flash   : Crisp camera shutter / glitch flash tick for clue callbacks
  - whoosh          : Clean filtered air whoosh for 3D whip-pans
"""

import argparse
import array
import json
import math
import wave

SR = 48000
TAU = 2.0 * math.pi


def _noise(idx: int) -> float:
    x = (idx * 1103515245 + 12345) & 0x7FFFFFFF
    x = ((x >> 16) ^ x) * 0x45D9F3B & 0x7FFFFFFF
    return (x / 1073741823.5) - 1.0


def _add(buf_l, buf_r, start_s, dur_s, fn, gain=1.0, pan=0.0):
    i0 = max(0, int(round(start_s * SR)))
    n = int(round(dur_s * SR))
    i1 = min(len(buf_l), i0 + n)
    gl = gain * (1.0 - max(0.0, pan))
    gr = gain * (1.0 + min(0.0, pan))
    for i in range(i0, i1):
        dt = (i - i0) / SR
        v = fn(dt, i)
        buf_l[i] += v * gl
        buf_r[i] += v * gr


def render_sfx_stem(duration_s: float, events: list, silence_windows: list, out_wav: str) -> dict:
    total = int(round(duration_s * SR))
    bl = [0.0] * total
    br = [0.0] * total

    for ev in events:
        kind = ev["type"]
        t = float(ev["t"])
        g = float(ev.get("gain", 0.75))
        pan = float(ev.get("pan", 0.0))

        if kind == "coin_clink":
            def fn(dt, idx):
                # Classic bright two-tone Roblox coin collect (B5 -> E6)
                f = 987.77 if dt < 0.065 else 1318.51
                t_loc = dt if dt < 0.065 else dt - 0.065
                env = math.exp(-t_loc * 11.0)
                return (0.65 * math.sin(TAU * f * dt) + 0.35 * math.sin(TAU * f * 2.0 * dt) * math.exp(-t_loc * 20.0)) * env
            _add(bl, br, t, 0.42, fn, gain=g * 0.52, pan=pan)

        elif kind == "cat_purr_chime":
            def fn(dt, idx):
                # Warm playful sparkle arpeggio (C6-E6-G6)
                notes = [1046.5, 1318.5, 1567.98]
                n_idx = min(2, int(dt / 0.07))
                f = notes[n_idx]
                t_loc = dt - n_idx * 0.07
                env = math.exp(-t_loc * 14.0)
                return (0.7 * math.sin(TAU * f * dt) + 0.25 * math.sin(TAU * f * 2.0 * dt)) * env
            _add(bl, br, t, 0.48, fn, gain=g * 0.42, pan=pan)

        elif kind == "pop_5k":
            def fn(dt, idx):
                # Bouncy Roblox Simulator Pet Hatch pop + bright chord
                pop_f = 240.0 + 520.0 * math.exp(-dt * 28.0)
                pop = math.sin(TAU * pop_f * dt) * math.exp(-dt * 18.0) * 0.75
                ch = (math.sin(TAU * 587.33 * dt) + 0.8 * math.sin(TAU * 880.0 * dt)) * math.exp(-dt * 8.0) * 0.35
                return pop + ch
            _add(bl, br, t, 0.45, fn, gain=g * 0.65, pan=pan)

        elif kind == "gacha_spin":
            dur = float(ev.get("dur", 3.4))
            def fn(dt, idx, d=dur):
                p = min(1.0, dt / max(0.1, d))
                # Accelerating Roblox gacha egg wobble ticks!
                phase = (3.5 * dt + 9.0 * (dt ** 2) / max(0.2, d))
                frac = phase - math.floor(phase)
                tick_env = math.exp(-frac * 36.0) * (0.28 + 0.55 * p)
                tf = 900.0 + 1100.0 * p
                tick = (0.72 * math.sin(TAU * tf * frac) + 0.28 * _noise(idx)) * tick_env
                riser = math.sin(TAU * (240.0 + 780.0 * (p ** 2.1)) * dt) * (p ** 1.5) * 0.22
                return tick + riser
            _add(bl, br, t, dur, fn, gain=g * 0.62, pan=pan)

        elif kind == "egg_crack":
            def fn(dt, idx):
                # Crisp brittle shell snap
                return (_noise(idx) * 0.72 + math.sin(TAU * 1850.0 * dt) * 0.28) * math.exp(-dt * 55.0)
            _add(bl, br, t, 0.14, fn, gain=g * 0.78, pan=pan)

        elif kind == "mythic_hatch":
            def fn(dt, idx):
                # Massive Roblox Mythic 1-in-1-Trillion explosion + glass shatter + golden fanfare shimmer!
                bf = 48.0 + 115.0 * math.exp(-dt * 6.5)
                boom = math.sin(TAU * bf * dt) * math.exp(-dt * 2.2) * 0.65
                shatter = _noise(idx) * math.exp(-dt * 14.0) * (0.45 + 0.35 * abs(math.sin(TAU * 42.0 * dt)))
                # Golden Cmaj9 fanfare shimmer
                fanfare = (
                    math.sin(TAU * 523.25 * dt)
                    + 0.85 * math.sin(TAU * 659.25 * dt)
                    + 0.80 * math.sin(TAU * 783.99 * dt)
                    + 0.75 * math.sin(TAU * 1046.5 * dt)
                    + 0.60 * math.sin(TAU * 1318.5 * dt)
                ) * 0.12 * min(1.0, dt / 0.04) * math.exp(-dt * 1.15)
                return boom + shatter * 0.45 + fanfare
            _add(bl, br, t, 2.4, fn, gain=g * 0.85, pan=pan)

        elif kind == "mayor_thud":
            def fn(dt, idx):
                # Heavy knee collapse onto stone plaza + hollow bounce
                f = 55.0 + 85.0 * math.exp(-dt * 14.0)
                thud = math.sin(TAU * f * dt) * math.exp(-dt * 9.5) * 0.85
                grit = _noise(idx) * math.exp(-dt * 30.0) * 0.45
                return thud + grit
            _add(bl, br, t, 0.55, fn, gain=g * 0.82, pan=pan)

        elif kind == "twist_boom":
            def fn(dt, idx):
                # Deep cinematic plot-twist horror impact (sub + mid-grit for phone speakers!)
                f = 38.0 + 95.0 * math.exp(-dt * 5.0)
                sub = math.sin(TAU * f * dt) * math.exp(-dt * 1.3) * 0.70
                mid = math.sin(TAU * (f * 2.02) * dt) * math.exp(-dt * 2.4) * 0.38
                crack = _noise(idx) * math.exp(-dt * 28.0) * 0.42
                return sub + mid + crack
            _add(bl, br, t, 2.8, fn, gain=g * 0.88, pan=pan)

        elif kind == "purr_stop":
            def fn(dt, idx):
                # Chilling high bowed tritone screech sting when the 1M kitten stops purring & smiles!
                env = min(1.0, dt / 0.04) * math.exp(-dt * 1.65)
                s1 = math.sin(TAU * (830.6 + 95.0 * dt) * dt)
                s2 = math.sin(TAU * (880.0 + 80.0 * dt) * dt)
                s3 = math.sin(TAU * 155.56 * dt) * 0.65
                return (0.45 * s1 + 0.42 * s2 + 0.35 * s3) * env
            _add(bl, br, t, 2.1, fn, gain=g * 0.62, pan=pan)

        elif kind == "shutter_flash":
            def fn(dt, idx):
                # Ultra-crisp clue-callback flash shutter snap
                return (_noise(idx) * 0.62 * math.exp(-dt * 65.0) + math.sin(TAU * 320.0 * dt) * 0.42 * math.exp(-dt * 38.0))
            _add(bl, br, t, 0.16, fn, gain=g * 0.78, pan=pan)

        elif kind == "whoosh":
            dur = float(ev.get("dur", 0.32))
            def fn(dt, idx, d=dur):
                env = math.sin(math.pi * min(1.0, dt / max(0.05, d))) ** 1.6
                return (_noise(idx) * 0.35 + math.sin(TAU * (180.0 + 360.0 * (dt / d)) * dt) * 0.25) * env
            _add(bl, br, t, dur, fn, gain=g * 0.45, pan=pan)

    # Enforce strict digital 0.0 inside every silence window (so hard silence drops stay pure -inf dB!)
    for s0, s1 in silence_windows:
        a = max(0, int(round(s0 * SR)))
        b = min(total, int(round(s1 * SR)))
        for i in range(a, b):
            bl[i] = 0.0
            br[i] = 0.0

    # Soft clip & write 16-bit stereo WAV
    pcm = array.array("h")
    peak = 0.0
    for i in range(total):
        ol = 0.88 * math.tanh(bl[i] / 0.88)
        or_ = 0.88 * math.tanh(br[i] / 0.88)
        m = max(abs(ol), abs(or_))
        if m > peak:
            peak = m
        pcm.append(int(max(-32767, min(32767, round(ol * 32767)))))
        pcm.append(int(max(-32767, min(32767, round(or_ * 32767)))))

    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

    return {
        "out": out_wav,
        "duration_s": round(duration_s, 3),
        "events": len(events),
        "peak_dbfs": round(20.0 * math.log10(max(1e-9, peak)), 2),
    }


def main():
    ap = argparse.ArgumentParser(description="Generate event-synced Roblox SFX WAV stem")
    ap.add_argument("--config", required=True, help="JSON file with duration, events, silence_windows")
    ap.add_argument("--out", required=True, help="Output WAV path")
    a = ap.parse_args()
    with open(a.config, encoding="utf-8") as f:
        cfg = json.load(f)
    stats = render_sfx_stem(cfg["duration"], cfg.get("events", []), cfg.get("silence_windows", []), a.out)
    print(json.dumps(stats, indent=2))


if __name__ == "__main__":
    main()
