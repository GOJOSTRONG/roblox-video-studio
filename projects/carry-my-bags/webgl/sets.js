// ============================================================================
// High-Quality Architectural PBR 3D Set Builder for 'Carry My Bags (Part 1)'
// Supports all 44 Base Shots + ALL 6 Additional Insert Scenes (56 Shots Total):
//   - Set 1: Muddy puddle w/ upside-down boot reflection & splash beads (01A),
//            plain stone throwing lane (01B), dark stone framing (01C & Insert A)
//   - Set 2: Split warm-vs-cold cave + stone hearth tabletop w/ soot ring (Insert B)
//   - Set 3: Clinical office tile grid w/ localized per-tile phone flash reflections
//   - Set 4A/4B: Rainy alley w/ dark foreground parallax wall & raindrop bead (Insert C)
//                + Tiny apartment w/ window monster-shadow, fleeing silhouettes,
//                  overdue bill & cyan floor reflection pool (04B/04C/05A/12A-C/14D)
//   - Set 5: Fixed-center overhead ink-swirl tunnel (05B)
//   - Set 6: Carved mahogany canopy bed, sunlit silk & live RenderTarget mirror disc (06C)
//   - Set 7: Courtyard w/ parallel flagstone lanes, light backdrop wall & red pillars
//   - Set 8: Moonlit pond w/ off-center moon, crisp padlock panel & 16 shatter shards
//   - Set 9: Training plateau w/ stone joint & loose grit (Insert D) + fiery cavern
//   - Set 10/11: 3-lane burning estate gates w/ edge-only fires & clean center lane
//   - Set 13/14: Wrecked avenue w/ painted white road stripe (Insert E/13A/14A),
//                restrained red breach, rubble & golden sunset god rays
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
      normalScale:  new THREE.Vector2(extra.nrm ?? 1.2, extra.nrm ?? 1.2),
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
    color: colorHex, size, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending,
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
      const fall = (s1 - t * (1.95 + s3 * 0.70)) % 1;
      y = (fall < 0 ? fall + 1 : fall) * area.y;
      x = ((s0 - t * 0.24) % 1 + 1) % 1 * area.x - area.x * 0.5;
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
      y = ((s1 + Math.sin(t * 0.6 + s3 * 12) * 0.08) % 1 + 1) % 1 * area.y;
      x = (s0 - 0.5) * area.x + Math.sin(t * 0.45 + s2 * 10) * 0.5;
      z = (s2 - 0.5) * area.z + Math.cos(t * 0.4 + s0 * 10) * 0.5;
    }
    arr[i * 3] = x; arr[i * 3 + 1] = y; arr[i * 3 + 2] = z;
  }
  pts.geometry.attributes.position.needsUpdate = true;
}

export function buildAllSets(scene, texLoader, pbr) {
  const sets = {};
  const animatedShaders = [];
  const refs = {};

  // --- SET 1: CRACKED DUNGEON ENTRANCE + OPENING MUDDY REFLECTION PUDDLE ---
  {
    const g = new THREE.Group();
    const mMud = pbr.get('mud_puddle', 6, 6, { nrm: 1.35, ao: 0.9 });
    const mStone = pbr.get('dungeon_stone', 2, 3, { nrm: 1.5, ao: 1.0 });
    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(54, 54)), mMud);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);

    // Puddle centered directly under Briggs's opening stomp spot (2.6, 0.025, 0.2)
    const puddleMat = createWaterFlowMaterial(0x0b1d2e, 0x6ac8ff);
    animatedShaders.push(puddleMat);
    refs.sc1Puddle = puddleMat;
    const puddle = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 5.2, 24, 24), puddleMat);
    puddle.rotation.x = -Math.PI * 0.5;
    puddle.position.set(2.2, 0.025, 0.4);
    puddle.userData.ignoreSightline = true;
    g.add(puddle);

    // Subtle upside-down mirrored boot reflection seen right inside the puddle at f0-f14!
    const mReflBoot = new THREE.MeshStandardMaterial({
      color: 0x1a2638, roughness: 0.22, metalness: 0.35, transparent: true, opacity: 0.62,
    });
    const mReflGold = new THREE.MeshStandardMaterial({
      color: 0x6eaad6, emissive: 0x1a486a, emissiveIntensity: 0.45, transparent: true, opacity: 0.55,
    });
    const bootRefl = new THREE.Group();
    const rbLeg = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.95), mReflBoot);
    rbLeg.position.set(0, -1.05, 0);
    const rbSole = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.26, 1.18), mReflGold);
    rbSole.position.set(0, -0.14, 0.06);
    bootRefl.add(rbLeg, rbSole);
    bootRefl.position.set(2.55, 0.0, 0.35);
    bootRefl.userData.ignoreSightline = true;
    refs.sc1BootReflect = bootRefl;
    g.add(bootRefl);

    // Deterministic 3D splash water beads fanning outward from boot edge at 0.300s!
    const mDrop = new THREE.MeshStandardMaterial({
      color: 0x9ce2ff, emissive: 0x2674a8, emissiveIntensity: 0.55, roughness: 0.12, transparent: true, opacity: 0.88,
    });
    refs.sc1SplashDrops = [];
    for (let i = 0; i < 22; i++) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.06 + (i % 3) * 0.025, 8, 6), mDrop);
      sp.visible = false;
      sp.userData = {
        ang: (i / 22) * Math.PI * 2 + (i % 3) * 0.12,
        spd: 1.6 + (i % 5) * 0.65,
        vy: 2.8 + (i % 4) * 0.95,
        ignoreSightline: true,
      };
      g.add(sp);
      refs.sc1SplashDrops.push(sp);
    }

    // Cracked mossy stone archway & plain stone wing walls (so pack buckle reads cleanly against stone in 01B!)
    for (const sx of [-4.4, 4.4]) {
      addCyl(g, 0.92, 1.05, 11.0, 12, mStone, sx, 5.5, -6.2);
      addBox(g, 2.5, 0.85, 2.5, mStone, sx, 0.42, -6.2);
      addBox(g, 2.4, 0.80, 2.4, mStone, sx, 10.8, -6.2);
    }
    addBox(g, 11.8, 1.65, 2.4, mStone, 0, 11.4, -6.2);
    // Flanking dark stone bastion walls so midflight pack & Gary's hair read against dark stone, NOT white glare!
    addBox(g, 7.0, 10.0, 1.8, mStone, -8.2, 5.0, -5.8);
    addBox(g, 7.0, 10.0, 1.8, mStone, 8.2, 5.0, -5.8);
    addBox(g, 2.2, 1.0, 1.8, mStone, -5.8, 0.50, -2.4, 0.1, 0.4, -0.15);
    addBox(g, 1.9, 0.85, 1.5, mStone, 5.6, 0.42, -2.0, -0.1, -0.3, 0.12);

    // Restrained Swirling Blue Dungeon Gate (rich vortex details, ZERO blinding whiteout!)
    const gateMat = createDungeonGateMaterial(0x3ab8f2, 0x0b3286);
    animatedShaders.push(gateMat);
    refs.sc1GateMat = gateMat;
    const gateDisc = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 9.2, 28, 28), gateMat);
    gateDisc.position.set(0, 5.2, -6.2);
    gateDisc.userData.ignoreSightline = true;
    g.add(gateDisc);

    // Soft cyan god rays
    addGodRayBeam(g, 0x48b8f0, 0.15, 1.6, 4.4, 13.0, 0, 4.8, -1.2, Math.PI * 0.42, 0, 0, animatedShaders);
    refs.sc1Mist = createDeterministicParticles(110, 0x82caf8, 0.14, 0.38, { x: 14, y: 7, z: 12 });
    g.add(refs.sc1Mist);

    g.visible = false;
    scene.add(g);
    sets[1] = g;
  }

  // --- SET 2: WET CAVE WITH CAMPFIRE, SOOT RING TABLE (Insert B) & COLD SHADOW ROCK ---
  {
    const g = new THREE.Group();
    const mCave = pbr.get('wet_cave_rock', 5, 5, { nrm: 1.6, ao: 1.0 });
    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(46, 46)), mCave);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);
    addBox(g, 28, 14, 3.5, mCave, 0, 7.0, -7.8, 0, 0, 0, false, true);
    addBox(g, 5, 13, 18, mCave, -11.5, 6.5, -1.0);
    addBox(g, 5, 13, 18, mCave, 11.5, 6.5, -1.0);
    for (let i = 0; i < 6; i++) {
      addCyl(g, 0.65, 0.12, 3.2 + (i % 3), 7, mCave, -6.5 + i * 2.6, 10.6, -4.5 + (i % 2) * 1.4);
    }
    const mLog = new THREE.MeshStandardMaterial({ color: 0x3b2316, roughness: 0.9 });
    const mEmber = new THREE.MeshStandardMaterial({ color: 0xff6618, emissive: 0xff5208, emissiveIntensity: 1.8 });
    addBox(g, 1.5, 0.24, 0.28, mLog, -3.4, 0.16, 0.2, 0, 0.5, 0.12);
    addBox(g, 1.5, 0.24, 0.28, mLog, -3.4, 0.18, 0.2, 0, -0.6, -0.1);
    addCyl(g, 0.65, 0.85, 0.22, 10, mEmber, -3.4, 0.12, 0.2, 0, 0, 0, false, false);
    const fireMat = createFlameAuraMaterial(0xffea9a, 0xff4608);
    animatedShaders.push(fireMat);
    const fireCone = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.78, 2.0, 16, 8, true), fireMat);
    fireCone.position.set(-3.4, 1.08, 0.2);
    fireCone.userData.ignoreSightline = true;
    g.add(fireCone);

    // Flat soot-dusted stone hearth tabletop beside fire for Insert B · The missing share!
    const mTable = pbr.get('wet_cave_rock', 2, 2, { color: 0x62666e, roughness: 0.92 });
    addBox(g, 2.8, 0.88, 1.6, mTable, -2.0, 0.44, 0.95);
    // Clean pale ring revealed in the soot when bowl slides away in Insert B!
    const mSootRing = new THREE.MeshStandardMaterial({ color: 0x9aa0aa, roughness: 0.85, transparent: true, opacity: 0.55 });
    const sootRing = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.22, 24), mSootRing);
    sootRing.rotation.x = -Math.PI * 0.5;
    sootRing.position.set(-1.35, 0.888, 1.05);
    sootRing.userData.ignoreSightline = true;
    refs.sc2SootRing = sootRing;
    g.add(sootRing);

    // Gary's damp cold rock seat on RIGHT (blue shadow side!)
    addBox(g, 1.8, 0.95, 1.5, mCave, 3.2, 0.47, 0.6, 0, 0.2, 0);

    // Glowing Cyan Cave Crystals on cold shadow walls
    const mCrys = new THREE.MeshStandardMaterial({
      color: 0x52dcff, emissive: 0x1e86d0, emissiveIntensity: 1.35, roughness: 0.18, metalness: 0.2,
    });
    for (const [cx, cy, cz, rz] of [[5.8, 2.2, -4.8, 0.25], [6.6, 1.5, -3.8, -0.32], [4.2, 3.4, -5.4, 0.18], [-7.2, 3.0, -5.0, -0.22]]) {
      addCyl(g, 0.04, 0.34, 2.4, 6, mCrys, cx, cy, cz, 0.12, 0, rz, false, false);
    }

    refs.sc2Sparks = createDeterministicParticles(70, 0xffaa38, 0.10, 0.82, { x: 2.4, y: 5.2, z: 2.4 });
    refs.sc2Sparks.position.set(-3.4, 0.5, 0.2);
    g.add(refs.sc2Sparks);
    refs.sc2Drips = createDeterministicParticles(40, 0x8ed6ff, 0.08, 0.52, { x: 10, y: 9, z: 8 });
    g.add(refs.sc2Drips);

    g.visible = false;
    scene.add(g);
    sets[2] = g;
  }

  // --- SET 3: CROWDED HUNTER OFFICE (Localized Per-Tile Phone Reflections!) ---
  {
    const g = new THREE.Group();
    const mTile = pbr.get('office_tile', 6, 6, { nrm: 0.75, ao: 0.75, roughness: 0.42 });
    const mWall = new THREE.MeshStandardMaterial({ color: 0xd6dce4, roughness: 0.58 });
    const mGlass = new THREE.MeshStandardMaterial({ color: 0x8cb8d8, roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.32 });
    const mFrame = new THREE.MeshStandardMaterial({ color: 0x262c36, roughness: 0.35, metalness: 0.75 });
    const mDesk = new THREE.MeshStandardMaterial({ color: 0x2c323e, roughness: 0.42, metalness: 0.30 });

    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(40, 40)), mTile);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);

    // Localized single-tile reflection patches for Phone 1 (left) & Phone 2 (right) — direction.md 03B!
    const mTileFl1 = new THREE.MeshBasicMaterial({ color: 0xfffef8, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending });
    const mTileFl2 = new THREE.MeshBasicMaterial({ color: 0xfffef8, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending });
    const tf1 = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 1.65), mTileFl1);
    tf1.rotation.x = -Math.PI * 0.5; tf1.position.set(-1.35, 0.015, 1.25); tf1.userData.ignoreSightline = true;
    const tf2 = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 1.65), mTileFl2);
    tf2.rotation.x = -Math.PI * 0.5; tf2.position.set(1.35, 0.015, 1.25); tf2.userData.ignoreSightline = true;
    g.add(tf1, tf2);
    refs.sc3TileFlash1 = mTileFl1;
    refs.sc3TileFlash2 = mTileFl2;

    addBox(g, 24, 12, 0.8, mWall, 0, 6, -7.2, 0, 0, 0, false, true);
    for (const sx of [-5.8, 0, 5.8]) addBox(g, 0.24, 10, 0.30, mFrame, sx, 5, -6.4);
    addBox(g, 18, 9.5, 0.08, mGlass, 0, 5, -6.5, 0, 0, 0, false, false);

    const rankTex = texLoader.load(`${DECAL_BASE}/ranking_screen.png`);
    rankTex.colorSpace = THREE.SRGBColorSpace;
    const mScreen = new THREE.MeshStandardMaterial({ map: rankTex, emissiveMap: rankTex, emissive: 0xffffff, emissiveIntensity: 0.72, roughness: 0.25 });
    for (const sx of [-3.4, 3.4]) {
      addBox(g, 3.4, 3.4, 0.18, mFrame, sx, 5.6, -6.2);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.1), mScreen);
      scr.position.set(sx, 5.6, -6.09);
      g.add(scr);
    }
    // Corporate office desk occupying upper third behind employer
    addBox(g, 5.4, 1.55, 1.85, mDesk, 0, 0.775, -1.65);
    const mFlor = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, emissive: 0xeaf2ff, emissiveIntensity: 1.15 });
    for (const sz of [-3.2, 1.8]) addBox(g, 6.4, 0.12, 1.1, mFlor, 0, 9.6, sz, 0, 0, 0, false, false);

    // Folded-corner envelope + 18 scuffed gold coins (coin 0 wobbles upright on edge until 29.450s!)
    const mEnv = new THREE.MeshStandardMaterial({ color: 0xe6dbc4, roughness: 0.82 });
    const envGrp = new THREE.Group();
    const envBody = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 0.48), mEnv);
    const envCorner = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.24), mEnv);
    envCorner.position.set(0.32, 0.045, 0.16); envCorner.rotation.set(0.42, 0.25, -0.35);
    envGrp.add(envBody, envCorner);
    envGrp.position.set(0.2, 0.04, 1.2);
    g.add(envGrp);
    refs.sc3Envelope = envGrp;

    const mCoin = new THREE.MeshStandardMaterial({ color: 0xecc042, emissive: 0x4a3200, emissiveIntensity: 0.30, roughness: 0.24, metalness: 0.90 });
    refs.sc3Coins = [];
    for (let i = 0; i < 18; i++) {
      const c = addCyl(g, 0.14, 0.14, 0.036, 14, mCoin, 0, 0.05, 1.0, 0, 0, 0, true, false);
      c.userData = {
        sx: i === 0 ? 0.95 : Math.sin(i * 4.3) * 2.4,
        sz: i === 0 ? 2.45 : 0.95 + Math.cos(i * 3.1) * 1.95,
        spin: 6.5 + (i % 5) * 2.4,
        delay: i === 0 ? 0.16 : (i % 6) * 0.07,
        isHeroWobble: i === 0,
      };
      refs.sc3Coins.push(c);
    }

    g.visible = false;
    scene.add(g);
    sets[3] = g;
  }

  // --- SET 4A: RAINY ALLEY & SET 4B: TINY APARTMENT (04A-C, Insert C, 05A, 12A-C, 14D) ---
  {
    const g = new THREE.Group();
    const mBrick = pbr.get('alley_brick', 3, 3, { nrm: 1.45, ao: 0.95 });
    const mAsph = pbr.get('city_asphalt', 5, 5, { nrm: 1.2, roughness: 0.30 });
    const mWood = pbr.get('noble_wood', 2, 2, { color: 0x625046, roughness: 0.82 });

    // Sub-group 4A: Rainy Alley
    const alley = new THREE.Group();
    const aFloor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(34, 44)), mAsph);
    aFloor.rotation.x = -Math.PI * 0.5;
    aFloor.receiveShadow = true;
    alley.add(aFloor);
    addBox(alley, 1.8, 14, 28, mBrick, -5.8, 7, -2);
    addBox(alley, 1.8, 14, 28, mBrick, 5.8, 7, -2);
    addBox(alley, 14, 14, 1.8, mBrick, 0, 7, -12);
    // Dark foreground wall edge for 04A opening parallax reveal (clear of sightline!)
    const nearWall = addBox(alley, 1.8, 10, 2.2, mBrick, 4.9, 5.0, 5.2);
    nearWall.userData.ignoreSightline = true;
    refs.sc4NearWall = nearWall;
    // Dark alcove patch behind capsule so cyan seam separates crisply
    const mAlcove = new THREE.MeshStandardMaterial({ color: 0x101318, roughness: 0.92 });
    addBox(alley, 6.2, 6.2, 0.4, mAlcove, 0.9, 3.1, -6.2, 0, 0, 0, false, true);
    const mDump = new THREE.MeshStandardMaterial({ color: 0x24342e, roughness: 0.72, metalness: 0.38 });
    addBox(alley, 2.4, 2.0, 3.2, mDump, -3.5, 1.0, -4.4);
    refs.sc4Rain = createDeterministicParticles(260, 0x9ec8f0, 0.10, 0.52, { x: 10, y: 12, z: 14 });
    alley.add(refs.sc4Rain);
    refs.sc4Sparks = createDeterministicParticles(30, 0x8ce4ff, 0.12, 0.85, { x: 1.4, y: 1.6, z: 1.4 });
    refs.sc4Sparks.position.set(2.4, 2.8, -1.8);
    alley.add(refs.sc4Sparks);
    // Insert C hero raindrop bead rolling across paint split!
    const mBead = new THREE.MeshStandardMaterial({ color: 0xc2ecff, emissive: 0x3290c8, emissiveIntensity: 0.55, roughness: 0.08 });
    const dropBead = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), mBead);
    dropBead.visible = false;
    dropBead.userData.ignoreSightline = true;
    alley.add(dropBead);
    refs.insertCDrop = dropBead;
    g.add(alley);
    refs.sc4Alley = alley;

    // Sub-group 4B: Tiny Apartment (sized cleanly for 4.40 x 5.60 rebuilt capsule!)
    const apt = new THREE.Group();
    const fApt = new THREE.Mesh(withAO(new THREE.PlaneGeometry(24, 24)), mWood);
    fApt.rotation.x = -Math.PI * 0.5;
    fApt.receiveShadow = true;
    apt.add(fApt);
    const mAptWall = new THREE.MeshStandardMaterial({ color: 0x3b3f4a, roughness: 0.88 });
    addBox(apt, 18, 11, 0.6, mAptWall, 0, 5.5, -6.8, 0, 0, 0, false, true);
    addBox(apt, 0.6, 11, 18, mAptWall, -7.2, 5.5, 0, 0, 0, 0, false, true);
    addBox(apt, 0.6, 11, 18, mAptWall, 7.2, 5.5, 0, 0, 0, 0, false, true);

    // Apartment window on back wall + outside street backdrop, monster shadow & fleeing hunters (Shot 12C!)
    const mWin = new THREE.MeshStandardMaterial({ color: 0x366498, emissive: 0x1a4276, emissiveIntensity: 0.95, roughness: 0.15 });
    refs.aptWindowMat = mWin;
    addBox(apt, 4.4, 3.8, 0.15, mWin, 2.2, 4.6, -6.45, 0, 0, 0, false, false);
    const mFrame = new THREE.MeshStandardMaterial({ color: 0x1c1e24, roughness: 0.6 });
    addBox(apt, 4.6, 0.18, 0.24, mFrame, 2.2, 4.6, -6.36);
    addBox(apt, 0.18, 4.0, 0.24, mFrame, 2.2, 4.6, -6.36);
    addBox(apt, 4.8, 0.24, 0.42, mFrame, 2.2, 2.68, -6.28); // crisp window sill!

    // Monster shadow descending across window pane at 103.380s + fleeing tiny hunter silhouettes at 104.700s!
    const mShadow = new THREE.MeshBasicMaterial({ color: 0x05070c, transparent: true, opacity: 0.0 });
    const winShad = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.6), mShadow);
    winShad.position.set(2.2, 6.2, -6.32);
    winShad.userData.ignoreSightline = true;
    apt.add(winShad);
    refs.sc12WindowShadow = winShad;

    const mSil = new THREE.MeshBasicMaterial({ color: 0x0c1018 });
    refs.sc12FleeSil = [];
    for (let i = 0; i < 2; i++) {
      const sil = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.62, 0.06), mSil);
      sil.position.set(0.8 + i * 1.1, 3.12, -6.30);
      sil.visible = false;
      sil.userData.ignoreSightline = true;
      apt.add(sil);
      refs.sc12FleeSil.push(sil);
    }

    // Small cramped bed edge (slides past camera in 14D push for physical travel!) + side table w/ overdue unpaid bill
    const mBed = new THREE.MeshStandardMaterial({ color: 0x2c3242, roughness: 0.86 });
    addBox(apt, 3.2, 1.15, 4.6, mBed, 5.2, 0.58, 3.8);
    addBox(apt, 2.6, 1.35, 1.5, mWood, -3.8, 0.675, -4.2);
    const billTex = texLoader.load(`${DECAL_BASE}/unpaid_bills.png`);
    billTex.colorSpace = THREE.SRGBColorSpace;
    const mBill = new THREE.MeshStandardMaterial({ map: billTex, roughness: 0.85 });
    const b1 = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.96), mBill);
    b1.rotation.set(-Math.PI * 0.5, 0, 0.22); b1.position.set(-4.1, 1.37, -4.1); apt.add(b1);
    const b2 = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.96), mBill);
    b2.rotation.set(-Math.PI * 0.5, 0, -0.40); b2.position.set(-3.3, 1.38, -4.2); apt.add(b2);
    // Foreground soft overdue bill on low crate near capsule corner (visible in 04B, 12A, 14D!)
    addBox(apt, 1.3, 0.95, 1.1, mWood, 3.2, 0.475, 3.6);
    const bFg = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.90), mBill);
    bFg.rotation.set(-Math.PI * 0.5, 0, -0.25); bFg.position.set(3.15, 0.97, 3.55); apt.add(bFg);

    const mCup = new THREE.MeshStandardMaterial({ color: 0xe8e2d8, roughness: 0.6 });
    const mCupBand = new THREE.MeshStandardMaterial({ color: 0xc83228, roughness: 0.5 });
    addCyl(apt, 0.24, 0.18, 0.42, 12, mCup, -2.9, 1.56, -3.9);
    addCyl(apt, 0.23, 0.20, 0.14, 12, mCupBand, -2.9, 1.58, -3.9);
    // Hanging bare ceiling bulb
    const mBulb = new THREE.MeshStandardMaterial({ color: 0xffe8b0, emissive: 0xffd072, emissiveIntensity: 1.4 });
    refs.aptBulbMat = mBulb;
    addCyl(apt, 0.03, 0.03, 2.4, 8, mFrame, 0, 8.6, -1.2, 0, 0, 0, false, false);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), mBulb);
    bulb.position.set(0, 7.3, -1.2);
    apt.add(bulb);

    // 14D cool cyan reflection pool spreading onto apartment floor to match opening puddle!
    const mPool14 = new THREE.MeshBasicMaterial({
      color: 0x3ec8ff, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const pool14 = new THREE.Mesh(new THREE.CircleGeometry(3.8, 32), mPool14);
    pool14.rotation.x = -Math.PI * 0.5;
    pool14.position.set(2.2, 0.02, 2.6);
    pool14.userData.ignoreSightline = true;
    apt.add(pool14);
    refs.sc14FloorGlow = mPool14;

    apt.visible = false;
    g.add(apt);
    refs.sc4Apt = apt;

    g.visible = false;
    scene.add(g);
    sets[4] = g;
  }

  // --- SET 5: OVERHEAD INK-SWIRL PORTAL (Shot 05B — Fixed Center, Zero Whiteout!) ---
  {
    const g = new THREE.Group();
    const inkMat = createInkMountainPortalMaterial();
    animatedShaders.push(inkMat);
    refs.sc5InkMat = inkMat;
    const bgPlane = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), inkMat);
    bgPlane.rotation.x = -Math.PI * 0.5;
    bgPlane.position.set(0, -0.4, 0);
    bgPlane.userData.ignoreSightline = true;
    g.add(bgPlane);
    refs.sc5Shards = createDeterministicParticles(120, 0x72dcff, 0.14, 0.80, { x: 8, y: 10, z: 8 });
    g.add(refs.sc5Shards);
    g.visible = false;
    scene.add(g);
    sets[5] = g;
  }

  // --- SET 6: NOBLE BEDROOM (Canopy Echoing Lid Angle + Live Planar Mirror Reflection!) ---
  {
    const g = new THREE.Group();
    const mWood = pbr.get('noble_wood', 4, 4, { nrm: 1.1, ao: 0.85 });
    const mSilk = pbr.get('noble_silk', 3, 3, { nrm: 0.8, ao: 0.65, roughness: 0.52 });
    const mGold = new THREE.MeshStandardMaterial({ color: 0xd4a64a, roughness: 0.28, metalness: 0.82 });
    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(26, 26)), mWood);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);
    addBox(g, 18, 11, 0.6, mWood, 0, 5.5, -5.8, 0, 0, 0, false, true);
    addBox(g, 0.6, 11, 18, mWood, -6.8, 5.5, 0, 0, 0, 0, false, true);
    // Warm sunlit lattice window (clamped emissive 1.05 so no clipping!)
    const mSunWin = new THREE.MeshStandardMaterial({ color: 0xffecc0, emissive: 0xffcc6a, emissiveIntensity: 1.05 });
    addBox(g, 0.25, 5.0, 5.2, mSunWin, 6.4, 4.9, -1.0, 0, 0, 0, false, false);
    // Window lattice bars for rich architectural shadow detail
    for (let ly = 3.2; ly <= 6.6; ly += 1.1) addBox(g, 0.34, 0.10, 5.3, mWood, 6.32, ly, -1.0);
    for (let lz = -2.8; lz <= 0.8; lz += 1.2) addBox(g, 0.34, 5.1, 0.10, mWood, 6.32, 4.9, lz);

    // Carved mahogany canopy bed + gold-accented canopy beam echoing capsule lid angle!
    addBox(g, 4.8, 1.05, 5.8, mWood, -0.4, 0.52, -1.6);
    addBox(g, 4.4, 0.55, 5.4, mSilk, -0.4, 1.25, -1.6);
    for (const px of [-2.6, 1.8]) {
      for (const pz of [-4.3, 1.1]) addCyl(g, 0.16, 0.18, 6.0, 10, mWood, px, 3.0, pz);
    }
    addBox(g, 4.8, 0.28, 5.8, mWood, -0.4, 6.0, -1.6);
    addBox(g, 4.9, 0.10, 5.9, mGold, -0.4, 5.88, -1.6);
    const mCurtain = new THREE.MeshStandardMaterial({ color: 0xf7e8c4, roughness: 0.55, transparent: true, opacity: 0.68, side: THREE.DoubleSide });
    addBox(g, 0.14, 5.2, 2.2, mCurtain, -2.6, 3.4, -3.0, 0, 0, 0.06, false, false);
    addBox(g, 0.14, 5.2, 2.2, mCurtain, 1.8, 3.4, -3.0, 0, 0, -0.06, false, false);
    addBox(g, 1.4, 1.4, 1.4, mWood, 3.8, 0.7, -3.8);
    addCyl(g, 0.26, 0.34, 0.42, 12, mGold, 3.8, 1.62, -3.8);

    // Restrained warm golden morning god rays + drifting golden dust motes
    addGodRayBeam(g, 0xffd888, 0.20, 1.4, 4.0, 12.0, 2.0, 4.6, -1.0, 0, 0, 0.78, animatedShaders);
    addGodRayBeam(g, 0xffe4a8, 0.14, 1.0, 3.2, 11.0, 2.5, 4.2, 0.6, 0, 0, 0.75, animatedShaders);
    refs.sc6Dust = createDeterministicParticles(95, 0xffe8a8, 0.085, 0.58, { x: 10, y: 7, z: 10 });
    g.add(refs.sc6Dust);

    g.visible = false;
    scene.add(g);
    sets[6] = g;
  }

  // --- SET 7: HUGE STONE NOBLE COURTYARD (Red Pillar Bars + Light Wall Behind Gary!) ---
  {
    const g = new THREE.Group();
    const mStone = pbr.get('courtyard_stone', 8, 8, { nrm: 1.25, ao: 0.9 });
    const mRed = pbr.get('red_pillar_lacquer', 1, 3, { nrm: 0.8, roughness: 0.42 });
    const mRoof = pbr.get('roof_tile', 6, 2, { nrm: 1.4, ao: 1.0 });
    const mWall = new THREE.MeshStandardMaterial({ color: 0xc8c6be, roughness: 0.82 });

    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(56, 56)), mStone);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);
    addBox(g, 34, 8.5, 2.2, mWall, 0, 4.25, -10.5);
    addBox(g, 36, 2.2, 6.2, mRoof, 0, 9.6, -9.8, 0.24, 0, 0);
    // Vermilion red courtyard pillars framing corridor (acts as prison bars!)
    for (const px of [-9.0, -4.5, 4.5, 9.0]) {
      addCyl(g, 0.50, 0.54, 8.4, 14, mRed, px, 4.2, -7.2);
      addBox(g, 1.4, 0.55, 1.4, mStone, px, 0.27, -7.2);
    }
    for (const pz of [-2.0, 4.0]) {
      addCyl(g, 0.48, 0.52, 8.4, 14, mRed, -8.5, 4.2, pz);
      addCyl(g, 0.48, 0.52, 8.4, 14, mRed, 8.5, 4.2, pz);
    }
    // Red match-cut pillar aligned on right side of 07C to carry into 08A's red warning panel!
    addCyl(g, 0.42, 0.46, 8.4, 14, mRed, 0.85, 4.2, -2.8);
    refs.sc7Leaves = createDeterministicParticles(110, 0xd47634, 0.14, 0.78, { x: 18, y: 10, z: 16 });
    g.add(refs.sc7Leaves);

    g.visible = false;
    scene.add(g);
    sets[7] = g;
  }

  // --- SET 8: MOONLIT GARDEN POND + GLITCHING RED LOCK WINDOW + SHATTER FRAGMENTS ---
  {
    const g = new THREE.Group();
    const mStone = pbr.get('courtyard_stone', 7, 7, { color: 0x7a8ca6, nrm: 1.2 });
    const mRed = pbr.get('red_pillar_lacquer', 1, 2, { color: 0x6a2832 });
    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(50, 50)), mStone);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);
    const pondMat = createWaterFlowMaterial(0x081322, 0x8eb8e8);
    animatedShaders.push(pondMat);
    refs.sc8PondMat = pondMat;
    const pond = new THREE.Mesh(new THREE.PlaneGeometry(16, 11, 28, 28), pondMat);
    pond.rotation.x = -Math.PI * 0.5;
    pond.position.set(0, 0.03, -4.5);
    pond.userData.ignoreSightline = true;
    g.add(pond);
    addBox(g, 1.0, 2.6, 1.0, mStone, -5.6, 1.3, -4.8);
    addCyl(g, 0.45, 0.48, 7.2, 12, mRed, 6.8, 3.6, -7.8);
    // Moon placed off-center LEFT so clean dark sky sits behind the right-side red warning panel!
    const mMoon = new THREE.MeshStandardMaterial({ color: 0xe6f0ff, emissive: 0xc2dafc, emissiveIntensity: 1.15 });
    const moon = new THREE.Mesh(new THREE.SphereGeometry(2.5, 24, 18), mMoon);
    moon.position.set(-5.8, 12.8, -24.0);
    g.add(moon);

    const swTex = texLoader.load(`${DECAL_BASE}/system_window_error.png`);
    swTex.colorSpace = THREE.SRGBColorSpace;
    const swMat = createGlitchWindowMaterial(swTex);
    animatedShaders.push(swMat);
    refs.sc8WindowMat = swMat;
    const swMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.88, 16, 16), swMat);
    swMesh.position.set(1.55, 3.55, 1.45);
    swMesh.userData.ignoreSightline = true;
    refs.sc8Window = swMesh;
    g.add(swMesh);

    // 16 crimson holographic glass fragments when the warning breaks up at 68.572s!
    const mFrag = new THREE.MeshStandardMaterial({
      color: 0xff3b46, emissive: 0xd81e2c, emissiveIntensity: 0.95, transparent: true, opacity: 0.86, side: THREE.DoubleSide,
    });
    refs.sc8GlassShards = [];
    for (let i = 0; i < 16; i++) {
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.28 + (i % 3) * 0.14, 0.24 + (i % 2) * 0.14), mFrag);
      sh.visible = false;
      sh.userData = {
        x0: 1.55 + ((i % 4) - 1.5) * 0.48,
        y0: 3.55 + (Math.floor(i / 4) - 1.5) * 0.36,
        z0: 1.45,
        vx: ((i % 4) - 1.5) * 1.45,
        vy: 1.6 + (i % 3) * 0.75,
        vz: (Math.sin(i * 2.3)) * 1.1,
        ignoreSightline: true,
      };
      g.add(sh);
      refs.sc8GlassShards.push(sh);
    }

    g.visible = false;
    scene.add(g);
    sets[8] = g;
  }

  // --- SET 9: TRAINING CLIFF + STONE JOINT & GRIT (Insert D) + FIERY CAVERN ---
  {
    const g = new THREE.Group();
    const mRock = pbr.get('cliff_granite', 5, 5, { nrm: 1.7, ao: 1.0 });
    addBox(g, 20, 8.0, 20, mRock, 0, -4.0, 0, 0, 0, 0, false, true);
    // Crisp dark stone joint & loose grit pebbles for Insert D · Tom's correction!
    const mJoint = new THREE.MeshStandardMaterial({ color: 0x262426, roughness: 0.96 });
    const seam = addBox(g, 14.0, 0.025, 0.09, mJoint, 0, 0.012, 1.20, 0, 0, 0, false, true);
    seam.userData.ignoreSightline = true;
    const mGrit = new THREE.MeshStandardMaterial({ color: 0x7e7872, roughness: 0.92 });
    refs.sc9Grit = [];
    for (let i = 0; i < 14; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.06), mGrit);
      p.position.set(-2.0 + i * 0.32, 0.02, 1.18 + Math.sin(i * 3.1) * 0.35);
      p.rotation.set(i, i * 0.7, 0);
      p.userData.ignoreSightline = true;
      g.add(p);
      refs.sc9Grit.push(p);
    }

    // Twisted pine & sunrise clouds
    const mBark = new THREE.MeshStandardMaterial({ color: 0x3e2a1e, roughness: 0.92 });
    const mPine = new THREE.MeshStandardMaterial({ color: 0x1e3c2a, roughness: 0.85 });
    addCyl(g, 0.28, 0.46, 5.4, 10, mBark, -5.6, 2.5, -2.4, 0.14, 0, -0.34);
    addBox(g, 3.8, 1.1, 2.6, mPine, -4.6, 5.2, -2.2, 0, 0.2, -0.14);
    addBox(g, 3.0, 0.95, 2.2, mPine, -6.2, 6.2, -2.6, 0, -0.3, 0.1);
    const mCloud = new THREE.MeshStandardMaterial({ color: 0xffd2b4, emissive: 0x482216, emissiveIntensity: 0.38, roughness: 0.95 });
    for (let i = 0; i < 8; i++) {
      addBox(g, 12 + (i % 3) * 4, 2.2, 9, mCloud, -14 + i * 4.5, -4.6 + (i % 2) * 1.1, -14 - (i % 3) * 3, 0, 0.3 * i, 0, false, false);
    }

    // Fiery cavern rock arch & glowing magma fissures (09C & 09D)
    const caveArch = new THREE.Group();
    addBox(caveArch, 6, 13, 14, mRock, -8.5, 6.5, -2);
    addBox(caveArch, 6, 13, 14, mRock, 8.5, 6.5, -2);
    addBox(caveArch, 22, 4, 14, mRock, 0, 11.8, -2);
    const mMagma = new THREE.MeshStandardMaterial({ color: 0xff5a10, emissive: 0xff4204, emissiveIntensity: 1.55 });
    addBox(caveArch, 0.42, 7.2, 0.45, mMagma, -5.4, 3.6, -5.4, 0, 0, 0.14, false, false);
    addBox(caveArch, 0.42, 6.2, 0.45, mMagma, 5.2, 3.2, -5.6, 0, 0, -0.18, false, false);
    caveArch.visible = false;
    g.add(caveArch);
    refs.sc9FireCave = caveArch;

    addGodRayBeam(g, 0xffaa62, 0.18, 1.6, 4.8, 16.0, 2.0, 6.8, -6.0, 0.35, 0, -0.22, animatedShaders);
    refs.sc9Embers = createDeterministicParticles(120, 0xff7a22, 0.12, 0.85, { x: 14, y: 10, z: 12 });
    g.add(refs.sc9Embers);

    // 18 staggered flying granite fragments + impact dust puffs (lagging contact by 2 frames per direction.md!)
    refs.sc9RockShards = [];
    for (let i = 0; i < 18; i++) {
      const s = addBox(g, 0.30 + (i % 3) * 0.14, 0.26, 0.24, mRock, 0, 1.5, -1.6, i, i * 0.7, 0);
      s.visible = false;
      s.userData = {
        vx: ((i % 2 ? 1 : -1) * (2.2 + (i % 5) * 1.35)),
        vy: 3.8 + (i % 4) * 1.6,
        vz: (Math.sin(i * 2.1)) * 2.8,
        delay: (i % 4) * 0.035,
      };
      refs.sc9RockShards.push(s);
    }
    const mDust = new THREE.MeshStandardMaterial({ color: 0xc8b8a8, roughness: 0.96, transparent: true, opacity: 0.55 });
    refs.sc9DustPuffs = [];
    for (let i = 0; i < 10; i++) {
      const dp = new THREE.Mesh(new THREE.SphereGeometry(0.28 + (i % 3) * 0.12, 8, 6), mDust.clone());
      dp.visible = false;
      dp.userData = { vx: Math.cos(i * 0.75) * 2.4, vy: 1.4 + (i % 3) * 0.6, vz: Math.sin(i * 0.75) * 2.0, ignoreSightline: true };
      g.add(dp);
      refs.sc9DustPuffs.push(dp);
    }

    g.visible = false;
    scene.add(g);
    sets[9] = g;
  }

  // --- SET 10 & 11: BROKEN ESTATE GATES (3 Clean Lanes, Fire Strictly at Edges!) ---
  {
    const g = new THREE.Group();
    const mStone = pbr.get('courtyard_stone', 9, 9, { color: 0x8a7870, nrm: 1.35 });
    const mWood = pbr.get('noble_wood', 2, 2, { color: 0x4e3022 });
    const mRoof = pbr.get('roof_tile', 5, 2, { nrm: 1.3 });
    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(66, 66)), mStone);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);
    for (const sx of [-7.6, 7.6]) {
      addBox(g, 5.2, 10.5, 4.6, mStone, sx, 5.25, -9.5);
      addBox(g, 6.4, 1.8, 5.8, mRoof, sx, 11.2, -9.5, 0.14, 0, 0);
    }
    addBox(g, 3.6, 5.2, 0.45, mWood, -4.6, 2.3, -8.2, 0.18, 0.42, -0.25);
    addBox(g, 2.6, 1.4, 3.4, mWood, 6.4, 0.7, -5.2, 0.15, -0.4, 0.28);
    // Fires strictly at outer edges so the center behind the steel blade stays dark & legible!
    const bFireMat = createFlameAuraMaterial(0xffde7a, 0xff3b06);
    animatedShaders.push(bFireMat);
    for (const [fx, fz, sc] of [[6.4, -5.2, 1.25], [-6.8, -4.2, 1.10], [5.8, -11.5, 1.45], [-5.8, -11.5, 1.35]]) {
      const fm = new THREE.Mesh(new THREE.CylinderGeometry(0.36 * sc, 1.15 * sc, 3.2 * sc, 14, 6, true), bFireMat);
      fm.position.set(fx, 1.6 * sc, fz);
      fm.userData.ignoreSightline = true;
      g.add(fm);
    }
    // Single hero arrow + background arrows for 10A (85.836s) & 10B (86.986s)
    const mArr = new THREE.MeshStandardMaterial({ color: 0x322218, roughness: 0.7 });
    const mFletch = new THREE.MeshStandardMaterial({ color: 0xd8d2c6, roughness: 0.8 });
    const makeArrow = () => {
      const ag = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.4, 6), mArr);
      shaft.rotation.x = Math.PI * 0.5;
      const fl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.42), mFletch);
      fl.position.z = -1.0;
      ag.add(shaft, fl);
      ag.userData.ignoreSightline = true;
      return ag;
    };
    refs.sc10HeroArrow = makeArrow();
    refs.sc10HeroArrow.visible = false;
    g.add(refs.sc10HeroArrow);

    refs.sc10Arrows = [];
    for (let i = 0; i < 8; i++) {
      const a = makeArrow();
      a.userData = { x0: (i - 3.5) * 2.2, y0: 5.4 + (i % 3) * 1.1, z0: -18 - (i % 4) * 3.0, ignoreSightline: true };
      g.add(a);
      refs.sc10Arrows.push(a);
    }
    // Crisp thin metallic shock ring (NOT a fat goofy yellow halo!)
    const mShock = new THREE.MeshBasicMaterial({ color: 0xe6f2ff, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const shock = new THREE.Mesh(new THREE.RingGeometry(1.12, 1.24, 42), mShock);
    shock.position.set(0.25, 3.15, 0.20);
    shock.rotation.y = Math.PI * 0.5;
    shock.userData.ignoreSightline = true;
    refs.sc11Shock = shock;
    g.add(shock);

    refs.sc10Ash = createDeterministicParticles(140, 0xff9a52, 0.13, 0.72, { x: 22, y: 12, z: 22 });
    g.add(refs.sc10Ash);

    g.visible = false;
    scene.add(g);
    sets[10] = g;
    sets[11] = g;
  }

  // --- SET 13 & 14: SHATTERED CITY AVENUE (White Road Stripe Continuity + Sunset Rays!) ---
  {
    const g = new THREE.Group();
    const mAsph = pbr.get('city_asphalt', 9, 9, { nrm: 1.45, ao: 0.95 });
    const mBrick = pbr.get('alley_brick', 4, 6, { color: 0x5c6676, nrm: 1.2 });
    const mGlassB = new THREE.MeshStandardMaterial({ color: 0x22344a, roughness: 0.25, metalness: 0.6 });
    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(70, 70)), mAsph);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);

    // Continuity painted white road stripe reused identically across Insert E, 13A, 13B, 13D, 14A!
    const stripeTex = texLoader.load(`${DECAL_BASE}/road_stripe.png`);
    stripeTex.colorSpace = THREE.SRGBColorSpace;
    stripeTex.wrapS = THREE.ClampToEdgeWrapping;
    stripeTex.wrapT = THREE.RepeatWrapping;
    stripeTex.repeat.set(1, 10);
    const mStripe = new THREE.MeshStandardMaterial({ map: stripeTex, transparent: true, roughness: 0.78, depthWrite: false });
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 42.0), mStripe);
    stripe.rotation.x = -Math.PI * 0.5;
    stripe.position.set(1.45, 0.018, -2.0); // Monster's right foot plants right across this stripe!
    stripe.userData.ignoreSightline = true;
    g.add(stripe);
    refs.sc13RoadStripe = stripe;

    for (const sx of [-11.5, 11.5]) {
      addBox(g, 7.5, 22, 12, mBrick, sx, 11, -12);
      addBox(g, 7.5, 18, 12, mGlassB, sx, 9, 2);
    }
    // Restrained crimson dungeon breach far back (NO blinding white circle behind Gary's head!)
    const gMat2 = createDungeonGateMaterial(0xd83c20, 0x4e0c14);
    gMat2.uniforms.uIntensity.value = 0.56;
    animatedShaders.push(gMat2);
    const breach = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 12.0, 24, 24), gMat2);
    breach.position.set(0, 6.2, -19.5);
    breach.userData.ignoreSightline = true;
    refs.sc13Breach = breach;
    g.add(breach);

    // Crisp ground shockwave ring (expands cleanly past cars and vanishes at 117.420s!)
    const mShock13 = new THREE.MeshBasicMaterial({ color: 0xff8828, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const shock13 = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.55, 44), mShock13);
    shock13.rotation.x = -Math.PI * 0.5;
    shock13.position.set(0, 0.16, -4.6);
    shock13.userData.ignoreSightline = true;
    refs.sc13Shock = shock13;
    g.add(shock13);

    // Concrete debris slabs & gravel (staggered bounce & rest — never returns to earlier position!)
    refs.sc13Debris = [];
    const mCon = pbr.get('cliff_granite', 1, 1, { color: 0x5c6068 });
    for (let i = 0; i < 18; i++) {
      const db = addBox(g, 0.45 + (i % 3) * 0.22, 0.28, 0.45, mCon, (i - 9) * 0.6, 0.22, -4.5, i, i * 0.5, 0);
      db.userData = {
        x0: (i % 2 === 0 ? -1 : 1) * (2.6 + (i % 5) * 0.85),
        z0: -5.2 + Math.cos(i * 2.3) * 2.4,
        vx: (i % 2 === 0 ? -1 : 1) * (3.2 + (i % 4) * 1.4),
        vy: 4.4 + (i % 5) * 1.6,
        vz: -3.5 + Math.cos(i * 2.9) * 2.8,
        restT: 0.95 + (i % 5) * 0.12,
      };
      refs.sc13Debris.push(db);
    }

    // Single falling gravel grain for Insert F (126.700s!)
    const fGrain = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.06), mCon);
    fGrain.visible = false;
    fGrain.userData.ignoreSightline = true;
    g.add(fGrain);
    refs.insertFGrain = fGrain;

    // Subtle hand shadow plane projected over the crystal in Insert F (126.833–127.200s!)
    const mHandShad = new THREE.MeshBasicMaterial({ color: 0x0a080c, transparent: true, opacity: 0.0, depthWrite: false });
    const handShad = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.4), mHandShad);
    handShad.rotation.x = -Math.PI * 0.5;
    handShad.position.set(0.35, 0.04, 1.4);
    handShad.userData.ignoreSightline = true;
    g.add(handShad);
    refs.insertFShadow = handShad;

    // Golden sunset backlight volumetric god rays for Scene 14 Payback
    const sc14Rays = new THREE.Group();
    addGodRayBeam(sc14Rays, 0xffbe58, 0.22, 2.0, 6.0, 18.0, 0, 7.2, -7.8, 0.45, 0, 0, animatedShaders);
    addGodRayBeam(sc14Rays, 0xffd67a, 0.15, 1.3, 4.0, 15.0, -2.5, 6.6, -6.8, 0.42, 0, 0.16, animatedShaders);
    addGodRayBeam(sc14Rays, 0xffd67a, 0.15, 1.3, 4.0, 15.0, 2.5, 6.6, -6.8, 0.42, 0, -0.16, animatedShaders);
    sc14Rays.visible = false;
    g.add(sc14Rays);
    refs.sc14Rays = sc14Rays;

    refs.sc13Ash = createDeterministicParticles(140, 0xffaa44, 0.13, 0.72, { x: 20, y: 12, z: 22 });
    g.add(refs.sc13Ash);

    g.visible = false;
    scene.add(g);
    sets[13] = g;
    sets[14] = g;
  }

  return { sets, animatedShaders, refs };
}
