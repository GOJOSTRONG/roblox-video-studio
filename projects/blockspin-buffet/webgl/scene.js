// =============================================================================
// IN THIS TOWN: BLOCKSPIN BUFFET — 1:45 Comedy Culinary Tournament (v6 Cast!)
// =============================================================================
// Features:
//   - 4 Brand-New Stylized 3D Culinary Worlds: Festival Boulevard, Pirate Seafood Pier,
//     Twilight Potion Bakery Patio, and Grand Sunset Kitchen Colosseum + Dish Sink!
//   - 7 Upgraded v6 Storybook-Crafted Character GLBs (stitched fabrics, brass buttons,
//     pirate hook, glowing belt potions, pearl necklace, puffy toque, toggleable Briggs
//     dishwashing apron/gloves/sponge) + custom 3D voxel Chef Cat + 5 3D Food Props!
//   - 84 Tumbling 3D Falling Cakes, Pies & Golden Stars + Escalating 3D Feast Mountains (ZERO fire!)
//   - 38 Dynamic 3D Facial Expressions (ZERO floating 2D emoticons!)
//   - 100% Pure-Mechanics 2-Screen BlockSpin Engine (Zero fake wins, exact visual K.O. sync!)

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
renderer.toneMappingExposure = 1.14;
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
// WARM CULINARY 3-POINT LIGHTING & PROCEDURAL TEXTURES
// =============================================================================

const hemi = new THREE.HemisphereLight('#fff0d8', '#684e3d', 1.12);
scene.add(hemi);

const sunLight = new THREE.DirectionalLight('#fff2d4', 1.92);
sunLight.position.set(11, 18, 13);
sunLight.castShadow = true;
const sRes = FAST_SHADOW ? 512 : 1024;
sunLight.shadow.mapSize.set(sRes, sRes);
sunLight.shadow.camera.left = -18; sunLight.shadow.camera.right = 18;
sunLight.shadow.camera.top = 18; sunLight.shadow.camera.bottom = -18;
sunLight.shadow.bias = -0.0008;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight('#ffd0a6', 0.68);
fillLight.position.set(-10, 8, 7);
scene.add(fillLight);

const lanternLight = new THREE.PointLight('#ffbf68', 0.0, 16, 1.5);
lanternLight.position.set(0, 4.2, 0.5);
scene.add(lanternLight);

function makeTerracottaCobbleTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#b99c80'; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 12; row++) {
    const off = (row % 2) * 24;
    for (let col = -1; col < 12; col++) {
      const n = (row * 17 + col * 29) % 3;
      const cols = ['#d8b998', '#c9a684', '#e0c6a4'];
      g.fillStyle = cols[n];
      g.fillRect(col * 46 + off + 3, row * 43 + 3, 40, 37);
      g.fillStyle = 'rgba(255,248,236,0.22)';
      g.fillRect(col * 46 + off + 3, row * 43 + 3, 40, 5);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeDockPlankTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#73563c'; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) {
    const v = 112 + ((row * 19) % 24);
    g.fillStyle = `rgb(${v}, ${Math.round(v * 0.78)}, ${Math.round(v * 0.58)})`;
    g.fillRect(0, row * 64 + 3, 512, 58);
    g.fillStyle = 'rgba(34,20,10,0.42)';
    g.fillRect(0, row * 64, 512, 4);
    g.fillStyle = '#382a1e';
    for (const nx of [22, 488]) { g.beginPath(); g.arc(nx, row * 64 + 32, 4, 0, Math.PI * 2); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeCheckerKitchenTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) {
    g.fillStyle = (r + k) % 2 === 0 ? '#f7f0e2' : '#d6b692';
    g.fillRect(k * 64, r * 64, 64, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeAwningTex(colA, colB = '#fff8ee') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  for (let k = 0; k < 8; k++) {
    g.fillStyle = k % 2 === 0 ? colA : colB;
    g.fillRect(k * 32, 0, 32, 256);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePhoneScreenTex(accentHex = '#ffd858') {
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
  g.fillStyle = 'rgba(255,248,236,0.30)';
  for (const [cx, cy, rx, ry] of [[110, 170, 84, 22], [320, 140, 96, 26], [430, 210, 72, 18], [210, 230, 68, 16]]) {
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// =============================================================================
// GLOBAL STATE
// =============================================================================

const FACES = {}, PHONE_TEX = {}, CHARS = {}, PHONES = {}, SETS = {}, PROPS = {}, FEASTS = {};
let VO_WORDS = [], CAP_CHUNKS = [], SEG = {}, DUR = 105.0;
let MATCHES = null, SYNC = null;
let skySunnyMat, skyPierMat, skyBakeryMat, skySunsetMat, skyDomeMesh;
let fallingFoods = [], soapBubbles = [];
let lastFocusPt = new THREE.Vector3(0, 2.2, 0);
let currentActiveChars = [];

// =============================================================================
// 3D FEAST MOUNTAINS & 84 TUMBLING FALLING CAKES / PIES / GOLDEN STARS (ZERO FIRE!)
// =============================================================================

function cloneProp(template, x, y, z, sc = 1.0, ry = 0) {
  const cl = template.clone(true);
  cl.position.set(x, y, z);
  cl.scale.setScalar(sc);
  cl.rotation.y = ry;
  cl.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return cl;
}

function buildFeastsAndFoodRain(cakeTmpl, pieTmpl, sliceTmpl) {
  const goldMat = new THREE.MeshStandardMaterial({ color: '#ffd84d', roughness: 0.24, metalness: 0.58, emissive: '#ffae24', emissiveIntensity: 0.25 });
  const berryMat = new THREE.MeshStandardMaterial({ color: '#ff7da8', roughness: 0.36 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#fff8ee', roughness: 0.40 });
  const plateMat = new THREE.MeshStandardMaterial({ color: '#f2c842', roughness: 0.26, metalness: 0.65 });

  // 1. Madam Pearl's Strawberry Cake Tower!
  const pearl = new THREE.Group(); pearl.name = 'Feast_Pearl';
  for (const [px, py, pz, sc, ry] of [
    [-2.05, 0, -0.7, 1.35, 0.2], [2.05, 0, -0.7, 1.35, -0.3],
    [-1.4, 1.35, -1.35, 1.15, 0.5], [1.4, 1.35, -1.35, 1.15, -0.4],
    [0.0, 0, -1.85, 1.65, 0.0], [0.0, 1.85, -1.85, 1.25, 0.6],
  ]) pearl.add(cloneProp(cakeTmpl, px, py, pz, sc, ry));
  pearl.visible = false; scene.add(pearl); FEASTS.pearl = pearl;

  // 2. Chef Cat's Towering Fish-Cake Feast!
  const catF = new THREE.Group(); catF.name = 'Feast_ChefCat';
  catF.add(cloneProp(cakeTmpl, -1.35, 0, -0.55, 0.85, 0.2));
  catF.add(cloneProp(pieTmpl,  1.35, 0, -0.55, 0.90, -0.2));
  catF.add(cloneProp(cakeTmpl, -1.35, 1.02, -0.55, 0.66, 0.7));
  // Cute gleaming golden fish trophy perched atop a cake!
  const fishBody = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), goldMat);
  fishBody.scale.set(1.5, 0.78, 0.52); fishBody.position.set(1.35, 0.88, -0.55); catF.add(fishBody);
  const fishTail = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.34, 4), goldMat);
  fishTail.rotation.z = -Math.PI / 2; fishTail.position.set(1.88, 0.88, -0.55); catF.add(fishTail);
  catF.visible = false; scene.add(catF); FEASTS.chefCat = catF;

  // 3. Baker Tom's Roaring Twin Pastry & Pie Towers!
  const tom = new THREE.Group(); tom.name = 'Feast_BakerTom';
  for (const sx of [-2.45, 2.45]) {
    tom.add(cloneProp(pieTmpl,  sx, 0, -1.1, 1.65, sx * 0.2));
    tom.add(cloneProp(cakeTmpl, sx * 0.96, 0.92, -1.1, 1.48, -sx * 0.2));
    tom.add(cloneProp(pieTmpl,  sx * 0.94, 2.65, -1.1, 1.25, 0.4));
    tom.add(cloneProp(cakeTmpl, sx * 0.92, 3.38, -1.1, 1.05, 0.8));
  }
  tom.add(cloneProp(cakeTmpl, 0, 0, -2.2, 1.9, 0.2));
  tom.add(cloneProp(pieTmpl,  0, 2.1, -2.2, 1.5, 0.5));
  tom.visible = false; scene.add(tom); FEASTS.bakerTom = tom;

  // 4. Food Critic Briggs' Towering Golden VIP Buffet!
  const brig = new THREE.Group(); brig.name = 'Feast_Briggs';
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.65, 24), plateMat);
  ped.position.set(0, 0.325, -2.1); ped.receiveShadow = true; brig.add(ped);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    brig.add(cloneProp(i % 2 === 0 ? cakeTmpl : pieTmpl, Math.cos(a) * 2.1, 0.65, -2.1 + Math.sin(a) * 1.4, 1.45, a));
  }
  brig.add(cloneProp(cakeTmpl, 0, 0.65, -2.1, 2.15, 0.0));
  brig.add(cloneProp(cakeTmpl, 0, 3.05, -2.1, 1.45, 0.8));
  brig.visible = false; scene.add(brig); FEASTS.briggs = brig;

  // 5. COLOSSAL ALL-YOU-CAN-EAT ROYAL BUFFET MOUNTAIN (Grand Bet & Victory Finale!)
  const royal = new THREE.Group(); royal.name = 'Feast_RoyalBuffet';
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.9, 0.72, 28), plateMat);
  base1.position.set(0, 0.36, 0); base1.receiveShadow = true; royal.add(base1);
  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.4, 0.65, 24), creamMat);
  base2.position.set(0, 1.04, 0); royal.add(base2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    royal.add(cloneProp(i % 2 === 0 ? cakeTmpl : pieTmpl, Math.cos(a) * 3.1, 0.72, Math.sin(a) * 2.4, 1.45, a));
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    royal.add(cloneProp(i % 2 === 0 ? pieTmpl : cakeTmpl, Math.cos(a) * 1.85, 1.36, Math.sin(a) * 1.45, 1.35, a));
  }
  royal.add(cloneProp(cakeTmpl, 0, 1.36, 0, 2.40, 0.1));
  royal.add(cloneProp(cakeTmpl, 0, 4.10, 0, 1.60, 0.7));
  royal.add(cloneProp(sliceTmpl, 0, 6.05, 0, 1.65, 0.2));
  royal.visible = false; scene.add(royal); FEASTS.royal = royal;

  // 6. 84 Tumbling 3D Falling Cakes, Pies, Berry Cupcakes & Golden Stars (ZERO fire!)
  const starGeo = new THREE.OctahedronGeometry(0.28, 0);
  const cupBaseGeo = new THREE.CylinderGeometry(0.22, 0.16, 0.24, 10);
  const cupTopGeo  = new THREE.SphereGeometry(0.24, 10, 8);
  const pieMiniGeo = new THREE.CylinderGeometry(0.32, 0.28, 0.14, 12);
  const pieCrustMat = new THREE.MeshStandardMaterial({ color: '#dfa04a', roughness: 0.56 });
  const cakeMiniGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.26, 12);

  for (let i = 0; i < 84; i++) {
    let m;
    const kind = i % 4;
    if (kind === 0) {
      // Frosted mini cupcake group!
      m = new THREE.Group();
      const b = new THREE.Mesh(cupBaseGeo, pieCrustMat); m.add(b);
      const top = new THREE.Mesh(cupTopGeo, i % 8 === 0 ? creamMat : berryMat); top.position.y = 0.16; m.add(top);
    } else if (kind === 1) {
      m = new THREE.Mesh(starGeo, goldMat);
    } else if (kind === 2) {
      m = new THREE.Mesh(pieMiniGeo, pieCrustMat);
    } else {
      m = new THREE.Group();
      const sp = new THREE.Mesh(cakeMiniGeo, creamMat); m.add(sp);
      const fr = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.09, 12), berryMat); fr.position.y = 0.12; m.add(fr);
    }
    m.name = 'VFX_FallingFood';
    m.userData = {
      ox: (((i * 1.73) % 1.0) - 0.5) * 2.0,
      oz: (((i * 2.41) % 1.0) - 0.5) * 2.0,
      spd: 1.55 + (i % 7) * 0.28,
      ph: i * 0.63,
      sway: 0.34 + (i % 5) * 0.14,
      rx: 2.0 + (i % 4) * 0.7,
      ry: 1.8 + (i % 5) * 0.6,
    };
    m.visible = false;
    scene.add(m);
    fallingFoods.push(m);
  }
}

function showFallingFoodRain(t, count, cx = 0, cz = -1.2, spreadX = 4.8, spreadZ = 1.6, yTop = 8.8, speedMult = 1.0) {
  const n = Math.min(count, fallingFoods.length);
  for (let i = 0; i < n; i++) {
    const b = fallingFoods[i], u = b.userData;
    b.visible = true;
    const fallH = yTop + 0.6;
    const y = yTop - ((t * u.spd * speedMult + u.ph * 1.7) % fallH);
    b.position.set(
      cx + u.ox * spreadX + Math.sin(t * 2.6 + u.ph) * u.sway,
      Math.max(0.14, y),
      cz + u.oz * spreadZ + Math.cos(t * 2.0 + u.ph) * (u.sway * 0.5),
    );
    b.rotation.set(
      Math.sin(t * u.rx + u.ph) * 0.85,
      t * u.ry + u.ph,
      Math.cos(t * 2.2 + u.ph) * 0.70,
    );
  }
}

// =============================================================================
// UNIVERSAL GROUNDED v4/v6 RIG + PIRATE HOOK POSE + BRIGGS DISHWASHING TOGGLE
// =============================================================================

function wrapRobloxRig(gltfScene, name, opts = {}) {
  const { skinHex = '#f2ceae', scale = 0.68, hidePatterns = [] } = opts;
  const root = new THREE.Group(); root.name = `Char_${name}`;
  const holder = new THREE.Group(); root.add(holder); holder.add(gltfScene);

  const dishPenaltyNodes = [];
  gltfScene.traverse((o) => {
    if (/DishPenalty/i.test(o.name)) {
      dishPenaltyNodes.push(o);
      o.visible = false;
      return;
    }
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
    new THREE.MeshBasicMaterial({ color: '#141016', transparent: true, opacity: 0.30, depthWrite: false }),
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
    setDishPenalty(show) {
      for (const n of dishPenaltyNodes) n.visible = Boolean(show);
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
      const shake = mood === 'hangry' ? Math.sin(t * 42) * 0.065 : 0;
      const lean = mood === 'slump' ? 0.16 : (mood === 'focused' ? 0.10 : (mood === 'hangry' ? 0.14 : 0.05));
      const lift = mood === 'flex' ? -1.16 : (mood === 'slump' ? -1.00 : -1.10);
      if (torso) { torso.rotation.x = lean; torso.rotation.z = Math.sin(t * 5.5) * 0.025 * intensity + shake * 0.4; }
      if (armL) { armL.rotation.x = lift + tapL * 0.055 * intensity + shake; armL.rotation.z = 0.36; armL.rotation.y = 0.18; }
      if (armR) { armR.rotation.x = lift + tapR * 0.055 * intensity - shake; armR.rotation.z = -0.36; armR.rotation.y = -0.18; }
      if (head) { head.rotation.x = mood === 'flex' ? -0.04 : (mood === 'slump' ? 0.22 : 0.14); head.rotation.y = Math.sin(t * 2.8) * 0.05; }
      if (mood === 'flex') root.position.y = Math.abs(Math.sin(t * 4.2)) * 0.05;
    },
    poseHookPhone(t) {
      // Hilarious Captain Hooks pose: Right hand holds phone steady, Left METAL HOOK pokes screen!
      rig.resetPose();
      const poke = Math.sin(t * 18) * 0.22;
      if (torso) { torso.rotation.x = 0.06; torso.rotation.y = -0.08; }
      if (armR) { armR.rotation.x = -1.12; armR.rotation.z = -0.32; armR.rotation.y = -0.22; }
      if (armL) { armL.rotation.x = -1.26 + poke; armL.rotation.z = 0.46; armL.rotation.y = 0.32; }
      if (head) { head.rotation.x = 0.10; head.rotation.y = Math.sin(t * 3.2) * 0.06; }
    },
    poseHangryClutch(t) {
      // Gary clutching rumbling stomach & trembling over sad dry cracker!
      rig.resetPose();
      const vib = Math.sin(t * 38) * 0.04;
      if (torso) { torso.rotation.x = 0.24; torso.rotation.z = vib; }
      if (armL) { armL.rotation.x = -0.82 + vib; armL.rotation.z = 0.48; }
      if (armR) { armR.rotation.x = -0.82 - vib; armR.rotation.z = -0.48; }
      if (head) { head.rotation.x = 0.22; head.rotation.z = Math.sin(t * 6) * 0.06; }
    },
    poseCakeBite(t, u) {
      rig.resetPose();
      if (torso) torso.rotation.x = 0.04;
      if (armL) { armL.rotation.x = lerp(-1.10, -1.78, u); armL.rotation.z = 0.36; }
      if (armR) { armR.rotation.x = -1.06; armR.rotation.z = -0.32; }
      if (head) { head.rotation.x = lerp(0.12, -0.08, u); }
    },
    poseWashDishes(t) {
      // Hilarious Briggs scrubbing soapy plates in giant apron & rubber gloves!
      rig.resetPose();
      const scrub = Math.sin(t * 15) * 0.24;
      if (torso) { torso.rotation.x = 0.18; torso.rotation.z = Math.sin(t * 7.5) * 0.05; }
      if (armL) { armL.rotation.x = -1.05 + scrub * 0.4; armL.rotation.z = 0.26; }
      if (armR) { armR.rotation.x = -1.16 - scrub; armR.rotation.z = -0.34 + Math.cos(t * 15) * 0.14; }
      if (head) { head.rotation.x = -0.04; head.rotation.z = Math.sin(t * 24) * 0.04; }
    },
    poseCheer(t) {
      rig.resetPose();
      root.position.y = Math.abs(Math.sin(t * 7.4)) * 0.22;
      if (armR) { armR.rotation.x = -2.45 + Math.sin(t * 9) * 0.16; armR.rotation.z = -0.30; }
      if (armL) { armL.rotation.x = -2.45 - Math.sin(t * 9) * 0.16; armL.rotation.z = 0.30; }
    },
    poseMockPoint(t) {
      rig.resetPose();
      if (torso) { torso.rotation.x = -0.06; torso.rotation.z = Math.sin(t * 6) * 0.03; }
      if (armR) { armR.rotation.x = -1.48 + Math.sin(t * 8) * 0.08; armR.rotation.z = -0.18; }
      if (armL) { armL.rotation.x = -0.35; armL.rotation.z = 0.28; }
      if (head) { head.rotation.x = -0.06; head.rotation.y = -0.08; }
    },
  };
  return rig;
}

function buildPurrfectPhone3D(key, accent = '#ffd858', scale = 1.0) {
  const grp = new THREE.Group(); grp.name = `PurrfectPhone_${key}`;
  const backMat = new THREE.MeshStandardMaterial({ map: PHONE_TEX[key], roughness: 0.26, metalness: 0.32 });
  const frontMat = new THREE.MeshStandardMaterial({ map: makePhoneScreenTex(accent), emissive: accent, emissiveIntensity: 0.40, roughness: 0.18 });
  const sideMat = new THREE.MeshStandardMaterial({ color: key === 'briggs' || key === 'tom' ? '#e2c056' : '#53647c', roughness: 0.24, metalness: 0.72 });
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

function wrapChefCat3D(gltfScene) {
  const root = new THREE.Group(); root.name = 'Char_ChefCat';
  const holder = new THREE.Group(); root.add(holder); holder.add(gltfScene);
  let pawFR = null, pawFL = null, tail = null, eyesNormal = null, eyesWin = null;
  gltfScene.traverse((o) => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    if (o.name === 'ChefCat_Paw_FR') pawFR = o;
    else if (o.name === 'ChefCat_Paw_FL') pawFL = o;
    else if (o.name === 'ChefCat_Tail') tail = o;
    else if (o.name === 'ChefCat_Eyes_Normal') eyesNormal = o;
    else if (o.name === 'ChefCat_Eyes_Win') eyesWin = o;
  });
  gltfScene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(gltfScene);
  if (Number.isFinite(box.min.y)) holder.position.y = -box.min.y;
  root.scale.setScalar(1.06);
  if (eyesWin) eyesWin.visible = false;
  let curWin = false;
  return {
    root, name: 'ChefCat',
    pawFR: pawFR || { rotation: { x: 0 }, position: { y: 0.34 } },
    pawFL: pawFL || { rotation: { x: 0 }, position: { y: 0.34 } },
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
// 4 BRAND-NEW STYLIZED 3D CULINARY WORLDS (ZERO BACKGROUND TEXT / SPOILERS!)
// =============================================================================

function makeFoodStall(x, z, awningCol, rotY = 0) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#9c6c42', roughness: 0.72 });
  const cream = new THREE.MeshStandardMaterial({ color: '#faf2e4', roughness: 0.65 });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.5, 2.0), wood);
  counter.position.set(0, 0.75, 0); counter.castShadow = true; counter.receiveShadow = true; g.add(counter);
  const top = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.16, 2.25), cream);
  top.position.set(0, 1.56, 0); g.add(top);
  for (const px of [-2.05, 2.05]) for (const pz of [-0.85, 0.85]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.8, 0.18), wood);
    post.position.set(px, 1.9, pz); g.add(post);
  }
  const awnMat = new THREE.MeshStandardMaterial({ map: makeAwningTex(awningCol), roughness: 0.68 });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.18, 2.85), awnMat);
  roof.position.set(0, 3.85, 0.12); roof.rotation.x = 0.22; roof.castShadow = true; g.add(roof);
  // Decorative colorful pastry jars on back counter (zero text!)
  for (const [jx, jc] of [[-1.3, '#ff80a8'], [0.0, '#ffd858'], [1.3, '#68e2c4']]) {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.56, 12), new THREE.MeshStandardMaterial({ color: jc, roughness: 0.32 }));
    jar.position.set(jx, 1.92, -0.55); g.add(jar);
  }
  g.position.set(x, 0, z); g.rotation.y = rotY;
  return g;
}

function makeBuntingString(x0, y0, z0, x1, y1, z1) {
  const g = new THREE.Group();
  const cols = ['#ff5964', '#ffd248', '#42d4c0', '#ff88b2', '#64a8ff'];
  const steps = 11;
  for (let i = 1; i < steps; i++) {
    const u = i / steps;
    const sag = Math.sin(u * Math.PI) * 0.85;
    const flag = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.52, 3),
      new THREE.MeshBasicMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide }),
    );
    flag.rotation.x = Math.PI;
    flag.position.set(lerp(x0, x1, u), lerp(y0, y1, u) - sag, lerp(z0, z1, u));
    g.add(flag);
  }
  return g;
}

function makeBakeryHouse(x, z, w, h, d, wallCol, roofCol, awningCol, rotY = 0) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: wallCol, roughness: 0.72 }));
  body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 0.42, 4), new THREE.MeshStandardMaterial({ color: roofCol, roughness: 0.65 }));
  roof.position.y = h + h * 0.21; roof.rotation.y = Math.PI / 4; g.add(roof);
  const awn = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.16, 1.55), new THREE.MeshStandardMaterial({ map: makeAwningTex(awningCol), roughness: 0.68 }));
  awn.position.set(0, 2.8, d / 2 + 0.68); awn.rotation.x = 0.28; g.add(awn);
  const winMat = new THREE.MeshBasicMaterial({ color: '#fff0c4' });
  for (const wx of [-w * 0.26, w * 0.26]) {
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.2), winMat);
    gl.position.set(wx, 4.4, d / 2 + 0.06); g.add(gl);
  }
  g.position.set(x, 0, z); g.rotation.y = rotY;
  return g;
}

function makeCulinarySets() {
  skySunnyMat  = new THREE.MeshBasicMaterial({ map: makeSkyDomeTex('#4896e4', '#98d2fa', '#ffe8be'), side: THREE.BackSide, fog: false });
  skyPierMat   = new THREE.MeshBasicMaterial({ map: makeSkyDomeTex('#2e7ec6', '#72c6e8', '#d2f4f8'), side: THREE.BackSide, fog: false });
  skyBakeryMat = new THREE.MeshBasicMaterial({ map: makeSkyDomeTex('#382866', '#8a508e', '#f8a484'), side: THREE.BackSide, fog: false });
  skySunsetMat = new THREE.MeshBasicMaterial({ map: makeSkyDomeTex('#2c2254', '#b8506c', '#ffba72'), side: THREE.BackSide, fog: false });
  skyDomeMesh  = new THREE.Mesh(new THREE.SphereGeometry(118, 24, 16), skySunnyMat);
  skyDomeMesh.name = 'SkyDome'; scene.add(skyDomeMesh);

  const cobbleTex = makeTerracottaCobbleTex();
  const dockTex   = makeDockPlankTex();
  const checkTex  = makeCheckerKitchenTex();

  // --- SET 1: SUNLIT CULINARY FESTIVAL BOULEVARD ---
  const blvd = new THREE.Group(); blvd.name = 'Set_Boulevard';
  const bFloor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.72 }));
  bFloor.rotation.x = -Math.PI / 2; bFloor.receiveShadow = true; bFloor.name = 'Floor_Boulevard'; blvd.add(bFloor);

  // Grand Bakery Hall Backdrop (zero text!)
  blvd.add(makeBakeryHouse(0, -15.5, 11.2, 8.6, 6.8, '#fae8cc', '#c84b3e', '#d93844', 0));
  blvd.add(makeBakeryHouse(-12.5, -10.5, 6.2, 6.4, 5.4, '#f8d2b8', '#426a8c', '#2c8e8c', 0.32));
  blvd.add(makeBakeryHouse( 12.5, -10.5, 6.2, 6.4, 5.4, '#e4ecd2', '#b85438', '#e68c28', -0.32));
  // Striped Street Food Stalls flanking the boulevard!
  blvd.add(makeFoodStall(-8.6, -2.2, '#d93844', Math.PI / 2));
  blvd.add(makeFoodStall( 8.6, -2.2, '#2c8e8c', -Math.PI / 2));
  blvd.add(makeFoodStall(-8.6,  5.6, '#e68c28', Math.PI / 2));
  blvd.add(makeFoodStall( 8.6,  5.6, '#8446b2', -Math.PI / 2));
  // Overhead Colorful Festival Bunting!
  blvd.add(makeBuntingString(-8.5, 6.2, -5.0, 8.5, 6.2, -5.0));
  blvd.add(makeBuntingString(-8.5, 6.2,  2.5, 8.5, 6.2,  2.5));
  // Round White Dining Table for Gary's Sad Dry Cracker & Chef Cat!
  const dineTbl = new THREE.Group(); dineTbl.name = 'DiningTable';
  const dtTop = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.16, 24), new THREE.MeshStandardMaterial({ color: '#faf6ee', roughness: 0.42 }));
  dtTop.position.set(0, 1.04, 1.25); dtTop.castShadow = true; dtTop.receiveShadow = true; dineTbl.add(dtTop);
  const dtLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 1.04, 12), new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.62 }));
  dtLeg.position.set(0, 0.52, 1.25); dineTbl.add(dtLeg);
  dineTbl.visible = false; blvd.add(dineTbl); SETS.diningTable = dineTbl;
  scene.add(blvd); SETS.boulevard = blvd;

  // --- SET 2: SEASIDE PIRATE SEAFOOD PIER (CAPTAIN HOOKS!) ---
  const pier = new THREE.Group(); pier.name = 'Set_Pier';
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ color: '#1b94b4', roughness: 0.26, metalness: 0.15 }));
  ocean.rotation.x = -Math.PI / 2; ocean.position.y = -0.65; ocean.name = 'Floor_Ocean'; pier.add(ocean);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(20, 0.72, 22), new THREE.MeshStandardMaterial({ map: dockTex, roughness: 0.76 }));
  deck.position.set(0, -0.36, 0); deck.receiveShadow = true; deck.name = 'Floor_PierDeck'; pier.add(deck);
  const postMat = new THREE.MeshStandardMaterial({ color: '#543b26', roughness: 0.84 });
  const barrelMat = new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.72 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#2b323e', metalness: 0.65, roughness: 0.35 });
  for (const px of [-7.5, -3.8, 3.8, 7.5]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.34, 2.5, 10), postMat);
    p.position.set(px, 1.05, -7.2); pier.add(p);
  }
  for (const [bx, bz] of [[-5.6, -4.6], [-4.4, -5.2], [5.4, -4.4], [6.4, -3.5]]) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.52, 1.35, 14), barrelMat);
    br.position.set(bx, 0.675, bz); br.castShadow = true; pier.add(br);
    const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.57, 0.10, 14), ironMat);
    hoop.position.set(bx, 0.96, bz); pier.add(hoop);
  }
  pier.add(makeFoodStall(0, -6.2, '#204278', 0));
  pier.add(makeBuntingString(-7.4, 4.6, -6.8, 7.4, 4.6, -6.8));
  pier.visible = false; scene.add(pier); SETS.pier = pier;

  // --- SET 3: COZY TWILIGHT POTION BAKERY PATIO (ALCHEMIST ZARA & CHEF CAT!) ---
  const bakery = new THREE.Group(); bakery.name = 'Set_Bakery';
  const bkFloor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.72 }));
  bkFloor.rotation.x = -Math.PI / 2; bkFloor.receiveShadow = true; bkFloor.name = 'Floor_Bakery'; bakery.add(bkFloor);
  // Warm arched twilight courtyard wall + glowing potion shelves!
  const bkWall = new THREE.Mesh(new THREE.BoxGeometry(18, 8.2, 0.6), new THREE.MeshStandardMaterial({ color: '#5c4678', roughness: 0.78 }));
  bkWall.position.set(0, 4.1, -6.2); bakery.add(bkWall);
  const shelfWood = new THREE.MeshStandardMaterial({ color: '#6b462e', roughness: 0.70 });
  const vialCols = ['#5ce8cc', '#ff7aa8', '#68c8ff', '#ffd858', '#b882ff'];
  for (const sy of [2.4, 4.1]) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.18, 0.72), shelfWood);
    sh.position.set(0, sy, -5.65); bakery.add(sh);
    for (let k = -4; k <= 4; k++) {
      const vc = vialCols[(k + 8) % vialCols.length];
      const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.54, 10), new THREE.MeshStandardMaterial({ color: vc, emissive: vc, emissiveIntensity: 0.55, roughness: 0.2 }));
      bot.position.set(k * 1.05, sy + 0.36, -5.60); bakery.add(bot);
    }
  }
  // Bistro marble table for Chef Cat + Starfruit Cake!
  const bistro = new THREE.Group(); bistro.name = 'BistroTable';
  const bTop = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.16, 24), new THREE.MeshStandardMaterial({ color: '#f7f2e8', roughness: 0.35 }));
  bTop.position.set(0, 1.04, 0.72); bTop.castShadow = true; bTop.receiveShadow = true; bistro.add(bTop);
  const bLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 1.04, 12), ironMat);
  bLeg.position.set(0, 0.52, 0.72); bistro.add(bLeg);
  bistro.visible = false; bakery.add(bistro); SETS.bistroTable = bistro;
  bakery.visible = false; scene.add(bakery); SETS.bakery = bakery;

  // --- SET 4: GRAND SUNSET KITCHEN COLOSSEUM + BRIGGS DISHWASHING SINK! ---
  const col = new THREE.Group(); col.name = 'Set_Colosseum';
  const colFloor = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshStandardMaterial({ map: checkTex, roughness: 0.58 }));
  colFloor.rotation.x = -Math.PI / 2; colFloor.receiveShadow = true; colFloor.name = 'Floor_Colosseum'; col.add(colFloor);
  // Warm golden-rimmed chef stage deck
  const deckMat = new THREE.MeshStandardMaterial({ color: '#f2e8d6', roughness: 0.62 });
  const stageDeck = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.44, 8.2), deckMat);
  stageDeck.position.set(0, -0.22, -0.4); stageDeck.receiveShadow = true; stageDeck.name = 'Floor_StageDeck'; col.add(stageDeck);

  // Twin Kitchen Battle Counters (Left Gary Cyan-Gold, Right Briggs Purple-Gold)
  const makeCookPod = (x, barCol) => {
    const pg = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.96, 0.88), new THREE.MeshStandardMaterial({ color: '#4c3428', roughness: 0.55 }));
    b.position.set(x, 0.48, 0.92); pg.add(b);
    const marb = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 0.96), new THREE.MeshStandardMaterial({ color: '#faf6ee', roughness: 0.35 }));
    marb.position.set(x, 0.98, 0.92); pg.add(marb);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.06, 0.92), new THREE.MeshBasicMaterial({ color: barCol }));
    bar.position.set(x, 0.88, 0.93); pg.add(bar);
    return pg;
  };
  SETS.podLeft  = makeCookPod(-3.1, '#ffd858');
  SETS.podRight = makeCookPod( 3.1, '#c868ff');
  col.add(SETS.podLeft); col.add(SETS.podRight);

  // Grand Kitchen Arch Columns + Overhead Hanging Copper Pans & Warm Festival Bulbs!
  const pillarMat = new THREE.MeshStandardMaterial({ color: '#efe4d0', roughness: 0.62 });
  const copperMat = new THREE.MeshStandardMaterial({ color: '#d87a46', metalness: 0.78, roughness: 0.24 });
  const beamMat   = new THREE.MeshStandardMaterial({ color: '#5c3b24', roughness: 0.70 });
  for (const px of [-6.4, 6.4]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 7.8, 14), pillarMat);
    p.position.set(px, 3.9, -4.4); col.add(p);
  }
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.42, 0.52), beamMat);
  topBeam.position.set(0, 7.8, -4.4); col.add(topBeam);
  for (let i = -4; i <= 4; i++) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), new THREE.MeshBasicMaterial({ color: '#ffe8a4' }));
    bulb.position.set(i * 1.35, 7.36 - Math.cos(i * 0.28) * 0.24, -4.25); col.add(bulb);
    if (i % 2 === 0) {
      const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 16), copperMat);
      pan.rotation.x = Math.PI / 2; pan.position.set(i * 1.35, 6.65, -4.4); col.add(pan);
    }
  }
  col.add(makeBakeryHouse(-11.5, -13.5, 6.6, 6.8, 5.4, '#f2d8bc', '#b64438', '#d93844', 0.24));
  col.add(makeBakeryHouse( 11.5, -13.5, 6.6, 6.8, 5.4, '#e8d4bc', '#48587c', '#2c8e8c', -0.24));

  // Hilarious Stainless-Steel Dishwashing Sink + Towering Dirty Plates + Floating Soap Bubbles!
  const sink = new THREE.Group(); sink.name = 'DishwashingSink';
  const steelMat = new THREE.MeshStandardMaterial({ color: '#c4d0de', metalness: 0.72, roughness: 0.26 });
  const steelDk  = new THREE.MeshStandardMaterial({ color: '#8e9eb2', metalness: 0.65, roughness: 0.34 });
  const waterMat = new THREE.MeshStandardMaterial({ color: '#78dcff', roughness: 0.16, emissive: '#3ca8d8', emissiveIntensity: 0.28 });
  const dishMat  = new THREE.MeshStandardMaterial({ color: '#f8f9fc', roughness: 0.30 });
  const sinkBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.06, 1.20), steelMat);
  sinkBase.position.set(0, 0.53, 0); sinkBase.castShadow = true; sink.add(sinkBase);
  for (const dx of [-0.62, 0.62]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.80, 0.05), steelDk);
    door.position.set(dx, 0.50, 0.61); sink.add(door);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 10), dishMat);
    knob.rotation.x = Math.PI / 2; knob.position.set(dx > 0 ? 0.22 : -0.22, 0.62, 0.65); sink.add(knob);
  }
  const sinkWater = new THREE.Mesh(new THREE.BoxGeometry(2.20, 0.08, 0.88), waterMat);
  sinkWater.position.set(0, 1.08, 0); sink.add(sinkWater);
  const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.52, 10), steelMat);
  faucet.position.set(0, 1.34, -0.45); sink.add(faucet);
  const spout = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.34), steelMat);
  spout.position.set(0, 1.56, -0.32); sink.add(spout);
  // Towering comical stack of 10 plates waiting for Briggs to wash!
  for (let p = 0; p < 10; p++) {
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.08, 16), dishMat);
    pl.position.set(-0.90 + Math.sin(p * 1.4) * 0.03, 1.14 + p * 0.095, -0.04); sink.add(pl);
  }
  const bubMat = new THREE.MeshStandardMaterial({ color: '#e8faff', roughness: 0.10, transparent: true, opacity: 0.78 });
  for (let b = 0; b < 18; b++) {
    const bm = new THREE.Mesh(new THREE.SphereGeometry(0.09 + (b % 4) * 0.035, 10, 10), bubMat);
    bm.name = 'VFX_SoapBubble';
    bm.userData = { ox: ((b * 0.73) % 1.8) - 0.9, oz: ((b * 0.41) % 0.7) - 0.35, spd: 0.85 + (b % 5) * 0.22, ph: b * 0.7 };
    sink.add(bm); soapBubbles.push(bm);
  }
  sink.visible = false; col.add(sink); SETS.dishSink = sink;
  col.visible = false; scene.add(col); SETS.colosseum = col;
}

// =============================================================================
// CLEAN CONTAINER-LESS EDITORIAL UI + ALWAYS 2-SCREEN COMPACT MONTAGE OVERLAY
// =============================================================================

function drawEditorialStat(name, prize, accent, x, y, subNote = '', alpha = 1.0) {
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.translate(x, y);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.62)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 3;

  ctx.font = '800 26px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.strokeStyle = 'rgba(12, 16, 28, 0.88)'; ctx.lineWidth = 5;
  ctx.strokeText(name.toUpperCase(), 0, -36);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(name.toUpperCase(), 0, -36);

  const isSad = /CRACKER|CARROT|CRUST|HUNGRY|DISHES/i.test(prize);
  let fs = 64;
  ctx.font = `900 ${fs}px "Trebuchet MS", "Segoe UI", sans-serif`;
  while (ctx.measureText(prize).width > W - 140 && fs > 42) { fs -= 4; ctx.font = `900 ${fs}px "Trebuchet MS", "Segoe UI", sans-serif`; }
  ctx.strokeStyle = 'rgba(12, 16, 28, 0.90)'; ctx.lineWidth = 8;
  ctx.strokeText(prize, 0, 20);
  ctx.fillStyle = isSad ? '#ffffff' : '#ffd858';
  ctx.fillText(prize, 0, 20);

  if (subNote) {
    ctx.font = '800 22px "Trebuchet MS", sans-serif';
    ctx.strokeStyle = 'rgba(12, 16, 28, 0.88)'; ctx.lineWidth = 4.5;
    ctx.strokeText(subNote, 0, 76);
    ctx.fillStyle = '#ff9868';
    ctx.fillText(subNote, 0, 76);
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = accent;
  ctx.fillRect(-72, 58, 144, 4);
  ctx.restore();
}

function drawCompact2ScreenOverlay(frame, opts) {
  const {
    leftLabel, rightLabel = 'CHEF', leftAccent = '#ffd858', rightAccent = '#ff5268',
    leftPrize = 'HUNGRY', rightPrize = 'FEAST', alpha = 1.0,
  } = opts;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  const y0 = 860, cell = 23;
  const lInfo = drawBlockSpinBoard(ctx, frame.p1, frame.t, {
    x: 42, y: y0, cellSize: cell, accent: leftAccent, label: leftLabel,
    subBadge: '', dollarStr: leftPrize, showNext: true, showGarbage: true,
  });
  const rInfo = drawBlockSpinBoard(ctx, frame.p2, frame.t, {
    x: 560, y: y0, cellSize: cell, accent: rightAccent, label: rightLabel,
    subBadge: '', dollarStr: rightPrize, showNext: true, showGarbage: true,
  });

  for (const bolt of (frame.bolts || [])) {
    const u = clamp((frame.t - bolt.t0) / Math.max(0.05, bolt.dur));
    const x0 = bolt.from === 1 ? lInfo.wellCenterX : rInfo.wellCenterX;
    const x1 = bolt.to === 1 ? lInfo.wellCenterX : rInfo.wellCenterX;
    const yb = lInfo.wellCenterY - 25;
    const bx = lerp(x0, x1, u), by = yb - Math.sin(u * Math.PI) * 90;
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
  const gf = MATCHES.grandBuffetFinal, swVt = gf.switchMatchVt;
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
  return gf.frames[clamp(Math.floor(mvt * 30), 0, gf.frames.length - 1)];
}

// =============================================================================
// MASTER TIMELINE CHOREOGRAPHY (ALL 4 WORLDS, ALL 7 v6 CAST, ZERO FIRE/EMOTICONS)
// =============================================================================

function hideAll() {
  for (const k of Object.keys(CHARS)) {
    CHARS[k].root.visible = false;
    if (CHARS[k].setDishPenalty) CHARS[k].setDishPenalty(false);
  }
  for (const k of Object.keys(PHONES)) PHONES[k].visible = false;
  for (const k of Object.keys(PROPS)) PROPS[k].visible = false;
  for (const k of Object.keys(FEASTS)) FEASTS[k].visible = false;
  SETS.boulevard.visible = false; SETS.diningTable.visible = false;
  SETS.pier.visible = false; SETS.bakery.visible = false; SETS.bistroTable.visible = false;
  SETS.colosseum.visible = false; SETS.dishSink.visible = false;
  lanternLight.intensity = 0.0;
  for (const bm of fallingFoods) bm.visible = false;
  currentActiveChars = [];
}

function placeChar(key, x, y, z, rotY, faceKey) {
  const c = CHARS[key]; c.root.visible = true; c.root.position.set(x, y, z); c.root.rotation.set(0, rotY, 0);
  if (faceKey && c.setFace) c.setFace(faceKey);
  currentActiveChars.push(c); return c;
}

function showFeast(key, x, y, z, scale = 1.0) {
  const m = FEASTS[key]; m.visible = true; m.position.set(x, y, z); m.scale.setScalar(scale); return m;
}

function showProp(key, x, y, z, scale = 1.0, ry = 0) {
  const p = PROPS[key]; p.visible = true; p.position.set(x, y, z); p.scale.setScalar(scale); p.rotation.set(0, ry, 0); return p;
}

function updateSceneAt(t) {
  hideAll();
  const s1 = SEG.s01_buffet_hook, s2 = SEG.s02_gary_hungry, s3 = SEG.s03_three_defeats;
  const s4 = SEG.s04_vip_pearl_cat, s5 = SEG.s05_vip_tom_briggs, s6 = SEG.s06_briggs_dish_bet;
  const s7 = SEG.s07_final_phase1, drop = SEG.drop_reveal, s8 = SEG.s08_hangry_comeback, s9 = SEG.s09_buffet_dishes_ending;

  const isSplitHighlight = t >= s7.start && t < (s9.start + 1.25);
  let overlayJob = null;

  camera.fov = isSplitHighlight ? 35 : 54;
  camera.aspect = isSplitHighlight ? (W / TOP_H) : (W / H);
  camera.updateProjectionMatrix();

  if (t < s2.start) {
    // --- ACT 1: SUNLIT CULINARY FESTIVAL BOULEVARD DRONE INTRO! ---
    SETS.boulevard.visible = true;
    skyDomeMesh.material = skySunnyMat; scene.fog = new THREE.FogExp2('#e4f0fa', 0.0085);
    hemi.intensity = 1.18; sunLight.intensity = 1.95;

    const u = clamp((t - s1.start) / Math.max(0.1, s2.start - s1.start));
    const tom = placeChar('tom', -3.2, 0, -2.0, 0.24, 'tom_warm_grin'); tom.poseCheer(t);
    const prl = placeChar('pearl', 3.2, 0, -1.6, -0.26, 'pearl_delight'); prl.poseTwoHandPhone(t, 0.8, 'flex'); attachPhoneBetweenHands(PHONES.pearl, prl);
    const bob = placeChar('bob', -2.6, 0, 3.0, 0.36, 'bob_farm_grin'); bob.poseTwoHandPhone(t, 0.8, 'play'); attachPhoneBetweenHands(PHONES.bob, bob);
    showFeast('royal', 0.0, 0, -5.6, 0.86);
    showFallingFoodRain(t, 56, 0.0, -3.5, 6.4, 3.4, 9.6, 1.0);

    // Final beat of hook flashes Gary's tiny dry cracker on table!
    if (u > 0.78) {
      SETS.diningTable.visible = true;
      showProp('cracker', 0.0, 1.12, 1.25, 1.18, t * 0.4);
      const uC = easeIO((u - 0.78) / 0.22);
      camera.position.set(lerp(0.8, 0.0, uC), lerp(4.2, 2.35, uC), lerp(6.8, 4.4, uC));
      lastFocusPt.set(0.0, 1.28, 1.25);
    } else {
      const uD = easeIO(u / 0.78);
      camera.position.set(lerp(-3.8, 1.4, uD), lerp(11.6, 4.2, uD), lerp(17.5, 8.6, uD));
      lastFocusPt.set(0.0, lerp(2.2, 2.0, uD), lerp(-4.5, -2.5, uD));
    }
    camera.lookAt(lastFocusPt);

  } else if (t < s3.start) {
    // --- ACT 2: STARVING GARY TREMBLING OVER 1 TINY SAD DRY CRACKER (CLUE #1!) ---
    SETS.boulevard.visible = true; SETS.diningTable.visible = true;
    skyDomeMesh.material = skySunnyMat; scene.fog = new THREE.FogExp2('#d8e6f4', 0.011);
    hemi.intensity = 1.12; sunLight.intensity = 1.85;

    const u = clamp((t - s2.start) / Math.max(0.1, s3.start - s2.start));
    const face = u < 0.45 ? 'gary_starving_swirl' : (u < 0.78 ? 'gary_hangry_shake' : 'gary_sad_cracker');
    const g = placeChar('gary', 0.0, 0, -0.45, 0.0, face);
    g.poseHangryClutch(t);
    showProp('cracker', 0.0, 1.12, 1.25, 1.28, 0.15);

    // Subtle hungry camera tremor on stomach growl!
    const growlSh = (u > 0.22 && u < 0.48) ? Math.sin(t * 48) * 0.05 : 0;
    camera.position.set(lerp(-0.9, 0.7, easeIO(u)) + growlSh, lerp(2.85, 2.35, easeIO(u)), lerp(6.9, 5.4, easeIO(u)));
    lastFocusPt.set(0.0, 1.78, 0.3);
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      drawEditorialStat('Gary', '1 DRY CRACKER', '#ff7868', W / 2, 188);
    };

  } else if (t < SYNC.t_hooks_start) {
    // --- ACT 3A: BREAKFAST STALL — BACON BOB KNOCKS GARY OUT -> 1 BABY CARROT! ---
    SETS.boulevard.visible = true;
    skyDomeMesh.material = skySunnyMat; scene.fog = new THREE.FogExp2('#e0ecfa', 0.010);
    hemi.intensity = 1.15; sunLight.intensity = 1.92;

    const u = clamp((t - s3.start) / Math.max(0.1, SYNC.t_hooks_start - s3.start));
    const sim = MATCHES.garyVsBob, lt = clamp(u * (sim.duration - 0.05), 0, sim.duration - 0.05);
    const f = getSimFrame(sim, lt);
    const g = placeChar('gary', -1.45, 0, 0.4, 0.22, f.p1.over ? 'gary_shock_ko' : 'gary_hangry_shake');
    g.poseTwoHandPhone(t, f.p1.over ? 0.3 : 1.0, f.p1.over ? 'slump' : 'hangry'); attachPhoneBetweenHands(PHONES.gary, g);
    const bob = placeChar('bob', 1.45, 0, 0.2, -0.22, f.p1.over ? 'bob_win_cheer' : 'bob_focus');
    if (f.p1.over) { bob.poseCheer(t); showProp('carrot', -1.45, 1.45 + Math.sin(t * 6) * 0.08, 1.65, 1.25, t * 2.2); }
    else { bob.poseTwoHandPhone(t, 1.2, 'play'); attachPhoneBetweenHands(PHONES.bob, bob); }

    evalZoomThenLeft(u, [0.0, 3.05, 8.8], [0.0, 0.85, 0.3]);
    overlayJob = () => {
      const a = u > 0.84 ? (1 - (u - 0.84) / 0.16) : 1;
      drawEditorialStat('Breakfast Stall', f.p1.over ? '1 BABY CARROT' : 'VS BACON BOB', '#f27834', W / 2, 185, '', a);
      drawCompact2ScreenOverlay(f, { leftLabel: 'GARY', rightLabel: 'BACON BOB', leftAccent: '#58d5ff', rightAccent: '#f27834', leftPrize: f.p1.over ? '1 CARROT' : 'HUNGRY', rightPrize: 'FEAST', alpha: a });
    };

  } else if (t < SYNC.t_zara_start) {
    // --- ACT 3B: WHIP CUT TO SEASIDE PIRATE PIER — CAPTAIN HOOKS TAPS WITH METAL HOOK! ---
    SETS.pier.visible = true;
    skyDomeMesh.material = skyPierMat; scene.fog = new THREE.FogExp2('#88d2ea', 0.010);
    hemi.intensity = 1.18; sunLight.intensity = 1.98;

    const u = clamp((t - SYNC.t_hooks_start) / Math.max(0.1, SYNC.t_zara_start - SYNC.t_hooks_start));
    const sim = MATCHES.garyVsHooks, lt = clamp(u * (sim.duration - 0.05), 0, sim.duration - 0.05);
    const f = getSimFrame(sim, lt);
    const g = placeChar('gary', -1.55, 0, 0.5, 0.24, f.p1.over ? 'gary_shock_ko' : 'gary_annoyed_glare');
    g.poseTwoHandPhone(t, f.p1.over ? 0.3 : 1.0, f.p1.over ? 'slump' : 'hangry'); attachPhoneBetweenHands(PHONES.gary, g);
    const hk = placeChar('hooks', 1.45, 0, 0.35, -0.24, f.p1.over ? 'hooks_pirate_laugh' : 'hooks_pirate_smug');
    hk.poseHookPhone(t);
    attachPhoneBetweenHands(PHONES.hooks, hk, -0.18, 0.18);

    // Distinct Slide-Right camera cut onto Captain Hooks' pirate dock!
    const enter = easeOut(clamp(u / 0.16));
    const exit = u > 0.84 ? easeIO((u - 0.84) / 0.16) : 0;
    camera.position.set(lerp(3.4, 0.35, enter) + exit * 3.8, 3.0, lerp(9.6, 8.2, u));
    lastFocusPt.set(lerp(1.5, 0.1, enter) + exit * 2.5, 0.90, 0.4);
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      const a = u > 0.84 ? (1 - (u - 0.84) / 0.16) : 1;
      drawEditorialStat('Seafood Pier', f.p1.over ? 'BEATEN BY A HOOK!' : 'VS CAPTAIN HOOKS', '#48b8ff', W / 2, 185, '', a);
      drawCompact2ScreenOverlay(f, { leftLabel: 'GARY', rightLabel: 'CAPT. HOOKS', leftAccent: '#58d5ff', rightAccent: '#48b8ff', leftPrize: f.p1.over ? 'NO DINNER' : 'HUNGRY', rightPrize: 'SEAFOOD', alpha: a });
    };

  } else if (t < s4.start) {
    // --- ACT 3C: TWILIGHT POTION BAKERY — ALCHEMIST ZARA KNOCKS GARY OUT! ---
    SETS.bakery.visible = true;
    skyDomeMesh.material = skyBakeryMat; scene.fog = new THREE.FogExp2('#4a3868', 0.012);
    hemi.intensity = 1.06; sunLight.intensity = 1.55; lanternLight.intensity = 2.8;

    const u = clamp((t - SYNC.t_zara_start) / Math.max(0.1, s4.start - SYNC.t_zara_start));
    const sim = MATCHES.garyVsZara, lt = clamp(u * (sim.duration - 0.05), 0, sim.duration - 0.05);
    const f = getSimFrame(sim, lt);
    const g = placeChar('gary', -1.55, 0, 0.5, 0.24, f.p1.over ? 'gary_sad_cracker' : 'gary_hangry_shake');
    g.poseTwoHandPhone(t, f.p1.over ? 0.3 : 1.0, f.p1.over ? 'slump' : 'hangry'); attachPhoneBetweenHands(PHONES.gary, g);
    const zr = placeChar('zara', 1.45, 0, 0.35, -0.24, f.p1.over ? 'zara_smug_win' : 'zara_mysterious');
    zr.poseTwoHandPhone(t, 1.1, 'flex'); attachPhoneBetweenHands(PHONES.zara, zr);

    // Distinct Low-Push camera transition!
    const exit = u > 0.84 ? easeIO((u - 0.84) / 0.16) : 0;
    camera.position.set(lerp(-1.2, 0.15, easeIO(u)) - exit * 3.6, lerp(3.3, 2.85, easeIO(u)), lerp(9.8, 8.2, easeIO(u)));
    lastFocusPt.set(-exit * 2.6, 0.88, 0.4);
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      const a = u > 0.84 ? (1 - (u - 0.84) / 0.16) : 1;
      drawEditorialStat('Potion Patio', f.p1.over ? '0 DINNERS!' : 'VS ALCHEMIST ZARA', '#c47dff', W / 2, 185, '', a);
      drawCompact2ScreenOverlay(f, { leftLabel: 'GARY', rightLabel: 'ZARA', leftAccent: '#58d5ff', rightAccent: '#c47dff', leftPrize: f.p1.over ? 'DRY CRUST' : 'HUNGRY', rightPrize: 'ELIXIR', alpha: a });
    };

  } else if (t < SYNC.t_cat_start) {
    // --- ACT 4A: MADAM PEARL WINS -> 3D STRAWBERRY CAKE TOWER & CAKE RAIN! ---
    SETS.boulevard.visible = true;
    skyDomeMesh.material = skySunnyMat; scene.fog = new THREE.FogExp2('#e4f0fa', 0.009);
    hemi.intensity = 1.18; sunLight.intensity = 1.94;

    const u = clamp((t - s4.start) / Math.max(0.1, SYNC.t_cat_start - s4.start));
    const sim = MATCHES.pearlWin, lt = clamp(u * (sim.duration - 0.05), 0, sim.duration - 0.05);
    const f = getSimFrame(sim, lt);
    const prl = placeChar('pearl', 0.0, 0, 0.8, 0.08, f.p2.over ? 'pearl_delight' : 'pearl_focus');
    prl.poseTwoHandPhone(t, 1.15, f.p2.over ? 'flex' : 'play'); attachPhoneBetweenHands(PHONES.pearl, prl);
    showFeast('pearl', 0.0, 0, -0.8, f.p2.over ? 1.05 : 0.72);
    if (f.p2.over) showFallingFoodRain(t, 44, 0.0, -1.2, 4.4, 1.6, 8.2, 1.1);

    evalZoomThenLeft(u, [0.0, 2.95, 8.8], [0.0, 0.85, 0.4]);
    overlayJob = () => {
      const a = u > 0.84 ? (1 - (u - 0.84) / 0.16) : 1;
      drawEditorialStat('Madam Pearl', 'STRAWBERRY CAKES', '#ff78aa', W / 2, 185, '', a);
      drawCompact2ScreenOverlay(f, { leftLabel: 'MADAM PEARL', rightLabel: 'CHEF', leftAccent: '#ff78aa', rightAccent: '#90a0b8', leftPrize: f.p2.over ? 'BERRY CAKE' : 'PLAYING', rightPrize: 'CHEF', alpha: a });
    };

  } else if (t < s5.start) {
    // --- ACT 4B: 3D VOXEL CHEF CAT PAW-TAP SURVIVAL WIN -> FISH-CAKE TOWER! ---
    SETS.bakery.visible = true; SETS.bistroTable.visible = true;
    skyDomeMesh.material = skyBakeryMat; scene.fog = new THREE.FogExp2('#4a3868', 0.011);
    hemi.intensity = 1.14; sunLight.intensity = 1.78; lanternLight.intensity = 2.6;

    const u = clamp((t - SYNC.t_cat_start) / Math.max(0.1, s5.start - SYNC.t_cat_start));
    const sim = MATCHES.chefCatWin, lt = clamp(u * (sim.duration - 0.05), 0, sim.duration - 0.05);
    const f = getSimFrame(sim, lt);

    const cat = CHARS.chefCat; cat.root.visible = true;
    cat.root.position.set(-0.22, 1.12, 0.62); cat.root.rotation.set(0, 0.24, 0);
    cat.setWinFace(f.p2.over);
    const tapCycle = Math.sin(t * 7.2);
    cat.pawFR.rotation.x = f.p2.over ? -0.45 : (tapCycle > 0.2 ? -0.62 * tapCycle : 0.0);
    cat.tail.rotation.z = Math.sin(t * (f.p2.over ? 12 : 5.5)) * 0.34;
    currentActiveChars.push(cat);

    PHONES.cat.visible = true;
    PHONES.cat.position.set(0.76, 1.28, 1.22); PHONES.cat.rotation.set(-0.76, -0.25, 0.12);
    showFeast('chefCat', 0.0, 1.12, 0.45, f.p2.over ? 1.0 : 0.65);
    if (f.p2.over) showFallingFoodRain(t, 36, 0.0, -1.2, 4.2, 1.4, 7.6, 1.0);

    evalZoomThenLeft(u, [0.0, 3.05, 6.2], [0.0, 1.15, 0.65]);
    overlayJob = () => {
      const a = u > 0.84 ? (1 - (u - 0.84) / 0.16) : 1;
      drawEditorialStat('Chef Cat', 'FISH-CAKE FEAST', '#ffd248', W / 2, 185, '', a);
      drawCompact2ScreenOverlay(f, { leftLabel: 'CHEF CAT', rightLabel: 'CHALLENGER', leftAccent: '#ffd248', rightAccent: '#90a0b8', leftPrize: f.p2.over ? 'FISH FEAST' : 'PAW TAP', rightPrize: 'CHEF', alpha: a });
    };

  } else if (t < SYNC.t_briggs_vip) {
    // --- ACT 4C: MASTER BAKER TOM -> TWIN PASTRY TOWERS & ROARING PIE STORM! ---
    SETS.boulevard.visible = true;
    skyDomeMesh.material = skySunnyMat; scene.fog = new THREE.FogExp2('#e4f0fa', 0.009);
    hemi.intensity = 1.18; sunLight.intensity = 1.95;

    const u = clamp((t - s5.start) / Math.max(0.1, SYNC.t_briggs_vip - s5.start));
    const sim = MATCHES.bakerTomWin, lt = clamp(u * (sim.duration - 0.05), 0, sim.duration - 0.05);
    const f = getSimFrame(sim, lt);

    const tm = placeChar('tom', 0.0, 0, 0.9, 0.0, f.p2.over ? 'tom_hype_win' : 'tom_focus');
    tm.poseTwoHandPhone(t, 1.4, f.p2.over ? 'flex' : 'focused'); attachPhoneBetweenHands(PHONES.tom, tm);
    showFeast('bakerTom', 0.0, 0, -0.4, 1.02);
    showFallingFoodRain(t, f.p2.over ? 68 : 34, 0.0, -1.4, 5.2, 1.8, 8.6, 1.2);

    evalZoomThenLeft(u, [0.0, 3.15, 10.6], [0.0, 0.90, 0.2]);
    overlayJob = () => {
      const a = u > 0.84 ? (1 - (u - 0.84) / 0.16) : 1;
      drawEditorialStat('Baker Tom', 'PIE & CAKE STORM', '#ff6258', W / 2, 185, '', a);
      drawCompact2ScreenOverlay(f, { leftLabel: 'BAKER TOM', rightLabel: 'CHEF', leftAccent: '#ffd248', rightAccent: '#90a0b8', leftPrize: f.p2.over ? 'PIE STORM' : 'COOKING', rightPrize: 'CHEF', alpha: a });
    };

  } else if (t < SYNC.t_cake_clue) {
    // --- ACT 4D: SMUG FOOD CRITIC BRIGGS -> TOWERING GOLDEN VIP BUFFET! ---
    SETS.colosseum.visible = true; SETS.podLeft.visible = false; SETS.podRight.visible = false;
    skyDomeMesh.material = skySunsetMat; scene.fog = new THREE.FogExp2('#6e4866', 0.009);
    hemi.intensity = 1.14; sunLight.intensity = 1.88;

    const u = clamp((t - SYNC.t_briggs_vip) / Math.max(0.1, SYNC.t_cake_clue - SYNC.t_briggs_vip));
    const sim = MATCHES.briggsWin, lt = clamp(u * (sim.duration - 0.05), 0, sim.duration - 0.05);
    const f = getSimFrame(sim, lt);

    const b = placeChar('briggs', 0.0, 0, 1.0, -0.06, f.p2.over ? 'briggs_laugh_mock' : 'briggs_smug_critic');
    b.poseTwoHandPhone(t, 1.2, 'flex'); attachPhoneBetweenHands(PHONES.briggs, b);
    showFeast('briggs', 0.0, 0, -0.6, 1.04);
    if (f.p2.over) showFallingFoodRain(t, 52, 0.0, -1.6, 4.8, 1.6, 8.6, 1.15);

    evalZoomThenLeft(u, [0.0, 3.15, 10.2], [0.0, 0.90, 0.2]);
    overlayJob = () => {
      const a = u > 0.84 ? (1 - (u - 0.84) / 0.16) : 1;
      drawEditorialStat('Critic Briggs', 'GOLDEN BUFFET', '#d062ff', W / 2, 185, '', a);
      drawCompact2ScreenOverlay(f, { leftLabel: 'BRIGGS', rightLabel: 'CHEF', leftAccent: '#d062ff', rightAccent: '#90a0b8', leftPrize: f.p2.over ? 'GOLD FEAST' : 'VIP', rightPrize: 'CHEF', alpha: a });
    };

  } else if (t < s6.start) {
    // --- CLUE #2 BEAT: CHEF CAT QUIETLY SLIDES GLOWING STARFRUIT CAKE SLICE BESIDE GARY! ---
    SETS.bakery.visible = true; SETS.bistroTable.visible = true;
    skyDomeMesh.material = skyBakeryMat; scene.fog = new THREE.FogExp2('#4a3868', 0.011);
    hemi.intensity = 1.16; sunLight.intensity = 1.72; lanternLight.intensity = 3.2;

    const u = clamp((t - SYNC.t_cake_clue) / Math.max(0.1, s6.start - SYNC.t_cake_clue));
    const g = placeChar('gary', -2.05, 0, 0.25, 0.42, 'gary_sad_cracker'); g.poseHangryClutch(t);
    const cat = CHARS.chefCat; cat.root.visible = true;
    cat.root.position.set(0.85, 1.12, 0.72); cat.root.rotation.set(0, -0.58, 0);
    cat.setWinFace(false);
    cat.pawFL.rotation.x = -0.52 * easeIO(u);
    cat.tail.rotation.z = Math.sin(t * 7) * 0.28;
    currentActiveChars.push(cat);

    // Glowing Starfruit Cake Slice smoothly slides across the marble table toward Gary's elbow!
    const sliceX = lerp(0.24, -0.68, easeIO(u));
    showProp('starfruit', sliceX, 1.13, 0.86, 1.35, t * 0.6);

    camera.position.set(lerp(0.1, -0.45, easeIO(u)), 2.65, lerp(6.9, 6.2, easeIO(u)));
    lastFocusPt.set(-0.45, 1.65, 0.68);
    camera.lookAt(lastFocusPt);

  } else if (t < s7.start) {
    // --- ACT 5: BRIGGS' ROYAL BUFFET FOR LIFE VS. 10 YEARS WASHING DISHES BET! ---
    SETS.colosseum.visible = true; SETS.podLeft.visible = false; SETS.podRight.visible = false; SETS.dishSink.visible = true;
    SETS.dishSink.position.set(-4.0, 0, -2.1);
    skyDomeMesh.material = skySunsetMat; scene.fog = new THREE.FogExp2('#664060', 0.0085);
    hemi.intensity = 1.16; sunLight.intensity = 1.92;

    const u = clamp((t - s6.start) / Math.max(0.1, s7.start - s6.start));
    const g = placeChar('gary', -1.85, 0, 1.45, 0.36, u < 0.50 ? 'gary_sad_cracker' : 'gary_annoyed_glare');
    if (u < 0.50) { g.poseHangryClutch(t); showProp('cracker', -1.85, 1.55, 2.35, 0.85, 0.2); }
    else { g.poseTwoHandPhone(t, 0.5, 'hangry'); attachPhoneBetweenHands(PHONES.gary, g); }

    const b = placeChar('briggs', 1.85, 0, 1.45, -0.36, u < 0.44 ? 'briggs_laugh_mock' : 'briggs_arrogant_bet');
    if (u < 0.44) { b.poseMockPoint(t); }
    else { b.poseTwoHandPhone(t, 0.9, 'flex'); attachPhoneBetweenHands(PHONES.briggs, b); }

    const tm = placeChar('tom', -3.6, 0, -0.2, 0.45, 'tom_warm_grin'); tm.resetPose();
    const pr = placeChar('pearl', 3.6, 0, -0.2, -0.45, 'pearl_gasp'); pr.resetPose();

    showFeast('royal', 0.0, 0, -3.4, 0.92);
    if (u > 0.55) showFallingFoodRain(t, 44, 0.0, -3.0, 5.4, 2.0, 9.2, 1.0);

    // Animate soap bubbles gently above the dishwashing sink bet prop!
    for (const bm of soapBubbles) {
      const bu = bm.userData;
      bm.position.set(bu.ox, 1.45 + ((t * bu.spd + bu.ph) % 1.4), bu.oz);
    }

    camera.position.set(lerp(0.8, 0.0, easeIO(u)), lerp(3.1, 3.4, easeIO(u)), lerp(10.6, 12.0, easeIO(u)));
    lastFocusPt.set(0.0, 2.25, 0.4);
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      if (u > 0.52) drawEditorialStat('THE GRAND BET', 'ROYAL BUFFET', '#ffd858', W / 2, 200, 'LOSE = 10 YRS DISHES!');
    };

  } else if (isSplitHighlight) {
    // --- ACT 6: 22% TOP KITCHEN COLOSSEUM / 78% CLEAN 2-SCREEN PURE-MECHANICS SHOWDOWN! ---
    SETS.colosseum.visible = true; SETS.podLeft.visible = true; SETS.podRight.visible = true;
    skyDomeMesh.material = skySunsetMat; scene.fog = new THREE.FogExp2('#5a3c58', 0.0085);
    hemi.intensity = 1.18; sunLight.intensity = 1.92;

    const tf = getTourneyFrame(t);
    const inDrop = t >= drop.start && t < drop.end;
    const isP2 = t >= drop.end;
    const isBiting = !inDrop && !isP2 && t > drop.start - 1.65;
    const isSlomo = tf.speed < 0.95;

    let gFace = 'gary_struggle_grit';
    if (tf.p2.over) gFace = 'gary_epic_grin';
    else if (inDrop) gFace = 'gary_locked_in';
    else if (isBiting) gFace = 'gary_cake_sparkle';
    else if (isP2) gFace = isSlomo ? 'gary_fierce_focus' : 'gary_locked_in';
    else if (tf.p1.danger) gFace = 'gary_hangry_shake';

    let bFace = 'briggs_confident_pro';
    if (tf.p2.over) bFace = 'briggs_dish_horror_jawdrop';
    else if (tf.p2.danger || tf.p2.inc >= 4) bFace = 'briggs_panic_sweat';
    else if (isP2 && t > drop.end + 3.2) bFace = 'briggs_confused_uhoh';
    else if (!isP2 && t < s7.start + 3.5) bFace = 'briggs_laugh_mock';

    const g = placeChar('gary', -3.0, 0, 0.0, 0.20, gFace);
    if (isBiting) {
      const ub = clamp((t - (drop.start - 1.65)) / 1.5);
      g.poseCakeBite(t, ub);
      showProp('starfruit', -2.75, lerp(1.35, 2.32, ub), 0.72, 0.92, t * 2.0);
    } else if (tf.p2.over) {
      g.poseCheer(t);
    } else {
      g.poseTwoHandPhone(t, isP2 ? 1.85 : 1.05, isP2 ? 'focused' : 'hangry');
      attachPhoneBetweenHands(PHONES.gary, g);
    }

    const b = placeChar('briggs', 3.0, 0, 0.0, -0.20, bFace);
    b.poseTwoHandPhone(t, tf.p2.over ? 0.25 : 1.25, tf.p2.over ? 'slump' : 'play');
    attachPhoneBetweenHands(PHONES.briggs, b);

    const tm = placeChar('tom', 0.62, 0, -1.85, -0.05, tf.p2.over ? 'tom_hype_win' : (isP2 ? 'tom_impressed' : 'tom_warm_grin'));
    tm.resetPose();
    const cat = CHARS.chefCat; cat.root.visible = true;
    cat.root.position.set(-1.32, 0.0, -1.55); cat.root.rotation.set(0, 0.16, 0);
    cat.setWinFace(isP2 || tf.p2.over); cat.tail.rotation.z = Math.sin(t * 10) * 0.32;
    currentActiveChars.push(cat);

    showFeast('royal', 0.0, 0, -4.4, 0.90);
    if (isP2 && (isSlomo || tf.p2.over)) showFallingFoodRain(t, 48, -1.6, -2.4, 4.6, 1.8, 8.2, 1.15);

    if (inDrop) {
      camera.position.set(-3.0, 2.45, 5.2); lastFocusPt.set(-3.0, 2.32, 0.0);
    } else if (isSlomo && tf.focusSide === 1) {
      camera.position.set(-2.35, 2.65, 7.6); lastFocusPt.set(-2.6, 2.22, 0.0);
    } else {
      camera.position.set(Math.sin(t * 0.65) * 0.25, 3.05, 11.4); lastFocusPt.set(0.0, 2.02, -0.5);
    }
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      if (inDrop) {
        ctx.save(); ctx.fillStyle = 'rgba(255,216,88,0.12)'; ctx.fillRect(0, 0, W, TOP_H); ctx.restore();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(0, TOP_H, W, 1);

      ctx.save();
      ctx.font = '800 22px "Trebuchet MS", "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = isSlomo ? '#ffd858' : 'rgba(245, 238, 224, 0.72)';
      const hdr = isSlomo && tf.slomoLabel ? `${tf.slomoLabel}   •   0.22× SLOW-MO` : 'GRAND KITCHEN SHOWDOWN  •  ROYAL BUFFET BET';
      ctx.fillText(hdr, W / 2, TOP_H + 26);
      ctx.restore();

      if (isSlomo) drawSpeedLines(t, '#ffd858', 0.24, TOP_H, H - TOP_H);

      const zoom = isSlomo ? lerp(1.0, 1.05, (1.0 - tf.speed) / 0.78) : 1.0;
      const shMag = tf.flash ? 10 : (isSlomo ? 3 : 0);
      const sx = shMag * Math.sin(t * 95), sy = shMag * Math.cos(t * 112);

      ctx.save();
      ctx.beginPath(); ctx.rect(0, TOP_H + 46, W, H - TOP_H - 46); ctx.clip();
      ctx.translate(W / 2 + sx, TOP_H + 480 + sy); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -(TOP_H + 480));

      const bY = TOP_H + 64, cell = 38;
      const leftInfo = drawBlockSpinBoard(ctx, tf.p1, tf.simT, {
        x: 24, y: bY, cellSize: cell, accent: '#ffd858', label: 'GARY',
        subBadge: isP2 ? 'FULL POWER' : 'HANGRY', dollarStr: tf.p2.over ? 'ROYAL BUFFET' : (isP2 ? 'LOCKED IN' : 'HUNGRY'),
        showNext: true, showGarbage: true, isSlowMoFocus: isSlomo && tf.focusSide === 1,
      });
      const rightInfo = drawBlockSpinBoard(ctx, tf.p2, tf.simT, {
        x: 556, y: bY, cellSize: cell, accent: '#d062ff', label: 'BRIGGS',
        subBadge: tf.p2.over ? '' : 'CRITIC', dollarStr: tf.p2.over ? '10 YRS DISHES' : 'BUFFET BET',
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
      ctx.fillStyle = 'rgba(235, 228, 214, 0.68)';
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
    // --- ACT 7: DOPAMINE ROYAL BUFFET RAIN + BRIGGS DISHWASHING COMEDY FINALE! ---
    SETS.colosseum.visible = true; SETS.podLeft.visible = false; SETS.podRight.visible = false;
    skyDomeMesh.material = skySunsetMat; scene.fog = new THREE.FogExp2('#5e3e58', 0.0085);
    hemi.intensity = 1.20; sunLight.intensity = 1.98;

    const dishCut = SYNC.t_briggs_dishes;
    if (t < dishCut) {
      // Part A: Colossal Royal Buffet Rain with cheering Gary, Chef Cat, Baker Tom & Madam Pearl!
      const v0 = s9.start + 1.25;
      const g = placeChar('gary', -0.25, 0, 1.55, 0.06, 'gary_epic_grin'); g.poseCheer(t);
      const cat = CHARS.chefCat; cat.root.visible = true;
      cat.root.position.set(1.45, Math.abs(Math.sin(t * 8.2)) * 0.25, 1.65); cat.root.rotation.set(0, -0.28, 0);
      cat.setWinFace(true); cat.tail.rotation.z = Math.sin(t * 14) * 0.40;
      currentActiveChars.push(cat);
      const tm = placeChar('tom', -2.65, 0, 0.4, 0.34, 'tom_hype_win'); tm.poseCheer(t);
      const pr = placeChar('pearl', 2.75, 0, 0.3, -0.34, 'pearl_delight'); pr.poseCheer(t);

      showFeast('royal', 0.0, 0, -2.9, 1.06);
      showFallingFoodRain(t, 84, 0.0, -1.6, 5.8, 2.2, 9.4, 1.25);

      const u = easeIO(clamp((t - v0) / Math.max(0.1, dishCut - v0)));
      camera.position.set(lerp(-0.4, 0.3, u), 3.3, lerp(12.2, 10.6, u));
      lastFocusPt.set(0.0, 2.30, 0.2);
      camera.lookAt(lastFocusPt);

      overlayJob = () => {
        drawEditorialStat('Gary & Chef Cat', 'ROYAL BUFFET!', '#ffd858', W / 2, 215);
      };
    } else {
      // Part B: PUNCHLINE CUT — Cocky Food Critic Briggs in Baby-Blue Apron, Rubber Gloves & Sponge!
      SETS.dishSink.visible = true;
      SETS.dishSink.position.set(0.0, 0, 0.4);
      for (const bm of soapBubbles) {
        const bu = bm.userData;
        bm.position.set(bu.ox, 1.45 + ((t * bu.spd + bu.ph) % 1.8), bu.oz);
      }

      const b = placeChar('briggs', 0.0, 0, -0.75, 0.0, 'briggs_dish_horror_jawdrop');
      b.setDishPenalty(true);
      b.poseWashDishes(t);
      // Cheering Gary & Chef Cat enjoying giant cake in background left!
      const g = placeChar('gary', -3.3, 0, -3.2, 0.32, 'gary_epic_grin'); g.poseCheer(t);
      showFeast('royal', 3.4, 0, -4.2, 0.62);

      const uD = easeIO(clamp((t - dishCut) / Math.max(0.1, DUR - dishCut)));
      camera.position.set(lerp(0.6, -0.15, uD), lerp(3.35, 3.05, uD), lerp(8.4, 7.1, uD));
      lastFocusPt.set(0.0, 1.88, -0.15);
      camera.lookAt(lastFocusPt);

      overlayJob = () => {
        drawEditorialStat('Critic Briggs', '10 YEARS DISHES!', '#68d0ff', W / 2, 200);
      };
    }
  }

  return { isSplitHighlight, overlayJob };
}

// =============================================================================
// RENDER FRAME + 9-PANEL v6 ART-STYLE DETAILS SHEET + SIGHTLINE/ANTI-GHOST AUDIT
// =============================================================================

function renderFrame(t) {
  const { isSplitHighlight, overlayJob } = updateSceneAt(t);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, GW, GH); renderer.clear();
  if (isSplitHighlight) {
    renderer.setScissorTest(true);
    renderer.setViewport(0, GH - TOP_GH, GW, TOP_GH); renderer.setScissor(0, GH - TOP_GH, GW, TOP_GH);
    renderer.render(scene, camera); renderer.setScissorTest(false);
    ctx.fillStyle = '#0d1018'; ctx.fillRect(0, 0, W, H);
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
      if (d < 1.70) return { clear: false, reason: `GHOST_OVERLAP(${a.name}+${b.name} d=${d.toFixed(2)})` };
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
    while (p) { if (/^Char_|^PurrfectPhone_|^Feast_|^Prop_|Table|DishwashingSink/i.test(p.name || '')) { isSubj = true; break; } p = p.parent; }
    if (isSubj) continue;
    return { clear: false, hit: nm || 'Prop', dist: +h.distance.toFixed(2), targetDist: +targetDist.toFixed(2) };
  }
  return { clear: true, targetDist: +targetDist.toFixed(2) };
};

window.renderFrameJpg = (t, q = 0.90) => { renderFrame(t); return outCanvas.toDataURL('image/jpeg', q).split(',')[1]; };

window.renderDetailShot = (mode) => {
  hideAll(); SETS.boulevard.visible = true; skyDomeMesh.material = skySunnyMat; scene.fog = null;
  hemi.intensity = 1.18; sunLight.intensity = 1.92; camera.fov = 44; camera.aspect = W / H; camera.updateProjectionMatrix();
  const map = {
    v6_hooks: () => { SETS.boulevard.visible = false; SETS.pier.visible = true; skyDomeMesh.material = skyPierMat; const c = placeChar('hooks', 0, 0, 0, 0.14, 'hooks_pirate_smug'); c.poseHookPhone(0.8); attachPhoneBetweenHands(PHONES.hooks, c); camera.position.set(0.2, 2.35, 5.2); lastFocusPt.set(0, 2.0, 0); },
    v6_zara:  () => { SETS.boulevard.visible = false; SETS.bakery.visible = true; skyDomeMesh.material = skyBakeryMat; lanternLight.intensity = 2.6; const c = placeChar('zara', 0, 0, 0, -0.14, 'zara_mysterious'); c.resetPose(); camera.position.set(-0.2, 2.45, 5.4); lastFocusPt.set(0, 2.1, 0); },
    v6_tom:   () => { const c = placeChar('tom', 0, 0, 0, 0.10, 'tom_warm_grin'); c.resetPose(); showFeast('bakerTom', 0, 0, -1.6, 0.85); camera.position.set(0.0, 2.55, 6.2); lastFocusPt.set(0, 2.15, 0); },
    v6_pearl: () => { const c = placeChar('pearl', 0, 0, 0, -0.10, 'pearl_delight'); c.resetPose(); showFeast('pearl', 0, 0, -1.4, 0.85); camera.position.set(0.0, 2.45, 5.8); lastFocusPt.set(0, 2.05, 0); },
    v6_bob:   () => { const c = placeChar('bob', 0, 0, 0, 0.12, 'bob_farm_grin'); c.resetPose(); showProp('carrot', 1.15, 0.4, 0.5, 1.35, 0.2); camera.position.set(0.1, 2.35, 5.4); lastFocusPt.set(0, 1.95, 0); },
    v6_briggs_dish: () => { SETS.boulevard.visible = false; SETS.colosseum.visible = true; SETS.dishSink.visible = true; SETS.dishSink.position.set(0, 0, 0.65); skyDomeMesh.material = skySunsetMat; const c = placeChar('briggs', 0, 0, -0.55, 0.0, 'briggs_dish_horror_jawdrop'); c.setDishPenalty(true); c.poseWashDishes(0.4); camera.position.set(0.2, 2.95, 6.2); lastFocusPt.set(0, 1.78, 0); },
    v6_chef_cat: () => { SETS.boulevard.visible = false; SETS.bakery.visible = true; SETS.bistroTable.visible = true; skyDomeMesh.material = skyBakeryMat; const cat = CHARS.chefCat; cat.root.visible = true; cat.root.position.set(0, 1.12, 0.72); cat.root.rotation.set(0, 0.22, 0); cat.setWinFace(false); showProp('starfruit', -0.95, 1.14, 0.92, 1.35, 0.4); camera.position.set(0.0, 2.45, 4.8); lastFocusPt.set(0, 1.85, 0.72); },
    royal_feast: () => { SETS.boulevard.visible = false; SETS.colosseum.visible = true; skyDomeMesh.material = skySunsetMat; showFeast('royal', 0, 0, 0, 1.05); showFallingFoodRain(1.4, 60, 0, -0.8, 5.2, 1.8, 8.8, 1.0); camera.position.set(0.4, 3.8, 11.4); lastFocusPt.set(0, 2.3, 0); },
    v6_lineup: () => { placeChar('hooks', -4.2, 0, 0, 0.10, 'hooks_pirate_smug').resetPose(); placeChar('zara', -2.1, 0, 0, 0.06, 'zara_mysterious').resetPose(); placeChar('tom', 0.0, 0, 0, 0.0, 'tom_warm_grin').resetPose(); placeChar('pearl', 2.1, 0, 0, -0.06, 'pearl_smile').resetPose(); placeChar('bob', 4.2, 0, 0, -0.10, 'bob_farm_grin').resetPose(); camera.position.set(0, 2.15, 20.4); lastFocusPt.set(0, 1.65, 0); },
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
  const s1 = SEG.s01_buffet_hook, s2 = SEG.s02_gary_hungry, s3 = SEG.s03_three_defeats;
  const s4 = SEG.s04_vip_pearl_cat, s5 = SEG.s05_vip_tom_briggs, s6 = SEG.s06_briggs_dish_bet;
  const s7 = SEG.s07_final_phase1, drop = SEG.drop_reveal, s8 = SEG.s08_hangry_comeback, s9 = SEG.s09_buffet_dishes_ending;
  const sw = SYNC.slomo_windows || [];
  return {
    montage: [
      ['Festival Blvd Drone', s1.start + 1.5],
      ['Gary Starving Cracker', s2.start + 2.2],
      ['Bacon Bob Carrot Loss', lerp(s3.start, SYNC.t_hooks_start, 0.72)],
      ['Capt Hooks Pier Loss', lerp(SYNC.t_hooks_start, SYNC.t_zara_start, 0.68)],
      ['Alchemist Zara Loss', lerp(SYNC.t_zara_start, s4.start, 0.68)],
      ['Madam Pearl Cake Rain', lerp(s4.start, SYNC.t_cat_start, 0.72)],
      ['Chef Cat 3D Paw Win', lerp(SYNC.t_cat_start, s5.start, 0.72)],
      ['Baker Tom Pie Storm', lerp(s5.start, SYNC.t_briggs_vip, 0.72)],
      ['Chef Cat Cake Clue #2', lerp(SYNC.t_cake_clue, s6.start, 0.65)],
    ],
    tournament: [
      ['Briggs Buffet Bet', s6.start + 6.5],
      ['3-2-1-GO Empty Boards', SYNC.t_go_word + 0.08],
      ['Hangry Gary Struggling', s7.start + 4.0],
      ['Starfruit Cake Bite', drop.start - 0.55],
      ['Silence Drop Locked In', drop.start + 0.25],
      ['SlowMo 1 3-Row Clear', sw[0] ? sw[0][1] : s8.start + 7.5],
      ['SlowMo 2 Super Spin', sw[1] ? sw[1][1] : s8.start + 12.0],
      ['Royal Buffet Rain Win', s9.start + 2.8],
      ['Briggs Dishwashing End', SYNC.t_briggs_dishes + 2.2],
    ],
    details: [
      ['v6 Captain Hooks', 0, 'v6_hooks'],
      ['v6 Alchemist Zara', 0, 'v6_zara'],
      ['v6 Baker Tom', 0, 'v6_tom'],
      ['v6 Madam Pearl', 0, 'v6_pearl'],
      ['v6 Bacon Bob', 0, 'v6_bob'],
      ['v6 Briggs Dish Penalty', 0, 'v6_briggs_dish'],
      ['3D Chef Cat + Cake', 0, 'v6_chef_cat'],
      ['Royal Buffet + Rain', 0, 'royal_feast'],
      ['v6 Grounded Cast Lineup', 0, 'v6_lineup'],
    ],
  };
};

// =============================================================================
// ASYNC INIT
// =============================================================================

async function init() {
  try {
    const faceNames = [
      'gary_starving_swirl', 'gary_hangry_shake', 'gary_sad_cracker', 'gary_shock_ko', 'gary_annoyed_glare',
      'gary_cake_sparkle', 'gary_struggle_grit', 'gary_locked_in', 'gary_fierce_focus', 'gary_epic_grin',
      'briggs_smug_critic', 'briggs_laugh_mock', 'briggs_arrogant_bet', 'briggs_confident_pro',
      'briggs_confused_uhoh', 'briggs_panic_sweat', 'briggs_dish_horror_jawdrop',
      'hooks_pirate_smug', 'hooks_pirate_laugh', 'hooks_pirate_focus', 'hooks_pirate_shock',
      'zara_mysterious', 'zara_focus', 'zara_smug_win', 'zara_amazed',
      'tom_warm_grin', 'tom_focus', 'tom_hype_win', 'tom_impressed', 'tom_shock',
      'pearl_smile', 'pearl_focus', 'pearl_delight', 'pearl_gasp',
      'bob_farm_grin', 'bob_focus', 'bob_win_cheer', 'bob_shock',
    ];
    const phoneKeys = ['gary', 'briggs', 'hooks', 'zara', 'tom', 'pearl', 'bob', 'cat'];
    const gltfLoader = new GLTFLoader();
    const loadGlb = (url) => new Promise((res, rej) => gltfLoader.load(url, (g) => res(g.scene), undefined, rej));

    const [voResp, simResp] = await Promise.all([
      fetch('/projects/blockspin-buffet/assets/audio/vo-words.json').then((r) => r.json()),
      fetch('/projects/blockspin-buffet/assets/sim/matches-timeline.json').then((r) => r.json()),
      ...faceNames.map(async (k) => { FACES[k] = await loadImg(`/projects/blockspin-buffet/assets/textures/${k}.png`); }),
      ...phoneKeys.map(async (k) => { PHONE_TEX[k] = await loadTex(`/projects/blockspin-buffet/assets/textures/purrfectphone_back_${k}.png`); }),
    ]);

    VO_WORDS = voResp.words || [];
    CAP_CHUNKS = buildCaptionChunks(VO_WORDS, 3, 20);
    DUR = Number(voResp.duration || 105.0);
    for (const s of (voResp.segments || [])) SEG[s.id] = s;
    MATCHES = simResp;

    const findWordT = (sub, segId, fb, exact = false) => {
      const hit = VO_WORDS.find((w) => {
        if (w.seg !== segId) return false;
        const wt = w.text.toLowerCase().replace(/[.,!?—"'-]+$/g, '').replace(/^[.,!?—"'-]+/g, '');
        return exact ? wt === sub : wt.includes(sub);
      });
      return hit ? Number(hit.start) : fb;
    };

    const t_hooks_start   = findWordT('lunch', 's03_three_defeats', SEG.s03_three_defeats.start + 4.8) - 0.18;
    const t_zara_start    = findWordT('dinner', 's03_three_defeats', t_hooks_start + 5.2) - 0.22;
    const t_cat_start     = findWordT('chef', 's04_vip_pearl_cat', SEG.s04_vip_pearl_cat.start + 5.4) - 0.24;
    const t_briggs_vip    = findWordT('smug', 's05_vip_tom_briggs', SEG.s05_vip_tom_briggs.start + 4.2) - 0.18;
    const t_cake_clue     = findWordT('wait', 's05_vip_tom_briggs', t_briggs_vip + 4.0) - 0.12;
    const t_go_word       = findWordT('go', 's07_final_phase1', SEG.s07_final_phase1.start + 0.65, true);
    const t_slomo1_word   = findWordT('three', 's08_hangry_comeback', SEG.s08_hangry_comeback.start + 7.2, true);
    const t_slomo2_word   = findWordT('super', 's08_hangry_comeback', SEG.s08_hangry_comeback.start + 12.2);
    const t_ko_word       = findWordT('knocked', 's09_buffet_dishes_ending', SEG.s09_buffet_dishes_ending.start + 0.65);
    const t_briggs_dishes = findWordT('cocky', 's09_buffet_dishes_ending', SEG.s09_buffet_dishes_ending.start + 5.0) - 0.12;

    const gf = MATCHES.grandBuffetFinal, marks = gf.slomoMarks || [];
    const p1_anchors = [[0.0, t_go_word], [gf.switchMatchVt, SEG.drop_reveal.start]];
    const p2_anchors = marks.length >= 3
      ? [[gf.switchMatchVt, SEG.drop_reveal.end], [marks[0].matchVt, t_slomo1_word + 0.06], [marks[1].matchVt, t_slomo2_word + 0.10], [marks[2].matchVt, t_ko_word + 0.04]]
      : [[gf.switchMatchVt, SEG.drop_reveal.end], [gf.koMatchVt, t_ko_word + 0.05]];
    const slomo_windows = [
      [t_slomo1_word - 0.50, t_slomo1_word + 0.06, t_slomo1_word + 0.58],
      [t_slomo2_word - 0.50, t_slomo2_word + 0.10, t_slomo2_word + 0.58],
      [t_ko_word - 0.50, t_ko_word + 0.04, t_ko_word + 0.62],
    ];
    SYNC = {
      t_hooks_start, t_zara_start, t_cat_start, t_briggs_vip, t_cake_clue, t_go_word, t_briggs_dishes,
      p1_anchors, p2_anchors, t_drop_start: SEG.drop_reveal.start, t_drop_end: SEG.drop_reveal.end, slomo_windows,
    };

    const M = '/projects/blockspin-buffet/assets/models';
    const [
      garyGlb, briggsGlb, hooksGlb, zaraGlb, tomGlb, pearlGlb, bobGlb, catGlb,
      crackerGlb, carrotGlb, cakeGlb, pieGlb, sliceGlb,
    ] = await Promise.all([
      loadGlb('/assets/characters/king_gary_v4.glb'),
      loadGlb(`${M}/briggs_critic_v6.glb`),
      loadGlb(`${M}/captain_hooks_v6.glb`),
      loadGlb(`${M}/alchemist_zara_v6.glb`),
      loadGlb(`${M}/baker_tom_v6.glb`),
      loadGlb(`${M}/madam_pearl_v6.glb`),
      loadGlb(`${M}/bacon_bob_v6.glb`),
      loadGlb(`${M}/chef_cat_v1.glb`),
      loadGlb(`${M}/sad_cracker_plate.glb`),
      loadGlb(`${M}/baby_carrot.glb`),
      loadGlb(`${M}/strawberry_cake.glb`),
      loadGlb(`${M}/golden_apple_pie.glb`),
      loadGlb(`${M}/starfruit_slice.glb`),
    ]);

    makeCulinarySets();
    buildFeastsAndFoodRain(cakeGlb, pieGlb, sliceGlb);

    // Individual Hero Comedy Food Props
    for (const [k, glb] of [['cracker', crackerGlb], ['carrot', carrotGlb], ['starfruit', sliceGlb]]) {
      const grp = new THREE.Group(); grp.name = `Prop_${k}`;
      glb.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      grp.add(glb); grp.visible = false; scene.add(grp); PROPS[k] = grp;
    }

    CHARS.gary    = wrapRobloxRig(garyGlb,   'Gary',          { skinHex: '#f4d0ae', scale: 0.66, hidePatterns: [/Crown/i] });
    CHARS.briggs  = wrapRobloxRig(briggsGlb, 'BriggsCritic',  { skinHex: '#efc7a4', scale: 0.68 });
    CHARS.hooks   = wrapRobloxRig(hooksGlb,  'CaptainHooks',  { skinHex: '#e6be9c', scale: 0.68 });
    CHARS.zara    = wrapRobloxRig(zaraGlb,   'AlchemistZara', { skinHex: '#f4d4b8', scale: 0.67 });
    CHARS.tom     = wrapRobloxRig(tomGlb,    'BakerTom',      { skinHex: '#f0c8a4', scale: 0.68 });
    CHARS.pearl   = wrapRobloxRig(pearlGlb,  'MadamPearl',    { skinHex: '#f5d4bc', scale: 0.67 });
    CHARS.bob     = wrapRobloxRig(bobGlb,    'BaconBob',      { skinHex: '#f0c8a2', scale: 0.68 });
    CHARS.chefCat = wrapChefCat3D(catGlb);
    for (const k of Object.keys(CHARS)) scene.add(CHARS[k].root);

    PHONES.gary   = buildPurrfectPhone3D('gary',   '#ffd858', 0.90);
    PHONES.briggs = buildPurrfectPhone3D('briggs', '#d062ff', 0.92);
    PHONES.hooks  = buildPurrfectPhone3D('hooks',  '#48b8ff', 0.90);
    PHONES.zara   = buildPurrfectPhone3D('zara',   '#c47dff', 0.90);
    PHONES.tom    = buildPurrfectPhone3D('tom',    '#ffd248', 0.92);
    PHONES.pearl  = buildPurrfectPhone3D('pearl',  '#ff78aa', 0.90);
    PHONES.bob    = buildPurrfectPhone3D('bob',    '#f27834', 0.90);
    PHONES.cat    = buildPurrfectPhone3D('cat',    '#ffd248', 1.22);
    for (const k of Object.keys(PHONES)) { PHONES[k].visible = false; scene.add(PHONES[k]); }

    renderFrame(0.5);
    window.SCENE_READY = true;
  } catch (err) {
    console.error(err);
    window.SCENE_ERROR = String(err && err.stack ? err.stack : err);
  }
}

init();
