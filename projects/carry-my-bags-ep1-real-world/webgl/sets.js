// ============================================================================
// Rich PBR Architectural 3D Sets + v5 Anime Power VFX + Holographic System UI
// for 'Carry My Bags — Episode 1: The E-Rank System & The Real World'
// ============================================================================
// All 10 dedicated sets use full 4-map PBR (albedo/normal/roughness/AO with
// withAO uv->uv2), Fresnel god-rays, animated puddles, v5 Anime Power VFX,
// and high-DPI animated gradient Rank HUDs (system_ui.js).
// ============================================================================
import * as THREE from 'three';
import {
  createInkMountainTunnelMaterial,
  createGodRayMaterial,
  createPuddleMaterial,
} from './shaders.js';
import {
  createRankStatusPanel,
  createRankLadderPanel,
  createQuestPanel,
  createPart2Card,
  createPayoutPanel,
  createNeonClockPanel,
} from './system_ui.js';
import {
  createDimensionalPortalVFX,
  createPowerAuraVFX,
  createGlowSprite,
  createCeilingLightPanel,
} from '/assets/vfx/anime_power_vfx.js';

const PBR_BASE = '/projects/carry-my-bags/assets/textures/pbr';
const DECAL_BASE = '/projects/carry-my-bags/assets/textures/decals';
const ICONS_BASE = '/projects/carry-my-bags-ep1-real-world/assets/textures/icons';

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
      map:            this._loadTex(`${PBR_BASE}/${name}_col.png`, rx, ry, true),
      normalMap:      this._loadTex(`${PBR_BASE}/${name}_nrm.png`, rx, ry, false),
      normalScale:    new THREE.Vector2(extra.nrm ?? 1.2, extra.nrm ?? 1.2),
      roughnessMap:   this._loadTex(`${PBR_BASE}/${name}_rgh.png`, rx, ry, false),
      aoMap:          this._loadTex(`${PBR_BASE}/${name}_ao.png`, rx, ry, false),
      aoMapIntensity: extra.ao ?? 0.85,
      roughness:      extra.roughness ?? 1.0,
      metalness:      extra.metalness ?? 0.06,
      color:          extra.color ?? 0xffffff,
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

function addGodRay(parent, colorHex, opacity, rTop, rBot, len, x, y, z, rx, ry, rz, shaderList) {
  const mat = createGodRayMaterial(colorHex, opacity);
  shaderList.push(mat);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 18, 1, true), mat);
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
  if (!pts || !pts.visible) return;
  const { seeds, area, count } = pts.userData;
  const arr = pts.geometry.attributes.position.array;
  for (let i = 0; i < count; i++) {
    const s0 = seeds[i * 4], s1 = seeds[i * 4 + 1], s2 = seeds[i * 4 + 2], s3 = seeds[i * 4 + 3];
    let x, y, z;
    if (mode === 'rain') {
      const fall = (s1 - t * (2.15 + s3 * 0.75)) % 1;
      y = (fall < 0 ? fall + 1 : fall) * area.y;
      x = ((s0 - t * 0.22) % 1 + 1) % 1 * area.x - area.x * 0.5;
      z = (s2 - 0.5) * area.z;
    } else if (mode === 'embers') {
      const rise = (s1 + t * (0.30 + s3 * 0.35)) % 1;
      y = rise * area.y;
      x = (s0 - 0.5) * area.x + Math.sin(t * 2.8 + s3 * 20) * 0.45;
      z = (s2 - 0.5) * area.z + Math.cos(t * 2.2 + s0 * 18) * 0.45;
    } else if (mode === 'petals') {
      const fall = (s1 - t * (0.24 + s3 * 0.16)) % 1;
      y = (fall < 0 ? fall + 1 : fall) * area.y;
      x = (s0 - 0.5) * area.x + Math.sin(t * 2.1 + s2 * 14) * 1.1;
      z = (s2 - 0.5) * area.z + Math.cos(t * 1.8 + s0 * 11) * 0.9;
    } else if (mode === 'sparks') {
      const rise = (s1 + t * (0.65 + s3 * 0.55)) % 1;
      y = rise * area.y;
      x = (s0 - 0.5) * area.x * (0.4 + rise * 0.7) + Math.sin(t * 5.2 + s2 * 28) * 0.25;
      z = (s2 - 0.5) * area.z * (0.4 + rise * 0.7);
    } else {
      y = ((s1 + Math.sin(t * 0.7 + s3 * 12) * 0.09) % 1 + 1) % 1 * area.y;
      x = (s0 - 0.5) * area.x + Math.sin(t * 0.5 + s2 * 10) * 0.5;
      z = (s2 - 0.5) * area.z + Math.cos(t * 0.45 + s0 * 10) * 0.5;
    }
    arr[i * 3] = x; arr[i * 3 + 1] = y; arr[i * 3 + 2] = z;
  }
  pts.geometry.attributes.position.needsUpdate = true;
}

// Helper: Procedural Canvas2D glowing diegetic wall sign (hygiene-clean in-world signage)
function makeDiegeticSign(text, subtext, stops, glowCol, w3, h3) {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#091224';
  g.fillRect(0, 0, 768, 256);
  const bg = g.createLinearGradient(0, 0, 768, 256);
  bg.addColorStop(0, 'rgba(12,26,54,0.95)');
  bg.addColorStop(1, 'rgba(6,14,30,0.95)');
  g.fillStyle = bg;
  g.fillRect(10, 10, 748, 236);
  g.strokeStyle = glowCol;
  g.lineWidth = 6;
  g.strokeRect(14, 14, 740, 228);

  const txG = g.createLinearGradient(80, 0, 688, 0);
  txG.addColorStop(0, stops[0]);
  txG.addColorStop(0.5, stops[1]);
  txG.addColorStop(1, stops[2] || stops[1]);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '900 72px "Lilita One", "Arial Black", sans-serif';
  g.shadowColor = glowCol;
  g.shadowBlur = 18;
  g.fillStyle = txG;
  g.fillText(text, 384, subtext ? 104 : 128);
  if (subtext) {
    g.shadowBlur = 6;
    g.font = '800 32px monospace';
    g.fillStyle = '#cbeaff';
    g.fillText(subtext, 384, 186);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w3, h3),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }),
  );
  m.userData.ignoreSightline = true;
  return m;
}

// Helper: Procedural scratched 5-petal crimson-gold Mount Hua Plum Blossom emblem texture (Clue 3!)
function makePlumBlossomDecal() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  // Scuffed brushed dark steel backdrop
  g.fillStyle = '#252d3a';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 160; i++) {
    const y = (i * 19) % 512;
    g.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, y); g.lineTo(512, y + (i % 7) - 3); g.stroke();
  }
  // Peeling cyan-grey paint edge framing the emblem
  g.strokeStyle = '#38bdf8';
  g.lineWidth = 10;
  g.shadowColor = '#22d3ee';
  g.shadowBlur = 18;
  g.strokeRect(24, 24, 464, 464);

  // Engraved 5-petal crimson-gold Mount Hua plum blossom
  const cx = 256, cy = 256;
  g.save();
  g.shadowColor = '#ff3860';
  g.shadowBlur = 24;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const px = cx + Math.cos(a) * 92;
    const py = cy + Math.sin(a) * 92;
    const pg = g.createRadialGradient(px, py, 10, px, py, 74);
    pg.addColorStop(0, '#ffd866');
    pg.addColorStop(0.35, '#ff335c');
    pg.addColorStop(1, '#8c102a');
    g.fillStyle = pg;
    g.beginPath();
    g.arc(px, py, 64, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#ffd866';
    g.lineWidth = 4;
    g.stroke();
  }
  // Golden stamen heart
  g.fillStyle = '#fff2b0';
  g.beginPath(); g.arc(cx, cy, 30, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI * 2) / 10;
    g.strokeStyle = '#ffe169';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * 56, cy + Math.sin(a) * 56);
    g.stroke();
  }
  g.restore();

  // Diagonal wear scratches across metal
  g.strokeStyle = 'rgba(210,235,255,0.22)';
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(90, 140); g.lineTo(420, 360); g.stroke();
  g.beginPath(); g.moveTo(150, 90); g.lineTo(340, 410); g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildAllSets(scene, texLoader, pbr) {
  const sets = {};
  const animatedShaders = [];
  const refs = {};
  const ui = {};
  const vfx = {};

  const loadIconTex = (fname) => {
    const t = texLoader.load(`${ICONS_BASE}/${fname}`);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    return t;
  };
  const iconPlumTex  = loadIconTex('plum_blossom_crest.png');
  const iconCoreTex  = loadIconTex('monster_core_icon.png');
  const iconGuildTex = loadIconTex('hunter_guild_crest.png');
  const iconQiSealTex = loadIconTex('mount_hua_qi_seal.png');

  // Shared Container-less Pure-Letter Rank VFX & Holographic System UI Instances
  ui.garyRankE = createRankStatusPanel('E', { size: 2.35 });
  ui.garyRankE.mesh.visible = false;
  scene.add(ui.garyRankE.mesh);

  ui.briggsRankC = createRankStatusPanel('C', { size: 2.25 });
  ui.briggsRankC.mesh.visible = false;
  scene.add(ui.briggsRankC.mesh);

  ui.hunterRankB = createRankStatusPanel('B', { size: 2.75 });
  ui.hunterRankB.mesh.visible = false;
  scene.add(ui.hunterRankB.mesh);

  ui.questPanel = createQuestPanel(3.95, 2.72);
  ui.questPanel.mesh.visible = false;
  scene.add(ui.questPanel.mesh);

  ui.part2Card = createPart2Card(4.10, 1.68);
  ui.part2Card.mesh.visible = false;
  scene.add(ui.part2Card.mesh);

  ui.payoutRich = createPayoutPanel(true, 3.6, 1.88);
  ui.payoutRich.mesh.visible = false;
  scene.add(ui.payoutRich.mesh);

  ui.payoutPoor = createPayoutPanel(false, 3.6, 1.88);
  ui.payoutPoor.mesh.visible = false;
  scene.add(ui.payoutPoor.mesh);

  ui.wallClock = createNeonClockPanel(2.65, 1.20);
  ui.wallClock.mesh.visible = false;
  scene.add(ui.wallClock.mesh);

  // Split halves + 24 shattering lightning shards for Climax 15C E-Rank Panel Fracture!
  const shatterGroup = new THREE.Group();
  shatterGroup.visible = false;
  const halfGeoL = new THREE.PlaneGeometry(1.68, 1.65);
  const uvL = halfGeoL.attributes.uv;
  for (let i = 0; i < uvL.count; i++) uvL.setX(i, uvL.getX(i) * 0.5);
  const halfGeoR = new THREE.PlaneGeometry(1.68, 1.65);
  const uvR = halfGeoR.attributes.uv;
  for (let i = 0; i < uvR.count; i++) uvR.setX(i, 0.5 + uvR.getX(i) * 0.5);
  const shHalfL = new THREE.Mesh(halfGeoL, ui.garyRankE.mat);
  const shHalfR = new THREE.Mesh(halfGeoR, ui.garyRankE.mat);
  shHalfL.userData.ignoreSightline = true;
  shHalfR.userData.ignoreSightline = true;
  shatterGroup.add(shHalfL, shHalfR);

  const shardMatGold = new THREE.MeshBasicMaterial({ color: 0xffe45c, side: THREE.DoubleSide });
  const shardMatCyan = new THREE.MeshBasicMaterial({ color: 0x4de8ff, side: THREE.DoubleSide });
  const shatterShards = [];
  for (let i = 0; i < 24; i++) {
    const s = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.08 + (i % 3) * 0.045, 0),
      i % 2 === 0 ? shardMatGold : shardMatCyan,
    );
    s.userData = {
      vx: Math.cos((i / 24) * Math.PI * 2) * (2.6 + (i % 4) * 1.15),
      vy: Math.sin((i / 24) * Math.PI * 2) * (2.2 + (i % 3) * 1.10) + 1.0,
      vz: 1.5 + (i % 5) * 0.75,
      spin: 5.5 + (i % 4) * 3.0,
      ignoreSightline: true,
    };
    shatterGroup.add(s);
    shatterShards.push(s);
  }
  scene.add(shatterGroup);
  refs.shatterGroup = shatterGroup;
  refs.shHalfL = shHalfL;
  refs.shHalfR = shHalfR;
  refs.shatterShards = shatterShards;

  // ==========================================================================
  // SET 1: RAINY CITY GATE AVENUE (Sc 01 & Sc 06)
  // ==========================================================================
  {
    const g = new THREE.Group();
    const mAsph = pbr.get('city_asphalt', 7, 7, { nrm: 1.35, roughness: 0.34, ao: 0.90 });
    const mMud  = pbr.get('mud_puddle', 5, 5, { nrm: 1.30, roughness: 0.28, ao: 0.85 });
    const mBrick = pbr.get('alley_brick', 3, 5, { nrm: 1.35, color: 0x52647e, ao: 0.90 });
    const mStone = pbr.get('dungeon_stone', 2, 3, { nrm: 1.45, ao: 0.95 });

    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(58, 64)), mAsph);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);

    // Wet muddy staging strip near the Gate
    const mudStrip = new THREE.Mesh(withAO(new THREE.PlaneGeometry(24, 16)), mMud);
    mudStrip.rotation.x = -Math.PI * 0.5;
    mudStrip.position.set(0, 0.012, -2.5);
    mudStrip.receiveShadow = true;
    g.add(mudStrip);

    // Animated rain puddle for Sc 01A opening reflection shot!
    const pudMat = createPuddleMaterial(0x0a1c36, 0x38d8ff);
    animatedShaders.push(pudMat);
    const pud = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 5.2), pudMat);
    pud.rotation.x = -Math.PI * 0.5;
    pud.position.set(0.0, 0.022, 3.6);
    pud.userData.ignoreSightline = true;
    g.add(pud);

    // Mud splash beads for Sc 06B 80 kg pack impact!
    const mBead = new THREE.MeshStandardMaterial({ color: 0x3c4a5c, roughness: 0.25, metalness: 0.2 });
    refs.gateSplash = [];
    for (let i = 0; i < 18; i++) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.065 + (i % 3) * 0.025, 8, 6), mBead);
      sp.visible = false;
      sp.userData = { ang: (i / 18) * Math.PI * 2, spd: 1.6 + (i % 4) * 0.65, vy: 2.5 + (i % 3) * 0.85, ignoreSightline: true };
      g.add(sp);
      refs.gateSplash.push(sp);
    }

    // Flanking neon city towers & glowing windows framing the barricaded avenue
    const mWinC = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const mWinA = new THREE.MeshBasicMaterial({ color: 0xffb84d });
    for (const sx of [-11.5, 11.5]) {
      addBox(g, 6.2, 24.0, 26.0, mBrick, sx, 12.0, -5.0, 0, 0, 0, false, true);
      for (let wy = 3.5; wy <= 17.5; wy += 3.2) {
        for (let wz = -13.0; wz <= 5.0; wz += 4.2) {
          const wMat = ((wy + wz) % 3 === 0) ? mWinA : mWinC;
          addBox(g, 0.16, 1.5, 2.0, wMat, sx > 0 ? sx - 3.12 : sx + 3.12, wy, wz, 0, 0, 0, false, false);
        }
      }
    }

    // Cracked stone Gate Portal Arch + Towering Swirling Cyan v5 Dimensional Vortex!
    for (const sx of [-5.2, 5.2]) {
      addCyl(g, 0.85, 1.05, 12.2, 10, mStone, sx, 6.1, -11.2);
      addBox(g, 2.4, 0.9, 2.4, mStone, sx, 0.45, -11.2);
    }
    addBox(g, 13.0, 1.6, 2.4, mStone, 0, 12.5, -11.2);

    const gateVFX = createDimensionalPortalVFX({ preset: 'cyan', radius: 5.2, lightIntensity: 20.0 });
    gateVFX.group.position.set(0, 5.8, -10.8);
    gateVFX.group.traverse((o) => { o.userData.ignoreSightline = true; });
    g.add(gateVFX.group);
    vfx.cityGate = gateVFX;

    // Streetlamps flanking the road
    const mPole = new THREE.MeshStandardMaterial({ color: 0x202836, roughness: 0.45, metalness: 0.72 });
    for (const [lx, lz] of [[-6.8, 3.0], [6.8, 3.0], [-6.8, -5.5], [6.8, -5.5]]) {
      addCyl(g, 0.12, 0.16, 8.8, 8, mPole, lx, 4.4, lz);
      const lampGlow = createGlowSprite('#7dd3fc', 2.4, 0.52);
      lampGlow.position.set(lx > 0 ? lx - 0.7 : lx + 0.7, 8.4, lz);
      lampGlow.userData.ignoreSightline = true;
      g.add(lampGlow);
    }

    addGodRay(g, 0x38bdf8, 0.16, 1.8, 5.2, 15.0, 0, 5.8, -5.0, Math.PI * 0.42, 0, 0, animatedShaders);
    refs.cityRain = createDeterministicParticles(340, 0x9cd8ff, 0.10, 0.56, { x: 18, y: 15, z: 22 });
    g.add(refs.cityRain);

    g.visible = false;
    scene.add(g);
    sets.cityGate = g;
  }

  // ==========================================================================
  // SET 2: GUILD AWAKENING CRYSTAL HALL & COLOR-GRADIENT S->E RANK WALL (Sc 02-03)
  // ==========================================================================
  {
    const g = new THREE.Group();
    const mFloor = pbr.get('office_tile', 6, 6, { nrm: 0.85, roughness: 0.32, metalness: 0.10, color: 0xdce6f4 });
    const mWall  = pbr.get('office_tile', 3, 3, { color: 0x162238, roughness: 0.48, metalness: 0.25 });
    const mGold  = new THREE.MeshStandardMaterial({ color: 0xe6b84c, roughness: 0.24, metalness: 0.85 });
    const mChrome = new THREE.MeshStandardMaterial({ color: 0x9ab0c8, roughness: 0.22, metalness: 0.88 });

    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(36, 36)), mFloor);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);

    addBox(g, 26, 14, 0.8, mWall, 0, 7, -8.5, 0, 0, 0, false, true);
    addBox(g, 0.8, 14, 24, mWall, -11.5, 7, 0, 0, 0, 0, false, true);
    addBox(g, 0.8, 14, 24, mWall, 11.5, 7, 0, 0, 0, 0, false, true);

    // Architectural columns & overhead glowing ceiling panels
    for (const sx of [-6.8, 6.8]) {
      addBox(g, 1.3, 13.5, 1.3, mWall, sx, 6.75, -6.2);
      addBox(g, 1.42, 0.35, 1.42, mGold, sx, 0.20, -6.2);
      addBox(g, 1.42, 0.35, 1.42, mGold, sx, 11.2, -6.2);
    }
    for (const sz of [-4.5, 1.5]) {
      const lp = createCeilingLightPanel(5.8, 1.3, '#88d4ff');
      lp.position.set(0, 12.2, sz);
      g.add(lp);
    }

    // Centerpiece: Faceted Translucent AWAKENING CRYSTAL Pillar on Pedestal!
    const pedGrp = new THREE.Group();
    addCyl(pedGrp, 1.45, 1.75, 0.42, 8, mChrome, 0, 0.21, 0);
    addCyl(pedGrp, 1.12, 1.28, 1.15, 8, mWall, 0, 0.96, 0);
    addCyl(pedGrp, 1.20, 1.20, 0.14, 8, mGold, 0, 1.56, 0);

    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x9ce8ff, emissive: 0x2299dd, emissiveIntensity: 0.72,
      roughness: 0.10, metalness: 0.20, transparent: true, opacity: 0.82,
    });
    const crystalMesh = new THREE.Mesh(new THREE.OctahedronGeometry(1.18, 0), crystalMat);
    crystalMesh.scale.set(0.88, 2.35, 0.88);
    crystalMesh.position.set(0, 3.85, 0);
    crystalMesh.castShadow = true;
    pedGrp.add(crystalMesh);

    // Inner Gold Spark Vein Core (Clue 1: explodes bright gold at t=20.97s for 3 frames!)
    const goldCoreMat = new THREE.MeshBasicMaterial({ color: 0xffd84d, transparent: true, opacity: 0.0 });
    const goldCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), goldCoreMat);
    goldCore.scale.set(0.75, 2.10, 0.75);
    goldCore.position.set(0, 3.85, 0);
    goldCore.userData.ignoreSightline = true;
    pedGrp.add(goldCore);

    // Neutral white radial glow sprite so material.color dynamically tints to exact B-Rank Violet / Gold Clue / Grey Lock!
    const crystalHalo = createGlowSprite('#ffffff', 4.6, 0.44);
    crystalHalo.material.color.setHex(0x38bdf8);
    crystalHalo.position.set(0, 3.85, 0);
    crystalHalo.userData.ignoreSightline = true;
    pedGrp.add(crystalHalo);

    pedGrp.position.set(0, 0, -1.6);
    g.add(pedGrp);
    refs.crystalGrp = pedGrp;
    refs.crystalMat = crystalMat;
    refs.crystalGoldCore = goldCore;
    refs.crystalHalo = crystalHalo;

    // Towering Container-less Pure Floating Rank Letters S -> A -> B -> C -> D -> E (Sc 03A!)
    ui.rankLadder = createRankLadderPanel(4.2, 9.2);
    ui.rankLadder.mesh.position.set(0, 5.2, -7.8);
    g.add(ui.rankLadder.mesh);

    // AI-Illustrated Gold Winged Hunter Guild Crest centered on the Awakening Hall back wall (Sc 02!)
    const hallCrest = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 3.4),
      new THREE.MeshBasicMaterial({ map: iconGuildTex, transparent: true, opacity: 0.90, depthWrite: false }),
    );
    hallCrest.position.set(0, 8.4, -7.85);
    hallCrest.userData.ignoreSightline = true;
    g.add(hallCrest);
    refs.hallGuildCrest = hallCrest;

    const hallGodRay = addGodRay(g, 0x8be4ff, 0.16, 1.6, 3.8, 13.0, 0, 6.2, -1.6, 0, 0, 0, animatedShaders);
    refs.hallGodRayMat = hallGodRay.material;
    refs.hallDust = createDeterministicParticles(70, 0xbbeeff, 0.08, 0.44, { x: 12, y: 10, z: 12 });
    g.add(refs.hallDust);

    g.visible = false;
    scene.add(g);
    sets.awakeningHall = g;
  }

  // ==========================================================================
  // SET 3: 5:30 AM LEAKY TENEMENT ROOM / 11:42 & 11:47 CAPSULE ROOM (Sc 04, 12, 14, 15)
  // ==========================================================================
  {
    const g = new THREE.Group();
    const mWood = pbr.get('noble_wood', 3, 3, { color: 0x4d413a, roughness: 0.84, ao: 0.90 });
    const mWall = pbr.get('alley_brick', 2, 2, { color: 0x353c4a, roughness: 0.90, ao: 0.92 });
    const mFrame = new THREE.MeshStandardMaterial({ color: 0x161b24, roughness: 0.65 });

    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(22, 22)), mWood);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);

    addBox(g, 18, 11, 0.6, mWall, 0, 5.5, -6.6, 0, 0, 0, false, true);
    addBox(g, 0.6, 11, 18, mWall, -7.0, 5.5, 0, 0, 0, 0, false, true);
    addBox(g, 0.6, 11, 18, mWall, 7.0, 5.5, 0, 0, 0, 0, false, true);

    // Rain-streaked apartment window with midnight-blue moonlight glow
    const mWin = new THREE.MeshStandardMaterial({ color: 0x2c649c, emissive: 0x184276, emissiveIntensity: 1.05, roughness: 0.16 });
    addBox(g, 4.4, 3.8, 0.16, mWin, 2.5, 5.2, -6.28, 0, 0, 0, false, false);
    addBox(g, 4.6, 0.18, 0.26, mFrame, 2.5, 5.2, -6.18);
    addBox(g, 0.18, 4.0, 0.26, mFrame, 2.5, 5.2, -6.18);
    addBox(g, 4.8, 0.22, 0.42, mFrame, 2.5, 3.25, -6.10);

    // Taped 'RENT OVERDUE' wall notices + unpaid bills decal
    const billTex = texLoader.load(`${DECAL_BASE}/unpaid_bills.png`);
    billTex.colorSpace = THREE.SRGBColorSpace;
    const mBill = new THREE.MeshStandardMaterial({ map: billTex, roughness: 0.85 });
    for (const [bx, by, rz] of [[-2.9, 3.1, 0.08], [-1.9, 2.8, -0.10], [-2.5, 2.1, 0.04]]) {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(0.90, 1.12), mBill);
      b.position.set(bx, by, -6.24);
      b.rotation.z = rz;
      b.userData.ignoreSightline = true;
      g.add(b);
    }
    const rentSign = makeDiegeticSign('RENT OVERDUE', 'FINAL NOTICE', ['#ff3858', '#ff9466', '#ffe4b5'], '#ff4264', 2.25, 0.78);
    rentSign.position.set(-2.3, 4.10, -6.22);
    g.add(rentSign);
    refs.aptRentSign = rentSign;

    // Bare worn mattress on right (hidden when capsule sits center in Sc 12/14/15)
    const mMat = new THREE.MeshStandardMaterial({ color: 0x323b4d, roughness: 0.88 });
    const mattress = addBox(g, 3.6, 0.65, 5.4, mMat, 2.8, 0.325, -0.4);
    refs.aptMattress = mattress;

    // Tin bucket + falling animated water droplet + ripple ring (Sc 04A!)
    const mTin = new THREE.MeshStandardMaterial({ color: 0x7c8a9a, roughness: 0.36, metalness: 0.78 });
    const bucketGrp = new THREE.Group();
    addCyl(bucketGrp, 0.56, 0.42, 0.92, 16, mTin, 0, 0.46, 0);
    const mWater = new THREE.MeshStandardMaterial({ color: 0x26628a, emissive: 0x0e3454, emissiveIntensity: 0.55, roughness: 0.10 });
    const bWater = new THREE.Mesh(new THREE.CircleGeometry(0.50, 20), mWater);
    bWater.rotation.x = -Math.PI * 0.5;
    bWater.position.y = 0.78;
    bucketGrp.add(bWater);
    const droplet = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), new THREE.MeshBasicMaterial({ color: 0x9ce8ff }));
    droplet.position.set(0, 4.0, 0);
    droplet.userData.ignoreSightline = true;
    bucketGrp.add(droplet);
    const ripple = new THREE.Mesh(
      new THREE.RingGeometry(0.08, 0.14, 24),
      new THREE.MeshBasicMaterial({ color: 0x9ce8ff, transparent: true, opacity: 0.0, side: THREE.DoubleSide }),
    );
    ripple.rotation.x = -Math.PI * 0.5;
    ripple.position.y = 0.80;
    ripple.userData.ignoreSightline = true;
    bucketGrp.add(ripple);
    bucketGrp.position.set(-2.3, 0, -1.0);
    g.add(bucketGrp);
    refs.aptBucket = bucketGrp;
    refs.aptDroplet = droplet;
    refs.aptRipple = ripple;

    // Cold mist clouds for Sc 14 fallback (unused once Mount Hua cliffhanger is active)
    const mistPuffs = [];
    for (let i = 0; i < 10; i++) {
      const sp = createGlowSprite('#7ee8ff', 2.4 + (i % 3) * 0.65, 0.0);
      sp.userData = { sx: -1.8 + (i % 5) * 0.9, sz: -1.4 + Math.floor(i / 5) * 2.2, phase: i * 0.31, ignoreSightline: true };
      sp.visible = false;
      g.add(sp);
      mistPuffs.push(sp);
    }
    refs.aptMistPuffs = mistPuffs;

    g.visible = false;
    scene.add(g);
    sets.apartment = g;
  }

  // ==========================================================================
  // SET 4: GUILD DISPATCH HALL, VIP ARCH, PAYOUT TERMINALS & PUBLIC FIRING (Sc 05, 08, 09, 10)
  // ==========================================================================
  {
    const g = new THREE.Group();
    const mTile = pbr.get('office_tile', 7, 7, { nrm: 0.72, roughness: 0.34, ao: 0.72, color: 0xe6ecf4 });
    const mWall = new THREE.MeshStandardMaterial({ color: 0xd0dae6, roughness: 0.55 });
    const mSteel = new THREE.MeshStandardMaterial({ color: 0x3b485a, roughness: 0.30, metalness: 0.82 });
    const mDesk = new THREE.MeshStandardMaterial({ color: 0x1e2838, roughness: 0.38, metalness: 0.45 });

    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(44, 44)), mTile);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);

    addBox(g, 32, 13, 0.8, mWall, 0, 6.5, -9.2, 0, 0, 0, false, true);
    addBox(g, 0.8, 13, 30, mWall, -13.5, 6.5, 0, 0, 0, 0, false, true);
    addBox(g, 0.8, 13, 30, mWall, 13.5, 6.5, 0, 0, 0, 0, false, true);

    for (const sz of [-5.5, 0.5, 6.0]) {
      const lp = createCeilingLightPanel(7.5, 1.3, '#e4f2ff');
      lp.position.set(0, 11.8, sz);
      g.add(lp);
    }

    // Widened Biometric VIP Scanner Arch (8.0 units clear span: x = -6.6..+1.4 -> ZERO hunter pillar clipping!)
    const archGrp = new THREE.Group();
    const mArchGlow = new THREE.MeshBasicMaterial({ color: 0x34d399 });
    addBox(archGrp, 0.52, 6.8, 0.78, mSteel, -4.0, 3.4, 0);
    addBox(archGrp, 0.52, 6.8, 0.78, mSteel,  4.0, 3.4, 0);
    addBox(archGrp, 8.60, 0.58, 0.88, mSteel, 0, 6.8, 0);
    addBox(archGrp, 0.14, 6.2, 0.82, mArchGlow, -3.72, 3.25, 0, 0, 0, 0, false, false);
    addBox(archGrp, 0.14, 6.2, 0.82, mArchGlow,  3.72, 3.25, 0, 0, 0, 0, false, false);
    addBox(archGrp, 7.60, 0.14, 0.82, mArchGlow, 0, 6.46, 0, 0, 0, 0, false, false);
    const vipSign = makeDiegeticSign('VIP ACCESS — C+', 'CORE RATE: 48,000 CR', ['#34d399', '#a7f3d0', '#ffe14d'], '#34d399', 5.2, 1.38);
    vipSign.position.set(0, 7.95, 0.12);
    archGrp.add(vipSign);
    // AI-Illustrated Hunter Guild Winged Shield Crest crowning the VIP Arch!
    const archCrest = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.75),
      new THREE.MeshBasicMaterial({ map: iconGuildTex, transparent: true, depthWrite: false }),
    );
    archCrest.position.set(-3.45, 7.95, 0.18);
    archCrest.userData.ignoreSightline = true;
    archGrp.add(archCrest);
    const archCoreIcon = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 1.55),
      new THREE.MeshBasicMaterial({ map: iconCoreTex, transparent: true, depthWrite: false }),
    );
    archCoreIcon.position.set(3.45, 7.95, 0.18);
    archCoreIcon.userData.ignoreSightline = true;
    archGrp.add(archCoreIcon);
    archGrp.position.set(-2.6, 0, -4.6);
    g.add(archGrp);
    refs.guildVipArch = archGrp;

    // Cold Steel Porter Dispatch Rail (for Sc 05B!)
    const railGrp = new THREE.Group();
    for (const rx of [-4.2, -1.4, 1.4, 4.2]) addCyl(railGrp, 0.08, 0.08, 2.35, 10, mSteel, rx, 1.18, 0);
    addBox(railGrp, 9.0, 0.12, 0.12, mSteel, 0, 2.30, 0);
    addBox(railGrp, 9.0, 0.10, 0.10, mSteel, 0, 1.35, 0);
    const porterSign = makeDiegeticSign('PORTER DISPATCH', 'E-RANK QUEUE', ['#94a3b8', '#e2e8f0', '#64748b'], '#7090b0', 3.4, 0.95);
    porterSign.position.set(0, 3.25, -0.05);
    railGrp.add(porterSign);
    railGrp.position.set(2.4, 0, 1.2);
    g.add(railGrp);
    refs.guildPorterRail = railGrp;

    // Payout Counter Desk (visible in Sc 08!)
    const desk = addBox(g, 9.4, 1.85, 1.65, mDesk, 0, 0.925, -2.6);
    refs.guildDesk = desk;

    // Dented Silver Steel Canteen rolling cleanly into Boss's black shoe (Sc 09B!)
    const mCant = new THREE.MeshStandardMaterial({ color: 0xc2d0de, roughness: 0.24, metalness: 0.88 });
    const canteen = new THREE.Group();
    addCyl(canteen, 0.24, 0.24, 0.64, 16, mCant, 0, 0, 0, 0, 0, Math.PI * 0.5);
    addCyl(canteen, 0.11, 0.12, 0.16, 12, mSteel, 0.36, 0, 0, 0, 0, Math.PI * 0.5);
    canteen.position.set(-2.5, 0.24, 1.8);
    canteen.visible = false;
    canteen.userData.ignoreSightline = true;
    g.add(canteen);
    refs.guildCanteen = canteen;

    // Localized phone camera flash burst (crisp lens star without whiteout!)
    const flashSprite = createGlowSprite('#fffdf0', 1.65, 0.0);
    flashSprite.visible = false;
    flashSprite.userData.ignoreSightline = true;
    g.add(flashSprite);
    refs.phoneFlashSprite = flashSprite;

    // 18 Gleaming Silver Coins scattered across white guild tile (Sc 10A!)
    const mCoin = new THREE.MeshStandardMaterial({ color: 0xe6edf6, emissive: 0x304054, emissiveIntensity: 0.35, roughness: 0.18, metalness: 0.92 });
    refs.guildCoins = [];
    for (let i = 0; i < 18; i++) {
      const c = addCyl(g, 0.14, 0.14, 0.036, 14, mCoin, 0, 0.03, 1.0, 0, 0, 0, true, false);
      c.visible = false;
      c.userData = {
        sx: (Math.sin(i * 4.3 + 0.5)) * 2.55,
        sz: 0.65 + (Math.cos(i * 3.1 + 0.2)) * 1.95,
        spin: 7.0 + (i % 5) * 2.6,
        delay: (i % 6) * 0.055,
        ignoreSightline: true,
      };
      refs.guildCoins.push(c);
    }

    g.visible = false;
    scene.add(g);
    sets.guildHall = g;
  }

  // ==========================================================================
  // SET 5: SPLIT-TEMPERATURE DUNGEON CAVE (Warm Campfire vs. Cold Stone Shadows, Sc 07)
  // ==========================================================================
  {
    const g = new THREE.Group();
    const mCave = pbr.get('wet_cave_rock', 5, 5, { nrm: 1.55, ao: 0.95 });

    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(44, 44)), mCave);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);

    addBox(g, 28, 14, 3.2, mCave, 0, 7.0, -7.8, 0, 0, 0, false, true);
    addBox(g, 4.5, 13, 18, mCave, -11.2, 6.5, -1.0);
    addBox(g, 4.5, 13, 18, mCave,  11.2, 6.5, -1.0);
    for (let i = 0; i < 6; i++) {
      addCyl(g, 0.65, 0.12, 3.4 + (i % 3), 7, mCave, -6.5 + i * 2.6, 10.8, -4.6 + (i % 2) * 1.4);
    }

    // Warm crackling campfire on RIGHT (+1.75) for Briggs & Squad (cleanly framed in 9:16!)
    const mLog = new THREE.MeshStandardMaterial({ color: 0x3b2316, roughness: 0.9 });
    const mEmber = new THREE.MeshStandardMaterial({ color: 0xff6618, emissive: 0xff5208, emissiveIntensity: 2.0 });
    addBox(g, 1.35, 0.24, 0.26, mLog, 1.75, 0.16, -0.35, 0, 0.5, 0.12);
    addBox(g, 1.35, 0.24, 0.26, mLog, 1.75, 0.18, -0.35, 0, -0.6, -0.1);
    addCyl(g, 0.62, 0.80, 0.22, 10, mEmber, 1.75, 0.12, -0.35, 0, 0, 0, false, false);

    const campFireVFX = createPowerAuraVFX({ preset: 'gold', radius: 0.56, height: 2.05, lightIntensity: 13.0 });
    campFireVFX.group.position.set(1.75, 0.15, -0.35);
    campFireVFX.group.traverse((o) => { o.userData.ignoreSightline = true; });
    g.add(campFireVFX.group);
    vfx.campFire = campFireVFX;

    // Cold blue rock seat on LEFT (-2.15) for Gary scrubbing blades in shadow!
    addBox(g, 1.85, 0.92, 1.45, mCave, -2.15, 0.46, 0.45, 0, 0.2, 0);

    // Glowing cyan dungeon crystals embedded in cold shadow cave wall
    const mCrys = new THREE.MeshStandardMaterial({ color: 0x4de0ff, emissive: 0x1680cc, emissiveIntensity: 1.4, roughness: 0.16 });
    for (const [cx, cy, cz, rz] of [[-5.0, 2.2, -4.6, -0.24], [-5.8, 1.6, -3.4, 0.30], [-3.4, 3.5, -5.6, -0.16]]) {
      addCyl(g, 0.04, 0.32, 2.3, 6, mCrys, cx, cy, cz, 0.12, 0, rz, false, false);
    }

    // Dull copper coin tossed beside Gary's knee (Sc 07C at t=71.17s!)
    const mCopper = new THREE.MeshStandardMaterial({ color: 0xd48b48, emissive: 0x3b2008, emissiveIntensity: 0.3, roughness: 0.32, metalness: 0.88 });
    const copperCoin = addCyl(g, 0.15, 0.15, 0.042, 14, mCopper, -1.4, 0.03, 1.35, 0, 0, 0, true, false);
    copperCoin.visible = false;
    copperCoin.userData.ignoreSightline = true;
    refs.caveCopperCoin = copperCoin;

    // Wiping cloth rag held in Gary's hand (Sc 07B!)
    const rag = addBox(g, 0.34, 0.09, 0.28, new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.92 }), -2.15, 1.75, 1.2);
    rag.visible = false;
    rag.userData.ignoreSightline = true;
    refs.caveRag = rag;

    refs.caveSparks = createDeterministicParticles(75, 0xffaa38, 0.11, 0.85, { x: 2.4, y: 5.5, z: 2.4 });
    refs.caveSparks.position.set(1.75, 0.5, -0.35);
    g.add(refs.caveSparks);

    g.visible = false;
    scene.add(g);
    sets.dungeonCave = g;
  }

  // ==========================================================================
  // SET 6: RAINY SCRAP ALLEY & CLUE 3 PLUM-BLOSSOM RIM MACRO (Sc 11A-11B)
  // ==========================================================================
  {
    const g = new THREE.Group();
    const mBrick = pbr.get('alley_brick', 3, 3, { nrm: 1.45, ao: 0.95 });
    const mAsph  = pbr.get('city_asphalt', 5, 5, { nrm: 1.25, roughness: 0.26 });

    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(34, 44)), mAsph);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);

    addBox(g, 1.8, 14, 28, mBrick, -6.2, 7, -2);
    addBox(g, 1.8, 14, 28, mBrick,  6.2, 7, -2);
    addBox(g, 14, 14, 1.8, mBrick, 0, 7, -12.5);

    const mDump = new THREE.MeshStandardMaterial({ color: 0x22322d, roughness: 0.72, metalness: 0.36 });
    addBox(g, 2.4, 2.0, 3.2, mDump, -3.8, 1.0, -4.8);
    addBox(g, 1.4, 1.1, 1.4, pbr.get('noble_wood', 1, 1, { color: 0x4c3c30 }), -3.4, 0.55, -1.6, 0, 0.3, 0);

    const alleyPudMat = createPuddleMaterial(0x06162a, 0x22d3ee);
    animatedShaders.push(alleyPudMat);
    const aPud = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), alleyPudMat);
    aPud.rotation.x = -Math.PI * 0.5;
    aPud.position.set(1.2, 0.02, -0.6);
    aPud.userData.ignoreSightline = true;
    g.add(aPud);

    // Clue 3 Macro Plate: High-Detail AI-Illustrated 5-Petal Crimson-Gold Mount Hua Plum Blossom Medallion on Brushed Steel!
    const steelBack = new THREE.Mesh(
      new THREE.PlaneGeometry(2.35, 2.35),
      pbr.get('capsule_steel', 1, 1, { nrm: 1.0, roughness: 0.42, metalness: 0.72, color: 0x48586e }),
    );
    steelBack.position.set(1.55, 1.65, 1.32);
    steelBack.visible = false;
    steelBack.userData.ignoreSightline = true;
    g.add(steelBack);
    refs.plumSteelBack = steelBack;

    const plumPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.62, 1.62),
      new THREE.MeshBasicMaterial({ map: iconPlumTex, transparent: true, side: THREE.DoubleSide }),
    );
    plumPlate.position.set(1.55, 1.65, 1.36);
    plumPlate.visible = false;
    plumPlate.userData.ignoreSightline = true;
    g.add(plumPlate);
    refs.plumPlate = plumPlate;

    const capGlow = createGlowSprite('#22d3ee', 5.4, 0.45);
    capGlow.position.set(1.5, 1.8, -2.0);
    capGlow.userData.ignoreSightline = true;
    g.add(capGlow);

    refs.alleyRain = createDeterministicParticles(300, 0x9ce0ff, 0.10, 0.58, { x: 11, y: 13, z: 16 });
    g.add(refs.alleyRain);

    g.visible = false;
    scene.add(g);
    sets.rainyAlley = g;
  }

  // ==========================================================================
  // SET 7: WET CONCRETE TENEMENT STAIRWELL (Sc 11C — Clue 2 Solo Capsule Haul)
  // ==========================================================================
  {
    const g = new THREE.Group();
    const mConc = pbr.get('dungeon_stone', 3, 3, { color: 0x5c6674, roughness: 0.68, ao: 0.92 });
    const mRail = new THREE.MeshStandardMaterial({ color: 0x262e3a, roughness: 0.45, metalness: 0.78 });

    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(24, 24)), mConc);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);

    addBox(g, 0.8, 14, 24, mConc, -4.6, 7, -1, 0, 0, 0, false, true);
    addBox(g, 0.8, 14, 24, mConc,  4.6, 7, -1, 0, 0, 0, false, true);
    addBox(g, 11, 14, 0.8, mConc, 0, 7, -9.5, 0, 0, 0, false, true);

    // 7 ascending wet concrete stairs
    for (let i = 0; i < 7; i++) {
      addBox(g, 8.6, 0.52 * (i + 1), 1.35, mConc, 0, 0.26 * (i + 1), 2.0 - i * 1.25);
    }
    addBox(g, 0.14, 0.14, 10.5, mRail, -3.9, 3.6, -1.6, 0.39, 0, 0);
    const stairLamp = createGlowSprite('#ffd480', 3.4, 0.58);
    stairLamp.position.set(3.4, 6.2, -3.8);
    stairLamp.userData.ignoreSightline = true;
    g.add(stairLamp);

    g.visible = false;
    scene.add(g);
    sets.stairwell = g;
  }

  // ==========================================================================
  // SET 8: SWIRLING INK MOUNTAIN TUNNEL VORTEX (Sc 12C)
  // ==========================================================================
  {
    const g = new THREE.Group();
    const inkMat = createInkMountainTunnelMaterial();
    animatedShaders.push(inkMat);
    refs.inkTunnelMat = inkMat;

    const bgPlane = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), inkMat);
    bgPlane.position.set(0, 0, -6.0);
    bgPlane.userData.ignoreSightline = true;
    g.add(bgPlane);

    refs.inkPetals = createDeterministicParticles(140, 0xff3b66, 0.18, 0.90, { x: 11, y: 14, z: 10 });
    g.add(refs.inkPetals);

    g.visible = false;
    scene.add(g);
    sets.inkTunnel = g;
  }

  // ==========================================================================
  // SET 9: MOONLIT MOUNT HUA SILK PAVILION & TERRACE (Sc 13A-13C)
  // ==========================================================================
  {
    const g = new THREE.Group();
    const mWood = pbr.get('noble_wood', 4, 4, { nrm: 1.0, ao: 0.80 });
    const mSilk = new THREE.MeshStandardMaterial({ color: 0x991b2e, roughness: 0.42, metalness: 0.08 });
    const mLacq = pbr.get('red_pillar_lacquer', 2, 4, { nrm: 0.6, roughness: 0.32 });
    const mGran = pbr.get('cliff_granite', 4, 4, { color: 0x3b485e, roughness: 0.85 });
    const mGold = new THREE.MeshStandardMaterial({ color: 0xe6be56, roughness: 0.25, metalness: 0.86 });

    const floor = new THREE.Mesh(withAO(new THREE.PlaneGeometry(36, 36)), mWood);
    floor.rotation.x = -Math.PI * 0.5;
    floor.receiveShadow = true;
    g.add(floor);

    // Carved mahogany four-poster Mount Hua bed draped in crimson silk!
    const bedGrp = new THREE.Group();
    addBox(bedGrp, 4.4, 1.15, 6.2, mWood, 0, 0.575, 0);
    addBox(bedGrp, 4.0, 0.35, 5.8, mSilk, 0, 1.25, 0);
    // Bolster pillow
    addCyl(bedGrp, 0.32, 0.32, 2.8, 12, mSilk, 0, 1.56, -2.2, 0, 0, Math.PI * 0.5);
    // 4 Red lacquer corner posts + gold finials + carved canopy rafters matching capsule silhouette!
    for (const [px, pz] of [[-2.05, -2.95], [2.05, -2.95], [-2.05, 2.95], [2.05, 2.95]]) {
      addCyl(bedGrp, 0.16, 0.18, 6.0, 10, mLacq, px, 3.0, pz);
      addCyl(bedGrp, 0.22, 0.22, 0.24, 10, mGold, px, 5.95, pz);
    }
    addBox(bedGrp, 4.6, 0.36, 6.5, mWood, 0, 6.05, 0);
    // Side crimson silk curtains draped gracefully along back posts
    addBox(bedGrp, 0.14, 4.6, 5.8, mSilk, -2.10, 3.55, 0);
    addBox(bedGrp, 4.1, 1.1, 0.16, mSilk, 0, 5.30, -2.95);
    bedGrp.position.set(0, 0, 0);
    g.add(bedGrp);
    refs.mountHuaBed = bedGrp;

    // 3 Concentric Breathing Golden Qi Meridian Rings floating over sleeping Gary's chest (Sc 13B!)
    const qiRings = [];
    const qiRingMat = new THREE.MeshBasicMaterial({
      color: 0xffd84d, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(new THREE.RingGeometry(0.65 + i * 0.42, 0.74 + i * 0.42, 48), qiRingMat.clone());
      r.rotation.x = -Math.PI * 0.5;
      r.position.set(0, 2.15 + i * 0.24, 0.1);
      r.userData.ignoreSightline = true;
      g.add(r);
      qiRings.push(r);
    }
    refs.qiRings = qiRings;

    // Open wooden lattice screen framing the misty moonlit Mount Hua Terrace (right-back!)
    for (const sx of [4.8, 12.0]) addCyl(g, 0.28, 0.30, 9.6, 10, mLacq, sx, 4.8, -5.8);
    addBox(g, 8.2, 0.46, 0.52, mWood, 8.4, 9.3, -5.8);
    addBox(g, 8.2, 0.95, 0.28, mWood, 8.4, 0.48, -10.8); // terrace balustrade behind Mount Hua cliffhanger

    // AI-Illustrated Carved Crimson-Gold Mount Hua Plum Blossom Plaque crowning the Pavilion Archway!
    const huaPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(2.15, 2.15),
      new THREE.MeshBasicMaterial({ map: iconPlumTex, transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    );
    huaPlaque.position.set(8.4, 7.85, -5.52);
    huaPlaque.userData.ignoreSightline = true;
    g.add(huaPlaque);

    // Moonlit Mount Hua Sect Cliffhanger Centerpiece (Sc 15):
    // 1. Rotating AI-Illustrated Molten-Gold Qi Meridian Lotus-Sword Seal behind Murim Gary!
    const qiSeal = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 5.6),
      new THREE.MeshBasicMaterial({
        map: iconQiSealTex, transparent: true, opacity: 0.0,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      }),
    );
    qiSeal.position.set(7.4, 3.85, -9.15);
    qiSeal.userData.ignoreSightline = true;
    g.add(qiSeal);
    refs.mountHuaQiSeal = qiSeal;

    // 2. Dual Raging Awakening Auras (Molten Gold + Neon Quest Blue) tightly centered BEHIND Murim Gary (never overlapping Master Tom!)
    const wakeAura = createPowerAuraVFX({ preset: 'gold', radius: 1.60, height: 4.8, lightIntensity: 11.5 });
    wakeAura.group.position.set(7.4, 0.25, -8.85);
    wakeAura.group.visible = false;
    wakeAura.group.traverse((o) => { o.userData.ignoreSightline = true; });
    g.add(wakeAura.group);
    vfx.wakeAura = wakeAura;

    const wakeAuraBlue = createPowerAuraVFX({ preset: 'cyan', radius: 1.85, height: 5.0, lightIntensity: 9.5 });
    wakeAuraBlue.group.position.set(7.4, 0.20, -9.25);
    wakeAuraBlue.group.visible = false;
    wakeAuraBlue.group.traverse((o) => { o.userData.ignoreSightline = true; });
    g.add(wakeAuraBlue.group);
    vfx.wakeAuraBlue = wakeAuraBlue;

    // 3. Swirling Crimson Mount Hua Plum Petals + Rising Golden Embers for Sc 14 & Sc 15!
    refs.huaSwirlPetals = createDeterministicParticles(140, 0xff426a, 0.16, 0.86, { x: 14, y: 10, z: 14 });
    refs.huaSwirlPetals.position.set(7.4, 0.0, -7.8);
    refs.huaSwirlPetals.visible = false;
    g.add(refs.huaSwirlPetals);

    refs.aptEmbers = createDeterministicParticles(110, 0xffd84d, 0.12, 0.88, { x: 8, y: 9, z: 8 });
    refs.aptEmbers.position.set(7.4, 0.0, -7.8);
    refs.aptEmbers.visible = false;
    g.add(refs.aptEmbers);

    // Sword humming glow halo beside bed (Sc 14B!)
    const swordGlow = createGlowSprite('#ffd84d', 2.4, 0.0);
    swordGlow.position.set(-1.65, 1.52, 0.45);
    swordGlow.userData.ignoreSightline = true;
    g.add(swordGlow);
    refs.huaSwordGlow = swordGlow;

    // Moonlit granite mountain silhouettes + glowing full silver moon!
    addBox(g, 14, 12, 5, mGran, 4.0, 4.5, -24.0, 0, 0.25, 0.14, false, false);
    addBox(g, 16, 16, 6, mGran, 14.5, 6.0, -28.0, 0, -0.20, -0.12, false, false);
    const moon = new THREE.Mesh(
      new THREE.CircleGeometry(3.4, 32),
      new THREE.MeshBasicMaterial({ color: 0xf4f8ff }),
    );
    moon.position.set(9.8, 12.2, -32.0);
    moon.userData.ignoreSightline = true;
    g.add(moon);
    const moonHalo = createGlowSprite('#b8d8ff', 13.0, 0.46);
    moonHalo.position.set(9.8, 12.2, -31.8);
    moonHalo.userData.ignoreSightline = true;
    g.add(moonHalo);

    addGodRay(g, 0xd8ecff, 0.16, 1.8, 4.6, 14.0, 3.2, 5.8, -3.2, 0.35, 0, 0.28, animatedShaders);
    refs.huaPetals = createDeterministicParticles(95, 0xffd866, 0.11, 0.68, { x: 14, y: 10, z: 14 });
    g.add(refs.huaPetals);

    g.visible = false;
    scene.add(g);
    sets.mountHua = g;
  }

  // ==========================================================================
  // SET 10: PURE BLACKOUT VOID WITH SINGLE SLOW CRIMSON PLUM PETAL (Silence Drops #1 & #2)
  // ==========================================================================
  {
    const g = new THREE.Group();
    const petalGeo = new THREE.CircleGeometry(0.28, 12);
    petalGeo.scale(1.35, 0.78, 1.0);
    const petal = new THREE.Mesh(
      petalGeo,
      new THREE.MeshStandardMaterial({ color: 0xe6264c, emissive: 0x6b0c22, emissiveIntensity: 0.72, roughness: 0.38, side: THREE.DoubleSide }),
    );
    petal.userData.ignoreSightline = true;
    g.add(petal);
    refs.voidPetal = petal;

    g.visible = false;
    scene.add(g);
    sets.voidSilence = g;
  }

  return { sets, animatedShaders, refs, ui, vfx };
}
