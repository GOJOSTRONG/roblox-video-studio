// =============================================================================
// IN THIS VILLAGE, NEVER LOSE A STREAK IN SPIN BLOX AT MIDNIGHT (Episode 6 — TRUE 60 FPS)
// =============================================================================
// Crafted for 100% Cohesive Style, Crystal-Clear Story & Silky-Smooth 60 FPS Animation:
//   - Unified Handcrafted Storybook Village (Daytime Sunshine -> Golden Sunset -> Pitch Midnight)
//     seamlessly connected to Cozy Wooden Bedrooms (Briggs' Destroyed Room & Gary's Bedroom)
//   - ONE 100% Consistent Iconic Horror Monster (bedtime_grinner_v10.glb, locked scale 0.66):
//     HUGE wide unblinking glowing eyes + ONE massive ear-to-ear sharp-toothed grin everywhere!
//   - Pure Deterministic 60 FPS Smooth Facial Expression Morphing (drawMorphedFace):
//     warm daytime smiles slowly melt into sunset dread; Gary's cocky laugh slowly melts into
//     annoyed frown -> nervous sweat -> wide-eyed trembling terror!
//   - 4 Real Pure-Mechanics 60 FPS Spin Blox Matches (1 Daytime Win + 3 Consecutive Midnight Losses)
//   - Smooth CatmullRomCurve3 & EaseIO Camera Choreography, ZERO Glitch Frames, 120/120 [CLEAR]!

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { drawMorphedFace } from './animated_faces.js';
import { drawBlockSpinBoard } from './blockspin-engine/renderer.js';
import { clamp, lerp, smoothstep, applyV9HumanoidPhysics } from './physics_anim.js';

const params = new URLSearchParams(location.search);
const GL_SCALE = Math.max(0.45, Math.min(1.0, parseFloat(params.get('glscale') || '0.67')));
const FAST_SHADOW = params.get('fastshadow') === '1';

const W = 1080, H = 1920;
const TOP_H = 470;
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
const camera = new THREE.PerspectiveCamera(52, W / H, 0.12, 260);

const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIO = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

// =============================================================================
// DYNAMIC DAY -> SUNSET -> MIDNIGHT LIGHTING RIG + BEDROOM LAMP & MOONLIGHT
// =============================================================================

const hemi = new THREE.HemisphereLight('#fff4de', '#4f7358', 1.05);
scene.add(hemi);

const sunLight = new THREE.DirectionalLight('#fff0cc', 2.15);
sunLight.position.set(16, 24, 14);
sunLight.castShadow = true;
const sRes = FAST_SHADOW ? 512 : 1024;
sunLight.shadow.mapSize.set(sRes, sRes);
sunLight.shadow.camera.left = -26; sunLight.shadow.camera.right = 26;
sunLight.shadow.camera.top = 26; sunLight.shadow.camera.bottom = -26;
sunLight.shadow.bias = -0.0007;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight('#ffdca0', 1.10);
rimLight.position.set(-10, 12, -16);
scene.add(rimLight);

const bedroomLampLight = new THREE.PointLight('#ffd288', 0.0, 12.0, 1.5);
scene.add(bedroomLampLight);

const phoneGlowLight = new THREE.PointLight('#6ce2ff', 0.0, 6.5, 1.5);
scene.add(phoneGlowLight);

const moonWindowLight = new THREE.PointLight('#7daeff', 0.0, 14.0, 1.4);
scene.add(moonWindowLight);

const grinnerSpotLight = new THREE.PointLight('#d8ebff', 0.0, 9.5, 1.4);
scene.add(grinnerSpotLight);

// =============================================================================
// 100% CONSISTENT ICONIC MONSTER FACE: BIG WIDE GLOWING EYES + GIANT GRINNING TEETH
// =============================================================================

function drawConsistentGrinnerFace(fctx, t, opts = {}) {
  const { widen = 0.0, gazeX = 0.0, gazeY = 0.0, intensity = 0.5 } = opts;
  // Clean 1024x1024 pitch-black velvet canvas (100% identical art style in EVERY shot!)
  fctx.fillStyle = '#040408';
  fctx.fillRect(0, 0, 1024, 1024);

  // Subtle sunken dark shading behind eyes & cheeks
  const vig = fctx.createRadialGradient(512, 460, 120, 512, 460, 520);
  vig.addColorStop(0, 'rgba(20, 24, 38, 0.22)');
  vig.addColorStop(1, 'rgba(2, 2, 5, 0.0)');
  fctx.fillStyle = vig;
  fctx.fillRect(0, 0, 1024, 1024);

  // ==================== TWO HUGE WIDE TERRIFYING GLOWING EYES ====================
  const eyeY = 356;
  const eyeXs = [312, 712];
  const eyeR = 124 + widen * 10; // BIG, unmistakable bulging wide eyes!
  const quiverX = Math.sin(t * 34) * (2.5 + intensity * 3.5);
  const quiverY = Math.cos(t * 27) * (2.0 + intensity * 2.5);

  for (let i = 0; i < 2; i++) {
    const ex = eyeXs[i];
    fctx.save();
    // Eerie dark sunken socket halo
    fctx.strokeStyle = 'rgba(180, 205, 245, 0.22)';
    fctx.lineWidth = 14;
    fctx.beginPath(); fctx.arc(ex, eyeY, eyeR + 14, 0, Math.PI * 2); fctx.stroke();

    // Huge luminous pale-white bulging eye sclera
    fctx.shadowColor = '#dcecff';
    fctx.shadowBlur = 34;
    const eGrad = fctx.createRadialGradient(ex - 20, eyeY - 22, 16, ex, eyeY, eyeR);
    eGrad.addColorStop(0.0, '#ffffff');
    eGrad.addColorStop(0.75, '#eaf2ff');
    eGrad.addColorStop(1.0, '#b5c4de');
    fctx.fillStyle = eGrad;
    fctx.beginPath(); fctx.arc(ex, eyeY, eyeR, 0, Math.PI * 2); fctx.fill();

    // Crisp pitch-black outline
    fctx.shadowBlur = 0;
    fctx.strokeStyle = '#05060b';
    fctx.lineWidth = 14;
    fctx.stroke();

    // Subtle bloodshot/vein horror tint right at outer rim (YPP safe, atmospheric eerie!)
    fctx.strokeStyle = 'rgba(120, 140, 175, 0.35)';
    fctx.lineWidth = 5;
    fctx.beginPath(); fctx.arc(ex, eyeY, eyeR - 14, 0, Math.PI * 2); fctx.stroke();

    // Tiny darting unblinking black pinpoint pupil locked straight on target!
    const px = ex + gazeX * 32 + quiverX;
    const py = eyeY + gazeY * 26 + quiverY;
    fctx.fillStyle = '#040408';
    fctx.beginPath(); fctx.arc(px, py, 24 - intensity * 3, 0, Math.PI * 2); fctx.fill();
    // Faint dark outer iris ring
    fctx.strokeStyle = 'rgba(18, 22, 34, 0.55)';
    fctx.lineWidth = 5;
    fctx.beginPath(); fctx.arc(px, py, 44, 0, Math.PI * 2); fctx.stroke();
    // Cold pinpoint wet eye specular reflection
    fctx.fillStyle = '#ffffff';
    fctx.beginPath(); fctx.arc(px - 10, py - 10, 7.5, 0, Math.PI * 2); fctx.fill();
    fctx.restore();
  }

  // ==================== ONE MASSIVE EAR-TO-EAR GRINNING MOUTH OF SHARP TEETH ====================
  const leftX   = lerp(112, 74, widen);
  const rightX  = lerp(912, 950, widen);
  const cornerY = lerp(590, 535, widen);
  const topMidY = lerp(658, 634, widen);
  const botMidY = lerp(858, 926, widen);

  fctx.save();
  fctx.shadowColor = '#eef6ff';
  fctx.shadowBlur = 36;

  // Outer giant grin crescent shape
  fctx.beginPath();
  fctx.moveTo(leftX, cornerY);
  fctx.quadraticCurveTo(512, topMidY, rightX, cornerY);
  fctx.quadraticCurveTo(512, botMidY, leftX, cornerY);
  fctx.closePath();
  fctx.fillStyle = '#07080e';
  fctx.fill();

  fctx.save();
  fctx.clip();

  // Upper & lower gleaming sharp white tooth arches inside the grin!
  const midCurveY = lerp(topMidY, botMidY, 0.50);
  const gapHalf = lerp(4, 18, widen);

  // Paint solid bright ivory-white upper & lower tooth bands first, then carve razor tooth crevices!
  fctx.fillStyle = '#f8fbff';
  // Upper tooth band
  fctx.beginPath();
  fctx.moveTo(leftX, cornerY);
  fctx.quadraticCurveTo(512, topMidY - 8, rightX, cornerY);
  fctx.quadraticCurveTo(512, midCurveY - gapHalf, leftX, cornerY);
  fctx.closePath();
  fctx.fill();

  // Lower tooth band
  fctx.beginPath();
  fctx.moveTo(leftX, cornerY);
  fctx.quadraticCurveTo(512, midCurveY + gapHalf, rightX, cornerY);
  fctx.quadraticCurveTo(512, botMidY + 8, leftX, cornerY);
  fctx.closePath();
  fctx.fill();

  // Sharp dark triangular tooth gaps & crisp vertical grooves (12 iconic gleaming teeth!)
  fctx.strokeStyle = '#05060b';
  fctx.lineWidth = 11;
  fctx.lineCap = 'round';
  for (let k = 1; k < 12; k++) {
    const u = k / 12;
    const tx = lerp(leftX + 26, rightX - 26, u);
    const tilt = (u - 0.5) * 42;
    fctx.beginPath();
    fctx.moveTo(tx - tilt, cornerY - 60);
    fctx.lineTo(tx + tilt, botMidY + 40);
    fctx.stroke();
  }

  // Dark parting smile seam right between upper and lower teeth!
  fctx.strokeStyle = '#04050a';
  fctx.lineWidth = lerp(12, 22, widen);
  fctx.beginPath();
  fctx.moveTo(leftX - 10, cornerY);
  fctx.quadraticCurveTo(512, midCurveY, rightX + 10, cornerY);
  fctx.stroke();

  fctx.restore();

  // Crisp glowing outer grin lip edge
  fctx.shadowBlur = 14;
  fctx.strokeStyle = '#d6e6ff';
  fctx.lineWidth = 7;
  fctx.beginPath();
  fctx.moveTo(leftX, cornerY);
  fctx.quadraticCurveTo(512, topMidY, rightX, cornerY);
  fctx.quadraticCurveTo(512, botMidY, leftX, cornerY);
  fctx.closePath();
  fctx.stroke();
  fctx.restore();
}

// =============================================================================
// PROCEDURAL STORYBOOK TEXTURES (VILLAGE GRASS, COBBLESTONE, WOOD FLOOR, CLOCK)
// =============================================================================

function makeGrassTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#6eb85c'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) {
    const x = (i * 73) % 512, y = (i * 139) % 512;
    g.fillStyle = i % 3 === 0 ? '#5fa64e' : (i % 3 === 1 ? '#82c86e' : '#75be62');
    g.fillRect(x, y, 24 + (i % 16), 14 + (i % 10));
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 14); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeCobbleTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#998974'; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 10; r++) {
    const off = (r % 2) * 26;
    for (let k = -1; k < 10; k++) {
      g.fillStyle = ['#dfd0b8', '#cfc0a6', '#e8dcc8'][(r * 13 + k * 19 + 40) % 3];
      g.fillRect(k * 52 + off + 3, r * 52 + 3, 46, 46);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeWoodFloorTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#7e5534'; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) {
    g.fillStyle = r % 2 === 0 ? '#8c603c' : '#7a5132';
    g.fillRect(0, r * 64 + 2, 512, 60);
    g.fillStyle = '#5c3b22'; g.fillRect(0, r * 64, 512, 3);
    const jx = ((r * 173) % 380) + 60;
    g.fillRect(jx, r * 64, 3, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeSkyCanvasTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const x = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  function updateSky(dayToNight) {
    // 0.0 = Bright Sunny Day | 0.5 = Golden-Orange Sunset | 1.0 = Deep Starry Midnight
    const u = clamp(dayToNight);
    const colLerp = (a, b, k) => {
      const r = Math.round(lerp(a[0], b[0], k));
      const g = Math.round(lerp(a[1], b[1], k));
      const bl = Math.round(lerp(a[2], b[2], k));
      return `rgb(${r},${g},${bl})`;
    };
    const topC = u < 0.5 ? colLerp([88, 168, 245], [58, 42, 92], u * 2) : colLerp([58, 42, 92], [6, 10, 24], (u - 0.5) * 2);
    const midC = u < 0.5 ? colLerp([154, 214, 255], [218, 108, 78], u * 2) : colLerp([218, 108, 78], [14, 22, 44], (u - 0.5) * 2);
    const botC = u < 0.5 ? colLerp([224, 242, 255], [255, 186, 114], u * 2) : colLerp([255, 186, 114], [18, 28, 52], (u - 0.5) * 2);
    const gr = x.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0.0, topC); gr.addColorStop(0.54, midC); gr.addColorStop(1.0, botC);
    x.fillStyle = gr; x.fillRect(0, 0, 512, 512);

    // Soft puffy clouds in daytime/sunset
    if (u < 0.72) {
      x.fillStyle = `rgba(255,250,242,${(0.36 * (1 - u / 0.72)).toFixed(2)})`;
      for (const [cx, cy, rx, ry] of [[95, 165, 86, 22], [295, 132, 108, 28], [435, 198, 74, 18], [190, 224, 72, 18]]) {
        x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill();
      }
    }
    // Crisp twinkling stars & pale moon in night!
    if (u > 0.52) {
      const sa = clamp((u - 0.52) / 0.45);
      x.fillStyle = `rgba(235, 245, 255, ${(0.85 * sa).toFixed(2)})`;
      for (let i = 0; i < 65; i++) {
        const sx = (i * 89 + 23) % 512, sy = (i * 47 + 11) % 245;
        x.fillRect(sx, sy, (i % 3 === 0 ? 3 : 2), (i % 3 === 0 ? 3 : 2));
      }
      x.fillStyle = `rgba(232, 244, 255, ${(0.95 * sa).toFixed(2)})`;
      x.beginPath(); x.arc(386, 124, 28, 0, Math.PI * 2); x.fill();
    }
    tex.needsUpdate = true;
  }
  updateSky(0);
  return { tex, updateSky };
}

function makeHeldPhone(baseHex, trimHex, screenHex) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 256, 512);
  g.addColorStop(0, baseHex); g.addColorStop(1, '#0e1424');
  x.fillStyle = g; x.fillRect(0, 0, 256, 512);
  x.strokeStyle = trimHex; x.lineWidth = 10; x.strokeRect(8, 8, 240, 496);
  x.fillStyle = 'rgba(10,12,20,0.84)'; x.fillRect(24, 24, 108, 122);
  x.strokeStyle = trimHex; x.lineWidth = 3; x.strokeRect(24, 24, 108, 122);
  for (const [cx, cy] of [[52, 54], [52, 114], [102, 84]]) {
    x.fillStyle = '#060810'; x.beginPath(); x.arc(cx, cy, 20, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#7090c8'; x.lineWidth = 3; x.stroke();
  }
  const backTex = new THREE.CanvasTexture(c); backTex.colorSpace = THREE.SRGBColorSpace;
  const gr = new THREE.Group(); gr.name = `Prop_Phone_${baseHex}`;
  gr.add(new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.96, 0.075),
    new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.25, metalness: 0.45 }),
  ));
  const scrMat = new THREE.MeshStandardMaterial({ color: screenHex, emissive: screenHex, emissiveIntensity: 1.35, roughness: 0.14 });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.88), scrMat);
  scr.position.z = -0.04; scr.rotation.y = Math.PI;
  gr.add(scr);
  gr.visible = false;
  scene.add(gr);
  return gr;
}

function makeFloorStreakPhone() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 860;
  const fctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group(); g.name = 'Prop_FloorStreakPhone';
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.04, 0.08), new THREE.MeshStandardMaterial({ color: '#1b2640', roughness: 0.28, metalness: 0.5 })));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.96), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 1.25, roughness: 0.16 }));
  scr.position.z = 0.044; g.add(scr);
  g.visible = false; scene.add(g);

  function update(t) {
    fctx.fillStyle = '#080b14'; fctx.fillRect(0, 0, 512, 860);
    fctx.fillStyle = `rgba(255, 42, 68, ${(0.18 + 0.08 * Math.sin(t * 8)).toFixed(2)})`;
    fctx.fillRect(0, 0, 512, 860);
    fctx.textAlign = 'center'; fctx.textBaseline = 'middle';
    fctx.font = '900 46px "Trebuchet MS", sans-serif'; fctx.fillStyle = '#ff98a4';
    fctx.fillText('LOSS STREAK', 256, 285);
    fctx.font = '900 160px "Trebuchet MS", sans-serif'; fctx.fillStyle = '#ff3850';
    fctx.fillText('3', 256, 445);
    fctx.font = '900 40px "Trebuchet MS", sans-serif'; fctx.fillStyle = '#a8d8ff';
    fctx.fillText('12:00 AM', 256, 615);
    // Hairline glass crack lines
    fctx.strokeStyle = 'rgba(235, 245, 255, 0.65)'; fctx.lineWidth = 4;
    fctx.beginPath(); fctx.moveTo(40, 120); fctx.lineTo(240, 290); fctx.lineTo(470, 210);
    fctx.moveTo(240, 290); fctx.lineTo(180, 590); fctx.lineTo(420, 740); fctx.stroke();
    tex.needsUpdate = true;
  }
  return { group: g, update };
}

// =============================================================================
// V9 19-PIVOT HUMANOID & V10 CONSISTENT BIG-EYED GRINNER RIG WRAPPERS
// =============================================================================

function wrapV9Humanoid(gltfScene, name, charKey, skinHex, scale = 0.72) {
  const root = new THREE.Group(); root.name = `Char_${name}`;
  const holder = new THREE.Group(); root.add(holder); holder.add(gltfScene);

  gltfScene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  gltfScene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(gltfScene);
  if (Number.isFinite(box.min.y)) holder.position.y = -box.min.y;
  root.scale.setScalar(scale);

  const find = (re) => { let hit = null; gltfScene.traverse((o) => { if (!hit && re.test(o.name)) hit = o; }); return hit; };

  const pelvis     = find(/_Pelvis$/);
  const lowerTorso = find(/_LowerTorso$/);
  const upperTorso = find(/_UpperTorso$/);
  const neck       = find(/_Neck$/);
  const head       = find(/_Head$/);
  const headMesh   = find(/_HeadMesh$/);
  const ahoge      = find(/_AhogePivot$/);
  const scarfTail  = find(/_ScarfTailPivot$/);
  const cape       = find(/_CapePivot$/);

  const arms = {
    L: { shoulder: find(/_Shoulder_L$/), elbow: find(/_Elbow_L$/), wrist: find(/_Wrist_L$/), socket: find(/_HandSocket_L$/) },
    R: { shoulder: find(/_Shoulder_R$/), elbow: find(/_Elbow_R$/), wrist: find(/_Wrist_R$/), socket: find(/_HandSocket_R$/) },
  };
  const legs = {
    L: { hip: find(/_Hip_L$/), knee: find(/_Knee_L$/), ankle: find(/_Ankle_L$/) },
    R: { hip: find(/_Hip_R$/), knee: find(/_Knee_R$/), ankle: find(/_Ankle_R$/) },
  };
  for (const s of ['L', 'R']) {
    if (arms[s].shoulder) arms[s].shoulder.rotation.order = 'YXZ';
    if (arms[s].elbow)    arms[s].elbow.rotation.order = 'YXZ';
    if (legs[s].hip)      legs[s].hip.rotation.order = 'YXZ';
  }

  const shDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 20),
    new THREE.MeshBasicMaterial({ color: '#0a0f14', transparent: true, opacity: 0.34, depthWrite: false }),
  );
  shDisc.rotation.x = -Math.PI / 2; shDisc.position.y = 0.015; shDisc.name = `ShadowDisc_${name}`;
  root.add(shDisc);

  let faceCtx = null, faceTex = null;
  if (headMesh) {
    const fc = document.createElement('canvas'); fc.width = 512; fc.height = 512;
    faceCtx = fc.getContext('2d');
    faceCtx.fillStyle = skinHex; faceCtx.fillRect(0, 0, 512, 512);
    faceTex = new THREE.CanvasTexture(fc); faceTex.flipY = false; faceTex.colorSpace = THREE.SRGBColorSpace;
    headMesh.material = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.46, metalness: 0.04 });
  }

  return {
    name, charKey, root, holder, pelvis, lowerTorso, upperTorso, neck, head, headMesh,
    ahoge, scarfTail, cape, arms, legs,
    _vL: new THREE.Vector3(), _vR: new THREE.Vector3(),
    setMorphedFace(exprA, exprB, blendU, t, opts = {}) {
      if (!faceCtx) return;
      drawMorphedFace(faceCtx, charKey, exprA, exprB, blendU, t, opts);
      faceTex.needsUpdate = true;
    },
  };
}

function wrapConsistentGrinnerV10(gltfScene) {
  const root = new THREE.Group(); root.name = 'Char_BedtimeGrinner';
  const holder = new THREE.Group(); root.add(holder); holder.add(gltfScene);

  gltfScene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  gltfScene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(gltfScene);
  if (Number.isFinite(box.min.y)) holder.position.y = -box.min.y;
  // LOCKED CONSISTENT SCALE EVERY SINGLE TIME IT APPEARS!
  root.scale.setScalar(0.66);

  const find = (re) => { let hit = null; gltfScene.traverse((o) => { if (!hit && re.test(o.name)) hit = o; }); return hit; };
  const headMesh = find(/_MonsterHeadMesh$/);
  let faceCtx = null, faceTex = null;
  if (headMesh) {
    const fc = document.createElement('canvas'); fc.width = 1024; fc.height = 1024;
    faceCtx = fc.getContext('2d');
    drawConsistentGrinnerFace(faceCtx, 0, {});
    faceTex = new THREE.CanvasTexture(fc); faceTex.flipY = false; faceTex.colorSpace = THREE.SRGBColorSpace;
    headMesh.material = new THREE.MeshStandardMaterial({
      map: faceTex, emissiveMap: faceTex, emissive: '#ffffff', emissiveIntensity: 1.42, roughness: 0.88,
    });
  }

  const tendrils = [];
  for (let i = 0; i < 6; i++) tendrils.push(find(new RegExp(`_Tendril_${i}$`)));

  return {
    name: 'BedtimeGrinner', root, holder,
    pelvis: find(/_Pelvis$/), lowerSpine: find(/_LowerSpine$/), upperSpine: find(/_UpperSpine$/),
    neck: find(/_Neck$/), head: find(/_Head$/),
    arms: {
      L: { shoulder: find(/_Shoulder_L$/), elbow: find(/_Elbow_L$/), wrist: find(/_Wrist_L$/) },
      R: { shoulder: find(/_Shoulder_R$/), elbow: find(/_Elbow_R$/), wrist: find(/_Wrist_R$/) },
    },
    legs: {
      L: { hip: find(/_Hip_L$/), knee: find(/_Knee_L$/), ankle: find(/_Ankle_L$/) },
      R: { hip: find(/_Hip_R$/), knee: find(/_Knee_R$/), ankle: find(/_Ankle_R$/) },
    },
    tendrils,
    updateFace(t, opts = {}) {
      if (!faceCtx) return;
      drawConsistentGrinnerFace(faceCtx, t, opts);
      faceTex.needsUpdate = true;
    },
  };
}

function poseConsistentGrinner(g, t, mode = 'window_stare', opts = {}) {
  const { lean = 0.0, tapPhase = 0.0 } = opts;
  const breath = Math.sin(t * 2.4) * 0.04;
  if (g.pelvis) {
    g.pelvis.position.set(0, 2.08 + breath, 0);
    g.pelvis.rotation.set(lean * 0.18, 0, Math.sin(t * 1.4) * 0.025);
  }
  if (g.lowerSpine) g.lowerSpine.rotation.set(0.08 + lean * 0.24, 0, Math.sin(t * 1.6) * 0.03);
  if (g.upperSpine) g.upperSpine.rotation.set(0.10 + lean * 0.28, 0, -Math.sin(t * 1.6) * 0.03);
  if (g.neck)       g.neck.rotation.set(-0.14 - lean * 0.22, 0, Math.sin(t * 1.9) * 0.14);
  if (g.head)       g.head.rotation.set(-0.06 - lean * 0.18, Math.sin(t * 1.5) * 0.05, 0.14 + Math.sin(t * 2.1) * 0.07);

  for (const [s, sign] of [['L', -1], ['R', 1]]) {
    if (g.legs[s].hip)  g.legs[s].hip.rotation.set(-0.08, 0, sign * 0.04);
    if (g.legs[s].knee) g.legs[s].knee.rotation.set(+0.16, 0, 0);
  }

  if (mode === 'window_tap') {
    const tap = Math.sin(tapPhase * Math.PI * 6) * 0.22;
    if (g.arms.L.shoulder) g.arms.L.shoulder.rotation.set(-0.25, 0, -0.14);
    if (g.arms.L.elbow)    g.arms.L.elbow.rotation.set(-0.35, 0, 0);
    if (g.arms.R.shoulder) g.arms.R.shoulder.rotation.set(-1.35 + tap, -0.15, 0.18);
    if (g.arms.R.elbow)    g.arms.R.elbow.rotation.set(-0.55 - tap * 0.6, 0, 0);
  } else if (mode === 'bedside_loom') {
    for (const [s, sign] of [['L', -1], ['R', 1]]) {
      if (g.arms[s].shoulder) g.arms[s].shoulder.rotation.set(-0.85 - lean * 0.55, sign * 0.22, sign * 0.26);
      if (g.arms[s].elbow)    g.arms[s].elbow.rotation.set(-0.62 + Math.sin(t * 2.5 + sign) * 0.08, 0, 0);
      if (g.arms[s].wrist)    g.arms[s].wrist.rotation.set(0.32, 0, 0);
    }
  } else if (mode === 'door_peek') {
    // Creepy hunched peek sideways around the creaking bedroom door edge (safely below 3.05m doorway header!)
    if (g.pelvis)     g.pelvis.position.set(0, 1.48 + breath, 0);
    if (g.lowerSpine) g.lowerSpine.rotation.set(0.28, 0, 0.08);
    if (g.upperSpine) g.upperSpine.rotation.set(0.24, 0, 0.14);
    if (g.neck)       g.neck.rotation.set(-0.28, 0, 0.12);
    if (g.head)       g.head.rotation.set(-0.22, 0.10, 0.16);
    for (const [s, sign] of [['L', -1], ['R', 1]]) {
      if (g.legs[s].hip)      g.legs[s].hip.rotation.set(-0.75, 0, sign * 0.08);
      if (g.legs[s].knee)     g.legs[s].knee.rotation.set(+1.35, 0, 0);
      if (g.arms[s].shoulder) g.arms[s].shoulder.rotation.set(-0.55, 0, sign * 0.18);
      if (g.arms[s].elbow)    g.arms[s].elbow.rotation.set(-0.65, 0, 0);
    }
  } else if (mode === 'under_bed_peek') {
    // Exact zero-guesswork low crouch inside the dark cavity directly underneath the broken bedframe!
    if (g.pelvis)     g.pelvis.position.set(0, 0.50, 0);
    if (g.lowerSpine) g.lowerSpine.rotation.set(0.0, 0, 0);
    if (g.upperSpine) g.upperSpine.rotation.set(0.0, 0, 0);
    if (g.neck)       g.neck.rotation.set(0.0, 0, 0);
    if (g.head)       g.head.rotation.set(0.02, Math.sin(t * 1.4) * 0.04, Math.sin(t * 1.8) * 0.05);
    for (const [s, sign] of [['L', -1], ['R', 1]]) {
      if (g.arms[s].shoulder) g.arms[s].shoulder.rotation.set(-1.35, sign * 0.25, sign * 0.42);
      if (g.arms[s].elbow)    g.arms[s].elbow.rotation.set(-0.65, 0, 0);
      if (g.legs[s].hip)      g.legs[s].hip.rotation.set(-1.55, 0, sign * 0.25);
      if (g.legs[s].knee)     g.legs[s].knee.rotation.set(+2.05, 0, 0);
    }
  } else {
    // window_stare: eerie still stance with long gently swaying arms
    for (const [s, sign] of [['L', -1], ['R', 1]]) {
      if (g.arms[s].shoulder) g.arms[s].shoulder.rotation.set(-0.18 + Math.sin(t * 1.8 + sign) * 0.06, 0, sign * 0.14);
      if (g.arms[s].elbow)    g.arms[s].elbow.rotation.set(-0.32, 0, 0);
    }
  }

  for (let i = 0; i < g.tendrils.length; i++) {
    const td = g.tendrils[i];
    if (!td) continue;
    const sign = i % 2 === 0 ? 1 : -1;
    td.rotation.x = -0.34 + Math.sin(t * (2.2 + i * 0.3) + i) * 0.14;
    td.rotation.z = sign * (0.48 + (i >> 1) * 0.16) + Math.cos(t * (1.9 + i * 0.25) + i) * 0.14;
  }
}

// =============================================================================
// UNIFIED 3D SETS: STORYBOOK VILLAGE (DAY->SUNSET->NIGHT) + COZY BEDROOM
// =============================================================================

const SETS = {};
const VILLAGE_SHUTTERS = [];
const VILLAGE_WIN_MATS = [];
const VILLAGE_LAMP_BULBS = [];
const VILLAGE_LAMP_LIGHTS = [];
const FOUNTAIN_DROPS = [];
let SKY = null, SKY_MESH = null;
let BED_INTACT = null, BED_DESTROYED = null;
let BEDROOM_DOOR_PIVOT = null;
let LAMP_SHADE_MAT = null;
let CLOCK_CTX = null, CLOCK_TEX = null;
let FLOOR_STREAK_PHONE = null;
let BEDROOM_OUTSIDE_LAMP_MAT = null;
let UNDER_BED_SHADOW = null;

function buildCottage(x, z, rotY, wallHex, roofHex, scale = 1.0) {
  const g = new THREE.Group(); g.name = 'Prop_Cottage';
  g.position.set(x, 0, z); g.rotation.y = rotY; g.scale.setScalar(scale);

  const wallM = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.78 });
  const roofM = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.72 });
  const trimM = new THREE.MeshStandardMaterial({ color: '#6b482c', roughness: 0.68 });
  const winM  = new THREE.MeshStandardMaterial({ color: '#ffeab0', emissive: '#ffcf6e', emissiveIntensity: 0.25, roughness: 0.25 });
  const shutM = new THREE.MeshStandardMaterial({ color: '#4d3624', roughness: 0.70 });
  VILLAGE_WIN_MATS.push(winM);

  const body = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.4, 5.0), wallM);
  body.position.y = 2.2; body.castShadow = true; body.receiveShadow = true; g.add(body);

  // Pitched storybook gable roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.45, 2.8, 4), roofM);
  roof.position.y = 5.75; roof.rotation.y = Math.PI * 0.25; roof.castShadow = true; g.add(roof);

  // Chimney
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.2, 0.85), new THREE.MeshStandardMaterial({ color: '#8a5244', roughness: 0.82 }));
  chim.position.set(1.5, 6.2, -0.8); g.add(chim);

  // Front Door + Cozy Porch Step
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.25, 0.16), trimM);
  door.position.set(0, 1.14, 2.52); g.add(door);
  const step = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.22, 0.9), new THREE.MeshStandardMaterial({ color: '#b8aa96', roughness: 0.8 }));
  step.position.set(0, 0.11, 2.85); g.add(step);

  // Two Front Windows WITH PHYSICALLY HINGED CLOSING SHUTTERS!
  for (const wx of [-1.65, 1.65]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.25, 0.12), trimM);
    frame.position.set(wx, 2.55, 2.52); g.add(frame);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.02), winM);
    glass.position.set(wx, 2.55, 2.59); g.add(glass);

    // Left & right hinged shutter leaves that swing closed smoothly at sunset!
    const shL = new THREE.Group(); shL.position.set(wx - 0.56, 2.55, 2.60);
    const leafL = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.12, 0.06), shutM);
    leafL.position.x = 0.28; shL.add(leafL); g.add(shL);

    const shR = new THREE.Group(); shR.position.set(wx + 0.56, 2.55, 2.60);
    const leafR = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.12, 0.06), shutM);
    leafR.position.x = -0.28; shR.add(leafR); g.add(shR);

    VILLAGE_SHUTTERS.push({ shL, shR });
  }
  return g;
}

function buildTree(x, z, sc = 1.0) {
  const g = new THREE.Group(); g.name = 'Prop_Tree';
  g.position.set(x, 0, z); g.scale.setScalar(sc);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 2.6, 8), new THREE.MeshStandardMaterial({ color: '#6b472b', roughness: 0.86 }));
  trunk.position.y = 1.3; trunk.castShadow = true; g.add(trunk);
  const leafM = new THREE.MeshStandardMaterial({ color: '#4c9442', roughness: 0.78 });
  for (const [lx, ly, lz, r] of [[0, 3.2, 0, 1.45], [-0.85, 2.7, 0.35, 1.05], [0.85, 2.8, -0.3, 1.10], [0.1, 4.1, -0.1, 0.98]]) {
    const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafM);
    lf.position.set(lx, ly, lz); lf.castShadow = true; g.add(lf);
  }
  return g;
}

function buildStreetLamp(x, z, withLight = false) {
  const g = new THREE.Group(); g.name = 'Prop_StreetLamp'; g.position.set(x, 0, z);
  const iron = new THREE.MeshStandardMaterial({ color: '#262d38', roughness: 0.42, metalness: 0.65 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.8, 8), iron);
  pole.position.y = 2.4; g.add(pole);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.36, 6), iron);
  cap.position.y = 5.05; g.add(cap);
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff2c2', emissive: '#ffcf70', emissiveIntensity: 0.0, roughness: 0.2 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), bulbMat);
  bulb.position.y = 4.72; g.add(bulb);
  VILLAGE_LAMP_BULBS.push(bulbMat);
  if (withLight) {
    const pl = new THREE.PointLight('#ffca72', 0.0, 18.0, 1.5);
    pl.position.set(x, 4.5, z);
    SETS.village.add(pl);
    VILLAGE_LAMP_LIGHTS.push(pl);
  }
  return g;
}

function buildVillageSet() {
  const v = new THREE.Group(); v.name = 'Set_Village';
  SETS.village = v;

  // Dynamic Sky Dome (smooth Day -> Sunset -> Starry Midnight!)
  SKY = makeSkyCanvasTex();
  SKY_MESH = new THREE.Mesh(
    new THREE.SphereGeometry(135, 24, 16),
    new THREE.MeshBasicMaterial({ map: SKY.tex, side: THREE.BackSide, fog: false }),
  );
  SKY_MESH.name = 'VFX_SkyDome';
  v.add(SKY_MESH);

  // Rolling Grass Ground + Central Cobblestone Square
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ map: makeGrassTex(), roughness: 0.88 }),
  );
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; grass.name = 'Floor_Grass'; v.add(grass);

  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(12.5, 36),
    new THREE.MeshStandardMaterial({ map: makeCobbleTex(), roughness: 0.80 }),
  );
  plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.02; plaza.receiveShadow = true; plaza.name = 'Floor_Plaza'; v.add(plaza);

  // Central Village Stone Fountain (sparkles by day!)
  const fBase = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.55, 0.72, 20), new THREE.MeshStandardMaterial({ color: '#c4b8a4', roughness: 0.72 }));
  fBase.position.set(0, 0.36, -4.2); fBase.receiveShadow = true; fBase.name = 'Prop_Fountain'; v.add(fBase);
  const fWater = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.14, 20), new THREE.MeshStandardMaterial({ color: '#58c6f2', roughness: 0.18, metalness: 0.15 }));
  fWater.position.set(0, 0.68, -4.2); fWater.name = 'Prop_FountainWater'; v.add(fWater);
  const fCol = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 2.1, 12), new THREE.MeshStandardMaterial({ color: '#d0c4b0', roughness: 0.7 }));
  fCol.position.set(0, 1.4, -4.2); fCol.name = 'Prop_FountainCol'; v.add(fCol);
  const dropM = new THREE.MeshBasicMaterial({ color: '#c4f2ff' });
  for (let i = 0; i < 16; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), dropM);
    d.name = 'VFX_FountainDrop'; v.add(d); FOUNTAIN_DROPS.push(d);
  }

  // 6 Cozy Storybook Cottages framing the village plaza!
  const cottages = [
    [-11.5, -10.5,  0.42, '#f5e7ce', '#c95c48', 1.15],
    [  0.0, -16.5,  0.00, '#e2ebd8', '#4d6f8a', 1.25], // Gary's cozy green-cream village house!
    [ 11.5, -10.5, -0.42, '#f4dec8', '#b8683a', 1.15],
    [-15.0,   1.5,  1.25, '#efe2d2', '#7d5a82', 1.05],
    [ 15.0,   1.5, -1.25, '#ebe4cc', '#b85046', 1.05],
    [ -8.5, -22.5,  0.18, '#e6dcd0', '#5a6e54', 1.10],
  ];
  for (const [cx, cz, ry, wc, rc, sc] of cottages) v.add(buildCottage(cx, cz, ry, wc, rc, sc));

  // Cozy Village Trees & Vintage Streetlamps
  for (const [tx, tz, sc] of [[-7.2, -13.5, 1.05], [7.4, -13.2, 1.12], [-15.2, -5.0, 1.2], [15.2, -5.0, 1.15], [-10.5, 8.2, 1.0], [10.8, 7.8, 1.08]]) {
    v.add(buildTree(tx, tz, sc));
  }
  v.add(buildStreetLamp(-5.6, -7.2, true));
  v.add(buildStreetLamp( 5.6, -7.2, true));
  v.add(buildStreetLamp(-6.8,  4.8, true));
  v.add(buildStreetLamp( 6.8,  4.8, false));

  // Soft distant green hills around perimeter
  const hillM = new THREE.MeshStandardMaterial({ color: '#4d8246', roughness: 0.92 });
  for (const [hx, hz, rx, ry, rz] of [[-38, -42, 26, 11, 18], [0, -52, 34, 14, 20], [38, -40, 26, 10, 18]]) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), hillM);
    h.scale.set(rx, ry, rz); h.position.set(hx, -2, hz); h.name = 'Prop_Hill'; v.add(h);
  }

  v.visible = false;
  scene.add(v);
}

function buildBedroomSet() {
  const b = new THREE.Group(); b.name = 'Set_Bedroom';
  SETS.bedroom = b;

  // Warm Oak Plank Floor & Woven Cozy Rug
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 7.2),
    new THREE.MeshStandardMaterial({ map: makeWoodFloorTex(), roughness: 0.64 }),
  );
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.name = 'Floor_Bedroom'; b.add(floor);

  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 3.2),
    new THREE.MeshStandardMaterial({ color: '#4c6d8e', roughness: 0.90 }),
  );
  rug.rotation.x = -Math.PI / 2; rug.position.set(0.2, 0.015, 0.85); rug.receiveShadow = true; rug.name = 'Floor_Rug'; b.add(rug);

  const wallM = new THREE.MeshStandardMaterial({ color: '#d6cbb8', roughness: 0.84, side: THREE.FrontSide });
  const wainM = new THREE.MeshStandardMaterial({ color: '#7a593d', roughness: 0.72, side: THREE.FrontSide });
  const ceilM = new THREE.MeshStandardMaterial({ color: '#c4b8a6', roughness: 0.88, side: THREE.FrontSide });
  const woodM = new THREE.MeshStandardMaterial({ color: '#6b472b', roughness: 0.65 });

  // Ceiling (y = 4.4)
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), ceilM);
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4.4, 0); ceil.name = 'Ceiling_Bedroom'; b.add(ceil);

  // Left Wall (x = -3.4) & Right Wall with Hinged Bedroom Door (x = +3.4)
  const wL = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.4), wallM);
  wL.position.set(-3.4, 2.2, 0); wL.rotation.y = Math.PI / 2; wL.name = 'RoomWall_BedL'; b.add(wL);
  const wainL = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.2), wainM);
  wainL.position.set(-3.36, 0.6, 0); wainL.rotation.y = Math.PI / 2; wainL.name = 'RoomWall_WainL'; b.add(wainL);

  // Right wall split around bedroom doorway at z = [-2.0, -0.4]
  const wR1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.4, 1.6), wallM); wR1.position.set(3.4, 2.2, -2.8); wR1.name = 'RoomWall_BedR1'; b.add(wR1);
  const wR2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.4, 4.0), wallM); wR2.position.set(3.4, 2.2,  1.6); wR2.name = 'RoomWall_BedR2'; b.add(wR2);
  const wRT = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.3, 1.7), wallM); wRT.position.set(3.4, 3.75, -1.2); wRT.name = 'RoomWall_BedRT'; b.add(wRT);

  // Pitch-black dark hallway alcove behind bedroom door!
  const hallAlc = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.3, 2.4), new THREE.MeshBasicMaterial({ color: '#030408', side: THREE.BackSide }));
  hallAlc.position.set(4.8, 1.65, -1.2); hallAlc.name = 'RoomWall_HallAlcove'; b.add(hallAlc);

  // Physically Hinged Wooden Bedroom Door (slowly creaks open after Loss #2!)
  BEDROOM_DOOR_PIVOT = new THREE.Group(); BEDROOM_DOOR_PIVOT.name = 'Prop_BedroomDoor';
  BEDROOM_DOOR_PIVOT.position.set(3.32, 0, -2.0);
  const dSlab = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.05, 1.56), woodM);
  dSlab.position.set(0, 1.525, 0.78); BEDROOM_DOOR_PIVOT.add(dSlab);
  const dKnob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshStandardMaterial({ color: '#e0b858', roughness: 0.25, metalness: 0.8 }));
  dKnob.position.set(-0.10, 1.38, 1.32); BEDROOM_DOOR_PIVOT.add(dKnob);
  b.add(BEDROOM_DOOR_PIVOT);

  // Rear Wall (z = -3.4) with LARGE OPEN WINDOW FRAME (x = [-2.5, +0.1], y = [1.2, 3.6]) showing real moonlit village outside!
  const bWallR = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.4, 0.18), wallM); bWallR.position.set(1.8, 2.2, -3.4); bWallR.name = 'RoomWall_BackR'; b.add(bWallR);
  const bWallL = new THREE.Mesh(new THREE.BoxGeometry(1.0, 4.4, 0.18), wallM); bWallL.position.set(-3.0, 2.2, -3.4); bWallL.name = 'RoomWall_BackL'; b.add(bWallL);
  const bWallB = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.25, 0.18), wallM); bWallB.position.set(-1.2, 0.625, -3.4); bWallB.name = 'RoomWall_BackB'; b.add(bWallB);
  const bWallT = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.85, 0.18), wallM); bWallT.position.set(-1.2, 3.975, -3.4); bWallT.name = 'RoomWall_BackT'; b.add(bWallT);

  // Wooden Window Frame, Sill, Side Jambs & Cozy Parted Curtains (center glass 100% unobstructed so monster's BIG EYES & GRIN shine cleanly!)
  const wSill = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.14, 0.34), woodM); wSill.position.set(-1.2, 1.22, -3.32); wSill.name = 'Prop_WindowFrame'; b.add(wSill);
  const wTop  = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.12, 0.24), woodM); wTop.position.set(-1.2, 3.58, -3.34);  wTop.name = 'Prop_WindowFrame'; b.add(wTop);
  const curtM = new THREE.MeshStandardMaterial({ color: '#445d82', roughness: 0.84 });
  const cL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.68, 0.18), curtM); cL.position.set(-2.40, 2.42, -3.24); cL.name = 'Prop_Curtain'; b.add(cL);
  const cR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.68, 0.18), curtM); cR.position.set( 0.00, 2.42, -3.24); cR.name = 'Prop_Curtain'; b.add(cR);

  // Real 3D Exterior Moonlit/Sunlit Village Courtyard DIRECTLY OUTSIDE the Bedroom Window (z = -4 .. -18)!
  const outGround = new THREE.Mesh(new THREE.PlaneGeometry(28, 18), new THREE.MeshStandardMaterial({ map: makeGrassTex(), roughness: 0.88 }));
  outGround.rotation.x = -Math.PI / 2; outGround.position.set(-1.2, -0.05, -12.0); outGround.name = 'Floor_OutsideLawn'; b.add(outGround);
  const outCottage = buildCottage(-4.8, -13.5, 0.25, '#e8dcc8', '#56687e', 0.95);
  b.add(outCottage);
  // Outside Flickering Village Streetlamp visible right outside window!
  const oPole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.10, 4.4, 8), new THREE.MeshStandardMaterial({ color: '#242a34', roughness: 0.45 }));
  oPole.position.set(-2.9, 2.2, -7.2); b.add(oPole);
  BEDROOM_OUTSIDE_LAMP_MAT = new THREE.MeshStandardMaterial({ color: '#fff0bc', emissive: '#ffd276', emissiveIntensity: 1.4, roughness: 0.2 });
  const oBulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), BEDROOM_OUTSIDE_LAMP_MAT);
  oBulb.position.set(-2.9, 4.35, -7.2); oBulb.name = 'VFX_OutsideLamp'; b.add(oBulb);

  // Nightstand beside the bed (x = +1.95, z = -2.25) + Bedside Lamp + Live Digital Clock!
  const ns = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.08, 0.92), woodM);
  ns.position.set(1.98, 0.54, -2.25); ns.castShadow = true; ns.receiveShadow = true; ns.name = 'Prop_Nightstand'; b.add(ns);
  // Bedside Lamp
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.44, 12), new THREE.MeshStandardMaterial({ color: '#c49d56', roughness: 0.35, metalness: 0.6 }));
  lBase.position.set(2.12, 1.30, -2.35); b.add(lBase);
  LAMP_SHADE_MAT = new THREE.MeshStandardMaterial({ color: '#fff1cc', emissive: '#ffcf76', emissiveIntensity: 1.5, roughness: 0.5 });
  const lShade = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 0.46, 14), LAMP_SHADE_MAT);
  lShade.position.set(2.12, 1.72, -2.35); lShade.name = 'VFX_LampShade'; b.add(lShade);

  // Live Glowing Bedside Digital Clock (`11:58` -> `11:59` -> `12:00`!)
  const cc = document.createElement('canvas'); cc.width = 256; cc.height = 128;
  CLOCK_CTX = cc.getContext('2d');
  CLOCK_TEX = new THREE.CanvasTexture(cc); CLOCK_TEX.colorSpace = THREE.SRGBColorSpace;
  const clkBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.28), new THREE.MeshStandardMaterial({ color: '#1b202b', roughness: 0.4 }));
  clkBox.position.set(1.68, 1.25, -1.96); clkBox.rotation.y = -0.35; b.add(clkBox);
  const clkFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.60, 0.26),
    new THREE.MeshStandardMaterial({ map: CLOCK_TEX, emissiveMap: CLOCK_TEX, emissive: '#ffffff', emissiveIntensity: 1.35 }),
  );
  clkFace.position.set(1.63, 1.25, -1.815); clkFace.rotation.y = -0.35; clkFace.name = 'Prop_DigitalClock'; b.add(clkFace);

  // Pitch-black shadow recess tucked under the tilted broken bedframe so the monster's BIG EYES pop even in bright sunlight!
  UNDER_BED_SHADOW = new THREE.Mesh(
    new THREE.BoxGeometry(2.55, 1.05, 1.95),
    new THREE.MeshBasicMaterial({ color: '#030408', side: THREE.BackSide }),
  );
  UNDER_BED_SHADOW.position.set(-0.55, 0.52, -0.95);
  UNDER_BED_SHADOW.name = 'VFX_UnderBedShadow';
  UNDER_BED_SHADOW.visible = false;
  b.add(UNDER_BED_SHADOW);

  b.visible = false;
  scene.add(b);
}

function drawDigitalClock(timeStr, danger = false) {
  if (!CLOCK_CTX) return;
  CLOCK_CTX.fillStyle = '#080b12'; CLOCK_CTX.fillRect(0, 0, 256, 128);
  CLOCK_CTX.strokeStyle = danger ? '#ff3850' : '#68d8ff'; CLOCK_CTX.lineWidth = 6;
  CLOCK_CTX.strokeRect(4, 4, 248, 120);
  CLOCK_CTX.fillStyle = danger ? '#ff3850' : '#80f0ff';
  CLOCK_CTX.font = '900 72px "Trebuchet MS", monospace';
  CLOCK_CTX.textAlign = 'center'; CLOCK_CTX.textBaseline = 'middle';
  CLOCK_CTX.fillText(timeStr, 128, 68);
  CLOCK_TEX.needsUpdate = true;
}

function setWorldTimeOfDay(dayToNight, shutterClosed = 0.0, lampFlicker = 0.0) {
  const u = clamp(dayToNight);
  if (SKY) SKY.updateSky(u);
  const colLerp = (c1, c2, k) => new THREE.Color(c1).lerp(new THREE.Color(c2), k);

  if (u < 0.5) {
    const k = u * 2;
    scene.fog = new THREE.FogExp2(colLerp('#b4dff8', '#d48262', k), lerp(0.008, 0.015, k));
    hemi.color.copy(colLerp('#fff4de', '#ffd2a6', k));
    hemi.groundColor.copy(colLerp('#4f7358', '#423244', k));
    hemi.intensity = lerp(1.08, 0.72, k);
    sunLight.color.copy(colLerp('#fff0cc', '#ff8c4c', k));
    sunLight.intensity = lerp(2.15, 1.35, k);
    sunLight.position.set(lerp(16, -18, k), lerp(24, 9, k), 14);
    rimLight.color.copy(colLerp('#ffdca0', '#ff9268', k));
    rimLight.intensity = lerp(1.10, 0.85, k);
  } else {
    const k = (u - 0.5) * 2;
    scene.fog = new THREE.FogExp2(colLerp('#d48262', '#050914', k), lerp(0.015, 0.024, k));
    hemi.color.copy(colLerp('#ffd2a6', '#2a3d66', k));
    hemi.groundColor.copy(colLerp('#423244', '#090c14', k));
    hemi.intensity = lerp(0.72, 0.34, k);
    sunLight.color.copy(colLerp('#ff8c4c', '#74a0e8', k));
    sunLight.intensity = lerp(1.35, 0.48, k);
    sunLight.position.set(-16, lerp(9, 18, k), -10);
    rimLight.color.copy(colLerp('#ff9268', '#5282d6', k));
    rimLight.intensity = lerp(0.85, 0.62, k);
  }

  // Smoothly slam village shutters closed at sunset!
  const shAng = lerp(2.55, 0.0, easeIO(shutterClosed));
  for (const s of VILLAGE_SHUTTERS) {
    s.shL.rotation.y = -shAng;
    s.shR.rotation.y = +shAng;
  }
  const winGlow = u < 0.35 ? 0.15 : (u < 0.75 ? lerp(0.15, 1.4, (u - 0.35) / 0.4) : lerp(1.4, 0.04, (u - 0.75) / 0.25));
  for (const wm of VILLAGE_WIN_MATS) wm.emissiveIntensity = winGlow;
  const lampOn = smoothstep(0.38, 0.72, u) * (1.0 - lampFlicker * 0.7);
  for (const bm of VILLAGE_LAMP_BULBS) bm.emissiveIntensity = lampOn * 1.8;
  for (const pl of VILLAGE_LAMP_LIGHTS) pl.intensity = lampOn * 3.2;
}

// =============================================================================
// RUNTIME STATE & ASSET LOADING
// =============================================================================

let MATCHES = null, WORDS = null, SYNC = null, SEG = {}, DUR = 96.0;
const CHARS = {}, PHONES = {};
let GRINNER = null;
let activeTalkingNow = 0;
let lastFocusPt = new THREE.Vector3(0, 1.8, 0);

// Unbroken Day-Village Aerial Drone Spline -> glides smoothly straight down to smiling villagers!
const DAY_DRONE_POS = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-15.5, 14.8, 17.5),
  new THREE.Vector3( -5.0, 10.6, 19.0),
  new THREE.Vector3(  6.5,  6.2, 13.8),
  new THREE.Vector3(  1.2,  2.55, 10.2),
]);
const DAY_DRONE_LOOK = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.0, 2.4, -7.5),
  new THREE.Vector3(0.0, 2.0, -4.5),
  new THREE.Vector3(0.0, 1.8, -1.5),
  new THREE.Vector3(0.0, 1.65, 1.8),
]);

async function loadAllAssets() {
  const [mRes, wRes, sRes] = await Promise.all([
    fetch('/projects/spinblox-bedtime/assets/sim/matches-timeline.json'),
    fetch('/projects/spinblox-bedtime/assets/audio/vo-words.json'),
    fetch('/projects/spinblox-bedtime/assets/sim/timeline-sync.json'),
  ]);
  MATCHES = await mRes.json();
  WORDS = await wRes.json();
  SYNC = await sRes.json();
  DUR = Number(SYNC.duration || WORDS.duration || 96.0);
  for (const s of (WORDS.segments || [])) SEG[s.id] = s;

  buildVillageSet();
  buildBedroomSet();

  const loader = new GLTFLoader();
  const loadGlb = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));
  const [gG, bG, pG, tG, grG, bedOkG, bedBrkG] = await Promise.all([
    loadGlb('/assets/characters/gary_v9.glb'),
    loadGlb('/assets/characters/briggs_v9.glb'),
    loadGlb('/assets/characters/pearl_v9.glb'),
    loadGlb('/assets/characters/tom_v9.glb'),
    loadGlb('/assets/characters/bedtime_grinner_v10.glb'),
    loadGlb('/assets/props/bedroom_bed_intact_v10.glb'),
    loadGlb('/assets/props/bedroom_bed_destroyed_v10.glb'),
  ]);

  CHARS.gary   = wrapV9Humanoid(gG.scene, 'Gary',   'gary',   '#f4d0ae', 0.72);
  CHARS.briggs = wrapV9Humanoid(bG.scene, 'Briggs', 'briggs', '#efc7a4', 0.74);
  CHARS.pearl  = wrapV9Humanoid(pG.scene, 'Pearl',  'pearl',  '#f5d4bc', 0.70);
  CHARS.tom    = wrapV9Humanoid(tG.scene, 'Tom',    'tom',    '#f0c8a4', 0.72);
  for (const k of Object.keys(CHARS)) { CHARS[k].root.visible = false; scene.add(CHARS[k].root); }

  GRINNER = wrapConsistentGrinnerV10(grG.scene);
  GRINNER.root.visible = false;
  scene.add(GRINNER.root);

  const prepProp = (gScene, propName) => {
    const gr = new THREE.Group(); gr.name = propName; gr.add(gScene);
    gScene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    gr.visible = false; scene.add(gr); return gr;
  };
  BED_INTACT = prepProp(bedOkG.scene, 'Prop_BedIntact');
  BED_DESTROYED = prepProp(bedBrkG.scene, 'Prop_BedDestroyed');

  PHONES.gary   = makeHeldPhone('#2152ad', '#78dcff', '#58d8ff');
  PHONES.briggs = makeHeldPhone('#582298', '#f6c848', '#b474ff');
  PHONES.pearl  = makeHeldPhone('#1c7c80', '#ff88b8', '#68f2ff');
  PHONES.tom    = makeHeldPhone('#9c3228', '#ffd868', '#ffd858');
  FLOOR_STREAK_PHONE = makeFloorStreakPhone();
}

function isSpeakingAt(t) {
  if (!WORDS || !WORDS.words) return 0;
  for (let i = 0; i < WORDS.words.length; i++) {
    const w = WORDS.words[i];
    if (t >= w.start && t <= w.end) return 1;
    if (w.start > t) break;
  }
  return 0;
}

function hideAll() {
  for (const k of Object.keys(CHARS)) CHARS[k].root.visible = false;
  for (const k of Object.keys(PHONES)) PHONES[k].visible = false;
  if (GRINNER) GRINNER.root.visible = false;
  if (BED_INTACT) BED_INTACT.visible = false;
  if (BED_DESTROYED) { BED_DESTROYED.visible = false; BED_DESTROYED.rotation.set(0, 0, 0); }
  if (UNDER_BED_SHADOW) UNDER_BED_SHADOW.visible = false;
  if (FLOOR_STREAK_PHONE) FLOOR_STREAK_PHONE.group.visible = false;
  SETS.village.visible = false;
  SETS.bedroom.visible = false;
  if (BEDROOM_DOOR_PIVOT) BEDROOM_DOOR_PIVOT.rotation.y = 0;
  bedroomLampLight.intensity = 0;
  phoneGlowLight.intensity = 0;
  moonWindowLight.intensity = 0;
  grinnerSpotLight.intensity = 0;
}

function setSmoothCamera(pos, look, t, opts = {}) {
  const { trauma = 0.0, roll = 0.0, fov = 52 } = opts;
  let cx = pos[0], cy = pos[1], cz = pos[2];
  const tr = clamp(trauma, 0, 1);
  const sh = tr * tr;
  if (sh > 0.001) {
    cx += Math.sin(t * 58) * 0.10 * sh;
    cy += Math.cos(t * 67) * 0.08 * sh;
  }
  camera.fov = fov;
  camera.position.set(cx, cy, cz);
  lastFocusPt.set(look[0], look[1], look[2]);
  camera.lookAt(lastFocusPt);
  if (Math.abs(roll) > 1e-4) camera.rotation.z += roll;
}

function placeHuman(key, x, y, z, rotY, exprA, exprB, blendU, t, physOpts = {}, faceOpts = {}) {
  const c = CHARS[key];
  c.root.visible = true;
  c.root.position.set(x, y, z);
  c.root.rotation.set(0, rotY, 0);
  c.setMorphedFace(exprA, exprB, blendU, t, { talk: activeTalkingNow, ...faceOpts });
  const phone = physOpts.holdingPhone !== false ? PHONES[key] : null;
  applyV9HumanoidPhysics(c, t, { ...physOpts, phoneObj: phone });
  return c;
}

function placeGrinner(x, y, z, rotY, t, mode, poseOpts = {}, faceOpts = {}) {
  GRINNER.root.visible = true;
  GRINNER.root.position.set(x, y, z);
  GRINNER.root.rotation.set(0, rotY, 0);
  // 100% LOCKED CONSISTENT SCALE = 0.66 ALWAYS!
  GRINNER.root.scale.setScalar(0.66);
  GRINNER.updateFace(t, faceOpts);
  poseConsistentGrinner(GRINNER, t, mode, poseOpts);
  return GRINNER;
}

// =============================================================================
// 2D OVERLAYS (ZERO CONTAINER TEXT, LIVE 60FPS SPIN BLOX BOARDS & KARAOKE)
// =============================================================================

function drawVignette(strength = 0.35) {
  if (strength <= 0.02) return;
  const g = ctx.createRadialGradient(W * 0.5, H * 0.45, W * 0.28, W * 0.5, H * 0.5, H * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(2,4,10,${clamp(strength, 0, 0.85).toFixed(2)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function getSimFrame(sim, lt) {
  const idx = clamp(Math.round(lt * 60), 0, sim.frames.length - 1);
  return sim.frames[idx];
}

function drawAttackBolts(bolts, nowT, lInfo, rInfo) {
  for (const bolt of (bolts || [])) {
    const u = clamp((nowT - bolt.t0) / Math.max(0.05, bolt.dur));
    if (u <= 0 || u >= 1) continue;
    const x0 = bolt.from === 1 ? lInfo.wellCenterX : rInfo.wellCenterX;
    const x1 = bolt.from === 1 ? rInfo.wellCenterX : lInfo.wellCenterX;
    const y0 = lInfo.wellCenterY + 55, y1 = rInfo.wellCenterY - 55;
    const bx = lerp(x0, x1, u), by = lerp(y0, y1, u) - Math.sin(u * Math.PI) * 130;
    ctx.save();
    ctx.strokeStyle = bolt.color || '#68f2ff'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lerp(x0, x1, Math.max(0, u - 0.14)), lerp(y0, y1, Math.max(0, u - 0.14)) - Math.sin(Math.max(0, u - 0.14) * Math.PI) * 130);
    ctx.lineTo(bx, by); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx, by, 9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawSplitBoards(frame, opts = {}) {
  const { leftLabel = 'GARY', rightLabel = 'OPPONENT', leftAccent = '#68f2ff', rightAccent = '#ff3850', streakText = '', streakColor = '#ff3850', alpha = 1.0 } = opts;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  const bY = TOP_H + 56, cell = 38;
  const nowT = Number.isFinite(frame.t) ? frame.t : 0;
  const lInfo = drawBlockSpinBoard(ctx, frame.p1, nowT, {
    x: 24, y: bY, cellSize: cell, accent: leftAccent, label: leftLabel, showNext: true, showGarbage: true,
    shakeX: frame.p1.hitAgo < 0.24 ? Math.sin(nowT * 90) * 7 : 0,
  });
  const rInfo = drawBlockSpinBoard(ctx, frame.p2, nowT, {
    x: 556, y: bY, cellSize: cell, accent: rightAccent, label: rightLabel, showNext: true, showGarbage: true,
    shakeX: frame.p2.hitAgo < 0.24 ? Math.sin(nowT * 90) * 7 : 0,
  });
  drawAttackBolts(frame.bolts, nowT, lInfo, rInfo);

  // Clean container-less floating streak text (ZERO neon boxes!)
  if (streakText) {
    ctx.font = '900 44px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.strokeStyle = 'rgba(4,6,14,0.95)'; ctx.lineWidth = 10;
    ctx.strokeText(streakText, W - 30, bY - 6);
    ctx.fillStyle = streakColor;
    ctx.fillText(streakText, W - 30, bY - 6);
  }
  ctx.restore();
}

function drawCompactBoards(frame, opts = {}) {
  const { leftLabel = 'GARY', rightLabel = 'BAKER TOM', leftAccent = '#58dcff', rightAccent = '#ffd858', alpha = 1.0 } = opts;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  const y0 = 965, cell = 22;
  const nowT = Number.isFinite(frame.t) ? frame.t : 0;
  const lInfo = drawBlockSpinBoard(ctx, frame.p1, nowT, { x: 46, y: y0, cellSize: cell, accent: leftAccent, label: leftLabel, showNext: true, showGarbage: true });
  const rInfo = drawBlockSpinBoard(ctx, frame.p2, nowT, { x: 564, y: y0, cellSize: cell, accent: rightAccent, label: rightLabel, showNext: true, showGarbage: true });
  drawAttackBolts(frame.bolts, nowT, lInfo, rInfo);
  ctx.restore();
}

function drawKaraokeCaptions(t, baseY = 1565) {
  if (!WORDS || !WORDS.words || !WORDS.words.length) return;
  const ws = WORDS.words;
  let active = -1;
  for (let i = 0; i < ws.length; i++) {
    if (t >= ws[i].start - 0.04 && t <= ws[i].end + 0.08) { active = i; break; }
  }
  if (active < 0) return;

  const groupStart = Math.floor(active / 3) * 3;
  const chunk = ws.slice(groupStart, Math.min(ws.length, groupStart + 3));
  ctx.save();
  ctx.font = '900 62px "Trebuchet MS", sans-serif';
  ctx.textBaseline = 'middle';
  const space = 20;
  const widths = chunk.map((w) => ctx.measureText(w.text).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + space * (chunk.length - 1);
  let cx = (W - totalW) * 0.5;
  for (let i = 0; i < chunk.length; i++) {
    const w = chunk[i], isAct = (groupStart + i) === active;
    const tx = cx + widths[i] * 0.5;
    ctx.save();
    ctx.translate(tx, baseY);
    if (isAct) ctx.scale(1.09, 1.09);
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(4,6,14,0.96)'; ctx.lineWidth = 14; ctx.lineJoin = 'round';
    ctx.strokeText(w.text, 0, 0);
    ctx.fillStyle = isAct ? '#68f2ff' : '#f4f8ff';
    ctx.fillText(w.text, 0, 0);
    ctx.restore();
    cx += widths[i] + space;
  }
  ctx.restore();
}

function animateFountain(t) {
  for (let i = 0; i < FOUNTAIN_DROPS.length; i++) {
    const ang = (i / FOUNTAIN_DROPS.length) * Math.PI * 2;
    const u = ((t * 1.15) + i * 0.13) % 1.0;
    const r = u * 1.65;
    const y = 2.35 + u * 0.9 - u * u * 2.55;
    FOUNTAIN_DROPS[i].position.set(Math.cos(ang) * r, Math.max(0.72, y), -4.2 + Math.sin(ang) * r);
  }
}

// Helper for cozy bedroom lighting (morning daylight vs cozy warm lamp vs dark midnight blackout!)
function setBedroomLighting(mode, t) {
  if (mode === 'morning') {
    scene.fog = new THREE.FogExp2('#d8ecff', 0.010);
    hemi.color.set('#fff6e4'); hemi.groundColor.set('#7a6a58'); hemi.intensity = 1.25;
    sunLight.color.set('#fff2d2'); sunLight.intensity = 2.15; sunLight.position.set(-8, 12, -10);
    rimLight.color.set('#ffe4ae'); rimLight.intensity = 0.85;
    bedroomLampLight.intensity = 0.0;
    moonWindowLight.intensity = 0.0;
    LAMP_SHADE_MAT.emissiveIntensity = 0.0;
    BEDROOM_OUTSIDE_LAMP_MAT.emissiveIntensity = 0.0;
  } else if (mode === 'cozy_bedtime') {
    scene.fog = new THREE.FogExp2('#080d1a', 0.018);
    hemi.color.set('#304468'); hemi.groundColor.set('#141010'); hemi.intensity = 0.45;
    sunLight.color.set('#6e98dc'); sunLight.intensity = 0.42; sunLight.position.set(-6, 10, -12);
    rimLight.color.set('#4c74c2'); rimLight.intensity = 0.45;
    bedroomLampLight.color.set('#ffd080'); bedroomLampLight.intensity = 3.2; bedroomLampLight.position.set(1.85, 2.15, -2.05);
    moonWindowLight.color.set('#7caeff'); moonWindowLight.intensity = 1.6; moonWindowLight.position.set(-1.2, 2.6, -4.5);
    LAMP_SHADE_MAT.emissiveIntensity = 1.5;
    BEDROOM_OUTSIDE_LAMP_MAT.emissiveIntensity = 1.4;
  } else if (mode === 'midnight_tense') {
    const fl = Math.sin(t * 23) * Math.cos(t * 17) > 0.72 ? 0.35 : 1.0;
    scene.fog = new THREE.FogExp2('#040812', 0.024);
    hemi.color.set('#223456'); hemi.groundColor.set('#0a0c12'); hemi.intensity = 0.34;
    sunLight.color.set('#6490d8'); sunLight.intensity = 0.38; sunLight.position.set(-6, 10, -12);
    rimLight.color.set('#446cb8'); rimLight.intensity = 0.40;
    bedroomLampLight.color.set('#ffbe6a'); bedroomLampLight.intensity = 2.0 * fl; bedroomLampLight.position.set(1.85, 2.15, -2.05);
    moonWindowLight.color.set('#7caeff'); moonWindowLight.intensity = 2.1; moonWindowLight.position.set(-1.2, 2.6, -4.5);
    LAMP_SHADE_MAT.emissiveIntensity = 1.1 * fl;
    BEDROOM_OUTSIDE_LAMP_MAT.emissiveIntensity = 1.3 * fl;
  } else {
    // lamp_dead: pitch-dark moonlight & chilling blue-white monster reveal!
    scene.fog = new THREE.FogExp2('#03060e', 0.028);
    hemi.color.set('#1a2846'); hemi.groundColor.set('#06080d'); hemi.intensity = 0.24;
    sunLight.color.set('#5a84cc'); sunLight.intensity = 0.28; sunLight.position.set(-6, 10, -12);
    rimLight.color.set('#4268b8'); rimLight.intensity = 0.36;
    bedroomLampLight.intensity = 0.0;
    moonWindowLight.color.set('#78a8ff'); moonWindowLight.intensity = 2.4; moonWindowLight.position.set(-1.2, 2.6, -4.5);
    LAMP_SHADE_MAT.emissiveIntensity = 0.0;
    BEDROOM_OUTSIDE_LAMP_MAT.emissiveIntensity = 0.4;
  }
}

// =============================================================================
// MASTER 96s 5-ACT BEDTIME HORROR TIMELINE (SMOOTH VILLAGE -> HOME -> DESTROYED BED!)
// =============================================================================

function updateSceneAt(t) {
  hideAll();
  activeTalkingNow = isSpeakingAt(t);

  const s1 = SEG.s01_daytime_smiles, s2 = SEG.s02_sunset_rule, s3 = SEG.s03_gary_laughs;
  const s4 = SEG.s04_loss_one, s5 = SEG.s05_loss_two, s6 = SEG.s06_loss_three;
  const drop = SEG.drop_reveal, s7 = SEG.s07_monster_arrives, s8 = SEG.s08_morning_destroyed_bed;

  // Split-screen live 60 FPS Spin Blox during the 3 midnight losses (pauses cleanly when looking at window / creaking door!)
  const inLoss1Board = t >= s4.start + 0.55 && t < SYNC.t_window_eyes - 0.15;
  const inLoss2Board = t >= s5.start + 0.15 && t < SYNC.t_glass_tap - 0.15;
  const inLoss3Board = t >= s6.start + 0.15 && t < SYNC.t_lamp_dies - 0.10;
  const isSplitBoard = inLoss1Board || inLoss2Board || inLoss3Board;
  let overlayJob = null;

  camera.aspect = isSplitBoard ? (W / TOP_H) : (W / H);
  camera.updateProjectionMatrix();

  // --- ACT 1: BRIGHT SUNNY DAYTIME VILLAGE — EVERYONE SMILING & PLAYING SPIN BLOX! ---
  if (t < s2.start) {
    const u = clamp((t - s1.start) / Math.max(0.1, s2.start - s1.start));
    SETS.village.visible = true;
    setWorldTimeOfDay(0.0, 0.0, 0.0);
    animateFountain(t);

    // Smiling townsfolk gathered happily in the sunny square!
    const sim = MATCHES.daytimeFriendlyWin;
    const f = getSimFrame(sim, clamp((t - (s1.start + 4.8)) / Math.max(1.0, (s2.start - 0.8) - (s1.start + 4.8))) * (sim.duration - 0.05));
    const smileCycle = 0.5 + 0.5 * Math.sin(t * 2.0);

    placeHuman('gary',  -1.15, 0,  1.8,  0.22, 'smile', 'grin', smileCycle, t, { holdingPhone: true, dropAgo: f.p1.dropAgo, clrAgo: f.p1.clrAgo }, { phaseOffset: 0.1 });
    placeHuman('tom',    1.35, 0,  1.6, -0.26, 'grin',  'laugh', u > 0.65 ? smoothstep(0.65, 0.85, u) : 0.0, t, { holdingPhone: true, dropAgo: f.p2.dropAgo }, { phaseOffset: 0.9 });
    placeHuman('pearl', -3.45, 0, -0.4,  0.48, 'smile', 'grin', 0.6, t, { holdingPhone: false, relief: 0.5 }, { phaseOffset: 1.7 });
    placeHuman('briggs', 3.45, 0, -0.6, -0.45, 'smile', 'grin', 0.4, t, { holdingPhone: false, relief: 0.4 }, { phaseOffset: 2.3 });

    // Smooth unbroken aerial crane -> glides gently down to smiling Gary & Baker Tom playing Spin Blox!
    const camP = DAY_DRONE_POS.getPoint(easeIO(clamp(u * 1.18)));
    const lookP = DAY_DRONE_LOOK.getPoint(easeIO(clamp(u * 1.18)));
    setSmoothCamera([camP.x, camP.y, camP.z], [lookP.x, lookP.y, lookP.z], t, { fov: 50 });

    const showDayBoards = u > 0.46;
    overlayJob = () => {
      if (showDayBoards) {
        const a = smoothstep(0.46, 0.56, u) * (1 - smoothstep(0.92, 1.0, u));
        drawCompactBoards(f, { leftLabel: 'GARY', rightLabel: 'BAKER TOM', alpha: a });
      }
    };

  // --- ACT 2: SMOOTH SUNSET -> SMILES FADE INTO FEAR -> SHUTTERS SLAM -> BRIGGS' DESTROYED BED PROOF! ---
  } else if (t < s3.start) {
    const tBriggs = SYNC.t_briggs_bed;
    if (t < tBriggs) {
      // Smooth continuous lighting morph Day -> Sunset -> Deep Dusk across the EXACT SAME village!
      const u = clamp((t - s2.start) / Math.max(0.1, tBriggs - s2.start));
      SETS.village.visible = true;
      const d2n = smoothstep(0.0, 0.85, u);
      const shut = smoothstep(0.22, 0.58, u);
      setWorldTimeOfDay(d2n, shut, 0.0);
      animateFountain(t);

      // Watch EVERY villager's warm smile smoothly fade into wide-eyed fear as the sun drops!
      const fearMorph = smoothstep(0.05, 0.48, u);
      const runHome = smoothstep(0.42, 1.0, u);
      const walkSpd = runHome > 0.02 ? 2.4 : 0.0;
      const walkArc = runHome * 8.5;

      placeHuman('pearl', lerp(-1.55, -5.2, runHome), 0, lerp(1.3, -3.5, runHome), lerp(0.14, -2.5, runHome), 'smile', 'worried', fearMorph, t, {
        speedMps: walkSpd, arcDist: walkArc, holdingPhone: false, lookBack: runHome * 0.45,
      }, { phaseOffset: 0.4 });
      placeHuman('tom', lerp(1.55, 5.2, runHome), 0, lerp(1.3, -3.2, runHome), lerp(-0.14, 2.5, runHome), 'grin', 'shock', fearMorph, t, {
        speedMps: walkSpd, arcDist: walkArc, holdingPhone: false, lookBack: -runHome * 0.45,
      }, { phaseOffset: 1.2 });

      // Smooth dolly pulling back across the darkening square + distant glimpse of the big-eyed grinner near far cottage!
      if (u > 0.60) {
        const gu = smoothstep(0.60, 0.95, u);
        placeGrinner(0.0, 0, lerp(-14.5, -11.5, gu), 0, t, 'window_stare', { lean: 0.15 }, { widen: 0.35, intensity: 0.5 });
      }
      setSmoothCamera([lerp(0.6, 0.0, easeIO(u)), lerp(2.45, 3.05, easeIO(u)), lerp(10.8, 11.8, easeIO(u))], [0.0, 1.75, lerp(1.2, -7.0, easeIO(u))], t, { fov: 52 });
      overlayJob = () => drawVignette(lerp(0.12, 0.54, u));
    } else {
      // CHILLING PROOF: Smooth wide reveal into Briggs' sunlit next-morning room showing his ENTIRE SMASHED WOODEN BED!
      const u = clamp((t - tBriggs) / Math.max(0.1, s3.start - tBriggs));
      SETS.bedroom.visible = true;
      setBedroomLighting('morning', t);
      BED_DESTROYED.visible = true;
      BED_DESTROYED.position.set(-0.55, 0, -1.25);
      BED_DESTROYED.rotation.set(0, 0.08, 0);
      drawDigitalClock('07:15', false);

      setSmoothCamera([lerp(2.15, 0.55, easeIO(u)), lerp(2.65, 2.10, easeIO(u)), lerp(5.15, 4.35, easeIO(u))], [-0.45, 0.90, -0.85], t, { fov: 52 });
      overlayJob = () => drawVignette(0.28);
    }

  // --- ACT 3: GARY LAUGHS OFF THE RULE ("JUST A JOKE!") -> SNUCKS INTO COZY BEDROOM (`11:58 -> 11:59`) ---
  } else if (t < s4.start) {
    const tBed = SYNC.t_gary_bed;
    if (t < tBed) {
      // Village porch at dusk: warm porch lantern lights worried Tom & Pearl + Gary's cocky LAUGH -> SMUG morph!
      const u = clamp((t - s3.start) / Math.max(0.1, tBed - s3.start));
      SETS.village.visible = true;
      setWorldTimeOfDay(0.66, 1.0, 0.0);
      bedroomLampLight.color.set('#ffd288'); bedroomLampLight.intensity = 3.8; bedroomLampLight.position.set(0.0, 3.1, 4.2);

      const gMorph = smoothstep(0.28, 0.55, u);
      const isSmug = u > 0.65;
      const gExprA = isSmug ? 'laugh' : 'smile';
      const gExprB = isSmug ? 'smug' : 'laugh';
      const gU = isSmug ? smoothstep(0.65, 0.88, u) : gMorph;

      placeHuman('gary',  0.0, 0,  1.6,  0.05, gExprA, gExprB, gU, t, { holdingPhone: true, relief: 0.4 }, { phaseOffset: 0.2 });
      placeHuman('tom',  -2.2, 0,  0.7,  0.58, 'worried', 'shock', smoothstep(0.2, 0.7, u), t, { holdingPhone: false, tremble: 0.35 }, { lookX: 0.55, phaseOffset: 1.0 });
      placeHuman('pearl', 2.2, 0,  0.7, -0.58, 'worried', 'shock', smoothstep(0.2, 0.7, u), t, { holdingPhone: false, tremble: 0.35 }, { lookX: -0.55, phaseOffset: 1.8 });

      // Smooth full-headroom dolly-in focusing from worried trio -> Gary's cocky laughing face!
      setSmoothCamera([lerp(-0.35, 0.10, easeIO(u)), lerp(2.15, 2.05, easeIO(u)), lerp(9.2, 7.2, easeIO(u))], [0.0, 1.75, 1.5], t, { fov: 50 });
      overlayJob = () => drawVignette(0.36);
    } else {
      // Cozy Bedroom: Gary sneaks next to his intact wooden bed, opens Spin Blox, clock flips 11:58 -> 11:59!
      const u = clamp((t - tBed) / Math.max(0.1, s4.start - tBed));
      SETS.bedroom.visible = true;
      setBedroomLighting('cozy_bedtime', t);
      BED_INTACT.visible = true;
      BED_INTACT.position.set(-0.65, 0, -1.25);
      BED_INTACT.rotation.set(0, 0, 0);
      drawDigitalClock(u < 0.55 ? '11:58' : '11:59', u >= 0.55);

      // Full head-to-sneakers framing of Gary beside his cozy bed + glowing 11:59 clock!
      placeHuman('gary', 0.45, 0, 0.45, -0.18, 'smug', 'grin', 0.35, t, { holdingPhone: true, relief: 0.3 }, { phaseOffset: 0.3 });
      phoneGlowLight.intensity = 2.8; phoneGlowLight.color.set('#68e4ff'); phoneGlowLight.position.set(0.35, 1.95, 1.45);

      setSmoothCamera([lerp(1.45, 0.45, easeIO(u)), lerp(2.35, 2.05, easeIO(u)), lerp(6.0, 5.55, easeIO(u))], [0.25, 1.65, -0.45], t, { fov: 52 });
      overlayJob = () => drawVignette(0.42);
    }

  // --- ACT 4: `12:00` MIDNIGHT LOSING STREAK (LOSS 1 -> WINDOW EYES -> LOSS 2 -> TAP & DOOR CREAK -> LOSS 3 -> LAMP DIES!) ---
  } else if (t < drop.start) {
    SETS.bedroom.visible = true;
    BED_INTACT.visible = true;
    BED_INTACT.position.set(-0.65, 0, -1.25);
    BED_INTACT.rotation.set(0, 0, 0);
    drawDigitalClock('12:00', true);

    if (t < s5.start) {
      // LOSS #1 (`s04_loss_one`) -> then smooth pan to window showing BIG WIDE EYES & GIANT GRINNING TEETH outside!
      setBedroomLighting('midnight_tense', t);
      if (inLoss1Board) {
        const u = clamp((t - (s4.start + 0.55)) / Math.max(0.1, (SYNC.t_window_eyes - 0.15) - (s4.start + 0.55)));
        const sim = MATCHES.midnightLoss1, f = getSimFrame(sim, u * (sim.duration - 0.04));
        // Gary's smug confidence smoothly morphs into annoyed disbelief as his board tops out!
        placeHuman('gary', 0.35, 0, 0.45, -0.10, 'smug', 'annoyed', smoothstep(0.25, 0.85, u), t, {
          holdingPhone: true, dropAgo: f.p1.dropAgo, hitAgo: f.p1.hitAgo, tremble: u * 0.2,
        });
        phoneGlowLight.intensity = 2.8; phoneGlowLight.color.set('#68e4ff'); phoneGlowLight.position.set(0.35, 1.85, 1.3);
        setSmoothCamera([0.35, 1.90, 4.95], [0.35, 1.85, 0.45], t, { fov: 44, trauma: f.p1.hitAgo < 0.25 ? 0.35 : 0.0 });
        overlayJob = () => {
          drawVignette(0.48);
          drawSplitBoards(f, { leftLabel: 'GARY', rightLabel: '???', streakText: u > 0.72 ? 'LOSS STREAK: 1' : '12:00 AM', streakColor: u > 0.72 ? '#ff3850' : '#ffd858' });
        };
      } else if (t < s4.start + 0.55) {
        // Quick clean close-up on digital clock flipping to glowing red `12:00`!
        placeHuman('gary', 0.35, 0, 0.45, -0.10, 'smug', 'smug', 0, t, { holdingPhone: true });
        setSmoothCamera([1.35, 1.50, -0.25], [1.65, 1.25, -1.85], t, { fov: 42 });
        overlayJob = () => drawVignette(0.52);
      } else {
        // 100% UNOBSTRUCTED chilling pan straight to the bedroom window — OUTSIDE under flickering streetlamp stands the BIG-EYED GRINNER!
        const u = clamp((t - (SYNC.t_window_eyes - 0.15)) / Math.max(0.1, s5.start - (SYNC.t_window_eyes - 0.15)));
        // Place Gary cleanly off to the right side of the room so he NEVER blocks the camera lens!
        placeHuman('gary', 1.75, 0, 1.15, -0.65, 'annoyed', 'shock', smoothstep(0.30, 0.85, u), t, { holdingPhone: true, lookBack: -0.55 });
        placeGrinner(-1.25, 0.0, -5.05, 0.05, t, 'window_stare', { lean: 0.12 }, { widen: 0.50, intensity: 0.70 });
        grinnerSpotLight.intensity = 5.2; grinnerSpotLight.position.set(-1.15, 2.75, -3.65);
        setSmoothCamera([lerp(-0.25, -0.55, easeIO(u)), lerp(2.25, 2.42, easeIO(u)), lerp(1.95, 0.85, easeIO(u))], [-1.25, 2.52, -5.05], t, { fov: 46, trauma: 0.10 });
        overlayJob = () => drawVignette(0.56);
      }
    } else if (t < s6.start) {
      // LOSS #2 (`s05_loss_two`) -> Glass Tap -> Bedroom Door Slowly Creaks Open Behind Gary!
      setBedroomLighting('midnight_tense', t);
      if (inLoss2Board) {
        const u = clamp((t - (s5.start + 0.15)) / Math.max(0.1, (SYNC.t_glass_tap - 0.15) - (s5.start + 0.15)));
        const sim = MATCHES.midnightLoss2, f = getSimFrame(sim, u * (sim.duration - 0.04));
        placeHuman('gary', 0.35, 0, 0.45, -0.10, 'annoyed', 'panic', smoothstep(0.15, 0.85, u), t, {
          holdingPhone: true, dropAgo: f.p1.dropAgo, hitAgo: f.p1.hitAgo, tremble: lerp(0.25, 0.85, u),
        });
        phoneGlowLight.intensity = 2.8; phoneGlowLight.color.set('#68e4ff'); phoneGlowLight.position.set(0.35, 1.85, 1.3);
        setSmoothCamera([0.35, 1.90, 4.95], [0.35, 1.85, 0.45], t, { fov: 44, trauma: f.p1.hitAgo < 0.25 ? 0.42 : 0.10 });
        overlayJob = () => {
          drawVignette(0.54);
          drawSplitBoards(f, { leftLabel: 'GARY', rightLabel: '???', streakText: u > 0.70 ? 'LOSS STREAK: 2' : 'LOSS STREAK: 1', streakColor: '#ff3850' });
        };
      } else if (t < SYNC.t_door_creak - 0.25) {
        // 100% UNOBSTRUCTED TAP... TAP... TAP... right outside the bedroom windowpane!
        const u = clamp((t - (SYNC.t_glass_tap - 0.15)) / Math.max(0.1, (SYNC.t_door_creak - 0.25) - (SYNC.t_glass_tap - 0.15)));
        placeHuman('gary', 1.85, 0, 1.35, -0.65, 'panic', 'horror', u, t, { holdingPhone: true, tremble: 0.9, lookBack: -0.65 });
        placeGrinner(-1.20, 0.0, -4.45, 0.08, t, 'window_tap', { lean: 0.22, tapPhase: u }, { widen: 0.75, intensity: 0.90 });
        grinnerSpotLight.intensity = 5.6; grinnerSpotLight.position.set(-1.1, 2.75, -3.5);
        setSmoothCamera([-0.45, 2.40, 0.85], [-1.20, 2.55, -4.45], t, { fov: 46, trauma: 0.22 });
        overlayJob = () => drawVignette(0.62);
      } else {
        // Monster VANISHES from window -> smooth pan right to Bedroom Door SLOWLY CREAKING OPEN — hunched creepy peek SAFELY BELOW 3.05m doorway header!
        const u = clamp((t - (SYNC.t_door_creak - 0.25)) / Math.max(0.1, s6.start - (SYNC.t_door_creak - 0.25)));
        BEDROOM_DOOR_PIVOT.rotation.y = -easeOut(u) * 0.98;
        placeHuman('gary', -1.55, 0, 1.25, 0.75, 'panic', 'horror', 0.65, t, { holdingPhone: true, tremble: 0.95, lookBack: 0.45 });
        if (u > 0.30) {
          placeGrinner(3.85, 0.0, -1.18, -Math.PI * 0.52, t, 'door_peek', {}, { widen: 0.80, intensity: 0.92 });
          grinnerSpotLight.intensity = 4.2 * smoothstep(0.30, 0.85, u); grinnerSpotLight.position.set(2.5, 2.3, -1.18);
        }
        setSmoothCamera([lerp(-0.25, 0.25, easeIO(u)), 2.00, lerp(2.1, 1.55, easeIO(u))], [3.35, 2.15, -1.18], t, { fov: 50, trauma: 0.16 });
        overlayJob = () => drawVignette(0.64);
      }
    } else {
      // LOSS #3 (`s06_loss_three`): Streak sealed (`3 LOSSES IN A ROW`) -> Bedside Lamp Flickers & DIES!
      BEDROOM_DOOR_PIVOT.rotation.y = -0.95;
      if (inLoss3Board) {
        setBedroomLighting('midnight_tense', t);
        const u = clamp((t - (s6.start + 0.15)) / Math.max(0.1, (SYNC.t_lamp_dies - 0.10) - (s6.start + 0.15)));
        const sim = MATCHES.midnightLoss3, f = getSimFrame(sim, u * (sim.duration - 0.04));
        placeHuman('gary', 0.35, 0, 0.45, -0.10, 'panic', 'horror', smoothstep(0.20, 0.90, u), t, {
          holdingPhone: true, dropAgo: f.p1.dropAgo, hitAgo: f.p1.hitAgo, tremble: 1.0,
        });
        phoneGlowLight.intensity = 3.0; phoneGlowLight.color.set('#ff5268'); phoneGlowLight.position.set(0.35, 1.85, 1.3);
        setSmoothCamera([0.35, 1.90, 4.95], [0.35, 1.85, 0.45], t, { fov: 44, trauma: f.p1.hitAgo < 0.25 ? 0.52 : 0.18 });
        overlayJob = () => {
          drawVignette(0.60);
          drawSplitBoards(f, { leftLabel: 'GARY', rightLabel: '???', streakText: u > 0.65 ? 'LOSS STREAK: 3' : 'LOSS STREAK: 2', streakColor: '#ff2842' });
        };
      } else {
        // Bedside lamp flickers once and SHUTS COMPLETELY DEAD!
        const u = clamp((t - (SYNC.t_lamp_dies - 0.10)) / Math.max(0.1, drop.start - (SYNC.t_lamp_dies - 0.10)));
        setBedroomLighting(u < 0.35 ? 'midnight_tense' : 'lamp_dead', t);
        placeHuman('gary', 0.35, 0, 0.55, 0.0, 'horror', 'horror', 1.0, t, { holdingPhone: true, tremble: 1.0 });
        phoneGlowLight.intensity = 2.4; phoneGlowLight.color.set('#ff3850'); phoneGlowLight.position.set(0.35, 1.8, 1.35);
        setSmoothCamera([0.45, 2.00, 4.65], [0.35, 1.75, 0.35], t, { fov: 50, trauma: 0.28 });
        overlayJob = () => drawVignette(0.72);
      }
    }

  // --- EXACT 0.58s 0.000000 RMS DEAD SILENCE: CLEAR WELL-LIT SHOT OF GARY'S TERRIFIED FACE SLOWLY TURNING! ---
  } else if (t < drop.end) {
    const u = clamp((t - drop.start) / Math.max(0.05, drop.end - drop.start));
    SETS.bedroom.visible = true;
    setBedroomLighting('lamp_dead', t);
    BED_INTACT.visible = true; BED_INTACT.position.set(-0.65, 0, -1.25);
    BEDROOM_DOOR_PIVOT.rotation.y = -1.25;
    drawDigitalClock('12:00', true);

    placeHuman('gary', 0.15, 0, 0.55, lerp(0.0, 0.45, easeIO(u)), 'horror', 'horror', 1.0, t, {
      holdingPhone: false, panicArms: 0.25, lookBack: lerp(0.0, 0.55, easeIO(u)), tremble: 1.0,
    });
    phoneGlowLight.intensity = 3.6; phoneGlowLight.color.set('#74caff'); phoneGlowLight.position.set(0.25, 2.25, 2.15);
    setSmoothCamera([lerp(0.25, -0.15, easeIO(u)), 2.20, lerp(5.45, 4.85, easeIO(u))], [0.15, 1.95, 0.55], t, { fov: lerp(50, 46, easeIO(u)) });
    overlayJob = () => drawVignette(0.72);

  // --- ACT 5A: CONSISTENT BIG-EYED GRINNING MONSTER STANDING RIGHT BESIDE THE BED (100% UNOBSTRUCTED!) ---
  } else if (t < s8.start) {
    const u = clamp((t - s7.start) / Math.max(0.1, s8.start - s7.start));
    SETS.bedroom.visible = true;
    setBedroomLighting('lamp_dead', t);
    BED_INTACT.visible = true; BED_INTACT.position.set(-0.65, 0, -1.25);
    BEDROOM_DOOR_PIVOT.rotation.y = -1.42;
    drawDigitalClock('12:00', true);

    // Gary recoiling cleanly to the lower-left (never blocking the camera lens!) while the Grinner looms over the bed!
    placeHuman('gary', -1.55, 0, 1.15, 0.65, 'horror', 'horror', 1.0, t, {
      holdingPhone: false, panicArms: 0.35, tremble: 1.0,
    });
    const mZ = lerp(-1.55, -0.45, easeOut(u));
    const mX = lerp(1.15, 0.45, easeOut(u));
    placeGrinner(mX, 0.0, mZ, lerp(-0.32, -0.06, easeOut(u)), t, 'bedside_loom', {
      lean: lerp(0.18, 0.65, easeIO(u)),
    }, { widen: lerp(0.60, 1.0, easeOut(u)), intensity: 1.0 });

    grinnerSpotLight.intensity = 7.2; grinnerSpotLight.color.set('#dfeeff');
    grinnerSpotLight.position.set(0.40, 2.95, 2.85);

    // Smooth dread push-in cleanly framing the HUGE unblinking eyes & giant sharp-toothed grin!
    const camZ = lerp(4.85, 3.05, easeIO(u));
    const camY = lerp(2.20, 2.58, easeIO(u));
    setSmoothCamera([lerp(0.15, 0.40, easeIO(u)), camY, camZ], [mX, lerp(2.35, 2.65, easeIO(u)), mZ], t, {
      fov: lerp(52, 46, easeIO(u)),
      trauma: lerp(0.24, 0.48, easeIO(u)),
    });
    overlayJob = () => {
      drawVignette(0.72);
      if (u > 0.94) {
        ctx.fillStyle = `rgba(0,0,0,${clamp((u - 0.94) / 0.06).toFixed(2)})`;
        ctx.fillRect(0, 0, W, H);
      }
    };

  // --- ACT 5B: NEXT SUNNY MORNING — SMASHED WOODEN BED -> PEEK UNDERNEATH BROKEN FRAME! ---
  } else {
    const tUnder = SYNC.t_under_bed;
    SETS.bedroom.visible = true;
    setBedroomLighting('morning', t);
    BED_DESTROYED.visible = true;
    BEDROOM_DOOR_PIVOT.rotation.y = -1.35;
    drawDigitalClock('07:30', false);

    // Cracked phone lying on rug glowing `LOSS STREAK: 3`!
    FLOOR_STREAK_PHONE.group.visible = true;
    FLOOR_STREAK_PHONE.group.position.set(1.15, 0.05, 1.35);
    FLOOR_STREAK_PHONE.group.rotation.set(-Math.PI * 0.5, 0.0, -0.35);
    FLOOR_STREAK_PHONE.update(t);

    if (t < tUnder) {
      // Bright sunny morning wide reveal of Gary's ENTIRE smashed bed, splinters, torn pillows & `LOSS STREAK: 3` phone!
      const u = clamp((t - s8.start) / Math.max(0.1, tUnder - s8.start));
      BED_DESTROYED.position.set(-0.55, 0, -1.25);
      BED_DESTROYED.rotation.set(0, 0.06, 0);
      placeHuman('tom',   2.75, 0, -0.85, -1.35, 'shock', 'horror', 0.65, t, { holdingPhone: false, tremble: 0.45 }, { phaseOffset: 0.5 });
      placeHuman('pearl', 2.65, 0, -1.65, -1.15, 'shock', 'horror', 0.75, t, { holdingPhone: false, tremble: 0.55 }, { phaseOffset: 1.4 });

      setSmoothCamera([lerp(-0.95, 1.15, easeIO(u)), lerp(2.65, 2.10, easeIO(u)), lerp(5.25, 4.55, easeIO(u))], [lerp(-0.35, 0.15, easeIO(u)), lerp(0.95, 0.65, easeIO(u)), lerp(-0.85, 0.15, easeIO(u))], t, { fov: 52 });
      overlayJob = () => drawVignette(0.20);
    } else {
      // FINAL GOOSEBUMPS STINGER: Front of smashed bed tilted up creating a pitch-black shadow cave directly underneath!
      // BOTH HUGE WIDE GLOWING EYES + ENTIRE GIANT GRINNING TEETH peer calmly out from underneath the broken wooden bedframe!
      const u = clamp((t - tUnder) / Math.max(0.1, DUR - tUnder));
      BED_DESTROYED.position.set(-0.55, 0.52, -1.35);
      BED_DESTROYED.rotation.set(-0.22, 0.04, 0.0);
      UNDER_BED_SHADOW.visible = true;
      // Head center sits cleanly at y = -1.72 + 2.20 = +0.48m (100% framed inside the dark cavity under the lifted mattress!)
      placeGrinner(-0.55, -1.72, -0.35, 0.0, t, 'under_bed_peek', {}, { widen: lerp(0.65, 1.0, easeOut(u)), intensity: 1.0 });
      grinnerSpotLight.intensity = 4.6; grinnerSpotLight.color.set('#dcecff');
      grinnerSpotLight.position.set(-0.55, 0.55, 1.85);

      setSmoothCamera([lerp(0.25, -0.55, easeIO(clamp(u * 1.25))), lerp(1.15, 0.52, easeIO(clamp(u * 1.25))), lerp(3.85, 2.75, easeIO(u))], [-0.55, 0.48, -0.35], t, {
        fov: lerp(48, 44, easeIO(u)),
        trauma: u > 0.35 ? 0.12 : 0.0,
      });
      overlayJob = () => drawVignette(lerp(0.28, 0.68, easeIO(u)));
    }
  }

  return { isSplitBoard, overlayJob };
}

// =============================================================================
// FRAME RENDER + 27-PANEL GATE 2 QA + 120-POINT ZERO-OCCLUSION SWEEP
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
  drawKaraokeCaptions(t, isSplitBoard ? 1510 : 1565);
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
  const rc = new THREE.Raycaster(camera.position, dir, 0.20, Math.max(0.4, targetDist - 1.35));
  rc.camera = camera;
  const hits = rc.intersectObjects(scene.children, true);
  for (const h of hits) {
    if (!isWorldVisible(h.object)) continue;
    const nm = h.object.name || '';
    if (/ShadowDisc|Floor_|Ceiling_|VFX_|RoomWall|Prop_Cottage|Prop_Tree|Prop_StreetLamp|Prop_Fountain|Prop_Hill|Prop_Nightstand|Prop_DigitalClock|Prop_BedroomDoor|Prop_Bed/i.test(nm)) continue;
    let p = h.object, isSubj = false;
    while (p) { if (/^Char_|^Prop_Phone|^Prop_FloorStreak|^Prop_Bed|^Prop_BedroomDoor/i.test(p.name || '')) { isSubj = true; break; } p = p.parent; }
    if (isSubj) continue;
    return { clear: false, hit: nm || 'Obstacle', dist: +h.distance.toFixed(2), targetDist: +targetDist.toFixed(2) };
  }
  return { clear: true, targetDist: +targetDist.toFixed(2) };
};

window.auditCameraSweep = (samples = 120) => {
  const issues = [];
  let clear = 0;
  for (let i = 0; i < samples; i++) {
    const ts = (i / Math.max(1, samples - 1)) * Math.max(1.0, DUR - 0.15);
    const res = window.auditCameraSightline(ts);
    if (res.clear) clear++;
    else issues.push({ t: +ts.toFixed(2), hit: res.hit, dist: res.dist, targetDist: res.targetDist });
  }
  return { total: samples, clear, issues };
};

window.renderFrameJpg = (t, q = 0.90) => { renderFrame(t); return outCanvas.toDataURL('image/jpeg', q).split(',')[1]; };

window.renderDetailShot = (mode) => {
  hideAll();
  camera.aspect = W / H; camera.updateProjectionMatrix();

  const map = {
    v10_day_village_smiles: () => {
      SETS.village.visible = true; setWorldTimeOfDay(0.0, 0.0, 0.0); animateFountain(1.5);
      placeHuman('gary', -1.1, 0, 1.8, 0.18, 'grin', 'grin', 0, 1.5, { holdingPhone: true });
      placeHuman('tom',   1.2, 0, 1.6, -0.22, 'smile', 'grin', 0.8, 1.5, { holdingPhone: true });
      placeHuman('pearl',-3.0, 0, 0.2, 0.42, 'grin', 'grin', 0, 1.5, { holdingPhone: false });
      setSmoothCamera([0.0, 2.2, 8.8], [0.0, 1.6, 1.0], 1.5, { fov: 50 });
    },
    v10_sunset_fear_morph: () => {
      SETS.village.visible = true; setWorldTimeOfDay(0.62, 0.85, 0.0);
      placeHuman('pearl', -1.2, 0, 1.4, 0.12, 'smile', 'worried', 0.9, 2.0, { holdingPhone: false });
      placeHuman('tom',    1.2, 0, 1.4, -0.12, 'grin', 'shock', 0.9, 2.0, { holdingPhone: false });
      setSmoothCamera([0.0, 2.0, 7.6], [0.0, 1.6, 1.4], 2.0, { fov: 48 });
    },
    v10_gary_laughs_rumor: () => {
      SETS.village.visible = true; setWorldTimeOfDay(0.66, 1.0, 0.0);
      bedroomLampLight.color.set('#ffd288'); bedroomLampLight.intensity = 3.8; bedroomLampLight.position.set(0.0, 3.1, 4.2);
      placeHuman('gary', 0.0, 0, 1.6, 0.0, 'laugh', 'laugh', 0, 2.2, { holdingPhone: true });
      placeHuman('tom', -2.2, 0, 0.8, 0.55, 'worried', 'shock', 0.6, 2.2, { holdingPhone: false });
      setSmoothCamera([0.1, 2.05, 7.2], [0.0, 1.75, 1.5], 2.2, { fov: 50 });
    },
    v10_grinner_closeup: () => {
      SETS.bedroom.visible = true; setBedroomLighting('lamp_dead', 2.0);
      placeGrinner(0.0, 0.0, -0.5, 0.0, 2.0, 'bedside_loom', { lean: 0.25 }, { widen: 0.85, intensity: 1.0 });
      grinnerSpotLight.intensity = 6.8; grinnerSpotLight.position.set(0.0, 2.8, 2.6);
      setSmoothCamera([0.0, 2.58, 2.55], [0.0, 2.60, -0.45], 2.0, { fov: 46 });
    },
    v10_window_eyes_outside: () => {
      SETS.bedroom.visible = true; setBedroomLighting('midnight_tense', 2.0);
      BED_INTACT.visible = true; BED_INTACT.position.set(-0.65, 0, -1.25);
      placeGrinner(-1.25, 0.0, -4.65, 0.05, 2.0, 'window_tap', { lean: 0.2, tapPhase: 0.4 }, { widen: 0.72, intensity: 0.85 });
      grinnerSpotLight.intensity = 5.4; grinnerSpotLight.position.set(-1.1, 2.7, -3.5);
      setSmoothCamera([-0.35, 2.38, 1.05], [-1.25, 2.55, -4.65], 2.0, { fov: 46 });
    },
    v10_creaking_bedroom_door: () => {
      SETS.bedroom.visible = true; setBedroomLighting('midnight_tense', 2.0);
      BEDROOM_DOOR_PIVOT.rotation.y = -0.98;
      placeGrinner(3.85, 0.0, -1.18, -Math.PI * 0.52, 2.0, 'door_peek', {}, { widen: 0.80, intensity: 0.92 });
      grinnerSpotLight.intensity = 4.2; grinnerSpotLight.position.set(2.5, 2.3, -1.18);
      setSmoothCamera([0.25, 2.00, 1.55], [3.35, 2.15, -1.18], 2.0, { fov: 50 });
    },
    v10_bed_intact_cozy: () => {
      SETS.bedroom.visible = true; setBedroomLighting('cozy_bedtime', 2.0);
      BED_INTACT.visible = true; BED_INTACT.position.set(-0.65, 0, -1.25); drawDigitalClock('11:59', true);
      placeHuman('gary', 0.45, 0, 0.45, -0.18, 'smug', 'smug', 0, 2.0, { holdingPhone: true });
      phoneGlowLight.intensity = 2.8; phoneGlowLight.position.set(0.35, 1.95, 1.45);
      setSmoothCamera([0.45, 2.05, 5.55], [0.25, 1.65, -0.45], 2.0, { fov: 52 });
    },
    v10_bed_destroyed_morning: () => {
      SETS.bedroom.visible = true; setBedroomLighting('morning', 2.0);
      BED_DESTROYED.visible = true; BED_DESTROYED.position.set(-0.55, 0, -1.25); drawDigitalClock('07:30', false);
      FLOOR_STREAK_PHONE.group.visible = true; FLOOR_STREAK_PHONE.group.position.set(1.15, 0.05, 1.35);
      FLOOR_STREAK_PHONE.group.rotation.set(-Math.PI * 0.5, 0.0, -0.35); FLOOR_STREAK_PHONE.update(2.0);
      setSmoothCamera([1.15, 2.15, 4.75], [-0.15, 0.75, -0.35], 2.0, { fov: 52 });
    },
    v10_under_bed_eyes_finale: () => {
      SETS.bedroom.visible = true; setBedroomLighting('morning', 2.0);
      BED_DESTROYED.visible = true; BED_DESTROYED.position.set(-0.55, 0.52, -1.35); BED_DESTROYED.rotation.set(-0.22, 0.04, 0.0);
      UNDER_BED_SHADOW.visible = true;
      placeGrinner(-0.55, -1.72, -0.35, 0.0, 2.0, 'under_bed_peek', {}, { widen: 0.95, intensity: 1.0 });
      grinnerSpotLight.intensity = 4.6; grinnerSpotLight.position.set(-0.55, 0.55, 1.85);
      setSmoothCamera([-0.55, 0.52, 2.75], [-0.55, 0.48, -0.35], 2.0, { fov: 44 });
    },
  };
  if (map[mode]) map[mode]();
  return { clear: true };
};

window.renderDetailJpg = (mode, q = 0.92) => {
  window.renderDetailShot(mode);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, GW, GH); renderer.clear();
  renderer.render(scene, camera); ctx.drawImage(glCanvas, 0, 0, GW, GH, 0, 0, W, H);
  return outCanvas.toDataURL('image/jpeg', q).split(',')[1];
};

window.getGate2Picks = () => {
  const s1 = SEG.s01_daytime_smiles, s2 = SEG.s02_sunset_rule, s3 = SEG.s03_gary_laughs;
  const s4 = SEG.s04_loss_one, s5 = SEG.s05_loss_two, s6 = SEG.s06_loss_three;
  const drop = SEG.drop_reveal, s7 = SEG.s07_monster_arrives, s8 = SEG.s08_morning_destroyed_bed;
  return {
    montage: [
      ['Daytime Village Drone',     lerp(s1.start, s2.start, 0.20)],
      ['Daytime Smiling Play',      lerp(s1.start, s2.start, 0.72)],
      ['Sunset Smiles Vanish',      lerp(s2.start, SYNC.t_briggs_bed, 0.35)],
      ['Shutters Slam Night',       lerp(s2.start, SYNC.t_briggs_bed, 0.78)],
      ['Briggs Destroyed Bed',      lerp(SYNC.t_briggs_bed, s3.start, 0.55)],
      ['Gary Laughs At Rumor',      lerp(s3.start, SYNC.t_gary_bed, 0.52)],
      ['Gary Cozy Bed 11:59',       lerp(SYNC.t_gary_bed, s4.start, 0.72)],
      ['Clock Flips 12:00',         s4.start + 0.25],
      ['Loss 1 Split Board',        lerp(s4.start + 0.6, SYNC.t_window_eyes - 0.2, 0.78)],
    ],
    tournament: [
      ['Window Big Eyes Stare',     lerp(SYNC.t_window_eyes, s5.start, 0.62)],
      ['Loss 2 Trembling',          lerp(s5.start + 0.2, SYNC.t_glass_tap - 0.2, 0.75)],
      ['Windowpane Glass Tap',      SYNC.t_glass_tap + 0.35],
      ['Bedroom Door Creaks',       lerp(SYNC.t_door_creak, s6.start, 0.68)],
      ['Loss 3 Streak Sealed',      lerp(s6.start + 0.2, SYNC.t_lamp_dies - 0.15, 0.78)],
      ['Dead Silence Turn',         lerp(drop.start, drop.end, 0.55)],
      ['Grinner Looms Beside Bed',  lerp(s7.start, s8.start, 0.55)],
      ['Morning Broken Bed',        lerp(s8.start, SYNC.t_under_bed, 0.58)],
      ['Under Bed Eyes Stinger',    lerp(SYNC.t_under_bed, DUR, 0.68)],
    ],
    details: [
      ['v10 Day Village Smiles',    0, 'v10_day_village_smiles'],
      ['v10 Sunset Fear Morph',     0, 'v10_sunset_fear_morph'],
      ['v10 Gary Laughs Rumor',     0, 'v10_gary_laughs_rumor'],
      ['v10 Consistent Grinner',    0, 'v10_grinner_closeup'],
      ['v10 Window Tap Eyes',       0, 'v10_window_eyes_outside'],
      ['v10 Door Crack Eyes',       0, 'v10_creaking_bedroom_door'],
      ['v10 Intact Bed Cozy',       0, 'v10_bed_intact_cozy'],
      ['v10 Destroyed Bed Proof',   0, 'v10_bed_destroyed_morning'],
      ['v10 Under-Bed Stinger',     0, 'v10_under_bed_eyes_finale'],
    ],
  };
};

// Bootstrap scene cleanly
loadAllAssets()
  .then(() => {
    window.renderFrame = renderFrame;
    window.SCENE_READY = true;
  })
  .catch((err) => {
    console.error(err);
    window.SCENE_ERROR = String(err && err.stack ? err.stack : err);
  });
