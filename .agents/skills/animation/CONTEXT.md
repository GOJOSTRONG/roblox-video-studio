---
type: skill-contract
name: animation
description: Game-ready Blender keyframe animation, locomotion cycles, combat/action clips, Graph Editor polish, and NLA export baking
status: active
---

# animation - author and bake game-ready Blender animations

One job: author readable, loop-clean locomotion and action clips in Blender and bake them cleanly for game-engine export.

## Inputs
- Working (this run): `../../../stages/02_plan/output/plan.md`
- Reference (every run): `SKILL.md`
- Reference (conditional, motion guides): `references/walk-cycle.md`, `references/combat-animation.md`

Do NOT load: `roblox-ui`, `roblox-audio`, `roblox-sfx`, or `uv-workflow`.

## Process
1. Establish frame rate (30 or 60 FPS), contact/passing/high-point key poses, and readable silhouettes before spline polish.
2. Verify seamless loop continuity (first and last frames match cleanly without hitching) for idle/walk/run cycles.
3. Organize clips in Actions / NLA tracks and bake constraints/IK to deform bones before FBX/GLB export.

## Outputs
- Named Blender Actions / baked animation exports logged in `../../../stages/03_build/output/build_log.md`

## Check
Confirm loop continuity at seam frames, zero foot sliding or constraint pops after baking, and verified clip playback in the target engine.
