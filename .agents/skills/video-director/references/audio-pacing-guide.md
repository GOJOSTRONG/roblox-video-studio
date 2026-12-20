# Audio Direction, Silence Drops & Retention Pacing

Viewers forgive rough visuals before they forgive flat audio or bad rhythm. Sound is 50%+ of how a plot twist lands.

## 1. The 5-Stage Audio Arc for Plot-Twist Videos

1. **Hook (`0:00–0:03`):** Immediate crisp VO + subtle impact/riser or cold room tone. Never waste 2 seconds on a musical intro before speaking.
2. **Act 1 — Surface Normalcy:** Low, steady BGM bed (`-22 dB` to `-26 dB` under VO) matching Ledger A's genre (curious lo-fi, warm documentary pulse, subtle piano).
3. **Act 2 — Rising Pressure:** Gradually tighten cut intervals; layer subtle tension texture (low synth pulse, soft clock tick, or slow riser leading into Clue 3).
4. **The Silence Drop (0.4s–0.8s before the Reveal):**
   - **Hard-cut BGM and risers to dead silence** (or tiny room tone) right before the reveal line.
   - This momentary vacuum forces the viewer's full brain onto the next 10 words.
5. **The Detonation & Aftershock:**
   - Drop a clean low sub-bass hit / reverse boom **on the exact reveal keyword** (synced to Whisper word timestamp).
   - Bring in a sparser, darker, or emotionally inverted music cue under the Clue 1–3 callback montage, then cut out sharply on the final word (or loop seamlessly back to `0:00`).

## 2. Directing `edge-tts` for Dramatic Performance

A single flat TTS pass kills twist pacing. Direct the voice like an actor:
- **Split Narration into Emotional Takes:**
  - `vo-act1.mp3`: `--rate="+6%"` (confident, conversational hook & setup)
  - `vo-act2.mp3`: `--rate="+10%"` (tighter urgency during escalation)
  - `vo-reveal.mp3`: `--rate="-4%" --pitch="-2Hz"` (deliberate, chilling clarity on the twist!)
- **Join with Exact Dramatic Pauses in FFmpeg:**
  Insert exact silence (`anullsrc=r=48000:cl=stereo`, duration `0.55s`) between `vo-act2` and `vo-reveal` before running Whisper so the silence drop is frame-exact.

## 3. J-Cuts & L-Cuts (Cinematic Flow)

- **J-Cut:** Start the next scene's audio (or riser/SFX) `0.25s–0.45s` *before* the visual cuts to it. Eliminates stiff slideshow feel.
- **L-Cut:** Let the current scene's ambience or final word echo `0.25s–0.4s` over the next visual beat.

## 4. SFX Sparingness Rule

- Use **purposeful accents**, never constant cartoon noise:
  - Transition whoosh: soft, `-18 dB` to `-24 dB`
  - Clue callback shutter/glitch tick: crisp, `-14 dB`
  - Twist reveal hit/sub-drop: authoritative, `-8 dB` to `-10 dB`, peak-limited so it never clips
- Final master target remains `-14 LUFS` integrated, `-1.5 dBTP` true peak (`ffmpeg-video-editing`).
