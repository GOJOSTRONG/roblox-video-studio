---
type: skill-contract
name: rigging
description: Blender armatures, bone hierarchies, IK/FK constraints, weight painting, and game-engine skeleton preparation
status: active
---

# rigging - build clean game-ready Blender armatures

One job: construct clean, deformation-tested Blender armatures (`ARM_<Asset>`) with engine-compatible bone naming, hierarchy, and normalized skin weights.

## Inputs
- Working (this run): `../../../stages/02_plan/output/plan.md`
- Reference (every run): `SKILL.md`
- Reference (conditional, rig archetypes): `references/humanoid-rig.md`, `references/mechanical-rig.md`

Do NOT load: `roblox-ui`, `roblox-audio`, `roblox-sfx`, or `materials`.

## Process
1. Confirm character/creature mesh is centered at origin with applied scale (`1, 1, 1`) and clean joint edge loops.
2. Build a single root bone hierarchy with consistent L/R naming, clean bone roll, and separated deform vs control bones where needed.
3. Bind with normalized weights (max 4 bone influences per vertex for real-time engines) and test extreme poses before animation.

## Outputs
- Rigged armature and skin-weighted mesh in `.blend` logged in `../../../stages/03_build/output/build_log.md`

## Check
Verify zero unnormalized/unweighted vertices, max 4 weights per vertex, clean deformation under extreme pose checks, and zero scale distortion on root/armature.
