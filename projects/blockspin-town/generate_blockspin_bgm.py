#!/usr/bin/env python3
"""
100% Original Zero-Copyright Multi-Act Procedural BGM (v3 — 1:45 Gary Progress + $1M Bet)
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

    t_home = sync["t_gary_age10"]
    t_prog = sync["t_gary_progress"]
    t_mont = sync["t_montage_yc"]
    t_bet = sync["t_briggs_bet"]
    t_tourney = sync["t_tourney_start"]
    t_drop0 = sync["t_drop_start"]
    t_drop1 = sync["t_drop_end"]
    t_victory = sync["t_victory"]
    slomos = sync.get("slomo_windows", [])

    town_chords = [(48, 60, 64, 67), (43, 59, 62, 67), (45, 60, 64, 69), (41, 57, 60, 65)]
    town_mel = [72, 76, 79, 76, 74, 79, 76, 72, 76, 79, 81, 79, 76, 74, 72, 76]
    home_chords = [(45, 57, 60, 64), (41, 53, 57, 60), (38, 50, 53, 57), (40, 52, 56, 59)]
    battle_chords = [(38, 50, 57, 62), (34, 46, 53, 58), (36, 48, 55, 60), (33, 45, 52, 57)]
    battle_arp = [62, 65, 69, 74, 69, 65, 72, 69, 65, 69, 74, 77, 74, 69, 65, 62]
    vic_chords = [(41, 53, 60, 65), (43, 55, 62, 67), (48, 60, 64, 67), (48, 60, 67, 72)]

    for i in range(n):
        t = i / SR
        if t_drop0 - 0.015 <= t <= t_drop1 + 0.010:
            continue

        slomo_factor = 1.0
        for s0, sp, s1 in slomos:
            if s0 <= t <= s1:
                span = (sp - s0) if t < sp else (s1 - sp)
                u = min(1.0, abs(t - sp) / max(0.05, span))
                f = 0.56 + 0.44 * (u ** 1.4)
                if f < slomo_factor:
                    slomo_factor = f

        lv = rv = 0.0

        if t < t_home:
            bpm = 116.0
            beat = t * bpm / 60.0
            bar = int(beat // 4) % 4
            step = int(beat * 2) % 16
            ch = town_chords[bar]
            pad = sum(math.sin(TWO_PI * note_freq(m) * t) for m in ch) * 0.075
            mf = note_freq(town_mel[step])
            harp = (math.sin(TWO_PI * mf * t) + 0.30 * math.sin(TWO_PI * mf * 2 * t)) * math.exp(-((beat * 2) % 1.0) * 6.0) * 0.22
            lv = pad + harp * 0.85; rv = pad + harp * 1.15

        elif t < t_mont:
            # Gary Age 10 -> Determined Training Progress (Age 14 -> 18)
            is_prog = t >= t_prog
            bpm = 126.0 if is_prog else 94.0
            beat = t * bpm / 60.0
            bar = int(beat // 4) % 4
            sub = beat % 1.0
            ch = home_chords[bar]
            bf = note_freq(ch[0])
            bass = math.sin(TWO_PI * bf * t) * math.exp(-sub * 3.4) * 0.25
            pluck_f = note_freq(ch[1 + (int(beat * 2) % 3)] + (12 if is_prog and int(beat) % 2 == 1 else 0))
            pluck = (math.sin(TWO_PI * pluck_f * t) + 0.28 * math.sin(TWO_PI * pluck_f * 2 * t)) * math.exp(-((beat * 2) % 1.0) * 6.0) * 0.19
            kick = math.sin(TWO_PI * (52.0 + 90.0 * math.exp(-sub * 32.0)) * sub) * math.exp(-sub * 18.0) * (0.25 if is_prog else 0.12)
            lv = bass + pluck * 1.1 + kick; rv = bass + pluck * 0.9 + kick

        elif t < t_tourney:
            # All-Character Cash Montage -> Briggs $1M Bet Tension
            u_bet = max(0.0, min(1.0, (t - t_bet) / 1.8))
            bpm = 126.0
            beat = t * bpm / 60.0
            bar = int(beat // 4) % 4
            sub = beat % 1.0
            step = int(beat * 2) % 16
            ch = home_chords[bar] if u_bet > 0.5 else town_chords[bar]
            mf = note_freq(town_mel[step])
            mel = (math.sin(TWO_PI * mf * t) + 0.32 * math.sin(TWO_PI * mf * 2 * t)) * math.exp(-((beat * 2) % 1.0) * 6.5) * 0.22 * (1.0 - 0.5 * u_bet)
            bf = note_freq(ch[0])
            bass = (math.sin(TWO_PI * bf * t) + 0.28 * math.sin(TWO_PI * bf * 2 * t)) * math.exp(-sub * 4.5) * 0.26
            kick = math.sin(TWO_PI * (52.0 + 95.0 * math.exp(-sub * 32.0)) * sub) * math.exp(-sub * 18.0) * 0.24 if (int(beat) % 2 == 0 or u_bet > 0.5) else 0.0
            lv = bass + kick + mel * 0.85; rv = bass + kick + mel * 1.15

        elif t < t_victory:
            is_p2 = t > t_drop1
            bpm = 148.0 if is_p2 else 138.0
            beat = t * bpm / 60.0
            bar = int(beat // 4) % 4
            sub = beat % 1.0
            sixteenth = (beat * 4) % 1.0
            step = int(beat * 4) % 16
            ch = battle_chords[bar]
            bf = note_freq(ch[0] + (12 if (int(beat * 2) % 2 == 1) else 0)) * slomo_factor
            bass = (math.sin(TWO_PI * bf * t) + 0.45 * math.sin(TWO_PI * bf * 2 * t) + 0.22 * math.sin(TWO_PI * bf * 3 * t)) * math.exp(-((beat * 2) % 1.0) * 5.0) * (0.28 if is_p2 else 0.24)
            af = note_freq(battle_arp[step] + (12 if is_p2 and (step % 4 == 0) else 0)) * slomo_factor
            arp = (math.sin(TWO_PI * af * t) + 0.42 * math.sin(TWO_PI * af * 3 * t)) * math.exp(-sixteenth * 7.5) * (0.22 if is_p2 else 0.15)
            kick = math.sin(TWO_PI * (48.0 + 110.0 * math.exp(-sub * 36.0)) * sub) * math.exp(-sub * 16.0) * 0.34 * slomo_factor
            hat = (((i * 1103515245 + 12345) & 0x7FFF) / 16384.0 - 1.0) * math.exp(-((beat + 0.5) % 1.0) * 45.0) * 0.08 * slomo_factor
            lead = 0.0
            if is_p2:
                lf = note_freq(ch[3] + 12) * slomo_factor
                lead = (math.sin(TWO_PI * lf * t) + 0.3 * math.sin(TWO_PI * lf * 2 * t)) * 0.10
                if slomo_factor < 0.95:
                    lead += math.sin(TWO_PI * 46.0 * t) * (1.0 - slomo_factor) * 0.45
            pan = 0.75 if (step % 2 == 0) else 1.25
            lv = bass + kick + hat + lead + arp * pan
            rv = bass + kick + hat + lead + arp * (2.0 - pan)

        else:
            vt = t - t_victory
            bar = min(3, int(vt // 1.4))
            ch = vic_chords[bar]
            env_f = min(1.0, vt / 0.18) * max(0.0, 1.0 - max(0.0, t - (dur - 0.65)) / 0.65)
            brass = sum((math.sin(TWO_PI * note_freq(m) * t) + 0.40 * math.sin(TWO_PI * note_freq(m) * 2 * t)) * 0.11 for m in ch)
            shimmer = math.sin(TWO_PI * note_freq(84) * t) * (0.5 + 0.5 * math.sin(TWO_PI * 6.0 * vt)) * 0.08
            lv = (brass + shimmer) * env_f; rv = (brass + shimmer * 0.85) * env_f

        if t > dur - 0.35:
            fade = max(0.0, (dur - t) / 0.35)
            lv *= fade; rv *= fade

        buf[i * 2] = max(-32000, min(32000, int(lv * 24000)))
        buf[i * 2 + 1] = max(-32000, min(32000, int(rv * 24000)))

    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR)
        wf.writeframes(buf.tobytes())
    print(f"[OK] Synthesized v3 zero-copyright BGM ({dur:.2f}s) -> {out_wav}")


if __name__ == "__main__":
    synth_bgm(float(sys.argv[1]), json.load(open(sys.argv[2], encoding="utf-8")), sys.argv[3])
