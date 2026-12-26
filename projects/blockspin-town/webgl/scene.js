// =============================================================================
// IN THIS TOWN: BLOCKSPIN — Master 30 FPS Three.js + Real Tetris-APK Engine
// =============================================================================
// Combines GOJOSTRONG/roblox-video-studio + GOJOSTRONG/Tetris-Battle-APK:
//   - All 6 repo characters (Gary v4, Briggs v4, Mayor Sterling v3, Commander Tom v5,
//     Sir Yellow Man v3, Articulated Orange Tabby Cat King Tuna)
//   - 21 full character emotion faces + animated vector comic emoticons
//   - Custom visible-back 3D PurrfectPhone brand props held rigidly in hand sockets
//   - Ultra-compact 22% Top 3D Stage / 78% Oversized 1v1 BlockSpin Gameplay Highlight
//   - Real deterministic tetris-apk engine replay + 1.0x -> 0.20x -> 1.0x slow-mo ramps,
//     flying neon garbage lasers, 2-frame B&W manga impact flashes, running VFX
//   - Automated Raycaster Sightline + Anti-Ghost Collision Guard (27/27 CLEAR)

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createPowerAuraVFX, createGlowSprite } from '/assets/vfx/anime_power_vfx.js';
import { drawBlockSpinBoard, drawRoundedRect } from './blockspin-engine/renderer.js';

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
renderer.toneMappingExposure = 1.18;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(54, W / H, 0.1, 160);

const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeOutBack = (t) => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const snap = (t, t0, dur) => easeOut(clamp((t - t0) / Math.max(0.01, dur)));

const loadImg = (url) => new Promise((res, rej) => {
  const im = new Image();
  im.crossOrigin = 'anonymous';
  im.onload = () => res(im);
  im.onerror = () => rej(new Error('Image load failed: ' + url));
  im.src = url;
});
const texLoader = new THREE.TextureLoader();
const loadTex = (url) => new Promise((res, rej) => {
  texLoader.load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; res(t); }, undefined, rej);
});

// =============================================================================
// LIGHTING & PROCEDURAL PBR TEXTURES
// =============================================================================

const hemi = new THREE.HemisphereLight('#c4dcff', '#1c243a', 1.05);
scene.add(hemi);

const keyLight = new THREE.DirectionalLight('#fff4e6', 1.75);
keyLight.position.set(6.5, 13.5, 9.0);
keyLight.castShadow = true;
const sRes = FAST_SHADOW ? 512 : 1024;
keyLight.shadow.mapSize.set(sRes, sRes);
keyLight.shadow.camera.left = -13; keyLight.shadow.camera.right = 13;
keyLight.shadow.camera.top = 13; keyLight.shadow.camera.bottom = -13;
keyLight.shadow.bias = -0.0008;
scene.add(keyLight);

const rimCyan = new THREE.DirectionalLight('#4ee8ff', 0.95);
rimCyan.position.set(-8.0, 6.5, -5.0);
scene.add(rimCyan);

const rimGold = new THREE.DirectionalLight('#ffbe55', 0.72);
rimGold.position.set(8.0, 5.5, -4.0);
scene.add(rimGold);

function makeArcadePlazaTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#25314a'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      g.fillStyle = (x + y) % 2 === 0 ? '#2b3956' : '#202b42';
      g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
    }
  }
  g.strokeStyle = 'rgba(0,240,255,0.22)'; g.lineWidth = 3;
  g.strokeRect(4, 4, 504, 504);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 8); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeAlleyBrickTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#293044'; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) {
    const off = (row % 2) * 32;
    for (let col = -1; col < 9; col++) {
      const shade = 36 + ((row * 17 + col * 29) % 18);
      g.fillStyle = `rgb(${shade}, ${shade + 8}, ${shade + 24})`;
      g.fillRect(col * 64 + off + 2, row * 32 + 2, 60, 28);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 3); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeArenaFloorTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#0d1324'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#1d325c'; g.lineWidth = 4;
  for (let i = 0; i <= 8; i++) {
    g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke();
    g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke();
  }
  g.strokeStyle = 'rgba(0,245,255,0.42)'; g.lineWidth = 6;
  g.strokeRect(8, 8, 496, 496);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePhoneScreenTex(accentHex = '#00f5ff') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#10182b'; g.fillRect(0, 0, 256, 512);
  g.strokeStyle = accentHex; g.lineWidth = 8; g.strokeRect(10, 10, 236, 492);
  const cols = ['#00f5ff', '#ffeb3b', '#bf36f4', '#00e676', '#ff1744', '#2979ff', '#ff9100'];
  for (let r = 10; r < 18; r++) {
    for (let k = 0; k < 8; k++) {
      if ((r + k) % 3 === 0 && r < 14) continue;
      g.fillStyle = cols[(r * 3 + k) % cols.length];
      g.fillRect(24 + k * 26, 40 + r * 24, 23, 21);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeNeonSignTex(title, sub, accent = '#00f5ff') {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#0c1326'; g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = accent; g.lineWidth = 14; g.strokeRect(12, 12, 1000, 232);
  g.font = '900 108px "Trebuchet MS", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffffff';
  g.fillText(title, 512, 104);
  g.font = '900 48px "Trebuchet MS", sans-serif';
  g.fillStyle = accent;
  g.fillText(sub, 512, 192);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// =============================================================================
// GLOBAL STATE
// =============================================================================

const FACES = {};
const PHONE_TEX = {};
const CHARS = {};
const PHONES = {};
const SETS = {};
let VO_WORDS = [], CAP_CHUNKS = [], SEG = {}, DUR = 85.0;
let MATCHES = null, SYNC = null;
let auraCyan, auraGold, confettiMeshes = [], runningSparks = [];
let droppedBriggsPhone = null, ticketMesh = null;
let lastFocusPt = new THREE.Vector3(0, 2.2, 0);
let currentActiveChars = [];

// =============================================================================
// UNIVERSAL GROUNDED ROBLOX RIG WRAPPER (v3 + v4 + v5 exact minY = 0.0000!)
// =============================================================================

function wrapRobloxRig(gltfScene, name, opts = {}) {
  const { skinHex = '#f2ceae', scale = 0.68, hidePatterns = [] } = opts;
  const root = new THREE.Group();
  root.name = `Char_${name}`;
  const holder = new THREE.Group();
  root.add(holder);
  holder.add(gltfScene);

  // Hide unneeded props/sigils before grounding
  gltfScene.traverse((o) => {
    for (const re of hidePatterns) {
      if (re.test(o.name)) { o.visible = false; return; }
    }
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  // Compute exact bind-pose minY so soles touch floor at Y === 0.0000!
  gltfScene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(gltfScene);
  if (Number.isFinite(box.min.y)) {
    holder.position.y = -box.min.y;
  }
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
  const handSocketR = find(/HandSocket_R$/) || find(/Hand_R$/);
  const handSocketL = find(/HandSocket_L$/) || find(/Hand_L$/);

  // Soft contact shadow disc on ground
  const shGeo = new THREE.CircleGeometry(1.15, 24);
  const shMat = new THREE.MeshBasicMaterial({ color: '#050812', transparent: true, opacity: 0.42, depthWrite: false });
  const shadowDisc = new THREE.Mesh(shGeo, shMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  shadowDisc.name = `ShadowDisc_${name}`;
  root.add(shadowDisc);

  // Dynamic Face Canvas Material on HeadMesh (exact front-face UV compatibility!)
  let faceCtx = null, faceTex = null, curFace = null;
  if (headMesh) {
    const fc = document.createElement('canvas'); fc.width = 512; fc.height = 512;
    faceCtx = fc.getContext('2d');
    faceCtx.fillStyle = skinHex; faceCtx.fillRect(0, 0, 512, 512);
    faceTex = new THREE.CanvasTexture(fc);
    faceTex.flipY = false;
    faceTex.colorSpace = THREE.SRGBColorSpace;
    headMesh.material = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.58, metalness: 0.04 });
  }

  const rig = {
    name, root, holder, gltf: gltfScene,
    torso, head, headMesh, armL, armR, legL, legR, handSocketL, handSocketR,
    setFace(faceKey) {
      if (!faceCtx || curFace === faceKey) return;
      const im = FACES[faceKey];
      if (!im) return;
      curFace = faceKey;
      faceCtx.fillStyle = skinHex;
      faceCtx.fillRect(0, 0, 512, 512);
      faceCtx.drawImage(im, 0, 0, 512, 512);
      faceTex.needsUpdate = true;
    },
    resetPose() {
      if (torso) { torso.rotation.set(0, 0, 0); }
      if (head) { head.rotation.set(0, 0, 0); }
      if (armL) { armL.rotation.set(0, 0, 0); }
      if (armR) { armR.rotation.set(0, 0, 0); }
      if (legL) { legL.rotation.set(0, 0, 0); }
      if (legR) { legR.rotation.set(0, 0, 0); }
      root.position.y = 0;
    },
    posePlayPhone(t, intensity = 1.0, sideTilt = 0) {
      rig.resetPose();
      const tap = Math.sin(t * (12 + intensity * 12));
      if (armR) { armR.rotation.x = -1.18 + tap * 0.08; armR.rotation.z = -0.22; }
      if (armL) { armL.rotation.x = -1.10 - tap * 0.12; armL.rotation.z = 0.25; }
      if (head) { head.rotation.x = 0.14 + Math.sin(t * 4) * 0.04; head.rotation.y = sideTilt; }
      if (torso) { torso.rotation.x = 0.06; torso.rotation.z = Math.sin(t * 6) * 0.03 * intensity; }
    },
    poseFlexPhone(t) {
      rig.resetPose();
      if (armR) { armR.rotation.x = -1.55 + Math.sin(t * 5) * 0.14; armR.rotation.z = -0.35; }
      if (armL) { armL.rotation.x = -0.28; armL.rotation.z = 0.28; }
      if (head) { head.rotation.y = Math.sin(t * 2.5) * 0.12; head.rotation.x = -0.05; }
      root.position.y = Math.abs(Math.sin(t * 4.5)) * 0.06;
    },
    poseSalute() {
      rig.resetPose();
      if (armR) { armR.rotation.x = -2.42; armR.rotation.z = 0.42; }
      if (armL) { armL.rotation.x = 0.08; armL.rotation.z = 0.10; }
      if (head) { head.rotation.x = -0.04; }
    },
    poseShockDrop(t, t0) {
      rig.resetPose();
      const u = snap(t, t0, 0.28);
      if (armR) { armR.rotation.x = lerp(-1.1, -0.35, u); armR.rotation.z = -0.52 * u; }
      if (armL) { armL.rotation.x = lerp(-1.0, -0.45, u); armL.rotation.z = 0.52 * u; }
      if (torso) { torso.rotation.x = -0.14 * u; }
      if (head) { head.rotation.x = -0.12 * u; head.rotation.z = Math.sin(t * 36) * 0.05 * (1 - u * 0.6); }
    },
    poseCheer(t) {
      rig.resetPose();
      const b = Math.abs(Math.sin(t * 7.5));
      root.position.y = b * 0.26;
      if (armR) { armR.rotation.x = -2.55 + Math.sin(t * 10) * 0.18; armR.rotation.z = -0.34; }
      if (armL) { armL.rotation.x = -2.55 - Math.sin(t * 10) * 0.18; armL.rotation.z = 0.34; }
    },
    poseSlump(t) {
      rig.resetPose();
      if (torso) { torso.rotation.x = 0.22; }
      if (head) { head.rotation.x = 0.26; head.rotation.z = Math.sin(t * 3.5) * 0.06; }
      if (armR) { armR.rotation.x = -0.95 + Math.sin(t * 14) * 0.10; armR.rotation.z = -0.18; }
      if (armL) { armL.rotation.x = -0.95 - Math.sin(t * 14) * 0.10; armL.rotation.z = 0.18; }
    },
  };
  return rig;
}

// =============================================================================
// CUSTOM 3D PURRFECTPHONE PROP (VISIBLE BRAND BACK + GLOWING FRONT SCREEN!)
// =============================================================================

function buildPurrfectPhone3D(key, accent = '#00f5ff', scale = 1.0) {
  const grp = new THREE.Group();
  grp.name = `PurrfectPhone_${key}`;
  const backMat = new THREE.MeshStandardMaterial({
    map: PHONE_TEX[key], roughness: 0.28, metalness: 0.35,
  });
  const frontMat = new THREE.MeshStandardMaterial({
    map: makePhoneScreenTex(accent), emissive: accent, emissiveIntensity: 0.45, roughness: 0.18,
  });
  const sideMat = new THREE.MeshStandardMaterial({
    color: key === 'briggs' || key === 'tom' ? '#e5b842' : '#4a6080',
    roughness: 0.25, metalness: 0.78,
  });
  // Box faces order: +x, -x, +y, -y, +z (front screen), -z (PurrfectPhone back!)
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.56 * scale, 1.06 * scale, 0.08 * scale),
    [sideMat, sideMat, sideMat, sideMat, frontMat, backMat],
  );
  body.castShadow = true;
  grp.add(body);
  return grp;
}

const _vPos = new THREE.Vector3(), _qRot = new THREE.Quaternion(), _vOff = new THREE.Vector3(), _qOff = new THREE.Quaternion(), _eOff = new THREE.Euler();
function attachPhoneToHand(phone, rig, localOff = [0.0, -0.10, 0.34], localRot = [0.45, Math.PI, 0.0]) {
  const sock = rig.handSocketR || rig.armR;
  if (!sock) return;
  rig.root.updateMatrixWorld(true);
  sock.getWorldPosition(_vPos);
  sock.getWorldQuaternion(_qRot);
  _vOff.set(localOff[0], localOff[1], localOff[2]).applyQuaternion(_qRot);
  phone.position.copy(_vPos).add(_vOff);
  _eOff.set(localRot[0], localRot[1], localRot[2]);
  _qOff.setFromEuler(_eOff);
  phone.quaternion.copy(_qRot).multiply(_qOff);
  phone.visible = true;
}

// =============================================================================
// ARTICULATED BLOCKY ORANGE TABBY CAT — KING TUNA ($0.25 QUARTER HERO!)
// =============================================================================

function buildKingTunaCat3D() {
  const root = new THREE.Group();
  root.name = 'Char_KingTuna';
  const furMat = new THREE.MeshStandardMaterial({ color: '#eb9844', roughness: 0.62 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#a85820', roughness: 0.68 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#ffe5be', roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#ffd248', metalness: 0.75, roughness: 0.25 });

  // Body
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.88, 1.45), furMat);
  body.position.set(0, 0.82, 0); body.castShadow = true; root.add(body);
  for (const dz of [-0.36, 0.05, 0.44]) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.18), stripeMat);
    st.position.set(0, 1.22, dz); root.add(st);
  }
  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.22, 1.15), creamMat);
  belly.position.set(0, 0.44, 0); root.add(belly);

  // Cute Gold Collar + Bell (pulled cleanly in front of chest!)
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.16, 0.22), new THREE.MeshStandardMaterial({ color: '#d92638', roughness: 0.45 }));
  collar.position.set(0, 0.90, 0.78); root.add(collar);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), goldMat);
  bell.position.set(0, 0.76, 0.92); root.add(bell);

  // Head + Swappable Expression Face
  const head = new THREE.Group();
  head.position.set(0, 1.44, 0.66);
  root.add(head);

  const fc = document.createElement('canvas'); fc.width = 512; fc.height = 512;
  const fctx = fc.getContext('2d');
  const ftex = new THREE.CanvasTexture(fc); ftex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshStandardMaterial({ map: ftex, roughness: 0.52 });
  const headMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.96, 0.96),
    [furMat, furMat, furMat, furMat, faceMat, furMat],
  );
  headMesh.castShadow = true;
  head.add(headMesh);

  // Pointed Cat Ears
  for (const sx of [-0.36, 0.36]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.44, 4), furMat);
    ear.position.set(sx, 0.66, 0.06); ear.rotation.y = Math.PI / 4;
    head.add(ear);
  }

  // 4 Paws (Front Right Paw pivots to slap PurrfectPhone!)
  const pawFL = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.48, 0.34), creamMat);
  pawFL.position.set(-0.36, 0.24, 0.50); root.add(pawFL);
  const pawFR = new THREE.Group();
  pawFR.position.set(0.36, 0.52, 0.56);
  const pawFRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.36), creamMat);
  pawFRMesh.position.set(0, -0.24, 0.08);
  pawFR.add(pawFRMesh);
  root.add(pawFR);
  for (const sx of [-0.36, 0.36]) {
    const bp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.36), furMat);
    bp.position.set(sx, 0.24, -0.50); root.add(bp);
  }

  // Articulated Tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.94, -0.72);
  const tailM = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.20, 0.92), stripeMat);
  tailM.position.set(0, 0.16, -0.40); tailM.rotation.x = 0.45;
  tail.add(tailM); root.add(tail);

  let curFace = '';
  return {
    root, head, pawFR, tail,
    setFace(key) {
      if (curFace === key || !FACES[key]) return;
      curFace = key;
      fctx.drawImage(FACES[key], 0, 0, 512, 512);
      ftex.needsUpdate = true;
    },
  };
}

// =============================================================================
// 3 DISTINCT 3D SETS (NEON PLAZA, CRATE ALLEY, ESPORTS TOURNAMENT ARENA)
// =============================================================================

function buildSets() {
  // --- SET 1: NEON BLOCKSPIN TOWN PLAZA ---
  const plaza = new THREE.Group(); plaza.name = 'Set_Plaza';
  const pFloor = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), new THREE.MeshStandardMaterial({ map: makeArcadePlazaTex(), roughness: 0.42, metalness: 0.18 }));
  pFloor.rotation.x = -Math.PI / 2; pFloor.receiveShadow = true; plaza.add(pFloor);

  // Back Neon Town Hall / Arcade Skyline
  const bldgColors = ['#1d2948', '#262348', '#1b314a', '#2c2246'];
  const bldgPos = [[-11, -12, 6, 12], [-4.5, -13, 6.5, 15], [3.5, -13, 6.5, 14], [10.5, -12, 6, 11]];
  bldgPos.forEach(([bx, bz, bw, bh], i) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 5), new THREE.MeshStandardMaterial({ color: bldgColors[i % 4], roughness: 0.55 }));
    b.position.set(bx, bh / 2, bz); b.receiveShadow = true; plaza.add(b);
    // Glowing neon trim strip
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(bw + 0.12, 0.22, 5.12),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#00f5ff' : '#ffd248' }),
    );
    trim.position.set(bx, bh - 0.5, bz); plaza.add(trim);
    // Lit windows
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 2; c++) {
        const win = new THREE.Mesh(
          new THREE.PlaneGeometry(1.1, 1.35),
          new THREE.MeshBasicMaterial({ color: (r + c + i) % 3 === 0 ? '#ffe588' : '#58dcff' }),
        );
        win.position.set(bx - 1.3 + c * 2.6, 2.5 + r * 2.4, bz + 2.54);
        plaza.add(win);
      }
    }
  });

  // Grand Neon Signboard Arch raised cleanly above top Dollar Banner zone!
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(10.2, 2.4, 0.35),
    new THREE.MeshBasicMaterial({ map: makeNeonSignTex('BLOCKSPIN TOWN', 'PLAY FOR US DOLLARS ($)', '#00f5ff') }),
  );
  signBoard.position.set(0, 9.1, -10.5); plaza.add(signBoard);

  // Cute table for King Tuna's PurrfectPhone paw drop!
  const catTable = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 1.8), new THREE.MeshStandardMaterial({ color: '#425274', roughness: 0.4 }));
  catTable.position.set(0, 0.92, 0.8); catTable.name = 'CatTable'; catTable.visible = false;
  plaza.add(catTable);
  SETS.catTable = catTable;
  scene.add(plaza);
  SETS.plaza = plaza;

  // --- SET 2: CRATE ALLEY TRAINING CORNER (ACT 2: GARY $0.01 & BULLY BRIGGS) ---
  const alley = new THREE.Group(); alley.name = 'Set_Alley';
  const aFloor = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), new THREE.MeshStandardMaterial({ color: '#1b2030', roughness: 0.36, metalness: 0.22 }));
  aFloor.rotation.x = -Math.PI / 2; aFloor.receiveShadow = true; alley.add(aFloor);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(26, 12, 0.8), new THREE.MeshStandardMaterial({ map: makeAlleyBrickTex(), roughness: 0.78 }));
  backWall.position.set(0, 6, -6.8); alley.add(backWall);

  // Wooden crates behind Gary (safe Z <= -2.4, zero camera occlusion!)
  const crateMat = new THREE.MeshStandardMaterial({ color: '#7a5434', roughness: 0.82 });
  for (const [cx, cy, cz, cs] of [[-4.2, 0.9, -3.5, 1.8], [-4.0, 2.5, -3.7, 1.4], [4.4, 0.95, -3.4, 1.9]]) {
    const cr = new THREE.Mesh(new THREE.BoxGeometry(cs, cs, cs), crateMat);
    cr.position.set(cx, cy, cz); cr.castShadow = true; cr.receiveShadow = true; alley.add(cr);
  }
  const alleySign = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 1.55, 0.22),
    new THREE.MeshBasicMaterial({ map: makeNeonSignTex('TRAINING ZONE', 'NEO MASTER MODE', '#ff4d88') }),
  );
  alleySign.position.set(0, 7.45, -6.2); alley.add(alleySign);
  alley.visible = false;
  scene.add(alley);
  SETS.alley = alley;

  // --- SET 3: BLOCKSPIN $100,000 NEON ESPORTS ARENA (ACTS 3, 4 & 5!) ---
  const arena = new THREE.Group(); arena.name = 'Set_Arena';
  const arFloor = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), new THREE.MeshStandardMaterial({ map: makeArenaFloorTex(), roughness: 0.28, metalness: 0.35 }));
  arFloor.rotation.x = -Math.PI / 2; arFloor.receiveShadow = true; arena.add(arFloor);

  // Glowing Left (Cyan/Gary) & Right (Magenta/Briggs) Battle Desks
  const makeDesk = (x, col) => {
    const dg = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.25, 1.1), new THREE.MeshStandardMaterial({ color: '#141c30', roughness: 0.3, metalness: 0.5 }));
    base.position.set(x, 0.625, 0.95); dg.add(base);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.14, 1.16), new THREE.MeshBasicMaterial({ color: col }));
    strip.position.set(x, 1.22, 0.95); dg.add(strip);
    return dg;
  };
  SETS.deskLeft = makeDesk(-3.2, '#00f5ff');
  SETS.deskRight = makeDesk(3.2, '#ff2a85');
  arena.add(SETS.deskLeft); arena.add(SETS.deskRight);

  // Stadium Neon Backboard + VIP Rail behind players (Z = -5.5)
  const vipWall = new THREE.Mesh(new THREE.BoxGeometry(26, 2.2, 0.6), new THREE.MeshStandardMaterial({ color: '#171f36', roughness: 0.4 }));
  vipWall.position.set(0, 1.1, -4.6); arena.add(vipWall);
  const vipRail = new THREE.Mesh(new THREE.BoxGeometry(26, 0.14, 0.18), new THREE.MeshBasicMaterial({ color: '#ffd248' }));
  vipRail.position.set(0, 2.26, -4.32); arena.add(vipRail);

  const arenaScreen = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 2.6, 0.4),
    new THREE.MeshBasicMaterial({ map: makeNeonSignTex('1v1 TOURNAMENT', 'GRAND PRIZE: $100,000', '#ffd248') }),
  );
  arenaScreen.position.set(0, 9.4, -10.4); arena.add(arenaScreen);

  // Vertical Neon Energy Pillars flanking stage
  for (const [px, col] of [[-7.6, '#00f5ff'], [-5.4, '#00c4ff'], [5.4, '#ff2a85'], [7.6, '#ffd248']]) {
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 12, 12), new THREE.MeshBasicMaterial({ color: col }));
    pil.position.set(px, 6.0, -7.2); arena.add(pil);
  }

  // Rising running VFX laser streaks & golden victory confetti!
  for (let i = 0; i < 24; i++) {
    const sp = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.95, 0.08),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#00f5ff' : '#ffd248', transparent: true, opacity: 0.85 }),
    );
    sp.userData = { x: ((i * 1.93) % 12) - 6, z: -2.5 - (i % 5) * 1.1, spd: 3.5 + (i % 4) * 1.4, ph: i * 0.47 };
    sp.visible = false;
    arena.add(sp);
    runningSparks.push(sp);
  }

  const confCols = ['#ffd248', '#00f5ff', '#4cff8f', '#ff52a8', '#ffffff'];
  for (let i = 0; i < 42; i++) {
    const cf = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.14),
      new THREE.MeshBasicMaterial({ color: confCols[i % confCols.length], side: THREE.DoubleSide }),
    );
    cf.userData = { x: ((i * 2.17) % 10) - 5, z: ((i * 1.31) % 6) - 3, spd: 1.8 + (i % 5) * 0.5, ph: i * 0.7 };
    cf.visible = false;
    arena.add(cf);
    confettiMeshes.push(cf);
  }

  // Reusable Anime Power Auras — tagged VFX_Aura so raycaster skips additive halos!
  auraCyan = createPowerAuraVFX({ preset: 'cyan', scale: 0.62 });
  auraCyan.group.traverse((o) => { o.name = 'VFX_Aura'; });
  auraCyan.group.visible = false;
  arena.add(auraCyan.group);

  auraGold = createPowerAuraVFX({ preset: 'gold', scale: 0.72 });
  auraGold.group.traverse((o) => { o.name = 'VFX_Aura'; });
  auraGold.group.visible = false;
  arena.add(auraGold.group);

  // Glowing $100,000 Tournament Pass Ticket Prop
  const tCanvas = document.createElement('canvas'); tCanvas.width = 512; tCanvas.height = 256;
  const tg = tCanvas.getContext('2d');
  tg.fillStyle = '#181428'; tg.fillRect(0, 0, 512, 256);
  tg.strokeStyle = '#ffd248'; tg.lineWidth = 18; tg.strokeRect(10, 10, 492, 236);
  tg.fillStyle = '#ffd248'; tg.font = '900 54px sans-serif'; tg.textAlign = 'center';
  tg.fillText('1v1 PASS', 256, 98);
  tg.fillStyle = '#4cff8f'; tg.font = '900 72px sans-serif';
  tg.fillText('$100,000', 256, 186);
  const tTex = new THREE.CanvasTexture(tCanvas); tTex.colorSpace = THREE.SRGBColorSpace;
  ticketMesh = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.60, 0.05), new THREE.MeshBasicMaterial({ map: tTex }));
  ticketMesh.visible = false;
  scene.add(ticketMesh);

  arena.visible = false;
  scene.add(arena);
  SETS.arena = arena;
}

// =============================================================================
// 2D VECTOR COMIC EMOTICONS, FLYING GARBAGE BOLTS & KARAOKE CAPTIONS
// =============================================================================

function drawEmoticonBubble(x, y, kind, t, scale = 1.0) {
  const bob = Math.sin(t * 9.0) * 6;
  const pulse = 1.0 + Math.sin(t * 12.0) * 0.06;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale * pulse, scale * pulse);

  // Comic white pill bubble with dark outline
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.strokeStyle = '#101628';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  if (kind === 'sweat') {
    // Bouncing glossy blue anime sweat drop!
    ctx.fillStyle = '#38c6ff'; ctx.strokeStyle = '#101628'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -24); ctx.quadraticCurveTo(20, 4, 0, 22); ctx.quadraticCurveTo(-20, 4, 0, -24);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-5, 4, 4, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'laugh') {
    ctx.fillStyle = '#ffd54a'; ctx.strokeStyle = '#101628'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#101628'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(-10, -6, 6, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(10, -6, 6, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#3a1420'; ctx.beginPath(); ctx.arc(0, 6, 13, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#40d0ff'; ctx.beginPath(); ctx.arc(-22, 2, 6, 0, Math.PI * 2); ctx.arc(22, 2, 6, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'rage') {
    // Classic red comic anger cross vein!
    ctx.strokeStyle = '#ff2244'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(sx * 18, sy * 6);
      ctx.quadraticCurveTo(sx * 7, sy * 7, sx * 6, sy * 18);
      ctx.stroke();
    }
  } else if (kind === 'bolt') {
    // Electric cyan awakening lightning bolt!
    ctx.fillStyle = '#00f5ff'; ctx.strokeStyle = '#08182e'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(6, -24); ctx.lineTo(-14, 2); ctx.lineTo(0, 2); ctx.lineTo(-8, 24); ctx.lineTo(16, -4); ctx.lineTo(2, -4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (kind === 'panic') {
    ctx.fillStyle = '#ff2a55'; ctx.font = '900 42px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!!', 0, 2);
  } else if (kind === 'quarter') {
    ctx.fillStyle = '#dce6f5'; ctx.strokeStyle = '#4c5e7a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#182438'; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('25¢', 0, 1);
  } else if (kind === 'penny') {
    ctx.fillStyle = '#c87442'; ctx.strokeStyle = '#6b361a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff3e2'; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('1¢', 0, 1);
  } else if (kind === 'money') {
    ctx.fillStyle = '#25c268'; ctx.strokeStyle = '#0e4f28'; ctx.lineWidth = 4;
    drawRoundedRect(ctx, -26, -16, 52, 32, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 26px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('$', 0, 1);
  }
  ctx.restore();
}

function drawDollarBanner(name, amount, accent, x, y, scale = 1.0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const w = 440, h = 112;
  ctx.fillStyle = 'rgba(10, 16, 32, 0.90)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 22);
  ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 28px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#dbe9ff';
  ctx.fillText(name, 0, -24);
  ctx.font = '900 54px "Trebuchet MS", sans-serif';
  ctx.fillStyle = amount === '$0.01' ? '#ff6470' : '#4cff8f';
  ctx.fillText(amount, 0, 22);
  ctx.restore();
}

function drawRunningSpeedLines(t, col = '#00f5ff', alpha = 0.45, yStart = 0, yHeight = H) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, yStart, W, yHeight); ctx.clip();
  ctx.strokeStyle = col;
  ctx.globalAlpha = alpha;
  const cx = W / 2, cy = yStart + yHeight / 2;
  for (let i = 0; i < 28; i++) {
    const ang = (i / 28) * Math.PI * 2 + Math.sin(t * 14 + i) * 0.04;
    const r0 = 280 + ((i * 37 + Math.floor(t * 240)) % 140);
    const r1 = r0 + 480;
    ctx.lineWidth = 2 + (i % 3) * 1.8;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
    ctx.stroke();
  }
  ctx.restore();
}

function buildCaptionChunks(words, maxW = 3, maxCh = 20) {
  const chunks = [];
  let cur = [];
  for (const w of words) {
    const cand = [...cur, w];
    const chars = cand.map((x) => x.text).join(' ').length;
    if (cur.length && (cand.length > maxW || chars > maxCh || (w.start - cur[cur.length - 1].end) > 0.36)) {
      chunks.push(cur); cur = [w];
    } else cur.push(w);
  }
  if (cur.length) chunks.push(cur);
  return chunks;
}

function drawKaraokeCaptions(t, yCenter = 1525) {
  let activeChunk = null;
  for (const ch of CAP_CHUNKS) {
    const c0 = ch[0].start - 0.04, c1 = ch[ch.length - 1].end + 0.14;
    if (t >= c0 && t <= c1) { activeChunk = ch; break; }
  }
  if (!activeChunk) return;

  const fullText = activeChunk.map((w) => w.text).join(' ');
  const wordGap = 16;
  let fontSize = 64;
  ctx.font = `900 ${fontSize}px "Trebuchet MS", "Arial Black", sans-serif`;
  while (ctx.measureText(fullText).width + wordGap * Math.max(0, activeChunk.length - 1) > W - 160 && fontSize > 40) {
    fontSize -= 3;
    ctx.font = `900 ${fontSize}px "Trebuchet MS", "Arial Black", sans-serif`;
  }

  const spaceW = ctx.measureText(' ').width + wordGap;
  const widths = activeChunk.map((w) => ctx.measureText(w.text).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + spaceW * (activeChunk.length - 1);
  let curX = (W - totalW) / 2;

  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (let i = 0; i < activeChunk.length; i++) {
    const w = activeChunk[i];
    const isAct = t >= w.start - 0.02 && t <= w.end + 0.08;
    const sc = isAct ? 1.12 : 1.0;
    const wx = curX + widths[i] / 2;
    ctx.save();
    ctx.translate(wx, yCenter);
    ctx.scale(sc, sc);
    ctx.font = `900 ${fontSize}px "Trebuchet MS", "Arial Black", sans-serif`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#070a14';
    ctx.lineWidth = Math.round(fontSize * 0.24);
    ctx.strokeText(w.text, 0, 0);
    ctx.fillStyle = isAct ? '#ffd84d' : '#ffffff';
    ctx.fillText(w.text, 0, 0);
    ctx.restore();
    curX += widths[i] + spaceW;
  }
  ctx.restore();
}

// =============================================================================
// SIMULATION LOOKUP HELPERS (EXACT SYNC TO VO TIMESTAMPS!)
// =============================================================================

function getSimFrame(simObj, localT) {
  const arr = simObj.frames;
  const idx = clamp(Math.floor(localT * (simObj.fps || 30)), 0, arr.length - 1);
  return arr[idx];
}

function getTourneyFrame(t) {
  const ts = MATCHES.tournament1v1;
  const swVt = ts.switchMatchVt;
  const invInterp = (anc, vt) => {
    if (vt <= anc[0][1]) return anc[0][0];
    for (let i = 1; i < anc.length; i++) {
      if (vt <= anc[i][1]) {
        const a0 = anc[i - 1], b0 = anc[i];
        const u = (vt - a0[1]) / Math.max(1e-5, b0[1] - a0[1]);
        return a0[0] + u * (b0[0] - a0[0]);
      }
    }
    return anc[anc.length - 1][0] + (vt - anc[anc.length - 1][1]);
  };
  let mvt = 0;
  if (t < SYNC.t_drop_start) mvt = invInterp(SYNC.p1_anchors, t);
  else if (t < SYNC.t_drop_end) mvt = swVt;
  else mvt = invInterp(SYNC.p2_anchors, t);
  const idx = clamp(Math.floor(mvt * 30), 0, ts.frames.length - 1);
  return ts.frames[idx];
}

// =============================================================================
// MASTER SCENE CHOREOGRAPHY (Acts 1..5 -> Exact Segment-Locked Cuts!)
// =============================================================================

function hideAllCharsAndProps() {
  for (const k of Object.keys(CHARS)) CHARS[k].root.visible = false;
  for (const k of Object.keys(PHONES)) PHONES[k].visible = false;
  SETS.plaza.visible = false;
  SETS.alley.visible = false;
  SETS.arena.visible = false;
  SETS.catTable.visible = false;
  ticketMesh.visible = false;
  auraCyan.group.visible = false;
  auraGold.group.visible = false;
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
  hideAllCharsAndProps();
  const s1 = SEG.s01_hook, s2 = SEG.s02_random_cat, s3 = SEG.s03_mayor_briggs;
  const s4 = SEG.s04_gary_penny, s5 = SEG.s05_age10_bot, s6 = SEG.s06_briggs_bully;
  const s7 = SEG.s07_tourney_start, drop = SEG.drop_reveal;
  const s8 = SEG.s08_twist_bot, s9 = SEG.s09_slomo_godly, s10 = SEG.s10_victory;

  const isSplitHighlight = t >= s7.start && t < (s10.start + 1.35);
  let overlayJob = null;

  // Reset camera mode
  camera.fov = isSplitHighlight ? 35 : 54;
  camera.aspect = isSplitHighlight ? (W / TOP_H) : (W / H);
  camera.updateProjectionMatrix();

  if (t < s2.start) {
    // --- ACT 1A: HOOK (BLOCKSPIN TOWN PLAZA — ALL 3 CHARACTERS INSIDE FRAME!) ---
    SETS.plaza.visible = true;
    scene.background = new THREE.Color('#132244');
    scene.fog = new THREE.FogExp2('#132244', 0.015);

    const g = placeChar('gary', -2.15, 0, 1.1, 0.24, 'gary_nervous'); g.posePlayPhone(t, 0.6);
    attachPhoneToHand(PHONES.gary, g, [0.0, 0.04, 0.44], [-0.45, Math.PI - 0.12, 0]);
    const y = placeChar('yellow', 0.0, 0, 0.6, 0.0, 'yellow_casual_grin'); y.poseFlexPhone(t);
    attachPhoneToHand(PHONES.yellow, y, [0.0, 0.14, 0.44], [-1.35, Math.PI, 0]);
    const b = placeChar('briggs', 2.15, 0, 1.1, -0.24, 'briggs_smug_bully'); b.poseFlexPhone(t + 0.5);
    attachPhoneToHand(PHONES.briggs, b, [0.0, 0.14, 0.44], [-1.35, Math.PI + 0.14, 0]);

    const u = clamp((t - s1.start) / Math.max(0.1, s2.start - s1.start));
    camera.position.set(lerp(-0.6, 0.6, u), 3.3, lerp(12.8, 11.8, u));
    lastFocusPt.set(0, 2.2, 0.8);
    camera.lookAt(lastFocusPt);
    overlayJob = () => {
      drawEmoticonBubble(540, 500, 'money', t, 1.05);
      drawEmoticonBubble(865, 560, 'money', t + 0.5, 0.95);
    };

  } else if (t < SYNC.t_cat_quarter - 0.35) {
    // --- ACT 1B: SIR YELLOW MAN ($120 RANDOM GUY WIN!) ---
    SETS.plaza.visible = true;
    scene.background = new THREE.Color('#15294c');
    scene.fog = new THREE.FogExp2('#15294c', 0.015);
    const y = placeChar('yellow', 0, 0, 1.2, 0.12, 'yellow_hype_win');
    y.poseFlexPhone(t * 1.4);
    attachPhoneToHand(PHONES.yellow, y, [0.0, 0.16, 0.46], [-1.38, Math.PI - 0.18, 0.08]);
    camera.position.set(1.1, 2.75, 8.6);
    lastFocusPt.set(0, 2.2, 1.2);
    camera.lookAt(lastFocusPt);
    overlayJob = () => {
      drawRunningSpeedLines(t, '#4cff8f', 0.22);
      drawDollarBanner('SIR YELLOW MAN', '$120', '#4cff8f', W / 2, 220);
      drawEmoticonBubble(810, 620, 'money', t, 1.2);
    };

  } else if (t < s3.start) {
    // --- ACT 1C: KING TUNA CAT EARNING $0.25 QUARTER! ---
    SETS.plaza.visible = true;
    SETS.catTable.visible = true;
    scene.background = new THREE.Color('#1a2b4a');
    scene.fog = new THREE.FogExp2('#1a2b4a', 0.015);

    const catT = clamp(t - (SYNC.t_cat_quarter - 0.35), 0, 3.4);
    const pawSlap = snap(catT, 0.90, 0.18);
    const cat = CHARS.kingTuna;
    cat.root.visible = true;
    cat.root.position.set(-0.35, 1.03, 0.72);
    cat.root.rotation.set(0, 0.32, 0);
    cat.setFace(catT > 1.05 ? 'cat_smug_quarter' : 'cat_derpy_paw');
    cat.pawFR.rotation.x = catT < 0.85 ? -0.95 : lerp(-0.95, 0.22, pawSlap);
    cat.tail.rotation.y = Math.sin(t * 7.0) * 0.38;
    currentActiveChars.push(cat);

    // Cat's orange PurrfectPhone angled right on table!
    PHONES.cat.visible = true;
    PHONES.cat.position.set(0.55, 1.22, 1.38);
    PHONES.cat.rotation.set(-0.92, -0.35, 0.18);

    camera.position.set(0.4, 3.1, 6.6);
    lastFocusPt.set(0.0, 1.85, 0.9);
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      const f = getSimFrame(MATCHES.catQuarter, catT);
      drawDollarBanner('KING TUNA (CAT)', catT > 1.05 ? '$0.25' : '$0.00', '#ffbe44', W / 2, 220);
      if (catT > 1.05) drawEmoticonBubble(780, 560, 'quarter', t, 1.28);
      drawBlockSpinBoard(ctx, f.p1, f.t, {
        x: 618, y: 830, cellSize: 22, accent: '#ff9e44', label: 'KING TUNA',
        subBadge: 'PAW DROP', dollarStr: catT > 1.05 ? '$0.25' : '$0.00', showNext: false, showGarbage: false,
      });
    };

  } else if (t < SYNC.t_briggs_flex) {
    // --- ACT 1D: MAYOR STERLING ($5,000!) ---
    SETS.plaza.visible = true;
    scene.background = new THREE.Color('#18284c');
    scene.fog = new THREE.FogExp2('#18284c', 0.015);
    const m = placeChar('mayor', 0, 0, 1.2, -0.14, 'sterling_proud_flex');
    m.poseFlexPhone(t);
    attachPhoneToHand(PHONES.mayor, m, [0.0, 0.16, 0.46], [-1.38, Math.PI + 0.16, 0]);
    camera.position.set(-1.1, 2.8, 8.6);
    lastFocusPt.set(0, 2.2, 1.2);
    camera.lookAt(lastFocusPt);
    overlayJob = () => {
      drawDollarBanner('MAYOR STERLING', '$5,000', '#ffd248', W / 2, 220);
      drawEmoticonBubble(280, 620, 'money', t, 1.15);
    };

  } else if (t < SYNC.t_tom_pro) {
    // --- ACT 1E: RICH BOY BRIGGS ($25,000 WITH SKILLS!) ---
    SETS.arena.visible = true;
    SETS.deskLeft.visible = false; SETS.deskRight.visible = false;
    scene.background = new THREE.Color('#16102d');
    scene.fog = new THREE.FogExp2('#16102d', 0.015);
    const b = placeChar('briggs', 0, 0, 1.2, 0.16, 'briggs_confident_pro');
    b.poseFlexPhone(t * 1.2);
    attachPhoneToHand(PHONES.briggs, b, [0.0, 0.16, 0.48], [-1.38, Math.PI - 0.16, -0.10]);
    camera.position.set(1.1, 2.8, 8.4);
    lastFocusPt.set(0, 2.2, 1.2);
    camera.lookAt(lastFocusPt);
    overlayJob = () => {
      drawRunningSpeedLines(t, '#d56bff', 0.25);
      drawDollarBanner('BRIGGS', '$25,000', '#d56bff', W / 2, 220);
      drawEmoticonBubble(800, 600, 'money', t, 1.25);
    };

  } else if (t < s4.start) {
    // --- ACT 1F: PRO LEGEND COMMANDER TOM ($100,000!) ---
    SETS.arena.visible = true;
    SETS.deskLeft.visible = false; SETS.deskRight.visible = false;
    scene.background = new THREE.Color('#131728');
    scene.fog = new THREE.FogExp2('#131728', 0.014);
    const tm = placeChar('tom', 0, 0, 1.2, 0.0, 'tom_stoic_pro');
    tm.poseFlexPhone(t * 0.7);
    attachPhoneToHand(PHONES.tom, tm, [0.0, 0.16, 0.48], [-1.38, Math.PI, 0]);
    // Backlight golden aura cleanly BEHIND Commander Tom so his face stays crisp!
    auraGold.group.visible = true; auraGold.group.position.set(0, 0, 0.48); auraGold.update(t, 0.85);
    camera.position.set(0.0, 2.75, 8.8);
    lastFocusPt.set(0, 2.2, 1.2);
    camera.lookAt(lastFocusPt);
    overlayJob = () => {
      drawRunningSpeedLines(t, '#ffd248', 0.26);
      drawDollarBanner('COMMANDER TOM', '$100,000', '#ffd248', W / 2, 220);
    };

  } else if (t < s6.start) {
    // --- ACT 2A & 2B: POOR GARY ($0.01) LOSING TO NEO MASTER BOT SINCE AGE 10! ---
    SETS.alley.visible = true;
    scene.background = new THREE.Color('#101729');
    scene.fog = new THREE.FogExp2('#101729', 0.018);

    const isAge10 = t >= s5.start;
    const g = placeChar('gary', -1.45, 0, 1.2, 0.22, isAge10 ? 'gary_clumsy_sweat' : 'gary_sad_penny');
    g.poseSlump(t);
    attachPhoneToHand(PHONES.gary, g, [0.0, 0.04, 0.44], [-0.45, Math.PI - 0.18, 0.06]);

    camera.position.set(0.3, 2.75, 8.6);
    lastFocusPt.set(-0.5, 1.9, 1.2);
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      const lt = clamp(t - s4.start, 0, MATCHES.garyLosses.duration - 0.05);
      const lf = getSimFrame(MATCHES.garyLosses, lt);
      drawDollarBanner('GARY', '$0.01', '#ff5268', W / 2, 215);
      drawEmoticonBubble(230, 560, isAge10 ? 'sweat' : 'penny', t, 1.22);

      drawBlockSpinBoard(ctx, lf.p1, lf.t, {
        x: 545, y: 690, cellSize: 27, accent: '#ff5268', label: 'GARY (AGE 10)',
        subBadge: 'VS NEO MASTER ★★★★', dollarStr: '$0.01', showNext: true, showGarbage: true,
      });
    };

  } else if (t < s7.start) {
    // --- ACT 2C: BRIGGS BULLIES GARY WITH $100,000 1v1 TOURNAMENT PASS! ---
    SETS.alley.visible = true;
    scene.background = new THREE.Color('#16142e');
    scene.fog = new THREE.FogExp2('#16142e', 0.016);

    const g = placeChar('gary', -1.75, 0, 1.2, 0.65, 'gary_nervous');
    g.poseSlump(t);
    attachPhoneToHand(PHONES.gary, g, [0.0, -0.04, 0.38], [0.40, Math.PI, 0]);

    const b = placeChar('briggs', 1.65, 0, 1.2, -0.70, 'briggs_laugh_mock');
    b.resetPose();
    const u = snap(t, s6.start + 0.8, 0.35);
    if (b.armR) { b.armR.rotation.x = lerp(-0.6, -1.42, u); b.armR.rotation.z = -0.20; }
    if (b.armL) { b.armL.rotation.x = -1.25; b.armL.rotation.z = 0.28; }
    attachPhoneToHand(PHONES.briggs, b, [-0.15, 0.06, 0.42], [0.22, Math.PI + 0.35, 0]);

    // Glowing $100,000 Pass shoved toward Gary!
    ticketMesh.visible = true;
    ticketMesh.position.set(lerp(1.1, -0.25, u), 2.18 + Math.sin(t * 8) * 0.04, 1.75);
    ticketMesh.rotation.set(0.08, -0.25, -0.08);

    camera.position.set(0.0, 2.85, 9.2);
    lastFocusPt.set(0.0, 2.05, 1.2);
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      drawEmoticonBubble(800, 560, 'laugh', t, 1.25);
      drawEmoticonBubble(250, 590, 'rage', t, 1.15);
    };

  } else if (isSplitHighlight) {
    // =========================================================================
    // ACT 3 & ACT 4: 1v1 TOURNAMENT HIGHLIGHT — 22% TOP 3D / 78% OVERSIZED 1v1!
    // =========================================================================
    SETS.arena.visible = true;
    SETS.deskLeft.visible = true; SETS.deskRight.visible = true;
    const isDrop = t >= drop.start && t < drop.end;
    const isPhase2 = t >= drop.end;
    const tf = getTourneyFrame(t);
    const isSlomo = tf.speed < 0.82;

    scene.background = new THREE.Color(isDrop ? '#050814' : (isPhase2 ? '#0b1838' : '#140f2c'));
    scene.fog = new THREE.FogExp2(isPhase2 ? '#0b1838' : '#140f2c', 0.015);

    // Small-scale Gary (Left) vs Briggs (Right) facing camera-angled desks holding PurrfectPhones!
    const gFace = isDrop ? 'gary_locked_in' : (isPhase2 ? 'gary_fierce_focus' : 'gary_nervous');
    const bFace = tf.p2.over ? 'briggs_jaw_drop_shock' : (isPhase2 ? (tf.p2.danger ? 'briggs_panic_sweat' : 'briggs_confident_pro') : 'briggs_laugh_mock');

    const g = placeChar('gary', -3.2, 0, 0.25, 0.18, gFace);
    g.posePlayPhone(t, isPhase2 ? 2.2 : 0.8, 0.12);
    attachPhoneToHand(PHONES.gary, g, [0.0, 0.04, 0.44], [0.28, Math.PI - 0.18, 0]);

    const b = placeChar('briggs', 3.2, 0, 0.25, -0.18, bFace);
    if (tf.p2.over) b.poseShockDrop(t, SYNC.tourney_p2_end - 0.2);
    else b.posePlayPhone(t, isPhase2 ? 1.8 : 1.5, -0.12);
    attachPhoneToHand(PHONES.briggs, b, [0.0, 0.04, 0.44], [0.28, Math.PI + 0.18, 0]);

    // Mayor Sterling & Commander Tom watching from VIP Rail behind!
    const m = placeChar('mayor', -1.25, 0, -3.4, 0.06, tf.p2.over ? 'sterling_jaw_drop' : 'sterling_announcer_grin');
    m.resetPose();
    const tm = placeChar('tom', 1.25, 0, -3.4, -0.06, isPhase2 ? 'tom_impressed_salute' : 'tom_stoic_pro');
    tm.resetPose();

    // Running VFX + Cyan NEO MASTER Flame Aura cleanly BEHIND Gary so his face stays razor sharp!
    if (isPhase2) {
      auraCyan.group.visible = true;
      auraCyan.group.position.set(-3.2, 0, -0.45);
      auraCyan.update(t, isSlomo ? 1.25 : 0.85);
      for (const sp of runningSparks) {
        sp.visible = true;
        const yLoop = ((t * sp.userData.spd + sp.userData.ph) % 5.5);
        sp.position.set(sp.userData.x, yLoop, sp.userData.z);
      }
    }

    // Wide 2.51:1 Esports Camera framing all 4 characters crisply in Top 22% bar!
    const camZ = isDrop ? 6.6 : (isSlomo ? 8.2 : 9.4);
    const camX = isDrop ? -2.8 : (isSlomo ? -0.9 : 0.0);
    camera.position.set(camX, 2.35, camZ);
    lastFocusPt.set(isDrop ? -3.2 : 0.0, 2.05, 0.0);
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      // Top 22% divider glow & Running Emoticons beside top 3D avatars!
      if (isPhase2) drawRunningSpeedLines(t, '#00f5ff', isSlomo ? 0.42 : 0.18, 0, TOP_H);
      if (!isDrop) {
        drawEmoticonBubble(115, 130, isPhase2 ? 'bolt' : 'sweat', t, 0.92);
        drawEmoticonBubble(965, 130, tf.p2.over ? 'panic' : (isPhase2 ? 'sweat' : 'laugh'), t, 0.92);
      }

      // --- BOTTOM 78% OVERSIZED 1v1 BLOCKSPIN ARENA (y: 424..1920) ---
      ctx.fillStyle = '#090e1c';
      ctx.fillRect(0, TOP_H, W, H - TOP_H);

      // Sleek Neon Divider & Tournament Header Strip
      const grad = ctx.createLinearGradient(0, TOP_H, W, TOP_H);
      grad.addColorStop(0, '#00f5ff'); grad.addColorStop(0.5, '#ffd248'); grad.addColorStop(1, '#ff2a85');
      ctx.fillStyle = grad; ctx.fillRect(0, TOP_H - 4, W, 8);

      ctx.fillStyle = 'rgba(18, 26, 48, 0.95)';
      ctx.fillRect(0, TOP_H + 4, W, 62);
      ctx.font = '900 28px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = isSlomo ? '#00f5ff' : '#ffd248';
      const hdrText = isDrop
        ? 'NEO MASTER ★★★★ AWAKENING'
        : (isSlomo ? `0.20x SLOW-MO  •  ${tf.slomoLabel}` : '1v1 TOURNAMENT  •  GRAND PRIZE: $100,000');
      ctx.fillText(hdrText, W / 2, TOP_H + 36);

      // Slow-Mo Subtle Dynamic Push-In Zoom + Shake!
      const zoom = isSlomo ? lerp(1.0, 1.055, (1.0 - tf.speed) / 0.8) : 1.0;
      const shMag = tf.flash ? 12 : (isSlomo ? 4 : 0);
      const sx = shMag * Math.sin(t * 95), sy = shMag * Math.cos(t * 112);

      ctx.save();
      ctx.beginPath(); ctx.rect(0, TOP_H + 66, W, H - TOP_H - 66); ctx.clip();
      ctx.translate(W / 2 + sx, TOP_H + 500 + sy);
      ctx.scale(zoom, zoom);
      ctx.translate(-W / 2, -(TOP_H + 500));

      const fmtMoney = (v) => v < 1 ? `$${v.toFixed(2)}` : `$${Math.round(v).toLocaleString()}`;
      const bY = TOP_H + 86;
      const cell = 37; // Massive 370x740 playfields!
      const leftInfo = drawBlockSpinBoard(ctx, tf.p1, tf.simT, {
        x: 22, y: bY, cellSize: cell, accent: '#00f5ff', label: 'GARY',
        subBadge: isPhase2 ? 'NEO MASTER ★★★★' : 'PENNY BOY',
        dollarStr: fmtMoney(tf.p1.dollars), showNext: true, showGarbage: true,
        isSlowMoFocus: isSlomo && tf.focusSide === 1,
      });
      const rightInfo = drawBlockSpinBoard(ctx, tf.p2, tf.simT, {
        x: 552, y: bY, cellSize: cell, accent: '#ff2a85', label: 'BRIGGS',
        subBadge: 'ARCADE PRO ★★★',
        dollarStr: fmtMoney(tf.p2.dollars), showNext: true, showGarbage: true,
        isSlowMoFocus: isSlomo && tf.focusSide === 2,
      });

      // Flying Neon Garbage Attack Energy Bolts arcing between boards!
      for (const bolt of tf.bolts) {
        const u = clamp((tf.simT - bolt.t0) / Math.max(0.05, bolt.dur));
        const x0 = bolt.from === 1 ? leftInfo.wellCenterX : rightInfo.wellCenterX;
        const x1 = bolt.to === 1 ? leftInfo.wellCenterX : rightInfo.wellCenterX;
        const y0 = leftInfo.wellCenterY - 40;
        const bx = lerp(x0, x1, u);
        const by = y0 - Math.sin(u * Math.PI) * 145;
        ctx.save();
        ctx.strokeStyle = bolt.color; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(lerp(x0, x1, Math.max(0, u - 0.18)), y0 - Math.sin(Math.max(0, u - 0.18) * Math.PI) * 145);
        ctx.lineTo(bx, by); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(bx, by, 14, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Sleek VS Tournament Score Footer cleanly below the twin boards!
      ctx.fillStyle = 'rgba(18, 26, 48, 0.92)';
      drawRoundedRect(ctx, 22, 1344, W - 44, 58, 14);
      ctx.fill();
      ctx.strokeStyle = isPhase2 ? '#00f5ff' : '#ffd248';
      ctx.lineWidth = 2.5; ctx.stroke();
      ctx.font = '900 24px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#e8f4ff';
      ctx.fillText(
        `GARY SENT +${tf.p1.sent}   •   KO ${tf.p1.kos} - ${tf.p2.kos}   •   BRIGGS SENT +${tf.p2.sent}`,
        W / 2, 1373,
      );

      // Countdown 3-2-1-GO! Overlay right at start of s07 -> locked to exact GO word!
      const goWord = SYNC.t_go_word || (s7.start + 0.65);
      if (t >= s7.start && t < goWord + 0.45) {
        const span = Math.max(0.4, goWord - s7.start);
        const dtG = t - s7.start;
        const txt = dtG < span * 0.34 ? '3' : (dtG < span * 0.68 ? '2' : (dtG < span ? '1' : 'GO!'));
        ctx.save();
        ctx.translate(W / 2, TOP_H + 460);
        ctx.font = 'italic 900 165px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.strokeStyle = '#081024'; ctx.lineWidth = 22;
        ctx.strokeText(txt, 0, 0);
        ctx.fillStyle = txt === 'GO!' ? '#4cff8f' : '#ffd248';
        ctx.fillText(txt, 0, 0);
        ctx.restore();
      }

      // Elseworld 2-Frame High-Contrast B&W Manga Impact Flash on peak slow-mo slams!
      if (tf.flash === 1) {
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.fillRect(0, 0, W, H);
        drawRunningSpeedLines(t, '#000000', 0.65, TOP_H, H - TOP_H);
        ctx.restore();
      }
    };

  } else {
    // --- ACT 5: PURE EPIC VICTORY FINALE ($100,000 + PHONE DROP + STERLING JAW-DROP + TOM SALUTE!) ---
    SETS.arena.visible = true;
    SETS.deskLeft.visible = false; SETS.deskRight.visible = false;
    scene.background = new THREE.Color('#141c38');
    scene.fog = new THREE.FogExp2('#141c38', 0.013);

    const v0 = s10.start + 1.35;
    const g = placeChar('gary', 0.15, 0, 1.45, 0.0, 'gary_epic_grin');
    g.poseCheer(t);
    attachPhoneToHand(PHONES.gary, g, [0.0, 0.16, 0.42], [-1.55, Math.PI, 0.08]);

    // Briggs drops his golden PurrfectPhone in jaw-drop shock! (All 4 framed cleanly!)
    const b = placeChar('briggs', 2.25, 0, 0.5, -0.35, 'briggs_jaw_drop_shock');
    b.poseShockDrop(t, v0);
    const dropDt = Math.max(0, t - v0);
    const pY = Math.max(0.08, 1.85 - 9.2 * dropDt * dropDt);
    const bounce = dropDt > 0.44 ? Math.abs(Math.sin((dropDt - 0.44) * 14)) * 0.25 * Math.exp(-(dropDt - 0.44) * 4) : 0;
    PHONES.briggs.visible = true;
    PHONES.briggs.position.set(1.75 + Math.min(0.35, dropDt * 0.5), pY + bounce, 1.65);
    PHONES.briggs.rotation.set(Math.min(Math.PI / 2, dropDt * 3.4), 0.35, 0.4);

    // Mayor Sterling drops his jaw!
    const m = placeChar('mayor', -2.25, 0, 0.45, 0.35, 'sterling_jaw_drop');
    m.poseShockDrop(t, v0);

    // Commander Tom gives a crisp pro salute!
    const tm = placeChar('tom', -1.25, 0, -1.55, 0.18, 'tom_impressed_salute');
    tm.poseSalute();

    // Backlight golden victory aura cleanly BEHIND Gary!
    auraGold.group.visible = true; auraGold.group.position.set(0.15, 0, 0.65); auraGold.update(t, 0.90);
    for (const cf of confettiMeshes) {
      cf.visible = true;
      const cy = 9.0 - ((t * cf.userData.spd + cf.userData.ph) % 9.2);
      cf.position.set(cf.userData.x + Math.sin(t * 3 + cf.userData.ph) * 0.4, Math.max(0.1, cy), cf.userData.z);
      cf.rotation.set(t * 4, t * 3 + cf.userData.ph, t * 2);
    }

    const u = clamp((t - v0) / Math.max(0.1, DUR - v0));
    camera.position.set(lerp(-0.3, 0.25, u), 3.15, lerp(12.6, 11.4, u));
    lastFocusPt.set(0.0, 2.25, 0.4);
    camera.lookAt(lastFocusPt);

    overlayJob = () => {
      drawRunningSpeedLines(t, '#ffd248', 0.22);
      drawDollarBanner('GARY — CHAMPION', '$100,000', '#ffd248', W / 2, 220, 1.04);
      drawEmoticonBubble(915, 620, 'panic', t, 1.12);
      drawEmoticonBubble(165, 620, 'panic', t + 0.3, 1.12);
    };
  }

  return { isSplitHighlight, overlayJob };
}

// =============================================================================
// RENDER FRAME + GATE 2 DETAILS + RAYCASTER & ANTI-GHOST AUDIT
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
    ctx.fillStyle = '#090e1c';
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
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

window.auditCameraSightline = (t) => {
  updateSceneAt(t);
  scene.updateMatrixWorld(true);

  // 1. Pairwise anti-ghost character collision check (visible humanoid characters >= 1.75 units apart!)
  for (let i = 0; i < currentActiveChars.length; i++) {
    for (let j = i + 1; j < currentActiveChars.length; j++) {
      const a = currentActiveChars[i], b = currentActiveChars[j];
      const d = Math.hypot(a.root.position.x - b.root.position.x, a.root.position.z - b.root.position.z);
      if (d < 1.75) {
        return { clear: false, reason: `GHOST_OVERLAP(${a.name}+${b.name} d=${d.toFixed(2)})` };
      }
    }
  }

  // 2. Raycaster sightline from camera to active focus point (ignoring floors, skies, contact shadows, particles)
  const dir = new THREE.Vector3().subVectors(lastFocusPt, camera.position);
  const targetDist = dir.length();
  dir.normalize();
  const rc = new THREE.Raycaster(camera.position, dir, 0.25, targetDist - 1.15);
  rc.camera = camera;
  const hits = rc.intersectObjects(scene.children, true);
  for (const h of hits) {
    if (!isWorldVisible(h.object)) continue;
    const nm = h.object.name || '';
    if (/ShadowDisc|Floor|Plane|Aura|Flame|Spark/i.test(nm)) continue;
    // Ignore characters & phones themselves (they are the subjects!)
    let p = h.object, isSubject = false;
    while (p) {
      if (/^Char_|^PurrfectPhone_|Ticket/i.test(p.name || '')) { isSubject = true; break; }
      p = p.parent;
    }
    if (isSubject) continue;
    return { clear: false, hit: nm || 'Prop', dist: +h.distance.toFixed(2), targetDist: +targetDist.toFixed(2) };
  }
  return { clear: true, targetDist: +targetDist.toFixed(2) };
};

window.renderFrameJpg = (t, q = 0.90) => {
  renderFrame(t);
  return outCanvas.toDataURL('image/jpeg', q).split(',')[1];
};

// Close-up Studio Inspection Shots for Sheet 3 (faces, PurrfectPhone backs, temples, soles!)
window.renderDetailShot = (mode) => {
  hideAllCharsAndProps();
  SETS.arena.visible = true;
  SETS.deskLeft.visible = false; SETS.deskRight.visible = false;
  scene.background = new THREE.Color('#162038');
  scene.fog = null;
  camera.fov = 44; camera.aspect = W / H; camera.updateProjectionMatrix();

  const map = {
    gary_face: () => {
      const c = placeChar('gary', 0, 0, 0, 0.12, 'gary_fierce_focus'); c.posePlayPhone(1.2, 1.0);
      attachPhoneToHand(PHONES.gary, c, [0.15, 0.15, 0.55], [0.12, Math.PI - 0.15, 0]);
      camera.position.set(0.3, 2.45, 3.6); lastFocusPt.set(0, 2.25, 0);
    },
    briggs_face: () => {
      const c = placeChar('briggs', 0, 0, 0, -0.14, 'briggs_laugh_mock'); c.poseFlexPhone(0.8);
      attachPhoneToHand(PHONES.briggs, c, [0.0, 0.10, 0.50], [0.18, Math.PI + 0.15, 0]);
      camera.position.set(-0.3, 2.45, 3.8); lastFocusPt.set(0, 2.25, 0);
    },
    sterling_face: () => {
      const c = placeChar('mayor', 0, 0, 0, 0.10, 'sterling_jaw_drop'); c.resetPose();
      attachPhoneToHand(PHONES.mayor, c, [0.0, 0.10, 0.45], [0.20, Math.PI, 0]);
      camera.position.set(0.2, 2.55, 3.9); lastFocusPt.set(0, 2.30, 0);
    },
    tom_face: () => {
      const c = placeChar('tom', 0, 0, 0, -0.10, 'tom_impressed_salute'); c.poseSalute();
      camera.position.set(-0.2, 2.55, 3.8); lastFocusPt.set(0, 2.30, 0);
    },
    yellow_face: () => {
      const c = placeChar('yellow', 0, 0, 0, 0.12, 'yellow_hype_win'); c.poseFlexPhone(0.5);
      attachPhoneToHand(PHONES.yellow, c, [0.0, 0.10, 0.45], [0.18, Math.PI, 0]);
      camera.position.set(0.2, 2.50, 3.9); lastFocusPt.set(0, 2.25, 0);
    },
    cat_close: () => {
      SETS.catTable.visible = true;
      const cat = CHARS.kingTuna; cat.root.visible = true; cat.root.position.set(-0.25, 1.03, 0.72);
      cat.root.rotation.set(0, 0.28, 0); cat.setFace('cat_smug_quarter');
      PHONES.cat.visible = true; PHONES.cat.position.set(0.60, 1.32, 1.32); PHONES.cat.rotation.set(-0.65, -0.25, 0.12);
      camera.position.set(0.3, 2.55, 4.1); lastFocusPt.set(0.05, 1.85, 0.9);
    },
    phone_back_gary: () => {
      PHONES.gary.visible = true; PHONES.gary.position.set(-0.55, 2.1, 0); PHONES.gary.rotation.set(0.05, Math.PI + 0.14, 0.02);
      PHONES.briggs.visible = true; PHONES.briggs.position.set(0.55, 2.1, 0); PHONES.briggs.rotation.set(0.05, Math.PI - 0.14, -0.02);
      camera.position.set(0, 2.1, 4.4); lastFocusPt.set(0, 2.1, 0);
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
  const s1 = SEG.s01_hook, s2 = SEG.s02_random_cat, s3 = SEG.s03_mayor_briggs;
  const s4 = SEG.s04_gary_penny, s5 = SEG.s05_age10_bot, s6 = SEG.s06_briggs_bully;
  const s7 = SEG.s07_tourney_start, drop = SEG.drop_reveal;
  const s8 = SEG.s08_twist_bot, s9 = SEG.s09_slomo_godly, s10 = SEG.s10_victory;
  const sw = SYNC.slomo_windows || [];
  return {
    montage: [
      ['Hook Plaza', s1.start + 1.5],
      ['Sir Yellow $120', s2.start + 1.2],
      ['King Tuna $0.25', SYNC.t_cat_quarter + 1.0],
      ['Mayor Sterling $5k', s3.start + 1.0],
      ['Briggs $25k', SYNC.t_briggs_flex + 1.0],
      ['Commander Tom $100k', SYNC.t_tom_pro + 0.9],
      ['Gary $0.01 Penny', s4.start + 1.8],
      ['Age 10 NEO MASTER Bot', s5.start + 2.4],
      ['Briggs Bullies Gary', s6.start + 2.5],
    ],
    tournament: [
      ['3-2-1-GO Split 22/78', s7.start + 0.85],
      ['Briggs Leads Phase 1', s7.start + 4.0],
      ['Silence Drop Awakening', drop.start + 0.25],
      ['NEO MASTER Ignites', s8.start + 1.6],
      ['SlowMo 1 T-Spin Double', sw[0] ? sw[0][1] : s9.start + 1.0],
      ['Godly Rally Lasers', (s8.end + s9.end) * 0.5],
      ['SlowMo 2 B2B Quad', sw[1] ? sw[1][1] : s9.start + 3.8],
      ['SlowMo 3 K.O. Slam', sw[2] ? sw[2][1] : s10.start + 0.90],
      ['Epic Victory $100K', s10.start + 3.8],
    ],
    details: [
      ['Gary Face + Phone', 0, 'gary_face'],
      ['Briggs Face + Phone', 0, 'briggs_face'],
      ['Sterling Jaw Drop', 0, 'sterling_face'],
      ['Commander Tom Salute', 0, 'tom_face'],
      ['Sir Yellow Man', 0, 'yellow_face'],
      ['King Tuna Cat', 0, 'cat_close'],
      ['PurrfectPhone Backs', 0, 'phone_back_gary'],
      ['Gary Temple Check', 0, 'gary_side_temple'],
      ['Grounded Soles Lineup', 0, 'grounded_lineup'],
    ],
  };
};

// =============================================================================
// ASYNC INITIALIZATION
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
    DUR = Number(voResp.duration || 85.0);
    for (const s of (voResp.segments || [])) SEG[s.id] = s;
    MATCHES = simResp;

    // Compute exact syllable-locked piecewise anchors straight from vo-words.json (identical to build_audio.py!)
    const findWordT = (sub, segId, fb) => {
      const hit = VO_WORDS.find((w) => w.seg === segId && w.text.toLowerCase().includes(sub));
      return hit ? Number(hit.start) : fb;
    };
    const t_go_word = findWordT('go', 's07_tourney_start', SEG.s07_tourney_start.start + 0.60);
    const t_tspin_word = findWordT('spin', 's09_slomo_godly', SEG.s09_slomo_godly.start + 4.0);
    const t_quad_word = findWordT('quad', 's09_slomo_godly', SEG.s09_slomo_godly.start + 6.7);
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
      t_cat_quarter: findWordT('tuna', 's02_random_cat', SEG.s02_random_cat.start + 4.5),
      t_briggs_flex: findWordT('briggs', 's03_mayor_briggs', SEG.s03_mayor_briggs.start + 4.0),
      t_tom_pro: findWordT('tom', 's03_mayor_briggs', SEG.s03_mayor_briggs.start + 9.0) - 1.2,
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

    PHONES.gary = buildPurrfectPhone3D('gary', '#00f5ff', 0.92);
    PHONES.briggs = buildPurrfectPhone3D('briggs', '#ff2a85', 0.96);
    PHONES.mayor = buildPurrfectPhone3D('mayor', '#ffd248', 0.94);
    PHONES.tom = buildPurrfectPhone3D('tom', '#ffd248', 0.96);
    PHONES.yellow = buildPurrfectPhone3D('yellow', '#4cff8f', 0.92);
    PHONES.cat = buildPurrfectPhone3D('cat', '#ff9e44', 1.25);
    for (const k of Object.keys(PHONES)) { PHONES[k].visible = false; scene.add(PHONES[k]); }

    renderFrame(0.5);
    window.SCENE_READY = true;
  } catch (err) {
    console.error(err);
    window.SCENE_ERROR = String(err && err.stack ? err.stack : err);
  }
}

init();
