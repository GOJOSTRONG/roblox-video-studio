---
name: edge-tts-voiceover
description: >-
  Generate natural neural voiceovers (MP3) and synchronized subtitles (SRT/VTT) from
  scripts using edge-tts. Use whenever creating narration, voice tracks, or spoken
  timing foundations for HyperFrames and FFmpeg video projects.
---

# Edge TTS Neural Voiceover Generation

Generate studio-clean narration into `audio/voiceover/` and aligned subtitles into `export/subtitles/` with zero API key cost.

## Quick Commands

### 1. List and Pick a Voice
```bash
./scripts/run-pipeline.sh voices en-US
./scripts/run-pipeline.sh voices en-PH
```
Recommended defaults:
- `en-US-AndrewMultilingualNeural` — Warm, clear explainer narrator
- `en-US-EmmaMultilingualNeural` — Crisp, conversational female narrator
- `en-US-AriaNeural` — Versatile energetic YouTube/Shorts narrator
- `en-US-GuyNeural` — Confident tech/demo narrator
- `en-PH-JamesNeural` / `en-PH-RosaNeural` — Natural Philippine English voices

### 2. Generate Voiceover + Subtitles from Script File
Write clean spoken text (no markdown headers, bullet symbols, or stage directions) in `projects/<slug>/script.txt`, then run:
```bash
./scripts/run-pipeline.sh vo projects/<slug>/script.txt <slug> en-US-AndrewMultilingualNeural +0%
```
This outputs:
- Audio: `audio/voiceover/<slug>.mp3`
- Subtitles: `export/subtitles/<slug>.srt`

### 3. Pause-Accurate Multi-Segment Synthesis + Word-Level Karaoke Timing (`tts_timed.py`)
For stories, plot twists, and synced word-highlight captions, use [scripts/tts_timed.py](./scripts/tts_timed.py) with a JSON segment script so every period, ellipsis, and dramatic beat gets an exact pause and `WordBoundary` timestamps:
```bash
python3 ~/.agents/skills/edge-tts-voiceover/scripts/tts_timed.py \
  projects/<slug>/script-timed.json \
  --out-wav projects/<slug>/assets/audio/vo-timed.wav \
  --out-json projects/<slug>/assets/audio/vo-words.json \
  --out-srt export/subtitles/<slug>.srt
```
- **Pitch presets:** Bright/energetic storyteller (`+14Hz` to `+18Hz` Act 1, `+6Hz` to `+10Hz` Reveal); neutral (`+0Hz` to `+4Hz`); deep thriller (`-8Hz` to `-14Hz`).
- **Pause discipline:** Comma/clause `0.20–0.30s`, period `0.35–0.50s`, cliffhanger ellipsis `0.45–0.65s`, hard pre-twist silence drop `0.60–0.75s`.

### 4. Tune Pacing and Pitch Directly
```bash
edge-tts \
  --voice en-US-AndrewMultilingualNeural \
  --rate="+8%" \
  --pitch="+0Hz" \
  --file projects/<slug>/script.txt \
  --write-media audio/voiceover/<slug>.mp3 \
  --write-subtitles export/subtitles/<slug>.srt
```
- Shorts / Reels pacing: `--rate="+8%"` to `"+12%"`
- Calm technical explainers: `--rate="+0%"` to `"+4%"`

## Script Hygiene Before Running Edge TTS

1. Strip markdown syntax (`#`, `*`, `` ` ``, `[links](url)`), timestamps, and visual cues.
2. Spell out ambiguous acronyms or write them phonetically if mispronounced (e.g., `F F mpeg` or `API`).
3. Use short sentences and explicit commas/periods to control natural breathing pauses.
4. For kinetic word-by-word captions in HyperFrames, run `whisper-transcription` on the generated `audio/voiceover/<slug>.mp3` to get exact per-word JSON timestamps.

## Validation Step

Verify the generated audio and subtitles are non-empty:
```bash
ls -lh audio/voiceover/<slug>.mp3 export/subtitles/<slug>.srt
head -n 16 export/subtitles/<slug>.srt
```
If `ffprobe` is available, check exact duration so HyperFrames scene timing matches:
```bash
ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 audio/voiceover/<slug>.mp3
```
