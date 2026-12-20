# Director's Treatment & Shot Sheet — `million-cps-cat`

- **Project Slug:** `million-cps-cat`
- **Format:** `1080x1920 @ 30fps` (9:16 Vertical Short, ~55–60s)
- **Visual Style:** Stylized anime/manhwa kinetic explainer built in **HyperFrames** (rich SVG/HTML illustrations + crisp bold kinetic captions + live digital CPS HUD counter)
- **Safe Zone Contract:** Keep all HUD counters, titles, and captions strictly inside `x: 70px..940px`, `y: 180px..1560px` (top 180px, bottom 360px, right 140px clear for TikTok/Reels/Shorts UI)

## 1. Visual World & Palette Flip

| Layer | Pre-Twist Palette (Ledger A — Cozy Farming Sim) | Post-Twist Palette (Ledger B — Apex Dread) |
| :--- | :--- | :--- |
| **Base Canvas** | Warm Cream/Golden Dusk `#1C1917` -> `#FFF7ED` sunlight glow | Deep Void Black `#07080C` |
| **Surface / Card** | Warm Wood / Parchment `#292524` + soft gold border | Stark Cold Slate `#11131B` + bruised crimson vignette |
| **Primary Accent** | Sunburst Gold `#F59E0B` & Cute Pastel Pink `#FB7185` | Blood Crimson `#EF4444` & Cold Clinical White `#F8FAFC` |
| **Typography** | Rounded friendly display (`Fredoka` / `Plus Jakarta Sans ExtraBold`) | Sharp condensed gothic/mono (`Space Grotesk Bold` + `JetBrains Mono` for red countdown) |

## 2. Visual Misdirection Plan (Honest Frames)
- **Clue 1 (`0:04`):** Place a real wooden town signboard in the sunlit pasture background reading `10 CPS = 1 CROP / DAY — NEVER MISS`. Keep it at `opacity: 0.72` behind an adorable bouncing kitten foreground decoy so first-time viewers watch the kitten.
- **Clue 2 (`0:08`):** Frame the Mayor like an impressive RPG boss with a gleaming `100,000 CPS` crown badge at top-center — while his visibly mud-stained, subtly trembling hands (`translateX(±1.5px)` micro-jitter) grip a rusted hoe in the lower frame.
- **Clue 3 (`0:36`):** Hold tightly on MC's triumphant grin (`scale(1.15)`), then hard-cut to the Mayor's knees slamming into the cobblestone plaza — zero angry eyebrows, only sheer panic and tears.

## 3. Directed Multi-Take Audio Blueprint (`edge-tts` + `ffmpeg`)
1. **Take 1 (`audio/voiceover/million-cps-cat-act1.mp3`):** `en-US-AndrewMultilingualNeural`, `--rate="+8%"` (fast, playful, rising tension through the `1,000,000 CPS` decoy win and Mayor falling to his knees).
2. **Silence Drop (`0.60s`):** Exact dead silence generated via FFmpeg `anullsrc` — **hard-cut all BGM & SFX simultaneously** right after *"crying."*
3. **Take 2 (`audio/voiceover/million-cps-cat-reveal.mp3`):** `en-US-AndrewMultilingualNeural`, `--rate="-4%" --pitch="-2Hz"` (slower, colder, chilling whisper-weight delivery from *"My hundred-thousand C.P.S. cat..."* to *"And that is why."*).
4. **BGM Arc:**
   - `0:00–0:24`: Cozy upbeat Stardew/anime acoustic guitar + bells (`-22 dB` under VO)
   - `0:24–0:36`: Gacha tension snare roll -> triumphant orchestral/synth swell on `1,000,000 CPS`
   - `0:39–0:40`: **HARD MUTE (`-inf dB`)** for `0.6s`
   - `0:40–0:58`: Low sub-bass hit (`-9 dB`) on *"eats every farm"* -> sparse unsettling horror drone/high violin sustain -> hard cut on final word to loop cleanly into `0:00`.

## 4. Shot-by-Shot Director's Sheet (1.5–2.5s Visual Beat Budget)

| Beat | Est. Time | Visual Composition (HyperFrames Scene) | Camera / Motion Grammar | Kinetic Caption Emphasis | Audio (VO / BGM / SFX) | Clue / Twist State |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 01 Hook | 0:00–0:04 | Golden pixel/anime farmtown; plump cat blinking with floating `+10 CPS` hearts | Slow establishing Ken Burns (`scale 1.0 -> 1.07`) from frame 0 | **"FARM TO FEED YOUR CATS"** / **"CUTENESS PER SECOND"** | Cozy guitar BGM (`-22dB`) + soft sparkle chime | Ledger A locked |
| 02 Lore | 0:04–0:08 | Close-up bouncing kitten eating glowing wheat; wooden farm sign in rear left | Foreground bounce; subtle parallax pan right (`-20px`) | **"10 CPS = 1 CROP"** | Soft crunch + cheerful purr loop | **CLUE 1** (sign in bg honestly visible) |
| 03 Mayor | 0:08–0:15 | Heroic low-angle silhouette of Mayor with golden `100,000 CPS` halo; villagers bowing; muddy trembling hands holding hoe at bottom | Slow upward tilt (`translateY 30px -> 0`) + `±1.5px` hand tremor | **"MAYOR: 100,000 CPS"** / **"THE WHOLE TOWN BOWS"** | Warm regal chord + faint crowd murmur | **CLUE 2** (muddy shaking hands in lower third) |
| 04 Birthday | 0:15–0:20 | Town plaza banner `10TH BIRTHDAY EGG CEREMONY`; gold coin counter comparing `50,000G` vs `1G` | Graphic match cut from coin spin into egg pedestals | **"10TH BIRTHDAY"** / **"GOLD COINS BUY YOUR EGG"** | Coin clink SFX (`-16dB`) | Stakes set |
| 05 Bullies | 0:20–0:24 | Split-screen: top half rich bullies holding glowing purple Rare Eggs; bottom half MC holding dusty cracked Common Egg (`1G`) | Snap zoom (`1.0 -> 1.12`) on bullies laughing; dirt splash overlay | **"RARE EGGS"** vs **"1-COIN COMMON EGG"** | Mockery scoff SFX + bass thud | Empathy + misdirection |
| 06 Hatch 1 | 0:24–0:30 | Bully eggs crack open -> smug fluffy cats flashing `5,000 CPS`; cut to MC's cracked egg vibrating | Fast `1.2s` rhythmic cuts; rising micro-shake on Common Egg | **"5,000 CPS"** -> **"1 IN 1 TRILLION"** | Egg crack + rising gacha spin/heartbeat riser | Tension ramp |
| 07 Decoy Win | 0:30–0:36 | Blind-white flash -> golden sky pillar -> huge HUD CPS counter races `5,000` -> `100,000` -> shatters glass at **`1,000,000 CPS`**! | Explosive zoom-out + damped screen shake (`±5px`, `0.25s`) | **`1,000,000 CPS`** (blazing gold) | Triumphant chime + glass shatter + orchestral swell | **DECOY TWIST** (viewer thinks MC won!) |
| 08 Lock | 0:36–0:39 | Tight shot on MC smirking -> whip cut to Mayor collapsing onto cobblestones, tears streaming | Rapid push-in (`1.0 -> 1.18`) on Mayor's horrified eyes | **"FELL TO HIS KNEES CRYING"** | Swell cuts abruptly into thin ringing tone | **CLUE 3** (breaks expected jealousy) |
| 09 Silence | 0:39–0:40 | Pure dark hold on Mayor's trembling pupils (`#07080C`) | Dead still (`0px` motion — total contrast!) | *(none)* | **HARD MUTE 0.60s DEAD SILENCE** | **SILENCE DROP** |
| 10 Detonation | 0:40–0:48 | Palette snaps to `#07080C` void + crimson HUD: `100K CPS = ALL FARMS`, then `1,000,000 CPS = 100,000 CROPS / SUNDOWN` with ticking red timer | Stark cold pull-back + red warning scanlines | **"EATS EVERY FARM"** / **"100,000 CROPS BEFORE SUNDOWN"** | Slow cold VO (`-4%`) + sub-bass boom (`-9dB`) + ticking clock | **TRUE TWIST** |
| 11 Kitten Snap | 0:48–0:53 | Adorable tiny `1,000,000 CPS` kitten sits center-frame -> purr waveform flatlines -> head tilts `12deg` -> giant glossy eyes reflect terrified bullies -> smile curves wider | Smooth eerie push-in (`1.0 -> 1.25`) + darkening vignette | **"STOPPED PURRING..."** / **"...AND SMILED"** | Purr abruptly stops -> eerie high violin sustain | Horror icon shot |
| 12 Callbacks + Loop | 0:53–0:58 | Three rapid `0.35s` flash callbacks with crimson highlight circles: (1) zoomed Clue 1 sign (`NEVER MISS`), (2) zoomed Clue 2 Mayor's bleeding/muddy hands, (3) `1,000,000 CPS — HUNGRY` -> hard black cut | Ultra-fast `0.35s` strobe cuts + camera shutter SFX | **"THEY FEED ON THE TOWN"** / **"AND THAT IS WHY—"** | 3x shutter ticks -> clean hard cut straight into `0:00` | **OUROBOROS LOOP** |

## 5. FFmpeg Assembly Command for Directed Split Voiceover (Run on `video-cloud` or after FFmpeg install)
```bash
ffmpeg -y \
  -i audio/voiceover/million-cps-cat-act1.mp3 \
  -f lavfi -t 0.60 -i anullsrc=r=48000:cl=stereo \
  -i audio/voiceover/million-cps-cat-reveal.mp3 \
  -filter_complex "[0:a]aresample=48000,aformat=channel_layouts=stereo[a1];[2:a]aresample=48000,aformat=channel_layouts=stereo[a2];[a1][1:a][a2]concat=n=3:v=0:a=1,loudnorm=I=-14:TP=-1.5:LRA=11[out]" \
  -map "[out]" -c:a libmp3lame -b:a 192k \
  audio/voiceover/million-cps-cat-directed.mp3
```

## 6. Director's Screening Gate (Check Before Final Export)
- [ ] Frame 0 (`0:00.5`) has vivid contrast + instant hook text in safe zone.
- [ ] Every 2.0s has a clear visual beat change (zero static slideshow stretches).
- [ ] Clue 1 sign and Clue 2 shaking hands are genuinely visible in Shots 02 & 03 so Shot 12's callbacks feel 100% earned.
- [ ] Silence drop (`0.60s`) cuts BGM completely *before* *"My hundred-thousand C.P.S. cat..."* and sub-boom lands on *"eats every farm"*.
- [ ] Final word *"why"* ends cleanly with zero fade-out tail so TikTok/Reels/Shorts auto-loop merges straight into *"In this town..."*.
