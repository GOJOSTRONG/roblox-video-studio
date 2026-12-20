# Official Roblox Studio Visual & Audio Reference Specs

Derived from Roblox Creator Hub engine documentation (`BasePart`, `Lighting`, `BloomEffect`, `ColorCorrectionEffect`, `Atmosphere`, `ParticleEmitter`, `Beam`, `HumanoidDescription`).

## 1. Roblox R6 / R15 Character Proportions (in Studs)
- **Head:** `1.2 × 1.2 × 1.2` studs (bevelled cylinder/rounded block), mounted centered above torso
- **Torso:** `2.0 × 2.0 × 1.0` studs
- **Arms (Left / Right):** `1.0 × 2.0 × 1.0` studs each, shoulder pivot at top (`+0.85` from torso center)
- **Legs (Left / Right):** `1.0 × 2.0 × 1.0` studs each, hip pivot at top
- **Total Standing Height:** `5.2` studs (scaled cleanly by `0.62` -> `3.2` world units in our 3D renderer)
- **Pet Simulator / Blocky Cat Companion:** `1.3 × 1.2 × 1.25` cube body + triangular/blocky ears + 4 stubby corner paws + collar bell + articulated tail

## 2. Official Roblox `Lighting` Presets

| Scene Mood | `ClockTime` | `OutdoorAmbient` (RGB) | `BloomEffect` (`Intensity` / `Size` / `Threshold`) | `ColorCorrectionEffect` (`Contrast` / `Saturation` / `TintColor`) | `Atmosphere` Haze Color |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Purrfect Harvest Day** | `11.5` | `(138, 162, 184)` | `0.55` / `18px` / `0.78` | `+0.08` / `+0.18` / `(255, 252, 244)` | `(155, 224, 255)` |
| **Mayor's Dusk Plaza** | `17.8` | `(112, 92, 74)` | `0.65` / `20px` / `0.72` | `+0.14` / `+0.05` / `(255, 232, 198)` | `(68, 56, 48)` |
| **Birthday Egg Ceremony** | `20.0` | `(96, 72, 134)` | `0.75` / `22px` / `0.70` | `+0.16` / `+0.20` / `(242, 226, 255)` | `(52, 28, 86)` |
| **1-in-1-Trillion Gold Burst** | `12.0` | `(190, 158, 82)` | `1.15` / `28px` / `0.62` | `+0.18` / `+0.24` / `(255, 245, 200)` | `(255, 214, 102)` |
| **Mayor Collapse (Cold Shock)** | `22.5` | `(58, 72, 94)` | `0.35` / `14px` / `0.82` | `+0.22` / `-0.35` / `(208, 224, 245)` | `(18, 24, 38)` |
| **Crimson Twist / Horror Cat** | `23.8` | `(72, 22, 28)` | `0.95` / `24px` / `0.58` | `+0.28` / `+0.12` / `(255, 196, 200)` | `(46, 8, 14)` |

## 3. Classic Roblox `BrickColor` Reference Palette
- **Bright Green (Baseplate Grass):** `(75, 151, 75)` / Vibrant Simulator Grass `(78, 196, 76)`
- **Medium Stone Grey (Plaza Cobble):** `(163, 162, 165)`
- **Reddish Brown (WoodPlanks):** `(135, 86, 48)`
- **Bright Yellow / New Yeller (Gold Coins & Neon):** `(255, 213, 56)`
- **Royal Purple (Rare Egg / Bully):** `(138, 43, 226)`
- **Cyan / Toothpaste (Galaxy Neon):** `(56, 189, 248)`
- **Really Red (Crimson Twist & Danger):** `(239, 36, 48)`

## 4. Audio & SFX Mixing Targets
- **Voiceover (Primary):** `-14 LUFS`, `-1.5 dBTP`
- **Roblox Event SFX Stem:** `-10` to `-6 dB` transient hits layered 1 frame (`~0.03s`) after visual action; **strict `0.0` amplitude inside any hard silence drop window**
- **Suspense BGM Stem:** `-20` to `-22 dB` under voiceover, ducked cleanly so narration + SFX punch through phone speakers
