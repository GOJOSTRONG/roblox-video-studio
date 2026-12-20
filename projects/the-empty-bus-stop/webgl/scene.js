// Smooth 30 FPS Three.js WebGL Cinematic Renderer — "The Empty Bus Stop"
// Cast: Gary, Chloe, Briggs, Retired Mayor Sterling, and Milo (Articulated 3D Ginger Tabby)
// Zero flat PNG prop billboards, zero stepped jitter, 3 engineered emotional pauses,
// container-less karaoke captions (auto-hidden on all pauses), and live ?preview=1 phone player.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

import {
  breathe, clamp, deg, dissolvePulse, ease, evalVec3, hash01, isBlinking, lerp, microSway,
} from './anim_engine.js';
import { CatRig3D } from './cat_rig_3d.js';
import {
  buildApartmentSet, buildBusStopSet, buildCityBus3D, buildNeckScarf3D, buildRainSystem3D, buildUmbrella3D,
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
    im.onerror = () => rej(new Error(`Failed to load image: ${url}`));
    im.src = url;
  });
}

async function preloadAllFaces() {
  const studioFaces = [
    'gary_face_neutral', 'gary_face_smirk', 'gary_face_shock', 'gary_face_blink',
    'briggs_face_smug', 'briggs_face_laugh', 'briggs_face_shock',
    'chloe_face_smug', 'chloe_face_confused', 'chloe_face_shock',
  ];
  const customFaces = [
    'arthur_face_warm', 'arthur_face_tired', 'arthur_face_gentle_sad',
    'arthur_face_blink', 'arthur_face_closed_smile',
  ];
  await Promise.all([
    ...studioFaces.map(async (k) => faceImgCache.set(k, await loadImg(`/assets/characters/textures/${k}.png`))),
    ...customFaces.map(async (k) => faceImgCache.set(k, await loadImg(`/projects/the-empty-bus-stop/assets/textures/${k}.png`))),
  ]);
}

function makeFaceTexture(skinHex, faceKey) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = skinHex;
  g.fillRect(0, 0, 512, 512);
  const im = faceImgCache.get(faceKey);
  if (im) g.drawImage(im, 0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.flipY = false;
  return tex;
}

class SmoothRigChar {
  constructor(gltfScene, prefix, skinHex, facePrefix) {
    this.root = SkeletonUtils.clone(gltfScene);
    this.prefix = prefix;
    this.skinHex = skinHex;
    this.facePrefix = facePrefix;
    this.faceCache = new Map();
    this.curFace = '';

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
    this.baseScale = 0.56; // Natural human-to-shelter scale (~3.0u tall inside 4.9u shelter!)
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

  tintNodes(names, hexColor, roughness = 0.78) {
    for (const n of names) {
      const o = this.root.getObjectByName(n) || this.find(n);
      if (o && o.isMesh && o.material) {
        o.material.color.set(hexColor);
        o.material.roughness = roughness;
        o.material.metalness = 0.04;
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

  /** Continuous smooth acting with organic breathing and head follow-through */
  pose(t, {
    x = 0, y = 0, z = 0, yaw = 0, lean = 0,
    headX = 0, headY = 0, headZ = 0,
    aLx = 0, aLz = 0, aRx = 0, aRz = 0,
    lLx = 0, lRx = 0, kneel = 0, seed = 0, breathAmp = 0.032,
  } = {}) {
    const br = breathe(t, 2.9, breathAmp, seed * 1.7);
    const kneeDrop = kneel * 0.42;
    this.root.position.set(x, y - kneeDrop, z);
    this.root.rotation.set(0, yaw, 0);
    this.root.scale.setScalar(this.baseScale);

    if (this.torso) {
      this.torso.position.y = this.baseTorsoY + br;
      this.torso.rotation.set(lean + kneel * deg(16), 0, 0);
    }
    if (this.head) {
      // Subtle delayed organic head micro-drift
      this.head.rotation.set(
        headX - kneel * deg(6) + Math.sin((t - 0.1) * 1.1 + seed) * 0.025,
        headY + Math.sin((t - 0.1) * 0.7 + seed) * 0.035,
        headZ
      );
    }
    if (this.armL) this.armL.rotation.set(aLx, 0, aLz);
    if (this.armR) this.armR.rotation.set(aRx, 0, aRz);
    if (this.legL) this.legL.rotation.set(lLx + kneel * deg(10), 0, 0);
    if (this.legR) this.legR.rotation.set(lRx - kneel * deg(10), 0, 0);
  }
}

async function init() {
  await document.fonts.ready;
  await preloadAllFaces();

  const voData = await (await fetch('/projects/the-empty-bus-stop/assets/audio/vo-words.json')).json();
  const segById = Object.fromEntries(voData.segments.map((s) => [s.id, s]));
  const DUR = voData.duration;
  const words = voData.words || [];

  // Build crisp 3-word container-less karaoke caption chunks (strictly per segment — blank during pauses!)
  const chunks = [];
  for (const s of voData.segments) {
    if (!s.text || s.tag === 'silence') continue;
    const sWords = words.filter((w) => w.seg === s.id);
    let cur = [];
    let curLen = 0;
    for (const w of sWords) {
      if (cur.length && (cur.length >= 3 || curLen + 1 + w.text.length > 20)) {
        chunks.push(cur);
        cur = [];
        curLen = 0;
      }
      cur.push(w);
      curLen += (curLen ? 1 : 0) + w.text.length;
      if (cur.length >= 2 && /[.!?,;:]$/.test(w.text)) {
        chunks.push(cur);
        cur = [];
        curLen = 0;
      }
    }
    if (cur.length) chunks.push(cur);
  }

  const urlParams = new URLSearchParams(window.location.search);
  const glScale = clamp(Number(urlParams.get('glscale') || 1.0), 0.5, 1.0);
  const fastShadow = urlParams.get('fastshadow') === '1';
  const glW = Math.round(W * glScale);
  const glH = Math.round(H * glScale);

  // Three.js WebGL renderer (supports crisp full-res GPU or fast SwiftShader CI scale while captions stay native 1080x1920!)
  const glCanvas = document.createElement('canvas');
  glCanvas.width = glW; glCanvas.height = glH;
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: !fastShadow, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(glW, glH, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = fastShadow ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c172a');
  scene.fog = new THREE.FogExp2('#0c172a', 0.020);
  const camera = new THREE.PerspectiveCamera(38, W / H, 0.15, 180);

  // 4-Light Emotional Mood Rig (Night Indigo + Amber Streetlamp + Cool Rim + Shelter Fill)
  const hemi = new THREE.HemisphereLight('#6ea0e8', '#141c2c', 0.62);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#ffd594', 1.25);
  keyLight.position.set(-8, 18, 12);
  keyLight.castShadow = true;
  const shSize = fastShadow ? 512 : 1024;
  keyLight.shadow.mapSize.set(shSize, shSize);
  keyLight.shadow.camera.left = -22; keyLight.shadow.camera.right = 22;
  keyLight.shadow.camera.top = 22; keyLight.shadow.camera.bottom = -22;
  keyLight.shadow.bias = -0.0008;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#72b0ff', 1.15);
  rimLight.position.set(12, 14, -14);
  scene.add(rimLight);

  const lampSpot = new THREE.PointLight('#ffbd62', 7.5, 22, 1.35);
  lampSpot.position.set(-3.7, 7.2, 2.5);
  scene.add(lampSpot);

  const shelterLight = new THREE.PointLight('#ffe0a8', 4.2, 14, 1.4);
  shelterLight.position.set(0, 4.7, -1.2);
  scene.add(shelterLight);

  const texLoader = new THREE.TextureLoader();
  const loadPBR = (name, rx = 1, ry = 1) => {
    const t = texLoader.load(`/suite-tex/${name}`);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    return t;
  };
  const furTex = texLoader.load('/projects/the-empty-bus-stop/assets/textures/milo_fur.png');
  furTex.colorSpace = THREE.SRGBColorSpace;
  const scarfTex = texLoader.load('/projects/the-empty-bus-stop/assets/textures/scarf_knit.png');
  scarfTex.colorSpace = THREE.SRGBColorSpace;

  // Build both rich true-3D environments + animated Route 14 bus + 650-streak rain!
  const busStop = buildBusStopSet(loadPBR, scarfTex);
  scene.add(busStop.group);

  const cityBus = buildCityBus3D();
  scene.add(cityBus.root);

  const apt = buildApartmentSet(loadPBR);
  scene.add(apt.group);

  const rainSys = buildRainSystem3D(650);
  scene.add(rainSys.mesh);

  // Load sculpted GLB cast: Gary, Chloe, Briggs, and Retired Mayor Sterling!
  const gltfLoader = new GLTFLoader();
  const loadGLB = (url) => new Promise((res, rej) => gltfLoader.load(url, res, undefined, rej));
  const [garyGLB, briggsGLB, chloeGLB, sterlingGLB] = await Promise.all([
    loadGLB('/assets/characters/gary_v3.glb'),
    loadGLB('/assets/characters/briggs_v3.glb'),
    loadGLB('/assets/characters/chloe_v3.glb'),
    loadGLB('/assets/characters/sterling_raincoat.glb'),
  ]);

  const gary = new SmoothRigChar(garyGLB.scene, 'Gary_v3', '#f5d0b5', 'gary');
  const briggs = new SmoothRigChar(briggsGLB.scene, 'Briggs_v3', '#ecc2a4', 'briggs');
  const chloe = new SmoothRigChar(chloeGLB.scene, 'Chloe_v3', '#f6d2bc', 'chloe');
  const sterling = new SmoothRigChar(sterlingGLB.scene, 'Sterling_v3', '#efd0b8', 'arthur');

  // Wardrobe refinement for emotional rainy drama (zero comedic lemonade cups or glowing scanners!)
  sterling.hideNodes(['Sterling_v3_Lemonade', 'Cup_Body', 'Cup_Straw', 'Sterling_Goggles', 'Gog_Frame', 'Gog_LensL', 'Gog_LensR']);
  sterling.tintNodes(
    ['Sterling_v3_TorsoMesh', 'Sterling_v3_Sleeve_L', 'Sterling_v3_Sleeve_R', 'Sterling_HoodRest', 'Sterling_Flap'],
    '#2c3648', 0.84
  );
  chloe.hideNodes(['Chloe_v3_Tablet', 'Tab_Body', 'Tab_Glow']);
  briggs.hideNodes(['Briggs_v3_Shears', 'Shears_BladeL', 'Shears_BladeR', 'Shears_GripL', 'Shears_GripR']);

  // Attach Sterling's signature wearable 3D Red Knit Scarf (comes off when wrapped around Milo!)
  const sterlingScarf = buildNeckScarf3D(scarfTex);
  if (sterling.torso) {
    sterlingScarf.position.set(0, 1.38, 0.04);
    sterling.torso.add(sterlingScarf);
  }

  // Attach rain umbrellas to Gary, Briggs, and Chloe!
  const garyUmb = buildUmbrella3D('#223a5e');
  const briggsUmb = buildUmbrella3D('#5a2d88');
  const chloeUmb = buildUmbrella3D('#26828e');
  const mountUmbrella = (charRig, umb) => {
    if (charRig.armR) {
      umb.scale.setScalar(1.32); // Compensate 0.56x character scale so umbrella canopy generously shelters head!
      umb.position.set(0.08, -0.45, 0.52);
      umb.rotation.set(deg(74), 0, deg(-6));
      charRig.armR.add(umb);
    }
  };
  mountUmbrella(gary, garyUmb);
  mountUmbrella(briggs, briggsUmb);
  mountUmbrella(chloe, chloeUmb);

  scene.add(gary.root, briggs.root, chloe.root, sterling.root);

  // Build Milo (Articulated 3D Ginger Tabby Cat!)
  const milo = new CatRig3D(texLoader, '/projects/the-empty-bus-stop/assets/textures', furTex, scarfTex);
  milo.preloadFaces(['happy', 'blink', 'eating', 'worried', 'teary', 'peaceful']);
  scene.add(milo.root);

  // Helper to get active segment & normalized progress p in [0..1]
  // Holds cleanly at p=1.0 across inter-beat trailing pauses so zero frame flashes occur!
  function getSeg(t) {
    for (let i = 0; i < voData.segments.length; i++) {
      const s = voData.segments[i];
      const nextStart = i + 1 < voData.segments.length ? voData.segments[i + 1].start : DUR + 1;
      if (t >= s.start && t < nextStart) {
        return { seg: s, p: clamp((t - s.start) / Math.max(0.01, s.end - s.start)) };
      }
    }
    const last = voData.segments[voData.segments.length - 1];
    return { seg: last, p: 1 };
  }

  // Pre-compute key timeline landmarks for smooth cross-beat spline transitions
  const T = {
    b01s: segById.b01.start, b01e: segById.b01.end,
    b02s: segById.b02.start, b02e: segById.b02.end,
    b03s: segById.b03.start, b03e: segById.b03.end,
    b04s: segById.b04.start, b04e: segById.b04.end,
    b05s: segById.b05.start, b05e: segById.b05.end,
    p1s: segById.pause1.start, p1e: segById.pause1.end,
    b06s: segById.b06.start, b06e: segById.b06.end,
    b07s: segById.b07.start, b07e: segById.b07.end,
    b08s: segById.b08.start, b08e: segById.b08.end,
    p2s: segById.pause2.start, p2e: segById.pause2.end,
    b09s: segById.b09.start, b09e: segById.b09.end,
    b10s: segById.b10.start, b10e: segById.b10.end,
    p3s: segById.pause3.start, p3e: segById.pause3.end,
  };

  function draw2DCinematicOverlay(t, seg, dissolveAmt, isWarmFlashback, bokehAmt) {
    // 1. Subtle filmic edge vignette
    const vg = ctx.createRadialGradient(W * 0.5, H * 0.46, W * 0.32, W * 0.5, H * 0.5, H * 0.68);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, isWarmFlashback ? 'rgba(22,12,4,0.34)' : 'rgba(5,10,20,0.44)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    // 2. Soft golden rain/dust bokeh orbs during emotional holds (pause1 & pause3)
    if (bokehAmt > 0.01) {
      ctx.save();
      for (let i = 0; i < 18; i++) {
        const bx = hash01(i * 7 + 3) * W;
        const by = ((hash01(i * 11 + 5) * H - t * (18 + hash01(i * 13) * 26)) % H + H) % H;
        const br = 12 + hash01(i * 17 + 1) * 34;
        const al = bokehAmt * (0.08 + hash01(i * 19) * 0.14);
        const bg = ctx.createRadialGradient(bx, by, 1, bx, by, br);
        bg.addColorStop(0, `rgba(255,222,148,${al})`);
        bg.addColorStop(1, 'rgba(255,200,110,0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Container-less Oversized Karaoke Captions (STRICTLY HIDDEN on pause1, pause2, pause3!)
    if (seg.tag !== 'silence') {
      const activeChunk = chunks.find((ch) => t >= ch[0].start - 0.05 && t <= ch[ch.length - 1].end + 0.18);
      if (activeChunk) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        const baseFs = 64;
        ctx.font = `900 ${baseFs}px "Lilita One", "Arial Black", sans-serif`;
        const gap = 18;
        const widths = activeChunk.map((w) => ctx.measureText(w.text).width);
        const totalW = widths.reduce((a, b) => a + b, 0) + gap * (activeChunk.length - 1);
        const scaleFit = totalW > W - 170 ? (W - 170) / totalW : 1.0;

        let curX = W / 2 - (totalW * scaleFit) / 2;
        const baseY = 1485;
        for (let i = 0; i < activeChunk.length; i++) {
          const w = activeChunk[i];
          const isActive = t >= w.start - 0.03 && t <= w.end + 0.06;
          const ww = widths[i] * scaleFit;
          const cx = curX + ww / 2;
          const pop = isActive ? 1.09 : 1.0;
          const fs = Math.round(baseFs * scaleFit * pop);
          const wy = baseY - (isActive ? 5 : 0);

          ctx.font = `900 ${fs}px "Lilita One", "Arial Black", sans-serif`;
          // Solid drop shadow
          ctx.fillStyle = 'rgba(0,0,0,0.82)';
          ctx.fillText(w.text, cx + 4, wy + 7);
          // Crisp thick outline
          ctx.lineWidth = Math.max(8, Math.round(fs * 0.16));
          ctx.strokeStyle = '#0a0e18';
          ctx.strokeText(w.text, cx, wy);
          // Active word color: warm amber gold (gentle crimson-gold on Ward 4 reveal)
          ctx.fillStyle = isActive ? (seg.tag === 'reveal' ? '#ffd06b' : '#ffe252') : '#ffffff';
          ctx.fillText(w.text, cx, wy);
          curX += ww + gap * scaleFit;
        }
        ctx.restore();
      }
    }

    // 4. Smooth cinematic fade-in, fade-out & cross-dissolve veil between Present & Flashback
    const edgeFade = clamp(1 - t / 0.45) + clamp((t - (DUR - 0.65)) / 0.65);
    const veil = clamp(Math.max(dissolveAmt, edgeFade));
    if (veil > 0.005) {
      ctx.fillStyle = isWarmFlashback
        ? `rgba(26, 16, 8, ${veil * 0.92})`
        : `rgba(7, 13, 24, ${veil * 0.94})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function updateWorld(t) {
    const { seg, p } = getSeg(t);
    const id = seg.id;

    // Smooth cross-dissolve pulses at scene transitions (b02->b03, b05/p1->b06, b06->b07)
    const d1 = dissolvePulse(t, T.b03s, 0.34);
    const d2 = dissolvePulse(t, T.b06s, 0.30);
    const d3 = dissolvePulse(t, T.b07s, 0.34);
    const dissolveAmt = Math.max(d1, d2, d3);

    const inApartment = t >= T.b03s && t < T.b06s;
    const isFlashback = t >= T.b03s && t < T.b07s;

    // Reset cast visibility defaults
    gary.root.visible = false;
    briggs.root.visible = false;
    chloe.root.visible = false;
    sterling.root.visible = false;
    garyUmb.visible = true;
    briggsUmb.visible = true;
    chloeUmb.visible = true;
    sterlingScarf.visible = true;

    busStop.benchScarf.visible = true;
    busStop.snackGrp.visible = true;
    cityBus.root.visible = false;
    apt.clinicSlip.visible = true;

    // Update animated environmental props
    busStop.updateRipples(t);
    apt.updateHeater(t);
    rainSys.update(t, inApartment ? 0.0 : (id === 'pause2' ? 0.14 : 0.36), 0);

    // Default lighting mood (Present-Day Rainy Night vs Warm Flashback)
    if (inApartment) {
      scene.background.set('#221612');
      scene.fog.color.set('#221612');
      scene.fog.density = 0.014;
      hemi.color.set('#ffdeb0'); hemi.groundColor.set('#3d2518'); hemi.intensity = 0.72;
      keyLight.color.set('#ffd294'); keyLight.intensity = 1.35; keyLight.position.set(76, 12, 8);
      rimLight.color.set('#6da2e8'); rimLight.intensity = 0.85; rimLight.position.set(76, 8, -10);
      lampSpot.intensity = 0.0;
      shelterLight.intensity = 0.0;
    } else if (id === 'b06') {
      // Flashback bus departure: moody warm-amber night
      scene.background.set('#14192b');
      scene.fog.color.set('#14192b');
      scene.fog.density = 0.019;
      hemi.color.set('#8caee0'); hemi.groundColor.set('#221c18'); hemi.intensity = 0.68;
      keyLight.color.set('#ffcf84'); keyLight.intensity = 1.35; keyLight.position.set(-8, 16, 12);
      rimLight.color.set('#ffbe6b'); rimLight.intensity = 1.05; rimLight.position.set(10, 12, -12);
      lampSpot.intensity = 8.0;
      shelterLight.intensity = 4.6;
    } else {
      // Present-Day Rainy Midnight Bus Stop
      const revealWarmth = t >= T.b10s ? ease('easeInOutSine', clamp((t - T.b10s) / 4.0)) : 0;
      scene.background.set('#0b1526');
      scene.fog.color.set('#0b1526');
      scene.fog.density = 0.021;
      hemi.color.set('#689ce6'); hemi.groundColor.set('#121a2b'); hemi.intensity = 0.64;
      keyLight.color.set('#ffd394'); keyLight.intensity = 1.18 + revealWarmth * 0.25; keyLight.position.set(-8, 18, 12);
      rimLight.color.set('#74b4ff'); rimLight.intensity = 1.18; rimLight.position.set(12, 14, -14);
      lampSpot.intensity = 7.4 + revealWarmth * 2.2;
      shelterLight.intensity = 4.2 + revealWarmth * 0.8;
    }

    const miloBlink = isBlinking(t, 4.1, 0.14, 0.9);
    const artBlink = isBlinking(t, 3.7, 0.13, 0.4);
    const garyBlink = isBlinking(t, 4.4, 0.13, 1.3);

    let camPos = [0, 4.2, 11.5];
    let camLook = [0, 2.2, -1.0];
    let camFov = 38;
    let bokehAmt = 0.0;

    // =========================================================================
    // SMOOTH CONTINUOUS BEAT-BY-BEAT CHOREOGRAPHY (30 FPS splines + 3 pauses!)
    // =========================================================================
    if (id === 'b01') {
      // Opening smooth spline dolly framing Milo + folded red scarf + ROUTE 14 sign + laughing Briggs together!
      milo.pose(t, {
        x: 0.72, y: 1.32, z: -1.60, yaw: deg(8), scale: 0.86,
        sitAmt: 1.0, earDroop: 0.35, headPitch: deg(-4), headYaw: deg(-8), tailMood: 0.25, tailLift: 0.2,
      });
      milo.setFace(miloBlink ? 'blink' : 'worried');

      briggs.root.visible = true;
      const bx = lerp(-2.2, 2.5, ease('easeInOutSine', p));
      const sw = Math.sin(t * 5.2) * 0.38;
      briggs.pose(t, {
        x: bx, y: 0.28, z: 0.95, yaw: deg(32 - p * 34),
        headY: deg(24), aLx: -sw * 0.55 - 0.15, aRx: -1.28, lLx: sw, lRx: -sw, seed: 2,
      });
      briggs.setFace('laugh');

      camPos = evalVec3([
        [T.b01s, -1.8, 2.75, 9.2],
        [T.b01s + (T.b01e - T.b01s) * 0.55, -0.2, 2.70, 8.2],
        [T.b01e, 0.45, 2.55, 7.6],
      ], t, true);
      camLook = evalVec3([
        [T.b01s, -0.2, 1.95, -0.8],
        [T.b01e, 0.35, 1.90, -1.1],
      ], t);
      camFov = lerp(43, 40, ease('easeInOutSine', p));

    } else if (id === 'b02') {
      // Chloe stops clearly to the RIGHT of bench looking at untouched snacks & dry scarf; Gary enters calmly on LEFT!
      milo.pose(t, {
        x: 0.55, y: 1.32, z: -1.60, yaw: deg(-10), scale: 0.86,
        sitAmt: 1.0, earDroop: 0.42, headPitch: deg(-4), tailMood: 0.2, tailLift: 0.18,
      });
      milo.setFace(miloBlink ? 'blink' : 'worried');

      chloe.root.visible = true;
      const cx = lerp(3.8, 2.45, ease('easeOutCubic', clamp(p * 1.4)));
      const walkA = clamp(1 - p * 1.4);
      const sw = Math.sin(t * 5.0) * 0.35 * walkA;
      chloe.pose(t, {
        x: cx, y: 0.28, z: -0.25, yaw: deg(-48),
        headX: deg(18), headY: deg(10), aLx: -0.22, aRx: -1.28, lLx: sw, lRx: -sw, seed: 3,
      });
      chloe.setFace('confused');

      gary.root.visible = true;
      const gx = lerp(-4.2, -2.1, ease('easeOutCubic', p));
      const gsw = Math.sin(t * 4.5) * 0.28 * (1 - p * 0.7);
      gary.pose(t, {
        x: gx, y: 0.28, z: 0.15, yaw: deg(42),
        headX: deg(8), aLx: -0.15, aRx: -1.26, lLx: gsw, lRx: -gsw, seed: 1,
      });
      gary.setFace(garyBlink ? 'blink' : 'neutral');

      camPos = evalVec3([
        [T.b02s, 0.6, 2.55, 6.8],
        [T.b02e, 0.15, 2.55, 7.6],
      ], t);
      camLook = [0.25, 1.80, -0.95];
      camFov = 40;

    } else if (id === 'b03') {
      // FLASHBACK 1: Retired Mayor Sterling kneeling cleanly on open entryway floor beside tiny shivering Milo!
      sterling.root.visible = true;
      const kn = ease('easeOutQuart', clamp(p * 1.4));
      sterling.pose(t, {
        x: 85.1, y: 0.0, z: -2.4, yaw: deg(-48),
        kneel: kn, headX: deg(16), aLx: -0.68 * kn, aRx: -0.68 * kn, seed: 4,
      });
      sterling.setFace(artBlink ? 'blink' : 'warm');

      milo.pose(t, {
        x: 83.7, y: 0.0, z: -1.9, yaw: deg(56), scale: 0.72,
        sitAmt: 0.65, earDroop: lerp(0.75, 0.15, ease('easeInOutSine', p)),
        headPitch: deg(-14), tailMood: lerp(0.15, 0.65, p), tailLift: lerp(0.1, 0.5, p),
        shiver: Math.max(0, 1 - p * 1.4),
      });
      milo.setFace(p < 0.55 ? 'worried' : (miloBlink ? 'blink' : 'happy'));

      camPos = evalVec3([
        [T.b03s, 83.2, 2.8, 3.6],
        [T.b03e, 83.8, 2.2, 2.5],
      ], t);
      camLook = [84.4, 1.35, -2.1];
      camFov = 38;

    } else if (id === 'b04') {
      // FLASHBACK 2: Wide smooth glide from glowing space heater + eating Milo -> smiling Sterling behind table + tuna tin, dry bread & WARD 4 slip!
      sterling.root.visible = true;
      sterling.pose(t, {
        x: 80.55, y: 0.0, z: -3.75, yaw: deg(-4),
        lean: deg(6), headX: deg(10), headY: deg(lerp(-14, 6, ease('easeInOutSine', p))),
        aLx: -0.52, aRx: -0.62, seed: 4,
      });
      sterling.setFace(p > 0.55 ? 'closed_smile' : (artBlink ? 'blink' : 'warm'));

      milo.pose(t, {
        x: 76.9, y: 0.08, z: -1.75, yaw: deg(70), scale: 0.80,
        sitAmt: 0.35, earDroop: 0.05,
        headPitch: deg(24 + Math.sin(t * 7.5) * 8), tailMood: 0.85, tailLift: 0.72,
      });
      milo.setFace('eating');

      camPos = evalVec3([
        [T.b04s, 77.2, 2.35, 4.4],
        [T.b04s + (T.b04e - T.b04s) * 0.42, 79.4, 2.75, 4.7],
        [T.b04e, 80.7, 2.85, 3.6],
      ], t, true);
      camLook = evalVec3([
        [T.b04s, 77.0, 1.15, -2.2],
        [T.b04s + (T.b04e - T.b04s) * 0.42, 79.6, 1.65, -2.5],
        [T.b04e, 80.6, 1.95, -2.6],
      ], t, true);
      camFov = lerp(42, 38, ease('easeInOutSine', p));

    } else if (id === 'b05') {
      // FLASHBACK 3: Sterling's chest tightens, pockets clinic slip, kneels cleanly by open entryway door & wraps red scarf around Milo!
      sterling.root.visible = true;
      apt.clinicSlip.visible = p < 0.35;
      const wrapped = p >= 0.62;
      sterlingScarf.visible = !wrapped;

      const kn = ease('easeInOutCubic', clamp((p - 0.32) / 0.42));
      const chestHold = p < 0.35 ? ease('easeInOutSine', clamp(p / 0.3)) : (1 - kn);
      sterling.pose(t, {
        x: 85.1, y: 0.0, z: -2.6, yaw: deg(-45),
        kneel: kn, lean: deg(8 * chestHold),
        headX: deg(14),
        aLx: lerp(-0.22, -0.78, kn),
        aRx: lerp(-1.05 * chestHold, -0.78, kn),
        aRz: deg(20 * chestHold), seed: 4,
      });
      sterling.setFace(p < 0.45 ? 'tired' : 'gentle_sad');

      milo.pose(t, {
        x: 83.85, y: 0.0, z: -2.0, yaw: deg(56), scale: 0.84,
        sitAmt: 1.0, earDroop: lerp(0.2, 0.52, p),
        headPitch: deg(-14), tailMood: 0.25, tailLift: 0.25,
        neckScarf: wrapped,
      });
      milo.setFace(miloBlink ? 'blink' : 'worried');

      camPos = evalVec3([
        [T.b05s, 83.2, 2.7, 2.9],
        [T.b05e, 83.4, 2.05, 1.85],
      ], t);
      camLook = evalVec3([
        [T.b05s, 84.5, 1.75, -2.4],
        [T.b05e, 84.3, 1.25, -2.2],
      ], t);
      camFov = lerp(38, 35, ease('easeInOutSine', p));

    } else if (id === 'pause1') {
      // PAUSE 1 (0.75s): Unobstructed doorway close-up — Sterling's hand rests gently near Milo wrapped in warm red wool!
      bokehAmt = 0.55;
      sterling.root.visible = true;
      sterlingScarf.visible = false;
      apt.clinicSlip.visible = false;

      sterling.pose(t, {
        x: 85.05, y: 0.0, z: -2.55, yaw: deg(-48),
        kneel: 1.0, headX: deg(18), aLx: -0.62, aRx: -0.82 + Math.sin(t * 2.2) * 0.03, seed: 4,
      });
      sterling.setFace('gentle_sad');

      milo.pose(t, {
        x: 83.85, y: 0.0, z: -2.0, yaw: deg(48), scale: 0.84,
        sitAmt: 1.0, earDroop: 0.36, headPitch: deg(-8), headRoll: deg(7 * ease('easeInOutSine', p)),
        tailMood: 0.18, tailLift: 0.2, neckScarf: true,
      });
      milo.setFace('peaceful');

      camPos = evalVec3([
        [T.p1s, 83.4, 2.05, 1.85],
        [T.p1e, 83.5, 1.90, 1.35],
      ], t);
      camLook = [84.3, 1.18, -2.25];
      camFov = 34;

    } else if (id === 'b06') {
      // FLASHBACK 4: Sterling pauses at the Route 14 bus step looking back toward Milo before boarding!
      busStop.benchScarf.visible = false;
      busStop.snackGrp.visible = false;
      cityBus.root.visible = true;
      cityBus.root.position.set(-2.5, 0, 7.6);
      cityBus.setWheelSpin(-2.5);
      cityBus.setDoors(lerp(1.0, 0.0, ease('easeInCubic', clamp((p - 0.62) / 0.32))));

      sterling.root.visible = true;
      sterlingScarf.visible = false;
      const stepP = ease('easeInOutSine', clamp(p * 1.15));
      sterling.pose(t, {
        x: lerp(2.1, 2.4, stepP), y: lerp(0.28, 0.72, clamp((p - 0.45) / 0.35)), z: lerp(3.4, 5.4, stepP),
        yaw: lerp(deg(-155), deg(-175), stepP),
        headY: deg(lerp(42, 18, stepP)), aLx: -0.22, aRx: -0.28, seed: 4,
      });
      sterling.setFace('gentle_sad');
      if (p > 0.82) sterling.root.visible = false;

      milo.pose(t, {
        x: -0.8, y: 0.28, z: 0.8, yaw: deg(24), scale: 0.86,
        sitAmt: 1.0, earDroop: 0.52, headPitch: deg(-8), tailMood: 0.18, tailLift: 0.2, neckScarf: true,
      });
      milo.setFace('worried');

      camPos = evalVec3([
        [T.b06s, -2.2, 2.5, -1.0],
        [T.b06e, -1.6, 2.7, -0.2],
      ], t);
      camLook = [1.8, 2.2, 5.4];
      camFov = 42;

    } else if (id === 'b07') {
      // PRESENT RETURN (6:00 PM): Clean 3/4 street angle framing BOTH perked-up Milo (carrying red scarf) AND the arriving glowing ROUTE 14 bus front/headlights!
      cityBus.root.visible = true;
      const busX = lerp(-24.0, -3.2, ease('easeOutQuart', clamp(p * 1.06)));
      cityBus.root.position.set(busX, 0, 7.8);
      cityBus.setWheelSpin(busX);
      cityBus.setDoors(ease('easeOutCubic', clamp((p - 0.72) / 0.28)));

      const liftT = ease('easeInOutCubic', clamp((p - 0.36) / 0.30));
      const trotT = ease('easeInOutSine', clamp((p - 0.50) / 0.50));
      busStop.benchScarf.visible = liftT < 0.35;

      milo.pose(t, {
        x: lerp(0.55, 1.55, trotT), y: lerp(1.32, 0.28, ease('easeOutCubic', clamp((p - 0.48) / 0.22))),
        z: lerp(-1.55, 2.25, trotT), yaw: deg(lerp(8, -22, trotT)), scale: 0.88,
        sitAmt: 1 - clamp(trotT * 1.6),
        earDroop: lerp(0.45, 0.0, ease('easeOutBack', clamp((p - 0.12) / 0.28))),
        headPitch: deg(lerp(6, -12, trotT)),
        tailMood: 0.82, tailLift: 0.85,
        walkSpeed: trotT > 0.02 && trotT < 0.96 ? 1.0 : 0.0,
        walkPhase: t * 9.5,
        mouthScarf: liftT >= 0.35,
      });
      milo.setFace(miloBlink ? 'blink' : 'happy');

      // 3/4 down-street framing from right sidewalk looking across Milo toward the illuminated front/LED of Route 14!
      camPos = evalVec3([
        [T.b07s, 7.6, 2.9, 1.6],
        [T.b07s + (T.b07e - T.b07s) * 0.55, 6.2, 2.6, 2.2],
        [T.b07e, 4.8, 2.4, 2.8],
      ], t, true);
      camLook = evalVec3([
        [T.b07s, -1.6, 2.2, 5.2],
        [T.b07e, 0.2, 1.9, 4.4],
      ], t);
      camFov = 46;

    } else if (id === 'b08') {
      // Gary steps cleanly off Route 14 under his navy umbrella; empty doorway revealed; bus glides away into blue mist!
      cityBus.root.visible = true;
      busStop.benchScarf.visible = false;
      const departP = ease('easeInCubic', clamp((p - 0.56) / 0.44));
      const busX = lerp(-2.4, 28.0, departP);
      cityBus.root.position.set(busX, 0, 7.8);
      cityBus.setWheelSpin(busX);
      cityBus.setDoors(1.0 - ease('easeInOutCubic', clamp((p - 0.36) / 0.20)));

      gary.root.visible = true;
      const gExit = ease('easeOutCubic', clamp(p / 0.52));
      const gsw = Math.sin(t * 5.2) * 0.36 * (1 - gExit);
      gary.pose(t, {
        x: lerp(2.4, -0.4, gExit), y: 0.28, z: lerp(5.2, 2.2, gExit),
        yaw: deg(lerp(-145, 58, ease('easeInOutSine', clamp((p - 0.38) / 0.45)))),
        headX: deg(10), aLx: -0.18, aRx: -1.26, lLx: gsw, lRx: -gsw, seed: 1,
      });
      gary.setFace(garyBlink ? 'blink' : 'neutral');

      milo.pose(t, {
        x: 1.55, y: 0.28, z: 2.25, yaw: deg(lerp(12, 42, departP)), scale: 0.88,
        sitAmt: 0.75, earDroop: lerp(0.05, 0.55, departP),
        headPitch: deg(-6), tailMood: lerp(0.65, 0.12, departP), tailLift: lerp(0.75, 0.12, departP),
        mouthScarf: true,
      });
      milo.setFace(departP > 0.25 ? 'worried' : 'happy');

      camPos = evalVec3([
        [T.b08s, -0.8, 2.15, 0.2],
        [T.b08e, 0.1, 2.05, 5.4],
      ], t);
      camLook = evalVec3([
        [T.b08s, 1.8, 2.1, 6.0],
        [T.b08e, 1.55, 1.05, 2.25],
      ], t);
      camFov = lerp(42, 36, ease('easeInOutSine', p));

    } else if (id === 'pause2') {
      // PAUSE 2 (0.95s HARD SILENCE DROP): Crisp unobstructed cinema close-up of Milo's full head, drooping ears & teary eyes!
      const dropScarf = p > 0.62;
      busStop.benchScarf.visible = dropScarf;
      if (dropScarf) busStop.benchScarf.position.set(1.55, 0.28, 3.0);

      milo.pose(t, {
        x: 1.55, y: 0.28, z: 2.25, yaw: deg(8), scale: 0.88,
        sitAmt: 1.0,
        earDroop: lerp(0.50, 1.0, ease('easeOutCubic', p)),
        headPitch: deg(lerp(-4, 16, ease('easeInOutSine', p))),
        tailMood: 0.06, tailLift: 0.04,
        mouthScarf: !dropScarf,
      });
      milo.setFace('teary');

      camPos = evalVec3([
        [T.p2s, 1.25, 1.55, 5.45],
        [T.p2e, 1.42, 1.42, 4.95],
      ], t);
      camLook = [1.55, 1.05, 2.35];
      camFov = 35;

    } else if (id === 'b09') {
      // REVEAL ("Sterling never stepped off that bus again... Ward 4"):
      // Unobstructed full-cast composition! Milo center on bench; Gary kneels gently to LEFT; Chloe & humbled Briggs to RIGHT!
      busStop.benchScarf.visible = true;
      busStop.benchScarf.position.set(-0.35, 1.30, -1.62);

      milo.pose(t, {
        x: 0.55, y: 1.32, z: -1.60, yaw: deg(4), scale: 0.88,
        sitAmt: 1.0, earDroop: 0.95, headPitch: deg(12), tailMood: 0.08, tailLift: 0.06,
      });
      milo.setFace('teary');

      gary.root.visible = true;
      const gKn = ease('easeOutCubic', clamp(p * 1.3));
      gary.pose(t, {
        x: -1.75, y: 0.28, z: -0.95, yaw: deg(48),
        kneel: gKn * 0.65, headX: deg(14), aLx: -0.45 * gKn, aRx: -1.25, seed: 1,
      });
      gary.setFace('neutral');

      chloe.root.visible = true;
      chloe.pose(t, {
        x: 2.05, y: 0.28, z: -0.75, yaw: deg(-42),
        headX: deg(20), aLx: -0.55, aRx: -1.26, seed: 3,
      });
      chloe.setFace('shock');

      briggs.root.visible = true;
      briggs.pose(t, {
        x: 3.15, y: 0.28, z: -0.20, yaw: deg(-55),
        headX: deg(20), aLx: -0.15, aRx: -1.26, seed: 2,
      });
      briggs.setFace('shock');

      camPos = evalVec3([
        [T.b09s, 0.45, 2.55, 6.8],
        [T.b09e, 0.45, 2.85, 8.8],
      ], t);
      camLook = [0.55, 1.85, -1.1];
      camFov = lerp(40, 44, ease('easeInOutSine', p));

    } else if (id === 'b10') {
      // TENDER CLIMAX: Gary stands quietly to the LEFT tilting his umbrella to shelter Milo curled on Sterling's red scarf!
      bokehAmt = ease('easeInOutSine', p) * 0.65;
      busStop.benchScarf.visible = true;
      busStop.benchScarf.position.set(0.35, 1.30, -1.62);

      const curl = ease('easeInOutSine', clamp(p * 1.25));
      milo.pose(t, {
        x: 0.35, y: 1.48, z: -1.60, yaw: deg(8), scale: 0.88,
        sitAmt: 1 - curl, curlAmt: curl,
        earDroop: lerp(0.85, 0.32, curl), headPitch: deg(10),
        tailMood: 0.12, tailLift: 0.1,
      });
      milo.setFace(curl > 0.65 ? 'peaceful' : 'teary');

      gary.root.visible = true;
      gary.pose(t, {
        x: -1.35, y: 0.28, z: -1.10, yaw: deg(48),
        lean: deg(6), headX: deg(16), aLx: -0.22, aRx: -1.42, aRz: deg(-18), seed: 1,
      });
      gary.setFace(garyBlink ? 'blink' : 'neutral');

      chloe.root.visible = true;
      chloe.pose(t, {
        x: 1.95, y: 0.28, z: -0.85, yaw: deg(-46), headX: deg(20), aLx: -0.45, aRx: -1.26, seed: 3,
      });
      chloe.setFace('confused');

      briggs.root.visible = true;
      briggs.pose(t, {
        x: 2.95, y: 0.28, z: -0.25, yaw: deg(-58), headX: deg(22), aRx: -1.26, seed: 2,
      });
      briggs.setFace('shock');

      camPos = evalVec3([
        [T.b10s, 0.45, 2.85, 8.8],
        [T.b10e, 0.35, 2.75, 7.6],
      ], t);
      camLook = [0.45, 1.85, -1.2];
      camFov = 43;

    } else {
      // PAUSE 3 (2.20s LIVING STILLNESS HOLD): Captions clear. Graceful wide crane-up framing Gary, Milo, Chloe & Briggs together!
      bokehAmt = 0.85;
      busStop.benchScarf.visible = true;
      busStop.benchScarf.position.set(0.35, 1.30, -1.62);

      milo.pose(t, {
        x: 0.35, y: 1.48, z: -1.60, yaw: deg(8), scale: 0.88,
        sitAmt: 0.0, curlAmt: 1.0, earDroop: 0.28, tailMood: 0.08, tailLift: 0.08,
      });
      milo.setFace('peaceful');

      gary.root.visible = true;
      gary.pose(t, {
        x: -1.35, y: 0.28, z: -1.10, yaw: deg(48),
        lean: deg(6), headX: deg(16), aLx: -0.22, aRx: -1.42, aRz: deg(-18), seed: 1,
      });
      gary.setFace('neutral');

      chloe.root.visible = true;
      chloe.pose(t, {
        x: 1.95, y: 0.28, z: -0.85, yaw: deg(-46), headX: deg(20), aLx: -0.45, aRx: -1.26, seed: 3,
      });
      chloe.setFace('confused');

      briggs.root.visible = true;
      briggs.pose(t, {
        x: 2.95, y: 0.28, z: -0.25, yaw: deg(-58), headX: deg(22), aRx: -1.26, seed: 2,
      });
      briggs.setFace('shock');

      camPos = evalVec3([
        [T.p3s, 0.35, 2.75, 7.6],
        [T.p3e, -0.15, 4.95, 10.6],
      ], t);
      camLook = evalVec3([
        [T.p3s, 0.45, 1.85, -1.2],
        [T.p3e, 0.40, 2.05, -1.2],
      ], t);
      camFov = lerp(43, 45, ease('easeInOutSine', p));
    }

    // Apply gentle organic handheld cinema breathing sway (reduced on tight close-ups)
    const swayAmp = (id === 'pause1' || id === 'pause2') ? 0.014 : 0.032;
    const [sx, sy, sz] = microSway(t, swayAmp);
    camera.fov = camFov;
    camera.updateProjectionMatrix();
    camera.position.set(camPos[0] + sx, camPos[1] + sy, camPos[2] + sz);
    camera.lookAt(camLook[0], camLook[1], camLook[2]);

    renderer.render(scene, camera);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(glCanvas, 0, 0, W, H);
    draw2DCinematicOverlay(t, seg, dissolveAmt, isFlashback, bokehAmt);
  }

  window.SCENE_DUR = DUR;
  window.SCENE_SEGS = voData.segments;
  window.renderFrame = (t) => {
    updateWorld(clamp(t, 0, DUR - 0.001));
    return true;
  };
  window.renderFrameJpg = (t, quality = 0.90) => {
    updateWorld(clamp(t, 0, DUR - 0.001));
    return outCanvas.toDataURL('image/jpeg', quality).slice(23);
  };

  updateWorld(0.6);
  window.SCENE_READY = true;

  // Optional live browser preview player (?preview=1) for Termux phone Chrome or desktop!
  if (new URLSearchParams(window.location.search).get('preview') === '1') {
    const ui = document.getElementById('preview-ui');
    const btn = document.getElementById('play-btn');
    const scrub = document.getElementById('scrub');
    const lbl = document.getElementById('preview-time');
    ui.style.display = 'flex';
    scrub.max = DUR.toFixed(2);
    const audio = new Audio('/projects/the-empty-bus-stop/assets/audio/master-mix.wav');
    let playing = false;
    let curT = 0;

    const refresh = (ts) => {
      curT = clamp(ts, 0, DUR - 0.01);
      window.renderFrame(curT);
      scrub.value = curT.toFixed(2);
      lbl.textContent = `${curT.toFixed(2)} / ${DUR.toFixed(2)}s`;
    };
    scrub.addEventListener('input', () => {
      audio.currentTime = Number(scrub.value);
      refresh(Number(scrub.value));
    });
    btn.addEventListener('click', () => {
      playing = !playing;
      btn.textContent = playing ? 'Pause' : 'Play';
      if (playing) {
        audio.currentTime = curT;
        audio.play().catch(() => {});
        const tick = () => {
          if (!playing) return;
          refresh(audio.paused ? curT + 1 / 30 : audio.currentTime);
          if (curT >= DUR - 0.04) { playing = false; btn.textContent = 'Play'; return; }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      } else {
        audio.pause();
      }
    });
    refresh(0.6);
  }
}

init().catch((e) => {
  window.SCENE_ERROR = String(e?.stack || e);
  console.error(e);
});
