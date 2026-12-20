---
name: whisper-transcription
description: >-
  Speech-to-text transcription and word-level timestamp extraction using Whisper
  (openai-whisper, faster-whisper, or whisper.cpp) on raw-videos/ and audio/voiceover/.
  Use when generating accurate SRT/VTT subtitles, word-level JSON for HyperFrames
  kinetic captions, or transcript-guided rough cuts.
---

# Whisper Transcription & Word-Level Timing

Extract accurate text and word-level timestamps into `export/subtitles/` for captions, HyperFrames timing sync, and rough-cut editing.

## Recommended Workflow

### Step 1: Extract Clean 16kHz Mono Audio (Best Accuracy on Raw Video)
If starting from a video in `raw-videos/`:
```bash
./scripts/run-pipeline.sh extract-audio raw-videos/<clip>.mp4 <slug>
```
If starting from an Edge TTS file (`audio/voiceover/<slug>.mp3`), you can transcribe it directly.

### Step 2: Run Whisper with Word Timestamps
Using the workspace helper (OpenAI `whisper` CLI):
```bash
./scripts/run-pipeline.sh transcribe audio/voiceover/<slug>.wav base en
```
Or directly:
```bash
whisper audio/voiceover/<slug>.wav \
  --model base \
  --language en \
  --word_timestamps True \
  --output_format all \
  --output_dir export/subtitles
```

### Model Selection Guide
- `tiny` / `base` — Fast drafts and clean synthetic Edge TTS voiceovers.
- `small` / `medium` — Good balance for real microphone/talking-head recordings.
- `large-v3-turbo` — Highest accuracy for accented speech, technical jargon, or noisy raw clips (use on `video-cloud`).

### If Using `faster-whisper` (Python)
```python
from faster_whisper import WhisperModel
import json

model = WhisperModel("base", compute_type="int8")
segments, info = model.transcribe("audio/voiceover/demo.wav", word_timestamps=True)
words = []
for seg in segments:
    for w in seg.words:
        words.append({"word": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3)})
with open("export/subtitles/demo-words.json", "w") as f:
    json.dump({"language": info.language, "words": words}, f, indent=2)
```

### If Using HyperFrames Built-in Transcribe Command
When inside a HyperFrames project, `npx hyperframes transcribe` also integrates Whisper/Parakeet directly with the project ledger (see the `media-use` skill).

## Validation Step

Check that all generated subtitle artifacts exist and contain valid timestamps:
```bash
ls -lh export/subtitles/<slug>.*
head -n 20 export/subtitles/<slug>.srt
```
Confirm:
- Non-empty `.srt` and `.json` outputs.
- Timestamps increase monotonically and end near the audio duration reported by `ffprobe`.
- Domain/brand names are spelled correctly (fix any misheard proper nouns in `.srt`/`.json` before rendering captions).
