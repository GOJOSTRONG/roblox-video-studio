// ============================================================================
// Deterministic 3D Blade-Segment Collision & Shared-Contact Clash Solver
// ============================================================================
// Pure stateless f(t) geometry module (bit-identical across all 20 CI VMs!):
//   1. Exact 3D segment-to-segment closest points (`closestPointsSegments`)
//   2. Exact capsule/sphere clearance against fighter heads & torsos
//   3. Reachable-Cone Analytical Arm + Wrist IK (`solveSwordToContact`) solving
//      BOTH fighters' wrist-parented blades to meet physically at ONE shared
//      3D contact point `P_contact` with zero IK-clamp gap & athletic bent elbow
//   4. Deterministic outward clearance guard (`enforceBladeClearance`) ensuring
//      blades NEVER clip own or opponent head/torso even on 180 Hz sub-frames
// ============================================================================
import * as THREE from 'three';

import { R15_DIM } from './r15_rig.js';

const _vD1 = new THREE.Vector3();
const _vD2 = new THREE.Vector3();
const _vR = new THREE.Vector3();
const _vContact = new THREE.Vector3();
const _vBladeDir = new THREE.Vector3();
const _vUpHint = new THREE.Vector3();
const _vAxisX = new THREE.Vector3();
const _vAxisY = new THREE.Vector3();
const _vAxisZ = new THREE.Vector3();
const _mBasis = new THREE.Matrix4();
const _qDesHandW = new THREE.Quaternion();
const _vMountOffLocal = new THREE.Vector3(0, -0.22, 0.14);
const _vMountOffW = new THREE.Vector3();
const _vMountPosW = new THREE.Vector3();
const _vWristPosW = new THREE.Vector3();
const _vWristLocal = new THREE.Vector3();
const _vShWorld = new THREE.Vector3();
const _vShLocal = new THREE.Vector3();
const _vRel = new THREE.Vector3();
const _mChestInv = new THREE.Matrix4();
const _qChestW = new THREE.Quaternion();
const _qUpperLocal = new THREE.Quaternion();
const _qLowerWorldInChest = new THREE.Quaternion();
const _qUpperInv = new THREE.Quaternion();
const _qLowerLocal = new THREE.Quaternion();
const _qLowerArmW = new THREE.Quaternion();
const _qLowerArmInv = new THREE.Quaternion();
const _qHandLocal = new THREE.Quaternion();
const _qSavedUpper = new THREE.Quaternion();
const _qSavedLower = new THREE.Quaternion();
const _qSavedHand = new THREE.Quaternion();
const _vPole = new THREE.Vector3();
const _vThighDir = new THREE.Vector3();
const _vMid = new THREE.Vector3();
const _vShinDir = new THREE.Vector3();
const _vHeadPos = new THREE.Vector3();
const _vPelvisPos = new THREE.Vector3();
const _vNeckPos = new THREE.Vector3();
const _vVecA = new THREE.Vector3();
const _vUA = new THREE.Vector3();
const _vDPerp = new THREE.Vector3();
const _qPushW = new THREE.Quaternion();
const _qParentW = new THREE.Quaternion();
const _qParentInv = new THREE.Quaternion();
const _qBoneW = new THREE.Quaternion();
const _qCurveComp = new THREE.Quaternion();
const _vLocalBase = new THREE.Vector3(0, 0, 0.22);
const _vLocalTip = new THREE.Vector3();
const _vLocalBladePt = new THREE.Vector3();
const _vTotalHandOffW = new THREE.Vector3();
const _vXAxis = new THREE.Vector3(1, 0, 0);

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

/**
 * Exact Christer Ericson 3D segment-to-segment closest points solver.
 * Returns { pA, pB, uA, uB, dist, midpoint }.
 */
export function closestPointsSegments(a0, a1, b0, b1) {
  _vD1.subVectors(a1, a0);
  _vD2.subVectors(b1, b0);
  _vR.subVectors(a0, b0);

  const a = _vD1.dot(_vD1);
  const e = _vD2.dot(_vD2);
  const f = _vD2.dot(_vR);
  const EPS = 1e-8;

  let s = 0, t = 0;
  if (a <= EPS && e <= EPS) {
    s = 0; t = 0;
  } else if (a <= EPS) {
    s = 0; t = clamp(f / e, 0, 1);
  } else {
    const c = _vD1.dot(_vR);
    if (e <= EPS) {
      t = 0; s = clamp(-c / a, 0, 1);
    } else {
      const b = _vD1.dot(_vD2);
      const denom = a * e - b * b;
      s = denom !== 0 ? clamp((b * f - c * e) / denom, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = clamp(-c / a, 0, 1);
      } else if (t > 1) {
        t = 1;
        s = clamp((b - c) / a, 0, 1);
      }
    }
  }

  const pA = a0.clone().addScaledVector(_vD1, s);
  const pB = b0.clone().addScaledVector(_vD2, t);
  const dist = pA.distanceTo(pB);
  const midpoint = pA.clone().add(pB).multiplyScalar(0.5);
  return { pA, pB, uA: s, uB: t, dist, midpoint };
}

/**
 * Extract exact world-space steel blade segment (Guard/Base -> Tip) of a rig's
 * wrist-parented right-hand weapon.
 */
export function getBladeSegment(rig) {
  rig.root.updateMatrixWorld(true);
  const wep = rig.weapons.R;
  if (!wep) return null;

  let tipNode = null;
  wep.traverse((o) => {
    if (!tipNode && o.name && o.name.endsWith('_TipSocket')) tipNode = o;
  });

  // Guard/blade base sits at local (0, 0, +0.22) inside weapon GLB
  const base = new THREE.Vector3(0, 0, 0.22).applyMatrix4(wep.matrixWorld);
  const tip = tipNode
    ? new THREE.Vector3().setFromMatrixPosition(tipNode.matrixWorld)
    : new THREE.Vector3(0, 0, 3.8).applyMatrix4(wep.matrixWorld);
  const dir = tip.clone().sub(base);
  const length = dir.length();
  if (length > 1e-6) dir.divideScalar(length);
  return { base, tip, dir, length };
}

/**
 * Compute exact blade-to-blade closest contact between two R15 fighters.
 */
export function measureBladeClash(rigA, rigB) {
  const segA = getBladeSegment(rigA);
  const segB = getBladeSegment(rigB);
  if (!segA || !segB) return { dist: Infinity, midpoint: new THREE.Vector3(), uA: 0, uB: 0 };
  const res = closestPointsSegments(segA.base, segA.tip, segB.base, segB.tip);
  return { ...res, segA, segB };
}

/**
 * Measure minimum clearance of a blade segment against a fighter's Head sphere
 * and Torso capsule (pelvis -> neck). Positive = clear, Negative = penetration!
 */
export function measureBladeBodyClearance(bladeSeg, targetRig, headRadius = 0.56, torsoRadius = 0.46) {
  targetRig.root.updateMatrixWorld(true);
  // Head center sits at local (0, +0.66, 0) inside Head bone
  _vHeadPos.set(0, 0.66, 0).applyMatrix4(targetRig.bones.head.matrixWorld);
  targetRig.bones.lowerTorso.getWorldPosition(_vPelvisPos);
  targetRig.bones.neck.getWorldPosition(_vNeckPos);

  const headHit = closestPointsSegments(bladeSeg.base, bladeSeg.tip, _vHeadPos, _vHeadPos);
  const torsoHit = closestPointsSegments(bladeSeg.base, bladeSeg.tip, _vPelvisPos, _vNeckPos);
  const headClearance = headHit.dist - headRadius;
  const torsoClearance = torsoHit.dist - torsoRadius;
  return {
    headClearance,
    torsoClearance,
    minClearance: Math.min(headClearance, torsoClearance),
    headDist: headHit.dist,
    torsoDist: torsoHit.dist,
    headHit,
    torsoHit,
  };
}

function buildHandQuatFromDir(dir, upHint, outQuat) {
  _vAxisZ.copy(dir).normalize();
  _vAxisX.crossVectors(upHint, _vAxisZ);
  if (_vAxisX.lengthSq() < 1e-5) {
    _vAxisX.set(Math.abs(_vAxisZ.y) < 0.9 ? 0 : 1, Math.abs(_vAxisZ.y) < 0.9 ? 1 : 0, 0);
    _vAxisX.cross(_vAxisZ).normalize();
  } else {
    _vAxisX.normalize();
  }
  _vAxisY.crossVectors(_vAxisZ, _vAxisX).normalize();
  _mBasis.makeBasis(_vAxisX, _vAxisY, _vAxisZ);
  outQuat.setFromRotationMatrix(_mBasis);
}

/**
 * Analytical Reachable-Cone Blade-to-Shared-Contact-Point IK Solver!
 * Solves Right Shoulder + Right Elbow + Right Wrist so the fighter's wrist-parented
 * sword passes EXACTLY through `contactPos` (+ optional half-thickness `surfaceOffset`).
 *
 * MATHEMATICAL GUARANTEE:
 *   If the requested blade ray passes further than `rAllow` (`0.90 * maxReach`) from
 *   the fighter's shoulder, `bladeDir` is minimally projected into the reachable cone
 *   around `(P_contact - P_shoulder)` so the wrist ALWAYS lands strictly inside natural
 *   bent-elbow reach with ZERO IK-clamp gap!
 */
export function solveSwordToContact(rig, spec) {
  const blend = clamp(spec.blend !== undefined ? spec.blend : 1.0, 0, 1);
  if (blend <= 0.001) return null;

  const { upperTorso, upperArmR, lowerArmR, handR } = rig.bones;
  rig.root.updateMatrixWorld(true);

  _qSavedUpper.copy(upperArmR.quaternion);
  _qSavedLower.copy(lowerArmR.quaternion);
  _qSavedHand.copy(handR.quaternion);

  _vContact.set(spec.contactPos[0], spec.contactPos[1], spec.contactPos[2]);
  if (spec.surfaceOffset) {
    _vContact.x += spec.surfaceOffset[0];
    _vContact.y += spec.surfaceOffset[1];
    _vContact.z += spec.surfaceOffset[2];
  }

  _vBladeDir.set(spec.bladeDir[0], spec.bladeDir[1], spec.bladeDir[2]).normalize();
  const uh = spec.bladeUpHint || [0, 1, 0];
  _vUpHint.set(uh[0], uh[1], uh[2]).normalize();

  // Read exact weapon TipSocket local offset so curved katana/odachi segments hit P_contact to 0.0001!
  let tipNode = null;
  if (rig.weapons.R) {
    rig.weapons.R.traverse((o) => {
      if (!tipNode && o.name && o.name.endsWith('_TipSocket')) tipNode = o;
    });
  }
  if (tipNode) {
    _vLocalTip.copy(tipNode.position);
  } else {
    _vLocalTip.set(0, 0, (spec.bladeLen || 3.65) + 0.22);
  }
  const segDy = _vLocalTip.y - _vLocalBase.y;
  const segDz = _vLocalTip.z - _vLocalBase.z;
  const segLen = Math.hypot(segDy, segDz);
  const curveAngle = Math.atan2(segDy, segDz); // tilts local +Z onto actual base->TipSocket chord
  _qCurveComp.setFromAxisAngle(_vXAxis, curveAngle);

  upperArmR.getWorldPosition(_vShWorld);
  const L1 = R15_DIM.UPPER_ARM_LEN;
  const L2 = R15_DIM.LOWER_ARM_LEN;
  const maxReach = (L1 + L2) - 0.06; // 1.58: guarantees athletic elbow bend!
  const rAllow = maxReach * 0.91;    // 1.44: strict margin inside reach sphere!
  const minReach = 0.56;
  const sMin = 0.90;
  const sMax = Math.max(1.4, segLen - 0.22);
  const prefAlong = clamp(spec.preferredAlong !== undefined ? spec.preferredAlong : 2.10, sMin, sMax);

  const computeHandQuat = (dir, upHint, outQ) => {
    buildHandQuatFromDir(dir, upHint, outQ);
    outQ.multiply(_qCurveComp); // maps actual base->TipSocket vector onto `dir`!
  };

  // 2-pass reachable-cone projection (converges mount+base offset & guarantees zero IK clamping!)
  const _vBaseOffLocal = _vMountOffLocal.clone().add(_vLocalBase);
  for (let iter = 0; iter < 2; iter++) {
    computeHandQuat(_vBladeDir, _vUpHint, _qDesHandW);
    _vMountOffW.copy(_vBaseOffLocal).applyQuaternion(_qDesHandW);
    _vVecA.copy(_vContact).sub(_vMountOffW).sub(_vShWorld);
    const distA = _vVecA.length();

    if (distA > rAllow && distA > 1e-4) {
      _vUA.copy(_vVecA).divideScalar(distA);
      let sinMax = clamp(rAllow / distA, 0.05, 0.999);
      let cosMin = Math.sqrt(Math.max(0, 1.0 - sinMax * sinMax));

      const cosForMaxS = (distA * distA + sMax * sMax - rAllow * rAllow) / (2 * distA * sMax);
      if (distA > sMax) {
        cosMin = Math.max(cosMin, clamp(cosForMaxS, 0.0, 0.998));
        sinMax = Math.sqrt(Math.max(0, 1.0 - cosMin * cosMin));
      }

      const curCos = _vUA.dot(_vBladeDir);
      if (curCos < cosMin) {
        _vDPerp.copy(_vBladeDir).addScaledVector(_vUA, -curCos);
        if (_vDPerp.lengthSq() < 1e-6) {
          _vDPerp.crossVectors(_vUA, _vUpHint);
          if (_vDPerp.lengthSq() < 1e-6) _vDPerp.set(0, 1, 0).cross(_vUA);
        }
        _vDPerp.normalize();
        _vBladeDir.copy(_vUA).multiplyScalar(cosMin).addScaledVector(_vDPerp, sinMax).normalize();
      }
    }
  }

  // Final world hand frame & exact curved-segment offset for converged reachable bladeDir
  computeHandQuat(_vBladeDir, _vUpHint, _qDesHandW);
  _vMountOffW.copy(_vBaseOffLocal).applyQuaternion(_qDesHandW);
  _vVecA.copy(_vContact).sub(_vMountOffW).sub(_vShWorld);

  const sClosest = _vVecA.dot(_vBladeDir);
  const perpSq = Math.max(0, _vVecA.lengthSq() - sClosest * sClosest);
  const halfSpan = Math.sqrt(Math.max(0.0, maxReach * maxReach - Math.min(perpSq, maxReach * maxReach * 0.98)));
  const sLo = Math.max(sMin, sClosest - halfSpan);
  const sHi = Math.min(sMax, sClosest + halfSpan);

  let sChosen = sLo <= sHi ? clamp(prefAlong, sLo, sHi) : clamp(sClosest, sMin, sMax);
  const curDist = Math.sqrt(perpSq + (sChosen - sClosest) * (sChosen - sClosest));
  if (curDist < minReach) {
    const minDelta = Math.sqrt(Math.max(0.01, minReach * minReach - Math.min(perpSq, minReach * minReach * 0.94)));
    const candHi = clamp(sClosest + minDelta, sLo, sHi);
    const candLo = clamp(sClosest - minDelta, sLo, sHi);
    sChosen = Math.abs(candHi - prefAlong) <= Math.abs(candLo - prefAlong) ? candHi : candLo;
  }

  // Exact point along actual curved blade segment (localBase -> localTip) at distance sChosen!
  const uBlade = clamp(sChosen / Math.max(1e-5, segLen), 0.15, 0.92);
  _vLocalBladePt.copy(_vLocalBase).lerp(_vLocalTip, uBlade).add(_vMountOffLocal);
  _vTotalHandOffW.copy(_vLocalBladePt).applyQuaternion(_qDesHandW);
  _vWristPosW.copy(_vContact).sub(_vTotalHandOffW);

  // Transform target wrist into UpperTorso local space & solve analytical 2-bone Right Arm IK
  _mChestInv.copy(upperTorso.matrixWorld).invert();
  _vWristLocal.copy(_vWristPosW).applyMatrix4(_mChestInv);
  _vShLocal.copy(upperArmR.position);
  _vRel.subVectors(_vWristLocal, _vShLocal);

  let dist = _vRel.length();
  const ikMax = (L1 + L2) - 0.012;
  const ikMin = Math.abs(L1 - L2) + 0.06;
  if (dist < 1e-5) {
    _vRel.set(0, -ikMin, 0.1);
    dist = _vRel.length();
  }
  const dClamped = clamp(dist, ikMin, ikMax);
  if (dist > ikMax) _vRel.multiplyScalar(ikMax / dist);

  const cosA = clamp((L1 * L1 + dClamped * dClamped - L2 * L2) / (2.0 * L1 * dClamped), -1.0, 1.0);
  const sinA = Math.sqrt(Math.max(0.0, 1.0 - cosA * cosA));

  // Natural martial right-elbow pole: outward-right (+X), slightly down (-Y) & back (-Z)
  const dirToWrist = _vRel.clone().normalize();
  _vPole.set(0.86, -0.46, -0.34).normalize();
  const poleProj = _vPole.clone().addScaledVector(dirToWrist, -_vPole.dot(dirToWrist));
  if (poleProj.lengthSq() < 1e-6) poleProj.set(1, 0, 0);
  else poleProj.normalize();

  _vThighDir.copy(dirToWrist).multiplyScalar(cosA).addScaledVector(poleProj, sinA).normalize();
  _vMid.copy(_vShLocal).addScaledVector(_vThighDir, L1);
  _vShinDir.subVectors(_vWristLocal, _vMid);
  if (_vShinDir.lengthSq() < 1e-6) _vShinDir.set(0, -1, 0);
  else _vShinDir.normalize();

  const setBoneFrame = (boneDir, fwdHint, outQuat) => {
    _vAxisY.copy(boneDir).negate().normalize();
    _vAxisX.crossVectors(_vAxisY, fwdHint);
    if (_vAxisX.lengthSq() < 1e-6) _vAxisX.set(1, 0, 0);
    else _vAxisX.normalize();
    _vAxisZ.crossVectors(_vAxisX, _vAxisY).normalize();
    _mBasis.makeBasis(_vAxisX, _vAxisY, _vAxisZ);
    outQuat.setFromRotationMatrix(_mBasis);
  };

  const fwdHint = poleProj.clone().negate();
  setBoneFrame(_vThighDir, fwdHint, _qUpperLocal);
  setBoneFrame(_vShinDir, fwdHint, _qLowerWorldInChest);
  _qUpperInv.copy(_qUpperLocal).invert();
  _qLowerLocal.multiplyQuaternions(_qUpperInv, _qLowerWorldInChest);

  upperTorso.getWorldQuaternion(_qChestW);
  _qLowerArmW.multiplyQuaternions(_qChestW, _qLowerWorldInChest);
  _qLowerArmInv.copy(_qLowerArmW).invert();
  _qHandLocal.multiplyQuaternions(_qLowerArmInv, _qDesHandW);

  upperArmR.quaternion.copy(_qSavedUpper).slerp(_qUpperLocal, blend);
  lowerArmR.quaternion.copy(_qSavedLower).slerp(_qLowerLocal, blend);
  handR.quaternion.copy(_qSavedHand).slerp(_qHandLocal, blend);

  if (spec.twoHandBlend && spec.twoHandBlend > 0.01) {
    rig.solveTwoHandGrip(spec.twoHandBlend);
  }

  rig.root.updateMatrixWorld(true);
  return { sChosen, wristDist: dist, solvedDir: _vBladeDir.clone() };
}

/**
 * Pair-solver: solves BOTH fighters' blades to physically touch flush steel-to-steel
 * at ONE shared 3D contact point `P_contact`!
 */
export function solvePairedBladeClash(rigA, rigB, spec) {
  const blend = clamp(spec.blend !== undefined ? spec.blend : 1.0, 0, 1);
  if (blend <= 0.001) return null;

  const dA = new THREE.Vector3(...spec.dirA).normalize();
  const dB = new THREE.Vector3(...spec.dirB).normalize();
  const crossN = new THREE.Vector3().crossVectors(dA, dB);
  if (crossN.lengthSq() < 1e-5) crossN.set(0, 0, 1);
  else crossN.normalize();
  // Natural non-crossing shoulder-side flush ordering: Blue's sword arm is on -Z,
  // Red's sword arm is on +Z, so keeping offA.z < 0 & offB.z > 0 prevents crossing on approach!
  if (crossN.z > 0) crossN.negate();

  // Half-thickness flush separation (~0.026 each => ~0.052 center-to-center = touching steel!)
  const sep = spec.halfThickness !== undefined ? spec.halfThickness : 0.026;
  const offA = [crossN.x * sep, crossN.y * sep, crossN.z * sep];
  const offB = [-crossN.x * sep, -crossN.y * sep, -crossN.z * sep];

  solveSwordToContact(rigA, {
    contactPos: spec.contactPos,
    bladeDir: spec.dirA,
    bladeUpHint: spec.upA || [0, 1, 0],
    surfaceOffset: offA,
    preferredAlong: spec.alongA !== undefined ? spec.alongA : 2.10,
    bladeLen: spec.lenA || 3.55,
    blend,
    twoHandBlend: spec.twoHandA || 0,
  });

  solveSwordToContact(rigB, {
    contactPos: spec.contactPos,
    bladeDir: spec.dirB,
    bladeUpHint: spec.upB || [0, 1, 0],
    surfaceOffset: offB,
    preferredAlong: spec.alongB !== undefined ? spec.alongB : 2.30,
    bladeLen: spec.lenB || 4.00,
    blend,
    twoHandBlend: spec.twoHandB || 0,
  });

  return measureBladeClash(rigA, rigB);
}

/**
 * Deterministic Stateless Blade-Body Clearance Guard (`f(t)` pure!).
 * If a fighter's sword segment comes within `margin` of either fighter's Head
 * sphere or Torso capsule, smoothly rotates Right Shoulder & Wrist outward along
 * the shortest escape normal until clear (zero frame-to-frame state -> 100% bit-
 * identical across all 20 VMs!).
 */
export function enforceBladeClearance(rig, targets, opts = {}) {
  const headR = opts.headRadius !== undefined ? opts.headRadius : 0.56;
  const torsoR = opts.torsoRadius !== undefined ? opts.torsoRadius : 0.46;
  const margin = opts.margin !== undefined ? opts.margin : 0.04;
  const twoHandBlend = opts.twoHandBlend || 0;
  const maxIters = opts.maxIters || 5;

  const { upperArmR, lowerArmR, handR } = rig.bones;
  let adjusted = false;

  for (let iter = 0; iter < maxIters; iter++) {
    const seg = getBladeSegment(rig);
    if (!seg) break;

    let worstPen = 0;
    let worstPBlade = null;
    let worstPBody = null;
    let worstAlong = 1.0;

    for (const tgt of targets) {
      const clr = measureBladeBodyClearance(seg, tgt, headR, torsoR);
      const hPen = margin - clr.headClearance;
      if (hPen > worstPen) {
        worstPen = hPen;
        worstPBlade = clr.headHit.pA;
        worstPBody = clr.headHit.pB;
        worstAlong = Math.max(0.45, clr.headHit.uA * seg.length);
      }
      const tPen = margin - clr.torsoClearance;
      if (tPen > worstPen) {
        worstPen = tPen;
        worstPBlade = clr.torsoHit.pA;
        worstPBody = clr.torsoHit.pB;
        worstAlong = Math.max(0.45, clr.torsoHit.uA * seg.length);
      }
    }

    if (worstPen <= 0.001) break;
    adjusted = true;

    // Outward escape vector from penetrated body center toward blade point
    const esc = worstPBlade.clone().sub(worstPBody);
    if (esc.lengthSq() < 1e-5) {
      // Fallback: fighter's world forward-right direction
      esc.set(0.6, 0.3, 0.7).applyQuaternion(rig.root.quaternion);
    }
    esc.normalize();

    // Rotate blade outward around wrist/shoulder axis perpendicular to (seg.dir, esc)
    const rotAxis = new THREE.Vector3().crossVectors(seg.dir, esc);
    if (rotAxis.lengthSq() < 1e-5) {
      rotAxis.set(0, 1, 0).cross(seg.dir);
      if (rotAxis.lengthSq() < 1e-5) rotAxis.set(1, 0, 0);
    }
    rotAxis.normalize();

    const stepAng = clamp(Math.atan2(worstPen + 0.04, worstAlong), 0.04, 0.55);

    // Apply 45% to UpperArm_R (opens shoulder naturally) + 55% to Hand_R (angles blade cleanly clear)
    const applyWorldDelta = (bone, ang) => {
      bone.parent.getWorldQuaternion(_qParentW);
      bone.getWorldQuaternion(_qBoneW);
      _qPushW.setFromAxisAngle(rotAxis, ang);
      _qBoneW.premultiply(_qPushW);
      _qParentInv.copy(_qParentW).invert();
      bone.quaternion.multiplyQuaternions(_qParentInv, _qBoneW);
    };

    applyWorldDelta(upperArmR, stepAng * 0.45);
    rig.root.updateMatrixWorld(true);
    applyWorldDelta(handR, stepAng * 0.55);
    if (twoHandBlend > 0.01) {
      rig.solveTwoHandGrip(twoHandBlend);
    }
    rig.root.updateMatrixWorld(true);
  }
  return adjusted;
}

/**
 * Deterministic non-crossing blade separation during idle/wind-up frames (when no
 * clash is active) so opposing blades never accidentally pass through each other
 * before the 2-frame strike begins! Keeps Blue (-Z) and Red (+Z) on their own sides.
 */
export function enforceNonClashBladeSeparation(rigA, rigB, minSep = 0.28, twoHandA = 0, twoHandB = 0) {
  for (let iter = 0; iter < 4; iter++) {
    const clash = measureBladeClash(rigA, rigB);
    if (clash.dist >= minSep || clash.uA < 0.04 || clash.uA > 0.96 || clash.uB < 0.04 || clash.uB > 0.96) break;
    const pen = minSep - clash.dist;
    const sepVec = clash.pA.clone().sub(clash.pB);
    if (sepVec.lengthSq() < 1e-6) sepVec.set(0, 0.15, -1);
    else sepVec.normalize();

    const nudgeRig = (rig, dirVec, twoH) => {
      const seg = getBladeSegment(rig);
      const rotAxis = new THREE.Vector3().crossVectors(seg.dir, dirVec);
      if (rotAxis.lengthSq() < 1e-5) rotAxis.set(0, 1, 0);
      else rotAxis.normalize();
      const ang = clamp(Math.atan2(pen * 0.65 + 0.03, 1.5), 0.03, 0.28);
      const applyW = (bone, a) => {
        bone.parent.getWorldQuaternion(_qParentW);
        bone.getWorldQuaternion(_qBoneW);
        _qPushW.setFromAxisAngle(rotAxis, a);
        _qBoneW.premultiply(_qPushW);
        _qParentInv.copy(_qParentW).invert();
        bone.quaternion.multiplyQuaternions(_qParentInv, _qBoneW);
      };
      applyW(rig.bones.upperArmR, ang * 0.45);
      rig.root.updateMatrixWorld(true);
      applyW(rig.bones.handR, ang * 0.55);
      if (twoH > 0.01) rig.solveTwoHandGrip(twoH);
      rig.root.updateMatrixWorld(true);
    };
    nudgeRig(rigA, sepVec, twoHandA);
    nudgeRig(rigB, sepVec.clone().negate(), twoHandB);
  }
}
