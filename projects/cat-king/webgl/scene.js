// =============================================================================
// IN THIS TOWN: CAT KING — FULL 3-MINUTE ANIMATED v5 ANIME-ROBLOX 3D TIMELINE
// =============================================================================
// Millisecond-synced to vo-words.json (`SEG`), with:
//   - Native 1080x1920 container-less channel karaoke captions + subtle Subscribe pill
//   - Fast glScale (0.67x) WebGL + Quarter-Res 2D Screen-Space Bloom + B&W Impact Flashes
//   - 4 Ultra-Detailed Sets (Crownfall Hallway, Midnight Belltower Roof, Colosseum Arena, Relic Vault)
//   - All 5 v5 Anime-Roblox GLB Characters (clear glowing hex badges 0.0/S/SS/SOV/KING)
//   - All 6 Bespoke 3D Hero Models (SootKitten, Articulated FlameTiger, Eggs, FounderStatue, ScannerPodium)
//   - Automated Raycaster Camera-Occlusion Guard (`auditCameraSightline`)!

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  createPowerAuraVFX,
  createDimensionalPortalVFX,
  createGlowSprite,
  createCeilingLightPanel,
} from '/assets/vfx/anime_power_vfx.js';

const params = new URLSearchParams(location.search);
const GL_SCALE = Math.max(0.45, Math.min(1.0, parseFloat(params.get('glscale') || '0.67')));
const FAST_SHADOW = params.get('fastshadow') === '1';

const W = 1080, H = 1920;
const GW = Math.round(W * GL_SCALE), GH = Math.round(H * GL_SCALE);

const outCanvas = document.getElementById('out');
outCanvas.width = W; outCanvas.height = H;
const outCtx = outCanvas.getContext('2d');

const glCanvas = document.createElement('canvas');
glCanvas.width = GW; glCanvas.height = GH;

const bloomCanvas = document.createElement('canvas');
bloomCanvas.width = 180; bloomCanvas.height = 320;
const bloomCtx = bloomCanvas.getContext('2d');

const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(GW, GH, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = FAST_SHADOW ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 160);

// Helpers
const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIO = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

const texLoader = new THREE.TextureLoader();
const loadTex = (url, srgb = true) => new Promise((res, rej) => {
  texLoader.load(url, (t) => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; res(t); }, undefined, rej);
});
const loadImg = (url) => new Promise((res, rej) => {
  const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url;
});

// =============================================================================
// LIGHTS & PROCEDURAL TEXTURES
// =============================================================================

const hemi = new THREE.HemisphereLight('#b8d0f4', '#1d2234', 0.85);
scene.add(hemi);

const keyLight = new THREE.DirectionalLight('#fff4e4', 1.65);
keyLight.position.set(6.5, 13.0, 8.0);
keyLight.castShadow = true;
const sRes = FAST_SHADOW ? 512 : 1024;
keyLight.shadow.mapSize.set(sRes, sRes);
keyLight.shadow.camera.left = -12; keyLight.shadow.camera.right = 12;
keyLight.shadow.camera.top = 12; keyLight.shadow.camera.bottom = -12;
keyLight.shadow.bias = -0.0008;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight('#7ec2ff', 0.72);
fillLight.position.set(-7.0, 6.0, 5.0);
scene.add(fillLight);

function makeHallTileTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#7e8ba0'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#3f495c'; g.lineWidth = 5;
  for (let i = 0; i <= 4; i++) {
    g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 18); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeSlateRoofTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#1e2536'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) {
    g.fillStyle = (y / 32) % 2 === 0 ? '#242d42' : '#1b2232';
    g.fillRect(0, y, 512, 30);
    g.strokeStyle = '#101520'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
    for (let x = ((y / 32) % 2) * 32; x < 512; x += 64) {
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// State containers
const TEX = {}, FACES = {}, CHARS = {}, PROPS = {}, SETS = {};
const CROWD = [];
let VO_WORDS = [], SEG = {}, DUR = 178.0, SUB_START = 115.0;
let auraCrimson, auraViolet, auraGold, portalCyan;
let holoScreenMesh, rainDrops = [], spectralEyesGroup, lanternLight, starlightOrb;
let lastFocusPt = new THREE.Vector3(0, 2.4, 0);

// =============================================================================
// CHARACTER RIG WRAPPER (CLEAR GLOWING HEX BADGE AT z=0.118 + BLINK/WALK/POSE!)
// =============================================================================

function wrapCharacterV5(gltfScene, skinHex, badgeDefaultTex, scale = 0.64) {
  const root = new THREE.Group();
  root.scale.setScalar(scale);
  root.add(gltfScene);

  const find = (re) => { let hit = null; gltfScene.traverse((o) => { if (!hit && re.test(o.name)) hit = o; }); return hit; };
  const torso    = find(/_v5_Torso$/);
  const head     = find(/_v5_Head$/);
  const headMesh = find(/_v5_HeadMesh$/);
  const armL     = find(/_v5_Arm_L$/);
  const armR     = find(/_v5_Arm_R$/);
  const legL     = find(/_v5_Leg_L$/);
  const legR     = find(/_v5_Leg_R$/);
  const crown    = find(/_v5_Crown$/);
  const badgeGrp = find(/_v5_RankBadge$/);

  gltfScene.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    if (/HexSigil/i.test(o.name)) { o.visible = false; return; }
    if (o.material && o.material.emissive && (o.material.emissive.r + o.material.emissive.g + o.material.emissive.b > 0.25)) {
      o.material.emissiveIntensity = 2.4;
    }
    if (/CoatPanel|Skirt|TorsoMesh|Sleeve/i.test(o.name) && TEX.coatWeave) {
      o.material = o.material.clone();
      o.material.roughnessMap = TEX.coatWeave;
    }
  });

  let faceCtx = null, faceTex = null, curFace = null;
  if (headMesh) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    faceCtx = c.getContext('2d');
    faceTex = new THREE.CanvasTexture(c);
    faceTex.colorSpace = THREE.SRGBColorSpace; faceTex.flipY = false;
    headMesh.material = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.40, metalness: 0.02 });
  }
  function setFace(img) {
    if (!faceCtx || !img || curFace === img) return;
    faceCtx.fillStyle = skinHex; faceCtx.fillRect(0, 0, 512, 512);
    faceCtx.drawImage(img, 0, 0, 512, 512);
    faceTex.needsUpdate = true; curFace = img;
  }

  let badgeMesh = null;
  if (badgeGrp) {
    badgeMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.68),
      new THREE.MeshBasicMaterial({ map: badgeDefaultTex, transparent: true, depthWrite: false }),
    );
    // z = 0.118 sits 100% unobstructed in front of the 0.10-deep hex bevel rim!
    badgeMesh.position.set(0, 0, 0.118);
    badgeGrp.add(badgeMesh);
  }
  function setBadge(tex) {
    if (badgeMesh && tex && badgeMesh.material.map !== tex) {
      badgeMesh.material.map = tex; badgeMesh.material.needsUpdate = true;
    }
  }

  const shoulderSocket = new THREE.Group();
  shoulderSocket.position.set(-1.32, 2.02, 0.06);
  if (torso) torso.add(shoulderSocket);

  root.visible = false;
  scene.add(root);

  function pose(t, cfg = {}) {
    const {
      x = 0, y = 0, z = 0, yaw = 0, sc = scale,
      walk = 0, strideAmp = 0.58, breatheAmp = 0.028,
      aLx = 0, aLz = 0.08, aRx = 0, aRz = -0.08,
      headX = 0, headY = 0, headZ = 0, lean = 0,
      crownVis = true, crownDropY = 0,
    } = cfg;
    root.visible = true;
    root.scale.setScalar(sc);
    const br = Math.sin(t * 2.8 + x) * breatheAmp;
    const wBob = walk ? Math.abs(Math.sin(walk * 2.8)) * 0.10 : 0;
    const s = walk ? Math.sin(walk * 2.8) * strideAmp : 0;
    root.position.set(x, y + wBob, z);
    root.rotation.set(0, yaw, 0);
    if (torso) {
      torso.position.y = 2.0 + br;
      torso.rotation.set(lean, -s * 0.18, 0);
    }
    if (head) head.rotation.set(headX + br * 0.6, headY, headZ);
    if (armL) armL.rotation.set(aLx - s * 0.65, 0, aLz);
    if (armR) armR.rotation.set(aRx + s * 0.65, 0, aRz);
    if (legL) legL.rotation.set(s, 0, 0);
    if (legR) legR.rotation.set(-s, 0, 0);
    if (crown) {
      crown.visible = crownVis;
      crown.position.y = 1.32 + crownDropY;
    }
  }

  return { root, torso, head, armL, armR, legL, legR, crown, badgeGrp, shoulderSocket, setFace, setBadge, pose };
}

// =============================================================================
// 4 ULTRA-DETAILED ARCHITECTURAL SETS
// =============================================================================

function buildSets() {
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e2b03a', roughness: 0.30, metalness: 0.82 });

  // --- SET 1: GILDED CROWNFALL ACADEMY HALLWAY ---
  const s1 = new THREE.Group(); s1.name = 'Set1_AcademyHallway'; SETS.hallway = s1; scene.add(s1);
  const hw = 10.6, hh = 10.2, hl = 40.0;
  const hFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(hw, hl),
    new THREE.MeshStandardMaterial({ map: makeHallTileTex(), roughness: 0.44, metalness: 0.08 }),
  );
  hFloor.rotation.x = -Math.PI / 2; hFloor.receiveShadow = true; s1.add(hFloor);
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.025, hl - 4), new THREE.MeshStandardMaterial({ color: '#6b1428', roughness: 0.85 }));
  carpet.position.set(0, 0.013, 0); carpet.receiveShadow = true; s1.add(carpet);
  for (const sx of [-1.45, 1.45]) {
    const tr = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, hl - 4), goldMat);
    tr.position.set(sx, 0.015, 0); s1.add(tr);
  }
  const wallMat = new THREE.MeshStandardMaterial({ color: '#394258', roughness: 0.76 });
  const pilMat  = new THREE.MeshStandardMaterial({ color: '#272f44', roughness: 0.62 });
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(hw, hl), new THREE.MeshStandardMaterial({ color: '#2d3548', roughness: 0.85 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = hh; s1.add(ceil);
  for (const sx of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(hl, hh), wallMat);
    w.position.set(sx * hw / 2, hh / 2, 0); w.rotation.y = -sx * Math.PI / 2; s1.add(w);
  }
  const backW = new THREE.Mesh(new THREE.PlaneGeometry(hw, hh), new THREE.MeshStandardMaterial({ color: '#252c40', roughness: 0.82 }));
  backW.position.set(0, hh / 2, -16.0); s1.add(backW);
  const sgBack = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 7.6), new THREE.MeshBasicMaterial({ map: TEX.stainedGlass }));
  sgBack.position.set(0, 5.2, -15.88); s1.add(sgBack);
  const sgLight = new THREE.PointLight('#ffd068', 9.0, 18, 1.4);
  sgLight.position.set(0, 5.2, -13.5); s1.add(sgLight);

  const lockerMat = new THREE.MeshStandardMaterial({ color: '#25325a', roughness: 0.44, metalness: 0.25 });
  const lockerVent = new THREE.MeshStandardMaterial({ color: '#141c34', roughness: 0.55 });
  for (let z = -14; z <= 12; z += 2.6) {
    for (const sx of [-1, 1]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.45, hh, 0.55), pilMat);
      pil.position.set(sx * (hw / 2 - 0.22), hh / 2, z); s1.add(pil);
    }
    const lk = new THREE.Mesh(new THREE.BoxGeometry(0.72, 4.2, 2.02), lockerMat);
    lk.position.set(hw / 2 - 0.42, 2.1, z + 1.3); s1.add(lk);
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 1.35), lockerVent);
    v.position.set(hw / 2 - 0.80, 3.45, z + 1.3); s1.add(v);
    const wain = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 2.10), new THREE.MeshStandardMaterial({ color: '#3b2434', roughness: 0.62 }));
    wain.position.set(-hw / 2 + 0.18, 1.6, z + 1.3); s1.add(wain);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 3.6), new THREE.MeshBasicMaterial({ map: TEX.stainedGlass }));
    win.position.set(-hw / 2 + 0.12, 5.6, z + 1.3); win.rotation.y = Math.PI / 2; s1.add(win);
  }
  for (let z = -12; z <= 10; z += 5.5) {
    const fl = createCeilingLightPanel(3.2, 1.3, '#e2f0ff');
    fl.position.set(0, hh - 0.06, z); s1.add(fl);
    const pl = new THREE.PointLight('#d8eaff', 6.8, 18, 1.4);
    pl.position.set(0, hh - 1.1, z); s1.add(pl);
  }

  // Holographic Floating Scanner Display Screen (shared across Hallway & Arena Callback!)
  holoScreenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.3),
    new THREE.MeshBasicMaterial({ map: TEX.scan9999, transparent: true, side: THREE.DoubleSide }),
  );
  holoScreenMesh.visible = false;
  scene.add(holoScreenMesh);

  // --- SET 2: STORMY MIDNIGHT BELLTOWER ROOFTOP ---
  const s2 = new THREE.Group(); s2.name = 'Set2_BelltowerRoof'; SETS.rooftop = s2; scene.add(s2);
  const roofFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 22),
    new THREE.MeshStandardMaterial({ map: makeSlateRoofTex(), roughness: 0.24, metalness: 0.22 }),
  );
  roofFloor.rotation.x = -Math.PI / 2; roofFloor.receiveShadow = true; s2.add(roofFloor);
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#2b3244', roughness: 0.78 });
  const paraBase = new THREE.Mesh(new THREE.BoxGeometry(18, 1.25, 0.72), stoneMat);
  paraBase.position.set(0, 0.62, -4.8); s2.add(paraBase);
  for (let x = -7.5; x <= 7.5; x += 2.1) {
    const mer = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.85, 0.78), stoneMat);
    mer.position.set(x, 1.65, -4.8); s2.add(mer);
  }
  const tower = new THREE.Mesh(new THREE.BoxGeometry(6.2, 13.5, 4.0), new THREE.MeshStandardMaterial({ color: '#22283a', roughness: 0.80 }));
  tower.position.set(0, 6.75, -9.2); s2.add(tower);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(4.4, 5.2, 4), new THREE.MeshStandardMaterial({ color: '#181e2c', roughness: 0.72 }));
  spire.position.set(0, 16.0, -9.2); spire.rotation.y = Math.PI / 4; s2.add(spire);
  const clockRim = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.16, 12, 28), goldMat);
  clockRim.position.set(0, 8.6, -7.12); s2.add(clockRim);
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(1.58, 28), new THREE.MeshBasicMaterial({ color: '#ffe8a8' }));
  clockFace.position.set(0, 8.6, -7.15); s2.add(clockFace);
  const clockGlow = createGlowSprite('#ffd278', 6.5, 0.36);
  clockGlow.position.set(0, 8.6, -6.8); s2.add(clockGlow);

  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.95, 1.05), new THREE.MeshStandardMaterial({ color: '#4c3222', roughness: 0.85 }));
  crate.position.set(1.55, 0.475, -0.45); crate.rotation.y = 0.28; crate.castShadow = true; s2.add(crate);
  const lantBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.42, 6), new THREE.MeshBasicMaterial({ color: '#ffdf88' }));
  lantBody.position.set(1.55, 1.18, -0.45); s2.add(lantBody);
  const lantCap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.20, 6), new THREE.MeshStandardMaterial({ color: '#242022', roughness: 0.4, metalness: 0.7 }));
  lantCap.position.set(1.55, 1.46, -0.45); s2.add(lantCap);
  const lantHalo = createGlowSprite('#ffbe44', 2.4, 0.60);
  lantHalo.position.set(1.55, 1.18, -0.45); s2.add(lantHalo);
  lanternLight = new THREE.PointLight('#ffbe58', 13.0, 12.0, 1.5);
  lanternLight.position.set(1.55, 1.45, -0.25); s2.add(lanternLight);

  for (let i = 0; i < 16; i++) {
    const bx = -14 + i * 1.9 + ((i * 13) % 5) * 0.2;
    if (Math.abs(bx) < 3.6) continue;
    const bh = 2.5 + ((i * 29) % 7) * 0.7;
    const bld = new THREE.Mesh(new THREE.BoxGeometry(1.5, bh, 1.5), new THREE.MeshStandardMaterial({ color: '#141a2a', roughness: 0.9 }));
    bld.position.set(bx, bh / 2 - 2.0, -14.5 - (i % 3) * 2.5); s2.add(bld);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.52), new THREE.MeshBasicMaterial({ color: '#ffd984' }));
    win.position.set(bx, bh * 0.5 - 1.5, -13.7 - (i % 3) * 2.5); s2.add(win);
  }

  const rainMat = new THREE.MeshBasicMaterial({ color: '#b8dcff', transparent: true, opacity: 0.42, depthWrite: false });
  const rainGeo = new THREE.BoxGeometry(0.022, 1.15, 0.022);
  for (let i = 0; i < 65; i++) {
    const r = new THREE.Mesh(rainGeo, rainMat);
    const bx = ((i * 37) % 100 - 50) * 0.16;
    const bz = ((i * 23) % 100 - 50) * 0.12;
    const ph = ((i * 53) % 100) / 100;
    r.rotation.z = -0.18;
    s2.add(r);
    rainDrops.push({ mesh: r, bx, bz, ph });
  }

  // --- SET 3: GRAND MARBLE COLOSSEUM RANK ARENA ---
  const s3 = new THREE.Group(); s3.name = 'Set3_ColosseumArena'; SETS.arena = s3; scene.add(s3);
  const arenaFloor = new THREE.Mesh(
    new THREE.CircleGeometry(15.5, 48),
    new THREE.MeshStandardMaterial({ map: TEX.arenaRunes, roughness: 0.42, metalness: 0.12 }),
  );
  arenaFloor.rotation.x = -Math.PI / 2; arenaFloor.receiveShadow = true; s3.add(arenaFloor);
  const marbleMat = new THREE.MeshStandardMaterial({ color: '#566078', roughness: 0.58 });
  const marbleDk  = new THREE.MeshStandardMaterial({ color: '#2e3548', roughness: 0.65 });
  const bannerMat = new THREE.MeshStandardMaterial({ color: '#7a142c', roughness: 0.72, side: THREE.DoubleSide });
  for (let tier = 0; tier < 3; tier++) {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(14.5 + tier * 1.9, 13.6 + tier * 1.9, 1.4, 32, 1, true),
      tier % 2 === 0 ? marbleDk : marbleMat,
    );
    ring.position.y = 0.7 + tier * 1.35; ring.material.side = THREE.DoubleSide; s3.add(ring);
  }
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2, r = 13.8;
    const px = Math.sin(ang) * r, pz = Math.cos(ang) * r;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 11.5, 12), marbleMat);
    col.position.set(px, 5.75, pz); s3.add(col);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.52, 0.55, 10), goldMat);
    bowl.position.set(px, 11.6, pz); s3.add(bowl);
    const fl = createGlowSprite('#ff9828', 3.4, 0.72); fl.position.set(px, 12.2, pz); s3.add(fl);
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 4.2), bannerMat);
    ban.position.set(px * 0.92, 7.6, pz * 0.92); ban.lookAt(0, 7.6, 0); s3.add(ban);
  }
  const balc = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.0, 3.2), marbleDk); balc.position.set(0, 4.9, -11.5); s3.add(balc);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.95, 0.24), goldMat); rail.position.set(0, 5.85, -10.0); s3.add(rail);

  spectralEyesGroup = new THREE.Group();
  const eyeGlowMat = new THREE.MeshBasicMaterial({ color: '#ffdf64' });
  const eyeDot = new THREE.BoxGeometry(0.22, 0.11, 0.06);
  for (let i = 0; i < 24; i++) {
    const ang = Math.PI + ((i / 23) - 0.5) * 1.9;
    const r = 11.2 + (i % 3) * 1.1;
    const y = 1.6 + ((i * 37) % 10) * 0.62;
    const pair = new THREE.Group();
    pair.position.set(Math.sin(ang) * r, y, Math.cos(ang) * r); pair.lookAt(0, y, 0);
    const eL = new THREE.Mesh(eyeDot, eyeGlowMat); eL.position.x = -0.18;
    const eR = new THREE.Mesh(eyeDot, eyeGlowMat); eR.position.x =  0.18;
    pair.add(eL, eR); spectralEyesGroup.add(pair);
  }
  spectralEyesGroup.visible = false; s3.add(spectralEyesGroup);

  // --- SET 4: RELIC EGG VAULT ---
  const s4 = new THREE.Group(); s4.name = 'Set4_RelicVault'; SETS.vault = s4; scene.add(s4);
  const vFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshStandardMaterial({ map: makeHallTileTex(), color: '#426080', roughness: 0.36, metalness: 0.2 }),
  );
  vFloor.rotation.x = -Math.PI / 2; vFloor.receiveShadow = true; s4.add(vFloor);
  for (let x = -6; x <= 6; x += 3) {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.70, 1.6, 8), new THREE.MeshStandardMaterial({ color: '#1b263c', roughness: 0.4 }));
    ped.position.set(x, 0.8, -3.5); s4.add(ped);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.04, 10, 20), new THREE.MeshBasicMaterial({ color: '#42e0ff' }));
    ring.rotation.x = Math.PI / 2; ring.position.set(x, 1.62, -3.5); s4.add(ring);
  }
  const vaultBack = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), new THREE.MeshStandardMaterial({ color: '#112238', roughness: 0.8 }));
  vaultBack.position.set(0, 7, -8); s4.add(vaultBack);
  for (const sx of [-5.5, 5.5]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.6, 12, 1.6), new THREE.MeshStandardMaterial({ color: '#1c324e', roughness: 0.65 }));
    col.position.set(sx, 6, -6.5); s4.add(col);
  }

  starlightOrb = createGlowSprite('#ffe474', 2.4, 0.90);
  starlightOrb.visible = false; scene.add(starlightOrb);
}

function poseTiger(t, mode = 'stand') {
  const b = PROPS.tigerBones;
  PROPS.tiger.rotation.set(0, 0, 0);
  b.torso.position.set(0, 1.38 + Math.sin(t * 3.2) * 0.04, 0); b.torso.rotation.set(0, 0, 0);
  b.head.rotation.set(Math.sin(t * 2.5) * 0.04, 0, 0);
  b.jaw.rotation.set(0.24 + Math.max(0, Math.sin(t * 4.5)) * 0.22, 0, 0);
  b.legFL.position.set(-0.58, 1.22, 0.78); b.legFR.position.set(0.58, 1.22, 0.78);
  b.legBL.position.set(-0.52, 1.22, -0.78); b.legBR.position.set(0.52, 1.22, -0.78);
  const sw = Math.sin(t * 4.2) * 0.14;
  b.legFL.rotation.set(sw, 0, 0); b.legFR.rotation.set(-sw, 0, 0);
  b.legBL.rotation.set(-sw, 0, 0); b.legBR.rotation.set(sw, 0, 0);
  b.tail.rotation.set(0, Math.sin(t * 5.0) * 0.35, 0);
  if (mode === 'lunge') {
    b.torso.position.y = 1.95; b.torso.rotation.x = -0.22;
    b.head.rotation.x = 0.14; b.jaw.rotation.x = 0.56;
    b.legFL.rotation.x = -0.95; b.legFR.rotation.x = -0.82;
    b.legBL.rotation.x =  0.75; b.legBR.rotation.x =  0.85;
  } else if (mode === 'bow_flat') {
    const trem = Math.sin(t * 28.0) * 0.025;
    b.torso.position.y = 0.68 + trem; b.torso.rotation.x = 0.16;
    b.head.rotation.x = 0.44 + trem; b.jaw.rotation.x = 0.04;
    b.legFL.position.y = 0.56; b.legFR.position.y = 0.56;
    b.legBL.position.y = 0.56; b.legBR.position.y = 0.56;
    b.legFL.rotation.set(-1.38, 0.18, 0.22); b.legFR.rotation.set(-1.38, -0.18, -0.22);
    b.legBL.rotation.set( 1.38, 0.0,  0.15); b.legBR.rotation.set( 1.38,  0.0, -0.15);
    b.tail.rotation.set(-0.35, trem * 2.0, 0);
  }
}

function setKittenEye(blazing = false) {
  if (PROPS.kittenBlazeEye) PROPS.kittenBlazeEye.visible = blazing;
  if (PROPS.kittenCalmLid)  PROPS.kittenCalmLid.visible = !blazing;
}

function hideAll() {
  for (const s of Object.values(SETS)) s.visible = false;
  for (const c of Object.values(CHARS)) c.root.visible = false;
  for (const c of CROWD) c.root.visible = false;
  for (const id of ['kitten', 'tiger', 'decoyEgg', 'ashEgg', 'statue', 'podium']) {
    PROPS[id].visible = false;
    PROPS[id].scale.setScalar(1.0);
    PROPS[id].rotation.set(0, 0, 0);
    if (PROPS[id].parent !== scene) scene.add(PROPS[id]);
  }
  auraCrimson.update(0, 0);
  auraViolet.update(0, 0);
  auraGold.update(0, 0); auraGold.group.scale.setScalar(1.0);
  portalCyan.update(0, 0); portalCyan.group.scale.setScalar(1.0);
  holoScreenMesh.visible = false;
  holoScreenMesh.scale.setScalar(1.0);
  spectralEyesGroup.visible = false;
  starlightOrb.visible = false;
  setKittenEye(false);
}

// =============================================================================
// 17-BEAT TIMELINE CHOREOGRAPHY (EXACT SYNC TO VO-WORDS.JSON!)
// =============================================================================

function segProg(t, id) {
  const s = SEG[id];
  if (!s) return 0;
  return clamp((t - s.start) / Math.max(0.05, s.end - s.start));
}

function updateSceneAt(t) {
  hideAll();
  let bloom = 0.28, speedlines = false, impactFlash = 0, shakeAmp = 0;
  let speedlineColor = 'rgba(255, 226, 118, 0.52)';
  camera.fov = 42;

  const s01 = SEG.s01, s02 = SEG.s02, s03 = SEG.s03, s04 = SEG.s04, s05 = SEG.s05,
        s06 = SEG.s06, s07 = SEG.s07, s08 = SEG.s08, d1 = SEG.drop_twist1,
        s09 = SEG.s09, s10 = SEG.s10, s11 = SEG.s11, s12 = SEG.s12, s13 = SEG.s13,
        s14 = SEG.s14, s15 = SEG.s15, d3 = SEG.drop_twist3, s16 = SEG.s16;

  // --- BEAT 1: CROWNFALL ACADEMY HALLWAY PUSH-IN ---
  if (t < s02.start) {
    const p = segProg(t, 's01');
    SETS.hallway.visible = true;
    scene.background = new THREE.Color('#1a2032'); scene.fog = new THREE.FogExp2('#1c2234', 0.022);
    hemi.color.set('#b8d0f4'); hemi.intensity = 0.85; keyLight.intensity = 1.25;
    PROPS.podium.visible = true; PROPS.podium.position.set(0, 0, -2.8);
    PROPS.decoyEgg.visible = true; PROPS.decoyEgg.position.set(0, 1.54 + Math.sin(t * 2.5) * 0.08, -2.8);
    PROPS.decoyEgg.rotation.y = t * 0.8; PROPS.decoyEgg.scale.setScalar(0.84);
    holoScreenMesh.visible = true; holoScreenMesh.material.map = TEX.scanS; holoScreenMesh.position.set(0, 3.35, -2.8);
    PROPS.statue.visible = true; PROPS.statue.position.set(-3.4, 0, -6.8); PROPS.statue.rotation.y = 0.52;
    CHARS.evelyn.setFace(FACES.evelyn_cold_smirk); CHARS.evelyn.setBadge(TEX.badgeSov);
    CHARS.evelyn.pose(t, { x: 1.65, z: -3.5, yaw: -0.35 });
    [[-2.4, -0.5, 1.1], [2.4, -0.5, -1.1], [-2.7, 2.6, 1.0], [2.7, 2.6, -1.0]].forEach(([x, z, y], i) => {
      CROWD[i].setFace(FACES.crowd_shock); CROWD[i].pose(t, { x, z, yaw: y, headY: Math.sin(t + i) * 0.14 });
    });
    camera.position.set(0, lerp(3.3, 2.65, easeIO(p)), lerp(10.8, 6.8, easeIO(p)));
    lastFocusPt.set(0, 2.55, -2.8);
  }
  // --- BEAT 2: BRIGGS S-RANK FLAME-TIGER REVEAL ---
  else if (t < s03.start) {
    const p = segProg(t, 's02');
    const burst = easeOut(clamp((p - 0.25) / 0.20));
    SETS.hallway.visible = true;
    scene.background = new THREE.Color('#19142a'); scene.fog = new THREE.FogExp2('#1c152e', 0.025);
    hemi.intensity = 0.65; keyLight.intensity = 1.05;
    CHARS.briggs.setFace(FACES.briggs_smug); CHARS.briggs.setBadge(TEX.badgeS);
    CHARS.briggs.pose(t, { x: -0.95, z: 0.2, yaw: 0.26, aRx: -0.75 * burst, aRz: -0.22 });
    if (burst > 0.05) {
      PROPS.tiger.visible = true; poseTiger(t, 'stand');
      PROPS.tiger.position.set(1.05, 0, -1.15); PROPS.tiger.rotation.y = -0.32;
      PROPS.tiger.scale.setScalar(1.08 * burst);
      auraViolet.group.position.set(-0.2, 0, -0.5); auraViolet.update(t, 0.92 * burst);
      if (p > 0.25 && p < 0.36) shakeAmp = 0.14 * (1 - (p - 0.25) / 0.11);
    } else {
      PROPS.podium.visible = true; PROPS.podium.position.set(0.6, 0, -1.0);
      PROPS.decoyEgg.visible = true; PROPS.decoyEgg.position.set(0.6, 1.48, -1.0); PROPS.decoyEgg.rotation.z = Math.sin(t * 28) * 0.14;
    }
    holoScreenMesh.visible = true; holoScreenMesh.material.map = TEX.scanS; holoScreenMesh.position.set(0, 5.1, -2.5);
    camera.position.set(lerp(-0.4, 0.35, p), 2.35, lerp(8.6, 7.6, p));
    lastFocusPt.set(0.05, 2.50, -0.4); bloom = 0.36;
  }
  // --- BEAT 3: EVELYN DROPS ASH-CROWN EGG + CLUE #1 SCANNER 9999+ -> 0.0 ---
  else if (t < s04.start) {
    const p = segProg(t, 's03');
    SETS.hallway.visible = true;
    scene.background = new THREE.Color('#181e30'); scene.fog = new THREE.FogExp2('#1a2032', 0.025);
    hemi.intensity = 0.82; keyLight.intensity = 1.20;
    PROPS.podium.visible = true; PROPS.podium.position.set(0, 0, -0.4);
    PROPS.ashEgg.visible = true;
    const dropY = p < 0.22 ? lerp(2.55, 1.46, easeOut(p / 0.22)) : 1.46;
    PROPS.ashEgg.position.set(0, dropY, -0.4); PROPS.ashEgg.scale.setScalar(1.05);
    holoScreenMesh.visible = p > 0.45;
    // CLUE #1 FAIR-PLAY GLITCH: flashes 9999+ OVERFLOW right before freezing on 0.0!!
    holoScreenMesh.material.map = (p < 0.78) ? TEX.scan9999 : TEX.scanZero;
    holoScreenMesh.material.needsUpdate = true;
    holoScreenMesh.position.set(0, 3.25, -0.4);
    CHARS.evelyn.setFace(FACES.evelyn_cold_smirk); CHARS.evelyn.setBadge(TEX.badgeSov);
    CHARS.evelyn.pose(t, { x: 1.65, z: -1.3, yaw: -0.42, aLx: p < 0.25 ? -0.9 : -0.15 });
    CHARS.gary.setFace(FACES.gary_quiet); CHARS.gary.setBadge(TEX.badgeZero);
    CHARS.gary.pose(t, { x: -1.55, z: -1.0, yaw: 0.45, crownVis: false });
    camera.position.set(0, lerp(2.7, 2.45, p), lerp(6.6, 5.4, easeIO(p)));
    lastFocusPt.set(0, 2.35, -0.45); bloom = 0.34;
  }
  // --- BEAT 4: HALLWAY LAUGHTER -> RACK CUT TO WATCHMAN TOM & FOUNDER STATUE ---
  else if (t < s05.start) {
    const p = segProg(t, 's04');
    SETS.hallway.visible = true;
    scene.background = new THREE.Color('#1c2234'); scene.fog = new THREE.FogExp2('#1c2234', 0.024);
    hemi.intensity = 0.80; keyLight.intensity = 1.25;
    if (p < 0.62) {
      CHARS.gary.setFace(FACES.gary_quiet); CHARS.gary.setBadge(TEX.badgeZero);
      CHARS.gary.pose(t, { x: 0, z: -0.5, headX: 0.14, crownVis: false });
      CHARS.briggs.setFace(FACES.briggs_smug); CHARS.briggs.setBadge(TEX.badgeS);
      CHARS.briggs.pose(t, { x: 1.55, z: 1.1, yaw: -2.25, aLx: -1.15, aLz: 0.25 });
      [[-1.8, 1.6, 1.35], [-2.1, -0.6, 0.9], [2.1, -0.9, -1.0], [-1.5, -2.5, 0.55]].forEach(([x, z, y], i) => {
        CROWD[i].setFace(FACES.crowd_laugh);
        CROWD[i].pose(t, { x, z, yaw: y, y: Math.abs(Math.sin(t * 7 + i)) * 0.09 });
      });
      camera.position.set(lerp(-0.3, 0.15, p / 0.62), 2.35, lerp(7.2, 6.2, p / 0.62));
      lastFocusPt.set(0, 2.4, -0.4);
    } else {
      // CLUE #3: Watchman Tom wiping dust off Founder's Bronze Plaque & Kitten Statue!
      const q = (p - 0.62) / 0.38;
      PROPS.statue.visible = true; PROPS.statue.position.set(-0.95, 0, -0.8); PROPS.statue.rotation.y = 0.16;
      CHARS.tom.setFace(FACES.tom_watchman_stoic); CHARS.tom.setBadge(TEX.badgeSS);
      CHARS.tom.pose(t, { x: 1.38, z: -0.2, yaw: -0.35, aLx: -0.85 + Math.sin(t * 5) * 0.18, aLz: 0.35 });
      camera.position.set(lerp(0.55, 0.18, q), 2.85, lerp(8.4, 7.6, q));
      lastFocusPt.set(-0.05, 2.75, -0.6); bloom = 0.22;
    }
  }
  // --- BEAT 5: STORMY MIDNIGHT BELLTOWER ROOFTOP SOLILOQUY (CLUE #2) ---
  else if (t < s06.start) {
    const p = segProg(t, 's05');
    SETS.rooftop.visible = true;
    scene.background = new THREE.Color('#0c1322'); scene.fog = new THREE.FogExp2('#0e172a', 0.042);
    hemi.color.set('#5a86c4'); hemi.intensity = 0.68; keyLight.intensity = 0.45;
    lanternLight.intensity = 13.5 + Math.sin(t * 17) * 1.6;
    // Animate rain streaks falling diagonally!
    for (const r of rainDrops) {
      const y = 9.5 - (((t * 1.85 + r.ph) % 1.0) * 10.0);
      r.mesh.position.set(r.bx + (9.5 - y) * 0.16, y, r.bz);
    }
    const shiv = Math.sin(t * 22) * 0.014;
    CHARS.gary.setFace(FACES.gary_tender); CHARS.gary.setBadge(TEX.badgeZero);
    CHARS.gary.pose(t, { x: -0.25 + shiv, z: 0.2, yaw: 0.25, aLx: -0.95, aLz: 0.15, aRx: -0.95, aRz: -0.15, headX: 0.22, crownVis: false });
    PROPS.ashEgg.visible = true; PROPS.ashEgg.position.set(-0.08 + shiv, 1.38, 0.82); PROPS.ashEgg.scale.setScalar(0.82);
    camera.position.set(lerp(1.75, 1.05, easeIO(p)), lerp(2.55, 2.35, p), lerp(6.2, 5.2, easeIO(p)));
    lastFocusPt.set(0.10, 2.15, 0.0); bloom = 0.36;
  }
  // --- BEAT 6: ROOFTOP KITTEN HATCH ON LANTERN CRATE ---
  else if (t < s07.start) {
    const p = segProg(t, 's06');
    SETS.rooftop.visible = true;
    scene.background = new THREE.Color('#0d1424'); scene.fog = new THREE.FogExp2('#0e1628', 0.044);
    hemi.intensity = 0.78; keyLight.intensity = 0.65; lanternLight.intensity = 16.0;
    for (const r of rainDrops) {
      const y = 9.5 - (((t * 1.85 + r.ph) % 1.0) * 10.0);
      r.mesh.position.set(r.bx + (9.5 - y) * 0.16, y, r.bz);
    }
    CHARS.gary.setFace(FACES.gary_tender); CHARS.gary.setBadge(TEX.badgeZero);
    CHARS.gary.pose(t, { x: 0.45, y: -0.35, z: -1.35, yaw: 0.55, headX: 0.24, crownVis: false });
    PROPS.ashEgg.visible = true;
    if (p < 0.26) {
      PROPS.ashEgg.position.set(1.28, 0.95, -0.18); PROPS.ashEgg.scale.setScalar(0.88);
      PROPS.ashEgg.rotation.z = Math.sin(t * 36) * 0.16 * (p / 0.26);
    } else {
      const kPop = easeOut(clamp((p - 0.26) / 0.18));
      PROPS.ashEgg.position.set(1.88, 0.95, -0.78); PROPS.ashEgg.scale.setScalar(0.62);
      PROPS.kitten.visible = true; setKittenEye(false);
      PROPS.kitten.position.set(1.28, 0.95 + Math.sin(kPop * Math.PI) * 0.18, -0.18);
      PROPS.kitten.scale.setScalar(1.38 * Math.max(0.1, kPop));
      PROPS.kitten.rotation.y = -0.28 + Math.sin(t * 3.5) * 0.14;
    }
    camera.position.set(lerp(1.65, 1.38, p), 2.05, lerp(3.15, 2.55, p));
    lastFocusPt.set(1.15, 1.48, -0.45); bloom = 0.36;
  }
  // --- BEAT 7: GRAND MARBLE COLOSSEUM TRIAL REVEAL ---
  else if (t < s08.start) {
    const p = segProg(t, 's07');
    SETS.arena.visible = true;
    scene.background = new THREE.Color('#13192b'); scene.fog = new THREE.FogExp2('#151c30', 0.018);
    hemi.color.set('#9ab8e8'); hemi.intensity = 0.85; keyLight.intensity = 1.35;
    CHARS.briggs.setFace(FACES.briggs_furious); CHARS.briggs.setBadge(TEX.badgeS);
    CHARS.briggs.pose(t, { x: -1.3, z: -0.6, yaw: 0.30, walk: p < 0.35 ? p * 3 : 0, aRx: -0.45 });
    PROPS.tiger.visible = true; poseTiger(t, 'stand');
    PROPS.tiger.position.set(1.25, 0, -1.1); PROPS.tiger.rotation.y = -0.22; PROPS.tiger.scale.setScalar(1.24);
    auraViolet.group.position.set(-0.3, 0, -0.8); auraViolet.update(t, 0.90);
    camera.position.set(lerp(-1.4, 0.8, easeIO(p)), lerp(3.4, 2.6, p), lerp(11.0, 9.2, easeIO(p)));
    lastFocusPt.set(0, 2.4, -0.9); bloom = 0.36;
  }
  // --- BEAT 8 + SILENCE DROP #1: GARY ENTERS -> FLAME-TIGER PARABOLIC LUNGE! ---
  else if (t < s09.start) {
    const inDrop = (t >= d1.start);
    const p = inDrop ? 1.0 : segProg(t, 's08');
    const dp = inDrop ? segProg(t, 'drop_twist1') : 0;
    SETS.arena.visible = true;
    scene.background = new THREE.Color('#141728'); scene.fog = new THREE.FogExp2('#161a2c', 0.020);
    hemi.intensity = 0.80; keyLight.intensity = 1.35;
    CHARS.gary.setFace(FACES.gary_determined); CHARS.gary.setBadge(TEX.badgeZero);
    const gWalk = p < 0.45 ? p * 2.5 : 0;
    CHARS.gary.pose(t, { x: lerp(2.6, 1.65, easeOut(Math.min(1, p / 0.45))), z: 1.35, yaw: -1.15, walk: gWalk, crownVis: false });
    CHARS.gary.shoulderSocket.add(PROPS.kitten);
    PROPS.kitten.visible = true; setKittenEye(false);
    PROPS.kitten.position.set(0, 0.06, 0); PROPS.kitten.scale.setScalar(1.25); PROPS.kitten.rotation.y = 0.1;
    // Tiger leaps parabolically from (-3.4, 0, -2.5) -> (-0.85, 0.82, -0.35), hanging in tense slow-mo during Drop #1!
    const lp = clamp((p - 0.45) / 0.55) * 0.92 + dp * 0.08;
    PROPS.tiger.visible = true; poseTiger(inDrop ? d1.start : t, lp > 0.05 ? 'lunge' : 'stand');
    PROPS.tiger.position.set(lerp(-3.2, -0.9, easeOut(lp)), Math.sin(lp * Math.PI * 0.72) * 1.15, lerp(-2.2, -0.45, easeOut(lp)));
    PROPS.tiger.rotation.y = 0.78; PROPS.tiger.scale.setScalar(1.22);
    camera.position.set(lerp(2.8, 2.1, lp), 2.35, lerp(7.6, 6.2, lp));
    lastFocusPt.set(0.35, 2.25, 0.25);
    speedlines = lp > 0.25; speedlineColor = 'rgba(255, 118, 72, 0.42)';
  }
  // --- BEAT 9: TWIST #1 — KITTEN GOLDEN EYE FLASH -> FLAME-TIGER BOWS FLAT! ---
  else if (t < s10.start) {
    const p = segProg(t, 's09');
    SETS.arena.visible = true;
    if (p < 0.36) {
      // Macro blazing golden kitten eye + B&W impact flash on opening frames!
      if (t - s09.start < 0.09) impactFlash = 1.0;
      scene.background = new THREE.Color('#0c0e18'); scene.fog = new THREE.FogExp2('#0c0e18', 0.025);
      hemi.intensity = 0.72; keyLight.intensity = 1.0;
      CHARS.gary.setFace(FACES.gary_determined); CHARS.gary.setBadge(TEX.badgeZero);
      CHARS.gary.pose(t, { x: 0.45, z: 0, crownVis: false });
      CHARS.gary.shoulderSocket.add(PROPS.kitten);
      PROPS.kitten.visible = true; setKittenEye(true);
      PROPS.kitten.position.set(0, 0.06, 0); PROPS.kitten.scale.setScalar(1.45); PROPS.kitten.rotation.y = 0.25;
      auraGold.group.position.set(-0.35, 1.4, -0.4); auraGold.group.scale.setScalar(0.55); auraGold.update(t, 0.80);
      camera.position.set(-0.45, 2.95, lerp(3.45, 2.85, p / 0.36));
      lastFocusPt.set(-0.35, 2.85, 0.1); speedlines = true; bloom = 0.42;
    } else {
      // Tiger slams FLAT bowing to marble tiles!
      const q = (p - 0.36) / 0.64;
      if (q < 0.18) shakeAmp = 0.22 * (1 - q / 0.18);
      scene.background = new THREE.Color('#13192c'); scene.fog = new THREE.FogExp2('#151b2e', 0.018);
      hemi.intensity = 0.85; keyLight.intensity = 1.40;
      PROPS.tiger.visible = true; poseTiger(t, 'bow_flat');
      PROPS.tiger.position.set(-0.95, 0, 0.2); PROPS.tiger.rotation.y = 0.65; PROPS.tiger.scale.setScalar(1.18);
      CHARS.briggs.setFace(FACES.briggs_terror_shock); CHARS.briggs.setBadge(TEX.badgeS);
      CHARS.briggs.pose(t, { x: 1.55, z: -0.8, yaw: -0.35, aLx: -0.85, aLz: 0.42, aRx: -0.85, aRz: -0.42, lean: -0.18 });
      camera.position.set(lerp(0.65, 0.15, q), 2.55, lerp(7.9, 6.9, q));
      lastFocusPt.set(0.15, 1.65, -0.2);
    }
  }
  // --- BEAT 10: STADIUM KNEELS + BRIGGS PINPOINT-PUPIL TERROR ---
  else if (t < s11.start) {
    const p = segProg(t, 's10');
    SETS.arena.visible = true;
    scene.background = new THREE.Color('#13192c'); scene.fog = new THREE.FogExp2('#151b2e', 0.018);
    hemi.intensity = 0.85; keyLight.intensity = 1.35;
    CHARS.briggs.setFace(FACES.briggs_terror_shock); CHARS.briggs.setBadge(TEX.badgeS);
    CHARS.briggs.pose(t, { x: lerp(0.1, 0.55, p), z: lerp(0.4, -0.4, p), yaw: -0.15, aLx: -0.95 + Math.sin(t * 14) * 0.25, aRx: -0.95 - Math.sin(t * 14) * 0.25, lean: -0.16 });
    PROPS.tiger.visible = true; poseTiger(t, 'bow_flat');
    PROPS.tiger.position.set(-1.75, 0, 0.6); PROPS.tiger.rotation.y = 0.85; PROPS.tiger.scale.setScalar(1.08);
    [[-2.6, -2.2, 0.5], [2.6, -2.2, -0.5], [-3.4, -4.0, 0.3], [3.4, -4.0, -0.3]].forEach(([x, z, y], i) => {
      CROWD[i].setFace(FACES.crowd_shock); CROWD[i].pose(t, { x, z, yaw: y });
    });
    camera.position.set(0.25, 2.45, lerp(6.8, 5.8, p));
    lastFocusPt.set(0.15, 2.35, -0.2);
  }
  // --- BEAT 11: EVELYN SOVEREIGN CRIMSON FURY ---
  else if (t < s12.start) {
    const p = segProg(t, 's11');
    SETS.arena.visible = true;
    scene.background = new THREE.Color('#1e0e1e'); scene.fog = new THREE.FogExp2('#201022', 0.022);
    hemi.intensity = 0.62; keyLight.intensity = 0.95;
    CHARS.evelyn.setFace(FACES.evelyn_panic_pale); CHARS.evelyn.setBadge(TEX.badgeSov);
    CHARS.evelyn.pose(t, { x: 0, z: 0, aRx: -1.15, aRz: -0.22, aLx: -0.45, aLz: 0.28 });
    auraCrimson.group.position.set(0, 0, -0.2); auraCrimson.update(t, easeOut(Math.min(1, p * 2.5)) * 0.95);
    if (p > 0.25 && p < 0.42) shakeAmp = 0.14;
    camera.position.set(lerp(-0.85, -0.25, p), 2.35, lerp(8.2, 6.8, easeIO(p)));
    lastFocusPt.set(0, 2.6, 0); bloom = 0.38;
  }
  // --- BEAT 12: COMMANDER TOM STEPS FORWARD (3-TIER GOLD PAULDRONS + SUB POPUP!) ---
  else if (t < s13.start) {
    const p = segProg(t, 's12');
    SETS.arena.visible = true;
    scene.background = new THREE.Color('#10283e'); scene.fog = new THREE.FogExp2('#12304a', 0.028);
    hemi.color.set('#80d8ff'); hemi.intensity = 1.02; keyLight.intensity = 1.25;
    CHARS.tom.setFace(FACES.tom_commander_proud); CHARS.tom.setBadge(TEX.badgeSS);
    const tWalk = p < 0.45 ? p * 3.0 : 0;
    CHARS.tom.pose(t, { x: lerp(-1.2, -0.15, easeOut(Math.min(1, p / 0.45))), z: 0.55, yaw: 0.34, walk: tWalk, headY: -0.22, aLz: 0.22, aRz: -0.22 });
    const pOpen = easeOut(clamp((p - 0.45) / 0.55));
    portalCyan.group.position.set(-1.05, 3.25, -2.3); portalCyan.group.scale.setScalar(0.86 * Math.max(0.05, pOpen));
    portalCyan.update(t, pOpen);
    camera.position.set(-0.15, 2.25, lerp(7.8, 6.8, easeIO(p)));
    lastFocusPt.set(0, 2.65, -0.3); bloom = 0.40;
  }
  // --- BEAT 13: TWIST #2 — GIANT CYAN MEMORY PORTAL & DAWN RELIC VAULT REPLAY ---
  else if (t < s14.start) {
    const p = segProg(t, 's13');
    if (p < 0.32) {
      SETS.arena.visible = true;
      scene.background = new THREE.Color('#102e46'); scene.fog = new THREE.FogExp2('#143a58', 0.032);
      hemi.color.set('#78d8ff'); hemi.intensity = 1.05; keyLight.intensity = 1.15;
      CHARS.tom.setFace(FACES.tom_commander_proud); CHARS.tom.setBadge(TEX.badgeSS);
      CHARS.tom.pose(t, { x: -0.15, z: 0.55, yaw: 0.34, headY: -0.22 });
      portalCyan.group.position.set(-1.05, 3.25, -2.3); portalCyan.group.scale.setScalar(0.92); portalCyan.update(t, 1.0);
      camera.position.set(-0.15, 2.25, lerp(6.8, 5.2, p / 0.32));
      lastFocusPt.set(-0.4, 2.85, -1.2); bloom = 0.42;
    } else {
      // Dive right into the Dawn Relic Vault Flashback!
      const q = (p - 0.32) / 0.68;
      SETS.vault.visible = true;
      scene.background = new THREE.Color('#0c2038'); scene.fog = new THREE.FogExp2('#0e2540', 0.035);
      hemi.color.set('#74d0ff'); hemi.intensity = 0.95; keyLight.intensity = 1.25;
      CHARS.evelyn.setFace(FACES.evelyn_cold_smirk); CHARS.evelyn.setBadge(TEX.badgeSov);
      CHARS.evelyn.pose(t, { x: 0, z: -1.6, yaw: Math.sin(q * Math.PI) * 0.25, aLx: -0.95, aLz: 0.35, aRx: -0.95, aRz: -0.35 });
      PROPS.decoyEgg.visible = true; PROPS.decoyEgg.position.set(lerp(-1.15, -0.75, easeIO(q)), 1.68 + Math.sin(q * Math.PI) * 0.25, -1.1); PROPS.decoyEgg.scale.setScalar(0.88);
      PROPS.ashEgg.visible = true; PROPS.ashEgg.position.set(lerp(1.25, 1.75, easeIO(q)), lerp(1.65, 1.25, easeIO(q)), -1.1); PROPS.ashEgg.scale.setScalar(0.88);
      portalCyan.group.position.set(0, 3.1, -5.2); portalCyan.group.scale.setScalar(1.08); portalCyan.update(t, 0.85);
      camera.position.set(lerp(-0.4, 0.4, q), 2.65, lerp(6.1, 5.2, q));
      lastFocusPt.set(0, 2.35, -1.5); bloom = 0.40;
    }
  }
  // --- BEAT 14: TOM'S COLD TAKEDOWN + 9999+ OVERFLOW CALLBACK ---
  else if (t < s15.start) {
    const p = segProg(t, 's14');
    SETS.arena.visible = true;
    scene.background = new THREE.Color('#102e46'); scene.fog = new THREE.FogExp2('#143a58', 0.034);
    hemi.color.set('#80d8ff'); hemi.intensity = 1.05; keyLight.intensity = 1.25;
    CHARS.tom.setFace(FACES.tom_commander_proud); CHARS.tom.setBadge(TEX.badgeSS);
    CHARS.tom.pose(t, { x: -0.35, z: 0.4, yaw: 0.30, headY: -0.20 });
    portalCyan.group.position.set(-0.95, 3.15, -2.2); portalCyan.group.scale.setScalar(0.86); portalCyan.update(t, 1.0);
    // Callback Hologram showing 9999+ -> 0.0 overflow cleanly framed above Tom's silver hair!
    if (p > 0.42) {
      holoScreenMesh.visible = true;
      holoScreenMesh.scale.setScalar(0.66);
      holoScreenMesh.material.map = p < 0.78 ? TEX.scan9999 : TEX.scanZero;
      holoScreenMesh.material.needsUpdate = true;
      holoScreenMesh.position.set(0.05, 4.18, -0.45);
    }
    camera.position.set(0.35, 2.75, lerp(5.2, 4.4, p));
    lastFocusPt.set(-0.1, 2.95, 0.0); bloom = 0.36;
  }
  // --- BEAT 15 + SILENCE DROP #2: EVELYN LUNGES -> KITTEN LIQUID STARLIGHT MERGE! ---
  else if (t < s16.start) {
    const inDrop = (t >= d3.start);
    const p = inDrop ? 1.0 : segProg(t, 's15');
    const dp = inDrop ? segProg(t, 'drop_twist3') : 0;
    SETS.arena.visible = true;
    scene.background = new THREE.Color('#181018'); scene.fog = new THREE.FogExp2('#1c1218', 0.025);
    hemi.intensity = 0.75; keyLight.intensity = 1.15;
    CHARS.gary.setFace(p > 0.65 ? FACES.gary_king_awakened : FACES.gary_determined);
    CHARS.gary.setBadge(p > 0.70 ? TEX.badgeKing : TEX.badgeZero);
    CHARS.gary.pose(t, { x: -0.45, z: 0.35, crownVis: false });
    CHARS.evelyn.setFace(FACES.evelyn_panic_pale); CHARS.evelyn.setBadge(TEX.badgeSov);
    CHARS.evelyn.pose(t, { x: lerp(2.8, 1.65, easeOut(Math.min(1, p / 0.55))), z: -0.55, yaw: -1.15, aRx: -1.35, walk: p < 0.55 ? p * 4 : 0 });
    // Kitten leaps parabolically from Gary's shoulder straight into his chest emblem as golden starlight!
    const mp = clamp((p - 0.42) / 0.58) * 0.90 + dp * 0.10;
    PROPS.kitten.visible = mp < 0.96; setKittenEye(true);
    const kx = lerp(-1.15, -0.45, easeIO(mp));
    const ky = lerp(2.55, 2.05, easeIO(mp)) + Math.sin(mp * Math.PI) * 0.65;
    const kz = lerp(0.45, 0.95, easeIO(mp));
    PROPS.kitten.position.set(kx, ky, kz);
    PROPS.kitten.scale.setScalar(1.25 * (1.0 - mp * 0.65));
    PROPS.kitten.rotation.y = 3.0;
    starlightOrb.visible = mp > 0.15;
    starlightOrb.position.set(kx, ky + 0.15, kz + 0.1);
    starlightOrb.scale.setScalar(1.8 + mp * 3.2);
    auraGold.group.position.set(-0.45, 0, 0.15); auraGold.group.scale.setScalar(0.82); auraGold.update(t, 0.35 + mp * 0.65);
    camera.position.set(lerp(0.65, -0.15, mp), 2.45, lerp(7.4, 5.8, mp));
    lastFocusPt.set(-0.2, 2.35, 0.25); speedlines = mp > 0.25; bloom = 0.42;
  }
  // --- BEAT 16: TWIST #3 MASTER REFRAME — CROWNED CAT KING FINALE! ---
  else {
    const p = segProg(t, 's16');
    if (t - s16.start < 0.09) impactFlash = 1.0;
    if (p < 0.14) shakeAmp = 0.26 * (1 - p / 0.14);
    SETS.arena.visible = true;
    spectralEyesGroup.visible = p > 0.20;
    scene.background = new THREE.Color('#120c14'); scene.fog = new THREE.FogExp2('#160d18', 0.024);
    hemi.color.set('#ffdf9e'); hemi.intensity = 0.80; keyLight.intensity = 1.20;

    // Royal 5-point crown descends & locks flush onto Gary's head!
    const crDrop = (1 - easeOut(clamp(p / 0.18))) * 1.9;
    const hoverY = 0.24 + Math.sin(t * 2.2) * 0.06;
    CHARS.gary.setFace(FACES.gary_king_awakened); CHARS.gary.setBadge(TEX.badgeKing);
    CHARS.gary.pose(t, { x: 0, y: hoverY, z: 0, aLx: 0.08, aLz: 0.24, aRx: 0.08, aRz: -0.24, crownVis: true, crownDropY: crDrop });

    // In final 28% (warm closing beat), Soot Kitten reappears peacefully purring on King Gary's shoulder!
    if (p > 0.62) {
      const kp = easeOut((p - 0.62) / 0.14);
      CHARS.gary.shoulderSocket.add(PROPS.kitten);
      PROPS.kitten.visible = true; setKittenEye(true);
      PROPS.kitten.position.set(0, 0.06, 0); PROPS.kitten.scale.setScalar(1.18 * kp); PROPS.kitten.rotation.y = 0.15;
    }

    // Commander Tom kneels respectfully on the right; Evelyn staggers back defeated on the left!
    CHARS.tom.setFace(FACES.tom_commander_proud); CHARS.tom.setBadge(TEX.badgeSS);
    CHARS.tom.pose(t, { x: 2.35, y: -0.58, z: -1.25, yaw: -0.85, lean: 0.26, headX: 0.24 });
    CHARS.evelyn.setFace(FACES.evelyn_panic_pale); CHARS.evelyn.setBadge(TEX.badgeSov);
    CHARS.evelyn.pose(t, { x: -2.65, z: -1.8, yaw: 0.75, lean: -0.22, aLx: -0.65, aRx: -0.65 });

    auraGold.group.position.set(0, 0, -0.45); auraGold.group.scale.setScalar(1.0); auraGold.update(t, 0.90);
    auraCrimson.group.position.set(0, 0, -0.72); auraCrimson.update(t, 0.58);

    camera.position.set(Math.sin(p * 1.1) * 0.55, lerp(2.25, 2.75, easeIO(p)), lerp(8.4, 7.2, easeIO(p)));
    lastFocusPt.set(0, 2.75, 0); bloom = 0.28; speedlines = p < 0.35;
  }

  // Camera Trauma Shake
  if (shakeAmp > 0.001) {
    camera.position.x += Math.sin(t * 78) * shakeAmp;
    camera.position.y += Math.cos(t * 94) * shakeAmp * 0.8;
  }
  camera.updateProjectionMatrix();
  camera.lookAt(lastFocusPt);
  return { bloom, speedlines, speedlineColor, impactFlash };
}

// =============================================================================
// 2D COMPOSITOR: BLOOM + B&W IMPACT FLASH + CHANNEL KARAOKE + SUBSCRIBE PILL
// =============================================================================

function drawKaraokeCaptions(t) {
  if (!VO_WORDS.length) return;
  let activeIdx = -1;
  for (let i = 0; i < VO_WORDS.length; i++) {
    if (t >= VO_WORDS[i].start - 0.04 && t <= VO_WORDS[i].end + 0.14) { activeIdx = i; break; }
  }
  if (activeIdx < 0) return;

  // Group into tight punchy 2-to-3 word NoahRants windows!
  const winStart = Math.floor(activeIdx / 3) * 3;
  const winWords = VO_WORDS.slice(winStart, Math.min(VO_WORDS.length, winStart + 3));

  // Auto-fit karaoke line cleanly inside safe margins (140px total side padding) with generous word gaps!
  const baseFont = 74;
  const cy = H * 0.72;
  outCtx.save();
  outCtx.textAlign = 'center';
  outCtx.textBaseline = 'middle';
  outCtx.lineJoin = 'round';

  outCtx.font = `900 ${baseFont}px "Arial Black", Impact, sans-serif`;
  const gap = 36;
  const wordText = (w) => String(w.text || w.word || '').toUpperCase();
  const rawWidths = winWords.map((w) => outCtx.measureText(wordText(w)).width);
  const rawTotal = rawWidths.reduce((a, b) => a + b, 0) + gap * (winWords.length - 1);
  const fitScale = Math.min(1.0, (W - 140) / Math.max(1, rawTotal));
  const scaledGap = gap * fitScale;
  const widths = rawWidths.map((rw) => rw * fitScale);
  const totalW = widths.reduce((a, b) => a + b, 0) + scaledGap * (winWords.length - 1);
  let curX = (W - totalW) / 2;

  for (let i = 0; i < winWords.length; i++) {
    const w = winWords[i];
    const isAct = (winStart + i) === activeIdx;
    const txt = wordText(w);
    const cx = curX + widths[i] / 2;
    const sc = fitScale * (isAct ? 1.11 : 1.0);

    outCtx.save();
    outCtx.translate(cx, cy);
    outCtx.scale(sc, sc);
    outCtx.font = `900 ${baseFont}px "Arial Black", Impact, sans-serif`;
    outCtx.shadowColor = 'rgba(0,0,0,0.92)';
    outCtx.shadowBlur = 16;
    outCtx.shadowOffsetY = 6;
    outCtx.strokeStyle = '#07080d';
    outCtx.lineWidth = 18;
    outCtx.strokeText(txt, 0, 0);
    outCtx.shadowBlur = 0;
    const isTwistWord = /KING|ZERO|BOWED|CAT|SOUL|CROWN|9999|OVERFLOW/i.test(txt);
    outCtx.fillStyle = isAct ? (isTwistWord ? '#ff4264' : '#ffe14d') : '#ffffff';
    outCtx.fillText(txt, 0, 0);
    outCtx.restore();

    curX += widths[i] + scaledGap;
  }
  outCtx.restore();
}

function drawSubPopup(t) {
  const dt = t - SUB_START;
  if (dt < 0 || dt > 4.2) return;
  const slideIn  = easeOut(clamp(dt / 0.35));
  const slideOut = dt > 3.7 ? easeOut((dt - 3.7) / 0.5) : 0;
  const vis = slideIn * (1 - slideOut);
  if (vis < 0.02) return;

  const clicked = dt >= 1.8;
  const pulse = clicked && dt < 2.15 ? 1 + Math.sin(((dt - 1.8) / 0.35) * Math.PI) * 0.12 : 1.0;
  const bw = 278, bh = 74;
  const bx = W - bw - 34 + (1 - vis) * 320;
  const by = H - 235;

  outCtx.save();
  outCtx.translate(bx + bw / 2, by + bh / 2);
  outCtx.scale(pulse, pulse);
  outCtx.globalAlpha = vis * 0.94;
  outCtx.shadowColor = 'rgba(0,0,0,0.55)'; outCtx.shadowBlur = 14; outCtx.shadowOffsetY = 5;
  outCtx.fillStyle = clicked ? '#262b38' : '#e61e2a';
  outCtx.beginPath();
  outCtx.roundRect(-bw / 2, -bh / 2, bw, bh, 37);
  outCtx.fill();
  outCtx.shadowBlur = 0;
  outCtx.strokeStyle = clicked ? '#ffdf64' : 'rgba(255,255,255,0.45)';
  outCtx.lineWidth = 3; outCtx.stroke();
  outCtx.fillStyle = '#ffffff';
  outCtx.font = '900 30px sans-serif';
  outCtx.textAlign = 'center'; outCtx.textBaseline = 'middle';
  outCtx.fillText(clicked ? 'SUBSCRIBED ✓' : 'SUBSCRIBE', 0, 2);
  outCtx.restore();
}

function isWorldVisible(obj) {
  let cur = obj;
  while (cur) { if (!cur.visible) return false; cur = cur.parent; }
  return true;
}

window.auditCameraSightline = (t) => {
  updateSceneAt(t);
  scene.updateMatrixWorld(true);
  const origin = camera.position.clone();
  const dir = lastFocusPt.clone().sub(origin);
  const dist = dir.length();
  if (dist < 0.05) return { clear: true, hit: null, dist: 0, targetDist: 0 };
  const rc = new THREE.Raycaster(origin, dir.normalize(), 0.25, Math.max(0.3, dist - 1.2));
  rc.camera = camera;
  const hits = rc.intersectObjects(scene.children, true);
  const ignoreRe = /Floor|Plane|Carpet|Ring|Aura|Portal|Flame|Rain|Glow|Sprite|Grid|Badge|Screen|Sky|KingGary|Briggs|Stepmom|ValleyTom|SootKitten|FlameTiger/i;
  for (const h of hits) {
    if (!isWorldVisible(h.object) || h.object.isSprite) continue;
    if (h.object.material && h.object.material.transparent && h.object.material.opacity < 0.85) continue;
    const nm = h.object.name || (h.object.parent ? h.object.parent.name : '');
    if (ignoreRe.test(nm)) continue;
    return { clear: false, hit: nm || 'unnamed', dist: +h.distance.toFixed(2), targetDist: +dist.toFixed(2) };
  }
  return { clear: true, hit: null, dist: 0, targetDist: +dist.toFixed(2) };
};

window.renderFrameJpg = (t, quality = 0.90, clean = false) => {
  const fx = updateSceneAt(t);
  renderer.render(scene, camera);

  outCtx.globalCompositeOperation = 'source-over';
  outCtx.globalAlpha = 1.0;
  outCtx.drawImage(glCanvas, 0, 0, W, H);

  // Fast 2D Quarter-Res Screen-Space Bloom Pass (~3ms!)
  const bw = bloomCanvas.width, bh = bloomCanvas.height;
  bloomCtx.clearRect(0, 0, bw, bh);
  bloomCtx.filter = 'brightness(1.18) contrast(1.48) blur(5px)';
  bloomCtx.drawImage(glCanvas, 0, 0, bw, bh);
  bloomCtx.filter = 'none';
  outCtx.save();
  outCtx.globalCompositeOperation = 'lighter';
  outCtx.globalAlpha = fx.bloom;
  outCtx.drawImage(bloomCanvas, 0, 0, W, H);
  outCtx.restore();

  // Anime Radial Speedlines
  if (fx.speedlines) {
    outCtx.save();
    const cx = W * 0.5, cy = H * 0.44;
    outCtx.strokeStyle = fx.speedlineColor;
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2 + (t * 0.7);
      const r0 = 300 + ((i * 37) % 180), r1 = 1220;
      outCtx.lineWidth = (i % 3 === 0) ? 7 : 3;
      outCtx.beginPath();
      outCtx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      outCtx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      outCtx.stroke();
    }
    outCtx.restore();
  }

  // 2-Frame High-Contrast B&W Anime Impact Flash!
  if (fx.impactFlash > 0.5) {
    outCtx.save();
    outCtx.fillStyle = 'rgba(255, 252, 235, 0.72)';
    outCtx.fillRect(0, 0, W, H);
    outCtx.restore();
  }

  if (!clean) {
    drawKaraokeCaptions(t);
    drawSubPopup(t);
  }
  return outCanvas.toDataURL('image/jpeg', quality).split(',')[1];
};

// =============================================================================
// INIT LOADER
// =============================================================================

async function init() {
  const voResp = await fetch('/projects/cat-king/assets/audio/vo-words.json');
  const voData = await voResp.json();
  DUR = Number(voData.duration || 178.0);
  VO_WORDS = voData.words || [];
  for (const s of voData.segments || []) SEG[s.id] = s;
  SUB_START = SEG.s12 ? (SEG.s12.start + 0.6) : (DUR * 0.67);

  const baseTex = '/projects/cat-king/assets/textures/';
  const [
    badgeZero, badgeS, badgeSS, badgeSov, badgeKing,
    scan9999, scanZero, scanS, stainedGlass, arenaRunes, coatWeave,
  ] = await Promise.all([
    loadTex(baseTex + 'badge_zero.png'), loadTex(baseTex + 'badge_s.png'),
    loadTex(baseTex + 'badge_ss.png'),   loadTex(baseTex + 'badge_sov.png'),
    loadTex(baseTex + 'badge_king.png'), loadTex(baseTex + 'scanner_9999.png'),
    loadTex(baseTex + 'scanner_zero.png'), loadTex(baseTex + 'scanner_s_rank.png'),
    loadTex(baseTex + 'stained_glass_crownfall.png'),
    loadTex(baseTex + 'arena_rune_floor.png'),
    loadTex(baseTex + 'coat_fabric_weave.png', false),
  ]);
  Object.assign(TEX, { badgeZero, badgeS, badgeSS, badgeSov, badgeKing, scan9999, scanZero, scanS, stainedGlass, arenaRunes, coatWeave });

  const faceNames = [
    'gary_quiet', 'gary_tender', 'gary_determined', 'gary_king_awakened',
    'briggs_smug', 'briggs_furious', 'briggs_terror_shock',
    'evelyn_cold_smirk', 'evelyn_panic_pale',
    'tom_watchman_stoic', 'tom_commander_proud',
    'crowd_shock', 'crowd_laugh',
  ];
  await Promise.all(faceNames.map(async (fn) => { FACES[fn] = await loadImg(`${baseTex}${fn}.png`); }));

  buildSets();

  auraCrimson = createPowerAuraVFX({ preset: 'crimson', radius: 1.85, height: 5.0, lightIntensity: 15.0 });
  auraViolet  = createPowerAuraVFX({ preset: 'violet',  radius: 1.95, height: 5.1, lightIntensity: 15.0 });
  auraGold    = createPowerAuraVFX({ preset: 'gold',    radius: 2.05, height: 5.3, lightIntensity: 16.0 });
  portalCyan  = createDimensionalPortalVFX({ preset: 'cyan', radius: 3.6, lightIntensity: 22.0 });
  scene.add(auraCrimson.group, auraViolet.group, auraGold.group, portalCyan.group);

  const gltfLoader = new GLTFLoader();
  CHARS.gary   = wrapCharacterV5((await gltfLoader.loadAsync('/assets/characters/king_gary_v5.glb')).scene, '#f6ceaa', TEX.badgeZero, 0.64);
  CHARS.briggs = wrapCharacterV5((await gltfLoader.loadAsync('/assets/characters/briggs_prince_v5.glb')).scene, '#f0c4a0', TEX.badgeS, 0.64);
  CHARS.evelyn = wrapCharacterV5((await gltfLoader.loadAsync('/assets/characters/stepmom_queen_v5.glb')).scene, '#f4d0b6', TEX.badgeSov, 0.64);
  CHARS.tom    = wrapCharacterV5((await gltfLoader.loadAsync('/assets/characters/valley_tom_v5.glb')).scene, '#e4bc9e', TEX.badgeSS, 0.64);

  for (let i = 0; i < 4; i++) {
    CROWD.push(wrapCharacterV5((await gltfLoader.loadAsync('/assets/characters/academy_student_v5.glb')).scene, '#f2caa8', null, 0.62));
  }

  const propBase = '/projects/cat-king/assets/models/';
  for (const [id, fn] of [
    ['kitten', 'soot_kitten_v5.glb'], ['tiger', 'flame_tiger_v5.glb'],
    ['decoyEgg', 'solar_decoy_egg_v5.glb'], ['ashEgg', 'ash_crown_egg_v5.glb'],
    ['statue', 'founder_statue_v5.glb'], ['podium', 'scanner_podium_v5.glb'],
  ]) {
    const g = await gltfLoader.loadAsync(propBase + fn);
    const root = new THREE.Group(); root.name = 'Prop_' + id; root.add(g.scene);
    g.scene.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true; o.receiveShadow = true;
        if (o.material && o.material.emissive && (o.material.emissive.r + o.material.emissive.g + o.material.emissive.b > 0.25)) {
          o.material.emissiveIntensity = 2.6;
        }
      }
    });
    root.visible = false; scene.add(root); PROPS[id] = root;
  }

  const findIn = (grp, re) => { let hit = null; grp.traverse((o) => { if (!hit && re.test(o.name)) hit = o; }); return hit; };
  PROPS.kittenBlazeEye = findIn(PROPS.kitten, /BlazingGoldEye$/);
  PROPS.kittenCalmLid  = findIn(PROPS.kitten, /Eye_L_Calm$/);
  PROPS.tigerBones = {
    torso: findIn(PROPS.tiger, /_Torso$/), head: findIn(PROPS.tiger, /_Head$/),
    jaw: findIn(PROPS.tiger, /_Jaw$/),     legFL: findIn(PROPS.tiger, /_Leg_FL$/),
    legFR: findIn(PROPS.tiger, /_Leg_FR$/), legBL: findIn(PROPS.tiger, /_Leg_BL$/),
    legBR: findIn(PROPS.tiger, /_Leg_BR$/), tail: findIn(PROPS.tiger, /_Tail$/),
  };

  window.SCENE_DUR = DUR;
  window.SCENE_SEGS = voData.segments || [];
  window.SUB_START = SUB_START;
  window.SCENE_READY = true;
}

init().catch((err) => {
  console.error(err);
  window.SCENE_ERROR = String(err && err.stack ? err.stack : err);
});
