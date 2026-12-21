---
name: antigravity-threejs-gha-pipeline
description: End-to-end production runbook for the Antigravity CLI + Three.js + 10-VM GitHub Actions Parallel Render Pipeline on Android/Termux. Use whenever building, auditing, cloud-rendering, downloading, or publishing 9:16 Three.js animated shorts via GitHub Actions without local GPU or Blender.
---

# Antigravity CLI + Three.js + GitHub Actions Parallel Render Method

This skill preserves the exact battle-tested production architecture developed for the **Blind Cat Summoner Prince** 3-Part YouTube Shorts trilogy, turning an Android Termux device running Antigravity CLI into a zero-GPU, 10-VM cloud 3D animation studio.

## 1. End-to-End Architecture

```
Termux (Antigravity CLI)
  ├── 1. Pure-Python 3D GLB Models (scripts/build_v4_characters_glb.py)
  ├── 2. Pure-Python Audio / Voiceover / BGM / SFX (projects/<slug>/build_audio.py)
  ├── 3. Three.js WebGL Scene + Physics + Camera Guard (projects/<slug>/webgl/)
  ├── 4. Push via HTTP/1.1 -> GitHub Actions (render-threejs-short.yml)
  │        ├── Job 1 (prepare): Gate 1A Text Hygiene + Gate 1B YPP Audit
  │        │                    + Edge TTS & -14 LUFS Mix + Gate 2 QA Sheets
  │        ├── Job 2 (render-shard x10 VMs): Parallel Puppeteer + SwiftShader
  │        │                    + FFmpeg NV12/yuv420p Shard MP4s (10x speedup!)
  │        └── Job 3 (merge-and-verify): FFmpeg concat + AAC 192k mux + ffprobe Gate
  └── 5. 8-Stream Parallel HTTP/1.1 Range Download -> /storage/emulated/0/Download/Yt shorts/
         + Android Media Scanner broadcast
```

## 2. Mandatory Quality Gates (Never Skip!)

1. **Gate 1A — On-Screen Text Hygiene (`lint_onscreen_text.py`):**
   - Automatically fails CI if `scene.js`, `index.html`, or caption scripts leak screenplay tags, role labels (`MC`, `Bully`, `NPC`), debug jargon (`POV`, `ZOOM`, `AF-LOCK`, `REACTION`), or raw phonetic hacks.
2. **Gate 1B — YPP Quality & Brand-Safety Compliance (`audit_ypp_compliance.py`):**
   - Verifies clean brand-safe vocabulary (e.g. `vanish`, `take out`, `steel`, `ambush` — zero graphic demonetization triggers), hook strength, originality, and consistent narrative arc.
3. **Gate 2 — Dual 18-Panel Visual QA + Automated Raycaster Camera-Occlusion Guard:**
   - Always run `mode=gate2` FIRST before committing 10 VMs to a full video render!
   - Render **TWO** 9-panel 3×3 contact sheets:
     - `qc/gate2-<slug>-sheet.png`: Wide/medium beat progression across every act.
     - `qc/gate2-<slug>-details.png`: Close-up hero faces, hair-to-head temples, hand grips, props, VFX, and mid-story Subscribe pop-up.
   - **Mandatory `auditCameraSightline(scene, camera, targetPos, ignoreNames)` in `scene.js`:**
     - Cast a `THREE.Raycaster` from `camera.position` to the active subject's head/chest center.
     - **Critical Three.js pitfall:** `Raycaster.intersectObjects` checks `mesh.visible` on leaf meshes ONLY — NOT ancestor groups! Always walk the parent chain (`isWorldVisible(obj)`) and ignore sky/floor/fog/particles so hidden props never trigger false positives.
     - Print `[CLEAR]` vs `[OCCLUDED by <name> at d=X.XX]` for every Gate 2 shot. **Target: `18/18 [CLEAR]` before launching full 10-VM render!**
   - Visually inspect EVERY panel of BOTH sheets with `read_file` before running `mode=video`.

## 3. Three.js + Headless Chrome (SwiftShader) Speed & Stability Rules

GitHub Actions `ubuntu-latest` VMs render WebGL on CPU via SwiftShader. Follow these rules so 10 VMs finish a 90–105s 1080×1920 @ 30 FPS short in **~10–13 minutes total**:

- **Two-Layer Canvas Compositing (`glscale=0.67`):**
  - Render WebGL 3D at `0.67×` (`720×1280` internal) while rendering container-less karaoke captions & crisp 2D Subscribe pill overlay at native **`1080×1920`**! Cuts SwiftShader pixel fill by **2.25×** while keeping typography razor-sharp.
- **Fast Shadows (`--fastshadow`):**
  - Keep shadow map `512×512` (or `1024×1024` tight frustum around active set) with `PCFShadowMap` (`renderer.shadowMap.autoUpdate = true`), avoid high-sample post-processing passes (no heavy multi-pass bloom on SwiftShader — use additive emissive glow halos/ribbons instead!).
- **Deterministic Frame-Exact Stepping (`window.renderFrame(t)`):**
  - NEVER use `requestAnimationFrame` or wall-clock `performance.now()` inside `scene.js`!
  - Expose `window.renderFrame(t)` so `render.mjs` steps exact timestamps `t = frameIdx / fps` across all 10 parallel shards with **zero frame drift and seamless shard concatenation**.
- **Puppeteer Protocol Stability:**
  - Always launch Chrome with `protocolTimeout: 240000` (4 min) and `--use-gl=angle --use-angle=swiftshader --enable-webgl --ignore-gpu-blocklist`.
  - Stream raw PNG/JPEG frames directly into FFmpeg stdin (`-f image2pipe`) instead of writing thousands of PNGs to disk.

## 4. Pure-Python Stdlib Audio, Voiceover & Dramatic Silence Drops (Zero `numpy`!)

Termux does not ship `numpy` by default. Write `build_audio.py` using **100% Python stdlib (`math`, `wave`, `struct`, `array`, `subprocess`) + `edge-tts`**:

- **Consistent Brand Voice Pitch & Retention Cadence:**
  - Voice: `en-US-AndrewNeural` (warm storytelling cadence) with FFmpeg post-sparkle **`atempo=1.09`** (tightens dead air while preserving natural voice pitch!).
  - Capture exact word-level timestamps (`WordBoundary` -> `vo-words.json` + `.srt`) and scale timestamps by `1 / 1.09` so container-less karaoke highlights stay millisecond-locked!
- **Fast BGM/SFX Synthesis (12 kHz -> 48 kHz Upsample):**
  - Synthesize procedural suspense pads, strings, gacha risers, sub-bass plot-twist booms, *POOF!* smoke bursts, and *Hyoshigi* wood-clacks at **`12,000 Hz`** in pure Python (`array('h')`) — **4× faster than 48 kHz** — then upsample smoothly to `48,000 Hz` stereo via FFmpeg `aresample=48000` during final mix!
- **True `0.000000` RMS Dramatic Silence Drop:**
  - Before major twists or impacts, zero out ALL BGM/ambience samples cleanly for `0.35s–0.55s` (`RMS == 0.000000`), then slam back in with a sub-bass boom (`38–62 Hz`) + crisp transient SFX!
- **Master Normalization:**
  - Loudness-normalize the final stereo `48 kHz` WAV to **`-14 LUFS` / `-1.5 dBTP`** via FFmpeg `loudnorm`.

## 5. GitHub Actions Workflow Trigger & Termux Fast Delivery Playbook

### Step A — Clean Git Staging & Termux HTTP/1.1 Push
- **NEVER run `git add -A`!** Always stage explicit project/asset paths only, and **NEVER commit `*.wav` files** (large audio WAVs are regenerated inside the `prepare` CI job).
- Termux mobile networks reset HTTP/2 streams on larger pushes — ALWAYS force HTTP/1.1:
  ```bash
  git -c http.version=HTTP/1.1 push origin main
  ```

### Step B — Dispatch Gate 2 First, Then 10-VM Render
```bash
# 1. Visual QA first (~2-3 min):
gh workflow run render-threejs-short.yml \
  -f project_slug=<slug> -f mode=gate2 -f fps=30 -f glscale=0.67

# 2. After inspecting BOTH 9-panel sheets (18/18 CLEAR), run full 10-VM render (~11 min):
gh workflow run render-threejs-short.yml \
  -f project_slug=<slug> -f mode=video -f fps=30 -f glscale=0.67
```

### Step C — 8-Stream Parallel HTTP/1.1 Artifact Download (4–6× Faster Than `gh run download`!)
Single-stream `gh run download` throttles to ~70 KB/s on mobile Wi-Fi. Download the artifact ZIP using **8 parallel HTTP/1.1 byte-range streams** against the redirected Azure Blob URL (and ALWAYS use the workspace/artifact `scratch/` folder because `/tmp` is read-only on Termux!):

```bash
# 1. Get artifact ID & short-lived Azure Blob redirect URL
ART_ID=$(gh api "repos/<owner>/<repo>/actions/runs/<RUN_ID>/artifacts" \
  --jq '.artifacts[] | select(.name | endswith("-final")) | .id')
TOKEN=$(gh auth token)
BLOB_URL=$(curl -sI --http1.1 -H "Authorization: Bearer $TOKEN" \
  "https://api.github.com/repos/<owner>/<repo>/actions/artifacts/$ART_ID/zip" \
  | awk -F': ' 'tolower($1)=="location"{gsub("\r","",$2); print $2}')

# 2. Probe total bytes & download 8 parallel HTTP/1.1 range chunks
SIZE=$(curl -sI --http1.1 "$BLOB_URL" | awk -F': ' 'tolower($1)=="content-length"{gsub("\r","",$2); print $2}')
CHUNK=$(( (SIZE + 7) / 8 ))
for i in $(seq 0 7); do
  S=$(( i * CHUNK ))
  E=$(( S + CHUNK - 1 )); [ "$E" -ge "$SIZE" ] && E=$(( SIZE - 1 ))
  curl -sL --http1.1 --retry 4 -r "$S-$E" -o "$SCRATCH/part_$i" "$BLOB_URL" &
done
wait
cat "$SCRATCH"/part_{0..7} > "$SCRATCH/final.zip"
unzip -o "$SCRATCH/final.zip" -d "$SCRATCH/out"
```

### Step D — Deliver to Android Gallery (`Yt shorts`) & Trigger Media Scanner
- Copy final verified MP4 to `/storage/emulated/0/Download/Yt shorts/<slug>.mp4`.
- **NEVER use `termux-media-scan` (hangs on modern Android).** Always broadcast directly with `timeout 5`:
  ```bash
  timeout 5 am broadcast \
    -a android.intent.action.MEDIA_SCANNER_SCAN_FILE \
    -d "file:///storage/emulated/0/Download/Yt%20shorts/<slug>.mp4"
  ```
- Delete scratch ZIPs/chunks immediately after verifying `ffprobe` (`1080x1920`, `yuv420p`, `30 fps`, AAC `48000 Hz`) to keep device storage lean.
