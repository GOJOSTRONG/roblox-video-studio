# Walkthrough: "Carry My Bags" (Part 1 — Full 14-Scene 3D Cinematic Short)

## Summary of What Was Built

Built and delivered **`carry-my-bags.mp4`** (`2m 36.0s`, `1080×1920`, `30 FPS`, H.264 `yuv420p`, `48 kHz` AAC `-14 LUFS`) — a complete 14-scene Elseworld-grade 3D Roblox-style cinematic short applying every lesson extracted from [nirckUPMQP0](https://www.youtube.com/shorts/nirckUPMQP0) and [tTxl-tuug10](https://www.youtube.com/shorts/tTxl-tuug10) plus all **4 Three.js rendering pillars** and **100% real recorded foley SFX & acoustic music**.

### Key Technical Upgrades Shipped
1. **Procedural PBR Architectural Sets & Bold-Ink Faces** ([build_pbr_textures.py](file:///data/data/com.termux/files/home/video-studio/projects/carry-my-bags/build_pbr_textures.py), [sets.js](file:///data/data/com.termux/files/home/video-studio/projects/carry-my-bags/webgl/sets.js)):
   - Generated **12 seamless PBR texture sets (48 maps: albedo, Sobel normal, roughness, and baked crevice AO)** covering mossy dungeon stone, wet specular mud puddles, damp cave rock, clinical office terrazzo, rainy brick, carved mahogany, cream-gold noble silk, courtyard flagstones, red pillar lacquer, scalloped ceramic roof tiles, mountain granite, and cracked city asphalt.
   - Generated **12 bold-ink Elseworld character expressions** + 3 clean iconographic decals (ranking screens, crimson locked system window, unpaid bills).
2. **Custom Ground-Verified 3D Cast & Articulated Props** ([build_cast_and_props_glb.py](file:///data/data/com.termux/files/home/video-studio/projects/carry-my-bags/build_cast_and_props_glb.py)):
   - Built **9 character GLBs** (`soleMinY == ±0.0000` verified on all 9) including both hero outfits (`hero_hunter.glb` torn weathered gray jacket & `hero_martial.glb` flowing dark blue martial robe with silver sash & wind-tagged coat skirts) and the `9.5`-unit `towering_monster.glb` with articulated jaw & glowing chest core.
   - Built **10 articulated hero props** (`game_capsule.glb` with hinged canopy lid, `shatter_blade.glb` with 18 individually animated flying shards, `split_boulder.glb` with two fracturing halves, `heavy_pack.glb`, `stained_blade.glb`, `bronze_mirror.glb`, `war_banner.glb`, `overturned_car.glb`, `monster_core.glb`, `phone_cam.glb`).
3. **All 4 Three.js Rendering Pillars** ([shaders.js](file:///data/data/com.termux/files/home/video-studio/projects/carry-my-bags/webgl/shaders.js), [scene.js](file:///data/data/com.termux/files/home/video-studio/projects/carry-my-bags/webgl/scene.js)):
   - **Pillar 1:** PBR `MeshStandardMaterial` + motivated warm-vs-cold 3-point lighting + `54°` vertical 9:16 Elseworld camera grammar (1 clear subject per shot, simple hard cuts).
   - **Pillar 2:** `ACESFilmicToneMapping`, half/0.35× `EffectComposer` + `UnrealBloomPass`, per-scene `THREE.FogExp2`, and deterministic closed-form 3D particles (rain, sparks, drips, autumn leaves, embers, ash, dust motes).
   - **Pillar 3:** Custom GLSL dual-phase **flow maps & vertex/UV displacement** (`DungeonGateFlowShader`, `WaterPondFlowShader`, `InkMountainPortalShader`, `GlitchSystemWindowShader`, `FlameAuraFlowShader`, `applyClothWind`).
   - **Pillar 4:** `PCFSoftShadowMap` + soft contact shadows, dual-layer baked + screen-space crevice AO, GLSL **volumetric god rays**, and **2-frame B&W manga impact flashes** on Scenes 11 & 13.
4. **100% Real Recorded Foley SFX & Acoustic/Orchestral Music** ([fetch_real_audio.py](file:///data/data/com.termux/files/home/video-studio/projects/carry-my-bags/fetch_real_audio.py), [build_audio.py](file:///data/data/com.termux/files/home/video-studio/projects/carry-my-bags/build_audio.py)):
   - Zero synthetic beep SFX — mixed **47 real studio foley cues** and **6 real acoustic/orchestral music stems** (`Komiku`, `Sascha Ende`, `John Bartmann`, `Kevin MacLeod`, classical flute) with sidechain ducking under the **100% verbatim 379-word narration**, **3 verified `0.000000` RMS silence drops**, and **105 readable 2–4 word phrase captions** held `1.2–2.2s`.

## Final Verified Visual QA (27/27 `[CLEAR]`)

````carousel
![Scenes 1-5: Dungeon Gate, Split Cave, Office Coins, Rainy Alley & Capsule Pull](/data/data/com.termux/files/home/.gemini/antigravity-cli/brain/8728512f-f0d4-4621-b876-97aac8cda88d/gate2-carry-my-bags-1.png)
<!-- slide -->
![Scenes 6-10: Morning Bedroom God Rays, Red-Pillar Courtyard, Glitch System Window, Boulder Split & War Gates](/data/data/com.termux/files/home/.gemini/antigravity-cli/brain/8728512f-f0d4-4621-b876-97aac8cda88d/gate2-carry-my-bags-2.png)
<!-- slide -->
![Scenes 11-14: Blade Shatter Impact, Dawn Flame, Towering Monster One Strike, Sunset Payback & Glowing Capsule](/data/data/com.termux/files/home/.gemini/antigravity-cli/brain/8728512f-f0d4-4621-b876-97aac8cda88d/gate2-carry-my-bags-3.png)
````

## Validation Results

| Gate / Check | Result |
| --- | --- |
| **Gate 1A (`lint_onscreen_text.py`)** | `[PASS]` — 0 leaked screenplay/debug tags |
| **Gate 1B (`audit_ypp_compliance.py`)** | `PASS` — 0 warnings, 0 failures, verbatim script intact |
| **GLB Grounding Check** | `9/9 PASS` — exact `soleMinY == ±0.0000` |
| **Silence Drop Verification** | `3/3 PASS` — `drop_pull`, `drop_blade`, `drop_strike` all `RMS = 0.000000` |
| **Gate 2 Sightline & Framing Audit** | `27/27 [CLEAR]` (`~1.97s/frame` on SwiftShader) |
| **10-VM Cloud Render (`50826731126`)** | `completed / success` (`18m30s` total incl. 8-stream download) |
| **Final `ffprobe` Verification** | `1080×1920`, `30 fps`, `h264 yuv420p`, `aac 48000 Hz`, `156.03s`, `111 MB` |
| **Delivered File** | [carry-my-bags.mp4](file:///storage/emulated/0/Download/Yt%20shorts/carry-my-bags.mp4) (indexed in Android Gallery) |
