---
name: ypp-quality-story-compliance
description: >-
  Enforce YouTube Terms of Service, YouTube Partner Program (YPP) monetization
  policies (Inauthentic/Repetitious Content prevention, Altered/Synthetic Content
  disclosure rules, Advertiser-Friendly brand safety, and Copyright originality),
  and high-retention "YPP Witty Moves" storytelling discipline across scripts,
  voiceovers, Three.js/Blender 3D scenes, titles, and Shorts metadata. Use before
  scripting, directing, publishing, or running CI render gates on any YouTube video.
---

# YPP Quality & Witty Storytelling Compliance

Build YouTube Shorts and long-form stories that stay **100% eligible for the YouTube Partner Program (YPP)**, keep **Green-Icon advertiser-friendly monetization**, protect against **"Inauthentic Content"** flags, and earn organic high retention through smart, witty, unmistakably human storytelling craft.

## 1. The 5 Non-Negotiable YPP Pillars

### Pillar 1 — Pass YouTube's "Inauthentic Content" Policy (Formerly Repetitious Content)
YouTube is **tool-agnostic**: using AI assistance, neural TTS (`edge-tts` / Kokoro), or procedural Three.js/Blender animation is explicitly permitted — **provided every video demonstrates distinct creative direction and original storytelling value** rather than mass-produced, cookie-cutter templates.
- **Anti-Template Rule (Vary at Least 3 Axes Per Episode):** Never churn out identical videos using one recycled camera path, one unchanging plaza set, and the same joke skeleton. Every new episode must noticeably evolve at least **3 of these 5 axes**:
  1. Distinct 3D environment/set & atmospheric lighting palette
  2. Fresh hero storytelling props & diegetic world objects
  3. Emotional genre / tone shift (e.g., slapstick underdog → bittersweet real-life tribute → mystery twist)
  4. Narrative twist engine (Irony Flip, Perspective Reveal, Timeline Callback, Rule-of-Three Misdirection)
  5. Camera & pacing rhythm (e.g., smooth 30 FPS emotional pauses vs. snappy comedy cuts)
- **Keep Brand Identity Without Being Repetitive:** Keep a **consistent signature narrator voice pitch** and high visual polish so subscribers recognize your channel in `<0.5s`, while making every story's script, world, acting, and payoff unmistakably handcrafted.

### Pillar 2 — Altered & Synthetic Content Disclosure Rules
- **Stylized 3D / Roblox Animation:** Clearly stylized animated characters and 3D worlds do **not** require YouTube Studio's realistic-deepfake disclosure tag — *so long as* you never falsely present dramatized animation as real security-camera footage or impersonate a real living person's voice/likeness.
- **Real-Life-Inspired Stories:** Frame titles and descriptions truthfully (e.g., *"Inspired by true stories of loyal cats..."*) — never use deceptive fake-news claims (*"CAUGHT ON CCTV!"*, *"BREAKING REAL FOOTAGE!"*) on animated content.
- **Realistic Media Rule:** Whenever any upload *does* include photorealistic AI video or voice cloning of a real event/person, check YouTube Studio's **Altered or synthetic content** disclosure box (disclosure itself does not penalize monetization).

### Pillar 3 — Advertiser-Friendly Content Guidelines (Green-Icon Safe Emotional Stories)
Heartbreaking, sad, and high-stakes stories earn full **Green-Icon** Shorts revenue when framed with care and dignity:
- **Safe & High-Impact:** Devotion, quiet sacrifice, poverty/hardship overcome by love, tender grief (*"passed away peacefully"*, *"never stepped off that bus again"*), hopeful bittersweet closures.
- **Avoid Yellow/Red-Icon Triggers:** Never include graphic injury, blood/gore, animal cruelty/abuse scenes, self-harm/suicide phrasing, profanity, or sensationalized trauma words (`killed`, `abused`, `beaten`, `starved to death`, `corpse`, `suicide`, `bleeding out`). See [references/ypp-checklist.md](./references/ypp-checklist.md) for safe emotional rewrites.

### Pillar 4 — Copyright & Originality Hygiene
- Use **100% original procedural BGM** (Python WAV synths) or explicitly cleared/licensed SFX kits. Never drop trending copyrighted pop songs or unverified third-party clips into exported MP4 audio.
- Never paste recycled third-party TikTok/YouTube compilations or unedited stock slideshows.

### Pillar 5 — "YPP Witty Moves" (High Retention + Rewatch Craft)
Algorithms and human YPP reviewers both reward stories that feel **clever, authored, and alive**:
1. **Witty Ledger-A Irony:** Hook viewers in `<2.5s` with observant human wit instead of generic AI-slop clichés (ban *"You won't believe what happened next"*, *"Prepare to cry"*, *"Wait till the end or bad luck"*).
2. **Endearing Micro-Dialogue:** Give characters at least one warm, witty, human line that reveals who they are in `<10 words` (e.g., grinning over dry bread while giving the cat the last tin of tuna: *"Somebody here has to eat like royalty."*).
3. **Engineered Pauses & Acting:** Let silent moments (`0.65s–1.0s` beats + `1.5s–2.2s` closing hold) breathe visually with real 3D character acting (ear droop, blinking, slow camera dolly) rather than drowning every millisecond in nonstop robotic chatter.
4. **Fair-Play Rewatch Loop:** Plant 3 honest visual clues (`plottwist-screenwriter`) so viewers immediately rewatch to verify the details and share genuine emotional reactions in the comments (never use fake engagement bait).

## 2. Mandatory Pre-Render & CI Audit Gate

Before rendering or uploading any episode, run the automated YPP compliance auditor alongside `onscreen-text-hygiene`:

```bash
python3 ~/.agents/skills/ypp-quality-story-compliance/scripts/audit_ypp_compliance.py projects/<slug>
```

- Exits `0` on `PASS` (or `PASS WITH WARNINGS` unless `--strict` is set).
- Exits `1` on any **FAIL** (advertiser-unfriendly trigger words, engagement/fake-footage spam, copy-pasted boilerplate scripts, or missing original visual/audio pipeline files).
- Always inspect [references/ypp-checklist.md](./references/ypp-checklist.md) when preparing YouTube Studio titles, descriptions, and upload flags.
