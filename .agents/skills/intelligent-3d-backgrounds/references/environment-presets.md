# Intelligent 3D Background Environment Presets

Every preset pairs **Sky Stops**, **Celestial Light**, **Horizon Fog**, **Silhouette Architecture**, **3D Ground Colors**, and **Ambient Particles** so worlds look cohesive out of the box.

## Available Presets in `scripts/bg_world_builder.py`

| Preset ID | Visual Mood | Best Used For | Horizon Fog RGB | Ambient Atmosphere |
| :--- | :--- | :--- | :--- | :--- |
| **`roblox_sunny_farm`** | Bright sky blue, soft sunbeams, rolling emerald hills, studded grass | Cozy Roblox intros, farming/tycoon setups, Ledger A illusions | `(168, 224, 252)` | Drifting cherry petals & warm sun motes |
| **`roblox_royal_plaza`** | Deep twilight navy -> amber dusk, glowing lanterns, cobblestone square | Town ceremonies, authority/Mayor reveals, competition stages | `(98, 72, 48)` | Warm lantern bokeh & drifting dust |
| **`gacha_golden_sanctuary`** | Radiant starburst sky, vertical divine light pillar, gold-lit floor | 1-in-1-trillion rolls, mythic hatches, triumphant climaxes | `(198, 138, 36)` | Rising golden diamond sparkles |
| **`crimson_horror_void`** | Pitch obsidian void, blood eclipse moon, crimson rim mist | Plot-twist detonations, horror reveals, apex predator turns | `(46, 8, 16)` | Rising glowing crimson embers |
| **`cyberpunk_neon_alley`** | Deep indigo mist, distant skyscraper silhouettes, magenta/cyan glow | Tech thrillers, AI stories, futuristic action Shorts | `(24, 18, 52)` | Vertical neon light streaks & mist |
| **`starlight_forest`** | Midnight teal sky, layered pine silhouettes, crescent moon, fireflies | Mystery narratives, folklore, emotional flashbacks | `(18, 42, 58)` | Gently bobbing golden-green fireflies |
| **`cozy_sunset_village`** | Peach-orange twilight sky, warm cottage silhouettes, golden haze | Heartwarming endings, nostalgic storytelling, slice-of-life | `(235, 146, 98)` | Floating golden pollen & sunset rays |
| **`dark_interrogation_room`** | Cold slate top spotlight cone, deep charcoal shadows | True crime, courtroom twists, unreliable narrator confessions | `(14, 18, 26)` | Subtle drifting dust specks in light beam |

## Blending a Custom `style-reference/` Panorama Seamlessly

When the user supplies a game panorama or reference background image (such as a Roblox town banner):
1. Place the panorama on **Layer 2** spanning slightly above the horizon line (`y: 5%..54%`).
2. Apply a **top alpha feather** (`fade into sky gradient`) and a **bottom horizon fog veil** (`fade smoothly into fog_color` across the lower `18%` of the panorama).
3. Start the **3D perspective ground plane** right at that exact horizon band with matching `fog_color`, so the 2D art melts naturally into the 3D ground with zero hard seam!

## Mood-Morphing Across a Plot Twist

When transitioning from Act 1 (`preset_a`) to Act 3 (`preset_b`):
- **Hard Cut after Silence Drop (Highest Impact):** Hold pure dark void (`#040508`) during the `0.5–0.8s` silence drop, then snap directly into `crimson_horror_void` on frame 1 of the reveal boom.
- **Gradual Dread Transition:** Interpolate `sky_top`, `sky_bot`, and `fog_color` linearly over `2.0s` while ramping vignette opacity from `0.15` to `0.62`.
