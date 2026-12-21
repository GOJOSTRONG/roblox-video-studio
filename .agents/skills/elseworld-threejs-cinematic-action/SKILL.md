---
name: elseworld-threejs-cinematic-action
description: >-
  Elseworld-grade 9:16 3D Roblox cinematic action production kit in Three.js
  (ref: nirckUPMQP0 & tTxl-tuug10). Covers all 4 Three.js visual pillars on CPU
  SwiftShader (procedural PBR albedo/normal/roughness/AO, ACES + 0.35x UnrealBloom
  + FogExp2 + deterministic 3D particles, GLSL dual-phase flow maps & displacement,
  PCFSoftShadow + dual-layer AO + Fresnel volumetric god rays + 2-frame B&W manga
  impact flashes), 54° vertical 9:16 framing, 40+ segment-locked snappy 0.16s-0.45s
  action cuts (zero slow-mo crawls), automated anti-ghost character collision auditing,
  100% real recorded CC0/CC-BY foley & acoustic music, locked +16%/+38Hz channel TTS
  consistency, and readable 2-4 word phrase captions.
---

# Elseworld-Grade 4-Pillar Three.js Cinematic Action Skill

Distilled from forensic frame-by-frame study of **Elseworld** (`nirckUPMQP0` & `tTxl-tuug10`) and end-to-end 10-VM GitHub Actions SwiftShader production on **`projects/carry-my-bags`**.

## 1. All 4 Three.js Rendering Pillars (Tuned for Fast CPU SwiftShader)

Run internal WebGL at `glscale=0.67` (`720×1280`, ~1.7–2.0s/frame on SwiftShader = ~13–15 min across 10 VMs) while compositing captions on a native `1080×1920` 2D canvas:

1. **Pillar 1 — Procedural PBR Sets & 3-Point Warm-vs-Cold Lighting:**
   - Generate seamless tileable **albedo (`_col`), Sobel normal (`_nrm`), roughness (`_rgh`), and baked crevice AO (`_ao`)** maps in pure Python + Pillow (`build_pbr_textures.py`) — no flat untextured boxes.
   - Always copy `geo.attributes.uv` → `geo.attributes.uv2` (`withAO(geo)`) so Three.js `MeshStandardMaterial.aoMap` actually renders!
   - Keep `hemiLight.intensity` between `0.78–1.15` under ACES tone mapping so dark outfits & faces stay readable while preserving dramatic warm-orange vs. cold-blue split contrast.
2. **Pillar 2 — Tone Mapping, Restrained Bloom, Fog & Closed-Form 3D Particles:**
   - `renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.18;`
   - `EffectComposer` + `RenderPass` + **`0.35×` `UnrealBloomPass(res*0.35, strength=0.42, radius=0.38, threshold=0.88)`** + `ShaderPass(CinematicGradeAOShader)` + `OutputPass`.
   - High bloom threshold (`0.88`) prevents glare whiteout while making portals, flames, sparks, monster cores, and camera flashes pop cleanly.
   - Use per-scene `THREE.FogExp2` (`0.012–0.025`) and 100% pure-function-of-time `f(t)` `THREE.Points` particles (rain, mud, sparks, embers, autumn leaves, ash, sunlit dust motes) for zero shard drift.
3. **Pillar 3 — Custom GLSL Dual-Phase Flow Maps & Vertex/UV Displacement (`shaders.js`):**
   - **Dual-Phase Flow-Map Advection:** Sample noise twice at offset phases (`ph0 = fract(uTime*s)`, `ph1 = fract(uTime*s + 0.5)`, `blend = abs(2*ph0 - 1)`) for seamless infinite portal swirls (`DungeonGateFlowShader`) and pond/puddle ripples (`WaterPondFlowShader`). Keep portal `uIntensity <= 0.90` so vortex texture details never clip pure white.
   - **Ink-Swirl Light Tunnel (`InkMountainPortalShader`):** Radial speed tunnel morphing via domain-warped FBM into layered ink mountain silhouettes.
   - **Glitch System Window (`GlitchSystemWindowShader`):** Scanline UV tear + chromatic RGB split + red error strobe synced to tap pulses.
   - **Flame Aura (`FlameAuraFlowShader`):** Periodic cylindrical coordinates `(cos(ang), sin(ang))` (zero back-seam!) + upward heat-wave vertex displacement.
   - **Vertex Cloth Wind (`applyClothWind`):** `onBeforeCompile` vertex hook fluttering coat hems, martial robe skirts, capes, and war banners.
4. **Pillar 4 — Soft Shadows, Dual-Layer AO, Volumetric God Rays & 2-Frame Impact Flashes:**
   - `PCFSoftShadowMap` (`512×512` tight moving shadow frustum) + grounded soft radial contact-shadow discs under every character's feet.
   - **Dual-Layer AO:** Baked texture `aoMap` + fast 4-tap screen-space luminance cavity darkening in `CinematicGradeAOShader` (zero 64-tap SSAO lag on SwiftShader).
   - **Fresnel-Softened Volumetric God Rays (`createGodRayMaterial`):** Fade beam edges by `pow(abs(dot(vNormalV, vViewDir)), 1.75)` + animated dust-mote turbulence so light shafts never look like hard cones.
   - **Elseworld 2-Frame Manga Impact Flash:** Set `uImpactFlash = 1.0` for exactly `0.075s` (2 frames @ 30 FPS) on major climactic hits (blade shatter, one-strike punch) to render high-contrast B&W radial speed-line frames.

## 2. 9:16 Camera Grammar & Fast-Action Segment-Locked Editing (Zero Slow-Mo!)

- **Mandatory 54° Vertical FOV:** `new THREE.PerspectiveCamera(54, 1080/1920, 0.1, 160)` (~32° horizontal). Never use `42°` at `d=4` — full Roblox characters (`3.0` wide × `5.3` tall) need `d = 6.5–14` for balanced medium/wide Elseworld framing.
- **Zero 10-Second Slow-Mo Crawls:**
  - Never spread a throw, punch, kneel, shove, or blade swing across an entire scene (`lerp(a, b, u)`).
  - Execute physical actions in **snappy real durations (`0.16s–0.45s`)** via `snap(t, t0, dur)` with anticipation → impact → damped recoil/camera shake → deliberate emotional hold/pause!
  - Use brisk synchronized walk/sprint strides (`applyWalkStride` at `9–14 rad/s` + `Math.abs(sin) * 0.14` hip bounce).
- **1-to-1 Segment-Locked Cuts:** Split `script-timed.json` into granular story-beat segment IDs (`s04_find`, `s04_sleep`, `s05_slam`, `s06_wake`, `s12_rise`, `s13_hit`, `s14_briggs`, etc.) and trigger every camera cut, action, and SFX directly off `SEG_MAP[id].start / .end` so visuals and narration are always locked to the millisecond.
- **Expressive Mid-Scene Acting:** Include **`hero_closed.png`** (peaceful sleeping eyes / snap-open awakening) and **`hero_flinch.png`** (`> <` impact wince) alongside tired/stoic/shock/grit/calm/smirk faces, swapping faces on impact & reaction beats.

## 3. Zero Ghost Clipping & Automated Collision Guard

- Keep all interacting characters solidly separated (`>= 2.0` units center-to-center; retreating crowds in wide `x = ±4.8` side lanes) and anchor handheld props (blades, packs, phones) directly to hand trajectories.
- Enforce **both** sightline clearance AND pairwise character separation inside `window.auditCameraSightline(t)`:
  - Reject any frame where two visible characters have `Math.hypot(dx, dz) < 1.85` (`GHOST_OVERLAP(charA+charB)`).
  - Target **`27/27 [CLEAR]`** across 3× 9-panel Gate 2 sheets covering every action beat, pause, impact flash, and close-up before launching 10 VMs.

## 4. Real Recorded Foley SFX, Acoustic Music & Locked Channel Voice

- **Zero Synthetic Python Beep/Noise SFX:**
  - Fetch real CC0 / Public Domain / CC-BY foley & acoustic/orchestral music via **Wikimedia Commons MediaWiki API** (`intitle:/\.(ogg|wav|mp3|flac)$/i`, filtering out spoken Wikipedia/dictionary files, **auditing every matched filename** to purge off-topic hits!) + local studio `sfx-kit` + bundled MP3 impacts/risers/pings.
  - Commit vetted lightweight `.mp3` assets inside `projects/<slug>/assets/{sfx,bgm}/` + clean `CREDITS.md` (NEVER commit `*.wav`).
  - Mix via FFmpeg `filter_complex` with `sidechaincompress` ducking under narration, normalize to **`-14 LUFS` / `-1.5 dBTP`**, and hard-zero dramatic silence drops to exact **`0.000000` RMS**.
- **Locked Consistent Channel Voice:**
  - Keep `voice: "en-US-AndrewMultilingualNeural"` with **ONE constant `"rate": "+16%"` and `"pitch": "+38Hz"`** across EVERY segment (never omit `pitch` or bounce `rate` erratically between segments!) + exact channel sparkle `asetrate=48000*1.09,aresample=48000,atempo=0.91743119`.
- **Readable Phrase Captions:**
  - Group word timestamps into natural **2–4 word phrases** held `1.2s–2.2s` minimum at `y = 1485`, auto-scaled with `>= 84px` left/right margins, highlighting key dialogue quotes in warm gold (`#ffd858`).
