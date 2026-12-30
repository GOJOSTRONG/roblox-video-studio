// ============================================================================
// Purrfect Squad — "We Always Answered Letter C… Until Growing Up Hit" (v14)
// ============================================================================
// ZERO MAGIC! Pure nostalgic childhood classroom comedy -> growing-up twist:
//   - Best Friend: Mermer (`mermer_school_r6pro.glb`) + Gary, Briggs, Ms. Clara
//   - 7 Cycles-Baked Blender 5.3.1 School Hero Props (`minY == 0.0000`)
//   - ZERO FLOATING PROPS & ZERO COLLISIONS:
//       * FloorY = 0.000 | ChairSeatTopY = 1.040 | DeskUndersideY = 2.080 | DeskTopY = 2.240
//       * Automated 240-frame Box3 Grounding & Collision Auditor in Gate 2A!
//   - SNAPPY MILLISECOND ACTION (NO SLOW-MO!):
//       * 60-140ms snapBack pops + stylized anime smear-arc trails for fast skips
//       * Hyper-detailed live pixel-by-pixel graphite writing synced to pencil tip
//       * True ballistic gravity on snapped pencil halves & pink eraser crumbs!
// ============================================================================

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { setupStudioIBL, applyAnimeRimLight, createVolumetricGodRay } from '/assets/vfx/v12_shader_vfx.js';
import {
  bindR6ProRig,
  applyR6CartoonPose,
  evalSpeechActivity,
  attachPropToHand,
  snapBack,
} from '/assets/engine/r6_cartoon_acting.js';
import {
  attachComicFaceController,
  evalLipSyncViseme,
} from '/assets/engine/comic_faces_lipsync.js';
import {
  drawComicOverlay2D,
} from '/assets/vfx/arcane_comic_vfx.js';

const W = 1080;
const H = 1920;
const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  const u = clamp((x - e0) / Math.max(1e-6, e1 - e0), 0, 1);
  return u * u * (3 - 2 * u);
};
const hash1 = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

// EXACT PHYSICAL CONTACT CONSTANTS (matched to Blender 5.3.1 baked props & R6-Pro rig!)
const FLOOR_Y = 0.0;
const CHAIR_SEAT_Y = 1.040;
const DESK_UNDERSIDE_Y = 2.080;
const DESK_TOP_Y = 2.240;
const PAPER_Y = 2.246;
const DESK_Z_OFFSET = 1.42; // Desk center = studentZ + 1.42 -> 0.12m chest clearance!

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
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#242b38');
scene.fog = new THREE.FogExp2('#242b38', 0.011);

const camera = new THREE.PerspectiveCamera(54, W / H, 0.12, 180);

setupStudioIBL(renderer, scene, { intensity: 0.34 });
const composer = new EffectComposer(renderer);
composer.setSize(glW, glH);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(glW, glH), 0.18, 0.32, 0.96);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// ============================================================================
// 1. PROCEDURAL CLASSROOM TEXTURES (FLOOR, WALLS, LIVE CHALKBOARD & LIVE QUIZ!)
// ============================================================================

function makeClassroomFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 1024;
  const ctx = c.getContext('2d');
  // Warm polished maple schoolhouse parquet planks
  ctx.fillStyle = '#8b643c';
  ctx.fillRect(0, 0, 1024, 1024);
  const rows = 20;
  const rh = 1024 / rows;
  for (let r = 0; r < rows; r++) {
    const sh = ((r * 37) % 15) - 7;
    ctx.fillStyle = `rgb(${134 + sh}, ${96 + Math.round(sh * 0.7)}, ${60 + Math.round(sh * 0.5)})`;
    ctx.fillRect(0, r * rh + 2, 1024, rh - 3);
    ctx.fillStyle = 'rgba(42, 24, 12, 0.25)';
    ctx.fillRect(0, r * rh, 1024, 2);
    const off = (r % 2) * 160 + ((r * 59) % 110);
    for (let x = off; x < 1024; x += 280) ctx.fillRect(x, r * rh, 3, rh);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function makeClassroomWallTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  // Upper warm cream school plaster + lower sage-oak wainscoting rail!
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#d8cfb8');
  g.addColorStop(0.64, '#c7bca2');
  g.addColorStop(0.65, '#6e4e34');
  g.addColorStop(0.69, '#563c26');
  g.addColorStop(1.0, '#442e1d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  // Subtle vertical wainscoting slats
  ctx.strokeStyle = 'rgba(28, 16, 8, 0.24)';
  ctx.lineWidth = 3;
  for (let x = 0; x < 512; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 345); ctx.lineTo(x, 512); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function makeSchoolSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#3a82d8');
  g.addColorStop(0.45, '#7ec4f8');
  g.addColorStop(0.80, '#d8f0ff');
  g.addColorStop(1.0, '#ffeab0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (const [cx, cy, r] of [[110, 210, 44], [156, 202, 58], [206, 214, 42], [350, 175, 48], [398, 168, 56]]) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  }
  // Schoolyard treetops along bottom edge
  ctx.fillStyle = '#3c7a42';
  for (let x = 20; x < 520; x += 72) {
    ctx.beginPath(); ctx.arc(x, 470, 58, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeChalkboardSlide(header, lines, accent = '#ffe478') {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1b3a2e';
  ctx.fillRect(0, 0, 768, 512);
  const g = ctx.createRadialGradient(384, 256, 30, 384, 256, 440);
  g.addColorStop(0, 'rgba(230, 252, 240, 0.10)');
  g.addColorStop(1, 'rgba(8, 22, 16, 0.30)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 768, 512);

  // Crisp vertically-stacked 9:16 phone-readable chalkboard text (ZERO horizontal cropping!)
  ctx.fillStyle = accent;
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(header, 384, 88);

  ctx.strokeStyle = 'rgba(255, 248, 215, 0.65)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(54, 114); ctx.lineTo(714, 114); ctx.stroke();

  ctx.fillStyle = '#f5f8ee';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], 384, 192 + i * 82);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Live Pixel-By-Pixel Handwritten Quiz Sheet Renderer (`1. C   2. C   3. C` w/ crisp pauses — ZERO bubble circle shading!)
function createLiveQuizSheet() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 640;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  function strokeHandC(cx, cy, r, frac) {
    if (frac <= 0.01) return;
    // Draw authentic handwritten letter 'C' arc top-right -> left -> bottom-right!
    const aStart = -Math.PI * 0.28;
    const aSweep = -Math.PI * 1.44 * clamp(frac, 0, 1);
    ctx.strokeStyle = '#1d2230';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r, aStart, aStart + aSweep, true);
    ctx.stroke();
  }

  let lastKey = '';
  function draw(state) {
    // High-resolution quantization (0.02 steps) so handwritten strokes & pauses animate smoothly!
    const qProg = Math.round((state.progress || 0) * 50) / 50;
    const qErase = Math.round((state.eraseProg || 0) * 20) / 20;
    const key = `${state.mode}|${qProg}|${state.stamp ? 1 : 0}|${state.smudge ? 1 : 0}|${qErase}`;
    if (key === lastKey) return;
    lastKey = key;

    // Cream ruled notebook paper
    ctx.fillStyle = '#faf6ea';
    ctx.fillRect(0, 0, 512, 640);
    ctx.strokeStyle = '#c4d8ec';
    ctx.lineWidth = 2;
    for (let y = 116; y < 616; y += 46) {
      ctx.beginPath(); ctx.moveTo(24, y); ctx.lineTo(488, y); ctx.stroke();
    }
    ctx.strokeStyle = '#e89aa6';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(74, 20); ctx.lineTo(74, 620); ctx.stroke();

    if (state.mode === 'essay') {
      ctx.fillStyle = '#1b2232';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FINAL EXAM — ESSAY', 278, 62);
      ctx.font = 'bold 21px sans-serif';
      ctx.fillStyle = '#6c222a';
      ctx.fillText('NO MULTIPLE CHOICE. EXPLAIN YOUR WORK.', 278, 96);

      // Live honest handwritten answer lines drawn step-by-step with crisp word pauses!
      if (qProg > 0.01) {
        const lines = [
          '1. Step one: solve for x first...',
          '2. Check both sides carefully...',
          '3. Honest work stays with you!',
        ];
        ctx.fillStyle = '#242e42';
        ctx.font = 'italic bold 26px sans-serif';
        ctx.textAlign = 'left';
        const totalChars = lines.join('').length;
        let remain = Math.floor(qProg * totalChars);
        for (let i = 0; i < lines.length && remain > 0; i++) {
          const slice = lines[i].slice(0, remain);
          ctx.fillText(slice, 88, 186 + i * 92);
          remain -= lines[i].length;
        }
      }
    } else {
      ctx.fillStyle = '#1d2436';
      ctx.font = 'bold 35px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.mode === 'tf' ? 'TRUE OR FALSE QUIZ' : 'CLASS POP QUIZ', 278, 62);
      ctx.font = 'bold 20px sans-serif';
      ctx.fillStyle = '#566078';
      ctx.fillText(state.mode === 'tf' ? 'WRITE T OR F ON EACH LINE' : 'WRITE ONE LETTER PER LINE', 278, 94);

      const prompts = state.mode === 'tf'
        ? ['1. Sun is cold:', '2. Fish can fly:', '3. Ice is hot:', '4. Sky is green:', '5. Rocks float:']
        : ['1.  7 × 8  =', '2.  France :', '3.  Boils  :', '4.  Orbit  :', '5.  Gravity:'];

      const rows = 5;
      ctx.textBaseline = 'middle';
      for (let r = 0; r < rows; r++) {
        const ry = 176 + r * 92;
        // Printed numbered quiz prompt + crisp answer blank line!
        ctx.fillStyle = '#262f44';
        ctx.font = 'bold 28px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(prompts[r], 88, ry);
        ctx.strokeStyle = '#3c4864';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(318, ry + 20); ctx.lineTo(460, ry + 20); ctx.stroke();

        // Handwritten 'C' stroke with crisp 32% pause between each line (NOT circle shading!)
        const slot = clamp(qProg * rows - r, 0, 1);
        const strokeFrac = clamp(slot / 0.68, 0, 1);
        const cx = 366;

        if (strokeFrac > 0.01) {
          const isFixedRow = state.smudge && (r === 1 || r === 3);
          const erF = isFixedRow ? (qErase > 0 ? clamp(qErase * 1.6 - (r === 3 ? 0.45 : 0), 0, 1) : 1.0) : 0.0;

          if (erF > 0.05) {
            // Faded erased C + vivid pink rubber smudge + scattered pink eraser crumbs + new corrected letter!
            ctx.save();
            ctx.globalAlpha = Math.max(0.14, 1.0 - erF * 0.85);
            strokeHandC(cx, ry - 4, 21, 1.0);
            ctx.restore();

            ctx.fillStyle = `rgba(246, 138, 166, ${0.46 * erF})`;
            ctx.beginPath(); ctx.ellipse(cx, ry - 2, 34, 22, -0.14, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f27c9c';
            ctx.fillRect(cx - 28, ry + 10, 7, 5);
            ctx.fillRect(cx + 16, ry - 18, 6, 4);

            if (erF > 0.65) {
              ctx.fillStyle = '#1b2030';
              ctx.font = 'bold 46px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(r === 1 ? 'A' : 'B', cx + 56, ry - 2);
            }
          } else {
            // Crisp dark-graphite handwritten C stroke!
            strokeHandC(cx, ry - 4, 21, strokeFrac);
          }
        }
      }

      // Giant Red Teacher "10 / 10" Stamp!
      if (state.stamp) {
        ctx.save();
        ctx.translate(372, 108);
        ctx.rotate(-0.16);
        ctx.strokeStyle = '#dc1f32';
        ctx.lineWidth = 7;
        ctx.strokeRect(-96, -36, 192, 72);
        ctx.fillStyle = '#dc1f32';
        ctx.font = 'bold 50px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('10 / 10', 0, 2);
        ctx.restore();
      }
    }
    tex.needsUpdate = true;
  }

  draw({ mode: 'quiz', progress: 1, stamp: true, smudge: false, eraseProg: 0 });
  return { tex, draw };
}

// ============================================================================
// 2. SUNLIT CLASSROOM -> COOL DUSK EXAM HALL ARCHITECTURE (ZERO MAGIC!)
// ============================================================================

function buildClassroomArchitecture() {
  const grp = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ map: makeClassroomWallTexture(), roughness: 0.84 });
  const trimWood = new THREE.MeshStandardMaterial({ color: '#4c3220', roughness: 0.62 });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: '#e6e0d2', roughness: 0.88 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d8a846', metalness: 0.85, roughness: 0.28 });

  // 1. Polished Maple Classroom Floor (EXACT FloorY = 0.0000!)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshStandardMaterial({ map: makeClassroomFloorTexture(), roughness: 0.48, metalness: 0.04 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  grp.add(floor);

  const addBox = (w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.castShadow = false;
    grp.add(m);
    return m;
  };

  // Back Wall (BEHIND Back-Row Seatmates, Z = -5.60), Front Chalkboard Wall (Z = +10.50), Ceiling
  addBox(16.0, 9.2, 0.44, 0.0, 4.6, -5.60, wallMat);
  addBox(16.0, 9.2, 0.44, 0.0, 4.6, 10.50, wallMat);
  addBox(16.0, 0.5, 16.6, 0.0, 9.2,  2.45, ceilingMat);

  // Left Wall with TWO Tall Sunlit Schoolyard Window Cutouts (Z in [-4.0..-0.5] & [+1.0..+4.5], Y in [2.2..7.0]!)
  addBox(0.44, 9.2, 1.8, -7.2, 4.6, -4.9, wallMat);
  addBox(0.44, 9.2, 1.5, -7.2, 4.6,  0.25, wallMat);
  addBox(0.44, 9.2, 6.2, -7.2, 4.6,  7.6, wallMat);
  addBox(0.44, 2.2, 9.2, -7.2, 1.1,  0.25, wallMat);
  addBox(0.44, 2.4, 9.2, -7.2, 8.2,  0.25, wallMat);
  // Crisp white classroom window mullions framing the daylight!
  const mullMat = new THREE.MeshStandardMaterial({ color: '#ece7da', roughness: 0.55 });
  for (const wz of [-2.25, 2.75]) {
    addBox(0.18, 4.9, 0.14, -7.02, 4.6, wz, mullMat);
    addBox(0.18, 0.14, 3.6, -7.02, 4.6, wz, mullMat);
    addBox(0.32, 0.18, 3.7, -7.00, 2.2, wz, trimWood);
  }
  // Right Solid Classroom Wall
  addBox(0.44, 9.2, 16.6, 7.2, 4.6, 2.45, wallMat);

  // Warm Wooden Cubby Lockers & Colorful Cork Bulletin Board on Back Wall (Z = -5.36, behind Gary & Mermer!)
  const cubbyWood = new THREE.MeshStandardMaterial({ color: '#6b4528', roughness: 0.56 });
  for (const lx of [-5.2, 5.2]) {
    addBox(2.4, 3.0, 0.55, lx, 1.5, -5.10, cubbyWood);
    addBox(2.5, 0.12, 0.62, lx, 3.04, -5.08, trimWood);
  }
  // Cork Bulletin Board Canvas (pure diegetic school art/calendar — ZERO meta text!)
  const corkC = document.createElement('canvas');
  corkC.width = 1024; corkC.height = 512;
  const cCtx = corkC.getContext('2d');
  cCtx.fillStyle = '#b9834c';
  cCtx.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 420; i++) {
    cCtx.fillStyle = i % 2 ? 'rgba(92,54,22,0.18)' : 'rgba(235,198,145,0.16)';
    cCtx.fillRect((i * 73) % 1024, (i * 131) % 512, 6, 4);
  }
  const pins = [
    { x: 65, y: 55, w: 260, h: 330, bg: '#faf6e8', hdr: '#d83846', ttl: 'CLASS 4B' },
    { x: 375, y: 45, w: 274, h: 370, bg: '#f5fbff', hdr: '#2c6ec4', ttl: 'STAR CHART' },
    { x: 695, y: 65, w: 260, h: 320, bg: '#fffaf0', hdr: '#2d8a52', ttl: 'OCTOBER' },
  ];
  for (const p of pins) {
    cCtx.fillStyle = 'rgba(0,0,0,0.18)';
    cCtx.fillRect(p.x + 8, p.y + 8, p.w, p.h);
    cCtx.fillStyle = p.bg;
    cCtx.fillRect(p.x, p.y, p.w, p.h);
    cCtx.fillStyle = p.hdr;
    cCtx.fillRect(p.x, p.y, p.w, 56);
    cCtx.fillStyle = '#ffffff';
    cCtx.font = 'bold 30px sans-serif';
    cCtx.textAlign = 'center';
    cCtx.fillText(p.ttl, p.x + p.w * 0.5, p.y + 38);
    cCtx.fillStyle = '#e8b62a';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        cCtx.beginPath();
        cCtx.arc(p.x + 42 + c * 58, p.y + 102 + r * 58, 13, 0, Math.PI * 2);
        cCtx.fill();
      }
    }
    cCtx.fillStyle = '#e02838';
    cCtx.beginPath(); cCtx.arc(p.x + p.w * 0.5, p.y + 14, 10, 0, Math.PI * 2); cCtx.fill();
  }
  const corkTex = new THREE.CanvasTexture(corkC);
  corkTex.colorSpace = THREE.SRGBColorSpace;
  addBox(6.6, 3.2, 0.14, 0.0, 4.95, -5.32, trimWood);
  const corkBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(6.3, 2.9),
    new THREE.MeshStandardMaterial({ map: corkTex, roughness: 0.85 })
  );
  corkBoard.position.set(0.0, 4.95, -5.24);
  grp.add(corkBoard);

  // Outside Sky + Schoolyard Trees Plane right outside left windows (morphs golden -> cool dusk -> sunrise!)
  const skyMat = new THREE.MeshBasicMaterial({ map: makeSchoolSkyTexture(), color: '#ffffff', fog: false });
  const skyPlane = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), skyMat);
  skyPlane.position.set(-14.5, 4.8, 1.5);
  skyPlane.rotation.y = Math.PI * 0.5;
  grp.add(skyPlane);

  // GIANT VERTICAL-FRIENDLY CLASSROOM CHALKBOARD mounted flush on Front Wall (Z = +10.26, 5.2x3.4 -> 100% UNCROPPED in 9:16!)
  addBox(5.55, 3.68, 0.16, 0.0, 5.25, 10.26, trimWood);
  addBox(5.75, 0.18, 0.34, 0.0, 3.38, 10.16, trimWood); // Chalk tray ledge!

  // CLASSIC ROUND WALL CLOCK mounted flush on Front Wall (Z = +10.24, facing -Z toward students!)
  const clockGrp = new THREE.Group();
  clockGrp.position.set(-4.85, 6.50, 10.24);
  clockGrp.rotation.y = Math.PI;
  const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.08, 12, 32), trimWood);
  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 32),
    new THREE.MeshStandardMaterial({ color: '#faf6eb', roughness: 0.55 })
  );
  clockFace.position.z = 0.01;
  // 12 crisp hour tick marks
  const tickMat = new THREE.MeshBasicMaterial({ color: '#1a1e28' });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tk = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.02), tickMat);
    tk.position.set(Math.sin(a) * 0.56, Math.cos(a) * 0.56, 0.025);
    tk.rotation.z = -a;
    clockGrp.add(tk);
  }
  const hourPivot = new THREE.Group();
  hourPivot.position.z = 0.04;
  const hHand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.36, 0.02), tickMat);
  hHand.position.y = 0.16;
  hourPivot.add(hHand);

  const minPivot = new THREE.Group();
  minPivot.position.z = 0.06;
  const mHand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.02), new THREE.MeshBasicMaterial({ color: '#d42636' }));
  mHand.position.y = 0.24;
  minPivot.add(mHand);

  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 14), brassMat);
  pin.rotation.x = Math.PI * 0.5;
  pin.position.z = 0.07;

  clockGrp.add(clockRim, clockFace, hourPivot, minPivot, pin);
  grp.add(clockGrp);

  scene.add(grp);
  return { grp, skyMat, hourPivot, minPivot };
}

// ============================================================================
// 3. CLASSROOM LIGHTING (WARM SUNLIT AFTERNOON -> COOL DUSK -> GOLDEN SUNRISE!)
// ============================================================================

const hemiLight = new THREE.HemisphereLight('#fff2d6', '#3a3444', 0.42);
scene.add(hemiLight);

const windowKey = new THREE.DirectionalLight('#ffe4b0', 2.25);
windowKey.position.set(-10.5, 9.2, 1.5);
windowKey.castShadow = true;
windowKey.shadow.mapSize.set(FAST_SHADOW ? 1024 : 2048, FAST_SHADOW ? 1024 : 2048);
windowKey.shadow.camera.near = 1.0;
windowKey.shadow.camera.far = 32.0;
windowKey.shadow.camera.left = -10.5;
windowKey.shadow.camera.right = 10.5;
windowKey.shadow.camera.top = 10.5;
windowKey.shadow.camera.bottom = -10.5;
windowKey.shadow.bias = -0.0005;
windowKey.shadow.normalBias = 0.04;
scene.add(windowKey);

const faceFill = new THREE.DirectionalLight('#fff0dc', 0.52);
faceFill.position.set(2.0, 5.8, 9.5);
scene.add(faceFill);

const overheadLamp = new THREE.PointLight('#ffebd0', 1.6, 18, 1.35);
overheadLamp.position.set(0.0, 8.2, 0.5);
scene.add(overheadLamp);

// Subtle golden window sunbeams strictly high near left ceiling windows (ZERO intersection with Briggs or students!)
const sunBeam1 = createVolumetricGodRay({ color: '#ffe8a8', topRadius: 0.65, bottomRadius: 1.75, height: 7.5, intensity: 0.08 });
sunBeam1.mesh.position.set(-5.3, 6.2, -2.0);
sunBeam1.mesh.rotation.set(0.08, 0.0, -0.58);
scene.add(sunBeam1.mesh);

const sunBeam2 = createVolumetricGodRay({ color: '#fff2c4', topRadius: 0.65, bottomRadius: 1.75, height: 7.5, intensity: 0.07 });
sunBeam2.mesh.position.set(-5.3, 6.2, 6.0);
sunBeam2.mesh.rotation.set(0.08, 0.0, -0.58);
scene.add(sunBeam2.mesh);

// ============================================================================
// 4. BALLISTIC PHYSICS HELPERS & CLEAN CAPTIONS
// ============================================================================

const loader = new GLTFLoader();
const loadGLB = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));

function cloneProp(glbScene, castSh = true) {
  const obj = glbScene.clone(true);
  obj.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = castSh;
      o.receiveShadow = true;
      if (o.material && o.material.isMeshStandardMaterial) o.material.aoMapIntensity = 0.85;
    }
  });
  return obj;
}

// Ballistic Pink Eraser Shavings (`InstancedMesh`) launching cleanly & settling flush at Y = PAPER_Y!
function createPinkEraserCrumbs(count = 28) {
  const geo = new THREE.BoxGeometry(0.045, 0.022, 0.035);
  const mat = new THREE.MeshStandardMaterial({ color: '#f68ca8', roughness: 0.72 });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  const seeds = [];
  for (let i = 0; i < count; i++) {
    const a = hash1(i * 5.3) * Math.PI * 2;
    const sp = 0.35 + hash1(i * 7.9) * 0.95;
    seeds.push({
      vx: Math.cos(a) * sp,
      vy: 0.55 + hash1(i * 11.1) * 0.85,
      vz: Math.sin(a) * sp,
      delay: hash1(i * 13.7) * 0.65,
      rot: hash1(i * 17.3) * Math.PI * 2,
      sc: 0.7 + hash1(i * 19.1) * 0.8,
    });
  }
  const dummy = new THREE.Object3D();
  return {
    mesh,
    update(age, origin) {
      if (age < 0) { mesh.visible = false; return; }
      mesh.visible = true;
      for (let i = 0; i < count; i++) {
        const s = seeds[i];
        const dt = age - s.delay;
        if (dt < 0) {
          dummy.scale.setScalar(0.0001);
        } else {
          // Real ballistic gravity clamped strictly at PAPER_Y (never sinks through desk!)
          const tFlight = Math.min(dt, (s.vy + Math.sqrt(s.vy * s.vy)) / 9.81);
          const yRaw = PAPER_Y + 0.02 + s.vy * dt - 4.905 * dt * dt;
          const settled = yRaw <= PAPER_Y + 0.012;
          const tMove = settled ? tFlight : dt;
          dummy.position.set(
            origin.x + s.vx * tMove * 0.62,
            Math.max(PAPER_Y + 0.012, yRaw),
            origin.z + s.vz * tMove * 0.62
          );
          dummy.rotation.set(settled ? 0 : dt * 9, s.rot + tMove * 4, settled ? 0 : dt * 7);
          dummy.scale.setScalar(s.sc);
        }
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

// Ballistic 2-Half Snapped Yellow Pencil obeying real gravity & settling flat at DeskTopY = 2.240!
function createBallisticSnappedPencil() {
  const grp = new THREE.Group();
  const yMat = new THREE.MeshStandardMaterial({ color: '#f4be22', roughness: 0.30 });
  const wMat = new THREE.MeshStandardMaterial({ color: '#dab080', roughness: 0.60 });
  const pMat = new THREE.MeshStandardMaterial({ color: '#f2829a', roughness: 0.68 });
  const halfL = new THREE.Group();
  const sL = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.46, 6), yMat);
  sL.rotation.z = Math.PI * 0.5;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.14, 12), wMat);
  tip.rotation.z = Math.PI * 0.5;
  tip.position.x = -0.30;
  halfL.add(sL, tip);

  const halfR = new THREE.Group();
  const sR = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.46, 6), yMat);
  sR.rotation.z = Math.PI * 0.5;
  const er = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.10, 14), pMat);
  er.rotation.z = Math.PI * 0.5;
  er.position.x = 0.28;
  halfR.add(sR, er);

  grp.add(halfL, halfR);
  scene.add(grp);

  function evalHalf(h, age, ox, oy, oz, vx, vy, vz, spinZ) {
    // True ballistic fall + 1 damped bounce onto exact DESK_TOP_Y + 0.045!
    const restY = DESK_TOP_Y + 0.045;
    const tHit = (vy + Math.sqrt(vy * vy + 2 * 9.81 * Math.max(0.01, oy - restY))) / 9.81;
    if (age < tHit) {
      h.position.set(ox + vx * age, oy + vy * age - 4.905 * age * age, oz + vz * age);
      h.rotation.set(0, age * 2.4, spinZ * age);
    } else {
      const bAge = age - tHit;
      const vImpact = 9.81 * tHit - vy;
      const vBounce = vImpact * 0.26;
      const tBounce = (2 * vBounce) / 9.81;
      const y = bAge < tBounce ? restY + vBounce * bAge - 4.905 * bAge * bAge : restY;
      const tSlide = Math.min(bAge, 0.35);
      h.position.set(ox + vx * (tHit + tSlide * 0.35), Math.max(restY, y), oz + vz * (tHit + tSlide * 0.35));
      h.rotation.set(0, tHit * 2.4 + tSlide * 0.6, bAge < tBounce ? spinZ * tHit * 0.3 : 0);
    }
  }

  return {
    grp, halfL, halfR,
    update(age, origin) {
      if (age < 0 || age > 4.0) { grp.visible = false; return; }
      grp.visible = true;
      evalHalf(halfL, age, origin.x - 0.14, origin.y, origin.z, -0.78, 0.95, 0.18,  8.5);
      evalHalf(halfR, age, origin.x + 0.14, origin.y, origin.z,  0.78, 1.05, 0.12, -9.2);
    },
  };
}

// Hinged Opening Hardcover Textbook for Finale (spine locked solidly at DeskTopY = 2.240!)
function createHingedTextbook() {
  const grp = new THREE.Group();
  const covMat = new THREE.MeshStandardMaterial({ color: '#244b94', roughness: 0.62 });
  const pgMat = new THREE.MeshStandardMaterial({ color: '#f4ecd8', roughness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#eec442', metalness: 0.84, roughness: 0.26 });

  const bot = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.035, 1.08), covMat);
  bot.position.set(0.43, 0.018, 0);
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.12, 1.02), pgMat);
  pages.position.set(0.43, 0.095, 0);
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.19, 1.08), covMat);
  spine.position.set(0.0, 0.095, 0);

  const topPivot = new THREE.Group();
  topPivot.position.set(0.0, 0.17, 0.0);
  const topCov = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.035, 1.08), covMat);
  topCov.position.set(0.43, 0.0, 0.0);
  const emb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.012, 0.22), goldMat);
  emb.position.set(0.43, 0.022, -0.18);
  topPivot.add(topCov, emb);

  grp.add(bot, pages, spine, topPivot);
  grp.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { grp, topPivot };
}

const SPEAKER_ACCENT = {
  narrator: '#ffe159',
  gary:     '#66eaff',
  mermer:   '#ff9e42',
  briggs:   '#d48aff',
  clara:    '#78f2a8',
};

function buildCaptionChunks(words) {
  const chunks = [];
  let cur = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const prev = cur[cur.length - 1];
    const speakerFlip = prev && prev.speaker !== w.speaker;
    const punctBreak = prev && /[.!?]$/.test(prev.text || '');
    const curChars = cur.reduce((acc, x) => acc + (x.text || '').length, 0);
    const tooLong = cur.length >= 2 && (curChars + (w.text || '').length > 18 || (w.text || '').length >= 9);
    if (cur.length >= 3 || tooLong || speakerFlip || punctBreak) {
      if (cur.length) chunks.push(cur);
      cur = [w];
    } else {
      cur.push(w);
    }
  }
  if (cur.length) chunks.push(cur);
  return chunks;
}

function drawCaptions2D(ctx, t, chunks) {
  for (let i = 0; i < chunks.length; i++) {
    const ch = chunks[i];
    const c0 = ch[0].start - 0.04;
    const c1 = ch[ch.length - 1].end + 0.14;
    if (t < c0 || t > c1) continue;

    ctx.save();
    ctx.font = '900 62px "Lilita One", "Impact", "Arial Black", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    const gap = 44;
    const widths = ch.map((w) => ctx.measureText((w.text || '').toUpperCase()).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, ch.length - 1);
    const fitScale = totalW > W * 0.88 ? (W * 0.88) / totalW : 1.0;

    ctx.translate(W * 0.5, H * 0.79);
    ctx.scale(fitScale, fitScale);
    let x = -totalW * 0.5;

    for (let j = 0; j < ch.length; j++) {
      const w = ch[j];
      const txt = (w.text || '').toUpperCase();
      const active = t >= w.start - 0.03 && t <= w.end + 0.05;
      const sc = active ? 1.08 : 1.0;
      const accent = SPEAKER_ACCENT[w.speaker] || '#ffe159';

      ctx.save();
      ctx.translate(x + widths[j] * 0.5, 0);
      ctx.scale(sc, sc);
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 17;
      ctx.strokeStyle = '#100c18';
      ctx.strokeText(txt, 0, 0);
      ctx.fillStyle = active ? accent : '#ffffff';
      ctx.fillText(txt, 0, 0);
      ctx.restore();

      x += widths[j] + gap;
    }
    ctx.restore();
    return;
  }
}

// ============================================================================
// 5. MAIN INIT & MILLISECOND-LOCKED ZERO-COLLISION CLASSROOM CHOREOGRAPHY
// ============================================================================

async function init() {
  try {
    const f = new FontFace('Lilita One', 'url(/assets/fonts/LilitaOne-Regular.ttf)');
    await f.load();
    document.fonts.add(f);
  } catch (e) {
    console.warn('Lilita One fallback:', e.message);
  }

  const [wordsData, sync] = await Promise.all([
    fetch('/projects/always-answer-c/assets/audio/vo-words.json').then((r) => r.json()),
    fetch('/projects/always-answer-c/assets/sim/timeline-sync.json').then((r) => r.json()),
  ]);
  const words = wordsData.words || [];
  const captionChunks = buildCaptionChunks(words);

  const arch = buildClassroomArchitecture();

  // Load 7 Cycles-Baked School Props + 4 School-Uniform Pure Blocky R6-Pro Cast!
  const [
    gDesk, gChair, gEraser, gPencil, gBook, gBag, gPodium,
    gGary, gMermer, gBriggs, gClara,
  ] = await Promise.all([
    loadGLB('/assets/props/prop_school_desk_v14.glb'),
    loadGLB('/assets/props/prop_school_chair_v14.glb'),
    loadGLB('/assets/props/prop_pink_eraser_v14.glb'),
    loadGLB('/assets/props/prop_yellow_pencil_v14.glb'),
    loadGLB('/assets/props/prop_school_textbook_v14.glb'),
    loadGLB('/assets/props/prop_school_backpack_v14.glb'),
    loadGLB('/assets/props/prop_teacher_podium_globe_v14.glb'),
    loadGLB('/assets/characters/gary_school_r6pro.glb'),
    loadGLB('/assets/characters/mermer_school_r6pro.glb'),
    loadGLB('/assets/characters/briggs_school_r6pro.glb'),
    loadGLB('/assets/characters/clara_school_r6pro.glb'),
  ]);

  // Live-Swapping Giant Classroom Chalkboard (flush on Front Wall Z = +10.17, 5.2x3.4 -> 100% readable in 9:16!)
  const chalkSlides = {
    pop:     makeChalkboardSlide('POP QUIZ — 4TH GRADE', ['1. 7 × 8 = ?   (A-D)', '2. Capital of France?', '3. Boiling Point?']),
    swap:    makeChalkboardSlide('EXCHANGE PAPERS!', ['SWAP WITH SEATMATE', 'KEY: 1.C  2.A  3.D', '4.B  5.C — CHECK ALL!'], '#78f2a8'),
    scores:  makeChalkboardSlide('TOP QUIZ SCORES', ['GARY:   10 / 10!', 'MERMER: 10 / 10!', 'BRIGGS:  9 / 10']),
    montage: makeChalkboardSlide('QUIZ STREAK!', ['MATH:    10 / 10', 'SCIENCE: 10 / 10', 'HISTORY: 10 / 10']),
    final:   makeChalkboardSlide('FINAL WRITTEN EXAM', ['NO SEATMATE. NO SWAPS.', 'ZERO MULTIPLE CHOICE.', 'EXPLAIN YOUR OWN WORK.'], '#ff9e8a'),
    reveal:  makeChalkboardSlide('ANSWER KEY', ['1.C  2.A  3.D  4.B  5.A', '6.D  7.A  8.C  9.B 10.D', 'SWAP WITH SEATMATE!'], '#ffe478'),
  };
  const chalkMat = new THREE.MeshStandardMaterial({ map: chalkSlides.pop, roughness: 0.86 });
  const chalkMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.35), chalkMat);
  chalkMesh.position.set(0.0, 5.25, 10.17);
  chalkMesh.rotation.y = Math.PI;
  scene.add(chalkMesh);

  // Teacher Podium + Globe + Red Apple grounded at FloorY = 0.0000 at Front of Classroom facing -Z (Z = +9.25 -> behind reverse cameras!)
  const podium = cloneProp(gPodium.scene, true);
  podium.position.set(-2.35, FLOOR_Y, 9.25);
  podium.rotation.y = Math.PI;
  scene.add(podium);

  // ============================================================================
  // EXACT SEATED STUDENT DESK/CHAIR RIGS (ALL FACING +Z TOWARD MS. CLARA & CHALKBOARD!)
  // ============================================================================
  function spawnDeskStation(sx, sz, withBag = true, bagSide = -1) {
    const grp = new THREE.Group();
    const chair = cloneProp(gChair.scene, true);
    chair.position.set(sx, FLOOR_Y, sz);
    const desk = cloneProp(gDesk.scene, true);
    desk.position.set(sx, FLOOR_Y, sz + DESK_Z_OFFSET);
    grp.add(chair, desk);
    let bag = null;
    if (withBag) {
      bag = cloneProp(gBag.scene, true);
      // Placed 2.44m from desk center -> clears desk edge (±1.55) + brass side hook (-1.60) + rotated bag width with >=0.28m air gap!
      bag.position.set(sx + bagSide * 2.44, FLOOR_Y, sz + DESK_Z_OFFSET);
      bag.rotation.y = bagSide * 0.22;
      grp.add(bag);
    }
    scene.add(grp);
    return { grp, chair, desk, bag, baseX: sx, baseZ: sz };
  }

  // Authentic Two-Row Classroom Layout Facing Front (+Z):
  //   - Back Row (Seatmates Gary -2.18 & Mermer +2.18 -> 0.64m sleeve-to-sleeve gap = ZERO arm overlap + comfortable 9:16 margins!)
  //   - Front Row (Briggs Left, Classmate R Right — open center aisle gives unobstructed sightlines to Gary & Mermer!)
  const stGary   = spawnDeskStation(-2.18, -2.65, true, -1); // Desk X: [-3.73..-0.63], Z: [-2.01..-0.45], Bag X: -4.62
  const stMermer = spawnDeskStation( 2.18, -2.65, true,  1); // Desk X: [+0.63..+3.73], Z: [-2.01..-0.45], Bag X: +4.62
  const stBriggs = spawnDeskStation(-3.95,  2.55, false);    // Desk X: [-5.50..-2.40], Z: [+3.19..+4.75]
  const stMateR  = spawnDeskStation( 3.95,  2.55, false);    // Desk X: [+2.40..+5.50], Z: [+3.19..+4.75]

  // Bind 4 Hero School-Uniform R6-Pro Characters + 1 Front-Right Classmate
  const gary   = bindR6ProRig(gGary.scene, 'Gary');
  const mermer = bindR6ProRig(gMermer.scene, 'Mermer');
  const briggs = bindR6ProRig(gBriggs.scene, 'Briggs');
  const clara  = bindR6ProRig(gClara.scene, 'Clara');
  const mateR  = bindR6ProRig(gGary.scene.clone(true), 'ClassmateR');
  scene.add(gary.root, mermer.root, briggs.root, clara.root, mateR.root);

  applyAnimeRimLight(gary.root,   { color: '#ffeec4', intensity: 0.32, power: 2.8 });
  applyAnimeRimLight(mermer.root, { color: '#ffd8b0', intensity: 0.32, power: 2.8 });
  applyAnimeRimLight(briggs.root, { color: '#dcd2ff', intensity: 0.34, power: 2.8 });
  applyAnimeRimLight(clara.root,  { color: '#d8ffe4', intensity: 0.32, power: 2.8 });

  const faceGary   = attachComicFaceController(gary,   'gary',   0.2);
  const faceMermer = attachComicFaceController(mermer, 'mermer', 1.1);
  const faceBriggs = attachComicFaceController(briggs, 'briggs', 2.0);
  const faceClara  = attachComicFaceController(clara,  'clara',  0.7);
  const faceMateR  = attachComicFaceController(mateR,  'gary',   3.1);

  // ============================================================================
  // DESKTOP & HAND-HELD PHYSICAL PROPS (STRICT NON-OVERLAPPING X/Z LANES ON DeskTopY=2.240!)
  // ============================================================================

  // Live Swappable Quiz Paper Planes resting flat at PAPER_Y = 2.246, ROTATED Math.PI TOWARD THE SEATED CHARACTER!
  // (Canvas top = +Z forward, Canvas right = -X -> 100% right-side up to the seated student AND every First-Person POV shot!)
  const paperGeo = new THREE.PlaneGeometry(0.96, 1.12);
  paperGeo.rotateX(-Math.PI * 0.5);

  const liveGaryPaper = createLiveQuizSheet();
  const garyPaperMesh = new THREE.Mesh(paperGeo, new THREE.MeshStandardMaterial({ map: liveGaryPaper.tex, roughness: 0.88 }));
  garyPaperMesh.rotation.y = Math.PI;
  garyPaperMesh.receiveShadow = true;
  scene.add(garyPaperMesh);

  const liveMermerPaper = createLiveQuizSheet();
  const mermerPaperMesh = new THREE.Mesh(paperGeo, new THREE.MeshStandardMaterial({ map: liveMermerPaper.tex, roughness: 0.88 }));
  mermerPaperMesh.rotation.y = Math.PI;
  mermerPaperMesh.receiveShadow = true;
  scene.add(mermerPaperMesh);

  const liveBriggsPaper = createLiveQuizSheet();
  const briggsPaperMesh = new THREE.Mesh(paperGeo, new THREE.MeshStandardMaterial({ map: liveBriggsPaper.tex, roughness: 0.88 }));
  briggsPaperMesh.position.set(-3.95, PAPER_Y, 2.55 + DESK_Z_OFFSET - 0.06);
  briggsPaperMesh.rotation.y = Math.PI;
  briggsPaperMesh.receiveShadow = true;
  scene.add(briggsPaperMesh);

  // Waved 10/10 Quiz Sheet rigidly parented to OUTER raised hands (Gary hsL on screen-left, Mermer hsR on screen-right — ZERO center overlap!)
  const wavePaperGeo = new THREE.PlaneGeometry(0.95, 1.18);
  const garyWavePaper = new THREE.Mesh(wavePaperGeo, new THREE.MeshStandardMaterial({ map: liveGaryPaper.tex, side: THREE.DoubleSide, roughness: 0.85 }));
  attachPropToHand(garyWavePaper, gary.hsL, [0.0, -0.58, 0.16], [0.0, 0.0, -0.08], 1.0);
  garyWavePaper.visible = false;

  const mermerWavePaper = new THREE.Mesh(wavePaperGeo, new THREE.MeshStandardMaterial({ map: liveMermerPaper.tex, side: THREE.DoubleSide, roughness: 0.85 }));
  attachPropToHand(mermerWavePaper, mermer.hsR, [0.0, -0.58, 0.16], [0.0, 0.0, 0.08], 1.0);
  mermerWavePaper.visible = false;

  // Yellow #2 Pencils: hand-held in HandSocket_R + dedicated close-up live writing pencil!
  const garyHandPencil = cloneProp(gPencil.scene, true);
  attachPropToHand(garyHandPencil, gary.hsR, [0.02, -0.36, 0.24], [2.45, 0.0, 0.18], 0.92);

  const mermerHandPencil = cloneProp(gPencil.scene, true);
  attachPropToHand(mermerHandPencil, mermer.hsR, [0.02, -0.36, 0.24], [2.45, 0.0, -0.18], 0.92);

  const briggsHandPencil = cloneProp(gPencil.scene, true);
  attachPropToHand(briggsHandPencil, briggs.hsR, [0.0, -0.22, 0.24], [1.55, 0.0, 1.55], 0.95);

  // Red Teacher Grading Pen (for 0.0-1.2s Cold Open 10/10 slam right onto PAPER_Y!)
  const redPen = new THREE.Group();
  const rpBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.95, 16), new THREE.MeshStandardMaterial({ color: '#d82032', roughness: 0.30 }));
  rpBody.position.y = 0.62;
  const rpTip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 16), new THREE.MeshStandardMaterial({ color: '#8e1220', roughness: 0.35 }));
  rpTip.rotation.x = Math.PI;
  rpTip.position.y = 0.08;
  redPen.add(rpBody, rpTip);
  redPen.visible = false;
  scene.add(redPen);

  // Close-up Live Writing Pencil (tip touches EXACT PAPER_Y = 2.246 tracing C's & honest words!)
  const closePencil = cloneProp(gPencil.scene, true);
  closePencil.visible = false;
  scene.add(closePencil);

  // Chunky Pink Block Erasers (resting solidly on DeskTopY = 2.240 OR scrubbing in flashback!)
  const garyEraserDesk = cloneProp(gEraser.scene, true);
  const mermerEraserDesk = cloneProp(gEraser.scene, true);
  scene.add(garyEraserDesk, mermerEraserDesk);

  // Hardcover School Textbooks:
  //   - Propped upright shield textbooks standing solidly on DeskTopY = 2.240 during Clue 1 & Twist Flashback!
  const shieldBookGary = cloneProp(gBook.scene, true);
  const shieldBookMermer = cloneProp(gBook.scene, true);
  scene.add(shieldBookGary, shieldBookMermer);

  //   - Hinged Opening Textbook resting flat on Gary's desk (Y = 2.240) -> opens smoothly in Finale!
  const finaleBook = createHingedTextbook();
  scene.add(finaleBook.grp);

  // Ballistic Physics VFX: Snapped Pencil Halves & Pink Eraser Shavings!
  const snappedPencil = createBallisticSnappedPencil();
  const pinkCrumbsGary = createPinkEraserCrumbs(28);
  const pinkCrumbsMermer = createPinkEraserCrumbs(24);
  scene.add(pinkCrumbsGary.mesh, pinkCrumbsMermer.mesh);

  const T = sync;
  const dur = T.duration;
  // SNAPPY MILLISECOND POP (NO SLOW-MO! 80-130ms snaps!)
  const popFast = (t, tStart, snapDur = 0.11) => clamp((t - tStart) / snapDur, 0, 1);

  const _camPos = new THREE.Vector3();
  const _camLook = new THREE.Vector3();
  const _crumbOrgG = new THREE.Vector3();
  const _crumbOrgM = new THREE.Vector3();
  const _snapOrg   = new THREE.Vector3();

  // Lighting palette helpers (Golden Afternoon -> Cool Slate Dusk -> Warm Hopeful Sunrise!)
  const _cAfternoonBg = new THREE.Color('#283444');
  const _cDuskBg      = new THREE.Color('#141c2e');
  const _cSunriseBg   = new THREE.Color('#2f2a38');
  const _cSkyDay      = new THREE.Color('#ffffff');
  const _cSkyDusk     = new THREE.Color('#3b5688');
  const _cSkySunrise  = new THREE.Color('#ffd096');
  const _cKeyDay      = new THREE.Color('#ffe4b0');
  const _cKeyDusk     = new THREE.Color('#7ca8e8');
  const _cKeySunrise  = new THREE.Color('#ffc97a');

  // ============================================================================
  // 6. PURE DETERMINISTIC FRAME EVALUATOR f(t)
  // ============================================================================

  function evaluateScene(tRaw) {
    const t = clamp(tRaw, 0, dur);

    // 1. Speech & STRICT Zero-Oval Talking Lip-Sync Visemes
    const spGary   = evalSpeechActivity(t, words, 'gary');
    const spMermer = evalSpeechActivity(t, words, 'mermer');
    const spBriggs = evalSpeechActivity(t, words, 'briggs');
    const spClara  = evalSpeechActivity(t, words, 'clara');

    const visGary   = evalLipSyncViseme(t, words, 'gary');
    const visMermer = evalLipSyncViseme(t, words, 'mermer');
    const visBriggs = evalLipSyncViseme(t, words, 'briggs');
    const visClara  = evalLipSyncViseme(t, words, 'clara');

    // 2. Story Phase Flags (Cold Open Cut 4, Adult Dusk Exam Hall, Warm Behind-Textbook Flashback, Sunrise Finale!)
    const hookDur = Math.max(4.8, T.t_setup - 0.15);
    const inHookDusk = t >= hookDur * 0.76 && t < T.t_setup;
    const inFlashback = t >= T.t_twist && t < T.t_lesson;
    const adultBlend = inHookDusk
      ? 1.0
      : (inFlashback ? 0.0 : smoothstep(T.t_timeskip + 1.5, T.t_timeskip + 6.5, t));
    const sunriseBlend = smoothstep(T.t_outro - 0.5, dur - 0.8, t);

    // Morph classroom sky, fog & sunlight cleanly (Sunlit Childhood -> Cool Dusk Exam -> Warm Sunrise!)
    if (sunriseBlend > 0.01) {
      scene.background.lerpColors(_cDuskBg, _cSunriseBg, sunriseBlend);
      arch.skyMat.color.lerpColors(_cSkyDusk, _cSkySunrise, sunriseBlend);
      windowKey.color.lerpColors(_cKeyDusk, _cKeySunrise, sunriseBlend);
      windowKey.intensity = lerp(1.25, 2.35, sunriseBlend);
      hemiLight.intensity = lerp(0.28, 0.44, sunriseBlend);
      sunBeam1.mesh.visible = true; sunBeam2.mesh.visible = true;
    } else {
      scene.background.lerpColors(_cAfternoonBg, _cDuskBg, adultBlend);
      arch.skyMat.color.lerpColors(_cSkyDay, _cSkyDusk, adultBlend);
      windowKey.color.lerpColors(_cKeyDay, _cKeyDusk, adultBlend);
      windowKey.intensity = lerp(2.25, 1.15, adultBlend);
      hemiLight.intensity = lerp(0.42, 0.26, adultBlend);
      sunBeam1.mesh.visible = adultBlend < 0.75;
      sunBeam2.mesh.visible = adultBlend < 0.75;
    }
    scene.fog.color.copy(scene.background);

    // 3. Animated Classroom Wall Clock Hands (calm in childhood -> accelerates furiously during time-skip!)
    let clockMinAngle = -t * 0.06;
    if (t >= T.t_timeskip && t < T.t_final_rules) {
      const u = clamp((t - T.t_timeskip) / Math.max(1.0, T.t_final_rules - T.t_timeskip), 0, 1);
      clockMinAngle = -u * u * 38.0;
    } else if (t >= T.t_final_rules && !inFlashback) {
      clockMinAngle = -38.0 - (t - T.t_final_rules) * 0.05;
    }
    arch.minPivot.rotation.z = clockMinAngle;
    arch.hourPivot.rotation.z = clockMinAngle / 12.0 - 0.8;

    // 4. Live-Swapping Giant Front Chalkboard!
    let nextChalk = chalkSlides.pop;
    if (inFlashback) nextChalk = chalkSlides.reveal;
    else if (adultBlend > 0.5) nextChalk = chalkSlides.final;
    else if (t >= T.t_montage && t < T.t_timeskip) nextChalk = chalkSlides.montage;
    else if (t >= T.t_shock && t < T.t_montage) nextChalk = chalkSlides.scores;
    else if (t >= T.t_clara_swap && t < T.t_shock) nextChalk = chalkSlides.swap;
    if (chalkMat.map !== nextChalk) {
      chalkMat.map = nextChalk;
      chalkMat.needsUpdate = true;
    }

    // 5. Dynamic Desk Positions (Back-Row Seatmates Gary -2.18 / Mermer +2.18 @ Z=-2.65 -> Adult Exam Gary alone at X=0.0!)
    const garyX = lerp(-2.18, 0.0, adultBlend);
    const garyZ = -2.65;
    stGary.grp.position.set(garyX - stGary.baseX, 0, 0);

    // Mermer & Mermer's desk drift outward cleanly during time-skip (widening gap = ZERO collision!) before hiding in Adult Exam Hall!
    const showMermer = adultBlend < 0.45;
    const mermerX = lerp(2.18, 4.30, clamp(adultBlend * 2.0, 0, 1));
    const mermerZ = -2.65;
    stMermer.grp.position.set(mermerX - stMermer.baseX, 0, 0);
    stMermer.grp.visible = showMermer;
    stMermer.desk.visible = showMermer;
    if (stMermer.bag) stMermer.bag.visible = showMermer;
    mermer.root.visible = showMermer;

    // Front-Right classmate hides in Adult Exam Hall (keeping Briggs calmly writing far front-left!)
    stMateR.grp.visible = showMermer;
    mateR.root.visible = showMermer;

    // 6. CHARACTER ACTING (ALL SEATED AT ChairSeatTopY=1.040, SNAPPY 80-130ms POPS!)
    // --- GARY ---
    let gPoseA = 'sitWritingQuiz', gPoseB = 'sitWritingQuiz', gU = 1;
    let gFace = 'happy_smile', gScrib = 0, gWave = false, gHoldPen = true;

    if (t < T.t_setup) {
      if (inHookDusk) {
        gPoseA = 'sitFrozenBlank'; gPoseB = 'sitFrozenBlank'; gFace = 'sad_closed';
      } else {
        gPoseA = 'sitSmugLeanBack'; gPoseB = 'sitSmugLeanBack'; gFace = 'smug_half_lid'; gHoldPen = false;
      }
    } else if (t < T.t_speedrun) {
      gPoseA = 'sitSmugLeanBack'; gPoseB = 'sitWritingQuiz'; gU = popFast(t, T.t_setup + 5.0); gFace = 'happy_smile';
    } else if (t < T.t_clara_swap) {
      const doneT = T.t_speedrun + 5.4;
      if (t < doneT) {
        gPoseA = 'sitWritingQuiz'; gPoseB = 'sitWritingQuiz'; gFace = 'smug_half_lid'; gScrib = 0.14;
      } else {
        gPoseA = 'sitWritingQuiz'; gPoseB = 'sitSmugLeanBack'; gU = popFast(t, doneT); gFace = 'proud_sparkle'; gHoldPen = false;
      }
    } else if (t < T.t_shock) {
      // CLUE 1: Sneaky sideways slide right toward Mermer!
      gPoseA = 'sitSmugLeanBack'; gPoseB = 'sitSwapSlideRight'; gU = popFast(t, T.t_clara_swap + 2.2, 0.12);
      gFace = 'suspicious_squint'; gHoldPen = false;
    } else if (t < T.t_montage) {
      gPoseA = 'sitSwapSlideRight'; gPoseB = 'sitWaveQuizProudLeft'; gU = popFast(t, T.t_shock + 3.4, 0.12);
      gFace = 'proud_sparkle'; gWave = t >= T.t_shock + 3.5; gHoldPen = false;
    } else if (t < T.t_briggs_cry) {
      gPoseA = 'sitWaveQuizProudLeft'; gPoseB = 'sitSmugLeanBack'; gU = popFast(t, T.t_montage + 1.0);
      gFace = 'smug_half_lid'; gWave = t < T.t_montage + 4.5; gHoldPen = false;
    } else if (t < T.t_timeskip) {
      gPoseA = 'sitSmugLeanBack'; gPoseB = 'sitSmugLeanBack'; gFace = 'joy_closed_eyes'; gHoldPen = false;
    } else if (t < T.t_twist) {
      gPoseA = 'sitSmugLeanBack'; gPoseB = 'sitFrozenBlank'; gU = popFast(t, T.t_final_rules);
      gFace = t < T.t_drop_start ? 'panic_sweat' : (t < T.t_drop_start + 0.35 ? 'sad_closed' : 'shock_dot_eyes');
      gScrib = t >= T.t_blank_panic + 2.0 && t < T.t_blank_panic + 4.5 ? 0.03 : 0;
    } else if (inFlashback) {
      // TWIST FLASHBACK: Frantic pink eraser scrubbing behind propped textbook!
      gPoseA = 'sitSwapSlideRight'; gPoseB = 'sitEraseFrenzy'; gU = popFast(t, T.t_twist + 0.2, 0.10);
      gFace = 'evil_grin'; gScrib = 0.20; gHoldPen = false;
    } else if (t < T.t_outro) {
      // Growing-up lesson: calm reflective gaze -> sets pink eraser down on desk!
      gPoseA = 'sitFrozenBlank'; gPoseB = 'sitFrozenBlank'; gFace = t < T.t_lesson + 6.0 ? 'sad_closed' : 'determined_glare';
    } else {
      // Uplifting Finale: Opens real textbook & writes honest answer from scratch!
      gPoseA = 'sitFrozenBlank'; gPoseB = 'sitWritingQuiz'; gU = popFast(t, T.t_outro + 0.4, 0.16);
      gFace = t < dur - 2.4 ? 'happy_smile' : 'proud_sparkle'; gScrib = 0.06;
    }

    const liveWriteC = t >= T.t_speedrun + 3.8 && t < T.t_speedrun + 8.1;
    const liveWriteHonest = t >= T.t_outro + 0.4 && t < T.t_outro + (dur - T.t_outro) * 0.48;

    gary.root.position.set(garyX, 0, garyZ);
    gary.root.rotation.set(0, 0, 0);
    applyR6CartoonPose(gary, gPoseA, gPoseB, gU, t, {
      talkEnergy: spGary.energy,
      scribbleAmp: gScrib,
      scribbleFreq: inFlashback ? 38.0 : 24.0,
      trembleAmp: inFlashback ? 0.35 : 0.0,
      enforceFloor: false,
      phase: 0.3,
    });
    faceGary.update(gFace, t, { viseme: visGary, lookX: inFlashback ? 0.20 : 0.0 });
    garyWavePaper.visible = gWave;
    garyHandPencil.visible = gHoldPen && !gWave && !liveWriteC && !liveWriteHonest;

    // --- MERMER (BEST FRIEND!) ---
    let mPoseA = 'sitSmugLeanBack', mPoseB = 'sitSmugLeanBack', mU = 1;
    let mFace = 'happy_smile', mScrib = 0, mWave = false, mHoldPen = false;
    if (showMermer) {
      if (t < T.t_speedrun) {
        mPoseA = 'sitSmugLeanBack'; mPoseB = 'sitSmugLeanBack'; mFace = 'smug_half_lid';
      } else if (t < T.t_clara_swap) {
        mPoseA = 'sitWritingQuiz'; mPoseB = 'sitSmugLeanBack'; mU = t < T.t_speedrun + 5.2 ? 0 : popFast(t, T.t_speedrun + 5.2);
        mFace = 'happy_smile'; mScrib = t < T.t_speedrun + 5.2 ? 0.15 : 0; mHoldPen = t < T.t_speedrun + 5.2;
      } else if (t < T.t_shock) {
        mPoseA = 'sitSmugLeanBack'; mPoseB = 'sitSwapSlideLeft'; mU = popFast(t, T.t_clara_swap + 2.2, 0.12);
        mFace = 'evil_grin';
      } else if (t < T.t_montage) {
        mPoseA = 'sitSwapSlideLeft'; mPoseB = 'sitWaveQuizProud'; mU = popFast(t, T.t_shock + 3.4, 0.12);
        mFace = 'joy_closed_eyes'; mWave = t >= T.t_shock + 3.5;
      } else if (t < T.t_mermer_joke) {
        mPoseA = 'sitWaveQuizProud'; mPoseB = 'sitSmugLeanBack'; mU = popFast(t, T.t_montage + 5.0);
        mFace = 'proud_sparkle'; mWave = t < T.t_montage + 5.0;
      } else if (t < T.t_timeskip) {
        mPoseA = 'sitSmugLeanBack'; mPoseB = 'sitSmugLeanBack'; mFace = 'smug_half_lid';
      } else if (inFlashback) {
        mPoseA = 'sitSwapSlideLeft'; mPoseB = 'sitEraseFrenzy'; mU = popFast(t, T.t_twist + 0.2, 0.10);
        mFace = t >= T.t_mermer_whisper ? 'panic_sweat' : 'evil_grin'; mScrib = 0.22;
      }
      mermer.root.position.set(mermerX, 0, mermerZ);
      const mermerTurnToGary = inFlashback && t >= T.t_mermer_whisper;
      mermer.root.rotation.set(0, mermerTurnToGary ? -0.18 : 0, 0);
      applyR6CartoonPose(mermer, mPoseA, mPoseB, mU, t, {
        talkEnergy: spMermer.energy,
        scribbleAmp: mScrib,
        scribbleFreq: 40.0,
        trembleAmp: inFlashback ? 0.42 : 0.0,
        lookYaw: mermerTurnToGary ? -0.58 : 0.0,
        enforceFloor: false,
        phase: 1.4,
      });
      faceMermer.update(mFace, t, { viseme: visMermer, lookX: inFlashback ? -0.22 : 0.0 });
      mermerWavePaper.visible = mWave;
      mermerHandPencil.visible = mHoldPen && !mWave;
    }

    // --- BRIGGS (HONOR-ROLL RIVAL!) ---
    let bPoseA = 'sitWritingQuiz', bPoseB = 'sitWritingQuiz', bU = 1;
    let bFace = 'panic_sweat', bTremb = 0, bScrib = 0, bShowPencil = true;
    const hookSnapStart = hookDur * 0.25;
    const hookSnap = t >= hookSnapStart && t < hookDur * 0.50;
    const act2Snap = t >= T.t_briggs_cry + 0.30 && t < T.t_briggs_cry + 2.8;

    if (hookSnap) {
      bPoseA = 'sitPencilSnap'; bPoseB = 'sitPencilSnap'; bFace = 'furious_grit'; bTremb = 0.85; bShowPencil = t < hookSnapStart + 0.18;
    } else if (t < T.t_shock) {
      bPoseA = 'sitWritingQuiz'; bPoseB = 'sitWritingQuiz'; bFace = 'panic_sweat'; bScrib = 0.12;
    } else if (t < T.t_montage) {
      bPoseA = 'sitWritingQuiz'; bPoseB = 'sitShockFreeze'; bU = popFast(t, T.t_shock + 3.6, 0.10);
      bFace = 'shock_dot_eyes'; bTremb = 0.70; bShowPencil = false;
    } else if (t < T.t_briggs_cry) {
      bPoseA = 'sitShockFreeze'; bPoseB = 'sitWritingQuiz'; bU = popFast(t, T.t_montage); bFace = 'strain_x_eyes'; bScrib = 0.14;
    } else if (act2Snap) {
      bPoseA = 'sitWritingQuiz'; bPoseB = 'sitPencilSnap'; bU = popFast(t, T.t_briggs_cry, 0.10);
      bFace = 'furious_grit'; bTremb = 0.90; bShowPencil = t < T.t_briggs_cry + 0.42;
    } else if (t < T.t_timeskip) {
      bPoseA = 'sitPencilSnap'; bPoseB = 'sitCryingSlump'; bU = popFast(t, T.t_briggs_cry + 2.8, 0.14);
      bFace = t >= T.t_briggs_cry + 6.0 && t < T.t_mermer_joke ? 'suspicious_squint' : 'crying_waterfall';
      bTremb = t >= T.t_coasting ? 0.85 : 0.45; bShowPencil = false;
    } else {
      // Adult Exam Hall: Briggs who actually studied writes smoothly and calmly!
      bPoseA = 'sitWritingQuiz'; bPoseB = 'sitWritingQuiz'; bFace = 'happy_smile'; bScrib = 0.08; bShowPencil = true;
    }

    briggs.root.position.set(-3.95, 0, 2.55);
    briggs.root.rotation.set(0, 0, 0);
    applyR6CartoonPose(briggs, bPoseA, bPoseB, bU, t, {
      talkEnergy: spBriggs.energy,
      scribbleAmp: bScrib,
      trembleAmp: bTremb,
      enforceFloor: false,
      phase: 2.3,
    });
    faceBriggs.update(bFace, t, { viseme: visBriggs, lookX: 0.0 });
    briggsHandPencil.visible = bShowPencil;

    // Ballistic snapped yellow pencil halves obeying real gravity & resting flat on Briggs' desk!
    _snapOrg.set(-3.95, 2.96, 2.55 + 1.05);
    const snapAge = hookSnap ? (t - (hookSnapStart + 0.18)) : (t >= T.t_briggs_cry + 0.42 && t < T.t_briggs_cry + 4.2 ? (t - (T.t_briggs_cry + 0.42)) : -1);
    snappedPencil.update(snapAge, _snapOrg);

    // --- FRONT-RIGHT SHOCKED CLASSMATE (Synchronized shock recoil on 10/10!) ---
    const classShock = (t >= hookSnapStart && t < hookDur * 0.50) || (t >= T.t_shock + 3.6 && t < T.t_montage) || (t >= T.t_montage + 2.0 && t < T.t_briggs_cry);
    if (showMermer) {
      mateR.root.position.set(3.95, 0, 2.55);
      mateR.root.rotation.set(0, classShock ? -0.14 : 0.0, 0);
      applyR6CartoonPose(mateR, classShock ? 'sitShockFreeze' : 'sitWritingQuiz', classShock ? 'sitShockFreeze' : 'sitWritingQuiz', 1, t, {
        enforceFloor: false, phase: 1.9, scribbleAmp: classShock ? 0 : 0.06,
      });
      faceMateR.update(classShock ? 'shock_dot_eyes' : 'happy_smile', t, { viseme: 'closed' });
    }

    // --- MS. CLARA (STANDING AT FRONT OF CLASSROOM Z=+9.30 — TURNS TO CHALKBOARD & WHIPS AROUND TO STARE AT GARY'S POV!) ---
    // Suspense Teacher-Looking animation:
    //   - Loop 1 Head Fake (`s05_shock` first 38%): stares straight at Gary's back-row POV with suspicious squint!
    //   - Loop 3 Adult Exam (`s12_blank_panic` final 28%): locks eyes straight onto Gary's POV & shakes head NO!
    //   - Loop 4 Flashback (`s13_twist` & `s14_mermer_whisper`): turns BACK to chalkboard (rotY=0) while students erase ->
    //     WHIPS AROUND (`rotY=Math.PI`, determined_glare!) right when Mermer yells "Freeze — Ms. Clara's looking!" -> turns back!
    const inShockLook   = t >= T.t_shock && t < T.t_shock + (T.t_montage - T.t_shock) * 0.38;
    const inAdultShake  = t >= T.t_blank_panic + (T.t_drop_start - T.t_blank_panic) * 0.72 && t < T.t_drop_start;
    const mWhispDur     = Math.max(1.0, T.t_lesson - T.t_mermer_whisper);
    const mWhispU       = inFlashback && t >= T.t_mermer_whisper ? clamp((t - T.t_mermer_whisper) / mWhispDur, 0, 1) : 0;
    const claraTurnedToBoard = inFlashback && !(mWhispU >= 0.11 && mWhispU < 0.46);
    const claraCatchGlare = (inFlashback && mWhispU >= 0.11 && mWhispU < 0.46) || inShockLook || inHookDusk;

    let claraRotY = Math.PI + 0.08;
    if (claraTurnedToBoard) {
      // Facing the Chalkboard (+Z) writing the Answer Key while Gary & Mermer erase behind their books!
      claraRotY = 0.12;
    } else if (claraCatchGlare) {
      // Snaps around facing Gary's back-row POV directly!
      claraRotY = Math.PI - 0.18;
    }
    clara.root.position.set(0.45, FLOOR_Y, 9.30);
    clara.root.rotation.set(0, claraRotY, 0);
    applyR6CartoonPose(clara, 'standTeacherGrade', 'standTeacherGrade', 1, t, {
      talkEnergy: spClara.energy,
      lookYaw: inAdultShake ? Math.sin(t * 9.5) * 0.30 : 0.0,
      phase: 0.9,
      lockFeetToFloor: true,
    });
    const claraFaceMode = claraCatchGlare
      ? 'suspicious_squint'
      : (adultBlend > 0.5 ? 'determined_glare' : 'happy_smile');
    faceClara.update(claraFaceMode, t, { viseme: visClara });

    // ============================================================================
    // 7. EXACT ZERO-FLOAT DESKTOP PROPS (ROTATED TOWARD CHARACTER!), 1.C PAUSES & POV PHYSICS
    // ============================================================================

    // Paper slide progress during Clue 1 ("Exchange papers!") — stays 100% supported on wooden desktop (ZERO overhang!)
    const swapSlideU = (t >= T.t_clara_swap + 2.3 && t < T.t_shock)
      ? smoothstep(T.t_clara_swap + 2.3, T.t_clara_swap + 2.9, t)
      : 0;
    const gPaperX = lerp(garyX + 0.08, garyX + 0.94, swapSlideU);
    const mPaperX = lerp(mermerX - 0.08, mermerX - 0.94, swapSlideU);
    const paperZ = garyZ + DESK_Z_OFFSET - 0.08; // Z in [deskZ-0.64 .. deskZ+0.48] -> 0.06m clear of upright shieldBook!

    // Helper mapping Canvas2D UV (u: 0..1 left-to-right, v: 0..1 top-to-bottom) to World X/Z on rotation.y=Math.PI paper!
    const paperU = (cx, u) => cx - (u - 0.5) * 0.96;
    const paperV = (cz, v) => cz + (0.5 - v) * 1.12;

    garyPaperMesh.position.set(gPaperX, PAPER_Y, paperZ);
    garyPaperMesh.visible = !gWave;
    mermerPaperMesh.position.set(mPaperX, PAPER_Y, paperZ);
    mermerPaperMesh.visible = showMermer && !mWave;

    // Live Canvas2D handwritten quiz sheet state (`1. C`, `2. C` w/ pauses, live pink erase, & honest essay!)
    const hookCut1Dur = hookDur * 0.28;
    const liveWriteHook = t < hookCut1Dur * 0.65;
    if (t < hookCut1Dur) {
      const hWriteU = clamp(t / (hookCut1Dur * 0.62), 0, 1);
      liveGaryPaper.draw({ mode: 'quiz', progress: hWriteU, stamp: t >= hookCut1Dur * 0.66, smudge: false, eraseProg: 0 });
    } else if (inHookDusk) {
      liveGaryPaper.draw({ mode: 'quiz', progress: 1.0, stamp: false, smudge: true, eraseProg: 0.5 });
    } else if (t >= T.t_speedrun && t < T.t_clara_swap) {
      const wU = clamp((t - (T.t_speedrun + 3.8)) / 4.3, 0, 1);
      liveGaryPaper.draw({ mode: 'quiz', progress: wU, stamp: false, smudge: false, eraseProg: 0 });
      liveMermerPaper.draw({ mode: 'quiz', progress: clamp(wU * 1.08, 0, 1), stamp: false, smudge: false, eraseProg: 0 });
    } else if (t >= T.t_montage + 7.2 && t < T.t_briggs_cry) {
      liveMermerPaper.draw({ mode: 'tf', progress: 1.0, stamp: true, smudge: false, eraseProg: 0 });
      liveGaryPaper.draw({ mode: 'quiz', progress: 1.0, stamp: true, smudge: true, eraseProg: 1.0 });
    } else if (t >= T.t_shock && t < T.t_timeskip) {
      liveGaryPaper.draw({ mode: 'quiz', progress: 1.0, stamp: true, smudge: t >= T.t_briggs_cry + 4.0, eraseProg: 1.0 });
      liveMermerPaper.draw({ mode: 'quiz', progress: 1.0, stamp: true, smudge: false, eraseProg: 0 });
    } else if (inFlashback) {
      const eU = clamp((t - (T.t_twist + 3.0)) / 5.5, 0, 1);
      liveGaryPaper.draw({ mode: 'quiz', progress: 1.0, stamp: false, smudge: true, eraseProg: eU });
      liveMermerPaper.draw({ mode: 'quiz', progress: 1.0, stamp: false, smudge: true, eraseProg: clamp(eU * 1.1, 0, 1) });
    } else if (t >= T.t_outro) {
      const hU = clamp((t - (T.t_outro + 0.4)) / Math.max(1.0, (dur - T.t_outro) * 0.48 - 0.4), 0, 1);
      liveGaryPaper.draw({ mode: 'essay', progress: hU, stamp: false, smudge: false, eraseProg: 0 });
    } else if (adultBlend > 0.5) {
      liveGaryPaper.draw({ mode: 'essay', progress: 0.0, stamp: false, smudge: false, eraseProg: 0 });
    } else {
      liveGaryPaper.draw({ mode: 'quiz', progress: 0.0, stamp: false, smudge: false, eraseProg: 0 });
    }
    liveBriggsPaper.draw({ mode: 'quiz', progress: 1.0, stamp: false, smudge: false, eraseProg: 0 });

    // Cold Open Red Teacher Pen slamming 10/10 squarely onto top-right of rotated paper!
    if (t >= hookCut1Dur * 0.62 && t < hookCut1Dur) {
      redPen.visible = true;
      const slamU = snapBack(clamp((t - hookCut1Dur * 0.62) / 0.22, 0, 1), 1.45);
      redPen.position.set(paperU(gPaperX, 0.74), lerp(2.88, PAPER_Y, slamU), paperV(paperZ, 0.17));
      redPen.rotation.set(-0.28, 0.0, 0.22);
    } else {
      redPen.visible = false;
    }

    // Close-Up Detailed Writing Pencil touching EXACT PAPER_Y = 2.246 with CRISP MICRO-PAUSES between 1.C, 2.C, 3.C, 4.C, 5.C!
    const liveWriteAdultTremble = t >= T.t_blank_panic && t < T.t_blank_panic + (T.t_drop_start - T.t_blank_panic) * 0.30;
    if (liveWriteHook || liveWriteC) {
      closePencil.visible = true;
      const wU = liveWriteHook
        ? clamp(t / (hookCut1Dur * 0.62), 0, 1)
        : clamp((t - (T.t_speedrun + 3.8)) / 4.3, 0, 1);
      const row = Math.min(4, Math.floor(wU * 5));
      const slot = wU * 5 - row;
      // 0..0.68 = actively drawing handwritten 'C' arc; 0.68..1.0 = crisp pencil lift & micro-pause!
      const drawing = slot < 0.68;
      const strokeU = clamp(slot / 0.68, 0, 1);
      const liftY = drawing ? 0.0 : Math.sin(((slot - 0.68) / 0.32) * Math.PI) * 0.085;
      const a = -Math.PI * 0.28 - Math.PI * 1.44 * strokeU;
      const uPos = (366 + Math.cos(a) * 21) / 512;
      const vPos = (172 + row * 92 + Math.sin(a) * 21) / 640;
      closePencil.position.set(paperU(gPaperX, uPos), PAPER_Y + liftY, paperV(paperZ, vPos));
      closePencil.rotation.set(-0.32, 0.0, 0.20);
    } else if (liveWriteAdultTremble) {
      // Older Gary's POV: pencil hovering & trembling nervously over the blank essay line!
      closePencil.visible = true;
      closePencil.position.set(
        paperU(gPaperX, 0.30) + Math.sin(t * 42) * 0.014,
        PAPER_Y + 0.06 + Math.sin(t * 18) * 0.012,
        paperV(paperZ, 0.29) + Math.cos(t * 36) * 0.012
      );
      closePencil.rotation.set(-0.30, 0.0, 0.24);
    } else if (liveWriteHonest) {
      closePencil.visible = true;
      const hU = clamp((t - (T.t_outro + 0.4)) / Math.max(1.0, (dur - T.t_outro) * 0.48 - 0.4), 0, 1);
      const lineIdx = Math.min(2, Math.floor(hU * 3));
      const slot = hU * 3 - lineIdx;
      const uPos = 0.18 + clamp(slot / 0.82, 0, 1) * 0.66;
      const vPos = (186 + lineIdx * 92) / 640 + Math.sin(t * 30) * 0.008;
      const liftY = slot > 0.82 ? Math.sin(((slot - 0.82) / 0.18) * Math.PI) * 0.07 : 0.0;
      closePencil.position.set(paperU(gPaperX, uPos), PAPER_Y + liftY, paperV(paperZ, vPos));
      closePencil.rotation.set(-0.30, 0.0, 0.22);
    } else {
      closePencil.visible = false;
    }

    // Chunky Pink Block Erasers (rest solidly on DeskTopY = 2.240; actively scrub 2.C & 4.C in flashback POV!)
    const scrubActive = inFlashback && t >= T.t_twist + 2.8 && !claraCatchGlare;
    const scrubRowV = ((t - T.t_twist) % 2.4) < 1.2 ? 0.422 : 0.709; // Alternates Row 2 & Row 4 on rotated paper!
    if (scrubActive) {
      garyEraserDesk.position.set(
        paperU(gPaperX, 0.71) + Math.sin(t * 38) * 0.08,
        PAPER_Y,
        paperV(paperZ, scrubRowV) + Math.cos(t * 34) * 0.05
      );
      garyEraserDesk.rotation.set(0.0, 0.35 + Math.sin(t * 24) * 0.2, 0.0);
      mermerEraserDesk.position.set(
        paperU(mPaperX, 0.71) + Math.cos(t * 38) * 0.08,
        PAPER_Y,
        paperV(paperZ, scrubRowV) + Math.sin(t * 32) * 0.05
      );
      mermerEraserDesk.rotation.set(0.0, -0.35, 0.0);
    } else {
      // Resting squarely flat on DeskTopY = 2.240 in dedicated non-overlapping lane (ZERO float, ZERO paper clip!)
      garyEraserDesk.position.set(garyX + 1.06, DESK_TOP_Y, garyZ + DESK_Z_OFFSET + 0.26);
      garyEraserDesk.rotation.set(0, 0.22, 0);
      mermerEraserDesk.position.set(mermerX - 1.06, DESK_TOP_Y, mermerZ + DESK_Z_OFFSET + 0.26);
      mermerEraserDesk.rotation.set(0, -0.28, 0);
    }
    mermerEraserDesk.visible = showMermer;

    // Ballistic Pink Eraser Crumbs scattering & clamping solidly onto rotated PAPER_Y!
    _crumbOrgG.set(paperU(gPaperX, 0.71), PAPER_Y, paperV(paperZ, scrubRowV));
    _crumbOrgM.set(paperU(mPaperX, 0.71), PAPER_Y, paperV(paperZ, scrubRowV));
    const crumbAge = scrubActive ? (t - (T.t_twist + 3.0)) : -1;
    pinkCrumbsGary.update(crumbAge, _crumbOrgG);
    pinkCrumbsMermer.update(crumbAge, _crumbOrgM);

    // Propped Hardcover Textbook Shield standing upright on FRONT (+Z) edge of desk (blocking Ms. Clara's sightline!)
    const propShieldUp = (t >= T.t_clara_swap + 3.0 && t < T.t_shock + (T.t_montage - T.t_shock) * 0.38) || inFlashback || inHookDusk;
    shieldBookGary.visible = propShieldUp;
    shieldBookMermer.visible = propShieldUp && showMermer;
    if (propShieldUp) {
      shieldBookGary.position.set(garyX + 0.10, DESK_TOP_Y + 0.54, garyZ + DESK_Z_OFFSET + 0.64);
      shieldBookGary.rotation.set(Math.PI * 0.5, 0.0, 0.0);
      shieldBookMermer.position.set(mermerX - 0.10, DESK_TOP_Y + 0.54, mermerZ + DESK_Z_OFFSET + 0.64);
      shieldBookMermer.rotation.set(Math.PI * 0.5, 0.0, 0.0);
    }

    // Hinged Textbook resting flat on left lane of Gary's DeskTopY = 2.240 -> slides & opens in Finale!
    finaleBook.grp.visible = !propShieldUp && t >= T.t_setup;
    const openU = smoothstep(T.t_lesson + 6.5, T.t_outro + 0.4, t);
    finaleBook.grp.position.set(lerp(garyX - 1.48, garyX - 1.42, openU), DESK_TOP_Y, garyZ + DESK_Z_OFFSET - 0.08);
    finaleBook.topPivot.rotation.z = lerp(0.0, Math.PI * 0.88, openU);

    // ============================================================================
    // 8. MIXED FIRST-PERSON POV + CINEMATIC CHARACTER CHOREOGRAPHY (4 DOPAMINE LOOPS!)
    // ============================================================================
    // Whenever `isGaryPOV` is true, camera sits at Gary's EXACT eye level looking +Z (or +X at Mermer!)
    // with Gary's own mesh hidden so the viewer literally IS Gary sitting behind his desk!

    let shakeAmp = 0;
    if ((t >= hookCut1Dur * 0.64 && t < hookCut1Dur * 0.72) || (t >= T.t_drop_end && t < T.t_drop_end + 0.24) || (t >= T.t_briggs_cry + 0.42 && t < T.t_briggs_cry + 0.62)) {
      shakeAmp = 0.14;
    }

    const gDeskZ = garyZ + DESK_Z_OFFSET; // -1.23
    let isGaryPOV = false;

    if (t < T.t_setup) {
      // === LOOP 1: 5-SECOND 4-CUT DOPAMINE HOOK (WITH FIRST-PERSON DESK POV & TEACHER-LOOKING FLASH!) ===
      const hu = t / hookDur;
      if (hu < 0.28) {
        // Cut 1 (GARY'S FIRST-PERSON DESK POV): 1.C -> 2.C -> 3.C -> Giant Red 10/10 Slam (100% RIGHT-SIDE UP!)
        isGaryPOV = true;
        _camPos.set(garyX - 0.04, 4.02, paperZ - 0.92);
        _camLook.set(garyX + 0.06, PAPER_Y, paperZ + 0.04);
      } else if (hu < 0.52) {
        // Cut 2: Shocked Front-Row Briggs Snapping Yellow Pencil!
        _camPos.set(-3.10, 3.90, 7.60);
        _camLook.set(-3.95, 3.45, 2.55);
      } else if (hu < 0.76) {
        // Cut 3: Gary & Mermer Back-Row Smug Two-Shot!
        _camPos.set(0.0, 4.10, 7.75);
        _camLook.set(0.0, 3.35, garyZ + 0.25);
      } else {
        // Cut 4 (GARY'S BACK-ROW POV): Quick Suspense Flash — Ms. Clara Glaring Straight Down YOUR Row!
        isGaryPOV = true;
        _camPos.set(garyX + 0.10, 3.85, garyZ + 0.45);
        _camLook.set(0.35, 3.95, 9.30);
      }
    } else if (t < T.t_speedrun) {
      // Shot 5 (Loop 1 Stakes): Wide Sunlit Classroom Establish -> Briggs Sweating Bullets!
      const u = smoothstep(T.t_setup, T.t_speedrun, t);
      if (u < 0.52) {
        _camPos.set(lerp(0.30, -0.20, u / 0.52), 4.20, lerp(7.85, 7.25, u / 0.52));
        _camLook.set(0.0, 3.35, -1.55);
      } else {
        _camPos.set(-3.15, 3.95, 7.45);
        _camLook.set(-3.95, 3.50, 2.55);
      }
    } else if (t < T.t_clara_swap) {
      // Shot 6 (Loop 1 Big Question): Gary "Always Write C!" -> EXACT AUDIO-SYNCED FIRST-PERSON DESK POV Writing 1.C..5.C w/ Pauses!
      if (t < T.t_speedrun + 3.8) {
        _camPos.set(garyX + 0.55, 4.05, 2.95);
        _camLook.set(garyX, 3.65, garyZ);
      } else if (t < T.t_speedrun + 8.1) {
        // GARY'S FIRST-PERSON DESK POV: Right-side-up handwritten 1.C, 2.C, 3.C, 4.C, 5.C synced to "One C, two C..."!
        isGaryPOV = true;
        _camPos.set(garyX - 0.06, 3.98, paperZ - 0.94);
        _camLook.set(garyX + 0.06, PAPER_Y, paperZ + 0.02);
      } else {
        _camPos.set(0.0, 4.10, 7.75);
        _camLook.set(0.0, 3.45, garyZ + 0.25);
      }
    } else if (t < T.t_shock) {
      // Shot 7: Ms. Clara "Exchange papers — I am watching every row!" -> Propped Textbooks & Sideways Slide!
      const u = smoothstep(T.t_clara_swap, T.t_shock, t);
      if (u < 0.54) {
        _camPos.set(0.0, 4.45, -0.15);
        _camLook.set(0.0, 4.45, 10.17);
      } else {
        _camPos.set(0.0, 3.70, 7.45);
        _camLook.set(0.0, 3.05, gDeskZ);
      }
    } else if (t < T.t_montage) {
      // Shot 8 (LOOP 1 HEAD FAKE -> SNAP TO B -> RE-HOOK!):
      //   0.00..0.38: GARY'S FIRST-PERSON POV peeking over propped textbook at Ms. Clara glaring straight at YOUR row!
      //   0.38..0.68: SNAP TO B -> Wide Shocked Classroom!
      //   0.68..1.00: Gary & Mermer Proudly Waving 10/10!
      const u = smoothstep(T.t_shock, T.t_montage, t);
      if (u < 0.38) {
        isGaryPOV = true;
        // Peeking right over the propped blue textbook shield across the room at Ms. Clara's suspicious squint!
        const duckU = Math.sin(clamp(u / 0.38, 0, 1) * Math.PI);
        _camPos.set(garyX + 0.12, lerp(3.98, 3.38, duckU * 0.55), garyZ + 0.42);
        _camLook.set(0.45, 4.05, 9.30);
      } else if (u < 0.66) {
        // SNAP TO B: Shocked front-row Briggs & classmates recoiling in disbelief!
        _camPos.set(-2.25, 4.05, 8.15);
        _camLook.set(-3.75, 3.55, 2.55);
      } else {
        _camPos.set(0.0, 4.20, 7.85);
        _camLook.set(0.0, 3.65, garyZ + 0.20);
      }
    } else if (t < T.t_briggs_cry) {
      // Shot 9 (Loop 2 Rising Stakes): Chalkboard Streak -> Back-Row Streak -> Mermer's 1.C True/False!
      const u = smoothstep(T.t_montage, T.t_briggs_cry, t);
      if (u < 0.28) {
        _camPos.set(0.0, 4.45, -0.15);
        _camLook.set(0.0, 4.45, 10.17);
      } else if (u < 0.56) {
        _camPos.set(lerp(-0.75, 0.75, (u - 0.28) / 0.28), 4.15, 7.80);
        _camLook.set(0.0, 3.50, garyZ);
      } else {
        _camPos.set(mermerX - 0.45, 3.95, 3.05);
        _camLook.set(mermerX, 3.60, mermerZ);
      }
    } else if (t < T.t_mermer_joke) {
      // Shot 10 (Loop 2 Big Question): Briggs Snapping Pencil & Tears -> RIGHT-SIDE-UP POV on Clue #2 Pink Eraser Dust!
      const u = smoothstep(T.t_briggs_cry, T.t_mermer_joke, t);
      if (u < 0.64) {
        _camPos.set(-3.15, 3.95, 7.45);
        _camLook.set(-3.95, 3.50, 2.55);
      } else {
        // Right-side-up desk POV showing pink smudge over 2.C -> A & 4.C -> B + 10/10 stamp!
        isGaryPOV = true;
        _camPos.set(garyX - 0.08, 3.88, paperZ - 0.88);
        _camLook.set(garyX + 0.06, PAPER_Y, paperZ + 0.04);
      }
    } else if (t < T.t_coasting) {
      // Shot 11 (Loop 2 Head Fake Snap to B!): Mermer Smug "Pure back-row genius dust!"
      _camPos.set(mermerX - 0.45, 3.95, 2.95);
      _camLook.set(mermerX, 3.65, mermerZ);
    } else if (t < T.t_timeskip) {
      // Shot 12 (Loop 2 Re-Hook -> Loop 3): Golden Nostalgic Wide Shot of Gary & Mermer Laughing!
      const u = smoothstep(T.t_coasting, T.t_timeskip, t);
      _camPos.set(lerp(-0.35, 0.35, u), 4.15, lerp(7.25, 7.85, u));
      _camLook.set(0.0, 3.40, garyZ + 0.25);
    } else if (t < T.t_final_rules) {
      // Shot 13 (Loop 3 Stakes): Spinning Wall Clock Time-Skip -> Desks Separating Into Cool Dusk!
      const u = smoothstep(T.t_timeskip, T.t_final_rules, t);
      if (u < 0.45) {
        _camPos.set(-4.65, 6.45, 6.25);
        _camLook.set(-4.85, 6.50, 10.24);
      } else {
        const u2 = (u - 0.45) / 0.55;
        _camPos.set(0.0, 4.15, lerp(7.25, 4.45, u2));
        _camLook.set(0.0, 3.35, garyZ + 0.35);
      }
    } else if (t < T.t_blank_panic) {
      // Shot 14: Ms. Clara Announcing Final Written Exam Rules ("No seatmates, no swapping papers!")
      _camPos.set(0.0, 4.45, -0.15);
      _camLook.set(0.0, 4.45, 10.17);
    } else if (t < T.t_drop_start) {
      // Shot 15 (LOOP 3 FIRST-PERSON ADULT EXAM POV — BLANK PAGE -> EMPTY MERMER SEAT -> BRIGGS -> TEACHER SHAKING HEAD!):
      const u = smoothstep(T.t_blank_panic, T.t_drop_start, t);
      isGaryPOV = true;
      if (u < 0.30) {
        // POV looking straight down at blank FINAL EXAM — ESSAY page as #2 pencil hovers & trembles!
        _camPos.set(garyX - 0.04, 3.92, paperZ - 0.88);
        _camLook.set(garyX + 0.04, PAPER_Y, paperZ + 0.04);
      } else if (u < 0.52) {
        // POV glances right (+X) across Gary's desk edge toward where Mermer's desk used to be — COMPLETELY EMPTY SPACE!
        const pU = smoothstep(0.30, 0.44, u);
        _camPos.set(garyX - 0.15, 4.05, garyZ + 0.10);
        _camLook.set(lerp(0.6, 3.3, pU), 2.10, lerp(0.5, -1.9, pU));
      } else if (u < 0.72) {
        // Cut to Briggs writing smoothly in the dusk light!
        isGaryPOV = false;
        _camPos.set(-3.15, 3.95, 7.45);
        _camLook.set(-3.95, 3.50, 2.55);
      } else {
        // POV tilts up straight at Ms. Clara — she locks eyes onto YOU and shakes her head NO!
        _camPos.set(garyX, 3.98, garyZ + 0.45);
        _camLook.set(0.45, 4.15, 9.30);
      }
    } else if (t < T.t_drop_end) {
      // Shot 16: EXACT 0.65s DEAD SILENCE DROP — Tight Dramatic Zoom onto Gary's Blank Stare!
      const u = smoothstep(T.t_drop_start, T.t_drop_end, t);
      _camPos.set(0.0, 3.80, lerp(2.05, 1.35, u));
      _camLook.set(0.0, 3.70, garyZ);
    } else if (t < T.t_mermer_whisper) {
      // Shot 17 (LOOP 4 TWIST FLASHBACK — TRUE BEHIND-THE-TEXTBOOK FIRST-PERSON POV!):
      //   0.00..0.34: Gary's POV peeking OVER upright blue textbook -> Ms. Clara's BACK is turned writing on the chalkboard!
      //   0.34..1.00: Gary's POV snaps DOWN onto rotated paper -> chunky pink eraser scrubbing 2.C->A & 4.C->B + flying crumbs!
      const u = smoothstep(T.t_twist, T.t_mermer_whisper, t);
      isGaryPOV = true;
      if (u < 0.34) {
        _camPos.set(garyX + 0.08, 4.02, garyZ + 0.35);
        _camLook.set(0.35, 4.35, 9.80);
      } else {
        _camPos.set(garyX - 0.10, 3.95, paperZ - 0.85);
        _camLook.set(garyX + 0.06, PAPER_Y, paperZ + 0.08);
      }
    } else if (t < T.t_lesson) {
      // Shot 18 (LOOP 4 IN-FLASHBACK TEACHER-LOOKING HEAD FAKE — EXACT AUDIO SYNC TO MERMER!):
      //   0.00..0.11 ("Psst! Freeze!"): Gary's POV glances right at Mermer!
      //   0.11..0.46 ("Ms. Clara's looking! Duck behind the book!"): POV whips forward -> MS. CLARA GLARES AT YOU -> DUCKS BEHIND TEXTBOOK!
      //   0.46..0.62 ("Okay, she turned back."): Ms. Clara faces chalkboard again -> POV peeks back up over book!
      //   0.62..1.00 ("Number two is A and number four is B! Scrub that C faster!"): POV snaps right to Mermer -> eraser scrub!
      const u = smoothstep(T.t_mermer_whisper, T.t_lesson, t);
      isGaryPOV = true;
      if (u < 0.11) {
        // Gary's POV leans around his propped textbook looking straight into Mermer's panicked whispering face!
        _camPos.set(garyX + 1.55, 3.88, garyZ + 2.55);
        _camLook.set(mermerX, 3.60, mermerZ + 0.05);
      } else if (u < 0.58) {
        const duckPhase = clamp((u - 0.11) / 0.35, 0, 1);
        const duckHold = smoothstep(0.06, 0.28, duckPhase) * (1 - smoothstep(0.84, 1.0, duckPhase));
        _camPos.set(garyX + 0.10, lerp(3.98, 2.94, duckHold), garyZ + 0.38);
        _camLook.set(0.42, lerp(4.10, 3.30, duckHold), 9.30);
      } else {
        // Pops back out & glances right at Mermer whispering "Number two is A and number four is B! Scrub that C faster!"
        _camPos.set(garyX + 1.55, 3.88, garyZ + 2.55);
        _camLook.set(mermerX, 3.60, mermerZ + 0.05);
      }
    } else if (t < T.t_outro) {
      // Shot 19 (Growing-Up Lesson): Gary reflective -> determined ("Real life does not hand out pink erasers!")
      const u = smoothstep(T.t_lesson, T.t_outro, t);
      _camPos.set(lerp(0.65, 0.25, u), 3.85, lerp(2.55, 1.95, u));
      _camLook.set(0.0, 3.50, garyZ + 0.25);
    } else {
      // Shot 20 (Uplifting Sunrise Finale):
      //   0.00..0.48: GARY'S FIRST-PERSON DESK POV -> Opened Textbook Flat + Honest Step-by-Step Writing (100% RIGHT-SIDE UP!)
      //   0.48..1.00: Warm Golden Sunrise Pull-Back onto Gary's Proud Smile!
      const u = smoothstep(T.t_outro, dur, t);
      if (u < 0.48) {
        isGaryPOV = true;
        _camPos.set(garyX - 0.06, 3.92, paperZ - 0.90);
        _camLook.set(garyX - 0.12, PAPER_Y + 0.04, paperZ + 0.04);
      } else {
        const u2 = (u - 0.48) / 0.52;
        _camPos.set(lerp(0.35, 0.0, u2), lerp(3.85, 4.15, u2), lerp(2.65, 6.45, u2));
        _camLook.set(0.0, 3.40, garyZ + 0.25);
      }
    }

    // Hide Gary's own body ONLY during true First-Person POV so his blocky head never blocks his own eyes!
    gary.root.visible = !isGaryPOV;
    if (isGaryPOV) {
      garyWavePaper.visible = false;
      garyHandPencil.visible = false;
    }

    if (shakeAmp > 0.001) {
      _camPos.x += Math.sin(t * 78) * shakeAmp;
      _camPos.y += Math.cos(t * 67) * shakeAmp;
    }

    camera.position.copy(_camPos);
    camera.lookAt(_camLook);
    camera.updateMatrixWorld(true);

    // ============================================================================
    // 9. 2D COMIC THOUGHT BUBBLES + STYLIZED MOTION-ARC SMEAR STREAKS (NO SLOW-MO!)
    // ============================================================================
    const comicCues = {};

    // Thought Bubble 1: Numbered `1.C  2.C  3.C` bubble during Gary's speedrun!
    if (t >= T.t_speedrun + 0.4 && t <= T.t_speedrun + 4.8) {
      const tbIn = snapBack(clamp((t - (T.t_speedrun + 0.4)) / 0.16, 0, 1), 1.6);
      const tbOut = 1.0 - smoothstep(T.t_speedrun + 4.5, T.t_speedrun + 4.8, t);
      comicCues.thoughtBubble = { x: 0.76, y: 0.19, scale: tbIn * tbOut * 1.12, tailDir: -1, icon: 'bubble_all_c' };
    }
    // Thought Bubble 2: Hilarious `T/F → 1. C!` bubble for Mermer's True/False stunt!
    if (t >= T.t_montage + 7.2 && t <= T.t_briggs_cry - 0.2) {
      const tbIn = snapBack(clamp((t - (T.t_montage + 7.2)) / 0.16, 0, 1), 1.6);
      const tbOut = 1.0 - smoothstep(T.t_briggs_cry - 0.5, T.t_briggs_cry - 0.2, t);
      comicCues.thoughtBubble = { x: 0.28, y: 0.20, scale: tbIn * tbOut * 1.12, tailDir: 1, icon: 'bubble_true_false_c' };
    }

    // Stylized Motion-Arc Smear Streaks ONLY on actual fast-travel millisecond swings!
    if (t >= hookCut1Dur * 0.56 && t < hookCut1Dur * 0.68) {
      comicCues.smearArc = { x: 0.56, y: 0.42, radius: 180, rot: -0.4, color: '#ff6670', alpha: 0.78 };
    } else if (t >= T.t_clara_swap + 2.35 && t < T.t_clara_swap + 2.68) {
      comicCues.smearArc = { x: 0.50, y: 0.56, radius: 210, rot: 0.0, a0: -0.55, a1: 0.55, color: '#fff4d6', alpha: 0.74 };
    } else if (t >= T.t_twist + 5.8 && t < T.t_twist + 6.40) {
      comicCues.smearArc = { x: 0.52, y: 0.50, radius: 135, rot: (t * 8) % 3, a0: -0.55, a1: 0.40, color: '#ff9eb8', alpha: 0.62 };
    }

    // Crisp 5-Frame (0.08s) Manga Impact Starbursts & Speed Lines!
    if ((t >= hookCut1Dur * 0.66 && t < hookCut1Dur * 0.66 + 0.08) || (t >= hookSnapStart + 0.16 && t < hookSnapStart + 0.24) || (t >= T.t_briggs_cry + 0.40 && t < T.t_briggs_cry + 0.48) || (t >= T.t_drop_end && t < T.t_drop_end + 0.09)) {
      comicCues.impactFlash = 0.55;
      comicCues.impactX = 0.52;
      comicCues.impactY = 0.44;
    }
    if ((t >= T.t_shock + 3.6 && t < T.t_shock + 5.2) || (t >= T.t_drop_end + 0.16 && t < T.t_drop_end + 1.45)) {
      comicCues.speedLines = 0.42;
      comicCues.speedColor = 'rgba(255, 244, 210, 0.72)';
    }

    return comicCues;
  }

  function renderFrameToOutCanvas(t) {
    const comicCues = evaluateScene(t);
    composer.render();
    outCtx.clearRect(0, 0, W, H);
    outCtx.drawImage(renderer.domElement, 0, 0, W, H);
    drawComicOverlay2D(outCtx, W, H, t, comicCues);
    drawCaptions2D(outCtx, t, captionChunks);
  }

  // ============================================================================
  // 10. AUTOMATED 240-FRAME ZERO-FLOAT & ZERO-COLLISION BOX3 AUDITOR!
  // ============================================================================

  const _b1 = new THREE.Box3();
  const _b2 = new THREE.Box3();
  const _bi = new THREE.Box3();
  const _sz = new THREE.Vector3();

  function isVisibleWorld(obj) {
    if (!obj) return false;
    for (let p = obj; p; p = p.parent) {
      if (!p.visible) return false;
    }
    return true;
  }

  const _tb = new THREE.Box3();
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

    // 1. Camera inside classroom bounds & ZERO Clara foreground lens-blocking on reverse shots!
    if (Math.abs(camera.position.x) >= 6.9 || camera.position.z <= -5.2 || camera.position.z >= 10.0) {
      issues.push(`camOutOfBounds(${camera.position.x.toFixed(1)},${camera.position.z.toFixed(1)})`);
    }
    if (_camLook.z < camera.position.z && camera.position.z > clara.root.position.z - 1.1) {
      issues.push(`claraPhotobombLens(camZ=${camera.position.z.toFixed(2)},claraZ=${clara.root.position.z.toFixed(2)})`);
    }
    // 2. Floor grounding check (Ms. Clara, Podium, ALL active Desks, Chairs & Backpacks!)
    for (const [nm, obj] of [
      ['Clara', clara.root], ['Podium', podium],
      ['GaryDesk', stGary.desk], ['GaryChair', stGary.chair], ['GaryBag', stGary.bag],
      ['MermerDesk', stMermer.desk], ['MermerBag', stMermer.bag],
      ['BriggsDesk', stBriggs.desk],
    ]) {
      if (!isVisibleWorld(obj)) continue;
      _b1.setFromObject(obj);
      if (Math.abs(_b1.min.y - FLOOR_Y) > 0.03) {
        issues.push(`${nm}_floorFloat(minY=${_b1.min.y.toFixed(3)})`);
      }
    }
    // 3. Desktop grounding check (ZERO hovering quiz sheets, erasers, textbooks!)
    for (const [nm, obj] of [
      ['GaryPaper', garyPaperMesh],
      ['MermerPaper', mermerPaperMesh],
      ['GaryEraser', garyEraserDesk],
      ['MermerEraser', mermerEraserDesk],
      ['FinaleBook', finaleBook.grp],
      ['ShieldBookG', shieldBookGary],
      ['ShieldBookM', shieldBookMermer],
    ]) {
      if (!isVisibleWorld(obj)) continue;
      _b1.setFromObject(obj);
      if (_b1.min.y < DESK_TOP_Y - 0.025 || _b1.min.y > DESK_TOP_Y + 0.035) {
        issues.push(`${nm}_deskFloat(minY=${_b1.min.y.toFixed(3)} vs ${DESK_TOP_Y})`);
      }
    }
    // 4. Zero solid desk-vs-desk, backpack-vs-desk, desktop prop-vs-prop, AND Gary-vs-Mermer character collisions!
    const pairs = [
      ['GaryDesk-MermerDesk', stGary.desk, stMermer.desk],
      ['GaryDesk-BriggsDesk', stGary.desk, stBriggs.desk],
      ['GaryBag-GaryDesk', stGary.bag, stGary.desk],
      ['MermerBag-MermerDesk', stMermer.bag, stMermer.desk],
      ['ShieldG-GaryPaper', shieldBookGary, garyPaperMesh],
      ['FinaleBook-GaryPaper', finaleBook.grp, garyPaperMesh],
      ['Gary-Mermer', gary.root, mermer.root],
    ];
    for (const [pName, a, b] of pairs) {
      if (!a || !b) continue;
      const d = overlapDepth(a, b);
      if (d > 0.025) issues.push(`COLLISION_${pName}(${d.toFixed(3)}m)`);
    }
    // 5. Seated shoes MUST stay strictly UNDER DeskUndersideY = 2.080 and ABOVE FloorY = 0.000 (ZERO shoes poking through desks!)
    for (const [nm, rig] of [['Gary', gary], ['Mermer', mermer], ['Briggs', briggs]]) {
      if (!isVisibleWorld(rig.root)) continue;
      for (const sNode of [rig.soleL, rig.soleR]) {
        if (!sNode) continue;
        _b1.setFromObject(sNode);
        if (_b1.max.y >= DESK_UNDERSIDE_Y - 0.05) {
          issues.push(`${nm}_shoeClipDesk(maxY=${_b1.max.y.toFixed(3)})`);
        }
        if (_b1.min.y < FLOOR_Y - 0.02) {
          issues.push(`${nm}_shoeSinkFloor(minY=${_b1.min.y.toFixed(3)})`);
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

  const hk = Math.max(4.8, T.t_setup - 0.15);
  window.getGate2Picks = () => ({
    act1: [
      ['01_hook_pov_1c_stamp', hk * 0.21],
      ['02_hook_briggs_snap', hk * 0.38],
      ['03_hook_gary_mermer', hk * 0.62],
      ['04_hook_pov_clara_look', hk * 0.88],
      ['05_class_wide_setup', T.t_setup + 1.8],
      ['06_gary_speedrun_talk', T.t_speedrun + 0.8],
      ['07_pov_live_1c_2c', T.t_speedrun + 6.0],
      ['08_clara_swap_rule', T.t_clara_swap + 1.6],
      ['09_pov_clara_headfake', T.t_shock + 1.8],
    ],
    act2: [
      ['10_class_shock_eyes', T.t_shock + (T.t_montage - T.t_shock) * 0.52],
      ['11_gary_mermer_wave', T.t_shock + (T.t_montage - T.t_shock) * 0.82],
      ['12_montage_chalkboard', T.t_montage + 1.6],
      ['13_mermer_tf_1c_bubble', T.t_montage + 8.6],
      ['14_briggs_pencil_snap', T.t_briggs_cry + 0.55],
      ['15_briggs_tears_desk', T.t_briggs_cry + 3.6],
      ['16_pov_clue2_pink_dust', T.t_briggs_cry + 8.6],
      ['17_mermer_genius_dust', T.t_mermer_joke + 2.4],
      ['18_coasting_wide', T.t_coasting + 3.8],
    ],
    act3: [
      ['19_clock_spin_skip', T.t_timeskip + 2.0],
      ['20_desks_separate', T.t_timeskip + 6.2],
      ['21_clara_final_rules', T.t_final_rules + 3.2],
      ['22_pov_adult_blank_essay', T.t_blank_panic + 2.0],
      ['23_pov_empty_mermer_seat', T.t_blank_panic + (T.t_drop_start - T.t_blank_panic) * 0.42],
      ['24_briggs_calm_write', T.t_blank_panic + (T.t_drop_start - T.t_blank_panic) * 0.62],
      ['25_pov_clara_headshake', T.t_blank_panic + (T.t_drop_start - T.t_blank_panic) * 0.84],
      ['26_silence_drop_stare', T.t_drop_start + 0.32],
      ['27_pov_clara_back_board', T.t_twist + 2.0],
    ],
    act4: [
      ['28_pov_pink_scrub_2c', T.t_twist + 6.5],
      ['29_pov_pink_crumbs_4c', T.t_twist + 9.5],
      ['30_pov_mermer_freeze', T.t_mermer_whisper + 0.4],
      ['31_pov_duck_clara_look', T.t_mermer_whisper + (T.t_lesson - T.t_mermer_whisper) * 0.26],
      ['32_pov_mermer_scrub_fast', T.t_mermer_whisper + (T.t_lesson - T.t_mermer_whisper) * 0.78],
      ['33_lesson_cant_cheat', T.t_lesson + 7.5],
      ['34_pov_honest_write', T.t_outro + 2.2],
      ['35_sunrise_smile', dur - 2.0],
      ['36_sunrise_finale', dur - 0.55],
    ],
  });

  window.SCENE_READY = true;
}

init().catch((err) => {
  console.error(err);
  window.SCENE_ERROR = String(err && err.stack ? err.stack : err);
});
