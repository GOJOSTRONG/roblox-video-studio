---
name: blender-headless-pbr-baker
description: >-
  Headless Blender 5.3.1 Cycles PBR texture baking & high-craft GLB asset pipeline
  on GitHub Actions (zero local GPU needed). Builds 24-32 segment beveled meshes with
  Weighted Normals (6,000-9,500 tris/hero prop), smart-UV unwraps, Cycles-bakes real
  1024x1024 Albedo + packed ORM (AO/Roughness/Metallic) + Tangent Normal maps into
  glTF 2.0 .glb assets, and renders a 4-panel Cycles turnaround + PBR map QA sheet.
  Use whenever creating or upgrading hero props, architectural sets, or characters
  from flat swatches to baked PBR quality.
---

# Headless Blender 5.3.1 Cycles PBR Baker (`v12`)

This skill upgrades studio 3D assets from flat color swatches to **Cycles-baked PBR `.glb` models** (`Albedo + packed ORM [AO/Roughness/Metallic] + Tangent Normal`) using headless **Blender 5.3.1** on GitHub Actions (reusing the cached `blender-linux-x64-5.3.1` runner).

## 1. Core Quality Targets (v12 Standard)

| Property | Legacy Pure-Python (`v11`) | Blender Cycles PBR (`v12`) |
| :--- | :--- | :--- |
| **Hero Prop Budget** | 2,500–5,500 tris | **6,000–9,500 tris** (clean silhouette, zero bloat) |
| **Curve / Lathe Segments** | 8–12 | **24–32** (`shade_smooth` + Bevel + `WEIGHTED_NORMAL`) |
| **Surface Shading** | Flat solid RGB swatches | **Cycles-baked `1024×1024` PBR maps** (AO crevices, Pointiness edge highlights, procedural wood/metal/stone grain & micro-bump) |
| **glTF Texture Packing** | Untextured or single albedo | **3 embedded maps max:** `baseColorTexture` (sRGB) + **packed ORM** (`R=AO`, `G=Roughness`, `B=Metallic`, linear) + `normalTexture` (Tangent, linear) |
| **Ground Alignment** | Manual math | **Automated `ground_object_z0()`** (`Blender minZ == 0.0000` -> `Three.js minY == 0.0000`) |
| **Visual QA Loop** | Render in scene only | **Mandatory 4-Panel Cycles Turnaround + PBR Map Sheet** inspected via vision before committing to a scene! |

## 2. Blender 5.3.1 API Rules (Zero Deprecation Errors!)

1. **NEVER touch `mesh.use_auto_smooth`** (removed in Blender 4.1+/5.x). Use:
   - `polys.foreach_set("use_smooth", [True] * len(polys))`
   - `BEVEL` modifier (`segments=2..3`, `limit_method='ANGLE'`)
   - `WEIGHTED_NORMAL` modifier (`keep_sharp=True`)
2. **NEVER use `img.save_render()` for baked data maps** (AgX view transform corrupts Normal/Roughness/AO linear values). Always use `img.filepath_raw = path; img.file_format = "PNG"; img.save()`.
3. **SeparateColor & glTF Material Output (Blender 5.x):**
   - Use `ShaderNodeSeparateColor` (NOT deprecated `ShaderNodeSeparateRGB`).
   - Create a NodeGroup named `"glTF Material Output"` with an `INPUT` `NodeSocketFloat` named `"Occlusion"` via `ng.interface.new_socket(...)`.
   - Wire packed ORM texture (`Non-Color`): `Red -> glTF Material Output.Occlusion`, `Green -> Principled BSDF.Roughness`, `Blue -> Principled BSDF.Metallic`. Blender's glTF 2.0 exporter automatically emits a single shared ORM texture for both `occlusionTexture` and `metallicRoughnessTexture`!
4. **Metallic Baking Workaround:** Cycles has no native `METALLIC` bake pass. `scripts/blender_pbr_baker.py` automatically pipes each material's `Metallic` value into a temporary `ShaderNodeEmission` and bakes `type='EMIT'` into a grayscale map before packing ORM.
5. **UV Unwrap Hygiene:** Apply all modifiers + transforms (`scale=(1,1,1)`), join into bake group (preserving multi-material slots), then run `bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.025)` so zero bake islands bleed across seams.

## 3. Reusable Toolkit API (`scripts/blender_pbr_baker.py`)

Import directly inside any `scripts/build_*_v12.py` asset script:

```python
from blender_pbr_baker import (
    clear_scene, set_smooth_weighted, add_bevel_weighted,
    make_procedural_pbr_mat, make_wood_mat, make_brushed_metal_mat,
    make_stone_marble_mat, make_fabric_mat,
    create_lathe_mesh, create_beveled_prism, create_tube_along_points,
    join_and_bake_pbr_glb, render_4panel_pbr_qa,
)
```

### One-Call Bake & Export Pipeline:
```python
glb_info = join_and_bake_pbr_glb(
    objects=all_mesh_objs,
    asset_name="spinblox_championship_trophy_v12",
    out_glb_path=os.path.join(REPO_ROOT, "assets", "props", "spinblox_championship_trophy_v12.glb"),
    bake_res=1024,
    bake_samples=16,
    qa_sheet_path=os.path.join(OUT_QC_DIR, "trophy-v12-pbr-qa.png"),
)
```

What `join_and_bake_pbr_glb()` guarantees automatically:
1. Applies modifiers (`BEVEL`, `SUBSURF`, `SOLIDIFY`, `WEIGHTED_NORMAL`) & normalizes scale.
2. Grounds the merged object so **`minZ == 0.0000`** (`Three.js minY == 0.0000`) and centers X/Y around origin (unless `center_xy=False`).
3. Smart-UV unwraps cleanly (`island_margin=0.025`).
4. Cycles-bakes `Albedo` (`DIFFUSE`, color-only with baked crevice AO + edge wear baked into shader), `AO` (real Cycles raytraced occlusion), `Roughness`, `Metallic` (via Emit pass), and `Normal` (tangent space).
5. Packs `R=AO, G=Roughness, B=Metallic` via Pillow into one crisp `ORM` PNG, builds a clean glTF-ready single material with embedded `Albedo` (`sRGB`), `ORM` (`Non-Color`), and `Normal` (`Non-Color`), and exports `.glb`.
6. Validates triangle count, `minY == 0.0000`, embedded image count (`>= 3`), and writes a **4-Panel Cycles Turnaround + PBR Maps Contact Sheet**!

## 4. Running a Cloud PBR Bake on GitHub Actions

Push your script to `main` via HTTP/1.1 (`git -c http.version=HTTP/1.1 push origin main`) and dispatch:

```bash
gh workflow run bake-blender-pbr.yml \
  --repo GOJOSTRONG/roblox-video-studio \
  -f script_path="scripts/demo_bake_trophy_v12.py" \
  -f bake_res="1024"
```

When finished (~90–150s thanks to cached `blender-linux-x64-5.3.1`):
1. Download the `baked-pbr-assets` artifact (contains the `.glb`, `bake-report.json`, and `*-pbr-qa.png`).
2. **ALWAYS visually inspect `*-pbr-qa.png` with `read_file`!** Check for:
   - Smooth silhouettes (no jagged 8-gon rings or faceted specular artifacts).
   - Visible crevice AO darkening + subtle golden/bright curvature edge highlights.
   - Clean baked Normal + ORM + Albedo map previews (zero black UV islands or stretched seams).
   - Grounded shadow contact right at `Y = 0.0000`.
3. Copy the verified `.glb` into `assets/props/` (or `assets/characters/`) and commit.

## 5. Three.js Integration Checklist (When Loading Baked v12 GLBs)

- `GLTFLoader` loads `baseColorTexture` as `THREE.SRGBColorSpace` and `aoMap` / `roughnessMap` / `metalnessMap` / `normalMap` as linear automatically.
- **IMPORTANT:** Three.js `aoMap` reads `uv1` (or `uv` in r151+ via `aoMap.channel = 0`). Blender's glTF exporter maps `occlusionTexture` to `TEXCOORD_0`, which Three.js r175+ supports natively! Still, keep `envMap` (via `PMREMGenerator` + `RoomEnvironment` or studio IBL) active so baked `metalnessMap` gold/chrome reflects rich highlights instead of looking black!
- Always tune `mat.aoMapIntensity = 0.85` and `mat.normalScale.set(0.85, 0.85)` if a scene has darker night lighting.
