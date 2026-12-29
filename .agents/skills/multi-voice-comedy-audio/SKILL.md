---
name: multi-voice-comedy-audio
description: >-
  Multi-character Gemini 3.8 Flash TTS dialogue casting (distinct Narrator, MC,
  Female Lead, Rival voices with speaker-tagged word timestamps for lip-sync),
  nonstop real CC0 anime-comedy SFX punctuation (every 0.5-1.5s), mood-switching
  BGM crossfades, exact 0.000000 RMS silence drops, and -14 LUFS stereo mastering.
  Use whenever producing CahBoo-style multi-character storytelling videos.
---

# Multi-Voice Comedy Audio & Lip-Sync Timing Skill

Upgrades studio audio from a single flat narrator to **`CahBoo`-grade multi-character voice acting + crisp comedy SFX punctuation + scene-locked mood-switching BGM** using **`scripts/build_multicast_audio.py`**.

---

## 1. Multi-Character Gemini 3.8 Flash TTS Casting

- Uses our local `~/.gemini/config/google-tts-key.txt` (NEVER committed to git!) with pure transcript-only lines (no stage directions!) and automatic sibling fallback (`gemini-3.8-flash-tts` -> `gemini-3.8-flash-lite-tts` -> `gemini-3.1-flash-tts-preview`) + per-line WAV cache.
- **Default Purrfect Squad Multi-Cast Voices:**
  - `narrator`: **`Charon`** (`pitch 0.98×`, brisk warm story cadence)
  - `gary` (MC): **`Puck`** (`pitch 1.02×`, energetic, witty young hero)
  - `mira` (Alchemist / Female Lead): **`Aoede`** (`pitch 1.04×`, bright, expressive comedy/emotion)
  - `briggs` (Knight / Cocky Rival): **`Fenrir`** (`pitch 0.95×`, deep arrogant rival)
- Outputs **`vo-words.json`** with every word tagged with `{ word, start, end, speaker, segId }` so `comic_faces_lipsync.js` and `r6_cartoon_acting.js` animate the **exact active speaker's mouth & bounce automatically**!

---

## 2. Nonstop SFX Punctuation & Mood-Switching BGM

- **1-SFX-Per-1.5s Rule:** Layer crisp comedy & magic SFX on every visual gag and action beat (pop on thought bubble & shock face, wood snap on wand break, shimmer chimes on runes/sparkles, metallic sword clang, magic blast boom, sad comedy slide/whine on crying tears).
- **Dynamic Mood BGM:** Crossfade smoothly across story moods (quirky workshop pluck -> comedic banter -> rising arcane swell -> **exact `0.000000` RMS pre-impact dead silence drop (`0.50–0.65s`)** -> heroic orchestral finale), sidechain-ducked cleanly under voices and mastered to **`-14.0 LUFS` / `<= -1.0 dBTP`**.
- **Mandatory Playback Check:** Always audition the compiled `master-preview.mp3` via `read_file` audio playback before video rendering!
