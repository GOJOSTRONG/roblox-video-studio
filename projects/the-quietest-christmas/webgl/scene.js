// ============================================================================
// Purrfect Squad — "The Quietest Christmas" (v15, 40-VM TRUE 60 FPS Cinema)
// ============================================================================
// Recurring Purrfect Squad Cast (Holiday R6-Pro Outfits, BLOCKY_SEAMLESS_OK):
//   - Young Gary (`gary_xmas_r6pro.glb`, uniform 0.76x child scale)
//   - Mom Mira   (`mira_xmas_r6pro.glb`, cozy plum bathrobe & glowing phone)
//   - Dad Tom    (`tom_xmas_r6pro.glb`, salt-and-pepper cardigan & laptop)
//   - Grandma Pearl (`pearl_xmas_r6pro.glb`, golden amber kitchen flashback!)
//   - Marmalade  (`cat_marmalade_male_v12.glb`, loyal orange tabby companion!)
//
// Visual & Emotional Craft:
//   - 3 Chiaroscuro Lighting Palettes:
//       1) Today: Sterile cold-blue screen glow + robotic pulsing white tree
//       2) Grandma Pearl Flashback: Warm golden-amber chiaroscuro + glowing bulbs
//       3) 9:00 PM & Bedroom: Deep silver moonlight + diagonal blind stripes
//   - 10 Cycles-Baked Blender 5.3.1 PBR Props (`minY == 0.0000`) + Micro-Details:
//       * Unopened cellophane-sheen silver tablet box + printed 11:58 PM receipt
//       * Live phone camera screen showing tree photo + rising red hearts
//       * Animated 3D mashed-potato house squished flat by Young Gary's fork!
//       * Frosted bay window w/ 3D drifting snow & synchronized LED neighbor roofs
//       * Hinged 3D unfolding lined school paper in crooked green crayon!
//       * Swinging wooden bedroom door + dark UNPLUGGED yellow bulbs w/ loose plug
//   - Natural Dramatic Motion (`natural_drama_acting.js`) + Subtle Drama Faces
//   - Automated 240-Frame Box3 Zero-Float & Zero-Collision Auditor in Gate 2A!
// ============================================================================

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

import {
  setupStudioIBL,
  applyAnimeRimLight,
  createVolumetricGodRay,
  createInstancedParticleField,
} from '/assets/vfx/v12_shader_vfx.js';
import {
  bindR6ProRig,
  evalSpeechActivity,
  attachPropToHand,
} from '/assets/engine/r6_cartoon_acting.js';
import {
  applyNaturalDramaPose,
  dramaticEase,
} from '/assets/engine/natural_drama_acting.js';
import {
  attachComicFaceController,
  evalLipSyncViseme,
} from '/assets/engine/comic_faces_lipsync.js';

const W = 1080;
const H = 1920;
const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const u = clamp((x - e0) / Math.max(1e-6, e1 - e0), 0, 1);
  return u * u * (3 - 2 * u);
};

// EXACT PHYSICAL CONTACT CONSTANTS (matched to Blender 5.3.1 baked props!)
const FLOOR_Y = 0.0;
const SEAT_Y = 1.040;
const TABLE_UNDERSIDE_Y = 2.080;
const TABLE_TOP_Y = 2.240;
const BED_MATTRESS_Y = 1.120;
const GARY_CHILD_SCALE = 0.76;

const params = new URLSearchParams(window.location.search);
const GL_SCALE = clamp(parseFloat(params.get('glscale') || '1.0'), 0.4, 1.0);
const FAST_SHADOW = params.get('fastshadow') === '1';

const outCanvas = document.getElementById('out');
const outCtx = outCanvas.getContext('2d');
const glW = Math.round(W * GL_SCALE);
const glH = Math.round(H * GL_SCALE);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setSize(glW, glH, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// Aura-Reel Filmic Pipeline: linear render -> lush optical bloom -> AuraFilmicPass (ACES + Vignette + S-curve + Shadow Tint + Film Grain!)
renderer.toneMapping = THREE.NoToneMapping;
renderer.toneMappingExposure = 1.00;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#101726');
scene.fog = new THREE.FogExp2('#101726', 0.015);

const camera = new THREE.PerspectiveCamera(46, W / H, 0.10, 160);

const iblHandle = setupStudioIBL(renderer, scene, { intensity: 0.24 });
const composer = new EffectComposer(renderer);
composer.setSize(glW, glH);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(glW, glH), 0.28, 0.56, 0.91);
composer.addPass(bloomPass);

// Exact Aura-Reel Filmic Grade & Post Shader (ported directly from aura-reel/engine/gl.js pFin!)
const auraFilmicPass = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null },
    uExp: { value: 1.06 },
    uFlash: { value: 0.0 },
    uVig: { value: 0.56 },
    uSat: { value: 1.08 },
    uCon: { value: 0.44 },
    uTint: { value: new THREE.Vector3(0.0, 0.012, 0.030) },
    uSeed: { value: 0.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    precision highp float;
    uniform sampler2D tDiffuse;
    uniform float uExp, uFlash, uVig, uSat, uCon, uSeed;
    uniform vec3 uTint;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 q = fract(vec3(p.xyx) * 0.1031);
      q += dot(q, q.yzx + 33.33);
      return fract((q.x + q.y) * q.z);
    }
    vec3 aces(vec3 x) {
      return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
    }
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      c += vec3(1.0, 0.97, 0.90) * uFlash;
      c *= uExp;
      // Signature Aura-Reel cinematic vignette pulling focus onto hero!
      vec2 p = (vUv - 0.5) * vec2(0.86, 1.0);
      float vg = smoothstep(0.95, 0.28, length(p) * 1.36);
      c *= mix(1.0, vg, uVig);
      // ACES Filmic tone mapping + gamma + S-curve film contrast + shadow lift tint!
      c = aces(c * 0.88);
      c = pow(max(c, 0.0), vec3(1.0 / 2.2));
      float l = dot(c, vec3(0.30, 0.59, 0.11));
      c = mix(vec3(l), c, uSat);
      c = mix(c, c * c * (3.0 - 2.0 * c), uCon);
      c += uTint * (1.0 - l) * (1.0 - l);
      c = clamp(c, 0.0, 1.0);
      // Subtle organic cinema film grain (Aura-Reel signature!)
      c += (hash12(gl_FragCoord.xy + uSeed * 61.0) - 0.5) * 0.020;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }
  `,
});
composer.addPass(auraFilmicPass);

// ============================================================================
// 1. PROCEDURAL TEXTURES (WOOD FLOORS, WALLS, LAPTOP, PHONE, NOTE & PORTRAIT)
// ============================================================================

function makeWoodFloorTexture(baseRgb = [74, 58, 48], darkRgb = [48, 36, 30]) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.fillStyle = `rgb(${baseRgb[0]},${baseRgb[1]},${baseRgb[2]})`;
  ctx.fillRect(0, 0, 1024, 1024);
  const rows = 18;
  const rh = 1024 / rows;
  for (let r = 0; r < rows; r++) {
    const sh = ((r * 37) % 14) - 7;
    ctx.fillStyle = `rgb(${clamp(baseRgb[0] + sh, 0, 255)}, ${clamp(baseRgb[1] + Math.round(sh * 0.8), 0, 255)}, ${clamp(baseRgb[2] + Math.round(sh * 0.7), 0, 255)})`;
    ctx.fillRect(0, r * rh + 2, 1024, rh - 3);
    ctx.fillStyle = `rgba(${darkRgb[0]}, ${darkRgb[1]}, ${darkRgb[2]}, 0.42)`;
    ctx.fillRect(0, r * rh, 1024, 2);
    const off = (r % 2) * 180 + ((r * 53) % 110);
    for (let x = off; x < 1024; x += 260) ctx.fillRect(x, r * rh, 3, rh);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2.5);
  return tex;
}

function makeModernWallTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#2a3344');
  g.addColorStop(0.76, '#333e52');
  g.addColorStop(0.77, '#455166');
  g.addColorStop(0.91, '#262f3e');
  g.addColorStop(0.92, '#cfd6e2');
  g.addColorStop(1.0, '#bcc6d6');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function makeWarmKitchenWallTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#c89b64');
  g.addColorStop(0.62, '#b2824e');
  g.addColorStop(0.63, '#6e4526');
  g.addColorStop(1.0, '#4e2e18');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(32, 16, 6, 0.25)';
  ctx.lineWidth = 4;
  for (let x = 0; x < 512; x += 36) {
    ctx.beginPath(); ctx.moveTo(x, 322); ctx.lineTo(x, 512); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function makeBedroomWallTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#131d32');
  g.addColorStop(0.75, '#192640');
  g.addColorStop(0.92, '#111a2c');
  g.addColorStop(1.0, '#2a3752');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  // Faint starry child-room wallpaper speckles!
  ctx.fillStyle = 'rgba(182, 208, 255, 0.14)';
  for (let i = 0; i < 42; i++) {
    const sx = (i * 97 + 23) % 500;
    const sy = (i * 61 + 19) % 360;
    ctx.beginPath(); ctx.arc(sx, sy, (i % 3) + 1.5, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function makeRugTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9aa3b2';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#7c8698';
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, 464, 464);
  ctx.strokeStyle = 'rgba(225, 232, 244, 0.45)';
  ctx.lineWidth = 4;
  for (let i = 64; i < 448; i += 48) {
    ctx.beginPath(); ctx.moveTo(40, i); ctx.lineTo(472, i); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Diegetic Dark-Mode Email & Spreadsheet Screen for Dad Tom's Laptop (crisp & zero whiteout bloom!)
function makeLaptopScreenTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#142238';
  ctx.fillRect(0, 0, 512, 320);
  // Top bar
  ctx.fillStyle = '#1e3c6e';
  ctx.fillRect(0, 0, 512, 42);
  ctx.fillStyle = '#dceeff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('INBOX (14) — DEC 25', 16, 28);
  // Red urgent badge
  ctx.fillStyle = '#d43a48';
  ctx.fillRect(368, 8, 128, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('URGENT: Q1', 382, 26);
  // Spreadsheet / email grid lines
  ctx.strokeStyle = '#294266';
  ctx.lineWidth = 2;
  for (let y = 64; y < 308; y += 34) {
    ctx.beginPath(); ctx.moveTo(14, y); ctx.lineTo(498, y); ctx.stroke();
  }
  for (let x = 140; x < 480; x += 110) {
    ctx.beginPath(); ctx.moveTo(x, 42); ctx.lineTo(x, 308); ctx.stroke();
  }
  ctx.fillStyle = '#a8cdf2';
  ctx.font = '15px monospace';
  const rows = [
    'RE: Dec 26 Forecast     $14,820   PENDING',
    'URGENT: Client Deck     REVIEW    TODAY',
    'Q1 Payroll Sheet        UPDATED   SENT',
    'Holiday Audit Signoff   DUE 8AM   OPEN',
    'RE: Supplier Invoice    $6,410    WAIT',
  ];
  for (let i = 0; i < rows.length; i++) {
    ctx.fillText(rows[i], 18, 90 + i * 34);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Live Diegetic Phone Screen for Mom Mira (Camera -> Posted Tree Photo + Rising Hearts!)
function createLivePhoneScreen() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  function update(mode, heartsFrac, t) {
    ctx.fillStyle = '#0f1624';
    ctx.fillRect(0, 0, 256, 512);
    // Bright feed photo preview area
    const pg = ctx.createLinearGradient(0, 56, 0, 340);
    pg.addColorStop(0, '#c2daf6');
    pg.addColorStop(1, '#324664');
    ctx.fillStyle = pg;
    ctx.fillRect(16, 58, 224, 280);
    // Tiny stylized white tree + red-sweater Gary silhouette inside photo!
    ctx.fillStyle = '#f2f7ff';
    ctx.beginPath(); ctx.moveTo(156, 92); ctx.lineTo(106, 280); ctx.lineTo(206, 280); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b42834';
    ctx.fillRect(62, 210, 44, 62);
    ctx.fillStyle = '#f6cca8';
    ctx.fillRect(68, 174, 32, 32);
    ctx.fillStyle = '#e8c068';
    ctx.fillRect(64, 162, 40, 18);

    if (mode === 'camera') {
      // Clean viewfinder corner brackets
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.strokeRect(26, 68, 204, 260);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(128, 428, 30, 0, Math.PI * 2); ctx.fill();
    } else {
      // Social feed hearts bar + rising red hearts!
      const likes = Math.max(12, Math.round(14 + heartsFrac * 84));
      ctx.fillStyle = '#ff4b6e';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(`♥ ${likes}`, 24, 386);
      ctx.fillStyle = '#dce8ff';
      ctx.font = '18px sans-serif';
      ctx.fillText('So blessed! #Christmas', 24, 422);
      // Animated tiny floating hearts strictly inside phone display!
      for (let i = 0; i < 4; i++) {
        const hy = 355 - (((t * 1.1 + i * 0.27) % 1.0) * 180);
        const hx = 192 + Math.sin(t * 4 + i * 2) * 14;
        ctx.fillStyle = `rgba(255, 75, 110, ${0.85 * (1 - (355 - hy) / 180)})`;
        ctx.font = 'bold 26px sans-serif';
        ctx.fillText('♥', hx, hy);
      }
    }
    tex.needsUpdate = true;
  }
  update('feed', 0.2, 0);
  return { tex, update };
}

// Diegetic Warm Mantel Portrait of Grandma Pearl & Young Gary!
function makeGrandmaPortraitTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 320;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 320);
  g.addColorStop(0, '#ffd480');
  g.addColorStop(1, '#9c622e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 320);
  // Warm golden bokeh dots
  ctx.fillStyle = 'rgba(255, 246, 200, 0.55)';
  for (const [x, y, r] of [[44, 52, 16], [208, 66, 20], [182, 126, 12], [68, 110, 14]]) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // Stylized Grandma Pearl + Little Gary warm silhouettes
  ctx.fillStyle = '#3c7a58'; ctx.fillRect(46, 184, 78, 124);
  ctx.fillStyle = '#f5d4bc'; ctx.fillRect(62, 118, 46, 48);
  ctx.fillStyle = '#6c487c'; ctx.fillRect(54, 102, 62, 26);
  ctx.fillStyle = '#b42834'; ctx.fillRect(136, 204, 62, 104);
  ctx.fillStyle = '#f6cca8'; ctx.fillRect(148, 152, 38, 40);
  ctx.fillStyle = '#ecc060'; ctx.fillRect(142, 138, 50, 22);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Diegetic Printed Barcode Receipt Slip (`DELIVERED 11:58 PM — NO GIFT NOTE`)
function makeReceiptTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f5f4ee';
  ctx.fillRect(0, 0, 256, 192);
  ctx.fillStyle = '#222630';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('DEC 25 - 11:58 PM', 18, 36);
  ctx.font = '16px monospace';
  ctx.fillText('EXPRESS DELIVERY', 18, 66);
  ctx.fillText('GIFT NOTE: NONE', 18, 92);
  // Crisp barcode stripes
  for (let x = 22; x < 232; x += 6) {
    const w = ((x * 13) % 4) === 0 ? 4 : 2;
    ctx.fillRect(x, 114, w, 54);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// HERO DIEGETIC 3D GREEN-CRAYON LINED SCHOOL NOTE (100% Phone-Readable!)
function makeCrayonNoteTexture() {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 1024;
  const ctx = c.getContext('2d');

  // Warm cream lined elementary school paper!
  ctx.fillStyle = '#fbf7eb';
  ctx.fillRect(0, 0, 768, 1024);

  // Subtle paper fiber grain & horizontal center fold shadow
  const fg = ctx.createLinearGradient(0, 470, 0, 554);
  fg.addColorStop(0, 'rgba(90, 76, 56, 0.00)');
  fg.addColorStop(0.5, 'rgba(90, 76, 56, 0.14)');
  fg.addColorStop(1, 'rgba(90, 76, 56, 0.00)');
  ctx.fillStyle = fg;
  ctx.fillRect(0, 470, 768, 84);

  // Classic blue ruled notebook lines + pink left margin line + 3 binder holes
  ctx.strokeStyle = 'rgba(98, 154, 224, 0.45)';
  ctx.lineWidth = 3;
  for (let y = 110; y < 980; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(768, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(226, 116, 134, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(92, 0); ctx.lineTo(92, 1024); ctx.stroke();

  ctx.fillStyle = '#d4d0c4';
  for (const hy of [160, 512, 864]) {
    ctx.beginPath(); ctx.arc(44, hy, 18, 0, Math.PI * 2); ctx.fill();
  }

  // Hand-pressed crooked green crayon lettering (generous margins so ZERO letters touch edges!)
  const lines = [
    ['Dear Santa,', 128, 166, -0.022, 50],
    ["I don't need any", 126, 294, 0.012, 42],
    ['presents this year.', 130, 358, -0.015, 42],
    ['You can take the', 124, 424, 0.010, 42],
    ['tablet back.', 132, 488, -0.010, 42],
    ['Can you please break', 124, 616, 0.012, 41],
    ['the Wi-Fi for just', 130, 680, -0.014, 42],
    ['one day?', 134, 744, 0.018, 46],
    ['I miss when Christmas', 122, 816, -0.010, 40],
    ['was loud.', 132, 880, 0.015, 44],
    ['— Gary', 442, 956, -0.026, 52],
  ];

  for (const [txt, x, y, rot, sz] of lines) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.font = `bold ${sz}px "Comic Sans MS", "Chalkboard SE", cursive, sans-serif`;
    ctx.fillStyle = 'rgba(34, 118, 56, 0.88)';
    ctx.fillText(txt, 0, 0);
    ctx.fillStyle = 'rgba(54, 152, 76, 0.45)';
    ctx.fillText(txt, 2, -1.5);
    ctx.restore();
  }

  // Tiny drawn green crayon Christmas star & sad tiny stick-family doodle in corner!
  ctx.strokeStyle = '#2a8242';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(640, 118); ctx.lineTo(656, 156); ctx.lineTo(696, 160);
  ctx.lineTo(664, 184); ctx.lineTo(674, 224); ctx.lineTo(640, 200);
  ctx.lineTo(606, 224); ctx.lineTo(616, 184); ctx.lineTo(584, 160);
  ctx.lineTo(624, 156); ctx.closePath();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ============================================================================
// 2. AURA-REEL BOLD SERIF GOLD / ICE-BLUE / ITALIC ORNAMENTAL CAPTIONS!
//    (Ported directly from aura-reel/engine/captions.js — ZERO boxes/containers!)
// ============================================================================

const AURA_SERIF = '"Palatino Linotype", "Book Antiqua", Palatino, "Liberation Serif", "DejaVu Serif", Georgia, serif';

function buildCaptionChunks(words, dropStart, dropEnd, endHoldStart, hookEnd) {
  const chunks = [];
  let cur = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w.start >= dropStart - 0.05 && w.end <= dropEnd + 0.05) continue;
    if (w.start >= endHoldStart) continue;
    const prev = cur.length ? cur[cur.length - 1] : null;
    const gap = prev ? (w.start - prev.end) : 0;
    const spkChanged = prev && prev.speaker !== w.speaker;
    const lenSum = cur.reduce((s, x) => s + x.text.length + 1, 0);
    if (cur.length >= 3 || (cur.length >= 2 && (lenSum + w.text.length > 22 || gap > 0.32)) || spkChanged) {
      chunks.push({
        words: cur,
        start: cur[0].start,
        end: cur[cur.length - 1].end,
        speaker: cur[0].speaker,
        isHookTop: cur[0].start < Math.min(3.6, hookEnd * 0.45),
      });
      cur = [];
    }
    cur.push(w);
  }
  if (cur.length) {
    chunks.push({
      words: cur,
      start: cur[0].start,
      end: cur[cur.length - 1].end,
      speaker: cur[0].speaker,
      isHookTop: cur[0].start < Math.min(3.6, hookEnd * 0.45),
    });
  }
  return chunks;
}

function drawCaptions2D(ctx, t, chunks, dropStart, dropEnd, endHoldStart, letterEnd) {
  // Strictly clear during dead silence vacuum AND 2.3s moonlight stillness hold!
  if (t >= dropStart - 0.04 && t <= dropEnd + 0.04) return;
  if (t >= endHoldStart + 0.15) return;

  let active = null;
  for (let i = 0; i < chunks.length; i++) {
    if (t >= chunks[i].start - 0.04 && t <= chunks[i].end + 0.12) {
      active = chunks[i];
      break;
    }
  }
  if (!active) return;

  // Aura-Reel exact 1-frame crisp pop-in & smooth fade-out!
  const t0 = active.start;
  const t1 = active.end + 0.10;
  const p = smoothstep(t0 - 0.03, t0 + 0.05, t);
  const q = 1.0 - smoothstep(t1 - 0.05, t1, t);
  const pop = 0.90 + 0.10 * p + 0.035 * Math.sin(clamp((t - t0) / 0.20, 0, 1) * Math.PI);
  const alpha = clamp(p * 1.4, 0, 1) * q;
  if (alpha <= 0.01) return;

  const fullText = active.words.map((w) => w.text).join(' ');
  const isHero = active.speaker === 'gary';
  const isGoldStress = active.isHookTop || /wi-fi|santa|loud|magic|unplugged|plastic|note/i.test(fullText);
  const isItalicTender = active.speaker === 'mira' || /okay|tired|silent|asleep/i.test(fullText);

  const st = isHero ? 'h' : (isGoldStress ? 'g' : (isItalicTender ? 'i' : 'w'));
  const fontSize = st === 'h' ? 104 : (st === 'g' ? 100 : 88);
  const inLetterClose = t >= dropEnd && t < letterEnd;
  const y0 = active.isHookTop ? 385 : (inLetterClose ? 1565 : 1390); // Clear below green-crayon note!
  const orn = active.isHookTop && active.start < 1.8;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textBaseline = 'alphabetic';
  ctx.translate(W * 0.5, y0 + 26);
  ctx.scale(pop, pop);

  const displayWords = active.words.map((w) => ({
    ...w,
    label: (st === 'g' && active.isHookTop) ? w.text.toUpperCase() : w.text,
  }));

  ctx.font = `${st === 'i' ? 'italic ' : ''}bold ${fontSize}px ${AURA_SERIF}`;
  const spW = ctx.measureText(' ').width;
  const widths = displayWords.map((w) => ctx.measureText(w.label).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + spW * Math.max(0, displayWords.length - 1);
  const fit = Math.min(1.0, 965 / Math.max(1, totalW));
  ctx.scale(fit, fit);

  let x = -totalW * 0.5;
  for (let i = 0; i < displayWords.length; i++) {
    const w = displayWords[i];
    const isNow = t >= w.start - 0.02 && t <= w.end + 0.06;
    const wSt = isNow ? (st === 'h' ? 'h' : 'g') : st;

    const grad = ctx.createLinearGradient(0, -fontSize * 0.72, 0, fontSize * 0.14);
    if (wSt === 'g') {
      grad.addColorStop(0.0, '#fff8e2');
      grad.addColorStop(0.5, '#f6dfa6');
      grad.addColorStop(1.0, '#d9ad62');
    } else if (wSt === 'i') {
      grad.addColorStop(0.0, '#fffdf4');
      grad.addColorStop(1.0, '#f1e6c4');
    } else if (wSt === 'h') {
      grad.addColorStop(0.0, '#ffffff');
      grad.addColorStop(0.6, '#eef4ff');
      grad.addColorStop(1.0, '#b9cdf2');
    } else {
      grad.addColorStop(0.0, '#ffffff');
      grad.addColorStop(0.6, '#fbfcff');
      grad.addColorStop(1.0, '#dfe6f3');
    }

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(8, 14, 34, 0.88)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 5;
    ctx.lineWidth = 13;
    ctx.strokeStyle = wSt === 'h' ? '#14245c' : (wSt === 'w' ? '#10183a' : '#1b1a2c');
    ctx.strokeText(w.label, x, 0);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.lineWidth = 9;
    ctx.strokeText(w.label, x, 2);
    ctx.fillStyle = grad;
    ctx.fillText(w.label, x, 0);
    ctx.restore();

    x += widths[i] + spW;
  }

  // Signature Aura-Reel animated golden ornamental rule + center ring & gold dot under Hook!
  if (orn) {
    const e = smoothstep(t0 + 0.04, t0 + 0.38, t) * 205;
    ctx.strokeStyle = '#c8a259';
    ctx.lineWidth = 3;
    ctx.shadowColor = 'rgba(8, 14, 34, 0.90)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(-e, 74); ctx.lineTo(-24, 74);
    ctx.moveTo(24, 74); ctx.lineTo(e, 74);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 74, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#f3dda0';
    ctx.beginPath(); ctx.arc(0, 74, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ============================================================================
// 3. ASYNC SCENE INITIALIZATION (LOAD 4 R6-PRO CHARS + 10 BLENDER PBR PROPS!)
// ============================================================================

async function init() {
  const [wordsResp, syncResp] = await Promise.all([
    fetch('/projects/the-quietest-christmas/assets/audio/vo-words.json'),
    fetch('/projects/the-quietest-christmas/assets/sim/timeline-sync.json'),
  ]);
  const wd = await wordsResp.json();
  const T = await syncResp.json();
  const words = wd.words || [];
  const dur = T.duration;
  const captionChunks = buildCaptionChunks(words, T.t_drop_start, T.t_drop_end, T.t_ending_end, T.t_wake_memory);

  const loader = new GLTFLoader();
  const loadGLB = (url) => new Promise((res, rej) => loader.load(url, (g) => res(g.scene), undefined, rej));

  const [
    garyRoot, miraRoot, tomRoot, pearlRoot, marmaladeRoot,
    whiteTreeBase, sofaBase, tableBase, chairBase, laptopBase,
    tabletGiftBase, deliveryBoxesBase, mantelBase, childBedBase, vintageBulbsBase,
  ] = await Promise.all([
    loadGLB('/assets/characters/gary_xmas_r6pro.glb'),
    loadGLB('/assets/characters/mira_xmas_r6pro.glb'),
    loadGLB('/assets/characters/tom_xmas_r6pro.glb'),
    loadGLB('/assets/characters/pearl_xmas_r6pro.glb'),
    loadGLB('/assets/props/cat_marmalade_male_v12.glb'),
    loadGLB('/assets/props/prop_xmas_white_tree_v15.glb'),
    loadGLB('/assets/props/prop_xmas_modern_sofa_v15.glb'),
    loadGLB('/assets/props/prop_xmas_dining_table_v15.glb'),
    loadGLB('/assets/props/prop_xmas_dining_chair_v15.glb'),
    loadGLB('/assets/props/prop_xmas_laptop_v15.glb'),
    loadGLB('/assets/props/prop_xmas_tablet_gift_v15.glb'),
    loadGLB('/assets/props/prop_xmas_delivery_boxes_v15.glb'),
    loadGLB('/assets/props/prop_xmas_fireplace_mantel_v15.glb'),
    loadGLB('/assets/props/prop_xmas_child_bed_v15.glb'),
    loadGLB('/assets/props/prop_xmas_vintage_bulbs_v15.glb'),
  ]);

  const enableShadows = (obj) => {
    obj.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        if (o.material && o.material.aoMap) o.material.aoMapIntensity = 0.85;
      }
    });
  };
  for (const o of [
    marmaladeRoot, whiteTreeBase, sofaBase, tableBase, chairBase, laptopBase,
    tabletGiftBase, deliveryBoxesBase, mantelBase, childBedBase, vintageBulbsBase,
  ]) enableShadows(o);

  // ============================================================================
  // 4. LIGHTING RIG (DYNAMIC 3-PALETTE CHIAROSCURO!)
  // ============================================================================
  const hemiLight = new THREE.HemisphereLight('#8cb4e6', '#202636', 0.28);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#cbe0fa', 1.35);
  keyLight.position.set(-9.0, 9.5, 5.5);
  keyLight.castShadow = true;
  const sRes = FAST_SHADOW ? 1024 : 2048;
  keyLight.shadow.mapSize.set(sRes, sRes);
  keyLight.shadow.camera.left = -10; keyLight.shadow.camera.right = 10;
  keyLight.shadow.camera.top = 10; keyLight.shadow.camera.bottom = -10;
  keyLight.shadow.camera.near = 1; keyLight.shadow.camera.far = 32;
  keyLight.shadow.normalBias = 0.04;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight('#7ea8dc', 0.34);
  fillLight.position.set(7.0, 5.0, 7.5);
  scene.add(fillLight);

  // Practical screen & practical warm lights (chilled screen blue vs warm Grandma amber!)
  const laptopGlowLight = new THREE.PointLight('#58aeff', 3.4, 8.0, 1.6);
  const phoneGlowLight = new THREE.PointLight('#64b8ff', 2.8, 6.5, 1.6);
  const treeLedLight = new THREE.PointLight('#dff0ff', 2.4, 11.0, 1.5);
  const warmAmberLight = new THREE.PointLight('#ffbd58', 0.0, 14.0, 1.4);
  const flashLight = new THREE.PointLight('#ffffff', 0.0, 16.0, 1.2);
  scene.add(laptopGlowLight, phoneGlowLight, treeLedLight, warmAmberLight, flashLight);

  // ============================================================================
  // 5. SET 1 — MODERN SNOWY LIVING ROOM (`roomModern`)
  // ============================================================================
  const roomModern = new THREE.Group();
  scene.add(roomModern);

  const modernFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(17.0, 17.0),
    new THREE.MeshStandardMaterial({ map: makeWoodFloorTexture([72, 60, 52], [42, 34, 28]), roughness: 0.56 })
  );
  modernFloor.rotation.x = -Math.PI * 0.5;
  modernFloor.receiveShadow = true;
  roomModern.add(modernFloor);

  const livingRug = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.02, 4.8),
    new THREE.MeshStandardMaterial({ map: makeRugTexture(), roughness: 0.92 })
  );
  livingRug.position.set(0.3, 0.01, -0.4);
  livingRug.receiveShadow = true;
  roomModern.add(livingRug);

  const modernWallMat = new THREE.MeshStandardMaterial({ map: makeModernWallTexture(), roughness: 0.78 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(16.6, 9.2, 0.30), modernWallMat);
  backWall.position.set(0.0, 4.6, -7.2);
  backWall.receiveShadow = true;
  roomModern.add(backWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.30, 9.2, 16.6), modernWallMat);
  rightWall.position.set(7.6, 4.6, 0.8);
  rightWall.receiveShadow = true;
  roomModern.add(rightWall);

  // Left Wall with Tall Frosted Bay Window Cutout (`X = -7.2`, Window Z in [-2.4, +2.6], Y in [1.3, 6.7])
  const lwBack = new THREE.Mesh(new THREE.BoxGeometry(0.30, 9.2, 5.2), modernWallMat);
  lwBack.position.set(-7.2, 4.6, -4.9);
  const lwFront = new THREE.Mesh(new THREE.BoxGeometry(0.30, 9.2, 6.2), modernWallMat);
  lwFront.position.set(-7.2, 4.6, 5.7);
  const lwBot = new THREE.Mesh(new THREE.BoxGeometry(0.30, 1.4, 5.2), modernWallMat);
  lwBot.position.set(-7.2, 0.7, 0.1);
  const lwTop = new THREE.Mesh(new THREE.BoxGeometry(0.30, 2.5, 5.2), modernWallMat);
  lwTop.position.set(-7.2, 7.95, 0.1);
  roomModern.add(lwBack, lwFront, lwBot, lwTop);

  // Black-steel modern window mullions + frosty translucent glass pane
  const mullionMat = new THREE.MeshStandardMaterial({ color: '#1b202b', roughness: 0.35, metalness: 0.75 });
  for (const mz of [-2.4, -0.73, 0.93, 2.6]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 5.4, 0.11), mullionMat);
    m.position.set(-7.2, 4.05, mz);
    roomModern.add(m);
  }
  for (const my of [1.4, 4.05, 6.7]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 5.15), mullionMat);
    m.position.set(-7.2, my, 0.1);
    roomModern.add(m);
  }
  const frostGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(5.05, 5.25),
    new THREE.MeshStandardMaterial({ color: '#a8cef2', transparent: true, opacity: 0.18, roughness: 0.15, metalness: 0.15 })
  );
  frostGlass.rotation.y = Math.PI * 0.5;
  frostGlass.position.set(-7.18, 4.05, 0.1);
  roomModern.add(frostGlass);

  // Outside Snowy Winter Neighborhood Skyline (Synchronized LED Rooflines + Blue-Lit Windows!)
  const outsideGroup = new THREE.Group();
  roomModern.add(outsideGroup);
  const winterSky = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 18),
    new THREE.MeshBasicMaterial({ color: '#3b4e6e' })
  );
  winterSky.rotation.y = Math.PI * 0.5;
  winterSky.position.set(-23.0, 6.2, 0.0);
  outsideGroup.add(winterSky);

  const snowGround = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 28),
    new THREE.MeshStandardMaterial({ color: '#d8e6f6', roughness: 0.88 })
  );
  snowGround.rotation.x = -Math.PI * 0.5;
  snowGround.position.set(-15.5, 0.0, 0.0);
  outsideGroup.add(snowGround);

  const neighborLeds = [];
  const houseMat = new THREE.MeshStandardMaterial({ color: '#242e40', roughness: 0.82 });
  const snowRoofMat = new THREE.MeshStandardMaterial({ color: '#dde9f7', roughness: 0.78 });
  const blueWinMat = new THREE.MeshBasicMaterial({ color: '#78beff' });
  for (let hi = 0; hi < 4; hi++) {
    const hz = -6.2 + hi * 4.4;
    const hx = -15.5 - (hi % 2) * 1.4;
    const hBody = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.8, 3.2), houseMat);
    hBody.position.set(hx, 1.9, hz);
    const hRoof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.9, 4), snowRoofMat);
    hRoof.rotation.y = Math.PI * 0.25;
    hRoof.position.set(hx, 4.75, hz);
    outsideGroup.add(hBody, hRoof);
    // Pale blue screen-lit living-room windows on every neighbor house!
    for (const wz of [-0.75, 0.75]) {
      const bw = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.05), blueWinMat);
      bw.rotation.y = Math.PI * 0.5;
      bw.position.set(hx + 1.42, 2.25, hz + wz);
      outsideGroup.add(bw);
    }
    // Synchronized roofline LED chase bulbs
    for (let li = 0; li < 6; li++) {
      const lm = new THREE.MeshBasicMaterial({ color: '#ffffff' });
      const lb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), lm);
      lb.position.set(hx + 1.45, 3.76, hz - 1.35 + li * 0.54);
      outsideGroup.add(lb);
      neighborLeds.push({ mat: lm, phase: hi * 0.7 + li * 0.4 });
    }
  }

  // Drifting 3D InstancedMesh Snowflakes outside the window (single draw call!)
  const snowSwarm = createInstancedParticleField({
    count: 210,
    style: 'rain',
    color: '#eef6ff',
    area: [7.5, 9.0, 14.0],
    origin: [-11.5, 4.5, 0.0],
    size: 0.105,
    speed: 1.25,
    opacity: 0.88,
  });
  roomModern.add(snowSwarm.mesh);

  // Aura-Reel Rule #21: Subtle delicate floating air dust motes indoors in EVERY shot (makes slow-mo visible!)
  const indoorDust = createInstancedParticleField({
    count: 95,
    style: 'dustMotes',
    color: '#cbe2ff',
    area: [11.0, 5.5, 11.0],
    origin: [0.0, 2.8, -0.8],
    size: 0.042,
    speed: 0.34,
    opacity: 0.50,
  });
  roomModern.add(indoorDust.mesh);

  // Place Cycles-Baked Modern Living Room Furniture & Props (exact minY == 0.0000!)
  const mantel = mantelBase.clone();
  mantel.position.set(-0.2, 0.0, -6.30);
  roomModern.add(mantel);

  // Warm portrait canvas of Grandma Pearl mounted flush inside mantel brass frame!
  const portraitMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.68, 0.86),
    new THREE.MeshStandardMaterial({ map: makeGrandmaPortraitTexture(), roughness: 0.35 })
  );
  portraitMesh.position.set(1.37, 4.00, -6.14);
  portraitMesh.rotation.set(-0.12, -0.22, 0.0);
  roomModern.add(portraitMesh);

  const whiteTree = whiteTreeBase.clone();
  whiteTree.position.set(3.55, 0.0, -4.45);
  whiteTree.scale.set(1.04, 1.24, 1.04);
  roomModern.add(whiteTree);
  treeLedLight.position.set(3.55, 3.8, -3.7);

  // 36 Cold Pre-Programmed Timer White LEDs spiraled cleanly on the Modern White Tree
  const treeLeds = [];
  const treeLedGroup = new THREE.Group();
  treeLedGroup.position.copy(whiteTree.position);
  treeLedGroup.scale.copy(whiteTree.scale);
  roomModern.add(treeLedGroup);
  for (let i = 0; i < 36; i++) {
    const u = i / 35;
    const ty = 0.92 + u * 4.25;
    const tr = lerp(1.52, 0.24, u);
    const ang = u * Math.PI * 11.5;
    const lm = new THREE.MeshBasicMaterial({ color: '#e6f4ff' });
    const lb = new THREE.Mesh(new THREE.SphereGeometry(0.064, 8, 8), lm);
    lb.position.set(Math.cos(ang) * tr, ty, Math.sin(ang) * tr);
    treeLedGroup.add(lb);
    treeLeds.push({ mat: lm, mesh: lb, idx: i });
  }

  // Stacked cardboard delivery boxes neatly aligned along right wall (0.60m clear of white tree!)
  const deliveryBoxes = deliveryBoxesBase.clone();
  deliveryBoxes.position.set(6.45, 0.0, -4.65);
  deliveryBoxes.rotation.y = -Math.PI * 0.5;
  roomModern.add(deliveryBoxes);

  // Modern Charcoal Sofa (right side, facing -X toward living room center & tree!)
  const sofa = sofaBase.clone();
  sofa.position.set(5.15, 0.0, 2.35);
  sofa.rotation.y = -Math.PI * 0.5;
  roomModern.add(sofa);

  // Walnut Dining Table + Chair for Dad Tom (left-front, shifted +1.10m Z for generous window & leg clearance!)
  const diningTable = tableBase.clone();
  diningTable.position.set(-3.30, 0.0, 2.28);
  roomModern.add(diningTable);

  const tomChair = chairBase.clone();
  tomChair.position.set(-3.30, 0.0, 4.02);
  tomChair.rotation.y = Math.PI;
  roomModern.add(tomChair);

  // Dad Tom's Open Laptop resting EXACTLY on TABLE_TOP_Y = 2.240 (screen facing +Z toward Tom!)
  const tomLaptop = laptopBase.clone();
  tomLaptop.position.set(-3.30, TABLE_TOP_Y, 2.72);
  roomModern.add(tomLaptop);
  const laptopScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.59),
    new THREE.MeshBasicMaterial({ map: makeLaptopScreenTexture(), color: '#c4dbf5' })
  );
  // Align screen directly onto tilted laptop bezel (Blender Y=0.442->Z=-0.442, Z=0.38->Y=0.38)
  laptopScreen.position.set(-3.30, TABLE_TOP_Y + 0.38, 2.72 - 0.422);
  laptopScreen.rotation.x = 0.30;
  roomModern.add(laptopScreen);
  laptopGlowLight.position.set(-3.30, TABLE_TOP_Y + 1.15, 3.05);

  // Cold Coffee Mug beside Laptop + Takeout Dinner Container w/ Organically Sculpted Mashed-Potato House!
  const coffeeMug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.10, 0.24, 18),
    new THREE.MeshStandardMaterial({ color: '#dce4ef', roughness: 0.30 })
  );
  coffeeMug.position.set(-2.22, TABLE_TOP_Y + 0.12, 2.82);
  roomModern.add(coffeeMug);

  // Dinner Mashed-Potato House Insert Group cleanly left of laptop (visible during s11_dinner_lie!)
  const dinnerGroup = new THREE.Group();
  dinnerGroup.position.set(-4.65, TABLE_TOP_Y, 1.55);
  roomModern.add(dinnerGroup);
  const takeoutTray = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 0.10, 0.76),
    new THREE.MeshStandardMaterial({ color: '#222832', roughness: 0.38 })
  );
  takeoutTray.position.set(0, 0.05, 0);
  dinnerGroup.add(takeoutTray);
  // Warm brown gravy pool + green peas on the takeout tray beside the potato house!
  const gravyPool = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.30, 0.015, 18),
    new THREE.MeshStandardMaterial({ color: '#5c3c22', roughness: 0.28 })
  );
  gravyPool.position.set(0.22, 0.104, 0.12);
  dinnerGroup.add(gravyPool);
  const peaMat = new THREE.MeshStandardMaterial({ color: '#4c8e3e', roughness: 0.45 });
  for (const [px, pz] of [[-0.28, 0.18], [-0.22, 0.24], [-0.32, 0.10], [-0.18, 0.16]]) {
    const pea = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), peaMat);
    pea.position.set(px, 0.12, pz);
    dinnerGroup.add(pea);
  }
  // Organically sculpted mashed-potato house mound (squishes smoothly flat along Y as Gary's fork presses!)
  const potatoHouse = new THREE.Group();
  potatoHouse.position.set(-0.04, 0.10, -0.02);
  dinnerGroup.add(potatoHouse);
  const potMat = new THREE.MeshStandardMaterial({ color: '#f2e2b8', roughness: 0.78 });
  const potBase = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), potMat);
  potBase.scale.set(1.15, 0.68, 0.95);
  potBase.position.y = 0.09;
  const potWall = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.16, 0.24), potMat);
  potWall.position.y = 0.12;
  const potRoof = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.15, 4), potMat);
  potRoof.rotation.y = Math.PI * 0.25;
  potRoof.position.y = 0.26;
  const butterPat = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.035, 0.07),
    new THREE.MeshStandardMaterial({ color: '#f8d868', roughness: 0.35 })
  );
  butterPat.position.set(0.06, 0.30, 0.04);
  potatoHouse.add(potBase, potWall, potRoof, butterPat);
  // Silver Dinner Fork pressing down on the potato house!
  const dinnerFork = new THREE.Group();
  const forkMat = new THREE.MeshStandardMaterial({ color: '#d8e0ec', roughness: 0.22, metalness: 0.90 });
  const fHandle = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.018, 0.42), forkMat);
  fHandle.position.set(0, 0, 0.24);
  const fHead = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.014, 0.14), forkMat);
  fHead.position.set(0, 0, -0.02);
  dinnerFork.add(fHandle, fHead);
  dinnerFork.position.set(0.0, 0.38, 0.08);
  dinnerGroup.add(dinnerFork);

  // CLUE 1 & HERO PROP: Unopened Silver Tablet Gift Box w/ Cellophane Sheen + Printed Receipt! (Flush on FLOOR_Y=0.0!)
  const tabletBoxFloor = tabletGiftBase.clone();
  tabletBoxFloor.position.set(1.55, FLOOR_Y, -3.05);
  tabletBoxFloor.rotation.y = -0.35;
  roomModern.add(tabletBoxFloor);
  // Crisp printed delivery receipt resting visibly right on box corner
  const receiptCard = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38, 0.28),
    new THREE.MeshBasicMaterial({ map: makeReceiptTexture() })
  );
  receiptCard.rotation.x = -Math.PI * 0.5;
  receiptCard.position.set(0.34, 0.172, 0.28);
  tabletBoxFloor.add(receiptCard);
  // Translucent glossy cellophane plastic sheen proving tablet is UNOPENED!
  const cellophaneSheen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.60),
    new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.25 })
  );
  cellophaneSheen.rotation.x = -Math.PI * 0.5;
  cellophaneSheen.position.set(0.0, 0.174, 0.0);
  tabletBoxFloor.add(cellophaneSheen);

  // Handheld copy for Young Gary holding up box during photo!
  const tabletBoxHeld = tabletGiftBase.clone();
  tabletBoxHeld.scale.setScalar(0.86);
  roomModern.add(tabletBoxHeld);

  // CLUE 2: Grandma Pearl's Old Cardboard Keepsake Box near the Frosted Window w/ Dark Bulbs inside!
  const keepsakeBox = new THREE.Group();
  keepsakeBox.position.set(-5.35, 0.0, -3.20);
  keepsakeBox.rotation.y = 0.28;
  roomModern.add(keepsakeBox);
  const ksMat = new THREE.MeshStandardMaterial({ color: '#9c7852', roughness: 0.88 });
  const ksBot = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 0.92), ksMat); ksBot.position.y = 0.03;
  const ksW1 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.52, 0.05), ksMat); ksW1.position.set(0, 0.26, -0.44);
  const ksW2 = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.52, 0.05), ksMat); ksW2.position.set(0, 0.26,  0.44);
  const ksW3 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.92), ksMat); ksW3.position.set(-0.57, 0.26, 0);
  const ksW4 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.92), ksMat); ksW4.position.set( 0.57, 0.26, 0);
  keepsakeBox.add(ksBot, ksW1, ksW2, ksW3, ksW4);
  const keepsakeBulbs = vintageBulbsBase.clone();
  keepsakeBulbs.scale.setScalar(0.72);
  keepsakeBulbs.position.set(-0.08, 0.06, 0.02);
  keepsakeBox.add(keepsakeBulbs);

  // CLUE 1 & CLUE 3: Single Store-Bought Cookie on Paper Napkin + Folded Note Tucked on Inner Tree Skirt!
  const cookieGroup = new THREE.Group();
  cookieGroup.position.set(2.45, 0.086, -4.95);
  roomModern.add(cookieGroup);
  const napkin = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.012, 0.46),
    new THREE.MeshStandardMaterial({ color: '#f2f0ea', roughness: 0.90 })
  );
  napkin.position.y = 0.006;
  const cookie = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.14, 0.038, 18),
    new THREE.MeshStandardMaterial({ color: '#b47a44', roughness: 0.80 })
  );
  cookie.position.set(0.04, 0.030, 0.02);
  cookieGroup.add(napkin, cookie);

  // Small Stocking Cardboard Puzzle Box (Gary shyly offers to Dad Tom in s09_gary_ask!)
  const puzzleBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.12, 0.44),
    new THREE.MeshStandardMaterial({ color: '#3b74b8', roughness: 0.54 })
  );
  roomModern.add(puzzleBox);

  // HERO 3D UNFOLDING GREEN-CRAYON NOTE (Proper Front/Back double-ply so folded exterior is clean blank paper!)
  const noteTex = makeCrayonNoteTexture();
  const noteGroup = new THREE.Group();
  scene.add(noteGroup);
  const noteBackMat = new THREE.MeshStandardMaterial({ color: '#f3eedc', roughness: 0.88, side: THREE.FrontSide });
  // Lower half (UV v: 0.0..0.5) + clean cream back
  const botGeo = new THREE.PlaneGeometry(0.78, 0.52);
  const botUv = botGeo.attributes.uv;
  for (let i = 0; i < botUv.count; i++) botUv.setY(i, botUv.getY(i) * 0.5);
  const noteBot = new THREE.Mesh(botGeo, new THREE.MeshStandardMaterial({ map: noteTex, roughness: 0.84, side: THREE.FrontSide }));
  noteBot.position.set(0, -0.26, 0.002);
  const noteBotBack = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.52), noteBackMat);
  noteBotBack.position.set(0, -0.26, -0.002);
  noteBotBack.rotation.y = Math.PI;
  noteGroup.add(noteBot, noteBotBack);

  const noteTopHinge = new THREE.Group();
  noteGroup.add(noteTopHinge);
  const topGeo = new THREE.PlaneGeometry(0.78, 0.52);
  const topUv = topGeo.attributes.uv;
  for (let i = 0; i < topUv.count; i++) topUv.setY(i, 0.5 + topUv.getY(i) * 0.5);
  const noteTop = new THREE.Mesh(topGeo, new THREE.MeshStandardMaterial({ map: noteTex, roughness: 0.84, side: THREE.FrontSide }));
  noteTop.position.set(0, 0.26, 0.002);
  const noteTopBack = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.52), noteBackMat);
  noteTopBack.position.set(0, 0.26, -0.002);
  noteTopBack.rotation.y = Math.PI;
  noteTopHinge.add(noteTop, noteTopBack);

  // Floor-tucked folded note resting squarely on inner tree skirt beside the cookie!
  const floorFoldedNote = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.016, 0.30),
    new THREE.MeshStandardMaterial({ map: noteTex, roughness: 0.86 })
  );
  floorFoldedNote.position.set(2.20, 0.094, -4.70);
  floorFoldedNote.rotation.y = 0.25;
  roomModern.add(floorFoldedNote);

  // Mom Mira's Smartphone w/ Live Diegetic Screen facing Mira + sleek camera lenses on rear!
  const livePhone = createLivePhoneScreen();
  const phoneGroup = new THREE.Group();
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.44, 0.032),
    new THREE.MeshStandardMaterial({ color: '#1b1f28', roughness: 0.28, metalness: 0.72 })
  );
  const phoneDisp = new THREE.Mesh(
    new THREE.PlaneGeometry(0.21, 0.40),
    new THREE.MeshBasicMaterial({ map: livePhone.tex, color: '#bccfe8' })
  );
  phoneDisp.position.z = -0.018;
  phoneDisp.rotation.y = Math.PI; // Faces Mom Mira's eyes!
  const camIsland = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.095, 0.012),
    new THREE.MeshStandardMaterial({ color: '#323846', roughness: 0.20, metalness: 0.85 })
  );
  camIsland.position.set(-0.045, 0.13, 0.018);
  phoneGroup.add(phoneBody, phoneDisp, camIsland);

  // ============================================================================
  // 6. SET 2 — GRANDMA PEARL'S GOLDEN CHRISTMAS KITCHEN FLASHBACK (`roomGrandma`)
  // ============================================================================
  const roomGrandma = new THREE.Group();
  roomGrandma.visible = false;
  scene.add(roomGrandma);

  const gFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(16.0, 19.0),
    new THREE.MeshStandardMaterial({ map: makeWoodFloorTexture([136, 92, 52], [72, 44, 22]), roughness: 0.48 })
  );
  gFloor.rotation.x = -Math.PI * 0.5;
  gFloor.position.z = 1.2;
  gFloor.receiveShadow = true;
  roomGrandma.add(gFloor);

  const gWallMat = new THREE.MeshStandardMaterial({ map: makeWarmKitchenWallTexture(), roughness: 0.72 });
  const gBack = new THREE.Mesh(new THREE.BoxGeometry(15.0, 8.6, 0.30), gWallMat);
  gBack.position.set(0, 4.3, -5.2);
  const gLeft = new THREE.Mesh(new THREE.BoxGeometry(0.30, 8.6, 18.0), gWallMat);
  gLeft.position.set(-6.4, 4.3, 1.5);
  const gRight = new THREE.Mesh(new THREE.BoxGeometry(0.30, 8.6, 18.0), gWallMat);
  gRight.position.set(6.4, 4.3, 1.5);
  roomGrandma.add(gBack, gLeft, gRight);

  // Glowing golden amber kitchen window (balanced luminance so zero bloom blowout!) & volumetric sunbeam!
  const gWinGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 3.4),
    new THREE.MeshBasicMaterial({ color: '#e6b868' })
  );
  gWinGlow.position.set(0.0, 4.6, -5.02);
  roomGrandma.add(gWinGlow);
  const goldenGodRay = createVolumetricGodRay({
    topRadius: 1.0, bottomRadius: 3.1, height: 7.4,
    color: '#ffd27a', intensity: 0.24,
    position: [0.0, 3.4, -2.5], rotation: [0.55, 0.0, 0.0],
  });
  roomGrandma.add(goldenGodRay.mesh);

  // Rustic wooden kitchen table + cinnamon cookie tray + GLOWING warm yellow vintage bulbs!
  const gTable = tableBase.clone();
  gTable.position.set(0.0, 0.0, -1.65);
  roomGrandma.add(gTable);

  const cookieTray = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.04, 0.80),
    new THREE.MeshStandardMaterial({ color: '#8a8e98', roughness: 0.36, metalness: 0.78 })
  );
  cookieTray.position.set(-1.15, TABLE_TOP_Y + 0.02, -1.55);
  roomGrandma.add(cookieTray);
  const cMat = new THREE.MeshStandardMaterial({ color: '#c4803e', roughness: 0.75 });
  for (let ci = 0; ci < 6; ci++) {
    const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.04, 14), cMat);
    ck.position.set(-1.45 + (ci % 3) * 0.30, TABLE_TOP_Y + 0.055, -1.72 + Math.floor(ci / 3) * 0.32);
    roomGrandma.add(ck);
  }

  // Grandma's GLOWING warm yellow C7 bulbs (emissive warm golden spheres layered over sculpted coil!)
  const grandmaBulbsGlow = vintageBulbsBase.clone();
  grandmaBulbsGlow.position.set(0.45, TABLE_TOP_Y, -1.55);
  grandmaBulbsGlow.scale.setScalar(1.08);
  roomGrandma.add(grandmaBulbsGlow);
  const glowBulbMat = new THREE.MeshBasicMaterial({ color: '#ffe484' });
  for (let bi = 0; bi < 10; bi++) {
    const a = (bi / 10) * Math.PI * 2;
    const gb = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), glowBulbMat);
    gb.position.set(0.45 + Math.cos(a) * 0.38, TABLE_TOP_Y + 0.18 + (bi % 2) * 0.08, -1.55 + Math.sin(a) * 0.28);
    roomGrandma.add(gb);
  }

  const warmMotes = createInstancedParticleField({
    count: 110,
    style: 'dustMotes',
    color: '#ffe08a',
    area: [7.0, 5.2, 7.0],
    origin: [0.0, 2.8, -1.5],
    size: 0.08,
    speed: 0.45,
    opacity: 0.72,
  });
  roomGrandma.add(warmMotes.mesh);

  // ============================================================================
  // 7. SET 3 — YOUNG GARY'S SILVER MOONLIGHT BEDROOM (`roomBedroom`)
  // ============================================================================
  const roomBedroom = new THREE.Group();
  roomBedroom.visible = false;
  scene.add(roomBedroom);

  const bedFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(13.0, 13.0),
    new THREE.MeshStandardMaterial({ map: makeWoodFloorTexture([58, 48, 44], [32, 26, 24]), roughness: 0.62 })
  );
  bedFloor.rotation.x = -Math.PI * 0.5;
  bedFloor.receiveShadow = true;
  roomBedroom.add(bedFloor);

  const bWallMat = new THREE.MeshStandardMaterial({ map: makeBedroomWallTexture(), roughness: 0.84 });
  const bBack = new THREE.Mesh(new THREE.BoxGeometry(11.6, 8.6, 0.30), bWallMat);
  bBack.position.set(0, 4.3, -4.4);
  const bLeft = new THREE.Mesh(new THREE.BoxGeometry(0.30, 8.6, 11.6), bWallMat);
  bLeft.position.set(-5.2, 4.3, 0.8);
  const bRight = new THREE.Mesh(new THREE.BoxGeometry(0.30, 8.6, 11.6), bWallMat);
  bRight.position.set(5.2, 4.3, 0.8);
  roomBedroom.add(bBack, bLeft, bRight);

  // Slanted Silver Moonlight Window-Blind Bars projected diagonally across bedroom wall & bed!
  const moonBarMat = new THREE.MeshBasicMaterial({ color: '#9ec4f8', transparent: true, opacity: 0.16, depthWrite: false });
  for (let i = 0; i < 6; i++) {
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.24), moonBarMat);
    bar.position.set(-0.3, 1.85 + i * 0.52, -4.22);
    bar.rotation.z = -0.22;
    roomBedroom.add(bar);
  }
  const moonBeam = createVolumetricGodRay({
    topRadius: 0.8, bottomRadius: 2.5, height: 6.8,
    color: '#9bc4ff', intensity: 0.16,
    position: [-2.6, 3.3, -1.3], rotation: [0.15, 0.0, -0.78],
  });
  roomBedroom.add(moonBeam.mesh);

  // Aura-Reel floating moonlight dust motes suspended in Gary's dark bedroom!
  const bedroomDust = createInstancedParticleField({
    count: 85,
    style: 'dustMotes',
    color: '#b8d8ff',
    area: [7.5, 4.5, 7.5],
    origin: [-0.2, 2.4, -1.6],
    size: 0.042,
    speed: 0.22,
    opacity: 0.48,
  });
  roomBedroom.add(bedroomDust.mesh);

  // Cozy Oak Child's Bed (EXACT MattressTopY = 1.120!)
  const childBed = childBedBase.clone();
  childBed.position.set(0.0, 0.0, -1.70);
  roomBedroom.add(childBed);

  // Bedside Oak Dresser on Left + UNOPENED Gleaming Silver Tablet Box Sitting Untouched on Floor!
  const dresserMat = new THREE.MeshStandardMaterial({ color: '#6a4b32', roughness: 0.52 });
  const dresser = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.10, 1.15), dresserMat);
  dresser.position.set(-3.65, 1.05, -2.50);
  dresser.castShadow = true; dresser.receiveShadow = true;
  roomBedroom.add(dresser);

  const bedroomTabletBox = tabletGiftBase.clone();
  bedroomTabletBox.position.set(-2.35, 0.0, 1.55);
  bedroomTabletBox.rotation.y = 0.42;
  roomBedroom.add(bedroomTabletBox);

  // DARK, UNPLUGGED Vintage Yellow Bulbs clutched tightly against Young Gary's sleeping chest!
  // (Zero emissive glow — dark glass bulbs + visible loose 2-prong wall plug resting on quilt!)
  const bedDarkBulbs = vintageBulbsBase.clone();
  bedDarkBulbs.scale.setScalar(0.92);
  bedDarkBulbs.position.set(0.06, BED_MATTRESS_Y + 0.64, -2.02);
  bedDarkBulbs.rotation.set(0.12, 0.35, 0.06);
  roomBedroom.add(bedDarkBulbs);

  // Soft tucked navy-blanket drape over sleeping Gary's lower legs (cozy tucked-in silhouette!)
  const tuckBlanket = new THREE.Mesh(
    new THREE.BoxGeometry(2.85, 0.48, 2.08),
    new THREE.MeshStandardMaterial({ color: '#26395e', roughness: 0.90 })
  );
  tuckBlanket.position.set(0.0, BED_MATTRESS_Y + 0.34, -0.72);
  tuckBlanket.receiveShadow = true;
  roomBedroom.add(tuckBlanket);

  // Hinged Wooden Bedroom Door (swings gently open as Dad Tom peeks inside!)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(3.40, 0.0, 2.65);
  roomBedroom.add(doorPivot);
  const doorLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 5.10, 0.14),
    new THREE.MeshStandardMaterial({ color: '#583f2c', roughness: 0.58 })
  );
  doorLeaf.position.set(-1.075, 2.55, 0.0);
  const doorKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 12, 12),
    new THREE.MeshStandardMaterial({ color: '#d8b464', roughness: 0.28, metalness: 0.85 })
  );
  doorKnob.position.set(-1.88, 2.25, -0.11);
  doorPivot.add(doorLeaf, doorKnob);

  // ============================================================================
  // 8. BIND ALL 4 PURRFECT SQUAD R6-PRO RIGS + FACES + MARMALADE CAT!
  // ============================================================================
  scene.add(garyRoot, miraRoot, tomRoot, pearlRoot, marmaladeRoot);

  const gary = bindR6ProRig(garyRoot, 'Gary');
  const mira = bindR6ProRig(miraRoot, 'Mira');
  const tom = bindR6ProRig(tomRoot, 'Tom');
  const pearl = bindR6ProRig(pearlRoot, 'Pearl');

  const faceGary = attachComicFaceController(gary, 'gary', 0.2);
  const faceMira = attachComicFaceController(mira, 'mira', 1.1);
  const faceTom = attachComicFaceController(tom, 'tom', 2.0);
  const facePearl = attachComicFaceController(pearl, 'pearl', 2.8);

  // Seamless back-of-head dark salt-and-pepper hair liner cap on Dad Tom (zero hairline peek from rear angles!)
  if (tom.head) {
    const tomCapLiner = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 0.46, 1.20),
      new THREE.MeshStandardMaterial({ color: '#2d2b30', roughness: 0.72 })
    );
    tomCapLiner.position.set(0.0, 0.96, -0.06);
    tom.head.add(tomCapLiner);
  }

  const rimGary = applyAnimeRimLight(garyRoot, { color: '#9ed0ff', intensity: 0.44, power: 2.6 });
  const rimMira = applyAnimeRimLight(miraRoot, { color: '#9ed0ff', intensity: 0.40, power: 2.6 });
  const rimTom = applyAnimeRimLight(tomRoot, { color: '#9ed0ff', intensity: 0.44, power: 2.6 });
  const rimPearl = applyAnimeRimLight(pearlRoot, { color: '#ffd98a', intensity: 0.54, power: 2.4 });

  // Attach Mom Mira's smartphone cleanly to her right HandSocket!
  attachPropToHand(phoneGroup, mira.hsR, [0.02, -0.06, 0.24], [-0.45, 0.0, 0.0], 1.0);

  // Marmalade the loyal orange tabby cat (Cycles-baked PBR GLB!)
  marmaladeRoot.scale.setScalar(0.38);

  // ============================================================================
  // 9. DETERMINISTIC STORY TIMELINE & CINEMATOGRAPHY EVALUATOR f(t)
  // ============================================================================
  const _camPos = new THREE.Vector3();
  const _camLook = new THREE.Vector3();

  // Compute warm flashback windows:
  //   - Act 1 Grandma Pearl Golden Memory (`t_mem0 .. t_mem1`)
  //   - Act 4 0.42s Pure-Visual Golden Callback Flash right on "I miss when Christmas was loud"!
  const tMem0 = T.t_wake_memory + 4.15;
  const tMem1 = T.t_silent_room - 0.10;
  const tCb0 = T.t_letter_read + (T.t_bedroom_reveal - T.t_letter_read) * 0.72;
  const tCb1 = tCb0 + 0.44;

  function evaluateScene(t) {
    const inHook = t < T.t_wake_memory;
    const inGrandmaMem = (t >= tMem0 && t < tMem1) || (t >= tCb0 && t < tCb1);
    const inBedroom = t >= T.t_bedroom_reveal + 2.80;
    const inNightLiving = (t >= T.t_night_find && !inGrandmaMem && !inBedroom);
    const inDinner = (t >= T.t_dinner_lie + 1.80 && t < T.t_night_find);

    // 1. Toggle 3-set architecture cleanly
    roomModern.visible = !inGrandmaMem && !inBedroom;
    roomGrandma.visible = inGrandmaMem;
    roomBedroom.visible = inBedroom;

    // 2. Dynamic 3-Palette Aura-Reel Chiaroscuro Lighting + Filmic Grade!
    // Slow-motion world clock (Aura-Reel Rule #5: camera moves at real time t while particles & beats float!)
    const inSlowSmile = t >= T.t_flash_drop + 2.55 && t < T.t_flash_drop + 4.10;
    const inSlowSquish = t >= T.t_dinner_lie + 4.70 && t < T.t_dinner_lie + 6.50;
    const inSlowNote = t >= T.t_drop_start && t < T.t_drop_end;
    const worldTime = inSlowSmile
      ? (T.t_flash_drop + 2.55) + (t - (T.t_flash_drop + 2.55)) * 0.26
      : (inSlowSquish
        ? (T.t_dinner_lie + 4.70) + (t - (T.t_dinner_lie + 4.70)) * 0.34
        : (inSlowNote
          ? T.t_drop_start + (t - T.t_drop_start) * 0.24
          : t));

    auraFilmicPass.uniforms.uSeed.value = (t * 24.0) % 97.0;

    if (inGrandmaMem) {
      scene.background.set('#2c190a');
      scene.fog.color.set('#2c190a');
      scene.fog.density = 0.012;
      hemiLight.color.set('#ffe2a8'); hemiLight.groundColor.set('#4c2a12'); hemiLight.intensity = 0.36;
      keyLight.color.set('#ffcf78'); keyLight.intensity = 1.95; keyLight.position.set(-5.5, 6.2, 4.5);
      fillLight.color.set('#ffaa52'); fillLight.intensity = 0.34;
      warmAmberLight.intensity = 6.2; warmAmberLight.position.set(0.45, 3.1, -1.35);
      laptopGlowLight.intensity = 0.0; phoneGlowLight.intensity = 0.0; treeLedLight.intensity = 0.0;
      if ('environmentIntensity' in scene) scene.environmentIntensity = 0.30;
      rimGary.setRim('#ffd98a', 0.52); rimPearl.setRim('#ffd98a', 0.56);
      auraFilmicPass.uniforms.uExp.value = 1.12;
      auraFilmicPass.uniforms.uVig.value = 0.50;
      auraFilmicPass.uniforms.uSat.value = 1.14;
      auraFilmicPass.uniforms.uCon.value = 0.42;
      auraFilmicPass.uniforms.uTint.value.set(0.022, 0.010, 0.000);
      goldenGodRay.update(worldTime);
      warmMotes.update(worldTime);
    } else if (inBedroom) {
      scene.background.set('#070c18');
      scene.fog.color.set('#070c18');
      scene.fog.density = 0.018;
      hemiLight.color.set('#5072ae'); hemiLight.groundColor.set('#0a101e'); hemiLight.intensity = 0.18;
      keyLight.color.set('#9ec6ff'); keyLight.intensity = 1.25; keyLight.position.set(-7.8, 6.0, 1.5);
      fillLight.color.set('#3e5888'); fillLight.intensity = 0.20;
      warmAmberLight.intensity = 0.0; laptopGlowLight.intensity = 0.0; phoneGlowLight.intensity = 0.0; treeLedLight.intensity = 0.0;
      if ('environmentIntensity' in scene) scene.environmentIntensity = 0.20;
      rimGary.setRim('#a8d2ff', 0.52); rimTom.setRim('#8ab8f2', 0.44);
      auraFilmicPass.uniforms.uExp.value = 1.08;
      auraFilmicPass.uniforms.uVig.value = 0.66;
      auraFilmicPass.uniforms.uSat.value = 1.04;
      auraFilmicPass.uniforms.uCon.value = 0.52;
      auraFilmicPass.uniforms.uTint.value.set(0.000, 0.014, 0.040);
      moonBeam.update(worldTime);
      bedroomDust.update(worldTime);
    } else {
      // Modern Living Room (Aura-Reel side key + deep blue-black shadows + glowing cold screens!)
      const duskF = smoothstep(T.t_dinner_lie, T.t_night_find, t);
      const nightF = inNightLiving ? 1.0 : duskF * 0.72;
      scene.background.setRGB(lerp(0.07, 0.04, nightF), lerp(0.11, 0.06, nightF), lerp(0.19, 0.12, nightF));
      scene.fog.color.copy(scene.background);
      scene.fog.density = 0.013;
      hemiLight.color.set('#84b0e8'); hemiLight.groundColor.set('#161c2a');
      hemiLight.intensity = lerp(0.24, 0.14, nightF);
      keyLight.color.set('#c4dcf8');
      keyLight.intensity = lerp(1.55, 0.78, nightF);
      keyLight.position.set(-9.5, 6.8, 4.5); // Low dramatic Aura-Reel side sun!
      fillLight.color.set('#6e9ad4');
      fillLight.intensity = lerp(0.26, 0.15, nightF);
      warmAmberLight.intensity = 0.0;
      if ('environmentIntensity' in scene) scene.environmentIntensity = lerp(0.26, 0.18, nightF);
      rimGary.setRim('#a0d4ff', 0.46); rimMira.setRim('#90c6ff', 0.42); rimTom.setRim('#90c6ff', 0.46);
      auraFilmicPass.uniforms.uExp.value = lerp(1.10, 1.04, nightF);
      auraFilmicPass.uniforms.uVig.value = lerp(0.54, 0.64, nightF);
      auraFilmicPass.uniforms.uSat.value = 1.08;
      auraFilmicPass.uniforms.uCon.value = lerp(0.44, 0.50, nightF);
      auraFilmicPass.uniforms.uTint.value.set(0.000, 0.012, lerp(0.026, 0.038, nightF));

      // Robotic timer pulsing white LEDs on modern tree & synchronized neighbor rooflines!
      const treeOn = !(t >= T.t_wake_memory && t < T.t_silent_room + 0.55);
      const pulseWave = 0.55 + 0.45 * Math.sin(worldTime * 5.2);
      treeLedLight.intensity = treeOn ? (2.0 + pulseWave * 1.2) : 0.0;
      for (let i = 0; i < treeLeds.length; i++) {
        const b = treeLeds[i];
        const on = treeOn && (((Math.floor(worldTime * 2.2) + b.idx) % 3) !== 0 || pulseWave > 0.75);
        b.mat.color.set(on ? '#f0f8ff' : '#4a5a72');
      }
      for (let i = 0; i < neighborLeds.length; i++) {
        const nl = neighborLeds[i];
        const cyc = (Math.floor(worldTime * 2.8 + nl.phase) % 4);
        nl.mat.color.set(['#eef8ff', '#80ccff', '#ffffff', '#68b4ff'][cyc]);
      }
      snowSwarm.update(worldTime);
      indoorDust.update(worldTime);

      // Practical cold blue screen lights! (Restrained intensity so white shirts & lapels stay crisp without blowout!)
      const isSixAmAlone = t >= T.t_wake_memory && t < tMem0;
      const lapOn = !isSixAmAlone && !(t >= T.t_night_find + 7.6);
      laptopGlowLight.intensity = lapOn ? (1.45 + Math.sin(worldTime * 6.0) * 0.14) : 0.0;
      phoneGlowLight.intensity = isSixAmAlone ? 0.0 : (1.25 + Math.sin(worldTime * 4.5) * 0.12);
      phoneGlowLight.position.set(3.85, 3.65, 2.35);
    }

    // 3-Click Camera Flash Optical Wash & Bloom Pulse (Aura-Reel pulse style!)
    let flashPow = 0.0;
    const flashTimes = [T.t_hook + 1.55, T.t_flash_drop + 1.55, T.t_flash_drop + 2.02, T.t_flash_drop + 2.48];
    for (const ft of flashTimes) {
      const dt = t - ft;
      if (dt >= 0 && dt < 0.22) flashPow = Math.max(flashPow, Math.exp(-dt * 18.0));
    }
    flashLight.intensity = flashPow * 12.0;
    flashLight.position.set(2.4, 3.2, -0.8);
    auraFilmicPass.uniforms.uFlash.value = flashPow * 0.42;
    bloomPass.strength = 0.28 + flashPow * 0.50;

    // Speech energies & talking lip-sync visemes!
    const spGary = evalSpeechActivity(t, words, 'gary');
    const spMira = evalSpeechActivity(t, words, 'mira');
    const spTom = evalSpeechActivity(t, words, 'tom');
    const visGary = evalLipSyncViseme(t, words, 'gary');
    const visMira = evalLipSyncViseme(t, words, 'mira');
    const visTom = evalLipSyncViseme(t, words, 'tom');

    // Reset default prop visibilities
    tabletBoxFloor.visible = false;
    tabletBoxHeld.visible = false;
    dinnerGroup.visible = inDinner;
    puzzleBox.visible = false;
    noteGroup.visible = false;
    floorFoldedNote.visible = roomModern.visible && t < T.t_night_find + 7.4;

    // Default character visibility (at 6:00 AM tiptoe "nobody else was up yet"!)
    const isSixAmAlone = t >= T.t_wake_memory && t < tMem0;
    gary.root.visible = true;
    mira.root.visible = roomModern.visible && !isSixAmAlone;
    tom.root.visible = !inGrandmaMem && !isSixAmAlone;
    pearl.root.visible = inGrandmaMem;
    marmaladeRoot.visible = !inGrandmaMem;

    // ============================================================================
    // CHARACTER ACTING, FACES & PROP CHOREOGRAPHY PER STORY BEAT
    // ============================================================================

    if (inGrandmaMem) {
      // GRANDMA PEARL'S GOLDEN KITCHEN MEMORY FLASHBACK (Pearl behind table + Gary front-left -> 1.0m Z gap + BOTH 100% in frame!)
      pearl.root.position.set(0.95, FLOOR_Y, -3.55);
      pearl.root.rotation.set(0, -0.18, 0);
      applyNaturalDramaPose(pearl, 'grandmaUntangleWarm', 'grandmaUntangleWarm', 1, t, {
        baseScale: 1.0, phase: 0.4, lockFeetToFloor: true,
      });
      facePearl.update('joy_closed_eyes', t, { lookX: -0.25 });

      gary.root.position.set(-1.35, FLOOR_Y, 0.35);
      gary.root.rotation.set(0, 0.28, 0);
      applyNaturalDramaPose(gary, 'childHoldBoxUp', 'childHoldBoxUp', 1, t, {
        baseScale: GARY_CHILD_SCALE, phase: 1.2, lockFeetToFloor: true,
      });
      faceGary.update('hopeful_wonder', t, { lookX: 0.25 });

    } else if (inBedroom) {
      // SILVER MOONLIGHT BEDROOM CLIMAX!
      const doorU = smoothstep(T.t_bedroom_reveal + 4.1, T.t_bedroom_reveal + 6.4, t);
      doorPivot.rotation.y = lerp(0.0, 1.18, dramaticEase(doorU));

      // Dad Tom standing quietly in doorway, heartbroken & still
      tom.root.position.set(2.35, FLOOR_Y, 2.05);
      tom.root.rotation.set(0, -2.52, 0);
      applyNaturalDramaPose(tom, 'standDoorwayWatch', 'standDoorwayWatch', 1, t, {
        baseScale: 1.0, breathRate: 1.35, phase: 0.2, lockFeetToFloor: true,
      });
      faceTom.update('heartbroken_realize', t, { lookX: -0.15, lookY: 0.28 });

      // Marmalade curled peacefully ON TOP of navy quilt at foot of Young Gary's bed!
      marmaladeRoot.position.set(0.76, BED_MATTRESS_Y + 0.56, -0.22);
      marmaladeRoot.rotation.set(0, -2.35, 0);

      // Young Gary lying face-up with head DEAD-CENTER on white pillow (Z=-3.23), face gently turned up into moonlight!
      // Rotate X=-PI/2 maps local +Y (head) -> -Z (pillow at Z=-3.26) and local +Z (face) -> +Y (upward into moonlight)!
      gary.root.position.set(0.0, BED_MATTRESS_Y + 0.34, 0.32);
      gary.root.rotation.set(-Math.PI * 0.5, 0.0, 0.0);
      applyNaturalDramaPose(gary, 'childSleepCurled', 'childSleepCurled', 1, t, {
        baseScale: GARY_CHILD_SCALE, breathRate: 1.15, enforceFloor: false, phase: 0.0,
      });
      faceGary.update('sleep_tear', t);

    } else {
      // MODERN SNOWY LIVING ROOM (Cold Open + Act 1..Act 4 Note Discovery!)
      // Default Marmalade curled quietly near frosted window rug
      marmaladeRoot.position.set(-2.55, FLOOR_Y, -1.75);
      marmaladeRoot.rotation.set(0, 0.72, 0);

      // Normalized hook cut clock (100% locked between character blocking & camera cuts!)
      const huHook = clamp(t / Math.max(1e-4, T.t_wake_memory), 0, 1);

      // --- DAD TOM AT WALNUT DINING TABLE (or kneeling / frozen reading note!) ---
      const nightLinU = clamp((t - T.t_night_find) / Math.max(1e-4, T.t_drop_start - T.t_night_find), 0, 1);
      const tomKneel = (t >= T.t_night_find && t < T.t_drop_start && nightLinU >= 0.62) || (inHook && huHook >= 0.76);
      const tomRead = t >= T.t_drop_start && t < T.t_bedroom_reveal + 2.8;

      if (tomKneel) {
        // Kneeling cleanly left of tree skirt reaching RIGHT toward cookie & folded green-crayon note!
        tom.root.position.set(-0.20, FLOOR_Y, -4.55);
        tom.root.rotation.set(0, 1.38, 0);
        const kneelU = inHook ? 1.0 : smoothstep(0.62, 0.74, nightLinU);
        applyNaturalDramaPose(tom, 'standCalm', 'kneelPickNote', kneelU, t, {
          baseScale: 1.0, lockFeetToFloor: false, enforceFloor: true,
        });
        faceTom.update('tired_distracted', t, { lookY: 0.45 });
      } else if (tomRead) {
        // Dad Tom turns toward room (+Z) with blinking white tree shimmering behind him!
        tom.root.position.set(1.45, FLOOR_Y, -2.95);
        tom.root.rotation.set(0, 0.0, 0);
        const tremor = t >= T.t_drop_end ? 0.012 : 0.0;
        applyNaturalDramaPose(tom, 'standReadNoteFrozen', 'standReadNoteFrozen', 1, t, {
          baseScale: 1.0, tremorAmp: tremor, breathRate: 1.3, lockFeetToFloor: true,
        });
        faceTom.update(t >= T.t_drop_end ? 'heartbroken_realize' : 'tired_distracted', t, { lookY: 0.32 });

        // Show HERO 3D UNFOLDING GREEN-CRAYON NOTE facing +Z (100% right-side-up & unmirrored for camera!)
        noteGroup.visible = true;
        const unfoldU = smoothstep(T.t_drop_start + 0.06, T.t_drop_end - 0.08, t);
        noteTopHinge.rotation.x = lerp(Math.PI * 0.94, 0.04, dramaticEase(unfoldU));
        noteGroup.position.set(1.45, 3.05, -1.95);
        noteGroup.rotation.set(-0.14, 0.0, 0.0);
      } else {
        // Seated at Dining Table typing urgent holiday emails (exact 0.17m chest clearance at Z=4.02!)
        tom.root.position.set(-3.30, FLOOR_Y, 4.02);
        tom.root.rotation.set(0, Math.PI, 0);
        const rubEyes = t >= T.t_night_find && nightLinU >= 0.34 && nightLinU < 0.62;
        const typing = !rubEyes && !(t >= T.t_night_find + 7.6);
        applyNaturalDramaPose(
          tom,
          rubEyes ? 'sitTableTyping' : 'sitTableTyping',
          rubEyes ? 'sitTableRubEyes' : 'sitTableTyping',
          rubEyes ? smoothstep(0.34, 0.44, nightLinU) : 1,
          t,
          {
            baseScale: 1.0,
            talkEnergy: spTom.energy,
            typingAmp: typing ? 0.055 : 0.0,
            enforceFloor: false,
            phase: 0.7,
          }
        );
        faceTom.update('tired_distracted', t, { viseme: visTom, lookY: 0.45 });
      }

      // --- MOM MIRA ON CHARCOAL SOFA (Seated cleanly forward of plush backrest at X=4.88, Z=2.35!) ---
      mira.root.position.set(4.88, FLOOR_Y, 2.35);
      mira.root.rotation.set(0, -Math.PI * 0.5, 0);
      const miraPhoto = (inHook && huHook >= 0.24 && huHook < 0.52) || (t >= T.t_mira_photo + 1.4 && t < T.t_flash_drop + 3.1);
      const miraAsleep = t >= T.t_night_find;

      if (miraAsleep) {
        applyNaturalDramaPose(mira, 'sitSofaAsleep', 'sitSofaAsleep', 1, t, {
          baseScale: 1.0, breathRate: 1.25, enforceFloor: false, phase: 1.4,
        });
        faceMira.update('sad_closed', t);
        livePhone.update('feed', 0.95, t);
      } else if (miraPhoto) {
        const upU = inHook ? 1.0 : smoothstep(T.t_mira_photo + 1.4, T.t_mira_photo + 2.0, t);
        applyNaturalDramaPose(mira, 'sitSofaPhoneScroll', 'sitSofaSnapPhoto', upU, t, {
          baseScale: 1.0, talkEnergy: spMira.energy, snappy: true, enforceFloor: false, phase: 1.4,
        });
        faceMira.update('happy_smile', t, { viseme: visMira, lookX: -0.15 });
        livePhone.update('camera', 0.1, t);
      } else {
        const dropU = t >= T.t_flash_drop + 3.1 ? smoothstep(T.t_flash_drop + 3.1, T.t_flash_drop + 3.7, t) : 1.0;
        applyNaturalDramaPose(mira, 'sitSofaSnapPhoto', 'sitSofaPhoneScroll', dropU, t, {
          baseScale: 1.0, talkEnergy: spMira.energy, scrollAmp: 0.045, enforceFloor: false, phase: 1.4,
        });
        faceMira.update('tired_distracted', t, { viseme: visMira, lookY: 0.55 });
        const hFrac = clamp((t - T.t_flash_drop) / 14.0, 0, 1);
        livePhone.update('feed', hFrac, t);
      }

      // --- YOUNG GARY ACTING ARC (Tiptoe -> Posed Photo Smile -> Instant Drop -> Window -> Puzzle -> Dinner -> Gone to Bed!) ---
      if (t >= T.t_night_find) {
        // At 9:00 PM Gary has already gone quietly to bed!
        gary.root.visible = false;
        tabletBoxFloor.visible = true;
      } else if (inHook) {
        if (huHook < 0.24) {
          // Hook Clip 1: Clean unobstructed focus on unopened tablet box under blinking white tree!
          tabletBoxFloor.visible = true;
          gary.root.position.set(-1.65, FLOOR_Y, -2.05);
          gary.root.rotation.set(0, 0.25, 0);
          applyNaturalDramaPose(gary, 'standCalm', 'standCalm', 1, t, { baseScale: GARY_CHILD_SCALE, lockFeetToFloor: true });
          faceGary.update('quiet_hurt', t);
        } else if (huHook < 0.52) {
          // Hook Clip 2: Camera flash! Forced big smile -> INSTANT drop! (100% locked to camera huHook < 0.52!)
          gary.root.position.set(0.85, FLOOR_Y, -2.15);
          gary.root.rotation.set(0, 0.28, 0);
          const dropped = huHook >= 0.37;
          const dU = smoothstep(0.37, 0.45, huHook);
          applyNaturalDramaPose(gary, 'childHoldBoxUp', 'childSmileDrop', dropped ? dU : 0.0, t, {
            baseScale: GARY_CHILD_SCALE, lockFeetToFloor: true,
          });
          faceGary.update(dropped ? 'quiet_hurt' : 'forced_photo_smile', t, { lookY: dropped ? 0.35 : 0.0 });
          tabletBoxHeld.visible = true;
          tabletBoxHeld.scale.setScalar(0.72);
          tabletBoxHeld.position.set(1.12, lerp(2.26, 1.58, dropped ? dU : 0.0), -1.16);
          tabletBoxHeld.rotation.set(0, 0.28, 0);
        } else {
          // Hook Clips 3-4: Tiny Gary sitting by frosted window beside Marmalade + Dad picking up note
          tabletBoxFloor.visible = true;
          gary.root.position.set(-4.65, FLOOR_Y, -1.35);
          gary.root.rotation.set(0, -1.12, 0);
          applyNaturalDramaPose(gary, 'childSitRugWindow', 'childSitRugWindow', 1, t, {
            baseScale: GARY_CHILD_SCALE, enforceFloor: false,
          });
          faceGary.update('quiet_hurt', t, { lookX: -0.25 });
        }
      } else if (t < tMem0) {
        // 6:00 AM wool-sock tiptoe creep into the quiet living room ("nobody else was up yet"!)
        tabletBoxFloor.visible = true;
        const u = smoothstep(T.t_wake_memory, tMem0, t);
        gary.root.position.set(lerp(-0.35, 0.35, u), FLOOR_Y, lerp(3.60, -0.20, u));
        gary.root.rotation.set(0, Math.PI - 0.18, 0);
        applyNaturalDramaPose(gary, 'childTiptoe', 'childTiptoe', 1, t, {
          baseScale: GARY_CHILD_SCALE, walkSpeed: 0.72, tiptoe: true, lockFeetToFloor: true,
        });
        faceGary.update('hopeful_wonder', t, { lookY: -0.10 });
      } else if (t < T.t_mira_photo + 1.0) {
        // Standing tiny in the silent blinking living room
        tabletBoxFloor.visible = true;
        gary.root.position.set(0.55, FLOOR_Y, -1.95);
        gary.root.rotation.set(0, 0.35, 0);
        applyNaturalDramaPose(gary, 'standCalm', 'standCalm', 1, t, { baseScale: GARY_CHILD_SCALE, lockFeetToFloor: true });
        faceGary.update('hopeful_wonder', t, { lookX: 0.25 });
      } else if (t < T.t_window_snow) {
        // Mom's photo -> 3 flashes -> INSTANT smile collapse -> "Okay, Dad" + Clue 1 glance!
        gary.root.position.set(0.85, FLOOR_Y, -2.15);
        gary.root.rotation.set(0, 0.28, 0);
        const holdEnd = T.t_flash_drop + 3.15;
        const dropU = smoothstep(holdEnd, holdEnd + 0.65, t);
        applyNaturalDramaPose(gary, 'childHoldBoxUp', 'childSmileDrop', dropU, t, {
          baseScale: GARY_CHILD_SCALE, talkEnergy: spGary.energy, lockFeetToFloor: true,
        });
        const isPosing = t >= T.t_mira_photo + 1.8 && t < holdEnd;
        const glanceBack = t >= T.t_gary_ok - 0.4;
        faceGary.update(isPosing ? 'forced_photo_smile' : 'quiet_hurt', t, {
          viseme: visGary,
          lookX: glanceBack ? -0.45 : 0.0,
          lookY: isPosing ? 0.0 : 0.30,
        });
        if (dropU < 0.85) {
          tabletBoxHeld.visible = true;
          tabletBoxHeld.scale.setScalar(0.72);
          tabletBoxHeld.position.set(1.12, lerp(2.26, 1.58, dropU), -1.16);
          tabletBoxHeld.rotation.set(0, 0.28, 0);
        } else {
          tabletBoxFloor.visible = true;
        }
      } else if (t < T.t_gary_ask) {
        // Sitting quietly on rug beside Marmalade looking out frosty snowy window (+ Clue 2 keepsake box!)
        tabletBoxFloor.visible = true;
        gary.root.position.set(-4.65, FLOOR_Y, -1.35);
        gary.root.rotation.set(0, -1.12, 0);
        applyNaturalDramaPose(gary, 'childSitRugWindow', 'childSitRugWindow', 1, t, {
          baseScale: GARY_CHILD_SCALE, enforceFloor: false,
        });
        faceGary.update('quiet_hurt', t, { lookX: -0.20, lookY: -0.05 });
        marmaladeRoot.position.set(-4.15, FLOOR_Y, -2.55);
        marmaladeRoot.rotation.set(0, -1.25, 0);
      } else if (t < T.t_dinner_lie + 1.8) {
        // Shyly holding small stocking puzzle box beside right edge of dining table -> lowers after "Give me five minutes"
        tabletBoxFloor.visible = true;
        gary.root.position.set(0.75, FLOOR_Y, 3.65);
        gary.root.rotation.set(0, -1.42, 0);
        const lowU = smoothstep(T.t_tom_five + 1.2, T.t_tom_five + 2.3, t);
        applyNaturalDramaPose(gary, 'childOfferPuzzle', 'childLowerPuzzle', lowU, t, {
          baseScale: GARY_CHILD_SCALE, talkEnergy: spGary.energy, lockFeetToFloor: true,
        });
        faceGary.update(lowU > 0.35 ? 'quiet_hurt' : 'hopeful_wonder', t, {
          viseme: visGary,
          lookY: lowU > 0.35 ? 0.35 : -0.20,
        });
        puzzleBox.visible = true;
        puzzleBox.position.set(0.14, lerp(2.12, 1.38, lowU), 3.62);
        puzzleBox.rotation.set(0, -0.15, 0);
      } else {
        // Dinner Mashed-Potato House Squish Insert on opposite side of table from Dad Tom!
        tabletBoxFloor.visible = true;
        gary.root.position.set(-4.65, FLOOR_Y, 0.15);
        gary.root.rotation.set(0, 0.0, 0);
        applyNaturalDramaPose(gary, 'childSmileDrop', 'childSmileDrop', 1, t, {
          baseScale: GARY_CHILD_SCALE, lockFeetToFloor: true,
        });
        faceGary.update('quiet_hurt', t, { lookY: 0.40 });

        // Animate tiny mashed-potato house flattening cleanly under silver fork!
        const squishU = smoothstep(T.t_dinner_lie + 4.8, T.t_dinner_lie + 6.4, t);
        potatoHouse.scale.set(lerp(1.0, 1.32, squishU), lerp(1.0, 0.24, squishU), lerp(1.0, 1.32, squishU));
        dinnerFork.position.set(0.0, lerp(0.42, 0.16, squishU), 0.08);
        dinnerFork.rotation.x = lerp(0.18, 0.44, squishU);
      }
    }

    // ============================================================================
    // 10. AURA-REEL CINEMA CAMERA & PROVEN 9:16 PORTRAIT LENS GRAMMAR!
    //     (Proper 5-9 stud portrait distance + true eye-height lookY on EVERY shot!)
    // ============================================================================
    let camFov = 46;
    if (inHook) {
      // 4-Clip Cinema Cold Open Hook (0.0s -> T.t_wake_memory; 100% locked to hu!)
      const hDur = T.t_wake_memory;
      const hu = clamp(t / Math.max(1e-4, hDur), 0, 1);
      if (hu < 0.24) {
        // Clip 1: Clean unobstructed macro glide on unopened silver tablet box & printed receipt!
        const u = hu / 0.24;
        camFov = 44;
        _camPos.set(lerp(0.25, 0.55, u), lerp(1.55, 1.15, u), lerp(-0.55, -1.05, u));
        _camLook.set(1.55, 0.25, -3.05);
      } else if (hu < 0.52) {
        // Clip 2: Aura-Reel portrait push-in on Young Gary's forced smile collapsing (cleanly clear of sofa!)
        const u = (hu - 0.24) / 0.28;
        camFov = 44;
        _camPos.set(lerp(2.05, 1.75, u), 3.35, lerp(2.65, 1.95, u));
        _camLook.set(0.88, 3.10, -2.10);
      } else if (hu < 0.76) {
        // Clip 3: Wide low-angle 54° establishing chiaroscuro of the silent blue-lit living room!
        const u = (hu - 0.52) / 0.24;
        camFov = 54;
        _camPos.set(lerp(-0.2, 0.5, u), 4.15, lerp(7.6, 6.8, u));
        _camLook.set(0.2, 2.75, -1.5);
      } else {
        // Clip 4: Wide unobstructed side-profile tease — Dad Tom kneeling left + cookie & folded note on white tree skirt!
        const u = (hu - 0.76) / 0.24;
        camFov = 50;
        _camPos.set(lerp(-0.65, -0.15, u), lerp(3.15, 2.75, u), lerp(1.25, 0.35, u));
        _camLook.set(1.55, 1.35, -4.55);
      }
    } else if (inGrandmaMem) {
      // Grandma Pearl's Warm Golden Kitchen Flashback (BOTH Grandma Pearl & Young Gary + glowing bulbs 100% in frame!)
      const u = t >= tCb0 ? smoothstep(tCb0, tCb1, t) : smoothstep(tMem0, tMem1, t);
      camFov = 54;
      _camPos.set(lerp(0.25, -0.25, u), lerp(3.95, 3.70, u), lerp(7.85, 7.05, u));
      _camLook.set(-0.20, 3.15, -1.45);
    } else if (t < tMem0) {
      // Act 1 Opening: Front-3/4 child-level glide watching 7-year-old Gary tiptoe eagerly (cleanly left of white tree!)
      const u = smoothstep(T.t_wake_memory, tMem0, t);
      camFov = 48;
      _camPos.set(lerp(-1.25, -0.85, u), 2.75, lerp(-2.45, -3.45, u));
      _camLook.set(gary.root.position.x, 2.75, gary.root.position.z);
    } else if (t < T.t_mira_photo) {
      // Act 1 Present: Towering cold automated white tree + midnight boxes -> full silent living room!
      const u = smoothstep(T.t_silent_room, T.t_mira_photo, t);
      camFov = 52;
      if (u < 0.52) {
        const u1 = u / 0.52;
        _camPos.set(lerp(0.8, 1.45, u1), 3.65, lerp(3.8, 2.4, u1));
        _camLook.set(3.55, 3.35, -4.35);
      } else {
        const u2 = (u - 0.52) / 0.48;
        _camPos.set(lerp(-0.6, 0.3, u2), 3.95, lerp(7.2, 6.4, u2));
        _camLook.set(0.35, 2.85, -1.2);
      }
    } else if (t < T.t_flash_drop) {
      // Portrait Mom Mira lifting phone on sofa -> Smiling Young Gary holding silver tablet box by tree!
      const u = smoothstep(T.t_mira_photo, T.t_flash_drop, t);
      if (u < 0.52) {
        const u1 = u / 0.52;
        camFov = 46;
        _camPos.set(lerp(-1.25, -0.65, u1), 3.95, lerp(4.15, 3.85, u1));
        _camLook.set(4.75, 3.75, 2.35);
      } else {
        const u2 = (u - 0.52) / 0.48;
        camFov = 44;
        _camPos.set(lerp(2.05, 1.75, u2), 3.38, lerp(2.65, 1.95, u2));
        _camLook.set(0.88, 3.15, -2.10);
      }
    } else if (t < T.t_tom_pass) {
      // 3-click flash burst -> slow-mo float push on Gary's collapsing smile -> Mira scrolling hearts on phone!
      const u = smoothstep(T.t_flash_drop, T.t_tom_pass, t);
      if (u < 0.54) {
        const u1 = u / 0.54;
        camFov = 44;
        _camPos.set(lerp(1.95, 1.65, u1), 3.38, lerp(2.45, 1.75, u1));
        _camLook.set(0.88, 3.15, -2.10);
      } else {
        const u2 = (u - 0.54) / 0.46;
        camFov = 44;
        _camPos.set(lerp(0.15, 0.55, u2), 4.15, lerp(5.15, 4.75, u2));
        _camLook.set(4.55, 3.55, 2.35);
      }
    } else if (t < T.t_gary_ok) {
      // Medium portrait of Dad Tom behind glowing dark-mode laptop ("The Wi-Fi password is on the fridge")
      const u = smoothstep(T.t_tom_pass, T.t_gary_ok, t);
      camFov = 46;
      _camPos.set(lerp(-0.45, -0.85, u), 4.15, lerp(-1.65, -1.15, u));
      _camLook.set(-3.30, 3.85, 3.85);
    } else if (t < T.t_window_snow) {
      // Intimate portrait push onto tiny Gary softly answering "Okay, Dad." (cleanly clear of sofa!)
      const u = smoothstep(T.t_gary_ok, T.t_window_snow, t);
      camFov = 42;
      _camPos.set(lerp(1.95, 1.65, u), 3.45, lerp(2.45, 1.85, u));
      _camLook.set(0.88, 3.25, -2.15);
    } else if (t < T.t_gary_ask) {
      // Frosted Snowy Window: Clean unobstructed 3/4 profile of Gary & Marmalade + snow -> Clue 2 keepsake box!
      const u = clamp((t - T.t_window_snow) / Math.max(1e-4, T.t_gary_ask - T.t_window_snow), 0, 1);
      if (u < 0.58) {
        const u1 = u / 0.58;
        camFov = 52;
        _camPos.set(lerp(-0.45, -1.15, u1), lerp(3.15, 2.95, u1), lerp(0.45, -0.05, u1));
        _camLook.set(-5.15, 2.35, -1.65);
      } else {
        const u2 = (u - 0.58) / 0.42;
        camFov = 46;
        _camPos.set(lerp(-2.05, -2.65, u2), 2.65, lerp(-2.55, -2.85, u2));
        _camLook.set(-5.25, 0.55, -3.15);
      }
    } else if (t < T.t_dinner_lie) {
      // Full emotional two-shot: Gary shyly holding blue puzzle box + Dad Tom typing -> Dad portrait "Give me five minutes"
      const u = clamp((t - T.t_gary_ask) / Math.max(1e-4, T.t_dinner_lie - T.t_gary_ask), 0, 1);
      if (u < 0.46) {
        const u1 = u / 0.46;
        camFov = 54;
        _camPos.set(lerp(-1.15, -1.35, u1), 3.95, lerp(-5.85, -5.05, u1));
        _camLook.set(-1.25, 3.35, 3.80);
      } else {
        const u2 = (u - 0.46) / 0.54;
        camFov = 44;
        _camPos.set(lerp(-0.55, -0.95, u2), 4.10, lerp(-1.55, -1.05, u2));
        _camLook.set(-3.30, 3.85, 3.90);
      }
    } else if (t < T.t_night_find) {
      // Dusk Dinner Beat: Unobstructed left-side macro insert of mashed-potato house -> tender portrait of Gary nodding yes!
      const u = clamp((t - T.t_dinner_lie) / Math.max(1e-4, T.t_night_find - T.t_dinner_lie), 0, 1);
      if (u < 0.65) {
        const u1 = u / 0.65;
        camFov = 42;
        _camPos.set(lerp(-6.05, -5.85, u1), lerp(3.55, 3.20, u1), lerp(2.45, 2.15, u1));
        _camLook.set(-4.65, TABLE_TOP_Y + 0.14, 1.55);
      } else {
        const u2 = (u - 0.65) / 0.35;
        camFov = 44;
        _camPos.set(lerp(-6.20, -5.80, u2), 3.55, lerp(4.85, 4.25, u2));
        _camLook.set(-4.65, 3.30, 0.15);
      }
    } else if (t < T.t_drop_start) {
      // 9:00 PM Exhaustion: Sleeping Mom Mira -> Weary Dad Tom rubbing eyes -> Wide unobstructed Clue 3 note discovery!
      const u = clamp((t - T.t_night_find) / Math.max(1e-4, T.t_drop_start - T.t_night_find), 0, 1);
      if (u < 0.34) {
        const u1 = u / 0.34;
        camFov = 46;
        _camPos.set(lerp(-0.95, -0.35, u1), 3.90, lerp(4.05, 3.75, u1));
        _camLook.set(4.75, 3.60, 2.35);
      } else if (u < 0.62) {
        const u2 = (u - 0.34) / 0.28;
        camFov = 46;
        _camPos.set(lerp(-0.55, -0.95, u2), 4.10, lerp(-1.55, -1.05, u2));
        _camLook.set(-3.30, 3.85, 3.95);
      } else {
        const u3 = (u - 0.62) / 0.38;
        camFov = 50;
        _camPos.set(lerp(-0.65, -0.15, u3), lerp(3.15, 2.75, u3), lerp(1.25, 0.35, u3));
        _camLook.set(1.55, 1.35, -4.55);
      }
    } else if (t < T.t_drop_end) {
      // EXACT 0.78s DEAD SILENCE VACUUM: Slow-mo float push onto Dad Tom unfolding double-ply green-crayon note!
      const u = smoothstep(T.t_drop_start, T.t_drop_end, t);
      camFov = 42;
      _camPos.set(1.45, 3.12, lerp(0.25, -0.05, u));
      _camLook.set(1.45, 3.05, -1.95);
    } else if (t < T.t_bedroom_reveal) {
      // LETTER DETONATION: Crystal-clear green-crayon note framed above captions -> Dad Tom's shattered glistening eyes!
      const u = smoothstep(T.t_letter_read, T.t_bedroom_reveal, t);
      if (u < 0.56) {
        const u1 = u / 0.56;
        camFov = 44;
        _camPos.set(1.45, lerp(2.96, 2.74, u1), 0.18);
        _camLook.set(1.45, lerp(2.94, 2.72, u1), -1.95);
      } else {
        const u2 = (u - 0.56) / 0.44;
        camFov = 40;
        _camPos.set(lerp(1.45, 1.38, u2), 4.72, lerp(1.85, 1.15, u2));
        _camLook.set(1.45, 4.60, -2.95);
      }
    } else if (t < T.t_bedroom_reveal + 2.80) {
      // Iconic lonely chiaroscuro silhouette of Dad Tom frozen holding the note beside the mechanical blinking white tree!
      const u = smoothstep(T.t_bedroom_reveal, T.t_bedroom_reveal + 2.80, t);
      camFov = 48;
      _camPos.set(lerp(-0.6, -1.0, u), 3.95, lerp(2.2, 3.0, u));
      _camLook.set(1.65, 3.65, -3.15);
    } else if (t < T.t_ending_lights) {
      // Moonlight Bedroom Reveal: Wooden door swinging slowly open -> Unobstructed unopened silver tablet box on floor!
      const u = smoothstep(T.t_bedroom_reveal + 2.80, T.t_ending_lights, t);
      if (u < 0.46) {
        const u1 = u / 0.46;
        camFov = 50;
        _camPos.set(lerp(-3.25, -2.85, u1), 3.85, lerp(-2.15, -1.75, u1));
        _camLook.set(2.35, 3.55, 2.15);
      } else {
        const u2 = (u - 0.46) / 0.54;
        camFov = 44;
        _camPos.set(lerp(-0.35, -0.75, u2), lerp(2.35, 1.95, u2), lerp(4.15, 3.65, u2));
        _camLook.set(-2.35, 0.22, 1.55);
      }
    } else {
      // HEARTBREAKING CLOSING MOONLIGHT HOLD: Tender portrait of sleeping Gary + dark bulbs -> Unobstructed Left-Front Crane Hold!
      const u = clamp((t - T.t_ending_lights) / Math.max(1e-4, dur - T.t_ending_lights), 0, 1);
      if (u < 0.52) {
        const u1 = u / 0.52;
        camFov = 46;
        _camPos.set(lerp(2.65, 2.25, u1), lerp(4.65, 4.35, u1), lerp(-0.85, -1.45, u1));
        _camLook.set(0.0, 1.55, -2.55);
      } else {
        // Pull smoothly up & left-front (completely clear of Dad Tom in the right doorway!)
        const u2 = (u - 0.52) / 0.48;
        camFov = lerp(46, 50, u2);
        _camPos.set(lerp(-2.15, -2.85, u2), lerp(4.65, 5.25, u2), lerp(1.65, 2.75, u2));
        _camLook.set(0.25, 1.65, -1.85);
      }
    }

    if (Math.abs(camera.fov - camFov) > 0.05) {
      camera.fov = camFov;
      camera.updateProjectionMatrix();
    }
    camera.position.copy(_camPos);
    camera.lookAt(_camLook);
    camera.updateMatrixWorld(true);
  }

  function renderFrameToOutCanvas(t) {
    evaluateScene(t);
    composer.render();
    outCtx.clearRect(0, 0, W, H);
    outCtx.drawImage(renderer.domElement, 0, 0, W, H);
    drawCaptions2D(outCtx, t, captionChunks, T.t_drop_start, T.t_drop_end, T.t_ending_end, T.t_bedroom_reveal);
  }

  // ============================================================================
  // 11. AUTOMATED 240-FRAME ZERO-FLOAT & ZERO-COLLISION BOX3 AUDITOR!
  // ============================================================================
  const _b1 = new THREE.Box3();
  const _b2 = new THREE.Box3();
  const _bi = new THREE.Box3();
  const _sz = new THREE.Vector3();
  const _tb = new THREE.Box3();

  function isVisibleWorld(obj) {
    if (!obj) return false;
    for (let p = obj; p; p = p.parent) if (!p.visible) return false;
    return true;
  }

  function setBoxFromVisible(box, root) {
    box.makeEmpty();
    root.traverseVisible((o) => {
      if (o.isMesh && o.geometry) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        _tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        box.union(_tb);
      }
    });
    return box;
  }

  function overlapDepth(objA, objB) {
    if (!isVisibleWorld(objA) || !isVisibleWorld(objB)) return 0;
    setBoxFromVisible(_b1, objA);
    setBoxFromVisible(_b2, objB);
    if (_b1.isEmpty() || _b2.isEmpty() || !_b1.intersectsBox(_b2)) return 0;
    _bi.copy(_b1).intersect(_b2);
    _bi.getSize(_sz);
    return Math.min(_sz.x, _sz.y, _sz.z);
  }

  window.auditCameraSightline = (t) => {
    evaluateScene(t);
    scene.updateMatrixWorld(true);
    const issues = [];

    // 1. Camera bounds strictly inside active room!
    if (roomModern.visible) {
      if (Math.abs(camera.position.x) >= 7.0 || camera.position.z <= -6.9 || camera.position.z >= 7.9) {
        issues.push(`camOutModern(${camera.position.x.toFixed(1)},${camera.position.z.toFixed(1)})`);
      }
    } else if (roomGrandma.visible) {
      if (Math.abs(camera.position.x) >= 6.1 || camera.position.z <= -4.9 || camera.position.z >= 8.4) {
        issues.push(`camOutGrandma(${camera.position.x.toFixed(1)},${camera.position.z.toFixed(1)})`);
      }
    } else if (roomBedroom.visible) {
      if (Math.abs(camera.position.x) >= 4.9 || camera.position.z <= -4.1 || camera.position.z >= 5.2) {
        issues.push(`camOutBedroom(${camera.position.x.toFixed(1)},${camera.position.z.toFixed(1)})`);
      }
    }

    // 2. Floor grounding check (ZERO floating furniture or standing characters!)
    for (const [nm, obj] of [
      ['WhiteTree', whiteTree], ['Sofa', sofa], ['DiningTable', diningTable],
      ['TomChair', tomChair], ['DeliveryBoxes', deliveryBoxes], ['Mantel', mantel],
      ['ChildBed', childBed], ['BedroomTablet', bedroomTabletBox], ['GrandmaTable', gTable],
    ]) {
      if (!isVisibleWorld(obj)) continue;
      setBoxFromVisible(_b1, obj);
      if (Math.abs(_b1.min.y - FLOOR_Y) > 0.035) {
        issues.push(`${nm}_floorFloat(minY=${_b1.min.y.toFixed(3)})`);
      }
    }

    // 3. Tabletop grounding check (Laptop & Grandma's glowing bulbs sit flush on TABLE_TOP_Y!)
    for (const [nm, obj] of [['TomLaptop', tomLaptop], ['GrandmaBulbs', grandmaBulbsGlow]]) {
      if (!isVisibleWorld(obj)) continue;
      setBoxFromVisible(_b1, obj);
      if (_b1.min.y < TABLE_TOP_Y - 0.03 || _b1.min.y > TABLE_TOP_Y + 0.04) {
        issues.push(`${nm}_tableFloat(minY=${_b1.min.y.toFixed(3)})`);
      }
    }

    // 4. Zero solid furniture-vs-furniture or character-vs-character collisions!
    for (const [pName, a, b] of [
      ['Tree-Boxes', whiteTree, deliveryBoxes],
      ['Sofa-Table', sofa, diningTable],
      ['Gary-Tom', gary.root, tom.root],
      ['Gary-Mira', gary.root, mira.root],
      ['Gary-Pearl', gary.root, pearl.root],
    ]) {
      const d = overlapDepth(a, b);
      if (d > 0.035) issues.push(`COLLISION_${pName}(${d.toFixed(3)}m)`);
    }

    // 5. Seated Dad Tom shoes stay cleanly under TABLE_UNDERSIDE_Y = 2.080!
    if (roomModern.visible && tom.root.position.z > 2.2) {
      for (const sNode of [tom.soleL, tom.soleR]) {
        if (!sNode) continue;
        _b1.setFromObject(sNode);
        if (_b1.max.y >= TABLE_UNDERSIDE_Y - 0.05) {
          issues.push(`Tom_shoeClipTable(maxY=${_b1.max.y.toFixed(3)})`);
        }
      }
    }

    return { clear: issues.length === 0, reason: issues.length ? issues.join('; ') : 'OK' };
  };

  window.auditCameraSweep = (n = 240) => {
    let clear = 0;
    const issues = [];
    for (let i = 0; i < n; i++) {
      const ts = (i / Math.max(1, n - 1)) * dur;
      const res = window.auditCameraSightline(ts);
      if (res.clear) clear++;
      else issues.push(`@${ts.toFixed(2)}s: ${res.reason}`);
    }
    return { total: n, clear, issues };
  };

  window.renderFrameJpg = (t, q = 0.90) => {
    renderFrameToOutCanvas(t);
    return outCanvas.toDataURL('image/jpeg', q).split(',')[1];
  };

  window.renderFramePng = (t) => {
    renderFrameToOutCanvas(t);
    return outCanvas.toDataURL('image/png').split(',')[1];
  };

  const hk = T.t_wake_memory;
  window.getGate2Picks = () => ({
    act1: [
      ['01_hook_unopened_tablet', hk * 0.12],
      ['02_hook_forced_smile', hk * 0.30],
      ['03_hook_smile_drops', hk * 0.44],
      ['04_hook_blue_living_wide', hk * 0.62],
      ['05_hook_note_tease', hk * 0.88],
      ['06_gary_6am_tiptoe', T.t_wake_memory + 1.8],
      ['07_grandma_pearl_kitchen', tMem0 + 2.4],
      ['08_grandma_glowing_bulbs', tMem1 - 1.5],
      ['09_cold_white_tree_6am', T.t_silent_room + 2.5],
    ],
    act2: [
      ['10_silent_room_wide', T.t_silent_room + 8.5],
      ['11_mira_raises_phone', T.t_mira_photo + 2.4],
      ['12_gary_holds_box_up', T.t_mira_photo + 4.8],
      ['13_camera_flash_smile', T.t_flash_drop + 1.62],
      ['14_mira_hearts_phone', T.t_flash_drop + 5.2],
      ['15_tom_laptop_wifi', T.t_tom_pass + 1.2],
      ['16_gary_okay_dad', T.t_gary_ok + 0.55],
      ['17_window_snow_marmalade', T.t_window_snow + 4.5],
      ['18_clue2_keepsake_bulbs', T.t_window_snow + 12.2],
    ],
    act3: [
      ['19_gary_offers_puzzle', T.t_gary_ask + 1.2],
      ['20_tom_five_minutes', T.t_tom_five + 1.8],
      ['21_potato_house_before', T.t_dinner_lie + 3.2],
      ['22_potato_house_squished', T.t_dinner_lie + 6.8],
      ['23_gary_quiet_dinner', T.t_dinner_lie + 11.5],
      ['24_mira_asleep_phone', T.t_night_find + 2.0],
      ['25_tom_rubs_tired_eyes', T.t_night_find + 6.3],
      ['26_clue3_note_cookie_find', T.t_night_find + 10.5],
      ['27_silence_unfold_note', T.t_drop_start + 0.40],
    ],
    act4: [
      ['28_note_read_top', T.t_letter_read + 2.2],
      ['29_note_read_bottom', T.t_letter_read + 6.4],
      ['30_tom_heartbroken_eyes', T.t_letter_read + 9.6],
      ['31_golden_callback_flash', tCb0 + 0.22],
      ['32_tom_frozen_by_tree', T.t_bedroom_reveal + 1.4],
      ['33_bedroom_door_creak', T.t_bedroom_reveal + 5.4],
      ['34_unopened_tablet_floor', T.t_bedroom_reveal + 8.8],
      ['35_gary_sleep_unplugged', T.t_ending_lights + 4.5],
      ['36_moonlight_stillness_hold', dur - 0.85],
    ],
  });

  window.SCENE_READY = true;
}

init().catch((err) => {
  console.error(err);
  window.SCENE_ERROR = String(err && err.stack ? err.stack : err);
});
