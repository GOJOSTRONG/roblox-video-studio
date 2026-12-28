// Episode 7 (v11): "Which Spin Blox Loss Actually Hits Harder? (A, B, C, or D)"
// TRUE 60 FPS Native 1080x1920 Master-Grade Emotional Rollercoaster:
//   - 4 COMPLETELY DISTINCT, ULTRA-DETAILED PBR 3D WORLDS (zero plain houses or bare boxes!):
//       * World A: Cluttered Rainy Gaming Sanctuary (gaming_desk_v11.glb + brick/oak room + bookshelf + rain)
//       * World B: Rain-Drenched Rooftop Cafe Balcony (cafe_bistro_v11.glb + full v7/v8 glowing village skyline!)
//       * World C: Grand Mahogany Memory Attic (trophy_cabinet_v11.glb + memory_desk_v11.glb + Gothic arched
//                  window overlooking royal_sky_castle_v7.glb golden fireworks + moonlight dust motes!)
//       * World D: Bright Sunlit Chesterfield Living Room (plush_lounge_v11.glb + 3D Chef Cat stomping across
//                  the phone onto FORFEIT + parabolic Earth-gravity popping popcorn + Briggs laughing!)
//   - Zero-Oval Expressive 60 FPS Anime-Roblox Face Engine (animated_faces.js)
//   - 100% Pure-Mechanics 60 FPS Spin Blox Boards (choiceA_oneTileSlip + choiceD_catForfeit)
//   - 2048x2048 PCFSoftShadowMap + PBR Bump Maps + 35mm Anti-Banding Film Grain + Lossless PNG Pipe!

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { drawBlockSpinBoard } from './blockspin-engine/renderer.js';
import { drawMorphedFace } from './animated_faces.js';

const W = 1080, H = 1920;
const params = new URLSearchParams(window.location.search);
const GL_SCALE = Math.max(0.5, Math.min(1.0, parseFloat(params.get('glscale') || '1.0') || 1.0));
const FAST_SHADOW = params.get('fastshadow') === '1';
const GL_W = Math.round(W * GL_SCALE), GL_H = Math.round(H * GL_SCALE);

const outCanvas = document.getElementById('out');
outCanvas.width = W; outCanvas.height = H;
const outCtx = outCanvas.getContext('2d', { alpha: false });

const glCanvas = document.createElement('canvas');
glCanvas.width = GL_W; glCanvas.height = GL_H;
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
renderer.setSize(GL_W, GL_H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = FAST_SHADOW ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.14;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0c1424');
const fog = new THREE.FogExp2('#0c1424', 0.014);
scene.fog = fog;

const camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 140);
camera.position.set(0, 2.5, 6.2);

// ==================== HELPERS ====================
const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / Math.max(1e-6, e1 - e0)); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIO = (t) => { const u = clamp(t); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
const frac = (x) => x - Math.floor(x);
const hash1 = (n) => frac(Math.sin(n * 127.1 + 311.7) * 43758.5453);

// ==================== PROCEDURAL PBR CANVAS TEXTURES + BUMP MAPS ====================
function makeTex(w, h, fn, rx = 1, ry = 1, isColor = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}

const woodFloorTex = makeTex(512, 512, (x, w, h) => {
  x.fillStyle = '#5a3b26'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    const y = i * (h / 8);
    x.fillStyle = i % 2 === 0 ? '#65432c' : '#523420';
    x.fillRect(0, y + 2, w, h / 8 - 3);
    x.fillStyle = 'rgba(20,10,5,0.45)'; x.fillRect(0, y, w, 3);
    for (let g = 0; g < 10; g++) {
      x.strokeStyle = 'rgba(255,215,175,0.06)'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(0, y + 6 + g * 6); x.bezierCurveTo(w * 0.35, y + 3 + g * 6, w * 0.65, y + 9 + g * 6, w, y + 6 + g * 6); x.stroke();
    }
  }
}, 4, 4);

const woodBumpTex = makeTex(512, 512, (x, w, h) => {
  x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    const y = i * (h / 8);
    x.fillStyle = '#303030'; x.fillRect(0, y, w, 4);
    for (let g = 0; g < 16; g++) {
      x.fillStyle = g % 2 === 0 ? '#969696' : '#6e6e6e';
      x.fillRect(0, y + 4 + g * 3.6, w, 2);
    }
  }
}, 4, 4, false);

const sunnyWoodTex = makeTex(512, 512, (x, w, h) => {
  x.fillStyle = '#b98856'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    const y = i * (h / 8);
    x.fillStyle = i % 2 === 0 ? '#c49462' : '#af7f4e';
    x.fillRect(0, y + 2, w, h / 8 - 3);
    x.fillStyle = 'rgba(84,48,22,0.34)'; x.fillRect(0, y, w, 3);
  }
}, 4, 4);

const brickWallTex = makeTex(512, 512, (x, w, h) => {
  x.fillStyle = '#2d2430'; x.fillRect(0, 0, w, h);
  const rows = 12, cols = 6, rh = h / rows, cw = w / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 52 + Math.floor(hash1(r * 19 + c * 7) * 28);
      x.fillStyle = `rgb(${shade + 26}, ${shade - 4}, ${shade - 2})`;
      x.fillRect(c * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
    }
  }
}, 3, 2);

const brickBumpTex = makeTex(512, 512, (x, w, h) => {
  x.fillStyle = '#282828'; x.fillRect(0, 0, w, h);
  const rows = 12, cols = 6, rh = h / rows, cw = w / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      x.fillStyle = '#c8c8c8';
      x.fillRect(c * cw + off + 4, r * rh + 4, cw - 8, rh - 8);
    }
  }
}, 3, 2, false);

const cobbleTex = makeTex(512, 512, (x, w, h) => {
  x.fillStyle = '#282c38'; x.fillRect(0, 0, w, h);
  const rows = 8, cols = 8, rh = h / rows, cw = w / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const v = 56 + Math.floor(hash1(r * 31 + c * 13) * 32);
      x.fillStyle = `rgb(${v}, ${v + 4}, ${v + 14})`;
      x.beginPath(); x.roundRect(c * cw + off + 4, r * rh + 4, cw - 8, rh - 8, 8); x.fill();
    }
  }
}, 4, 3);

const damaskWallTex = makeTex(512, 512, (x, w, h) => {
  x.fillStyle = '#182034'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    x.fillStyle = i % 2 === 0 ? 'rgba(28,38,64,0.75)' : 'rgba(18,24,42,0.75)';
    x.fillRect(i * 64, 0, 64, h);
    x.strokeStyle = 'rgba(182,154,96,0.12)'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(i * 64 + 32, 0); x.lineTo(i * 64 + 32, h); x.stroke();
    for (let y = 32; y < h; y += 96) {
      x.fillStyle = 'rgba(198,168,104,0.10)';
      x.beginPath(); x.moveTo(i * 64 + 32, y - 22); x.lineTo(i * 64 + 48, y); x.lineTo(i * 64 + 32, y + 22); x.lineTo(i * 64 + 16, y); x.closePath(); x.fill();
    }
  }
}, 4, 2);

const sunnyWallTex = makeTex(512, 512, (x, w, h) => {
  x.fillStyle = '#f5e8d0'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    x.fillStyle = i % 2 === 0 ? '#f8edd8' : '#efe0c4';
    x.fillRect(i * 64, 0, 64, h);
  }
  x.fillStyle = '#e6d3b2'; x.fillRect(0, h * 0.66, w, h * 0.34);
  x.fillStyle = '#d4bc94'; x.fillRect(0, h * 0.65, w, 12);
}, 3, 1);

const persianRugTex = makeTex(512, 512, (x, w, h) => {
  x.fillStyle = '#6c1f2c'; x.fillRect(0, 0, w, h);
  x.strokeStyle = '#d4a84e'; x.lineWidth = 18; x.strokeRect(22, 22, w - 44, h - 44);
  x.strokeStyle = '#243a54'; x.lineWidth = 12; x.strokeRect(54, 54, w - 108, h - 108);
  x.strokeStyle = '#e2be6c'; x.lineWidth = 6;  x.strokeRect(76, 76, w - 152, h - 152);
  x.fillStyle = '#243a54';
  x.beginPath(); x.moveTo(256, 130); x.lineTo(380, 256); x.lineTo(256, 382); x.lineTo(132, 256); x.closePath(); x.fill();
  x.strokeStyle = '#e8c474'; x.lineWidth = 8; x.stroke();
}, 1, 1);

const tvFinalsTex = makeTex(512, 288, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#122854'); g.addColorStop(0.5, '#1e428c'); g.addColorStop(1, '#2e1658');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = '#ffd84a'; x.font = '900 44px sans-serif'; x.textAlign = 'center';
  x.fillText('$100,000 FINALS', w / 2, 108);
  x.fillStyle = '#68f2ff'; x.font = '800 28px sans-serif';
  x.fillText('SPIN BLOX WORLD STAGE', w / 2, 160);
  x.fillStyle = '#ff4460'; x.beginPath(); x.roundRect(w / 2 - 70, 192, 140, 44, 10); x.fill();
  x.fillStyle = '#ffffff'; x.font = '900 26px sans-serif';
  x.fillText('LIVE NOW', w / 2, 223);
}, 1, 1);

const posterTex = makeTex(256, 384, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#162448'); g.addColorStop(1, '#32184c');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  const cols = ['#40e8ff', '#ff5276', '#ffd84a', '#70ff88', '#b868ff'];
  for (let i = 0; i < 12; i++) {
    x.fillStyle = cols[i % cols.length];
    x.fillRect(28 + (i % 4) * 52, 54 + Math.floor(i / 4) * 52, 44, 44);
  }
  x.fillStyle = '#ffd84a'; x.font = '900 32px sans-serif'; x.textAlign = 'center';
  x.fillText('SPIN BLOX', w / 2, 290);
  x.fillStyle = '#e8f4ff'; x.font = '700 20px sans-serif';
  x.fillText('CHAMPIONSHIP', w / 2, 330);
}, 1, 1);

const catPortraitTex = makeTex(256, 256, (x, w, h) => {
  x.fillStyle = '#fbe9cf'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#3c3a44';
  x.beginPath(); x.roundRect(62, 74, 132, 118, 22); x.fill();
  // Cute ears
  x.beginPath(); x.moveTo(72, 80); x.lineTo(86, 34); x.lineTo(114, 76); x.fill();
  x.beginPath(); x.moveTo(184, 80); x.lineTo(170, 34); x.lineTo(142, 76); x.fill();
  x.fillStyle = '#ffffff'; x.beginPath(); x.arc(102, 126, 12, 0, Math.PI * 2); x.arc(154, 126, 12, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#181822'; x.beginPath(); x.arc(102, 126, 6, 0, Math.PI * 2); x.arc(154, 126, 6, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#ff92a8'; x.beginPath(); x.arc(128, 146, 7, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#e03a48'; x.fillRect(102, 186, 52, 18);
}, 1, 1);

// Diegetic Phone Screen Textures (Option A: 2:14 AM 0 New Messages; Option B: LAST CALL 4 YEARS AGO; Option C: BEGIN!)
function makePhoneScreenTex(mode) {
  return makeTex(256, 448, (x, w, h) => {
    if (mode === 'late_night') {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0a101e'); g.addColorStop(1, '#141e32');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#dce8ff'; x.font = '900 58px sans-serif'; x.textAlign = 'center';
      x.fillText('2:14', w / 2, 148);
      x.fillStyle = '#8aa0c4'; x.font = '700 20px sans-serif';
      x.fillText('AM  •  RAIN', w / 2, 184);
      x.fillStyle = 'rgba(255,255,255,0.08)';
      x.beginPath(); x.roundRect(26, 238, w - 52, 86, 16); x.fill();
      x.fillStyle = '#a8bad8'; x.font = '800 18px sans-serif';
      x.fillText('0 NEW MESSAGES', w / 2, 278);
      x.fillStyle = '#6c7c9a'; x.font = '600 15px sans-serif';
      x.fillText('NO NOTIFICATIONS', w / 2, 306);
    } else if (mode === 'offline') {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#101828'); g.addColorStop(1, '#1a243a');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#2d3a54'; x.beginPath(); x.arc(w / 2, 124, 52, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#667696'; x.lineWidth = 5; x.stroke();
      x.fillStyle = '#e0b892'; x.beginPath(); x.arc(w / 2, 124, 34, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#6c7484'; x.beginPath(); x.arc(w / 2 + 38, 160, 12, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#e6eefc'; x.font = '800 24px sans-serif'; x.textAlign = 'center';
      x.fillText('BEST FRIEND', w / 2, 224);
      x.fillStyle = '#8a9ab8'; x.font = '700 18px sans-serif';
      x.fillText('LAST CALL', w / 2, 272);
      x.fillStyle = '#ffd27a'; x.font = '900 26px sans-serif';
      x.fillText('4 YEARS AGO', w / 2, 308);
      x.fillStyle = '#283248'; x.beginPath(); x.roundRect(38, 348, w - 76, 48, 12); x.fill();
      x.fillStyle = '#70809c'; x.font = '700 18px sans-serif';
      x.fillText('CALL AGAIN?', w / 2, 378);
    } else if (mode === 'press_start') {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0b1222'); g.addColorStop(1, '#14203c');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#9aa8c4'; x.font = '700 20px sans-serif'; x.textAlign = 'center';
      x.fillText('CHAPTER ONE', w / 2, 132);
      x.fillStyle = '#68d4ff'; x.font = '800 22px sans-serif';
      x.fillText('PAUSED ON PAGE 1', w / 2, 174);
      x.fillStyle = '#ffd84a'; x.beginPath(); x.roundRect(36, 228, w - 72, 68, 16); x.fill();
      x.fillStyle = '#121622'; x.font = '900 30px sans-serif';
      x.fillText('BEGIN', w / 2, 272);
      x.fillStyle = 'rgba(255,255,255,0.45)'; x.font = '600 16px sans-serif';
      x.fillText('WAITING FOR YOU...', w / 2, 352);
    } else {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#102458'); g.addColorStop(1, '#1a4288');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      const cols = ['#48e8ff', '#ffd84a', '#ff5470', '#68ff8a'];
      for (let i = 0; i < 16; i++) {
        x.fillStyle = cols[i % cols.length];
        x.fillRect(28 + (i % 4) * 52, 80 + Math.floor(i / 4) * 58, 42, 42);
      }
    }
  }, 1, 1);
}

const phoneTexLate    = makePhoneScreenTex('late_night');
const phoneTexPlay    = makePhoneScreenTex('play');
const phoneTexOffline = makePhoneScreenTex('offline');
const phoneTexStart   = makePhoneScreenTex('press_start');

// ==================== LIGHTING RIG ====================
const hemiLight = new THREE.HemisphereLight('#88b2ec', '#222c44', 0.92);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight('#ffdfb0', 1.55);
keyLight.position.set(5.5, 11.0, 8.0);
keyLight.castShadow = true;
const SM = FAST_SHADOW ? 1024 : 2048;
keyLight.shadow.mapSize.set(SM, SM);
keyLight.shadow.camera.near = 1; keyLight.shadow.camera.far = 42;
keyLight.shadow.camera.left = -12; keyLight.shadow.camera.right = 12;
keyLight.shadow.camera.top = 12; keyLight.shadow.camera.bottom = -12;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight('#68a4f4', 0.65);
fillLight.position.set(-6.0, 4.5, 5.5);
scene.add(fillLight);

const accentLight1 = new THREE.PointLight('#ffbe66', 2.6, 12, 1.5);
const accentLight2 = new THREE.PointLight('#52b4ff', 2.0, 11, 1.6);
const candleLight  = new THREE.PointLight('#ffaa44', 2.4, 8, 1.6);
scene.add(accentLight1, accentLight2, candleLight);

// ==================== CHARACTER WRAPPER (v4/v6 CAST + ZERO-OVAL FACES) ====================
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
    new THREE.CircleGeometry(1.14, 24),
    new THREE.MeshBasicMaterial({ color: '#080c14', transparent: true, opacity: 0.30, depthWrite: false }),
  );
  shDisc.rotation.x = -Math.PI / 2; shDisc.position.y = 0.02; shDisc.name = `ShadowDisc_${name}`;
  root.add(shDisc);

  let faceCtx = null, faceTex = null;
  if (headMesh) {
    const fc = document.createElement('canvas'); fc.width = 512; fc.height = 512;
    faceCtx = fc.getContext('2d');
    faceCtx.fillStyle = skinHex; faceCtx.fillRect(0, 0, 512, 512);
    faceTex = new THREE.CanvasTexture(fc); faceTex.flipY = false; faceTex.colorSpace = THREE.SRGBColorSpace;
    headMesh.material = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.46, metalness: 0.04 });
  }

  const rig = {
    name, charKey, root, holder, gltf: gltfScene, torso, head, headMesh, armL, armR, legL, legR, handSocketL, handSocketR,
    setMorphedFace(exprA, exprB, blendU, t, faceOpts = {}) {
      if (!faceCtx) return;
      drawMorphedFace(faceCtx, charKey, exprA, exprB, blendU, t, { phaseOffset, ...faceOpts });
      faceTex.needsUpdate = true;
    },
    resetPose(t = 0) {
      const breath = Math.sin(t * 2.4 + phaseOffset) * 0.022;
      if (torso) torso.rotation.set(breath, Math.sin(t * 1.1 + phaseOffset) * 0.015, 0);
      if (head) head.rotation.set(-breath * 0.5, Math.sin(t * 0.9 + phaseOffset) * 0.025, 0);
      if (armL) armL.rotation.set(0.06, 0, 0.08);
      if (armR) armR.rotation.set(0.06, 0, -0.08);
      if (legL) legL.rotation.set(0.03, 0.06, -0.02);
      if (legR) legR.rotation.set(-0.03, -0.06, 0.02);
      root.position.y = 0;
    },
    poseStandingPhone(t, optsPose = {}) {
      const { intensity = 1.0, slump = 0, frantic = 0, lookSide = 0, phoneLower = 0 } = optsPose;
      rig.resetPose(t);
      const speed = 13 + intensity * 12 + frantic * 18;
      const tapL = Math.sin(t * speed + phaseOffset);
      const tapR = Math.cos(t * speed * 1.06 + phaseOffset);
      const tapAmp = (0.04 * intensity + frantic * 0.11) * (1 - slump);
      const lift = lerp(-1.22, -0.58, clamp(phoneLower));
      if (torso) {
        torso.rotation.x = lerp(0.06, 0.24, slump) + Math.sin(t * 2.4) * 0.02;
        torso.rotation.z = frantic * Math.sin(t * 36) * 0.04;
      }
      if (armL) armL.rotation.set(lift + tapL * tapAmp,  0.22,  0.14);
      if (armR) armR.rotation.set(lift + tapR * tapAmp, -0.22, -0.14);
      if (head) {
        head.rotation.x = lerp(0.14, 0.34, slump);
        head.rotation.y = lookSide + Math.sin(t * 1.6) * 0.03;
      }
    },
    // Choice C: Tender hesitation — right hand rises halfway toward PRESS START phone, trembles, retreats!
    poseHesitateReach(t, reachAmt = 0) {
      rig.resetPose(t);
      const sigh = Math.sin(t * 1.5) * 0.026;
      const trem = reachAmt > 0.25 ? Math.sin(t * 22) * 0.022 * reachAmt : 0;
      if (torso) torso.rotation.set(0.06 + sigh + reachAmt * 0.08, -0.08 + reachAmt * 0.12, 0);
      if (head) head.rotation.set(0.12 + reachAmt * 0.12, -0.24 + reachAmt * 0.32, 0.04);
      if (armL) armL.rotation.set(0.14, 0.04, 0.10);
      if (armR) armR.rotation.set(lerp(0.12, -0.96, reachAmt) + trem, lerp(0.0, -0.18, reachAmt), lerp(-0.08, -0.04, reachAmt));
    },
    // Choice D: Hilarious panic hands thrown up in disbelief when Chef Cat taps FORFEIT!
    poseComedicDisbelief(t, u = 1) {
      rig.resetPose(t);
      const shake = Math.sin(t * 34) * 0.06 * u;
      if (torso) torso.rotation.set(-0.14 * u, shake * 0.4, shake * 0.8);
      if (head) head.rotation.set(-0.10 * u, shake * 0.9, -shake * 0.5);
      if (armL) armL.rotation.set(lerp(-1.1, -2.55, u) + Math.sin(t * 26) * 0.08, 0.18, 0.52 * u);
      if (armR) armR.rotation.set(lerp(-1.1, -2.55, u) - Math.sin(t * 26) * 0.08, -0.18, -0.52 * u);
      root.position.y = Math.abs(Math.sin(t * 14)) * 0.06 * u;
    },
    // Choice D: Briggs doubling over wheeze-laughing & pointing at Gary!
    poseWheezeLaugh(t) {
      rig.resetPose(t);
      const bob = Math.abs(Math.sin(t * 11));
      if (torso) torso.rotation.set(0.16 + bob * 0.14, 0.08, Math.sin(t * 11) * 0.06);
      if (head) head.rotation.set(-0.14 + bob * 0.12, -0.12, Math.sin(t * 9) * 0.08);
      if (armL) armL.rotation.set(-1.35 + bob * 0.16, 0.48, 0.12); // Pointing straight at Gary!
      if (armR) armR.rotation.set(-0.55, -0.35, -0.45);            // Holding belly laughing!
      root.position.y = bob * 0.05;
    },
    // Distant castle celebration cheering!
    poseCheer(t) {
      rig.resetPose(t);
      const hop = Math.abs(Math.sin(t * 5.2 + phaseOffset));
      if (armL) armL.rotation.set(-2.55 + hop * 0.25, 0, 0.35);
      if (armR) armR.rotation.set(-2.55 + hop * 0.25, 0, -0.35);
      root.position.y = hop * 0.14;
    },
  };
  return rig;
}

function makeHeldPhone(screenTex) {
  const g = new THREE.Group(); g.name = 'HeldPhone';
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.62, 0.052),
    new THREE.MeshStandardMaterial({ color: '#1b2640', roughness: 0.24, metalness: 0.80 }),
  );
  body.castShadow = true; g.add(body);
  // Front glowing display (+Z)
  const scrMat = new THREE.MeshBasicMaterial({ map: screenTex });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.55), scrMat);
  scr.position.z = 0.028; g.add(scr);
  // Realistic sleek metallic backplate with triple-camera sapphire lens island (-Z)!
  const island = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.16, 0.018),
    new THREE.MeshStandardMaterial({ color: '#0e1424', roughness: 0.20, metalness: 0.90 }),
  );
  island.position.set(0.08, 0.19, -0.032); g.add(island);
  const ringMat = new THREE.MeshStandardMaterial({ color: '#7896c8', roughness: 0.20, metalness: 0.92 });
  const lensMat = new THREE.MeshStandardMaterial({ color: '#09152b', roughness: 0.10, metalness: 0.95, emissive: '#183868', emissiveIntensity: 0.7 });
  for (const [lx, ly] of [[0.048, 0.225], [0.048, 0.155], [0.112, 0.190]]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.014, 12), ringMat);
    ring.rotation.x = Math.PI / 2; ring.position.set(lx, ly, -0.042); g.add(ring);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.016, 12), lensMat);
    lens.rotation.x = Math.PI / 2; lens.position.set(lx, ly, -0.044); g.add(lens);
  }
  const glow = new THREE.PointLight('#4cc4ff', 1.4, 3.4, 1.8);
  glow.position.set(0, 0.04, 0.30); g.add(glow);
  g.userData = { scrMat, glow };
  return g;
}

function positionPhoneBetweenHands(phone, rig, forwardOffset = 0.14, faceCamera = false) {
  rig.root.updateMatrixWorld(true);
  const pL = new THREE.Vector3(), pR = new THREE.Vector3();
  if (rig.handSocketL && rig.handSocketR) {
    rig.handSocketL.getWorldPosition(pL);
    rig.handSocketR.getWorldPosition(pR);
  } else {
    rig.root.getWorldPosition(pL); pL.y += 1.3; pR.copy(pL);
  }
  const mid = pL.add(pR).multiplyScalar(0.5);
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(rig.root.quaternion);
  phone.position.copy(mid).addScaledVector(fwd, forwardOffset);
  phone.position.y += 0.03;
  phone.rotation.set(faceCamera ? -0.18 : -0.26, rig.root.rotation.y + (faceCamera ? 0 : Math.PI), 0);
}

// ==================== BUILD THE 4 ULTRA-DETAILED 3D WORLDS ====================
const worldA = new THREE.Group(); worldA.name = 'WorldA_GamingSanctuary';
const worldB = new THREE.Group(); worldB.name = 'WorldB_RainyCafe';
const worldC = new THREE.Group(); worldC.name = 'WorldC_MemoryAttic';
const worldD = new THREE.Group(); worldD.name = 'WorldD_SunlitLounge';
scene.add(worldA, worldB, worldC, worldD);

// Helper: Ornate Mullioned Arched Window Frame (ZERO center bar blocking view!)
function buildFramedWindow(w, h, frameColor = '#3a2418', emissiveTint = '#1a2e4c') {
  const g = new THREE.Group(); g.name = 'WindowFrame';
  const fMat = new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.56 });
  const topB = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.24, 0.34), fMat); topB.position.set(0, h / 2 + 0.08, 0); g.add(topB);
  const botB = new THREE.Mesh(new THREE.BoxGeometry(w + 0.44, 0.22, 0.42), fMat); botB.position.set(0, -h / 2 - 0.08, 0.04); g.add(botB);
  for (const sx of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.22, h + 0.20, 0.32), fMat);
    side.position.set(sx * (w / 2 + 0.09), 0, 0); g.add(side);
  }
  // Translucent rain-streaked glass pane (marked IgnoreRay so sightline sweep never flags it!)
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ color: emissiveTint, transparent: true, opacity: 0.14, depthWrite: false }),
  );
  glass.name = 'IgnoreRay_WindowGlass';
  g.add(glass);
  return g;
}

// Helper: Bookshelf packed with multicolored beveled 3D books!
function buildBookshelf() {
  const g = new THREE.Group(); g.name = 'DetailedBookshelf';
  const oak = new THREE.MeshStandardMaterial({ color: '#4c301e', roughness: 0.62 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.56, 3.20, 0.08), oak); back.position.set(0, 1.60, -0.22); g.add(back);
  for (const sx of [-0.74, 0.74]) {
    const sd = new THREE.Mesh(new THREE.BoxGeometry(0.10, 3.20, 0.48), oak); sd.position.set(sx, 1.60, 0); g.add(sd);
  }
  const bookCols = ['#c8424a', '#3874b8', '#d49a38', '#429662', '#824cb8', '#d86842', '#348e98'];
  for (let s = 0; s < 5; s++) {
    const sy = 0.20 + s * 0.70;
    const sh = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 0.46), oak); sh.position.set(0, sy, 0); g.add(sh);
    if (s < 4) {
      for (let b = 0; b < 7; b++) {
        const bh = 0.36 + hash1(s * 17 + b * 11) * 0.18;
        const bk = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, bh, 0.34),
          new THREE.MeshStandardMaterial({ color: bookCols[(s * 5 + b) % bookCols.length], roughness: 0.72 }),
        );
        bk.position.set(-0.56 + b * 0.185, sy + 0.04 + bh / 2, 0.02);
        bk.rotation.z = (b === 6) ? -0.18 : 0;
        bk.castShadow = true;
        g.add(bk);
      }
    }
  }
  return g;
}

// ==================== ASSEMBLE WORLD A (CLUTTERED RAINY GAMING SANCTUARY) ====================
{
  const fl = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 10),
    new THREE.MeshStandardMaterial({ map: woodFloorTex, bumpMap: woodBumpTex, bumpScale: 0.03, roughness: 0.62 }),
  );
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; fl.name = 'Floor_A'; worldA.add(fl);

  const rug = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.03, 3.2), new THREE.MeshStandardMaterial({ map: persianRugTex, roughness: 0.92 }));
  rug.position.set(0, 0.015, 0.35); rug.receiveShadow = true; worldA.add(rug);

  const brickMat = new THREE.MeshStandardMaterial({ map: brickWallTex, bumpMap: brickBumpTex, bumpScale: 0.05, roughness: 0.84 });
  const wainMat  = new THREE.MeshStandardMaterial({ color: '#3c2618', roughness: 0.64 });
  // Back wall left & right piers flanking the rain window!
  const bL = new THREE.Mesh(new THREE.BoxGeometry(3.8, 6.2, 0.26), brickMat); bL.position.set(-3.4, 3.1, -3.6); worldA.add(bL);
  const bR = new THREE.Mesh(new THREE.BoxGeometry(3.8, 6.2, 0.26), brickMat); bR.position.set( 3.4, 3.1, -3.6); worldA.add(bR);
  const bT = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.5, 0.26), brickMat); bT.position.set( 0.0, 5.45, -3.6); worldA.add(bT);
  const bB = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.6, 0.26), wainMat);  bB.position.set( 0.0, 0.80, -3.6); worldA.add(bB);
  const trimB = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.18, 0.34), wainMat); trimB.position.set(0, 1.62, -3.55); worldA.add(trimB);

  // Side walls (placed wide at ±5.2 so camera NEVER clips!)
  for (const sx of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.24, 6.2, 10.0), brickMat);
    sw.position.set(sx * 5.2, 3.1, 0.8); worldA.add(sw);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.30, 1.4, 10.0), wainMat);
    base.position.set(sx * 5.15, 0.7, 0.8); worldA.add(base);
  }

  // Multi-pane rain window behind gaming desk
  const winA = buildFramedWindow(3.0, 3.0, '#462c1c', '#3c6ca8');
  winA.position.set(0, 3.15, -3.55); worldA.add(winA);

  // Bookshelf left + framed Spin Blox poster right
  const bsA = buildBookshelf(); bsA.position.set(-2.95, 0, -3.15); bsA.rotation.y = 0.22; worldA.add(bsA);
  const pfA = new THREE.Group(); pfA.position.set(2.65, 3.15, -3.42);
  pfA.add(new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.92, 0.08), wainMat));
  const pImg = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.74), new THREE.MeshBasicMaterial({ map: posterTex }));
  pImg.position.z = 0.045; pfA.add(pImg); worldA.add(pfA);

  // Subtle cozy string lights along back wall top
  for (let i = -6; i <= 6; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#ffd278' : '#7ae8ff' }));
    b.position.set(i * 0.62, 4.95 - Math.cos(i * 0.3) * 0.18, -3.40);
    b.name = 'IgnoreRay_Bulb';
    worldA.add(b);
  }
}

// ==================== ASSEMBLE WORLD B (RAIN-DRENCHED ROOFTOP CAFE BALCONY) ====================
const cafeSteamWisps = [];
{
  // Wet reflective cobblestone rooftop terrace!
  const terrace = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.30, 6.2),
    new THREE.MeshStandardMaterial({ map: cobbleTex, bumpMap: cobbleTex, bumpScale: 0.035, roughness: 0.28, metalness: 0.16 }),
  );
  terrace.position.set(0, -0.15, 0.8); terrace.receiveShadow = true; terrace.name = 'Floor_B'; worldB.add(terrace);

  // Warm glowing cafe fairy-light garland arcing between balcony lantern pillars!
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffcf74' });
  for (let i = -8; i <= 8; i++) {
    const u = i / 8;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), bulbMat);
    bulb.position.set(u * 3.35, 3.65 - (1 - u * u) * 0.42, -1.90);
    bulb.name = 'IgnoreRay_CafeBulb';
    worldB.add(bulb);
  }

  // Rising warm cocoa steam wisps ONLY above Gary's left mug (empty right mug stays cold!)
  const steamMat = new THREE.MeshBasicMaterial({ color: '#dce8ff', transparent: true, opacity: 0.24, depthWrite: false });
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.055 + i * 0.012, 8, 8), steamMat.clone());
    sp.name = 'IgnoreRay_Steam';
    worldB.add(sp);
    cafeSteamWisps.push({ mesh: sp, idx: i });
  }
}

// ==================== ASSEMBLE WORLD C (GRAND MAHOGANY MEMORY ATTIC + DISTANT CASTLE) ====================
const dustMotes = [];
const castleFireworks = [];
let pressStartDeskPhone = null;
{
  const flC = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 10),
    new THREE.MeshStandardMaterial({ map: woodFloorTex, bumpMap: woodBumpTex, bumpScale: 0.03, roughness: 0.56 }),
  );
  flC.rotation.x = -Math.PI / 2; flC.receiveShadow = true; flC.name = 'Floor_C'; worldC.add(flC);

  const rugC = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.03, 3.8), new THREE.MeshStandardMaterial({ map: persianRugTex, roughness: 0.92 }));
  rugC.position.set(0, 0.015, -0.35); rugC.receiveShadow = true; worldC.add(rugC);

  const damMat = new THREE.MeshStandardMaterial({ map: damaskWallTex, roughness: 0.78 });
  const beamMat = new THREE.MeshStandardMaterial({ color: '#382016', roughness: 0.58 });

  // Back wall flanking a GRAND tall arched window overlooking the distant golden championship castle!
  const cL = new THREE.Mesh(new THREE.BoxGeometry(3.8, 6.8, 0.28), damMat); cL.position.set(-3.9, 3.4, -3.7); worldC.add(cL);
  const cR = new THREE.Mesh(new THREE.BoxGeometry(3.8, 6.8, 0.28), damMat); cR.position.set( 3.9, 3.4, -3.7); worldC.add(cR);
  const cT = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.4, 0.28), damMat); cT.position.set( 0.0, 6.1, -3.7); worldC.add(cT);
  const cB = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.2, 0.28), beamMat); cB.position.set( 0.0, 0.6, -3.7); worldC.add(cB);
  for (const sx of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.24, 6.8, 10.0), damMat); sw.position.set(sx * 5.6, 3.4, 0.8); worldC.add(sw);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 6.8, 0.38), beamMat); pillar.position.set(sx * 2.15, 3.4, -3.58); worldC.add(pillar);
  }
  const winC = buildFramedWindow(4.0, 4.1, '#3b2216', '#243c6a');
  winC.position.set(0, 3.30, -3.65); worldC.add(winC);

  // Diagonal volumetric moonlight shaft across trophy cabinet & memory desk!
  const beamGeo = new THREE.CylinderGeometry(0.95, 2.35, 7.6, 18, 1, true);
  const moonBeam = new THREE.Mesh(
    beamGeo,
    new THREE.MeshBasicMaterial({ color: '#9ec8ff', transparent: true, opacity: 0.075, side: THREE.DoubleSide, depthWrite: false }),
  );
  moonBeam.position.set(-0.4, 2.7, -1.6);
  moonBeam.rotation.set(0.32, 0, -0.34);
  moonBeam.name = 'IgnoreRay_MoonBeam';
  worldC.add(moonBeam);

  // 70 gently drifting moonlight dust motes!
  const moteMat = new THREE.MeshBasicMaterial({ color: '#ffe5a8', transparent: true, opacity: 0.65 });
  const moteGeo = new THREE.SphereGeometry(0.024, 6, 6);
  for (let i = 0; i < 70; i++) {
    const m = new THREE.Mesh(moteGeo, moteMat);
    m.name = 'IgnoreRay_DustMote';
    worldC.add(m);
    dustMotes.push({
      mesh: m,
      x0: (hash1(i * 13.7) - 0.5) * 5.8,
      y0: 0.6 + hash1(i * 29.3) * 3.8,
      z0: -2.8 + hash1(i * 47.1) * 3.8,
      ph: hash1(i * 61.9) * Math.PI * 2,
    });
  }

  // Antique grandfather pendulum clock on right back wall!
  const clk = new THREE.Group(); clk.name = 'AntiqueClock'; clk.position.set(3.05, 0, -3.25); clk.rotation.y = -0.28;
  clk.add(new THREE.Mesh(new THREE.BoxGeometry(0.84, 3.25, 0.50), beamMat).translateY(1.625));
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.30, 20), new THREE.MeshBasicMaterial({ color: '#f4e6c4' }));
  face.position.set(0, 2.66, 0.26); clk.add(face);
  const handH = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.02), new THREE.MeshBasicMaterial({ color: '#181414' }));
  handH.position.set(0, 2.72, 0.27); handH.rotation.z = -0.6; clk.add(handH);
  const handM = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.02), new THREE.MeshBasicMaterial({ color: '#181414' }));
  handM.position.set(0.06, 2.68, 0.27); handM.rotation.z = -1.4; clk.add(handM);
  worldC.add(clk);

  // Untouched softly glowing PRESS START phone resting cleanly ON TOP of the green leather desk blotter (zero z-clip!)
  pressStartDeskPhone = makeHeldPhone(phoneTexStart);
  pressStartDeskPhone.position.set(0.84, 1.30, -1.46);
  pressStartDeskPhone.rotation.set(-1.38, -0.12, 0.10);
  pressStartDeskPhone.scale.setScalar(1.12);
  worldC.add(pressStartDeskPhone);

  // 55 Distant golden fireworks bursting over the Championship Castle outside the arched window!
  const fwCols = ['#ffd84a', '#ff8e52', '#64ecff', '#fff0a8'];
  const fwGeo = new THREE.SphereGeometry(0.11, 6, 6);
  for (let i = 0; i < 55; i++) {
    const fm = new THREE.Mesh(fwGeo, new THREE.MeshBasicMaterial({ color: fwCols[i % fwCols.length], transparent: true, opacity: 0.9 }));
    fm.name = 'IgnoreRay_Firework';
    worldC.add(fm);
    const burst = i % 3;
    const ang1 = hash1(i * 19.1) * Math.PI * 2;
    const ang2 = (hash1(i * 37.7) - 0.5) * Math.PI;
    castleFireworks.push({
      mesh: fm, burst,
      cx: (burst - 1) * 4.2, cy: 8.6 + (burst % 2) * 1.4, cz: -17.5,
      dx: Math.cos(ang1) * Math.cos(ang2), dy: Math.sin(ang2), dz: Math.sin(ang1) * Math.cos(ang2),
      spd: 2.2 + hash1(i * 53.3) * 1.8,
    });
  }
}

// ==================== ASSEMBLE WORLD D (SUNLIT CHESTERFIELD LIVING ROOM!) ====================
const poppingKernels = [];
{
  const flD = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 10),
    new THREE.MeshStandardMaterial({ map: sunnyWoodTex, bumpMap: woodBumpTex, bumpScale: 0.025, roughness: 0.48 }),
  );
  flD.rotation.x = -Math.PI / 2; flD.receiveShadow = true; flD.name = 'Floor_D'; worldD.add(flD);

  const rugD = new THREE.Mesh(
    new THREE.CylinderGeometry(2.65, 2.65, 0.03, 32),
    new THREE.MeshStandardMaterial({ color: '#e6b868', roughness: 0.90 }),
  );
  rugD.position.set(0, 0.015, 0.25); rugD.receiveShadow = true; worldD.add(rugD);

  const sWallMat = new THREE.MeshStandardMaterial({ map: sunnyWallTex, roughness: 0.72 });
  const trimD = new THREE.MeshStandardMaterial({ color: '#845432', roughness: 0.52 });
  const bw = new THREE.Mesh(new THREE.BoxGeometry(12.0, 6.4, 0.26), sWallMat); bw.position.set(0, 3.2, -3.55); worldD.add(bw);
  for (const sx of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.24, 6.4, 10.0), sWallMat); sw.position.set(sx * 5.4, 3.2, 0.8); worldD.add(sw);
    // Sunlit pleated curtains framing side windows
    const curt = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.2, 1.35), new THREE.MeshStandardMaterial({ color: '#348292', roughness: 0.82 }));
    curt.position.set(sx * 5.15, 2.8, -1.2); worldD.add(curt);
  }

  // Wall-mounted Widescreen TV showing "$100,000 FINALS — LIVE NOW!"
  const tv = new THREE.Group(); tv.name = 'FinalsTV'; tv.position.set(0, 3.05, -3.36);
  tv.add(new THREE.Mesh(new THREE.BoxGeometry(3.26, 1.88, 0.12), new THREE.MeshStandardMaterial({ color: '#1b1e28', roughness: 0.32, metalness: 0.6 })));
  const tvScr = new THREE.Mesh(new THREE.PlaneGeometry(3.04, 1.68), new THREE.MeshBasicMaterial({ map: tvFinalsTex }));
  tvScr.position.z = 0.07; tv.add(tvScr); worldD.add(tv);

  // Cute framed cat portraits flanking the TV!
  for (const sx of [-2.85, 2.85]) {
    const cp = new THREE.Group(); cp.position.set(sx, 2.95, -3.38);
    cp.add(new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.16, 0.08), trimD));
    const im = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.98), new THREE.MeshBasicMaterial({ map: catPortraitTex }));
    im.position.z = 0.046; cp.add(im); worldD.add(cp);
  }

  // 42 Parabolic Earth-gravity bursting 3D popcorn kernels!
  const kGeo = new THREE.SphereGeometry(0.068, 7, 7);
  const kMat = new THREE.MeshStandardMaterial({ color: '#ffe07c', roughness: 0.72 });
  for (let i = 0; i < 42; i++) {
    const k = new THREE.Mesh(kGeo, kMat);
    k.name = 'IgnoreRay_Popcorn';
    k.visible = false;
    worldD.add(k);
    const ang = hash1(i * 17.3) * Math.PI * 2;
    const spd = 0.8 + hash1(i * 41.9) * 2.1;
    poppingKernels.push({
      mesh: k,
      vx: Math.cos(ang) * spd,
      vy: 3.2 + hash1(i * 23.7) * 3.0,
      vz: Math.sin(ang) * spd,
      delay: hash1(i * 71.1) * 0.25,
    });
  }
}

// ==================== SHARED FALLING 3D RAIN STREAKS (WORLDS A, B, C) ====================
const rainGroup = new THREE.Group(); rainGroup.name = 'IgnoreRay_RainGroup'; scene.add(rainGroup);
const rainDrops = [];
{
  const rGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.52, 4);
  const rMat = new THREE.MeshBasicMaterial({ color: '#b6d8ff', transparent: true, opacity: 0.42 });
  for (let i = 0; i < 95; i++) {
    const d = new THREE.Mesh(rGeo, rMat);
    d.name = 'IgnoreRay_Rain';
    d.rotation.z = 0.14;
    rainGroup.add(d);
    rainDrops.push({
      mesh: d,
      x: (hash1(i * 11.3) - 0.5) * 11.5,
      y0: hash1(i * 27.1) * 9.0,
      z: -6.5 + hash1(i * 43.9) * 9.5,
      spd: 8.5 + hash1(i * 59.7) * 4.5,
    });
  }
}

// ==================== GLOBAL LOADED REFERENCES ====================
let garyRig = null, briggsRig = null, zaraRig = null, pearlRig = null, chefCatRoot = null;
let heldPhone = null;
let matchesData = null, voWords = [], SEG = {}, SYNC = {};
let activeTalkingNow = 0;

function updateRain(t, show, zShift = 0) {
  rainGroup.visible = show;
  if (!show) return;
  for (const r of rainDrops) {
    const y = 8.2 - ((r.y0 + t * r.spd) % 9.2);
    r.mesh.position.set(r.x - (8.2 - y) * 0.12, y, r.z + zShift);
  }
}

function updateDustAndFireworks(t) {
  for (const m of dustMotes) {
    m.mesh.position.set(
      m.x0 + Math.sin(t * 0.45 + m.ph) * 0.28,
      m.y0 + Math.sin(t * 0.35 + m.ph * 1.3) * 0.22,
      m.z0 + Math.cos(t * 0.40 + m.ph) * 0.24,
    );
  }
  for (const f of castleFireworks) {
    const cyc = (t * 0.55 + f.burst * 0.33) % 1.0;
    const rad = easeOut(cyc) * f.spd;
    f.mesh.position.set(
      f.cx + f.dx * rad,
      f.cy + f.dy * rad - cyc * cyc * 1.4,
      f.cz + f.dz * rad,
    );
    f.mesh.material.opacity = clamp(Math.sin(cyc * Math.PI) * 1.2, 0, 0.95);
    f.mesh.scale.setScalar(0.6 + (1 - cyc) * 0.7);
  }
  // Soft flickering warm candle point-light on memory desk!
  candleLight.intensity = 2.2 + Math.sin(t * 17.3) * 0.25 + Math.sin(t * 29.1) * 0.15;
}

function updateCafeSteam(t) {
  for (const s of cafeSteamWisps) {
    const cyc = ((t * 0.48 + s.idx / cafeSteamWisps.length) % 1.0);
    s.mesh.position.set(-0.36 + Math.sin(t * 2.0 + s.idx) * 0.06, 1.50 + cyc * 0.65, -0.22);
    s.mesh.material.opacity = Math.sin(cyc * Math.PI) * 0.24;
    s.mesh.scale.setScalar(0.6 + cyc * 1.2);
  }
}

function updatePopcornBurst(age) {
  for (const k of poppingKernels) {
    const dt = age - k.delay;
    if (dt <= 0 || age < 0) { k.mesh.visible = false; continue; }
    k.mesh.visible = true;
    const y = Math.max(0.08, 1.08 + k.vy * dt - 4.905 * dt * dt);
    k.mesh.position.set(-0.38 + k.vx * dt, y, 0.05 + k.vz * dt);
    k.mesh.rotation.set(dt * 8, dt * 6, dt * 5);
  }
}

function hideAllCharacters() {
  for (const r of [garyRig, briggsRig, zaraRig, pearlRig]) if (r) r.root.visible = false;
  if (chefCatRoot) chefCatRoot.visible = false;
  if (heldPhone) heldPhone.visible = false;
}

function placeRig(rig, x, y, z, rotY, exprA, exprB, blendU, t, faceOpts = {}) {
  rig.root.visible = true;
  rig.root.position.set(x, y, z);
  rig.root.rotation.set(0, rotY, 0);
  rig.setMorphedFace(exprA, exprB, blendU, t, { talk: activeTalkingNow, ...faceOpts });
  return rig;
}

// ==================== ACTIVE OVERLAY STATE (CLEAN, ZERO NEON BOXES + SAD CINEMA EFFECTS!) ====================
let overlayState = {
  letter: null,
  subLabel: null,
  matchKey: null,
  matchU: 0,
  p1Label: 'GARY', p2Label: 'BRIGGS',
  showForfeitPopup: false,
  forfeitPressed: false,
  phoneCardMode: null, // 'late_night' | 'offline' | 'press_start'
  vignette: 0.25,
  sadGrade: 0.0,       // 0..1 desaturated cold blue-slate sad cinema wash + falling lens raindrops & bokeh!
  dipBlack: 0.0,       // 0..1 smooth cinema transition dip between Hook/A/B/C1/C2/C3/C4!
  flashWhite: 0.0,     // 0..1 sudden sunny comedy whiplash flash at start of Option D!
};

function dipTransitionAlpha(t, edgeT, halfDur = 0.24) {
  const d = Math.abs(t - edgeT);
  if (d >= halfDur) return 0;
  const u = 1.0 - d / halfDur;
  return u * u * (3 - 2 * u) * 0.92;
}

function getMatchFrame(matchKey, u) {
  const m = matchesData?.[matchKey];
  if (!m || !m.frames?.length) return null;
  const idx = clamp(Math.floor(u * (m.frames.length - 1)), 0, m.frames.length - 1);
  return { m, fr: m.frames[idx] };
}

// ==================== MAIN DETERMINISTIC TIMELINE CHOREOGRAPHY f(t) ====================
let activeTargetPos = new THREE.Vector3(0, 1.85, 0.5);

function setWorldVisibility(active) {
  worldA.visible = (active === 'A');
  worldB.visible = (active === 'B');
  worldC.visible = (active === 'C');
  worldD.visible = (active === 'D');
}

function applyLighting(mode, t) {
  if (mode === 'A') {
    scene.background.set('#0e172a'); fog.color.set('#0e172a'); fog.density = 0.014;
    hemiLight.color.set('#6898d8'); hemiLight.groundColor.set('#261c18'); hemiLight.intensity = 0.90;
    keyLight.color.set('#ffd29c'); keyLight.intensity = 1.48; keyLight.position.set(4.0, 9.0, 7.5);
    fillLight.color.set('#4494f0'); fillLight.intensity = 0.72;
    accentLight1.color.set('#ffbc66'); accentLight1.intensity = 2.8; accentLight1.position.set(-1.3, 2.3, -1.2);
    accentLight2.color.set('#48c8ff'); accentLight2.intensity = 1.9; accentLight2.position.set(0.3, 2.1, -1.4);
    candleLight.intensity = 0.0;
    renderer.toneMappingExposure = 1.16;
  } else if (mode === 'B') {
    scene.background.set('#0d1628'); fog.color.set('#0e182c'); fog.density = 0.022;
    hemiLight.color.set('#5a86c6'); hemiLight.groundColor.set('#1e1824'); hemiLight.intensity = 0.86;
    keyLight.color.set('#ffcc88'); keyLight.intensity = 1.38; keyLight.position.set(-4.5, 8.5, 6.5);
    fillLight.color.set('#487cc8'); fillLight.intensity = 0.68;
    accentLight1.color.set('#ffbe64'); accentLight1.intensity = 3.2; accentLight1.position.set(0.0, 3.2, -1.5);
    accentLight2.color.set('#54a2ff'); accentLight2.intensity = 1.6; accentLight2.position.set(-1.4, 2.0, 1.2);
    candleLight.intensity = 0.0;
    renderer.toneMappingExposure = 1.18;
  } else if (mode === 'C') {
    scene.background.set('#091022'); fog.color.set('#0b1328'); fog.density = 0.016;
    hemiLight.color.set('#6c96dc'); hemiLight.groundColor.set('#201620'); hemiLight.intensity = 0.78;
    keyLight.color.set('#9ec4ff'); keyLight.intensity = 1.18; keyLight.position.set(-5.0, 10.5, 4.0);
    fillLight.color.set('#ffd288'); fillLight.intensity = 0.72;
    accentLight1.color.set('#ffbe66'); accentLight1.intensity = 2.6; accentLight1.position.set(0.0, 7.5, -15.0);
    accentLight2.color.set('#78b4ff'); accentLight2.intensity = 1.8; accentLight2.position.set(-1.8, 3.4, -1.6);
    candleLight.position.set(-0.35, 1.95, -1.85);
    candleLight.intensity = 2.4 + Math.sin(t * 17.3) * 0.25;
    renderer.toneMappingExposure = 1.15;
  } else {
    // Bright cheerful golden sunlit comedy living room (instant rollercoaster contrast!)
    scene.background.set('#8ecbf8'); fog.color.set('#bce0fc'); fog.density = 0.005;
    hemiLight.color.set('#fff8e8'); hemiLight.groundColor.set('#c49868'); hemiLight.intensity = 1.28;
    keyLight.color.set('#fff0cc'); keyLight.intensity = 1.85; keyLight.position.set(5.5, 10.0, 8.5);
    fillLight.color.set('#9cd4ff'); fillLight.intensity = 0.76;
    accentLight1.color.set('#ffe29c'); accentLight1.intensity = 1.8; accentLight1.position.set(0, 3.6, 1.5);
    accentLight2.color.set('#74dcff'); accentLight2.intensity = 0.9; accentLight2.position.set(0, 2.8, -2.2);
    candleLight.intensity = 0.0;
    renderer.toneMappingExposure = 1.18;
  }
}

function setSceneAt(t) {
  hideAllCharacters();
  updatePopcornBurst(-1);
  overlayState = {
    letter: null, subLabel: null, matchKey: null, matchU: 0,
    p1Label: 'GARY — $100K FINAL', p2Label: 'BRIGGS',
    showForfeitPopup: false, forfeitPressed: false,
    phoneCardMode: null, vignette: 0.28, sadGrade: 0.0, dipBlack: 0.0, flashWhite: 0.0,
  };

  activeTalkingNow = 0;
  for (const w of voWords) {
    if (t >= w.start - 0.03 && t <= w.end + 0.04) { activeTalkingNow = 1; break; }
  }

  const tA = SYNC.t_choice_a ?? 9.5;
  const tAShort = SYNC.t_a_short ?? (tA + 5.5);
  const tANotice = SYNC.t_a_notice ?? (tA + 8.5);
  const tB = SYNC.t_choice_b ?? 21.5;
  const tBChair = SYNC.t_b_chair ?? (tB + 5.2);
  const tBCall = SYNC.t_b_call ?? (tB + 9.2);
  const tC1 = SYNC.t_c1 ?? 35.2;
  const tC2 = SYNC.t_c2 ?? 45.5;
  const tC3 = SYNC.t_c3 ?? 54.5;
  const tC4 = SYNC.t_c4 ?? 62.5;
  const tDrop0 = SYNC.t_drop_start ?? 72.5;
  const tDrop1 = SYNC.t_drop_end ?? 73.35;
  const tD = SYNC.t_choice_d ?? 73.35;
  const tCatStep = SYNC.t_cat_step ?? (tD + 4.4);
  const tForfeit = SYNC.t_forfeit ?? (tD + 7.5);
  const dur = SYNC.duration ?? 88.0;

  // Smooth cinematic dip-to-dark transitions across EVERY emotional cut (Hook -> A -> B -> C1 -> C2 -> C3 -> C4)!
  for (const edge of [tA, tB, tC1, tC2, tC3, tC4]) {
    overlayState.dipBlack = Math.max(overlayState.dipBlack, dipTransitionAlpha(t, edge, 0.24));
  }
  // Sudden bright sunny comedy whiplash flash right after the 0.85s dead silence!
  if (t >= tDrop1 && t < tDrop1 + 0.22) {
    overlayState.flashWhite = (1.0 - (t - tDrop1) / 0.22) * 0.88;
  }

  // ==================== BEAT 0: SLOWER REFLECTIVE OPENING QUESTION (HOOK) ====================
  if (t < tA) {
    const u = clamp(t / Math.max(0.1, tA));
    const clip = Math.min(3, Math.floor(u * 4));
    const cu = (u * 4) - clip;
    // Gentle micro-crossfade between the 4 slow preview glimpses!
    if (clip > 0) overlayState.dipBlack = Math.max(overlayState.dipBlack, dipTransitionAlpha(cu, 0.0, 0.14) * 0.72);
    if (clip < 3) overlayState.dipBlack = Math.max(overlayState.dipBlack, dipTransitionAlpha(cu, 1.0, 0.14) * 0.72);
    if (clip === 0) {
      setWorldVisibility('A'); applyLighting('A', t); updateRain(t, true, -2.5);
      placeRig(garyRig, -0.25, 0, 0.35, 0.14, 'sad', 'sad', cu, t, { lookY: 0.25 }).poseStandingPhone(t, { intensity: 0.0, slump: 0.45, phoneLower: 0.45 });
      heldPhone.visible = true; heldPhone.userData.scrMat.map = phoneTexLate;
      positionPhoneBetweenHands(heldPhone, garyRig, 0.14, true);
      camera.position.set(lerp(0.75, 0.25, cu), 2.42, lerp(6.4, 5.8, cu));
      activeTargetPos.set(-0.15, 1.85, -0.25);
      overlayState.letter = 'A'; overlayState.sadGrade = 0.55;
    } else if (clip === 1) {
      setWorldVisibility('B'); applyLighting('B', t); updateRain(t, true, -1.5); updateCafeSteam(t);
      placeRig(garyRig, -1.02, 0, 0.28, 0.48, 'sad', 'heartbroken', cu * 0.6, t, { lookX: 0.48 }).poseStandingPhone(t, { intensity: 0.0, slump: 0.35, phoneLower: 0.4 });
      heldPhone.visible = true; heldPhone.userData.scrMat.map = phoneTexOffline;
      positionPhoneBetweenHands(heldPhone, garyRig, 0.14, true);
      camera.position.set(lerp(0.0, 0.28, cu), 2.52, 7.15);
      activeTargetPos.set(0.05, 1.55, -0.25);
      overlayState.letter = 'B'; overlayState.sadGrade = 0.65;
    } else if (clip === 2) {
      setWorldVisibility('C'); applyLighting('C', t); updateRain(t, true, -3.5); updateDustAndFireworks(t);
      placeRig(garyRig, -0.82, 0, 0.14, 0.34, 'yearning', 'heartbroken', 0.65, t, { lookX: 0.32 }).poseHesitateReach(t, 0.45);
      camera.position.set(lerp(-0.15, 0.45, cu), 2.46, lerp(6.2, 5.6, cu));
      activeTargetPos.set(-0.20, 1.85, -0.85);
      overlayState.letter = 'C'; overlayState.sadGrade = 0.82;
    } else {
      setWorldVisibility('D'); applyLighting('D', t); updateRain(t, false);
      placeRig(garyRig, -0.72, 0, 0.38, 0.14, 'grin', 'grin', 0, t).poseStandingPhone(t, { intensity: 1.4 });
      heldPhone.visible = true; heldPhone.userData.scrMat.map = phoneTexPlay;
      positionPhoneBetweenHands(heldPhone, garyRig, 0.14);
      if (chefCatRoot) { chefCatRoot.visible = true; chefCatRoot.position.set(-1.85, 1.28, -0.95); chefCatRoot.rotation.set(0, 0.6, 0); }
      camera.position.set(0.15, 2.38, lerp(6.6, 6.1, cu));
      activeTargetPos.set(-0.10, 1.78, -0.20);
      overlayState.letter = 'D'; overlayState.sadGrade = 0.0;
    }
    camera.lookAt(activeTargetPos);
    return;
  }

  // ==================== OPTION A: REAL-LIFE 2:14 AM HEARTBREAK (NO GAME YET — FULL-SCREEN CINEMA!) ====================
  if (t < tB) {
    setWorldVisibility('A'); applyLighting('A', t); updateRain(t, true, -2.5);
    const u = clamp((t - tA) / Math.max(0.1, tB - tA));
    const fallShortU = smoothstep(tAShort - 0.3, tAShort + 1.8, t);
    const noticeU = smoothstep(tANotice - 0.5, tANotice + 1.8, t);

    placeRig(garyRig, -0.22, 0, 0.36, lerp(0.14, 0.04, fallShortU), 'worried', 'heartbroken', smoothstep(0.10, 0.72, u), t, {
      lookY: lerp(0.22, 0.44, fallShortU),
      eyesClosed: noticeU * 0.88,
    }).poseStandingPhone(t, {
      intensity: 0.0,
      slump: lerp(0.28, 0.94, fallShortU),
      phoneLower: lerp(0.24, 0.82, fallShortU),
    });

    heldPhone.visible = true; heldPhone.userData.scrMat.map = phoneTexLate;
    positionPhoneBetweenHands(heldPhone, garyRig, 0.14, true);

    // Telling visual impact: starts framing the late-night lamp-lit rainy oak desk & energy cans,
    // then slowly pushes into Gary's exhausted tearful face on "fall one step short... barely even notice"!
    camera.position.set(lerp(0.82, -0.05, easeIO(u)), lerp(2.50, 2.34, easeIO(u)), lerp(6.45, 4.35, easeIO(u)));
    activeTargetPos.set(lerp(-0.10, -0.20, easeIO(u)), lerp(1.75, 2.08, easeIO(u)), lerp(-0.35, 0.32, easeIO(u)));
    camera.lookAt(activeTargetPos);

    overlayState.letter = 'A';
    if (t >= tAShort - 0.2) overlayState.phoneCardMode = 'late_night';
    overlayState.sadGrade = lerp(0.45, 0.78, fallShortU);
    overlayState.vignette = lerp(0.32, 0.52, noticeU);
    return;
  }

  // ==================== OPTION B: REAL-LIFE DRIFTING APART FROM CLOSEST FRIEND (EMPTY CAFE CHAIR!) ====================
  if (t < tC1) {
    setWorldVisibility('B'); applyLighting('B', t); updateRain(t, true, -1.6); updateCafeSteam(t);
    const u = clamp((t - tB) / Math.max(0.1, tC1 - tB));
    const lookEmptyU = smoothstep(tBChair - 0.5, tBChair + 2.0, t);
    const callU = smoothstep(tBCall - 0.4, tBCall + 1.8, t);

    placeRig(garyRig, -1.02, 0, 0.28, lerp(0.32, 0.74, lookEmptyU), 'sad', 'heartbroken', smoothstep(0.20, 0.82, u), t, {
      lookX: lerp(0.08, 0.64, lookEmptyU),
      lookY: lerp(0.24, 0.04, lookEmptyU),
    }).poseStandingPhone(t, {
      intensity: 0.0, slump: 0.26 + lookEmptyU * 0.40, phoneLower: lerp(0.14, 0.78, callU),
    });

    heldPhone.visible = true; heldPhone.userData.scrMat.map = phoneTexOffline;
    positionPhoneBetweenHands(heldPhone, garyRig, 0.14, true);

    // Wide rain-lit balcony framing BOTH Gary's full face AND the empty scarf-draped chair & cold cocoa!
    camera.position.set(lerp(-0.08, 0.26, easeIO(u)), lerp(2.58, 2.38, easeIO(u)), lerp(7.45, 6.85, easeIO(u)));
    activeTargetPos.set(lerp(0.02, 0.16, easeIO(u)), lerp(1.62, 1.48, easeIO(u)), -0.25);
    camera.lookAt(activeTargetPos);

    overlayState.letter = 'B';
    if (t >= tBCall - 0.4) overlayState.phoneCardMode = 'offline';
    overlayState.sadGrade = lerp(0.58, 0.82, lookEmptyU);
    overlayState.vignette = 0.46;
    return;
  }

  // ==================== OPTION C: 4 LINKED SAD SCENES (GRIEF OF LOST POTENTIAL & MISSED OPPORTUNITIES!) ====================
  if (t < tDrop1) {
    setWorldVisibility('C'); applyLighting('C', t); updateRain(t, true, -4.0); updateDustAndFireworks(t);
    const inSilence = (t >= tDrop0);

    // Distant golden castle celebration silhouettes far outside the arched window
    if (briggsRig) { briggsRig.root.scale.setScalar(0.30); placeRig(briggsRig, -1.0, 0.6, -14.8, 0.2, 'grin', 'laugh', 0.8, t).poseCheer(t); }
    if (zaraRig)   { zaraRig.root.scale.setScalar(0.30);   placeRig(zaraRig,    0.0, 0.6, -15.0, 0.0, 'grin', 'laugh', 0.6, t).poseCheer(t); }
    if (pearlRig)  { pearlRig.root.scale.setScalar(0.30);  placeRig(pearlRig,   1.0, 0.6, -14.8, -0.2, 'grin', 'laugh', 0.7, t).poseCheer(t); }

    if (pressStartDeskPhone) {
      pressStartDeskPhone.userData.glow.intensity = 1.4 + Math.sin(t * 3.8) * 0.65;
    }

    if (t < tC2) {
      // SCENE C1 ("I will start tomorrow"): Unopened wax-sealed golden invites, slipping hourglass sand & flickering candle!
      const s1 = clamp((t - tC1) / Math.max(0.1, tC2 - tC1));
      placeRig(garyRig, -0.88, 0, 0.12, 0.42, 'sad', 'yearning', s1, t, { lookX: 0.35, lookY: 0.24 }).poseHesitateReach(t, 0.0);
      camera.position.set(lerp(1.55, 0.78, easeIO(s1)), lerp(2.26, 2.16, easeIO(s1)), lerp(2.65, 1.35, easeIO(s1)));
      activeTargetPos.set(lerp(0.55, 0.62, easeIO(s1)), lerp(1.48, 1.36, easeIO(s1)), -1.48);
      overlayState.sadGrade = 0.85;
      overlayState.vignette = 0.50;
    } else if (t < tC3) {
      // SCENE C2 ("watching everyone else live the dream"): Gary in cold blue shadow beside arched rainy window + golden fireworks!
      const s2 = clamp((t - tC2) / Math.max(0.1, tC3 - tC2));
      placeRig(garyRig, -0.78, 0, 0.18, 0.28, 'yearning', 'heartbroken', smoothstep(0.15, 0.85, s2), t, { lookX: 0.22, lookY: -0.06 }).poseHesitateReach(t, 0.0);
      camera.position.set(lerp(-0.35, 0.25, easeIO(s2)), lerp(2.44, 2.48, easeIO(s2)), lerp(5.45, 4.75, easeIO(s2)));
      activeTargetPos.set(lerp(-0.32, -0.15, easeIO(s2)), lerp(2.08, 2.12, easeIO(s2)), lerp(-0.55, -2.20, easeIO(s2)));
      overlayState.sadGrade = 0.92;
      overlayState.vignette = 0.52;
    } else if (t < tC4) {
      // SCENE C3 ("doors too scared to knock on... trophies collecting dust"): Mahogany trophy cabinet & drifting moonlight dust motes!
      const s3 = clamp((t - tC3) / Math.max(0.1, tC4 - tC3));
      placeRig(garyRig, -0.55, 0, 0.45, -0.55, 'heartbroken', 'heartbroken', 1.0, t, { lookX: -0.35 }).poseHesitateReach(t, 0.0);
      camera.position.set(lerp(-0.15, -0.68, easeIO(s3)), lerp(2.58, 2.38, easeIO(s3)), lerp(4.15, 2.65, easeIO(s3)));
      activeTargetPos.set(lerp(-1.95, -2.35, easeIO(s3)), lerp(2.25, 2.15, easeIO(s3)), -2.35);
      overlayState.sadGrade = 0.95;
      overlayState.vignette = 0.54;
    } else if (!inSilence) {
      // SCENE C4 ("mourning the person you could have become... brave enough to begin"): Gary's tearful face + trembling reaching hand!
      const s4 = clamp((t - tC4) / Math.max(0.1, tDrop0 - tC4));
      const reach = s4 < 0.62 ? easeOut(s4 / 0.62) : lerp(1.0, 0.10, easeIO((s4 - 0.62) / 0.38));
      placeRig(garyRig, -0.82, 0, 0.14, lerp(0.32, 0.54, s4), 'heartbroken', 'heartbroken', 1.0, t, {
        lookX: lerp(0.24, 0.44, s4),
        lookY: lerp(0.06, 0.28, s4),
      }).poseHesitateReach(t, reach);
      camera.position.set(lerp(0.50, 0.85, easeIO(s4)), lerp(2.42, 2.30, easeIO(s4)), lerp(5.45, 4.95, easeIO(s4)));
      activeTargetPos.set(lerp(-0.36, -0.24, easeIO(s4)), lerp(1.90, 1.76, easeIO(s4)), lerp(-0.15, -0.55, easeIO(s4)));
      if (s4 > 0.68) overlayState.phoneCardMode = 'press_start';
      overlayState.sadGrade = 1.0;
      overlayState.vignette = 0.56;
    } else {
      // 0.85s EXACT 0.000000 RMS DEAD SILENCE: Haunting push-in on untouched blinking BEGIN phone & wax envelopes!
      const su = clamp((t - tDrop0) / Math.max(0.05, tDrop1 - tDrop0));
      placeRig(garyRig, -0.82, 0, 0.14, 0.54, 'heartbroken', 'heartbroken', 1.0, t).poseHesitateReach(t, 0.08);
      camera.position.set(lerp(0.92, 0.84, su), lerp(2.08, 1.94, su), lerp(0.65, 0.25, su));
      activeTargetPos.set(0.74, 1.28, -1.48);
      overlayState.phoneCardMode = 'press_start';
      overlayState.sadGrade = 1.0;
      overlayState.vignette = 0.60;
    }
    camera.lookAt(activeTargetPos);
    overlayState.letter = 'C';
    return;
  }

  // ==================== OPTION D: SUDDEN HILARIOUS SPIN BLOX COMEDY WHIPLASH! ====================
  setWorldVisibility('D'); applyLighting('D', t); updateRain(t, false);
  const catWalkU = smoothstep(tCatStep - 0.3, tForfeit + 0.1, t);
  const postForfeit = smoothstep(tForfeit - 0.05, tForfeit + 0.45, t);
  const popcornAge = t - (tForfeit + 0.02);
  if (popcornAge > 0) updatePopcornBurst(popcornAge);

  if (briggsRig) briggsRig.root.scale.setScalar(0.54);

  const garyPanic = smoothstep(tCatStep + 0.4, tForfeit + 0.25, t);
  const g = placeRig(
    garyRig, -0.78, 0, 0.38, lerp(0.16, 0.06, postForfeit),
    garyPanic < 0.4 ? 'grin' : 'panic',
    postForfeit > 0.5 ? 'horror' : 'panic',
    postForfeit > 0.5 ? smoothstep(0.45, 0.95, postForfeit) : garyPanic,
    t,
    { lookY: postForfeit > 0.4 ? 0.12 : 0.26 },
  );
  if (postForfeit > 0.35) {
    g.poseComedicDisbelief(t, postForfeit);
  } else {
    g.poseStandingPhone(t, { intensity: 1.6, frantic: garyPanic * 0.9 });
  }

  heldPhone.visible = true; heldPhone.userData.scrMat.map = phoneTexPlay;
  if (postForfeit < 0.35) {
    positionPhoneBetweenHands(heldPhone, garyRig, 0.14);
  } else {
    heldPhone.position.set(0.05, 0.68, 1.12);
    heldPhone.rotation.set(-Math.PI / 2, 0.10, 0.06);
  }

  if (chefCatRoot) {
    chefCatRoot.visible = true;
    if (t < tCatStep - 0.3) {
      chefCatRoot.position.set(-1.88, 1.28, -0.95);
      chefCatRoot.rotation.set(0, 0.65, 0);
    } else if (t < tForfeit + 0.35) {
      const stride = Math.abs(Math.sin(t * 22)) * 0.14;
      chefCatRoot.position.set(
        lerp(-1.60, -0.35, easeIO(catWalkU)),
        lerp(1.28, 1.52, Math.sin(catWalkU * Math.PI)) + stride,
        lerp(-0.45, 0.95, easeIO(catWalkU)),
      );
      chefCatRoot.rotation.set(0, lerp(0.95, 0.18, catWalkU), Math.sin(t * 20) * 0.08);
    } else {
      chefCatRoot.position.set(0.06, 0.68, 1.15);
      chefCatRoot.rotation.set(0, Math.sin(t * 3.0) * 0.10, Math.sin(t * 5.0) * 0.04);
    }
  }

  if (briggsRig && postForfeit > 0.15) {
    const enterU = easeOut(smoothstep(tForfeit + 0.10, tForfeit + 0.85, t));
    placeRig(briggsRig, lerp(3.4, 1.32, enterU), 0, 0.42, -0.42, 'laugh', 'laugh', 1.0, t).poseWheezeLaugh(t);
  }

  camera.position.set(lerp(0.05, 0.18, postForfeit), lerp(2.55, 2.48, postForfeit), lerp(6.85, 6.75, postForfeit));
  activeTargetPos.set(lerp(-0.15, 0.16, postForfeit), lerp(1.18, 1.22, postForfeit), 0.20);
  camera.lookAt(activeTargetPos);

  overlayState.letter = 'D';
  overlayState.matchKey = 'choiceD_catForfeit';
  const forfeitFrac = 0.72;
  overlayState.matchU = t < tForfeit
    ? lerp(0.05, forfeitFrac, clamp((t - tD) / Math.max(0.1, tForfeit - tD)))
    : lerp(forfeitFrac, 1.0, clamp((t - tForfeit) / Math.max(0.1, dur - tForfeit)));
  overlayState.p1Label = 'GARY — $100K FINAL';
  overlayState.p2Label = 'BRIGGS';
  overlayState.showForfeitPopup = (t >= tForfeit - 0.65 && t <= tForfeit + 2.8);
  overlayState.forfeitPressed = (t >= tForfeit);
  overlayState.vignette = 0.10;
  overlayState.sadGrade = 0.0;
}

// ==================== CLEAN 2D COMPOSITING OVERLAY (ZERO NEON CONTAINERS!) ====================
// Precomputed subtle 35mm anti-banding cinema grain tile (avoids H.264 shadow banding & elevates fidelity!)
const grainCanvas = document.createElement('canvas'); grainCanvas.width = 256; grainCanvas.height = 256;
{
  const gx = grainCanvas.getContext('2d');
  const img = gx.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + Math.round((hash1(i * 0.37) - 0.5) * 44);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 16;
  }
  gx.putImageData(img, 0, 0);
}

function drawSadAtmosphereEffects(ctx, t, sadAmt) {
  if (sadAmt <= 0.02) return;
  ctx.save();
  // 1. Melancholic desaturated cool blue-slate cinema grade wash!
  ctx.fillStyle = `rgba(12, 24, 52, ${(sadAmt * 0.24).toFixed(3)})`;
  ctx.fillRect(0, 0, W, H);

  // 2. Soft falling rain streaks & melancholic blurred teardrop bokeh orbs gliding slowly down the lens!
  ctx.strokeStyle = `rgba(176, 214, 255, ${(sadAmt * 0.16).toFixed(3)})`;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 24; i++) {
    const rx = hash1(i * 19.7) * W;
    const spd = 480 + hash1(i * 31.3) * 380;
    const ry = ((hash1(i * 47.9) * H + t * spd) % (H + 220)) - 110;
    const len = 38 + hash1(i * 13.1) * 58;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - len * 0.16, ry + len); ctx.stroke();
  }

  // 3. Soft out-of-focus glistening lens raindrop bokehs along edges (never blocking faces!)
  for (let i = 0; i < 14; i++) {
    const side = (i % 2 === 0) ? (0.04 + hash1(i * 17.3) * 0.18) : (0.78 + hash1(i * 23.1) * 0.18);
    const bx = side * W;
    const by = ((hash1(i * 61.7) * H + t * (26 + (i % 4) * 14)) % (H + 140)) - 70;
    const br = 12 + hash1(i * 41.9) * 26;
    const g = ctx.createRadialGradient(bx, by, 1, bx, by, br);
    g.addColorStop(0, `rgba(210, 232, 255, ${(sadAmt * 0.22).toFixed(3)})`);
    g.addColorStop(0.65, `rgba(120, 172, 238, ${(sadAmt * 0.10).toFixed(3)})`);
    g.addColorStop(1, 'rgba(120, 172, 238, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawCleanOverlays(ctx, t) {
  // 0. Sad cinematic atmosphere grade + falling raindrop lens bokehs (Options A, B, and full Option C!)
  drawSadAtmosphereEffects(ctx, t, overlayState.sadGrade);

  // 1. Subtle cinematic edge vignette
  if (overlayState.vignette > 0.01) {
    const vg = ctx.createRadialGradient(W / 2, H * 0.44, W * 0.22, W / 2, H * 0.50, H * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(4,8,18,${overlayState.vignette.toFixed(3)})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  // 2. Minimal, container-less floating Option Letter badge at upper-left (ZERO neon boxes!)
  if (overlayState.letter) {
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const isD = overlayState.letter === 'D';
    ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
    ctx.font = '800 34px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = isD ? '#ffd84a' : '#c8dcf8';
    ctx.fillText('OPTION', 66, 98);
    ctx.font = '900 118px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = isD ? '#ffef78' : '#ffffff';
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(10,14,26,0.78)';
    ctx.strokeText(overlayState.letter, 64, 130);
    ctx.fillText(overlayState.letter, 64, 130);
    ctx.restore();
  }

  // 3. Clean Diegetic Phone-Screen Callouts (Option A: 2:14 AM 0 New Messages; Option B: LAST CALL 4 YEARS AGO; Option C: BEGIN)
  if (overlayState.phoneCardMode) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4;
    if (overlayState.phoneCardMode === 'late_night') {
      ctx.font = '800 34px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#a8bee0';
      ctx.fillText('2:14 AM', W / 2, 1350);
      ctx.font = '900 48px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#dceaff';
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(8,12,24,0.86)';
      ctx.strokeText('0 NEW MESSAGES', W / 2, 1410);
      ctx.fillText('0 NEW MESSAGES', W / 2, 1410);
    } else if (overlayState.phoneCardMode === 'offline') {
      ctx.font = '800 32px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#b4c6e4';
      ctx.fillText('BEST FRIEND', W / 2, 1350);
      ctx.font = '900 50px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#ffd480';
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(8,12,24,0.85)';
      ctx.strokeText('LAST CALL: 4 YEARS AGO', W / 2, 1412);
      ctx.fillText('LAST CALL: 4 YEARS AGO', W / 2, 1412);
    } else if (overlayState.phoneCardMode === 'press_start') {
      const pulse = 0.65 + 0.35 * Math.sin(t * 4.2);
      ctx.globalAlpha = pulse;
      ctx.font = '900 54px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#ffe278';
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(8,12,24,0.88)';
      ctx.strokeText('BEGIN', W / 2, 1400);
      ctx.fillText('BEGIN', W / 2, 1400);
    }
    ctx.restore();
  }

  // 4. Native 60 FPS Dual Pure-Mechanics Spin Blox Board (Choice A & Choice D!)
  if (overlayState.matchKey) {
    const mf = getMatchFrame(overlayState.matchKey, overlayState.matchU);
    if (mf) {
      const fr = mf.fr;
      const nowT = Number.isFinite(fr.t) ? fr.t : 0;
      const y0 = 1045, cell = 28;
      const lInfo = drawBlockSpinBoard(ctx, fr.p1, nowT, {
        x: 30, y: y0, cellSize: cell,
        accent: overlayState.letter === 'D' ? '#ffd84a' : '#58e8ff',
        label: overlayState.p1Label, showNext: true, showGarbage: true,
        shakeX: (fr.p1.hitAgo !== undefined && fr.p1.hitAgo < 0.25) ? Math.sin(t * 90) * 7 : 0,
      });
      const rInfo = drawBlockSpinBoard(ctx, fr.p2, nowT, {
        x: 552, y: y0, cellSize: cell,
        accent: overlayState.letter === 'D' ? '#b868ff' : '#ff4d68',
        label: overlayState.p2Label, showNext: true, showGarbage: true,
        shakeX: (fr.p2.hitAgo !== undefined && fr.p2.hitAgo < 0.25) ? Math.sin(t * 90) * 7 : 0,
      });
      // Glowing 60 FPS attack bolts arcing between the two live boards!
      for (const bolt of (fr.bolts || [])) {
        const bu = clamp((nowT - bolt.t0) / Math.max(0.05, bolt.dur || 0.42));
        const x0 = bolt.from === 1 ? lInfo.wellCenterX : rInfo.wellCenterX;
        const x1 = bolt.from === 1 ? rInfo.wellCenterX : lInfo.wellCenterX;
        const yB0 = lInfo.wellCenterY, yB1 = rInfo.wellCenterY;
        const bx = lerp(x0, x1, bu), by = lerp(yB0, yB1, bu) - Math.sin(bu * Math.PI) * 115;
        ctx.save(); ctx.strokeStyle = bolt.color || '#68f2ff'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(lerp(x0, x1, Math.max(0, bu - 0.16)), lerp(yB0, yB1, Math.max(0, bu - 0.16)) - Math.sin(Math.max(0, bu - 0.16) * Math.PI) * 115);
        ctx.lineTo(bx, by); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Comedic Choice D in-game FORFEIT popup when Chef Cat stomps on the screen!
      if (overlayState.showForfeitPopup) {
        const px = 210, py = 1170, pw = 660, ph = 240;
        ctx.save();
        ctx.fillStyle = 'rgba(18, 22, 36, 0.94)';
        ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 26); ctx.fill();
        ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 5; ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff'; ctx.font = '900 42px "Segoe UI", system-ui, sans-serif';
        ctx.fillText('FORFEIT $100,000 MATCH?', W / 2, py + 76);

        ctx.fillStyle = overlayState.forfeitPressed ? '#ff2a48' : '#c43248';
        ctx.beginPath(); ctx.roundRect(px + 68, py + 122, 230, 78, 18); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.font = '900 38px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(overlayState.forfeitPressed ? 'YES ✓' : 'YES', px + 183, py + 174);

        ctx.fillStyle = '#2d3b56';
        ctx.beginPath(); ctx.roundRect(px + 362, py + 122, 230, 78, 18); ctx.fill();
        ctx.fillStyle = '#9db0cc'; ctx.fillText('NO', px + 477, py + 174);
        ctx.restore();
      }
    }
  }

  // 5. Container-less Oversized Karaoke Captions (Zero boxes, millisecond-locked!)
  drawKaraokeCaptions(ctx, t);

  // 6. Subtle 35mm cinema grain overlay (prevents flat gradient banding in dark/rainy shots!)
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  const ox = Math.floor(hash1(Math.floor(t * 60) * 19.3) * 128);
  const oy = Math.floor(hash1(Math.floor(t * 60) * 37.1) * 128);
  for (let gx = -ox; gx < W; gx += 256) {
    for (let gy = -oy; gy < H; gy += 256) ctx.drawImage(grainCanvas, gx, gy);
  }
  ctx.restore();

  // 7. Smooth cinema dip-to-dark transitions (Hook -> A -> B -> C1 -> C2 -> C3 -> C4) & sunny Option D snap flash!
  if (overlayState.dipBlack > 0.01) {
    ctx.fillStyle = `rgba(6, 10, 20, ${clamp(overlayState.dipBlack, 0, 0.96).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (overlayState.flashWhite > 0.01) {
    ctx.fillStyle = `rgba(255, 246, 212, ${clamp(overlayState.flashWhite, 0, 0.92).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawKaraokeCaptions(ctx, t) {
  if (!voWords.length) return;
  let activeIdx = -1;
  for (let i = 0; i < voWords.length; i++) {
    if (t >= voWords[i].start - 0.04 && t <= voWords[i].end + 0.14) { activeIdx = i; break; }
  }
  if (activeIdx < 0) return;

  // Group into clean 3-word chunks
  const chunkStart = Math.floor(activeIdx / 3) * 3;
  const chunk = voWords.slice(chunkStart, Math.min(voWords.length, chunkStart + 3));
  if (!chunk.length) return;

  const yPos = overlayState.matchKey ? 1720 : 1560;
  ctx.save();
  ctx.font = '900 62px "Segoe UI", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  const space = 20;
  const widths = chunk.map((w) => ctx.measureText(w.text).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + space * (chunk.length - 1);
  let cx = (W - totalW) / 2;

  for (let i = 0; i < chunk.length; i++) {
    const w = chunk[i];
    const isAct = (chunkStart + i === activeIdx);
    const pop = isAct ? 1.0 + 0.08 * Math.sin(clamp((t - w.start) / 0.12) * Math.PI) : 1.0;
    const midX = cx + widths[i] / 2;
    ctx.save();
    ctx.translate(midX, yPos);
    ctx.scale(pop, pop);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(8, 12, 22, 0.92)';
    ctx.strokeText(w.text, 0, 0);
    ctx.fillStyle = isAct ? (overlayState.letter === 'D' ? '#ffe052' : '#70e8ff') : '#ffffff';
    ctx.fillText(w.text, 0, 0);
    ctx.restore();
    cx += widths[i] + space;
  }
  ctx.restore();
}

// ==================== GATE 2 AUTOMATED CAMERA SIGHTLINE AUDITOR ====================
function isWorldVisible(obj) {
  let cur = obj;
  while (cur) { if (!cur.visible) return false; cur = cur.parent; }
  return true;
}

function auditSightlineAtCurrent(targetPos) {
  scene.updateMatrixWorld(true);
  const dir = new THREE.Vector3().subVectors(targetPos, camera.position);
  const dist = dir.length();
  if (dist < 0.05) return { clear: true, hit: null };
  const ray = new THREE.Raycaster(camera.position, dir.normalize(), 0.08, dist - 0.38);
  const hits = ray.intersectObjects(scene.children, true);
  for (const h of hits) {
    if (!isWorldVisible(h.object)) continue;
    let skip = false;
    let p = h.object;
    while (p) {
      if (/^(Char_|HeldPhone|IgnoreRay_|ShadowDisc_|Floor_)/.test(p.name || '')) { skip = true; break; }
      p = p.parent;
    }
    if (!skip) return { clear: false, hit: `${h.object.name || 'unnamed'}@${h.distance.toFixed(2)}m` };
  }
  return { clear: true, hit: null };
}

window.auditCameraSightline = (t) => {
  setSceneAt(t);
  return auditSightlineAtCurrent(activeTargetPos);
};

window.auditCameraSweep = (samples = 120) => {
  const dur = SYNC.duration ?? 69.0;
  let clear = 0;
  const issues = [];
  for (let i = 0; i < samples; i++) {
    const t = (i / Math.max(1, samples - 1)) * Math.max(0.1, dur - 0.05);
    setSceneAt(t);
    const res = auditSightlineAtCurrent(activeTargetPos);
    if (res.clear) clear++;
    else issues.push({ t: +t.toFixed(2), hit: res.hit });
  }
  return { clear, total: samples, issues };
};

// ==================== RENDER FRAME & GATE 2 PICKS ====================
function renderComposite(t) {
  setSceneAt(t);
  renderer.render(scene, camera);
  outCtx.drawImage(glCanvas, 0, 0, W, H);
  drawCleanOverlays(outCtx, t);
}

window.renderFrameJpg = (t, q = 0.92) => {
  renderComposite(t);
  return outCanvas.toDataURL('image/jpeg', q).split(',')[1];
};
window.renderFrame = (t) => window.renderFrameJpg(t, 0.94);
window.renderFramePng = (t) => {
  renderComposite(t);
  return outCanvas.toDataURL('image/png').split(',')[1];
};

// Custom close-up detail inspector shots for Gate 2 Sheet 3 (verifies zero-oval faces & v11 props!)
function setupDetailShot(key) {
  hideAllCharacters();
  updatePopcornBurst(-1);
  if (briggsRig) briggsRig.root.scale.setScalar(0.54);
  overlayState = { letter: null, subLabel: null, matchKey: null, matchU: 0, showForfeitPopup: false, forfeitPressed: false, phoneCardMode: null, vignette: 0.22, warmTint: 0 };
  if (key === 'det_a_desk') {
    setWorldVisibility('A'); applyLighting('A', 6.0); updateRain(6.0, true, -2.5);
    camera.position.set(0.35, 2.35, 3.05); activeTargetPos.set(-0.05, 1.48, -1.55);
  } else if (key === 'det_a_face') {
    setWorldVisibility('A'); applyLighting('A', 12.0); updateRain(12.0, true, -2.5);
    placeRig(garyRig, -0.20, 0, 0.55, 0.10, 'heartbroken', 'heartbroken', 1.0, 12.0).poseStandingPhone(12.0, { slump: 0.35, phoneLower: 0.65 });
    camera.position.set(-0.15, 2.48, 2.85); activeTargetPos.set(-0.20, 2.28, 0.55);
  } else if (key === 'det_b_cafe') {
    setWorldVisibility('B'); applyLighting('B', 20.0); updateRain(20.0, true, -1.6); updateCafeSteam(20.0);
    placeRig(garyRig, -1.32, 0, 0.30, 0.62, 'sad', 'heartbroken', 0.75, 20.0, { lookX: 0.45 }).poseStandingPhone(20.0, { slump: 0.35, phoneLower: 0.5 });
    camera.position.set(0.42, 2.35, 5.45); activeTargetPos.set(0.38, 1.38, -0.20);
  } else if (key === 'det_c_invites') {
    setWorldVisibility('C'); applyLighting('C', 32.0); updateRain(32.0, true, -4.0); updateDustAndFireworks(32.0);
    camera.position.set(1.05, 2.18, 0.85); activeTargetPos.set(0.66, 1.35, -1.52);
  } else if (key === 'det_c_cabinet') {
    setWorldVisibility('C'); applyLighting('C', 40.0); updateRain(40.0, true, -4.0); updateDustAndFireworks(40.0);
    camera.position.set(-0.45, 2.42, 2.15); activeTargetPos.set(-2.35, 2.18, -2.35);
  } else if (key === 'det_c_gary_tear') {
    setWorldVisibility('C'); applyLighting('C', 48.0); updateRain(48.0, true, -4.0); updateDustAndFireworks(48.0);
    placeRig(garyRig, -0.75, 0, 0.25, 0.30, 'heartbroken', 'heartbroken', 1.0, 48.0, { lookX: 0.25 }).poseHesitateReach(48.0, 0.82);
    camera.position.set(0.05, 2.48, 2.75); activeTargetPos.set(-0.72, 2.32, 0.25);
  } else if (key === 'det_d_lounge') {
    setWorldVisibility('D'); applyLighting('D', 58.0); updateRain(58.0, false);
    camera.position.set(0.25, 2.25, 4.65); activeTargetPos.set(0.0, 1.45, -0.55);
  } else if (key === 'det_d_cat_panic') {
    setWorldVisibility('D'); applyLighting('D', 64.0); updateRain(64.0, false); updatePopcornBurst(0.45);
    placeRig(garyRig, -0.75, 0, 0.38, 0.12, 'panic', 'horror', 0.45, 64.0).poseComedicDisbelief(64.0, 1.0);
    if (chefCatRoot) { chefCatRoot.visible = true; chefCatRoot.position.set(0.06, 0.68, 1.15); chefCatRoot.rotation.set(0, 0.08, 0); }
    camera.position.set(-0.22, 2.25, 4.85); activeTargetPos.set(-0.35, 1.65, 0.55);
  } else {
    setWorldVisibility('D'); applyLighting('D', 66.0); updateRain(66.0, false);
    placeRig(briggsRig, 0.15, 0, 0.55, -0.16, 'laugh', 'laugh', 1.0, 66.0).poseWheezeLaugh(66.0);
    camera.position.set(0.0, 2.48, 3.05); activeTargetPos.set(0.14, 2.30, 0.55);
  }
  camera.lookAt(activeTargetPos);
}

window.renderDetailShot = (key) => {
  setupDetailShot(key);
  return auditSightlineAtCurrent(activeTargetPos);
};

window.renderDetailJpg = (key, q = 0.92) => {
  setupDetailShot(key);
  renderer.render(scene, camera);
  outCtx.drawImage(glCanvas, 0, 0, W, H);
  return outCanvas.toDataURL('image/jpeg', q).split(',')[1];
};

window.getGate2Picks = () => {
  const tA = SYNC.t_choice_a ?? 9.5, tB = SYNC.t_choice_b ?? 21.5;
  const tC1 = SYNC.t_c1 ?? 35.2, tC2 = SYNC.t_c2 ?? 45.5, tC3 = SYNC.t_c3 ?? 54.5, tC4 = SYNC.t_c4 ?? 62.5;
  const tD = SYNC.t_choice_d ?? 73.35, tDrop0 = SYNC.t_drop_start ?? 72.5;
  const tAShort = SYNC.t_a_short ?? (tA + 5.5), tBChair = SYNC.t_b_chair ?? (tB + 5.2);
  const tCat = SYNC.t_cat_step ?? (tD + 4.4), tForf = SYNC.t_forfeit ?? (tD + 7.5);
  const dur = SYNC.duration ?? 88.0;
  return {
    montage: [
      ['Slow Hook A',          1.2],
      ['Slow Hook C',          tA * 0.62],
      ['Option A 2:14 AM',     tA + 2.5],
      ['Option A Fall Short',  tAShort + 1.6],
      ['Option B Rainy Cafe',  tB + 2.4],
      ['Option B Empty Chair', tBChair + 2.2],
      ['Option C1 Invites',    tC1 + 3.0],
      ['Option C2 Fireworks',  tC2 + 3.0],
      ['Option C3 Trophy Case', tC3 + 2.8],
    ],
    tournament: [
      ['Option C4 Tear Reach', tC4 + 4.5],
      ['Silence BEGIN Phone',  tDrop0 + 0.40],
      ['Option D Sunny Cut',   tD + 0.8],
      ['Option D $100K Match', tD + 2.5],
      ['Option D Cat Stomps',  tCat + 1.2],
      ['Option D FORFEIT!',    tForf + 0.45],
      ['Option D Popcorn Pop', tForf + 0.95],
      ['Option D Briggs Laugh', dur - 2.2],
      ['Option D Outro',       dur - 0.9],
    ],
    details: [
      ['v11 Gaming Desk',      0, 'det_a_desk'],
      ['Zero-Oval Sad Gary',   0, 'det_a_face'],
      ['v11 Cafe Scarf+Mugs',  0, 'det_b_cafe'],
      ['v11 Wax Invites+Sand', 0, 'det_c_invites'],
      ['v11 Trophy Cabinet',   0, 'det_c_cabinet'],
      ['Zero-Oval Tear Gary',  0, 'det_c_gary_tear'],
      ['v11 Plush Lounge',     0, 'det_d_lounge'],
      ['Cat + Grit-Teeth',     0, 'det_d_cat_panic'],
      ['Zero-Oval D-Laugh',    0, 'det_d_briggs'],
    ],
  };
};

// ==================== BOOTSTRAP ALL ASSETS ====================
async function init() {
  const loader = new GLTFLoader();
  const loadGlb = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));
  const safeJson = async (url) => { const r = await fetch(url); if (!r.ok) return null; return r.json(); };

  const [mData, wData, sData] = await Promise.all([
    safeJson('/projects/spinblox-harder/assets/sim/matches-timeline.json'),
    safeJson('/projects/spinblox-harder/assets/audio/vo-words.json'),
    safeJson('/projects/spinblox-harder/assets/sim/timeline-sync.json'),
  ]);
  matchesData = mData;
  voWords = wData?.words || [];
  if (wData?.segments) for (const s of wData.segments) SEG[s.id] = s;
  SYNC = sData || { duration: wData?.duration || 69.0 };

  // Load brand-new v11 ultra-detailed furniture/prop sets + studio v4/v6 cast + v7/v8 architecture!
  const [
    gDesk, gCafe, gTrophy, gMemDesk, gLounge,
    gGary, gBriggs, gZara, gPearl, gCat,
    gBakery, gCottage, gTownhouse, gClock, gCastle,
  ] = await Promise.all([
    loadGlb('/assets/props/gaming_desk_v11.glb'),
    loadGlb('/assets/props/cafe_bistro_v11.glb'),
    loadGlb('/assets/props/trophy_cabinet_v11.glb'),
    loadGlb('/assets/props/memory_desk_v11.glb'),
    loadGlb('/assets/props/plush_lounge_v11.glb'),
    loadGlb('/assets/characters/king_gary_v4.glb'),
    loadGlb('/projects/blockspin-buffet/assets/models/briggs_critic_v6.glb'),
    loadGlb('/projects/blockspin-buffet/assets/models/alchemist_zara_v6.glb'),
    loadGlb('/projects/blockspin-buffet/assets/models/madam_pearl_v6.glb'),
    loadGlb('/projects/blockspin-buffet/assets/models/chef_cat_v1.glb'),
    loadGlb('/projects/blockspin-house/assets/models/bakery_mansion_v7.glb'),
    loadGlb('/projects/blockspin-house/assets/models/cozy_cottage_v7.glb'),
    loadGlb('/projects/spinblox-midnight/assets/models/tall_midnight_townhouse_v8.glb'),
    loadGlb('/projects/spinblox-midnight/assets/models/midnight_clocktower_v8.glb'),
    loadGlb('/projects/blockspin-house/assets/models/royal_sky_castle_v7.glb'),
  ]);

  const prepProp = (gltf, parent, x, y, z, ry = 0, sc = 1.0, name = 'Prop') => {
    const obj = gltf.scene; obj.name = name;
    obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    obj.position.set(x, y, z); obj.rotation.y = ry; obj.scale.setScalar(sc);
    parent.add(obj);
    return obj;
  };

  // Mount v11 ultra-detailed props into their 4 bespoke worlds!
  prepProp(gDesk, worldA, 0.0, 0, -1.75, 0.0, 1.06, 'GamingDeskA');
  // Distant cozy cottage visible outside Choice A's rainy window!
  const cotA = gCottage.scene.clone(true); cotA.position.set(-1.5, -1.0, -13.5); cotA.scale.setScalar(0.95); worldA.add(cotA);

  prepProp(gCafe, worldB, 0.0, 0, -0.35, 0.0, 1.04, 'CafeBistroB');
  // Full illuminated rain-drenched village panorama behind Choice B's rooftop cafe railing!
  prepProp(gBakery,    worldB, -7.8, -2.6, -13.5,  0.34, 0.92, 'VillageBakeryB');
  prepProp(gCottage,   worldB,  6.8, -2.4, -12.5, -0.42, 0.96, 'VillageCottageB');
  prepProp(gTownhouse, worldB, -2.8, -2.5, -16.8,  0.14, 0.92, 'VillageTownhouseB');
  prepProp(gClock,     worldB,  2.2, -2.5, -18.5, -0.10, 0.72, 'VillageClockB');

  prepProp(gTrophy,  worldC, -2.42, 0, -2.35,  0.42, 1.04, 'TrophyCabinetC');
  prepProp(gMemDesk, worldC,  0.76, 0, -1.58, -0.14, 1.04, 'MemoryDeskC');
  // Grand glowing golden championship castle gleaming across the misty valley outside Choice C's arched window!
  prepProp(gCastle,  worldC,  0.0, -1.8, -16.5, 0.0, 1.08, 'DistantCastleC');

  prepProp(gLounge,  worldD,  0.0, 0,  0.0,   0.0,  1.02, 'PlushLoungeD');

  // Wrap our richly textured v4/v6 cast at exact architectural room proportions (scale 0.52 -> height 2.75u, head Y=2.40!)
  garyRig   = wrapStandingRig(gGary.scene,   'Gary',   'gary',   { skinHex: '#f4d0ae', scale: 0.52, hidePatterns: [/Crown/i], phaseOffset: 0.0 });
  briggsRig = wrapStandingRig(gBriggs.scene, 'Briggs', 'briggs', { skinHex: '#efc7a4', scale: 0.54, phaseOffset: 1.4 });
  zaraRig   = wrapStandingRig(gZara.scene,   'Zara',   'zara',   { skinHex: '#f4d4b8', scale: 0.52, phaseOffset: 2.3 });
  pearlRig  = wrapStandingRig(gPearl.scene,  'Pearl',  'pearl',  { skinHex: '#f5d4bc', scale: 0.52, phaseOffset: 3.1 });
  scene.add(garyRig.root, briggsRig.root, zaraRig.root, pearlRig.root);

  // 3D Chef Cat (star of Choice D's hilarious FORFEIT sabotage!)
  chefCatRoot = new THREE.Group(); chefCatRoot.name = 'Char_ChefCat';
  const catS = gCat.scene;
  catS.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  catS.updateMatrixWorld(true);
  const cb = new THREE.Box3().setFromObject(catS);
  if (Number.isFinite(cb.min.y)) catS.position.y = -cb.min.y;
  chefCatRoot.add(catS);
  chefCatRoot.scale.setScalar(0.56);
  scene.add(chefCatRoot);

  heldPhone = makeHeldPhone(phoneTexPlay);
  scene.add(heldPhone);

  setSceneAt(0);
  renderer.render(scene, camera);
  window.SCENE_READY = true;
}

init().catch((err) => { console.error('SCENE_INIT_ERR', err); window.SCENE_ERROR = String(err); });
