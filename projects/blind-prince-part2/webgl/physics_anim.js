// True Physics, Grounded Bipedal Rig, TRIPLE Matte-Satin Roblox 3D Hair Overhaul (Stepmother, Briggs, Valley Tom),
// Tactile Sign Language Palm Glow, Royal Coronation Seal & Official Game Cat Hologram Emblems!

import * as THREE from 'three';
import { clamp, lerp, deg, ease, breathe, hash01 } from './anim_engine.js';

// =============================================================================
// 1. NEWTONIAN BALLISTIC PHYSICS, HIT-STOP & CAMERA TRAUMA SHAKE
// =============================================================================

export function solveBallisticVelocity(p0, p1, flightDur, g = 24.0) {
  const T = Math.max(0.05, flightDur);
  return [(p1[0] - p0[0]) / T, (p1[1] - p0[1] + 0.5 * g * T * T) / T, (p1[2] - p0[2]) / T];
}

export function evalBallisticBounce({
  p0, v0, dt, g = 26.0, floorY = 0.20, restitution = 0.40, friction = 0.60,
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
// 2. GROUNDED BIPEDAL CHARACTER RIG (Warm Skin Fill, Hand Sockets & Stride Lock)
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

  const handSocketR = new THREE.Group();
  handSocketR.position.set(0, -1.46, 0.22);
  if (armR) armR.add(handSocketR);

  const handSocketL = new THREE.Group();
  handSocketL.position.set(0, -1.46, 0.22);
  if (armL) armL.add(handSocketL);

  const crownSocket = new THREE.Group();
  crownSocket.position.set(0, 1.54, 0.0);
  if (head) head.add(crownSocket);

  glbScene.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    if (opts.hidePattern && opts.hidePattern.test(o.name)) o.visible = false;
    if (opts.recolorTorso && /TorsoMesh|Sleeve|Pants|Apron/i.test(o.name)) {
      o.material = o.material.clone();
      o.material.map = null;
      o.material.color.set(opts.recolorTorso);
      o.material.roughness = 0.72;
    }
    if (opts.royalGown && /TorsoMesh|Sleeve|Pants|Robe/i.test(o.name)) {
      o.material = o.material.clone();
      o.material.map = null;
      o.material.color.set(opts.royalGown);
      o.material.roughness = 0.58;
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
      lean = 0, roll = 0, twist = 0, crouch = 0, kneel = 0, sit = 0,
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
      walkBob = Math.abs(Math.sin(ph)) * 0.14 * Math.min(1, strideAmp / 0.6);
      walkTwist = -s * 0.15; armSwingL = -s * strideAmp * 0.65; armSwingR = s * strideAmp * 0.65;
    }

    const br = breathe(t, 2.3 + (seed % 3) * 0.3, 0.030, seed);
    const dropY = crouch * 1.12 + kneel * 0.96 + sit * 1.18;
    root.position.set(x, y + walkBob - dropY * baseScale, z);
    root.rotation.set(pitch, yaw, roll);

    if (torso) {
      torso.position.y = baseTorsoY + br;
      torso.rotation.set(lean + crouch * 0.36 + kneel * 0.16, twist + walkTwist, 0);
    }
    if (head) head.rotation.set(headX - crouch * 0.16 + br * 0.35, headY - (twist + walkTwist) * 0.45, headZ);
    if (armL) armL.rotation.set(aLx + armSwingL - br * 0.5, 0, aLz + 0.08 + crouch * 0.12);
    if (armR) armR.rotation.set(aRx + armSwingR + br * 0.5, 0, aRz - 0.08 - crouch * 0.12);
    if (legL) { legL.position.y = baseLegLY + dropY * 0.25; legL.rotation.set(strideL + crouch * 0.55 + kneel * 1.18 - sit * 1.38, 0, crouch * 0.10); }
    if (legR) { legR.position.y = baseLegRY + dropY * 0.25; legR.rotation.set(strideR - crouch * 0.48 - kneel * 0.72 - sit * 1.38, 0, -crouch * 0.10); }
  }

  return { root, torso, head, armL, armR, legL, legR, handSocketR, handSocketL, crownSocket, pose, setFace, baseScale };
}

// =============================================================================
// 3. SHARED MATTE-SATIN ROBLOX-NATIVE SCULPTED 3D HAIR WEDGE BUILDER
//    (Matches Gary's native sculpted Roblox hair art style — ZERO glossy plastic domes!)
// =============================================================================

function buildSculptedLock(pts, w0, w1, thickRatio, mat, segs = 10) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  // Flat-sided hexagonal prism ribbon that tapers sharply to a stylized Roblox anime hair point!
  const geo = new THREE.TubeGeometry(curve, segs, 1.0, 6, false);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const ring = Math.floor(i / 7);
    const u = clamp(ring / segs);
    const c = curve.getPointAt(u);
    // Bulge slightly near root-mid, taper sharply at tip like sculpted Roblox hair wedges!
    const taper = Math.pow(1 - u, 0.85) * (0.85 + Math.sin(u * Math.PI) * 0.35);
    const rad = lerp(w0, w1, u) * taper + w1 * (1 - taper * 0.2);
    v.fromBufferAttribute(pos, i).sub(c);
    v.x *= rad; v.y *= rad; v.z *= rad * thickRatio;
    v.add(c);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  return m;
}

/** Snug contoured head cap hugging a Roblox cube-bevel head cleanly without ballooning! */
function buildSnugHairCap(mat, yTop = 1.48, ySide = 0.74, extendBack = 0.24) {
  const g = new THREE.Group();
  // Top crown slab + softly beveled side/back wrap snugly hugging the Roblox head (head half-width ~0.82)
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.50, 1.82 + extendBack * 0.5), mat);
  top.position.set(0, yTop - 0.16, -0.05 - extendBack * 0.2);
  top.castShadow = true; g.add(top);
  // Rounded upper crown crest so silhouette has soft natural curve (NOT flat tabletop or plastic ball!)
  const crest = new THREE.Mesh(new THREE.SphereGeometry(0.92, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), mat);
  crest.position.set(0, yTop - 0.30, -0.06); crest.scale.set(1.02, 0.62, 1.04); crest.castShadow = true; g.add(crest);
  // Left & right temple wraps
  for (const sx of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.24, (yTop - ySide), 1.66), mat);
    side.position.set(sx * 0.88, (yTop + ySide) * 0.5 - 0.10, -0.14);
    side.castShadow = true; g.add(side);
  }
  // Back head wrap
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.80, (yTop - ySide) + 0.22, 0.34), mat);
  back.position.set(0, (yTop + ySide) * 0.5 - 0.16, -0.88 - extendBack * 0.3);
  back.castShadow = true; g.add(back);
  return g;
}

// =============================================================================
// 4. STEPMOTHER QUEEN — MATTE-SATIN LAYERED ROYAL HAIR + SEATED CROWN OVERHAUL!
// =============================================================================

export function upgradeStepmomQueen3D(rig) {
  if (!rig || !rig.head) return { updateHair() {} };
  rig.head.traverse((o) => {
    if (o.isMesh && /Wiz|Hair|Hat|Cap|Brim|Band|Cone/i.test(o.name)) o.visible = false;
  });
  // Hide Zara's cyan alchemist crystal brooch on torso & add a regal crimson-gold Queen Brooch!
  if (rig.torso) {
    rig.torso.traverse((o) => {
      if (o.isMesh && /Crystal|Gem|Amulet|Pendant|Brooch|Badge|Diamond/i.test(o.name)) o.visible = false;
    });
  }

  const hairGrp = new THREE.Group();
  rig.head.add(hairGrp);

  // Rich matte-satin raven-plum royal silk (ZERO plastic shine!)
  const hairBase = new THREE.MeshStandardMaterial({ color: '#2b1932', roughness: 0.64, metalness: 0.04 });
  const hairMid  = new THREE.MeshStandardMaterial({ color: '#452950', roughness: 0.58, metalness: 0.05 });
  const goldMat  = new THREE.MeshStandardMaterial({ color: '#f8c83c', roughness: 0.22, metalness: 0.86 });
  const rubyMat  = new THREE.MeshStandardMaterial({ color: '#d81642', roughness: 0.20, metalness: 0.25, emissive: '#58061a', emissiveIntensity: 0.4 });

  // 1. Snug contoured matte-satin crown cap (lowers hairline cleanly — NO giant bald forehead!)
  hairGrp.add(buildSnugHairCap(hairBase, 1.50, 0.62, 0.28));

  // 2. 7 Sculpted Layered Side-Part Royal Fringe Locks framing her forehead right above her scheming brows!
  //    Side part at x=+0.34 sweeping smoothly across to the left temple + shorter dramatic sweep on the right!
  const bangs = [
    [[0.36, 1.44, 0.62], [0.06, 1.32, 0.86], [-0.28, 1.06, 0.90]],
    [[0.26, 1.44, 0.64], [-0.14, 1.28, 0.88], [-0.54, 0.96, 0.89]],
    [[0.08, 1.42, 0.66], [-0.40, 1.20, 0.88], [-0.76, 0.84, 0.84]],
    [[-0.22, 1.40, 0.62], [-0.66, 1.14, 0.84], [-0.90, 0.72, 0.74]],
    // Right side dramatic royal sweep
    [[0.38, 1.44, 0.62], [0.64, 1.26, 0.86], [0.84, 0.94, 0.84]],
    [[0.52, 1.40, 0.58], [0.80, 1.14, 0.82], [0.94, 0.72, 0.72]],
    [[0.18, 1.46, 0.56], [-0.06, 1.38, 0.82], [-0.34, 1.18, 0.88]],
  ];
  bangs.forEach((pts, i) => {
    hairGrp.add(buildSculptedLock(pts, 0.22, 0.03, 0.65, i % 2 === 0 ? hairBase : hairMid, 9));
  });

  // 3. Lush Multi-Layered Cheek & Shoulder Framing Royal Waves (with gentle sway!)
  const wavePivots = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group();
    piv.position.set(s * 0.88, 1.16, 0.05);
    piv.add(buildSculptedLock([[0, 0.08, 0.22], [s * 0.16, -0.45, 0.26], [s * 0.12, -1.08, 0.14], [s * 0.24, -1.62, -0.04]], 0.26, 0.05, 0.78, hairBase, 12));
    piv.add(buildSculptedLock([[0, 0.02, -0.08], [s * 0.22, -0.52, -0.10], [s * 0.18, -1.25, -0.16], [s * 0.28, -1.85, -0.22]], 0.28, 0.06, 0.82, hairMid, 12));
    piv.add(buildSculptedLock([[0, -0.04, -0.36], [s * 0.18, -0.64, -0.44], [s * 0.10, -1.45, -0.42]], 0.26, 0.08, 0.85, hairBase, 10));
    hairGrp.add(piv);
    wavePivots.push({ piv, side: s });
  }
  // Sculpted back hair cascade
  for (let i = -2; i <= 2; i++) {
    hairGrp.add(buildSculptedLock([[i * 0.34, 1.24, -0.82], [i * 0.38, 0.35, -0.94], [i * 0.32, -0.68, -0.88]], 0.28, 0.10, 0.80, i % 2 === 0 ? hairBase : hairMid, 10));
  }

  // 4. Regal High Braided Chignon Bun seated high at rear crown
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 12), hairMid);
  bun.position.set(0, 1.72, -0.42); bun.scale.set(1.12, 0.92, 0.95); bun.castShadow = true; hairGrp.add(bun);
  const bunRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 8, 18), goldMat);
  bunRing.position.set(0, 1.56, -0.42); bunRing.rotation.x = Math.PI / 2; hairGrp.add(bunRing);

  // 5. Cleanly Seated 5-Point Golden Queen Crown resting ABOVE her forehead (100% unobstructed, zero clipping!)
  const crown = new THREE.Group();
  crown.position.set(0, 1.56, 0.18);
  const cBase = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.64, 0.22, 16, 1, true), goldMat);
  cBase.position.y = 0.11; crown.add(cBase);
  for (let i = -2; i <= 2; i++) {
    const ang = i * deg(30);
    const h = i === 0 ? 0.46 : (Math.abs(i) === 1 ? 0.32 : 0.22);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.11, h, 4), goldMat);
    sp.position.set(Math.sin(ang) * 0.58, 0.20 + h / 2, Math.cos(ang) * 0.58);
    sp.rotation.y = ang;
    crown.add(sp);
  }
  const ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), rubyMat);
  ruby.position.set(0, 0.24, 0.64); crown.add(ruby);
  hairGrp.add(crown);

  // Dark Royal Velvet Cape + Crimson-Gold Queen Chest Brooch covering Zara's chest!
  if (rig.torso) {
    const cape = new THREE.Mesh(new THREE.BoxGeometry(1.78, 2.78, 0.14), new THREE.MeshStandardMaterial({ color: '#4c1028', roughness: 0.78 }));
    cape.position.set(0, 0.55, -0.62); cape.rotation.x = deg(10); cape.castShadow = true; rig.torso.add(cape);
    const broochRim = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.16), goldMat);
    broochRim.position.set(0, 0.62, 0.54); broochRim.rotation.z = Math.PI / 4; rig.torso.add(broochRim);
    const broochGem = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.20), rubyMat);
    broochGem.position.set(0, 0.62, 0.56); broochGem.rotation.z = Math.PI / 4; rig.torso.add(broochGem);
  }

  return {
    updateHair(t, swayAmt = 0.05) {
      for (const wp of wavePivots) wp.piv.rotation.z = Math.sin(t * 3.0 + wp.side) * swayAmt;
    },
  };
}

// =============================================================================
// 5. RIVAL PRINCE BRIGGS — COMPLETE MATTE-SATIN SCULPTED 3D HAIR OVERHAUL!
//    (Strips flat Briggs_Bang_0..4, Briggs_Cap, Briggs_SpikeTop_0..4 & Shears!)
// =============================================================================

export function upgradeBriggsHair3D(rig) {
  if (!rig || !rig.head) return;
  rig.root.traverse((o) => {
    if (o.isMesh && /Bang|Cap|SpikeTop|Shears/i.test(o.name)) o.visible = false;
  });

  const hairGrp = new THREE.Group();
  rig.head.add(hairGrp);

  // Sleek Midnight-Obsidian Matte-Satin Rival Prince Hair (matching Gary's sculpted Roblox lock style!)
  const hairDark = new THREE.MeshStandardMaterial({ color: '#1f2433', roughness: 0.60, metalness: 0.05 });
  const hairHi   = new THREE.MeshStandardMaterial({ color: '#35405c', roughness: 0.54, metalness: 0.07 });

  // 1. Snug contoured matte-satin hair cap
  hairGrp.add(buildSnugHairCap(hairDark, 1.50, 0.68, 0.24));

  // 2. 6 Sharp Layered Front Swoop Bangs (dynamic asymmetrical rival-prince sweep — brows & smirk 100% readable!)
  const frontLocks = [
    [[-0.22, 1.48, 0.60], [0.10, 1.32, 0.88], [0.44, 1.00, 0.90]],
    [[-0.08, 1.50, 0.62], [0.32, 1.30, 0.88], [0.68, 0.94, 0.86]],
    [[0.22, 1.46, 0.60], [0.58, 1.24, 0.86], [0.86, 0.84, 0.78]],
    [[-0.36, 1.46, 0.62], [-0.58, 1.26, 0.88], [-0.78, 0.94, 0.84]],
    [[-0.50, 1.42, 0.56], [-0.78, 1.18, 0.82], [-0.92, 0.78, 0.70]],
    [[-0.02, 1.48, 0.66], [-0.22, 1.30, 0.90], [-0.36, 1.04, 0.90]],
  ];
  frontLocks.forEach((pts, i) => {
    hairGrp.add(buildSculptedLock(pts, 0.22, 0.03, 0.66, i % 2 === 0 ? hairDark : hairHi, 9));
  });

  // 3. 5 Dynamic Swept-Upward Crown & Back Rival Spikes (bold 3D anime-Roblox silhouette!)
  const crownSpikes = [
    [[0.0, 1.48, 0.16], [0.06, 1.84, -0.18], [0.12, 2.04, -0.56]],
    [[-0.36, 1.44, 0.12], [-0.56, 1.78, -0.18], [-0.66, 1.92, -0.52]],
    [[0.38, 1.44, 0.12], [0.58, 1.76, -0.18], [0.68, 1.90, -0.52]],
    [[-0.24, 1.26, -0.74], [-0.34, 0.86, -1.04], [-0.38, 0.44, -1.16]],
    [[0.24, 1.26, -0.74], [0.34, 0.86, -1.04], [0.38, 0.44, -1.16]],
  ];
  crownSpikes.forEach((pts, i) => {
    hairGrp.add(buildSculptedLock(pts, 0.28, 0.04, 0.75, i === 0 ? hairHi : hairDark, 9));
  });

  // Sharp tapered sideburns framing jaw
  for (const s of [-1, 1]) {
    hairGrp.add(buildSculptedLock([[s * 0.86, 1.08, 0.24], [s * 0.90, 0.68, 0.30], [s * 0.82, 0.36, 0.34]], 0.16, 0.03, 0.65, hairDark, 7));
  }

  // Royal Burgundy-Gold Rival Prince Cape & Collar Trim!
  if (rig.torso) {
    const cape = new THREE.Mesh(new THREE.BoxGeometry(1.66, 2.35, 0.14), new THREE.MeshStandardMaterial({ color: '#7a1c2e', roughness: 0.75 }));
    cape.position.set(0, 0.62, -0.60); cape.rotation.x = deg(8); cape.castShadow = true; rig.torso.add(cape);
  }
}

// =============================================================================
// 6. RUGGED VALLEY OUTCAST MISTER TOM — STRIPS CHEF HAT/BOWTIE + VALLEY HAIR & CLOAK!
// =============================================================================

export function upgradeValleyTom3D(rig) {
  if (!rig || !rig.head) return;
  rig.root.traverse((o) => {
    if (o.isMesh && /Chef|Bowtie|HairBack/i.test(o.name)) o.visible = false;
  });

  const hairGrp = new THREE.Group();
  rig.head.add(hairGrp);

  // Warm weathered salt-and-pepper chestnut-gray hair
  const hairBrown = new THREE.MeshStandardMaterial({ color: '#5c4b3f', roughness: 0.74, metalness: 0.02 });
  const hairGray  = new THREE.MeshStandardMaterial({ color: '#968d85', roughness: 0.72, metalness: 0.02 });

  hairGrp.add(buildSnugHairCap(hairBrown, 1.48, 0.68, 0.26));

  // Rugged tousled valley forehead & temple locks with silver-gray mentor streaks!
  const tomLocks = [
    [[-0.45, 1.42, 0.62], [-0.56, 1.24, 0.86], [-0.66, 0.98, 0.84]],
    [[-0.12, 1.44, 0.64], [-0.18, 1.28, 0.88], [-0.26, 1.06, 0.88]],
    [[0.18, 1.44, 0.64], [0.30, 1.26, 0.88], [0.42, 1.02, 0.86]],
    [[0.48, 1.40, 0.60], [0.68, 1.18, 0.84], [0.80, 0.90, 0.78]],
    // Shaggy rugged neck/back locks
    [[-0.56, 1.12, -0.78], [-0.62, 0.66, -0.96], [-0.58, 0.32, -0.94]],
    [[0.0, 1.16, -0.82], [0.0, 0.64, -0.98], [0.0, 0.28, -0.96]],
    [[0.56, 1.12, -0.78], [0.62, 0.66, -0.96], [0.58, 0.32, -0.94]],
  ];
  tomLocks.forEach((pts, i) => {
    hairGrp.add(buildSculptedLock(pts, 0.23, 0.04, 0.72, i % 3 === 1 ? hairGray : hairBrown, 8));
  });

  // Rugged Earth-Toned Valley Outcast Fur-Trimmed Cloak & Leather Shoulder Mantle!
  if (rig.torso) {
    const cloakMat = new THREE.MeshStandardMaterial({ color: '#3b4d38', roughness: 0.86 });
    const leatherMat = new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.80 });
    const cloak = new THREE.Mesh(new THREE.BoxGeometry(1.88, 2.48, 0.20), cloakMat);
    cloak.position.set(0, 0.56, -0.60); cloak.rotation.x = deg(8); cloak.castShadow = true; rig.torso.add(cloak);
    const mantle = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.44, 1.28), leatherMat);
    mantle.position.set(0, 1.72, -0.02); mantle.castShadow = true; rig.torso.add(mantle);
  }
}

// =============================================================================
// 7. STORY PROPS (King Sterling's Golden Crown, Stepmother's Silk Handkerchief, Oak Staff)
// =============================================================================

export function buildRoyalCrown3D(scale = 1.0) {
  const grp = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: '#ffd038', roughness: 0.20, metalness: 0.88, emissive: '#583804', emissiveIntensity: 0.25 });
  const ruby = new THREE.MeshStandardMaterial({ color: '#e61c42', roughness: 0.18, emissive: '#62081c', emissiveIntensity: 0.4 });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.22, 16), gold);
  band.position.y = 0.11; grp.add(band);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.10, i % 2 === 0 ? 0.34 : 0.22, 4), gold);
    sp.position.set(Math.sin(a) * 0.38, 0.22 + (i % 2 === 0 ? 0.17 : 0.11), Math.cos(a) * 0.38);
    grp.add(sp);
  }
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), ruby);
  gem.position.set(0, 0.14, 0.45); grp.add(gem);
  grp.scale.setScalar(scale);
  return grp;
}

export function buildSilkHandkerchief3D() {
  const g = new THREE.Group();
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.54, 0.04),
    new THREE.MeshStandardMaterial({ color: '#f8f6fc', roughness: 0.85, side: THREE.DoubleSide })
  );
  m.rotation.z = deg(26); g.add(m);
  return g;
}

export function buildOakGuideStaff3D(scale = 1.0) {
  const grp = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#8f5a30', roughness: 0.78 });
  const gold = new THREE.MeshStandardMaterial({ color: '#f2c43a', roughness: 0.28, metalness: 0.8 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.75, 10), wood);
  shaft.position.y = -0.10; shaft.castShadow = true; grp.add(shaft);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), gold);
  finial.position.y = 1.30; grp.add(finial);
  grp.scale.setScalar(scale);
  return grp;
}

// =============================================================================
// 8. DETERMINISTIC VFX POOL (Tactile Palm Glow, Electric Bolts, Aurora Ribbon, Royal Seal!)
// =============================================================================

export function createPart2VFX(scene, gameCatPngMap = {}) {
  // Tactile Sign Language Golden Palm Glow (warm pulsing hand-contact rings + rising golden sparkles!)
  const tactileGrp = new THREE.Group();
  const tMat1 = new THREE.MeshBasicMaterial({ color: '#ffdf6b', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const tMat2 = new THREE.MeshBasicMaterial({ color: '#fff4ba', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const tRing1 = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.40, 24), tMat1);
  const tRing2 = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.54, 24), tMat1);
  const tCore = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), tMat2);
  tactileGrp.add(tRing1, tRing2, tCore);
  const tMotes = [];
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), tMat2);
    tactileGrp.add(m); tMotes.push(m);
  }
  tactileGrp.visible = false; scene.add(tactileGrp);

  // Spark & Dust Pools
  const sparkPool = [];
  const spGeo = new THREE.OctahedronGeometry(0.11, 0);
  for (let i = 0; i < 36; i++) {
    const m = new THREE.Mesh(spGeo, new THREE.MeshBasicMaterial({ color: '#64f5ff', transparent: true, opacity: 0 }));
    m.visible = false; scene.add(m); sparkPool.push(m);
  }
  const dustPool = [];
  const dGeo = new THREE.IcosahedronGeometry(0.26, 1);
  for (let i = 0; i < 28; i++) {
    const m = new THREE.Mesh(dGeo, new THREE.MeshStandardMaterial({ color: '#d8dcd4', roughness: 0.95, transparent: true, opacity: 0 }));
    m.visible = false; scene.add(m); dustPool.push(m);
  }

  // Aurora Glowing Trail Orbs (smooth deterministic glowing cyan-magenta wake behind Aurora_Spirit_Cat!)
  const auroraTrail = [];
  for (let i = 0; i < 22; i++) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.20, 8, 6),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#5cf5ff' : '#ff74f0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    m.visible = false; scene.add(m); auroraTrail.push(m);
  }

  // 3D Glowing Royal Summoner Circle + Official Game Cat PNG Hologram Emblems!
  const sealGrp = new THREE.Group();
  const sMat1 = new THREE.MeshBasicMaterial({ color: '#64f5ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const sMat2 = new THREE.MeshBasicMaterial({ color: '#ffe052', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const sOuter = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.7, 40), sMat1); sOuter.rotation.x = -Math.PI / 2;
  const sInner = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.65, 6), sMat2); sInner.rotation.x = -Math.PI / 2;
  const sPillar = new THREE.Mesh(
    new THREE.CylinderGeometry(2.35, 2.55, 9.5, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: '#64f5ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  sPillar.position.y = 4.75;
  sealGrp.add(sOuter, sInner, sPillar);

  const emblemMeshes = {};
  for (const k of ['lightning', 'aurora', 'frost_guardian']) {
    if (!gameCatPngMap[k]) continue;
    const em = new THREE.Mesh(
      new THREE.PlaneGeometry(1.35, 1.35),
      new THREE.MeshBasicMaterial({ map: gameCatPngMap[k], transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
    );
    em.position.set(0, 1.55, 0);
    em.visible = false;
    sealGrp.add(em);
    emblemMeshes[k] = em;
  }
  sealGrp.visible = false; scene.add(sealGrp);

  let spIdx = 0, dIdx = 0;

  function resetFrame() {
    spIdx = 0; dIdx = 0;
    tactileGrp.visible = false;
    sealGrp.visible = false;
    for (const m of sparkPool) m.visible = false;
    for (const m of dustPool) m.visible = false;
    for (const m of auroraTrail) m.visible = false;
    for (const em of Object.values(emblemMeshes)) em.visible = false;
  }

  function showTactileSignGlow(t, pos, intensity = 1.0) {
    if (intensity <= 0.01) return;
    tactileGrp.visible = true;
    tactileGrp.position.set(pos[0], pos[1], pos[2]);
    tRing1.rotation.set(t * 2.4, t * 1.8, 0);
    tRing2.rotation.set(-t * 1.9, t * 2.6, 0.5);
    const pulse = 0.85 + Math.sin(t * 6.5) * 0.22;
    tRing1.scale.setScalar(pulse); tRing2.scale.setScalar(0.95 + Math.cos(t * 5.2) * 0.18);
    tMat1.opacity = 0.78 * intensity;
    tMat2.opacity = 0.88 * intensity;
    tMotes.forEach((m, i) => {
      const a = (i / 12) * Math.PI * 2 + t * 2.2;
      const r = 0.22 + ((t * 0.55 + i * 0.13) % 1) * 0.55;
      m.position.set(Math.cos(a) * r, ((t * 0.65 + i * 0.21) % 1) * 0.85 - 0.15, Math.sin(a) * r);
      m.scale.setScalar(0.6 + Math.sin(t * 8 + i) * 0.35);
    });
  }

  function emitSparkBurst(t, tEvt, origin, count = 14, speed = 7.0, color = '#ffee22', dur = 0.55) {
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

  function emitDustBurst(t, tEvt, origin, count = 8, spread = 2.6, color = '#d6dcd4', dur = 0.75) {
    const dt = t - tEvt;
    if (dt < 0 || dt > dur) return;
    const u = dt / dur;
    for (let i = 0; i < count && dIdx < dustPool.length; i++) {
      const m = dustPool[dIdx++];
      const ang = (i / count) * Math.PI * 2 + hash01(i * 17 + tEvt) * 0.6;
      const spd = spread * (0.55 + hash01(i * 31) * 0.65);
      const decel = 1 - Math.pow(1 - u, 2.2);
      m.visible = true; m.material.color.set(color); m.material.opacity = (1 - u) * (1 - u) * 0.72;
      m.position.set(origin[0] + Math.cos(ang) * spd * decel, Math.max(0.10, origin[1] + 1.6 * u - 0.7 * u * u), origin[2] + Math.sin(ang) * spd * decel);
      m.scale.setScalar(0.55 + u * 2.1);
    }
  }

  function showAuroraTrail(evalPathFn, t, span = 1.15) {
    for (let i = 0; i < auroraTrail.length; i++) {
      const frac = i / (auroraTrail.length - 1);
      const pt = evalPathFn(t - frac * span);
      const m = auroraTrail[i];
      m.visible = true;
      m.position.set(pt[0], pt[1] + 0.68, pt[2]);
      m.scale.setScalar((1 - frac * 0.72) * 1.45);
      m.material.opacity = (1 - frac) * 0.82;
    }
  }

  function showSummonSeal(t, tEvt, pos, opts = {}) {
    const { dur = 2.0, scale = 1.0, primaryColor = '#64f5ff', secondaryColor = '#ffe052', emblemKey = null, pillar = false } = opts;
    const dt = t - tEvt;
    if (dt < 0 || dt > dur) return;
    const u = dt / dur;
    const env = Math.sin(Math.min(1, u * 3.8) * Math.PI * 0.5) * (1 - Math.pow(u, 2.8));
    sealGrp.visible = true;
    sealGrp.position.set(pos[0], pos[1] + 0.06, pos[2]);
    const sc = scale * (0.35 + ease('easeOutBack', Math.min(1, u * 3.0)) * 0.85);
    sealGrp.scale.set(sc, 1, sc);
    sOuter.rotation.z = t * 3.4; sInner.rotation.z = -t * 5.2;
    sMat1.color.set(primaryColor); sMat2.color.set(secondaryColor);
    sMat1.opacity = env * 0.96; sMat2.opacity = env * 0.88;
    sPillar.visible = pillar;
    sPillar.material.color.set(primaryColor);
    sPillar.material.opacity = pillar ? env * 0.24 : 0;
    if (emblemKey && emblemMeshes[emblemKey]) {
      const em = emblemMeshes[emblemKey];
      em.visible = true;
      em.material.opacity = env * 0.94;
      em.position.y = 1.35 + u * 0.85;
    }
  }

  return { resetFrame, showTactileSignGlow, emitSparkBurst, emitDustBurst, showAuroraTrail, showSummonSeal };
}
