// True Physics, Grounded Bipedal Rig, Sculpted Regal Queen Hair, Weapons, Wet-Moss Slip & VFX Engine
// Deterministic across 6 parallel GitHub Actions shards!

import * as THREE from 'three';
import { clamp, lerp, deg, ease, breathe, hash01 } from './anim_engine.js';

// =============================================================================
// 1. NEWTONIAN BALLISTIC MULTI-BOUNCE, HIT-STOP & CAMERA TRAUMA SHAKE
// =============================================================================

export function solveBallisticVelocity(p0, p1, flightDur, g = 24.0) {
  const T = Math.max(0.05, flightDur);
  return [
    (p1[0] - p0[0]) / T,
    (p1[1] - p0[1] + 0.5 * g * T * T) / T,
    (p1[2] - p0[2]) / T,
  ];
}

export function evalBallisticBounce({
  p0, v0, dt, g = 26.0, floorY = 0.20, restitution = 0.42, friction = 0.62,
  rot0 = [0, 0, 0], omega = [0, 0, 0], maxBounces = 4,
}) {
  if (dt <= 0) return { pos: [...p0], vel: [...v0], rot: [...rot0], bounces: 0, settled: false };
  let [x, y, z] = p0;
  let [vx, vy, vz] = v0;
  let [rx, ry, rz] = rot0;
  let [ox, oy, oz] = omega;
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
    const vyImp = vy - g * tHit;
    rem -= tHit; bounces++;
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
    const start = imp.t, dur = imp.dur || 0.10;
    if (t >= start && t < start + dur) {
      return { simT: start - shift, freeze: 1.0 - (t - start) / dur, activeId: imp.id };
    }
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
    sr += Math.sin(dt * 61 + i * 3.3) * a * 0.07;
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
    o.castShadow = true;
    o.receiveShadow = true;
    if (opts.hidePattern && opts.hidePattern.test(o.name)) o.visible = false;
    if (opts.darkCloak && !/HeadMesh/i.test(o.name)) {
      o.material = o.material.clone();
      o.material.map = null;
      o.material.color.set(opts.darkCloak);
      o.material.roughness = 0.82;
    }
    if (opts.royalGown && /TorsoMesh|Sleeve|Pants/i.test(o.name)) {
      o.material = o.material.clone();
      o.material.map = null;
      o.material.color.set(opts.royalGown);
      o.material.roughness = 0.58;
    }
  });

  // Always fill warm Roblox skin beneath transparent face PNGs!
  const skinColor = opts.skinColor || '#f7cfa8';
  let faceMat = null;
  if (headMesh && faceMap) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = false;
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
    ctx.fillStyle = skinColor;
    ctx.fillRect(0, 0, 512, 512);
    ctx.drawImage(img, 0, 0, 512, 512);
    tex.needsUpdate = true;
    faceMat.userData.current = expr;
  }

  const baseTorsoY = torso ? torso.position.y : 2.0;
  const baseLegLY = legL ? legL.position.y : 2.0;
  const baseLegRY = legR ? legR.position.y : 2.0;

  function pose(t, cfg = {}) {
    const {
      x = 0, y = 0, z = 0, yaw = 0,
      pitch = 0, // Whole-body pitch for realistic backward cliff slip & waterfall plunge!
      lean = 0, roll = 0, twist = 0,
      crouch = 0, kneel = 0,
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
      strideL = lLx ?? (s * strideAmp);
      strideR = lRx ?? (-s * strideAmp);
      walkBob = Math.abs(Math.sin(ph)) * 0.14 * Math.min(1, strideAmp / 0.6);
      walkTwist = -s * 0.15;
      armSwingL = -s * strideAmp * 0.65;
      armSwingR = s * strideAmp * 0.65;
    }

    const br = breathe(t, 2.3 + (seed % 3) * 0.3, 0.032, seed);
    const dropY = crouch * 1.12 + kneel * 0.92;

    root.position.set(x, y + walkBob - dropY * baseScale, z);
    root.rotation.set(pitch, yaw, roll);

    if (torso) {
      torso.position.y = baseTorsoY + br;
      torso.rotation.set(lean + crouch * 0.36 + kneel * 0.18, twist + walkTwist, 0);
    }
    if (head) head.rotation.set(headX - crouch * 0.16 + br * 0.4, headY - (twist + walkTwist) * 0.45, headZ);
    if (armL) armL.rotation.set(aLx + armSwingL - br * 0.6, 0, aLz + 0.08 + crouch * 0.14);
    if (armR) armR.rotation.set(aRx + armSwingR + br * 0.6, 0, aRz - 0.08 - crouch * 0.14);
    if (legL) { legL.position.y = baseLegLY + dropY * 0.25; legL.rotation.set(strideL + crouch * 0.55 + kneel * 1.15, 0, crouch * 0.10); }
    if (legR) { legR.position.y = baseLegRY + dropY * 0.25; legR.rotation.set(strideR - crouch * 0.48 - kneel * 0.72, 0, -crouch * 0.10); }
  }

  function evalSwingProfile(p) {
    const u = clamp(p);
    if (u < 0.34) {
      const w = ease('easeInOutCubic', u / 0.34);
      return { armX: lerp(-0.55, -2.55, w), twist: lerp(0, -0.58, w), lean: lerp(0, -0.18, w), crouch: lerp(0, 0.28, w) };
    }
    if (u < 0.56) {
      const w = ease('easeInCubic', (u - 0.34) / 0.22);
      return { armX: lerp(-2.55, 0.45, w), twist: lerp(-0.58, 0.52, w), lean: lerp(-0.18, 0.36, w), crouch: lerp(0.28, 0.42, w) };
    }
    const w = ease('easeOutCubic', (u - 0.56) / 0.44);
    return { armX: lerp(0.45, -0.35, w), twist: lerp(0.52, 0.08, w), lean: lerp(0.36, 0.06, w), crouch: lerp(0.42, 0.08, w) };
  }

  return { root, torso, head, armL, armR, legL, legR, handSocketR, handSocketL, crownSocket, pose, setFace, evalSwingProfile, baseScale };
}

// =============================================================================
// 3. SCULPTED 3D REGAL QUEEN HAIR + TIARA + CAPE FOR CRUEL STEPMOTHER
// =============================================================================

export function upgradeStepmomQueen3D(rig) {
  if (!rig || !rig.head) return { updateHair() {} };
  rig.head.traverse((o) => {
    if (o.isMesh && /Wiz|Hair|Hat|Cap|Brim|Band|Cone/i.test(o.name)) o.visible = false;
  });

  const hairGrp = new THREE.Group();
  rig.head.add(hairGrp);

  const hairDark = new THREE.MeshStandardMaterial({ color: '#2b1428', roughness: 0.38, metalness: 0.14 });
  const hairSheen = new THREE.MeshStandardMaterial({ color: '#5a2854', roughness: 0.30, metalness: 0.20 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f6c438', roughness: 0.22, metalness: 0.86 });
  const rubyMat = new THREE.MeshBasicMaterial({ color: '#ff2855' });

  const buildLock = (pts, r0, r1, mat = hairDark, segs = 12) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const geo = new THREE.TubeGeometry(curve, segs, 1.0, 7, false);
    const pos = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const u = Math.floor(i / 8) / segs;
      const c = curve.getPointAt(clamp(u));
      const rad = lerp(r0, r1, Math.pow(u, 1.1)) * (1 + Math.sin(u * Math.PI) * 0.25);
      v.fromBufferAttribute(pos, i).sub(c).multiplyScalar(rad).add(c);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; return m;
  };

  // Sculpted volumetric royal crown hair (positioned high at y=1.10 so eyes & brows are 100% uncovered!)
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.86, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.44), hairDark);
  dome.position.set(0, 1.08, -0.06); dome.scale.set(1.06, 0.92, 1.04); dome.castShadow = true; hairGrp.add(dome);
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 12), hairSheen);
  bun.position.set(0, 1.68, -0.45); bun.castShadow = true; hairGrp.add(bun);

  // Swept regal bangs curving HIGH above her scheming eyes!
  hairGrp.add(buildLock([[0.18, 1.62, 0.36], [-0.14, 1.48, 0.72], [-0.58, 1.24, 0.74]], 0.16, 0.04, hairSheen));
  hairGrp.add(buildLock([[0.30, 1.60, 0.36], [0.58, 1.42, 0.70], [0.78, 1.16, 0.66]], 0.16, 0.04, hairSheen));

  // Long billowing side waves framing her shoulders with subtle sway physics!
  const wavePivots = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group();
    piv.position.set(s * 0.84, 1.22, -0.04);
    piv.add(buildLock([[0, 0, 0], [s * 0.24, -0.48, 0.10], [s * 0.14, -1.18, 0.04], [s * 0.28, -1.78, -0.08]], 0.22, 0.06, hairDark, 14));
    piv.add(buildLock([[0, -0.05, -0.18], [s * 0.22, -0.58, -0.26], [s * 0.16, -1.35, -0.22]], 0.22, 0.06, hairSheen, 12));
    hairGrp.add(piv);
    wavePivots.push({ piv, side: s });
  }
  // Sculpted back hair curtain
  for (let i = -2; i <= 2; i++) {
    hairGrp.add(buildLock([[i * 0.30, 1.38, -0.68], [i * 0.34, 0.45, -0.84], [i * 0.30, -0.45, -0.78]], 0.24, 0.10, hairDark, 10));
  }

  // Spiked Golden Queen Tiara with Ruby Center gleaming cleanly atop her crown!
  const tiara = new THREE.Group();
  tiara.position.set(0, 1.56, 0.32);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 8, 18, Math.PI), goldMat);
  band.rotation.x = Math.PI / 2; band.rotation.z = Math.PI; tiara.add(band);
  for (let i = -2; i <= 2; i++) {
    const h = i === 0 ? 0.52 : (Math.abs(i) === 1 ? 0.34 : 0.22);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.085, h, 4), goldMat);
    sp.position.set(i * 0.22, h / 2, 0.22 - Math.abs(i) * 0.06);
    tiara.add(sp);
  }
  const ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), rubyMat);
  ruby.position.set(0, 0.24, 0.28); tiara.add(ruby);
  hairGrp.add(tiara);

  // Dark Royal Velvet Cape attached to torso back!
  if (rig.torso) {
    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 2.75, 0.14),
      new THREE.MeshStandardMaterial({ color: '#4c1028', roughness: 0.78 })
    );
    cape.position.set(0, 0.55, -0.62);
    cape.rotation.x = deg(10);
    cape.castShadow = true;
    rig.torso.add(cape);
  }

  return {
    updateHair(t, swayAmt = 0.06) {
      for (const wp of wavePivots) {
        wp.piv.rotation.z = Math.sin(t * 3.2 + wp.side) * swayAmt;
      }
    },
  };
}

/** Add Dark Hooded Cloak Mantle & Mercenary Steel Weapons */
export function buildMercenaryHood3D(rig) {
  if (!rig || !rig.head) return;
  rig.head.traverse((o) => {
    if (o.isMesh && /MayorHat|Shades|Hair|Hat|Cap|Crown|Rim|Brim|Buckle|Ribbon/i.test(o.name)) o.visible = false;
  });
  const hoodMat = new THREE.MeshStandardMaterial({ color: '#242934', roughness: 0.88 });
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.94, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), hoodMat);
  hood.position.set(0, 0.96, -0.10); hood.scale.set(1.08, 1.0, 1.14); hood.castShadow = true;
  rig.head.add(hood);
  if (rig.torso) {
    const cloak = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.35, 0.22), hoodMat);
    cloak.position.set(0, 0.62, -0.58); cloak.rotation.x = deg(8); cloak.castShadow = true;
    rig.torso.add(cloak);
  }
}

export function buildOakGuideStaff3D(scale = 1.0) {
  const grp = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#8f5a30', roughness: 0.78 });
  const gold = new THREE.MeshStandardMaterial({ color: '#f2c43a', roughness: 0.28, metalness: 0.8 });
  // Origin at grip (y=0); extends down to ferrule tip (y=-1.45) and up to carved finial (y=+1.25)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.75, 10), wood);
  shaft.position.y = -0.10; shaft.castShadow = true; grp.add(shaft);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.025, 6, 12), gold);
  ring.rotation.x = Math.PI / 2; ring.position.y = 1.12; grp.add(ring);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), gold);
  finial.position.y = 1.30; grp.add(finial);
  grp.scale.setScalar(scale);
  return grp;
}

export function buildMercSword3D(scale = 1.0) {
  const grp = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: '#d0d8e4', roughness: 0.22, metalness: 0.88 });
  const guard = new THREE.MeshStandardMaterial({ color: '#3b3f4a', roughness: 0.45, metalness: 0.72 });
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.48, 8), guard);
  grip.position.y = -0.05; grp.add(grip);
  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.12), guard);
  cross.position.y = 0.22; grp.add(cross);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.85, 0.05), steel);
  blade.position.y = 1.18; blade.castShadow = true; grp.add(blade);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.34, 4), steel);
  tip.position.y = 2.26; tip.rotation.y = Math.PI / 4; grp.add(tip);
  grp.scale.setScalar(scale);
  return grp;
}

// =============================================================================
// 4. DETERMINISTIC PHYSICS VFX POOL (Dust, Sparks, Claw Slash, Official Game-PNG Summon Circle, Wet Pebbles!)
// =============================================================================

export function createPhysicsVFX(scene, gameCatPngMap = {}) {
  const dustGeo = new THREE.IcosahedronGeometry(0.26, 1);
  const dustPool = [];
  for (let i = 0; i < 42; i++) {
    const m = new THREE.Mesh(
      dustGeo,
      new THREE.MeshStandardMaterial({ color: '#d6dcd6', roughness: 0.95, transparent: true, opacity: 0.0 })
    );
    m.visible = false; scene.add(m); dustPool.push(m);
  }

  const sparkGeo = new THREE.OctahedronGeometry(0.11, 0);
  const sparkPool = [];
  for (let i = 0; i < 30; i++) {
    const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color: '#68f5ff', transparent: true, opacity: 0.0 }));
    m.visible = false; scene.add(m); sparkPool.push(m);
  }

  // 10 Loose Wet Cliff Pebbles that tumble & splash down Thunder Falls when Gary slips!
  const pebblePool = [];
  const pebMat = new THREE.MeshStandardMaterial({ color: '#46525a', roughness: 0.72 });
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.10 + hash01(i * 11) * 0.09, 0), pebMat);
    m.visible = false; scene.add(m); pebblePool.push(m);
  }

  // Triple 3D Claw Slash Arc
  const clawSlash = new THREE.Group();
  const slashMat = new THREE.MeshBasicMaterial({
    color: '#62f5ff', transparent: true, opacity: 0.0,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  for (let i = -1; i <= 1; i++) {
    const arc = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.96, 20, 1, -0.7, 1.4), slashMat);
    arc.position.set(i * 0.22, i * 0.16, 0); arc.rotation.z = deg(-32); clawSlash.add(arc);
  }
  clawSlash.visible = false; scene.add(clawSlash);

  // 3D Glowing Summoner Circle + Official Purrfect Harvest Game Cat PNG Hologram Emblems!
  const summonCircle = new THREE.Group();
  const rMat1 = new THREE.MeshBasicMaterial({ color: '#64f5ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const rMat2 = new THREE.MeshBasicMaterial({ color: '#ffe052', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const rOuter = new THREE.Mesh(new THREE.RingGeometry(2.15, 2.48, 36), rMat1); rOuter.rotation.x = -Math.PI / 2;
  const rInner = new THREE.Mesh(new THREE.RingGeometry(1.35, 1.56, 6), rMat2); rInner.rotation.x = -Math.PI / 2;
  summonCircle.add(rOuter, rInner);

  const emblemMeshes = [];
  const emblemKeys = ['ninja', 'knight'];
  emblemKeys.forEach((k, idx) => {
    const tex = gameCatPngMap[k];
    if (!tex) return;
    const em = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.15),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide })
    );
    em.position.set(idx === 0 ? -1.45 : 1.45, 1.35, 0);
    summonCircle.add(em);
    emblemMeshes.push(em);
  });
  summonCircle.visible = false; scene.add(summonCircle);

  let dustIdx = 0, sparkIdx = 0;

  function resetFrame() {
    dustIdx = 0; sparkIdx = 0;
    for (const m of dustPool) m.visible = false;
    for (const m of sparkPool) m.visible = false;
    for (const m of pebblePool) m.visible = false;
    clawSlash.visible = false;
    summonCircle.visible = false;
  }

  function emitDustBurst(t, tEvt, origin, count = 8, spread = 2.4, color = '#cfd8ce', dur = 0.72) {
    const dt = t - tEvt;
    if (dt < 0 || dt > dur) return;
    const u = dt / dur;
    for (let i = 0; i < count && dustIdx < dustPool.length; i++) {
      const m = dustPool[dustIdx++];
      const ang = (i / count) * Math.PI * 2 + hash01(i * 17 + tEvt * 13) * 0.7;
      const spd = spread * (0.55 + hash01(i * 31 + tEvt * 7) * 0.65);
      const lift = 1.3 + hash01(i * 19 + 3) * 1.4;
      const decel = 1 - Math.pow(1 - u, 2.2);
      m.visible = true;
      m.material.color.set(color);
      m.material.opacity = (1 - u) * (1 - u) * 0.72;
      m.position.set(
        origin[0] + Math.cos(ang) * spd * decel,
        Math.max(0.10, origin[1] + lift * u - 0.8 * u * u),
        origin[2] + Math.sin(ang) * spd * decel
      );
      m.scale.setScalar(0.55 + u * 2.0);
    }
  }

  function emitSparkBurst(t, tEvt, origin, count = 12, speed = 6.5, color = '#64f5ff', dur = 0.50) {
    const dt = t - tEvt;
    if (dt < 0 || dt > dur) return;
    const u = dt / dur;
    for (let i = 0; i < count && sparkIdx < sparkPool.length; i++) {
      const m = sparkPool[sparkIdx++];
      const az = (i / count) * Math.PI * 2 + hash01(i * 11 + tEvt) * 0.8;
      const el = -0.15 + hash01(i * 23 + 5) * 1.25;
      const sp = speed * (0.5 + hash01(i * 29 + 9) * 0.8);
      m.visible = true;
      m.material.color.set(color);
      m.material.opacity = 1 - u;
      m.position.set(
        origin[0] + Math.cos(az) * Math.cos(el) * sp * dt,
        Math.max(0.08, origin[1] + (Math.sin(el) * sp + 2.2) * dt - 0.5 * 18 * dt * dt),
        origin[2] + Math.sin(az) * Math.cos(el) * sp * dt
      );
      m.scale.setScalar((1 - u * 0.75) * 1.3);
      m.rotation.set(dt * 12, dt * 15, az);
    }
  }

  /** Loose cliff pebbles kicked off the mossy waterfall lip plunging into the gorge under real gravity! */
  function emitCliffPebbles(t, tSlip, origin) {
    const dt = t - tSlip;
    if (dt < 0 || dt > 2.4) return;
    for (let i = 0; i < pebblePool.length; i++) {
      const m = pebblePool[i];
      m.visible = true;
      const vx = (hash01(i * 17 + 1) - 0.5) * 2.4;
      const vy = 0.8 + hash01(i * 13 + 3) * 1.8;
      const vz = -1.8 - hash01(i * 23 + 7) * 2.4;
      m.position.set(
        origin[0] + vx * dt,
        origin[1] + vy * dt - 0.5 * 22.0 * dt * dt,
        origin[2] + vz * dt
      );
      m.rotation.set(dt * 9 + i, dt * 12, i);
    }
  }

  function showClawSlash(t, tEvt, pos, rotY = 0, scale = 1.25, color = '#62f5ff', dur = 0.34) {
    const dt = t - tEvt;
    if (dt < 0 || dt > dur) return;
    const u = dt / dur;
    clawSlash.visible = true;
    clawSlash.position.set(pos[0], pos[1], pos[2]);
    clawSlash.rotation.set(0, rotY, deg(lerp(-18, 12, u)));
    clawSlash.scale.setScalar(scale * (0.65 + ease('easeOutQuart', u) * 0.75));
    slashMat.color.set(color);
    slashMat.opacity = (1 - u) * 0.95;
  }

  function showSummonCircle(t, tEvt, pos, dur = 1.65) {
    const dt = t - tEvt;
    if (dt < 0 || dt > dur) return;
    const u = dt / dur;
    const env = Math.sin(Math.min(1, u * 3.5) * Math.PI * 0.5) * (1 - Math.pow(u, 2.2));
    summonCircle.visible = true;
    summonCircle.position.set(pos[0], pos[1] + 0.06, pos[2]);
    const sc = 0.35 + ease('easeOutBack', Math.min(1, u * 2.8)) * 0.85;
    summonCircle.scale.set(sc, 1, sc);
    rOuter.rotation.z = t * 3.4;
    rInner.rotation.z = -t * 5.2;
    rMat1.opacity = env * 0.95;
    rMat2.opacity = env * 0.85;
    for (const em of emblemMeshes) {
      em.material.opacity = env * 0.92;
      em.position.y = 1.15 + u * 0.65;
    }
  }

  return { resetFrame, emitDustBurst, emitSparkBurst, emitCliffPebbles, showClawSlash, showSummonCircle };
}
