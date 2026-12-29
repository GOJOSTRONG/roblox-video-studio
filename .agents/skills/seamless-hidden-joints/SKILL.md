---
name: seamless-hidden-joints
description: >-
  Permanent crisp blocky Roblox character modeling, rigging, shading, and Three.js
  runtime rules to hide torso splits and limb joint cuts (waist/chest horizontal
  seams, double-bevel V-grooves, elbow/shoulder/hip/knee/wrist gaps, UV pattern
  breaks, and exposed ball-socket spheres) WITHOUT rubbery SkinnedMesh deformation.
  Use whenever creating, upgrading, baking, rigging, shading, animating, or
  QA-auditing any 3D character GLB or Three.js/Blender video scene.
---

# Seamless Hidden Torso & Joint Cuts Skill (Crisp Blocky Roblox Standard)

This skill permanently eliminates visible **torso splits** (the horizontal cut across the middle of shirts/jackets between `LowerTorso` and `UpperTorso`) and **joint cuts** (hard V-grooves, gaps, UV pattern breaks, and exposed ball-socket spheres at shoulders, elbows, wrists, hips, knees, and ankles) **while keeping the classic crisp blocky Roblox silhouette — strictly NO rubbery `SkinnedMesh` noodle bending!**

---

## 1. Non-Negotiable Laws (Crisp Blocky, Zero Visible Cuts)

1. **NO Rubbery `SkinnedMesh` Noodle Limbs:** Keep classic crisp rigid blocky Roblox geometry — never bend blocky arms/legs like soft rubber tubes.
2. **1-Piece Solid Blocky Torso (Zero Horizontal Waist/Chest Cut):** A character's torso MUST be **ONE solid beveled block** (`TorsoSolid` on `LowerTorso`) with ONE unbroken top-to-bottom garment UV map (plaids, knit, jackets, and aprons NEVER split across the waist!). Keep `UpperTorso` locked to `0` relative rotation on 1-piece torsos (transferring all spine lean/twist/crouch cleanly onto `Pelvis` + `LowerTorso`).
3. **Rigid Blocky Limbs with Flush Mating Ends & Recessed Hidden Hinges:**
   - Upper and lower rigid limb blocks (`UpperArm`/`Forearm`, `Thigh`/`Shin`) MUST share **exact matched cross-sections** (`0.82×0.82` arms, `0.88×0.88` legs) with **zero-bevel flush mating ends (`bevel_bot=0` on upper, `bevel_top=0` on lower)** and **continuous split UVs** (`0.00–0.58` upper, `0.58–1.00` lower) so at `0°` rest there is **ZERO horizontal V-groove cut and ZERO texture break**!
   - Place a tight **recessed horizontal axis hinge cylinder (`HiddenHinge`)** strictly INSIDE the limb width (`radius < half_width - 0.015`, `castShadow = false`) so it is **100% invisible at rest** and cleanly closes the outer wedge on `60°–115°` bends with **zero exposed ball-socket spheres**!
4. **Tailored Garment Overlaps & Sculpted 3D Shoes:** Hide anatomical transitions using belts, collars, sleeve cuffs, wrist scarves, and sculpted blocky-stylized 3D shoe collars tucked neatly under trouser cuffs (`minY == 0.0000`).
5. **Capability Honesty First:** If a reference style (e.g. hand-drawn 2D sakuga) exceeds what blocky procedural Three.js rigs can authentically match, say so honestly upfront before building.

---

## 2. Shading & Shadow Anti-Cut Discipline

1. **Zero False Joint Self-Shadowing:** Set **`castShadow = false`** on ALL `*_HiddenHinge_*` inner connectors (and legacy `*Cap*`/`*Joint*` spheres) so internal bridges NEVER cast dark black seam lines onto shirts, sleeves, or pants. Keep directional `shadow.normalBias >= 0.035`.
2. **Continuous Unbroken UVs:** Never use separate `0..1` `box_uv` halves on stacked torso segments — use ONE solid `TorsoSolid` block (and continuous `512×512` two-tone fabric textures for aprons/skirts).
3. **Restrained Screen-Space AO on Close-Ups:** Keep cavity AO (`uAOStrength <= 0.18` on close-ups) so gentle beveled seams never render as harsh dark lines.

---

## 3. Runtime Three.js Seam-Hider (`hide_runtime_seams.js`)

- **On New `v10` Blocky GLBs (`gary_v10`, `briggs_v10`, `pearl_v10`, `tom_v10`):** `bindV9ArticulatedRig` (and `applySeamlessJointHider`) automatically disables `castShadow = false` on all `HiddenHinge` meshes and folds `upperTorso` bends onto `lowerTorso` so the 1-piece solid torso moves with zero shear!
- **On Legacy Rigid `v9` GLBs (`gary_v9`, `briggs_v9`, etc.):** ALWAYS call **[`hide_runtime_seams.js`](./scripts/hide_runtime_seams.js)** (`applySeamlessJointHider(rig)` + `enforceHiddenJointLimits(rig, ctrl)`) to replace the split `LowerTorsoMesh`/`UpperTorsoMesh` V-groove with a 1-piece solid blocky torso shell, disable cap self-shadows, and hide exposed joint balls!

---

## 4. Automated GLB Audit & Mandatory Gate 2 Visual Check

1. **Run the Automated GLB Seam Auditor** on every character GLB before committing:
   ```bash
   python3 .agents/skills/seamless-hidden-joints/scripts/audit_glb_joint_seams.py assets/characters/*_v10.glb --strict
   ```
   - Verifies: **1-piece solid blocky torso (`TorsoSolid` — zero `LowerTorsoMesh`+`UpperTorsoMesh` split)**, **ZERO rubbery `SkinnedMesh`**, **ZERO exposed ball-socket spheres (`ShCap`/`ElCap`/`KnCap`/`SpineJoint`)**, and **recessed `HiddenHinge` bridges**!
2. **Mandatory Gate 2 Visual Seam Gate (Hard Fail Rule):**
   - Inspect a **front torso close-up** + **`>= 75°` bent elbow/knee stress frame** + **macro shoe & hair close-up**.
   - **AUTOMATIC FAIL:** Any visible horizontal torso cut, UV seam break, exposed ball sphere, or rubbery noodle deformation MUST be fixed before rendering!
