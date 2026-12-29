// ============================================================================
// v12 Articulated 19-Pivot Rigging, 2-Bone IK & 12-Principles Acting Engine
// ============================================================================
// Pure stateless functional evaluators f(t) -> articulated character pose.
// Bit-identical across all 20 parallel GitHub Actions render VMs!
//
// Works natively with:
//   - v9 19-pivot soft-joint characters (gary_v9, briggs_v9, pearl_v9, tom_v9)
//   - v9 21-pivot horror rig (corridor_smiler_v9: LowerJaw + 6 Tendrils)
//   - Legacy v4 R6 characters (graceful fallback on missing elbow/knee pivots)
// ============================================================================

import * as THREE from 'three';

const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const u = clamp((x - e0) / Math.max(1e-6, e1 - e0), 0, 1);
  return u * u * (3 - 2 * u);
};

// ============================================================================
// 1. 12-Principles Timing & Spring Curves (Closed-Form Stateless f(t))
// ============================================================================

/**
 * Anticipation -> Fast Snap -> Overshoot -> Damped Spring Settle.
 * Input u in [0, 1]. Returns animated response starting at 0, dipping slightly
 * negative during anticipation, snapping past 1.0, and settling cleanly at 1.0.
 */
export function anticipationSnapSettle(u, opts = {}) {
  const x = clamp(u, 0, 1);
  const pullBack = opts.pullBack ?? 0.14;
  const anticEnd = opts.anticEnd ?? 0.18;
  const snapEnd = opts.snapEnd ?? 0.50;
  const overshoot = opts.overshoot ?? 0.11;
  const decay = opts.decay ?? 7.0;
  const freq = opts.freq ?? 15.0;

  if (x <= 0) return 0;
  if (x < anticEnd) {
    const a = x / anticEnd;
    return -pullBack * Math.sin(a * Math.PI * 0.5);
  }
  if (x < snapEnd) {
    const s = (x - anticEnd) / Math.max(1e-5, snapEnd - anticEnd);
    // Cubic ease-out drive from -pullBack to 1 + overshoot
    const c = 1 - Math.pow(1 - s, 3);
    return lerp(-pullBack, 1.0 + overshoot, c);
  }
  const r = (x - snapEnd) / Math.max(1e-5, 1.0 - snapEnd);
  return 1.0 + overshoot * Math.exp(-decay * r) * Math.cos(freq * r);
}

/**
 * Closed-form secondary inertia lag for ahoge, scarves, capes, and head drag.
 * Evaluates a driving signal slightly in the past + velocity kick with zero state.
 */
export function followThroughLag(t, signalFn, lagSec = 0.085, damping = 0.82) {
  const lagged = signalFn(t - lagSec);
  const vel = (signalFn(t - lagSec * 0.5) - signalFn(t - lagSec * 1.5)) / Math.max(1e-4, lagSec);
  return lagged * damping + clamp(vel * 0.035, -0.45, 0.45);
}

/**
 * Volume-preserving Squash & Stretch around character ground pivot (Y=0).
 * squashAmt > 0 stretches tall & thin; squashAmt < 0 squashes low & wide.
 */
export function squashStretchVolume(root, squashAmt, baseScale = 1.0) {
  const s = clamp(squashAmt, -0.28, 0.32);
  const sy = 1.0 + s;
  const sxz = 1.0 / Math.sqrt(Math.max(0.45, sy));
  root.scale.set(baseScale * sxz, baseScale * sy, baseScale * sxz);
}

// ============================================================================
// 2. Analytic Closed-Form 2-Bone IK Solver (Zero Foot-Slide / Accurate Grip)
// ============================================================================

const _vRoot = new THREE.Vector3();
const _vTarget = new THREE.Vector3();
const _vPole = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vSide = new THREE.Vector3();
const _vBendNormal = new THREE.Vector3();
const _vMid = new THREE.Vector3();
const _vAxis = new THREE.Vector3();
const _qParentInv = new THREE.Quaternion();
const _qWorld = new THREE.Quaternion();
const _mBasis = new THREE.Matrix4();
const _vUp = new THREE.Vector3();
const _vLocalDir = new THREE.Vector3();
const _boxTmp = new THREE.Box3();

/**
 * Solve 2-bone IK chain (rootBone -> midBone -> endTarget) in world space using
 * law-of-cosines triangle geometry. Assumes bones extend along local -Y by default.
 */
export function solve2BoneIK(rootBone, midBone, endPosWorld, polePosWorld, len1, len2) {
  if (!rootBone || !midBone) return false;
  rootBone.parent.updateMatrixWorld(true);
  rootBone.getWorldPosition(_vRoot);
  _vTarget.copy(endPosWorld);
  _vPole.copy(polePosWorld);

  _vDir.subVectors(_vTarget, _vRoot);
  const rawDist = _vDir.length();
  const minD = Math.abs(len1 - len2) + 0.02;
  const maxD = (len1 + len2) * 0.996;
  const dist = clamp(rawDist, minD, maxD);
  if (rawDist < 1e-5) return false;
  _vDir.divideScalar(rawDist);

  // Law of cosines for upper-bone pitch angle from root->target line
  const cosA = clamp((len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist), -1, 1);
  const angleA = Math.acos(cosA);

  // Construct bend plane using pole vector
  _vSide.subVectors(_vPole, _vRoot);
  _vBendNormal.crossVectors(_vDir, _vSide);
  if (_vBendNormal.lengthSq() < 1e-6) {
    _vBendNormal.set(1, 0, 0);
  } else {
    _vBendNormal.normalize();
  }
  // In-plane perpendicular pointing toward pole
  _vUp.crossVectors(_vBendNormal, _vDir).normalize();

  // Compute desired world-space elbow/knee mid position
  _vMid.copy(_vRoot)
    .addScaledVector(_vDir, Math.cos(angleA) * len1)
    .addScaledVector(_vUp, Math.sin(angleA) * len1);

  // Aim rootBone local -Y toward _vMid
  _aimLocalNegY(rootBone, _vRoot, _vMid, _vBendNormal);
  rootBone.updateMatrixWorld(true);

  // Aim midBone local -Y toward _vTarget
  midBone.getWorldPosition(_vMid);
  _aimLocalNegY(midBone, _vMid, _vTarget, _vBendNormal);
  midBone.updateMatrixWorld(true);
  return true;
}

function _aimLocalNegY(bone, fromW, toW, sideAxisW) {
  _vAxis.subVectors(toW, fromW);
  if (_vAxis.lengthSq() < 1e-8) return;
  _vAxis.normalize();
  // Local -Y points along _vAxis => local +Y points along -_vAxis
  const yAxis = _vAxis.clone().negate();
  const xAxis = sideAxisW.clone().normalize();
  const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
  xAxis.crossVectors(yAxis, zAxis).normalize();
  _mBasis.makeBasis(xAxis, yAxis, zAxis);
  _qWorld.setFromRotationMatrix(_mBasis);

  bone.parent.getWorldQuaternion(_qParentInv).invert();
  bone.quaternion.multiplyQuaternions(_qParentInv, _qWorld);
}

// ============================================================================
// 3. v9 19-Pivot Character Rig Binder
// ============================================================================

export function bindV9ArticulatedRig(root, opts = {}) {
  const baseScale = opts.scale ?? (root.scale ? root.scale.y : 1.0);
  const bySuffix = (rx) => {
    let found = null;
    root.traverse((o) => {
      if (!found && o.name && rx.test(o.name)) found = o;
    });
    return found;
  };
  const allMatching = (rx) => {
    const arr = [];
    root.traverse((o) => {
      if (o.name && rx.test(o.name)) arr.push(o);
    });
    return arr;
  };

  const bones = {
    pelvis:      bySuffix(/_Pelvis$/i),
    lowerTorso:  bySuffix(/_LowerTorso$/i),
    upperTorso:  bySuffix(/_UpperTorso$/i) || bySuffix(/_Torso$/i),
    neck:        bySuffix(/_Neck$/i),
    head:        bySuffix(/_Head$/i),
    headMesh:    bySuffix(/_HeadMesh$/i),
    shoulderL:   bySuffix(/_Shoulder_L$/i) || bySuffix(/_Arm_L$/i),
    shoulderR:   bySuffix(/_Shoulder_R$/i) || bySuffix(/_Arm_R$/i),
    elbowL:      bySuffix(/_Elbow_L$/i),
    elbowR:      bySuffix(/_Elbow_R$/i),
    wristL:      bySuffix(/_Wrist_L$/i),
    wristR:      bySuffix(/_Wrist_R$/i),
    handSocketL: bySuffix(/_HandSocket_L$/i),
    handSocketR: bySuffix(/_HandSocket_R$/i),
    hipL:        bySuffix(/_Hip_L$/i) || bySuffix(/_Leg_L$/i),
    hipR:        bySuffix(/_Hip_R$/i) || bySuffix(/_Leg_R$/i),
    kneeL:       bySuffix(/_Knee_L$/i),
    kneeR:       bySuffix(/_Knee_R$/i),
    ankleL:      bySuffix(/_Ankle_L$/i),
    ankleR:      bySuffix(/_Ankle_R$/i),
    soleL:       bySuffix(/_Sole_L$/i),
    soleR:       bySuffix(/_Sole_R$/i),
    torsoSolid:  bySuffix(/_TorsoSolid$/i),
    // Secondary inertial pivots
    ahoge:       bySuffix(/AhogePivot$/i),
    scarfTail:   bySuffix(/ScarfTailPivot$/i),
    cape:        bySuffix(/CapePivot$/i),
    lowerJaw:    bySuffix(/LowerJaw$/i),
    tendrils:    allMatching(/Tendril_\d+$/i),
  };

  // Automatically hide shadow-acne rings on recessed HiddenHinge joint bridges!
  root.traverse((o) => {
    if (o.isMesh && /HiddenHinge/i.test(o.name || '')) {
      o.castShadow = false;
    }
  });
  const hasSolidTorso = Boolean(bones.torsoSolid);

  // Capture clean bind-pose positions/rotations for stateless resetPose()
  const bindPose = new Map();
  const trackList = Object.values(bones).flat().filter(Boolean);
  for (const b of trackList) {
    bindPose.set(b, {
      pos: b.position.clone(),
      rot: b.rotation.clone(),
      scale: b.scale.clone(),
    });
  }

  // Measure actual upper/lower limb lengths in local scale for accurate IK
  const upperLegLen = bones.kneeL ? bones.kneeL.position.length() : 0.88;
  const lowerLegLen = bones.ankleL ? bones.ankleL.position.length() : 0.84;
  const upperArmLen = bones.elbowL ? bones.elbowL.position.length() : 0.78;
  const lowerArmLen = bones.wristL ? bones.wristL.position.length() : 0.74;

  const rig = {
    root,
    bones,
    baseScale,
    lengths: { upperLegLen, lowerLegLen, upperArmLen, lowerArmLen },

    resetPose() {
      root.scale.set(baseScale, baseScale, baseScale);
      for (const [b, bp] of bindPose.entries()) {
        b.position.copy(bp.pos);
        b.rotation.copy(bp.rot);
        b.scale.copy(bp.scale);
      }
    },

    solveLegIK(side, ankleTargetWorld, kneePoleWorld) {
      const hip = side === 'L' ? bones.hipL : bones.hipR;
      const knee = side === 'L' ? bones.kneeL : bones.kneeR;
      if (!hip || !knee) return false;
      const s = root.scale.y || baseScale;
      return solve2BoneIK(hip, knee, ankleTargetWorld, kneePoleWorld, upperLegLen * s, lowerLegLen * s);
    },

    solveHandReach(side, wristTargetWorld, elbowPoleWorld) {
      const sh = side === 'L' ? bones.shoulderL : bones.shoulderR;
      const el = side === 'L' ? bones.elbowL : bones.elbowR;
      if (!sh || !el) return false;
      const s = root.scale.y || baseScale;
      return solve2BoneIK(sh, el, wristTargetWorld, elbowPoleWorld, upperArmLen * s, lowerArmLen * s);
    },

    enforceFloorGuard(floorY = 0.0) {
      // On 1-piece solid blocky v10 torsos, fold any upperTorso bend cleanly onto lowerTorso
      // so chest/shoulders/accessories stay 100% flush with zero waist cut or shear!
      if (hasSolidTorso && bones.lowerTorso && bones.upperTorso) {
        const ut = bones.upperTorso.rotation;
        if (Math.abs(ut.x) > 1e-5 || Math.abs(ut.y) > 1e-5 || Math.abs(ut.z) > 1e-5) {
          bones.lowerTorso.rotation.x += ut.x;
          bones.lowerTorso.rotation.y += ut.y;
          bones.lowerTorso.rotation.z += ut.z;
          ut.set(0, 0, 0);
        }
      }
      root.updateMatrixWorld(true);
      let minY = Infinity;
      const soles = [bones.soleL, bones.soleR].filter(Boolean);
      const targets = soles.length ? soles : [root];
      for (const obj of targets) {
        _boxTmp.setFromObject(obj);
        if (_boxTmp.min.y < minY) minY = _boxTmp.min.y;
      }
      if (Number.isFinite(minY) && Math.abs(minY - floorY) > 1e-4) {
        root.position.y += (floorY - minY);
        root.updateMatrixWorld(true);
        return floorY;
      }
      return minY;
    },
  };

  return rig;
}

// ============================================================================
// 4. Expressive 12-Principles Acting Presets & Locomotion Cycles
// ============================================================================

function _rotAdd(bone, rx = 0, ry = 0, rz = 0) {
  if (!bone) return;
  bone.rotation.x += rx;
  bone.rotation.y += ry;
  bone.rotation.z += rz;
}

/**
 * Always-on subtle breathing, ribcage sway, and micro-acting so characters
 * feel alive during dialogue pauses.
 */
export function applyBreathingAndMicroLife(rig, t, phaseOffset = 0.0, energy = 1.0) {
  const b = rig.bones;
  const br = Math.sin(t * 2.3 + phaseOffset);
  const sway = Math.sin(t * 1.15 + phaseOffset * 1.7);
  if (b.pelvis) {
    b.pelvis.position.y += br * 0.014 * energy;
    _rotAdd(b.pelvis, 0, sway * 0.025 * energy, sway * 0.015 * energy);
  }
  _rotAdd(b.upperTorso, -br * 0.026 * energy, -sway * 0.02 * energy, 0);
  _rotAdd(b.head, br * 0.018 * energy, Math.sin(t * 0.85 + phaseOffset) * 0.035 * energy, 0);
  _rotAdd(b.shoulderL, 0.04, 0, 0.05 + br * 0.015 * energy);
  _rotAdd(b.shoulderR, 0.04, 0, -0.05 - br * 0.015 * energy);
  _rotAdd(b.elbowL, -0.14, 0, 0);
  _rotAdd(b.elbowR, -0.14, 0, 0);
}

/**
 * Secondary inertia drag for hair ahoge, scarf tails, capes, and horror tendrils.
 */
export function applySecondaryInertia(rig, t, driveSignalFn, intensity = 1.0) {
  const b = rig.bones;
  const lag1 = followThroughLag(t, driveSignalFn, 0.075, 0.88) * intensity;
  const lag2 = followThroughLag(t, driveSignalFn, 0.135, 0.92) * intensity;
  if (b.ahoge) {
    _rotAdd(b.ahoge, lag1 * 0.55 + Math.sin(t * 5.2) * 0.05, 0, lag1 * 0.35);
  }
  if (b.scarfTail) {
    _rotAdd(b.scarfTail, 0.14 + Math.abs(lag2) * 0.42, lag2 * 0.38, Math.sin(t * 4.4) * 0.08);
  }
  if (b.cape) {
    _rotAdd(b.cape, 0.10 + Math.abs(lag2) * 0.38 + Math.sin(t * 3.8) * 0.05, 0, lag2 * 0.22);
  }
  if (b.tendrils && b.tendrils.length) {
    b.tendrils.forEach((td, i) => {
      const ph = i * 1.15;
      _rotAdd(td, Math.sin(t * 3.6 + ph) * 0.28 + lag1 * 0.3, Math.cos(t * 2.9 + ph) * 0.22, Math.sin(t * 4.2 + ph) * 0.18);
    });
  }
}

/**
 * Articulated 19-pivot walk/sprint cycle with knee bends, ankle rolls, hip bounce,
 * opposite shoulder counter-twist, and bent swinging elbows.
 */
export function applyLocomotionCycle(rig, t, opts = {}) {
  const b = rig.bones;
  const speed = opts.speed ?? 8.2; // ~8 = brisk walk, ~13.5 = panic sprint
  const stride = opts.stride ?? 0.62;
  const sprintMix = clamp((speed - 8.5) / 5.0, 0, 1);
  const ph = t * speed + (opts.phase ?? 0);

  const sL = Math.sin(ph);
  const sR = Math.sin(ph + Math.PI);
  const liftL = Math.max(0, Math.cos(ph));
  const liftR = Math.max(0, Math.cos(ph + Math.PI));

  // Double-frequency vertical bounce on passing stride + pelvis counter-yaw
  if (b.pelvis) {
    b.pelvis.position.y += Math.abs(Math.sin(ph)) * (0.09 + 0.07 * sprintMix) - 0.04 * sprintMix;
    _rotAdd(b.pelvis, 0.06 + 0.18 * sprintMix, sL * 0.14, Math.cos(ph) * 0.04);
  }
  _rotAdd(b.lowerTorso, 0.04 + 0.12 * sprintMix, -sL * 0.08, 0);
  _rotAdd(b.upperTorso, 0.05 + 0.14 * sprintMix, -sL * 0.18, 0);
  _rotAdd(b.neck, -0.06 - 0.16 * sprintMix, sL * 0.08, 0);

  // Legs: Hip swing + deep Knee bend on swing phase + Ankle heel-toe roll
  _rotAdd(b.hipL, -sL * stride - liftL * 0.18, 0, 0);
  _rotAdd(b.kneeL, liftL * (0.85 + 0.55 * sprintMix) + Math.max(0, -sL) * 0.22, 0, 0);
  _rotAdd(b.ankleL, -liftL * 0.28 + sL * 0.18, 0, 0);

  _rotAdd(b.hipR, -sR * stride - liftR * 0.18, 0, 0);
  _rotAdd(b.kneeR, liftR * (0.85 + 0.55 * sprintMix) + Math.max(0, -sR) * 0.22, 0, 0);
  _rotAdd(b.ankleR, -liftR * 0.28 + sR * 0.18, 0, 0);

  // Opposite arms with athletic elbow bend
  const armAmp = stride * (0.82 + 0.35 * sprintMix);
  _rotAdd(b.shoulderL, -sR * armAmp, 0, 0.08 + 0.06 * sprintMix);
  _rotAdd(b.elbowL, -(0.45 + 0.85 * sprintMix + Math.max(0, sR) * 0.35), 0, 0);
  _rotAdd(b.shoulderR, -sL * armAmp, 0, -(0.08 + 0.06 * sprintMix));
  _rotAdd(b.elbowR, -(0.45 + 0.85 * sprintMix + Math.max(0, sL) * 0.35), 0, 0);
}

/**
 * High-craft acting preset evaluator. Pass weight w driven by anticipationSnapSettle(u)!
 */
export function applyActingPreset(rig, preset, t, w = 1.0) {
  const b = rig.bones;
  applyBreathingAndMicroLife(rig, t, 0.0, 0.65);

  switch (preset) {
    case 'breathingIdle':
      break;

    case 'phoneIntensePlay': {
      const tapL = Math.sin(t * 16.0) * 0.05;
      const tapR = Math.cos(t * 19.5) * 0.05;
      _rotAdd(b.upperTorso, 0.16 * w, 0, 0);
      _rotAdd(b.head, 0.28 * w, Math.sin(t * 3.2) * 0.04 * w, 0);
      _rotAdd(b.shoulderL, -0.78 * w, 0.24 * w, -0.14 * w);
      _rotAdd(b.elbowL, -1.12 * w + tapL * w, 0, 0.18 * w);
      _rotAdd(b.wristL, 0.15 * w, 0.22 * w, 0);
      _rotAdd(b.shoulderR, -0.78 * w, -0.24 * w, 0.14 * w);
      _rotAdd(b.elbowR, -1.12 * w + tapR * w, 0, -0.18 * w);
      _rotAdd(b.wristR, 0.15 * w, -0.22 * w, 0);
      break;
    }

    case 'confidentWalk':
      applyLocomotionCycle(rig, t, { speed: 7.8, stride: 0.56 * w });
      break;

    case 'panicSprint':
      applyLocomotionCycle(rig, t, { speed: 13.5, stride: 0.82 * w });
      _rotAdd(b.head, -0.08 * w, Math.sin(t * 6.5) * 0.24 * w, 0);
      break;

    case 'slumpDefeat':
      if (b.pelvis) b.pelvis.position.y -= 0.10 * w;
      _rotAdd(b.lowerTorso, 0.14 * w, 0, 0);
      _rotAdd(b.upperTorso, 0.22 * w, 0, 0);
      _rotAdd(b.neck, 0.16 * w, 0, 0);
      _rotAdd(b.head, 0.24 * w, 0, 0.06 * w);
      _rotAdd(b.shoulderL, 0.12 * w, 0, 0.04 * w);
      _rotAdd(b.elbowL, -0.22 * w, 0, 0);
      _rotAdd(b.shoulderR, 0.12 * w, 0, -0.04 * w);
      _rotAdd(b.elbowR, -0.22 * w, 0, 0);
      _rotAdd(b.hipL, -0.18 * w, 0, 0);
      _rotAdd(b.kneeL, 0.32 * w, 0, 0);
      _rotAdd(b.hipR, -0.18 * w, 0, 0);
      _rotAdd(b.kneeR, 0.32 * w, 0, 0);
      break;

    case 'shockRecoil':
      if (b.pelvis) b.pelvis.position.y -= 0.14 * w;
      _rotAdd(b.lowerTorso, -0.12 * w, 0, 0);
      _rotAdd(b.upperTorso, -0.20 * w, 0, 0);
      _rotAdd(b.head, -0.18 * w, 0, Math.sin(t * 28.0) * 0.04 * w);
      _rotAdd(b.shoulderL, -0.95 * w, -0.25 * w, 0.42 * w);
      _rotAdd(b.elbowL, -1.25 * w, 0, 0);
      _rotAdd(b.shoulderR, -0.95 * w, 0.25 * w, -0.42 * w);
      _rotAdd(b.elbowR, -1.25 * w, 0, 0);
      _rotAdd(b.hipL, -0.28 * w, 0, 0.08 * w);
      _rotAdd(b.kneeL, 0.52 * w, 0, 0);
      _rotAdd(b.hipR, -0.28 * w, 0, -0.08 * w);
      _rotAdd(b.kneeR, 0.52 * w, 0, 0);
      break;

    case 'victoryFistPump':
      if (b.pelvis) b.pelvis.position.y += 0.06 * w;
      _rotAdd(b.upperTorso, -0.10 * w, -0.16 * w, -0.05 * w);
      _rotAdd(b.head, -0.12 * w, 0.12 * w, 0);
      _rotAdd(b.shoulderR, -2.55 * w, 0, -0.24 * w);
      _rotAdd(b.elbowR, -0.35 * w, 0, 0);
      _rotAdd(b.shoulderL, 0.28 * w, 0, 0.22 * w);
      _rotAdd(b.elbowL, -1.05 * w, 0, 0);
      break;

    case 'laughDoubleOver': {
      const ha = Math.sin(t * 17.0);
      if (b.pelvis) b.pelvis.position.y -= (0.14 + ha * 0.03) * w;
      _rotAdd(b.lowerTorso, (0.22 + ha * 0.05) * w, 0, 0);
      _rotAdd(b.upperTorso, (0.34 + ha * 0.08) * w, 0, 0);
      _rotAdd(b.head, (-0.18 + ha * 0.10) * w, 0, ha * 0.06 * w);
      _rotAdd(b.shoulderL, -0.65 * w, 0.35 * w, -0.10 * w);
      _rotAdd(b.elbowL, -1.25 * w, 0, 0);
      _rotAdd(b.shoulderR, -0.65 * w, -0.35 * w, 0.10 * w);
      _rotAdd(b.elbowR, -1.25 * w, 0, 0);
      _rotAdd(b.hipL, -0.32 * w, 0, 0);
      _rotAdd(b.kneeL, 0.56 * w, 0, 0);
      _rotAdd(b.hipR, -0.32 * w, 0, 0);
      _rotAdd(b.kneeR, 0.56 * w, 0, 0);
      break;
    }

    case 'turnAndLookAtCam':
      _rotAdd(b.upperTorso, -0.04 * w, 0.18 * w, 0);
      _rotAdd(b.neck, 0, 0.14 * w, 0);
      _rotAdd(b.head, -0.06 * w, 0.22 * w, 0.08 * w);
      _rotAdd(b.shoulderR, -0.38 * w, 0, -0.18 * w);
      _rotAdd(b.elbowR, -0.78 * w, 0, 0);
      break;
  }
}

// ============================================================================
// 5. Gate 2 Automated Grounding & Joint Telemetry Guard
// ============================================================================

export function auditRigGrounding(rig, floorY = 0.0, label = 'char') {
  rig.root.updateMatrixWorld(true);
  const soles = [rig.bones.soleL, rig.bones.soleR].filter(Boolean);
  let minY = Infinity;
  for (const s of (soles.length ? soles : [rig.root])) {
    _boxTmp.setFromObject(s);
    if (_boxTmp.min.y < minY) minY = _boxTmp.min.y;
  }
  const delta = minY - floorY;
  const issues = [];
  if (delta > 0.03) issues.push(`SOLE_FLOAT(${label}:+${delta.toFixed(3)})`);
  if (delta < -0.015) issues.push(`FLOOR_SINK(${label}:${delta.toFixed(3)})`);
  return { ok: issues.length === 0, minY, delta, issues };
}
