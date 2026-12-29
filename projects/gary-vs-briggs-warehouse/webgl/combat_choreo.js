// ============================================================================
// 19-Pivot Sakuga Martial-Arts Rig & Physics Choreography Engine — Episode 10
// ============================================================================
// Drives gary_v9.glb (88 nodes) & briggs_v9.glb (76 nodes) via pure stateless
// deterministic f(t) evaluation — bit-identical across all 40 GitHub Actions VMs!
//
// Features:
//   - 24 distinct articulated martial-arts combat poses matching every beat of
//     Super Cube (Wang vs Mushan, 0:00 – 1:41.7)
//   - Hit-stop freeze-frame time warper (freezes body motion 3–6 frames on impact
//     while injecting crisp high-frequency impact vibration!)
//   - Parabolic gravity knockback + multi-bounce floor-skipping physics (g = 72)
//   - Continuous secondary inertia drag on Gary's ScarfTail/Ahoge & Briggs' Cape
//   - Grounded floor-contact guard + air-mode override for flips/vaults/handstands
// ============================================================================
import * as THREE from 'three';
import {
  anticipationSnapSettle,
  applyBreathingAndMicroLife,
  applyLocomotionCycle,
  applySecondaryInertia,
  squashStretchVolume,
} from '/assets/engine/v12_acting_rig.js';

export const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (e0, e1, x) => {
  if (Math.abs(e1 - e0) < 1e-6) return x >= e1 ? 1 : 0;
  const u = clamp((x - e0) / (e1 - e0), 0, 1);
  return u * u * (3 - 2 * u);
};
export const easeOutCubic = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
export const easeInOutCubic = (x) => {
  const u = clamp(x, 0, 1);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
};

// All 24 articulated martial-arts combat poses (rotations in radians, pelvisY in rig-local units)
// Convention on v9 rigs: +Z is front; -X rot lifts arm/thigh forward; +X knee bends shin back.
export const COMBAT_POSES = {
  // 1. Athletic low boxing/martial guard
  guardStance: {
    pelvisY: -0.18, pelvisR: [0.08, -0.34, 0.0], lowerTorso: [0.10, 0.12, 0.0], upperTorso: [0.14, 0.24, 0.0],
    head: [-0.14, 0.10, 0.0],
    shL: [-0.95, 0.25, 0.24], elL: [-1.42, 0, 0], shR: [-1.18, -0.22, -0.18], elR: [-1.58, 0, 0],
    hipL: [-0.46, 0.14, 0.10], kneeL: [0.68, 0, 0], ankleL: [-0.20, 0, 0],
    hipR: [0.22, -0.12, -0.10], kneeR: [0.42, 0, 0], ankleR: [-0.18, 0, 0],
  },
  // 1b. Low-arms tense glare stance (for crisp unobstructed face close-ups!)
  tenseGlareLow: {
    pelvisY: -0.10, pelvisR: [0.06, -0.18, 0.0], lowerTorso: [0.06, 0.08, 0.0], upperTorso: [0.08, 0.14, 0.0],
    head: [-0.08, 0.04, 0.0],
    shL: [0.22, 0.0, 0.20], elL: [-0.42, 0, 0], shR: [0.22, 0.0, -0.20], elR: [-0.42, 0, 0],
    hipL: [-0.28, 0.10, 0.10], kneeL: [0.44, 0, 0], ankleL: [-0.14, 0, 0],
    hipR: [0.18, -0.10, -0.10], kneeR: [0.32, 0, 0], ankleR: [-0.12, 0, 0],
  },
  // 2. Iconic 3-point superhero landing crouch (head lifted sharply forward, grounded knees!)
  crouch3Point: {
    pelvisY: -0.78, pelvisR: [0.28, 0.16, 0.02], lowerTorso: [0.18, -0.08, 0.0], upperTorso: [0.22, -0.12, 0.0],
    head: [-0.52, 0.04, 0.0],
    shL: [0.42, 0.12, 0.44], elL: [-0.58, 0, 0], shR: [-1.18, 0.08, -0.10], elR: [-0.14, 0, 0],
    hipL: [-1.22, 0.24, 0.20], kneeL: [1.58, 0, 0], ankleL: [-0.30, 0, 0],
    hipR: [-0.44, -0.16, -0.14], kneeR: [1.68, 0, 0], ankleR: [-0.38, 0, 0],
  },
  // 3. Electric Violet leg-blast whip kick (0:00.0–0:00.8)
  violetKickCharge: {
    pelvisY: -0.12, pelvisR: [-0.28, -0.82, -0.22], lowerTorso: [-0.14, 0.24, 0.0], upperTorso: [-0.18, 0.46, 0.16],
    head: [0.16, 0.36, -0.08],
    shL: [-0.42, 0.18, 0.56], elL: [-1.15, 0, 0], shR: [0.38, -0.22, -0.62], elR: [-0.88, 0, 0],
    hipL: [-1.72, 0.16, 0.28], kneeL: [0.12, 0, 0], ankleL: [0.32, 0, 0],
    hipR: [0.24, 0.0, -0.06], kneeR: [0.36, 0, 0], ankleR: [-0.18, 0, 0],
  },
  // 4. Back-first launched airborne recoil (wall smash 0:02.5, 1:06.0)
  launchedAir: {
    pelvisY: 0.0, pelvisR: [-0.95, 0.15, 0.12], lowerTorso: [-0.28, 0, 0], upperTorso: [-0.36, 0, 0],
    head: [-0.38, 0.12, 0.10],
    shL: [-1.85, -0.25, 0.65], elL: [-0.45, 0, 0], shR: [-1.75, 0.25, -0.65], elR: [-0.52, 0, 0],
    hipL: [-0.58, 0.12, 0.14], kneeL: [0.95, 0, 0], ankleL: [0.28, 0, 0],
    hipR: [-0.32, -0.10, -0.12], kneeR: [0.78, 0, 0], ankleR: [0.22, 0, 0],
  },
  // 5. Briggs menacing forearm violet-aura raise (0:08.5–0:11.5)
  violetForearmRaise: {
    pelvisY: -0.06, pelvisR: [0.02, -0.26, 0.0], lowerTorso: [0.02, 0.10, 0.0], upperTorso: [-0.06, 0.22, 0.0],
    head: [0.06, 0.12, -0.06],
    shL: [0.14, 0.0, 0.22], elL: [-0.38, 0, 0], shR: [-1.52, 0.42, -0.16], elR: [-1.26, 0, 0],
    hipL: [-0.14, 0.10, 0.08], kneeL: [0.22, 0, 0], ankleL: [-0.08, 0, 0],
    hipR: [0.12, -0.08, -0.08], kneeR: [0.18, 0, 0], ankleR: [-0.06, 0, 0],
  },
  // 6. Gary snatching green bottle off floor (0:11.8–0:13.2)
  bottleGrab: {
    pelvisY: -0.76, pelvisR: [0.52, 0.28, 0.0], lowerTorso: [0.34, 0.12, 0.0], upperTorso: [0.40, 0.18, 0.0],
    head: [-0.34, -0.16, 0.0],
    shL: [0.32, 0.0, 0.36], elL: [-0.72, 0, 0], shR: [-1.24, 0.08, -0.08], elR: [-0.22, 0, 0],
    hipL: [-1.18, 0.20, 0.16], kneeL: [1.56, 0, 0], ankleL: [-0.28, 0, 0],
    hipR: [-0.42, -0.14, -0.14], kneeR: [1.52, 0, 0], ankleR: [-0.32, 0, 0],
  },
  // 7. Baseball pitcher full wind-up -> whip throw (0:13.4–0:15.2)
  pitcherWindup: {
    pelvisY: -0.22, pelvisR: [0.12, -0.82, 0.0], lowerTorso: [0.06, -0.24, 0.0], upperTorso: [0.08, -0.45, -0.10],
    head: [-0.08, 0.96, 0.0],
    shL: [-1.35, 0.12, 0.28], elL: [-0.42, 0, 0], shR: [-2.45, -0.35, -0.68], elR: [-0.95, 0, 0],
    hipL: [-0.58, 0.14, 0.12], kneeL: [0.76, 0, 0], ankleL: [-0.18, 0, 0],
    hipR: [0.36, -0.12, -0.12], kneeR: [0.42, 0, 0], ankleR: [-0.14, 0, 0],
  },
  pitcherRelease: {
    pelvisY: -0.28, pelvisR: [0.24, 0.62, 0.0], lowerTorso: [0.14, 0.26, 0.0], upperTorso: [0.24, 0.48, 0.12],
    head: [-0.22, -0.58, 0.0],
    shL: [0.58, 0.22, 0.42], elL: [-1.20, 0, 0], shR: [-1.52, 0.42, -0.06], elR: [-0.16, 0, 0],
    hipL: [-0.72, 0.10, 0.10], kneeL: [0.88, 0, 0], ankleL: [-0.16, 0, 0],
    hipR: [0.64, -0.08, -0.10], kneeR: [0.32, 0, 0], ankleR: [0.22, 0, 0],
  },
  // 8. Briggs calm two-finger horizontal violet slice (0:16.0–0:18.5)
  twoFingerSlice: {
    pelvisY: -0.06, pelvisR: [0.02, 0.36, 0.0], lowerTorso: [0.0, 0.18, 0.0], upperTorso: [-0.04, 0.36, 0.0],
    head: [0.04, -0.42, -0.05],
    shL: [0.16, 0, 0.18], elL: [-0.35, 0, 0], shR: [-1.42, -0.68, -0.34], elR: [-0.16, 0, 0],
    hipL: [-0.16, 0.10, 0.08], kneeL: [0.22, 0, 0], ankleL: [-0.08, 0, 0],
    hipR: [0.14, -0.10, -0.08], kneeR: [0.18, 0, 0], ankleR: [-0.06, 0, 0],
  },
  // 9. Gary diving Superman punch (0:19.8–0:20.9)
  divingPunch: {
    pelvisY: 0.0, pelvisR: [1.12, 0.18, 0.0], lowerTorso: [0.12, 0.12, 0.0], upperTorso: [0.16, 0.28, 0.0],
    head: [-0.88, -0.20, 0.0],
    shL: [0.45, 0, 0.42], elL: [-1.10, 0, 0], shR: [-2.65, 0.10, -0.10], elR: [-0.14, 0, 0],
    hipL: [0.35, 0, 0.08], kneeL: [0.65, 0, 0], ankleL: [0.28, 0, 0],
    hipR: [-0.42, 0, -0.08], kneeR: [1.05, 0, 0], ankleR: [0.22, 0, 0],
  },
  // 10. Briggs lying-flat upward chest intercept kick (0:20.5–0:21.6)
  lyingUpKick: {
    pelvisY: -1.18, pelvisR: [-1.42, 0.0, 0.0], lowerTorso: [0.18, 0, 0], upperTorso: [0.24, 0, 0],
    head: [0.48, 0, 0],
    shL: [0.45, 0, 0.72], elL: [-0.42, 0, 0], shR: [0.45, 0, -0.72], elR: [-0.42, 0, 0],
    hipL: [-0.48, 0, 0.14], kneeL: [1.12, 0, 0], ankleL: [-0.12, 0, 0],
    hipR: [-1.62, 0, -0.08], kneeR: [0.08, 0, 0], ankleR: [0.35, 0, 0],
  },
  // 11. Heavy concrete crouching heel-skid (0:22.4–0:24.2, 1:30.5)
  skidSlide: {
    pelvisY: -0.62, pelvisR: [-0.24, 0.28, 0.0], lowerTorso: [0.24, 0, 0], upperTorso: [0.32, -0.16, 0.0],
    head: [-0.18, -0.10, 0.0],
    shL: [-0.72, 0.20, 0.45], elL: [-0.95, 0, 0], shR: [0.42, -0.15, -0.42], elR: [-0.65, 0, 0],
    hipL: [-0.98, 0.12, 0.14], kneeL: [0.85, 0, 0], ankleL: [-0.36, 0, 0],
    hipR: [-0.42, -0.14, -0.12], kneeR: [1.42, 0, 0], ankleR: [-0.24, 0, 0],
  },
  // 12. High spinning roundhouse kick (0:27.5, 0:51.5)
  highRoundhouse: {
    pelvisY: -0.08, pelvisR: [-0.36, -0.96, -0.34], lowerTorso: [-0.12, 0.24, 0.0], upperTorso: [-0.16, 0.42, 0.22],
    head: [0.14, 0.48, -0.12],
    shL: [-0.65, 0.22, 0.48], elL: [-1.35, 0, 0], shR: [0.24, -0.15, -0.52], elR: [-1.10, 0, 0],
    hipL: [-1.85, 0.22, 0.34], kneeL: [0.10, 0, 0], ankleL: [0.38, 0, 0],
    hipR: [0.18, 0, -0.06], kneeR: [0.26, 0, 0], ankleR: [-0.12, 0, 0],
  },
  // 13. Low sweeping dust launch kick (0:28.0)
  lowSweepKick: {
    pelvisY: -0.84, pelvisR: [0.38, 0.72, 0.22], lowerTorso: [0.22, -0.24, 0.0], upperTorso: [0.28, -0.38, 0.0],
    head: [-0.42, -0.28, 0.0],
    shL: [-1.05, 0.14, 0.24], elL: [-0.22, 0, 0], shR: [0.32, -0.20, -0.56], elR: [-0.88, 0, 0],
    hipL: [-1.25, 0.18, 0.22], kneeL: [1.68, 0, 0], ankleL: [-0.28, 0, 0],
    hipR: [-1.15, -0.28, -0.78], kneeR: [0.08, 0, 0], ankleR: [0.28, 0, 0],
  },
  // 14. ICONIC Breakdance one-hand inverted crescent kick (0:35.0!)
  breakdanceHandKick: {
    pelvisY: -0.52, pelvisR: [0.68, -0.55, 0.92], lowerTorso: [0.14, 0.22, 0.18], upperTorso: [0.22, 0.34, 0.22],
    head: [-0.45, 0.32, -0.35],
    shL: [-1.85, 0.10, 0.38], elL: [-0.12, 0, 0], shR: [0.35, -0.18, -0.78], elR: [-0.85, 0, 0],
    hipL: [-0.55, 0.16, 0.24], kneeL: [1.35, 0, 0], ankleL: [0.16, 0, 0],
    hipR: [-1.92, -0.18, -0.42], kneeR: [0.06, 0, 0], ankleR: [0.42, 0, 0],
  },
  // 15. Sand-mound blinding sweep kick (0:40.2–0:40.8)
  sandScoopKick: {
    pelvisY: -0.24, pelvisR: [-0.18, 0.42, 0.08], lowerTorso: [0.06, -0.16, 0.0], upperTorso: [0.08, -0.26, 0.0],
    head: [-0.08, 0.08, 0.0],
    shL: [0.42, 0.15, 0.48], elL: [-0.85, 0, 0], shR: [-0.72, -0.24, -0.34], elR: [-0.95, 0, 0],
    hipL: [0.24, 0.08, 0.08], kneeL: [0.45, 0, 0], ankleL: [-0.18, 0, 0],
    hipR: [-1.36, -0.14, -0.18], kneeR: [0.18, 0, 0], ankleR: [0.36, 0, 0],
  },
  // 16. Blinded grit-eyes recoil wave (0:41.0–0:43.5)
  blindedRecoil: {
    pelvisY: -0.18, pelvisR: [-0.18, 0.16, 0.0], lowerTorso: [-0.12, 0, 0], upperTorso: [-0.20, 0.14, 0.0],
    head: [-0.24, -0.18, 0.12],
    shL: [-1.35, 0.36, 0.24], elL: [-1.45, 0, 0], shR: [-1.25, -0.32, -0.36], elR: [-1.28, 0, 0],
    hipL: [-0.36, 0.10, 0.10], kneeL: [0.58, 0, 0], ankleL: [-0.16, 0, 0],
    hipR: [0.24, -0.10, -0.10], kneeR: [0.36, 0, 0], ankleR: [-0.14, 0, 0],
  },
  // 17. Acrobatic tucked vertical vault over Briggs' head (0:45.6–0:46.8)
  verticalHeadVault: {
    pelvisY: 0.0, pelvisR: [0.44, 0.0, 0.0], lowerTorso: [0.24, 0, 0], upperTorso: [0.32, 0, 0],
    head: [-0.35, 0, 0],
    shL: [-1.10, 0.32, 0.36], elL: [-1.38, 0, 0], shR: [-1.10, -0.32, -0.36], elR: [-1.38, 0, 0],
    hipL: [-1.52, 0.14, 0.18], kneeL: [1.88, 0, 0], ankleL: [0.24, 0, 0],
    hipR: [-1.24, -0.14, -0.18], kneeR: [1.72, 0, 0], ankleR: [0.24, 0, 0],
  },
  // 18. Overhead two-hand hoist & hurl (folding table 0:48.4, chair 0:36.4)
  overheadHurl: {
    pelvisY: -0.22, pelvisR: [0.16, 0.10, 0.0], lowerTorso: [0.10, 0, 0], upperTorso: [0.18, 0, 0],
    head: [-0.22, 0, 0],
    shL: [-2.42, 0.14, 0.24], elL: [-0.42, 0, 0], shR: [-2.42, -0.14, -0.24], elR: [-0.42, 0, 0],
    hipL: [-0.52, 0.12, 0.12], kneeL: [0.78, 0, 0], ankleL: [-0.18, 0, 0],
    hipR: [0.26, -0.12, -0.12], kneeR: [0.42, 0, 0], ankleR: [-0.14, 0, 0],
  },
  // 19. Acrobatic split-duck beneath exploding metal table (0:49.4)
  splitDuck: {
    pelvisY: -0.96, pelvisR: [0.68, 0.0, 0.0], lowerTorso: [0.40, 0, 0], upperTorso: [0.48, 0, 0],
    head: [-0.52, 0, 0],
    shL: [-0.85, 0.22, 0.65], elL: [-0.45, 0, 0], shR: [-0.85, -0.22, -0.65], elR: [-0.45, 0, 0],
    hipL: [-0.85, 0.42, 0.72], kneeL: [0.95, 0, 0], ankleL: [-0.20, 0, 0],
    hipR: [-0.85, -0.42, -0.72], kneeR: [0.95, 0, 0], ankleR: [-0.20, 0, 0],
  },
  // 20. ICONIC Briggs one-hand inverted ceiling-girder handstand (0:54.0!)
  ceilingOneHandstand: {
    pelvisY: 0.0, pelvisR: [3.10, 0.20, 0.18], lowerTorso: [-0.10, 0, 0], upperTorso: [-0.14, 0, 0],
    head: [-0.45, 0, 0],
    shL: [-2.95, 0.0, 0.14], elL: [-0.08, 0, 0], shR: [-0.52, 0.0, -0.82], elR: [-0.72, 0, 0],
    hipL: [-0.28, 0, 0.26], kneeL: [0.42, 0, 0], ankleL: [0.22, 0, 0],
    hipR: [0.32, 0, -0.34], kneeR: [0.65, 0, 0], ankleR: [0.24, 0, 0],
  },
  // 21. Wing Chun CQC rapid wrist-parry & palm-thrust frames (0:55–1:01)
  cqcStrikeA: {
    pelvisY: -0.22, pelvisR: [0.10, 0.56, 0.0], lowerTorso: [0.06, 0.22, 0.0], upperTorso: [0.12, 0.42, 0.0],
    head: [-0.08, -0.48, 0.0],
    shL: [-1.58, 0.28, 0.14], elL: [-0.24, 0, 0], shR: [-0.62, -0.25, -0.28], elR: [-1.62, 0, 0],
    hipL: [-0.56, 0.14, 0.12], kneeL: [0.74, 0, 0], ankleL: [-0.18, 0, 0],
    hipR: [0.28, -0.14, -0.12], kneeR: [0.48, 0, 0], ankleR: [-0.16, 0, 0],
  },
  cqcStrikeB: {
    pelvisY: -0.24, pelvisR: [0.12, -0.56, 0.0], lowerTorso: [0.08, -0.22, 0.0], upperTorso: [0.14, -0.44, 0.0],
    head: [-0.08, 0.48, 0.0],
    shL: [-0.68, 0.28, 0.28], elL: [-1.62, 0, 0], shR: [-1.62, -0.24, -0.12], elR: [-0.18, 0, 0],
    hipL: [0.24, 0.12, 0.12], kneeL: [0.46, 0, 0], ankleL: [-0.16, 0, 0],
    hipR: [-0.58, -0.14, -0.12], kneeR: [0.78, 0, 0], ankleR: [-0.18, 0, 0],
  },
  // 22. Horizontal Superman dive-roll under Act 4 emerald laser beam (1:19.0!)
  supermanDiveRoll: {
    pelvisY: -0.52, pelvisR: [1.46, 0.0, 0.12], lowerTorso: [0.08, 0, 0], upperTorso: [0.10, 0, 0],
    head: [-0.95, 0, 0],
    shL: [-2.85, 0.08, 0.14], elL: [-0.16, 0, 0], shR: [-2.85, -0.08, -0.14], elR: [-0.16, 0, 0],
    hipL: [0.18, 0, 0.08], kneeL: [0.26, 0, 0], ankleL: [0.32, 0, 0],
    hipR: [0.12, 0, -0.08], kneeR: [0.42, 0, 0], ankleR: [0.32, 0, 0],
  },
  // 23. ICONIC Dragon Gut-Punch Coil & Point-Blank Explode (1:31.5–1:36.8!)
  dragonPunchCoil: {
    pelvisY: -0.34, pelvisR: [0.18, -0.78, 0.0], lowerTorso: [0.12, -0.28, 0.0], upperTorso: [0.16, -0.52, -0.08],
    head: [-0.14, 0.88, 0.0],
    shL: [-1.42, 0.16, 0.20], elL: [-0.52, 0, 0], shR: [0.68, -0.32, -0.36], elR: [-1.68, 0, 0],
    hipL: [-0.72, 0.14, 0.14], kneeL: [0.92, 0, 0], ankleL: [-0.20, 0, 0],
    hipR: [0.42, -0.12, -0.14], kneeR: [0.52, 0, 0], ankleR: [-0.14, 0, 0],
  },
  dragonPunchImpact: {
    pelvisY: -0.26, pelvisR: [0.22, 0.72, 0.0], lowerTorso: [0.12, 0.28, 0.0], upperTorso: [0.18, 0.56, 0.10],
    head: [-0.18, -0.68, 0.0],
    shL: [0.56, 0.24, 0.36], elL: [-1.45, 0, 0], shR: [-1.68, 0.38, -0.04], elR: [-0.06, 0, 0],
    hipL: [-0.78, 0.12, 0.12], kneeL: [0.96, 0, 0], ankleL: [-0.18, 0, 0],
    hipR: [0.62, -0.10, -0.12], kneeR: [0.28, 0, 0], ankleR: [0.24, 0, 0],
  },
  // 23b. Forced-Perspective Camera-Straight Right Fist Punch (Act 5 1:27.5–1:28.8!)
  cameraFistCharge: {
    pelvisY: -0.18, pelvisR: [0.04, 0.14, 0.0], lowerTorso: [0.04, 0.08, 0.0], upperTorso: [0.06, 0.14, 0.0],
    head: [-0.06, -0.14, 0.0],
    shL: [0.58, 0.24, 0.34], elL: [-1.52, 0, 0], shR: [-1.86, -0.06, -0.05], elR: [-0.04, 0, 0],
    hipL: [-0.56, 0.10, 0.10], kneeL: [0.70, 0, 0], ankleL: [-0.14, 0, 0],
    hipR: [0.48, -0.10, -0.10], kneeR: [0.30, 0, 0], ankleR: [0.18, 0, 0],
  },
  // 24. KO Oil-Drum Collapsed Slump (1:40.5–1:41.7)
  koOilDrumSlump: {
    pelvisY: -1.16, pelvisR: [-1.48, 0.32, 0.42], lowerTorso: [0.18, 0.12, 0.10], upperTorso: [0.26, 0.18, 0.12],
    head: [0.35, -0.45, 0.32],
    shL: [-0.85, 0.35, 0.85], elL: [-0.62, 0, 0], shR: [-1.52, -0.25, -0.72], elR: [-0.45, 0, 0],
    hipL: [-0.48, 0.22, 0.32], kneeL: [0.85, 0, 0], ankleL: [0.24, 0, 0],
    hipR: [-0.18, -0.16, -0.24], kneeR: [0.48, 0, 0], ankleR: [0.20, 0, 0],
  },
};

function _add(b, rx, ry, rz) {
  if (!b) return;
  b.rotation.x += rx;
  b.rotation.y += ry;
  b.rotation.z += rz;
}

function _lerpArr3(a, b, u) {
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
}

/**
 * Evaluate hit-stop time warp: freezes character animation cleanly for 3-6 frames
 * at major strike contact timestamps while returning micro-vibration amplitude.
 */
export function evalHitStop(t, hitStops = []) {
  for (let i = 0; i < hitStops.length; i++) {
    const hs = hitStops[i];
    if (t >= hs.t && t < hs.t + hs.dur) {
      const u = (t - hs.t) / Math.max(1e-4, hs.dur);
      const vib = Math.sin(u * Math.PI * 12.0) * (1.0 - u * 0.4) * 0.032;
      return { active: true, animT: hs.t, vib, u };
    }
  }
  return { active: false, animT: t, vib: 0, u: 0 };
}

/**
 * Blend any two of the 24 articulated martial-arts combat poses onto a v9 rig,
 * plus secondary Scarf/Ahoge/Cape inertia and exact floor-contact guard!
 */
export function applyCombatPose(rig, poseAName, poseBName, u, t, opts = {}) {
  const {
    floorY = 0.0,
    airborne = false,
    sprintSpeed = 0,
    sprintAmp = 0,
    squash = 0,
    inertiaGain = 1.15,
    extraPitch = 0,
    extraYaw = 0,
    extraRoll = 0,
    phaseOffset = 0,
  } = opts;

  rig.resetPose();
  const b = rig.bones;
  const A = COMBAT_POSES[poseAName] || COMBAT_POSES.guardStance;
  const B = COMBAT_POSES[poseBName] || A;
  const e = clamp(u, 0, 1);

  const pY = lerp(A.pelvisY, B.pelvisY, e);
  const pR = _lerpArr3(A.pelvisR, B.pelvisR, e);
  const lt = _lerpArr3(A.lowerTorso, B.lowerTorso, e);
  const ut = _lerpArr3(A.upperTorso, B.upperTorso, e);
  const hd = _lerpArr3(A.head, B.head, e);
  const shL = _lerpArr3(A.shL, B.shL, e);
  const elL = _lerpArr3(A.elL, B.elL, e);
  const shR = _lerpArr3(A.shR, B.shR, e);
  const elR = _lerpArr3(A.elR, B.elR, e);
  const hipL = _lerpArr3(A.hipL, B.hipL, e);
  const knL = _lerpArr3(A.kneeL, B.kneeL, e);
  const anL = _lerpArr3(A.ankleL, B.ankleL, e);
  const hipR = _lerpArr3(A.hipR, B.hipR, e);
  const knR = _lerpArr3(A.kneeR, B.kneeR, e);
  const anR = _lerpArr3(A.ankleR, B.ankleR, e);

  if (b.pelvis) {
    b.pelvis.position.y += pY;
    _add(b.pelvis, pR[0] + extraPitch, pR[1] + extraYaw, pR[2] + extraRoll);
  }
  _add(b.lowerTorso, lt[0], lt[1], lt[2]);
  _add(b.upperTorso, ut[0], ut[1], ut[2]);
  _add(b.head, hd[0], hd[1], hd[2]);
  _add(b.shoulderL, shL[0], shL[1], shL[2]);
  _add(b.elbowL, elL[0], elL[1], elL[2]);
  _add(b.shoulderR, shR[0], shR[1], shR[2]);
  _add(b.elbowR, elR[0], elR[1], elR[2]);
  _add(b.hipL, hipL[0], hipL[1], hipL[2]);
  _add(b.kneeL, knL[0], knL[1], knL[2]);
  _add(b.ankleL, anL[0], anL[1], anL[2]);
  _add(b.hipR, hipR[0], hipR[1], hipR[2]);
  _add(b.kneeR, knR[0], knR[1], knR[2]);
  _add(b.ankleR, anR[0], anR[1], anR[2]);

  if (sprintSpeed > 0.1 && sprintAmp > 0.05) {
    applyLocomotionCycle(rig, t, { speed: sprintSpeed, stride: 0.85 * sprintAmp, phase: phaseOffset });
  } else {
    applyBreathingAndMicroLife(rig, t, phaseOffset, 0.72);
  }

  // Always-on whip inertia for Gary's scarf/ahoge & Briggs' cape
  applySecondaryInertia(
    rig,
    t,
    (tau) => Math.sin(tau * 11.0 + phaseOffset) * 0.42 + Math.cos(tau * 6.4) * 0.25,
    inertiaGain,
  );

  if (Math.abs(squash) > 0.002) {
    squashStretchVolume(rig.root, squash, rig.baseScale);
  }

  if (!airborne) {
    rig.enforceFloorGuard(floorY);
  } else {
    rig.root.updateMatrixWorld(true);
  }
}

/**
 * Analytic parabolic gravity arc with ground bounces (g = 72) for knockback launches,
 * wall crashes, flying debris, and Briggs' Act 5 floor-skipping oil-drum KO!
 */
export function evalBounceArc(t, t0, dur, p0, p1, peakY, bounces = 0, restitution = 0.38) {
  const u = clamp((t - t0) / Math.max(1e-4, dur), 0, 1);
  const x = lerp(p0[0], p1[0], u);
  const z = lerp(p0[2], p1[2], u);
  let y = lerp(p0[1], p1[1], u);

  if (bounces <= 0) {
    y += 4.0 * peakY * u * (1.0 - u);
  } else if (bounces === 1) {
    if (u < 0.65) {
      const s = u / 0.65;
      y += 4.0 * peakY * s * (1.0 - s);
    } else {
      const s = (u - 0.65) / 0.35;
      y += 4.0 * (peakY * restitution) * s * (1.0 - s);
    }
  } else {
    // 2 dramatic floor skips (Act 5 1:37.5–1:39.5!)
    if (u < 0.48) {
      const s = u / 0.48;
      y += 4.0 * peakY * s * (1.0 - s);
    } else if (u < 0.78) {
      const s = (u - 0.48) / 0.30;
      y += 4.0 * (peakY * restitution) * s * (1.0 - s);
    } else {
      const s = (u - 0.78) / 0.22;
      y += 4.0 * (peakY * restitution * restitution) * s * (1.0 - s);
    }
  }
  return { x, y: Math.max(0, y), z, u };
}

export { anticipationSnapSettle };
