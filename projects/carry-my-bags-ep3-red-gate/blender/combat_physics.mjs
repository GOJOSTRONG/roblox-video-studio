// ============================================================================
// Part 3 v2 Combat Physics, Anime Easing, Hitstop, R15 IK & Articulated Boss Rig
// ============================================================================
// Pure deterministic math for 60fps bit-identical 80-VM Blender Cycles rendering.
// Replaces inverted `smoothstep` impacts with:
//   - easeInCubic / easeInQuart accelerating strikes into impact
//   - 3-5 frame (60Hz) hard hitstop with micro-vibration
//   - easeOutBack overshoot/follow-through & immediate t=0 target recoil
//   - True gravity ballistics with floor bounce (y >= 0)
//   - 2-Bone R15 Leg IK + Arm IK + Articulated Bow V-String solver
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

/**
 * Warp local time `t` to insert an anime hitstop freeze right at `hitT` for `dur` seconds.
 * Returns { tEff, frozen, vib } where `vib` is crisp ±1 high-frequency micro-tremor during freeze.
 */
export function applyHitstop(t, hitT, dur = 0.067) {
  if (t < hitT) return { tEff: t, frozen: false, vib: 0 };
  if (t < hitT + dur) {
    const f = Math.floor((t - hitT) * 60);
    return { tEff: hitT, frozen: true, vib: (f % 2 === 0 ? 1 : -1) * (1 - (t - hitT) / dur) };
  }
  return { tEff: t - dur, frozen: false, vib: 0 };
}

/**
 * Real ballistic trajectory with gravity `g` and damped bounces on `floorY`.
 * Guaranteed `y >= floorY` on EVERY frame, max impulse velocity at `dt = 0`!
 */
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

/**
 * Orient any Object3D whose forward axis is `localAxis` (default +Z) toward a world direction `dir`,
 * strictly keeping local `+Y` upright relative to `worldUp` (kills the 90° rolled horizontal bow bug!).
 */
const _tmpDir = new T.Vector3();
const _tmpAxis = new T.Vector3();
const _orX = new T.Vector3();
const _orY = new T.Vector3();
const _orZ = new T.Vector3();
const _orM = new T.Matrix4();
const _worldUp = new T.Vector3(0, 1, 0);
export function alignAxisToDir(obj, dir, localAxis = V3(0, 0, 1)) {
  _tmpDir.copy(dir);
  if (_tmpDir.lengthSq() < 1e-8) return;
  _tmpDir.normalize();
  _tmpAxis.copy(localAxis).normalize();
  // When aligning local +Z (bow & arrows!), construct an explicit world-up-locked orthonormal basis!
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

/**
 * Analytical 2-Bone Arm IK for an R15 human rig (`side = 'L' | 'R'`).
 * Drives UpperArm + LowerArm so `WeaponMount_<side>` (or Hand) lands EXACTLY on `worldTarget`!
 */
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
  const L2 = 0.78 + 0.22; // elbow -> wrist -> palm grip center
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

/**
 * Helper: Natural grounded walk/sprint/stance pose using real 2-Bone R15 Leg IK!
 * Zero floating feet, zero underground sinking, organic counter-swinging arms & torso twist.
 */
export function poseR15Stride(rig, x, z, yaw, phase, opts = {}) {
  const {
    strideLen = 0.72,
    liftH = 0.28,
    crouch = 0.06,
    leanFwd = 0.14,
    armSwing = 0.65,
    hipBob = 0.08,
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
  rig.bones.upperTorso.rotation.set(leanFwd * 0.6, s * 0.22, -c * 0.04);
  rig.bones.head.rotation.set(-leanFwd * 0.45, -s * 0.06, 0);

  // Natural bent elbows during stride!
  rig.bones.upperArmL.rotation.set(-s * armSwing, 0, -0.14);
  rig.bones.lowerArmL.rotation.set(-0.42 - Math.max(0, s) * 0.45, 0, 0);
  rig.bones.upperArmR.rotation.set(s * armSwing, 0, 0.14);
  rig.bones.lowerArmR.rotation.set(-0.42 - Math.max(0, -s) * 0.45, 0, 0);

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

/**
 * Helper: True grounded bent-knee combat stance / crouch / one-knee kneel using R15 Leg IK!
 * GUARANTEES soles on `floorY = 0.0` (never drops `root.y` underground!).
 */
export function poseR15Stance(rig, x, z, yaw, opts = {}) {
  const {
    crouch = 0.18,
    stanceW = 0.56,
    footLOff = [0, 0.25],  // [sideExtra, fwd]
    footROff = [0, -0.25],
    torsoPitch = 0.18,
    torsoYaw = 0.0,
    torsoRoll = 0.0,
    headPitch = -0.10,
    headYaw = 0.0,
    floorY = 0.0,
  } = opts;

  rig.resetPose();
  rig.root.position.set(x, floorY, z);
  rig.root.rotation.set(0, yaw, 0);

  rig.bones.lowerTorso.position.y = rig.bindPelvisPos.y - crouch;
  rig.bones.lowerTorso.rotation.set(torsoPitch * 0.35, torsoYaw * 0.3, torsoRoll * 0.3);
  rig.bones.upperTorso.rotation.set(torsoPitch * 0.65, torsoYaw * 0.7, torsoRoll * 0.7);
  rig.bones.head.rotation.set(headPitch, headYaw, 0);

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
  rig.solveLegIK('L', footL, { floorY, footYaw: yaw - 0.12 });
  rig.solveLegIK('R', footR, { floorY, footYaw: yaw + 0.12 });
  rig.enforceFloorGuard(floorY);
}

/**
 * Helper: True R15 one-knee kneel (left boot planted flat, right knee bent down to stone!)
 * Used for Briggs's Sc 08C/D sword-crutch pressure & Sc 09E/10A struggle to stand up!
 */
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
  const u = clamp(standProgress); // 0 = deep one-knee kneel, 1 = nearly upright!

  rig.resetPose();
  rig.root.position.set(x + tremble, floorY, z);
  rig.root.rotation.set(0, yaw, tremble * 0.35);

  const pelvDrop = lerp(0.84, 0.24, u);
  rig.bones.lowerTorso.position.y = rig.bindPelvisPos.y - pelvDrop;
  rig.bones.lowerTorso.rotation.set(torsoPitch * 0.3, torsoYaw * 0.25, torsoRoll * 0.4);
  rig.bones.upperTorso.rotation.set(torsoPitch * 0.7, torsoYaw * 0.75, torsoRoll * 0.6);
  rig.bones.head.rotation.set(headPitch, headYaw, tremble * 0.5);

  const fwdX = Math.sin(yaw), fwdZ = Math.cos(yaw);
  const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);

  // Left foot planted forward supporting weight; right foot tucked behind so right knee bends cleanly!
  const footL = V3(x - rightX * 0.48 + fwdX * lerp(0.76, 0.36, u), floorY, z - rightZ * 0.48 + fwdZ * lerp(0.76, 0.36, u));
  const footR = V3(x + rightX * 0.44 - fwdX * lerp(0.88, 0.30, u), floorY + lerp(0.10, 0.0, u), z + rightZ * 0.44 - fwdZ * lerp(0.88, 0.30, u));

  rig.groundPelvisToFeet(footL, footR, floorY);
  rig.solveLegIK('L', footL, { floorY, footYaw: yaw - 0.10, kneeOut: 0.22 });
  rig.solveLegIK('R', footR, { floorY, footYaw: yaw + 0.08, footPitch: lerp(0.55, 0.05, u), kneeOut: 0.26 });
  rig.enforceFloorGuard(floorY);
}

/**
 * Helper: TRUE anime martial-arts low baseball slide under a horizontal boss sweep!
 * Physically drops pelvis to `y ~ 0.68m` (NEVER stands upright!), reclines torso `-48°`,
 * extends lead leg straight forward parallel to stone, tucks trailing knee under, and
 * skims left palm across the cobblestones while eyes lock straight onto the target!
 */
export function poseR15LowSlide(rig, x, z, yaw, slideBlend = 1.0, opts = {}) {
  const { floorY = 0.0 } = opts;
  const u = clamp(slideBlend);
  rig.resetPose();
  rig.root.position.set(x, floorY, z);
  rig.root.rotation.set(0, yaw, 0);

  // Drop pelvis genuinely low (from 2.04m standing -> 0.72m skimming stone!)
  rig.bones.lowerTorso.position.y = lerp(rig.bindPelvisPos.y - 0.26, 0.72, u);
  rig.bones.lowerTorso.rotation.set(lerp(0.18, -0.52, u), 0.18 * u, 0.12 * u);
  rig.bones.upperTorso.rotation.set(lerp(0.20, -0.34, u), -0.24 * u, -0.08 * u);
  rig.bones.head.rotation.set(lerp(-0.10, 0.76, u), 0.10 * u, 0);

  // Lead leg (Left) shoots straight forward parallel to cobblestones; trailing knee (Right) tucks cleanly under!
  rig.bones.upperLegL.rotation.set(lerp(-0.42, -1.05, u), 0.08 * u, -0.14 * u);
  rig.bones.lowerLegL.rotation.set(lerp(0.75, 0.14, u), 0, 0);
  rig.bones.footL.rotation.set(lerp(-0.25, 0.45, u), 0, 0);

  rig.bones.upperLegR.rotation.set(lerp(-0.35, -0.15, u), -0.22 * u, 0.58 * u);
  rig.bones.lowerLegR.rotation.set(lerp(0.68, 1.92, u), 0, 0);
  rig.bones.footR.rotation.set(0.32 * u, 0, 0);

  // Left arm stabilizes trailing low over stone; right arm coils golden Qi palm near hip ready to launch!
  rig.bones.upperArmL.rotation.set(lerp(-0.45, 0.52, u), 0, lerp(-0.20, -0.62, u));
  rig.bones.lowerArmL.rotation.set(lerp(-0.55, -0.32, u), 0, 0);
  rig.bones.upperArmR.rotation.set(lerp(-0.65, -0.95, u), -0.28 * u, 0.35 * u);
  rig.bones.lowerArmR.rotation.set(lerp(-0.55, -1.05, u), 0, 0);
  rig.root.updateMatrixWorld(true);
}

/**
 * Articulated V-Bowstring updater for `ranger_bow_v2.glb`!
 * Pulls `Bow_NockPoint` backward along bow local -Z by `drawDist` (0..0.85m),
 * flexes `Bow_LimbU`/`Bow_LimbD`, and stretches `Bow_StringUpper` & `Bow_StringLower`
 * strictly from each flexed limb tip to `Bow_NockPoint`!
 */
const _tipU = new T.Vector3();
const _tipD = new T.Vector3();
const _nockL = new T.Vector3();
const _segDir = new T.Vector3();
const _upY = new T.Vector3(0, 1, 0);

export function updateBowVString(bowRefs, drawU, showNockedArrow = true, vibratePhase = 0) {
  if (!bowRefs) return;
  const d = clamp(drawU);
  const vib = vibratePhase > 0 ? Math.sin(vibratePhase * 70) * 0.045 * Math.exp(-vibratePhase * 5.0) : 0;
  const pullZ = -0.30 - d * 0.78 + vib;

  // Flex upper & lower limbs realistically backward with draw tension!
  if (bowRefs.limbU) bowRefs.limbU.rotation.set(-d * 0.16 + vib * 0.12, 0, 0);
  if (bowRefs.limbD) bowRefs.limbD.rotation.set(d * 0.16 - vib * 0.12, 0, 0);

  // Compute exact flexed limb tip coords in bow root local space
  const flexY = 0.34 + 1.30 * Math.cos(d * 0.16) - 0.30 * Math.sin(d * 0.16);
  const flexZ = -0.30 * Math.cos(d * 0.16) - 1.30 * Math.sin(d * 0.16);
  _tipU.set(0, flexY, flexZ);
  _tipD.set(0, -flexY, flexZ);
  _nockL.set(0, 0.16, pullZ);

  if (bowRefs.nockPoint) bowRefs.nockPoint.position.copy(_nockL);
  if (bowRefs.nockedArrow) bowRefs.nockedArrow.visible = Boolean(showNockedArrow);

  if (bowRefs.strU) {
    bowRefs.strU.position.copy(_tipU);
    _segDir.subVectors(_nockL, _tipU);
    const lenU = Math.max(0.05, _segDir.length());
    bowRefs.strU.quaternion.setFromUnitVectors(_upY, _segDir.divideScalar(lenU));
    bowRefs.strU.scale.set(1, lenU, 1);
  }
  if (bowRefs.strD) {
    bowRefs.strD.position.copy(_tipD);
    _segDir.subVectors(_nockL, _tipD);
    const lenD = Math.max(0.05, _segDir.length());
    bowRefs.strD.quaternion.setFromUnitVectors(_upY, _segDir.divideScalar(lenD));
    bowRefs.strD.scale.set(1, lenD, 1);
  }
}

/**
 * Wrap the 215-node articulated `goblin_king_v2.glb` with clean bone references,
 * living idle breathing, heavy knee-bending steps, and 3-segment billowing cape physics!
 */
export function createGoblinKingRig(gltfScene) {
  const root = new T.Group();
  root.name = 'GoblinKing_RigRoot';
  root.add(gltfScene);

  const byName = {};
  gltfScene.traverse((o) => {
    if (o.name) byName[o.name] = o;
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
  });

  const cloakChains = [0, 1, 2, 3].map((i) => [
    byName[`GK_Cloak_${i}_J0`],
    byName[`GK_Cloak_${i}_J1`],
    byName[`GK_Cloak_${i}_J2`],
  ].filter(Boolean));

  const gk = {
    root,
    model: gltfScene,
    torso: byName.GoblinKing_Torso,
    head: byName.GoblinKing_Head,
    jaw: byName.GoblinKing_Jaw,
    crownPivot: byName.GoblinKing_CrownPivot,
    chestCore: byName.GoblinKing_ChestCore,
    chestCracks: byName.GoblinKing_ChestCracks,
    armL: byName.GoblinKing_Arm_L,
    elbowL: byName.GoblinKing_Elbow_L,
    handL: byName.GoblinKing_Hand_L,
    mountL: byName.GoblinKing_WeaponMount_L,
    armR: byName.GoblinKing_Arm_R,
    elbowR: byName.GoblinKing_Elbow_R,
    handR: byName.GoblinKing_Hand_R,
    mountR: byName.GoblinKing_WeaponMount_R,
    legL: byName.GoblinKing_Leg_L,
    kneeL: byName.GoblinKing_Knee_L,
    footL: byName.GoblinKing_Foot_L,
    legR: byName.GoblinKing_Leg_R,
    kneeR: byName.GoblinKing_Knee_R,
    footR: byName.GoblinKing_Foot_R,
    cloakChains,
    cleaver: null,

    attachCleaver(cleaverObj) {
      gk.cleaver = cleaverObj;
      cleaverObj.scale.set(1, 1, 1); // PERMANENT 1.0x SCALE LOCK (ZERO RUBBER-BANDING!)
      // Mount cleanly inside GK right gauntlet pointing along forward/up cleave axis
      cleaverObj.position.set(0.0, 0.0, 0.0);
      cleaverObj.rotation.set(Math.PI * 0.5, 0.0, 0.0);
      gk.mountR.add(cleaverObj);
    },

    reset(t = 0) {
      root.visible = true;
      root.position.set(0, 0, -5.5);
      root.rotation.set(0, 0, 0);
      root.scale.set(1, 1, 1);

      // Living heavy boss combat breathing (NEVER a dead statue!)
      const b = Math.sin(t * 2.1);
      const sway = Math.sin(t * 1.05);
      gk.torso.position.set(0, 4.60 + b * 0.09, 0);
      gk.torso.rotation.set(0.10 + b * 0.03, sway * 0.05, sway * 0.02);
      gk.head.rotation.set(-0.04 - b * 0.02, -sway * 0.06, 0);
      gk.jaw.rotation.set(0.10 + Math.max(0, b) * 0.08, 0, 0);

      gk.armL.rotation.set(-0.18 + b * 0.05, 0, -0.18 - b * 0.04);
      gk.elbowL.rotation.set(-0.42, 0, 0);
      gk.handL.rotation.set(0, 0, 0);

      gk.armR.rotation.set(-0.22 - b * 0.04, 0, 0.16 + b * 0.03);
      gk.elbowR.rotation.set(-0.48, 0, 0);
      gk.handR.rotation.set(0, 0, 0);

      gk.legL.rotation.set(-0.08, 0, -0.05);
      gk.kneeL.rotation.set(0.14, 0, 0);
      gk.footL.rotation.set(-0.06, 0, 0);

      gk.legR.rotation.set(0.06, 0, 0.05);
      gk.kneeR.rotation.set(0.10, 0, 0);
      gk.footR.rotation.set(-0.16, 0, 0);

      if (gk.crownPivot) gk.crownPivot.visible = true;
      if (gk.chestCore) { gk.chestCore.visible = true; gk.chestCore.scale.setScalar(1 + 0.06 * Math.sin(t * 5.2)); }
      if (gk.chestCracks) gk.chestCracks.visible = false;
      if (gk.cleaver) {
        if (gk.cleaver.parent !== gk.mountR) gk.mountR.add(gk.cleaver);
        gk.cleaver.visible = true;
        gk.cleaver.scale.set(1, 1, 1);
        gk.cleaver.position.set(0, 0, 0);
        gk.cleaver.rotation.set(Math.PI * 0.5, 0, 0);
      }
      gk.updateCloak(t, 1.0);
    },

    /** Heavy articulating stride so GK actually steps with knee bends (ZERO sliding statue!) */
    applyStride(phase, intensity = 1.0) {
      const s = Math.sin(phase) * intensity;
      const c = Math.cos(phase) * intensity;
      gk.torso.position.y = 4.60 - 0.22 * intensity + Math.abs(s) * 0.22;
      gk.torso.rotation.y += -s * 0.14;
      gk.torso.rotation.z += c * 0.05;
      gk.legL.rotation.x = -0.35 * s - 0.12 * intensity;
      gk.kneeL.rotation.x = Math.max(0.08, 0.52 * Math.max(0, c) + 0.18);
      gk.footL.rotation.x = -(gk.legL.rotation.x + gk.kneeL.rotation.x) * 0.7;
      gk.legR.rotation.x = 0.35 * s - 0.12 * intensity;
      gk.kneeR.rotation.x = Math.max(0.08, 0.52 * Math.max(0, -c) + 0.18);
      gk.footR.rotation.x = -(gk.legR.rotation.x + gk.kneeR.rotation.x) * 0.7;
    },

    /** 3-segment hinged cape wind & motion billow (exports cleanly to Blender Cycles!) */
    updateCloak(t, wind = 1.0) {
      for (let i = 0; i < cloakChains.length; i++) {
        const ch = cloakChains[i];
        const ph = t * 3.4 + i * 0.85;
        if (ch[0]) ch[0].rotation.set(0.16 * wind + 0.09 * wind * Math.sin(ph), 0, 0.04 * Math.cos(ph * 0.7));
        if (ch[1]) ch[1].rotation.set(0.14 * wind + 0.14 * wind * Math.sin(ph - 0.9), 0, 0.05 * Math.sin(ph * 0.8));
        if (ch[2]) ch[2].rotation.set(0.12 * wind + 0.20 * wind * Math.sin(ph - 1.8), 0, 0.06 * Math.cos(ph * 0.9));
      }
    },
  };

  return gk;
}

/**
 * Push a camera position cleanly outside all arena pillars so a stone pillar NEVER blocks the lens!
 */
export const IMPACT_PILLAR = Object.freeze({ x: -10.8, z: 10.6, r: 1.55 });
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
    // Check midpoint raycast occlusion between camera and target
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
