// ============================================================================
// Episode 2: Mount Hua — 6 Richly Dressed 3D Architectural Sets (Option B x A)
// ============================================================================
// Built purely with standard Three.js meshes + sculpted PBR GLB props +
// AI-generated icon/decal/vfx textures so capture.mjs -> build.py compiles
// 100% natively into Blender 5.3 Cycles (AgX, OIDN, packed textures)!
// ============================================================================
import * as THREE from 'three';

function mat(col, rough = 0.72, metal = 0.05, opts = {}) {
  const m = new THREE.MeshStandardMaterial({
    color: col,
    roughness: rough,
    metalness: metal,
    emissive: opts.emissive !== undefined ? opts.emissive : 0x000000,
    emissiveIntensity: opts.emissiveIntensity !== undefined ? opts.emissiveIntensity : 0.0,
    transparent: Boolean(opts.transparent),
    opacity: opts.opacity !== undefined ? opts.opacity : 1.0,
    side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  });
  if (opts.map) {
    m.map = opts.map;
    m.color.setHex(0xffffff);
  }
  if (opts.shader) m.userData.shader = opts.shader;
  if (opts.name) m.name = opts.name;
  return m;
}

function addBox(parent, w, h, d, material, x = 0, y = 0, z = 0, name = 'Block', rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCyl(parent, rt, rb, h, segs, material, x = 0, y = 0, z = 0, name = 'Pillar', rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addPlane(parent, w, h, material, x = 0, y = 0, z = 0, name = 'Decal', rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.name = name;
  parent.add(mesh);
  return mesh;
}

function addParticles(parent, name, count, area, colorHex, size) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (((i * 73) % 100) / 100 - 0.5) * area.x;
    pos[i * 3 + 1] = (((i * 37) % 100) / 100) * area.y;
    pos[i * 3 + 2] = (((i * 53) % 100) / 100 - 0.5) * area.z;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: colorHex, size, transparent: true, opacity: 0.78 });
  const pts = new THREE.Points(geo, m);
  pts.name = name;
  pts.userData.area = area;
  pts.userData.count = count;
  parent.add(pts);
  return pts;
}

function cloneAt(proto, parent, x, y, z, ry = 0, s = 1, name = null) {
  const c = proto.clone(true);
  c.position.set(x, y, z);
  c.rotation.set(0, ry, 0);
  c.scale.setScalar(s);
  if (name) c.name = name;
  parent.add(c);
  return c;
}

function addMountainHorizon(parent, yBase = -8, zDist = -38, colNear = 0x2e3b52, colFar = 0x4b5c78) {
  const g = new THREE.Group();
  g.name = 'MountainHorizon';
  const mNear = mat(colNear, 0.92, 0.02, { name: 'PeakNear' });
  const mFar = mat(colFar, 0.95, 0.0, { name: 'PeakFar' });
  const peaks = [
    [-28, yBase + 16, zDist, 14, 34, mNear],
    [-12, yBase + 21, zDist - 10, 16, 42, mFar],
    [4, yBase + 18, zDist - 4, 15, 36, mNear],
    [20, yBase + 24, zDist - 12, 18, 46, mFar],
    [34, yBase + 15, zDist + 2, 13, 30, mNear],
  ];
  peaks.forEach(([x, y, z, rad, h, m], idx) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), m);
    cone.position.set(x, y, z);
    cone.rotation.y = idx * 0.85;
    cone.name = `Peak_${idx}`;
    g.add(cone);
  });
  // Soft misty cloud bank plane
  const mMist = mat(0xdde8f5, 0.9, 0.0, { transparent: true, opacity: 0.28, doubleSide: true, name: 'CloudMist' });
  addPlane(g, 110, 26, mMist, 0, yBase + 6, zDist + 10, 'CloudSea', -Math.PI * 0.42, 0, 0);
  parent.add(g);
  return g;
}

function addPagodaPavilion(parent, x, y, z, w, d, h, mPillar, mRoof, mTrim, name = 'Pavilion') {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, y, z);
  // Raised granite base slab
  addBox(g, w + 1.4, 0.6, d + 1.4, mat(0x7c828c, 0.86, 0.04, { name: 'PavBase' }), 0, 0.3, 0, 'Base');
  // 4 vermilion corner columns
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addCyl(g, 0.32, 0.36, h, 12, mPillar, sx * (w * 0.44), 0.6 + h * 0.5, sz * (d * 0.44), `Col_${sx}_${sz}`);
    }
  }
  // Ornate architrave beam
  addBox(g, w + 0.6, 0.55, d + 0.6, mTrim, 0, 0.6 + h, 0, 'Beam');
  // Swept two-tier slate pagoda roof
  const r1 = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.88, 2.2, 4), mRoof);
  r1.position.set(0, 0.6 + h + 1.25, 0);
  r1.rotation.y = Math.PI * 0.25;
  r1.name = 'RoofLower';
  g.add(r1);
  const r2 = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.52, 1.8, 4), mRoof);
  r2.position.set(0, 0.6 + h + 2.85, 0);
  r2.rotation.y = Math.PI * 0.25;
  r2.name = 'RoofUpper';
  g.add(r2);
  parent.add(g);
  return g;
}

export function buildAllEp2Sets(scene, { PROPS, tex, protoSoldiers }) {
  const SETS = {};
  const REFS = {};

  // Shared high-contrast wuxia PBR materials
  const mGranite = mat(0x888d96, 0.84, 0.04, { name: 'GraniteStone' });
  const mGraniteDark = mat(0x525762, 0.88, 0.05, { name: 'GraniteDark' });
  const mCourtyardTile = mat(0x9a958d, 0.78, 0.05, { name: 'CourtyardTile' });
  const mVermilion = mat(0x9c2228, 0.46, 0.10, { name: 'VermilionLacquer' });
  const mSlateRoof = mat(0x323b4a, 0.68, 0.12, { name: 'SlateRoof' });
  const mDarkWood = mat(0x473022, 0.74, 0.05, { name: 'AgedCedar' });
  const mGoldTrim = mat(0xd8a83e, 0.30, 0.86, { name: 'GildedBronze' });
  const mFlame = mat(0xff8c22, 0.2, 0.0, {
    emissive: 0xff6a14,
    emissiveIntensity: 3.4,
    shader: 'flame',
    transparent: true,
    opacity: 0.92,
    doubleSide: true,
    name: 'BrazierFlame',
  });

  // AI-textured decals & emblems
  const mScroll = mat(0xffffff, 0.72, 0.02, { map: tex.scrollHua, transparent: true, doubleSide: true, name: 'ScrollHuaMat' });
  const mStoneSeal = mat(0xffffff, 0.68, 0.08, {
    map: tex.stoneSeal,
    transparent: true,
    emissive: 0xff8c52,
    emissiveIntensity: 0.35,
    name: 'StoneSealMat',
  });
  const mBladeCrest = mat(0xffffff, 0.48, 0.18, { map: tex.bladeEmblem, transparent: true, doubleSide: true, name: 'BladeCrestMat' });
  const mPlumCrest = mat(0xffffff, 0.48, 0.15, { map: tex.plumCrest, transparent: true, doubleSide: true, name: 'PlumCrestMat' });
  const mPetalCard = mat(0xffffff, 0.55, 0.0, {
    map: tex.plumPetal,
    transparent: true,
    doubleSide: true,
    emissive: 0xff7da0,
    emissiveIntensity: 0.25,
    name: 'HeroPetalMat',
  });

  // =========================================================================
  // SET 1: MOUNT HUA SUNLIT TERRACE (Ep 1 Cliffhanger Direct Match! Sc 01-02)
  // =========================================================================
  const s1 = new THREE.Group();
  s1.name = 'Set01_Terrace';
  addBox(s1, 34, 1.0, 34, mGranite, 0, -0.5, 0, 'TerraceFloor');
  // Ornate carved stone balustrade along rear & sides
  addBox(s1, 32, 1.35, 0.55, mGraniteDark, 0, 0.68, -11.5, 'RearRail');
  for (let px = -14; px <= 14; px += 3.5) {
    addBox(s1, 0.72, 1.85, 0.72, mGranite, px, 0.92, -11.5, `RailPost_${px}`);
  }
  addPagodaPavilion(s1, 0, 0, -14.5, 11.5, 7.5, 6.2, mVermilion, mSlateRoof, mGoldTrim, 'TerracePavilion');
  // Hanging Mount Hua ink-wash scroll inside pavilion backdrop
  addPlane(s1, 3.6, 5.2, mScroll, 0, 4.1, -10.8, 'TerraceScroll');
  // Ancient sculpted plum trees framing left & right edges (clear center sightline!)
  cloneAt(PROPS.plum_tree, s1, -9.2, 0, -6.5, 0.4, 1.15, 'TerracePlumL');
  cloneAt(PROPS.plum_tree, s1, 9.4, 0, -5.8, -1.2, 1.10, 'TerracePlumR');
  // Glowing AI-lattice stone lanterns flanking terrace steps
  cloneAt(PROPS.stone_lantern, s1, -5.6, 0, -7.8, 0.2, 0.95, 'TerraceLanternL');
  cloneAt(PROPS.stone_lantern, s1, 5.6, 0, -7.8, -0.2, 0.95, 'TerraceLanternR');
  // Live reflective bronze mirror stand (used in Sc 02B!)
  const mirrorGroup = new THREE.Group();
  mirrorGroup.name = 'BronzeMirrorStand';
  mirrorGroup.position.set(-4.2, 0, 1.8);
  mirrorGroup.rotation.y = 0.62;
  addBox(mirrorGroup, 2.5, 0.28, 1.1, mDarkWood, 0, 0.14, 0, 'MirrorBase');
  addBox(mirrorGroup, 0.24, 5.4, 0.24, mDarkWood, -1.12, 2.7, 0, 'MirrorPostL');
  addBox(mirrorGroup, 0.24, 5.4, 0.24, mDarkWood, 1.12, 2.7, 0, 'MirrorPostR');
  addBox(mirrorGroup, 2.6, 0.30, 0.30, mGoldTrim, 0, 5.42, 0, 'MirrorTop');
  const mMirror = new THREE.MeshStandardMaterial({ color: 0xf0d6ba, roughness: 0.03, metalness: 1.0, name: 'MirrorLiveMat' });
  mMirror.userData.shader = 'mirror';
  const mirrorPane = addPlane(mirrorGroup, 1.98, 4.2, mMirror, 0, 3.25, 0.08, 'MirrorLiveSurface');
  REFS.mirrorGroup = mirrorGroup;
  REFS.mirrorPane = mirrorPane;
  s1.add(mirrorGroup);
  addMountainHorizon(s1, -9, -40, 0x3b4d68, 0x6f83a3);
  addParticles(s1, 'TerracePetals', 150, { x: 24, y: 12, z: 22 }, 0xffa6be, 0.22);
  s1.visible = false;
  scene.add(s1);
  SETS[1] = s1;

  // =========================================================================
  // SET 2: VERMILION COURTYARD & ELDER BALCONY (Sc 03 & Sc 09)
  // =========================================================================
  const s2 = new THREE.Group();
  s2.name = 'Set02_Courtyard';
  addBox(s2, 38, 1.0, 38, mCourtyardTile, 0, -0.5, 0, 'CourtyardFloor');
  // Grand vermilion colonnade flanking left & right
  for (const sx of [-8.8, 8.8]) {
    for (let pz = -12; pz <= 8; pz += 5.0) {
      addCyl(s2, 0.40, 0.44, 7.6, 12, mVermilion, sx, 3.8, pz, `CourtPillar_${sx}_${pz}`);
    }
    addBox(s2, 1.4, 0.65, 24, mDarkWood, sx, 7.8, -2, `CourtBeam_${sx}`);
    addBox(s2, 3.4, 0.45, 25, mSlateRoof, sx * 0.96, 8.45, -2, `CourtEave_${sx}`, 0, 0, sx > 0 ? 0.24 : -0.24);
  }
  // Rear ceremonial hall & elevated elder viewing gallery (Y = 3.6!)
  addBox(s2, 22, 3.6, 6.5, mGraniteDark, 0, 1.8, -12.5, 'ElderGalleryBase');
  addBox(s2, 22, 0.9, 0.35, mVermilion, 0, 4.05, -9.35, 'ElderGalleryRail');
  addBox(s2, 22, 6.5, 0.8, mDarkWood, 0, 6.8, -15.4, 'HallWall');
  addPlane(s2, 4.4, 6.2, mScroll, 0, 6.9, -14.8, 'HallCenterScroll');
  addPlane(s2, 2.8, 2.8, mPlumCrest, -5.8, 6.9, -14.8, 'HallCrestL');
  addPlane(s2, 2.8, 2.8, mPlumCrest, 5.8, 6.9, -14.8, 'HallCrestR');
  // Carved stone water basin in courtyard center-left
  addCyl(s2, 1.45, 1.15, 1.15, 14, mGranite, -3.6, 0.58, 1.2, 'StoneBasin');
  addCyl(s2, 1.28, 1.28, 0.08, 14, mat(0x28566e, 0.12, 0.72, { shader: 'water', name: 'BasinWater' }), -3.6, 1.12, 1.2, 'BasinWater');
  cloneAt(PROPS.stone_lantern, s2, -6.4, 0, -6.8, 0.3, 0.92, 'CourtLanternL');
  cloneAt(PROPS.stone_lantern, s2, 6.4, 0, -6.8, -0.3, 0.92, 'CourtLanternR');
  cloneAt(PROPS.plum_tree, s2, -11.5, 0, -4.5, 0.8, 1.22, 'CourtPlumL');
  cloneAt(PROPS.plum_tree, s2, 11.5, 0, -4.5, -0.9, 1.18, 'CourtPlumR');
  // Hero sliceable AI plum blossom petal (Sc 09 Clue 3!)
  const splitPetalGroup = new THREE.Group();
  splitPetalGroup.name = 'HeroSplitPetal';
  const petalL = addPlane(splitPetalGroup, 0.58, 0.58, mPetalCard, -0.02, 0, 0, 'PetalHalfL');
  const petalR = addPlane(splitPetalGroup, 0.58, 0.58, mPetalCard, 0.02, 0, 0, 'PetalHalfR');
  splitPetalGroup.visible = false;
  s2.add(splitPetalGroup);
  REFS.splitPetal = { group: splitPetalGroup, left: petalL, right: petalR };
  addParticles(s2, 'CourtPetals', 140, { x: 26, y: 12, z: 24 }, 0xffa4bc, 0.22);
  s2.visible = false;
  scene.add(s2);
  SETS[2] = s2;

  // =========================================================================
  // SET 3: 1,000 MIST STEPS & FORGOTTEN SHRINE (Sc 04-07 — AI Stone Seal!)
  // =========================================================================
  const s3 = new THREE.Group();
  s3.name = 'Set03_Shrine';
  // Main stone dais at Y = 0.000
  addBox(s3, 24, 1.2, 24, mGranite, 0, -0.6, 0, 'ShrineDais');
  // Descending stone stair flights toward +Z (giving 1,000 misty steps depth!)
  for (let st = 0; st < 16; st++) {
    addBox(s3, 8.8, 0.55, 1.45, st % 2 ? mGranite : mGraniteDark, 0, -0.35 - st * 0.48, 12.2 + st * 1.35, `MistStep_${st}`);
  }
  // Hero AI 5-Petal Mount Hua Stone Seal embedded flush at center of dais (Y = 0.025)!
  const sealDisk = addPlane(s3, 5.4, 5.4, mStoneSeal, 0, 0.025, 0.2, 'FivePetalStoneSeal', -Math.PI * 0.5, 0, 0);
  REFS.stoneSealMat = mStoneSeal;
  REFS.stoneSealMesh = sealDisk;
  // Glowing golden meridian cultivation rings (animated in Sc 07!)
  const qiRings = [];
  for (let i = 0; i < 3; i++) {
    const rm = mat(0xffd252, 0.2, 0.1, {
      emissive: i === 1 ? 0xff7da6 : 0xffc83d,
      emissiveIntensity: 2.6,
      transparent: true,
      opacity: 0.0,
      shader: 'flat',
      name: `QiRingMat_${i}`,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6 + i * 1.15, 0.055, 10, 48), rm);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(0, 0.12 + i * 0.04, 0.2);
    ring.name = `QiRing_${i}`;
    s3.add(ring);
    qiRings.push(ring);
  }
  REFS.qiRings = qiRings;
  // Granite sword-groove glow slashes (Clue 2: Master Tom's sweeping blade!)
  const grooves = [];
  for (let g = 0; g < 3; g++) {
    const gm = mat(0xffe07d, 0.2, 0.0, {
      emissive: 0xffae34,
      emissiveIntensity: 3.2,
      transparent: true,
      opacity: 0.0,
      shader: 'flat',
      name: `GrooveMat_${g}`,
    });
    const sl = addBox(s3, 3.8, 0.04, 0.07, gm, -0.6 + g * 0.5, 0.03, 1.8 - g * 0.85, `GraniteGroove_${g}`, 0, 0.32 - g * 0.14, 0);
    grooves.push(sl);
  }
  REFS.graniteGrooves = grooves;

  // Weathered Forgotten Shrine Pavilion behind dais
  addPagodaPavilion(s3, 0, 0, -9.6, 10.2, 6.8, 5.8, mVermilion, mSlateRoof, mDarkWood, 'ForgottenShrine');
  addPlane(s3, 3.4, 4.8, mScroll, 0, 3.8, -6.5, 'ShrineScroll');
  // Smoking bronze incense censer on altar plinth
  addBox(s3, 2.2, 1.2, 1.4, mGraniteDark, 0, 0.6, -5.6, 'ShrineAltar');
  cloneAt(PROPS.incense_censer, s3, 0, 1.2, -5.6, 0.0, 1.15, 'ShrineCenser');
  // 4 glowing AI lattice stone lanterns lining stairs & shrine
  cloneAt(PROPS.stone_lantern, s3, -5.2, 0, -4.4, 0.35, 1.0, 'ShrineLanternFL');
  cloneAt(PROPS.stone_lantern, s3, 5.2, 0, -4.4, -0.35, 1.0, 'ShrineLanternFR');
  cloneAt(PROPS.stone_lantern, s3, -4.8, -1.8, 15.8, 0.15, 0.95, 'StepLanternL');
  cloneAt(PROPS.stone_lantern, s3, 4.8, -1.8, 15.8, -0.15, 0.95, 'StepLanternR');
  cloneAt(PROPS.plum_tree, s3, -8.8, 0, -2.5, 0.7, 1.25, 'ShrinePlumL');
  cloneAt(PROPS.plum_tree, s3, 8.6, 0, -3.2, -1.1, 1.20, 'ShrinePlumR');
  addMountainHorizon(s3, -10, -42, 0x263148, 0x435674);
  addParticles(s3, 'ShrinePetals', 180, { x: 24, y: 12, z: 24 }, 0xffaec4, 0.22);
  s3.visible = false;
  scene.add(s3);
  SETS[3] = s3;

  // =========================================================================
  // SET 4: 3-TIME TRAINING PEAKS (Cliff Posts + Split Boulder, Sc 08)
  // =========================================================================
  const s4 = new THREE.Group();
  s4.name = 'Set04_TrainingPeaks';
  addBox(s4, 30, 2.0, 26, mGraniteDark, 0, -1.0, 0, 'CliffPlateau');
  // Sculpted iron-banded cedar cliff training posts!
  const postsObj = cloneAt(PROPS.cliff_posts, s4, 0, 0, -0.8, 0, 1.0, 'CliffTrainingPosts');
  REFS.cliffPosts = postsObj;
  // Cleavable Sunset Granite Boulder (2 crisp halves that split apart cleanly!)
  const boulderGroup = new THREE.Group();
  boulderGroup.name = 'SplitBoulderGroup';
  boulderGroup.position.set(0, 0, 2.2);
  const bHalfL = addBox(boulderGroup, 1.35, 2.55, 2.15, mGranite, -0.68, 1.275, 0, 'BoulderHalfL');
  const bHalfR = addBox(boulderGroup, 1.35, 2.55, 2.15, mGranite, 0.68, 1.275, 0, 'BoulderHalfR');
  // Glowing golden Qi crack seam between halves
  const bGlow = addBox(boulderGroup, 0.08, 2.60, 2.22, mat(0xffd85a, 0.2, 0.0, {
    emissive: 0xffc038, emissiveIntensity: 3.2, shader: 'flat', transparent: true, opacity: 0.0, name: 'BoulderSeamGlow',
  }), 0, 1.30, 0, 'BoulderSeam');
  s4.add(boulderGroup);
  REFS.boulder = { group: boulderGroup, left: bHalfL, right: bHalfR, seam: bGlow };
  cloneAt(PROPS.plum_tree, s4, -9.5, 0, -6.2, 0.5, 1.3, 'PeakPlumL');
  cloneAt(PROPS.plum_tree, s4, 9.2, 0, -5.8, -0.9, 1.22, 'PeakPlumR');
  addMountainHorizon(s4, -14, -44, 0x3a3248, 0x725264);
  addParticles(s4, 'PeakRain', 220, { x: 24, y: 15, z: 22 }, 0xbcd8ff, 0.16);
  s4.visible = false;
  scene.add(s4);
  SETS[4] = s4;

  // =========================================================================
  // SET 5: GRAND MOUNT HUA GATE & 3-TIER SIEGE STEPS (Sc 10-15 + Duel!)
  // =========================================================================
  const s5 = new THREE.Group();
  s5.name = 'Set05_GrandGate';
  // Flat wide battle terrace at Y = 0.000 covering Z = -18..+14 (keeps 4-move duel grounded at exact Y=0!)
  addBox(s5, 42, 1.2, 34, mGranite, 0, -0.6, -2, 'GateArenaFloor');
  // Lower stepped mountain siege terraces descending cleanly beyond Z = +15!
  for (let tier = 0; tier < 10; tier++) {
    addBox(s5, 42, 0.85, 2.8, tier % 2 ? mGraniteDark : mGranite, 0, -0.95 - tier * 0.72, 16.2 + tier * 2.6, `SiegeStep_${tier}`);
  }
  // Towering Grand Mount Hua Gate Wall at Z = -9.5
  addBox(s5, 13, 9.2, 2.2, mGraniteDark, -11.5, 4.6, -9.5, 'GateWallL');
  addBox(s5, 13, 9.2, 2.2, mGraniteDark, 11.5, 4.6, -9.5, 'GateWallR');
  addBox(s5, 11.4, 2.6, 2.5, mVermilion, 0, 8.6, -9.5, 'GateArchLintel');
  // Grand double-tiered gatehouse pagoda roof
  const gRoof = new THREE.Mesh(new THREE.ConeGeometry(11.8, 3.6, 4), mSlateRoof);
  gRoof.position.set(0, 11.6, -9.5);
  gRoof.rotation.y = Math.PI * 0.25;
  gRoof.scale.set(1.65, 1.0, 0.65);
  gRoof.name = 'GrandGateRoof';
  s5.add(gRoof);
  // Hero Mount Hua Emblem plaque centered above gate arch!
  addPlane(s5, 3.2, 3.2, mPlumCrest, 0, 8.65, -8.18, 'GateCenterCrest');

  // Articulated Red Double Gate Doors (swing wide open in Sc 12 at t=104.8s!)
  const gatePivotL = new THREE.Group();
  gatePivotL.name = 'GateDoorPivot_L';
  gatePivotL.position.set(-4.8, 0, -9.5);
  addBox(gatePivotL, 4.75, 7.2, 0.45, mVermilion, 2.38, 3.6, 0, 'GateDoorMesh_L');
  addBox(gatePivotL, 0.25, 0.6, 0.55, mGoldTrim, 4.2, 3.4, 0, 'GateKnock_L');
  s5.add(gatePivotL);

  const gatePivotR = new THREE.Group();
  gatePivotR.name = 'GateDoorPivot_R';
  gatePivotR.position.set(4.8, 0, -9.5);
  addBox(gatePivotR, 4.75, 7.2, 0.45, mVermilion, -2.38, 3.6, 0, 'GateDoorMesh_R');
  addBox(gatePivotR, 0.25, 0.6, 0.55, mGoldTrim, -4.2, 3.4, 0, 'GateKnock_R');
  s5.add(gatePivotR);
  REFS.gateDoors = { left: gatePivotL, right: gatePivotR };

  // 6 Roaring Sculpted Dragon Braziers flanking the gate plaza (kept well clear of center duel camera lane X:±7.4!)
  const brazierCoords = [
    [-7.6, 0, -6.2], [7.6, 0, -6.2],
    [-8.4, 0, 2.4],  [8.4, 0, 2.4],
    [-9.2, 0, 10.6], [9.2, 0, 10.6],
  ];
  REFS.brazierFlames = [];
  brazierCoords.forEach(([bx, by, bz], idx) => {
    cloneAt(PROPS.dragon_brazier, s5, bx, by, bz, idx * 0.7, 1.0, `DragonBrazier_${idx}`);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.1, 8), mFlame);
    fl.position.set(bx, by + 3.15, bz);
    fl.name = `BrazierFlame_${idx}`;
    s5.add(fl);
    REFS.brazierFlames.push(fl);
  });

  // Mount Hua vertical war banners (with AI scroll art) + Invading Blade Sect banners (with AI Blade Crest!)
  const mBannerRed = mat(0x7c141c, 0.78, 0.05, { doubleSide: true, name: 'BladeBannerCloth' });
  const mBannerWhite = mat(0xece9e2, 0.80, 0.02, { doubleSide: true, name: 'HuaBannerCloth' });
  for (const sx of [-11.5, 11.5]) {
    addCyl(s5, 0.10, 0.12, 8.4, 8, mDarkWood, sx, 4.2, -7.2, `HuaPole_${sx}`);
    addPlane(s5, 2.1, 4.6, mBannerWhite, sx, 5.8, -7.08, `HuaBanner_${sx}`);
    addPlane(s5, 1.85, 2.6, mScroll, sx, 5.8, -7.02, `HuaBannerArt_${sx}`);
  }
  REFS.bladeBanners = [];
  for (const [bx, bz] of [[-7.2, 12.6], [7.2, 12.6], [-11.8, 17.5], [11.8, 17.5]]) {
    const bg = new THREE.Group();
    bg.name = `BladeBanner_${bx}_${bz}`;
    bg.position.set(bx, bz > 14 ? -1.4 : 0, bz);
    addCyl(bg, 0.11, 0.13, 8.2, 8, mDarkWood, 0, 4.1, 0, 'BannerPole');
    addPlane(bg, 2.4, 4.8, mBannerRed, 0, 5.5, 0.12, 'BannerCloth');
    addPlane(bg, 2.15, 2.15, mBladeCrest, 0, 5.7, 0.18, 'BannerCrest');
    s5.add(bg);
    REFS.bladeBanners.push(bg);
  }

  // Elevation-Staggered War-Armored Armies (1,000 Blade Sect armored warriors vs 200 Mount Hua defenders!)
  // Multi-layered war-armor silhouettes: kabuto/sentinel helmets, crests/plumes, flared pauldrons,
  // layered lamellar breastplates, armored tassets & articulated raised war-blades!
  const armyRoot = new THREE.Group();
  armyRoot.name = 'SiegeArmies';
  const mBladeArmor = mat(0x2e2e38, 0.34, 0.82, { name: 'ArmyBladeIron' });
  const mBladeTrim = mat(0xa81d26, 0.42, 0.38, { name: 'ArmyBladeCrimson' });
  const mBladeGold = mat(0xd4a23e, 0.28, 0.88, { name: 'ArmyBladeGold' });
  const mBladeEmber = mat(0xff4228, 0.22, 0.2, { emissive: 0xff3b22, emissiveIntensity: 1.4, name: 'ArmyBladeEmber' });
  const mHuaArmor = mat(0xdce2ec, 0.34, 0.72, { name: 'ArmyHuaSteel' });
  const mHuaNavy = mat(0x1f2e4f, 0.56, 0.14, { name: 'ArmyHuaNavy' });
  const mHuaPlum = mat(0xb82438, 0.44, 0.25, { name: 'ArmyHuaPlum' });
  const mSkinBg = mat(0xe4be9e, 0.52, 0.0, { name: 'ArmySkin' });
  const mSteelBg = mat(0xdce6f2, 0.22, 0.90, { name: 'ArmySteel' });

  // Helper: merge multiple transformed BoxGeometry armor pieces of the same material
  // into ONE ultra-fast mesh (zero visual loss — 100% identical forged armor geometry,
  // 24x fewer Blender scene nodes & instant 60fps capture!).
  function buildMergedBoxes(parent, specs, material, name) {
    const pos = [], norm = [], uv = [], idx = [];
    let vOff = 0;
    const mat4 = new THREE.Matrix4();
    const nMat = new THREE.Matrix3();
    const v3 = new THREE.Vector3();
    const n3 = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const eul = new THREE.Euler();
    const sc = new THREE.Vector3(1, 1, 1);
    const baseBox = new THREE.BoxGeometry(1, 1, 1);
    const bp = baseBox.attributes.position;
    const bn = baseBox.attributes.normal;
    const bu = baseBox.attributes.uv;
    const bi = baseBox.index;
    for (const [w, h, d, x, y, z, rx = 0, ry = 0, rz = 0] of specs) {
      eul.set(rx, ry, rz);
      q.setFromEuler(eul);
      sc.set(w, h, d);
      mat4.compose(v3.set(x, y, z), q, sc);
      nMat.getNormalMatrix(mat4);
      for (let i = 0; i < bp.count; i++) {
        v3.fromBufferAttribute(bp, i).applyMatrix4(mat4);
        pos.push(v3.x, v3.y, v3.z);
        n3.fromBufferAttribute(bn, i).applyMatrix3(nMat).normalize();
        norm.push(n3.x, n3.y, n3.z);
        uv.push(bu.getX(i), bu.getY(i));
      }
      for (let i = 0; i < bi.count; i++) idx.push(bi.getX(i) + vOff);
      vOff += bp.count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const m = new THREE.Mesh(geo, material);
    m.name = name;
    parent.add(m);
    return m;
  }

  function makeRankRow(label, count, zPos, yPos, isEnemy, spreadX, gapCenter = 0) {
    const row = new THREE.Group();
    row.name = label;
    row.position.set(0, yPos, zPos);
    row.rotation.y = isEnemy ? Math.PI : 0;

    const bodyM = isEnemy ? mBladeArmor : mHuaArmor;
    const trimM = isEnemy ? mBladeTrim : mHuaPlum;
    const legM = isEnemy ? mBladeArmor : mHuaNavy;
    const crestM = isEnemy ? mBladeGold : mHuaPlum;

    // Collect armor boxes per material (100% identical forged war armor silhouette!)
    const bodySpecs = [], legSpecs = [], trimSpecs = [], crestSpecs = [], emberSpecs = [], skinSpecs = [];
    const armBodySpecs = [], armSteelSpecs = [], armGuardSpecs = [];

    for (let i = 0; i < count; i++) {
      const u = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      let x = u * spreadX + (((i * 19) % 7) - 3) * 0.12;
      if (gapCenter > 0 && Math.abs(x) < gapCenter) {
        x = (x < 0 ? -1 : 1) * (gapCenter + Math.abs(x) * 0.45);
      }
      // Armored greaves & tasset skirt
      legSpecs.push([0.56, 1.92, 0.68, x - 0.40, 0.96, 0]);
      legSpecs.push([0.56, 1.92, 0.68, x + 0.40, 0.96, 0]);
      trimSpecs.push([1.62, 0.52, 0.96, x, 1.88, 0]);
      // Layered lamellar chest cuirass + diamond war emblem + glowing crimson core
      bodySpecs.push([1.92, 1.72, 1.02, x, 2.90, 0]);
      crestSpecs.push([0.50, 0.52, 0.16, x, 3.05, 0.52, 0, 0, Math.PI * 0.25]);
      if (isEnemy) emberSpecs.push([0.20, 0.20, 0.12, x, 3.05, 0.58, 0, 0, Math.PI * 0.25]);
      // Flared double-side layered shoulder pauldrons
      trimSpecs.push([0.72, 0.56, 1.04, x - 1.24, 3.55, 0, 0, 0, 0.28]);
      trimSpecs.push([0.72, 0.56, 1.04, x + 1.24, 3.55, 0, 0, 0, -0.28]);
      // Head + Forged Kabuto / Plumed Sentinel War Helmet!
      skinSpecs.push([1.12, 1.06, 1.10, x, 4.38, 0]);
      bodySpecs.push([1.38, 0.46, 1.36, x, 4.94, -0.04]);
      crestSpecs.push([1.46, 0.16, 0.42, x, 4.74, 0.48, 0.16, 0, 0]);
      trimSpecs.push([1.42, 0.62, 0.36, x, 4.44, -0.62, -0.18, 0, 0]);
      if (isEnemy) {
        crestSpecs.push([0.12, 0.68, 0.10, x - 0.34, 5.26, 0.58, 0, 0, 0.48]);
        crestSpecs.push([0.12, 0.68, 0.10, x + 0.34, 5.26, 0.58, 0, 0, -0.48]);
      } else {
        trimSpecs.push([0.24, 0.72, 0.58, x, 5.38, -0.28, -0.35, 0, 0]);
      }
      // Articulated war-blade arm relative to shoulder pivot (Y = 3.45, Z = 0.08)
      const ax = x + 1.22;
      armBodySpecs.push([0.54, 1.48, 0.56, ax, -0.65, 0]);
      armSteelSpecs.push([0.16, 3.25, 0.24, ax + 0.04, 0.35, 0.55, 0.42, 0, -0.14]);
      armGuardSpecs.push([0.44, 0.12, 0.32, ax + 0.04, -1.18, 0.24, 0.42, 0, 0]);
    }

    buildMergedBoxes(row, isEnemy ? [...bodySpecs, ...legSpecs] : bodySpecs, bodyM, `${label}_Armor`);
    if (!isEnemy) buildMergedBoxes(row, legSpecs, legM, `${label}_Legs`);
    buildMergedBoxes(row, trimSpecs, trimM, `${label}_Trim`);
    if (isEnemy) {
      buildMergedBoxes(row, crestSpecs, crestM, `${label}_GoldCrest`);
      buildMergedBoxes(row, emberSpecs, mBladeEmber, `${label}_EmberCore`);
    } else {
      buildMergedBoxes(row, crestSpecs, crestM, `${label}_PlumCrest`);
    }
    buildMergedBoxes(row, skinSpecs, mSkinBg, `${label}_Heads`);

    // Articulated rank-wide weapon-arm pivot so all soldiers swing & raise blades in unison/waves!
    const armRank = new THREE.Group();
    armRank.name = `${label}_ArmRank`;
    armRank.position.set(0, 3.45, 0.08);
    buildMergedBoxes(armRank, armBodySpecs, bodyM, `${label}_Arms`);
    buildMergedBoxes(armRank, armSteelSpecs, mSteelBg, `${label}_Blades`);
    buildMergedBoxes(armRank, armGuardSpecs, crestM, `${label}_Guards`);
    row.add(armRank);

    armyRoot.add(row);
    return { row, armRank, phase: zPos * 0.37 };
  }

  REFS.bladeRanks = [];
  REFS.huaRanks = [];
  // 8 Mount Hua armored defender rows behind/around gate
  for (let r = 0; r < 8; r++) {
    const z = -12.4 - r * 2.2;
    const { row, armRank, phase } = makeRankRow(`Hua rank ${r + 1}`, 7, z, 0, false, 12.5, r < 3 ? 4.2 : 0);
    REFS.huaRanks.push({ row, armRank, phase, baseZ: z, baseY: 0 });
  }
  // 14 dense Blade Sect war-armored invader ranks surging up the stepped mountain terraces
  for (let r = 0; r < 14; r++) {
    const z = 14.5 + r * 2.4;
    const stepIdx = Math.max(0, Math.floor((z - 15.0) / 2.6));
    const y = stepIdx === 0 ? 0 : -0.52 - stepIdx * 0.72;
    const { row, armRank, phase } = makeRankRow(`Blade rank ${r + 1}`, 9, z, y, true, 16.5, r < 2 ? 4.8 : 0);
    REFS.bladeRanks.push({ row, armRank, phase, baseZ: z, baseY: y });
  }
  s5.add(armyRoot);
  cloneAt(PROPS.plum_tree, s5, -15.5, 0, -4.5, 0.5, 1.35, 'GatePlumL');
  cloneAt(PROPS.plum_tree, s5, 15.5, 0, -4.5, -0.7, 1.35, 'GatePlumR');
  addMountainHorizon(s5, -16, -48, 0x352936, 0x5d3d4a);
  addParticles(s5, 'WarEmbers', 200, { x: 28, y: 14, z: 32 }, 0xff8a3a, 0.22);
  addParticles(s5, 'WarPetals', 150, { x: 24, y: 12, z: 24 }, 0xff94b2, 0.22);
  s5.visible = false;
  scene.add(s5);
  SETS[5] = s5;

  // =========================================================================
  // SET 6: EARTH 11:47 DARK APARTMENT (Sc 16 Return + Cracking E + Red Gate!)
  // =========================================================================
  const s6 = new THREE.Group();
  s6.name = 'Set06_Apartment';
  const mAptFloor = mat(0x23262f, 0.84, 0.06, { name: 'AptFloor' });
  const mAptWall = mat(0x282d38, 0.88, 0.04, { name: 'AptWall' });
  const mDeskWood = mat(0x3a2c24, 0.76, 0.05, { name: 'AptDesk' });
  addBox(s6, 18, 0.6, 18, mAptFloor, 0, -0.3, 0, 'AptFloorMesh');
  addBox(s6, 18, 11, 0.5, mAptWall, 0, 5.5, -6.2, 'AptBackWall');
  addBox(s6, 0.5, 11, 18, mAptWall, -8.5, 5.5, 0, 'AptLeftWall');
  // Tall rainy window on right wall letting crimson A-rank sirens flood in!
  addBox(s6, 0.5, 3.2, 18, mAptWall, 8.5, 1.6, 0, 'AptRightWallBot');
  addBox(s6, 0.5, 2.8, 18, mAptWall, 8.5, 9.6, 0, 'AptRightWallTop');
  const mGlass = mat(0x18253a, 0.14, 0.25, {
    transparent: true, opacity: 0.42, emissive: 0xff1426, emissiveIntensity: 0.0, name: 'RainWindowGlass',
  });
  addBox(s6, 0.12, 5.2, 9.6, mGlass, 8.45, 5.6, -0.4, 'RainWindowPane');
  REFS.rainWindowMat = mGlass;
  // Open misting battered capsule behind Gary
  if (PROPS.game_capsule) {
    cloneAt(PROPS.game_capsule, s6, -3.2, 0, -2.6, 0.35, 1.0, 'AptCapsule');
  } else {
    addBox(s6, 2.6, 2.2, 5.2, mat(0x465060, 0.38, 0.68, { name: 'CapsuleShell' }), -3.2, 1.1, -2.6, 'AptCapsule');
  }
  // Glowing digital wall clock showing 11:47 clearly above Gary's silhouette!
  addBox(s6, 2.6, 1.05, 0.24, mat(0x141822, 0.4, 0.4, { name: 'ClockCase' }), -0.35, 7.25, -5.85, 'WallClockBox');
  const clockText = new THREE.Group();
  clockText.name = 'Clock_1147';
  clockText.position.set(-0.35, 7.25, -5.68);
  clockText.userData.typeLine = { label: '11:47', width: 2.2, height: 0.72, color: [0.22, 0.88, 1.0], power: 3.4 };
  s6.add(clockText);
  // Desk & lamp silhouette
  addBox(s6, 4.2, 2.2, 1.8, mDeskWood, 4.8, 1.1, -4.6, 'AptDesk');
  addParticles(s6, 'AptRain', 160, { x: 8, y: 12, z: 14 }, 0x90b4e8, 0.14);
  s6.visible = false;
  scene.add(s6);
  SETS[6] = s6;

  return { SETS, REFS };
}
