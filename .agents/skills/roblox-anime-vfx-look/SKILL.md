---
name: roblox-anime-vfx-look
description: Viral "In This Town" Anime-Roblox Power Style & VFX kit (inspired by NoahRants dJiDdRuP96g) for Three.js + GitHub Actions. Covers v5 crisp classic R6 neon-trimmed trench coats, 3-tier gold pauldrons, glowing 3D hex rank chest badges, bold-ink wide-eyed anime faces, raging cel-shaded GLSL flame auras, runic floor rings, rising laser streaks, giant swirling cyan vortex portals, and zero-cost SwiftShader bloom halos.
---

# Viral Anime-Roblox Power Style & VFX Kit (`v5` — NoahRants Reference Standard)

Use this skill whenever building or upgrading Three.js Roblox Shorts to match the high-retention **Anime-Roblox Power** visual aesthetic (reference archived in `style-reference/noahrants-power-aura/`).

## 1. Visual Pillar Breakdown (What Makes This Look Pop on 9:16 Shorts)

1. **Crisp Classic Roblox R6 Proportions (`scripts/build_v5_noahrants_glb.py`):**
   - Sharp authentic R6 body chamfers (`bevel = 0.035–0.045`, NOT overly pillowy round!) paired with a **sleeker vertical rounded Roblox Head (`1.18 × 1.24 × 1.18`)** (`0.59×` torso width) so heroes look tall, sharp, and authoritative.
   - **3D Open Long Battle/Academy Trench Coats** with razor-thin **glowing neon emissive piping** down lapels, standing battle collars, cuffs, and coat hems.
   - **3-Tier Stacked Metallic Shoulder Pauldrons** (Commander Tom / Sovereign Queen), **Glowing 3D Hexagonal Chest Rank Emblems** (`SS`, `S`, Sovereign Crest), and **3–4 Glowing Diagonal Sleeve Rank Stripes**.
   - **100% Attached Multi-Directional Spiky Anime Hair** using face-clamped temple-wrapped `ScalpCap` (`rx=0.73..0.74 > head ±0.59`) + Catmull-Rom flattened-diamond locks, plus exact ground-zero `soleMinY == +0.0000`.
2. **High-Contrast Bold-Ink Expressive Anime Faces (`scripts/build_v5_anime_faces.py`):**
   - Crisp `6–9px` ink outlines, pure-white expressive sclera, pinpoint-pupil wide-eyed shock (for bystanders & plot twists), half-lidded stoic anime eyes (for Commanders), and glowing cyan/crimson irises (for awakened heroes).
3. **Reusable Three.js Anime Power VFX (`assets/vfx/anime_power_vfx.js`):**
   - **`createPowerAuraVFX({ preset: 'crimson'|'cyan'|'gold'|'violet' })`:**
     - Layered GLSL cel-shaded flame shells (`NormalBlending` dark-smoke outer silhouette + `AdditiveBlending` white-hot cel flame inner shells + wide curved back flame wings).
     - Concentric glowing neon geometric floor magic ring with 24 power-meter ticks.
     - 20 vertical rising white-core neon laser energy streaks + 14 floating dark ground debris shards + dynamic colored `PointLight`.
   - **`createDimensionalPortalVFX({ preset: 'cyan'|'gold'|'crimson'|'violet' })`:**
     - Giant polar-swirl GLSL energy vortex disc with deep cosmic center, 5–7 hypnotic plasma spiral arms, blazing white-hot outer ring, 18 curved flying energy streaks, and strong backlighting `PointLight` flooding foreground gold pauldrons & hair.
   - **`createCeilingLightPanel()` & `createGlowSprite()`:**
     - Zero-cost additive Roblox Future-Lighting bloom halos that run at full speed on CPU SwiftShader.
   - **`renderImpactCaption(ctx, W, H, text)`:**
     - Punchy centered 1–2 word bold white impact subtitles with heavy black stroke (`22%` font size) + drop shadow at `y = 69%` height.

## 2. Production `v5` Cast Assets (`assets/characters/`)

| File | Character | Key Visual Signature |
|---|---|---|
| `king_gary_v5.glb` | King Gary (Awakened `SS`) | Obsidian trench coat, crimson/cyan neon piping, glowing hex badge, sandy-blonde spiky hair, toggleable gold/cyan crown |
| `valley_tom_v5.glb` | Commander Tom (`S`) | Steel-gold military long coat, 3-tier gleaming gold shoulder pauldrons, glowing gold hex crest, swept silver anime wave hair |
| `briggs_prince_v5.glb` | Prince Briggs (Elite) | Obsidian-violet high-collar coat, electric magenta neon trim, 4 gold sleeve bars, fierce swept spiky black hair |
| `stepmom_queen_v5.glb` | Queen Evelyn (Sovereign) | Obsidian-plum royal trench gown, gold/ruby tiered pauldrons, glowing ruby hex crest, chignon bun + 5-point ruby crown |
| `academy_student_v5.glb` | Academy Crowd Student | Dark uniform coat, glowing yellow neon cuff & 3 sleeve bars, wide-eyed pinpoint-pupil shock face |

## 3. Regeneration & Verification Commands

```bash
# 1. Regenerate all 6 bold-ink anime faces + all 5 v5 GLBs (exact minY=0.0000 audit)
python3 scripts/build_v5_anime_faces.py && python3 scripts/build_v5_noahrants_glb.py

# 2. Render live 9:16 VFX Showcase + Studio Turnaround QA on GitHub Actions
gh workflow run render-threejs-short.yml \
  -f project_slug=v5-noahrants-style-qa -f mode=gate2 -f fps=30 -f glscale=1.0
```
