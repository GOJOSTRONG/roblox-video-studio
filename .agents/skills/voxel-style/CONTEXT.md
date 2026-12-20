---
type: skill-contract
name: voxel-style
description: Block-grid voxel art direction in Blender with stepped silhouettes, palette atlases, and chunk-friendly modular forms
status: active
---

# voxel-style - model grid-snapped voxel assets in Blender

One job: author readable, grid-snapped voxel characters, companions, and props in Blender using crisp palette atlases and stepped silhouettes.

## Inputs
- Working (this run): `../../../stages/02_plan/output/plan.md`
- Reference (every run): `SKILL.md`
- Reference (conditional, voxel grids & characters): `references/voxel-grid.md`, `references/voxel-characters.md`
- Reference (conditional, Roblox export): `../blender-roblox-pipeline/CONTEXT.md`

Do NOT load: `roblox-ui`, `roblox-audio`, or `roblox-sfx`.

## Process
1. Lock voxel unit size and silhouette grid before placing blocks; keep forms stepped rather than organically beveled.
2. Remove internal coplanar faces between adjacent voxels and merge cleanly so exported meshes stay well under triangle budgets.
3. Map voxel colors onto a single pixel-sharp color-swatch UV atlas (`Closest` / nearest-neighbor sampling, zero bleed) for single-MeshPart import.

## Outputs
- Grid-aligned voxel `.blend` / exported `.glb` & `.fbx` assets logged in `../../../stages/03_build/output/build_log.md`

## Check
Verify consistent voxel scale, zero internal hidden faces, zero UV color bleed between adjacent faces, and clean silhouette readability at gameplay distance.
