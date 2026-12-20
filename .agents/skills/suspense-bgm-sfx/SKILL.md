---
name: suspense-bgm-sfx
description: >-
  Generate, structure, and layer suspense background music, emotional act transitions,
  gacha/tension risers, hard silence drops, sub-bass plot-twist booms, eerie horror
  drones, clock ticks, and clue-callback shutter SFX for plot-twist and storytelling
  videos. Includes a deterministic Python WAV synthesizer and mixing guidelines for
  HyperFrames and FFmpeg. Use whenever a video needs suspense music, tension beds,
  or plot-twist sound design.
---

# Suspense BGM & Plot-Twist SFX

Design and generate beat-synced background music and sound effects engineered specifically for **plot-twist videos, thrillers, Roblox/anime Shorts, and mystery explainers**.

## Audio Architecture (5-Act Plot-Twist Curve)

1. **Act 1 — Cozy / Normal Bed (Ledger A):** Bright, warm harmonic bed with clear mid-range presence (`250–1200 Hz`, audible on phone speakers) sitting cleanly beneath narration (`-20` to `-24 dB` under VO).
2. **Act 2 — Tension & Riser:** Subtle pulsing low-mid bass + accelerating rhythmic ticks + upward pitch/filter sweep leading into the climax/decoy reveal.
3. **Decoy Climax / Reveal Swell:** Bright golden chord impact + shimmer burst when the surface twist hits.
4. **The Mandatory Silence Drop (`0.5s–0.8s`):** Complete hard cut of all music and risers (`-inf dB`) immediately before the true twist line.
5. **True Twist Detonation & Suspense Horror Bed (Ledger B):**
   - **Sub-Bass + Mid-Grit Boom** (layered `45Hz + 90Hz + 180Hz` + filtered impact crack so it hits hard on both headphones and phone speakers).
   - **Dissonant Suspense Drone** (dark minor/tritone pad + eerie high string harmonic `622Hz–880Hz` with slow ominous LFO swell).
   - **Sundown / Danger Clock Tick** (`1 Hz` crisp high-frequency tick).
   - **Clue-Callback Shutter / Glitch Hits** (`3x` tight transient snaps synchronized to flashback frames).

## Generate Custom Beat-Synced Suspense BGM (Zero External Dependencies)

Use the bundled deterministic Python synthesizer [scripts/generate_suspense_bgm.py](./scripts/generate_suspense_bgm.py):

```bash
python3 ~/.agents/skills/suspense-bgm-sfx/scripts/generate_suspense_bgm.py \
  --out audio/bgm/<slug>-suspense.wav \
  --duration 65.8 \
  --riser-start 26.5 \
  --decoy-hit 34.0 \
  --unease-start 41.0 \
  --silence-start 46.03 \
  --silence-end 46.63 \
  --boom-time 46.70 \
  --callbacks 60.5,61.0,61.5
```

### Custom Cue Sheet Mode
Pass a JSON cue file (`--config cues.json`) for full control over mood (`cozy_to_horror`, `pure_suspense`, `mystery_explainer`), tempo, gain, and custom hit markers. See [references/audio-cues.md](./references/audio-cues.md).

## Sourcing Alternative Real Tracks

When using HeyGen catalog or local tracks instead of procedural synthesis:
- Activate `media-use` (`npx hyperframes media-use resolve --type bgm --intent "cozy upbeat guitar transitioning to dark suspense drone" --project <dir>`).
- Place any custom downloaded royalty-free tracks in `audio/bgm/` and sound effects in `audio/sfx/`.

## HyperFrames & FFmpeg Mixing Rules

- **Volume under Voiceover:** Set `data-volume="0.32"` (or `-18` to `-22 dB` relative to normalized VO) on the suspense track; let the boom hit sit `3–6 dB` above the bed without clipping (`<= -1.5 dBTP`).
- **Transient Timing:** Align impact booms 1 frame (`~0.03s`) *after* the visual flash/cut so light arrives before sound.
- **Validation Step:** After generating any WAV, verify sample rate (`48000 Hz`), channels (`2`), duration, non-zero RMS in active sections, near-zero RMS during the silence drop, and peak amplitude `< 0.90` (`-1 dBTP`).
