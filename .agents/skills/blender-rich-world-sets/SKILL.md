---
name: blender-rich-world-sets
description: >-
  Headless Blender 5.3.1 Cycles-baked rich architectural 3D sets (attic workshops,
  academy courtyards, colosseums, libraries) with warm GI/AO baked PBR textures,
  3-depth-layer staging, readable diegetic story props (chalkboards, flyers, signs),
  volumetric window sunbeams, and 1-draw-call InstancedMesh R6 crowds.
  Use whenever building environments or backgrounds for CahBoo-style Roblox 3D videos.
---

# Rich World Sets & Cycles GI-Baked Environments Skill

Eliminates sparse, empty 5-prop WebGL rooms by building **dense, lived-in storytelling sets** in Headless Blender 5.3.1 (`bake-blender-pbr.yml`) and rendering them fast in Three.js (`20–40 VMs`) with warm baked Cycles lighting, volumetric window god-rays, and living `InstancedMesh` crowds.

---

## 1. The 3-Depth-Layer Set Rule (Zero Bare Walls!)

Every camera angle MUST show three distinct visual depth layers:
1. **Foreground Framing:** Table corner, stacked books, glowing candles, stone pillar edge, or character over-the-shoulder silhouette.
2. **Midground Action Stage:** Clean uncluttered floor lane (`>= 3.2m` wide) with readable floor focal cues (chalk summoning circle, tiled walkway, arena rings) and grounded hero characters.
3. **Rich Storytelling Background:** Packed multi-color bookshelves, arched gothic window opening onto a **3D/painted castle skyline & sunset sky dome**, timber roof rafters, fluttering heraldic banners, OR `InstancedMesh` living background crowds (`100–350` spectators/students in `<= 4` draw calls!).

---

## 2. Readable Diegetic Story Props

- Include **world-native visual explainers** (e.g., wooden chalkboard with clean high-contrast diagrams like `1 WAND -> 8 RUNES!`, readable flyers, hanging banners, potion racks) using crisp `CanvasTexture` surfaces swapped directly onto Blender-baked prop frames — zero forbidden meta/clue/debug overlays!

---

## 3. Moody Chiaroscuro Lighting, Wide-Shot Scale & Mandatory Cycles Set QA

- Bake real Cycles **Albedo + packed ORM (`AO/Roughness/Metallic`) + Tangent Normal** (`1024×1024`) on every architectural hero module via `bake-blender-pbr.yml` and inspect all 4-panel Cycles turnaround sheets via `read_file` before placing sets in a scene.
- **Anti-Flatness Contrast Law (CahBoo Chiaroscuro Standard):** NEVER wash out interior rooms with high `HemisphereLight` (`> 0.45`) or bright `faceFill` (`> 0.50`)! Keep attic/interior ambient fill **low and moody** (`HemisphereLight 0.28–0.38`, `RoomEnvironment IBL 0.26–0.36`, `faceFill 0.38–0.48`) with rich dark-walnut walls so **bright sunlit windows (with crisp glowing sky + castle vista), warm orange candle pools, and glowing magic runes POP with dramatic cinema contrast!**
- **Wide-to-Close Shot Rhythm:** Never lock an entire Short into tight waist-up medium shots. Include at least **3 true wide establishing/climax shots (`d = 10–13m`)** showing full-body characters dwarfed by rich architectural scale, sky vistas, and giant 3D magic barriers.
