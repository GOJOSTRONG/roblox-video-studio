#!/data/data/com.termux/files/usr/bin/env bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STUDIO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
SLUG="${1:-million-cps-cat}"
PORT="${2:-8765}"
PROJ_DIR="$STUDIO_DIR/projects/$SLUG"

if [ ! -d "$PROJ_DIR" ]; then
    echo "Error: Project not found: $PROJ_DIR" >&2
    exit 1
fi

echo "Serving $PROJ_DIR on http://127.0.0.1:$PORT/preview-player.html"
echo "Open http://127.0.0.1:$PORT/preview-player.html in your browser (Ctrl+C to stop)."
cd "$PROJ_DIR"
exec python3 -m http.server "$PORT" --bind 127.0.0.1
