---
type: skill-contract
name: blender-roblox-pipeline
description: Headless Blender 4.x/5.x bpy batch baking, swatch UV atlases, SurfaceAppearance PBR, rigs, and verified GLB/FBX export to Roblox Studio
status: active
---

# blender-roblox-pipeline - bake and export Blender 5.x assets for Roblox Studio

One job: author Blender 4.x/5.x headless `bpy` scripts and export verified `.glb`/`.fbx` meshes, swatch atlases, PBR maps, and rigs that import cleanly into Roblox Studio.

## Inputs
- Working (this run): `../../../stages/02_plan/output/plan.md`
- Reference (every run): `SKILL.md`
- Reference (conditional, live in-repo baker pattern): `../../../scripts/bake_stylized_eggs.py`
- Reference (conditional, pre-export & format checks): `../asset-optimization/CONTEXT.md`, `../export-pipeline/CONTEXT.md`

Do NOT load: `roblox-ui`, `game-ui-ux`, `roblox-audio`, `roblox-sfx`, or unrelated server Luau services.

## Process
1. Confirm target Roblox `MeshPart` triangle budget (`<= 10,000` standard), stud dimensions, pivot convention, and texture strategy (single pixel-sharp swatch atlas vs `SurfaceAppearance` PBR).
2. Author Blender 4.x/5.x-safe `bpy` scripts (no removed `use_auto_smooth`, dynamic EEVEE engine check, applied scale/rotation, outward normals, max 4 bone weights/vertex).
3. Export `.glb` / `.fbx` with embedded textures and re-import into a clean headless Blender scene to verify bounds, orientation, material count, and UV/texture integrity.

## Outputs
- Headless `bpy` bake/export script and verified `.glb` / `.fbx` / atlas artifacts logged in `../../../stages/03_build/output/build_log.md`

## Check
Verify re-imported `.glb`/`.fbx` passes triangle count, single-`MeshPart` material count (when targeted), upright `+Y` orientation, non-empty embedded textures, and visually inspect the imported `MeshPart` in Roblox Studio during `04_verify`.
