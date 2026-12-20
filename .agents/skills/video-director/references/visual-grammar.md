# Visual Direction & Motion Grammar (HyperFrames + FFmpeg)

Translate cinema techniques directly into HTML/CSS/JS (HyperFrames) and FFmpeg filters.

## 1. Cinematic Moves for Plot Twists & Storytelling

| Film Technique | Emotional Purpose | HyperFrames / FFmpeg Execution |
| :--- | :--- | :--- |
| **Slow Tension Push-In** | Escalating dread, focus, intimacy | Smooth `transform: scale(1.0 -> 1.14)` linearly over 4–8s locked to voice escalation |
| **Reveal Pull-Back (Zoom Out)** | Plot twist reframing hidden context | Start tightly cropped (`scale(1.85)` hiding outer frame), snap/ease out to `scale(1.0)` on reveal word |
| **Graphic Match Cut** | Seamless visual bridge across scenes | Keep one key object/word/circle locked at identical `(x, y)` coordinates while background transforms |
| **Clue-Callback Flash Montage** | Post-twist goosebumps ("it was right there!") | 2–3 ultra-fast (`0.35s–0.5s`) cuts back to Clues 1–3 with zoomed crop + red/accent highlight ring + camera shutter SFX |
| **Color / Palette Flip** | Instant Ledger A -> Ledger B reality shift | Pre-twist warm/neutral (`#16181D`, amber accents) -> Post-twist stark cold/crimson (`#090B10`, `#FF3B30` or `#38BDF8`) |
| **Controlled Handheld Shake** | Impact, shock, realization | Short damped micro-translate (`±4px` over `0.25s`, decaying to `0`) on the exact twist boom |
| **Hard Cut to Black / Typography Card** | Maximum verbal weight | Cut visual clutter to pure `#050507` canvas with 2–4 high-contrast words on the turn |

## 2. Visual Misdirection Rules (Hide Clues in Plain Sight)

1. **Foreground Decoy:** Put bright motion, expressive captions, or primary subject center-frame while the visual clue sits quietly in the lower third, reflection, metadata header, or background date stamp.
2. **Crop Honesty:** Show a real portion of a wider graphic/photo/clip so nothing is fabricated — then widen the frame on the reveal so the missing half changes the meaning.
3. **Typography Weight Misdirection:** On first pass, emphasize the Ledger A noun in captions; on the callback flash, highlight the overlooked Ledger B word from the exact same sentence!

## 3. Framing, Hierarchy & Composition

- **Rule of One:** Every beat has ONE unmistakable focal point. Never show a dense chart, 3 paragraphs of text, and moving B-roll simultaneously.
- **Contrast Scrim:** Whenever overlaying text on `raw-videos/` footage, apply a subtle dark gradient vignette (`linear-gradient(to top, rgba(0,0,0,0.75), transparent 55%)`) so typography pops cleanly.
- **Aspect Ratio Safe Zones:**
  - **9:16 (`1080x1920`):** Keep all key text/captions inside `y: 180px..1560px`, `x: 70px..940px` (avoids TikTok/Reels/Shorts top UI, right action icons, and bottom caption bar).
  - **16:9 (`1920x1080`):** Keep title-safe margin of `80px` horizontal, `60px` vertical.

## 4. Style-Reference Extraction Checklist

When a clip is provided in `style-reference/`:
1. Extract sample frames (`ffmpeg -i style-reference/<ref>.mp4 -vf "fps=0.5,scale=960:-1" style-reference/frames/f_%04d.jpg`).
2. Measure average shot length (seconds between cuts), font style (serif editorial vs heavy grotesque sans vs monospace), color palette (hex codes), caption placement, and transition style (hard cuts vs motion-blur whip vs zoom dissolves).
3. Document those exact specs in `projects/<slug>/director-cut.md` so HyperFrames matches the visual DNA without copying copyrighted identity/content.
