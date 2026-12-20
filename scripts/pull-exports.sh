#!/data/data/com.termux/files/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STUDIO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
CONF_FILE="$STUDIO_DIR/video-cloud.conf"
LOCAL_EXPORT="$STUDIO_DIR/export"
ANDROID_DOWNLOADS="/sdcard/Download/video-studio-export"

REMOTE_PATH="/workspace/export"
COPY_TO_DOWNLOADS=0

while [ $# -gt 0 ]; do
    case "$1" in
        --to-downloads)
            COPY_TO_DOWNLOADS=1
            shift
            ;;
        --remote)
            REMOTE_PATH="$2"
            shift 2
            ;;
        -h|--help)
            echo "Usage: ./scripts/pull-exports.sh [--remote /workspace/export] [--to-downloads]"
            exit 0
            ;;
        *)
            REMOTE_PATH="$1"
            shift
            ;;
    esac
done

if ! command -v codex >/dev/null 2>&1; then
    echo "Error: video-cloud.conf uses 'ProxyCommand codex tcp-tunnel', which requires Codex CLI." >&2
    exit 1
fi

if [ ! -f "$CONF_FILE" ]; then
    echo "Error: Missing $CONF_FILE" >&2
    exit 1
fi

mkdir -p "$LOCAL_EXPORT"
cd "$STUDIO_DIR"

echo "Pulling exports from video-cloud:$REMOTE_PATH -> $LOCAL_EXPORT ..."
ssh -F ./video-cloud.conf video-cloud \
    "if [ -d '$REMOTE_PATH' ]; then tar -czf - -C '$REMOTE_PATH' .; elif [ -f '$REMOTE_PATH' ]; then tar -czf - -C \"\$(dirname '$REMOTE_PATH')\" \"\$(basename '$REMOTE_PATH')\"; else echo 'Remote path not found: $REMOTE_PATH' >&2; exit 2; fi" | \
    tar -xzf - -C "$LOCAL_EXPORT"

echo "[ok] Pulled into $LOCAL_EXPORT"
find "$LOCAL_EXPORT" -maxdepth 2 -type f ! -name '.gitkeep' -exec ls -lh {} + 2>/dev/null || true

if [ "$COPY_TO_DOWNLOADS" -eq 1 ]; then
    mkdir -p "$ANDROID_DOWNLOADS"
    find "$LOCAL_EXPORT" -type f \( -name '*.mp4' -o -name '*.mov' -o -name '*.webm' -o -name '*.srt' -o -name '*.png' -o -name '*.jpg' \) -exec cp -f {} "$ANDROID_DOWNLOADS"/ \;
    echo "[ok] Copied media outputs to $ANDROID_DOWNLOADS"
fi
