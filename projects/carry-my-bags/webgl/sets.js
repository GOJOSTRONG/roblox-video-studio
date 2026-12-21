// ============================================================================
// Detailed PBR Architectural 3D Set Builder for 'Carry My Bags (Part 1)'
// All 14 scenes built with real procedural PBR albedo/normal/roughness/AO maps,
// motivated warm-vs-cold 3-point lighting, grounded shadows, GLSL flow maps,
// volumetric god rays, and closed-form deterministic 3D particle systems.
// ============================================================================
import * as THREE from 'three';
import {
  createDungeonGateMaterial,
  createWaterFlowMaterial,
  createInkMountainPortalMaterial,
  createGlitchWindowMaterial,
  createFlameAuraMaterial,
  createGodRayMaterial,
} from './shaders.js';

const PBR_BASE = '/projects/carry-my-bags/assets/textures/pbr';
const DECAL_BASE = '/projects/carry-my-bags/assets/textures/decals';

export class PBRMaterialLibrary {
  constructor(texLoader) {
    this.loader = texLoader;
    this.cache = new Map();
  }

  _loadTex(path, rx = 1, ry = 1, isColor = false) {
    const t = this.loader.load(path);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  get(name, rx = 2, ry = 2, extra = {}) {
    const key = `${name}_${rx}_${ry}_${JSON.stringify(extra)}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const mat = new THREE.MeshStandardMaterial({
      map:          this._loadTex(`${PBR_BASE}/${name}_col.png`, rx, ry, true),
      normalMap:    this._loadTex(`${PBR_BASE}/${name}_nrm.png`, rx, ry, false),
      normalScale:  new THREE.Vector2(extra.nrm ?? 1.15, extra.nrm ?? 1.15),
      roughnessMap: this._loadTex(`${PBR_BASE}/${name}_rgh.png`, rx, ry, false),
      aoMap:        this._loadTex(`${PBR_BASE}/${name}_ao.png`, rx, ry, false),
      aoMapIntensity: extra.ao ?? 0.85,
      roughness:    extra.roughness ?? 1.0,
      metalness:    extra.metalness ?? 0.06,
      color:        extra.color ?? 0xffffff,
    });
    this.cache.set(key, mat);
    return mat;
  }
}

// Helper: ensure uv2 exists so Three.js MeshStandardMaterial.aoMap renders!
export function withAO(geo) {
  if (geo.attributes.uv && !geo.attributes.uv2) {
    geo.setAttribute('uv2', geo.attributes.uv);
  }
  return geo;
}

function addBox(parent, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0, cast = true, recv = true) {
  const m = new THREE.Mesh(withAO(new THREE.BoxGeometry(w, h, d)), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = cast;
  m.receiveShadow = recv;
  parent.add(m);
  return m;
}

function addCyl(parent, rt, rb, h, segs, mat, x, y, z, rx = 0, ry = 0, rz = 0, cast = true, recv = true) {
  const m = new THREE.Mesh(withAO(new THREE.CylinderGeometry(rt, rb, h, segs)), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = cast;
  m.receiveShadow = recv;
  parent.add(m);
  return m;
}

function addGodRayBeam(parent, colorHex, opacity, rTop, rBot, len, x, y, z, rx, ry, rz, shaderList) {
  const mat = createGodRayMaterial(colorHex, opacity);
  shaderList.push(mat);
  const geo = new THREE.CylinderGeometry(rTop, rBot, len, 18, 1, true);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.userData.ignoreSightline = true;
  parent.add(m);
  return m;
}

// Deterministic particle builder (100% closed-form f(t) — zero drift across shards!)
export function createDeterministicParticles(count, colorHex, size, opacity, area = { x: 16, y: 12, z: 16 }) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const h1 = Math.abs(Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1;
    const h2 = Math.abs(Math.sin(i * 269.5 + 183.3) * 43758.5453) % 1;
    const h3 = Math.abs(Math.sin(i * 419.2 + 97.1) * 43758.5453) % 1;
    const h4 = Math.abs(Math.sin(i * 613.7 + 53.9) * 43758.5453) % 1;
    seeds[i * 4 + 0] = h1;
    seeds[i * 4 + 1] = h2;
    seeds[i * 4 + 2] = h3;
    seeds[i * 4 + 3] = h4;
    pos[i * 3 + 0] = (h1 - 0.5) * area.x;
    pos[i * 3 + 1] = h2 * area.y;
    pos[i * 3 + 2] = (h3 - 0.5) * area.z;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: colorHex,
    size,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.userData = { seeds, area, count, ignoreSightline: true };
  return pts;
}

export function updateParticles(pts, t, mode = 'drift') {
  const { seeds, area, count } = pts.userData;
  const arr = pts.geometry.attributes.position.array;
  for (let i = 0; i < count; i++) {
    const s0 = seeds[i * 4], s1 = seeds[i * 4 + 1], s2 = seeds[i * 4 + 2], s3 = seeds[i * 4 + 3];
    let x, y, z;
    if (mode === 'rain') {
      const fall = (s1 - t * (1.85 + s3 * 0.65)) % 1;
      y = (fall < 0 ? fall + 1 : fall) * area.y;
      x = ((s0 - t * 0.25) % 1 + 1) % 1 * area.x - area.x * 0.5;
      z = (s2 - 0.5) * area.z;
    } else if (mode === 'embers') {
      const rise = (s1 + t * (0.28 + s3 * 0.35)) % 1;
      y = rise * area.y;
      x = (s0 - 0.5) * area.x + Math.sin(t * 2.6 + s3 * 20) * 0.45;
      z = (s2 - 0.5) * area.z + Math.cos(t * 2.1 + s0 * 18) * 0.45;
    } else if (mode === 'leaves') {
      const fall = (s1 - t * (0.14 + s3 * 0.10)) % 1;
      y = (fall < 0 ? fall + 1 : fall) * area.y;
      x = ((s0 + t * 0.14 + Math.sin(t * 1.9 + s2 * 12) * 0.08) % 1 + 1) % 1 * area.x - area.x * 0.5;
      z = (s2 - 0.5) * area.z + Math.cos(t * 1.5 + s0 * 10) * 0.6;
    } else if (mode === 'ash') {
      const fall = (s1 - t * (0.11 + s3 * 0.09)) % 1;
      y = (fall < 0 ? fall + 1 : fall) * area.y;
      x = (s0 - 0.5) * area.x + Math.sin(t * 1.1 + s3 * 14) * 0.7;
      z = (s2 - 0.5) * area.z;
    } else if (mode === 'sparks') {
      const rise = (s1 + t * (0.55 + s3 * 0.55)) % 1;
      y = rise * area.y;
      x = (s0 - 0.5) * area.x * (0.4 + rise * 0.8) + Math.sin(t * 5.0 + s2 * 30) * 0.22;
      z = (s2 - 0.5) * area.z * (0.4 + rise * 0.8);
    } else {
      // Gentle golden dust motes / mist
      y = ((s1 + Math.sin(t * 0.6 + s3 * 12) * 0.08) % 1 + 1) % 1 * area.y;
      x = (s0 - 0.5) * area.x + Math.sin(t * 0.45 + s2 * 10) * 0.5;
      z = (s2 - 0.5) * area.z + Math.cos(t * 0.4 + s0 * 10) * 0.5;
    }
    arr[i * 3] = x;
    arr[i * 3 + 1] = y;
    arr[i * 3 + 2] = z;
  }
  pts.geometry.attributes.position.needsUpdate = true;
}

// ============================================================================
// BUILD ALL 14 DEDICATED ARCHITECTURAL SETS
// ============================================================================
export function buildAllSets(scene, texLoader, pbr) {
  const sets = {};
  const animatedShaders = [];
  const refs = {};

  // --- SET 1: CRACKED DUNGEON ENTRANCE (Scene 1) ---
  {
    const g = new THREE.Group();
    const mMud = pbr.get('mud_puddle', 6, 6, { nrm: 1.35, ao: 0.9 });
    const mStone = pbr.get('dungeon_stone', 2, 3, { nrm: 1.5, ao: 1.0 });
    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(54, 54)), mMud);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);

    // GLSL Flow-Map puddle right at ground-level opening shot!
    const puddleMat = createWaterFlowMaterial(0x0b1c2c, 0x62c4ff);
    animatedShaders.push(puddleMat);
    refs.sc1Puddle = puddleMat;
    const puddle = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 5.2, 24, 24), puddleMat);
    puddle.rotation.x = -Math.PI * 0.5;
    puddle.position.set(0, 0.025, 2.2);
    g.add(puddle);

    // Cracked mossy stone archway framing the swirling blue dungeon gate
    for (const sx of [-4.2, 4.2]) {
      addCyl(g, 0.92, 1.05, 11.0, 12, mStone, sx, 5.5, -5.2);
      addBox(g, 2.5, 0.85, 2.5, mStone, sx, 0.42, -5.2);
      addBox(g, 2.4, 0.80, 2.4, mStone, sx, 10.8, -5.2);
    }
    addBox(g, 11.4, 1.65, 2.4, mStone, 0, 11.4, -5.2);
    // Flanking ruined foreground mossy pillars (depth framing without blocking!)
    addCyl(g, 0.78, 0.90, 9.0, 10, mStone, -7.2, 4.5, 0.4);
    addCyl(g, 0.78, 0.90, 8.2, 10, mStone, 7.2, 4.1, 0.6);
    addBox(g, 2.2, 1.1, 1.8, mStone, -5.8, 0.55, -2.1, 0.1, 0.4, -0.15);
    addBox(g, 1.9, 0.9, 1.5, mStone, 5.6, 0.45, -1.8, -0.1, -0.3, 0.12);

    // Swirling Blue Dungeon Gate (GLSL Flow-Map + Displacement!)
    const gateMat = createDungeonGateMaterial(0x46d4ff, 0x0e42b8);
    animatedShaders.push(gateMat);
    const gateDisc = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 9.6, 28, 28), gateMat);
    gateDisc.position.set(0, 5.3, -5.2);
    gateDisc.userData.ignoreSightline = true;
    g.add(gateDisc);

    // Volumetric cold-blue god rays streaming out of the gate
    addGodRayBeam(g, 0x52c8ff, 0.22, 1.8, 4.8, 13.0, 0, 4.8, -0.5, Math.PI * 0.42, 0, 0, animatedShaders);
    addGodRayBeam(g, 0x72dcff, 0.16, 1.2, 3.6, 11.5, -1.4, 5.4, -1.2, Math.PI * 0.40, 0, 0.18, animatedShaders);

    // Drifting dungeon mist particles
    refs.sc1Mist = createDeterministicParticles(120, 0x8ad2ff, 0.16, 0.45, { x: 14, y: 7, z: 12 });
    g.add(refs.sc1Mist);

    g.visible = false;
    scene.add(g);
    sets[1] = g;
  }

  // --- SET 2: WET CAVE WITH CAMPFIRE & GLOWING CRYSTALS (Scene 2) ---
  {
    const g = new THREE.Group();
    const mCave = pbr.get('wet_cave_rock', 5, 5, { nrm: 1.6, ao: 1.0 });
    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(46, 46)), mCave);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);
    // Cavern back rock wall + arched overhang
    addBox(g, 28, 14, 3.5, mCave, 0, 7.0, -7.8, 0, 0, 0, false, true);
    addBox(g, 5, 13, 18, mCave, -11.5, 6.5, -1.0);
    addBox(g, 5, 13, 18, mCave, 11.5, 6.5, -1.0);
    // Stalactites & boulders
    for (let i = 0; i < 6; i++) {
      addCyl(g, 0.65, 0.12, 3.2 + (i % 3), 7, mCave, -6.5 + i * 2.6, 10.6, -4.5 + (i % 2) * 1.4);
    }
    // Campfire stone ring & charred logs on LEFT (warm team side!)
    const mLog = new THREE.MeshStandardMaterial({ color: 0x3b2316, roughness: 0.9 });
    const mEmber = new THREE.MeshStandardMaterial({ color: 0xff6618, emissive: 0xff5508, emissiveIntensity: 2.2 });
    addBox(g, 1.5, 0.24, 0.28, mLog, -3.2, 0.16, 0.2, 0, 0.5, 0.12);
    addBox(g, 1.5, 0.24, 0.28, mLog, -3.2, 0.18, 0.2, 0, -0.6, -0.1);
    addCyl(g, 0.65, 0.85, 0.22, 10, mEmber, -3.2, 0.12, 0.2, 0, 0, 0, false, false);
    // Campfire GLSL Flame Cone
    const fireMat = createFlameAuraMaterial(0xfff0a8, 0xff4808);
    animatedShaders.push(fireMat);
    const fireCone = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.85, 2.2, 16, 8, true), fireMat);
    fireCone.position.set(-3.2, 1.15, 0.2);
    fireCone.userData.ignoreSightline = true;
    g.add(fireCone);
    // Cooking pot / ration crate next to fire
    addBox(g, 1.2, 0.85, 0.95, mLog, -5.0, 0.42, -0.4);
    // Hero's damp cold rock seat on RIGHT (blue shadow side!)
    addBox(g, 1.8, 0.95, 1.5, mCave, 3.2, 0.47, 0.6, 0, 0.2, 0);

    // Glowing Cyan Cave Crystals on cold shadow walls (bloom highlights!)
    const mCrys = new THREE.MeshStandardMaterial({
      color: 0x52dcff, emissive: 0x2298e8, emissiveIntensity: 1.75, roughness: 0.18, metalness: 0.2,
    });
    const crysPos = [[5.8, 2.2, -4.8, 0.25], [6.6, 1.5, -3.8, -0.32], [4.2, 3.4, -5.4, 0.18], [-7.2, 3.0, -5.0, -0.22]];
    for (const [cx, cy, cz, rz] of crysPos) {
      addCyl(g, 0.04, 0.34, 2.4, 6, mCrys, cx, cy, cz, 0.12, 0, rz, false, false);
    }

    // Campfire rising sparks + cave steam
    refs.sc2Sparks = createDeterministicParticles(75, 0xffaa38, 0.11, 0.85, { x: 2.6, y: 5.5, z: 2.6 });
    refs.sc2Sparks.position.set(-3.2, 0.5, 0.2);
    g.add(refs.sc2Sparks);
    refs.sc2Drips = createDeterministicParticles(45, 0x8ed6ff, 0.08, 0.55, { x: 10, y: 9, z: 8 });
    g.add(refs.sc2Drips);

    g.visible = false;
    scene.add(g);
    sets[2] = g;
  }

  // --- SET 3: CROWDED HUNTER OFFICE (Scene 3) ---
  {
    const g = new THREE.Group();
    const mTile = pbr.get('office_tile', 6, 6, { nrm: 0.7, ao: 0.7, roughness: 0.45 });
    const mWall = new THREE.MeshStandardMaterial({ color: 0xdce2ea, roughness: 0.55 });
    const mGlass = new THREE.MeshStandardMaterial({ color: 0x8cb8d8, roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.35 });
    const mFrame = new THREE.MeshStandardMaterial({ color: 0x262c36, roughness: 0.35, metalness: 0.75 });
    const mDesk = new THREE.MeshStandardMaterial({ color: 0x323844, roughness: 0.40, metalness: 0.3 });

    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(40, 40)), mTile);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);
    addBox(g, 24, 12, 0.8, mWall, 0, 6, -7.2, 0, 0, 0, false, true);
    // Glass wall panels + aluminum mullions
    for (const sx of [-5.8, 0, 5.8]) {
      addBox(g, 0.24, 10, 0.30, mFrame, sx, 5, -6.4);
    }
    addBox(g, 18, 9.5, 0.08, mGlass, 0, 5, -6.5, 0, 0, 0, false, false);
    // Glowing Ranking Screens along back wall
    const rankTex = texLoader.load(`${DECAL_BASE}/ranking_screen.png`);
    rankTex.colorSpace = THREE.SRGBColorSpace;
    const mScreen = new THREE.MeshStandardMaterial({ map: rankTex, emissiveMap: rankTex, emissive: 0xffffff, emissiveIntensity: 0.85, roughness: 0.2 });
    for (const sx of [-3.4, 3.4]) {
      addBox(g, 3.4, 3.4, 0.18, mFrame, sx, 5.6, -6.2);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.1), mScreen);
      scr.position.set(sx, 5.6, -6.09);
      g.add(scr);
    }
    // Corporate office desk behind employer
    addBox(g, 4.6, 1.5, 1.8, mDesk, 0, 0.75, -3.6);
    // Overhead harsh white fluorescent light panels
    const mFlor = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf4f8ff, emissiveIntensity: 1.9 });
    for (const sz of [-3.2, 1.8]) {
      addBox(g, 6.4, 0.12, 1.1, mFlor, 0, 9.6, sz, 0, 0, 0, false, false);
    }

    // Scattered Envelope + 18 Spinning Gold Coins (animated in scene.js!)
    const mEnv = new THREE.MeshStandardMaterial({ color: 0xe8ddc6, roughness: 0.8 });
    refs.sc3Envelope = addBox(g, 0.82, 0.06, 0.46, mEnv, 0.2, 0.04, 1.2, 0, 0.35, 0);
    const mCoin = new THREE.MeshStandardMaterial({ color: 0xffd248, emissive: 0x664400, emissiveIntensity: 0.45, roughness: 0.18, metalness: 0.92 });
    refs.sc3Coins = [];
    for (let i = 0; i < 18; i++) {
      const c = addCyl(g, 0.14, 0.14, 0.035, 12, mCoin, 0, 0.05, 1.0, 0, 0, 0, true, false);
      c.userData = {
        sx: Math.sin(i * 4.3) * 2.2,
        sz: 0.8 + Math.cos(i * 3.1) * 1.9,
        spin: 6 + (i % 5) * 2.2,
        delay: (i % 6) * 0.08,
      };
      refs.sc3Coins.push(c);
    }

    g.visible = false;
    scene.add(g);
    sets[3] = g;
  }

  // --- SET 4A: RAINY ALLEY & SET 4B: TINY APARTMENT (Scenes 4, 12, 14 End) ---
  {
    const g = new THREE.Group();
    const mBrick = pbr.get('alley_brick', 3, 3, { nrm: 1.4, ao: 0.95 });
    const mAsph = pbr.get('city_asphalt', 5, 5, { nrm: 1.2, roughness: 0.35 });
    const mWood = pbr.get('noble_wood', 2, 2, { color: 0x6a584c, roughness: 0.82 });

    // Sub-group 4A: Rainy Alley
    const alley = new THREE.Group();
    const aFloor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(34, 44)), mAsph);
    aFloor.rotation.x = -Math.PI * 0.5;
    aFloor.receiveShadow = true;
    alley.add(aFloor);
    addBox(alley, 1.8, 14, 26, mBrick, -5.4, 7, -2);
    addBox(alley, 1.8, 14, 26, mBrick, 5.4, 7, -2);
    addBox(alley, 14, 14, 1.8, mBrick, 0, 7, -12);
    // Dumpster & broken electrical pole with sparking wire
    const mDump = new THREE.MeshStandardMaterial({ color: 0x263832, roughness: 0.7, metalness: 0.4 });
    addBox(alley, 2.4, 2.0, 3.2, mDump, -3.2, 1.0, -3.5);
    refs.sc4Rain = createDeterministicParticles(220, 0x9ec8f0, 0.11, 0.55, { x: 10, y: 12, z: 14 });
    alley.add(refs.sc4Rain);
    refs.sc4Sparks = createDeterministicParticles(35, 0x8ce4ff, 0.14, 0.95, { x: 1.6, y: 1.8, z: 1.6 });
    refs.sc4Sparks.position.set(2.4, 2.8, -1.8);
    alley.add(refs.sc4Sparks);
    g.add(alley);
    refs.sc4Alley = alley;

    // Sub-group 4B: Tiny Apartment (reused in Scene 4b, Scene 12, Scene 14 capsule tease!)
    const apt = new THREE.Group();
    const fApt = new THREE.Mesh(withAO(new THREE.PlaneGeometry(18, 18)), mWood);
    fApt.rotation.x = -Math.PI * 0.5;
    fApt.receiveShadow = true;
    apt.add(fApt);
    const mAptWall = new THREE.MeshStandardMaterial({ color: 0x424650, roughness: 0.88 });
    addBox(apt, 14, 10, 0.6, mAptWall, 0, 5, -5.6, 0, 0, 0, false, true);
    addBox(apt, 0.6, 10, 14, mAptWall, -5.8, 5, 0, 0, 0, 0, false, true);
    addBox(apt, 0.6, 10, 14, mAptWall, 5.8, 5, 0, 0, 0, 0, false, true);
    // Apartment window on back wall showing dawn/night skyline glow
    const mWin = new THREE.MeshStandardMaterial({ color: 0x3b6ea5, emissive: 0x1e4a84, emissiveIntensity: 1.1, roughness: 0.15 });
    refs.aptWindowMat = mWin;
    addBox(apt, 3.8, 3.4, 0.15, mWin, 2.2, 4.4, -5.25, 0, 0, 0, false, false);
    const mFrame = new THREE.MeshStandardMaterial({ color: 0x1e2026, roughness: 0.6 });
    addBox(apt, 4.0, 0.16, 0.22, mFrame, 2.2, 4.4, -5.18);
    addBox(apt, 0.16, 3.6, 0.22, mFrame, 2.2, 4.4, -5.18);
    // Small cramped side table with unpaid bills + instant noodle cups!
    addBox(apt, 2.4, 1.25, 1.4, mWood, -3.2, 0.62, -3.2);
    const billTex = texLoader.load(`${DECAL_BASE}/unpaid_bills.png`);
    billTex.colorSpace = THREE.SRGBColorSpace;
    const mBill = new THREE.MeshStandardMaterial({ map: billTex, roughness: 0.85 });
    const b1 = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.82), mBill);
    b1.rotation.set(-Math.PI * 0.5, 0, 0.25);
    b1.position.set(-3.5, 1.27, -3.1);
    apt.add(b1);
    const b2 = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.82), mBill);
    b2.rotation.set(-Math.PI * 0.5, 0, -0.45);
    b2.position.set(-2.9, 1.28, -3.3);
    apt.add(b2);
    const mCup = new THREE.MeshStandardMaterial({ color: 0xe8e2d8, roughness: 0.6 });
    const mCupBand = new THREE.MeshStandardMaterial({ color: 0xc83228, roughness: 0.5 });
    addCyl(apt, 0.24, 0.18, 0.42, 12, mCup, -2.5, 1.46, -2.9);
    addCyl(apt, 0.23, 0.20, 0.14, 12, mCupBand, -2.5, 1.48, -2.9);
    addCyl(apt, 0.24, 0.18, 0.42, 12, mCup, -3.9, 1.46, -3.4);
    // Hanging flickering bare ceiling bulb
    const mBulb = new THREE.MeshStandardMaterial({ color: 0xffe8b0, emissive: 0xffd072, emissiveIntensity: 1.8 });
    refs.aptBulbMat = mBulb;
    addCyl(apt, 0.03, 0.03, 2.4, 8, mFrame, 0, 8.2, -1.0, 0, 0, 0, false, false);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 10), mBulb);
    bulb.position.set(0, 6.9, -1.0);
    apt.add(bulb);

    apt.visible = false;
    g.add(apt);
    refs.sc4Apt = apt;

    g.visible = false;
    scene.add(g);
    sets[4] = g;
  }

  // --- SET 5: THE PULL (INSIDE CAPSULE + LIGHT TUNNEL / INK MOUNTAINS) ---
  {
    const g = new THREE.Group();
    const inkMat = createInkMountainPortalMaterial();
    animatedShaders.push(inkMat);
    refs.sc5InkMat = inkMat;
    // Huge backdrop dome/plane for the spinning top-down pull & ink-mountain wash!
    const bgPlane = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), inkMat);
    bgPlane.rotation.x = -Math.PI * 0.5;
    bgPlane.position.set(0, -1.2, 0);
    bgPlane.userData.ignoreSightline = true;
    g.add(bgPlane);
    // Volumetric top-down blinding blue-to-white light beams
    addGodRayBeam(g, 0x82dcff, 0.34, 1.2, 4.6, 12.0, 0, 5.2, 0, 0, 0, 0, animatedShaders);
    refs.sc5Shards = createDeterministicParticles(140, 0x9ce8ff, 0.16, 0.90, { x: 8, y: 10, z: 8 });
    g.add(refs.sc5Shards);
    g.visible = false;
    scene.add(g);
    sets[5] = g;
  }

  // --- SET 6: NOBLE BEDROOM (Scene 6 — Waking) ---
  {
    const g = new THREE.Group();
    const mWood = pbr.get('noble_wood', 4, 4, { nrm: 1.1, ao: 0.85 });
    const mSilk = pbr.get('noble_silk', 3, 3, { nrm: 0.8, ao: 0.65, roughness: 0.52 });
    const mGold = new THREE.MeshStandardMaterial({ color: 0xd4a64a, roughness: 0.30, metalness: 0.80 });
    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(26, 26)), mWood);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);
    addBox(g, 18, 11, 0.6, mWood, 0, 5.5, -5.8, 0, 0, 0, false, true);
    addBox(g, 0.6, 11, 18, mWood, -6.8, 5.5, 0, 0, 0, 0, false, true);
    // Warm sunlit lattice window on right wall
    const mSunWin = new THREE.MeshStandardMaterial({ color: 0xfff0c2, emissive: 0xffd274, emissiveIntensity: 1.65 });
    addBox(g, 0.25, 5.2, 5.6, mSunWin, 6.4, 5.0, -1.0, 0, 0, 0, false, false);
    // Carved mahogany canopy bed + gold-brocade silk quilt + draped silk curtains
    addBox(g, 4.8, 1.05, 5.8, mWood, -0.4, 0.52, -1.6);
    addBox(g, 4.4, 0.55, 5.4, mSilk, -0.4, 1.25, -1.6);
    // 4 carved canopy posts + top beams
    for (const px of [-2.6, 1.8]) {
      for (const pz of [-4.3, 1.1]) {
        addCyl(g, 0.16, 0.18, 6.0, 10, mWood, px, 3.0, pz);
      }
    }
    addBox(g, 4.8, 0.28, 5.8, mWood, -0.4, 6.0, -1.6);
    // Flowing translucent morning silk curtains framing bed
    const mCurtain = new THREE.MeshStandardMaterial({ color: 0xf7e8c4, roughness: 0.55, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
    addBox(g, 0.14, 5.2, 2.2, mCurtain, -2.6, 3.4, -3.0, 0, 0, 0.06, false, false);
    addBox(g, 0.14, 5.2, 2.2, mCurtain, 1.8, 3.4, -3.0, 0, 0, -0.06, false, false);
    // Ornate incense burner on side table
    addBox(g, 1.4, 1.4, 1.4, mWood, 3.6, 0.7, -3.6);
    addCyl(g, 0.26, 0.34, 0.42, 12, mGold, 3.6, 1.62, -3.6);

    // Volumetric warm morning golden god rays streaming across the bed!
    addGodRayBeam(g, 0xffd888, 0.26, 1.5, 4.4, 12.0, 2.0, 4.6, -1.0, 0, 0, 0.78, animatedShaders);
    addGodRayBeam(g, 0xffe4a8, 0.18, 1.1, 3.6, 11.0, 2.5, 4.2, 0.6, 0, 0, 0.75, animatedShaders);
    refs.sc6Dust = createDeterministicParticles(95, 0xffe8a8, 0.09, 0.62, { x: 10, y: 7, z: 10 });
    g.add(refs.sc6Dust);

    g.visible = false;
    scene.add(g);
    sets[6] = g;
  }

  // --- SET 7: HUGE STONE NOBLE COURTYARD (Scene 7 — Shame of the Family) ---
  {
    const g = new THREE.Group();
    const mStone = pbr.get('courtyard_stone', 8, 8, { nrm: 1.2, ao: 0.9 });
    const mRed = pbr.get('red_pillar_lacquer', 1, 3, { nrm: 0.8, roughness: 0.42 });
    const mRoof = pbr.get('roof_tile', 6, 2, { nrm: 1.4, ao: 1.0 });
    const mWall = new THREE.MeshStandardMaterial({ color: 0xc2c0ba, roughness: 0.85 });

    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(56, 56)), mStone);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);
    // Grand traditional noble hall & colonnade in background
    addBox(g, 30, 8.5, 2.2, mWall, 0, 4.25, -10.5);
    addBox(g, 33, 2.2, 6.2, mRoof, 0, 9.6, -9.8, 0.24, 0, 0);
    // Iconic vermilion red courtyard pillars flanking corridor!
    for (const px of [-9.0, -4.5, 4.5, 9.0]) {
      addCyl(g, 0.52, 0.56, 8.4, 14, mRed, px, 4.2, -7.2);
      addBox(g, 1.4, 0.55, 1.4, mStone, px, 0.27, -7.2);
    }
    for (const pz of [-2.0, 4.0]) {
      addCyl(g, 0.50, 0.54, 8.4, 14, mRed, -8.5, 4.2, pz);
      addCyl(g, 0.50, 0.54, 8.4, 14, mRed, 8.5, 4.2, pz);
    }
    // Swirling autumn leaves
    refs.sc7Leaves = createDeterministicParticles(110, 0xd47634, 0.16, 0.80, { x: 18, y: 10, z: 16 });
    g.add(refs.sc7Leaves);

    g.visible = false;
    scene.add(g);
    sets[7] = g;
  }

  // --- SET 8: EMPTY GARDEN AT NIGHT + MOONLIT POND + GLITCH WINDOW (Scene 8) ---
  {
    const g = new THREE.Group();
    const mStone = pbr.get('courtyard_stone', 7, 7, { color: 0x7a8ca6, nrm: 1.2 });
    const mRed = pbr.get('red_pillar_lacquer', 1, 2, { color: 0x6a2832 });
    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(50, 50)), mStone);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);
    // Moonlit reflective pond with GLSL flow-map ripples & red system glow reflection!
    const pondMat = createWaterFlowMaterial(0x081322, 0x8eb8e8);
    animatedShaders.push(pondMat);
    refs.sc8PondMat = pondMat;
    const pond = new THREE.Mesh(new THREE.PlaneGeometry(14, 10, 28, 28), pondMat);
    pond.rotation.x = -Math.PI * 0.5;
    pond.position.set(0, 0.03, -4.5);
    g.add(pond);
    // Stone lantern + garden pavilion silhouette + big silver full moon
    addBox(g, 1.0, 2.6, 1.0, mStone, -5.2, 1.3, -4.8);
    addCyl(g, 0.45, 0.48, 7.2, 12, mRed, 6.2, 3.6, -7.8);
    const mMoon = new THREE.MeshStandardMaterial({ color: 0xe6f0ff, emissive: 0xc8deff, emissiveIntensity: 1.5 });
    const moon = new THREE.Mesh(new THREE.SphereGeometry(2.8, 24, 18), mMoon);
    moon.position.set(4.5, 13.5, -24.0);
    g.add(moon);

    // Floating Glitching Red Game System Window (GLSL GlitchSystemWindowShader!)
    const swTex = texLoader.load(`${DECAL_BASE}/system_window_error.png`);
    swTex.colorSpace = THREE.SRGBColorSpace;
    const swMat = createGlitchWindowMaterial(swTex);
    animatedShaders.push(swMat);
    refs.sc8WindowMat = swMat;
    const swMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.95, 16, 16), swMat);
    swMesh.position.set(0, 3.35, 1.95);
    swMesh.userData.ignoreSightline = true;
    refs.sc8Window = swMesh;
    g.add(swMesh);

    g.visible = false;
    scene.add(g);
    sets[8] = g;
  }

  // --- SET 9: CLIFF ABOVE CLOUDS + TWISTED PINE + FIERY CAVE (Scene 9 — Training) ---
  {
    const g = new THREE.Group();
    const mRock = pbr.get('cliff_granite', 5, 5, { nrm: 1.7, ao: 1.0 });
    // Elevated mountain cliff plateau
    addBox(g, 18, 8.0, 18, mRock, 0, -4.0, 0, 0, 0, 0, false, true);
    // Twisted mountain pine tree on left cliff edge
    const mBark = new THREE.MeshStandardMaterial({ color: 0x3e2a1e, roughness: 0.92 });
    const mPine = new THREE.MeshStandardMaterial({ color: 0x1e3c2a, roughness: 0.85 });
    addCyl(g, 0.28, 0.46, 5.4, 10, mBark, -5.2, 2.5, -2.4, 0.14, 0, -0.34);
    addBox(g, 3.8, 1.1, 2.6, mPine, -4.2, 5.2, -2.2, 0, 0.2, -0.14);
    addBox(g, 3.0, 0.95, 2.2, mPine, -5.8, 6.2, -2.6, 0, -0.3, 0.1);
    // Distant sea of glowing sunrise clouds below the cliff
    const mCloud = new THREE.MeshStandardMaterial({ color: 0xffd2b4, emissive: 0x522618, emissiveIntensity: 0.45, roughness: 0.95 });
    for (let i = 0; i < 8; i++) {
      addBox(g, 12 + (i % 3) * 4, 2.2, 9, mCloud, -14 + i * 4.5, -4.6 + (i % 2) * 1.1, -14 - (i % 3) * 3, 0, 0.3 * i, 0, false, false);
    }
    // Fiery cavern rock arch & magma fissures (activated during second half of training!)
    const caveArch = new THREE.Group();
    addBox(caveArch, 6, 13, 14, mRock, -8.5, 6.5, -2);
    addBox(caveArch, 6, 13, 14, mRock, 8.5, 6.5, -2);
    addBox(caveArch, 22, 4, 14, mRock, 0, 11.8, -2);
    const mMagma = new THREE.MeshStandardMaterial({ color: 0xff5a10, emissive: 0xff4204, emissiveIntensity: 2.2 });
    addBox(caveArch, 0.45, 7.5, 0.5, mMagma, -5.4, 3.6, -5.2, 0, 0, 0.14, false, false);
    addBox(caveArch, 0.45, 6.5, 0.5, mMagma, 5.2, 3.2, -5.5, 0, 0, -0.18, false, false);
    caveArch.visible = false;
    g.add(caveArch);
    refs.sc9FireCave = caveArch;

    // Sunrise volumetric god rays + fiery training embers
    addGodRayBeam(g, 0xffaa62, 0.24, 1.8, 5.2, 16.0, 2.0, 6.8, -6.0, 0.35, 0, -0.22, animatedShaders);
    refs.sc9Embers = createDeterministicParticles(140, 0xff7a22, 0.14, 0.90, { x: 14, y: 10, z: 12 });
    g.add(refs.sc9Embers);

    // Flying rock fragments triggered when boulder splits!
    refs.sc9RockShards = [];
    for (let i = 0; i < 16; i++) {
      const s = addBox(g, 0.36 + (i % 3) * 0.14, 0.32, 0.30, mRock, 0, 1.5, -1.0, i, i * 0.7, 0);
      s.visible = false;
      s.userData = { vx: ((i % 2 ? 1 : -1) * (2.5 + (i % 5) * 1.4)), vy: 4.5 + (i % 4) * 1.8, vz: (Math.sin(i * 2.1)) * 3.2 };
      refs.sc9RockShards.push(s);
    }

    g.visible = false;
    scene.add(g);
    sets[9] = g;
  }

  // --- SET 10 & 11: BROKEN ESTATE GATES & BATTLEFIELD (Scenes 10 & 11) ---
  {
    const g = new THREE.Group();
    const mStone = pbr.get('courtyard_stone', 9, 9, { color: 0x8e7c74, nrm: 1.35 });
    const mWood = pbr.get('noble_wood', 2, 2, { color: 0x4e3022 });
    const mRoof = pbr.get('roof_tile', 5, 2, { nrm: 1.3 });
    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(66, 66)), mStone);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);
    // Shattered Estate Gatehouse Towers flanking hero
    for (const sx of [-7.4, 7.4]) {
      addBox(g, 5.2, 10.5, 4.6, mStone, sx, 5.25, -9.5);
      addBox(g, 6.4, 1.8, 5.8, mRoof, sx, 11.2, -9.5, 0.14, 0, 0);
    }
    // Splintered broken heavy gate door + burning war cart
    addBox(g, 3.6, 5.2, 0.45, mWood, -4.2, 2.3, -8.0, 0.18, 0.42, -0.25);
    addBox(g, 2.6, 1.4, 3.4, mWood, 5.6, 0.7, -4.5, 0.15, -0.4, 0.28);
    // Burning battlefield fires (GLSL FlameAura!)
    const bFireMat = createFlameAuraMaterial(0xffe680, 0xff3b06);
    animatedShaders.push(bFireMat);
    for (const [fx, fz, sc] of [[5.6, -4.5, 1.35], [-6.2, -3.2, 1.15], [3.5, -11.0, 1.6]]) {
      const fm = new THREE.Mesh(new THREE.CylinderGeometry(0.4 * sc, 1.3 * sc, 3.6 * sc, 14, 6, true), bFireMat);
      fm.position.set(fx, 1.8 * sc, fz);
      fm.userData.ignoreSightline = true;
      g.add(fm);
    }
    // Flying battlefield arrows
    const mArr = new THREE.MeshStandardMaterial({ color: 0x322218, roughness: 0.7 });
    refs.sc10Arrows = [];
    for (let i = 0; i < 14; i++) {
      const a = addCyl(g, 0.03, 0.03, 2.2, 6, mArr, (i - 7) * 1.4, 5.5, -12, Math.PI * 0.42, 0, 0, false, false);
      a.userData = { x0: (i - 6.5) * 1.35, y0: 4.5 + (i % 4) * 1.4, z0: -18 - (i % 5) * 3.5 };
      refs.sc10Arrows.push(a);
    }
    // Shockwave ring for Scene 11 blade shatter!
    const mShock = new THREE.MeshBasicMaterial({ color: 0xffd268, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const shock = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.25, 36), mShock);
    shock.position.set(0, 2.8, 0.5);
    shock.userData.ignoreSightline = true;
    refs.sc11Shock = shock;
    g.add(shock);

    refs.sc10Ash = createDeterministicParticles(160, 0xff9a52, 0.15, 0.78, { x: 22, y: 12, z: 22 });
    g.add(refs.sc10Ash);

    g.visible = false;
    scene.add(g);
    sets[10] = g;
    sets[11] = g;
  }

  // --- SET 13 & 14: SHATTERED CITY AVENUE AT BLUE DUSK -> GOLDEN SUNSET ---
  {
    const g = new THREE.Group();
    const mAsph = pbr.get('city_asphalt', 9, 9, { nrm: 1.45, ao: 0.95 });
    const mBrick = pbr.get('alley_brick', 4, 6, { color: 0x626c7c, nrm: 1.2 });
    const mGlassB = new THREE.MeshStandardMaterial({ color: 0x26384e, roughness: 0.25, metalness: 0.6 });
    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(70, 70)), mAsph);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);
    // Flanking wrecked urban buildings framing the avenue cleanly!
    for (const sx of [-11.5, 11.5]) {
      addBox(g, 7.5, 22, 12, mBrick, sx, 11, -12);
      addBox(g, 7.5, 18, 12, mGlassB, sx, 9, 2);
    }
    // Distant breached glowing dungeon gate tearing open the back of the street
    const gMat2 = createDungeonGateMaterial(0xff5224, 0x681018);
    animatedShaders.push(gMat2);
    const breach = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 12.5, 24, 24), gMat2);
    breach.position.set(0, 6.4, -18.5);
    breach.userData.ignoreSightline = true;
    refs.sc13Breach = breach;
    g.add(breach);

    // Street shockwave ring + flying debris slabs for One Strike!
    const mShock13 = new THREE.MeshBasicMaterial({ color: 0xff8824, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const shock13 = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.9, 40), mShock13);
    shock13.rotation.x = -Math.PI * 0.5;
    shock13.position.set(0, 0.22, -2.0);
    shock13.userData.ignoreSightline = true;
    refs.sc13Shock = shock13;
    g.add(shock13);

    refs.sc13Debris = [];
    const mCon = pbr.get('cliff_granite', 1, 1, { color: 0x5c6068 });
    for (let i = 0; i < 18; i++) {
      const db = addBox(g, 0.55 + (i % 3) * 0.25, 0.35, 0.55, mCon, (i - 9) * 0.6, 0.3, -2.5, i, i * 0.5, 0);
      db.userData = {
        x0: Math.sin(i * 1.9) * 3.8,
        z0: -2.2 + Math.cos(i * 2.3) * 2.8,
        vx: Math.sin(i * 3.7) * 8.5,
        vy: 5.5 + (i % 5) * 2.4,
        vz: Math.cos(i * 2.9) * 6.5,
      };
      refs.sc13Debris.push(db);
    }

    // Golden sunset backlight volumetric god rays for Scene 14 Payback!
    const sc14Rays = new THREE.Group();
    addGodRayBeam(sc14Rays, 0xffbe58, 0.30, 2.2, 6.4, 18.0, 0, 7.2, -7.5, 0.45, 0, 0, animatedShaders);
    addGodRayBeam(sc14Rays, 0xffd67a, 0.20, 1.4, 4.4, 15.0, -2.4, 6.6, -6.5, 0.42, 0, 0.16, animatedShaders);
    addGodRayBeam(sc14Rays, 0xffd67a, 0.20, 1.4, 4.4, 15.0, 2.4, 6.6, -6.5, 0.42, 0, -0.16, animatedShaders);
    sc14Rays.visible = false;
    g.add(sc14Rays);
    refs.sc14Rays = sc14Rays;

    refs.sc13Ash = createDeterministicParticles(150, 0xffaa44, 0.15, 0.78, { x: 20, y: 12, z: 22 });
    g.add(refs.sc13Ash);

    g.visible = false;
    scene.add(g);
    sets[13] = g;
    sets[14] = g;
  }

  return { sets, animatedShaders, refs };
}
