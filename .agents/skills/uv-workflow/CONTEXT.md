---
type: skill-contract
name: uv-workflow
description: Production UV unwrapping, seam placement, texel density, trim sheets, and pixel-sharp atlas packing in Blender
status: active
---

# uv-workflow - unwrap and pack engine-ready UVs in Blender

One job: produce distortion-free, properly padded UV layouts with consistent texel density (or bleed-free palette atlas UVs) ready for baking and engine import.

## Inputs
- Working (this run): `../../../stages/02_plan/output/plan.md`
- Reference (every run): `SKILL.md`
- Reference (conditional, texel density & trim sheets): `references/texel-density.md`, `references/trim-sheets.md`

Do NOT load: `roblox-ui`, `roblox-audio`, `roblox-sfx`, `rigging`, or `animation`.

## Process
1. Confirm geometry cleanup and applied transforms before unwrapping.
2. Place seams along hard edges and hidden silhouettes; pack islands with adequate bleed margin (or map face clusters cleanly into swatch cells for palette atlases).
3. Verify zero unintended overlaps (except intentional mirrored/trim/swatch regions) and consistent texel density.

## Outputs
- Unwrapped mesh with verified `UVMap` channels recorded in `../../../stages/03_build/output/build_log.md`

## Check
Confirm active UV layer exists, islands stay inside `[0, 1]` UV space with safe padding, and checkerboard/atlas inspection shows zero stretching or color bleed.
