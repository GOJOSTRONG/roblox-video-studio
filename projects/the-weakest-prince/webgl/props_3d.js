// Rich True-3D Purrfect Harvest Game Props & Arenas for 'The Weakest Player In Purrfect Harvest'
// Zero flat PNG billboards — Royal Town Plaza, Misty Bamboo Orchard, 100-Ton Golden Harvest Scythe,
// Tiny 1-Coin Starter Trowel, Swinging Training Log, 2-Half Splitting Boulder, Weak-Spot Latch & Shockwaves!

import * as THREE from 'three';
import { deg, hash01 } from './anim_engine.js';

export function makePlaqueTexture(lines, bg = '#271a38', border = '#f4c438', colors = ['#ffe566', '#ffffff']) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = border; g.lineWidth = 24; g.strokeRect(12, 12, 1000, 488);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const step = 410 / lines.length;
  lines.forEach((ln, i) => {
    const fs = Math.min(118, Math.floor(860 / Math.max(5, ln.length * 0.58)));
    g.font = `900 ${fs}px "Lilita One", "Arial Black", sans-serif`;
    const y = 52 + step * (i + 0.5);
    g.lineWidth = 14; g.strokeStyle = '#110a18';
    g.strokeText(ln, 512, y);
    g.fillStyle = colors[i % colors.length];
    g.fillText(ln, 512, y);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Colossal 100-Ton Golden Harvest Scythe (heavy mythic game weapon that Gary can't lift!) */
export function buildGoldenScythe3D(scale = 1.0) {
  const grp = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f8c42c', roughness: 0.22, metalness: 0.84 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#7a2540', roughness: 0.45, metalness: 0.25 });
  const glowMat = new THREE.MeshBasicMaterial({ color: '#ffea75' });

  // Heavy gilded shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 5.2, 12), trimMat);
  shaft.position.y = 2.6; shaft.castShadow = true; grp.add(shaft);

  // Ornate gold pommel & hilt rings
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), goldMat);
  pommel.position.y = 0.05; grp.add(pommel);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.55, 12), goldMat);
  collar.position.y = 4.95; grp.add(collar);

  // Massive curved Golden Crescent Scythe Blade!
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0.28);
  bladeShape.quadraticCurveTo(1.7, 0.55, 2.75, -0.85);
  bladeShape.quadraticCurveTo(1.65, -0.05, 0, -0.22);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.14, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2,
  });
  bladeGeo.center();
  const blade = new THREE.Mesh(bladeGeo, goldMat);
  blade.position.set(1.18, 4.92, 0);
  blade.castShadow = true;
  grp.add(blade);

  // Glowing golden power gem in scythe collar
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), glowMat);
  gem.position.set(0.0, 5.10, 0.20);
  grp.add(gem);

  grp.scale.setScalar(scale);
  return grp;
}

/** Tiny 1-Coin Purrfect Harvest Starter Garden Trowel (ultra-light, nimble weak-spot weapon!) */
export function buildStarterTrowel3D(scale = 1.0) {
  const grp = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#9c6638', roughness: 0.78 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#d8e4f0', roughness: 0.22, metalness: 0.82 });
  const sparkMat = new THREE.MeshBasicMaterial({ color: '#68f2ff' });

  // Small wooden grip handle
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.52, 10), woodMat);
  grip.position.y = 0.26; grp.add(grip);

  // Brass ferrule collar
  const fer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.066, 0.066, 0.09, 10),
    new THREE.MeshStandardMaterial({ color: '#e5b842', roughness: 0.3, metalness: 0.8 })
  );
  fer.position.y = 0.54; grp.add(fer);

  // Sleek pointed miniature steel garden trowel scoop blade
  const scoop = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.62, 6), steelMat);
  scoop.scale.set(1.0, 1.0, 0.38);
  scoop.position.y = 0.88;
  scoop.castShadow = true;
  grp.add(scoop);

  // Crisp cyan weak-spot glint star at tip (visible on strikes & pause!)
  const glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), sparkMat);
  glint.position.y = 1.20;
  grp.add(glint);

  grp.scale.setScalar(scale);
  return { root: grp, glint };
}

/** SET 1 & 3: Purrfect Harvest Royal Plaza & Mayor's Throne Arena */
export function buildRoyalPlazaSet(loadPBR) {
  const grp = new THREE.Group();

  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(28, 29, 0.5, 36),
    new THREE.MeshStandardMaterial({
      map: loadPBR('cobble.jpg', 10, 10), normalMap: loadPBR('cobble_n.jpg', 10, 10),
      color: '#cfd6e4', roughness: 0.58,
    })
  );
  floor.position.y = -0.25; floor.receiveShadow = true; grp.add(floor);

  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ map: loadPBR('grass.jpg', 24, 24), color: '#395c48', roughness: 0.9 })
  );
  outerGround.rotation.x = -Math.PI / 2; outerGround.position.y = -0.52; grp.add(outerGround);

  // Red-velvet Royal Carpet leading up to the Mayor's Throne Dais!
  const velvetMat = new THREE.MeshStandardMaterial({ map: loadPBR('fabric.jpg', 2, 8), color: '#a81d34', roughness: 0.82 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f4c034', roughness: 0.24, metalness: 0.82 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: loadPBR('stone.jpg', 3, 2), color: '#c4cad6', roughness: 0.68 });

  const carpet = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.04, 15.0), velvetMat);
  carpet.position.set(0, 0.02, 1.5); carpet.receiveShadow = true; grp.add(carpet);
  for (const sx of [-1.72, 1.72]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 15.0), goldMat);
    trim.position.set(sx, 0.025, 1.5); grp.add(trim);
  }

  // Stepped Stone Throne Dais + Mayor's Velvet Golden Throne (z = -6.2)
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.45, 5.2), stoneMat);
  step1.position.set(0, 0.225, -6.2); step1.receiveShadow = true; grp.add(step1);
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.45, 3.6), stoneMat);
  step2.position.set(0, 0.675, -6.4); step2.receiveShadow = true; grp.add(step2);

  const throne = new THREE.Group();
  throne.position.set(0, 0.90, -6.9);
  const tSeat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 1.6), goldMat);
  tSeat.position.y = 0.4; tSeat.castShadow = true; throne.add(tSeat);
  const tBack = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.6, 0.35), goldMat);
  tBack.position.set(0, 2.2, -0.68); tBack.castShadow = true; throne.add(tBack);
  const tVelv = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.9, 0.14), velvetMat);
  tVelv.position.set(0, 2.1, -0.48); throne.add(tVelv);
  grp.add(throne);

  // Flanking Tall Fluted Castle Pillars + Torch Sconces
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? -1 : 1;
    const pz = -6.8 + (i % 3) * 5.4;
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 9.5, 14), stoneMat);
    pil.position.set(side * 6.8, 4.75, pz); pil.castShadow = true; grp.add(pil);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.5), goldMat);
    cap.position.set(side * 6.8, 9.6, pz); grp.add(cap);
  }

  // Grand Castle Gate Archway (behind arena entrance at z = 11.0)
  const gateGrp = new THREE.Group();
  gateGrp.position.set(0, 0, 10.5);
  for (const sx of [-4.2, 4.2]) {
    const gp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 8.2, 1.6), stoneMat);
    gp.position.set(sx, 4.1, 0); gp.castShadow = true; gateGrp.add(gp);
  }
  const arch = new THREE.Mesh(
    new THREE.BoxGeometry(10.0, 2.0, 1.4),
    new THREE.MeshStandardMaterial({
      map: makePlaqueTexture(['PURRFECT HARVEST', 'ROYAL PLAZA'], '#251a3c', '#f4c034', ['#ffe45c', '#ffffff']),
      roughness: 0.45,
    })
  );
  arch.position.set(0, 7.6, 0); gateGrp.add(arch);
  grp.add(gateGrp);

  // Velvet Crown Pedestal + 100-TON SCYTHE Plaque (framed cleanly in 9:16 portrait!)
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.72, 1.30, 16), stoneMat);
  ped.position.set(-1.65, 0.65, -2.5); ped.castShadow = true; grp.add(ped);
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.18, 0.88), velvetMat);
  cushion.position.set(-1.65, 1.39, -2.5); grp.add(cushion);

  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 1.05, 0.14),
    new THREE.MeshStandardMaterial({
      map: makePlaqueTexture(['100-TON', 'GOLDEN SCYTHE'], '#3a1a2e', '#f8c42c', ['#ffe654', '#ffffff']),
      roughness: 0.45,
    })
  );
  plaque.position.set(1.25, 0.90, -2.55);
  plaque.rotation.y = deg(-10);
  grp.add(plaque);

  return { group: grp, pedestalPos: [-1.65, 1.68, -2.5] };
}

/** SET 2: Misty Bamboo Orchard Training Grounds (x = 90) */
export function buildBambooOrchardSet(loadPBR) {
  const grp = new THREE.Group();
  grp.position.set(90, 0, 0);

  const ground = new THREE.Mesh(
    new THREE.CylinderGeometry(24, 25, 0.5, 32),
    new THREE.MeshStandardMaterial({
      map: loadPBR('grass.jpg', 10, 10), normalMap: loadPBR('grass_n.jpg', 10, 10),
      color: '#5fa858', roughness: 0.86,
    })
  );
  ground.position.y = -0.25; ground.receiveShadow = true; grp.add(ground);

  // Stone dojo training circle pad
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 5.9, 0.16, 28),
    new THREE.MeshStandardMaterial({ map: loadPBR('cobble.jpg', 4, 4), color: '#b8c4bc', roughness: 0.72 })
  );
  pad.position.y = 0.08; pad.receiveShadow = true; grp.add(pad);

  // 28 Tall Segmented 3D Emerald Bamboo Stalks framing the misty orchard!
  const bamMat = new THREE.MeshStandardMaterial({ color: '#3b8c4e', roughness: 0.52 });
  const nodeMat = new THREE.MeshStandardMaterial({ color: '#6ec476', roughness: 0.48 });
  const stalks = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    if (Math.sin(a) > 0.68 && Math.abs(Math.cos(a)) < 0.55) continue; // Keep camera sightline open!
    const rad = 7.4 + hash01(i * 7 + 1) * 8.5;
    const h = 10 + hash01(i * 11 + 3) * 7;
    const st = new THREE.Group();
    st.position.set(Math.cos(a) * rad, 0, Math.sin(a) * rad);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, h, 8), bamMat);
    pole.position.y = h / 2; pole.castShadow = true; st.add(pole);
    for (let ny = 2.0; ny < h - 1; ny += 2.2) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.035, 6, 10), nodeMat);
      ring.rotation.x = Math.PI / 2; ring.position.y = ny; st.add(ring);
    }
    st.userData = { seed: hash01(i * 13) * 6.28 };
    grp.add(st);
    stalks.push(st);
  }

  // Swinging Suspended Orchard Training Log (for Gary's Matrix-style dodge!)
  const logPivot = new THREE.Group();
  logPivot.position.set(-1.2, 6.2, -1.6);
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#b59460', roughness: 0.9 });
  const logMat = new THREE.MeshStandardMaterial({ map: loadPBR('wood.jpg', 2, 1), color: '#7c5334', roughness: 0.78 });
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.4, 8), ropeMat);
  rope.position.y = -2.2; logPivot.add(rope);
  const logMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 2.8, 12), logMat);
  logMesh.rotation.z = Math.PI / 2; logMesh.position.y = -4.4; logMesh.castShadow = true; logPivot.add(logMesh);
  grp.add(logPivot);

  // 2-Half Splitting Iron-Shelled Training Boulder (with glowing weak-spot seam!)
  const boulderGrp = new THREE.Group();
  boulderGrp.position.set(2.4, 0.16, -1.5);
  const rockMat = new THREE.MeshStandardMaterial({ map: loadPBR('stone.jpg', 2, 2), color: '#6b7582', roughness: 0.82 });
  const halfGeoL = new THREE.SphereGeometry(1.18, 12, 10, 0, Math.PI);
  const halfGeoR = new THREE.SphereGeometry(1.18, 12, 10, Math.PI, Math.PI);
  const boulderL = new THREE.Mesh(halfGeoL, rockMat);
  const boulderR = new THREE.Mesh(halfGeoR, rockMat);
  boulderL.position.y = 1.05; boulderR.position.y = 1.05;
  boulderL.castShadow = true; boulderR.castShadow = true;
  const crackGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.30, 20),
    new THREE.MeshBasicMaterial({ color: '#64f5ff', side: THREE.DoubleSide })
  );
  crackGlow.position.set(0, 1.05, 1.22);
  boulderGrp.add(boulderL, boulderR, crackGlow);
  grp.add(boulderGrp);

  return {
    group: grp,
    logPivot,
    boulderL,
    boulderR,
    crackGlow,
    updateBamboo(t) {
      for (const s of stalks) {
        s.rotation.z = Math.sin(t * 1.1 + s.userData.seed) * 0.032;
      }
    },
    setBoulderSplit(amt) {
      boulderL.position.x = -amt * 0.95;
      boulderL.rotation.z = amt * deg(28);
      boulderR.position.x = amt * 0.95;
      boulderR.rotation.z = -amt * deg(28);
      crackGlow.visible = amt < 0.05;
    },
  };
}

/** Shockwave Ring + Weak-Spot Impact Burst */
export function buildImpactRing3D(colorHex = '#5cf2ff') {
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex, transparent: true, opacity: 0.0,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.95, 28), mat);
  ring.visible = false;
  return ring;
}
