---
name: seamless-hidden-joints
description: >-
  Permanent character modeling, rigging, shading, and Three.js runtime rules to
  hide torso splits and limb joint cuts (waist/chest horizontal seams, double-bevel
  V-grooves, elbow/shoulder/hip/knee/wrist gaps, UV pattern breaks, and exposed
  ball-socket spheres) and keep them completely hidden at rest and in motion.
  Use whenever creating, upgrading, baking, rigging, shading, animating, or
  QA-auditing any 3D character GLB or Three.js/Blender video scene.
---

# Seamless Hidden Torso & Joint Cuts Skill

This skill permanently eliminates visible **torso splits** (the horizontal cut across the middle of shirts/jackets between `LowerTorso` and `UpperTorso`) and **joint cuts** (hard box-on-box creases, gaps, UV pattern breaks, and exposed ball-socket spheres at shoulders, elbows, wrists, hips, knees, and ankles), keeping all mechanical joints hidden both at asset creation time and at runtime.

---

## 1. Non-Negotiable Law (Zero Visible Cuts)

1. **NEVER ship a character with a visible horizontal torso cut.** A shirt, cardigan, hoodie, jacket, or tunic MUST read as ONE continuous garment across the chest and waist — never two stacked beveled boxes meeting in a dark V-groove.
2. **NEVER expose rigid box-on-box limb cuts or ball-joint spheres.** Shoulders, elbows, wrists, hips, knees, and ankles MUST stay hidden via continuous skinned meshes, overlapping garment geometry, or runtime seam-hiding — never hard split cylinders/boxes or stretched-UV spheres popping out at bends.
3. **If a visual target exceeds procedural 3D rig capability** (for example, fluid hand-drawn 2D sakuga animation), **tell the user honestly upfront** rather than forcing extreme rigid-box bends that break joints open and disappoint on playback.

---

## 2. Pillar 1 — Asset-Level Fix (Permanent Continuous Skinned Meshes)

When building or upgrading characters (Blender 5.3.1 headless PBR baker OR pure-Python glTF 2.0 `.glb` builder):

1. **Single Continuous Skinned Torso (`glTF skin` + `JOINTS_0`/`WEIGHTS_0`):**
   - Replace separate rigid `LowerTorsoGeo` + `UpperTorsoGeo` stacked beveled boxes with **ONE single watertight torso mesh** running uninterrupted from pelvis hem (`Y=0.0`) to collar (`Y=2.02`).
   - Add **5–7 horizontal edge loops** through the waist/mid-torso (`Y = 0.45, 0.70, 0.90, 1.10, 1.35`) with smooth cosine-blended vertex weights across `[Pelvis, LowerTorso, UpperTorso]`.
   - Use **ONE continuous top-to-bottom UV map** across the entire torso so plaids, stripes, buttons, pockets, and fabric weaves flow cleanly with **zero waist break**.
   - Keep **smooth weighted normals** across all waist loops (zero split edges along the mid-torso).
2. **Continuous Skinned Sleeves & Trouser Legs:**
   - Build each arm (`Shoulder -> UpperArm -> Elbow -> Forearm`) and each leg (`Hip -> Thigh -> Knee -> Shin`) as **ONE continuous skinned tube/sleeve mesh** with a **3-to-5-loop bend fan** around the elbow/knee weighted smoothly between parent and child bones (in Blender: `Armature` modifier + `Preserve Volume` / `CORRECTIVE_SMOOTH` before baking/exporting).
   - **Ban exposed `ShSph` / `ElSph` / `HipSph` / `KnSph` plug spheres** between separate rigid boxes on all newly built skinned characters.
3. **Diegetic Garment Seam Concealers (Tailored Clothing Overlaps):**
   - Hide anatomical transitions where clothing naturally overlaps:
     - **Waist / Hips:** Jacket bottom hem, untucked shirt skirt, belt, sash, or apron waistband overlapping the top of trousers.
     - **Shoulders:** Dropped sleeve caps, jacket shoulder seams, epaulettes/pauldrons, collars, or vests hugging the torso silhouette flush (`overlap >= 0.08` units inward, zero hollow gap).
     - **Wrists & Ankles:** Rolled sleeve cuffs, wristbands/scarves, trouser cuffs, and shoe collars overlapping the limb shaft cleanly.

---

## 3. Pillar 2 — Shading, UV & Shadow Anti-Cut Discipline

Even subtle geometry seams turn into stark black cut lines if shadows or screen-space AO amplify them:

1. **Zero Independent Per-Half `box_uv`:** Never apply independent `0..1` UVs to stacked torso or limb halves — patterned shirts (plaid, stripes, knit) will visibly slice in half. Always share continuous garment-space UVs.
2. **Zero False Joint Self-Shadowing:** On any overlapping interior joint bridge/cap/pelvis core mesh, set **`mesh.castShadow = false`** so inner connectors never cast black shadow-acne rings onto outer shirts, sleeves, or pants. Keep directional `shadow.normalBias >= 0.035`.
3. **Restrained Screen-Space AO on Close-Ups:** Keep cavity AO (`uAOStrength <= 0.18` on medium/close-up character shots) so subtle torso curvature never renders as a black ink line across the belly/chest.

---

## 4. Pillar 3 — Runtime Three.js Seam-Hider (Mandatory for Legacy Rigid `v9` GLBs)

Whenever any scene still loads legacy rigid-box `v9` GLBs (`gary_v9.glb`, `briggs_v9.glb`, `pearl_v9.glb`, `tom_v9.glb`) before they are replaced by continuous skinned `v10/v12` GLBs, ALWAYS apply **[`hide_runtime_seams.js`](./scripts/hide_runtime_seams.js)** right after `bindV9ArticulatedRig(...)`:

```js
import {
  applySeamlessJointHider,
  enforceHiddenJointLimits,
} from '../../../.agents/skills/seamless-hidden-joints/scripts/hide_runtime_seams.js';

// 1. Once after loading & binding a legacy v9 rig:
const seamCtrl = applySeamlessJointHider(garyRig, {
  unifyTorsoShell: true,      // replaces split LowerTorso+UpperTorso V-groove with 1 continuous garment mesh!
  hideJointCapShadows: true,  // stops ShCap/ElCap/KnCap/SpineJoint from casting dark seam rings
  recessBallCaps: 0.88,       // keeps spherical plugs hidden inside sleeves/trousers (never bulging out)
  addGarmentCuffs: true,      // subtle color-matched shoulder/elbow/hip/knee overlap collars
});

// 2. Inside renderFrame(t) right AFTER applying your pose:
enforceHiddenJointLimits(garyRig, seamCtrl);
```

What `applySeamlessJointHider` guarantees automatically on legacy `v9` characters:
- **Zero Horizontal Torso Cut:** Hides the split `LowerTorsoMesh` + `UpperTorsoMesh` + `SpineJoint` double-bevel V-groove and mounts ONE continuous seamless torso mesh (`height = 2.04`, matching exact garment material & single uninterrupted UV) while preserving buttons, V-neck shirt, medallion, epaulettes, belt buckle, and cape!
- **Zero Split-Torso Cracking During Animation:** Transfers any `upperTorso` bend smoothly onto `lowerTorso` + `pelvis` and zeroes the relative `LowerTorso -> UpperTorso` split angle when `unifyTorsoShell` is active, so the single continuous torso bends, leans, and twists cleanly without EVER cracking open!
- **Hidden Limb Joint Cuts:** Suppresses `castShadow` on all inner joint spheres (`ShCap`, `ElCap`, `WrCap`, `HipCap`, `KnCap`, `AnkCap`, `PelvisGeo`, `SpineJoint`), recesses exposed ball caps (`0.88×`) so they never bulge outside sleeve/pant walls, and bridges elbow/knee/shoulder creases cleanly without black self-shadow rings.

---

## 5. Pillar 4 — Automated GLB Audit & Mandatory Gate 2 Visual Check

1. **Run the Automated GLB Seam Auditor** on every character GLB before committing or rendering:
   ```bash
   python3 .agents/skills/seamless-hidden-joints/scripts/audit_glb_joint_seams.py assets/characters/gary_v9.glb
   ```
   - Exits non-zero (strict mode `--strict`) if a character has unskinned rigid torso splits (`TORSO_CUT_RIGID_SPLIT`), unskinned limb splits (`LIMB_CUT_RIGID_SPLIT`), or exposed ball-socket spheres (`EXPOSED_JOINT_BALL`), telling you whether the asset needs skinned upgrade OR mandatory runtime `applySeamlessJointHider(...)`.
2. **Mandatory Gate 2 Visual Seam Gate (Hard Fail Rule):**
   - Every Gate 2 contact sheet MUST include:
     - **Front chest/torso close-up** (checking for ANY horizontal waist/chest slice line or UV pattern break).
     - **Dynamic `>= 60°` bent-arm & bent-knee action frame** (checking for ANY exposed elbow/knee/shoulder cut, hollow gap, or stretched ball sphere).
   - **AUTOMATIC FAIL:** If ANY torso cut or joint cut is visible on rendered frames, **STOP and fix before cloud rendering!**
