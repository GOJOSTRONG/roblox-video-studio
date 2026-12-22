---
name: fight-animation
description: Production rules and verification gates for all 60 FPS R15 3D fight animation work in this repo (rigging, hair springs, expressions, grips, blade-segment sword clashes, drop landings, 9:16 drone camera, -14 LUFS / -1 dBTP CC0 SFX, and 20-VM cross-VM determinism).
---

# Fight Animation Skill (`video-studio`)

Use this skill for **every** 3D fight, duel, weapon clash, character upgrade, or combat camera task in this repository.

## 1. Workflow & Branch Discipline
- **Work on a feature branch** (`git checkout -b feat/...` or `fix/...`); never overwrite approved `main` work directly.
- **Keep approved parts intact:** Do not regress verified character silhouettes, lighting, VFX style, hair clarity, or existing episodes until the user explicitly approves a test render.
- **Check rendered frames before reporting:** Every geometry/character change must pass Front/Side/Back/3/4 turnaround stills before animating; every fight change must pass Gate 2 contact, landing, and clash close-up frames plus `ffprobe` & loudness verification before reporting.
- **Keep this skill updated:** After the user approves a change, update this `SKILL.md` with exact files, functions, tuned values, and known mistakes, and show the diff.

## 2. Core Animation & Rigging Contract (60 FPS)
- **Framerate:** Native `60 fps` (`1/60 s = 16.67 ms` per frame), `1080×1920` (`9:16`), `glscale=1.0`.
- **R15 Joint Pivots & Gapless Segments:** Place every pivot at the true anatomical joint end (`LowerTorso → UpperTorso → Neck → Head`, `UpperArm → LowerArm → Hand → WeaponMount`, `UpperLeg → LowerLeg → Foot`). Use tapered beveled segments + overlapping rounded joint sleeves so extreme bends never expose hollow gaps.
- **Planted Feet with 2-Bone IK:** Solve planted stances with analytical 2-bone leg IK + `groundPelvisToFeet()` + `enforceFloorGuard(0.0)`. Sole minimum `Y` must stay `>= 0.0000` on 100% of frames (zero floor clipping, zero foot sliding).
- **Wrapped Hands & Two-Handed Heavy Grips:** Weapons are parented directly to `WeaponMount_R` inside wrapped Roblox grip hands; heavy strikes lock the off-hand onto `OffHandSocket` via analytical 2-bone Arm IK (`solveTwoHandGrip`).
- **Strike Timing (`animator.js`):** Every strike follows `anticipation → 2-frame strike → 3–4 frame hit-stop → overshoot → settle`.
- **Landings & Gravity Arcs:** Use snappy combat gravity (`g ≈ 72`), changing mid-air poses (`flail → tuck → brace`), exact foot-contact touchdown, crisp single rebound hop, and deep knee-bend absorption. Trigger landing VFX, debris, shake, and SFX **strictly once per landing on the actual foot-contact frame**.
- **Hair & Expressive Faces:** Keep blocky Roblox style; solid wrap hair cap with zero gaps; short side-swept bangs leaving both eyes unobstructed; 2–3 joint hair chains with stateless spring motion (dash lag, fall lift, landing/hit bounce); ~3/4 head turns toward camera with `neutral`, `blink`, `angry`, `strain`, `hit` expressions; soft dual rim lighting so dark limbs read clearly.

## 3. Blocking & Sword Clash Rules (Physical Blade Contact)
- **Blades must physically meet:** Solve both fighters' sword poses to ONE shared 3D contact point (`P_contact`) using analytical blade-to-contact IK (`solveSwordToContact` in `assets/engine/sword_clash.js`) and verify blade-segment collision (`closestPointsSegments`, contact gap `<= 0.09`).
- **Zero pass-through (including between frames):** Neither blade may pass through the other blade, heads, or torsos on any frame OR sub-frame (`360 Hz` swept audit, 6× oversampled between 60 fps frames).
- **Impact sequence at `P_contact`:** Hold `3–4` hit-stop frames pinned on contact, spawn sparks, shock ring, and steel clang SFX **at exact `P_contact`**, then recoil both blades cleanly apart.
- **Blocker bracing:** Angle blocker's blade across the incoming attack vector, compress elbows and knees (`pelvisDip`), and slide planted feet back along `Y = 0.000` on heavy hits.
- **Required clash variety:** Vary techniques across every fight — **high block**, **side parry**, **deflect**, and a **blade lock that grinds and breaks**.

## 4. Camera, Audio & 20-VM Determinism
- **9:16 Drone Camera (`drone_camera.js`):** Keep both fighters in frame using dynamic midpoint tracking, smooth C2 Catmull-Rom paths with clear orbits on clashes and dives on slams, physical lateral-acceleration banking, and trauma shake **strictly only on heavy hits** (`0.000` on flight & light hits).
- **Audio & Licensing:** Prefer CC0 1.0 sounds; save only used files in `assets/sfx/` and document every URL + license in `SOURCES.md`. Layer `whoosh`, `crack`, `thud`, and `debris` on exact contact frames via shared `fight_events.json`. Normalize to **`~ -14 LUFS`** with post-AAC true peak **`<= -1.0 dBTP`**.
- **Strict Cross-VM Determinism:** Physics, IK, sword clashes, hair springs, expressions, VFX, and camera must be pure closed-form functions `f(t)` with zero frame-to-frame state (`crossVmMaxDrift == 0`) so 20-VM shard renders join seamlessly without jumps.
