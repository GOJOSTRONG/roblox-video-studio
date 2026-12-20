---
name: intelligent-3d-backgrounds
description: >-
  Design, generate, and animate intelligent multi-layered 3D parallax backgrounds,
  atmospheric sky domes, volumetric light beams, fog-blended horizons, and mood-morphing
  story worlds (daylight farm, royal plaza, golden gacha sanctuary, crimson horror void,
  cyberpunk neon, starlight forest) for HyperFrames and Python/FFmpeg video pipelines.
  Use whenever creating or upgrading video backgrounds and 3D environments.
---

# Intelligent 3D Backgrounds

Create **story-aware, depth-layered 3D worlds** that enhance character silhouette separation, evolve emotionally across story acts, and never look like flat wallpapers or distracting visual clutter.

## 1. The Subject-Separation Law (Why Most Backgrounds Fail)

A great background is felt immediately and never fights the hero or captions:
- **Luminance Separation:** Keep the background value range at least `25%` lighter or darker than the foreground hero character and caption band.
- **Atmospheric Aerial Perspective:** Push far layers (`mountains`, `skyline`, `distant trees`) toward the horizon fog tint so contrast concentrates strictly on the foreground subject.
- **Safe-Zone Calmness:** Keep the bottom caption band (`y >= 72%` on 9:16) visually calm using grounded floor textures + soft darkening gradient scrims so captions pop cleanly without giant clunky boxes.

## 2. The 5-Layer Intelligent Depth Stack

Construct every world from five independent parallax layers (`speed = 0.0 -> 1.35x`):
1. **Layer 0 — Sky Dome (`0.05x`):** Multi-stop atmospheric gradient + celestial anchor (sun, moon, blood eclipse, or nebula) + soft volumetric light rays.
2. **Layer 1 — Far Horizon Silhouettes (`0.18x`):** Fog-blended hills, castle spires, windmills, or distant city towers seeded deterministically.
3. **Layer 2 — Midground World & Reference Panorama (`0.42x`):** Stylized environment structures OR an extracted `style-reference/` panorama smoothly feathered into the sky & horizon fog (zero hard rectangle seams!).
4. **Layer 3 — Horizon-Matched 3D Ground Floor (`1.00x`):** Perspective-projected floor (studded grass, cobblestones, wet neon asphalt, obsidian void) extending behind the camera with distance fog blending into Layer 1.
5. **Layer 4 — Living Atmosphere & Vignette (`1.35x`):** Deterministic floating sun motes, cherry petals, rain streaks, snow, or rising crimson embers + subtle cinematic edge vignette.

## 3. Story Mood Morphing (Act-to-Act Visual Shifts)

For plot twists and emotional turns, match background atmosphere directly to the script ledger (see [references/environment-presets.md](./references/environment-presets.md)):
- **Act 1 (Surface Illusion):** High-key warm sky (`roblox_sunny_farm`, `cozy_sunset_village`), bright floating petals/sparkles.
- **Act 2 (Escalation):** Deepening sky saturation (`roblox_royal_plaza`, `gacha_golden_sanctuary`), tighter vignette, vertical light shafts.
- **Twist / Detonation:** Hard snap across silence drop to low-key high-contrast rim world (`crimson_horror_void`, `dark_interrogation_room`, `celestial_cosmos`) with rising embers and red eclipse halo.

## 4. Generate Ready-to-Use 3D Background Plates

Run or import the zero-dependency generator [scripts/bg_world_builder.py](./scripts/bg_world_builder.py):

```bash
# Render a single 9:16 atmospheric 3D background plate
python3 ~/.agents/skills/intelligent-3d-backgrounds/scripts/bg_world_builder.py \
  --preset crimson_horror_void \
  --width 1080 --height 1920 \
  --out projects/<slug>/assets/bg-twist.png

# Blend a custom style-reference panorama seamlessly into a 3D horizon
python3 ~/.agents/skills/intelligent-3d-backgrounds/scripts/bg_world_builder.py \
  --preset roblox_sunny_farm \
  --panorama style-reference/town-bg.png \
  --out projects/<slug>/assets/bg-town.png

# Preview 4 presets side-by-side in a contact sheet
python3 ~/.agents/skills/intelligent-3d-backgrounds/scripts/bg_world_builder.py \
  --demo-sheet /tmp/bg-presets-preview.png
```

In Python frame loops (`3d-scene-architect`), import `build_world_backdrop(preset, width, height, t=..., pan_x=..., panorama=...)` to render smooth parallax frames deterministically at any timestamp `t`.

## 5. Validation Checklist

Before locking any background for final render:
- Inspect on a contact sheet alongside hero characters and captions.
- Confirm seamless horizon transition (zero visible cutoff line between floor and sky).
- Confirm zero stray artifacts or leaked meta/debug text (`onscreen-text-hygiene`).
