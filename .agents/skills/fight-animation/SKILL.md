---
name: fight-animation
description: Production rules, tuned engine parameters, regression checks, and verification gates for all 60 FPS R15 3D fight animation work in this repo (rigging, blocky spring hair, bold-ink expressions, wrapped two-handed grips, physical blade-segment sword clashes, gravity drop landings, 9:16 drone camera, -14 LUFS / -1 dBTP CC0 SFX, and 20-VM cross-VM determinism).
---

# Fight Animation Skill (`video-studio`)

Use this skill for **every** 3D fight, duel, weapon clash, character upgrade, or combat camera task in this repository.

## 1. Workflow & Approval Discipline
- **Work on a feature branch** (`git checkout -b feat/...` or `fix/...`); never overwrite approved `main` work directly or modify existing episodes (`carry-my-bags*`, etc.) until the user approves the test render.
- **Keep approved parts intact:** Do not regress verified blocky silhouettes, dual rim lighting, VFX style, clear eyes/hair, single-trigger landings, or deterministic audio/camera behavior.
- **Verify rendered frames before reporting:**
  1. Character/hair/face/grip edits: inspect Front, Side, Back, 3/4, Expression, and Two-Handed Grip turnaround stills (`gate2-r15-turnaround-1/2.png`) before animating.
  2. Combat/clash/camera edits: pass automated Gate 2 (`0` floor clips, `maxClashGap <= 0.10`, `0` 180 Hz head/torso penetrations, `0` blade pass-throughs, `0` cross-VM drift, heavy-hit-only shake) AND visually inspect close-up clash proof frames (`gate2-r15-clash-closeups.png`) plus full contact/landing sheets (`gate2-r15-fight-test-15s-1/2/3.png`).
  3. Final MP4 delivery: verify `ffprobe` (`1080×1920`, `60/1 fps`, exact frame count & duration), shard-boundary continuity, and **post-AAC** `loudnorm` (`~ -14 LUFS`, strictly `<= -1.0 dBTP`).
- **Mandatory skill maintenance rule:** From now on, **after the user approves a change, update this `SKILL.md` with what was added/tuned and show the user the diff.** Keep this file concise, deduplicated, and **under 500 lines**.

---

## 2. Approved Core Rules (Locked Invariants)
- **Format:** `60 fps` (`16.67 ms/frame`), `1080×1920` (`9:16`), native `glscale=1.0`, ACES Filmic tone mapping (`exposure = 1.24`), `UnrealBloomPass` (`0.35×` res, `0.40 / 0.44 / 0.85`).
- **R15 Pivots & Gapless Limbs:** True anatomical joint-end pivots (`LowerTorso → UpperTorso → Neck → Head`, `UpperArm → LowerArm → Hand → WeaponMount`, `UpperLeg → LowerLeg → Foot`). Tapered beveled limbs + overlapping rounded joint covers; exact ground-zero soles (`soleMinY == 0.00000`).
- **Planted Feet & Knees:** Solve planted stances with `groundPelvisToFeet()` → analytical 2-bone `solveLegIK()` → `enforceFloorGuard(0.0)`. Zero floor clipping (`worstSoleY >= 0.0000`), zero idle foot slide; knees bend visibly on every landing and heavy block.
- **Strike & Drop Grammar:** Strikes run `anticipation → 2-frame strike → 3–4 frame hit-stop → overshoot → settle`. Drops/knockbacks use snappy combat gravity (`g = 72.0`), changing mid-air poses (`flail → tuck → brace`), exact foot-contact impact, single crisp rebound hop, and deep knee-bend absorption. Trigger landing VFX, debris, camera shake, and SFX **strictly once per landing on the real foot-contact frame**.
- **Physical Blocking & Sword Clashes:**
  - Solve BOTH blades to ONE shared 3D contact point (`P_contact`) via blade-segment IK (`maxClashGap <= 0.10`, tuned flush `0.0520`).
  - Zero pass-through of blades, heads, or torsos on any frame OR between frames (`180 Hz` continuous swept audit).
  - Hold `3–4` hit-stop frames pinned on contact, fire sparks, shock ring, and steel clang at exact `P_contact`, then bounce both blades cleanly apart along the contact normal.
  - Blocker braces: blade angled across incoming vector, elbows & knees compress, and planted feet slide back flat along `Y = 0.000` (`liftH: 0.0`) on heavy hits.
  - Vary clashes across every duel: **high block**, **side parry**, **low deflect**, **diving cross-block**, and a **blade lock that grinds and breaks**.
- **Hair, Faces & Lighting:** Blocky Roblox hair with solid gapless base cap, short bangs clearing both eyes, 2–3 joint stateless spring chains, distinct silhouettes/hairstyles per fighter, ~3/4 head turns with `neutral`/`blink`/`angry`/`strain`/`hit` decals, and soft dual rim lighting separating dark limbs.
- **9:16 Drone Camera:** Keep both fighters in frame via midpoint tracking, smooth C2 Catmull-Rom paths with clear orbits on clashes and dives on slams, lateral-acceleration banking, and trauma shake **only on heavy hits** (`0.000` on light hits and flight).
- **Audio & Licensing:** Prefer CC0 1.0 sounds; keep only used files in `assets/sfx/` and record every URL + license in `SOURCES.md`. Layer `whoosh`, `crack`, `thud`, `debris` from `fight_events.json` at `~ -14 LUFS`, **post-AAC max `-1.0 dBTP`**.
- **20-VM Cross-VM Determinism:** Every physics, IK, clash, hair, expression, VFX, and camera function must be pure closed-form `f(t)` with zero frame-to-frame mutable state (`crossVmMaxDrift < 1e-12`).

---

## 3. What Actually Fixed Each Problem (Files, Functions & Tuned Values)

### 3.1 Landing Timing, Gravity Arcs & Climax Pacing
- **Earlier problem:** Floaty `g = 44` arcs hovered too long; mid-air poses stayed static; landing VFX/SFX risked double-triggering on the small rebound; idle stalls dragged around `3.0s`, `6.3s`, and `13.3–15.0s`.
- **Actual fix:**
  - `assets/engine/animator.js`: `computeDropTimeline()` & `evalDropPhysics()` compute closed-form `tImpact`, `tBouncePeak`, `tBounceLand`, `tDeepCrouch`.
  - `projects/r15-fight-test-15s/fight_events.json` (`drops.*`, `heavyHits`, `sfxCues`) & `projects/r15-fight-test-15s/webgl/scene.js` (`applyTimeline`, `debrisBursts`, `ringEvents`):
    - Raised combat gravity to **`g = 72.0`** across all 4 drops (`azureEntry`, `crimsonKnockback`, `azureSlamLand`, `crimsonFinisherDrop`) and Blue's leap (`22.40*dt - 0.5*72*dt^2`), cutting knockback airtime to `0.55s` and leap airtime to `0.60s`.
    - Tuned landing absorption: `bounceRestitution = 0.15–0.28`, `crouchDepth = 0.78–0.84`, `crouchDownDur = 0.10–0.13s`, `crouchHoldDur = 0.07–0.08s`, `recoverDur = 0.22–0.35s`.
    - Blended changing mid-air poses via `smoothstep`: `POSES.airFlail` (`0–38%`) → `POSES.airTuck` (`38–72%`) → `POSES.airBrace` (`72–96%`).
    - Locked debris, shock ring, camera shake, and `crack`/`thud`/`debris` SFX strictly to single `tImpact` timestamps (`f=54`, `f=361`, `f=516`, `f=841`) — firing **once per landing**.
    - Replaced `13.3–15.0s` hold with continuous **Push → Guard Break (`f=699`) → Two-Handed Dash Finisher (`f=813`) → Defeat Knockback Land (`f=841`)**, and trimmed stalls near `3.0s` / `6.3s`.

### 3.2 Expressive Faces & Readability
- **Earlier problem:** Static neutral decals, hair overlapping upper eyes, dark faces on side/back UVs, and side-profile head angles hiding reactions.
- **Actual fix:**
  - `scripts/build_r15_faces.py` (`draw_eyes_open`, `draw_eyes_blink`, `draw_eyes_strain`, `draw_brows`): 10 bold-ink `512×512` RGBA decals (`neutral`, `blink`, `angry`, `strain`, `hit`) with lowered eye centers (`cy = 262`, `cx = 172 / 340`) so brows (`y = 178–224`) sit cleanly below bangs.
  - `assets/engine/r15_rig.js` (`makeSkinFaceTexture`, `loadExpressions`, `setExpression`): composites transparent expression PNG onto exact skin RGB (`[246,214,188]` Azure, `[240,204,176]` Crimson) so head sides/back UV `(0.01,0.01)` stay solid skin, and swaps decals statelessly per frame.
  - `projects/r15-fight-test-15s/webgl/scene.js`: turns heads `~3/4` toward camera (`headRot.y ≈ ±0.26..0.44 rad`) and maps expressions dynamically (`blink` at `0.14–0.24s / 0.65–0.75s / 6.50–6.60s`, `strain` on clash hit-stops/landings, `hit` on knockbacks/guard break).

### 3.3 Blocky Roblox Hair, Silhouettes & Dual Rim Lighting
- **Earlier problem:** Gaps at crown/temples, bulky bangs hiding eyes, identical fighter hair/builds, stiff static hair, and dark limbs blending into backdrop.
- **Actual fix:**
  - `scripts/build_r15_characters_glb.py`:
    - `build_blue_hair_blocky()`: solid tapered wrap cap (`HairTopCap` `1.38→1.24`, `HairBackCap` `1.50×1.04`, `HairSideCap`, `HairNape`), 5 short side-swept bangs (`Y >= 0.96`, temple sideburns `|X| >= 0.66` leaving both eyes clear), 7 pointed crown/back locks, and 5 articulated 3-joint chains (`TopC`, `TopL/R`, `BackL/R` = `15` joints).
    - `build_red_hair_ponytail()`: swept-back crown ridges (100% open forehead), metallic gold clasp at `(0, 1.26, -0.72)`, and 3-joint high ponytail (`TailMain`) + 2 flanking 3-joint plumes (`TailL/R` = `9` joints).
    - `build_r15_fighter()`: lean upright Blue (`shoulder_w = 0.94`, `limb_bulk = 0.92`) vs broad low-aggressive Red (`shoulder_w = 1.24`, `limb_bulk = 1.12`, 2-tier gold pauldrons, low guard `pelvisOffset.y = -0.34`).
  - `assets/engine/animator.js` (`evalHairSpring`) & `assets/engine/r15_rig.js` (`discoverHairChains`, `applyHairSpring`): stateless 3-joint traveling-wave spring (`delay = j * 0.032s`, `h = 0.016`, `jWeight = 0.65 + j * 0.30`, `fallLift = clamp(-vy * 0.032, 0, 0.52)`, `dashLift = clamp(vFwd * 0.042, -0.32, 0.38)`, analytical damped impulse convolution `freq = 18–25`, `decay = 5.0–7.0`, subtle breeze `0.038`).
  - `projects/r15-fight-test-15s/webgl/scene.js`: added dual rim lights (`rimCool 0xa6e4ff` intensity `2.05` at `[-14,11,-15]`, `rimWarm 0xffd296` intensity `1.55` at `[15,9,-14]`) + `frontBounce 1.10` + `sunKey 2.85`.

### 3.4 Wrapped Hands, Two-Handed Grips & Grounded Leg IK
- **Earlier problem:** Exposed joint seams on deep bends, blocky floating weapons, wide stances hovering `0.11u` off stone, and one-handed heavy swings.
- **Actual fix:**
  - `scripts/build_r15_characters_glb.py`: tapered limbs (`ua 0.84→0.74`, `la 0.76→0.66`, `ul 0.88→0.78`, `ll 0.80→0.70`) + overlapping joint sphere sleeves (`ShoulderCap`, `ElbowCap`, `WristCap`, `HipCap`, `KneeCap`, `AnkleCap <= 0.24`); wrapped grip hand (palm + fingers + curl + thumb) enclosing `WeaponMount_R (0, -0.22, +0.14)`; extended hilts (`1.34 / 1.44`) with `_OffHandSocket (0, 0, -0.62)` and `_TipSocket`.
  - `assets/engine/r15_rig.js`:
    - `solveTwoHandGrip(blend)`: analytical 2-bone Left Arm IK targeting `_OffHandSocket` + `wristOff (0, 0.22, -0.10)` (`UPPER_ARM_LEN = 0.86`, `LOWER_ARM_LEN = 0.78`, `maxReach = 1.632`, elbow pole `[-0.85,-0.45,-0.35]`), aligning `Hand_L` quaternion to weapon hilt.
    - `groundPelvisToFeet()` (`maxReach = (0.92 + 0.84) * 0.978 = 1.721`) lowers pelvis automatically before `solveLegIK()` (`ANKLE_HEIGHT = 0.24`, `pitchLift = |sin(footPitch)| * 0.56`) + `enforceFloorGuard(0.0)` → `0/900` floor clips, `worstSoleY == 0.00000`.

### 3.5 Physical Sword Contact, Blocking & Zero Pass-Through
- **Earlier problem:** Uncoupled FK swings left `1.31–1.46u` gaps between swords; steep clash rays clamped wrists at `u = 0`; curved katana/odachi `TipSocket` offset shifted contact by `0.15u`; reversed `Z` signs clipped chests/heads; recoil/wind-up sub-frames crossed blades.
- **Actual fix:**
  - `assets/engine/sword_clash.js`:
    - `closestPointsSegments()` (Christer Ericson exact 3D segment distance), `getBladeSegment()`, `measureBladeClash()`, `measureBladeBodyClearance()` (`headRadius = 0.56`, `torsoRadius = 0.46`).
    - `solveSwordToContact(rig, spec)`: reads actual weapon `_TipSocket` to compensate curved blade chord (`curveAngle = atan2(segDy, segDz)` via `_qCurveComp`), runs 2-pass **reachable-cone projection** (`maxReach = 1.58`, `rAllow = 1.44`, `minReach = 0.56`) so the wrist never IK-clamps, targets exact curved point `lerp(localBase, localTip, uBlade)` onto `P_contact + surfaceOffset`, solves analytical Right Arm + Wrist IK, then locks Left hand via `solveTwoHandGrip()`.
    - `solvePairedBladeClash(rigA, rigB, spec)`: sets flush `halfThickness = 0.026` (`dist = 0.0520`) with shoulder-side normal `if (crossN.z > 0) crossN.negate()` (`Blue -Z`, `Red +Z`) so blades meet without crossing sides on approach.
    - `enforceBladeClearance()` (`margin = 0.04`, up to 5 iters, `45% UpperArm_R + 55% Hand_R`) + `enforceNonClashBladeSeparation()` (`minSep = 0.30` along true `normalize(pA - pB)` when `activePairBlend < 0.08`).
  - `projects/r15-fight-test-15s/fight_events.json` & `webgl/scene.js`:
    - Aligned all 5 clashes to natural sword-arm sides (`Blue dirA.z > 0`, `Red dirB.z < 0`) forming crisp `45°–57°` 3D steel `X` contacts: **Clash 1 High Block (`f=159`)**, **Clash 2 Side Parry (`f=252`)**, **Clash 3 Low Deflect (`f=324`)**, **Clash 4 Diving Cross-Block (`f=510`)**, **Clash 5 Blade-Lock Grind (`9.45–11.65s`, `f=595/650`) → Guard Break (`f=699`)** — ALL 7 checkpoints verified at exact **`dist = 0.0520`** (`0` head/torso penetrations, `0` blade pass-throughs across `2,700` swept `180 Hz` sub-frames!).
    - Added `strikeHalfThickness(ev)` expanding flush separation `0.026 → 0.426` over the first `45%` of `overshoot` so blades physically bounce apart along the contact normal on recoil.
    - Added blocker brace compression (`pelvisOffset.y = -0.52..-0.64`) and flat-sole heavy-hit foot slide-backs (`liftH: 0.0`, `0.14–0.52u`) in `AZURE_FOOT_L/R` & `CRIMSON_FOOT_L/R`.
    - Live measured `activeClashResult.midpoint` drives impact sparks; `renderClashCloseupJpg()` samples close-ups at `fContact + 2` (mid hit-stop) so radial sparks clear the exposed steel-on-steel cross.

### 3.6 9:16 Drone Camera
- **Earlier problem:** Close side views cropped fighters out of `9:16`; light hits shook camera; floating-point `t - h.t = -3.3e-8` silently skipped shake on `f=478`.
- **Actual fix:**
  - `assets/engine/drone_camera.js`: `sampleDroneSpline()` (C2 Catmull-Rom), `applyDroneCamera()` (`bankGain = 0.011`, `maxBankRad = 0.21`, symmetric `dtStep = 0.016`), and `evalHeavyHitShake()` with `-1e-4` float tolerance (`0.000` shake on flight & light hits, `0.26–0.44` on `EVENTS.heavyHits` only).
  - `projects/r15-fight-test-15s/webgl/scene.js`: `DRONE_KEYS` (`fov = 52–56°`, standoff `Z = 12.4–14.8`), wide clash orbits (`X: -3.6 → +4.8` on Clash 1, `-4.4 → +4.8` on Clash 5), aerial slam dive (`Y: 8.6 → 2.8` on Slam 4), plus `dynamicLookFn` blending `85% X / 55% Y` to fighter midpoint (`27/27` clear sightlines).

### 3.7 Audio Loudness & AAC Headroom
- **Earlier problem:** Uncalibrated SFX mix clipped or fell too quiet; normalizing WAV to `-1.0 dBTP` let AAC overshoot to `-0.57 dBTP`, and sharp added metallic steel-clang transients pushed even `-1.65 dBTP` WAVs to `-0.55 dBTP` post-AAC.
- **Actual fix:**
  - `projects/r15-fight-test-15s/build_audio.py`: exact `adelay` from `fight_events.json`, per-layer EQ (`thud +6dB @ 85Hz`, `crack +2.8dB @ 3.2kHz`, `debris +2.4dB @ 4.8kHz`), transient-taming `acompressor (threshold=-12dB, ratio=3.0, attack=2, release=50, makeup=2.4)`, then two-pass linear `loudnorm=I=-13.8:TP=-1.45:LRA=11.0:linear=true` + `alimiter=limit=-1.45dB:attack=0.8:release=35:level=disabled`. Asserts `used_files == actual_files` in `assets/sfx/` and `out_tp <= -1.0`. Verified final post-AAC 60 fps MP4 (`51083834178` remux): **`-15.25 LUFS`, `-1.44 dBTP`** (`0.01 dB` AAC overshoot).

---

## 4. Known Mistakes & Regression Checks

| Mistake | Root Cause | How to Check It Hasn't Come Back |
|---|---|---|
| **Ankle cap clips floor (`-0.02`)** | Ankle sphere radius `> ANKLE_HEIGHT (0.24)` pokes below sole mesh | Run `audit_glb_ground_zero()` in GLB builder; Gate 2 asserts `clipCount === 0` (`worstSoleY >= 0`) across all 900 frames |
| **Planted feet hover (`0.11u` off stone)** | Wide stance exceeds 2-bone leg reach without lowering pelvis first | Always call `groundPelvisToFeet()` before `solveLegIK()`; check Gate 2 `azY`/`crY` `<= 0.002` on grounded frames |
| **Double landing VFX/SFX or floaty jumps** | Low `g = 44` hang time & triggering VFX/SFX on both `tImpact` and `tBounceLand` | Keep `g = 72.0`; verify only 1 cue group per `tImpact` in `fight_events.json` & inspect `1.2–1.5s`, `6.0s`, `8.6s` sheets |
| **Bangs cover eyes / black head sides** | Bangs dropping `< Y=0.94`, eyes too high, or raw transparent decal on head UV | Keep bangs `Y >= 0.96`, eyes `cy = 262`, skin-composite via `makeSkinFaceTexture()`; inspect Front & 3/4 turnaround stills |
| **Sword clash gap (`0.15u` or `1.3–1.5u`)** | Ignored curved `TipSocket` Y-offset OR steep clash ray exceeded arm reach (`u = 0`) | Keep `_qCurveComp` + 2-pass reachable-cone projection (`rAllow = 1.44`); Gate 2 asserts `maxClashGap <= 0.10` (`0.052`) & `uA/uB` mid-blade |
| **Blades clip chests/heads on clashes or tuck** | Wrong clash `Z` sign (`Blue dirA.z < 0`, `Red dirB.z > 0`) or `upperArmR.x + lowerArmR.x < -1.6` pointing hilt backward | Keep Blue `dirA.z > 0`, Red `dirB.z < 0`, positive wrist pitch on tucked arms, and `enforceBladeClearance()`; Gate 2 asserts `0` 180 Hz head/torso penetrations |
| **1-subframe blade pass-through on wind-up/recoil** | Hardcoded `-Z/+Z` push or sudden FK drop-out during recoil (`f=316`, `f=514.33`) | Separate along true `normalize(pA - pB)` and expand `strikeHalfThickness` `0.026 → 0.426` on `overshoot`; Gate 2 asserts `bladePassThroughs === 0` |
| **Cross-VM false failure (`4.2e-8`)** | `THREE.Quaternion.angleTo()` precision floor on identical quats | Use component-wise L1 diff `< 1e-12` in `auditFullTimeline()` (`crossVmBitIdentical === true`) |
| **3-frame manga flash / missed shake on exact frame** | Float rounding on `t - t0 < 2/60` and `t - h.t < 0` (`-3.3e-8`) | Use integer frame diff `Math.round(t*60) - fContact` for 2-frame flash and `rawDt < -1e-4` in `evalHeavyHitShake()` |
| **Post-AAC MP4 peaks exceed `-1.0 dBTP`** | Normalizing WAV to `-1.0 dBTP` or leaving sharp steel clangs uncompressed lets AAC inter-sample peaks jump `+0.43..+1.10 dB` | Compress transients (`threshold=-12dB, ratio=3.0, attack=2`), limit WAV at `-1.45 dBTP`, and run `ffmpeg loudnorm` directly on the **final encoded MP4** |
| **Sparks hide steel contact in close-up proof** | Sampling close-up at `dt = 0` puts all 32 spark capsules on top of `P_contact` | Sample `gate2-r15-clash-closeups.png` at `fContact + 2` (mid hit-stop) so bare steel contact is exposed inside radial sparks |

---

## 5. Open (Not Yet Verified in Rendered Frames)
- **[OPEN] Merging `feat/sword-clash-solver` into `main`:** All 15s clash-solver Gate 2 close-ups (`0.0520` contact, `0` penetrations, `0` pass-throughs) and the 20-VM 60 fps MP4 (`51083834178`, `-15.25 LUFS / -1.44 dBTP`, seamless shard boundary `f=44→45`) are verified; merge to `main` is held pending user visual approval.
- **[OPEN] Migrating existing episodes (`carry-my-bags-ep1`, `carry-my-bags-ep2`):** Untouched until the user approves the 15s combat test; has not yet been rendered or verified with the R15 rig + shared clash solver.
- **[OPEN] Multi-attacker (`3+` fighter) clash arbitration:** Current `solvePairedBladeClash()` is verified on 1v1 duels only; simultaneous 1v2/1vN blade blocks are not yet built or frame-verified.
