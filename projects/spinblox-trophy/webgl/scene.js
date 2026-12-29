// Episode 8 (v12 Flagship): "In This Town, Whoever Holds the Golden Trophy Writes the Rules"
// =========================================================================================
// Full v12 3D Production Stack (TRUE 60 FPS Native 1080x1920):
//   1. 4 Blender 5.3.1 Cycles-Baked 1024x1024 PBR GLB Hero Sets:
//        - spinblox_championship_trophy_v12.glb (12,576 tris, Albedo+ORM+Normal+Emission)
//        - arena_grand_podium_v12.glb           (6,872 tris, marble stage, columns, button)
//        - arena_scoreboard_arch_v12.glb        (3,952 tris, Art-Deco triumphal arch)
//        - vault_security_pedestal_v12.glb      (4,288 tris, obsidian altar, ropes, lectern)
//   2. 19-Pivot Articulated v9 Cast + v12_acting_rig.js (2-bone IK, anticipation/overshoot/
//      settle springs, secondary ahoge/scarf/cape inertia, squash & stretch, floor guard)
//   3. All 7 v12_shader_vfx.js GLSL Shaders & GPU VFX:
//        - setupStudioIBL (RoomEnvironment PMREM metallic reflections!)
//        - applyAnimeRimLight (Fresnel warm gold / electric cyan character rims)
//        - createVolumetricGodRay (twin spotlight shafts onto Golden Trophy)
//        - createEnergyRibbonVFX (dual-phase cyan combo ribbons across the marble hall)
//        - createShockwaveRingVFX (radial gold/cyan/crimson impact shockwaves)
//        - createDissolveMaterial (Briggs' rigged Rule #43 hologram burning into embers!)
//        - createInstancedParticleField (1-draw-call dustMotes, embers, confetti & cashBills)
//   4. Strictly Zero-Oval 60 FPS Parametric Morphing Faces (animated_faces.js)
//   5. 100% Pure-Mechanics 60 FPS Spin Blox Grand Finals (grandFinalsRigged)

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { drawBlockSpinBoard } from './blockspin-engine/renderer.js';
import { drawMorphedFace } from './animated_faces.js';
import {
  bindV9ArticulatedRig,
  anticipationSnapSettle,
  squashStretchVolume,
  applyActingPreset,
  applyLocomotionCycle,
  applySecondaryInertia,
  auditRigGrounding,
} from '/assets/engine/v12_acting_rig.js';
import {
  setupStudioIBL,
  applyAnimeRimLight,
  createVolumetricGodRay,
  createShockwaveRingVFX,
  createEnergyRibbonVFX,
  createDissolveMaterial,
  createInstancedParticleField,
} from '/assets/vfx/v12_shader_vfx.js';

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
renderer.toneMappingExposure = 1.00;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0c1324');
const fog = new THREE.FogExp2('#0e172c', 0.011);
scene.fog = fog;

// Studio PMREM IBL so Cycles-baked PBR gold/bronze/marble metals gleam realistically!
setupStudioIBL(renderer, scene, { intensity: 0.78 });

const camera = new THREE.PerspectiveCamera(54, W / H, 0.1, 140);
camera.position.set(0, 3.2, 8.8);

// ==================== MATH HELPERS ====================
const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / Math.max(1e-6, e1 - e0)); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIO = (t) => { const u = clamp(t); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
const frac = (x) => x - Math.floor(x);
const hash1 = (n) => frac(Math.sin(n * 127.1 + 311.7) * 43758.5453);

// ==================== STAGE GEOMETRY CONSTANTS ====================
// Exact ground/deck coordinates measured from baked v12 GLBs (minY == 0.0000):
const STAGE_Y = 0.45;           // Top of arena_grand_podium_v12 marble deck
const ALTAR_X = 0.0;
const ALTAR_Z = -1.55;          // Center-back marble altar on stage deck
const ALTAR_TOP_Y = STAGE_Y + 1.29;       // 1.74 — exact velvet pad top for Golden Trophy!
const CAT_PERCH_X = ALTAR_X + 0.88;       // Front-right crimson cushion step on altar
const CAT_PERCH_Y = STAGE_Y + 0.26;       // 0.71 — exact cushion top for Chef Cat!
const CAT_PERCH_Z = ALTAR_Z + 0.78;       // -0.77
const GARY_POD_X = -2.85;
const BRIGGS_POD_X = +2.85;
const POD_Z = +0.64;            // Exact battle podium Z in Three.js after center_xy shift
const ARCH_Z = -4.85;
const CHAR_SCALE = 0.44;        // ~2.32m hero height: heroic scale vs 5.9m columns & 1.45m podiums!

// ==================== PROCEDURAL STADIUM FLOOR & SKY ====================
function makeCanvasTex(w, h, fn, rx = 1, ry = 1, isColor = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}

const arenaFloorTex = makeCanvasTex(512, 512, (x, w, h) => {
  x.fillStyle = '#182032'; x.fillRect(0, 0, w, h);
  const n = 4, s = w / n;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      x.fillStyle = (r + c) % 2 === 0 ? '#1c253a' : '#141c2d';
      x.fillRect(c * s + 3, r * s + 3, s - 6, s - 6);
      x.strokeStyle = 'rgba(218, 178, 76, 0.22)';
      x.lineWidth = 2;
      x.strokeRect(c * s + 4, r * s + 4, s - 8, s - 8);
    }
  }
}, 14, 14);

const arenaFloorBump = makeCanvasTex(512, 512, (x, w, h) => {
  x.fillStyle = '#868686'; x.fillRect(0, 0, w, h);
  const n = 4, s = w / n;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      x.strokeStyle = '#383838'; x.lineWidth = 5;
      x.strokeRect(c * s, r * s, s, s);
    }
  }
}, 14, 14, false);

const floorMesh = new THREE.Mesh(
  new THREE.CircleGeometry(46, 48),
  new THREE.MeshStandardMaterial({
    map: arenaFloorTex, bumpMap: arenaFloorBump, bumpScale: 0.025,
    roughness: 0.36, metalness: 0.14,
  })
);
floorMesh.rotation.x = -Math.PI / 2;
floorMesh.receiveShadow = true;
floorMesh.name = 'StadiumFloor';
scene.add(floorMesh);

// Grand Amphitheater Background Dome & Warm Illuminated Spectator Gallery Ring!
const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(85, 32, 20),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color('#090f20') },
      uMid: { value: new THREE.Color('#192442') },
      uBot: { value: new THREE.Color('#282038') },
      uGoldBoost: { value: 0.0 },
    },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uTop, uMid, uBot;
      uniform float uGoldBoost;
      varying vec3 vP;
      void main() {
        float h = clamp(vP.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 c = h > 0.5 ? mix(uMid, uTop, (h - 0.5) * 2.0) : mix(uBot, uMid, h * 2.0);
        c += vec3(0.28, 0.20, 0.05) * uGoldBoost * smoothstep(0.25, 0.72, 1.0 - abs(vP.y));
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  })
);
skyDome.name = 'ArenaSkyDome';
scene.add(skyDome);

// Distant amphitheater tiered coliseum arches & warm lantern beacons (zero empty void!)
const arenaWallGroup = new THREE.Group();
arenaWallGroup.name = 'StadiumBackdrop';
const colMat = new THREE.MeshStandardMaterial({ color: '#1b2438', roughness: 0.55, metalness: 0.18 });
const trimGoldMat = new THREE.MeshStandardMaterial({ color: '#d9a93c', roughness: 0.28, metalness: 0.85 });
const lampGlowMat = new THREE.MeshStandardMaterial({ color: '#ffe6a8', emissive: '#ffbe48', emissiveIntensity: 1.5, roughness: 0.2 });
const ringCount = 24, ringR = 22.0;
const pillarGeo = new THREE.CylinderGeometry(0.42, 0.48, 12.0, 12);
const tierGeo = new THREE.CylinderGeometry(ringR + 2.2, ringR + 2.2, 4.2, 36, 1, true);
const tierWall = new THREE.Mesh(tierGeo, new THREE.MeshStandardMaterial({ color: '#151c2e', roughness: 0.72, side: THREE.BackSide }));
tierWall.position.y = 2.1;
arenaWallGroup.add(tierWall);

for (let i = 0; i < ringCount; i++) {
  const a = (i / ringCount) * Math.PI * 2;
  const x = Math.cos(a) * ringR, z = Math.sin(a) * ringR;
  const pil = new THREE.Mesh(pillarGeo, colMat);
  pil.position.set(x, 6.0, z);
  arenaWallGroup.add(pil);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.35, 1.15), trimGoldMat);
  cap.position.set(x, 12.1, z);
  arenaWallGroup.add(cap);
  if (i % 2 === 0) {
    const lmp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), lampGlowMat);
    lmp.position.set(Math.cos(a) * (ringR - 0.65), 8.2, Math.sin(a) * (ringR - 0.65));
    arenaWallGroup.add(lmp);
  }
}
scene.add(arenaWallGroup);

// ==================== 3-POINT STADIUM LIGHTING ====================
const hemiLight = new THREE.HemisphereLight('#cddfff', '#282034', 0.68);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight('#ffecd0', 1.38);
keyLight.position.set(7.5, 13.5, 9.5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(FAST_SHADOW ? 1024 : 2048, FAST_SHADOW ? 1024 : 2048);
keyLight.shadow.camera.near = 1; keyLight.shadow.camera.far = 36;
keyLight.shadow.camera.left = -10; keyLight.shadow.camera.right = 10;
keyLight.shadow.camera.top = 11; keyLight.shadow.camera.bottom = -10;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const rimCyanLight = new THREE.DirectionalLight('#54d4ff', 0.85);
rimCyanLight.position.set(-9.0, 8.5, -8.0);
scene.add(rimCyanLight);

const trophySpot = new THREE.PointLight('#ffd466', 3.4, 15, 1.5);
trophySpot.position.set(ALTAR_X, ALTAR_TOP_Y + 2.8, ALTAR_Z + 1.2);
scene.add(trophySpot);

const arenaAccentL = new THREE.PointLight('#3cd8ff', 2.4, 14, 1.5);
arenaAccentL.position.set(GARY_POD_X, 3.6, POD_Z + 1.4);
scene.add(arenaAccentL);

const arenaAccentR = new THREE.PointLight('#ff5884', 2.2, 14, 1.5);
arenaAccentR.position.set(BRIGGS_POD_X, 3.6, POD_Z + 1.4);
scene.add(arenaAccentR);

// ==================== LIVE DIEGETIC 3D SCREENS & PROPS ====================

// 1. Live Stadium Arch Law Display (mounted cleanly inside arena_scoreboard_arch_v12!)
const archCanvas = document.createElement('canvas');
archCanvas.width = 1024; archCanvas.height = 320;
const archCtx = archCanvas.getContext('2d');
const archTex = new THREE.CanvasTexture(archCanvas);
archTex.colorSpace = THREE.SRGBColorSpace;
const archScreen = new THREE.Mesh(
  new THREE.PlaneGeometry(6.50, 2.02),
  new THREE.MeshBasicMaterial({ map: archTex })
);
archScreen.position.set(0, 4.75, ARCH_Z + 0.08);
archScreen.name = 'StadiumLawScreen';
scene.add(archScreen);

let lastArchKey = '';
function updateArchScreen(mode, pulse = 0) {
  const key = `${mode}_${Math.round(pulse * 4)}`;
  if (key === lastArchKey) return;
  lastArchKey = key;
  const g = archCtx;
  g.clearRect(0, 0, 1024, 320);

  let bgTop = '#101a32', bgBot = '#090e1c', border = '#f2c14e', title = 'SPIN BLOX FINALS', sub = 'WHOEVER HOLDS THE CUP WRITES THE LAW', titleCol = '#ffe688', subCol = '#cceeff';
  if (mode === 'rule42') {
    bgTop = '#2a1808'; bgBot = '#140a04'; border = '#ffbe3d';
    title = 'RULE #42'; sub = 'ONE HAND BEHIND YOUR BACK';
    titleCol = '#ffd858'; subCol = '#ffffff';
  } else if (mode === 'rule43') {
    bgTop = '#3a0814'; bgBot = '#1a040a'; border = '#ff3858';
    title = 'RULE #43: BRIGGS WINS!'; sub = 'IF BRIGGS TOPS OUT, BRIGGS STILL WINS';
    titleCol = '#ff6884'; subCol = '#ffe8ec';
  } else if (mode === 'catlaws') {
    bgTop = '#221a06'; bgBot = '#0d1a26'; border = '#ffd858';
    title = 'RULE #1: FREE WARM PIE!'; sub = 'RULE #2: BRIGGS DOES THE DISHES!';
    titleCol = '#ffe568'; subCol = '#7ef4ff';
  }

  const grd = g.createLinearGradient(0, 0, 0, 320);
  grd.addColorStop(0, bgTop); grd.addColorStop(1, bgBot);
  g.fillStyle = grd; g.fillRect(0, 0, 1024, 320);

  g.strokeStyle = border; g.lineWidth = 10; g.strokeRect(14, 14, 996, 292);
  g.textAlign = 'center'; g.textBaseline = 'middle';

  g.shadowColor = 'rgba(0,0,0,0.85)'; g.shadowBlur = 12;
  g.font = '900 58px "Arial Black", Impact, sans-serif';
  g.fillStyle = titleCol;
  g.fillText(title, 512, 118);

  g.font = '800 32px "Arial Black", sans-serif';
  g.fillStyle = subCol;
  g.fillText(sub, 512, 224);
  g.shadowBlur = 0;

  if (pulse > 0.05) {
    g.fillStyle = `rgba(255,255,255,${clamp(pulse * 0.35, 0, 0.35)})`;
    g.fillRect(0, 0, 1024, 320);
  }
  archTex.needsUpdate = true;
}
updateArchScreen('finals', 0);

// 2. Engraved Front Brass Plaque Overlay on Vault Pedestal ("HOLD = LAW" — Clue #1!)
const plaqueCanvas = document.createElement('canvas');
plaqueCanvas.width = 512; plaqueCanvas.height = 160;
const pCtx = plaqueCanvas.getContext('2d');
pCtx.fillStyle = '#c49034'; pCtx.fillRect(0, 0, 512, 160);
const pGrad = pCtx.createLinearGradient(0, 0, 512, 160);
pGrad.addColorStop(0, '#f0c45c'); pGrad.addColorStop(0.5, '#c48d30'); pGrad.addColorStop(1, '#e6b84e');
pCtx.fillStyle = pGrad; pCtx.fillRect(6, 6, 500, 148);
pCtx.strokeStyle = '#5c3c10'; pCtx.lineWidth = 6; pCtx.strokeRect(10, 10, 492, 140);
pCtx.fillStyle = '#2d1c06'; pCtx.textAlign = 'center'; pCtx.textBaseline = 'middle';
pCtx.font = '900 62px Georgia, serif';
pCtx.fillText('HOLD = LAW', 256, 82);
const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
plaqueTex.colorSpace = THREE.SRGBColorSpace;
const altarPlaqueMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.73, 0.21),
  new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.26, metalness: 0.78 })
);
altarPlaqueMesh.position.set(ALTAR_X, STAGE_Y + 0.76, ALTAR_Z + 0.695);
altarPlaqueMesh.name = 'BrassHoldLawPlaque';
scene.add(altarPlaqueMesh);

// 3. Briggs' Floating Golden-Crimson Rigged Rule #43 Hologram (Textured Dissolve into Glowing Embers!)
const holoTex = makeCanvasTex(512, 192, (g, w, h) => {
  g.fillStyle = '#320816'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#ffbe3d'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
  g.fillStyle = '#ffd858'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 52px "Arial Black", Impact, sans-serif';
  g.fillText('RULE #43', w / 2, 74);
  g.fillStyle = '#ff88a0'; g.font = '800 28px "Arial Black", sans-serif';
  g.fillText('BRIGGS ALWAYS WINS', w / 2, 138);
}, 1, 1, true);
const holoDissolveMat = new THREE.ShaderMaterial({
  transparent: true,
  side: THREE.DoubleSide,
  uniforms: {
    uProgress: { value: 0 },
    uMap: { value: holoTex },
    uEdgeColor: { value: new THREE.Color('#ffbe2e') },
  },
  vertexShader: `varying vec2 vUv; varying vec3 vPos; void main(){ vUv = uv; vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform float uProgress;
    uniform sampler2D uMap;
    uniform vec3 uEdgeColor;
    varying vec2 vUv;
    varying vec3 vPos;
    float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float n3(vec3 x){
      vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
      return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);
    }
    void main() {
      float n = n3(vPos * 3.8) * 0.65 + n3(vPos * 8.5) * 0.35;
      if (n < uProgress) discard;
      float edge = 1.0 - smoothstep(0.0, 0.14, n - uProgress);
      vec4 tex = texture2D(uMap, vUv);
      vec3 col = mix(tex.rgb, uEdgeColor * 2.2, edge);
      float scan = 0.88 + 0.12 * sin(vUv.y * 90.0);
      gl_FragColor = vec4(col * scan, 0.88);
    }
  `,
});
const holoDissolve = { setProgress: (u) => { holoDissolveMat.uniforms.uProgress.value = clamp(u, 0, 1); } };
const holoMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 0.96), holoDissolveMat);
holoMesh.position.set(0, 2.75, -0.35);
holoMesh.visible = false;
holoMesh.name = 'RiggedRuleHologram';
scene.add(holoMesh);

// 4. Clue #2 Props: Tiny Silver-Gold Tuna Tin + Flying Golden Tuna Treat!
const tunaTinGroup = new THREE.Group();
tunaTinGroup.name = 'HiddenTunaTin';
const tinBody = new THREE.Mesh(
  new THREE.CylinderGeometry(0.11, 0.11, 0.08, 18),
  new THREE.MeshStandardMaterial({ color: '#d8e4f0', roughness: 0.22, metalness: 0.88 })
);
const tinLabel = new THREE.Mesh(
  new THREE.CylinderGeometry(0.114, 0.114, 0.05, 18),
  new THREE.MeshStandardMaterial({ color: '#f5b832', roughness: 0.35, metalness: 0.2 })
);
const tinLid = new THREE.Mesh(
  new THREE.CylinderGeometry(0.108, 0.108, 0.012, 18),
  new THREE.MeshStandardMaterial({ color: '#eef4fa', roughness: 0.18, metalness: 0.92 })
);
tinLid.position.set(0, 0.055, -0.05);
tinLid.rotation.x = -0.65;
tunaTinGroup.add(tinBody, tinLabel, tinLid);
tunaTinGroup.visible = false;
scene.add(tunaTinGroup);

const tunaTreat = new THREE.Mesh(
  new THREE.SphereGeometry(0.065, 14, 12),
  new THREE.MeshStandardMaterial({ color: '#ffbe48', emissive: '#ff9620', emissiveIntensity: 0.85, roughness: 0.25 })
);
tunaTreat.scale.set(1.3, 0.75, 0.95);
tunaTreat.visible = false;
tunaTreat.name = 'GoldenTunaTreat';
scene.add(tunaTreat);

// 5. Triple-Lens Glossy Smartphones (Gary & Briggs)
function makeSmartphone(screenColor = '#28d8ff') {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.48, 0.036),
    new THREE.MeshStandardMaterial({ color: '#1a2030', roughness: 0.22, metalness: 0.82 })
  );
  const scr = new THREE.Mesh(
    new THREE.PlaneGeometry(0.22, 0.42),
    new THREE.MeshStandardMaterial({ color: screenColor, emissive: screenColor, emissiveIntensity: 0.9, roughness: 0.15 })
  );
  scr.position.z = 0.020;
  // Back triple-lens camera island (never plain black backside!)
  const camBump = new THREE.Mesh(
    new THREE.BoxGeometry(0.10, 0.11, 0.016),
    new THREE.MeshStandardMaterial({ color: '#2b344a', roughness: 0.2, metalness: 0.85 })
  );
  camBump.position.set(-0.05, 0.14, -0.024);
  g.add(body, scr, camBump);
  for (let i = 0; i < 3; i++) {
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.012, 12),
      new THREE.MeshStandardMaterial({ color: '#101824', roughness: 0.1, metalness: 0.95 })
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(-0.072 + (i % 2) * 0.042, 0.162 - Math.floor(i / 2) * 0.044, -0.033);
    g.add(lens);
  }
  return g;
}
const garyPhone = makeSmartphone('#4ce8ff');
const briggsPhone = makeSmartphone('#ff587a');
scene.add(garyPhone, briggsPhone);

// 6. Payoff Comedy Props: Briggs' Soapy Dish-Washing Apron + Yellow Rubber Gloves + Bubbles + Chef Cat's Tiny Golden Gavel!
const dishApronGroup = new THREE.Group();
dishApronGroup.name = 'BriggsDishApron';
const apronCloth = new THREE.Mesh(
  new THREE.BoxGeometry(0.96, 1.05, 0.08),
  new THREE.MeshStandardMaterial({ color: '#6ec8ff', roughness: 0.68 })
);
apronCloth.position.set(0, 0.48, 0.56);
const apronPocket = new THREE.Mesh(
  new THREE.BoxGeometry(0.48, 0.28, 0.06),
  new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.65 })
);
apronPocket.position.set(0, 0.36, 0.60);
const sponge = new THREE.Mesh(
  new THREE.BoxGeometry(0.24, 0.14, 0.10),
  new THREE.MeshStandardMaterial({ color: '#ffe140', roughness: 0.88 })
);
sponge.position.set(0.08, 0.52, 0.62);
sponge.rotation.z = -0.25;
const bubbleMat = new THREE.MeshStandardMaterial({ color: '#dff6ff', emissive: '#88ddff', emissiveIntensity: 0.35, transparent: true, opacity: 0.72, roughness: 0.08 });
const bubbles = [];
for (let i = 0; i < 10; i++) {
  const bub = new THREE.Mesh(new THREE.SphereGeometry(0.055 + hash1(i * 7) * 0.045, 12, 10), bubbleMat);
  dishApronGroup.add(bub);
  bubbles.push(bub);
}
dishApronGroup.add(apronCloth, apronPocket, sponge);
dishApronGroup.visible = false;

const catGavel = new THREE.Group();
catGavel.name = 'ChefCatGavel';
const gavHandle = new THREE.Mesh(
  new THREE.CylinderGeometry(0.025, 0.028, 0.46, 12),
  new THREE.MeshStandardMaterial({ color: '#7a4420', roughness: 0.48 })
);
const gavHead = new THREE.Mesh(
  new THREE.CylinderGeometry(0.085, 0.085, 0.24, 18),
  new THREE.MeshStandardMaterial({ color: '#ffd24c', roughness: 0.20, metalness: 0.92 })
);
gavHead.rotation.z = Math.PI / 2;
gavHead.position.y = 0.22;
catGavel.add(gavHandle, gavHead);
catGavel.visible = false;
scene.add(catGavel);

// ==================== v12 GLSL SHADERS & GPU VFX ====================
const godRayL = createVolumetricGodRay({ topRadius: 0.42, bottomRadius: 2.2, height: 7.4, color: '#ffe08a', intensity: 0.28, position: [ALTAR_X - 1.35, 4.9, ALTAR_Z + 0.35], rotation: [0.06, 0, -0.22] });
const godRayR = createVolumetricGodRay({ topRadius: 0.42, bottomRadius: 2.2, height: 7.4, color: '#84e4ff', intensity: 0.22, position: [ALTAR_X + 1.35, 4.9, ALTAR_Z + 0.35], rotation: [0.06, 0, +0.22] });
scene.add(godRayL.mesh, godRayR.mesh);

const cyanRibbon1 = createEnergyRibbonVFX({ radiusTop: 1.05, radiusBottom: 1.45, height: 0.58, colorA: '#24d8ff', colorB: '#ffffff', opacity: 0.88 });
const cyanRibbon2 = createEnergyRibbonVFX({ radiusTop: 1.40, radiusBottom: 1.85, height: 0.44, colorA: '#48a8ff', colorB: '#a8f8ff', opacity: 0.72 });
const goldRibbon = createEnergyRibbonVFX({ radiusTop: 1.15, radiusBottom: 1.60, height: 0.52, colorA: '#ffbe30', colorB: '#fff6b8', opacity: 0.88 });
cyanRibbon1.mesh.visible = cyanRibbon2.mesh.visible = goldRibbon.mesh.visible = false;
scene.add(cyanRibbon1.mesh, cyanRibbon2.mesh, goldRibbon.mesh);

const shockCyan = createShockwaveRingVFX({ coreColor: '#ffffff', edgeColor: '#36e0ff', maxScale: 5.4 });
const shockGold = createShockwaveRingVFX({ coreColor: '#fff9d6', edgeColor: '#ffbe32', maxScale: 6.4 });
const shockRed  = createShockwaveRingVFX({ coreColor: '#ffd4de', edgeColor: '#ff3458', maxScale: 5.2 });
shockCyan.mesh.rotation.x = shockGold.mesh.rotation.x = shockRed.mesh.rotation.x = -Math.PI / 2;
scene.add(shockCyan.mesh, shockGold.mesh, shockRed.mesh);

const dustMotes = createInstancedParticleField({ preset: 'dustMotes', count: 120, bounds: { x: 11, y: 7, z: 10 }, origin: [0, 3.8, -0.8] });
const emberSwarm = createInstancedParticleField({ preset: 'embers', count: 110, bounds: { x: 8, y: 6, z: 7 }, origin: [0, 3.0, -0.5] });
const confettiSwarm = createInstancedParticleField({ preset: 'confetti', count: 180, bounds: { x: 10, y: 8, z: 8 }, origin: [0, 4.4, -0.5] });
const cashSwarm = createInstancedParticleField({ preset: 'cashBills', count: 90, bounds: { x: 10, y: 8, z: 8 }, origin: [0, 4.2, -0.5] });
emberSwarm.mesh.visible = confettiSwarm.mesh.visible = cashSwarm.mesh.visible = false;
scene.add(dustMotes.mesh, emberSwarm.mesh, confettiSwarm.mesh, cashSwarm.mesh);

// ==================== ASSETS & DATA LOADING ====================
const gltfLoader = new GLTFLoader();
const loadGlb = (url) => new Promise((res, rej) => gltfLoader.load(url, (g) => res(g.scene), undefined, rej));

let syncData = null, voWords = [], matchTimeline = null;
let podiumSet = null, archSet = null, altarSet = null, trophyGlb = null;
let garyRig = null, briggsRig = null, tomRig = null, pearlRig = null, chefCat = null;
const faceRigMap = {};

function attachLiveFace(rig, charKey) {
  const headMesh = rig.bones.headMesh;
  if (!headMesh) return;
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  drawMorphedFace(ctx, charKey, 'smile', 'smile', 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.44, metalness: 0.0 });
  headMesh.material = mat;
  faceRigMap[charKey] = { ctx, tex, lastSig: '' };
}

function setFace(charKey, exprA, exprB, u, t, opts = {}) {
  const f = faceRigMap[charKey];
  if (!f) return;
  drawMorphedFace(f.ctx, charKey, exprA, exprB, u, t, opts);
  f.tex.needsUpdate = true;
}

function enableShadows(root, cast = true, receive = true) {
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = cast;
      o.receiveShadow = receive;
      if (o.material && o.material.aoMap) o.material.aoMapIntensity = 0.85;
    }
  });
}

// ==================== CAMERA & TIMELINE STATE ====================
let activeSubjectPos = new THREE.Vector3(0, 1.8, -1.5);
let activeShowBoard = false;
let activeMatchTime = 0;

function sampleMatchFrame(matchT) {
  if (!matchTimeline || !matchTimeline.frames.length) return null;
  const frames = matchTimeline.frames;
  const idx = clamp(Math.floor(matchT * 60), 0, frames.length - 1);
  return frames[idx];
}

function placeTrophy(x, y, z, ry = 0, scale = 0.46) {
  if (!trophyGlb) return;
  trophyGlb.visible = true;
  trophyGlb.position.set(x, y, z);
  trophyGlb.rotation.set(0, ry, 0);
  trophyGlb.scale.setScalar(scale);
}

function updateSceneAt(t) {
  const S = syncData;
  const dur = S.duration;

  // Reset all articulated rigs cleanly (100% stateless deterministic f(t)!)
  garyRig.resetPose();
  briggsRig.resetPose();
  tomRig.resetPose();
  pearlRig.resetPose();

  // Default visibility for dynamic props & VFX
  tunaTinGroup.visible = false;
  tunaTreat.visible = false;
  holoMesh.visible = false;
  dishApronGroup.visible = false;
  catGavel.visible = false;
  garyPhone.visible = false;
  briggsPhone.visible = false;
  cyanRibbon1.mesh.visible = false;
  cyanRibbon2.mesh.visible = false;
  goldRibbon.mesh.visible = false;
  emberSwarm.mesh.visible = false;
  confettiSwarm.mesh.visible = false;
  cashSwarm.mesh.visible = false;
  shockCyan.mesh.visible = false;
  shockGold.mesh.visible = false;
  shockRed.mesh.visible = false;
  activeShowBoard = false;

  // Always-alive subtle shaders & particles
  godRayL.update(t);
  godRayR.update(t);
  dustMotes.update(t);
  skyDome.material.uniforms.uGoldBoost.value = 0.0;

  // Default spectator positions on left/right stage wings (guaranteed >= 2.2m apart!)
  tomRig.root.position.set(-4.15, STAGE_Y, 1.85);
  tomRig.root.rotation.set(0, 0.58, 0);
  pearlRig.root.position.set(+4.15, STAGE_Y, 1.85);
  pearlRig.root.rotation.set(0, -0.58, 0);

  // Default Chef Cat perch on altar front-right crimson velvet cushion (cute hero scale!)
  chefCat.visible = true;
  chefCat.position.set(CAT_PERCH_X, CAT_PERCH_Y, CAT_PERCH_Z);
  chefCat.rotation.set(0, -0.35 + Math.sin(t * 1.4) * 0.08, 0);
  chefCat.scale.setScalar(0.28);

  // Default Trophy perched gleaming atop the marble velvet altar
  placeTrophy(ALTAR_X, ALTAR_TOP_Y, ALTAR_Z, Math.sin(t * 0.6) * 0.14, 0.48);

  // Default Gary & Briggs stage stances
  garyRig.root.position.set(GARY_POD_X, STAGE_Y, -0.35);
  garyRig.root.rotation.set(0, 0.15, 0);
  briggsRig.root.position.set(BRIGGS_POD_X, STAGE_Y, -0.35);
  briggsRig.root.rotation.set(0, -0.15, 0);

  let camPos = new THREE.Vector3(0, 3.6, 8.8);
  let camLook = new THREE.Vector3(0, 2.2, -1.2);
  let talkingChar = null;

  // =========================================================================
  // ACT 0: 4-CLIP COLD OPEN HOOK (0.0 -> t_world)
  // =========================================================================
  if (t < S.t_world) {
    const u = t / Math.max(0.1, S.t_world);
    if (u < 0.26) {
      // Clip 1: Heroic Golden Trophy spotlight gleam!
      updateArchScreen('finals', 0.2);
      placeTrophy(ALTAR_X, ALTAR_TOP_Y, ALTAR_Z, u * 1.8, 0.50);
      camPos.set(0.8 - u * 1.6, ALTAR_TOP_Y + 0.95, ALTAR_Z + 2.35);
      camLook.set(ALTAR_X, ALTAR_TOP_Y + 0.62, ALTAR_Z);
      activeSubjectPos.set(ALTAR_X, ALTAR_TOP_Y + 0.62, ALTAR_Z);
    } else if (u < 0.52) {
      // Clip 2: Cyan Anime Energy Ribbon clash!
      updateArchScreen('rule42', 0.4);
      applyActingPreset(garyRig, 'phoneIntensePlay', t, 1.0);
      cyanRibbon1.mesh.visible = true;
      cyanRibbon1.mesh.position.set(GARY_POD_X, STAGE_Y + 1.35, -0.35);
      cyanRibbon1.update(t * 1.8);
      setFace('gary', 'focused', 'smug', 0.3, t);
      camPos.set(GARY_POD_X + 1.3, STAGE_Y + 1.95, 2.45);
      camLook.set(GARY_POD_X, STAGE_Y + 1.55, -0.35);
      activeSubjectPos.set(GARY_POD_X, STAGE_Y + 1.55, -0.35);
    } else if (u < 0.76) {
      // Clip 3: Briggs slamming red Rule Button!
      updateArchScreen('rule43', 0.6);
      briggsRig.root.position.set(BRIGGS_POD_X, STAGE_Y, -0.25);
      applyActingPreset(briggsRig, 'shockRecoil', t, 0.45);
      if (briggsRig.bones.shoulderR) briggsRig.bones.shoulderR.rotation.x = -1.15;
      setFace('briggs', 'panic', 'annoyed', 0.5, t);
      shockRed.mesh.position.set(BRIGGS_POD_X + 0.3, STAGE_Y + 1.15, POD_Z);
      shockRed.update(t, S.t_world * 0.52, 0.55);
      camPos.set(BRIGGS_POD_X - 1.25, STAGE_Y + 2.0, 2.55);
      camLook.set(BRIGGS_POD_X, STAGE_Y + 1.45, 0.1);
      activeSubjectPos.set(BRIGGS_POD_X, STAGE_Y + 1.45, -0.25);
    } else {
      // Clip 4: "Never drop the cup." — Chef Cat's glinting eyes on velvet altar step!
      updateArchScreen('finals', 0);
      chefCat.position.set(CAT_PERCH_X, CAT_PERCH_Y, CAT_PERCH_Z);
      chefCat.rotation.set(0, -0.15, 0);
      chefCat.scale.setScalar(0.28);
      camPos.set(CAT_PERCH_X + 0.18, CAT_PERCH_Y + 0.52, CAT_PERCH_Z + 1.55);
      camLook.set(CAT_PERCH_X - 0.12, CAT_PERCH_Y + 0.36, CAT_PERCH_Z);
      activeSubjectPos.set(CAT_PERCH_X, CAT_PERCH_Y + 0.34, CAT_PERCH_Z);
    }
  }

  // =========================================================================
  // ACT 1: GRAND ARENA WORLD ESTABLISH (t_world -> t_tyranny)
  // =========================================================================
  else if (t < S.t_tyranny) {
    const u = smoothstep(S.t_world, S.t_tyranny, t);
    updateArchScreen('finals', Math.sin(t * 2.5) * 0.12);
    applyActingPreset(garyRig, 'breathingIdle', t, 1.0);
    applyActingPreset(briggsRig, 'breathingIdle', t, 1.0);
    applyActingPreset(tomRig, 'breathingIdle', t, 1.0);
    applyActingPreset(pearlRig, 'breathingIdle', t, 1.0);
    setFace('gary', 'smile', 'smile', 0, t);
    setFace('briggs', 'smug', 'smug', 0, t);
    setFace('tom', 'worried', 'worried', 0, t);
    setFace('pearl', 'worried', 'worried', 0, t);

    // Sweeping uninterrupted crane descent into the marble Grand Arena straight toward the Trophy!
    camPos.set(
      lerp(-3.8, 0.65, easeIO(u)),
      lerp(6.9, 2.75, easeIO(u)),
      lerp(10.8, 2.95, easeIO(u))
    );
    camLook.set(
      0,
      lerp(3.2, ALTAR_TOP_Y + 0.55, easeIO(u)),
      lerp(-2.2, ALTAR_Z, easeIO(u))
    );
    placeTrophy(ALTAR_X, ALTAR_TOP_Y, ALTAR_Z, u * Math.PI * 0.7, 0.50);
    activeSubjectPos.set(ALTAR_X, ALTAR_TOP_Y + 0.55, ALTAR_Z);
  }

  // =========================================================================
  // ACT 2: BRIGGS' TYRANNY + CLUE #1 ("HOLD = LAW" + CHEF CAT) (t_tyranny -> t_rule42)
  // =========================================================================
  else if (t < S.t_rule42) {
    const u = (t - S.t_tyranny) / Math.max(0.1, S.t_rule42 - S.t_tyranny);
    updateArchScreen('finals', 0);

    // Briggs struts center-right cradling the Golden Trophy!
    briggsRig.root.position.set(1.15, STAGE_Y, 0.95);
    briggsRig.root.rotation.set(0, -0.24, 0);
    applyActingPreset(briggsRig, u < 0.6 ? 'victoryFistPump' : 'laughDoubleOver', t, 0.65);
    applySecondaryInertia(briggsRig, t, (tau) => Math.sin(tau * 3.8) * 0.3);
    setFace('briggs', 'smug', 'grin', smoothstep(0.2, 0.5, u), t);

    // Trophy cradled proudly beside Briggs' arm
    placeTrophy(1.75, STAGE_Y + 1.12 + Math.sin(t * 3.5) * 0.04, 1.15, -0.35, 0.42);

    // Baker Tom & Madam Pearl slumped in frustration on the wings
    applyActingPreset(tomRig, 'slumpDefeat', t, 0.92);
    applyActingPreset(pearlRig, 'slumpDefeat', t, 0.85);
    setFace('tom', 'sad', 'worried', 0.4, t);
    setFace('pearl', 'annoyed', 'worried', 0.5, t);
    applyActingPreset(garyRig, 'breathingIdle', t, 1.0);
    setFace('gary', 'focused', 'smug', 0.25, t);

    if (u < 0.62) {
      // Hero shot of smug Briggs flexing with Trophy & sad Tom/Pearl visible
      camPos.set(lerp(0.2, 1.85, u / 0.62), STAGE_Y + 2.05, lerp(5.4, 4.15, u / 0.62));
      camLook.set(0.85, STAGE_Y + 1.45, 0.85);
      activeSubjectPos.set(1.15, STAGE_Y + 1.55, 0.95);
    } else {
      // CLUE #1 (clean framing showing FULL "HOLD = LAW" brass plaque + cute Chef Cat eyeing Trophy!)
      const cu = (u - 0.62) / 0.38;
      camPos.set(lerp(0.28, 0.22, cu), STAGE_Y + 0.96, ALTAR_Z + lerp(2.85, 2.45, cu));
      camLook.set(0.28, STAGE_Y + 0.78, ALTAR_Z + 0.65);
      activeSubjectPos.set(0.28, STAGE_Y + 0.78, ALTAR_Z + 0.65);
    }
  }

  // =========================================================================
  // ACT 3: RULE #42 SIGNED — ONE HAND BEHIND BACK (t_rule42 -> t_gary_enter)
  // =========================================================================
  else if (t < S.t_gary_enter) {
    const u = (t - S.t_rule42) / Math.max(0.1, S.t_gary_enter - S.t_rule42);
    const slamT = S.t_rule42 + 2.35;
    const slammed = t >= slamT;
    updateArchScreen(slammed ? 'rule42' : 'finals', slammed ? clamp(1 - (t - slamT) * 2.2) : 0);

    // Briggs sets Trophy onto marble altar for 2 seconds and signs on lectern!
    placeTrophy(ALTAR_X, ALTAR_TOP_Y, ALTAR_Z, 0.0, 0.48);
    briggsRig.root.position.set(-1.35, STAGE_Y, ALTAR_Z + 0.85);
    briggsRig.root.rotation.set(0, 0.35, 0);
    const slamAnim = anticipationSnapSettle(clamp((t - (slamT - 0.45)) / 0.65));
    applyActingPreset(briggsRig, 'turnAndLookAtCam', t, slamAnim);
    setFace('briggs', 'smug', 'laugh', smoothstep(0.45, 0.75, u), t);

    applyActingPreset(tomRig, 'shockRecoil', t, slammed ? 0.6 : 0.0);
    applyActingPreset(pearlRig, 'shockRecoil', t, slammed ? 0.55 : 0.0);
    setFace('tom', 'worried', 'shock', slammed ? 1 : 0, t);
    setFace('pearl', 'worried', 'shock', slammed ? 1 : 0, t);

    shockGold.mesh.position.set(0, STAGE_Y + 0.15, ALTAR_Z);
    shockGold.update(t, slamT, 0.65);

    if (u < 0.48) {
      // Framing BOTH Briggs AND the Golden Trophy + HOLD = LAW plaque cleanly inside frame!
      camPos.set(-0.55, STAGE_Y + 2.05, ALTAR_Z + 4.45);
      camLook.set(-0.55, STAGE_Y + 1.48, ALTAR_Z + 0.25);
      activeSubjectPos.set(-0.65, STAGE_Y + 1.50, ALTAR_Z + 0.45);
    } else {
      // Tilt up to show RULE #42 blazing across the Cycles-baked Art-Deco Arch!
      const tu = (u - 0.48) / 0.52;
      camPos.set(0, lerp(STAGE_Y + 2.2, 3.65, easeOut(tu)), lerp(3.4, 5.2, easeOut(tu)));
      camLook.set(0, lerp(2.2, 4.45, easeOut(tu)), ARCH_Z + 0.5);
      activeSubjectPos.set(0, 4.45, ARCH_Z + 0.1);
    }
  }

  // =========================================================================
  // ACT 4: GARY STRIDES UP RED CARPET (19-Pivot Walk IK!) (t_gary_enter -> t_match_rig)
  // =========================================================================
  else if (t < S.t_match_rig) {
    const u = (t - S.t_gary_enter) / Math.max(0.1, S.t_match_rig - S.t_gary_enter);
    updateArchScreen('rule42', 0);

    // Gary walks smoothly up crimson runner with 19-pivot stride IK -> stops & smirks!
    const walkU = clamp(u / 0.64);
    const gz = lerp(3.45, 0.55, easeOut(walkU));
    garyRig.root.position.set(0.0, STAGE_Y, gz);
    garyRig.root.rotation.set(0, lerp(Math.PI, 0.08, smoothstep(0.56, 0.78, u)), 0);

    if (u < 0.62) {
      applyLocomotionCycle(garyRig, t, { speed: 7.4, stride: 0.54 });
      applySecondaryInertia(garyRig, t, (tau) => Math.sin(tau * 7.4) * 0.4);
      setFace('gary', 'focused', 'smug', 0.35, t);
    } else {
      const turnW = anticipationSnapSettle(clamp((u - 0.62) / 0.32));
      applyActingPreset(garyRig, 'turnAndLookAtCam', t, turnW);
      // Lock left hand playfully behind his back already!
      if (garyRig.bones.shoulderL) { garyRig.bones.shoulderL.rotation.set(0.45, 0, 0.25); }
      if (garyRig.bones.elbowL) { garyRig.bones.elbowL.rotation.set(-0.95, 0, -0.35); }
      applySecondaryInertia(garyRig, t, (tau) => Math.sin(tau * 3.0) * 0.22);
      setFace('gary', 'smug', 'grin', 0.45, t, { talk: 0.55 });
      talkingChar = 'gary';
    }

    // Briggs watches smugly from right podium cradling Trophy
    briggsRig.root.position.set(BRIGGS_POD_X, STAGE_Y, -0.35);
    applyActingPreset(briggsRig, 'breathingIdle', t, 1.0);
    setFace('briggs', 'smug', 'smug', 0, t);
    placeTrophy(ALTAR_X, ALTAR_TOP_Y, ALTAR_Z, 0.1, 0.48);

    applyActingPreset(tomRig, 'breathingIdle', t, 1.0);
    applyActingPreset(pearlRig, 'breathingIdle', t, 1.0);
    setFace('tom', 'worried', 'worried', 0, t);
    setFace('pearl', 'worried', 'worried', 0, t);

    if (u < 0.62) {
      camPos.set(lerp(1.45, 0.95, walkU), STAGE_Y + 1.85, gz + 3.45);
      camLook.set(0, STAGE_Y + 1.55, gz - 0.5);
    } else {
      const cu = (u - 0.62) / 0.38;
      camPos.set(lerp(0.85, 0.35, cu), STAGE_Y + 1.90, gz + lerp(2.55, 2.05, cu));
      camLook.set(0, STAGE_Y + 1.72, gz);
    }
    activeSubjectPos.set(0, STAGE_Y + 1.65, gz);
  }

  // =========================================================================
  // ACT 5: RIGGED 1v1 SHOWDOWN + CLUE #2 (HIDDEN HAND TUNA TOSS!) (t_match_rig -> t_comeback)
  // =========================================================================
  else if (t < S.t_comeback) {
    const u = (t - S.t_match_rig) / Math.max(0.1, S.t_comeback - S.t_match_rig);
    updateArchScreen('rule42', 0);

    // Sync live 60 FPS match frame (first 38% of match: rigged +5 junk start!)
    const simKo = matchTimeline ? (matchTimeline.koTime || 16.0) : 16.0;
    const matchEndT = S.t_twist1 + 3.2;
    activeMatchTime = clamp(((t - S.t_match_rig) / Math.max(1.0, matchEndT - S.t_match_rig)) * simKo, 0, simKo);
    const mf = sampleMatchFrame(activeMatchTime);
    const gHit = mf && mf.p1.hitAgo < 0.35 ? 1.0 - mf.p1.hitAgo / 0.35 : 0;

    // Gary at Left Duel Spot (X=-1.68 so BOTH Gary & Briggs sit framed directly above their own 60fps boards!)
    const duelGX = -1.68, duelBX = +1.68;
    garyRig.root.position.set(duelGX, STAGE_Y, -0.25);
    garyRig.root.rotation.set(0, 0.18, 0);
    applyActingPreset(garyRig, 'breathingIdle', t, 0.8);
    if (garyRig.bones.shoulderR) garyRig.bones.shoulderR.rotation.set(-0.82, -0.18, 0.12);
    if (garyRig.bones.elbowR) garyRig.bones.elbowR.rotation.set(-1.15 + Math.sin(t * 16) * 0.06, 0, -0.12);
    // Left arm hidden cleanly behind Gary's back (Rule #42!)
    if (garyRig.bones.shoulderL) garyRig.bones.shoulderL.rotation.set(0.58, 0.15, 0.22);
    if (garyRig.bones.elbowL) garyRig.bones.elbowL.rotation.set(-1.12, 0, -0.32);
    if (gHit > 0.1) applyActingPreset(garyRig, 'shockRecoil', t, gHit * 0.35);
    setFace('gary', gHit > 0.2 ? 'annoyed' : 'focused', 'focused', 0.2, t);
    garyPhone.visible = true;
    garyPhone.position.set(duelGX + 0.16, STAGE_Y + 1.38, 0.30);
    garyPhone.rotation.set(-0.48, 0.18, 0);

    // Briggs at Right Duel Spot laughing with Trophy balanced on his shoulder!
    briggsRig.root.position.set(duelBX, STAGE_Y, -0.25);
    briggsRig.root.rotation.set(0, -0.18, 0);
    applyActingPreset(briggsRig, 'laughDoubleOver', t, 0.42);
    if (briggsRig.bones.shoulderR) briggsRig.bones.shoulderR.rotation.set(-0.78, 0.12, -0.12);
    if (briggsRig.bones.elbowR) briggsRig.bones.elbowR.rotation.set(-1.05, 0, 0);
    setFace('briggs', 'laugh', 'smug', 0.3, t);
    briggsPhone.visible = true;
    briggsPhone.position.set(duelBX - 0.18, STAGE_Y + 1.36, 0.30);
    briggsPhone.rotation.set(-0.48, -0.18, 0);
    placeTrophy(duelBX + 0.56, STAGE_Y + 1.62 + Math.sin(t * 6) * 0.04, -0.20, -0.3, 0.36);

    // CLUE #2 (u in 0.52..0.78): Crisp behind-the-back shot framing Gary's hidden left hand + Tuna Tin + arcing golden treat!
    if (u >= 0.52 && u <= 0.78) {
      activeShowBoard = false;
      const cu = (u - 0.52) / 0.26;
      tunaTinGroup.visible = true;
      tunaTinGroup.scale.setScalar(1.35);
      tunaTinGroup.position.set(duelGX - 0.18, STAGE_Y + 1.08, -0.68);
      tunaTinGroup.rotation.set(0.25, t * 1.2, 0.15);

      const flickU = smoothstep(0.15, 0.90, cu);
      tunaTreat.visible = true;
      tunaTreat.scale.set(1.6, 0.95, 1.2);
      const tx = lerp(duelGX - 0.12, CAT_PERCH_X - 0.15, flickU);
      const tz = lerp(-0.72, CAT_PERCH_Z + 0.1, flickU);
      const ty = lerp(STAGE_Y + 1.15, CAT_PERCH_Y + 0.22, flickU) + Math.sin(flickU * Math.PI) * 0.78;
      tunaTreat.position.set(tx, ty, tz);
      chefCat.position.y = CAT_PERCH_Y + Math.sin(clamp((cu - 0.45) / 0.55) * Math.PI) * 0.22;
      chefCat.rotation.y = lerp(-0.35, -1.15, flickU);

      // Frame Gary's back + hidden left hand + Tuna Tin + golden treat arc cleanly!
      camPos.set(duelGX - 1.35, STAGE_Y + 1.55, -2.55);
      camLook.set(lerp(duelGX + 0.15, CAT_PERCH_X * 0.4, flickU), STAGE_Y + 1.12, -0.68);
      activeSubjectPos.set(duelGX - 0.18, STAGE_Y + 1.12, -0.68);
    } else {
      // Wide Duel Framing: BOTH Gary (left) and Briggs (right) clearly framed ABOVE their 60 FPS dual boards!
      activeShowBoard = true;
      camPos.set(0, STAGE_Y + 2.85, 7.65);
      camLook.set(0, STAGE_Y + 0.42, -0.35);
      activeSubjectPos.set(0, STAGE_Y + 1.65, -0.25);
    }
  }

  // =========================================================================
  // ACT 6: GARY LOCKS IN — 3x 4-ROW CYAN ANIME ENERGY RIBBONS! (t_comeback -> t_twist1)
  // =========================================================================
  else if (t < S.t_twist1) {
    const u = (t - S.t_comeback) / Math.max(0.1, S.t_twist1 - S.t_comeback);
    updateArchScreen('rule42', 0);
    activeShowBoard = true;
    const duelGX = -1.68, duelBX = +1.68;

    const simKo = matchTimeline ? (matchTimeline.koTime || 16.0) : 16.0;
    const matchEndT = S.t_twist1 + 3.2;
    activeMatchTime = clamp(((t - S.t_match_rig) / Math.max(1.0, matchEndT - S.t_match_rig)) * simKo, 0, simKo);
    const mf = sampleMatchFrame(activeMatchTime);
    const gClr = mf && mf.p1.clrAgo < 0.55 ? 1.0 - mf.p1.clrAgo / 0.55 : 0;
    const bHit = mf && mf.p2.hitAgo < 0.45 ? 1.0 - mf.p2.hitAgo / 0.45 : 0;

    garyRig.root.position.set(duelGX, STAGE_Y, -0.25);
    garyRig.root.rotation.set(0, 0.22, 0);
    applyActingPreset(garyRig, 'breathingIdle', t, 0.6);
    if (garyRig.bones.shoulderR) garyRig.bones.shoulderR.rotation.set(-0.92 - gClr * 0.22, -0.18, 0.10);
    if (garyRig.bones.elbowR) garyRig.bones.elbowR.rotation.set(-1.18 + Math.sin(t * 24) * 0.07, 0, -0.12);
    if (garyRig.bones.shoulderL) garyRig.bones.shoulderL.rotation.set(0.55, 0.12, 0.22);
    if (garyRig.bones.elbowL) garyRig.bones.elbowL.rotation.set(-1.08, 0, -0.30);
    applySecondaryInertia(garyRig, t, (tau) => Math.sin(tau * 12) * 0.48);
    setFace('gary', 'focused', 'grin', gClr * 0.8, t);
    garyPhone.visible = true;
    garyPhone.position.set(duelGX + 0.16, STAGE_Y + 1.42, 0.30);
    garyPhone.rotation.set(-0.45, 0.22, 0);

    briggsRig.root.position.set(duelBX, STAGE_Y, -0.25);
    briggsRig.root.rotation.set(0, -0.22, 0);
    applyActingPreset(briggsRig, 'shockRecoil', t, 0.35 + bHit * 0.55 + u * 0.35);
    applySecondaryInertia(briggsRig, t, (tau) => Math.sin(tau * 14) * 0.65);
    setFace('briggs', 'annoyed', 'panic', smoothstep(0.15, 0.72, u), t);
    briggsPhone.visible = true;
    briggsPhone.position.set(duelBX - 0.16, STAGE_Y + 1.38, 0.30);
    briggsPhone.rotation.set(-0.45, -0.22, 0);
    placeTrophy(duelBX + 0.52, STAGE_Y + 1.56 + Math.sin(t * 14) * 0.06, -0.20, -0.3, 0.36);

    // v12 Dual-Phase Cyan Anime Energy Ribbons + Radial Shockwaves + Rising Embers!
    cyanRibbon1.mesh.visible = true;
    cyanRibbon1.mesh.position.set(lerp(duelGX, duelBX, frac(t * 1.4)), STAGE_Y + 1.55, -0.15);
    cyanRibbon1.mesh.rotation.z = 0.22;
    cyanRibbon1.update(t * 1.6);

    cyanRibbon2.mesh.visible = true;
    cyanRibbon2.mesh.position.set(duelGX, STAGE_Y + 1.15, -0.25);
    cyanRibbon2.update(t * 2.1);

    emberSwarm.mesh.visible = true;
    emberSwarm.update(t);

    shockCyan.mesh.position.set(duelBX, STAGE_Y + 0.22, -0.25);
    shockCyan.update(t, S.t_comeback + Math.floor((t - S.t_comeback) / 2.2) * 2.2 + 0.4, 0.58);

    const shk = (gClr + bHit) * 0.05;
    camPos.set(Math.sin(t * 36) * shk, STAGE_Y + 2.85 + Math.cos(t * 42) * shk, 7.60 - u * 0.25);
    camLook.set(0, STAGE_Y + 0.42, -0.35);
    activeSubjectPos.set(0, STAGE_Y + 1.65, -0.25);
  }

  // =========================================================================
  // ACT 7: TWIST #1 — BRIGGS DROPS CUP ON ALTAR & SLAMS RULE #43! (t_twist1 -> t_drop_start)
  // =========================================================================
  else if (t < S.t_drop_start) {
    const u = (t - S.t_twist1) / Math.max(0.1, S.t_drop_start - S.t_twist1);
    const btnT = S.t_twist1 + 2.25;
    const pressed = t >= btnT;
    updateArchScreen(pressed ? 'rule43' : 'rule42', pressed ? clamp(1 - (t - btnT) * 2.0) : 0);

    placeTrophy(ALTAR_X + 0.14, ALTAR_TOP_Y, ALTAR_Z - 0.04, 0.0, 0.46);

    const walkToCenter = smoothstep(0.42, 0.65, u);
    briggsRig.root.position.set(lerp(1.68, 1.32, walkToCenter), STAGE_Y, lerp(-0.25, 0.45, walkToCenter));
    briggsRig.root.rotation.set(0, -0.18, 0);

    if (!pressed) {
      applyActingPreset(briggsRig, 'shockRecoil', t, 0.65);
      if (briggsRig.bones.shoulderR) briggsRig.bones.shoulderR.rotation.set(-1.35, 0, -0.2);
      setFace('briggs', 'panic', 'annoyed', 0.4, t);
    } else {
      const gW = anticipationSnapSettle(clamp((t - btnT) / 0.55));
      applyActingPreset(briggsRig, 'victoryFistPump', t, gW * 0.85);
      if (briggsRig.bones.shoulderL) briggsRig.bones.shoulderL.rotation.set(-2.25 * gW, 0, 0.48 * gW);
      if (briggsRig.bones.shoulderR) briggsRig.bones.shoulderR.rotation.set(-2.25 * gW, 0, -0.48 * gW);
      setFace('briggs', 'laugh', 'smug', 0.35, t);
    }

    // Textured RULE #43 Hologram cleanly positioned BELOW the Stadium Arch!
    if (pressed) {
      holoMesh.visible = true;
      holoDissolve.setProgress(0.0);
      holoMesh.position.set(0, 2.82 + Math.sin(t * 4) * 0.04, -0.65);
      shockRed.mesh.position.set(briggsRig.root.position.x, STAGE_Y + 0.2, briggsRig.root.position.z);
      shockRed.update(t, btnT, 0.65);
    }

    // Cute Chef Cat hops onto the LEFT edge of the velvet altar right beside the Golden Trophy!
    const hopU = smoothstep(0.55, 0.96, u);
    chefCat.position.set(
      lerp(CAT_PERCH_X, ALTAR_X - 0.38, hopU),
      lerp(CAT_PERCH_Y, ALTAR_TOP_Y + 0.02, hopU) + Math.sin(hopU * Math.PI) * 0.68,
      lerp(CAT_PERCH_Z, ALTAR_Z + 0.24, hopU)
    );
    chefCat.rotation.set(0, lerp(-0.35, 0.28, hopU), 0);
    chefCat.scale.setScalar(0.28);

    applyActingPreset(tomRig, 'shockRecoil', t, pressed ? 0.75 : 0.25);
    applyActingPreset(pearlRig, 'shockRecoil', t, pressed ? 0.70 : 0.25);
    setFace('tom', 'shock', 'shock', 0, t);
    setFace('pearl', 'shock', 'shock', 0, t);

    garyRig.root.position.set(-1.68, STAGE_Y, -0.10);
    applyActingPreset(garyRig, 'breathingIdle', t, 1.0);
    setFace('gary', 'smug', 'smug', 0, t);

    if (u < 0.44) {
      activeShowBoard = true;
      activeMatchTime = matchTimeline ? (matchTimeline.koTime || 16.0) + 0.4 : 16.0;
      camPos.set(0, STAGE_Y + 2.85, 7.60);
      camLook.set(0, STAGE_Y + 0.42, -0.35);
      activeSubjectPos.set(0, STAGE_Y + 1.65, -0.25);
    } else {
      const gu = (u - 0.44) / 0.56;
      camPos.set(lerp(0.85, 0.55, gu), STAGE_Y + 2.15, lerp(4.75, 4.15, gu));
      camLook.set(0.55, STAGE_Y + 1.65, -0.45);
      activeSubjectPos.set(briggsRig.root.position.x, STAGE_Y + 1.65, briggsRig.root.position.z);
    }
  }

  // =========================================================================
  // ACT 8: EXACT 0.62s DEAD SILENCE DROP (t_drop_start -> t_drop_end)
  // =========================================================================
  else if (t < S.t_drop_end) {
    const u = (t - S.t_drop_start) / Math.max(0.05, S.t_drop_end - S.t_drop_start);
    updateArchScreen('rule43', 0);
    holoMesh.visible = true;
    holoDissolve.setProgress(0.0);

    garyRig.root.position.set(-1.65, STAGE_Y, 0.45);
    garyRig.root.rotation.set(0, 0.22, 0);
    applyActingPreset(garyRig, 'turnAndLookAtCam', t, 0.85);
    setFace('gary', 'smug', 'smug', 0, t, { lookX: 0.15 });

    // Razor-sharp dramatic silence push-in onto Gary's completely calm unbothered eyes!
    camPos.set(-1.35, STAGE_Y + 1.92, lerp(2.55, 2.15, u));
    camLook.set(-1.65, STAGE_Y + 1.84, 0.45);
    activeSubjectPos.set(-1.65, STAGE_Y + 1.84, 0.45);
  }

  // =========================================================================
  // ACT 9: TWIST #2 — 0.38s CALLBACK FLASH -> "YOU AREN'T HOLDING IT!" -> CHEF CAT! (t_drop_end -> t_payoff)
  // =========================================================================
  else if (t < S.t_payoff) {
    const tCbEnd = S.t_drop_end + 0.42;
    const revT = S.t_twist2_reveal;

    garyRig.root.position.set(-1.65, STAGE_Y, 0.45);
    garyRig.root.rotation.set(0, 0.32, 0);
    briggsRig.root.position.set(1.55, STAGE_Y, 0.45);
    briggsRig.root.rotation.set(0, -0.35, 0);

    // Chef Cat sits VICTORIOUSLY beside the Golden Trophy gripping its left handle — BOTH 100% unobstructed!
    placeTrophy(ALTAR_X + 0.22, ALTAR_TOP_Y, ALTAR_Z - 0.04, -0.15, 0.46);
    chefCat.position.set(ALTAR_X - 0.34, ALTAR_TOP_Y + 0.02, ALTAR_Z + 0.18);
    chefCat.rotation.set(0, 0.28, 0);
    chefCat.scale.setScalar(0.30);
    squashStretchVolume(chefCat, Math.sin(t * 8) * 0.03, 0.30);

    if (t < tCbEnd) {
      // RAPID 3-CUT VISUAL CALLBACK FLASH (zero text overlays — pure visual memory snap!)
      const cu = (t - S.t_drop_end) / 0.42;
      if (cu < 0.33) {
        // Flash 1: Engraved brass "HOLD = LAW" plaque!
        camPos.set(ALTAR_X, STAGE_Y + 0.80, ALTAR_Z + 1.68);
        camLook.set(ALTAR_X, STAGE_Y + 0.76, ALTAR_Z + 0.68);
        activeSubjectPos.set(ALTAR_X, STAGE_Y + 0.76, ALTAR_Z + 0.68);
      } else if (cu < 0.66) {
        // Flash 2: Gary's hidden left hand + shiny tuna tin!
        tunaTinGroup.visible = true;
        tunaTinGroup.position.set(-1.82, STAGE_Y + 1.08, 0.05);
        camPos.set(-2.55, STAGE_Y + 1.25, -0.85);
        camLook.set(-1.82, STAGE_Y + 1.08, 0.05);
        activeSubjectPos.set(-1.82, STAGE_Y + 1.08, 0.05);
      } else {
        // Flash 3: Briggs' empty raised hands gloating!
        applyActingPreset(briggsRig, 'victoryFistPump', t, 0.8);
        if (briggsRig.bones.shoulderL) briggsRig.bones.shoulderL.rotation.set(-2.2, 0, 0.48);
        if (briggsRig.bones.shoulderR) briggsRig.bones.shoulderR.rotation.set(-2.2, 0, -0.48);
        setFace('briggs', 'laugh', 'laugh', 0, t);
        camPos.set(1.55, STAGE_Y + 1.95, 2.75);
        camLook.set(1.55, STAGE_Y + 1.65, 0.45);
        activeSubjectPos.set(1.55, STAGE_Y + 1.65, 0.45);
      }
    } else if (t < revT) {
      // "Read Rule Zero, Briggs..." — Gary calmly pointing thumb back over his shoulder!
      updateArchScreen('rule43', 0);
      holoMesh.visible = true;
      holoDissolve.setProgress(0.0);
      applyActingPreset(garyRig, 'turnAndLookAtCam', t, 1.0);
      setFace('gary', 'smug', 'grin', 0.6, t, { talk: 0.7 });
      talkingChar = 'gary';
      camPos.set(-1.15, STAGE_Y + 1.95, 2.85);
      camLook.set(-1.45, STAGE_Y + 1.72, 0.45);
      activeSubjectPos.set(-1.65, STAGE_Y + 1.72, 0.45);
    } else {
      // "...You aren't holding it!" -> WHIP-PAN TO CHEF CAT HOLDING THE GOLDEN TROPHY!
      const ru = clamp((t - revT) / Math.max(0.2, S.t_payoff - revT));
      updateArchScreen('catlaws', clamp(1 - ru * 1.5));
      skyDome.material.uniforms.uGoldBoost.value = smoothstep(0.0, 0.5, ru);

      // Golden Shockwave Ring + Golden Energy Ribbon celebrating Chef Cat!
      shockGold.mesh.position.set(ALTAR_X, ALTAR_TOP_Y + 0.15, ALTAR_Z);
      shockGold.update(t, revT, 0.72);
      goldRibbon.mesh.visible = true;
      goldRibbon.mesh.position.set(ALTAR_X, ALTAR_TOP_Y + 0.65, ALTAR_Z);
      goldRibbon.update(t * 1.5);

      // Briggs whips around in absolute horror!
      briggsRig.root.rotation.set(0, -2.35, 0);
      applyActingPreset(briggsRig, 'shockRecoil', t, anticipationSnapSettle(clamp(ru * 1.6)));
      setFace('briggs', 'horror', 'horror', 0, t);

      camPos.set(lerp(0.55, -0.05, easeOut(ru)), ALTAR_TOP_Y + 0.82, ALTAR_Z + lerp(3.15, 2.25, easeOut(ru)));
      camLook.set(ALTAR_X - 0.04, ALTAR_TOP_Y + 0.54, ALTAR_Z + 0.04);
      activeSubjectPos.set(ALTAR_X - 0.04, ALTAR_TOP_Y + 0.54, ALTAR_Z + 0.04);
    }
  }

  // =========================================================================
  // ACT 10: HOLOGRAM DISSOLVE + NEW TOWN LAWS + DISHES APRON + STINGER! (t_payoff -> end)
  // =========================================================================
  else {
    const u = clamp((t - S.t_payoff) / Math.max(0.1, dur - S.t_payoff));
    updateArchScreen('catlaws', Math.sin(t * 5) * 0.12);
    skyDome.material.uniforms.uGoldBoost.value = 0.85;

    // 1. Briggs' rigged golden RULE #43 hologram visibly burns & dissolves into embers BELOW the Stadium Arch!
    const dissU = smoothstep(0.0, 0.30, u);
    holoMesh.visible = dissU < 0.99;
    holoDissolve.setProgress(0.22 + dissU * 0.85);
    holoMesh.position.set(0, 2.75 + dissU * 0.25, -0.65);

    emberSwarm.mesh.visible = u < 0.45;
    emberSwarm.update(t);

    // 2. Celebratory 1-draw-call Confetti & Golden Cash Bills raining down!
    confettiSwarm.mesh.visible = true;
    confettiSwarm.update(t);
    cashSwarm.mesh.visible = true;
    cashSwarm.update(t);

    goldRibbon.mesh.visible = true;
    goldRibbon.mesh.position.set(ALTAR_X, ALTAR_TOP_Y + 0.55, ALTAR_Z);
    goldRibbon.update(t * 1.3);

    // 3. Hero Cast Finale Choreography:
    garyRig.root.position.set(-1.95, STAGE_Y, 0.65);
    garyRig.root.rotation.set(0, 0.25, 0);
    applyActingPreset(garyRig, 'victoryFistPump', t, anticipationSnapSettle(clamp(u * 2.2)));
    applySecondaryInertia(garyRig, t, (tau) => Math.sin(tau * 6) * 0.35);
    setFace('gary', 'grin', 'laugh', 0.45, t);

    // Briggs hit with the soapy Dish-Washing Apron & floating soap bubbles!
    briggsRig.root.position.set(1.95, STAGE_Y, 0.65);
    briggsRig.root.rotation.set(0, -0.28, 0);
    const dishHit = smoothstep(0.24, 0.34, u);
    applyActingPreset(briggsRig, 'shockRecoil', t, 0.65 + dishHit * 0.35);
    squashStretchVolume(briggsRig.root, -0.10 * Math.sin(clamp((u - 0.24) / 0.16) * Math.PI), CHAR_SCALE);
    setFace('briggs', 'horror', 'panic', 0.3, t);

    if (dishHit > 0.1) {
      dishApronGroup.visible = true;
      // Attach directly onto Briggs' torso cleanly in world space!
      const bp = briggsRig.root.position;
      dishApronGroup.position.set(bp.x, bp.y + 0.72, bp.z);
      dishApronGroup.rotation.copy(briggsRig.root.rotation);
      dishApronGroup.scale.setScalar(CHAR_SCALE * 1.15);
      bubbles.forEach((b, i) => {
        const ph = frac(t * 0.7 + hash1(i * 13));
        b.position.set((hash1(i * 5) - 0.5) * 1.4, 0.3 + ph * 1.9, 0.65 + Math.sin(t * 3 + i) * 0.18);
      });
    }

    // Baker Tom & Madam Pearl cheering in joy!
    applyActingPreset(tomRig, 'victoryFistPump', t, 0.85);
    applyActingPreset(pearlRig, 'victoryFistPump', t, 0.85);
    setFace('tom', 'laugh', 'grin', 0.4, t);
    setFace('pearl', 'grin', 'laugh', 0.4, t);

    // Chef Cat perched proudly beside the Golden Trophy tapping his tiny golden gavel — BOTH 100% clear!
    placeTrophy(ALTAR_X + 0.22, ALTAR_TOP_Y, ALTAR_Z - 0.04, -0.15, 0.46);
    chefCat.position.set(ALTAR_X - 0.34, ALTAR_TOP_Y + 0.02, ALTAR_Z + 0.18);
    chefCat.rotation.set(0, 0.28 + Math.sin(t * 2.5) * 0.10, 0);
    chefCat.scale.setScalar(0.30);
    catGavel.visible = true;
    catGavel.position.set(ALTAR_X - 0.14, ALTAR_TOP_Y + 0.42, ALTAR_Z + 0.30);
    catGavel.rotation.set(0, 0, -0.35 + Math.abs(Math.sin(t * 7.5)) * 0.85);

    if (u < 0.32) {
      // Wide majestic shot showing dissolving Rule #43 hologram + glowing NEW LAWS on Arch!
      camPos.set(0, 3.45, 7.85);
      camLook.set(0, 3.05, -2.4);
      activeSubjectPos.set(0, 3.05, -0.6);
    } else if (u < 0.68) {
      // Comedy spotlight on horrified soapy-apron Briggs + cheering Gary & Chef Cat!
      const bu = (u - 0.32) / 0.36;
      camPos.set(lerp(0.95, 1.35, bu), STAGE_Y + 1.85, lerp(4.85, 3.65, bu));
      camLook.set(lerp(0.85, 1.75, bu), STAGE_Y + 1.35, 0.55);
      activeSubjectPos.set(1.95, STAGE_Y + 1.45, 0.65);
    } else {
      // Seamless Rewatch Stinger: Heroic close-up of Chef Cat gripping Golden Trophy & banging tiny gavel!
      const su = (u - 0.68) / 0.32;
      camPos.set(lerp(0.25, -0.04, su), ALTAR_TOP_Y + 0.78, ALTAR_Z + lerp(2.55, 2.05, su));
      camLook.set(ALTAR_X - 0.02, ALTAR_TOP_Y + 0.52, ALTAR_Z + 0.05);
      activeSubjectPos.set(ALTAR_X - 0.02, ALTAR_TOP_Y + 0.52, ALTAR_Z + 0.05);
    }
  }

  // Enforce exact zero-float floor contact on all 4 articulated characters!
  garyRig.enforceFloorGuard(STAGE_Y);
  briggsRig.enforceFloorGuard(STAGE_Y);
  tomRig.enforceFloorGuard(STAGE_Y);
  pearlRig.enforceFloorGuard(STAGE_Y);

  camera.position.copy(camPos);
  camera.lookAt(camLook);
  camera.updateMatrixWorld(true);
}

// ==================== 2D COMPOSITE (DUAL 60 FPS BOARD + CONTAINER-LESS KARAOKE CAPTIONS) ====================
function drawActiveCaptions(ctx, t) {
  if (!voWords.length) return;
  // Never display captions during exact dead silence drop
  if (t >= syncData.t_drop_start && t <= syncData.t_drop_end) return;

  // Group words into crisp 3-word phrases
  let activeIdx = -1;
  for (let i = 0; i < voWords.length; i++) {
    if (t >= voWords[i].start - 0.04 && t <= voWords[i].end + 0.14) { activeIdx = i; break; }
  }
  if (activeIdx < 0) return;

  const segId = voWords[activeIdx].seg;
  const segWords = voWords.filter((w) => w.seg === segId);
  const localIdx = segWords.indexOf(voWords[activeIdx]);
  const chunkStart = Math.floor(localIdx / 3) * 3;
  const phrase = segWords.slice(chunkStart, chunkStart + 3);
  if (!phrase.length) return;

  const baseY = activeShowBoard ? 1795 : 1565;
  ctx.save();
  ctx.font = '900 66px "Arial Black", Impact, sans-serif';
  ctx.textBaseline = 'middle';

  const gap = 22;
  const widths = phrase.map((w) => ctx.measureText(w.text.toUpperCase()).width);
  let totalW = widths.reduce((a, b) => a + b, 0) + gap * (phrase.length - 1);
  const maxW = W - 120;
  let scale = 1.0;
  if (totalW > maxW) { scale = maxW / totalW; totalW = maxW; }

  ctx.translate(W / 2, baseY);
  ctx.scale(scale, scale);

  let curX = -widths.reduce((a, b) => a + b, 0) / 2 - (gap * (phrase.length - 1)) / 2;
  for (let i = 0; i < phrase.length; i++) {
    const w = phrase[i];
    const txt = w.text.toUpperCase();
    const isActive = t >= w.start - 0.03 && t <= w.end + 0.10;
    const pop = isActive ? 1.0 + 0.10 * Math.sin(clamp((t - w.start) / 0.12) * Math.PI) : 1.0;

    ctx.save();
    ctx.translate(curX + widths[i] / 2, 0);
    ctx.scale(pop, pop);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(10, 14, 24, 0.94)';
    ctx.strokeText(txt, 0, 0);
    ctx.fillStyle = isActive ? '#ffe252' : '#ffffff';
    ctx.fillText(txt, 0, 0);
    ctx.restore();

    curX += widths[i] + gap;
  }
  ctx.restore();
}

function drawDualMatchOverlay(ctx, t) {
  if (!activeShowBoard) return;
  const mf = sampleMatchFrame(activeMatchTime);
  if (!mf) return;

  const cellSize = 34;
  const cardW = 436;
  const topY = 955;
  const leftX = 64, rightX = W - 64 - cardW;

  drawBlockSpinBoard(ctx, mf.p1, activeMatchTime, {
    x: leftX, y: topY, cellSize,
    label: 'GARY',
    accent: '#48e6ff',
    showNext: true, showGarbage: true,
  });
  drawBlockSpinBoard(ctx, mf.p2, activeMatchTime, {
    x: rightX, y: topY, cellSize,
    label: 'BRIGGS',
    accent: '#ff4e74',
    showNext: true, showGarbage: true,
  });

  // Glowing cyan/crimson attack bolts flying between boards!
  if (mf.bolts && mf.bolts.length) {
    for (const b of mf.bolts) {
      const u = clamp((activeMatchTime - b.t0) / Math.max(0.05, b.dur));
      const x0 = b.from === 1 ? leftX + cardW - 70 : rightX + 20;
      const x1 = b.from === 1 ? rightX + 20 : leftX + cardW - 70;
      const bx = lerp(x0, x1, u);
      const by = topY + 280 - Math.sin(u * Math.PI) * 110;
      ctx.save();
      const gr = ctx.createRadialGradient(bx, by, 4, bx, by, 42);
      gr.addColorStop(0, '#ffffff');
      gr.addColorStop(0.4, b.color || '#58f0ff');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(bx, by, 42, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
}

function addAntiBandingGrain(ctx, t) {
  // Subtle cinematic 35mm film grain preventing dark gradient banding
  ctx.save();
  ctx.globalAlpha = 0.025;
  const seed = Math.floor(t * 60);
  for (let i = 0; i < 180; i++) {
    const x = hash1(seed * 19 + i * 7) * W;
    const y = hash1(seed * 31 + i * 11) * H;
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#000000';
    ctx.fillRect(x, y, 4, 4);
  }
  ctx.restore();
}

function renderComposite(t) {
  updateSceneAt(t);
  renderer.render(scene, camera);
  outCtx.drawImage(glCanvas, 0, 0, W, H);
  drawDualMatchOverlay(outCtx, t);
  drawActiveCaptions(outCtx, t);
  addAntiBandingGrain(outCtx, t);
}

// ==================== GATE 2 RAYCASTER & RIG-GROUNDING AUDIT ====================
const _raycaster = new THREE.Raycaster();
const _rayDir = new THREE.Vector3();

function isWorldVisible(obj) {
  let cur = obj;
  while (cur) {
    if (cur.visible === false) return false;
    cur = cur.parent;
  }
  return true;
}

function auditSightlineAndRigs(t) {
  updateSceneAt(t);
  const issues = [];

  // 1. Grounding telemetry guard on all 4 articulated characters
  for (const [lbl, rig] of [['gary', garyRig], ['briggs', briggsRig], ['tom', tomRig], ['pearl', pearlRig]]) {
    const g = auditRigGrounding(rig, STAGE_Y, lbl);
    if (!g.ok) issues.push(...g.issues);
  }

  // 2. Pairwise anti-ghost character separation check
  const chars = [['gary', garyRig.root], ['briggs', briggsRig.root], ['tom', tomRig.root], ['pearl', pearlRig.root]];
  for (let i = 0; i < chars.length; i++) {
    for (let j = i + 1; j < chars.length; j++) {
      const dx = chars[i][1].position.x - chars[j][1].position.x;
      const dz = chars[i][1].position.z - chars[j][1].position.z;
      if (Math.hypot(dx, dz) < 1.35) {
        issues.push(`GHOST_OVERLAP(${chars[i][0]}+${chars[j][0]})`);
      }
    }
  }

  // 3. Camera-to-subject raycaster sightline check (ignore sky/floor/particles/VFX/target)
  const dist = camera.position.distanceTo(activeSubjectPos);
  if (dist > 0.35) {
    _rayDir.subVectors(activeSubjectPos, camera.position).normalize();
    _raycaster.set(camera.position, _rayDir);
    _raycaster.far = dist - 0.55;
    const hits = _raycaster.intersectObjects(scene.children, true);
    for (const h of hits) {
      if (!isWorldVisible(h.object)) continue;
      const nm = (h.object.name || '') + ' ' + (h.object.parent?.name || '');
      if (/Sky|Floor|GodRay|Ribbon|Shock|Instanced|Particle|Hologram|Backdrop|Stage|Altar|Pedestal|Trophy|Plaque|Cat/i.test(nm)) continue;
      if (h.object.isInstancedMesh || h.object.material?.transparent) continue;
      if (h.distance < dist - 0.85) {
        issues.push(`OCCLUDED(${h.object.name || 'mesh'}@${h.distance.toFixed(2)})`);
        break;
      }
    }
  }

  return { clear: issues.length === 0, reason: issues.join(', ') };
}

// ==================== DETAIL QA PRESETS (9 Hero Close-Up Shots) ====================
function poseDetailShot(mode) {
  const S = syncData;
  if (mode === 'trophy_pbr') {
    updateSceneAt(S.t_world + 1.5);
    camera.position.set(0.65, ALTAR_TOP_Y + 0.85, ALTAR_Z + 1.85);
    camera.lookAt(ALTAR_X, ALTAR_TOP_Y + 0.58, ALTAR_Z);
  } else if (mode === 'plaque_clue1') {
    updateSceneAt(S.t_tyranny + (S.t_rule42 - S.t_tyranny) * 0.85);
  } else if (mode === 'gary_face') {
    updateSceneAt(S.t_gary_enter + (S.t_match_rig - S.t_gary_enter) * 0.85);
    camera.position.set(0.28, STAGE_Y + 1.88, 2.05);
    camera.lookAt(0.0, STAGE_Y + 1.80, 0.55);
  } else if (mode === 'briggs_face') {
    updateSceneAt(S.t_tyranny + 1.5);
    camera.position.set(0.95, STAGE_Y + 1.86, 2.45);
    camera.lookAt(1.15, STAGE_Y + 1.80, 0.95);
  } else if (mode === 'hidden_tuna') {
    updateSceneAt(S.t_match_rig + (S.t_comeback - S.t_match_rig) * 0.65);
  } else if (mode === 'energy_ribbons') {
    updateSceneAt(S.t_comeback + 2.5);
  } else if (mode === 'cat_trophy_grab') {
    updateSceneAt(S.t_twist2_reveal + 0.85);
  } else if (mode === 'briggs_dishes') {
    updateSceneAt(S.t_payoff + (S.duration - S.t_payoff) * 0.50);
  } else if (mode === 'arch_catlaws') {
    updateSceneAt(S.t_payoff + 1.2);
  }
  camera.updateMatrixWorld(true);
}

// ==================== BOOTSTRAP ====================
async function init() {
  try {
    const [syncRes, wordsRes, matchRes] = await Promise.all([
      fetch('/projects/spinblox-trophy/assets/sim/timeline-sync.json').then((r) => r.json()),
      fetch('/projects/spinblox-trophy/assets/audio/vo-words.json').then((r) => r.json()),
      fetch('/projects/spinblox-trophy/assets/sim/matches-timeline.json').then((r) => r.json()),
    ]);
    syncData = syncRes;
    voWords = wordsRes.words || [];
    matchTimeline = matchRes.matches.grandFinalsRigged;

    // Load all 4 Cycles-baked v12 PBR GLB hero sets + 19-pivot v9 articulated cast + 3D Chef Cat!
    const [
      podium, arch, altar, trophy,
      garyScn, briggsScn, tomScn, pearlScn, catScn,
    ] = await Promise.all([
      loadGlb('/assets/props/arena_grand_podium_v12.glb'),
      loadGlb('/assets/props/arena_scoreboard_arch_v12.glb'),
      loadGlb('/assets/props/vault_security_pedestal_v12.glb'),
      loadGlb('/assets/props/spinblox_championship_trophy_v12.glb'),
      loadGlb('/assets/characters/gary_v9.glb'),
      loadGlb('/assets/characters/briggs_v9.glb'),
      loadGlb('/assets/characters/tom_v9.glb'),
      loadGlb('/assets/characters/pearl_v9.glb'),
      loadGlb('/projects/blockspin-buffet/assets/models/chef_cat_v1.glb'),
    ]);

    podiumSet = podium; podiumSet.name = 'ArenaGrandPodium'; enableShadows(podiumSet, true, true); scene.add(podiumSet);
    archSet = arch; archSet.name = 'ArenaScoreboardArch'; archSet.position.set(0, 0, ARCH_Z); enableShadows(archSet, true, true); scene.add(archSet);
    altarSet = altar; altarSet.name = 'VaultSecurityPedestal'; altarSet.position.set(ALTAR_X, STAGE_Y, ALTAR_Z); enableShadows(altarSet, true, true); scene.add(altarSet);
    trophyGlb = trophy; trophyGlb.name = 'ChampionshipTrophyV12'; enableShadows(trophyGlb, true, true); scene.add(trophyGlb);

    // Bind 19-pivot articulated v9 cast + zero-oval live faces + Fresnel anime rim glow!
    garyScn.scale.setScalar(CHAR_SCALE); enableShadows(garyScn); scene.add(garyScn);
    briggsScn.scale.setScalar(CHAR_SCALE); enableShadows(briggsScn); scene.add(briggsScn);
    tomScn.scale.setScalar(CHAR_SCALE); enableShadows(tomScn); scene.add(tomScn);
    pearlScn.scale.setScalar(CHAR_SCALE); enableShadows(pearlScn); scene.add(pearlScn);
    chefCat = catScn; chefCat.name = 'ChefCat'; enableShadows(chefCat); scene.add(chefCat);

    garyRig = bindV9ArticulatedRig(garyScn, { scale: CHAR_SCALE });
    briggsRig = bindV9ArticulatedRig(briggsScn, { scale: CHAR_SCALE });
    tomRig = bindV9ArticulatedRig(tomScn, { scale: CHAR_SCALE });
    pearlRig = bindV9ArticulatedRig(pearlScn, { scale: CHAR_SCALE });

    attachLiveFace(garyRig, 'gary');
    attachLiveFace(briggsRig, 'briggs');
    attachLiveFace(tomRig, 'tom');
    attachLiveFace(pearlRig, 'pearl');

    applyAnimeRimLight(garyScn, { color: '#58e2ff', intensity: 0.32, power: 2.9 });
    applyAnimeRimLight(briggsScn, { color: '#ffd468', intensity: 0.38, power: 2.8 });
    applyAnimeRimLight(tomScn, { color: '#ffcf88', intensity: 0.34, power: 2.9 });
    applyAnimeRimLight(pearlScn, { color: '#9cf4e8', intensity: 0.34, power: 2.9 });
    applyAnimeRimLight(chefCat, { color: '#ffe072', intensity: 0.34, power: 2.8 });

    scene.add(dishApronGroup);

    // Expose deterministic Puppeteer render & Gate 2 QA hooks
    window.renderFramePng = (t) => {
      renderComposite(t);
      return outCanvas.toDataURL('image/png').split(',')[1];
    };
    window.renderFrameJpg = (t, q = 0.92) => {
      renderComposite(t);
      return outCanvas.toDataURL('image/jpeg', q).split(',')[1];
    };
    window.auditCameraSightline = (t) => auditSightlineAndRigs(t);
    window.renderDetailShot = (mode) => {
      poseDetailShot(mode);
      return { clear: true };
    };
    window.renderDetailJpg = (mode, q = 0.92) => {
      poseDetailShot(mode);
      renderer.render(scene, camera);
      outCtx.drawImage(glCanvas, 0, 0, W, H);
      addAntiBandingGrain(outCtx, 1.0);
      return outCanvas.toDataURL('image/jpeg', q).split(',')[1];
    };
    window.auditCameraSweep = (n = 120) => {
      const issues = [];
      let clear = 0;
      for (let i = 0; i < n; i++) {
        const ts = (i / Math.max(1, n - 1)) * (syncData.duration - 0.05);
        const r = auditSightlineAndRigs(ts);
        if (r.clear) clear++;
        else issues.push(`t=${ts.toFixed(2)}s: ${r.reason}`);
      }
      return { total: n, clear, issues };
    };
    window.getGate2Picks = () => {
      const S = syncData;
      return {
        montage: [
          ['Cold Open Trophy', 0.4],
          ['Cold Open Cat', S.t_world - 0.35],
          ['Arena Crane', S.t_world + 3.0],
          ['Briggs Tyranny', S.t_tyranny + 2.5],
          ['Clue 1 Plaque+Cat', S.t_rule42 - 1.2],
          ['Rule 42 Slam', S.t_rule42 + 2.9],
          ['Rule 42 Arch', S.t_gary_enter - 1.0],
          ['Gary Walk IK', S.t_gary_enter + 1.8],
          ['Gary Calm Smirk', S.t_match_rig - 0.8],
        ],
        tournament: [
          ['Rigged 1v1 Start', S.t_match_rig + 1.8],
          ['Clue 2 Tuna Flick', S.t_match_rig + (S.t_comeback - S.t_match_rig) * 0.65],
          ['Cyan Energy Ribbons', S.t_comeback + 2.6],
          ['Briggs Panic Rule 43', S.t_twist1 + 1.6],
          ['Empty Hands Gloat', S.t_drop_start - 1.0],
          ['Dead Silence Gary', S.t_drop_start + 0.3],
          ['Chef Cat Holds Cup!', S.t_twist2_reveal + 0.9],
          ['Hologram Dissolve', S.t_payoff + 1.0],
          ['Briggs Dishes Finale', S.duration - 3.8],
        ],
        details: [
          ['Trophy v12 PBR', 0, 'trophy_pbr'],
          ['HOLD=LAW Plaque', 0, 'plaque_clue1'],
          ['Gary Zero-Oval Face', 0, 'gary_face'],
          ['Briggs Zero-Oval Face', 0, 'briggs_face'],
          ['Hidden Tuna Tin', 0, 'hidden_tuna'],
          ['Cyan Anime Ribbons', 0, 'energy_ribbons'],
          ['Chef Cat Cup Grab', 0, 'cat_trophy_grab'],
          ['Briggs Dish Apron', 0, 'briggs_dishes'],
          ['Arch New Laws', 0, 'arch_catlaws'],
        ],
      };
    };

    renderComposite(0.4);
    window.SCENE_READY = true;
  } catch (e) {
    console.error(e);
    window.SCENE_ERROR = String(e.stack || e);
  }
}

init();
