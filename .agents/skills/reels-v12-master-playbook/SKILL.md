---
name: reels-v12-master-playbook
description: >-
  Complete end-to-end master playbook for creating, quality-checking, cloud-rendering,
  delivering, and publishing Purrfect Squad 9:16 Reels & YouTube Shorts (v12 Standard).
  Covers Double-Ledger plot-twist scripting, headless Blender 5.3.1 Cycles PBR baking,
  19-pivot v9/v12 articulated IK & zero-oval faces, 7 SwiftShader-fast GLSL VFX shaders,
  lowered-pitch Gemini 3.8 Flash TTS + Lyria/Foley -14 LUFS audio, 27-panel Gate 2 vision
  QA, 20-VM native 1080p TRUE 60 FPS cloud rendering, Android Gallery delivery, and
  3-platform sequential publishing (YouTube Shorts, Facebook Page, Instagram Reels).
  Use whenever creating a new Reel, Short, or Episode in Purrfect Squad / video-studio.
---

# Purrfect Squad `v12` Reels & YouTube Shorts Master Playbook

This playbook locks in our battle-tested end-to-end workflow (perfected through Episode 8 `projects/spinblox-trophy`) so every new Reel/Short hits Pixar-like Cycles PBR quality, buttery TRUE 60 FPS animation, cinema narration, and zero-error 3-platform publishing from Android/Termux with zero local GPU.

---

## 1. Story, Script & Compliance Standard (Before Writing Code)

1. **Always plan first & align on topic/twist** (vary at least 3 axes vs recent episodes: new world/set, new genre/tone, new twist engine, distinct runtime — never recycle templates!).
2. **Double-Ledger + Fair-Play Twist (`plottwist-screenwriter`):**
   - Lock the twist backward first (`Ledger A` surface illusion vs `Ledger B` hidden literal truth from `0:00`).
   - Plant **3 honest visual clues** (`10–20%`, `40–55%`, `70–80%`), hidden behind emotion/action — NEVER spotlight clues with text!
   - Include a **3–4 clip snappy Cold Open (`0.0s–3.4s`)** with zero twist spoilers, an exact **`0.55s–0.85s` dead silence drop (`0.000000` RMS)** right before the reveal, a **`0.35s–0.45s` pure-visual callback flash**, and a **seamless rewatch stinger**.
   - Keep language concrete and understandable even to an 11-year-old (zero techy jargon, zero clichés like *"Wait till the end!"*).
3. **Strict On-Screen Text Hygiene (`onscreen-text-hygiene`):**
   - **ZERO** text containers/neon borders, **ZERO** role labels (`MC`, `Bully`, `NPC`), **ZERO** clue/debug tags (`CLUE #1`, `PLOT TWIST`, `POV`, `ZOOM`), and **ZERO** emotion pills.
   - Only allowed on screen: container-less active-word karaoke captions, authentic diegetic world signs/plaques, and minimal board player names.
4. **Green-Icon YPP Compliance (`ypp-quality-story-compliance`):**
   - Strictly advertiser-friendly (zero graphic violence, blood/gore, profanity, or fake-footage claims).
   - Run **both** automated gates locally before cloud render:
     ```bash
     python3 .agents/skills/onscreen-text-hygiene/scripts/lint_onscreen_text.py projects/<slug>
     python3 .agents/skills/ypp-quality-story-compliance/scripts/audit_ypp_compliance.py projects/<slug> --strict
     ```

---

## 2. `v12` Visuals, Models, Rigging & GLSL VFX Standard

1. **Blender 5.3.1 Cycles PBR Hero Sets (`blender-headless-pbr-baker`):**
   - Build brand-new hero sets/props in `scripts/build_v12_<slug>_assets.py` using `scripts/blender_pbr_baker.py`:
     - `24–32` smooth lathe segments, Catmull-Rom smooth swept tubes, Bevel + `WEIGHTED_NORMAL` (never `use_auto_smooth`).
     - Cycles-bake **`1024×1024` Albedo (via Emit swap so metallic gold/chrome never bakes black!) + packed ORM (`R=AO, G=Roughness, B=Metallic`, Non-Color) + Tangent Normal + Emission** into standards-compliant `.glb` (`minY == 0.0000`).
   - Bake on GitHub Actions via `bake-blender-pbr.yml` (reuses cached `blender-linux-x64-5.3.1`, ~2–4 min).
   - **Mandatory Vision QA:** Download & inspect every **4-panel Cycles PBR QA sheet** with `read_file` before committing `.glb` files into `assets/props/`.
2. **19-Pivot Articulated Characters & 12-Principles Acting (`articulated-12-principles-rigging`):**
   - Use our `v9` 19-pivot soft-joint cast (`gary_v9`, `briggs_v9`, `tom_v9`, `pearl_v9`, `corridor_smiler_v9`) + 3D `chef_cat_v1` (keep Chef Cat cute hero scale `~0.28–0.30` beside trophies/props).
   - Drive via **`/assets/engine/v12_acting_rig.js`** (100% stateless pure `f(t)` for 20-VM determinism): `anticipationSnapSettle`, `applyLocomotionCycle` + `solve2BoneIK`, `applySecondaryInertia` (ahoge/scarf/cape), `squashStretchVolume`, `enforceFloorGuard(stageY)`, and `auditRigGrounding()`.
   - **Hidden Torso & Joint Cuts (`seamless-hidden-joints`):** Strictly **NO rubbery `SkinnedMesh`**, **ZERO visible horizontal torso cuts**, and **ZERO exposed joint balls** — use our crisp blocky `v10` cast (`gary_v10`, `briggs_v10`, `pearl_v10`, `tom_v10`: 1-piece solid blocky torso + flush-mating rigid limbs + recessed `HiddenHinge` + sculpted 3D shoes + reshaped layered hair) or `applySeamlessJointHider` on legacy `v9` GLBs, and reject any Gate 2 frame showing a torso or joint cut!
   - **Strictly ZERO Oval Mouths (`animated_faces.js`):** Always use flat-top white D-grins, inked smile/smirk/frown strokes, clenched grit-teeth, and arched inverted-D anime screams — NEVER `ctx.ellipse` or symmetric almond mouths.
3. **7 SwiftShader-Fast GLSL Shaders & IBL (`threejs-tsl-glsl-vfx`):**
   - Import from **`/assets/vfx/v12_shader_vfx.js`**:
     - `setupStudioIBL(renderer, scene, { intensity: 0.78 })` *(mandatory so baked PBR gold/marble gleams!)*
     - `applyAnimeRimLight` *(keep `intensity: 0.32–0.38` + `toneMappingExposure: 1.00` so light outfits/faces never blow out white!)*
     - `createVolumetricGodRay`, `createEnergyRibbonVFX`, `createShockwaveRingVFX`, textured dissolve shader, `createRainGlassMaterial`, and single-draw-call `createInstancedParticleField` (`dustMotes`, `embers`, `confetti`, `cashBills`, `rain`).
   - Use **`54°` vertical FOV** on 9:16 cameras so two players stand comfortably head-to-waist above live dual Spin Blox boards.
4. **Pure-Mechanics 60 FPS Spin Blox (`engine.js` + `renderer.js`):**
   - Always simulate organic gameplay from empty `20×10` boards (`simulate_matches.mjs`) using `new BlockSpinPlayer(rng)` and `p1.snapshot()`, calling `drawBlockSpinBoard(ctx, snap, simTime, { x, y, cellSize, accent, label, showNext, showGarbage })`.

---

## 3. Narration & 3-Bus Studio Audio Standard

1. **Voiceover — Lowered-Pitch Gemini 3.8 Flash TTS (`Charon`):**
   - API key lives strictly locally at `~/.gemini/config/google-tts-key.txt` (`chmod 600`) — **NEVER commit any API key to git!**
   - Send **pure transcript text ONLY** (Gemini TTS reads any prepended instructions aloud!).
   - Auto-fallback across sibling models on `HTTP 429`: `gemini-3.8-flash-tts` -> `gemini-3.8-flash-lite-tts` -> `gemini-3.1-flash-tts-preview` (all share `Charon` voice) with per-segment WAV cache.
   - Apply clean lowered cinematic narrator pitch **`0.965×` (`-3.5%`)** via FFmpeg `asetrate=48000*0.965,aresample=48000,atempo=tempo/0.965`.
   - **Always spot-check `vo-gemini.mp3` via `read_file` audio playback** before rendering video!
   - Commit compact `vo-gemini.mp3` + `vo-words.json` so CI needs zero API keys (NEVER commit `*.wav`!).
2. **3-Bus `-14 LUFS` Master Mix (`build_audio.py`):**
   - Keep BGM (`assets/audio-packs/lyria-bgm/*.mp3`) **voice-forward / lowered** (`volume=0.13–0.16` pre-duck + `sidechaincompress`) + real studio foley (`assets/audio-packs/foley-sfx/`).
   - Hard-zero the dramatic silence drop window to exact **`0.000000` RMS** (`assert drop_rms < 1e-6`).
   - Always regenerate `export/subtitles/<slug>.srt` inside `build_audio.py` so CI `merge-and-verify` succeeds cleanly (never upload `.srt` to social platforms!).

---

## 4. Mandatory Visual QA, 20-VM Render & Android Delivery

1. **Gate 2 FIRST (`mode=gate2`, `fps=60`, `glscale=1.0`):**
   - Push cleanly with explicit `git add <paths>` (NEVER `git add -A`), verify `ZERO_SECRET_VERIFIED`, and ALWAYS push via **`git -c http.version=HTTP/1.1 push origin main`**.
   - Require **`27/27 [CLEAR]`** (3× 9-panel contact sheets: `montage`, `tournament`, `details`) + **`120/120 [CLEAR]`** continuous raycaster sightline + rig-grounding + anti-ghost sweep.
   - **Download & visually inspect ALL 3 contact sheets via `read_file` at high resolution!** Fix every framing, scale, exposure, or prop catch and re-verify Gate 2 before launching 20 VMs.
2. **20-VM Native 1080p TRUE 60 FPS Master Render (`mode=video`, `fps=60`, `glscale=1.0`):**
   - Lossless PNG-pipe -> x264 `-preset slow -crf 8 -maxrate 34M -bufsize 48M -x264-params aq-mode=3:aq-strength=1.22:deblock=-1,-1` + `320k` stereo AAC (`~350–460 MB` true master quality, `65m` shard timeout).
   - If a single slow Azure VM ever times out, use **`gh run rerun <RUN_ID> --failed`** to re-render only that shard while keeping all other completed shards!
3. **8-Stream Parallel HTTP/1.1 Download & Android Gallery Delivery:**
   - Download artifact via 8 parallel HTTP/1.1 byte-range chunks into `<artifactDir>/scratch/` (NEVER `/tmp`), unzip, copy to BOTH `~/video-studio/export/shorts-9x16/<slug>.mp4` and `/storage/emulated/0/Download/Yt shorts/<slug>.mp4`.
   - Verify with `ffprobe` (`1080×1920`, `h264 / yuv420p`, `60/1 fps`, `aac 48000 Hz stereo`), broadcast Android MediaScanner via `timeout 5 am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d "file:///storage/emulated/0/Download/Yt%20shorts/<slug>.mp4"` (NEVER `termux-media-scan`), and delete scratch ZIPs.
   - **Always wait for user review/approval before uploading!**

---

## 5. 3-Platform Publishing Standard (YouTube Shorts + Facebook + Instagram Reels)

- **Zero `.srt` uploaded** anywhere.
- **Short witty title + high-search hashtags** + **1 crisp trivia comment** per platform.
- **NEVER use MCP upload tools for `> 300 MB` MP4s** (3-minute MCP timeout risks duplicates). Always run **sequential CLI uploads** via `run_command` (`NotificationTimeoutSeconds: 1200`):
  1. **YouTube Shorts (`@purrfectsquad`):** `yt-upload --file "<full_master.mp4>" --privacy public --category 20 --made-for-kids false` (explicitly sets YouTube Altered/AI Content **`containsSyntheticMedia: false` = NO** by default!) -> post 1 trivia comment via YouTube Data API v3 `commentThreads.insert`.
  2. **Facebook Page (`Purrfect Squad`, `1472873362576405`):** `fb-upload --file "<full_master.mp4>" --privacy published --comment "<trivia>"`.
  3. **Instagram Reels (`@purrfect.squadx`):** Meta rejects `> 25 Mbps` or `> 300 MB` (`error 2207076`) — first encode a sharp IG-spec HD copy in scratch (`-preset veryfast -profile:v high -level 4.2 -crf 17 -maxrate 14M -bufsize 21M -c:a aac -b:a 192k -movflags +faststart`, `~70–125 MB`), upload via `ig-upload --file "<ig_copy.mp4>" --share-to-feed true --comment "<trivia>"`, and delete the scratch copy right after!
- Log all 3 live URLs and comment IDs into `walkthrough.md`.
