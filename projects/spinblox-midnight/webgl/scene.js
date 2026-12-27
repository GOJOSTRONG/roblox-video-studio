// =============================================================================
// IN THIS TOWN: EVERY NIGHT YOU PLAY SPIN BLOX TO SURVIVE! (Episode 4 — 60 FPS HORROR v8.2)
// =============================================================================
// Retention & Atmospheric Horror Highlights:
//   - 4-Clip Cold-Open Retention Montage (0.00s–3.4s): 4 rapid shutter-flash teaser clips
//     of the scariest non-spoiler scenes right at frame 0!
//   - Deserted Massive-Building Midnight Town: Tall 3-story Gothic townhouses, 2.1x Bakery
//     Building, 2.2x Penthouse Tower, 26m 12:00 Clocktower & ZERO people outside after dark!
//   - 4 Handcrafted 3D Locked Bedroom Interiors (Gary, Briggs, Pearl, Tom): wooden floors,
//     bolted doors, beds, flickering bedside lamps, parted curtains & real open window frames!
//   - Pitch-Black Razor-Thin Grin Monster (midnight_grin_v8.glb): 3.6m tall obsidian shadow
//     pressing its giant glowing toothy grin against bedroom glass & creeping inside on hits!
//   - 0.55s Exact Dead Silence + 0.35s Clue Callback Flash + Max-Brightness 3D Light Spears!
//   - Chilling Seamless-Loop Stinger: Briggs' cracked phone on Gary's wooden windowsill!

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
renderer.toneMappingExposure = 1.06;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(54, W / H, 0.1, 300);

const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIO = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

// =============================================================================
// MIDNIGHT & BEDROOM HORROR LIGHTING RIG
// =============================================================================

const hemi = new THREE.HemisphereLight('#2a3d68', '#080a12', 0.65);
scene.add(hemi);

const moonLight = new THREE.DirectionalLight('#86a8e8', 1.15);
moonLight.position.set(12, 26, 16);
moonLight.castShadow = true;
const sRes = FAST_SHADOW ? 512 : 1024;
moonLight.shadow.mapSize.set(sRes, sRes);
moonLight.shadow.camera.left = -28; moonLight.shadow.camera.right = 28;
moonLight.shadow.camera.top = 28; moonLight.shadow.camera.bottom = -28;
moonLight.shadow.bias = -0.0007;
scene.add(moonLight);

const rimLight = new THREE.DirectionalLight('#6492ee', 0.92);
rimLight.position.set(-4, 10, -16);
scene.add(rimLight);

// Phone-screen face glow light (lights up horrified faces in dark locked bedrooms!)
const phoneFaceLight = new THREE.PointLight('#68d8ff', 2.6, 9.5, 1.5);
phoneFaceLight.position.set(0, 1.8, 2.2);
scene.add(phoneFaceLight);

// Flickering Bedroom Nightstand Lamp PointLight!
const bedroomLampLight = new THREE.PointLight('#ffc46e', 0.0, 13.0, 1.5);
bedroomLampLight.position.set(3.2, 2.25, -1.35);
scene.add(bedroomLampLight);

const streetLampLights = [];
const streetLampBulbs = [];

// =============================================================================
// LIVE 60 FPS EMISSIVE GIANT GRIN MONSTER FACE & CRACKED PHONE REFLECTION
// =============================================================================

function drawMonsterGrinFace(fctx, t, opts = {}) {
  const { widen = 0.0, recoil = 0.0, eyeJitter = 1.0 } = opts;
  fctx.fillStyle = '#040407';
  fctx.fillRect(0, 0, 512, 512);

  // Tiny piercing unblinking white pinpoint eyes in dark hollow rings!
  const jx = Math.sin(t * 37) * 3.5 * eyeJitter;
  const jy = Math.cos(t * 29) * 2.5 * eyeJitter;
  const eyeY = 176 - widen * 10;
  for (const ex of [162, 350]) {
    fctx.save();
    fctx.shadowColor = '#ffffff';
    fctx.shadowBlur = recoil > 0.2 ? 12 : 28;
    fctx.strokeStyle = 'rgba(225, 238, 255, 0.34)';
    fctx.lineWidth = 4;
    fctx.beginPath(); fctx.arc(ex, eyeY, 34 + widen * 6, 0, Math.PI * 2); fctx.stroke();
    fctx.fillStyle = '#f8fbff';
    const pr = recoil > 0.2 ? 7 : (11.5 + Math.sin(t * 9) * 1.5);
    fctx.beginPath(); fctx.arc(ex + jx, eyeY + jy, pr, 0, Math.PI * 2); fctx.fill();
    fctx.restore();
  }

  // MASSIVE GLOWING EAR-TO-EAR GRINNING SMILE!
  const leftX  = lerp(52, 24, widen);
  const rightX = lerp(460, 488, widen);
  const cornerY = lerp(296, 246, widen);
  const topMidY = lerp(334, 316, widen) - recoil * 28;
  const botMidY = lerp(432, 468, widen) + recoil * 18;

  fctx.save();
  fctx.shadowColor = recoil > 0.2 ? '#78e8ff' : '#eef6ff';
  fctx.shadowBlur = 32;

  fctx.beginPath();
  fctx.moveTo(leftX, cornerY);
  fctx.quadraticCurveTo(256, topMidY, rightX, cornerY);
  fctx.quadraticCurveTo(256, botMidY, leftX, cornerY);
  fctx.closePath();
  fctx.fillStyle = '#f8f9ff';
  fctx.fill();

  fctx.save();
  fctx.clip();
  fctx.strokeStyle = '#06060b';
  fctx.lineWidth = 6.5;
  const midCurveY = lerp(topMidY, botMidY, 0.48);
  fctx.beginPath();
  fctx.moveTo(leftX - 10, cornerY);
  fctx.quadraticCurveTo(256, midCurveY, rightX + 10, cornerY);
  fctx.stroke();

  const teeth = 11;
  for (let i = 1; i < teeth; i++) {
    const u = i / teeth;
    const tx = lerp(leftX + 12, rightX - 12, u);
    const tilt = (u - 0.5) * 18;
    fctx.beginPath();
    fctx.moveTo(tx - tilt, cornerY - 40);
    fctx.lineTo(tx + tilt, botMidY + 20);
    fctx.stroke();
  }

  if (recoil > 0.15) {
    fctx.fillStyle = `rgba(6, 6, 12, ${(recoil * 0.85).toFixed(2)})`;
    fctx.beginPath();
    fctx.ellipse(256, midCurveY + 6, 110 * recoil, 48 * recoil, 0, 0, Math.PI * 2);
    fctx.fill();
  }
  fctx.restore();

  fctx.strokeStyle = '#040408';
  fctx.lineWidth = 5;
  fctx.beginPath();
  fctx.moveTo(leftX, cornerY);
  fctx.quadraticCurveTo(256, topMidY, rightX, cornerY);
  fctx.quadraticCurveTo(256, botMidY, leftX, cornerY);
  fctx.closePath();
  fctx.stroke();
  fctx.restore();
}

function drawCrackedPhoneScreen(fctx, t, revealU) {
  fctx.fillStyle = '#05070d';
  fctx.fillRect(0, 0, 512, 512);

  const flicker = revealU < 0.12 ? 0 : (revealU < 0.30 ? (Math.sin(t * 52) > -0.2 ? 1 : 0.15) : 1);
  if (flicker > 0.05) {
    fctx.save();
    fctx.globalAlpha = flicker;

    // 1. THE GIANT GLOWING GRIN MATERIALIZING INSIDE THE CRACKED GLASS!!
    const grinAlpha = clamp((revealU - 0.18) / 0.40);
    if (grinAlpha > 0.02) {
      fctx.save();
      fctx.globalAlpha = grinAlpha * flicker;
      fctx.translate(0, 96);
      fctx.scale(1.0, 0.78);
      drawMonsterGrinFace(fctx, t, { widen: clamp((revealU - 0.28) / 0.52), eyeJitter: 1.4 });
      fctx.restore();
    }

    // 2. Eerie glowing crimson 11:59 curfew clock drawn ON TOP cleanly at top of screen!
    fctx.fillStyle = '#ff3850';
    fctx.font = '900 76px "Trebuchet MS", sans-serif';
    fctx.textAlign = 'center'; fctx.textBaseline = 'middle';
    fctx.shadowColor = '#ff2040'; fctx.shadowBlur = 24;
    fctx.fillText('11:59', 256, 76);
    fctx.restore();
  }

  fctx.save();
  fctx.strokeStyle = 'rgba(210, 232, 255, 0.55)';
  fctx.lineWidth = 3;
  const cx = 365, cy = 148;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.2;
    fctx.beginPath(); fctx.moveTo(cx, cy);
    fctx.lineTo(cx + Math.cos(a) * 140, cy + Math.sin(a) * 140);
    fctx.lineTo(cx + Math.cos(a + 0.18) * 340, cy + Math.sin(a + 0.18) * 340);
    fctx.stroke();
  }
  fctx.restore();
}

// =============================================================================
// PROCEDURAL MIDNIGHT & BEDROOM TEXTURES
// =============================================================================

function makeWetCobbleTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#141926'; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 10; row++) {
    const off = (row % 2) * 26;
    for (let col = -1; col < 10; col++) {
      const cols = ['#252e42', '#1d2536', '#2c374e'];
      g.fillStyle = cols[(row * 13 + col * 19 + 40) % 3];
      g.fillRect(col * 52 + off + 3, row * 52 + 3, 46, 46);
      g.fillStyle = 'rgba(130, 175, 255, 0.14)';
      g.fillRect(col * 52 + off + 3, row * 52 + 3, 46, 5);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 12); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeWoodFloorTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#2d2018'; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) {
    const shade = 52 + ((r * 13) % 18);
    g.fillStyle = `rgb(${shade + 12}, ${shade - 4}, ${shade - 16})`;
    g.fillRect(0, r * 64 + 2, 512, 60);
    g.fillStyle = 'rgba(10, 6, 4, 0.55)';
    g.fillRect(0, r * 64, 512, 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeWallpaperTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c8cfd8'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(0,0,0,0.12)';
  for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 12, 256);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePhoneBackTex(key) {
  const palettes = {
    gary:   ['#1e3a6e', '#2f64bd', '#78e6ff'],
    briggs: ['#3d1c68', '#7a3ec4', '#f6cc4c'],
    tom:    ['#7a2228', '#ba3b38', '#ffd248'],
    pearl:  ['#7c2954', '#c25488', '#ffd8ec'],
  };
  const [c1, c2, rim] = palettes[key] || palettes.gary;
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 256, 512);
  gr.addColorStop(0, c1); gr.addColorStop(0.55, c2); gr.addColorStop(1, c1);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  g.fillStyle = 'rgba(10, 14, 24, 0.78)';
  g.beginPath(); g.roundRect(22, 24, 108, 126, 24); g.fill();
  g.strokeStyle = rim; g.lineWidth = 3; g.stroke();
  for (const [lx, ly] of [[54, 58], [54, 114], [98, 86]]) {
    g.fillStyle = '#080b14'; g.beginPath(); g.arc(lx, ly, 20, 0, Math.PI * 2); g.fill();
    g.strokeStyle = rim; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#244b7a'; g.beginPath(); g.arc(lx, ly, 11, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = rim; g.lineWidth = 8; g.strokeRect(4, 4, 248, 504);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePhoneScreenTex(accentHex = '#68f2ff') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#090e1c'; g.fillRect(0, 0, 256, 512);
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

function makeSkyDomeTex(topHex, midHex, botHex, hasMoon = true) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, topHex); gr.addColorStop(0.55, midHex); gr.addColorStop(1, botHex);
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  if (hasMoon) {
    g.fillStyle = 'rgba(220, 236, 255, 0.72)';
    for (let i = 0; i < 65; i++) g.fillRect((i * 89) % 512, (i * 53) % 240, 2, 2);
    const mg = g.createRadialGradient(256, 130, 8, 256, 130, 92);
    mg.addColorStop(0, 'rgba(240, 248, 255, 0.96)');
    mg.addColorStop(0.28, 'rgba(200, 224, 255, 0.55)');
    mg.addColorStop(1, 'rgba(20, 32, 64, 0)');
    g.fillStyle = mg; g.beginPath(); g.arc(256, 130, 92, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// =============================================================================
// GLOBAL STATE
// =============================================================================

const PHONE_TEX = {}, CHARS = {}, PHONES = {}, SETS = {};
let MONSTER = null, DROPPED_PHONE = null, CLOCKTOWER = null;
let BEDROOM_MATS = {}, WINDOW_SASH = null, BEDROOM_SHADE_MAT = null;
let VO_WORDS = [], CAP_CHUNKS = [], SEG = {}, DUR = 70.0;
let MATCHES = null, SYNC = null;
let skyNightMat, skyPitchMat, skyDawnMat, skyDomeMesh;
let lightBeams = [], shadowWisps = [], fogSheets = [];
let lastFocusPt = new THREE.Vector3(0, 2.2, 0);
let currentActiveChars = [];
let activeTalkingNow = 0;

// Sweeping High Aerial Drone Over MASSIVE Towering Midnight Buildings & 100% Deserted Streets!
const DRONE_CAM_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-22.0, 23.5, 28.0),
  new THREE.Vector3( -6.5, 16.5, 25.0),
  new THREE.Vector3( 10.5, 11.5, 17.0),
  new THREE.Vector3( -5.5,  7.6,  8.5),
  new THREE.Vector3( -8.8,  6.2, -1.8), // Swoops right up toward glowing 2nd-floor bedroom window!
]);
const DRONE_LOOK_CURVE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(  0.0,  7.0, -18.0),
  new THREE.Vector3(  0.5,  5.5, -10.0),
  new THREE.Vector3(  1.2,  3.2,  -5.5),
  new THREE.Vector3( -9.5,  5.8,  -6.0),
  new THREE.Vector3(-12.5,  6.0,  -6.2),
]);

// =============================================================================
// STANDING GROUNDED RIGS + HORROR MONSTER RIG + CRACKED PHONE RIG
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
  if (armL) armL.rotation.order = 'YXZ';
  if (armR) armR.rotation.order = 'YXZ';

  const shDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.16, 24),
    new THREE.MeshBasicMaterial({ color: '#030408', transparent: true, opacity: 0.45, depthWrite: false }),
  );
  shDisc.rotation.x = -Math.PI / 2; shDisc.position.y = 0.02; shDisc.name = `ShadowDisc_${name}`;
  root.add(shDisc);

  let faceCtx = null, faceTex = null;
  if (headMesh) {
    const fc = document.createElement('canvas'); fc.width = 512; fc.height = 512;
    faceCtx = fc.getContext('2d');
    faceCtx.fillStyle = skinHex; faceCtx.fillRect(0, 0, 512, 512);
    faceTex = new THREE.CanvasTexture(fc); faceTex.flipY = false; faceTex.colorSpace = THREE.SRGBColorSpace;
    headMesh.material = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.50, metalness: 0.04 });
  }

  const rig = {
    name, charKey, root, holder, gltf: gltfScene, torso, head, headMesh, armL, armR, legL, legR, handSocketL, handSocketR,
    updateFace(expr, t, faceOpts = {}) {
      if (!faceCtx) return;
      drawAnimatedFace(faceCtx, charKey, expr, t, { phaseOffset, ...faceOpts });
      faceTex.needsUpdate = true;
    },
    resetPose(t = 0) {
      const breath = Math.sin(t * 2.6 + phaseOffset) * 0.022;
      if (torso) torso.rotation.set(breath, Math.sin(t * 1.2 + phaseOffset) * 0.015, 0);
      if (head) head.rotation.set(-breath * 0.6, Math.sin(t * 1.1 + phaseOffset) * 0.03, 0);
      if (armL) armL.rotation.set(0.06, 0, 0.08);
      if (armR) armR.rotation.set(0.06, 0, -0.08);
      if (legL) legL.rotation.set(0.03, 0.06, -0.025);
      if (legR) legR.rotation.set(-0.03, -0.06, 0.025);
      root.position.y = 0;
    },
    poseStandingPhone(t, optsPose = {}) {
      const { intensity = 1.0, mood = 'play', flinch = 0, pump = 0, dropTap = 0, tremble = 0 } = optsPose;
      rig.resetPose(t);
      const tapL = Math.sin(t * (12 + intensity * 14) + phaseOffset);
      const tapR = Math.cos(t * (14 + intensity * 14) + phaseOffset);
      const sh = tremble * Math.sin(t * 48) * 0.045;
      const lean = (mood === 'slump' ? 0.14 : (mood === 'focused' ? 0.09 : 0.05)) - flinch * 0.24 + pump * 0.09;
      const lift = (mood === 'slump' ? -1.12 : -1.22) + flinch * 0.18 - pump * 0.12 - dropTap * 0.07;
      if (torso) {
        torso.rotation.x = lean + Math.sin(t * 3.0) * 0.02;
        torso.rotation.z = sh + flinch * Math.sin(t * 58) * 0.09;
      }
      if (armL) armL.rotation.set(lift + tapL * 0.038 * intensity + sh,  0.22,  0.15);
      if (armR) armR.rotation.set(lift + tapR * 0.038 * intensity - sh, -0.22, -0.15);
      if (head) {
        head.rotation.x = (mood === 'slump' ? 0.22 : 0.13) - flinch * 0.24 + dropTap * 0.04;
        head.rotation.y = Math.sin(t * 2.4 + phaseOffset) * 0.05 + sh * 0.8;
      }
      if (legL) legL.rotation.set(0.04, 0.08, -0.03);
      if (legR) legR.rotation.set(-0.04, -0.08, 0.03);
      root.position.y = pump > 0.1 ? pump * 0.08 : 0;
    },
    poseTurnInHorror(t) {
      rig.resetPose(t);
      const sh = Math.sin(t * 46) * 0.04;
      if (torso) { torso.rotation.x = -0.08; torso.rotation.z = sh; }
      if (armL) armL.rotation.set(-1.18 + sh, 0.22, 0.16);
      if (armR) armR.rotation.set(-1.18 - sh, -0.22, -0.16);
      if (head) { head.rotation.x = -0.14; head.rotation.y = 0.24 + sh; }
    },
    poseRelief(t) {
      rig.resetPose(t);
      const bob = Math.sin(t * 2.2) * 0.015;
      if (torso) torso.rotation.set(-0.02 + bob, 0, 0);
      if (armL) armL.rotation.set(0.02, 0,  0.04);
      if (armR) armR.rotation.set(0.02, 0, -0.04);
      if (head) head.rotation.set(-0.04, Math.sin(t * 1.4) * 0.04, 0);
    },
  };
  return rig;
}

function wrapMidnightMonster(gltfScene) {
  const root = new THREE.Group(); root.name = 'Char_MidnightGrin';
  const holder = new THREE.Group(); root.add(holder); holder.add(gltfScene);

  gltfScene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  gltfScene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(gltfScene);
  if (Number.isFinite(box.min.y)) holder.position.y = -box.min.y;
  root.scale.setScalar(0.76);

  const find = (re) => { let hit = null; gltfScene.traverse((o) => { if (!hit && re.test(o.name)) hit = o; }); return hit; };
  const torso = find(/^Torso$/), head = find(/^Head$/), headMesh = find(/^MonsterHeadMesh$/);
  const armL = find(/^Arm_L$/), armR = find(/^Arm_R$/), legL = find(/^Leg_L$/), legR = find(/^Leg_R$/);
  const tendrils = find(/^Tendrils$/);

  let faceCtx = null, faceTex = null;
  if (headMesh) {
    const fc = document.createElement('canvas'); fc.width = 512; fc.height = 512;
    faceCtx = fc.getContext('2d');
    faceTex = new THREE.CanvasTexture(fc); faceTex.flipY = false; faceTex.colorSpace = THREE.SRGBColorSpace;
    headMesh.material = new THREE.MeshStandardMaterial({
      color: '#040407', map: faceTex, emissive: '#ffffff', emissiveMap: faceTex, emissiveIntensity: 1.50,
      roughness: 0.96, metalness: 0.0,
    });
  }

  return {
    name: 'MidnightGrin', root, holder, torso, head, armL, armR, legL, legR, tendrils,
    poseHorror(t, opts = {}) {
      const { widen = 0.25, reach = 0.0, recoil = 0.0, creep = 0.0 } = opts;
      if (faceCtx) {
        drawMonsterGrinFace(faceCtx, t, { widen, recoil, eyeJitter: 0.8 + reach * 0.9 });
        faceTex.needsUpdate = true;
      }
      const tilt = Math.sin(t * 1.9) * 0.34 + (Math.sin(t * 11) > 0.86 ? 0.14 : 0);
      if (torso) {
        torso.rotation.x = 0.16 + reach * 0.24 - recoil * 0.42;
        torso.rotation.z = Math.sin(t * 1.5) * 0.06;
      }
      if (head) {
        head.rotation.z = tilt;
        head.rotation.x = -0.10 - recoil * 0.25;
        head.rotation.y = Math.sin(t * 2.2) * 0.08;
      }
      if (armL) armL.rotation.set(-0.22 - reach * 1.15 - recoil * 0.8 + Math.sin(t * 3.2) * 0.08, 0,  0.14 + recoil * 0.35);
      if (armR) armR.rotation.set(-0.22 - reach * 1.15 - recoil * 0.8 + Math.cos(t * 3.0) * 0.08, 0, -0.14 - recoil * 0.35);
      if (legL) legL.rotation.set(Math.sin(t * 5.2) * 0.22 * creep, 0, 0);
      if (legR) legR.rotation.set(-Math.sin(t * 5.2) * 0.22 * creep, 0, 0);
      if (tendrils) tendrils.rotation.z = Math.sin(t * 2.8) * 0.10;
    },
  };
}

function wrapDroppedPhone(gltfScene) {
  const root = new THREE.Group(); root.name = 'Prop_DroppedPhone';
  root.add(gltfScene);
  let scrMesh = null;
  gltfScene.traverse((o) => { if (o.name === 'CrackedPhoneScreen') scrMesh = o; });
  const fc = document.createElement('canvas'); fc.width = 512; fc.height = 512;
  const fctx = fc.getContext('2d');
  const ftex = new THREE.CanvasTexture(fc); ftex.flipY = false; ftex.colorSpace = THREE.SRGBColorSpace;
  if (scrMesh) {
    scrMesh.material = new THREE.MeshStandardMaterial({
      color: '#060810', map: ftex, emissive: '#ffffff', emissiveMap: ftex, emissiveIntensity: 1.60, roughness: 0.14,
    });
  }
  root.visible = false; scene.add(root);
  return {
    root,
    updateScreen(t, revealU) { drawCrackedPhoneScreen(fctx, t, revealU); ftex.needsUpdate = true; },
  };
}

function wrapChefCat3D(gltfScene) {
  const root = new THREE.Group(); root.name = 'Char_ChefCat';
  const holder = new THREE.Group(); root.add(holder); holder.add(gltfScene);
  let pawFR = null, tail = null, eyesNormal = null, eyesWin = null;
  gltfScene.traverse((o) => {
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    if (o.name === 'ChefCat_Paw_FR') pawFR = o;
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
    pawFR: pawFR || { rotation: { x: 0 } },
    tail: tail || { rotation: { z: 0 } },
    setWinFace(isWin) {
      if (curWin === isWin) return;
      curWin = isWin;
      if (eyesNormal) eyesNormal.visible = !isWin;
      if (eyesWin) eyesWin.visible = isWin;
    },
  };
}

function buildPurrfectPhone3D(key, accent = '#68f2ff', scale = 1.0) {
  const grp = new THREE.Group(); grp.name = `PurrfectPhone_${key}`;
  const backMat = new THREE.MeshStandardMaterial({ map: PHONE_TEX[key], roughness: 0.22, metalness: 0.34 });
  const frontMat = new THREE.MeshStandardMaterial({ map: makePhoneScreenTex(accent), emissive: accent, emissiveIntensity: 0.65, roughness: 0.16 });
  const sideMat = new THREE.MeshStandardMaterial({ color: key === 'briggs' ? '#ebd062' : '#4a5a74', roughness: 0.22, metalness: 0.72 });
  const baseW = 0.70 * scale;
  const body = new THREE.Mesh(new THREE.BoxGeometry(baseW, 1.06 * scale, 0.085 * scale), [sideMat, sideMat, sideMat, sideMat, frontMat, backMat]);
  body.castShadow = true; grp.add(body);
  grp.userData = { baseW, frontMat };
  return grp;
}

const _pL = new THREE.Vector3(), _pR = new THREE.Vector3(), _mid = new THREE.Vector3(), _fwd = new THREE.Vector3();
function attachPhoneCloseToHands(phone, rig, tiltX = -0.28, forwardPush = 0.015, screenBright = 0.75) {
  if (!rig.handSocketL || !rig.handSocketR) return;
  rig.root.updateMatrixWorld(true);
  rig.handSocketL.getWorldPosition(_pL); rig.handSocketR.getWorldPosition(_pR);
  const palmDist = _pL.distanceTo(_pR);
  const fitScaleX = clamp((palmDist * 0.96) / (phone.userData.baseW || 0.65), 0.78, 1.24);
  phone.scale.set(fitScaleX, 1.0, 1.0);
  if (phone.userData.frontMat) phone.userData.frontMat.emissiveIntensity = screenBright;
  _mid.addVectors(_pL, _pR).multiplyScalar(0.5);
  _fwd.set(0, 0, forwardPush).applyQuaternion(rig.root.quaternion);
  phone.position.copy(_mid).add(_fwd);
  phone.position.y += 0.04;
  phone.rotation.set(0, 0, 0);
  phone.quaternion.copy(rig.root.quaternion);
  phone.rotateY(Math.PI);
  phone.rotateX(tiltX);
  phone.visible = true;
}

// =============================================================================
// SET 1: DESERTED MASSIVE-BUILDING MIDNIGHT TOWN (ZERO PEOPLE OUTSIDE!)
// =============================================================================

function makeMidnightLamp(x, z) {
  const g = new THREE.Group(); g.name = 'TownProp_Lamp';
  const iron = new THREE.MeshStandardMaterial({ color: '#1b202e', metalness: 0.72, roughness: 0.34 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 5.2, 8), iron); pole.position.y = 2.6; g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.09, 0.09), iron); arm.position.set(0.32, 5.15, 0); g.add(arm);
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffd98a' });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), bulbMat); bulb.position.set(0.64, 4.92, 0); g.add(bulb);
  const pl = new THREE.PointLight('#ffbf62', 4.2, 18.0, 1.5);
  pl.position.set(x + 0.64, 4.8, z);
  scene.add(pl);
  streetLampLights.push(pl);
  streetLampBulbs.push(bulbMat);
  g.position.set(x, 0, z);
  return g;
}

function makeDarkTree(x, z, sc = 1.0) {
  const g = new THREE.Group(); g.name = 'TownProp_Tree';
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.20 * sc, 0.30 * sc, 2.2 * sc, 8), new THREE.MeshStandardMaterial({ color: '#1a161c', roughness: 0.90 }));
  trunk.position.y = 1.1 * sc; g.add(trunk);
  const leaf = new THREE.MeshStandardMaterial({ color: '#112224', roughness: 0.88 });
  for (const [oy, r, h] of [[2.5, 1.30, 2.0], [3.8, 1.00, 1.7], [4.9, 0.65, 1.35]]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(r * sc, h * sc, 7), leaf);
    c.position.y = oy * sc; g.add(c);
  }
  g.position.set(x, 0, z);
  return g;
}

const TETRO_SHAPES_3D = [
  { col: '#68f2ff', cells: [[-1.5, 0], [-0.5, 0], [0.5, 0], [1.5, 0]] },
  { col: '#ffe058', cells: [[-1, 0], [0, 0], [1, 0], [0, 1]] },
  { col: '#92f8ff', cells: [[-1, 0], [0, 0], [1, 0], [1, 1]] },
  { col: '#ff3850', cells: [[-1, 1], [0, 1], [0, 0], [1, 0]] },
];
function make3DLightTetromino(idx) {
  const def = TETRO_SHAPES_3D[idx % TETRO_SHAPES_3D.length];
  const g = new THREE.Group(); g.name = 'VFX_Tetromino3D';
  const mat = new THREE.MeshBasicMaterial({ color: def.col });
  const geo = new THREE.BoxGeometry(0.32, 0.32, 0.32);
  for (const [cx, cy] of def.cells) {
    const c = new THREE.Mesh(geo, mat); c.position.set(cx * 0.34, cy * 0.34, 0); g.add(c);
  }
  return g;
}

function makeMidnightTownAndBedrooms(templates, clockGlb, townhouseGlb) {
  skyNightMat = new THREE.MeshBasicMaterial({ map: makeSkyDomeTex('#040714', '#0c1530', '#182442', true), side: THREE.BackSide, fog: false });
  skyPitchMat = new THREE.MeshBasicMaterial({ map: makeSkyDomeTex('#020308', '#04060d', '#070a14', false), side: THREE.BackSide, fog: false });
  skyDawnMat  = new THREE.MeshBasicMaterial({ map: makeSkyDomeTex('#2e4a8c', '#c87688', '#ffd29a', false), side: THREE.BackSide, fog: false });
  skyDomeMesh = new THREE.Mesh(new THREE.SphereGeometry(175, 24, 16), skyNightMat);
  skyDomeMesh.name = 'SkyDome'; scene.add(skyDomeMesh);

  // --- SET 1: DESERTED MASSIVE-BUILDING MIDNIGHT TOWN ---
  const town = new THREE.Group(); town.name = 'Set_MidnightTown';
  const cobbleMat = new THREE.MeshStandardMaterial({ map: makeWetCobbleTex(), roughness: 0.34, metalness: 0.16 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), cobbleMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.name = 'Floor_NightStreet'; town.add(ground);

  // Towering ~26m Gothic 12:00 Clocktower dominating the skyline!
  CLOCKTOWER = new THREE.Group(); CLOCKTOWER.name = 'TownProp_Clocktower';
  CLOCKTOWER.add(clockGlb); clockGlb.updateMatrixWorld(true);
  const cbb = new THREE.Box3().setFromObject(clockGlb);
  if (Number.isFinite(cbb.min.y)) clockGlb.position.y -= cbb.min.y;
  CLOCKTOWER.scale.setScalar(1.32);
  CLOCKTOWER.position.set(0, 0, -25.0);
  town.add(CLOCKTOWER);

  // MASSIVE Imposing Multi-Story Buildings forming shadowed narrow midnight street canyons!
  const placeBigBuilding = (tmpl, x, z, sc, ry, darken = true) => {
    const cl = tmpl.clone(true);
    cl.position.set(x, 0, z); cl.scale.setScalar(sc); cl.rotation.y = ry;
    cl.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true; o.receiveShadow = true;
        if (darken && o.material && o.material.clone) {
          const m = o.material.clone();
          if (!m.emissive || m.emissive.r < 0.3) m.color.multiplyScalar(0.42);
          o.material = m;
        }
      }
    });
    const bb = new THREE.Box3().setFromObject(cl);
    if (Number.isFinite(bb.min.y)) cl.position.y -= bb.min.y;
    town.add(cl);
  };
  // Giant 3-story Gothic Townhouses lining BOTH sides of the deserted boulevard!
  placeBigBuilding(townhouseGlb,       -12.5,  -6.0, 1.25,  0.42, false); // Gary's towering townhouse!
  placeBigBuilding(townhouseGlb,       -14.5,   9.5, 1.18,  1.25, false);
  placeBigBuilding(townhouseGlb,        13.2,  -6.5, 1.22, -0.45, false);
  placeBigBuilding(townhouseGlb,        14.8,   9.2, 1.18, -1.25, false);
  // Giant-scaled Bakery Building (2.1x) & Colossal Briggs Penthouse Tower (2.2x)!
  placeBigBuilding(templates.mansion,  -13.8, -21.0, 2.05,  0.22, true);
  placeBigBuilding(templates.penthouse, 13.8, -21.5, 2.18, -0.24, true);

  for (const [lx, lz] of [[-5.8, -4.5], [5.8, -4.5], [-5.8, 6.2], [5.8, 6.2]]) town.add(makeMidnightLamp(lx, lz));
  for (const [tx, tz, sc] of [[-9.5, -14.0, 1.35], [9.5, -14.0, 1.35], [-19.5, 1.0, 1.45], [19.5, 1.0, 1.45]]) town.add(makeDarkTree(tx, tz, sc));

  const fogMat = new THREE.MeshBasicMaterial({ color: '#1b2848', transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const fg = new THREE.Mesh(new THREE.PlaneGeometry(26, 4.0), fogMat);
    fg.position.set(-12 + i * 5, 1.6 + (i % 2) * 0.7, -9 + (i % 3) * 5);
    fg.name = 'VFX_FogLayer'; town.add(fg); fogSheets.push(fg);
  }
  scene.add(town); SETS.town = town;

  // --- SET 2: 4 HANDCRAFTED 3D LOCKED BEDROOM INTERIORS (MODULAR THEME SWITCH!) ---
  const room = new THREE.Group(); room.name = 'Set_Bedroom';

  const woodTex = makeWoodFloorTex();
  const wallTex = makeWallpaperTex();
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, color: '#384660', roughness: 0.84 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#38261a', roughness: 0.72 });
  const doorMat = new THREE.MeshStandardMaterial({ color: '#4c3222', roughness: 0.68 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#e6be58', roughness: 0.28, metalness: 0.78 });
  const blanketMat = new THREE.MeshStandardMaterial({ color: '#2b4a78', roughness: 0.85 });
  const pillowMat  = new THREE.MeshStandardMaterial({ color: '#dde4f0', roughness: 0.82 });
  const curtainMat = new THREE.MeshStandardMaterial({ color: '#2b3854', roughness: 0.86 });
  BEDROOM_SHADE_MAT = new THREE.MeshStandardMaterial({ color: '#ffe4a8', emissive: '#ffbe58', emissiveIntensity: 0.95, roughness: 0.45 });
  BEDROOM_MATS = { wallMat, blanketMat, curtainMat };

  // Warm dark wooden floorboards & ceiling
  const rFloor = new THREE.Mesh(new THREE.PlaneGeometry(15, 13), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72 }));
  rFloor.rotation.x = -Math.PI / 2; rFloor.position.set(0, 0, 1.5); rFloor.receiveShadow = true; rFloor.name = 'Floor_Bedroom'; room.add(rFloor);
  const rCeil = new THREE.Mesh(new THREE.PlaneGeometry(15, 13), new THREE.MeshStandardMaterial({ color: '#1b202e', roughness: 0.90 }));
  rCeil.rotation.x = Math.PI / 2; rCeil.position.set(0, 6.2, 1.5); room.add(rCeil);

  // Back Wall WITH LARGE REAL OPEN BEDROOM WINDOW (x=-2.2..2.2, y=1.25..4.35 @ z=-3.0)!
  const addWall = (w, h, d, x, y, z, mat = wallMat, nm = 'RoomWall') => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; m.name = nm; room.add(m); return m;
  };
  addWall(4.8, 6.2, 0.35, -4.6, 3.1, -3.0);
  addWall(4.8, 6.2, 0.35,  4.6, 3.1, -3.0);
  addWall(4.4, 1.25, 0.35, 0.0, 0.625, -3.0);
  addWall(4.4, 1.85, 0.35, 0.0, 5.275, -3.0);
  // Wide side walls (x = +-6.8, completely clear of camera!)
  addWall(0.35, 6.2, 13.0, -6.8, 3.1, 1.5);
  addWall(0.35, 6.2, 13.0,  6.8, 3.1, 1.5);
  // Baseboard trim
  addWall(13.6, 0.24, 0.42, 0.0, 0.12, -2.98, trimMat);

  // Wooden Windowsill (holds Briggs' cracked phone in the chilling stinger!) + Frame
  addWall(4.76, 0.18, 0.72, 0.0, 1.26, -2.82, trimMat, 'Prop_Windowsill');
  addWall(4.72, 0.18, 0.44, 0.0, 4.38, -2.96, trimMat);
  addWall(0.18, 3.12, 0.44, -2.24, 2.82, -2.96, trimMat);
  addWall(0.18, 3.12, 0.44,  2.24, 2.82, -2.96, trimMat);

  // Sliding Lower Window Sash + Translucent Night Glass (monster pries it UP in Phase 1!)
  WINDOW_SASH = new THREE.Group(); WINDOW_SASH.name = 'Prop_WindowSash';
  const sashBar = new THREE.Mesh(new THREE.BoxGeometry(4.32, 0.12, 0.14), trimMat);
  sashBar.position.set(0, 2.75, -2.96); WINDOW_SASH.add(sashBar);
  const sashMid = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.50, 0.12), trimMat);
  sashMid.position.set(0, 2.02, -2.96); WINDOW_SASH.add(sashMid);
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(4.30, 1.50),
    new THREE.MeshBasicMaterial({ color: '#6ba0dc', transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }),
  );
  glass.position.set(0, 2.02, -2.96); glass.name = 'VFX_WindowGlass'; WINDOW_SASH.add(glass);
  room.add(WINDOW_SASH);

  // Parted Bedroom Curtains + Brass Rod!
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.4, 10), brassMat);
  rod.rotation.z = Math.PI / 2; rod.position.set(0, 4.62, -2.68); room.add(rod);
  for (const sx of [-2.42, 2.42]) {
    const curt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 3.65, 10), curtainMat);
    curt.position.set(sx, 2.78, -2.68); curt.scale.set(1.15, 1.0, 0.48); room.add(curt);
  }

  // Heavy Locked Bedroom Door w/ Visible Brass Deadbolt Lock (left wall / back-left angle!)
  const doorG = new THREE.Group(); doorG.name = 'Prop_LockedDoor';
  const dSlab = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.4, 1.65), doorMat); dSlab.position.set(-6.58, 1.7, -0.4); doorG.add(dSlab);
  const dKnob = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), brassMat); dKnob.position.set(-6.45, 1.55, 0.15); doorG.add(dKnob);
  const dBolt = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.36), brassMat); dBolt.position.set(-6.46, 1.92, 0.20); doorG.add(dBolt);
  room.add(doorG);

  // Cozy 3D Bedroom Bed (back-left, completely clear of center standing player & window!)
  const bedG = new THREE.Group(); bedG.name = 'Prop_Bed';
  const bFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.45, 3.1), trimMat); bFrame.position.set(-4.35, 0.225, -0.9); bFrame.castShadow = true; bedG.add(bFrame);
  const bHead  = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.45, 0.18), trimMat); bHead.position.set(-4.35, 0.725, -2.42); bedG.add(bHead);
  const bMatt  = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.36, 2.9), blanketMat); bMatt.position.set(-4.35, 0.62, -0.9); bMatt.receiveShadow = true; bedG.add(bMatt);
  const bPil   = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.24, 0.68), pillowMat); bPil.position.set(-4.35, 0.88, -1.92); bedG.add(bPil);
  room.add(bedG);

  // Nightstand + Flickering Bedside Lamp (back-right!)
  const lampG = new THREE.Group(); lampG.name = 'Prop_BedsideLamp';
  const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 1.15), trimMat); tbl.position.set(3.45, 0.575, -1.95); tbl.castShadow = true; lampG.add(tbl);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.62, 12), brassMat); stem.position.set(3.45, 1.45, -1.95); lampG.add(stem);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 0.52, 14), BEDROOM_SHADE_MAT); shade.position.set(3.45, 1.98, -1.95); lampG.add(shade);
  room.add(lampG);

  // Distant low midnight skyline silhouette OUTSIDE window (leaves upper starry sky & golden sunrise clearly visible!)
  const outBg = new THREE.Mesh(new THREE.BoxGeometry(26, 4.6, 2.0), new THREE.MeshStandardMaterial({ color: '#10182b', roughness: 0.90 }));
  outBg.position.set(0, 0.4, -15.5); outBg.name = 'SkyDome_FarRoof'; room.add(outBg);

  room.visible = false;
  scene.add(room); SETS.bedroom = room;

  // Interactive 3D VFX pools
  for (let i = 0; i < 12; i++) { const tg = make3DLightTetromino(i); tg.visible = false; scene.add(tg); lightBeams.push(tg); }
  const wispMat = new THREE.MeshBasicMaterial({ color: '#090a12' });
  const wispGeo = new THREE.OctahedronGeometry(0.28, 0);
  for (let i = 0; i < 32; i++) {
    const w = new THREE.Mesh(wispGeo, wispMat); w.name = 'VFX_ShadowWisp';
    w.userData = { ang: (i / 32) * Math.PI * 2, rad: 0.8 + (i % 5) * 0.45, spd: 1.8 + (i % 4) * 0.4, ph: i * 0.45 };
    w.visible = false; scene.add(w); shadowWisps.push(w);
  }
}

const ROOM_THEMES = {
  gary:   { wall: '#465c80', blanket: '#345e98', curtain: '#384b6e' },
  briggs: { wall: '#5c3482', blanket: '#962c48', curtain: '#6e265c' },
  pearl:  { wall: '#386e78', blanket: '#b85680', curtain: '#4a7e88' },
  tom:    { wall: '#7c4c40', blanket: '#d8ba88', curtain: '#8c3c36' },
};

function activateBedroom(themeKey, lampStrength = 1.0, flicker = false, t = 0, sashLift = 0.0) {
  SETS.town.visible = false;
  SETS.bedroom.visible = true;
  const th = ROOM_THEMES[themeKey] || ROOM_THEMES.gary;
  BEDROOM_MATS.wallMat.color.set(th.wall);
  BEDROOM_MATS.blanketMat.color.set(th.blanket);
  BEDROOM_MATS.curtainMat.color.set(th.curtain);

  let mul = clamp(lampStrength, 0, 1.4);
  if (flicker && mul > 0.05) {
    const fl = Math.sin(t * 46) * Math.cos(t * 23);
    if (fl > 0.56) mul *= 0.14;
  }
  bedroomLampLight.intensity = 3.8 * mul;
  BEDROOM_SHADE_MAT.emissiveIntensity = 1.05 * mul;
  if (WINDOW_SASH) WINDOW_SASH.position.y = sashLift * 1.15;
}

function setStreetLamps(t, litCount, flickerAll = false) {
  for (let i = 0; i < streetLampLights.length; i++) {
    const on = i < litCount;
    let mul = on ? 1.0 : 0.0;
    if (on && (flickerAll || i === litCount - 1)) {
      if (Math.sin(t * 42 + i * 7) * Math.cos(t * 19 + i) > 0.62) mul = 0.18;
    }
    streetLampLights[i].intensity = 4.2 * mul;
    streetLampBulbs[i].color.setHex(mul > 0.4 ? 0xffd98a : 0x242834);
  }
}

function showShadowDissolve(t, cx, cy, cz, progress) {
  for (let i = 0; i < shadowWisps.length; i++) {
    const w = shadowWisps[i], u = w.userData;
    w.visible = progress > 0.01 && progress < 0.98;
    const rise = progress * (3.2 + (i % 4) * 0.8);
    const rad = u.rad * (0.6 + progress * 2.2);
    w.position.set(cx + Math.cos(u.ang + t * 2) * rad, cy + 0.5 + rise, cz + Math.sin(u.ang + t * 2) * rad);
    w.rotation.set(t * 4, t * 3, 0);
    w.scale.setScalar(Math.max(0.04, (1 - progress) * 1.1));
  }
}

// =============================================================================
// MINIMAL CONTAINER-LESS 2-SCREEN OVERLAY, VIGNETTE & KARAOKE CAPTIONS
// =============================================================================

function drawHorrorVignette(strength = 0.58) {
  const gr = ctx.createRadialGradient(W / 2, H * 0.46, W * 0.25, W / 2, H * 0.46, H * 0.68);
  gr.addColorStop(0, 'rgba(0,0,0,0)');
  gr.addColorStop(1, `rgba(2,4,10,${clamp(strength, 0, 0.95).toFixed(2)})`);
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, W, H);
}

function drawCompact2ScreenOverlay(frame, opts) {
  const { leftLabel, rightLabel, leftAccent = '#68f2ff', rightAccent = '#ff3850', alpha = 1.0 } = opts;
  ctx.save(); ctx.globalAlpha = clamp(alpha);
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
    ctx.save(); ctx.strokeStyle = bolt.color; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lerp(x0, x1, Math.max(0, u - 0.18)), yb - Math.sin(Math.max(0, u - 0.18) * Math.PI) * 86);
    ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawSpeedLines(t, col = '#68f2ff', alpha = 0.24, yStart = 0, yHeight = H) {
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
  for (const w of VO_WORDS) if (t >= w.start && t <= w.end) return 0.55 + 0.45 * Math.abs(Math.sin(t * 26));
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
    ctx.strokeStyle = 'rgba(4, 6, 14, 0.96)'; ctx.lineWidth = Math.round(fontSize * 0.22); ctx.strokeText(w.text, 0, 0);
    ctx.fillStyle = isAct ? '#68f2ff' : '#f4f7ff'; ctx.fillText(w.text, 0, 0); ctx.restore();
    curX += widths[i] + spaceW;
  }
  ctx.restore();
}

function getSimFrame(simObj, localT) {
  const arr = simObj.frames;
  return arr[clamp(Math.floor(localT * (simObj.fps || 60)), 0, arr.length - 1)];
}

function getTourneyFrame(t) {
  const sf = MATCHES.midnightSurvivalFinal, swVt = sf.switchMatchVt;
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
  const breathY = Math.sin(t * 1.5) * 0.04;
  camera.position.set(lerp(pStart[0], pEnd[0], e), lerp(pStart[1], pEnd[1], e) + breathY, lerp(pStart[2], pEnd[2], e));
  lastFocusPt.set(lerp(lookStart[0], lookEnd[0], e), lerp(lookStart[1], lookEnd[1], e), lerp(lookStart[2], lookEnd[2], e));
  camera.lookAt(lastFocusPt);
  if (rollRad) camera.rotateZ(rollRad);
}

// =============================================================================
// MASTER 60 FPS RETENTION HORROR TIMELINE (4-CLIP HOOK -> LOCKED BEDROOMS!)
// =============================================================================

function hideAll() {
  for (const k of Object.keys(CHARS)) CHARS[k].root.visible = false;
  for (const k of Object.keys(PHONES)) PHONES[k].visible = false;
  if (MONSTER) { MONSTER.root.visible = false; MONSTER.root.scale.setScalar(0.76); }
  if (DROPPED_PHONE) { DROPPED_PHONE.root.visible = false; DROPPED_PHONE.root.scale.setScalar(1.0); }
  for (const b of lightBeams) b.visible = false;
  for (const w of shadowWisps) w.visible = false;
  SETS.town.visible = false;
  SETS.bedroom.visible = false;
  bedroomLampLight.intensity = 0;
  setStreetLamps(0, 0, false);
  currentActiveChars = [];
}

function placeChar(key, x, y, z, rotY, expr, t, faceOpts = {}) {
  const c = CHARS[key]; c.root.visible = true;
  c.root.position.set(x, y, z); c.root.rotation.set(0, rotY, 0);
  if (c.updateFace) c.updateFace(expr || 'chill', t, faceOpts);
  currentActiveChars.push(c); return c;
}

function placeMonster(x, y, z, rotY, t, opts = {}) {
  MONSTER.root.visible = true;
  MONSTER.root.position.set(x, y, z);
  MONSTER.root.rotation.set(0, rotY, 0);
  MONSTER.poseHorror(t, opts);
  currentActiveChars.push(MONSTER);
  return MONSTER;
}

function updateSceneAt(t) {
  hideAll();
  activeTalkingNow = isSpeakingAt(t);
  for (let i = 0; i < fogSheets.length; i++) {
    fogSheets[i].position.x = -12 + i * 5 + Math.sin(t * 0.28 + i) * 2.2;
  }

  const s0 = SEG.s00_cold_open, s1 = SEG.s01_midnight_drone, s2 = SEG.s02_first_lost_rumor;
  const s3 = SEG.s03_tonight_survivors, s4 = SEG.s04_gary_curfew, s5 = SEG.s05_horror_phase1;
  const drop = SEG.drop_reveal, s6 = SEG.s06_light_comeback, s7 = SEG.s07_sunrise_twist;

  const isCallbackFlash = t >= drop.end && t < (drop.end + 0.36);
  const isSplitHighlight = t >= s5.start && t < (s7.start + 1.05) && !isCallbackFlash;
  let overlayJob = null;

  camera.fov = isSplitHighlight ? 37 : 54;
  camera.aspect = isSplitHighlight ? (W / TOP_H) : (W / H);
  camera.updateProjectionMatrix();

  if (t < s1.start) {
    // --- ACT 0: 4-CLIP COLD-OPEN BEST-MOMENTS RETENTION HOOK (0.00s - ~3.4s!) ---
    const u = clamp((t - s0.start) / Math.max(0.1, s1.start - s0.start));
    const clipIdx = Math.min(3, Math.floor(u * 4));
    const cu = (u * 4) - clipIdx;
    const isShutterFlash = cu < 0.09;

    if (clipIdx === 0) {
      // Clip 1: Pitch-black thin Monster pressing its giant glowing grin against Briggs' dark bedroom window!
      activateBedroom('briggs', 0.22, true, t, 0.0);
      skyDomeMesh.material = skyPitchMat; scene.fog = new THREE.FogExp2('#040712', 0.024);
      hemi.intensity = 0.34; moonLight.intensity = 0.55; rimLight.intensity = 0.65;
      const b = placeChar('briggs', -0.78, 0, 1.35, 0.24, 'horror', t, { lookX: 0.4 }); b.poseTurnInHorror(t);
      placeMonster(0.68, -0.20, -3.72, -0.10, t, { widen: 1.0, reach: 0.72 });
      phoneFaceLight.intensity = 1.1; phoneFaceLight.color.set('#b478ff'); phoneFaceLight.position.set(-0.7, 1.7, 2.3);
      smoothGlideCamera(cu, [-0.10, 2.52, 8.5], [0.0, 2.60, 7.2], [-0.10, 2.25, -1.2], [0.02, 2.45, -2.0], t, -0.022);
    } else if (clipIdx === 1) {
      // Clip 2: Chef Cat hissing inside Gary's bedroom as long pitch-black claws pry the window open!
      activateBedroom('gary', 0.48, true, t, 0.45 + cu * 0.35);
      skyDomeMesh.material = skyNightMat; scene.fog = new THREE.FogExp2('#060b1d', 0.018);
      hemi.intensity = 0.46; moonLight.intensity = 0.85; rimLight.intensity = 0.82;
      const g = placeChar('gary', -0.78, 0, 1.55, 0.24, 'horror', t); g.poseStandingPhone(t, { tremble: 1.0 });
      attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.015, 0.95);
      const cat = CHARS.chefCat; cat.root.visible = true; cat.root.position.set(1.35, 0, 1.35); cat.root.rotation.set(0, -2.5, 0);
      cat.setWinFace(false); cat.tail.rotation.z = Math.sin(t * 20) * 0.48; currentActiveChars.push(cat);
      placeMonster(0.58, -0.15, -3.45 + cu * 0.55, -0.08, t, { widen: 0.95, reach: 0.95 });
      phoneFaceLight.intensity = 2.6; phoneFaceLight.color.set('#68d8ff'); phoneFaceLight.position.set(-0.7, 1.9, 2.4);
      smoothGlideCamera(cu, [0.0, 2.45, 8.4], [-0.10, 2.52, 7.4], [-0.05, 2.20, -1.2], [0.0, 2.30, -1.8], t, 0.022);
    } else if (clipIdx === 2) {
      // Clip 3: Blinding 3D Tetromino Light Spears slamming the pitch-black Monster out Gary's bedroom window!
      activateBedroom('gary', 1.15, false, t, 0.85);
      skyDomeMesh.material = skyNightMat; scene.fog = new THREE.FogExp2('#0b1938', 0.016);
      hemi.intensity = 0.82; moonLight.intensity = 1.45; rimLight.intensity = 1.35;
      const g = placeChar('gary', -1.65, 0, 1.45, 0.32, 'locked_in', t); g.poseStandingPhone(t, { intensity: 1.8, pump: 0.8 });
      attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.015, 3.2);
      placeMonster(0.65 + cu * 0.8, -0.15, -3.65 - cu * 1.4, -0.18, t, { widen: 0.35, recoil: 1.0 });
      for (let i = 0; i < 4; i++) {
        lightBeams[i].visible = true;
        lightBeams[i].position.set(lerp(-1.2, 0.9, (i / 4 + cu) % 1), 2.1 + Math.sin(i * 1.7) * 0.45, lerp(1.0, -3.6, (i / 4 + cu) % 1));
        lightBeams[i].rotation.set(t * 7 + i, t * 8, t * 5);
      }
      phoneFaceLight.intensity = 5.4; phoneFaceLight.color.set('#8cf8ff'); phoneFaceLight.position.set(-1.3, 2.0, 2.1);
      smoothGlideCamera(cu, [-0.5, 2.65, 6.8], [0.25, 2.55, 5.8], [0.0, 2.30, -2.0], [0.4, 2.45, -3.5], t);
    } else {
      // Clip 4: High dramatic aerial sweep over MASSIVE deserted midnight buildings & 12:00 Clocktower (ZERO people outside!)
      SETS.town.visible = true;
      skyDomeMesh.material = skyNightMat; scene.fog = new THREE.FogExp2('#070c1c', 0.014);
      hemi.intensity = 0.56; moonLight.intensity = 1.12; rimLight.intensity = 0.92;
      setStreetLamps(t, 4, true); phoneFaceLight.intensity = 0;
      placeMonster(1.5, 0, -5.5, -0.25, t, { widen: 0.85 }); // ONLY the lone pitch-black monster stands outside!
      smoothGlideCamera(cu, [-14.0, 17.5, 22.0], [-4.0, 12.5, 16.0], [0.0, 5.0, -14.0], [0.5, 3.0, -8.0], t);
    }

    overlayJob = () => {
      drawHorrorVignette(0.62);
      if (isShutterFlash) { ctx.fillStyle = 'rgba(220,244,255,0.28)'; ctx.fillRect(0, 0, W, H); }
    };

  } else if (t < s2.start) {
    // --- ACT 1: MASSIVE DESERTED MIDNIGHT TOWN DRONE (ZERO PEOPLE OUTSIDE!) -> INSIDE GARY'S LOCKED BEDROOM! ---
    const u = clamp((t - s1.start) / Math.max(0.1, s2.start - s1.start));
    if (u < 0.62) {
      // Part A: Sweeping Aerial Drone over towering 3-story Gothic Townhouses, giant Penthouse, 26m Clocktower & EMPTY streets!
      SETS.town.visible = true;
      skyDomeMesh.material = skyNightMat; scene.fog = new THREE.FogExp2('#0a1228', 0.011);
      hemi.intensity = 0.82; moonLight.intensity = 1.52; rimLight.intensity = 1.08;
      setStreetLamps(t, 4, true); phoneFaceLight.intensity = 0;
      // Zero townspeople outside — ONLY the eerie distant pitch-black silhouette lurking alone beneath a streetlamp!
      placeMonster(3.2, 0, -9.2, -0.35, t, { widen: 0.65 });

      const su = easeIO(u / 0.62);
      DRONE_CAM_CURVE.getPoint(su, camera.position);
      DRONE_LOOK_CURVE.getPoint(su, lastFocusPt);
      camera.lookAt(lastFocusPt);
      overlayJob = () => drawHorrorVignette(0.56);
    } else {
      // Part B: Smooth cut INSIDE Gary's locked dark bedroom (bolted door, bed, glowing lamp, parted curtains!)
      const ui = clamp((u - 0.62) / 0.38);
      activateBedroom('gary', 0.82, true, t, 0.0);
      skyDomeMesh.material = skyNightMat; scene.fog = new THREE.FogExp2('#060b1a', 0.018);
      hemi.intensity = 0.44; moonLight.intensity = 0.88; rimLight.intensity = 0.85;

      const g = placeChar('gary', -0.45, 0, 1.65, 0.12, 'panic', t, { lookY: 0.34, talk: activeTalkingNow });
      g.poseStandingPhone(t, { intensity: 0.7, tremble: 0.5 });
      attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.015, 0.95);
      phoneFaceLight.intensity = 2.6; phoneFaceLight.color.set('#68d8ff'); phoneFaceLight.position.set(-0.45, 1.9, 2.5);

      const cat = CHARS.chefCat; cat.root.visible = true;
      cat.root.position.set(1.45, 0, 1.35); cat.root.rotation.set(0, -0.4, 0);
      cat.setWinFace(false); cat.tail.rotation.z = Math.sin(t * 7) * 0.24; currentActiveChars.push(cat);

      smoothGlideCamera(ui, [-1.2, 2.85, 7.6], [-0.2, 2.65, 6.8], [-0.4, 1.85, 0.8], [-0.2, 1.85, 0.5], t);
      overlayJob = () => drawHorrorVignette(0.58);
    }

  } else if (t < s3.start) {
    // --- ACT 2: FIRST PLAYER LOST — INSIDE BRIGGS' LOCKED PENTHOUSE BEDROOM -> WINDOW GRIN! ---
    const isGrinReveal = t >= SYNC.t_rumor_grin;
    activateBedroom('briggs', isGrinReveal ? 0.0 : 0.72, true, t, 0.0);
    skyDomeMesh.material = isGrinReveal ? skyPitchMat : skyNightMat;
    scene.fog = new THREE.FogExp2(isGrinReveal ? '#03050c' : '#080e20', isGrinReveal ? 0.032 : 0.018);
    hemi.intensity = isGrinReveal ? 0.20 : 0.44;
    moonLight.intensity = isGrinReveal ? 0.40 : 0.86;
    rimLight.intensity = isGrinReveal ? 0.52 : 0.85;

    if (!isGrinReveal) {
      const u = clamp((t - s2.start) / Math.max(0.1, SYNC.t_rumor_grin - s2.start));
      const sim = MATCHES.briggsMidnightLoss, lt = clamp(u * (sim.duration - 0.05), 0, sim.duration - 0.05);
      const f = getSimFrame(sim, lt);
      const b = placeChar('briggs', -0.15, 0, 1.55, 0.06, f.p1.over ? 'horror' : 'panic', t, { lookY: 0.36 });
      b.poseStandingPhone(t, { intensity: f.p1.over ? 0.1 : 1.1, mood: f.p1.over ? 'slump' : 'play', tremble: 1.0 });
      // Fair-Play Clue #1: Briggs' screen visibly dims down to almost black right as he loses!
      attachPhoneCloseToHands(PHONES.briggs, b, -0.28, 0.015, lerp(0.58, 0.06, u));
      phoneFaceLight.intensity = lerp(1.9, 0.20, u); phoneFaceLight.color.set('#a868ff'); phoneFaceLight.position.set(-0.15, 1.9, 2.5);

      // Eerie dark silhouette slowly rising outside his bedroom windowpane!
      placeMonster(0.45, lerp(-0.85, -0.25, u), -4.15 + u * 0.4, -0.08, t, { widen: 0.40 + u * 0.45, reach: u * 0.35 });
      smoothGlideCamera(u, [0.45, 2.75, 7.6], [-0.15, 2.65, 6.8], [0.0, 1.15, 0.6], [0.0, 1.25, 0.4], t);
      overlayJob = () => {
        drawHorrorVignette(0.64);
        const a = u > 0.85 ? (1 - (u - 0.85) / 0.15) : 1;
        drawCompact2ScreenOverlay(f, { leftLabel: 'BRIGGS', rightLabel: '???', leftAccent: '#d062ff', rightAccent: '#ff3850', alpha: a });
      };
    } else {
      // Bedside lamp SNAPS DEAD OFF — Pitch-Black Thin Monster presses its GIANT GLOWING GRIN straight against Briggs' window glass!
      const u = clamp((t - SYNC.t_rumor_grin) / Math.max(0.1, s3.start - SYNC.t_rumor_grin));
      const b = placeChar('briggs', -0.78, 0, 1.55, 0.24, 'horror', t, { lookX: 0.48 });
      b.poseTurnInHorror(t);
      DROPPED_PHONE.root.visible = true;
      DROPPED_PHONE.root.position.set(-0.25, 0.04, 2.55); DROPPED_PHONE.root.rotation.set(0, 0.45, 0);
      DROPPED_PHONE.updateScreen(t, 0.06);
      phoneFaceLight.intensity = 0.95; phoneFaceLight.color.set('#7a94ff'); phoneFaceLight.position.set(-0.7, 1.6, 2.6);

      placeMonster(0.68, -0.18, -3.72, -0.08, t, { widen: lerp(0.60, 1.0, u), reach: 0.72 + u * 0.28 });
      smoothGlideCamera(u, [-0.10, 2.58, 8.6], [-0.02, 2.62, 7.4], [-0.08, 2.25, -1.2], [0.02, 2.45, -2.0], t, -0.022 * u);
      overlayJob = () => drawHorrorVignette(0.76);
    }

  } else if (t < s4.start) {
    // --- ACT 3: INSIDE PEARL'S & TOM'S LOCKED BEDROOMS — BRIGHT CLEARS PUSH WINDOW SHADOW BACK (CLUE #2!) ---
    const isTom = t >= SYNC.t_tom_start;
    const u = isTom
      ? clamp((t - SYNC.t_tom_start) / Math.max(0.1, s4.start - SYNC.t_tom_start))
      : clamp((t - s3.start) / Math.max(0.1, SYNC.t_tom_start - s3.start));
    const sim = isTom ? MATCHES.tomSurvive : MATCHES.pearlSurvive;
    const lt = clamp(u * (sim.duration - 0.05), 0, sim.duration - 0.05);
    const f = getSimFrame(sim, lt);
    const brightFlash = f.p1.clrAgo < 0.35 ? (1 - f.p1.clrAgo / 0.35) : 0;

    activateBedroom(isTom ? 'tom' : 'pearl', 0.85 + brightFlash * 0.45, true, t, 0.0);
    skyDomeMesh.material = skyNightMat; scene.fog = new THREE.FogExp2('#081024', 0.018);
    hemi.intensity = 0.54; moonLight.intensity = 0.96; rimLight.intensity = 0.92;

    const key = isTom ? 'tom' : 'pearl';
    const c = placeChar(key, -0.35, 0, 1.65, 0.08, f.p2.over ? 'grin' : (f.p1.danger ? 'panic' : 'focus'), t, { lookY: 0.36 });
    c.poseStandingPhone(t, { intensity: 1.35, pump: brightFlash * 0.7, tremble: f.p2.over ? 0 : 0.45 });
    attachPhoneCloseToHands(PHONES[key], c, -0.28, 0.015, 0.95 + brightFlash * 1.5);
    phoneFaceLight.intensity = 2.8 + brightFlash * 2.8;
    phoneFaceLight.color.set(isTom ? '#ffd858' : '#68f2ff');
    phoneFaceLight.position.set(-0.35, 1.9, 2.6);

    // Fair-Play Clue #2: Shadow peering outside their bedroom window recoils back whenever bright screen light flashes!
    const pushBack = f.p2.over ? 3.2 : brightFlash * 2.0;
    placeMonster(0.75 + pushBack * 0.25, -0.22, -3.85 - pushBack, -0.14, t, { widen: 0.55, recoil: f.p2.over ? 0.9 : brightFlash });

    smoothGlideCamera(u, [isTom ? -0.9 : 0.9, 2.80, 7.6], [0.0, 2.68, 6.8], [0.0, 1.15, 0.6], [0.0, 1.15, 0.4], t);
    overlayJob = () => {
      drawHorrorVignette(0.54 - brightFlash * 0.22);
      const a = u > 0.86 ? (1 - (u - 0.86) / 0.14) : 1;
      drawCompact2ScreenOverlay(f, { leftLabel: isTom ? 'BAKER TOM' : 'MADAM PEARL', rightLabel: '???', leftAccent: isTom ? '#ffd858' : '#ff78aa', rightAccent: '#ff3850', alpha: a });
    };

  } else if (t < s5.start) {
    // --- ACT 4: MIDNIGHT INSIDE GARY'S LOCKED BEDROOM — CHEF CAT HISSES AT WINDOW -> MONSTER ON GLASS! ---
    const isRev = t >= SYNC.t_monster_reveal;
    activateBedroom('gary', isRev ? 0.28 : 0.78, true, t, isRev ? 0.25 : 0.0);
    skyDomeMesh.material = isRev ? skyPitchMat : skyNightMat;
    scene.fog = new THREE.FogExp2(isRev ? '#040610' : '#070e20', isRev ? 0.028 : 0.018);
    hemi.intensity = isRev ? 0.30 : 0.46; moonLight.intensity = isRev ? 0.60 : 0.88; rimLight.intensity = 0.85;

    const g = placeChar('gary', -0.78, 0, 1.65, isRev ? 0.28 : 0.12, isRev ? 'horror' : 'shock', t, {
      lookX: isRev ? 0.55 : 0.0, lookY: isRev ? -0.1 : 0.38, talk: !isRev ? activeTalkingNow : 0,
    });
    if (isRev) g.poseTurnInHorror(t);
    else g.poseStandingPhone(t, { intensity: 0.4, tremble: 0.85 });
    attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.015, 0.95);
    phoneFaceLight.intensity = 2.6; phoneFaceLight.color.set('#58c8ff'); phoneFaceLight.position.set(-0.7, 1.9, 2.5);

    const cat = CHARS.chefCat; cat.root.visible = true;
    const isHiss = t >= SYNC.t_cat_hiss;
    cat.root.position.set(1.25, isHiss ? Math.abs(Math.sin(t * 14)) * 0.14 : 0, 1.45);
    cat.root.rotation.set(0, -2.55, 0);
    cat.setWinFace(false); cat.tail.rotation.z = Math.sin(t * 18) * 0.46; currentActiveChars.push(cat);

    const ur = isRev ? clamp((t - SYNC.t_monster_reveal) / Math.max(0.1, s5.start - SYNC.t_monster_reveal)) : 0;
    placeMonster(lerp(0.95, 0.65, ur), -0.18, lerp(-5.2, -3.62, easeOut(ur)), -0.12, t, {
      widen: lerp(0.50, 1.0, ur), reach: 0.35 + ur * 0.55,
    });

    if (!isRev) {
      const u1 = clamp((t - s4.start) / Math.max(0.1, SYNC.t_monster_reveal - s4.start));
      smoothGlideCamera(u1, [-0.4, 2.65, 8.6], [-0.15, 2.52, 7.8], [-0.2, 1.85, 0.8], [-0.05, 1.95, 0.2], t);
    } else {
      smoothGlideCamera(ur, [-0.15, 2.55, 8.5], [0.0, 2.60, 7.4], [-0.08, 2.22, -1.0], [0.02, 2.40, -1.8], t, 0.022 * ur);
    }
    overlayJob = () => drawHorrorVignette(isRev ? 0.78 : 0.60);

  } else if (isCallbackFlash) {
    // --- 0.35s RAPID CLUE CALLBACK FLASH RIGHT AFTER DEAD SILENCE (BRIGGS' DIM PHONE!) ---
    const cf = clamp((t - drop.end) / 0.36);
    activateBedroom('briggs', 0.25, false, t, 0.0);
    skyDomeMesh.material = skyPitchMat; scene.fog = new THREE.FogExp2('#040712', 0.022);
    hemi.intensity = 0.48; moonLight.intensity = 0.78;
    const b = placeChar('briggs', 0.0, 0, 1.45, 0.0, 'horror', t, { lookY: 0.42 });
    b.poseStandingPhone(t, { mood: 'slump', tremble: 1.0 });
    attachPhoneCloseToHands(PHONES.briggs, b, -0.28, 0.015, 0.06); // Dim dark 1% phone!
    phoneFaceLight.intensity = 1.25; phoneFaceLight.color.set('#a878ff'); phoneFaceLight.position.set(0.3, 2.1, 2.8);
    smoothGlideCamera(cf, [0.45, 2.45, 6.4], [0.25, 2.32, 5.6], [0.0, 2.05, 1.5], [0.0, 2.00, 1.5], t);
    overlayJob = () => {
      ctx.save(); ctx.fillStyle = 'rgba(130, 224, 255, 0.16)'; ctx.fillRect(0, 0, W, H); ctx.restore();
      drawHorrorVignette(0.64);
    };

  } else if (isSplitHighlight) {
    // --- ACT 5 & 6: INTERACTIVE 60 FPS BEDROOM SURVIVAL SHOWDOWN! ---
    const tf = getTourneyFrame(t);
    const inDrop = t >= drop.start && t < drop.end;
    const isP2 = t >= drop.end;
    const isSlomo = tf.speed < 0.95;

    const gFlinch = tf.p1.hitAgo < 0.30 ? (1 - tf.p1.hitAgo / 0.30) : 0;
    const mRecoil = tf.p2.hitAgo < 0.35 ? (1 - tf.p2.hitAgo / 0.35) : 0;
    const gPump   = tf.p1.clrAgo < 0.28 ? (1 - tf.p1.clrAgo / 0.28) : 0;
    const gDrop   = (tf.p1.dropAgo !== undefined && tf.p1.dropAgo < 0.12) ? (1 - tf.p1.dropAgo / 0.12) : 0;

    const p1Prog = clamp((t - s5.start) / Math.max(0.1, drop.start - s5.start));
    const sentProg = clamp((tf.p1.sent || 0) / 13.0);

    // Lamp flickers darker in Phase 1 -> snaps DEAD OFF in drop -> blazes bright in Phase 2!
    const lampStr = inDrop ? 0.0 : (isP2 ? 1.15 : lerp(0.82, 0.06, p1Prog));
    const sashOpen = isP2 ? lerp(0.95, 0.25, sentProg) : lerp(0.15, 1.0, p1Prog);
    activateBedroom('gary', lampStr, !isP2, t, sashOpen);

    skyDomeMesh.material = inDrop ? skyPitchMat : skyNightMat;
    scene.fog = new THREE.FogExp2(inDrop ? '#020308' : (isP2 ? '#0e1d3e' : '#050816'), inDrop ? 0.048 : (isP2 ? 0.014 : 0.026));
    hemi.intensity = inDrop ? 0.12 : (isP2 ? 0.85 : lerp(0.45, 0.18, p1Prog));
    moonLight.intensity = inDrop ? 0.28 : (isP2 ? 1.45 : lerp(0.85, 0.36, p1Prog));
    rimLight.intensity = isP2 ? 1.35 : 0.72;

    let gExpr = 'panic';
    if (tf.p2.over) gExpr = 'hype';
    else if (inDrop) gExpr = 'horror';
    else if (gFlinch > 0.15) gExpr = 'flinch';
    else if (isP2) gExpr = gPump > 0.2 || isSlomo ? 'locked_in' : 'focus';
    else if (tf.p1.danger) gExpr = 'horror';

    const g = placeChar('gary', -1.85, 0, 1.65, 0.26, gExpr, t, { lookY: inDrop ? -0.1 : 0.36 });
    g.poseStandingPhone(t, {
      intensity: isP2 ? 1.85 : 1.05, mood: isP2 ? 'focused' : 'play',
      flinch: gFlinch, pump: gPump, dropTap: gDrop, tremble: isP2 ? 0 : 0.92,
    });
    const screenBright = inDrop ? 0.20 : (isP2 ? 2.6 + gPump * 1.4 : lerp(0.75, 0.16, p1Prog));
    attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.015, screenBright);
    phoneFaceLight.intensity = inDrop ? 0.55 : (isP2 ? 5.2 + gPump * 2.0 : lerp(2.2, 0.45, p1Prog));
    phoneFaceLight.color.set(isP2 ? '#8cf8ff' : '#5298ff');
    phoneFaceLight.position.set(-1.6, 1.9, 2.5);

    const cat = CHARS.chefCat; cat.root.visible = true;
    cat.root.position.set(-3.65, 0, 1.25); cat.root.rotation.set(0, 0.55, 0);
    cat.setWinFace(isP2 || tf.p2.over); cat.tail.rotation.z = Math.sin(t * 14) * 0.42; currentActiveChars.push(cat);

    // MONSTER WINDOW-TO-INTERIOR CREEP: Pries open window & creeps INSIDE Gary's room in P1 -> BLASTED OUT window in P2!
    let monX = 1.4, monY = -0.12, monZ = -3.65;
    if (inDrop) {
      monX = -0.15; monY = 0.0; monZ = -0.55; // Right inside Gary's pitch-black bedroom!
    } else if (!isP2) {
      monX = lerp(1.25, 0.25, p1Prog);
      monY = lerp(-0.18, 0.0, p1Prog);
      monZ = lerp(-3.65, -1.15, p1Prog);
    } else {
      monX = lerp(0.35, 1.85, sentProg) + mRecoil * 0.45;
      monY = lerp(0.0, -0.25, sentProg);
      monZ = lerp(-1.25, -5.85, sentProg) - mRecoil * 0.85;
    }
    const mon = placeMonster(monX, monY, monZ, -0.22, t, {
      widen: inDrop ? 1.0 : (isP2 ? Math.max(0.15, 0.9 - sentProg * 0.7) : lerp(0.55, 1.0, p1Prog)),
      reach: inDrop ? 0.98 : (!isP2 ? lerp(0.35, 0.98, p1Prog) : 0.1),
      recoil: isP2 ? Math.max(mRecoil, tf.p2.over ? 1.0 : 0) : 0,
      creep: !isP2 ? 1.0 : 0.0,
    });
    if (tf.p2.over) {
      mon.root.scale.setScalar(0.76 * Math.max(0.15, 1 - clamp((t - s7.start) / 1.0)));
      showShadowDissolve(t, monX, 0.8, monZ, clamp((t - s7.start) / 1.0));
    }

    let bIdx = 0;
    for (const bolt of (tf.bolts || [])) {
      const bu = clamp((tf.simT - bolt.t0) / Math.max(0.05, bolt.dur));
      const xStart = bolt.from === 1 ? -1.55 : monX;
      const xEnd   = bolt.to === 1 ? -1.85 : monX;
      const zStart = bolt.from === 1 ? 1.55 : monZ;
      const zEnd   = bolt.to === 1 ? 1.55 : monZ;
      for (let k = 0; k < Math.min(2, bolt.count || 1); k++) {
        if (bIdx >= lightBeams.length) break;
        const m = lightBeams[bIdx++];
        const lu = clamp(bu - k * 0.08);
        m.visible = lu > 0.01 && lu < 0.99;
        m.position.set(lerp(xStart, xEnd, lu), 1.9 + Math.sin(lu * Math.PI) * (1.35 + k * 0.30), lerp(zStart, zEnd, lu));
        m.rotation.set(t * 6 + k, t * 7, t * 5);
      }
    }

    if (inDrop) {
      camera.position.set(-0.95, 2.55, 4.9); lastFocusPt.set(-0.85, 2.40, -0.1);
    } else if (isSlomo && tf.focusSide === 1) {
      camera.position.set(-0.45, 2.75, 7.6); lastFocusPt.set(-0.35, 2.25, -1.2);
    } else {
      camera.position.set(Math.sin(t * 0.72) * 0.25, 2.85, 8.2); lastFocusPt.set(0.0, 2.18, -1.2);
    }
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      if (inDrop) { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.44)'; ctx.fillRect(0, 0, W, TOP_H); ctx.restore(); }
      ctx.fillStyle = 'rgba(140,210,255,0.16)'; ctx.fillRect(0, TOP_H, W, 1);

      if (isSlomo) drawSpeedLines(t, '#68f2ff', 0.28, TOP_H, H - TOP_H);

      const zoom = isSlomo ? lerp(1.0, 1.055, (1.0 - tf.speed) / 0.78) : 1.0;
      const shMag = tf.flash ? 10 : (isSlomo ? 3 : 0);
      const sx = shMag * Math.sin(t * 95), sy = shMag * Math.cos(t * 112);

      ctx.save();
      ctx.beginPath(); ctx.rect(0, TOP_H + 16, W, H - TOP_H - 16); ctx.clip();
      ctx.translate(W / 2 + sx, TOP_H + 465 + sy); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -(TOP_H + 465));

      const bY = TOP_H + 48, cell = 38;
      const leftInfo = drawBlockSpinBoard(ctx, tf.p1, tf.simT, {
        x: 24, y: bY, cellSize: cell, accent: '#68f2ff', label: 'GARY',
        showNext: true, showGarbage: true, isSlowMoFocus: isSlomo && tf.focusSide === 1,
        shakeX: gFlinch * Math.sin(t * 90) * 8,
      });
      const rightInfo = drawBlockSpinBoard(ctx, tf.p2, tf.simT, {
        x: 556, y: bY, cellSize: cell, accent: '#ff3850', label: '???',
        showNext: true, showGarbage: true, isSlowMoFocus: isSlomo && tf.focusSide === 2,
        shakeX: mRecoil * Math.sin(t * 90) * 8,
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

      const goWord = SYNC.t_go_word || (s5.start + 0.65);
      if (t >= s5.start && t < goWord + 0.45) {
        const span = Math.max(0.35, goWord - s5.start), dtG = t - s5.start;
        const txt = dtG < span * 0.34 ? '3' : (dtG < span * 0.68 ? '2' : (dtG < span ? '1' : 'SURVIVE!'));
        ctx.save(); ctx.translate(W / 2, TOP_H + 455); ctx.font = `italic 900 ${txt.length > 2 ? 116 : 156}px "Trebuchet MS", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeStyle = 'rgba(4,6,14,0.94)'; ctx.lineWidth = 19;
        ctx.strokeText(txt, 0, 0); ctx.fillStyle = txt === 'SURVIVE!' ? '#ff3850' : '#68f2ff'; ctx.fillText(txt, 0, 0);
        ctx.restore();
      }

      if (tf.flash === 1) {
        ctx.save(); ctx.fillStyle = 'rgba(220,248,255,0.40)'; ctx.fillRect(0, 0, W, H);
        drawSpeedLines(t, '#ffffff', 0.55, TOP_H, H - TOP_H); ctx.restore();
      }
    };

  } else {
    // --- ACT 7: SUNRISE THROUGH GARY'S BEDROOM WINDOW -> BRIGGS' CRACKED PHONE ON WINDOWSILL STINGER! ---
    const isStinger = t >= SYNC.t_phone_stinger;
    if (!isStinger) {
      const v0 = s7.start + 1.05;
      const u = clamp((t - v0) / Math.max(0.1, SYNC.t_phone_stinger - v0));
      activateBedroom('gary', 0.35, false, t, 0.55);
      skyDomeMesh.material = skyDawnMat; scene.fog = new THREE.FogExp2('#c29498', 0.008);
      hemi.intensity = 1.15; moonLight.intensity = 1.85; moonLight.color.set('#ffdcb0'); rimLight.intensity = 1.10;
      phoneFaceLight.intensity = 0;

      const g = placeChar('gary', -0.52, 0, 1.65, 0.10, 'grin', t, { talk: activeTalkingNow });
      g.poseRelief(t);
      const cat = CHARS.chefCat; cat.root.visible = true;
      cat.root.position.set(1.15, 0, 1.75); cat.root.rotation.set(0, -0.32, 0);
      cat.setWinFace(true); cat.tail.rotation.z = Math.sin(t * 9) * 0.34; currentActiveChars.push(cat);

      showShadowDissolve(t, 0.4, 1.6, -4.6, clamp(0.25 + u * 0.75));
      DROPPED_PHONE.root.visible = true;
      DROPPED_PHONE.root.position.set(0.90, 1.42, -2.62); DROPPED_PHONE.root.rotation.set(0.38, 0.03, 0);
      DROPPED_PHONE.updateScreen(t, 0.0);

      smoothGlideCamera(u, [-0.15, 2.65, 8.4], [0.18, 2.50, 7.2], [0.10, 1.90, 0.2], [0.22, 1.85, -0.8], t);
    } else {
      // CHILLING SEAMLESS-LOOP STINGER: Camera pushes straight onto Briggs' cracked phone on Gary's wooden windowsill (clear of center muntin)!
      const uS = clamp((t - SYNC.t_phone_stinger) / Math.max(0.1, DUR - SYNC.t_phone_stinger));
      activateBedroom('gary', 0.08, false, t, 0.55);
      skyDomeMesh.material = skyPitchMat; scene.fog = new THREE.FogExp2('#050814', 0.028);
      hemi.intensity = 0.28; moonLight.intensity = 0.60; moonLight.color.set('#7ea2e0'); rimLight.intensity = 0.55;
      phoneFaceLight.intensity = 2.0 * clamp((uS - 0.10) / 0.25); phoneFaceLight.color.set('#ff3850'); phoneFaceLight.position.set(0.90, 2.3, -2.4);

      DROPPED_PHONE.root.visible = true;
      DROPPED_PHONE.root.position.set(0.90, 1.42, -2.62);
      DROPPED_PHONE.root.rotation.set(0.38, 0.03, 0);
      DROPPED_PHONE.root.scale.setScalar(1.22);
      DROPPED_PHONE.updateScreen(t, uS);

      smoothGlideCamera(uS, [0.90, 2.85, 0.90], [0.90, 2.52, -0.05], [0.90, 1.50, -2.62], [0.90, 1.50, -2.62], t, Math.sin(t * 2.5) * 0.018);
      overlayJob = () => drawHorrorVignette(0.72);
    }
  }
  return { isSplitHighlight, overlayJob };
}

// =============================================================================
// FRAME RENDER + 27-PANEL GATE 2 HORROR QA & ANTI-GHOST SIGHTLINE GUARD
// =============================================================================

function renderFrame(t) {
  const { isSplitHighlight, overlayJob } = updateSceneAt(t);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, GW, GH); renderer.clear();
  if (isSplitHighlight) {
    renderer.setScissorTest(true);
    renderer.setViewport(0, GH - TOP_GH, GW, TOP_GH); renderer.setScissor(0, GH - TOP_GH, GW, TOP_GH);
    renderer.render(scene, camera); renderer.setScissorTest(false);
    ctx.fillStyle = '#070912'; ctx.fillRect(0, 0, W, H);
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
      if (d < 1.45) return { clear: false, reason: `OVERLAP(${a.name}+${b.name} d=${d.toFixed(2)})` };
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
    if (/ShadowDisc|Floor_|SkyDome|VFX_|RoomWall|Prop_Window/i.test(nm)) continue;
    let p = h.object, isSubj = false;
    while (p) { if (/^Char_|^PurrfectPhone_|^Prop_|TownProp_|Set_MidnightTown/i.test(p.name || '')) { isSubj = true; break; } p = p.parent; }
    if (isSubj) continue;
    return { clear: false, hit: nm || 'Prop', dist: +h.distance.toFixed(2), targetDist: +targetDist.toFixed(2) };
  }
  return { clear: true, targetDist: +targetDist.toFixed(2) };
};

window.renderFrameJpg = (t, q = 0.90) => { renderFrame(t); return outCanvas.toDataURL('image/jpeg', q).split(',')[1]; };

window.renderDetailShot = (mode) => {
  hideAll();
  skyDomeMesh.material = skyNightMat; scene.fog = new THREE.FogExp2('#060a18', 0.016);
  hemi.intensity = 0.56; moonLight.intensity = 1.08; moonLight.color.set('#86a8e8'); rimLight.intensity = 1.0;
  camera.fov = 44; camera.aspect = W / H; camera.updateProjectionMatrix();

  const map = {
    monster_fullbody: () => {
      SETS.town.visible = true; setStreetLamps(1.2, 2, false);
      placeMonster(0, 0, 0, 0.14, 1.5, { widen: 0.78, reach: 0.35 });
      camera.position.set(0.6, 2.35, 8.8); lastFocusPt.set(0, 1.95, 0);
    },
    monster_grin_closeup: () => {
      SETS.town.visible = true; skyDomeMesh.material = skyPitchMat; hemi.intensity = 0.22; moonLight.intensity = 0.45;
      placeMonster(0, 0, 0, 0.06, 2.4, { widen: 1.0, reach: 0.65 });
      camera.position.set(0.25, 3.65, 3.35); lastFocusPt.set(0.0, 3.55, 0.15);
    },
    gary_locked_bedroom: () => {
      activateBedroom('gary', 0.85, false, 1.2, 0.20);
      const g = placeChar('gary', -0.78, 0, 1.55, 0.24, 'horror', 1.8); g.poseStandingPhone(1.8, { tremble: 0.8 });
      attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.015, 0.95);
      placeMonster(0.68, -0.18, -3.72, -0.12, 1.8, { widen: 0.95, reach: 0.80 });
      phoneFaceLight.intensity = 2.6; phoneFaceLight.position.set(-0.7, 1.8, 2.4);
      camera.position.set(-0.05, 2.52, 8.6); lastFocusPt.set(-0.05, 2.05, -0.6);
    },
    briggs_penthouse_bedroom: () => {
      activateBedroom('briggs', 0.24, false, 2.0, 0.0); skyDomeMesh.material = skyPitchMat;
      hemi.intensity = 0.36; moonLight.intensity = 0.60;
      const b = placeChar('briggs', -0.78, 0, 1.55, 0.24, 'horror', 2.0); b.poseTurnInHorror(2.0);
      placeMonster(0.68, -0.18, -3.72, -0.08, 2.0, { widen: 1.0, reach: 0.85 });
      phoneFaceLight.intensity = 1.1; phoneFaceLight.color.set('#a868ff'); phoneFaceLight.position.set(-0.7, 1.7, 2.5);
      camera.position.set(-0.05, 2.60, 8.6); lastFocusPt.set(-0.05, 2.25, -1.2);
    },
    deserted_big_buildings: () => {
      SETS.town.visible = true; setStreetLamps(1.2, 4, false);
      hemi.intensity = 0.82; moonLight.intensity = 1.52; rimLight.intensity = 1.08; scene.fog = new THREE.FogExp2('#0a1228', 0.011);
      placeMonster(2.0, 0, -7.5, -0.25, 1.2, { widen: 0.75 });
      camera.position.set(-14.0, 18.0, 22.0); lastFocusPt.set(0, 6.0, -14.0);
    },
    hand_phone_glow: () => {
      activateBedroom('gary', 0.50, false, 1.2, 0.0);
      const g = placeChar('gary', 0, 0, 1.2, 0.38, 'panic', 1.2, { lookY: 0.35 });
      g.poseStandingPhone(1.2, { intensity: 1.2, tremble: 0.6 });
      attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.015, 1.3);
      phoneFaceLight.intensity = 2.8; phoneFaceLight.position.set(0.2, 1.9, 2.3);
      camera.position.set(1.65, 2.25, 4.85); lastFocusPt.set(0.15, 1.92, 1.58);
    },
    windowsill_phone_grin: () => {
      activateBedroom('gary', 0.14, false, 2.2, 0.55); skyDomeMesh.material = skyPitchMat;
      DROPPED_PHONE.root.visible = true; DROPPED_PHONE.root.position.set(0.90, 1.42, -2.62);
      DROPPED_PHONE.root.rotation.set(0.38, 0.03, 0); DROPPED_PHONE.root.scale.setScalar(1.22);
      DROPPED_PHONE.updateScreen(2.2, 0.92);
      camera.position.set(0.90, 2.52, -0.05); lastFocusPt.set(0.90, 1.50, -2.62);
    },
    light_recoil_blast: () => {
      activateBedroom('gary', 1.15, false, 3.2, 0.85);
      placeMonster(0.8, -0.15, -3.85, -0.20, 3.2, { widen: 0.35, recoil: 1.0 });
      for (let i = 0; i < 4; i++) {
        lightBeams[i].visible = true; lightBeams[i].position.set(-0.6 + i * 0.55, 2.2 + Math.sin(i) * 0.35, -0.6 - i * 0.7);
      }
      phoneFaceLight.intensity = 5.2; phoneFaceLight.color.set('#8cf8ff'); phoneFaceLight.position.set(-1.5, 2.2, 1.5);
      camera.position.set(0.0, 2.65, 6.8); lastFocusPt.set(0.3, 2.25, -2.4);
    },
    dawn_bedroom_relief: () => {
      activateBedroom('gary', 0.45, false, 1.4, 0.55);
      skyDomeMesh.material = skyDawnMat; scene.fog = new THREE.FogExp2('#c29498', 0.008);
      hemi.intensity = 1.25; moonLight.intensity = 1.95; moonLight.color.set('#ffdcb0');
      placeChar('gary', -0.52, 0, 1.65, 0.10, 'sparkle', 9.9).poseRelief(1.4);
      CHARS.chefCat.root.visible = true; CHARS.chefCat.root.position.set(1.15, 0, 1.75); CHARS.chefCat.root.rotation.set(0, -0.3, 0); CHARS.chefCat.setWinFace(true);
      camera.position.set(0.15, 2.50, 8.6); lastFocusPt.set(0.15, 1.90, 0.4);
    },
  };
  if (map[mode]) map[mode]();
  camera.lookAt(lastFocusPt);
  return { clear: true };
};

window.renderDetailJpg = (mode, q = 0.92) => {
  window.renderDetailShot(mode);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, GW, GH); renderer.clear();
  renderer.render(scene, camera); ctx.drawImage(glCanvas, 0, 0, GW, GH, 0, 0, W, H);
  return outCanvas.toDataURL('image/jpeg', q).split(',')[1];
};

window.getGate2Picks = () => {
  const s0 = SEG.s00_cold_open, s1 = SEG.s01_midnight_drone, s2 = SEG.s02_first_lost_rumor;
  const s3 = SEG.s03_tonight_survivors, s4 = SEG.s04_gary_curfew, s5 = SEG.s05_horror_phase1;
  const drop = SEG.drop_reveal, s6 = SEG.s06_light_comeback, s7 = SEG.s07_sunrise_twist;
  const sw = SYNC.slomo_windows || [];
  return {
    montage: [
      ['Cold Open Grin Clip',    lerp(s0.start, s1.start, 0.14)],
      ['Cold Open Claws Clip',   lerp(s0.start, s1.start, 0.40)],
      ['Big Deserted Town',      lerp(s1.start, s2.start, 0.25)],
      ['Inside Gary Bedroom',    lerp(s1.start, s2.start, 0.85)],
      ['Briggs Room Dim Loss',   lerp(s2.start, SYNC.t_rumor_grin, 0.72)],
      ['Briggs Window Grin',     lerp(SYNC.t_rumor_grin, s3.start, 0.65)],
      ['Pearl Locked Bedroom',   lerp(s3.start, SYNC.t_tom_start, 0.74)],
      ['Tom Locked Bedroom',     lerp(SYNC.t_tom_start, s4.start, 0.74)],
      ['Gary Window Monster',    lerp(SYNC.t_monster_reveal, s5.start, 0.75)],
    ],
    tournament: [
      ['Survive Countdown',      SYNC.t_go_word + 0.08],
      ['Bedroom Lamp Flicker',   s5.start + 3.2],
      ['Monster Creeping In',    drop.start - 0.30],
      ['Dead Silence Room Grin', drop.start + 0.28],
      ['Dim Phone Flashback',    drop.end + 0.18],
      ['3-Row Light Blast',      sw[0] ? sw[0][1] : s6.start + 4.0],
      ['4-Row Out The Window',   sw[1] ? sw[1][1] : s6.start + 8.0],
      ['Dawn Window Relief',     lerp(s7.start + 1.1, SYNC.t_phone_stinger, 0.55)],
      ['Windowsill Phone Grin',  lerp(SYNC.t_phone_stinger, DUR, 0.75)],
    ],
    details: [
      ['Thin Monster Full Body', 0, 'monster_fullbody'],
      ['Giant Grin Close-Up',    0, 'monster_grin_closeup'],
      ['Gary Locked Bedroom',    0, 'gary_locked_bedroom'],
      ['Briggs Penthouse Room',  0, 'briggs_penthouse_bedroom'],
      ['Deserted Big Buildings', 0, 'deserted_big_buildings'],
      ['Blue Glow Phone Grip',   0, 'hand_phone_glow'],
      ['Windowsill Phone Grin',  0, 'windowsill_phone_grin'],
      ['Light Recoil Blast',     0, 'light_recoil_blast'],
      ['Dawn Bedroom Relief',    0, 'dawn_bedroom_relief'],
    ],
  };
};

// =============================================================================
// ASYNC INIT
// =============================================================================

async function init() {
  try {
    for (const k of ['gary', 'briggs', 'tom', 'pearl']) PHONE_TEX[k] = makePhoneBackTex(k);
    const gltfLoader = new GLTFLoader();
    const loadGlb = (url) => new Promise((res, rej) => gltfLoader.load(
      url, (g) => res(g.scene), undefined, (e) => rej(new Error(`GLB load failed (${url}): ${e && e.message ? e.message : e}`)),
    ));

    const [voResp, simResp] = await Promise.all([
      fetch('/projects/spinblox-midnight/assets/audio/vo-words.json').then((r) => { if (!r.ok) throw new Error('404 vo-words.json'); return r.json(); }),
      fetch('/projects/spinblox-midnight/assets/sim/matches-timeline.json').then((r) => { if (!r.ok) throw new Error('404 matches-timeline.json'); return r.json(); }),
    ]);

    VO_WORDS = voResp.words || [];
    CAP_CHUNKS = buildCaptionChunks(VO_WORDS, 3, 20);
    DUR = Number(voResp.duration || 70.0);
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

    const t_rumor_grin     = findWordT('pitch',   's02_first_lost_rumor', SEG.s02_first_lost_rumor.start + 4.4) - 0.14;
    const t_tom_start      = findWordT('baker',   's03_tonight_survivors', SEG.s03_tonight_survivors.start + 4.0) - 0.18;
    const t_cat_hiss       = findWordT('hissed',  's04_gary_curfew',      SEG.s04_gary_curfew.start + 3.4) - 0.15;
    const t_monster_reveal = findWordT('pressed', 's04_gary_curfew',      SEG.s04_gary_curfew.start + 4.6) - 0.12;
    const t_go_word        = findWordT('survive', 's05_horror_phase1',    SEG.s05_horror_phase1.start + 0.72);
    const t_slomo1_word    = findWordT('three',   's06_light_comeback',   SEG.s06_light_comeback.start + 4.0, true);
    const t_slomo2_word    = findWordT('four',    's06_light_comeback',   SEG.s06_light_comeback.start + 8.0);
    const t_ko_word        = findWordT('knocked', 's07_sunrise_twist',    SEG.s07_sunrise_twist.start + 0.55);
    const t_phone_stinger  = findWordT('wait',    's07_sunrise_twist',    SEG.s07_sunrise_twist.start + 3.2) - 0.14;

    const sf = MATCHES.midnightSurvivalFinal, marks = sf.slomoMarks || [];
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
      t_rumor_grin, t_tom_start, t_cat_hiss, t_monster_reveal, t_go_word, t_phone_stinger,
      p1_anchors, p2_anchors, t_drop_start: SEG.drop_reveal.start, t_drop_end: SEG.drop_reveal.end, slomo_windows,
    };

    const MC = '/projects/blockspin-buffet/assets/models';
    const MH = '/projects/blockspin-house/assets/models';
    const MM = '/projects/spinblox-midnight/assets/models';

    const [
      garyGlb, briggsGlb, tomGlb, pearlGlb, catGlb,
      mansionGlb, penthouseGlb,
      monsterGlb, clockGlb, droppedPhoneGlb, townhouseGlb,
    ] = await Promise.all([
      loadGlb('/assets/characters/king_gary_v4.glb'),
      loadGlb(`${MC}/briggs_critic_v6.glb`),
      loadGlb(`${MC}/baker_tom_v6.glb`),
      loadGlb(`${MC}/madam_pearl_v6.glb`),
      loadGlb(`${MC}/chef_cat_v1.glb`),
      loadGlb(`${MH}/bakery_mansion_v7.glb`),
      loadGlb(`${MH}/briggs_penthouse_v7.glb`),
      loadGlb(`${MM}/midnight_grin_v8.glb`),
      loadGlb(`${MM}/midnight_clocktower_v8.glb`),
      loadGlb(`${MM}/dropped_phone_cracked_v8.glb`),
      loadGlb(`${MM}/tall_midnight_townhouse_v8.glb`),
    ]);

    makeMidnightTownAndBedrooms({ mansion: mansionGlb, penthouse: penthouseGlb }, clockGlb, townhouseGlb);

    MONSTER = wrapMidnightMonster(monsterGlb);
    MONSTER.root.visible = false; scene.add(MONSTER.root);
    DROPPED_PHONE = wrapDroppedPhone(droppedPhoneGlb);

    CHARS.gary    = wrapStandingRig(garyGlb,   'Gary',       'gary',   { skinHex: '#f4d0ae', scale: 0.67, hidePatterns: [/Crown/i], phaseOffset: 0.0 });
    CHARS.briggs  = wrapStandingRig(briggsGlb, 'Briggs',     'briggs', { skinHex: '#efc7a4', scale: 0.69, phaseOffset: 0.9 });
    CHARS.tom     = wrapStandingRig(tomGlb,    'BakerTom',   'tom',    { skinHex: '#f0c8a4', scale: 0.68, phaseOffset: 2.3 });
    CHARS.pearl   = wrapStandingRig(pearlGlb,  'MadamPearl', 'pearl',  { skinHex: '#f5d4bc', scale: 0.67, phaseOffset: 3.1 });
    CHARS.chefCat = wrapChefCat3D(catGlb);
    for (const k of Object.keys(CHARS)) scene.add(CHARS[k].root);

    PHONES.gary   = buildPurrfectPhone3D('gary',   '#68f2ff', 0.92);
    PHONES.briggs = buildPurrfectPhone3D('briggs', '#d062ff', 0.94);
    PHONES.tom    = buildPurrfectPhone3D('tom',    '#ffd858', 0.94);
    PHONES.pearl  = buildPurrfectPhone3D('pearl',  '#ff78aa', 0.92);
    for (const k of Object.keys(PHONES)) { PHONES[k].visible = false; scene.add(PHONES[k]); }

    renderFrame(0.5);
    window.SCENE_READY = true;
  } catch (err) {
    console.error(err);
    window.SCENE_ERROR = String(err && err.stack ? err.stack : err);
  }
}

init();
