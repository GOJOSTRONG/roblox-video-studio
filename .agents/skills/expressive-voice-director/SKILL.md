---
name: expressive-voice-director
description: >-
  Direct expressive, high-retention narration and character voices on CPU-friendly local
  tools (Kokoro-82M ONNX / Edge TTS timed pause segments) with comedic pitch curves,
  exact silence drops, loudness normalization (-14 LUFS), and clean caption normalization
  (separating TTS phonetic spellings like C.P.S. from visual captions like CPS). Use
  before synthesizing voiceovers or directing multi-character dialogue.
---

# Expressive Voice Director (CPU-Friendly Local Studio)

Voice pacing IS the clock of every viral Roblox Short. Treat TTS like a real voice actor—not a flat monotone wall of text.

## 1. Engine Selection (Intel i3 / CPU-Friendly)
1. **Kokoro-82M (Top Local Expressive Choice — Apache-2.0):** Fast ONNX/CPU neural TTS with markedly warmer, more human comedic prosody than standard cloud TTS; zero GPU required. Ideal for main narration and distinct character voice casting (`af_bella`, `am_michael`, `am_adam`, etc.).
2. **Edge TTS Timed Builder (`tts_timed.py` — Zero-Setup Fast Fallback):** Synthesizes each beat individually with custom `rate`, `pitch`, and exact energy-trimmed post-segment pauses plus WordBoundary timestamps.

## 2. Dynamic Pacing & Pitch Curves (Purrfect Harvest House Style)
- **Hook & Normal Storytelling:** Energetic `+12% to +16%` pace (`~4.1–4.4 words/sec`), crisp bright pitch (`+22Hz` to `+38Hz` on Edge TTS, or natural `1.08–1.14x` speed on Kokoro).
- **Hype / Meme Bursts (`"Huss! Huss! Huss!"`):** Push speed (`+22–24%`) and pitch (`+46–50Hz`) for snappy comic punch.
- **Pre-Twist Silence Drop (Mandatory):** Trim the line right before the twist to `0.04s` tail, then insert **`0.50–0.60s` of true zeroed digital silence** (zero room tone, zero BGM) right before the reveal beat.
- **Reveal / Deadpan Punchline:** Drop speed (`+6%` or `0%`) and pitch (`+30Hz`) on `"Dong! Noon struck."` or Sterling's mic-drop quips so the contrast hits hard!

## 3. Phonetics vs. Visual Captions Hygiene
- Keep phonetic expansions (`C.P.S.`, `V.I.P.`) strictly inside `script-tts.txt` and `script-timed-*.json`.
- Always run a caption-normalization pass when writing `.srt` / `vo-words-*.json` for visuals (`C.P.S.` → `CPS`, `V.I.P.` → `VIP`) so `onscreen-text-hygiene` passes with zero leaks.

## 4. Mastering & Sync Targets
- Output `48 kHz`, `16-bit PCM` stereo master WAV.
- Keep BGM tucked `-18 to -22 dB` under narration (ducked hard to `-inf` on silence drop).
- Final broadcast loudness: **`-14 LUFS` integrated, `-1.5 dBTP` true peak**, verified with `ffprobe` and `ebur128`/`loudnorm`.
