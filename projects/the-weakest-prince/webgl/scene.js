// The Weakest Summoner In Purrfect Harvest — True Physics & Cat-Attack 30 FPS Three.js Engine
// Zero telekinesis (real hand-socket grabs), grounded stride footwork, articulated 4-paw cat squad attacks,
// 14-chunk rigid-body boulder shatter, 3-frame hit-stop, camera trauma shake, and sculpted 3D hair on Chloe!

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { clamp, lerp, deg, ease, evalVec3, isBlinking, dissolvePulse } from './anim_engine.js';
import {
  solveBallisticVelocity, evalBallisticBounce, evalHitStop, evalCameraShake,
  createGroundedRig, upgradeChloeHair3D, createCatFighterRig, createPhysicsVFX,
} from './physics_anim.js';
import {
  buildTitanBell3D, buildTinySummonBell3D, buildGuardianMace3D,
  buildRoyalPlazaSet, buildBambooOrchardSet, buildImpactRing3D,
} from './props_3d.js';

const W = 1080, H = 1920;
const params = new URLSearchParams(window.location.search);
const GL_SCALE = clamp(Number(params.get('glscale') || '1'), 0.5, 1.0);
const FAST_SHADOW = params.get('fastshadow') === '1';
const GL_W = Math.round(W * GL_SCALE), GL_H = Math.round(H * GL_SCALE);

const outCanvas = document.getElementById('out');
outCanvas.width = W; outCanvas.height = H;
const ctx = outCanvas.getContext('2d');

const glCanvas = document.createElement('canvas');
glCanvas.width = GL_W; glCanvas.height = GL_H;

const faceImgCache = new Map();
function loadImg(url) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => res(img);
    img.onerror = () => rej(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

async function preloadFaces() {
  const list = [
    'gary_face_neutral', 'gary_face_blink', 'gary_face_shock', 'gary_face_smirk', 'gary_face_star',
    'briggs_face_smug', 'briggs_face_laugh', 'briggs_face_shock', 'briggs_face_dizzy',
    'chloe_face_smug', 'chloe_face_laugh', 'chloe_face_shock', 'chloe_face_confused',
    'sterling_face_grin', 'sterling_face_smug',
    'mayor_face_smug', 'mayor_face_shock',
  ];
  await Promise.all(list.map(async (k) => faceImgCache.set(k, await loadImg(`/assets/characters/textures/${k}.png`))));
}

function buildCaptionChunks(words, maxW = 3, maxCh = 19) {
  const chunks = [];
  let cur = [];
  for (const w of words) {
    const cand = [...cur, w];
    const chars = cand.map((x) => x.text).join(' ').length;
    if (cur.length && (cand.length > maxW || chars > maxCh || (w.start - cur[cur.length - 1].end) > 0.34)) {
      chunks.push(cur); cur = [w];
    } else cur.push(w);
  }
  if (cur.length) chunks.push(cur);
  return chunks;
}

// Reusable temp vectors for exact zero-telekinesis hand/crown socket transforms!
const _vPos = new THREE.Vector3();
const _qRot = new THREE.Quaternion();
const _vOff = new THREE.Vector3();
const _qOff = new THREE.Quaternion();
const _eOff = new THREE.Euler();

function lockToSocket(obj, socket, localOffset = [0, 0, 0], localRot = [0, 0, 0]) {
  socket.updateWorldMatrix(true, false);
  socket.getWorldPosition(_vPos);
  socket.getWorldQuaternion(_qRot);
  _vOff.set(localOffset[0], localOffset[1], localOffset[2]).applyQuaternion(_qRot);
  obj.position.copy(_vPos).add(_vOff);
  _eOff.set(localRot[0], localRot[1], localRot[2]);
  _qOff.setFromEuler(_eOff);
  obj.quaternion.copy(_qRot).multiply(_qOff);
}

async function init() {
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  await preloadFaces();

  const voData = await (await fetch('/projects/the-weakest-prince/assets/audio/vo-words.json')).json();
  const DUR = Number(voData.duration);
  const segById = Object.fromEntries(voData.segments.map((s) => [s.id, s]));
  const chunks = buildCaptionChunks(voData.words || []);

  const T = {};
  for (const s of voData.segments) { T[s.id + 's'] = s.start; T[s.id + 'e'] = s.end; }

  // Key physical impact timestamps (used for 3-frame hit-stop & camera trauma shake!)
  const p01BellSlamT = lerp(T.p01s, T.p01e, 0.65);
  const p04BellLandT = lerp(T.p04s, T.p04e, 0.66);
  const p05BoulderHitT = lerp(T.p05s, T.p05e, 0.72);
  const p07MaceSlamT = lerp(T.p07s, T.p07e, 0.22);
  const p07LatchHitT = lerp(T.p07s, T.p07e, 0.66);
  const p07GiantFallT = lerp(T.p07s, T.p07e, 0.86);
  const p08CrownSwatT = lerp(T.p08s, T.p08e, 0.64);

  const HIT_STOPS = [
    { id: 'boulder', t: p05BoulderHitT, dur: 0.10 },
    { id: 'latch', t: p07LatchHitT, dur: 0.11 },
    { id: 'crown', t: p08CrownSwatT, dur: 0.08 },
  ];

  const SHOCKS = [
    { t: p01BellSlamT, amp: 0.36, decay: 0.45 },
    { t: lerp(T.p02s, T.p02e, 0.68), amp: 0.16, decay: 0.28 },
    { t: lerp(T.p02s, T.p02e, 0.84), amp: 0.18, decay: 0.28 },
    { t: p04BellLandT, amp: 0.22, decay: 0.35 },
    { t: p05BoulderHitT, amp: 0.44, decay: 0.50 },
    { t: lerp(T.p06s, T.p06e, 0.32), amp: 0.16, decay: 0.26 },
    { t: lerp(T.p06s, T.p06e, 0.64), amp: 0.20, decay: 0.28 },
    { t: p07MaceSlamT, amp: 0.46, decay: 0.48 },
    { t: p07LatchHitT, amp: 0.42, decay: 0.46 },
    { t: p07GiantFallT, amp: 0.34, decay: 0.42 },
    { t: p08CrownSwatT, amp: 0.24, decay: 0.32 },
  ];

  function getSeg(t) {
    for (let i = 0; i < voData.segments.length; i++) {
      const s = voData.segments[i];
      const nextStart = i + 1 < voData.segments.length ? voData.segments[i + 1].start : DUR + 1;
      if (t >= s.start && t < nextStart) {
        return { seg: s, p: clamp((t - s.start) / Math.max(0.05, s.end - s.start)) };
      }
    }
    const last = voData.segments[voData.segments.length - 1];
    return { seg: last, p: 1 };
  }

  // Three.js Renderer
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(GL_W, GL_H, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = FAST_SHADOW ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#19223a');
  scene.fog = new THREE.FogExp2('#1b2640', 0.015);
  const camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 260);

  // 3-Point Cinema Lighting
  const hemi = new THREE.HemisphereLight('#a8c8ff', '#28243a', 0.85);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight('#ffdfa8', 1.65);
  keyLight.position.set(10, 20, 14);
  keyLight.castShadow = true;
  const sm = FAST_SHADOW ? 512 : 1024;
  keyLight.shadow.mapSize.set(sm, sm);
  keyLight.shadow.camera.left = -18; keyLight.shadow.camera.right = 18;
  keyLight.shadow.camera.top = 18; keyLight.shadow.camera.bottom = -18;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#62f5ff', 1.45);
  rimLight.position.set(-12, 14, -14);
  scene.add(rimLight);

  const accentLight = new THREE.PointLight('#ffe066', 4.0, 22, 1.4);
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

  // Arenas
  const plaza = buildRoyalPlazaSet(loadPBR);
  scene.add(plaza.group);
  const orchard = buildBambooOrchardSet(loadPBR);
  scene.add(orchard.group);

  // Physics VFX & Hero Props
  const vfx = createPhysicsVFX(scene);
  const titanBell = buildTitanBell3D(0.64);
  scene.add(titanBell);
  const tomBell = buildTitanBell3D(0.46);
  scene.add(tomBell);
  const tinyBell = buildTinySummonBell3D(0.85);
  scene.add(tinyBell.root);
  const guardianMace = buildGuardianMace3D(0.76);
  scene.add(guardianMace);
  const impactRing = buildImpactRing3D('#5ef5ff');
  scene.add(impactRing);
  const impactRing2 = buildImpactRing3D('#ffe45c');
  scene.add(impactRing2);

  // Load Sculpted Main Cast + 3 Articulated Cat Fighters!
  const gltfLoader = new GLTFLoader();
  const loadGLB = (url) => new Promise((res, rej) => gltfLoader.load(url, res, undefined, rej));
  const [garyGLB, briggsGLB, chloeGLB, tomGLB, knightGLB, cosmicCatGLB, galaCatGLB, crownGLB] = await Promise.all([
    loadGLB('/assets/characters/gary_v3.glb'),
    loadGLB('/assets/characters/briggs_v3.glb'),
    loadGLB('/assets/characters/chloe_v3.glb'),
    loadGLB('/assets/characters/baker_tom_v3.glb'),
    loadGLB('/assets/characters/sir_yellow_man_v3.glb'),
    loadGLB('/assets/characters/cosmic_cat_v3.glb'),
    loadGLB('/assets/characters/gala_cat_v3.glb'),
    loadGLB('/assets/characters/emperor_crown_v3.glb'),
  ]);

  const gary = createGroundedRig(SkeletonUtils.clone(garyGLB.scene), {
    neutral: faceImgCache.get('gary_face_neutral'), blink: faceImgCache.get('gary_face_blink'),
    shock: faceImgCache.get('gary_face_shock'), smirk: faceImgCache.get('gary_face_smirk'),
    star: faceImgCache.get('gary_face_star'),
  }, 0.56);
  scene.add(gary.root);

  // Continuity from The Empty Bus Stop: Retired Mayor Sterling's crimson red scarf tied on Gary's left wrist!
  if (gary.armL) {
    const scarfKnot = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.10, 8, 14),
      new THREE.MeshStandardMaterial({ color: '#d82234', roughness: 0.85 })
    );
    scarfKnot.position.set(0, -1.22, 0);
    scarfKnot.rotation.x = Math.PI / 2;
    gary.armL.add(scarfKnot);
  }

  const briggs = createGroundedRig(SkeletonUtils.clone(briggsGLB.scene), {
    smug: faceImgCache.get('briggs_face_smug'), laugh: faceImgCache.get('briggs_face_laugh'),
    shock: faceImgCache.get('briggs_face_shock'), dizzy: faceImgCache.get('briggs_face_dizzy'),
  }, 0.56, { hideShears: true });
  scene.add(briggs.root);

  const chloe = createGroundedRig(SkeletonUtils.clone(chloeGLB.scene), {
    smug: faceImgCache.get('chloe_face_smug'), laugh: faceImgCache.get('chloe_face_laugh'),
    shock: faceImgCache.get('chloe_face_shock'), confused: faceImgCache.get('chloe_face_confused'),
  }, 0.55);
  // BRAND-NEW SCULPTED 3D HAIR FOR CHLOE (swept 3D bangs, cheek locks, volumetric crown + swinging twin-tails!)
  const chloeHair = upgradeChloeHair3D(chloe);
  scene.add(chloe.root);

  const tom = createGroundedRig(SkeletonUtils.clone(tomGLB.scene), {
    grin: faceImgCache.get('sterling_face_grin'), smug: faceImgCache.get('sterling_face_smug'),
  }, 0.57);
  scene.add(tom.root);

  const guardian = createGroundedRig(SkeletonUtils.clone(knightGLB.scene), {
    smug: faceImgCache.get('mayor_face_smug'), shock: faceImgCache.get('mayor_face_shock'),
  }, 0.84, { skinColor: '#f5cb52' });
  scene.add(guardian.root);

  // Glowing Cyan Weak-Spot Armor Latch on Giant Guardian's Chest!
  const weakSpotLatch = new THREE.Group();
  weakSpotLatch.add(
    new THREE.Mesh(new THREE.RingGeometry(0.28, 0.50, 24), new THREE.MeshBasicMaterial({ color: '#5ef5ff', side: THREE.DoubleSide })),
    new THREE.Mesh(new THREE.CircleGeometry(0.16, 18), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }))
  );
  if (guardian.torso) {
    weakSpotLatch.position.set(0, 0.55, 0.88);
    guardian.torso.add(weakSpotLatch);
  }

  // 3 Articulated 4-Paw Cat Summons (Shadow Cat + Golden Tabby Striker + Midnight Tuxedo Dasher!)
  const shadowCat = createCatFighterRig(SkeletonUtils.clone(cosmicCatGLB.scene), 'shadow', 0.72);
  scene.add(shadowCat.root);
  const tabbyCat = createCatFighterRig(SkeletonUtils.clone(galaCatGLB.scene), 'tabby', 0.66);
  scene.add(tabbyCat.root);
  const tuxedoCat = createCatFighterRig(SkeletonUtils.clone(galaCatGLB.scene), 'tuxedo', 0.66);
  scene.add(tuxedoCat.root);

  // Sterling's Golden Mayor Crown
  const crown = SkeletonUtils.clone(crownGLB.scene);
  crown.scale.setScalar(0.54);
  crown.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  scene.add(crown);

  // 2D Cinema Overlays & Container-less Bold Karaoke Captions
  function draw2DOverlays(t, seg, dissolveAmt, flashAmt, speedLines) {
    const vg = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.26, W / 2, H * 0.5, H * 0.76);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(5,9,18,0.44)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    if (speedLines > 0.02) {
      ctx.save();
      ctx.strokeStyle = `rgba(110, 245, 255, ${speedLines * 0.45})`;
      ctx.lineWidth = 4;
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2 + Math.sin(t * 20 + i) * 0.03;
        const r0 = 330 + (i % 3) * 80, r1 = 1160;
        ctx.beginPath();
        ctx.moveTo(W / 2 + Math.cos(a) * r0, H * 0.44 + Math.sin(a) * r0);
        ctx.lineTo(W / 2 + Math.cos(a) * r1, H * 0.44 + Math.sin(a) * r1);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (flashAmt > 0.01) {
      ctx.fillStyle = `rgba(225, 252, 255, ${flashAmt * 0.62})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Container-less Oversized Karaoke Captions (STRICTLY BLANK on drop & end_hold!)
    if (seg.tag !== 'silence') {
      const activeChunk = chunks.find((ch) => t >= ch[0].start - 0.04 && t <= ch[ch.length - 1].end + 0.14);
      if (activeChunk) {
        ctx.save();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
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

    const edgeFade = clamp(1 - t / 0.25) + clamp((t - (DUR - 0.45)) / 0.45);
    const veil = clamp(Math.max(dissolveAmt, edgeFade));
    if (veil > 0.005) {
      ctx.fillStyle = `rgba(8, 12, 22, ${veil * 0.92})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function updateWorld(rawT, overrideCam = null) {
    // 3-Frame Hit-Stop time warp for crisp kinetic impact beats!
    const hs = evalHitStop(rawT, HIT_STOPS);
    const t = hs.simT;
    const { seg, p } = getSeg(t);
    const id = seg.id;

    const dissolveAmt = Math.max(dissolvePulse(rawT, T.p03s, 0.26), dissolvePulse(rawT, T.drops, 0.24));
    const inOrchard = rawT >= T.p03s && rawT < T.drops;

    // Reset per-frame visibility & physics pools
    vfx.resetFrame();
    gary.root.visible = true;
    briggs.root.visible = false;
    chloe.root.visible = false;
    tom.root.visible = false;
    guardian.root.visible = false;
    shadowCat.root.visible = true;
    tabbyCat.root.visible = false;
    tuxedoCat.root.visible = false;
    crown.visible = false;
    titanBell.visible = false;
    tomBell.visible = false;
    tinyBell.root.visible = false;
    guardianMace.visible = false;
    weakSpotLatch.visible = false;
    impactRing.visible = false;
    impactRing2.visible = false;
    plaza.craterGrp.visible = false;

    // COMMON-SENSE STAGING: Act 1 ceremony pedestal & plaque ONLY appear in Act 1, NEVER during Act 3 boss battle!
    plaza.ceremonyProps.visible = (id === 'p01' || id === 'p02');
    orchard.rigGrp.visible = (id === 'p05' && p < 0.46);
    orchard.boulderGrp.visible = (id === 'p05' && p >= 0.44);
    orchard.updateBamboo(t);
    orchard.updateBoulderPhysics(t, id === 'p05' ? p05BoulderHitT : null);

    // Mood Lighting per Act
    if (inOrchard) {
      scene.background.set('#1f4540'); scene.fog.color.set('#224b44'); scene.fog.density = 0.014;
      hemi.color.set('#b8f0d8'); hemi.groundColor.set('#233b2e'); hemi.intensity = 0.90;
      keyLight.color.set('#ffe2a6'); keyLight.intensity = 1.65; keyLight.position.set(98, 18, 12);
      rimLight.color.set('#78ffd8'); rimLight.intensity = 1.30; rimLight.position.set(82, 12, -12);
      accentLight.position.set(90, 4.5, 0); accentLight.color.set('#78f5ff'); accentLight.intensity = 3.2;
    } else if (id === 'drop') {
      scene.background.set('#0b1122'); scene.fog.color.set('#0b1122'); scene.fog.density = 0.022;
      hemi.color.set('#5c88d6'); hemi.groundColor.set('#0f1424'); hemi.intensity = 0.58;
      keyLight.color.set('#d8e8ff'); keyLight.intensity = 1.50; keyLight.position.set(4, 14, 14);
      rimLight.color.set('#5ef5ff'); rimLight.intensity = 2.1; rimLight.position.set(-8, 10, -8);
      accentLight.position.set(0, 3.0, 7.5); accentLight.color.set('#5ef5ff'); accentLight.intensity = 5.5;
    } else if (id === 'p09' || id === 'end_hold') {
      scene.background.set('#38467a'); scene.fog.color.set('#545f94'); scene.fog.density = 0.012;
      hemi.color.set('#ffe2b0'); hemi.groundColor.set('#382b52'); hemi.intensity = 0.98;
      keyLight.color.set('#ffe094'); keyLight.intensity = 1.85; keyLight.position.set(10, 20, 14);
      rimLight.color.set('#ffcf52'); rimLight.intensity = 1.80; rimLight.position.set(-10, 16, -14);
      accentLight.position.set(0, 5.0, -3.0); accentLight.color.set('#ffe25c'); accentLight.intensity = 5.5;
    } else {
      scene.background.set('#1a233b'); scene.fog.color.set('#1e2a46'); scene.fog.density = 0.015;
      hemi.color.set('#96b8f2'); hemi.groundColor.set('#282038'); hemi.intensity = 0.85;
      keyLight.color.set('#ffdeaa'); keyLight.intensity = 1.60; keyLight.position.set(10, 20, 14);
      rimLight.color.set('#5ef5ff'); rimLight.intensity = 1.40; rimLight.position.set(-12, 14, -14);
      accentLight.position.set(0, 4.5, -2.5); accentLight.color.set('#ffcf5c'); accentLight.intensity = 4.2;
    }

    const gBlink = isBlinking(t, 4.0, 0.12, 0.5);
    let camPos = [0, 3.2, 9.0];
    let camLook = [0, 2.0, -1.5];
    let camFov = 45;
    let flashAmt = hs.freeze * 0.55;
    let speedLines = 0.0;

    // =========================================================================
    // ACT 1 — THE BETRAYAL (Real Gripping, Heavy Gravity Drop, Grounded Crown Theft!)
    // =========================================================================
    if (id === 'p01') {
      titanBell.visible = true;
      crown.visible = true;
      crown.position.set(plaza.pedestalPos[0], plaza.pedestalPos[1], plaza.pedestalPos[2]);
      crown.rotation.set(0, 0, 0);

      if (p < 0.58) {
        // Gary squats & PHYSICALLY GRIPS the 100-Ton Golden Titan Bell crossbar with BOTH hands, straining!
        const sp = p / 0.58;
        const strain = Math.sin(t * 28) * 0.045 * ease('easeInCubic', sp);
        const lift = ease('easeOutCubic', Math.sin(sp * Math.PI * 0.85)) * 0.24;
        gary.pose(t, {
          x: -0.05 + strain, y: 0, z: -0.52, yaw: 0,
          crouch: lerp(0.42, 0.24, lift / 0.24),
          lean: deg(lerp(28, 16, lift / 0.24)),
          aLx: -1.16 + strain * 2, aRx: -1.16 - strain * 2,
          aLz: 0.34, aRz: -0.34,
          headX: deg(12), seed: 1,
        });
        gary.setFace('shock');
        // Bell lifts barely 0.24u off the carpet while shaking heavily!
        titanBell.position.set(0.0 + strain * 0.6, lift, 0.12);
        titanBell.rotation.set(0, 0, strain * 1.4);
      } else {
        // Hands slip -> Gary stumbles backward with grounded steps while Bell drops under heavy gravity (g=32) & bounces!
        const dp = (p - 0.58) / 0.42;
        const backZ = lerp(-0.58, -1.45, ease('easeOutCubic', clamp(dp * 1.6)));
        const flail = Math.sin(dp * Math.PI);
        gary.pose(t, {
          x: -0.05, y: 0, z: backZ, yaw: 0,
          walkDist: Math.abs(backZ - (-0.58)) * 1.6,
          lean: deg(-18 * flail), crouch: 0.25 * flail,
          aLx: -1.8 * flail, aRx: -1.6 * flail, aLz: 0.4 * flail, aRz: -0.4 * flail,
          headX: deg(15), seed: 1,
        });
        gary.setFace('shock');

        const bDrop = evalBallisticBounce({
          p0: [0.0, 0.24, 0.12], v0: [0, 0, 0.15],
          dt: (t - lerp(T.p01s, T.p01e, 0.58)),
          g: 34.0, floorY: 0.0, restitution: 0.22, friction: 0.5,
          rot0: [0, 0, 0.06], omega: [0.4, 0, -0.5], maxBounces: 2,
        });
        titanBell.position.set(bDrop.pos[0], bDrop.pos[1], bDrop.pos[2]);
        titanBell.rotation.set(bDrop.rot[0], bDrop.rot[1], bDrop.rot[2]);
        vfx.emitDustBurst(t, p01BellSlamT, [0.0, 0.08, 0.12], 10, 2.8, '#d8dad4', 0.85);
      }

      shadowCat.sit(t, -1.35, 0.02, 0.55, deg(48), 0.3);

      camPos = evalVec3([
        [T.p01s, 1.35, 3.1, 8.8],
        [T.p01e, -0.35, 2.75, 7.8],
      ], t);
      camLook = [0.0, 1.55, -0.4];
      camFov = 45;

    } else if (id === 'p02') {
      // ACT 1 BETRAYAL: Briggs PHYSICALLY MARCHES to pedestal, grabs Crown with handSocketR & sets it on his head!
      // Chloe laughs with her brand-new sculpted 3D twin-tails bouncing; Giant Guardian stomps forward!
      titanBell.visible = true;
      titanBell.position.set(0.25, 0.0, 0.65);
      titanBell.rotation.set(0, deg(15), 0);

      gary.pose(t, { x: -2.05, y: 0, z: 1.55, yaw: deg(38), crouch: 0.22, lean: deg(10), headX: deg(8), seed: 1 });
      gary.setFace('shock');
      shadowCat.crouch(t, -1.35, 0.02, 1.85, deg(28), 0.7);

      briggs.root.visible = true;
      crown.visible = true;

      if (p < 0.34) {
        // Phase 1: Briggs physically walks from dais right up to Sterling's pedestal!
        const wp = ease('easeInOutCubic', p / 0.34);
        const bx = lerp(0.0, -1.05, wp);
        const bz = lerp(-4.4, -2.55, wp);
        const dist = Math.hypot(bx - 0.0, bz - (-4.4));
        const reach = ease('easeOutCubic', clamp((wp - 0.65) / 0.35));
        briggs.pose(t, {
          x: bx, y: 0.0, z: bz, yaw: deg(lerp(0, -68, wp)),
          walkDist: dist, aRx: lerp(0, -1.45, reach), seed: 2,
        });
        briggs.setFace('smug');
        crown.position.set(plaza.pedestalPos[0], plaza.pedestalPos[1], plaza.pedestalPos[2]);
        crown.rotation.set(0, 0, 0);
      } else if (p < 0.66) {
        // Phase 2: Crown LOCKS TO BRIGGS'S RIGHT HAND (handSocketR!) as he lifts it high & turns to camera!
        const lp = ease('easeInOutCubic', (p - 0.34) / 0.32);
        const bx = lerp(-1.05, 0.0, lp);
        const bz = lerp(-2.55, -3.2, lp);
        const dist = 2.1 + Math.hypot(bx + 1.05, bz + 2.55);
        briggs.pose(t, {
          x: bx, y: 0.0, z: bz, yaw: deg(lerp(-68, 0, lp)),
          walkDist: dist,
          aRx: lerp(-1.45, -2.85, Math.sin(lp * Math.PI * 0.8)),
          aRz: lerp(0, 0.35, lp),
          seed: 2,
        });
        briggs.setFace('laugh');
        lockToSocket(crown, briggs.handSocketR, [0, -0.15, 0.25], [deg(85), 0, 0]);
      } else {
        // Phase 3: Briggs sets crown squarely onto his own head (crownSocket) & laughs triumphantly!
        const sp = ease('easeOutCubic', (p - 0.66) / 0.34);
        briggs.pose(t, {
          x: 0.0, y: 0.0, z: -3.2, yaw: 0,
          aRx: lerp(-2.45, -0.45, sp), aRz: -0.28, aLx: -0.35, seed: 2,
        });
        briggs.setFace('laugh');
        if (sp < 0.28) {
          lockToSocket(crown, briggs.handSocketR, [0, -0.15, 0.22], [deg(85), 0, 0]);
        } else {
          lockToSocket(crown, briggs.crownSocket, [0, 0.02, 0], [0, 0, 0]);
        }
      }

      // Chloe with her brand-new sculpted 3D wavy twin-tails bouncing while she laughs!
      chloe.root.visible = true;
      const laughBounce = Math.sin(t * 14) * 0.06;
      chloe.pose(t, {
        x: 1.55, y: 0.0, z: -2.15, yaw: deg(-24),
        lean: deg(-6 + laughBounce * 45), aRx: -1.15, aLx: -0.45, headX: deg(-8 + laughBounce * 60), seed: 3,
      });
      chloe.setFace('laugh');
      chloeHair.updateHair(t, laughBounce * 8, 0.12);

      // Towering Giant Guardian stomping forward with grounded heavy strides + Mace in handSocketR!
      guardian.root.visible = true;
      guardianMace.visible = true;
      const stompP = ease('easeInOutSine', clamp((p - 0.42) / 0.58));
      const gz = lerp(-5.0, -2.8, stompP);
      guardian.pose(t, {
        x: -1.72, y: 0.0, z: gz, yaw: deg(18),
        walkDist: Math.abs(gz - (-5.0)) * 0.75, strideAmp: 0.55,
        aRx: -1.05, aLx: -0.4, seed: 5,
      });
      guardian.setFace('smug');
      lockToSocket(guardianMace, guardian.handSocketR, [0, -0.1, 0.1], [deg(76), 0, 0]);
      vfx.emitDustBurst(t, lerp(T.p02s, T.p02e, 0.68), [-1.72, 0.05, -3.9], 6, 1.8, '#cfd4d8', 0.5);
      vfx.emitDustBurst(t, lerp(T.p02s, T.p02e, 0.84), [-1.72, 0.05, -3.1], 6, 1.8, '#cfd4d8', 0.5);

      camPos = evalVec3([
        [T.p02s, -0.25, 3.0, 6.8],
        [T.p02e, 0.15, 2.85, 5.8],
      ], t);
      camLook = [0.05, 2.0, -2.8];
      camFov = 46;

    // =========================================================================
    // ACT 2 — SECRET CAT-SUMMONER TRAINING (Real Ballistic Toss, Pendulum Dodge & 14-Chunk Shatter!)
    // =========================================================================
    } else if (id === 'p03') {
      // Grounded stride walk into Bamboo Orchard + Shadow Cat galloping on 4 animated paws!
      const walkX = lerp(85.2, 89.2, ease('easeInOutSine', p));
      const dist = walkX - 85.2;
      gary.pose(t, {
        x: walkX, y: 0.16, z: 0.45, yaw: deg(62),
        walkDist: dist * 1.15, strideAmp: 0.62, lean: deg(10), headX: deg(12), seed: 1,
      });
      gary.setFace(gBlink ? 'blink' : 'neutral');

      shadowCat.gallop(t, walkX + 0.88, 0.16, 1.25, deg(48), dist * 1.2, false);

      tom.root.visible = true;
      tom.pose(t, { x: 93.2, y: 0.16, z: -1.1, yaw: deg(-65), aLx: -0.35, aRx: -0.35, seed: 4 });
      tom.setFace('grin');

      camPos = evalVec3([
        [T.p03s, 85.8, 2.55, 8.6],
        [T.p03e, 89.4, 2.45, 8.0],
      ], t);
      camLook = [walkX + 0.35, 1.48, 0.55];
      camFov = 44;

    } else if (id === 'p04') {
      // Baker Tom PHYSICALLY TOSSES heavy mythic bell into the dirt (real multi-bounce gravity!) & points to Shadow Cat!
      tom.root.visible = true;
      tomBell.visible = true;

      const tossStart = 0.08, tossRel = 0.32;
      if (p < tossRel) {
        // Baker Tom winds up & throws bell with torso twist!
        const sw = tom.evalSwingProfile(clamp((p - tossStart) / (tossRel - tossStart)) * 0.52);
        tom.pose(t, {
          x: 91.15, y: 0.16, z: -0.25, yaw: deg(-65),
          twist: sw.twist, lean: sw.lean, crouch: sw.crouch,
          aRx: sw.armX, aLx: -0.35, seed: 4,
        });
        tom.setFace('grin');
        lockToSocket(tomBell, tom.handSocketR, [0, -0.85, 0.15], [deg(180), 0, 0]);
      } else {
        // Release -> Tom follows through then kneels/points warmly toward tiny Shadow Cat!
        const ap = ease('easeOutCubic', clamp((p - tossRel) / 0.35));
        tom.pose(t, {
          x: 91.15, y: 0.16, z: -0.25, yaw: deg(-65),
          crouch: lerp(0.18, 0.32, ap), lean: deg(lerp(18, 14, ap)),
          aRx: lerp(-0.2, -1.15, ap), aLx: -0.35, seed: 4,
        });
        tom.setFace('grin');

        // TRUE Newtonian multi-bounce flight into the orchard grass!
        const dtFly = t - lerp(T.p04s, T.p04e, tossRel);
        const bSt = evalBallisticBounce({
          p0: [90.7, 1.85, -0.5], v0: [-3.4, 4.6, -4.0],
          dt: dtFly, g: 26.0, floorY: 0.16, restitution: 0.34, friction: 0.55,
          rot0: [0.3, 0, 0.2], omega: [5.5, 2.2, -6.0], maxBounces: 3,
        });
        tomBell.position.set(bSt.pos[0], bSt.pos[1], bSt.pos[2]);
        tomBell.rotation.set(bSt.rot[0], bSt.rot[1], bSt.rot[2]);
        vfx.emitDustBurst(t, p04BellLandT, [89.0, 0.22, -2.5], 9, 2.4, '#8db072', 0.8);
      }

      gary.pose(t, {
        x: 88.85, y: 0.16, z: 0.0, yaw: deg(62),
        crouch: p > 0.55 ? 0.12 : 0,
        aRx: lerp(-0.25, -1.05, ease('easeOutCubic', clamp((p - 0.55) / 0.35))), seed: 1,
      });
      gary.setFace(p > 0.55 ? 'star' : 'neutral');
      shadowCat.sit(t, 89.95, 0.16, 1.05, deg(12), p > 0.55 ? 0.85 : 0.2);

      camPos = evalVec3([
        [T.p04s, 90.0, 2.50, 8.6],
        [T.p04e, 90.0, 2.38, 7.6],
      ], t);
      camLook = [90.0, 1.72, -0.25];
      camFov = 46;

    } else if (id === 'p05') {
      // ACT 2 TRAINING: (A) Real Pendulum Log Duck w/ 0.45u clearance -> (B) Shadow Cat Parabolic Leap & 14-Chunk Shatter!
      tom.root.visible = true;
      tom.pose(t, { x: 87.0, y: 0.16, z: -2.8, yaw: deg(32), aLx: -0.45, aRx: -0.45, seed: 4 });
      tom.setFace('grin');

      if (p < 0.46) {
        // Real pendulum swing: theta = +58deg -> -58deg; passes dead center (x=89.4, y=2.11) at dp=0.5!
        const dp = p / 0.46;
        orchard.logPivot.rotation.z = deg(58) * Math.cos(dp * Math.PI);
        const duckBell = Math.sin(clamp((dp - 0.18) / 0.64) * Math.PI);
        // Deep athletic knee crouch lowers Gary's top-of-head to ~1.88u so log bottom (2.43u) clears with a crisp visible air gap!
        gary.pose(t, {
          x: 89.4, y: 0.16, z: -1.4, yaw: deg(16),
          crouch: duckBell * 0.88, lean: deg(duckBell * 36), twist: deg(-18 * duckBell),
          aLx: -0.85, aRx: -1.15, seed: 1,
        });
        gary.setFace('smirk');
        vfx.emitDustBurst(t, lerp(T.p05s, T.p05e, 0.16), [89.4, 0.22, -1.4], 7, 1.8, '#a8b8a0', 0.65);
        shadowCat.crouch(t, 88.25, 0.16, 0.25, deg(48), 0.75);

        camPos = evalVec3([
          [T.p05s, 89.0, 2.35, 7.6],
          [T.p05s + (T.p05e - T.p05s) * 0.46, 89.6, 2.25, 7.2],
        ], t);
        camLook = [89.4, 1.65, -1.4];
      } else {
        // Phase B: Gary snaps/points -> Shadow Cat launches parabolic pounce -> SHATTERS BOULDER INTO 14 BOUNCING CHUNKS!
        const sp = (p - 0.46) / 0.54;
        const pointP = ease('easeOutCubic', clamp(sp / 0.24));
        gary.pose(t, {
          x: 88.65, y: 0.16, z: -0.75, yaw: deg(76),
          crouch: 0.22, twist: deg(22 * pointP),
          aRx: lerp(-0.4, -1.62, pointP), aLx: -0.45, seed: 1,
        });
        gary.setFace('star');

        const tLaunch = lerp(T.p05s, T.p05e, 0.57);
        const tHit = p05BoulderHitT; // 0.72
        const tLand = lerp(T.p05s, T.p05e, 0.92);

        if (t < tLaunch) {
          shadowCat.crouch(t, 89.55, 0.16, -0.55, deg(82), clamp((sp) / 0.20));
        } else if (t < tHit) {
          shadowCat.pounce(t, [89.55, 0.16, -0.55], [91.15, 1.25, -0.88], t - tLaunch, tHit - tLaunch, 24.0, 0);
          vfx.emitDustBurst(t, tLaunch, [89.55, 0.22, -0.55], 6, 1.6, '#b8c4b4', 0.5);
        } else if (t < tLand) {
          // Crisp ballistic backflip rebound right after boulder shatter!
          shadowCat.pounce(t, [91.15, 1.25, -0.88], [89.75, 0.16, -0.20], t - tHit, tLand - tHit, 26.0, -1);
        } else {
          shadowCat.crouch(t, 89.75, 0.16, -0.20, deg(68), clamp(1 - (t - tLand) * 4));
          vfx.emitDustBurst(t, tLand, [89.75, 0.22, -0.20], 6, 1.6, '#b8c4b4', 0.45);
        }

        // Exact Impact VFX on Boulder Shatter!
        vfx.showClawSlash(rawT, tHit, [91.35, 1.25, -0.75], deg(-25), 1.35, '#62f5ff', 0.34);
        vfx.emitSparkBurst(rawT, tHit, [91.55, 1.22, -0.85], 16, 7.5, '#64f5ff', 0.55);
        vfx.emitDustBurst(rawT, tHit, [92.0, 0.55, -1.15], 12, 3.6, '#9ca6ae', 0.90);
        if (rawT >= tHit && rawT < tHit + 0.55) {
          const ru = (rawT - tHit) / 0.55;
          impactRing.visible = true;
          impactRing.position.set(91.45, 1.25, -0.45);
          impactRing.scale.setScalar(0.5 + ru * 3.8);
          impactRing.material.opacity = (1 - ru) * 0.90;
        }

        camPos = evalVec3([
          [T.p05s + (T.p05e - T.p05s) * 0.46, 90.4, 2.45, 8.4],
          [T.p05e, 90.8, 2.50, 8.9],
        ], t);
        camLook = [90.6, 1.48, -1.1];
      }
      camFov = 46;

    // =========================================================================
    // 0.50s HARD SILENCE DROP — Plaza Gates Open, Calm Summoner Close-Up!
    // =========================================================================
    } else if (id === 'drop') {
      gary.pose(t, { x: 0.0, y: 0, z: 6.2, yaw: 0, aRx: -1.42, aLx: -0.25, seed: 1 });
      gary.setFace('smirk');
      shadowCat.crouch(t, -0.95, 0.02, 6.55, deg(10), 0.95);

      camPos = evalVec3([
        [T.drops, 0.12, 2.25, 11.2],
        [T.drope, 0.04, 2.15, 10.3],
      ], t);
      camLook = [-0.08, 1.98, 6.2];
      camFov = 36;

    // =========================================================================
    // ACT 3 — THE COMEBACK: CATS ATTACK GIANT GUARDIAN & SWARM BRIGGS!
    // =========================================================================
    } else if (id === 'p06') {
      // Briggs laughs on throne; Giant Guardian charges down clean Royal Plaza with heavy footsteps!
      gary.pose(t, { x: 0.15, y: 0, z: 2.8, yaw: deg(180), crouch: 0.15, aRx: -0.75, seed: 1 });
      gary.setFace('smirk');
      shadowCat.crouch(t, -0.95, 0.02, 2.9, deg(165), 0.9);

      briggs.root.visible = true;
      briggs.pose(t, { x: 0.0, y: 0.90, z: -6.2, yaw: 0, aRx: -1.45, seed: 2 });
      briggs.setFace('laugh');
      crown.visible = true;
      lockToSocket(crown, briggs.crownSocket, [0, 0.02, 0], [0, 0, 0]);

      guardian.root.visible = true;
      guardianMace.visible = true;
      weakSpotLatch.visible = true;
      const charge = ease('easeInCubic', p);
      const gz = lerp(-3.8, -0.5, charge);
      guardian.pose(t, {
        x: -0.15, y: 0, z: gz, yaw: 0,
        walkDist: Math.abs(gz - (-3.8)) * 0.9, strideAmp: 0.68,
        lean: deg(14 * charge), aRx: lerp(-1.2, -2.35, charge), aLx: -0.6, seed: 5,
      });
      guardian.setFace('smug');
      lockToSocket(guardianMace, guardian.handSocketR, [0, -0.1, 0.1], [deg(76), 0, 0]);
      vfx.emitDustBurst(t, lerp(T.p06s, T.p06e, 0.32), [-0.15, 0.06, -2.8], 7, 2.0, '#c8ced6', 0.55);
      vfx.emitDustBurst(t, lerp(T.p06s, T.p06e, 0.64), [-0.15, 0.06, -1.6], 7, 2.2, '#c8ced6', 0.55);

      camPos = evalVec3([
        [T.p06s, 2.6, 3.2, 8.8],
        [T.p06e, 2.2, 2.85, 7.6],
      ], t);
      camLook = [0.0, 2.15, -0.8];
      camFov = 46;

    } else if (id === 'p07') {
      // ACT 3 CLIMAX: (A) Mace Slam + Gary Sidestep -> (B) Summoner Circle + 3 CATS ATTACK -> (C) Pillar Vault Latch Slash + Giant Drops!
      speedLines = p > 0.16 && p < 0.72 ? Math.sin(clamp((p - 0.16) / 0.56) * Math.PI) : 0;
      guardian.root.visible = true;
      guardianMace.visible = true;
      weakSpotLatch.visible = (rawT < p07LatchHitT);
      plaza.craterGrp.visible = (rawT >= p07MaceSlamT);

      // 1. Gary's Grounded Sidestep Dodge & Summoner Finger Snap!
      const dodgeP = ease('easeOutCubic', clamp((p - 0.08) / 0.18));
      const gx = lerp(0.15, 1.85, dodgeP);
      const gz = lerp(2.5, 1.65, dodgeP);
      const snapP = ease('easeOutCubic', clamp((p - 0.25) / 0.14));
      gary.pose(t, {
        x: gx, y: 0, z: gz, yaw: deg(lerp(-165, -72, dodgeP)),
        walkDist: dodgeP * 2.2, strideAmp: 0.78,
        crouch: Math.sin(dodgeP * Math.PI) * 0.72 + 0.16,
        twist: deg(24 * snapP),
        aRx: lerp(-0.7, -1.65, snapP), aLx: -0.55, seed: 1,
      });
      gary.setFace('star');
      vfx.emitDustBurst(t, lerp(T.p07s, T.p07e, 0.10), [0.15, 0.06, 2.5], 8, 2.0, '#d0d6dc', 0.55);
      vfx.showSummonCircle(rawT, lerp(T.p07s, T.p07e, 0.27), [gx, 0.02, gz], 1.35);

      // 2. Giant Guardian Mace Slam -> Stagger -> Drops Mace (Real Multi-Bounce!) -> Crashes To One Knee!
      const slamU = clamp(p / 0.34);
      const sw = guardian.evalSwingProfile(slamU);
      const dropP = ease('easeOutQuart', clamp((p - 0.66) / 0.24));
      const tabStagger = ease('easeOutCubic', clamp((p - 0.48) / 0.16)); // Golden Tabby knocks Guardian's mace arm wide right!
      const hitJitter = hs.activeId === 'latch' ? Math.sin(rawT * 95) * 0.12 : 0;

      guardian.pose(t, {
        x: -0.25 + hitJitter, y: 0, z: lerp(-0.35, -1.35, dropP), yaw: deg(20),
        kneel: dropP * 1.12,
        lean: p < 0.66 ? sw.lean : deg(lerp(8, 30, dropP)),
        twist: p < 0.66 ? sw.twist - tabStagger * 0.35 : deg(lerp(18, -28, dropP)),
        crouch: p < 0.66 ? sw.crouch : 0,
        aRx: p < 0.66 ? lerp(sw.armX, -1.25, tabStagger) : lerp(-1.25, -0.5, dropP),
        aRz: -0.95 * tabStagger, // Mace arm knocked wide open so chest weak-spot latch is 100% UNOBSTRUCTED for Shadow Cat!
        aLx: lerp(-0.5, -1.25, dropP),
        headX: deg(dropP * 26), seed: 5,
      });
      guardian.setFace(rawT >= p07LatchHitT ? 'shock' : 'smug');

      if (rawT < p07LatchHitT) {
        lockToSocket(guardianMace, guardian.handSocketR, [0, -0.1, 0.1], [deg(76), 0, 0]);
      } else {
        // Real dropped weapon ballistic bounce onto cobblestones!
        const mSt = evalBallisticBounce({
          p0: [0.65, 2.0, 0.5], v0: [2.6, 2.8, 1.8],
          dt: rawT - p07LatchHitT, g: 28.0, floorY: 0.45, restitution: 0.36, friction: 0.55,
          rot0: [deg(75), 0.2, 0.1], omega: [4.2, 1.8, -5.0], maxBounces: 3,
        });
        guardianMace.position.set(mSt.pos[0], mSt.pos[1], mSt.pos[2]);
        guardianMace.rotation.set(mSt.rot[0], mSt.rot[1], mSt.rot[2]);
      }

      // Mace ground-slam dust, sparks & shockwave!
      vfx.emitDustBurst(rawT, p07MaceSlamT, [0.0, 0.10, 1.2], 12, 3.8, '#bfc6d0', 0.85);
      vfx.emitSparkBurst(rawT, p07MaceSlamT, [0.0, 0.15, 1.2], 12, 6.5, '#ffe466', 0.50);
      vfx.emitDustBurst(rawT, p07GiantFallT, [-0.25, 0.10, -1.2], 12, 3.6, '#c2c8d2', 0.85);

      // 3. ALL 3 SUMMONED CATS PHYSICALLY ATTACK THE GIANT GUARDIAN!!
      // (a) Golden Tabby leaps from summon circle onto Guardian's mace arm!
      const tSum = lerp(T.p07s, T.p07e, 0.30);
      if (rawT >= tSum) {
        tabbyCat.root.visible = true;
        const tTabHit = lerp(T.p07s, T.p07e, 0.52);
        const tTabLand = lerp(T.p07s, T.p07e, 0.74);
        if (t < tTabHit) {
          tabbyCat.pounce(t, [gx + 0.3, 0.05, gz + 0.5], [0.45, 2.25, 0.15], t - tSum, tTabHit - tSum, 24.0, 0);
        } else if (t < tTabLand) {
          tabbyCat.pounce(t, [0.45, 2.25, 0.15], [1.65, 0.05, 0.25], t - tTabHit, tTabLand - tTabHit, 26.0, -1);
          vfx.emitSparkBurst(rawT, tTabHit, [0.45, 2.25, 0.15], 10, 5.5, '#ffe45c', 0.40);
        } else {
          tabbyCat.crouch(t, 1.65, 0.05, 0.25, deg(-105), 0.7);
        }

        // (b) Midnight Tuxedo gallops fast between the Guardian's legs tripping him!
        tuxedoCat.root.visible = true;
        const tuxU = clamp((t - tSum) / (T.p07e - tSum));
        const tx = lerp(gx - 0.3, -1.25, ease('easeOutCubic', clamp(tuxU * 1.45)));
        const tz = lerp(gz + 0.3, -0.85, ease('easeOutCubic', clamp(tuxU * 1.45)));
        tuxedoCat.gallop(t, tx, 0.04, tz, deg(-135), tuxU * 7.5, true);
      }

      // (c) HERO SHADOW CAT: Leaps onto Left Vault Pillar -> ROCKETS OFF PILLAR straight into glowing chest Armor Latch!
      const tPilStart = lerp(T.p07s, T.p07e, 0.28);
      const tPilTop = lerp(T.p07s, T.p07e, 0.45);
      const tDiveGo = lerp(T.p07s, T.p07e, 0.49);
      const tRebLand = lerp(T.p07s, T.p07e, 0.88);
      const pilTop = plaza.vaultPillarTopL; // [-2.85, 2.58, 0.4]

      if (t < tPilStart) {
        shadowCat.crouch(t, -1.25, 0.04, 2.3, deg(-45), 0.9);
      } else if (t < tPilTop) {
        shadowCat.pounce(t, [-1.25, 0.04, 2.3], pilTop, t - tPilStart, tPilTop - tPilStart, 26.0, 0);
      } else if (t < tDiveGo) {
        shadowCat.crouch(t, pilTop[0], pilTop[1], pilTop[2], deg(78), 1.0);
      } else if (t < p07LatchHitT) {
        shadowCat.pounce(t, pilTop, [-0.15, 2.42, 0.38], t - tDiveGo, p07LatchHitT - tDiveGo, 18.0, 0);
        vfx.emitDustBurst(t, tDiveGo, pilTop, 6, 1.5, '#d6dce2', 0.45);
      } else if (t < tRebLand) {
        shadowCat.pounce(t, [-0.15, 2.42, 0.38], [-1.55, 0.04, 1.65], t - p07LatchHitT, tRebLand - p07LatchHitT, 26.0, -1);
      } else {
        shadowCat.crouch(t, -1.55, 0.04, 1.65, deg(48), 0.6);
        vfx.emitDustBurst(t, tRebLand, [-1.55, 0.08, 1.65], 6, 1.5, '#d0d6dc', 0.4);
      }

      // Weak-spot Armor Latch Shatter VFX!
      vfx.showClawSlash(rawT, p07LatchHitT, [-0.15, 2.42, 0.55], deg(15), 1.55, '#62f5ff', 0.38);
      vfx.emitSparkBurst(rawT, p07LatchHitT, [-0.15, 2.42, 0.48], 18, 8.2, '#64f5ff', 0.56);
      if (rawT >= p07LatchHitT && rawT < p07LatchHitT + 0.65) {
        const ru = (rawT - p07LatchHitT) / 0.65;
        impactRing.visible = true;
        impactRing.position.set(-0.15, 2.42, 0.55);
        impactRing.scale.setScalar(0.6 + ru * 4.8);
        impactRing.material.opacity = (1 - ru) * 0.92;
        impactRing2.visible = true;
        impactRing2.position.set(-0.15, 2.42, 0.60);
        impactRing2.scale.setScalar(0.4 + ru * 3.5);
        impactRing2.material.opacity = (1 - ru) * 0.78;
      }

      camPos = evalVec3([
        [T.p07s, 1.1, 2.8, 9.2],
        [T.p07s + (T.p07e - T.p07s) * 0.55, 0.25, 2.65, 8.4],
        [T.p07e, -0.45, 2.75, 8.8],
      ], t, true);
      camLook = [-0.1, 2.1, -0.1];
      camFov = 47;

    } else if (id === 'p08') {
      // ACT 3 FINISHER: Panicked Briggs whiffs twice -> ALL 3 CATS SWARM BRIGGS -> Shadow Cat swats Crown into Gary's HAND!
      speedLines = p > 0.42 && p < 0.85 ? 0.52 : 0.0;
      briggs.root.visible = true;
      chloe.root.visible = true;
      crown.visible = true;
      tabbyCat.root.visible = true;
      tuxedoCat.root.visible = true;

      const sw1 = briggs.evalSwingProfile(clamp(p / 0.28));
      const sw2 = briggs.evalSwingProfile(clamp((p - 0.26) / 0.28));
      const panic = ease('easeOutCubic', clamp((p - 0.46) / 0.26));
      const swatP = clamp((rawT - p08CrownSwatT) / 0.35);

      const bx = lerp(1.10, 1.38, panic);
      const bz = lerp(-2.2, -2.55, panic);
      briggs.pose(t, {
        x: bx, y: 0, z: bz, yaw: deg(-76),
        walkDist: panic * 1.4,
        lean: p < 0.28 ? sw1.lean : (p < 0.52 ? sw2.lean : deg(-16 * panic)),
        twist: p < 0.28 ? sw1.twist : (p < 0.52 ? sw2.twist : Math.sin(t * 24) * 0.28),
        aRx: p < 0.28 ? sw1.armX : (p < 0.52 ? sw2.armX : -1.9 + Math.sin(t * 28) * 0.55),
        aLx: p > 0.46 ? -1.8 + Math.cos(t * 26) * 0.55 : -0.5,
        headX: deg(swatP > 0 ? -24 * (1 - swatP * 0.4) : 0),
        seed: 2,
      });
      briggs.setFace(p > 0.42 ? 'shock' : 'smug');

      // Chloe in clean background-right gasping in total shock, her sculpted 3D twin-tails flaring!
      chloe.pose(t, {
        x: 2.05, y: 0, z: -4.2, yaw: deg(-22),
        lean: deg(-10 * panic), aRx: -1.45, aLx: -1.35, headX: deg(-10), seed: 3,
      });
      chloe.setFace('shock');
      chloeHair.updateHair(t, 0.2, 0.95);

      // Gary ducks smoothly under Briggs's whiffs -> raises right hand to CATCH Sterling's flying crown!
      const duck1 = Math.sin(clamp((p - 0.08) / 0.22) * Math.PI);
      const duck2 = Math.sin(clamp((p - 0.32) / 0.20) * Math.PI);
      const duck = Math.max(duck1, duck2);
      const catchReady = ease('easeOutCubic', clamp((p - 0.62) / 0.22));
      gary.pose(t, {
        x: -1.15, y: 0, z: -2.05, yaw: deg(76),
        crouch: duck * 0.78, lean: deg(duck * 20),
        aRx: lerp(-0.55, -2.05, catchReady), aLx: -0.4, seed: 1,
      });
      gary.setFace('star');

      // CATS SWARMING BRIGGS!
      // (a) Golden Tabby pounces straight onto Briggs's shoulder/chest making him flail!
      const tSwarm = lerp(T.p08s, T.p08e, 0.30);
      const tTabHit = lerp(T.p08s, T.p08e, 0.52);
      if (t < tSwarm) {
        tabbyCat.crouch(t, -0.35, 0.04, -0.75, deg(48), 0.85);
      } else if (t < tTabHit) {
        tabbyCat.pounce(t, [-0.35, 0.04, -0.75], [bx - 0.25, 1.95, bz + 0.15], t - tSwarm, tTabHit - tSwarm, 22.0, 0);
      } else {
        tabbyCat.pounce(t, [bx - 0.25, 1.95, bz + 0.15], [0.25, 0.04, -0.95], t - tTabHit, 0.62, 24.0, -1);
        vfx.emitSparkBurst(rawT, tTabHit, [bx - 0.25, 1.95, bz + 0.15], 8, 5.0, '#ffe45c', 0.35);
      }

      // (b) Midnight Tuxedo leaps right at Briggs's boots/legs!
      const tTuxGo = lerp(T.p08s, T.p08e, 0.38);
      const tTuxHit = lerp(T.p08s, T.p08e, 0.58);
      if (t < tTuxGo) {
        tuxedoCat.gallop(t, lerp(-1.8, -0.1, clamp(p / 0.38)), 0.04, -1.45, deg(82), p * 6, true);
      } else if (t < tTuxHit) {
        tuxedoCat.pounce(t, [-0.1, 0.04, -1.45], [bx - 0.35, 0.95, bz + 0.2], t - tTuxGo, tTuxHit - tTuxGo, 24.0, 0);
      } else {
        tuxedoCat.pounce(t, [bx - 0.35, 0.95, bz + 0.2], [0.55, 0.04, -1.15], t - tTuxHit, 0.55, 24.0, -1);
      }

      // (c) SHADOW CAT leaps past Briggs's face & PHYSICALLY SWATS THE CROWN STRAIGHT INTO GARY'S HAND!
      const tSwatLaunch = lerp(T.p08s, T.p08e, 0.48);
      const tSwatLand = lerp(T.p08s, T.p08e, 0.86);
      const crownStartPos = [bx, 2.98, bz];
      if (t < tSwatLaunch) {
        shadowCat.crouch(t, -1.65, 0.04, -1.15, deg(68), 0.95);
      } else if (t < p08CrownSwatT) {
        shadowCat.pounce(t, [-1.65, 0.04, -1.15], [bx - 0.12, 2.96, bz + 0.15], t - tSwatLaunch, p08CrownSwatT - tSwatLaunch, 22.0, 0);
      } else if (t < tSwatLand) {
        shadowCat.pounce(t, [bx - 0.12, 2.96, bz + 0.15], [1.95, 0.04, -1.35], t - p08CrownSwatT, tSwatLand - p08CrownSwatT, 24.0, 1);
      } else {
        shadowCat.sit(t, 1.95, 0.04, -1.35, deg(-125), 0.4);
      }

      // CROWN PHYSICS: On Briggs's head -> Swatted on exact gravity parabola -> CAUGHT in Gary's handSocketR!
      const tCatch = lerp(T.p08s, T.p08e, 0.88);
      gary.handSocketR.updateWorldMatrix(true, false);
      const handTarget = new THREE.Vector3();
      gary.handSocketR.getWorldPosition(handTarget);

      if (rawT < p08CrownSwatT) {
        lockToSocket(crown, briggs.crownSocket, [0, 0.02, 0], [0, 0, 0]);
      } else if (rawT < tCatch) {
        const flyDur = tCatch - p08CrownSwatT;
        const dtC = rawT - p08CrownSwatT;
        const vCrown = solveBallisticVelocity(crownStartPos, [handTarget.x, handTarget.y + 0.15, handTarget.z], flyDur, 22.0);
        crown.position.set(
          crownStartPos[0] + vCrown[0] * dtC,
          crownStartPos[1] + vCrown[1] * dtC - 0.5 * 22.0 * dtC * dtC,
          crownStartPos[2] + vCrown[2] * dtC
        );
        crown.rotation.set(dtC * 6.5, dtC * 12.0, dtC * 4.5);
        vfx.showClawSlash(rawT, p08CrownSwatT, [bx, 2.96, bz + 0.25], deg(-15), 1.15, '#ffe45c', 0.30);
        vfx.emitSparkBurst(rawT, p08CrownSwatT, [bx, 2.96, bz + 0.20], 14, 6.2, '#ffe45c', 0.45);
      } else {
        // CAUGHT CLEANLY IN GARY'S RAISED RIGHT HAND!
        lockToSocket(crown, gary.handSocketR, [0, -0.14, 0.22], [deg(80), 0, 0]);
        vfx.emitSparkBurst(rawT, tCatch, [handTarget.x, handTarget.y, handTarget.z], 10, 4.5, '#ffe45c', 0.40);
      }

      camPos = evalVec3([
        [T.p08s, 0.0, 2.7, 6.8],
        [T.p08e, -0.08, 2.8, 6.2],
      ], t);
      camLook = [0.05, 2.10, -2.35];
      camFov = 47;

    // =========================================================================
    // p09 & end_hold — ZERO HITS TAKEN! Gary Places Sterling's Crown On His Head + 3 Loyal Cats!
    // =========================================================================
    } else {
      const placeP = id === 'p09' ? ease('easeInOutCubic', clamp(p / 0.42)) : 1.0;
      const onHead = (id === 'end_hold' || p >= 0.42);

      gary.pose(t, {
        x: 0.0, y: 0.90, z: -5.2, yaw: 0,
        aRx: onHead ? lerp(-2.65, -0.55, ease('easeOutCubic', id === 'end_hold' ? 1 : clamp((p - 0.42) / 0.35))) : lerp(-2.1, -2.85, placeP),
        aLx: onHead ? -1.18 : -0.35,
        seed: 1,
      });
      gary.setFace(id === 'end_hold' ? 'smirk' : 'star');

      crown.visible = true;
      if (!onHead) {
        lockToSocket(crown, gary.handSocketR, [0, -0.14, 0.22], [deg(80), 0, 0]);
      } else {
        lockToSocket(crown, gary.crownSocket, [0, 0.02, 0], [0, 0, 0]);
      }

      tinyBell.root.visible = onHead;
      if (onHead) {
        lockToSocket(tinyBell.root, gary.handSocketL, [0, -0.05, 0.16], [deg(75), 0, 0]);
        tinyBell.glint.scale.setScalar(1.0 + Math.sin(t * 7) * 0.25);
      }

      // All 3 Loyal Summoned Cats perched proudly beside Gary on the royal steps!
      shadowCat.sit(t, -0.96, 0.90, -4.65, deg(16), 0.25);
      tabbyCat.root.visible = true;
      tabbyCat.sit(t, 1.02, 0.90, -4.75, deg(-20), 0.15);
      tuxedoCat.root.visible = true;
      tuxedoCat.sit(t, -1.25, 0.45, -3.75, deg(24), 0.15);

      // Humbled dizzy Briggs with spinning yellow stars + stunned Chloe with her sculpted 3D hair!
      briggs.root.visible = true;
      briggs.pose(t, { x: 1.95, y: 0.0, z: -2.4, yaw: deg(-142), kneel: 0.72, headX: deg(20), seed: 2 });
      briggs.setFace('dizzy');
      vfx.showDizzyStars(t, [1.95, 2.65, -2.4]);

      chloe.root.visible = true;
      chloe.pose(t, { x: -2.05, y: 0.0, z: -2.2, yaw: deg(138), aRx: -1.35, aLx: -1.15, seed: 3 });
      chloe.setFace('shock');
      chloeHair.updateHair(t, 0, 0.45);

      if (id === 'p09') {
        camPos = evalVec3([[T.p09s, 0.18, 2.85, 2.3], [T.p09e, 0.0, 2.70, 1.4]], t);
        camLook = [0.0, 2.52, -5.0];
        camFov = 45;
      } else {
        camPos = evalVec3([[T.end_holds, 0.0, 2.70, 1.4], [T.end_holde, 0.0, 3.60, 3.2]], t);
        camLook = [0.0, 2.68, -5.0];
        camFov = lerp(45, 47, ease('easeInOutSine', p));
      }
    }

    // Apply Camera Trauma Shake on every heavy impact!
    const sh = overrideCam ? { sx: 0, sy: 0, sr: 0 } : evalCameraShake(rawT, SHOCKS);
    const finalPos = overrideCam ? overrideCam.pos : [camPos[0] + sh.sx, camPos[1] + sh.sy, camPos[2]];
    const finalLook = overrideCam ? overrideCam.look : camLook;
    const finalFov = overrideCam ? overrideCam.fov : camFov;

    camera.fov = finalFov;
    camera.updateProjectionMatrix();
    camera.position.set(finalPos[0], finalPos[1], finalPos[2]);
    camera.lookAt(finalLook[0], finalLook[1], finalLook[2]);
    camera.rotation.z += sh.sr;

    renderer.render(scene, camera);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(glCanvas, 0, 0, W, H);
    if (!overrideCam) draw2DOverlays(rawT, seg, dissolveAmt, flashAmt, speedLines);
  }

  window.SCENE_DUR = DUR;
  window.SCENE_SEGS = voData.segments;
  window.renderFrame = (t) => { updateWorld(clamp(t, 0, DUR - 0.001)); return true; };
  window.renderFrameJpg = (t, q = 0.90, overrideCam = null) => {
    updateWorld(clamp(t, 0, DUR - 0.001), overrideCam);
    return outCanvas.toDataURL('image/jpeg', q).slice(23);
  };

  updateWorld(0.5);
  window.SCENE_READY = true;
}

init().catch((e) => {
  window.SCENE_ERROR = String(e?.stack || e);
  console.error(e);
});
