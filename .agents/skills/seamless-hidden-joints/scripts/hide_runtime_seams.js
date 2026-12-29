// ============================================================================
// Runtime Torso-Cut & Joint-Cut Hider for Three.js Articulated Characters
// ============================================================================
// Keeps horizontal torso splits and limb joint cuts hidden on legacy rigid v9
// GLBs (gary_v9, briggs_v9, pearl_v9, tom_v9) while preserving full 19-pivot
// acting, buttons, V-necks, medallions, epaulettes, scarves, and capes!
// ============================================================================
import * as THREE from 'three';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/**
 * Build a single continuous rounded-edge torso box geometry with UNBROKEN
 * top-to-bottom garment UVs (zero horizontal mid-torso seam or V-groove!).
 */
function createContinuousBeveledTorsoGeo(w, h, d, r = 0.14, segs = 3) {
  const geo = new THREE.BoxGeometry(w, h, d, segs * 2 + 2, segs * 4 + 4, segs * 2 + 2);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const hx = Math.max(0.01, w * 0.5 - r);
  const hy = Math.max(0.01, h * 0.5 - r);
  const hz = Math.max(0.01, d * 0.5 - r);
  const v = new THREE.Vector3();
  const c = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    c.set(clamp(v.x, -hx, hx), clamp(v.y, -hy, hy), clamp(v.z, -hz, hz));
    n.copy(v).sub(c);
    if (n.lengthSq() > 1e-10) {
      n.normalize();
      v.copy(c).addScaledVector(n, r);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    // Continuous body-space cylindrical-box UV so plaid/knit/fabric never cuts at the waist!
    const uCoord = Math.abs(n.z) >= Math.abs(n.x)
      ? 0.5 + (v.x / Math.max(0.01, w)) * 0.96
      : 0.5 + (v.z / Math.max(0.01, d)) * 0.96;
    const vCoord = 0.5 + (v.y / Math.max(0.01, h)) * 0.96;
    uv.setXY(i, clamp(uCoord, 0.01, 0.99), clamp(vCoord, 0.01, 0.99));
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Apply runtime torso-cut & joint-cut hiding onto a bound v9 articulated rig.
 *
 * Options:
 *   unifyTorsoShell     (default true)  — hides split LowerTorsoMesh/UpperTorsoMesh/SpineJoint
 *                                         and mounts 1 continuous seamless garment torso mesh!
 *   hideJointCapShadows (default true)  — disables castShadow on inner joint plugs & pelvis core
 *                                         so they never cast black seam lines onto clothing.
 *   recessBallCaps      (default 0.88)  — scales spherical plugs slightly inward so they never
 *                                         bulge past sleeves/pants when limbs are straight.
 *   bridgeLimbOverlap   (default 1.07)  — gently lengthens UpperArm/Forearm/Thigh/Shin meshes
 *                                         along local Y so opposing bevel edges tuck inside
 *                                         each other and hide the horizontal elbow/knee cut!
 */
export function applySeamlessJointHider(rig, opts = {}) {
  const {
    unifyTorsoShell = true,
    hideJointCapShadows = true,
    recessBallCaps = 0.88,
    bridgeLimbOverlap = 1.07,
  } = opts;

  const root = rig && rig.root ? rig.root : rig;
  const bones = rig && rig.bones ? rig.bones : {};
  const ctrl = {
    unifyTorsoShell: false,
    jointCaps: [],
    hiddenNodes: [],
    unifiedTorsoMesh: null,
  };
  if (!root) return ctrl;

  let upperTorsoMesh = null;
  let lowerTorsoMesh = null;
  let spineJointMesh = null;
  let pelvisGeoMesh = null;

  root.traverse((obj) => {
    if (!obj.isMesh) return;
    const nm = obj.name || '';

    if (/UpperTorsoMesh$/i.test(nm)) upperTorsoMesh = obj;
    else if (/LowerTorsoMesh$/i.test(nm)) lowerTorsoMesh = obj;
    else if (/SpineJoint$/i.test(nm)) spineJointMesh = obj;
    else if (/PelvisGeo$/i.test(nm)) pelvisGeoMesh = obj;

    // 1. Suppress dark shadow-acne rings & bulging spheres on all inner joint caps
    if (/(ShCap|ElCap|WrCap|HipCap|KnCap|AnkCap|SpineJoint|PelvisGeo)/i.test(nm)) {
      if (hideJointCapShadows) obj.castShadow = false;
      if (/(ShCap|ElCap|WrCap|HipCap|KnCap|AnkCap)/i.test(nm)) {
        obj.scale.setScalar(recessBallCaps);
        ctrl.jointCaps.push(obj);
      }
    }

    // 2. Tuck rigid two-piece limb bevels smoothly together along local Y to hide elbow/knee cuts
    if (bridgeLimbOverlap > 1.0 && /(UpperArm|Forearm|Thigh|Shin)_[LR]$/i.test(nm)) {
      obj.scale.y *= bridgeLimbOverlap;
    }
  });

  // 3. Replace split double-beveled LowerTorso + UpperTorso boxes with ONE continuous torso shell!
  //    Only unify when LowerTorso & UpperTorso share the same garment material (e.g. Gary cardigan,
  //    Briggs purple tunic); two-tone outfits with a natural waist garment line (Tom apron, Pearl skirt)
  //    still receive tight bevel-tuck overlap + castShadow suppression!
  const sameTorsoGarment = Boolean(
    upperTorsoMesh &&
    lowerTorsoMesh &&
    upperTorsoMesh.material === lowerTorsoMesh.material
  );

  if (unifyTorsoShell && sameTorsoGarment && bones.lowerTorso) {
    // Measure combined bounding box in lowerTorso local space
    root.updateMatrixWorld(true);
    const invLower = new THREE.Matrix4().copy(bones.lowerTorso.matrixWorld).invert();
    const box = new THREE.Box3();
    for (const part of [lowerTorsoMesh, upperTorsoMesh]) {
      part.geometry.computeBoundingBox();
      const b = part.geometry.boundingBox.clone();
      const m = new THREE.Matrix4().multiplyMatrices(invLower, part.matrixWorld);
      b.applyMatrix4(m);
      box.union(b);
    }
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const unifiedGeo = createContinuousBeveledTorsoGeo(
      Math.max(1.85, size.x),
      Math.max(1.96, size.y),
      Math.max(1.00, size.z),
      0.14,
      3,
    );
    const unifiedMat = upperTorsoMesh.material;
    const unifiedMesh = new THREE.Mesh(unifiedGeo, unifiedMat);
    unifiedMesh.name = `${root.name || 'Char'}_SeamlessTorsoShell`;
    unifiedMesh.position.copy(center);
    unifiedMesh.castShadow = upperTorsoMesh.castShadow;
    unifiedMesh.receiveShadow = upperTorsoMesh.receiveShadow;
    bones.lowerTorso.add(unifiedMesh);

    lowerTorsoMesh.visible = false;
    upperTorsoMesh.visible = false;
    if (spineJointMesh) spineJointMesh.visible = false;
    if (pelvisGeoMesh && hideJointCapShadows) pelvisGeoMesh.castShadow = false;

    ctrl.unifyTorsoShell = true;
    ctrl.unifiedTorsoMesh = unifiedMesh;
    ctrl.hiddenNodes.push(lowerTorsoMesh, upperTorsoMesh);
    if (spineJointMesh) ctrl.hiddenNodes.push(spineJointMesh);
  } else if (upperTorsoMesh && lowerTorsoMesh) {
    // Two-tone outfits (e.g., shirt + skirt/apron): extend lower/upper overlap slightly & kill inner seam shadow
    lowerTorsoMesh.scale.y *= 1.06;
    upperTorsoMesh.scale.y *= 1.05;
    if (spineJointMesh) {
      spineJointMesh.castShadow = false;
      spineJointMesh.visible = false;
    }
  }

  return ctrl;
}

/**
 * Call right AFTER applying any pose in renderFrame(t) so unified-shell torsos
 * keep zero relative UpperTorso split (transferring upperTorso bend smoothly onto
 * lowerTorso instead of shearing V-neck/buttons/arms away from the seamless shell!).
 */
export function enforceHiddenJointLimits(rig, seamCtrl) {
  if (!rig || !rig.bones || !seamCtrl) return;
  const b = rig.bones;
  if (seamCtrl.unifyTorsoShell && b.lowerTorso && b.upperTorso) {
    // Fold upperTorso rotation cleanly into lowerTorso so 100% of spine motion stays intact
    // with ZERO split seam between chest accessories, shoulders, head, and the seamless torso!
    b.lowerTorso.rotation.x += b.upperTorso.rotation.x;
    b.lowerTorso.rotation.y += b.upperTorso.rotation.y;
    b.lowerTorso.rotation.z += b.upperTorso.rotation.z;
    b.upperTorso.rotation.set(0, 0, 0);
  }
}
