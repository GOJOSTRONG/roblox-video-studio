---
type: skill-contract
name: blender-lpm-skill
description: Headless bpy & MCP low-poly game asset modeling with fixed triangle budgets, single palette materials, and measured render-inspect QA
status: active
---

# blender-lpm-skill - build budgeted low-poly game assets with headless bpy

One job: script, inspect, render-verify, and export stylized flat-shaded low-poly game assets in Blender using `scripts/lpm.py` with strict triangle budgets and single-palette textures.

## Inputs
- Working (this run): `../../../stages/02_plan/output/plan.md`
- Reference (every run): `SKILL.md`
- Reference (conditional, budgets & recipes): `references/budgets-and-style.md`, `references/recipes.md`, `references/qa-checklist.md`
- Reference (conditional, reference photo workflow): `references/reference-to-lowpoly.md`
- Reference (conditional, headless toolkit): `scripts/lpm.py`, `scripts/inspect_scene.py`, `scripts/render_views.py`

Do NOT load: `roblox-ui`, `roblox-audio`, `roblox-sfx`, or `rigging`.

## Process
1. Define a one-line budget brief (asset, real size in metres, triangle ceiling, palette cells, target engine).
2. Build reproducibly via headless Blender Python (`scripts/lpm.py` / `scripts/lpm_kit.py`), enforcing flat-shaded readability and a single palette material.
3. Run `scripts/inspect_scene.py`, `scripts/render_views.py`, and `scripts/gate_report.py` to visually and numerically verify geometry before exporting.

## Outputs
- Reproducible `bpy` generator script, QA render contact sheets, and exported low-poly mesh logged in `../../../stages/03_build/output/build_log.md`

## Check
Pass `references/qa-checklist.md`: measured triangle count within budget, single palette material with zero bleed, grounded pivot, and verified multi-angle renders.
