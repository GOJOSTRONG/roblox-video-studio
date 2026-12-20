// 1:1 Official Purrfect Harvest Game Cat 3D Articulated Fighters!
// Faithfully modeled from PurrfectHarvest_Promo/Assets/Individual_PNGs/Cats/:
//   1. Barn_Tabby   (Loyal Guide Cat + King Sterling's crimson red scarf collar)
//   2. Ninja_Cat    (Charcoal shinobi cat + bright red 3D headband with fluttering ties + silver shuriken collar)
//   3. Knight_Cat   (Steel armored knight cat + 5-slit visor helm + crimson crest plume + gold heraldic shield!)
// Full 4-paw gallop physics, velocity-aligned parabolic leaps, squash-and-stretch, and dynamic ear/tail/headband motion!

import * as THREE from 'three';
import { clamp, deg, breathe } from './anim_engine.js';
import { solveBallisticVelocity } from './physics_anim.js';

/** Bake crisp pixel-accurate Purrfect Harvest cat face texture on HTML5 Canvas2D! */
function bakeGameCatFaceTex(kind, angry = false) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');

  const bodyCol = kind === 'tabby' ? '#9e8f85' : (kind === 'ninja' ? '#565c66' : '#9096a0');
  g.fillStyle = bodyCol;
  g.fillRect(0, 0, 512, 512);

  // Subtle top shading & species markings matching official game PNGs!
  if (kind === 'tabby') {
    // Classic Barn_Tabby forehead dark brown M-stripes!
    g.fillStyle = '#64544a';
    g.fillRect(156, 46, 200, 30);
    g.fillRect(156, 46, 36, 78);
    g.fillRect(238, 46, 36, 86);
    g.fillRect(320, 46, 36, 78);
  } else if (kind === 'ninja') {
    // Dark shinobi forehead stripes under red headband
    g.fillStyle = '#383d46';
    g.fillRect(160, 44, 34, 42);
    g.fillRect(239, 44, 34, 48);
    g.fillRect(318, 44, 34, 42);
  } else if (kind === 'knight') {
    // Cool steel visor lip shading at top
    g.fillStyle = '#757c86';
    g.fillRect(0, 0, 512, 118);
  }

  // Iconic Purrfect Harvest Blocky Pixel Eyes (crisp white outer sclera + deep dark pupil + white catchlight!)
  const drawEye = (cx) => {
    const cy = 256;
    const w = 108, h = angry ? 104 : 124;
    g.fillStyle = '#ffffff';
    g.fillRect(cx - w / 2, cy - h / 2, w, h);
    g.fillStyle = '#1b1d28';
    const px = cx < 256 ? cx - 22 : cx - 44;
    g.fillRect(px, cy - h / 2 + 8, 66, h - 12);
    // Crisp square pixel catchlight!
    g.fillStyle = '#ffffff';
    g.fillRect(px + 10, cy - h / 2 + 22, 22, 22);
    if (angry) {
      // Fierce slanted battle brow lid
      g.fillStyle = bodyCol;
      g.beginPath();
      if (cx < 256) {
        g.moveTo(cx - w / 2 - 4, cy - h / 2 - 4);
        g.lineTo(cx + w / 2 + 6, cy - h / 2 - 4);
        g.lineTo(cx + w / 2 + 6, cy - h / 2 + 34);
      } else {
        g.moveTo(cx - w / 2 - 6, cy - h / 2 - 4);
        g.lineTo(cx + w / 2 + 4, cy - h / 2 - 4);
        g.lineTo(cx - w / 2 - 6, cy - h / 2 + 34);
      }
      g.closePath();
      g.fill();
    }
  };
  drawEye(158);
  drawEye(354);

  // Cute signature pink cheek blush bars!
  g.fillStyle = '#e588a2';
  g.fillRect(62, 318, 56, 26);
  g.fillRect(394, 318, 56, 26);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

/** Bake striped side fur texture for Barn_Tabby / armor panels for Knight_Cat */
function bakeSideTex(kind) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  if (kind === 'tabby') {
    g.fillStyle = '#9e8f85'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#64544a';
    for (const y of [48, 108, 168]) g.fillRect(60, y, 136, 22);
  } else if (kind === 'ninja') {
    g.fillStyle = '#565c66'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#383d46'; g.fillRect(0, 190, 256, 30);
  } else {
    g.fillStyle = '#9096a0'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#68707a'; g.lineWidth = 10;
    g.strokeRect(12, 12, 232, 232);
    g.fillStyle = '#e8bd38';
    g.fillRect(24, 104, 24, 48);
    g.fillRect(208, 104, 24, 48);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Build a 1:1 Voxel-Accurate Articulated 3D Purrfect Harvest Game Cat!
 * kind: 'tabby' (Barn_Tabby) | 'ninja' (Ninja_Cat) | 'knight' (Knight_Cat)
 */
export function buildGameCat3D(kind = 'tabby', baseScale = 0.74) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const mainColor = kind === 'tabby' ? '#9e8f85' : (kind === 'ninja' ? '#565c66' : '#9096a0');
  const stripeColor = kind === 'tabby' ? '#64544a' : (kind === 'ninja' ? '#363b44' : '#636a76');
  const creamMat = new THREE.MeshStandardMaterial({ color: '#fff4e6', roughness: 0.65 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: '#ffa0a8', roughness: 0.55 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#2b242a', roughness: 0.6 });
  const bodyMat = new THREE.MeshStandardMaterial({
    color: mainColor, roughness: kind === 'knight' ? 0.34 : 0.68, metalness: kind === 'knight' ? 0.55 : 0.05,
  });
  const sideMat = new THREE.MeshStandardMaterial({
    map: bakeSideTex(kind), roughness: kind === 'knight' ? 0.34 : 0.68, metalness: kind === 'knight' ? 0.55 : 0.05,
  });
  const stripeMat = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.62 });

  const faceCalmTex = bakeGameCatFaceTex(kind, false);
  const faceAngryTex = bakeGameCatFaceTex(kind, true);
  const faceMat = new THREE.MeshStandardMaterial({ map: faceCalmTex, roughness: 0.52 });

  // 1. Iconic Blocky Voxel Body Cube (1.08 x 0.96 x 1.18, center y = 0.72)
  const bodyMats = [sideMat, sideMat, bodyMat, bodyMat, faceMat, bodyMat];
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.96, 1.18), bodyMats);
  body.position.set(0, 0.74, 0);
  body.castShadow = true; body.receiveShadow = true;
  bodyPivot.add(body);

  // 2. Protruding Cream Voxel Muzzle + Cute Pink Nose + Tiny Mouth!
  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.16), creamMat);
  muzzle.position.set(0, 0.50, 0.64); muzzle.castShadow = true; bodyPivot.add(muzzle);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.06), pinkMat);
  nose.position.set(0, 0.56, 0.73); bodyPivot.add(nose);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.04), darkMat);
  mouth.position.set(0, 0.45, 0.73); bodyPivot.add(mouth);

  // 3. Stepped Voxel Cat Ears (exact 2-tier pixel step + peach inner triangles!)
  const ears = [];
  for (const sx of [-0.34, 0.34]) {
    const ep = new THREE.Group();
    ep.position.set(sx, 1.22, 0.22);
    const eOuter = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.16), bodyMat);
    eOuter.position.y = 0.14; eOuter.castShadow = true; ep.add(eOuter);
    const eTip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.16), bodyMat);
    eTip.position.set(sx > 0 ? 0.06 : -0.06, 0.34, 0); ep.add(eTip);
    const eInner = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.05), pinkMat);
    eInner.position.set(0, 0.13, 0.08); ep.add(eInner);
    bodyPivot.add(ep);
    ears.push(ep);
  }

  // 4. 4 Articulated Blocky Legs with Mittens & Stripes!
  const makeLeg = (lx, lz) => {
    const piv = new THREE.Group();
    piv.position.set(lx, 0.30, lz);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.20, 0.26), bodyMat);
    upper.position.y = -0.10; upper.castShadow = true; piv.add(upper);
    if (kind === 'tabby') {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.28), stripeMat);
      band.position.y = -0.14; piv.add(band);
    }
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.12, 0.28), creamMat);
    paw.position.y = -0.24; paw.castShadow = true; piv.add(paw);
    bodyPivot.add(piv);
    return piv;
  };
  const paws = {
    fl: makeLeg(-0.30, 0.34),
    fr: makeLeg(0.30, 0.34),
    bl: makeLeg(-0.30, -0.34),
    br: makeLeg(0.30, -0.34),
  };

  // 5. Articulated Upright Striped Voxel Tail!
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.92, -0.58);
  const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.88, 0.20), bodyMat);
  tailMesh.position.set(0, 0.44, -0.08); tailMesh.castShadow = true; tailPivot.add(tailMesh);
  for (const ty of [0.22, 0.50, 0.74]) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.10, 0.22), stripeMat);
    st.position.set(0, ty, -0.08); tailPivot.add(st);
  }
  bodyPivot.add(tailPivot);

  // 6. SIGNATURE OFFICIAL GAME ACCESSORIES PER SPECIES!
  const ribbons = [];
  if (kind === 'tabby') {
    // King Sterling's crimson red scarf collar + gleaming gold cat bell!
    const scarfMat = new THREE.MeshStandardMaterial({ color: '#d82234', roughness: 0.78 });
    const collar = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.14, 1.24), scarfMat);
    collar.position.set(0, 0.32, 0); bodyPivot.add(collar);
    const knot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.14), scarfMat);
    knot.position.set(0.22, 0.22, 0.62); knot.rotation.z = deg(-18); bodyPivot.add(knot);
    const bell = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.18, 0.14),
      new THREE.MeshStandardMaterial({ color: '#ffda44', roughness: 0.22, metalness: 0.85 })
    );
    bell.position.set(0, 0.26, 0.64); bodyPivot.add(bell);
  } else if (kind === 'ninja') {
    // Bright Red 3D Shinobi Headband wrapping all 4 sides + Dual Fluttering Rear Ties + Silver Shuriken!
    const redBandMat = new THREE.MeshStandardMaterial({ color: '#e2323c', roughness: 0.58 });
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.16, 1.26), redBandMat);
    band.position.set(0, 1.12, 0); band.castShadow = true; bodyPivot.add(band);
    for (const s of [-1, 1]) {
      const rp = new THREE.Group();
      rp.position.set(s * 0.14, 1.10, -0.64);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.10, 0.58), redBandMat);
      tail.position.set(0, 0, -0.28); tail.rotation.y = s * deg(16); rp.add(tail);
      bodyPivot.add(rp);
      ribbons.push({ rp, side: s });
    }
    // Shinobi chest strap + 3D Silver Shuriken Charm!
    const belt = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.12, 1.22), stripeMat);
    belt.position.set(0, 0.32, 0); bodyPivot.add(belt);
    const shurMat = new THREE.MeshStandardMaterial({ color: '#dce6f2', roughness: 0.22, metalness: 0.88 });
    const sh1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.06), shurMat);
    sh1.position.set(0.18, 0.28, 0.64); bodyPivot.add(sh1);
    const sh2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.06), shurMat);
    sh2.position.set(0.18, 0.28, 0.64); bodyPivot.add(sh2);
  } else if (kind === 'knight') {
    // 1:1 Knight_Cat Armored Stepped Helm + 5 Vertical Dark Visor Slits + Crimson Plume Crest + Gold Heraldic Chest Shield!
    const steelMat = new THREE.MeshStandardMaterial({ color: '#9aa2ae', roughness: 0.28, metalness: 0.72 });
    const plumeMat = new THREE.MeshStandardMaterial({ color: '#e22a38', roughness: 0.55 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#f2c236', roughness: 0.24, metalness: 0.86 });
    const slitMat = new THREE.MeshStandardMaterial({ color: '#262c38', roughness: 0.65 });

    // Stepped armored helmet crown cap + overhanging visor rim!
    const cap1 = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.22, 1.28), steelMat);
    cap1.position.set(0, 1.14, 0.02); cap1.castShadow = true; bodyPivot.add(cap1);
    const cap2 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.96), steelMat);
    cap2.position.set(0, 1.28, 0.0); bodyPivot.add(cap2);
    // 5 Vertical Dark Helmet Visor Slits right across forehead matching Knight_Cat.png!
    for (let i = -2; i <= 2; i++) {
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.20, 0.05), slitMat);
      slit.position.set(i * 0.20, 1.08, 0.66);
      bodyPivot.add(slit);
    }
    // Bold Crimson 3D Helmet Plume Crest seated on gold crest base!
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.42), goldMat);
    pBase.position.set(0, 1.38, 0.04); bodyPivot.add(pBase);
    const plume = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 0.44), plumeMat);
    plume.position.set(0, 1.58, 0.02); plume.castShadow = true; bodyPivot.add(plume);
    const plumeBack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.30, 0.26), plumeMat);
    plumeBack.position.set(0, 1.50, -0.24); bodyPivot.add(plumeBack);

    // Gold & Crimson Heraldic Chest Shield Emblem!
    const shieldGold = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.30, 0.10), goldMat);
    shieldGold.position.set(0, 0.26, 0.64); bodyPivot.add(shieldGold);
    const shieldRed = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.20, 0.12), plumeMat);
    shieldRed.position.set(0, 0.28, 0.65); bodyPivot.add(shieldRed);
    const shieldTip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.10), goldMat);
    shieldTip.position.set(0, 0.10, 0.64); bodyPivot.add(shieldTip);
  }

  // Glowing 3D Attack Claw/Shield Aura (only active during combat leaps!)
  const auraColor = kind === 'knight' ? '#ffdd55' : (kind === 'ninja' ? '#62f5ff' : '#ffb862');
  const clawGrp = new THREE.Group();
  const cMat = new THREE.MeshBasicMaterial({ color: auraColor, transparent: true, opacity: 0.92 });
  for (const cx of [-0.28, 0.28]) {
    for (const ci of [-0.07, 0, 0.07]) {
      const cl = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.32, 5), cMat);
      cl.rotation.x = Math.PI / 2;
      cl.position.set(cx + ci, 0.28, 0.72);
      clawGrp.add(cl);
    }
  }
  clawGrp.visible = false;
  bodyPivot.add(clawGrp);

  bodyPivot.scale.setScalar(baseScale);

  function setMood(angry) {
    const tgt = angry ? faceAngryTex : faceCalmTex;
    if (faceMat.map !== tgt) {
      faceMat.map = tgt;
      faceMat.needsUpdate = true;
    }
    clawGrp.visible = angry;
  }

  function animateParts(t, { fl = 0, fr = 0, bl = 0, br = 0, earPin = 0, tailSpeed = 4.5, tailAmp = 0.24, ribbonWind = 0 }) {
    paws.fl.rotation.x = fl;
    paws.fr.rotation.x = fr;
    paws.bl.rotation.x = bl;
    paws.br.rotation.x = br;
    for (const ep of ears) ep.rotation.x = -earPin;
    tailPivot.rotation.z = Math.sin(t * tailSpeed) * tailAmp;
    tailPivot.rotation.x = -0.15 + Math.cos(t * tailSpeed * 0.7) * 0.14;
    for (const rb of ribbons) {
      rb.rp.rotation.y = rb.side * deg(16) + Math.sin(t * (10 + ribbonWind * 14) + rb.side) * (0.14 + ribbonWind * 0.25);
      rb.rp.rotation.x = Math.cos(t * 14) * (0.08 + ribbonWind * 0.16);
    }
  }

  function sit(t, x, y, z, yaw, alert = 0) {
    root.visible = true;
    root.position.set(x, y, z);
    root.rotation.set(0, yaw, 0);
    bodyPivot.rotation.set(0, 0, 0);
    bodyPivot.scale.set(
      baseScale * (1 + alert * 0.05),
      baseScale * (1 - alert * 0.10 + breathe(t, 2.0, 0.024)),
      baseScale * (1 + alert * 0.06)
    );
    setMood(alert > 0.55);
    animateParts(t, { earPin: alert * 0.35, tailSpeed: 3.6 + alert * 5.5, tailAmp: 0.24, ribbonWind: alert * 0.4 });
  }

  function gallop(t, x, y, z, yaw, dist, battle = false) {
    root.visible = true;
    const ph = dist * 3.8;
    const bound = Math.max(0, Math.sin(ph));
    root.position.set(x, y + bound * 0.26, z);
    root.rotation.set(0, yaw, 0);
    bodyPivot.rotation.set(Math.cos(ph) * 0.20, 0, 0);
    bodyPivot.scale.set(
      baseScale * (0.94 + (1 - bound) * 0.08),
      baseScale * (0.92 + bound * 0.14),
      baseScale * (1.06 + bound * 0.08)
    );
    setMood(battle);
    animateParts(t, {
      fl: -Math.sin(ph) * 0.85, fr: -Math.sin(ph + 0.3) * 0.85,
      bl: Math.sin(ph) * 0.85, br: Math.sin(ph + 0.3) * 0.85,
      earPin: battle ? 0.38 : 0.10, tailSpeed: 10, tailAmp: 0.22, ribbonWind: 0.85,
    });
  }

  function crouch(t, x, y, z, yaw, tension = 1.0) {
    root.visible = true;
    const tr = Math.sin(t * 42) * 0.018 * tension;
    root.position.set(x + tr, y, z);
    root.rotation.set(0, yaw, 0);
    bodyPivot.rotation.set(0.14 * tension, 0, 0);
    bodyPivot.scale.set(
      baseScale * (1 + 0.12 * tension),
      baseScale * (1 - 0.24 * tension),
      baseScale * (1 + 0.16 * tension)
    );
    setMood(tension > 0.4);
    animateParts(t, {
      fl: -0.45 * tension, fr: -0.45 * tension, bl: 0.55 * tension, br: 0.55 * tension,
      earPin: 0.48 * tension, tailSpeed: 14, tailAmp: 0.34, ribbonWind: 0.7,
    });
  }

  function pounce(t, p0, p1, dt, flightDur, g = 28.0, flipSpin = 0) {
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
    bodyPivot.rotation.set(velPitch + flipSpin * (tau / flightDur) * Math.PI * 2, 0, 0);

    const stretch = Math.sin((tau / flightDur) * Math.PI);
    bodyPivot.scale.set(
      baseScale * (1 - stretch * 0.12),
      baseScale * (1 + stretch * 0.15),
      baseScale * (1 + stretch * 0.22)
    );
    setMood(true);
    animateParts(t, {
      fl: -1.15, fr: -1.15, bl: 0.95, br: 0.95,
      earPin: 0.52, tailSpeed: 16, tailAmp: 0.25, ribbonWind: 1.0,
    });
    return { pos: [px, py, pz], vel: [vx, vy, vz], yaw };
  }

  return { root, bodyPivot, sit, gallop, crouch, pounce };
}
