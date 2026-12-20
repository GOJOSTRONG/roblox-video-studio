#!/data/data/com.termux/files/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STUDIO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

echo "=== Video Studio Doctor ==="
echo "Workspace: $STUDIO_DIR"
echo ""

echo "1. Required Folders:"
for dir in raw-videos style-reference export export/youtube-16x9 export/shorts-9x16 export/square-1x1 export/subtitles audio/voiceover audio/bgm audio/sfx projects .agents/skills; do
    if [ -d "$STUDIO_DIR/$dir" ]; then
        printf "  [ok]   %s/\n" "$dir"
    else
        printf "  [MISS] %s/\n" "$dir"
    fi
done

echo ""
echo "2. Video Engines (HyperFrames, FFmpeg, Whisper, Edge TTS):"
check_engine() {
    local label="$1"
    local cmd="$2"
    local detail="${3:-}"
    if command -v "$cmd" >/dev/null 2>&1; then
        printf "  [ok]   %-14s %s\n" "$label" "$(command -v "$cmd")"
    else
        printf "  [info] %-14s not on PATH locally %s\n" "$label" "$detail"
    fi
}

check_engine "HyperFrames" "hyperframes" "(run via 'npx hyperframes' on Node >= 22.19 + Chromium, e.g. video-cloud)"
check_engine "Node.js" "node" "(needed for HyperFrames CLI)"
check_engine "FFmpeg" "ffmpeg" "(install on Linux/video-cloud or after 'pkg upgrade && pkg install ffmpeg')"
check_engine "FFprobe" "ffprobe" "(bundled with ffmpeg)"
check_engine "Whisper" "whisper" "(or faster-whisper / whisper-cli on video-cloud)"
check_engine "Edge TTS" "edge-tts" "(pip install edge-tts)"
check_engine "Python 3" "python3" ""

if command -v edge-tts >/dev/null 2>&1; then
    echo "         edge-tts version: $(edge-tts --version 2>&1 | head -n 1 || true)"
fi
if command -v ffmpeg >/dev/null 2>&1; then
    echo "         ffmpeg version:   $(ffmpeg -version 2>&1 | head -n 1 || true)"
fi
if command -v node >/dev/null 2>&1; then
    NODE_VER="$(node -v 2>&1 || true)"
    echo "         node status:      $NODE_VER"
fi

echo ""
echo "3. Installed Skills ($STUDIO_DIR/.agents/skills):"
if [ -d "$STUDIO_DIR/.agents/skills" ]; then
    for d in "$STUDIO_DIR/.agents/skills"/*; do
        if [ -f "$d/SKILL.md" ]; then
            echo "  [ok] $(basename "$d")"
        fi
    done
else
    echo "  [MISS] .agents/skills not found"
fi

echo ""
echo "4. Optional Cloud SSH Profile (video-cloud.conf):"
if [ -f "$STUDIO_DIR/video-cloud.conf" ]; then
    echo "  [ok] Found: $STUDIO_DIR/video-cloud.conf"
    if command -v codex >/dev/null 2>&1; then
        echo "  [ok] codex CLI found (needed ONLY for video-cloud.conf SSH tunnel)"
    else
        echo "  [info] codex CLI not installed locally (NOT needed for local video engines; only needed if opening video-cloud.conf SSH tunnel)"
    fi
else
    echo "  [info] No video-cloud.conf in workspace"
fi

echo ""
echo "5. Local Storage:"
df -h "$STUDIO_DIR" | sed 's/^/  /'
