---
type: skill-contract
name: asset-optimization
description: Pre-export Blender QA gate for triangle budgets, topology cleanup, UV utilization, material counts, LODs, and naming
status: active
---

# asset-optimization - validate and optimize Blender assets before export

One job: run the pre-export optimization and validation gate so every exported asset meets triangle, material, UV, transform, and topology budgets.

## Inputs
- Working (this run): `../../../stages/02_plan/output/plan.md`
- Reference (every run): `SKILL.md`
- Reference (conditional, budgets & checklists): `../blender-director/references/polycount-budgets.md`, `../blender-director/references/validation-checklist.md`, `references/lod-strategies.md`

Do NOT load: `roblox-ui`, `roblox-audio`, `roblox-sfx`, or `animation`.

## Process
1. Measure evaluated triangle count, vertex count, material slot count, texture resolution, and bounding-box dimensions.
2. Eliminate hidden internal faces, duplicate vertices, zero-area faces, flipped normals, and redundant material slots; build LODs if required.
3. Verify applied transforms (`Scale = (1, 1, 1)`), clean pivot position, and compliant naming.

## Outputs
- Measured optimization report and cleaned `.blend` asset recorded in `../../../stages/03_build/output/build_log.md`

## Check
Pass every gate in `../blender-director/references/validation-checklist.md`: triangle budget met, transforms applied, normals outward, zero stray helper objects.
