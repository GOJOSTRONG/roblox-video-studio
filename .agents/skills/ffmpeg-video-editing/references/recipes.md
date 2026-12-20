# FFmpeg Advanced Recipes

## 1. Frame-Accurate Trim
```bash
ffmpeg -y -ss 00:00:05.000 -to 00:00:25.500 -i raw-videos/input.mp4 \
  -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p \
  -c:a aac -b:a 192k -ar 48000 -movflags +faststart \
  projects/my-video/trimmed.mp4
```

## 2. Detect Silence Intervals (for Jump-Cuts)
```bash
ffmpeg -i raw-videos/input.mp4 -af "silencedetect=noise=-32dB:d=0.45" -f null - 2>&1 | grep "silence_"
```

## 3. Blurred-Background Vertical Framing (Keep Full 16:9 Frame Inside 9:16)
```bash
ffmpeg -y -i raw-videos/landscape.mp4 \
  -filter_complex "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=25:10[bg];[0:v]scale=1080:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1" \
  -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p \
  -c:a aac -b:a 192k -ar 48000 -movflags +faststart \
  export/shorts-9x16/framed-short.mp4
```

## 4. Concatenate Clips with Matched Specs
Create `concat.txt`:
```text
file 'clip1.mp4'
file 'clip2.mp4'
```
Then run:
```bash
ffmpeg -y -f concat -safe 0 -i concat.txt -c copy projects/my-video/merged.mp4
```
*(If codecs/fps/resolutions differ, re-encode with the concat filter instead of `-c copy`.)*

## 5. Automatic BGM Ducking Under Voiceover (`sidechaincompress`)
```bash
ffmpeg -y -i projects/my-video/render.mp4 -i audio/voiceover/vo.mp3 -stream_loop -1 -i audio/bgm/music.mp3 \
  -filter_complex "\
    [1:a]loudnorm=I=-14:TP=-1.5:LRA=11,asplit=2[vo_mix][vo_sc];\
    [2:a]volume=0.25[bg_lvl];\
    [bg_lvl][vo_sc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=300[bg_ducked];\
    [vo_mix][bg_ducked]amix=inputs=2:duration=first:dropout_transition=2,alimiter=limit=0.95[aout]" \
  -map 0:v:0 -map "[aout]" \
  -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart \
  export/youtube-16x9/my-video.mp4
```

## 6. Generate Visual QC Contact Sheet (6 Keyframes)
```bash
ffmpeg -y -i export/youtube-16x9/my-video.mp4 \
  -vf "fps=1/5,scale=640:-1,tile=3x2" -frames:v 1 \
  projects/my-video/qc-contact-sheet.png
```

## 7. Extract Style-Reference Frames (1 Frame Every 2 Seconds)
```bash
mkdir -p style-reference/frames
ffmpeg -y -i style-reference/ref.mp4 -vf "fps=0.5,scale=960:-1" style-reference/frames/frame_%04d.jpg
```
