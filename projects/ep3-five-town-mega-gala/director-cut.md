# Episode 3 Director's Cut (`ep3-five-town-mega-gala`)

- **Title:** `In This Town, 5 Mayors Tried To Bankrupt Me With 10,000 CATS`
- **Target Runtime:** `~72–76 seconds` (`1080×1920`, `9:16`, `24` or `30 FPS`, 315 spoken words)
- **Recommended Render Path:** **Hybrid Blender 5.3 `.glb` Hero Characters → Three.js WebGL** (or direct **Blender 5.3 EEVEE Next** for hero close-ups)

---

## 1. Visual World & Mood Palette

- **Act 1 (`0:00–0:38`) — Bright Coastal Pier Daylight:**
  - Crisp turquoise lake water, sunlit weathered cedar planks, festive gold & crimson Mega Gala pennants, warm golden-noon key light (`45°` high side), cool sky fill, and strong **golden rim light** separating hair and hats from the sky.
- **Pre-Twist Tension (`0:34–0:39`) — Deep Cobalt / Shadow Shift:**
  - Sun clouds dip slightly; high-contrast shadow falls over Gary's face as 5 gloved hands reach for his hat; Cosmic Cat's cyan-violet glow becomes the brightest light source in frame.
- **Act 2 Detonation (`0:39–0:62`) — Electric Cosmic & Golden Splash:**
  - Deep ultraviolet sonar rings erupt in the lake → blinding white-gold water geyser → warm golden-hour rim glow as `15,000` gleaming King Tuna and `10,000` golden purring cats light up the pier!
- **Act 3 Twist & Loop (`0:62–0:68`) — Warm Sunset Gold:**
  - Sunset peach-gold sky behind 5 sprinting retired mayors and Gary balancing 5 towering Golden Top Hats.

---

## 2. Visual Misdirection & Callback Flash Plan

| Clue | Honest On-Screen Placement (Watch 1) | Callback Payoff (After `0:39`) |
|---|---|---|
| **Clue 1 (`0:11`)** | Quick tilt beneath the dock planks showing weathered wood sign `NO FISHING — 50,000 KING TUNA` while large silver shadows glide underwater. | `0.35s` flash cut right on `"giant fish magnet!"` showing the sign trembling as the shadows swarm upward! |
| **Clue 2 (`0:23`)** | Gary rests a tiny `1G` bamboo rod on his shoulder; Cosmic Cat leans eagerly over the railing staring at ripples (looks like a cute idle quirk). | Camera matches the exact railing angle as Gary lowers the glowing cosmic whisker straight into those ripples! |
| **Clue 3 (`0:27–0:34`)** | Sterling wears a bright yellow raincoat + diving goggles in sunny weather—played as goofy retired-guy eccentricity. | `0:56` comedy payoff: tidal splashes bounce cleanly off Sterling's dry raincoat while Briggs & all 5 mayors get soaked! |

---

## 3. Upgraded 3D Character Acting Blueprint

Apply these rules across every shot (see `video_character_quality_research.md` & `roblox-in-this-town`):
- **Geometry:** Beveled R6/R15 bodies (no black wireframe boxes), curved Bezier hair locks (hair-free face UV so Gary never has double bangs), glossy white rounded headphones, and distinct PBR roughness (cloth `0.78`, skin `0.42`, gold hats/hoes `0.18`).
- **4-Layer Modular Faces:** Separate Brows, Eyes (with specular shine dot + 100ms blinks every ~3.5s + eye saccades 4–6 frames before head turns), Rhubarb Phoneme Mouths (`A–H, X` with `CONSTANT` snapping on quoted lines), and Comic FX layer (sweat drop, star-eyes, shock lines).
- **Acting Timing:** Every pose uses `Anticipation (4–6f) → Fast Snap → 15% Overshoot → Settle (6–8f) → Moving Hold`. Use **stepped-on-twos (12 FPS character poses)** during `"HUSS! HUSS! HUSS!"`, the fish-slap gag, and the 5-hat stacking gag for maximum comic punch!
- **Close-Up Camera Separation:** Lock `f/2.2` shallow Depth of Field on close-ups (`38–40°` lens, subject head filling ~50% width in the upper half clear of the `60–72%` caption band).

---

## 4. Sub-Shot Camera & Acting List (~42 Sub-Shots, 1.1–1.7s Avg)

| Beat | Sub-Shots (Camera Grammar & Acting) | Diegetic On-Screen Text Only (Zero Meta Leaks!) |
|---|---|---|
| `e3_01` | **1A (Wide Crane):** Sunlit Grand Lake Pier from high 3/4 angle pushing in on 5 towering mayors surrounding Gary. **1B (Tight Push):** Gary adjusts his Golden Mayor Hat calmly. | Arch banner: `MEGA GALA — 10,000 CATS` |
| `e3_02` | **2A (Tracking Low):** Five colorful ferries dock as waves of voxel cats hop onto planks (squash-and-stretch hops). **2B (Insert):** Tallest mayor whips open glowing golden scroll. | Scroll header: `FIVE-TOWN CHARTER` |
| `e3_03` | **3A (Low Hero on Lead Mayor):** Monocle glint, smug brow tilt, lip-synced quote pointing toward pier clocktower. **3B (Clock Insert):** Pier clock reads `11:54`. | Clock face: `11:54` |
| `e3_04` | **4A (Tilt-Down Under Dock):** Camera dips beneath weathered dock planks showing faded sign. **4B (Water Insert):** Giant silver King Tuna silhouettes swirl below. | Dock wood sign: `NO FISHING — 50,000 KING TUNA` |
| `e3_05` | **5A (Medium Action on Briggs):** Anticipation wind-up with giant silver shears → stepped-on-twos **SNAP!** **5B (Wide Static):** Wooden supply bridge drops into lake with big splash; tuna trucks brake on far shore. | Clock pill / bridge sign: `11:55` |
| `e3_06` | **6A (Close-Up Chloe):** Laughing lip-sync, tilting glowing scanner toward camera (`FOOD: 0`). **6B (Reaction Close-Up Gary):** Deadpan blink; pupils dart calmly down toward water (saccade!). | Tablet screen: `FOOD: 0` |
| `e3_07` | **7A (Medium 3/4 Gary):** Gary rests tiny `1G` bamboo rod on shoulder with slight confident smirk. **7B (Close-Up Cosmic Cat):** Glowing ears perk up, leaning over pier edge. | Price tag on rod: `1G` |
| `e3_08` | **8A (Medium Comedy Reveal):** Sunny blue sky + sparkling water behind Sterling strolling in bright yellow raincoat, diving goggles, sipping lemonade. | *(None — pure visual comedy)* |
| `e3_09` | **9A (Over-Shoulder Close-Up):** Sterling pops one goggle up with a conspiratorial grin + lip-sync. **9B (Tight Gary):** Gary taps white headphones and gives a 1-corner smirk. | *(None)* |
| `e3_10` | **10A (Low Dramatic Push):** Five gloved hands reach toward Gary's hat in slow motion. **10B (Extreme Clock Insert):** Brass bell hammer pulls back at `11:59:59`. | Clock face: `12:00` |
| `drop` | **10C (0.55s SILENCE FREEZE-PUSH):** Extreme close-up on Cosmic Kitten's galaxy eyes reflecting dark ripples—zero audio, crisp depth-of-field glow! | *(None — pure silence)* |
| `e3_11` | **11A (Shockwave Wide):** Brass bell strikes! Golden shockwave ring blasts across the pier with 2-frame white flash + camera shake! | *(None)* |
| `e3_12` | **12A (Macro Insert):** `1G` rod tip lowers one glowing purple-gold cosmic whisker to touch the lake surface. **12B (Top-Down Ripple):** Giant concentric neon sonar rings explode outward! | *(None)* |
| `e3_13` | **13A (Callback Flash 0.35s):** Underwater dock sign trembles as silver shadows glow gold! **13B (Underwater Whip-Up):** Vortex of thousands of King Tuna spirals toward the surface! | Dock sign callback: `50,000 KING TUNA` |
| `e3_14` | **14A (Static Low Wide):** Towering skyscraper water geyser blasts past the clocktower raining `15,000` gleaming King Tuna across the sky! **14B (Reaction 3-Cut):** Briggs, Chloe, and 5 mayors drop jaws in stunned silence! | Big top counter: `15,000 KING TUNA` |
| `e3_15` | **15A / 15B / 15C (3-Beat Rapid Anime Cuts):** `HUSS!` (left golden spatula slash + white speed lines) → `HUSS!` (right spatula flip) → `HUSS!` (mid-air spin with blazing golden aura)! | Top burst text: `HUSS! HUSS! HUSS!` |
| `e3_16` | **16A (Tracking Sky Shot):** Golden tuna bowls arc gracefully through sunbeams. **16B (Wide Pier Feast):** All `10,000` cats catch bowls, pupils dilate into sparkling hearts, bouncing in sync! | *(None)* |
| `e3_17` | **17A (Medium Dry Sterling):** Water cascades harmlessly off Sterling's yellow raincoat hood as he sips lemonade. **17B (Wide Slapstick):** Massive King Tuna bonks Briggs and all 5 mayors off the VIP stage into a comic splash! | *(None)* |
| `e3_18` | **18A (Tight Tablet Insert):** Chloe's scanner needle snaps past redline, sparking smoke! **18B (Wide Golden Wave):** Entire pier glows gold with purring cats! | Tablet + top counter: `10,000,000 CPS` |
| `e3_19` | **19A (Stepped Comedy 5-Shot):** Five soaking-wet mayors freeze, widen eyes in simultaneous realization, and grin! **19B (Medium Gary):** *Pop-pop-pop-pop-pop!* Five golden top hats stack sky-high onto Gary's head! | Big top text: `5 HATS!` |
| `e3_20` | **20A (Sync Shades Snap):** All 5 mayors put on black sunglasses in unison, lip-sync cheering, and toss 5 giant golden hoes into wobbling Gary's arms! **20B (Wide Road Sprint):** Five silhouettes sprint joyfully down the coastal road kicking up dust! | *(None)* |
| `e3_21` | **21A (Sunset Medium Push):** Gary wobbles comically balancing 5 golden hats & 5 golden hoes as a giant wax-sealed scroll lands beside him. **21B (Loop Snap):** Gary smirks and taps his fishing rod → seamless whip-cut back to Beat `e3_01`! | Scroll text: `ROYAL CAT CAPITAL — 100,000 CATS` |

---

## 5. Audio Mix & Mastering Spec
- **Voiceover:** Synthesized via `script-timed-ep3.json` (bright energetic cadence matching Ep 2; clean `0.55s` zeroed digital silence at `drop`).
- **Music Arc:** Playful coastal mischief bounce (`0:00–0:34`) → rising ticking tension drone (`0:34–0:38.4`) → **HARD MUTE (`0:38.4–0:38.95`)** → sub-bass bell boom + triumphant high-energy anime brass/synth drop (`0:39–0:68`).
- **Loudness & Delivery:** Master mix to `-14 LUFS`, `-1.5 dBTP`, `libx264` `yuv420p`, `aac 192k 48kHz`, `+faststart`, verified with `ffprobe`.
- **Caption Normalization Rule:** Strip TTS phonetic dots (`C.P.S.` → `CPS`, `V.I.P.` → `VIP`) before rendering karaoke subtitles so zero TTS hacks appear on screen (`onscreen-text-hygiene`).
