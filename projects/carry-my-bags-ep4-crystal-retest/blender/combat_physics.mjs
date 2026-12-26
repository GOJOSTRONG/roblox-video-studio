// ============================================================================
// Episode 4 Combat Physics, Anime Easing, Hitstop, R15 IK & Cape Dynamics
// ============================================================================
// Pure deterministic 60fps math for bit-identical 80-VM Blender Cycles renders:
//   - easeInCubic / easeInQuart / easeOutBack anime punch curves
//   - 60Hz hard hitstop with crisp micro-vibration (`applyHitstop`)
//   - True gravity ballistics + damped floor bounce (`ballisticBounce`)
//   - World-up-locked `alignAxisToDir` (zero 90° rolled props/weapons!)
//   - 2-Bone R15 Arm IK + Stride / Stance / Kneel / Backflip / Skid poses
//   - Articulated 3-segment cape billowing for Vice-Master Kael
//   - Pillar/column camera clearance enforcement (`keepCameraClearOfPillars`)
// ============================================================================
import * as T from 'three';

export const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const clamp = (x, lo = 0, hi = 1) => (x < lo ? lo : x > hi ? hi : x);
export const lerp = (a, b, u) => a + (b - a) * u;
export const invLerp = (a, b, x) => clamp((x - a) / Math.max(1e-6, b - a));
export const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
export const easeInCubic = (u) => { u = clamp(u); return u * u * u; };
export const easeInQuart = (u) => { u = clamp(u); return u * u * u * u; };
export const easeOutCubic = (u) => { u = clamp(u); return 1 - (1 - u) ** 3; };
export const easeOutQuart = (u) => { u = clamp(u); return 1 - (1 - u) ** 4; };
export const easeOutBack = (u, s = 1.45) => {
  u = clamp(u) - 1;
  return 1 + (s + 1) * u * u * u + s * u * u;
};

export function applyHitstop(t, hitT, dur = 0.067) {
  if (t < hitT) return { tEff: t, frozen: false, vib: 0 };
  if (t < hitT + dur) {
    const f = Math.floor((t - hitT) * 60);
    return { tEff: hitT, frozen: true, vib: (f % 2 === 0 ? 1 : -1) * (1 - (t - hitT) / dur) };
  }
  return { tEff: t - dur, frozen: false, vib: 0 };
}

export function ballisticBounce(p0, v0, dt, floorY = 0.0, g = 24.0, restitution = 0.42, drag = 0.55) {
  if (dt <= 0) return { pos: p0.clone(), vel: v0.clone(), grounded: false, bounces: 0 };
  let x = p0.x, y = p0.y, z = p0.z;
  let vx = v0.x, vy = v0.y, vz = v0.z;
  const step = 1 / 120;
  let rem = dt;
  let bounces = 0;
  let grounded = false;
  while (rem > 1e-6) {
    const h = Math.min(step, rem);
    rem -= h;
    if (!grounded) {
      vy -= g * h;
      x += vx * h;
      y += vy * h;
      z += vz * h;
      if (y <= floorY) {
        y = floorY;
        if (Math.abs(vy) < 1.35 || bounces >= 3) {
          vy = 0;
          grounded = true;
        } else {
          vy = -vy * restitution;
          vx *= 0.72;
          vz *= 0.72;
          bounces++;
        }
      }
    } else {
      const f = Math.exp(-drag * 4.5 * h);
      vx *= f;
      vz *= f;
      x += vx * h;
      z += vz * h;
      y = floorY;
    }
  }
  return { pos: V3(x, y, z), vel: V3(vx, vy, vz), grounded, bounces };
}

const _tmpDir = new T.Vector3();
const _tmpAxis = new T.Vector3();
const _orX = new T.Vector3();
const _orY = new T.Vector3();
const _orZ = new T.Vector3();
const _orM = new T.Matrix4();
const _worldUp = new T.Vector3(0, 1, 0);

/** World-up-locked alignment (guarantees halberds, shields, tablets NEVER roll sideways!). */
export function alignAxisToDir(obj, dir, localAxis = V3(0, 0, 1)) {
  _tmpDir.copy(dir);
  if (_tmpDir.lengthSq() < 1e-8) return;
  _tmpDir.normalize();
  _tmpAxis.copy(localAxis).normalize();
  if (Math.abs(_tmpAxis.z - 1.0) < 1e-3 && Math.abs(_tmpAxis.x) < 1e-3 && Math.abs(_tmpAxis.y) < 1e-3) {
    _orZ.copy(_tmpDir);
    _orX.crossVectors(_worldUp, _orZ);
    if (_orX.lengthSq() < 1e-6) _orX.set(1, 0, 0);
    else _orX.normalize();
    _orY.crossVectors(_orZ, _orX).normalize();
    _orM.makeBasis(_orX, _orY, _orZ);
    obj.quaternion.setFromRotationMatrix(_orM);
    return;
  }
  obj.quaternion.setFromUnitVectors(_tmpAxis, _tmpDir);
}

const _mChestInv = new T.Matrix4();
const _vTgtL = new T.Vector3();
const _vShL = new T.Vector3();
const _vRel = new T.Vector3();
const _vPole = new T.Vector3();
const _vPoleProj = new T.Vector3();
const _vDir = new T.Vector3();
const _vUpperDir = new T.Vector3();
const _vElbow = new T.Vector3();
const _vLowerDir = new T.Vector3();
const _axX = new T.Vector3();
const _axY = new T.Vector3();
const _axZ = new T.Vector3();
const _mB = new T.Matrix4();
const _qU = new T.Quaternion();
const _qLW = new T.Quaternion();
const _qUInv = new T.Quaternion();

function setBoneFrame(boneDir, fwdHint, outQ) {
  _axY.copy(boneDir).negate().normalize();
  _axX.crossVectors(_axY, fwdHint);
  if (_axX.lengthSq() < 1e-6) _axX.set(1, 0, 0);
  else _axX.normalize();
  _axZ.crossVectors(_axX, _axY).normalize();
  _mB.makeBasis(_axX, _axY, _axZ);
  outQ.setFromRotationMatrix(_mB);
}

export function solveR15ArmIK(rig, side, worldTarget, poleLocal = null) {
  const b = rig.bones;
  const upper = side === 'L' ? b.upperArmL : b.upperArmR;
  const lower = side === 'L' ? b.lowerArmL : b.lowerArmR;
  const sideSign = side === 'L' ? -1 : 1;

  rig.root.updateMatrixWorld(true);
  _mChestInv.copy(b.upperTorso.matrixWorld).invert();
  _vTgtL.copy(worldTarget).applyMatrix4(_mChestInv);
  _vShL.copy(upper.position);
  _vRel.subVectors(_vTgtL, _vShL);

  const L1 = 0.86;
  const L2 = 0.78 + 0.22;
  const maxR = L1 + L2 - 0.01;
  const minR = Math.abs(L1 - L2) + 0.08;
  let dist = _vRel.length();
  if (dist < 1e-5) { _vRel.set(0, -minR, 0.2); dist = _vRel.length(); }
  const d = clamp(dist, minR, maxR);
  _vDir.copy(_vRel).divideScalar(dist);

  const cosA = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  if (poleLocal) _vPole.copy(poleLocal).normalize();
  else _vPole.set(sideSign * 0.75, -0.55, -0.45).normalize();

  _vPoleProj.copy(_vPole).addScaledVector(_vDir, -_vPole.dot(_vDir));
  if (_vPoleProj.lengthSq() < 1e-6) _vPoleProj.set(sideSign, -0.5, 0).normalize();
  else _vPoleProj.normalize();

  _vUpperDir.copy(_vDir).multiplyScalar(cosA).addScaledVector(_vPoleProj, sinA).normalize();
  _vElbow.copy(_vShL).addScaledVector(_vUpperDir, L1);
  _vLowerDir.subVectors(_vTgtL, _vElbow);
  if (_vLowerDir.lengthSq() < 1e-6) _vLowerDir.set(0, -1, 0);
  else _vLowerDir.normalize();

  const fwdHint = _vPoleProj.clone().negate();
  setBoneFrame(_vUpperDir, fwdHint, _qU);
  setBoneFrame(_vLowerDir, fwdHint, _qLW);
  _qUInv.copy(_qU).invert();
  upper.quaternion.copy(_qU);
  lower.quaternion.multiplyQuaternions(_qUInv, _qLW);
  rig.root.updateMatrixWorld(true);
}

export function poseR15Stride(rig, x, z, yaw, phase, opts = {}) {
  const {
    strideLen = 0.72,
    liftH = 0.28,
    crouch = 0.06,
    leanFwd = 0.12,
    armSwing = 0.62,
    hipBob = 0.07,
    stanceW = 0.44,
    floorY = 0.0,
  } = opts;

  rig.resetPose();
  rig.root.position.set(x, floorY, z);
  rig.root.rotation.set(0, yaw, 0);

  const s = Math.sin(phase);
  const c = Math.cos(phase);
  const bob = Math.abs(s) * hipBob;

  rig.bones.lowerTorso.position.y = rig.bindPelvisPos.y - crouch + bob;
  rig.bones.lowerTorso.rotation.set(leanFwd * 0.4, -s * 0.14, c * 0.04);
  rig.bones.upperTorso.rotation.set(leanFwd * 0.6, s * 0.20, -c * 0.04);
  rig.bones.head.rotation.set(-leanFwd * 0.45, -s * 0.05, 0);

  rig.bones.upperArmL.rotation.set(-s * armSwing, 0, -0.14);
  rig.bones.lowerArmL.rotation.set(-0.38 - Math.max(0, s) * 0.40, 0, 0);
  rig.bones.upperArmR.rotation.set(s * armSwing, 0, 0.14);
  rig.bones.lowerArmR.rotation.set(-0.38 - Math.max(0, -s) * 0.40, 0, 0);

  const fwdX = Math.sin(yaw), fwdZ = Math.cos(yaw);
  const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);

  const fLO = s * strideLen;
  const fLY = Math.max(0, c) * liftH;
  const fRO = -s * strideLen;
  const fRY = Math.max(0, -c) * liftH;

  const footL = V3(x - rightX * stanceW + fwdX * fLO, floorY + fLY, z - rightZ * stanceW + fwdZ * fLO);
  const footR = V3(x + rightX * stanceW + fwdX * fRO, floorY + fRY, z + rightZ * stanceW + fwdZ * fRO);

  rig.groundPelvisToFeet(footL, footR, floorY);
  rig.solveLegIK('L', footL, { floorY, footYaw: yaw, footPitch: fLY > 0.02 ? 0.18 : 0 });
  rig.solveLegIK('R', footR, { floorY, footYaw: yaw, footPitch: fRY > 0.02 ? 0.18 : 0 });
  rig.enforceFloorGuard(floorY);
}

export function poseR15Stance(rig, x, z, yaw, opts = {}) {
  const {
    crouch = 0.14,
    stanceW = 0.54,
    footLOff = [0, 0.22],
    footROff = [0, -0.22],
    torsoPitch = 0.12,
    torsoYaw = 0.0,
    torsoRoll = 0.0,
    headPitch = -0.06,
    headYaw = 0.0,
    floorY = 0.0,
    breath = 0.0,
  } = opts;

  rig.resetPose();
  rig.root.position.set(x, floorY, z);
  rig.root.rotation.set(0, yaw, 0);

  rig.bones.lowerTorso.position.y = rig.bindPelvisPos.y - crouch + breath * 0.025;
  rig.bones.lowerTorso.rotation.set(torsoPitch * 0.35, torsoYaw * 0.3, torsoRoll * 0.3);
  rig.bones.upperTorso.rotation.set(torsoPitch * 0.65 + breath * 0.02, torsoYaw * 0.7, torsoRoll * 0.7);
  rig.bones.head.rotation.set(headPitch - breath * 0.015, headYaw, 0);

  const fwdX = Math.sin(yaw), fwdZ = Math.cos(yaw);
  const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);

  const footL = V3(
    x + rightX * (-stanceW + footLOff[0]) + fwdX * footLOff[1],
    floorY,
    z + rightZ * (-stanceW + footLOff[0]) + fwdZ * footLOff[1],
  );
  const footR = V3(
    x + rightX * (stanceW + footROff[0]) + fwdX * footROff[1],
    floorY,
    z + rightZ * (stanceW + footROff[0]) + fwdZ * footROff[1],
  );

  rig.groundPelvisToFeet(footL, footR, floorY);
  rig.solveLegIK('L', footL, { floorY, footYaw: yaw - 0.10 });
  rig.solveLegIK('R', footR, { floorY, footYaw: yaw + 0.10 });
  rig.enforceFloorGuard(floorY);
}

export function poseR15Kneel(rig, x, z, yaw, standProgress = 0.0, opts = {}) {
  const {
    torsoPitch = 0.36,
    torsoYaw = 0.0,
    torsoRoll = 0.0,
    headPitch = 0.12,
    headYaw = 0.0,
    tremble = 0.0,
    floorY = 0.0,
  } = opts;
  const u = clamp(standProgress);

  rig.resetPose();
  rig.root.position.set(x + tremble, floorY, z);
  rig.root.rotation.set(0, yaw, tremble * 0.32);

  const pelvDrop = lerp(0.84, 0.20, u);
  rig.bones.lowerTorso.position.y = rig.bindPelvisPos.y - pelvDrop;
  rig.bones.lowerTorso.rotation.set(torsoPitch * 0.3, torsoYaw * 0.25, torsoRoll * 0.4);
  rig.bones.upperTorso.rotation.set(torsoPitch * 0.7, torsoYaw * 0.75, torsoRoll * 0.6);
  rig.bones.head.rotation.set(headPitch, headYaw, tremble * 0.45);

  const fwdX = Math.sin(yaw), fwdZ = Math.cos(yaw);
  const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);

  const footL = V3(x - rightX * 0.48 + fwdX * lerp(0.76, 0.34, u), floorY, z - rightZ * 0.48 + fwdZ * lerp(0.76, 0.34, u));
  const footR = V3(x + rightX * 0.44 - fwdX * lerp(0.88, 0.28, u), floorY + lerp(0.08, 0.0, u), z + rightZ * 0.44 - fwdZ * lerp(0.88, 0.28, u));

  rig.groundPelvisToFeet(footL, footR, floorY);
  rig.solveLegIK('L', footL, { floorY, footYaw: yaw - 0.10, kneeOut: 0.22 });
  rig.solveLegIK('R', footR, { floorY, footYaw: yaw + 0.08, footPitch: lerp(0.55, 0.05, u), kneeOut: 0.26 });
  rig.enforceFloorGuard(floorY);
}

/** Graceful airborne Mount Hua vault backflip over Kael's crown (Sc 10)! */
export function poseR15VaultFlip(rig, x, y, z, yaw, flipU) {
  const u = clamp(flipU);
  rig.resetPose();
  rig.root.position.set(x, Math.max(0.0, y), z);
  // Smooth full -2*PI backward tuck flip rotating around local X!
  const pitch = -u * Math.PI * 2.0;
  rig.root.rotation.set(pitch, yaw, 0);
  const tuck = Math.sin(u * Math.PI);
  rig.bones.lowerTorso.position.y = rig.bindPelvisPos.y;
  rig.bones.upperTorso.rotation.set(0.32 * tuck, 0, 0);
  rig.bones.head.rotation.set(0.24 * tuck, 0, 0);
  rig.bones.upperLegL.rotation.set(-1.25 * tuck - 0.25, 0, -0.14);
  rig.bones.lowerLegL.rotation.set(1.65 * tuck + 0.35, 0, 0);
  rig.bones.upperLegR.rotation.set(-1.10 * tuck - 0.18, 0, 0.14);
  rig.bones.lowerLegR.rotation.set(1.50 * tuck + 0.28, 0, 0);
  rig.bones.upperArmL.rotation.set(-0.95 * tuck - 0.4, 0, -0.65);
  rig.bones.lowerArmL.rotation.set(-0.65, 0, 0);
  rig.bones.upperArmR.rotation.set(-0.95 * tuck - 0.4, 0, 0.65);
  rig.bones.lowerArmR.rotation.set(-0.65, 0, 0);
  rig.root.updateMatrixWorld(true);
}

/** Dramatic knocked-back carpet tumble / skid pose for Briggs (Sc 06) and Kael (Sc 12)! */
export function poseR15SkidFall(rig, x, y, z, yaw, skidU, opts = {}) {
  const { floorY = 0.0, leanBack = -1.18, armFlail = 0.8 } = opts;
  const u = clamp(skidU);
  rig.resetPose();
  rig.root.position.set(x, Math.max(floorY, y), z);
  rig.root.rotation.set(0, yaw, 0);
  rig.bones.lowerTorso.position.y = lerp(rig.bindPelvisPos.y - 0.35, 0.72, u);
  rig.bones.lowerTorso.rotation.set(leanBack * u, 0.18 * (1 - u), 0.10 * Math.sin(u * 8));
  rig.bones.upperTorso.rotation.set(-0.22 * u, -0.15 * u, 0);
  rig.bones.head.rotation.set(0.62 * u, 0, 0);
  rig.bones.upperLegL.rotation.set(-0.92 * u, 0.12, -0.20);
  rig.bones.lowerLegL.rotation.set(0.32 * u, 0, 0);
  rig.bones.upperLegR.rotation.set(-0.62 * u, -0.14, 0.24);
  rig.bones.lowerLegR.rotation.set(0.95 * u, 0, 0);
  rig.bones.upperArmL.rotation.set(-0.85 * armFlail, 0, -0.78);
  rig.bones.lowerArmL.rotation.set(-0.48, 0, 0);
  rig.bones.upperArmR.rotation.set(-0.55 * armFlail, 0, 0.72);
  rig.bones.lowerArmR.rotation.set(-0.62, 0, 0);
  rig.root.updateMatrixWorld(true);
}

/** 3-segment hinged cape animation helper for Vice-Master Kael! */
export function collectKaelCapeChains(kaelRoot) {
  const byName = {};
  kaelRoot.traverse((o) => { if (o.name) byName[o.name] = o; });
  return [0, 1, 2].map((i) => [
    byName[`Kael_Cape_${i}_J0`],
    byName[`Kael_Cape_${i}_J1`],
    byName[`Kael_Cape_${i}_J2`],
  ].filter(Boolean));
}

export function animateKaelCape(chains, t, wind = 1.0, surge = 0.0) {
  for (let i = 0; i < chains.length; i++) {
    const ch = chains[i];
    const ph = t * 4.2 + i * 0.9;
    if (ch[0]) ch[0].rotation.set(0.18 * wind + 0.35 * surge + 0.10 * wind * Math.sin(ph), 0, 0.04 * Math.cos(ph * 0.7));
    if (ch[1]) ch[1].rotation.set(0.14 * wind + 0.28 * surge + 0.15 * wind * Math.sin(ph - 0.8), 0, 0.05 * Math.sin(ph * 0.8));
    if (ch[2]) ch[2].rotation.set(0.12 * wind + 0.22 * surge + 0.20 * wind * Math.sin(ph - 1.6), 0, 0.06 * Math.cos(ph * 0.9));
  }
}

export function keepCameraClearOfPillars(camPos, targetPos, pillars) {
  const seg = new T.Vector2(targetPos.x - camPos.x, targetPos.z - camPos.z);
  const segLenSq = Math.max(1e-5, seg.lengthSq());
  for (const p of pillars) {
    const dx = camPos.x - p.x;
    const dz = camPos.z - p.z;
    const d = Math.hypot(dx, dz);
    const minCamR = p.r + 0.95;
    if (d < minCamR) {
      const s = minCamR / Math.max(0.01, d);
      camPos.x = p.x + dx * s;
      camPos.z = p.z + dz * s;
    }
    const tProj = clamp(((p.x - camPos.x) * seg.x + (p.z - camPos.z) * seg.y) / segLenSq, 0.05, 0.92);
    const cx = camPos.x + seg.x * tProj;
    const cz = camPos.z + seg.y * tProj;
    const distToRay = Math.hypot(p.x - cx, p.z - cz);
    if (distToRay < p.r + 0.55) {
      const sideX = -seg.y / Math.sqrt(segLenSq);
      const sideZ = seg.x / Math.sqrt(segLenSq);
      const sign = ((cx - p.x) * sideX + (cz - p.z) * sideZ) >= 0 ? 1 : -1;
      const push = (p.r + 0.75) - distToRay;
      camPos.x += sideX * sign * push * 1.4;
      camPos.z += sideZ * sign * push * 1.4;
    }
  }
}
