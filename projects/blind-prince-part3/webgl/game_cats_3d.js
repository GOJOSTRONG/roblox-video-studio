// 1:1 Official Purrfect Harvest Game Cat 3D Articulated Models — Zero-Gap Merged Part 3 Edition!
// Every ear, muzzle, collar, armor plate & paw embeds cleanly into the voxel body (ZERO air gaps!)
// Includes Ninja_Cat's iconic shinobi 'jutsuPose' for the Naruto Log Exchange (Kawarimi no Jutsu)!

import * as THREE from 'three';
import { clamp, deg, breathe } from './anim_engine.js';
import { solveBallisticVelocity } from './physics_anim.js';

const PALETTE = {
  tabby:          { body: '#9e8f85', stripe: '#64544a', muzzle: '#fff4e6', nose: '#ffa0a8', innerEar: '#ffa0a8', paw: '#fff4e6', blush: '#e588a2', aura: '#ffb862' },
  ninja:          { body: '#565c66', stripe: '#363b44', muzzle: '#fff4e6', nose: '#ffa0a8', innerEar: '#ffa0a8', paw: '#fff4e6', blush: '#e588a2', aura: '#62f5ff' },
  knight:         { body: '#9096a0', stripe: '#636a76', muzzle: '#fff4e6', nose: '#ffa0a8', innerEar: '#ffa0a8', paw: '#fff4e6', blush: '#e588a2', aura: '#ffdd55' },
  lightning:      { body: '#5e697a', stripe: '#3c4554', muzzle: '#fff6e8', nose: '#ff96a8', innerEar: '#ffbfa8', paw: '#fff6e8', blush: '#e888a4', aura: '#ffee22' },
  aurora:         { body: '#493fa3', stripe: '#31287c', muzzle: '#e8fcff', nose: '#8cf4ff', innerEar: '#48f5c8', paw: '#5cf2ea', blush: '#e888c4', aura: '#5cf5ff' },
  frost_guardian: { body: '#94dcff', stripe: '#3878d8', muzzle: '#f5fcff', nose: '#62c8ff', innerEar: '#4ff2ff', paw: '#2b5cc2', blush: '#e896b8', aura: '#74ecff' },
};

function bakeGameCatFaceTex(kind, angry = false) {
  const pal = PALETTE[kind] || PALETTE.tabby;
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = pal.body; g.fillRect(0, 0, 512, 512);

  if (kind === 'tabby') {
    g.fillStyle = pal.stripe;
    g.fillRect(156, 46, 200, 30); g.fillRect(156, 46, 36, 78); g.fillRect(238, 46, 36, 86); g.fillRect(320, 46, 36, 78);
  } else if (kind === 'ninja') {
    g.fillStyle = pal.stripe;
    g.fillRect(160, 44, 34, 42); g.fillRect(239, 44, 34, 48); g.fillRect(318, 44, 34, 42);
  } else if (kind === 'knight') {
    g.fillStyle = '#757c86'; g.fillRect(0, 0, 512, 118);
  } else if (kind === 'lightning') {
    g.fillStyle = '#ffee22';
    g.beginPath();
    g.moveTo(266, 38); g.lineTo(228, 126); g.lineTo(260, 126); g.lineTo(234, 214); g.lineTo(290, 112); g.lineTo(258, 112);
    g.closePath(); g.fill();
    g.fillRect(42, 346, 56, 18); g.fillRect(62, 364, 52, 18);
    g.fillRect(414, 346, 56, 18); g.fillRect(398, 364, 52, 18);
  } else if (kind === 'aurora') {
    g.fillStyle = '#72f6ff'; g.fillRect(248, 72, 16, 16);
    g.fillStyle = '#ff84f2'; g.fillRect(198, 92, 12, 12); g.fillRect(302, 92, 12, 12);
  } else if (kind === 'frost_guardian') {
    g.fillStyle = '#3878d8'; g.fillRect(0, 0, 512, 98);
    g.fillStyle = '#5cf5ff'; g.fillRect(236, 58, 40, 40);
  }

  const drawEye = (cx) => {
    const cy = 256, w = 108, h = angry ? 104 : 124;
    g.fillStyle = '#ffffff'; g.fillRect(cx - w / 2, cy - h / 2, w, h);
    g.fillStyle = '#1b1d28';
    const px = cx < 256 ? cx - 22 : cx - 44;
    g.fillRect(px, cy - h / 2 + 8, 66, h - 12);
    g.fillStyle = '#ffffff'; g.fillRect(px + 10, cy - h / 2 + 22, 22, 22);
    if (angry) {
      g.fillStyle = pal.body; g.beginPath();
      if (cx < 256) { g.moveTo(cx - w / 2 - 4, cy - h / 2 - 4); g.lineTo(cx + w / 2 + 6, cy - h / 2 - 4); g.lineTo(cx + w / 2 + 6, cy - h / 2 + 34); }
      else { g.moveTo(cx - w / 2 - 6, cy - h / 2 - 4); g.lineTo(cx + w / 2 + 4, cy - h / 2 - 4); g.lineTo(cx - w / 2 - 6, cy - h / 2 + 34); }
      g.closePath(); g.fill();
    }
  };
  drawEye(158); drawEye(354);
  g.fillStyle = pal.blush; g.fillRect(62, 318, 56, 26); g.fillRect(394, 318, 56, 26);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter;
  return tex;
}

function bakeSideTex(kind) {
  const pal = PALETTE[kind] || PALETTE.tabby;
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = pal.body; g.fillRect(0, 0, 256, 256);
  if (kind === 'tabby') {
    g.fillStyle = pal.stripe; for (const y of [48, 108, 168]) g.fillRect(60, y, 136, 22);
  } else if (kind === 'ninja') {
    g.fillStyle = pal.stripe; g.fillRect(0, 190, 256, 30);
  } else if (kind === 'knight') {
    g.strokeStyle = '#68707a'; g.lineWidth = 10; g.strokeRect(12, 12, 232, 232);
    g.fillStyle = '#e8bd38'; g.fillRect(24, 104, 24, 48); g.fillRect(208, 104, 24, 48);
  } else if (kind === 'lightning') {
    g.fillStyle = '#ffee22'; g.fillRect(48, 86, 110, 18); g.fillRect(96, 104, 110, 18);
  } else if (kind === 'aurora') {
    const gr = g.createLinearGradient(0, 0, 256, 256);
    gr.addColorStop(0, '#493fa3'); gr.addColorStop(0.5, '#5a3db8'); gr.addColorStop(1, '#3164a8');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(92,245,255,0.45)'; g.fillRect(0, 184, 256, 20);
  } else if (kind === 'frost_guardian') {
    g.strokeStyle = '#3878d8'; g.lineWidth = 14; g.strokeRect(10, 10, 236, 236);
    g.fillStyle = '#4ff2ff'; g.fillRect(88, 92, 80, 72);
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildGameCat3D(kind = 'tabby', baseScale = 0.74) {
  const pal = PALETTE[kind] || PALETTE.tabby;
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const isArmored = kind === 'knight' || kind === 'frost_guardian';
  const isGlowing = kind === 'aurora' || kind === 'lightning' || kind === 'frost_guardian';

  const muzzleMat = new THREE.MeshStandardMaterial({ color: pal.muzzle, roughness: 0.58 });
  const noseMat = new THREE.MeshStandardMaterial({ color: pal.nose, roughness: 0.45 });
  const innerEarMat = new THREE.MeshStandardMaterial({
    color: pal.innerEar, roughness: 0.45,
    emissive: (kind === 'aurora' || kind === 'frost_guardian') ? pal.innerEar : '#000000',
    emissiveIntensity: (kind === 'aurora' || kind === 'frost_guardian') ? 0.55 : 0,
  });
  const pawMat = new THREE.MeshStandardMaterial({
    color: pal.paw, roughness: 0.52,
    emissive: kind === 'aurora' ? '#48f5c8' : '#000000',
    emissiveIntensity: kind === 'aurora' ? 0.45 : 0,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#2b242a', roughness: 0.6 });
  const bodyMat = new THREE.MeshStandardMaterial({
    color: pal.body, roughness: isArmored ? 0.30 : 0.62, metalness: isArmored ? 0.48 : 0.06,
    emissive: kind === 'aurora' ? '#2c1e6e' : (kind === 'frost_guardian' ? '#1c5a88' : '#000000'),
    emissiveIntensity: isGlowing ? 0.24 : 0,
  });
  const sideMat = new THREE.MeshStandardMaterial({
    map: bakeSideTex(kind), roughness: isArmored ? 0.30 : 0.62, metalness: isArmored ? 0.48 : 0.06,
  });
  const stripeMat = new THREE.MeshStandardMaterial({ color: pal.stripe, roughness: 0.58 });
  const earOuterMat = kind === 'frost_guardian'
    ? new THREE.MeshStandardMaterial({ color: '#3878d8', roughness: 0.32, metalness: 0.45 })
    : bodyMat;

  const faceCalmTex = bakeGameCatFaceTex(kind, false);
  const faceAngryTex = bakeGameCatFaceTex(kind, true);
  const faceMat = new THREE.MeshStandardMaterial({ map: faceCalmTex, roughness: 0.48 });

  // 1. Blocky Voxel Body Cube (sits cleanly over legs at y=0.28..1.24)
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.96, 1.18), [sideMat, sideMat, bodyMat, bodyMat, faceMat, bodyMat]);
  body.position.set(0, 0.74, 0); body.castShadow = true; body.receiveShadow = true; bodyPivot.add(body);

  // 2. Embedded Flush Voxel Muzzle + Nose + Mouth (ZERO gap against body z=+0.59!)
  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.18), muzzleMat);
  muzzle.position.set(0, 0.50, 0.61); muzzle.castShadow = true; bodyPivot.add(muzzle);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.07), noseMat);
  nose.position.set(0, 0.56, 0.70); bodyPivot.add(nose);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.05), darkMat);
  mouth.position.set(0, 0.45, 0.70); bodyPivot.add(mouth);

  // 3. Stepped Voxel Ears Embedded -0.04 Into Body Top (y=1.18 -> ZERO gap!)
  const ears = [];
  for (const sx of [-0.34, 0.34]) {
    const ep = new THREE.Group();
    ep.position.set(sx, 1.18, 0.22);
    const eOuter = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.30, 0.16), earOuterMat);
    eOuter.position.y = 0.14; eOuter.castShadow = true; ep.add(eOuter);
    const eTip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.16), earOuterMat);
    eTip.position.set(sx > 0 ? 0.06 : -0.06, 0.34, 0); ep.add(eTip);
    const eInner = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.06), innerEarMat);
    eInner.position.set(0, 0.14, 0.06); ep.add(eInner);
    bodyPivot.add(ep); ears.push(ep);
  }

  // 4. 4 Ground-Flush Articulated Legs (exact paw bottom = y = 0.000!)
  const cyanCuffMat = new THREE.MeshBasicMaterial({ color: '#5cf2ea' });
  const makeLeg = (lx, lz) => {
    const piv = new THREE.Group();
    piv.position.set(lx, 0.29, lz);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.26), bodyMat);
    upper.position.y = -0.09; upper.castShadow = true; piv.add(upper);
    if (kind === 'tabby') {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.28), stripeMat);
      band.position.y = -0.14; piv.add(band);
    } else if (kind === 'frost_guardian') {
      const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.07, 0.29), cyanCuffMat);
      cuff.position.y = -0.15; piv.add(cuff);
    }
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.12, 0.28), pawMat);
    paw.position.y = -0.23; paw.castShadow = true; piv.add(paw); // bottom = 0.29 - 0.23 - 0.06 = 0.000!
    bodyPivot.add(piv);
    return piv;
  };
  const paws = {
    fl: makeLeg(-0.30, 0.34), fr: makeLeg(0.30, 0.34),
    bl: makeLeg(-0.30, -0.34), br: makeLeg(0.30, -0.34),
  };

  // 5. Embedded Upright Voxel Tail (embedded into rear face at z=-0.54!)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.90, -0.54);
  const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.88, 0.20), bodyMat);
  tailMesh.position.set(0, 0.44, -0.08); tailMesh.castShadow = true; tailPivot.add(tailMesh);
  for (const ty of [0.22, 0.50, 0.74]) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.10, 0.22), kind === 'lightning' && ty > 0.7 ? new THREE.MeshBasicMaterial({ color: '#ffee22' }) : stripeMat);
    st.position.set(0, ty, -0.08); tailPivot.add(st);
  }
  bodyPivot.add(tailPivot);

  // 6. SIGNATURE ZERO-GAP OFFICIAL GAME ACCESSORIES PER SPECIES!
  const ribbons = [];
  const dynamicFx = [];

  if (kind === 'tabby') {
    const scarfMat = new THREE.MeshStandardMaterial({ color: '#d82234', roughness: 0.78 });
    const collar = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 1.22), scarfMat);
    collar.position.set(0, 0.32, 0); bodyPivot.add(collar);
    const knot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.14), scarfMat);
    knot.position.set(0.22, 0.22, 0.59); knot.rotation.z = deg(-18); bodyPivot.add(knot);
    const bell = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.14), new THREE.MeshStandardMaterial({ color: '#ffda44', roughness: 0.22, metalness: 0.85 }));
    bell.position.set(0, 0.26, 0.61); bodyPivot.add(bell);
  } else if (kind === 'ninja') {
    const redBandMat = new THREE.MeshStandardMaterial({ color: '#e2323c', roughness: 0.58 });
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.13, 0.16, 1.23), redBandMat);
    band.position.set(0, 1.12, 0); band.castShadow = true; bodyPivot.add(band);
    for (const s of [-1, 1]) {
      const rp = new THREE.Group();
      rp.position.set(s * 0.14, 1.10, -0.59);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.10, 0.62), redBandMat);
      tail.position.set(0, 0, -0.29); tail.rotation.y = s * deg(16); rp.add(tail);
      bodyPivot.add(rp); ribbons.push({ rp, side: s });
    }
    const belt = new THREE.Mesh(new THREE.BoxGeometry(1.11, 0.12, 1.21), stripeMat);
    belt.position.set(0, 0.32, 0); bodyPivot.add(belt);
    const shurMat = new THREE.MeshStandardMaterial({ color: '#dce6f2', roughness: 0.22, metalness: 0.88 });
    const sh1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.06), shurMat); sh1.position.set(0.18, 0.28, 0.61); bodyPivot.add(sh1);
    const sh2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.06), shurMat); sh2.position.set(0.18, 0.28, 0.61); bodyPivot.add(sh2);
  } else if (kind === 'knight') {
    const steelMat = new THREE.MeshStandardMaterial({ color: '#9aa2ae', roughness: 0.28, metalness: 0.72 });
    const plumeMat = new THREE.MeshStandardMaterial({ color: '#e22a38', roughness: 0.55 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#f2c236', roughness: 0.24, metalness: 0.86 });
    const slitMat = new THREE.MeshStandardMaterial({ color: '#262c38', roughness: 0.65 });
    const cap1 = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.22, 1.25), steelMat); cap1.position.set(0, 1.14, 0.01); cap1.castShadow = true; bodyPivot.add(cap1);
    const cap2 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.14, 0.96), steelMat); cap2.position.set(0, 1.27, 0.0); bodyPivot.add(cap2);
    for (let i = -2; i <= 2; i++) {
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.20, 0.05), slitMat);
      slit.position.set(i * 0.20, 1.08, 0.63); bodyPivot.add(slit);
    }
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.42), goldMat); pBase.position.set(0, 1.36, 0.04); bodyPivot.add(pBase);
    const plume = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.42, 0.44), plumeMat); plume.position.set(0, 1.56, 0.02); plume.castShadow = true; bodyPivot.add(plume);
    const plumeBack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.30, 0.26), plumeMat); plumeBack.position.set(0, 1.48, -0.24); bodyPivot.add(plumeBack);
    const sGold = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.30, 0.10), goldMat); sGold.position.set(0, 0.26, 0.61); bodyPivot.add(sGold);
    const sRed = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.20, 0.12), plumeMat); sRed.position.set(0, 0.28, 0.62); bodyPivot.add(sRed);
    const sTip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.10), goldMat); sTip.position.set(0, 0.10, 0.61); bodyPivot.add(sTip);
  } else if (kind === 'lightning') {
    const blueCollar = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 1.22), new THREE.MeshStandardMaterial({ color: '#2c72e8', roughness: 0.45 }));
    blueCollar.position.set(0, 0.30, 0); bodyPivot.add(blueCollar);
    const boltMat = new THREE.MeshBasicMaterial({ color: '#ffee22' });
    const charm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.10), boltMat);
    charm.position.set(0, 0.22, 0.61); charm.rotation.z = deg(-14); bodyPivot.add(charm);
    const fBolt1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.06), boltMat); fBolt1.position.set(-0.03, 1.02, 0.60); fBolt1.rotation.z = deg(18); bodyPivot.add(fBolt1);
    const fBolt2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.06), boltMat); fBolt2.position.set(0.03, 0.88, 0.60); fBolt2.rotation.z = deg(-18); bodyPivot.add(fBolt2);
    const sparkMat = new THREE.MeshBasicMaterial({ color: '#22f2ff' });
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), k === 1 ? boltMat : sparkMat);
        sp.userData = { base: [sx * (0.56 + k * 0.10), 1.30 + (k % 2) * 0.20, 0.18], ph: k * 2.1 + sx };
        bodyPivot.add(sp); dynamicFx.push({ kind: 'spark', mesh: sp });
      }
    }
  } else if (kind === 'aurora') {
    const pinkMat = new THREE.MeshBasicMaterial({ color: '#ff74f0', transparent: true, opacity: 0.92 });
    const cyanMat = new THREE.MeshBasicMaterial({ color: '#5cf5ff', transparent: true, opacity: 0.92 });
    const haloGrp = new THREE.Group();
    haloGrp.position.set(0, 1.52, 0.18);
    const barTop = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.11, 0.12), pinkMat); barTop.position.y = 0.08; haloGrp.add(barTop);
    const barBot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.12), cyanMat); barBot.position.y = -0.04; haloGrp.add(barBot);
    bodyPivot.add(haloGrp); dynamicFx.push({ kind: 'halo', mesh: haloGrp });
    for (const [rx, col] of [[-0.44, pinkMat], [0.44, cyanMat]]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.86, 0.24), col);
      rib.position.set(rx, 1.05, -0.64);
      bodyPivot.add(rib); dynamicFx.push({ kind: 'ribbon', mesh: rib, side: rx > 0 ? 1 : -1 });
    }
  } else if (kind === 'frost_guardian') {
    const blueArmor = new THREE.MeshStandardMaterial({ color: '#3878d8', roughness: 0.28, metalness: 0.56 });
    const iceWhite = new THREE.MeshStandardMaterial({ color: '#eefcff', roughness: 0.16, emissive: '#62dcff', emissiveIntensity: 0.45 });
    const iceCyan = new THREE.MeshBasicMaterial({ color: '#4ff2ff' });
    const cBand = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.16, 0.24), blueArmor);
    cBand.position.set(0, 1.22, 0.50); bodyPivot.add(cBand);
    for (const [cx, h, m] of [[-0.26, 0.30, iceWhite], [0, 0.44, iceCyan], [0.26, 0.30, iceWhite]]) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, 0.14), m);
      sp.position.set(cx, 1.30 + h * 0.42, 0.52); bodyPivot.add(sp);
    }
    for (const sx of [-1, 1]) {
      const pOuter = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.38, 0.58), blueArmor);
      pOuter.position.set(sx * 0.58, 0.72, 0.14); pOuter.rotation.z = sx * deg(-12); pOuter.castShadow = true; bodyPivot.add(pOuter);
      const pTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.44), iceCyan);
      pTrim.position.set(sx * 0.69, 0.74, 0.14); bodyPivot.add(pTrim);
    }
  }

  const clawGrp = new THREE.Group();
  const cMat = new THREE.MeshBasicMaterial({ color: pal.aura, transparent: true, opacity: 0.92 });
  for (const cx of [-0.28, 0.28]) {
    for (const ci of [-0.07, 0, 0.07]) {
      const cl = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.34, 5), cMat);
      cl.rotation.x = Math.PI / 2; cl.position.set(cx + ci, 0.28, 0.70); clawGrp.add(cl);
    }
  }
  clawGrp.visible = false; bodyPivot.add(clawGrp);
  bodyPivot.scale.setScalar(baseScale);

  function setMood(angry) {
    const tgt = angry ? faceAngryTex : faceCalmTex;
    if (faceMat.map !== tgt) { faceMat.map = tgt; faceMat.needsUpdate = true; }
    clawGrp.visible = angry;
  }

  function animateParts(t, { fl = 0, fr = 0, bl = 0, br = 0, earPin = 0, tailSpeed = 4.5, tailAmp = 0.24, ribbonWind = 0 }) {
    paws.fl.rotation.x = fl; paws.fr.rotation.x = fr;
    paws.bl.rotation.x = bl; paws.br.rotation.x = br;
    for (const ep of ears) ep.rotation.x = -earPin;
    tailPivot.rotation.z = Math.sin(t * tailSpeed) * tailAmp;
    tailPivot.rotation.x = -0.15 + Math.cos(t * tailSpeed * 0.7) * 0.14;
    for (const rb of ribbons) {
      rb.rp.rotation.y = rb.side * deg(16) + Math.sin(t * (10 + ribbonWind * 16) + rb.side) * (0.14 + ribbonWind * 0.28);
      rb.rp.rotation.x = Math.cos(t * 14) * (0.08 + ribbonWind * 0.18);
    }
    for (const fx of dynamicFx) {
      if (fx.kind === 'spark') {
        const b = fx.mesh.userData.base;
        fx.mesh.position.set(b[0] + Math.sin(t * 28 + fx.mesh.userData.ph) * 0.08, b[1] + Math.cos(t * 34 + fx.mesh.userData.ph) * 0.08, b[2]);
        fx.mesh.rotation.set(t * 9, t * 11, 0);
      } else if (fx.kind === 'halo') {
        fx.mesh.position.y = 1.52 + Math.sin(t * 4.2) * 0.07;
        fx.mesh.rotation.y = Math.sin(t * 2.2) * 0.24;
      } else if (fx.kind === 'ribbon') {
        fx.mesh.position.y = 1.05 + Math.sin(t * 5.2 + fx.side) * 0.10;
        fx.mesh.rotation.z = Math.sin(t * 6.5 + fx.side) * 0.16;
      }
    }
  }

  function sit(t, x, y, z, yaw, alert = 0) {
    root.visible = true;
    root.position.set(x, y, z); root.rotation.set(0, yaw, 0);
    bodyPivot.rotation.set(0, 0, 0);
    bodyPivot.scale.set(baseScale * (1 + alert * 0.05), baseScale * (1 - alert * 0.06 + breathe(t, 2.0, 0.022)), baseScale * (1 + alert * 0.05));
    setMood(alert > 0.55);
    animateParts(t, { earPin: alert * 0.30, tailSpeed: 3.6 + alert * 5.5, tailAmp: 0.24, ribbonWind: alert * 0.45 });
  }

  /** Dramatic Ninja_Cat Shinobi Jutsu Focus Pose (paws raised together + headband ties whipping in wind!) */
  function jutsuPose(t, x, y, z, yaw) {
    root.visible = true;
    root.position.set(x, y, z); root.rotation.set(0, yaw, 0);
    bodyPivot.rotation.set(-0.08, 0, 0);
    bodyPivot.scale.set(baseScale * 1.04, baseScale * (0.96 + breathe(t, 1.4, 0.025)), baseScale * 1.04);
    setMood(true);
    animateParts(t, { fl: -0.92, fr: -0.92, bl: 0.22, br: 0.22, earPin: 0.36, tailSpeed: 11, tailAmp: 0.28, ribbonWind: 1.25 });
  }

  function glide(t, x, y, z, yaw, bank = 0) {
    root.visible = true;
    root.position.set(x, y + 0.42 + Math.sin(t * 5.5) * 0.16, z);
    root.rotation.set(0, yaw, 0);
    bodyPivot.rotation.set(-0.08, 0, bank);
    bodyPivot.scale.set(baseScale * 0.96, baseScale * 1.04, baseScale * 1.12);
    setMood(false);
    animateParts(t, { fl: -0.55, fr: -0.55, bl: 0.65, br: 0.65, earPin: 0.12, tailSpeed: 8.5, tailAmp: 0.30, ribbonWind: 1.0 });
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
    root.position.set(px, py, pz); root.rotation.set(0, yaw, 0);
    bodyPivot.rotation.set(velPitch + flipSpin * (tau / flightDur) * Math.PI * 2, 0, 0);
    const stretch = Math.sin((tau / flightDur) * Math.PI);
    bodyPivot.scale.set(baseScale * (1 - stretch * 0.12), baseScale * (1 + stretch * 0.15), baseScale * (1 + stretch * 0.22));
    setMood(true);
    animateParts(t, { fl: -1.15, fr: -1.15, bl: 0.95, br: 0.95, earPin: 0.52, tailSpeed: 16, tailAmp: 0.25, ribbonWind: 1.0 });
    return { pos: [px, py, pz], vel: [vx, vy, vz], yaw };
  }

  return { root, bodyPivot, sit, jutsuPose, glide, pounce };
}
