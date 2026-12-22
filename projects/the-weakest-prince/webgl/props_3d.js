// Physics-Ready True-3D Purrfect Harvest Cat Summoner Props & Arenas
// Features: 100-Ton Golden Titan Bell with real dual grip handles, Overhead Timber Frame for Pendulum Log
// (zero floating ropes!), 14-Chunk Rigid-Body Shattering Boulder, Guardian War Mace, Impact Crater,
// Parkour Vault Pillars, and Clean Common-Sense Act-Based Staging (no signs photobombing boss fights!).

import * as THREE from 'three';
import { deg, hash01 } from './anim_engine.js';
import { evalBallisticBounce } from './physics_anim.js';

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

/**
 * Colossal 100-Ton Golden Titan Summon Bell (heavy brute-cat summoning bell!)
 * Origin sits at base center (y=0); sturdy steel-gold crossbar handle at y=1.68 so hands grip it cleanly!
 */
export function buildTitanBell3D(scale = 1.0) {
  const grp = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f5be2e', roughness: 0.24, metalness: 0.85 });
  const darkGold = new THREE.MeshStandardMaterial({ color: '#b57b14', roughness: 0.36, metalness: 0.78 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#2b3040', roughness: 0.45, metalness: 0.75 });
  const gemMat = new THREE.MeshBasicMaterial({ color: '#ff5268' });

  // Heavy flared bell skirt + upper dome
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1.06, 1.15, 20), goldMat);
  skirt.position.y = 0.62; skirt.castShadow = true; skirt.receiveShadow = true; grp.add(skirt);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.11, 10, 24), darkGold);
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.08; rim.castShadow = true; grp.add(rim);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), goldMat);
  dome.position.y = 1.16; dome.castShadow = true; grp.add(dome);

  // Cute-yet-colossal sculpted golden Cat Ears on bell crown!
  for (const sx of [-0.42, 0.42]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.46, 4), darkGold);
    ear.position.set(sx, 1.72, 0);
    ear.rotation.z = -sx * 0.45;
    ear.castShadow = true;
    grp.add(ear);
  }

  // Heavy iron clapper peeking out bottom
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), ironMat);
  clapper.position.y = 0.14; grp.add(clapper);

  // Solid dual-hand crossbar yoke handle at top (wide enough for both palms to grip cleanly!)
  for (const sx of [-0.46, 0.46]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.44, 8), ironMat);
    post.position.set(sx, 1.88, 0); grp.add(post);
  }
  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.38, 10), ironMat);
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.y = 2.08;
  handleBar.castShadow = true;
  grp.add(handleBar);

  // Engraved "100T" red power ruby emblem on front belly
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), gemMat);
  gem.scale.set(1.1, 1.1, 0.45);
  gem.position.set(0, 0.72, 0.88);
  grp.add(gem);

  grp.scale.setScalar(scale);
  return grp;
}

/** Tiny 1-Coin Cat Summoner Hand Bell (nimble glowing silver-cyan cat charm!) */
export function buildTinySummonBell3D(scale = 1.0) {
  const grp = new THREE.Group();
  const handleMat = new THREE.MeshStandardMaterial({ color: '#8f582c', roughness: 0.72 });
  const silverMat = new THREE.MeshStandardMaterial({ color: '#d8eeff', roughness: 0.20, metalness: 0.86 });
  const glowMat = new THREE.MeshBasicMaterial({ color: '#62f5ff' });

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.42, 10), handleMat);
  grip.position.y = 0.21; grp.add(grip);

  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.24, 0.34, 14), silverMat);
  cup.position.y = 0.56; cup.castShadow = true; grp.add(cup);

  const glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.10, 0), glowMat);
  glint.position.y = 0.82; grp.add(glint);

  grp.scale.setScalar(scale);
  return { root: grp, glint };
}

/** Towering Giant Guardian's Heavy Golden War Mace (real hand-gripped shaft + spiked octagonal head!) */
export function buildGuardianMace3D(scale = 1.0) {
  const grp = new THREE.Group();
  const shaftMat = new THREE.MeshStandardMaterial({ color: '#3b2434', roughness: 0.55, metalness: 0.35 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f5be2c', roughness: 0.22, metalness: 0.86 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#9ca8ba', roughness: 0.28, metalness: 0.84 });

  // Origin at hand grip (y=0), extending forward along +Y up to heavy mace head at y=3.6!
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 3.8, 10), shaftMat);
  shaft.position.y = 1.45; shaft.castShadow = true; grp.add(shaft);

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), goldMat);
  pommel.position.y = -0.45; grp.add(pommel);

  const headCore = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), goldMat);
  headCore.position.y = 3.55; headCore.castShadow = true; grp.add(headCore);

  // Bold 3D spikes around mace head
  const spikeDirs = [
    [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1],
    [0.7, 0.7, 0], [-0.7, 0.7, 0], [0, 0.7, 0.7], [0, 0.7, -0.7], [0, 1, 0],
  ];
  for (const d of spikeDirs) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 6), steelMat);
    const v = new THREE.Vector3(d[0], d[1], d[2]).normalize();
    sp.position.set(v.x * 0.72, 3.55 + v.y * 0.72, v.z * 0.72);
    sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
    sp.castShadow = true;
    grp.add(sp);
  }

  grp.scale.setScalar(scale);
  return grp;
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

  const velvetMat = new THREE.MeshStandardMaterial({ map: loadPBR('fabric.jpg', 2, 8), color: '#a81d34', roughness: 0.82 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f4c034', roughness: 0.24, metalness: 0.82 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: loadPBR('stone.jpg', 3, 2), color: '#c4cad6', roughness: 0.68 });

  const carpet = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.04, 15.0), velvetMat);
  carpet.position.set(0, 0.02, 1.5); carpet.receiveShadow = true; grp.add(carpet);
  for (const sx of [-1.82, 1.82]) {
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

  // Flanking Tall Castle Pillars + Closer Parkour Pillars (Shadow Cat physically vaults off left pillar at x=-2.7, z=0.4!)
  for (let i = 0; i < 6; i++) {
    const side = i < 3 ? -1 : 1;
    const pz = -6.8 + (i % 3) * 5.4;
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 9.5, 14), stoneMat);
    pil.position.set(side * 6.8, 4.75, pz); pil.castShadow = true; grp.add(pil);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.5), goldMat);
    cap.position.set(side * 6.8, 9.6, pz); grp.add(cap);
  }

  // Parkour Vault Pillars flanking combat lane (clean architectural columns, NEVER blocking center!)
  for (const sx of [-2.85, 2.85]) {
    const vPil = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 2.4, 12), stoneMat);
    vPil.position.set(sx, 1.2, 0.4); vPil.castShadow = true; vPil.receiveShadow = true; grp.add(vPil);
    const vTop = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, 1.15), goldMat);
    vTop.position.set(sx, 2.45, 0.4); vTop.castShadow = true; vTop.receiveShadow = true; grp.add(vTop);
  }

  // Grand Castle Gate Archway (z = 10.5)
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

  // ACT 1 CEREMONY PROPS (Common-sense staging: HIDDEN during Act 3 boss battle!)
  const ceremonyProps = new THREE.Group();
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 1.25, 16), stoneMat);
  ped.position.set(-1.75, 0.625, -2.6); ped.castShadow = true; ceremonyProps.add(ped);
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.16, 0.84), velvetMat);
  cushion.position.set(-1.75, 1.33, -2.6); ceremonyProps.add(cushion);

  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 1.05, 0.14),
    new THREE.MeshStandardMaterial({
      map: makePlaqueTexture(['100-TON', 'TITAN BELL'], '#3a1a2e', '#f8c42c', ['#ffe654', '#ffffff']),
      roughness: 0.45,
    })
  );
  plaque.position.set(1.55, 0.85, -2.4);
  plaque.rotation.y = deg(-14);
  ceremonyProps.add(plaque);
  grp.add(ceremonyProps);

  // 3D Mace Ground-Slam Impact Crater Decal (appears at exact mace strike point!)
  const craterGrp = new THREE.Group();
  const craterDisk = new THREE.Mesh(
    new THREE.RingGeometry(0.25, 1.45, 10),
    new THREE.MeshBasicMaterial({ color: '#181c28', transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  craterDisk.rotation.x = -Math.PI / 2;
  craterGrp.add(craterDisk);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const crack = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.03, 1.1 + hash01(i * 9) * 0.6),
      new THREE.MeshBasicMaterial({ color: '#0d1018' })
    );
    crack.position.set(Math.cos(a) * 1.15, 0.02, Math.sin(a) * 1.15);
    crack.rotation.y = -a + Math.PI / 2;
    craterGrp.add(crack);
  }
  craterGrp.position.set(0, 0.04, 1.2);
  craterGrp.visible = false;
  grp.add(craterGrp);

  return {
    group: grp,
    ceremonyProps,
    craterGrp,
    pedestalPos: [-1.75, 1.56, -2.6],
    vaultPillarTopL: [-2.85, 2.58, 0.4],
  };
}

/** SET 2: Misty Bamboo Orchard Training Grounds (x = 90) with True Timber Pendulum Frame & 14-Chunk Physics Boulder! */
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

  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(5.8, 6.1, 0.16, 28),
    new THREE.MeshStandardMaterial({ map: loadPBR('cobble.jpg', 4, 4), color: '#b8c4bc', roughness: 0.72 })
  );
  pad.position.y = 0.08; pad.receiveShadow = true; grp.add(pad);

  // 28 Tall Segmented Emerald Bamboo Stalks
  const bamMat = new THREE.MeshStandardMaterial({ color: '#3b8c4e', roughness: 0.52 });
  const nodeMat = new THREE.MeshStandardMaterial({ color: '#6ec476', roughness: 0.48 });
  const stalks = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    if (Math.sin(a) > 0.65 && Math.abs(Math.cos(a)) < 0.58) continue;
    const rad = 7.6 + hash01(i * 7 + 1) * 8.5;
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

  // Real Wooden A-Frame Overhead Beam Supporting the Swinging Training Log (NO floating rope in empty sky!)
  const rigGrp = new THREE.Group();
  rigGrp.position.set(-0.6, 0.16, -1.4);
  const woodMat = new THREE.MeshStandardMaterial({ map: loadPBR('wood.jpg', 2, 1), color: '#7a5233', roughness: 0.78 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#c2a068', roughness: 0.9 });

  for (const sx of [-2.8, 2.8]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 6.2, 8), woodMat);
    post.position.set(sx, 3.1, 0); post.castShadow = true; rigGrp.add(post);
  }
  const topBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 6.2, 8), woodMat);
  topBeam.rotation.z = Math.PI / 2; topBeam.position.set(0, 6.1, 0); topBeam.castShadow = true; rigGrp.add(topBeam);

  // Physical Pendulum Log Pivot hanging squarely from topBeam at y = 6.1!
  const logPivot = new THREE.Group();
  logPivot.position.set(0, 6.1, 0);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.45, 8), ropeMat);
  rope.position.y = -1.725; logPivot.add(rope);
  // Log rests at local y = -3.45 -> world center y = 2.81, bottom y = 2.43 (clears ducking Gary with a crisp 0.5u gap!)
  const logMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 2.5, 12), woodMat);
  logMesh.rotation.x = Math.PI / 2; logMesh.position.y = -3.45; logMesh.castShadow = true; logPivot.add(logMesh);
  rigGrp.add(logPivot);
  grp.add(rigGrp);

  // Intact Training Boulder + 14 REAL Rigid-Body Shattering Stone Chunks!
  const boulderGrp = new THREE.Group();
  boulderGrp.position.set(2.2, 0.16, -1.2);
  const rockMat = new THREE.MeshStandardMaterial({ map: loadPBR('stone.jpg', 2, 2), color: '#6b7582', roughness: 0.82 });
  const rockDark = new THREE.MeshStandardMaterial({ map: loadPBR('stone.jpg', 1, 1), color: '#4d5662', roughness: 0.88 });

  const intactBoulder = new THREE.Group();
  const mainRock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18, 1), rockMat);
  mainRock.position.y = 1.08; mainRock.castShadow = true; mainRock.receiveShadow = true; intactBoulder.add(mainRock);
  // Glowing cyan structural weak-spot crack facing Shadow Cat's leap!
  const crackGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.34, 20),
    new THREE.MeshBasicMaterial({ color: '#64f5ff', side: THREE.DoubleSide })
  );
  crackGlow.position.set(-1.05, 1.10, 0.48);
  crackGlow.rotation.y = deg(-66);
  intactBoulder.add(crackGlow);
  boulderGrp.add(intactBoulder);

  // 14 Deterministic Rigid-Body Shatter Chunks (fly, spin, bounce off cobblestones with gravity!)
  const chunks = [];
  for (let i = 0; i < 14; i++) {
    const r = 0.24 + hash01(i * 19 + 3) * 0.30;
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), i % 2 === 0 ? rockMat : rockDark);
    m.castShadow = true;
    m.receiveShadow = true;
    m.visible = false;
    boulderGrp.add(m);
    const ang = (i / 14) * Math.PI * 2 + hash01(i * 7) * 0.5;
    const hSpd = 2.8 + hash01(i * 13 + 5) * 5.2;
    const vSpd = 4.5 + hash01(i * 17 + 1) * 5.5;
    chunks.push({
      mesh: m,
      r,
      p0: [Math.cos(ang) * 0.45, 0.75 + hash01(i * 23) * 0.75, Math.sin(ang) * 0.45],
      // Bias blast direction slightly rightward (+X) matching Shadow Cat's impact momentum!
      v0: [Math.cos(ang) * hSpd + 2.4, vSpd, Math.sin(ang) * hSpd],
      omega: [(hash01(i * 31) - 0.5) * 14, (hash01(i * 37) - 0.5) * 12, (hash01(i * 41) - 0.5) * 14],
    });
  }
  grp.add(boulderGrp);

  return {
    group: grp,
    rigGrp,
    logPivot,
    boulderGrp,
    updateBamboo(t) {
      for (const s of stalks) {
        s.rotation.z = Math.sin(t * 1.1 + s.userData.seed) * 0.032;
      }
    },
    updateBoulderPhysics(t, tImpact) {
      if (tImpact === null || t < tImpact) {
        intactBoulder.visible = true;
        for (const ch of chunks) ch.mesh.visible = false;
        return;
      }
      intactBoulder.visible = false;
      const dt = t - tImpact;
      for (const ch of chunks) {
        ch.mesh.visible = true;
        const st = evalBallisticBounce({
          p0: ch.p0,
          v0: ch.v0,
          dt,
          g: 26.0,
          floorY: ch.r * 0.85,
          restitution: 0.40,
          friction: 0.65,
          omega: ch.omega,
          maxBounces: 4,
        });
        ch.mesh.position.set(st.pos[0], st.pos[1], st.pos[2]);
        ch.mesh.rotation.set(st.rot[0], st.rot[1], st.rot[2]);
      }
    },
  };
}

/** Shockwave Ring */
export function buildImpactRing3D(colorHex = '#5cf2ff') {
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex, transparent: true, opacity: 0.0,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.95, 28), mat);
  ring.visible = false;
  return ring;
}

/** Forbidden Void Summon Crystal (held by Briggs -> smashed into 10 glowing bouncing crystal shards!) */
export function buildVoidCrystal3D(scene, scale = 1.0) {
  const crystal = new THREE.Group();
  const cMat = new THREE.MeshStandardMaterial({
    color: '#ff1e56', emissive: '#a80044', emissiveIntensity: 1.4,
    roughness: 0.15, metalness: 0.35,
  });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), cMat);
  core.scale.set(0.75, 1.55, 0.75);
  core.castShadow = true;
  crystal.add(core);

  const glow = new THREE.PointLight('#ff2266', 4.5, 10, 1.5);
  crystal.add(glow);
  crystal.scale.setScalar(scale);
  crystal.visible = false;
  scene.add(crystal);

  // 10 Ballistic Glowing Void Crystal Shards flying & bouncing on smash!
  const shards = [];
  const sMat = new THREE.MeshBasicMaterial({ color: '#ff3377' });
  const sMat2 = new THREE.MeshBasicMaterial({ color: '#b84dff' });
  for (let i = 0; i < 10; i++) {
    const r = 0.09 + hash01(i * 19 + 5) * 0.10;
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(r, 0), i % 2 === 0 ? sMat : sMat2);
    m.visible = false;
    scene.add(m);
    const ang = (i / 10) * Math.PI * 2 + hash01(i * 7) * 0.5;
    const sp = 2.4 + hash01(i * 11 + 2) * 3.8;
    shards.push({
      mesh: m, r,
      v0: [Math.cos(ang) * sp, 3.8 + hash01(i * 17) * 3.8, Math.sin(ang) * sp],
      omega: [(hash01(i * 23) - 0.5) * 18, (hash01(i * 29) - 0.5) * 16, (hash01(i * 31) - 0.5) * 18],
    });
  }

  return {
    crystal,
    hideAll() {
      crystal.visible = false;
      for (const s of shards) s.mesh.visible = false;
    },
    updateShatter(t, tSmash, origin) {
      if (t < tSmash) {
        for (const s of shards) s.mesh.visible = false;
        return;
      }
      crystal.visible = false;
      const dt = t - tSmash;
      for (const s of shards) {
        s.mesh.visible = true;
        const st = evalBallisticBounce({
          p0: origin, v0: s.v0, dt, g: 26.0, floorY: s.r * 0.9,
          restitution: 0.45, friction: 0.62, omega: s.omega, maxBounces: 3,
        });
        s.mesh.position.set(st.pos[0], st.pos[1], st.pos[2]);
        s.mesh.rotation.set(st.rot[0], st.rot[1], st.rot[2]);
      }
    },
  };
}

/** PART 2 CLIFFHANGER: Spinning 3D Void Rift Portal + Colossal Shadowed Cat Silhouette + Giant Glowing Crimson Eyes! */
export function buildVoidPortalAndEyes3D() {
  const grp = new THREE.Group();
  grp.position.set(0.0, 5.15, -8.5);
  grp.visible = false;

  // Pitch-black abyss inner vortex disc
  const abyss = new THREE.Mesh(
    new THREE.CircleGeometry(3.45, 32),
    new THREE.MeshBasicMaterial({ color: '#07020c', side: THREE.DoubleSide })
  );
  grp.add(abyss);

  // Swirling Crimson-Violet Outer Rift Rings
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(3.35, 3.95, 32),
    new THREE.MeshBasicMaterial({ color: '#ff1e56', transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  outerRing.position.z = 0.05;
  grp.add(outerRing);

  const runeRing = new THREE.Mesh(
    new THREE.RingGeometry(3.95, 4.45, 8),
    new THREE.MeshBasicMaterial({ color: '#a238ff', transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
  );
  runeRing.position.z = 0.08;
  grp.add(runeRing);

  // Colossal Dark Cat Silhouette (Giant Void Head + Towering Pointed Cat Ears emerging from rift!)
  const silMat = new THREE.MeshStandardMaterial({ color: '#11061c', roughness: 0.85, emissive: '#220624', emissiveIntensity: 0.45 });
  const titanHead = new THREE.Mesh(new THREE.SphereGeometry(2.35, 18, 14), silMat);
  titanHead.scale.set(1.18, 0.96, 0.65);
  titanHead.position.set(0, -0.15, 0.12);
  grp.add(titanHead);

  for (const sx of [-1.65, 1.65]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.25, 4), silMat);
    ear.position.set(sx, 2.15, 0.12);
    ear.rotation.z = -sx * 0.14;
    grp.add(ear);
    const earGlow = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 1.45, 4),
      new THREE.MeshBasicMaterial({ color: '#ff245c', transparent: true, opacity: 0.55 })
    );
    earGlow.position.set(sx * 0.98, 2.02, 0.52);
    earGlow.rotation.z = -sx * 0.14;
    grp.add(earGlow);
  }

  // TWO GIGANTIC GLOWING CRIMSON FELINE SLIT EYES (blink smoothly open from narrow predator slits!)
  const makeGiantEye = (side) => {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 1.18, 0.25, 1.55);
    eyePivot.rotation.z = -side * deg(12); // fierce predator angle!

    // Outer blazing crimson almond iris
    const eyeShape = new THREE.Shape();
    eyeShape.moveTo(-0.76, 0);
    eyeShape.quadraticCurveTo(0, 0.56, 0.76, 0);
    eyeShape.quadraticCurveTo(0, -0.44, -0.76, 0);
    const iris = new THREE.Mesh(
      new THREE.ShapeGeometry(eyeShape, 16),
      new THREE.MeshBasicMaterial({ color: '#ff1840', side: THREE.DoubleSide })
    );
    eyePivot.add(iris);

    // Bright fiery inner glow core
    const inner = new THREE.Mesh(
      new THREE.ShapeGeometry(eyeShape, 14),
      new THREE.MeshBasicMaterial({ color: '#ff8855', side: THREE.DoubleSide })
    );
    inner.scale.set(0.66, 0.66, 1);
    inner.position.z = 0.03;
    eyePivot.add(inner);

    // Razor-sharp black vertical feline slit pupil!
    const slitShape = new THREE.Shape();
    slitShape.moveTo(0, 0.34);
    slitShape.quadraticCurveTo(0.14, 0, 0, -0.32);
    slitShape.quadraticCurveTo(-0.14, 0, 0, 0.34);
    const slit = new THREE.Mesh(
      new THREE.ShapeGeometry(slitShape, 10),
      new THREE.MeshBasicMaterial({ color: '#09020a', side: THREE.DoubleSide })
    );
    slit.position.z = 0.06;
    eyePivot.add(slit);

    return eyePivot;
  };

  const eyeL = makeGiantEye(-1);
  const eyeR = makeGiantEye(1);
  grp.add(eyeL, eyeR);

  const portalLight = new THREE.PointLight('#ff1848', 0.0, 26, 1.2);
  portalLight.position.set(0, 0.3, 2.8);
  grp.add(portalLight);

  return {
    group: grp,
    update(t, openP, eyeOpenP) {
      grp.visible = openP > 0.01;
      if (!grp.visible) return;
      const sc = 0.05 + openP * 0.95;
      grp.scale.setScalar(sc);
      outerRing.rotation.z = t * 2.2;
      runeRing.rotation.z = -t * 1.45;
      const pulse = 0.92 + Math.sin(t * 7.5) * 0.08;
      portalLight.intensity = openP * 11.0 * pulse;

      // Giant crimson eyes blink open smoothly from razor-thin slits -> fierce blazing glare!
      const ey = Math.max(0.03, eyeOpenP);
      eyeL.visible = eyeOpenP > 0.02;
      eyeR.visible = eyeOpenP > 0.02;
      eyeL.scale.set(1.0, ey, 1.0);
      eyeR.scale.set(1.0, ey, 1.0);
    },
  };
}
