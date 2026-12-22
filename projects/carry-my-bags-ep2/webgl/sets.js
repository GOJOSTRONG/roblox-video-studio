// ============================================================================
// Episode 2 PBR Sets — C-Rank Gate Plaza, 76x76 Shattered Obsidian Colosseum
// (3D Aerial Drone View + Red Gate Vortex + Molten Fissures + Impact Pillar),
// and Quiet Dark Real-World Bedroom + Hybrid v5 Anime Power VFX!
// ============================================================================
import * as THREE from 'three';
import {
  createSystemWindowMaterial,
  createPlumSwordArcMaterial,
  createGodRayMaterial,
} from './shaders.js';
import {
  createPowerAuraVFX,
  createDimensionalPortalVFX,
  createGlowSprite,
} from '/assets/vfx/anime_power_vfx.js';

const PBR_BASE = '/projects/carry-my-bags-ep2/assets/textures/pbr';
const DECAL_BASE = '/projects/carry-my-bags-ep2/assets/textures/decals';

export class PBRMaterialLibrary {
  constructor(texLoader) {
    this.loader = texLoader;
    this.cache = new Map();
  }
  get(name, repX = 4, repY = 4, extra = {}) {
    const key = `${name}_${repX}_${repY}_${JSON.stringify(extra)}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const loadTex = (suffix, isColor) => {
      const t = this.loader.load(`${PBR_BASE}/${name}_${suffix}.png`);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repX, repY);
      if (isColor) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const mat = new THREE.MeshStandardMaterial({
      map: loadTex('col', true),
      normalMap: loadTex('nrm', false),
      normalScale: new THREE.Vector2(extra.nrm || 1.25, extra.nrm || 1.25),
      roughnessMap: loadTex('rgh', false),
      roughness: extra.roughness !== undefined ? extra.roughness : 0.90,
      metalness: extra.metalness !== undefined ? extra.metalness : 0.08,
      aoMap: loadTex('ao', false),
      aoMapIntensity: extra.ao !== undefined ? extra.ao : 0.85,
      color: extra.color !== undefined ? extra.color : 0xffffff,
      emissive: extra.emissive !== undefined ? extra.emissive : 0x000000,
      emissiveIntensity: extra.emissiveIntensity !== undefined ? extra.emissiveIntensity : 0.0,
    });
    this.cache.set(key, mat);
    return mat;
  }
}

function withAO(geo) {
  if (!geo.attributes.uv2 && geo.attributes.uv) geo.setAttribute('uv2', geo.attributes.uv);
  return geo;
}

function addBox(parent, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0, cast = true, recv = true) {
  const m = new THREE.Mesh(withAO(new THREE.BoxGeometry(w, h, d)), mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = cast; m.receiveShadow = recv;
  parent.add(m);
  return m;
}

function addCyl(parent, rt, rb, h, segs, mat, x, y, z, rx = 0, ry = 0, rz = 0, cast = true, recv = true) {
  const m = new THREE.Mesh(withAO(new THREE.CylinderGeometry(rt, rb, h, segs)), mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = cast; m.receiveShadow = recv;
  parent.add(m);
  return m;
}

function addGodRayBeam(parent, colorHex, opacity, rTop, rBot, h, x, y, z, rx, ry, rz, shaders) {
  const mat = createGodRayMaterial(colorHex, opacity);
  shaders.push(mat);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 16, 1, true), mat);
  mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz);
  mesh.userData.ignoreSightline = true;
  parent.add(mesh);
  return mesh;
}

export function createDeterministicParticles(count, colorHex, size, opacity, area, seedBase = 23) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const f = (k) => {
      const s = Math.sin((i + seedBase) * 127.1 + k * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
    seeds[i * 4 + 0] = f(1); seeds[i * 4 + 1] = f(2); seeds[i * 4 + 2] = f(3); seeds[i * 4 + 3] = f(4);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: colorHex, size, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.userData = { seeds, area, count, ignoreSightline: true };
  pts.frustumCulled = false;
  return pts;
}

export function updateParticles(pts, t, mode = 'embers') {
  if (!pts || !pts.visible) return;
  const { seeds, area, count } = pts.userData;
  const arr = pts.geometry.attributes.position.array;
  for (let i = 0; i < count; i++) {
    const s0 = seeds[i * 4], s1 = seeds[i * 4 + 1], s2 = seeds[i * 4 + 2], s3 = seeds[i * 4 + 3];
    let x, y, z;
    if (mode === 'embers' || mode === 'sparks') {
      const rise = (s1 + t * (0.36 + s3 * 0.48)) % 1;
      y = rise * area.y;
      x = (s0 - 0.5) * area.x + Math.sin(t * 3.4 + s3 * 20) * 0.55;
      z = (s2 - 0.5) * area.z + Math.cos(t * 2.8 + s0 * 18) * 0.55;
    } else if (mode === 'petals') {
      const fall = (s1 - t * (0.18 + s3 * 0.14)) % 1;
      y = (fall < 0 ? fall + 1 : fall) * area.y;
      x = ((s0 + t * 0.22 + Math.sin(t * 2.5 + s2 * 14) * 0.16) % 1 + 1) % 1 * area.x - area.x * 0.5;
      z = (s2 - 0.5) * area.z + Math.cos(t * 1.9 + s0 * 10) * 0.9;
    } else {
      y = ((s1 + Math.sin(t * 0.5 + s3 * 12) * 0.08) % 1 + 1) % 1 * area.y;
      x = (s0 - 0.5) * area.x + Math.sin(t * 0.4 + s2 * 10) * 0.45;
      z = (s2 - 0.5) * area.z + Math.cos(t * 0.4 + s0 * 10) * 0.45;
    }
    arr[i * 3] = x; arr[i * 3 + 1] = y; arr[i * 3 + 2] = z;
  }
  pts.geometry.attributes.position.needsUpdate = true;
}

export function buildAllSets(scene, texLoader) {
  const pbr = new PBRMaterialLibrary(texLoader);
  const sets = {};
  const shaders = [];
  const vfxUpdaters = [];
  const refs = {};

  const loadDecal = (name) => {
    const t = texLoader.load(`${DECAL_BASE}/${name}`);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const markIgnore = (obj) => {
    obj.traverse((c) => { c.userData.ignoreSightline = true; });
    return obj;
  };
  // CRITICAL: Only update v5 VFX when group.visible is true so hidden portals/auras NEVER leak across scenes!
  const pushVFX = (vfxObj) => {
    markIgnore(vfxObj.group);
    vfxUpdaters.push((t) => {
      if (vfxObj.group.visible) vfxObj.update(t, 1.0);
    });
    return vfxObj;
  };

  // ==========================================================================
  // SET 1: C-Rank Hunter Gate Plaza (Scene 01)
  // ==========================================================================
  {
    const g = new THREE.Group(); g.visible = false; scene.add(g); sets[1] = g;
    const mFloor = pbr.get('wet_asphalt', 7, 7, { roughness: 0.44, nrm: 1.4 });
    const mWall = pbr.get('dungeon_stone', 5, 3, { roughness: 0.88, nrm: 1.5 });
    const mSteel = pbr.get('dark_steel', 2, 2, { roughness: 0.40, metalness: 0.72 });

    const fl = new THREE.Mesh(withAO(new THREE.PlaneGeometry(54, 54)), mFloor);
    fl.rotation.x = -Math.PI * 0.5; fl.receiveShadow = true; g.add(fl);

    addBox(g, 28, 16, 2.2, mWall, 0, 8, -12.5, 0, 0, 0, false, true);
    addBox(g, 3.6, 12.2, 3.6, mWall, -6.2, 6.1, -8.5);
    addBox(g, 3.6, 12.2, 3.6, mWall,  6.2, 6.1, -8.5);
    addBox(g, 16.5, 2.8, 3.8, mWall, 0, 11.4, -8.5);
    // Raid staging caution stanchions
    for (const sx of [-8.5, 8.5]) {
      addCyl(g, 0.20, 0.24, 3.4, 8, mSteel, sx, 1.7, -3.5);
      addBox(g, 0.55, 0.55, 0.55, new THREE.MeshStandardMaterial({ color: 0x32b8ff, emissive: 0x1ea8ff, emissiveIntensity: 1.4 }), sx, 3.55, -3.5, 0, 0, 0, false, false);
    }

    // Glowing Blue C-Rank Dimensional Portal positioned cleanly INSIDE the stone archway!
    const blueGate = pushVFX(createDimensionalPortalVFX({
      preset: 'cyan', radius: 4.3,
    }));
    blueGate.group.position.set(0, 5.0, -7.8);
    g.add(blueGate.group);
    refs.sc1BlueGate = blueGate;

    // Floating C-Rank Safe Blue Scanner Hologram!
    const cMat = createSystemWindowMaterial(loadDecal('c_rank_board.png'), 0x36c2ff); shaders.push(cMat);
    const cPanel = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.4), cMat);
    cPanel.position.set(2.4, 3.7, 1.4); cPanel.rotation.y = -0.32; cPanel.userData.ignoreSightline = true;
    g.add(cPanel);
    refs.sc1CRankPanel = cPanel; refs.sc1CRankMat = cMat;

    refs.sc1Motes = createDeterministicParticles(70, 0x62d6ff, 0.16, 0.72, { x: 24, y: 12, z: 24 }, 11);
    g.add(refs.sc1Motes);
  }

  // ==========================================================================
  // SET 2: SHATTERED OBSIDIAN COLOSSEUM — A-RANK RED GATE ARENA (Sc 02-10, 13-16)
  // ==========================================================================
  {
    const g = new THREE.Group(); g.visible = false; scene.add(g); sets[2] = g;
    const mFloor = pbr.get('obsidian_colosseum', 14, 14, { roughness: 0.78, nrm: 1.65 });
    const mMagma = pbr.get('magma_basalt', 10, 10, { roughness: 0.72, nrm: 1.80, emissive: 0x320a04, emissiveIntensity: 0.65 });
    const mCrater = pbr.get('cracked_arena', 1, 1, { roughness: 0.88, nrm: 1.95 });
    const mPillar = pbr.get('stone_pillar', 2, 4, { roughness: 0.86, nrm: 1.70 });
    const mWall = pbr.get('obsidian_colosseum', 10, 4, { roughness: 0.90, nrm: 1.55 });
    const mLava = new THREE.MeshBasicMaterial({ color: 0xff5a18, transparent: true, opacity: 0.88 });

    // Outer volcanic magma colosseum basin (88x88 so 3D Aerial Drone View sees zero edge voids!)
    const outerFloor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(92, 92)), mMagma);
    outerFloor.rotation.x = -Math.PI * 0.5; outerFloor.position.y = -0.18; outerFloor.receiveShadow = true; g.add(outerFloor);

    // Central grand circular obsidian arena dais (radius 28, y=0.000 exact!)
    const mainArena = new THREE.Mesh(withAO(new THREE.CylinderGeometry(28.5, 29.8, 0.36, 36)), mFloor);
    mainArena.position.set(0, -0.18, 0); mainArena.receiveShadow = true; g.add(mainArena);

    // Glowing magma fissure ring hugging the colosseum perimeter!
    const lavaRing = new THREE.Mesh(new THREE.RingGeometry(29.2, 31.4, 48), mLava);
    lavaRing.rotation.x = -Math.PI * 0.5; lavaRing.position.y = -0.14; lavaRing.userData.ignoreSightline = true; g.add(lavaRing);
    refs.lavaRingMat = mLava;

    // Central battle impact crater decal (becomes visible after Goblin King's Sc 05 cleaver slam!)
    const crater = new THREE.Mesh(withAO(new THREE.CircleGeometry(6.8, 24)), mCrater);
    crater.rotation.x = -Math.PI * 0.5; crater.position.set(0, 0.03, 1.5); crater.visible = false; crater.receiveShadow = true;
    g.add(crater); refs.impactCrater = crater;

    // Grand Circular Colosseum Tiered Walls & 14 Towering Broken Fluted Pillars!
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const r = 26.8;
      const px = Math.sin(ang) * r, pz = Math.cos(ang) * r;
      // Leave clean gate clearance at back (+Z near ang=0)
      if (Math.abs(px) < 6.8 && pz > 18) continue;
      const ph = i % 3 === 0 ? 14.5 : (i % 2 === 0 ? 22.0 : 18.5);
      addCyl(g, 1.35, 1.55, ph, 12, mPillar, px, ph * 0.5, pz, 0, ang, (i % 5 === 0 ? 0.06 : 0));
      addBox(g, 3.8, 1.4, 3.8, mWall, px, 0.7, pz, 0, ang, 0);
      // Outer colossal stadium wall ring behind pillars
      const wx = Math.sin(ang) * 35.5, wz = Math.cos(ang) * 35.5;
      addBox(g, 16.5, 24.0, 3.2, mWall, wx, 12.0, wz, 0, ang, 0, false, true);
    }

    // Scattered outer basalt boulders (strictly outside central combat corridor radius > 12 so zero camera occlusion!)
    const rubbles = [
      [-15.5, 1.2, -10.5, 3.2, 2.4, 2.8], [16.2, 1.4, -9.8, 3.6, 2.8, 3.0],
      [-17.0, 1.0,  6.5, 2.8, 2.0, 2.6], [16.8, 1.3,  8.0, 3.4, 2.6, 2.8],
      [-12.5, 0.9, -18.5, 3.8, 1.8, 3.2], [13.5, 1.1, -17.5, 4.0, 2.2, 3.0],
    ];
    for (const [rx, ry, rz, rw, rh, rd] of rubbles) {
      addBox(g, rw, rh, rd, mPillar, rx, ry, rz, 0.14, rx * 0.2, -0.10);
    }

    // Hero Impact Pillar (where Briggs gets slammed hard in Sc 09!)
    const impPil = addCyl(g, 1.42, 1.58, 15.0, 12, mPillar, -10.8, 7.5, 10.6);
    impPil.name = 'ImpactPillar';
    refs.impactPillar = impPil;

    // Sealed Red Gate Stone Archway + Giant Swirling Crimson Vortex at +Z=+23.5 (exit sealed!)
    addBox(g, 3.4, 13.0, 3.4, mWall, -6.4, 6.5, 23.5);
    addBox(g, 3.4, 13.0, 3.4, mWall,  6.4, 6.5, 23.5);
    addBox(g, 16.4, 2.8, 3.8, mWall, 0, 12.8, 23.5);
    const redGate = pushVFX(createDimensionalPortalVFX({
      preset: 'crimson', radius: 4.8,
    }));
    redGate.group.position.set(0, 5.4, 22.8);
    redGate.group.rotation.y = Math.PI;
    g.add(redGate.group);
    refs.redGatePortal = redGate;

    // Holographic A-Rank Red Gate Override Warning Panel (Sc 02!)
    const rgMat = createSystemWindowMaterial(loadDecal('red_gate_override.png')); shaders.push(rgMat);
    const rgPanel = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.55), rgMat);
    rgPanel.position.set(1.5, 3.6, 12.2); rgPanel.visible = false; rgPanel.userData.ignoreSightline = true;
    g.add(rgPanel);
    refs.redGatePanel = rgPanel; refs.redGateMat = rgMat;

    // v5 ANIME POWER AURAS (Goblin King crimson-magma rage aura + Gary Mount Hua cyan-gold aura!)
    const gkAura = pushVFX(createPowerAuraVFX({ preset: 'crimson', radius: 4.4, flameHeight: 9.2, streakCount: 28 }));
    gkAura.group.visible = false; g.add(gkAura.group); refs.goblinAura = gkAura;

    const garyAura = pushVFX(createPowerAuraVFX({ preset: 'cyan', radius: 1.75, flameHeight: 4.6, streakCount: 22 }));
    garyAura.group.visible = false; g.add(garyAura.group); refs.garyAura = garyAura;

    const briggsAura = pushVFX(createPowerAuraVFX({ preset: 'gold', radius: 1.25, flameHeight: 2.15, streakCount: 10 }));
    briggsAura.group.visible = false; g.add(briggsAura.group); refs.briggsAura = briggsAura;

    // Glowing Combat Slash Arcs (Briggs gold saber arc + Gary Mount Hua plum-cyan arc!)
    const bArcMat = createPlumSwordArcMaterial(0xffd252, 0xffffff); shaders.push(bArcMat);
    const bArc = new THREE.Mesh(new THREE.RingGeometry(1.5, 3.4, 24, 1, 0, Math.PI * 1.15), bArcMat);
    bArc.visible = false; bArc.userData.ignoreSightline = true; g.add(bArc);
    refs.briggsArc = bArc; refs.briggsArcMat = bArcMat;

    const gArcMat = createPlumSwordArcMaterial(0x52e4ff, 0xff7aa8); shaders.push(gArcMat);
    const gArc = new THREE.Mesh(new THREE.RingGeometry(2.0, 5.0, 28, 1, 0, Math.PI * 1.25), gArcMat);
    gArc.visible = false; gArc.userData.ignoreSightline = true; g.add(gArc);
    refs.garyArc = gArc; refs.garyArcMat = gArcMat;

    // Expanding Radial Shockwave Ring & Bright Steel Spark Halo!
    const shockMat = new THREE.MeshBasicMaterial({ color: 0xffe4a0, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const shock = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.9, 36), shockMat);
    shock.rotation.x = -Math.PI * 0.5; shock.position.set(0, 0.35, 0); shock.userData.ignoreSightline = true; g.add(shock);
    refs.shockRing = shock; refs.shockMat = shockMat;

    const sparkHalo = createGlowSprite('#ffd864', 5.2, 0.0); sparkHalo.userData.ignoreSightline = true; g.add(sparkHalo);
    refs.sparkHalo = sparkHalo;

    // Flying Basalt Rock Debris Shards (for cleaver slams, pillar impact, and final boss detonation!)
    const mRock = pbr.get('stone_pillar', 1, 1);
    const shards = [];
    for (let i = 0; i < 16; i++) {
      const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 + (i % 4) * 0.14, 0), mRock);
      sh.visible = false; sh.userData = { ang: i * 2.39996, spd: 5.5 + (i % 5) * 2.2, vy: 5.2 + (i % 4) * 1.8, ignoreSightline: true };
      g.add(sh); shards.push(sh);
    }
    refs.arenaShards = shards;

    // Volumetric Golden Sunrise God-Rays (Scene 16 victory payoff!)
    const dawnGrp = new THREE.Group(); dawnGrp.visible = false; g.add(dawnGrp);
    addGodRayBeam(dawnGrp, 0xffe4a0, 0.24, 2.2, 6.2, 26, -3.5, 11.5, 10.5, 0.22, 0, -0.18, shaders);
    addGodRayBeam(dawnGrp, 0xffd078, 0.20, 2.6, 7.2, 28,  4.2, 12.0,  8.0, 0.18, 0,  0.16, shaders);
    refs.dawnRays = dawnGrp;

    // Flaming Archer Arrows flying across arena in Sc 04!
    const arrowMat = new THREE.MeshBasicMaterial({ color: 0xffa438 });
    const arrows = [];
    for (let i = 0; i < 8; i++) {
      const ar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.9, 6), arrowMat);
      ar.rotation.x = Math.PI * 0.5; ar.visible = false; ar.userData = { idx: i, ignoreSightline: true };
      g.add(ar); arrows.push(ar);
    }
    refs.fireArrows = arrows;

    refs.arenaEmbers = createDeterministicParticles(120, 0xff8032, 0.22, 0.85, { x: 52, y: 20, z: 52 }, 37);
    g.add(refs.arenaEmbers);
    refs.plumPetals = createDeterministicParticles(70, 0xffa6c8, 0.22, 0.85, { x: 32, y: 14, z: 32 }, 61);
    refs.plumPetals.visible = false; g.add(refs.plumPetals);
  }

  // ==========================================================================
  // SET 3: QUIET DARK REAL-WORLD BEDROOM (Scenes 11 & 12 — Calm 2:00 Contrast!)
  // ==========================================================================
  {
    const g = new THREE.Group(); g.visible = false; scene.add(g); sets[3] = g;
    const mWood = pbr.get('apt_wood', 4, 4, { roughness: 0.72 });
    const mPlast = pbr.get('apt_plaster', 3, 2, { roughness: 0.90 });

    const fl = new THREE.Mesh(withAO(new THREE.PlaneGeometry(18, 18)), mWood);
    fl.rotation.x = -Math.PI * 0.5; fl.receiveShadow = true; g.add(fl);
    addBox(g, 18, 10, 0.5, mPlast, 0, 5, -6.2, 0, 0, 0, false, true);
    addBox(g, 0.5, 10, 18, mPlast, -7.2, 5, 0, 0, 0, 0, false, true);
    addBox(g, 0.5, 10, 18, mPlast,  7.2, 5, 0, 0, 0, 0, false, true);
    // Tall Night Window (calm moonlight in Sc 11 -> strobing crimson A-Rank breach beacon in Sc 12!)
    const winMat = new THREE.MeshStandardMaterial({ color: 0x162d52, emissive: 0x1e447c, emissiveIntensity: 0.85, roughness: 0.16 });
    addBox(g, 4.6, 4.4, 0.16, winMat, 2.2, 4.4, -5.85, 0, 0, 0, false, false);
    const mFrame = new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.7 });
    addBox(g, 4.8, 0.16, 0.24, mFrame, 2.2, 4.4, -5.78, 0, 0, 0, false, false);
    addBox(g, 0.16, 4.6, 0.24, mFrame, 2.2, 4.4, -5.78, 0, 0, 0, false, false);
    refs.aptWindowMat = winMat;

    // Translucent Real-World Mount Hua System Panel (Sc 11 quiet awakening!)
    const sysMat = createSystemWindowMaterial(loadDecal('system_realworld_sync.png'), 0x38dcff); shaders.push(sysMat);
    const sysPanel = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.25), sysMat);
    sysPanel.position.set(-1.35, 3.65, 1.55); sysPanel.rotation.y = 0.26; sysPanel.visible = false; sysPanel.userData.ignoreSightline = true;
    g.add(sysPanel);
    refs.sc11SysPanel = sysPanel; refs.sc11SysMat = sysMat;

    refs.aptDust = createDeterministicParticles(45, 0xa8d4ff, 0.10, 0.45, { x: 12, y: 7, z: 12 }, 89);
    g.add(refs.aptDust);
  }

  return { sets, shaders, vfxUpdaters, refs };
}
