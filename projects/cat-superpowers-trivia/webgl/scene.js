// ============================================================================
// Purrfect Squad Cat-Superpowers Trivia (>100s 9:16 v14)
// "Why Cats Are Secretly Superhuman"
// ============================================================================
// Showcases ALL 5 upgraded CahBoo-v14 studio skills in a >100s vertical Short:
//   1. `r6-pro-layered-cast`: Pure 6-part classic blocky R6 cast w/ 512x512
//      painted cloth, stitched leather & scratched armor (`gary_r6pro`,
//      `mira_r6pro`, `briggs_r6pro` — ZERO SkinnedMesh, ZERO joint cuts!)
//   2. `cahboo-cartoon-acting-and-faces`: Snappy 0.14s easeOutBack pose pops,
//      syllable talk-bounce, tremble, kneel + STRICT ZERO-OVAL & ZERO-SAD-CURVE
//      word-synced comic faces (`comic_faces_lipsync.js` @ 57a5653)!
//   3. `blender-rich-world-sets`: Fresh Royal Starlight Cat-Science Library &
//      Moonlit Observatory (midnight sapphire/walnut chiaroscuro, moonlit
//      gothic spire window, 4 Cycles-baked v14 cat-science props, 3 Cycles PBR
//      cats, & 6 live-swapping diegetic chalkboard diagrams!).
//   4. `arcane-and-comic-vfx`: Twin ear-radar rings, 0.3s gravity-flip rings,
//      colossal 5-layer 3D nested 25-150 Hz purr-healing tunnel, billowing
//      dust puffs, floating cartoon thought bubbles & anime speed-lines!
//   5. `multi-voice-comedy-audio`: 4-voice Gemini 3.8 Flash TTS + 4-chapter
//      Lyria BGM + ~36 real CC0 foley cues + exact 0.60s 0.000000 RMS drop!
// ============================================================================

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { setupStudioIBL, applyAnimeRimLight, createVolumetricGodRay } from '/assets/vfx/v12_shader_vfx.js';
import {
  bindR6ProRig,
  applyR6CartoonPose,
  evalSpeechActivity,
  attachPropToHand,
  snapBack,
} from '/assets/engine/r6_cartoon_acting.js';
import {
  attachComicFaceController,
  evalLipSyncViseme,
} from '/assets/engine/comic_faces_lipsync.js';
import {
  createArcaneRuneCircle,
  createNestedArcaneBarrier,
  createManaSparkleField,
  createEnergyBirds,
  createBillowingSmokeCloud,
  createShatterBurst,
  drawComicOverlay2D,
} from '/assets/vfx/arcane_comic_vfx.js';

const W = 1080;
const H = 1920;
const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const u = clamp((x - e0) / Math.max(1e-6, e1 - e0), 0, 1);
  return u * u * (3 - 2 * u);
};

const params = new URLSearchParams(window.location.search);
const GL_SCALE = clamp(parseFloat(params.get('glscale') || '1.0'), 0.4, 1.0);
const FAST_SHADOW = params.get('fastshadow') === '1';

const outCanvas = document.getElementById('out');
const outCtx = outCanvas.getContext('2d');

const glW = Math.round(W * GL_SCALE);
const glH = Math.round(H * GL_SCALE);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setSize(glW, glH, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0c1122');
scene.fog = new THREE.FogExp2('#10172c', 0.013);

const camera = new THREE.PerspectiveCamera(54, W / H, 0.12, 180);

// Moody Starlight Chiaroscuro IBL (0.30 so glowing cyan/gold magic & moonlight POP!)
setupStudioIBL(renderer, scene, { intensity: 0.30 });
const composer = new EffectComposer(renderer);
composer.setSize(glW, glH);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(glW, glH), 0.32, 0.38, 0.94);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// ============================================================================
// 1. PROCEDURAL ROYAL STARLIGHT LIBRARY TEXTURES & 6 LIVE CHALKBOARD DIAGRAMS
// ============================================================================

function makeLibraryFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#251a1c';
  ctx.fillRect(0, 0, 1024, 1024);

  // Deep polished walnut-mahogany observatory timber planks
  const rows = 16;
  const rh = 1024 / rows;
  for (let r = 0; r < rows; r++) {
    const shade = ((r * 41) % 17) - 8;
    ctx.fillStyle = `rgb(${50 + shade}, ${34 + Math.round(shade * 0.7)}, ${34 + Math.round(shade * 0.6)})`;
    ctx.fillRect(0, r * rh + 2, 1024, rh - 4);
    ctx.strokeStyle = 'rgba(14, 10, 18, 0.38)';
    ctx.lineWidth = 2;
    for (let g = 0; g < 4; g++) {
      const gy = r * rh + 10 + g * (rh * 0.22);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(320, gy + ((r + g) % 3) * 3, 700, gy - 3, 1024, gy);
      ctx.stroke();
    }
    const off = (r % 2) * 190 + ((r * 67) % 130);
    ctx.fillStyle = '#140c10';
    for (let x = off; x < 1024; x += 340) ctx.fillRect(x, r * rh, 4, rh);
    ctx.fillRect(0, r * rh, 1024, 3);
  }

  // Painted gilded starlight observatory compass ring around central cat pedestal!
  ctx.save();
  ctx.translate(512, 512);
  ctx.strokeStyle = 'rgba(255, 224, 134, 0.56)';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(0, 0, 310, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(120, 232, 255, 0.48)';
  ctx.lineWidth = 5;
  ctx.setLineDash([16, 10]);
  ctx.beginPath(); ctx.arc(0, 0, 248, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  // 8 golden compass rays & crescent ticks
  ctx.strokeStyle = 'rgba(255, 218, 120, 0.42)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 165, Math.sin(a) * 165);
    ctx.lineTo(Math.cos(a) * 308, Math.sin(a) * 308);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeMidnightWallTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  // Deep royal sapphire-indigo library plaster (completely distinct palette from sunset attic!)
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#263050');
  g.addColorStop(0.55, '#1d2540');
  g.addColorStop(1, '#13182b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  // Subtle starlight stucco speckles & gilded wainscoting stripe
  for (let i = 0; i < 420; i++) {
    const x = (i * 197) % 512;
    const y = (i * 313) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(180,215,255,0.045)' : 'rgba(8,10,20,0.12)';
    ctx.fillRect(x, y, 28, 12);
  }
  ctx.fillStyle = 'rgba(244, 198, 92, 0.28)';
  ctx.fillRect(0, 396, 512, 6);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function makeMoonlitSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  // Luminous starlit twilight cobalt-to-silver-cyan sky blazing through gothic observatory window!
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#0a1433');
  g.addColorStop(0.35, '#18346e');
  g.addColorStop(0.70, '#3668b4');
  g.addColorStop(0.90, '#72aee6');
  g.addColorStop(1.0, '#bce2ff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Twinkling star field
  for (let i = 0; i < 95; i++) {
    const sx = (i * 137.5) % 512;
    const sy = (i * 89.3) % 330;
    const sr = i % 7 === 0 ? 2.8 : 1.5;
    ctx.fillStyle = i % 5 === 0 ? '#ffe9a8' : '#e6f6ff';
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
  }

  // Radiant silver-gold full moon right behind the castle spires!
  const mg = ctx.createRadialGradient(256, 225, 28, 256, 225, 165);
  mg.addColorStop(0.0, 'rgba(255, 254, 238, 0.98)');
  mg.addColorStop(0.28, 'rgba(220, 242, 255, 0.72)');
  mg.addColorStop(0.65, 'rgba(118, 186, 255, 0.25)');
  mg.addColorStop(1.0, 'rgba(60, 110, 200, 0)');
  ctx.fillStyle = mg;
  ctx.beginPath(); ctx.arc(256, 225, 165, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#fffdf2';
  ctx.beginPath(); ctx.arc(256, 225, 56, 0, Math.PI * 2); ctx.fill();

  // Moonlit wispy clouds
  ctx.fillStyle = 'rgba(195, 228, 255, 0.28)';
  for (const [cx, cy, r] of [[115, 315, 50], [168, 305, 62], [345, 290, 52], [398, 284, 60]]) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeChalkboardSlide(title, subtitle, iconKind) {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#18302b';
  ctx.fillRect(0, 0, 768, 512);
  const g = ctx.createRadialGradient(384, 256, 40, 384, 256, 420);
  g.addColorStop(0, 'rgba(220, 248, 242, 0.12)');
  g.addColorStop(1, 'rgba(8, 20, 18, 0.30)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 768, 512);

  // Header chalk text
  ctx.fillStyle = '#fff6d8';
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 384, 86);

  ctx.strokeStyle = '#ffd866';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(88, 108); ctx.lineTo(680, 108); ctx.stroke();

  ctx.fillStyle = '#7ceeff';
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText(subtitle, 384, 158);

  // Crisp chalk vector illustration in center!
  ctx.save();
  ctx.translate(384, 326);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (iconKind === 'intro') {
    // Cat silhouette + golden crown
    ctx.strokeStyle = '#ffe599'; ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 22, 86, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-66, -34); ctx.lineTo(-82, -108); ctx.lineTo(-22, -62);
    ctx.moveTo(66, -34); ctx.lineTo(82, -108); ctx.lineTo(22, -62);
    ctx.stroke();
    // Cute slow-blink eyes
    ctx.strokeStyle = '#7ceeff'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-42, 16); ctx.lineTo(-14, 16); ctx.moveTo(14, 16); ctx.lineTo(42, 16); ctx.stroke();
  } else if (iconKind === 'liquid') {
    // Narrow gate arch + curvy cat gliding right through!
    ctx.strokeStyle = '#ffe599'; ctx.lineWidth = 9;
    ctx.strokeRect(-145, -105, 42, 200);
    ctx.strokeRect(103, -105, 42, 200);
    ctx.strokeStyle = '#7ceeff'; ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-195, 18);
    ctx.bezierCurveTo(-90, -45, 90, 65, 205, 5);
    ctx.stroke();
    ctx.beginPath(); ctx.moveTo(175, -20); ctx.lineTo(208, 5); ctx.lineTo(176, 30); ctx.stroke();
  } else if (iconKind === 'ears') {
    // Cat head + twin 180-deg radar wave arcs!
    ctx.strokeStyle = '#ffe599'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(0, 28, 66, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-54, -18); ctx.lineTo(-76, -98); ctx.lineTo(-14, -44);
    ctx.moveTo(54, -18); ctx.lineTo(76, -98); ctx.lineTo(14, -44);
    ctx.stroke();
    ctx.strokeStyle = '#7ceeff'; ctx.lineWidth = 6;
    for (let r of [42, 74, 106]) {
      ctx.beginPath(); ctx.arc(-90, -45, r, Math.PI * 0.72, Math.PI * 1.48); ctx.stroke();
      ctx.beginPath(); ctx.arc(90, -45, r, -Math.PI * 0.48, Math.PI * 0.28); ctx.stroke();
    }
  } else if (iconKind === 'flip') {
    // Circular counter-rotation arrows + "0.3s"
    ctx.strokeStyle = '#ffd866'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(0, 0, 105, 0.35, Math.PI * 1.75); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(76, -78); ctx.lineTo(106, -42); ctx.lineTo(62, -32); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 64px sans-serif';
    ctx.fillText('0.3s', 0, 22);
  } else if (iconKind === 'purr') {
    // Smooth emerald-cyan healing frequency wave + heart/bone!
    ctx.strokeStyle = '#6effc8'; ctx.lineWidth = 9;
    ctx.beginPath();
    for (let x = -250; x <= 250; x += 8) {
      const y = Math.sin(x * 0.055) * 62 * Math.cos(x * 0.005);
      if (x === -250) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = '#ffe599'; ctx.font = 'bold 46px sans-serif';
    ctx.fillText('25 - 150 Hz', 0, 118);
  } else if (iconKind === 'boss') {
    // Giant royal golden crown + fish icon!
    ctx.strokeStyle = '#ffd866'; ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-120, 62); ctx.lineTo(-140, -52); ctx.lineTo(-56, 8);
    ctx.lineTo(0, -82); ctx.lineTo(56, 8); ctx.lineTo(140, -52);
    ctx.lineTo(120, 62); ctx.closePath(); ctx.stroke();
    ctx.fillStyle = '#7ceeff'; ctx.font = 'bold 44px sans-serif';
    ctx.fillText('CASTLE BOSS!', 0, 124);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// 2. ROYAL STARLIGHT CAT-SCIENCE LIBRARY & MOONLIT OBSERVATORY ARCHITECTURE
// ============================================================================

function buildStarlightObservatory() {
  const grp = new THREE.Group();
  const mahogMat = new THREE.MeshStandardMaterial({ color: '#462a24', roughness: 0.62 });
  const darkWood = new THREE.MeshStandardMaterial({ color: '#281718', roughness: 0.68 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d8a842', metalness: 0.86, roughness: 0.28 });
  const wallMat = new THREE.MeshStandardMaterial({ map: makeMidnightWallTexture(), roughness: 0.86 });

  // 1. Dark Polished Mahogany Floor w/ Golden Starlight Compass Ring (Y = 0.0000!)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(17, 17),
    new THREE.MeshStandardMaterial({ map: makeLibraryFloorTexture(), roughness: 0.50, metalness: 0.05 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  grp.add(floor);

  const addBox = (w, h, d, x, y, z, mat, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.receiveShadow = true;
    m.castShadow = false;
    grp.add(m);
    return m;
  };

  // Back wall w/ open Arched Gothic Observatory Window (x in [-1.6, 1.6], y in [1.5, 5.6]) + AIRTIGHT roof gable!
  addBox(5.6, 8.6, 0.45, -4.4, 4.3, -6.5, wallMat);
  addBox(5.6, 8.6, 0.45,  4.4, 4.3, -6.5, wallMat);
  addBox(3.4, 1.55, 0.45, 0.0, 0.77, -6.5, wallMat);
  addBox(3.6, 3.0, 0.45,  0.0, 7.1, -6.5, wallMat);
  addBox(14.6, 4.2, 0.48, 0.0, 9.8, -6.5, darkWood);
  addBox(14.6, 1.2, 18.5, 0.0, 10.1, 1.5, darkWood);

  // Side & Front Observatory Walls (front wall pushed to z=+11.6 for wide 9:16 establishing shots!)
  addBox(0.45, 8.6, 18.5, -6.9, 4.3, 2.5, wallMat);
  addBox(0.45, 8.6, 18.5,  6.9, 4.3, 2.5, wallMat);
  addBox(14.4, 8.6, 0.45,  0.0, 4.3, 11.6, wallMat);

  // Mahogany Library Posts, Wainscoting & Sloped Timber Observatory Rafters
  for (const wx of [-6.5, -2.05, 2.05, 6.5]) {
    addBox(0.38, 8.5, 0.38, wx, 4.25, -6.22, darkWood);
  }
  for (const wz of [-4.2, -1.2, 1.8, 4.8]) {
    addBox(0.36, 8.5, 0.36, -6.62, 4.25, wz, darkWood);
    addBox(0.36, 8.5, 0.36,  6.62, 4.25, wz, darkWood);
    addBox(13.6, 0.34, 0.34, 0.0, 7.45, wz, darkWood);
    addBox(7.9, 0.32, 0.32, -3.55, 8.45, wz, mahogMat, 0, 0, 0.32);
    addBox(7.9, 0.32, 0.32,  3.55, 8.45, wz, mahogMat, 0, 0, -0.32);
  }
  addBox(8.7, 0.25, 16.5, -3.85, 8.8, 0.5, darkWood, 0, 0, 0.32);
  addBox(8.7, 0.25, 16.5,  3.85, 8.8, 0.5, darkWood, 0, 0, -0.32);
  addBox(13.6, 0.42, 0.22, 0.0, 0.21, -6.24, darkWood);

  // Royal Hanging Brass Astrolabe Orrery (high center above moon window — NEVER halos any character!)
  const astroGrp = new THREE.Group();
  astroGrp.position.set(0.0, 7.65, -4.6);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.5, 10), brassMat);
  rod.position.y = 0.75;
  astroGrp.add(rod);
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.045, 10, 28), brassMat);
  r1.rotation.x = Math.PI / 2;
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.038, 10, 24), brassMat);
  r2.rotation.set(0.6, 0.4, 0.3);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), new THREE.MeshBasicMaterial({ color: '#8aeaff' }));
  astroGrp.add(r1, r2, orb);
  grp.add(astroGrp);

  // 3. OUTSIDE MOONLIT STARRY SKY + 3D ROYAL OBSERVATORY CASTLE SPIRES!
  const skyPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 26),
    new THREE.MeshBasicMaterial({ map: makeMoonlitSkyTexture(), fog: false })
  );
  skyPlane.position.set(0, 6.2, -26);
  grp.add(skyPlane);

  const spireStone = new THREE.MeshStandardMaterial({ color: '#2b3252', roughness: 0.80, fog: false });
  const spireRoof = new THREE.MeshStandardMaterial({ color: '#132042', roughness: 0.60, fog: false });
  const warmWin = new THREE.MeshBasicMaterial({ color: '#ffe492', fog: false });

  const addSpire = (tx, tz, r, h, coneH) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.90, r, h, 16), spireStone);
    t.position.set(tx, h * 0.5 - 2.2, tz);
    grp.add(t);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.24, coneH, 16), spireRoof);
    roof.position.set(tx, h - 2.2 + coneH * 0.5, tz);
    grp.add(roof);
    const w = new THREE.Mesh(new THREE.BoxGeometry(r * 0.36, r * 0.65, 0.14), warmWin);
    w.position.set(tx, h * 0.72 - 2.2, tz + r);
    grp.add(w);
  };
  addSpire(-3.3, -16, 1.02, 8.8, 3.2);
  addSpire(-1.1, -18, 1.28, 10.2, 4.0);
  addSpire( 1.4, -17, 1.12, 9.4, 3.5);
  addSpire( 3.6, -15, 0.95, 8.1, 3.0);

  scene.add(grp);
  return { grp, r2 };
}

// ============================================================================
// 3. MOODY STARLIGHT CHIAROSCURO LIGHTING + MOONBEAMS + AMBER CANDLE POOLS
// ============================================================================

const hemiLight = new THREE.HemisphereLight('#a8d0ff', '#1c1428', 0.36);
scene.add(hemiLight);

// Crisp silver-blue moonlight pouring cleanly through the gothic spire window!
const moonKey = new THREE.DirectionalLight('#b4dcff', 2.35);
moonKey.position.set(1.6, 9.4, -10.5);
moonKey.castShadow = true;
moonKey.shadow.mapSize.set(FAST_SHADOW ? 1024 : 2048, FAST_SHADOW ? 1024 : 2048);
moonKey.shadow.camera.near = 1.0;
moonKey.shadow.camera.far = 30.0;
moonKey.shadow.camera.left = -9.5;
moonKey.shadow.camera.right = 9.5;
moonKey.shadow.camera.top = 9.5;
moonKey.shadow.camera.bottom = -9.5;
moonKey.shadow.bias = -0.0005;
moonKey.shadow.normalBias = 0.04;
scene.add(moonKey);

// Restrained warm amber front bounce (0.48) — clear faces, rich mahogany shadow depth!
const faceFill = new THREE.DirectionalLight('#ffe8cc', 0.48);
faceFill.position.set(-1.8, 5.5, 9.5);
scene.add(faceFill);

// Warm candle & lantern accent pools contrasting cool sapphire moonlight!
const candleL = new THREE.PointLight('#ff9c3b', 3.4, 14, 1.32);
candleL.position.set(-4.3, 2.5, -1.6);
scene.add(candleL);

const candleR = new THREE.PointLight('#ff9c3b', 3.1, 14, 1.32);
candleR.position.set(4.5, 2.5, 1.2);
scene.add(candleR);

const pedestalSpot = new THREE.PointLight('#ffe29c', 2.2, 11, 1.45);
pedestalSpot.position.set(0.0, 4.6, 1.4);
scene.add(pedestalSpot);

const magicLight = new THREE.PointLight('#60ecff', 0.0, 16, 1.15);
magicLight.position.set(0.0, 2.4, 0.2);
scene.add(magicLight);

// Luminous Cool Moonbeams streaming through the arched gothic observatory window!
const moonBeam1 = createVolumetricGodRay({
  color: '#9ed4ff',
  radiusTop: 0.72,
  radiusBottom: 2.60,
  height: 11.4,
  opacity: 0.14,
});
moonBeam1.mesh.position.set(-1.05, 3.9, -3.1);
moonBeam1.mesh.rotation.set(0.60, 0.0, 0.09);
scene.add(moonBeam1.mesh);

const moonBeam2 = createVolumetricGodRay({
  color: '#d4ecff',
  radiusTop: 0.56,
  radiusBottom: 2.05,
  height: 10.6,
  opacity: 0.11,
});
moonBeam2.mesh.position.set(1.15, 3.95, -3.3);
moonBeam2.mesh.rotation.set(0.56, 0.0, -0.09);
scene.add(moonBeam2.mesh);

// ============================================================================
// 4. ASSET HELPERS & SPEAKER-COLORED CAHBOO CAPTIONS (ZERO BOXES / ZERO META!)
// ============================================================================

const loader = new GLTFLoader();
const loadGLB = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));

function placeProp(glbScene, pos, rotY = 0, scale = 1.0, castSh = true) {
  const obj = glbScene.clone(true);
  obj.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = castSh;
      o.receiveShadow = true;
      if (o.material && o.material.isMeshStandardMaterial) {
        o.material.aoMapIntensity = 0.85;
      }
    }
  });
  obj.position.set(pos[0], pos[1], pos[2]);
  obj.rotation.y = rotY;
  obj.scale.setScalar(scale);
  scene.add(obj);
  return obj;
}

const SPEAKER_ACCENT = {
  narrator: '#ffe159',
  gary:     '#66eaff',
  mira:     '#ff85b3',
  briggs:   '#c985ff',
};

function buildCaptionChunks(words) {
  const chunks = [];
  let cur = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const prev = cur[cur.length - 1];
    const speakerFlip = prev && prev.speaker !== w.speaker;
    const punctBreak = prev && /[.!?]$/.test(prev.text || '');
    const curChars = cur.reduce((acc, x) => acc + (x.text || '').length, 0);
    const tooLong = cur.length >= 2 && (curChars + (w.text || '').length > 18 || (w.text || '').length >= 9);
    if (cur.length >= 3 || tooLong || speakerFlip || punctBreak) {
      if (cur.length) chunks.push(cur);
      cur = [w];
    } else {
      cur.push(w);
    }
  }
  if (cur.length) chunks.push(cur);
  return chunks;
}

function drawCaptions2D(ctx, t, chunks) {
  for (let i = 0; i < chunks.length; i++) {
    const ch = chunks[i];
    const c0 = ch[0].start - 0.04;
    const c1 = ch[ch.length - 1].end + 0.14;
    if (t < c0 || t > c1) continue;

    ctx.save();
    ctx.font = '900 62px "Lilita One", "Impact", "Arial Black", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    const gap = 44;
    const widths = ch.map((w) => ctx.measureText((w.text || '').toUpperCase()).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, ch.length - 1);
    const fitScale = totalW > W * 0.88 ? (W * 0.88) / totalW : 1.0;

    ctx.translate(W * 0.5, H * 0.79);
    ctx.scale(fitScale, fitScale);
    let x = -totalW * 0.5;

    for (let j = 0; j < ch.length; j++) {
      const w = ch[j];
      const txt = (w.text || '').toUpperCase();
      const active = t >= w.start - 0.03 && t <= w.end + 0.05;
      const sc = active ? 1.08 : 1.0;
      const accent = SPEAKER_ACCENT[w.speaker] || '#ffe159';

      ctx.save();
      ctx.translate(x + widths[j] * 0.5, 0);
      ctx.scale(sc, sc);
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 17;
      ctx.strokeStyle = '#100c18';
      ctx.strokeText(txt, 0, 0);
      ctx.fillStyle = active ? accent : '#ffffff';
      ctx.fillText(txt, 0, 0);
      ctx.restore();

      x += widths[j] + gap;
    }
    ctx.restore();
    return;
  }
}

// ============================================================================
// 5. MAIN INITIALIZATION & >100s DETERMINISTIC f(t) CHOREOGRAPHY
// ============================================================================

async function init() {
  try {
    const f = new FontFace('Lilita One', 'url(/assets/fonts/LilitaOne-Regular.ttf)');
    await f.load();
    document.fonts.add(f);
  } catch (e) {
    console.warn('Lilita One font fallback:', e.message);
  }

  const [wordsData, sync] = await Promise.all([
    fetch('/projects/cat-superpowers-trivia/assets/audio/vo-words.json').then((r) => r.json()),
    fetch('/projects/cat-superpowers-trivia/assets/sim/timeline-sync.json').then((r) => r.json()),
  ]);
  const words = wordsData.words || [];
  const captionChunks = buildCaptionChunks(words);

  const arch = buildStarlightObservatory();

  // Load architectural Cycles props + 4 new v14 Cat-Science Hero Props + 3 Cycles PBR Cats + 3 R6-Pro Cast!
  const [
    gShelf, gWin, gDesk, gEasel, gBarrel,
    gPedestal, gGate, gClaw, gFish,
    gCatMarm, gCatCalico, gCatSnow,
    gGary, gMira, gBriggs,
  ] = await Promise.all([
    loadGLB('/assets/props/env_attic_bookshelf_v13.glb'),
    loadGLB('/assets/props/env_gothic_window_frame_v13.glb'),
    loadGLB('/assets/props/prop_alchemist_desk_v13.glb'),
    loadGLB('/assets/props/prop_chalkboard_easel_v13.glb'),
    loadGLB('/assets/props/prop_workshop_barrel_candles_v13.glb'),
    loadGLB('/assets/props/prop_cat_pedestal_v14.glb'),
    loadGLB('/assets/props/prop_cat_whisker_gate_v14.glb'),
    loadGLB('/assets/props/prop_cat_claw_anatomy_v14.glb'),
    loadGLB('/assets/props/prop_golden_fish_platter_v14.glb'),
    loadGLB('/assets/props/cat_marmalade_male_v12.glb'),
    loadGLB('/assets/props/cat_lucky_calico_v12.glb'),
    loadGLB('/assets/props/cat_snowball_blank_v12.glb'),
    loadGLB('/assets/characters/gary_r6pro.glb'),
    loadGLB('/assets/characters/mira_r6pro.glb'),
    loadGLB('/assets/characters/briggs_r6pro.glb'),
  ]);

  // Observatory Architecture Modules (zero bare walls; static wall-flush units skip redundant shadow cast!)
  placeProp(gWin.scene, [0.0, 1.38, -6.28], 0.0, 1.0, false);
  placeProp(gShelf.scene, [-4.45, 0.0, -5.82], 0.0, 1.05, false);
  placeProp(gShelf.scene, [ 4.45, 0.0, -5.82], 0.0, 1.05, false);
  placeProp(gShelf.scene, [-6.15, 0.0, -1.60], Math.PI * 0.5, 1.02, false);
  placeProp(gShelf.scene, [ 6.15, 0.0, -1.40], -Math.PI * 0.5, 1.02, false);

  placeProp(gDesk.scene, [-4.55, 0.0, -2.55], 0.48, 1.05);
  placeProp(gBarrel.scene, [-5.05, 0.0, 2.35], 0.4, 1.0);
  placeProp(gBarrel.scene, [ 5.05, 0.0, 2.15], -0.6, 1.0);
  placeProp(gBarrel.scene, [-2.35, 0.0, -5.35], 0.2, 0.92);

  // Live-Swapping Diegetic Cat-Science Chalkboard Easel (angled cleanly toward center & wide shots!)
  const easelObj = placeProp(gEasel.scene, [3.25, 0.0, -4.15], -0.44, 1.08);
  const chalkSlides = {
    intro:  makeChalkboardSlide('CAT SUPERPOWERS', 'LAZY PET OR GENIUS?', 'intro'),
    liquid: makeChalkboardSlide('NO COLLARBONE', 'LIQUID BODY + WHISKERS', 'liquid'),
    ears:   makeChalkboardSlide('32 EAR MUSCLES', '180° TWIN RADAR', 'ears'),
    flip:   makeChalkboardSlide('53 SPINE BONES', 'MID-AIR 0.3s FLIP', 'flip'),
    purr:   makeChalkboardSlide('25-150 Hz PURR', 'BONE HEALING + 6X VISION', 'purr'),
    boss:   makeChalkboardSlide('CATS TRAINED US', 'ROYAL CASTLE EMPEROR!', 'boss'),
  };
  const slateMat = new THREE.MeshStandardMaterial({ map: chalkSlides.intro, roughness: 0.84 });
  const slatePlane = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 1.24), slateMat);
  slatePlane.position.set(0.0, 1.94, 0.565);
  slatePlane.rotation.x = -0.11;
  easelObj.add(slatePlane);

  // 1. Central Royal Obsidian-Gold Cat Pedestal (cushion top = Y 1.30 @ scale 1.05)
  placeProp(gPedestal.scene, [0.0, 0.0, -0.55], 0.0, 1.05);

  // 2. Narrow Wooden Whisker Gate (staged on mid-right for liquid-cat & Briggs-jammed gag!)
  const whiskerGate = placeProp(gGate.scene, [2.05, 0.0, -0.65], -0.22, 1.22);

  // 3. Giant Retractable Cat Claw Museum Sculpture (open foreground mid-left, 100% unobstructed!)
  const clawSculpture = placeProp(gClaw.scene, [-2.55, 0.0, 2.25], 0.65, 1.55);

  // 4. Three Cycles-Baked PBR Cats!
  const marmalade = placeProp(gCatMarm.scene, [0.0, 1.28, -0.55], 0.08, 0.74);
  const calico = placeProp(gCatCalico.scene, [-4.35, 0.0, -0.85], 0.72, 0.66);
  const snowball = placeProp(gCatSnow.scene, [4.35, 0.0, -1.65], -0.68, 0.66);
  applyAnimeRimLight(marmalade, { color: '#ffd98a', intensity: 0.45, power: 2.5 });

  // Glowing emerald-gold tapetum night-vision pupil catchlights aligned precisely onto Marmalade's eye sockets!
  const eyeGlintGeo = new THREE.BoxGeometry(0.11, 0.14, 0.04);
  const eyeGlintMat = new THREE.MeshBasicMaterial({ color: '#78ff9e', transparent: true, opacity: 0.0 });
  const eyeGlintL = new THREE.Mesh(eyeGlintGeo, eyeGlintMat);
  const eyeGlintR = new THREE.Mesh(eyeGlintGeo, eyeGlintMat);
  eyeGlintL.position.set(-0.20, 1.01, 0.695);
  eyeGlintR.position.set( 0.20, 1.01, 0.695);
  marmalade.add(eyeGlintL, eyeGlintR);

  // 5. Bind all 3 Painted-Texture Pure Blocky R6-Pro Characters!
  const gary = bindR6ProRig(gGary.scene, 'Gary');
  const mira = bindR6ProRig(gMira.scene, 'Mira');
  const briggs = bindR6ProRig(gBriggs.scene, 'Briggs');
  scene.add(gary.root, mira.root, briggs.root);

  applyAnimeRimLight(gary.root, { color: '#8eeeff', intensity: 0.42, power: 2.8 });
  applyAnimeRimLight(mira.root, { color: '#ffd8a8', intensity: 0.36, power: 2.8 });
  applyAnimeRimLight(briggs.root, { color: '#d494ff', intensity: 0.42, power: 2.6 });

  const faceGary = attachComicFaceController(gary, 'gary', 0.3);
  const faceMira = attachComicFaceController(mira, 'mira', 1.4);
  const faceBriggs = attachComicFaceController(briggs, 'briggs', 2.6);

  // Royal Golden Salmon Feast Platter staged cleanly in front of kneeling Briggs & Marmalade (100% readable!)
  const fishPlatter = placeProp(gFish.scene, [1.35, 1.78, 0.95], -0.35, 0.96, true);
  fishPlatter.rotation.x = 0.22;
  fishPlatter.visible = false;

  // ============================================================================
  // 6. CAT-SCIENCE ARCANE VFX STACK (EAR RADAR, GRAVITY RINGS, 5-LAYER PURR TUNNEL!)
  // ============================================================================

  const floorRune = createArcaneRuneCircle({ radius: 2.85, primary: '#ffdc64', secondary: '#5ce8ff', vertical: false });
  floorRune.group.position.set(0.0, 0.04, -0.55);
  scene.add(floorRune.group);

  // Twin Ultrasonic Ear-Radar Rings orbiting Marmalade's ears during Fact 2!
  const earRingL = createArcaneRuneCircle({ radius: 0.78, primary: '#66f2ff', secondary: '#ffe066', vertical: true });
  const earRingR = createArcaneRuneCircle({ radius: 0.78, primary: '#66f2ff', secondary: '#ffe066', vertical: true });
  scene.add(earRingL.group, earRingR.group);

  // Golden Mid-Air Gravity-Flip Ring stack during Fact 3!
  const flipRing = createArcaneRuneCircle({ radius: 1.85, primary: '#ffdc64', secondary: '#74eeff', vertical: false });
  scene.add(flipRing.group);

  // Colossal 5-Layer 3D Nested 25-150 Hz Bone-Healing Purr Resonance Tunnel (Fact 4 + Twist!)
  const purrTunnel = createNestedArcaneBarrier({ radius: 2.75, primary: '#6effb8', secondary: '#66e8ff' });
  purrTunnel.group.position.set(0.0, 2.35, -0.55);
  scene.add(purrTunnel.group);

  const sparkles = createManaSparkleField(56, { color: '#78ffcf', minR: 0.6, maxR: 4.0, minY: 0.4, maxY: 5.4 });
  scene.add(sparkles.mesh);

  const energyBirds = createEnergyBirds(7);
  scene.add(energyBirds.group);

  const jamDust = createBillowingSmokeCloud(22);
  scene.add(jamDust.mesh);

  const twistBurst = createShatterBurst(32, 0xffdc64);
  scene.add(twistBurst.mesh);

  const T = sync;
  const dur = T.duration;
  const popU = (t, tStart, snapDur = 0.16) => clamp((t - tStart) / snapDur, 0, 1);

  const _camPos = new THREE.Vector3();
  const _camLook = new THREE.Vector3();
  const _catCenter = new THREE.Vector3();
  const _gateOrigin = new THREE.Vector3(2.05, 1.85, -0.45);
  const _pedOrigin = new THREE.Vector3(0.0, 2.35, -0.55);

  // ============================================================================
  // 7. PURE DETERMINISTIC FRAME EVALUATOR f(t)
  // ============================================================================

  function evaluateScene(tRaw) {
    const t = clamp(tRaw, 0, dur);

    // Gentle rotating astrolabe & flickering warm candles
    arch.r2.rotation.y = t * 0.42;
    candleL.intensity = 3.3 + Math.sin(t * 10.7) * 0.35;
    candleR.intensity = 3.0 + Math.cos(t * 9.3) * 0.30;

    // Swappable live chalkboard slide synchronized to current cat-science chapter!
    let nextSlide = chalkSlides.intro;
    if (t >= T.t_twist_reveal) nextSlide = chalkSlides.boss;
    else if (t >= T.t_fact4_purr) nextSlide = chalkSlides.purr;
    else if (t >= T.t_fact3_gravity) nextSlide = chalkSlides.flip;
    else if (t >= T.t_fact2_ears) nextSlide = chalkSlides.ears;
    else if (t >= T.t_fact1_liquid) nextSlide = chalkSlides.liquid;
    if (slateMat.map !== nextSlide) {
      slateMat.map = nextSlide;
      slateMat.needsUpdate = true;
    }

    // 1. Speech activity & STRICT zero-oval talking lip-sync visemes!
    const spGary = evalSpeechActivity(t, words, 'gary');
    const spMira = evalSpeechActivity(t, words, 'mira');
    const spBriggs = evalSpeechActivity(t, words, 'briggs');

    const visGary = evalLipSyncViseme(t, words, 'gary');
    const visMira = evalLipSyncViseme(t, words, 'mira');
    const visBriggs = evalLipSyncViseme(t, words, 'briggs');

    // Whisker gate stays visible on mid-right during Act 1-2 liquid/stuck gag, neatly tucked away later!
    whiskerGate.visible = t >= T.t_fact1_liquid - 0.10 && t < T.t_fact2_ears + 0.20;
    clawSculpture.visible = t >= T.t_fact5_night - 0.20 && t < T.t_briggs_challenge + 0.40;

    // 2. HERO CAT MARMALADE ACTING (Slow blink, liquid gate squeeze, 0.3s flip, 25-150 Hz purr, emperor!)
    let cX = 0.0, cY = 1.28, cZ = -0.55;
    let cRotX = 0, cRotY = 0.08 + Math.sin(t * 1.4) * 0.08, cRotZ = 0;
    let cScX = 0.74, cScY = 0.74, cScZ = 0.74;
    let eyeGlow = 0.0;

    if (t < T.t_fact1_liquid) {
      // Regal cozy breathing on royal velvet cushion + adorable head bob
      cY = 1.28 + Math.sin(t * 2.8) * 0.02;
      if (t >= T.t_gary_clue1 && t < T.t_fact1_liquid) {
        // Clue 1: Royal slow-blink head tilt toward Briggs!
        cRotY = lerp(0.08, 0.55, smoothstep(T.t_gary_clue1, T.t_gary_clue1 + 0.8, t));
        cRotZ = Math.sin((t - T.t_gary_clue1) * 1.8) * 0.08;
      }
    } else if (t < T.t_briggs_stuck) {
      // Fact 1: Liquid Cat glides smoothly off pedestal and squeezes through the narrow wooden whisker gate!
      const u = smoothstep(T.t_fact1_liquid + 1.4, T.t_fact1_liquid + 8.8, t);
      const sq = Math.sin(clamp((u - 0.25) / 0.55, 0, 1) * Math.PI);
      cX = lerp(0.0, 2.05, smoothstep(0.0, 0.45, u));
      cY = lerp(1.28, 0.0, smoothstep(0.0, 0.28, u));
      cZ = lerp(-0.55, -2.05, smoothstep(0.18, 0.55, u));
      if (u > 0.45) {
        const throughU = smoothstep(0.45, 0.96, u);
        cZ = lerp(-2.05, 1.35, throughU);
      }
      cRotY = 0.0;
      cScX = 0.74 * (1.0 - sq * 0.28);
      cScZ = 0.74 * (1.0 + sq * 0.34);
      cScY = 0.74 * (1.0 - sq * 0.10);
    } else if (t < T.t_fact2_ears) {
      // Sitting smugly in front of the whisker gate watching Briggs struggle!
      cX = 1.95; cY = 0.0; cZ = 1.65;
      cRotY = Math.PI - 0.35;
    } else if (t < T.t_fact3_gravity) {
      // Fact 2: Back on royal pedestal pivoting ears/head toward twin ultrasonic radar pings!
      cX = 0.0; cY = 1.28; cZ = -0.55;
      cRotY = Math.sin((t - T.t_fact2_ears) * 2.4) * 0.48;
      cRotZ = Math.cos((t - T.t_fact2_ears) * 2.4) * 0.07;
    } else if (t < T.t_fact4_purr) {
      // Fact 3: Mid-air 0.3s counter-rotating gravity-flip demonstration!
      const localT = t - T.t_fact3_gravity;
      const dropStart = 2.0;
      const flipStart = 4.6;
      const landT = 7.4;
      if (localT < dropStart) {
        // Floats gracefully upward inside golden magic scan beam!
        const lift = smoothstep(0.2, dropStart, localT);
        cY = lerp(1.28, 4.35, lift);
        cRotZ = lerp(0, Math.PI, lift);
      } else if (localT < flipStart) {
        // Suspended upside-down so viewer clearly sees belly-up starting pose!
        cY = 4.35 + Math.sin(localT * 4) * 0.08;
        cRotZ = Math.PI;
      } else if (localT < landT) {
        // Snappy counter-rotating righting reflex & cushioned 4-paw landing!
        const flipU = smoothstep(flipStart, flipStart + 1.15, localT);
        const fallU = smoothstep(flipStart + 0.5, landT, localT);
        cRotZ = lerp(Math.PI, Math.PI * 2, flipU);
        cRotY = Math.sin(flipU * Math.PI) * 0.42;
        cY = lerp(4.35, 1.28, fallU * fallU);
      } else {
        // Cushioned landing squash & smug royal sit!
        const bounce = Math.exp(-(localT - landT) * 7.0) * Math.sin((localT - landT) * 18.0);
        cY = 1.28;
        cScY = 0.74 * (1.0 - bounce * 0.16);
        cScX = 0.74 * (1.0 + bounce * 0.10);
      }
    } else if (t < T.t_fact5_night) {
      // Fact 4: Rhythmic 25-150 Hz purr vibration on pedestal inside 5-layer healing tunnel!
      cY = 1.28 + Math.sin(t * 24.0) * 0.015;
      cScX = 0.74 * (1.0 + Math.sin(t * 12.0) * 0.03);
      cScY = 0.74 * (1.0 - Math.sin(t * 12.0) * 0.02);
    } else if (t < T.t_briggs_challenge) {
      // Fact 5: Tapetum night-vision emerald-gold eye gleam!
      cY = 1.28;
      eyeGlow = smoothstep(T.t_fact5_night + 5.8, T.t_fact5_night + 7.2, t) * 0.95;
    } else {
      // Climax & Finale: Royal Emperor Marmalade triumphant on velvet throne!
      cY = 1.28 + Math.sin(t * 3.4) * 0.025;
      cRotY = t >= T.t_briggs_melt ? 0.42 : 0.05;
      if (t >= T.t_drop_start && t <= T.t_drop_end + 1.5) {
        eyeGlow = 0.75;
      }
    }

    marmalade.position.set(cX, cY, cZ);
    marmalade.rotation.set(cRotX, cRotY, cRotZ);
    marmalade.scale.set(cScX, cScY, cScZ);
    eyeGlintMat.opacity = eyeGlow;
    eyeGlintL.visible = eyeGlow > 0.02;
    eyeGlintR.visible = eyeGlow > 0.02;

    // Companion cats bob softly in background
    calico.rotation.y = 0.72 + Math.sin(t * 1.1) * 0.08;
    snowball.rotation.y = -0.68 + Math.cos(t * 1.3) * 0.08;

    // 3. GARY (Spacious Center-Left Guide — tucks to idle & steps aside on solo Marmalade/Mira/Claw shots!)
    let gX = -2.65, gZ = -0.15, gYaw = 0.30;
    let gPoseA = 'idle', gPoseB = 'idle', gU = 1;
    let gFace = 'happy_smile';
    let gWind = 0;

    // Detect when camera focuses solo on Marmalade, Mira, or Claw Sculpture so Gary NEVER intrudes with extended arms!
    const marmSolo =
      (t >= T.t_gary_clue1 + (T.t_fact1_liquid - T.t_gary_clue1) * 0.56 && t < T.t_briggs_stuck) ||
      (t >= T.t_fact2_ears + (T.t_fact3_gravity - T.t_fact2_ears) * 0.40 && t < T.t_fact3_gravity) ||
      (t >= T.t_fact3_gravity + (T.t_fact4_purr - T.t_fact3_gravity) * 0.24 && t < T.t_fact4_purr) ||
      (t >= T.t_fact5_night && t < T.t_briggs_challenge) ||
      (t >= T.t_drop_start && t < T.t_drop_end);

    if (marmSolo) {
      // Keep Gary cleanly tucked back on far-left in calm idle (ZERO stray sleeves over Marmalade or Claw!)
      gX = -3.85; gZ = -1.65; gYaw = 0.38;
      gPoseA = 'idle'; gPoseB = 'idle'; gU = 1;
      gFace = 'happy_smile';
    } else if (t < T.t_gary_clue1) {
      gPoseA = 'idle'; gPoseB = 'proudHips';
      gU = t < T.t_briggs_scoff ? 0 : popU(t, T.t_briggs_scoff, 0.18);
      gFace = t < T.t_briggs_scoff ? 'happy_smile' : 'smug_half_lid';
    } else if (t < T.t_fact1_liquid) {
      gX = -2.25; gZ = 0.25; gYaw = 0.22;
      gPoseA = 'proudHips'; gPoseB = 'talkExplain';
      gU = popU(t, T.t_gary_clue1, 0.16);
      gFace = 'smug_half_lid';
    } else if (t < T.t_fact3_gravity) {
      gX = -2.95; gZ = -0.35; gYaw = 0.30;
      gPoseA = 'idle'; gPoseB = 'proudHips';
      gU = popU(t, T.t_briggs_stuck, 0.18);
      gFace = t >= T.t_briggs_stuck && t < T.t_fact2_ears ? 'happy_smile' : 'proud_sparkle';
    } else if (t < T.t_fact4_purr) {
      gX = -2.25; gZ = 0.25; gYaw = 0.20;
      gPoseA = 'proudHips'; gPoseB = 'talkExplain';
      gU = popU(t, T.t_fact3_gravity, 0.16);
      gFace = 'determined_glare';
      gWind = 0.4;
    } else if (t < T.t_gary_trigger) {
      gX = -2.95; gZ = -0.25; gYaw = 0.28;
      gPoseA = 'idle'; gPoseB = 'proudHips';
      gU = popU(t, T.t_fact4_purr, 0.18);
      gFace = t >= T.t_briggs_challenge ? 'smug_half_lid' : 'happy_smile';
    } else if (t < T.t_drop_end) {
      gX = -2.15; gZ = 0.45; gYaw = 0.16;
      gPoseA = 'proudHips'; gPoseB = 'talkExplain';
      gU = popU(t, T.t_gary_trigger, 0.16);
      gFace = 'smug_half_lid';
    } else if (t < T.t_mira_laugh) {
      gX = -2.75; gZ = 0.05; gYaw = 0.30;
      gPoseA = 'proudHips'; gPoseB = 'heroVictorySmug';
      gU = popU(t, T.t_twist_reveal + 0.4, 0.18);
      gFace = 'proud_sparkle';
      gWind = 0.5;
    } else if (t < T.t_gary_outro) {
      // During Mira's solo victory laugh, tuck Gary aside cleanly so ZERO sleeve crosses Mira!
      gX = -2.25; gZ = -0.95; gYaw = 0.20;
      gPoseA = 'idle'; gPoseB = 'idle'; gU = 1;
      gFace = 'happy_smile';
    } else {
      gX = -2.45; gZ = 0.35; gYaw = 0.18;
      gPoseA = 'proudHips'; gPoseB = 'heroVictorySmug';
      gU = popU(t, T.t_gary_outro, 0.18);
      gFace = 'smug_half_lid';
      gWind = 0.35;
    }

    gary.root.position.set(gX, 0, gZ);
    gary.root.rotation.set(0, gYaw, 0);
    applyR6CartoonPose(gary, gPoseA, gPoseB, gU, t, {
      talkEnergy: spGary.energy,
      windBoost: gWind,
      phase: 0.4,
    });
    faceGary.update(gFace, t, { viseme: visGary, lookX: t >= T.t_gary_outro ? 0.0 : 0.12 });

    // 4. MIRA (Wide Left Flank X=-5.15 so Gary NEVER intrudes into Mira's close-ups!)
    let mX = -5.15, mZ = 0.75, mYaw = 0.32;
    let mPoseA = 'idle', mPoseB = 'idle', mU = 1;
    let mFace = 'happy_smile';

    if (t < T.t_briggs_stuck) {
      mPoseA = 'idle'; mPoseB = 'proudHips';
      mU = t < T.t_briggs_scoff ? 0 : popU(t, T.t_briggs_scoff + 0.4, 0.18);
      mFace = t < T.t_briggs_scoff ? 'happy_smile' : 'suspicious_squint';
    } else if (t < T.t_fact2_ears) {
      mPoseA = 'proudHips'; mPoseB = 'laughLeanBack';
      mU = popU(t, T.t_briggs_stuck + 2.5, 0.16);
      mFace = 'joy_closed_eyes';
    } else if (t < T.t_fact3_gravity) {
      mX = -5.05; mZ = 0.75; mYaw = 0.22;
      mPoseA = 'proudHips'; mPoseB = 'talkExplain';
      mU = popU(t, T.t_fact2_ears, 0.16);
      mFace = 'proud_sparkle';
    } else if (t < T.t_fact4_purr) {
      mPoseA = 'talkExplain'; mPoseB = 'idle';
      mU = popU(t, T.t_fact3_gravity + 1.0, 0.18);
      mFace = 'proud_sparkle';
    } else if (t < T.t_fact5_night) {
      mX = -5.05; mZ = 0.75; mYaw = 0.20;
      mPoseA = 'idle'; mPoseB = 'talkExplain';
      mU = popU(t, T.t_fact4_purr, 0.16);
      mFace = 'happy_smile';
    } else if (t < T.t_mira_laugh) {
      mX = -5.15; mZ = 0.75; mYaw = 0.30;
      mPoseA = 'talkExplain'; mPoseB = 'proudHips';
      mU = popU(t, T.t_fact5_night, 0.18);
      mFace = t >= T.t_twist_reveal ? 'proud_sparkle' : 'happy_smile';
    } else {
      mX = -5.05; mZ = 0.75; mYaw = 0.16;
      mPoseA = 'proudHips'; mPoseB = 'armsWideShowoff';
      mU = popU(t, T.t_mira_laugh, 0.16);
      mFace = 'joy_closed_eyes';
    }

    mira.root.position.set(mX, 0, mZ);
    mira.root.rotation.set(0, mYaw, 0);
    applyR6CartoonPose(mira, mPoseA, mPoseB, mU, t, {
      talkEnergy: spMira.energy,
      phase: 1.7,
    });
    faceMira.update(mFace, t, { viseme: visMira, lookX: t >= T.t_mira_laugh ? 0.0 : 0.10 });

    // 5. BRIGGS (Spacious Right Flank X=+4.25 -> Jammed Inside Whisker Gate -> Kneels w/ Golden Salmon!)
    let bX = 4.25, bZ = 0.35, bYaw = -0.34;
    let bPoseA = 'idle', bPoseB = 'idle', bU = 1;
    let bFace = 'smug_half_lid';
    let bTremble = 0;
    let bShowFish = false;

    if (t < T.t_briggs_scoff) {
      bX = 3.25; bZ = -0.10; bYaw = -0.30;
      bPoseA = 'idle'; bPoseB = 'proudHips';
      bU = popU(t, 1.5, 0.25);
      bFace = 'smug_half_lid';
    } else if (t < T.t_gary_clue1) {
      bX = 3.85; bZ = 0.35; bYaw = -0.20;
      const laughT = T.t_briggs_scoff + 2.8;
      if (t < laughT) {
        bPoseA = 'proudHips'; bPoseB = 'laughLeanBack';
        bU = popU(t, T.t_briggs_scoff, 0.16);
        bFace = 'evil_grin';
      } else {
        bPoseA = 'laughLeanBack'; bPoseB = 'pointMock';
        bU = popU(t, laughT, 0.16);
        bFace = 'smug_half_lid';
      }
    } else if (t < T.t_briggs_stuck) {
      // Clear far-right during Marmalade's Liquid Cat gate glide so ZERO purple gauntlet blocks the gate!
      bX = 4.85; bZ = 0.25; bYaw = -0.38;
      bPoseA = 'idle'; bPoseB = 'idle'; bU = 1;
      bFace = 'suspicious_squint';
    } else if (t < T.t_fact2_ears) {
      // HILARIOUS GAG: Briggs lunges & drops low right inside the narrow wooden whisker gate so shoulders jam!
      const lungeU = smoothstep(T.t_briggs_stuck + 0.3, T.t_briggs_stuck + 2.4, t);
      bX = lerp(4.15, 2.05, lungeU);
      bZ = lerp(0.45, -0.58, lungeU);
      bYaw = lerp(-0.34, -0.18, lungeU);
      if (t < T.t_briggs_stuck + 2.35) {
        bPoseA = 'proudHips'; bPoseB = 'talkExplain';
        bU = popU(t, T.t_briggs_stuck, 0.16);
        bFace = 'smug_half_lid';
      } else {
        bPoseA = 'talkExplain'; bPoseB = 'cryingBreakdown';
        bU = popU(t, T.t_briggs_stuck + 2.35, 0.16);
        bFace = t < T.t_briggs_stuck + 4.4 ? 'shock_dot_eyes' : 'strain_x_eyes';
        bTremble = 0.95;
      }
    } else if (t < T.t_briggs_challenge) {
      // Kept clear far-right in calm idle during solo Marmalade ear/gravity/purr/night shots!
      bX = 4.45; bZ = 0.25; bYaw = -0.36;
      bPoseA = 'idle'; bPoseB = 'idle'; bU = 1;
      bFace = t < T.t_fact3_gravity ? 'awkward_wavy' : (t < T.t_fact4_purr ? 'panic_sweat' : 'shock_dot_eyes');
    } else if (t < T.t_drop_end) {
      bX = 3.75; bZ = 0.45; bYaw = -0.22;
      bPoseA = 'proudHips'; bPoseB = 'pointMock';
      bU = popU(t, T.t_briggs_challenge, 0.16);
      bFace = t < T.t_gary_trigger ? 'furious_grit' : 'suspicious_squint';
    } else if (t < T.t_briggs_melt) {
      // Mind blown by the twist reveal!
      bX = 3.55; bZ = 0.45; bYaw = -0.24;
      bPoseA = 'pointMock'; bPoseB = 'shockRecoil';
      bU = popU(t, T.t_twist_reveal + 0.12, 0.16);
      bFace = 'shock_dot_eyes';
      bTremble = 0.72;
    } else {
      // HILARIOUS PAYOFF: Briggs kneels & offers gleaming Royal Golden Salmon Feast Platter to Marmalade!
      const walkIn = smoothstep(T.t_briggs_melt, T.t_briggs_melt + 1.8, t);
      bX = lerp(3.55, 2.55, walkIn);
      bZ = lerp(0.45, 0.35, walkIn);
      bYaw = lerp(-0.24, -0.58, walkIn);
      bPoseA = 'shockRecoil'; bPoseB = 'cryingBreakdown';
      bU = popU(t, T.t_briggs_melt + 0.4, 0.22);
      bFace = t < T.t_briggs_melt + 4.4 ? 'crying_waterfall' : 'shy_blush';
      bTremble = t < T.t_briggs_melt + 4.4 ? 0.65 : 0.0;
      bShowFish = t >= T.t_briggs_melt + 3.2;
    }

    // Smooth pop-in & gentle royal float for Golden Salmon Platter right between Briggs & Marmalade!
    fishPlatter.visible = bShowFish;
    if (bShowFish) {
      const fPop = snapBack(clamp((t - (T.t_briggs_melt + 3.2)) / 0.28, 0, 1), 1.55);
      fishPlatter.position.set(1.22, 1.82 + Math.sin(t * 4.2) * 0.05, 0.92);
      fishPlatter.rotation.set(0.32, -0.35 + Math.sin(t * 1.6) * 0.12, 0.0);
      fishPlatter.scale.setScalar(0.96 * fPop);
    }

    briggs.root.position.set(bX, 0, bZ);
    briggs.root.rotation.set(0, bYaw, 0);
    applyR6CartoonPose(briggs, bPoseA, bPoseB, bU, t, {
      talkEnergy: spBriggs.energy,
      trembleAmp: bTremble,
      phase: 2.9,
    });
    faceBriggs.update(bFace, t, { viseme: visBriggs, lookX: t >= T.t_briggs_melt ? -0.18 : -0.10 });

    // Subtle dramatic moonlight dimming during Fact 5 Night-Vision so Marmalade's emerald mirror-eyes POP!
    const nightDim =
      smoothstep(T.t_fact5_night + 5.2, T.t_fact5_night + 6.4, t) *
      (1.0 - smoothstep(T.t_briggs_challenge - 0.5, T.t_briggs_challenge, t));
    faceFill.intensity = lerp(0.48, 0.22, nightDim);
    hemiLight.intensity = lerp(0.36, 0.18, nightDim);

    // 6. ARCANE & CAT-SCIENCE VFX EVALUATION
    _catCenter.set(cX, cY, cZ);

    // Floor rune glows during Fact 2, 3, 4 & Climax!
    const floorAct =
      t >= T.t_twist_reveal ? 0.92 :
      t >= T.t_fact4_purr && t < T.t_fact5_night ? 0.95 :
      t >= T.t_fact3_gravity && t < T.t_fact4_purr ? 0.85 :
      t >= T.t_fact2_ears && t < T.t_fact3_gravity ? 0.55 : 0.16;
    floorRune.update(t, floorAct, 1.0, 0.85);

    // Twin Ultrasonic Ear-Radar Rings (Fact 2: 32 Ear Muscles!)
    const earVis =
      smoothstep(T.t_fact2_ears + 0.8, T.t_fact2_ears + 1.4, t) *
      (1.0 - smoothstep(T.t_fact3_gravity - 0.5, T.t_fact3_gravity, t));
    earRingL.group.position.set(cX - 0.92, cY + 1.48, cZ - 0.08);
    earRingR.group.position.set(cX + 0.92, cY + 1.48, cZ - 0.08);
    earRingL.group.lookAt(camera.position.x, cY + 1.48, camera.position.z);
    earRingR.group.lookAt(camera.position.x, cY + 1.48, camera.position.z);
    earRingL.update(t, earVis * 0.88, 0.2 + 0.8 * earVis, 1.5);
    earRingR.update(t + 0.5, earVis * 0.88, 0.2 + 0.8 * earVis, -1.5);

    // Mid-Air Gravity Flip Ring (Fact 3!)
    const flipVis =
      smoothstep(T.t_fact3_gravity + 0.8, T.t_fact3_gravity + 1.5, t) *
      (1.0 - smoothstep(T.t_fact4_purr - 0.6, T.t_fact4_purr, t));
    flipRing.group.position.set(cX, Math.max(1.35, cY + 0.4), cZ);
    flipRing.update(t, flipVis * 0.90, 0.3 + 0.7 * flipVis, 1.8);

    // Colossal 5-Layer 3D Nested 25-150 Hz Purr Tunnel placed cleanly BEHIND Marmalade (z=-2.25) so his orange face stays 100% sharp!
    const purrAct =
      smoothstep(T.t_fact4_purr + 1.4, T.t_fact4_purr + 2.4, t) *
      (1.0 - smoothstep(T.t_fact5_night - 0.6, T.t_fact5_night, t));
    const twistAct = smoothstep(T.t_drop_end, T.t_drop_end + 0.45, t) * 0.78;
    const tunnelVis = Math.max(purrAct, twistAct);
    purrTunnel.group.position.set(0.0, 2.75, -2.25);
    purrTunnel.group.rotation.y = Math.sin(t * 0.5) * 0.14;
    purrTunnel.update(t, tunnelVis * 0.68, 0.25 + 0.75 * smoothstep(0.0, 0.6, tunnelVis), 1.1);

    const magicIntensity = Math.max(earVis * 0.6, flipVis * 0.7, purrAct, twistAct);
    magicLight.intensity = magicIntensity * 3.4 + (t >= T.t_drop_end && t < T.t_drop_end + 0.5 ? 4.2 : 0);
    magicLight.position.set(cX, cY + 1.2, cZ + 0.6);

    sparkles.update(t, _catCenter, camera, Math.max(0.22, magicIntensity));
    energyBirds.update(t, _pedOrigin, Math.max(purrAct, twistAct * 0.85));

    // Billowing dust puff right when Briggs jams in the whisker gate!
    jamDust.update(t - (T.t_briggs_stuck + 2.45), _gateOrigin, camera, 1.55);
    // Golden celebration star-burst right at the post-silence twist reveal!
    twistBurst.update(t - T.t_drop_end, _pedOrigin, 1.15);

    // 7. CINEMATIC 20-BEAT WIDE-TO-CLOSE CAMERA CHOREOGRAPHY (54° FOV, ZERO OBSTRUCTION!)
    let shakeAmp = 0;
    if (t >= T.t_briggs_stuck + 2.45 && t < T.t_briggs_stuck + 2.85) {
      shakeAmp = (1.0 - (t - (T.t_briggs_stuck + 2.45)) / 0.40) * 0.20;
    } else if (t >= T.t_drop_end && t < T.t_drop_end + 0.40) {
      shakeAmp = (1.0 - (t - T.t_drop_end) / 0.40) * 0.22;
    }

    if (t < T.t_briggs_scoff) {
      // Shot 1: EPIC WIDE Moonlit Starlight Observatory Push onto Royal Pedestal + Marmalade + Chalkboard!
      const u = smoothstep(0, T.t_briggs_scoff, t);
      _camPos.set(lerp(0.25, 0.0, u), lerp(3.75, 3.15, u), lerp(10.85, 6.85, u));
      _camLook.set(0.0, lerp(3.45, 2.55, u), -0.55);
    } else if (t < T.t_gary_clue1) {
      // Shot 2: Briggs Cocky Mocking Close-Up (clean zero-oval face + bookshelf!)
      const u = smoothstep(T.t_briggs_scoff, T.t_gary_clue1, t);
      _camPos.set(lerp(3.15, 3.35, u), 4.45, lerp(6.35, 5.75, u));
      _camLook.set(bX, 4.25, bZ);
    } else if (t < T.t_fact1_liquid) {
      // Shot 3: Gary Calm Smug Close-Up -> Unobstructed Marmalade Slow Blink Close-Up!
      const u = smoothstep(T.t_gary_clue1, T.t_fact1_liquid, t);
      if (u < 0.56) {
        _camPos.set(lerp(-1.65, -1.85, u / 0.56), 4.35, lerp(5.95, 5.35, u / 0.56));
        _camLook.set(gX, 4.20, gZ);
      } else {
        const u2 = (u - 0.56) / 0.44;
        _camPos.set(lerp(-0.30, 0.35, u2), 2.75, lerp(3.25, 2.65, u2));
        _camLook.set(cX, 2.25, cZ);
      }
    } else if (t < T.t_briggs_stuck) {
      // Shot 4: Fact 1 Liquid Cat Gliding Cleanly Through Narrow Wooden Whisker Gate + Readable Chalkboard!
      const u = smoothstep(T.t_fact1_liquid, T.t_briggs_stuck, t);
      _camPos.set(lerp(0.65, 1.85, u), lerp(3.05, 2.45, u), lerp(7.65, 5.65, u));
      _camLook.set(lerp(0.95, 2.05, u), lerp(1.95, 1.35, u), -0.45);
    } else if (t < T.t_fact2_ears) {
      // Shot 5: Clear Wide Comedy Shot on Briggs Wedged Inside Wooden Whisker Gate w/ Dust Puff & X-Eyes!
      const u = smoothstep(T.t_briggs_stuck, T.t_fact2_ears, t);
      _camPos.set(lerp(2.75, 1.85, u), lerp(3.35, 2.85, u), lerp(7.85, 6.25, u));
      _camLook.set(2.05, 2.65, -0.50);
    } else if (t < T.t_fact3_gravity) {
      // Shot 6: Fact 2 Mira Explaining (100% solo!) -> Unobstructed Close-Up on Marmalade's Twin Ear-Radar Rings!
      const u = smoothstep(T.t_fact2_ears, T.t_fact3_gravity, t);
      if (u < 0.40) {
        _camPos.set(lerp(-4.55, -4.75, u / 0.40), 4.25, lerp(6.35, 5.75, u / 0.40));
        _camLook.set(mX, 4.05, mZ);
      } else {
        const u2 = (u - 0.40) / 0.60;
        _camPos.set(lerp(-0.75, 0.85, u2), 2.95, lerp(4.45, 4.05, u2));
        _camLook.set(0.0, 2.55, -0.55);
      }
    } else if (t < T.t_fact4_purr) {
      // Shot 7: Fact 3 Gary Intro -> Unobstructed Dramatic Mid-Air 0.3s Spine-Flip Tracking Shot!
      const u = smoothstep(T.t_fact3_gravity, T.t_fact4_purr, t);
      if (u < 0.24) {
        _camPos.set(-1.75, 4.30, 5.75);
        _camLook.set(gX, 4.15, gZ);
      } else {
        const u2 = (u - 0.24) / 0.76;
        _camPos.set(lerp(0.60, -0.55, u2), lerp(4.30, 2.95, u2), lerp(6.65, 5.95, u2));
        _camLook.set(0.0, lerp(3.85, 2.35, u2), -0.55);
      }
    } else if (t < T.t_fact5_night) {
      // Shot 8: Fact 4 Mira Intro (100% solo!) -> EPIC WIDE 5-Layer 3D Nested 25-150 Hz Purr Halo Behind Marmalade!
      const u = smoothstep(T.t_fact4_purr, T.t_fact5_night, t);
      if (u < 0.30) {
        _camPos.set(-4.55, 4.20, 6.05);
        _camLook.set(mX, 4.05, mZ);
      } else {
        const u2 = (u - 0.30) / 0.70;
        _camPos.set(lerp(-0.55, 0.55, u2), lerp(2.85, 3.15, u2), lerp(7.85, 9.95, u2));
        _camLook.set(0.0, 2.75, -0.65);
      }
    } else if (t < T.t_briggs_challenge) {
      // Shot 9: Fact 5 Unobstructed Hero Close-Up on Retractable Sickle Claw Sculpture -> Emerald Night-Vision Eyes!
      const u = smoothstep(T.t_fact5_night, T.t_briggs_challenge, t);
      if (u < 0.48) {
        const u1 = u / 0.48;
        _camPos.set(lerp(-0.95, -1.35, u1), lerp(2.15, 1.95, u1), lerp(4.85, 4.25, u1));
        _camLook.set(-2.55, 1.15, 2.25);
      } else {
        const u2 = (u - 0.48) / 0.52;
        _camPos.set(lerp(-0.35, 0.35, u2), 2.55, lerp(3.45, 2.75, u2));
        _camLook.set(0.0, 2.20, -0.55);
      }
    } else if (t < T.t_gary_trigger) {
      // Shot 10: Briggs Challenging Low-Angle Hero Shot (furious grit -> suspicious squint!)
      const u = smoothstep(T.t_briggs_challenge, T.t_gary_trigger, t);
      _camPos.set(lerp(3.15, 3.30, u), 3.85, lerp(6.45, 5.75, u));
      _camLook.set(bX, 4.25, bZ);
    } else if (t < T.t_drop_start) {
      // Shot 11: Gary Quiet Smug Setup Close-Up ("Watch closely.")
      const u = smoothstep(T.t_gary_trigger, T.t_drop_start, t);
      _camPos.set(lerp(-1.65, -1.75, u), 4.35, lerp(5.75, 5.20, u));
      _camLook.set(gX, 4.20, gZ);
    } else if (t < T.t_drop_end) {
      // Shot 12: EXACT 0.60s SILENCE DROP — Unobstructed Slow-Zoom onto Marmalade's Royal Gaze!
      const u = smoothstep(T.t_drop_start, T.t_drop_end, t);
      _camPos.set(0.0, 2.55, lerp(3.25, 2.45, u));
      _camLook.set(0.0, 2.22, -0.55);
    } else if (t < T.t_briggs_melt) {
      // Shot 13: EPIC WIDE TWIST REVEAL — Crisp Emperor Marmalade in front of 5-Layer Tunnel + "CATS TRAINED US" Chalkboard!
      const u = smoothstep(T.t_drop_end, T.t_briggs_melt, t);
      if (u < 0.65) {
        _camPos.set(lerp(0.25, -0.25, u / 0.65), lerp(3.15, 3.45, u / 0.65), lerp(7.85, 10.45, u / 0.65));
        _camLook.set(0.25, 2.95, -0.65);
      } else {
        // Quick reaction whip to Briggs' mind-blown dot-eye shock face!
        _camPos.set(2.95, 4.45, 5.65);
        _camLook.set(bX, 4.30, bZ);
      }
    } else if (t < T.t_mira_laugh) {
      // Shot 14: Briggs Kneeling in Tears -> Presenting Gleaming Golden Salmon Platter to Emperor Marmalade!
      const u = smoothstep(T.t_briggs_melt, T.t_mira_laugh, t);
      _camPos.set(lerp(2.25, 1.45, u), lerp(3.55, 3.15, u), lerp(6.85, 6.25, u));
      _camLook.set(lerp(bX, 1.35, u), lerp(3.35, 2.45, u), lerp(0.25, 0.35, u));
    } else if (t < T.t_gary_outro) {
      // Shot 15: Mira Joyful Victory Laugh Medium Shot (100% solo, ^ ^ eyes, clean smile!)
      _camPos.set(-4.55, 4.20, 6.05);
      _camLook.set(mX, 4.05, mZ);
    } else {
      // Shot 16: Grand Heroic Finale Pull-Back showcasing Gary, Emperor Marmalade, Kneeling Briggs + Golden Salmon + Moonlit Window!
      const u = smoothstep(T.t_gary_outro, dur, t);
      _camPos.set(lerp(-1.45, 0.10, u), lerp(4.15, 3.55, u), lerp(6.15, 10.85, u));
      _camLook.set(lerp(gX, 0.15, u), lerp(4.05, 2.85, u), -0.35);
    }

    if (shakeAmp > 0.001) {
      _camPos.x += Math.sin(t * 72) * shakeAmp;
      _camPos.y += Math.cos(t * 61) * shakeAmp;
    }

    camera.position.copy(_camPos);
    camera.lookAt(_camLook);
    camera.updateMatrixWorld(true);

    // 8. 2D COMIC OVERLAYS (THOUGHT BUBBLES, SPEED-LINES, IMPACT STARBURST!)
    const comicCues = {};

    // Thought Bubble 1: Cat paw knocking Briggs' golden royal goblet off the table (upper right, clear of Briggs' face!)
    const tb1Start = T.t_briggs_scoff + 3.6;
    const tb1End = T.t_gary_clue1 - 0.15;
    if (t >= tb1Start && t <= tb1End) {
      const tbIn = snapBack(clamp((t - tb1Start) / 0.22, 0, 1), 1.65);
      const tbOut = 1.0 - smoothstep(tb1End - 0.30, tb1End, t);
      comicCues.thoughtBubble = {
        x: 0.76, y: 0.19, scale: tbIn * tbOut * 1.12, tailDir: -1, icon: 'goblet_knock_cat',
      };
    }

    // Thought Bubble 2: Cat meow -> baby-cry frequency wave -> royal crown! (during s12_twist_reveal)
    const tb2Start = T.t_twist_reveal + 1.8;
    const tb2End = T.t_twist_reveal + 6.4;
    if (t >= tb2Start && t <= tb2End) {
      const tbIn = snapBack(clamp((t - tb2Start) / 0.22, 0, 1), 1.65);
      const tbOut = 1.0 - smoothstep(tb2End - 0.35, tb2End, t);
      comicCues.thoughtBubble = {
        x: 0.72, y: 0.22, scale: tbIn * tbOut * 1.15, tailDir: -1, icon: 'baby_cry_meow',
      };
    }

    // Anime Radial Speed-Lines on gravity-flip snap & post-silence twist reveal!
    if (t >= T.t_fact3_gravity + 4.5 && t < T.t_fact3_gravity + 6.2) {
      comicCues.speedLines = 0.44;
      comicCues.speedColor = 'rgba(255, 224, 140, 0.72)';
    } else if (t >= T.t_drop_end + 0.16 && t < T.t_drop_end + 1.65) {
      comicCues.speedLines = 0.48;
      comicCues.speedColor = 'rgba(130, 238, 255, 0.75)';
    }

    // Graphic 4-frame White/Gold Impact Starburst on Briggs Gate Jam & Post-Silence Twist!
    if (t >= T.t_briggs_stuck + 2.45 && t < T.t_briggs_stuck + 2.61) {
      comicCues.impactFlash = 1.0 - (t - (T.t_briggs_stuck + 2.45)) / 0.16;
      comicCues.impactX = 0.52; comicCues.impactY = 0.46;
    } else if (t >= T.t_drop_end && t < T.t_drop_end + 0.16) {
      comicCues.impactFlash = 1.0 - (t - T.t_drop_end) / 0.16;
      comicCues.impactX = 0.50; comicCues.impactY = 0.45;
    }

    return comicCues;
  }

  function renderFrameToOutCanvas(t) {
    const comicCues = evaluateScene(t);
    composer.render();
    outCtx.clearRect(0, 0, W, H);
    outCtx.drawImage(renderer.domElement, 0, 0, W, H);
    drawComicOverlay2D(outCtx, W, H, t, comicCues);
    drawCaptions2D(outCtx, t, captionChunks);
  }

  // ============================================================================
  // 8. WINDOW HOOKS FOR 36-PANEL GATE 2A, GATE 2B MOTION PREVIEW & 20-VM RENDER
  // ============================================================================

  window.renderFrameJpg = (t, q = 0.90) => {
    renderFrameToOutCanvas(t);
    return outCanvas.toDataURL('image/jpeg', q).split(',')[1];
  };

  window.renderFramePng = (t) => {
    renderFrameToOutCanvas(t);
    return outCanvas.toDataURL('image/png').split(',')[1];
  };

  window.auditCameraSightline = (t) => {
    evaluateScene(t);
    const inBounds = Math.abs(camera.position.x) < 6.5 && camera.position.z > -5.8 && camera.position.z < 11.4;
    const gGrounded = gary.root.position.y >= -0.02 && gary.root.position.y < 0.25;
    const mGrounded = mira.root.position.y >= -0.02 && mira.root.position.y < 0.25;
    const bGrounded = briggs.root.position.y >= -0.02 && briggs.root.position.y < 0.25;
    const clear = inBounds && gGrounded && mGrounded && bGrounded;
    return {
      clear,
      reason: clear ? 'OK' : `inBounds=${inBounds} gY=${gary.root.position.y.toFixed(2)} mY=${mira.root.position.y.toFixed(2)} bY=${briggs.root.position.y.toFixed(2)}`,
    };
  };

  window.auditCameraSweep = (n = 180) => {
    let clear = 0;
    const issues = [];
    for (let i = 0; i < n; i++) {
      const ts = (i / Math.max(1, n - 1)) * dur;
      const res = window.auditCameraSightline(ts);
      if (res.clear) clear++;
      else issues.push(`@${ts.toFixed(2)}s: ${res.reason}`);
    }
    return { total: n, clear, issues };
  };

  window.getGate2Picks = () => ({
    act1: [
      ['01_obs_wide_hook', 0.90],
      ['02_pedestal_cat', T.t_hook + 4.5],
      ['03_briggs_scoff', T.t_briggs_scoff + 1.2],
      ['04_goblet_bubble', T.t_briggs_scoff + 5.0],
      ['05_gary_clue1', T.t_gary_clue1 + 1.2],
      ['06_marm_blink', T.t_gary_clue1 + 4.5],
      ['07_liquid_start', T.t_fact1_liquid + 2.5],
      ['08_liquid_gate', T.t_fact1_liquid + 6.2],
      ['09_liquid_chalk', T.t_fact1_liquid + 8.8],
    ],
    act2: [
      ['10_briggs_lunge', T.t_briggs_stuck + 1.2],
      ['11_briggs_jam_boom', T.t_briggs_stuck + 2.50],
      ['12_briggs_x_eyes', T.t_briggs_stuck + 5.2],
      ['13_mira_ears_intro', T.t_fact2_ears + 1.6],
      ['14_mira_lip_check', T.t_fact2_ears + 3.4],
      ['15_ear_radar_rings', T.t_fact2_ears + 7.2],
      ['16_gary_gravity', T.t_fact3_gravity + 1.2],
      ['17_cat_upside_down', T.t_fact3_gravity + 3.6],
      ['18_cat_midair_flip', T.t_fact3_gravity + 5.4],
    ],
    act3: [
      ['19_mira_purr_intro', T.t_fact4_purr + 1.4],
      ['20_purr_5layer_wide', T.t_fact4_purr + 5.2],
      ['21_purr_birds_glow', T.t_fact4_purr + 8.4],
      ['22_claw_sculpture', T.t_fact5_night + 2.5],
      ['23_claw_closeup', T.t_fact5_night + 4.6],
      ['24_night_vision_cat', T.t_fact5_night + 8.4],
      ['25_briggs_challenge', T.t_briggs_challenge + 2.2],
      ['26_briggs_grit_lip', T.t_briggs_challenge + 5.0],
      ['27_gary_watch_close', T.t_gary_trigger + 1.8],
    ],
    act4: [
      ['28_silence_gaze', T.t_drop_start + 0.32],
      ['29_twist_starburst', T.t_drop_end + 0.05],
      ['30_twist_bubble', T.t_twist_reveal + 3.5],
      ['31_twist_boss_wide', T.t_twist_reveal + 6.8],
      ['32_briggs_doteye', T.t_twist_reveal + 9.2],
      ['33_briggs_tears', T.t_briggs_melt + 2.4],
      ['34_golden_salmon', T.t_briggs_melt + 6.4],
      ['35_mira_joy_laugh', T.t_mira_laugh + 1.2],
      ['36_grand_finale', dur - 0.55],
    ],
  });

  window.SCENE_READY = true;
}

init().catch((err) => {
  console.error(err);
  window.SCENE_ERROR = String(err && err.stack ? err.stack : err);
});
