# 3D Camera Choreography & Lighting Grammar

## 1. Story-Driven 3D Camera Moves

Every camera movement must have a dramatic motivation. Use smooth easing (`smoothstep`, `ease_out_cubic`) instead of robotic linear stops.

| Move | 3D Formula Pattern | Best Emotional Beat |
| :--- | :--- | :--- |
| **Establishing Crane Swoop** | Start high/wide `(cam_y=4.5, cam_z=-9.5)` -> sweep down to eye level `(cam_y=2.2, cam_z=-6.2)` | Opening 0–4s world introduction |
| **Hero Low-Angle Tilt** | Place camera low `(cam_y=1.1)`, aim upward `(target_y=2.6)` | Authority, giant boss, Mayor, power reveal |
| **Dolly Push-In (Tension)** | Move `cam_z` steadily closer to subject's eyes while slightly lowering `fov` (`50 -> 42`) | Rising dread, pre-twist focus, realization |
| **Vertigo Dolly-Zoom (Plot Twist!)** | Dolly backward (`cam_z: -4.5 -> -7.8`) while narrowing `fov` (`58 -> 34`) so hero stays same screen size while background warps violently! | Jaw-drop plot twist detonation, horror realization |
| **Whip-Pan Cut** | Fast horizontal target sweep over `0.18s` with smooth cubic ease into next subject | Shifting rapidly between Bully -> Protagonist -> Mayor |
| **Damped Impact Shake** | `offset = sin(t * 58) * amp * exp(-dt * 7.5)` on camera `x/y` | Egg explosion, lightning hit, bass boom |
| **Subtle Handheld Breath** | `x += sin(t * 1.1) * 0.06`, `y += cos(t * 1.6) * 0.04` | Keeps holds alive without distracting jitter |

## 2. 3-Point Lighting + Fog Presets

| Preset | Key Light Dir | Key Tint | Ambient | Rim Tint | Fog Color & Range (`z`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`cozy_daylight`** | `(0.45, 0.90, -0.50)` | Warm Sun `(255, 248, 226)` | `0.52` | Sky Cyan `(180, 230, 255)` | Soft Sky `(168, 224, 252)`, `10..28` |
| **`golden_heroic`** | `(0.65, 0.55, -0.55)` | Amber `(255, 215, 130)` | `0.40` | Gold `(255, 232, 140)` | Warm Dusk `(120, 82, 48)`, `9..24` |
| **`neon_plaza`** | `(-0.35, 0.80, -0.50)` | Cool Lavender `(220, 195, 255)` | `0.42` | Magenta `(232, 121, 249)` | Deep Violet `(44, 24, 78)`, `9..22` |
| **`gacha_climax`** | `(0.0, 1.0, -0.45)` | Blinding Gold `(255, 246, 190)` | `0.58` | Bright White `(255, 255, 255)` | Radiant Gold `(180, 120, 24)`, `10..26` |
| **`cold_unease`** | `(0.15, 0.95, -0.35)` | Pale Slate `(190, 210, 235)` | `0.30` | Ice Blue `(125, 211, 252)` | Dark Slate `(18, 24, 38)`, `7..19` |
| **`crimson_horror`** | `(0.0, 0.35, -0.95)` | Cold Red `(255, 110, 110)` | `0.20` | Blood Red `(239, 68, 68)` | Void Crimson `(32, 6, 12)`, `5..16` |

## 3. Secondary Motion & Articulation Checklist

- **Walk Cycle:** Opposite leg/arm phase (`l_leg = sin(w)`, `r_leg = -sin(w)`, `l_arm = -0.8*sin(w)`), double-frequency vertical torso bounce (`abs(sin(w)) * 0.12`).
- **Jump & Bounce:** Squash at ground contact (`scale_y = 0.88`, `scale_x = 1.10`), stretch at launch (`scale_y = 1.12`, `scale_x = 0.92`), shrink & soften contact shadow proportional to height `y`.
- **Emotional Take:** Before snapping to a shocked/dread expression, drop body `0.06` units over `0.08s` (anticipation), pop `1.06x` on the reveal frame, then settle with subtle trembling (`sin(t * 50) * 0.04`).
- **Gravity Props (Hats, Shards, Coins):** Deterministic parabolic arc `y(dt) = max(floor_y, y0 + vy*dt - 0.5*g*dt^2)` with decaying bounce coefficients — never integrate frame-to-frame!
