---
name: cartoon-acting-motion-principles
description: >-
  Apply Pixar, Lego Movie, and Spider-Verse animation principles to blocky 3D Roblox
  characters in Blender and Three.js: pose-to-pose anticipation, fast snaps, 12-20%
  overshoot, settle, volume-preserving squash-and-stretch, stepped-on-twos comedy timing,
  head-leads-body staggered reactions, secondary hair/tail lag, and scene activity loops.
  Use whenever animating characters or writing scene update loops.
---

# Cartoon Acting & Motion Principles (Blocky 3D Rig Craft)

Linear sine-wave limbs make 3D blocky characters look robotic. Every character in every shot must follow classic cartoon weight, clarity, and timing.

## 1. Core Easing & Timing Formulas
Replace plain linear/sine motion with **4-Phase Pose-to-Pose** curves:
1. **Anticipation (`4–6 frames`):** Slight opposite coil before a leap, throw, chop, or turn (`-12%` of target move).
2. **Action Snap (`3–5 frames`):** Fast ease-out arrival (`1 - (1 - u)^3`).
3. **Overshoot (`+12% to +20%`):** Push slightly past the target pose for cartoon weight.
4. **Settle (`6–10 frames`) → Moving Hold:** Ease back to rest and keep alive with subtle breathing (`+0.04` stud chest bob on a `2.6s` cycle + tiny `2–4°` head drift). Never freeze a character dead still unless stillness is the intentional joke.

## 2. Volume-Preserving Squash & Stretch
On cut-in pops, hops, landings, and shock beats:
- **Pop-in / Jump launch:** `scale = (0.90, 0.90, 1.18)` over `0.08s` → overshoot `(1.06, 1.06, 0.94)` → settle `(1.0, 1.0, 1.0)` by `0.22s`.
- **Impact / Landing:** `scale = (1.16, 1.16, 0.84)` for `2 frames` → quick bounce back.
- Keep `sx * sy * sz ≈ 1.0` so characters feel squishy-elastic without shrinking/growing weirdly.

## 3. Stepped-on-Twos ("Spider-Verse / Lego Movie" Punch)
- Keep **camera motion smooth at full 24/30 FPS**, while optionally quantizing **hero comedic character poses to 12 FPS** (`t_pose = floor(t * 12) / 12`) on hype action beats (`"HUSS! HUSS! HUSS!"`, fish slaps, bridge chops, stacked hats).
- Instant crisp pose hits read 2× funnier on mobile Shorts than mushy interpolated swings.

## 4. Staggered Reactions, Follow-Through & Silhouette Clarity
- **Reaction Chain (6–8f after trigger word):** `Eyes dart (+0f) → Head snaps (+2f) → Torso leans (+5f) → Arms react (+7f)`.
- **Secondary Motion Lag:** Hair ahoge cowlick, hat wobble, cat ears/tails, and held props sample body velocity delayed by `2–3 frames` (damped spring oscillation).
- **Clear 3/4 Silhouettes:** Blocky arms directly in front of the torso disappear into the chest. Stage key poses at `15–30°` three-quarter angles and lift gesturing arms out clear of the torso silhouette.
- **Activity Loops, Not Idles:** Background cast and rivals perform contextual actions (shears cutting, scanning tablets, fanning golden scrolls, sipping lemonade, hopping cats) with randomized phases so no two extras move in twin sync.
