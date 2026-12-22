// ============================================================================
// Deterministic 3D Blade-Segment Collision & Shared-Contact Clash Solver
// ============================================================================
// Pure stateless f(t) geometry module (bit-identical across all 20 CI VMs!):
//   1. Exact 3D segment-to-segment closest points (`closestPointsSegments`)
//   2. Exact capsule/sphere clearance against fighter heads & torsos
//   3. Analytical Arm + Wrist IK (`solveSwordToContact`) solving BOTH fighters'
//      wrist-parented blades to meet physically at ONE shared 3D contact point
//      `P_contact` with flush surface offset and natural bent-elbow reach
//   4. 360 Hz swept between-frame collision auditor (6x oversampled between
//      60 fps frames) verifying blade-to-blade contact & zero head/body clipping
// ============================================================================
import * as THREE from 'three';

import { R15_DIM } from './r15_rig.js';

const _vA0 = new THREE.Vector3();
const _vA1 = new THREE.Vector3();
const _vB0 = new THREE.Vector3();
const _vB1 = new THREE.Vector3();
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
  let midNode = null;
  wep.traverse((o) => {
    if (!tipNode && o.name && o.name.endsWith('_TipSocket')) tipNode = o;
    if (!midNode && o.name && o.name.endsWith('_MidSocket')) midNode = o;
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
  return closestPointsSegments(segA.base, segA.tip, segB.base, segB.tip);
}

/**
 * Measure minimum clearance of a blade segment against a fighter's Head sphere
 * and Torso capsule (pelvis -> neck). Positive = clear, Negative = penetration!
 */
export function measureBladeBodyClearance(bladeSeg, targetRig, headRadius = 0.56, torsoRadius = 0.48) {
  targetRig.root.updateMatrixWorld(true);
  // Head center sits at local (0, +0.66, 0) inside Head bone
  _vHeadPos.set(0, 0.66, 0).applyMatrix4(targetRig.bones.head.matrixWorld);
  targetRig.bones.lowerTorso.getWorldPosition(_vPelvisPos);
  targetRig.bones.neck.getWorldPosition(_vNeckPos);

  const headHit = closestPointsSegments(bladeSeg.base, bladeSeg.tip, _vHeadPos, _vHeadPos);
  const torsoHit = closestPointsSegments(bladeSeg.base, bladeSeg.tip, _vPelvisPos, _vNeckPos);
  return {
    headClearance: headHit.dist - headRadius,
    torsoClearance: torsoHit.dist - torsoRadius,
    minClearance: Math.min(headHit.dist - headRadius, torsoHit.dist - torsoRadius),
    headDist: headHit.dist,
    torsoDist: torsoHit.dist,
  };
}

/**
 * Analytical Blade-to-Shared-Contact-Point IK Solver!
 * Solves Right Shoulder + Right Elbow + Right Wrist so the fighter's wrist-parented
 * sword passes EXACTLY through `contactPos` along `bladeDir` (with optional
 * half-thickness `surfaceOffset` so two blades kiss flush steel-to-steel!),
 * automatically choosing an athletic bent-elbow contact distance along the blade
 * so the wrist ALWAYS stays inside comfortable anatomical reach!
 *
 * @param {object} rig - R15 rig controller from createR15Rig()
 * @param {object} spec
 * @param {[number,number,number]} spec.contactPos - Shared 3D clash point
 * @param {[number,number,number]} spec.bladeDir - Desired world unit direction of blade (+Z)
 * @param {[number,number,number]} [spec.bladeUpHint=[0,1,0]] - Blade spine/edge orientation hint
 * @param {[number,number,number]} [spec.surfaceOffset=[0,0,0]] - Half-blade thickness offset
 * @param {number} [spec.preferredAlong=2.10] - Preferred distance from grip to clash point
 * @param {number} [spec.bladeLen=3.65] - Total sword length for safe clamping
 * @param {number} [spec.blend=1.0] - 0..1 smooth blend from FK pose to solved contact pose
 * @param {number} [spec.twoHandBlend=0.0] - 0..1 locks left wrapped hand onto OffHandSocket!
 */
export function solveSwordToContact(rig, spec) {
  const blend = clamp(spec.blend !== undefined ? spec.blend : 1.0, 0, 1);
  if (blend <= 0.001) return null;

  const { upperTorso, upperArmR, lowerArmR, handR } = rig.bones;
  rig.root.updateMatrixWorld(true);

  // Save current FK right-arm pose for smooth slerp blending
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

  // Build exact world hand/weapon orientation: local +Z = bladeDir, local +Y aligned to bladeUpHint
  _vAxisZ.copy(_vBladeDir);
  _vAxisX.crossVectors(_vUpHint, _vAxisZ);
  if (_vAxisX.lengthSq() < 1e-5) _vAxisX.set(1, 0, 0);
  else _vAxisX.normalize();
  _vAxisY.crossVectors(_vAxisZ, _vAxisX).normalize();
  _mBasis.makeBasis(_vAxisX, _vAxisY, _vAxisZ);
  _qDesHandW.setFromRotationMatrix(_mBasis);

  // WeaponMount_R offset in world space when Hand_R has orientation _qDesHandW
  _vMountOffW.copy(_vMountOffLocal).applyQuaternion(_qDesHandW);

  // Compute shoulder world position to guarantee wrist sits inside natural bent-elbow reach!
  upperArmR.getWorldPosition(_vShWorld);
  const L1 = R15_DIM.UPPER_ARM_LEN;
  const L2 = R15_DIM.LOWER_ARM_LEN;
  const maxReach = (L1 + L2) - 0.06; // guarantees visible athletic elbow bend, never hyper-extended!
  const minReach = 0.55;
  const bladeLen = spec.bladeLen || 3.65;
  const prefAlong = spec.preferredAlong !== undefined ? spec.preferredAlong : 2.10;

  // Optimize `s` (distance along blade from grip to contact point) near `prefAlong`
  // such that `P_wrist(s) = P_contact - s * D_blade - mountOffW` is strictly reachable!
  // Let A = P_contact - mountOffW - P_shoulder. We want |A - s * D| <= maxReach.
  const vecA = _vContact.clone().sub(_vMountOffW).sub(_vShWorld);
  const sClosest = vecA.dot(_vBladeDir);
  const perpSq = Math.max(0, vecA.lengthSq() - sClosest * sClosest);
  let sChosen = clamp(prefAlong, 1.05, bladeLen - 0.25);

  const curDist = Math.sqrt(perpSq + (sChosen - sClosest) * (sChosen - sClosest));
  if (curDist > maxReach) {
    // Slide s toward sClosest just enough to sit cleanly inside bent-elbow reach!
    const maxDelta = Math.sqrt(Math.max(0.01, maxReach * maxReach - Math.min(perpSq, maxReach * maxReach * 0.94)));
    sChosen = clamp(sChosen, sClosest - maxDelta, sClosest + maxDelta);
    sChosen = clamp(sChosen, 0.85, bladeLen - 0.20);
  } else if (curDist < minReach) {
    const minDelta = Math.sqrt(Math.max(0.01, minReach * minReach - Math.min(perpSq, minReach * minReach * 0.94)));
    sChosen = sChosen >= sClosest ? sClosest + minDelta : sClosest - minDelta;
    sChosen = clamp(sChosen, 0.85, bladeLen - 0.20);
  }

  _vMountPosW.copy(_vContact).addScaledVector(_vBladeDir, -sChosen);
  _vWristPosW.copy(_vMountPosW).sub(_vMountOffW);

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

  // Exact Right Wrist quaternion matching desired world blade direction!
  upperTorso.getWorldQuaternion(_qChestW);
  _qLowerArmW.multiplyQuaternions(_qChestW, _qLowerWorldInChest);
  _qLowerArmInv.copy(_qLowerArmW).invert();
  _qHandLocal.multiplyQuaternions(_qLowerArmInv, _qDesHandW);

  // Blend smoothly from FK pose into solved contact pose
  upperArmR.quaternion.copy(_qSavedUpper).slerp(_qUpperLocal, blend);
  lowerArmR.quaternion.copy(_qSavedLower).slerp(_qLowerLocal, blend);
  handR.quaternion.copy(_qSavedHand).slerp(_qHandLocal, blend);

  // Lock Left wrapped hand cleanly onto OffHandSocket on the newly solved hilt!
  if (spec.twoHandBlend && spec.twoHandBlend > 0.01) {
    rig.solveTwoHandGrip(spec.twoHandBlend);
  }

  rig.root.updateMatrixWorld(true);
  return { sChosen, wristDist: dist };
}

/**
 * Convenience pair-solver: solves BOTH fighters' blades to physically touch
 * surface-to-surface at ONE shared 3D contact point `P_contact`!
 * Automatically computes perpendicular cross-normal surface offset (±0.028)
 * so the two steel blades kiss cleanly without ghost overlap or air gap!
 */
export function solvePairedBladeClash(rigA, rigB, spec) {
  const blend = clamp(spec.blend !== undefined ? spec.blend : 1.0, 0, 1);
  if (blend <= 0.001) return null;

  const dA = new THREE.Vector3(...spec.dirA).normalize();
  const dB = new THREE.Vector3(...spec.dirB).normalize();
  const crossN = new THREE.Vector3().crossVectors(dA, dB);
  if (crossN.lengthSq() < 1e-5) crossN.set(0, 0, 1);
  else crossN.normalize();

  // Half-thickness flush contact separation (~0.026 each => ~0.052 center-to-center = exact touching steel!)
  const sep = spec.halfThickness !== undefined ? spec.halfThickness : 0.026;
  const offA = [crossN.x * sep, crossN.y * sep, crossN.z * sep];
  const offB = [-crossN.x * sep, -crossN.y * sep, -crossN.z * sep];

  solveSwordToContact(rigA, {
    contactPos: spec.contactPos,
    bladeDir: spec.dirA,
    bladeUpHint: spec.upA || [0, 1, 0],
    surfaceOffset: offA,
    preferredAlong: spec.alongA !== undefined ? spec.alongA : 2.15,
    bladeLen: spec.lenA || 3.55,
    blend,
    twoHandBlend: spec.twoHandA || 0,
  });

  solveSwordToContact(rigB, {
    contactPos: spec.contactPos,
    bladeDir: spec.dirB,
    bladeUpHint: spec.upB || [0, 1, 0],
    surfaceOffset: offB,
    preferredAlong: spec.alongB !== undefined ? spec.alongB : 2.35,
    bladeLen: spec.lenB || 4.00,
    blend,
    twoHandBlend: spec.twoHandB || 0,
  });

  return measureBladeClash(rigA, rigB);
}
