# Roblox "In This Town" 3D Video Studio (`Purrfect Harvest` / Mayor Gary Series)

A self-contained vertical **9:16 (`1080×1920`)** 3D Roblox storytelling studio powered by **Python (Pillow 3D engine)**, **FFmpeg**, **Edge TTS** (word-synced neural voiceovers), **HyperFrames**, **Whisper**, and **22 custom & community AI production skills** — zero paid APIs required, runs locally on Linux, macOS, WSL, or Android Termux.

---

## Episodes Included

### Episode 1 — *In This Town, Your Cat's CPS Decides Your Rank* (`projects/million-cps-cat/`)
- **Star:** Gary (sandy-blonde anime hair, curved white over-ear headphones, checkered cardigan) + Briggs + Chloe + Mayor Sterling
- **Twist:** Rich kid Briggs buys a `50,000G` Rare Egg (capped at `10,000 CPS`), while Gary's muddy `1G` Common Egg hits the uncapped `1-in-1-trillion` Cosmic Roll (`1,000,000 CPS` Cosmic Galaxy Kitten) — and exhausted Mayor Sterling crowns Gary and retires on the spot!
- **Key Files:**
  - Script & Director Cut: `projects/million-cps-cat/script-master-v2.md`, `script-timed-v2.json`, `director-cut-v2.md`
  - 3D Renderer: `projects/million-cps-cat/render_3d_v2.py`
  - Subtitles: `export/subtitles/million-cps-cat-v2.srt`
  - Pre-Render & MP4 QA Sheets: `projects/million-cps-cat/qc/gate2-gary-sheet.png`, `closeup-hair-ears.png`, `final-gary-mp4-verify.png`

### Episode 2 — *In This Town, Everybody Parties Except Me — HUSS! HUSS! HUSS!* (`projects/ep2-huss-gala/`)
- **Premise:** Cat Gala Night viral *"Huss! Huss! Huss!"* sequel with chipmunk-pitched voiceover (`+38Hz–+50Hz` + `1.10x` sparkle). Everyone laughs at Mayor Gary speed-wrapping tuna feasts in his spotlight barn until midnight hits and his `1,000,000 CPS` Cosmic Cat summons `2,500` stray cats onto Briggs's VIP stage!
- **Key Files:**
  - Script & Timed JSON: `projects/ep2-huss-gala/script-master.md`, `script-timed-ep2.json`, `script-tts.txt`
  - 3D Renderer: `projects/ep2-huss-gala/render_ep2_3d.py`
  - Subtitles: `export/subtitles/ep2-huss-gala.srt`
  - Pre-Render & MP4 QA Sheets: `projects/ep2-huss-gala/qc/gate2-ep2-huss-sheet.png`, `final-ep2-mp4-verify.png`

---

## Quick Start (Reproduce Either Episode Anywhere)

### 1. Install Prerequisites
- **Python 3.10+** and **FFmpeg / FFprobe** (`apt install ffmpeg` / `brew install ffmpeg` / `pkg install ffmpeg`)
- Install Python packages:
  ```bash
  pip install -r requirements.txt
  ```

### 2. Render Gate 2 Pre-Render Stills or Full `1080×1920` MP4
Large rendered `.mp4` and `.wav` files are excluded from Git to keep the repository fast and lightweight — regenerate everything in one command:

```bash
# Episode 1 (Mayor Gary — 1,000,000 CPS Cosmic Cat)
bash scripts/build-episodes.sh ep1 stills   # Generates voiceover + 9-frame Gate 2 contact sheet
bash scripts/build-episodes.sh ep1 render   # Mixes BGM/SFX (-14 LUFS) + renders export/shorts-9x16/million-cps-cat.mp4

# Episode 2 (Cat Gala Night — HUSS! HUSS! HUSS! Chipmunk Pitch)
bash scripts/build-episodes.sh ep2 stills   # Generates chipmunk VO + 9-frame Gate 2 contact sheet
bash scripts/build-episodes.sh ep2 render   # Mixes 3-beat HUSS SFX + renders export/shorts-9x16/ep2-huss-gala.mp4
```

*(Optionally set `WORKERS=4` or `WORKERS=8` to match your CPU core count.)*

---

## Repository Layout

```text
.
├── .agents/skills/               # All 22 installed AI skills + real PBR textures, photo trees & studio SFX WAV kit
├── assets/fonts/                 # Display caption font (LilitaOne-Regular.ttf)
├── projects/
│   ├── million-cps-cat/          # Episode 1 scripts, sprites, 3D renderer & QA contact sheets
│   └── ep2-huss-gala/            # Episode 2 scripts, 3D Gala renderer & QA contact sheets
├── style-reference/
│   └── VIDEO_ASSETS_REFERRENCES/ # Original Purrfect Harvest MC & Cat reference artwork
├── export/
│   ├── shorts-9x16/              # Output folder for rendered 1080x1920 vertical MP4s
│   └── subtitles/                # Synced .srt subtitle tracks for Episode 1 & Episode 2
├── scripts/
│   ├── build-episodes.sh         # One-command TTS + Gate 2 stills + full MP4 builder
│   ├── doctor.sh                 # Environment health check (FFmpeg, Python, Node, Edge TTS)
│   └── run-pipeline.sh           # General FFmpeg / Whisper / Edge TTS helper CLI
├── templates/                    # Reusable video brief & storyboard templates
├── GEMINI.md                     # Agent workspace instructions (2-Gate QA + text hygiene rules)
├── requirements.txt              # Python dependencies (Pillow, edge-tts)
└── video-studio.config.json      # Workspace folder & engine defaults
```

## Included AI Skills (`.agents/skills/`)

- **Storytelling, Directing & 3D Production (10):** `plottwist-screenwriter`, `video-director`, `roblox-shorts-skill-suite`, `roblox-in-this-town`, `onscreen-text-hygiene`, `3d-scene-architect`, `intelligent-3d-backgrounds`, `roblox-3d-graphics-sfx`, `karaoke-captions`, `suspense-bgm-sfx`
- **HyperFrames (`heygen-com/hyperframes`, 7):** `hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `reverse-any-video`, `style-sampling`, `slideshow`
- **Core Video Engine Utilities (5):** `video-engine-pipeline`, `ffmpeg-video-editing`, `whisper-transcription`, `edge-tts-voiceover`, `video-cloud-workspace`
