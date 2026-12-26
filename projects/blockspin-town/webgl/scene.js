// =============================================================================
// IN THIS TOWN: BLOCKSPIN (v3) — 1:45 All-Character 2-Screen Montage & $1M Bet
// =============================================================================
// Features:
//   - Opening "In This Town" Sunlit Aerial Drone Intro over detailed Roblox Town
//   - Gary-First Story & Extended Bot Progress Screen Time (Age 10 -> 14 -> 16 -> 18 at Home, $0)
//   - ALWAYS 2-Screen (1v1 Twin Boards) on EVERY gameplay montage so viewers clearly see each K.O. win!
//   - Wealth-Scaled 3D Mountains of US Dollar Stacks ($0 -> $0.25 -> $120 -> $5k -> $25k -> $100k -> $1,000,000!)
//   - Briggs' arrogant $1,000,000 Bet + 22% Top 3D Open-Air Town Pavilion / 78% Clean 2-Screen Highlight
//   - Natural TWO-HAND PurrfectPhone grip, Zoom-In -> Zoom-Left transitions, Container-Less Professional UI

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { drawBlockSpinBoard } from './blockspin-engine/renderer.js';

const params = new URLSearchParams(location.search);
const GL_SCALE = Math.max(0.45, Math.min(1.0, parseFloat(params.get('glscale') || '0.67')));
const FAST_SHADOW = params.get('fastshadow') === '1';

const W = 1080, H = 1920;
const TOP_H = 424;
const GW = Math.round(W * GL_SCALE), GH = Math.round(H * GL_SCALE);
const TOP_GH = Math.round(TOP_H * GL_SCALE);

const outCanvas = document.getElementById('out');
outCanvas.width = W; outCanvas.height = H;
const ctx = outCanvas.getContext('2d');

const glCanvas = document.createElement('canvas');
glCanvas.width = GW; glCanvas.height = GH;

const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(GW, GH, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = FAST_SHADOW ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(54, W / H, 0.1, 220);

const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIO = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const snap = (t, t0, dur) => easeOut(clamp((t - t0) / Math.max(0.01, dur)));

const loadImg = (url) => new Promise((res, rej) => {
  const im = new Image(); im.crossOrigin = 'anonymous';
  im.onload = () => res(im); im.onerror = () => rej(new Error('Image load failed: ' + url));
  im.src = url;
});
const texLoader = new THREE.TextureLoader();
const loadTex = (url) => new Promise((res, rej) => {
  texLoader.load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; res(t); }, undefined, rej);
});

// =============================================================================
// LIGHTING & PROCEDURAL TEXTURES (TOWN, HOME, US DOLLAR BUNDLES)
// =============================================================================

const hemi = new THREE.HemisphereLight('#d6ecff', '#4b463c', 1.10);
scene.add(hemi);

const sunLight = new THREE.DirectionalLight('#fff2da', 1.90);
sunLight.position.set(11, 18, 12);
sunLight.castShadow = true;
const sRes = FAST_SHADOW ? 512 : 1024;
sunLight.shadow.mapSize.set(sRes, sRes);
sunLight.shadow.camera.left = -18; sunLight.shadow.camera.right = 18;
sunLight.shadow.camera.top = 18; sunLight.shadow.camera.bottom = -18;
sunLight.shadow.bias = -0.0008;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight('#8ec5ff', 0.65);
fillLight.position.set(-10, 7, 6);
scene.add(fillLight);

const homeLampLight = new THREE.PointLight('#ffbd72', 0.0, 14, 1.5);
homeLampLight.position.set(-2.9, 2.9, -2.5);
scene.add(homeLampLight);

function makeCobbleTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#7e838c'; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 12; row++) {
    const off = (row % 2) * 24;
    for (let col = -1; col < 12; col++) {
      const v = 132 + ((row * 19 + col * 31) % 28);
      g.fillStyle = `rgb(${v}, ${v - 2}, ${v - 8})`;
      g.fillRect(col * 46 + off + 3, row * 43 + 3, 40, 37);
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.fillRect(col * 46 + off + 3, row * 43 + 3, 40, 5);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 12); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeWoodPlankTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#9c6e44'; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) {
    const shade = 148 + ((row * 17) % 22);
    g.fillStyle = `rgb(${shade}, ${Math.round(shade * 0.68)}, ${Math.round(shade * 0.42)})`;
    g.fillRect(0, row * 64 + 2, 512, 60);
    g.fillStyle = 'rgba(65,36,15,0.28)';
    g.fillRect(0, row * 64, 512, 3);
    g.fillRect(((row * 173) % 380) + 60, row * 64, 3, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeDollarBillTopTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#3b8c52'; g.fillRect(0, 0, 256, 128);
  g.strokeStyle = '#1f5430'; g.lineWidth = 10; g.strokeRect(8, 8, 240, 112);
  g.strokeStyle = '#c8e8c8'; g.lineWidth = 3; g.strokeRect(18, 18, 220, 92);
  g.fillStyle = '#2a6c3e'; g.beginPath(); g.ellipse(128, 64, 34, 42, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e5f5e2'; g.font = '900 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('$', 128, 66);
  // Crisp gold bank currency wrapper strap in middle!
  g.fillStyle = '#e8c048'; g.fillRect(104, 0, 48, 128);
  g.fillStyle = '#805c12'; g.font = '900 26px sans-serif';
  g.fillText('$100', 128, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeDollarBillSideTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#d4e2ce'; g.fillRect(0, 0, 128, 64);
  g.fillStyle = '#4c8058';
  for (let y = 4; y < 64; y += 8) g.fillRect(0, y, 128, 2);
  g.fillStyle = '#e8c048'; g.fillRect(48, 0, 32, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeClockFaceTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f8f4e8'; g.beginPath(); g.arc(128, 128, 122, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#3b3328'; g.lineWidth = 14; g.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.strokeStyle = '#2b241c'; g.lineWidth = i % 3 === 0 ? 7 : 3;
    g.beginPath(); g.moveTo(128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86); g.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106); g.stroke();
  }
  g.strokeStyle = '#1d1a16'; g.lineWidth = 10; g.lineCap = 'round';
  g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 62); g.stroke();
  g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(182, 138); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePixelArtPosterTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#182236'; g.fillRect(0, 0, 256, 320);
  g.strokeStyle = '#e8dcc8'; g.lineWidth = 14; g.strokeRect(7, 7, 242, 306);
  const cols = ['#00d9ff', '#ffd54a', '#b84dff', '#3ee082', '#ff5268', '#4888ff', '#ff9838'];
  for (let r = 0; r < 6; r++) for (let k = 0; k < 5; k++) {
    if ((r + k) % 3 === 0 && r < 3) continue;
    g.fillStyle = cols[(r * 2 + k) % cols.length];
    g.fillRect(36 + k * 38, 48 + r * 38, 32, 32);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePhoneScreenTex(accentHex = '#58d5ff') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#0f1626'; g.fillRect(0, 0, 256, 512);
  const cols = ['#00f5ff', '#ffeb3b', '#bf36f4', '#00e676', '#ff1744', '#2979ff', '#ff9100'];
  for (let r = 9; r < 18; r++) for (let k = 0; k < 8; k++) {
    if ((r + k) % 3 === 0 && r < 14) continue;
    g.fillStyle = cols[(r * 3 + k) % cols.length];
    g.fillRect(24 + k * 26, 40 + r * 24, 23, 21);
  }
  g.strokeStyle = accentHex; g.lineWidth = 6; g.strokeRect(8, 8, 240, 496);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeSkyDomeTex(topHex, midHex, botHex) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, topHex); gr.addColorStop(0.55, midHex); gr.addColorStop(1, botHex);
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = 'rgba(255,250,240,0.28)';
  for (const [cx, cy, rx, ry] of [[110, 175, 80, 22], [320, 145, 95, 25], [430, 215, 70, 18], [210, 235, 65, 16]]) {
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// =============================================================================
// GLOBAL STATE
// =============================================================================

const FACES = {}, PHONE_TEX = {}, CHARS = {}, PHONES = {}, SETS = {}, MONEY = {};
let VO_WORDS = [], CAP_CHUNKS = [], SEG = {}, DUR = 105.0;
let MATCHES = null, SYNC = null;
let skyDayMat, skyDuskMat, skyDomeMesh;
let homeWinMats = {}, rainingBills = [], confettiMeshes = [];
let lastFocusPt = new THREE.Vector3(0, 2.2, 0);
let currentActiveChars = [];

// =============================================================================
// 3D MOUNTAINS OF US DOLLAR STACKS (SCALES WITH CHARACTER WEALTH!)
// =============================================================================

function buildMoneyProps3D() {
  const topTex = makeDollarBillTopTex();
  const sideTex = makeDollarBillSideTex();
  const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.58 });
  const sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.65 });
  const billMats = [sideMat, sideMat, topMat, topMat, sideMat, sideMat];
  const bundleGeo = new THREE.BoxGeometry(0.84, 0.28, 0.42);

  const makePyramid = (name, layers, baseW, baseD, cx = 0, cz = 0) => {
    const grp = new THREE.Group(); grp.name = `Money_${name}`;
    for (let ly = 0; ly < layers; ly++) {
      const w = Math.max(1, baseW - Math.floor(ly * 0.58));
      const d = Math.max(1, baseD - Math.floor(ly * 0.45));
      for (let ix = 0; ix < w; ix++) {
        for (let iz = 0; iz < d; iz++) {
          const m = new THREE.Mesh(bundleGeo, billMats);
          const ox = (ix - (w - 1) / 2) * 0.86 + Math.sin(ly * 3 + ix * 5) * 0.04;
          const oz = (iz - (d - 1) / 2) * 0.44 + Math.cos(ly * 2 + iz * 7) * 0.03;
          m.position.set(cx + ox, 0.14 + ly * 0.28, cz + oz);
          m.rotation.y = ((ix + iz + ly) % 3 - 1) * 0.07;
          m.castShadow = true; m.receiveShadow = true;
          grp.add(m);
        }
      }
    }
    grp.visible = false;
    scene.add(grp);
    return grp;
  };

  // 1. King Tuna ($0.25) — Gleaming Upright 3D Silver 25¢ Quarter Coin!
  const qc = document.createElement('canvas'); qc.width = 256; qc.height = 256;
  const qg = qc.getContext('2d');
  qg.fillStyle = '#dde6f2'; qg.beginPath(); qg.arc(128, 128, 124, 0, Math.PI * 2); qg.fill();
  qg.strokeStyle = '#8b99ad'; qg.lineWidth = 14; qg.stroke();
  qg.strokeStyle = '#ffffff'; qg.lineWidth = 4; qg.beginPath(); qg.arc(128, 128, 102, 0, Math.PI * 2); qg.stroke();
  qg.fillStyle = '#2c384a'; qg.font = '900 84px "Trebuchet MS", sans-serif'; qg.textAlign = 'center'; qg.textBaseline = 'middle';
  qg.fillText('25¢', 128, 134);
  const qTex = new THREE.CanvasTexture(qc); qTex.colorSpace = THREE.SRGBColorSpace;
  const qRimMat = new THREE.MeshStandardMaterial({ color: '#cfd9e6', metalness: 0.85, roughness: 0.20 });
  const qFaceMat = new THREE.MeshStandardMaterial({ map: qTex, metalness: 0.65, roughness: 0.24 });
  const qGrp = new THREE.Group(); qGrp.name = 'Money_Quarter';
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 28), [qRimMat, qFaceMat, qFaceMat]);
  coin.rotation.x = Math.PI / 2; coin.rotation.z = -0.18; coin.position.y = 0.44; coin.castShadow = true; qGrp.add(coin);
  qGrp.visible = false; scene.add(qGrp);
  MONEY.quarter = qGrp;

  // 2. Sir Yellow Man ($120) — Crisp visible hip-high stack of dollar bundles!
  MONEY.small120 = makePyramid('Small120', 5, 2, 2, 0, 0);

  // 3. Mayor Sterling ($5,000) — Twin shoulder-high money piles clearly flanking above the 2 screens!
  const m5k = new THREE.Group(); m5k.name = 'Money_5k';
  const left5 = makePyramid('L5k', 9, 3, 3, -2.55, -0.6); left5.visible = true; scene.remove(left5); m5k.add(left5);
  const right5 = makePyramid('R5k', 9, 3, 3, 2.55, -0.6); right5.visible = true; scene.remove(right5); m5k.add(right5);
  m5k.visible = false; scene.add(m5k);
  MONEY.piles5k = m5k;

  // 4. Briggs ($25,000) — Towering Stepped Money Mountain rising behind his shoulders!
  MONEY.mountain25k = makePyramid('Mtn25k', 12, 7, 5, 0, 0);

  // 5. Commander Tom ($100,000) — Monumental Twin Mountains of Money towering above his flames!
  const m100k = new THREE.Group(); m100k.name = 'Money_100k';
  const lt = makePyramid('LT100', 15, 6, 5, -3.25, -1.6); lt.visible = true; scene.remove(lt); m100k.add(lt);
  const rt = makePyramid('RT100', 15, 6, 5, 3.25, -1.6); rt.visible = true; scene.remove(rt); m100k.add(rt);
  m100k.visible = false; scene.add(m100k);
  MONEY.twin100k = m100k;

  // 6. $1,000,000 Bet & Grand Victory — COLOSSAL Million-Dollar Pyramid Mountain!
  MONEY.million = makePyramid('Million1M', 18, 9, 6, 0, 0);

  // 7. 84 Double-Sided 3D Fluttering Green $100 Dollar Bills for Raining Money (ZERO fire effects!)
  const billPlaneGeo = new THREE.PlaneGeometry(0.62, 0.30);
  const billRainMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.45, side: THREE.DoubleSide });
  for (let i = 0; i < 84; i++) {
    const bm = new THREE.Mesh(billPlaneGeo, billRainMat);
    bm.name = 'VFX_MoneyBill';
    bm.userData = {
      ox: (((i * 1.73) % 1.0) - 0.5) * 2.0,
      oz: (((i * 2.41) % 1.0) - 0.5) * 2.0,
      spd: 1.55 + (i % 7) * 0.28,
      ph: i * 0.63,
      sway: 0.35 + (i % 5) * 0.14,
      rx: 2.2 + (i % 4) * 0.8,
      ry: 1.8 + (i % 5) * 0.6,
    };
    bm.visible = false;
    scene.add(bm);
    rainingBills.push(bm);
  }
}

function showRainingMoney(t, count, cx = 0, cz = 0, spreadX = 4.6, spreadZ = 3.2, yTop = 8.4, speedMult = 1.0) {
  const n = Math.min(count, rainingBills.length);
  for (let i = 0; i < n; i++) {
    const b = rainingBills[i], u = b.userData;
    b.visible = true;
    const fallH = yTop + 0.6;
    const y = yTop - ((t * u.spd * speedMult + u.ph * 1.7) % fallH);
    b.position.set(
      cx + u.ox * spreadX + Math.sin(t * 2.8 + u.ph) * u.sway,
      Math.max(0.08, y),
      cz + u.oz * spreadZ + Math.cos(t * 2.1 + u.ph) * (u.sway * 0.6),
    );
    b.rotation.set(
      Math.sin(t * u.rx + u.ph) * 0.95,
      t * u.ry + u.ph,
      Math.cos(t * 2.4 + u.ph) * 0.75,
    );
  }
}

// =============================================================================
// UNIVERSAL GROUNDED RIG + CHEST-LEVEL TWO-HAND PURRFECTPHONE HANDLING
// =============================================================================

function wrapRobloxRig(gltfScene, name, opts = {}) {
  const { skinHex = '#f2ceae', scale = 0.68, hidePatterns = [] } = opts;
  const root = new THREE.Group(); root.name = `Char_${name}`;
  const holder = new THREE.Group(); root.add(holder); holder.add(gltfScene);

  gltfScene.traverse((o) => {
    for (const re of hidePatterns) if (re.test(o.name)) { o.visible = false; return; }
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
  });
  gltfScene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(gltfScene);
  if (Number.isFinite(box.min.y)) holder.position.y = -box.min.y;
  root.scale.setScalar(scale);

  const find = (re) => { let hit = null; gltfScene.traverse((o) => { if (!hit && re.test(o.name)) hit = o; }); return hit; };
  const torso = find(/Torso$/), head = find(/Head$/), headMesh = find(/HeadMesh$/);
  const armL = find(/Arm_L$/), armR = find(/Arm_R$/), legL = find(/Leg_L$/), legR = find(/Leg_R$/);
  const handSocketL = find(/HandSocket_L$/) || find(/Hand_L$/);
  const handSocketR = find(/HandSocket_R$/) || find(/Hand_R$/);

  const shDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.18, 24),
    new THREE.MeshBasicMaterial({ color: '#0c101a', transparent: true, opacity: 0.34, depthWrite: false }),
  );
  shDisc.rotation.x = -Math.PI / 2; shDisc.position.y = 0.02; shDisc.name = `ShadowDisc_${name}`;
  root.add(shDisc);

  let faceCtx = null, faceTex = null, curFace = null;
  if (headMesh) {
    const fc = document.createElement('canvas'); fc.width = 512; fc.height = 512;
    faceCtx = fc.getContext('2d');
    faceCtx.fillStyle = skinHex; faceCtx.fillRect(0, 0, 512, 512);
    faceTex = new THREE.CanvasTexture(fc); faceTex.flipY = false; faceTex.colorSpace = THREE.SRGBColorSpace;
    headMesh.material = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.56, metalness: 0.04 });
  }

  const rig = {
    name, root, holder, gltf: gltfScene, torso, head, headMesh, armL, armR, legL, legR, handSocketL, handSocketR,
    setFace(faceKey) {
      if (!faceCtx || curFace === faceKey) return;
      const im = FACES[faceKey]; if (!im) return;
      curFace = faceKey; faceCtx.fillStyle = skinHex; faceCtx.fillRect(0, 0, 512, 512);
      faceCtx.drawImage(im, 0, 0, 512, 512); faceTex.needsUpdate = true;
    },
    resetPose() {
      if (torso) torso.rotation.set(0, 0, 0); if (head) head.rotation.set(0, 0, 0);
      if (armL) armL.rotation.set(0, 0, 0); if (armR) armR.rotation.set(0, 0, 0);
      if (legL) legL.rotation.set(0, 0, 0); if (legR) legR.rotation.set(0, 0, 0);
      root.position.y = 0;
    },
    poseTwoHandPhone(t, intensity = 1.0, mood = 'play') {
      rig.resetPose();
      const tapL = Math.sin(t * (11 + intensity * 12)), tapR = Math.cos(t * (13 + intensity * 12));
      const lean = mood === 'slump' ? 0.16 : (mood === 'focused' ? 0.10 : 0.05);
      const lift = mood === 'flex' ? -1.16 : (mood === 'slump' ? -1.00 : -1.10);
      if (torso) { torso.rotation.x = lean; torso.rotation.z = Math.sin(t * 5.5) * 0.025 * intensity; }
      if (armL) { armL.rotation.x = lift + tapL * 0.055 * intensity; armL.rotation.z = 0.36; armL.rotation.y = 0.18; }
      if (armR) { armR.rotation.x = lift + tapR * 0.055 * intensity; armR.rotation.z = -0.36; armR.rotation.y = -0.18; }
      if (head) { head.rotation.x = mood === 'flex' ? -0.04 : (mood === 'slump' ? 0.22 : 0.14); head.rotation.y = Math.sin(t * 2.8) * 0.05; }
      if (mood === 'flex') root.position.y = Math.abs(Math.sin(t * 4.2)) * 0.05;
    },
    poseSalute() {
      rig.resetPose();
      if (armR) { armR.rotation.x = -2.42; armR.rotation.z = 0.42; }
      if (armL) { armL.rotation.x = 0.08; armL.rotation.z = 0.10; }
      if (head) head.rotation.x = -0.04;
    },
    poseShockDrop(t, t0) {
      rig.resetPose();
      const u = snap(t, t0, 0.26);
      if (armR) { armR.rotation.x = lerp(-1.15, -0.32, u); armR.rotation.z = -0.56 * u; }
      if (armL) { armL.rotation.x = lerp(-1.15, -0.32, u); armL.rotation.z = 0.56 * u; }
      if (torso) torso.rotation.x = -0.14 * u;
      if (head) { head.rotation.x = -0.10 * u; head.rotation.z = Math.sin(t * 34) * 0.045 * (1 - u * 0.6); }
    },
    poseCheer(t) {
      rig.resetPose();
      root.position.y = Math.abs(Math.sin(t * 7.2)) * 0.22;
      if (armR) { armR.rotation.x = -2.45 + Math.sin(t * 9) * 0.16; armR.rotation.z = -0.30; }
      if (armL) { armL.rotation.x = -2.45 - Math.sin(t * 9) * 0.16; armL.rotation.z = 0.30; }
    },
  };
  return rig;
}

function buildPurrfectPhone3D(key, accent = '#58d5ff', scale = 1.0) {
  const grp = new THREE.Group(); grp.name = `PurrfectPhone_${key}`;
  const backMat = new THREE.MeshStandardMaterial({ map: PHONE_TEX[key], roughness: 0.26, metalness: 0.32 });
  const frontMat = new THREE.MeshStandardMaterial({ map: makePhoneScreenTex(accent), emissive: accent, emissiveIntensity: 0.40, roughness: 0.18 });
  const sideMat = new THREE.MeshStandardMaterial({ color: key === 'briggs' || key === 'tom' ? '#dfc05a' : '#53647c', roughness: 0.24, metalness: 0.72 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.64 * scale, 1.04 * scale, 0.08 * scale), [sideMat, sideMat, sideMat, sideMat, frontMat, backMat]);
  body.castShadow = true; grp.add(body);
  return grp;
}

const _pL = new THREE.Vector3(), _pR = new THREE.Vector3(), _mid = new THREE.Vector3(), _fwd = new THREE.Vector3();
function attachPhoneBetweenHands(phone, rig, tiltX = -0.20, forwardPush = 0.16) {
  if (!rig.handSocketL || !rig.handSocketR) return;
  rig.root.updateMatrixWorld(true);
  rig.handSocketL.getWorldPosition(_pL); rig.handSocketR.getWorldPosition(_pR);
  _mid.addVectors(_pL, _pR).multiplyScalar(0.5);
  _fwd.set(0, 0, forwardPush).applyQuaternion(rig.root.quaternion);
  phone.position.copy(_mid).add(_fwd);
  phone.position.y += 0.03;
  phone.rotation.set(0, 0, 0);
  phone.quaternion.copy(rig.root.quaternion);
  phone.rotateY(Math.PI);
  phone.rotateX(tiltX);
  phone.visible = true;
}

function wrapLuckyCalico3D(gltfScene) {
  const root = new THREE.Group(); root.name = 'Char_LuckyCalico';
  const holder = new THREE.Group(); root.add(holder); holder.add(gltfScene);

  let pawFR = null, tail = null, eyesNormal = null, eyesWin = null;
  gltfScene.traverse((o) => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    if (o.name === 'LuckyCalico_Paw_FR') pawFR = o;
    else if (o.name === 'LuckyCalico_Tail') tail = o;
    else if (o.name === 'LuckyCalico_Eyes_Normal') eyesNormal = o;
    else if (o.name === 'LuckyCalico_Eyes_Win') eyesWin = o;
  });

  gltfScene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(gltfScene);
  if (Number.isFinite(box.min.y)) holder.position.y = -box.min.y;
  root.scale.setScalar(1.08);

  if (eyesWin) eyesWin.visible = false;
  let curWin = false;
  return {
    root,
    name: 'LuckyCalico',
    pawFR: pawFR || { rotation: { x: 0 }, position: { y: 0.34 } },
    tail: tail || { rotation: { z: 0 } },
    setWinFace(isWin) {
      if (curWin === isWin) return;
      curWin = isWin;
      if (eyesNormal) eyesNormal.visible = !isWin;
      if (eyesWin) eyesWin.visible = isWin;
    },
  };
}

// =============================================================================
// 3 HANDCRAFTED 3D ARCHITECTURAL SETS (ZERO BACKGROUND TEXT / ZERO SPOILERS!)
// =============================================================================

function makeTree(x, z, sc = 1.0) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * sc, 0.36 * sc, 2.2 * sc, 8), new THREE.MeshStandardMaterial({ color: '#6b472b', roughness: 0.88 }));
  trunk.position.y = 1.1 * sc; trunk.castShadow = true; g.add(trunk);
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(2.3 * sc, 1.5 * sc, 2.3 * sc), new THREE.MeshStandardMaterial({ color: '#3b8c4c', roughness: 0.78 }));
  c1.position.y = 2.6 * sc; c1.castShadow = true; g.add(c1);
  const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.6 * sc, 1.2 * sc, 1.6 * sc), new THREE.MeshStandardMaterial({ color: '#4da35a', roughness: 0.75 }));
  c2.position.set(0.15 * sc, 3.65 * sc, -0.1 * sc); c2.castShadow = true; g.add(c2);
  g.position.set(x, 0, z); return g;
}

function makeHouse(x, z, w, h, d, wallCol, roofCol, rotY = 0) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: wallCol, roughness: 0.72 }));
  body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.76, h * 0.42, 4), new THREE.MeshStandardMaterial({ color: roofCol, roughness: 0.65 }));
  roof.position.y = h + h * 0.21; roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
  const winMat = new THREE.MeshBasicMaterial({ color: '#ffefc2' });
  const frmMat = new THREE.MeshStandardMaterial({ color: '#4e3726', roughness: 0.75 });
  for (let row = 0; row < 2; row++) for (const wx of [-w * 0.26, w * 0.26]) {
    const fr = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.28, 0.14), frmMat); fr.position.set(wx, 2.1 + row * 2.5, d / 2 + 0.02); g.add(fr);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.06), winMat); gl.position.set(wx, 2.1 + row * 2.5, d / 2 + 0.10); g.add(gl);
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.15, 0.12), new THREE.MeshStandardMaterial({ color: '#6b4228', roughness: 0.75 }));
  door.position.set(0, 1.08, d / 2 + 0.03); g.add(door);
  g.position.set(x, 0, z); g.rotation.y = rotY; return g;
}

function makeLampPost(x, z) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.4, 8), new THREE.MeshStandardMaterial({ color: '#2b313c', metalness: 0.65, roughness: 0.35 }));
  pole.position.y = 2.2; pole.castShadow = true; g.add(pole);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.30, 12, 12), new THREE.MeshBasicMaterial({ color: '#ffebb0' }));
  globe.position.y = 4.55; g.add(globe); g.position.set(x, 0, z); return g;
}

function makeBench(x, z, rotY = 0) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#8a5b36', roughness: 0.78 });
  const iron = new THREE.MeshStandardMaterial({ color: '#2b313c', metalness: 0.6, roughness: 0.4 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.68), wood); seat.position.y = 0.68; g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.56, 0.12), wood); back.position.set(0, 1.08, -0.28); g.add(back);
  for (const lx of [-0.88, 0.88]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.62), iron); leg.position.set(lx, 0.34, 0); g.add(leg); }
  g.position.set(x, 0, z); g.rotation.y = rotY; return g;
}

function buildSets() {
  skyDayMat = new THREE.MeshBasicMaterial({ map: makeSkyDomeTex('#4d94e0', '#96ccf5', '#fce3b8'), side: THREE.BackSide, fog: false });
  skyDuskMat = new THREE.MeshBasicMaterial({ map: makeSkyDomeTex('#1c2c58', '#4f4e7e', '#e59a74'), side: THREE.BackSide, fog: false });
  skyDomeMesh = new THREE.Mesh(new THREE.SphereGeometry(115, 24, 16), skyDayMat);
  skyDomeMesh.name = 'SkyDome'; scene.add(skyDomeMesh);

  const cobbleTex = makeCobbleTex(), woodTex = makeWoodPlankTex();

  // SET 1: SUNLIT ROBLOX TOWN
  const town = new THREE.Group(); town.name = 'Set_Town';
  const grassFloor = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshStandardMaterial({ color: '#5c9c4e', roughness: 0.88 }));
  grassFloor.rotation.x = -Math.PI / 2; grassFloor.position.y = -0.04; grassFloor.name = 'Floor_Grass'; town.add(grassFloor);
  const plazaSq = new THREE.Mesh(new THREE.PlaneGeometry(42, 48), new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.72 }));
  plazaSq.rotation.x = -Math.PI / 2; plazaSq.receiveShadow = true; plazaSq.name = 'Floor_Cobble'; town.add(plazaSq);

  const hall = new THREE.Group();
  const hallBody = new THREE.Mesh(new THREE.BoxGeometry(11.5, 8.2, 6.8), new THREE.MeshStandardMaterial({ color: '#e6dcc8', roughness: 0.68 }));
  hallBody.position.set(0, 4.1, -14.5); hallBody.castShadow = true; hallBody.receiveShadow = true; hall.add(hallBody);
  const hallRoof = new THREE.Mesh(new THREE.ConeGeometry(9.2, 3.6, 4), new THREE.MeshStandardMaterial({ color: '#a84232', roughness: 0.65 }));
  hallRoof.position.set(0, 10.0, -14.5); hallRoof.rotation.y = Math.PI / 4; hall.add(hallRoof);
  const tower = new THREE.Mesh(new THREE.BoxGeometry(3.8, 5.4, 3.8), new THREE.MeshStandardMaterial({ color: '#dcd0b8', roughness: 0.68 }));
  tower.position.set(0, 11.4, -14.5); hall.add(tower);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(3.1, 3.2, 4), new THREE.MeshStandardMaterial({ color: '#394c6e', roughness: 0.55 }));
  spire.position.set(0, 15.6, -14.5); spire.rotation.y = Math.PI / 4; hall.add(spire);
  const clockDisc = new THREE.Mesh(new THREE.CircleGeometry(1.25, 24), new THREE.MeshBasicMaterial({ map: makeClockFaceTex() }));
  clockDisc.position.set(0, 11.8, -12.56); hall.add(clockDisc);
  for (const cx of [-4.2, -1.8, 1.8, 4.2]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.2, 12), new THREE.MeshStandardMaterial({ color: '#f2ece0', roughness: 0.6 }));
    col.position.set(cx, 2.6, -10.8); hall.add(col);
  }
  const steps = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.55, 2.4), new THREE.MeshStandardMaterial({ color: '#cfc7b8', roughness: 0.78 }));
  steps.position.set(0, 0.275, -10.4); hall.add(steps);
  town.add(hall);

  town.add(makeHouse(-13.5, -11, 6.2, 6.2, 5.6, '#f2d0a7', '#9e4738', 0.28));
  town.add(makeHouse(-14.5, -2.5, 6.4, 5.4, 5.4, '#c7dced', '#3b5878', Math.PI / 2));
  town.add(makeHouse(-14.5, 6.5, 6.0, 5.8, 5.4, '#f5e2b8', '#8d4834', Math.PI / 2));
  town.add(makeHouse(13.5, -11, 6.2, 6.4, 5.6, '#e8c4c4', '#4d4c6e', -0.28));
  town.add(makeHouse(14.5, -2.5, 6.4, 5.6, 5.4, '#d9e5c5', '#7c4832', -Math.PI / 2));
  town.add(makeHouse(14.5, 6.5, 6.0, 5.2, 5.4, '#f0d8be', '#3e546d', -Math.PI / 2));

  for (const [tx, tz, sc] of [[-9.2, -8.5, 1.15], [9.2, -8.5, 1.2], [-10.0, 2.0, 1.0], [10.0, 2.0, 1.05], [-9.4, 11.0, 1.1], [9.4, 11.0, 1.0]]) town.add(makeTree(tx, tz, sc));
  for (const [lx, lz] of [[-6.8, -6.5], [6.8, -6.5], [-6.8, 3.5], [6.8, 3.5]]) town.add(makeLampPost(lx, lz));
  town.add(makeBench(-7.5, -1.8, Math.PI / 2)); town.add(makeBench(7.5, -1.8, -Math.PI / 2));

  const cafeGrp = new THREE.Group(); cafeGrp.name = 'CafeTable';
  const tblTop = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.16, 24), new THREE.MeshStandardMaterial({ color: '#f2eadc', roughness: 0.45 }));
  tblTop.position.set(0, 0.96, 0.85); tblTop.castShadow = true; tblTop.receiveShadow = true; cafeGrp.add(tblTop);
  const tblLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.96, 12), new THREE.MeshStandardMaterial({ color: '#3b4250', metalness: 0.6, roughness: 0.4 }));
  tblLeg.position.set(0, 0.48, 0.85); cafeGrp.add(tblLeg);
  cafeGrp.visible = false; town.add(cafeGrp); SETS.cafeTable = cafeGrp;
  scene.add(town); SETS.town = town;

  // SET 2: GARY'S COZY BEDROOM
  const home = new THREE.Group(); home.name = 'Set_Home';
  const hFloor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.58 }));
  hFloor.rotation.x = -Math.PI / 2; hFloor.receiveShadow = true; hFloor.name = 'Floor_HomeWood'; home.add(hFloor);
  const rug = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.04, 4.6), new THREE.MeshStandardMaterial({ color: '#3d5878', roughness: 0.92 })); rug.position.set(0, 0.02, 0.4); home.add(rug);
  const rugB = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.05, 3.8), new THREE.MeshStandardMaterial({ color: '#d8c5a3', roughness: 0.90 })); rugB.position.set(0, 0.024, 0.4); home.add(rugB);
  const wallMat = new THREE.MeshStandardMaterial({ color: '#f0e6d6', roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55 });
  const backW = new THREE.Mesh(new THREE.BoxGeometry(14, 8.5, 0.35), wallMat); backW.position.set(0, 4.25, -4.4); home.add(backW);
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.35, 8.5, 14), wallMat); leftW.position.set(-5.8, 4.25, 1.5); home.add(leftW);
  const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.35, 8.5, 14), wallMat); rightW.position.set(5.8, 4.25, 1.5); home.add(rightW);
  const baseB = new THREE.Mesh(new THREE.BoxGeometry(14, 0.34, 0.42), trimMat); baseB.position.set(0, 0.17, -4.35); home.add(baseB);
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.7, 0.18), trimMat); winFrame.position.set(0, 4.4, -4.18); home.add(winFrame);
  homeWinMats = {
    morning: new THREE.MeshBasicMaterial({ map: makeSkyDomeTex('#5aa2e8', '#a8d6fa', '#ffdca8') }),
    afternoon: new THREE.MeshBasicMaterial({ map: makeSkyDomeTex('#4d92dc', '#9ecbf4', '#ffe29e') }),
    sunset: new THREE.MeshBasicMaterial({ map: makeSkyDomeTex('#664682', '#d46c5c', '#ffb668') }),
    night: new THREE.MeshBasicMaterial({ map: makeSkyDomeTex('#0d1630', '#1a284e', '#2c3d68') }),
  };
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.3), homeWinMats.morning); winGlass.position.set(0, 4.4, -4.08); home.add(winGlass);
  SETS.homeWinGlass = winGlass;
  const winH = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.10, 0.22), trimMat); winH.position.set(0, 4.4, -4.08); home.add(winH);
  const winV = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.4, 0.22), trimMat); winV.position.set(0, 4.4, -4.08); home.add(winV);
  for (const cx of [-1.85, 1.85]) { const cu = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.2, 0.24), new THREE.MeshStandardMaterial({ color: '#42618a', roughness: 0.85 })); cu.position.set(cx, 4.2, -4.02); home.add(cu); }
  const bedF = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.72, 2.5), new THREE.MeshStandardMaterial({ color: '#7a5130', roughness: 0.72 })); bedF.position.set(3.4, 0.36, -2.5); home.add(bedF);
  const matM = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.38, 2.3), new THREE.MeshStandardMaterial({ color: '#3b649c', roughness: 0.85 })); matM.position.set(3.4, 0.88, -2.5); home.add(matM);
  const pil = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 1.35), new THREE.MeshStandardMaterial({ color: '#f7f5f0', roughness: 0.82 })); pil.position.set(4.25, 1.15, -2.5); home.add(pil);
  const dTop = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 1.5), new THREE.MeshStandardMaterial({ color: '#8a5d38', roughness: 0.62 })); dTop.position.set(-3.3, 1.65, -2.9); home.add(dTop);
  for (const dx of [-4.6, -2.0]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.65, 1.35), new THREE.MeshStandardMaterial({ color: '#6b4528', roughness: 0.72 })); l.position.set(dx, 0.825, -2.9); home.add(l); }
  const lShade = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.45, 14), new THREE.MeshBasicMaterial({ color: '#ffe5a8' })); lShade.position.set(-2.6, 2.75, -3.1); home.add(lShade);
  const lStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 8), new THREE.MeshStandardMaterial({ color: '#d4a648', metalness: 0.7, roughness: 0.3 })); lStem.position.set(-2.6, 2.2, -3.1); home.add(lStem);
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 2.05), new THREE.MeshBasicMaterial({ map: makePixelArtPosterTex() })); poster.position.set(3.2, 4.3, -4.18); home.add(poster);
  home.visible = false; scene.add(home); SETS.home = home;

  // SET 3: OPEN-AIR TOWN SQUARE PAVILION STAGE
  const stage = new THREE.Group(); stage.name = 'Set_Stage';
  const stCobble = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.65 }));
  stCobble.rotation.x = -Math.PI / 2; stCobble.receiveShadow = true; stCobble.name = 'Floor_StageCobble'; stage.add(stCobble);
  const plat = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.45, 7.6), new THREE.MeshStandardMaterial({ color: '#d8d2c6', roughness: 0.68 }));
  plat.position.set(0, -0.225, -0.4); plat.receiveShadow = true; plat.name = 'Floor_Pavilion'; stage.add(plat);
  const makePod = (x, col) => {
    const pg = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.96, 0.85), new THREE.MeshStandardMaterial({ color: '#242c3c', roughness: 0.42, metalness: 0.35 })); b.position.set(x, 0.48, 0.88); pg.add(b);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.06, 0.88), new THREE.MeshBasicMaterial({ color: col })); bar.position.set(x, 0.96, 0.88); pg.add(bar);
    return pg;
  };
  SETS.podLeft = makePod(-3.1, '#58d5ff'); SETS.podRight = makePod(3.1, '#f5a642');
  stage.add(SETS.podLeft); stage.add(SETS.podRight);
  const bal = new THREE.Mesh(new THREE.BoxGeometry(16, 1.45, 0.45), new THREE.MeshStandardMaterial({ color: '#cfc7b8', roughness: 0.72 })); bal.position.set(0, 0.725, -4.6); stage.add(bal);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.16, 0.56), new THREE.MeshStandardMaterial({ color: '#ebe4d6', roughness: 0.62 })); cap.position.set(0, 1.52, -4.6); stage.add(cap);
  const timber = new THREE.MeshStandardMaterial({ color: '#5e3f27', roughness: 0.74 });
  for (const px of [-6.2, 6.2]) { const col = new THREE.Mesh(new THREE.BoxGeometry(0.46, 7.6, 0.46), timber); col.position.set(px, 3.8, -4.2); stage.add(col); }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.38, 0.48), timber); beam.position.set(0, 7.6, -4.2); stage.add(beam);
  for (let i = -5; i <= 5; i++) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), new THREE.MeshBasicMaterial({ color: '#ffe7a8' }));
    bulb.position.set(i * 1.15, 7.22 - Math.cos(i * 0.25) * 0.28, -4.1); stage.add(bulb);
  }
  stage.add(makeHouse(-10.5, -13.5, 6.4, 6.6, 5.4, '#c8b8a8', '#523b38', 0.25));
  stage.add(makeHouse(0.0, -15.5, 8.6, 7.8, 5.8, '#d4c8b8', '#424e68', 0.0));
  stage.add(makeHouse(10.5, -13.5, 6.4, 6.4, 5.4, '#bcc6d4', '#5c3c36', -0.25));
  stage.add(makeTree(-8.4, -7.8, 1.1)); stage.add(makeTree(8.4, -7.8, 1.1));
  stage.add(makeLampPost(-6.5, -6.2)); stage.add(makeLampPost(6.5, -6.2));

  const confCols = ['#38b862', '#ffd248', '#58f09c', '#ffffff', '#38b862'];
  for (let i = 0; i < 48; i++) {
    const cf = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.16), new THREE.MeshBasicMaterial({ color: confCols[i % 5], side: THREE.DoubleSide }));
    cf.name = 'VFX_Confetti'; cf.userData = { x: ((i * 2.17) % 10) - 5, z: ((i * 1.31) % 6) - 3, spd: 1.6 + (i % 5) * 0.45, ph: i * 0.7 };
    cf.visible = false; stage.add(cf); confettiMeshes.push(cf);
  }

  stage.visible = false; scene.add(stage); SETS.stage = stage;
}

// =============================================================================
// CLEAN CONTAINER-LESS EDITORIAL UI + ALWAYS 2-SCREEN COMPACT MONTAGE OVERLAY!
// =============================================================================

function drawEditorialStat(name, amount, accent, x, y, subNote = '', alpha = 1.0) {
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.translate(x, y);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.58)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 3;

  ctx.font = '800 26px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.strokeStyle = 'rgba(12, 16, 28, 0.85)'; ctx.lineWidth = 5;
  ctx.strokeText(name.toUpperCase(), 0, -34);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(name.toUpperCase(), 0, -34);

  ctx.font = '900 72px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.strokeStyle = 'rgba(12, 16, 28, 0.88)'; ctx.lineWidth = 8;
  ctx.strokeText(amount, 0, 22);
  ctx.fillStyle = amount === '$0' ? '#ffffff' : '#58f09c';
  ctx.fillText(amount, 0, 22);

  if (subNote) {
    ctx.font = '800 22px "Trebuchet MS", sans-serif';
    ctx.strokeStyle = 'rgba(12, 16, 28, 0.85)'; ctx.lineWidth = 4.5;
    ctx.strokeText(subNote, 0, 78);
    ctx.fillStyle = '#ffd858';
    ctx.fillText(subNote, 0, 78);
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = accent;
  ctx.fillRect(-68, 60, 136, 4);
  ctx.restore();
}

/**
 * ALWAYS 2-SCREEN (1v1 TWIN BOARDS) Montage Overlay so viewers immediately see who wins & gets K.O.'d!
 * Sits cleanly at y: 855..1405 below the 3D character + money mountain and above the y=1540 captions!
 */
function drawCompact2ScreenOverlay(frame, opts) {
  const { leftLabel, rightLabel = 'OPPONENT', leftAccent = '#58f09c', rightAccent = '#ff5268', leftSub = '', rightSub = '', alpha = 1.0 } = opts;
  const fmtMoney = (v) => v <= 0 ? '$0' : (v < 1 ? `$${v.toFixed(2)}` : `$${Math.round(v).toLocaleString()}`);
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  const y0 = 860;
  const cell = 23; // Crisp 230x460 twin wells fitting cleanly side-by-side!
  const lInfo = drawBlockSpinBoard(ctx, frame.p1, frame.t, {
    x: 42, y: y0, cellSize: cell, accent: leftAccent, label: leftLabel,
    subBadge: leftSub, dollarStr: fmtMoney(frame.p1.dollars), showNext: true, showGarbage: true,
  });
  const rInfo = drawBlockSpinBoard(ctx, frame.p2, frame.t, {
    x: 560, y: y0, cellSize: cell, accent: rightAccent, label: rightLabel,
    subBadge: rightSub, dollarStr: fmtMoney(frame.p2.dollars), showNext: true, showGarbage: true,
  });

  // Flying garbage attack bolts between the 2 screens!
  for (const bolt of (frame.bolts || [])) {
    const u = clamp((frame.t - bolt.t0) / Math.max(0.05, bolt.dur));
    const x0 = bolt.from === 1 ? lInfo.wellCenterX : rInfo.wellCenterX;
    const x1 = bolt.to === 1 ? lInfo.wellCenterX : rInfo.wellCenterX;
    const yb = lInfo.wellCenterY - 25;
    const bx = lerp(x0, x1, u);
    const by = yb - Math.sin(u * Math.PI) * 90;
    ctx.save();
    ctx.strokeStyle = bolt.color; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lerp(x0, x1, Math.max(0, u - 0.18)), yb - Math.sin(Math.max(0, u - 0.18) * Math.PI) * 90);
    ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawSpeedLines(t, col = '#ffffff', alpha = 0.28, yStart = 0, yHeight = H) {
  ctx.save(); ctx.beginPath(); ctx.rect(0, yStart, W, yHeight); ctx.clip();
  ctx.strokeStyle = col; ctx.globalAlpha = alpha;
  const cx = W / 2, cy = yStart + yHeight / 2;
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2 + Math.sin(t * 14 + i) * 0.03;
    const r0 = 310 + ((i * 37 + Math.floor(t * 220)) % 140);
    ctx.lineWidth = 1.5 + (i % 3) * 1.4;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0); ctx.lineTo(cx + Math.cos(ang) * (r0 + 460), cy + Math.sin(ang) * (r0 + 460)); ctx.stroke();
  }
  ctx.restore();
}

function buildCaptionChunks(words, maxW = 3, maxCh = 20) {
  const chunks = []; let cur = [];
  for (const w of words) {
    const cand = [...cur, w];
    if (cur.length && (cand.length > maxW || cand.map((x) => x.text).join(' ').length > maxCh || (w.start - cur[cur.length - 1].end) > 0.36)) { chunks.push(cur); cur = [w]; }
    else cur.push(w);
  }
  if (cur.length) chunks.push(cur);
  return chunks;
}

function drawKaraokeCaptions(t, yCenter = 1545) {
  let active = null;
  for (const ch of CAP_CHUNKS) if (t >= ch[0].start - 0.04 && t <= ch[ch.length - 1].end + 0.14) { active = ch; break; }
  if (!active) return;
  const fullText = active.map((w) => w.text).join(' ');
  const wordGap = 24; let fontSize = 58;
  ctx.font = `900 ${fontSize}px "Trebuchet MS", "Arial Black", sans-serif`;
  while (ctx.measureText(fullText).width + wordGap * Math.max(0, active.length - 1) > W - 160 && fontSize > 38) { fontSize -= 3; ctx.font = `900 ${fontSize}px "Trebuchet MS", "Arial Black", sans-serif`; }
  const spaceW = ctx.measureText(' ').width + wordGap;
  const widths = active.map((w) => ctx.measureText(w.text).width);
  let curX = (W - (widths.reduce((a, b) => a + b, 0) + spaceW * (active.length - 1))) / 2;
  ctx.save(); ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  for (let i = 0; i < active.length; i++) {
    const w = active[i], isAct = t >= w.start - 0.02 && t <= w.end + 0.08;
    ctx.save(); ctx.translate(curX + widths[i] / 2, yCenter); ctx.scale(isAct ? 1.07 : 1.0, isAct ? 1.07 : 1.0);
    ctx.font = `900 ${fontSize}px "Trebuchet MS", "Arial Black", sans-serif`; ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(8, 12, 22, 0.94)'; ctx.lineWidth = Math.round(fontSize * 0.22); ctx.strokeText(w.text, 0, 0);
    ctx.fillStyle = isAct ? '#ffd84d' : '#ffffff'; ctx.fillText(w.text, 0, 0); ctx.restore();
    curX += widths[i] + spaceW;
  }
  ctx.restore();
}

function evalZoomThenLeft(localU, basePos, targetPos) {
  if (localU < 0.72) {
    const z = easeIO(localU / 0.72);
    camera.position.set(lerp(basePos[0] + 0.5, basePos[0], z), lerp(basePos[1] + 0.25, basePos[1], z), lerp(basePos[2] + 2.0, basePos[2], z));
    lastFocusPt.set(targetPos[0], targetPos[1], targetPos[2]);
  } else {
    const p = easeIO((localU - 0.72) / 0.28);
    camera.position.set(lerp(basePos[0], basePos[0] - 4.0, p), lerp(basePos[1], basePos[1] + 0.15, p), lerp(basePos[2], basePos[2] - 0.8, p));
    lastFocusPt.set(lerp(targetPos[0], targetPos[0] - 3.4, p), targetPos[1], targetPos[2]);
  }
  camera.lookAt(lastFocusPt);
}

function getSimFrame(simObj, localT) {
  const arr = simObj.frames;
  return arr[clamp(Math.floor(localT * (simObj.fps || 30)), 0, arr.length - 1)];
}

function getTourneyFrame(t) {
  const ts = MATCHES.tournament1v1, swVt = ts.switchMatchVt;
  const invInterp = (anc, vt) => {
    if (vt <= anc[0][1]) return anc[0][0];
    for (let i = 1; i < anc.length; i++) {
      if (vt <= anc[i][1]) { const a0 = anc[i - 1], b0 = anc[i]; return a0[0] + ((vt - a0[1]) / Math.max(1e-5, b0[1] - a0[1])) * (b0[0] - a0[0]); }
    }
    return anc[anc.length - 1][0] + (vt - anc[anc.length - 1][1]);
  };
  let mvt = 0;
  if (t < SYNC.t_drop_start) mvt = invInterp(SYNC.p1_anchors, t);
  else if (t < SYNC.t_drop_end) mvt = swVt;
  else mvt = invInterp(SYNC.p2_anchors, t);
  return ts.frames[clamp(Math.floor(mvt * 30), 0, ts.frames.length - 1)];
}

// =============================================================================
// MASTER v3 TIMELINE CHOREOGRAPHY (ALL 2-SCREEN MONTAGES + MONEY MOUNTAINS + $1M BET)
// =============================================================================

function hideAll() {
  for (const k of Object.keys(CHARS)) CHARS[k].root.visible = false;
  for (const k of Object.keys(PHONES)) PHONES[k].visible = false;
  for (const k of Object.keys(MONEY)) MONEY[k].visible = false;
  SETS.town.visible = false; SETS.home.visible = false; SETS.stage.visible = false; SETS.cafeTable.visible = false;
  homeLampLight.intensity = 0.0;
  for (const bm of rainingBills) bm.visible = false;
  for (const cf of confettiMeshes) cf.visible = false;
  currentActiveChars = [];
}

function placeChar(key, x, y, z, rotY, faceKey) {
  const c = CHARS[key]; c.root.visible = true; c.root.position.set(x, y, z); c.root.rotation.set(0, rotY, 0);
  if (faceKey) c.setFace(faceKey); currentActiveChars.push(c); return c;
}

function showMoney(key, x, y, z, scale = 1.0) {
  const m = MONEY[key]; m.visible = true; m.position.set(x, y, z); m.scale.setScalar(scale); return m;
}

function updateSceneAt(t) {
  hideAll();
  const s1 = SEG.s01_drone_hook, s2 = SEG.s02_gary_age10, s3 = SEG.s03_gary_progress;
  const s4 = SEG.s04_montage_yellow_cat, s5 = SEG.s05_montage_mountains, s6 = SEG.s06_briggs_1m_bet;
  const s7 = SEG.s07_final_phase1, drop = SEG.drop_reveal, s8 = SEG.s08_truth_slomo, s9 = SEG.s09_victory_1m;

  const isSplitHighlight = t >= s7.start && t < (s9.start + 1.35);
  let overlayJob = null;

  camera.fov = isSplitHighlight ? 35 : 54;
  camera.aspect = isSplitHighlight ? (W / TOP_H) : (W / H);
  camera.updateProjectionMatrix();

  const renderAgeLossBeat = (label, simObj, segStart, segEnd, cfg) => {
    SETS.home.visible = true;
    SETS.homeWinGlass.material = homeWinMats[cfg.sky];
    scene.fog = new THREE.FogExp2(cfg.fog, 0.013);
    hemi.intensity = cfg.hemi; sunLight.intensity = cfg.sun; homeLampLight.intensity = cfg.lamp;

    const u = clamp((t - segStart) / Math.max(0.1, segEnd - segStart));
    const lt = clamp(u * (simObj.duration - 0.05), 0, simObj.duration - 0.05);
    const f = getSimFrame(simObj, lt);
    const postKoDt = f.p1.over ? Math.max(0, lt - (simObj.winT || simObj.duration * 0.65)) : 0;
    const face = f.p1.over ? (postKoDt > 0.72 ? cfg.faceAfter : cfg.faceKo) : (u > 0.42 ? cfg.faceMid : cfg.faceStart);

    const g = placeChar('gary', 0.0, 0, 0.8, cfg.rotY, face);
    g.poseTwoHandPhone(t, f.p1.over ? 0.35 : cfg.playSpd, f.p1.over ? 'slump' : cfg.poseMode);
    attachPhoneBetweenHands(PHONES.gary, g, -0.21, 0.18);

    // Distinct camera transitions per age so every defeat feels fresh and unmistakable!
    if (cfg.trans === 'zoomLeft') {
      evalZoomThenLeft(u, cfg.camBase, [0.0, 0.72, 0.8]);
    } else if (cfg.trans === 'slideRight') {
      const enter = easeOut(clamp(u / 0.18));
      const exit = u > 0.80 ? easeIO((u - 0.80) / 0.20) : 0;
      camera.position.set(lerp(3.2, cfg.camBase[0], enter) + exit * 3.8, cfg.camBase[1], lerp(cfg.camBase[2] + 1.4, cfg.camBase[2], u));
      lastFocusPt.set(lerp(1.4, 0.0, enter) + exit * 2.6, 0.72, 0.8);
      camera.lookAt(lastFocusPt);
    } else if (cfg.trans === 'pushLow') {
      const exit = u > 0.80 ? easeIO((u - 0.80) / 0.20) : 0;
      camera.position.set(lerp(-1.2, 0.2, easeIO(u)) - exit * 3.6, lerp(3.45, 2.95, easeIO(u)), lerp(10.4, 8.5, easeIO(u)));
      lastFocusPt.set(-exit * 2.8, 0.74, 0.8);
      camera.lookAt(lastFocusPt);
    } else {
      const enter = easeOut(clamp(u / 0.16));
      const exit = u > 0.82 ? easeIO((u - 0.82) / 0.18) : 0;
      camera.position.set(lerp(-2.4, 0.0, enter) - exit * 4.2, lerp(2.85, 3.15, u), lerp(9.8, 8.3, easeIO(u)));
      lastFocusPt.set(lerp(-1.2, 0.0, enter) - exit * 3.2, 0.74, 0.8);
      camera.lookAt(lastFocusPt);
    }

    overlayJob = () => {
      const a = u > 0.82 ? (1 - (u - 0.82) / 0.18) : 1;
      drawEditorialStat(label, '$0', cfg.accent, W / 2, 185, '', a);
      drawCompact2ScreenOverlay(f, { leftLabel: 'GARY', rightLabel: 'BOT', leftAccent: cfg.accent, rightAccent: '#f5a642', alpha: a });
    };
  };

  if (t < s2.start) {
    // --- ACT 1: "IN THIS TOWN" SUNLIT AERIAL DRONE INTRO (MOUNTAINS + FLOATING CASH!) ---
    SETS.town.visible = true; skyDomeMesh.material = skyDayMat;
    scene.fog = new THREE.FogExp2('#c6dff5', 0.0085); hemi.intensity = 1.15; sunLight.intensity = 1.95;

    const y = placeChar('yellow', -3.2, 0, 2.0, 0.35, 'yellow_casual_grin'); y.poseTwoHandPhone(t, 0.7, 'play'); attachPhoneBetweenHands(PHONES.yellow, y);
    const m = placeChar('mayor', 0.2, 0, -2.0, 0.0, 'sterling_proud_flex'); m.poseTwoHandPhone(t + 0.5, 0.5, 'flex'); attachPhoneBetweenHands(PHONES.mayor, m);
    const b = placeChar('briggs', 3.4, 0, 1.8, -0.35, 'briggs_confident_pro'); b.poseTwoHandPhone(t + 1.0, 0.9, 'flex'); attachPhoneBetweenHands(PHONES.briggs, b);
    showMoney('mountain25k', 5.0, 0, -2.4, 0.78);
    showMoney('piles5k', 0.2, 0, -4.2, 0.78);
    showRainingMoney(t, 28, 0.6, -1.0, 6.5, 4.5, 9.5, 0.85);

    const u = easeIO(clamp((t - s1.start) / Math.max(0.1, s2.start - s1.start)));
    camera.position.set(lerp(-4.8, 0.2, u), lerp(14.2, 3.8, u), lerp(23.5, 11.2, u));
    lastFocusPt.set(0.0, lerp(5.2, 2.0, u), lerp(-6.0, 0.5, u));
    camera.lookAt(lastFocusPt);

  } else if (t < s3.start) {
    // --- ACT 2A: GARY AGE 10 (MORNING BEDROOM — REAL CLUMSY LOSS #1!) ---
    renderAgeLossBeat('Gary • Age 10', MATCHES.garyAge10, s2.start, s3.start, {
      sky: 'morning', fog: '#eadcc8', hemi: 1.00, sun: 1.55, lamp: 1.6,
      rotY: 0.08, playSpd: 1.4, poseMode: 'slump', trans: 'zoomLeft', camBase: [0.3, 3.2, 9.5],
      faceStart: 'gary_clumsy_sweat', faceMid: 'gary_clumsy_sweat', faceKo: 'gary_shock_ko', faceAfter: 'gary_sad_penny',
      accent: '#ff5268',
    });

  } else if (t < SYNC.t_age16) {
    // --- ACT 2B: GARY AGE 14 (WARM AFTERNOON — DISTINCT TRANSITION + REAL LOSS #2!) ---
    renderAgeLossBeat('Gary • Age 14', MATCHES.garyAge14, s3.start, SYNC.t_age16, {
      sky: 'afternoon', fog: '#e2cfb4', hemi: 0.92, sun: 1.38, lamp: 2.2,
      rotY: -0.10, playSpd: 1.8, poseMode: 'play', trans: 'slideRight', camBase: [-0.4, 3.1, 9.1],
      faceStart: 'gary_determined_14', faceMid: 'gary_clumsy_sweat', faceKo: 'gary_shock_ko', faceAfter: 'gary_sad_penny',
      accent: '#ff8a4c',
    });

  } else if (t < SYNC.t_age18) {
    // --- ACT 2C: GARY AGE 16 (GOLDEN SUNSET — DISTINCT TRANSITION + REAL LOSS #3!) ---
    renderAgeLossBeat('Gary • Age 16', MATCHES.garyAge16, SYNC.t_age16, SYNC.t_age18, {
      sky: 'sunset', fog: '#c8a898', hemi: 0.80, sun: 1.05, lamp: 3.1,
      rotY: 0.12, playSpd: 2.2, poseMode: 'focused', trans: 'pushLow', camBase: [0.4, 3.05, 8.8],
      faceStart: 'gary_sweat_focus_16', faceMid: 'gary_sweat_focus_16', faceKo: 'gary_shock_ko', faceAfter: 'gary_sad_penny',
      accent: '#58d5ff',
    });

  } else if (t < s4.start) {
    // --- ACT 2D: GARY AGE 18 (MIDNIGHT LAMP — ULTRA-CLOSE REAL LOSS #4!) ---
    renderAgeLossBeat('Gary • Age 18', MATCHES.garyAge18, SYNC.t_age18, s4.start, {
      sky: 'night', fog: '#525870', hemi: 0.62, sun: 0.48, lamp: 4.6,
      rotY: 0.04, playSpd: 2.6, poseMode: 'focused', trans: 'midnight', camBase: [0.0, 3.05, 8.5],
      faceStart: 'gary_fierce_focus', faceMid: 'gary_struggle_grit', faceKo: 'gary_close_heartbreak_18', faceAfter: 'gary_sad_penny',
      accent: '#58d5ff',
    });

  } else if (t < SYNC.t_cat_start) {
    // --- ACT 3A: SIR YELLOW MAN ($120) — CASH STACK + RAINING BILLS + 2-SCREEN REAL K.O.! ---
    SETS.town.visible = true; skyDomeMesh.material = skyDayMat;
    scene.fog = new THREE.FogExp2('#c6dff5', 0.0085); hemi.intensity = 1.15; sunLight.intensity = 1.95;

    const u = clamp((t - s4.start) / Math.max(0.1, SYNC.t_cat_start - s4.start));
    const wf = getSimFrame(MATCHES.yellowWin, clamp(u * (MATCHES.yellowWin.duration - 0.05), 0, MATCHES.yellowWin.duration - 0.05));
    const y = placeChar('yellow', 0, 0, 1.2, 0.12, wf.p2.over ? 'yellow_hype_win' : 'yellow_focused_play');
    y.poseTwoHandPhone(t, 1.2, wf.p2.over ? 'flex' : 'play'); attachPhoneBetweenHands(PHONES.yellow, y);
    showMoney('small120', 2.0, 0, 0.4, 1.25);
    if (wf.p2.over) showRainingMoney(t, 20, 0, -0.4, 3.8, 1.4, 7.6, 1.0);

    evalZoomThenLeft(u, [0.4, 3.1, 9.2], [0, 0.85, 1.2]);

    overlayJob = () => {
      const a = u > 0.80 ? (1 - (u - 0.80) / 0.20) : 1;
      drawEditorialStat('Sir Yellow Man', wf.p2.over ? '$120' : '$0', '#58f09c', W / 2, 185, '', a);
      drawCompact2ScreenOverlay(wf, { leftLabel: 'SIR YELLOW', rightLabel: 'OPPONENT', leftAccent: '#58f09c', rightAccent: '#9eb2d4', alpha: a });
    };

  } else if (t < s5.start) {
    // --- ACT 3B: LUCKY CALICO 3D CAT ($0.25) — REPO VOXEL CAT + QUARTER + REAL 2-SCREEN WIN! ---
    SETS.town.visible = true; SETS.cafeTable.visible = true; skyDomeMesh.material = skyDayMat;
    scene.fog = new THREE.FogExp2('#c6dff5', 0.0085); hemi.intensity = 1.15; sunLight.intensity = 1.95;

    const u = clamp((t - SYNC.t_cat_start) / Math.max(0.1, s5.start - SYNC.t_cat_start));
    const catT = clamp(u * (MATCHES.catWin.duration - 0.05), 0, MATCHES.catWin.duration - 0.05);
    const cf = getSimFrame(MATCHES.catWin, catT);
    const pawSlap = snap(catT, 1.15, 0.20);

    const cat = CHARS.luckyCalico; cat.root.visible = true;
    cat.root.position.set(-0.22, 1.04, 0.72); cat.root.rotation.set(0, 0.24, 0);
    cat.setWinFace(cf.p2.over);
    cat.pawFR.rotation.x = catT < 1.1 ? -0.65 : lerp(-0.65, 0.12, pawSlap);
    cat.tail.rotation.z = Math.sin(t * 7.5) * 0.22;
    currentActiveChars.push(cat);

    PHONES.cat.visible = true; PHONES.cat.position.set(0.76, 1.24, 1.32); PHONES.cat.rotation.set(-0.90, -0.32, 0.16);
    if (cf.p2.over) {
      showMoney('quarter', -1.48, 1.48, 0.72, 1.42);
      showRainingMoney(t, 10, 0, 0.5, 3.2, 1.8, 7.2, 0.85);
    }

    evalZoomThenLeft(u, [0.3, 3.25, 7.6], [0, 0.85, 0.85]);

    overlayJob = () => {
      const a = u > 0.82 ? (1 - (u - 0.82) / 0.18) : 1;
      drawEditorialStat('Lucky Calico', cf.p2.over ? '$0.25' : '$0', '#ffbe44', W / 2, 185, '', a);
      drawCompact2ScreenOverlay(cf, { leftLabel: 'LUCKY CALICO', rightLabel: 'OPPONENT', leftAccent: '#ffbe44', rightAccent: '#9eb2d4', alpha: a });
    };

  } else if (t < SYNC.t_briggs_m) {
    // --- ACT 3C: MAYOR STERLING ($5,000) — TWIN MONEY PILES + RAINING BILLS + REAL K.O.! ---
    SETS.town.visible = true; skyDomeMesh.material = skyDayMat;
    scene.fog = new THREE.FogExp2('#c6dff5', 0.0085); hemi.intensity = 1.15; sunLight.intensity = 1.95;

    const u = clamp((t - s5.start) / Math.max(0.1, SYNC.t_briggs_m - s5.start));
    const mf = getSimFrame(MATCHES.mayorWin, clamp(u * (MATCHES.mayorWin.duration - 0.05), 0, MATCHES.mayorWin.duration - 0.05));
    const m = placeChar('mayor', 0, 0, -4.8, -0.08, mf.p2.over ? 'sterling_proud_flex' : 'sterling_announcer_grin');
    m.poseTwoHandPhone(t, 0.8, 'flex'); attachPhoneBetweenHands(PHONES.mayor, m);
    showMoney('piles5k', 0, 0, -5.0, 1.05);
    if (mf.p2.over) showRainingMoney(t, 36, 0, -6.2, 4.4, 1.4, 8.0, 1.05);

    evalZoomThenLeft(u, [-0.5, 3.15, 4.2], [0, 0.85, -4.8]);

    overlayJob = () => {
      const a = u > 0.80 ? (1 - (u - 0.80) / 0.20) : 1;
      drawEditorialStat('Mayor Sterling', mf.p2.over ? '$5,000' : '$0', '#ffd248', W / 2, 185, '', a);
      drawCompact2ScreenOverlay(mf, { leftLabel: 'STERLING', rightLabel: 'CHALLENGER', leftAccent: '#ffd248', rightAccent: '#9eb2d4', alpha: a });
    };

  } else if (t < SYNC.t_tom_m) {
    // --- ACT 3D: RICH BOY BRIGGS ($25,000) — TOWERING MONEY MOUNTAIN + HEAVY CASH RAIN! ---
    SETS.town.visible = true; skyDomeMesh.material = skyDayMat;
    scene.fog = new THREE.FogExp2('#c6dff5', 0.0085); hemi.intensity = 1.15; sunLight.intensity = 1.95;

    const u = clamp((t - SYNC.t_briggs_m) / Math.max(0.1, SYNC.t_tom_m - SYNC.t_briggs_m));
    const bf = getSimFrame(MATCHES.briggsWin, clamp(u * (MATCHES.briggsWin.duration - 0.05), 0, MATCHES.briggsWin.duration - 0.05));
    const b = placeChar('briggs', 0, 0, 1.6, 0.14, bf.p2.over ? 'briggs_laugh_mock' : 'briggs_confident_pro');
    b.poseTwoHandPhone(t * 1.2, 1.3, 'flex'); attachPhoneBetweenHands(PHONES.briggs, b);
    showMoney('mountain25k', 0, 0, -2.4, 1.08);
    showRainingMoney(t, bf.p2.over ? 56 : 24, 0, -0.6, 4.8, 1.6, 8.4, 1.15);

    evalZoomThenLeft(u, [0.5, 3.25, 10.6], [0, 0.9, 1.4]);

    overlayJob = () => {
      const a = u > 0.80 ? (1 - (u - 0.80) / 0.20) : 1;
      drawEditorialStat('Briggs', bf.p2.over ? '$25,000' : '$0', '#c77dff', W / 2, 185, '', a);
      drawCompact2ScreenOverlay(bf, { leftLabel: 'BRIGGS', rightLabel: 'CHALLENGER', leftAccent: '#c77dff', rightAccent: '#9eb2d4', alpha: a });
    };

  } else if (t < s6.start) {
    // --- ACT 3E: PRO COMMANDER TOM ($100,000) — MASSIVE TWIN MOUNTAINS + RAINING MONEY STORM (ZERO FIRE!) ---
    SETS.stage.visible = true; SETS.podLeft.visible = false; SETS.podRight.visible = false;
    skyDomeMesh.material = skyDuskMat; scene.fog = new THREE.FogExp2('#3a3e60', 0.009);
    hemi.intensity = 1.12; sunLight.intensity = 1.80;

    const u = clamp((t - SYNC.t_tom_m) / Math.max(0.1, s6.start - SYNC.t_tom_m));
    const tfm = getSimFrame(MATCHES.tomWin, clamp(u * (MATCHES.tomWin.duration - 0.05), 0, MATCHES.tomWin.duration - 0.05));
    const tm = placeChar('tom', 0, 0, 1.5, 0.0, tfm.p2.over ? 'tom_impressed_salute' : 'tom_focused_play');
    tm.poseTwoHandPhone(t * 0.8, 0.9, 'focused'); attachPhoneBetweenHands(PHONES.tom, tm);
    showMoney('twin100k', 0, 0, -0.6, 1.06);
    showRainingMoney(t, tfm.p2.over ? 76 : 44, 0, -0.5, 5.5, 1.8, 8.8, 1.25);

    evalZoomThenLeft(u, [0.0, 3.3, 11.2], [0, 0.95, 1.2]);

    overlayJob = () => {
      const a = u > 0.82 ? (1 - (u - 0.82) / 0.18) : 1;
      drawEditorialStat('Commander Tom', tfm.p2.over ? '$100,000' : '$0', '#ffd248', W / 2, 185, '', a);
      drawCompact2ScreenOverlay(tfm, { leftLabel: 'TOM', rightLabel: 'PRO RIVAL', leftAccent: '#ffd248', rightAccent: '#9eb2d4', alpha: a });
    };

  } else if (t < s7.start) {
    // --- ACT 3F: BRIGGS UNDERESTIMATES GARY & BETS A COLOSSAL $1,000,000 MOUNTAIN OF CASH! ---
    SETS.town.visible = true; skyDomeMesh.material = skyDuskMat;
    scene.fog = new THREE.FogExp2('#4a4c6e', 0.009); hemi.intensity = 1.08; sunLight.intensity = 1.75;

    const u = easeIO(clamp((t - s6.start) / Math.max(0.1, s7.start - s6.start)));
    const g = placeChar('gary', -1.85, 0, 1.4, 0.45, u > 0.50 ? 'gary_annoyed_glare' : 'gary_nervous');
    g.poseTwoHandPhone(t, 0.4, u > 0.50 ? 'focused' : 'slump'); attachPhoneBetweenHands(PHONES.gary, g);

    const b = placeChar('briggs', 1.75, 0, 1.4, -0.50, u > 0.48 ? 'briggs_arrogant_bet' : 'briggs_laugh_mock');
    b.poseTwoHandPhone(t, 1.2, 'flex'); attachPhoneBetweenHands(PHONES.briggs, b);

    showMoney('million', 0.1, 0, -3.6, 0.92);
    showRainingMoney(t, 38, 0.1, -1.8, 5.2, 3.2, 8.6, 0.92);

    camera.position.set(lerp(0.6, -0.2, u), 3.1, lerp(11.6, 10.2, u));
    lastFocusPt.set(0.0, 2.15, 0.6);
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      if (u > 0.46) drawEditorialStat("Briggs' Bet", '$1,000,000', '#ffd248', W / 2, 235);
    };

  } else if (isSplitHighlight) {
    // =========================================================================
    // ACT 4 & 5: 22% TOP 3D PAVILION ($1M MOUNTAIN + RICH FACES + RAINING CASH, ZERO FIRE!) / 78% 2-SCREEN!
    // =========================================================================
    SETS.stage.visible = true; SETS.podLeft.visible = true; SETS.podRight.visible = true;
    skyDomeMesh.material = skyDuskMat;
    const isDrop = t >= drop.start && t < drop.end;
    const isPhase2 = t >= drop.end;
    const tf = getTourneyFrame(t);
    const isSlomo = tf.speed < 0.82;

    scene.fog = new THREE.FogExp2(isDrop ? '#141a2c' : '#2a3350', 0.010);
    hemi.intensity = isDrop ? 0.85 : 1.12; sunLight.intensity = isDrop ? 1.25 : 1.75;

    showMoney('million', 0.0, 0, -5.2, 0.68);
    if (tf.p2.over) showRainingMoney(t, 72, 0, -1.5, 5.8, 3.5, 6.2, 1.35);
    else if (isPhase2 && tf.p1.sent >= 6) showRainingMoney(t, 30, 0, -2.5, 5.2, 2.8, 5.8, 1.0);

    // Expressive dynamic faces on ALL FOUR characters matching the exact live board state!
    const gFace = tf.p2.over ? 'gary_epic_grin'
      : (isDrop ? 'gary_locked_in'
      : (isPhase2 ? 'gary_fierce_focus'
      : (tf.p2.sent >= 3 ? 'gary_struggle_grit' : 'gary_nervous')));
    const bFace = tf.p2.over ? 'briggs_jaw_drop_shock'
      : (isPhase2 ? (tf.p2.danger || tf.p1.sent >= 12 ? 'briggs_panic_sweat' : (tf.p1.sent >= 4 ? 'briggs_confused_uhoh' : 'briggs_confident_pro'))
      : (tf.p2.sent >= 4 ? 'briggs_laugh_mock' : 'briggs_confident_pro'));
    const mFace = tf.p2.over ? 'sterling_jaw_drop'
      : (isPhase2 ? (tf.p1.sent >= 7 ? 'sterling_amazed_wow' : 'sterling_skeptical')
      : 'sterling_announcer_grin');
    const tFace = tf.p2.over ? 'tom_impressed_salute'
      : (isPhase2 ? (tf.p1.sent >= 7 ? 'tom_impressed_salute' : 'tom_intrigued_brow')
      : 'tom_stoic_pro');

    const g = placeChar('gary', -3.2, 0, 0.25, 0.16, gFace);
    g.poseTwoHandPhone(t, isPhase2 ? 2.2 : 1.0, isPhase2 ? 'focused' : 'slump');
    attachPhoneBetweenHands(PHONES.gary, g);

    const b = placeChar('briggs', 3.2, 0, 0.25, -0.16, bFace);
    if (tf.p2.over) { b.poseShockDrop(t, SYNC.tourney_p2_end - 0.2); PHONES.briggs.visible = false; }
    else { b.poseTwoHandPhone(t, isPhase2 ? 1.9 : 1.5, 'play'); attachPhoneBetweenHands(PHONES.briggs, b); }

    const m = placeChar('mayor', -2.1, 0, -3.5, 0.08, mFace); m.resetPose();
    const tm = placeChar('tom', 2.1, 0, -3.5, -0.08, tFace); tm.resetPose();

    const camZ = isDrop ? 6.4 : (isSlomo ? 8.3 : 9.4);
    const camX = isDrop ? -2.8 : (isSlomo ? -0.8 : 0.0);
    camera.position.set(camX, 2.38, camZ);
    lastFocusPt.set(isDrop ? -3.2 : 0.0, 2.02, 0.0);
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      if (isPhase2 && isSlomo) drawSpeedLines(t, '#9eeeff', 0.22, 0, TOP_H);

      ctx.fillStyle = '#0b0f18'; ctx.fillRect(0, TOP_H, W, H - TOP_H);
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(0, TOP_H, W, 2);

      if (isDrop || isSlomo) {
        ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '800 22px "Trebuchet MS", "Segoe UI", sans-serif';
        ctx.fillStyle = isSlomo ? '#7de4ff' : 'rgba(255,255,255,0.85)';
        ctx.fillText(isDrop ? 'LOCKED IN' : `0.20×  •  ${tf.slomoLabel}`, W / 2, TOP_H + 30);
        ctx.restore();
      }

      const zoom = isSlomo ? lerp(1.0, 1.05, (1.0 - tf.speed) / 0.8) : 1.0;
      const shMag = tf.flash ? 10 : (isSlomo ? 3 : 0);
      const sx = shMag * Math.sin(t * 95), sy = shMag * Math.cos(t * 112);

      ctx.save();
      ctx.beginPath(); ctx.rect(0, TOP_H + 46, W, H - TOP_H - 46); ctx.clip();
      ctx.translate(W / 2 + sx, TOP_H + 480 + sy); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -(TOP_H + 480));

      const fmtMoney = (v) => v <= 0 ? '$0' : (v >= 1000000 ? '$1,000,000' : `$${Math.round(v).toLocaleString()}`);
      const bY = TOP_H + 64, cell = 38;
      const leftInfo = drawBlockSpinBoard(ctx, tf.p1, tf.simT, {
        x: 24, y: bY, cellSize: cell, accent: '#58d5ff', label: 'GARY',
        subBadge: '', dollarStr: fmtMoney(tf.p1.dollars),
        showNext: true, showGarbage: true, isSlowMoFocus: isSlomo && tf.focusSide === 1,
      });
      const rightInfo = drawBlockSpinBoard(ctx, tf.p2, tf.simT, {
        x: 556, y: bY, cellSize: cell, accent: '#f5a642', label: 'BRIGGS',
        subBadge: tf.p2.over ? '' : '$1M BET', dollarStr: fmtMoney(tf.p2.dollars),
        showNext: true, showGarbage: true, isSlowMoFocus: isSlomo && tf.focusSide === 2,
      });

      for (const bolt of tf.bolts) {
        const u = clamp((tf.simT - bolt.t0) / Math.max(0.05, bolt.dur));
        const x0 = bolt.from === 1 ? leftInfo.wellCenterX : rightInfo.wellCenterX;
        const x1 = bolt.to === 1 ? leftInfo.wellCenterX : rightInfo.wellCenterX;
        const y0 = leftInfo.wellCenterY - 40;
        const bx = lerp(x0, x1, u), by = y0 - Math.sin(u * Math.PI) * 140;
        ctx.save(); ctx.strokeStyle = bolt.color; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(lerp(x0, x1, Math.max(0, u - 0.16)), y0 - Math.sin(Math.max(0, u - 0.16) * Math.PI) * 140); ctx.lineTo(bx, by); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
      ctx.restore();

      ctx.save(); ctx.font = '700 20px "Trebuchet MS", "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(220, 232, 250, 0.62)';
      ctx.fillText(`GRAY SENT +${tf.p1.sent}    •    KO  ${tf.p1.kos} – ${tf.p2.kos}    •    GRAY SENT +${tf.p2.sent}`, W / 2, 1344);
      ctx.restore();

      const goWord = SYNC.t_go_word || (s7.start + 0.65);
      if (t >= s7.start && t < goWord + 0.45) {
        const span = Math.max(0.4, goWord - s7.start), dtG = t - s7.start;
        const txt = dtG < span * 0.34 ? '3' : (dtG < span * 0.68 ? '2' : (dtG < span ? '1' : 'GO!'));
        ctx.save(); ctx.translate(W / 2, TOP_H + 460); ctx.font = 'italic 900 160px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeStyle = 'rgba(8,12,22,0.92)'; ctx.lineWidth = 20;
        ctx.strokeText(txt, 0, 0); ctx.fillStyle = txt === 'GO!' ? '#58f09c' : '#ffd248'; ctx.fillText(txt, 0, 0); ctx.restore();
      }

      if (tf.flash === 1) {
        ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.34)'; ctx.fillRect(0, 0, W, H);
        drawSpeedLines(t, '#000000', 0.55, TOP_H, H - TOP_H); ctx.restore();
      }
    };

  } else {
    // --- ACT 6: EPIC $1,000,000 RAINING CASH VICTORY (ZERO FIRE! 84 RAINING DOLLAR BILLS + $1M MOUNTAIN!) ---
    SETS.stage.visible = true; SETS.podLeft.visible = false; SETS.podRight.visible = false;
    skyDomeMesh.material = skyDuskMat; scene.fog = new THREE.FogExp2('#3a3e60', 0.0085);
    hemi.intensity = 1.18; sunLight.intensity = 1.92;

    const v0 = s9.start + 1.35;
    const g = placeChar('gary', 0.15, 0, 1.8, 0.0, 'gary_epic_grin'); g.poseCheer(t);

    showMoney('million', 0.15, 0, -2.8, 1.05);
    showRainingMoney(t, 84, 0.0, 0.6, 5.8, 4.2, 9.2, 1.25);

    const b = placeChar('briggs', 2.45, 0, 0.9, -0.38, 'briggs_jaw_drop_shock'); b.poseShockDrop(t, v0);
    const dropDt = Math.max(0, t - v0);
    const pY = Math.max(0.08, 1.85 - 9.2 * dropDt * dropDt);
    const bounce = dropDt > 0.44 ? Math.abs(Math.sin((dropDt - 0.44) * 14)) * 0.25 * Math.exp(-(dropDt - 0.44) * 4) : 0;
    PHONES.briggs.visible = true;
    PHONES.briggs.position.set(1.95 + Math.min(0.35, dropDt * 0.5), pY + bounce, 1.95);
    PHONES.briggs.rotation.set(Math.min(Math.PI / 2, dropDt * 3.4), 0.35, 0.4);

    const m = placeChar('mayor', -2.45, 0, 0.85, 0.38, 'sterling_jaw_drop'); m.poseShockDrop(t, v0);
    const tm = placeChar('tom', -1.85, 0, -1.25, 0.24, 'tom_impressed_salute'); tm.poseSalute();

    for (const cf of confettiMeshes) {
      cf.visible = true;
      const cy = 9.2 - ((t * cf.userData.spd + cf.userData.ph) % 9.4);
      cf.position.set(cf.userData.x + Math.sin(t * 3 + cf.userData.ph) * 0.45, Math.max(0.1, cy), cf.userData.z);
      cf.rotation.set(t * 4, t * 3 + cf.userData.ph, t * 2);
    }

    const u = easeIO(clamp((t - v0) / Math.max(0.1, DUR - v0)));
    camera.position.set(lerp(-0.3, 0.25, u), 3.3, lerp(13.2, 11.8, u));
    lastFocusPt.set(0.0, 2.35, 0.4);
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      drawEditorialStat('Gary', '$1,000,000', '#ffd248', W / 2, 235);
    };
  }

  return { isSplitHighlight, overlayJob };
}

// =============================================================================
// RENDER FRAME + GATE 2 DETAILS + RAYCASTER & ANTI-GHOST AUDIT
// =============================================================================

function renderFrame(t) {
  const { isSplitHighlight, overlayJob } = updateSceneAt(t);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, GW, GH); renderer.clear();
  if (isSplitHighlight) {
    renderer.setScissorTest(true);
    renderer.setViewport(0, GH - TOP_GH, GW, TOP_GH); renderer.setScissor(0, GH - TOP_GH, GW, TOP_GH);
    renderer.render(scene, camera); renderer.setScissorTest(false);
    ctx.fillStyle = '#0b0f18'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(glCanvas, 0, 0, GW, TOP_GH, 0, 0, W, TOP_H);
  } else {
    renderer.render(scene, camera);
    ctx.drawImage(glCanvas, 0, 0, GW, GH, 0, 0, W, H);
  }
  if (overlayJob) overlayJob();
  drawKaraokeCaptions(t, isSplitHighlight ? 1485 : 1545);
}

function isWorldVisible(obj) {
  let cur = obj;
  while (cur) { if (!cur.visible) return false; cur = cur.parent; }
  return true;
}

window.auditCameraSightline = (t) => {
  updateSceneAt(t); scene.updateMatrixWorld(true);
  for (let i = 0; i < currentActiveChars.length; i++) {
    for (let j = i + 1; j < currentActiveChars.length; j++) {
      const a = currentActiveChars[i], b = currentActiveChars[j];
      const d = Math.hypot(a.root.position.x - b.root.position.x, a.root.position.z - b.root.position.z);
      if (d < 1.75) return { clear: false, reason: `GHOST_OVERLAP(${a.name}+${b.name} d=${d.toFixed(2)})` };
    }
  }
  const dir = new THREE.Vector3().subVectors(lastFocusPt, camera.position);
  const targetDist = dir.length(); dir.normalize();
  const rc = new THREE.Raycaster(camera.position, dir, 0.25, Math.max(0.5, targetDist - 1.25));
  rc.camera = camera;
  const hits = rc.intersectObjects(scene.children, true);
  for (const h of hits) {
    if (!isWorldVisible(h.object)) continue;
    const nm = h.object.name || '';
    if (/ShadowDisc|Floor_|SkyDome|VFX_/i.test(nm)) continue;
    let p = h.object, isSubj = false;
    while (p) { if (/^Char_|^PurrfectPhone_|^Money_|CafeTable/i.test(p.name || '')) { isSubj = true; break; } p = p.parent; }
    if (isSubj) continue;
    return { clear: false, hit: nm || 'Prop', dist: +h.distance.toFixed(2), targetDist: +targetDist.toFixed(2) };
  }
  return { clear: true, targetDist: +targetDist.toFixed(2) };
};

window.renderFrameJpg = (t, q = 0.90) => { renderFrame(t); return outCanvas.toDataURL('image/jpeg', q).split(',')[1]; };

window.renderDetailShot = (mode) => {
  hideAll(); SETS.town.visible = true; skyDomeMesh.material = skyDayMat; scene.fog = null;
  hemi.intensity = 1.15; sunLight.intensity = 1.85; camera.fov = 44; camera.aspect = W / H; camera.updateProjectionMatrix();
  const map = {
    gary_struggle: () => { const c = placeChar('gary', 0, 0, 0, 0.14, 'gary_struggle_grit'); c.poseTwoHandPhone(1.0, 1.0, 'focused'); attachPhoneBetweenHands(PHONES.gary, c); camera.position.set(0.3, 2.35, 4.4); lastFocusPt.set(0, 2.05, 0); },
    briggs_laugh: () => { const c = placeChar('briggs', 0, 0, 0.8, -0.10, 'briggs_laugh_mock'); c.poseTwoHandPhone(0.8, 1.0, 'flex'); attachPhoneBetweenHands(PHONES.briggs, c); showMoney('mountain25k', 0, 0, -2.0, 1.05); showRainingMoney(1.2, 42, 0, -1.2, 4.4, 1.4, 7.6, 1.0); camera.position.set(0.0, 2.8, 8.6); lastFocusPt.set(0, 2.0, 0); },
    tom_rain: () => { const c = placeChar('tom', 0, 0, 0.8, 0.0, 'tom_impressed_salute'); c.poseSalute(); showMoney('twin100k', 0, 0, -1.0, 1.05); showRainingMoney(2.1, 68, 0, -1.0, 5.2, 1.8, 8.2, 1.1); camera.position.set(0.0, 2.9, 10.6); lastFocusPt.set(0, 2.0, 0); },
    million_mtn: () => { showMoney('million', 0, 0, 0, 0.95); showRainingMoney(1.5, 56, 0, 0, 5.5, 3.5, 8.6, 1.0); camera.position.set(0.8, 3.8, 12.2); lastFocusPt.set(0, 2.2, 0); },
    sterling_wow: () => { const c = placeChar('mayor', 0, 0, 0, 0.12, 'sterling_amazed_wow'); c.poseTwoHandPhone(0.5, 0.6, 'flex'); attachPhoneBetweenHands(PHONES.mayor, c); showMoney('piles5k', 0, 0, -0.4, 1.0); camera.position.set(0.0, 2.6, 7.6); lastFocusPt.set(0, 1.9, 0); },
    lucky_calico: () => { SETS.cafeTable.visible = true; const cat = CHARS.luckyCalico; cat.root.visible = true; cat.root.position.set(-0.22, 1.04, 0.72); cat.root.rotation.set(0, 0.24, 0); cat.setWinFace(false); PHONES.cat.visible = true; PHONES.cat.position.set(0.76, 1.24, 1.32); PHONES.cat.rotation.set(-0.75, -0.25, 0.12); showMoney('quarter', -1.48, 1.48, 0.72, 1.42); camera.position.set(-0.1, 2.55, 5.2); lastFocusPt.set(-0.22, 1.95, 0.75); },
    home_sunset: () => { SETS.town.visible = false; SETS.home.visible = true; SETS.homeWinGlass.material = homeWinMats.sunset; homeLampLight.intensity = 3.2; const c = placeChar('gary', -0.4, 0, 0.6, 0.15, 'gary_close_heartbreak_18'); c.poseTwoHandPhone(0.5, 0.5, 'slump'); attachPhoneBetweenHands(PHONES.gary, c); camera.position.set(0.8, 3.3, 9.6); lastFocusPt.set(0, 2.2, -1.0); },
    gary_side_temple: () => { const c = placeChar('gary', 0, 0, 0, Math.PI / 2 - 0.18, 'gary_locked_in'); c.resetPose(); camera.position.set(0, 2.15, 4.4); lastFocusPt.set(0, 1.85, 0); },
    grounded_lineup: () => { placeChar('gary', -3.0, 0, 0, 0.08, 'gary_epic_grin').resetPose(); placeChar('briggs', -1.0, 0, 0, 0.04, 'briggs_arrogant_bet').resetPose(); placeChar('mayor', 1.0, 0, 0, -0.04, 'sterling_proud_flex').resetPose(); placeChar('tom', 3.0, 0, 0, -0.08, 'tom_stoic_pro').resetPose(); camera.position.set(0, 1.65, 14.4); lastFocusPt.set(0, 1.45, 0); },
  };
  if (map[mode]) map[mode]();
  camera.lookAt(lastFocusPt);
  return { clear: true };
};

window.renderDetailJpg = (mode, q = 0.92) => {
  window.renderDetailShot(mode); renderer.setScissorTest(false); renderer.setViewport(0, 0, GW, GH); renderer.clear();
  renderer.render(scene, camera); ctx.drawImage(glCanvas, 0, 0, GW, GH, 0, 0, W, H);
  return outCanvas.toDataURL('image/jpeg', q).split(',')[1];
};

window.getGate2Picks = () => {
  const s1 = SEG.s01_drone_hook, s2 = SEG.s02_gary_age10, s3 = SEG.s03_gary_progress;
  const s4 = SEG.s04_montage_yellow_cat, s5 = SEG.s05_montage_mountains, s6 = SEG.s06_briggs_1m_bet;
  const s7 = SEG.s07_final_phase1, drop = SEG.drop_reveal, s8 = SEG.s08_truth_slomo, s9 = SEG.s09_victory_1m;
  const sw = SYNC.slomo_windows || [];
  return {
    montage: [
      ['Town Drone & Cash', s1.start + 1.4],
      ['Age 10 Morning Loss', lerp(s2.start, s3.start, 0.72)],
      ['Age 16 Sunset Loss', lerp(SYNC.t_age16, SYNC.t_age18, 0.70)],
      ['Age 18 Night Close Loss', lerp(SYNC.t_age18, s4.start, 0.70)],
      ['Sir Yellow $120 Rain', lerp(s4.start, SYNC.t_cat_start, 0.68)],
      ['Lucky Calico 3D $0.25', lerp(SYNC.t_cat_start, s5.start, 0.68)],
      ['Sterling $5k Rain', lerp(s5.start, SYNC.t_briggs_m, 0.68)],
      ['Briggs $25k Mtn Rain', lerp(SYNC.t_briggs_m, SYNC.t_tom_m, 0.68)],
      ['Tom $100k Cash Storm', lerp(SYNC.t_tom_m, s6.start, 0.68)],
    ],
    tournament: [
      ['Briggs $1M Bet Plaza', s6.start + 6.8],
      ['3-2-1-GO Empty Start', SYNC.t_go_word + 0.08],
      ['Gary Struggling Ph1', s7.start + 4.4],
      ['Silence Drop Locked In', drop.start + 0.25],
      ['Gary Cleaning Up', s8.start + 2.5],
      ['SlowMo 1 4-Row Clear', sw[0] ? sw[0][1] : s8.start + 10.0],
      ['4-In-A-Row Streak', sw[0] ? sw[0][1] + 1.15 : s8.start + 11.4],
      ['SlowMo 2 4-Row Clear', sw[1] ? sw[1][1] : s8.start + 13.8],
      ['$1M Raining Cash Win', s9.start + 3.8],
    ],
    details: [
      ['Gary Struggle Face', 0, 'gary_struggle'],
      ['Briggs Mock + Cash Rain', 0, 'briggs_laugh'],
      ['Tom $100k Cash Rain', 0, 'tom_rain'],
      ['$1M Pyramid + Rain', 0, 'million_mtn'],
      ['Sterling Amazed Face', 0, 'sterling_wow'],
      ['Lucky Calico 3D Model', 0, 'lucky_calico'],
      ['Bedroom Sunset Heartbrk', 0, 'home_sunset'],
      ['Gary Temple Check', 0, 'gary_side_temple'],
      ['Grounded Soles Lineup', 0, 'grounded_lineup'],
    ],
  };
};

// =============================================================================
// ASYNC INIT
// =============================================================================

async function init() {
  try {
    const faceNames = [
      'gary_clumsy_sweat', 'gary_shock_ko', 'gary_sad_penny', 'gary_determined_14', 'gary_sweat_focus_16',
      'gary_close_heartbreak_18', 'gary_nervous', 'gary_annoyed_glare', 'gary_struggle_grit',
      'gary_locked_in', 'gary_fierce_focus', 'gary_epic_grin',
      'briggs_smug_bully', 'briggs_laugh_mock', 'briggs_arrogant_bet', 'briggs_confident_pro',
      'briggs_confused_uhoh', 'briggs_panic_sweat', 'briggs_jaw_drop_shock',
      'sterling_proud_flex', 'sterling_announcer_grin', 'sterling_skeptical', 'sterling_amazed_wow', 'sterling_jaw_drop',
      'tom_stoic_pro', 'tom_focused_play', 'tom_intrigued_brow', 'tom_impressed_salute',
      'yellow_casual_grin', 'yellow_focused_play', 'yellow_hype_win', 'yellow_shocked',
    ];
    const phoneKeys = ['gary', 'briggs', 'mayor', 'tom', 'yellow', 'cat'];
    const gltfLoader = new GLTFLoader();
    const loadGlb = (url) => new Promise((res, rej) => gltfLoader.load(url, (g) => res(g.scene), undefined, rej));

    const [voResp, simResp] = await Promise.all([
      fetch('/projects/blockspin-town/assets/audio/vo-words.json').then((r) => r.json()),
      fetch('/projects/blockspin-town/assets/sim/matches-timeline.json').then((r) => r.json()),
      ...faceNames.map(async (k) => { FACES[k] = await loadImg(`/projects/blockspin-town/assets/textures/${k}.png`); }),
      ...phoneKeys.map(async (k) => { PHONE_TEX[k] = await loadTex(`/projects/blockspin-town/assets/textures/purrfectphone_back_${k}.png`); }),
    ]);

    VO_WORDS = voResp.words || [];
    CAP_CHUNKS = buildCaptionChunks(VO_WORDS, 3, 20);
    DUR = Number(voResp.duration || 105.0);
    for (const s of (voResp.segments || [])) SEG[s.id] = s;
    MATCHES = simResp;

    const findWordT = (sub, segId, fb, exact = false) => {
      const hit = VO_WORDS.find((w) => {
        if (w.seg !== segId) return false;
        const wt = w.text.toLowerCase().replace(/[.,!?—-]+$/g, '').replace(/^[.,!?—-]+/g, '');
        return exact ? wt === sub : wt.includes(sub);
      });
      return hit ? Number(hit.start) : fb;
    };

    const t_age16 = findWordT('sixteen', 's03_gary_progress', SEG.s03_gary_progress.start + 2.8) - 0.16;
    const t_age18 = findWordT('eighteen', 's03_gary_progress', t_age16 + 4.2) - 0.16;
    const t_cat_start = findWordT('lucky', 's04_montage_yellow_cat', SEG.s04_montage_yellow_cat.start + 6.0) - 0.28;
    const t_briggs_m = findWordT('rich', 's05_montage_mountains', SEG.s05_montage_mountains.start + 3.2) - 0.15;
    const t_tom_m = findWordT('pro', 's05_montage_mountains', t_briggs_m + 4.0) - 0.22;

    const t_go_word = findWordT('go', 's07_final_phase1', SEG.s07_final_phase1.start + 0.65, true);
    const t_tspin_word = findWordT('four', 's08_truth_slomo', SEG.s08_truth_slomo.start + 10.0, true);
    const t_quad_word = findWordT('four-row', 's08_truth_slomo', SEG.s08_truth_slomo.start + 13.8);
    const t_ko_word = findWordT('knocked', 's09_victory_1m', SEG.s09_victory_1m.start + 0.65);

    const tourney_p1_start = t_go_word, tourney_p1_end = SEG.drop_reveal.start;
    const tourney_p2_start = SEG.drop_reveal.end, tourney_p2_end = t_ko_word + 0.05;
    const ts = MATCHES.tournament1v1, marks = ts.slomoMarks || [];
    const p1_anchors = [[0.0, tourney_p1_start], [ts.switchMatchVt, tourney_p1_end]];
    const p2_anchors = marks.length >= 3
      ? [[ts.switchMatchVt, tourney_p2_start], [marks[0].matchVt, t_tspin_word + 0.06], [marks[1].matchVt, t_quad_word + 0.08], [marks[2].matchVt, t_ko_word + 0.04]]
      : [[ts.switchMatchVt, tourney_p2_start], [ts.koMatchVt, tourney_p2_end]];
    const slomo_windows = [
      [t_tspin_word - 0.55, t_tspin_word + 0.06, t_tspin_word + 0.62],
      [t_quad_word - 0.55, t_quad_word + 0.08, t_quad_word + 0.62],
      [t_ko_word - 0.55, t_ko_word + 0.04, t_ko_word + 0.65],
    ];
    SYNC = {
      t_age16, t_age18, t_cat_start, t_briggs_m, t_tom_m, t_go_word,
      tourney_p1_start, tourney_p1_end, tourney_p2_start, tourney_p2_end,
      p1_anchors, p2_anchors, t_drop_start: SEG.drop_reveal.start, t_drop_end: SEG.drop_reveal.end, slomo_windows,
    };

    const [gGlb, bGlb, mGlb, tGlb, yGlb, calicoGlb] = await Promise.all([
      loadGlb('/assets/characters/king_gary_v4.glb'),
      loadGlb('/assets/characters/briggs_prince_v4.glb'),
      loadGlb('/assets/characters/rival_mayor_v3.glb'),
      loadGlb('/assets/characters/valley_tom_v5.glb'),
      loadGlb('/assets/characters/sir_yellow_man_v3.glb'),
      loadGlb('/projects/blockspin-town/assets/models/lucky_calico_v1.glb'),
    ]);

    buildSets();
    buildMoneyProps3D();

    CHARS.gary = wrapRobloxRig(gGlb, 'Gary', { skinHex: '#f4d0ae', scale: 0.66, hidePatterns: [/Crown/i] });
    CHARS.briggs = wrapRobloxRig(bGlb, 'Briggs', { skinHex: '#efc7a4', scale: 0.68, hidePatterns: [/Crown/i] });
    CHARS.mayor = wrapRobloxRig(mGlb, 'MayorSterling', { skinHex: '#f1caa6', scale: 0.68, hidePatterns: [/GoldenHoe|Scroll|Shades/i] });
    CHARS.tom = wrapRobloxRig(tGlb, 'CommanderTom', { skinHex: '#eac29e', scale: 0.68, hidePatterns: [/HexSigil/i] });
    CHARS.yellow = wrapRobloxRig(yGlb, 'SirYellowMan', { skinHex: '#f3cfad', scale: 0.67, hidePatterns: [/Crown|Shades/i] });
    CHARS.luckyCalico = wrapLuckyCalico3D(calicoGlb);
    for (const k of Object.keys(CHARS)) scene.add(CHARS[k].root);

    PHONES.gary = buildPurrfectPhone3D('gary', '#58d5ff', 0.90);
    PHONES.briggs = buildPurrfectPhone3D('briggs', '#f5a642', 0.92);
    PHONES.mayor = buildPurrfectPhone3D('mayor', '#ffd248', 0.90);
    PHONES.tom = buildPurrfectPhone3D('tom', '#ffd248', 0.92);
    PHONES.yellow = buildPurrfectPhone3D('yellow', '#58f09c', 0.90);
    PHONES.cat = buildPurrfectPhone3D('cat', '#f38732', 1.22);
    for (const k of Object.keys(PHONES)) { PHONES[k].visible = false; scene.add(PHONES[k]); }

    renderFrame(0.5);
    window.SCENE_READY = true;
  } catch (err) {
    console.error(err);
    window.SCENE_ERROR = String(err && err.stack ? err.stack : err);
  }
}

init();
