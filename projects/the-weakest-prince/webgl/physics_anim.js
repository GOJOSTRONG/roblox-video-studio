// True Physics, Grounded Locomotion, Articulated Cat-Attack & Sculpted 3D Hair Engine
// Deterministic across parallel 6-VM shards: every bounce, shatter chunk, dust puff,
// cat leap parabola, hit-stop freeze, and hair pendulum evaluates purely as a function of `t`!

import * as THREE from 'three';
import { clamp, lerp, deg, ease, breathe, hash01 } from './anim_engine.js';

// =============================================================================
// 1. DETERMINISTIC RIGID-BODY BALLISTIC & MULTI-BOUNCE SOLVER
// =============================================================================

/** Solve exact initial velocity (vx, vy, vz) so a body launches from p0 and hits p1 at flightDur under gravity g. */
export function solveBallisticVelocity(p0, p1, flightDur, g = 24.0) {
  const T = Math.max(0.05, flightDur);
  return [
    (p1[0] - p0[0]) / T,
    (p1[1] - p0[1] + 0.5 * g * T * T) / T,
    (p1[2] - p0[2]) / T,
  ];
}

/**
 * Deterministic multi-bounce rigid body solver at elapsed time `dt >= 0`.
 * Returns { pos: [x,y,z], vel: [vx,vy,vz], rot: [rx,ry,rz], bounces, settled }
 */
export function evalBallisticBounce({
  p0,
  v0,
  dt,
  g = 26.0,
  floorY = 0.25,
  restitution = 0.42,
  friction = 0.62,
  rot0 = [0, 0, 0],
  omega = [0, 0, 0],
  maxBounces = 4,
}) {
  if (dt <= 0) {
    return { pos: [...p0], vel: [...v0], rot: [...rot0], bounces: 0, settled: false };
  }
  let x = p0[0], y = p0[1], z = p0[2];
  let vx = v0[0], vy = v0[1], vz = v0[2];
  let rx = rot0[0], ry = rot0[1], rz = rot0[2];
  let ox = omega[0], oy = omega[1], oz = omega[2];
  let rem = dt;
  let bounces = 0;
  let settled = false;

  for (let iter = 0; iter <= maxBounces && rem > 1e-5; iter++) {
    // Solve y + vy*tau - 0.5*g*tau^2 = floorY -> 0.5*g*tau^2 - vy*tau - (y - floorY) = 0
    const dy = Math.max(0, y - floorY);
    const disc = vy * vy + 2 * g * dy;
    const tHit = (vy + Math.sqrt(Math.max(0, disc))) / g;

    if (rem < tHit || iter === maxBounces) {
      const step = rem;
      x += vx * step;
      y = Math.max(floorY, y + vy * step - 0.5 * g * step * step);
      z += vz * step;
      vy -= g * step;
      rx += ox * step; ry += oy * step; rz += oz * step;
      if (y <= floorY + 0.002 && Math.abs(vy) < 0.8) {
        y = floorY; vy = 0; settled = true;
      }
      rem = 0;
      break;
    }

    // Advance to floor impact
    x += vx * tHit;
    y = floorY;
    z += vz * tHit;
    rx += ox * tHit; ry += oy * tHit; rz += oz * tHit;
    const vyImpact = vy - g * tHit;
    rem -= tHit;
    bounces++;

    // Bounce restitution & ground friction
    const nextVy = -vyImpact * restitution;
    vx *= friction;
    vz *= friction;
    ox *= 0.48; oy *= 0.65; oz *= 0.48;

    if (nextVy < 1.1) {
      // Rolling/sliding decel to stop on the floor
      const slideDecel = 9.0;
      const spd = Math.hypot(vx, vz);
      const tStop = spd > 1e-4 ? Math.min(rem, spd / slideDecel) : 0;
      if (spd > 1e-4) {
        const avg = Math.max(0, spd - 0.5 * slideDecel * tStop);
        x += (vx / spd) * avg * tStop;
        z += (vz / spd) * avg * tStop;
        rx += ox * tStop * 0.4;
        ry += oy * tStop * 0.4;
        rz += oz * tStop * 0.4;
      }
      vx = 0; vy = 0; vz = 0; y = floorY; settled = true;
      rem = 0;
      break;
    }
    vy = nextVy;
  }

  return { pos: [x, y, z], vel: [vx, vy, vz], rot: [rx, ry, rz], bounces, settled };
}

/**
 * 3-Frame Hit-Stop time warp: freezes action cleanly for `dur` seconds right at high-impact beats
 * while returning `hitFreeze` (0..1) so slash VFX & impact vibration pop hard!
 */
export function evalHitStop(t, impacts) {
  let shift = 0;
  let freeze = 0;
  let activeId = null;
  for (const imp of impacts) {
    const start = imp.t;
    const dur = imp.dur || 0.11;
    if (t >= start && t < start + dur) {
      freeze = 1.0 - (t - start) / dur;
      activeId = imp.id || 'hit';
      return { simT: start - shift, freeze, activeId };
    }
    if (t >= start + dur) shift += dur * 0.35; // gentle recovery shift without desyncing VO
  }
  return { simT: t, freeze: 0, activeId: null };
}

/** Deterministic camera trauma shake from impact beats [{ t, amp, decay }] */
export function evalCameraShake(t, shocks) {
  let sx = 0, sy = 0, sr = 0;
  for (let i = 0; i < shocks.length; i++) {
    const sh = shocks[i];
    const dt = t - sh.t;
    if (dt < 0 || dt > (sh.decay || 0.45)) continue;
    const env = Math.pow(1 - dt / (sh.decay || 0.45), 2);
    const a = sh.amp * env;
    sx += Math.sin(dt * 73 + i * 2.1) * a;
    sy += Math.cos(dt * 89 + i * 1.7) * a * 0.85;
    sr += Math.sin(dt * 61 + i * 3.3) * a * 0.08;
  }
  return { sx, sy, sr };
}

// =============================================================================
// 2. GROUNDED BIPEDAL CHARACTER RIG (Real Hand Sockets, Stride Footwork & Combat)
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
  const torso = find(/Torso$/);
  const head = find(/Head$/);
  const armL = find(/Arm_L$/);
  const armR = find(/Arm_R$/);
  const legL = find(/Leg_L$/);
  const legR = find(/Leg_R$/);
  const headMesh = find(/HeadMesh$/);

  // Real physical hand sockets right at left/right palms for zero-telekinesis prop gripping!
  const handSocketR = new THREE.Group();
  handSocketR.position.set(0, -1.46, 0.22);
  if (armR) armR.add(handSocketR);

  const handSocketL = new THREE.Group();
  handSocketL.position.set(0, -1.46, 0.22);
  if (armL) armL.add(handSocketL);

  // Real crown socket right on top of character's head!
  const crownSocket = new THREE.Group();
  crownSocket.position.set(0, 1.54, 0.0);
  if (head) head.add(crownSocket);

  glbScene.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    if (opts.hideShears && /Shears/i.test(o.name)) o.visible = false;
  });

  // Dynamic crisp face canvas texture (MUST fill warm Roblox skin tone beneath transparent face PNG!)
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
    const img = faceMap[expr] || faceMap.neutral || Object.values(faceMap)[0];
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

  /**
   * Pose character with grounded weight, hip/torso twist, foot-speed-locked walk stride,
   * crouch squash, recoil stagger, and smooth breathing!
   */
  function pose(t, cfg = {}) {
    const {
      x = 0, y = 0, z = 0, yaw = 0,
      lean = 0, roll = 0, twist = 0,
      crouch = 0, // 0..1 deep athletic knee crouch / dodge dip
      kneel = 0,  // 0..1 collapsed onto one knee
      walkDist = null, // Ground travel distance -> locks foot stride to exact floor contact!
      strideAmp = 0.72,
      aLx = 0, aLz = 0, aRx = 0, aRz = 0,
      lLx = null, lRx = null,
      headX = 0, headY = 0, headZ = 0,
      seed = 0,
    } = cfg;

    let strideL = lLx ?? 0;
    let strideR = lRx ?? 0;
    let walkBob = 0;
    let walkTwist = 0;
    let armSwingL = 0;
    let armSwingR = 0;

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
    const dropY = crouch * 1.15 + kneel * 0.92;

    root.position.set(x, y + walkBob - dropY * baseScale, z);
    root.rotation.set(0, yaw, roll);

    if (torso) {
      torso.position.y = baseTorsoY + br;
      torso.rotation.set(lean + crouch * 0.36 + kneel * 0.18, twist + walkTwist, 0);
    }
    if (head) {
      head.rotation.set(headX - crouch * 0.18 + br * 0.4, headY - (twist + walkTwist) * 0.45, headZ);
    }
    if (armL) {
      armL.rotation.set(aLx + armSwingL - br * 0.6, 0, aLz + 0.08 + crouch * 0.15);
    }
    if (armR) {
      armR.rotation.set(aRx + armSwingR + br * 0.6, 0, aRz - 0.08 - crouch * 0.15);
    }
    if (legL) {
      legL.position.y = baseLegLY + dropY * 0.25;
      legL.rotation.set(
        strideL + crouch * 0.55 + kneel * 1.15,
        0,
        crouch * 0.10
      );
    }
    if (legR) {
      legR.position.y = baseLegRY + dropY * 0.25;
      legR.rotation.set(
        strideR - crouch * 0.48 - kneel * 0.72,
        0,
        -crouch * 0.10
      );
    }
  }

  /** Compute realistic combat swing arm/torso/lean curve: Anticipation -> Explosive Whip -> Follow-Through -> Settle */
  function evalSwingProfile(p) {
    const u = clamp(p);
    if (u < 0.34) {
      // Wind-up anticipation coil back!
      const w = ease('easeInOutCubic', u / 0.34);
      return {
        armX: lerp(-0.55, -2.55, w),
        twist: lerp(0, -0.58, w),
        lean: lerp(0, -0.18, w),
        crouch: lerp(0, 0.28, w),
        impact: 0,
      };
    }
    if (u < 0.56) {
      // Explosive fast whip downward!
      const w = ease('easeInCubic', (u - 0.34) / 0.22);
      return {
        armX: lerp(-2.55, 0.42, w),
        twist: lerp(-0.58, 0.52, w),
        lean: lerp(-0.18, 0.36, w),
        crouch: lerp(0.28, 0.42, w),
        impact: w > 0.85 ? 1 : 0,
      };
    }
    // Follow-through & heavy recoil settle
    const w = ease('easeOutCubic', (u - 0.56) / 0.44);
    return {
      armX: lerp(0.42, -0.35, w),
      twist: lerp(0.52, 0.08, w),
      lean: lerp(0.36, 0.06, w),
      crouch: lerp(0.42, 0.08, w),
      impact: 0,
    };
  }

  return {
    root, glb: glbScene, torso, head, armL, armR, legL, legR,
    handSocketR, handSocketL, crownSocket,
    pose, setFace, evalSwingProfile, baseScale,
  };
}

// =============================================================================
// 3. BRAND-NEW SCULPTED 3D HAIR FOR CHLOE (Multi-Lock Volume + Physics Twin-Tails!)
// =============================================================================

export function upgradeChloeHair3D(chloeRig) {
  if (!chloeRig || !chloeRig.head) return { updateHair() {} };

  // Strip old flat cap & barcode sliver bangs cleanly!
  chloeRig.head.traverse((o) => {
    if (o.isMesh && /Chloe_(Back|Bang|Bob|Cap|PinkClip)/i.test(o.name)) {
      o.visible = false;
    }
  });

  const hairGrp = new THREE.Group();
  hairGrp.name = 'Chloe_SculptedHair3D';
  chloeRig.head.add(hairGrp);

  // Rich chestnut-chocolate multi-tone hair materials that catch key & rim light cleanly!
  const hairMain = new THREE.MeshStandardMaterial({ color: '#5c3322', roughness: 0.42, metalness: 0.08 });
  const hairHighlight = new THREE.MeshStandardMaterial({ color: '#7d4932', roughness: 0.36, metalness: 0.12 });
  const hairDeep = new THREE.MeshStandardMaterial({ color: '#422216', roughness: 0.48, metalness: 0.06 });
  const scrunchieMat = new THREE.MeshStandardMaterial({ color: '#ff4e88', roughness: 0.35, metalness: 0.1 });
  const starClipMat = new THREE.MeshStandardMaterial({ color: '#ffd94a', roughness: 0.22, metalness: 0.78 });

  // Helper: build a smooth tapered 3D curved hair lock along CatmullRomCurve3!
  function buildHairLock(pts, rStart, rEnd, mat = hairMain, segs = 12, radSegs = 7) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const geo = new THREE.TubeGeometry(curve, segs, 1.0, radSegs, false);
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const ringIdx = Math.floor(i / (radSegs + 1));
      const u = ringIdx / segs;
      const center = curve.getPointAt(clamp(u, 0, 1));
      // Plump middle-body taper with sharp stylish anime/Roblox tip!
      const bulge = Math.sin(u * Math.PI) * 0.25 + 1.0;
      const rad = lerp(rStart, rEnd, Math.pow(u, 1.15)) * bulge;
      v.fromBufferAttribute(pos, i).sub(center).multiplyScalar(rad).add(center);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    return m;
  }

  // 1. Sculpted Volumetric Crown Dome + Parted Wave Crests (replaces flat scalp cap!)
  const crownDome = new THREE.Mesh(new THREE.SphereGeometry(0.92, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMain);
  crownDome.position.set(0, 0.82, -0.04);
  crownDome.scale.set(1.06, 0.96, 1.04);
  crownDome.castShadow = true;
  hairGrp.add(crownDome);

  // Two distinct parted crown volume waves on top of her head!
  hairGrp.add(buildHairLock([[-0.08, 1.56, 0.10], [-0.46, 1.52, 0.08], [-0.84, 1.18, 0.02]], 0.22, 0.16, hairHighlight));
  hairGrp.add(buildHairLock([[0.06, 1.58, 0.12], [0.48, 1.54, 0.10], [0.85, 1.18, 0.02]], 0.24, 0.17, hairHighlight));

  // 2. Sculpted Swept 3D Side-Part Bangs (curved cleanly above her eyebrows/glasses!)
  const bangConfigs = [
    [[0.22, 1.54, 0.45], [-0.08, 1.38, 0.78], [-0.36, 1.12, 0.82], [-0.54, 0.95, 0.76]],
    [[0.36, 1.50, 0.42], [0.16, 1.34, 0.80], [0.02, 1.12, 0.83], [-0.08, 0.98, 0.79]],
    [[0.46, 1.46, 0.36], [0.42, 1.30, 0.78], [0.34, 1.10, 0.82], [0.28, 0.96, 0.78]],
    [[-0.28, 1.48, 0.40], [-0.54, 1.28, 0.74], [-0.68, 1.04, 0.75], [-0.74, 0.82, 0.68]],
    [[0.58, 1.42, 0.26], [0.72, 1.22, 0.66], [0.76, 0.96, 0.68], [0.74, 0.74, 0.60]],
  ];
  bangConfigs.forEach((pts, idx) => {
    hairGrp.add(buildHairLock(pts, 0.16, 0.035, idx % 2 === 0 ? hairHighlight : hairMain, 10, 6));
  });

  // 3. Distinct Cheek-Framing 3D Side Locks curving cleanly down past her jaw!
  for (const s of [-1, 1]) {
    hairGrp.add(buildHairLock(
      [[s * 0.74, 1.32, 0.15], [s * 0.94, 0.92, 0.32], [s * 0.92, 0.45, 0.38], [s * 0.76, 0.12, 0.44]],
      0.19, 0.05, hairMain, 12, 7
    ));
    hairGrp.add(buildHairLock(
      [[s * 0.78, 1.24, -0.10], [s * 0.98, 0.82, 0.02], [s * 0.94, 0.38, 0.08], [s * 0.80, 0.06, 0.16]],
      0.20, 0.06, hairDeep, 10, 6
    ));
  }

  // 4. Volumetric Sculpted 3D Back Hair Wrap (covers back of head cleanly from 3/4 & rear angles!)
  for (let i = -2; i <= 2; i++) {
    const bx = i * 0.34;
    const bz = -0.78 + Math.abs(i) * 0.10;
    hairGrp.add(buildHairLock(
      [[bx * 0.7, 1.34, bz * 0.6], [bx, 0.96, bz - 0.12], [bx * 1.05, 0.48, bz - 0.16], [bx * 0.95, 0.10, bz - 0.06]],
      0.26, 0.10, i % 2 === 0 ? hairMain : hairDeep, 10, 6
    ));
  }

  // 5. Articulated 3D High Twin-Tails with Glossy Pink Scrunchies & Gold Star Clips!
  const twinPivots = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group();
    piv.position.set(s * 0.88, 1.22, -0.22);
    hairGrp.add(piv);

    // Glossy coral-pink 3D scrunchie tie
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.095, 10, 14), scrunchieMat);
    tie.rotation.y = s * deg(55);
    tie.castShadow = true;
    piv.add(tie);

    // Cute gold star clip accent on right front bang side
    if (s === 1) {
      const clip = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), starClipMat);
      clip.scale.set(1.2, 1.2, 0.45);
      clip.position.set(0.58, 1.24, 0.72);
      hairGrp.add(clip);
    }

    // 3 voluminous curved sculpted 3D locks per twin-tail (distinct billowing silhouette!)
    piv.add(buildHairLock(
      [[0, 0, 0], [s * 0.48, 0.16, -0.18], [s * 0.78, -0.45, -0.34], [s * 0.62, -1.18, -0.24], [s * 0.78, -1.68, -0.10]],
      0.26, 0.06, hairMain, 14, 7
    ));
    piv.add(buildHairLock(
      [[0, 0.04, 0.06], [s * 0.36, 0.24, -0.02], [s * 0.60, -0.35, -0.10], [s * 0.48, -1.04, 0.02], [s * 0.56, -1.48, 0.14]],
      0.20, 0.045, hairHighlight, 12, 6
    ));
    piv.add(buildHairLock(
      [[0, -0.04, -0.06], [s * 0.42, 0.02, -0.34], [s * 0.70, -0.58, -0.52], [s * 0.58, -1.26, -0.42]],
      0.22, 0.055, hairDeep, 12, 6
    ));
    twinPivots.push({ piv, side: s });
  }

  // Cute ahoge sprout at the crown part for extra silhouette charm!
  hairGrp.add(buildHairLock([[0.0, 1.58, 0.04], [0.16, 1.92, 0.12], [0.42, 1.84, 0.18]], 0.08, 0.02, hairHighlight, 8, 5));

  return {
    hairGrp,
    updateHair(t, bounce = 0, shock = 0) {
      for (const tp of twinPivots) {
        const sway = Math.sin(t * 4.2 + tp.side * 0.6) * 0.08;
        const flare = shock * 0.55 + Math.abs(bounce) * 0.24;
        tp.piv.rotation.z = tp.side * flare + sway;
        tp.piv.rotation.x = -shock * 0.25 + Math.cos(t * 5.0) * 0.06;
      }
    },
  };
}

// =============================================================================
// 4. ARTICULATED 4-PAW CAT FIGHTER RIG (Real Gallop, Stalk, Parabolic Pounce & Claw Slash!)
// =============================================================================

export function createCatFighterRig(catGLBScene, style = 'shadow', baseScale = 0.70) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);
  catGLBScene.scale.setScalar(baseScale);
  bodyPivot.add(catGLBScene);

  // Locate articulated cat anatomy cleanly across both cosmic_cat_v3 & gala_cat_v3!
  const paws = { fl: null, fr: null, bl: null, br: null };
  const ears = [];
  const tails = [];

  catGLBScene.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      o.material = o.material.clone();
      const nm = o.name;

      if (style === 'shadow') {
        if (/Collar/i.test(nm)) {
          o.material.color.set('#e02638'); // Sterling's crimson red scarf collar!
          o.material.roughness = 0.72;
        } else if (/Bell/i.test(nm)) {
          o.material.color.set('#ffdb4d');
          o.material.emissive = new THREE.Color('#ffaa00');
          o.material.emissiveIntensity = 0.35;
        } else if (/Body|Ear|Tail|Paw/i.test(nm)) {
          o.material.color.set('#2e1c5a');
          o.material.emissive = new THREE.Color('#221048');
          o.material.emissiveIntensity = 0.52;
        }
      } else if (style === 'tabby') {
        if (/Bell/i.test(nm)) {
          o.material.color.set('#5ef5ff');
          o.material.emissive = new THREE.Color('#30c8ff');
          o.material.emissiveIntensity = 0.5;
        } else if (/Body|Ear|Tail|Paw/i.test(nm)) {
          o.material.map = null;
          o.material.color.set('#ff9e38'); // Bright vibrant ginger tabby!
          o.material.emissive = new THREE.Color('#7a3200');
          o.material.emissiveIntensity = 0.25;
          o.material.roughness = 0.55;
        }
      } else if (style === 'tuxedo') {
        if (/Bell/i.test(nm)) {
          o.material.color.set('#ff66aa');
          o.material.emissive = new THREE.Color('#ff3388');
          o.material.emissiveIntensity = 0.45;
        } else if (/Paw/i.test(nm)) {
          o.material.map = null;
          o.material.color.set('#ffffff'); // Crisp snow-white tuxedo mittens!
        } else if (/Body|Ear|Tail/i.test(nm)) {
          o.material.map = null;
          o.material.color.set('#2c4482'); // Crisp royal midnight-blue cat!
          o.material.emissive = new THREE.Color('#16244a');
          o.material.emissiveIntensity = 0.32;
          o.material.roughness = 0.52;
        }
      }
    }

    // Bind anatomical parts
    const nm = o.name;
    if (/Paw_FL|Paw_-0\.3_-0\.28/i.test(nm)) paws.fl = o;
    else if (/Paw_FR|Paw_0\.3_-0\.28/i.test(nm)) paws.fr = o;
    else if (/Paw_BL|Paw_-0\.3_0\.28/i.test(nm)) paws.bl = o;
    else if (/Paw_BR|Paw_0\.3_0\.28/i.test(nm)) paws.br = o;
    else if (/Ear/i.test(nm)) ears.push({ o, baseY: o.position.y, baseRotX: o.rotation.x });
    else if (/Tail/i.test(nm)) tails.push({ o, baseRotX: o.rotation.x, baseRotZ: o.rotation.z });
  });

  // Glowing battle eyes & summoner aura (turns bright cyan-violet during attack leaps!)
  const eyeColor = style === 'shadow' ? '#62f5ff' : (style === 'tabby' ? '#ffe44d' : '#ff66aa');
  const eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor });
  const battleEyes = new THREE.Group();
  for (const ex of [-0.22, 0.22]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), eyeMat);
    e.position.set(ex * baseScale, 0.88 * baseScale, 0.64 * baseScale);
    battleEyes.add(e);
  }
  battleEyes.visible = false;
  bodyPivot.add(battleEyes);

  // Subtle glowing battle claws right on front paws when pouncing!
  const clawMat = new THREE.MeshBasicMaterial({ color: eyeColor, transparent: true, opacity: 0.9 });
  const clawGrp = new THREE.Group();
  for (const cx of [-0.24, 0.24]) {
    for (const ci of [-0.06, 0, 0.06]) {
      const cl = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.26, 5), clawMat);
      cl.rotation.x = Math.PI / 2;
      cl.position.set((cx + ci) * baseScale, 0.26 * baseScale, 0.68 * baseScale);
      clawGrp.add(cl);
    }
  }
  clawGrp.visible = false;
  bodyPivot.add(clawGrp);

  if (style === 'shadow') {
    const aura = new THREE.PointLight('#64e4ff', 2.2, 6.5, 1.5);
    aura.position.set(0, 0.65, 0.35);
    bodyPivot.add(aura);
  }

  function animateParts(t, { fl = 0, fr = 0, bl = 0, br = 0, earPin = 0, tailSpeed = 4.5, tailAmp = 0.28, battle = false }) {
    if (paws.fl) paws.fl.rotation.x = fl;
    if (paws.fr) paws.fr.rotation.x = fr;
    if (paws.bl) paws.bl.rotation.x = bl;
    if (paws.br) paws.br.rotation.x = br;
    for (const er of ears) er.o.rotation.x = er.baseRotX - earPin;
    for (const tl of tails) {
      tl.o.rotation.z = tl.baseRotZ + Math.sin(t * tailSpeed) * tailAmp;
      tl.o.rotation.x = tl.baseRotX + Math.cos(t * tailSpeed * 0.7) * 0.14;
    }
    battleEyes.visible = battle;
    clawGrp.visible = battle;
  }

  /** Grounded idle / alert sit */
  function sit(t, x, y, z, yaw, alert = 0) {
    root.visible = true;
    root.position.set(x, y, z);
    root.rotation.set(0, yaw, 0);
    bodyPivot.rotation.set(0, 0, 0);
    bodyPivot.scale.set(1 + alert * 0.06, 1 - alert * 0.12 + breathe(t, 2.0, 0.025), 1 + alert * 0.08);
    animateParts(t, { earPin: alert * 0.35, tailSpeed: 3.5 + alert * 6, tailAmp: 0.25, battle: alert > 0.5 });
  }

  /** True 4-legged bounding gallop along ground (stride matched to ground distance `dist`!) */
  function gallop(t, x, y, z, yaw, dist, battle = false) {
    root.visible = true;
    const ph = dist * 3.8;
    const bound = Math.max(0, Math.sin(ph));
    root.position.set(x, y + bound * 0.26, z);
    root.rotation.set(0, yaw, 0);
    bodyPivot.rotation.set(Math.cos(ph) * 0.22, 0, 0);
    bodyPivot.scale.set(0.94 + (1 - bound) * 0.08, 0.92 + bound * 0.14, 1.06 + bound * 0.08);
    animateParts(t, {
      fl: -Math.sin(ph) * 0.85,
      fr: -Math.sin(ph + 0.3) * 0.85,
      bl: Math.sin(ph) * 0.85,
      br: Math.sin(ph + 0.3) * 0.85,
      earPin: battle ? 0.42 : 0.12,
      tailSpeed: 10, tailAmp: 0.22, battle,
    });
  }

  /** Predatory stalk crouch coiled before spring launch! */
  function crouch(t, x, y, z, yaw, tension = 1.0) {
    root.visible = true;
    const tremble = Math.sin(t * 42) * 0.02 * tension;
    root.position.set(x + tremble, y, z);
    root.rotation.set(0, yaw, 0);
    bodyPivot.rotation.set(0.14 * tension, 0, 0);
    bodyPivot.scale.set(1 + 0.14 * tension, 1 - 0.26 * tension, 1 + 0.18 * tension);
    animateParts(t, {
      fl: -0.45 * tension, fr: -0.45 * tension,
      bl: 0.55 * tension, br: 0.55 * tension,
      earPin: 0.52 * tension, tailSpeed: 14, tailAmp: 0.36, battle: true,
    });
  }

  /**
   * TRUE BALLISTIC POUNCE LEAP: obeys Newtonian gravity `g` from `p0` to `p1` over `flightDur`!
   * Aligns cat's pitch dynamically along velocity vector + stretch in midair + claw strike at arrival!
   */
  function pounce(t, p0, p1, dt, flightDur, g = 28.0, backflipSpin = 0) {
    root.visible = true;
    const v0 = solveBallisticVelocity(p0, p1, flightDur, g);
    const tau = clamp(dt, 0, flightDur);
    const px = p0[0] + v0[0] * tau;
    const py = p0[1] + v0[1] * tau - 0.5 * g * tau * tau;
    const pz = p0[2] + v0[2] * tau;
    const vx = v0[0], vy = v0[1] - g * tau, vz = v0[2];
    const hSpd = Math.hypot(vx, vz);
    const yaw = Math.atan2(vx, vz);
    const velPitch = -Math.atan2(vy, Math.max(0.5, hSpd)) * 0.65;

    root.position.set(px, py, pz);
    root.rotation.set(0, yaw, 0);
    bodyPivot.rotation.set(velPitch + backflipSpin * (tau / flightDur) * Math.PI * 2, 0, 0);

    // Squash-and-stretch on launch & landing!
    const u = tau / flightDur;
    const stretch = Math.sin(u * Math.PI);
    bodyPivot.scale.set(1 - stretch * 0.14, 1 + stretch * 0.16, 1 + stretch * 0.24);

    animateParts(t, {
      fl: -1.15, fr: -1.15, bl: 0.95, br: 0.95,
      earPin: 0.55, tailSpeed: 16, tailAmp: 0.25, battle: true,
    });
    return { pos: [px, py, pz], vel: [vx, vy, vz], yaw };
  }

  return { root, bodyPivot, sit, gallop, crouch, pounce };
}

// =============================================================================
// 5. DETERMINISTIC PHYSICS VFX POOL (Dust Puffs, Sparks, 14-Chunk Shatter, Claw Slash & Summon Circle)
// =============================================================================

export function createPhysicsVFX(scene) {
  // --- A. 3D Dust Puff Pool (36 rising expanding dust clouds!) ---
  const dustGeo = new THREE.IcosahedronGeometry(0.28, 1);
  const dustPool = [];
  for (let i = 0; i < 36; i++) {
    const m = new THREE.Mesh(
      dustGeo,
      new THREE.MeshStandardMaterial({ color: '#d8ddd8', roughness: 0.95, transparent: true, opacity: 0.0 })
    );
    m.visible = false;
    scene.add(m);
    dustPool.push(m);
  }

  // --- B. 3D Spark Shard Pool (28 bright radial impact sparks!) ---
  const sparkGeo = new THREE.OctahedronGeometry(0.11, 0);
  const sparkPool = [];
  for (let i = 0; i < 28; i++) {
    const m = new THREE.Mesh(
      sparkGeo,
      new THREE.MeshBasicMaterial({ color: '#68f5ff', transparent: true, opacity: 0.0 })
    );
    m.visible = false;
    scene.add(m);
    sparkPool.push(m);
  }

  // --- C. 3D Triple Claw Slash Arcs (Cat attack contact slash!) ---
  const clawSlash = new THREE.Group();
  const slashMat = new THREE.MeshBasicMaterial({
    color: '#62f5ff', transparent: true, opacity: 0.0,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  for (let i = -1; i <= 1; i++) {
    const arc = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.06, 20, 1, -0.7, 1.4), slashMat);
    arc.position.set(i * 0.24, i * 0.18, 0);
    arc.rotation.z = deg(-32);
    clawSlash.add(arc);
  }
  clawSlash.visible = false;
  scene.add(clawSlash);

  // --- D. 3D Glowing Cat Summoner Runic Circle (rotates under Gary on snap!) ---
  const summonCircle = new THREE.Group();
  const ringMat1 = new THREE.MeshBasicMaterial({
    color: '#64f5ff', transparent: true, opacity: 0.0,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const ringMat2 = new THREE.MeshBasicMaterial({
    color: '#a862ff', transparent: true, opacity: 0.0,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const rOuter = new THREE.Mesh(new THREE.RingGeometry(2.15, 2.45, 36), ringMat1);
  rOuter.rotation.x = -Math.PI / 2;
  const rInner = new THREE.Mesh(new THREE.RingGeometry(1.35, 1.55, 6), ringMat2);
  rInner.rotation.x = -Math.PI / 2;
  const rPillar = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.2, 3.2, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#7a52ff', transparent: true, opacity: 0.0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    })
  );
  rPillar.position.y = 1.6;
  summonCircle.add(rOuter, rInner, rPillar);
  summonCircle.visible = false;
  scene.add(summonCircle);

  // --- E. Dizzy Stars Halo (spins above humbled Briggs!) ---
  const dizzyStars = new THREE.Group();
  const dStarMat = new THREE.MeshBasicMaterial({ color: '#ffe44d' });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), dStarMat);
    st.position.set(Math.cos(a) * 0.65, 0, Math.sin(a) * 0.65);
    dizzyStars.add(st);
  }
  dizzyStars.visible = false;
  scene.add(dizzyStars);

  let dustIdx = 0;
  let sparkIdx = 0;

  function resetFrame() {
    dustIdx = 0;
    sparkIdx = 0;
    for (const m of dustPool) m.visible = false;
    for (const m of sparkPool) m.visible = false;
    clawSlash.visible = false;
    summonCircle.visible = false;
    dizzyStars.visible = false;
  }

  /** Emit deterministic dust cloud burst at (origin) for event timestamp tEvt */
  function emitDustBurst(t, tEvt, origin, count = 8, spread = 2.6, color = '#d6dcd6', dur = 0.72) {
    const dt = t - tEvt;
    if (dt < 0 || dt > dur) return;
    const u = dt / dur;
    for (let i = 0; i < count && dustIdx < dustPool.length; i++) {
      const m = dustPool[dustIdx++];
      const ang = (i / count) * Math.PI * 2 + hash01(i * 17 + tEvt * 13) * 0.7;
      const spd = spread * (0.55 + hash01(i * 31 + tEvt * 7) * 0.65);
      const lift = 1.4 + hash01(i * 19 + 3) * 1.4;
      const decel = 1 - Math.pow(1 - u, 2.2);
      m.visible = true;
      m.material.color.set(color);
      m.material.opacity = (1 - u) * (1 - u) * 0.72;
      m.position.set(
        origin[0] + Math.cos(ang) * spd * decel,
        Math.max(0.12, origin[1] + lift * u - 0.8 * u * u),
        origin[2] + Math.sin(ang) * spd * decel
      );
      m.scale.setScalar(0.55 + u * 2.1);
      m.rotation.set(u * 2, ang, u * 1.5);
    }
  }

  /** Emit deterministic radial sparks with real gravity droop! */
  function emitSparkBurst(t, tEvt, origin, count = 12, speed = 6.5, color = '#64f5ff', dur = 0.52) {
    const dt = t - tEvt;
    if (dt < 0 || dt > dur) return;
    const u = dt / dur;
    for (let i = 0; i < count && sparkIdx < sparkPool.length; i++) {
      const m = sparkPool[sparkIdx++];
      const az = (i / count) * Math.PI * 2 + hash01(i * 11 + tEvt) * 0.8;
      const el = -0.2 + hash01(i * 23 + 5) * 1.3;
      const sp = speed * (0.5 + hash01(i * 29 + 9) * 0.8);
      const vx = Math.cos(az) * Math.cos(el) * sp;
      const vy = Math.sin(el) * sp + 2.4;
      const vz = Math.sin(az) * Math.cos(el) * sp;
      m.visible = true;
      m.material.color.set(color);
      m.material.opacity = (1 - u);
      m.position.set(
        origin[0] + vx * dt,
        Math.max(0.08, origin[1] + vy * dt - 0.5 * 18 * dt * dt),
        origin[2] + vz * dt
      );
      m.scale.setScalar((1 - u * 0.75) * 1.35);
      m.rotation.set(dt * 12, dt * 15, az);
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

  function showSummonCircle(t, tEvt, pos, dur = 1.4) {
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
    ringMat1.opacity = env * 0.95;
    ringMat2.opacity = env * 0.85;
    rPillar.material.opacity = env * 0.30;
  }

  function showDizzyStars(t, pos) {
    dizzyStars.visible = true;
    dizzyStars.position.set(pos[0], pos[1], pos[2]);
    dizzyStars.rotation.y = t * 4.5;
  }

  return { resetFrame, emitDustBurst, emitSparkBurst, showClawSlash, showSummonCircle, showDizzyStars };
}
