# Video Creative Brief — 1,000,000 CPS Cat

## Overview
- **Project Slug:** `million-cps-cat`
- **Title / Hook:** *Why Nobody Wants the 1-in-1-Trillion Cat*
- **Goal:** Viral high-retention animated story Short with a jaw-dropping double plot twist and seamless rewatch loop
- **Target Audience:** Gaming / Roblox / Manhwa / Anime Shorts & dark-twist storytelling viewers
- **Output Folder & Format:** `export/shorts-9x16/million-cps-cat.mp4` (`1080x1920`, 9:16, `30fps`, ~55–60s)

## Core Story Elements
- Town where everyone farms to feed their cats; cats generate **Cuteness Per Second (CPS)**
- **Mayor** holds **100,000 CPS** and is the most respected person in town
- On your **10th birthday**, your **gold coins** determine which **Cat Egg** you receive
- Rich **bully classmates** flex **Rare Eggs** and humiliate the poor MC's **1-coin Common Egg**
- MC hits a **1-in-1-trillion** luck hatch -> **1,000,000 CPS (1M CPS)** cat

## Twist Architecture
- **Engines Used:** Double-Twist (Decoy Hype Reveal -> True Horror/Stakes Detonation) + Honest Selective Omission + Ouroboros Loop
- **Core Reframe:** The viewer thinks the poor MC just won the ultimate rags-to-riches lottery and beat the arrogant 100k-CPS Mayor, until they realize the Mayor is respected because he farms nonstop in terror to keep his 100k-CPS cat from eating the town — and a 1,000,000-CPS cat needs 100,000 crops before sundown.

## Engine Plan
- **Writer (`plottwist-screenwriter`):** `script-master.md` + `script-tts.txt` (plus split emotional takes)
- **Director (`video-director`):** `director-cut.md` (Ledger A cozy-gold -> Ledger B crimson-void palette flip, 0.6s silence drop, Clue 1–3 callback flashes)
- **Voiceover (`edge-tts`):** `en-US-AndrewMultilingualNeural` -> `audio/voiceover/million-cps-cat.mp3`
- **Transcription (`whisper`):** Word-level timestamps (`--word_timestamps True`) -> `export/subtitles/million-cps-cat.json`
- **Composition (`hyperframes`):** HTML/CSS/SVG kinetic story scenes + animated CPS counter + callback flashes
- **Mastering (`ffmpeg`):** `-14 LUFS`, `libx264`, `yuv420p`, `+faststart` -> `export/shorts-9x16/million-cps-cat.mp4`
