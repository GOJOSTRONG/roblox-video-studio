---
name: video-engine-pipeline
description: >-
  End-to-end video production workflow orchestrating raw-videos/, style-reference/,
  and export/ across HyperFrames, FFmpeg, Whisper, and Edge TTS. Use when planning,
  building, remaking, or exporting a complete video project in this workspace.
---

# Video Engine Pipeline (HyperFrames + FFmpeg + Whisper + Edge TTS)

Orchestrate complete video creation using the workspace folder contract and four core engines.

## Folder Contract

- `raw-videos/` — Original footage, talking-head clips, screen recordings (never overwrite).
- `style-reference/` — Reference videos, screenshots, pacing/color guides for HyperFrames.
- `audio/` — Generated voiceovers (`voiceover/`), music (`bgm/`), and sound effects (`sfx/`).
- `projects/<slug>/` — Active project workspace (`brief.md`, `script.md`, `storyboard.md`, HyperFrames HTML/CSS/JS).
- `export/` — Final verified outputs:
  - `export/youtube-16x9/` (`1920x1080`)
  - `export/shorts-9x16/` (`1080x1920`)
  - `export/square-1x1/` (`1080x1080`)
  - `export/subtitles/` (`.srt`, `.vtt`, word-level `.json`)

## Choose the Right Track

### Track A: Style-Referenced Video or Remake (`style-reference/` + HyperFrames)
1. Inspect the reference in `style-reference/` (`./scripts/run-pipeline.sh probe style-reference/<ref>.mp4`).
2. Activate `reverse-any-video` (exact remake with new content) or `style-sampling` / `hyperframes` (new video adopting the style grammar).
3. Draft `projects/<slug>/brief.md` and `script.md`.
4. Generate voiceover with `edge-tts-voiceover` -> `audio/voiceover/<slug>.mp3`.
5. Run `whisper-transcription` on the voiceover if word-level kinetic captions are needed -> `export/subtitles/<slug>.json`.
6. Compose scenes in `projects/<slug>/` with HyperFrames (`hyperframes`, `hyperframes-cli`, `media-use`) and render via `npx hyperframes render`.
7. Master audio/video and run final QC with `ffmpeg-video-editing` -> `export/`.

### Track B: Raw Footage / Talking-Head Edit (`raw-videos/` + FFmpeg + Whisper + HyperFrames)
1. Probe source clips in `raw-videos/` with `ffprobe`.
2. Extract 16kHz mono WAV (`./scripts/run-pipeline.sh extract-audio raw-videos/<clip>.mp4 <slug>`).
3. Transcribe with `whisper-transcription` (`--word_timestamps True`) to locate dead air, retakes, and exact caption timing.
4. Cut/trim/clean raw footage with `ffmpeg-video-editing` into `projects/<slug>/clean-cut.mp4`.
5. Layer motion graphics, callouts, B-roll, and animated captions using `hyperframes` (or burn clean captions with FFmpeg).
6. Master to `-14 LUFS` and export to `export/youtube-16x9/` and/or `export/shorts-9x16/`.

### Track C: Script-to-Video Story / Plot-Twist Explainer (Writer + Director + All 4 Engines)
1. Use `plottwist-screenwriter` (and `templates/plottwist-script-template.md`) to build `projects/<slug>/script-master.md` (double-ledger twist + 3 clues) and clean `projects/<slug>/script-tts.txt`.
2. Use `video-director` (and `templates/director-cut-template.md`) to design visual misdirection, cut rhythm, silence drop timing, and `projects/<slug>/director-cut.md`.
3. Generate directed neural voiceover + base SRT via `edge-tts-voiceover` (`./scripts/run-pipeline.sh vo projects/<slug>/script-tts.txt <slug>` — or split pre/post twist takes with an exact FFmpeg silence drop).
4. Run Whisper on `audio/voiceover/<slug>.mp3` for exact word timestamps so cuts, SFX hits, and twist reveals lock to the millisecond.
5. Build HTML/CSS/JS scenes synced to audio timestamps in `projects/<slug>/` using `hyperframes`.
6. Render with HyperFrames, master with optional ducked BGM using FFmpeg, pass the `video-director` screening gate, and write to `export/`.

## Mandatory Final QC Gate

Before marking any video done:
1. Run `./scripts/doctor.sh` if any tool fails.
2. Run `ffprobe` on the final file in `export/` and verify:
   - Video codec `h264`, pixel format `yuv420p`, expected dimensions (`1920x1080` or `1080x1920`) and FPS.
   - Audio codec `aac`, `48000 Hz`, non-silent stream, duration matches video within `0.1s`.
3. Extract 4–6 verification frames into a contact sheet (see `ffmpeg-video-editing` recipes) to confirm no clipped text, black frames, or safe-zone violations on 9:16 exports (top 150px, bottom 320px, right 120px clear).
