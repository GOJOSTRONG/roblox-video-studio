# Director's Cut & 3D Production Spec — Carry My Bags (Episode 1: The E-Rank System & The Real World)

- **Project Slug:** `carry-my-bags-ep1-real-world`
- **Engine:** Hybrid Elseworld 4-Pillar Three.js WebGL (`ACESFilmicToneMapping`, `0.35× UnrealBloomPass` threshold `0.88`, `PCFSoftShadowMap`, `CinematicGradeAOShader`, GLSL dual-phase flow maps, Fresnel god rays, 2-frame B&W manga impact snap) rendered at `1080×1920` (`30 fps`) via 20-VM GitHub Actions parallel pipeline.
- **Vertical Lens Standard:** `54°` vertical FOV (`d = 6.5–13.5` for full characters, `d = 2.8–4.4` for tight reaction close-ups & prop macro inserts). Safe zones: `top >= 150px`, `bottom >= 320px`, `right >= 120px`, karaoke captions centered at `y = 1485`.
- **Anti-Ghost & Sightline Gate:** Every shot audited by `window.auditCameraSightline(t)` (both raycast occlusion & `>= 1.85` unit pairwise character separation). Target: `36/36 [CLEAR]` across 4× 9-panel Gate 2 sheets before cloud video render.

---

## 1. Visual World, Color Script & Twist Palette

| Act | Visual World | Primary Palette | Lighting & Atmosphere |
|---|---|---|---|
| **Act I (Sc 01–03)** | Rainy City Gate + Clinical Awakening Hall | Steel Slate `#111827`, Gate Cyan `#38bdf8`, Gold High-Rank `#fbbf24`, Dim Porter Grey `#94a3b8` | Cold rain blue vs. gleaming white-gold scanner crystal; `FogExp2(0x0b1220, 0.016)`. |
| **Act II (Sc 04–08)** | Leaky Room → Guild Hall → Muddy Gate → Dungeon Cave → Payout Desk | Damp Apartment Indigo `#0f172a`, Guild Marble `#e2e8f0`, Campfire Amber `#f97316`, Shadow Teal `#164e63` | Harsh split-temperature storytelling: warm fire/gold belongs to Briggs; cold shadow blue belongs to Gary. |
| **Act III (Sc 09–10)** | White Tile Guild Floor (Public Firing) | Hard Fluorescent White `#f1f5f9`, Revoked Crimson `#ef4444` | Unforgiving overhead clinical light; zero warm comfort; red HUD bleed over Gary's face. |
| **Act IV (Sc 11–12)** | Rainy Scrap Alley → Dark Apartment (`11:42`) → Capsule Slam | Wet Brick Navy `#0a0f1c`, Capsule Cyan `#22d3ee`, Glitch Red `#ff2e4c` | Vertical rain streaks, cyan puddle reflections, claustrophobic glass canopy reflection. |
| **Act V (Sc 13–15)** | Moonlit Mount Hua Pavilion → Dark Room (`11:47`) → **Blazing Golden Eyes** | Mount Hua Crimson `#991b1b`, Lunar Silver `#cbd5e1`, **Awakening Qi Gold `#ffd84d`** | Warm lunar-gold Qi rings breathe over sleeping Gary → cold apartment blue shatter → **blazing golden-cyan iris bloom** breaking the grey HUD in two! |

---

## 2. Audio Arc, Clean Foley & 3 True Silence Drops

- **Voice Track:** `en-US-AndrewMultilingualNeural`, locked `rate="+16%"`, `pitch="+38Hz"`, `1.09×` sparkle lift (`vo-words.json` scaled by `1 / 1.09`).
- **BGM Score Arc (100% cleared CC0/CC-BY stems from existing `carry-my-bags` / `carry-my-bags-ep1` libraries, sidechain-ducked `-12 dB` under voice):**
  - `0:00–0:32` (Act I): `soft_synth.mp3` + low tense pulse (`uneasy_strings.mp3` fade-in on Awakening Crystal)
  - `0:32–1:28` (Act II): `lonely_piano.mp3` (morning room & payout) crossfading into `uneasy_strings.mp3` (gate & cave labor)
  - `1:28–2:15` (Act III–IV): `uneasy_strings.mp3` swelling on firing → `lonely_piano.mp3` + steady `alley_rain.mp3` bed in scrap alley
  - `2:16–2:34` (Sc 13 Mount Hua Sleep): **`bamboo_flute.mp3`** ethereal drift + soft golden Qi resonance hum
  - `2:42–2:54` (Sc 15 Waking Cliffhanger): Deep sub-bass Qi detonation boom (`impact-bass-1.mp3`) + crisp glass fracture + rising low brass chord (`epic_heroic.mp3` low swell)
- **Mandatory `0.000000` RMS Silence Drops (Zero BGM, Zero Rain, Zero Caption Bleed):**
  1. **`drop_slam` (`0.65s`)** — Immediately after the capsule lid slams shut & floor dissolves into ink (before Mount Hua silk reveal).
  2. **`drop_wake` (`0.55s`)** — Immediately after the Mount Hua sleep beat before smashing back to the `11:47` real-world wall clock.
  3. **`drop_eyes` (`0.72s`)** — Right after the hydraulic hiss opens the capsule lid, holding dead silence on Gary's closed eyes before they snap open blazing with golden power!
- **Audio Hygiene Rule:** Permanently ban the 10 legacy corrupted Wikimedia SFX files (`BANNED_SFX` guard enforced in `build_audio.py`). Mix normalized to `-14 LUFS`, `-1.65 dBTP` (including `0.65 dB` AAC inter-sample headroom per commit `acf04a7` so final MP4 stays `<= -1.0 dBTP`).

---

## 3. Shot-by-Shot Director's Score (15 Scenes · 44 Planned Cuts)

*Note: All action timings below use snappy real-world motion (`0.16s–0.45s` snaps via `snap()`), zero slow-motion crawls, and 1-to-1 lock to `SEG_MAP[id]` timestamps once `build_audio.py` runs.*

### Act I — How The Real-World System Works (`0:00 – 0:32`)

| Scene | Shots | Camera Grammar & Performance | Diegetic On-Screen Elements (Hygiene-Clean) | SFX & Lighting Cue |
|---|---|---|---|---|
| **Sc 01** City Gate & Wrist HUD | **01A** Low wet puddle reflection → tilt up to Gary's wrist HUD<br>**01B** Wide push toward towering blue Dimensional Gate<br>**01C** Close-up glowing blue Monster Core in gloved hand | `01A`: Start on rain-rippled puddle at `0.000s`, tilt smoothly up onto Gary's weathered sleeve & dim grey wrist projection.<br>`01B`: Pull wide (`d=12.5`) revealing a 12-unit swirling cyan Gate (`DungeonGateFlowShader`) across a barricaded city avenue (`road_barrier.glb`, `overturned_car.glb`), distant dark beast silhouette behind the portal mist.<br>`01C`: Tight insert on a faceted radiant `monster_core.glb` rotating above a C-rank hunter's palm. | `RANK: E  \|  PORTER` (dim grey wrist HUD)<br>`RANK: C` (warm gold background badge) | `alley_rain.mp3`, low portal hum, crisp `chime.mp3` on core gleam. |
| **Sc 02** Guild Awakening Crystal | **02A** Wide Awakening Hall — B-Rank hunter scans<br>**02B** Tight macro on Gary's palm pressing the Crystal (**Clue 1**)<br>**02C** Medium reaction on Gary as grey `E` locks in | `02A`: Clean marble chamber, glowing octagonal quartz **Awakening Crystal** centered (`d=9.5`). A hunter places palm on glass → golden aura flares, overhead hologram stamps `RANK: B`.<br>`02B`: **Clue 1:** Gary presses bare palm against crystal; for **3 frames (`0.10s`)** a fierce golden vein sparks deep inside the quartz — then dies into flat dull grey.<br>`02C`: Camera pushes slowly on Gary's stoic face (`hero_tired.png`) as grey text locks beside his cheek. | `RANK: B  \|  POWER: 420`<br>`SENSOR: GATE MANA`<br>`RANK: E  \|  POWER: 12`<br>`[LOCKED]` | `sparkle.mp3` (golden B-rank), brief metallic `ping.mp3` + low `error.mp3` buzz on Gary's grey lock. |
| **Sc 03** The Porter Law | **03A** High-angle tower chart (`S` → `E`)<br>**03B** Low push on Gary strapping empty harness in grey hallway | `03A`: Sleek glowing glass guild wall displaying rank ladder (`S / A / B / C / D / E`) lit golden at top, cold dead grey at bottom.<br>`03B`: Match cut down into the basement prep room as Gary hoists a heavy empty strap over one shoulder and exhales softly. | `S · A · B · C · D · E` (diegetic guild wall chart) | Subtle fluorescent buzz + heavy canvas strap cinch. |

### Act II — What Gary Always Does: The Daily Loop (`0:32 – 1:28`)

| Scene | Shots | Camera Grammar & Performance | Diegetic On-Screen Elements | SFX & Lighting Cue |
|---|---|---|---|---|
| **Sc 04** 5:30 AM Leaky Room | **04A** Drip into tin bucket + `05:30` alarm + taped rent notices<br>**04B** Side medium: Gary eating cold rice & lacing boots | `04A`: Rain streaks window; single water droplet splashes in bucket; camera glides past yellowed `RENT DUE` slips taped beside his dim grey wrist HUD.<br>`04B`: Gary sits hunched on a bare mattress, sets down a small tin bowl, pulls bootlaces taut (`0.25s` snap), and stands up before sunrise. | `05:30` (alarm clock)<br>`RENT OVERDUE` (taped wall slips)<br>`RANK: E  \|  PORTER` | Soft rain on glass, gentle tap-drip, bootlace pull. |
| **Sc 05** Guild Dispatch Hall | **05A** Wide Guild floor: Briggs's squad glides through VIP scanner arch<br>**05B** Low angle behind cold steel porter rail — Briggs points | `05A`: Gleaming white terrazzo hall; green scanner arch chimes as Briggs (`hunter_leader.glb`) and two hunters swagger past an illuminated payout wall.<br>`05B`: Camera sits behind horizontal steel bars framing Gary and two slumped porters; Briggs strolls past, stops, and lazily jerks a gloved finger at Gary with a smug grin. | `CORE RATE: 48,000 CR` (wall display)<br>`VIP ACCESS — C+` (arch light)<br>`PORTER DISPATCH` (steel sign) | `notification.mp3` (green scanner arch), echoing footsteps on marble. |
| **Sc 06** Gate Staging & 80kg Pack | **06A** Briggs's sneer & `0.32s` pack hurl<br>**06B** Medium impact catch — Gary absorbs `80 kg` (**Clue 2**)<br>**06C** Low side-tracking stride into the roaring blue Gate | `06A`: Briggs pivots hips and hurls `heavy_pack.glb` cleanly across open frame.<br>`06B`: **Clue 2:** Pack hits Gary's chest at `t0 + 0.32s`; `hero_flinch.png` wince (`0.22s`), waist dips `10°`, **boots stay rock-planted in wet mud without sliding an inch**.<br>`06C`: Low heroic side-track (`d=7.8`): Gary marches steadily under towering pack + strapped blades + iron crate, while Briggs's empty-handed squad laughs ahead. | *(None — pure acting & lighting contrast)* | `whoosh-short.mp3`, heavy `bag_thud.mp3` + mud squish, deep Gate roar. |
| **Sc 07** Dungeon Fire vs. Shadows | **07A** Split-temperature wide: warm campfire right vs. dark shadows left<br>**07B** Tight close-up: Gary scrubbing dark monster grime off a nicked blade<br>**07C** Coin flick at Gary's knee + witty half-smile close-up | `07A`: Iconic two-temperature composition: Briggs holding a radiant blue core beside crackling amber flames while Gary kneels alone against wet blue cave stone.<br>`07B`: Tight `d=3.6` shot on `stained_blade.glb` across Gary's lap; rhythmic cloth scrubbing (`0.28s` stroke cycle) clearing dark grime off steel.<br>`07C`: Hunter's boot enters frame right, flicking a dull copper coin onto stone beside Gary's knee. Cut tight to Gary (`hero_wry.png`): head tilts 6° toward his grey wrist HUD, tired wry smile, fingers close calmly over the coin. | `RANK: E  \|  PORTER` (faint wrist glow reflecting in puddle) | `campfire.mp3`, rhythmic cloth-on-steel wipe, single crisp coin bounce. |
| **Sc 08** Guild Payout Counter | **08A** Briggs's gold terminal (`+48,000 CR`)<br>**08B** Match cut to Gary's narrow porter window (`+40 CR`) | `08A`: Briggs leans casually on polished marble watching golden credits climb with a triumphant laugh.<br>`08B`: Hard graphic match cut in the exact same screen quadrant: cold grey glass blinks `+40 CR`; Gary collects two crumpled bills, lowers his chin, and walks toward the rain-streaked exit. | `+48,000 CR` (gold scanner terminal)<br>`+40 CR` (porter glass window) | Bright `chime.mp3` (Briggs) vs. flat single `click-soft.mp3` (Gary). |

### Act III — The Public Breaking Point (`1:28 – 1:50`)

| Scene | Shots | Camera Grammar & Performance | Diegetic On-Screen Elements | SFX & Lighting Cue |
|---|---|---|---|---|
| **Sc 09** The Snapped Strap | **09A** Overloaded Gary stumbles out of storm door — strap snaps (`0.18s`)<br>**09B** Steel canteen rolls into Employer's polished shoe<br>**09C** Briggs raises phone camera & grins (`flash` pop) | `09A`: Storm gusts behind the guild entrance; Gary carries twin crates; top leather strap snaps sharply (`0.18s`), crate tips.<br>`09B`: Low floor-level track following the spinning dented canteen straight until it *clinks* dead against `employer_boss.glb`'s black leather shoe.<br>`09C`: Tight medium on Briggs holding `phone_cam.glb` angled down at Gary, laughing as a white camera flash pops. | *(None — zero fake `REC` HUD!)* | Leather tear snap, metallic canteen clatter, camera shutter flash, cruel laughter. |
| **Sc 10** Public Firing & Revoked HUD | **10A** High-angle wide: Employer scatters coins over Gary on white tile<br>**10B** Tight push-in on Gary's wrist HUD turning crimson (`CONTRACT: REVOKED`)<br>**10C** Low eye-level scan of motionless hunter boots | `10A`: Employer sweeps silver coins sharply downward (`0.26s` arm flick); coins scatter across white tiles as Gary freezes on one knee (`hero_shock.png` → `hero_stoic.png`).<br>`10B`: Tight on wrist hologram: grey HUD glitches violently into angry crimson (`GlitchSystemWindowShader`), casting red light across Gary's bruised knuckles.<br>`10C`: Slow lateral pan across five pairs of guild boots — nobody bends down. | `CONTRACT: REVOKED`<br>`RANK: E  [LOCKED]` | Sharp coin scatter, harsh red `error.mp3` buzz, dead cold room tone. |

### Act IV — Rainy Alley & The Battered Capsule (`1:50 – 2:16`)

| Scene | Shots | Camera Grammar & Performance | Diegetic On-Screen Elements | SFX & Lighting Cue |
|---|---|---|---|---|
| **Sc 11** Scrap Alley & Plum Blossom | **11A** Wide neon-blue rainy alley — cyan seam glowing beside scrap crates<br>**11B** Macro insert on capsule rim (**Clue 3: 5-petal plum blossom**)<br>**11C** Low stairwell shot: Gary hauling capsule solo up 3 wet flights (**Clue 2**) | `11A`: Heavy diagonal rain; soaked Gary halts beside `game_capsule.glb` humming softly cyan against wet brick (`alley_rain.mp3`).<br>`11B`: **Clue 3:** Tight macro (`d=2.4`) on rain sliding across peeling steel paint — revealing an engraved **faded five-petal crimson-gold plum blossom** etched into the rim.<br>`11C`: **Clue 2:** Dark concrete stairwell; Gary hoists the massive capsule shell over his back alone, climbing step by step with iron grit. | *(None — visual clues speak purely through framing)* | Steady `alley_rain.mp3`, low warm cyan hum, heavy boot thuds on wet concrete stairs. |
| **Sc 12** 11:42 PM & Lid Slam | **12A** Wall clock insert (`11:42`) → pan down to open capsule<br>**12B** Inside capsule POV/medium: Gary exhales & closes eyes<br>**12C** Fast `0.24s` lid slam + crimson HUD tear + ink mountain vortex<br>**12D** **`drop_slam` (`0.65s` true silence)** | `12A`: **Clue 3:** Wall clock clearly reads **`11:42`**; smooth vertical tilt down onto the open capsule inside Gary's dim apartment.<br>`12B`: Gary lies back (`hero_closed.png`), tension finally draining from his jaw as his eyes close.<br>`12C`: **SNAP (`0.24s`)** — hinged glass canopy slams down! Red glitch HUD fractures; floor dissolves into swirling ink (`InkMountainPortalShader`).<br>`12D`: Pure dark frame with a single slow crimson plum petal drifting through **`0.65s` of exact `0.000000` RMS silence**. | `11:42` (apartment wall clock)<br>`SIGNAL OVERRIDE` (glitched capsule visor) | Heavy mechanical lid slam (`impact-bass-2.mp3`), `glitch-2.mp3`, `whoosh-cinematic.mp3`, then **HARD SILENCE (`0.000000` RMS)**. |

### Act V — Sleeping In Mount Hua & The Waking Power Eyes Cliffhanger (`2:16 – 2:53`)

| Scene | Shots | Camera Grammar & Performance | Diegetic On-Screen Elements | SFX & Lighting Cue |
|---|---|---|---|---|
| **Sc 13** Sleeping In Mount Hua | **13A** Graphic match cut: capsule curve → carved Mount Hua bed canopy<br>**13B** Medium dolly over sleeping Gary in martial robes + breathing golden Qi rings<br>**13C** Pull past open lattice doors onto moonlit peaks & Master Tom silhouette<br>**13D** **`drop_wake` (`0.55s` true silence)** | `13A`: Match the curved steel canopy silhouette directly into carved mahogany bed rafters draped in crimson silk (`hero_mount_hua.glb`, `hero_closed.png`).<br>`13B`: Soft silver moonlight + delicate **golden meridian Qi rings** slowly expanding & contracting around Gary's calm sleeping chest; `mount_hua_sword.glb` rests beside the mattress.<br>`13C`: Camera glides past open wooden lattice doors into misty mountain cliffs illuminated by a full silver moon — revealing red-robed **Master Tom** (`master_tom.glb`) standing motionless on the terrace rail watching quietly.<br>`13D`: **`0.55s` hard silence smash cut** straight back to cold Earth darkness. | *(Zero text — pure mythic atmosphere)* | Ethereal `bamboo_flute.mp3`, faint warm Qi chime resonance, mountain wind, then **HARD SILENCE (`0.000000` RMS)**. |
| **Sc 14** 11:47 PM Hydraulic Hiss | **14A** Tight wall clock insert ticking to **`11:47`** (**Clue 3 Payoff**)<br>**14B** Medium low angle: capsule latches pop & lid swings open into blue mist | `14A`: **Clue 3 Payoff:** Exact framing match of `12A` wall clock — minute hand ticks cleanly onto **`11:47`** (only 5 Earth minutes elapsed!).<br>`14B`: Rain still streaks the apartment window; capsule latches click free, pale cyan mist curls out into the dark room as the canopy rises smoothly (`0.55s`). | `11:47` (apartment wall clock) | Single crisp clock tick, pneumatic hydraulic hiss (`whoosh-short.mp3` soft filtered), mist drift. |
| **Sc 15** Eyes Blazing With Power (Cliffhanger) | **15A** **`drop_eyes` (`0.72s` true silence):** tight overhead push-in on Gary's closed eyes<br>**15B** **CLIMAX SNAP (`2-frame B&W impact` → Blazing Golden Eyes!)**<br>**15C** `E-RANK` HUD fractures cleanly in golden sparks → `RANK: UNMEASURABLE`<br>**15D** Still `1.85s` hero close-up hold on blazing golden eyes | `15A`: **Dead Silence (`0.72s`, `0.000000` RMS).** Tight overhead close-up pushing smoothly down onto Gary's still, shadowed face inside the dark capsule (`hero_closed.png`).<br>`15B`: **SNAP!** At exact onset of `rw_s15_eyes`, 2-frame B&W manga impact flash (`evalTwoFrameImpact`) detonates directly into **`gary_eyes_power.png`** — razor-sharp glowing golden-cyan irises + additive bloom eye flares + wind lifting his dark bangs inside the open capsule!<br>`15C`: His old grey `RANK: E` hologram flickers into view beside his temple, cracks diagonally with bright golden lightning fissures, splits apart, and rewrites bright crimson-gold: **`RANK: UNMEASURABLE`**.<br>`15D`: Camera locks dead still for **`1.85s`** on Gary's blazing golden gaze reflected on the glass rim before hard cut to black. | `RANK: E  \|  POWER: 12` → *(fractures)* →<br>`ERROR // RANK UNMEASURABLE` | **HARD SILENCE (`0.72s`)** → massive `impact-bass-1.mp3` + glass crack shatter + `sparkle.mp3` golden resonance + low heroic brass swell fading to black. |

---

## 4. 3D Asset Reuse vs. New Build Plan (For Next Phase)

### Reusable Verified Assets (Already Ground-Verified `soleMinY == 0.0000` in `carry-my-bags` / `carry-my-bags-ep1`)
- **Characters:** `hero_hunter.glb` (Gary real-world), `hero_mount_hua.glb` (Gary Mount Hua silk sleep), `hunter_leader.glb` (Briggs), `hunter_bully.glb` (Squad hunters), `employer_boss.glb` (Guild Boss), `master_tom.glb` (Mount Hua silhouette).
- **Props:** `game_capsule.glb` (hinged glass lid), `heavy_pack.glb`, `monster_core.glb`, `stained_blade.glb`, `phone_cam.glb`, `road_barrier.glb`, `overturned_car.glb`, `mount_hua_sword.glb`.
- **Textures & Audio:** All 12 seamless PBR texture sets (wet asphalt, dungeon stone, office tile, rainy brick, cave rock, mahogany, crimson silk, granite) + clean vetted BGM stems (`soft_synth`, `lonely_piano`, `uneasy_strings`, `bamboo_flute`, `epic_heroic`) & non-banned SFX (`alley_rain`, `campfire`, `bag_thud`, `impact-bass-1/2`, `whoosh-cinematic`, `chime`, `error`, `glitch-2`, `sparkle`, `notification`).

### New Custom Assets to Build Once Approved
1. **3D Hero Props (Pure-Python GLB builder):**
   - `awakening_crystal.glb` — Faceted translucent quartz scanner pillar on brushed metal pedestal with inner gold-spark core mesh.
   - `guild_scanner_arch.glb` — Sleek biometric Guild Hall VIP arch + separate cold steel porter queue rail.
   - `apartment_clock.glb` — Articulated analog/digital wall clock driven directly by scene time (`11:42` → `11:47`).
   - `steel_canteen.glb` — Dented canteen rolling cleanly across white tile into Employer's shoe.
   - `plum_blossom_rim_decal.png` — Scratched five-petal blossom detail texture overlaid onto `game_capsule.glb`'s rim for Clue 3 macro shot.
2. **New Face & Diegetic HUD Textures:**
   - `hero_wry.png` — Gary's tired, sharp half-smile for the Sc 07 coin line.
   - **`gary_eyes_power.png`** — High-contrast blazing golden-cyan awakened eyes (with separate additive iris flare sprite so UnrealBloom makes his pupils radiate cleanly without washing out his skin).
   - **Diegetic HUD Shaders (`shaders.js`):** `SystemHudPanelShader` supporting 5 clean states (`E_LOCKED_GREY`, `B_GOLD`, `PAYOUT_COUNTER`, `REVOKED_CRIMSON`, and **`FRACTURE_UNMEASURABLE`** with animated diagonal crack + golden spark emission!).
3. **New 3D Architectural Sets (`sets.js`):**
   - `setAwakeningHall` (marble hall, quartz crystal, glowing S→E wall ladder)
   - `setLeakyApartment` (cramped room, dripping water bucket, taped `RENT OVERDUE` notices, rain-streaked window, `11:42/11:47` clock, capsule floor space)
   - `setGuildDispatch` (white terrazzo hall, VIP green scanner arch, core rate display board, cold steel porter rail, dual payout terminals)
   - `setMountHuaPavilion` (crimson silk canopy bed matching capsule rim angle, open carved lattice doors, moonlit mist peaks & distant terrace for Master Tom)
