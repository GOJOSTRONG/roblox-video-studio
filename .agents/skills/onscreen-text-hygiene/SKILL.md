---
name: onscreen-text-hygiene
description: >-
  Enforce clean, cinematic, audience-facing on-screen text across all HyperFrames,
  FFmpeg, and Python video renders. Prevents leaking screenwriting clue labels,
  prompt shorthand, character role tags (MC, Bully, NPC), director/camera debug
  jargon (POV, ZOOM, AF-LOCK, REACTION), emotion labels, or TTS phonetic hacks onto
  rendered video frames. Use before designing any scene, writing overlay text, or
  rendering a video.
---

# On-Screen Text Hygiene (Zero Meta-Leak Rule)

Everything rendered inside a video frame must belong to the **audience's story world** — never leak prompt terms, screenwriter notes, clue callouts, or director debug labels onto the screen.

## The 5 Banned On-Screen Text Categories

Never draw or display text from these categories anywhere on a video frame (unless the user explicitly asks for that specific UI aesthetic):

1. **Clue Spoilers & Story-Structure Jargon:**
   - Never show `CLUE #1`, `CLUE #2`, `CLUE #3`, `FORESHADOWING`, `PLOT TWIST`, `DECOY`, `REVEAL`, `CALLBACK`, `HOOK`, `ACT 1`, `LEDGER A/B`, or callouts that spoil visual clues (e.g., `SHAKING MUDDY HANDS`, `HIDDEN LUCK ROLL`).
   - **Rule:** Show clues purely through visuals and acting. On callbacks, flash the zoomed-in visual itself — never stamp `CLUE #1 — 0:05` over it.
2. **Prompt & Script Role Shorthand:**
   - Never label characters with `MC`, `MAIN CHARACTER`, `PROTAGONIST`, `ANTAGONIST`, `BULLY`, `BULLY CLASSMATES`, `VILLAIN`, `NPC`, `SIDE CHARACTER`, or `MC (FARMER)`.
   - **Rule:** Omit overhead role tags completely, or use genuine in-world character names / diegetic stats only.
3. **Director, Camera & Pipeline Debug Jargon:**
   - Never display `CAMERAMAN POV`, `ZOOM 1.8x`, `AF-LOCK`, `REC`, `MC REACTION`, `REACTION CAM`, `SCENE 3`, `SHOT 04`, `BEAT 2`, `SILENCE DROP`, `SAFE ZONE`, `SFX`, `BGM`, or `FPS`.
   - **Rule:** Let real camera motion, framing, and facial animation do the work without fake HUD labels.
4. **Redundant Emotion & Action Labels ("Telling What Is Already Shown"):**
   - Never stamp emotion tags (`CHILL`, `HUMILIATED`, `NERVOUS...`, `SMUG WIN`, `PURE DREAD`) or state pills (`PURR: STOPPED | HUNGER: 100%`) over a character whose face, posture, and sound already express it.
5. **TTS Pronunciation Hacks & Stage Directions:**
   - Never let `[PAUSE 0.6s]`, `[WHISPERS]`, `[SFX]`, or phonetic TTS spellings (like `C.P.S.` or `F F mpeg`) appear in visual captions. Display natural spelling (`CPS`, `FFmpeg`) on screen while keeping phonetic spelling strictly inside `script-tts.txt`.

## What Text IS Allowed on Screen

Keep visible text strictly within these 3 clean buckets:
1. **Spoken Subtitles / Kinetic Captions:** Clean spoken words synced to voiceover — zero meta tags, zero stage directions.
2. **Authentic Diegetic World Objects:** Text that physically exists inside the scene (e.g., a wooden town sign, game logo, shop price tag `1G` / `50,000G`, in-game stat badge `100,000 CPS` / `1,000,000 CPS`, or an in-world sundown timer).
3. **Minimal In-Universe Title Cards (Rare):** Only when needed for a dramatic beat, max 2–5 words, 100% in-world.

See concrete before/after fixes in [references/banned-vs-clean.md](./references/banned-vs-clean.md).

## Mandatory Pre-Render Validation Step

Before rendering any video (HyperFrames HTML or Python/FFmpeg renderer), run the automated linter:

```bash
python3 ~/.agents/skills/onscreen-text-hygiene/scripts/lint_onscreen_text.py projects/<slug>
```

The command exits with code `0` only when zero leaked meta/clue/prompt strings are found in visible on-screen text. Fix every flagged string before rendering.
