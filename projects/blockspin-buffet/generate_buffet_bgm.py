#!/usr/bin/env python3
"""
100% Original Zero-Copyright Culinary Carnival -> Funk-Brass Comeback BGM (BlockSpin Buffet)
Distinct joyful acoustic/marimba/pizzicato vibe (completely fresh from Episode 1's synth score!):
  - Act 1 (Festival Boulevard): Bouncy marimba & pizzicato kitchen-carnival waltz/swing (F Major)
  - Act 2 (Starving Gary + 3 Stalls): Playful sneaking bassoon-pluck comedy groove (D minor -> C mixolydian)
  - Act 3 (VIP Feast Montage): Sparkling xylophone + cheerful brass bounces (G Major)
  - Act 4 (Briggs Bet + Final Kitchen): Energetic slap-bass kitchen showdown -> Post-Cake Funk-Brass Overdrive!
  - Finale: Jubilant bakery brass & glockenspiel Royal Buffet fanfare!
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

    t_hungry  = sync["t_gary_hungry"]
    t_defeats = sync["t_three_defeats"]
    t_vip     = sync["t_vip_pearl_cat"]
    t_bet     = sync["t_briggs_bet"]
    t_tourney = sync["t_tourney_start"]
    t_drop0   = sync["t_drop_start"]
    t_drop1   = sync["t_drop_end"]
    t_victory = sync["t_victory"]
    slomos    = sync.get("slomo_windows", [])

    # Playful Culinary Festival F-major chords & catchy bouncy marimba hook
    fest_chords = [(53, 60, 65, 69), (55, 62, 67, 71), (57, 64, 69, 72), (58, 65, 70, 74)]
    fest_mel    = [77, 81, 84, 81, 79, 84, 81, 77, 81, 84, 86, 84, 81, 79, 77, 72]
    # Comedic tiptoe D-minor / quirky kitchen groove
    com_chords  = [(50, 57, 62, 65), (48, 55, 60, 64), (46, 53, 58, 62), (45, 52, 57, 61)]
    com_mel     = [62, 65, 69, 65, 64, 67, 64, 60, 62, 65, 70, 69, 67, 64, 61, 64]
    # Funk-brass kitchen battle (G minor -> energetic Bb / C / D turnaround)
    funk_chords = [(43, 55, 58, 62), (46, 58, 62, 65), (48, 60, 63, 67), (50, 57, 62, 66)]
    funk_riff   = [67, 70, 74, 70, 72, 74, 77, 74, 70, 72, 74, 79, 77, 74, 72, 70]
    # Joyful Royal Buffet celebration (C major -> F -> G -> C!)
    vic_chords  = [(48, 60, 64, 67), (53, 65, 69, 72), (55, 67, 71, 74), (48, 60, 67, 72)]
    vic_bell    = [72, 76, 79, 84, 81, 84, 86, 88, 86, 84, 79, 84, 88, 91, 88, 84]

    for i in range(n):
        t = i / SR
        # Exact zero silence drop!
        if t_drop0 - 0.015 <= t <= t_drop1 + 0.010:
            continue

        slomo_factor = 1.0
        for s0, sp, s1 in slomos:
            if s0 <= t <= s1:
                span = (sp - s0) if t < sp else (s1 - sp)
                u = min(1.0, abs(t - sp) / max(0.05, span))
                f = 0.58 + 0.42 * (u ** 1.4)
                if f < slomo_factor:
                    slomo_factor = f

        lv = rv = 0.0

        if t < t_hungry:
            # Sunny Culinary Festival Marimba + Warm Pizzicato!
            bpm = 122.0
            beat = t * bpm / 60.0
            bar = int(beat // 4) % 4
            sub = beat % 1.0
            step = int(beat * 2) % 16
            ch = fest_chords[bar]
            bf = note_freq(ch[0] - 12)
            pizz = math.sin(TWO_PI * bf * t) * math.exp(-sub * 7.5) * 0.28
            mf = note_freq(fest_mel[step])
            marimba = (math.sin(TWO_PI * mf * t) + 0.22 * math.sin(TWO_PI * mf * 4.0 * t) * math.exp(-((beat * 2) % 1.0) * 18.0)) * math.exp(-((beat * 2) % 1.0) * 6.5) * 0.26
            pad = sum(math.sin(TWO_PI * note_freq(m) * t) for m in ch[1:]) * 0.055
            lv = pizz + pad + marimba * 0.85
            rv = pizz + pad + marimba * 1.15

        elif t < t_vip:
            # Comedic Starving Gary + 3 Ridiculous Stall Defeats (Bouncy bassoon-pizzicato!)
            is_stalls = t >= t_defeats
            bpm = 128.0 if is_stalls else 102.0
            beat = t * bpm / 60.0
            bar = int(beat // 4) % 4
            sub = beat % 1.0
            step = int(beat * 2) % 16
            ch = com_chords[bar]
            bf = note_freq(ch[0] - 12)
            # Warm rubbery comedic bounce bass
            bass = (math.sin(TWO_PI * bf * t) + 0.35 * math.sin(TWO_PI * bf * 2.0 * t)) * math.exp(-sub * 6.0) * 0.26
            mf = note_freq(com_mel[step] + (12 if is_stalls and step % 4 == 2 else 0))
            pluck = (math.sin(TWO_PI * mf * t) + 0.20 * math.sin(TWO_PI * mf * 3.0 * t)) * math.exp(-((beat * 2) % 1.0) * 8.0) * 0.22
            rim = (((i * 1103515245 + 12345) & 0x7FFF) / 16384.0 - 1.0) * math.exp(-((beat + 0.5) % 1.0) * 42.0) * (0.09 if is_stalls else 0.04)
            lv = bass + pluck * 1.12 + rim
            rv = bass + pluck * 0.88 + rim

        elif t < t_tourney:
            # VIP Feast Montage (Sparkling xylophone + upbeat groove -> cheeky Briggs swagger)
            u_bet = max(0.0, min(1.0, (t - t_bet) / 1.5))
            bpm = 132.0
            beat = t * bpm / 60.0
            bar = int(beat // 4) % 4
            sub = beat % 1.0
            step = int(beat * 2) % 16
            ch = funk_chords[bar] if u_bet > 0.5 else fest_chords[bar]
            bf = note_freq(ch[0] - (0 if u_bet > 0.5 else 12))
            bass = (math.sin(TWO_PI * bf * t) + 0.38 * math.sin(TWO_PI * bf * 2.0 * t)) * math.exp(-sub * 5.2) * 0.27
            mf = note_freq(fest_mel[step] + (2 if u_bet <= 0.5 else -5))
            xylo = (math.sin(TWO_PI * mf * t) + 0.26 * math.sin(TWO_PI * mf * 3.0 * t)) * math.exp(-((beat * 2) % 1.0) * 7.0) * 0.23
            kick = math.sin(TWO_PI * (54.0 + 96.0 * math.exp(-sub * 32.0)) * sub) * math.exp(-sub * 18.0) * 0.24
            lv = bass + kick + xylo * 0.86
            rv = bass + kick + xylo * 1.14

        elif t < t_victory:
            # Grand Kitchen Colosseum: Tense Hangry Phase 1 -> Explosive Funk-Brass Dopamine Comeback!
            is_p2 = t > t_drop1
            bpm = 150.0 if is_p2 else 138.0
            beat = t * bpm / 60.0
            bar = int(beat // 4) % 4
            sub = beat % 1.0
            sixteenth = (beat * 4) % 1.0
            step = int(beat * 4) % 16
            ch = funk_chords[bar]
            bf = note_freq(ch[0] + (12 if (int(beat * 2) % 2 == 1 and is_p2) else 0)) * slomo_factor
            # Punchy funk slap-bass
            bass = (math.sin(TWO_PI * bf * t) + 0.50 * math.sin(TWO_PI * bf * 2.0 * t) + 0.26 * math.sin(TWO_PI * bf * 3.0 * t)) * math.exp(-((beat * 2) % 1.0) * 5.4) * (0.28 if is_p2 else 0.23)
            # Crisp brass-stab / glockenspiel dopamine riff
            af = note_freq(funk_riff[step] + (12 if is_p2 and step % 4 == 0 else 0)) * slomo_factor
            riff = (math.sin(TWO_PI * af * t) + 0.36 * math.sin(TWO_PI * af * 2.0 * t) + 0.20 * math.sin(TWO_PI * af * 3.0 * t)) * math.exp(-sixteenth * 7.2) * (0.23 if is_p2 else 0.14)
            kick = math.sin(TWO_PI * (50.0 + 115.0 * math.exp(-sub * 36.0)) * sub) * math.exp(-sub * 16.0) * 0.34 * slomo_factor
            hat = (((i * 1103515245 + 12345) & 0x7FFF) / 16384.0 - 1.0) * math.exp(-((beat + 0.5) % 1.0) * 44.0) * 0.085 * slomo_factor
            brass = 0.0
            if is_p2:
                lf = note_freq(ch[3] + 12) * slomo_factor
                brass = (math.sin(TWO_PI * lf * t) + 0.42 * math.sin(TWO_PI * lf * 2.0 * t)) * math.exp(-sub * 2.6) * 0.12
                if slomo_factor < 0.95:
                    brass += math.sin(TWO_PI * 48.0 * t) * (1.0 - slomo_factor) * 0.44
            pan = 0.78 if (step % 2 == 0) else 1.22
            lv = bass + kick + hat + brass + riff * pan
            rv = bass + kick + hat + brass + riff * (2.0 - pan)

        else:
            # Jubilant Royal Buffet Fanfare + Joyous Glockenspiel Sparkles!
            tv = t - t_victory
            bpm = 136.0
            beat = tv * bpm / 60.0
            bar = int(beat // 4) % 4
            sub = beat % 1.0
            step = int(beat * 2) % 16
            ch = vic_chords[bar]
            pad = sum(math.sin(TWO_PI * note_freq(m) * t) + 0.25 * math.sin(TWO_PI * note_freq(m) * 2.0 * t) for m in ch) * 0.072
            gf = note_freq(vic_bell[step])
            glock = (math.sin(TWO_PI * gf * t) + 0.30 * math.sin(TWO_PI * gf * 2.0 * t)) * math.exp(-((beat * 2) % 1.0) * 5.0) * 0.24
            kick = math.sin(TWO_PI * (52.0 + 96.0 * math.exp(-sub * 32.0)) * sub) * math.exp(-sub * 16.0) * 0.26
            fade = max(0.0, min(1.0, (dur - t) / 1.2))
            lv = (pad + glock * 0.85 + kick) * fade
            rv = (pad + glock * 1.15 + kick) * fade

        buf[i * 2]     = max(-32767, min(32767, int(lv * 19500)))
        buf[i * 2 + 1] = max(-32767, min(32767, int(rv * 19500)))

    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(buf.tobytes())
    print(f"[OK] Synthesized Culinary Carnival -> Funk-Brass BGM ({dur:.2f}s) -> {out_wav}")


if __name__ == "__main__":
    dur = float(sys.argv[1])
    sync = json.load(open(sys.argv[2], encoding="utf-8"))
    synth_bgm(dur, sync, sys.argv[3])
