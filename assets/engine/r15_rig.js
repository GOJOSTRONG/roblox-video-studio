// ============================================================================
// R15 Articulated Rig + 2-Bone Analytical Leg IK + Wrist-Parented Weapons
// Pure stateless evaluation for bit-identical 20-VM split rendering.
// ============================================================================
import * as THREE from 'three';

export const R15_DIM = Object.freeze({
  PELVIS_Y: 2.04,
  WAIST_LOCAL_Y: 0.30,
  HIP_X: 0.48,
  HIP_LOCAL_Y: -0.04,
  THIGH_LEN: 0.92,     // L1: Hip -> Knee
  SHIN_LEN: 0.84,      // L2: Knee -> Ankle
  ANKLE_HEIGHT: 0.24,  // Ankle -> exact sole bottom (world Y=0.0000 at rest)
  UPPER_ARM_LEN: 0.86, // Shoulder -> Elbow
  LOWER_ARM_LEN: 0.78, // Elbow -> Wrist
});

const _vHipWorld = new THREE.Vector3();
const _vTargetAnkleWorld = new THREE.Vector3();
const _vTargetAnkleLocal = new THREE.Vector3();
const _vHipLocal = new THREE.Vector3();
const _vRel = new THREE.Vector3();
const _mPelvisInv = new THREE.Matrix4();
const _qPelvisWorld = new THREE.Quaternion();
const _qPelvisInv = new THREE.Quaternion();
const _qDesiredFootWorld = new THREE.Quaternion();
const _qShinWorld = new THREE.Quaternion();
const _qShinInv = new THREE.Quaternion();
const _qFootLocal = new THREE.Quaternion();
const _eulerTmp = new THREE.Euler(0, 0, 0, 'YXZ');
const _boxTmp = new THREE.Box3();
const _vKneePole = new THREE.Vector3();
const _vAxisX = new THREE.Vector3();
const _vAxisY = new THREE.Vector3();
const _vAxisZ = new THREE.Vector3();
const _vThighDir = new THREE.Vector3();
const _vShinDir = new THREE.Vector3();
const _vMid = new THREE.Vector3();
const _mBasis = new THREE.Matrix4();
const _qUpperLocal = new THREE.Quaternion();
const _qLowerWorldInPelvis = new THREE.Quaternion();
const _qUpperInv = new THREE.Quaternion();
const _qLowerLocal = new THREE.Quaternion();

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

/**
 * Find a child node by exact suffix match (e.g. "_UpperLeg_L").
 */
function findBone(root, suffix) {
  let found = null;
  root.traverse((obj) => {
    if (!found && obj.name && obj.name.endsWith(suffix)) {
      found = obj;
    }
  });
  return found;
}

/**
 * Create an R15 rig controller from a loaded GLTF scene built with
 * scripts/build_r15_characters_glb.py.
 */
export function createR15Rig(gltfScene, name = 'Fighter') {
  const root = new THREE.Group();
  root.name = `${name}_RigRoot`;
  root.add(gltfScene);

  gltfScene.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  const lowerTorso = findBone(gltfScene, '_LowerTorso');
  const upperTorso = findBone(gltfScene, '_UpperTorso');
  const neck = findBone(gltfScene, '_Neck');
  const head = findBone(gltfScene, '_Head');
  const headMesh = findBone(gltfScene, '_HeadMesh');

  const upperArmL = findBone(gltfScene, '_UpperArm_L');
  const lowerArmL = findBone(gltfScene, '_LowerArm_L');
  const handL = findBone(gltfScene, '_Hand_L');
  const weaponMountL = findBone(gltfScene, '_WeaponMount_L');

  const upperArmR = findBone(gltfScene, '_UpperArm_R');
  const lowerArmR = findBone(gltfScene, '_LowerArm_R');
  const handR = findBone(gltfScene, '_Hand_R');
  const weaponMountR = findBone(gltfScene, '_WeaponMount_R');

  const upperLegL = findBone(gltfScene, '_UpperLeg_L');
  const lowerLegL = findBone(gltfScene, '_LowerLeg_L');
  const footL = findBone(gltfScene, '_Foot_L');
  const soleL = findBone(gltfScene, '_SoleMesh_L');

  const upperLegR = findBone(gltfScene, '_UpperLeg_R');
  const lowerLegR = findBone(gltfScene, '_LowerLeg_R');
  const footR = findBone(gltfScene, '_Foot_R');
  const soleR = findBone(gltfScene, '_SoleMesh_R');

  const required = {
    lowerTorso, upperTorso, neck, head,
    upperArmL, lowerArmL, handL, weaponMountL,
    upperArmR, lowerArmR, handR, weaponMountR,
    upperLegL, lowerLegL, footL,
    upperLegR, lowerLegR, footR,
  };
  for (const [k, v] of Object.entries(required)) {
    if (!v) throw new Error(`[R15Rig:${name}] Missing required R15 bone: ${k}`);
  }

  // Record exact bind positions for deterministic per-frame reset
  const bindPelvisPos = lowerTorso.position.clone();
  const bindHipL = upperLegL.position.clone();
  const bindHipR = upperLegR.position.clone();

  const weapons = { L: null, R: null };

  const rig = {
    name,
    root,
    model: gltfScene,
    bones: {
      lowerTorso, upperTorso, neck, head, headMesh,
      upperArmL, lowerArmL, handL, weaponMountL,
      upperArmR, lowerArmR, handR, weaponMountR,
      upperLegL, lowerLegL, footL, soleL,
      upperLegR, lowerLegR, footR, soleR,
    },
    weapons,
    bindPelvisPos,

    /**
     * Truly parent a weapon Object3D onto the wrist's WeaponMount bone!
     * Weapon inherits full Shoulder -> Elbow -> Wrist rotation automatically.
     */
    attachWeapon(side, weaponObj, localPos = [0, 0, 0], localEuler = [0, 0, 0]) {
      const mount = side === 'L' ? weaponMountL : weaponMountR;
      weaponObj.position.set(localPos[0], localPos[1], localPos[2]);
      weaponObj.rotation.set(localEuler[0], localEuler[1], localEuler[2]);
      mount.add(weaponObj);
      weapons[side] = weaponObj;
      return weaponObj;
    },

    /**
     * Reset all 15+ bones to neutral rest pose BEFORE evaluating frame t.
     * Guarantees zero state leakage between frames or across VMs!
     */
    resetPose() {
      root.position.set(0, 0, 0);
      root.rotation.set(0, 0, 0);
      root.scale.set(1, 1, 1);

      lowerTorso.position.copy(bindPelvisPos);
      lowerTorso.rotation.set(0, 0, 0);
      lowerTorso.quaternion.identity();

      for (const b of [
        upperTorso, neck, head,
        upperArmL, lowerArmL, handL,
        upperArmR, lowerArmR, handR,
        upperLegL, lowerLegL, footL,
        upperLegR, lowerLegR, footR,
      ]) {
        b.rotation.set(0, 0, 0);
        b.quaternion.identity();
      }
      upperLegL.position.copy(bindHipL);
      upperLegR.position.copy(bindHipR);
    },

    /**
     * Apply direct FK Euler pose (radians) for upper body + optional legs.
     * Uses concise keys so combat poses are crisp & readable.
     */
    applyFK(pose) {
      if (!pose) return;
      const setR = (bone, arr) => {
        if (arr) bone.rotation.set(arr[0] || 0, arr[1] || 0, arr[2] || 0);
      };
      if (pose.pelvisOffset) {
        lowerTorso.position.set(
          bindPelvisPos.x + (pose.pelvisOffset[0] || 0),
          bindPelvisPos.y + (pose.pelvisOffset[1] || 0),
          bindPelvisPos.z + (pose.pelvisOffset[2] || 0),
        );
      }
      setR(lowerTorso, pose.pelvisRot);
      setR(upperTorso, pose.waistRot);
      setR(neck, pose.neckRot);
      setR(head, pose.headRot);

      setR(upperArmL, pose.upperArmL);
      setR(lowerArmL, pose.lowerArmL);
      setR(handL, pose.handL);

      setR(upperArmR, pose.upperArmR);
      setR(lowerArmR, pose.lowerArmR);
      setR(handR, pose.handR);

      // Optional direct leg FK (overridden cleanly whenever solveLegIK is called!)
      setR(upperLegL, pose.upperLegL);
      setR(lowerLegL, pose.lowerLegL);
      setR(footL, pose.footL);

      setR(upperLegR, pose.upperLegR);
      setR(lowerLegR, pose.lowerLegR);
      setR(footR, pose.footR);
    },

    /**
     * Guarantee both planted feet are strictly within 2-bone leg reach BEFORE
     * calling solveLegIK! If wide martial foot stance + pelvis height would exceed
     * (L1 + L2) and pull a sole off the floor, smoothly lowers LowerTorso.y just
     * enough so BOTH soles plant flat at exact floorY = 0.0000 with crisp knee bend.
     */
    groundPelvisToFeet(footLPos, footRPos, floorY = 0.0) {
      root.updateMatrixWorld(true);
      const maxReach = (R15_DIM.THIGH_LEN + R15_DIM.SHIN_LEN) * 0.978; // leaves natural athletic knee bend!
      const ankleH = R15_DIM.ANKLE_HEIGHT;
      let neededDrop = 0;

      for (const [side, fPos] of [['L', footLPos], ['R', footRPos]]) {
        if (!fPos) continue;
        // Only pull pelvis down for planted feet (near floorY)
        if (fPos.y > floorY + 0.08) continue;
        const upperLeg = side === 'L' ? upperLegL : upperLegR;
        upperLeg.getWorldPosition(_vHipWorld);
        const ax = fPos.x;
        const ay = Math.max(floorY, fPos.y) + ankleH;
        const az = fPos.z;
        const dx = ax - _vHipWorld.x;
        const dz = az - _vHipWorld.z;
        const horizSq = dx * dx + dz * dz;
        const maxVert = Math.sqrt(Math.max(0.04, maxReach * maxReach - Math.min(horizSq, maxReach * maxReach * 0.92)));
        const curVert = _vHipWorld.y - ay;
        if (curVert > maxVert) {
          neededDrop = Math.max(neededDrop, curVert - maxVert);
        }
      }

      if (neededDrop > 0) {
        lowerTorso.position.y -= neededDrop;
        root.updateMatrixWorld(true);
      }
    },

    /**
     * Analytical 2-Bone Leg IK Solver (Deterministic, Zero Iteration, Zero Floor Clip).
     * Plants the foot sole at world position (worldFootPos.x, max(floorY, worldFootPos.y), worldFootPos.z)
     * with exact knee bend direction along the character's forward knee pole vector,
     * and rotates the ankle so the sole stays 100% flat on floorY!
     *
     * @param {'L'|'R'} side
     * @param {THREE.Vector3|{x:number,y:number,z:number}} worldFootPos - Desired world sole center
     * @param {object} [opts]
     * @param {number} [opts.floorY=0.0] - Minimum floor height (strictly prevents clipping)
     * @param {number} [opts.footYaw] - World yaw of foot (defaults to character root yaw)
     * @param {number} [opts.footPitch=0] - Foot pitch in radians (0 = flat on floor)
     * @param {number} [opts.kneeOut=0.14] - Slight natural outward knee turn
     */
    solveLegIK(side, worldFootPos, opts = {}) {
      const floorY = opts.floorY !== undefined ? opts.floorY : 0.0;
      const footYaw = opts.footYaw !== undefined ? opts.footYaw : root.rotation.y;
      const footPitch = opts.footPitch || 0.0;
      const kneeOut = opts.kneeOut !== undefined ? opts.kneeOut : 0.14;

      const upperLeg = side === 'L' ? upperLegL : upperLegR;
      const lowerLeg = side === 'L' ? lowerLegL : lowerLegR;
      const foot = side === 'L' ? footL : footR;
      const sideSign = side === 'L' ? -1.0 : 1.0;

      const L1 = R15_DIM.THIGH_LEN;
      const L2 = R15_DIM.SHIN_LEN;
      const ankleH = R15_DIM.ANKLE_HEIGHT;

      // Update pelvis world matrix first so hip transform is exact
      root.updateMatrixWorld(true);

      // Desired ankle world pos: strictly above floorY + ankleH
      const clampedSoleY = Math.max(floorY, worldFootPos.y);
      // Account for sole toe/heel drop if foot is pitched so no corner dips under floorY
      const pitchLift = Math.abs(Math.sin(footPitch)) * 0.56;
      _vTargetAnkleWorld.set(worldFootPos.x, clampedSoleY + ankleH + pitchLift, worldFootPos.z);

      // Transform target ankle into LowerTorso (pelvis) local space
      _mPelvisInv.copy(lowerTorso.matrixWorld).invert();
      _vTargetAnkleLocal.copy(_vTargetAnkleWorld).applyMatrix4(_mPelvisInv);

      // Hip position in LowerTorso local space
      _vHipLocal.copy(upperLeg.position);
      _vRel.subVectors(_vTargetAnkleLocal, _vHipLocal);

      let dist = _vRel.length();
      const maxReach = (L1 + L2) - 0.004;
      const minReach = Math.abs(L1 - L2) + 0.08;
      if (dist < 1e-5) {
        _vRel.set(0, -minReach, 0);
        dist = minReach;
      }
      const dClamped = clamp(dist, minReach, maxReach);
      if (dist > maxReach) {
        _vRel.multiplyScalar(maxReach / dist);
      }

      // Law of Cosines: angle from hip->ankle vector to thigh direction
      const cosA = clamp((L1 * L1 + dClamped * dClamped - L2 * L2) / (2.0 * L1 * dClamped), -1.0, 1.0);
      const sinA = Math.sqrt(Math.max(0.0, 1.0 - cosA * cosA));

      // Knee pole vector in pelvis local space: forward (+Z) with slight athletic outward turn
      _vKneePole.set(sideSign * kneeOut, 0.12, 1.0).normalize();

      // Build orthonormal plane containing _vRel (downward bone axis) and knee pole (forward)
      const dirToAnkle = _vRel.clone().normalize();
      // Component of knee pole perpendicular to dirToAnkle
      const poleProj = _vKneePole.clone().addScaledVector(dirToAnkle, -_vKneePole.dot(dirToAnkle));
      if (poleProj.lengthSq() < 1e-6) {
        poleProj.set(0, 0, 1);
      } else {
        poleProj.normalize();
      }

      // Exact 3D knee position in pelvis local space:
      // Knee = Hip + dirToAnkle * (L1 * cosA) + poleProj * (L1 * sinA)
      _vThighDir.copy(dirToAnkle).multiplyScalar(cosA).addScaledVector(poleProj, sinA).normalize();
      _vMid.copy(_vHipLocal).addScaledVector(_vThighDir, L1);
      _vShinDir.subVectors(_vTargetAnkleLocal, _vMid);
      if (_vShinDir.lengthSq() < 1e-6) {
        _vShinDir.set(0, -1, 0);
      } else {
        _vShinDir.normalize();
      }

      // Build clean orthonormal bone frame where local -Y points along boneDir and local +Z faces knee pole!
      const setBoneFrame = (boneDir, fwdHint, outQuat) => {
        _vAxisY.copy(boneDir).negate().normalize(); // local +Y is opposite to hanging bone
        _vAxisX.crossVectors(_vAxisY, fwdHint);
        if (_vAxisX.lengthSq() < 1e-6) {
          _vAxisX.set(1, 0, 0);
        } else {
          _vAxisX.normalize();
        }
        _vAxisZ.crossVectors(_vAxisX, _vAxisY).normalize();
        _mBasis.makeBasis(_vAxisX, _vAxisY, _vAxisZ);
        outQuat.setFromRotationMatrix(_mBasis);
      };

      // UpperLeg local rotation inside LowerTorso
      setBoneFrame(_vThighDir, poleProj, _qUpperLocal);
      upperLeg.quaternion.copy(_qUpperLocal);

      // LowerLeg rotation relative to UpperLeg
      setBoneFrame(_vShinDir, poleProj, _qLowerWorldInPelvis);
      _qUpperInv.copy(_qUpperLocal).invert();
      _qLowerLocal.multiplyQuaternions(_qUpperInv, _qLowerWorldInPelvis);
      lowerLeg.quaternion.copy(_qLowerLocal);

      // Foot ankle stabilization: keep sole flat on floorY (or requested footPitch) in world space!
      lowerTorso.getWorldQuaternion(_qPelvisWorld);
      _qShinWorld.multiplyQuaternions(_qPelvisWorld, _qLowerWorldInPelvis);
      _qShinInv.copy(_qShinWorld).invert();

      _eulerTmp.set(footPitch, footYaw, 0, 'YXZ');
      _qDesiredFootWorld.setFromEuler(_eulerTmp);
      _qFootLocal.multiplyQuaternions(_qShinInv, _qDesiredFootWorld);
      foot.quaternion.copy(_qFootLocal);
    },

    /**
     * Clamp character root vertically ONLY if any sole vertex ever dipped below floorY
     * (guarantees 100% ZERO floor clipping even during extreme landings or aerial tilts!).
     * Returns exact measured soleMinY after safety clamp.
     */
    enforceFloorGuard(floorY = 0.0) {
      root.updateMatrixWorld(true);
      let minY = Infinity;
      for (const sole of [soleL, soleR]) {
        if (!sole) continue;
        _boxTmp.setFromObject(sole);
        if (_boxTmp.min.y < minY) minY = _boxTmp.min.y;
      }
      if (minY < floorY) {
        const lift = floorY - minY;
        root.position.y += lift;
        root.updateMatrixWorld(true);
        minY = floorY;
      }
      return minY;
    },

    /**
     * Measure exact world-space sole minimum Y and weapon tip world position for QA telemetry.
     */
    measureTelemetry() {
      root.updateMatrixWorld(true);
      const boxL = soleL ? new THREE.Box3().setFromObject(soleL) : null;
      const boxR = soleR ? new THREE.Box3().setFromObject(soleR) : null;
      const minYL = boxL ? boxL.min.y : Infinity;
      const minYR = boxR ? boxR.min.y : Infinity;
      const hipPos = new THREE.Vector3();
      lowerTorso.getWorldPosition(hipPos);
      const handRPos = new THREE.Vector3();
      weaponMountR.getWorldPosition(handRPos);
      let weaponTip = null;
      if (weapons.R) {
        const tipNode = findBone(weapons.R, '_TipSocket');
        if (tipNode) {
          weaponTip = new THREE.Vector3();
          tipNode.getWorldPosition(weaponTip);
        }
      }
      return {
        soleMinYL: minYL,
        soleMinYR: minYR,
        soleMinY: Math.min(minYL, minYR),
        pelvisY: hipPos.y,
        handRPos,
        weaponTip,
      };
    },
  };

  return rig;
}
