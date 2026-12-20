# Director's Treatment & Shot Sheet

- **Project Slug:** `YYYY-MM-DD-topic-slug`
- **Style Reference (`style-reference/`):**
- **Aspect Ratio & FPS:** `1080x1920 @ 30fps` / `1920x1080 @ 30fps`
- **Pre-Twist Palette (Ledger A):** Base `#______` | Surface `#______` | Accent `#______`
- **Post-Twist Palette (Ledger B):** Base `#______` | Surface `#______` | Accent `#______`
- **TTS Performance Split:**
  - Act 1 (`--rate="+6%"`) | Act 2 (`--rate="+10%"`) | Twist Reveal (`--rate="-4%"`, preceded by `0.6s` silence)

## Shot-by-Shot Direction

| Beat | Whisper Time | Visual Source (`raw-videos/` / HyperFrames) | Camera / Motion Grammar | On-Screen Text / Safe Zone | Audio (VO / BGM / SFX) | Clue Visibility |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 01 Hook | 0.0–3.0s | | Fast establishing motion | 3–5 word hook | Crisp VO + soft hit | — |
| 02 Setup | | | Slow push-in (`1.0 -> 1.08`) | Kinetic highlight | BGM `-24dB` | Clue 1 subtle in bg |
| 03 Escalate | | | Tighter cuts (1.5–2s) | | Tension riser | Clue 2 neutral crop |
| 04 Peak | | | Push-in (`1.0 -> 1.15`) | | Heartbeat / pulse | Clue 3 visible |
| 05 Drop | | | Hold / cut to black | None | **HARD MUTE 0.6s** | — |
| 06 Twist | | | Pull-back (`1.8 -> 1.0`) + palette flip | Stark reveal line | Slow VO + sub-boom | Reveal frame |
| 07 Callback | | | 3x `0.4s` zoom flashes to Clues 1–3 | Accent ring highlight | Shutter SFX + dark resolve | Clues 1–3 highlighted |

## Director's Screening Pass (Before Final Export)
- [ ] No flat 3s+ visual dead zones (Shorts) / 6s+ (YouTube)
- [ ] Safe zones clear (`9:16`: top 150px, bottom 320px, right 120px)
- [ ] Music cuts cleanly *before* reveal word and hits *on* reveal word
- [ ] Contact sheet inspected with zero clipped text or black glitches
