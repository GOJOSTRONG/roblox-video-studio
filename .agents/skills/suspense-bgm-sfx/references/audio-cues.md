# Suspense BGM & SFX Cue Reference

## Recommended Timing Blueprint (Short-Form Plot Twist)

| Marker | Purpose | Typical Relative Position |
| :--- | :--- | :--- |
| `0.0s` | Act 1 Cozy / Neutral Bed starts at full bar (no slow silent intro) | Start of Hook |
| `riser_start` | Subtle rhythmic pulse + rising tension sweep | Start of Escalation / Clue 2–3 |
| `decoy_hit` | Bright triumphant chord shimmer + sub thump | Decoy Reveal word |
| `unease_start` | Music detunes / fades into thin eerie ring | Trigger Lock (reaction breaks expectation) |
| `silence_start`..`silence_end` | **Absolute Silence (`0.0` amplitude)** | `0.5s–0.8s` right before True Twist |
| `boom_time` | Deep layered horror boom + dark suspense drone + 1 Hz clock | 1 frame after True Twist starts |
| `callbacks` | Crisp shutter/glitch snaps (`0.35s–0.5s` apart) | Flashback frames of Clues 1, 2, 3 |

## JSON Cue Config Example (`cues.json`)
```json
{
  "duration": 65.8,
  "sample_rate": 48000,
  "master_gain": 0.72,
  "riser_start": 26.6,
  "decoy_hit": 34.0,
  "unease_start": 41.2,
  "silence_start": 46.03,
  "silence_end": 46.63,
  "boom_time": 46.68,
  "kitten_snap": 54.9,
  "callbacks": [61.2, 61.65, 62.1]
}
```

## Phone-Speaker Audibility Checklist
- Include harmonics at `160–400 Hz` on sub-bass drops so impacts cut through small phone speakers.
- Keep horror tension drones rich in the `220–900 Hz` and `1.5–3 kHz` bands (detuned cello + dissonant bowed violin partials).
- Keep narration frequencies (`1–4 kHz`) uncluttered by keeping BGM soft during dialogue and spiking intensity on punctuation moments.
