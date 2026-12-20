// Episode 4: "In This Town, The Royal Capital Banned My Cosmic Cat — So I Fused A 1,000,000,000 CPS CAT!"
// Hybrid 3D WebGL Engine combining 15 Blender 5.3 sculpted .glb rigs WITH real official
// PurrfectHarvest_Promo PNG landmarks, mutations, rare cats, crops, tools, and dishes!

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

function makeSignTexture(lines, bgHex = '#52227a', borderHex = '#f8c42c', textColors = ['#fff5d6', '#ffe44d']) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = bgHex; g.fillRect(0, 0, 1024, 512);
  g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 6;
  for (let y = 36; y < 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  g.strokeStyle = borderHex; g.lineWidth = 28; g.strokeRect(14, 14, 996, 484);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const step = 410 / lines.length;
  lines.forEach((ln, i) => {
    const fs = i === 0 ? Math.min(112, Math.floor(870 / Math.max(5, ln.length * 0.60))) : Math.min(84, Math.floor(870 / Math.max(6, ln.length * 0.56)));
    g.font = `900 ${fs}px "Lilita One", "Arial Black", sans-serif`;
    const y = 76 + step * (i + 0.5);
    g.lineWidth = Math.max(8, fs * 0.14); g.strokeStyle = '#120a18';
    g.strokeText(ln, 512, y);
    g.fillStyle = textColors[i % textColors.length];
    g.fillText(ln, 512, y);
  });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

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
    'mayor_face_smug', 'mayor_face_shock', 'mayor_face_retired_grin', 'gala_cat_face'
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
  tex.wrapS = THREE.ClampToEdgeWrapping; tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.flipY = false;
  return tex;
}

class RigChar {
  constructor(gltfScene, prefix, skinHex, facePrefix) {
    this.root = SkeletonUtils.clone(gltfScene);
    this.prefix = prefix; this.skinHex = skinHex; this.facePrefix = facePrefix;
    this.faceCache = new Map(); this.curFace = '';
    this.root.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material) o.material = o.material.clone(); }
    });
    this.torso = this.find('Torso'); this.head = this.find('Head'); this.headMesh = this.find('HeadMesh');
    this.armL = this.find('Arm_L'); this.armR = this.find('Arm_R');
    this.legL = this.find('Leg_L'); this.legR = this.find('Leg_R');
    this.baseTorsoY = this.torso ? this.torso.position.y : 2.0;
    this.baseScale = 1.0;
  }
  find(suffix) { return this.root.getObjectByName(`${this.prefix}_${suffix}`) || this.root.getObjectByName(suffix); }
  setVis(suffix, vis) { const o = this.find(suffix); if (o) o.visible = vis; }
  setFace(expr) {
    const key = `${this.facePrefix}_face_${expr}`;
    if (this.curFace === key || !this.headMesh) return;
    this.curFace = key;
    if (!this.faceCache.has(key)) this.faceCache.set(key, makeFaceTexture(this.skinHex, key));
    const mat = this.headMesh.material;
    mat.map = this.faceCache.get(key); mat.color.set('#ffffff'); mat.roughness = 0.44; mat.needsUpdate = true;
  }
  pose({ x = 0, y = 0, z = 0, yaw = 0, lean = 0, headY = 0, headX = 0, headZ = 0,
         aLx = 0, aLz = 0, aRx = 0, aRz = 0, lLx = 0, lRx = 0, bob = 0, squash = 1.0 } = {}) {
    this.root.position.set(x, y, z); this.root.rotation.set(0, yaw, 0);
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
    const ph = t * 2.8 + seed * 1.7;
    if (this.torso) this.torso.position.y = this.baseTorsoY + Math.sin(ph) * 0.045;
    if (this.head) { this.head.rotation.y += Math.sin(ph * 0.45) * 0.06; this.head.rotation.z += Math.sin(ph * 0.6) * 0.03; }
  }
}

async function init() {
  await document.fonts.ready;
  await preloadFaces();

  const voData = await (await fetch('/projects/ep4-royal-cat-capital/assets/audio/vo-words-ep4.json')).json();
  const segById = Object.fromEntries(voData.segments.map((s) => [s.id, s]));
  const DUR = voData.duration;
  const words = voData.words || [];

  // Crisp per-segment 2-3 word karaoke chunks (never crossing beat boundaries!)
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

  // Three.js WebGL setup
  const glCanvas = document.createElement('canvas'); glCanvas.width = W; glCanvas.height = H;
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#66baff');
  scene.fog = new THREE.Fog('#88ccff', 32, 125);
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.15, 220);

  // 3-Point + Vibrant Rim + Fusion Neon Lights!
  const hemi = new THREE.HemisphereLight('#bfe4ff', '#4b3b6b', 0.98);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight('#fff2d6', 1.85);
  keyLight.position.set(16, 26, 18); keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -30; keyLight.shadow.camera.right = 30;
  keyLight.shadow.camera.top = 30; keyLight.shadow.camera.bottom = -30;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#ffd25c', 1.45);
  rimLight.position.set(-14, 18, -20);
  scene.add(rimLight);

  const fusionLight = new THREE.PointLight('#d84dff', 3.0, 32, 1.4);
  fusionLight.position.set(7.5, 4.5, -1.5);
  scene.add(fusionLight);

  const texLoader = new THREE.TextureLoader();
  const loadPBR = (name, rx = 1, ry = 1) => {
    const t = texLoader.load(`/suite-tex/${name}`);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
    return t;
  };
  const loadPromoSprite = (relPath, w, h, emissive = 0.0) => {
    const tex = texLoader.load(`/promo-png/${relPath}`);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.08, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    return m;
  };

  // --- WORLD: ROYAL CAT CAPITAL PLAZA (REAL PURRFECTHARVEST LANDMARKS!) ---
  const plazaFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(28, 29, 0.8, 32),
    new THREE.MeshStandardMaterial({ map: loadPBR('cobble.jpg', 9, 9), color: '#f0e2d0', roughness: 0.72 })
  );
  plazaFloor.position.y = -0.4; plazaFloor.receiveShadow = true;
  scene.add(plazaFloor);

  const parkGround = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 240),
    new THREE.MeshStandardMaterial({ map: loadPBR('grass.jpg', 28, 28), color: '#78d462', roughness: 0.85 })
  );
  parkGround.rotation.x = -Math.PI / 2; parkGround.position.y = -0.78; parkGround.receiveShadow = true;
  scene.add(parkGround);

  // Golden Royal Trim Ring + Marble Gate Pillars!
  const goldMat = new THREE.MeshStandardMaterial({ color: '#fac42c', roughness: 0.22, metalness: 0.82 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: '#ff88c8', roughness: 0.55 });
  const plazaTrim = new THREE.Mesh(new THREE.TorusGeometry(27.8, 0.45, 10, 48), goldMat);
  plazaTrim.rotation.x = Math.PI / 2; plazaTrim.position.y = 0.05; scene.add(plazaTrim);

  // Pink Blossom Trees lining Royal Capital!
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.25;
    if (Math.sin(a) > 0.75) continue; // keep camera front clear!
    const tg = new THREE.Group();
    tg.position.set(Math.cos(a) * 23.5, 0, Math.sin(a) * 23.5);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 5.2, 8), new THREE.MeshStandardMaterial({ color: '#7a4b2c', roughness: 0.85 }));
    trunk.position.y = 2.6; trunk.castShadow = true; tg.add(trunk);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(3.4, 1), pinkMat);
    crown.position.y = 6.2; crown.castShadow = true; tg.add(crown);
    scene.add(tg);
  }

  // ROYAL CAPITAL WELCOME ARCH ("ROYAL CAT CAPITAL — 100,000 CATS")
  const archGrp = new THREE.Group(); archGrp.position.set(0, 0, -10.5);
  for (const sx of [-7.5, 7.5]) {
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.55, 10.2, 16), goldMat);
    pil.position.set(sx, 5.1, 0); pil.castShadow = true; archGrp.add(pil);
  }
  const archSign = new THREE.Mesh(
    new THREE.BoxGeometry(15.6, 2.8, 0.45),
    new THREE.MeshStandardMaterial({ map: makeSignTexture(['ROYAL CAT CAPITAL', '100,000 CATS'], '#4d1b7a', '#f8c42c', ['#ffe852', '#ffffff']), roughness: 0.4 })
  );
  archSign.position.set(0, 9.6, 0); archGrp.add(archSign);
  scene.add(archGrp);

  // REAL OFFICIAL LANDMARK 1: LOTUS CAT FOUNTAIN (Shops/FountainModel.png)
  const fountainSprite = loadPromoSprite('Shops/FountainModel.png', 10.5, 10.5);
  fountainSprite.position.set(0, 4.9, -6.2);
  scene.add(fountainSprite);

  // REAL OFFICIAL LANDMARK 2: TOM'S BAKERY (Shops/TomsBakery.png) + Clue 1 Sign!
  const bakerySprite = loadPromoSprite('Shops/TomsBakery.png', 11.2, 11.2);
  bakerySprite.position.set(-10.5, 5.2, -3.5);
  bakerySprite.rotation.y = deg(26);
  scene.add(bakerySprite);

  const bakerySign = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 2.1, 0.2),
    new THREE.MeshStandardMaterial({ map: makeSignTexture(['STARFRUIT NECTAR', 'MAX 50 BOWLS / MIN'], '#8a284e', '#ffcf52', ['#ffe666', '#ffffff']), roughness: 0.65 })
  );
  bakerySign.position.set(-8.2, 1.4, 2.2); bakerySign.rotation.y = deg(24);
  scene.add(bakerySign);

  // CLUE 3 FLASHING CAUTION SIGN beside the 3D Cat Fusion Machine!
  const fusionSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 2.2, 0.2),
    new THREE.MeshStandardMaterial({ map: makeSignTexture(['WARNING: OVERLOAD', 'NEVER ADD GOLDENBERRIES!'], '#a81828', '#ffe438', ['#ffe840', '#ffffff']), roughness: 0.45 })
  );
  fusionSign.position.set(9.2, 1.5, 2.8); fusionSign.rotation.y = deg(-24);
  scene.add(fusionSign);

  // VIP GLASS CAGE trapping Gary's Cosmic Cat!
  const glassCage = new THREE.Group(); glassCage.position.set(-4.2, 0, 2.2);
  const cageGlass = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 3.6, 3.2),
    new THREE.MeshStandardMaterial({ color: '#9cf0ff', transparent: true, opacity: 0.34, depthWrite: false, roughness: 0.08, metalness: 0.2 })
  );
  cageGlass.position.y = 1.8; glassCage.add(cageGlass);
  const cageFrame = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.22, 3.3), goldMat);
  cageFrame.position.y = 3.65; glassCage.add(cageFrame);
  const banSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.15, 0.16),
    new THREE.MeshStandardMaterial({ map: makeSignTexture(['COSMIC CAT BANNED!'], '#c81c28', '#ffffff', ['#ffffff']), roughness: 0.4 })
  );
  banSign.position.set(0, 4.35, 0); glassCage.add(banSign);
  scene.add(glassCage);

  // ANIMATED 3D FAIRY AURORA NORTHERN LIGHTS RIBBONS IN SKY!
  const auroraRibbons = [];
  for (let i = 0; i < 4; i++) {
    const rMat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? '#36ffb8' : '#d254ff',
      transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide
    });
    const rib = new THREE.Mesh(new THREE.PlaneGeometry(58, 14, 16, 1), rMat);
    rib.position.set((i - 1.5) * 9, 22 + i * 2.5, -24 - i * 4);
    rib.rotation.y = deg((i - 1.5) * 14);
    rib.visible = false;
    scene.add(rib); auroraRibbons.push(rib);
  }

  // SUPER-DROP RAINBOW BLAST BEAM & EP 5 MOON STATION TRACTOR BEAM!
  const fusionBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 3.6, 42, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: '#ff70f8', transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide })
  );
  fusionBeam.position.set(7.5, 21, -1.5); fusionBeam.visible = false; scene.add(fusionBeam);

  const moonBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(3.0, 4.4, 34, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: '#68f0ff', transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide })
  );
  moonBeam.position.set(2.4, 17, 4.8); moonBeam.visible = false; scene.add(moonBeam);

  const moonScroll = new THREE.Mesh(
    new THREE.BoxGeometry(5.0, 2.8, 0.18),
    new THREE.MeshStandardMaterial({ map: makeSignTexture(['MOON CAT STATION', 'INVITE: 1,000,000 CATS'], '#121b42', '#5cf2ff', ['#70f8ff', '#ffe84d']), roughness: 0.35 })
  );
  moonScroll.visible = false; scene.add(moonScroll);

  // --- LOAD ALL BLENDER 5.3 .GLB RIGS! ---
  const gltfLoader = new GLTFLoader();
  const loadGLB = (name) => gltfLoader.loadAsync(`/assets/characters/${name}`);
  const [
    gGary, gCat, gBriggs, gChloe, gSterling, gSirY, gZara, gTom, gFM, gCrown, gGalaCat
  ] = await Promise.all([
    loadGLB('gary_ep3.glb'), loadGLB('cosmic_cat_v3.glb'), loadGLB('briggs_v3.glb'),
    loadGLB('chloe_v3.glb'), loadGLB('sterling_raincoat.glb'), loadGLB('sir_yellow_man_v3.glb'),
    loadGLB('alchemist_zara_v3.glb'), loadGLB('baker_tom_v3.glb'), loadGLB('fusion_machine_v3.glb'),
    loadGLB('emperor_crown_v3.glb'), loadGLB('gala_cat_v3.glb'),
  ]);

  const gary = new RigChar(gGary.scene, 'Gary_ep3', '#f2c096', 'gary');
  const briggs = new RigChar(gBriggs.scene, 'Briggs_v3', '#eec29e', 'briggs');
  const chloe = new RigChar(gChloe.scene, 'Chloe_v3', '#f4caa8', 'chloe');
  const sterling = new RigChar(gSterling.scene, 'Sterling_v3', '#ecc09a', 'sterling');
  const sirY = new RigChar(gSirY.scene, 'SirYellow_v3', '#f4caa6', 'mayor');
  const zara = new RigChar(gZara.scene, 'Zara_v3', '#f8d6c6', 'chloe');
  const tom = new RigChar(gTom.scene, 'BakerTom_v3', '#f2c6a2', 'sterling');
  scene.add(gary.root, briggs.root, chloe.root, sterling.root, sirY.root, zara.root, tom.root);

  // Mount Emperor Crown right onto Gary's Head (on top of his 5 Golden Hats — hidden until Beat e4_16!)
  const garyCrown = SkeletonUtils.clone(gCrown.scene);
  garyCrown.position.set(0.0, 6.08, 0.0);
  garyCrown.scale.setScalar(1.05);
  garyCrown.visible = false;
  if (gary.head) gary.head.add(garyCrown);

  // 3D Cat Fusion Machine on right side of Royal Plaza!
  const fusionMachine = SkeletonUtils.clone(gFM.scene);
  fusionMachine.position.set(7.5, 0, -1.5);
  fusionMachine.rotation.y = deg(-22);
  fusionMachine.scale.setScalar(1.15);
  scene.add(fusionMachine);

  // Cosmic Cat (starts trapped inside VIP Glass Cage!)
  const cosmicCat = SkeletonUtils.clone(gCat.scene);
  scene.add(cosmicCat);

  // --- OFFICIAL PURRFECTHARVEST_PROMO SPRITES IN 3D SPACE! ---
  const voidCatSprite = loadPromoSprite('Mutations/Void.png', 3.4, 3.4);
  const tabbySprite = loadPromoSprite('Cats/Barn_Tabby.png', 2.4, 2.4);
  const shovelSprite = loadPromoSprite('Tools/tool_magic_shovel.png', 2.6, 2.6);
  const starfruitSprite = loadPromoSprite('Crops/crop_starfruit.png', 1.9, 1.9);
  const goldenberrySprite = loadPromoSprite('Crops/crop_goldenberry.png', 1.9, 1.9);
  const auroraChefSprite = loadPromoSprite('Cats/Chef_Cat.png', 4.6, 4.6);
  const auroraWingSprite = loadPromoSprite('Cats/Aurora_Spirit_Cat.png', 5.2, 5.2);
  const rainbowAuraSprite = loadPromoSprite('Mutations/Rainbow.png', 3.8, 3.8);
  const glitchAuraSprite = loadPromoSprite('Mutations/Glitch.png', 3.4, 3.4);
  const astronautSprite = loadPromoSprite('Cats/Astronaut_Cat.png', 3.6, 3.6);
  const allClaimerSprite = loadPromoSprite('Tools/tool_all_claimer.png', 2.8, 2.8);

  const heroSprites = [
    voidCatSprite, tabbySprite, shovelSprite, starfruitSprite, goldenberrySprite,
    auroraChefSprite, auroraWingSprite, rainbowAuraSprite, glitchAuraSprite, astronautSprite, allClaimerSprite
  ];
  heroSprites.forEach((s) => scene.add(s));

  // Royal Capital Crowd (mix of official PurrfectHarvest Rare Cats PNGs + 3D Gala Cats!)
  const rareCatFiles = [
    'Cats/Angel_Cat.png', 'Cats/Knight_Cat.png', 'Cats/Cyber_Robot_Cat.png',
    'Cats/Astral_Spirit_Kitsune.png', 'Cats/Lightning_Cat.png', 'Cats/Lava_Cat.png',
    'Cats/Fairy_Cat.png', 'NPCs/NPC_SantaPaws.png', 'Mutations/Golden.png'
  ];
  const royalCrowd = [];
  for (let i = 0; i < 24; i++) {
    const sp = loadPromoSprite(rareCatFiles[i % rareCatFiles.length], 2.2, 2.2);
    const a = (i / 24) * Math.PI * 2;
    const rad = 5.4 + (i % 3) * 2.4;
    sp.userData = { bx: Math.cos(a) * rad, bz: Math.sin(a) * rad + 0.5, seed: i * 1.31 };
    scene.add(sp); royalCrowd.push(sp);
  }

  // 32 Official PurrfectHarvest Raining Feast Dishes!
  const dishFiles = [
    'CatFoods/food_starfruit_nectar.png', 'CatFoods/food_strawberry_cake.png',
    'CatFoods/food_gamma_smoothie.png', 'CatFoods/food_apple_pie.png'
  ];
  const dishes = [];
  for (let i = 0; i < 32; i++) {
    const d = loadPromoSprite(dishFiles[i % dishFiles.length], 1.75, 1.75);
    d.visible = false; d.userData = { idx: i };
    scene.add(d); dishes.push(d);
  }

  function activeSeg(t) {
    for (let i = voData.segments.length - 1; i >= 0; i--) if (t >= voData.segments[i].start) return voData.segments[i];
    return voData.segments[0];
  }

  function draw2DOverlays(t, seg, p, isHuss, flashAmt, bigTop, bigAccent, isOverloadDial) {
    // 1. Anime Speed Lines on HUSS! or Super-Drop!
    if (isHuss) {
      ctx.save();
      const cx = W * 0.5, cy = H * 0.44, step = Math.floor(t * 14);
      ctx.strokeStyle = 'rgba(255, 246, 190, 0.82)';
      for (let i = 0; i < 30; i++) {
        const ang = (i / 30) * Math.PI * 2 + ((step * 37 + i * 13) % 10) * 0.025;
        const r0 = 320 + ((i * 53 + step * 19) % 140);
        ctx.lineWidth = 4 + (i % 4) * 2.5;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
        ctx.lineTo(cx + Math.cos(ang) * 1150, cy + Math.sin(ang) * 1150); ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Dramatic Fusion Machine OVERLOAD Dial overlay during the 0.55s Silence Drop!
    if (isOverloadDial) {
      ctx.save();
      ctx.fillStyle = 'rgba(12, 6, 28, 0.22)';
      ctx.fillRect(0, 0, W, H);
      const stages = ['GOLDEN', 'RAINBOW', 'GLITCH', 'VOID', 'OVERLOAD!!'];
      const curIdx = Math.min(4, Math.floor(p * 5.2));
      const cols = ['#ffe44d', '#5cffb0', '#54f0ff', '#d45cff', '#ff3b5c'];
      ctx.font = '900 108px "Lilita One", "Arial Black", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.lineWidth = 22; ctx.strokeStyle = '#0a0414';
      ctx.strokeText(stages[curIdx], W * 0.5, H * 0.25);
      ctx.fillStyle = cols[curIdx];
      ctx.fillText(stages[curIdx], W * 0.5, H * 0.25);
      ctx.restore();
    }

    // 3. Vignette
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.45, W * 0.35, W * 0.5, H * 0.5, H * 0.68);
    vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(10,6,26,0.34)');
    ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);

    // 4. White/Rainbow Impact Flash
    if (flashAmt > 0.01) {
      ctx.save(); ctx.globalAlpha = clamp(flashAmt); ctx.fillStyle = '#fff9f0';
      ctx.fillRect(0, 0, W, H); ctx.restore();
    }

    // 5. Big In-World Stat Header
    if (bigTop) {
      ctx.save();
      ctx.font = '900 82px "Lilita One", "Arial Black", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      const pop = 0.88 + 0.12 * easeOutBack(clamp(p * 5));
      ctx.translate(W * 0.5, 200); ctx.scale(pop, pop);
      ctx.lineWidth = 18; ctx.strokeStyle = '#12081a';
      ctx.strokeText(bigTop, 0, 0);
      ctx.fillStyle = bigAccent || '#ffe640';
      ctx.fillText(bigTop, 0, 0);
      ctx.restore();
    }

    // 6. Crisp Lilita One Karaoke Captions (Generous 2.15x word spacing, zero overlap!)
    if (seg.id !== 'drop') {
      const ch = chunks.find((c, idx) => {
        const nextStart = idx + 1 < chunks.length ? chunks[idx + 1][0].start : DUR + 1;
        return t >= c[0].start - 0.04 && t < Math.min(nextStart, c[c.length - 1].end + 0.30);
      });
      if (ch && ch.length) {
        ctx.save();
        ctx.font = '900 84px "Lilita One", "Arial Black", sans-serif';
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
          const sc = scaleFit * (isAct ? 1.11 : 1.0);
          const cx = x + (widths[k] * scaleFit) / 2;
          ctx.save();
          ctx.translate(cx, y); ctx.scale(sc, sc);
          ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 7;
          ctx.lineWidth = 18; ctx.strokeStyle = '#0e0814';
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

    // 144 BPM Dopamine Beat Pulse!
    const beatPhase = (t * (144 / 60)) % 1.0;
    const superDrop = t >= segById['e4_10'].start;
    const beatBounce = superDrop ? Math.pow(1 - beatPhase, 3) * 1.4 : 0;

    let skyCol = '#66b8ff', fogCol = '#8acfff', keyCol = '#fff2d6', keyInt = 1.85, rimCol = '#ffd25c', rimInt = 1.45;
    let isHuss = false, flashAmt = 0, bigTop = null, bigAccent = '#ffe640', isOverloadDial = false;

    // Default resets
    for (let k = 1; k <= 5; k++) gary.setVis(`MayorHat_${k}`, true);
    gary.setVis('RodPivot', false); gary.setVis('CosmicWhisker', false);
    gary.setVis('Spatula_L', false); gary.setVis('Spatula_R', false);
    gary.setVis('HoesBundle', false);
    garyCrown.visible = t >= segById['e4_16'].start + 1.8;

    sirY.setVis('Hat', true); sirY.setVis('Crown', t < segById['e4_16'].start + 1.8); sirY.setVis('Shades', false);
    briggs.setVis('Shears', false); chloe.setVis('Tablet', true);
    const chloeTabReset = chloe.find('Tablet'); if (chloeTabReset) chloeTabReset.position.y = -1.48;
    glassCage.visible = t >= segById['e4_01'].start + 1.2 && t < segById['e4_15'].start;
    fusionBeam.material.opacity = 0; fusionBeam.scale.set(1, 1, 1);
    moonBeam.material.opacity = 0; moonScroll.visible = false;
    dishes.forEach((d) => (d.visible = false));
    heroSprites.forEach((s) => { s.visible = false; s.scale.setScalar(1.0); });

    // Aurora sky ribbons activate dramatically during Super-Drop & Ep 5 Hook!
    auroraRibbons.forEach((rib, i) => {
      rib.material.opacity = superDrop ? 0.52 + Math.sin(t * 3 + i) * 0.14 : (t >= segById['e4_07'].start ? 0.22 : 0.0);
      rib.visible = rib.material.opacity > 0.01;
      rib.position.y = 21 + i * 2.4 + Math.sin(t * 2.2 + i) * 1.1;
    });

    // Default Plaza Staging
    gary.pose({ x: 0, y: 0, z: 3.5, yaw: 0, aLx: -0.08, aRx: -0.08 });
    gary.setFace(((t % 3.4) < 0.1) ? 'blink' : 'neutral'); gary.idle(t, 1);

    // Cosmic Cat inside Glass Cage (until freed in e4_15+)!
    if (glassCage.visible) {
      cosmicCat.position.set(-4.2, 1.3 + Math.sin(t * 3.5) * 0.2, 2.2);
      cosmicCat.rotation.set(0, Math.sin(t * 1.5) * 0.3, 0);
    } else {
      cosmicCat.position.set(-2.6, 4.6 + Math.sin(t * 4) * 0.25, 4.0);
      cosmicCat.rotation.set(0, deg(15), 0);
    }

    sirY.pose({ x: 0, y: 0, z: -2.0, yaw: 0, aRx: -0.6 }); sirY.setFace('smug'); sirY.idle(t, 2);
    briggs.pose({ x: 4.5, y: 0, z: 1.5, yaw: deg(-22) }); briggs.setFace('smug'); briggs.idle(t, 3);
    chloe.pose({ x: 2.2, y: 0, z: 0.2, yaw: deg(-18), aRx: -0.95 }); chloe.setFace('smug'); chloe.idle(t, 4);
    zara.pose({ x: 9.8, y: 0, z: 0.5, yaw: deg(-34), aRx: -0.4 }); zara.setFace('confused'); zara.idle(t, 5);
    tom.pose({ x: -9.0, y: 0, z: -0.5, yaw: deg(28), aLx: -0.7, aRx: -0.7 }); tom.setFace('grin'); tom.idle(t, 6);
    sterling.root.visible = t >= segById['e4_08'].start;
    sterling.pose({ x: 3.4, y: 0, z: 4.2, yaw: deg(24), aRx: -1.1 }); sterling.setFace('grin'); sterling.idle(t, 7);

    // Void Cat hovering beside Briggs
    voidCatSprite.visible = t >= segById['e4_03'].start;
    voidCatSprite.position.set(4.5, 4.4 + Math.sin(t * 4.5) * 0.28, 1.6);

    // Royal Cat Crowd hopping happily!
    royalCrowd.forEach((sp, i) => {
      const hop = Math.abs(Math.sin(t * (superDrop ? 8.2 : 3.5) + sp.userData.seed)) * (superDrop ? 0.8 : 0.25);
      sp.position.set(sp.userData.bx, 1.15 + hop, sp.userData.bz);
    });

    const setCam = (px, py, pz, tx, ty, tz, fov = 40) => {
      camera.fov = fov - beatBounce; camera.updateProjectionMatrix();
      camera.position.set(px, py, pz); camera.lookAt(tx, ty, tz);
    };

    // --- BEAT-BY-BEAT CINEMATIC CHOREOGRAPHY (18 BEATS) ---
    if (id === 'e4_01') {
      // Wide Royal Capital Lotus Fountain -> clean side-by-side of Gary + BANNED Cosmic Cat glass cage!
      gary.pose({ x: 1.4, y: 0, z: 3.5, yaw: deg(-14), aLx: -0.2, aRx: -0.2 });
      if (p < 0.50) {
        const u = p / 0.50;
        setCam(lerp(-3.5, 0.8, u), lerp(11.5, 6.6, u), lerp(21.5, 16.5, u), 0, 4.2, -1.0, 46);
      } else {
        gary.setFace('shock');
        setCam(-1.0, 4.6, 15.6, -1.3, 3.6, 2.5, 45);
        bigTop = 'BANNED!'; bigAccent = '#ff4455';
      }
    } else if (id === 'e4_02') {
      // Marshal Sir Yellow Man smug ultimatum pointing at Gary's 5 Hats!
      sirY.pose({ x: 0, y: 0, z: -1.6, yaw: 0, aRx: -1.45, aLx: -0.5, headY: Math.sin(t * 4) * 0.08 });
      sirY.setFace('smug');
      if (p < 0.62) {
        setCam(lerp(1.8, -1.0, p / 0.62), 5.2, lerp(6.4, 5.2, p / 0.62), 0, 5.0, -1.6, 40);
      } else {
        gary.setFace('shock');
        setCam(0.5, 6.2, 13.4, 0, 6.0, 3.5, 44);
        bigTop = '100,000 CATS';
      }
    } else if (id === 'e4_03') {
      // Briggs + Alchemist Zara flexing 50,000,000 CPS Void Mutation Cat cleanly to the right!
      briggs.pose({ x: 3.6, y: 0, z: 1.8, yaw: deg(-10), aLx: -1.35, aRx: -0.6, squash: 1 + Math.sin(t * 8) * 0.03 });
      briggs.setFace('laugh');
      voidCatSprite.visible = true;
      voidCatSprite.position.set(6.4, 3.8 + Math.sin(t * 6) * 0.35, 2.8);
      voidCatSprite.lookAt(camera.position);
      setCam(lerp(4.4, 5.6, p), 4.6, 13.6, 5.0, 4.0, 2.0, 44);
      bigTop = '50,000,000 CPS'; bigAccent = '#d866ff';
    } else if (id === 'e4_04') {
      // Chloe laughing with glowing scanner tablet!
      chloe.pose({ x: 2.2, y: 0, z: 1.2, yaw: deg(-8), aRx: -1.15, aLx: -0.5, bob: Math.abs(Math.sin(t * 9)) * 0.14 });
      chloe.setFace('laugh');
      setCam(lerp(3.0, 1.6, p), 4.8, 8.6, 2.2, 4.4, 1.2, 38);
    } else if (id === 'e4_05') {
      // CLUE 1: Tom's Bakery + Baker Tom + full readable "MAX 50 BOWLS / MIN" sign!
      tom.pose({ x: -8.6, y: 0, z: 0.2, yaw: deg(24), aLx: -1.1 + Math.sin(t * 14) * 0.3, aRx: -1.1 - Math.sin(t * 14) * 0.3 });
      tom.setFace('smug');
      setCam(lerp(-3.2, -4.6, p), 4.8, 13.6, -8.4, 3.2, 0.8, 46);
      bigTop = '50 BOWLS / MIN'; bigAccent = '#ff9c54';
    } else if (id === 'e4_06') {
      // CLUE 2: Gary smirks with Magic Shovel + Starfruit + Goldenberry + Barn Tabby (100% inside 9:16 & clear of face!)
      gary.pose({ x: -0.2, y: 0, z: 4.5, yaw: deg(8), aRx: -0.9, aLx: -0.6 });
      gary.setFace('smirk');
      shovelSprite.visible = true; shovelSprite.position.set(1.55, 3.85 + Math.sin(t * 4) * 0.15, 5.15); shovelSprite.scale.setScalar(0.88);
      starfruitSprite.visible = true; starfruitSprite.position.set(-2.05, 4.45 + Math.sin(t * 5) * 0.2, 5.25); starfruitSprite.scale.setScalar(0.92);
      goldenberrySprite.visible = true; goldenberrySprite.position.set(-1.95, 2.55 + Math.cos(t * 5) * 0.2, 5.3); goldenberrySprite.scale.setScalar(0.92);
      tabbySprite.visible = true; tabbySprite.position.set(1.45, 1.55 + Math.abs(Math.sin(t * 6)) * 0.35, 5.4); tabbySprite.scale.setScalar(0.92);
      setCam(lerp(-0.9, 0.3, p), 4.8, 15.8, -0.2, 4.1, 4.8, 45);
      bigTop = '10 CPS TABBY'; bigAccent = '#ffe866';
    } else if (id === 'e4_07') {
      // CLUE 3: Gary walks onto Cat Fusion Machine right past "NEVER ADD GOLDENBERRIES!"
      skyCol = '#3b2c78'; fogCol = '#48348a'; fusionLight.intensity = 5.5;
      gary.pose({ x: 7.4, y: 0.9, z: -1.2, yaw: deg(-18), aLx: -1.35, aRx: -1.35 });
      gary.setFace('smirk');
      tabbySprite.visible = true; tabbySprite.position.set(7.5, 3.4 + Math.sin(t * 8) * 0.3, -1.5);
      starfruitSprite.visible = true; starfruitSprite.position.set(5.8, 2.8 + Math.sin(t * 7) * 0.25, -2.5);
      goldenberrySprite.visible = true; goldenberrySprite.position.set(9.1, 2.8 + Math.cos(t * 7) * 0.25, -2.5);
      [tabbySprite, starfruitSprite, goldenberrySprite].forEach((s) => s.lookAt(camera.position));
      if (p < 0.55) {
        setCam(6.0, 5.2, 10.2, 7.6, 3.6, -1.2, 42);
      } else {
        setCam(7.6, 2.2, 8.4, 9.2, 1.6, 2.8, 36);
      }
    } else if (id === 'e4_08') {
      // Alchemist Zara gasps + Retired Mayor Sterling pops up in goggles yelling "DO IT, KID!"
      skyCol = '#2c1e66'; fogCol = '#38267a'; fusionLight.intensity = 7.0;
      zara.pose({ x: 9.8, y: 0, z: 0.8, yaw: deg(-26), aLx: -1.75, aRx: -1.75, squash: 1.08 });
      zara.setFace('shock');
      sterling.root.visible = true;
      sterling.pose({ x: 4.0, y: 0, z: 4.5, yaw: deg(18), aLx: -1.9, aRx: -1.9, bob: Math.abs(Math.sin(t * 11)) * 0.25 });
      sterling.setFace('grin');
      if (p < 0.52) {
        setCam(8.4, 4.6, 7.6, 9.8, 4.4, 0.8, 36);
      } else {
        setCam(5.0, 4.6, 10.6, 4.0, 4.4, 4.5, 36);
        bigTop = 'DO IT, KID!'; bigAccent = '#ffe640';
      }
    } else if (id === 'e4_09') {
      // Peak Tension Riser: 100,000 royal cats storm the plaza as Sir Yellow Man counts 3.. 2.. 1!
      skyCol = '#1c124a'; fogCol = '#24185c'; fusionLight.intensity = 9.0;
      fusionBeam.material.opacity = 0.25 + p * 0.45;
      sirY.pose({ x: 0, y: 0, z: -1.5, yaw: 0, aRx: -2.1 }); sirY.setFace('smug');
      if (p < 0.58) {
        setCam(lerp(-7, 7, p / 0.58), 8.2, 16.5, 0, 2.0, 0, 48);
      } else {
        const cnt = p < 0.72 ? '3...' : p < 0.86 ? '2...' : '1!';
        setCam(0.6, 5.2, 5.2, 0, 5.0, -1.5, 36);
        bigTop = cnt; bigAccent = '#ff4858';
      }
    } else if (id === 'drop') {
      // 0.55s DEAD SILENCE FREEZE on crisp front-facing Barn Tabby + Starfruit + Goldenberry + OVERLOAD Dial!
      skyCol = '#140b38'; fogCol = '#1c1048'; keyInt = 1.65; fusionLight.intensity = 10.0;
      fusionBeam.material.opacity = 0.0;
      isOverloadDial = true;
      tabbySprite.visible = true; tabbySprite.position.set(7.5, 4.45, 1.9); tabbySprite.scale.setScalar(1.22 + p * 0.24);
      starfruitSprite.visible = true; starfruitSprite.position.set(6.2, 2.75, 2.55); starfruitSprite.scale.setScalar(0.95);
      goldenberrySprite.visible = true; goldenberrySprite.position.set(8.8, 2.75, 2.55); goldenberrySprite.scale.setScalar(0.95);
      setCam(7.5, 4.4, lerp(11.0, 9.8, p), 7.5, 4.1, 1.9, 41);
    } else if (id === 'e4_10') {
      // BOOM!! 144 BPM DOPAMINE SUPER-DROP — Rainbow Lightning Explosion!
      flashAmt = Math.max(0, 1 - p * 4.5);
      skyCol = '#2a1668'; fogCol = '#482496'; fusionLight.intensity = 14.0;
      fusionBeam.material.opacity = 0.78;
      fusionBeam.scale.set(1.2 + p * 0.5, 1.0, 1.2 + p * 0.5);
      rainbowAuraSprite.visible = true; rainbowAuraSprite.position.set(7.5, 5.8, 0.6); rainbowAuraSprite.scale.setScalar(1.4 + p * 0.5);
      glitchAuraSprite.visible = true; glitchAuraSprite.position.set(5.2, 4.6, 1.4);
      [rainbowAuraSprite, glitchAuraSprite].forEach((s) => s.lookAt(camera.position));
      const shk = Math.sin(t * 70) * 0.4 * (1 - p);
      setCam(7.5 + shk, 7.0 + shk, 16.5, 7.5, 5.2, -1.0, 48);
      bigTop = 'BOOM!!'; bigAccent = '#5cffb0';
    } else if (id === 'e4_11') {
      // Out floats the 1,000,000,000 CPS AURORA CHEF CAT unobstructed center-right while Gary stares in star-eyed awe!
      skyCol = '#1b205e'; fogCol = '#2d2d80'; rimCol = '#54ffd8'; rimInt = 2.4;
      gary.pose({ x: -2.8, y: 0, z: 3.6, yaw: deg(28), aLx: -1.4, aRx: -1.4 }); gary.setFace('star');
      auroraWingSprite.visible = true; auroraWingSprite.position.set(1.2, 5.2 + Math.sin(t * 5) * 0.35, 3.2);
      auroraChefSprite.visible = true; auroraChefSprite.position.set(1.2, 5.0 + Math.sin(t * 5) * 0.35, 3.85);
      rainbowAuraSprite.visible = true; rainbowAuraSprite.position.set(-0.6, 4.6, 3.0); rainbowAuraSprite.scale.setScalar(0.85);
      [auroraWingSprite, auroraChefSprite, rainbowAuraSprite].forEach((s) => s.lookAt(camera.position));
      setCam(lerp(-1.2, 1.8, p), 5.4, 14.2, 0.3, 4.8, 3.4, 42);
      bigTop = '1,000,000,000 CPS!'; bigAccent = '#54ffd8';
    } else if (id === 'e4_12') {
      // Instant Auto-Bakery erupts across the whole plaza!
      skyCol = '#3b4ca8'; fogCol = '#5c66c4';
      auroraChefSprite.visible = true; auroraChefSprite.position.set(0, 6.2 + Math.sin(t * 6) * 0.3, -1.5);
      allClaimerSprite.visible = true; allClaimerSprite.position.set(2.4, 5.4, -0.5);
      [auroraChefSprite, allClaimerSprite].forEach((s) => s.lookAt(camera.position));
      dishes.forEach((d, i) => {
        d.visible = true;
        const a = t * 2.5 + i * 0.4;
        const r = 2.0 + (i % 6) * 1.8;
        d.position.set(Math.cos(a) * r, 3.0 + Math.abs(Math.sin(t * 4 + i)) * 5.5, Math.sin(a) * r);
        d.lookAt(camera.position);
      });
      setCam(lerp(5.5, -5.5, p), 7.8, 17.5, 0, 3.8, -1.5, 46);
      bigTop = 'AUTO-BAKERY!'; bigAccent = '#ffe84d';
    } else if (id === 'e4_13') {
      // HUSS! HUSS! HUSS! Stepped-on-twos 3-angle speed-line blitz with Gary, Baker Tom & Aurora Chef Cat!
      isHuss = true;
      const tStep = Math.floor(t * 12) / 12;
      const cut = Math.min(2, Math.floor(p * 3));
      gary.setVis('Spatula_L', true); gary.setVis('Spatula_R', true); gary.setFace('star');
      const sw = Math.sin(tStep * 28) * 1.5;
      gary.pose({ x: 0, y: 1.2 + Math.abs(Math.sin(tStep * 14)) * 0.6, z: 4.0, yaw: cut === 0 ? deg(-20) : cut === 1 ? deg(20) : 0, aLx: -1.5 + sw, aRx: -1.5 - sw, squash: 1.12 });
      tom.pose({ x: -3.0, y: 0.4, z: 3.5, yaw: deg(18), aLx: -1.7, aRx: -1.7 });
      auroraChefSprite.visible = true; auroraChefSprite.position.set(2.6, 5.2, 4.0); auroraChefSprite.lookAt(camera.position);
      dishes.slice(0, 14).forEach((d, i) => {
        d.visible = true;
        d.position.set(Math.cos(tStep * 7 + i) * 4.2, 4.4 + Math.sin(tStep * 9 + i) * 2.2, 4.2 + Math.sin(i) * 1.5);
        d.lookAt(camera.position);
      });
      if (cut === 0) setCam(-4.2, 5.8, 13.4, 0, 4.8, 4.0, 42);
      else if (cut === 1) setCam(4.2, 5.8, 13.4, 0, 4.8, 4.0, 42);
      else setCam(0, 5.4, 12.8, 0, 4.8, 4.0, 40);
      bigTop = 'HUSS! HUSS! HUSS!'; bigAccent = '#ffe640';
    } else if (id === 'e4_14') {
      // Starfruit Nectar, Strawberry Cakes & Gamma Smoothies rain down on all 100,000 royal cats!
      skyCol = '#4a3ca8'; fogCol = '#6858c8'; rimCol = '#ffe866'; rimInt = 2.2;
      dishes.forEach((d, i) => {
        d.visible = true;
        const dropP = (p * 1.5 + (i % 7) * 0.12) % 1.0;
        const c = royalCrowd[i % royalCrowd.length];
        d.position.set(c.userData.bx, lerp(14.0, 1.0, easeOutCubic(dropP)), c.userData.bz);
        d.lookAt(camera.position);
      });
      setCam(lerp(-6, 6, p), 7.6, 17.8, 0, 2.6, 0.5, 46);
    } else if (id === 'e4_15') {
      // Briggs's 50M Void Cat ditches him for Gary's buffet + Chloe's scanner blasts into orbit!
      skyCol = '#5c66c8'; fogCol = '#7a84e0';
      briggs.pose({ x: 4.8, y: 0, z: 1.5, yaw: deg(-26), aLx: -1.6, aRx: -1.6 }); briggs.setFace('shock');
      voidCatSprite.visible = true;
      voidCatSprite.position.set(lerp(4.8, -1.2, smoothstep(p)), 2.2 + Math.abs(Math.sin(t * 14)) * 0.6, lerp(1.5, 4.5, smoothstep(p)));
      voidCatSprite.lookAt(camera.position);
      chloe.pose({ x: 1.8, y: 0, z: 1.2, yaw: 0, aRx: -2.4, aLx: -1.8 }); chloe.setFace('shock');
      const tab = chloe.find('Tablet');
      if (tab) tab.position.y = -1.48 + easeOutCubic(clamp((p - 0.4) / 0.6)) * 18.0;
      if (p < 0.52) {
        setCam(2.5, 4.8, 10.6, 2.5, 3.6, 2.2, 42);
      } else {
        setCam(1.8, 5.4, 9.6, 1.8, 5.8, 1.2, 42);
        bigTop = '1 BILLION CPS!!'; bigAccent = '#54ffd8';
      }
    } else if (id === 'e4_16') {
      // Marshal Sir Yellow Man slams Jeweled Emperor Crown onto Gary's 5 hats & sprints off "I'm finally retired!"
      skyCol = '#ff884c'; fogCol = '#ffad72'; rimCol = '#ffe052'; rimInt = 2.1;
      garyCrown.visible = p >= 0.35;
      gary.pose({ x: 0, y: 0, z: 4.0, yaw: 0, headZ: Math.sin(t * 6) * deg(5), squash: p > 0.35 && p < 0.45 ? 1.12 : 1.0 });
      gary.setFace('shock');
      const runP = smoothstep(clamp((p - 0.52) / 0.48));
      sirY.setVis('Crown', p < 0.35); sirY.setVis('Shades', p >= 0.45);
      const sw = Math.sin(t * 18) * 0.9 * (runP > 0 ? 1 : 0);
      sirY.pose({
        x: lerp(-2.4, -14.0, runP), y: 0, z: lerp(3.4, -14.0, runP),
        yaw: runP > 0.05 ? deg(-140) : deg(42),
        aLx: -sw - (p < 0.52 ? 1.4 : 0), aRx: sw - (p < 0.52 ? 1.4 : 0),
        lLx: sw, lRx: -sw, lean: runP > 0.05 ? deg(18) : 0, bob: Math.abs(sw) * 0.24
      });
      sirY.setFace('retired_grin');
      setCam(lerp(-1.2, 1.4, p), 6.2, 14.8, -0.4, 5.6, 3.6, 44);
      bigTop = p < 0.55 ? 'EMPEROR GARY!' : 'FINALLY RETIRED!';
    } else {
      // e4_17: Ep 5 Hook — Full 5 Hats + Jeweled Emperor Crown + Astronaut Cat + Entire MOON CAT STATION scroll!
      skyCol = '#141b48'; fogCol = '#1d2760'; rimCol = '#66f2ff'; rimInt = 2.2;
      garyCrown.visible = true;
      gary.pose({ x: -2.0, y: 0, z: 4.5, yaw: deg(14), aRx: -0.65, headZ: Math.sin(t * 4) * deg(4) });
      gary.setFace(p < 0.45 ? 'shock' : 'smirk');
      shovelSprite.visible = true; shovelSprite.position.set(-3.7, 3.3, 4.9); shovelSprite.lookAt(camera.position);
      moonBeam.material.opacity = 0.28 + Math.sin(t * 6) * 0.06;
      moonBeam.position.set(2.0, 17, 4.5);
      astronautSprite.visible = true;
      astronautSprite.position.set(2.0, 7.6 + Math.sin(t * 4) * 0.35, 4.9);
      astronautSprite.lookAt(camera.position);
      moonScroll.visible = true;
      moonScroll.scale.setScalar(0.84);
      moonScroll.position.set(2.0, lerp(14.0, 3.6, easeOutBack(clamp(p * 2.2))), 5.1);
      moonScroll.rotation.y = deg(-8);
      setCam(lerp(0.6, 0.2, p), 6.8, lerp(21.4, 19.6, p), 0.1, 5.8, 4.8, 48);
      bigTop = '1,000,000 CATS?!'; bigAccent = '#68f2ff';
    }

    // Orient ALL visible official PurrfectHarvest PNG sprites cleanly toward the active frame camera!
    for (const sp of heroSprites) if (sp.visible) sp.lookAt(camera.position);
    for (const sp of royalCrowd) sp.lookAt(camera.position.x, sp.position.y, camera.position.z);
    for (const d of dishes) if (d.visible) d.lookAt(camera.position);

    // Toggle beam visibility so 0-opacity cylinders never occlude sprites or waste fill rate
    fusionBeam.visible = fusionBeam.material.opacity > 0.01;
    moonBeam.visible = moonBeam.material.opacity > 0.01;

    // Apply mood lighting
    scene.background.set(skyCol); scene.fog.color.set(fogCol);
    keyLight.color.set(keyCol); keyLight.intensity = keyInt;
    rimLight.color.set(rimCol); rimLight.intensity = rimInt;

    renderer.render(scene, camera);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(glCanvas, 0, 0, W, H);
    draw2DOverlays(t, seg, p, isHuss, flashAmt, bigTop, bigAccent, isOverloadDial);
  }

  window.EP4_DUR = DUR;
  window.EP4_SEGS = voData.segments;
  window.renderFrame = (t) => { updateWorld(clamp(t, 0, DUR - 0.001)); return true; };

  updateWorld(0.5);
  window.EP4_READY = true;
}

init().catch((e) => { window.EP4_ERROR = String(e?.stack || e); console.error(e); });
