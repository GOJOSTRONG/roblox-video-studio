---
name: video-director
description: >-
  Creative video director skill that transforms scripts into cinema-grade shot lists,
  visual misdirection, retention pacing, camera/motion grammar, audio/silence drops,
  and rough-cut QC for HyperFrames, FFmpeg, Whisper, and Edge TTS. Use after writing
  a script (especially plot-twist scripts) or before assembling visuals in HyperFrames
  and FFmpeg.
---

# Video Director

Translate a written script into **emotionally gripping, visually kinetic, cinema-grade direction** across `raw-videos/`, `style-reference/`, **HyperFrames**, **FFmpeg**, **Whisper**, and **Edge TTS**.

## Core Director Mandate

Never turn a script into a boring slideshow of walls of text. Direct every second with **visual intention, misdirection, contrast, rhythm, and sound**.

## Step-by-Step Directing Workflow

### Step 1: Lock the Creative Treatment (`projects/<slug>/director-cut.md`)
Before touching HTML, FFmpeg, or assets, define four pillars:
1. **Visual World & Style Reference:** Inspect any reference in `style-reference/` (palette, typography, cut speed, grain/lighting, framing). If none exists, define a deliberate 3-color palette (Base, Surface, Accent) + **Twist Shift Palette** (the visual mood change when the twist lands).
2. **Visual Misdirection Plan (for Plot Twists):**
   - For every clue from `plottwist-screenwriter`, decide **how it sits on screen honestly without giving itself away** (background prop, reflection, tiny timestamp, tight crop hiding half the scene, neutral color grade).
   - Design the **Callback Flash** (`0.3s–0.5s` zoomed/highlighted replay of Clues 1–3 right after the twist!).
3. **Pacing & Cut Budget:**
   - **Shorts / Reels / TikTok (9:16):** Visual state change every **1.5–2.5 seconds** (cut, scale push, layout shift, kinetic accent word, B-roll cut). First visual motion happens at frame 0 (`0.0s`).
   - **YouTube Landscape (16:9):** Visual beat shift every **3–6 seconds**; scene/chapter visual reset every **25–45 seconds**.
4. **Audio Arc & The Twist Silence Drop:**
   - Plan exact music energy curve, SFX punctuation, and the **mandatory 0.4s–0.8s hard silence drop** right before a major plot twist or reveal line (see [references/audio-pacing-guide.md](./references/audio-pacing-guide.md)).

### Step 2: Build the Beat-by-Beat Director's Shot Sheet
Map every script beat (and once generated, exact **Whisper word timestamps**) into `projects/<slug>/director-cut.md`:
- **Shot / Motion Grammar:** Choose deliberate cinematic moves (Establish Wide, Tension Push-In, Twist Reveal Pull-Back, Graphic Match Cut, J-Cut/L-Cut, Split-Screen Contrast) from [references/visual-grammar.md](./references/visual-grammar.md).
- **Visual Source:** Specify whether each beat pulls from `raw-videos/`, a `style-reference/` layout, a HyperFrames HTML/CSS/SVG scene, or a catalog block (`hyperframes-registry`).
- **Typography & Safe Zones:** Max 1 focal element per beat; max 4–6 words per caption burst. On 9:16, keep text strictly inside safe zones (`top >= 150px`, `bottom >= 320px`, `right >= 120px`).
- **Audio Cue:** Voice pacing (`edge-tts` rate/split), BGM level/duck/mute, and exact SFX hit timestamp.

### Step 3: Direct the Engine Execution
Hand the locked `director-cut.md` down the pipeline:
1. **Voice Direction (`edge-tts-voiceover`):** Split the script around the twist beat if you need an exact dramatic pause or a calmer/slower delivery on the reveal line (`--rate="-4%"` vs `"+8%"` during escalation).
2. **Beat-Lock Timing (`whisper-transcription`):** Run Whisper with `--word_timestamps True` so every camera push, cut, SFX hit, and reveal snap locks to the exact millisecond of the spoken anchor word.
3. **Visual Assembly (`hyperframes` / `ffmpeg-video-editing`):** Build scenes in `projects/<slug>/` honoring exact transitions, J-cuts, palette shifts, and callback flashes.

### Step 4: Director's Screening & Ruthless Cut Pass (Mandatory)
Before approving the final file in `export/`:
1. Generate a visual QC contact sheet (or inspect key frames at hook `0:01`, midpoint, pre-twist, twist reveal, and callback) using FFmpeg.
2. Audit against the **5 Director Kill-Switches**:
   - **Dead Air Check:** Any 3+ second stretch on Shorts (or 6+ sec on YouTube) with zero visual change? -> Add a push-in, cutaway, or graphic accent.
   - **Clutter Check:** Competing text, noisy background, or safe-zone overflow? -> Simplify to 1 focal subject + clear contrast scrim.
   - **Twist Timing Check:** Did the music mute cleanly *before* the reveal word and hit *on* the reveal word? -> Adjust timing to Whisper word boundary.
   - **Clue Honesty Check:** Were Clues 1–3 actually visible in the pre-twist shots so the callback feels earned? -> Verify frame presence.
   - **Opening Frame Check:** Would a silent viewer pause scrolling at `0:00.5`? -> Strengthen contrast, framing, or kinetic headline.

## Reference Playbooks
- Camera moves, HyperFrames motion grammar, color psychology, and visual misdirection: [references/visual-grammar.md](./references/visual-grammar.md)
- Audio curves, music drops, SFX design, Edge TTS pacing, and retention rhythm: [references/audio-pacing-guide.md](./references/audio-pacing-guide.md)
