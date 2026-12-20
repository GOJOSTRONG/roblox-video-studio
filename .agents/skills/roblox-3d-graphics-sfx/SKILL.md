---
name: roblox-3d-graphics-sfx
description: >-
  High-quality Roblox 3D graphics, PBR-inspired surface textures, Lighting/Bloom/ColorCorrection
  post-processing, ParticleEmitter/Beam/Highlight VFX, R6/R15 character proportions, and
  event-synced Roblox Simulator SFX synthesis grounded in official Roblox Studio engine specs.
  Use whenever creating, texturing, lighting, or adding effects and SFX to Roblox-themed videos.
---

# Roblox 3D Graphics, Textures, VFX & SFX

Produce authentic, high-polish **Roblox Studio–inspired** 3D visuals and sound effects grounded directly in Roblox engine primitives (`BasePart` materials, `Lighting` post-processing, `ParticleEmitter`/`Beam` VFX, and Simulator/Story SFX).

## 1. Official Roblox Material & Texture Library

Never use flat untextured solid colors for ground, architecture, or hero props. Use high-resolution procedural textures modeled on Roblox `Enum.Material` via [scripts/roblox_textures.py](./scripts/roblox_textures.py):

| Roblox `Enum.Material` | Visual Signature | Where to Use |
| :--- | :--- | :--- |
| `Plastic` + Classic Studs | Raised circular bevelled top studs (`R` emboss/rim highlight + subtle drop shadow) | Baseplates, classic Roblox floors, pedestals, UI bars |
| `Grass` | Multi-tone layered turf tufts + sunlit blade micro-texture + soft stud grid | Farm plots, town plazas, sunny outdoor grounds |
| `WoodPlanks` | Horizontal plank seams, subtle wood-grain fibers, warm bevel highlight + dark groove | Town rule signs, fences, farm tool handles, stalls |
| `Cobblestone` / `Slate` | Staggered stone masonry blocks with mortar joints, surface grit, and specular edge | Town Mayor plaza, ceremonial walkways |
| `Fabric` | Fine woven cross-hatch thread grain overlaid on garment patterns | MC's checkered cardigan, jeans denim, Mayor's suit |
| `Neon` | High-luminance emissive core (`Threshold` trigger for `BloomEffect`) | 1-in-1-trillion sky beam, egg fissures, glowing eyes, alert accents |
| `ForceField` / Cosmic | Deep starfield nebula + Fresnel cyan/crimson edge shimmer | 1,000,000 CPS Galaxy Cat, Rare Egg energy aura |
| `Metal` / `Foil` | Brushed specular sheen + crisp edge highlight | Mayor's golden crown/top-hat trim, gold coins, hoe blade |

See exact Roblox Studio properties, R6 stud ratios, and `Color3` palettes in [references/roblox-engine-specs.md](./references/roblox-engine-specs.md).

## 2. Official Roblox `Lighting` & Post-Processing Stack

Every rendered 3D frame applies a true post-processing pass modeled on Roblox `Lighting`:
1. **Directional Key + Sky Hemisphere (`OutdoorAmbient` + `ShadowSoftness`):** Warm sunlit key + cool sky bounce in daytime (`ClockTime = 11.5`), dramatic amber rim at sunset (`ClockTime = 17.5`), eerie crimson under-light in horror beats (`ClockTime = 23.0`).
2. **`Atmosphere` (Distance Fog / Haze):** Blend distant 3D polygons smoothly into horizon sky tint based on depth `Z` so scenes feel vast and cinematic instead of floating in a void.
3. **`BloomEffect` (`Intensity`, `Size`, `Threshold`):** Extract bright pixels above `Threshold` (Neon beams, golden flashes, glowing galaxy eyes, sparkles), blur by `Size`, and additively screen-blend at `Intensity`.
4. **`SunRaysEffect`:** Diagonal additive volumetric light shafts streaming from the upper sky sun or golden hatch pillar.
5. **`ColorCorrectionEffect` (`Brightness`, `Contrast`, `Saturation`, `TintColor`):** Punchy vivid saturation (`+0.15`) in sunny Act 1; sudden cold desaturation (`-0.25`) + crimson vignette tint on the plot twist.

## 3. Roblox VFX Objects (`ParticleEmitter`, `Beam`, `Highlight`)

- **`Beam`:** Translucent vertical/curved additive light ribbons (sky-piercing golden hatch pillar, rising cosmic aura).
- **`ParticleEmitter`:** Deterministic seeded particles (no unseeded `Math.random`) — floating `+CPS` sparkles, cherry blossom petals, orbiting star cubes, exploding 3D eggshell debris shards, rising crimson horror embers.
- **`Highlight`:** Crisp glowing rim halo around hero cats, rare eggs, or horror eyes so silhouettes pop instantly on mobile screens.

## 4. Event-Synced Roblox SFX Generator (`generate_roblox_sfx.py`)

Layer crisp, phone-audible Roblox Simulator & storytelling SFX locked to exact timestamps from `vo-words.json` using [scripts/generate_roblox_sfx.py](./scripts/generate_roblox_sfx.py):
- `coin_clink` — bright metallic harmonic ding (`coins buy your Cat Egg`)
- `cat_purr_chime` — playful sparkle + soft purr trill (`keep them purring`)
- `bully_scoff` / `pop_5k` — bouncy Roblox simulator hatch pop (`five thousand CPS`)
- `gacha_spin` — accelerating wheel ticks + rising pitch (`one-in-one-trillion luck roll`)
- `egg_crack` — sharp shell fracture clicks right before hatch
- `mythic_hatch` — blinding golden chord swell + crystal glass shatter + sub punch (`one million CPS`)
- `mayor_thud` — heavy cobblestone knee-drop thud + metallic hat clatter (`fell to his knees`)
- `twist_boom` — cinematic horror sub-drop + mid-grit crack (`eats every farm`)
- `purr_stop` — eerie descending scrape + dissonant string sting (`stopped purring... and smiled`)
- `shutter_flash` — crisp callback camera ticks (`Run out of crops`)

## Validation Step

1. Inspect generated PBR texture tiles and a 6-frame keyframe preview sheet before running full render.
2. Verify the generated SFX stem (`48000 Hz`, stereo, peak `< -1.5 dBFS`, zero samples during any `silence` drop window).
