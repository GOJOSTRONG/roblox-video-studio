---
name: threejs-tsl-glsl-vfx
description: >-
  Modern Three.js r175+ GLSL/TSL shader VFX, InstancedMesh GPU particle fields,
  studio IBL reflections, and SwiftShader performance discipline. Incorporates
  modern Three.js & R3F best practices (SRGBColorSpace vs linear PBR maps,
  draw-call batching, deterministic pure f(t) shaders, and explicit .dispose()
  hygiene). Use whenever adding stylized Fresnel anime rim lighting, rain-glass
  streaks, volumetric god-rays, radial shockwaves, dual-phase flow energy ribbons,
  procedural dissolve effects, or particle swarms to 9:16 3D episodes.
---

# Three.js GLSL/TSL Shaders, GPU Particles & VFX Performance Skill (`v12`)

This skill pairs modern Three.js production rules (color space accuracy, IBL for baked PBR metals, single-draw-call `InstancedMesh` particles, memory `.dispose()` hygiene) with **`assets/vfx/v12_shader_vfx.js`** — 7 SwiftShader-fast deterministic GLSL shaders ready to drop into any episode `webgl/scene.js`.

## 1. Modern Three.js r175+ Rendering Rules (Non-Negotiable)

1. **Strict Color Space Discipline:**
   - Renderer: `renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;`
   - Color textures (`map`, `emissiveMap`, `CanvasTexture` faces/albedo): **`tex.colorSpace = THREE.SRGBColorSpace`**.
   - Data textures (`normalMap`, `roughnessMap`, `metalnessMap`, `aoMap`, `bumpMap`, packed `ORM`): **NEVER set sRGB** — keep `THREE.NoColorSpace` (linear)!
2. **Mandatory Studio IBL for Baked PBR Metals (`setupStudioIBL`):**
   - Metallic materials (`metalness >= 0.7`, e.g., our Cycles-baked gold trophy/crowns/hardware) reflect `scene.environment`. Without an IBL `envMap`, high-metalness surfaces render pitch dark!
   - Always call `setupStudioIBL(renderer, scene, { intensity: 0.85 })` using `PMREMGenerator` + `RoomEnvironment` (costs ~40ms once at startup, zero per-frame cost!).
3. **Single-Draw-Call Particle Fields (`THREE.InstancedMesh`):**
   - Never spawn 200 individual `THREE.Mesh` raindrops, bills, embers, or petals (200 draw calls stall CPU SwiftShader!).
   - Use **`createInstancedParticleField({ preset, count })`** — renders 120–400 3D oriented particles in **1 draw call** via deterministic pure `f(t)` hash math!
4. **SwiftShader GLSL Speed Budget:**
   - Avoid multi-octave 3D raymarching or 64-tap screen-space passes on CPU SwiftShader.
   - Use analytical Fresnel (`pow(1.0 - abs(dot(N, V)), p)`), dual-phase flow UV advection (`fract(t)` + `fract(t + 0.5)`), and cheap hash-based procedural value noise (`<= 3` octaves) so frames render fast even at `glscale=1.0`.
5. **Deterministic Time-Only Uniforms & Memory Hygiene:**
   - Every shader updates purely from `uTime = t` (zero incremental `uTime += dt`!).
   - Every VFX object returned by `v12_shader_vfx.js` exposes `.update(t)` and `.dispose()` (disposing geometries, materials, and procedural textures cleanly).

## 2. Reusable Shader & VFX Library (`assets/vfx/v12_shader_vfx.js`)

```js
import {
  setupStudioIBL,
  applyAnimeRimLight,
  createRainGlassMaterial,
  createVolumetricGodRay,
  createShockwaveRingVFX,
  createEnergyRibbonVFX,
  createDissolveMaterial,
  createInstancedParticleField,
} from '../../../assets/vfx/v12_shader_vfx.js';
```

### Drop-In Catalog

| Helper | Visual Effect | Best Use Cases |
| :--- | :--- | :--- |
| **`setupStudioIBL(renderer, scene)`** | Soft neutral `RoomEnvironment` PMREM reflections | Makes Cycles-baked `v12` gold/chrome/marble gleam cleanly |
| **`applyAnimeRimLight(rootOrMat, opts)`** | Injects view-dependent Fresnel silhouette rim glow into `MeshStandardMaterial` via `onBeforeCompile` | Pops characters & faces off dark rainy/horror/night rooms |
| **`createRainGlassMaterial(opts)`** | Animated GLSL raindrop streaks + vertical wet trails + city bokeh tint | Melancholic windows, rainy cafes, midnight bedroom panes |
| **`createVolumetricGodRay(opts)`** | Soft Fresnel-edged light shaft with drifting GLSL dust turbulence | Attic/window moonbeams, sunrise reveals, royal spotlighting |
| **`createShockwaveRingVFX(opts)`** | Expanding radial energy wave with chromatic rim & impact fade (`update(t, t0, dur)`) | Plot-twist booms, slams, power awakenings, comic whiplash |
| **`createEnergyRibbonVFX(opts)`** | Seamless dual-phase flow-map glowing trail / slash / speed aura | Anime slashes, victory aura ribbons, portal swirls |
| **`createDissolveMaterial(opts)`** | Procedural noise erosion with hot glowing burn edge (`uProgress` 0->1) | Memory fades, glitch vanishes, supernatural monster reveals |
| **`createInstancedParticleField(opts)`** | 1-draw-call 3D particle swarm: `rain`, `dustMotes`, `confetti`, `embers`, `cashBills`, `sakura` | Atmosphere depth across every foreground/midground plane |

## 3. TSL (Three.js Shading Language) Forward-Compatibility Note

When upgrading episodes to `WebGPURenderer` (Three.js r180+):
- Keep shader math modular (`fresnel`, `dualPhaseFlow`, `hash21`) so each GLSL fragment block maps 1-to-1 to TSL node graphs (`normalView`, `positionViewDirection`, `time`, `mix`, `smoothstep`).
- On headless GitHub Actions Linux runners (CPU SwiftShader), **`WebGLRenderer` + GLSL** remains the fastest deterministic backend until headless Dawn/Vulkan CPU WebGPU stabilizes.
