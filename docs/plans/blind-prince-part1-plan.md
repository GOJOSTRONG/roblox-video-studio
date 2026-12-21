# Implementation Plan — "In This Town: The Blind Cat Summoner Prince (Part 1)"

## Goal Description

Build a brand-new, high-retention, cinema-grade `9:16` vertical YouTube Short (`1080×1920`, `30 FPS`) in a dedicated project folder `projects/blind-prince-part1/` featuring:

1. **Classic `"In this town..."` Opening & Elaborate World-Building:** Opens with a sweeping **aerial drone flyover** across a richly detailed medieval-fantasy Purrfect Harvest royal town before dropping down onto our hero.
2. **Respectful, Heartfelt Hero — Mute & Blind Crown Prince Gary (Cat Summoner):** Gary cannot speak or see, yet communicates with his loyal cats through touch, listening, and finger snaps. After King Sterling passes away, Gary's cruel stepmother despises his disability and schemes to crown her own son **Briggs**.
3. **The Forest Trap, Mercenary Ambush & Official Purrfect Harvest Game Cats:** Tricked into searching for Briggs inside a lush, high-detail forest, Gary is ambushed by hired mercenaries. His summoned **official Purrfect Harvest game cats** (`Singularity Void Cat`, `Ninja Cat`, `Barn Tabby`, `Lightning Cat`) burst out of a glowing summoning circle to physically defend him with real combat physics.
4. **Subtle Mid-Story Animated Subscribe Pop-Up (`~62%–74%`):** Drops cleanly in the top-center safe zone right at the peak forest ambush climax (when retention is highest), animates a sleek cursor click → `"Subscribed"` + ringing bell chime, and glides away cleanly before the finale.
5. **Thundering Waterfall Slip & PART 2 Cliffhanger:** Blind to the slick mossy cliff behind him while protecting his cat, Gary slips on wet moss/gravel and plunges over a roaring animated 3D waterfall into the swirling mist — freezing on a dramatic **`TO BE CONTINUED... / PART 2`** sting!
6. **Maximum Visual Quality (HTML + Poly Haven PBR + Official Game Assets + Real Physics):**
   - **HTML5 Canvas procedural architectural & water texture generation** combined with our repo's **Poly Haven HDRI sky (`day.hdr`)**, **13 normal-mapped PBR surface textures** (`brick`, `shingle`, `stone`, `cobble`, `planks`, `wood`, `grass`, `fabric`), and **3-angle photographic trees (`fir_a`, `fir_b`, `fir_c`, `island_tree_01`)**.
   - **Real physics & common sense** (`physics_anim.js`): zero telekinetic props, hand-socket weapon/staff gripping, grounded footstep strides, real wet-moss cliff slip + tumbling gravel splash physics, articulated 4-paw game-cat leaps, 3-frame hit-stop, camera trauma shake, and sculpted 3D hair on the Cruel Stepmother Queen.
   - **Precise TTS & Subtitle Pausing:** Every scene uses calibrated `pause_after` gaps, dedicated `0.45–0.90s` dramatic silence beats, and millisecond-locked word-boundary karaoke captions so viewers have time to absorb the drone town, forest visuals, cat summons, and waterfall fall.

---

## User Review Required

> [!IMPORTANT]
> **YPP Brand-Safety Wording Adaptation (Keep Monetization 100% Green):**
> Our strict YPP compliance gate (`audit_ypp_compliance.py`) flags graphic/harsh phrasing like *"kill him"* or *"make sure he is dead"* as yellow-icon demonetization risks. In the spoken TTS narration, I will deliver the **exact same dark, tense betrayal** using 100% YPP-safe cinema phrasing—for example:
> - *"ensure Gary never returned from the woods"*
> - *"hired ruthless mercenaries to ambush him deep inside the forest so Briggs would take the crown"*
> Please confirm this phrasing keeps the exact drama you want while protecting monetization!

> [!NOTE]
> **Dedicated Project Folder (`projects/blind-prince-part1/`):**
> This will be created as a brand-new project (`projects/blind-prince-part1/` → `/storage/emulated/0/Download/Yt shorts/blind-prince-part1.mp4`) so your previous `the-weakest-prince` video stays completely preserved.

---

## Open Questions

Please reply with your preferences on these 3 creative choices before I start building:

1. **Target Duration (`~72–80s` vs. `~58s`):** Because this story has an elaborate opening (aerial drone town + royal palace + mute/blind prince introduction + stepmother trap + lush forest ambush + cat defense + waterfall cliffhanger) **and** deliberate subtitle/TTS pauses, **`~72–78 seconds`** gives every beat room to breathe without rushing (YouTube Shorts supports up to 3 minutes). Prefer **~75s well-paced** (Recommended) or tightly compressed **~58s**?
2. **Visual Style for Blind Prince Gary's Eyes:** How would you like Gary's blindness depicted respectfully and clearly on screen?
   - **Option A (Recommended):** Soft, serene **pale misty sky-silver eyes** (with a delicate white silk blindfold/ribbon option or peaceful unfocused gaze) + a carved wooden **guide staff** + his hand resting gently toward his cat's head to "see" through touch.
   - **Option B:** Softly **closed peaceful eyes** at all times + white royal blindfold ribbon across his eyes (anime blind-swordsman/summoner aesthetic).
3. **Official Purrfect Harvest Game Cat Lineup:** We found all 37 official game cat PNGs in `PurrfectHarvest_Promo/Assets/Individual_PNGs/Cats/`. For Gary's forest protectors, I recommend:
   - **Lead Loyal Guide Cat:** `Singularity_Void_Cat` (wearing King Sterling's red scarf collar)
   - **Summoned Forest Defenders:** `Ninja_Cat` (red headband + shuriken collar), `Barn_Tabby` (agile classic tabby), and `Lightning_Cat` (golden electric striker)
   - Plus their **official PNG game icons** flashing briefly inside the glowing 3D Summoner Circle as each articulated 3D game cat leaps out! Want any other cats swapped in (e.g., `Samurai_Cat`, `Knight_Cat`, `Aurora_Spirit_Cat`)?

---

## Elaborate Scene-by-Scene Script, Environment, Props & Precise Pause Plan

```mermaid
flowchart LR
  S1["S1: Drone Town Intro<br/>In this town... (0-9s)"] --> S2["S2: Drop MC Gary<br/>Mute & Blind Prince (9-19s)"]
  S2 --> S3["S3: King Passes &<br/>Stepmother Plot (19-30s)"]
  S3 --> S4["S4: Stepmother's Trap<br/>Find Briggs in Forest (30-40s)"]
  S4 --> S5["S5: Deep Forest &<br/>Mercenary Ambush (40-50s)"]
  S5 --> S6["S6: Game Cats Defend +<br/>Subtle Subscribe Pop-Up (50-63s)"]
  S6 --> S7["S7: Wet Moss Slip &<br/>Waterfall Cliffhanger (63-76s)"]
```

| Scene | Timing & Exact Pause | Background Environment & Lighting (HTML + Poly Haven) | Key 3D/HTML Props & Cast | Camera & Physics Action | Narration (Signature Channel Voice) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **S1 — Aerial Town Intro** (`s01`) | `0.0–8.5s` + `0.45s` pause | **HTML-Baked Medieval Royal Town** under real Poly Haven `day.hdr` sky: 18 multi-story timber & brick cottages, shingled roofs, stone plaza fountain, market awnings, lantern posts, rising chimney smoke, Royal Castle spires in background, lush edge fir trees. | Cobblestone market square, fountain water ripples, fluttering royal banners, distant walking villagers. | Sweeping high **aerial drone glide** (`y=26 → y=7`) curving over the gabled rooftops and descending smoothly into the Royal Castle courtyard. | *"In this town, the royal crown belongs to the strongest cat summoner... and one quiet prince held a gift nobody understood."* |
| **S2 — Drop the MC: Blind & Mute Prince Gary** (`s02`) | `9.0–18.5s` + `0.50s` pause | **Royal Castle Courtyard & Archway:** Sunlit carved stone colonnade, warm golden morning light beams, royal red carpet, framed HTML-painted Golden Portrait of King Sterling in background. | **Prince Gary** (golden circlet, carved oak walking staff in `handSocketR`, Sterling's red wrist scarf, respectful blind eyes), **Singularity Void Cat** (official Purrfect Harvest game cat wearing Sterling's red collar) guiding Gary's boot. | Camera lands smoothly in front of Gary; Gary kneels gently, listens silently (mute — peaceful expression), touches his guide cat's ears, snaps softly → soft cyan summoner spark blooms. | *"Meet Crown Prince Gary. Born mute and blind, he could never speak a word or see a face... yet every loyal cat in the kingdom answered his touch."* |
| **S3 — King's Passing & Cruel Stepmother** (`s03`) | `19.0–29.5s` + `0.55s` pause | **Royal Throne Hall (Mood Shift → Cool Shadowed Twilight):** Tall stained-glass HTML windows casting purple-blue shafts across marble tiles, King Sterling's empty golden throne draped in black-and-gold velvet cloth. | **Cruel Stepmother Queen** (`alchemist_zara_v3.glb` + brand-new **sculpted 3D regal updo/flowing hair** + gold spiked tiara + crimson-black velvet cape), smirking **Briggs** standing beside her eyeing the velvet crown cushion. | Grounded pace across hall; Stepmother glances with cold disgust at blind Gary's walking staff, whispers to Briggs, and grips the golden throne armrest. | *"When King Sterling peacefully passed away, Gary's cruel stepmother hated the thought of a blind prince taking the throne. She was determined to crown her own son, Briggs... no matter the cost."* |
| **S4 — The Stepmother's Forest Trap** (`s04`) | `30.0–39.5s` + `0.45s` pause | **Castle Forest Gate (Dusk Amber → Deep Pine Mist):** Heavy iron castle gate opening onto the winding dirt trail leading into the towering Whispering Pines Forest. | Stepmother putting on a fake-sweet smile, gently guiding Gary's shoulder toward the forest path; Gary trusting her voice, gripping his wooden guide staff as **Singularity Void Cat** narrows its eyes suspiciously at her. | Two-shot camera → tracks behind Gary stepping out of the sunlit gate into the misty emerald forest trail with grounded footsteps & crunching dust puffs. | *"Putting on her sweetest voice, she tricked trusting Gary—telling him Briggs was lost deep inside Whispering Forest. Without hesitating, Gary stepped into the woods with only his loyal cat."* |
| **S5 — Quality Deep Forest & Mercenary Ambush** (`s05` + `drop_ambush` `0.50s` silence) | `40.0–50.5s` + **`0.50s` hard silence drop** | **High-Detail Poly Haven Forest:** 70+ real 3-angle photographic fir & leafy trees (`fir_a/b/c`, `island_tree_01`), volumetric sunbeams piercing fog, mossy granite boulders, swaying ferns, fallen moss logs, drifting forest leaves, distant mist hinting at a roaring canyon cliff behind Gary. | **3 Hired Forest Mercenaries** (dark hooded cloaks, masked/scarred faces, real hand-gripped steel blades & halberd) stepping physically out from behind massive pine trunks to surround Gary! | Slow eerie push-in → **0.50s hard silence drop** as dry twigs snap behind Gary; his guide cat's ears pin flat back, glowing magenta-cyan eyes flaring at the ambushers! | *"Deep beneath the towering pines, three hired mercenaries stepped out from the shadows... paid by his stepmother to make sure Gary never walked back out."* |
| **S6 — Summoned Game Cats Attack! (+ Subtle Mid-Story Subscribe Pop-Up `62%–74%`)** (`s06`) | `51.0–63.5s` + `0.35s` pause | **Forest Clearing Battleground** with rising swirling cyan-violet summoning runes lighting up the pine trunks & ferns! | **Official Purrfect Harvest Game Cats:** `Singularity_Void_Cat`, `Ninja_Cat`, `Barn_Tabby`, `Lightning_Cat` bursting out of a 3D Summoner Circle (flashing official game cat PNG icons!) with full 4-paw pounce physics, 3D claw slashes, sparks, 3-frame hit-stop, and **Subtle Animated Subscribe Pop-Up** at top-center (`y=235px`)! | Mercenary swings blade → Gary hears the whoosh & ducks cleanly with real footwork → snaps fingers → 4-cat squad vaults off mossy rocks & trunks, clawing weapons out of mercenaries' hands (real bouncing dropped blades + camera shake!). | *"Gary heard steel cut the air, ducked low, and snapped his fingers. Instantly, his summoned cats erupted from the shadows—pouncing straight at the mercenaries to shield their prince!"* |
| **S7 — The Waterfall Slip & PART 2 Cliffhanger** (`s07` + `end_hold` `1.60s`) | `63.8–76.0s` (incl. `1.60s` cliffhanger hold) | **Thundering High Waterfall Cliff Gorge:** Multi-tiered wet mossy granite rock wall, rushing animated rapids, **3-layer scrolling HTML-Canvas 3D Waterfall Curtain** crashing 30 units down into churning foam & billowing rising mist clouds! | Slick glistening wet-moss cliff lip, loose rolling gravel stones (real ballistic splash physics!), **Singularity Void Cat** lunging desperately at the cliff edge as Gary's walking staff clatters and tumbles over the edge! | Gary steps back dodging a lunging mercenary — his rear heel hits slick wet moss (`real slip + arms windmilling + loose pebbles falling!`). Camera whips over the roaring waterfall drop as Gary plunges backward into the mist, freezing mid-fall with roaring water + sub-bass cliffhanger boom + **`TO BE CONTINUED... / PART 2`** card! | *"Protecting his cat, Gary stepped back... never knowing he stood on the slick edge of Thunder Falls. His boot slipped on wet moss—and the crown prince plunged straight into the roaring waterfall below. Subscribe for Part Two!"* |

---

## Proposed Changes

All new files will live cleanly inside `projects/blind-prince-part1/` (and one reusable dark-fantasy/waterfall BGM generator in `scripts/`):

### 1. Script, Precise-Pause TTS & Atmospheric Soundscape
- #### [NEW] `projects/blind-prince-part1/script-master.md`
  Full director breakdown documenting every scene's background visuals, lighting, HTML/3D props, cast acting, camera moves, exact narration, and calibrated pause durations.
- #### [NEW] `projects/blind-prince-part1/script-timed.json` & `script-tts.txt`
  Exact `edge-tts` (`en-US-AndrewMultilingualNeural`, signature channel pitch `+34Hz..+44Hz` + `1.09x` sparkle) timing ledger with precise `pause_after` (`0.35s–0.55s` between major scene reveals) and a `0.50s` hard-zeroed silence drop right before the mercenary ambush + `1.60s` dramatic waterfall cliffhanger hold.
- #### [NEW] `scripts/generate_forest_waterfall_bgm.py`
  100% pure-Python stdlib procedural orchestral/fantasy score synthesizer (`12 kHz` → `48 kHz`):
  - **S1–S2:** Gentle celesta + warm strings + airy flute (aerial town wonder & tender prince theme).
  - **S3–S4:** Dark low cello ostinato + tense pizzicato (stepmother's betrayal & trap).
  - **S5:** Forest wind ambience + eerie suspense riser → hard `0.50s` silence drop.
  - **S6:** Fast heroic taiko drums + pulsing bass + subtle crisp 2-note **Subscribe click-ding** synced to the animated cursor click (`~65%` mark).
  - **S7:** Rising **roaring procedural pink-noise waterfall cascade** + wet gravel slip whoosh + massive deep sub-bass cliffhanger boom (`90Hz → 30Hz`) + lingering dark chord fade!
- #### [NEW] `projects/blind-prince-part1/build_audio.py`
  Orchestrates `tts_timed.py`, signature `1.09x` voice filter, `generate_forest_waterfall_bgm.py`, sidechain ducking, `-14 LUFS / -1.5 dBTP` mastering, and hard-zeroed silence drop verification.

---

### 2. Respectful Custom Character Faces & Sculpted 3D Hair
- #### [NEW] `projects/blind-prince-part1/build_prince_faces.py`
  Pure-Pillow generator building crisp `512×512` transparent face PNGs (composited over warm Roblox skin in Three.js) + a QA contact sheet (`qc/textures-qa-sheet.png`):
  - **Prince Gary (Blind & Mute):** `gary_blind_serene`, `gary_blind_listen`, `gary_blind_smile`, `gary_blind_alert`, `gary_blind_fall` (styled per your answer to Open Question #2!).
  - **Cruel Stepmother Queen:** `stepmom_fake_sweet`, `stepmom_cold`, `stepmom_cruel_smirk`.
  - **Hired Mercenaries:** `merc_mask_glare`, `merc_mask_shock` (bandit half-mask + narrowed fierce eyes).
  - **HTML-Painted Royal Portrait of King Sterling:** Framed castle portrait honoring *The Empty Bus Stop* continuity.

---

### 3. HTML-Generated High-Detail Worlds, Buildings, Trees & Animated Waterfall
- #### [NEW] `projects/blind-prince-part1/webgl/html_world_gen.js`
  Dedicated HTML5 Canvas + Three.js procedural environment factory:
  - **HTML Architectural Texture Baker (`bakeMedievalFacadeCanvas`):** Uses HTML5 Canvas2D to draw richly detailed timber beams, stone quoins, warm sunlit leaded-glass windows, arched wooden doors, flowerboxes, and royal banners — paired with Poly Haven `brick_n.jpg`, `shingle_n.jpg`, `stone_n.jpg`, `cobble_n.jpg`, `wood_n.jpg` normal maps!
  - **Set 1 — Royal Town Drone Arena (`buildRoyalTownSet`):** 18 varied multi-story cottages along winding cobblestone avenues, central tiered stone fountain with animated ripple ring, 4 striped market stalls, castle stone curtain wall & twin gilded spires, glowing lantern posts, and edge fir trees under real **Poly Haven `day.hdr`** environment lighting!
  - **Set 2 — Royal Courtyard & Throne Hall (`buildPalaceSet`):** Grand colonnade, marble tiles, King Sterling's framed golden portrait, draped royal throne, stained-glass HTML light shafts, and iron Forest Gate.
  - **Set 3 — Quality Deep Forest & Thunder Falls Gorge (`buildForestWaterfallSet`):**
    - **70+ real 3-angle Poly Haven photographic trees** (`fir_a`, `fir_b`, `fir_c`, `island_tree_01` loaded from `/suite-tex/trees/`), properly tinted & fog-blended into deep forest depth!
    - Volumetric diagonal god-ray light shafts piercing the canopy, mossy granite boulders, 3D fern clusters, fallen hollow logs, and drifting autumn/emerald leaf particles.
    - **Animated 3-Layer HTML-Canvas 3D Waterfall (`updateWaterfall(t)`):**
      - Carved multi-tiered mossy dark-granite cliff overhang (`x = 200`, drop height `26` units!) with slick dark-emerald wet moss right at the ledge lip.
      - **Layer 1 (Core Cascade):** Vertically scrolling HTML-Canvas procedural rushing water curtain (layered turquoise-white current streaks + subtle vertex wave displacement).
      - **Layer 2 (Outer Foam Veil):** Faster scrolling translucent white froth streaks cascading over rocky steps.
      - **Layer 3 (Billowing Plunge Mist & Spray):** 30 rising, expanding additive mist spheres + flying water droplets churning at the cliff base and wafting up past Gary as he falls!

---

### 4. Official Purrfect Harvest Game Cats (3D Articulated + PNG Summon Emblems)
- #### [NEW] `projects/blind-prince-part1/webgl/game_cats_3d.js`
  - **1:1 Voxel-Accurate 3D Game Cat Builder (`buildGameCat3D(kind)`):** Faithfully constructs the exact blocky Purrfect Harvest game cat anatomy directly matching `PurrfectHarvest_Promo/Assets/Individual_PNGs/Cats/`:
    - `Singularity_Void_Cat`: Deep obsidian cube body, neon-magenta glowing outlined eyes, pink-white muzzle, stepped ears with magenta inner triangles, purple boots, striped upright articulated tail + King Sterling's crimson scarf collar!
    - `Ninja_Cat`: Charcoal-slate cube body, bright red 3D shinobi headband with fluttering tail ties, tiny silver shuriken collar charm, white mittens, striped tail!
    - `Barn_Tabby`: Warm brown tabby stripes baked onto HTML canvas texture, striped tail, white paws, golden bell!
    - `Lightning_Cat`: Golden-amber fur with glowing cyan-yellow lightning bolt crest & crackling speed sparks!
  - Every game cat uses full **`CatFighterRig` physics**: 4-paw articulated bounding gallop, predatory pinned-ear crouch, ballistic parabolic pounce pitched along velocity, glowing 3D claw slashes, and dust-puff landings!
  - **Official Game Asset Summon Hologram:** Loads the actual official PNGs from `/PurrfectHarvest_Promo/Assets/Individual_PNGs/Cats/*.png` onto rotating glowing runes inside Gary's 3D Summoner Circle right as the cats leap out!

---

### 5. Real Physics Engine, Sculpted 3D Hair & Mid-Climax Subscribe UI
- #### [NEW] `projects/blind-prince-part1/webgl/physics_anim.js`
  Reuses and expands our verified physics engine (`evalBallisticBounce`, `solveBallisticVelocity`, `evalHitStop`, `evalCameraShake`, `createGroundedRig` with warm Roblox skin fill, `createPhysicsVFX`), plus:
  - **Sculpted 3D Regal Queen Hair (`upgradeStepmomHair3D`):** Multi-strand curved 3D swept locks, royal high chignon bun + flowing side waves + golden spiked tiara with physics sway!
  - **Real Wet-Moss Cliff Slip & Waterfall Fall Physics:** Gary's rear boot slides backward on wet moss, torso tilts past center-of-mass (`angular acceleration`), arms windmill realistically, oak walking staff slips from `handSocketR` tumbling with gravity, loose gravel stones bounce off the lip into the waterfall mist, and Gary plunges on a genuine Newtonian falling curve!
- #### [NEW] `projects/blind-prince-part1/webgl/scene.js`, `render.mjs`, `index.html`, `package.json`
  - **Subtle Mid-Story Animated Subscribe Pop-Up (`drawSubscribePopup`):** Renders crisp vector UI at top-center (`y = 235px`) across `62%–74%` of the video (during the forest cat-defense climax) with spring pop-in → smooth cursor glide → click ripple → `"Subscribed"` morph + gentle rocking gold bell → clean slide-out!
  - **Precise Subtitle Timing:** Millisecond-locked WordBoundary karaoke captions cleanly cleared during every dramatic pause, the `0.50s` ambush silence drop, and the `1.60s` waterfall cliffhanger freeze (`TO BE CONTINUED... / PART 2 COMING SOON`).
  - **Dual 9-Panel Visual QA Sheets (`render.mjs --gate2`):**
    1. `gate2-blind-prince-sheet.png` — All 7 story scenes (Drone Town, Blind Prince Gary, Stepmother + Sculpted Hair, Forest Gate, Mercenary Ambush, Game Cats Defend + Subscribe Pop-Up, Waterfall Slip & Part 2 Card).
    2. `gate2-details-qa.png` — Close-ups of **Blind Gary's face**, **Stepmother's sculpted 3D hair**, **Official Game Cats 3D lineup**, **HTML Town rooftops**, **Poly Haven Forest trees**, **Mid-Climax Subscribe Pop-Up click state**, and **3 consecutive Waterfall Slip & Plunge physics frames**!

---

## Verification Plan

### Automated Tests
1. **On-Screen Text Hygiene Lint:**
   `python3 .agents/skills/onscreen-text-hygiene/scripts/lint_onscreen_text.py projects/blind-prince-part1` → must exit `0` (`[PASS]`).
2. **YPP Strict Compliance Audit:**
   `python3 .agents/skills/ypp-quality-story-compliance/scripts/audit_ypp_compliance.py projects/blind-prince-part1 --strict --json-out projects/blind-prince-part1/qc/ypp-audit-report.json` → must exit `0` (`PASS`, 0 warnings).
3. **JS Syntax Check:**
   `node --check` on every `.js` / `.mjs` module under `projects/blind-prince-part1/webgl/`.
4. **Audio Silence & Loudness Verification:**
   Verify `-14 LUFS` master mix and hard-zeroed `0.50s` ambush silence window (`RMS = 0.000000`) via `build_audio.py`.
5. **Final MP4 Stream Verification:**
   GitHub Actions `merge-and-verify` + local `ffprobe` verifying `1080×1920`, `30/1 FPS`, `h264 yuv420p`, `48000 Hz` stereo `aac`, non-zero size, and Android Media Scanner broadcast (`result=0`).

### Manual Visual Verification
1. **Face & Texture QA Sheet:** Visually inspect `projects/blind-prince-part1/qc/textures-qa-sheet.png` via `read_file` before running WebGL.
2. **Dual Gate 2 Visual QA Sheets (Before Full 30 FPS Render):** Trigger `gh workflow run render-threejs-short.yml -f project_slug=blind-prince-part1 -f mode=gate2 -f fps=30 -f glscale=0.67`, download and visually inspect **all 18 panels** across `gate2-blind-prince-sheet.png` and `gate2-details-qa.png` (checking drone town detail, Poly Haven forest trees, official game cat shapes, Stepmother's 3D hair, Subscribe pill clarity, waterfall flow, and zero clipping/skin issues).
3. **Final Render & Delivery:** Only after both QA sheets pass 100%, run the 6-VM parallel 30 FPS render (`mode=both`), deliver to `/storage/emulated/0/Download/Yt shorts/blind-prince-part1.mp4`, and append Shorts titles, hashtags & YT Studio tags (`<=500` chars) to `yt-shorts-titles-hashtags.txt`.
