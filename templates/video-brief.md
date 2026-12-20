# Video Creative Brief

## Overview
- **Project Slug**: `YYYY-MM-DD-topic-slug`
- **Title / Hook (first 3 seconds)**:
- **Goal**: (educate / demo / explain / remake / social short)
- **Target Audience**:
- **Output Folder & Format**:
  - [ ] `export/youtube-16x9/` (`1920x1080`, 16:9, 30fps)
  - [ ] `export/shorts-9x16/` (`1080x1920`, 9:16, 30fps)
  - [ ] `export/square-1x1/` (`1080x1080`, 1:1, 30fps)
- **Target Duration**:

## Inputs
- **Raw Video(s)** (`raw-videos/`):
- **Style Reference(s)** (`style-reference/`):
- **Style Method**:
  - [ ] HyperFrames `reverse-any-video` (frame-accurate remake of style reference)
  - [ ] HyperFrames `style-sampling` (series template style)
  - [ ] Custom HTML/CSS/JS look inspired by `style-reference/`

## Engine Plan
- **Voiceover (`edge-tts`)**: Voice `en-US-AndrewMultilingualNeural` | Rate `+0%` | Output `audio/voiceover/<slug>.mp3`
- **Transcription (`whisper`)**: Model `base` / `large-v3-turbo` | Word timestamps `true` | Output `export/subtitles/<slug>.{json,srt}`
- **Composition (`hyperframes`)**: Project dir `projects/<slug>/`
- **Assembly & Mastering (`ffmpeg`)**: `-14 LUFS`, `libx264`, `yuv420p`, `+faststart`
