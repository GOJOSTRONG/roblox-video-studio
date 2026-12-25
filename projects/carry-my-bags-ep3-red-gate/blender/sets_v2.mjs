// ============================================================================
// Part 3 v2 Clean Full-PBR Sets (ZERO RTS rings, ZERO Win95 boxes, ZERO leaks!)
// ============================================================================
// Builds all 3 Part 3 environments with real PBR maps (`col/nrm/rgh/ao`),
// volumetric Blue->Crimson->Iris-Shut portal, magma entrance fissures,
// sculpted jagged basalt rubble, swappable cracked ImpactPillar, shattered
// Red Gate arch + volumetric sunrise god rays, and an enclosed dressed apartment
// with recessed wall-mounted 11:47 LED clock (zero lid/window Z-clipping!).
// ============================================================================
import * as T from 'three';

const PBR_BASE = '/projects/carry-my-bags-ep2/assets/textures/pbr';
const DECAL_BASE = '/projects/carry-my-bags-ep2/assets/textures/decals';

function withAO(geo) {
  if (!geo.attributes.uv2 && geo.attributes.uv) geo.setAttribute('uv2', geo.attributes.uv);
  return geo;
}

class PBRLib {
  constructor(texLoader) {
    this.loader = texLoader;
    this.cache = new Map();
  }
  get(name, repX = 4, repY = 4, extra = {}) {
    const key = `${name}_${repX}_${repY}_${JSON.stringify(extra)}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const load = (sfx, isCol) => {
      const t = this.loader.load(`${PBR_BASE}/${name}_${sfx}.png`);
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(repX, repY);
      if (isCol) t.colorSpace = T.SRGBColorSpace;
      return t;
    };
    const m = new T.MeshStandardMaterial({
      name: `PBR_${name}`,
      map: load('col', true),
      normalMap: load('nrm', false),
      normalScale: new T.Vector2(extra.nrm ?? 1.25, extra.nrm ?? 1.25),
      roughnessMap: load('rgh', false),
      roughness: extra.roughness ?? 0.85,
      metalness: extra.metalness ?? 0.08,
      aoMap: load('ao', false),
      aoMapIntensity: extra.ao ?? 0.82,
      color: extra.color ?? 0xffffff,
      emissive: extra.emissive ?? 0x000000,
      emissiveIntensity: extra.emissiveIntensity ?? 0.0,
    });
    this.cache.set(key, m);
    return m;
  }
}

function addBox(parent, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0, name = '') {
  const m = new T.Mesh(withAO(new T.BoxGeometry(w, h, d)), mat);
  if (name) m.name = name;
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addCyl(parent, rt, rb, h, segs, mat, x, y, z, rx = 0, ry = 0, rz = 0, name = '') {
  const m = new T.Mesh(withAO(new T.CylinderGeometry(rt, rb, h, segs)), mat);
  if (name) m.name = name;
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Build jagged sculpted basalt rock cluster (replaces flat cubes!). */
function makeBoulderCluster(mat, scale = 1.0, seed = 1) {
  const grp = new T.Group();
  const nRocks = 4;
  for (let i = 0; i < nRocks; i++) {
    const ang = (i / nRocks) * Math.PI * 2 + seed * 0.7;
    const rad = (i === 0 ? 0.95 : 0.55 + ((i * 37 + seed * 13) % 10) * 0.04) * scale;
    const geo = new T.DodecahedronGeometry(rad, 1);
    const pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const vx = pos.getX(k), vy = pos.getY(k), vz = pos.getZ(k);
      const j = 0.82 + 0.34 * Math.abs(Math.sin(vx * 3.1 + vy * 2.7 + vz * 4.3 + seed + i));
      pos.setXYZ(k, vx * j * 1.18, Math.max(-rad * 0.5, vy * j * 0.78), vz * j);
    }
    geo.computeVertexNormals();
    const m = new T.Mesh(withAO(geo), mat);
    m.position.set(i === 0 ? 0 : Math.cos(ang) * 0.85 * scale, rad * 0.48, i === 0 ? 0 : Math.sin(ang) * 0.85 * scale);
    m.rotation.set(i * 0.6, ang, i * 0.4);
    m.castShadow = true;
    m.receiveShadow = true;
    grp.add(m);
  }
  return grp;
}

/** Make a volumetric swirling portal disc driven by `build_ep3.py` `portal` shader (zero peppermint bullseye!). */
function makePortalDisc(name, colorHex, radius = 4.3) {
  const mat = new T.MeshBasicMaterial({
    name,
    color: colorHex,
    transparent: true,
    opacity: 0.95,
    side: T.DoubleSide,
  });
  mat.userData.shader = 'gate';
  const disc = new T.Mesh(new T.CircleGeometry(radius, 40), mat);
  disc.name = name;
  return { mesh: disc, mat };
}

/** Make a glowing holographic corner panel (sleek diegetic scanner, NEVER blocks characters!). */
function makeHoloPanel(texLoader, decalFile, tintHex, w, h, name) {
  const tex = texLoader.load(`${DECAL_BASE}/${decalFile}`);
  tex.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshBasicMaterial({
    name,
    map: tex,
    color: tintHex,
    transparent: true,
    opacity: 0.88,
    side: T.DoubleSide,
  });
  mat.userData.shader = 'panel';
  const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
  m.name = name;
  return { mesh: m, mat };
}

function makeAmbientParticles(count, colorHex, size, area, name) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(count * 3), 3));
  const mat = new T.PointsMaterial({ color: colorHex, size, transparent: true, opacity: 0.75 });
  const pts = new T.Points(geo, mat);
  pts.name = name;
  pts.userData = { area, count };
  return pts;
}

export function buildAllSetsV2(scene, texLoader) {
  const pbr = new PBRLib(texLoader);
  const sets = {};
  const refs = { pillars: [] };

  // ==========================================================================
  // SET 1: C-Rank Gate Plaza (`Gate plaza`) — Scene 01
  // ==========================================================================
  {
    const g = new T.Group();
    g.name = 'Gate plaza';
    g.visible = false;
    scene.add(g);
    sets[1] = g;

    const mFloor = pbr.get('wet_asphalt', 7, 7, { roughness: 0.36, nrm: 1.4 });
    const mWall = pbr.get('dungeon_stone', 5, 3, { roughness: 0.86, nrm: 1.5 });
    const mSteel = pbr.get('dark_steel', 2, 2, { roughness: 0.38, metalness: 0.76 });

    const fl = new T.Mesh(withAO(new T.PlaneGeometry(58, 58)), mFloor);
    fl.rotation.x = -Math.PI * 0.5;
    fl.receiveShadow = true;
    g.add(fl);

    addBox(g, 32, 17, 2.2, mWall, 0, 8.5, -13.0);
    addBox(g, 3.6, 12.2, 3.6, mWall, -6.0, 6.1, -8.5);
    addBox(g, 3.6, 12.2, 3.6, mWall,  6.0, 6.1, -8.5);
    addBox(g, 16.0, 2.8, 3.8, mWall, 0, 11.4, -8.5);
    for (const sx of [-8.2, 8.2]) {
      addCyl(g, 0.18, 0.22, 3.4, 10, mSteel, sx, 1.7, -3.2);
      const beacon = new T.Mesh(
        new T.OctahedronGeometry(0.36, 0),
        new T.MeshStandardMaterial({ color: 0x36c8ff, emissive: 0x22b4ff, emissiveIntensity: 2.2, roughness: 0.15 }),
      );
      beacon.position.set(sx, 3.65, -3.2);
      g.add(beacon);
    }

    const blueGate = makePortalDisc('BlueGate_Vortex', 0x36c8ff, 4.4);
    blueGate.mesh.position.set(0, 5.1, -7.8);
    g.add(blueGate.mesh);
    refs.sc1BlueGate = blueGate;

    const cPanel = makeHoloPanel(texLoader, 'c_rank_board.png', 0x4ad4ff, 2.2, 1.65, 'CRank_Holo');
    cPanel.mesh.position.set(4.2, 3.9, -2.5);
    cPanel.mesh.rotation.y = -0.35;
    g.add(cPanel.mesh);
    refs.sc1CRankPanel = cPanel;

    refs.sc1Motes = makeAmbientParticles(70, 0x62d6ff, 0.16, { x: 24, y: 12, z: 24 }, 'GateDust');
    g.add(refs.sc1Motes);
  }

  // ==========================================================================
  // SET 2: Shattered Obsidian Colosseum (`Obsidian arena`) — Sc 02–10, 13–16
  // ==========================================================================
  {
    const g = new T.Group();
    g.name = 'Obsidian arena';
    g.visible = false;
    scene.add(g);
    sets[2] = g;

    const mFloor = pbr.get('obsidian_colosseum', 14, 14, { roughness: 0.62, nrm: 1.65 });
    const mMagma = pbr.get('magma_basalt', 10, 10, { roughness: 0.72, nrm: 1.8, emissive: 0x3c0c04, emissiveIntensity: 0.75 });
    const mCrater = pbr.get('cracked_arena', 1, 1, { roughness: 0.85, nrm: 1.95 });
    const mPillar = pbr.get('stone_pillar', 2, 4, { roughness: 0.84, nrm: 1.7 });
    const mWall = pbr.get('obsidian_colosseum', 10, 4, { roughness: 0.88, nrm: 1.55 });
    const mRock = pbr.get('magma_basalt', 2, 2, { roughness: 0.86, nrm: 1.9, color: 0x564c4a });
    const mLava = new T.MeshStandardMaterial({
      name: 'MagmaFissureMat',
      color: 0xff6218,
      emissive: 0xff4c10,
      emissiveIntensity: 2.6,
      roughness: 0.25,
    });

    const outerFloor = new T.Mesh(withAO(new T.PlaneGeometry(96, 96)), mMagma);
    outerFloor.rotation.x = -Math.PI * 0.5;
    outerFloor.position.y = -0.18;
    outerFloor.receiveShadow = true;
    g.add(outerFloor);

    const mainArena = new T.Mesh(withAO(new T.CylinderGeometry(28.5, 29.8, 0.36, 40)), mFloor);
    mainArena.position.set(0, -0.18, 0);
    mainArena.receiveShadow = true;
    g.add(mainArena);

    const lavaRing = new T.Mesh(new T.RingGeometry(29.0, 31.5, 48), mLava);
    lavaRing.rotation.x = -Math.PI * 0.5;
    lavaRing.position.y = -0.13;
    g.add(lavaRing);

    // Progressive Magma Fissures that split open across the arena floor in Sc 03 (`21–24s`)!
    const fissuresGrp = new T.Group();
    fissuresGrp.name = 'ArenaMagmaFissures';
    const fissureSpecs = [
      [0.0, 0.025, -4.5, 11.5, 0.32, 0.24],
      [-2.6, 0.025, -1.8, 8.2, 0.24, -0.58],
      [3.1, 0.025, -2.2, 8.8, 0.26, 0.66],
      [-1.2, 0.025, 1.4, 9.4, 0.28, 0.14],
      [2.2, 0.025, 2.6, 7.6, 0.22, -0.78],
      [-4.2, 0.025, -6.2, 9.2, 0.26, 0.42],
      [4.5, 0.025, -5.8, 8.6, 0.24, -0.36],
    ];
    refs.magmaFissures = [];
    for (let i = 0; i < fissureSpecs.length; i++) {
      const [fx, fy, fz, flen, fw, fang] = fissureSpecs[i];
      const fm = new T.Mesh(new T.BoxGeometry(flen, 0.03, fw), mLava);
      fm.position.set(fx, fy, fz);
      fm.rotation.y = fang;
      fm.visible = false;
      fissuresGrp.add(fm);
      refs.magmaFissures.push(fm);
    }
    g.add(fissuresGrp);

    // Impact crater decal (activated on exact Sc 05B shield slam!)
    const crater = new T.Mesh(withAO(new T.CircleGeometry(6.4, 28)), mCrater);
    crater.rotation.x = -Math.PI * 0.5;
    crater.position.set(-1.0, 0.02, 2.2);
    crater.visible = false;
    crater.receiveShadow = true;
    g.add(crater);
    refs.impactCrater = crater;

    // 14 Outer Colosseum Pillars & Arena Walls (STRICTLY outside radius 25m -> zero combat occlusion!)
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const r = 26.8;
      const px = Math.sin(ang) * r, pz = Math.cos(ang) * r;
      if (Math.abs(px) < 7.2 && pz > 16) continue; // Gate arch opening at +Z!
      const ph = i % 3 === 0 ? 15.0 : (i % 2 === 0 ? 22.0 : 18.5);
      addCyl(g, 1.32, 1.52, ph, 16, mPillar, px, ph * 0.5, pz, 0, ang, 0);
      addBox(g, 3.8, 1.3, 3.8, mWall, px, 0.65, pz, 0, ang, 0);
      refs.pillars.push({ x: px, z: pz, r: 1.55 });
      const wx = Math.sin(ang) * 35.5, wz = Math.cos(ang) * 35.5;
      addBox(g, 16.5, 24.0, 3.2, mWall, wx, 12.0, wz, 0, ang, 0);
    }

    // HERO IMPACT PILLAR (`-10.8, 0, 10.6`, r=1.45m) with swappable INTACT vs CRACKED fracture shell!
    const impGrp = new T.Group();
    impGrp.name = 'ImpactPillar_Group';
    impGrp.position.set(-10.8, 0, 10.6);
    g.add(impGrp);
    refs.pillars.push({ x: -10.8, z: 10.6, r: 1.55 });

    const impIntact = new T.Group();
    impIntact.name = 'ImpactPillar_Intact';
    addCyl(impIntact, 1.38, 1.52, 16.0, 16, mPillar, 0, 8.0, 0);
    addBox(impIntact, 3.6, 1.0, 3.6, mWall, 0, 0.5, 0);
    // Fluted stone ribs
    for (let f = 0; f < 8; f++) {
      const a = (f / 8) * Math.PI * 2;
      addBox(impIntact, 0.24, 15.2, 0.24, mPillar, Math.cos(a) * 1.44, 7.8, Math.sin(a) * 1.44, 0, -a, 0);
    }
    impGrp.add(impIntact);
    refs.impactPillarIntact = impIntact;

    const impCracked = new T.Group();
    impCracked.name = 'ImpactPillar_Cracked';
    impCracked.visible = false;
    addCyl(impCracked, 1.38, 1.52, 16.0, 16, mPillar, 0, 8.0, 0);
    addBox(impCracked, 3.6, 1.0, 3.6, mWall, 0, 0.5, 0);
    const mCrackDark = new T.MeshStandardMaterial({ color: 0x0e0a0a, roughness: 0.95 });
    for (let c = 0; c < 6; c++) {
      const ang = (c - 2.5) * 0.42;
      addBox(impCracked, 2.2, 0.14, 0.35, mCrackDark, 1.15, 2.4 + (c % 3) * 0.65, -0.82, 0, -0.65, ang);
    }
    // Fallen stone chunks around cracked pillar base!
    const pillarRubble = makeBoulderCluster(mRock, 0.72, 19);
    pillarRubble.position.set(1.6, 0, -1.5);
    impCracked.add(pillarRubble);
    impGrp.add(impCracked);
    refs.impactPillarCracked = impCracked;

    // REAL SCULPTED BASALT RUBBLE PILES (Used in Sc 04C Briggs's vault & Sc 07A Rogue/Archer crash!)
    const vaultRubble = makeBoulderCluster(mRock, 1.05, 5);
    vaultRubble.name = 'VaultRubblePile';
    vaultRubble.position.set(2.4, 0, 4.2);
    g.add(vaultRubble);
    refs.vaultRubble = vaultRubble;

    const crashRubble = makeBoulderCluster(mRock, 1.35, 11);
    crashRubble.name = 'SquadCrashRubblePile';
    crashRubble.position.set(10.6, 0, 6.8);
    g.add(crashRubble);
    refs.crashRubble = crashRubble;

    for (const [rx, rz, sc, sd] of [[-15.5, -10.5, 1.4, 2], [16.2, -9.8, 1.5, 4], [-17.0, 6.5, 1.2, 7], [16.8, 9.2, 1.4, 9]]) {
      const b = makeBoulderCluster(mRock, sc, sd);
      b.position.set(rx, 0, rz);
      g.add(b);
    }

    // RED GATE ARCHWAY at `(0, 0, 21.5)` with 3 VISIBLE STATES:
    //   1. Active Swirling Portal (`02A` flips Blue -> Crimson, then iris-collapses SHUT at `13.4s`!)
    //   2. Sealed Crimson-Runed Stone Slab (`13.4s–165.9s` — visibly LOCKED when squad flees in `07C`!)
    //   3. Shattered Crumbling Ruins + Golden Sunrise God Rays (`166–177s` Sc 16!)
    const gateIntact = new T.Group();
    gateIntact.name = 'RedGate_IntactArch';
    gateIntact.position.set(0, 0, 21.5);
    addBox(gateIntact, 3.2, 12.0, 3.2, mWall, -5.6, 6.0, 0);
    addBox(gateIntact, 3.2, 12.0, 3.2, mWall,  5.6, 6.0, 0);
    addBox(gateIntact, 14.8, 2.6, 3.4, mWall, 0, 11.4, 0);
    g.add(gateIntact);
    refs.gateArchIntact = gateIntact;

    // Swirling Portal Disc inside arch (scales down cleanly to 0 as it iris-slams SHUT!)
    const arenaPortal = makePortalDisc('ArenaPortal_Vortex', 0x36c8ff, 4.35);
    arenaPortal.mesh.position.set(0, 5.1, 21.0);
    arenaPortal.mesh.rotation.y = Math.PI;
    g.add(arenaPortal.mesh);
    refs.arenaPortal = arenaPortal;

    // Sealed Crimson-Runed Obsidian Slab (replaces open portal once locked!)
    const sealedSlab = new T.Group();
    sealedSlab.name = 'RedGate_SealedSlab';
    sealedSlab.position.set(0, 0, 21.1);
    sealedSlab.visible = false;
    addBox(sealedSlab, 8.6, 10.2, 0.9, mWall, 0, 5.1, 0);
    const mSealRune = new T.MeshStandardMaterial({ color: 0xff2238, emissive: 0xff162c, emissiveIntensity: 2.2, roughness: 0.25 });
    // Glowing crimson lock X-sigil + perimeter bars across sealed stone!
    addBox(sealedSlab, 6.8, 0.26, 1.02, mSealRune, 0, 5.1, 0, 0, 0, 0.62);
    addBox(sealedSlab, 6.8, 0.26, 1.02, mSealRune, 0, 5.1, 0, 0, 0, -0.62);
    const lockRing = new T.Mesh(new T.TorusGeometry(1.45, 0.14, 10, 24), mSealRune);
    lockRing.position.set(0, 5.1, -0.52);
    sealedSlab.add(lockRing);
    g.add(sealedSlab);
    refs.gateSealedSlab = sealedSlab;

    // Shattered Gate Ruins + Golden Sunrise Volumetric God Rays (Sc 16 `166–177s`!)
    const gateShattered = new T.Group();
    gateShattered.name = 'RedGate_ShatteredRuins';
    gateShattered.position.set(0, 0, 21.5);
    gateShattered.visible = false;
    addBox(gateShattered, 3.2, 6.8, 3.2, mWall, -5.8, 3.4, 0, 0, 0, 0.08);
    addBox(gateShattered, 3.2, 8.4, 3.2, mWall,  5.8, 4.2, 0, 0, 0, -0.06);
    addBox(gateShattered, 5.4, 2.2, 3.0, mWall, -2.6, 1.1, -2.4, 0.12, 0.45, -0.25);
    addBox(gateShattered, 4.8, 1.8, 2.8, mWall,  3.2, 0.9, -1.8, -0.18, -0.35, 0.22);
    const gateRubble = makeBoulderCluster(mRock, 1.5, 29);
    gateRubble.position.set(0.0, 0, -1.6);
    gateShattered.add(gateRubble);
    g.add(gateShattered);
    refs.gateArchShattered = gateShattered;

    // Golden Volumetric Sunrise God Rays pouring through the shattered gate arch!
    const raysGrp = new T.Group();
    raysGrp.name = 'SunriseGodRays';
    raysGrp.visible = false;
    const mRay = new T.MeshBasicMaterial({ name: 'SunriseRayMat', color: 0xffb862, transparent: true, opacity: 0.28, side: T.DoubleSide });
    mRay.userData.shader = 'rays';
    for (const [rx, ry, rz, rt, rb, rh, rotX, rotZ] of [
      [-2.2, 8.8, 14.0, 1.4, 4.6, 26, -0.68, -0.16],
      [ 0.4, 9.4, 13.0, 1.8, 5.4, 28, -0.62,  0.04],
      [ 2.8, 8.2, 14.5, 1.3, 4.2, 24, -0.72,  0.18],
    ]) {
      const beam = new T.Mesh(new T.CylinderGeometry(rt, rb, rh, 16, 1, true), mRay);
      beam.position.set(rx, ry, rz);
      beam.rotation.set(rotX, 0, rotZ);
      raysGrp.add(beam);
    }
    g.add(raysGrp);
    refs.sunriseRays = raysGrp;
    refs.sunriseRayMat = mRay;

    // Sleek compact Red-Gate Warning Holo (positioned cleanly off-axis, NEVER blocks faces!)
    const redPanel = makeHoloPanel(texLoader, 'red_gate_override.png', 0xff3248, 2.2, 1.45, 'RedGate_Holo');
    redPanel.mesh.visible = false;
    g.add(redPanel.mesh);
    refs.redWarningPanel = redPanel;

    // Flying debris chunks pool (16 jagged rock shards for Sc 05/07/09/15 explosions!)
    refs.arenaShards = [];
    for (let i = 0; i < 16; i++) {
      const geo = new T.DodecahedronGeometry(0.28 + (i % 4) * 0.10, 0);
      const sh = new T.Mesh(geo, mRock);
      sh.name = `ArenaDebris_${i}`;
      sh.visible = false;
      sh.castShadow = true;
      sh.userData = {
        ang: (i / 16) * Math.PI * 2 + (i % 3) * 0.25,
        spd: 5.5 + (i % 5) * 1.9,
        vy: 5.2 + (i % 4) * 2.1,
      };
      g.add(sh);
      refs.arenaShards.push(sh);
    }

    // Ambient magma embers & falling rose-pink Mount Hua plum petals!
    refs.arenaEmbers = makeAmbientParticles(110, 0xff7a28, 0.14, { x: 32, y: 15, z: 32 }, 'ArenaEmbers');
    g.add(refs.arenaEmbers);
    refs.plumPetals = makeAmbientParticles(90, 0xffa4be, 0.26, { x: 24, y: 14, z: 24 }, 'PlumPetals');
    refs.plumPetals.visible = false;
    g.add(refs.plumPetals);
  }

  // ==========================================================================
  // SET 3: Enclosed Real-World Apartment (`Apartment`) — Sc 11–12
  // ==========================================================================
  {
    const g = new T.Group();
    g.name = 'Apartment';
    g.visible = false;
    scene.add(g);
    sets[3] = g;

    const mWood = pbr.get('apt_wood', 4, 4, { roughness: 0.60, nrm: 1.2 });
    const mWall = pbr.get('apt_plaster', 3, 2, { roughness: 0.90, nrm: 1.0, color: 0x3a404c });
    const mCeil = new T.MeshStandardMaterial({ color: 0x1c2028, roughness: 0.95 });
    const mTrim = new T.MeshStandardMaterial({ color: 0x262a34, roughness: 0.65, metalness: 0.25 });
    const mFabric = new T.MeshStandardMaterial({ color: 0x283244, roughness: 0.92 });
    const mRug = new T.MeshStandardMaterial({ color: 0x363a48, roughness: 0.96 });

    // Floor + 4 Walls + SOLID ENCLOSED CEILING (ZERO starry sky leak!)
    const fl = new T.Mesh(withAO(new T.PlaneGeometry(18, 18)), mWood);
    fl.rotation.x = -Math.PI * 0.5;
    fl.receiveShadow = true;
    g.add(fl);
    addBox(g, 18, 0.4, 18, mCeil, 0, 9.2, 0, 0, 0, 0, 'Apt_Ceiling');
    addBox(g, 18, 9.4, 0.5, mWall, 0, 4.7, -7.2, 0, 0, 0, 'Apt_BackWall');
    addBox(g, 0.5, 9.4, 18, mWall, -8.2, 4.7, 0, 0, 0, 0, 'Apt_LeftWall');
    // Right wall framed with open window recess!
    addBox(g, 0.5, 2.4, 18, mWall, 8.2, 1.2, 0);
    addBox(g, 0.5, 2.6, 18, mWall, 8.2, 8.0, 0);
    addBox(g, 0.5, 4.4, 6.2, mWall, 8.2, 4.6, -5.8);
    addBox(g, 0.5, 4.4, 6.2, mWall, 8.2, 4.6,  5.8);
    // Window frame & mullions at X = +8.05, Z = 0
    addBox(g, 0.35, 4.4, 0.22, mTrim, 8.0, 4.6, -2.7);
    addBox(g, 0.35, 4.4, 0.22, mTrim, 8.0, 4.6,  2.7);
    addBox(g, 0.35, 0.22, 5.6, mTrim, 8.0, 2.4,  0.0);
    addBox(g, 0.35, 0.22, 5.6, mTrim, 8.0, 6.8,  0.0);
    // Glowing window pane (turns from cool blue night -> pulsing crimson emergency siren in Sc 12!)
    const mWin = new T.MeshStandardMaterial({
      name: 'AptWindowGlow',
      color: 0x1a3860,
      emissive: 0x163868,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const winPane = new T.Mesh(new T.PlaneGeometry(5.2, 4.2), mWin);
    winPane.position.set(8.22, 4.6, 0);
    winPane.rotation.y = -Math.PI * 0.5;
    g.add(winPane);
    refs.aptWindowMat = mWin;

    // Sweeping red siren light beam mesh streaming through window in Sc 12!
    const mSirenRay = new T.MeshBasicMaterial({ name: 'SirenBeamMat', color: 0xff2236, transparent: true, opacity: 0.0, side: T.DoubleSide });
    mSirenRay.userData.shader = 'rays';
    const sirenBeam = new T.Mesh(new T.CylinderGeometry(1.4, 3.8, 12.0, 14, 1, true), mSirenRay);
    sirenBeam.position.set(4.6, 4.2, 0.2);
    sirenBeam.rotation.set(0, 0, Math.PI * 0.42);
    sirenBeam.visible = false;
    g.add(sirenBeam);
    refs.sirenBeam = sirenBeam;
    refs.sirenBeamMat = mSirenRay;

    // Dressed Bedroom Furniture (rug, desk, chair, doorway trim on left) — kills empty-box feel!
    addBox(g, 5.6, 0.04, 6.4, mRug, 0.2, 0.02, 0.6);
    addBox(g, 3.6, 0.18, 1.8, mTrim, -5.2, 2.45, -5.6); // Desk top
    addBox(g, 0.16, 2.4, 1.6, mTrim, -6.8, 1.2, -5.6);
    addBox(g, 0.16, 2.4, 1.6, mTrim, -3.6, 1.2, -5.6);
    addBox(g, 3.2, 0.72, 5.4, mFabric, -5.6, 0.52, 2.4); // Simple bed frame
    addBox(g, 3.3, 1.40, 0.24, mTrim, -5.6, 1.0, 5.1);

    // WALL-MOUNTED `11:47` DIGITAL LED CLOCK cleanly recessed on back wall (Z = -6.92, NEVER clips lid/window!)
    const clockBase = addBox(g, 2.55, 1.05, 0.16, mTrim, 3.6, 5.6, -6.92, 0, 0, 0, 'WallClockFrame');
    const clockText = new T.Group();
    clockText.name = 'WallClock_1147';
    clockText.position.set(3.6, 5.6, -6.80);
    clockText.userData.typeLine = { label: '11:47', width: 2.2, height: 0.72, color: [0.32, 0.88, 1.0], power: 3.2 };
    g.add(clockText);
    refs.aptClock = clockText;
    refs.aptClockFrame = clockBase;

    // Translucent System Sync Holo cleanly off-axis (never obscured by Gary's arm!)
    const syncPanel = makeHoloPanel(texLoader, 'system_realworld_sync.png', 0x52d6ff, 2.4, 1.65, 'RealWorldSync_Holo');
    syncPanel.mesh.position.set(-2.35, 3.55, 0.4);
    syncPanel.mesh.rotation.y = 0.42;
    syncPanel.mesh.visible = false;
    g.add(syncPanel.mesh);
    refs.aptSyncPanel = syncPanel;
  }

  return { sets, refs };
}
