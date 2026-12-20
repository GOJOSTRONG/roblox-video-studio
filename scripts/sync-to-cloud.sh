#!/data/data/com.termux/files/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STUDIO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
CONF_FILE="$STUDIO_DIR/video-cloud.conf"

usage() {
    cat <<'EOF'
Usage (requires Codex CLI signed in on the machine opening the SSH tunnel):
  ./scripts/sync-to-cloud.sh skills              # Sync .agents/skills -> /workspace/.agents/skills
  ./scripts/sync-to-cloud.sh raw-videos          # Sync raw-videos/ -> /workspace/raw-videos/
  ./scripts/sync-to-cloud.sh style-reference     # Sync style-reference/ -> /workspace/style-reference/
  ./scripts/sync-to-cloud.sh project <slug>      # Sync projects/<slug> -> /workspace/projects/<slug>
  ./scripts/sync-to-cloud.sh workspace           # Sync skills, scripts, templates, config & GEMINI.md -> /workspace
EOF
}

if [ $# -lt 1 ]; then
    usage
    exit 1
fi

if ! command -v codex >/dev/null 2>&1; then
    echo "Error: video-cloud.conf uses 'ProxyCommand codex tcp-tunnel', which requires Codex CLI." >&2
    echo "Local video folders/engines do NOT need Codex CLI, only SSH into video-cloud does." >&2
    exit 1
fi

if [ ! -f "$CONF_FILE" ]; then
    echo "Error: Missing $CONF_FILE" >&2
    exit 1
fi

MODE="$1"
cd "$STUDIO_DIR"

case "$MODE" in
    skills)
        tar -czf - -C "$STUDIO_DIR/.agents/skills" . | \
            ssh -F ./video-cloud.conf video-cloud \
            "mkdir -p /workspace/.agents/skills && tar -xzf - -C /workspace/.agents/skills && ls -la /workspace/.agents/skills"
        ;;
    raw-videos)
        tar -czf - -C "$STUDIO_DIR/raw-videos" . | \
            ssh -F ./video-cloud.conf video-cloud \
            "mkdir -p /workspace/raw-videos && tar -xzf - -C /workspace/raw-videos && ls -lh /workspace/raw-videos"
        ;;
    style-reference)
        tar -czf - -C "$STUDIO_DIR/style-reference" . | \
            ssh -F ./video-cloud.conf video-cloud \
            "mkdir -p /workspace/style-reference && tar -xzf - -C /workspace/style-reference && ls -lh /workspace/style-reference"
        ;;
    project)
        SLUG="${2:?Provide project slug under projects/}"
        PROJ_DIR="$STUDIO_DIR/projects/$SLUG"
        [ -d "$PROJ_DIR" ] || { echo "Error: Not found: $PROJ_DIR" >&2; exit 1; }
        tar --exclude='node_modules' --exclude='out' -czf - -C "$PROJ_DIR" . | \
            ssh -F ./video-cloud.conf video-cloud \
            "mkdir -p '/workspace/projects/$SLUG' && tar -xzf - -C '/workspace/projects/$SLUG'"
        ;;
    workspace)
        tar -czf - -C "$STUDIO_DIR" .agents/skills scripts templates video-studio.config.json GEMINI.md README.md | \
            ssh -F ./video-cloud.conf video-cloud \
            "mkdir -p /workspace/raw-videos /workspace/style-reference /workspace/export/youtube-16x9 /workspace/export/shorts-9x16 /workspace/export/square-1x1 /workspace/export/subtitles /workspace/audio/voiceover /workspace/audio/bgm /workspace/audio/sfx /workspace/projects && tar -xzf - -C /workspace && sed -i '1s|^#!/data/data/com.termux/files/usr/bin/env |#!/usr/bin/env |' /workspace/scripts/*.sh && chmod +x /workspace/scripts/*.sh && ls -la /workspace"
        ;;
    *)
        usage
        exit 1
        ;;
esac
echo "[ok] Synced '$MODE' to video-cloud:/workspace"
