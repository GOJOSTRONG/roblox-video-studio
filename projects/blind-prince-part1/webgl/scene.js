// In This Town: The Blind Cat Summoner Prince (Part 1) — Master 30 FPS Three.js Cinema Engine
// Features: HTML5-baked Medieval Town Drone View, Poly Haven HDRI Sky & Photographic Forest,
// 3-Layer Animated HTML-Canvas Waterfall, 1:1 Official Purrfect Harvest Game Cats (Barn Tabby, Ninja Cat, Knight Cat),
// Option A Blind & Mute Prince Gary, Sculpted 3D Regal Stepmother Hair, Real Physics,
// Subtle Mid-Climax Animated Subscribe Pop-Up (~64-72%), and Dramatic Waterfall Part 2 Cliffhanger!

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { clamp, lerp, deg, ease, evalVec3, dissolvePulse } from './anim_engine.js';
import {
  evalBallisticBounce, evalHitStop, evalCameraShake,
  createGroundedRig, upgradeStepmomQueen3D, buildMercenaryHood3D,
  buildOakGuideStaff3D, buildMercSword3D, createPhysicsVFX,
} from './physics_anim.js';
import { loadSuiteNature, buildRoyalTownAndCastleSet, buildForestWaterfallSet } from './html_world_gen.js';
import { buildGameCat3D } from './game_cats_3d.js';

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

const imgCache = new Map();
function loadImg(url) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => res(img);
    img.onerror = () => rej(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

async function preloadAllFaces() {
  const customList = [
    'gary_blind_serene', 'gary_blind_smile', 'gary_blind_listen', 'gary_blind_alert', 'gary_blind_fall',
    'stepmom_fake_sweet', 'stepmom_cold', 'stepmom_cruel_smirk',
    'merc_mask_glare', 'merc_mask_shock',
  ];
  const sharedList = ['briggs_face_smug', 'briggs_face_laugh'];
  await Promise.all([
    ...customList.map(async (k) => imgCache.set(k, await loadImg(`/projects/blind-prince-part1/assets/textures/${k}.png`))),
    ...sharedList.map(async (k) => imgCache.set(k, await loadImg(`/assets/characters/textures/${k}.png`))),
  ]);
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

// Exact zero-telekinesis hand & head socket attachment helper!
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

/**
 * Subtle, Clean Mid-Story Animated Subscribe Pop-Up (Top-Center Safe Zone, y=235px)!
 * Slides gently down -> sleek cursor glides in & clicks -> morphs into frosted "Subscribed" + ringing gold bell -> fades out!
 */
function drawSubtleSubscribePopup(ctx2, t, tStart, dur = 5.4) {
  const dt = t - tStart;
  if (dt < 0 || dt > dur) return;

  const enterP = ease('easeOutBack', clamp(dt / 0.55));
  const exitP = dt > dur - 0.65 ? ease('easeInCubic', clamp((dt - (dur - 0.65)) / 0.65)) : 0;
  const alpha = clamp(dt / 0.35) * (1 - exitP);
  const slideY = (1 - enterP) * -32 - exitP * 28;

  const clickT = 1.55;
  const clicked = dt >= clickT;
  const clickDt = Math.max(0, dt - clickT);

  // Subtle squish pulse right on click!
  let btnScale = lerp(0.82, 1.0, clamp(enterP));
  if (clicked && clickDt < 0.35) {
    btnScale *= 1.0 - Math.sin((clickDt / 0.35) * Math.PI) * 0.09;
  }

  const cx = W * 0.50;
  const cy = 235 + slideY;
  const pw = 328, ph = 76;

  ctx2.save();
  ctx2.globalAlpha = clamp(alpha);
  ctx2.translate(cx, cy);
  ctx2.scale(btnScale, btnScale);

  // Expanding clean click ripple ring right on cursor press!
  if (clicked && clickDt < 0.55) {
    const ru = clickDt / 0.55;
    ctx2.save();
    ctx2.strokeStyle = `rgba(255, 224, 96, ${(1 - ru) * 0.85})`;
    ctx2.lineWidth = 5 * (1 - ru * 0.6);
    ctx2.beginPath();
    ctx2.roundRect(-pw / 2 - ru * 34, -ph / 2 - ru * 22, pw + ru * 68, ph + ru * 44, (ph + ru * 44) / 2);
    ctx2.stroke();
    ctx2.restore();
  }

  // Soft drop shadow + pill container (crisp YouTube Red -> sleek Frosted Dark Subscribed pill!)
  ctx2.shadowColor = 'rgba(0, 0, 0, 0.42)';
  ctx2.shadowBlur = 18;
  ctx2.shadowOffsetY = 6;
  ctx2.fillStyle = clicked ? 'rgba(26, 32, 48, 0.90)' : 'rgba(228, 28, 42, 0.94)';
  ctx2.beginPath();
  ctx2.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2);
  ctx2.fill();

  ctx2.shadowBlur = 0; ctx2.shadowOffsetY = 0;
  ctx2.lineWidth = 2.5;
  ctx2.strokeStyle = clicked ? 'rgba(255, 224, 96, 0.72)' : 'rgba(255, 255, 255, 0.36)';
  ctx2.stroke();

  // Left icon: Play triangle before click -> gently rocking Golden Notification Bell after click!
  if (!clicked) {
    ctx2.fillStyle = '#ffffff';
    ctx2.beginPath();
    ctx2.moveTo(-pw / 2 + 44, -14);
    ctx2.lineTo(-pw / 2 + 44, 14);
    ctx2.lineTo(-pw / 2 + 68, 0);
    ctx2.closePath();
    ctx2.fill();
  } else {
    ctx2.save();
    ctx2.translate(-pw / 2 + 54, -2);
    const ringRot = Math.sin(clickDt * 30) * Math.exp(-clickDt * 3.8) * 0.38;
    ctx2.rotate(ringRot);
    // Crisp vector golden bell
    ctx2.fillStyle = '#ffd94d';
    ctx2.beginPath();
    ctx2.arc(0, -4, 13, Math.PI, 0);
    ctx2.lineTo(16, 11);
    ctx2.lineTo(-16, 11);
    ctx2.closePath();
    ctx2.fill();
    ctx2.beginPath();
    ctx2.arc(0, 14, 4.5, 0, Math.PI * 2);
    ctx2.fill();
    // Tiny chime arcs while ringing
    if (clickDt < 0.7) {
      ctx2.strokeStyle = `rgba(255, 232, 110, ${1 - clickDt / 0.7})`;
      ctx2.lineWidth = 3;
      ctx2.beginPath(); ctx2.arc(0, -2, 22, -0.5, 0.5); ctx2.stroke();
      ctx2.beginPath(); ctx2.arc(0, -2, 22, Math.PI - 0.5, Math.PI + 0.5); ctx2.stroke();
    }
    ctx2.restore();
  }

  // Crisp pill text
  ctx2.font = '800 34px "Lilita One", "Arial Black", sans-serif';
  ctx2.textAlign = 'center';
  ctx2.textBaseline = 'middle';
  ctx2.fillStyle = '#ffffff';
  ctx2.fillText(clicked ? 'Subscribed' : 'Subscribe', 20, 2);

  // Sleek animated white pointer cursor gliding smoothly in -> pressing -> fading out!
  if (dt > 0.45 && dt < 2.35) {
    const glide = ease('easeInOutCubic', clamp((dt - 0.45) / 1.05));
    const curFade = dt > 1.95 ? 1 - clamp((dt - 1.95) / 0.40) : clamp((dt - 0.45) / 0.25);
    const pressDip = (dt >= clickT && dt < clickT + 0.16) ? 6 : 0;
    const kx = lerp(165, 58, glide);
    const ky = lerp(88, 12 + pressDip, glide);
    ctx2.save();
    ctx2.globalAlpha = clamp(alpha * curFade);
    ctx2.translate(kx, ky);
    ctx2.fillStyle = '#ffffff';
    ctx2.strokeStyle = '#0e1422';
    ctx2.lineWidth = 4;
    ctx2.beginPath();
    ctx2.moveTo(0, 0); ctx2.lineTo(0, 34); ctx2.lineTo(9, 26); ctx2.lineTo(16, 39);
    ctx2.lineTo(22, 36); ctx2.lineTo(15, 23); ctx2.lineTo(26, 23);
    ctx2.closePath();
    ctx2.fill(); ctx2.stroke();
    ctx2.restore();
  }

  ctx2.restore();
}

/** Dramatic Audience-Facing Cinema Part 2 Cliffhanger Stamp (strictly during silent end_hold!) */
function drawPart2CliffhangerStamp(ctx2, p) {
  const a = ease('easeOutCubic', clamp(p * 2.6));
  const sc = lerp(1.16, 1.0, ease('easeOutQuart', clamp(p * 2.4)));
  ctx2.save();
  ctx2.globalAlpha = a;
  ctx2.translate(W / 2, 1475);
  ctx2.scale(sc, sc);
  ctx2.textAlign = 'center';
  ctx2.textBaseline = 'middle';
  ctx2.lineJoin = 'round';

  // "TO BE CONTINUED..."
  ctx2.font = '900 84px "Lilita One", "Arial Black", sans-serif';
  ctx2.fillStyle = 'rgba(0,0,0,0.82)';
  ctx2.fillText('TO BE CONTINUED...', 5, 8);
  ctx2.lineWidth = 14;
  ctx2.strokeStyle = '#0b101d';
  ctx2.strokeText('TO BE CONTINUED...', 0, 0);
  ctx2.fillStyle = '#ffe458';
  ctx2.fillText('TO BE CONTINUED...', 0, 0);

  // Sleek "PART 2 COMING SOON" sub-badge
  const bw = 460, bh = 66;
  ctx2.fillStyle = 'rgba(14, 24, 44, 0.88)';
  ctx2.beginPath();
  ctx2.roundRect(-bw / 2, 62, bw, bh, 33);
  ctx2.fill();
  ctx2.lineWidth = 3;
  ctx2.strokeStyle = '#62f5ff';
  ctx2.stroke();

  ctx2.font = '800 36px "Lilita One", "Arial Black", sans-serif';
  ctx2.fillStyle = '#ffffff';
  ctx2.fillText('PART 2 COMING SOON', 0, 96);
  ctx2.restore();
}

async function init() {
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  await preloadAllFaces();

  const voData = await (await fetch('/projects/blind-prince-part1/assets/audio/vo-words.json')).json();
  const DUR = Number(voData.duration);
  const chunks = buildCaptionChunks(voData.words || []);
  const T = {};
  for (const s of voData.segments) { T[s.id + 's'] = s.start; T[s.id + 'e'] = s.end; }

  // Key Synchronized Impact & Pop-Up Timestamps!
  const tSubStart = T.s08s + 1.0; // Right in the middle of the Forest Game Cat Climax (~66-72% mark!)
  const tKnightHit = lerp(T.s09s, T.s09e, 0.34);
  const tNinjaHit = lerp(T.s09s, T.s09e, 0.72);
  const tSlip = lerp(T.s10s, T.s10e, 0.56);

  const HIT_STOPS = [
    { id: 'knight', t: tKnightHit, dur: 0.10 },
    { id: 'ninja', t: tNinjaHit, dur: 0.10 },
  ];

  const SHOCKS = [
    { t: lerp(T.s08s, T.s08e, 0.24), amp: 0.20, decay: 0.30 },
    { t: tKnightHit, amp: 0.42, decay: 0.45 },
    { t: tNinjaHit, amp: 0.36, decay: 0.40 },
    { t: tSlip, amp: 0.32, decay: 0.48 },
    { t: lerp(T.s10s, T.s10e, 0.85), amp: 0.26, decay: 0.60 },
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
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#74b4e8');
  scene.fog = new THREE.FogExp2('#8cc4e8', 0.008);
  const camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 320);

  // 3-Point Cinema Lighting
  const hemi = new THREE.HemisphereLight('#d4ebff', '#3a4a38', 0.95);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight('#fff0cc', 1.75);
  keyLight.position.set(16, 28, 22);
  keyLight.castShadow = true;
  const sm = FAST_SHADOW ? 512 : 1024;
  keyLight.shadow.mapSize.set(sm, sm);
  keyLight.shadow.camera.left = -24; keyLight.shadow.camera.right = 24;
  keyLight.shadow.camera.top = 24; keyLight.shadow.camera.bottom = -24;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#8ae8ff', 1.25);
  rimLight.position.set(-16, 16, -16);
  scene.add(rimLight);

  const accentLight = new THREE.PointLight('#ffe088', 3.5, 22, 1.4);
  accentLight.position.set(0, 5, -5);
  scene.add(accentLight);

  const texLoader = new THREE.TextureLoader();
  const loadPBR = (name, rx = 1, ry = 1) => {
    const t = texLoader.load(`/suite-tex/${name}`);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    return t;
  };

  // Load Poly Haven Real Sky + Photo Trees + Official Purrfect Harvest Game Cat PNG Emblems + King Sterling Portrait!
  const [nature, kingPortraitTex, ninjaPngTex, knightPngTex, tabbyPngTex] = await Promise.all([
    loadSuiteNature(texLoader),
    texLoader.loadAsync('/projects/blind-prince-part1/assets/textures/king_sterling_portrait.png').then((t) => { t.colorSpace = THREE.SRGBColorSpace; return t; }),
    texLoader.loadAsync('/PurrfectHarvest_Promo/Assets/Individual_PNGs/Cats/Ninja_Cat.png').then((t) => { t.colorSpace = THREE.SRGBColorSpace; return t; }),
    texLoader.loadAsync('/PurrfectHarvest_Promo/Assets/Individual_PNGs/Cats/Knight_Cat.png').then((t) => { t.colorSpace = THREE.SRGBColorSpace; return t; }),
    texLoader.loadAsync('/PurrfectHarvest_Promo/Assets/Individual_PNGs/Cats/Barn_Tabby.png').then((t) => { t.colorSpace = THREE.SRGBColorSpace; return t; }),
  ]);

  if (nature.sky) scene.environment = nature.sky;

  // Build Both Ultra-Detailed Worlds!
  const townSet = buildRoyalTownAndCastleSet(loadPBR, nature, kingPortraitTex);
  scene.add(townSet.group);
  const forestSet = buildForestWaterfallSet(loadPBR, nature);
  scene.add(forestSet.group);

  // Physics VFX Pool (with Official Game Cat PNG Emblems in the Summoner Circle!)
  const vfx = createPhysicsVFX(scene, { ninja: ninjaPngTex, knight: knightPngTex, tabby: tabbyPngTex });

  // Hero Props (Zero telekinesis — locked cleanly to hand sockets!)
  const oakStaff = buildOakGuideStaff3D(0.96);
  scene.add(oakStaff);
  const mercSword1 = buildMercSword3D(0.95);
  scene.add(mercSword1);
  const mercSword2 = buildMercSword3D(0.95);
  scene.add(mercSword2);
  const mercSword3 = buildMercSword3D(0.95);
  scene.add(mercSword3);

  // Load Sculpted Main Cast + 3 Hired Mercenaries!
  const gltfLoader = new GLTFLoader();
  const loadGLB = (url) => new Promise((res, rej) => gltfLoader.load(url, res, undefined, rej));
  const [garyGLB, zaraGLB, briggsGLB, rivalGLB, crownGLB] = await Promise.all([
    loadGLB('/assets/characters/gary_v3.glb'),
    loadGLB('/assets/characters/alchemist_zara_v3.glb'),
    loadGLB('/assets/characters/briggs_v3.glb'),
    loadGLB('/assets/characters/rival_mayor_v3.glb'),
    loadGLB('/assets/characters/emperor_crown_v3.glb'),
  ]);

  // 1. Crown Prince Gary (Mute & Blind — Option A serene pale misty sky-silver eyes + gold royal circlet + Sterling wrist scarf!)
  const gary = createGroundedRig(SkeletonUtils.clone(garyGLB.scene), {
    serene: imgCache.get('gary_blind_serene'),
    smile: imgCache.get('gary_blind_smile'),
    listen: imgCache.get('gary_blind_listen'),
    alert: imgCache.get('gary_blind_alert'),
    fall: imgCache.get('gary_blind_fall'),
  }, 0.56);
  // Hide modern headphones so Gary looks like a true Fantasy Crown Prince with a sleek golden circlet!
  gary.root.traverse((o) => { if (o.isMesh && /HP|Headphone/i.test(o.name)) o.visible = false; });
  if (gary.head) {
    const circ = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.06, 8, 22),
      new THREE.MeshStandardMaterial({ color: '#f6c838', roughness: 0.22, metalness: 0.86 })
    );
    circ.rotation.x = Math.PI / 2; circ.position.set(0, 1.38, 0.02); gary.head.add(circ);
  }
  if (gary.armL) {
    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.10, 8, 14),
      new THREE.MeshStandardMaterial({ color: '#d82234', roughness: 0.82 })
    );
    scarf.position.set(0, -1.22, 0); scarf.rotation.x = Math.PI / 2; gary.armL.add(scarf);
  }
  scene.add(gary.root);

  // 2. Cruel Stepmother Queen (Sculpted 3D Regal Hair + Gold Spiked Tiara + Crimson-Black Velvet Cape!)
  const stepmom = createGroundedRig(SkeletonUtils.clone(zaraGLB.scene), {
    fake_sweet: imgCache.get('stepmom_fake_sweet'),
    cold: imgCache.get('stepmom_cold'),
    cruel_smirk: imgCache.get('stepmom_cruel_smirk'),
  }, 0.58, { royalGown: '#3d1236' });
  const stepmomHair = upgradeStepmomQueen3D(stepmom);
  scene.add(stepmom.root);

  // 3. Stepbrother Briggs
  const briggs = createGroundedRig(SkeletonUtils.clone(briggsGLB.scene), {
    smug: imgCache.get('briggs_face_smug'),
    laugh: imgCache.get('briggs_face_laugh'),
  }, 0.56, { hidePattern: /Shears/i });
  scene.add(briggs.root);

  // 4. Three Hired Forest Mercenaries (Dark Hooded Cloaks + Masked Fierce Faces!)
  const mercFaces = { glare: imgCache.get('merc_mask_glare'), shock: imgCache.get('merc_mask_shock') };
  const merc1 = createGroundedRig(SkeletonUtils.clone(rivalGLB.scene), mercFaces, 0.62, {
    hidePattern: /Hoe|Scroll|Tie/i, darkCloak: '#2b303c',
  });
  buildMercenaryHood3D(merc1); scene.add(merc1.root);

  const merc2 = createGroundedRig(SkeletonUtils.clone(rivalGLB.scene), mercFaces, 0.59, {
    hidePattern: /Hoe|Scroll|Tie/i, darkCloak: '#352a2e',
  });
  buildMercenaryHood3D(merc2); scene.add(merc2.root);

  const merc3 = createGroundedRig(SkeletonUtils.clone(rivalGLB.scene), mercFaces, 0.60, {
    hidePattern: /Hoe|Scroll|Tie/i, darkCloak: '#24302c',
  });
  buildMercenaryHood3D(merc3); scene.add(merc3.root);

  // 5. OFFICIAL PURRFECT HARVEST GAME CATS (1:1 Voxel 3D Articulated — Barn Tabby, Ninja Cat, Knight Cat! ZERO Void Cat!)
  const barnTabby = buildGameCat3D('tabby', 0.72);
  scene.add(barnTabby.root);
  const ninjaCat = buildGameCat3D('ninja', 0.74);
  scene.add(ninjaCat.root);
  const knightCat = buildGameCat3D('knight', 0.80);
  scene.add(knightCat.root);

  // King Sterling's Royal Crown
  const crown = SkeletonUtils.clone(crownGLB.scene);
  crown.scale.setScalar(0.56);
  crown.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  scene.add(crown);

  // 2D Cinema Overlays + Subtle Mid-Story Subscribe Pop-Up + Precise Karaoke Captions!
  function draw2DOverlays(t, seg, segP, dissolveAmt, flashAmt, speedLines) {
    const vg = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.28, W / 2, H * 0.5, H * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(5,9,18,0.42)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    if (speedLines > 0.02) {
      ctx.save();
      ctx.strokeStyle = `rgba(130, 245, 255, ${speedLines * 0.44})`;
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
      ctx.fillStyle = `rgba(230, 252, 255, ${flashAmt * 0.60})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Subtle Mid-Story Animated Subscribe Pop-Up RIGHT AT PEAK FOREST CAT-DEFENSE CLIMAX (~66-72%)!
    drawSubtleSubscribePopup(ctx, t, tSubStart, 5.4);

    // Millisecond-Precise Karaoke Captions (Strictly BLANK during inter-scene pauses, ambush drop & end_hold!)
    if (seg.tag !== 'silence') {
      const activeChunk = chunks.find((ch) => t >= ch[0].start - 0.03 && t <= ch[ch.length - 1].end + 0.08);
      if (activeChunk) {
        ctx.save();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        const baseFs = 80;
        ctx.font = `900 ${baseFs}px "Lilita One", "Arial Black", sans-serif`;
        const gap = 19;
        const widths = activeChunk.map((w) => ctx.measureText(w.text).width);
        const totalW = widths.reduce((a, b) => a + b, 0) + gap * (activeChunk.length - 1);
        const sc = totalW > W - 140 ? (W - 140) / totalW : 1.0;

        let cx0 = W / 2 - (totalW * sc) / 2;
        const baseY = 1485;
        for (let i = 0; i < activeChunk.length; i++) {
          const w = activeChunk[i];
          const isAct = t >= w.start - 0.025 && t <= w.end + 0.05;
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
          ctx.fillStyle = isAct ? (seg.tag === 'climax' || seg.tag === 'waterfall' ? '#62f5ff' : '#ffe24d') : '#ffffff';
          ctx.fillText(w.text, cx, wy);
          cx0 += ww + gap * sc;
        }
        ctx.restore();
      }
    }

    // Part 2 Dramatic Cliffhanger Cinema Stamp strictly during silent end_hold!
    if (seg.id === 'end_hold') {
      drawPart2CliffhangerStamp(ctx, segP);
    }

    const edgeFade = clamp(1 - t / 0.30) + clamp((t - (DUR - 0.38)) / 0.38);
    const veil = clamp(Math.max(dissolveAmt, edgeFade));
    if (veil > 0.005) {
      ctx.fillStyle = `rgba(8, 12, 22, ${veil * 0.92})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function updateWorld(rawT, overrideCam = null, forceClean = false) {
    const hs = evalHitStop(rawT, HIT_STOPS);
    const t = hs.simT;
    const { seg, p } = getSeg(t);
    const id = seg.id;

    const dissolveAmt = Math.max(
      dissolvePulse(rawT, T.s04s, 0.24),
      dissolvePulse(rawT, T.s06s, 0.26)
    );
    const inForest = rawT >= T.s06s;

    vfx.resetFrame();
    gary.root.visible = true;
    stepmom.root.visible = false;
    briggs.root.visible = false;
    merc1.root.visible = false;
    merc2.root.visible = false;
    merc3.root.visible = false;
    barnTabby.root.visible = true;
    ninjaCat.root.visible = false;
    knightCat.root.visible = false;
    crown.visible = false;
    oakStaff.visible = true;
    mercSword1.visible = false;
    mercSword2.visible = false;
    mercSword3.visible = false;

    const gateOpen = (id === 's05') ? ease('easeInOutCubic', clamp(p * 1.4)) : (id === 's01' ? 0.35 : 0.0);
    townSet.updateTown(t, gateOpen);
    forestSet.updateForestWaterfall(t);

    // Story-Matched Atmospheric Sky & Lighting Moods!
    if (id === 's01' || id === 's02' || id === 's03') {
      // Bright Golden Fairytale Morning with Real Poly Haven HDRI Sky!
      scene.background = nature.sky || new THREE.Color('#78b8ec');
      scene.fog.color.set('#a8d4f0'); scene.fog.density = 0.0065;
      hemi.color.set('#e8f4ff'); hemi.groundColor.set('#466842'); hemi.intensity = 1.05;
      keyLight.color.set('#fff0c8'); keyLight.intensity = 1.75; keyLight.position.set(16, 28, 22);
      rimLight.color.set('#9ce4ff'); rimLight.intensity = 1.15;
      accentLight.position.set(0, 5, 2); accentLight.color.set('#ffe498'); accentLight.intensity = 3.0;
    } else if (id === 's04') {
      // Cool Shadowed Twilight Royal Throne Hall
      scene.background = new THREE.Color('#171930');
      scene.fog.color.set('#1b1d38'); scene.fog.density = 0.015;
      hemi.color.set('#8aa4e8'); hemi.groundColor.set('#221830'); hemi.intensity = 0.72;
      keyLight.color.set('#d4c8ff'); keyLight.intensity = 1.45; keyLight.position.set(8, 18, 12);
      rimLight.color.set('#c474ff'); rimLight.intensity = 1.45;
      accentLight.position.set(0, 5, -8); accentLight.color.set('#ffcf58'); accentLight.intensity = 4.5;
    } else if (id === 's05') {
      // Amber Dusk Castle Forest Gate
      scene.background = new THREE.Color('#3a3656');
      scene.fog.color.set('#584a64'); scene.fog.density = 0.012;
      hemi.color.set('#ffd4a8'); hemi.groundColor.set('#2c3028'); hemi.intensity = 0.85;
      keyLight.color.set('#ffba78'); keyLight.intensity = 1.65; keyLight.position.set(14, 14, 18);
      rimLight.color.set('#74c8b8'); rimLight.intensity = 1.15;
    } else if (id === 'drop_ambush') {
      // High-Tension Silent Forest Ambush Freeze
      scene.background = new THREE.Color('#0c181a');
      scene.fog.color.set('#102226'); scene.fog.density = 0.022;
      hemi.color.set('#6ca8b8'); hemi.groundColor.set('#101c16'); hemi.intensity = 0.62;
      keyLight.color.set('#cfe8f8'); keyLight.intensity = 1.45; keyLight.position.set(188, 18, 14);
      rimLight.color.set('#64f5ff'); rimLight.intensity = 2.0;
    } else if (inForest) {
      // Lush Sunbeam Emerald Forest -> Misty Roaring Thunder Falls Gorge!
      const isWf = (id === 's10' || id === 's11' || id === 'end_hold');
      scene.background = new THREE.Color(isWf ? '#1a3648' : '#244840');
      scene.fog.color.set(isWf ? '#244a5e' : '#2a564a');
      scene.fog.density = isWf ? 0.015 : 0.016;
      hemi.color.set(isWf ? '#a8e4ff' : '#c0f0cc'); hemi.groundColor.set('#1e3424'); hemi.intensity = 0.92;
      keyLight.color.set(isWf ? '#d4f2ff' : '#ffe6a8'); keyLight.intensity = 1.70;
      keyLight.position.set(192, 24, 16);
      rimLight.color.set('#68f5ff'); rimLight.intensity = 1.45;
      accentLight.position.set(180, 3.5, isWf ? -11 : 0);
      accentLight.color.set(isWf ? '#70e8ff' : '#ffe478'); accentLight.intensity = 4.2;
    }

    let camPos = [0, 4, 10], camLook = [0, 2, 0], camFov = 45;
    let flashAmt = hs.freeze * 0.55;
    let speedLines = 0.0;

    // =========================================================================
    // SCENE 1 (s01): AERIAL DRONE VIEW OF ROYAL TOWN ("In this town...")
    // =========================================================================
    if (id === 's01') {
      gary.pose(t, { x: 0, y: 0.12, z: 2.5, yaw: 0, seed: 1 });
      gary.setFace('serene');
      lockToSocket(oakStaff, gary.handSocketR, [0, 0.25, 0.15], [deg(82), 0, 0]);
      barnTabby.sit(t, -1.15, 0.12, 2.8, deg(15), 0.1);

      camPos = evalVec3([
        [T.s01s, -13.5, 25.0, 50.0],
        [lerp(T.s01s, T.s01e, 0.52), 5.5, 16.5, 31.0],
        [T.s01e, 0.0, 8.2, 16.5],
      ], t, true);
      camLook = evalVec3([
        [T.s01s, 0.0, 2.5, 22.0],
        [T.s01e, 0.0, 3.5, -2.0],
      ], t);
      camFov = 48;

    // =========================================================================
    // SCENE 2 (s02): DROP THE MC — MUTE & BLIND CROWN PRINCE GARY + BARN TABBY
    // =========================================================================
    } else if (id === 's02') {
      const wz = lerp(0.5, 4.2, ease('easeInOutSine', p));
      const dist = wz - 0.5;
      const tap = Math.sin(dist * 2.55) * 0.22;
      gary.pose(t, {
        x: 0.0, y: 0.12, z: wz, yaw: 0,
        walkDist: dist, strideAmp: 0.52,
        aRx: -0.95 + tap, aLx: -0.25, headX: deg(6), seed: 1,
      });
      gary.setFace(p > 0.65 ? 'smile' : 'serene');
      lockToSocket(oakStaff, gary.handSocketR, [0, 0.15, 0.12], [deg(76), 0, 0]);
      barnTabby.gallop(t, -1.15, 0.12, wz + 0.55, deg(12), dist * 1.15, false);

      camPos = evalVec3([
        [T.s02s, 1.4, 2.85, 7.6],
        [T.s02e, -0.4, 2.55, 9.6],
      ], t);
      camLook = [-0.15, 1.75, wz];
      camFov = 42;

    // =========================================================================
    // SCENE 3 (s03): ELABORATE HIDDEN GIFT — SILENT TOUCH & FINGER SNAP (Courtyard Reuse!)
    // =========================================================================
    } else if (id === 's03') {
      const snapP = ease('easeOutCubic', clamp((p - 0.45) / 0.22));
      gary.pose(t, {
        x: 0.15, y: 0.12, z: 3.6, yaw: deg(-18),
        crouch: lerp(0.55, 0.22, snapP), lean: deg(lerp(18, 6, snapP)),
        aLx: lerp(-1.15, -0.55, snapP), aRx: lerp(-0.55, -1.55, snapP),
        headX: deg(lerp(14, -4, snapP)), headY: deg(-12), seed: 1,
      });
      gary.setFace('smile');
      lockToSocket(oakStaff, gary.handSocketR, [0, 0.15, 0.12], [deg(74), 0, 0]);
      barnTabby.sit(t, -0.82, 0.12, 4.05, deg(48), 0.2);

      // Soft Summoner Shimmer + Ninja Cat & Knight Cat peeking out loyally!
      if (p > 0.48) {
        vfx.showSummonCircle(rawT, lerp(T.s03s, T.s03e, 0.48), [0.15, 0.12, 3.6], 3.2);
        const peek = ease('easeOutBack', clamp((p - 0.54) / 0.28));
        ninjaCat.sit(t, lerp(-3.2, -1.75, peek), 0.12, 2.15, deg(32), 0.15);
        knightCat.sit(t, lerp(3.2, 1.85, peek), 0.12, 2.15, deg(-32), 0.15);
      }

      camPos = evalVec3([
        [T.s03s, 0.8, 2.25, 8.6],
        [T.s03e, -0.35, 2.45, 9.8],
      ], t);
      camLook = [0.0, 1.48, 3.2];
      camFov = 44;

    // =========================================================================
    // SCENE 4 (s04): KING STERLING PASSES AWAY & CRUEL STEPMOTHER SCHEMES FOR BRIGGS!
    // =========================================================================
    } else if (id === 's04') {
      crown.visible = true;
      crown.position.set(townSet.crownPedPos[0], townSet.crownPedPos[1], townSet.crownPedPos[2]);
      crown.rotation.set(0, t * 0.45, 0);

      // Gentle blind Gary standing quietly to the left beneath King Sterling's portrait
      gary.pose(t, { x: -2.05, y: 0.12, z: -5.8, yaw: deg(24), headX: deg(12), aRx: -0.85, seed: 1 });
      gary.setFace('serene');
      lockToSocket(oakStaff, gary.handSocketR, [0, 0.15, 0.12], [deg(76), 0, 0]);
      barnTabby.sit(t, -2.85, 0.12, -5.2, deg(35), 0.25);

      // Cruel Stepmother Queen paces imperiously toward Briggs & points straight at Sterling's crown!
      stepmom.root.visible = true;
      const pace = ease('easeInOutSine', clamp(p * 1.35));
      const sx = lerp(-0.55, 0.25, pace);
      stepmom.pose(t, {
        x: sx, y: 0.12, z: -6.2, yaw: deg(lerp(-28, 16, pace)),
        walkDist: Math.abs(sx + 0.55) * 1.4, strideAmp: 0.45,
        aRx: lerp(-0.35, -1.35, ease('easeOutCubic', clamp((p - 0.35) / 0.4))),
        aLx: -0.35, headY: deg(lerp(-18, 12, pace)), seed: 2,
      });
      stepmom.setFace(p > 0.45 ? 'cruel_smirk' : 'cold');
      stepmomHair.updateHair(t, 0.08);

      // Smirking Briggs standing eagerly beside his mother right next to the golden crown!
      briggs.root.visible = true;
      briggs.pose(t, { x: 1.75, y: 0.12, z: -6.8, yaw: deg(-22), aRx: -0.55, aLx: -0.35, seed: 3 });
      briggs.setFace(p > 0.55 ? 'laugh' : 'smug');

      camPos = evalVec3([
        [T.s04s, -0.5, 3.1, 2.2],
        [T.s04e, 0.45, 2.8, 0.8],
      ], t);
      camLook = [0.15, 2.25, -7.2];
      camFov = 46;

    // =========================================================================
    // SCENE 5 (s05): STEPMOTHER'S DECEPTIVE TRAP AT CASTLE GATE (Reused Gate Baseline!)
    // =========================================================================
    } else if (id === 's05') {
      stepmom.root.visible = true;
      stepmom.pose(t, {
        x: -1.10, y: 0.12, z: 7.4, yaw: deg(56),
        lean: deg(8), aRx: -1.32, aLx: -1.05, headX: deg(6), seed: 2,
      });
      stepmom.setFace('fake_sweet');
      stepmomHair.updateHair(t, 0.06);

      gary.pose(t, {
        x: 0.55, y: 0.12, z: 7.6, yaw: deg(-45),
        aRx: -0.88, headY: deg(-18), headX: deg(4), seed: 1,
      });
      gary.setFace('listen');
      lockToSocket(oakStaff, gary.handSocketR, [0, 0.15, 0.12], [deg(76), 0, 0]);
      // Loyal Barn Tabby narrows eyes suspiciously at the cruel Stepmother!
      barnTabby.crouch(t, 1.45, 0.12, 8.2, deg(-65), 0.72);

      camPos = evalVec3([
        [T.s05s, 0.25, 2.55, 14.8],
        [T.s05e, -0.15, 2.45, 13.6],
      ], t);
      camLook = [-0.15, 1.85, 7.6];
      camFov = 44;

    // =========================================================================
    // SCENE 6 (s06): WALKING INTO HIGH-QUALITY DEEP POLY HAVEN FOREST!
    // =========================================================================
    } else if (id === 's06') {
      const wz = lerp(11.5, 3.8, ease('easeInOutSine', p));
      const dist = 11.5 - wz;
      const tap = Math.sin(dist * 2.55) * 0.24;
      gary.pose(t, {
        x: 180.0, y: 0.06, z: wz, yaw: deg(180),
        walkDist: dist, strideAmp: 0.56,
        aRx: -0.95 + tap, aLx: -0.25, headX: deg(4), seed: 1,
      });
      gary.setFace('listen');
      lockToSocket(oakStaff, gary.handSocketR, [0, 0.15, 0.12], [deg(76), 0, 0]);
      barnTabby.gallop(t, 181.05, 0.06, wz - 0.65, deg(170), dist * 1.18, false);
      vfx.emitDustBurst(t, lerp(T.s06s, T.s06e, 0.35), [180.0, 0.08, 8.8], 6, 1.5, '#8a8272', 0.55);

      camPos = evalVec3([
        [T.s06s, 182.2, 2.95, 5.2],
        [T.s06e, 178.4, 2.65, -2.4],
      ], t);
      camLook = [180.1, 1.95, wz];
      camFov = 48;

    // =========================================================================
    // SCENE 7 (s07) + HARD SILENCE DROP (drop_ambush): 3 HIRED MERCENARIES SURROUND GARY!
    // =========================================================================
    } else if (id === 's07' || id === 'drop_ambush') {
      const stepIn = id === 'drop_ambush' ? 1.0 : ease('easeOutCubic', clamp(p * 1.25));
      gary.pose(t, {
        x: 180.0, y: 0.06, z: -1.8, yaw: 0,
        crouch: id === 'drop_ambush' ? 0.14 : 0.0,
        aRx: -0.95, aLx: -0.55, headY: deg(id === 'drop_ambush' ? 16 : Math.sin(t * 2.5) * 18), seed: 1,
      });
      gary.setFace(id === 'drop_ambush' ? 'alert' : 'listen');
      lockToSocket(oakStaff, gary.handSocketR, [0, 0.15, 0.12], [deg(76), 0, 0]);
      barnTabby.crouch(t, 178.95, 0.06, -1.25, deg(22), id === 'drop_ambush' ? 1.0 : 0.85);

      // 3 Hooded Forest Mercenaries physically step out from behind the towering pine trees!
      merc1.root.visible = true; merc2.root.visible = true; merc3.root.visible = true;
      mercSword1.visible = true; mercSword2.visible = true; mercSword3.visible = true;

      const m1z = lerp(4.2, 1.2, stepIn);
      merc1.pose(t, { x: 180.1, y: 0.06, z: m1z, yaw: deg(180), walkDist: Math.abs(m1z - 4.2), aRx: -1.25, seed: 4 });
      merc1.setFace('glare');
      lockToSocket(mercSword1, merc1.handSocketR, [0, -0.05, 0.10], [deg(78), 0, 0]);

      const m2x = lerp(175.6, 178.1, stepIn);
      merc2.pose(t, { x: m2x, y: 0.06, z: -0.4, yaw: deg(115), walkDist: Math.abs(m2x - 175.6), aRx: -1.20, seed: 5 });
      merc2.setFace('glare');
      lockToSocket(mercSword2, merc2.handSocketR, [0, -0.05, 0.10], [deg(78), 0, 0]);

      const m3x = lerp(184.4, 182.1, stepIn);
      merc3.pose(t, { x: m3x, y: 0.06, z: -0.6, yaw: deg(-115), walkDist: Math.abs(m3x - 184.4), aRx: -1.20, seed: 6 });
      merc3.setFace('glare');
      lockToSocket(mercSword3, merc3.handSocketR, [0, -0.05, 0.10], [deg(78), 0, 0]);

      if (id === 's07') {
        camPos = evalVec3([
          [T.s07s, 180.5, 3.3, 8.2],
          [T.s07e, 179.4, 2.8, 6.4],
        ], t);
        camLook = [180.0, 1.85, -1.2];
        camFov = 48;
      } else {
        // 0.55s Hard Silence Drop: dramatic tight push on blind Gary's calm listening eyes & crouched Barn Tabby!
        camPos = evalVec3([
          [T.drop_ambushs, 179.8, 2.35, 2.9],
          [T.drop_ambushe, 179.85, 2.28, 2.25],
        ], t);
        camLook = [179.95, 2.05, -1.8];
        camFov = 36;
      }

    // =========================================================================
    // SCENE 8 (s08): BLIND DUCK + SUMMONER CIRCLE + NINJA CAT & KNIGHT CAT LEAP IN!
    // (Subtle Animated Subscribe Pop-Up glides cleanly across top-center here!)
    // =========================================================================
    } else if (id === 's08') {
      speedLines = p > 0.25 ? Math.sin(clamp((p - 0.25) / 0.75) * Math.PI) * 0.65 : 0;
      merc1.root.visible = true; merc2.root.visible = true; merc3.root.visible = true;
      mercSword1.visible = true; mercSword2.visible = true; mercSword3.visible = true;

      // Merc 1 slashes horizontally -> Blind Gary hears steel & drops into low athletic duck -> SNAPS LEFT FINGERS!
      const sw = merc1.evalSwingProfile(clamp(p / 0.45));
      merc1.pose(t, {
        x: 180.2, y: 0.06, z: 0.35, yaw: deg(172),
        lean: sw.lean, twist: sw.twist, crouch: sw.crouch, aRx: sw.armX, aLx: -0.45, seed: 4,
      });
      merc1.setFace(p > 0.60 ? 'shock' : 'glare');
      lockToSocket(mercSword1, merc1.handSocketR, [0, -0.05, 0.10], [deg(78), 0, 0]);

      merc2.pose(t, { x: 177.9, y: 0.06, z: -0.25, yaw: deg(112), aRx: -1.25, seed: 5 });
      merc2.setFace(p > 0.68 ? 'shock' : 'glare');
      lockToSocket(mercSword2, merc2.handSocketR, [0, -0.05, 0.10], [deg(78), 0, 0]);

      merc3.pose(t, { x: 182.2, y: 0.06, z: -1.1, yaw: deg(-110), aRx: -1.15, seed: 6 });
      merc3.setFace('glare');
      lockToSocket(mercSword3, merc3.handSocketR, [0, -0.05, 0.10], [deg(78), 0, 0]);

      const duck = Math.sin(clamp((p - 0.10) / 0.34) * Math.PI);
      const snap = ease('easeOutCubic', clamp((p - 0.42) / 0.18));
      gary.pose(t, {
        x: 180.0, y: 0.06, z: -2.05, yaw: 0,
        crouch: duck * 0.88 + 0.16, lean: deg(duck * 30),
        aRx: -0.95, aLx: lerp(-0.4, -1.72, snap), seed: 1,
      });
      gary.setFace('alert');
      lockToSocket(oakStaff, gary.handSocketR, [0, 0.15, 0.12], [deg(76), 0, 0]);
      barnTabby.crouch(t, 179.15, 0.06, -2.55, deg(18), 1.0);

      // Glowing 3D Summoner Circle (with real official Ninja_Cat & Knight_Cat PNG emblems!) erupts on the moss!
      const tSum = lerp(T.s08s, T.s08e, 0.44);
      vfx.showSummonCircle(rawT, tSum, [180.0, 0.08, -2.05], 2.4);

      if (rawT >= tSum) {
        const dtS = t - tSum;
        const fly = 0.72;
        if (dtS < fly) {
          knightCat.pounce(t, [180.6, 0.10, -1.6], [180.95, 0.08, -0.45], dtS, fly, 24.0, 0);
          ninjaCat.pounce(t, [179.4, 0.10, -1.6], [178.55, 0.08, -1.15], dtS, fly, 24.0, 0);
        } else {
          knightCat.crouch(t, 180.95, 0.08, -0.45, deg(-25), 1.0);
          ninjaCat.crouch(t, 178.55, 0.08, -1.15, deg(55), 1.0);
        }
        vfx.emitDustBurst(t, tSum + 0.05, [180.0, 0.10, -1.8], 10, 2.8, '#a8e8d8', 0.75);
      }

      camPos = evalVec3([
        [T.s08s, 178.2, 2.75, 5.4],
        [T.s08e, 181.6, 2.85, 5.8],
      ], t);
      camLook = [180.0, 1.85, -1.0];
      camFov = 48;

    // =========================================================================
    // SCENE 9 (s09): KNIGHT CAT STEEL HELM BASH + NINJA CAT BOULDER VAULT DISARM!
    // =========================================================================
    } else if (id === 's09') {
      speedLines = 0.55;
      merc1.root.visible = true; merc2.root.visible = true; merc3.root.visible = true;
      mercSword1.visible = true; mercSword2.visible = true; mercSword3.visible = true;
      knightCat.root.visible = true; ninjaCat.root.visible = true;

      // Blind Gary holds calm protective stance beside Barn Tabby
      gary.pose(t, { x: 180.0, y: 0.06, z: -3.2, yaw: 0, crouch: 0.18, aRx: -0.95, aLx: -1.45, seed: 1 });
      gary.setFace('alert');
      lockToSocket(oakStaff, gary.handSocketR, [0, 0.15, 0.12], [deg(76), 0, 0]);
      barnTabby.crouch(t, 179.35, 0.06, -3.55, deg(15), 0.95);

      // (A) KNIGHT CAT Heavy Armored Charge -> Slams Steel Helm into Merc 1's Sword Arm -> Sword Flies Out!
      const kGo = lerp(T.s09s, T.s09e, 0.08);
      const kLand = lerp(T.s09s, T.s09e, 0.62);
      if (t < kGo) {
        knightCat.crouch(t, 181.0, 0.08, -1.2, deg(-15), 1.0);
      } else if (t < tKnightHit) {
        knightCat.pounce(t, [181.0, 0.08, -1.2], [180.35, 1.85, 0.65], t - kGo, tKnightHit - kGo, 22.0, 0);
      } else if (t < kLand) {
        knightCat.pounce(t, [180.35, 1.85, 0.65], [181.35, 0.08, -0.8], t - tKnightHit, kLand - tKnightHit, 26.0, -1);
      } else {
        knightCat.crouch(t, 181.35, 0.08, -0.8, deg(-25), 0.85);
      }

      const m1Stag = ease('easeOutCubic', clamp((rawT - tKnightHit) / 0.55));
      merc1.pose(t, {
        x: 180.4 + m1Stag * 0.8, y: 0.06, z: 0.95 + m1Stag * 1.4, yaw: deg(172),
        lean: deg(-26 * m1Stag), kneel: m1Stag * 0.55, aRx: lerp(-1.35, -2.2, m1Stag), aRz: 0.85 * m1Stag, seed: 4,
      });
      merc1.setFace(rawT >= tKnightHit ? 'shock' : 'glare');
      if (rawT < tKnightHit) {
        lockToSocket(mercSword1, merc1.handSocketR, [0, -0.05, 0.10], [deg(78), 0, 0]);
      } else {
        const s1 = evalBallisticBounce({
          p0: [180.5, 1.85, 0.75], v0: [3.2, 4.4, 2.2], dt: rawT - tKnightHit,
          g: 26.0, floorY: 0.14, restitution: 0.36, friction: 0.55, omega: [7.5, 3.0, -8.5], maxBounces: 3,
        });
        mercSword1.position.set(s1.pos[0], s1.pos[1], s1.pos[2]);
        mercSword1.rotation.set(s1.rot[0], s1.rot[1], s1.rot[2]);
      }
      vfx.showClawSlash(rawT, tKnightHit, [180.4, 1.9, 0.65], deg(15), 1.35, '#ffe458', 0.35);
      vfx.emitSparkBurst(rawT, tKnightHit, [180.4, 1.9, 0.65], 16, 7.5, '#ffe458', 0.50);

      // (B) NINJA CAT Vaults Physically Off Mossy Granite Boulder -> Slashes Merc 2's Arm -> Sword Flies Out!
      const nBoul = lerp(T.s09s, T.s09e, 0.44);
      const nDive = lerp(T.s09s, T.s09e, 0.50);
      const nLand = lerp(T.s09s, T.s09e, 0.94);
      const bTop = forestSet.vaultBoulderTopWorld; // [177.15, 2.02, -1.8]
      if (t < nBoul) {
        ninjaCat.pounce(t, [178.4, 0.08, -1.2], bTop, t - T.s09s, nBoul - T.s09s, 24.0, 0);
      } else if (t < nDive) {
        ninjaCat.crouch(t, bTop[0], bTop[1], bTop[2], deg(78), 1.0);
      } else if (t < tNinjaHit) {
        ninjaCat.pounce(t, bTop, [178.65, 1.85, -0.35], t - nDive, tNinjaHit - nDive, 20.0, 0);
        vfx.emitDustBurst(t, nDive, bTop, 6, 1.4, '#a2b2a4', 0.45);
      } else if (t < nLand) {
        ninjaCat.pounce(t, [178.65, 1.85, -0.35], [178.8, 0.08, -2.2], t - tNinjaHit, nLand - tNinjaHit, 26.0, -1);
      } else {
        ninjaCat.crouch(t, 178.8, 0.08, -2.2, deg(20), 0.75);
      }

      const m2Stag = ease('easeOutCubic', clamp((rawT - tNinjaHit) / 0.45));
      merc2.pose(t, {
        x: 178.4 - m2Stag * 0.95, y: 0.06, z: -0.35 + m2Stag * 0.75, yaw: deg(110),
        lean: deg(-24 * m2Stag), aRx: lerp(-1.25, -2.1, m2Stag), seed: 5,
      });
      merc2.setFace(rawT >= tNinjaHit ? 'shock' : 'glare');
      if (rawT < tNinjaHit) {
        lockToSocket(mercSword2, merc2.handSocketR, [0, -0.05, 0.10], [deg(78), 0, 0]);
      } else {
        const s2 = evalBallisticBounce({
          p0: [178.6, 1.85, -0.3], v0: [-3.4, 4.2, 1.8], dt: rawT - tNinjaHit,
          g: 26.0, floorY: 0.14, restitution: 0.36, friction: 0.55, omega: [-7.0, 2.5, 8.0], maxBounces: 3,
        });
        mercSword2.position.set(s2.pos[0], s2.pos[1], s2.pos[2]);
        mercSword2.rotation.set(s2.rot[0], s2.rot[1], s2.rot[2]);
      }
      vfx.showClawSlash(rawT, tNinjaHit, [178.65, 1.85, -0.3], deg(-25), 1.35, '#62f5ff', 0.35);
      vfx.emitSparkBurst(rawT, tNinjaHit, [178.65, 1.85, -0.3], 14, 7.2, '#62f5ff', 0.48);

      // Merc 3 circles aggressively behind to flank toward the waterfall!
      merc3.pose(t, { x: lerp(182.2, 180.6, p), y: 0.06, z: lerp(-1.2, -5.8, p), yaw: deg(-145), walkDist: p * 5.0, aRx: -1.35, seed: 6 });
      merc3.setFace('glare');
      lockToSocket(mercSword3, merc3.handSocketR, [0, -0.05, 0.10], [deg(78), 0, 0]);

      camPos = evalVec3([
        [T.s09s, 179.8, 3.0, 6.2],
        [T.s09e, 180.2, 3.1, 5.2],
      ], t);
      camLook = [179.9, 1.75, -1.2];
      camFov = 48;

    // =========================================================================
    // SCENE 10 (s10) + s11 + end_hold: WET-MOSS SLIP & THUNDER FALLS WATERFALL CLIFFHANGER!
    // =========================================================================
    } else {
      merc3.root.visible = true; mercSword3.visible = true;
      ninjaCat.root.visible = true; knightCat.root.visible = true;

      const isCliffEnd = (id === 's11' || id === 'end_hold');
      const mLunge = id === 's10' ? ease('easeOutCubic', clamp(p / 0.46)) : 1.0;
      merc3.pose(t, {
        x: 180.4, y: 0.06, z: lerp(-6.6, -8.35, mLunge), yaw: deg(180),
        walkDist: mLunge * 2.0, lean: deg(16 * mLunge), aRx: lerp(-2.1, -0.35, mLunge), seed: 6,
      });
      merc3.setFace(isCliffEnd ? 'shock' : 'glare');
      lockToSocket(mercSword3, merc3.handSocketR, [0, -0.05, 0.10], [deg(78), 0, 0]);

      if (id === 's10' && rawT < tSlip) {
        // Blind Gary steps backward protecting Barn Tabby right onto the slick glistening wet moss (z = -9.95)!
        const bk = ease('easeOutCubic', clamp(p / 0.56));
        const gz = lerp(-8.2, -10.05, bk);
        gary.pose(t, {
          x: 180.0, y: 0.06, z: gz, yaw: 0,
          walkDist: Math.abs(gz - (-8.2)) * 1.4, crouch: 0.22,
          aRx: -0.95, aLx: -1.15, seed: 1,
        });
        gary.setFace('alert');
        lockToSocket(oakStaff, gary.handSocketR, [0, 0.15, 0.12], [deg(76), 0, 0]);
        barnTabby.crouch(t, 179.25, 0.06, gz + 0.55, deg(12), 1.0);
        ninjaCat.gallop(t, lerp(177.2, 178.4, bk), 0.06, lerp(-4.5, -8.2, bk), deg(165), bk * 4.5, true);
        knightCat.gallop(t, lerp(182.6, 181.6, bk), 0.06, lerp(-4.5, -8.2, bk), deg(-165), bk * 4.5, true);

        camPos = evalVec3([
          [T.s10s, 175.8, 3.2, -5.2],
          [tSlip, 175.2, 3.0, -9.2],
        ], t);
        camLook = [180.0, 1.65, -9.8];
        camFov = 50;
      } else {
        // REAL WET-MOSS SLIP -> CENTER-OF-MASS TILT -> NEWTONIAN WATERFALL PLUNGE -> SLOW-MOTION CLIFFHANGER!
        const rawDtFall = rawT - tSlip;
        // Dramatic cinematic slow-motion stretch once inside s11 & end_hold!
        const dtFall = rawDtFall < 1.85 ? rawDtFall : 1.85 + (rawDtFall - 1.85) * 0.22;

        // Real slip heel kick + backward plunge trajectory over Thunder Falls!
        const slipZ = -10.05 - dtFall * 2.55;
        const fallY = dtFall < 0.28
          ? 0.06 - dtFall * 0.25
          : 0.0 - 0.5 * 11.5 * Math.pow(dtFall - 0.28, 2);
        const tiltBack = -clamp(dtFall * 1.25, 0, 1.35); // Tilts backward heels-up!
        const windmill = Math.sin(dtFall * 16) * 0.75;

        gary.pose(t, {
          x: 180.0, y: fallY, z: slipZ, yaw: 0,
          pitch: tiltBack,
          aLx: -2.45 + windmill, aRx: -2.35 - windmill, aLz: 0.55, aRz: -0.55,
          lLx: -0.55 + windmill * 0.4, lRx: 0.35 - windmill * 0.4,
          headX: deg(-18), seed: 1,
        });
        gary.setFace('fall');

        // Oak Guide Staff slips physically from Gary's hand & clatters over the waterfall lip!
        const stFall = evalBallisticBounce({
          p0: [180.6, 1.45, -10.1], v0: [1.4, 2.2, -3.2], dt: dtFall,
          g: 16.0, floorY: -26.0, restitution: 0.3, friction: 0.6, omega: [6.5, 2.0, -5.0], maxBounces: 1,
        });
        oakStaff.position.set(stFall.pos[0], stFall.pos[1], stFall.pos[2]);
        oakStaff.rotation.set(stFall.rot[0], stFall.rot[1], stFall.rot[2]);

        // Loose wet cliff pebbles kicking off into Thunder Falls gorge + splash mist!
        vfx.emitCliffPebbles(rawT, tSlip, [180.0, 0.12, -10.2]);
        vfx.emitDustBurst(rawT, tSlip, [180.0, 0.15, -10.1], 10, 2.4, '#c2f0ff', 0.90);

        // Loyal Barn Tabby lunges desperately to the slick edge + Ninja Cat & Knight Cat rush to the cliff brink!
        barnTabby.crouch(t, 179.45, 0.06, -10.15, deg(172), 1.0);
        ninjaCat.crouch(t, 178.55, 0.06, -9.85, deg(155), 0.95);
        knightCat.crouch(t, 181.35, 0.06, -9.85, deg(-155), 0.95);

        if (id === 's10') {
          camPos = evalVec3([
            [tSlip, 175.2, 3.0, -9.2],
            [T.s10e, 176.2, Math.max(-6.5, fallY + 2.8), -16.8],
          ], rawT);
          camLook = [180.0, fallY + 1.4, slipZ];
          camFov = 52;
        } else {
          // Dramatic Cliffhanger Slow-Motion Freeze framing plunging Prince Gary inside roaring waterfall mist + 3 loyal cats above!
          camPos = evalVec3([
            [T.s11s, 176.4, fallY + 1.2, -17.2],
            [T.end_holde, 177.2, fallY - 0.8, -19.2],
          ], rawT);
          camLook = [180.0, fallY + 2.1, -13.2];
          camFov = 54;
        }
      }
    }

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
    if (!forceClean) draw2DOverlays(rawT, seg, p, dissolveAmt, flashAmt, speedLines);
  }

  window.SCENE_DUR = DUR;
  window.SCENE_SEGS = voData.segments;
  window.SUB_START = tSubStart;
  window.renderFrame = (t) => { updateWorld(clamp(t, 0, DUR - 0.001)); return true; };
  window.renderFrameJpg = (t, q = 0.90, overrideCam = null, forceClean = false) => {
    updateWorld(clamp(t, 0, DUR - 0.001), overrideCam, forceClean);
    return outCanvas.toDataURL('image/jpeg', q).slice(23);
  };

  updateWorld(0.5);
  window.SCENE_READY = true;
}

init().catch((e) => {
  window.SCENE_ERROR = String(e?.stack || e);
  console.error(e);
});
