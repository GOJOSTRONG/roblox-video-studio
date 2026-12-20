# Episode 4 Director's Cut (`ep4-royal-cat-capital`)

- **Title:** `In This Town, The Royal Capital Banned My Cosmic Cat`
- **Target Runtime:** **`119.03s`** (`1080×1920`, `9:16`, `24 FPS`, 316 spoken words, `66.99s–67.54s` silence drop)
- **Visual Style:** Hybrid **Blender 5.3 `.glb` 3D Cast** (`gary_ep3.glb`, `cosmic_cat_v3.glb`, `briggs_v3.glb`, `chloe_v3.glb`, `sterling_raincoat.glb`) staged inside a vibrant **3D Royal Cat Capital Plaza** built directly with your official `PurrfectHarvest_Promo` high-res PNG landmarks, NPCs, mutations, dishes, and tools (`FountainModel.png`, `CatFusionMachine.png`, `TomsBakery.png`, `Sir_Yellow_Man.png`, `NPC_Alchemist_Zara.png`, `NPC_Baker_Tom.png`, `Mutations/Void.png`, `Rainbow.png`, `Glitch.png`, `Golden.png`, `Chef_Cat.png`, `Aurora_Spirit_Cat.png`, `Astronaut_Cat.png`, `tool_magic_shovel.png`, `food_starfruit_nectar.png`, `food_strawberry_cake.png`, `food_gamma_smoothie.png`)!

---

## 1. Dopamine-Booster Music & Sound Architecture (144 BPM Hyper-Phonk / Kawaii Future-Bass)

Unlike Ep 3's cozy 80 BPM ukulele bed, Episode 4 runs a **custom procedural 144 BPM dopamine-booster track** (`scripts/generate_dopamine_bgm.py`):
- **0:00 → Riser (`144 BPM` Hyper-Bounce):** Sidechained punchy 808 kick, syncopated viral Phonk Cowbell hooks, crisp 1/16th & 1/32nd trap hi-hat ratchets, and sparkly high-octave Kawaii pluck arpeggios so the viewer's brain locks in on frame 1!
- **Tension Riser (`-5.5s` before `drop`):** Accelerating snare roll (`1/8 → 1/16 → 1/32`), rising resonant hypersaw sweep (`220 Hz → 2,200 Hz`), layered with real game `HatchTensionRiser.wav` & `HatchFakeoutPulse.wav`!
- **`0.55s` Hard Silence Drop (`drop`):** Complete zeroed digital silence across ALL buses right as the Cat Fusion Machine hits `OVERLOAD`!
- **Super-Drop (`e4_10` → end):** Massive sub-bass boom (`HatchShatterBoom.wav` + 48 Hz drop) into **7-voice detuned Euphoric Supersaw Chords**, double-time Kawaii melody lead, pumping sidechain compression, and **3-hit bass-chop stutters** on `e4_13` (`HUSS! HUSS! HUSS!`)!

## 2. Visual Mood & Lighting Shifts
1. **Act 1 (`e4_01–e4_07`) — Royal Marble & Neon Gold Daylight:** Gleaming Royal Cat Capital fountain plaza with pastel-pink cherry blossoms, golden sunbeams, and vivid cyan-gold rim lights.
2. **Pre-Drop Overload (`e4_08–drop`) — Electric Violet & Glitch Surge:** Sky deepens into cosmic royal purple; Cat Fusion Machine beams pulsing magenta/cyan lightning bolts across Gary's shocked hair and Sterling's gleaming goggles.
3. **Super-Drop (`e4_10–e4_16`) — Rainbow-Gold Aurora Festival:** Northern Lights Aurora ribbons (`Aurora_Spirit_Cat` energy!) blaze overhead while glowing dishes (`food_starfruit_nectar`, `food_strawberry_cake`, `food_gamma_smoothie`) rain in golden arcs!
4. **Ep 5 Hook (`e4_17`) — Starlight Space-Beam Finale:** Cool silver-cyan tractor beam drops from the sky projecting `Astronaut_Cat.png` & `MOON CAT STATION — 1,000,000 CATS`!

## 3. Diegetic Props & On-Screen Text Hygiene (Zero Meta Leaks!)
- Allowed diegetic world text ONLY: `BANNED`, `50,000,000 CPS`, `50 BOWLS / MIN`, `NEVER ADD GOLDENBERRIES!`, `OVERLOAD`, `1,000,000,000 CPS`, `HUSS! HUSS! HUSS!`, `EMPEROR GARY`, `MOON CAT STATION — 1,000,000 CATS`.
- Normalize `C.P.S.` → `CPS` in all subtitles and word JSON before rendering captions.
