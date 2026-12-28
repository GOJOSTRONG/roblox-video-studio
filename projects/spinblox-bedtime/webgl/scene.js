// =============================================================================
// IN THIS VILLAGE, NEVER LOSE A STREAK IN SPIN BLOX AT MIDNIGHT (Episode 6 v2 — MASTER 60 FPS)
// =============================================================================
// Built to match & surpass spinblox-midnight.mp4 visual craft + Master-Grade 250MB+ fidelity:
//   - Real Handcrafted v7/v8 Village Buildings (Cozy Cottage, Bakery Mansion, Briggs Penthouse,
//     3-Story Townhouses, 26m 12:00 Clocktower, Fountain, Cobble Plaza, Trees & Streetlamps)
//     morphing smoothly from Bright Sunny Day -> Golden Sunset -> Pitch Midnight!
//   - Richly Textured v4/v6 Studio Cast (Gary, Briggs, Baker Tom, Madam Pearl, Zara, Bob) +
//     3D Chef Cat (chef_cat_v1.glb) with living acting poses, frantic chest-high panic-tapping
//     hands, garbage-hit flinches, laugh bounces, and pure f(t) 60 FPS face morphing!
//   - 100% Consistent Iconic Razor-Thin Monster (midnight_grin_v8.glb @ locked scale 0.76):
//     HUGE haunting sunken glowing eyes + giant ear-to-ear gleaming razor teeth everywhere!
//   - Striped-Wallpaper Bedrooms (PBR bump-mapped floorboards & wallpaper, bolted door, brass
//     curtain rod, flickering lamp, sliding window sash, glowing 12:00 clock, claw-slashed
//     destroyed mattress + wall/floor claw scratches + drifting white feathers)!
//   - Two-Plane Horror Staging (foreground character + window monster in the SAME frame!),
//     4-Clip Cold-Open Retention Hook, 2048x2048 PCFSoftShadowMap, 35mm Anti-Banding Grain,
//     Lossless PNG Frame Export & 120/120 [CLEAR] Continuous Occlusion Sweep!

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { drawMorphedFace } from './animated_faces.js';
import { drawBlockSpinBoard } from './blockspin-engine/renderer.js';

const params = new URLSearchParams(location.search);
const GL_SCALE = Math.max(0.50, Math.min(1.0, parseFloat(params.get('glscale') || '1.0')));

const W = 1080, H = 1920;
const TOP_H = 460;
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
// True Master-Grade 2048x2048 Soft Shadows (always crisp, zero blocky 512px shadows!)
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.07;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(54, W / H, 0.10, 290);

const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / Math.max(1e-6, e1 - e0)); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIO = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

// =============================================================================
// DYNAMIC DAY -> SUNSET -> MIDNIGHT + BEDROOM CINEMA LIGHTING RIG
// =============================================================================

const hemi = new THREE.HemisphereLight('#fff4de', '#4f7358', 1.05);
scene.add(hemi);

const sunLight = new THREE.DirectionalLight('#fff0cc', 2.15);
sunLight.position.set(16, 26, 16);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.left = -28; sunLight.shadow.camera.right = 28;
sunLight.shadow.camera.top = 28; sunLight.shadow.camera.bottom = -28;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight('#ffe0a2', 1.15);
rimLight.position.set(-8, 12, -16);
scene.add(rimLight);

const phoneFaceLight = new THREE.PointLight('#68dcff', 0.0, 9.5, 1.5);
scene.add(phoneFaceLight);

const bedroomLampLight = new THREE.PointLight('#ffc872', 0.0, 14.0, 1.5);
scene.add(bedroomLampLight);

const porchWarmLight = new THREE.PointLight('#ffd284', 0.0, 16.0, 1.4);
scene.add(porchWarmLight);

const monsterSpotLight = new THREE.PointLight('#dcecff', 0.0, 11.0, 1.4);
scene.add(monsterSpotLight);

const streetLampLights = [];
const streetLampBulbs = [];

// =============================================================================
// 100% CONSISTENT ICONIC HORROR FACE: HUGE SUNKEN GLOWING EYES + GIANT RAZOR GRIN
// =============================================================================

function drawHauntingBigEyedGrin(fctx, t, opts = {}) {
  const { widen = 0.35, recoil = 0.0, eyeJitter = 1.0 } = opts;
  // Pitch-black 1024x1024 velvet obsidian canvas — 100% IDENTICAL style in EVERY shot!
  fctx.fillStyle = '#030307';
  fctx.fillRect(0, 0, 1024, 1024);

  // Subtle dark sunken cheekbone & orbital depth shading
  const bg = fctx.createRadialGradient(512, 440, 90, 512, 440, 540);
  bg.addColorStop(0, 'rgba(24, 30, 48, 0.24)');
  bg.addColorStop(1, 'rgba(2, 2, 5, 0.0)');
  fctx.fillStyle = bg;
  fctx.fillRect(0, 0, 1024, 1024);

  // --- TWO HUGE HAUNTING SUNKEN WIDE GLOWING EYES (unmistakably BIG & chilling, never cartoonish!) ---
  const jx = Math.sin(t * 39) * 4.5 * eyeJitter;
  const jy = Math.cos(t * 31) * 3.5 * eyeJitter;
  const eyeY = 352 - widen * 14;
  const eyeR = 104 + widen * 10; // Big haunting unblinking eyes!

  for (const ex of [324, 700]) {
    fctx.save();
    // Sunken ghostly outer orbital rings (signature spinblox-midnight eerie horror look!)
    const hollow = fctx.createRadialGradient(ex, eyeY, eyeR * 0.85, ex, eyeY, eyeR + 46);
    hollow.addColorStop(0.0, 'rgba(195, 220, 255, 0.32)');
    hollow.addColorStop(0.55, 'rgba(70, 92, 130, 0.14)');
    hollow.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
    fctx.fillStyle = hollow;
    fctx.beginPath(); fctx.arc(ex, eyeY, eyeR + 46, 0, Math.PI * 2); fctx.fill();

    // Luminous pale moonlit sclera fading into shadowed dark edges (adds depth & terror!)
    fctx.shadowColor = '#dcecff';
    fctx.shadowBlur = 32;
    const eGrad = fctx.createRadialGradient(ex - 12, eyeY - 12, 12, ex, eyeY, eyeR);
    eGrad.addColorStop(0.0, '#ffffff');
    eGrad.addColorStop(0.62, '#e2ecfa');
    eGrad.addColorStop(0.88, '#8fa2c0');
    eGrad.addColorStop(1.0, '#2a3244');
    fctx.fillStyle = eGrad;
    fctx.beginPath(); fctx.arc(ex, eyeY, eyeR, 0, Math.PI * 2); fctx.fill();

    // Thick dark sunken eyelid rim
    fctx.shadowBlur = 0;
    fctx.strokeStyle = '#04050a';
    fctx.lineWidth = 14;
    fctx.stroke();

    // Faint haunted inner iris ring + tiny unblinking pinprick black pupil!
    const px = ex + jx, py = eyeY + jy;
    fctx.strokeStyle = 'rgba(28, 34, 48, 0.55)';
    fctx.lineWidth = 6;
    fctx.beginPath(); fctx.arc(px, py, 40, 0, Math.PI * 2); fctx.stroke();

    fctx.fillStyle = '#040408';
    fctx.beginPath(); fctx.arc(px, py, 20 + Math.sin(t * 11) * 1.5, 0, Math.PI * 2); fctx.fill();

    // Cold pinpoint wet eye specular dot
    fctx.fillStyle = '#ffffff';
    fctx.beginPath(); fctx.arc(px - 8, py - 8, 6.5, 0, Math.PI * 2); fctx.fill();
    fctx.restore();
  }

  // --- ONE MASSIVE EAR-TO-EAR GLEAMING RAZOR-TOOTHED GRIN (signature spinblox-midnight grin!) ---
  const leftX   = lerp(98, 52, widen);
  const rightX  = lerp(926, 972, widen);
  const cornerY = lerp(590, 504, widen);
  const topMidY = lerp(664, 626, widen) - recoil * 44;
  const botMidY = lerp(866, 944, widen) + recoil * 30;

  fctx.save();
  fctx.shadowColor = recoil > 0.2 ? '#78ecff' : '#eef6ff';
  fctx.shadowBlur = 44;

  fctx.beginPath();
  fctx.moveTo(leftX, cornerY);
  fctx.quadraticCurveTo(512, topMidY, rightX, cornerY);
  fctx.quadraticCurveTo(512, botMidY, leftX, cornerY);
  fctx.closePath();
  fctx.fillStyle = '#f6f9ff';
  fctx.fill();

  fctx.save();
  fctx.clip();
  // Dark jaw bite line & 12 razor-sharp distinct teeth crevices!
  fctx.strokeStyle = '#05060b';
  fctx.lineWidth = 12;
  const midCurveY = lerp(topMidY, botMidY, 0.49);
  fctx.beginPath();
  fctx.moveTo(leftX - 16, cornerY);
  fctx.quadraticCurveTo(512, midCurveY, rightX + 16, cornerY);
  fctx.stroke();

  const teeth = 12;
  for (let i = 1; i < teeth; i++) {
    const u = i / teeth;
    const tx = lerp(leftX + 24, rightX - 24, u);
    const tilt = (u - 0.5) * 38;
    fctx.beginPath();
    fctx.moveTo(tx - tilt, cornerY - 70);
    fctx.lineTo(tx + tilt, botMidY + 45);
    fctx.stroke();
  }
  // Subtle shadowy cheek gradient at left & right smile corners for organic 3D depth!
  const shL = fctx.createLinearGradient(leftX, 0, leftX + 120, 0);
  shL.addColorStop(0, 'rgba(6,8,14,0.68)'); shL.addColorStop(1, 'rgba(6,8,14,0)');
  fctx.fillStyle = shL; fctx.fillRect(leftX, cornerY - 80, 130, 500);
  const shR = fctx.createLinearGradient(rightX - 120, 0, rightX, 0);
  shR.addColorStop(0, 'rgba(6,8,14,0)'); shR.addColorStop(1, 'rgba(6,8,14,0.68)');
  fctx.fillStyle = shR; fctx.fillRect(rightX - 130, cornerY - 80, 130, 500);
  fctx.restore();

  fctx.strokeStyle = '#040408';
  fctx.lineWidth = 9;
  fctx.beginPath();
  fctx.moveTo(leftX, cornerY);
  fctx.quadraticCurveTo(512, topMidY, rightX, cornerY);
  fctx.quadraticCurveTo(512, botMidY, leftX, cornerY);
  fctx.closePath();
  fctx.stroke();
  fctx.restore();
}

function drawCrackedStreakPhone(fctx, t, glowAmt = 1.0) {
  fctx.fillStyle = '#05070e';
  fctx.fillRect(0, 0, 512, 512);
  const pulse = (0.78 + 0.22 * Math.sin(t * 9)) * glowAmt;
  fctx.fillStyle = `rgba(255, 36, 62, ${(0.22 * pulse).toFixed(2)})`;
  fctx.fillRect(0, 0, 512, 512);

  fctx.textAlign = 'center'; fctx.textBaseline = 'middle';
  fctx.shadowColor = '#ff2846'; fctx.shadowBlur = 22;
  fctx.fillStyle = '#ff9aa8'; fctx.font = '900 42px "Trebuchet MS", sans-serif';
  fctx.fillText('LOSS STREAK', 256, 118);
  fctx.fillStyle = '#ff324e'; fctx.font = '900 154px "Trebuchet MS", sans-serif';
  fctx.fillText('3', 256, 260);
  fctx.shadowBlur = 10;
  fctx.fillStyle = '#92d8ff'; fctx.font = '900 46px "Trebuchet MS", sans-serif';
  fctx.fillText('12:00 AM', 256, 404);

  // Realistic spiderweb glass cracks
  fctx.shadowBlur = 0;
  fctx.strokeStyle = 'rgba(220, 238, 255, 0.65)'; fctx.lineWidth = 3.5;
  const cx = 360, cy = 140;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.22;
    fctx.beginPath(); fctx.moveTo(cx, cy);
    fctx.lineTo(cx + Math.cos(a) * 140, cy + Math.sin(a) * 140);
    fctx.lineTo(cx + Math.cos(a + 0.16) * 340, cy + Math.sin(a + 0.16) * 340);
    fctx.stroke();
  }
}

// =============================================================================
// HIGH-CRAFT PBR PROCEDURAL TEXTURES + BUMP MAPS + 35MM ANTI-BANDING FILM GRAIN
// =============================================================================

function makePBRGrassTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const b = document.createElement('canvas'); b.width = 512; b.height = 512;
  const g = c.getContext('2d'), bg = b.getContext('2d');
  g.fillStyle = '#6eb85c'; g.fillRect(0, 0, 512, 512);
  bg.fillStyle = '#808080'; bg.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 512, y = (i * 139) % 512, w = 14 + (i % 16), h = 8 + (i % 10);
    g.fillStyle = i % 3 === 0 ? '#5ea44d' : (i % 3 === 1 ? '#82cb6e' : '#74be62');
    g.fillRect(x, y, w, h);
    bg.fillStyle = i % 2 === 0 ? '#9c9c9c' : '#666666';
    bg.fillRect(x, y, w, h);
  }
  const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(16, 16); map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(b); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(16, 16);
  return { map, bump };
}

function makePBRCobbleTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const b = document.createElement('canvas'); b.width = 512; b.height = 512;
  const g = c.getContext('2d'), bg = b.getContext('2d');
  g.fillStyle = '#8c7d68'; g.fillRect(0, 0, 512, 512);
  bg.fillStyle = '#242424'; bg.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 10; r++) {
    const off = (r % 2) * 26;
    for (let k = -1; k < 10; k++) {
      g.fillStyle = ['#dfd0b8', '#cfc0a6', '#e8dcc8', '#d6c5ab'][(r * 13 + k * 19 + 40) % 4];
      g.fillRect(k * 52 + off + 3, r * 52 + 3, 46, 46);
      g.fillStyle = 'rgba(255,250,240,0.22)'; g.fillRect(k * 52 + off + 3, r * 52 + 3, 46, 5);
      bg.fillStyle = '#dcdcdc'; bg.fillRect(k * 52 + off + 4, r * 52 + 4, 44, 44);
    }
  }
  const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(6, 6); map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(b); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(6, 6);
  return { map, bump };
}

function makePBRWoodFloorTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const b = document.createElement('canvas'); b.width = 512; b.height = 512;
  const g = c.getContext('2d'), bg = b.getContext('2d');
  g.fillStyle = '#38251a'; g.fillRect(0, 0, 512, 512);
  bg.fillStyle = '#202020'; bg.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) {
    const sh = 68 + ((r * 13) % 22);
    g.fillStyle = `rgb(${sh + 24}, ${sh + 4}, ${sh - 12})`;
    g.fillRect(0, r * 64 + 2, 512, 60);
    bg.fillStyle = '#c8c8c8'; bg.fillRect(0, r * 64 + 3, 512, 58);
    // Fine wood grain fibers
    for (let f = 0; f < 14; f++) {
      g.fillStyle = f % 2 === 0 ? 'rgba(25,14,8,0.14)' : 'rgba(255,220,180,0.08)';
      g.fillRect(0, r * 64 + 4 + f * 4, 512, 2);
      bg.fillStyle = f % 2 === 0 ? '#a8a8a8' : '#dedede';
      bg.fillRect(0, r * 64 + 4 + f * 4, 512, 2);
    }
    const jx = ((r * 173) % 380) + 60;
    g.fillStyle = '#1d120b'; g.fillRect(jx, r * 64, 4, 64);
    bg.fillStyle = '#181818'; bg.fillRect(jx, r * 64, 4, 64);
  }
  const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(4, 4); map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(b); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(4, 4);
  return { map, bump };
}

function makePBRWallpaperTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const b = document.createElement('canvas'); b.width = 256; b.height = 256;
  const g = c.getContext('2d'), bg = b.getContext('2d');
  g.fillStyle = '#d4dce6'; g.fillRect(0, 0, 256, 256);
  bg.fillStyle = '#909090'; bg.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    g.fillStyle = 'rgba(0,0,0,0.14)'; g.fillRect(x, 0, 12, 256);
    g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x + 12, 0, 3, 256);
    bg.fillStyle = '#c8c8c8'; bg.fillRect(x, 0, 12, 256);
  }
  // Woven textile linen micro-bump
  for (let i = 0; i < 600; i++) {
    bg.fillStyle = i % 2 === 0 ? '#a8a8a8' : '#7a7a7a';
    bg.fillRect((i * 41) % 256, (i * 89) % 256, 2, 2);
  }
  const map = new THREE.CanvasTexture(c); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(4, 2); map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(b); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(4, 2);
  return { map, bump };
}

// Realistic Quilted & Claw-Slashed Destroyed Mattress PBR Texture (100% YPP Green-Icon safe — zero blood!)
function makeClawSlashedMattressTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const b = document.createElement('canvas'); b.width = 512; b.height = 512;
  const g = c.getContext('2d'), bg = b.getContext('2d');
  g.fillStyle = '#e4ddd0'; g.fillRect(0, 0, 512, 512);
  bg.fillStyle = '#b8b8b8'; bg.fillRect(0, 0, 512, 512);

  // Cozy diamond quilting stitch grid
  g.strokeStyle = 'rgba(130, 120, 106, 0.45)'; g.lineWidth = 2.5;
  bg.strokeStyle = '#6a6a6a'; bg.lineWidth = 3;
  for (let d = -512; d < 1024; d += 56) {
    g.beginPath(); g.moveTo(d, 0); g.lineTo(d + 512, 512); g.stroke();
    g.beginPath(); g.moveTo(d, 512); g.lineTo(d + 512, 0); g.stroke();
    bg.beginPath(); bg.moveTo(d, 0); bg.lineTo(d + 512, 512); bg.stroke();
    bg.beginPath(); bg.moveTo(d, 512); bg.lineTo(d + 512, 0); bg.stroke();
  }
  // Deep jagged 3-CLAW RIP TEARS exposing dark shadowy mattress springs & foam!
  for (const [x0, y0, x1, y1, w] of [
    [120, 88, 220, 395, 28],
    [224, 68, 326, 424, 34],
    [328, 96, 412, 382, 26],
  ]) {
    // Frayed pale torn cotton edge
    g.strokeStyle = '#f8f6f0'; g.lineWidth = w + 12; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) * 0.5 + 16, (y0 + y1) * 0.5, x1, y1); g.stroke();
    // Dark torn interior rip shadow
    g.strokeStyle = '#201c22'; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) * 0.5 + 16, (y0 + y1) * 0.5, x1, y1); g.stroke();
    bg.strokeStyle = '#141414'; bg.lineWidth = w + 4; bg.lineCap = 'round';
    bg.beginPath(); bg.moveTo(x0, y0); bg.quadraticCurveTo((x0 + x1) * 0.5 + 16, (y0 + y1) * 0.5, x1, y1); bg.stroke();
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(b);
  return { map, bump };
}

function makeClawScratchDecalTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256);
  for (const [x0, y0, x1, y1] of [[52, 24, 108, 232], [110, 16, 164, 238], [166, 30, 214, 224]]) {
    g.strokeStyle = 'rgba(218, 184, 140, 0.72)'; g.lineWidth = 14; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = 'rgba(18, 12, 10, 0.92)'; g.lineWidth = 8;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeSkyCanvasTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const x = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  function updateSky(dayToNight) {
    const u = clamp(dayToNight);
    const cl = (a, b, k) => `rgb(${Math.round(lerp(a[0], b[0], k))},${Math.round(lerp(a[1], b[1], k))},${Math.round(lerp(a[2], b[2], k))})`;
    const topC = u < 0.5 ? cl([76, 160, 246], [48, 36, 88], u * 2) : cl([48, 36, 88], [4, 7, 18], (u - 0.5) * 2);
    const midC = u < 0.5 ? cl([148, 212, 255], [220, 106, 80], u * 2) : cl([220, 106, 80], [11, 18, 42], (u - 0.5) * 2);
    const botC = u < 0.5 ? cl([222, 242, 255], [255, 190, 118], u * 2) : cl([255, 190, 118], [16, 26, 54], (u - 0.5) * 2);
    const gr = x.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0.0, topC); gr.addColorStop(0.55, midC); gr.addColorStop(1.0, botC);
    x.fillStyle = gr; x.fillRect(0, 0, 512, 512);
    if (u < 0.70) {
      x.fillStyle = `rgba(255,252,244,${(0.38 * (1 - u / 0.70)).toFixed(2)})`;
      for (const [cx, cy, rx, ry] of [[95, 165, 86, 22], [295, 130, 108, 28], [435, 198, 74, 18], [190, 224, 72, 18]]) {
        x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill();
      }
    }
    if (u > 0.50) {
      const sa = clamp((u - 0.50) / 0.45);
      x.fillStyle = `rgba(225, 240, 255, ${(0.82 * sa).toFixed(2)})`;
      for (let i = 0; i < 72; i++) x.fillRect((i * 89 + 19) % 512, (i * 53 + 11) % 245, 2, 2);
      const mg = x.createRadialGradient(256, 128, 8, 256, 128, 90);
      mg.addColorStop(0, `rgba(242, 248, 255, ${(0.96 * sa).toFixed(2)})`);
      mg.addColorStop(0.28, `rgba(195, 222, 255, ${(0.52 * sa).toFixed(2)})`);
      mg.addColorStop(1, 'rgba(20, 32, 64, 0)');
      x.fillStyle = mg; x.beginPath(); x.arc(256, 128, 90, 0, Math.PI * 2); x.fill();
    }
    tex.needsUpdate = true;
  }
  updateSky(0);
  return { tex, updateSky };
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
  g.fillStyle = 'rgba(255,255,255,0.12)';
  g.beginPath(); g.moveTo(0, 80); g.lineTo(256, 0); g.lineTo(256, 120); g.lineTo(0, 210); g.closePath(); g.fill();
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

// Fast Deterministic 35mm Cinema Grain Tile (eliminates dark-shadow color banding on YouTube/IG/FB!)
const GRAIN_TILE = (() => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const img = g.createImageData(256, 256);
  let seed = 0x51a7c3d1;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const v = ((seed >>> 24) & 255);
    img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 16;
  }
  g.putImageData(img, 0, 0);
  return c;
})();

function drawCinemaGrain(t) {
  const fi = Math.round(t * 60);
  const ox = -((fi * 73) % 256), oy = -((fi * 139) % 256);
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.28;
  for (let y = oy; y < H; y += 256) {
    for (let x = ox; x < W; x += 256) ctx.drawImage(GRAIN_TILE, x, y);
  }
  ctx.restore();
}

// =============================================================================
// GLOBAL STATE & BELOVED V4/V6 + CHEF CAT + V8 MONSTER WRAPPERS
// =============================================================================

const PHONE_TEX = {}, CHARS = {}, PHONES = {}, SETS = {};
let MONSTER = null, DROPPED_PHONE = null, CLOCKTOWER = null;
let BED_INTACT = null, BED_DESTROYED = null;
let BEDROOM_MATS = {}, WINDOW_SASH = null, BEDROOM_DOOR_PIVOT = null, BEDROOM_SHADE_MAT = null;
let CLOCK_CTX = null, CLOCK_TEX = null, UNDER_BED_SHADOW = null, CLAW_DECALS = [];
let SKY = null, SKY_MESH = null;
let FOUNTAIN_DROPS = [], DAY_PETALS = [], FOG_SHEETS = [], FEATHERS = [];
let VO_WORDS = [], CAP_CHUNKS = [], SEG = {}, DUR = 88.0;
let MATCHES = null, SYNC = null;
let lastFocusPt = new THREE.Vector3(0, 2.0, 0);
let currentActiveChars = [];
let activeTalkingNow = 0;

// Unbroken High-Craft Aerial Drone Curve over the v7/v8 Storybook Village -> Smiling Cast!
const DAY_DRONE_POS = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-19.5, 18.0, 24.5),
  new THREE.Vector3( -6.5, 12.2, 21.5),
  new THREE.Vector3(  7.5,  6.8, 15.2),
  new THREE.Vector3(  0.6,  2.65, 9.6),
]);
const DAY_DRONE_LOOK = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.0, 4.8, -14.0),
  new THREE.Vector3(0.0, 3.2,  -7.5),
  new THREE.Vector3(0.0, 2.2,  -2.2),
  new THREE.Vector3(0.0, 1.85,  1.2),
]);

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
    new THREE.MeshBasicMaterial({ color: '#080c14', transparent: true, opacity: 0.34, depthWrite: false }),
  );
  shDisc.rotation.x = -Math.PI / 2; shDisc.position.y = 0.02; shDisc.name = `ShadowDisc_${name}`;
  root.add(shDisc);

  let faceCtx = null, faceTex = null;
  if (headMesh) {
    const fc = document.createElement('canvas'); fc.width = 512; fc.height = 512;
    faceCtx = fc.getContext('2d');
    faceCtx.fillStyle = skinHex; faceCtx.fillRect(0, 0, 512, 512);
    faceTex = new THREE.CanvasTexture(fc); faceTex.flipY = false; faceTex.colorSpace = THREE.SRGBColorSpace;
    headMesh.material = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.48, metalness: 0.04 });
  }

  const rig = {
    name, charKey, root, holder, gltf: gltfScene, torso, head, headMesh, armL, armR, legL, legR, handSocketL, handSocketR,
    setMorphedFace(exprA, exprB, blendU, t, faceOpts = {}) {
      if (!faceCtx) return;
      drawMorphedFace(faceCtx, charKey, exprA, exprB, blendU, t, { phaseOffset, ...faceOpts });
      faceTex.needsUpdate = true;
    },
    resetPose(t = 0) {
      const breath = Math.sin(t * 2.8 + phaseOffset) * 0.024;
      if (torso) torso.rotation.set(breath, Math.sin(t * 1.3 + phaseOffset) * 0.018, 0);
      if (head) head.rotation.set(-breath * 0.6, Math.sin(t * 1.1 + phaseOffset) * 0.035, 0);
      if (armL) armL.rotation.set(0.06, 0, 0.08);
      if (armR) armR.rotation.set(0.06, 0, -0.08);
      if (legL) legL.rotation.set(0.03, 0.06, -0.025);
      if (legR) legR.rotation.set(-0.03, -0.06, 0.025);
      root.position.y = 0;
    },
    // ACTIVE CHEST-HIGH PHONE ACTING + FRANTIC TWITCHY/JERKY PANIC-MASHING HANDS (100% PG & YPP SAFE!)
    poseStandingPhone(t, optsPose = {}) {
      const { intensity = 1.0, mood = 'play', flinch = 0, pump = 0, dropTap = 0, tremble = 0, franticTap = 0 } = optsPose;
      rig.resetPose(t);
      // Fast snappy alternating left/right chest-high phone-mashing impulses!
      const speed = 14 + intensity * 14 + franticTap * 18;
      const tapL = Math.sin(t * speed + phaseOffset);
      const tapR = Math.cos(t * speed * 1.08 + phaseOffset);
      const tapAmp = 0.042 * intensity + franticTap * 0.115; // Energetic jerky tapping up at chest height!
      const sh = tremble * Math.sin(t * 50) * 0.05;
      const lean = (mood === 'slump' ? 0.14 : (mood === 'focused' ? 0.09 : 0.05)) - flinch * 0.26 + pump * 0.09;
      // Arms ALWAYS stay lifted cleanly at CHEST height (-1.22 rad) gripping the glowing phone!
      const lift = (mood === 'slump' ? -1.16 : -1.24) + flinch * 0.18 - pump * 0.12 - dropTap * 0.10;
      if (torso) {
        torso.rotation.x = lean + Math.sin(t * 3.4) * 0.025 + franticTap * Math.sin(t * 22) * 0.035;
        torso.rotation.z = sh + flinch * Math.sin(t * 58) * 0.10;
      }
      if (armL) armL.rotation.set(lift + tapL * tapAmp + sh,  0.22 + franticTap * tapL * 0.05,  0.15);
      if (armR) armR.rotation.set(lift + tapR * tapAmp - sh, -0.22 - franticTap * tapR * 0.05, -0.15);
      if (head) {
        head.rotation.x = (mood === 'slump' ? 0.22 : 0.14) - flinch * 0.26 + dropTap * 0.06;
        head.rotation.y = Math.sin(t * 2.6 + phaseOffset) * 0.05 + sh * 0.85;
      }
      if (legL) legL.rotation.set(0.04, 0.08, -0.03);
      if (legR) legR.rotation.set(-0.04, -0.08, 0.03);
      root.position.y = (pump > 0.1 ? pump * 0.08 : 0) + franticTap * Math.abs(Math.sin(t * 16)) * 0.03;
    },
    poseWaveDay(t) {
      rig.resetPose(t);
      const bob = Math.abs(Math.sin(t * 4.2 + phaseOffset)) * 0.06;
      if (torso) torso.rotation.z = Math.sin(t * 3.0 + phaseOffset) * 0.04;
      if (armR) armR.rotation.set(-2.35, 0, -0.32 + Math.sin(t * 9.5 + phaseOffset) * 0.26);
      if (armL) armL.rotation.set(0.05, 0, 0.12);
      if (head) head.rotation.z = Math.sin(t * 3.2 + phaseOffset) * 0.06;
      root.position.y = bob;
    },
    poseWalkRush(t, speed = 1.0) {
      rig.resetPose(t);
      const cyc = t * (7.5 * speed) + phaseOffset;
      const s = Math.sin(cyc);
      if (torso) { torso.rotation.x = 0.16 * speed; torso.rotation.z = s * 0.06; }
      if (legL) legL.rotation.set( s * 0.58, 0, 0);
      if (legR) legR.rotation.set(-s * 0.58, 0, 0);
      if (armL) armL.rotation.set(-s * 0.52, 0,  0.10);
      if (armR) armR.rotation.set( s * 0.52, 0, -0.10);
      if (head) head.rotation.set(-0.10, Math.sin(t * 3.5) * 0.22, 0);
      root.position.y = Math.abs(Math.cos(cyc)) * 0.09;
    },
    poseLaughScoff(t) {
      rig.resetPose(t);
      const ch = Math.sin(t * 15);
      if (torso) torso.rotation.set(-0.10 + ch * 0.05, 0, Math.sin(t * 6) * 0.04);
      if (head) head.rotation.set(-0.16 + ch * 0.06, Math.sin(t * 4.5) * 0.08, 0);
      if (armL) armL.rotation.set(-1.18 + ch * 0.05, 0.22, 0.15);
      if (armR) armR.rotation.set(-1.18 - ch * 0.05, -0.22, -0.15);
      root.position.y = Math.abs(ch) * 0.04;
    },
    poseTurnInHorror(t, lookY = 0.26) {
      rig.resetPose(t);
      const sh = Math.sin(t * 48) * 0.045;
      if (torso) { torso.rotation.x = -0.10; torso.rotation.z = sh; }
      if (armL) armL.rotation.set(-1.18 + sh, 0.22, 0.16);
      if (armR) armR.rotation.set(-1.18 - sh, -0.22, -0.16);
      if (head) { head.rotation.x = -0.14; head.rotation.y = lookY + sh; }
    },
    poseWarningPlea(t, sideSign = 1) {
      rig.resetPose(t);
      const bob = Math.sin(t * 5.2 + phaseOffset) * 0.05;
      if (torso) torso.rotation.set(0.08, sideSign * 0.12, bob);
      if (armL) armL.rotation.set(-1.05 + bob * 1.4, 0.18, 0.28);
      if (armR) armR.rotation.set(-1.05 - bob * 1.4, -0.18, -0.28);
      if (head) head.rotation.set(-0.04, sideSign * 0.18, Math.sin(t * 4) * 0.05);
    },
  };
  return rig;
}

function wrapConsistentMonsterV8(gltfScene) {
  const root = new THREE.Group(); root.name = 'Char_MidnightGrin';
  const holder = new THREE.Group(); root.add(holder); holder.add(gltfScene);

  gltfScene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  gltfScene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(gltfScene);
  if (Number.isFinite(box.min.y)) holder.position.y = -box.min.y;
  // 100% LOCKED CONSISTENT SCALE EVERYWHERE!
  root.scale.setScalar(0.76);

  const find = (re) => { let hit = null; gltfScene.traverse((o) => { if (!hit && re.test(o.name)) hit = o; }); return hit; };
  const torso = find(/^Torso$/), head = find(/^Head$/), headMesh = find(/^MonsterHeadMesh$/);
  const armL = find(/^Arm_L$/), armR = find(/^Arm_R$/), legL = find(/^Leg_L$/), legR = find(/^Leg_R$/);
  const tendrils = find(/^Tendrils$/);

  let faceCtx = null, faceTex = null;
  if (headMesh) {
    const fc = document.createElement('canvas'); fc.width = 1024; fc.height = 1024;
    faceCtx = fc.getContext('2d');
    faceTex = new THREE.CanvasTexture(fc); faceTex.flipY = false; faceTex.colorSpace = THREE.SRGBColorSpace;
    headMesh.material = new THREE.MeshStandardMaterial({
      color: '#030307', map: faceTex, emissive: '#ffffff', emissiveMap: faceTex, emissiveIntensity: 1.52,
      roughness: 0.96, metalness: 0.0,
    });
  }

  return {
    name: 'MidnightGrin', root, holder, torso, head, armL, armR, legL, legR, tendrils,
    poseHorror(t, opts = {}) {
      const { widen = 0.40, reach = 0.0, recoil = 0.0, creep = 0.0, tap = 0.0, tiltOverride = null } = opts;
      if (faceCtx) {
        drawHauntingBigEyedGrin(faceCtx, t, { widen, recoil, eyeJitter: 0.75 + reach * 0.9 });
        faceTex.needsUpdate = true;
      }
      const tilt = tiltOverride !== null ? tiltOverride : (Math.sin(t * 1.9) * 0.28 + (Math.sin(t * 11) > 0.86 ? 0.12 : 0));
      if (torso) {
        torso.rotation.x = 0.16 + reach * 0.24 - recoil * 0.35;
        torso.rotation.z = Math.sin(t * 1.5) * 0.06;
      }
      if (head) {
        head.rotation.z = tilt;
        head.rotation.x = -0.10 - recoil * 0.22;
        head.rotation.y = Math.sin(t * 2.2) * 0.07;
      }
      const tapOsc = tap > 0 ? Math.sin(t * 22) * 0.22 * tap : 0;
      if (armL) armL.rotation.set(-0.22 - reach * 1.15 + Math.sin(t * 3.2) * 0.08, 0,  0.14 + reach * 0.12);
      if (armR) armR.rotation.set(-0.22 - reach * 1.15 - tap * 0.45 + tapOsc + Math.cos(t * 3.0) * 0.08, 0, -0.14 - reach * 0.12);
      if (legL) legL.rotation.set(Math.sin(t * 5.2) * 0.22 * creep, 0, 0);
      if (legR) legR.rotation.set(-Math.sin(t * 5.2) * 0.22 * creep, 0, 0);
      if (tendrils) tendrils.rotation.z = Math.sin(t * 2.8) * 0.10;
    },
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
      color: '#060810', map: ftex, emissive: '#ffffff', emissiveMap: ftex, emissiveIntensity: 1.55, roughness: 0.14,
    });
  }
  root.visible = false; scene.add(root);
  return { root, updateScreen(t, g = 1.0) { drawCrackedStreakPhone(fctx, t, g); ftex.needsUpdate = true; } };
}

function buildPurrfectPhone3D(key, accent = '#68f2ff', scale = 0.94) {
  const grp = new THREE.Group(); grp.name = `PurrfectPhone_${key}`;
  const backMat = new THREE.MeshStandardMaterial({ map: PHONE_TEX[key], roughness: 0.22, metalness: 0.36 });
  const frontMat = new THREE.MeshStandardMaterial({ map: makePhoneScreenTex(accent), emissive: accent, emissiveIntensity: 0.72, roughness: 0.15 });
  const sideMat = new THREE.MeshStandardMaterial({ color: key === 'briggs' ? '#ebd062' : '#4a5a74', roughness: 0.22, metalness: 0.72 });
  const baseW = 0.70 * scale;
  const body = new THREE.Mesh(new THREE.BoxGeometry(baseW, 1.06 * scale, 0.085 * scale), [sideMat, sideMat, sideMat, sideMat, frontMat, backMat]);
  body.castShadow = true; grp.add(body);
  grp.userData = { baseW, frontMat };
  return grp;
}

const _pL = new THREE.Vector3(), _pR = new THREE.Vector3(), _mid = new THREE.Vector3(), _fwd = new THREE.Vector3();
function attachPhoneCloseToHands(phone, rig, tiltX = -0.28, forwardPush = 0.018, screenBright = 0.85) {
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
// SET 1: HANDCRAFTED v7/v8 STORYBOOK VILLAGE (DAY -> SUNSET -> MIDNIGHT!)
// =============================================================================

function makeVintageLamp(x, z) {
  const g = new THREE.Group(); g.name = 'TownProp_Lamp';
  const iron = new THREE.MeshStandardMaterial({ color: '#1b202e', metalness: 0.72, roughness: 0.34 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 5.2, 8), iron); pole.position.y = 2.6; g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.09, 0.09), iron); arm.position.set(0.32, 5.15, 0); g.add(arm);
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffd98a' });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), bulbMat); bulb.position.set(0.64, 4.92, 0); g.add(bulb);
  const pl = new THREE.PointLight('#ffbf62', 0.0, 20.0, 1.5);
  pl.position.set(x + 0.64, 4.8, z);
  SETS.village.add(pl);
  streetLampLights.push(pl);
  streetLampBulbs.push(bulbMat);
  g.position.set(x, 0, z);
  return g;
}

function makeStoryTree(x, z, sc = 1.0) {
  const g = new THREE.Group(); g.name = 'TownProp_Tree';
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * sc, 0.34 * sc, 2.5 * sc, 8), new THREE.MeshStandardMaterial({ color: '#5a3c24', roughness: 0.88 }));
  trunk.position.y = 1.25 * sc; trunk.castShadow = true; g.add(trunk);
  const leaf = new THREE.MeshStandardMaterial({ color: '#3f843a', roughness: 0.82 });
  for (const [oy, r, h] of [[2.8, 1.55, 2.2], [4.2, 1.20, 1.9], [5.4, 0.80, 1.4]]) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(r * sc, h * sc, 8), leaf);
    c.position.y = oy * sc; c.castShadow = true; g.add(c);
  }
  g.position.set(x, 0, z);
  return g;
}

function buildVillageAndBedroomSets(blds) {
  SKY = makeSkyCanvasTex();
  SKY_MESH = new THREE.Mesh(new THREE.SphereGeometry(185, 28, 18), new THREE.MeshBasicMaterial({ map: SKY.tex, side: THREE.BackSide, fog: false }));
  SKY_MESH.name = 'SkyDome'; scene.add(SKY_MESH);

  // --- SET 1: HANDCRAFTED v7/v8 VILLAGE SQUARE ---
  const v = new THREE.Group(); v.name = 'Set_Village';
  SETS.village = v;

  const grassPBR = makePBRGrassTex();
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(220, 220),
    new THREE.MeshStandardMaterial({ map: grassPBR.map, bumpMap: grassPBR.bump, bumpScale: 0.08, roughness: 0.88 }),
  );
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; grass.name = 'Floor_Grass'; v.add(grass);

  const cobblePBR = makePBRCobbleTex();
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(14.5, 40),
    new THREE.MeshStandardMaterial({ map: cobblePBR.map, bumpMap: cobblePBR.bump, bumpScale: 0.10, roughness: 0.65, metalness: 0.08 }),
  );
  plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.02; plaza.receiveShadow = true; plaza.name = 'Floor_Plaza'; v.add(plaza);

  // Central Crystal Village Fountain
  const fBase = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.65, 0.72, 24), new THREE.MeshStandardMaterial({ color: '#c4b8a4', roughness: 0.72 }));
  fBase.position.set(0, 0.36, -5.2); fBase.receiveShadow = true; fBase.name = 'TownProp_Fountain'; v.add(fBase);
  const fWater = new THREE.Mesh(new THREE.CylinderGeometry(2.08, 2.08, 0.14, 24), new THREE.MeshStandardMaterial({ color: '#58c6f2', roughness: 0.16, metalness: 0.2 }));
  fWater.position.set(0, 0.68, -5.2); fWater.name = 'TownProp_FountainWater'; v.add(fWater);
  const fCol = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 2.1, 14), new THREE.MeshStandardMaterial({ color: '#d0c4b0', roughness: 0.68 }));
  fCol.position.set(0, 1.4, -5.2); fCol.name = 'TownProp_FountainCol'; v.add(fCol);
  const dropM = new THREE.MeshBasicMaterial({ color: '#ccf4ff' });
  for (let i = 0; i < 18; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), dropM);
    d.name = 'VFX_FountainDrop'; v.add(d); FOUNTAIN_DROPS.push(d);
  }

  // Towering 26m 12:00 Clocktower (focal landmark from spinblox-midnight.mp4!)
  CLOCKTOWER = new THREE.Group(); CLOCKTOWER.name = 'TownProp_Clocktower';
  CLOCKTOWER.add(blds.clock); blds.clock.updateMatrixWorld(true);
  const cbb = new THREE.Box3().setFromObject(blds.clock);
  if (Number.isFinite(cbb.min.y)) blds.clock.position.y -= cbb.min.y;
  CLOCKTOWER.scale.setScalar(1.26); CLOCKTOWER.position.set(0, 0, -25.5);
  v.add(CLOCKTOWER);

  // REAL HANDCRAFTED v7/v8 TEXTURED VILLAGE BUILDINGS framing the square!
  const placeBuilding = (tmpl, x, z, sc, ry) => {
    const cl = tmpl.clone(true);
    cl.position.set(x, 0, z); cl.scale.setScalar(sc); cl.rotation.y = ry;
    cl.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    cl.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(cl);
    if (Number.isFinite(bb.min.y)) cl.position.y -= bb.min.y;
    cl.name = 'TownProp_Building';
    v.add(cl);
  };
  placeBuilding(blds.cottage,   -11.8,  -8.2, 1.38,  0.48); // Cozy storybook cottage left!
  placeBuilding(blds.cottage,    11.8,  -8.2, 1.38, -0.48); // Cozy storybook cottage right!
  placeBuilding(blds.townhouse, -14.8,   4.8, 1.08,  1.22); // Tall 3-story townhouse left-front!
  placeBuilding(blds.townhouse,  14.8,   4.8, 1.08, -1.22); // Tall 3-story townhouse right-front!
  placeBuilding(blds.mansion,   -13.5, -20.5, 1.65,  0.24); // Bakery Mansion back-left!
  placeBuilding(blds.penthouse,  13.5, -21.0, 1.72, -0.24); // Briggs Penthouse Tower back-right!

  for (const [lx, lz] of [[-6.2, -5.0], [6.2, -5.0], [-6.6, 5.8], [6.6, 5.8]]) v.add(makeVintageLamp(lx, lz));
  for (const [tx, tz, sc] of [[-8.8, -14.2, 1.15], [8.8, -14.2, 1.15], [-18.5, -2.0, 1.35], [18.5, -2.0, 1.35]]) v.add(makeStoryTree(tx, tz, sc));

  // Sunlit drifting cherry petals (daytime) + eerie drifting blue fog layers (nighttime)!
  const petM = new THREE.MeshBasicMaterial({ color: '#ffd8e4', side: THREE.DoubleSide });
  const petG = new THREE.PlaneGeometry(0.18, 0.12);
  for (let i = 0; i < 24; i++) {
    const p = new THREE.Mesh(petG, petM); p.name = 'VFX_Petal';
    p.userData = { x: ((i * 37) % 24) - 12, y: 1.5 + (i % 7) * 0.9, z: ((i * 53) % 20) - 10, ph: i * 0.7 };
    v.add(p); DAY_PETALS.push(p);
  }
  const fogMat = new THREE.MeshBasicMaterial({ color: '#1b2a4c', transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const fg = new THREE.Mesh(new THREE.PlaneGeometry(26, 4.2), fogMat);
    fg.position.set(-12 + i * 5, 1.6 + (i % 2) * 0.6, -10 + (i % 3) * 5);
    fg.name = 'VFX_FogLayer'; v.add(fg); FOG_SHEETS.push(fg);
  }
  v.visible = false;
  scene.add(v);

  // --- SET 2: RICH STRIPED-WALLPAPER BEDROOM (EXACT spinblox-midnight.mp4 ARCHITECTURE + PBR!) ---
  const room = new THREE.Group(); room.name = 'Set_Bedroom';
  SETS.bedroom = room;

  const woodPBR = makePBRWoodFloorTex();
  const wallPBR = makePBRWallpaperTex();
  const wallMat = new THREE.MeshStandardMaterial({ map: wallPBR.map, bumpMap: wallPBR.bump, bumpScale: 0.04, color: '#465c80', roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#3b271a', roughness: 0.68 });
  const doorMat = new THREE.MeshStandardMaterial({ color: '#523624', roughness: 0.65 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#e6be58', roughness: 0.26, metalness: 0.80 });
  const curtainMat = new THREE.MeshStandardMaterial({ color: '#384b6e', roughness: 0.86 });
  BEDROOM_SHADE_MAT = new THREE.MeshStandardMaterial({ color: '#ffe4a8', emissive: '#ffbe58', emissiveIntensity: 1.05, roughness: 0.45 });
  BEDROOM_MATS = { wallMat, curtainMat };

  const rFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(15, 13),
    new THREE.MeshStandardMaterial({ map: woodPBR.map, bumpMap: woodPBR.bump, bumpScale: 0.06, roughness: 0.66 }),
  );
  rFloor.rotation.x = -Math.PI / 2; rFloor.position.set(0, 0, 1.5); rFloor.receiveShadow = true; rFloor.name = 'Floor_Bedroom'; room.add(rFloor);
  const rCeil = new THREE.Mesh(new THREE.PlaneGeometry(15, 13), new THREE.MeshStandardMaterial({ color: '#1f2534', roughness: 0.90 }));
  rCeil.rotation.x = Math.PI / 2; rCeil.position.set(0, 6.0, 1.5); rCeil.name = 'Ceiling_Bedroom'; room.add(rCeil);

  const addWall = (w, h, d, x, y, z, mat = wallMat, nm = 'RoomWall') => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.receiveShadow = true; m.name = nm; room.add(m); return m;
  };
  // Back wall with LARGE UNOBSTRUCTED REAL BEDROOM WINDOW (x=-2.2..2.2, y=1.25..4.35 @ z=-3.0)!
  addWall(4.8, 6.0, 0.35, -4.6, 3.0, -3.0);
  addWall(4.8, 6.0, 0.35,  4.6, 3.0, -3.0);
  addWall(4.4, 1.25, 0.35, 0.0, 0.625, -3.0);
  addWall(4.4, 1.65, 0.35, 0.0, 5.175, -3.0);
  // Left wall solid; Right wall (x=+4.6) split around HINGED BEDROOM DOORWAY (z=-1.8..-0.2)!
  addWall(0.35, 6.0, 13.0, -6.2, 3.0, 1.5);
  addWall(0.35, 6.0, 1.4,   4.6, 3.0, -2.5);
  addWall(0.35, 6.0, 7.6,   4.6, 3.0,  3.6);
  addWall(0.35, 2.5, 1.7,   4.6, 4.75, -1.0);
  addWall(11.0, 0.24, 0.42, -0.7, 0.12, -2.98, trimMat);

  // Dark Hallway Alcove behind bedroom door (x > 4.6)
  const alc = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.8, 2.8), new THREE.MeshBasicMaterial({ color: '#030408', side: THREE.BackSide }));
  alc.position.set(6.2, 1.9, -1.0); alc.name = 'RoomWall_HallAlcove'; room.add(alc);

  // PHYSICALLY HINGED WOODEN BEDROOM DOOR w/ Brass Knob & Deadbolt Lock!
  BEDROOM_DOOR_PIVOT = new THREE.Group(); BEDROOM_DOOR_PIVOT.name = 'Prop_BedroomDoor';
  BEDROOM_DOOR_PIVOT.position.set(4.46, 0, -1.8);
  const dSlab = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.45, 1.62), doorMat); dSlab.position.set(0, 1.725, 0.81); BEDROOM_DOOR_PIVOT.add(dSlab);
  const dKnob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), brassMat); dKnob.position.set(-0.12, 1.52, 1.36); BEDROOM_DOOR_PIVOT.add(dKnob);
  const dBolt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.10, 0.34), brassMat); dBolt.position.set(-0.12, 1.88, 1.38); BEDROOM_DOOR_PIVOT.add(dBolt);
  room.add(BEDROOM_DOOR_PIVOT);

  // Wooden Windowsill & Frame (ZERO center muntin crossbar so the monster's big eyes & grin shine 100% unobstructed!)
  addWall(4.76, 0.18, 0.72, 0.0, 1.26, -2.82, trimMat, 'Prop_Windowsill');
  addWall(4.72, 0.18, 0.44, 0.0, 4.38, -2.96, trimMat, 'Prop_WindowFrame');
  addWall(0.18, 3.12, 0.44, -2.24, 2.82, -2.96, trimMat, 'Prop_WindowFrame');
  addWall(0.18, 3.12, 0.44,  2.24, 2.82, -2.96, trimMat, 'Prop_WindowFrame');

  // Sliding Lower Window Sash (monster pries it UP on Loss #2!)
  WINDOW_SASH = new THREE.Group(); WINDOW_SASH.name = 'Prop_WindowSash';
  const sBar = new THREE.Mesh(new THREE.BoxGeometry(4.32, 0.10, 0.12), trimMat); sBar.position.set(0, 2.52, -2.96); WINDOW_SASH.add(sBar);
  const sGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(4.30, 1.28),
    new THREE.MeshBasicMaterial({ color: '#6ca4e2', transparent: true, opacity: 0.11, depthWrite: false, side: THREE.DoubleSide }),
  );
  sGlass.position.set(0, 1.90, -2.96); sGlass.name = 'VFX_WindowGlass'; WINDOW_SASH.add(sGlass);
  room.add(WINDOW_SASH);

  // Brass Curtain Rod & Draped Bedroom Curtains
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.4, 10), brassMat);
  rod.rotation.z = Math.PI / 2; rod.position.set(0, 4.62, -2.68); rod.name = 'Prop_CurtainRod'; room.add(rod);
  for (const sx of [-2.42, 2.42]) {
    const curt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 3.65, 10), curtainMat);
    curt.position.set(sx, 2.78, -2.68); curt.scale.set(1.15, 1.0, 0.48); curt.name = 'Prop_Curtain'; room.add(curt);
  }

  // Nightstand + Flickering Bedside Lamp + Live Glowing Digital Clock (`11:58 -> 11:59 -> 12:00`)!
  const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.12, 1.05), trimMat);
  tbl.position.set(2.85, 0.56, -2.15); tbl.castShadow = true; tbl.receiveShadow = true; tbl.name = 'Prop_Nightstand'; room.add(tbl);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.62, 12), brassMat);
  stem.position.set(3.05, 1.43, -2.28); room.add(stem);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 0.52, 14), BEDROOM_SHADE_MAT);
  shade.position.set(3.05, 1.96, -2.28); shade.name = 'VFX_LampShade'; room.add(shade);

  const cc = document.createElement('canvas'); cc.width = 256; cc.height = 128;
  CLOCK_CTX = cc.getContext('2d'); CLOCK_TEX = new THREE.CanvasTexture(cc); CLOCK_TEX.colorSpace = THREE.SRGBColorSpace;
  const clkBox = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.36, 0.28), new THREE.MeshStandardMaterial({ color: '#181c26', roughness: 0.4 }));
  clkBox.position.set(2.58, 1.30, -1.85); clkBox.rotation.y = -0.36; clkBox.name = 'Prop_Clock'; room.add(clkBox);
  const clkFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 0.28),
    new THREE.MeshStandardMaterial({ map: CLOCK_TEX, emissiveMap: CLOCK_TEX, emissive: '#ffffff', emissiveIntensity: 1.4 }),
  );
  clkFace.position.set(2.53, 1.30, -1.70); clkFace.rotation.y = -0.36; clkFace.name = 'Prop_ClockFace'; room.add(clkFace);

  // Claw-Scratch Marks Decal on Floor & Wall beside Destroyed Bed + Drifting White Feathers!
  const scratchMat = new THREE.MeshBasicMaterial({ map: makeClawScratchDecalTex(), transparent: true, depthWrite: false });
  const scWall = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), scratchMat);
  scWall.position.set(-2.35, 2.35, -2.81); scWall.name = 'VFX_ClawScratch'; scWall.visible = false; room.add(scWall); CLAW_DECALS.push(scWall);
  const scFloor = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.85), scratchMat);
  scFloor.rotation.x = -Math.PI / 2; scFloor.position.set(-1.15, 0.02, 1.25); scFloor.name = 'VFX_ClawScratch'; scFloor.visible = false; room.add(scFloor); CLAW_DECALS.push(scFloor);

  const fMat = new THREE.MeshBasicMaterial({ color: '#f8f6f0', side: THREE.DoubleSide });
  const fGeo = new THREE.PlaneGeometry(0.24, 0.10);
  for (let i = 0; i < 22; i++) {
    const ft = new THREE.Mesh(fGeo, fMat); ft.name = 'VFX_Feather'; ft.visible = false;
    ft.userData = { x: -3.2 + (i % 7) * 0.9, y: 0.4 + (i % 5) * 0.75, z: -2.0 + ((i * 3) % 5) * 0.9, ph: i * 0.65 };
    room.add(ft); FEATHERS.push(ft);
  }

  // Pitch-black shadow recess tucked under the tilted broken bedframe for the finale stinger!
  UNDER_BED_SHADOW = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 1.15, 2.15),
    new THREE.MeshBasicMaterial({ color: '#030408', side: THREE.BackSide }),
  );
  UNDER_BED_SHADOW.position.set(-1.35, 0.56, -0.95);
  UNDER_BED_SHADOW.name = 'VFX_UnderBedShadow'; UNDER_BED_SHADOW.visible = false; room.add(UNDER_BED_SHADOW);

  // Distant Moonlit / Sunlit Village Silhouette Outside Bedroom Window!
  const outCott = blds.cottage.clone(true);
  outCott.position.set(-5.2, -1.2, -14.0); outCott.scale.setScalar(1.3); outCott.rotation.y = 0.25;
  outCott.name = 'SkyDome_OutsideHouse'; room.add(outCott);

  room.visible = false;
  scene.add(room);
}

function drawDigitalClock(timeStr, danger = false) {
  if (!CLOCK_CTX) return;
  CLOCK_CTX.fillStyle = '#070a12'; CLOCK_CTX.fillRect(0, 0, 256, 128);
  CLOCK_CTX.strokeStyle = danger ? '#ff3850' : '#68d8ff'; CLOCK_CTX.lineWidth = 6; CLOCK_CTX.strokeRect(4, 4, 248, 120);
  CLOCK_CTX.fillStyle = danger ? '#ff3850' : '#80f0ff';
  CLOCK_CTX.font = '900 72px "Trebuchet MS", monospace'; CLOCK_CTX.textAlign = 'center'; CLOCK_CTX.textBaseline = 'middle';
  CLOCK_CTX.fillText(timeStr, 128, 68);
  CLOCK_TEX.needsUpdate = true;
}

const ROOM_THEMES = {
  gary:   { wall: '#465c80', curtain: '#384b6e' },
  briggs: { wall: '#5c3482', curtain: '#6e265c' },
};

function activateBedroom(themeKey, mode, t, sashLift = 0.0) {
  SETS.village.visible = false;
  SETS.bedroom.visible = true;
  const th = ROOM_THEMES[themeKey] || ROOM_THEMES.gary;
  BEDROOM_MATS.wallMat.color.set(mode === 'morning' ? '#c8d2de' : th.wall);
  BEDROOM_MATS.curtainMat.color.set(th.curtain);
  if (WINDOW_SASH) WINDOW_SASH.position.y = sashLift * 1.15;

  if (mode === 'morning') {
    SKY.updateSky(0.0);
    scene.fog = new THREE.FogExp2('#c6e4ff', 0.009);
    hemi.color.set('#fff6e4'); hemi.groundColor.set('#7a6c5a'); hemi.intensity = 1.28;
    sunLight.color.set('#fff0cc'); sunLight.intensity = 2.25; sunLight.position.set(-10, 14, -12);
    rimLight.color.set('#ffe4ae'); rimLight.intensity = 0.90;
    bedroomLampLight.intensity = 0.0; BEDROOM_SHADE_MAT.emissiveIntensity = 0.0;
  } else if (mode === 'cozy') {
    SKY.updateSky(0.95);
    scene.fog = new THREE.FogExp2('#070d1e', 0.018);
    hemi.color.set('#2c4068'); hemi.groundColor.set('#0c0f18'); hemi.intensity = 0.48;
    sunLight.color.set('#7aa4e8'); sunLight.intensity = 0.85; sunLight.position.set(10, 22, 14);
    rimLight.color.set('#5886dc'); rimLight.intensity = 0.82;
    bedroomLampLight.intensity = 3.6; bedroomLampLight.position.set(2.9, 2.25, -1.75); BEDROOM_SHADE_MAT.emissiveIntensity = 1.15;
  } else if (mode === 'flicker') {
    SKY.updateSky(1.0);
    const fl = Math.sin(t * 42) * Math.cos(t * 19) > 0.56 ? 0.16 : 1.0;
    scene.fog = new THREE.FogExp2('#050814', 0.022);
    hemi.color.set('#22345a'); hemi.groundColor.set('#080a12'); hemi.intensity = 0.36;
    sunLight.color.set('#6892dc'); sunLight.intensity = 0.65; sunLight.position.set(10, 22, 14);
    rimLight.color.set('#4c78d0'); rimLight.intensity = 0.72;
    bedroomLampLight.intensity = 2.4 * fl; bedroomLampLight.position.set(2.9, 2.25, -1.75); BEDROOM_SHADE_MAT.emissiveIntensity = 0.95 * fl;
  } else {
    // dead: lamp snapped pitch-black!
    SKY.updateSky(1.0);
    scene.fog = new THREE.FogExp2('#03050c', 0.030);
    hemi.color.set('#182442'); hemi.groundColor.set('#05070c'); hemi.intensity = 0.22;
    sunLight.color.set('#5680cc'); sunLight.intensity = 0.38; sunLight.position.set(10, 22, 14);
    rimLight.color.set('#4468bc'); rimLight.intensity = 0.55;
    bedroomLampLight.intensity = 0.0; BEDROOM_SHADE_MAT.emissiveIntensity = 0.0;
  }
}

function setVillageTimeOfDay(dayToNight, t) {
  const u = clamp(dayToNight);
  SKY.updateSky(u);
  const cl = (c1, c2, k) => new THREE.Color(c1).lerp(new THREE.Color(c2), k);
  if (u < 0.5) {
    const k = u * 2;
    scene.fog = new THREE.FogExp2(cl('#aeddf8', '#d48262', k), lerp(0.008, 0.015, k));
    hemi.color.copy(cl('#fff4de', '#ffd2a6', k)); hemi.groundColor.copy(cl('#4f7358', '#423244', k));
    hemi.intensity = lerp(1.10, 0.75, k);
    sunLight.color.copy(cl('#fff0cc', '#ff8c4c', k)); sunLight.intensity = lerp(2.20, 1.38, k);
    sunLight.position.set(lerp(16, -18, k), lerp(26, 10, k), 16);
    rimLight.color.copy(cl('#ffe0a2', '#ff9268', k)); rimLight.intensity = lerp(1.15, 0.88, k);
  } else {
    const k = (u - 0.5) * 2;
    scene.fog = new THREE.FogExp2(cl('#d48262', '#070c1e', k), lerp(0.015, 0.014, k));
    hemi.color.copy(cl('#ffd2a6', '#2a3d68', k)); hemi.groundColor.copy(cl('#423244', '#080b14', k));
    hemi.intensity = lerp(0.75, 0.62, k);
    sunLight.color.copy(cl('#ff8c4c', '#82a8e8', k)); sunLight.intensity = lerp(1.38, 1.18, k);
    sunLight.position.set(lerp(-18, 12, k), lerp(10, 24, k), 16);
    rimLight.color.copy(cl('#ff9268', '#6492ee', k)); rimLight.intensity = lerp(0.88, 0.92, k);
  }
  const lampMul = smoothstep(0.36, 0.72, u);
  for (let i = 0; i < streetLampLights.length; i++) {
    const fl = (u > 0.78 && Math.sin(t * 42 + i * 7) * Math.cos(t * 19 + i) > 0.65) ? 0.22 : 1.0;
    streetLampLights[i].intensity = 4.4 * lampMul * fl;
    streetLampBulbs[i].color.setHex(lampMul * fl > 0.35 ? 0xffd98a : 0x262c3a);
  }
  for (let i = 0; i < DAY_PETALS.length; i++) {
    const p = DAY_PETALS[i], d = p.userData;
    p.visible = u < 0.45;
    p.position.set(d.x + Math.sin(t * 1.1 + d.ph) * 1.6, ((d.y - t * 0.45 + 12) % 7.5) + 0.5, d.z + Math.cos(t * 0.9 + d.ph) * 1.2);
    p.rotation.set(t * 2 + d.ph, t * 1.5, d.ph);
  }
  for (let i = 0; i < FOG_SHEETS.length; i++) {
    FOG_SHEETS[i].visible = u > 0.55;
    FOG_SHEETS[i].position.x = -12 + i * 5 + Math.sin(t * 0.32 + i) * 2.4;
  }
  for (let i = 0; i < FOUNTAIN_DROPS.length; i++) {
    const ang = (i / FOUNTAIN_DROPS.length) * Math.PI * 2;
    const fu = ((t * 1.15) + i * 0.13) % 1.0;
    FOUNTAIN_DROPS[i].position.set(Math.cos(ang) * fu * 1.65, Math.max(0.72, 2.35 + fu * 0.9 - fu * fu * 2.55), -5.2 + Math.sin(ang) * fu * 1.65);
  }
}

// =============================================================================
// 2D OVERLAYS (SPEED LINES, VIGNETTE, LIVE 60FPS SPIN BLOX BOARDS & KARAOKE)
// =============================================================================

function drawHorrorVignette(strength = 0.52) {
  if (strength <= 0.02) return;
  const gr = ctx.createRadialGradient(W / 2, H * 0.46, W * 0.25, W / 2, H * 0.46, H * 0.68);
  gr.addColorStop(0, 'rgba(0,0,0,0)');
  gr.addColorStop(1, `rgba(2,4,10,${clamp(strength, 0, 0.92).toFixed(2)})`);
  ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
}

function drawSpeedLines(t, col = '#ff3850', alpha = 0.26, yStart = TOP_H, yHeight = H - TOP_H) {
  ctx.save(); ctx.beginPath(); ctx.rect(0, yStart, W, yHeight); ctx.clip();
  ctx.strokeStyle = col; ctx.globalAlpha = alpha;
  const cx = W / 2, cy = yStart + yHeight / 2;
  for (let i = 0; i < 22; i++) {
    const ang = (i / 22) * Math.PI * 2 + Math.sin(t * 14 + i) * 0.03;
    const r0 = 320 + ((i * 37 + Math.floor(t * 220)) % 140);
    ctx.lineWidth = 1.6 + (i % 3) * 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    ctx.lineTo(cx + Math.cos(ang) * (r0 + 460), cy + Math.sin(ang) * (r0 + 460));
    ctx.stroke();
  }
  ctx.restore();
}

function getSimFrame(sim, lt) {
  return sim.frames[clamp(Math.round(lt * 60), 0, sim.frames.length - 1)];
}

function drawAttackBolts(bolts, nowT, lInfo, rInfo) {
  for (const bolt of (bolts || [])) {
    const u = clamp((nowT - bolt.t0) / Math.max(0.05, bolt.dur));
    if (u <= 0 || u >= 1) continue;
    const x0 = bolt.from === 1 ? lInfo.wellCenterX : rInfo.wellCenterX;
    const x1 = bolt.from === 1 ? rInfo.wellCenterX : lInfo.wellCenterX;
    const y0 = lInfo.wellCenterY + 50, y1 = rInfo.wellCenterY - 50;
    const bx = lerp(x0, x1, u), by = lerp(y0, y1, u) - Math.sin(u * Math.PI) * 135;
    ctx.save(); ctx.strokeStyle = bolt.color || '#68f2ff'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lerp(x0, x1, Math.max(0, u - 0.16)), lerp(y0, y1, Math.max(0, u - 0.16)) - Math.sin(Math.max(0, u - 0.16) * Math.PI) * 135);
    ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawSplitBoards(frame, t, opts = {}) {
  const { leftLabel = 'GARY', rightLabel = '???', leftAccent = '#68f2ff', rightAccent = '#ff3850', streakText = '', streakColor = '#ff3850', isUrgent = false } = opts;
  ctx.fillStyle = 'rgba(140,210,255,0.16)'; ctx.fillRect(0, TOP_H, W, 1);
  if (isUrgent || frame.p1.hitAgo < 0.25) drawSpeedLines(t, '#ff3850', frame.p1.hitAgo < 0.25 ? 0.34 : 0.18, TOP_H, H - TOP_H);
  const bY = TOP_H + 54, cell = 38;
  const nowT = Number.isFinite(frame.t) ? frame.t : 0;
  const lInfo = drawBlockSpinBoard(ctx, frame.p1, nowT, {
    x: 24, y: bY, cellSize: cell, accent: leftAccent, label: leftLabel, showNext: true, showGarbage: true,
    shakeX: frame.p1.hitAgo < 0.28 ? Math.sin(t * 95) * 9 : 0,
  });
  const rInfo = drawBlockSpinBoard(ctx, frame.p2, nowT, {
    x: 556, y: bY, cellSize: cell, accent: rightAccent, label: rightLabel, showNext: true, showGarbage: true,
    shakeX: frame.p2.hitAgo < 0.24 ? Math.sin(t * 90) * 7 : 0,
  });
  drawAttackBolts(frame.bolts, nowT, lInfo, rInfo);

  if (streakText) {
    ctx.save();
    ctx.font = '900 44px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.strokeStyle = 'rgba(4,6,14,0.96)'; ctx.lineWidth = 11;
    ctx.strokeText(streakText, W - 28, bY - 4);
    ctx.fillStyle = streakColor; ctx.fillText(streakText, W - 28, bY - 4);
    ctx.restore();
  }
}

function drawCompactBoards(frame, opts = {}) {
  const { leftLabel = 'GARY', rightLabel = 'BAKER TOM', leftAccent = '#58dcff', rightAccent = '#ffd858', alpha = 1.0 } = opts;
  ctx.save(); ctx.globalAlpha = clamp(alpha);
  const y0 = 925, cell = 23;
  const nowT = Number.isFinite(frame.t) ? frame.t : 0;
  const lInfo = drawBlockSpinBoard(ctx, frame.p1, nowT, { x: 42, y: y0, cellSize: cell, accent: leftAccent, label: leftLabel, showNext: true, showGarbage: true });
  const rInfo = drawBlockSpinBoard(ctx, frame.p2, nowT, { x: 560, y: y0, cellSize: cell, accent: rightAccent, label: rightLabel, showNext: true, showGarbage: true });
  drawAttackBolts(frame.bolts, nowT, lInfo, rInfo);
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

function smoothGlideCamera(u, pStart, pEnd, lookStart, lookEnd, t = 0, rollRad = 0, trauma = 0) {
  const e = easeIO(u);
  const tr = clamp(trauma, 0, 1); const sh = tr * tr;
  const breathY = Math.sin(t * 1.6) * 0.035;
  camera.position.set(
    lerp(pStart[0], pEnd[0], e) + Math.sin(t * 58) * 0.09 * sh,
    lerp(pStart[1], pEnd[1], e) + breathY + Math.cos(t * 66) * 0.07 * sh,
    lerp(pStart[2], pEnd[2], e),
  );
  lastFocusPt.set(lerp(lookStart[0], lookEnd[0], e), lerp(lookStart[1], lookEnd[1], e), lerp(lookStart[2], lookEnd[2], e));
  camera.lookAt(lastFocusPt);
  if (Math.abs(rollRad) > 1e-4) camera.rotateZ(rollRad);
}

// =============================================================================
// MASTER 88s 60 FPS TIMELINE (spinblox-midnight.mp4 CRAFT + BEDTIME HORROR!)
// =============================================================================

function hideAll() {
  for (const k of Object.keys(CHARS)) CHARS[k].root.visible = false;
  for (const k of Object.keys(PHONES)) PHONES[k].visible = false;
  if (MONSTER) { MONSTER.root.visible = false; MONSTER.root.scale.setScalar(0.76); MONSTER.root.rotation.set(0, 0, 0); }
  if (DROPPED_PHONE) { DROPPED_PHONE.root.visible = false; DROPPED_PHONE.root.scale.setScalar(1.0); }
  if (BED_INTACT) { BED_INTACT.visible = false; BED_INTACT.rotation.set(0, 0, 0); }
  if (BED_DESTROYED) { BED_DESTROYED.visible = false; BED_DESTROYED.rotation.set(0, 0, 0); }
  if (UNDER_BED_SHADOW) UNDER_BED_SHADOW.visible = false;
  for (const d of CLAW_DECALS) d.visible = false;
  for (const f of FEATHERS) f.visible = false;
  SETS.village.visible = false;
  SETS.bedroom.visible = false;
  if (BEDROOM_DOOR_PIVOT) BEDROOM_DOOR_PIVOT.rotation.y = 0;
  phoneFaceLight.intensity = 0;
  bedroomLampLight.intensity = 0;
  porchWarmLight.intensity = 0;
  monsterSpotLight.intensity = 0;
  for (const l of streetLampLights) l.intensity = 0;
  currentActiveChars = [];
}

function placeChar(key, x, y, z, rotY, exprA, exprB, blendU, t, faceOpts = {}) {
  const c = CHARS[key]; c.root.visible = true;
  c.root.position.set(x, y, z); c.root.rotation.set(0, rotY, 0);
  if (c.setMorphedFace) c.setMorphedFace(exprA, exprB, blendU, t, { talk: activeTalkingNow, ...faceOpts });
  currentActiveChars.push(c); return c;
}

function placeMonster(x, y, z, rotY, t, opts = {}) {
  MONSTER.root.visible = true;
  MONSTER.root.position.set(x, y, z);
  MONSTER.root.rotation.set(0, rotY, 0);
  MONSTER.root.scale.setScalar(0.76); // 100% LOCKED CONSISTENT SCALE!
  MONSTER.poseHorror(t, opts);
  currentActiveChars.push(MONSTER);
  return MONSTER;
}

function animateFeathers(t) {
  for (const ft of FEATHERS) {
    const d = ft.userData; ft.visible = true;
    ft.position.set(d.x + Math.sin(t * 1.4 + d.ph) * 0.45, ((d.y - t * 0.22 + 5) % 3.2) + 0.18, d.z + Math.cos(t * 1.1 + d.ph) * 0.35);
    ft.rotation.set(t * 1.8 + d.ph, t * 1.4, Math.sin(t * 2.2 + d.ph) * 0.8);
  }
}

function updateSceneAt(t) {
  hideAll();
  activeTalkingNow = isSpeakingAt(t);

  const s0 = SEG.s00_cold_open, s1 = SEG.s01_daytime_smiles, s2 = SEG.s02_sunset_rule, s3 = SEG.s03_gary_laughs;
  const s4 = SEG.s04_loss_one, s5 = SEG.s05_loss_two, s6 = SEG.s06_loss_three;
  const drop = SEG.drop_reveal, s7 = SEG.s07_monster_arrives, s8 = SEG.s08_morning_destroyed_bed;

  const inLoss1Board = t >= s4.start + 0.45 && t < SYNC.t_window_eyes - 0.12;
  const inLoss2Board = t >= s5.start + 0.12 && t < SYNC.t_glass_tap - 0.12;
  const inLoss3Board = t >= s6.start + 0.12 && t < SYNC.t_lamp_dies - 0.10;
  const isSplitBoard = inLoss1Board || inLoss2Board || inLoss3Board;
  let overlayJob = null;

  camera.fov = isSplitBoard ? 38 : 54;
  camera.aspect = isSplitBoard ? (W / TOP_H) : (W / H);
  camera.updateProjectionMatrix();

  // --- ACT 0: 4-CLIP COLD-OPEN HORROR RETENTION HOOK (0.00s - ~3.1s, ZERO SPOILERS!) ---
  if (t < s1.start) {
    const u = clamp((t - s0.start) / Math.max(0.1, s1.start - s0.start));
    const clip = Math.min(3, Math.floor(u * 4));
    const cu = (u * 4) - clip;
    const isShutterFlash = cu < 0.08;

    if (clip === 0) {
      // Clip 1: Two-Plane Horror! Trembling Gary + hissing Chef Cat in foreground while BIG-EYED GRINNER looms right outside bedroom glass!
      activateBedroom('gary', 'flicker', t, 0.35 + cu * 0.25);
      BED_INTACT.visible = true; BED_INTACT.position.set(-3.35, 0, -0.95);
      drawDigitalClock('12:00', true);
      const g = placeChar('gary', -0.82, 0, 1.55, 0.22, 'horror', 'horror', 1, t);
      g.poseStandingPhone(t, { intensity: 1.5, tremble: 1.0, franticTap: 0.9 });
      attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.018, 1.25);
      const cat = CHARS.chefCat; cat.root.visible = true; cat.root.position.set(1.45, Math.abs(Math.sin(t * 16)) * 0.12, 1.35); cat.root.rotation.set(0, -2.5, 0); cat.setWinFace(false); cat.tail.rotation.z = Math.sin(t * 20) * 0.5;
      placeMonster(0.68, -0.18, -3.65, -0.08, t, { widen: 0.95, reach: 0.85, tap: 1.0 });
      phoneFaceLight.intensity = 3.0; phoneFaceLight.color.set('#68dcff'); phoneFaceLight.position.set(-0.7, 1.9, 2.5);
      smoothGlideCamera(cu, [-0.08, 2.48, 8.3], [0.02, 2.54, 7.2], [-0.05, 2.15, -1.2], [0.04, 2.35, -2.0], t, 0.022);
    } else if (clip === 1) {
      // Clip 2: Claw-slashed broken wooden bed in morning sunbeams with floating feathers!
      activateBedroom('briggs', 'morning', t, 0.25);
      BED_DESTROYED.visible = true; BED_DESTROYED.position.set(-1.15, 0, -1.05);
      for (const d of CLAW_DECALS) d.visible = true;
      animateFeathers(t); drawDigitalClock('07:15', false);
      smoothGlideCamera(cu, [1.8, 2.45, 4.9], [0.4, 2.05, 3.8], [-1.0, 0.95, -0.85], [-1.1, 0.95, -0.95], t);
    } else if (clip === 2) {
      // Clip 3: Bolted bedroom door slowly creaking open to those huge glowing eyes & grin!
      activateBedroom('gary', 'flicker', t, 0.0);
      BEDROOM_DOOR_PIVOT.rotation.y = -0.75 - cu * 0.35;
      placeMonster(5.10, -0.42, -1.05, -Math.PI * 0.52, t, { widen: 0.92, reach: 0.45, tiltOverride: 0.22 });
      monsterSpotLight.intensity = 4.6; monsterSpotLight.position.set(3.4, 2.5, -1.0);
      smoothGlideCamera(cu, [0.45, 2.25, 2.5], [1.15, 2.25, 1.8], [4.4, 2.25, -1.0], [4.5, 2.35, -1.0], t, -0.02);
    } else {
      // Clip 4: Towering Midnight v7/v8 Village & 26m 12:00 Clocktower with lone dark silhouette!
      SETS.village.visible = true; setVillageTimeOfDay(1.0, t);
      placeMonster(1.8, 0, -6.2, -0.22, t, { widen: 0.85 });
      smoothGlideCamera(cu, [-13.5, 17.0, 22.0], [-4.5, 11.8, 16.5], [0.0, 5.2, -14.0], [0.5, 3.2, -8.5], t);
    }
    overlayJob = () => {
      drawHorrorVignette(0.60);
      if (isShutterFlash) { ctx.fillStyle = 'rgba(220,244,255,0.26)'; ctx.fillRect(0, 0, W, H); }
    };

  // --- ACT 1: BRIGHT SUNNY v7/v8 STORYBOOK VILLAGE — EVERYONE SMILING & PLAYING SPIN BLOX! ---
  } else if (t < s2.start) {
    const u = clamp((t - s1.start) / Math.max(0.1, s2.start - s1.start));
    SETS.village.visible = true; setVillageTimeOfDay(0.0, t);

    const sim = MATCHES.daytimeFriendlyWin;
    const f = getSimFrame(sim, clamp((t - (s1.start + 4.0)) / Math.max(1.0, (s2.start - 0.6) - (s1.start + 4.0))) * (sim.duration - 0.04));
    const smCyc = 0.5 + 0.5 * Math.sin(t * 2.2);

    const g = placeChar('gary',   -1.05, 0,  1.6,  0.18, 'smile', 'grin', smCyc, t);
    g.poseStandingPhone(t, { intensity: 1.15, dropTap: f.p1.dropAgo < 0.14 ? 1 : 0, pump: f.p1.clrAgo < 0.30 ? 0.7 : 0 });
    attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.018, 0.85);

    const tm = placeChar('tom',    1.25, 0,  1.5, -0.22, 'grin', 'laugh', u > 0.65 ? smoothstep(0.65, 0.88, u) : 0.0, t);
    tm.poseStandingPhone(t, { intensity: 1.05, dropTap: f.p2.dropAgo < 0.14 ? 1 : 0 });
    attachPhoneCloseToHands(PHONES.tom, tm, -0.28, 0.018, 0.85);

    // Smiling waving villagers & happy Chef Cat in the sunny plaza!
    placeChar('pearl', -3.5, 0, -0.5,  0.48, 'smile', 'grin', 0.8, t).poseWaveDay(t);
    placeChar('briggs', 3.6, 0, -0.6, -0.45, 'smile', 'grin', 0.5, t).poseWaveDay(t);
    placeChar('zara',  -4.8, 0, -3.2,  0.35, 'grin',  'grin', 0.0, t).poseWaveDay(t);
    placeChar('bob',    4.8, 0, -3.4, -0.35, 'smile', 'grin', 0.6, t).poseWaveDay(t);
    const cat = CHARS.chefCat; cat.root.visible = true; cat.root.position.set(-2.35, 0, 1.85); cat.root.rotation.set(0, 0.38, 0);
    cat.setWinFace(true); cat.tail.rotation.z = Math.sin(t * 8) * 0.32;

    const camP = DAY_DRONE_POS.getPoint(easeIO(clamp(u * 1.18)));
    const lookP = DAY_DRONE_LOOK.getPoint(easeIO(clamp(u * 1.18)));
    camera.position.copy(camP); lastFocusPt.copy(lookP); camera.lookAt(lastFocusPt);

    overlayJob = () => {
      if (u > 0.44) {
        const a = smoothstep(0.44, 0.55, u) * (1 - smoothstep(0.90, 1.0, u));
        drawCompactBoards(f, { leftLabel: 'GARY', rightLabel: 'BAKER TOM', alpha: a });
      }
    };

  // --- ACT 2: SMOOTH SUNSET -> MIDNIGHT MORPH -> SMILES MELT TO FEAR -> BRIGGS' CLAW-SLASHED BED! ---
  } else if (t < s3.start) {
    const tBriggs = SYNC.t_briggs_bed;
    if (t < tBriggs) {
      const u = clamp((t - s2.start) / Math.max(0.1, tBriggs - s2.start));
      SETS.village.visible = true; setVillageTimeOfDay(smoothstep(0.0, 0.86, u), t);

      // Watch warm smiles melt smoothly into worried -> shock as sunset drops and villagers rush home!
      const fearM = smoothstep(0.04, 0.46, u);
      const rush = smoothstep(0.42, 1.0, u);
      const pr = placeChar('pearl', lerp(-1.55, -8.5, rush), 0, lerp(1.4, -5.0, rush), lerp(0.14, -2.4, rush), 'smile', 'worried', fearM, t);
      if (rush > 0.02) pr.poseWalkRush(t, 1.15); else pr.resetPose(t);
      const tm = placeChar('tom', lerp(1.55, 8.5, rush), 0, lerp(1.4, -4.8, rush), lerp(-0.14, 2.4, rush), 'grin', 'shock', fearM, t);
      if (rush > 0.02) tm.poseWalkRush(t, 1.15); else tm.resetPose(t);

      // Distant lone silhouette with BIG glowing eyes & grin appearing under the 12:00 Clocktower!
      if (u > 0.55) {
        const gu = smoothstep(0.55, 0.95, u);
        placeMonster(0.4, 0, lerp(-16.5, -10.5, gu), -0.10, t, { widen: 0.72, creep: 1.0 });
      }
      smoothGlideCamera(u, [0.6, 2.65, 9.6], [1.2, 4.45, 11.4], [0.0, 1.85, 1.2], [0.2, 2.45, -10.5], t);
      overlayJob = () => drawHorrorVignette(lerp(0.14, 0.62, u));
    } else {
      // CHILLING PROOF: Briggs' sunlit next-morning striped-wallpaper room — CLAW-SLASHED SMASHED BED + WALL SCRATCHES + FEATHERS!
      const u = clamp((t - tBriggs) / Math.max(0.1, s3.start - tBriggs));
      activateBedroom('briggs', 'morning', t, 0.35);
      BED_DESTROYED.visible = true; BED_DESTROYED.position.set(-1.15, 0, -1.05);
      for (const d of CLAW_DECALS) d.visible = true;
      animateFeathers(t); drawDigitalClock('07:15', false);
      smoothGlideCamera(u, [2.25, 2.65, 5.4], [0.25, 2.00, 4.15], [-1.05, 0.95, -0.85], [-1.15, 0.90, -0.95], t);
      overlayJob = () => drawHorrorVignette(0.32);
    }

  // --- ACT 3: GARY LAUGHS AT THE RUMOR -> LOCKED COZY BEDROOM + CHEF CAT (`11:58 -> 11:59`) ---
  } else if (t < s4.start) {
    const tBed = SYNC.t_gary_bed;
    if (t < tBed) {
      // Warm dusk porch lantern lights worried Tom & Pearl pleading while Gary scoffs & LAUGHS!
      const u = clamp((t - s3.start) / Math.max(0.1, tBed - s3.start));
      SETS.village.visible = true; setVillageTimeOfDay(0.72, t);
      porchWarmLight.intensity = 4.5; porchWarmLight.position.set(0.0, 3.2, 4.5);

      const isSmug = u > 0.66;
      const gA = isSmug ? 'laugh' : 'smile', gB = isSmug ? 'smug' : 'laugh';
      const gU = isSmug ? smoothstep(0.66, 0.88, u) : smoothstep(0.24, 0.52, u);
      const g = placeChar('gary', 0.0, 0, 1.6, 0.04, gA, gB, gU, t);
      if (u > 0.24 && !isSmug) g.poseLaughScoff(t); else g.poseStandingPhone(t, { intensity: 0.7 });
      attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.018, 0.85);

      placeChar('tom',  -2.25, 0, 0.75,  0.55, 'worried', 'shock', smoothstep(0.2, 0.75, u), t, { lookX: 0.55 }).poseWarningPlea(t, 1);
      placeChar('pearl', 2.25, 0, 0.75, -0.55, 'worried', 'shock', smoothstep(0.2, 0.75, u), t, { lookX: -0.55 }).poseWarningPlea(t, -1);

      smoothGlideCamera(u, [-0.35, 2.35, 8.8], [0.08, 2.25, 6.8], [0.0, 1.85, 1.4], [0.0, 1.85, 1.5], t);
      overlayJob = () => drawHorrorVignette(0.40);
    } else {
      // INSIDE Gary's locked striped-wallpaper bedroom (cozy intact bed, glowing lamp, Chef Cat, clock 11:58 -> 11:59!)
      const u = clamp((t - tBed) / Math.max(0.1, s4.start - tBed));
      activateBedroom('gary', 'cozy', t, 0.0);
      BED_INTACT.visible = true; BED_INTACT.position.set(-3.35, 0, -0.95);
      drawDigitalClock(u < 0.55 ? '11:58' : '11:59', u >= 0.55);

      const g = placeChar('gary', -0.45, 0, 1.55, 0.12, 'smug', 'grin', 0.35, t, { lookY: 0.32 });
      g.poseStandingPhone(t, { intensity: 1.0 });
      attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.018, 1.05);
      phoneFaceLight.intensity = 2.8; phoneFaceLight.color.set('#68dcff'); phoneFaceLight.position.set(-0.4, 1.9, 2.6);

      const cat = CHARS.chefCat; cat.root.visible = true; cat.root.position.set(1.45, 0, 1.35); cat.root.rotation.set(0, -0.45, 0);
      cat.setWinFace(false); cat.tail.rotation.z = Math.sin(t * 7) * 0.24;

      smoothGlideCamera(u, [-1.1, 2.75, 8.4], [-0.15, 2.55, 7.2], [-0.25, 1.85, 0.4], [-0.10, 1.85, 0.1], t);
      overlayJob = () => drawHorrorVignette(0.50);
    }

  // --- ACT 4: `12:00` MIDNIGHT 3-LOSS STREAK (TWO-PLANE HORROR STAGING + FRANTIC CHEST-HIGH PANIC-MASHING!) ---
  } else if (t < drop.start) {
    drawDigitalClock('12:00', true);
    BED_INTACT.visible = true; BED_INTACT.position.set(-3.35, 0, -0.95);

    if (t < s5.start) {
      // LOSS #1 -> TWO-PLANE WINDOW BIG-EYED GRIN BEHIND GARY!
      activateBedroom('gary', 'flicker', t, 0.0);
      if (t < s4.start + 0.45) {
        // Quick dramatic close-up on digital clock hitting crimson 12:00!
        smoothGlideCamera((t - s4.start) / 0.45, [2.15, 1.55, -0.15], [2.25, 1.48, -0.35], [2.53, 1.30, -1.70], [2.53, 1.30, -1.70], t);
        overlayJob = () => drawHorrorVignette(0.54);
      } else if (inLoss1Board) {
        const u = clamp((t - (s4.start + 0.45)) / Math.max(0.1, (SYNC.t_window_eyes - 0.12) - (s4.start + 0.45)));
        const sim = MATCHES.midnightLoss1, f = getSimFrame(sim, u * (sim.duration - 0.04));
        const flinch = f.p1.hitAgo < 0.30 ? (1 - f.p1.hitAgo / 0.30) : 0;
        const g = placeChar('gary', -0.95, 0, 1.55, 0.22, 'smug', 'annoyed', smoothstep(0.25, 0.85, u), t, { lookY: 0.34 });
        g.poseStandingPhone(t, { intensity: 1.45, flinch, dropTap: f.p1.dropAgo < 0.12 ? 1 : 0, franticTap: 0.45 + u * 0.45 });
        attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.018, 1.05);
        phoneFaceLight.intensity = 2.8; phoneFaceLight.color.set('#68dcff'); phoneFaceLight.position.set(-0.85, 1.9, 2.5);
        const cat = CHARS.chefCat; cat.root.visible = true; cat.root.position.set(1.35, 0, 1.35); cat.root.rotation.set(0, -2.4, 0); cat.setWinFace(false); cat.tail.rotation.z = Math.sin(t * 14) * 0.36;
        // Monster slowly rising outside the dark window BEHIND Gary as Loss #1 unfolds!
        placeMonster(0.75, lerp(-1.10, -0.22, u), -4.15, -0.10, t, { widen: 0.45 + u * 0.35, reach: u * 0.25 });
        smoothGlideCamera(u, [-0.15, 2.70, 8.2], [0.05, 2.65, 7.6], [-0.15, 2.10, -0.8], [0.0, 2.15, -1.2], t);
        overlayJob = () => drawSplitBoards(f, t, { streakText: u > 0.70 ? 'LOSS STREAK: 1' : '12:00 AM', streakColor: u > 0.70 ? '#ff3850' : '#ffd858' });
      } else {
        // TWO-PLANE HORROR REVEAL: Gary in foreground-left rolling his eyes -> HUGE GLOWING EYES & GRIN smiling right behind his glass!
        const u = clamp((t - (SYNC.t_window_eyes - 0.12)) / Math.max(0.1, s5.start - (SYNC.t_window_eyes - 0.12)));
        const g = placeChar('gary', -0.92, 0, 1.55, 0.26, 'annoyed', 'shock', smoothstep(0.25, 0.85, u), t, { lookX: 0.55 });
        g.poseTurnInHorror(t, 0.30);
        attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.018, 1.0);
        phoneFaceLight.intensity = 2.6; phoneFaceLight.color.set('#68dcff'); phoneFaceLight.position.set(-0.85, 1.9, 2.5);
        const cat = CHARS.chefCat; cat.root.visible = true; cat.root.position.set(1.55, Math.abs(Math.sin(t * 16)) * 0.12, 1.45); cat.root.rotation.set(0, -2.55, 0); cat.setWinFace(false); cat.tail.rotation.z = Math.sin(t * 20) * 0.48;
        placeMonster(0.68, -0.18, -3.72, -0.10, t, { widen: lerp(0.70, 1.0, u), reach: 0.55 + u * 0.30 });
        monsterSpotLight.intensity = 3.2; monsterSpotLight.position.set(0.65, 2.7, -2.4);
        smoothGlideCamera(u, [-0.15, 2.55, 8.6], [0.05, 2.62, 7.2], [-0.10, 2.25, -1.2], [0.15, 2.45, -2.2], t, 0.022 * u);
        overlayJob = () => drawHorrorVignette(0.66);
      }
    } else if (t < s6.start) {
      // LOSS #2 -> WINDOW GLASS TAP + SASH PRY -> BOLTED BEDROOM DOOR SLOWLY CREAKS OPEN!
      if (inLoss2Board) {
        activateBedroom('gary', 'flicker', t, 0.25);
        const u = clamp((t - (s5.start + 0.12)) / Math.max(0.1, (SYNC.t_glass_tap - 0.12) - (s5.start + 0.12)));
        const sim = MATCHES.midnightLoss2, f = getSimFrame(sim, u * (sim.duration - 0.04));
        const flinch = f.p1.hitAgo < 0.30 ? (1 - f.p1.hitAgo / 0.30) : 0;
        const g = placeChar('gary', -0.95, 0, 1.55, 0.22, 'annoyed', 'panic', smoothstep(0.15, 0.85, u), t, { lookY: 0.34 });
        // EXAGGERATED FRANTIC CHEST-HIGH PANIC-MASHING HANDS!
        g.poseStandingPhone(t, { intensity: 1.75, flinch, dropTap: f.p1.dropAgo < 0.12 ? 1 : 0, tremble: 0.85, franticTap: 1.0 });
        attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.018, 1.15);
        phoneFaceLight.intensity = 3.0; phoneFaceLight.color.set('#68dcff'); phoneFaceLight.position.set(-0.85, 1.9, 2.5);
        placeMonster(0.68, -0.18, -3.55, -0.10, t, { widen: 0.92, reach: 0.82 });
        smoothGlideCamera(u, [-0.05, 2.68, 8.0], [0.05, 2.62, 7.5], [-0.10, 2.15, -1.0], [0.0, 2.15, -1.2], t, 0, flinch * 0.45);
        overlayJob = () => drawSplitBoards(f, t, { streakText: u > 0.70 ? 'LOSS STREAK: 2' : 'LOSS STREAK: 1', isUrgent: true });
      } else if (t < SYNC.t_door_creak - 0.22) {
        // TAP... TAP... TAP... long black claws tapping glass & prying sliding window sash UP!
        const u = clamp((t - (SYNC.t_glass_tap - 0.12)) / Math.max(0.1, (SYNC.t_door_creak - 0.22) - (SYNC.t_glass_tap - 0.12)));
        activateBedroom('gary', 'flicker', t, 0.35 + u * 0.45);
        const g = placeChar('gary', -0.95, 0, 1.55, 0.28, 'panic', 'horror', u, t, { lookX: 0.55 });
        g.poseTurnInHorror(t, 0.34);
        attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.018, 1.05);
        phoneFaceLight.intensity = 2.8; phoneFaceLight.color.set('#68dcff'); phoneFaceLight.position.set(-0.85, 1.9, 2.5);
        const cat = CHARS.chefCat; cat.root.visible = true; cat.root.position.set(1.55, Math.abs(Math.sin(t * 20)) * 0.16, 1.45); cat.root.rotation.set(0, -2.55, 0); cat.setWinFace(false); cat.tail.rotation.z = Math.sin(t * 22) * 0.52;
        placeMonster(0.65, -0.15, -3.42, -0.08, t, { widen: 1.0, reach: 0.95, tap: 1.0 });
        monsterSpotLight.intensity = 4.2; monsterSpotLight.position.set(0.65, 2.75, -2.2);
        smoothGlideCamera(u, [0.0, 2.55, 8.2], [0.15, 2.60, 6.8], [0.05, 2.35, -1.8], [0.25, 2.50, -2.6], t, -0.025, 0.24);
        overlayJob = () => drawHorrorVignette(0.70);
      } else {
        // Monster vanishes from window -> smooth pan right to the BEDROOM DOOR SLOWLY CREAKING OPEN!
        const u = clamp((t - (SYNC.t_door_creak - 0.22)) / Math.max(0.1, s6.start - (SYNC.t_door_creak - 0.22)));
        activateBedroom('gary', 'flicker', t, 0.80);
        BEDROOM_DOOR_PIVOT.rotation.y = -easeOut(u) * 1.02;
        if (u > 0.25) {
          placeMonster(5.05, -0.42, -1.02, -Math.PI * 0.52, t, { widen: 0.95, reach: 0.45, tiltOverride: 0.20 });
          monsterSpotLight.intensity = 4.6 * smoothstep(0.25, 0.80, u); monsterSpotLight.position.set(3.4, 2.5, -1.0);
        }
        smoothGlideCamera(u, [0.15, 2.25, 2.85], [1.15, 2.25, 1.85], [4.4, 2.25, -1.0], [4.55, 2.38, -1.0], t, 0.018, 0.18);
        overlayJob = () => drawHorrorVignette(0.70);
      }
    } else {
      // LOSS #3 -> STREAK SEALED -> BEDSIDE LAMP DIES PITCH-BLACK!
      BEDROOM_DOOR_PIVOT.rotation.y = -1.05;
      if (inLoss3Board) {
        activateBedroom('gary', 'flicker', t, 0.85);
        const u = clamp((t - (s6.start + 0.12)) / Math.max(0.1, (SYNC.t_lamp_dies - 0.10) - (s6.start + 0.12)));
        const sim = MATCHES.midnightLoss3, f = getSimFrame(sim, u * (sim.duration - 0.04));
        const flinch = f.p1.hitAgo < 0.30 ? (1 - f.p1.hitAgo / 0.30) : 0;
        const g = placeChar('gary', -0.95, 0, 1.55, 0.22, 'panic', 'horror', smoothstep(0.15, 0.90, u), t, { lookY: 0.32 });
        // MAXIMUM FRANTIC CHEST-HIGH PANIC-MASHING HANDS!
        g.poseStandingPhone(t, { intensity: 1.95, flinch, dropTap: f.p1.dropAgo < 0.12 ? 1 : 0, tremble: 1.0, franticTap: 1.35 });
        attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.018, 1.35);
        phoneFaceLight.intensity = 3.2; phoneFaceLight.color.set('#ff4a62'); phoneFaceLight.position.set(-0.85, 1.9, 2.5);
        // Monster stepping INSIDE through the ajar doorway behind Gary!
        placeMonster(lerp(3.6, 1.65, u), 0.0, lerp(-1.2, -0.85, u), -0.45, t, { widen: 1.0, reach: 0.85, creep: 1.0 });
        smoothGlideCamera(u, [0.0, 2.65, 8.0], [0.10, 2.60, 7.4], [0.0, 2.15, -0.6], [0.15, 2.15, -0.8], t, 0, flinch * 0.55);
        overlayJob = () => drawSplitBoards(f, t, { streakText: u > 0.65 ? 'LOSS STREAK: 3' : 'LOSS STREAK: 2', streakColor: '#ff2842', isUrgent: true });
      } else {
        // Lamp flickers once and SNAPS PITCH BLACK!
        const u = clamp((t - (SYNC.t_lamp_dies - 0.10)) / Math.max(0.1, drop.start - (SYNC.t_lamp_dies - 0.10)));
        activateBedroom('gary', u < 0.35 ? 'flicker' : 'dead', t, 0.85);
        const g = placeChar('gary', -0.65, 0, 1.55, 0.18, 'horror', 'horror', 1, t);
        g.poseStandingPhone(t, { intensity: 0.3, mood: 'slump', tremble: 1.0 });
        attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.018, 0.85);
        phoneFaceLight.intensity = 2.6; phoneFaceLight.color.set('#ff3850'); phoneFaceLight.position.set(-0.6, 1.9, 2.6);
        smoothGlideCamera(u, [-0.2, 2.55, 7.6], [-0.4, 2.48, 6.8], [-0.55, 2.05, 1.2], [-0.6, 2.05, 1.2], t, 0, 0.30);
        overlayJob = () => drawHorrorVignette(0.76);
      }
    }

  // --- EXACT 0.58s 0.000000 RMS DEAD SILENCE: TIGHT BLUE-LIT SHOT OF GARY SLOWLY TURNING! ---
  } else if (t < drop.end) {
    const u = clamp((t - drop.start) / Math.max(0.05, drop.end - drop.start));
    activateBedroom('gary', 'dead', t, 0.85);
    BED_INTACT.visible = true; BED_INTACT.position.set(-3.35, 0, -0.95);
    BEDROOM_DOOR_PIVOT.rotation.y = -1.25; drawDigitalClock('12:00', true);

    const g = placeChar('gary', -0.45, 0, 1.55, lerp(0.18, 0.52, easeIO(u)), 'horror', 'horror', 1, t, { lookX: lerp(0, 0.65, u) });
    g.poseTurnInHorror(t, lerp(0.15, 0.45, easeIO(u)));
    phoneFaceLight.intensity = 3.2; phoneFaceLight.color.set('#68caff'); phoneFaceLight.position.set(-0.2, 2.25, 3.0);
    smoothGlideCamera(u, [-0.25, 2.40, 6.4], [-0.15, 2.35, 5.5], [-0.45, 2.10, 1.55], [-0.40, 2.15, 1.55], t);
    overlayJob = () => drawHorrorVignette(0.78);

  // --- ACT 5A: TWO-PLANE BEDSIDE HORROR — TOWERING RAZOR-THIN BIG-EYED GRINNER LEANING OVER BED! ---
  } else if (t < s8.start) {
    const u = clamp((t - s7.start) / Math.max(0.1, s8.start - s7.start));
    activateBedroom('gary', 'dead', t, 0.85);
    BED_INTACT.visible = true; BED_INTACT.position.set(-3.35, 0, -0.95);
    BEDROOM_DOOR_PIVOT.rotation.y = -1.35; drawDigitalClock('12:00', true);

    // Trembling Gary recoiling cleanly on foreground-left while towering monster looms beside the bed!
    const g = placeChar('gary', -1.85, 0, 1.85, 0.62, 'horror', 'horror', 1, t, { lookX: 0.6 });
    g.poseTurnInHorror(t, 0.42);
    phoneFaceLight.intensity = 2.0; phoneFaceLight.color.set('#5cb8ff'); phoneFaceLight.position.set(-1.6, 1.8, 3.0);

    const mX = lerp(0.95, 0.35, easeOut(u)), mZ = lerp(-1.65, -0.35, easeOut(u));
    placeMonster(mX, 0.0, mZ, lerp(-0.32, -0.06, easeOut(u)), t, { widen: lerp(0.75, 1.0, u), reach: lerp(0.55, 1.0, u), creep: 1.0 });
    monsterSpotLight.intensity = 6.8; monsterSpotLight.position.set(0.35, 3.4, 2.8);

    smoothGlideCamera(u, [-0.35, 2.65, 6.2], [0.25, 3.15, 3.85], [0.05, 2.75, -0.85], [mX, 3.10, mZ], t, -0.025 * u, lerp(0.24, 0.52, u));
    overlayJob = () => {
      drawHorrorVignette(0.74);
      if (u > 0.94) { ctx.fillStyle = `rgba(0,0,0,${clamp((u - 0.94) / 0.06).toFixed(2)})`; ctx.fillRect(0, 0, W, H); }
    };

  // --- ACT 5B: NEXT SUNNY MORNING — CLAW-SLASHED SMASHED BED -> UNDER-BED BIG EYES STINGER! ---
  } else {
    const tUnder = SYNC.t_under_bed;
    activateBedroom('gary', 'morning', t, 0.45);
    BED_DESTROYED.visible = true;
    BEDROOM_DOOR_PIVOT.rotation.y = -1.35;
    drawDigitalClock('07:30', false);
    for (const d of CLAW_DECALS) d.visible = true;
    animateFeathers(t);

    // Cracked phone lying on floorboards glowing `LOSS STREAK: 3`!
    DROPPED_PHONE.root.visible = true;
    DROPPED_PHONE.root.position.set(0.85, 0.05, 1.55);
    DROPPED_PHONE.root.rotation.set(0.0, -0.38, 0.0);
    DROPPED_PHONE.root.scale.setScalar(1.35);
    DROPPED_PHONE.updateScreen(t, 1.0);

    if (t < tUnder) {
      const u = clamp((t - s8.start) / Math.max(0.1, tUnder - s8.start));
      BED_DESTROYED.position.set(-1.15, 0, -1.05); BED_DESTROYED.rotation.set(0, 0.06, 0);
      placeChar('tom',   3.55, 0, -0.75, -1.35, 'shock', 'horror', 0.65, t).poseWarningPlea(t, -1);
      placeChar('pearl', 3.45, 0, -1.55, -1.15, 'shock', 'horror', 0.75, t).poseWarningPlea(t, 1);
      smoothGlideCamera(u, [-0.85, 2.65, 5.55], [1.10, 2.05, 4.65], [-0.85, 0.95, -0.75], [-0.35, 0.65, 0.15], t);
      overlayJob = () => drawHorrorVignette(0.22);
    } else {
      // FINAL GOOSEBUMPS STINGER: Low floor-level crane peering UNDER THE SMASHED WOODEN BEDFRAME!
      // Exact same consistent BIG-EYED RAZOR-TOOTHED GRINNER staring calmly straight out of the dark shadow under the bed!
      const u = clamp((t - tUnder) / Math.max(0.1, DUR - tUnder));
      BED_DESTROYED.position.set(-1.35, 0.56, -1.35);
      BED_DESTROYED.rotation.set(-0.22, 0.04, 0.0);
      UNDER_BED_SHADOW.visible = true;
      // Tuck shoulders cleanly below floor line so ONLY the huge haunting glowing eyes & razor grin emerge from the dark shadow under the bed!
      placeMonster(-1.35, -3.04, -0.35, 0.0, t, { widen: lerp(0.65, 1.0, easeOut(u)), reach: 0.25, tiltOverride: Math.sin(t * 1.8) * 0.06 });
      monsterSpotLight.intensity = 4.6; monsterSpotLight.position.set(-1.35, 0.58, 1.85);
      smoothGlideCamera(u, [-0.55, 1.15, 3.85], [-1.35, 0.52, 2.75], [-1.35, 0.50, -0.35], [-1.35, 0.50, -0.35], t, 0, u > 0.35 ? 0.14 : 0);
      overlayJob = () => drawHorrorVignette(lerp(0.28, 0.68, easeIO(u)));
    }
  }
  return { isSplitBoard, overlayJob };
}

// =============================================================================
// MASTER RENDER + LOSSLESS PNG PIPE + 27-PANEL QA + 120-POINT OCCLUSION SWEEP
// =============================================================================

function renderFrame(t) {
  const { isSplitBoard, overlayJob } = updateSceneAt(t);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, GW, GH); renderer.clear();
  if (isSplitBoard) {
    renderer.setScissorTest(true);
    renderer.setViewport(0, GH - TOP_GH, GW, TOP_GH); renderer.setScissor(0, GH - TOP_GH, GW, TOP_GH);
    renderer.render(scene, camera); renderer.setScissorTest(false);
    ctx.fillStyle = '#050810'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(glCanvas, 0, 0, GW, TOP_GH, 0, 0, W, TOP_H);
  } else {
    renderer.render(scene, camera);
    ctx.drawImage(glCanvas, 0, 0, GW, GH, 0, 0, W, H);
  }
  if (overlayJob) overlayJob();
  drawCinemaGrain(t);
  drawKaraokeCaptions(t, isSplitBoard ? 1500 : 1555);
}

function isWorldVisible(obj) {
  let cur = obj;
  while (cur) { if (!cur.visible) return false; cur = cur.parent; }
  return true;
}

window.auditCameraSightline = (t) => {
  updateSceneAt(t); scene.updateMatrixWorld(true);
  const dir = new THREE.Vector3().subVectors(lastFocusPt, camera.position);
  const targetDist = dir.length();
  if (targetDist < 0.35) return { clear: true, targetDist: +targetDist.toFixed(2) };
  dir.normalize();
  const rc = new THREE.Raycaster(camera.position, dir, 0.22, Math.max(0.4, targetDist - 1.35));
  rc.camera = camera;
  const hits = rc.intersectObjects(scene.children, true);
  for (const h of hits) {
    if (!isWorldVisible(h.object)) continue;
    const nm = h.object.name || '';
    if (/ShadowDisc|Floor_|Ceiling_|SkyDome|VFX_|RoomWall|Prop_|TownProp_/i.test(nm)) continue;
    let p = h.object, isSubj = false;
    while (p) { if (/^Char_|^PurrfectPhone_|^Prop_|^TownProp_|^SkyDome/i.test(p.name || '')) { isSubj = true; break; } p = p.parent; }
    if (isSubj) continue;
    return { clear: false, hit: nm || 'Obstacle', dist: +h.distance.toFixed(2), targetDist: +targetDist.toFixed(2) };
  }
  return { clear: true, targetDist: +targetDist.toFixed(2) };
};

window.auditCameraSweep = (samples = 120) => {
  const issues = []; let clear = 0;
  for (let i = 0; i < samples; i++) {
    const ts = (i / Math.max(1, samples - 1)) * Math.max(1.0, DUR - 0.15);
    const res = window.auditCameraSightline(ts);
    if (res.clear) clear++; else issues.push({ t: +ts.toFixed(2), hit: res.hit, dist: res.dist, targetDist: res.targetDist });
  }
  return { total: samples, clear, issues };
};

window.renderFrameJpg = (t, q = 0.92) => { renderFrame(t); return outCanvas.toDataURL('image/jpeg', q).split(',')[1]; };
window.renderFramePng = (t) => { renderFrame(t); return outCanvas.toDataURL('image/png').split(',')[1]; };

window.renderDetailShot = (mode) => {
  hideAll();
  camera.fov = 48; camera.aspect = W / H; camera.updateProjectionMatrix();
  const map = {
    v11_sunny_v7_village: () => {
      SETS.village.visible = true; setVillageTimeOfDay(0.0, 1.5);
      placeChar('gary', -1.05, 0, 1.6, 0.18, 'grin', 'grin', 0, 1.5).poseStandingPhone(1.5, { intensity: 1.0 });
      attachPhoneCloseToHands(PHONES.gary, CHARS.gary, -0.28, 0.018, 0.85);
      placeChar('tom',   1.25, 0, 1.5, -0.22, 'grin', 'grin', 0, 1.5).poseStandingPhone(1.5, { intensity: 1.0 });
      attachPhoneCloseToHands(PHONES.tom, CHARS.tom, -0.28, 0.018, 0.85);
      placeChar('pearl', -3.3, 0, -0.4, 0.45, 'grin', 'grin', 0, 1.5).poseWaveDay(1.5);
      CHARS.chefCat.root.visible = true; CHARS.chefCat.root.position.set(-2.35, 0, 1.85); CHARS.chefCat.root.rotation.set(0, 0.35, 0); CHARS.chefCat.setWinFace(true);
      smoothGlideCamera(0, [0.1, 2.35, 9.2], [0.1, 2.35, 9.2], [0.0, 1.75, 0.8], [0.0, 1.75, 0.8], 1.5);
    },
    v11_sunset_fear_morph: () => {
      SETS.village.visible = true; setVillageTimeOfDay(0.60, 2.0);
      placeChar('pearl', -1.45, 0, 1.4, 0.14, 'smile', 'worried', 0.92, 2.0).resetPose(2.0);
      placeChar('tom',    1.45, 0, 1.4, -0.14, 'grin', 'shock', 0.92, 2.0).resetPose(2.0);
      smoothGlideCamera(0, [0.0, 2.30, 8.2], [0.0, 2.30, 8.2], [0.0, 1.75, 1.2], [0.0, 1.75, 1.2], 2.0);
    },
    v11_gary_frantic_panic: () => {
      activateBedroom('gary', 'flicker', 2.2, 0.45);
      BED_INTACT.visible = true; BED_INTACT.position.set(-3.35, 0, -0.95); drawDigitalClock('12:00', true);
      const g = placeChar('gary', -0.85, 0, 1.55, 0.24, 'panic', 'horror', 0.65, 2.2);
      g.poseStandingPhone(2.2, { intensity: 1.9, tremble: 1.0, franticTap: 1.35 });
      attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.018, 1.35);
      phoneFaceLight.intensity = 3.2; phoneFaceLight.color.set('#68dcff'); phoneFaceLight.position.set(-0.75, 1.9, 2.5);
      placeMonster(0.68, -0.18, -3.55, -0.10, 2.2, { widen: 0.95, reach: 0.85 });
      smoothGlideCamera(0, [0.0, 2.55, 7.6], [0.0, 2.55, 7.6], [0.0, 2.15, -1.0], [0.0, 2.15, -1.0], 2.2);
    },
    v11_big_eyed_grinner: () => {
      activateBedroom('gary', 'dead', 2.4, 0.0);
      placeMonster(0.0, 0.0, -0.5, 0.04, 2.4, { widen: 0.95, reach: 0.65, tiltOverride: 0.14 });
      monsterSpotLight.intensity = 6.8; monsterSpotLight.position.set(0.0, 3.6, 2.8);
      smoothGlideCamera(0, [0.15, 3.45, 3.15], [0.15, 3.45, 3.15], [0.0, 3.35, -0.45], [0.0, 3.35, -0.45], 2.4);
    },
    v11_two_plane_window: () => {
      activateBedroom('gary', 'flicker', 2.0, 0.55);
      BED_INTACT.visible = true; BED_INTACT.position.set(-3.35, 0, -0.95);
      const g = placeChar('gary', -0.92, 0, 1.55, 0.26, 'horror', 'horror', 1, 2.0); g.poseTurnInHorror(2.0, 0.32);
      attachPhoneCloseToHands(PHONES.gary, g, -0.28, 0.018, 1.0);
      phoneFaceLight.intensity = 2.8; phoneFaceLight.color.set('#68dcff'); phoneFaceLight.position.set(-0.85, 1.9, 2.5);
      CHARS.chefCat.root.visible = true; CHARS.chefCat.root.position.set(1.55, 0.08, 1.45); CHARS.chefCat.root.rotation.set(0, -2.55, 0); CHARS.chefCat.setWinFace(false);
      placeMonster(0.68, -0.18, -3.48, -0.10, 2.0, { widen: 1.0, reach: 0.95, tap: 1.0 });
      monsterSpotLight.intensity = 4.2; monsterSpotLight.position.set(0.65, 2.75, -2.2);
      smoothGlideCamera(0, [0.05, 2.58, 7.6], [0.05, 2.58, 7.6], [0.10, 2.40, -2.2], [0.10, 2.40, -2.2], 2.0);
    },
    v11_door_creak_peek: () => {
      activateBedroom('gary', 'flicker', 2.0, 0.6); BEDROOM_DOOR_PIVOT.rotation.y = -0.98;
      placeMonster(5.05, -0.42, -1.02, -Math.PI * 0.52, 2.0, { widen: 0.95, reach: 0.45, tiltOverride: 0.20 });
      monsterSpotLight.intensity = 4.6; monsterSpotLight.position.set(3.4, 2.5, -1.0);
      smoothGlideCamera(0, [0.95, 2.25, 2.05], [0.95, 2.25, 2.05], [4.50, 2.35, -1.0], [4.50, 2.35, -1.0], 2.0);
    },
    v11_claw_slashed_bed: () => {
      activateBedroom('gary', 'morning', 2.0, 0.45);
      BED_DESTROYED.visible = true; BED_DESTROYED.position.set(-1.15, 0, -1.05);
      for (const d of CLAW_DECALS) d.visible = true; animateFeathers(2.0); drawDigitalClock('07:30', false);
      DROPPED_PHONE.root.visible = true; DROPPED_PHONE.root.position.set(0.85, 0.05, 1.55); DROPPED_PHONE.root.scale.setScalar(1.35); DROPPED_PHONE.updateScreen(2.0, 1.0);
      smoothGlideCamera(0, [1.05, 2.20, 4.75], [1.05, 2.20, 4.75], [-0.65, 0.85, -0.45], [-0.65, 0.85, -0.45], 2.0);
    },
    v11_bedside_tower_loom: () => {
      activateBedroom('gary', 'dead', 2.2, 0.85); BED_INTACT.visible = true; BED_INTACT.position.set(-3.35, 0, -0.95);
      placeChar('gary', -1.85, 0, 1.85, 0.62, 'horror', 'horror', 1, 2.2).poseTurnInHorror(2.2, 0.42);
      phoneFaceLight.intensity = 2.0; phoneFaceLight.color.set('#5cb8ff'); phoneFaceLight.position.set(-1.6, 1.8, 3.0);
      placeMonster(0.45, 0.0, -0.45, -0.10, 2.2, { widen: 1.0, reach: 0.95 });
      monsterSpotLight.intensity = 6.8; monsterSpotLight.position.set(0.35, 3.4, 2.8);
      smoothGlideCamera(0, [0.15, 3.00, 4.45], [0.15, 3.00, 4.45], [0.35, 3.00, -0.45], [0.35, 3.00, -0.45], 2.2);
    },
    v11_under_bed_eyes: () => {
      activateBedroom('gary', 'morning', 2.0, 0.45);
      BED_DESTROYED.visible = true; BED_DESTROYED.position.set(-1.35, 0.56, -1.35); BED_DESTROYED.rotation.set(-0.22, 0.04, 0.0);
      UNDER_BED_SHADOW.visible = true;
      placeMonster(-1.35, -3.04, -0.35, 0.0, 2.0, { widen: 0.96, reach: 0.25, tiltOverride: 0.05 });
      monsterSpotLight.intensity = 4.6; monsterSpotLight.position.set(-1.35, 0.58, 1.85);
      smoothGlideCamera(0, [-1.35, 0.52, 2.75], [-1.35, 0.52, 2.75], [-1.35, 0.50, -0.35], [-1.35, 0.50, -0.35], 2.0);
    },
  };
  if (map[mode]) map[mode]();
  return { clear: true };
};

window.renderDetailJpg = (mode, q = 0.92) => {
  window.renderDetailShot(mode);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, GW, GH); renderer.clear();
  renderer.render(scene, camera); ctx.drawImage(glCanvas, 0, 0, GW, GH, 0, 0, W, H);
  drawCinemaGrain(1.5);
  return outCanvas.toDataURL('image/jpeg', q).split(',')[1];
};

window.getGate2Picks = () => {
  const s0 = SEG.s00_cold_open, s1 = SEG.s01_daytime_smiles, s2 = SEG.s02_sunset_rule, s3 = SEG.s03_gary_laughs;
  const s4 = SEG.s04_loss_one, s5 = SEG.s05_loss_two, s6 = SEG.s06_loss_three;
  const drop = SEG.drop_reveal, s7 = SEG.s07_monster_arrives, s8 = SEG.s08_morning_destroyed_bed;
  return {
    montage: [
      ['Cold Open Two-Plane',       lerp(s0.start, s1.start, 0.14)],
      ['Daytime v7 Village Crane',  lerp(s1.start, s2.start, 0.22)],
      ['Daytime Smiling Cast',      lerp(s1.start, s2.start, 0.72)],
      ['Sunset Fear Morph',         lerp(s2.start, SYNC.t_briggs_bed, 0.36)],
      ['Midnight Clocktower',       lerp(s2.start, SYNC.t_briggs_bed, 0.80)],
      ['Briggs Claw-Slashed Bed',   lerp(SYNC.t_briggs_bed, s3.start, 0.55)],
      ['Gary Laughs At Rumor',      lerp(s3.start, SYNC.t_gary_bed, 0.48)],
      ['Gary Locked Room 11:59',    lerp(SYNC.t_gary_bed, s4.start, 0.72)],
      ['Loss 1 Split + Window',     lerp(s4.start + 0.5, SYNC.t_window_eyes - 0.15, 0.78)],
    ],
    tournament: [
      ['Two-Plane Window Eyes',     lerp(SYNC.t_window_eyes, s5.start, 0.62)],
      ['Loss 2 Frantic Mashing',    lerp(s5.start + 0.15, SYNC.t_glass_tap - 0.15, 0.74)],
      ['Claws Tap & Pry Sash',      SYNC.t_glass_tap + 0.35],
      ['Bedroom Door Creaks',       lerp(SYNC.t_door_creak, s6.start, 0.68)],
      ['Loss 3 Streak Sealed',      lerp(s6.start + 0.15, SYNC.t_lamp_dies - 0.12, 0.78)],
      ['Dead Silence Turn',         lerp(drop.start, drop.end, 0.55)],
      ['Big-Eyed Monster Bedside',  lerp(s7.start, s8.start, 0.55)],
      ['Morning Claw-Slashed Bed',  lerp(s8.start, SYNC.t_under_bed, 0.58)],
      ['Under-Bed Eyes Stinger',    lerp(SYNC.t_under_bed, DUR, 0.68)],
    ],
    details: [
      ['v11 Sunny v7 Village',      0, 'v11_sunny_v7_village'],
      ['v11 Sunset Fear Morph',     0, 'v11_sunset_fear_morph'],
      ['v11 Frantic Chest Mashing', 0, 'v11_gary_frantic_panic'],
      ['v11 Haunting Big Eyes',     0, 'v11_big_eyed_grinner'],
      ['v11 Two-Plane Window',      0, 'v11_two_plane_window'],
      ['v11 Door Creak Peek',       0, 'v11_door_creak_peek'],
      ['v11 Claw-Slashed Bed',      0, 'v11_claw_slashed_bed'],
      ['v11 Bedside Loom',          0, 'v11_bedside_tower_loom'],
      ['v11 Under-Bed Stinger',     0, 'v11_under_bed_eyes'],
    ],
  };
};

// =============================================================================
// ASYNC INIT — LOAD ALL HIGH-CRAFT STUDIO GLBs!
// =============================================================================

async function init() {
  try {
    for (const k of ['gary', 'briggs', 'tom', 'pearl']) PHONE_TEX[k] = makePhoneBackTex(k);
    const gltfLoader = new GLTFLoader();
    const loadGlb = (url) => new Promise((res, rej) => gltfLoader.load(
      url, (g) => res(g.scene), undefined, (e) => rej(new Error(`GLB load failed (${url}): ${e && e.message ? e.message : e}`)),
    ));

    const [voResp, simResp, syncResp] = await Promise.all([
      fetch('/projects/spinblox-bedtime/assets/audio/vo-words.json').then((r) => r.json()),
      fetch('/projects/spinblox-bedtime/assets/sim/matches-timeline.json').then((r) => r.json()),
      fetch('/projects/spinblox-bedtime/assets/sim/timeline-sync.json').then((r) => r.json()),
    ]);
    VO_WORDS = voResp.words || [];
    CAP_CHUNKS = buildCaptionChunks(VO_WORDS, 3, 20);
    DUR = Number(syncResp.duration || voResp.duration || 88.0);
    for (const s of (voResp.segments || [])) SEG[s.id] = s;
    MATCHES = simResp;
    SYNC = syncResp;

    const MC = '/projects/blockspin-buffet/assets/models';
    const MH = '/projects/blockspin-house/assets/models';
    const MM = '/projects/spinblox-midnight/assets/models';

    const [
      garyGlb, briggsGlb, tomGlb, pearlGlb, zaraGlb, bobGlb, catGlb,
      cottageGlb, mansionGlb, penthouseGlb, townhouseGlb, clockGlb,
      monsterGlb, droppedPhoneGlb, bedOkGlb, bedBrkGlb,
    ] = await Promise.all([
      loadGlb('/assets/characters/king_gary_v4.glb'),
      loadGlb(`${MC}/briggs_critic_v6.glb`),
      loadGlb(`${MC}/baker_tom_v6.glb`),
      loadGlb(`${MC}/madam_pearl_v6.glb`),
      loadGlb(`${MC}/alchemist_zara_v6.glb`),
      loadGlb(`${MC}/bacon_bob_v6.glb`),
      loadGlb(`${MC}/chef_cat_v1.glb`),
      loadGlb(`${MH}/cozy_cottage_v7.glb`),
      loadGlb(`${MH}/bakery_mansion_v7.glb`),
      loadGlb(`${MH}/briggs_penthouse_v7.glb`),
      loadGlb(`${MM}/tall_midnight_townhouse_v8.glb`),
      loadGlb(`${MM}/midnight_clocktower_v8.glb`),
      loadGlb(`${MM}/midnight_grin_v8.glb`),
      loadGlb(`${MM}/dropped_phone_cracked_v8.glb`),
      loadGlb('/assets/props/bedroom_bed_intact_v10.glb'),
      loadGlb('/assets/props/bedroom_bed_destroyed_v10.glb'),
    ]);

    buildVillageAndBedroomSets({ cottage: cottageGlb, mansion: mansionGlb, penthouse: penthouseGlb, townhouse: townhouseGlb, clock: clockGlb });

    MONSTER = wrapConsistentMonsterV8(monsterGlb);
    MONSTER.root.visible = false; scene.add(MONSTER.root);
    DROPPED_PHONE = wrapDroppedPhone(droppedPhoneGlb);

    // Apply Realistic Claw-Slashed Quilted PBR Texture onto the Destroyed Mattress!
    const slashPBR = makeClawSlashedMattressTex();
    const prepBed = (gScene, propName, applySlash) => {
      const gr = new THREE.Group(); gr.name = propName; gr.add(gScene);
      gScene.traverse((o) => {
        if (applySlash && /ClawGash/i.test(o.name)) { o.visible = false; return; }
        if (o.isMesh) {
          o.castShadow = true; o.receiveShadow = true;
          if (applySlash && /Mattress/i.test(o.name)) {
            o.material = new THREE.MeshStandardMaterial({ map: slashPBR.map, bumpMap: slashPBR.bump, bumpScale: 0.14, roughness: 0.88 });
          }
        }
      });
      gr.visible = false; scene.add(gr); return gr;
    };
    BED_INTACT = prepBed(bedOkGlb, 'Prop_BedIntact', false);
    BED_DESTROYED = prepBed(bedBrkGlb, 'Prop_BedDestroyed', true);

    CHARS.gary    = wrapStandingRig(garyGlb,   'Gary',       'gary',   { skinHex: '#f4d0ae', scale: 0.67, hidePatterns: [/Crown/i], phaseOffset: 0.0 });
    CHARS.briggs  = wrapStandingRig(briggsGlb, 'Briggs',     'briggs', { skinHex: '#efc7a4', scale: 0.69, phaseOffset: 0.9 });
    CHARS.tom     = wrapStandingRig(tomGlb,    'BakerTom',   'tom',    { skinHex: '#f0c8a4', scale: 0.68, phaseOffset: 2.1 });
    CHARS.pearl   = wrapStandingRig(pearlGlb,  'MadamPearl', 'pearl',  { skinHex: '#f5d4bc', scale: 0.67, phaseOffset: 3.1 });
    CHARS.zara    = wrapStandingRig(zaraGlb,   'Zara',       'zara',   { skinHex: '#f4d4b8', scale: 0.66, phaseOffset: 1.5 });
    CHARS.bob     = wrapStandingRig(bobGlb,    'Bob',        'bob',    { skinHex: '#f0c8a2', scale: 0.68, phaseOffset: 2.7 });
    CHARS.chefCat = wrapChefCat3D(catGlb);
    for (const k of Object.keys(CHARS)) { CHARS[k].root.visible = false; scene.add(CHARS[k].root); }

    PHONES.gary   = buildPurrfectPhone3D('gary',   '#68f2ff', 0.92);
    PHONES.briggs = buildPurrfectPhone3D('briggs', '#d062ff', 0.94);
    PHONES.tom    = buildPurrfectPhone3D('tom',    '#ffd858', 0.94);
    PHONES.pearl  = buildPurrfectPhone3D('pearl',  '#ff78aa', 0.92);
    for (const k of Object.keys(PHONES)) { PHONES[k].visible = false; scene.add(PHONES[k]); }

    window.renderFrame = renderFrame;
    renderFrame(0.5);
    window.SCENE_READY = true;
  } catch (err) {
    console.error(err);
    window.SCENE_ERROR = String(err && err.stack ? err.stack : err);
  }
}

init();
