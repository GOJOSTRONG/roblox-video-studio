---
name: karaoke-captions
description: >-
  Container-less, oversized, bold display subtitles with millisecond-synced active-word
  color highlights and pop animation driven by Edge TTS WordBoundary or Whisper word
  timestamps. Use whenever rendering TikTok, Reels, YouTube Shorts, or Roblox storytelling
  captions without dark background boxes.
---

# Big Color-Highlight Karaoke Captions (No Container)

Render high-retention viral subtitles with **zero dark background container/box** — relying on **oversized bold display typography, heavy black outline + drop shadow, and vivid active-word color highlight** synced directly to spoken word timestamps.

## Design Rules

1. **Zero Container / Zero Box:** Never draw a dark card, pill, or semi-transparent box behind subtitles. Keep the 3D scene/artwork completely open and unobstructed!
2. **Oversized Bold Display Font:** Use chunky, ultra-legible display typography (`~/video-studio/assets/fonts/LilitaOne-Regular.ttf`, falling back to `Roboto-Black.ttf` / `DroidSans-Bold.ttf`):
   - At `1080×1920` (9:16): `64–74 px` font size, `8 px` black stroke, `+4px / +7px` solid black drop shadow.
   - At `720×1280` (scaled to 1080p): `44–50 px` font size, `6 px` black stroke, `+3px / +5px` solid black drop shadow.
3. **Punchy Word Chunking (3–4 Words Per Screen):**
   - Split each spoken segment cleanly into short **3–4 word chunks** (or 1–2 words on dramatic punches like `"AND SMILED."` / `"BEFORE SUNDOWN."`).
   - Never cross a sentence/segment boundary inside one caption chunk so pauses stay crisp and clean (blank screen during hard silence drops!).
   - Clean TTS phonetic spelling for display (`C.P.S.` -> `CPS`).
4. **Active-Word Color Highlight + Pop:**
   - **Inactive words:** Crisp pure white `#FFFFFF` (with thick black outline + shadow so it reads effortlessly over both bright sunny grass and dark horror voids).
   - **Active spoken word:** Switches instantaneously to high-contrast highlight color + subtle vertical lift (`-4 px`) and pop scale (`1.12x`):
     - Normal / Cozy / Hype beats: **Vibrant Roblox Gold `#FFE033`** (or **Electric Cyan `#38BDF8`** on special numbers/CPS)
     - Horror / Plot-Twist beats: **Neon Crimson `#FF3347`** (with bright **Ice White `#FFFFFF`** inactive text)
5. **Safe Zone Placement (9:16):** Center vertically around `72–78%` of frame height (`y ≈ 940–1020` at 720×1280, `1410–1530` at 1080×1920), keeping `>= 10%` horizontal margin on left/right so Shorts/Reels/TikTok UI never clips letters.

## Reusable Python Module

Import [scripts/karaoke_renderer.py](./scripts/karaoke_renderer.py) into any Pillow/FFmpeg renderer:

```python
from karaoke_renderer import build_karaoke_chunks, draw_karaoke_captions

chunks = build_karaoke_chunks(vo_words_json["words"], max_words=4, max_chars=22)
draw_karaoke_captions(frame_rgba, t, chunks, font_path=".../LilitaOne-Regular.ttf")
```

## Verification Step

Spot-check frames on both bright sunny backgrounds and dark horror backgrounds to confirm:
- Zero rectangular container or dark box behind text.
- The active word highlights in vivid color right when spoken.
- Thick black outline + drop shadow keeps every letter 100% readable against bright white/gold beams and dark crimson voids.
- Captions vanish completely during hard silence drop windows.
