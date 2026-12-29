---
name: r6-pro-layered-cast
description: >-
  CahBoo-grade classic 6-part blocky R6 character architecture dressed with
  chunky 3D layered outfits, gear, sculpted blocky shoes (minY=0.0000), and
  reshaped 12-point ribbon anime hair — strictly ZERO SkinnedMesh, ZERO torso
  cuts, ZERO elbow/knee cuts, and 1-draw-call InstancedMesh R6 crowds.
  Use whenever creating or dressing characters for CahBoo-style Roblox 3D
  storytelling shorts or mini-episodes.
---

# R6-Pro Layered Gear Cast Skill (`CahBoo` Standard)

This skill implements the proven character architecture of viral Roblox 3D story animators like **CahBoo**: pure **6-part classic blocky R6** rigs (1-piece solid torso, straight crisp blocky arms & legs = **0 torso splits, 0 elbow/knee cuts, 0 SkinnedMesh!**) elevated to movie quality with **chunky 3D layered gear, sculpted blocky shoes, and smooth sculpted multi-layer anime hair**.

---

## 1. Core Architecture Laws

1. **Pure 6-Part Classic Blocky R6 (`Head`, `Torso`, `Arm_L`, `Arm_R`, `Leg_L`, `Leg_R`):**
   - `Pelvis` (`Y = 2.00`) -> `Torso` (`TorsoSolid`: `2.00*sw × 2.02 × 1.04` crisp beveled block, `0` horizontal waist splits!).
   - `Arm_L` / `Arm_R` (`0.84 × 1.90 × 0.84` crisp 1-piece straight blocky arms, `0` elbow cuts!) + `HandSocket_L/R` at bottom grip (`0, -1.56, +0.20`) so props (staffs, swords, scrolls, potions, books) lock rigidly to hands.
   - `Leg_L` / `Leg_R` (`0.90 × 1.62 × 0.90` crisp 1-piece straight blocky legs, `0` knee cuts!) ending cleanly atop **sculpted blocky-stylized 3D sneakers/boots** (`Sole_L/R` at exact `minY == 0.0000`).
2. **Rich 3D Layered Clothing & Painted Cloth/Armor Textures (ZERO Flat Plastic Swatches!):**
   - Never rely on thin flat decals OR untextured solid-RGB blocks — combine chunky 3D silhouette pieces (`Vest`, `RobeCoat`, `BeltWithVials`, `ShoulderPauldrons`, `ChestPlate`, `Cape`, `Gauntlets`) WITH **`512×512` painted fabric, stitched-leather, embroidered-trim, and weathered-armor albedo textures** (cloth folds, seam AO darkening, gold embroidery, fine metal edge scratches) so characters read like handcrafted fantasy art instead of smooth plastic toys!
   - **Arm Layers:** Chunky sleeve cuffs, wristbands/scarves, steampunk gauntlets, vambraces with metallic edge wear.
   - **Head Layers:** Box-contoured superquadric dark-root skull liner (sealing 100% of beveled `HeadMesh` corners from EVERY overhead/3/4 angle!) + 26–36 smooth **12-point cambered crescent hair ribbons** with procedural `512×512` angel-ring strand texture + 3D goggles, hats, or crowns!
3. **100% Compatibility with `v12_acting_rig.js` & `r6_cartoon_acting.js`:**
   - Keep standard suffixes (`_Pelvis`, `_LowerTorso`, `_UpperTorso`, `_TorsoSolid`, `_Neck`, `_Head`, `_HeadMesh`, `_Shoulder_L/R`, `_HandSocket_L/R`, `_Hip_L/R`, `_Ankle_L/R`, `_Sole_L/R`, `_CapePivot`, `_AhogePivot`, `_ScarfTailPivot`) so both `r6_cartoon_acting.js` and `v12_acting_rig.js` bind effortlessly!
4. **Strict Automated Seam & Grounding Check:**
   - Run `python3 .agents/skills/seamless-hidden-joints/scripts/audit_glb_joint_seams.py assets/characters/*_r6pro.glb --strict` — MUST report **`BLOCKY_SEAMLESS_OK`** (`0` SkinnedMesh, `solid_torso=True`, `0` exposed joint balls, `soleMinY == 0.0000`).
