#!/data/data/com.termux/files/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STUDIO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
CONF_FILE="$STUDIO_DIR/video-cloud.conf"
EXPECTED_FP="${VIDEO_CLOUD_FP:-<verify-from-video-cloud.conf>}"

if ! command -v ssh >/dev/null 2>&1; then
    echo "Error: ssh is not installed. Run: pkg install openssh" >&2
    exit 1
fi

if ! command -v codex >/dev/null 2>&1; then
    echo "Error: codex CLI is required ONLY for the video-cloud.conf SSH tunnel (ProxyCommand codex tcp-tunnel)." >&2
    echo "On a PC: npm install -g @openai/codex && codex login" >&2
    echo "On Termux: pkg upgrade && pkg install codex && codex login --device-auth" >&2
    exit 1
fi

if [ ! -f "$CONF_FILE" ]; then
    echo "Error: Missing $CONF_FILE" >&2
    exit 1
fi

echo "Connecting to video-cloud using: $CONF_FILE"
echo "Expected SSH host fingerprint: $EXPECTED_FP"
echo "Once connected, launch Antigravity with:"
echo "  cd /workspace"
echo "  ./agy login --no-browser"
echo "  ./agy"
echo ""

cd "$STUDIO_DIR"
exec ssh -F ./video-cloud.conf video-cloud "$@"
