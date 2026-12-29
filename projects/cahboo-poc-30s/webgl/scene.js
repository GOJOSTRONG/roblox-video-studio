// ============================================================================
// CahBoo-Style 30s 9:16 Proof-of-Concept — "They Laughed At My Broken Stick"
// ============================================================================
// Showcases ALL 5 upgraded CahBoo-v13 studio skills in one 33.7s vertical Short:
//   1. `r6-pro-layered-cast`: Pure 6-part classic blocky R6 layered-gear cast
//      (`gary_r6pro`, `mira_r6pro`, `briggs_r6pro` — ZERO SkinnedMesh, ZERO cuts!)
//   2. `cahboo-cartoon-acting-and-faces`: Snappy 0.14s easeOutBack pose pops,
//      syllable talk-bounce, tremble, floor sprawl + 18 comic faces, word-synced
//      talking lip-sync visemes, animated waterfall tears, dot-eye shock!
//   3. `blender-rich-world-sets`: Blender 5.3.1 Cycles-baked Cozy Attic Magic
//      Workshop (gothic window + 3D sunset castle skyline + volumetric god-rays
//      + packed bookshelves + alchemist desk + barrel candles + readable chalkboard)
//   4. `arcane-and-comic-vfx`: 8 counter-rotating 1024x1024 gold/cyan arcane rune
//      circles + giant vertical magic shield + 4-point mana stars + fluttering
//      energy birds + soft smoke cloud + thought bubble + anime speed-lines!
//   5. `multi-voice-comedy-audio`: 4-voice Gemini 3.8 Flash TTS + real CC0 SFX +
//      3-mood Lyria BGM + exact 0.55s 0.000000 RMS pre-impact silence drop!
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
  createDustSkidTrail,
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
renderer.toneMappingExposure = 1.02;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#16101c');
scene.fog = new THREE.FogExp2('#1d1424', 0.014);

const camera = new THREE.PerspectiveCamera(54, W / H, 0.12, 180);

// Moody CahBoo Chiaroscuro IBL (restrained 0.30 so deep warm wood shadows & glowing magic POP!)
setupStudioIBL(renderer, scene, { intensity: 0.30 });
const composer = new EffectComposer(renderer);
composer.setSize(glW, glH);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(glW, glH), 0.32, 0.38, 0.94);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// ============================================================================
// 1. PROCEDURAL ARCHITECTURAL TEXTURES (OAK FLOOR + CHALK CIRCLE + CHALKBOARD)
// ============================================================================

function makeOakFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3a2415';
  ctx.fillRect(0, 0, 1024, 1024);

  // Rich dark walnut-oak attic timber planks (high chiaroscuro contrast under bright magic & window!)
  const rows = 16;
  const rh = 1024 / rows;
  for (let r = 0; r < rows; r++) {
    const shade = ((r * 37) % 19) - 9;
    ctx.fillStyle = `rgb(${68 + shade}, ${44 + Math.round(shade * 0.7)}, ${27 + Math.round(shade * 0.5)})`;
    ctx.fillRect(0, r * rh + 2, 1024, rh - 4);
    ctx.strokeStyle = 'rgba(24, 12, 6, 0.34)';
    ctx.lineWidth = 2;
    for (let g = 0; g < 4; g++) {
      const gy = r * rh + 10 + g * (rh * 0.22);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(320, gy + ((r + g) % 3) * 3, 700, gy - 3, 1024, gy);
      ctx.stroke();
    }
    const off = (r % 2) * 180 + ((r * 73) % 140);
    ctx.fillStyle = '#1c0f08';
    for (let x = off; x < 1024; x += 340) {
      ctx.fillRect(x, r * rh, 4, rh);
    }
    ctx.fillRect(0, r * rh, 1024, 3);
  }

  // Painted white-gold attic chalk summoning circle on the center planks!
  ctx.save();
  ctx.translate(512, 512);
  ctx.strokeStyle = 'rgba(255, 236, 190, 0.62)';
  ctx.lineWidth = 8;
  ctx.setLineDash([18, 8]);
  ctx.beginPath(); ctx.arc(0, 0, 290, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 5;
  ctx.setLineDash([10, 6]);
  ctx.beginPath(); ctx.arc(0, 0, 236, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(255, 224, 140, 0.50)';
  ctx.lineWidth = 5;
  for (let rot of [0, Math.PI]) {
    ctx.save();
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * 232;
      const py = Math.sin(a) * 232;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makePlasterWallTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  // Rich moody warm-umber attic plaster so bright backlit window & glowing runes POP dramatically!
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#6e523c');
  g.addColorStop(0.55, '#59402e');
  g.addColorStop(1, '#362419');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 480; i++) {
    const x = ((i * 197) % 512);
    const y = ((i * 313) % 512);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,232,196,0.05)' : 'rgba(24,14,8,0.12)';
    ctx.fillRect(x, y, 32, 14);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function makeChalkboardDiagramTexture() {
  // Readable world-native diegetic diagram (CahBoo signature visual storytelling!)
  const c = document.createElement('canvas');
  c.width = 768; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#20382e';
  ctx.fillRect(0, 0, 768, 512);
  // Soft chalk dust haze
  const g = ctx.createRadialGradient(384, 256, 40, 384, 256, 420);
  g.addColorStop(0, 'rgba(235, 250, 240, 0.12)');
  g.addColorStop(1, 'rgba(10, 24, 18, 0.25)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 768, 512);

  // Title header chalk
  ctx.fillStyle = '#fff5d6';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('1 STICK -> 8 RUNES', 384, 92);

  // Underline
  ctx.strokeStyle = '#ffd966';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(110, 114); ctx.lineTo(658, 114); ctx.stroke();

  // Left: tiny crooked stick chalk drawing
  ctx.strokeStyle = '#e8c28e';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(155, 395); ctx.lineTo(220, 200); ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(195, 275); ctx.lineTo(250, 232); ctx.stroke();

  // Center chalk arrow
  ctx.strokeStyle = '#7ceeff';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(290, 305); ctx.lineTo(420, 305); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(392, 276); ctx.lineTo(424, 305); ctx.lineTo(392, 334); ctx.stroke();

  // Right: glowing chalk 8-point magic circle diagram!
  ctx.save();
  ctx.translate(570, 305);
  ctx.strokeStyle = '#ffd966';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(0, 0, 112, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#7ceeff';
  ctx.lineWidth = 5;
  ctx.strokeRect(-72, -72, 144, 144);
  ctx.rotate(Math.PI / 4);
  ctx.strokeRect(-72, -72, 144, 144);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSunsetSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  // Luminous CahBoo sunlit azure-to-golden sky blazing through the gothic attic window!
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#2c6ec4');
  g.addColorStop(0.32, '#62b2f2');
  g.addColorStop(0.62, '#a8e2ff');
  g.addColorStop(0.84, '#ffe6a2');
  g.addColorStop(1.0, '#fff7cf');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Soft puffy sunlit clouds visible through the arched gothic panes!
  ctx.fillStyle = 'rgba(255, 252, 244, 0.78)';
  for (const [cx, cy, r] of [[120, 290, 48], [168, 280, 62], [220, 295, 44], [340, 240, 52], [392, 232, 64], [435, 248, 42]]) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }

  // Radiant golden sun glow behind castle spires
  const sg = ctx.createRadialGradient(256, 378, 14, 256, 378, 150);
  sg.addColorStop(0, 'rgba(255, 255, 236, 0.98)');
  sg.addColorStop(0.38, 'rgba(255, 224, 134, 0.58)');
  sg.addColorStop(1, 'rgba(255, 196, 110, 0)');
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.arc(256, 378, 150, 0, Math.PI * 2); ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// 2. BUILD COZY ATTIC MAGIC WORKSHOP + SUNSET CASTLE SKYLINE (3 DEPTH LAYERS!)
// ============================================================================

function buildAtticWorkshopArchitecture() {
  const grp = new THREE.Group();
  const oakMat = new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: 0.64 });
  const darkOak = new THREE.MeshStandardMaterial({ color: '#3b2414', roughness: 0.68 });
  const plasterMat = new THREE.MeshStandardMaterial({ map: makePlasterWallTexture(), roughness: 0.86 });

  // 1. Warm Oak Plank Floor w/ Painted Chalk Summoning Circle (Y = 0.0000!)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshStandardMaterial({ map: makeOakFloorTexture(), roughness: 0.54, metalness: 0.04 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  grp.add(floor);

  // 2. Back Wall WITH Real Open Gothic Window Cutout (x in [-1.6, +1.6], y in [1.5, 5.6] stays OPEN!)
  const addBox = (w, h, d, x, y, z, mat, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.receiveShadow = true;
    m.castShadow = true;
    grp.add(m);
    return m;
  };

  // Back wall left, right, lower sill apron, upper header + airtight attic ridge gable (sky ONLY shows through gothic window!)
  addBox(5.4, 8.6, 0.45, -4.3, 4.3, -6.5, plasterMat);
  addBox(5.4, 8.6, 0.45,  4.3, 4.3, -6.5, plasterMat);
  addBox(3.4, 1.55, 0.45, 0.0, 0.77, -6.5, plasterMat);
  addBox(3.6, 3.0, 0.45,  0.0, 7.1, -6.5, plasterMat);
  addBox(14.2, 4.2, 0.48, 0.0, 9.8, -6.5, darkOak);
  addBox(14.2, 1.2, 18.0, 0.0, 10.1, 1.5, darkOak);

  // Side & Front Attic Walls (keeps 360-deg reverse angles richly enclosed, front wall at z=+11.2 for wide shots!)
  addBox(0.45, 8.6, 18.0, -6.8, 4.3, 2.3, plasterMat);
  addBox(0.45, 8.6, 18.0,  6.8, 4.3, 2.3, plasterMat);
  addBox(14.0, 8.6, 0.45,  0.0, 4.3, 11.2, plasterMat);

  // Chunky Tudor Timber Wall Posts, Wainscoting & Sloped Attic Roof Rafters!
  for (const wx of [-6.4, -2.0, 2.0, 6.4]) {
    addBox(0.38, 8.5, 0.38, wx, 4.25, -6.22, darkOak);
  }
  for (const wz of [-4.2, -1.2, 1.8, 4.8]) {
    addBox(0.36, 8.5, 0.36, -6.52, 4.25, wz, darkOak);
    addBox(0.36, 8.5, 0.36,  6.52, 4.25, wz, darkOak);
    // Overhead heavy timber crossbeam + sloped attic rafters framing top of 9:16 screen!
    addBox(13.4, 0.34, 0.34, 0.0, 7.45, wz, darkOak);
    addBox(7.8, 0.32, 0.32, -3.5, 8.45, wz, oakMat, 0, 0, 0.32);
    addBox(7.8, 0.32, 0.32,  3.5, 8.45, wz, oakMat, 0, 0, -0.32);
  }
  // Sloped timber attic ceiling planks
  addBox(8.6, 0.25, 16.0, -3.8, 8.8, 0.5, darkOak, 0, 0, 0.32);
  addBox(8.6, 0.25, 16.0,  3.8, 8.8, 0.5, darkOak, 0, 0, -0.32);
  // Warm baseboard trim
  addBox(13.4, 0.42, 0.22, 0.0, 0.21, -6.24, darkOak);

  // Hanging Cozy Iron Workshop Chandelier (offset off-axis x=-2.7 so it NEVER sits like a halo above Gary!)
  addBox(0.08, 1.4, 0.08, -2.7, 7.85, -3.2, new THREE.MeshStandardMaterial({ color: '#2b2d38', metalness: 0.85, roughness: 0.35 }));
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.06, 12, 28),
    new THREE.MeshStandardMaterial({ color: '#323442', metalness: 0.85, roughness: 0.32 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.set(-2.7, 7.15, -3.2);
  grp.add(ring);
  const flameMat = new THREE.MeshBasicMaterial({ color: '#ffdf78' });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 8), flameMat);
    f.position.set(-2.7 + Math.cos(a) * 1.15, 7.34, -3.2 + Math.sin(a) * 1.15);
    grp.add(f);
  }

  // 3. OUTSIDE SUNSET SKY BACKDROP + 3D MEDIEVAL MAGIC ACADEMY CASTLE VISTA!
  const skyPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(42, 26),
    new THREE.MeshBasicMaterial({ map: makeSunsetSkyTexture(), fog: false })
  );
  skyPlane.position.set(0, 6.2, -26);
  grp.add(skyPlane);

  const castleStone = new THREE.MeshStandardMaterial({ color: '#58405c', roughness: 0.84, fog: false });
  const castleRoof = new THREE.MeshStandardMaterial({ color: '#1d2b4e', roughness: 0.65, fog: false });
  const winGlow = new THREE.MeshBasicMaterial({ color: '#ffe48a', fog: false });

  const addTower = (tx, tz, r, h, coneH) => {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, h, 16), castleStone);
    t.position.set(tx, h * 0.5 - 2.2, tz);
    grp.add(t);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.24, coneH, 16), castleRoof);
    roof.position.set(tx, h - 2.2 + coneH * 0.5, tz);
    grp.add(roof);
    const w = new THREE.Mesh(new THREE.BoxGeometry(r * 0.36, r * 0.62, 0.14), winGlow);
    w.position.set(tx, h * 0.72 - 2.2, tz + r);
    grp.add(w);
  };
  // Framing medieval magic academy castle towers cleanly visible right through the gothic window!
  addTower(-3.2, -16, 1.05, 8.8, 3.2);
  addTower(-0.9, -18, 1.32, 10.6, 4.1);
  addTower( 1.2, -17, 1.15, 9.6, 3.6);
  addTower( 3.5, -15, 0.95, 8.2, 3.0);

  scene.add(grp);
  return grp;
}

// ============================================================================
// 3. MOODY CAHBOO CHIAROSCURO LIGHTING + BLAZING WINDOW SUNBEAMS + CANDLE POOLS
// ============================================================================

// Low moody interior ambient (0.34) so deep cozy walnut shadows contrast against bright window & magic!
const hemiLight = new THREE.HemisphereLight('#ffdcb0', '#20162b', 0.34);
scene.add(hemiLight);

// Strong sunlit golden directional key pouring cleanly through the gothic window!
const sunKey = new THREE.DirectionalLight('#ffd388', 2.45);
sunKey.position.set(1.8, 9.2, -10.5);
sunKey.castShadow = true;
sunKey.shadow.mapSize.set(FAST_SHADOW ? 1024 : 2048, FAST_SHADOW ? 1024 : 2048);
sunKey.shadow.camera.near = 1.0;
sunKey.shadow.camera.far = 30.0;
sunKey.shadow.camera.left = -9.5;
sunKey.shadow.camera.right = 9.5;
sunKey.shadow.camera.top = 9.5;
sunKey.shadow.camera.bottom = -9.5;
sunKey.shadow.bias = -0.0005;
sunKey.shadow.normalBias = 0.04;
scene.add(sunKey);

// Restrained soft warm front bounce fill (0.46) — faces stay clear without washing out wood shadows!
const faceFill = new THREE.DirectionalLight('#ffe8cc', 0.46);
faceFill.position.set(-2.0, 5.4, 9.2);
scene.add(faceFill);

// Cozy rich orange candle pools sculpting warm attic highlights!
const candleL = new THREE.PointLight('#ff9c3b', 3.4, 13, 1.35);
candleL.position.set(-4.1, 2.5, -1.5);
scene.add(candleL);

const candleR = new THREE.PointLight('#ff9c3b', 3.0, 13, 1.35);
candleR.position.set(4.4, 2.4, 1.5);
scene.add(candleR);

const candleFront = new THREE.PointLight('#ffbe78', 1.8, 12, 1.5);
candleFront.position.set(0.2, 2.2, 3.6);
scene.add(candleFront);

const magicLight = new THREE.PointLight('#5ee8ff', 0.0, 16, 1.15);
magicLight.position.set(-0.2, 2.8, 0.2);
scene.add(magicLight);

// Crisp Golden Window God-Rays carving through the dark cozy attic shadows!
const sunBeam1 = createVolumetricGodRay({
  color: '#ffe092',
  radiusTop: 0.72,
  radiusBottom: 2.55,
  height: 11.4,
  opacity: 0.16,
});
sunBeam1.mesh.position.set(-1.15, 3.9, -3.1);
sunBeam1.mesh.rotation.set(0.60, 0.0, 0.10);
scene.add(sunBeam1.mesh);

const sunBeam2 = createVolumetricGodRay({
  color: '#fff0be',
  radiusTop: 0.56,
  radiusBottom: 2.05,
  height: 10.6,
  opacity: 0.12,
});
sunBeam2.mesh.position.set(1.25, 3.95, -3.3);
sunBeam2.mesh.rotation.set(0.56, 0.0, -0.10);
scene.add(sunBeam2.mesh);

// ============================================================================
// 4. LOAD ALL BLENDER CYCLES-BAKED WORKSHOP PROPS & R6-PRO CAST
// ============================================================================

const loader = new GLTFLoader();
const loadGLB = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));

function placeProp(glbScene, pos, rotY = 0, scale = 1.0) {
  const obj = glbScene.clone(true);
  obj.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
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

// ============================================================================
// 5. SUBTITLE CHUNKING & CLEAN CAHBOO CAPTION DRAWER (ZERO BOXES / ZERO META!)
// ============================================================================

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
    if (cur.length >= 3 || speakerFlip || punctBreak) {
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
    ctx.font = '900 66px "Lilita One", "Impact", "Arial Black", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    const gap = 36;
    const widths = ch.map((w) => ctx.measureText((w.text || '').toUpperCase()).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, ch.length - 1);
    let x = (W - totalW) * 0.5;
    const y = H * 0.79;

    for (let j = 0; j < ch.length; j++) {
      const w = ch[j];
      const txt = (w.text || '').toUpperCase();
      const active = t >= w.start - 0.03 && t <= w.end + 0.05;
      const sc = active ? 1.12 : 1.0;
      const accent = SPEAKER_ACCENT[w.speaker] || '#ffe159';

      ctx.save();
      ctx.translate(x + widths[j] * 0.5, y);
      ctx.scale(sc, sc);
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 18;
      ctx.strokeStyle = '#120e1a';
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
// 6. MAIN INITIALIZATION & DETERMINISTIC f(t) STORY CHOREOGRAPHY
// ============================================================================

async function init() {
  // Load Lilita One webfont for ultra-clean Roblox/CahBoo display captions
  try {
    const f = new FontFace('Lilita One', 'url(/assets/fonts/LilitaOne-Regular.ttf)');
    await f.load();
    document.fonts.add(f);
  } catch (e) {
    console.warn('Lilita One font fallback:', e.message);
  }

  const [wordsData, sync] = await Promise.all([
    fetch('/projects/cahboo-poc-30s/assets/audio/vo-words.json').then((r) => r.json()),
    fetch('/projects/cahboo-poc-30s/assets/sim/timeline-sync.json').then((r) => r.json()),
  ]);
  const words = wordsData.words || [];
  const captionChunks = buildCaptionChunks(words);

  buildAtticWorkshopArchitecture();

  // Load all 7 Blender 5.3.1 Cycles-baked PBR props + 3 Pure Classic Blocky R6-Pro characters!
  const [
    gShelf, gWin, gDesk, gEasel, gTwig, gSword, gBarrel,
    gGary, gMira, gBriggs,
  ] = await Promise.all([
    loadGLB('/assets/props/env_attic_bookshelf_v13.glb'),
    loadGLB('/assets/props/env_gothic_window_frame_v13.glb'),
    loadGLB('/assets/props/prop_alchemist_desk_v13.glb'),
    loadGLB('/assets/props/prop_chalkboard_easel_v13.glb'),
    loadGLB('/assets/props/prop_broken_twig_v13.glb'),
    loadGLB('/assets/props/prop_knight_greatsword_v13.glb'),
    loadGLB('/assets/props/prop_workshop_barrel_candles_v13.glb'),
    loadGLB('/assets/characters/gary_r6pro.glb'),
    loadGLB('/assets/characters/mira_r6pro.glb'),
    loadGLB('/assets/characters/briggs_r6pro.glb'),
  ]);

  // Place Arched Gothic Attic Window Frame centered on Back Wall opening!
  placeProp(gWin.scene, [0.0, 1.38, -6.28], 0.0, 1.0);

  // Place 4 Packed Attic Bookshelves (zero bare wall from ANY camera angle!)
  placeProp(gShelf.scene, [-4.35, 0.0, -5.82], 0.0, 1.05);
  placeProp(gShelf.scene, [ 4.35, 0.0, -5.82], 0.0, 1.05);
  placeProp(gShelf.scene, [-6.10, 0.0, -1.60], Math.PI * 0.5, 1.02);
  placeProp(gShelf.scene, [ 6.10, 0.0, -1.40], -Math.PI * 0.5, 1.02);

  // Place Alchemist Desk w/ Glowing Potions (Mid-Left) & Barrel Candles!
  placeProp(gDesk.scene, [-4.35, 0.0, -2.55], 0.48, 1.05);
  placeProp(gBarrel.scene, [-4.85, 0.0, 2.25], 0.4, 1.0);
  placeProp(gBarrel.scene, [ 4.85, 0.0, 2.05], -0.6, 1.0);
  placeProp(gBarrel.scene, [-2.30, 0.0, -5.35], 0.2, 0.92);

  // Place Readable Chalkboard Easel (Mid-Right, angled cleanly toward center/camera!)
  const easelObj = placeProp(gEasel.scene, [3.85, 0.0, -3.55], -0.52, 1.05);
  // Mount crisp swappable CanvasTexture chalkboard diagram cleanly IN FRONT of the centered slate!
  const slatePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.74, 1.24),
    new THREE.MeshStandardMaterial({ map: makeChalkboardDiagramTexture(), roughness: 0.85 })
  );
  slatePlane.position.set(0.0, 1.94, 0.565);
  slatePlane.rotation.x = -0.11;
  easelObj.add(slatePlane);

  // Bind all 3 Pure Classic Blocky R6-Pro Layered-Gear Characters!
  const gary = bindR6ProRig(gGary.scene, 'Gary');
  const mira = bindR6ProRig(gMira.scene, 'Mira');
  const briggs = bindR6ProRig(gBriggs.scene, 'Briggs');
  scene.add(gary.root, mira.root, briggs.root);

  // Subtle warm anime Fresnel rim light separating silhouettes cleanly from background!
  applyAnimeRimLight(gary.root, { color: '#9eeaff', intensity: 0.42, power: 2.8 });
  applyAnimeRimLight(mira.root, { color: '#ffe4a8', intensity: 0.36, power: 2.8 });
  applyAnimeRimLight(briggs.root, { color: '#d898ff', intensity: 0.44, power: 2.6 });

  const faceGary = attachComicFaceController(gary, 'gary', 0.2);
  const faceMira = attachComicFaceController(mira, 'mira', 1.5);
  const faceBriggs = attachComicFaceController(briggs, 'briggs', 2.4);

  // Lock Broken Wooden Stick into Gary's Right HandSocket_R!
  const twigProp = gTwig.scene;
  twigProp.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  attachPropToHand(twigProp, gary.hsR, [0.06, -0.32, 0.14], [1.18, 0.0, -0.18], 0.92);

  // Lock Royal Knight Greatsword into Briggs' Right HandSocket_R (blade angles cleanly forward-upward!)
  const swordProp = gSword.scene;
  swordProp.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  attachPropToHand(swordProp, briggs.hsR, [0.04, -0.18, 0.18], [1.42, 0.0, 0.12], 0.96);

  // ============================================================================
  // 7. ARCANE RUNE CIRCLE VFX STACK (8 ORBITING RINGS + GIANT VERTICAL SHIELD!)
  // ============================================================================

  // Giant floor arcane summoning circle beneath Gary
  const floorRune = createArcaneRuneCircle({ radius: 3.1, primary: '#ffdc64', secondary: '#5ce8ff', vertical: false });
  floorRune.group.position.set(-0.65, 0.04, -0.15);
  scene.add(floorRune.group);

  // 8 Floating Orbiting Gold & Cyan Arcane Rune Circles around Gary!
  const orbitRunes = [];
  for (let i = 0; i < 8; i++) {
    const r = createArcaneRuneCircle({
      radius: 0.95 + (i % 2) * 0.24,
      primary: i % 2 === 0 ? '#ffe066' : '#74eeff',
      secondary: i % 2 === 0 ? '#66e8ff' : '#ffd858',
      vertical: true,
    });
    scene.add(r.group);
    orbitRunes.push(r);
  }

  // Colossal 5-Layer 3D Nested Conical Arcane Tunnel Shield stopping Briggs' Greatsword (clear of Briggs' face!)
  const giantShield = createNestedArcaneBarrier({ radius: 2.65, primary: '#ffe066', secondary: '#5cecff' });
  giantShield.group.position.set(0.88, 3.05, 0.10);
  giantShield.group.rotation.y = Math.PI * 0.44;
  scene.add(giantShield.group);

  const sparkles = createManaSparkleField(54, { color: '#78eeff', minR: 0.7, maxR: 4.1, minY: 0.2, maxY: 5.6 });
  scene.add(sparkles.mesh);

  const energyBirds = createEnergyBirds(7);
  scene.add(energyBirds.group);

  const clashSmoke = createBillowingSmokeCloud(24);
  scene.add(clashSmoke.mesh);

  const dustSkid = createDustSkidTrail(22);
  scene.add(dustSkid.mesh);

  const clashShatter = createShatterBurst(30, 0x7ceeff);
  scene.add(clashShatter.mesh);

  // Timeline anchors from timeline-sync.json
  const T = sync;
  const dur = T.duration;

  // Helper: quick snappy pose transition progress inside [tStart, tStart + snapDur]
  const popU = (t, tStart, snapDur = 0.16) => clamp((t - tStart) / snapDur, 0, 1);

  // ============================================================================
  // 8. PURE DETERMINISTIC FRAME EVALUATOR f(t)
  // ============================================================================

  const _camPos = new THREE.Vector3();
  const _camLook = new THREE.Vector3();
  const _vTmp = new THREE.Vector3();
  const _garyCenter = new THREE.Vector3();
  const _clashOrigin = new THREE.Vector3(0.95, 2.75, -0.45);
  const _skidStart = new THREE.Vector3(2.25, 0.0, 0.15);
  const _skidEnd = new THREE.Vector3(3.85, 0.0, 0.95);

  function evaluateScene(tRaw) {
    const t = clamp(tRaw, 0, dur);

    // 1. Speech activity & talking mouth visemes directly from vo-words.json!
    const spGary = evalSpeechActivity(t, words, 'gary');
    const spMira = evalSpeechActivity(t, words, 'mira');
    const spBriggs = evalSpeechActivity(t, words, 'briggs');

    const visGary = evalLipSyncViseme(t, words, 'gary');
    const visMira = evalLipSyncViseme(t, words, 'mira');
    const visBriggs = evalLipSyncViseme(t, words, 'briggs');

    // Flickering rich cozy candle bounce lights
    candleL.intensity = 3.3 + Math.sin(t * 11.3) * 0.35;
    candleR.intensity = 2.9 + Math.cos(t * 9.7) * 0.30;

    // 2. Spacious 3-Character Blocking (ZERO arm overlap, full head-to-toe & background depth!)
    // --- GARY (Center Hero Stage on Chalk Circle in front of Gothic Sunset Window!) ---
    let gX = -0.35, gZ = -0.45, gYaw = 0.28;
    let gPoseA = 'holdTwigHumble', gPoseB = 'holdTwigHumble', gU = 1;
    let gFace = 'awkward_wavy';
    let gWind = 0;

    if (t < T.t_gary_calm) {
      gPoseA = 'holdTwigHumble'; gPoseB = 'holdTwigHumble'; gU = 1;
      gFace = t < T.t_briggs_mock ? 'awkward_wavy' : (t < T.t_mira_cry ? 'deadpan_bored' : 'panic_sweat');
    } else if (t < T.t_eight_runes) {
      const stepU = smoothstep(T.t_gary_calm, T.t_gary_calm + 0.55, t);
      gX = lerp(-0.35, -0.15, stepU);
      gZ = lerp(-0.45, -0.25, stepU);
      gYaw = lerp(0.28, 0.36, stepU);
      gPoseA = 'holdTwigHumble';
      gPoseB = t < T.t_briggs_charge ? 'proudHips' : 'talkExplain';
      gU = popU(t, T.t_gary_calm, 0.18);
      gFace = t < T.t_briggs_charge ? 'smug_half_lid' : 'determined_glare';
    } else if (t < T.t_drop_start) {
      gX = -0.15; gZ = -0.25; gYaw = 0.32;
      gPoseA = 'talkExplain'; gPoseB = 'spellCastRaise';
      gU = popU(t, T.t_eight_runes + 0.12, 0.18);
      gFace = 'determined_glare';
      gWind = 0.85;
    } else if (t < T.t_mira_joy) {
      gX = -0.45; gZ = -0.15; gYaw = 0.92;
      gPoseA = 'spellCastRaise'; gPoseB = 'shieldPushHero';
      gU = popU(t, T.t_drop_start, 0.14);
      gFace = t < T.t_drop_end ? 'determined_glare' : 'proud_sparkle';
      gWind = 1.0;
    } else {
      gX = -0.15; gZ = -0.20; gYaw = 0.08;
      gPoseA = 'shieldPushHero'; gPoseB = 'heroVictorySmug';
      gU = popU(t, T.t_gary_outro - 0.15, 0.20);
      gFace = t < T.t_gary_outro ? 'happy_smile' : 'smug_half_lid';
      gWind = 0.55;
    }

    gary.root.position.set(gX, 0, gZ);
    gary.root.rotation.set(0, gYaw, 0);
    applyR6CartoonPose(gary, gPoseA, gPoseB, gU, t, {
      talkEnergy: spGary.energy,
      windBoost: gWind,
      phase: 0.4,
    });
    faceGary.update(gFace, t, { viseme: visGary, lookX: t > T.t_gary_outro ? 0.0 : 0.15 });

    // --- MIRA (Wide Left Flank beside Alchemist Desk — ZERO stray arm overlap in Gary's shots!) ---
    let mX = -3.95, mZ = 0.45, mYaw = 0.36;
    let mPoseA = 'idle', mPoseB = 'idle', mU = 1;
    let mFace = 'suspicious_squint';
    let mTremble = 0;

    if (t < T.t_mira_cry) {
      mPoseA = 'idle'; mPoseB = 'gaspProtect';
      mU = t < T.t_briggs_mock ? 0 : popU(t, T.t_briggs_mock + 0.3, 0.18);
      mFace = t < T.t_briggs_mock ? 'happy_smile' : 'panic_sweat';
    } else if (t < T.t_gary_calm + 0.6) {
      mYaw = 0.22;
      mPoseA = 'gaspProtect'; mPoseB = 'cryingBreakdown';
      mU = popU(t, T.t_mira_cry, 0.16);
      mFace = 'crying_waterfall';
      mTremble = 0.95;
    } else if (t < T.t_eight_runes) {
      mPoseA = 'cryingBreakdown'; mPoseB = 'idle';
      mU = popU(t, T.t_gary_calm + 0.6, 0.18);
      mFace = t < T.t_briggs_charge ? 'awkward_wavy' : 'shock_dot_eyes';
      mTremble = t >= T.t_briggs_charge ? 0.65 : 0;
    } else if (t < T.t_mira_joy) {
      mPoseA = 'idle'; mPoseB = 'proudHips';
      mU = popU(t, T.t_eight_runes + 0.4, 0.16);
      mFace = 'proud_sparkle';
    } else if (t < T.t_gary_outro - 0.10) {
      mX = -3.75; mZ = 0.55; mYaw = 0.18;
      mPoseA = 'proudHips'; mPoseB = 'armsWideShowoff';
      mU = popU(t, T.t_mira_joy, 0.16);
      mFace = 'joy_closed_eyes';
    } else {
      mX = -3.95; mZ = 0.55; mYaw = 0.26;
      mPoseA = 'armsWideShowoff'; mPoseB = 'proudHips';
      mU = popU(t, T.t_gary_outro - 0.10, 0.18);
      mFace = 'joy_closed_eyes';
    }

    mira.root.position.set(mX, 0, mZ);
    mira.root.rotation.set(0, mYaw, 0);
    applyR6CartoonPose(mira, mPoseA, mPoseB, mU, t, {
      talkEnergy: spMira.energy,
      trembleAmp: mTremble,
      phase: 1.7,
    });
    faceMira.update(mFace, t, { viseme: visMira, lookX: t >= T.t_mira_joy ? 0.0 : 0.15 });

    // --- BRIGGS (Wide Right Flank beside Chalkboard & Bookshelf -> lunges inward only for duel!) ---
    let bX = 3.85, bZ = 0.25, bYaw = -0.34;
    let bPoseA = 'proudHips', bPoseB = 'proudHips', bU = 1;
    let bFace = 'smug_half_lid';
    let bTremble = 0;
    let bSprawl = false;
    let showSword = t >= T.t_briggs_charge - 0.06;

    if (t < T.t_briggs_mock) {
      bPoseA = 'proudHips'; bPoseB = 'proudHips';
      bFace = 'smug_half_lid';
    } else if (t < T.t_briggs_charge) {
      bYaw = -0.22;
      const laughT = T.t_briggs_mock + 2.35;
      if (t < laughT) {
        bPoseA = 'proudHips'; bPoseB = 'pointMock';
        bU = popU(t, T.t_briggs_mock, 0.15);
        bFace = 'smug_half_lid';
      } else {
        bPoseA = 'pointMock'; bPoseB = 'laughLeanBack';
        bU = popU(t, laughT, 0.16);
        bFace = 'evil_grin';
      }
    } else if (t < T.t_drop_start) {
      const adv = smoothstep(T.t_briggs_charge, T.t_briggs_charge + 0.65, t);
      bX = lerp(3.85, 2.75, adv);
      bZ = lerp(0.25, 0.15, adv);
      bYaw = -0.35;
      bPoseA = 'laughLeanBack'; bPoseB = 'swordRaiseCharge';
      bU = popU(t, T.t_briggs_charge, 0.16);
      bFace = 'battle_roar';
    } else if (t < T.t_clash + 1.32) {
      const lunge = smoothstep(T.t_drop_start, T.t_drop_end, t);
      bX = lerp(2.75, 2.25, lunge);
      bZ = 0.15;
      bYaw = t < T.t_drop_end + 0.45 ? -1.18 : -0.18;
      bPoseA = 'swordRaiseCharge'; bPoseB = 'swordSlashDown';
      bU = popU(t, T.t_drop_start + 0.08, 0.24);
      bFace = t < T.t_drop_end ? 'furious_grit' : 'shock_dot_eyes';
      bTremble = t >= T.t_drop_end ? 1.0 : 0.25;
    } else {
      const knock = smoothstep(T.t_clash + 1.32, T.t_clash + 1.72, t);
      bX = lerp(2.25, 3.65, knock);
      bZ = lerp(0.15, 0.95, knock);
      bYaw = -0.78;
      bPoseA = 'swordSlashDown'; bPoseB = 'floorSprawlDefeat';
      bU = popU(t, T.t_clash + 1.32, 0.26);
      bFace = 'dizzy_spiral';
      bSprawl = true;
      showSword = false;
    }

    swordProp.visible = showSword;
    briggs.root.position.set(bX, 0, bZ);
    briggs.root.rotation.set(0, bYaw, 0);
    applyR6CartoonPose(briggs, bPoseA, bPoseB, bU, t, {
      talkEnergy: spBriggs.energy,
      trembleAmp: bTremble,
      allowFloorSprawl: bSprawl,
      windBoost: t >= T.t_drop_end && !bSprawl ? 1.0 : 0.15,
      phase: 2.9,
    });
    faceBriggs.update(bFace, t, { viseme: visBriggs, lookX: t >= T.t_drop_end + 0.45 ? 0.0 : -0.14 });

    // 3. Arcane Magic Rune Circles, Giant Shield, Mana Stars, Energy Birds, Smoke & Shatter!
    _garyCenter.set(gX, 0.0, gZ);
    const runeAct = smoothstep(T.t_eight_runes + 0.05, T.t_eight_runes + 0.65, t);
    const calmSpark = smoothstep(T.t_gary_calm + 0.5, T.t_gary_calm + 1.2, t) * 0.45;
    const magicPower = Math.max(calmSpark, runeAct);

    magicLight.intensity = magicPower * 3.8 + (t >= T.t_drop_end && t < T.t_drop_end + 0.5 ? 5.0 : 0);
    magicLight.position.set(gX + 0.4, 3.2, gZ + 0.4);

    floorRune.group.position.set(gX, 0.04, gZ);
    floorRune.update(t, runeAct * 0.95, 0.25 + 0.75 * snapBack(runeAct, 1.35), 1.0);

    // 8 Counter-Rotating Floating Arcane Rune Circles blooming in a grand halo behind/around Gary!
    for (let i = 0; i < 8; i++) {
      const delay = i * 0.075;
      const riU = clamp((t - (T.t_eight_runes + 0.12 + delay)) / 0.24, 0, 1);
      const pop = snapBack(riU, 1.55);
      const ang = (i / 8) * Math.PI * 2 + t * 0.38;
      const rad = 2.85 + (i % 2) * 0.48;
      const rx = gX + Math.cos(ang) * rad * 0.92;
      const ry = 3.55 + Math.sin(ang) * rad * 0.80;
      const rz = gZ - 1.10 - Math.abs(Math.cos(ang)) * 0.45;
      orbitRunes[i].group.position.set(rx, Math.max(1.05, ry), rz);
      orbitRunes[i].group.lookAt(camera.position.x, ry, camera.position.z);
      orbitRunes[i].update(t + i * 0.4, riU > 0.01 ? 0.95 : 0, pop, i % 2 === 0 ? 1.1 : -1.25);
    }

    // Giant 5-Layer 3D Nested Arcane Barrier positioned cleanly at x=+0.88 between Gary (-0.45) & Briggs (+2.25)!
    const shieldIn = clamp((t - (T.t_drop_start - 0.06)) / 0.16, 0, 1);
    const shieldOut = 1.0 - smoothstep(T.t_clash + 1.55, T.t_clash + 2.1, t);
    const shieldVis = shieldIn * shieldOut;
    giantShield.group.position.set(0.88, 3.05, 0.10);
    giantShield.group.rotation.y = Math.PI * 0.46;
    giantShield.update(t, shieldVis * 0.98, 0.15 + 0.85 * snapBack(shieldIn, 1.45), 1.4);

    sparkles.update(t, _garyCenter, camera, magicPower);
    energyBirds.update(t, _garyCenter, runeAct);

    const clashAge = t - T.t_drop_end;
    clashSmoke.update(clashAge, _clashOrigin, camera, 1.45);
    clashShatter.update(clashAge, _clashOrigin, 0.95);
    dustSkid.update(t - (T.t_clash + 1.32), _skidStart, _skidEnd, camera, 1.85);

    // 4. CahBoo 11-Shot Wide-to-Close Epic Camera Rhythm (Wide Scale + Crisp Close-Ups!)
    let shakeAmp = 0;
    if (t >= T.t_drop_end && t < T.t_drop_end + 0.36) {
      shakeAmp = (1.0 - (t - T.t_drop_end) / 0.36) * 0.24;
    }

    if (t < T.t_briggs_mock) {
      // Shot 1: EPIC WIDE Cozy Attic Workshop Establishing Push (Full Window + Castle + Chalkboard + Rafters!)
      const u = smoothstep(0, T.t_briggs_mock, t);
      _camPos.set(lerp(0.15, -0.25, u), lerp(3.70, 3.85, u), lerp(10.55, 7.65, u));
      _camLook.set(lerp(-0.10, -0.35, u), lerp(3.75, 3.80, u), -0.45);
    } else if (t < T.t_mira_cry) {
      // Shot 2: Briggs Smug Mocking Medium Shot (FULL FACE, clean painted armor & bookshelf behind!)
      const u = smoothstep(T.t_briggs_mock, T.t_mira_cry, t);
      _camPos.set(lerp(3.15, 3.35, u), 4.45, lerp(6.75, 6.10, u));
      _camLook.set(bX, 4.25, bZ);
    } else if (t < T.t_gary_calm) {
      // Shot 3: Mira Crying Waterfall Tears Medium Shot (FULL FACE, copper goggles, stitched vest, potions!)
      const u = smoothstep(T.t_mira_cry, T.t_gary_calm, t);
      _camPos.set(lerp(-3.15, -3.35, u), 3.45, lerp(6.55, 5.85, u));
      _camLook.set(mX, 3.30, mZ);
    } else if (t < T.t_briggs_charge) {
      // Shot 4: Gary Confident Hero Medium Close-Up (clean lifted-corner talking lips + blazing castle window!)
      const u = smoothstep(T.t_gary_calm, T.t_briggs_charge, t);
      _camPos.set(lerp(0.05, -0.05, u), 4.35, lerp(6.05, 5.35, u));
      _camLook.set(gX, 4.20, gZ);
    } else if (t < T.t_eight_runes) {
      // Shot 5: Dramatic Low-Angle Hero Shot on Briggs Raising Gleaming Greatsword Overhead!
      const u = smoothstep(T.t_briggs_charge, T.t_eight_runes, t);
      _camPos.set(lerp(2.15, 2.35, u), 3.25, lerp(7.55, 6.75, u));
      _camLook.set(bX, 4.45, bZ);
    } else if (t < T.t_drop_start) {
      // Shot 6: EPIC WIDE LOW-ANGLE Reveal of Gary Dwarfed by 8 Blazing Rotating Arcane Rings + Energy Birds!
      const u = smoothstep(T.t_eight_runes, T.t_drop_start, t);
      _camPos.set(lerp(-0.15, -0.35, u), lerp(3.45, 3.10, u), lerp(8.15, 10.65, u));
      _camLook.set(gX, 3.65, gZ);
    } else if (t < T.t_drop_end + 0.45) {
      // Shot 7: EPIC WIDE 3/4 DUEL SHOT showcasing Colossal 5-Layer 3D Nested Arcane Tunnel Shield!
      const u = smoothstep(T.t_drop_start, T.t_drop_end + 0.45, t);
      _camPos.set(lerp(1.25, 1.05, u), 3.35, lerp(10.15, 9.15, u));
      _camLook.set(0.95, 3.30, 0.05);
    } else if (t < T.t_clash + 1.32) {
      // Shot 8: Clean Unobstructed Close-Up on Briggs' Trembling Dot-Eye Shock Face!
      _camPos.set(1.95, 4.55, 5.55);
      _camLook.set(bX, 4.40, bZ);
    } else if (t < T.t_mira_joy) {
      // Shot 9: Wider Knockback Floor Sprawl capturing Billowing Dust-Skid Trail + Readable Chalkboard!
      _camPos.set(1.55, 3.75, 8.25);
      _camLook.set(3.25, 1.65, 0.65);
    } else if (t < T.t_gary_outro) {
      // Shot 10: Mira Joyful Pop Medium Shot (^ ^ eyes, clean smile lip, copper goggles!)
      _camPos.set(-2.95, 4.20, 6.25);
      _camLook.set(mX, 4.00, mZ);
    } else {
      // Shot 11: Epic Heroic Finale Pull-Back showcasing Moody Attic + 8 Blazing Runes + Sunlit Castle Window!
      const u = smoothstep(T.t_gary_outro, dur, t);
      _camPos.set(lerp(-0.10, -0.25, u), lerp(4.20, 3.75, u), lerp(6.25, 9.85, u));
      _camLook.set(gX, lerp(4.15, 3.70, u), gZ);
    }

    if (shakeAmp > 0.001) {
      _camPos.x += Math.sin(t * 74) * shakeAmp;
      _camPos.y += Math.cos(t * 63) * shakeAmp;
    }

    camera.position.copy(_camPos);
    camera.lookAt(_camLook);
    camera.updateMatrixWorld(true);

    // 5. Build 2D Comic Overlay Cues (Thought Bubble, Speed-Lines, Impact Starburst!)
    const comicCues = {};

    // Floating Cartoon Thought Bubble above Gary showing snapped broken stick!
    if (t >= 1.55 && t <= T.t_briggs_mock - 0.10) {
      const tbIn = snapBack(clamp((t - 1.55) / 0.22, 0, 1), 1.65);
      const tbOut = 1.0 - smoothstep(T.t_briggs_mock - 0.35, T.t_briggs_mock - 0.10, t);
      comicCues.thoughtBubble = {
        x: 0.72,
        y: 0.23,
        scale: tbIn * tbOut * 1.15,
        tailDir: -1,
        icon: 'broken_twig_fail',
      };
    }

    // Anime Radial Speed-Lines during Briggs' sword charge & 8-rune explosion!
    if (t >= T.t_briggs_charge + 0.3 && t < T.t_eight_runes) {
      comicCues.speedLines = 0.42;
      comicCues.speedColor = 'rgba(255, 224, 180, 0.75)';
    } else if (t >= T.t_eight_runes + 0.5 && t < T.t_drop_start) {
      comicCues.speedLines = 0.52;
      comicCues.speedColor = 'rgba(130, 238, 255, 0.78)';
    }

    // Graphic 4-frame White/Gold Comic Impact Starburst on exact sword-vs-shield clang!
    if (t >= T.t_drop_end && t < T.t_drop_end + 0.16) {
      comicCues.impactFlash = 1.0 - (t - T.t_drop_end) / 0.16;
      comicCues.impactX = 0.54;
      comicCues.impactY = 0.46;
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
  // 9. WINDOW HOOKS FOR GATE 2A, GATE 2B MOTION PREVIEW & 20-VM MASTER RENDER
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
    // Verify camera stays cleanly inside attic room bounds (expanded back wall to z=+11.2 for epic wide shots!)
    const inBounds = Math.abs(camera.position.x) < 6.4 && camera.position.z > -5.8 && camera.position.z < 11.0;
    const gGrounded = gary.root.position.y >= -0.02 && gary.root.position.y < 0.25;
    const mGrounded = mira.root.position.y >= -0.02 && mira.root.position.y < 0.25;
    const clear = inBounds && gGrounded && mGrounded;
    return {
      clear,
      reason: clear ? 'OK' : `inBounds=${inBounds} gY=${gary.root.position.y.toFixed(2)} mY=${mira.root.position.y.toFixed(2)}`,
    };
  };

  window.auditCameraSweep = (n = 120) => {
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
      ['01_workshop_hook', 0.85],
      ['02_thought_bubble', 2.40],
      ['03_hook_end', T.t_briggs_mock - 0.35],
      ['04_briggs_point', T.t_briggs_mock + 0.75],
      ['05_briggs_lip', T.t_briggs_mock + 1.80],
      ['06_briggs_laugh', T.t_briggs_mock + 3.10],
      ['07_mira_drop', T.t_mira_cry + 0.45],
      ['08_mira_tears', T.t_mira_cry + 1.65],
      ['09_mira_firewood', T.t_mira_cry + 2.75],
    ],
    act2: [
      ['10_gary_calm', T.t_gary_calm + 0.70],
      ['11_gary_smug', T.t_gary_calm + 2.10],
      ['12_gary_watch', T.t_gary_calm + 3.60],
      ['13_briggs_sword', T.t_briggs_charge + 0.75],
      ['14_briggs_roar', T.t_briggs_charge + 2.15],
      ['15_runes_bloom', T.t_eight_runes + 0.75],
      ['16_eight_runes', T.t_eight_runes + 2.10],
      ['17_runes_birds', T.t_eight_runes + 3.60],
      ['18_silence_clash', T.t_drop_start + 0.35],
    ],
    act3: [
      ['19_impact_flash', T.t_drop_end + 0.04],
      ['20_shield_clang', T.t_drop_end + 0.28],
      ['21_briggs_doteye', T.t_clash + 0.72],
      ['22_briggs_shock2', T.t_clash + 1.15],
      ['23_briggs_sprawl', T.t_clash + 1.75],
      ['24_mira_joy_arc', T.t_mira_joy + 0.65],
      ['25_mira_stick', T.t_mira_joy + 1.85],
      ['26_gary_outro1', T.t_gary_outro + 0.55],
      ['27_gary_finale', dur - 0.35],
    ],
  });

  window.SCENE_READY = true;
}

init().catch((err) => {
  console.error(err);
  window.SCENE_ERROR = String(err && err.stack ? err.stack : err);
});
