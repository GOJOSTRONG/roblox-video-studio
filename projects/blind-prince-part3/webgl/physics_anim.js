// EXACT GLB-CALIBRATED ZERO-FLOATING MERGED CHARACTER RIG + AUTHENTIC NARUTO KAWARIMI LOG JUTSU VFX!
// Calibrated directly to raw vertex bounds of gary_v3, alchemist_zara_v3, briggs_v3 & baker_tom_v3:
//   - HeadMesh:  X: -0.69..+0.69 | Y: +0.02..+1.34 | Z: -0.65..+0.65
//   - TorsoMesh: X: -1.00..+1.00 | Y:  0.00..+2.00 | Z: -0.52..+0.52
//   - Hand_L/R:  pos=[0, -1.43, 0] -> exact merged palm grip = [0, -1.43, +0.06]
//   - Shoe sole: bottom sits at local Y = +0.11 -> subtracted automatically for 100% flush ground contact!

import * as THREE from 'three';
import { clamp, lerp, deg, ease, breathe, hash01 } from './anim_engine.js';

const FOOT_SOLE_LOCAL_Y = 0.11;

// =============================================================================
// 1. NEWTONIAN BALLISTIC PHYSICS, HIT-STOP & CAMERA TRAUMA SHAKE
// =============================================================================

export function solveBallisticVelocity(p0, p1, flightDur, g = 24.0) {
  const T = Math.max(0.05, flightDur);
  return [(p1[0] - p0[0]) / T, (p1[1] - p0[1] + 0.5 * g * T * T) / T, (p1[2] - p0[2]) / T];
}

export function evalBallisticBounce({
  p0, v0, dt, g = 26.0, floorY = 0.18, restitution = 0.40, friction = 0.60,
  rot0 = [0, 0, 0], omega = [0, 0, 0], maxBounces = 4,
}) {
  if (dt <= 0) return { pos: [...p0], vel: [...v0], rot: [...rot0], bounces: 0, settled: false };
  let [x, y, z] = p0, [vx, vy, vz] = v0, [rx, ry, rz] = rot0, [ox, oy, oz] = omega;
  let rem = dt, bounces = 0, settled = false;
  for (let iter = 0; iter <= maxBounces && rem > 1e-5; iter++) {
    const dy = Math.max(0, y - floorY);
    const tHit = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * dy))) / g;
    if (rem < tHit || iter === maxBounces) {
      x += vx * rem; y = Math.max(floorY, y + vy * rem - 0.5 * g * rem * rem); z += vz * rem;
      vy -= g * rem; rx += ox * rem; ry += oy * rem; rz += oz * rem;
      if (y <= floorY + 0.002 && Math.abs(vy) < 0.8) { y = floorY; vy = 0; settled = true; }
      rem = 0; break;
    }
    x += vx * tHit; y = floorY; z += vz * tHit;
    rx += ox * tHit; ry += oy * tHit; rz += oz * tHit;
    const vyImp = vy - g * tHit; rem -= tHit; bounces++;
    const nextVy = -vyImp * restitution;
    vx *= friction; vz *= friction; ox *= 0.48; oy *= 0.65; oz *= 0.48;
    if (nextVy < 1.1) {
      const dec = 9.0, spd = Math.hypot(vx, vz);
      const tStop = spd > 1e-4 ? Math.min(rem, spd / dec) : 0;
      if (spd > 1e-4) {
        const avg = Math.max(0, spd - 0.5 * dec * tStop);
        x += (vx / spd) * avg * tStop; z += (vz / spd) * avg * tStop;
      }
      vx = vy = vz = 0; y = floorY; settled = true; rem = 0; break;
    }
    vy = nextVy;
  }
  return { pos: [x, y, z], vel: [vx, vy, vz], rot: [rx, ry, rz], bounces, settled };
}

export function evalHitStop(t, impacts) {
  let shift = 0;
  for (const imp of impacts) {
    const start = imp.t, dur = imp.dur || 0.09;
    if (t >= start && t < start + dur) return { simT: start - shift, freeze: 1.0 - (t - start) / dur, activeId: imp.id };
    if (t >= start + dur) shift += dur * 0.30;
  }
  return { simT: t, freeze: 0, activeId: null };
}

export function evalCameraShake(t, shocks) {
  let sx = 0, sy = 0, sr = 0;
  for (let i = 0; i < shocks.length; i++) {
    const sh = shocks[i], dt = t - sh.t, dec = sh.decay || 0.42;
    if (dt < 0 || dt > dec) continue;
    const a = sh.amp * Math.pow(1 - dt / dec, 2);
    sx += Math.sin(dt * 73 + i * 2.1) * a;
    sy += Math.cos(dt * 89 + i * 1.7) * a * 0.85;
    sr += Math.sin(dt * 61 + i * 3.3) * a * 0.06;
  }
  return { sx, sy, sr };
}

// =============================================================================
// 2. EXACT ZERO-FLOATING GROUNDED BIPEDAL CHARACTER RIG
// =============================================================================

export function createGroundedRig(glbScene, faceMap, baseScale = 0.56, opts = {}) {
  const root = new THREE.Group();
  root.scale.setScalar(baseScale);
  root.add(glbScene);

  const find = (re) => {
    let hit = null;
    glbScene.traverse((o) => { if (!hit && re.test(o.name)) hit = o; });
    return hit;
  };
  const torso = find(/_v3_Torso$/i) || find(/Torso$/);
  const head = find(/_v3_Head$/i) || find(/Head$/);
  const armL = find(/_v3_Arm_L$/i) || find(/Arm_L$/);
  const armR = find(/_v3_Arm_R$/i) || find(/Arm_R$/);
  const legL = find(/_v3_Leg_L$/i) || find(/Leg_L$/);
  const legR = find(/_v3_Leg_R$/i) || find(/Leg_R$/);
  const headMesh = find(/_v3_HeadMesh$/i) || find(/HeadMesh$/);

  // EXACT PALM CENTER SOCKETS (verified from Hand_L/R local pos [0, -1.43, 0] -> ZERO floating weapon gap!)
  const handSocketR = new THREE.Group();
  handSocketR.position.set(0, -1.43, 0.06);
  if (armR) armR.add(handSocketR);

  const handSocketL = new THREE.Group();
  handSocketL.position.set(0, -1.43, 0.06);
  if (armL) armL.add(handSocketL);

  // EXACT SKULL TOP CROWN SOCKET (verified from HeadMesh max.y = 1.34 -> embeds -0.04 flush at y=1.30!)
  const crownSocket = new THREE.Group();
  crownSocket.position.set(0, 1.30, 0.0);
  if (head) head.add(crownSocket);

  glbScene.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    if (opts.hidePattern && opts.hidePattern.test(o.name)) o.visible = false;
    if (opts.recolorTorso && /TorsoMesh|Sleeve|Pants|Apron/i.test(o.name)) {
      o.material = o.material.clone();
      o.material.map = null; o.material.normalMap = null; o.material.roughnessMap = null;
      o.material.color.set(opts.recolorTorso);
      o.material.roughness = 0.78;
    }
    if (opts.royalGown && /TorsoMesh|Sleeve|Pants|Robe/i.test(o.name)) {
      o.material = o.material.clone();
      o.material.map = null; o.material.normalMap = null; o.material.roughnessMap = null;
      o.material.color.set(opts.royalGown);
      o.material.roughness = 0.62;
    }
  });

  const skinColor = opts.skinColor || '#f7cfa8';
  let faceMat = null;
  if (headMesh && faceMap) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false;
    faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.02 });
    const mats = Array.isArray(headMesh.material) ? headMesh.material.slice() : [headMesh.material];
    mats[mats.length - 1] = faceMat;
    headMesh.material = mats.length === 1 ? faceMat : mats;
    faceMat.userData = { canvas: c, ctx: g, tex, current: '' };
  }

  function setFace(expr) {
    if (!faceMat || !faceMap) return;
    const img = faceMap[expr] || Object.values(faceMap)[0];
    if (!img || faceMat.userData.current === expr) return;
    const { ctx, tex } = faceMat.userData;
    ctx.fillStyle = skinColor; ctx.fillRect(0, 0, 512, 512);
    ctx.drawImage(img, 0, 0, 512, 512);
    tex.needsUpdate = true;
    faceMat.userData.current = expr;
  }

  const baseTorsoY = torso ? torso.position.y : 2.0;
  const baseLegLY = legL ? legL.position.y : 2.0;
  const baseLegRY = legR ? legR.position.y : 2.0;

  function pose(t, cfg = {}) {
    const {
      x = 0, y = 0, z = 0, yaw = 0, pitch = 0,
      lean = 0, roll = 0, twist = 0, crouch = 0, kneel = 0,
      walkDist = null, strideAmp = 0.72,
      aLx = 0, aLz = 0, aRx = 0, aRz = 0,
      lLx = null, lRx = null,
      headX = 0, headY = 0, headZ = 0,
      seed = 0,
    } = cfg;

    let strideL = lLx ?? 0, strideR = lRx ?? 0, walkBob = 0, walkTwist = 0, armSwingL = 0, armSwingR = 0;
    if (walkDist !== null) {
      const ph = walkDist * 2.55;
      const s = Math.sin(ph);
      strideL = lLx ?? (s * strideAmp); strideR = lRx ?? (-s * strideAmp);
      walkBob = Math.abs(Math.sin(ph)) * 0.12 * Math.min(1, strideAmp / 0.6);
      walkTwist = -s * 0.14; armSwingL = -s * strideAmp * 0.62; armSwingR = s * strideAmp * 0.62;
    }

    const br = breathe(t, 2.3 + (seed % 3) * 0.3, 0.026, seed);
    const dropY = crouch * 1.10 + kneel * 0.94;
    // EXACT FOOT-SOLE GROUND LOCK: subtracts FOOT_SOLE_LOCAL_Y so shoes sit 100% flush on floorY!
    root.position.set(x, y + walkBob - (FOOT_SOLE_LOCAL_Y + dropY) * baseScale, z);
    root.rotation.set(pitch, yaw, roll);

    if (torso) {
      torso.position.y = baseTorsoY + br;
      torso.rotation.set(lean + crouch * 0.34 + kneel * 0.16, twist + walkTwist, 0);
    }
    if (head) head.rotation.set(headX - crouch * 0.14 + br * 0.32, headY - (twist + walkTwist) * 0.42, headZ);
    if (armL) armL.rotation.set(aLx + armSwingL - br * 0.45, 0, aLz + 0.06 + crouch * 0.12);
    if (armR) armR.rotation.set(aRx + armSwingR + br * 0.45, 0, aRz - 0.06 - crouch * 0.12);
    if (legL) { legL.position.y = baseLegLY + dropY * 0.25; legL.rotation.set(strideL + crouch * 0.55 + kneel * 1.18, 0, crouch * 0.08); }
    if (legR) { legR.position.y = baseLegRY + dropY * 0.25; legR.rotation.set(strideR - crouch * 0.48 - kneel * 0.72, 0, -crouch * 0.08); }
  }

  return { root, torso, head, armL, armR, legL, legR, handSocketR, handSocketL, crownSocket, pose, setFace, baseScale };
}

// =============================================================================
// 3. ZERO-GAP GLB-MERGED SCULPTED 3D HAIR (EXACT FIT TO HeadMesh X:±0.69 Y:0.02..1.34 Z:±0.65!)
// =============================================================================

function buildSculptedLock(pts, w0, w1, thickRatio, mat, segs = 10) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const geo = new THREE.TubeGeometry(curve, segs, 1.0, 6, false);
  const pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const u = clamp(Math.floor(i / 7) / segs);
    const c = curve.getPointAt(u);
    const taper = Math.pow(1 - u, 0.85) * (0.85 + Math.sin(u * Math.PI) * 0.32);
    const rad = lerp(w0, w1, u) * taper + w1 * (1 - taper * 0.2);
    v.fromBufferAttribute(pos, i).sub(c);
    v.x *= rad; v.y *= rad; v.z *= rad * thickRatio;
    v.add(c); pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; return m;
}

/** Exact head-hugging inner scalp cap strictly BEHIND z=+0.60 forehead plane — ZERO dark forehead bleed! */
function buildMergedSkullCap(mat) {
  const g = new THREE.Group();
  const topCap = new THREE.Mesh(new THREE.SphereGeometry(0.73, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.48), mat);
  topCap.position.set(0, 1.04, -0.10);
  topCap.scale.set(0.96, 0.56, 0.94);
  topCap.castShadow = true; g.add(topCap);

  const rearCap = new THREE.Mesh(new THREE.SphereGeometry(0.73, 16, 12, Math.PI * 0.76, Math.PI * 1.48, Math.PI * 0.16, Math.PI * 0.66), mat);
  rearCap.position.set(0, 0.72, -0.10);
  rearCap.scale.set(0.97, 1.02, 1.00);
  rearCap.castShadow = true; g.add(rearCap);
  return g;
}

export function upgradeStepmomQueen3D(rig) {
  if (!rig || !rig.head) return { updateHair() {} };
  rig.head.traverse((o) => {
    if (o.isMesh && /Wiz|Hair|Hat|Cap|Brim|Band|Cone/i.test(o.name)) o.visible = false;
  });
  if (rig.torso) {
    rig.torso.traverse((o) => {
      if (o.isMesh && /Crystal|Gem|Amulet|Pendant|Brooch|Badge|Diamond/i.test(o.name)) o.visible = false;
    });
  }

  const hairGrp = new THREE.Group();
  rig.head.add(hairGrp);

  const hairBase = new THREE.MeshStandardMaterial({ color: '#3b2044', roughness: 0.62, metalness: 0.04 });
  const hairMid  = new THREE.MeshStandardMaterial({ color: '#5c3368', roughness: 0.56, metalness: 0.06 });
  const goldMat  = new THREE.MeshStandardMaterial({ color: '#f8c83c', roughness: 0.22, metalness: 0.86 });
  const rubyMat  = new THREE.MeshStandardMaterial({ color: '#e01846', roughness: 0.20, metalness: 0.25, emissive: '#62081e', emissiveIntensity: 0.45 });

  hairGrp.add(buildMergedSkullCap(hairBase));

  // 9 Layered Royal Fringe Locks rooted INSIDE skull (z=0.16..0.28) sweeping snugly at z=0.68..0.73!
  const bangs = [
    [[0.30, 1.34, 0.22], [0.04, 1.24, 0.68], [-0.24, 0.96, 0.72]],
    [[0.18, 1.34, 0.24], [-0.14, 1.20, 0.70], [-0.46, 0.90, 0.71]],
    [[0.02, 1.32, 0.26], [-0.36, 1.14, 0.70], [-0.62, 0.80, 0.67]],
    [[-0.22, 1.28, 0.22], [-0.56, 1.06, 0.66], [-0.72, 0.68, 0.56]],
    [[0.32, 1.34, 0.22], [0.54, 1.18, 0.68], [0.68, 0.88, 0.65]],
    [[0.44, 1.28, 0.20], [0.64, 1.06, 0.64], [0.73, 0.66, 0.54]],
    [[0.12, 1.36, 0.18], [-0.08, 1.28, 0.64], [-0.32, 1.08, 0.72]],
    [[0.38, 1.34, 0.18], [0.58, 1.22, 0.62], [0.70, 0.96, 0.64]],
    [[-0.08, 1.36, 0.18], [-0.30, 1.26, 0.64], [-0.54, 1.02, 0.70]],
  ];
  bangs.forEach((pts, i) => {
    hairGrp.add(buildSculptedLock(pts, 0.18, 0.03, 0.60, i % 2 === 0 ? hairBase : hairMid, 10));
  });

  // Flush cheek & shoulder framing royal waves anchored right into head sides (x = ±0.66 -> ZERO gap!)
  const wavePivots = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group();
    piv.position.set(s * 0.66, 1.04, 0.02);
    piv.add(buildSculptedLock([[0, 0.08, 0.16], [s * 0.14, -0.40, 0.18], [s * 0.10, -0.92, 0.10], [s * 0.18, -1.46, -0.04]], 0.19, 0.04, 0.74, hairBase, 12));
    piv.add(buildSculptedLock([[0, 0.02, -0.10], [s * 0.16, -0.48, -0.12], [s * 0.12, -1.12, -0.16], [s * 0.20, -1.72, -0.20]], 0.21, 0.05, 0.78, hairMid, 12));
    piv.add(buildSculptedLock([[0, -0.04, -0.34], [s * 0.12, -0.58, -0.40], [s * 0.08, -1.30, -0.38]], 0.19, 0.06, 0.80, hairBase, 10));
    hairGrp.add(piv); wavePivots.push({ piv, side: s });
  }
  for (let i = -2; i <= 2; i++) {
    hairGrp.add(buildSculptedLock([[i * 0.25, 1.12, -0.60], [i * 0.28, 0.30, -0.72], [i * 0.24, -0.66, -0.68]], 0.21, 0.07, 0.78, i % 2 === 0 ? hairBase : hairMid, 10));
  }

  // High Chignon Bun & 5-Point Golden Queen Crown EMBEDDED cleanly at y=1.30 (ZERO floating gap!)
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.40, 14, 12), hairMid);
  bun.position.set(0, 1.48, -0.34); bun.scale.set(1.08, 0.88, 0.92); bun.castShadow = true; hairGrp.add(bun);
  const bunRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.05, 8, 18), goldMat);
  bunRing.position.set(0, 1.35, -0.34); bunRing.rotation.x = Math.PI / 2; hairGrp.add(bunRing);

  const crown = new THREE.Group();
  crown.position.set(0, 1.29, 0.08);
  const cBase = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.54, 0.22, 16, 1, true), goldMat);
  cBase.position.y = 0.11; crown.add(cBase);
  for (let i = -2; i <= 2; i++) {
    const ang = i * deg(30);
    const h = i === 0 ? 0.44 : (Math.abs(i) === 1 ? 0.30 : 0.22);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.095, h, 4), goldMat);
    sp.position.set(Math.sin(ang) * 0.48, 0.20 + h / 2, Math.cos(ang) * 0.48);
    sp.rotation.y = ang; crown.add(sp);
  }
  const ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.10, 0), rubyMat);
  ruby.position.set(0, 0.22, 0.54); crown.add(ruby);
  hairGrp.add(crown);

  // Flush Merged Cape (z = -0.47 embedded into Torso z=-0.52) + Flush Queen Brooch (z = +0.49)!
  if (rig.torso) {
    const cape = new THREE.Mesh(new THREE.BoxGeometry(1.76, 2.72, 0.16), new THREE.MeshStandardMaterial({ color: '#4c1028', roughness: 0.78 }));
    cape.position.set(0, 0.58, -0.49); cape.rotation.x = deg(7); cape.castShadow = true; rig.torso.add(cape);
    const collar = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.34, 0.96), new THREE.MeshStandardMaterial({ color: '#3b0c20', roughness: 0.72 }));
    collar.position.set(0, 1.84, -0.04); rig.torso.add(collar);
    const broochRim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.14), goldMat);
    broochRim.position.set(0, 1.24, 0.49); broochRim.rotation.z = Math.PI / 4; rig.torso.add(broochRim);
    const broochGem = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.30, 0.18), rubyMat);
    broochGem.position.set(0, 1.24, 0.50); broochGem.rotation.z = Math.PI / 4; rig.torso.add(broochGem);
  }

  return {
    updateHair(t, swayAmt = 0.05) {
      for (const wp of wavePivots) wp.piv.rotation.z = Math.sin(t * 3.0 + wp.side) * swayAmt;
    },
  };
}

export function upgradeBriggsHair3D(rig) {
  if (!rig || !rig.head) return;
  rig.root.traverse((o) => {
    if (o.isMesh && /Bang|Cap|SpikeTop|Shears/i.test(o.name)) o.visible = false;
  });

  const hairGrp = new THREE.Group();
  rig.head.add(hairGrp);

  const hairDark = new THREE.MeshStandardMaterial({ color: '#2b3248', roughness: 0.58, metalness: 0.05 });
  const hairHi   = new THREE.MeshStandardMaterial({ color: '#47557a', roughness: 0.52, metalness: 0.07 });

  hairGrp.add(buildMergedSkullCap(hairDark));

  // 8 Snug GLB-Matched Front Swoop Bangs (embedded at z=0.14..0.24, hugging forehead at z=0.68..0.74!)
  const frontLocks = [
    [[-0.22, 1.36, 0.20], [0.06, 1.22, 0.68], [0.36, 0.92, 0.72]],
    [[-0.06, 1.38, 0.22], [0.26, 1.20, 0.70], [0.54, 0.88, 0.70]],
    [[0.16, 1.34, 0.22], [0.46, 1.14, 0.68], [0.68, 0.80, 0.64]],
    [[-0.32, 1.34, 0.20], [-0.48, 1.18, 0.68], [-0.64, 0.86, 0.66]],
    [[-0.42, 1.30, 0.18], [-0.62, 1.08, 0.64], [-0.72, 0.72, 0.54]],
    [[-0.02, 1.36, 0.26], [-0.18, 1.20, 0.70], [-0.30, 0.94, 0.72]],
    [[0.30, 1.30, 0.18], [0.58, 1.08, 0.64], [0.72, 0.70, 0.54]],
    [[-0.12, 1.38, 0.22], [0.04, 1.24, 0.70], [0.14, 0.96, 0.72]],
  ];
  frontLocks.forEach((pts, i) => {
    hairGrp.add(buildSculptedLock(pts, 0.18, 0.03, 0.62, i % 2 === 0 ? hairDark : hairHi, 10));
  });

  // 7 Swept Crown & Back Locks embedded snugly on skull!
  const crownLocks = [
    [[-0.04, 1.34, 0.14], [0.04, 1.56, -0.14], [0.08, 1.58, -0.52]],
    [[-0.26, 1.32, 0.12], [-0.38, 1.52, -0.16], [-0.46, 1.50, -0.52]],
    [[0.26, 1.32, 0.12], [0.38, 1.52, -0.16], [0.46, 1.50, -0.52]],
    [[-0.48, 1.24, 0.06], [-0.64, 1.34, -0.22], [-0.70, 1.22, -0.54]],
    [[0.48, 1.24, 0.06], [0.64, 1.34, -0.22], [0.70, 1.22, -0.54]],
    [[-0.20, 1.12, -0.56], [-0.26, 0.76, -0.74], [-0.28, 0.42, -0.78]],
    [[0.20, 1.12, -0.56], [0.26, 0.76, -0.74], [0.28, 0.42, -0.78]],
  ];
  crownLocks.forEach((pts, i) => {
    hairGrp.add(buildSculptedLock(pts, 0.21, 0.04, 0.70, i % 2 === 0 ? hairHi : hairDark, 9));
  });

  for (const s of [-1, 1]) {
    hairGrp.add(buildSculptedLock([[s * 0.67, 0.98, 0.16], [s * 0.70, 0.64, 0.22], [s * 0.66, 0.36, 0.24]], 0.13, 0.03, 0.60, hairDark, 7));
  }

  if (rig.torso) {
    const cape = new THREE.Mesh(new THREE.BoxGeometry(1.68, 2.30, 0.16), new THREE.MeshStandardMaterial({ color: '#7a1c2e', roughness: 0.75 }));
    cape.position.set(0, 0.64, -0.49); cape.rotation.x = deg(7); cape.castShadow = true; rig.torso.add(cape);
  }
}

export function upgradeValleyTom3D(rig) {
  if (!rig || !rig.head) return;
  rig.root.traverse((o) => {
    if (o.isMesh && /Chef|Bowtie|HairBack/i.test(o.name)) o.visible = false;
  });

  const hairGrp = new THREE.Group();
  rig.head.add(hairGrp);

  const hairBrown = new THREE.MeshStandardMaterial({ color: '#614f42', roughness: 0.74, metalness: 0.02 });
  const hairGray  = new THREE.MeshStandardMaterial({ color: '#9c938a', roughness: 0.72, metalness: 0.02 });

  hairGrp.add(buildMergedSkullCap(hairBrown));

  const tomLocks = [
    [[-0.38, 1.32, 0.22], [-0.48, 1.18, 0.68], [-0.56, 0.92, 0.68]],
    [[-0.12, 1.34, 0.24], [-0.16, 1.20, 0.70], [-0.22, 0.96, 0.70]],
    [[0.14, 1.34, 0.24], [0.24, 1.20, 0.70], [0.34, 0.94, 0.68]],
    [[0.38, 1.30, 0.20], [0.56, 1.12, 0.66], [0.66, 0.84, 0.62]],
    [[-0.48, 1.06, -0.58], [-0.52, 0.62, -0.74], [-0.48, 0.28, -0.72]],
    [[0.0, 1.10, -0.60], [0.0, 0.60, -0.76], [0.0, 0.26, -0.74]],
    [[0.48, 1.06, -0.58], [0.52, 0.62, -0.74], [0.48, 0.28, -0.72]],
  ];
  tomLocks.forEach((pts, i) => {
    hairGrp.add(buildSculptedLock(pts, 0.19, 0.04, 0.68, i % 3 === 1 ? hairGray : hairBrown, 8));
  });

  if (rig.torso) {
    const cloak = new THREE.Mesh(new THREE.BoxGeometry(1.86, 2.44, 0.18), new THREE.MeshStandardMaterial({ color: '#3b4d38', roughness: 0.86 }));
    cloak.position.set(0, 0.60, -0.49); cloak.rotation.x = deg(6); cloak.castShadow = true; rig.torso.add(cloak);
    const mantle = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.42, 1.14), new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.80 }));
    mantle.position.set(0, 1.84, -0.02); mantle.castShadow = true; rig.torso.add(mantle);
  }
}

// =============================================================================
// 4. STORY PROPS (Authentic Naruto Substitution Log, Royal Dagger, Greatsword, Crown, Ice Capture Blocks!)
// =============================================================================

function bakeLogBarkTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#5c3b20'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 110; i++) {
    const x = hash01(i * 17) * 512;
    const w = 6 + hash01(i * 11) * 18;
    g.fillStyle = i % 3 === 0 ? '#3e2512' : (i % 3 === 1 ? '#754e2c' : '#4a2e18');
    g.fillRect(x, 0, w, 512);
  }
  // Horizontal bark cracks & wood knots
  g.strokeStyle = '#2c180a'; g.lineWidth = 4;
  for (let i = 0; i < 24; i++) {
    const x = hash01(i * 23) * 480, y = hash01(i * 31) * 480;
    g.beginPath(); g.ellipse(x, y, 10 + hash01(i * 5) * 14, 24 + hash01(i * 7) * 26, 0, 0, Math.PI * 2); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function bakeLogGrowthRingsTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  // Iconic light-cream anime wood cross-section with concentric growth rings!
  g.fillStyle = '#f2d9ad'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#b07e4a';
  for (let r = 16; r <= 114; r += 16) {
    g.lineWidth = r % 32 === 0 ? 5 : 3;
    g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.stroke();
  }
  // Outer dark bark ring rim + radial dry-wood crack
  g.strokeStyle = '#4e3018'; g.lineWidth = 14;
  g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = '#6c4624'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(128, 128); g.lineTo(222, 168); g.stroke();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Authentic Naruto Kawarimi no Jutsu Wooden Log (gnarled bark + cream growth rings + diagonal green leaf sprout + red shinobi cord!) */
export function buildSubstitutionLog3D() {
  const grp = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ map: bakeLogBarkTex(), roughness: 0.88 });
  const ringsMat = new THREE.MeshStandardMaterial({ map: bakeLogGrowthRingsTex(), roughness: 0.78 });

  // Chunky upright log resting flush on y=0 (height 1.48 -> center y=0.74!)
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 1.48, 18), [barkMat, ringsMat, ringsMat]);
  trunk.position.y = 0.74; trunk.castShadow = true; trunk.receiveShadow = true; grp.add(trunk);

  // Classic Naruto red-hemp shinobi waist band tied cleanly around the log!
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.468, 0.478, 0.16, 18), new THREE.MeshStandardMaterial({ color: '#c42e38', roughness: 0.72 }));
  cord.position.y = 0.76; grp.add(cord);

  // Iconic diagonal woody sprout twig + twin crisp vibrant emerald leaves jutting from upper right knot!
  const twigGrp = new THREE.Group();
  twigGrp.position.set(0.38, 1.12, 0.14);
  twigGrp.rotation.z = deg(-42);
  const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.56, 7), barkMat);
  twig.position.y = 0.24; twigGrp.add(twig);
  const leafMat = new THREE.MeshStandardMaterial({ color: '#46c854', roughness: 0.52, side: THREE.DoubleSide });
  for (const [lx, ly, rz] of [[-0.14, 0.42, deg(38)], [0.16, 0.52, deg(-36)]]) {
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), leafMat);
    lf.scale.set(1.35, 0.28, 0.72); lf.position.set(lx, ly, 0); lf.rotation.z = rz;
    twigGrp.add(lf);
  }
  grp.add(twigGrp);

  // Secondary cut side stub on left side for unmistakable silhouette!
  const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.34, 10), [barkMat, ringsMat, ringsMat]);
  stub.position.set(-0.44, 0.44, -0.08); stub.rotation.z = deg(64); grp.add(stub);

  // Exact merged socket where Stepmother's silver dagger embeds 35% deep into the wood!
  const daggerSocket = new THREE.Group();
  daggerSocket.position.set(0.0, 1.02, 0.40);
  daggerSocket.rotation.set(deg(-74), 0, deg(8));
  grp.add(daggerSocket);

  return { root: grp, daggerSocket };
}

/** Concealed Royal Silver Dagger (origin at palm grip y=0 -> passes solidly through hand!) */
export function buildRoyalDagger3D(scale = 1.0) {
  const grp = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: '#e6eef8', roughness: 0.14, metalness: 0.92, emissive: '#385278', emissiveIntensity: 0.18 });
  const gold  = new THREE.MeshStandardMaterial({ color: '#f2c034', roughness: 0.24, metalness: 0.88 });
  const grip  = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.44, 8), new THREE.MeshStandardMaterial({ color: '#3b1024', roughness: 0.7 }));
  grip.position.y = 0.0; grp.add(grip);
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), gold); pommel.position.y = -0.25; grp.add(pommel);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.11), gold); guard.position.y = 0.24; grp.add(guard);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.88, 0.045), steel); blade.position.y = 0.70; blade.castShadow = true; grp.add(blade);
  const tip   = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.30, 4), steel); tip.position.y = 1.28; tip.rotation.y = Math.PI / 4; grp.add(tip);
  grp.scale.setScalar(scale);
  return grp;
}

/** Briggs's Royal Greatsword (origin at palm grip y=0 -> passes solidly through hand!) */
export function buildRoyalGreatsword3D(scale = 1.0) {
  const grp = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: '#dce6f2', roughness: 0.18, metalness: 0.90 });
  const gold  = new THREE.MeshStandardMaterial({ color: '#f6c438', roughness: 0.24, metalness: 0.86 });
  const grip  = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.56, 8), new THREE.MeshStandardMaterial({ color: '#3a1a46', roughness: 0.65 }));
  grip.position.y = 0.0; grp.add(grip);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.14), gold); guard.position.y = 0.32; grp.add(guard);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.05, 0.06), steel); blade.position.y = 1.38; blade.castShadow = true; grp.add(blade);
  const tip   = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.38, 4), steel); tip.position.y = 2.58; tip.rotation.y = Math.PI / 4; grp.add(tip);
  grp.scale.setScalar(scale);
  return grp;
}

/** King Sterling's Golden Crown (sized cleanly to merge directly onto Gary's Head top y=1.30!) */
export function buildRoyalCrown3D(scale = 1.0) {
  const grp = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: '#ffd038', roughness: 0.20, metalness: 0.88, emissive: '#583804', emissiveIntensity: 0.25 });
  const ruby = new THREE.MeshStandardMaterial({ color: '#e61c42', roughness: 0.18, emissive: '#62081c', emissiveIntensity: 0.42 });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.26, 18), gold);
  band.position.y = 0.13; grp.add(band);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const h = i % 2 === 0 ? 0.38 : 0.24;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.12, h, 4), gold);
    sp.position.set(Math.sin(a) * 0.54, 0.26 + h * 0.5, Math.cos(a) * 0.54);
    grp.add(sp);
  }
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), ruby);
  gem.position.set(0, 0.18, 0.62); grp.add(gem);
  grp.scale.setScalar(scale);
  return grp;
}

/** Translucent Crystalline Ice Capture Block freezing villains' boots cleanly flush on stage floor! */
export function buildIceCaptureBlock3D() {
  const grp = new THREE.Group();
  const iceMat = new THREE.MeshStandardMaterial({
    color: '#8cecff', roughness: 0.14, metalness: 0.22,
    emissive: '#22a6e8', emissiveIntensity: 0.42, transparent: true, opacity: 0.78,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.18, 1.12, 7), iceMat);
  base.position.y = 0.56; base.castShadow = true; grp.add(base);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.35 + (i % 2) * 0.45, 5), iceMat);
    sp.position.set(Math.cos(a) * 0.72, 0.75, Math.sin(a) * 0.72);
    sp.rotation.z = -Math.cos(a) * 0.32; sp.rotation.x = Math.sin(a) * 0.32;
    grp.add(sp);
  }
  return grp;
}

// =============================================================================
// 5. AUTHENTIC NARUTO KAWARIMI SMOKE BURST + SWIRLING LEAVES + ELEMENTAL VFX POOL
// =============================================================================

export function createPart3VFX(scene) {
  // 24 Crisp Cel-White Naruto Anime Bubble Smoke Puffs (bright clean white clouds, NEVER muddy gray fog!)
  const smokePuffs = [];
  const puffGeo = new THREE.IcosahedronGeometry(0.42, 1);
  for (let i = 0; i < 24; i++) {
    const m = new THREE.Mesh(
      puffGeo,
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#ffffff' : '#eef5ff',
        transparent: true, opacity: 0, depthWrite: false,
      })
    );
    m.name = 'VFX_SMOKE';
    m.visible = false; scene.add(m); smokePuffs.push(m);
  }

  // 18 Swirling Vibrant Emerald Shinobi Leaves bursting out of the Kawarimi smoke ring!
  const leafPool = [];
  const leafGeo = new THREE.SphereGeometry(0.16, 6, 4);
  const leafMat = new THREE.MeshStandardMaterial({ color: '#4ad45c', roughness: 0.55, side: THREE.DoubleSide });
  for (let i = 0; i < 18; i++) {
    const m = new THREE.Mesh(leafGeo, leafMat);
    m.scale.set(1.4, 0.22, 0.75);
    m.visible = false; scene.add(m); leafPool.push(m);
  }

  // 10 Wooden Chip Splinters flying cleanly off the log when the dagger jams into it!
  const chipPool = [];
  const chipMat = new THREE.MeshStandardMaterial({ color: '#e6c28a', roughness: 0.80 });
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.22, 0.06), chipMat);
    m.visible = false; scene.add(m); chipPool.push(m);
  }

  // Tactile Sign Language Golden Palm Glow (for Tom crowning King Gary!)
  const tactileGrp = new THREE.Group();
  const tMat1 = new THREE.MeshBasicMaterial({ color: '#ffdf6b', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const tMat2 = new THREE.MeshBasicMaterial({ color: '#fff4ba', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const tRing1 = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.40, 24), tMat1);
  const tRing2 = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.54, 24), tMat1);
  const tCore  = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), tMat2);
  tactileGrp.add(tRing1, tRing2, tCore);
  tactileGrp.visible = false; scene.add(tactileGrp);

  // Spark Pool + Aurora Neon Trail + Royal Summoner Seal
  const sparkPool = [];
  const spGeo = new THREE.OctahedronGeometry(0.11, 0);
  for (let i = 0; i < 36; i++) {
    const m = new THREE.Mesh(spGeo, new THREE.MeshBasicMaterial({ color: '#ffee22', transparent: true, opacity: 0 }));
    m.visible = false; scene.add(m); sparkPool.push(m);
  }
  const auroraTrail = [];
  for (let i = 0; i < 20; i++) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 8, 6),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#5cf5ff' : '#ff74f0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    m.visible = false; scene.add(m); auroraTrail.push(m);
  }
  const sealGrp = new THREE.Group();
  const sMat1 = new THREE.MeshBasicMaterial({ color: '#ffe052', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const sMat2 = new THREE.MeshBasicMaterial({ color: '#62f5ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const sOuter = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.58, 40), sMat1); sOuter.rotation.x = -Math.PI / 2;
  const sInner = new THREE.Mesh(new THREE.RingGeometry(1.35, 1.58, 6), sMat2); sInner.rotation.x = -Math.PI / 2;
  sealGrp.add(sOuter, sInner);
  sealGrp.visible = false; scene.add(sealGrp);

  let spIdx = 0;

  function resetFrame() {
    spIdx = 0;
    tactileGrp.visible = false; sealGrp.visible = false;
    for (const m of smokePuffs) m.visible = false;
    for (const m of leafPool) m.visible = false;
    for (const m of chipPool) m.visible = false;
    for (const m of sparkPool) m.visible = false;
    for (const m of auroraTrail) m.visible = false;
  }

  /**
   * Authentic Naruto Kawarimi no Jutsu POOF! Smoke Cloud Ring + Swirling Shinobi Leaves + Wood Chips!
   * Expands rapidly on frames 0..8 -> billows & thins cleanly revealing the wooden log!
   */
  function showKawarimiPoof(t, tPoof, origin, dur = 1.65) {
    const dt = t - tPoof;
    if (dt < 0 || dt > dur) return;
    const u = dt / dur;
    const expand = ease('easeOutQuart', clamp(u * 2.4));
    const fade = u < 0.25 ? 1.0 : Math.pow(1 - (u - 0.25) / 0.75, 1.4);

    // 1) 24 Crisp Cel-White Anime Bubble Smoke Puffs expanding cleanly around log without fogging the lens!
    for (let i = 0; i < smokePuffs.length; i++) {
      const m = smokePuffs[i];
      m.visible = true;
      const isRing = i < 16;
      const a = (i / (isRing ? 16 : 8)) * Math.PI * 2 + hash01(i * 17) * 0.45;
      const rad = (isRing ? (0.40 + expand * 1.75) : (0.12 + expand * 0.85)) * (0.75 + hash01(i * 23) * 0.40);
      const lift = isRing ? (0.50 + u * 1.45 + hash01(i * 11) * 0.75) : (1.15 + u * 2.15);
      m.position.set(origin[0] + Math.cos(a) * rad, origin[1] + lift, origin[2] + Math.sin(a) * rad);
      const sc = (0.58 + expand * 1.15) * (0.75 + hash01(i * 29) * 0.45);
      m.scale.setScalar(sc);
      m.material.opacity = clamp(fade * (isRing ? 0.84 : 0.72));
      m.rotation.set(dt * 1.8 + i, dt * 2.2, i);
    }

    // 2) 18 Swirling Vibrant Emerald Shinobi Leaves spinning outward in a wind vortex!
    for (let i = 0; i < leafPool.length; i++) {
      const lf = leafPool[i];
      lf.visible = true;
      const a = (i / leafPool.length) * Math.PI * 2 + dt * (3.6 + hash01(i * 13) * 2.4);
      const r = 0.5 + expand * (2.6 + hash01(i * 19) * 1.8);
      const ly = origin[1] + 0.4 + hash01(i * 7) * 1.8 + Math.sin(dt * 4 + i) * 0.35 + u * 1.4;
      lf.position.set(origin[0] + Math.cos(a) * r, ly, origin[2] + Math.sin(a) * r);
      lf.rotation.set(dt * 8 + i, a + 1.2, dt * 6);
    }

    // 3) 10 Wood-Chip Splinters flying cleanly off the dagger impact point!
    if (dt >= 0.08 && dt < 0.85) {
      const wdt = dt - 0.08;
      for (let i = 0; i < chipPool.length; i++) {
        const ch = chipPool[i];
        ch.visible = true;
        const a = (i / chipPool.length) * Math.PI * 2 + 0.3;
        const sp = 2.8 + hash01(i * 11) * 3.0;
        ch.position.set(
          origin[0] + Math.cos(a) * sp * wdt,
          Math.max(origin[1] + 0.06, origin[1] + 1.05 + (3.8 + hash01(i * 17) * 2.4) * wdt - 0.5 * 22 * wdt * wdt),
          origin[2] + 0.35 + Math.sin(a) * sp * wdt
        );
        ch.rotation.set(wdt * 14 + i, wdt * 11, i);
      }
    }
  }

  function showTactileSignGlow(t, pos, intensity = 1.0) {
    if (intensity <= 0.01) return;
    tactileGrp.visible = true; tactileGrp.position.set(pos[0], pos[1], pos[2]);
    tRing1.rotation.set(t * 2.4, t * 1.8, 0); tRing2.rotation.set(-t * 1.9, t * 2.6, 0.5);
    tRing1.scale.setScalar(0.85 + Math.sin(t * 6.5) * 0.20);
    tMat1.opacity = 0.80 * intensity; tMat2.opacity = 0.90 * intensity;
  }

  function emitSparkBurst(t, tEvt, origin, count = 14, speed = 7.5, color = '#ffee22', dur = 0.55) {
    const dt = t - tEvt;
    if (dt < 0 || dt > dur) return;
    const u = dt / dur;
    for (let i = 0; i < count && spIdx < sparkPool.length; i++) {
      const m = sparkPool[spIdx++];
      const az = (i / count) * Math.PI * 2 + hash01(i * 11 + tEvt) * 0.8;
      const el = -0.1 + hash01(i * 23 + 5) * 1.25;
      const sp = speed * (0.5 + hash01(i * 29 + 9) * 0.8);
      m.visible = true; m.material.color.set(color); m.material.opacity = 1 - u;
      m.position.set(
        origin[0] + Math.cos(az) * Math.cos(el) * sp * dt,
        Math.max(0.08, origin[1] + (Math.sin(el) * sp + 2.2) * dt - 0.5 * 18 * dt * dt),
        origin[2] + Math.sin(az) * Math.cos(el) * sp * dt
      );
      m.scale.setScalar((1 - u * 0.72) * 1.35); m.rotation.set(dt * 12, dt * 15, az);
    }
  }

  function showAuroraTrail(evalPathFn, t, span = 0.95) {
    for (let i = 0; i < auroraTrail.length; i++) {
      const frac = i / (auroraTrail.length - 1);
      const pt = evalPathFn(t - frac * span);
      const m = auroraTrail[i];
      m.visible = true; m.position.set(pt[0], pt[1] + 0.65, pt[2]);
      m.scale.setScalar((1 - frac * 0.72) * 1.45);
      m.material.opacity = (1 - frac) * 0.84;
    }
  }

  function showSummonSeal(t, tEvt, pos, dur = 3.0, scale = 1.4, c1 = '#ffe052', c2 = '#62f5ff') {
    const dt = t - tEvt;
    if (dt < 0 || dt > dur) return;
    const u = dt / dur;
    const env = Math.sin(Math.min(1, u * 4.0) * Math.PI * 0.5) * (1 - Math.pow(u, 2.8));
    sealGrp.visible = true; sealGrp.position.set(pos[0], pos[1] + 0.04, pos[2]);
    sealGrp.scale.setScalar(scale * (0.35 + ease('easeOutBack', Math.min(1, u * 3.0)) * 0.85));
    sOuter.rotation.z = t * 3.4; sInner.rotation.z = -t * 5.2;
    sMat1.color.set(c1); sMat2.color.set(c2);
    sMat1.opacity = env * 0.96; sMat2.opacity = env * 0.88;
  }

  return { resetFrame, showKawarimiPoof, showTactileSignGlow, emitSparkBurst, showAuroraTrail, showSummonSeal };
}
