---
name: 3d-scene-architect
description: >-
  Intelligent 3D scene composition, camera choreography, 3-point lighting, distance fog,
  articulated 3D character/prop animation, and deterministic rendering for both HyperFrames
  (Three.js/WebGL hf-seek) and on-device Python 3D (Pillow + FFmpeg). Use whenever designing,
  building, lighting, animating, or troubleshooting 3D video scenes.
---

# 3D Scene Architect

Build **cinema-grade, depth-rich, smoothly animated 3D scenes** that are 100% seek-deterministic (`frame = f(t)`), clean of meta/debug overlays (`onscreen-text-hygiene`), and optimized for both **HyperFrames WebGL/Three.js** and **on-device Python 3D rendering**.

## 1. Intelligent 5-Plane Spatial Composition

Never drop objects onto an empty void. Stage every 3D shot across five intentional depth planes:
1. **Foreground Frame (`z: 0.5–2.2`):** Subtle framing elements or passing particles (petals, embers, wheat blades) moving fast across the lens for instant 3D parallax.
2. **Hero Plane (`z: 2.5–5.5`):** Primary subject (character, creature, hero object) anchored with a grounded **contact shadow** directly beneath its feet/base.
3. **Midground Story Plane (`z: 6.0–12.0`):** Supporting characters, pedestals, trees, fences, and diegetic world props (signs, coins, stalls).
4. **Far Silhouette Plane (`z: 14.0–35.0`):** Landmarks softened by **atmospheric distance fog** so the hero silhouette reads immediately.
5. **Horizon & Sky Plane (`z: inf`):** Seamless ground-to-horizon fog blend — extend ground geometry *behind* the camera (`z_min <= cam_z`) so sky never leaks under the floor edge.

## 2. Non-Negotiable 3D Engineering Contracts

1. **Right-Handed Screen Basis (Zero Mirrored Text/Faces):**
   - World axes: `+X` right, `+Y` up, `+Z` forward into screen.
   - Camera basis: `right = norm(cross(up_ref, fwd))`, `up = cross(fwd, right)`.
   - Always verify diegetic text (wooden signs, badges) reads left-to-right on a quick preview frame before full render.
2. **100% Pure Function of Time `f(t)`:**
   - Never use `Math.random()`, `Date.now()`, `requestAnimationFrame`, or mutable frame-to-frame physics accumulators.
   - Use deterministic seeded hashes (`hash(index)`) and closed-form kinematics (`y = y0 + v0*t - 0.5*g*t^2`, damped springs, smoothstep eases) so any frame renders identically out of order.
3. **3-Point Lighting + Distance Fog:**
   - Combine **Key Light** (directional main sun/spot) + **Ambient Sky Bounce** + **Rim Accent** + **Depth Fog** (`lerp(color, fog_color, smoothstep(fog_start, fog_end, z))`). Distance fog alone separates foreground heroes from midground props instantly.
4. **Alive Articulated Motion:**
   - Offset joints (body leads, head follows `0.06–0.10s`, arms/ears/tails trail).
   - Add subtle idle breathing (`sin(t * 2.8) * 0.03`), anticipation + squash/stretch on jumps, and expressive facial texture swaps on emotional beats.
5. **Zero Fake HUD Clutter:**
   - Follow `onscreen-text-hygiene`: never stamp `CAMERAMAN POV`, `ZOOM`, `SCENE 2`, `CLUE #1`, or character role tags (`MC`, `BULLY`) onto 3D frames. Let true 3D camera motion carry the storytelling.

## 3. Choose the Execution Runtime

- **Full Linux / Desktop / `video-cloud` (High-Fidelity WebGL):** Use **Three.js + HyperFrames `hf-seek`** — see [references/threejs-hyperframes.md](./references/threejs-hyperframes.md).
- **On-Device Termux / Fast Python Pipeline:** Import the bundled zero-dependency 3D engine [scripts/scene3d_kit.py](./scripts/scene3d_kit.py) (`Scene3D`, right-handed camera, Lambert + rim shading, exponential depth fog, perspective-warped textures, boxes, pyramids, cylinders, ground grids, contact shadows, and deterministic 3D particles).

## 4. Camera Choreography & Lighting Presets

Read [references/lighting-camera-grammar.md](./references/lighting-camera-grammar.md) before animating camera paths. Prefer **purposeful linear dives, crane reveals, low-angle tilts, whip-pans, and Vertigo dolly-zooms** over aimless continuous orbiting.

## 5. Mandatory Pre-Render Visual Verification

Before rendering a full video:
1. Render a 4–6 frame contact sheet covering establishing wide, close-up reaction, climax, and twist beats.
2. Inspect the contact sheet to verify:
   - Zero mirrored textures/signs
   - Ground extends seamlessly to bottom edge with horizon fog
   - Characters are grounded with shadows and clear of captions
   - Zero leaked meta/debug text (`onscreen-text-hygiene`)
