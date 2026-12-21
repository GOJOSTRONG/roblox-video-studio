// In This Town: The Blind Cat Summoner Prince (Part 3 — Trilogy Finale)
// Master 30 FPS Three.js Cinema Engine featuring:
//   - Exact GLB-calibrated Zero-Floating Merged Character Rigs (hair, crowns, capes, brooches, hand grips & flush shoes!)
//   - Stepmother Fake Tears Hug + Concealed Silver Blade -> 0.55s Hard Silence Drop
//   - Authentic Naruto Kawarimi no Jutsu (Substitution Log Exchange) by Ninja_Cat:
//       24-puff white cel smoke burst ring + 18 swirling green shinobi leaves + bark/growth-ring cedar log
//       with green leaf sprout, red shinobi cord & Stepmother's silver dagger embedded 35% deep inside!
//   - Strict 1-by-1 Elemental Finale: Lightning_Cat Disarm -> Aurora_Spirit_Cat Neon Orbit (+ Subscribe Pop-Up)
//       -> Towering Frost_Guardian_Cat Crystal Ice Capture
//   - Emotional Crowning of King Gary by Rugged Mister Tom (Tactile Palm Glow + Merged Golden Crown!)
//   - Automated Raycast Camera-Occlusion Guard (window.auditCameraSightline) guaranteeing ZERO objects cover the camera!

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { clamp, lerp, deg, ease, evalVec3, dissolvePulse } from './anim_engine.js';
import {
  evalBallisticBounce, evalHitStop, evalCameraShake, createGroundedRig,
  upgradeStepmomQueen3D, upgradeBriggsHair3D, upgradeValleyTom3D,
  buildSubstitutionLog3D, buildRoyalDagger3D, buildRoyalGreatsword3D,
  buildRoyalCrown3D, buildIceCaptureBlock3D, createPart3VFX,
} from './physics_anim.js';
import { buildGrandCoronationPlazaSet } from './html_world_gen.js';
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
  const list = [
    'gary_blind_serene', 'gary_blind_surprised', 'gary_blind_focus', 'gary_blind_smirk', 'gary_blind_smile',
    'stepmom_fake_joy', 'stepmom_cruel_smirk', 'stepmom_shock',
    'briggs_angry', 'briggs_dizzy', 'briggs_shock',
    'tom_warm_beard', 'tom_gentle_smile', 'tom_proud',
  ];
  await Promise.all(list.map(async (k) => imgCache.set(k, await loadImg(`/projects/blind-prince-part3/assets/textures/${k}.png`))));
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

function drawPart2RecapPill(ctx2, p) {
  const alpha = clamp(p * 6.0) * clamp((1 - p) * 6.0);
  if (alpha <= 0.01) return;
  const cx = W * 0.50, cy = 228, pw = 340, ph = 64;
  ctx2.save(); ctx2.globalAlpha = alpha; ctx2.translate(cx, cy);
  ctx2.fillStyle = 'rgba(14, 22, 40, 0.86)';
  ctx2.beginPath(); ctx2.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); ctx2.fill();
  ctx2.lineWidth = 3; ctx2.strokeStyle = '#ffe052'; ctx2.stroke();
  ctx2.font = '800 32px "Lilita One", "Arial Black", sans-serif';
  ctx2.textAlign = 'center'; ctx2.textBaseline = 'middle'; ctx2.fillStyle = '#ffe052';
  ctx2.fillText('PART 2 RECAP', 0, 2);
  ctx2.restore();
}

function drawSubtleSubscribePopup(ctx2, t, tStart, dur = 5.4) {
  const dt = t - tStart;
  if (dt < 0 || dt > dur) return;
  const enterP = ease('easeOutBack', clamp(dt / 0.55));
  const exitP = dt > dur - 0.65 ? ease('easeInCubic', clamp((dt - (dur - 0.65)) / 0.65)) : 0;
  const alpha = clamp(dt / 0.35) * (1 - exitP);
  const slideY = (1 - enterP) * -32 - exitP * 28;
  const clickT = 1.55, clicked = dt >= clickT, clickDt = Math.max(0, dt - clickT);

  let btnScale = lerp(0.82, 1.0, clamp(enterP));
  if (clicked && clickDt < 0.35) btnScale *= 1.0 - Math.sin((clickDt / 0.35) * Math.PI) * 0.09;

  const cx = W * 0.50, cy = 235 + slideY, pw = 328, ph = 76;
  ctx2.save(); ctx2.globalAlpha = clamp(alpha); ctx2.translate(cx, cy); ctx2.scale(btnScale, btnScale);

  if (clicked && clickDt < 0.55) {
    const ru = clickDt / 0.55;
    ctx2.save();
    ctx2.strokeStyle = `rgba(255, 224, 96, ${(1 - ru) * 0.85})`;
    ctx2.lineWidth = 5 * (1 - ru * 0.6);
    ctx2.beginPath();
    ctx2.roundRect(-pw / 2 - ru * 34, -ph / 2 - ru * 22, pw + ru * 68, ph + ru * 44, (ph + ru * 44) / 2);
    ctx2.stroke(); ctx2.restore();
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
    ctx2.beginPath(); ctx2.moveTo(-pw / 2 + 44, -14); ctx2.lineTo(-pw / 2 + 44, 14); ctx2.lineTo(-pw / 2 + 68, 0); ctx2.closePath(); ctx2.fill();
  } else {
    ctx2.save(); ctx2.translate(-pw / 2 + 54, -2);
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
    ctx2.save(); ctx2.globalAlpha = clamp(alpha * curFade);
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

function drawFinaleCrownStamp(ctx2, p) {
  const a = ease('easeOutCubic', clamp(p * 2.6));
  const sc = lerp(1.14, 1.0, ease('easeOutQuart', clamp(p * 2.4)));
  ctx2.save(); ctx2.globalAlpha = a; ctx2.translate(W / 2, 1475); ctx2.scale(sc, sc);
  ctx2.textAlign = 'center'; ctx2.textBaseline = 'middle'; ctx2.lineJoin = 'round';

  ctx2.font = '900 84px "Lilita One", "Arial Black", sans-serif';
  ctx2.fillStyle = 'rgba(0,0,0,0.82)'; ctx2.fillText('LONG LIVE KING GARY', 5, 8);
  ctx2.lineWidth = 14; ctx2.strokeStyle = '#0b101d'; ctx2.strokeText('LONG LIVE KING GARY', 0, 0);
  ctx2.fillStyle = '#ffe458'; ctx2.fillText('LONG LIVE KING GARY', 0, 0);

  const bw = 440, bh = 66;
  ctx2.fillStyle = 'rgba(14, 24, 44, 0.88)';
  ctx2.beginPath(); ctx2.roundRect(-bw / 2, 62, bw, bh, 33); ctx2.fill();
  ctx2.lineWidth = 3; ctx2.strokeStyle = '#ffe458'; ctx2.stroke();
  ctx2.font = '800 36px "Lilita One", "Arial Black", sans-serif';
  ctx2.fillStyle = '#ffffff'; ctx2.fillText('TRILOGY FINALE', 0, 96);
  ctx2.restore();
}

function drawAnimeSpeedLines(ctx2, intensity) {
  if (intensity <= 0.02) return;
  ctx2.save();
  ctx2.strokeStyle = `rgba(255, 255, 255, ${intensity * 0.48})`;
  ctx2.lineWidth = 6;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const r0 = 360 + (i % 3) * 90;
    const r1 = 1180;
    ctx2.beginPath();
    ctx2.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0);
    ctx2.lineTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1);
    ctx2.stroke();
  }
  ctx2.restore();
}

async function init() {
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  await preloadAllFaces();

  const voData = await (await fetch('/projects/blind-prince-part3/assets/audio/vo-words.json')).json();
  const DUR = Number(voData.duration);
  const chunks = buildCaptionChunks(voData.words || []);
  const T = {};
  for (const s of voData.segments) { T[s.id + 's'] = s.start; T[s.id + 'e'] = s.end; }

  // Synchronized Key Impact, Kawarimi Log Jutsu & Finale Timestamps!
  const tPoof      = T.s03s + 0.05;
  const tDisarm    = T.s05s + (T.s05e - T.s05s) * 0.65;
  const tSubStart  = T.s06s + 0.80;
  const tFrostSlam = T.s07s + (T.s07e - T.s07s) * 0.36;
  const tCrownLand = T.s08s + (T.s08e - T.s08s) * 0.72;

  const HIT_STOPS = [
    { id: 'kawarimi_poof', t: tPoof, dur: 0.08 },
    { id: 'lightning_disarm', t: tDisarm, dur: 0.09 },
    { id: 'frost_slam', t: tFrostSlam, dur: 0.08 },
  ];
  const SHOCKS = [
    { t: tPoof, amp: 0.42, decay: 0.42 },
    { t: tDisarm, amp: 0.46, decay: 0.45 },
    { t: tFrostSlam, amp: 0.50, decay: 0.55 },
  ];

  // Three.js Renderer
  const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(GL_W, GL_H, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = FAST_SHADOW ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.10;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c1430');
  scene.fog = new THREE.FogExp2('#142044', 0.0080);

  const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 220);

  const hemi = new THREE.HemisphereLight('#8cb2f0', '#1c2036', 0.86);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight('#ffe4a8', 1.65);
  keyLight.position.set(14, 24, 18);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(FAST_SHADOW ? 512 : 1024, FAST_SHADOW ? 512 : 1024);
  keyLight.shadow.camera.near = 2; keyLight.shadow.camera.far = 90;
  keyLight.shadow.camera.left = -22; keyLight.shadow.camera.right = 22;
  keyLight.shadow.camera.top = 22; keyLight.shadow.camera.bottom = -22;
  keyLight.shadow.bias = -0.0014;
  keyLight.shadow.normalBias = 0.055;
  scene.add(keyLight);
  scene.add(keyLight.target);

  const rimLight = new THREE.DirectionalLight('#68dcff', 1.40);
  rimLight.position.set(-14, 14, -18);
  scene.add(rimLight);
  const accentLight = new THREE.PointLight('#ffd678', 4.4, 26, 1.4);
  scene.add(accentLight);

  const texLoader = new THREE.TextureLoader();
  const loadPBR = (name, rx = 1, ry = 1) => {
    const t = texLoader.load(`/suite-tex/${name}`);
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    if (!name.includes('_n')) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  // Build Grand Wide-Corridor Coronation Night Plaza
  const plazaSet = buildGrandCoronationPlazaSet(loadPBR);
  scene.add(plazaSet.group);

  // Load All 4 Characters & Apply EXACT GLB Zero-Floating Merged Rigs!
  const gltfLoader = new GLTFLoader();
  const [garyGlb, zaraGlb, briggsGlb, tomGlb] = await Promise.all([
    gltfLoader.loadAsync('/assets/characters/gary_v3.glb'),
    gltfLoader.loadAsync('/assets/characters/alchemist_zara_v3.glb'),
    gltfLoader.loadAsync('/assets/characters/briggs_v3.glb'),
    gltfLoader.loadAsync('/assets/characters/baker_tom_v3.glb'),
  ]);

  // 1. Option A Mute & Blind Prince/King Gary (Exact flush circlet y=1.28, r=0.69 & wrist scarf!)
  const gary = createGroundedRig(SkeletonUtils.clone(garyGlb.scene), {
    serene: imgCache.get('gary_blind_serene'),
    surprised: imgCache.get('gary_blind_surprised'),
    focus: imgCache.get('gary_blind_focus'),
    smirk: imgCache.get('gary_blind_smirk'),
    smile: imgCache.get('gary_blind_smile'),
  }, 0.56, { hidePattern: /HP|Headphone/i, skinColor: '#f7cfa8' });
  gary.root.name = 'HERO_GARY';
  if (gary.armL) {
    const wristScarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.095, 8, 14),
      new THREE.MeshStandardMaterial({ color: '#d82234', roughness: 0.80 })
    );
    wristScarf.position.set(0, -1.20, 0); wristScarf.rotation.x = Math.PI / 2; gary.armL.add(wristScarf);
  }
  const garyCirclet = new THREE.Mesh(
    new THREE.TorusGeometry(0.69, 0.055, 8, 22),
    new THREE.MeshStandardMaterial({ color: '#f6c838', roughness: 0.22, metalness: 0.86 })
  );
  garyCirclet.rotation.x = Math.PI / 2; garyCirclet.position.set(0, 1.28, 0.0);
  if (gary.head) gary.head.add(garyCirclet);
  scene.add(gary.root);

  // 2. Stepmother Queen — Zero-Gap Merged Plum Silk Hair, Seated Crown, Flush Cape & Brooch!
  const stepmom = createGroundedRig(SkeletonUtils.clone(zaraGlb.scene), {
    fake_joy: imgCache.get('stepmom_fake_joy'),
    cruel_smirk: imgCache.get('stepmom_cruel_smirk'),
    shock: imgCache.get('stepmom_shock'),
  }, 0.60, { royalGown: '#2e1036', skinColor: '#f5d2be' });
  stepmom.root.name = 'STEPMOM';
  const stepmomHair = upgradeStepmomQueen3D(stepmom);
  scene.add(stepmom.root);

  // 3. Rival Prince Briggs — Zero-Gap Merged Espresso-Navy Hair & Flush Cape!
  const briggs = createGroundedRig(SkeletonUtils.clone(briggsGlb.scene), {
    angry: imgCache.get('briggs_angry'),
    dizzy: imgCache.get('briggs_dizzy'),
    shock: imgCache.get('briggs_shock'),
  }, 0.59, { skinColor: '#f4cba8' });
  briggs.root.name = 'BRIGGS';
  upgradeBriggsHair3D(briggs);
  scene.add(briggs.root);

  // 4. Rugged Valley Outcast Mister Tom — Zero-Gap Merged Hair, Beard & Earth Cloak!
  const tom = createGroundedRig(SkeletonUtils.clone(tomGlb.scene), {
    warm: imgCache.get('tom_warm_beard'),
    gentle: imgCache.get('tom_gentle_smile'),
    proud: imgCache.get('tom_proud'),
  }, 0.61, { recolorTorso: '#4c3e2e', skinColor: '#e8ba94' });
  tom.root.name = 'TOM';
  upgradeValleyTom3D(tom);
  scene.add(tom.root);

  // Story Props — ALL Merged Directly Into Palm / Log / Head Sockets!
  const subLog      = buildSubstitutionLog3D(); subLog.root.name = 'NARUTO_LOG'; scene.add(subLog.root);
  const silverBlade = buildRoyalDagger3D(0.74); silverBlade.name = 'SILVER_DAGGER'; scene.add(silverBlade);
  const greatsword  = buildRoyalGreatsword3D(0.84); greatsword.name = 'GREATSWORD'; scene.add(greatsword);
  const royalCrown  = buildRoyalCrown3D(0.82); royalCrown.name = 'ROYAL_CROWN'; scene.add(royalCrown);
  const iceBlockL   = buildIceCaptureBlock3D(); scene.add(iceBlockL);
  const iceBlockR   = buildIceCaptureBlock3D(); scene.add(iceBlockR);

  // ALL 6 1:1 Zero-Gap Official Purrfect Harvest 3D Game Cats!
  const barnTabby    = buildGameCat3D('tabby', 0.72);
  const ninjaCat     = buildGameCat3D('ninja', 0.80);
  const knightCat    = buildGameCat3D('knight', 0.80);
  const lightningCat = buildGameCat3D('lightning', 0.86);
  const auroraCat    = buildGameCat3D('aurora', 0.88);
  const frostCat     = buildGameCat3D('frost_guardian', 1.85);
  barnTabby.root.name = 'CAT_TABBY'; ninjaCat.root.name = 'CAT_NINJA'; knightCat.root.name = 'CAT_KNIGHT';
  lightningCat.root.name = 'CAT_LIGHTNING'; auroraCat.root.name = 'CAT_AURORA'; frostCat.root.name = 'CAT_FROST';
  scene.add(barnTabby.root, ninjaCat.root, knightCat.root, lightningCat.root, auroraCat.root, frostCat.root);

  const vfx = createPart3VFX(scene);

  // Track primary sightline target per frame for automated Raycaster Occlusion QA!
  let activeSightTarget = new THREE.Vector3(0, 2.0, 0);
  let activeTargetAllowPrefix = 'HERO_GARY';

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

  function draw2DOverlays(t, seg, segP, dissolveAmt, flashAmt, speedAmt, isRecap) {
    if (isRecap) {
      const vg = ctx.createRadialGradient(W / 2, H / 2, 320, W / 2, H / 2, 1180);
      vg.addColorStop(0, 'rgba(20, 42, 68, 0.0)'); vg.addColorStop(1, 'rgba(10, 22, 42, 0.42)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      drawPart2RecapPill(ctx, segP);
    }
    drawAnimeSpeedLines(ctx, speedAmt);
    if (flashAmt > 0.01) {
      ctx.fillStyle = `rgba(240, 252, 255, ${flashAmt * 0.65})`;
      ctx.fillRect(0, 0, W, H);
    }

    drawSubtleSubscribePopup(ctx, t, tSubStart, 5.4);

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
          ctx.save(); ctx.translate(cx, wy); ctx.scale(sc, sc);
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

    if (seg.id === 'end_hold') drawFinaleCrownStamp(ctx, segP);

    const edgeFade = clamp(1 - t / 0.25) + clamp((t - (DUR - 0.38)) / 0.38);
    const veil = clamp(Math.max(dissolveAmt, edgeFade));
    if (veil > 0.005) {
      ctx.fillStyle = `rgba(8, 12, 22, ${veil * 0.92})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // Tight 9:16-safe Aurora Spirit Cat orbit path circling disarmed Briggs at (0.6, 0.02, -0.5)!
  function evalAuroraOrbitBriggs(tau) {
    const dt = (tau - T.s06s) * 2.4;
    return [0.6 + Math.sin(dt) * 1.95, 0.85 + Math.sin(dt * 1.6) * 0.35, -0.5 + Math.cos(dt) * 1.65];
  }

  function updateWorld(rawT, overrideCam = null, forceClean = false) {
    const hs = evalHitStop(rawT, HIT_STOPS);
    const t = hs.simT;
    const { seg, p } = getSeg(t);
    const id = seg.id;

    const dissolveAmt = Math.max(dissolvePulse(rawT, T.s01s, 0.20), dissolvePulse(rawT, T.s08s, 0.24));
    const inFinale = (id === 's08' || id === 's09' || id === 's10' || id === 'end_hold');
    plazaSet.updatePlaza(t, inFinale ? 1.0 : 0.0);

    vfx.resetFrame();
    gary.root.visible = true;
    stepmom.root.visible = false;
    briggs.root.visible = false;
    tom.root.visible = false;
    barnTabby.root.visible = false;
    ninjaCat.root.visible = false;
    knightCat.root.visible = false;
    lightningCat.root.visible = false;
    auroraCat.root.visible = false;
    frostCat.root.visible = false;
    subLog.root.visible = false;
    silverBlade.visible = false;
    greatsword.visible = false;
    royalCrown.visible = true;
    iceBlockL.visible = false;
    iceBlockR.visible = false;
    garyCirclet.visible = true;

    // Default crown seated flush on velvet pedestal until crowning!
    royalCrown.position.set(3.8, 2.09, -8.4);
    royalCrown.rotation.set(0, t * 0.4, 0);

    let camPos = [0, 3.2, 10], camLook = [0, 2.0, 0], camFov = 46;
    let flashAmt = 0, speedAmt = 0;

    // =========================================================================
    // COLD OPEN (s00): PART 2 RECAP — GARY, TOM & ELEMENTAL CATS IN CORONATION PLAZA!
    // =========================================================================
    if (id === 's00') {
      tom.root.visible = true; barnTabby.root.visible = true;
      lightningCat.root.visible = true; auroraCat.root.visible = true; frostCat.root.visible = true;

      gary.pose(t, { x: -0.45, y: 0.02, z: 4.0, yaw: 0, aRx: -1.45, aLx: -0.25, seed: 1 }); gary.setFace('smirk');
      tom.pose(t, { x: -2.15, y: 0.02, z: 5.2, yaw: deg(12), aRx: -0.35, seed: 4 }); tom.setFace('proud');
      barnTabby.sit(t, -1.65, 0.02, 2.9, deg(10), 0.90);
      lightningCat.sit(t, 1.35, 0.02, 3.1, deg(-14), 0.95);
      auroraCat.glide(t, 1.75, 1.85, 4.8, deg(-16), 0.14);
      frostCat.sit(t, 0.55, 0.02, 6.2, deg(-6), 0.92);
      vfx.showSummonSeal(t, T.s00s, [0.0, 0.02, 4.2], 6.0, 1.9, '#ffe052', '#62f5ff');

      camPos = evalVec3([[T.s00s, 0.0, 3.8, 12.6], [T.s00e, 0.0, 2.8, 10.6]], t);
      camLook = [0.0, 2.05, 4.2]; camFov = 54;
      activeSightTarget.set(-0.45, 1.95, 4.0); activeTargetAllowPrefix = 'HERO_GARY';

    // =========================================================================
    // SCENE 1 (s01): STEPMOTHER FAKE TEARS OF JOY -> RUSHES FORWARD & HUGS BLIND GARY!
    // =========================================================================
    } else if (id === 's01') {
      stepmom.root.visible = true; ninjaCat.root.visible = true; barnTabby.root.visible = true;
      stepmomHair.updateHair(t, 0.08);

      const rushU = ease('easeInOutCubic', clamp(p / 0.62));
      const hugU  = ease('easeOutCubic', clamp((p - 0.56) / 0.34));

      // Gary standing calmly facing stage (z=+2.0, yaw=180 deg) -> surprised when pulled into tight hug!
      gary.pose(t, {
        x: 0.0, y: 0.02, z: 2.0, yaw: deg(180),
        aLx: lerp(-0.2, -0.55, hugU), aRx: lerp(-0.2, -0.55, hugU), seed: 1,
      });
      gary.setFace(p < 0.55 ? 'serene' : 'surprised');

      // Stepmother runs cleanly off stage & wraps both arms around Gary's shoulders (side-offset z=0.85 so ZERO mesh clipping!)
      const smZ = lerp(-6.2, 0.92, rushU);
      const smY = smZ < -4.6 ? 0.82 : lerp(0.82, 0.02, clamp((smZ + 4.6) / 1.4));
      stepmom.pose(t, {
        x: 0.0, y: smY, z: smZ, yaw: 0,
        walkDist: p < 0.62 ? rushU * 6.8 : null,
        lean: hugU * 0.14,
        aLx: lerp(-0.6, -1.38, hugU), aRx: lerp(-0.6, -1.38, hugU),
        aLz: lerp(-0.32, 0.24, hugU), aRz: lerp(0.32, -0.24, hugU),
        headY: hugU * deg(-16), seed: 2,
      });
      stepmom.setFace('fake_joy');

      // Watchful Ninja_Cat & Barn_Tabby perched alertly on the wide left flank (NEVER blocking camera!)
      ninjaCat.sit(t, -2.6, 0.02, 2.4, deg(72), 0.78);
      barnTabby.sit(t, -2.9, 0.02, 3.8, deg(58), 0.65);

      // Clean open right-side camera framing BOTH Stepmother's fake-joy face AND Gary's surprised face!
      camPos = evalVec3([
        [T.s01s, 4.6, 2.65, 3.2],
        [T.s01e, 3.6, 2.15, 2.3],
      ], t);
      camLook = [0.0, 1.90, lerp(-1.8, 1.42, rushU)]; camFov = 46;
      activeSightTarget.set(0.0, 2.05, 1.45); activeTargetAllowPrefix = 'STEPMOM';

    // =========================================================================
    // SCENE 2 (s02) + drop_dagger (0.55s SILENCE): HIDDEN SILVER BLADE RAISED BEHIND GARY!
    // =========================================================================
    } else if (id === 's02' || id === 'drop_dagger') {
      stepmom.root.visible = true; ninjaCat.root.visible = true; silverBlade.visible = true;
      stepmomHair.updateHair(t, 0.04);

      const drawU = id === 'drop_dagger' ? 1.0 : ease('easeOutCubic', clamp((p - 0.18) / 0.68));

      // Gary gently leaning in trusting the hug (facing -Z toward Stepmother)
      gary.pose(t, { x: 0.0, y: 0.02, z: 2.0, yaw: deg(180), aLx: -0.58, aRx: -0.58, seed: 1 });
      gary.setFace('serene');

      // Stepmother's expression snaps ICE COLD; left arm hugs Gary while right arm draws & raises silver dagger HIGH behind Gary's back!
      stepmom.pose(t, {
        x: 0.0, y: 0.02, z: 0.92, yaw: 0,
        lean: 0.10,
        aLx: -1.35, aLz: 0.24,
        aRx: lerp(-0.55, -2.52, drawU), aRz: lerp(-0.18, -0.36, drawU),
        headY: deg(18), headX: deg(6), seed: 2,
      });
      stepmom.setFace('cruel_smirk');
      // Dagger merged directly into Stepmother's exact palm center [0, -1.43, 0.06]!
      lockToSocket(silverBlade, stepmom.handSocketR, [0, 0, 0], [deg(85), 0, 0]);

      // Sharp-eyed Ninja_Cat snaps into dramatic shinobi jutsuPose on right-front flank!
      if (id === 'drop_dagger') {
        ninjaCat.jutsuPose(t, -2.1, 0.02, 2.3, deg(80));
      } else {
        ninjaCat.sit(t, -2.3, 0.02, 2.3, deg(80), 0.95);
      }

      // Clean open left-rear camera looking straight at Stepmother's cold smirk & raised silver blade + Ninja_Cat (ZERO Gary back blocking!)
      if (id === 's02') {
        camPos = evalVec3([
          [T.s02s, -3.5, 2.35, 3.8],
          [T.s02e, -3.1, 2.28, 4.4],
        ], t);
        camLook = [-0.25, 2.18, 1.35]; camFov = 42;
      } else {
        // High-tension silence freeze: tight on gleaming silver blade poised above Gary + Ninja_Cat paw seal!
        camPos = [-3.0, 2.15, 4.6];
        camLook = [-0.45, 2.05, 1.55]; camFov = 40;
      }
      activeSightTarget.set(0.0, 2.25, 0.92); activeTargetAllowPrefix = 'STEPMOM';

    // =========================================================================
    // SCENE 3 (s03): POOF! AUTHENTIC NARUTO KAWARIMI LOG EXCHANGE TECHNIQUE!
    // =========================================================================
    } else if (id === 's03') {
      stepmom.root.visible = true; subLog.root.visible = true; silverBlade.visible = true;
      ninjaCat.root.visible = true;
      stepmomHair.updateHair(t, 0.16);

      const dtP = rawT - tPoof;
      const swapped = dtP >= 0.04;
      const recoilU = ease('easeOutCubic', clamp((dtP - 0.18) / 0.52));

      // Gary vanishes instantly at POOF -> reappears safely 5 paces away beside Ninja_Cat!
      gary.root.visible = swapped;
      gary.pose(t, { x: -3.2, y: 0.02, z: 5.4, yaw: deg(152), aRx: -0.35, seed: 1 });
      gary.setFace('smirk');
      ninjaCat.jutsuPose(t, -1.9, 0.02, 4.9, deg(148));

      // Authentic Naruto Wooden Log stands EXACTLY where Gary stood (0.0, 0.02, 2.0)!
      // Subtle impact rock/wobble right when Stepmother's dagger jams into the wood!
      const logRock = dtP < 0.45 ? Math.sin(dtP * 38) * Math.exp(-dtP * 6.5) * 0.18 : 0;
      subLog.root.position.set(0.0, 0.02, 2.0);
      subLog.root.rotation.set(logRock, deg(18), logRock * 0.6);

      // Stepmother plunges forward -> dagger JAMS 35% DEEP into the wooden log -> she staggers back in sheer shock!
      stepmom.pose(t, {
        x: 0.0, y: 0.02, z: lerp(0.92, -0.35, recoilU), yaw: 0,
        lean: lerp(0.28, -0.18, recoilU),
        aLx: lerp(-1.2, -1.65, recoilU), aRx: lerp(-0.55, -1.55, recoilU),
        aLz: 0.25, aRz: -0.25, seed: 2,
      });
      stepmom.setFace(dtP < 0.14 ? 'cruel_smirk' : 'shock');
      // Dagger PHYSICALLY MERGED 35% deep inside the Naruto wooden log!
      lockToSocket(silverBlade, subLog.daggerSocket, [0, -0.45, 0], [0, 0, 0]);

      // 24-Puff White Cel Smoke Cloud Ring + 18 Swirling Green Leaves + Flying Wood Chips!
      vfx.showKawarimiPoof(rawT, tPoof, [0.0, 0.02, 2.0], 1.75);
      if (dtP >= 0 && dtP < 0.18) { flashAmt = 1 - dtP / 0.18; speedAmt = 1 - dtP / 0.18; }

      // Clean dramatic framing: clear wide 3/4 view of POOF smoke -> revealing dagger embedded in Naruto log + shocked Stepmother!
      camPos = evalVec3([
        [T.s03s, 2.8, 2.35, 5.8],
        [T.s03e, 2.3, 2.05, 5.2],
      ], t);
      camLook = [0.0, 1.35, 1.55]; camFov = 46;
      activeSightTarget.set(0.0, 1.05, 2.0); activeTargetAllowPrefix = 'NARUTO_LOG';

    // =========================================================================
    // SCENE 4 (s04): SMOKE CLEARS — UNTOUCHED GARY + NINJA_CAT & EXPOSED STEPMOTHER!
    // =========================================================================
    } else if (id === 's04') {
      stepmom.root.visible = true; subLog.root.visible = true; silverBlade.visible = true;
      ninjaCat.root.visible = true;
      stepmomHair.updateHair(t, 0.05);

      gary.pose(t, { x: -2.4, y: 0.02, z: 5.4, yaw: deg(155), aRx: -0.35, aLx: -0.22, seed: 1 });
      gary.setFace('smirk');
      ninjaCat.jutsuPose(t, -0.95, 0.02, 4.9, deg(162));

      subLog.root.position.set(0.0, 0.02, 2.0); subLog.root.rotation.set(0, deg(18), 0);
      lockToSocket(silverBlade, subLog.daggerSocket, [0, -0.45, 0], [0, 0, 0]);
      stepmom.pose(t, {
        x: 0.15, y: 0.02, z: -0.35, yaw: deg(-14),
        lean: -0.10, aLx: -1.35, aRx: -1.35, seed: 2,
      });
      stepmom.setFace('shock');

      if (p < 0.56) {
        // Heroic unobstructed close-medium shot of untouched Blind Prince Gary + Ninja_Cat (headband fluttering!)
        camPos = evalVec3([
          [T.s04s, -1.65, 2.05, 0.8],
          [T.s04s + (T.s04e - T.s04s) * 0.56, -1.70, 1.95, 1.6],
        ], t);
        camLook = [-1.75, 1.55, 5.2]; camFov = 46;
        activeSightTarget.set(-2.4, 1.95, 5.4); activeTargetAllowPrefix = 'HERO_GARY';
      } else {
        // Clean cutaway onto caught-red-handed Stepmother staring at her dagger buried in the Naruto wooden log!
        camPos = [2.2, 2.05, 5.0];
        camLook = [0.05, 1.55, 0.85]; camFov = 46;
        activeSightTarget.set(0.15, 2.10, -0.35); activeTargetAllowPrefix = 'STEPMOM';
      }

    // =========================================================================
    // SCENE 5 (s05): 1-ON-1 BRIGGS GREATSWORD CHARGE -> LIGHTNING CAT DISARM!
    // =========================================================================
    } else if (id === 's05') {
      briggs.root.visible = true; greatsword.visible = true;
      const disarmed = rawT >= tDisarm;
      const snapT = T.s05s + (T.s05e - T.s05s) * 0.44;
      const snapped = rawT >= snapT;
      lightningCat.root.visible = snapped;

      const chargeU = ease('easeInCubic', clamp((rawT - T.s05s) / (tDisarm - T.s05s)));
      const stagU   = disarmed ? ease('easeOutCubic', clamp((rawT - tDisarm) / 0.55)) : 0;

      // Gary stands calm & unshakeable at (-0.6, 0.02, 5.0), raising right hand for one silent snap!
      gary.pose(t, {
        x: -0.6, y: 0.02, z: 5.0, yaw: deg(172),
        aRx: snapped ? -1.78 : -0.35, aLx: -0.22, seed: 1,
      });
      gary.setFace('focus');

      // Panicking Briggs charges cleanly down open center-right corridor (x=0.6, z=-4.5 -> +1.8)
      const bz = disarmed ? lerp(1.8, 0.55, stagU) : lerp(-4.5, 1.8, chargeU);
      briggs.pose(t, {
        x: 0.6, y: 0.02, z: bz, yaw: deg(-12),
        walkDist: disarmed ? null : chargeU * 6.4,
        lean: disarmed ? -0.24 * stagU : 0.22,
        aRx: disarmed ? lerp(-0.55, -2.25, stagU) : lerp(-2.35, -0.65, chargeU),
        aLx: -0.65, seed: 3,
      });
      briggs.setFace(disarmed ? 'shock' : 'angry');

      if (!disarmed) {
        // Greatsword merged solidly inside Briggs's palm center!
        lockToSocket(greatsword, briggs.handSocketR, [0, 0, 0], [deg(76), 0, 0]);
      } else {
        // Newtonian ballistic bounce of Briggs's disarmed greatsword flying across the cobblestones!
        const sw = evalBallisticBounce({
          p0: [0.95, 1.85, 2.0], v0: [3.2, 6.2, -2.4], dt: rawT - tDisarm,
          g: 25.0, floorY: 0.14, restitution: 0.38, friction: 0.58, omega: [8.5, 3.2, -9.0],
        });
        greatsword.position.set(sw.pos[0], sw.pos[1], sw.pos[2]);
        greatsword.rotation.set(sw.rot[0], sw.rot[1], sw.rot[2]);
      }

      if (snapped) {
        vfx.showSummonSeal(rawT, snapT, [-0.6, 0.02, 4.4], 1.8, 1.15, '#ffee22', '#22f2ff');
        const flDur = tDisarm - snapT;
        const dtL = rawT - snapT;
        if (dtL < flDur) {
          lightningCat.pounce(t, [-0.6, 0.25, 4.2], [0.75, 1.65, 2.0], dtL, flDur, 16.0);
        } else {
          const postU = ease('easeOutQuart', clamp((rawT - tDisarm) / 0.55));
          lightningCat.sit(t, lerp(0.85, 1.65, postU), 0.02, lerp(1.9, 2.6, postU), deg(-34), 0.95);
        }
        vfx.emitSparkBurst(rawT, tDisarm, [0.80, 1.65, 2.0], 20, 9.0, '#ffee22', 0.62);
        vfx.emitSparkBurst(rawT, tDisarm, [0.80, 1.65, 2.0], 12, 7.2, '#22f2ff', 0.55);
        if (rawT >= tDisarm && rawT < tDisarm + 0.14) flashAmt = 1 - (rawT - tDisarm) / 0.14;
      }

      // Open right-side action camera tracking Briggs's charge & Lightning_Cat's mid-air blade disarm!
      camPos = evalVec3([
        [T.s05s, 4.8, 2.55, 4.4],
        [tDisarm, 4.4, 2.25, 4.6],
        [T.s05e, 4.2, 2.15, 4.2],
      ], rawT);
      camLook = [0.25, 1.55, lerp(0.5, 2.1, chargeU)]; camFov = 48;
      activeSightTarget.set(0.6, 1.85, bz); activeTargetAllowPrefix = 'BRIGGS';

    // =========================================================================
    // SCENE 6 (s06): 1-ON-1 AURORA SPIRIT CAT ORBITS BRIGGS + MID-STORY SUBSCRIBE POP-UP!
    // =========================================================================
    } else if (id === 's06') {
      briggs.root.visible = true; auroraCat.root.visible = true; greatsword.visible = true;
      gary.root.visible = false; // Pure clean 1-on-1 focus on Aurora_Spirit_Cat spinning dizzy Briggs!

      // Disarmed greatsword resting cleanly on cobblestones far right
      greatsword.position.set(3.2, 0.14, 0.2); greatsword.rotation.set(deg(90), deg(38), 0);

      // Dizzy Briggs spinning off balance in center plaza!
      briggs.pose(t, {
        x: 0.6, y: 0.02, z: -0.5, yaw: t * 3.8,
        lean: 0.14, roll: Math.sin(t * 7.5) * 0.14,
        aLx: -1.25, aRx: -1.25, aLz: 0.55, aRz: -0.55, seed: 3,
      });
      briggs.setFace('dizzy');

      // 1:1 Aurora_Spirit_Cat orbiting tightly inside 9:16 frame leaving shimmering cyan-pink trails!
      const curP = evalAuroraOrbitBriggs(t);
      const nxtP = evalAuroraOrbitBriggs(t + 0.05);
      auroraCat.glide(t, curP[0], curP[1], curP[2], Math.atan2(nxtP[0] - curP[0], nxtP[2] - curP[2]), 0.26);
      vfx.showAuroraTrail(evalAuroraOrbitBriggs, t, 0.95);

      camPos = evalVec3([[T.s06s, 0.6, 2.75, 6.8], [T.s06e, 1.2, 2.55, 6.2]], t);
      camLook = [0.6, 1.65, -0.5]; camFov = 50;
      activeSightTarget.set(0.6, 1.85, -0.5); activeTargetAllowPrefix = 'BRIGGS';

    // =========================================================================
    // SCENE 7 (s07): TOWERING FROST GUARDIAN CAT LOCKS BOTH VILLAINS IN CRYSTAL ICE!
    // =========================================================================
    } else if (id === 's07') {
      stepmom.root.visible = true; briggs.root.visible = true; frostCat.root.visible = true;
      gary.root.visible = false;
      stepmomHair.updateHair(t, 0.10);

      const slammed = rawT >= tFrostSlam;
      const iceU = slammed ? ease('easeOutBack', clamp((rawT - tFrostSlam) / 0.55)) : 0;

      // Towering 1.85x Frost_Guardian_Cat heroically foreground-left stomping onto cobblestones!
      const stompY = (!slammed && rawT > tFrostSlam - 0.35) ? Math.sin(((rawT - (tFrostSlam - 0.35)) / 0.35) * Math.PI) * 0.85 : 0;
      frostCat.sit(t, -1.75, 0.02 + stompY, -1.2, deg(145), 0.96);

      // Stepmother & Briggs side-by-side on stage (x=-1.45 & x=+1.55) locked cleanly in solid crystal ice blocks!
      stepmom.pose(t, { x: -1.45, y: 0.82, z: -7.2, yaw: deg(12), aLx: -1.65, aRx: -1.65, aLz: 0.3, aRz: -0.3, seed: 2 });
      stepmom.setFace('shock');
      briggs.pose(t, { x: 1.55, y: 0.82, z: -7.2, yaw: deg(-12), aLx: -1.55, aRx: -1.55, aLz: 0.3, aRz: -0.3, seed: 3 });
      briggs.setFace('shock');

      if (slammed) {
        iceBlockL.visible = true; iceBlockR.visible = true;
        iceBlockL.position.set(-1.45, 0.82, -7.2); iceBlockL.scale.set(1, clamp(iceU), 1);
        iceBlockR.position.set(1.55, 0.82, -7.2);  iceBlockR.scale.set(1, clamp(iceU), 1);
        vfx.emitSparkBurst(rawT, tFrostSlam, [-1.45, 1.4, -7.2], 14, 7.5, '#74ecff', 0.72);
        vfx.emitSparkBurst(rawT, tFrostSlam, [1.55, 1.4, -7.2], 14, 7.5, '#74ecff', 0.72);
        if (rawT >= tFrostSlam && rawT < tFrostSlam + 0.16) flashAmt = 1 - (rawT - tFrostSlam) / 0.16;
      }

      if (p < 0.44) {
        // Dramatic low-angle showcase of towering Frost_Guardian_Cat slamming its paws!
        camPos = [1.4, 2.15, 4.8]; camLook = [-1.45, 1.85, -1.2]; camFov = 50;
        activeSightTarget.set(-1.75, 1.85, -1.2); activeTargetAllowPrefix = 'CAT_FROST';
      } else {
        // Crystal-clear side-by-side shot of BOTH Stepmother & Briggs frozen solid in crystal ice blocks!
        camPos = evalVec3([
          [T.s07s + (T.s07e - T.s07s) * 0.44, 0.05, 3.15, -0.4],
          [T.s07e, 0.05, 2.95, -1.2],
        ], t);
        camLook = [0.05, 2.25, -7.2]; camFov = 48;
        activeSightTarget.set(0.05, 2.45, -7.2); activeTargetAllowPrefix = 'STEPMOM';
      }

    // =========================================================================
    // SCENE 8 (s08): MISTER TOM SIGNS INTO GARY'S PALM & MERGES KING STERLING'S CROWN!
    // =========================================================================
    } else if (id === 's08') {
      tom.root.visible = true; barnTabby.root.visible = true;
      const crowned = rawT >= tCrownLand;
      const signPhase = clamp(p / 0.48);
      const liftU = ease('easeInOutCubic', clamp((p - 0.46) / 0.30));

      // Gary standing center-left on Coronation Stage angled open (yaw=42 deg -> ZERO blocking!)
      gary.pose(t, {
        x: -1.05, y: 0.82, z: -7.5, yaw: deg(42),
        aLx: p < 0.50 ? -1.08 : -0.25, aRx: p < 0.50 ? -1.08 : -0.25,
        headX: crowned ? deg(-4) : deg(4), seed: 1,
      });
      gary.setFace('smile');
      garyCirclet.visible = !crowned; // Smoothly replaced by King Sterling's Golden Crown!

      // Rugged Mister Tom facing Gary angled open (yaw=-42 deg, spaced 2.15u -> 100% unobstructed!)
      tom.pose(t, {
        x: 1.10, y: 0.82, z: -7.5, yaw: deg(-42),
        aLx: p < 0.50 ? -1.16 : lerp(-1.16, -2.05, liftU),
        aRx: p < 0.50 ? -1.16 : lerp(-1.16, -2.05, liftU), seed: 4,
      });
      tom.setFace('gentle');

      barnTabby.sit(t, -2.4, 0.82, -7.1, deg(32), 0.15);

      if (p < 0.52) {
        // Warm golden Tactile Sign Language glow between their joined palms!
        vfx.showTactileSignGlow(t, [0.02, 2.30, -6.95], Math.sin(signPhase * Math.PI));
        royalCrown.position.set(3.8, 2.09, -8.4);
      } else if (!crowned) {
        // Tom lifts King Sterling's Golden Crown smoothly straight toward Gary's head!
        royalCrown.position.set(lerp(0.65, -1.05, liftU), lerp(3.15, 3.65, Math.sin(liftU * Math.PI)) - liftU * 0.08, -7.5);
        royalCrown.rotation.set(0, 0, 0);
      } else {
        // MERGED FLUSH ONTO KING GARY'S HEAD CROWN SOCKET (y=1.30 -> ZERO floating gap!)
        lockToSocket(royalCrown, gary.crownSocket, [0, -0.02, 0], [0, 0, 0]);
        vfx.emitSparkBurst(rawT, tCrownLand, [-1.05, 3.45, -7.5], 18, 5.5, '#ffe458', 0.90);
      }

      camPos = evalVec3([
        [T.s08s, 0.05, 3.25, -1.8],
        [T.s08e, -0.35, 3.10, -2.6],
      ], t);
      camLook = [-0.05, 2.55, -7.5]; camFov = 44;
      activeSightTarget.set(-1.05, 2.80, -7.5); activeTargetAllowPrefix = 'HERO_GARY';

    // =========================================================================
    // SCENE 9 + 10 + end_hold: TRILOGY FINALE — LONG LIVE KING GARY & ALL 6 LOYAL CATS!
    // =========================================================================
    } else {
      tom.root.visible = true;
      barnTabby.root.visible = true; ninjaCat.root.visible = true; knightCat.root.visible = true;
      lightningCat.root.visible = true; auroraCat.root.visible = true; frostCat.root.visible = true;
      garyCirclet.visible = false;

      // Newly Crowned King Gary proudly center-stage with King Sterling's Crown merged flush on his head!
      gary.pose(t, { x: 0.0, y: 0.82, z: -7.5, yaw: 0, aRx: -1.45, aLx: -0.25, seed: 1 });
      gary.setFace('smile');
      lockToSocket(royalCrown, gary.crownSocket, [0, -0.02, 0], [0, 0, 0]);

      // Proud Rugged Mister Tom beside King Gary (left stage)
      tom.pose(t, { x: -2.25, y: 0.82, z: -8.0, yaw: deg(12), aRx: -0.55, seed: 4 });
      tom.setFace('proud');

      // Majestic Uncluttered Royal Honor Arc of ALL 6 Official Purrfect Harvest 3D Game Cats!
      // Carefully staggered across front plaza & stage flanks so ZERO cats overlap or cover King Gary!
      barnTabby.sit(t, -1.25, 0.82, -6.2, deg(8), 0.25);
      ninjaCat.sit(t, 1.35, 0.82, -6.2, deg(-8), 0.35);
      knightCat.sit(t, -2.55, 0.02, -4.1, deg(14), 0.35);
      lightningCat.sit(t, 2.55, 0.02, -4.1, deg(-14), 0.45);
      auroraCat.glide(t, 2.45, 2.35, -7.6, deg(-18), 0.14);
      frostCat.sit(t, 1.65, 0.82, -9.2, deg(-10), 0.35);

      vfx.showSummonSeal(t, T.s09s, [0.0, 0.82, -7.5], 16.0, 2.3, '#ffe458', '#62f5ff');

      // Grand Slow Epic Crane-Up framing King Gary, Mister Tom, All 6 Cats & Ocean of Golden Sky Lanterns!
      camPos = evalVec3([
        [T.s09s, 0.0, 3.05, 0.6],
        [T.end_holde, 0.0, 4.45, 3.6],
      ], t);
      camLook = [0.0, 2.45, -7.4]; camFov = 54;
      activeSightTarget.set(0.0, 2.85, -7.5); activeTargetAllowPrefix = 'HERO_GARY';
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
    if (!forceClean) draw2DOverlays(rawT, seg, p, dissolveAmt, flashAmt, speedAmt, id === 's00');
  }

  // AUTOMATED RAYCAST CAMERA-OCCLUSION GUARD!
  const raycaster = new THREE.Raycaster();
  function auditCameraSightline(t, overrideCam = null) {
    updateWorld(clamp(t, 0, DUR - 0.001), overrideCam, true);
    scene.updateMatrixWorld(true);
    const dir = new THREE.Vector3().subVectors(activeSightTarget, camera.position);
    const dist = dir.length();
    if (dist < 0.05) return { clear: true, hit: null };
    dir.normalize();
    raycaster.set(camera.position, dir);
    raycaster.far = Math.max(0.1, dist - 0.75);
    const hits = raycaster.intersectObjects(scene.children, true);
    for (const h of hits) {
      if (!h.object.visible) continue;
      // Ignore additive transparent VFX & sky dome
      const mat = Array.isArray(h.object.material) ? h.object.material[0] : h.object.material;
      if (mat && (mat.transparent && mat.opacity < 0.55 || mat.side === THREE.BackSide)) continue;
      // Walk up to top-level named actor
      let cur = h.object, rootName = h.object.name || 'mesh';
      while (cur.parent && cur.parent !== scene) { cur = cur.parent; if (cur.name) rootName = cur.name; }
      if (rootName.startsWith(activeTargetAllowPrefix)) return { clear: true, hit: null };
      return { clear: false, hit: rootName, dist: Number(h.distance.toFixed(2)), targetDist: Number(dist.toFixed(2)) };
    }
    return { clear: true, hit: null };
  }

  window.SCENE_DUR = DUR;
  window.SCENE_SEGS = voData.segments;
  window.SUB_START = tSubStart;
  window.auditCameraSightline = auditCameraSightline;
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
