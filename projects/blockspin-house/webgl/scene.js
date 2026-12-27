// =============================================================================
// IN THIS TOWN: EVERY BLOCKSPIN WIN UPGRADES YOUR HOUSE! (Episode 3 — TRUE 60 FPS v7.2)
// =============================================================================
// Flagship Upgrades:
//   - Handcrafted Storybook Town Panorama: Spinning hilltop windmill, arched stone
//     canal bridge w/ glowing lanterns, central crystal fountain, cobblestone plaza,
//     white picket fences, striped market booths, drifting cherry-blossom petals,
//     floating sky clouds, snow-capped peaks & all 7 v7.2 textured architectural houses!
//   - Unbroken 3-Phase CatmullRomCurve3 Aerial Drone Intro -> Smooth Swoop to Gary!
//   - Standing Grounded Cast + Mathematically Tight YXZ Hand-to-Phone Grip (hands wrap
//     snugly onto left & right phone rails, drop-synced micro-tap recoil & breathing).
//   - Continuous Parametric 60 FPS Morphing Faces (shaded irises, double-blinks, saccades).
//   - Interactive 3D-to-2D BlockSpin Showdown: real 3D Tetromino projectiles (I/T/L/Z/O),
//     physical hit flinches, golden sky-drop upgrade light pillar + squash-and-stretch
//     live house upgrades (Box -> Cottage -> Mansion -> Sky Castle) & shrinking Penthouse!
//   - ZERO container text, minimal clean UI, golden-hour 3-point + back-rim lighting!

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { drawAnimatedFace } from './animated_faces.js';
import { drawBlockSpinBoard } from './blockspin-engine/renderer.js';

const params = new URLSearchParams(location.search);
const GL_SCALE = Math.max(0.45, Math.min(1.0, parseFloat(params.get('glscale') || '0.67')));
const FAST_SHADOW = params.get('fastshadow') === '1';

const W = 1080, H = 1920;
const TOP_H = 440;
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
renderer.toneMappingExposure = 1.07;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(54, W / H, 0.1, 280);

const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIO = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

// Squash-and-stretch 60 FPS landing spring (returns { sxz, sy })!
function squashBounce(age) {
  if (age <= 0) return { sxz: 0.01, sy: 0.01 };
  if (age >= 0.48) return { sxz: 1.0, sy: 1.0 };
  const u = age / 0.48;
  const damp = Math.exp(-u * 4.5);
  const osc = Math.cos(u * Math.PI * 2.5);
  const sy = 1.0 - 0.24 * damp * osc;
  const sxz = 1.0 + 0.18 * damp * osc;
  return { sxz, sy };
}

const texLoader = new THREE.TextureLoader();
const loadTex = (url) => new Promise((res, rej) => {
  texLoader.load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; res(t); }, undefined, rej);
});

// =============================================================================
// GOLDEN-HOUR 3-POINT + BACK RIM LIGHTING & PROCEDURAL STORYBOOK TEXTURES
// =============================================================================

const hemi = new THREE.HemisphereLight('#fff3dc', '#4a6b54', 1.02);
scene.add(hemi);

const sunLight = new THREE.DirectionalLight('#ffefc6', 2.18);
sunLight.position.set(14, 23, 16);
sunLight.castShadow = true;
const sRes = FAST_SHADOW ? 512 : 1024;
sunLight.shadow.mapSize.set(sRes, sRes);
sunLight.shadow.camera.left = -26; sunLight.shadow.camera.right = 26;
sunLight.shadow.camera.top = 26; sunLight.shadow.camera.bottom = -26;
sunLight.shadow.bias = -0.0007;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight('#a4d4ff', 0.68);
fillLight.position.set(-15, 9, 8);
scene.add(fillLight);

// Luminous golden back-rim light separating every character & house silhouette cleanly!
const rimLight = new THREE.DirectionalLight('#ffe29e', 1.24);
rimLight.position.set(-2, 11, -16);
scene.add(rimLight);

function makeGrassTownTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#72be60'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 460; i++) {
    const x = (i * 73) % 512, y = (i * 139) % 512;
    g.fillStyle = i % 3 === 0 ? '#64ae52' : (i % 3 === 1 ? '#86cd70' : '#79c366');
    g.fillRect(x, y, 22 + (i % 18), 14 + (i % 12));
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(15, 15); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePlazaStoneTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#9e8c74'; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 10; row++) {
    const off = (row % 2) * 26;
    for (let col = -1; col < 10; col++) {
      const cols = ['#dfceb6', '#cfb99c', '#e8dac4'];
      g.fillStyle = cols[(row * 13 + col * 19 + 40) % 3];
      g.fillRect(col * 52 + off + 3, row * 52 + 3, 46, 46);
      g.fillStyle = 'rgba(255,250,240,0.26)';
      g.fillRect(col * 52 + off + 3, row * 52 + 3, 46, 5);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeAwningTex(colA, colB = '#fff9f0') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 === 0 ? colA : colB; g.fillRect(k * 32, 0, 32, 256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePhoneBackTex(key) {
  const palettes = {
    gary:   ['#244c8a', '#3b7be0', '#ffd858'],
    briggs: ['#3d1c68', '#7a3ec4', '#f6cc4c'],
    hooks:  ['#164468', '#2c82b8', '#78e6ff'],
    tom:    ['#8a282c', '#d44842', '#ffd248'],
    pearl:  ['#9a3668', '#e66ea4', '#fff0f6'],
    bob:    ['#8a441c', '#d87a38', '#ffe088'],
    cat:    ['#b86e18', '#f2aa36', '#fff2c2'],
  };
  const [c1, c2, rim] = palettes[key] || palettes.gary;
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 256, 512);
  gr.addColorStop(0, c1); gr.addColorStop(0.55, c2); gr.addColorStop(1, c1);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  // Subtle diagonal glass highlight sheen
  g.fillStyle = 'rgba(255,255,255,0.14)';
  g.beginPath(); g.moveTo(0, 80); g.lineTo(256, 0); g.lineTo(256, 120); g.lineTo(0, 210); g.closePath(); g.fill();
  // Sleek rounded triple-lens camera island
  g.fillStyle = 'rgba(14, 18, 28, 0.72)';
  g.beginPath(); g.roundRect(22, 24, 108, 126, 24); g.fill();
  g.strokeStyle = rim; g.lineWidth = 3; g.stroke();
  for (const [lx, ly] of [[54, 58], [54, 114], [98, 86]]) {
    g.fillStyle = '#0a0e18'; g.beginPath(); g.arc(lx, ly, 20, 0, Math.PI * 2); g.fill();
    g.strokeStyle = rim; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#2a588c'; g.beginPath(); g.arc(lx, ly, 11, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.arc(lx - 4, ly - 4, 3.5, 0, Math.PI * 2); g.fill();
  }
  // Minimal geometric cat-ear crest icon in center (zero text!)
  g.save(); g.translate(128, 275);
  g.fillStyle = rim; g.globalAlpha = 0.85;
  g.beginPath(); g.arc(0, 8, 28, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(-24, -6); g.lineTo(-18, -36); g.lineTo(-4, -14); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(24, -6); g.lineTo(18, -36); g.lineTo(4, -14); g.closePath(); g.fill();
  g.restore();
  g.strokeStyle = rim; g.lineWidth = 8; g.strokeRect(4, 4, 248, 504);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePhoneScreenTex(accentHex = '#ffd858') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#0e1526'; g.fillRect(0, 0, 256, 512);
  const cols = ['#00f5ff', '#ffeb3b', '#c044ff', '#00e676', '#ff2a55', '#2979ff', '#ff9100'];
  for (let r = 8; r < 18; r++) for (let k = 0; k < 8; k++) {
    if ((r + k) % 3 === 0 && r < 13) continue;
    g.fillStyle = cols[(r * 3 + k) % cols.length];
    g.fillRect(22 + k * 26, 38 + r * 24, 23, 21);
  }
  g.strokeStyle = accentHex; g.lineWidth = 7; g.strokeRect(8, 8, 240, 496);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeSkyDomeTex(topHex, midHex, botHex) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, topHex); gr.addColorStop(0.55, midHex); gr.addColorStop(1, botHex);
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = 'rgba(255,252,244,0.34)';
  for (const [cx, cy, rx, ry] of [[95, 165, 86, 22], [295, 130, 108, 28], [435, 200, 74, 18], [190, 225, 72, 18]]) {
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// =============================================================================
// GLOBAL STATE
// =============================================================================

const PHONE_TEX = {}, CHARS = {}, PHONES = {}, HOUSES = {}, SETS = {};
let VO_WORDS = [], CAP_CHUNKS = [], SEG = {}, DUR = 91.1;
let MATCHES = null, SYNC = null;
let skyDayMat, skyGoldenMat, skyArenaMat, skyDomeMesh;
let windmillBlades = null;
let sunbeams = [], fountainDrops = [], blossomPetals = [], skyClouds = [];
let tetrominoProjectiles = [], sparkleCubes = [], rainDrops = [];
let stickyTapeMesh = null, sneezePuffGroup = null, upgradeBeamMesh = null;
let lastFocusPt = new THREE.Vector3(0, 2.2, 0);
let currentActiveChars = [];
let activeTalkingNow = 0;

// Unbroken 3-Phase Continuous Aerial Drone Splines (High Town -> Canal/Fountain -> Standing Gary + Box!)
const DRONE_CAM_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-19.5, 18.8, 22.0),
  new THREE.Vector3( -6.0, 14.5, 25.5),
  new THREE.Vector3( 12.5, 11.2, 17.0),
  new THREE.Vector3(  6.2,  6.4, 15.2),
  new THREE.Vector3( -0.35, 2.90, 13.4), // Exact s02_gary_box handoff point (full Gary + Box!)
]);
const DRONE_LOOK_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3( 0.0, 2.6, -12.0),
  new THREE.Vector3(-1.2, 2.4,  -6.5),
  new THREE.Vector3( 1.2, 2.2,  -4.5),
  new THREE.Vector3(-0.2, 2.0,   1.8),
  new THREE.Vector3(-0.30, 1.65, 4.6),   // Exact s02_gary_box focus point!
]);

// =============================================================================
// STANDING GROUNDED v4/v6 RIG + TIGHT YXZ HAND-TO-PHONE GRIP + 60 FPS FACES
// =============================================================================

function wrapStandingRig(gltfScene, name, charKey, opts = {}) {
  const { skinHex = '#f4d0ae', scale = 0.68, hidePatterns = [], phaseOffset = 0 } = opts;
  const root = new THREE.Group(); root.name = `Char_${name}`;
  const holder = new THREE.Group(); root.add(holder); holder.add(gltfScene);

  gltfScene.traverse((o) => {
    if (/DishPenalty/i.test(o.name)) { o.visible = false; return; }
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

  // Critical: YXZ Euler order lets arms lift forward (X) AND angle cleanly INWARD (Y+Z) onto phone rails!
  if (armL) armL.rotation.order = 'YXZ';
  if (armR) armR.rotation.order = 'YXZ';

  const shDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.16, 24),
    new THREE.MeshBasicMaterial({ color: '#141c18', transparent: true, opacity: 0.28, depthWrite: false }),
  );
  shDisc.rotation.x = -Math.PI / 2; shDisc.position.y = 0.02; shDisc.name = `ShadowDisc_${name}`;
  root.add(shDisc);

  let faceCtx = null, faceTex = null;
  if (headMesh) {
    const fc = document.createElement('canvas'); fc.width = 512; fc.height = 512;
    faceCtx = fc.getContext('2d');
    faceCtx.fillStyle = skinHex; faceCtx.fillRect(0, 0, 512, 512);
    faceTex = new THREE.CanvasTexture(fc); faceTex.flipY = false; faceTex.colorSpace = THREE.SRGBColorSpace;
    headMesh.material = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.50, metalness: 0.03 });
  }

  const rig = {
    name, charKey, root, holder, gltf: gltfScene, torso, head, headMesh, armL, armR, legL, legR, handSocketL, handSocketR,
    updateFace(expr, t, faceOpts = {}) {
      if (!faceCtx) return;
      drawAnimatedFace(faceCtx, charKey, expr, t, { phaseOffset, ...faceOpts });
      faceTex.needsUpdate = true;
    },
    resetPose(t = 0) {
      // Natural standing athletic stance w/ subtle 60 FPS breathing & secondary head lag!
      const breath = Math.sin(t * 2.4 + phaseOffset) * 0.020;
      const headLag = Math.sin((t - 0.08) * 2.4 + phaseOffset) * 0.018;
      const sway = Math.sin(t * 1.3 + phaseOffset) * 0.018;
      if (torso) torso.rotation.set(breath, sway, sway * 0.5);
      if (head) head.rotation.set(-headLag, Math.sin(t * 1.1 + phaseOffset) * 0.035, 0);
      if (armL) armL.rotation.set(0.06 + breath, 0, 0.08);
      if (armR) armR.rotation.set(0.06 - breath, 0, -0.08);
      if (legL) legL.rotation.set(0.03, 0.06, -0.025);
      if (legR) legR.rotation.set(-0.03, -0.06, 0.025);
      root.position.y = 0;
    },
    poseStandingPhone(t, optsPose = {}) {
      // MATHEMATICALLY TIGHT STANDING HAND-ON-PHONE GRIP (YXZ inward tuck + drop-synced tap recoil!)
      const { intensity = 1.0, mood = 'play', flinch = 0, pump = 0, dropTap = 0 } = optsPose;
      rig.resetPose(t);
      const tapL = Math.sin(t * (12 + intensity * 14) + phaseOffset);
      const tapR = Math.cos(t * (14 + intensity * 14) + phaseOffset);
      const breath = Math.sin(t * 2.8 + phaseOffset) * 0.02;
      const lean = (mood === 'slump' ? 0.14 : (mood === 'focused' ? 0.09 : 0.05)) - flinch * 0.22 + pump * 0.09;
      const lift = (mood === 'flex' ? -1.28 : (mood === 'slump' ? -1.12 : -1.22)) + flinch * 0.16 - pump * 0.12 - dropTap * 0.07;
      if (torso) {
        torso.rotation.x = lean + breath;
        torso.rotation.z = Math.sin(t * 5.2 + phaseOffset) * 0.026 * intensity + flinch * Math.sin(t * 58) * 0.09;
      }
      // YXZ order: Z swings palms slightly inward (+0.15), X lifts straight forward (-1.22), Y converges forearms (+0.22) right onto phone edges!
      if (armL) armL.rotation.set(lift + tapL * 0.038 * intensity,  0.22,  0.15);
      if (armR) armR.rotation.set(lift + tapR * 0.038 * intensity, -0.22, -0.15);
      if (head) {
        head.rotation.x = (mood === 'flex' ? -0.02 : (mood === 'slump' ? 0.22 : 0.14)) - flinch * 0.24 + dropTap * 0.04;
        head.rotation.y = Math.sin(t * 2.4 + phaseOffset) * 0.05;
      }
      if (legL) legL.rotation.set(0.04 + Math.sin(t * 2.6 + phaseOffset) * 0.025, 0.08, -0.03);
      if (legR) legR.rotation.set(-0.04 - Math.sin(t * 2.6 + phaseOffset) * 0.025, -0.08, 0.03);
      root.position.y = pump > 0.1 ? pump * 0.09 : (mood === 'flex' ? Math.abs(Math.sin(t * 4.0)) * 0.04 : 0);
    },
    poseHookPhone(t) {
      rig.resetPose(t);
      const poke = Math.sin(t * 17) * 0.18;
      if (torso) { torso.rotation.x = 0.06; torso.rotation.y = -0.06; }
      if (armR) armR.rotation.set(-1.22, -0.22, -0.14);
      if (armL) armL.rotation.set(-1.30 + poke, 0.26, 0.18);
      if (head) { head.rotation.x = 0.12; head.rotation.y = Math.sin(t * 3.0) * 0.06; }
    },
    poseAwkwardShrug(t) {
      rig.resetPose(t);
      const bob = Math.sin(t * 3.2) * 0.05;
      if (torso) { torso.rotation.x = 0.04; torso.rotation.z = Math.sin(t * 2.2) * 0.03; }
      if (armL) armL.rotation.set(-0.74 + bob, 0.12, 0.34);
      if (armR) armR.rotation.set(-0.74 - bob, -0.12, -0.34);
      if (head) head.rotation.z = 0.09 + Math.sin(t * 2.4) * 0.03;
    },
    poseMockLaugh(t) {
      rig.resetPose(t);
      const ch = Math.sin(t * 14) * 0.06;
      if (torso) { torso.rotation.x = -0.08 + ch * 0.5; torso.rotation.z = Math.sin(t * 7) * 0.03; }
      if (armR) armR.rotation.set(-1.46 + ch, -0.14, -0.16);
      if (armL) armL.rotation.set(-0.42, 0.18, 0.26);
      if (head) { head.rotation.x = -0.10 + ch; head.rotation.y = -0.08; }
    },
    poseRainShiver(t) {
      rig.resetPose(t);
      const sh = Math.sin(t * 42) * 0.05;
      if (torso) { torso.rotation.x = 0.16; torso.rotation.z = sh; }
      if (armL) armL.rotation.set(-0.96 + sh, 0.28, 0.28);
      if (armR) armR.rotation.set(-0.96 - sh, -0.28, -0.28);
      if (head) { head.rotation.x = -0.10; head.rotation.z = sh * 1.4; }
    },
    poseCheer(t) {
      rig.resetPose(t);
      root.position.y = Math.abs(Math.sin(t * 7.6 + phaseOffset)) * 0.22;
      if (armR) armR.rotation.set(-2.48 + Math.sin(t * 9.5) * 0.16, 0, -0.24);
      if (armL) armL.rotation.set(-2.48 - Math.sin(t * 9.5) * 0.16, 0,  0.24);
      if (head) head.rotation.x = -0.08;
    },
  };
  return rig;
}

function buildPurrfectPhone3D(key, accent = '#ffd858', scale = 1.0) {
  const grp = new THREE.Group(); grp.name = `PurrfectPhone_${key}`;
  const backMat = new THREE.MeshStandardMaterial({ map: PHONE_TEX[key], roughness: 0.22, metalness: 0.34 });
  const frontMat = new THREE.MeshStandardMaterial({ map: makePhoneScreenTex(accent), emissive: accent, emissiveIntensity: 0.42, roughness: 0.16 });
  const sideMat = new THREE.MeshStandardMaterial({ color: key === 'briggs' || key === 'tom' ? '#ebd062' : '#586a84', roughness: 0.22, metalness: 0.72 });
  const baseW = 0.70 * scale;
  const body = new THREE.Mesh(new THREE.BoxGeometry(baseW, 1.06 * scale, 0.085 * scale), [sideMat, sideMat, sideMat, sideMat, frontMat, backMat]);
  body.castShadow = true; grp.add(body);
  grp.userData = { baseW, frontMat };
  return grp;
}

const _pL = new THREE.Vector3(), _pR = new THREE.Vector3(), _mid = new THREE.Vector3(), _fwd = new THREE.Vector3();
function attachPhoneCloseToHands(phone, rig, tiltX = -0.28, forwardPush = 0.015, flashBoost = 0) {
  if (!rig.handSocketL || !rig.handSocketR) return 0;
  rig.root.updateMatrixWorld(true);
  rig.handSocketL.getWorldPosition(_pL); rig.handSocketR.getWorldPosition(_pR);
  const palmDist = _pL.distanceTo(_pR);
  // Fit phone width snugly between the two palms so hands literally hug the phone rails (gap ~ 0.00)!
  const fitScaleX = clamp((palmDist * 0.96) / (phone.userData.baseW || 0.65), 0.78, 1.24);
  phone.scale.set(fitScaleX, 1.0, 1.0);
  if (phone.userData.frontMat) phone.userData.frontMat.emissiveIntensity = 0.42 + flashBoost * 0.55;

  _mid.addVectors(_pL, _pR).multiplyScalar(0.5);
  _fwd.set(0, 0, forwardPush).applyQuaternion(rig.root.quaternion);
  phone.position.copy(_mid).add(_fwd);
  phone.position.y += 0.04;
  phone.rotation.set(0, 0, 0);
  phone.quaternion.copy(rig.root.quaternion);
  phone.rotateY(Math.PI);
  phone.rotateX(tiltX);
  phone.visible = true;
  // Measure true inner-palm-to-phone-edge gap (subtracting inner fist half-widths ~0.27m from socket centers!)
  const actualW = (phone.userData.baseW || 0.65) * fitScaleX;
  const innerPalmSpan = Math.max(0, palmDist - 0.27);
  return Math.max(0, (innerPalmSpan - actualW) * 0.5);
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
  root.scale.setScalar(1.08);
  if (eyesWin) eyesWin.visible = false;
  let curWin = false;
  return {
    root, name: 'ChefCat',
    pawFR: pawFR || { rotation: { x: 0 } },
    pawFL: pawFL || { rotation: { x: 0 } },
    tail: tail || { rotation: { z: 0 } },
    setWinFace(isWin) {
      if (curWin === isWin) return;
      curWin = isWin;
      if (eyesNormal) eyesNormal.visible = !isWin;
      if (eyesWin) eyesWin.visible = isWin;
    },
  };
}

function wrapHouseGLB(gltfScene, name) {
  const root = new THREE.Group(); root.name = `House_${name}`;
  const holder = new THREE.Group(); root.add(holder); holder.add(gltfScene);
  let doorFlap = null, tinCan = null, diamond = null;
  gltfScene.traverse((o) => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    if (o.name === 'CB_DoorFlap') doorFlap = o;
    else if (o.name === 'CB_TinCan') tinCan = o;
    else if (o.name === 'BP_Diamond') diamond = o;
  });
  gltfScene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(gltfScene);
  if (Number.isFinite(box.min.y)) holder.position.y = -box.min.y;
  root.visible = false;
  scene.add(root);
  return { root, holder, doorFlap, tinCan, diamond };
}

// =============================================================================
// HANDCRAFTED STORYBOOK TOWN PANORAMA (WINDMILL, BRIDGE, FOUNTAIN, PETALS!)
// =============================================================================

function makeStorybookTree(x, z, style = 'pine', sc = 1.0) {
  const g = new THREE.Group(); g.name = 'TownProp_Tree';
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * sc, 0.26 * sc, 1.45 * sc, 8), new THREE.MeshStandardMaterial({ color: '#784e2e', roughness: 0.82 }));
  trunk.position.y = 0.72 * sc; trunk.castShadow = true; g.add(trunk);
  if (style === 'blossom') {
    const pink1 = new THREE.MeshStandardMaterial({ color: '#ff9ec2', roughness: 0.72 });
    const pink2 = new THREE.MeshStandardMaterial({ color: '#ffc4da', roughness: 0.70 });
    for (const [ox, oy, oz, r, m] of [[0, 2.25, 0, 1.08, pink1], [-0.66, 1.92, 0.35, 0.74, pink2], [0.68, 1.98, -0.25, 0.76, pink2], [0.1, 2.78, 0.15, 0.66, pink2]]) {
      const f = new THREE.Mesh(new THREE.IcosahedronGeometry(r * sc, 1), m);
      f.position.set(ox * sc, oy * sc, oz * sc); f.castShadow = true; g.add(f);
    }
  } else {
    const grn1 = new THREE.MeshStandardMaterial({ color: '#3b924c', roughness: 0.74 });
    const grn2 = new THREE.MeshStandardMaterial({ color: '#52ad5c', roughness: 0.70 });
    for (const [oy, r, h, m] of [[1.75, 1.15, 1.65, grn1], [2.70, 0.90, 1.45, grn2], [3.55, 0.62, 1.15, grn2]]) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(r * sc, h * sc, 8), m);
      c.position.y = oy * sc; c.castShadow = true; g.add(c);
    }
  }
  g.position.set(x, 0, z);
  return g;
}

function makeStreetLamp(x, z) {
  const g = new THREE.Group(); g.name = 'TownProp_Lamp';
  const iron = new THREE.MeshStandardMaterial({ color: '#2b3446', metalness: 0.65, roughness: 0.35 });
  const glow = new THREE.MeshBasicMaterial({ color: '#ffefc2' });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.6, 8), iron); pole.position.y = 1.8; g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.08), iron); arm.position.set(0.25, 3.55, 0); g.add(arm);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), glow); bulb.position.set(0.50, 3.35, 0); g.add(bulb);
  g.position.set(x, 0, z);
  return g;
}

function makePicketFence(x, z, len = 6.0, rotY = 0) {
  const g = new THREE.Group(); g.name = 'TownProp_Fence';
  const white = new THREE.MeshStandardMaterial({ color: '#faf6ee', roughness: 0.62 });
  const rail1 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.10, 0.08), white); rail1.position.set(0, 0.32, 0); g.add(rail1);
  const rail2 = new THREE.Mesh(new THREE.BoxGeometry(len, 0.10, 0.08), white); rail2.position.set(0, 0.72, 0); g.add(rail2);
  const n = Math.floor(len / 0.55);
  for (let i = 0; i <= n; i++) {
    const px = -len / 2 + (i / n) * len;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.96, 0.10), white); post.position.set(px, 0.48, 0); g.add(post);
  }
  g.position.set(x, 0, z); g.rotation.y = rotY;
  return g;
}

function makeMarketBooth(x, z, col, rotY = 0) {
  const g = new THREE.Group(); g.name = 'TownProp_Booth';
  const wood = new THREE.MeshStandardMaterial({ color: '#8f5e36', roughness: 0.74 });
  const cntr = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.15, 1.5), wood); cntr.position.y = 0.575; cntr.castShadow = true; g.add(cntr);
  for (const px of [-1.55, 1.55]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.0, 0.14), wood); p.position.set(px, 1.5, -0.6); g.add(p);
  }
  const awn = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 2.1), new THREE.MeshStandardMaterial({ map: makeAwningTex(col), roughness: 0.62 }));
  awn.position.set(0, 3.0, 0.08); awn.rotation.x = 0.24; awn.castShadow = true; g.add(awn);
  g.position.set(x, 0, z); g.rotation.y = rotY;
  return g;
}

function makeHilltopWindmill(x, z) {
  const g = new THREE.Group(); g.name = 'TownProp_Windmill';
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 5.2, 2.6, 16), new THREE.MeshStandardMaterial({ color: '#68b658', roughness: 0.86 }));
  mound.position.y = 1.3; g.add(mound);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.85, 6.2, 14), new THREE.MeshStandardMaterial({ color: '#f6ecd8', roughness: 0.72 }));
  tower.position.y = 5.5; tower.castShadow = true; g.add(tower);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 2.2, 14), new THREE.MeshStandardMaterial({ color: '#cc4a3e', roughness: 0.60 }));
  roof.position.y = 9.6; g.add(roof);
  const hub = new THREE.Group(); hub.position.set(0, 7.6, 1.38);
  const wood = new THREE.MeshStandardMaterial({ color: '#6b4224', roughness: 0.72 });
  const sail = new THREE.MeshStandardMaterial({ color: '#fff8e8', roughness: 0.68, side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.4, 0.10), wood); spar.position.y = 1.7; arm.add(spar);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.65), sail); cloth.position.set(0.48, 2.0, 0.06); arm.add(cloth);
    hub.add(arm);
  }
  g.add(hub); windmillBlades = hub;
  g.position.set(x, 0, z); g.rotation.y = 0.42;
  return g;
}

// Real 4-Cube 3D Tetromino Sculptures (I, T, L, Z, O) for Interactive 3D Arena Attacks!
const TETRO_OFFSETS = [
  { col: '#00f5ff', cells: [[-1.5, 0], [-0.5, 0], [0.5, 0], [1.5, 0]] },      // I
  { col: '#c048ff', cells: [[-1, 0], [0, 0], [1, 0], [0, 1]] },               // T
  { col: '#ff9438', cells: [[-1, 0], [0, 0], [1, 0], [1, 1]] },               // L
  { col: '#ff4264', cells: [[-1, 1], [0, 1], [0, 0], [1, 0]] },               // Z
  { col: '#ffd84d', cells: [[-0.5, 0], [0.5, 0], [-0.5, 1], [0.5, 1]] },      // O
];
function make3DTetrominoGroup(kindIdx) {
  const def = TETRO_OFFSETS[kindIdx % TETRO_OFFSETS.length];
  const g = new THREE.Group(); g.name = 'VFX_Tetromino3D';
  const mat = new THREE.MeshStandardMaterial({ color: def.col, emissive: def.col, emissiveIntensity: 0.50, roughness: 0.20, metalness: 0.15 });
  const geo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
  for (const [cx, cy] of def.cells) {
    const c = new THREE.Mesh(geo, mat); c.position.set(cx * 0.34, cy * 0.34, 0); g.add(c);
  }
  return g;
}

function makeTownWorld(houseTemplates) {
  skyDayMat    = new THREE.MeshBasicMaterial({ map: makeSkyDomeTex('#3a8de0', '#8ecffa', '#ffefd0'), side: THREE.BackSide, fog: false });
  skyGoldenMat = new THREE.MeshBasicMaterial({ map: makeSkyDomeTex('#3668ba', '#98b4e8', '#ffdca8'), side: THREE.BackSide, fog: false });
  skyArenaMat  = new THREE.MeshBasicMaterial({ map: makeSkyDomeTex('#254284', '#6d78be', '#ffbe82'), side: THREE.BackSide, fog: false });
  skyDomeMesh  = new THREE.Mesh(new THREE.SphereGeometry(160, 24, 16), skyDayMat);
  skyDomeMesh.name = 'SkyDome'; scene.add(skyDomeMesh);

  const grassTex = makeGrassTownTex();
  const stoneTex = makePlazaStoneTex();

  const town = new THREE.Group(); town.name = 'Set_Town';

  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.84 }));
  lawn.rotation.x = -Math.PI / 2; lawn.receiveShadow = true; lawn.name = 'Floor_TownGrass'; town.add(lawn);

  // Grand central circular cobblestone plaza with subtle golden sun-mosaic inlay!
  const plazaMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.72 });
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 11.8, 0.08, 36), plazaMat);
  plaza.position.set(0, 0.04, 0); plaza.receiveShadow = true; plaza.name = 'Floor_TownPlaza'; town.add(plaza);
  const ringGold = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.6, 36), new THREE.MeshStandardMaterial({ color: '#e6be58', roughness: 0.55 }));
  ringGold.rotation.x = -Math.PI / 2; ringGold.position.set(0, 0.09, -4.5); ringGold.name = 'Floor_Mosaic'; town.add(ringGold);

  for (const [rx, rz, w, d] of [[0, -14, 5.2, 24], [0, 15, 5.2, 22], [-15, 0, 24, 4.8], [15, 0, 24, 4.8]]) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), plazaMat);
    road.position.set(rx, 0.03, rz); road.receiveShadow = true; road.name = 'Floor_Road'; town.add(road);
  }

  // Sparkling teal town canal + arched stone footbridge w/ warm glowing bridge lanterns!
  const canalMat = new THREE.MeshStandardMaterial({ color: '#38c4e4', roughness: 0.14, metalness: 0.14, emissive: '#166a88', emissiveIntensity: 0.24 });
  const canal = new THREE.Mesh(new THREE.BoxGeometry(120, 0.10, 4.8), canalMat);
  canal.position.set(0, 0.05, -13.5); canal.name = 'Water_Canal'; town.add(canal);
  const stoneRim = new THREE.MeshStandardMaterial({ color: '#dfd6c6', roughness: 0.72 });
  const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.42, 6.2), stoneRim);
  bridgeDeck.position.set(0, 0.58, -13.5); bridgeDeck.castShadow = true; bridgeDeck.receiveShadow = true; town.add(bridgeDeck);
  for (const bx of [-2.75, 2.75]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.92, 6.2), stoneRim);
    rail.position.set(bx, 1.14, -13.5); town.add(rail);
    for (const bz of [-16.3, -10.7]) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff2ba' }));
      orb.position.set(bx, 1.85, bz); town.add(orb);
    }
  }

  // Central Tiered Crystal Water Fountain!
  const fountain = new THREE.Group(); fountain.name = 'TownProp_Fountain';
  const fBase = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.65, 24), stoneRim); fBase.position.y = 0.325; fountain.add(fBase);
  const fWat1 = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.35, 0.12, 24), canalMat); fWat1.position.y = 0.62; fountain.add(fWat1);
  const fCol  = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, 1.85, 16), stoneRim); fCol.position.y = 1.42; fountain.add(fCol);
  const fTier = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 0.65, 0.36, 20), stoneRim); fTier.position.y = 2.25; fountain.add(fTier);
  const fTop  = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), new THREE.MeshStandardMaterial({ color: '#ffd858', roughness: 0.25, metalness: 0.72 }));
  fTop.position.y = 2.72; fountain.add(fTop);
  const dropMat = new THREE.MeshBasicMaterial({ color: '#c4f4ff' });
  for (let i = 0; i < 16; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.10, 6, 6), dropMat);
    d.name = 'VFX_FountainDrop';
    d.userData = { ang: (i / 16) * Math.PI * 2, ph: (i % 4) * 0.25 };
    fountain.add(d); fountainDrops.push(d);
  }
  fountain.position.set(0, 0, -4.5);
  town.add(fountain); SETS.fountain = fountain;

  // Populate multi-zone storybook neighborhoods with real v7.2 houses + hilltop windmill + market booths + picket fences!
  const neighborhood = new THREE.Group(); neighborhood.name = 'Town_Neighborhood';
  const placeDecoHouse = (key, x, z, sc, ry) => {
    const cl = houseTemplates[key].clone(true);
    cl.position.set(x, 0, z); cl.scale.setScalar(sc); cl.rotation.y = ry;
    cl.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const bb = new THREE.Box3().setFromObject(cl);
    if (Number.isFinite(bb.min.y)) cl.position.y -= bb.min.y;
    neighborhood.add(cl);
  };
  placeDecoHouse('cottage',   -13.5, -5.5, 1.15,  0.42);
  placeDecoHouse('cottage',   -14.5,  5.5, 1.05,  1.15);
  placeDecoHouse('catCondo',   13.2, -5.0, 1.10, -0.45);
  placeDecoHouse('mansion',   -10.5, -21.5, 1.18,  0.18);
  placeDecoHouse('penthouse',  10.8, -22.0, 1.24, -0.22);
  placeDecoHouse('cottage',     0.0, -24.5, 1.15,  0.00);
  placeDecoHouse('mansion',    14.5,   6.5, 1.02, -1.25);

  neighborhood.add(makeHilltopWindmill(-21.5, -26.0));
  neighborhood.add(makeMarketBooth( 9.5,  2.5, '#d93844', -Math.PI / 2));
  neighborhood.add(makeMarketBooth(-9.5,  2.5, '#2c8e8c',  Math.PI / 2));
  neighborhood.add(makePicketFence(-11.0, -8.8, 5.2, 0.25));
  neighborhood.add(makePicketFence( 11.0, -8.8, 5.2, -0.25));
  town.add(neighborhood); SETS.neighborhood = neighborhood;

  for (const [tx, tz, st, sc] of [
    [-8.8, -9.2, 'blossom', 1.15], [8.8, -9.2, 'blossom', 1.15],
    [-9.2,  8.8, 'blossom', 1.08], [9.2,  8.8, 'blossom', 1.08],
    [-17.5, -16.8, 'pine', 1.35], [17.5, -16.8, 'pine', 1.35],
    [-19.5,  -1.5, 'pine', 1.25], [19.5,  -1.5, 'pine', 1.25],
    [-6.5, -18.2, 'blossom', 1.05], [6.5, -18.2, 'blossom', 1.05],
    [-16.5,  13.5, 'pine', 1.20], [16.5,  13.5, 'pine', 1.20],
  ]) town.add(makeStorybookTree(tx, tz, st, sc));

  for (const [lx, lz] of [[-7.2, -7.2], [7.2, -7.2], [-7.2, 7.2], [7.2, 7.2]]) {
    town.add(makeStreetLamp(lx, lz));
  }

  // Snow-capped Storybook Horizon Peaks
  const peakMat = new THREE.MeshStandardMaterial({ color: '#7898c8', roughness: 0.92 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#eef6ff', roughness: 0.78 });
  for (const [mx, mz, r, h] of [[-50, -70, 22, 27], [-18, -78, 27, 34], [18, -76, 25, 29], [54, -68, 22, 25]]) {
    const pk = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), peakMat);
    pk.position.set(mx, h / 2 - 0.5, mz); pk.name = 'SkyDome_Peak'; town.add(pk);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.34, h * 0.32, 7), snowMat);
    cap.position.set(mx, h * 0.84 - 0.5, mz); cap.name = 'SkyDome_Peak'; town.add(cap);
  }

  // Fluffy Floating Storybook Clouds drifting across the upper sky!
  const cldMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.88 });
  for (let i = 0; i < 6; i++) {
    const cg = new THREE.Group(); cg.name = 'SkyDome_Cloud';
    for (const [ox, oy, r] of [[-1.6, 0, 1.3], [0, 0.5, 1.7], [1.7, 0.05, 1.35]]) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cldMat);
      puff.position.set(ox, oy, 0); puff.scale.set(1.2, 0.72, 0.9); cg.add(puff);
    }
    cg.userData = { x0: -32 + i * 13, y0: 21 + (i % 3) * 3.5, z0: -34 - (i % 2) * 14, spd: 0.35 + (i % 3) * 0.12 };
    cg.position.set(cg.userData.x0, cg.userData.y0, cg.userData.z0);
    town.add(cg); skyClouds.push(cg);
  }

  // 36 Drifting Cherry-Blossom Petals floating softly through golden sunbeams!
  const petMat = new THREE.MeshBasicMaterial({ color: '#ffb8d4', side: THREE.DoubleSide });
  const petGeo = new THREE.PlaneGeometry(0.16, 0.11);
  for (let i = 0; i < 36; i++) {
    const p = new THREE.Mesh(petGeo, petMat); p.name = 'VFX_Petal';
    p.userData = { ox: (((i * 1.73) % 1) - 0.5) * 28, oz: (((i * 2.31) % 1) - 0.5) * 24 - 4, spd: 0.7 + (i % 5) * 0.2, ph: i * 0.8 };
    town.add(p); blossomPetals.push(p);
  }

  // Soft Volumetric Golden Sunbeam Shafts
  const beamMat = new THREE.MeshBasicMaterial({ color: '#fff2be', transparent: true, opacity: 0.082, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  for (let i = 0; i < 4; i++) {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 4.4, 28, 14, 1, true), beamMat);
    cone.position.set(-12 + i * 8, 13.5, -10 + (i % 2) * 5);
    cone.rotation.z = -0.34;
    cone.name = 'Sunbeam_Shaft';
    town.add(cone); sunbeams.push(cone);
  }

  scene.add(town); SETS.town = town;

  // --- INTERACTIVE 3D VFX POOLS ---
  for (let i = 0; i < 12; i++) {
    const tg = make3DTetrominoGroup(i);
    tg.visible = false; scene.add(tg); tetrominoProjectiles.push(tg);
  }

  // Golden Sky-Drop House Upgrade Light Pillar!
  upgradeBeamMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 3.2, 22, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: '#ffe57a', transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }),
  );
  upgradeBeamMesh.name = 'Sunbeam_UpgradePillar'; upgradeBeamMesh.visible = false; scene.add(upgradeBeamMesh);

  const spGeo = new THREE.OctahedronGeometry(0.24, 0);
  const spMatG = new THREE.MeshStandardMaterial({ color: '#ffe058', emissive: '#ffbe24', emissiveIntensity: 0.52, roughness: 0.20, metalness: 0.65 });
  const spMatC = new THREE.MeshStandardMaterial({ color: '#74e8ff', emissive: '#38c8ff', emissiveIntensity: 0.45, roughness: 0.20 });
  for (let i = 0; i < 42; i++) {
    const sp = new THREE.Mesh(spGeo, i % 3 === 0 ? spMatC : spMatG);
    sp.name = 'VFX_UpgradeSparkle';
    sp.userData = { ang: (i / 42) * Math.PI * 2, rad: 1.4 + (i % 6) * 0.65, spd: 1.8 + (i % 5) * 0.4, ph: i * 0.47 };
    sp.visible = false; scene.add(sp); sparkleCubes.push(sp);
  }

  const rdGeo = new THREE.CylinderGeometry(0.035, 0.015, 0.36, 6);
  const rdMat = new THREE.MeshBasicMaterial({ color: '#78dcff' });
  for (let i = 0; i < 24; i++) {
    const d = new THREE.Mesh(rdGeo, rdMat);
    d.name = 'VFX_PrivateRain';
    d.userData = { ox: (((i * 0.61) % 1.0) - 0.5) * 2.1, oz: (((i * 0.83) % 1.0) - 0.5) * 1.4, ph: i / 24 };
    d.visible = false; scene.add(d); rainDrops.push(d);
  }

  stickyTapeMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.20, 0.03),
    new THREE.MeshStandardMaterial({ color: '#e6c688', roughness: 0.44, emissive: '#b88e42', emissiveIntensity: 0.24, transparent: true, opacity: 0.92 }),
  );
  stickyTapeMesh.name = 'Prop_StickyTape'; stickyTapeMesh.visible = false; scene.add(stickyTapeMesh);

  sneezePuffGroup = new THREE.Group(); sneezePuffGroup.name = 'VFX_SneezePuff';
  const puffMat = new THREE.MeshBasicMaterial({ color: '#fff8e0' });
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.14 + (i % 3) * 0.05, 8, 8), puffMat);
    p.position.set(Math.cos(i * 1.05) * 0.32, Math.sin(i * 1.05) * 0.22, 0.2 + i * 0.14);
    sneezePuffGroup.add(p);
  }
  sneezePuffGroup.visible = false; scene.add(sneezePuffGroup);
}

function animateTownAmbience(t) {
  if (windmillBlades) windmillBlades.rotation.z = -t * 0.72;
  for (let i = 0; i < fountainDrops.length; i++) {
    const d = fountainDrops[i], u = (t * 0.95 + d.userData.ph) % 1.0;
    const rad = u * 1.95;
    const y = 2.45 + Math.sin(u * Math.PI) * 1.35 - u * 1.75;
    d.position.set(Math.cos(d.userData.ang) * rad, Math.max(0.65, y), Math.sin(d.userData.ang) * rad);
  }
  for (let i = 0; i < sunbeams.length; i++) {
    sunbeams[i].position.x = -12 + i * 8 + Math.sin(t * 0.35 + i) * 0.8;
  }
  for (let i = 0; i < skyClouds.length; i++) {
    const c = skyClouds[i], u = c.userData;
    c.position.x = u.x0 + Math.sin(t * 0.12 + i) * 3.5;
  }
  for (let i = 0; i < blossomPetals.length; i++) {
    const p = blossomPetals[i], u = p.userData;
    const y = 10.5 - ((t * u.spd + u.ph * 2.1) % 10.2);
    p.position.set(u.ox + Math.sin(t * 1.4 + u.ph) * 1.4, Math.max(0.25, y), u.oz + Math.cos(t * 1.1 + u.ph) * 1.1);
    p.rotation.set(t * 2.1 + u.ph, t * 1.7, t * 2.4);
  }
}

function showSparkleBurst(t, cx, cy, cz, count = 28, spread = 3.6) {
  const n = Math.min(count, sparkleCubes.length);
  for (let i = 0; i < n; i++) {
    const sp = sparkleCubes[i], u = sp.userData;
    sp.visible = true;
    const lift = ((t * u.spd + u.ph) % 3.4);
    const rad = (u.rad / 3.6) * spread + Math.sin(t * 2 + u.ph) * 0.25;
    sp.position.set(cx + Math.cos(u.ang + t * 0.9) * rad, cy + 0.35 + lift, cz + Math.sin(u.ang + t * 0.9) * rad * 0.65);
    sp.rotation.set(t * 3.0 + u.ph, t * 2.4, t * 1.8);
    sp.scale.setScalar(Math.max(0.05, Math.sin((lift / 3.4) * Math.PI) * 1.1));
  }
}

function showHouse(key, x, y, z, scale = 1.0, ry = 0, shakeAmt = 0, t = 0, age = 9.0) {
  const h = HOUSES[key];
  h.root.visible = true;
  const sq = squashBounce(age);
  const sx = shakeAmt > 0 ? Math.sin(t * 58) * shakeAmt : 0;
  const sz = shakeAmt > 0 ? Math.cos(t * 64) * shakeAmt * 0.5 : 0;
  h.root.position.set(x + sx, y, z + sz);
  h.root.scale.set(Math.max(0.05, scale * sq.sxz), Math.max(0.05, scale * sq.sy), Math.max(0.05, scale * sq.sxz));
  h.root.rotation.set(0, ry, shakeAmt > 0 ? Math.sin(t * 48) * shakeAmt * 0.15 : 0);
  if (h.diamond) h.diamond.rotation.y = t * 1.8;
  return h;
}

// =============================================================================
// MINIMAL CONTAINER-LESS 2-SCREEN OVERLAY & KARAOKE CAPTIONS (ZERO BOXES!)
// =============================================================================

function drawCompact2ScreenOverlay(frame, opts) {
  const { leftLabel, rightLabel, leftAccent = '#ffd858', rightAccent = '#58d5ff', alpha = 1.0 } = opts;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  const y0 = 875, cell = 23;
  const lInfo = drawBlockSpinBoard(ctx, frame.p1, frame.t, {
    x: 42, y: y0, cellSize: cell, accent: leftAccent, label: leftLabel, showNext: true, showGarbage: true,
    shakeX: frame.p1.hitAgo < 0.22 ? Math.sin(frame.t * 85) * 6 : 0,
  });
  const rInfo = drawBlockSpinBoard(ctx, frame.p2, frame.t, {
    x: 560, y: y0, cellSize: cell, accent: rightAccent, label: rightLabel, showNext: true, showGarbage: true,
    shakeX: frame.p2.hitAgo < 0.22 ? Math.sin(frame.t * 85) * 6 : 0,
  });

  for (const bolt of (frame.bolts || [])) {
    const u = clamp((frame.t - bolt.t0) / Math.max(0.05, bolt.dur));
    const x0 = bolt.from === 1 ? lInfo.wellCenterX : rInfo.wellCenterX;
    const x1 = bolt.to === 1 ? lInfo.wellCenterX : rInfo.wellCenterX;
    const yb = lInfo.wellCenterY - 24;
    const bx = lerp(x0, x1, u), by = yb - Math.sin(u * Math.PI) * 86;
    ctx.save();
    ctx.strokeStyle = bolt.color; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lerp(x0, x1, Math.max(0, u - 0.18)), yb - Math.sin(Math.max(0, u - 0.18) * Math.PI) * 86);
    ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawSpeedLines(t, col = '#ffffff', alpha = 0.24, yStart = 0, yHeight = H) {
  ctx.save(); ctx.beginPath(); ctx.rect(0, yStart, W, yHeight); ctx.clip();
  ctx.strokeStyle = col; ctx.globalAlpha = alpha;
  const cx = W / 2, cy = yStart + yHeight / 2;
  for (let i = 0; i < 22; i++) {
    const ang = (i / 22) * Math.PI * 2 + Math.sin(t * 14 + i) * 0.03;
    const r0 = 320 + ((i * 37 + Math.floor(t * 220)) % 140);
    ctx.lineWidth = 1.5 + (i % 3) * 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    ctx.lineTo(cx + Math.cos(ang) * (r0 + 460), cy + Math.sin(ang) * (r0 + 460));
    ctx.stroke();
  }
  ctx.restore();
}

function buildCaptionChunks(words, maxW = 3, maxCh = 20) {
  const chunks = []; let cur = [];
  for (const w of words) {
    const cand = [...cur, w];
    if (cur.length && (cand.length > maxW || cand.map((x) => x.text).join(' ').length > maxCh || (w.start - cur[cur.length - 1].end) > 0.36)) {
      chunks.push(cur); cur = [w];
    } else cur.push(w);
  }
  if (cur.length) chunks.push(cur);
  return chunks;
}

function isSpeakingAt(t) {
  for (const w of VO_WORDS) {
    if (t >= w.start && t <= w.end) return 0.55 + 0.45 * Math.abs(Math.sin(t * 26));
  }
  return 0;
}

function drawKaraokeCaptions(t, yCenter = 1545) {
  let active = null;
  for (const ch of CAP_CHUNKS) if (t >= ch[0].start - 0.04 && t <= ch[ch.length - 1].end + 0.14) { active = ch; break; }
  if (!active) return;
  const fullText = active.map((w) => w.text).join(' ');
  const wordGap = 24; let fontSize = 58;
  ctx.font = `900 ${fontSize}px "Trebuchet MS", "Arial Black", sans-serif`;
  while (ctx.measureText(fullText).width + wordGap * Math.max(0, active.length - 1) > W - 160 && fontSize > 38) {
    fontSize -= 3; ctx.font = `900 ${fontSize}px "Trebuchet MS", "Arial Black", sans-serif`;
  }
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

function getSimFrame(simObj, localT) {
  const arr = simObj.frames;
  return arr[clamp(Math.floor(localT * (simObj.fps || 60)), 0, arr.length - 1)];
}

function getTourneyFrame(t) {
  const sf = MATCHES.skyCastleFinal, swVt = sf.switchMatchVt;
  const invInterp = (anc, vt) => {
    if (vt <= anc[0][1]) return anc[0][0];
    for (let i = 1; i < anc.length; i++) {
      if (vt <= anc[i][1]) {
        const a0 = anc[i - 1], b0 = anc[i];
        return a0[0] + ((vt - a0[1]) / Math.max(1e-5, b0[1] - a0[1])) * (b0[0] - a0[0]);
      }
    }
    return anc[anc.length - 1][0] + (vt - anc[anc.length - 1][1]);
  };
  let mvt = 0;
  if (t < SYNC.t_drop_start) mvt = invInterp(SYNC.p1_anchors, t);
  else if (t < SYNC.t_drop_end) mvt = swVt;
  else mvt = invInterp(SYNC.p2_anchors, t);
  return sf.frames[clamp(Math.floor(mvt * 60), 0, sf.frames.length - 1)];
}

function smoothGlideCamera(u, pStart, pEnd, lookStart, lookEnd, t = 0, rollRad = 0) {
  const e = easeIO(u);
  const breathY = Math.sin(t * 1.4) * 0.04;
  camera.position.set(lerp(pStart[0], pEnd[0], e), lerp(pStart[1], pEnd[1], e) + breathY, lerp(pStart[2], pEnd[2], e));
  lastFocusPt.set(lerp(lookStart[0], lookEnd[0], e), lerp(lookStart[1], lookEnd[1], e), lerp(lookStart[2], lookEnd[2], e));
  camera.lookAt(lastFocusPt);
  if (rollRad) camera.rotateZ(rollRad);
}

// =============================================================================
// MASTER 60 FPS TIMELINE CHOREOGRAPHY
// =============================================================================

function hideAll() {
  for (const k of Object.keys(CHARS)) CHARS[k].root.visible = false;
  for (const k of Object.keys(PHONES)) PHONES[k].visible = false;
  for (const k of Object.keys(HOUSES)) HOUSES[k].root.visible = false;
  for (const b of tetrominoProjectiles) b.visible = false;
  for (const sp of sparkleCubes) sp.visible = false;
  for (const r of rainDrops) r.visible = false;
  if (stickyTapeMesh) stickyTapeMesh.visible = false;
  if (sneezePuffGroup) sneezePuffGroup.visible = false;
  if (upgradeBeamMesh) upgradeBeamMesh.visible = false;
  if (SETS.fountain) SETS.fountain.visible = true;
  if (SETS.neighborhood) SETS.neighborhood.visible = true;
  currentActiveChars = [];
}

function placeChar(key, x, y, z, rotY, expr, t, faceOpts = {}) {
  const c = CHARS[key];
  c.root.visible = true;
  c.root.position.set(x, y, z);
  c.root.rotation.set(0, rotY, 0);
  if (c.updateFace) c.updateFace(expr || 'chill', t, faceOpts);
  currentActiveChars.push(c);
  return c;
}

function updateSceneAt(t) {
  hideAll();
  animateTownAmbience(t);
  activeTalkingNow = isSpeakingAt(t);

  const s1 = SEG.s01_town_drone, s2 = SEG.s02_gary_box, s3 = SEG.s03_early_losses;
  const s4 = SEG.s04_cat_and_town, s5 = SEG.s05_briggs_bet, s6 = SEG.s06_final_phase1;
  const drop = SEG.drop_reveal, s7 = SEG.s07_castle_comeback, s8 = SEG.s08_raincloud_ending;

  const isSplitHighlight = t >= s6.start && t < (s8.start + 1.15);
  let overlayJob = null;

  camera.fov = isSplitHighlight ? 37 : 54;
  camera.aspect = isSplitHighlight ? (W / TOP_H) : (W / H);
  camera.updateProjectionMatrix();

  if (HOUSES.box.doorFlap) { HOUSES.box.doorFlap.rotation.set(0, 0.65, 0.06); HOUSES.box.doorFlap.position.set(-1.45, 0.88, 1.18); }
  if (HOUSES.box.tinCan) { HOUSES.box.tinCan.position.set(1.32, 0.17, 1.08); HOUSES.box.tinCan.rotation.set(0, 0.4, Math.PI / 2); }

  if (t < s2.start) {
    // --- ACT 1: UNBROKEN 3-PHASE CATMULL-ROM AERIAL TOWN DRONE -> SMOOTH SWOOP TO STANDING GARY! ---
    skyDomeMesh.material = skyDayMat; scene.fog = new THREE.FogExp2('#d8eefc', 0.0052);
    hemi.intensity = 1.20; sunLight.intensity = 2.08; rimLight.intensity = 1.18;

    const u = clamp((t - s1.start) / Math.max(0.1, s2.start - s1.start));
    const bob = placeChar('bob', -6.8, 0, -2.5, 0.35, 'grin', t); bob.poseStandingPhone(t, { intensity: 0.7 }); attachPhoneCloseToHands(PHONES.bob, bob);
    const prl = placeChar('pearl', 6.8, 0, -2.2, -0.35, 'sparkle', t); prl.poseStandingPhone(t, { intensity: 0.8, mood: 'flex' }); attachPhoneCloseToHands(PHONES.pearl, prl);

    const g = placeChar('gary', -1.45, 0, 5.1, 0.20, u > 0.72 ? 'sad' : 'chill', t, { lookX: 0.2, talk: u > 0.78 ? activeTalkingNow : 0 });
    g.poseAwkwardShrug(t);
    showHouse('box', 0.85, 0, 4.4, 0.98, -0.22);

    if (t >= SYNC.t_hook_boom - 0.35) {
      const dropAge = Math.max(0, t - (SYNC.t_hook_boom - 0.35));
      const dropY = lerp(12.5, 0.0, easeOut(clamp(dropAge / 0.55)));
      showHouse('castle', 0.0, dropY, -10.2, 0.84, 0.0, 0, t, Math.max(0, dropAge - 0.48));
      if (dropAge > 0.45) showSparkleBurst(t, 0.0, 1.4, -10.2, 26, 4.4);
    }

    // Smooth continuous spline sweeping over entire town & swooping right into standing Gary!
    const su = easeIO(u);
    DRONE_CAM_CURVE.getPoint(su, camera.position);
    DRONE_LOOK_CURVE.getPoint(su, lastFocusPt);
    camera.lookAt(lastFocusPt);

  } else if (t < s3.start) {
    // --- ACT 2: FUNNY CARDBOARD BOX FLOP & TIN CAN BONK (EXACT HANDOFF FROM DRONE!) ---
    skyDomeMesh.material = skyDayMat; scene.fog = new THREE.FogExp2('#d8eefc', 0.0070);
    hemi.intensity = 1.16; sunLight.intensity = 2.04; rimLight.intensity = 1.22;

    const u = clamp((t - s2.start) / Math.max(0.1, s3.start - s2.start));
    const flapFall = easeOut(clamp((u - 0.30) / 0.24));
    const canRoll  = easeOut(clamp((u - 0.46) / 0.38));

    const expr = u < 0.34 ? 'sad' : (u < 0.62 ? 'shock' : 'annoyed');
    const g = placeChar('gary', -1.45, 0, 5.1, 0.20, expr, t, {
      lookX: u > 0.34 ? 0.55 : 0.0, lookY: u > 0.48 ? 0.46 : 0.0, talk: activeTalkingNow,
    });
    g.poseAwkwardShrug(t);

    const bh = showHouse('box', 0.85, 0, 4.4, 0.98, -0.22, flapFall > 0.05 && flapFall < 0.95 ? 0.07 : 0, t);
    if (bh.doorFlap) {
      bh.doorFlap.rotation.set(flapFall * 1.48, 0.65 * (1 - flapFall), 0.06);
      bh.doorFlap.position.set(-1.45 + flapFall * 0.65, lerp(0.88, 0.08, flapFall), lerp(1.18, 1.75, flapFall));
    }
    if (bh.tinCan) {
      bh.tinCan.position.set(lerp(0.65, 1.95, canRoll), 0.17, lerp(0.85, 2.45, canRoll));
      bh.tinCan.rotation.set(canRoll * 10.2, 0.4, Math.PI / 2);
    }

    const shockRoll = (u > 0.34 && u < 0.62) ? Math.sin((u - 0.34) / 0.28 * Math.PI) * 0.025 : 0;
    smoothGlideCamera(u, [-0.35, 2.90, 13.4], [-0.20, 2.65, 12.2], [-0.30, 1.65, 4.6], [-0.25, 1.55, 4.6], t, shockRoll);

  } else if (t < SYNC.t_hooks_start) {
    // --- ACT 3A: STANDING VS BACON BOB — BOB WINS & COZY COTTAGE DROPS FROM THE SKY! ---
    SETS.fountain.visible = false;
    skyDomeMesh.material = skyDayMat; scene.fog = new THREE.FogExp2('#dcf0fc', 0.0072);
    hemi.intensity = 1.18; sunLight.intensity = 2.06; rimLight.intensity = 1.18;

    const u = clamp((t - s3.start) / Math.max(0.1, SYNC.t_hooks_start - s3.start));
    const sim = MATCHES.garyVsBob, lt = clamp(u * (sim.duration - 0.05), 0, sim.duration - 0.05);
    const f = getSimFrame(sim, lt);
    const gFlinch = f.p1.hitAgo < 0.28 ? (1 - f.p1.hitAgo / 0.28) : 0;
    const gDrop   = (f.p1.dropAgo !== undefined && f.p1.dropAgo < 0.12) ? (1 - f.p1.dropAgo / 0.12) : 0;
    const bDrop   = (f.p2.dropAgo !== undefined && f.p2.dropAgo < 0.12) ? (1 - f.p2.dropAgo / 0.12) : 0;

    const gExpr = f.p1.over ? 'shock' : (gFlinch > 0.1 ? 'flinch' : (f.p1.danger ? 'panic' : 'focus'));
    const g = placeChar('gary', -1.35, 0, 1.4, 0.22, gExpr, t, { lookY: 0.42 });
    g.poseStandingPhone(t, { intensity: f.p1.over ? 0.2 : 1.1, mood: f.p1.over ? 'slump' : 'play', flinch: gFlinch, dropTap: gDrop });
    attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.015, gDrop);

    const bExpr = f.p1.over ? 'hype' : (f.p2.clrAgo < 0.30 ? 'grin' : 'focus');
    const bob = placeChar('bob', 1.35, 0, 1.2, -0.22, bExpr, t, { lookY: f.p1.over ? -0.1 : 0.40 });
    if (f.p1.over) {
      bob.poseCheer(t);
      const koAge = Math.max(0, lt - (sim.winT || 2.8));
      const dropY = lerp(8.5, 0.0, easeOut(clamp(koAge / 0.38)));
      showHouse('cottage', 2.2, dropY, -2.8, 0.90, -0.22, 0, t, Math.max(0, koAge - 0.34));
      if (koAge > 0.30) showSparkleBurst(t, 2.2, 1.2, -2.8, 22, 3.0);
    } else {
      bob.poseStandingPhone(t, { intensity: 1.2, pump: f.p2.clrAgo < 0.25 ? 0.6 : 0, dropTap: bDrop });
      attachPhoneCloseToHands(PHONES.bob, bob, -0.28, 0.015, bDrop);
    }
    showHouse('box', -2.3, 0, -2.4, 0.84, 0.25, gFlinch * 0.12, t);

    smoothGlideCamera(u, [-1.0, 3.15, 11.4], [0.20, 2.95, 10.6], [-0.15, 0.98, 0.8], [0.05, 0.90, 0.8], t);
    overlayJob = () => {
      const a = u > 0.86 ? (1 - (u - 0.86) / 0.14) : 1;
      drawCompact2ScreenOverlay(f, { leftLabel: 'GARY', rightLabel: 'BACON BOB', leftAccent: '#58d5ff', rightAccent: '#f27834', alpha: a });
    };

  } else if (t < s4.start) {
    // --- ACT 3B: STANDING VS CAPTAIN HOOKS (METAL PIRATE HOOK TAPPING!) ---
    SETS.fountain.visible = false;
    skyDomeMesh.material = skyGoldenMat; scene.fog = new THREE.FogExp2('#cbe4f8', 0.0076);
    hemi.intensity = 1.18; sunLight.intensity = 2.04; rimLight.intensity = 1.24;

    const u = clamp((t - SYNC.t_hooks_start) / Math.max(0.1, s4.start - SYNC.t_hooks_start));
    const sim = MATCHES.garyVsHooks, lt = clamp(u * (sim.duration - 0.05), 0, sim.duration - 0.05);
    const f = getSimFrame(sim, lt);
    const gFlinch = f.p1.hitAgo < 0.28 ? (1 - f.p1.hitAgo / 0.28) : 0;

    const g = placeChar('gary', -1.35, 0, 1.4, 0.24, f.p1.over ? 'sad' : (gFlinch > 0.1 ? 'flinch' : 'annoyed'), t, { lookY: 0.42 });
    g.poseStandingPhone(t, { intensity: f.p1.over ? 0.2 : 1.0, mood: f.p1.over ? 'slump' : 'play', flinch: gFlinch });
    attachPhoneCloseToHands(PHONES.gary, g);

    const hk = placeChar('hooks', 1.35, 0, 1.2, -0.24, f.p1.over ? 'laugh' : 'smug', t, { lookY: 0.38 });
    hk.poseHookPhone(t);
    attachPhoneCloseToHands(PHONES.hooks, hk, -0.24, 0.03);
    showHouse('box', -2.3, 0, -2.5, 0.86, 0.22, gFlinch * 0.14, t);

    smoothGlideCamera(u, [1.6, 3.15, 11.4], [-0.20, 2.95, 10.6], [0.2, 1.00, 0.9], [0.0, 0.92, 0.9], t);
    overlayJob = () => {
      const a = u > 0.86 ? (1 - (u - 0.86) / 0.14) : 1;
      drawCompact2ScreenOverlay(f, { leftLabel: 'GARY', rightLabel: 'CAPT. HOOKS', leftAccent: '#58d5ff', rightAccent: '#48b8ff', alpha: a });
    };

  } else if (t < SYNC.t_pearl_start) {
    // --- ACT 4A: FUNNY CHEF CAT SINGLE-PAW TAP -> 3-STORY PLUSH CAT TREE CONDO DROPS! ---
    SETS.fountain.visible = false;
    skyDomeMesh.material = skyDayMat; scene.fog = new THREE.FogExp2('#dcf0fc', 0.0070);
    hemi.intensity = 1.20; sunLight.intensity = 2.06; rimLight.intensity = 1.20;

    const u = clamp((t - s4.start) / Math.max(0.1, SYNC.t_pearl_start - s4.start));
    const sim = MATCHES.catCondoWin, lt = clamp(u * (sim.duration - 0.05), 0, sim.duration - 0.05);
    const f = getSimFrame(sim, lt);

    const cat = CHARS.chefCat; cat.root.visible = true;
    cat.root.position.set(-0.55, 0.0, 2.45); cat.root.rotation.set(0, 0.25, 0);
    cat.setWinFace(f.p2.over);
    const tapCycle = Math.sin(t * 7.8);
    cat.pawFR.rotation.x = f.p2.over ? -0.45 : (tapCycle > 0.15 ? -0.64 * tapCycle : 0.0);
    cat.tail.rotation.z = Math.sin(t * (f.p2.over ? 12 : 5.5)) * 0.36;
    currentActiveChars.push(cat);

    PHONES.cat.visible = true;
    PHONES.cat.position.set(0.55, 0.32, 2.88); PHONES.cat.rotation.set(-0.98, -0.25, 0.10);

    if (f.p2.over) {
      const koAge = Math.max(0, lt - (sim.winT || 2.8));
      const dropY = lerp(9.0, 0.0, easeOut(clamp(koAge / 0.38)));
      showHouse('catCondo', 0.1, dropY, -1.6, 1.18, 0.12, 0, t, Math.max(0, koAge - 0.34));
      if (koAge > 0.30) showSparkleBurst(t, 0.1, 1.5, -1.6, 28, 3.4);
    } else {
      showHouse('box', 0.1, 0, -1.6, 0.90, 0.05);
    }

    smoothGlideCamera(u, [-1.2, 3.05, 9.2], [0.45, 2.85, 8.2], [-0.2, 1.05, 0.8], [0.0, 1.15, 0.4], t);
    overlayJob = () => {
      const a = u > 0.86 ? (1 - (u - 0.86) / 0.14) : 1;
      drawCompact2ScreenOverlay(f, { leftLabel: 'CHEF CAT', rightLabel: 'RIVAL', leftAccent: '#ffd248', rightAccent: '#8e9eb4', alpha: a });
    };

  } else if (t < SYNC.t_tom_start) {
    // --- ACT 4B: STANDING MADAM PEARL WINS -> SUNLIT STORYBOOK VILLA! ---
    SETS.fountain.visible = false;
    skyDomeMesh.material = skyDayMat; scene.fog = new THREE.FogExp2('#dcf0fc', 0.0070);
    hemi.intensity = 1.20; sunLight.intensity = 2.08; rimLight.intensity = 1.20;

    const u = clamp((t - SYNC.t_pearl_start) / Math.max(0.1, SYNC.t_tom_start - SYNC.t_pearl_start));
    const sim = MATCHES.pearlVillaWin, lt = clamp(u * (sim.duration - 0.05), 0, sim.duration - 0.05);
    const f = getSimFrame(sim, lt);

    const prl = placeChar('pearl', 0.0, 0, 2.2, 0.08, f.p2.over ? 'sparkle' : 'focus', t, { lookY: f.p2.over ? -0.1 : 0.38 });
    prl.poseStandingPhone(t, { intensity: 1.15, mood: f.p2.over ? 'flex' : 'play', pump: f.p1.clrAgo < 0.25 ? 0.5 : 0 });
    attachPhoneCloseToHands(PHONES.pearl, prl);

    const koAge = f.p2.over ? Math.max(0, lt - (sim.winT || 2.8)) : 9.0;
    showHouse('cottage', 0.0, 0, -2.5, f.p2.over ? 1.08 : 0.92, -0.06, 0, t, koAge);
    if (f.p2.over) showSparkleBurst(t, 0.0, 1.4, -2.5, 24, 3.4);

    smoothGlideCamera(u, [1.4, 3.05, 9.6], [-0.5, 2.85, 8.6], [0.2, 1.05, 0.2], [0.0, 1.05, 0.2], t);
    overlayJob = () => {
      const a = u > 0.86 ? (1 - (u - 0.86) / 0.14) : 1;
      drawCompact2ScreenOverlay(f, { leftLabel: 'MADAM PEARL', rightLabel: 'RIVAL', leftAccent: '#ff78aa', rightAccent: '#8e9eb4', alpha: a });
    };

  } else if (t < SYNC.t_briggs_m) {
    // --- ACT 4C: STANDING MASTER BAKER TOM -> GRAND BAKERY MANSION! ---
    SETS.fountain.visible = false;
    skyDomeMesh.material = skyGoldenMat; scene.fog = new THREE.FogExp2('#e4e8f8', 0.0070);
    hemi.intensity = 1.20; sunLight.intensity = 2.08; rimLight.intensity = 1.22;

    const u = clamp((t - SYNC.t_tom_start) / Math.max(0.1, SYNC.t_briggs_m - SYNC.t_tom_start));
    const sim = MATCHES.tomMansionWin, lt = clamp(u * (sim.duration - 0.05), 0, sim.duration - 0.05);
    const f = getSimFrame(sim, lt);

    const tm = placeChar('tom', 0.0, 0, 2.4, 0.0, f.p2.over ? 'hype' : 'focus', t, { lookY: f.p2.over ? -0.1 : 0.38 });
    tm.poseStandingPhone(t, { intensity: 1.35, mood: f.p2.over ? 'flex' : 'focused', pump: f.p1.clrAgo < 0.25 ? 0.6 : 0 });
    attachPhoneCloseToHands(PHONES.tom, tm);

    const koAge = f.p2.over ? Math.max(0, lt - (sim.winT || 2.8)) : 9.0;
    showHouse('mansion', 0.0, 0, -2.8, f.p2.over ? 1.04 : 0.88, 0.0, 0, t, koAge);
    if (f.p2.over) showSparkleBurst(t, 0.0, 1.8, -2.8, 30, 4.0);

    smoothGlideCamera(u, [-1.5, 3.25, 11.0], [0.6, 3.05, 9.8], [-0.2, 1.25, 0.0], [0.0, 1.25, 0.0], t);
    overlayJob = () => {
      const a = u > 0.86 ? (1 - (u - 0.86) / 0.14) : 1;
      drawCompact2ScreenOverlay(f, { leftLabel: 'BAKER TOM', rightLabel: 'RIVAL', leftAccent: '#ffd248', rightAccent: '#8e9eb4', alpha: a });
    };

  } else if (t < s5.start) {
    // --- ACT 4D: STANDING RICH BOY BRIGGS -> TOWERING DIAMOND PENTHOUSE! ---
    SETS.fountain.visible = false;
    skyDomeMesh.material = skyGoldenMat; scene.fog = new THREE.FogExp2('#ded6ee', 0.0068);
    hemi.intensity = 1.18; sunLight.intensity = 2.06; rimLight.intensity = 1.28;

    const u = clamp((t - SYNC.t_briggs_m) / Math.max(0.1, s5.start - SYNC.t_briggs_m));
    const sim = MATCHES.briggsPentWin, lt = clamp(u * (sim.duration - 0.05), 0, sim.duration - 0.05);
    const f = getSimFrame(sim, lt);

    const b = placeChar('briggs', 0.0, 0, 2.5, -0.06, f.p2.over ? 'laugh' : 'smug', t, { lookY: f.p2.over ? -0.1 : 0.36 });
    b.poseStandingPhone(t, { intensity: 1.2, mood: 'flex', pump: f.p1.clrAgo < 0.25 ? 0.5 : 0 });
    attachPhoneCloseToHands(PHONES.briggs, b);

    const koAge = f.p2.over ? Math.max(0, lt - (sim.winT || 2.8)) : 9.0;
    showHouse('penthouse', 0.0, 0, -3.2, f.p2.over ? 1.05 : 0.90, 0.0, 0, t, koAge);
    if (f.p2.over) showSparkleBurst(t, 0.0, 2.4, -3.2, 34, 4.4);

    smoothGlideCamera(u, [1.5, 3.35, 11.8], [-0.5, 3.35, 10.6], [0.2, 1.55, -0.2], [0.0, 1.65, -0.2], t);
    overlayJob = () => {
      const a = u > 0.86 ? (1 - (u - 0.86) / 0.14) : 1;
      drawCompact2ScreenOverlay(f, { leftLabel: 'BRIGGS', rightLabel: 'RIVAL', leftAccent: '#d062ff', rightAccent: '#8e9eb4', alpha: a });
    };

  } else if (t < s6.start) {
    // --- ACT 5: BRIGGS MOCKING GARY'S TAPE BOX & BETTING DIAMOND PENTHOUSE + TAPE DETAIL! ---
    SETS.fountain.visible = false;
    skyDomeMesh.material = skyGoldenMat; scene.fog = new THREE.FogExp2('#ded6ea', 0.0070);
    hemi.intensity = 1.18; sunLight.intensity = 2.06; rimLight.intensity = 1.26;

    const u = clamp((t - s5.start) / Math.max(0.1, s6.start - s5.start));
    const isTapeDetail = t >= SYNC.t_tape_clue;

    const g = placeChar('gary', -1.85, 0, 1.85, 0.34, isTapeDetail ? 'shock' : (u < 0.52 ? 'sad' : 'annoyed'), t, {
      lookX: isTapeDetail ? 0.1 : 0.45, lookY: isTapeDetail ? 0.48 : 0.0, talk: !isTapeDetail ? activeTalkingNow : 0,
    });
    g.poseStandingPhone(t, { intensity: 0.4, mood: 'play' });
    attachPhoneCloseToHands(PHONES.gary, g);

    stickyTapeMesh.visible = true;
    stickyTapeMesh.position.copy(PHONES.gary.position).add(new THREE.Vector3(0.0, 0.04, 0.08));
    stickyTapeMesh.quaternion.copy(PHONES.gary.quaternion);
    stickyTapeMesh.rotateZ(0.24);

    const b = placeChar('briggs', 1.85, 0, 1.85, -0.34, u < 0.48 ? 'laugh' : 'smug', t, {
      lookX: -0.45, talk: u < 0.72 ? activeTalkingNow : 0,
    });
    if (u < 0.48) b.poseMockLaugh(t);
    else { b.poseStandingPhone(t, { intensity: 0.8, mood: 'flex' }); attachPhoneCloseToHands(PHONES.briggs, b); }

    const cat = CHARS.chefCat; cat.root.visible = true;
    cat.root.position.set(-0.25, 0.0, 2.75); cat.root.rotation.set(0, -0.68, 0);
    cat.setWinFace(false);
    cat.pawFR.rotation.x = isTapeDetail ? -0.58 : 0.0;
    cat.tail.rotation.z = Math.sin(t * 9) * 0.34;
    currentActiveChars.push(cat);

    showHouse('box', -2.9, 0, -2.2, 0.95, 0.25);
    showHouse('penthouse', 3.0, 0, -3.2, 0.96, -0.22, 0, t);

    if (isTapeDetail) {
      const ut = clamp((t - SYNC.t_tape_clue) / Math.max(0.1, s6.start - SYNC.t_tape_clue));
      smoothGlideCamera(ut, [-0.5, 2.55, 8.6], [-1.15, 2.22, 7.2], [-0.95, 1.72, 2.1], [-1.30, 1.76, 2.0], t);
    } else {
      const ub = clamp((t - s5.start) / Math.max(0.1, SYNC.t_tape_clue - s5.start));
      smoothGlideCamera(ub, [0.9, 3.2, 12.2], [-0.2, 3.05, 11.2], [0.0, 1.95, 0.4], [0.0, 1.88, 0.4], t);
    }

  } else if (isSplitHighlight) {
    // --- ACT 6: INTERACTIVE 60 FPS 3D-TO-2D BLOCKSPIN SKY CASTLE SHOWDOWN! ---
    SETS.fountain.visible = false; SETS.neighborhood.visible = false;
    skyDomeMesh.material = skyArenaMat; scene.fog = new THREE.FogExp2('#6a74a8', 0.0054);
    hemi.intensity = 1.24; sunLight.intensity = 2.10; rimLight.intensity = 1.36;

    const tf = getTourneyFrame(t);
    const inDrop = t >= drop.start && t < drop.end;
    const isP2 = t >= drop.end;
    const isSneezeWindup = !inDrop && !isP2 && t > drop.start - 1.55;
    const isSlomo = tf.speed < 0.95;

    const gFlinch = tf.p1.hitAgo < 0.30 ? (1 - tf.p1.hitAgo / 0.30) : 0;
    const bFlinch = tf.p2.hitAgo < 0.30 ? (1 - tf.p2.hitAgo / 0.30) : 0;
    const gPump   = tf.p1.clrAgo < 0.28 ? (1 - tf.p1.clrAgo / 0.28) : 0;
    const bPump   = tf.p2.clrAgo < 0.28 ? (1 - tf.p2.clrAgo / 0.28) : 0;
    const gDrop   = (tf.p1.dropAgo !== undefined && tf.p1.dropAgo < 0.12) ? (1 - tf.p1.dropAgo / 0.12) : 0;
    const bDrop   = (tf.p2.dropAgo !== undefined && tf.p2.dropAgo < 0.12) ? (1 - tf.p2.dropAgo / 0.12) : 0;

    let gExpr = 'focus';
    if (tf.p2.over) gExpr = 'hype';
    else if (inDrop) gExpr = 'locked_in';
    else if (isSneezeWindup) gExpr = 'sparkle';
    else if (gFlinch > 0.15) gExpr = 'flinch';
    else if (isP2) gExpr = gPump > 0.2 || isSlomo ? 'locked_in' : 'focus';
    else if (tf.p1.danger) gExpr = 'panic';
    else gExpr = 'annoyed';

    let bExpr = 'smug';
    if (tf.p2.over) bExpr = 'horror';
    else if (bFlinch > 0.15) bExpr = 'flinch';
    else if (tf.p2.danger || tf.p2.inc >= 4) bExpr = 'panic';
    else if (isP2 && t > drop.end + 2.8) bExpr = 'shock';
    else if (!isP2 && t < s6.start + 3.2) bExpr = 'laugh';

    const g = placeChar('gary', -3.05, 0, 0.8, 0.20, gExpr, t, { lookY: inDrop ? -0.05 : 0.36, lookX: bPump > 0.2 ? 0.35 : 0 });
    if (tf.p2.over) g.poseCheer(t);
    else {
      g.poseStandingPhone(t, { intensity: isP2 ? 1.85 : 1.05, mood: isP2 ? 'focused' : 'play', flinch: gFlinch, pump: gPump, dropTap: gDrop });
      attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.015, gDrop + gPump);
    }

    if (!isP2 && !inDrop && !tf.p2.over) {
      const peelU = isSneezeWindup ? easeOut(clamp((t - (drop.start - 1.55)) / 0.85)) : 0;
      stickyTapeMesh.visible = peelU < 0.96;
      stickyTapeMesh.position.copy(PHONES.gary.position).add(new THREE.Vector3(peelU * 0.9, 0.04 + peelU * 0.65, 0.08));
      stickyTapeMesh.quaternion.copy(PHONES.gary.quaternion);
      stickyTapeMesh.rotateZ(0.24 + peelU * 1.4);
    }

    const b = placeChar('briggs', 3.05, 0, 0.8, -0.20, bExpr, t, { lookY: tf.p2.over ? -0.1 : 0.36, lookX: gPump > 0.2 ? -0.35 : 0 });
    b.poseStandingPhone(t, { intensity: tf.p2.over ? 0.15 : 1.25, mood: tf.p2.over ? 'slump' : 'play', flinch: bFlinch, pump: bPump, dropTap: bDrop });
    attachPhoneCloseToHands(PHONES.briggs, b, -0.28, 0.015, bDrop + bPump);

    // Chef Cat hops excitedly beside Gary, peels the tape & lets out a giant sneeze right before the drop!
    const cat = CHARS.chefCat; cat.root.visible = true;
    const catHop = isSneezeWindup ? Math.abs(Math.sin((t - (drop.start - 1.55)) * 7.0)) * 0.95 : (tf.p2.over ? Math.abs(Math.sin(t * 8.5)) * 0.35 : 0);
    cat.root.position.set(-1.15, catHop, -0.25);
    cat.root.rotation.set(isSneezeWindup && t > drop.start - 0.55 ? 0.24 : 0, isSneezeWindup ? -0.45 : 0.14, 0);
    cat.setWinFace(isP2 || tf.p2.over);
    cat.pawFR.rotation.x = isSneezeWindup ? -0.78 : 0;
    cat.tail.rotation.z = Math.sin(t * 11) * 0.38;
    currentActiveChars.push(cat);

    if (isSneezeWindup && t > drop.start - 0.52) {
      sneezePuffGroup.visible = true;
      const su = clamp((t - (drop.start - 0.52)) / 0.48);
      sneezePuffGroup.position.set(-1.35 - su * 0.65, 1.35 + su * 0.2, 0.35 + su * 0.55);
      sneezePuffGroup.scale.setScalar(0.6 + su * 1.15);
    }

    // LIVE INTERACTIVE HOUSE UPGRADES + GOLDEN SKY-DROP LIGHT PILLAR + SHRINKING PENTHOUSE!
    const marks = MATCHES.skyCastleFinal.slomoMarks || [];
    const tM1 = marks[0] ? marks[0].simT : 10.0;
    const tM2 = marks[1] ? marks[1].simT : 14.2;
    let garyHouseKey = 'box', garyHouseScale = 0.85, garyUpAge = 9.0;
    if (isP2 && tf.simT >= tM2) {
      garyHouseKey = 'castle'; garyHouseScale = 0.70; garyUpAge = tf.simT - tM2;
    } else if (isP2 && tf.simT >= tM1 + 2.0) {
      garyHouseKey = 'mansion'; garyHouseScale = 0.82; garyUpAge = tf.simT - (tM1 + 2.0);
    } else if (isP2 && tf.simT >= tM1) {
      garyHouseKey = 'cottage'; garyHouseScale = 0.90; garyUpAge = tf.simT - tM1;
    }
    showHouse(garyHouseKey, -3.25, 0, -4.6, garyHouseScale * 1.06, 0.16, gFlinch * 0.16, t, garyUpAge);
    if (garyUpAge < 0.75) {
      upgradeBeamMesh.visible = true;
      upgradeBeamMesh.position.set(-3.25, 10.5, -4.6);
      upgradeBeamMesh.material.opacity = (1 - garyUpAge / 0.75) * 0.38;
      showSparkleBurst(t, -3.25, 1.5, -4.6, 28, 3.4);
    }

    const sentProg = clamp((tf.p1.sent || 0) / 14.0);
    const briggsScale = lerp(0.84, 0.38, sentProg);
    showHouse('penthouse', 3.25, 0, -4.6, briggsScale, -0.16, bFlinch * 0.25, t);

    // REAL 3D TETROMINO PROJECTILES LAUNCHING FROM ATTACKER'S PHONE ACROSS THE 3D ARENA!
    let tIdx = 0;
    for (const bolt of (tf.bolts || [])) {
      const bu = clamp((tf.simT - bolt.t0) / Math.max(0.05, bolt.dur));
      const xStart = bolt.from === 1 ? -2.75 : 2.75;
      const xEnd   = bolt.to === 1 ? -3.20 : 3.20;
      const zEnd   = -2.2;
      for (let k = 0; k < Math.min(2, bolt.count || 1); k++) {
        if (tIdx >= tetrominoProjectiles.length) break;
        const m = tetrominoProjectiles[tIdx++];
        const lu = clamp(bu - k * 0.08);
        m.visible = lu > 0.01 && lu < 0.99;
        m.position.set(lerp(xStart, xEnd, lu), 1.9 + Math.sin(lu * Math.PI) * (2.05 + k * 0.42), lerp(0.9, zEnd, lu));
        m.rotation.set(t * 5.5 + k, t * 6.8, t * 4.2);
      }
    }

    if (inDrop) {
      camera.position.set(-2.95, 2.38, 5.4); lastFocusPt.set(-3.0, 2.28, 0.8);
    } else if (isSlomo && tf.focusSide === 1) {
      camera.position.set(-0.95, 2.85, 10.6); lastFocusPt.set(-1.15, 2.25, -1.2);
    } else {
      camera.position.set(Math.sin(t * 0.72) * 0.32, 3.05, 11.8); lastFocusPt.set(0.0, 2.08, -0.4);
    }
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      if (inDrop) {
        ctx.save(); ctx.fillStyle = 'rgba(255,224,108,0.12)'; ctx.fillRect(0, 0, W, TOP_H); ctx.restore();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(0, TOP_H, W, 1);

      if (isSlomo) drawSpeedLines(t, '#ffd858', 0.24, TOP_H, H - TOP_H);

      const zoom = isSlomo ? lerp(1.0, 1.055, (1.0 - tf.speed) / 0.78) : 1.0;
      const shMag = tf.flash ? 10 : (isSlomo ? 3 : 0);
      const sx = shMag * Math.sin(t * 95), sy = shMag * Math.cos(t * 112);

      ctx.save();
      ctx.beginPath(); ctx.rect(0, TOP_H + 16, W, H - TOP_H - 16); ctx.clip();
      ctx.translate(W / 2 + sx, TOP_H + 465 + sy); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -(TOP_H + 465));

      const bY = TOP_H + 48, cell = 38;
      const leftInfo = drawBlockSpinBoard(ctx, tf.p1, tf.simT, {
        x: 24, y: bY, cellSize: cell, accent: '#ffd858', label: 'GARY',
        showNext: true, showGarbage: true, isSlowMoFocus: isSlomo && tf.focusSide === 1,
        shakeX: gFlinch * Math.sin(t * 90) * 8,
      });
      const rightInfo = drawBlockSpinBoard(ctx, tf.p2, tf.simT, {
        x: 556, y: bY, cellSize: cell, accent: '#d062ff', label: 'BRIGGS',
        showNext: true, showGarbage: true, isSlowMoFocus: isSlomo && tf.focusSide === 2,
        shakeX: bFlinch * Math.sin(t * 90) * 8,
      });

      for (const bolt of tf.bolts) {
        const u = clamp((tf.simT - bolt.t0) / Math.max(0.05, bolt.dur));
        const x0 = bolt.from === 1 ? leftInfo.wellCenterX : rightInfo.wellCenterX;
        const x1 = bolt.to === 1 ? leftInfo.wellCenterX : rightInfo.wellCenterX;
        const y0 = leftInfo.wellCenterY - 40;
        const bx = lerp(x0, x1, u), by = y0 - Math.sin(u * Math.PI) * 140;
        ctx.save(); ctx.strokeStyle = bolt.color; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(lerp(x0, x1, Math.max(0, u - 0.16)), y0 - Math.sin(Math.max(0, u - 0.16) * Math.PI) * 140);
        ctx.lineTo(bx, by); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      const goWord = SYNC.t_go_word || (s6.start + 0.65);
      if (t >= s6.start && t < goWord + 0.42) {
        const span = Math.max(0.35, goWord - s6.start), dtG = t - s6.start;
        const txt = dtG < span * 0.34 ? '3' : (dtG < span * 0.68 ? '2' : (dtG < span ? '1' : 'GO!'));
        ctx.save(); ctx.translate(W / 2, TOP_H + 455); ctx.font = 'italic 900 156px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeStyle = 'rgba(8,12,22,0.92)'; ctx.lineWidth = 19;
        ctx.strokeText(txt, 0, 0); ctx.fillStyle = txt === 'GO!' ? '#58f09c' : '#ffd248'; ctx.fillText(txt, 0, 0);
        ctx.restore();
      }

      if (tf.flash === 1) {
        ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.32)'; ctx.fillRect(0, 0, W, H);
        drawSpeedLines(t, '#000000', 0.50, TOP_H, H - TOP_H); ctx.restore();
      }
    };

  } else {
    // --- ACT 7: GIANT ROYAL SKY CASTLE REVEAL + BRIGGS PRIVATE RAINCLOUD BOX FINALE! ---
    SETS.fountain.visible = false;
    skyDomeMesh.material = skyDayMat; scene.fog = new THREE.FogExp2('#d8eefc', 0.0054);
    hemi.intensity = 1.24; sunLight.intensity = 2.12; rimLight.intensity = 1.28;

    const rainCut = SYNC.t_briggs_rain;
    if (t < rainCut) {
      const v0 = s8.start + 1.15;
      const u = clamp((t - v0) / Math.max(0.1, rainCut - v0));
      const g = placeChar('gary', -0.65, 0, 2.35, 0.08, 'hype', t, { talk: activeTalkingNow }); g.poseCheer(t);
      const cat = CHARS.chefCat; cat.root.visible = true;
      cat.root.position.set(1.25, Math.abs(Math.sin(t * 8.4)) * 0.28, 2.45); cat.root.rotation.set(0, -0.28, 0);
      cat.setWinFace(true); cat.tail.rotation.z = Math.sin(t * 14) * 0.42;
      currentActiveChars.push(cat);
      const tm = placeChar('tom', -3.0, 0, 1.0, 0.34, 'grin', t); tm.poseCheer(t);
      const pr = placeChar('pearl', 3.0, 0, 0.9, -0.34, 'sparkle', t); pr.poseCheer(t);

      const floatY = 0.45 + Math.sin(t * 2.2) * 0.18;
      showHouse('castle', 0.0, floatY, -4.6, 1.06, 0.0, 0, t, t - v0);
      showSparkleBurst(t, 0.0, 2.2, -4.2, 42, 5.2);

      smoothGlideCamera(u, [-0.6, 3.6, 13.8], [0.5, 3.8, 12.2], [0.0, 3.1, -1.8], [0.0, 3.2, -1.8], t);
    } else {
      const uR = clamp((t - rainCut) / Math.max(0.1, DUR - rainCut));

      const b = placeChar('briggs', -0.95, 0, 2.15, 0.12, 'horror', t, { lookY: -0.25 });
      b.poseRainShiver(t);
      showHouse('box', 1.25, 0, 1.35, 1.04, -0.26);

      const cldY = 3.62 + Math.sin(t * 3.4) * 0.07;
      showHouse('raincloud', -0.95, cldY, 2.15, 1.16, Math.sin(t * 1.2) * 0.12);
      for (let i = 0; i < rainDrops.length; i++) {
        const d = rainDrops[i], du = d.userData;
        d.visible = true;
        const prog = (t * 2.4 + du.ph) % 1.0;
        d.position.set(-0.95 + du.ox * 0.85, lerp(cldY - 0.1, 0.18, prog), 2.15 + du.oz * 0.85);
      }

      showHouse('castle', 3.4, 2.1 + Math.sin(t * 2.0) * 0.16, -9.8, 0.86, -0.24);
      const g = placeChar('gary', -3.6, 0, -2.5, 0.32, 'hype', t); g.poseCheer(t);

      smoothGlideCamera(uR, [0.45, 3.25, 11.4], [-0.20, 3.05, 10.4], [-0.15, 2.35, 1.6], [-0.25, 2.30, 1.7], t);
    }
  }

  return { isSplitHighlight, overlayJob };
}

// =============================================================================
// FRAME RENDER + 27-PANEL GATE 2 QA + AUTOMATED HAND-TO-PHONE GAP VERIFICATION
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
      if (d < 1.65) return { clear: false, reason: `OVERLAP(${a.name}+${b.name} d=${d.toFixed(2)})` };
    }
  }
  const dir = new THREE.Vector3().subVectors(lastFocusPt, camera.position);
  const targetDist = dir.length(); dir.normalize();
  const rc = new THREE.Raycaster(camera.position, dir, 0.25, Math.max(0.5, targetDist - 1.35));
  rc.camera = camera;
  const hits = rc.intersectObjects(scene.children, true);
  for (const h of hits) {
    if (!isWorldVisible(h.object)) continue;
    const nm = h.object.name || '';
    if (/ShadowDisc|Floor_|SkyDome|VFX_|Sunbeam_|Water_/i.test(nm)) continue;
    let p = h.object, isSubj = false;
    while (p) { if (/^Char_|^PurrfectPhone_|^House_|^Prop_|TownProp_|Town_Neighborhood/i.test(p.name || '')) { isSubj = true; break; } p = p.parent; }
    if (isSubj) continue;
    return { clear: false, hit: nm || 'Prop', dist: +h.distance.toFixed(2), targetDist: +targetDist.toFixed(2) };
  }
  return { clear: true, targetDist: +targetDist.toFixed(2) };
};

window.renderFrameJpg = (t, q = 0.90) => { renderFrame(t); return outCanvas.toDataURL('image/jpeg', q).split(',')[1]; };

window.renderDetailShot = (mode) => {
  hideAll(); SETS.fountain.visible = false; SETS.neighborhood.visible = false;
  skyDomeMesh.material = skyDayMat; scene.fog = null;
  hemi.intensity = 1.24; sunLight.intensity = 2.08; rimLight.intensity = 1.28;
  camera.fov = 44; camera.aspect = W / H; camera.updateProjectionMatrix();

  let gapCheck = null;
  const map = {
    hand_phone_closeup: () => {
      const g = placeChar('gary', 0, 0, 0, 0.42, 'locked_in', 1.2, { lookY: 0.35 });
      g.poseStandingPhone(1.2, { intensity: 1.2, mood: 'focused' });
      gapCheck = attachPhoneCloseToHands(PHONES.gary, g);
      camera.position.set(1.65, 2.25, 3.65); lastFocusPt.set(0.15, 1.92, 0.38);
    },
    animated_faces_trio: () => {
      placeChar('gary',   -1.75, 0, 0,  0.10, 'sparkle', 0.8).resetPose(0.8);
      placeChar('briggs',  0.00, 0, 0,  0.00, 'horror',  1.4).resetPose(1.4);
      placeChar('pearl',   1.75, 0, 0, -0.10, 'laugh',   2.1).resetPose(2.1);
      camera.position.set(0, 2.55, 11.4); lastFocusPt.set(0, 2.15, 0);
    },
    v7_box: () => {
      showHouse('box', 0, 0, 0, 1.15, -0.25);
      camera.position.set(0.8, 2.2, 6.2); lastFocusPt.set(0, 1.0, 0);
    },
    v7_cottage: () => {
      showHouse('cottage', 0, 0, 0, 1.0, -0.22);
      camera.position.set(1.2, 3.0, 8.8); lastFocusPt.set(0, 1.85, 0);
    },
    v7_cat_condo: () => {
      showHouse('catCondo', 0, 0, 0, 1.05, -0.20);
      const cat = CHARS.chefCat; cat.root.visible = true; cat.root.position.set(-1.9, 0, 1.6); cat.root.rotation.set(0, 0.4, 0); cat.setWinFace(true);
      camera.position.set(0.4, 3.1, 9.2); lastFocusPt.set(-0.2, 2.0, 0.2);
    },
    v7_mansion: () => {
      showHouse('mansion', 0, 0, 0, 0.92, -0.20);
      camera.position.set(1.4, 3.8, 11.2); lastFocusPt.set(0, 2.4, 0);
    },
    v7_penthouse: () => {
      showHouse('penthouse', 0, 0, 0, 0.90, -0.22, 0, 1.0);
      camera.position.set(1.6, 4.6, 13.8); lastFocusPt.set(0, 3.8, 0);
    },
    v7_sky_castle: () => {
      showHouse('castle', 0, 0.2, 0, 0.88, -0.18);
      showSparkleBurst(1.2, 0, 2.0, 0, 32, 4.2);
      camera.position.set(1.6, 5.4, 16.5); lastFocusPt.set(0, 4.6, 0);
    },
    briggs_raincloud: () => {
      const b = placeChar('briggs', -0.7, 0, 0.8, 0.14, 'horror', 2.2); b.poseRainShiver(2.2);
      showHouse('box', 1.3, 0, 0.2, 0.95, -0.28);
      showHouse('raincloud', -0.7, 3.60, 0.8, 1.14, 0.05);
      for (let i = 0; i < rainDrops.length; i++) {
        const d = rainDrops[i], du = d.userData; d.visible = true;
        d.position.set(-0.7 + du.ox * 0.8, lerp(3.4, 0.35, i / rainDrops.length), 0.8 + du.oz * 0.8);
      }
      camera.position.set(0.2, 2.85, 8.8); lastFocusPt.set(0.0, 2.35, 0.5);
    },
  };
  if (map[mode]) map[mode]();
  camera.lookAt(lastFocusPt);
  if (gapCheck !== null && gapCheck > 0.05) {
    return { clear: false, reason: `HAND_PHONE_GAP(${gapCheck.toFixed(3)}m > 0.05)` };
  }
  return { clear: true, handGap: gapCheck !== null ? +gapCheck.toFixed(4) : undefined };
};

window.renderDetailJpg = (mode, q = 0.92) => {
  window.renderDetailShot(mode);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, GW, GH); renderer.clear();
  renderer.render(scene, camera); ctx.drawImage(glCanvas, 0, 0, GW, GH, 0, 0, W, H);
  return outCanvas.toDataURL('image/jpeg', q).split(',')[1];
};

window.getGate2Picks = () => {
  const s1 = SEG.s01_town_drone, s2 = SEG.s02_gary_box, s3 = SEG.s03_early_losses;
  const s4 = SEG.s04_cat_and_town, s5 = SEG.s05_briggs_bet, s6 = SEG.s06_final_phase1;
  const drop = SEG.drop_reveal, s7 = SEG.s07_castle_comeback, s8 = SEG.s08_raincloud_ending;
  const sw = SYNC.slomo_windows || [];
  return {
    montage: [
      ['Town Drone Vista',      s1.start + 1.2],
      ['Drone Swoop To Gary',   lerp(s1.start, s2.start, 0.84)],
      ['Cardboard Box Flop',    lerp(s2.start, s3.start, 0.65)],
      ['Bacon Bob Cottage Win', lerp(s3.start, SYNC.t_hooks_start, 0.74)],
      ['Capt Hooks Pier Win',   lerp(SYNC.t_hooks_start, s4.start, 0.72)],
      ['Chef Cat Condo Drop',   lerp(s4.start, SYNC.t_pearl_start, 0.78)],
      ['Madam Pearl Villa',     lerp(SYNC.t_pearl_start, SYNC.t_tom_start, 0.74)],
      ['Baker Tom Mansion',     lerp(SYNC.t_tom_start, SYNC.t_briggs_m, 0.74)],
      ['Briggs Penthouse',      lerp(SYNC.t_briggs_m, s5.start, 0.74)],
    ],
    tournament: [
      ['Briggs Box Bet',        s5.start + 3.2],
      ['Sticky Tape Notice',    lerp(SYNC.t_tape_clue, s6.start, 0.65)],
      ['Countdown Start',       SYNC.t_go_word + 0.08],
      ['Interactive Hit',       s6.start + 4.4],
      ['Chef Cat Sneeze',       drop.start - 0.30],
      ['Focus Glint',           drop.start + 0.25],
      ['Cottage Upgrade',       sw[0] ? sw[0][1] : s7.start + 4.5],
      ['Castle Upgrade',        sw[1] ? sw[1][1] : s7.start + 9.2],
      ['Briggs Raincloud End',  SYNC.t_briggs_rain + 1.8],
    ],
    details: [
      ['Tight Hand Phone Grip', 0, 'hand_phone_closeup'],
      ['Live Animated Faces',   0, 'animated_faces_trio'],
      ['Cardboard Box v7',      0, 'v7_box'],
      ['Cozy Cottage v7',       0, 'v7_cottage'],
      ['Cat Tree Condo v7',     0, 'v7_cat_condo'],
      ['Bakery Mansion v7',     0, 'v7_mansion'],
      ['Briggs Penthouse v7',   0, 'v7_penthouse'],
      ['Royal Sky Castle v7',   0, 'v7_sky_castle'],
      ['Briggs Raincloud Rig',  0, 'briggs_raincloud'],
    ],
  };
};

// =============================================================================
// ASYNC INIT
// =============================================================================

async function init() {
  try {
    const phoneKeys = ['gary', 'briggs', 'hooks', 'tom', 'pearl', 'bob', 'cat'];
    for (const k of phoneKeys) PHONE_TEX[k] = makePhoneBackTex(k);
    const gltfLoader = new GLTFLoader();
    const loadGlb = (url) => new Promise((res, rej) => gltfLoader.load(
      url, (g) => res(g.scene), undefined, (e) => rej(new Error(`GLB load failed (${url}): ${e && e.message ? e.message : e}`)),
    ));

    const [voResp, simResp] = await Promise.all([
      fetch('/projects/blockspin-house/assets/audio/vo-words.json').then((r) => { if (!r.ok) throw new Error('404 vo-words.json'); return r.json(); }),
      fetch('/projects/blockspin-house/assets/sim/matches-timeline.json').then((r) => { if (!r.ok) throw new Error('404 matches-timeline.json'); return r.json(); }),
    ]);

    VO_WORDS = voResp.words || [];
    CAP_CHUNKS = buildCaptionChunks(VO_WORDS, 3, 20);
    DUR = Number(voResp.duration || 91.1);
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

    const t_hook_boom   = findWordT('boom',    's01_town_drone',      SEG.s01_town_drone.start + 6.8);
    const t_hooks_start = findWordT('captain', 's03_early_losses',    SEG.s03_early_losses.start + 3.8) - 0.25;
    const t_pearl_start = findWordT('madam',   's04_cat_and_town',    SEG.s04_cat_and_town.start + 5.8) - 0.16;
    const t_tom_start   = findWordT('master',  's04_cat_and_town',    t_pearl_start + 3.2) - 0.16;
    const t_briggs_m    = findWordT('rich',    's04_cat_and_town',    t_tom_start + 3.2) - 0.16;
    const t_tape_clue   = findWordT('wait',    's05_briggs_bet',      SEG.s05_briggs_bet.start + 9.8) - 0.10;
    const t_go_word     = findWordT('go',      's06_final_phase1',    SEG.s06_final_phase1.start + 0.65, true);
    const t_slomo1_word = findWordT('three',   's07_castle_comeback', SEG.s07_castle_comeback.start + 2.8, true);
    const t_slomo2_word = findWordT('four',    's07_castle_comeback', SEG.s07_castle_comeback.start + 8.0);
    const t_ko_word     = findWordT('knocked', 's08_raincloud_ending', SEG.s08_raincloud_ending.start + 0.55);
    const t_briggs_rain = findWordT('cocky',   's08_raincloud_ending', SEG.s08_raincloud_ending.start + 5.0) - 0.12;

    const sf = MATCHES.skyCastleFinal, marks = sf.slomoMarks || [];
    const p1_anchors = [[0.0, t_go_word], [sf.switchMatchVt, SEG.drop_reveal.start]];
    const p2_anchors = marks.length >= 3
      ? [[sf.switchMatchVt, SEG.drop_reveal.end], [marks[0].matchVt, t_slomo1_word + 0.06], [marks[1].matchVt, t_slomo2_word + 0.08], [marks[2].matchVt, t_ko_word + 0.04]]
      : [[sf.switchMatchVt, SEG.drop_reveal.end], [sf.koMatchVt, t_ko_word + 0.05]];
    const slomo_windows = [
      [t_slomo1_word - 0.45, t_slomo1_word + 0.06, t_slomo1_word + 0.55],
      [t_slomo2_word - 0.45, t_slomo2_word + 0.08, t_slomo2_word + 0.55],
      [t_ko_word - 0.45,     t_ko_word + 0.04,     t_ko_word + 0.58],
    ];
    SYNC = {
      t_hook_boom, t_hooks_start, t_pearl_start, t_tom_start, t_briggs_m, t_tape_clue, t_go_word, t_briggs_rain,
      p1_anchors, p2_anchors, t_drop_start: SEG.drop_reveal.start, t_drop_end: SEG.drop_reveal.end, slomo_windows,
    };

    const MC = '/projects/blockspin-buffet/assets/models';
    const MH = '/projects/blockspin-house/assets/models';
    const [
      garyGlb, briggsGlb, hooksGlb, tomGlb, pearlGlb, bobGlb, catGlb,
      boxGlb, cottageGlb, catCondoGlb, mansionGlb, penthouseGlb, castleGlb, raincloudGlb,
    ] = await Promise.all([
      loadGlb('/assets/characters/king_gary_v4.glb'),
      loadGlb(`${MC}/briggs_critic_v6.glb`),
      loadGlb(`${MC}/captain_hooks_v6.glb`),
      loadGlb(`${MC}/baker_tom_v6.glb`),
      loadGlb(`${MC}/madam_pearl_v6.glb`),
      loadGlb(`${MC}/bacon_bob_v6.glb`),
      loadGlb(`${MC}/chef_cat_v1.glb`),
      loadGlb(`${MH}/cardboard_box_house_v7.glb`),
      loadGlb(`${MH}/cozy_cottage_v7.glb`),
      loadGlb(`${MH}/cat_tree_condo_v7.glb`),
      loadGlb(`${MH}/bakery_mansion_v7.glb`),
      loadGlb(`${MH}/briggs_penthouse_v7.glb`),
      loadGlb(`${MH}/royal_sky_castle_v7.glb`),
      loadGlb(`${MH}/tiny_raincloud_v7.glb`),
    ]);

    makeTownWorld({
      cottage: cottageGlb, catCondo: catCondoGlb, mansion: mansionGlb, penthouse: penthouseGlb,
    });

    HOUSES.box       = wrapHouseGLB(boxGlb,       'CardboardBox');
    HOUSES.cottage   = wrapHouseGLB(cottageGlb,   'CozyCottage');
    HOUSES.catCondo  = wrapHouseGLB(catCondoGlb,  'CatTreeCondo');
    HOUSES.mansion   = wrapHouseGLB(mansionGlb,   'BakeryMansion');
    HOUSES.penthouse = wrapHouseGLB(penthouseGlb, 'BriggsPenthouse');
    HOUSES.castle    = wrapHouseGLB(castleGlb,    'RoyalSkyCastle');
    HOUSES.raincloud = wrapHouseGLB(raincloudGlb, 'TinyRaincloud');

    CHARS.gary    = wrapStandingRig(garyGlb,   'Gary',         'gary',   { skinHex: '#f4d0ae', scale: 0.67, hidePatterns: [/Crown/i], phaseOffset: 0.0 });
    CHARS.briggs  = wrapStandingRig(briggsGlb, 'Briggs',       'briggs', { skinHex: '#efc7a4', scale: 0.69, phaseOffset: 0.9 });
    CHARS.hooks   = wrapStandingRig(hooksGlb,  'CaptainHooks', 'hooks',  { skinHex: '#e6be9c', scale: 0.68, phaseOffset: 1.7 });
    CHARS.tom     = wrapStandingRig(tomGlb,    'BakerTom',     'tom',    { skinHex: '#f0c8a4', scale: 0.68, phaseOffset: 2.3 });
    CHARS.pearl   = wrapStandingRig(pearlGlb,  'MadamPearl',   'pearl',  { skinHex: '#f5d4bc', scale: 0.67, phaseOffset: 3.1 });
    CHARS.bob     = wrapStandingRig(bobGlb,    'BaconBob',     'bob',    { skinHex: '#f0c8a2', scale: 0.68, phaseOffset: 4.0 });
    CHARS.chefCat = wrapChefCat3D(catGlb);
    for (const k of Object.keys(CHARS)) scene.add(CHARS[k].root);

    PHONES.gary   = buildPurrfectPhone3D('gary',   '#ffd858', 0.92);
    PHONES.briggs = buildPurrfectPhone3D('briggs', '#d062ff', 0.94);
    PHONES.hooks  = buildPurrfectPhone3D('hooks',  '#48b8ff', 0.92);
    PHONES.tom    = buildPurrfectPhone3D('tom',    '#ffd248', 0.94);
    PHONES.pearl  = buildPurrfectPhone3D('pearl',  '#ff78aa', 0.92);
    PHONES.bob    = buildPurrfectPhone3D('bob',    '#f27834', 0.92);
    PHONES.cat    = buildPurrfectPhone3D('cat',    '#ffd248', 1.24);
    for (const k of Object.keys(PHONES)) { PHONES[k].visible = false; scene.add(PHONES[k]); }

    renderFrame(0.5);
    window.SCENE_READY = true;
  } catch (err) {
    console.error(err);
    window.SCENE_ERROR = String(err && err.stack ? err.stack : err);
  }
}

init();
