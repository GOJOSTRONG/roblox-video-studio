---
name: stylized-lighting-compositor
description: >-
  Cinema-grade stylized 3D lighting, material separation, shallow depth-of-field bokeh,
  ACES/AgX tone mapping, and selective threshold bloom presets for Blender 5.x EEVEE and
  Three.js WebGL vertical Roblox Shorts. Use whenever lighting scenes, staging close-ups,
  or upgrading visual polish to match viral 3D Roblox thumbnails and shorts.
---

# Stylized Lighting & Compositor Presets (EEVEE 5.x & Three.js)

Lighting and camera separation are what elevate beveled Roblox characters from "game screenshot" to high-retention viral 3D shorts.

## 1. The Mandatory 3-Point + Rim Light Rig
Every hero shot uses **4 light roles**:
1. **Warm Key Light (`45°` azimuth, `38–48°` elevation):** Soft Area or Sun light casting clean shadows (`PCFSoftShadowMap` in Three.js / soft shadow angle `3–6°` in Blender EEVEE) that model rounded cheeks and hair locks.
2. **Cool Hemisphere / Sky Fill:** Lifts dark shadows with sky tint (`#8ec5ff` daytime / `#3d4a99` night) so shadow crevices stay colorful and never turn muddy black.
3. **Strong Colored Rim / Back Light (`145–165°` behind subject):** High-intensity directional/area backlight (warm golden-amber by day, electric cyan/magenta at Gala Night) that carves a glowing edge along hair tips, headphones, and shoulders to separate the hero from the background.
4. **Diegetic Accent Lights:** Subtle `PointLight` emanating from glowing props (Cosmic Galaxy Kitten cyan-violet aura, Chloe's blue scanner screen, golden sunbeams).

## 2. Mood Presets (Per-Act Visual Grammar)
| Preset | Key Color / Temp | Fill / Sky | Rim Accent | Fog / Atmosphere |
|---|---|---|---|---|
| **Sunny Farm / Pier Day** | Warm Sun `#fff2d6` | Sky Cyan `#7ec8ff` | Golden Sun `#ffcf66` | Soft azure horizon mist |
| **Sunset Twist / Stakes** | Amber `#ff9c52` | Violet `#66508f` | Hot Peach `#ff6e40` | Warm peach-gold haze |
| **Gala Neon Night** | Cool White `#d6e6ff` | Deep Indigo `#1b1f4d` | Magenta `#ff33cc` + Cyan `#00e5ff` | Neon night bloom |
| **Silence Drop / Cosmic** | Dim Cobalt `#6078b8` | Near-Black `#0c1026` | Cosmic Cyan `#42f5ff` | High-contrast spotlight |

## 3. Camera Bokeh & Post-FX Polish
- **Close-Up Depth of Field:** Focal length `38–45mm` (`~38–40°` vertical FOV on `9:16`), focus locked on character eyes, aperture `f/2.0–f/2.8` so background buildings and crowds melt into creamy miniature-toy bokeh. Keep wide establishing shots sharp (`f/8.0+`).
- **Selective Bloom / Glare:** Threshold `1.05–1.25` (Blender 5.x Compositor `Glare` node set to `FOG_GLOW`, mix `-0.65`, or Three.js `finish.js` dual-pass bloom) so only rim lights, gold accents, and cosmic cat stars glow without washing out faces.
- **Color Management:** Blender `AgX` (`Punchy` or `Medium High Contrast` look) or Three.js `ACESFilmicToneMapping` + gentle vignette (`0.10–0.14`) to keep viewer focus locked on the center-upper hero zone above `60–72%` captions.
- **Intel UHD / Integrated GPU Performance:** In Blender 5.3 EEVEE, keep `taa_render_samples = 16–32` (sufficient with clean lights for stylized look), disable heavy volumetric bounces, and reuse compiled `.blend` rigs across shots.
