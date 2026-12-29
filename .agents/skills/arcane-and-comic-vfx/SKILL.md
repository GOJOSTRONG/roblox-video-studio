---
name: arcane-and-comic-vfx
description: >-
  CahBoo-grade stylized Roblox-anime magic VFX and 2D comedic overlays: crisp
  1024x1024 procedural multi-ring rotating arcane rune circles & giant magic
  barriers, 4-point mana star sparkles, glowing energy birds/ribbons, soft
  billowing smoke clouds, jet boost trails, shatter shards, and 2D cartoon
  thought bubbles & radial comic speed-lines/starbursts.
  Use whenever adding magic spells, anime comedy gags, or impact VFX to 3D scenes.
---

# Arcane Magic & Comic 2D/3D VFX Skill

Replaces muddy additive bloom spheres with **razor-crisp stylized graphic magic and 2D anime-comedy visual gags** via **`assets/vfx/arcane_comic_vfx.js`** (100% pure deterministic `f(t)` for multi-VM consistency).

---

## 1. Core Visual Effects Catalog (`assets/vfx/arcane_comic_vfx.js`)

1. **`createArcaneRuneCircle(opts)`:** Generates crisp high-res `1024×1024` geometric magic-circle `CanvasTexture`s (gold outer spiked ring + runic inscriptions + cyan concentric geometric star polygons), assembled into a **multi-plane counter-rotating 3D arcane stack** usable as floor summoning rings, floating casting discs, or giant vertical defensive barriers!
2. **`createManaSparkleField(count)` & `createEnergyBirds(count)`:** Crisp 4-point glowing star sprites & fluttering golden/cyan light-birds orbiting the character during magic exposition.
3. **`createBillowingSmokeCloud(count)`:** Soft radial-gradient alpha smoke puffs expanding & dissipating organically (smoke bombs, blast dust — never solid hard white discs!).
4. **`createShatterBurst(count)` & `createShockRingStack()`:** Flying glowing splinters/shards + expanding crisp translucent shockwave rings on spell bursts & weapon breaks.
5. **`drawComicOverlay2D(ctx, W, H, t, cues)`:**
   - **Floating Cartoon Thought Bubbles:** Crisp puffy white cloud + trailing dots anchored above a character's head containing a **custom mini vector illustration** (e.g., exploding broken twig, workshop boom, money bag, glowing wand!).
   - **Comic Impact Starbursts & Radial Anime Speed-Lines:** Clean white-and-gold radial action lines & graphic starburst flashes timed to exact SFX hits (`SNAP!`, `CLANG!`, `BOOM!`) — strictly zero forbidden debug text!

---

## 2. Bloom & Readability Discipline

- Keep `UnrealBloomPass` threshold high (`>= 0.96`, strength `0.28–0.38`) so crisp rune glyph lines, sparkles, and thought bubbles stay razor-sharp and readable instead of washing into blinding white blobs.
