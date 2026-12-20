---
type: skill-contract
name: blender-modeler
description: Non-destructive Blender mesh modeling, blockouts, modifier stacks, collections, precision transforms, and geometry cleanup
status: active
---

# blender-modeler - build clean non-destructive Blender geometry

One job: construct and clean up 3D meshes in Blender using structured collections, non-destructive modifiers, and verified transforms.

## Inputs
- Working (this run): `../../../stages/02_plan/output/plan.md`
- Reference (every run): `SKILL.md`
- Reference (conditional, modifiers & collections): `references/modifier-stack.md`, `references/scene-organization.md`
- Reference (conditional, naming conventions): `../blender-director/references/naming-conventions.md`

Do NOT load: `roblox-ui`, `roblox-audio`, `roblox-sfx`, `rigging`, or `animation` unless deforming topology requires joint loops.

## Process
1. Establish collections (`COL_Reference`, `COL_Blockout`, `COL_Geo`, `COL_Collision`) and real-world scale before adding detail.
2. Build primary silhouettes first, keeping modifiers non-destructive (`Mirror`, `Array`, `Solidify`, `Bevel`, `WeightedNormal`) until export/bake.
3. Run geometry cleanup (merge by distance, recalculate outward normals, remove loose verts/edges, check non-manifold edges, apply scale/rotation) prior to UV unwrapping.

## Outputs
- Clean `.blend` scene or reproducible `bpy` modeling script logged in `../../../stages/03_build/output/build_log.md`

## Check
Verify zero unapplied non-uniform scale, outward-facing normals, zero non-manifold holes on closed meshes, and triangle count within budget.
