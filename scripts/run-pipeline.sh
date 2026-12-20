#!/data/data/com.termux/files/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STUDIO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

usage() {
    cat <<'EOF'
Video Studio Pipeline Helper (HyperFrames + FFmpeg + Whisper + Edge TTS)

Usage:
  ./scripts/run-pipeline.sh vo <script.txt> <slug> [voice] [rate]
      Generate MP3 voiceover -> audio/voiceover/<slug>.mp3
      and SRT subtitles      -> export/subtitles/<slug>.srt

  ./scripts/run-pipeline.sh voices [filter]
      List available Edge TTS neural voices (optional grep filter, e.g. en-US or en-PH)

  ./scripts/run-pipeline.sh transcribe <input_media> [model] [lang]
      Transcribe raw video or voiceover with Whisper (word timestamps JSON + SRT + VTT)
      -> export/subtitles/

  ./scripts/run-pipeline.sh probe <video_file>
      Inspect video/audio streams, duration, fps, resolution, and pixel format via ffprobe

  ./scripts/run-pipeline.sh extract-audio <raw_video> <slug>
      Extract 16kHz mono WAV for Whisper -> audio/voiceover/<slug>.wav

  ./scripts/run-pipeline.sh vertical <input_video> <slug>
      Center-crop/scale to 1080x1920 9:16 Short -> export/shorts-9x16/<slug>.mp4

  ./scripts/run-pipeline.sh master <video_file> <voiceover_file> <slug> [bgm_file]
      Mux video + voiceover (+ optional ducked BGM) normalized to -14 LUFS
      -> export/youtube-16x9/<slug>.mp4

  ./scripts/run-pipeline.sh burn-subs <input_video> <subtitles.srt> <slug>
      Burn SRT subtitles into video -> export/youtube-16x9/<slug>-subbed.mp4

  ./scripts/run-pipeline.sh hf-render <project_dir> [output_mp4]
      Render a HyperFrames project to MP4 (default: export/youtube-16x9/<project>.mp4)
EOF
}

require_cmd() {
    if ! command -v "$1" >/dev/null 2>&1; then
        echo "Error: '$1' is not installed on this machine." >&2
        echo "Tip: Run heavy HyperFrames/FFmpeg/Whisper jobs on video-cloud or install '$1'." >&2
        exit 1
    fi
}

if [ $# -lt 1 ]; then
    usage
    exit 1
fi

CMD="$1"
shift

case "$CMD" in
    vo)
        require_cmd edge-tts
        SCRIPT_FILE="${1:?Provide script text file}"
        SLUG="${2:?Provide output slug}"
        VOICE="${3:-en-US-AndrewMultilingualNeural}"
        RATE="${4:-+0%}"
        OUT_MP3="$STUDIO_DIR/audio/voiceover/${SLUG}.mp3"
        OUT_SRT="$STUDIO_DIR/export/subtitles/${SLUG}.srt"
        mkdir -p "$(dirname "$OUT_MP3")" "$(dirname "$OUT_SRT")"
        edge-tts --voice "$VOICE" --rate="$RATE" --file "$SCRIPT_FILE" \
            --write-media "$OUT_MP3" --write-subtitles "$OUT_SRT"
        echo "[ok] Voiceover: $OUT_MP3"
        echo "[ok] Subtitles: $OUT_SRT"
        ;;
    voices)
        require_cmd edge-tts
        if [ $# -ge 1 ]; then
            edge-tts --list-voices | grep -i "$1"
        else
            edge-tts --list-voices
        fi
        ;;
    transcribe)
        require_cmd whisper
        INPUT="${1:?Provide input video/audio file}"
        MODEL="${2:-base}"
        LANG_FLAG=()
        if [ $# -ge 3 ] && [ -n "$3" ]; then
            LANG_FLAG=(--language "$3")
        fi
        OUT_DIR="$STUDIO_DIR/export/subtitles"
        mkdir -p "$OUT_DIR"
        whisper "$INPUT" --model "$MODEL" --word_timestamps True \
            --output_format all --output_dir "$OUT_DIR" "${LANG_FLAG[@]}"
        echo "[ok] Transcripts written to $OUT_DIR"
        ;;
    probe)
        require_cmd ffprobe
        INPUT="${1:?Provide media file}"
        ffprobe -v error -show_format -show_streams -of default=noprint_wrappers=1 "$INPUT"
        ;;
    extract-audio)
        require_cmd ffmpeg
        INPUT="${1:?Provide raw video file}"
        SLUG="${2:?Provide output slug}"
        OUT_WAV="$STUDIO_DIR/audio/voiceover/${SLUG}.wav"
        mkdir -p "$(dirname "$OUT_WAV")"
        ffmpeg -y -i "$INPUT" -vn -acodec pcm_s16le -ar 16000 -ac 1 "$OUT_WAV"
        echo "[ok] Extracted 16kHz mono WAV: $OUT_WAV"
        ;;
    vertical)
        require_cmd ffmpeg
        INPUT="${1:?Provide input video}"
        SLUG="${2:?Provide output slug}"
        OUT_MP4="$STUDIO_DIR/export/shorts-9x16/${SLUG}.mp4"
        mkdir -p "$(dirname "$OUT_MP4")"
        ffmpeg -y -i "$INPUT" \
            -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1" \
            -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p \
            -c:a aac -b:a 192k -ar 48000 -movflags +faststart \
            "$OUT_MP4"
        echo "[ok] Vertical 9:16 export: $OUT_MP4"
        ;;
    master)
        require_cmd ffmpeg
        VIDEO="${1:?Provide video file}"
        VO="${2:?Provide voiceover file}"
        SLUG="${3:?Provide output slug}"
        BGM="${4:-}"
        OUT_MP4="$STUDIO_DIR/export/youtube-16x9/${SLUG}.mp4"
        mkdir -p "$(dirname "$OUT_MP4")"
        if [ -n "$BGM" ]; then
            ffmpeg -y -i "$VIDEO" -i "$VO" -stream_loop -1 -i "$BGM" \
                -filter_complex "[1:a]loudnorm=I=-14:TP=-1.5:LRA=11[vo];[2:a]volume=0.14[bg];[vo][bg]amix=inputs=2:duration=first:dropout_transition=2,alimiter=limit=0.95[aout]" \
                -map 0:v:0 -map "[aout]" \
                -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p \
                -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart \
                "$OUT_MP4"
        else
            ffmpeg -y -i "$VIDEO" -i "$VO" \
                -filter_complex "[1:a]loudnorm=I=-14:TP=-1.5:LRA=11[aout]" \
                -map 0:v:0 -map "[aout]" \
                -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p \
                -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart \
                "$OUT_MP4"
        fi
        echo "[ok] Mastered export: $OUT_MP4"
        ;;
    burn-subs)
        require_cmd ffmpeg
        INPUT="${1:?Provide input video}"
        SUBS="${2:?Provide .srt file}"
        SLUG="${3:?Provide output slug}"
        OUT_MP4="$STUDIO_DIR/export/youtube-16x9/${SLUG}-subbed.mp4"
        mkdir -p "$(dirname "$OUT_MP4")"
        ffmpeg -y -i "$INPUT" \
            -vf "subtitles='${SUBS}':force_style='FontName=Arial,FontSize=20,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=2,Shadow=1,MarginV=36'" \
            -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p \
            -c:a copy -movflags +faststart \
            "$OUT_MP4"
        echo "[ok] Subtitled export: $OUT_MP4"
        ;;
    hf-render)
        require_cmd npx
        PROJ_DIR="${1:?Provide HyperFrames project directory}"
        PROJ_NAME="$(basename "$PROJ_DIR")"
        OUT_MP4="${2:-$STUDIO_DIR/export/youtube-16x9/${PROJ_NAME}.mp4}"
        mkdir -p "$(dirname "$OUT_MP4")"
        (cd "$PROJ_DIR" && npx hyperframes render --out "$OUT_MP4")
        echo "[ok] HyperFrames render: $OUT_MP4"
        ;;
    -h|--help|help)
        usage
        ;;
    *)
        echo "Unknown command: $CMD" >&2
        usage
        exit 1
        ;;
esac
