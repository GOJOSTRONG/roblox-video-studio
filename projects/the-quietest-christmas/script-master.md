# Master Script — *The Quietest Christmas* (`projects/the-quietest-christmas`)

- **Format:** Vertical `9:16` (`1080×1920`, **TRUE 60 FPS**, **40-VM** Native `1.0×` Master Render, ~95s)
- **Recurring Purrfect Squad Cast (Holiday R6-Pro Outfits, `soleMinY == 0.0000`, `BLOCKY_SEAMLESS_OK`):**
  1. **Young Gary (`gary_xmas_r6pro.glb`, age 7):** Iconic golden-blond anime hair + ahoge + sky-blue eyes, crimson-and-cream winter knit sweater, corduroy pants, warm cream wool slippers.
  2. **Mom Mira (`mira_xmas_r6pro.glb`):** Iconic auburn hair + emerald eyes + winged lashes, soft slate-plum winter bathrobe over cream lounge tee, cozy slippers.
  3. **Dad Tom (`tom_xmas_r6pro.glb`):** Iconic salt-and-pepper chestnut-silver hair + warm reading glasses, charcoal-navy knit winter cardigan over cream shirt, lounge trousers & loafers.
  4. **Grandma Pearl (`pearl_xmas_r6pro.glb`):** Iconic plum-violet bob hair w/ warm silver highlights + pearl necklace, forest-green holiday knitted apron over cream turtleneck (warm golden amber flashback).
  5. **Marmalade (`cat_marmalade_male_v12.glb`):** Cycles-baked PBR orange tabby cat quietly sitting beside Young Gary by the frosted window and resting at the foot of his bed in moonlight.
- **Audio Identity:** High-pitch (`+10%` channel signature, `+18.8%` Young Gary child voice) 4-voice Gemini 3.8 Flash TTS + **Lyria-4 *Mice on Venus*-style drumless felt-piano & warm analog pad score** + exact **`0.78s` `0.000000` RMS** dead silence drop mastered to `-14.0 LUFS`.
- **YPP Compliance:** 100% original 3D world, original Lyria-4 composition, Green-Icon brand-safe emotional phrasing, zero clichés, zero meta/debug labels on screen.

## Double-Ledger Architecture
- **Ledger A (First-Watch Surface):** On a pristine modern Christmas morning, seven-year-old Gary receives an expensive shiny tablet under a sparkling white tree yet barely touches it, looking distant and quiet.
- **Ledger B (Hidden Truth from `0:00`):** Gary never wanted another screen—he hid a green-crayon letter behind the tree skirt beside one store-bought cookie asking Santa to break the Wi-Fi for a single day so Mom (Mira) and Dad (Tom) would look up at him again.

## 3 Planted Fair-Play Visual Clues (100% Visual, Zero Text Spotlights)
1. **Clue 1 (`s05_flash_drop`):** Immediately after Mira's 3-click tree photo, Gary sets the unopened tablet down with its plastic wrap untouched and glances toward a folded notebook paper corner peeking behind the tree skirt beside a single cookie on a paper napkin.
2. **Clue 2 (`s08_window_snow`):** Watching snow fall over blue-lit neighbor windows beside Marmalade, Gary gently touches an old open cardboard keepsake box in the corner holding Grandma Pearl's dark tangled yellow bulbs.
3. **Clue 3 (`s12_night_find`):** At 9:00 PM, Mira sleeps on the sofa with her lit phone glowing in her palm; Tom closes his laptop, sweeps tissue paper past the still-unopened silver tablet box, and discovers the folded school note beside the untouched cookie.

## Beat-by-Beat Director Table

| Seg ID | Speaker | Palette / Set | Acting, Camera & Micro-Detail Direction |
| :--- | :--- | :--- | :--- |
| `s01_hook` | Narrator (`Charon`) | Cold Blue Living Room (4-clip Cold Open) | (1) Macro glide on unopened cellophane-wrapped silver tablet box + printed `12/25 11:58 PM` slip -> (2) Mira snaps camera flash (`*CLICK*`) & Gary's posed smile drops the instant she lowers her phone -> (3) Wide silent blue-lit room w/ Tom on laptop, Mira on phone, tiny Gary & Marmalade by window -> (4) Close-up of Tom's fingers lifting folded green-crayon paper (`Dear Santa...` visible only!) behind tree skirt. |
| `s02_wake_memory` | Narrator (`Charon`) | Hallway Dawn -> **Golden Amber Flashback** | 6:00 AM wool-sock tiptoe creep down dim hallway -> `0.35s` warm golden dissolve into Grandma Pearl's sunlit walnut kitchen: volumetric golden beam, cookie steam, Grandma Pearl laughing over glowing tangled yellow C7 bulbs with joyful Young Gary! |
| `s03_silent_room` | Narrator (`Charon`) | Sterile Blue-White Living Room | Dissolve back to cold present: modern white tree timer clicks ON (`6:00` pulse), midnight brown delivery boxes & silver bag w/ printed receipt; Tom typing at laptop (blue glare on glasses), Mira scrolling on sofa. |
| `s04_mira_photo` | Mom Mira (`Aoede`) | Blue-White Living Room | Mira catches herself, looks up warmly for a second, lifts her phone; Gary holds the silver tablet box up by the tree. |
| `s05_flash_drop` | Narrator (`Charon`) | Living Room Close-Up | Three bright camera flashes (`*CLICK-CLICK-CLICK*`); Mira drops gaze back to phone as red heart icons rise on her screen; **Gary's smile vanishes and his shoulders quietly droop** as he sets the unopened box down and glances at the hidden paper behind the tree skirt (**Clue 1**). |
| `s06_tom_pass` | Dad Tom (`Fenrir`) | Dining Table | Tom keeps typing without turning away from his blue-lit spreadsheet screen. |
| `s07_gary_ok` | Young Gary (`Puck`) | Living Room | Tiny Gary blinks slowly, quiet hurt face, softly replies `"Okay, Dad."` |
| `s08_window_snow` | Narrator (`Charon`) | Frosted Window & Snow Skyline | Gary sits cross-legged on the rug beside Marmalade looking out the frosted window at drifting 3D snowflakes and neighbor homes with synchronized LED rooflines & pale-blue screen windows; Gary's fingers brush Grandma Pearl's cardboard keepsake box of dark bulbs (**Clue 2**). |
| `s09_gary_ask` | Young Gary (`Puck`) | Dining Table Side | Gary walks shyly to Tom's elbow holding up a small stocking cardboard puzzle box with hopeful eyes. |
| `s10_tom_five` | Dad Tom (`Fenrir`) | Dining Table Side | Tom's tired eyes never leave the spreadsheet; rapid typing cadence continues as Gary's hands slowly lower the puzzle box. |
| `s11_dinner_lie` | Narrator (`Charon`) | Dusk Dining Insert | Time-lapse light shift dusk -> evening; macro insert of plastic takeout container where Gary molds mashed potatoes into a tiny house, then gently flattens it with his fork; Mira briefly glances up from phone, Gary nods quietly. |
| `s12_night_find` | Narrator (`Charon`) | 9:00 PM Dim Indigo Living Room | Mira asleep on sofa, glowing phone still lit in her open palm; Tom shuts laptop, rubs red tired eyes, kneels by the blinking white tree past the unopened tablet box, and lifts the folded school note beside the store-bought cookie (**Clue 3**). |
| `drop_silence` | **SILENCE (`0.78s`)** | Tight POV Paper Unfold | **EXACT `0.000000` RMS DIGITAL SILENCE.** Captions clear. Tom's hands unfold the creased school paper slowly in cold tree-light. |
| `s13_letter_read` | Young Gary (`Puck`) | Full-Frame Diegetic Note -> Tom's Shattered Face | Full-screen phone-readable 3D lined school note written in crooked green crayon (`Dear Santa... break the Wi-Fi for just one day... I miss when Christmas was loud. — Gary`) -> cut to Tom's glistening stunned eyes (`heartbroken_realize`) + `0.40s` golden callback flash of Grandma Pearl laughing with glowing yellow lights! |
| `s14_bedroom_reveal` | Narrator (`Charon`) | Dark Hallway -> Moonlight Bedroom | Tom stands frozen beside the mechanical blinking white tree, walks quietly down the hallway, and gently pushes open Gary's bedroom door (real wood door creak). Diagonal moonlight blind bars reveal the **unopened silver tablet box** untouched on the floor by the dresser. |
| `s15_ending_lights` | Narrator (`Charon`) | Silver Moonlight Bedroom + `2.3s` Stillness Hold | Slow tender glide onto Gary's oak bed: Marmalade curled peacefully at his feet; Young Gary asleep on his side under the navy-star quilt, a single glistening crystal tear on his cheek, small arms wrapped tight around Grandma Pearl's **dark, unplugged** yellow Christmas lights (2-prong plug resting loose on the blanket). Captions clear for `2.3s` living stillness hold as *Mice on Venus*-style felt piano resolves into silence. |
