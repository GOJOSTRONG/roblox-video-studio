// ============================================================================
// R15 Articulated Rig + 2-Bone Leg IK + Two-Handed Hilt Arm IK + Spring Hair
// + Dynamic Expressions (Pure stateless evaluation for bit-identical 20-VM CI)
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
  GRIP_OFFSET_Y: 0.22, // Wrist -> wrapped fist grip hollow
});

const _vHipWorld = new THREE.Vector3();
const _vTargetAnkleWorld = new THREE.Vector3();
const _vTargetAnkleLocal = new THREE.Vector3();
const _vHipLocal = new THREE.Vector3();
const _vRel = new THREE.Vector3();
const _mPelvisInv = new THREE.Matrix4();
const _qPelvisWorld = new THREE.Quaternion();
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
const _qLowerWorldInParent = new THREE.Quaternion();
const _qUpperInv = new THREE.Quaternion();
const _qLowerLocal = new THREE.Quaternion();
const _vArmTargetW = new THREE.Vector3();
const _vArmTargetL = new THREE.Vector3();
const _vShLocal = new THREE.Vector3();
const _mChestInv = new THREE.Matrix4();
const _qSavedUpper = new THREE.Quaternion();
const _qSavedLower = new THREE.Quaternion();
const _qSavedHand = new THREE.Quaternion();
const _qWeaponW = new THREE.Quaternion();
const _qLowerArmW = new THREE.Quaternion();
const _qChestW = new THREE.Quaternion();

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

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
 * Discover all articulated multi-joint hair chains built with `_HairChain_<Tag>_J0/J1/J2`.
 */
function discoverHairChains(root) {
  const byTag = new Map();
  root.traverse((obj) => {
    if (!obj.name) return;
    const m = obj.name.match(/_HairChain_([A-Za-z0-9]+)_J([0-9]+)$/);
    if (!m) return;
    const tag = m[1];
    const idx = Number(m[2]);
    if (!byTag.has(tag)) byTag.set(tag, []);
    byTag.get(tag)[idx] = {
      node: obj,
      bindQuat: obj.quaternion.clone(),
      bindEuler: obj.rotation.clone(),
    };
  });
  const chains = [];
  for (const [tag, arr] of byTag.entries()) {
    const clean = arr.filter(Boolean);
    if (clean.length > 0) chains.push({ tag, joints: clean });
  }
  return chains;
}

/**
 * Composite a transparent expression PNG onto exact skin tone so UV (0.01,0.01)
 * on head sides/back always remains pure solid skin (never black!).
 */
function makeSkinFaceTexture(img, skinRgb) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = `rgb(${skinRgb[0]},${skinRgb[1]},${skinRgb[2]})`;
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(img, 0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function loadImage(url) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => res(im);
    im.onerror = (e) => rej(new Error(`Failed to load face decal: ${url}`));
    im.src = url;
  });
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

  const hairChains = discoverHairChains(gltfScene);
  const bindPelvisPos = lowerTorso.position.clone();
  const bindHipL = upperLegL.position.clone();
  const bindHipR = upperLegR.position.clone();

  const weapons = { L: null, R: null };
  const weaponSockets = { offHandR: null, tipR: null, midR: null };
  const faceTextures = new Map();
  let currentExpr = null;

  const setBoneFrame = (boneDir, fwdHint, outQuat) => {
    _vAxisY.copy(boneDir).negate().normalize();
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

  const rig = {
    name,
    root,
    model: gltfScene,
    hairChains,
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
     * Preload and skin-composite all expression decals (`neutral`, `blink`, `angry`, `strain`, `hit`).
     */
    async loadExpressions(urlMap, skinRgb) {
      const entries = Object.entries(urlMap);
      await Promise.all(entries.map(async ([expr, url]) => {
        const im = await loadImage(url);
        faceTextures.set(expr, makeSkinFaceTexture(im, skinRgb));
      }));
      if (faceTextures.has('neutral')) rig.setExpression('neutral');
    },

    /**
     * Switch HeadMesh front decal instantaneously (stateless & bit-identical across VMs!).
     */
    setExpression(expr) {
      if (!headMesh || !faceTextures.has(expr)) return;
      if (currentExpr === expr) return;
      const tex = faceTextures.get(expr);
      const mats = Array.isArray(headMesh.material) ? headMesh.material : [headMesh.material];
      for (const m of mats) {
        m.map = tex;
        m.needsUpdate = true;
      }
      currentExpr = expr;
    },

    /**
     * Truly parent a weapon Object3D onto the wrist's WeaponMount bone!
     */
    attachWeapon(side, weaponObj, localPos = [0, 0, 0], localEuler = [0, 0, 0]) {
      const mount = side === 'L' ? weaponMountL : weaponMountR;
      weaponObj.position.set(localPos[0], localPos[1], localPos[2]);
      weaponObj.rotation.set(localEuler[0], localEuler[1], localEuler[2]);
      mount.add(weaponObj);
      weapons[side] = weaponObj;
      if (side === 'R') {
        weaponSockets.offHandR = findBone(weaponObj, '_OffHandSocket');
        weaponSockets.tipR = findBone(weaponObj, '_TipSocket');
        weaponSockets.midR = findBone(weaponObj, '_MidSocket');
      }
      return weaponObj;
    },

    /**
     * Reset all 15+ body bones AND all multi-joint hair chains to exact bind pose
     * BEFORE evaluating frame t (guarantees zero state leakage across 20 VMs!).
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

      for (const ch of hairChains) {
        for (const j of ch.joints) {
          j.node.quaternion.copy(j.bindQuat);
        }
      }
    },

    /**
     * Apply direct FK Euler pose (radians).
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

      setR(upperLegL, pose.upperLegL);
      setR(lowerLegL, pose.lowerLegL);
      setR(footL, pose.footL);

      setR(upperLegR, pose.upperLegR);
      setR(lowerLegR, pose.lowerLegR);
      setR(footR, pose.footR);
    },

    /**
     * Apply deterministic spring angles (`[{ pitch, yaw, roll }, ...]`) to all
     * articulated 2-3 joint hair chains on this character.
     */
    applyHairSpring(jointAngles) {
      if (!jointAngles || hairChains.length === 0) return;
      for (let c = 0; c < hairChains.length; c++) {
        const ch = hairChains[c];
        // Slight deterministic per-lock phase spread for organic volume
        const sideSign = ch.tag.endsWith('L') ? -1 : (ch.tag.endsWith('R') ? 1 : 0);
        const isMainTail = ch.tag.includes('TailMain');
        const ampScale = isMainTail ? 1.15 : 0.95;

        for (let j = 0; j < ch.joints.length; j++) {
          const jInfo = ch.joints[j];
          const s = jointAngles[Math.min(j, jointAngles.length - 1)];
          const dx = (s.pitch || 0) * ampScale;
          const dy = ((s.yaw || 0) + sideSign * (s.spread || 0)) * ampScale;
          const dz = (s.roll || 0) * ampScale;
          jInfo.node.rotation.set(
            jInfo.bindEuler.x + dx,
            jInfo.bindEuler.y + dy,
            jInfo.bindEuler.z + dz,
          );
        }
      }
    },

    /**
     * Analytical 2-Bone Arm IK for Two-Handed Heavy Strikes!
     * Solves Left Shoulder + Left Elbow + Left Wrist so the Left wrapped hand's
     * grip hollow locks directly onto the Right sword's `_OffHandSocket`!
     *
     * @param {number} blend - 0..1 blend weight (1 = full two-handed hilt lock)
     */
    solveTwoHandGrip(blend = 1.0) {
      if (blend <= 0.001 || !weaponSockets.offHandR) return;
      const w = clamp(blend, 0, 1);

      root.updateMatrixWorld(true);

      // Save current FK left-arm pose for smooth slerp blending
      _qSavedUpper.copy(upperArmL.quaternion);
      _qSavedLower.copy(lowerArmL.quaternion);
      _qSavedHand.copy(handL.quaternion);

      // Target world position = OffHandSocket on extended sword hilt!
      weaponSockets.offHandR.getWorldPosition(_vArmTargetW);
      weapons.R.getWorldQuaternion(_qWeaponW);

      // Compute exact target WRIST position so the wrapped palm hollow (local [0, -0.22, +0.14])
      // lands directly around the hilt shaft at OffHandSocket!
      const wristOff = new THREE.Vector3(0, R15_DIM.GRIP_OFFSET_Y, -0.10).applyQuaternion(_qWeaponW);
      _vArmTargetW.add(wristOff);

      // Transform target wrist into UpperTorso local space
      _mChestInv.copy(upperTorso.matrixWorld).invert();
      _vArmTargetL.copy(_vArmTargetW).applyMatrix4(_mChestInv);

      // Shoulder position in UpperTorso local space
      _vShLocal.copy(upperArmL.position);
      _vRel.subVectors(_vArmTargetL, _vShLocal);

      const L1 = R15_DIM.UPPER_ARM_LEN;
      const L2 = R15_DIM.LOWER_ARM_LEN;
      let dist = _vRel.length();
      const maxReach = (L1 + L2) - 0.008;
      const minReach = Math.abs(L1 - L2) + 0.06;
      if (dist < 1e-5) {
        _vRel.set(0, -minReach, 0.1);
        dist = _vRel.length();
      }
      const dClamped = clamp(dist, minReach, maxReach);
      if (dist > maxReach) _vRel.multiplyScalar(maxReach / dist);

      const cosA = clamp((L1 * L1 + dClamped * dClamped - L2 * L2) / (2.0 * L1 * dClamped), -1.0, 1.0);
      const sinA = Math.sqrt(Math.max(0.0, 1.0 - cosA * cosA));

      // Natural martial left-elbow pole: outward-left (-X) and slightly down/back (-Y, -Z)
      const dirToTarget = _vRel.clone().normalize();
      _vKneePole.set(-0.85, -0.45, -0.35).normalize();
      const poleProj = _vKneePole.clone().addScaledVector(dirToTarget, -_vKneePole.dot(dirToTarget));
      if (poleProj.lengthSq() < 1e-6) poleProj.set(-1, 0, 0);
      else poleProj.normalize();

      _vThighDir.copy(dirToTarget).multiplyScalar(cosA).addScaledVector(poleProj, sinA).normalize();
      _vMid.copy(_vShLocal).addScaledVector(_vThighDir, L1);
      _vShinDir.subVectors(_vArmTargetL, _vMid);
      if (_vShinDir.lengthSq() < 1e-6) _vShinDir.set(0, -1, 0);
      else _vShinDir.normalize();

      // Forward hint opposite elbow pole so forearm curls cleanly inward toward chest/hilt
      const fwdHint = poleProj.clone().negate();
      setBoneFrame(_vThighDir, fwdHint, _qUpperLocal);
      setBoneFrame(_vShinDir, fwdHint, _qLowerWorldInParent);
      _qUpperInv.copy(_qUpperLocal).invert();
      _qLowerLocal.multiplyQuaternions(_qUpperInv, _qLowerWorldInParent);

      // Align left wrapped hand orientation smoothly with the hilt's world orientation!
      upperTorso.getWorldQuaternion(_qChestW);
      _qLowerArmW.multiplyQuaternions(_qChestW, _qLowerWorldInParent);
      _qShinInv.copy(_qLowerArmW).invert();
      _qFootLocal.multiplyQuaternions(_qShinInv, _qWeaponW);

      // Blend cleanly between FK and analytical two-hand hilt lock
      upperArmL.quaternion.copy(_qSavedUpper).slerp(_qUpperLocal, w);
      lowerArmL.quaternion.copy(_qSavedLower).slerp(_qLowerLocal, w);
      handL.quaternion.copy(_qSavedHand).slerp(_qFootLocal, w);
    },

    /**
     * Guarantee both planted feet are strictly within 2-bone leg reach BEFORE
     * calling solveLegIK so BOTH soles sit flat at exact floorY = 0.0000!
     */
    groundPelvisToFeet(footLPos, footRPos, floorY = 0.0) {
      root.updateMatrixWorld(true);
      const maxReach = (R15_DIM.THIGH_LEN + R15_DIM.SHIN_LEN) * 0.978;
      const ankleH = R15_DIM.ANKLE_HEIGHT;
      let neededDrop = 0;

      for (const [side, fPos] of [['L', footLPos], ['R', footRPos]]) {
        if (!fPos || fPos.y > floorY + 0.08) continue;
        const upperLeg = side === 'L' ? upperLegL : upperLegR;
        upperLeg.getWorldPosition(_vHipWorld);
        const ay = Math.max(floorY, fPos.y) + ankleH;
        const dx = fPos.x - _vHipWorld.x;
        const dz = fPos.z - _vHipWorld.z;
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
     * Analytical 2-Bone Leg IK Solver (Deterministic, Zero Floor Clip).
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

      root.updateMatrixWorld(true);

      const clampedSoleY = Math.max(floorY, worldFootPos.y);
      const pitchLift = Math.abs(Math.sin(footPitch)) * 0.56;
      _vTargetAnkleWorld.set(worldFootPos.x, clampedSoleY + ankleH + pitchLift, worldFootPos.z);

      _mPelvisInv.copy(lowerTorso.matrixWorld).invert();
      _vTargetAnkleLocal.copy(_vTargetAnkleWorld).applyMatrix4(_mPelvisInv);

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
      if (dist > maxReach) _vRel.multiplyScalar(maxReach / dist);

      const cosA = clamp((L1 * L1 + dClamped * dClamped - L2 * L2) / (2.0 * L1 * dClamped), -1.0, 1.0);
      const sinA = Math.sqrt(Math.max(0.0, 1.0 - cosA * cosA));

      _vKneePole.set(sideSign * kneeOut, 0.12, 1.0).normalize();
      const dirToAnkle = _vRel.clone().normalize();
      const poleProj = _vKneePole.clone().addScaledVector(dirToAnkle, -_vKneePole.dot(dirToAnkle));
      if (poleProj.lengthSq() < 1e-6) poleProj.set(0, 0, 1);
      else poleProj.normalize();

      _vThighDir.copy(dirToAnkle).multiplyScalar(cosA).addScaledVector(poleProj, sinA).normalize();
      _vMid.copy(_vHipLocal).addScaledVector(_vThighDir, L1);
      _vShinDir.subVectors(_vTargetAnkleLocal, _vMid);
      if (_vShinDir.lengthSq() < 1e-6) _vShinDir.set(0, -1, 0);
      else _vShinDir.normalize();

      setBoneFrame(_vThighDir, poleProj, _qUpperLocal);
      upperLeg.quaternion.copy(_qUpperLocal);

      setBoneFrame(_vShinDir, poleProj, _qLowerWorldInParent);
      _qUpperInv.copy(_qUpperLocal).invert();
      _qLowerLocal.multiplyQuaternions(_qUpperInv, _qLowerWorldInParent);
      lowerLeg.quaternion.copy(_qLowerLocal);

      lowerTorso.getWorldQuaternion(_qPelvisWorld);
      _qShinWorld.multiplyQuaternions(_qPelvisWorld, _qLowerWorldInParent);
      _qShinInv.copy(_qShinWorld).invert();

      _eulerTmp.set(footPitch, footYaw, 0, 'YXZ');
      _qDesiredFootWorld.setFromEuler(_eulerTmp);
      _qFootLocal.multiplyQuaternions(_qShinInv, _qDesiredFootWorld);
      foot.quaternion.copy(_qFootLocal);
    },

    enforceFloorGuard(floorY = 0.0) {
      root.updateMatrixWorld(true);
      let minY = Infinity;
      for (const sole of [soleL, soleR]) {
        if (!sole) continue;
        _boxTmp.setFromObject(sole);
        if (_boxTmp.min.y < minY) minY = _boxTmp.min.y;
      }
      if (minY < floorY) {
        root.position.y += (floorY - minY);
        root.updateMatrixWorld(true);
        minY = floorY;
      }
      return minY;
    },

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
      const handLPos = new THREE.Vector3();
      weaponMountL.getWorldPosition(handLPos);
      let weaponTip = null;
      if (weaponSockets.tipR) {
        weaponTip = new THREE.Vector3();
        weaponSockets.tipR.getWorldPosition(weaponTip);
      }
      let hairTip = null;
      if (hairChains.length > 0) {
        const lastJ = hairChains[0].joints[hairChains[0].joints.length - 1].node;
        hairTip = new THREE.Vector3();
        lastJ.getWorldPosition(hairTip);
      }
      return {
        soleMinYL: minYL,
        soleMinYR: minYR,
        soleMinY: Math.min(minYL, minYR),
        pelvisY: hipPos.y,
        handRPos,
        handLPos,
        weaponTip,
        hairTip,
      };
    },
  };

  return rig;
}
