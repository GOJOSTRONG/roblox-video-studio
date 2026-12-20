---
type: skill-contract
name: blender-director
description: Plan Blender 3D asset pipelines, polycount budgets, reference-image matching, MCP coordination, and QA validation gates
status: active
---

# blender-director - orchestrate Blender 3D asset production

One job: turn a 3D asset brief or reference image into a scoped Blender production brief (budget, style, export target, specialist sequence) before geometry edits begin.

## Inputs
- Working (this run): `../../../stages/02_plan/output/plan.md`
- Reference (every run): `SKILL.md`
- Reference (conditional, pipeline & routing): `references/asset-pipeline.md`, `references/skill-routing.md`, `references/polycount-budgets.md`
- Reference (conditional, reference image match): `references/reference-image-match.md`, `references/reference-analysis-template.md`, `references/visual-match-checklist.md`
- Reference (conditional, Blender MCP): `references/mcp-integration.md`, `references/mcp-tools.md`

Do NOT load: `roblox-ui`, `game-ui-ux`, `roblox-audio`, `roblox-sfx`, or unrelated server Luau scripts.

## Process
1. Classify the asset purpose, target platform (Roblox / general game engine), style (`voxel-style`, `blender-lpm-skill`, or general modeling), triangle budget, and export format (`.glb` / `.fbx`).
2. Route to only the specialist Blender skills needed in pipeline order (`blender-modeler` -> `uv-workflow` -> `materials` -> `rigging` -> `animation` -> `asset-optimization` -> `export-pipeline` / `blender-roblox-pipeline`).
3. Enforce `references/validation-checklist.md` before final export.

## Outputs
- Scoped Blender production brief and exported asset paths recorded in `../../../stages/03_build/output/build_log.md`

## Check
Confirm the brief specifies target dimensions, triangle budget, pivot/up-axis convention, material/atlas strategy, and passes `references/validation-checklist.md` before handoff.
