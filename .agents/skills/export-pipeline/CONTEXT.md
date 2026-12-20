---
type: skill-contract
name: export-pipeline
description: Verified Blender export to FBX, GLTF/GLB, OBJ, USD, and Alembic with scale, axis, pivot, texture, and animation checks
status: active
---

# export-pipeline - deliver verified FBX/GLB/OBJ exports from Blender

One job: export validated Blender assets to engine-ready FBX, GLB/GLTF, OBJ, or USD files with verified scale, axis orientation, embedded textures, and animations.

## Inputs
- Working (this run): `../../../stages/02_plan/output/plan.md`
- Reference (every run): `SKILL.md`
- Reference (every run, pre-export gate): `../asset-optimization/CONTEXT.md`
- Reference (conditional, engine specifics): `references/engine-import.md`, `../blender-director/references/validation-checklist.md`
- Reference (conditional, Roblox target): `../blender-roblox-pipeline/CONTEXT.md`

Do NOT load: `roblox-ui`, `roblox-audio`, or `roblox-sfx`.

## Process
1. Confirm `asset-optimization` validation passed before exporting.
2. Apply target-engine format settings (`.glb` with embedded images or `.fbx` with `Path Mode = COPY`, `Embed Textures = True`, `-Z Forward`, `Y Up`, `Add Leaf Bones = False`).
3. Re-import the exported file into a fresh Blender scene (and/or target engine) to verify dimensions, orientation, textures, and animation tracks.

## Outputs
- Verified `.glb` / `.fbx` / `.obj` artifacts and export settings logged in `../../../stages/03_build/output/build_log.md`

## Check
Confirm the re-imported file matches expected bounding box, upright orientation, intact textures/materials, and zero missing bones or broken normals.
