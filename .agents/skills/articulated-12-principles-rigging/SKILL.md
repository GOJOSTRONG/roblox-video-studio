---
name: articulated-12-principles-rigging
description: >-
  Studio character rigging, foot-locked 2-bone IK, and 12-principles acting system
  for 19-pivot v9 articulated characters (gary_v9, briggs_v9, pearl_v9, tom_v9,
  corridor_smiler_v9) in deterministic 60 FPS Three.js rendering. Eliminates robotic
  linear interpolation, foot-sliding, and floating soles using closed-form f(t)
  anticipation/snap/overshoot/settle curves, secondary inertia drag (ahoge, scarf,
  cape), volume-preserving squash & stretch, and word-timestamp beat acting.
---

# Articulated 19-Pivot Rigging & 12-Principles Acting Skill (`v12`)

This skill governs how characters move, breathe, walk, grip props, and act across our 20-VM parallel Three.js pipeline using **`assets/engine/v12_acting_rig.js`** (built natively for our `v9` 19-pivot soft-joint GLBs and compatible with `r15`/`v4` rigs).

## 1. Non-Negotiable Animation Laws

1. **100% Stateless Deterministic `f(t)`:**
   - Because 20 GitHub Actions VMs render independent frame shards (`shard-0..19`), NEVER accumulate velocity or spring state across frames (`vel += acc * dt` causes frame jumps at shard boundaries!).
   - Every spring, overshoot, secondary lag, and stride MUST be a pure closed-form function of absolute time `t`.
2. **Zero Linear `lerp(a, b, u)` Robotic Motion:**
   - Replace plain linear/smoothstep transitions on physical acting beats with **`anticipationSnapSettle(u)`**:
     - `0.00 -> 0.18`: **Anticipation pullback** (`-12%` wind-up in the opposite direction)
     - `0.18 -> 0.52`: **Fast expressive snap** (cubic/quartic drive)
     - `0.52 -> 1.00`: **Overshoot + damped spring settle** (natural weight & recoil)
3. **Zero Foot-Sliding & Exact Floor Grounding:**
   - Always drive walking/running/crouching legs through **`solve2BoneIK`** (or `applyLocomotionCycle`) + **`rig.enforceFloorGuard(floorY)`** so planted feet stay locked to the floor and soles sit cleanly at `minY == floorY` (never hovering `> 0.02` or sinking `< -0.01`).
4. **Always-On Living Secondary Motion:**
   - A character is NEVER frozen like a statue during narration holds. Layer **`applyBreathingAndMicroLife(rig, t)`** (chest expansion, subtle hip weight shift, natural head micro-nods synced to speech cadence) + **`applySecondaryInertia(rig, t, bodyMotionFn)`** (delayed ahoge bounce, scarf tail drag, cape flutter).
5. **Strict Zero-Oval Facial Sync:**
   - Pair body beat presets (`shockRecoil`, `slumpDefeat`, `victoryFistPump`, `laughDoubleOver`) with `animated_faces.js` crisp non-oval expressions (flat-top D-grins, inked smiles/frowns, grit teeth, arched anime horror screams — NEVER ellipses/ovals!).

## 2. Reusable Acting & IK Engine (`assets/engine/v12_acting_rig.js`)

Import in any episode `webgl/scene.js`:

```js
import {
  bindV9ArticulatedRig,
  anticipationSnapSettle,
  followThroughLag,
  squashStretchVolume,
  solve2BoneIK,
  applyActingPreset,
  applyLocomotionCycle,
  applySecondaryInertia,
  auditRigGrounding,
} from '../../../assets/engine/v12_acting_rig.js';
```

### Quick Integration Pattern:

```js
// 1. Bind once after GLTFLoader loads assets/characters/gary_v9.glb
const garyRig = bindV9ArticulatedRig(garyScene, { scale: 0.52 });

// 2. Inside deterministic renderAt(t):
garyRig.resetPose();

// Base locomotion or expressive acting preset
const beatU = clamp((t - seg.start) / 0.42, 0, 1);
const punch = anticipationSnapSettle(beatU, { pullBack: 0.14, overshoot: 0.12 });
applyActingPreset(garyRig, 'shockRecoil', t, punch);

// Optional 2-bone IK foot lock or hand prop reach
// garyRig.solveHandReach('R', phoneGripWorldPos, elbowPoleWorldPos);

// Secondary hair/scarf/cape follow-through + subtle squash & stretch
applySecondaryInertia(garyRig, t, (tau) => Math.sin(tau * 6.5) * 0.25);
squashStretchVolume(garyRig.root, 0.06 * Math.sin(beatU * Math.PI), 0.52);

// Mandatory exact floor contact lock
garyRig.enforceFloorGuard(0.0);
```

## 3. Available Expressive Acting Presets (`applyActingPreset`)

| Preset Name | Articulated Body Grammar | Best Story Beats |
| :--- | :--- | :--- |
| `breathingIdle` | Soft chest inhale/exhale, weight shift on pelvis, relaxed elbow bend, subtle head tracking | Reflective pauses, listening, tense standoffs |
| `phoneIntensePlay` | Both shoulders pitched forward, elbows tucked (`-68°`), wrists angled cradling smartphone at chest height, head tilted down with micro-taps | Gaming focus, Spin Blox match concentration |
| `confidentWalk` | Counter-rotated pelvis/upperTorso, opposite arm swing with bending elbows, 2-bone knee lift + heel-to-toe ankle roll | Town strolls, entering cafe/arena, bragging |
| `panicSprint` | `26°` forward torso lean, fast high-knee pump (`13.5 rad/s`), elbows driving at `95°`, rapid head checks | Horror chases, running late, dodging danger |
| `slumpDefeat` | Pelvis drop, curved spine droop (`+18°`), chin tucked, arms hanging heavy with inward wrists | Real-life loneliness, failed clutch, grief beats |
| `shockRecoil` | Sharp torso snap back (`-16°`), elbows flared up defensively, knees flexed wide, head whipped back with spring settle | Plot twists, sudden jumpscares, forfeit horror |
| `victoryFistPump` | Chest open, right arm punches skyward with anticipation dip + spring overshoot, left elbow pulled back, proud chin lift | Tournament wins, comeback reveals |
| `laughDoubleOver` | Rhythmic ribcage bounce (`9 Hz`), torso folded forward (`+28°`), hand slapping knee / holding ribs | Comedy whiplash (e.g., Briggs losing it laughing) |
| `turnAndLookAtCam` | Two-step anticipation head lead (`neck -> head -> upperTorso`), slight shoulder pop, charismatic eyebrow tilt | Direct-to-audience hook & fourth-wall punchlines |

## 4. Mandatory Rig QA & Grounding Audit

Include **`auditRigGrounding(rig, floorY)`** inside `window.auditCameraSightline(t)` during Gate 2:
- Rejects `SOLE_FLOAT(delta > 0.03)` (character hovering off floor).
- Rejects `FLOOR_SINK(delta < -0.015)` (shoes clipping through floor).
- Always run at least **one dynamic pose stress panel** in Gate 2 (head turned `±25°`, elbows bent `90°`, knees bent `70°`) to prove zero detached joints or floating hair/scarf/cape parts!
