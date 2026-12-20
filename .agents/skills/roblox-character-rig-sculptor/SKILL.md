---
name: roblox-character-rig-sculptor
description: >-
  Parametric Blender 5.x bpy and Three.js GLB character sculptor for viral stylized Roblox
  story shorts. Builds smooth beveled R6/R15 bodies, tapered Bezier curve anime hair locks
  (zero flat triangle cones or double-bang face stickers), layered outfits, plush rounded
  accessories, glowing voxel pets, and clean skeletal rigs exported to .glb for Three.js
  WebGL or rendered directly in Blender EEVEE. Use whenever creating or upgrading hero
  characters, cast sheets, or voxel pets.
---

# Roblox Character Rig Sculptor (Blender 5.x → GLB / EEVEE)

Eliminate flat unshaded cubes, hard black wireframe edges, and double-bang 2D face stickers. Every hero character must hit the stylized 3D vinyl/toy quality bar (beveled light-catching edges, sculpted multi-layer hair locks, crisp PBR material separation, and clean skeletal pivots).

## 1. Proportions & Beveled Silhouette Rules (R6 Stylized Standard)
- **Scale:** 1 Blender unit = 1 Roblox stud (`export_yup=True` converts Z-up to Three.js/Roblox Y-up).
- **Character Height:** ~`5.2–5.5` studs standing on `Z = 0` (`min_z == 0.0`, origin at ground center between feet).
- **Bevels (Mandatory):**
  - Head (`1.30 × 1.24 × 1.26` studs): `Bevel` width `0.24`, segments `4` — soft rounded Roblox vinyl head that catches warm rim light.
  - Torso (`2.00 × 1.00 × 2.00` studs): `Bevel` width `0.07`, segments `3`.
  - Arms & Legs (`0.94 × 0.94 × 2.00` studs): `Bevel` width `0.06`, segments `3`; separate upper sleeve (`75%`) + skin wrist/hand (`25%`) and chunky sneakers with contrasting sole protruding forward `+0.16` studs.
- **No Flat Unshaded Boxes or Hard Black Wireframes:** Rely on real 3D bevels, key/fill/rim lighting, ambient occlusion, and material roughness contrast.

## 2. Sculpted 3D Curve Hair (Never Paint Hair Into the Face Texture!)
1. **Clean Face UV Rule:** The front face decal/atlas contains **only skin + facial features** (brows, eyes, mouth, blush/sweat). Never leave painted 2D bangs inside the face texture.
2. **3-Layer Bezier Lock Architecture:**
   - **Layer A (Scalp Cap):** Smooth subdivided dome snug on the upper/back head (`Z` offset cleanly above eyebrows) so zero scalp gaps ever show at any angle.
   - **Layer B (Side & Back Locks):** Tapered Bezier curves (`Curve` -> `NURBS/BEZIER` with custom flattened-diamond/triangle bevel profile, `resolution_u=6`, taper from thick root to crisp pointed tip) hugging the temples and nape.
   - **Layer C (Front Bangs + Signature Silhouette):** 5–7 overlapping feathered tapered locks arcing *forward* cleanly clear of the eyes (`-Y` offset >= `0.06` studs ahead of face plane) + optional curved ahoge cowlick rigged to a secondary-motion bone.
3. **Color Harmony:** Use warm hue-shifted crevices (never desaturated muddy gray) and `roughness = 0.48–0.55`, `Specular IOR Level = 0.45` so rim light creates glossy anime hair highlights.

## 3. Layered Outfit & Accessory Craft
- Give every named character **one iconic silhouette piece** + **real 3D layered garment detail** (never flat solid-color boxes):
  - **Gary:** Blue-and-white checkered cardigan (UV-mapped high-res plaid texture + 3D raised white V-neck collar, button placket, subtle fabric normal/roughness `0.78`), cuffed dark charcoal denim pants (`roughness 0.84`), white sneakers, **plush curved white over-ear headphones** (smooth curved tube headband + beveled outer cup shells + soft gray cushion rings), optional Golden Mayor Top Hat seated snugly *around* the hair crown with zero floating gap.
  - **Voxel Pets (Cosmic Galaxy Kitten, Golden Tabby, Pink Cat):** Beveled cube body (`bevel=0.10`), sculpted triangular rounded ears with recessed glowing inner ear pads, cute 4-paw nubs, collar + metallic gold bell (`metalness=0.9, roughness=0.18`), expressive glowing emissive eyes + constellation galaxy shader (`Emission Strength = 1.6`).

## 4. Blender 5.x Safety & Rigging Rules
- Probe EEVEE engine dynamically (`"BLENDER_EEVEE"` in 5.0+ vs `"BLENDER_EEVEE_NEXT"` in 4.x).
- Use `Principled BSDF` 5.x sockets (`"Specular IOR Level"`, `"Coat Weight"`, `"Subsurface Weight"`, `"Emission Color"`, `"Emission Strength"`).
- Never use removed `mesh.use_auto_smooth`; apply smooth shading per polygon (`mesh.polygons.foreach_set("use_smooth", ...)`) with beveled edges.
- Rig rigid R6 parts cleanly to an Armature (`Root`, `Hips`, `Torso`, `Head`, `Arm_L`, `Arm_R`, `Leg_L`, `Leg_R`, `Hair_Ahoge`, `Prop_R`) so both Blender EEVEE and Three.js `AnimationMixer` drive identical poses.

## 5. Mandatory Turnaround QA Gate
Before using any new or upgraded character in an episode, render a **4-panel QA turnaround sheet** (`Front Close-Up`, `3/4 Hero + Pet`, `Side/Back Silhouette`, `Expression Swap Check`) in Blender EEVEE and visually inspect it for:
- Zero double-bangs or clipping between hair, headphones, and hat
- Clean beveled specular edge highlights and warm/cool rim separation
- Crisp readable face at mobile Shorts scale (~96 px equivalent)
- Exported `.glb` verified non-empty with embedded textures and upright `+Y` orientation
