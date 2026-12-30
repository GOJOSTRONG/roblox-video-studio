---
name: cahboo-cartoon-acting-and-faces
description: >-
  Snappy R6 cartoon pose-pop acting engine (easeOutBack transitions, talk-bounce,
  jaunty R6 walk waddle, anger/crying tremble, floor sprawl, kneeling without knee
  cuts) paired with 18-expression 2D Roblox-anime faces, word-timestamp-synced
  talking mouth visemes, and animated waterfall tears/sweatdrops.
  Use whenever animating characters or faces in CahBoo-style Roblox 3D videos.
---

# CahBoo Cartoon R6 Acting & Talking Faces Skill

Solves the two deadliest animation killers in procedural 3D Roblox shorts — **slow robotic `lerp` drifting** and **frozen ventriloquist faces** — using deterministic pure `f(t)` engines (`assets/engine/r6_cartoon_acting.js` + `assets/engine/comic_faces_lipsync.js`).

---

## 1. Non-Negotiable Acting Laws

1. **Snappy Pose Pops (`0.08s–0.22s`), Never 2-Second Slow Drifts:**
   - Transition between story poses in **`0.10s–0.22s`** via `snapBack(u, 1.55)` (`easeOutBack` overshoot) so characters **POP** crisply into readable silhouettes and **HOLD** with subtle breathing/micro-bob (`0.4s–1.4s`).
2. **Word-Clock Anchoring:**
   - Trigger every pose snap, expression change, head turn, prop reveal, and camera cut directly off `vo-words.json` word timestamps.
3. **Always-On Speech Energy (`talkBounce`):**
   - When a character speaks, drive subtle rhythmic torso/head/arm bounce from `evalSpeechActivity(t, words, speakerId)` so their whole upper body punctuates syllables naturally.
4. **R6 Sitting, Kneeling & Sprawling Without Joint Cuts:**
   - Sit/kneel cleanly by rotating rigid R6 legs (`hipL/R = ±1.45 rad`) and dropping `pelvis.y` while layered coats/belts mask the hip seam cleanly.

---

## 2. Talking Lip-Sync & Comic Face Grammar (`comic_faces_lipsync.js`)

- **18 Bold Drawn Roblox-Anime Expressions:** `happy_smile`, `smug_half_lid`, `deadpan_bored`, `shock_dot_eyes`, `panic_sweat`, `furious_grit`, `battle_roar`, `crying_waterfall`, `joy_closed_eyes`, `proud_sparkle`, `shy_blush`, `strain_x_eyes`, `dizzy_spiral`, `suspicious_squint`, `sad_closed`, `evil_grin`, `awkward_wavy`, `determined_glare`.
- **Syllable-Synced Talking Mouth Visemes (STRICT ZERO-OVAL & ZERO-SAD-CURVE LAW!):** Whenever `speakerId` is actively speaking in `vo-words.json`, cycle crisply ONLY across **zero-oval** classic Roblox-anime mouth shapes (`closed` clean ink smile/smirk/squiggle, `smile_bar` wide white cartoon smile bar, `wide_grin` sharp-cornered 3:1 lifted-corner anime wedge with bright white teeth & warm coral tongue, and `grit_teeth` bold white clenched teeth bar) — **STRICTLY BANNED: `small_o`, round/oval/dark-blob mouths, AND drooping sad upper-lip arches (`⌒`) on happy/neutral/smug speech!** Non-speakers blink naturally every `2.8–4.0s` and react visually on the exact trigger word.
- **Animated 2D Emotion Overlays:** Flowing animated blue waterfall tear streams, dripping forehead sweatdrops, rosy blush cheeks, and pulsing anime anger cross-veins rendered cleanly at `512×512`.
