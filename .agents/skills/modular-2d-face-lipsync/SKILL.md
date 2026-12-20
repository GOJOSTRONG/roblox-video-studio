---
name: modular-2d-face-lipsync
description: >-
  Generate clean hair-free 1024x1024 modular 4-layer facial sprite atlases (separate brows,
  eyes with specular shine, Rhubarb A-H/X phoneme mouths, and comic overlays) and automate
  frame-exact lip-sync, blinks, eye saccades, and expression swaps in Blender 5.x (UV offset
  with CONSTANT keyframes) and Three.js WebGL. Use whenever building character faces or
  syncing character dialogue to audio.
---

# Modular 2D Face Rig & Automated Lip-Sync

Stop swapping static whole-face PNGs that freeze eyes during dialogue or reset angry brows when a character talks. Separate every face into **independent composable layers** rendered onto crisp `1024×1024` hair-free transparent atlases.

## 1. The 4-Layer Modular Face Architecture
Place features inside the central `70%` safe zone of the head front (`eyes` at `40–46%` height, `mouth` at `63–70%` height; **zero painted hair or bangs** in the texture):
1. **Brows Layer (6 states):** `neutral`, `worried` (inner tilted up), `angry` (sharp V), `smug` (asymmetric arch), `surprised` (high arc), `deadpan` (flat heavy).
2. **Eyes Layer (8 states):** `neutral` (dark iris + crisp white catchlight dot!), `half_lid` (bored/calm), `blink` (closed curve, triggered `0.10s` every `~3.2–3.8s`), `wide_shock` (tiny pupils), `star_eyes` (golden 4-point sparkles), `happy_arcs` (`^ ^`), `glare`, `dizzy`.
   - **Eye Saccades:** Shift eye pupils horizontally `±4–6%` toward the speaker/object **4–6 frames before** the head turns!
3. **Mouth Layer — Rhubarb Phonemes (`A–H, X`) + Comic Overrides:**
   - `X` (rest/closed), `A` (pressed `p/b/m`), `B` (slight open), `C` (open `eh/ae`), `D` (wide open `ah`), `E` (round `oo`), `F` (teeth `ee/s`), `G` (lip bite `f/v`), `H` (tongue `th`).
   - **Comic Overrides (Lock out lip-sync during these!):** `smirk`, `grit` (for `"HUSS!"` / effort grunts), `wavy_dread`, `scream_O`, `laugh_open`.
4. **Comic Overlay Layer:** `sweat_drop`, `blush_bars`, `mud_smudge`, `anger_vein`, `tears`.

## 2. Automated Lip-Sync Pipelines (CPU-Friendly)
- **Path A — Rhubarb Lip Sync (Best Phoneme Accuracy):**
  `rhubarb.exe -f json voice.wav -o mouth.json` → maps `mouthCues` (`A–H, X`) to UV grid offsets with **`CONSTANT` (stepped) keyframe interpolation** so mouths snap cleanly without sliding.
- **Path B — Acoustic Spectral Fallback (`mouth.mjs` / Python RMS):**
  When Rhubarb is absent, analyze 24/30 FPS audio windows for RMS loudness (`open`) and high/low spectral centroid (`wide` `"ee"` vs `round` `"oo"`) and map cleanly to `X/A/B/C/D/E/F`.
- **Golden Acting Rule:** Only drive phoneme lip-sync on **quoted on-camera speech** by that speaking character. Never lip-sync silent listeners or effort grunts (`"HUSS!"`, screams)—hold a bold expression override instead.

## 3. Crisp Rendering Rules
- Draw thick stylized brows/mouths as smooth anti-aliased polygons/paths (2× supersampled then downsampled with `LANCZOS` to `1024×1024`), never thin jagged 1 px lines.
- Check readability at mobile preview scale (`~96 px` head width).
- In Blender, mount the face material on a dedicated front face UV island (or zero-Z-fight `0.004` stud offset face plane) using `ShaderNodeMapping` driven with `CONSTANT` keyframes.
