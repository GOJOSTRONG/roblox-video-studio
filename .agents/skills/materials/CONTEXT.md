---
type: skill-contract
name: materials
description: Blender PBR Principled BSDF and stylized shader authoring, material reuse, and game-engine-compatible texture slots
status: active
---

# materials - author clean PBR and stylized Blender materials

One job: build reusable, engine-compatible Principled BSDF materials and stylized/palette shading setups in Blender with minimal draw calls.

## Inputs
- Working (this run): `../../../stages/02_plan/output/plan.md`
- Reference (every run): `SKILL.md`
- Reference (conditional, recipes & procedural nodes): `references/surface-recipes.md`, `references/procedural-patterns.md`

Do NOT load: `roblox-ui`, `roblox-audio`, `roblox-sfx`, `rigging`, or `animation`.

## Process
1. Keep material slot count minimal (1 atlas material per low-poly/voxel prop where possible) and author on standard `Principled BSDF` inputs (`Base Color`, `Metallic`, `Roughness`, `Normal`).
2. Keep PBR values physically plausible (dielectric vs metallic separation, sensible roughness ranges) or bake procedural shader nodes down to image textures before engine export.
3. Pack or embed external textures cleanly so exported `.glb`/`.fbx` files carry every required map.

## Outputs
- Assigned Blender materials and baked/packed texture maps logged in `../../../stages/03_build/output/build_log.md`

## Check
Confirm every mesh face maps to an intended material slot, unused material slots are purged, and procedural-only nodes are baked before GLB/FBX export.
