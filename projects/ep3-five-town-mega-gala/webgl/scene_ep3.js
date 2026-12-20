// Episode 3: "In This Town, 5 Mayors Tried To Bankrupt Me With 10,000 CATS"
// Real-Time Three.js WebGL 3D Story Studio loading Blender 5.3 .glb cast & prop rigs,
// photographic PBR textures, modular 4-layer face swaps + lip-sync, 12-principles acting,
// 3-point + golden rim lighting, mood morphing, and Lilita One karaoke captions.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const W = 1080, H = 1920;
const outCanvas = document.getElementById('out');
const ctx = outCanvas.getContext('2d');

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * clamp(t);
const smoothstep = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const easeOutBack = (t) => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
const deg = (d) => d * Math.PI / 180;

// --- PROCEDURAL CANVAS TEXTURES FOR DIEGETIC SIGNS, CLOCK, SCROLL, TABLET ---
function makeSignTexture(lines, bgHex = '#7a5230', borderHex = '#4b2f18', textColors = ['#fff5d6', '#ffe44d']) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = bgHex; g.fillRect(0, 0, 1024, 512);
  // Wood plank grain lines
  g.strokeStyle = 'rgba(30,16,8,0.22)'; g.lineWidth = 4;
  for (let y = 32; y < 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  g.strokeStyle = borderHex; g.lineWidth = 26; g.strokeRect(13, 13, 998, 486);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const step = 410 / lines.length;
  lines.forEach((ln, i) => {
    const fs = i === 0 ? Math.min(108, Math.floor(880 / Math.max(6, ln.length * 0.62))) : Math.min(82, Math.floor(880 / Math.max(6, ln.length * 0.56)));
    g.font = `900 ${fs}px "Lilita One", "Arial Black", sans-serif`;
    const y = 78 + step * (i + 0.5);
    g.lineWidth = Math.max(8, fs * 0.14); g.strokeStyle = '#18100a';
    g.strokeText(ln, 512, y);
    g.fillStyle = textColors[i % textColors.length];
    g.fillText(ln, 512, y);
  });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeClockCanvas() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return {
    tex,
    draw(minutesPast11) {
      const g = c.getContext('2d');
      g.clearRect(0, 0, 512, 512);
      g.fillStyle = '#fff9ec'; g.beginPath(); g.arc(256, 256, 236, 0, Math.PI * 2); g.fill();
      g.lineWidth = 26; g.strokeStyle = '#d49a2a'; g.stroke();
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6 - Math.PI / 2;
        g.strokeStyle = i % 3 === 0 ? '#2b1e14' : '#7a6856';
        g.lineWidth = i % 3 === 0 ? 14 : 7;
        g.beginPath();
        g.moveTo(256 + Math.cos(a) * 174, 256 + Math.sin(a) * 174);
        g.lineTo(256 + Math.cos(a) * 208, 256 + Math.sin(a) * 208);
        g.stroke();
      }
      // Hour hand (11 -> 12)
      const hrAng = ((11 + minutesPast11 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
      g.strokeStyle = '#1e1612'; g.lineWidth = 20; g.lineCap = 'round';
      g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.cos(hrAng) * 118, 256 + Math.sin(hrAng) * 118); g.stroke();
      // Minute hand
      const minAng = (minutesPast11 / 60) * Math.PI * 2 - Math.PI / 2;
      g.strokeStyle = '#d62828'; g.lineWidth = 13;
      g.beginPath(); g.moveTo(256, 256); g.lineTo(256 + Math.cos(minAng) * 168, 256 + Math.sin(minAng) * 168); g.stroke();
      g.fillStyle = '#d49a2a'; g.beginPath(); g.arc(256, 256, 18, 0, Math.PI * 2); g.fill();
      tex.needsUpdate = true;
    }
  };
}

// --- MODULAR FACE COMPOSITOR (SKIN + HAIR-FREE TRANSPARENT FACE PNG) ---
const faceImgCache = new Map();
function loadImg(url) {
  return new Promise((res, rej) => {
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => res(im); im.onerror = rej; im.src = url;
  });
}

async function preloadFaces() {
  const list = [
    'gary_face_neutral', 'gary_face_smirk', 'gary_face_star', 'gary_face_shock',
    'gary_face_blink', 'gary_face_talk_B', 'gary_face_talk_D', 'gary_face_talk_E',
    'briggs_face_smug', 'briggs_face_laugh', 'briggs_face_shock', 'briggs_face_dizzy',
    'chloe_face_smug', 'chloe_face_laugh', 'chloe_face_shock', 'chloe_face_confused',
    'sterling_face_smug', 'sterling_face_grin', 'sterling_face_whisper',
    'mayor_face_smug', 'mayor_face_shock', 'mayor_face_retired_grin',
    'gala_cat_face'
  ];
  await Promise.all(list.map(async (k) => {
    faceImgCache.set(k, await loadImg(`/assets/characters/textures/${k}.png`));
  }));
}

function makeFaceTexture(skinHex, faceKey) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = skinHex; g.fillRect(0, 0, 512, 512);
  const im = faceImgCache.get(faceKey);
  if (im) g.drawImage(im, 0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.flipY = false; // glTF UV convention!
  return tex;
}

// --- RIG WRAPPER FOR BLENDER 5.3 GLB CHARACTERS ---
class RigChar {
  constructor(gltfScene, prefix, skinHex, facePrefix) {
    this.root = SkeletonUtils.clone(gltfScene);
    this.prefix = prefix;
    this.skinHex = skinHex;
    this.facePrefix = facePrefix;
    this.faceCache = new Map();
    this.curFace = '';

    this.root.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true; o.receiveShadow = true;
        if (o.material) o.material = o.material.clone();
      }
    });
    this.torso = this.find('Torso');
    this.head = this.find('Head');
    this.headMesh = this.find('HeadMesh');
    this.armL = this.find('Arm_L');
    this.armR = this.find('Arm_R');
    this.legL = this.find('Leg_L');
    this.legR = this.find('Leg_R');
    this.baseTorsoY = this.torso ? this.torso.position.y : 2.0;
    this.baseScale = 1.0;
  }
  find(suffix) {
    return this.root.getObjectByName(`${this.prefix}_${suffix}`) || this.root.getObjectByName(suffix);
  }
  setVis(suffix, vis) {
    const o = this.find(suffix);
    if (o) o.visible = vis;
  }
  setFace(expr) {
    const key = `${this.facePrefix}_face_${expr}`;
    if (this.curFace === key || !this.headMesh) return;
    this.curFace = key;
    if (!this.faceCache.has(key)) this.faceCache.set(key, makeFaceTexture(this.skinHex, key));
    const mat = this.headMesh.material;
    mat.map = this.faceCache.get(key);
    mat.color.set('#ffffff');
    mat.roughness = 0.44;
    mat.needsUpdate = true;
  }
  tintOutfit(hexColor) {
    const col = new THREE.Color(hexColor);
    this.root.traverse((o) => {
      if (o.isMesh && (o.name.includes('TorsoMesh') || o.name.includes('Sleeve'))) {
        o.material.color.copy(col);
      }
    });
  }
  pose({ x = 0, y = 0, z = 0, yaw = 0, lean = 0, headY = 0, headX = 0, headZ = 0,
         aLx = 0, aLz = 0, aRx = 0, aRz = 0, lLx = 0, lRx = 0, bob = 0, squash = 1.0 } = {}) {
    this.root.position.set(x, y, z);
    this.root.rotation.set(0, yaw, 0);
    const inv = 1 / Math.sqrt(Math.max(0.5, squash));
    this.root.scale.set(this.baseScale * inv, this.baseScale * squash, this.baseScale * inv);
    if (this.torso) { this.torso.position.y = this.baseTorsoY + bob; this.torso.rotation.set(lean, 0, 0); }
    if (this.head) this.head.rotation.set(headX, headY, headZ);
    if (this.armL) this.armL.rotation.set(aLx, 0, aLz);
    if (this.armR) this.armR.rotation.set(aRx, 0, aRz);
    if (this.legL) this.legL.rotation.set(lLx, 0, 0);
    if (this.legR) this.legR.rotation.set(lRx, 0, 0);
  }
  idle(t, seed = 0) {
    const ph = t * 2.5 + seed * 1.7;
    if (this.torso) this.torso.position.y = this.baseTorsoY + Math.sin(ph) * 0.045;
    if (this.head) {
      this.head.rotation.y += Math.sin(ph * 0.42) * 0.06;
      this.head.rotation.z += Math.sin(ph * 0.58) * 0.03;
    }
  }
}

// --- MAIN EPISODE 3 ENGINE ---
async function init() {
  await document.fonts.ready;
  await preloadFaces();

  const voData = await (await fetch('/projects/ep3-five-town-mega-gala/assets/audio/vo-words-ep3.json')).json();
  const segById = Object.fromEntries(voData.segments.map((s) => [s.id, s]));
  const DUR = voData.duration;
  const words = voData.words || [];

  // Build crisp 2-3 word karaoke chunks STRICTLY within each segment (never crossing beats like HUSS!)
  const chunks = [];
  for (const s of voData.segments) {
    if (!s.text) continue;
    const sWords = words.filter((w) => w.seg === s.id);
    let cur = [], curLen = 0;
    for (const w of sWords) {
      if (cur.length && (cur.length >= 3 || curLen + 1 + w.text.length > 18)) {
        chunks.push(cur); cur = []; curLen = 0;
      }
      cur.push(w); curLen += (curLen ? 1 : 0) + w.text.length;
      if (cur.length >= 2 && /[.!?,;:]$/.test(w.text)) { chunks.push(cur); cur = []; curLen = 0; }
    }
    if (cur.length) chunks.push(cur);
  }

  // Setup Three.js WebGL Renderer
  const glCanvas = document.createElement('canvas'); glCanvas.width = W; glCanvas.height = H;
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#66b8ff');
  scene.fog = new THREE.Fog('#88ccff', 28, 115);

  const camera = new THREE.PerspectiveCamera(40, W / H, 0.15, 220);

  // 3-Point + Warm Golden Rim Lighting Rig!
  const hemi = new THREE.HemisphereLight('#a8dcff', '#3a667a', 0.95);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight('#fff0d2', 1.85);
  keyLight.position.set(16, 26, 18);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2; keyLight.shadow.camera.far = 90;
  keyLight.shadow.camera.left = -28; keyLight.shadow.camera.right = 28;
  keyLight.shadow.camera.top = 28; keyLight.shadow.camera.bottom = -28;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#ffbe55', 1.35);
  rimLight.position.set(-14, 18, -20);
  scene.add(rimLight);

  const cosmicLight = new THREE.PointLight('#52e5ff', 0.0, 26, 1.5);
  scene.add(cosmicLight);

  // Load Real Photographic PBR Textures from studio library!
  const texLoader = new THREE.TextureLoader();
  const loadPBR = (name, rx = 1, ry = 1) => {
    const t = texLoader.load(`/suite-tex/${name}`);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    return t;
  };
  const texPlanks = loadPBR('planks.jpg', 5, 8);
  const texWood = loadPBR('wood.jpg', 2, 2);
  const texBrick = loadPBR('brick.jpg', 3, 4);
  const texStone = loadPBR('stone.jpg', 3, 3);
  const texGrass = loadPBR('grass.jpg', 8, 8);
  const texCobble = loadPBR('cobble.jpg', 4, 4);

  // --- WORLD BUILD: GRAND FLOATING LAKE PIER, WATER, BRIDGE, CLOCKTOWER, VIP CANOPY ---
  // Animated sparkling turquoise lake water plane
  const waterGeo = new THREE.PlaneGeometry(240, 240, 24, 24);
  const waterMat = new THREE.MeshStandardMaterial({ color: '#1b8ec8', roughness: 0.20, metalness: 0.28 });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.rotation.x = -Math.PI / 2; water.position.y = -2.2; water.receiveShadow = true;
  scene.add(water);

  // Distant sunny green hills & coastline islands
  const islandMat = new THREE.MeshStandardMaterial({ map: texGrass, color: '#8ad468', roughness: 0.85 });
  for (const [ix, iz, ir, ih] of [[-42, -55, 22, 12], [38, -62, 28, 16], [0, -78, 36, 18], [-55, 18, 20, 10], [52, 20, 24, 12]]) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(ir, ih, 8), islandMat);
    hill.position.set(ix, ih * 0.4 - 2.4, iz);
    scene.add(hill);
  }

  // Grand Wooden Lake Pier Deck (y = 0, x in [-10..10], z in [-14..14])
  const pierMat = new THREE.MeshStandardMaterial({ map: texPlanks, color: '#d8b48c', roughness: 0.78 });
  const timberMat = new THREE.MeshStandardMaterial({ map: texWood, color: '#7a5234', roughness: 0.84 });
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(20, 0.8, 28), pierMat);
  pierDeck.position.set(0, -0.4, 0); pierDeck.receiveShadow = true; pierDeck.castShadow = true;
  scene.add(pierDeck);

  // Pier wooden pilings going into lake water + front railings
  for (let px = -9; px <= 9; px += 4.5) {
    for (let pz = -13; pz <= 13; pz += 6.5) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 4.6, 12), timberMat);
      post.position.set(px, -1.5, pz); post.castShadow = true; post.receiveShadow = true;
      scene.add(post);
    }
  }
  // Wooden pier bollard rails along sides
  for (const sx of [-9.5, 9.5]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 27), timberMat);
    rail.position.set(sx, 1.35, 0); scene.add(rail);
    for (let pz = -12; pz <= 12; pz += 6) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.8, 0.42), timberMat);
      p.position.set(sx, 0.7, pz); p.castShadow = true; scene.add(p);
    }
  }

  // GRAND WELCOME ARCH ("MEGA GALA — 10,000 CATS") at z = -6.5
  const archGrp = new THREE.Group(); archGrp.position.set(0, 0, -6.5);
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f8c42c', roughness: 0.24, metalness: 0.78 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#d82e3f', roughness: 0.52 });
  for (const sx of [-7.2, 7.2]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 9.4, 16), goldMat);
    pillar.position.set(sx, 4.7, 0); pillar.castShadow = true; archGrp.add(pillar);
  }
  const bannerSign = new THREE.Mesh(
    new THREE.BoxGeometry(15.0, 2.7, 0.42),
    new THREE.MeshStandardMaterial({ map: makeSignTexture(['MEGA GALA', '10,000 CATS'], '#7e1a30', '#f6c432', ['#ffe852', '#ffffff']), roughness: 0.42 })
  );
  bannerSign.position.set(0, 8.8, 0); bannerSign.castShadow = true; archGrp.add(bannerSign);
  scene.add(archGrp);

  // CLUE 1 UNDER-PIER SIGN ("NO FISHING — 50,000 KING TUNA") nailed onto front pier pilings right above the water!
  const clueSign = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 2.4, 0.24),
    new THREE.MeshStandardMaterial({ map: makeSignTexture(['NO FISHING', '50,000 KING TUNA BELOW'], '#5e4228', '#362312', ['#ffdf66', '#9ef0ff']), roughness: 0.84 })
  );
  clueSign.position.set(0.0, -0.75, 14.15);
  clueSign.rotation.x = deg(8);
  scene.add(clueSign);

  // VIP CANOPY STAGE (at z = -3.2, elevated purple & gold stage for Briggs & 5 Mayors!)
  const vipGrp = new THREE.Group(); vipGrp.position.set(0, 0, -3.2);
  const vipFloor = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.9, 5.4), new THREE.MeshStandardMaterial({ map: texCobble, color: '#5c2d91', roughness: 0.55 }));
  vipFloor.position.y = 0.45; vipFloor.receiveShadow = true; vipFloor.castShadow = true; vipGrp.add(vipFloor);
  const vipTrim = new THREE.Mesh(new THREE.BoxGeometry(13.1, 0.24, 5.7), goldMat);
  vipTrim.position.y = 0.88; vipGrp.add(vipTrim);
  for (const sx of [-5.9, 5.9]) for (const sz of [-2.3, 2.3]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 6.2, 12), goldMat);
    col.position.set(sx, 3.8, sz); vipGrp.add(col);
  }
  const vipRoof = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.65, 5.8), redMat);
  vipRoof.position.y = 7.0; vipRoof.castShadow = true; vipGrp.add(vipRoof);
  scene.add(vipGrp);

  // PIER CLOCKTOWER + ANIMATED CLOCK & GIANT BRASS BELL (at z = -11.5)
  const towerGrp = new THREE.Group(); towerGrp.position.set(0, 0, -11.8);
  const towerBody = new THREE.Mesh(new THREE.BoxGeometry(6.2, 12.5, 5.6), new THREE.MeshStandardMaterial({ map: texBrick, color: '#e6b89c', roughness: 0.80 }));
  towerBody.position.y = 6.25; towerBody.castShadow = true; towerBody.receiveShadow = true; towerGrp.add(towerBody);
  const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(5.0, 3.6, 4), new THREE.MeshStandardMaterial({ map: texStone, color: '#39557a', roughness: 0.72 }));
  towerRoof.position.y = 14.3; towerRoof.rotation.y = Math.PI / 4; towerGrp.add(towerRoof);
  const clockUI = makeClockCanvas(); clockUI.draw(54);
  const clockDisc = new THREE.Mesh(new THREE.CircleGeometry(2.25, 32), new THREE.MeshBasicMaterial({ map: clockUI.tex }));
  clockDisc.position.set(0, 9.6, 2.86); towerGrp.add(clockDisc);
  const brassBell = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.5, 20), goldMat);
  brassBell.position.set(0, 12.4, 2.2); towerGrp.add(brassBell);
  scene.add(towerGrp);

  // WOODEN SUPPLY BRIDGE (extends to the right x = +10 .. +28 so Briggs can SNAP IT IN HALF!)
  const bridgeGrp = new THREE.Group(); bridgeGrp.position.set(10.0, 0, 2.5);
  const bridgeHalfL = new THREE.Group();
  const bDeckL = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.65, 4.6), pierMat);
  bDeckL.position.set(3.75, -0.32, 0); bDeckL.castShadow = true; bDeckL.receiveShadow = true; bridgeHalfL.add(bDeckL);
  bridgeGrp.add(bridgeHalfL);

  const bridgeHalfR = new THREE.Group(); bridgeHalfR.position.set(15.0, 0, 0);
  const bDeckR = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.65, 4.6), pierMat);
  bDeckR.position.set(-3.75, -0.32, 0); bDeckR.castShadow = true; bDeckR.receiveShadow = true; bridgeHalfR.add(bDeckR);
  bridgeGrp.add(bridgeHalfR);
  scene.add(bridgeGrp);

  // Far Shore & Tuna Truck stopped beyond the snapped bridge!
  const farShore = new THREE.Mesh(new THREE.BoxGeometry(16, 2.6, 18), islandMat);
  farShore.position.set(33, -1.2, 2.5); scene.add(farShore);
  const truckGrp = new THREE.Group(); truckGrp.position.set(28.2, 0.1, 2.5);
  const trCab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.4, 2.6), new THREE.MeshStandardMaterial({ color: '#e63946', roughness: 0.35 }));
  trCab.position.set(-1.8, 1.5, 0); truckGrp.add(trCab);
  const trBox = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.0, 2.8), new THREE.MeshStandardMaterial({ map: makeSignTexture(['TUNA EXPRESS'], '#f4f7fb', '#2a6f97', ['#1d4e89']), roughness: 0.45 }));
  trBox.position.set(1.8, 1.8, 0); truckGrp.add(trBox);
  scene.add(truckGrp);

  // --- VFX OBJECTS (SONAR RINGS, SKYSCRAPER WATER GEYSER, ROYAL CAPITAL SCROLL) ---
  const sonarRings = [];
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.6, 1.05, 48),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#52f0ff' : '#d26eff', side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.set(0, -2.02, 16.0); ring.visible = false;
    scene.add(ring); sonarRings.push(ring);
  }

  const geyserGrp = new THREE.Group(); geyserGrp.position.set(0, -2.2, 16.5); geyserGrp.visible = false;
  const geyserCore = new THREE.Mesh(
    new THREE.CylinderGeometry(2.4, 3.8, 34, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: '#c8f4ff', emissive: '#66d8ff', emissiveIntensity: 0.65, transparent: true, opacity: 0.85, roughness: 0.15, side: THREE.DoubleSide })
  );
  geyserCore.position.y = 17; geyserGrp.add(geyserCore);
  const splashBubbles = [];
  for (let i = 0; i < 24; i++) {
    const sp = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 + (i % 3) * 0.4, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#a8ecff', emissiveIntensity: 0.35, roughness: 0.25 }));
    geyserGrp.add(sp); splashBubbles.push(sp);
  }
  scene.add(geyserGrp);

  // Giant Golden Episode 4 Teaser Scroll ("ROYAL CAT CAPITAL — 100,000 CATS")
  const ep4Scroll = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 3.1, 0.18),
    new THREE.MeshStandardMaterial({ map: makeSignTexture(['ROYAL CAT CAPITAL', 'INVITE: 100,000 CATS'], '#fce29a', '#d49a2a', ['#9e1c2c', '#1c1824']), roughness: 0.4 })
  );
  ep4Scroll.visible = false;
  scene.add(ep4Scroll);

  // --- LOAD ALL BLENDER 5.3 GLB HERO RIGS & PROPS! ---
  const gltfLoader = new GLTFLoader();
  const loadGLB = (name) => gltfLoader.loadAsync(`/assets/characters/${name}`);
  const [
    gGary, gCat, gBriggs, gChloe, gSterling, gMayor, gGalaCat, gTuna, gBowl
  ] = await Promise.all([
    loadGLB('gary_ep3.glb'), loadGLB('cosmic_cat_v3.glb'), loadGLB('briggs_v3.glb'),
    loadGLB('chloe_v3.glb'), loadGLB('sterling_raincoat.glb'), loadGLB('rival_mayor_v3.glb'),
    loadGLB('gala_cat_v3.glb'), loadGLB('king_tuna_v3.glb'), loadGLB('tuna_bowl_v3.glb'),
  ]);

  const gary = new RigChar(gGary.scene, 'Gary_ep3', '#f2c096', 'gary');
  const briggs = new RigChar(gBriggs.scene, 'Briggs_v3', '#eec29e', 'briggs');
  const chloe = new RigChar(gChloe.scene, 'Chloe_v3', '#f4caa8', 'chloe');
  const sterling = new RigChar(gSterling.scene, 'Sterling_v3', '#ecc09a', 'sterling');
  scene.add(gary.root, briggs.root, chloe.root, sterling.root);

  // Cosmic Galaxy Kitten
  const cosmicCat = SkeletonUtils.clone(gCat.scene);
  cosmicCat.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(cosmicCat);

  // 5 Distinct Jewel-Toned Rival Mayors!
  const mayorColors = ['#b81d38', '#147a4c', '#1e4ea8', '#b88414', '#6d2891'];
  const mayors = mayorColors.map((col) => {
    const m = new RigChar(gMayor.scene, 'RivalMayor_v3', '#f0c6a2', 'mayor');
    m.tintOutfit(col);
    scene.add(m.root);
    return m;
  });

  // 42 Colorful Hungry Gala Cats across the pier!
  const catPalette = ['#ff8fc4', '#ffb84d', '#f5e2c4', '#72c8ff', '#b58cff', '#ff7b54', '#ffe26a'];
  const galaCats = [];
  for (let i = 0; i < 42; i++) {
    const c = SkeletonUtils.clone(gGalaCat.scene);
    const colHex = catPalette[i % catPalette.length];
    const fTex = makeFaceTexture(colHex, 'gala_cat_face');
    const cColor = new THREE.Color(colHex);
    c.traverse((o) => {
      if (o.isMesh) {
        o.material = o.material.clone();
        if (o.name.includes('Body')) { o.material.map = fTex; o.material.color.set('#ffffff'); }
        else if (!o.name.includes('Bell')) { o.material.color.copy(cColor); }
        o.castShadow = true;
      }
    });
    const ring = Math.floor(i / 14);
    const angle = (i % 14) / 14 * Math.PI * 2 + ring * 0.4;
    const rad = 4.6 + ring * 2.5 + (i % 3) * 0.5;
    c.userData = { bx: Math.cos(angle) * rad * 1.15, bz: Math.sin(angle) * rad * 0.95 + 2.0, seed: i * 1.37 };
    c.scale.setScalar(0.82 + (i % 3) * 0.08);
    scene.add(c); galaCats.push(c);
  }

  // 48 Leaping King Tuna!
  const tunas = [];
  for (let i = 0; i < 48; i++) {
    const tn = SkeletonUtils.clone(gTuna.scene);
    tn.scale.setScalar(0.75 + (i % 4) * 0.14);
    tn.userData = { seed: i * 2.13, idx: i };
    tn.visible = false;
    scene.add(tn); tunas.push(tn);
  }

  // 28 Golden Speed-Wrapped Tuna Feast Bowls!
  const bowls = [];
  for (let i = 0; i < 28; i++) {
    const bw = SkeletonUtils.clone(gBowl.scene);
    bw.scale.setScalar(1.25);
    bw.userData = { seed: i * 1.71, idx: i };
    bw.visible = false;
    scene.add(bw); bowls.push(bw);
  }

  // --- HELPER: TALKING LIP-SYNC & AUTO BLINK ---
  function speakingMouth(t, baseFace) {
    const active = words.find((w) => t >= w.start && t <= w.end);
    if (!active) {
      return ((t % 3.4) < 0.11) ? 'blink' : baseFace;
    }
    const idx = Math.floor(t * 9.5) % 3;
    return idx === 0 ? 'talk_B' : idx === 1 ? 'talk_D' : 'talk_E';
  }

  // Find active beat segment
  function activeSeg(t) {
    for (let i = voData.segments.length - 1; i >= 0; i--) {
      if (t >= voData.segments[i].start) return voData.segments[i];
    }
    return voData.segments[0];
  }

  // --- FRAME RENDERER: 42+ DYNAMIC SUB-SHOTS MATCHING DIRECTOR-CUT.MD ---
  function draw2DOverlays(t, seg, p, isHuss, flashAmt, bigTop, bigAccent) {
    // 1. Anime Radial Speed Lines during HUSS! HUSS! HUSS!
    if (isHuss) {
      ctx.save();
      const cx = W * 0.5, cy = H * 0.44;
      const step = Math.floor(t * 14);
      ctx.strokeStyle = 'rgba(255, 248, 210, 0.78)';
      for (let i = 0; i < 28; i++) {
        const ang = (i / 28) * Math.PI * 2 + ((step * 37 + i * 13) % 10) * 0.025;
        const r0 = 330 + ((i * 53 + step * 19) % 140);
        const r1 = 1150;
        ctx.lineWidth = 4 + (i % 4) * 2.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
        ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Subtle cinematic vignette (keeps center hero & top counters crisp!)
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.45, W * 0.35, W * 0.5, H * 0.5, H * 0.68);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(6,10,22,0.32)');
    ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);

    // 3. White Flash Impact Frame (Bell strike / Geyser boom!)
    if (flashAmt > 0.01) {
      ctx.save(); ctx.globalAlpha = clamp(flashAmt); ctx.fillStyle = '#fff9e8';
      ctx.fillRect(0, 0, W, H); ctx.restore();
    }

    // 4. Big In-World Stat / Counter Header (100% onscreen-text-hygiene compliant!)
    if (bigTop) {
      ctx.save();
      ctx.font = '900 84px "Lilita One", "Arial Black", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      const pop = 0.88 + 0.12 * easeOutBack(clamp(p * 5));
      ctx.translate(W * 0.5, 225); ctx.scale(pop, pop);
      ctx.lineWidth = 18; ctx.strokeStyle = '#120d0a';
      ctx.strokeText(bigTop, 0, 0);
      ctx.fillStyle = bigAccent || '#ffe640';
      ctx.fillText(bigTop, 0, 0);
      ctx.restore();
    }

    // 5. Bold Container-Less Lilita One Karaoke Captions (Safe Mobile Band y=73%)
    if (seg.id !== 'drop') {
      const ch = chunks.find((c, idx) => {
        const nextStart = idx + 1 < chunks.length ? chunks[idx + 1][0].start : DUR + 1;
        return t >= c[0].start - 0.04 && t < Math.min(nextStart, c[c.length - 1].end + 0.30);
      });
      if (ch && ch.length) {
        ctx.save();
        const fs = 86;
        ctx.font = `900 ${fs}px "Lilita One", "Arial Black", sans-serif`;
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        const labels = ch.map((w) => w.text.toUpperCase());
        const spW = ctx.measureText(' ').width * 2.15;
        const widths = labels.map((s) => ctx.measureText(s).width);
        const totalW = widths.reduce((a, b) => a + b, 0) + spW * (labels.length - 1);
        const scaleFit = totalW > 920 ? 920 / totalW : 1.0;
        let x = (W - totalW * scaleFit) / 2;
        const y = H * 0.745;

        ch.forEach((w, k) => {
          const isAct = t >= w.start - 0.03 && t <= w.end + 0.08;
          const sc = scaleFit * (isAct ? 1.10 : 1.0);
          const cx = x + (widths[k] * scaleFit) / 2;
          ctx.save();
          ctx.translate(cx, y); ctx.scale(sc, sc);
          ctx.shadowColor = 'rgba(0,0,0,0.72)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 7;
          ctx.lineWidth = 18; ctx.strokeStyle = '#0d0b10';
          ctx.strokeText(labels[k], -widths[k] / 2, 0);
          ctx.shadowColor = 'transparent';
          ctx.fillStyle = isAct ? '#ffe640' : '#ffffff';
          ctx.fillText(labels[k], -widths[k] / 2, 0);
          ctx.restore();
          x += widths[k] * scaleFit + spW * scaleFit;
        });
        ctx.restore();
      }
    }
  }

  function updateWorld(t) {
    const seg = activeSeg(t);
    const id = seg.id;
    const lt = Math.max(0, t - seg.start);
    const dur = Math.max(0.1, seg.end - seg.start);
    const p = clamp(lt / dur);

    // Animate sparkling lake water ripples
    water.position.y = -2.2 + Math.sin(t * 2.4) * 0.06;

    // Default resets
    let skyCol = '#68bcff', fogCol = '#8cd0ff', keyCol = '#fff0d2', keyInt = 1.85, rimCol = '#ffbe55', rimInt = 1.35;
    let isHuss = false, flashAmt = 0, bigTop = null, bigAccent = '#ffe640';

    // Default prop visibility
    gary.setVis('MayorHat_1', true);
    for (let k = 2; k <= 5; k++) gary.setVis(`MayorHat_${k}`, false);
    gary.setVis('RodPivot', false); gary.setVis('CosmicWhisker', false);
    gary.setVis('Spatula_L', false); gary.setVis('Spatula_R', false);
    gary.setVis('HoesBundle', false);
    briggs.setVis('Shears', false);
    chloe.setVis('Tablet', true);
    ep4Scroll.visible = false;
    geyserGrp.visible = false;
    sonarRings.forEach((r) => (r.visible = false));
    tunas.forEach((tn) => (tn.visible = false));
    bowls.forEach((bw) => (bw.visible = false));
    cosmicLight.intensity = 1.6;
    brassBell.rotation.z = 0;

    // Bridge intact until e3_05 mid-beat!
    const bridgeBroken = t >= segById['e3_05'].start + 1.8;
    const fallProg = bridgeBroken ? easeOutCubic((t - (segById['e3_05'].start + 1.8)) / 0.85) : 0;
    bridgeHalfL.rotation.z = -fallProg * deg(62);
    bridgeHalfR.rotation.z = fallProg * deg(62);
    bridgeHalfL.position.y = -fallProg * 1.4;
    bridgeHalfR.position.y = -fallProg * 1.4;

    // Clock progression (11:54 -> 12:00!)
    if (t < segById['e3_05'].start) clockUI.draw(54);
    else if (t < segById['e3_10'].start) clockUI.draw(55 + Math.floor(clamp((t - segById['e3_05'].start) / 25) * 4));
    else if (t < segById['drop'].start) clockUI.draw(59 + clamp((t - segById['e3_10'].start) / Math.max(0.5, segById['e3_10'].end - segById['e3_10'].start)));
    else clockUI.draw(60);

    // Default staging on Grand Lake Pier
    gary.pose({ x: 0, y: 0, z: 4.5, yaw: 0, aLx: -0.08, aLz: -0.1, aRx: -0.08, aRz: 0.1 });
    gary.setFace(((t % 3.5) < 0.1) ? 'blink' : 'neutral');
    gary.idle(t, 1);

    cosmicCat.position.set(1.9, 1.35 + Math.sin(t * 3.4) * 0.25, 4.4);
    cosmicCat.rotation.set(0, Math.sin(t * 1.4) * 0.22, Math.sin(t * 2.2) * 0.08);
    cosmicCat.scale.setScalar(1.0);
    cosmicLight.position.copy(cosmicCat.position).add(new THREE.Vector3(0, 0.8, 0.8));

    briggs.pose({ x: -3.8, y: 0.9, z: -2.5, yaw: deg(18), aLx: -0.1, aRx: -0.1 });
    briggs.setFace('smug'); briggs.idle(t, 2);

    chloe.pose({ x: 4.1, y: 0.9, z: -2.4, yaw: deg(-18), aRx: -0.85, aRz: 0.15 });
    chloe.setFace('smug'); chloe.idle(t, 3);

    sterling.pose({ x: -6.8, y: 0, z: 5.5, yaw: deg(32), aRx: -0.75, aRz: 0.12 });
    sterling.setFace('smug'); sterling.idle(t, 4);
    sterling.root.visible = t >= segById['e3_08'].start;

    // 5 Rival Mayors lined impressively across the VIP Stage!
    mayors.forEach((m, i) => {
      const mx = (i - 2) * 2.25;
      m.setVis('MayorHat', true); m.setVis('Shades', false); m.setVis('GoldenHoe', false);
      m.setVis('Scroll', i === 2 && t < segById['e3_10'].start);
      m.pose({ x: mx, y: 0.9, z: -3.8 + Math.abs(i - 2) * 0.35, yaw: -mx * 0.05, aRx: i === 2 ? -0.85 : -0.1 });
      m.setFace('smug'); m.idle(t, 10 + i);
    });

    // Hungry bouncing Gala Cats across pier
    const catsHappy = t >= segById['e3_16'].start;
    galaCats.forEach((c, i) => {
      const hop = Math.abs(Math.sin(t * (catsHappy ? 7.5 : 3.4) + c.userData.seed)) * (catsHappy ? 0.65 : 0.22);
      c.position.set(c.userData.bx, hop, c.userData.bz);
      c.rotation.y = Math.atan2(0 - c.position.x, 4.5 - c.position.z) + Math.sin(t * 2 + i) * 0.18;
    });

    // Camera default helper
    const setCam = (px, py, pz, tx, ty, tz, fov = 40) => {
      camera.fov = fov; camera.updateProjectionMatrix();
      camera.position.set(px, py, pz);
      camera.lookAt(tx, ty, tz);
    };

    // --- BEAT-BY-BEAT CINEMATIC CHOREOGRAPHY (22 BEATS / 42+ SUB-SHOTS!) ---
    if (id === 'e3_01') {
      // Wide sunlit pier crane -> push into Gary + 5 towering mayors (3D MEGA GALA arch reads cleanly!)
      if (p < 0.55) {
        const u = p / 0.55;
        setCam(lerp(-3.2, 1.2, u), lerp(10.5, 6.2, u), lerp(20.5, 15.2, u), 0, 3.8, -1.5, 45);
      } else {
        const u = (p - 0.55) / 0.45;
        setCam(lerp(-1.2, 0.8, u), 5.0, lerp(12.2, 10.4, u), 0, 4.3, 4.5, 38);
      }
    } else if (id === 'e3_02') {
      // Cats swarming + Lead Mayor unfurling golden scroll!
      if (p < 0.52) {
        const u = p / 0.52;
        setCam(lerp(9.5, 5.0, u), 4.6, lerp(12.5, 9.2, u), 0, 1.4, 2.5, 42);
      } else {
        const u = (p - 0.52) / 0.48;
        mayors[2].pose({ x: 0, y: 0.9, z: -2.4, yaw: 0, aRx: -1.15, aLx: -0.35 });
        setCam(lerp(-1.2, 1.0, u), 5.8, lerp(4.8, 3.6, u), 0, 5.2, -2.4, 38);
      }
    } else if (id === 'e3_03') {
      // Lead Mayor smug ultimatum pointing at clock -> clock insert 11:54!
      mayors[2].pose({ x: 0, y: 0.9, z: -2.2, yaw: 0, aRx: -1.35, aLx: -0.65, headY: Math.sin(t * 4) * 0.08 });
      mayors[2].setFace(p < 0.72 ? 'smug' : 'retired_grin');
      if (p < 0.68) {
        const u = p / 0.68;
        setCam(lerp(1.8, -0.8, u), 5.6, lerp(4.6, 3.8, u), 0, 5.4, -2.2, 38);
      } else {
        setCam(0, 9.6, -1.5, 0, 9.6, -9.0, 34);
        bigTop = '12:00 NOON';
      }
    } else if (id === 'e3_04') {
      // CLUE 1: Full readable under-pier sign "NO FISHING — 50,000 KING TUNA BELOW" + darting fish!
      for (let i = 0; i < 16; i++) {
        const tn = tunas[i]; tn.visible = true;
        const a = t * 1.4 + i * 0.4;
        tn.position.set(Math.cos(a) * (4.0 + (i % 3) * 1.3), -2.45 + Math.sin(t * 3 + i) * 0.14, 16.5 + Math.sin(a) * 2.2);
        tn.rotation.set(0, -a + Math.PI / 2, 0);
      }
      const u = smoothstep(p);
      setCam(lerp(-0.9, 0.9, u), lerp(0.8, -0.2, u), lerp(26.8, 24.8, u), 0, -0.85, 14.1, 44);
    } else if (id === 'e3_05') {
      // Briggs snaps the wooden supply bridge with giant shears (full head + shears + bridge cleanly framed!)
      briggs.setVis('Shears', true);
      const chop = p < 0.35 ? -0.4 - p * 3.8 : -1.75 + easeOutBack(clamp((p - 0.35) / 0.25)) * 1.5;
      briggs.pose({ x: 9.2, y: 0, z: 2.5, yaw: deg(74), aRx: chop, aLx: -0.65, squash: p > 0.36 && p < 0.48 ? 1.15 : 1.0 });
      briggs.setFace('laugh');
      if (p < 0.48) {
        setCam(14.8, 5.4, 12.6, 10.2, 3.7, 2.5, 42);
      } else {
        setCam(17.5, 7.6, 17.5, 16.5, 1.0, 2.5, 45);
        bigTop = '11:55';
      }
    } else if (id === 'e3_06') {
      // Chloe laughs showing tablet -> Gary deadpan calm glancing at water!
      chloe.pose({ x: 3.4, y: 0.9, z: -1.6, yaw: deg(-14), aRx: -1.15, aLx: -0.55, bob: Math.abs(Math.sin(t * 9)) * 0.15 });
      chloe.setFace('laugh');
      if (p < 0.56) {
        setCam(4.2, 5.2, 3.6, 3.4, 5.1, -1.6, 36);
        bigTop = 'FOOD: 0'; bigAccent = '#ff6666';
      } else {
        gary.setFace(p < 0.8 ? 'neutral' : 'smirk');
        gary.pose({ x: 0, y: 0, z: 4.5, yaw: 0, headX: deg(12), headY: deg(10) });
        setCam(-0.8, 4.8, 9.6, 0, 4.5, 4.5, 34);
      }
    } else if (id === 'e3_07') {
      // CLUE 2: Gary calmly holds his 1G bamboo rod + Cosmic Cat peers at water!
      gary.setVis('RodPivot', true); gary.setVis('CosmicWhisker', true);
      gary.pose({ x: 0, y: 0, z: 7.2, yaw: deg(14), aRx: -0.78, aRz: 0.14 });
      gary.setFace('smirk');
      cosmicCat.position.set(1.65, 1.15 + Math.sin(t * 4) * 0.18, 12.2);
      cosmicCat.rotation.set(deg(24), deg(-15), 0);
      if (p < 0.58) {
        setCam(-1.8, 4.6, 13.8, 0.2, 3.8, 7.2, 38);
        bigTop = '1G ROD';
      } else {
        setCam(3.2, 3.6, 16.5, 1.65, 1.2, 12.2, 36);
      }
    } else if (id === 'e3_08') {
      // CLUE 3 Pt 1: Retired Mayor Sterling strolls in wearing sunny Yellow Raincoat + Diving Goggles!
      const walkX = lerp(-8.5, -2.4, smoothstep(p));
      const sw = Math.sin(t * 8.5) * 0.45 * (1 - smoothstep(clamp((p - 0.8) * 5)));
      sterling.root.visible = true;
      sterling.pose({ x: walkX, y: 0, z: 7.4, yaw: deg(28), aRx: -0.88, aLx: -sw * 0.7, lLx: sw, lRx: -sw, bob: Math.abs(sw) * 0.18 });
      sterling.setFace('grin');
      setCam(walkX + 1.8, 4.4, 14.4, walkX, 3.8, 7.4, 38);
    } else if (id === 'e3_09') {
      // CLUE 3 Pt 2: Sterling whispers "Wait—kid, did you actually read Page Two?" -> Gary smirks!
      gary.setVis('RodPivot', true); gary.setVis('CosmicWhisker', true);
      gary.pose({ x: 0.6, y: 0, z: 7.4, yaw: deg(-18), aRx: -0.65 });
      gary.setFace('smirk');
      sterling.root.visible = true;
      sterling.pose({ x: -1.8, y: 0, z: 7.2, yaw: deg(36), aRx: -0.95, headY: deg(18) });
      sterling.setFace('whisper');
      if (p < 0.60) {
        setCam(-0.4, 4.9, 12.2, -1.5, 4.6, 7.2, 34);
      } else {
        gary.pose({ x: 0.6, y: 0, z: 7.4, yaw: deg(-10), aLx: -1.45, aRx: -0.65 });
        setCam(1.8, 4.9, 12.0, 0.6, 4.7, 7.4, 34);
      }
    } else if (id === 'e3_10') {
      // Tension Peak: Sky shifts moody cobalt; 5 mayors lunge for Gary's Golden Hat as bell hits 12:00!
      skyCol = '#2a3c6e'; fogCol = '#2c3d6e'; keyInt = 1.25; rimCol = '#52d5ff'; rimInt = 1.9;
      gary.pose({ x: 0, y: 0, z: 4.5, yaw: 0 }); gary.setFace('smirk');
      mayors.forEach((m, i) => {
        const ang = (i - 2) * 0.42;
        const dist = lerp(5.2, 2.9, smoothstep(p));
        m.pose({ x: Math.sin(ang) * dist, y: 0, z: 4.5 - Math.cos(ang) * dist, yaw: -ang, aRx: -1.45, aLx: -1.35, lean: deg(12) });
        m.setFace('smug');
      });
      if (p < 0.72) {
        setCam(0, lerp(3.4, 4.4, p), lerp(11.8, 9.6, p), 0, 4.5, 3.0, 38);
      } else {
        brassBell.rotation.z = deg(-28);
        setCam(0, 10.6, -2.5, 0, 10.4, -9.2, 32);
        bigTop = '12:00'; bigAccent = '#ff5252';
      }
    } else if (id === 'drop') {
      // 0.55s DEAD SILENCE FREEZE-PUSH on glowing Cosmic Galaxy Kitten (full ears + bell cleanly in frame!)
      skyCol = '#090c1e'; fogCol = '#090c1e'; keyInt = 0.25; rimCol = '#42f5ff'; rimInt = 2.4; cosmicLight.intensity = 5.5;
      cosmicCat.position.set(0, 2.0, 13.0);
      cosmicCat.rotation.set(deg(6), 0, 0);
      setCam(0, 2.95, lerp(18.6, 17.5, p), 0, 2.75, 13.0, 32);
    } else if (id === 'e3_11') {
      // DONG! Noon struck — white flash + brass bell shockwave + camera shake!
      flashAmt = Math.max(0, 1 - p * 4.5);
      skyCol = '#3b4e8c'; fogCol = '#3b4e8c';
      brassBell.rotation.z = Math.sin(lt * 22) * deg(35) * Math.exp(-lt * 2);
      const shk = Math.sin(t * 70) * 0.35 * (1 - p);
      setCam(shk, 8.6 + shk, 4.5, 0, 9.5, -10.0, 42);
      bigTop = 'DONG!'; bigAccent = '#ffe640';
    } else if (id === 'e3_12') {
      // DETONATION PT 1: Gary dips glowing Cosmic Whisker onto lake -> NEON SONAR RINGS EXPLODE!
      skyCol = '#2a4a8f'; fogCol = '#3862a8'; cosmicLight.intensity = 4.5;
      gary.setVis('RodPivot', true); gary.setVis('CosmicWhisker', true);
      gary.pose({ x: 0, y: 0, z: 12.2, yaw: 0, aRx: -0.95, lean: deg(12) });
      gary.setFace('smirk');
      cosmicCat.position.set(1.7, 3.4, 12.5);
      sonarRings.forEach((r, i) => {
        r.visible = true;
        const sc = 0.5 + ((p * 2.2 + i * 0.25) % 1.0) * 14.0;
        r.scale.setScalar(sc);
        r.material.opacity = clamp(1 - sc / 15.0);
      });
      if (p < 0.50) {
        setCam(-2.6, 4.2, 18.2, 0.2, 2.2, 14.2, 36);
      } else {
        setCam(0, 14.0, 22.0, 0, -2.0, 16.0, 44);
      }
    } else if (id === 'e3_13') {
      // DETONATION PT 2: 1,000,000 CPS fish magnet — thousands of glowing King Tuna spiral upward!
      skyCol = '#3a6ec8'; fogCol = '#4f8ee0'; cosmicLight.intensity = 5.0;
      sonarRings.forEach((r, i) => { r.visible = true; r.scale.setScalar(4 + i * 3 + Math.sin(t * 8) * 0.6); r.material.opacity = 0.75; });
      tunas.forEach((tn, i) => {
        tn.visible = true;
        const a = t * 5.2 + i * 0.55;
        const r = 1.4 + (i % 5) * 1.1;
        const y = -2.8 + ((p * 1.4 + (i % 10) * 0.08) % 1.0) * 8.5;
        tn.position.set(Math.cos(a) * r, y, 16.5 + Math.sin(a) * r);
        tn.rotation.set(deg(-45), -a, 0);
      });
      setCam(lerp(-5, 5, p), lerp(2.0, 6.5, p), 26.5, 0, 1.5, 16.5, 42);
      bigTop = '1,000,000 CPS'; bigAccent = '#5cf0ff';
    } else if (id === 'e3_14') {
      // SPLASH! Skyscraper Water Geyser of 15,000 King Tuna blasts past the clocktower!
      flashAmt = Math.max(0, 1 - p * 6.0) * 0.75;
      geyserGrp.visible = true;
      const gScale = easeOutBack(clamp(p * 3.0));
      geyserGrp.scale.set(1, gScale, 1);
      splashBubbles.forEach((sp, i) => {
        const ph = (t * 2.8 + i * 0.19) % 1.0;
        const a = i * 1.1;
        sp.position.set(Math.cos(a) * (2.6 + ph * 4.5), ph * 28, Math.sin(a) * (2.6 + ph * 4.5));
      });
      tunas.forEach((tn, i) => {
        tn.visible = true;
        const ph = (t * 1.4 + i * 0.07) % 1.0;
        const a = i * 2.3;
        tn.position.set(Math.cos(a) * (1.2 + ph * 11.0), -1.5 + Math.sin(ph * Math.PI) * 26.0, 16.5 - ph * 14.0 + Math.sin(a) * 4.0);
        tn.rotation.set(ph * 5.0, a, ph * 3.0);
      });
      briggs.setFace('shock'); chloe.setFace('shock'); mayors.forEach((m) => m.setFace('shock'));
      if (p < 0.65) {
        setCam(lerp(6, -4, p), 7.5, 32.5, 0, 11.5, 14.0, 48);
        bigTop = '15,000 KING TUNA';
      } else {
        setCam(0, 5.2, 4.5, 0, 4.6, -2.5, 42);
      }
    } else if (id === 'e3_15') {
      // HUSS! HUSS! HUSS! Stepped-on-twos 3-angle anime spatula slashes + speed lines (full head + spatulas centered!)
      isHuss = true;
      const tStep = Math.floor(t * 12) / 12;
      const cut = Math.min(2, Math.floor(p * 3));
      gary.setVis('Spatula_L', true); gary.setVis('Spatula_R', true);
      gary.setFace('star');
      const sw = Math.sin(tStep * 26) * 1.45;
      const gy = 1.4 + Math.abs(Math.sin(tStep * 14)) * 0.65;
      gary.pose({ x: 0, y: gy, z: 5.0, yaw: cut === 0 ? deg(-22) : cut === 1 ? deg(22) : 0, aLx: -1.55 + sw, aRx: -1.55 - sw, aLz: -0.42, aRz: 0.42, squash: 1.10 });
      cosmicCat.position.set(2.3, gy + 4.4, 4.8);
      tunas.slice(0, 16).forEach((tn, i) => {
        tn.visible = true;
        tn.position.set(Math.cos(tStep * 6 + i) * 4.2, gy + 3.6 + Math.sin(tStep * 8 + i) * 2.2, 5.0 + Math.sin(tStep * 5 + i) * 2.5);
        tn.rotation.set(tStep * 8, i, tStep * 5);
      });
      if (cut === 0) setCam(-4.6, 6.2, 13.8, 0, gy + 4.2, 5.0, 42);
      else if (cut === 1) setCam(4.6, 6.2, 13.8, 0, gy + 4.2, 5.0, 42);
      else setCam(0, 5.8, 13.4, 0, gy + 4.3, 5.0, 40);
      bigTop = 'HUSS! HUSS! HUSS!'; bigAccent = '#ffe640';
    } else if (id === 'e3_16') {
      // Golden tuna feast bowls rain softly onto all 10,000 cheering cats!
      gary.setVis('Spatula_L', true); gary.setVis('Spatula_R', true);
      gary.pose({ x: 0, y: 0, z: 5.5, yaw: 0, aLx: -1.4, aRx: -1.4 }); gary.setFace('star');
      bowls.forEach((bw, i) => {
        bw.visible = true;
        const dropP = easeOutCubic(clamp((p * 1.6) - (i % 7) * 0.08));
        const gx = galaCats[i % galaCats.length].userData.bx;
        const gz = galaCats[i % galaCats.length].userData.bz;
        bw.position.set(gx, lerp(14.0, 0.25, dropP), gz);
        bw.rotation.y = t * 4 + i;
      });
      setCam(lerp(-6.5, 6.5, p), lerp(8.5, 5.2, p), 16.5, 0, 2.2, 2.5, 44);
    } else if (id === 'e3_17') {
      // Sterling stays bone-dry in his yellow raincoat while giant flying King Tuna slap Briggs & 5 Mayors off VIP stage!
      sterling.root.visible = true;
      sterling.pose({ x: -6.2, y: 0, z: 6.4, yaw: deg(20), aRx: -0.95 }); sterling.setFace('grin');
      const slap = easeOutCubic(clamp((p - 0.35) / 0.45));
      briggs.pose({ x: -3.8 - slap * 4.5, y: 0.9 + Math.sin(slap * Math.PI) * 3.5 - slap * 3.0, z: -2.2 - slap * 4.0, yaw: slap * 6, lean: slap * 1.8 });
      briggs.setFace('dizzy');
      mayors.forEach((m, i) => {
        m.pose({ x: (i - 2) * 2.2, y: 0.9 + Math.sin(slap * Math.PI) * 2.8 - slap * 3.2, z: -3.6 - slap * 5.0, yaw: (i % 2 ? 1 : -1) * slap * 4, lean: slap * 1.5 });
        m.setFace('shock');
      });
      tunas.slice(0, 14).forEach((tn, i) => {
        tn.visible = true;
        tn.position.set((i - 6.5) * 1.4, 3.2 + Math.sin(t * 9 + i) * 1.2, lerp(6.0, -5.0, slap));
        tn.rotation.set(0, 0, t * 8);
      });
      if (p < 0.42) {
        setCam(-5.2, 4.6, 12.6, -6.2, 4.2, 6.4, 36);
      } else {
        setCam(lerp(3.0, -2.0, (p - 0.42) / 0.58), 5.6, 7.2, 0, 3.0, -3.0, 44);
      }
    } else if (id === 'e3_18') {
      // Chloe's scanner sparks past 10,000,000 CPS as the whole pier glows gold!
      skyCol = '#ffb347'; fogCol = '#ffc978'; rimCol = '#ffe652'; rimInt = 2.0;
      chloe.pose({ x: 3.6, y: 0.9, z: -1.8, yaw: deg(-12), aRx: -1.25, squash: 1 + Math.sin(t * 25) * 0.04 });
      chloe.setFace('shock');
      bowls.forEach((bw, i) => { bw.visible = true; bw.position.set(galaCats[i % galaCats.length].userData.bx, 0.25, galaCats[i % galaCats.length].userData.bz); });
      if (p < 0.52) {
        setCam(4.2, 4.8, 3.4, 3.6, 4.5, -1.8, 34);
      } else {
        setCam(0, 8.8, 17.5, 0, 2.2, 2.5, 46);
      }
      bigTop = '10,000,000 CPS!'; bigAccent = '#ffe84d';
    } else if (id === 'e3_19') {
      // FINAL TWIST: 5 wet mayors grin & POP-STACK 5 Golden Top Hats sky-high onto Gary!
      skyCol = '#ff9a52'; fogCol = '#ffb878';
      const hatsCount = Math.min(5, 1 + Math.floor(clamp((p - 0.35) / 0.55) * 4.5));
      for (let k = 1; k <= 5; k++) gary.setVis(`MayorHat_${k}`, k <= hatsCount);
      const pop = (p > 0.35) ? 1 + Math.sin((p * 18)) * 0.05 : 1.0;
      gary.pose({ x: 0, y: 0, z: 4.5, yaw: 0, headZ: Math.sin(t * 5) * deg(4), squash: pop });
      gary.setFace('shock');
      mayors.forEach((m, i) => {
        m.setVis('MayorHat', i >= hatsCount);
        const ang = (i - 2) * 0.45;
        m.pose({ x: Math.sin(ang) * 4.2, y: 0, z: 4.5 - Math.cos(ang) * 3.6, yaw: -ang, aRx: -1.25 });
        m.setFace('retired_grin');
      });
      setCam(lerp(-1.5, 1.5, p), lerp(5.4, 6.8, p), lerp(11.6, 13.8, p), 0, 5.8, 4.5, 42);
      if (hatsCount >= 2) bigTop = `${hatsCount} GOLDEN HATS!`;
    } else if (id === 'e3_20') {
      // "Congratulations, Grand Mayor Gary! We're finally retired!" — 5 mayors slap on shades, toss 5 hoes & SPRINT AWAY!
      skyCol = '#ff8c42'; fogCol = '#ffad69';
      for (let k = 1; k <= 5; k++) gary.setVis(`MayorHat_${k}`, true);
      gary.setVis('HoesBundle', true);
      gary.pose({ x: 0, y: 0, z: 5.5, yaw: 0, aLx: -1.1, aRx: -1.1, headZ: Math.sin(t * 7) * deg(7) });
      gary.setFace('shock');
      const runP = smoothstep(clamp((p - 0.38) / 0.62));
      mayors.forEach((m, i) => {
        m.setVis('MayorHat', false); m.setVis('Shades', true); m.setVis('GoldenHoe', p < 0.38);
        const sw = Math.sin(t * 16 + i) * 0.9 * (p > 0.38 ? 1 : 0);
        m.pose({
          x: (i - 2) * 2.1,
          y: 0,
          z: lerp(1.5, -18.0, runP),
          yaw: runP > 0.05 ? Math.PI : 0,
          aLx: -sw - (p < 0.38 ? 1.4 : 0), aRx: sw - (p < 0.38 ? 1.4 : 0),
          lLx: sw, lRx: -sw,
          lean: runP > 0.05 ? deg(18) : 0,
          bob: Math.abs(sw) * 0.25
        });
        m.setFace('retired_grin');
      });
      if (p < 0.45) {
        setCam(0, 5.2, 12.2, 0, 4.8, 2.0, 42);
      } else {
        setCam(lerp(-4, 4, (p - 0.45) / 0.55), 5.8, 12.5, 0, 3.8, -5.0, 46);
      }
      bigTop = 'FINALLY RETIRED!'; bigAccent = '#ffe84d';
    } else {
      // e3_21: Sunset Finale + Royal Cat Capital 100,000-Cat Scroll + Seamless Loop (face & scroll 100% clear!)
      skyCol = '#ff8547'; fogCol = '#ffaa6b'; rimCol = '#ffd85e'; rimInt = 2.0;
      for (let k = 1; k <= 5; k++) gary.setVis(`MayorHat_${k}`, true);
      gary.setVis('HoesBundle', true);
      const hb = gary.find('HoesBundle');
      if (hb) { hb.position.set(-1.35, -0.55, 0.25); hb.rotation.set(0, 0, deg(28)); }
      gary.setVis('RodPivot', true);
      gary.pose({ x: -1.4, y: 0, z: 5.5, yaw: deg(12), aLx: -0.75, aRx: -0.55, headZ: Math.sin(t * 5) * deg(4) });
      gary.setFace(p < 0.45 ? 'shock' : 'smirk');
      cosmicCat.position.set(2.1, 5.8 + Math.sin(t * 4) * 0.2, 5.2);
      ep4Scroll.visible = true;
      const scDrop = easeOutBack(clamp(p * 2.2));
      ep4Scroll.position.set(2.1, lerp(14.0, 3.2, scDrop), 5.6);
      ep4Scroll.rotation.y = deg(-12);
      setCam(lerp(0.6, 0.2, p), 5.6, lerp(18.2, 16.6, p), 0.4, 5.0, 5.5, 46);
      bigTop = '100,000 CATS?!';
    }

    // Apply mood lighting smoothly
    scene.background.set(skyCol);
    scene.fog.color.set(fogCol);
    keyLight.color.set(keyCol); keyLight.intensity = keyInt;
    rimLight.color.set(rimCol); rimLight.intensity = rimInt;

    // Render Three.js WebGL -> 2D composite canvas + 2D effects & Lilita One karaoke captions!
    renderer.render(scene, camera);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(glCanvas, 0, 0, W, H);
    draw2DOverlays(t, seg, p, isHuss, flashAmt, bigTop, bigAccent);
  }

  window.EP3_DUR = DUR;
  window.EP3_SEGS = voData.segments;
  window.renderFrame = (t) => {
    updateWorld(clamp(t, 0, DUR - 0.001));
    return true;
  };

  updateWorld(0.5);
  window.EP3_READY = true;
}

init().catch((e) => {
  window.EP3_ERROR = String(e?.stack || e);
  console.error(e);
});
