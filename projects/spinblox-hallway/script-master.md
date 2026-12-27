# Episode 5 Master Script & Double-Ledger Director Sheet — `projects/spinblox-hallway`

- **Working Title:** `Don't Look Behind You While Playing Spin Blox... #shorts #roblox #horror`
- **Target Duration:** `~140.0s` (`2:20`) @ TRUE 60 FPS (`~8,400` frames across 20 Cloud VMs)
- **Voice:** `en-US-AndrewMultilingualNeural` (locked channel pitch `+38Hz` + `1.09x` sparkle, expressive suspense pacing)
- **Audio:** 3-Track Multi-Mood Google Lyria BGM (`midnight_window_seat`, `last_life_victory`, `cold_tea_and_open_windows`) + Real Recorded Horror Foley (`scary-scream`, `heavy-impact-loud`, `monster-breath`, `monster-growl`, `monster-roar`, `opening-door`, `dark-portal-drone`, `whoosh`, `fairy-sparkle`, `magic-portal-close`, `large-break`) + exact `0.60s` `0.000000` RMS silence drop.

## Double-Ledger Truth Architecture
- **Ledger A (Surface Illusion):** During the tower's midnight blackout, you must walk and sprint down the flickering corridor while playing Spin Blox so the Corridor Smiler chasing you from behind doesn't catch up—and reach the waving figure holding open the red EXIT door.
- **Ledger B (Hidden Truth — 100% Literal from 0:00):** Nothing was ever chasing Gary from behind. Concrete corridor echoes bounced footsteps from *ahead*, the distance meter shrank (`36 -> 18 -> 6 -> 3 FT`) **because Gary was running straight toward his opponent**, and the waving silhouette at the cracked EXIT door **IS the Corridor Smiler** luring runners to `0 FT`.

## The 3 Fair-Play Clues
1. **Clue #1 (`s02_pearl_and_tom`):** Madam Pearl walks smoothly away from the stairwell toward the elevator—her Spin Blox proximity readout climbs **UP** (`14 FT -> 22 FT -> 31 FT`).
2. **Clue #2 (`s06_exit_trap`):** As Gary sprints **forward** toward the waving figure in the cracked red EXIT door, its arms are subtly too long, its feet never move, and Gary's tracker shrinks (`18 FT -> 12 FT -> 6 FT -> 3 FT`) faster the faster he runs forward.
3. **Clue #3 (`s06_exit_trap` -> `drop_reveal`):** Gary blasts a **4-ROW CLEAR (K.O.)** and whips his head around expecting the pursuer to shatter behind him—**the entire 60-meter corridor behind him is completely empty**.

| Segment | Target Time | Ledger A (Viewer Assumes) | Ledger B (Hidden Truth) | Camera / Physics / Jumpscare Cue |
|---|---|---|---|---|
| `s00_cold_open` | `0:00–0:04.5` | Classic chase teaser | Literally warns: never run *toward* the voice calling you | 4 crisp non-glitch horror teaser cuts (sprinting knees/elbows + phone, door 407 slam, grinning doorway silhouette, flickering corridor) |
| `s01_tower_blackout` | `0:04.5–0:18` | Stay moving so monster behind can't catch you | Moving *away* from the stairwell saves you | High surveillance corridor crane swooping down 60m wet-tile hall (`401–412`) |
| `s02_pearl_and_tom` | `0:18–0:36` | Pearl & Tom survived by winning matches | **Clue #1:** Pearl walked *toward the elevator*, so her tracker climbed `14 -> 31 FT` | 19-pivot Earth-gravity inverted-pendulum walk + 2-bone Arm IK phone cradle |
| `s03_briggs_jumpscare1` | `0:36–0:54` | Briggs lost because he stopped running | Briggs ran straight toward the exit, dropped his phone, and met the Smiler | Exact `g=9.81` 3-bounce friction-sliding phone -> 180° whip-pan -> **JUMPSCARE #1** (unobstructed 3D cold-white rim spotlight + unhinging jaw + real scream!) |
| `s04_gary_walk_to_run` | `0:54–1:12` | Footsteps start chasing Gary from behind | Footsteps echo down concrete tiles from the EXIT door ahead | Front-tracking low-angle Earth-gravity walk -> seamless `0.22s` blend into full sprint |
| `s05_sprint_and_jumpscare2` | `1:12–1:38` | Chasing shadow shatters bulbs & grabs from door 407 | Hallway entity herds Gary forward toward the exit trap | Split-screen 1v1 Spin Blox + Earth-gravity aerial sprint (`115°` knee drive) + ballistic `g=9.81` shattered glass bulbs + Door `407` slam -> **JUMPSCARE #2** swerve! |
| `s06_exit_trap` | `1:38–1:54` | Friendly neighbor waves at EXIT; pursuer closing in (`18 -> 3 FT`) | **Clues #2 & #3:** Tracker shrinks as Gary runs forward; corridor behind is empty! | Over-the-shoulder chase cam -> 4-row K.O. blast -> whip-look back -> EMPTY HALLWAY! |
| `drop_reveal` | `1:54–1:54.6` | Shock pause | Exact `0.60s` `0.000000` RMS silence | Sneaker-friction skid-stop (`a=-7.85 m/s²`, lean `atan(a/g)`) + Vertigo dolly-zoom (`54°->38°`) |
| `s07_twist_jumpscare3` | `1:54.6–2:09` | Twist reveals doorway figure IS the Smiler! | Doorway figure stretches 10ft tall & unhinges jaw at `0 FT` | `0.40s` tracker callback -> **JUMPSCARE #3** -> 180° athletic pivot turn + max-light blast + sprint to elevator |
| `s08_elevator_mirror_loop` | `2:09–2:20` | Gary made it inside the safe golden elevator | `NEXT MATCH: 1 FT AWAY` — Smiler is clinging to the elevator ceiling mirror! | Steel doors slam across scraping claws -> golden relief -> slow upward tilt onto ceiling mirror grin -> scream sting -> seamless loop to `0:00` |
