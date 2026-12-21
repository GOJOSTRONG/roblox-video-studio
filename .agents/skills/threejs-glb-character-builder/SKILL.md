---
name: threejs-glb-character-builder
description: Pure-Python zero-dependency 3D beveled R6 character & seamlessly-attached sculpted hair GLB builder (v4). Use whenever creating, fixing, or upgrading 3D Roblox-style character models so hair, crowns, capes, brooches, arms, hands, and shoes are 100% merged with zero floating parts, zero temple gaps, and exact ground-zero soles.
---

# Three.js v4 Merged 3D R6 Character & Attached-Hair GLB Builder

This skill documents the exact pure-Python geometry & glTF 2.0 `.glb` architecture (`scripts/build_v4_characters_glb.py`) that permanently eliminates **floating accessories, unattached hair, temple skin gaps, forehead dark bleed, and floating shoe gaps** without requiring Blender, `numpy`, or local `node_modules`.

## 1. Root Causes of "Floating Hair & Unattached Parts" (Solved Permanently in v4)

| Bug in Legacy v3 / Runtime Patches | Permanent Fix in v4 Pure-Python GLB Builder |
|---|---|
| Runtime `SphereGeometry` hair either poked dark spots through front forehead (`z > 0.65`) or exposed bright temple skin gaps (`x = ±0.69`) when pushed back | **Face-Clamped Temple-Wrapped Molded `ScalpCap` (`make_molded_scalp_dome`)** built directly inside `<Name>_Head -> <Name>_Hair` — clamps front face plane (`|vx| <= 0.56`) safely behind the forehead while smoothly flaring outward around both temples (`±0.81..±0.83 > Head ±0.69`)! |
| Flat blob/ball hair on secondary cast (Briggs, Stepmom, Tom) looked disconnected from head rotation | **Catmull-Rom Flattened-Diamond Sculpted Anime Hair Locks (`make_diamond_hair_lock`)** rooted deep inside `ScalpCap` and parented directly to `<Name>_Head -> <Name>_Hair` so every strand rotates 100% locked to the head bone! |
| Legacy `v3` shoe soles sat at model `Y = +0.11`, causing floating shadow gaps unless manually subtracted | **Exact Ground-Zero Soles (`minY == +0.0000`)**: `Leg_L/R` pivot at `Y = 2.00`, `Sole` (`h = 0.13`) at local `Y = -1.935` -> exact bottom `2.00 - 1.935 - 0.065 = 0.0000`! |
| Runtime crowns/brooches/capes drifted away during body lean or crouch | **Rigid Embedded Bone Parenting**: Crowns embed into `<Name>_Head` at `Y = 1.40` (sunk snugly into the hair crest); capes embed at `Torso` `(0, 1.90, -0.48)`; brooches/chains/buttons embed flush at `Z = +0.49..+0.53`; wrist cuffs/scarfs parent directly to `Arm_L/R`! |
| `find(/Head$/)` accidentally grabbed held tool heads (`GoldenHoe_Head`) | Strict deterministic bone names: `<Name>_Torso`, `<Name>_Head`, `<Name>_HeadMesh`, `<Name>_Hair`, `<Name>_Arm_L/R`, `<Name>_Leg_L/R`, `<Name>_HandSocket_L/R`, `<Name>_CrownSocket`. |

## 2. Exact Beveled R6 Model Space & Bone Hierarchy (Three.js Y-Up)

```
<Name>                                 pos [0, 0, 0], scale [1, tall, 1]
 ├── <Name>_Leg_L                      pos [-0.50, 2.00, 0]
 │    ├── <Name>_Pants_L               size (0.94, 1.56, 0.94) at (0, -0.78, 0)
 │    ├── <Name>_Shoe_L                size (0.98, 0.34, 1.18) at (0, -1.72, +0.10)
 │    └── <Name>_Sole_L                size (1.02, 0.13, 1.22) at (0, -1.935, +0.10) => exact minY = 0.0000
 ├── <Name>_Leg_R                      pos [+0.50, 2.00, 0] (mirrored)
 └── <Name>_Torso                      pos [0, 2.00, 0]
      ├── <Name>_TorsoMesh             size (2.00*sw, 2.00, 1.04) at (0, +1.00, 0)  [X:±1.00, Y:0..2.00, Z:±0.52]
      ├── <Outfit Details>             flush collars, V-neck, chains, brooches, belts, billowing 2-sided cape
      ├── <Name>_Arm_L / _Arm_R        pos [±(1.00*sw + 0.49), 1.72, 0]
      │    ├── <Name>_Sleeve_L/R       size (0.94, 1.48, 0.94) at (0, -0.46, 0)
      │    ├── <Name>_Hand_L/R         size (0.86, 0.50, 0.86) at (0, -1.43, 0)
      │    └── <Name>_HandSocket_L/R   empty grip socket at (0, -1.43, +0.06)
      └── <Name>_Head                  pos [0, 2.02, 0]
           ├── <Name>_Neck             cyl r=0.35, h=0.28 at (0, +0.06, 0)
           ├── <Name>_HeadMesh         beveled (1.38, 1.32, 1.30) at (0, +0.68, 0) [single primitive, front +Z UV!]
           ├── <Name>_CrownSocket      empty socket at (0, 1.30, 0)
           ├── <Name>_Hair             100% rigid hair group: ScalpCap + Front Bangs + Side/Temple Locks + 9-Lock Back Curtain
           └── <Name>_Crown (optional) embedded into hair crest at (0, 1.40, -0.04) — toggleable via `.visible`
```

## 3. Core Geometry Formulas (Exact Math)

1. **Exact Minkowski-Sum Beveled R6 Box (`make_beveled_box`):**
   - Clamp bevel radius `r = min(bevel, sx*0.46, sy*0.46, sz*0.46)` ONCE before building the 1D grids (`inner = half - r`).
   - For every surface sample `P` on the subdivided cube, find closest point `C` on inner core `[-hx..hx, -hy..hy, -hz..hz]`, normalize `N = (P - C) / |P - C|`, and output `V = C + N * r`.
   - **Single-Primitive Front-Only Face UV (`front_face_uv=True`):**
     - Front `+Z` vertices (`nz > 0.42`): `u = clamp(0.5 + vx / 1.32, 0.01, 0.99)`, `v = clamp(0.5 - vy / 1.24, 0.01, 0.99)` (glTF top-down `flipY = false`).
     - All side/top/bottom/back vertices: `(0.01, 0.01)` — samples pure solid skin corner pixel!
     - Because `HeadMesh` stays a **single glTF primitive**, Three.js `GLTFLoader` creates a single `THREE.Mesh` compatible with `setFace()` out-of-the-box!
2. **Face-Clamped Temple-Wrapped Scalp Dome (`make_molded_scalp_dome`):**
   - Subdivided icosphere (`subdivisions = 3`), placed at `(0, 0.96, -0.07..-0.08)` inside `<Name>_Head`.
   - Smooth temple flare:
     ```python
     t_side = clamp((abs(vx) - 0.56) / 0.36, 0.0, 1.0)
     t_smooth = t_side * t_side * (3.0 - 2.0 * t_side)
     max_z = face_clamp_z + temple_wrap * t_smooth
     if vz > max_z and vy < face_clamp_y:
         blend = clamp((face_clamp_y - vy) / 0.16, 0.0, 1.0)
         vz = vz * (1.0 - blend) + max_z * blend
     ```
   - Guarantees `scalpX = ±0.81..±0.83 > Head ±0.69` (zero temple gap) while keeping the front face plane safely behind `z = +0.65` (zero forehead bleed).
3. **Flattened-Diamond Tapered Hair Locks (`make_diamond_hair_lock`):**
   - Evaluate 4D Catmull-Rom spline `(x, y, z, r)` with outward-anchored Frenet frame (zero twist-flipping!).
   - Sweep 4-point flattened anime diamond profile `[(0, +0.088), (+0.125, +0.012), (0, -0.058), (-0.125, +0.012)]`, cap root inside `ScalpCap`, and taper tip to a sharp 3D point.

## 4. Production v4 Cast & Regeneration Commands

Production models live in `assets/characters/`:
- `stepmom_queen_v4.glb` — Queen Evelyn (plum-silk side-parted royal hair + high chignon bun + embedded 5-point gold/ruby crown + royal velvet cape + crimson brooch)
- `briggs_prince_v4.glb` — Prince Briggs (swept espresso-navy anime bangs + spiky crown crest + chunky gold chain/medallion + epaulettes + burgundy cape)
- `valley_tom_v4.glb` — Valley Mentor Tom (tousled salt-and-pepper hair with silver streaks + forest wool mantle/cloak + leather bandolier + belt pouch)
- `king_gary_v4.glb` — King Gary (iconic sandy-blonde 7-bang anime hair + ahoge + embedded toggleable royal crown + cardigan/denim textures + left-wrist red scarf)

**Build & Validate locally in <1 second:**
```bash
python3 scripts/build_v4_characters_glb.py
```

**Three.js Integration (`createGroundedRig` compatibility):**
- Match v4 bone names first (`find(/_v[34]_Head$/i) || find(/Head$/)`).
- For `v4` GLBs, `FOOT_SOLE_LOCAL_Y = 0.0` (exact ground-zero soles — auto-detect via `/_v4_/i.test(rootName) ? 0.0 : 0.11` so legacy `v3` and new `v4` models coexist seamlessly!).
- Do NOT attach runtime hair spheres or procedural wigs onto `v4` GLBs — their sculpted 3D hair is already permanently merged inside `<Name>_Head -> <Name>_Hair`.

## 5. Mandatory 360° + Articulation Turnaround QA Gate

Whenever adding or modifying a character in `build_v4_characters_glb.py`, ALWAYS render and visually inspect the **3-sheet Turnaround QA** (`projects/v4-cast-turnaround-qa` via `mode=gate2`, `glscale=1.0`):
1. `gate2-v4-front-34.png`: Front Close-Up + 3/4 Full-Body Hero (verifies face UV alignment, bangs above eyes, grounded shoes on floor grid).
2. `gate2-v4-side-back.png`: 90° Side Temple Check + Back Full-Body Silhouette (verifies ZERO temple skin gap, ZERO forehead bleed, full back hair curtain & flush cape seam).
3. `gate2-v4-articulation.png`: Dynamic Pose Stress Test (head rotated `±28°` yaw & `±16°` pitch, arms raised `65°`, legs striding — proves hair, crown, cape, cuffs, and scarf stay 100% rigidly merged during animation!).
