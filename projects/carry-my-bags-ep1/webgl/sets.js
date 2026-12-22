// ============================================================================
// Episode 1 PBR Sets, GPU Instanced 1,000-vs-200 Armies & Hybrid v5 Anime VFX
// ============================================================================
import * as THREE from 'three';
import {
  createWaterFlowMaterial,
  createInkMountainTunnelMaterial,
  createSystemWindowMaterial,
  createPlumSwordArcMaterial,
  createGodRayMaterial,
} from './shaders.js';
import {
  createPowerAuraVFX,
  createDimensionalPortalVFX,
  createGlowSprite,
} from '/assets/vfx/anime_power_vfx.js';

const PBR_BASE = '/projects/carry-my-bags-ep1/assets/textures/pbr';
const DECAL_BASE = '/projects/carry-my-bags-ep1/assets/textures/decals';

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
      roughness: extra.roughness !== undefined ? extra.roughness : 0.92,
      metalness: extra.metalness !== undefined ? extra.metalness : 0.06,
      aoMap: loadTex('ao', false),
      aoMapIntensity: extra.ao !== undefined ? extra.ao : 0.85,
      color: extra.color !== undefined ? extra.color : 0xffffff,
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

function addPlumTree(parent, mBark, mPetal, x, z, scale = 1.0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z); g.scale.setScalar(scale);
  addCyl(g, 0.24, 0.42, 4.4, 8, mBark, 0, 2.2, 0, 0.08, 0, 0.10);
  addCyl(g, 0.14, 0.24, 3.0, 7, mBark, 0.9, 4.4, 0.2, 0.15, 0, -0.68);
  addCyl(g, 0.14, 0.22, 2.8, 7, mBark, -0.8, 4.2, -0.2, -0.14, 0, 0.62);
  const clusters = [
    [1.7, 5.4, 0.4, 1.35], [-1.5, 5.1, -0.3, 1.25], [0.2, 5.8, 0.1, 1.45],
    [1.1, 4.7, -0.8, 1.05], [-0.9, 4.9, 0.9, 1.05],
  ];
  for (const [cx, cy, cz, cr] of clusters) {
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), mPetal);
    b.position.set(cx, cy, cz); b.scale.set(1.25, 0.65, 1.15);
    b.userData.ignoreSightline = true;
    g.add(b);
  }
  parent.add(g);
  return g;
}

export function createDeterministicParticles(count, colorHex, size, opacity, area, seedBase = 17) {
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

export function updateParticles(pts, t, mode = 'drift') {
  if (!pts || !pts.visible) return;
  const { seeds, area, count } = pts.userData;
  const arr = pts.geometry.attributes.position.array;
  for (let i = 0; i < count; i++) {
    const s0 = seeds[i * 4], s1 = seeds[i * 4 + 1], s2 = seeds[i * 4 + 2], s3 = seeds[i * 4 + 3];
    let x, y, z;
    if (mode === 'rain') {
      const fall = (s1 - t * (1.8 + s3 * 0.7)) % 1;
      y = (fall < 0 ? fall + 1 : fall) * area.y;
      x = ((s0 - t * 0.24) % 1 + 1) % 1 * area.x - area.x * 0.5;
      z = (s2 - 0.5) * area.z;
    } else if (mode === 'petals') {
      const fall = (s1 - t * (0.16 + s3 * 0.12)) % 1;
      y = (fall < 0 ? fall + 1 : fall) * area.y;
      x = ((s0 + t * 0.18 + Math.sin(t * 2.2 + s2 * 14) * 0.12) % 1 + 1) % 1 * area.x - area.x * 0.5;
      z = (s2 - 0.5) * area.z + Math.cos(t * 1.7 + s0 * 10) * 0.8;
    } else if (mode === 'embers' || mode === 'sparks') {
      const rise = (s1 + t * (0.34 + s3 * 0.45)) % 1;
      y = rise * area.y;
      x = (s0 - 0.5) * area.x + Math.sin(t * 3.4 + s3 * 20) * 0.48;
      z = (s2 - 0.5) * area.z + Math.cos(t * 2.8 + s0 * 18) * 0.48;
    } else {
      y = ((s1 + Math.sin(t * 0.6 + s3 * 12) * 0.08) % 1 + 1) % 1 * area.y;
      x = (s0 - 0.5) * area.x + Math.sin(t * 0.45 + s2 * 10) * 0.5;
      z = (s2 - 0.5) * area.z + Math.cos(t * 0.4 + s0 * 10) * 0.5;
    }
    arr[i * 3] = x; arr[i * 3 + 1] = y; arr[i * 3 + 2] = z;
  }
  pts.geometry.attributes.position.needsUpdate = true;
}

// ============================================================================
// GPU-INSTANCED 1,000 BLADE SECT vs 200 MOUNT HUA ARMIES (Blazing SwiftShader!)
// ============================================================================
const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scl = new THREE.Vector3(1, 1, 1);
const _eul = new THREE.Euler();

function buildInstancedArmies(parent) {
  const BLADE_N = 1000;
  const HUA_N = 200;

  const torsoGeo = new THREE.BoxGeometry(1.05, 1.45, 0.62);
  const headGeo = new THREE.BoxGeometry(0.68, 0.72, 0.68);
  const bladeGeo = new THREE.BoxGeometry(0.12, 2.25, 0.06);

  const mBladeArmor = new THREE.MeshStandardMaterial({ color: 0x36141a, roughness: 0.46, metalness: 0.58 });
  const mBladeHelm = new THREE.MeshStandardMaterial({ color: 0x9c1c24, roughness: 0.40, metalness: 0.55 });
  const mBladeSteel = new THREE.MeshStandardMaterial({ color: 0xdce6f4, roughness: 0.22, metalness: 0.88, emissive: 0x221016, emissiveIntensity: 0.35 });

  const mHuaRobe = new THREE.MeshStandardMaterial({ color: 0xe6e8f2, roughness: 0.58 });
  const mHuaHead = new THREE.MeshStandardMaterial({ color: 0x283248, roughness: 0.55 });
  const mHuaSteel = new THREE.MeshStandardMaterial({ color: 0xe8f4ff, roughness: 0.18, metalness: 0.90, emissive: 0x243a54, emissiveIntensity: 0.35 });

  const bladeTorso = new THREE.InstancedMesh(torsoGeo, mBladeArmor, BLADE_N);
  const bladeHead = new THREE.InstancedMesh(headGeo, mBladeHelm, BLADE_N);
  const bladeWeapon = new THREE.InstancedMesh(bladeGeo, mBladeSteel, BLADE_N);

  const huaTorso = new THREE.InstancedMesh(torsoGeo, mHuaRobe, HUA_N);
  const huaHead = new THREE.InstancedMesh(headGeo, mHuaHead, HUA_N);
  const huaWeapon = new THREE.InstancedMesh(bladeGeo, mHuaSteel, HUA_N);

  for (const m of [bladeTorso, bladeHead, bladeWeapon, huaTorso, huaHead, huaWeapon]) {
    m.frustumCulled = false;
    m.userData.ignoreSightline = true;
    parent.add(m);
  }

  // Deterministic formation slots: 1,000 Blade Sect across 40 cols x 25 deep rows marching from Z=-11..-76!
  const bladeSlots = [];
  for (let i = 0; i < BLADE_N; i++) {
    const col = i % 40;
    const row = Math.floor(i / 40);
    const jx = Math.sin(i * 19.7) * 0.55;
    const jz = Math.cos(i * 31.3) * 0.55;
    const x = (col - 19.5) * 1.95 + jx;
    // Leave clean hero combat corridor in center-front (|x| < 4.5 for first 3 rows) so hero duelists NEVER ghost!
    const xAdj = (row < 4 && Math.abs(x) < 4.8) ? (x < 0 ? x - 4.8 : x + 4.8) : x;
    const z = -11.5 - row * 2.55 + jz;
    bladeSlots.push({ x: xAdj, z, phase: (i % 17) * 0.37, row });
  }

  // 200 Mount Hua Defenders across 25 cols x 8 rows holding the mountain gate behind Tom & Gary (Z=+8..+26)!
  const huaSlots = [];
  for (let i = 0; i < HUA_N; i++) {
    const col = i % 25;
    const row = Math.floor(i / 25);
    const jx = Math.sin(i * 23.1) * 0.42;
    const jz = Math.cos(i * 17.9) * 0.40;
    const x = (col - 12.0) * 1.95 + jx;
    const xAdj = (row < 2 && Math.abs(x) < 3.6) ? (x < 0 ? x - 3.6 : x + 3.6) : x;
    const z = 8.2 + row * 2.25 + jz;
    huaSlots.push({ x: xAdj, z, phase: (i % 13) * 0.45, row });
  }

  return { bladeTorso, bladeHead, bladeWeapon, huaTorso, huaHead, huaWeapon, bladeSlots, huaSlots };
}

export function updateInstancedArmies(armies, t, advance = 0, huaCharge = 0, retreat = 0) {
  if (!armies) return;
  const { bladeTorso, bladeHead, bladeWeapon, huaTorso, huaHead, huaWeapon, bladeSlots, huaSlots } = armies;

  for (let i = 0; i < bladeSlots.length; i++) {
    const s = bladeSlots[i];
    const march = Math.sin(t * 7.5 + s.phase);
    const z = s.z + advance * 8.5 - retreat * (16.0 + (s.row % 5) * 2.4);
    const hop = Math.abs(march) * 0.14;
    const yaw = retreat > 0.05 ? Math.PI + Math.sin(s.phase) * 0.3 : 0.0;
    // Slight downhill slope feel in back rows
    const slopeY = Math.max(-1.8, (z + 12) * 0.03);

    _pos.set(s.x, 1.55 + hop + slopeY, z);
    _eul.set(0.08 * advance, yaw, 0);
    _quat.setFromEuler(_eul);
    _mat4.compose(_pos, _quat, _scl);
    bladeTorso.setMatrixAt(i, _mat4);

    _pos.set(s.x, 2.75 + hop + slopeY, z);
    _mat4.compose(_pos, _quat, _scl);
    bladeHead.setMatrixAt(i, _mat4);

    const swing = retreat > 0.05 ? -0.4 : (0.5 + Math.sin(t * 9.5 + s.phase * 2) * 0.65);
    _pos.set(s.x + 0.72, 2.35 + hop + slopeY, z + (retreat > 0.05 ? -0.4 : 0.55));
    _eul.set(swing, yaw, 0.15);
    _quat.setFromEuler(_eul);
    _mat4.compose(_pos, _quat, _scl);
    bladeWeapon.setMatrixAt(i, _mat4);
  }

  for (let i = 0; i < huaSlots.length; i++) {
    const s = huaSlots[i];
    const march = Math.sin(t * 8.2 + s.phase);
    const z = s.z - huaCharge * 11.5;
    const hop = huaCharge > 0.02 ? Math.abs(march) * 0.16 : Math.abs(Math.sin(t * 2.4 + s.phase)) * 0.03;

    _pos.set(s.x, 1.55 + hop, z);
    _eul.set(-0.08 * huaCharge, Math.PI, 0);
    _quat.setFromEuler(_eul);
    _mat4.compose(_pos, _quat, _scl);
    huaTorso.setMatrixAt(i, _mat4);

    _pos.set(s.x, 2.75 + hop, z);
    _mat4.compose(_pos, _quat, _scl);
    huaHead.setMatrixAt(i, _mat4);

    const swing = huaCharge > 0.05 ? (-0.5 - Math.sin(t * 10.5 + s.phase) * 0.65) : -0.35;
    _pos.set(s.x - 0.68, 2.35 + hop, z - 0.55);
    _eul.set(swing, Math.PI, -0.14);
    _quat.setFromEuler(_eul);
    _mat4.compose(_pos, _quat, _scl);
    huaWeapon.setMatrixAt(i, _mat4);
  }

  bladeTorso.instanceMatrix.needsUpdate = true;
  bladeHead.instanceMatrix.needsUpdate = true;
  bladeWeapon.instanceMatrix.needsUpdate = true;
  huaTorso.instanceMatrix.needsUpdate = true;
  huaHead.instanceMatrix.needsUpdate = true;
  huaWeapon.instanceMatrix.needsUpdate = true;
}

export function buildAllSets(scene, texLoader, pbr) {
  const sets = {};
  const animatedShaders = [];
  const refs = {};
  const vfxUpdaters = [];

  // --- SET 1: MUDDY DUNGEON GATE ENTRANCE ---
  {
    const g = new THREE.Group();
    const mMud = pbr.get('mud_puddle', 6, 6, { nrm: 1.35, ao: 0.9 });
    const mStone = pbr.get('dungeon_stone', 2, 3, { nrm: 1.5, ao: 1.0 });
    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(54, 54)), mMud);
    floor.rotation.x = -Math.PI * 0.5; floor.receiveShadow = true; g.add(floor);

    const puddleMat = createWaterFlowMaterial(0x0b1d2e, 0x6ac8ff);
    animatedShaders.push(puddleMat); refs.sc1Puddle = puddleMat;
    const puddle = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 5.2, 20, 20), puddleMat);
    puddle.rotation.x = -Math.PI * 0.5; puddle.position.set(2.2, 0.025, 0.4); puddle.userData.ignoreSightline = true; g.add(puddle);

    addBox(g, 2.8, 10.5, 3.0, mStone, -4.6, 5.25, -6.5);
    addBox(g, 2.8, 10.5, 3.0, mStone,  4.6, 5.25, -6.5);
    addBox(g, 13.0, 2.4, 3.4, mStone, 0.0, 10.6, -6.5);

    const gatePortal = createDimensionalPortalVFX({ preset: 'cyan', radius: 4.2, intensity: 0.85 });
    gatePortal.group.position.set(0, 5.0, -6.2);
    g.add(gatePortal.group);
    vfxUpdaters.push((t) => gatePortal.update(t));
    refs.sc1Mist = createDeterministicParticles(90, 0x82caf8, 0.14, 0.36, { x: 14, y: 7, z: 12 }); g.add(refs.sc1Mist);
    g.visible = false; scene.add(g); sets[1] = g;
  }

  // --- SET 2: GUILD HUNTER OFFICE ---
  {
    const g = new THREE.Group();
    const mTile = pbr.get('office_tile', 6, 6, { nrm: 0.75, ao: 0.75, roughness: 0.42 });
    const mWall = new THREE.MeshStandardMaterial({ color: 0xd6dce4, roughness: 0.58 });
    const mDesk = new THREE.MeshStandardMaterial({ color: 0x2c323e, roughness: 0.42, metalness: 0.30 });
    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(40, 40)), mTile);
    floor.rotation.x = -Math.PI * 0.5; floor.receiveShadow = true; g.add(floor);
    addBox(g, 28, 12, 0.6, mWall, 0, 6, -6.5, 0, 0, 0, false, true);
    addBox(g, 0.6, 12, 22, mWall, -8.5, 6, 0, 0, 0, 0, false, true);
    addBox(g, 0.6, 12, 22, mWall,  8.5, 6, 0, 0, 0, 0, false, true);
    addBox(g, 5.8, 1.55, 2.0, mDesk, 0, 0.78, -1.6);
    const rankTex = texLoader.load(`${DECAL_BASE}/ranking_screen.png`); rankTex.colorSpace = THREE.SRGBColorSpace;
    const mScr = new THREE.MeshBasicMaterial({ map: rankTex });
    for (const sx of [-3.6, 3.6]) {
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), mScr);
      scr.position.set(sx, 5.0, -6.1); scr.userData.ignoreSightline = true; g.add(scr);
    }
    const mCoin = new THREE.MeshStandardMaterial({ color: 0xf4c848, roughness: 0.18, metalness: 0.90 });
    refs.sc2Coins = [];
    for (let i = 0; i < 16; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 10), mCoin);
      c.userData = { sx: ((i % 7) - 3) * 0.45, sz: 0.5 + Math.floor(i / 7) * 0.45, delay: (i % 5) * 0.05, ignoreSightline: true };
      g.add(c); refs.sc2Coins.push(c);
    }
    g.visible = false; scene.add(g); sets[2] = g;
  }

  // --- SET 3: RAINY ALLEY + DIM APARTMENT (Sc 03 & Sc 16 Cliffhanger!) ---
  {
    const g = new THREE.Group();
    const alley = new THREE.Group();
    const mBrick = pbr.get('alley_brick', 4, 3, { nrm: 1.5, ao: 1.0 });
    const mWet = pbr.get('mud_puddle', 5, 5, { nrm: 1.2, roughness: 0.28 });
    const aFloor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(30, 44)), mWet);
    aFloor.rotation.x = -Math.PI * 0.5; aFloor.receiveShadow = true; alley.add(aFloor);
    addBox(alley, 1.6, 15, 36, mBrick, -4.8, 7.5, -2.0);
    addBox(alley, 1.6, 15, 36, mBrick,  4.8, 7.5, -2.0);
    addBox(alley, 12, 15, 1.6, mBrick, 0, 7.5, -15.0);
    refs.sc3Rain = createDeterministicParticles(160, 0x9cd2ff, 0.09, 0.46, { x: 10, y: 12, z: 16 }); alley.add(refs.sc3Rain);
    g.add(alley); refs.sc3Alley = alley;

    const apt = new THREE.Group();
    const mAptFloor = pbr.get('noble_wood', 4, 4, { color: 0x524c48, roughness: 0.80 });
    const mAptWall = new THREE.MeshStandardMaterial({ color: 0x262c38, roughness: 0.88 });
    const f2 = new THREE.Mesh(withAO(new THREE.PlaneGeometry(16, 16)), mAptFloor);
    f2.rotation.x = -Math.PI * 0.5; f2.receiveShadow = true; apt.add(f2);
    addBox(apt, 16, 9, 0.5, mAptWall, 0, 4.5, -6.5, 0, 0, 0, false, true);
    addBox(apt, 0.5, 9, 16, mAptWall, -6.5, 4.5, 0, 0, 0, 0, false, true);
    addBox(apt, 0.5, 9, 16, mAptWall,  6.5, 4.5, 0, 0, 0, 0, false, true);
    const mWin = new THREE.MeshStandardMaterial({ color: 0x1a3456, emissive: 0x1c4878, emissiveIntensity: 0.90 });
    refs.aptWindowMat = mWin;
    addBox(apt, 3.6, 3.0, 0.16, mWin, 1.8, 4.6, -6.18, 0, 0, 0, false, false);
    const mBulb = new THREE.MeshStandardMaterial({ color: 0xffe4a0, emissive: 0xffc864, emissiveIntensity: 1.4 });
    refs.aptBulbMat = mBulb;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), mBulb);
    bulb.position.set(0, 7.6, 0); bulb.userData.ignoreSightline = true; apt.add(bulb);
    const billTex = texLoader.load(`${DECAL_BASE}/unpaid_bills.png`); billTex.colorSpace = THREE.SRGBColorSpace;
    const bill = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.78), new THREE.MeshStandardMaterial({ map: billTex, roughness: 0.88 }));
    bill.rotation.x = -Math.PI * 0.5; bill.position.set(1.9, 0.02, 2.8); bill.userData.ignoreSightline = true; apt.add(bill);

    // Scene 16 Real-World Translucent Cyan System Panel!
    const rwTex = texLoader.load(`${DECAL_BASE}/system_realworld_sync.png`); rwTex.colorSpace = THREE.SRGBColorSpace;
    const rwMat = createSystemWindowMaterial(rwTex, 0x3ce4ff);
    animatedShaders.push(rwMat); refs.sc16SysMat = rwMat;
    const rwMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 1.90), rwMat);
    rwMesh.userData.ignoreSightline = true; rwMesh.visible = false;
    apt.add(rwMesh); refs.sc16SysPanel = rwMesh;

    g.add(apt); refs.sc3Apt = apt;
    g.visible = false; scene.add(g); sets[3] = g;
  }

  // --- SET 4: INK MOUNTAIN & CYAN DIMENSIONAL VORTEX ---
  {
    const g = new THREE.Group();
    const inkMat = createInkMountainTunnelMaterial();
    animatedShaders.push(inkMat); refs.sc4InkMat = inkMat;
    const inkPlane = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), inkMat);
    inkPlane.rotation.x = -Math.PI * 0.5; inkPlane.position.y = -0.2; inkPlane.userData.ignoreSightline = true; g.add(inkPlane);
    const vortex = createDimensionalPortalVFX({ preset: 'cyan', radius: 7.5, intensity: 1.15 });
    vortex.group.position.set(0, 3.6, -4.0);
    vortex.group.visible = false;
    g.add(vortex.group);
    refs.sc4Vortex = vortex.group;
    vfxUpdaters.push((t) => vortex.update(t));
    refs.sc4Shards = createDeterministicParticles(120, 0x72dcff, 0.24, 0.85, { x: 10, y: 12, z: 10 }); g.add(refs.sc4Shards);
    g.visible = false; scene.add(g); sets[4] = g;
  }

  // --- SET 5: MOUNT HUA CRIMSON SILK PRINCE CHAMBER (Scene 04 + Live Bronze Mirror!) ---
  {
    const g = new THREE.Group();
    const mWood = pbr.get('noble_wood', 4, 4, { nrm: 1.2 });
    const mSilk = pbr.get('noble_silk', 3, 3, { nrm: 0.9, roughness: 0.52 });
    const mPaper = new THREE.MeshStandardMaterial({ color: 0xffefd0, emissive: 0xffb858, emissiveIntensity: 0.95 });
    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(24, 24)), mWood);
    floor.rotation.x = -Math.PI * 0.5; floor.receiveShadow = true; g.add(floor);
    addBox(g, 20, 11, 0.6, mWood, 0, 5.5, -7.2, 0, 0, 0, false, true);
    addBox(g, 0.6, 11, 20, mWood, -7.2, 5.5, 0, 0, 0, 0, false, true);
    addBox(g, 0.6, 11, 20, mWood,  7.2, 5.5, 0, 0, 0, 0, false, true);
    addBox(g, 0.12, 6.2, 5.6, mPaper, 6.8, 4.6, -0.4, 0, 0, 0, false, false);
    addBox(g, 4.8, 0.95, 5.6, mWood, -0.4, 0.48, -1.0);
    addBox(g, 4.4, 0.42, 5.2, mSilk, -0.4, 1.10, -1.0);
    for (const [px, pz] of [[-2.6, -3.6], [1.8, -3.6], [-2.6, 1.6], [1.8, 1.6]]) {
      addCyl(g, 0.14, 0.14, 5.6, 10, mWood, px, 2.8, pz);
    }
    addBox(g, 4.9, 0.24, 5.7, mWood, -0.4, 5.6, -1.0);
    addGodRayBeam(g, 0xffd27c, 0.18, 1.0, 3.6, 12.0, 2.2, 4.4, -0.4, 0, 0, 0.85, animatedShaders);
    refs.sc5Dust = createDeterministicParticles(70, 0xffe09c, 0.08, 0.52, { x: 10, y: 6, z: 10 }); g.add(refs.sc5Dust);
    g.visible = false; scene.add(g); sets[5] = g;
  }

  // --- SET 6: MOUNT HUA WHITE-JADE COURTYARD & BLOOMING PLUM TREES (Sc 05 & Sc 10!) ---
  {
    const g = new THREE.Group();
    const mJade = pbr.get('mount_hua_jade', 8, 8, { nrm: 1.35, ao: 0.95 });
    const mRed = pbr.get('red_pillar_lacquer', 2, 4, { nrm: 0.8 });
    const mRoof = pbr.get('roof_tile', 6, 3, { nrm: 1.5 });
    const mBark = pbr.get('plum_bark', 2, 3, { nrm: 1.4 });
    const mPetal = new THREE.MeshStandardMaterial({ color: 0xf48fb4, emissive: 0x421428, emissiveIntensity: 0.24, roughness: 0.65 });
    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(54, 54)), mJade);
    floor.rotation.x = -Math.PI * 0.5; floor.receiveShadow = true; g.add(floor);
    addBox(g, 38, 1.1, 9.0, mJade, 0, 0.55, -10.5);
    for (const px of [-9.0, -4.5, 0.0, 4.5, 9.0]) addCyl(g, 0.44, 0.48, 8.2, 12, mRed, px, 4.8, -7.2);
    addBox(g, 28.0, 1.2, 10.2, mRoof, 0, 9.5, -9.2, 0.22, 0, 0);
    addPlumTree(g, mBark, mPetal, -8.2, 1.5, 1.15);
    addPlumTree(g, mBark, mPetal,  8.5, -1.2, 1.20);
    refs.sc6Petals = createDeterministicParticles(120, 0xffa8c8, 0.14, 0.80, { x: 20, y: 11, z: 18 }, 61); g.add(refs.sc6Petals);
    g.visible = false; scene.add(g); sets[6] = g;
  }

  // --- SET 7: MOONLIT CLIFF POND + PLUM-BLOSSOM SHRINE (Sc 06 System Lock & Sc 07 Tom Meeting!) ---
  {
    const g = new THREE.Group();
    const mStone = pbr.get('courtyard_stone', 6, 6, { nrm: 1.3 });
    const mRed = pbr.get('red_pillar_lacquer', 2, 4);
    const mRoof = pbr.get('roof_tile', 4, 2);
    const mBark = pbr.get('plum_bark', 2, 3);
    const mPetal = new THREE.MeshStandardMaterial({ color: 0xea7ca6, emissive: 0x381226, emissiveIntensity: 0.35, roughness: 0.62 });
    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(46, 46)), mStone);
    floor.rotation.x = -Math.PI * 0.5; floor.receiveShadow = true; g.add(floor);

    const pondMat = createWaterFlowMaterial(0x0b1628, 0x5282bc);
    animatedShaders.push(pondMat); refs.sc7PondMat = pondMat;
    const pond = new THREE.Mesh(new THREE.PlaneGeometry(14, 11, 20, 20), pondMat);
    pond.rotation.x = -Math.PI * 0.5; pond.position.set(1.5, 0.03, 1.2); pond.userData.ignoreSightline = true; g.add(pond);

    // Full crescent moon overhead
    const moon = new THREE.Mesh(new THREE.CircleGeometry(2.6, 28), new THREE.MeshBasicMaterial({ color: 0xe6efff }));
    moon.position.set(-4.5, 14.5, -24.0); moon.userData.ignoreSightline = true; g.add(moon);

    // Forgotten Plum-Blossom Shrine Pavilion on left-back (for Meeting Master Tom in Scene 07!)
    const shrine = new THREE.Group();
    shrine.position.set(0.0, 0.0, -5.8);
    addBox(shrine, 9.6, 0.72, 6.4, mStone, 0, 0.36, 0);
    for (const [px, pz] of [[-4.0, -2.5], [4.0, -2.5], [-4.0, 2.5], [4.0, 2.5]]) addCyl(shrine, 0.30, 0.32, 6.2, 10, mRed, px, 3.6, pz);
    addBox(shrine, 11.4, 1.0, 8.0, mRoof, 0, 7.1, 0, 0.14, 0, 0);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffcf72, emissive: 0xff9a28, emissiveIntensity: 1.8 }));
    lantern.position.set(0, 5.4, 2.2); lantern.userData.ignoreSightline = true; shrine.add(lantern);
    g.add(shrine); refs.sc7Shrine = shrine;

    addPlumTree(g, mBark, mPetal, -6.8, -3.2, 1.25);
    addPlumTree(g, mBark, mPetal,  7.4, -3.8, 1.15);

    // Crimson Locked System Panel (Scene 06!)
    const winTex = texLoader.load(`${DECAL_BASE}/system_window_error.png`); winTex.colorSpace = THREE.SRGBColorSpace;
    const winMat = createSystemWindowMaterial(winTex, 0xff2634);
    animatedShaders.push(winMat); refs.sc7SysMat = winMat;
    const winMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.4), winMat);
    winMesh.userData.ignoreSightline = true; winMesh.visible = false;
    g.add(winMesh); refs.sc7SysPanel = winMesh;

    refs.sc7Petals = createDeterministicParticles(95, 0xffa6ca, 0.13, 0.72, { x: 18, y: 10, z: 16 }, 73); g.add(refs.sc7Petals);
    g.visible = false; scene.add(g); sets[7] = g;
  }

  // --- SET 8: MOUNT HUA CULTIVATION PEAK & BOULDER TRAINING CLIFF (Sc 08 & Sc 09!) ---
  {
    const g = new THREE.Group();
    const mCliff = pbr.get('cliff_granite', 6, 6, { nrm: 1.7, ao: 1.0 });
    const mBark = pbr.get('plum_bark', 2, 3);
    const mPetal = new THREE.MeshStandardMaterial({ color: 0xff9ec2, emissive: 0x521830, emissiveIntensity: 0.30, roughness: 0.60 });
    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(48, 48)), mCliff);
    floor.rotation.x = -Math.PI * 0.5; floor.receiveShadow = true; g.add(floor);
    addBox(g, 18, 16, 4.5, mCliff, -12, 8, -11, 0, 0.3, 0);
    addBox(g, 18, 18, 4.5, mCliff,  13, 9, -12, 0, -0.3, 0);
    addPlumTree(g, mBark, mPetal, -7.2, -4.5, 1.30);
    addPlumTree(g, mBark, mPetal,  7.6, -5.0, 1.25);

    // v5 ANIME POWER VFX: Golden-Cyan Spinning Meridian Cultivation Aura Ring!
    const cultAura = createPowerAuraVFX({ preset: 'gold', intensity: 1.05, scale: 1.35 });
    cultAura.group.position.set(0, 0.05, 0.6);
    cultAura.group.visible = false;
    g.add(cultAura.group);
    refs.sc8CultAura = cultAura;
    vfxUpdaters.push((t) => cultAura.update(t));

    // Plum-blossom GLSL sword trail arcs for millisecond form drills!
    const arcMat = createPlumSwordArcMaterial(0xff649e, 0xfff2b8);
    animatedShaders.push(arcMat); refs.sc8ArcMat = arcMat;
    const arcMesh = new THREE.Mesh(new THREE.RingGeometry(1.6, 3.6, 28, 1, -0.6, 2.4), arcMat);
    arcMesh.userData.ignoreSightline = true; arcMesh.visible = false;
    g.add(arcMesh); refs.sc8SwordArc = arcMesh;

    // Granite shards launching on boulder split
    const mRock = new THREE.MeshStandardMaterial({ color: 0x86807c, roughness: 0.88 });
    refs.sc8RockShards = [];
    for (let i = 0; i < 16; i++) {
      const rs = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22 + (i % 3) * 0.11, 0), mRock);
      rs.visible = false;
      rs.userData = { vx: ((i % 7) - 3) * 2.2, vy: 3.4 + (i % 4) * 1.4, vz: -1.4 + (i % 5) * 1.1, delay: (i % 4) * 0.025, ignoreSightline: true };
      g.add(rs); refs.sc8RockShards.push(rs);
    }
    refs.sc8Petals = createDeterministicParticles(130, 0xffa6ca, 0.14, 0.82, { x: 18, y: 11, z: 16 }, 89); g.add(refs.sc8Petals);
    refs.sc8Embers = createDeterministicParticles(85, 0xffc852, 0.14, 0.88, { x: 12, y: 9, z: 12 }, 91); g.add(refs.sc8Embers);
    g.visible = false; scene.add(g); sets[8] = g;
  }

  // --- SET 9: MOUNT HUA GRAND MOUNTAIN PASS — 1,000 BLADE SECT vs 200 MOUNT HUA WAR (Sc 11–15!) ---
  {
    const g = new THREE.Group();
    const mPass = pbr.get('mountain_pass_rock', 12, 16, { nrm: 1.6, ao: 0.95 });
    const mJade = pbr.get('mount_hua_jade', 6, 4, { nrm: 1.3 });
    const mRed = pbr.get('red_pillar_lacquer', 2, 4);
    const mRoof = pbr.get('roof_tile', 6, 3);
    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(120, 140)), mPass);
    floor.rotation.x = -Math.PI * 0.5; floor.receiveShadow = true; g.add(floor);

    // Mount Hua Sacred Upper Gate behind defenders (Z = +26)
    addBox(g, 34, 1.2, 12, mJade, 0, 0.6, 26);
    for (const px of [-10, -5, 5, 10]) addCyl(g, 0.55, 0.60, 9.5, 12, mRed, px, 5.2, 24);
    addBox(g, 28, 1.5, 9.0, mRoof, 0, 10.6, 24, 0.18, 0, 0);

    // Flanking jagged mountain cliffs framing the narrow pass!
    addBox(g, 16, 28, 95, mPass, -44, 12, -25, 0, 0.08, 0, false, true);
    addBox(g, 16, 28, 95, mPass,  44, 12, -25, 0, -0.08, 0, false, true);

    // GPU-INSTANCED 1,000 BLADE SECT vs 200 MOUNT HUA ARMIES!
    refs.warArmies = buildInstancedArmies(g);

    // v5 ANIME POWER VFX: Gary's blazing Plum-Gold Qi Aura + Tom's Crimson Grandmaster Aura!
    const garyWarAura = createPowerAuraVFX({ preset: 'cyan', intensity: 0.95, scale: 1.10 });
    garyWarAura.group.visible = false;
    g.add(garyWarAura.group);
    refs.warGaryAura = garyWarAura;
    vfxUpdaters.push((t) => garyWarAura.update(t));

    const tomWarAura = createPowerAuraVFX({ preset: 'crimson', intensity: 0.95, scale: 1.15 });
    tomWarAura.group.visible = false;
    g.add(tomWarAura.group);
    refs.warTomAura = tomWarAura;
    vfxUpdaters.push((t) => tomWarAura.update(t));

    // Plum-Blossom & Crimson Battle Sword Trail Arcs!
    const huaArcMat = createPlumSwordArcMaterial(0xff64a2, 0xfff6cc);
    const tomArcMat = createPlumSwordArcMaterial(0xff2c38, 0xffd268);
    animatedShaders.push(huaArcMat, tomArcMat);
    refs.warHuaArcMat = huaArcMat; refs.warTomArcMat = tomArcMat;
    const huaArc = new THREE.Mesh(new THREE.RingGeometry(1.5, 4.4, 28, 1, -0.7, 2.5), huaArcMat);
    huaArc.userData.ignoreSightline = true; huaArc.visible = false; g.add(huaArc); refs.warHuaArc = huaArc;
    const tomArc = new THREE.Mesh(new THREE.RingGeometry(1.8, 5.0, 28, 1, -0.7, 2.5), tomArcMat);
    tomArc.userData.ignoreSightline = true; tomArc.visible = false; g.add(tomArc); refs.warTomArc = tomArc;

    // Radial Battle Shockwave Ring (for blade shatter & Qi palm blast!)
    const shock = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.7, 36),
      new THREE.MeshBasicMaterial({ color: 0xffe4b8, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
    );
    shock.userData.ignoreSightline = true; shock.position.set(0, 3.2, -0.5); g.add(shock); refs.warShock = shock;

    // Flying war arrows
    const mArr = new THREE.MeshStandardMaterial({ color: 0xffd280, emissive: 0xff6218, emissiveIntensity: 0.85 });
    refs.warArrows = [];
    for (let i = 0; i < 18; i++) {
      const a = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 6), mArr);
      a.rotation.x = Math.PI * 0.5; a.userData = { x0: ((i % 9) - 4) * 2.2, y0: 5.5 + (i % 4) * 1.1, z0: -28 - (i % 5) * 6, ignoreSightline: true };
      g.add(a); refs.warArrows.push(a);
    }

    // Scene 15: Golden Dawn God Rays + Floating UNLOCKED [LOG OUT] System Panel!
    const dawnRays = new THREE.Group();
    addGodRayBeam(dawnRays, 0xffd474, 0.24, 1.4, 4.8, 22, -4, 9, -8, 0.22, 0, -0.18, animatedShaders);
    addGodRayBeam(dawnRays, 0xffe49e, 0.22, 1.2, 4.4, 22,  4, 9, -8, 0.22, 0,  0.18, animatedShaders);
    dawnRays.visible = false; g.add(dawnRays); refs.sc15DawnRays = dawnRays;

    const ulTex = texLoader.load(`${DECAL_BASE}/system_logout_unlocked.png`); ulTex.colorSpace = THREE.SRGBColorSpace;
    const ulMat = createSystemWindowMaterial(ulTex, 0x52e8ff);
    animatedShaders.push(ulMat); refs.sc15SysMat = ulMat;
    const ulMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.4), ulMat);
    ulMesh.userData.ignoreSightline = true; ulMesh.visible = false; g.add(ulMesh); refs.sc15SysPanel = ulMesh;

    // Scene 15: Swirling Cyan Logout Dimensional Vortex!
    const outPortal = createDimensionalPortalVFX({ preset: 'cyan', radius: 5.8, intensity: 1.15 });
    outPortal.group.position.set(0, 3.8, -5.5); outPortal.group.visible = false; g.add(outPortal.group);
    refs.sc15Portal = outPortal.group;
    vfxUpdaters.push((t) => outPortal.update(t));

    // Spark & Plum-Blossom Petal Particles
    refs.warEmbers = createDeterministicParticles(140, 0xff9a38, 0.16, 0.84, { x: 28, y: 12, z: 32 }, 113); g.add(refs.warEmbers);
    refs.warPetals = createDeterministicParticles(110, 0xff9ec4, 0.14, 0.85, { x: 24, y: 11, z: 26 }, 127); g.add(refs.warPetals);

    // Zero-cost additive flash burst sprite for sword clashes!
    const sparkHalo = createGlowSprite('#ffe8a0', 3.4, 0.0);
    sparkHalo.userData.ignoreSightline = true;
    g.add(sparkHalo); refs.warSparkHalo = sparkHalo;

    g.visible = false; scene.add(g); sets[9] = g;
  }

  return { sets, animatedShaders, refs, vfxUpdaters };
}
