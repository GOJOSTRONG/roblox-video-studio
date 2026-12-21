// In This Town: The Blind Cat Summoner Prince (Part 2) — Master 30 FPS Three.js Cinema Engine
// Features:
//   - 4.5s 'PART 1 RECAP' Cold-Open Waterfall Plunge Preview driving viewers back to Part 1
//   - Rocky Thunder Falls Basin Rescue (Option A Unconscious Mute/Blind Gary + Barn Tabby + Rugged Valley Tom)
//   - Spacious Hidden Valley Timber Cabin with STRICT 1-by-1 solo cat cutaways (Barn Tabby -> Ninja Cat -> Knight Cat)
//   - Physical Palm-to-Palm Tactile Sign Language with Golden Tactile Sparkle Aura
//   - 1 Month Later Coronation Night with 42 Floating Sky Lanterns, Stepmother Crocodile Tears + NEW Matte-Satin 3D Hair,
//     and Rival Prince Briggs's NEW Matte-Satin Sculpted 3D Hair beside King Sterling's Crown
//   - Strict 1-by-1 Official Elemental Cat Awakening: Lightning_Cat (stump shatter physics), Aurora_Spirit_Cat (neon trails + Subscribe pop-up),
//     and towering 1.55x Frost_Guardian_Cat
//   - 0.55s Hard Silence Drop + Coronation Archway Entrance + Blazing Royal Summoner Seal Part 3 Cliffhanger!

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { clamp, lerp, deg, ease, evalVec3, dissolvePulse } from './anim_engine.js';
import {
  evalHitStop, evalCameraShake, createGroundedRig,
  upgradeStepmomQueen3D, upgradeBriggsHair3D, upgradeValleyTom3D,
  buildRoyalCrown3D, buildSilkHandkerchief3D, buildOakGuideStaff3D, createPart2VFX,
} from './physics_anim.js';
import {
  loadSuiteNature, buildThunderBasinSet, buildValleyCabinSet,
  buildAwakeningCanyonSet, buildCoronationNightSet,
} from './html_world_gen.js';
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
    'gary_blind_unconscious', 'gary_blind_serene', 'gary_blind_smile', 'gary_blind_focus', 'gary_blind_smirk',
    'stepmom_fake_cry', 'stepmom_cruel_smirk', 'stepmom_shock',
    'tom_warm_beard', 'tom_gentle_smile', 'tom_proud',
    'briggs_smug', 'briggs_shock',
  ];
  await Promise.all(
    customList.map(async (k) => imgCache.set(k, await loadImg(`/projects/blind-prince-part2/assets/textures/${k}.png`)))
  );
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

/** Clean Audience-Facing 'PART 1 RECAP' Pill strictly during Cold-Open Flashback (s00)! */
function drawPart1RecapPill(ctx2, p) {
  const alpha = clamp(p * 6.0) * clamp((1 - p) * 6.0);
  if (alpha <= 0.01) return;
  const cx = W * 0.50, cy = 228;
  const pw = 340, ph = 64;
  ctx2.save();
  ctx2.globalAlpha = alpha;
  ctx2.translate(cx, cy);
  ctx2.fillStyle = 'rgba(14, 22, 40, 0.86)';
  ctx2.beginPath();
  ctx2.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2);
  ctx2.fill();
  ctx2.lineWidth = 3;
  ctx2.strokeStyle = '#ffe052';
  ctx2.stroke();
  ctx2.font = '800 32px "Lilita One", "Arial Black", sans-serif';
  ctx2.textAlign = 'center';
  ctx2.textBaseline = 'middle';
  ctx2.fillStyle = '#ffe052';
  ctx2.fillText('PART 1 RECAP', 0, 2);
  ctx2.restore();
}

/** Subtle Mid-Story Animated Subscribe Pop-Up (Top-Center Safe Zone y=235px)! */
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

  let btnScale = lerp(0.82, 1.0, clamp(enterP));
  if (clicked && clickDt < 0.35) btnScale *= 1.0 - Math.sin((clickDt / 0.35) * Math.PI) * 0.09;

  const cx = W * 0.50, cy = 235 + slideY, pw = 328, ph = 76;
  ctx2.save();
  ctx2.globalAlpha = clamp(alpha);
  ctx2.translate(cx, cy);
  ctx2.scale(btnScale, btnScale);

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

  ctx2.shadowColor = 'rgba(0,0,0,0.42)'; ctx2.shadowBlur = 18; ctx2.shadowOffsetY = 6;
  ctx2.fillStyle = clicked ? 'rgba(26, 32, 48, 0.90)' : 'rgba(228, 28, 42, 0.94)';
  ctx2.beginPath(); ctx2.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx2.fill();
  ctx2.shadowBlur = 0; ctx2.shadowOffsetY = 0;
  ctx2.lineWidth = 2.5;
  ctx2.strokeStyle = clicked ? 'rgba(255, 224, 96, 0.72)' : 'rgba(255, 255, 255, 0.36)';
  ctx2.stroke();

  if (!clicked) {
    ctx2.fillStyle = '#ffffff';
    ctx2.beginPath();
    ctx2.moveTo(-pw / 2 + 44, -14); ctx2.lineTo(-pw / 2 + 44, 14); ctx2.lineTo(-pw / 2 + 68, 0);
    ctx2.closePath(); ctx2.fill();
  } else {
    ctx2.save();
    ctx2.translate(-pw / 2 + 54, -2);
    ctx2.rotate(Math.sin(clickDt * 30) * Math.exp(-clickDt * 3.8) * 0.38);
    ctx2.fillStyle = '#ffd94d';
    ctx2.beginPath(); ctx2.arc(0, -4, 13, Math.PI, 0); ctx2.lineTo(16, 11); ctx2.lineTo(-16, 11); ctx2.closePath(); ctx2.fill();
    ctx2.beginPath(); ctx2.arc(0, 14, 4.5, 0, Math.PI * 2); ctx2.fill();
    ctx2.restore();
  }

  ctx2.font = '800 34px "Lilita One", "Arial Black", sans-serif';
  ctx2.textAlign = 'center'; ctx2.textBaseline = 'middle'; ctx2.fillStyle = '#ffffff';
  ctx2.fillText(clicked ? 'Subscribed' : 'Subscribe', 20, 2);

  if (dt > 0.45 && dt < 2.35) {
    const glide = ease('easeInOutCubic', clamp((dt - 0.45) / 1.05));
    const curFade = dt > 1.95 ? 1 - clamp((dt - 1.95) / 0.40) : clamp((dt - 0.45) / 0.25);
    const pressDip = (dt >= clickT && dt < clickT + 0.16) ? 6 : 0;
    ctx2.save();
    ctx2.globalAlpha = clamp(alpha * curFade);
    ctx2.translate(lerp(165, 58, glide), lerp(88, 12 + pressDip, glide));
    ctx2.fillStyle = '#ffffff'; ctx2.strokeStyle = '#0e1422'; ctx2.lineWidth = 4;
    ctx2.beginPath();
    ctx2.moveTo(0, 0); ctx2.lineTo(0, 34); ctx2.lineTo(9, 26); ctx2.lineTo(16, 39);
    ctx2.lineTo(22, 36); ctx2.lineTo(15, 23); ctx2.lineTo(26, 23);
    ctx2.closePath(); ctx2.fill(); ctx2.stroke();
    ctx2.restore();
  }
  ctx2.restore();
}

/** Audience-Facing Cinema Part 3 Cliffhanger Stamp strictly during silent end_hold! */
function drawPart3CliffhangerStamp(ctx2, p) {
  const a = ease('easeOutCubic', clamp(p * 2.6));
  const sc = lerp(1.16, 1.0, ease('easeOutQuart', clamp(p * 2.4)));
  ctx2.save();
  ctx2.globalAlpha = a;
  ctx2.translate(W / 2, 1475);
  ctx2.scale(sc, sc);
  ctx2.textAlign = 'center'; ctx2.textBaseline = 'middle'; ctx2.lineJoin = 'round';

  ctx2.font = '900 84px "Lilita One", "Arial Black", sans-serif';
  ctx2.fillStyle = 'rgba(0,0,0,0.82)'; ctx2.fillText('TO BE CONTINUED...', 5, 8);
  ctx2.lineWidth = 14; ctx2.strokeStyle = '#0b101d'; ctx2.strokeText('TO BE CONTINUED...', 0, 0);
  ctx2.fillStyle = '#ffe458'; ctx2.fillText('TO BE CONTINUED...', 0, 0);

  const bw = 460, bh = 66;
  ctx2.fillStyle = 'rgba(14, 24, 44, 0.88)';
  ctx2.beginPath(); ctx2.roundRect(-bw / 2, 62, bw, bh, 33); ctx2.fill();
  ctx2.lineWidth = 3; ctx2.strokeStyle = '#62f5ff'; ctx2.stroke();
  ctx2.font = '800 36px "Lilita One", "Arial Black", sans-serif';
  ctx2.fillStyle = '#ffffff'; ctx2.fillText('PART 3 COMING SOON', 0, 96);
  ctx2.restore();
}

async function init() {
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  await preloadAllFaces();

  const voData = await (await fetch('/projects/blind-prince-part2/assets/audio/vo-words.json')).json();
  const DUR = Number(voData.duration);
  const chunks = buildCaptionChunks(voData.words || []);
  const T = {};
  for (const s of voData.segments) { T[s.id + 's'] = s.start; T[s.id + 'e'] = s.end; }

  // Synchronized Key Impact, Awakening & Pop-Up Timestamps!
  const tLightSnap  = T.s05s + (T.s05e - T.s05s) * 0.44;
  const tLightSmash = T.s05s + (T.s05e - T.s05s) * 0.62;
  const tAuroraSnap = T.s06s + (T.s06e - T.s06s) * 0.24;
  const tSubStart   = T.s06s + 1.0; // Mid-story Subscribe Pop-Up right during Aurora Spirit Cat!
  const tFrostRise  = T.s07s + (T.s07e - T.s07s) * 0.28;
  const tCoroSnap   = T.s09s + (T.s09e - T.s09s) * 0.28;

  const HIT_STOPS = [
    { id: 'lightning_smash', t: tLightSmash, dur: 0.09 },
    { id: 'coronation_snap', t: tCoroSnap, dur: 0.08 },
  ];
  const SHOCKS = [
    { t: tLightSmash, amp: 0.44, decay: 0.46 },
    { t: tFrostRise + 0.15, amp: 0.36, decay: 0.55 },
    { t: tCoroSnap, amp: 0.52, decay: 0.60 },
  ];

  // Three.js Renderer
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(GL_W, GL_H, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = FAST_SHADOW ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#78b8ec');
  scene.fog = new THREE.FogExp2('#a8d4f0', 0.008);

  const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 220);

  const hemi = new THREE.HemisphereLight('#e4f2ff', '#3a4a3c', 0.95);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight('#fff2d4', 1.70);
  keyLight.position.set(16, 28, 22);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(FAST_SHADOW ? 512 : 1024, FAST_SHADOW ? 512 : 1024);
  keyLight.shadow.camera.near = 2; keyLight.shadow.camera.far = 90;
  keyLight.shadow.camera.left = -22; keyLight.shadow.camera.right = 22;
  keyLight.shadow.camera.top = 22; keyLight.shadow.camera.bottom = -22;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);
  scene.add(keyLight.target);

  const rimLight = new THREE.DirectionalLight('#7ce4ff', 1.20);
  rimLight.position.set(-14, 14, -18);
  scene.add(rimLight);
  const accentLight = new THREE.PointLight('#ffe488', 3.5, 24, 1.5);
  scene.add(accentLight);

  const texLoader = new THREE.TextureLoader();
  const loadPBR = (name, rx = 1, ry = 1) => {
    const t = texLoader.load(`/suite-tex/${name}`);
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    if (!name.includes('_n')) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  // Load Poly Haven HDRI Sky + Fast Fog-Lit Photo Trees + Official Elemental Game Cat PNGs!
  const nature = await loadSuiteNature(texLoader);
  if (nature.sky && !FAST_SHADOW) scene.environment = nature.sky;

  const gameCatPngMap = {};
  for (const [k, fname] of [
    ['lightning', 'Lightning_Cat.png'],
    ['aurora', 'Aurora_Spirit_Cat.png'],
    ['frost_guardian', 'Frost_Guardian_Cat.png'],
  ]) {
    try {
      const tx = await texLoader.loadAsync(`/PurrfectHarvest_Promo/Assets/Individual_PNGs/Cats/${fname}`);
      tx.colorSpace = THREE.SRGBColorSpace;
      gameCatPngMap[k] = tx;
    } catch {}
  }

  // Build All 4 Culled Worlds!
  const basinSet = buildThunderBasinSet(loadPBR, nature);
  const cabinSet = buildValleyCabinSet(loadPBR);
  const canyonSet = buildAwakeningCanyonSet(loadPBR, nature);
  const coroSet = buildCoronationNightSet(loadPBR, nature);
  scene.add(basinSet.group, cabinSet.group, canyonSet.group, coroSet.group);

  // Load Characters & Apply ALL THREE Matte-Satin Roblox 3D Hair Overhauls!
  const gltfLoader = new GLTFLoader();
  const [garyGlb, zaraGlb, briggsGlb, tomGlb] = await Promise.all([
    gltfLoader.loadAsync('/assets/characters/gary_v3.glb'),
    gltfLoader.loadAsync('/assets/characters/alchemist_zara_v3.glb'),
    gltfLoader.loadAsync('/assets/characters/briggs_v3.glb'),
    gltfLoader.loadAsync('/assets/characters/baker_tom_v3.glb'),
  ]);

  // 1. Option A Mute & Blind Crown Prince Gary (same as Part 1: hide headphones, gold circlet & Sterling red wrist scarf!)
  const gary = createGroundedRig(SkeletonUtils.clone(garyGlb.scene), {
    unconscious: imgCache.get('gary_blind_unconscious'),
    serene: imgCache.get('gary_blind_serene'),
    smile: imgCache.get('gary_blind_smile'),
    focus: imgCache.get('gary_blind_focus'),
    smirk: imgCache.get('gary_blind_smirk'),
  }, 0.56, { hidePattern: /HP|Headphone/i, skinColor: '#f7cfa8' });
  if (gary.armL) {
    const wristScarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.10, 8, 14),
      new THREE.MeshStandardMaterial({ color: '#d82234', roughness: 0.80 })
    );
    wristScarf.position.set(0, -1.22, 0); wristScarf.rotation.x = Math.PI / 2; gary.armL.add(wristScarf);
  }
  const circlet = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.06, 8, 22),
    new THREE.MeshStandardMaterial({ color: '#f6c838', roughness: 0.22, metalness: 0.86 })
  );
  circlet.rotation.x = Math.PI / 2; circlet.position.set(0, 1.38, 0.02);
  if (gary.head) gary.head.add(circlet);
  scene.add(gary.root);

  // 2. Cruel Stepmother Queen — BRAND-NEW Matte-Satin Layered 3D Hair + Seated Crown Overhaul!
  const stepmom = createGroundedRig(SkeletonUtils.clone(zaraGlb.scene), {
    fake_cry: imgCache.get('stepmom_fake_cry'),
    cruel_smirk: imgCache.get('stepmom_cruel_smirk'),
    shock: imgCache.get('stepmom_shock'),
  }, 0.60, { royalGown: '#2e1036', skinColor: '#f5d2be' });
  const stepmomHair = upgradeStepmomQueen3D(stepmom);
  scene.add(stepmom.root);

  // 3. Rival Prince Briggs — BRAND-NEW Matte-Satin Sculpted 3D Hair Overhaul!
  const briggs = createGroundedRig(SkeletonUtils.clone(briggsGlb.scene), {
    smug: imgCache.get('briggs_smug'),
    shock: imgCache.get('briggs_shock'),
  }, 0.59, { skinColor: '#f4cba8' });
  upgradeBriggsHair3D(briggs);
  scene.add(briggs.root);

  // 4. Rugged Valley Outcast Mister Tom — Chef Hat/Bowtie Stripped + Weathered Valley Hair, Beard & Cloak!
  const tom = createGroundedRig(SkeletonUtils.clone(tomGlb.scene), {
    warm: imgCache.get('tom_warm_beard'),
    gentle: imgCache.get('tom_gentle_smile'),
    proud: imgCache.get('tom_proud'),
  }, 0.61, { recolorTorso: '#4c3e2e', skinColor: '#e8ba94' });
  upgradeValleyTom3D(tom);
  scene.add(tom.root);

  // Props (King Sterling's Golden Crown, White Silk Handkerchief, Oak Staff for Recap!)
  const royalCrown = buildRoyalCrown3D(0.92); scene.add(royalCrown);
  const hanky = buildSilkHandkerchief3D(); scene.add(hanky);
  const oakStaff = buildOakGuideStaff3D(0.68); scene.add(oakStaff);

  // ALL 6 1:1 Official Purrfect Harvest 3D Game Cats (NO Singularity Void Cat!)
  const barnTabby    = buildGameCat3D('tabby', 0.72);
  const ninjaCat     = buildGameCat3D('ninja', 0.76);
  const knightCat    = buildGameCat3D('knight', 0.80);
  const lightningCat = buildGameCat3D('lightning', 0.82);
  const auroraCat    = buildGameCat3D('aurora', 0.84);
  const frostCat     = buildGameCat3D('frost_guardian', 1.54); // Towering Armored Ice-Lion Guardian!
  scene.add(barnTabby.root, ninjaCat.root, knightCat.root, lightningCat.root, auroraCat.root, frostCat.root);

  const vfx = createPart2VFX(scene, gameCatPngMap);

  function getSeg(t) {
    for (let i = 0; i < voData.segments.length; i++) {
      const s = voData.segments[i];
      if (t >= s.start && t <= s.end) return { seg: s, p: clamp((t - s.start) / Math.max(0.01, s.end - s.start)) };
    }
    for (let i = 0; i < voData.segments.length - 1; i++) {
      if (t > voData.segments[i].end && t < voData.segments[i + 1].start) return { seg: voData.segments[i], p: 1.0 };
    }
    return { seg: voData.segments[voData.segments.length - 1], p: 1.0 };
  }

  function draw2DOverlays(t, seg, segP, dissolveAmt, flashAmt, isRecap) {
    // Subtle flashback vignette tint strictly during s00 PART 1 RECAP!
    if (isRecap) {
      const vg = ctx.createRadialGradient(W / 2, H / 2, 320, W / 2, H / 2, 1180);
      vg.addColorStop(0, 'rgba(20, 42, 68, 0.0)');
      vg.addColorStop(1, 'rgba(10, 22, 42, 0.44)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
      drawPart1RecapPill(ctx, segP);
    }

    if (flashAmt > 0.01) {
      ctx.fillStyle = `rgba(220, 250, 255, ${flashAmt * 0.56})`;
      ctx.fillRect(0, 0, W, H);
    }

    // Subtle Mid-Story Animated Subscribe Pop-Up right during Aurora Spirit Cat awakening!
    drawSubtleSubscribePopup(ctx, t, tSubStart, 5.4);

    // Millisecond-Precise ALL-CAPS Lilita One Karaoke Captions (container-less, pure white -> active gold!)
    if (seg.tag !== 'silence') {
      const activeChunk = chunks.find((ch) => t >= ch[0].start - 0.03 && t <= ch[ch.length - 1].end + 0.08);
      if (activeChunk && activeChunk.length) {
        ctx.save();
        ctx.font = '900 84px "Lilita One", "Arial Black", sans-serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        const labels = activeChunk.map((w) => w.text.toUpperCase());
        const spW = ctx.measureText(' ').width * 2.15;
        const widths = labels.map((s) => ctx.measureText(s).width);
        const totalW = widths.reduce((a, b) => a + b, 0) + spW * (labels.length - 1);
        const scaleFit = totalW > 920 ? 920 / totalW : 1.0;

        let x = (W - totalW * scaleFit) / 2;
        const y = H * 0.745;
        for (let i = 0; i < activeChunk.length; i++) {
          const w = activeChunk[i];
          const isAct = t >= w.start - 0.025 && t <= w.end + 0.06;
          const sc = scaleFit * (isAct ? 1.11 : 1.0);
          const cx = x + (widths[i] * scaleFit) / 2;
          const wy = y - (isAct ? 5 : 0);
          ctx.save();
          ctx.translate(cx, wy); ctx.scale(sc, sc);
          ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 7;
          ctx.lineWidth = 18; ctx.strokeStyle = '#0d0b10';
          ctx.strokeText(labels[i], -widths[i] / 2, 0);
          ctx.shadowColor = 'transparent';
          ctx.fillStyle = isAct ? '#ffe640' : '#ffffff';
          ctx.fillText(labels[i], -widths[i] / 2, 0);
          ctx.restore();
          x += widths[i] * scaleFit + spW * scaleFit;
        }
        ctx.restore();
      }
    }

    if (seg.id === 'end_hold') drawPart3CliffhangerStamp(ctx, segP);

    const edgeFade = clamp(1 - t / 0.25) + clamp((t - (DUR - 0.38)) / 0.38);
    const veil = clamp(Math.max(dissolveAmt, edgeFade));
    if (veil > 0.005) {
      ctx.fillStyle = `rgba(8, 12, 22, ${veil * 0.92})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // Smooth Aurora Spirit Cat canyon figure-8 glide path helper!
  function evalAuroraCanyonPath(tau) {
    const dt = clamp((tau - tAuroraSnap) / 6.2, 0, 1.3);
    const ang = -Math.PI * 0.75 + dt * Math.PI * 2.15;
    const x = 180 + Math.sin(ang) * 4.55;
    const z = -2.2 + Math.cos(ang) * 2.65;
    const y = 0.25 + Math.sin(dt * Math.PI * 2) * 0.35;
    return [x, y, z];
  }

  function updateWorld(rawT, overrideCam = null, forceClean = false) {
    const hs = evalHitStop(rawT, HIT_STOPS);
    const t = hs.simT;
    const { seg, p } = getSeg(t);
    const id = seg.id;

    const dissolveAmt = Math.max(
      dissolvePulse(rawT, T.s01s, 0.22),
      dissolvePulse(rawT, T.s02s, 0.24),
      dissolvePulse(rawT, T.s04s, 0.24),
      dissolvePulse(rawT, T.s05s, 0.24)
    );

    // Performance-critical active-world visibility culling!
    const inBasin  = (id === 's00' || id === 's01');
    const inCabin  = (id === 's02' || id === 's03');
    const inCanyon = (id === 's05' || id === 's06' || id === 's07');
    const inCoro   = (id === 's04' || id === 'drop_coronation' || id === 's08' || id === 's09' || id === 's10' || id === 'end_hold');

    basinSet.group.visible = inBasin;
    cabinSet.group.visible = inCabin;
    canyonSet.group.visible = inCanyon;
    coroSet.group.visible = inCoro;

    if (inBasin) basinSet.updateBasin(t);
    if (inCabin) cabinSet.updateCabin(t);
    if (inCanyon) {
      const fAlpha = id === 's07' ? ease('easeOutBack', clamp((rawT - tFrostRise) / 0.85)) : 0;
      canyonSet.updateCanyon(rawT, id === 's05' ? tLightSmash : 999, fAlpha);
    }
    if (inCoro) coroSet.updateCoronation(t);

    vfx.resetFrame();
    gary.root.visible = false;
    stepmom.root.visible = false;
    briggs.root.visible = false;
    tom.root.visible = false;
    barnTabby.root.visible = false;
    ninjaCat.root.visible = false;
    knightCat.root.visible = false;
    lightningCat.root.visible = false;
    auroraCat.root.visible = false;
    frostCat.root.visible = false;
    royalCrown.visible = false;
    hanky.visible = false;
    oakStaff.visible = false;

    // World-Matched Atmospheric Lighting & Shadow Anchor!
    if (inBasin) {
      scene.background = nature.sky || new THREE.Color('#6ca8cc');
      scene.fog.color.set(id === 's00' ? '#244a5e' : '#8ec4dc');
      scene.fog.density = id === 's00' ? 0.015 : 0.0085;
      hemi.color.set('#d8f4ff'); hemi.groundColor.set('#2c4448'); hemi.intensity = 0.98;
      keyLight.color.set('#fff2d6'); keyLight.intensity = 1.65;
      keyLight.position.set(14, 28, 18); keyLight.target.position.set(0, 0, 2);
      rimLight.color.set('#7ae8ff'); rimLight.intensity = 1.35;
      accentLight.position.set(0, 4.5, 4.5); accentLight.color.set('#d8f6ff'); accentLight.intensity = 2.8;
    } else if (inCabin) {
      scene.background = new THREE.Color('#281a12');
      scene.fog.color.set('#301e14'); scene.fog.density = 0.012;
      hemi.color.set('#ffe4be'); hemi.groundColor.set('#382214'); hemi.intensity = 0.88;
      keyLight.color.set('#ffcf8c'); keyLight.intensity = 1.35;
      keyLight.position.set(96, 12, 10); keyLight.target.position.set(90, 1.5, -1);
      rimLight.color.set('#ff9e4a'); rimLight.intensity = 1.25;
      accentLight.position.set(91, 3.6, 1.8); accentLight.color.set('#ffdc9c'); accentLight.intensity = 3.2;
    } else if (inCanyon) {
      scene.background = nature.sky || new THREE.Color('#84c4f4');
      scene.fog.color.set('#b8dcf0'); scene.fog.density = 0.0065;
      hemi.color.set('#f2f8ff'); hemi.groundColor.set('#4c6840'); hemi.intensity = 1.05;
      keyLight.color.set('#fff0c4'); keyLight.intensity = 1.80;
      keyLight.position.set(194, 28, 18); keyLight.target.position.set(180, 1, 0);
      rimLight.color.set('#72f2ff'); rimLight.intensity = 1.30;
      accentLight.position.set(180, 3.8, 0); accentLight.color.set('#ffe468'); accentLight.intensity = 2.8;
    } else {
      // Rich Starlit Sapphire Coronation Night!
      scene.background = new THREE.Color('#0c1430');
      scene.fog.color.set('#142044'); scene.fog.density = 0.0085;
      hemi.color.set('#7ca2e8'); hemi.groundColor.set('#181c30'); hemi.intensity = 0.78;
      keyLight.color.set('#ffdf9c'); keyLight.intensity = 1.55;
      keyLight.position.set(278, 22, 16); keyLight.target.position.set(270, 1.5, 0);
      rimLight.color.set('#68dcff'); rimLight.intensity = 1.40;
      accentLight.position.set(270, 4.5, 4); accentLight.color.set('#ffd268'); accentLight.intensity = 4.2;
    }

    let camPos = [0, 4, 12], camLook = [0, 2, 0], camFov = 46;
    let flashAmt = 0;

    // =========================================================================
    // COLD OPEN (s00): 4.5s PART 1 RECAP — WET-MOSS SLIP & THUNDER FALLS PLUNGE!
    // =========================================================================
    if (id === 's00') {
      gary.root.visible = true; oakStaff.visible = true; barnTabby.root.visible = true;
      const fallU = ease('easeInCubic', clamp((p - 0.16) / 0.84));
      const fallY = lerp(20.1, 6.2, fallU);
      const fallZ = lerp(-12.6, -9.8, clamp(p * 1.4));
      const tilt = lerp(0.15, 1.25, clamp(p * 1.6));
      const wm = Math.sin(t * 16) * 0.7;

      gary.pose(t, {
        x: 0.0, y: fallY, z: fallZ, yaw: 0, pitch: -tilt,
        aLx: -2.4 + wm, aRx: -2.3 - wm, aLz: 0.5, aRz: -0.5, lLx: -0.5, lRx: 0.35, seed: 1,
      });
      gary.setFace('focus');
      oakStaff.position.set(0.95 + Math.sin(t * 2) * 0.3, fallY + 2.1, fallZ + 0.4);
      oakStaff.rotation.set(t * 4.2, t * 2.1, -t * 3.2);
      barnTabby.sit(t, -0.9, 20.1, -13.1, deg(10), 1.0);

      camPos = evalVec3([
        [T.s00s, -2.4, 21.6, -5.2],
        [T.s00e, 2.2, fallY + 2.2, -1.8],
      ], t);
      camLook = [0.0, fallY + 1.4, fallZ];
      camFov = 54;

    // =========================================================================
    // SCENE 1 (s01): ROCKY THUNDER FALLS BASIN — UNCONSCIOUS GARY RESCUED BY TOM!
    // =========================================================================
    } else if (id === 's01') {
      gary.root.visible = true; barnTabby.root.visible = true; tom.root.visible = true;

      // Shot 1A (0..0.46): Unconscious Gary lying on flat wet stones while Barn Tabby nudges his sleeve!
      // Shot 1B (0.46..1.0): Rugged Mister Tom rushes in, kneels & lifts Gary gently from the water!
      const tomRun = ease('easeOutCubic', clamp((p - 0.34) / 0.30));
      const liftU  = ease('easeInOutCubic', clamp((p - 0.68) / 0.28));

      // Gary lying on flat shore stone (pitch = -90 deg lying on back -> gently propped up as Tom lifts him!)
      gary.pose(t, {
        x: 0.0, y: lerp(0.54, 1.05, liftU), z: lerp(4.2, 4.9, liftU),
        yaw: deg(-18), pitch: lerp(deg(-84), deg(-34), liftU),
        aLx: lerp(-0.35, -0.8, liftU), aRx: 0.28, aLz: 0.35, aRz: -0.35, seed: 1,
      });
      gary.setFace('unconscious');

      // Loyal Barn Tabby pawing urgently at Gary's crimson-scarf sleeve!
      const nudge = Math.sin(t * 7.5) * 0.14;
      barnTabby.sit(t, -1.05 + nudge * (1 - liftU), 0.15, 4.45, deg(68), 0.72);

      // Rugged Valley Outcast Mister Tom hurries in from right bank -> kneels beside Gary -> lifts him safely!
      const tomX = lerp(5.4, 1.18, tomRun);
      const tomZ = lerp(6.8, 4.55, tomRun);
      const tomKneel = ease('easeInOutCubic', clamp((p - 0.56) / 0.18));
      tom.pose(t, {
        x: tomX, y: 0.10, z: tomZ, yaw: deg(-82),
        walkDist: p < 0.62 ? tomRun * 5.2 : null,
        kneel: tomKneel * (1 - liftU * 0.45),
        lean: tomKneel * 0.28,
        aLx: lerp(0, -1.25, tomKneel), aRx: lerp(0, -1.25, tomKneel), seed: 4,
      });
      tom.setFace('warm');

      if (p < 0.46) {
        camPos = evalVec3([
          [T.s01s, -1.6, 2.35, 9.6],
          [T.s01s + (T.s01e - T.s01s) * 0.46, -0.8, 2.05, 8.2],
        ], t);
        camLook = [-0.2, 1.25, 2.6];
        camFov = 48;
      } else {
        camPos = evalVec3([
          [T.s01s + (T.s01e - T.s01s) * 0.46, 0.8, 2.55, 10.6],
          [T.s01e, 0.4, 2.35, 9.2],
        ], t);
        camLook = [0.4, 1.55, 3.8];
        camFov = 48;
      }

    // =========================================================================
    // SCENE 2 (s02): TOM'S SPACIOUS VALLEY SHELTER — STRICT 1-BY-1 CAT CUTAWAYS!
    // =========================================================================
    } else if (id === 's02') {
      // Generous open timber cabin: NEVER pack all cats in one frame!
      // Beat A (0..0.44): Gary wakes up slowly on cot + Barn_Tabby curled solo beside him!
      // Beat B (0.44..0.72): SOLO Ninja_Cat perched on high overhead oak beam!
      // Beat C (0.72..1.00): SOLO Knight_Cat standing proud guard at open timber doorway!
      gary.root.visible = true;
      barnTabby.root.visible = true;
      ninjaCat.root.visible = true;
      knightCat.root.visible = true;

      const wakeU = ease('easeOutCubic', clamp(p / 0.36));
      gary.pose(t, {
        x: 92.6, y: 1.04, z: -3.25, yaw: deg(-18),
        sit: 1.0, lean: lerp(deg(-36), deg(4), wakeU),
        aLx: -0.55, aRx: -0.45, headY: Math.sin(t * 1.4) * 0.14, seed: 1,
      });
      gary.setFace(p < 0.14 ? 'unconscious' : 'serene');

      // SOLO Barn Tabby nestled right beside Gary on the warm quilt!
      barnTabby.sit(t, 91.55, 1.05, -2.95, deg(48), 0.18);
      // SOLO Ninja Cat perched high up on the thick oak timber beam!
      ninjaCat.sit(t, 89.4, 4.59, -3.55, deg(14), 0.25);
      // SOLO Knight Cat standing guard cleanly at the open sunlit cabin doorway!
      knightCat.sit(t, 82.7, 0.02, 1.6, deg(88), 0.32);

      if (p < 0.44) {
        camPos = evalVec3([
          [T.s02s, 91.2, 2.75, 1.8],
          [T.s02s + (T.s02e - T.s02s) * 0.44, 91.8, 2.55, 0.6],
        ], t);
        camLook = [92.2, 2.15, -3.2];
        camFov = 42;
      } else if (p < 0.72) {
        // CLEAN 1-BY-1 SOLO SHOT: Ninja_Cat on high overhead timber beam!
        camPos = [89.4 + Math.sin(t * 0.9) * 0.35, 5.45, 0.25];
        camLook = [89.4, 5.10, -3.55];
        camFov = 38;
      } else {
        // CLEAN 1-BY-1 SOLO SHOT: Knight_Cat standing guard at cabin doorway!
        camPos = [86.8, 1.65, 2.55];
        camLook = [82.7, 0.95, 1.60];
        camFov = 40;
      }

    // =========================================================================
    // SCENE 3 (s03): TACTILE SIGN LANGUAGE & TRUE UNDERSTANDING (EMOTIONAL CORE!)
    // =========================================================================
    } else if (id === 's03') {
      gary.root.visible = true; tom.root.visible = true; barnTabby.root.visible = true;
      const understandU = ease('easeOutCubic', clamp((p - 0.56) / 0.25));
      const signWave = Math.sin(t * 4.8) * 0.14;

      // Gary sitting on warm hearth rug facing right toward kneeling Mister Tom
      gary.pose(t, {
        x: 89.05, y: 0.04, z: 0.60, yaw: deg(88),
        kneel: 0.85, lean: 0.10,
        aLx: -1.18 + signWave * 0.35, aRx: -1.18 - signWave * 0.35,
        aLz: 0.16, aRz: -0.16, headX: deg(6), seed: 1,
      });
      gary.setFace(p < 0.54 ? 'serene' : 'smile');

      // Rugged Mister Tom kneeling directly face-to-face with physical palm-to-palm hand contact!
      tom.pose(t, {
        x: 90.75, y: 0.04, z: 0.60, yaw: deg(-88),
        kneel: 0.92, lean: 0.14,
        aLx: -1.24 - signWave * 0.55, aRx: -1.24 + signWave * 0.55,
        aLz: 0.18, aRz: -0.18, headX: deg(8), seed: 4,
      });
      tom.setFace('gentle');

      // Barn Tabby resting calmly far aside so hands & faces stay 100% uncluttered!
      barnTabby.sit(t, 88.0, 0.04, -1.6, deg(38), 0.05);

      // Warm glowing golden Tactile Sign Language aura pulsing right where their palms meet!
      const palmMid = [89.90, 1.38, 0.62];
      vfx.showTactileSignGlow(t, palmMid, 0.45 + ease('easeOutCubic', clamp(p * 2.2)) * 0.55);

      if (p < 0.46) {
        // Warm intimate two-shot framing Tom & Gary kneeling face-to-face with glowing joined palms!
        camPos = evalVec3([
          [T.s03s, 89.95, 2.25, 5.2],
          [T.s03s + (T.s03e - T.s03s) * 0.46, 89.90, 1.95, 4.1],
        ], t);
        camLook = [89.90, 1.68, 0.55];
        camFov = 42;
      } else if (p < 0.72) {
        // Tight emotional close-up on their glowing joined palms + Tom's warm bearded face!
        camPos = [89.35, 1.72, 3.15];
        camLook = [90.10, 1.55, 0.58];
        camFov = 36;
      } else {
        // Radiant close-up on blind & mute Prince Gary smiling warmly — finally understood!
        camPos = [91.45, 2.02, 2.95];
        camLook = [89.05, 1.92, 0.60];
        camFov = 34;
      }

    // =========================================================================
    // SCENE 4 (s04): 1 MONTH LATER — CORONATION NIGHT, CROCODILE TEARS & BRIGGS'S NEW HAIR!
    // =========================================================================
    } else if (id === 's04') {
      stepmom.root.visible = true; briggs.root.visible = true;
      royalCrown.visible = true; hanky.visible = true;
      stepmomHair.updateHair(t, 0.05);

      const dab = Math.sin(t * 4.5) * 0.16;
      // Stepmother Queen center stage pretending to grieve & wipe fake crocodile tears!
      stepmom.pose(t, {
        x: 269.4, y: 0.80, z: -7.9, yaw: deg(8),
        aRx: -1.95 + dab, aRz: 0.25, aLx: -0.75 + Math.sin(t * 2.1) * 0.18,
        headX: deg(6), headY: Math.sin(t * 1.4) * 0.18, seed: 2,
      });
      stepmom.setFace('fake_cry');
      lockToSocket(hanky, stepmom.handSocketR, [0, -0.05, 0.15], [0, 0, deg(24)]);

      // Rival Prince Briggs (rocking his brand-new sculpted 3D hair!) smirking greedily beside the Crown Pedestal!
      briggs.pose(t, {
        x: 271.15, y: 0.80, z: -7.75, yaw: deg(-16),
        aRx: -0.68 + Math.sin(t * 2.4) * 0.12, aLx: -0.18, headY: deg(-8), seed: 3,
      });
      briggs.setFace('smug');

      // King Sterling's Golden Crown gleaming on the velvet pedestal right next to Briggs!
      royalCrown.position.set(271.8, 2.18, -7.8);
      royalCrown.rotation.set(0, t * 0.45, 0);

      if (p < 0.28) {
        // Sweeping Starlit Coronation Night Establishing Shot over floating lanterns!
        camPos = evalVec3([
          [T.s04s, 270.0, 9.2, 16.5],
          [T.s04s + (T.s04e - T.s04s) * 0.28, 270.0, 4.6, 4.2],
        ], t);
        camLook = [270.0, 2.6, -7.8];
        camFov = 50;
      } else if (p < 0.68) {
        // Clean Medium Close-Up on Stepmother's Crocodile Tears + NEW Matte-Satin 3D Hair & Crown!
        camPos = evalVec3([
          [T.s04s + (T.s04e - T.s04s) * 0.28, 269.6, 3.25, -2.8],
          [T.s04s + (T.s04e - T.s04s) * 0.68, 269.4, 3.20, -3.5],
        ], t);
        camLook = [269.45, 2.85, -7.9];
        camFov = 38;
      } else {
        // Clean Showcase Pan onto Rival Prince Briggs's NEW Sculpted 3D Hair + Smug Smirk beside Crown!
        camPos = evalVec3([
          [T.s04s + (T.s04e - T.s04s) * 0.68, 270.6, 3.20, -3.4],
          [T.s04e, 271.25, 3.10, -3.6],
        ], t);
        camLook = [271.25, 2.75, -7.75];
        camFov = 36;
      }

    // =========================================================================
    // SCENE 5 (s05): AWAKENING 1-BY-1 — LIGHTNING CAT SHATTERS PINE STUMP!
    // =========================================================================
    } else if (id === 's05') {
      gary.root.visible = true; tom.root.visible = true;
      const snapped = rawT >= tLightSnap;
      lightningCat.root.visible = snapped;

      // Tom taps crisp tactile cue into Gary's left hand, then steps back proudly!
      const cueBack = ease('easeOutCubic', clamp((p - 0.28) / 0.22));
      tom.pose(t, {
        x: lerp(178.75, 176.8, cueBack), y: 0.04, z: lerp(2.2, 3.2, cueBack), yaw: deg(54),
        aRx: lerp(-1.25, -0.35, cueBack), seed: 4,
      });
      tom.setFace('proud');
      if (p < 0.30) vfx.showTactileSignGlow(t, [179.35, 1.85, 2.15], 1 - p / 0.30);

      // Blind Prince Gary lifts chin, raises right hand & SNAPS cleanly!
      const snapRaise = ease('easeOutCubic', clamp((rawT - (tLightSnap - 0.65)) / 0.65));
      gary.pose(t, {
        x: 180.0, y: 0.04, z: 2.1, yaw: deg(180),
        crouch: snapped ? 0.14 : 0.04,
        aRx: lerp(-0.3, -1.75, snapRaise), aLx: lerp(-0.95, -0.25, cueBack), seed: 1,
      });
      gary.setFace('focus');

      if (snapped) {
        vfx.showSummonSeal(rawT, tLightSnap, [180.0, 0.04, 1.2], {
          dur: 2.1, scale: 1.05, primaryColor: '#ffee22', secondaryColor: '#22f2ff', emblemKey: 'lightning',
        });
        // SOLO 1:1 Lightning_Cat supersonic dash straight through the pine stump at (180, 0.85, -2.8)!
        const flightDur = tLightSmash - tLightSnap;
        const dtL = rawT - tLightSnap;
        if (dtL < flightDur) {
          lightningCat.pounce(t, [180.0, 0.2, 0.9], [180.0, 0.85, -2.8], dtL, flightDur, 16.0);
        } else {
          const postU = ease('easeOutQuart', clamp((rawT - tLightSmash) / 0.75));
          lightningCat.sit(t, lerp(180.0, 180.35, postU), 0.04, lerp(-3.2, -5.2, postU), deg(16), 0.95);
        }
        vfx.emitSparkBurst(rawT, tLightSmash, [180.0, 1.05, -2.8], 18, 8.8, '#ffee22', 0.65);
        vfx.emitSparkBurst(rawT, tLightSmash, [180.0, 1.05, -2.8], 12, 6.8, '#22f2ff', 0.58);
        vfx.emitDustBurst(rawT, tLightSmash, [180.0, 0.35, -2.8], 10, 3.2, '#d8c8a8', 0.85);
        if (rawT >= tLightSmash && rawT < tLightSmash + 0.14) flashAmt = 1 - (rawT - tLightSmash) / 0.14;
      }

      if (!snapped) {
        camPos = [179.4, 2.55, 7.6];
        camLook = [179.6, 1.95, 1.8];
        camFov = 44;
      } else {
        // Wide dynamic 1-by-1 action framing showing Lightning_Cat smashing the stump into bouncing splinters!
        camPos = evalVec3([
          [tLightSnap, 183.8, 2.95, 4.2],
          [tLightSmash, 183.4, 2.45, 0.8],
          [T.s05e, 182.8, 2.35, -0.8],
        ], rawT);
        camLook = [180.0, 1.15, -2.9];
        camFov = 48;
      }

    // =========================================================================
    // SCENE 6 (s06): AWAKENING 1-BY-1 — AURORA SPIRIT CAT + MID-STORY SUBSCRIBE POP-UP!
    // =========================================================================
    } else if (id === 's06') {
      gary.root.visible = true;
      const awakeA = rawT >= tAuroraSnap;
      auroraCat.root.visible = awakeA;

      gary.pose(t, {
        x: 180.0, y: 0.04, z: 3.4, yaw: deg(180),
        aRx: awakeA ? -1.68 : -0.65, aLx: -0.35, headX: deg(-6), seed: 1,
      });
      gary.setFace('focus');

      if (awakeA) {
        vfx.showSummonSeal(rawT, tAuroraSnap, [180.0, 0.04, 2.2], {
          dur: 2.2, scale: 1.05, primaryColor: '#5cf5ff', secondaryColor: '#ff74f0', emblemKey: 'aurora',
        });
        const curP = evalAuroraCanyonPath(t);
        const nxtP = evalAuroraCanyonPath(t + 0.05);
        const yawA = Math.atan2(nxtP[0] - curP[0], nxtP[2] - curP[2]);
        auroraCat.glide(t, curP[0], curP[1], curP[2], yawA, Math.sin(t * 2.5) * 0.24);
        vfx.showAuroraTrail(evalAuroraCanyonPath, t, 1.25);
      }

      // Wide sweeping unobstructed solo tracking shot of Aurora Spirit Cat weaving between rune monoliths!
      camPos = evalVec3([
        [T.s06s, 179.2, 3.2, 9.2],
        [T.s06e, 181.8, 3.5, 8.2],
      ], t);
      camLook = [180.0, 1.65, -1.6];
      camFov = 50;

    // =========================================================================
    // SCENE 7 (s07): AWAKENING 1-BY-1 — TOWERING 1.55x FROST GUARDIAN CAT!
    // =========================================================================
    } else if (id === 's07') {
      gary.root.visible = true;
      const rose = rawT >= tFrostRise;
      frostCat.root.visible = rose;

      gary.pose(t, {
        x: 180.0, y: 0.04, z: 2.2, yaw: 0,
        aRx: -1.25, aLx: -0.45, headX: deg(-4), seed: 1,
      });
      gary.setFace('focus');

      if (rose) {
        const rU = ease('easeOutBack', clamp((rawT - tFrostRise) / 0.95));
        frostCat.sit(t, 180.0, lerp(-1.8, 0.04, clamp(rU)), -0.35, 0, 0.92);
        vfx.showSummonSeal(rawT, tFrostRise, [180.0, 0.04, 0.4], {
          dur: 3.2, scale: 1.55, primaryColor: '#74ecff', secondaryColor: '#3878d8', emblemKey: 'frost_guardian', pillar: true,
        });
        vfx.emitSparkBurst(rawT, tFrostRise + 0.15, [180.0, 1.2, 0.2], 20, 8.0, '#74ecff', 0.85);
        vfx.emitDustBurst(rawT, tFrostRise + 0.15, [180.0, 0.2, 0.2], 12, 3.8, '#d4f6ff', 0.95);
        if (rawT >= tFrostRise && rawT < tFrostRise + 0.16) flashAmt = 1 - (rawT - tFrostRise) / 0.16;
      }

      // Dramatic low-angle heroic push-in showcasing towering armored Frost_Guardian_Cat looming behind blind Prince Gary!
      camPos = evalVec3([
        [T.s07s, 180.0, 1.95, 8.8],
        [T.s07e, 180.0, 1.65, 7.2],
      ], t);
      camLook = [180.0, 2.25, 0.6];
      camFov = 50;

    // =========================================================================
    // HARD 0.55s SILENCE DROP (drop_coronation): CROWN INCHES ABOVE KNEELING BRIGGS!
    // =========================================================================
    } else if (id === 'drop_coronation') {
      stepmom.root.visible = true; briggs.root.visible = true; royalCrown.visible = true;
      stepmomHair.updateHair(t, 0.02);

      briggs.pose(t, { x: 270.0, y: 0.80, z: -7.6, yaw: 0, kneel: 0.95, headX: deg(12), seed: 3 });
      briggs.setFace('smug');

      stepmom.pose(t, {
        x: 270.0, y: 0.80, z: -9.15, yaw: 0,
        lean: 0.14, aLx: -1.42, aRx: -1.42, aLz: -0.22, aRz: 0.22, seed: 2,
      });
      stepmom.setFace('cruel_smirk');

      // King Sterling's Golden Crown suspended tension-inches above Briggs's brand-new sculpted 3D hair!
      royalCrown.position.set(270.0, lerp(3.45, 3.12, p), -7.6);
      royalCrown.rotation.set(0, 0, 0);

      camPos = [270.0, 3.15, -3.6];
      camLook = [270.0, 2.80, -8.1];
      camFov = 36;

    // =========================================================================
    // SCENE 8 (s08): GUIDED INTO TOWN BY TOM -> CORONATION ARCHWAY FEARLESS SMIRK!
    // =========================================================================
    } else if (id === 's08') {
      gary.root.visible = true; tom.root.visible = true; barnTabby.root.visible = true;
      stepmom.root.visible = true; briggs.root.visible = true; royalCrown.visible = true;
      stepmomHair.updateHair(t, 0.04);

      // Keep Stepmother & Briggs poised on the distant lit stage!
      briggs.pose(t, { x: 270.0, y: 0.80, z: -7.6, yaw: 0, kneel: 0.95, seed: 3 }); briggs.setFace('smug');
      stepmom.pose(t, { x: 270.0, y: 0.80, z: -9.15, yaw: 0, aLx: -1.42, aRx: -1.42, seed: 2 }); stepmom.setFace('cruel_smirk');
      royalCrown.position.set(270.0, 3.14, -7.6);

      // Rugged Mister Tom & Blind Prince Gary arrive cleanly under the lantern-lit Coronation Archway (z = 11.4)!
      const arrU = ease('easeOutCubic', clamp(p / 0.36));
      const gz = lerp(15.2, 11.2, arrU);
      const signWave = Math.sin(t * 7.5) * 0.16;

      gary.pose(t, {
        x: 270.0, y: 0.04, z: gz, yaw: deg(180),
        walkDist: p < 0.36 ? arrU * 4.0 : null,
        aLx: p >= 0.34 ? -1.08 + signWave * 0.3 : 0, aRx: -0.22, seed: 1,
      });
      gary.setFace(p < 0.64 ? 'focus' : 'smirk');

      tom.pose(t, {
        x: 268.75, y: 0.04, z: gz + 0.15, yaw: deg(148),
        walkDist: p < 0.36 ? arrU * 4.0 : null,
        aRx: p >= 0.34 ? -1.18 - signWave * 0.45 : 0, headY: deg(18), seed: 4,
      });
      tom.setFace('proud');

      barnTabby.sit(t, 271.1, 0.04, gz - 0.4, deg(180), 0.72);

      if (p >= 0.34 && p < 0.74) {
        vfx.showTactileSignGlow(t, [269.38, 1.85, gz + 0.05], 0.85);
      }

      if (p < 0.62) {
        // Dramatic medium shot under the glowing Coronation Archway as Tom rapidly signs into Gary's palm!
        camPos = evalVec3([
          [T.s08s, 269.6, 2.75, 6.2],
          [T.s08s + (T.s08e - T.s08s) * 0.62, 269.4, 2.45, 7.6],
        ], t);
        camLook = [269.6, 2.05, gz];
        camFov = 44;
      } else {
        // Tight chill-inducing close-up on blind Prince Gary's fearless royal smirk!
        camPos = [270.0, 2.52, 8.2];
        camLook = [270.0, 2.38, 11.2];
        camFov = 32;
      }

    // =========================================================================
    // SCENE 9 + 10 + end_hold: BLAZING ROYAL SEAL ENTRANCE & PART 3 CLIFFHANGER!
    // =========================================================================
    } else {
      gary.root.visible = true; tom.root.visible = true;
      stepmom.root.visible = true; briggs.root.visible = true; royalCrown.visible = true;
      barnTabby.root.visible = true;
      const snapped = rawT >= tCoroSnap;
      lightningCat.root.visible = snapped;
      auroraCat.root.visible = snapped;
      frostCat.root.visible = snapped;
      stepmomHair.updateHair(t, snapped ? 0.14 : 0.04);

      const stepU = id === 's09' ? ease('easeOutCubic', clamp(p / 0.28)) : 1.0;
      const gz = lerp(11.2, 8.2, stepU);
      const snapArm = snapped ? -1.80 : lerp(-0.35, -1.65, stepU);

      gary.pose(t, {
        x: 270.0, y: 0.04, z: gz, yaw: deg(180),
        walkDist: (id === 's09' && p < 0.28) ? stepU * 2.8 : null,
        aRx: snapArm, aLx: -0.28, seed: 1,
      });
      gary.setFace('smirk');

      tom.pose(t, { x: 267.4, y: 0.04, z: 10.6, yaw: deg(172), aRx: -0.35, seed: 4 });
      tom.setFace('proud');

      // Stepmother & Briggs on Coronation Stage — frozen in total shock the instant Gary's seal erupts!
      const shockRecoil = snapped ? ease('easeOutCubic', clamp((rawT - tCoroSnap) / 0.35)) : 0;
      stepmom.pose(t, {
        x: 270.0, y: 0.80, z: -9.15 - shockRecoil * 0.45, yaw: 0,
        lean: -shockRecoil * 0.20, aLx: -1.45 - shockRecoil * 0.55, aRx: -1.45 - shockRecoil * 0.55, seed: 2,
      });
      stepmom.setFace(snapped ? 'shock' : 'cruel_smirk');
      royalCrown.position.set(270.0, 3.16 + shockRecoil * 0.35, -7.8 - shockRecoil * 0.3);

      briggs.pose(t, {
        x: 270.0, y: 0.80, z: -7.6, yaw: 0,
        kneel: 0.95 * (1 - shockRecoil * 0.35), lean: -shockRecoil * 0.18,
        aLx: -0.8 * shockRecoil, aRx: -0.8 * shockRecoil, headX: deg(-10 * shockRecoil), seed: 3,
      });
      briggs.setFace(snapped ? 'shock' : 'smug');

      // Majestic Uncluttered Wide V-Formation of Gary's Elemental Guardians stepping from the mist!
      const riseU = snapped ? ease('easeOutBack', clamp((rawT - tCoroSnap) / 0.85)) : 0;
      barnTabby.sit(t, 271.55, 0.04, gz - 0.5, deg(176), snapped ? 0.92 : 0.72);
      if (snapped) {
        lightningCat.sit(t, lerp(268.2, 267.2, clamp(riseU)), 0.04, lerp(10.5, 7.6, clamp(riseU)), deg(172), 0.95);
        auroraCat.glide(t, lerp(271.8, 273.0, clamp(riseU)), 0.15, lerp(10.8, 7.8, clamp(riseU)), deg(-172), 0.14);
        frostCat.sit(t, 270.0, lerp(-1.5, 0.04, clamp(riseU)), 10.6, deg(180), 0.95);

        vfx.showSummonSeal(rawT, tCoroSnap, [270.0, 0.04, 8.4], {
          dur: 9.0, scale: 2.15, primaryColor: '#ffe052', secondaryColor: '#62f5ff', pillar: true,
        });
        vfx.emitSparkBurst(rawT, tCoroSnap, [270.0, 1.4, 8.4], 24, 9.5, '#ffe052', 0.85);
        vfx.emitSparkBurst(rawT, tCoroSnap, [270.0, 1.4, 8.4], 16, 8.0, '#62f5ff', 0.75);
        if (rawT >= tCoroSnap && rawT < tCoroSnap + 0.18) flashAmt = 1 - (rawT - tCoroSnap) / 0.18;
      }

      if (id === 's09' && p < 0.64) {
        // Epic low-angle Coronation Plaza hero shot capturing Gary + Blazing Royal Seal + All 4 Elemental Guardians!
        camPos = evalVec3([
          [T.s09s, 270.0, 2.35, 3.8],
          [tCoroSnap, 270.0, 2.45, 2.2],
          [T.s09s + (T.s09e - T.s09s) * 0.64, 270.0, 3.05, 0.2],
        ], rawT);
        camLook = [270.0, 2.15, 8.6];
        camFov = 54;
      } else if (id === 's09') {
        // Whip-pan shock reaction on Stepmother Queen & Briggs frozen on stage!
        camPos = [270.0, 3.10, -2.6];
        camLook = [270.0, 2.65, -8.4];
        camFov = 42;
      } else {
        // Epic Part 3 Cliffhanger Crane-Up over Blind Prince Gary, Mister Tom & His Elemental Cats under Floating Lanterns!
        camPos = evalVec3([
          [T.s10s, 270.0, 3.15, 0.4],
          [T.end_holde, 270.0, 4.45, -1.6],
        ], rawT);
        camLook = [270.0, 2.30, 9.2];
        camFov = 56;
      }
    }

    const sh = overrideCam ? { sx: 0, sy: 0, sr: 0 } : evalCameraShake(rawT, SHOCKS);
    const finalPos  = overrideCam ? overrideCam.pos  : [camPos[0] + sh.sx, camPos[1] + sh.sy, camPos[2]];
    const finalLook = overrideCam ? overrideCam.look : camLook;
    const finalFov  = overrideCam ? overrideCam.fov  : camFov;

    camera.fov = finalFov;
    camera.updateProjectionMatrix();
    camera.position.set(finalPos[0], finalPos[1], finalPos[2]);
    camera.lookAt(finalLook[0], finalLook[1], finalLook[2]);
    camera.rotation.z += sh.sr;

    renderer.render(scene, camera);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(glCanvas, 0, 0, W, H);
    if (!forceClean) draw2DOverlays(rawT, seg, p, dissolveAmt, flashAmt, id === 's00');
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
