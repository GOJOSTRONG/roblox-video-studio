#!/usr/bin/env python3
"""
100% Original Zero-Copyright Storybook Sky-Town -> Orchestral Funk-Hero BGM (Episode 3)
Completely fresh key (Bb Major / G minor / Eb Major) & instrument voicings vs Episodes 1 & 2:
  - Act 1 (Town Drone Flyover): Uplifting harp + warm celesta + airy storybook strings (Bb Major)
  - Act 2 (Cardboard Box & Defeats): Quirky cartoon staccato bassoon/marimba comedy bounce (G minor)
  - Act 3 (Town House Upgrades + Bet): Energetic jazzy xylophone + upbeat brass groove (Eb Major)
  - Act 4 (Interactive Sky Castle Showdown): Driving superhero synth-brass & slap-bass -> Comeback Overdrive!
  - Finale: Triumphant royal fanfare transitioning into comical playful raindrop plucks for Briggs!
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

    t_box     = sync["t_gary_box"]
    t_mont    = sync["t_cat_town"]
    t_bet     = sync["t_briggs_bet"]
    t_tourney = sync["t_tourney_start"]
    t_drop0   = sync["t_drop_start"]
    t_drop1   = sync["t_drop_end"]
    t_victory = sync["t_victory"]
    t_rain    = sync["t_briggs_rain"]
    slomos    = sync.get("slomo_windows", [])

    # Bb Major Storybook Drone Vista chords & celesta melody
    sky_chords = [(46, 58, 62, 65), (51, 63, 67, 70), (53, 60, 65, 69), (46, 58, 65, 70)]
    sky_mel    = [70, 74, 77, 82, 79, 77, 74, 70, 75, 79, 82, 79, 77, 74, 72, 74]
    # Comedic G-minor cardboard-box groove
    box_chords = [(43, 55, 58, 62), (48, 55, 60, 63), (46, 53, 58, 62), (45, 54, 57, 62)]
    box_mel    = [67, 62, 63, 67, 70, 67, 65, 62, 63, 67, 72, 70, 69, 66, 62, 67]
    # Heroic C-minor -> Ab -> Bb -> C showdown funk-orchestra
    hero_chords = [(48, 60, 63, 67), (44, 56, 60, 63), (46, 58, 62, 65), (43, 55, 59, 62)]
    hero_arp    = [72, 75, 79, 75, 74, 75, 79, 84, 79, 75, 74, 79, 77, 75, 74, 72]
    # Royal Sky Castle Bb Major Fanfare
    vic_chords  = [(46, 58, 62, 65), (51, 63, 67, 70), (53, 65, 69, 72), (58, 62, 65, 70)]
    vic_mel     = [70, 74, 77, 82, 84, 82, 77, 82, 86, 84, 82, 79, 82, 86, 89, 86]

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

        if t < t_box:
            # Aerial Storybook Town Flyover (Warm celesta + soaring harp arpeggio!)
            bpm = 118.0
            beat = t * bpm / 60.0
            bar = int(beat // 4) % 4
            sub = beat % 1.0
            step = int(beat * 2) % 16
            ch = sky_chords[bar]
            pad = sum(math.sin(TWO_PI * note_freq(m) * t) for m in ch) * 0.068
            mf = note_freq(sky_mel[step])
            cel = (math.sin(TWO_PI * mf * t) + 0.25 * math.sin(TWO_PI * mf * 2.0 * t)) * math.exp(-((beat * 2) % 1.0) * 5.8) * 0.24
            bass = math.sin(TWO_PI * note_freq(ch[0] - 12) * t) * math.exp(-sub * 5.0) * 0.22
            lv = pad + bass + cel * 0.85
            rv = pad + bass + cel * 1.15

        elif t < t_mont:
            # Cardboard Box Comedy & Early Losses
            bpm = 124.0
            beat = t * bpm / 60.0
            bar = int(beat // 4) % 4
            sub = beat % 1.0
            step = int(beat * 2) % 16
            ch = box_chords[bar]
            bf = note_freq(ch[0] - 12)
            bass = (math.sin(TWO_PI * bf * t) + 0.34 * math.sin(TWO_PI * bf * 2.0 * t)) * math.exp(-sub * 6.5) * 0.26
            mf = note_freq(box_mel[step])
            mar = (math.sin(TWO_PI * mf * t) + 0.20 * math.sin(TWO_PI * mf * 3.0 * t)) * math.exp(-((beat * 2) % 1.0) * 8.2) * 0.22
            lv = bass + mar * 1.12
            rv = bass + mar * 0.88

        elif t < t_tourney:
            # Town House Upgrades -> Briggs Bet Swagger
            u_bet = max(0.0, min(1.0, (t - t_bet) / 1.4))
            bpm = 132.0
            beat = t * bpm / 60.0
            bar = int(beat // 4) % 4
            sub = beat % 1.0
            step = int(beat * 2) % 16
            ch = box_chords[bar] if u_bet > 0.5 else sky_chords[bar]
            bf = note_freq(ch[0] - 12)
            bass = (math.sin(TWO_PI * bf * t) + 0.36 * math.sin(TWO_PI * bf * 2.0 * t)) * math.exp(-sub * 5.2) * 0.26
            mf = note_freq(sky_mel[step] - (5 if u_bet > 0.5 else 0))
            bell = (math.sin(TWO_PI * mf * t) + 0.24 * math.sin(TWO_PI * mf * 2.0 * t)) * math.exp(-((beat * 2) % 1.0) * 6.8) * 0.23
            kick = math.sin(TWO_PI * (52.0 + 96.0 * math.exp(-sub * 32.0)) * sub) * math.exp(-sub * 18.0) * 0.24
            lv = bass + kick + bell * 0.86
            rv = bass + kick + bell * 1.14

        elif t < t_victory:
            # Interactive Sky Castle 60 FPS Showdown!
            is_p2 = t > t_drop1
            bpm = 152.0 if is_p2 else 140.0
            beat = t * bpm / 60.0
            bar = int(beat // 4) % 4
            sub = beat % 1.0
            sixteenth = (beat * 4) % 1.0
            step = int(beat * 4) % 16
            ch = hero_chords[bar]
            bf = note_freq(ch[0] - 12 + (12 if is_p2 and int(beat * 2) % 2 == 1 else 0)) * slomo_factor
            bass = (math.sin(TWO_PI * bf * t) + 0.48 * math.sin(TWO_PI * bf * 2.0 * t) + 0.24 * math.sin(TWO_PI * bf * 3.0 * t)) * math.exp(-((beat * 2) % 1.0) * 5.2) * (0.29 if is_p2 else 0.23)
            af = note_freq(hero_arp[step] + (12 if is_p2 and step % 4 == 0 else 0)) * slomo_factor
            arp = (math.sin(TWO_PI * af * t) + 0.34 * math.sin(TWO_PI * af * 2.0 * t)) * math.exp(-sixteenth * 7.2) * (0.24 if is_p2 else 0.14)
            kick = math.sin(TWO_PI * (48.0 + 112.0 * math.exp(-sub * 36.0)) * sub) * math.exp(-sub * 16.0) * 0.34 * slomo_factor
            hat = (((i * 1103515245 + 12345) & 0x7FFF) / 16384.0 - 1.0) * math.exp(-((beat + 0.5) % 1.0) * 44.0) * 0.08 * slomo_factor
            hero_lead = 0.0
            if is_p2:
                lf = note_freq(ch[3] + 12) * slomo_factor
                hero_lead = (math.sin(TWO_PI * lf * t) + 0.38 * math.sin(TWO_PI * lf * 2.0 * t)) * math.exp(-sub * 2.8) * 0.12
                if slomo_factor < 0.95:
                    hero_lead += math.sin(TWO_PI * 46.0 * t) * (1.0 - slomo_factor) * 0.44
            pan = 0.78 if (step % 2 == 0) else 1.22
            lv = bass + kick + hat + hero_lead + arp * pan
            rv = bass + kick + hat + hero_lead + arp * (2.0 - pan)

        else:
            # Royal Sky Castle Fanfare -> Comical Private Raincloud Plucks for Briggs!
            tv = t - t_victory
            fade = max(0.0, min(1.0, (dur - t) / 1.15))
            if t < t_rain:
                bpm = 138.0
                beat = tv * bpm / 60.0
                bar = int(beat // 4) % 4
                sub = beat % 1.0
                step = int(beat * 2) % 16
                ch = vic_chords[bar]
                pad = sum(math.sin(TWO_PI * note_freq(m) * t) + 0.25 * math.sin(TWO_PI * note_freq(m) * 2.0 * t) for m in ch) * 0.072
                mf = note_freq(vic_mel[step])
                glock = (math.sin(TWO_PI * mf * t) + 0.28 * math.sin(TWO_PI * mf * 2.0 * t)) * math.exp(-((beat * 2) % 1.0) * 5.0) * 0.24
                kick = math.sin(TWO_PI * (52.0 + 96.0 * math.exp(-sub * 32.0)) * sub) * math.exp(-sub * 16.0) * 0.26
                lv = (pad + glock * 0.85 + kick) * fade
                rv = (pad + glock * 1.15 + kick) * fade
            else:
                # Playful goofy sad-trombone / pizzicato drizzle under Briggs' private raincloud!
                tr = t - t_rain
                bpm = 96.0
                beat = tr * bpm / 60.0
                sub = beat % 1.0
                plk_notes = [67, 66, 65, 64, 62, 60, 58, 55]
                pf = note_freq(plk_notes[int(beat * 2) % len(plk_notes)])
                plk = math.sin(TWO_PI * pf * t) * math.exp(-((beat * 2) % 1.0) * 7.5) * 0.24
                lv = plk * 0.9 * fade
                rv = plk * 1.1 * fade

        buf[i * 2]     = max(-32767, min(32767, int(lv * 19500)))
        buf[i * 2 + 1] = max(-32767, min(32767, int(rv * 19500)))

    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(buf.tobytes())
    print(f"[OK] Synthesized Sky-Town -> Hero Funk BGM ({dur:.2f}s) -> {out_wav}")


if __name__ == "__main__":
    dur = float(sys.argv[1])
    sync = json.load(open(sys.argv[2], encoding="utf-8"))
    synth_bgm(dur, sync, sys.argv[3])
