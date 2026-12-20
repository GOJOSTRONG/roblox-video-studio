#!/usr/bin/env bash
set -euo pipefail

# One-command reproducible builder for Episode 1 & Episode 2 (works on Linux, macOS, Termux, or WSL)
# Usage:
#   bash scripts/build-episodes.sh ep1 stills   # Synthesize Ep1 Gary VO + render Gate 2 contact sheet
#   bash scripts/build-episodes.sh ep1 render   # Synthesize Ep1 Gary VO + render full 1080x1920 MP4
#   bash scripts/build-episodes.sh ep2 stills   # Synthesize Ep2 Chipmunk VO + render Gate 2 contact sheet
#   bash scripts/build-episodes.sh ep2 render   # Synthesize Ep2 Chipmunk VO + render full 1080x1920 MP4

STUDIO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TTS_SCRIPT="$STUDIO_DIR/.agents/skills/edge-tts-voiceover/scripts/tts_timed.py"
LINT_SCRIPT="$STUDIO_DIR/.agents/skills/onscreen-text-hygiene/scripts/lint_onscreen_text.py"

EP="${1:-}"
MODE="${2:-render}"
WORKERS="${WORKERS:-6}"

if [[ -z "$EP" ]]; then
    echo "Usage: bash scripts/build-episodes.sh <ep1|ep2> [stills|render]"
    exit 1
fi

mkdir -p "$STUDIO_DIR/export/shorts-9x16" "$STUDIO_DIR/export/subtitles"

case "$EP" in
  ep1)
    PROJ="$STUDIO_DIR/projects/million-cps-cat"
    mkdir -p "$PROJ/assets/audio" "$PROJ/qc"
    echo "[ep1] Synthesizing higher-pitch pause-accurate Gary voiceover..."
    python3 "$TTS_SCRIPT" "$PROJ/script-timed-v2.json" \
      --out-wav "$PROJ/assets/audio/vo-timed-v2.wav" \
      --out-json "$PROJ/assets/audio/vo-words-v2.json" \
      --out-srt "$STUDIO_DIR/export/subtitles/million-cps-cat-v2.srt" \
      --concurrency 4
    python3 "$LINT_SCRIPT" "$PROJ/render_3d_v2.py"
    if [[ "$MODE" == "stills" ]]; then
      python3 "$PROJ/render_3d_v2.py" --gate2-sheet "$PROJ/qc/gate2-gary-sheet.png"
    else
      python3 "$PROJ/render_3d_v2.py" --workers "$WORKERS"
    fi
    ;;
  ep2)
    PROJ="$STUDIO_DIR/projects/ep2-huss-gala"
    mkdir -p "$PROJ/assets/audio" "$PROJ/qc"
    echo "[ep2] Synthesizing chipmunk-pitched Episode 2 voiceover..."
    python3 "$TTS_SCRIPT" "$PROJ/script-timed-ep2.json" \
      --out-wav "$PROJ/assets/audio/vo-ep2-raw.wav" \
      --out-json "$PROJ/assets/audio/vo-words-ep2.json" \
      --out-srt "$STUDIO_DIR/export/subtitles/ep2-huss-gala.srt" \
      --concurrency 4
    ffmpeg -y -v error -i "$PROJ/assets/audio/vo-ep2-raw.wav" \
      -af "asetrate=48000*1.10,aresample=48000,atempo=0.909090909" \
      -c:a pcm_s16le -ar 48000 -ac 2 "$PROJ/assets/audio/vo-ep2-chipmunk.wav"
    python3 - "$PROJ" <<'EOF'
import json, wave, array, os, sys
base = os.path.join(sys.argv[1], "assets", "audio")
d = json.load(open(os.path.join(base, "vo-words-ep2.json")))
sm = {s["id"]: s for s in d["segments"]}
s0, s1 = sm["drop"]["start"], sm["drop"]["end"]
wp = os.path.join(base, "vo-ep2-chipmunk.wav")
with wave.open(wp, "rb") as wf:
    sr, ch, nf = wf.getframerate(), wf.getnchannels(), wf.getnframes()
    raw = array.array("h", wf.readframes(nf))
a, b = max(0, int(round(s0 * sr))) * ch, min(nf, int(round(s1 * sr))) * ch
for i in range(a, b):
    raw[i] = 0
with wave.open(wp, "wb") as wf:
    wf.setnchannels(ch); wf.setsampwidth(2); wf.setframerate(sr); wf.writeframes(raw.tobytes())
EOF
    python3 "$LINT_SCRIPT" "$PROJ/render_ep2_3d.py"
    if [[ "$MODE" == "stills" ]]; then
      python3 "$PROJ/render_ep2_3d.py" --gate2-sheet "$PROJ/qc/gate2-ep2-huss-sheet.png"
    else
      python3 "$PROJ/render_ep2_3d.py" --workers "$WORKERS"
    fi
    ;;
  *)
    echo "Unknown episode: $EP (use ep1 or ep2)" >&2
    exit 1
    ;;
esac
