---
name: blender-roblox-pipeline
description: Headless Blender 4.x/5.x bpy scripting and Blender-to-Roblox Studio 3D asset export pipeline. Covers Roblox MeshPart triangle budgets, stud-to-meter scaling, pivot normalization, single-material pixel-sharp color-swatch UV atlases, SurfaceAppearance PBR maps, skinned Armature/Bone rigs, GLB/FBX export settings, and Blender 5.x bpy breaking changes. Use when authoring bpy batch bakers or exporting Blender meshes, pets, props, crops, or animations into Roblox Studio.
license: MIT
---

# Blender to Roblox Studio Pipeline

Production bridge between Blender (`bpy` headless CLI or Blender MCP) and Roblox Studio's 3D Importer (`MeshPart`, `SurfaceAppearance`, `Bone` skinned meshes, and `AnimationClip`).

See [bake_stylized_eggs.py](../../../scripts/bake_stylized_eggs.py) for this repository's live headless Blender 5.x batch-baker pattern (pivot centering, Z-height normalization, pixel-sharp swatch atlas UV packing, dual `.glb` + `.fbx` export, and JSON palette emission).

## 1. Hard Roblox Import Limits & Budgets

| Asset Class | Triangle Ceiling | Notes |
|---|---|---|
| Standard `MeshPart` (single mesh) | `10,000` tris (3D Importer allows up to `20,000` per mesh; keep lower for mobile) | Keep props `200–1,500` tris, stylized companions/pets `1,000–4,500` tris, hero props `< 5,000` tris. |
| UGC / Avatar Accessory | `4,000` tris max | Rigid or layered clothing rules apply. |
| Texture Resolution | `1024 x 1024` max (Roblox downscales larger textures) | For palette/voxel swatch atlases, `64x64`–`256x256` with wide cell padding prevents mipmap bleed. |
| Materials per `MeshPart` | `1` material per `MeshPart` | Multi-material Blender meshes split into separate child `MeshPart`s on import. Bake/pack into 1 swatch atlas when you want a single `MeshPart`. |
| Skin Weights | Max `4` bone influences per vertex | Normalize all vertex groups (`limit_total(limit=4)` + `normalize_all`) before export. |
| Max Bones per Rig | Keep `< 60` (`256` hard limit) | Disable `Add Leaf Bones` on FBX export to avoid dead tip bones. |

## 2. Scale, Axis & Pivot Rules

- **Coordinate systems:** Blender is `+Z` up, `-Y` forward; Roblox is `+Y` up, `-Z` forward.
- **Stud conversion:**
  - Roblox 3D Importer `Studs` / `Centimeters` / `Meters`: `1 stud = 0.28 m` (`28 cm`), or export directly at target stud scale (`1 Blender unit = 1 stud`) when importing with `Scene Scale = Studs` (or normalizing height explicitly in `bpy`, as in `bake_stylized_eggs.py`).
  - For FBX with default Roblox centimeters import, either set `global_scale=0.01` with `apply_unit_scale=True` or verify exact imported `MeshPart.Size` in Studio right after import.
  - Prefer **`.glb`** (glTF 2.0 binary) for static stylized/PBR meshes with embedded textures; prefer **`.fbx`** when importing multi-clip animations, legacy R15/custom rigs, or cage meshes.
- **Transforms & Pivot:**
  - Always apply rotation and scale (`bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)`) so `obj.scale == (1, 1, 1)` and `obj.rotation_euler == (0, 0, 0)`.
  - Place origin at **bottom-center** `(0, 0, min_z)` for grounded props/crops/buildings/characters, or **bounding-box center** for floating/rolling items (eggs, pickups).
  - Never leave negative scale (`-1` mirrored objects flip face normals on Roblox import). Recalculate normals outward (`bmesh.ops.recalc_face_normals`) after any mirror/join.

## 3. Two Texture Strategies for Roblox

### A. Single-Material Pixel-Sharp Color-Swatch Atlas (Best for Voxel / Stylized Low-Poly)

When converting multi-material stylized/voxel meshes into a single `MeshPart`:
1. Collect every unique face color (convert Blender linear RGB to sRGB carefully, matching the `linear_to_srgb_byte` helper in `scripts/bake_stylized_eggs.py`).
2. Pack colors into a small PNG swatch grid (`CELL >= 16 px` per swatch, UV-mapped to the **center `25–50%` inset** of each cell — never the cell border — to eliminate mipmap color bleeding in Roblox).
3. Set image texture node interpolation to `'Closest'` (`tex_node.interpolation = 'Closest'`) and link to `Principled BSDF` -> `Base Color`.
4. Replace all material slots on the mesh with this single atlas material, pack the PNG into the `.blend` (`img.pack()`), and export `.glb` / `.fbx` with embedded textures.

### B. PBR `SurfaceAppearance` (Full PBR Props / Characters)

Connect image textures directly to standard `Principled BSDF` sockets (no procedural-only noise/colorramp nodes left unbaked — glTF/FBX exporters ignore unbaked procedural graphs):
- `Base Color` -> `SurfaceAppearance.ColorMap`
- `Metallic` -> `SurfaceAppearance.MetalnessMap` (grayscale)
- `Roughness` -> `SurfaceAppearance.RoughnessMap` (grayscale)
- `Normal` (`Normal Map` node, tangent space, OpenGL `+Y` green channel) -> `SurfaceAppearance.NormalMap`
- Set non-color maps' `image.colorspace_settings.name = 'Non-Color'`.

## 4. Headless `bpy` Export Recipes (Blender 4.x & 5.x Safe)

### Running Headless on Windows

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --python scripts/your_baker.py -- --input asset.blend --output build_assets/out.glb
```

### Reliable GLB Export (`bpy`)

```python
bpy.ops.export_scene.gltf(
    filepath=out_glb,
    export_format="GLB",
    use_selection=True,
    export_apply=True,          # bake modifiers safely
    export_yup=True,            # converts Blender Z-up to Roblox Y-up
    export_texcoords=True,
    export_normals=True,
    export_materials="EXPORT",
    export_image_format="AUTO", # preserves crisp PNG swatch atlases
    export_animations=is_rigged,
)
```

### Reliable FBX Export (`bpy`)

```python
bpy.ops.export_scene.fbx(
    filepath=out_fbx,
    use_selection=True,
    use_mesh_modifiers=True,
    apply_scale_options="FBX_SCALE_ALL",
    axis_forward="-Z",
    axis_up="Y",
    object_types={"ARMATURE", "MESH"} if is_rigged else {"MESH"},
    add_leaf_bones=False,
    bake_anim=is_rigged,
    bake_anim_use_all_actions=is_rigged,
    path_mode="COPY",
    embed_textures=True,
)
```

## 5. Blender 4.x / 5.x `bpy` Gotchas (Avoid Deprecated 3.x Code)

- **No `mesh.use_auto_smooth`:** Removed in Blender 4.1+. Mark sharp edges directly (`edge.use_edge_sharp = True` / `bmesh` sharp flag) or add a `Smooth by Angle` / `WeightedNormal` modifier instead.
- **`Principled BSDF` socket renames:** Use `"Specular IOR Level"` (not `"Specular"`), `"Subsurface Weight"` (not `"Subsurface"`), `"Coat Weight"` (not `"Clearcoat"`), `"Emission Color"` + `"Emission Strength"`, and `"Transmission Weight"` (not `"Transmission"`).
- **Render engine enum:** EEVEE Next is `"BLENDER_EEVEE_NEXT"` in 4.2–4.x and `"BLENDER_EEVEE"` again in 5.0+. Probe `scene.render.bl_rna.properties["engine"].enum_items.keys()` instead of hardcoding a single string!
- **Color management for flat/albedo preview renders:** `AgX` desaturates bright stylized colors; use `Standard` view transform when verifying exact swatch RGB match against Roblox.
- **Clean headless context:** Avoid `bpy.ops.object.mode_set` where direct `bmesh` manipulation works; when an operator requires an active object, set `bpy.context.view_layer.objects.active = obj` and `obj.select_set(True)` explicitly.

## 6. Pre-Import Verification Checklist

Before importing into Roblox Studio:
1. Re-import the exported `.glb` or `.fbx` into a clean headless Blender scene and verify:
   - Exact object count (`1` mesh if single-`MeshPart` intended).
   - Triangle count `<= budget` (hard limit `10,000` / `20,000`).
   - Bounding box `(W, D, H)` matches intended stud size and upright `+Y` orientation.
   - `len(mesh.uv_layers) >= 1` and embedded texture image loads non-empty.
   - Zero flipped normals (`bmesh` outward check) and zero unapplied non-uniform scale.
2. In Roblox Studio (`04_verify`), import via 3D Importer, confirm `MeshPart.Size`, visual alignment (`screen_capture`), `SurfaceAppearance` / `TextureID` fidelity, and collision fidelity (`Box` / `Hull` / `Default` as appropriate).
