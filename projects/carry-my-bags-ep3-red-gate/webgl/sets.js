// ============================================================================
// Part 3 Red Gate — 4 Full-PBR 3D Environments (Zero Flat Plastic Boxes!)
// ============================================================================
// Every architectural surface tags `userData.pbrKey` so build_ep3.py binds
// real tileable `col * ao + rgh + nrm` PBR maps from carry-my-bags-ep2/assets!
//   Set 1: Blue C-Rank Gate Plaza -> Inverts blood-crimson A-Rank Red Gate!
//   Set 2: Obsidian Colosseum + Magma Fissures + 8 Cracks + Sunrise Gate Shaft
//   Set 3: 11:47 Rainy Apartment + Open Capsule + Elevated Digital Clock
//   Set 4: Wet-Asphalt Night Alley Dash Bridge (eliminates abrupt teleports!)
// ============================================================================
import * as THREE from 'three';

function pbrMat(name, colorHex, pbrKey, repeat = [1, 1], opts = {}) {
  const m = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: opts.rough ?? 0.65,
    metalness: opts.metal ?? 0.08,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveI ?? 0.0,
    transparent: Boolean(opts.transparent),
    opacity: opts.opacity ?? 1.0,
    side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    name: `PBR_${pbrKey}__${name}`,
  });
  m.userData.pbrKey = pbrKey;
  m.userData.pbrRepeat = repeat;
  m.userData.normStrength = opts.norm ?? 0.90;
  if (opts.shader) m.userData.shader = opts.shader;
  return m;
}

function flatMat(name, colorHex, emissiveHex = colorHex, emissiveI = 2.8, transparent = false, opacity = 1.0) {
  const m = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: emissiveHex,
    emissiveIntensity: emissiveI,
    roughness: 0.2,
    metalness: 0.1,
    transparent,
    opacity,
    side: THREE.DoubleSide,
    name,
  });
  m.userData.shader = 'flat';
  return m;
}

function addBox(parent, w, h, d, material, x, y, z, name, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.name = name;
  parent.add(m);
  return m;
}

function addCyl(parent, rt, rb, h, segs, material, x, y, z, name, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.name = name;
  parent.add(m);
  return m;
}

function addPlane(parent, w, h, material, x, y, z, name, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.name = name;
  parent.add(m);
  return m;
}

function addParticles(parent, name, count, area, colorHex, size = 0.20) {
  const pts = new THREE.Points(
    new THREE.BufferGeometry(),
    new THREE.PointsMaterial({ color: colorHex, size, transparent: true, opacity: 0.8 }),
  );
  pts.name = name;
  pts.userData.area = area;
  pts.userData.count = count;
  parent.add(pts);
  return pts;
}

export function buildAllEp3Sets(scene, { PROPS, tex }) {
  const SETS = {};
  const REFS = {};

  // Shared PBR Materials
  const mObsidianFloor = pbrMat('ObsidianFloor', 0x2a2c38, 'obsidian_colosseum', [6, 6], { rough: 0.56, metal: 0.22, norm: 1.05 });
  const mCrackedArena  = pbrMat('CrackedArena',  0x36323e, 'cracked_arena',      [4, 4], { rough: 0.62, metal: 0.14, norm: 1.15 });
  const mDungeonStone  = pbrMat('DungeonStone',  0x383a46, 'dungeon_stone',      [4, 2], { rough: 0.78, metal: 0.06, norm: 1.05 });
  const mPillar        = pbrMat('StonePillar',   0x4a4856, 'stone_pillar',       [1, 3], { rough: 0.74, metal: 0.08, norm: 1.0 });
  const mMagmaBasalt   = pbrMat('MagmaBasalt',   0x4a2420, 'magma_basalt',       [2, 2], { rough: 0.65, emissive: 0xff4b18, emissiveI: 0.9, norm: 1.1 });
  const mWetAsphalt    = pbrMat('WetAsphalt',    0x242834, 'wet_asphalt',        [4, 4], { rough: 0.24, metal: 0.32, norm: 0.9 });
  const mDarkSteel     = pbrMat('DarkSteel',     0x464e5e, 'dark_steel',         [2, 2], { rough: 0.32, metal: 0.85, norm: 0.8 });
  const mGoldTrim      = pbrMat('GoldTrim',      0xdcb448, 'gold_armor_metal',   [1, 1], { rough: 0.26, metal: 0.90, norm: 0.6 });
  const mAptPlaster    = pbrMat('AptPlaster',    0x323846, 'apt_plaster',        [3, 2], { rough: 0.88, metal: 0.04, norm: 0.7 });
  const mAptWood       = pbrMat('AptWood',       0x4c3a2e, 'apt_wood',           [2, 2], { rough: 0.72, metal: 0.05, norm: 0.8 });

  // Portal energy shader material (transitions cold cyan-blue -> blood-crimson!)
  const mGateDisc = new THREE.MeshStandardMaterial({
    color: 0x22a8ff, emissive: 0x22a8ff, emissiveIntensity: 3.4, roughness: 0.2, name: 'GateVortexMat',
  });
  mGateDisc.userData.shader = 'gate';
  const mGateRing = flatMat('GateRingMat', 0x7dd3fc, 0x38bdf8, 3.6);
  const mFlame = new THREE.MeshStandardMaterial({
    color: 0xffaa22, emissive: 0xff6218, emissiveIntensity: 4.2, roughness: 0.2, name: 'TorchFlameMat',
  });
  mFlame.userData.shader = 'flame';

  // Decal UI boards (real crisp RGBA panels from ep2/assets/textures/decals/)
  const mCRankBoard = new THREE.MeshStandardMaterial({
    color: 0xffffff, map: tex.cRankBoard, transparent: true, emissive: 0x38bdf8, emissiveIntensity: 1.6, name: 'CRankBoardMat',
  });
  mCRankBoard.userData.shader = 'panel';
  const mRedOverride = new THREE.MeshStandardMaterial({
    color: 0xffffff, map: tex.redGateOverride, transparent: true, emissive: 0xff2236, emissiveIntensity: 2.2,
    side: THREE.DoubleSide, name: 'RedOverrideMat',
  });
  mRedOverride.userData.shader = 'panel';

  // =========================================================================
  // SET 1: C-RANK BLUE GATE -> BLOOD-CRIMSON A-RANK RED GATE (Sc 01-02)
  // =========================================================================
  const s1 = new THREE.Group();
  s1.name = 'Set01_BlueToRedGate';
  addBox(s1, 32, 1.0, 32, mWetAsphalt, 0, -0.5, 0, 'GatePlazaFloor');
  addBox(s1, 32, 10, 1.6, mDungeonStone, 0, 5.0, -9.2, 'GateBackWall');
  addBox(s1, 1.6, 10, 26, mDungeonStone, -12.5, 5.0, 0, 'GateSideL');
  addBox(s1, 1.6, 10, 26, mDungeonStone, 12.5, 5.0, 0, 'GateSideR');

  // Towering carved portal arch (Z = -6.8)
  addCyl(s1, 0.85, 1.05, 8.8, 12, mPillar, -4.6, 4.4, -6.8, 'ArchPillarL');
  addCyl(s1, 0.85, 1.05, 8.8, 12, mPillar,  4.6, 4.4, -6.8, 'ArchPillarR');
  addBox(s1, 11.4, 1.4, 1.8, mDarkSteel, 0, 9.1, -6.8, 'ArchLintel');

  const gateDisc = new THREE.Mesh(new THREE.CircleGeometry(4.1, 32), mGateDisc);
  gateDisc.position.set(0, 4.5, -6.78);
  gateDisc.name = 'PortalDisc_S1';
  s1.add(gateDisc);
  const gateRing = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.24, 12, 48), mGateRing);
  gateRing.position.set(0, 4.5, -6.72);
  gateRing.name = 'PortalRing_S1';
  s1.add(gateRing);

  const cRankSign = addPlane(s1, 4.4, 3.3, mCRankBoard, 0, 11.3, -6.4, 'Sign_CRank');
  const redSign = addPlane(s1, 4.2, 3.1, mRedOverride, 0, 7.6, 1.4, 'Overlay_RedGateOverride', 0, Math.PI, 0);
  redSign.visible = false;

  REFS.s1GateDiscMat = mGateDisc;
  REFS.s1GateRingMat = mGateRing;
  REFS.s1CRankSign = cRankSign;
  REFS.s1RedSign = redSign;
  addParticles(s1, 'GateRain', 180, { x: 24, y: 14, z: 22 }, 0x9ac4ff, 0.14);
  s1.visible = false;
  scene.add(s1);
  SETS[1] = s1;

  // =========================================================================
  // SET 2: OBSIDIAN COLOSSEUM & MAGMA ARENA (Sc 03-10, 13-16)
  // =========================================================================
  const s2 = new THREE.Group();
  s2.name = 'Set02_ObsidianColosseum';
  addBox(s2, 52, 1.2, 52, mObsidianFloor, 0, -0.6, 0, 'ColosseumFloor');
  addPlane(s2, 24, 24, mCrackedArena, 0, 0.02, 0, 'ArenaCenterCracks', -Math.PI * 0.5, 0, 0);

  // Magma fissures recessed cleanly below floor surface with jagged organic offsets (zero neon X lines!)
  REFS.magmaCracks = [];
  const mCrackGlow = flatMat('MagmaCrackMat', 0xff5a14, 0xff3b06, 2.35, true, 0.0);
  const crackSpecs = [
    [-4.2, -5.0, 0.35, 8.6, 0.18], [3.8, -6.2, -0.48, 7.8, 0.16],
    [-7.4,  1.2, 1.15, 6.4, 0.14], [6.2, -0.8, -1.05, 7.2, 0.16],
    [-2.4,  6.8, 0.72, 6.8, 0.15], [4.5,  7.4, -0.64, 5.8, 0.14],
    [ 0.6, -10.5, 0.12, 6.2, 0.20], [-8.8, -7.2, 0.85, 5.4, 0.15],
  ];
  crackSpecs.forEach(([cx, cz, ang, len, wid], i) => {
    const cr = addBox(s2, wid, 0.035, len, mCrackGlow, cx, 0.035, cz, `FaultCrack_${i}`, 0, ang, 0);
    REFS.magmaCracks.push(cr);
  });

  // Towering ring of 10 PBR stone colosseum columns pushed wide (radius 22.0) — zero camera blocking!
  REFS.brazierFlames = [];
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 + 0.31;
    const rad = 22.0;
    const px = Math.sin(ang) * rad;
    const pz = Math.cos(ang) * rad;
    addCyl(s2, 1.15, 1.45, 18.0, 12, mPillar, px, 9.0, pz, `ArenaPillar_${i}`);
    addBox(s2, 3.2, 0.9, 3.2, mDarkSteel, px, 0.45, pz, `PillarBase_${i}`);
    if (i % 2 === 0) {
      const bx = Math.sin(ang) * 16.5;
      const bz = Math.cos(ang) * 16.5;
      addCyl(s2, 0.82, 0.52, 1.4, 10, mDarkSteel, bx, 0.7, bz, `Brazier_${i}`);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.2, 8), mFlame);
      fl.position.set(bx, 2.3, bz);
      fl.name = `ArenaFlame_${i}`;
      s2.add(fl);
      REFS.brazierFlames.push(fl);
    }
  }
  // Colosseum enclosing walls & magma border
  addBox(s2, 54, 16, 2.4, mDungeonStone, 0, 8.0, -24.5, 'ColWallN');
  addBox(s2, 54, 16, 2.4, mDungeonStone, 0, 8.0,  24.5, 'ColWallS');
  addBox(s2, 2.4, 16, 52, mDungeonStone, -24.5, 8.0, 0, 'ColWallW');
  addBox(s2, 2.4, 16, 52, mDungeonStone,  24.5, 8.0, 0, 'ColWallE');
  addBox(s2, 18, 0.25, 4.5, mMagmaBasalt, 0, 0.08, -19.5, 'MagmaTrenchN');

  // Impact Pillar placed cleanly off camera lanes (right flank behind Briggs slam!)
  addCyl(s2, 1.15, 1.32, 14.0, 12, mPillar, 9.8, 7.0, 4.4, 'BriggsImpactPillar');

  // Locked red exit vortex behind squad (Z = +20.2) — shatters open in golden dawn Sc 16!
  const exitDisc = new THREE.Mesh(new THREE.CircleGeometry(4.4, 32), mGateDisc);
  exitDisc.position.set(0, 4.6, 20.4);
  exitDisc.rotation.y = Math.PI;
  exitDisc.name = 'ArenaExitVortex';
  s2.add(exitDisc);
  const exitRing = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.26, 12, 48), mGateRing);
  exitRing.position.set(0, 4.6, 20.3);
  exitRing.name = 'ArenaExitRing';
  s2.add(exitRing);
  REFS.exitDisc = exitDisc;
  REFS.exitRing = exitRing;

  addParticles(s2, 'MagmaEmbers', 220, { x: 34, y: 18, z: 34 }, 0xff7b28, 0.24);
  addParticles(s2, 'ArenaAsh', 120, { x: 30, y: 16, z: 30 }, 0x9aa4b6, 0.16);
  s2.visible = false;
  scene.add(s2);
  SETS[2] = s2;

  // =========================================================================
  // SET 3: 11:47 QUIET RAINY APARTMENT (Sc 11-12)
  // =========================================================================
  const s3 = new THREE.Group();
  s3.name = 'Set03_Apartment';
  addBox(s3, 18, 0.6, 18, mAptWood, 0, -0.3, 0, 'AptFloor');
  addBox(s3, 18, 11, 0.5, mAptPlaster, 0, 5.5, -6.2, 'AptBackWall');
  addBox(s3, 0.5, 11, 18, mAptPlaster, -8.5, 5.5, 0, 'AptLeftWall');
  addBox(s3, 0.5, 3.0, 18, mAptPlaster, 8.5, 1.5, 0, 'AptRightBot');
  addBox(s3, 0.5, 3.0, 18, mAptPlaster, 8.5, 9.5, 0, 'AptRightTop');
  const mGlass = new THREE.MeshStandardMaterial({
    color: 0x162438, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.44,
    emissive: 0xff1628, emissiveIntensity: 0.0, name: 'AptWindowGlass',
  });
  addBox(s3, 0.12, 5.2, 9.6, mGlass, 8.45, 5.6, -0.4, 'AptWindowPane');
  REFS.aptWindowMat = mGlass;
  if (PROPS.game_capsule) {
    const cap = PROPS.game_capsule.clone(true);
    cap.position.set(-2.6, 0, -2.5);
    cap.rotation.y = 0.35;
    cap.name = 'AptCapsule';
    s3.add(cap);
  }
  // Elevated glowing 11:47 clock (never blocked by Gary's hair!)
  addBox(s3, 2.7, 1.1, 0.26, mDarkSteel, -0.2, 7.35, -5.82, 'ClockBox');
  const clockText = new THREE.Group();
  clockText.name = 'Clock_1147';
  clockText.position.set(-0.2, 7.35, -5.66);
  clockText.userData.typeLine = { label: '11:47', width: 2.25, height: 0.72, color: [0.22, 0.90, 1.0], power: 3.4 };
  s3.add(clockText);
  addBox(s3, 4.4, 2.0, 1.8, mAptWood, 4.6, 1.0, -4.6, 'AptDesk');
  addParticles(s3, 'AptRain', 150, { x: 8, y: 12, z: 14 }, 0x92b6ea, 0.14);
  s3.visible = false;
  scene.add(s3);
  SETS[3] = s3;

  // =========================================================================
  // SET 4: WET-ASPHALT NIGHT ALLEY DASH BRIDGE (Sc 12B -> Sc 13A Transition!)
  // =========================================================================
  const s4 = new THREE.Group();
  s4.name = 'Set04_NightAlley';
  addBox(s4, 16, 0.6, 40, mWetAsphalt, 0, -0.3, 0, 'AlleyRoad');
  addBox(s4, 2.0, 14, 40, mDungeonStone, -7.8, 7.0, 0, 'AlleyWallL');
  addBox(s4, 2.0, 14, 40, mDungeonStone,  7.8, 7.0, 0, 'AlleyWallR');
  const mRedWarn = flatMat('AlleySirenStrip', 0xff1c30, 0xff1828, 3.8);
  addBox(s4, 0.2, 0.35, 36, mRedWarn, -6.7, 9.5, 0, 'SirenStripL');
  addBox(s4, 0.2, 0.35, 36, mRedWarn,  6.7, 9.5, 0, 'SirenStripR');
  addParticles(s4, 'AlleyRain', 220, { x: 14, y: 14, z: 32 }, 0xa8c8ff, 0.14);
  s4.visible = false;
  scene.add(s4);
  SETS[4] = s4;

  // Suppress unused import warning cleanly
  void mGoldTrim;
  return { SETS, REFS };
}
