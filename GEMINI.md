# Video Studio Workspace Rules

This workspace (`~/video-studio`) is configured for **HyperFrames**, **FFmpeg**, **Whisper**, and **Edge TTS** with standardized folders for **raw videos**, **style references**, and **exports**.

## Canonical Folders

- `raw-videos/` — Original camera footage, screen recordings, B-roll, and talking-head clips (treat as read-only inputs; never overwrite originals).
- `style-reference/` — Reference videos, screenshots, pacing breakdowns, and style notes used by HyperFrames (`reverse-any-video`, `style-sampling`, and look analysis).
- `export/` — Final rendered deliverables:
  - `export/youtube-16x9/` (`1920x1080`, 16:9)
  - `export/shorts-9x16/` (`1080x1920`, 9:16)
  - `export/square-1x1/` (`1080x1080`, 1:1)
  - `export/subtitles/` (`.srt`, `.vtt`, word-level `.json`)
- `audio/` — Generated/imported `voiceover/`, `bgm/`, and `sfx/`.
- `projects/<slug>/` — Active HyperFrames/FFmpeg composition projects (`brief.md`, `script.md`, `storyboard.md`, HTML/CSS/JS scenes, build scripts).

## Video Engine Roles

1. **Edge TTS (`edge-tts`)** — Generate neural voiceovers (`.mp3`/`.wav`) and initial `.srt`/`.vtt` subtitles from `script.md` into `audio/voiceover/`.
2. **Whisper (`whisper` / `faster-whisper`)** — Transcribe `raw-videos/` or `audio/voiceover/` with word-level timestamps (`--word_timestamps True`) into `export/subtitles/` for exact caption sync and rough-cut editing.
3. **HyperFrames (`npx hyperframes`)** — Build HTML/CSS/JS video compositions, kinetic captions, style-referenced remakes, and deterministic headless-browser renders.
4. **FFmpeg / FFprobe (`ffmpeg`, `ffprobe`)** — Inspect media, trim/cut silence, scale/reframe aspect ratios, mix & loudness-normalize audio (`-14 LUFS`, `-1.5 dBTP`), burn subtitles, and verify final MP4 specs (`libx264`, `yuv420p`, `aac 192k 48kHz`, `+faststart`).

## Quality Gate (Mandatory Before Exporting)

- Verify every output in `export/` with `ffprobe` (duration, resolution, FPS, `yuv420p`, audio stream present, non-zero size).
- For 9:16 Shorts/Reels/TikTok, keep captions and HUD elements inside safe zones (top >= 150px, bottom >= 320px, right >= 120px).
- Never mutate originals inside `raw-videos/` or `style-reference/`.

## Skills

Load the relevant skill from `.agents/skills/` before running creative or engine workflows:
- `plottwist-screenwriter` — Double-ledger plot-twist scripting, hooks, 3-clue fair play, and spoken TTS scripts
- `ypp-quality-story-compliance` — YouTube Terms & YPP monetization compliance (Inauthentic Content prevention, Synthetic disclosure rules, Green-Icon brand safety, "YPP Witty Moves" craft, and `audit_ypp_compliance.py` CI gate)
- `video-director` — Creative treatment, visual misdirection, pacing, camera/motion grammar, silence drops, and rough-cut screening
- `onscreen-text-hygiene` — Prevents leaking clue spoilers, prompt/role jargon (`MC`, `Bully`, `POV`, `ZOOM`), emotion labels, or TTS cues onto video frames
- `3d-scene-architect` — Intelligent 3D staging, camera choreography, 3-point lighting, distance fog, and deterministic animation (Three.js/HyperFrames & Python 3D)
- `intelligent-3d-backgrounds` — Multi-layered 3D parallax worlds, sky domes, volumetric light beams, seamless horizon fog, and mood-morphing presets
- `suspense-bgm-sfx` — Procedural suspense BGM synthesis, silence drops, horror booms, risers, and plot-twist SFX mixing
- `roblox-3d-graphics-sfx` — Official Roblox Studio PBR materials, Lighting/Bloom/ColorCorrection/SunRays VFX, R6 proportions, and event-synced Roblox SFX
- `roblox-shorts-skill-suite` — Installed GitHub Roblox Shorts suite (`script.md`, `look.md`, `api.md`, `examples.md`, real PBR textures, photo trees, studio SFX kit, 2-Gate QA workflow)
- `roblox-in-this-town` — Viral Roblox "In This Town" story structure, directing toolbox, and pitfall reference library
- `karaoke-captions` — Container-less big bold display subtitles with millisecond-synced active-word color highlights
- `video-engine-pipeline` — End-to-end orchestration across all 4 engines + folders
- `hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `reverse-any-video`, `style-sampling`, `slideshow` — Official HyperFrames agent skills
- `ffmpeg-video-editing` — FFmpeg/FFprobe recipes & helper scripts
- `whisper-transcription` — Whisper word-level transcription & rough-cut timing
- `edge-tts-voiceover` — Edge TTS neural voiceover & subtitle generation
- `video-cloud-workspace` — Optional `video-cloud` SSH/sync runbook
- **v12 Flagship Reels / Shorts Suite (4):**
  - `reels-v12-master-playbook` — Complete end-to-end Purrfect Squad 9:16 Reels/Shorts creation, QA, 20-VM 60 FPS render, delivery, and 3-platform publishing playbook (default standard for all new episodes!)
  - `blender-headless-pbr-baker` — Headless Blender 5.3.1 Cycles `1024×1024` Albedo + packed ORM + Normal PBR baking on GitHub Actions (`bake-blender-pbr.yml` + `scripts/blender_pbr_baker.py`)
  - `articulated-12-principles-rigging` — 19-pivot `v9`/`v12` soft-joint rigging, 2-bone IK, anticipation/overshoot/settle springs, secondary inertia & floor grounding (`assets/engine/v12_acting_rig.js`)
  - `threejs-tsl-glsl-vfx` — `RoomEnvironment` IBL, Fresnel anime rim glow, rain glass, volumetric god-rays, shockwaves, dual-phase energy ribbons, dissolve shaders & single-draw-call `InstancedMesh` particles (`assets/vfx/v12_shader_vfx.js`)
- **Upgraded 3D Character, Face, Acting, Lighting & Voice Suite (5):** `roblox-character-rig-sculptor`, `modular-2d-face-lipsync`, `cartoon-acting-motion-principles`, `stylized-lighting-compositor`, `expressive-voice-director`
- **Blender 5.x 3D Production Suite (11):** `blender-director`, `blender-modeler`, `rigging`, `animation`, `materials`, `uv-workflow`, `voxel-style`, `blender-lpm-skill`, `blender-roblox-pipeline`, `asset-optimization`, `export-pipeline`
