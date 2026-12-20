---
name: ffmpeg-video-editing
description: >-
  FFmpeg and FFprobe workflows for probing raw videos, trimming, removing silence,
  reframing 16:9/9:16 aspect ratios, extracting audio for Whisper, normalizing audio
  to -14 LUFS, ducking background music, burning captions, and verifying exported MP4s.
  Use whenever inspecting, editing, muxing, transcoding, or validating video/audio files.
---

# FFmpeg Video Editing & Mastering

Use FFmpeg and FFprobe as the deterministic media backbone for `raw-videos/`, `style-reference/`, `audio/`, and `export/`.

## Golden Rules

1. **Never overwrite files inside `raw-videos/` or `style-reference/`.** Always write outputs to `projects/<slug>/` or `export/`.
2. **Always probe first** before cutting, concatenating, or scaling so frame rates, codecs, and aspect ratios match.
3. **Always deliver player-safe MP4s:** `-c:v libx264 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -movflags +faststart`.

## Core Commands

### 1. Probe Any Media File
```bash
./scripts/run-pipeline.sh probe raw-videos/clip.mp4
# Or JSON summary:
ffprobe -v quiet -print_format json -show_format -show_streams raw-videos/clip.mp4
```

### 2. Extract Clean Audio for Whisper (16kHz Mono PCM)
```bash
./scripts/run-pipeline.sh extract-audio raw-videos/clip.mp4 my-clip
```

### 3. Convert to 9:16 Vertical Short (`export/shorts-9x16/`)
```bash
./scripts/run-pipeline.sh vertical raw-videos/clip.mp4 my-short
```

### 4. Master Video + Voiceover + Optional BGM (-14 LUFS)
```bash
./scripts/run-pipeline.sh master projects/my-video/render.mp4 audio/voiceover/my-video.mp3 my-video audio/bgm/track.mp3
```

### 5. Burn Subtitles into Video
```bash
./scripts/run-pipeline.sh burn-subs export/youtube-16x9/my-video.mp4 export/subtitles/my-video.srt my-video
```

## Detailed Recipes

For silence detection/removal, multi-clip concatenation, blurred-background vertical framing, sidechain music ducking, loudness two-pass mastering, and contact-sheet visual QC, read [references/recipes.md](./references/recipes.md).

## Verification Step

After every export, verify stream integrity and loudness:
```bash
ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,pix_fmt,r_frame_rate,duration -of default=noprint_wrappers=1 export/youtube-16x9/<slug>.mp4
ffprobe -v error -select_streams a:0 -show_entries stream=codec_name,sample_rate,channels,bit_rate -of default=noprint_wrappers=1 export/youtube-16x9/<slug>.mp4
```
Confirm: `h264`, `yuv420p`, `aac`, `48000`, and non-empty audio/video durations.
