// Smooth 30 FPS Three.js WebGL Action Short — "The Weakest Player In Purrfect Harvest"
// Direct sequel to 'The Empty Bus Stop': Gary (with Sterling's red scarf wrist-tie),
// Shadow Cat, Briggs, Chloe, Baker Tom, and Giant Armored Guardian (Sir Yellow Man).
// 3-Part Arc: Betrayal -> Secret Bamboo Orchard Training (1-Coin Starter Trowel) -> Zero-Hit Comeback!

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

import {
  breathe, clamp, deg, dissolvePulse, ease, evalVec3, hash01, isBlinking, lerp,
} from './anim_engine.js';
import {
  buildBambooOrchardSet, buildGoldenScythe3D, buildImpactRing3D,
  buildRoyalPlazaSet, buildStarterTrowel3D,
} from './props_3d.js';

const W = 1080;
const H = 1920;
const outCanvas = document.getElementById('out');
const ctx = outCanvas.getContext('2d');

const faceImgCache = new Map();
function loadImg(url) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => res(im);
    im.onerror = () => rej(new Error(`Failed to load ${url}`));
    im.src = url;
  });
}

async function preloadFaces() {
  const list = [
    'gary_face_neutral', 'gary_face_smirk', 'gary_face_star', 'gary_face_shock', 'gary_face_blink',
    'briggs_face_smug', 'briggs_face_laugh', 'briggs_face_shock', 'briggs_face_dizzy',
    'chloe_face_smug', 'chloe_face_laugh', 'chloe_face_shock', 'chloe_face_confused',
    'mayor_face_smug', 'mayor_face_shock', 'sterling_face_grin', 'sterling_face_smug',
  ];
  await Promise.all(list.map(async (k) => faceImgCache.set(k, await loadImg(`/assets/characters/textures/${k}.png`))));
}

function makeFaceTexture(skinHex, faceKey) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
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

class SmoothActionRig {
  constructor(gltfScene, prefix, skinHex, facePrefix, baseScale = 0.56) {
    this.root = SkeletonUtils.clone(gltfScene);
    this.prefix = prefix;
    this.skinHex = skinHex;
    this.facePrefix = facePrefix;
    this.faceCache = new Map();
    this.curFace = '';
    this.baseScale = baseScale;

    this.root.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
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
  }

  find(suffix) {
    return this.root.getObjectByName(`${this.prefix}_${suffix}`) || this.root.getObjectByName(suffix);
  }

  hideNodes(names) {
    for (const n of names) {
      const o = this.root.getObjectByName(n) || this.find(n);
      if (o) o.visible = false;
    }
  }

  tintNodes(names, hexColor, roughness = 0.5, metalness = 0.4) {
    for (const n of names) {
      const o = this.root.getObjectByName(n) || this.find(n);
      if (o && o.isMesh && o.material) {
        o.material.color.set(hexColor);
        o.material.roughness = roughness;
        o.material.metalness = metalness;
        o.material.needsUpdate = true;
      }
    }
  }

  setFace(expr) {
    const key = `${this.facePrefix}_face_${expr}`;
    if (this.curFace === key || !this.headMesh) return;
    this.curFace = key;
    if (!this.faceCache.has(key)) this.faceCache.set(key, makeFaceTexture(this.skinHex, key));
    const mat = this.headMesh.material;
    mat.map = this.faceCache.get(key);
    mat.color.set('#ffffff');
    mat.roughness = 0.46;
    mat.needsUpdate = true;
  }

  pose(t, {
    x = 0, y = 0, z = 0, yaw = 0, lean = 0, roll = 0,
    headX = 0, headY = 0, headZ = 0,
    aLx = 0, aLz = 0, aRx = 0, aRz = 0,
    lLx = 0, lRx = 0, kneel = 0, seed = 0,
  } = {}) {
    const br = breathe(t, 2.5, 0.032, seed * 1.4);
    this.root.position.set(x, y - kneel * 0.45, z);
    this.root.rotation.set(0, yaw, roll);
    this.root.scale.setScalar(this.baseScale);
    if (this.torso) {
      this.torso.position.y = this.baseTorsoY + br;
      this.torso.rotation.set(lean + kneel * deg(16), 0, 0);
    }
    if (this.head) {
      this.head.rotation.set(
        headX - kneel * deg(6) + Math.sin(t * 1.4 + seed) * 0.02,
        headY + Math.sin(t * 0.9 + seed) * 0.03,
        headZ
      );
    }
    if (this.armL) this.armL.rotation.set(aLx, 0, aLz);
    if (this.armR) this.armR.rotation.set(aRx, 0, aRz);
    if (this.legL) this.legL.rotation.set(lLx + kneel * deg(12), 0, 0);
    if (this.legR) this.legR.rotation.set(lRx - kneel * deg(12), 0, 0);
  }
}

async function init() {
  await document.fonts.ready;
  await preloadFaces();

  const voData = await (await fetch('/projects/the-weakest-prince/assets/audio/vo-words.json')).json();
  const segById = Object.fromEntries(voData.segments.map((s) => [s.id, s]));
  const DUR = voData.duration;
  const words = voData.words || [];

  // Crisp 2-3 word container-less karaoke caption chunks (blank on drop & end_hold!)
  const chunks = [];
  for (const s of voData.segments) {
    if (!s.text || s.tag === 'silence') continue;
    const sw = words.filter((w) => w.seg === s.id);
    let cur = [], curLen = 0;
    for (const w of sw) {
      if (cur.length && (cur.length >= 3 || curLen + 1 + w.text.length > 19)) {
        chunks.push(cur); cur = []; curLen = 0;
      }
      cur.push(w); curLen += (curLen ? 1 : 0) + w.text.length;
      if (cur.length >= 2 && /[.!?,;:]$/.test(w.text)) { chunks.push(cur); cur = []; curLen = 0; }
    }
    if (cur.length) chunks.push(cur);
  }

  const urlParams = new URLSearchParams(window.location.search);
  const glScale = clamp(Number(urlParams.get('glscale') || 1.0), 0.5, 1.0);
  const fastShadow = urlParams.get('fastshadow') === '1';
  const glW = Math.round(W * glScale);
  const glH = Math.round(H * glScale);

  const glCanvas = document.createElement('canvas');
  glCanvas.width = glW; glCanvas.height = glH;
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: !fastShadow, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(glW, glH, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = fastShadow ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#192238');
  scene.fog = new THREE.FogExp2('#192238', 0.017);
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.15, 180);

  // 3-Point Heroic + Rim Lighting Rig
  const hemi = new THREE.HemisphereLight('#9ec4ff', '#282038', 0.80);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight('#ffdfaa', 1.65);
  keyLight.position.set(10, 20, 14);
  keyLight.castShadow = true;
  const shSize = fastShadow ? 512 : 1024;
  keyLight.shadow.mapSize.set(shSize, shSize);
  keyLight.shadow.camera.left = -22; keyLight.shadow.camera.right = 22;
  keyLight.shadow.camera.top = 22; keyLight.shadow.camera.bottom = -22;
  keyLight.shadow.bias = -0.0008;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#5cf2ff', 1.35);
  rimLight.position.set(-12, 14, -14);
  scene.add(rimLight);

  const accentLight = new THREE.PointLight('#ffe066', 4.0, 20, 1.4);
  accentLight.position.set(0, 4.5, -3.5);
  scene.add(accentLight);

  const texLoader = new THREE.TextureLoader();
  const loadPBR = (name, rx = 1, ry = 1) => {
    const t = texLoader.load(`/suite-tex/${name}`);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    return t;
  };

  // Build Both True-3D Game Arenas!
  const plaza = buildRoyalPlazaSet(loadPBR);
  scene.add(plaza.group);
  const orchard = buildBambooOrchardSet(loadPBR);
  scene.add(orchard.group);

  // Hero 3D Game Weapons & VFX
  const heavyScytheGround = buildGoldenScythe3D(0.95);
  scene.add(heavyScytheGround);
  const discardedScythe = buildGoldenScythe3D(0.82);
  discardedScythe.position.set(90.0, 0.30, -2.5);
  discardedScythe.rotation.set(deg(84), deg(18), deg(12));
  scene.add(discardedScythe);

  const impactRing = buildImpactRing3D('#5cf2ff');
  scene.add(impactRing);
  const impactRing2 = buildImpactRing3D('#ffe45c');
  scene.add(impactRing2);

  // Load Sculpted Main Cast (.glb)
  const gltfLoader = new GLTFLoader();
  const loadGLB = (url) => new Promise((res, rej) => gltfLoader.load(url, res, undefined, rej));
  const [garyGLB, briggsGLB, chloeGLB, tomGLB, knightGLB, catGLB, crownGLB] = await Promise.all([
    loadGLB('/assets/characters/gary_v3.glb'),
    loadGLB('/assets/characters/briggs_v3.glb'),
    loadGLB('/assets/characters/chloe_v3.glb'),
    loadGLB('/assets/characters/baker_tom_v3.glb'),
    loadGLB('/assets/characters/sir_yellow_man_v3.glb'),
    loadGLB('/assets/characters/cosmic_cat_v3.glb'),
    loadGLB('/assets/characters/emperor_crown_v3.glb'),
  ]);

  const gary = new SmoothActionRig(garyGLB.scene, 'Gary_v3', '#f5d0b5', 'gary', 0.56);
  const briggs = new SmoothActionRig(briggsGLB.scene, 'Briggs_v3', '#ecc2a4', 'briggs', 0.56);
  const chloe = new SmoothActionRig(chloeGLB.scene, 'Chloe_v3', '#f6d2bc', 'chloe', 0.56);
  const tom = new SmoothActionRig(tomGLB.scene, 'BakerTom_v3', '#f2cfb6', 'sterling', 0.58);
  const guardian = new SmoothActionRig(knightGLB.scene, 'SirYellow_v3', '#e8c4a0', 'mayor', 0.84); // Towering 1.5x Armored Guardian!

  // Clean wardrobe & Purrfect Harvest continuity props!
  briggs.hideNodes(['Briggs_v3_Shears', 'Shears_BladeL', 'Shears_BladeR', 'Shears_GripL', 'Shears_GripR']);
  guardian.hideNodes(['SirYellow_v3_Crown', 'SirYellow_v3_Shades', 'SirYellow_v3_Shades_Bridge', 'SirYellow_v3_Shades_L', 'SirYellow_v3_Shades_R']);
  guardian.tintNodes(['SirYellow_v3_TorsoMesh', 'SirYellow_v3_Sleeve_L', 'SirYellow_v3_Sleeve_R'], '#293042', 0.28, 0.78);
  guardian.tintNodes(['SirYellow_v3_Pants_L', 'SirYellow_v3_Pants_R'], '#1c2230', 0.35, 0.72);

  // Tie Sterling's Crimson Red Scarf Ribbon around Gary's right wrist (direct callback to The Empty Bus Stop!)
  const wristScarf = new THREE.Mesh(
    new THREE.TorusGeometry(0.36, 0.10, 8, 16),
    new THREE.MeshStandardMaterial({ color: '#d92638', roughness: 0.85 })
  );
  wristScarf.rotation.x = Math.PI / 2;
  if (gary.armR) {
    wristScarf.position.set(0, -1.05, 0.0);
    gary.armR.add(wristScarf);
  }

  // Mount Tiny 1-Coin Starter Trowel in Gary's right hand!
  const garyTrowel = buildStarterTrowel3D(1.35);
  if (gary.armR) {
    garyTrowel.root.position.set(0.05, -1.42, 0.45);
    garyTrowel.root.rotation.set(deg(82), 0, 0);
    gary.armR.add(garyTrowel.root);
  }

  // Mount Heroic Trowel in Baker Tom's hand during presentation beat (p04)
  const tomTrowel = buildStarterTrowel3D(1.45);
  if (tom.armR) {
    tomTrowel.root.position.set(0.05, -1.38, 0.45);
    tomTrowel.root.rotation.set(deg(75), 0, 0);
    tom.armR.add(tomTrowel.root);
  }

  // Mount Colossal Golden Harvest Scythe onto Giant Guardian's right arm & Briggs's right arm!
  const knightScythe = buildGoldenScythe3D(1.05);
  if (guardian.armR) {
    knightScythe.position.set(0.15, -1.35, 0.55);
    knightScythe.rotation.set(deg(76), deg(15), 0);
    guardian.armR.add(knightScythe);
  }
  const briggsScythe = buildGoldenScythe3D(0.95);
  if (briggs.armR) {
    briggsScythe.position.set(0.15, -1.35, 0.55);
    briggsScythe.rotation.set(deg(74), deg(10), 0);
    briggs.armR.add(briggsScythe);
  }

  // Glowing Cyan Weak-Spot Armor Latch on Giant Guardian's chest!
  const weakSpotLatch = new THREE.Group();
  const latchRing = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.50, 24),
    new THREE.MeshBasicMaterial({ color: '#5ef5ff', side: THREE.DoubleSide })
  );
  const latchCore = new THREE.Mesh(
    new THREE.CircleGeometry(0.16, 18),
    new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide })
  );
  weakSpotLatch.add(latchRing, latchCore);
  if (guardian.torso) {
    weakSpotLatch.position.set(0, 0.55, 0.88);
    guardian.torso.add(weakSpotLatch);
  }

  // Shadow Cat (Cosmic Cat re-styled obsidian-violet shadow glow + Sterling's crimson red scarf collar!)
  const shadowCat = SkeletonUtils.clone(catGLB.scene);
  shadowCat.scale.setScalar(0.72);
  shadowCat.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.material = o.material.clone();
      if (o.name.includes('Collar')) {
        o.material.color.set('#e02638'); // Sterling's red scarf collar continuity!
        o.material.roughness = 0.8;
      } else if (o.name.includes('Body') || o.name.includes('Ear') || o.name.includes('Tail') || o.name.includes('Paw')) {
        o.material.color.set('#382468');
        o.material.emissive = new THREE.Color('#24124a');
        o.material.emissiveIntensity = 0.55;
      }
    }
  });
  const shadowAura = new THREE.PointLight('#64d8ff', 2.4, 7, 1.6);
  shadowAura.position.set(0, 0.8, 0.4);
  shadowCat.add(shadowAura);

  // Stolen Royal Mayor Crown (EmperorCrown_v3)
  const crown = SkeletonUtils.clone(crownGLB.scene);
  crown.scale.setScalar(0.54);
  crown.traverse((o) => { if (o.isMesh) o.castShadow = true; });

  scene.add(gary.root, briggs.root, chloe.root, tom.root, guardian.root, shadowCat, crown);

  // Pause-gap-safe segment lookup (zero flashes between sentences!)
  function getSeg(t) {
    for (let i = 0; i < voData.segments.length; i++) {
      const s = voData.segments[i];
      const nextStart = i + 1 < voData.segments.length ? voData.segments[i + 1].start : DUR + 1;
      if (t >= s.start && t < nextStart) {
        return { seg: s, p: clamp((t - s.start) / Math.max(0.01, s.end - s.start)) };
      }
    }
    return { seg: voData.segments[voData.segments.length - 1], p: 1 };
  }

  const T = {};
  for (const s of voData.segments) {
    T[`${s.id}s`] = s.start;
    T[`${s.id}e`] = s.end;
  }

  function draw2DOverlays(t, seg, dissolveAmt, flashAmt, speedLinesAmt) {
    // 1. Subtle radial edge framing vignette
    const vg = ctx.createRadialGradient(W * 0.5, H * 0.45, W * 0.34, W * 0.5, H * 0.5, H * 0.68);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(6,10,20,0.40)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    // 2. Smooth anime cyan dodge speed-lines on fast combat beats (p07 & p08!)
    if (speedLinesAmt > 0.02) {
      ctx.save();
      ctx.translate(W / 2, H * 0.44);
      ctx.strokeStyle = `rgba(110, 245, 255, ${speedLinesAmt * 0.42})`;
      ctx.lineWidth = 4;
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2 + Math.sin(t * 2 + i) * 0.04;
        const r1 = 360 + hash01(i * 7) * 120;
        const r2 = 980;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
        ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Crisp impact flash on weak-spot boulder split & armor shatter
    if (flashAmt > 0.01) {
      ctx.fillStyle = `rgba(220, 252, 255, ${flashAmt * 0.65})`;
      ctx.fillRect(0, 0, W, H);
    }

    // 4. Container-less Oversized Karaoke Captions (STRICTLY BLANK on drop & end_hold!)
    if (seg.tag !== 'silence') {
      const activeChunk = chunks.find((ch) => t >= ch[0].start - 0.04 && t <= ch[ch.length - 1].end + 0.14);
      if (activeChunk) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        const baseFs = 82;
        ctx.font = `900 ${baseFs}px "Lilita One", "Arial Black", sans-serif`;
        const gap = 20;
        const widths = activeChunk.map((w) => ctx.measureText(w.text).width);
        const totalW = widths.reduce((a, b) => a + b, 0) + gap * (activeChunk.length - 1);
        const sc = totalW > W - 140 ? (W - 140) / totalW : 1.0;

        let cx0 = W / 2 - (totalW * sc) / 2;
        const baseY = 1485;
        for (let i = 0; i < activeChunk.length; i++) {
          const w = activeChunk[i];
          const isAct = t >= w.start - 0.03 && t <= w.end + 0.06;
          const ww = widths[i] * sc;
          const cx = cx0 + ww / 2;
          const fs = Math.round(baseFs * sc * (isAct ? 1.11 : 1.0));
          const wy = baseY - (isAct ? 6 : 0);

          ctx.font = `900 ${fs}px "Lilita One", "Arial Black", sans-serif`;
          ctx.fillStyle = 'rgba(0,0,0,0.85)';
          ctx.fillText(w.text, cx + 4, wy + 7);
          ctx.lineWidth = Math.max(8, Math.round(fs * 0.16));
          ctx.strokeStyle = '#090d16';
          ctx.strokeText(w.text, cx, wy);
          ctx.fillStyle = isAct ? (seg.tag === 'comeback' ? '#5ef5ff' : '#ffe24d') : '#ffffff';
          ctx.fillText(w.text, cx, wy);
          cx0 += ww + gap * sc;
        }
        ctx.restore();
      }
    }

    // 5. Smooth cross-dissolve transitions & edge fade
    const edgeFade = clamp(1 - t / 0.25) + clamp((t - (DUR - 0.45)) / 0.45);
    const veil = clamp(Math.max(dissolveAmt, edgeFade));
    if (veil > 0.005) {
      ctx.fillStyle = `rgba(8, 12, 22, ${veil * 0.92})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function updateWorld(t) {
    const { seg, p } = getSeg(t);
    const id = seg.id;

    const dissolveAmt = Math.max(dissolvePulse(t, T.p03s, 0.28), dissolvePulse(t, T.drops, 0.24));
    const inOrchard = t >= T.p03s && t < T.drops;

    // Reset visibility defaults
    gary.root.visible = true;
    briggs.root.visible = false;
    chloe.root.visible = false;
    tom.root.visible = false;
    guardian.root.visible = false;
    shadowCat.visible = true;
    crown.visible = false;
    heavyScytheGround.visible = false;
    garyTrowel.root.visible = false;
    tomTrowel.root.visible = false;
    knightScythe.visible = true;
    briggsScythe.visible = false;
    weakSpotLatch.visible = false;
    impactRing.visible = false;
    impactRing2.visible = false;
    discardedScythe.visible = (id === 'p04');
    orchard.logPivot.visible = (id === 'p05' && p < 0.52);

    orchard.updateBamboo(t);
    orchard.setBoulderSplit(0);
    orchard.logPivot.rotation.z = Math.sin(t * 2.2) * deg(28);

    // Mood lighting per Act
    if (inOrchard) {
      scene.background.set('#1f4540');
      scene.fog.color.set('#224b44');
      scene.fog.density = 0.015;
      hemi.color.set('#b8f0d8'); hemi.groundColor.set('#233b2e'); hemi.intensity = 0.88;
      keyLight.color.set('#ffe2a6'); keyLight.intensity = 1.65; keyLight.position.set(98, 18, 12);
      rimLight.color.set('#78ffd8'); rimLight.intensity = 1.25; rimLight.position.set(82, 12, -12);
      accentLight.position.set(90, 4.5, 0); accentLight.color.set('#78f5ff'); accentLight.intensity = 3.2;
    } else if (id === 'drop') {
      scene.background.set('#0b1122');
      scene.fog.color.set('#0b1122');
      scene.fog.density = 0.022;
      hemi.color.set('#5c88d6'); hemi.groundColor.set('#0f1424'); hemi.intensity = 0.55;
      keyLight.color.set('#d8e8ff'); keyLight.intensity = 1.45; keyLight.position.set(4, 14, 14);
      rimLight.color.set('#5cf2ff'); rimLight.intensity = 2.0; rimLight.position.set(-8, 10, -8);
      accentLight.position.set(0, 3.0, 7.5); accentLight.color.set('#5cf2ff'); accentLight.intensity = 5.5;
    } else if (id === 'p09' || id === 'end_hold') {
      scene.background.set('#38467a');
      scene.fog.color.set('#545f94');
      scene.fog.density = 0.013;
      hemi.color.set('#ffe2b0'); hemi.groundColor.set('#382b52'); hemi.intensity = 0.95;
      keyLight.color.set('#ffe094'); keyLight.intensity = 1.85; keyLight.position.set(10, 20, 14);
      rimLight.color.set('#ffcf52'); rimLight.intensity = 1.8; rimLight.position.set(-10, 16, -14);
      accentLight.position.set(0, 5.0, -3.0); accentLight.color.set('#ffe25c'); accentLight.intensity = 5.5;
    } else {
      scene.background.set('#1a233b');
      scene.fog.color.set('#1e2a46');
      scene.fog.density = 0.016;
      hemi.color.set('#96b8f2'); hemi.groundColor.set('#282038'); hemi.intensity = 0.80;
      keyLight.color.set('#ffdeaa'); keyLight.intensity = 1.55; keyLight.position.set(10, 20, 14);
      rimLight.color.set('#5cf2ff'); rimLight.intensity = 1.35; rimLight.position.set(-12, 14, -14);
      accentLight.position.set(0, 4.5, -2.5); accentLight.color.set('#ffcf5c'); accentLight.intensity = 4.2;
    }

    const gBlink = isBlinking(t, 4.0, 0.12, 0.5);
    let camPos = [0, 3.2, 8.8];
    let camLook = [0, 2.0, -1.5];
    let camFov = 42;
    let flashAmt = 0.0;
    let speedLines = 0.0;

    // =========================================================================
    // 3-PART HIGH-RETENTION CHOREOGRAPHY (Smooth 30 FPS Splines!)
    // =========================================================================
    if (id === 'p01') {
      // ACT 1: Gary strains to lift the colossal 100-Ton Golden Scythe; it crashes onto the cobblestones!
      const strain = Math.sin(t * 16) * 0.08 * (p < 0.65 ? 1 : 0);
      const dropP = ease('easeInCubic', clamp((p - 0.62) / 0.25));
      gary.pose(t, {
        x: -0.85, y: 0, z: -0.5, yaw: deg(26),
        lean: deg(lerp(18, 28, p < 0.62 ? p : 1 - dropP * 0.4)),
        aLx: -1.15 + strain, aRx: -1.15 - strain, headX: deg(12), seed: 1,
      });
      gary.setFace('shock');

      heavyScytheGround.visible = true;
      heavyScytheGround.position.set(0.25, lerp(0.42, 0.22, dropP), -0.45);
      heavyScytheGround.rotation.set(deg(lerp(36, 78, dropP)), deg(-18), deg(lerp(-24, 6, dropP)));

      crown.visible = true;
      crown.position.set(-1.65, 1.68, -2.5);

      shadowCat.position.set(-1.55, 0.08 + Math.sin(t * 4) * 0.06, 0.55);
      shadowCat.rotation.set(0, deg(32), 0);

      camPos = evalVec3([
        [T.p01s, 0.9, 3.2, 9.2],
        [T.p01e, -0.2, 2.8, 8.0],
      ], t);
      camLook = [0.15, 1.75, -1.0];
      camFov = 45;

    } else if (id === 'p02') {
      // ACT 1 BETRAYAL: Briggs snatches Sterling's Crown cleanly onto his head; Chloe laughs; Giant Guardian looms!
      gary.pose(t, { x: -2.2, y: 0, z: 1.2, yaw: deg(42), lean: deg(10), headX: deg(12), seed: 1 });
      gary.setFace('shock');

      briggs.root.visible = true;
      briggs.pose(t, {
        x: 0.0, y: 0.45, z: -4.2, yaw: 0,
        aRx: lerp(-1.55, -0.45, ease('easeOutCubic', clamp(p * 2.4))), aLx: -0.35, seed: 2,
      });
      briggs.setFace('laugh');

      crown.visible = true;
      const grab = ease('easeOutCubic', clamp(p * 3.0));
      crown.position.set(
        lerp(-1.65, 0.0, grab),
        lerp(1.68, 3.45, grab) + Math.sin(grab * Math.PI) * 0.85,
        lerp(-2.5, -4.2, grab)
      );
      crown.rotation.set(0, lerp(deg(35), 0, grab), 0);

      chloe.root.visible = true;
      chloe.pose(t, { x: 1.62, y: 0, z: -2.9, yaw: deg(-26), aRx: -1.15, aLx: -0.4, seed: 3 });
      chloe.setFace('laugh');

      guardian.root.visible = true;
      guardian.pose(t, { x: -1.78, y: 0.45, z: -4.5, yaw: deg(16), aRx: -0.55, seed: 5 });
      guardian.setFace('smug');

      shadowCat.position.set(-2.9, 0.08 + Math.sin(t * 4) * 0.06, 1.5);
      shadowCat.rotation.set(0, deg(45), 0);

      camPos = evalVec3([
        [T.p02s, -0.1, 3.1, 7.6],
        [T.p02e, 0.15, 2.9, 6.4],
      ], t);
      camLook = [0.0, 2.25, -4.0];
      camFov = 46;

    } else if (id === 'p03') {
      // ACT 2 EXILE: Gary walks into the Misty Bamboo Orchard with his one loyal Shadow Cat trotting right beside him!
      const walkX = lerp(85.8, 88.8, ease('easeInOutSine', p));
      const sw = Math.sin(t * 6.5) * 0.45;
      gary.pose(t, {
        x: walkX, y: 0.16, z: 0.4, yaw: deg(56),
        lean: deg(8), headX: deg(10), aLx: -sw * 0.6, aRx: sw * 0.6, lLx: sw, lRx: -sw, seed: 1,
      });
      gary.setFace(gBlink ? 'blink' : 'neutral');

      shadowCat.position.set(walkX + 0.92, 0.24 + Math.abs(Math.sin(t * 8)) * 0.18, 1.25);
      shadowCat.rotation.set(0, deg(32), 0);

      tom.root.visible = true;
      tom.pose(t, { x: 93.2, y: 0.16, z: -1.2, yaw: deg(-65), aLx: -0.35, aRx: -0.35, seed: 4 });
      tom.setFace('grin');

      camPos = evalVec3([
        [T.p03s, 86.2, 2.55, 8.6],
        [T.p03e, 89.2, 2.45, 8.0],
      ], t);
      camLook = [walkX + 0.35, 1.50, 0.5];
      camFov = 44;

    } else if (id === 'p04') {
      // ACT 2 MENTOR: Baker Tom tosses heavy mythic blades aside & hands Gary the Tiny 1-Coin Starter Trowel!
      tom.root.visible = true;
      tomTrowel.root.visible = p < 0.72;
      garyTrowel.root.visible = p >= 0.72;

      tom.pose(t, {
        x: 91.15, y: 0.16, z: -0.2, yaw: deg(-62),
        aRx: lerp(-1.15, -1.35, ease('easeInOutSine', p)), aLx: -0.35, seed: 4,
      });
      tom.setFace('grin');

      gary.pose(t, {
        x: 88.85, y: 0.16, z: 0.0, yaw: deg(62),
        aRx: lerp(-0.35, -1.25, ease('easeOutCubic', clamp((p - 0.35) / 0.5))), seed: 1,
      });
      gary.setFace(p > 0.6 ? 'star' : 'neutral');

      shadowCat.position.set(89.95, 0.24 + Math.sin(t * 5) * 0.08, 1.05);
      shadowCat.rotation.set(0, deg(14), 0);

      camPos = evalVec3([
        [T.p04s, 90.0, 2.45, 8.6],
        [T.p04e, 90.0, 2.35, 7.6],
      ], t);
      camLook = [90.0, 1.75, -0.2];
      camFov = 46;

    } else if (id === 'p05') {
      // ACT 2 TRAINING MONTAGE: Matrix-style lean dodge under swinging orchard log -> tap boulder weak spot -> CRACK!
      tom.root.visible = true;
      tom.pose(t, { x: 87.0, y: 0.16, z: -2.8, yaw: deg(32), aLx: -0.45, aRx: -0.45, seed: 4 });
      tom.setFace('grin');
      garyTrowel.root.visible = true;

      if (p < 0.52) {
        const dp = p / 0.52;
        orchard.logPivot.rotation.z = lerp(deg(55), deg(-55), ease('easeInOutSine', dp));
        const dodgeDip = Math.sin(dp * Math.PI);
        gary.pose(t, {
          x: 88.9, y: 0.16, z: -1.2, yaw: deg(18),
          lean: deg(-38 * dodgeDip), kneel: dodgeDip * 0.55,
          aLx: -0.8, aRx: -1.2, seed: 1,
        });
        gary.setFace('smirk');
        camPos = evalVec3([
          [T.p05s, 88.6, 2.4, 7.6],
          [T.p05s + (T.p05e - T.p05s) * 0.52, 89.2, 2.3, 7.2],
        ], t);
        camLook = [89.0, 1.70, -1.5];
      } else {
        const sp = (p - 0.52) / 0.48;
        const strike = ease('easeOutQuart', clamp(sp * 2.2));
        const split = ease('easeOutCubic', clamp((sp - 0.30) / 0.52));
        orchard.setBoulderSplit(split);
        if (sp > 0.28 && sp < 0.48) flashAmt = (1 - (sp - 0.28) / 0.20) * 0.72;

        gary.pose(t, {
          x: lerp(89.5, 90.85, strike), y: 0.16, z: -1.35, yaw: deg(76),
          lean: deg(14 * strike), aRx: -1.58, aLx: -0.4, seed: 1,
        });
        gary.setFace('star');

        if (split > 0.02) {
          impactRing.visible = true;
          impactRing.position.set(92.4, 1.25, -0.30);
          impactRing.scale.setScalar(0.5 + split * 3.4);
          impactRing.material.opacity = (1 - split) * 0.90;
        }
        camPos = evalVec3([
          [T.p05s + (T.p05e - T.p05s) * 0.52, 90.8, 2.45, 8.2],
          [T.p05e, 91.2, 2.50, 8.8],
        ], t);
        camLook = [91.1, 1.55, -1.5];
      }
      shadowCat.position.set(89.3, 0.24 + Math.abs(Math.sin(t * 7)) * 0.15, 0.75);
      shadowCat.rotation.set(0, deg(45), 0);
      camFov = 46;

    } else if (id === 'drop') {
      // 0.50s HARD SILENCE DROP: Castle gates open — dramatic anime close-up on Gary's calm eyes & gleaming starter trowel!
      garyTrowel.root.visible = true;
      gary.pose(t, { x: 0.0, y: 0, z: 6.2, yaw: 0, aRx: -1.52, aLx: -0.25, seed: 1 });
      gary.setFace('smirk');
      garyTrowel.glint.scale.setScalar(1.4 + p * 0.9);

      shadowCat.position.set(-1.05, 0.08 + Math.sin(t * 4) * 0.05, 6.45);
      shadowCat.rotation.set(0, deg(14), 0);

      camPos = evalVec3([
        [T.drops, 0.15, 2.25, 11.2],
        [T.drope, 0.05, 2.18, 10.3],
      ], t);
      camLook = [0.0, 2.02, 6.2];
      camFov = 36;

    } else if (id === 'p06') {
      // ACT 3 COMEBACK PT 1: Briggs smirks on throne & sends Towering Giant Guardian charging with colossal Golden Scythe!
      garyTrowel.root.visible = true;
      gary.pose(t, { x: 0.8, y: 0, z: 2.6, yaw: deg(-145), aRx: -1.15, seed: 1 });
      gary.setFace('smirk');

      briggs.root.visible = true;
      briggs.pose(t, { x: 0.0, y: 0.90, z: -6.2, yaw: 0, aRx: -1.45, seed: 2 });
      briggs.setFace('laugh');
      crown.visible = true;
      crown.position.set(0.0, 3.88, -6.2);

      guardian.root.visible = true;
      weakSpotLatch.visible = true;
      const charge = ease('easeInCubic', p);
      guardian.pose(t, {
        x: -0.55, y: 0, z: lerp(-3.4, -0.5, charge), yaw: deg(18),
        lean: deg(12 * charge), aRx: lerp(-2.35, -1.85, charge), aLx: -0.6, seed: 5,
      });
      guardian.setFace('smug');

      shadowCat.position.set(1.9, 0.1, 3.0);
      shadowCat.rotation.set(0, deg(-140), 0);

      camPos = evalVec3([
        [T.p06s, 2.6, 3.2, 8.8],
        [T.p06e, 2.2, 2.9, 7.6],
      ], t);
      camLook = [0.0, 2.2, -0.8];
      camFov = 46;

    } else if (id === 'p07') {
      // ACT 3 COMEBACK PT 2: Front-3/4 Action Shot! Gary slips past colossal Golden Scythe & taps glowing cyan armor latch!
      speedLines = p < 0.72 ? Math.sin(p * Math.PI) : 0;
      garyTrowel.root.visible = true;
      guardian.root.visible = true;
      weakSpotLatch.visible = p < 0.66;

      const swing1 = ease('easeOutCubic', clamp(p / 0.40));
      const tapP = ease('easeInOutCubic', clamp((p - 0.36) / 0.28));
      const dropP = ease('easeOutQuart', clamp((p - 0.64) / 0.36));

      // Gary slips smoothly right-to-center in clean 3/4 view (NO back-of-head blocking!) then lunges into the chest latch!
      const gx = p < 0.40 ? lerp(1.55, 1.30, swing1) : lerp(1.30, 0.55, tapP);
      const gz = p < 0.40 ? lerp(0.9, 0.55, swing1) : lerp(0.55, 0.25, tapP);
      gary.pose(t, {
        x: gx, y: Math.sin(tapP * Math.PI) * 0.55, z: gz,
        yaw: deg(-76), lean: deg(p < 0.40 ? -24 : 20), roll: deg(p < 0.40 ? -12 : 0),
        aRx: -1.65, aLx: -0.65, seed: 1,
      });
      gary.setFace('star');

      // Towering Giant Guardian swings massive Golden Scythe down & misses, then collapses to one knee!
      guardian.pose(t, {
        x: -0.95, y: 0, z: -0.65, yaw: deg(28),
        kneel: dropP * 1.15,
        lean: deg(lerp(16, 26, dropP)),
        aRx: lerp(-2.25, 0.25, swing1),
        aLx: lerp(-0.5, -1.2, dropP),
        headX: deg(dropP * 22), seed: 5,
      });
      guardian.setFace(p >= 0.62 ? 'shock' : 'smug');

      if (p >= 0.60 && p < 0.82) flashAmt = (1 - (p - 0.60) / 0.22) * 0.78;
      if (dropP > 0.02) {
        impactRing.visible = true;
        impactRing.position.set(-0.55, 2.2, 0.35);
        impactRing.scale.setScalar(0.6 + dropP * 4.5);
        impactRing.material.opacity = (1 - dropP) * 0.92;
        impactRing2.visible = true;
        impactRing2.position.set(-0.55, 2.2, 0.40);
        impactRing2.scale.setScalar(0.4 + dropP * 3.4);
        impactRing2.material.opacity = (1 - dropP) * 0.78;
      }

      shadowCat.position.set(1.75, 0.15 + Math.abs(Math.sin(t * 9)) * 0.22, 1.55);
      shadowCat.rotation.set(0, deg(-48), 0);

      camPos = evalVec3([
        [T.p07s, 1.1, 2.6, 8.8],
        [T.p07s + (T.p07e - T.p07s) * 0.55, 0.4, 2.45, 7.8],
        [T.p07e, -0.5, 2.65, 8.4],
      ], t, true);
      camLook = [0.05, 2.10, -0.25];
      camFov = 46;

    } else if (id === 'p08') {
      // ACT 3 COMEBACK PT 3: Panicked Briggs whiffs twice -> Gary ducks smoothly & flicks Royal Crown off Briggs's head onto his own!
      speedLines = p > 0.45 && p < 0.85 ? 0.55 : 0.0;
      garyTrowel.root.visible = true;
      briggs.root.visible = true;
      briggsScythe.visible = true;
      crown.visible = true;

      const whiff = Math.sin(clamp(p / 0.55) * Math.PI * 2);
      const flickP = ease('easeOutCubic', clamp((p - 0.52) / 0.44));

      briggs.pose(t, {
        x: 1.12, y: 0, z: -2.4, yaw: deg(-76),
        lean: deg(whiff * 14), aRx: -1.4 + whiff * 1.1, aLx: -0.5,
        headX: deg(flickP * -16), seed: 2,
      });
      briggs.setFace(p > 0.55 ? 'shock' : 'smug');

      const duck = p < 0.52 ? Math.abs(whiff) * 0.65 : 0;
      gary.pose(t, {
        x: -1.08, y: 0, z: -2.2, yaw: deg(78),
        kneel: duck, lean: deg(p < 0.52 ? 16 * duck : -10 * flickP),
        aRx: lerp(-0.9, -2.05, flickP), aLx: -0.4, seed: 1,
      });
      gary.setFace('star');

      // Parabolic crown flight from Briggs (1.12, 2.98, -2.4) right onto Gary's head (-1.08, 2.98, -2.2)!
      crown.position.set(
        lerp(1.12, -1.08, flickP),
        2.98 + Math.sin(flickP * Math.PI) * 1.85,
        lerp(-2.4, -2.2, flickP)
      );
      crown.rotation.set(0, flickP * Math.PI * 4, Math.sin(flickP * Math.PI) * 0.35);

      shadowCat.position.set(-1.65, 0.1 + Math.abs(Math.sin(t * 8)) * 0.18, -0.75);
      shadowCat.rotation.set(0, deg(45), 0);

      camPos = evalVec3([
        [T.p08s, 0.0, 2.65, 6.4],
        [T.p08e, -0.1, 2.75, 5.8],
      ], t);
      camLook = [0.02, 2.15, -2.3];
      camFov = 46;

    } else {
      // p09 & end_hold: HEROIC VICTORY — Zero Hits Taken! Crowned Gary + Shadow Cat + stunned Chloe & humbled Briggs!
      garyTrowel.root.visible = true;
      gary.pose(t, { x: 0.0, y: 0.90, z: -5.2, yaw: 0, aRx: -1.15, aLx: -0.25, seed: 1 });
      gary.setFace(id === 'end_hold' ? 'smirk' : 'star');

      crown.visible = true;
      crown.position.set(0.0, 3.88, -5.2);
      crown.rotation.set(0, Math.sin(t * 1.5) * 0.08, 0);

      shadowCat.position.set(-0.96, 1.02 + Math.abs(Math.sin(t * 5)) * 0.16, -4.65);
      shadowCat.rotation.set(0, deg(16), 0);

      briggs.root.visible = true;
      briggs.pose(t, { x: 2.05, y: 0.0, z: -2.4, yaw: deg(-145), kneel: 0.65, headX: deg(18), seed: 2 });
      briggs.setFace('dizzy');

      chloe.root.visible = true;
      chloe.pose(t, { x: -2.15, y: 0.0, z: -2.2, yaw: deg(140), aRx: -1.35, aLx: -0.9, seed: 3 });
      chloe.setFace('shock');

      if (id === 'p09') {
        camPos = evalVec3([[T.p09s, 0.2, 2.8, 2.2], [T.p09e, 0.0, 2.65, 1.2]], t);
        camLook = [0.0, 2.55, -5.0];
        camFov = 44;
      } else {
        camPos = evalVec3([[T.end_holds, 0.0, 2.65, 1.2], [T.end_holde, 0.0, 3.55, 3.0]], t);
        camLook = [0.0, 2.72, -5.0];
        camFov = lerp(44, 46, ease('easeInOutSine', p));
      }
    }

    camera.fov = camFov;
    camera.updateProjectionMatrix();
    camera.position.set(camPos[0], camPos[1], camPos[2]);
    camera.lookAt(camLook[0], camLook[1], camLook[2]);

    renderer.render(scene, camera);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(glCanvas, 0, 0, W, H);
    draw2DOverlays(t, seg, dissolveAmt, flashAmt, speedLines);
  }

  window.SCENE_DUR = DUR;
  window.SCENE_SEGS = voData.segments;
  window.renderFrame = (t) => { updateWorld(clamp(t, 0, DUR - 0.001)); return true; };
  window.renderFrameJpg = (t, q = 0.90) => {
    updateWorld(clamp(t, 0, DUR - 0.001));
    return outCanvas.toDataURL('image/jpeg', q).slice(23);
  };

  updateWorld(0.5);
  window.SCENE_READY = true;
}

init().catch((e) => {
  window.SCENE_ERROR = String(e?.stack || e);
  console.error(e);
});
