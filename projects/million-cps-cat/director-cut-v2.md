# Director's Cut & Scene Upgrade Blueprint (v2 — Gate 1)

Grounded in `roblox-shorts-skill-suite` (`look.md`, `api.md`), `roblox-in-this-town` (`directing.md`, `story.md`), `3d-scene-architect`, `intelligent-3d-backgrounds`, `roblox-3d-graphics-sfx`, `karaoke-captions`, and `onscreen-text-hygiene`.

## 1. Visual Quality Upgrades Over v1
1. **Real Photographic Roblox Surface Textures** from `roblox-shorts-skill-suite/template/textures/`:
   - Real `grass.jpg` + subtle studs for farms
   - Real `cobble.jpg` + `stone.jpg` for Mayor Sterling's Plaza and the Egg Ceremony square
   - Real `brick.jpg`, `planks.jpg`, `wood.jpg`, and `shingle.jpg` for 3D town houses, barns, fences, market stalls, and the Egg Booth!
   - Real high-res transparent **photo trees** (`island_tree_01-0.png`, `fir_a-0.png`, `fir_b-0.png`) in 3D depth planes (replaces blocky box trees!).
2. **Crowded Living 3D Town (No Empty Floors!):**
   - Build full 3D town backdrops with multi-story blocky houses, pitched shingled roofs, glowing windows, wooden fences, market awnings, town hall clocktower, and **5–6 staggered background townspeople** reacting on every major beat (bowing, laughing, gasping, cheering).
3. **1.2–1.8s Sub-Shot Rhythm (Zero Frozen Shots!):**
   - Every spoken sentence splits into **2–3 distinct 3D camera cuts** (wide establishing -> medium character acting -> tight close-up face reaction or physical prop insert), never holding one angle > 2.2s.
   - Varying camera heights: low hero angle for Mayor Sterling & the 1,000,000 CPS beam, eye-level two-shot for Briggs vs Gary, overhead top-down for Gary's lone 1 gold coin, wide steady frame for Sterling's sprint to retirement!
4. **Authentic Studio SFX Kit + Dynamic Music:**
   - Mix real WAV sound effects from `roblox-shorts-skill-suite/template/audio/sfx-kit/` (`whoosh-1/2/3.wav`, `pop.wav`, `ting.wav`, `snap.wav`, `break.wav`, `hit.wav`, `drop.wav`, `camera.wav`) with our Roblox simulator SFX + upbeat-to-suspense-to-triumph BGM + exact `0.55s` silence drop right before Mayor Sterling crowns Gary!
5. **Higher-Pitch Crisp Voiceover + Container-Less Big Karaoke Captions:**
   - Higher-pitch energetic storyteller voice (`+22Hz` default, `+26Hz` hyped/taunt dialogue, `+16Hz` dramatic reveal) with exact text-synced pauses via `tts_timed.py`.
   - Zero dark box behind captions — oversized `Lilita One` bold white outlined display words with vivid active-word yellow/cyan/crimson highlight & pop bounce, zero leaked meta/POV/clue labels.

## 2. Five Distinct 3D Locations (Zero Repeated Sets!)
1. **Place 1 — Gary's Sunrise Farm (`0:00–0:07`):** Real `grass.jpg` ground, `wood.jpg` barn & fence, swaying wheat plots, photo trees (`island_tree_01`), Purrfect Harvest skyline, Gary harvesting with bouncing Pink (`10 CPS`) and Golden (`5,000 CPS`) cats.
2. **Place 2 — Mayor Sterling's Town Hall Plaza (`0:07–0:16`):** Real `cobble.jpg` square, `brick.jpg` & `stone.jpg` Town Hall with clockface, 6 bowing townspeople, Sterling in pinstriped suit + gold hat + giant `100,000 CPS` Golden Cat, wiping his tired brow.
3. **Place 3 — 10th Birthday Egg Ceremony Stage (`0:16–0:46`):** Festive market stalls (`planks.jpg` + striped awnings), gleaming Rare Egg pedestal (`50,000G`) vs dusty Common Egg booth (`1G`, physical fine-print plaque `UNCAPPED: 1 IN 1 TRILLION`), Gary, Briggs, Chloe with scanner tablet, laughing crowd.
4. **Place 4 — 1,000,000 CPS Cosmic Sky-Beam Arena (`0:46–1:04`):** Blinding golden Roblox Neon pillar + SunRays + Bloom, exploding 3D eggshell debris shards, levitating Cosmic Galaxy Kitten, shocked Briggs & Chloe, `0.55s` silence drop, Sterling placing the golden hat on Gary's headphones and sprinting off in sunglasses!
5. **Place 5 — Mayor Gary's Bustling Mega-Farm (`1:04–1:13`):** Wide comedic payoff! Gary in the golden Mayor hat supervising a massive sunlit harvest field filled with bouncing cats, giant Cosmic Kitten floating overhead, 500 cheering citizens, and Briggs sweating while hauling wheat bundles — looping seamlessly into Place 1!

## 3. Two-Gate QA Workflow
- **Gate 1 (NOW):** User reviews and approves `script-master-v2.md` + cast + 5 places + voice pitch (`+22Hz`).
- **Gate 2 (Next after approval):** Generate higher-pitch pause-accurate voiceover (`vo-words-v2.json`), render a **9-frame pre-render contact sheet** across all 5 places & character expressions to audit framing, zero clipping, and face-beat timing before exporting final `1080×1920` MP4!
