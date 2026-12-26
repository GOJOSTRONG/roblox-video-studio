// =============================================================================
// IN THIS TOWN: BLOCKSPIN (v2) — Sunlit Town, Cozy Home, Two-Hand Phone Grip
// =============================================================================
// Upgraded Production Features:
//   - Opening "In This Town" Aerial Drone Glide over a rich sunlit Roblox Town
//     (cobblestone streets, gabled cottages, Town Hall clocktower, trees, benches, lamp posts)
//   - Gary-First Story at Home: detailed warm sunset bedroom (bed, desk, brass lamp,
//     bookshelf, window overlooking town, woven rug, pixel wall art) losing to the bot ($0!)
//   - Smooth Zoom-In -> Zoom-Left camera transitions between town characters
//   - Natural TWO-HAND PurrfectPhone grip (brand visible purely on phone back, zero TTS mention)
//   - ZERO background meta text / ZERO spoiler signs on any 3D map
//   - Open-Air Town Pavilion Stage for the 22% Top 3D / 78% Oversized 1v1 Highlight
//   - Container-less Professional Editorial UI (ZERO neon border containers!)

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createPowerAuraVFX } from '/assets/vfx/anime_power_vfx.js';
import { drawBlockSpinBoard } from './blockspin-engine/renderer.js';

const params = new URLSearchParams(location.search);
const GL_SCALE = Math.max(0.45, Math.min(1.0, parseFloat(params.get('glscale') || '0.67')));
const FAST_SHADOW = params.get('fastshadow') === '1';

const W = 1080, H = 1920;
const TOP_H = 424; // Ultra-compact 22.1% top 3D stage during 1v1 highlight!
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
// CINEMATIC 3-POINT LIGHTING & PROCEDURAL ARCHITECTURAL PBR TEXTURES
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
    const seam = ((row * 173) % 380) + 60;
    g.fillRect(seam, row * 64, 3, 64);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); t.colorSpace = THREE.SRGBColorSpace;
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
    g.beginPath();
    g.moveTo(128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86);
    g.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106);
    g.stroke();
  }
  g.strokeStyle = '#1d1a16'; g.lineWidth = 10; g.lineCap = 'round';
  g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 62); g.stroke();
  g.lineWidth = 7;
  g.beginPath(); g.moveTo(128, 128); g.lineTo(182, 138); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePixelArtPosterTex() {
  // Pure minimalist colorful block art poster for Gary's bedroom wall (ZERO text!)
  const c = document.createElement('canvas'); c.width = 256; c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#182236'; g.fillRect(0, 0, 256, 320);
  g.strokeStyle = '#e8dcc8'; g.lineWidth = 14; g.strokeRect(7, 7, 242, 306);
  const cols = ['#00d9ff', '#ffd54a', '#b84dff', '#3ee082', '#ff5268', '#4888ff', '#ff9838'];
  for (let r = 0; r < 6; r++) {
    for (let k = 0; k < 5; k++) {
      if ((r + k) % 3 === 0 && r < 3) continue;
      g.fillStyle = cols[(r * 2 + k) % cols.length];
      g.fillRect(36 + k * 38, 48 + r * 38, 32, 32);
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePhoneScreenTex(accentHex = '#58d5ff') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#0f1626'; g.fillRect(0, 0, 256, 512);
  const cols = ['#00f5ff', '#ffeb3b', '#bf36f4', '#00e676', '#ff1744', '#2979ff', '#ff9100'];
  for (let r = 9; r < 18; r++) {
    for (let k = 0; k < 8; k++) {
      if ((r + k) % 3 === 0 && r < 14) continue;
      g.fillStyle = cols[(r * 3 + k) % cols.length];
      g.fillRect(24 + k * 26, 40 + r * 24, 23, 21);
    }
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
  // Soft painterly clouds
  g.fillStyle = 'rgba(255,250,240,0.28)';
  for (const [cx, cy, rx, ry] of [[110, 175, 80, 22], [320, 145, 95, 25], [430, 215, 70, 18], [210, 235, 65, 16]]) {
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// =============================================================================
// STATE
// =============================================================================

const FACES = {};
const PHONE_TEX = {};
const CHARS = {};
const PHONES = {};
const SETS = {};
let VO_WORDS = [], CAP_CHUNKS = [], SEG = {}, DUR = 94.0;
let MATCHES = null, SYNC = null;
let skyDayMat, skyDuskMat, skyDomeMesh;
let auraCyan, auraGold, confettiMeshes = [], runningSparks = [];
let lastFocusPt = new THREE.Vector3(0, 2.2, 0);
let currentActiveChars = [];

// =============================================================================
// UNIVERSAL GROUNDED ROBLOX RIG WRAPPER + NATURAL TWO-HAND PHONE HANDLING!
// =============================================================================

function wrapRobloxRig(gltfScene, name, opts = {}) {
  const { skinHex = '#f2ceae', scale = 0.68, hidePatterns = [] } = opts;
  const root = new THREE.Group();
  root.name = `Char_${name}`;
  const holder = new THREE.Group();
  root.add(holder);
  holder.add(gltfScene);

  gltfScene.traverse((o) => {
    for (const re of hidePatterns) {
      if (re.test(o.name)) { o.visible = false; return; }
    }
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
  });

  gltfScene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(gltfScene);
  if (Number.isFinite(box.min.y)) holder.position.y = -box.min.y;
  root.scale.setScalar(scale);

  const find = (re) => {
    let hit = null;
    gltfScene.traverse((o) => { if (!hit && re.test(o.name)) hit = o; });
    return hit;
  };

  const torso = find(/Torso$/);
  const head = find(/Head$/);
  const headMesh = find(/HeadMesh$/);
  const armL = find(/Arm_L$/);
  const armR = find(/Arm_R$/);
  const legL = find(/Leg_L$/);
  const legR = find(/Leg_R$/);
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
    faceTex = new THREE.CanvasTexture(fc);
    faceTex.flipY = false; faceTex.colorSpace = THREE.SRGBColorSpace;
    headMesh.material = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.56, metalness: 0.04 });
  }

  const rig = {
    name, root, holder, gltf: gltfScene,
    torso, head, headMesh, armL, armR, legL, legR, handSocketL, handSocketR,
    setFace(faceKey) {
      if (!faceCtx || curFace === faceKey) return;
      const im = FACES[faceKey]; if (!im) return;
      curFace = faceKey;
      faceCtx.fillStyle = skinHex; faceCtx.fillRect(0, 0, 512, 512);
      faceCtx.drawImage(im, 0, 0, 512, 512);
      faceTex.needsUpdate = true;
    },
    resetPose() {
      if (torso) torso.rotation.set(0, 0, 0);
      if (head) head.rotation.set(0, 0, 0);
      if (armL) armL.rotation.set(0, 0, 0);
      if (armR) armR.rotation.set(0, 0, 0);
      if (legL) legL.rotation.set(0, 0, 0);
      if (legR) legR.rotation.set(0, 0, 0);
      root.position.y = 0;
    },
    /** Natural TWO-HAND handheld gaming stance (both arms grip left & right edges of phone!) */
    poseTwoHandPhone(t, intensity = 1.0, mood = 'play') {
      rig.resetPose();
      const tapL = Math.sin(t * (11 + intensity * 12));
      const tapR = Math.cos(t * (13 + intensity * 12));
      const lean = mood === 'slump' ? 0.18 : (mood === 'focused' ? 0.10 : 0.05);
      const lift = mood === 'flex' ? -1.16 : (mood === 'slump' ? -1.00 : -1.10);
      if (torso) {
        torso.rotation.x = lean;
        torso.rotation.z = Math.sin(t * 5.5) * 0.025 * intensity;
      }
      if (armL) {
        armL.rotation.x = lift + tapL * 0.055 * intensity;
        armL.rotation.z = 0.36;
        armL.rotation.y = 0.18;
      }
      if (armR) {
        armR.rotation.x = lift + tapR * 0.055 * intensity;
        armR.rotation.z = -0.36;
        armR.rotation.y = -0.18;
      }
      if (head) {
        head.rotation.x = mood === 'flex' ? -0.04 : (mood === 'slump' ? 0.24 : 0.15);
        head.rotation.y = Math.sin(t * 2.8) * 0.05;
      }
      if (mood === 'flex') root.position.y = Math.abs(Math.sin(t * 4.2)) * 0.05;
    },
    poseBullyPoint(t) {
      rig.resetPose();
      // Left hand holds phone near chest, right arm points smugly at Gary!
      if (armL) { armL.rotation.x = -1.18; armL.rotation.z = 0.28; }
      if (armR) { armR.rotation.x = -1.35 + Math.sin(t * 7) * 0.10; armR.rotation.z = -0.12; }
      if (head) { head.rotation.y = -0.22; head.rotation.x = -0.04; }
    },
    poseSalute() {
      rig.resetPose();
      if (armR) { armR.rotation.x = -2.42; armR.rotation.z = 0.42; }
      if (armL) { armL.rotation.x = 0.08; armL.rotation.z = 0.10; }
      if (head) { head.rotation.x = -0.04; }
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

// =============================================================================
// CUSTOM 3D PURRFECTPHONE PROP (HELD NATURALLY BETWEEN BOTH HANDS!)
// =============================================================================

function buildPurrfectPhone3D(key, accent = '#58d5ff', scale = 1.0) {
  const grp = new THREE.Group();
  grp.name = `PurrfectPhone_${key}`;
  const backMat = new THREE.MeshStandardMaterial({ map: PHONE_TEX[key], roughness: 0.26, metalness: 0.32 });
  const frontMat = new THREE.MeshStandardMaterial({ map: makePhoneScreenTex(accent), emissive: accent, emissiveIntensity: 0.40, roughness: 0.18 });
  const sideMat = new THREE.MeshStandardMaterial({
    color: key === 'briggs' || key === 'tom' ? '#dfc05a' : '#53647c', roughness: 0.24, metalness: 0.72,
  });
  // Slightly wider ergonomic chassis gripped cleanly by both hands!
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.64 * scale, 1.04 * scale, 0.08 * scale),
    [sideMat, sideMat, sideMat, sideMat, frontMat, backMat],
  );
  body.castShadow = true;
  grp.add(body);
  return grp;
}

const _pL = new THREE.Vector3(), _pR = new THREE.Vector3(), _mid = new THREE.Vector3(), _fwd = new THREE.Vector3();

/** Place PurrfectPhone cleanly centered BETWEEN both hands, angled upright with visible back! */
function attachPhoneBetweenHands(phone, rig, tiltX = -0.22, forwardPush = 0.16) {
  if (!rig.handSocketL || !rig.handSocketR) return;
  rig.root.updateMatrixWorld(true);
  rig.handSocketL.getWorldPosition(_pL);
  rig.handSocketR.getWorldPosition(_pR);
  _mid.addVectors(_pL, _pR).multiplyScalar(0.5);
  // Push slightly forward along character's facing +Z direction so fingertips wrap cleanly behind edges
  _fwd.set(0, 0, forwardPush).applyQuaternion(rig.root.quaternion);
  phone.position.copy(_mid).add(_fwd);
  phone.position.y += 0.03;
  // Face character's forward direction so -Z (PurrfectPhone back logo!) faces the audience/camera upright!
  phone.rotation.set(0, 0, 0);
  phone.quaternion.copy(rig.root.quaternion);
  phone.rotateY(Math.PI); // Now -Z (back logo) faces +Z (outward toward camera!)
  phone.rotateX(tiltX);   // Slight ergonomic handheld tilt toward player's eyes!
  phone.visible = true;
}

// =============================================================================
// ARTICULATED BLOCKY ORANGE TABBY CAT — KING TUNA ($0.25)
// =============================================================================

function buildKingTunaCat3D() {
  const root = new THREE.Group();
  root.name = 'Char_KingTuna';
  const furMat = new THREE.MeshStandardMaterial({ color: '#eb9844', roughness: 0.60 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#a85820', roughness: 0.66 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#ffe5be', roughness: 0.62 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#ffd248', metalness: 0.72, roughness: 0.25 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.88, 1.45), furMat);
  body.position.set(0, 0.82, 0); body.castShadow = true; root.add(body);
  for (const dz of [-0.36, 0.05, 0.44]) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.18), stripeMat);
    st.position.set(0, 1.22, dz); root.add(st);
  }
  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.22, 1.15), creamMat);
  belly.position.set(0, 0.44, 0); root.add(belly);
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.16, 0.22), new THREE.MeshStandardMaterial({ color: '#d92638', roughness: 0.45 }));
  collar.position.set(0, 0.90, 0.78); root.add(collar);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), goldMat);
  bell.position.set(0, 0.76, 0.92); root.add(bell);

  const head = new THREE.Group();
  head.position.set(0, 1.44, 0.66);
  root.add(head);

  const fc = document.createElement('canvas'); fc.width = 512; fc.height = 512;
  const fctx = fc.getContext('2d');
  const ftex = new THREE.CanvasTexture(fc); ftex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshStandardMaterial({ map: ftex, roughness: 0.52 });
  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.96, 0.96), [furMat, furMat, furMat, furMat, faceMat, furMat]);
  headMesh.castShadow = true; head.add(headMesh);
  for (const sx of [-0.36, 0.36]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 4), furMat);
    ear.position.set(sx, 0.66, 0.06); ear.rotation.y = Math.PI / 4; head.add(ear);
  }
  const pawFL = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.48, 0.34), creamMat);
  pawFL.position.set(-0.36, 0.24, 0.50); root.add(pawFL);
  const pawFR = new THREE.Group();
  pawFR.position.set(0.36, 0.52, 0.56);
  const pawFRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.36), creamMat);
  pawFRMesh.position.set(0, -0.24, 0.08); pawFR.add(pawFRMesh); root.add(pawFR);
  for (const sx of [-0.36, 0.36]) {
    const bp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.36), furMat);
    bp.position.set(sx, 0.24, -0.50); root.add(bp);
  }
  const tail = new THREE.Group();
  tail.position.set(0, 0.94, -0.72);
  const tailM = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.20, 0.92), stripeMat);
  tailM.position.set(0, 0.16, -0.40); tailM.rotation.x = 0.45; tail.add(tailM); root.add(tail);

  let curFace = '';
  return {
    root, head, pawFR, tail,
    setFace(key) {
      if (curFace === key || !FACES[key]) return;
      curFace = key; fctx.drawImage(FACES[key], 0, 0, 512, 512); ftex.needsUpdate = true;
    },
  };
}

// =============================================================================
// 3 HANDCRAFTED ARCHITECTURAL 3D ENVIRONMENTS (ZERO TEXT SIGNS, ZERO SPOILERS!)
// =============================================================================

function makeTree(x, z, sc = 1.0) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * sc, 0.36 * sc, 2.2 * sc, 8), new THREE.MeshStandardMaterial({ color: '#6b472b', roughness: 0.88 }));
  trunk.position.y = 1.1 * sc; trunk.castShadow = true; g.add(trunk);
  const leafMat1 = new THREE.MeshStandardMaterial({ color: '#3b8c4c', roughness: 0.78 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: '#4da35a', roughness: 0.75 });
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(2.3 * sc, 1.5 * sc, 2.3 * sc), leafMat1);
  c1.position.y = 2.6 * sc; c1.castShadow = true; g.add(c1);
  const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.6 * sc, 1.2 * sc, 1.6 * sc), leafMat2);
  c2.position.set(0.15 * sc, 3.65 * sc, -0.1 * sc); c2.castShadow = true; g.add(c2);
  g.position.set(x, 0, z);
  return g;
}

function makeHouse(x, z, w, h, d, wallCol, roofCol, rotY = 0) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: wallCol, roughness: 0.72 }));
  body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
  // Pitched gabled roof (4-sided pyramid prism)
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.76, h * 0.42, 4), new THREE.MeshStandardMaterial({ color: roofCol, roughness: 0.65 }));
  roof.position.y = h + h * 0.21; roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
  // Warm glowing windows + timber window frames
  const winMat = new THREE.MeshBasicMaterial({ color: '#ffefc2' });
  const frmMat = new THREE.MeshStandardMaterial({ color: '#4e3726', roughness: 0.75 });
  for (let row = 0; row < 2; row++) {
    for (const wx of [-w * 0.26, w * 0.26]) {
      const fr = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.28, 0.14), frmMat);
      fr.position.set(wx, 2.1 + row * 2.5, d / 2 + 0.02); g.add(fr);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.06), winMat);
      gl.position.set(wx, 2.1 + row * 2.5, d / 2 + 0.10); g.add(gl);
    }
  }
  // Wooden front door + striped awning
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.15, 0.12), new THREE.MeshStandardMaterial({ color: '#6b4228', roughness: 0.75 }));
  door.position.set(0, 1.08, d / 2 + 0.03); g.add(door);
  g.position.set(x, 0, z); g.rotation.y = rotY;
  return g;
}

function makeLampPost(x, z) {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: '#2b313c', metalness: 0.65, roughness: 0.35 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.4, 8), iron);
  pole.position.y = 2.2; pole.castShadow = true; g.add(pole);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.30, 12, 12), new THREE.MeshBasicMaterial({ color: '#ffebb0' }));
  globe.position.y = 4.55; g.add(globe);
  g.position.set(x, 0, z);
  return g;
}

function makeBench(x, z, rotY = 0) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#8a5b36', roughness: 0.78 });
  const iron = new THREE.MeshStandardMaterial({ color: '#2b313c', metalness: 0.6, roughness: 0.4 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.68), wood); seat.position.y = 0.68; g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.56, 0.12), wood); back.position.set(0, 1.08, -0.28); g.add(back);
  for (const lx of [-0.88, 0.88]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.62), iron); leg.position.set(lx, 0.34, 0); g.add(leg);
  }
  g.position.set(x, 0, z); g.rotation.y = rotY;
  return g;
}

function buildSets() {
  // Sky Dome (switches smoothly between Golden Daylight & Warm Dusk!)
  skyDayMat = new THREE.MeshBasicMaterial({ map: makeSkyDomeTex('#4d94e0', '#96ccf5', '#fce3b8'), side: THREE.BackSide, fog: false });
  skyDuskMat = new THREE.MeshBasicMaterial({ map: makeSkyDomeTex('#1c2c58', '#4f4e7e', '#e59a74'), side: THREE.BackSide, fog: false });
  skyDomeMesh = new THREE.Mesh(new THREE.SphereGeometry(115, 24, 16), skyDayMat);
  skyDomeMesh.name = 'SkyDome';
  scene.add(skyDomeMesh);

  const cobbleTex = makeCobbleTex();
  const woodTex = makeWoodPlankTex();

  // --- SET 1: SUNLIT ROBLOX TOWN (AERIAL DRONE INTRO & TOWN COMPARISONS!) ---
  const town = new THREE.Group(); town.name = 'Set_Town';
  const grassFloor = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshStandardMaterial({ color: '#5c9c4e', roughness: 0.88 }));
  grassFloor.rotation.x = -Math.PI / 2; grassFloor.position.y = -0.04; grassFloor.name = 'Floor_Grass'; town.add(grassFloor);

  const plazaSq = new THREE.Mesh(new THREE.PlaneGeometry(42, 48), new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.72 }));
  plazaSq.rotation.x = -Math.PI / 2; plazaSq.receiveShadow = true; plazaSq.name = 'Floor_Cobble'; town.add(plazaSq);

  // Grand Town Hall Clocktower (ZERO text labels — iconic analog clockface!)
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
  // Stone columns & steps
  for (const cx of [-4.2, -1.8, 1.8, 4.2]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.2, 12), new THREE.MeshStandardMaterial({ color: '#f2ece0', roughness: 0.6 }));
    col.position.set(cx, 2.6, -10.8); hall.add(col);
  }
  const steps = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.55, 2.4), new THREE.MeshStandardMaterial({ color: '#cfc7b8', roughness: 0.78 }));
  steps.position.set(0, 0.275, -10.4); hall.add(steps);
  town.add(hall);

  // Flanking Colorful Town Houses (left & right avenues — makes aerial drone look ALIVE!)
  town.add(makeHouse(-13.5, -11, 6.2, 6.2, 5.6, '#f2d0a7', '#9e4738', 0.28));
  town.add(makeHouse(-14.5, -2.5, 6.4, 5.4, 5.4, '#c7dced', '#3b5878', Math.PI / 2));
  town.add(makeHouse(-14.5, 6.5, 6.0, 5.8, 5.4, '#f5e2b8', '#8d4834', Math.PI / 2));
  town.add(makeHouse(13.5, -11, 6.2, 6.4, 5.6, '#e8c4c4', '#4d4c6e', -0.28));
  town.add(makeHouse(14.5, -2.5, 6.4, 5.6, 5.4, '#d9e5c5', '#7c4832', -Math.PI / 2));
  town.add(makeHouse(14.5, 6.5, 6.0, 5.2, 5.4, '#f0d8be', '#3e546d', -Math.PI / 2));

  // Trees, Streetlamps & Park Benches framing the sunlit square
  for (const [tx, tz, sc] of [[-9.2, -8.5, 1.15], [9.2, -8.5, 1.2], [-10.0, 2.0, 1.0], [10.0, 2.0, 1.05], [-9.4, 11.0, 1.1], [9.4, 11.0, 1.0]]) {
    town.add(makeTree(tx, tz, sc));
  }
  for (const [lx, lz] of [[-6.8, -6.5], [6.8, -6.5], [-6.8, 3.5], [6.8, 3.5]]) town.add(makeLampPost(lx, lz));
  town.add(makeBench(-7.5, -1.8, Math.PI / 2));
  town.add(makeBench(7.5, -1.8, -Math.PI / 2));

  // Cozy Sidewalk Cafe Table for King Tuna Cat's $0.25 paw slap!
  const cafeGrp = new THREE.Group(); cafeGrp.name = 'CafeTable';
  const tblTop = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.16, 24), new THREE.MeshStandardMaterial({ color: '#f2eadc', roughness: 0.45 }));
  tblTop.position.set(0, 0.96, 0.85); tblTop.castShadow = true; tblTop.receiveShadow = true; cafeGrp.add(tblTop);
  const tblLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.96, 12), new THREE.MeshStandardMaterial({ color: '#3b4250', metalness: 0.6, roughness: 0.4 }));
  tblLeg.position.set(0, 0.48, 0.85); cafeGrp.add(tblLeg);
  cafeGrp.visible = false;
  town.add(cafeGrp);
  SETS.cafeTable = cafeGrp;

  scene.add(town);
  SETS.town = town;

  // --- SET 2: GARY'S COZY DETAILED HOME BEDROOM (ACT 2: GARY FIRST, $0 VS BOT!) ---
  const home = new THREE.Group(); home.name = 'Set_Home';
  const hFloor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.58 }));
  hFloor.rotation.x = -Math.PI / 2; hFloor.receiveShadow = true; hFloor.name = 'Floor_HomeWood'; home.add(hFloor);

  // Soft Woven Patterned Bedroom Rug
  const rug = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.04, 4.6), new THREE.MeshStandardMaterial({ color: '#3d5878', roughness: 0.92 }));
  rug.position.set(0, 0.02, 0.4); rug.receiveShadow = true; home.add(rug);
  const rugBorder = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.05, 3.8), new THREE.MeshStandardMaterial({ color: '#d8c5a3', roughness: 0.90 }));
  rugBorder.position.set(0, 0.024, 0.4); home.add(rugBorder);

  // Warm Plaster Bedroom Walls + White Baseboard Trim
  const wallMat = new THREE.MeshStandardMaterial({ color: '#f0e6d6', roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55 });
  const backW = new THREE.Mesh(new THREE.BoxGeometry(14, 8.5, 0.35), wallMat); backW.position.set(0, 4.25, -4.4); backW.receiveShadow = true; home.add(backW);
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.35, 8.5, 14), wallMat); leftW.position.set(-5.8, 4.25, 1.5); home.add(leftW);
  const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.35, 8.5, 14), wallMat); rightW.position.set(5.8, 4.25, 1.5); home.add(rightW);
  const baseB = new THREE.Mesh(new THREE.BoxGeometry(14, 0.34, 0.42), trimMat); baseB.position.set(0, 0.17, -4.35); home.add(baseB);

  // Sunlit Bedroom Window Looking Out Over Golden Town Sky!
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.7, 0.18), trimMat); winFrame.position.set(0.0, 4.4, -4.18); home.add(winFrame);
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.3), new THREE.MeshBasicMaterial({ map: makeSkyDomeTex('#5aa2e8', '#a8d6fa', '#ffdca8') }));
  winGlass.position.set(0.0, 4.4, -4.08); home.add(winGlass);
  const winMulH = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.10, 0.22), trimMat); winMulH.position.set(0.0, 4.4, -4.08); home.add(winMulH);
  const winMulV = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.4, 0.22), trimMat); winMulV.position.set(0.0, 4.4, -4.08); home.add(winMulV);
  // Warm Curtains flanking window
  const curtMat = new THREE.MeshStandardMaterial({ color: '#42618a', roughness: 0.85 });
  for (const cx of [-1.85, 1.85]) {
    const cu = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.2, 0.24), curtMat); cu.position.set(cx, 4.2, -4.02); home.add(cu);
  }

  // Cozy Bed (Right Back Corner — x=+3.3, z=-2.6)
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.72, 2.5), new THREE.MeshStandardMaterial({ color: '#7a5130', roughness: 0.72 }));
  bedFrame.position.set(3.4, 0.36, -2.5); bedFrame.castShadow = true; home.add(bedFrame);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.38, 2.3), new THREE.MeshStandardMaterial({ color: '#3b649c', roughness: 0.85 }));
  mattress.position.set(3.4, 0.88, -2.5); home.add(mattress);
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 1.35), new THREE.MeshStandardMaterial({ color: '#f7f5f0', roughness: 0.82 }));
  pillow.position.set(4.25, 1.15, -2.5); home.add(pillow);

  // Study Desk + Warm Glowing Brass Desk Lamp (Left Back Corner — x=-3.3, z=-2.8)
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 1.5), new THREE.MeshStandardMaterial({ color: '#8a5d38', roughness: 0.62 }));
  deskTop.position.set(-3.3, 1.65, -2.9); deskTop.castShadow = true; home.add(deskTop);
  for (const dx of [-4.6, -2.0]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.65, 1.35), new THREE.MeshStandardMaterial({ color: '#6b4528', roughness: 0.72 }));
    leg.position.set(dx, 0.825, -2.9); home.add(leg);
  }
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.10, 12), new THREE.MeshStandardMaterial({ color: '#d4a648', metalness: 0.7, roughness: 0.3 }));
  lampBase.position.set(-2.6, 1.78, -3.1); home.add(lampBase);
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.85, 8), new THREE.MeshStandardMaterial({ color: '#d4a648', metalness: 0.7, roughness: 0.3 }));
  lampStem.position.set(-2.6, 2.22, -3.1); home.add(lampStem);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.45, 14), new THREE.MeshBasicMaterial({ color: '#ffe5a8' }));
  lampShade.position.set(-2.6, 2.75, -3.1); home.add(lampShade);

  // Bookshelf with Colorful Books + Minimalist Geometric Wall Art (ZERO TEXT!)
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.6, 0.65), new THREE.MeshStandardMaterial({ color: '#784e2e', roughness: 0.74 }));
  shelf.position.set(-4.6, 1.8, -0.4); home.add(shelf);
  const bookCols = ['#d94e4e', '#4682b4', '#e0a838', '#48a868', '#8a56ac'];
  for (let s = 0; s < 3; s++) {
    for (let k = 0; k < 5; k++) {
      const bk = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.42), new THREE.MeshStandardMaterial({ color: bookCols[(s + k) % 5], roughness: 0.7 }));
      bk.position.set(-4.35, 0.7 + s * 1.05, -0.8 + k * 0.22); home.add(bk);
    }
  }
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 2.05), new THREE.MeshBasicMaterial({ map: makePixelArtPosterTex() }));
  poster.position.set(3.2, 4.3, -4.18); home.add(poster);

  home.visible = false;
  scene.add(home);
  SETS.home = home;

  // --- SET 3: OPEN-AIR TOWN SQUARE PAVILION STAGE (AUTHENTIC TOWN SETTING — ZERO TEXT LABELS!) ---
  const stage = new THREE.Group(); stage.name = 'Set_Stage';
  const stCobble = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.65 }));
  stCobble.rotation.x = -Math.PI / 2; stCobble.receiveShadow = true; stCobble.name = 'Floor_StageCobble'; stage.add(stCobble);

  // Elevated Carved Stone Pavilion Platform + Warm Timber Pillars & String Lights
  const plat = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.45, 7.6), new THREE.MeshStandardMaterial({ color: '#d8d2c6', roughness: 0.68 }));
  plat.position.set(0, -0.225, -0.4); plat.receiveShadow = true; plat.name = 'Floor_Pavilion'; stage.add(plat);

  // Clean Minimalist Slate Player Podiums (Left Gary / Right Briggs — zero neon clutter!)
  const makePod = (x, accentCol) => {
    const pg = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.96, 0.85), new THREE.MeshStandardMaterial({ color: '#242c3c', roughness: 0.42, metalness: 0.35 }));
    b.position.set(x, 0.48, 0.88); pg.add(b);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.06, 0.88), new THREE.MeshBasicMaterial({ color: accentCol }));
    bar.position.set(x, 0.96, 0.88); pg.add(bar);
    return pg;
  };
  SETS.podLeft = makePod(-3.1, '#58d5ff');
  SETS.podRight = makePod(3.1, '#f5a642');
  stage.add(SETS.podLeft); stage.add(SETS.podRight);

  // Stone Balustrade Rail behind stage + Dusk Town Buildings & Trees behind it!
  const bal = new THREE.Mesh(new THREE.BoxGeometry(16, 1.45, 0.45), new THREE.MeshStandardMaterial({ color: '#cfc7b8', roughness: 0.72 }));
  bal.position.set(0, 0.725, -4.6); stage.add(bal);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.16, 0.56), new THREE.MeshStandardMaterial({ color: '#ebe4d6', roughness: 0.62 }));
  cap.position.set(0, 1.52, -4.6); stage.add(cap);

  // Warm Timber Pavilion Arch Columns + Warm Cafe String Bulbs Overhead
  const timber = new THREE.MeshStandardMaterial({ color: '#5e3f27', roughness: 0.74 });
  for (const px of [-6.2, 6.2]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.46, 7.6, 0.46), timber);
    col.position.set(px, 3.8, -4.2); stage.add(col);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.38, 0.48), timber);
  beam.position.set(0, 7.6, -4.2); stage.add(beam);
  for (let i = -5; i <= 5; i++) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), new THREE.MeshBasicMaterial({ color: '#ffe7a8' }));
    bulb.position.set(i * 1.15, 7.22 - Math.cos(i * 0.25) * 0.28, -4.1);
    stage.add(bulb);
  }

  // Authentic Dusk Town Houses & Trees Surrounding the Pavilion Square!
  stage.add(makeHouse(-10.5, -13.5, 6.4, 6.6, 5.4, '#c8b8a8', '#523b38', 0.25));
  stage.add(makeHouse(0.0, -15.5, 8.6, 7.8, 5.8, '#d4c8b8', '#424e68', 0.0));
  stage.add(makeHouse(10.5, -13.5, 6.4, 6.4, 5.4, '#bcc6d4', '#5c3c36', -0.25));
  stage.add(makeTree(-8.4, -7.8, 1.1));
  stage.add(makeTree(8.4, -7.8, 1.1));
  stage.add(makeLampPost(-6.5, -6.2));
  stage.add(makeLampPost(6.5, -6.2));

  // Subtle Running Energy Sparks & Golden Victory Confetti
  for (let i = 0; i < 20; i++) {
    const sp = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.75, 0.06),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#58d5ff' : '#ffd573', transparent: true, opacity: 0.75 }),
    );
    sp.name = 'VFX_Spark';
    sp.userData = { x: ((i * 1.87) % 10) - 5, z: -2.2 - (i % 4) * 0.9, spd: 3.4 + (i % 4) * 1.2, ph: i * 0.51 };
    sp.visible = false; stage.add(sp); runningSparks.push(sp);
  }
  const confCols = ['#ffd248', '#58d5ff', '#58f09c', '#ff6e9a', '#ffffff'];
  for (let i = 0; i < 40; i++) {
    const cf = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.13), new THREE.MeshBasicMaterial({ color: confCols[i % 5], side: THREE.DoubleSide }));
    cf.name = 'VFX_Confetti';
    cf.userData = { x: ((i * 2.17) % 9) - 4.5, z: ((i * 1.31) % 5) - 2.5, spd: 1.7 + (i % 5) * 0.45, ph: i * 0.7 };
    cf.visible = false; stage.add(cf); confettiMeshes.push(cf);
  }

  auraCyan = createPowerAuraVFX({ preset: 'cyan', scale: 0.56 });
  auraCyan.group.traverse((o) => { o.name = 'VFX_Aura'; });
  auraCyan.group.visible = false; stage.add(auraCyan.group);

  auraGold = createPowerAuraVFX({ preset: 'gold', scale: 0.66 });
  auraGold.group.traverse((o) => { o.name = 'VFX_Aura'; });
  auraGold.group.visible = false; stage.add(auraGold.group);

  stage.visible = false;
  scene.add(stage);
  SETS.stage = stage;
}

// =============================================================================
// PROFESSIONAL CONTAINER-LESS EDITORIAL UI (ZERO TEXT CONTAINERS / ZERO NEON BOXES!)
// =============================================================================

/** Clean floating editorial typography — NO box, NO neon border, crisp on bright daylight OR dusk! */
function drawEditorialStat(name, amount, accent, x, y, align = 'center', alpha = 1.0) {
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.translate(x, y);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.58)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 3;

  // Minimalist tracked uppercase character eyebrow
  ctx.font = '800 26px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.strokeStyle = 'rgba(12, 16, 28, 0.85)'; ctx.lineWidth = 5;
  ctx.strokeText(name.toUpperCase(), 0, -34);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(name.toUpperCase(), 0, -34);

  // Clean bold US Dollar hero numeral
  ctx.font = '900 72px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.strokeStyle = 'rgba(12, 16, 28, 0.88)'; ctx.lineWidth = 8;
  ctx.strokeText(amount, 0, 22);
  ctx.fillStyle = amount === '$0' ? '#ffffff' : '#58f09c';
  ctx.fillText(amount, 0, 22);

  // Razor-thin minimalist accent underline (ZERO box!)
  const w = 136;
  const x0 = align === 'center' ? -w / 2 : (align === 'left' ? 0 : -w);
  ctx.shadowBlur = 0;
  ctx.fillStyle = accent;
  ctx.fillRect(x0, 62, w, 4);
  ctx.restore();
}

/** Refined floating comic emoticon icon (subtle soft shadow, no thick cartoon ring) */
function drawEmoticon(x, y, kind, t, scale = 1.0) {
  const bob = Math.sin(t * 8.5) * 6;
  const pulse = 1.0 + Math.sin(t * 11.0) * 0.05;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale * pulse, scale * pulse);
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 3;

  // Soft frosted circle chip
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;

  if (kind === 'sweat') {
    ctx.fillStyle = '#38b6ff';
    ctx.beginPath(); ctx.moveTo(0, -19); ctx.quadraticCurveTo(16, 4, 0, 18); ctx.quadraticCurveTo(-16, 4, 0, -19); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-4, 4, 3.5, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'laugh') {
    ctx.fillStyle = '#ffd042'; ctx.beginPath(); ctx.arc(0, 0, 23, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#1b2030'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(-8, -5, 5, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(8, -5, 5, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#3a1622'; ctx.beginPath(); ctx.arc(0, 5, 10, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#3dc8ff'; ctx.beginPath(); ctx.arc(-18, 2, 4.5, 0, Math.PI * 2); ctx.arc(18, 2, 4.5, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'rage') {
    ctx.strokeStyle = '#ef3248'; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      ctx.beginPath(); ctx.moveTo(sx * 15, sy * 5); ctx.quadraticCurveTo(sx * 6, sy * 6, sx * 5, sy * 15); ctx.stroke();
    }
  } else if (kind === 'bolt') {
    ctx.fillStyle = '#00c8ff';
    ctx.beginPath(); ctx.moveTo(5, -20); ctx.lineTo(-12, 2); ctx.lineTo(0, 2); ctx.lineTo(-7, 20); ctx.lineTo(13, -4); ctx.lineTo(2, -4); ctx.closePath(); ctx.fill();
  } else if (kind === 'panic') {
    ctx.fillStyle = '#ef3248'; ctx.font = '900 34px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!!', 0, 2);
  } else if (kind === 'quarter') {
    ctx.fillStyle = '#dce4f0'; ctx.strokeStyle = '#7c8ca4'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1b2436'; ctx.font = '900 18px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('25¢', 0, 1);
  } else if (kind === 'money') {
    ctx.fillStyle = '#25b864';
    ctx.beginPath(); ctx.roundRect(-21, -13, 42, 26, 6); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 22px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('$', 0, 1);
  }
  ctx.restore();
}

function drawSpeedLines(t, col = '#ffffff', alpha = 0.28, yStart = 0, yHeight = H) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, yStart, W, yHeight); ctx.clip();
  ctx.strokeStyle = col; ctx.globalAlpha = alpha;
  const cx = W / 2, cy = yStart + yHeight / 2;
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2 + Math.sin(t * 14 + i) * 0.03;
    const r0 = 310 + ((i * 37 + Math.floor(t * 220)) % 140);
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

function drawKaraokeCaptions(t, yCenter = 1525) {
  let active = null;
  for (const ch of CAP_CHUNKS) {
    if (t >= ch[0].start - 0.04 && t <= ch[ch.length - 1].end + 0.14) { active = ch; break; }
  }
  if (!active) return;

  const fullText = active.map((w) => w.text).join(' ');
  const wordGap = 16;
  let fontSize = 62;
  ctx.font = `900 ${fontSize}px "Trebuchet MS", "Arial Black", sans-serif`;
  while (ctx.measureText(fullText).width + wordGap * Math.max(0, active.length - 1) > W - 160 && fontSize > 40) {
    fontSize -= 3;
    ctx.font = `900 ${fontSize}px "Trebuchet MS", "Arial Black", sans-serif`;
  }

  const spaceW = ctx.measureText(' ').width + wordGap;
  const widths = active.map((w) => ctx.measureText(w.text).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + spaceW * (active.length - 1);
  let curX = (W - totalW) / 2;

  ctx.save();
  ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  for (let i = 0; i < active.length; i++) {
    const w = active[i];
    const isAct = t >= w.start - 0.02 && t <= w.end + 0.08;
    const sc = isAct ? 1.11 : 1.0;
    ctx.save();
    ctx.translate(curX + widths[i] / 2, yCenter);
    ctx.scale(sc, sc);
    ctx.font = `900 ${fontSize}px "Trebuchet MS", "Arial Black", sans-serif`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(8, 12, 22, 0.94)';
    ctx.lineWidth = Math.round(fontSize * 0.22);
    ctx.strokeText(w.text, 0, 0);
    ctx.fillStyle = isAct ? '#ffd84d' : '#ffffff';
    ctx.fillText(w.text, 0, 0);
    ctx.restore();
    curX += widths[i] + spaceW;
  }
  ctx.restore();
}

// Smooth zoom-in -> zoom-left helper for character montage beats!
function evalZoomThenLeft(localU, basePos, targetPos) {
  // First 68%: smooth zoom IN toward character; Final 32%: smooth cinematic pan/glide LEFT!
  if (localU < 0.68) {
    const z = easeIO(localU / 0.68);
    camera.position.set(
      lerp(basePos[0] + 0.55, basePos[0], z),
      lerp(basePos[1] + 0.25, basePos[1], z),
      lerp(basePos[2] + 2.2, basePos[2], z),
    );
    lastFocusPt.set(targetPos[0], targetPos[1], targetPos[2]);
  } else {
    const p = easeIO((localU - 0.68) / 0.32);
    camera.position.set(
      lerp(basePos[0], basePos[0] - 4.2, p),
      lerp(basePos[1], basePos[1] + 0.15, p),
      lerp(basePos[2], basePos[2] - 0.9, p),
    );
    lastFocusPt.set(lerp(targetPos[0], targetPos[0] - 3.6, p), targetPos[1], targetPos[2]);
  }
  camera.lookAt(lastFocusPt);
}

// =============================================================================
// SIM LOOKUP HELPERS
// =============================================================================

function getSimFrame(simObj, localT) {
  const arr = simObj.frames;
  return arr[clamp(Math.floor(localT * (simObj.fps || 30)), 0, arr.length - 1)];
}

function getTourneyFrame(t) {
  const ts = MATCHES.tournament1v1;
  const swVt = ts.switchMatchVt;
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
  return ts.frames[clamp(Math.floor(mvt * 30), 0, ts.frames.length - 1)];
}

// =============================================================================
// MASTER GARY-FIRST TIMELINE CHOREOGRAPHY
// =============================================================================

function hideAll() {
  for (const k of Object.keys(CHARS)) CHARS[k].root.visible = false;
  for (const k of Object.keys(PHONES)) PHONES[k].visible = false;
  SETS.town.visible = false;
  SETS.home.visible = false;
  SETS.stage.visible = false;
  SETS.cafeTable.visible = false;
  auraCyan.group.visible = false;
  auraGold.group.visible = false;
  homeLampLight.intensity = 0.0;
  for (const sp of runningSparks) sp.visible = false;
  for (const cf of confettiMeshes) cf.visible = false;
  currentActiveChars = [];
}

function placeChar(key, x, y, z, rotY, faceKey) {
  const c = CHARS[key];
  c.root.visible = true;
  c.root.position.set(x, y, z);
  c.root.rotation.set(0, rotY, 0);
  if (faceKey) c.setFace(faceKey);
  currentActiveChars.push(c);
  return c;
}

function updateSceneAt(t) {
  hideAll();
  const s1 = SEG.s01_drone_hook, s2 = SEG.s02_gary_home_bot, s3 = SEG.s03_gary_play_loss;
  const s4 = SEG.s04_town_compare_1, s5 = SEG.s05_town_compare_2, s6 = SEG.s06_briggs_bully;
  const s7 = SEG.s07_match_phase1, drop = SEG.drop_reveal;
  const s8 = SEG.s08_bot_truth, s9 = SEG.s09_slomo_godly, s10 = SEG.s10_victory;

  const isSplitHighlight = t >= s7.start && t < (s10.start + 1.35);
  let overlayJob = null;

  camera.fov = isSplitHighlight ? 35 : 54;
  camera.aspect = isSplitHighlight ? (W / TOP_H) : (W / H);
  camera.updateProjectionMatrix();

  if (t < s2.start) {
    // --- ACT 1: "IN THIS TOWN" SUNLIT AERIAL DRONE INTRO! ---
    SETS.town.visible = true;
    skyDomeMesh.material = skyDayMat;
    scene.fog = new THREE.FogExp2('#c6dff5', 0.0085);
    hemi.intensity = 1.15; sunLight.intensity = 1.95;

    // Lively townspeople playing in sunlit plaza with TWO-HAND phone grips!
    const y = placeChar('yellow', -3.2, 0, 2.0, 0.35, 'yellow_casual_grin');
    y.poseTwoHandPhone(t, 0.7, 'play'); attachPhoneBetweenHands(PHONES.yellow, y);
    const m = placeChar('mayor', 0.2, 0, -2.0, 0.0, 'sterling_proud_flex');
    m.poseTwoHandPhone(t + 0.5, 0.5, 'flex'); attachPhoneBetweenHands(PHONES.mayor, m);
    const b = placeChar('briggs', 3.4, 0, 1.8, -0.35, 'briggs_confident_pro');
    b.poseTwoHandPhone(t + 1.0, 0.9, 'flex'); attachPhoneBetweenHands(PHONES.briggs, b);

    // Sweeping aerial drone descent gliding over roofs, trees & clocktower into the plaza!
    const u = easeIO(clamp((t - s1.start) / Math.max(0.1, s2.start - s1.start)));
    camera.position.set(lerp(-4.8, 0.2, u), lerp(14.2, 3.8, u), lerp(23.5, 11.2, u));
    lastFocusPt.set(0.0, lerp(5.2, 2.0, u), lerp(-6.0, 0.5, u));
    camera.lookAt(lastFocusPt);

  } else if (t < s3.start) {
    // --- ACT 2A: GARY'S STORY FIRST — COZY HOME BEDROOM, $0, LOSING SINCE AGE 10 ---
    SETS.home.visible = true;
    scene.fog = new THREE.FogExp2('#e8d9c4', 0.012);
    hemi.intensity = 0.96; sunLight.intensity = 1.45; homeLampLight.intensity = 2.4;

    const g = placeChar('gary', -0.4, 0, 0.6, 0.16, 'gary_sad_penny');
    g.poseTwoHandPhone(t, 0.6, 'slump');
    attachPhoneBetweenHands(PHONES.gary, g, -0.26, 0.18);

    // Smooth camera push-in inside Gary's detailed bedroom (desk, lamp, bed, sunlit window!)
    const u = easeIO(clamp((t - s2.start) / Math.max(0.1, s3.start - s2.start)));
    camera.position.set(lerp(1.4, 0.4, u), lerp(3.4, 2.7, u), lerp(9.4, 7.2, u));
    lastFocusPt.set(-0.3, 2.05, 0.4);
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      drawEditorialStat('Gary', '$0', '#ff6470', W / 2, 235);
      drawEmoticon(245, 620, 'sweat', t, 1.12);
    };

  } else if (t < s4.start) {
    // --- ACT 2B: LIVE EMOTIONAL PLAYING AGAINST THE BOT AT HOME -> LOSING! ---
    SETS.home.visible = true;
    scene.fog = new THREE.FogExp2('#e4d4be', 0.012);
    hemi.intensity = 0.94; sunLight.intensity = 1.40; homeLampLight.intensity = 2.6;

    const lt = clamp(t - s3.start, 0, MATCHES.garyLosses.duration - 0.05);
    const lf = getSimFrame(MATCHES.garyLosses, lt);

    const g = placeChar('gary', -1.55, 0, 0.9, 0.30, lf.p1.over ? 'gary_sad_penny' : 'gary_clumsy_sweat');
    g.poseTwoHandPhone(t, lf.p1.over ? 0.3 : 2.0, 'slump');
    attachPhoneBetweenHands(PHONES.gary, g, -0.22, 0.18);

    // Slight tension zoom-in + subtle shake when K.O. hits!
    const u = easeIO(clamp((t - s3.start) / Math.max(0.1, s4.start - s3.start)));
    const shake = (lf.p1.over && lt < 6.8) ? Math.sin(t * 70) * 0.06 : 0;
    camera.position.set(0.35 + shake, 2.65, lerp(8.4, 7.5, u));
    lastFocusPt.set(-0.6, 1.95, 0.9);
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      drawEditorialStat('Gary', '$0', '#ff6470', 270, 235);
      drawEmoticon(175, 595, lf.p1.over ? 'panic' : 'sweat', t, 1.15);
      // Clean container-less live gameplay vs Bot (NO spoiler label — just "VS BOT"!)
      drawBlockSpinBoard(ctx, lf.p1, lf.t, {
        x: 545, y: 655, cellSize: 28, accent: '#ff5268', label: 'GARY',
        subBadge: 'VS BOT', dollarStr: '$0', showNext: true, showGarbage: true,
      });
    };

  } else if (t < SYNC.t_cat_quarter - 0.35) {
    // --- ACT 3A: SIR YELLOW MAN ($120) — SMOOTH ZOOM IN -> ZOOM LEFT TRANSITION! ---
    SETS.town.visible = true;
    skyDomeMesh.material = skyDayMat;
    scene.fog = new THREE.FogExp2('#c6dff5', 0.0085);
    hemi.intensity = 1.15; sunLight.intensity = 1.95;

    const y = placeChar('yellow', 0, 0, 1.2, 0.14, 'yellow_hype_win');
    y.poseTwoHandPhone(t, 1.2, 'flex');
    attachPhoneBetweenHands(PHONES.yellow, y, -0.18, 0.18);

    const u = clamp((t - s4.start) / Math.max(0.1, (SYNC.t_cat_quarter - 0.35) - s4.start));
    evalZoomThenLeft(u, [0.4, 2.65, 7.6], [0, 2.1, 1.2]);

    overlayJob = () => {
      const a = u > 0.78 ? (1 - (u - 0.78) / 0.22) : 1;
      drawEditorialStat('Sir Yellow Man', '$120', '#58f09c', W / 2, 240, 'center', a);
      if (u < 0.76) drawEmoticon(795, 595, 'money', t, 1.15);
    };

  } else if (t < s5.start) {
    // --- ACT 3B: KING TUNA CAT ($0.25 QUARTER!) — SMOOTH ZOOM IN -> ZOOM LEFT! ---
    SETS.town.visible = true;
    SETS.cafeTable.visible = true;
    skyDomeMesh.material = skyDayMat;
    scene.fog = new THREE.FogExp2('#c6dff5', 0.0085);

    const beatDur = Math.max(0.1, s5.start - (SYNC.t_cat_quarter - 0.35));
    const catT = clamp(t - (SYNC.t_cat_quarter - 0.35), 0, 3.4);
    const u = clamp((t - (SYNC.t_cat_quarter - 0.35)) / beatDur);
    const pawSlap = snap(catT, 0.90, 0.18);

    const cat = CHARS.kingTuna;
    cat.root.visible = true;
    cat.root.position.set(-0.35, 1.04, 0.72);
    cat.root.rotation.set(0, 0.28, 0);
    cat.setFace(catT > 1.05 ? 'cat_smug_quarter' : 'cat_derpy_paw');
    cat.pawFR.rotation.x = catT < 0.85 ? -0.95 : lerp(-0.95, 0.22, pawSlap);
    cat.tail.rotation.y = Math.sin(t * 7.0) * 0.36;
    currentActiveChars.push(cat);

    PHONES.cat.visible = true;
    PHONES.cat.position.set(0.58, 1.22, 1.32);
    PHONES.cat.rotation.set(-0.90, -0.32, 0.16);

    evalZoomThenLeft(u, [0.35, 3.05, 6.2], [0.0, 1.85, 0.85]);

    overlayJob = () => {
      const f = getSimFrame(MATCHES.catQuarter, catT);
      const a = u > 0.80 ? (1 - (u - 0.80) / 0.20) : 1;
      drawEditorialStat('King Tuna', catT > 1.05 ? '$0.25' : '$0', '#ffbe44', W / 2, 235, 'center', a);
      if (catT > 1.05 && u < 0.80) drawEmoticon(790, 560, 'quarter', t, 1.20);
      if (u < 0.82) {
        drawBlockSpinBoard(ctx, f.p1, f.t, {
          x: 622, y: 805, cellSize: 22, accent: '#ff9e44', label: 'KING TUNA',
          subBadge: '', dollarStr: catT > 1.05 ? '$0.25' : '$0', showNext: false, showGarbage: false,
        });
      }
    };

  } else if (t < SYNC.t_briggs_flex) {
    // --- ACT 3C: MAYOR STERLING ($5,000) — SMOOTH ZOOM IN -> ZOOM LEFT! ---
    SETS.town.visible = true;
    skyDomeMesh.material = skyDayMat;
    scene.fog = new THREE.FogExp2('#c6dff5', 0.0085);

    const m = placeChar('mayor', 0, 0, -5.5, -0.10, 'sterling_proud_flex');
    m.poseTwoHandPhone(t, 0.8, 'flex');
    attachPhoneBetweenHands(PHONES.mayor, m, -0.18, 0.18);

    const u = clamp((t - s5.start) / Math.max(0.1, SYNC.t_briggs_flex - s5.start));
    evalZoomThenLeft(u, [-0.5, 2.75, 1.8], [0, 2.15, -5.5]);

    overlayJob = () => {
      const a = u > 0.78 ? (1 - (u - 0.78) / 0.22) : 1;
      drawEditorialStat('Mayor Sterling', '$5,000', '#ffd248', W / 2, 240, 'center', a);
      if (u < 0.76) drawEmoticon(285, 595, 'money', t, 1.12);
    };

  } else if (t < SYNC.t_tom_pro) {
    // --- ACT 3D: RICH BOY BRIGGS ($25,000) — SMOOTH ZOOM IN -> ZOOM LEFT! ---
    SETS.town.visible = true;
    skyDomeMesh.material = skyDayMat;
    scene.fog = new THREE.FogExp2('#c6dff5', 0.0085);

    const b = placeChar('briggs', 0, 0, 1.5, 0.16, 'briggs_confident_pro');
    b.poseTwoHandPhone(t * 1.2, 1.3, 'flex');
    attachPhoneBetweenHands(PHONES.briggs, b, -0.18, 0.18);

    const u = clamp((t - SYNC.t_briggs_flex) / Math.max(0.1, SYNC.t_tom_pro - SYNC.t_briggs_flex));
    evalZoomThenLeft(u, [0.6, 2.7, 8.8], [0, 2.15, 1.5]);

    overlayJob = () => {
      const a = u > 0.78 ? (1 - (u - 0.78) / 0.22) : 1;
      drawEditorialStat('Briggs', '$25,000', '#c77dff', W / 2, 240, 'center', a);
      if (u < 0.76) drawEmoticon(805, 590, 'money', t, 1.18);
    };

  } else if (t < s6.start) {
    // --- ACT 3E: PRO LEGEND COMMANDER TOM ($100,000) AT DUSK TOWN PAVILION! ---
    SETS.stage.visible = true;
    SETS.podLeft.visible = false; SETS.podRight.visible = false;
    skyDomeMesh.material = skyDuskMat;
    scene.fog = new THREE.FogExp2('#3a3e60', 0.009);
    hemi.intensity = 1.02; sunLight.intensity = 1.65;

    const tm = placeChar('tom', 0, 0, 1.2, 0.0, 'tom_stoic_pro');
    tm.poseTwoHandPhone(t * 0.8, 0.7, 'focused');
    attachPhoneBetweenHands(PHONES.tom, tm, -0.20, 0.18);
    auraGold.group.visible = true; auraGold.group.position.set(0, 0, 0.45); auraGold.update(t, 0.78);

    const u = clamp((t - SYNC.t_tom_pro) / Math.max(0.1, s6.start - SYNC.t_tom_pro));
    evalZoomThenLeft(u, [0.0, 2.75, 8.4], [0, 2.15, 1.2]);

    overlayJob = () => {
      const a = u > 0.80 ? (1 - (u - 0.80) / 0.20) : 1;
      drawEditorialStat('Commander Tom', '$100,000', '#ffd248', W / 2, 240, 'center', a);
    };

  } else if (t < s7.start) {
    // --- ACT 3F: BRIGGS BULLIES ZERO-DOLLAR GARY IN TOWN SQUARE! ---
    SETS.town.visible = true;
    skyDomeMesh.material = skyDuskMat;
    scene.fog = new THREE.FogExp2('#4a4c6e', 0.009);
    hemi.intensity = 1.05; sunLight.intensity = 1.70;

    const g = placeChar('gary', -1.65, 0, 1.2, 0.52, 'gary_nervous');
    g.poseTwoHandPhone(t, 0.4, 'slump');
    attachPhoneBetweenHands(PHONES.gary, g, -0.24, 0.16);

    const b = placeChar('briggs', 1.55, 0, 1.2, -0.58, 'briggs_laugh_mock');
    b.poseTwoHandPhone(t, 1.1, 'flex');
    attachPhoneBetweenHands(PHONES.briggs, b, -0.18, 0.16);

    const u = easeIO(clamp((t - s6.start) / Math.max(0.1, s7.start - s6.start)));
    camera.position.set(lerp(0.6, -0.2, u), 2.8, lerp(9.6, 8.4, u));
    lastFocusPt.set(0.0, 2.1, 1.2);
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      drawEmoticon(805, 575, 'laugh', t, 1.22);
      drawEmoticon(255, 600, 'rage', t, 1.12);
    };

  } else if (isSplitHighlight) {
    // =========================================================================
    // ACT 4 & 5: 22% TOP 3D TOWN PAVILION STAGE / 78% CLEAN MINIMALIST 1v1!
    // =========================================================================
    SETS.stage.visible = true;
    SETS.podLeft.visible = true; SETS.podRight.visible = true;
    skyDomeMesh.material = skyDuskMat;
    const isDrop = t >= drop.start && t < drop.end;
    const isPhase2 = t >= drop.end;
    const tf = getTourneyFrame(t);
    const isSlomo = tf.speed < 0.82;

    scene.fog = new THREE.FogExp2(isDrop ? '#141a2c' : '#2a3350', 0.010);
    hemi.intensity = isDrop ? 0.78 : 1.08;
    sunLight.intensity = isDrop ? 1.15 : 1.65;

    const gFace = isDrop ? 'gary_locked_in' : (isPhase2 ? 'gary_fierce_focus' : 'gary_nervous');
    const bFace = tf.p2.over ? 'briggs_jaw_drop_shock' : (isPhase2 ? (tf.p2.danger ? 'briggs_panic_sweat' : 'briggs_confident_pro') : 'briggs_laugh_mock');

    // BOTH Gary & Briggs gripping their PurrfectPhones naturally with TWO HANDS!
    const g = placeChar('gary', -3.1, 0, 0.20, 0.16, gFace);
    g.poseTwoHandPhone(t, isPhase2 ? 2.1 : 0.9, isPhase2 ? 'focused' : 'play');
    attachPhoneBetweenHands(PHONES.gary, g, -0.20, 0.18);

    const b = placeChar('briggs', 3.1, 0, 0.20, -0.16, bFace);
    if (tf.p2.over) {
      b.poseShockDrop(t, SYNC.tourney_p2_end - 0.2);
      PHONES.briggs.visible = false;
    } else {
      b.poseTwoHandPhone(t, isPhase2 ? 1.8 : 1.5, 'play');
      attachPhoneBetweenHands(PHONES.briggs, b, -0.20, 0.18);
    }

    // Mayor Sterling & Commander Tom watching from Town Pavilion balustrade!
    const m = placeChar('mayor', -1.25, 0, -3.2, 0.06, tf.p2.over ? 'sterling_jaw_drop' : 'sterling_announcer_grin');
    m.resetPose();
    const tm = placeChar('tom', 1.25, 0, -3.2, -0.06, isPhase2 ? 'tom_impressed_salute' : 'tom_stoic_pro');
    tm.resetPose();

    if (isPhase2) {
      auraCyan.group.visible = true;
      auraCyan.group.position.set(-3.1, 0, -0.42);
      auraCyan.update(t, isSlomo ? 1.15 : 0.78);
      for (const sp of runningSparks) {
        sp.visible = true;
        sp.position.set(sp.userData.x, ((t * sp.userData.spd + sp.userData.ph) % 5.2), sp.userData.z);
      }
    }

    // Smooth camera push during silence drop & slow-mo!
    const camZ = isDrop ? 6.6 : (isSlomo ? 8.3 : 9.4);
    const camX = isDrop ? -2.7 : (isSlomo ? -0.8 : 0.0);
    camera.position.set(camX, 2.38, camZ);
    lastFocusPt.set(isDrop ? -3.1 : 0.0, 2.02, 0.0);
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      if (isPhase2 && isSlomo) drawSpeedLines(t, '#9eeeff', 0.24, 0, TOP_H);
      if (!isDrop) {
        drawEmoticon(102, 118, isPhase2 ? 'bolt' : 'sweat', t, 0.88);
        drawEmoticon(978, 118, tf.p2.over ? 'panic' : (isPhase2 ? 'sweat' : 'laugh'), t, 0.88);
      }

      // --- CLEAN MINIMALIST 78% BOTTOM ARENA (ZERO NEON BOXES / CONTAINERS!) ---
      ctx.fillStyle = '#0b0f18';
      ctx.fillRect(0, TOP_H, W, H - TOP_H);

      // Subtle hairline divider between Top 3D Stage & Bottom Gameplay
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(0, TOP_H, W, 2);

      // Clean floating slow-mo status line (ONLY appears on slow-mo or awakening — zero clunky header box!)
      if (isDrop || isSlomo) {
        ctx.save();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '800 22px "Trebuchet MS", "Segoe UI", sans-serif';
        ctx.fillStyle = isSlomo ? '#7de4ff' : 'rgba(255,255,255,0.85)';
        ctx.fillText(isDrop ? 'LOCKED IN' : `0.20×  •  ${tf.slomoLabel}`, W / 2, TOP_H + 30);
        ctx.restore();
      }

      // Smooth dynamic push-in zoom on 0.20x slow-mo peaks
      const zoom = isSlomo ? lerp(1.0, 1.05, (1.0 - tf.speed) / 0.8) : 1.0;
      const shMag = tf.flash ? 10 : (isSlomo ? 3 : 0);
      const sx = shMag * Math.sin(t * 95), sy = shMag * Math.cos(t * 112);

      ctx.save();
      ctx.beginPath(); ctx.rect(0, TOP_H + 46, W, H - TOP_H - 46); ctx.clip();
      ctx.translate(W / 2 + sx, TOP_H + 480 + sy);
      ctx.scale(zoom, zoom);
      ctx.translate(-W / 2, -(TOP_H + 480));

      const fmtMoney = (v) => v <= 0 ? '$0' : (v < 1 ? `$${v.toFixed(2)}` : `$${Math.round(v).toLocaleString()}`);
      const bY = TOP_H + 64;
      const cell = 38; // Massive 380x760 borderless frosted-glass playfields!
      const leftInfo = drawBlockSpinBoard(ctx, tf.p1, tf.simT, {
        x: 24, y: bY, cellSize: cell, accent: '#58d5ff', label: 'GARY',
        subBadge: isPhase2 ? 'NEO MASTER' : '',
        dollarStr: fmtMoney(tf.p1.dollars), showNext: true, showGarbage: true,
        isSlowMoFocus: isSlomo && tf.focusSide === 1,
      });
      const rightInfo = drawBlockSpinBoard(ctx, tf.p2, tf.simT, {
        x: 556, y: bY, cellSize: cell, accent: '#f5a642', label: 'BRIGGS',
        subBadge: '',
        dollarStr: fmtMoney(tf.p2.dollars), showNext: true, showGarbage: true,
        isSlowMoFocus: isSlomo && tf.focusSide === 2,
      });

      // Flying Luminous Garbage Attack Bolts arcing between wells!
      for (const bolt of tf.bolts) {
        const u = clamp((tf.simT - bolt.t0) / Math.max(0.05, bolt.dur));
        const x0 = bolt.from === 1 ? leftInfo.wellCenterX : rightInfo.wellCenterX;
        const x1 = bolt.to === 1 ? leftInfo.wellCenterX : rightInfo.wellCenterX;
        const y0 = leftInfo.wellCenterY - 40;
        const bx = lerp(x0, x1, u);
        const by = y0 - Math.sin(u * Math.PI) * 140;
        ctx.save();
        ctx.strokeStyle = bolt.color; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(lerp(x0, x1, Math.max(0, u - 0.16)), y0 - Math.sin(Math.max(0, u - 0.16) * Math.PI) * 140);
        ctx.lineTo(bx, by); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Minimalist container-less K.O. score ticker cleanly below boards
      ctx.save();
      ctx.font = '700 20px "Trebuchet MS", "Segoe UI", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(220, 232, 250, 0.62)';
      ctx.fillText(`SENT +${tf.p1.sent}    •    KO  ${tf.p1.kos} – ${tf.p2.kos}    •    SENT +${tf.p2.sent}`, W / 2, 1344);
      ctx.restore();

      // Countdown 3-2-1-GO! Overlay locked to exact GO word
      const goWord = SYNC.t_go_word || (s7.start + 0.65);
      if (t >= s7.start && t < goWord + 0.45) {
        const span = Math.max(0.4, goWord - s7.start);
        const dtG = t - s7.start;
        const txt = dtG < span * 0.34 ? '3' : (dtG < span * 0.68 ? '2' : (dtG < span ? '1' : 'GO!'));
        ctx.save();
        ctx.translate(W / 2, TOP_H + 460);
        ctx.font = 'italic 900 160px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.strokeStyle = 'rgba(8,12,22,0.92)'; ctx.lineWidth = 20;
        ctx.strokeText(txt, 0, 0);
        ctx.fillStyle = txt === 'GO!' ? '#58f09c' : '#ffd248';
        ctx.fillText(txt, 0, 0);
        ctx.restore();
      }

      // 2-Frame Manga Impact Flash right at peak slow-mo contact!
      if (tf.flash === 1) {
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.34)';
        ctx.fillRect(0, 0, W, H);
        drawSpeedLines(t, '#000000', 0.55, TOP_H, H - TOP_H);
        ctx.restore();
      }
    };

  } else {
    // --- ACT 6: PURE EPIC VICTORY IN OPEN-AIR TOWN PAVILION ($0 -> $100,000!) ---
    SETS.stage.visible = true;
    SETS.podLeft.visible = false; SETS.podRight.visible = false;
    skyDomeMesh.material = skyDuskMat;
    scene.fog = new THREE.FogExp2('#3a3e60', 0.0085);
    hemi.intensity = 1.12; sunLight.intensity = 1.80;

    const v0 = s10.start + 1.35;
    const g = placeChar('gary', 0.15, 0, 1.45, 0.0, 'gary_epic_grin');
    g.poseCheer(t);

    const b = placeChar('briggs', 2.25, 0, 0.5, -0.35, 'briggs_jaw_drop_shock');
    b.poseShockDrop(t, v0);
    const dropDt = Math.max(0, t - v0);
    const pY = Math.max(0.08, 1.85 - 9.2 * dropDt * dropDt);
    const bounce = dropDt > 0.44 ? Math.abs(Math.sin((dropDt - 0.44) * 14)) * 0.25 * Math.exp(-(dropDt - 0.44) * 4) : 0;
    PHONES.briggs.visible = true;
    PHONES.briggs.position.set(1.75 + Math.min(0.35, dropDt * 0.5), pY + bounce, 1.65);
    PHONES.briggs.rotation.set(Math.min(Math.PI / 2, dropDt * 3.4), 0.35, 0.4);

    const m = placeChar('mayor', -2.25, 0, 0.45, 0.35, 'sterling_jaw_drop');
    m.poseShockDrop(t, v0);

    const tm = placeChar('tom', -1.25, 0, -1.55, 0.18, 'tom_impressed_salute');
    tm.poseSalute();

    auraGold.group.visible = true; auraGold.group.position.set(0.15, 0, 0.65); auraGold.update(t, 0.80);
    for (const cf of confettiMeshes) {
      cf.visible = true;
      const cy = 9.0 - ((t * cf.userData.spd + cf.userData.ph) % 9.2);
      cf.position.set(cf.userData.x + Math.sin(t * 3 + cf.userData.ph) * 0.4, Math.max(0.1, cy), cf.userData.z);
      cf.rotation.set(t * 4, t * 3 + cf.userData.ph, t * 2);
    }

    const u = easeIO(clamp((t - v0) / Math.max(0.1, DUR - v0)));
    camera.position.set(lerp(-0.3, 0.25, u), 3.15, lerp(12.6, 11.2, u));
    lastFocusPt.set(0.0, 2.25, 0.4);
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      drawEditorialStat('Gary', '$100,000', '#ffd248', W / 2, 235);
      drawEmoticon(910, 620, 'panic', t, 1.08);
      drawEmoticon(170, 620, 'panic', t + 0.3, 1.08);
    };
  }

  return { isSplitHighlight, overlayJob };
}

// =============================================================================
// RENDER FRAME + GATE 2 DETAILS + RAYCASTER & ANTI-GHOST COLLISION GUARD
// =============================================================================

function renderFrame(t) {
  const { isSplitHighlight, overlayJob } = updateSceneAt(t);

  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, GW, GH);
  renderer.clear();

  if (isSplitHighlight) {
    renderer.setScissorTest(true);
    renderer.setViewport(0, GH - TOP_GH, GW, TOP_GH);
    renderer.setScissor(0, GH - TOP_GH, GW, TOP_GH);
    renderer.render(scene, camera);
    renderer.setScissorTest(false);
    ctx.fillStyle = '#0b0f18';
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(glCanvas, 0, 0, GW, TOP_GH, 0, 0, W, TOP_H);
  } else {
    renderer.render(scene, camera);
    ctx.drawImage(glCanvas, 0, 0, GW, GH, 0, 0, W, H);
  }

  if (overlayJob) overlayJob();
  drawKaraokeCaptions(t, isSplitHighlight ? 1485 : 1530);
}

function isWorldVisible(obj) {
  let cur = obj;
  while (cur) { if (!cur.visible) return false; cur = cur.parent; }
  return true;
}

window.auditCameraSightline = (t) => {
  updateSceneAt(t);
  scene.updateMatrixWorld(true);

  for (let i = 0; i < currentActiveChars.length; i++) {
    for (let j = i + 1; j < currentActiveChars.length; j++) {
      const a = currentActiveChars[i], b = currentActiveChars[j];
      const d = Math.hypot(a.root.position.x - b.root.position.x, a.root.position.z - b.root.position.z);
      if (d < 1.75) return { clear: false, reason: `GHOST_OVERLAP(${a.name}+${b.name} d=${d.toFixed(2)})` };
    }
  }

  const dir = new THREE.Vector3().subVectors(lastFocusPt, camera.position);
  const targetDist = dir.length();
  dir.normalize();
  const rc = new THREE.Raycaster(camera.position, dir, 0.25, Math.max(0.5, targetDist - 1.25));
  rc.camera = camera;
  const hits = rc.intersectObjects(scene.children, true);
  for (const h of hits) {
    if (!isWorldVisible(h.object)) continue;
    const nm = h.object.name || '';
    if (/ShadowDisc|Floor_|SkyDome|VFX_/i.test(nm)) continue;
    let p = h.object, isSubj = false;
    while (p) {
      if (/^Char_|^PurrfectPhone_|CafeTable/i.test(p.name || '')) { isSubj = true; break; }
      p = p.parent;
    }
    if (isSubj) continue;
    return { clear: false, hit: nm || 'Prop', dist: +h.distance.toFixed(2), targetDist: +targetDist.toFixed(2) };
  }
  return { clear: true, targetDist: +targetDist.toFixed(2) };
};

window.renderFrameJpg = (t, q = 0.90) => {
  renderFrame(t);
  return outCanvas.toDataURL('image/jpeg', q).split(',')[1];
};

window.renderDetailShot = (mode) => {
  hideAll();
  SETS.town.visible = true;
  skyDomeMesh.material = skyDayMat;
  scene.fog = null;
  hemi.intensity = 1.15; sunLight.intensity = 1.85;
  camera.fov = 44; camera.aspect = W / H; camera.updateProjectionMatrix();

  const map = {
    gary_twohand: () => {
      const c = placeChar('gary', 0, 0, 0, 0.14, 'gary_fierce_focus');
      c.poseTwoHandPhone(1.0, 1.0, 'focused'); attachPhoneBetweenHands(PHONES.gary, c, -0.20, 0.18);
      camera.position.set(0.3, 2.35, 4.4); lastFocusPt.set(0, 2.05, 0);
    },
    briggs_twohand: () => {
      const c = placeChar('briggs', 0, 0, 0, -0.14, 'briggs_laugh_mock');
      c.poseTwoHandPhone(0.8, 1.0, 'flex'); attachPhoneBetweenHands(PHONES.briggs, c, -0.18, 0.18);
      camera.position.set(-0.3, 2.35, 4.4); lastFocusPt.set(0, 2.05, 0);
    },
    sterling_twohand: () => {
      const c = placeChar('mayor', 0, 0, 0, 0.12, 'sterling_jaw_drop');
      c.poseTwoHandPhone(0.5, 0.6, 'flex'); attachPhoneBetweenHands(PHONES.mayor, c, -0.18, 0.18);
      camera.position.set(0.2, 2.40, 4.5); lastFocusPt.set(0, 2.10, 0);
    },
    tom_salute: () => {
      const c = placeChar('tom', 0, 0, 0, -0.10, 'tom_impressed_salute'); c.poseSalute();
      camera.position.set(-0.2, 2.45, 4.2); lastFocusPt.set(0, 2.20, 0);
    },
    yellow_twohand: () => {
      const c = placeChar('yellow', 0, 0, 0, 0.12, 'yellow_hype_win');
      c.poseTwoHandPhone(0.6, 1.0, 'flex'); attachPhoneBetweenHands(PHONES.yellow, c, -0.18, 0.18);
      camera.position.set(0.2, 2.40, 4.5); lastFocusPt.set(0, 2.10, 0);
    },
    cat_close: () => {
      SETS.cafeTable.visible = true;
      const cat = CHARS.kingTuna; cat.root.visible = true; cat.root.position.set(-0.25, 1.04, 0.72);
      cat.root.rotation.set(0, 0.25, 0); cat.setFace('cat_smug_quarter');
      PHONES.cat.visible = true; PHONES.cat.position.set(0.58, 1.24, 1.32); PHONES.cat.rotation.set(-0.75, -0.25, 0.12);
      camera.position.set(0.3, 2.55, 4.2); lastFocusPt.set(0.05, 1.85, 0.85);
    },
    home_room_wide: () => {
      SETS.town.visible = false; SETS.home.visible = true; homeLampLight.intensity = 2.4;
      const c = placeChar('gary', -0.4, 0, 0.6, 0.15, 'gary_sad_penny');
      c.poseTwoHandPhone(0.5, 0.5, 'slump'); attachPhoneBetweenHands(PHONES.gary, c, -0.24, 0.18);
      camera.position.set(0.8, 3.3, 9.6); lastFocusPt.set(0, 2.2, -1.0);
    },
    gary_side_temple: () => {
      const c = placeChar('gary', 0, 0, 0, Math.PI / 2 - 0.18, 'gary_locked_in'); c.resetPose();
      camera.position.set(0, 2.15, 4.4); lastFocusPt.set(0, 1.85, 0);
    },
    grounded_lineup: () => {
      placeChar('gary', -3.0, 0, 0, 0.08, 'gary_epic_grin').resetPose();
      placeChar('briggs', -1.0, 0, 0, 0.04, 'briggs_smug_bully').resetPose();
      placeChar('mayor', 1.0, 0, 0, -0.04, 'sterling_proud_flex').resetPose();
      placeChar('tom', 3.0, 0, 0, -0.08, 'tom_stoic_pro').resetPose();
      camera.position.set(0, 1.65, 14.4); lastFocusPt.set(0, 1.45, 0);
    },
  };
  if (map[mode]) map[mode]();
  camera.lookAt(lastFocusPt);
  return { clear: true };
};

window.renderDetailJpg = (mode, q = 0.92) => {
  window.renderDetailShot(mode);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, GW, GH);
  renderer.clear();
  renderer.render(scene, camera);
  ctx.drawImage(glCanvas, 0, 0, GW, GH, 0, 0, W, H);
  return outCanvas.toDataURL('image/jpeg', q).split(',')[1];
};

window.getGate2Picks = () => {
  const s1 = SEG.s01_drone_hook, s2 = SEG.s02_gary_home_bot, s3 = SEG.s03_gary_play_loss;
  const s4 = SEG.s04_town_compare_1, s5 = SEG.s05_town_compare_2, s6 = SEG.s06_briggs_bully;
  const s7 = SEG.s07_match_phase1, drop = SEG.drop_reveal;
  const s8 = SEG.s08_bot_truth, s9 = SEG.s09_slomo_godly, s10 = SEG.s10_victory;
  const sw = SYNC.slomo_windows || [];
  return {
    montage: [
      ['Town Aerial Drone', s1.start + 1.2],
      ['Gary Home Story $0', s2.start + 2.4],
      ['Gary Playing Bot Loss', s3.start + 3.2],
      ['Sir Yellow Zoom-In $120', s4.start + 1.5],
      ['King Tuna Cat $0.25', SYNC.t_cat_quarter + 1.2],
      ['Mayor Sterling $5k', s5.start + 1.2],
      ['Briggs $25k', SYNC.t_briggs_flex + 1.1],
      ['Commander Tom $100k', SYNC.t_tom_pro + 1.0],
      ['Briggs Bullies Gary', s6.start + 2.6],
    ],
    tournament: [
      ['3-2-1-GO Clean 22/78', SYNC.t_go_word + 0.08],
      ['Briggs Leads Phase 1', s7.start + 4.4],
      ['Silence Drop Locked In', drop.start + 0.25],
      ['NEO MASTER Truth', s8.start + 2.2],
      ['SlowMo 1 T-Spin Double', sw[0] ? sw[0][1] : s9.start + 3.8],
      ['Godly Rally Lasers', (s8.end + s9.end) * 0.5],
      ['SlowMo 2 B2B Quad', sw[1] ? sw[1][1] : s9.start + 6.6],
      ['SlowMo 3 K.O. Slam', sw[2] ? sw[2][1] : s10.start + 0.72],
      ['Town Pavilion Victory', s10.start + 3.6],
    ],
    details: [
      ['Gary Two-Hand Grip', 0, 'gary_twohand'],
      ['Briggs Two-Hand Grip', 0, 'briggs_twohand'],
      ['Sterling Two-Hand Grip', 0, 'sterling_twohand'],
      ['Commander Tom Salute', 0, 'tom_salute'],
      ['Sir Yellow Two-Hand', 0, 'yellow_twohand'],
      ['King Tuna Cafe Table', 0, 'cat_close'],
      ['Gary Bedroom Detail', 0, 'home_room_wide'],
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
      'gary_clumsy_sweat', 'gary_sad_penny', 'gary_nervous', 'gary_locked_in', 'gary_fierce_focus', 'gary_epic_grin',
      'briggs_smug_bully', 'briggs_laugh_mock', 'briggs_confident_pro', 'briggs_panic_sweat', 'briggs_jaw_drop_shock',
      'sterling_proud_flex', 'sterling_announcer_grin', 'sterling_jaw_drop',
      'tom_stoic_pro', 'tom_impressed_salute',
      'yellow_casual_grin', 'yellow_hype_win', 'yellow_shocked',
      'cat_derpy_paw', 'cat_smug_quarter',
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
    DUR = Number(voResp.duration || 94.0);
    for (const s of (voResp.segments || [])) SEG[s.id] = s;
    MATCHES = simResp;

    const findWordT = (sub, segId, fb) => {
      const hit = VO_WORDS.find((w) => w.seg === segId && w.text.toLowerCase().includes(sub));
      return hit ? Number(hit.start) : fb;
    };
    const t_go_word = findWordT('go', 's07_match_phase1', SEG.s07_match_phase1.start + 0.65);
    const t_tspin_word = findWordT('spin', 's09_slomo_godly', SEG.s09_slomo_godly.start + 3.8);
    const t_quad_word = findWordT('quad', 's09_slomo_godly', SEG.s09_slomo_godly.start + 6.6);
    const t_ko_word = findWordT('k.o', 's10_victory', SEG.s10_victory.start + 0.65);

    const tourney_p1_start = t_go_word;
    const tourney_p1_end = SEG.drop_reveal.start;
    const tourney_p2_start = SEG.drop_reveal.end;
    const tourney_p2_end = t_ko_word + 0.05;
    const ts = MATCHES.tournament1v1;
    const marks = ts.slomoMarks || [];
    const p1_anchors = [[0.0, tourney_p1_start], [ts.switchMatchVt, tourney_p1_end]];
    const p2_anchors = marks.length >= 3
      ? [
          [ts.switchMatchVt, tourney_p2_start],
          [marks[0].matchVt, t_tspin_word + 0.06],
          [marks[1].matchVt, t_quad_word + 0.08],
          [marks[2].matchVt, t_ko_word + 0.04],
        ]
      : [[ts.switchMatchVt, tourney_p2_start], [ts.koMatchVt, tourney_p2_end]];

    const slomo_windows = [
      [t_tspin_word - 0.55, t_tspin_word + 0.06, t_tspin_word + 0.62],
      [t_quad_word - 0.55, t_quad_word + 0.08, t_quad_word + 0.62],
      [t_ko_word - 0.55, t_ko_word + 0.04, t_ko_word + 0.65],
    ];
    SYNC = {
      t_cat_quarter: findWordT('tuna', 's04_town_compare_1', SEG.s04_town_compare_1.start + 5.2),
      t_briggs_flex: findWordT('briggs', 's05_town_compare_2', SEG.s05_town_compare_2.start + 3.8),
      t_tom_pro: findWordT('tom', 's05_town_compare_2', SEG.s05_town_compare_2.start + 8.5) - 1.1,
      t_go_word, tourney_p1_start, tourney_p1_end, tourney_p2_start, tourney_p2_end,
      p1_anchors, p2_anchors,
      t_drop_start: SEG.drop_reveal.start, t_drop_end: SEG.drop_reveal.end,
      slomo_windows,
    };

    const [gGlb, bGlb, mGlb, tGlb, yGlb] = await Promise.all([
      loadGlb('/assets/characters/king_gary_v4.glb'),
      loadGlb('/assets/characters/briggs_prince_v4.glb'),
      loadGlb('/assets/characters/rival_mayor_v3.glb'),
      loadGlb('/assets/characters/valley_tom_v5.glb'),
      loadGlb('/assets/characters/sir_yellow_man_v3.glb'),
    ]);

    buildSets();

    CHARS.gary = wrapRobloxRig(gGlb, 'Gary', { skinHex: '#f4d0ae', scale: 0.66, hidePatterns: [/Crown/i] });
    CHARS.briggs = wrapRobloxRig(bGlb, 'Briggs', { skinHex: '#efc7a4', scale: 0.68, hidePatterns: [/Crown/i] });
    CHARS.mayor = wrapRobloxRig(mGlb, 'MayorSterling', { skinHex: '#f1caa6', scale: 0.68, hidePatterns: [/GoldenHoe|Scroll|Shades/i] });
    CHARS.tom = wrapRobloxRig(tGlb, 'CommanderTom', { skinHex: '#eac29e', scale: 0.68, hidePatterns: [/HexSigil/i] });
    CHARS.yellow = wrapRobloxRig(yGlb, 'SirYellowMan', { skinHex: '#f3cfad', scale: 0.67, hidePatterns: [/Crown|Shades/i] });
    CHARS.kingTuna = buildKingTunaCat3D();

    for (const k of Object.keys(CHARS)) scene.add(CHARS[k].root);

    PHONES.gary = buildPurrfectPhone3D('gary', '#58d5ff', 0.90);
    PHONES.briggs = buildPurrfectPhone3D('briggs', '#f5a642', 0.92);
    PHONES.mayor = buildPurrfectPhone3D('mayor', '#ffd248', 0.90);
    PHONES.tom = buildPurrfectPhone3D('tom', '#ffd248', 0.92);
    PHONES.yellow = buildPurrfectPhone3D('yellow', '#58f09c', 0.90);
    PHONES.cat = buildPurrfectPhone3D('cat', '#ff9e44', 1.22);
    for (const k of Object.keys(PHONES)) { PHONES[k].visible = false; scene.add(PHONES[k]); }

    renderFrame(0.5);
    window.SCENE_READY = true;
  } catch (err) {
    console.error(err);
    window.SCENE_ERROR = String(err && err.stack ? err.stack : err);
  }
}

init();
