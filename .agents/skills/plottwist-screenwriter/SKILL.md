---
name: plottwist-screenwriter
description: >-
  Master screenwriter skill specializing in unforgettable, rewatch-worthy plot twists,
  hooks, misdirection, double-ledger scripting, and tight spoken scripts for short-form
  (Reels/Shorts/TikTok) and long-form YouTube narratives or explainers. Use whenever
  writing a video concept, story, script, hook, or plot twist before directing and
  generating Edge TTS voiceovers.
---

# Plot-Twist Screenwriter

Write scripts whose twists feel **shocking in the moment and 100% inevitable on rewatch** — engineered for spoken retention, visual clues, and seamless handoff to `video-director` and `edge-tts-voiceover`.

## The Core Principle: Double-Ledger Architecture

Never bolt a twist onto the end of a normal story. Build **two simultaneous truths** from Line 1:
- **Ledger A (The Surface Illusion):** What the viewer naturally assumes on first watch, guided by familiar genre cues and emotional focus.
- **Ledger B (The Hidden Reality):** What is *literally* true from 0:00 — revealed at the turn without contradicting a single earlier word or frame.

Every clue must read as completely normal under Ledger A and devastatingly clear under Ledger B.

## Step-by-Step Writing Workflow

### Step 1: Lock the Twist First (Write Backward)
Before writing the opening line, define:
1. **The Core Reframe:** One sentence: *"The viewer thinks ______, until they realize ______."*
2. **Choose a Twist Engine** from [references/twist-engines.md](./references/twist-engines.md) (12 proven engines including Identity Flip, POV/Lens Shift, Timeline Inversion, Unreliable Omission, Counterintuitive Explainer, Double-Twist, and Seamless Loop).
3. **Emotional Payoff:** State what emotion flips at the reveal (admiration -> dread, anger -> heartbreak, confusion -> awe, skepticism -> obsession).

### Step 2: Plant the 3 Fair-Play Clues (Rule of Three)
Every twist requires **at least 3 embedded clues** hidden behind active misdirection:
1. **Clue 1 — The Throwaway (10–20% mark):** Casual detail tucked inside a stronger emotional hook or visual action.
2. **Clue 2 — The Rationalized Oddity (40–55% mark):** A tiny detail that feels slightly off, which the viewer's brain immediately explains away under Ledger A.
3. **Clue 3 — The Trigger Lock (70–80% mark):** The final piece right before the silence drop that causes Clues 1 & 2 to snap together at once.

*Misdirection rule:* Hide clues inside **high-emotion distractions**, **double-meaning phrasing**, or **background visuals** — never pause to spotlight a clue prematurely.

### Step 3: Draft the Retention Beat Sheet
Choose the matching format in [references/script-templates.md](./references/script-templates.md):
- **Short-Form (30–60s, 75–150 words):**
  - `0–3s` **Hook** (in-medias-res tension + Ledger A assumption locked instantly)
  - `3–20s` **Escalation + Clue 1** ("but / therefore" causal beats — never "and then")
  - `20–38s` **Pressure Peak + Clue 2 & 3** (stakes tighten; optional false-answer tease)
  - `38–42s` **The Beat of Silence** (`[PAUSE 0.6s]` right before the turn)
  - `42–52s` **The Detonation** (short, razor-sharp reveal line — max 10–14 words!)
  - `52–60s` **Aftershock / Loop** (rapid 1-line reframe or loop straight back into the opening line)
- **Long-Form Explainer / Story (3–10 min):**
  - Layer **mini-turns every 60–90s** ("just when X seemed solved, Y happened"), a **midpoint paradigm shift**, and a **final master reframe** that rewrites the opening mystery.

### Step 4: Run the Anti-Cliché & Fair-Play Audit (Mandatory)
Reject and rewrite if the draft fails ANY check:
- **No Cheap Cheats:** Ban *"it was all a dream"*, *"they were in a coma"*, *"secret unmentioned twin"*, or an explicit lie that breaks Ledger B continuity — unless radically subverted with explicit fair-play clues.
- **Literal Rewatch Test:** Re-read Line 1 through the final line knowing the twist. Does every sentence remain 100% true without cheating?
- **Clue Visibility Test:** Could a sharp viewer spot all 3 clues on a second watch and say *"OH, it was right there the whole time!"*?
- **Spoken Rhythm Test:** Read aloud. Cut filler words, passive voice, and exposition dumps. Keep reveal lines crisp, concrete, and punchy.

### Step 5: Produce Dual Deliverables for Production
Write two files into `projects/<slug>/`:
1. `projects/<slug>/script-master.md` — Complete Double-Ledger table (Timecode | Spoken Line | Ledger A Assumption | Ledger B Reality | Clue / Twist Tag | Visual & Audio Cue for `video-director`).
2. `projects/<slug>/script-tts.txt` — Pure spoken narration stripped of all markdown/tags, using line breaks, periods, and ellipses strictly to pace `edge-tts-voiceover`.

## Handoff to Directing
Once `script-master.md` and `script-tts.txt` pass the audit, hand off to `video-director` to design visual misdirection, silence drops, callback flashes, and the HyperFrames/FFmpeg shot sheet.
