# Script & Beat-Sheet Templates

## Template A: 45–60s High-Retention Plot-Twist Short (9:16)

- **Target Word Count:** 110–145 spoken words (~145–160 WPM at `edge-tts` `+6%` to `+10%`)
- **Structure:**
  1. `0:00–0:03` **Pattern-Interrupt Hook** (1 short sentence; locks Ledger A instantly; no greetings/intros)
  2. `0:03–0:14` **Setup + Clue 1 (Throwaway)** (concrete sensory detail; hide Clue 1 inside active conflict)
  3. `0:14–0:28` **Escalation ("But / Therefore") + Clue 2 (Mild Oddity)** (stakes double; viewer rationalizes Clue 2)
  4. `0:28–0:39` **Cornered Peak + Clue 3 (Trigger Lock)** (tightening rhythm, shorter sentences)
  5. `0:39–0:40` **Silence Beat** (`0.5s–0.8s` dead silence / music cut)
  6. `0:40–0:49` **The Detonation** (1–2 punchy sentences, max 12 words each; reframes everything)
  7. `0:49–0:56` **Aftershock + Optional Loop Line** (2–3 quick visual callbacks to Clues 1–3; final clause loops cleanly to `0:00`)

## Template B: 3–8 Min YouTube Explainer / Narrative Twist (16:9)

1. **Cold Open (0:00–0:25):** Drop into the strangest consequence or paradox; establish the Surface Assumption (Ledger A).
2. **Act 1 — The Comfortable Theory (0:25–1:30):** Validate why *everyone* believes Ledger A. Plant **Clue 1** inside a concrete anecdote or metric.
3. **Act 2A — First Crack (1:30–3:00):** Introduce an anomaly that doesn't quite fit. Plant **Clue 2**. Deliver a **Mini-Twist / Decoy Explanation** at the midpoint.
4. **Act 2B — The Unraveling (3:00–4:45):** Test the decoy and watch it collapse. Escalate pacing and plant **Clue 3**.
5. **Act 3 — The Silence & Reframe (4:45–6:00):** Drop music, reveal Ledger B in one crystal-clear line, then show how Clues 1, 2, and 3 were pointing here all along.
6. **Outro Resonance (final 20s):** One unforgettable takeaway that lingers after the screen goes black.

## Double-Ledger Master Script Table Format (`script-master.md`)

```markdown
# <Title> — Master Script

- **Twist Engine:** <e.g., Selective Omission + Ouroboros Loop>
- **Core Reframe:** Viewer thinks ___, until they realize ___.
- **Clue 1 (Throwaway):**
- **Clue 2 (Oddity):**
- **Clue 3 (Lock):**

| Beat | Time | Spoken Line | Ledger A (Surface) | Ledger B (Hidden Truth) | Clue / Twist Tag | Director Cue |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 01 Hook | 0:00-0:03 | | | | HOOK | Fast cold open, no fade |
| 02 Setup | 0:03-0:12 | | | | CLUE 1 | Visual clue subtly in bg |
```

## Clean TTS Script Rules (`script-tts.txt`)

- Remove all markdown, tables, timecodes, and `[DIRECTOR CUES]`.
- Keep each dramatic beat on its own short paragraph.
- For an intentional pause before the twist, split into separate lines or render pre-twist and post-twist as two separate `edge-tts` clips joined in FFmpeg with an exact `0.6s` silence gap (`anullsrc`).
