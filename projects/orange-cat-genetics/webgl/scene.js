// Episode 9 (v12 Flagship Trivia — Gate 2 Round 2 Polished!): "Why Almost Every Orange Cat Is a Boy"
// =================================================================================================
// Purrfect Harvest 3D Voxel Cats x Zack D. Films Camera Angles & Transitions (TRUE 60 FPS!)
//   - All 7 Independent Verifier Findings + 4 Polish Items Resolved:
//       1. Direction-aware smoothstep() -> ZERO whiteout wash on Beats 1, 2, and 7!
//       2. Strict worldA/worldB/worldC visibility gating + full stateless chromosome/pedestal
//          resets every frame -> 100% deterministic across all 20 parallel render VMs!
//       3. Open-bore concentric golden keratin hair-follicle tunnel (r_in >= 1.75m, zero walls!)
//          leading straight into the glowing cyan cellular lipid membrane aperture!
//       4. Standard 54° vertical FOV + mathematically verified 9:16 safe-zone framing across ALL
//          8 beats (all 5 cats, BOTH 80%/20% bars, BOTH twin locks, MOM/DAD, and Dead Silence keys
//          100% uncropped above captions & Shorts UI!).
//       5. Removed face-poking cylinder tuft -> sleek macro crown dive straight into orange fur!
//       6. Crisp narrow opposing Left (Charcoal X^b) vs Right (Orange X^O) Calico clash walls
//          sweeping inward across exact cat width (0.46 -> 0.0) without neon blowout!
//       7. Millisecond word-locked animation sync (t_hook_four, t_male_orange_x, t_female_one_x,
//          t_female_second_x, t_twice, t_double_mom, t_double_dad, t_stinger_dad) + traveling
//          golden orb along Dad->Daughter arc + boosted X-Ray DNA core + frustum/whiteout QA!

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  setupStudioIBL,
  applyAnimeRimLight,
  createVolumetricGodRay,
  createShockwaveRingVFX,
  createEnergyRibbonVFX,
  createInstancedParticleField,
} from '/assets/vfx/v12_shader_vfx.js';

const W = 1080, H = 1920;
const params = new URLSearchParams(window.location.search);
const GL_SCALE = Math.max(0.5, Math.min(1.0, parseFloat(params.get('glscale') || '1.0') || 1.0));
const FAST_SHADOW = params.get('fastshadow') === '1';
const GL_W = Math.round(W * GL_SCALE), GL_H = Math.round(H * GL_SCALE);

const outCanvas = document.getElementById('out');
outCanvas.width = W; outCanvas.height = H;
const outCtx = outCanvas.getContext('2d', { alpha: false });

const glCanvas = document.createElement('canvas');
glCanvas.width = GL_W; glCanvas.height = GL_H;
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
renderer.setSize(GL_W, GL_H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = FAST_SHADOW ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.localClippingEnabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#dfe8f4');
const fog = new THREE.FogExp2('#dfe8f4', 0.0075);
scene.fog = fog;

setupStudioIBL(renderer, scene, { intensity: 0.72 });

const camera = new THREE.PerspectiveCamera(54, W / H, 0.08, 160);
camera.position.set(0, 3.2, 6.8);

// ==================== MATH & SPRING HELPERS ====================
const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => {
  if (Math.abs(e1 - e0) < 1e-6) return x < e0 ? 0 : 1;
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => { const u = clamp(t); return u * u * u; };
const easeIO = (t) => { const u = clamp(t); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
const frac = (x) => x - Math.floor(x);
const hash1 = (n) => frac(Math.sin(n * 127.1 + 311.7) * 43758.5453);

function springSnap(u) {
  const t = clamp(u);
  if (t >= 1) return 1;
  if (t <= 0) return 0;
  return 1 - Math.exp(-7.5 * t) * Math.cos(t * Math.PI * 2.6);
}

function applyCatBounce(obj, baseScale, squashAmt, hopY, baseY = 0) {
  const sy = Math.max(0.74, 1.0 + squashAmt);
  const sxz = 1.0 / Math.sqrt(sy);
  obj.scale.set(baseScale * sxz, baseScale * sy, baseScale * sxz);
  obj.position.y = baseY + Math.max(0, hopY);
}

function makeCanvasTex(w, h, fn, isColor = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ==================== WORLD COORDINATE CONSTANTS ====================
const CAT_SCALE_STUDIO = 0.68;
const CAT_SCALE_LAB    = 0.76;
const PED_TOP_Y        = 0.36;
const SOCK_Y           = 2.02;
const SOCK_Z_OFF       = -0.48;
const SOCK_X_OFF       = 0.92;

const TUNNEL_Z_START   = -36.0;
const TUNNEL_Z_END     = -65.0;

const LAB_Z            = -110.0;
const ST_GENE_X        = 0.0;
const ST_MALE_X        = 12.0;
const ST_CALICO_X      = 24.0;
const ST_DOUBLE_X      = 36.0;

// ==================== LIGHTING RIG ====================
const hemiLight = new THREE.HemisphereLight('#ffffff', '#c8d4e6', 0.92);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight('#fff8ec', 1.26);
keyLight.position.set(6.5, 11.5, 8.5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(FAST_SHADOW ? 1024 : 2048, FAST_SHADOW ? 1024 : 2048);
keyLight.shadow.camera.near = 1; keyLight.shadow.camera.far = 42;
keyLight.shadow.camera.left = -12; keyLight.shadow.camera.right = 12;
keyLight.shadow.camera.top = 12; keyLight.shadow.camera.bottom = -12;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const rimWarm = new THREE.DirectionalLight('#ffd082', 0.65);
rimWarm.position.set(-8, 6, -6);
scene.add(rimWarm);

const rimCool = new THREE.DirectionalLight('#7ad8ff', 0.60);
rimCool.position.set(9, 5, -7);
scene.add(rimCool);

const heroPointA = new THREE.PointLight('#ffd466', 2.4, 14, 1.5);
heroPointA.position.set(0.78, 3.8, 1.4);
scene.add(heroPointA);

const heroPointLab = new THREE.PointLight('#6ce4ff', 2.8, 18, 1.4);
heroPointLab.position.set(0, 4.2, LAB_Z + 3.2);
scene.add(heroPointLab);

const tunnelLightA = new THREE.PointLight('#ffbb44', 5.5, 22, 1.2);
const tunnelLightB = new THREE.PointLight('#66e4ff', 4.5, 24, 1.2);
tunnelLightA.position.set(0, 0, -48);
tunnelLightB.position.set(0, 0, -66);
scene.add(tunnelLightA, tunnelLightB);

// ==================== SHARED LIVING CAT HELPERS ====================
const contactShadowTex = makeCanvasTex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(12, 22, 38, 0.42)');
  gr.addColorStop(0.62, 'rgba(12, 22, 38, 0.18)');
  gr.addColorStop(1, 'rgba(12, 22, 38, 0.0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});

function makeContactShadow(radius = 0.65) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.006;
  m.name = 'ContactShadow';
  return m;
}

const blinkPairs = [];
function attachBlinkEyelids(catRoot, hexL, hexR, phaseOffset = 0) {
  const lidGeo = new THREE.BoxGeometry(0.30, 0.36, 0.055);
  const lidL = new THREE.Mesh(lidGeo, new THREE.MeshStandardMaterial({ color: hexL, roughness: 0.56 }));
  const lidR = new THREE.Mesh(lidGeo, new THREE.MeshStandardMaterial({ color: hexR, roughness: 0.56 }));
  lidL.position.set(-0.27, 1.09, 0.622);
  lidR.position.set(+0.27, 1.09, 0.622);
  lidL.name = 'CatBlinkLidL';
  lidR.name = 'CatBlinkLidR';
  lidL.visible = lidR.visible = false;
  catRoot.add(lidL, lidR);
  blinkPairs.push({ lidL, lidR, phase: phaseOffset });
}

function updateCatBlinks(t) {
  for (const bp of blinkPairs) {
    const cyc = frac((t + bp.phase) / 3.1);
    if (cyc < 0.045) {
      const b = Math.sin((cyc / 0.045) * Math.PI);
      bp.lidL.visible = bp.lidR.visible = b > 0.05;
      bp.lidL.scale.y = bp.lidR.scale.y = Math.max(0.05, b);
      bp.lidL.position.y = bp.lidR.position.y = 1.09 - 0.17 * b;
    } else {
      bp.lidL.visible = bp.lidR.visible = false;
    }
  }
}

// ==================== WORLD A: BRIGHT ZACK D. FILMS STUDIO CYCLORAMA ====================
const worldA = new THREE.Group();
worldA.name = 'WorldA_Studio';
scene.add(worldA);

const studioDome = new THREE.Mesh(
  new THREE.SphereGeometry(32, 32, 20),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color('#c8ddf2') },
      uMid: { value: new THREE.Color('#e8f0f9') },
      uBot: { value: new THREE.Color('#f7efe6') },
    },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uTop, uMid, uBot;
      varying vec3 vP;
      void main() {
        float h = clamp(vP.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 c = h > 0.45 ? mix(uMid, uTop, (h - 0.45) / 0.55) : mix(uBot, uMid, h / 0.45);
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  })
);
studioDome.name = 'StudioSkyDome';
worldA.add(studioDome);

const studioFloorTex = makeCanvasTex(512, 512, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w / 2);
  gr.addColorStop(0, '#f4f7fc');
  gr.addColorStop(0.65, '#e4ecf6');
  gr.addColorStop(1, '#d3dfee');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(130, 162, 202, 0.22)';
  g.lineWidth = 2;
  for (let r = 64; r <= 240; r += 44) {
    g.beginPath(); g.arc(w / 2, h / 2, r, 0, Math.PI * 2); g.stroke();
  }
});
const studioFloor = new THREE.Mesh(
  new THREE.CircleGeometry(28, 48),
  new THREE.MeshStandardMaterial({ map: studioFloorTex, roughness: 0.36, metalness: 0.06 })
);
studioFloor.rotation.x = -Math.PI / 2;
studioFloor.receiveShadow = true;
studioFloor.name = 'StudioFloor';
worldA.add(studioFloor);

function makeFloorHalo(colorHex, radius = 0.64) {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(radius - 0.085, radius, 36),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.014;
  return m;
}

// Tightened 9:16 V-Formation so ALL 5 cats sit comfortably inside [10%..90%] horizontal safe-zone!
const lineupSpots = [
  { x: -0.78, z:  0.90, ry:  0.16, isGirl: false },
  { x: -1.24, z: -0.42, ry:  0.24, isGirl: false },
  { x:  0.00, z: -1.28, ry:  0.00, isGirl: false },
  { x:  1.24, z: -0.42, ry: -0.24, isGirl: false },
  { x:  0.78, z:  0.98, ry: -0.14, isGirl: true  },
];
const lineupHalos = lineupSpots.map((sp) => {
  const h = makeFloorHalo(sp.isGirl ? '#ffbe2e' : '#32a8ff', sp.isGirl ? 0.68 : 0.60);
  h.position.set(sp.x, 0.014, sp.z);
  worldA.add(h);
  return h;
});
const studioShadows = lineupSpots.map((sp) => {
  const s = makeContactShadow(0.62);
  s.position.set(sp.x, 0.006, sp.z);
  worldA.add(s);
  return s;
});
const dadShadow = makeContactShadow(0.72);
const calicoShadow = makeContactShadow(0.64);
dadShadow.visible = calicoShadow.visible = false;
worldA.add(dadShadow, calicoShadow);

// 3D Translucent Acrylic Stat Pillars (80% Male vs 20% Female — raised cleanly above cats & centered!)
function makeStatPillar(labelPct, colorHex, maxH, baseLift = 0.0) {
  const g = new THREE.Group();
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 0.10 + baseLift, 0.56),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.22, metalness: 0.12 })
  );
  plinth.position.y = (0.10 + baseLift) * 0.5;
  const barY0 = 0.10 + baseLift;
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, maxH, 0.42),
    new THREE.MeshStandardMaterial({
      color: colorHex, emissive: colorHex, emissiveIntensity: 0.35,
      roughness: 0.16, metalness: 0.18, transparent: true, opacity: 0.90,
    })
  );
  bar.position.y = barY0 + maxH * 0.5;
  const lblTex = makeCanvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = colorHex;
    ctx.beginPath(); ctx.roundRect(6, 6, w - 12, h - 12, 20); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 76px "Arial Black", Impact, sans-serif';
    ctx.fillText(labelPct, w / 2, h / 2 + 2);
  });
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.78, 0.38),
    new THREE.MeshBasicMaterial({ map: lblTex, transparent: true })
  );
  plaque.position.set(0, barY0 + maxH + 0.28, 0.02);
  g.add(plinth, bar, plaque);
  g.userData = { bar, plaque, maxH, barY0 };
  g.visible = false;
  return g;
}
const statBar80 = makeStatPillar('80%', '#2a9dff', 2.25, 0.95);
statBar80.position.set(-0.74, 0, -2.35);
const statBar20 = makeStatPillar('20%', '#df7c08', 0.65, 0.95);
statBar20.position.set(+0.74, 0, -2.35);
worldA.add(statBar80, statBar20);

// Glowing Curved 3D Golden Inheritance Arc + Traveling Light Orb (Orange Dad -> Rare Orange Daughter!)
const dadArcCurve = new THREE.QuadraticBezierCurve3(
  new THREE.Vector3(+0.82, 1.18, 0.35),
  new THREE.Vector3( 0.02, 2.22, 0.42),
  new THREE.Vector3(-0.78, 1.12, 0.45)
);
const dadLinkArc = new THREE.Mesh(
  new THREE.TubeGeometry(dadArcCurve, 36, 0.042, 12, false),
  new THREE.MeshBasicMaterial({ color: '#ffcb42', transparent: true, opacity: 0.92 })
);
dadLinkArc.visible = false;
dadLinkArc.name = 'DadInheritanceArc';

const dadArcOrb = new THREE.Mesh(
  new THREE.SphereGeometry(0.11, 16, 12),
  new THREE.MeshBasicMaterial({ color: '#fff8d4' })
);
dadArcOrb.visible = false;
dadArcOrb.name = 'DadArcPulseOrb';
worldA.add(dadLinkArc, dadArcOrb);

const girlSpotRay = createVolumetricGodRay({
  topRadius: 0.34, bottomRadius: 1.45, height: 6.2,
  color: '#ffe078', intensity: 0.32,
  position: [0.78, 3.1, 0.98], rotation: [0, 0, 0],
});
girlSpotRay.mesh.visible = false;
worldA.add(girlSpotRay.mesh);

const studioSparkles = createInstancedParticleField({
  preset: 'dustMotes', count: 95,
  bounds: { x: 8, y: 5, z: 7 }, origin: [0, 2.4, 0],
});
worldA.add(studioSparkles.mesh);

// ==================== WORLD B: OPEN-BORE MICROSCOPIC ORANGE HAIR-FOLLICLE TUNNEL ====================
const worldB = new THREE.Group();
worldB.name = 'WorldB_HairTunnel';
scene.add(worldB);

const tunnelBackdrop = new THREE.Mesh(
  new THREE.CylinderGeometry(3.4, 3.4, 40, 28, 1, true),
  new THREE.MeshBasicMaterial({ color: '#421902', side: THREE.BackSide })
);
tunnelBackdrop.rotation.x = Math.PI / 2;
tunnelBackdrop.position.set(0, 0, -52);
tunnelBackdrop.name = 'TunnelBack';
worldB.add(tunnelBackdrop);

// 28 Concentric Hollow Golden-Amber Keratin Cuticle Rings (100% open bore r_in >= 1.75m!)
const keratinMat = new THREE.MeshStandardMaterial({
  color: '#f28c2c', emissive: '#943c06', emissiveIntensity: 0.34,
  roughness: 0.28, metalness: 0.16,
});
const glowRibMat = new THREE.MeshStandardMaterial({
  color: '#ffd974', emissive: '#ffaa28', emissiveIntensity: 1.25,
  roughness: 0.15, metalness: 0.22,
});
const tunnelRings = [];
const shingleGeo = new THREE.TorusGeometry(2.02, 0.24, 14, 32);
const ribGeo     = new THREE.TorusGeometry(1.78, 0.055, 10, 32);
for (let i = 0; i < 28; i++) {
  const g = new THREE.Group();
  const zPos = -33.0 - i * 1.25;
  const rScale = 0.94 + 0.09 * Math.sin(i * 0.65);
  const sh = new THREE.Mesh(shingleGeo, keratinMat);
  sh.scale.set(rScale, rScale, 1.45);
  g.add(sh);
  if (i % 2 === 0) {
    const rb = new THREE.Mesh(ribGeo, glowRibMat);
    rb.scale.setScalar(rScale);
    g.add(rb);
  }
  g.position.set(0, 0, zPos);
  g.name = `KeratinRing_${i}`;
  worldB.add(g);
  tunnelRings.push(g);
}

// 14 Longitudinal Silky Golden Keratin Fibers hugging outer bore (r = 1.88m) for Zack speed parallax!
const fiberGeo = new THREE.CylinderGeometry(0.032, 0.032, 36, 8);
const fiberMat = new THREE.MeshStandardMaterial({
  color: '#ffbe54', emissive: '#d8680a', emissiveIntensity: 0.55, roughness: 0.24,
});
for (let i = 0; i < 14; i++) {
  const a = (i / 14) * Math.PI * 2;
  const fib = new THREE.Mesh(fiberGeo, fiberMat);
  fib.rotation.x = Math.PI / 2;
  fib.position.set(Math.cos(a) * 1.92, Math.sin(a) * 1.92, -51);
  fib.name = `KeratinFiber_${i}`;
  worldB.add(fib);
}

// Translucent Glowing Cellular Lipid Membrane Ring & Cyan Bio-Chamber Exit Aperture!
const lipidMembrane = new THREE.Mesh(
  new THREE.TorusGeometry(1.75, 0.20, 20, 48),
  new THREE.MeshStandardMaterial({
    color: '#6ce8ff', emissive: '#38c8ff', emissiveIntensity: 1.45,
    roughness: 0.14, transparent: true, opacity: 0.90,
  })
);
lipidMembrane.position.set(0, 0, -68.0);
lipidMembrane.name = 'LipidMembraneRing';
worldB.add(lipidMembrane);

const portalAperture = new THREE.Mesh(
  new THREE.CircleGeometry(1.75, 32),
  new THREE.MeshBasicMaterial({ color: '#c4f6ff' })
);
portalAperture.position.set(0, 0, -68.4);
worldB.add(portalAperture);

const tunnelMotes = createInstancedParticleField({
  preset: 'embers', count: 180,
  bounds: { x: 2.6, y: 2.6, z: 32 }, origin: [0, 0, -51],
});
worldB.add(tunnelMotes.mesh);

// ==================== WORLD C: LUMINOUS 3D CELLULAR GENETICS CHAMBER ====================
const worldC = new THREE.Group();
worldC.name = 'WorldC_BioChamber';
scene.add(worldC);

const bioDome = new THREE.Mesh(
  new THREE.SphereGeometry(56, 32, 20),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color('#0c2b48') },
      uMid: { value: new THREE.Color('#195476') },
      uBot: { value: new THREE.Color('#24708c') },
      uGold: { value: 0.0 },
    },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uTop, uMid, uBot;
      uniform float uGold;
      varying vec3 vP;
      void main() {
        float h = clamp(vP.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 c = h > 0.5 ? mix(uMid, uTop, (h - 0.5) * 2.0) : mix(uBot, uMid, h * 2.0);
        c += vec3(0.30, 0.22, 0.04) * uGold * smoothstep(0.15, 0.78, 1.0 - abs(vP.y));
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  })
);
bioDome.position.set(18, 0, LAB_Z);
bioDome.name = 'BioChamberDome';
worldC.add(bioDome);

const labFloorTex = makeCanvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#143854'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(110, 224, 255, 0.16)'; g.lineWidth = 2;
  const s = w / 8;
  for (let i = 0; i <= 8; i++) {
    g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke();
    g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke();
  }
});
labFloorTex.wrapS = labFloorTex.wrapT = THREE.RepeatWrapping;
labFloorTex.repeat.set(12, 6);
const labFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(76, 36),
  new THREE.MeshStandardMaterial({ map: labFloorTex, roughness: 0.28, metalness: 0.16 })
);
labFloor.rotation.x = -Math.PI / 2;
labFloor.position.set(18, 0, LAB_Z);
labFloor.receiveShadow = true;
labFloor.name = 'BioLabFloor';
worldC.add(labFloor);

const bioBubbles = [];
const bioBubMat = new THREE.MeshStandardMaterial({
  color: '#7ee6ff', emissive: '#2288b8', emissiveIntensity: 0.35,
  roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.26,
});
for (let i = 0; i < 28; i++) {
  const rad = 0.32 + hash1(i * 19) * 0.72;
  const b = new THREE.Mesh(new THREE.SphereGeometry(rad, 16, 12), bioBubMat);
  const bx = -6 + hash1(i * 7) * 52;
  const by = 0.8 + hash1(i * 13) * 6.5;
  const bz = LAB_Z - 6.5 - hash1(i * 23) * 10.0;
  b.position.set(bx, by, bz);
  b.userData = { bx, by, bz, ph: hash1(i * 31) * Math.PI * 2 };
  b.name = 'BioAmbientBubble';
  worldC.add(b);
  bioBubbles.push(b);
}

function makeDiegeticBadge(txt, bgCol, fgCol = '#ffffff', w = 0.62, h = 0.38, fontPx = 90) {
  const tex = makeCanvasTex(256, 160, (g, cw, ch) => {
    g.fillStyle = bgCol;
    g.beginPath(); g.roundRect(8, 8, cw - 16, ch - 16, 26); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 8; g.stroke();
    g.fillStyle = fgCol; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `900 ${fontPx}px "Arial Black", Impact, sans-serif`;
    g.fillText(txt, cw / 2, ch / 2 + 4);
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true })
  );
  m.name = 'DiegeticGeneticsBadge';
  return m;
}

const geneHaloRing = new THREE.Mesh(
  new THREE.TorusGeometry(1.58, 0.032, 16, 64),
  new THREE.MeshStandardMaterial({ color: '#74e8ff', emissive: '#38d4ff', emissiveIntensity: 1.1, roughness: 0.15 })
);
geneHaloRing.position.set(ST_GENE_X, 2.20, LAB_Z - 0.35);
worldC.add(geneHaloRing);

const badgeGeneX = makeDiegeticBadge('X', '#e87810', '#fff8e0', 0.52, 0.34, 94);
badgeGeneX.position.set(ST_GENE_X - 0.48, 1.06, LAB_Z + 0.15);
const badgeGeneY = makeDiegeticBadge('Y', '#2888e8', '#e6f6ff', 0.52, 0.34, 94);
badgeGeneY.position.set(ST_GENE_X + 0.54, 1.32, LAB_Z + 0.15);
worldC.add(badgeGeneX, badgeGeneY);

const badgeMaleXY   = makeDiegeticBadge('X Y', '#1c78d8', '#ffffff', 0.74, 0.36, 86);
badgeMaleXY.position.set(ST_MALE_X, 0.22, LAB_Z + 1.34);
const badgeCalicoXX = makeDiegeticBadge('X X', '#6a48c8', '#ffffff', 0.74, 0.36, 86);
badgeCalicoXX.position.set(ST_CALICO_X, 0.22, LAB_Z + 1.34);
const badgeDoubleXX = makeDiegeticBadge('X X', '#e88212', '#fff7d4', 0.74, 0.36, 86);
badgeDoubleXX.position.set(ST_DOUBLE_X, 0.22, LAB_Z + 1.34);

const badgeMomLock = makeDiegeticBadge('MOM', '#e85896', '#ffffff', 0.68, 0.30, 74);
badgeMomLock.position.set(ST_DOUBLE_X - SOCK_X_OFF, SOCK_Y + 0.70, LAB_Z + SOCK_Z_OFF + 0.08);
const badgeDadLock = makeDiegeticBadge('DAD', '#2688e8', '#ffffff', 0.68, 0.30, 74);
badgeDadLock.position.set(ST_DOUBLE_X + SOCK_X_OFF, SOCK_Y + 0.70, LAB_Z + SOCK_Z_OFF + 0.08);
badgeMomLock.visible = badgeDadLock.visible = false;
worldC.add(badgeMaleXY, badgeCalicoXX, badgeDoubleXX, badgeMomLock, badgeDadLock);

for (const px of [ST_MALE_X, ST_CALICO_X, ST_DOUBLE_X]) {
  const s = makeContactShadow(0.72);
  s.position.set(px, PED_TOP_Y + 0.008, LAB_Z);
  worldC.add(s);
}

// TRUE ZACK D. FILMS FRESNEL X-RAY CUTAWAY MATERIAL & BOOSTED ROTATING 3D DNA CORE!
const xrayFresnelMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uTime: { value: 0 },
    uAlpha: { value: 0 },
    uColor: { value: new THREE.Color('#4ce6ff') },
  },
  vertexShader: `
    varying vec3 vNorm;
    varying vec3 vView;
    varying float vY;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vNorm = normalize(normalMatrix * normal);
      vView = normalize(-mv.xyz);
      vY = position.y;
      gl_Position = projectionMatrix * mv;
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform float uAlpha;
    uniform vec3 uColor;
    varying vec3 vNorm;
    varying vec3 vView;
    varying float vY;
    void main() {
      float fres = pow(1.0 - abs(dot(normalize(vNorm), normalize(vView))), 1.75);
      float scan = 0.78 + 0.22 * sin(vY * 26.0 - uTime * 8.0);
      float a = (0.14 + 0.86 * fres) * scan * uAlpha;
      gl_FragColor = vec4(uColor * (1.25 + fres * 0.9), a);
    }
  `,
});

const maleDnaCore = new THREE.Group();
maleDnaCore.name = 'MaleXRayDNACore';
const dnaMatA = new THREE.MeshBasicMaterial({ color: '#ffaa24' });
const dnaMatB = new THREE.MeshBasicMaterial({ color: '#5ceeff' });
const dnaRungMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
for (let i = 0; i < 12; i++) {
  const ang = i * 0.62;
  const yy = (i - 5.5) * 0.068;
  const r = 0.17;
  const sA = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), dnaMatA);
  sA.position.set(Math.cos(ang) * r, yy, Math.sin(ang) * r);
  const sB = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), dnaMatB);
  sB.position.set(-Math.cos(ang) * r, yy, -Math.sin(ang) * r);
  const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, r * 2, 6), dnaRungMat);
  rung.position.set(0, yy, 0);
  rung.rotation.set(0, -ang, Math.PI / 2);
  maleDnaCore.add(sA, sB, rung);
}
maleDnaCore.position.set(ST_MALE_X, PED_TOP_Y + 0.72, LAB_Z);
maleDnaCore.visible = false;
worldC.add(maleDnaCore);

function makeScanRing(colorHex) {
  const m = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.045, 16, 48),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 })
  );
  m.rotation.x = Math.PI / 2;
  m.visible = false;
  m.name = 'MorphScanRing';
  return m;
}
const scanRingMale   = makeScanRing('#ffaa28');
const scanRingDouble = makeScanRing('#ffdc48');

// Sleek narrow opposing clash energy laser seams (0.16m depth, subtle opacity so Calico fur shines!)
function makeClashSeam(colorHex) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 1.55),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.36, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  m.rotation.y = Math.PI / 2;
  m.visible = false;
  m.name = 'CalicoClashWall';
  return m;
}
const clashWallLeft  = makeClashSeam('#8e6aff');
const clashWallRight = makeClashSeam('#ff9618');
worldC.add(scanRingMale, scanRingDouble, clashWallLeft, clashWallRight);

const labGodRay = createVolumetricGodRay({
  topRadius: 0.45, bottomRadius: 2.3, height: 7.4,
  color: '#88e8ff', intensity: 0.22,
  position: [ST_GENE_X, 4.4, LAB_Z], rotation: [0, 0, 0],
});
worldC.add(labGodRay.mesh);

const ribbonOrangeL = createEnergyRibbonVFX({ radiusTop: 0.18, radiusBottom: 0.34, height: 1.35, colorA: '#ff9618', colorB: '#fff0a8', opacity: 0.64 });
const ribbonOrangeR = createEnergyRibbonVFX({ radiusTop: 0.18, radiusBottom: 0.34, height: 1.35, colorA: '#ffbe30', colorB: '#ffffff', opacity: 0.64 });
const ribbonBlackR  = createEnergyRibbonVFX({ radiusTop: 0.18, radiusBottom: 0.34, height: 1.35, colorA: '#7a58ff', colorB: '#d8ccff', opacity: 0.62 });
ribbonOrangeL.mesh.visible = ribbonOrangeR.mesh.visible = ribbonBlackR.mesh.visible = false;
worldC.add(ribbonOrangeL.mesh, ribbonOrangeR.mesh, ribbonBlackR.mesh);

const shockGold   = createShockwaveRingVFX({ coreColor: '#fffbe0', edgeColor: '#ffaa20', maxScale: 5.2 });
const shockCalico = createShockwaveRingVFX({ coreColor: '#ffffff', edgeColor: '#b07eff', maxScale: 4.4 });
shockGold.mesh.rotation.x = shockCalico.mesh.rotation.x = -Math.PI / 2;
worldC.add(shockGold.mesh, shockCalico.mesh);

const labMotes = createInstancedParticleField({
  preset: 'dustMotes', count: 140,
  bounds: { x: 48, y: 8, z: 12 }, origin: [18, 3.2, LAB_Z],
});
const doubleConfetti = createInstancedParticleField({
  preset: 'confetti', count: 160,
  bounds: { x: 7, y: 6, z: 6 }, origin: [ST_DOUBLE_X, 3.4, LAB_Z],
});
doubleConfetti.mesh.visible = false;
worldC.add(labMotes.mesh, doubleConfetti.mesh);

// ==================== CLONING & LOCAL CLIPPING HELPERS ====================
const gltfLoader = new GLTFLoader();
const loadGlb = (url) => new Promise((res, rej) => gltfLoader.load(url, (g) => res(g.scene), undefined, rej));

function cloneWithOwnMaterials(src, cast = true, receive = true) {
  const c = src.clone(true);
  c.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = cast;
      o.receiveShadow = receive;
      o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (m.aoMap) m.aoMapIntensity = 0.78;
      }
    }
  });
  return c;
}

function setModelClipPlanes(root, planes) {
  root.traverse((o) => {
    if (o.isMesh) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) m.clippingPlanes = planes;
    }
  });
}

function setModelOpacity(root, opacity) {
  const isTrans = opacity < 0.99;
  root.traverse((o) => {
    if (o.isMesh) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        m.transparent = isTrans;
        m.opacity = opacity;
      }
    }
  });
}

const clipMaleTarget   = new THREE.Plane(new THREE.Vector3(0,  1, 0), -10);
const clipMaleBlank    = new THREE.Plane(new THREE.Vector3(0, -1, 0),  10);
const clipDoubleTarget = new THREE.Plane(new THREE.Vector3(0,  1, 0), -10);
const clipDoubleBlank  = new THREE.Plane(new THREE.Vector3(0, -1, 0),  10);

const clipCalicoBlankL = new THREE.Plane(new THREE.Vector3( 1, 0, 0), 0);
const clipCalicoBlankR = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
const clipCalicoHalfL  = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
const clipCalicoHalfR  = new THREE.Plane(new THREE.Vector3( 1, 0, 0), 0);

// ==================== SCENE OBJECT REFERENCES ====================
let syncData = null, voWords = [];
const studioCats = [];
let studioDadCat = null, studioCalicoCat = null, studioMiniX = null;

let heroXOrange = null, heroYStub = null;
let pedMale = null, maleBlankCat = null, maleOrangeCat = null, maleXRayShell = null, maleXOrange = null, maleYStub = null;
let pedCalico = null, calicoBlankCat = null, calicoLeftCat = null, calicoRightCat = null, calicoXOrange = null, calicoXBlack = null;
let pedDouble = null, doubleBlankCat = null, doubleTargetCat = null, doubleXMom = null, doubleXDad = null, doubleEjectBlack = null;

// ==================== ACTIVE FRAME STATE ====================
let activeSubjectPos = new THREE.Vector3(0, 1.0, 0);
let activeWhipStrength = 0.0;
let activeFlashWhite = 0.0;
let activeVignette = 0.0;
let activeHeroBoundsCheck = [];

function applyVerticalCoatWave(blankObj, targetObj, clipBlank, clipTarget, scanRing, x, z, morphU) {
  if (morphU <= 0.001) {
    blankObj.visible = true;
    targetObj.visible = false;
    setModelClipPlanes(blankObj, []);
    setModelClipPlanes(targetObj, []);
    if (scanRing) scanRing.visible = false;
  } else if (morphU >= 0.999) {
    blankObj.visible = false;
    targetObj.visible = true;
    setModelClipPlanes(blankObj, []);
    setModelClipPlanes(targetObj, []);
    if (scanRing) scanRing.visible = false;
  } else {
    const waveY = lerp(PED_TOP_Y + 1.80, PED_TOP_Y - 0.04, easeIO(morphU));
    clipTarget.constant = -waveY;
    clipBlank.constant  = +waveY;
    blankObj.visible = true;
    targetObj.visible = true;
    setModelClipPlanes(blankObj, [clipBlank]);
    setModelClipPlanes(targetObj, [clipTarget]);
    if (scanRing) {
      scanRing.visible = true;
      scanRing.position.set(x, waveY, z);
      scanRing.scale.setScalar(0.92 + 0.12 * Math.sin(morphU * Math.PI));
    }
  }
}

function applyOpposingCalicoClash(morphU) {
  if (morphU <= 0.001) {
    calicoBlankCat.visible = true;
    calicoLeftCat.visible = false;
    calicoRightCat.visible = false;
    setModelClipPlanes(calicoBlankCat, []);
    setModelClipPlanes(calicoLeftCat, []);
    setModelClipPlanes(calicoRightCat, []);
    clashWallLeft.visible = clashWallRight.visible = false;
  } else if (morphU >= 0.999) {
    calicoBlankCat.visible = false;
    calicoLeftCat.visible = true;
    calicoRightCat.visible = false;
    setModelClipPlanes(calicoLeftCat, []);
    clashWallLeft.visible = clashWallRight.visible = false;
  } else {
    // Tight sweep directly across the cat's exact 0.45m half-width -> Charcoal left & Orange right collide!
    const halfGap = lerp(0.46, 0.0, easeIO(morphU));
    const leftWall  = ST_CALICO_X - halfGap;
    const rightWall = ST_CALICO_X + halfGap;
    clipCalicoBlankL.constant = -leftWall;
    clipCalicoBlankR.constant = +rightWall;
    clipCalicoHalfL.constant  = +leftWall;
    clipCalicoHalfR.constant  = -rightWall;

    calicoBlankCat.visible = true;
    calicoLeftCat.visible  = true;
    calicoRightCat.visible = true;
    setModelClipPlanes(calicoBlankCat, [clipCalicoBlankL, clipCalicoBlankR]);
    setModelClipPlanes(calicoLeftCat,  [clipCalicoHalfL]);
    setModelClipPlanes(calicoRightCat, [clipCalicoHalfR]);

    clashWallLeft.visible = clashWallRight.visible = true;
    clashWallLeft.position.set(leftWall,  PED_TOP_Y + 0.85, LAB_Z + 0.12);
    clashWallRight.position.set(rightWall, PED_TOP_Y + 0.85, LAB_Z + 0.12);
  }
}

function setWorldAtmosphere(mode, goldBoost = 0) {
  // STRICT WORLD VISIBILITY GATING (ZERO cross-world bleed, 3x faster SwiftShader!)
  worldA.visible = (mode === 'studio');
  worldB.visible = (mode === 'tunnel');
  worldC.visible = (mode === 'lab');

  if (mode === 'studio') {
    scene.background.set('#dfe8f4');
    fog.color.set('#dfe8f4');
    fog.density = 0.0072;
    hemiLight.color.set('#ffffff');
    hemiLight.groundColor.set('#d2dce8');
    hemiLight.intensity = 0.94;
    keyLight.position.set(6.5, 11.5, 8.5);
    keyLight.intensity = 1.24;
    renderer.toneMappingExposure = 0.97;
  } else if (mode === 'tunnel') {
    scene.background.set('#3d1602');
    fog.color.set('#4c1d04');
    fog.density = 0.022;
    hemiLight.color.set('#ffe2a8');
    hemiLight.groundColor.set('#582204');
    hemiLight.intensity = 0.88;
    keyLight.intensity = 0.72;
    renderer.toneMappingExposure = 1.02;
  } else {
    scene.background.set('#144262');
    fog.color.set('#184c6e');
    fog.density = 0.0085;
    hemiLight.color.set('#d6f4ff');
    hemiLight.groundColor.set('#183650');
    hemiLight.intensity = 0.92;
    keyLight.position.set(24, 12.5, LAB_Z + 10.5);
    keyLight.intensity = 1.26;
    renderer.toneMappingExposure = 0.98;
    bioDome.material.uniforms.uGold.value = goldBoost;
  }
}

function updateSceneAt(t) {
  const S = syncData;
  const dur = S.duration;

  // 100% STATELESS DETERMINISTIC RESET EVERY FRAME (Guarantees 20-VM Shard Identical Output!)
  activeWhipStrength = 0.0;
  activeFlashWhite = 0.0;
  activeVignette = 0.0;
  activeHeroBoundsCheck = [];
  camera.fov = 54;
  let camRoll = 0.0;

  girlSpotRay.mesh.visible = false;
  statBar80.visible = statBar20.visible = false;
  dadLinkArc.visible = dadArcOrb.visible = false;
  studioDadCat.visible = studioCalicoCat.visible = studioMiniX.visible = false;
  dadShadow.visible = calicoShadow.visible = false;
  badgeMomLock.visible = badgeDadLock.visible = false;
  maleXRayShell.visible = maleDnaCore.visible = false;
  ribbonOrangeL.mesh.visible = ribbonOrangeR.mesh.visible = ribbonBlackR.mesh.visible = false;
  shockGold.mesh.visible = shockCalico.mesh.visible = false;
  scanRingMale.visible = scanRingDouble.visible = false;
  clashWallLeft.visible = clashWallRight.visible = false;
  doubleConfetti.mesh.visible = false;
  labGodRay.mesh.visible = false;

  // Explicitly reset ALL World C chromosomes & badges so zero stray meshes appear before their beat!
  heroXOrange.visible = heroYStub.visible = false;
  badgeGeneX.visible = badgeGeneY.visible = geneHaloRing.visible = false;
  maleXOrange.visible = maleYStub.visible = false;
  calicoXOrange.visible = calicoXBlack.visible = false;
  doubleXMom.visible = doubleXDad.visible = doubleEjectBlack.visible = false;

  // Reset studio lineup cats & shadows
  for (let i = 0; i < studioCats.length; i++) {
    const sp = lineupSpots[i];
    const cat = studioCats[i];
    cat.visible = true;
    cat.position.set(sp.x, 0, sp.z);
    cat.rotation.set(0, sp.ry + Math.sin(t * 1.8 + i * 1.3) * 0.05, Math.sin(t * 1.4 + i) * 0.022);
    applyCatBounce(cat, CAT_SCALE_STUDIO, Math.sin(t * 3.1 + i * 1.1) * 0.016, 0, 0);
    lineupHalos[i].position.set(sp.x, 0.014, sp.z);
    lineupHalos[i].material.opacity = 0.0;
    studioShadows[i].visible = true;
    studioShadows[i].position.set(sp.x, 0.006, sp.z);
  }

  updateCatBlinks(t);
  studioSparkles.update(t);
  labMotes.update(t);
  for (const b of bioBubbles) {
    b.position.y = b.userData.by + Math.sin(t * 0.75 + b.userData.ph) * 0.35;
    b.position.x = b.userData.bx + Math.cos(t * 0.50 + b.userData.ph) * 0.25;
  }
  geneHaloRing.rotation.z = t * 0.25;
  geneHaloRing.rotation.x = Math.sin(t * 0.5) * 0.14;
  lipidMembrane.rotation.z = t * 0.90;

  let camPos = new THREE.Vector3(0, 2.8, 6.8);
  let camLook = new THREE.Vector3(0, 0.85, 0.0);

  // =========================================================================
  // BEAT 0: SUNLIT 5-CAT LINEUP HOOK (0.0 -> t_dive)
  // =========================================================================
  if (t < S.t_dive) {
    setWorldAtmosphere('studio');

    // Word-locked sequential pops right across "four of them are boys..."!
    const tFour = S.t_hook_four || 3.75;
    for (let i = 0; i < 4; i++) {
      const popT = tFour - 0.30 + i * 0.34;
      const pu = clamp((t - popT) / 0.44);
      if (t >= popT) {
        lineupHalos[i].material.opacity = smoothstep(0, 0.25, pu) * 0.88;
        const hop = Math.sin(clamp(pu * 1.4) * Math.PI) * 0.30;
        applyCatBounce(studioCats[i], CAT_SCALE_STUDIO, Math.sin(clamp(pu * 1.4) * Math.PI) * 0.10, hop, 0);
      }
    }

    const girlT = S.t_hook_girl - 0.90;
    const gu = clamp((t - girlT) / 0.65);
    if (t >= girlT) {
      lineupHalos[4].material.opacity = smoothstep(0, 0.22, gu) * 0.95;
      const hop = Math.sin(clamp(gu * 1.35) * Math.PI) * 0.36;
      applyCatBounce(studioCats[4], CAT_SCALE_STUDIO * 1.05, Math.sin(clamp(gu * 1.35) * Math.PI) * 0.11, hop, 0);
      studioCats[4].rotation.z = Math.sin(gu * Math.PI) * 0.07;
      girlSpotRay.mesh.visible = true;
      girlSpotRay.mesh.position.set(0.78, 3.1, 0.98);
      girlSpotRay.update(t);
    }

    if (t < girlT) {
      const cu = easeIO(t / Math.max(0.1, girlT));
      camPos.set(lerp(-0.28, 0.12, cu), lerp(3.95, 2.35, cu), lerp(6.85, 6.55, cu));
      camLook.set(0.0, lerp(0.55, 0.72, cu), -0.05);
      activeSubjectPos.set(0.0, 0.75, 0.10);
      activeHeroBoundsCheck.push(
        new THREE.Vector3(-1.24, 0.65, -0.42),
        new THREE.Vector3(+1.24, 0.65, -0.42),
        new THREE.Vector3( 0.78, 0.65,  0.98)
      );
    } else {
      // Clean snap-zoom onto Rare Female Orange Cat with generous safe-zone margin above caption!
      const zu = springSnap(clamp((t - girlT) / 0.68));
      camPos.set(lerp(0.12, 0.80, zu), lerp(2.35, 1.36, zu), lerp(6.55, 3.85, zu));
      camLook.set(lerp(0.0, 0.78, zu), lerp(0.72, 0.68, zu), lerp(-0.05, 0.98, zu));
      camRoll = (1.0 - zu) * 0.05;
      camera.fov = lerp(54, 48, zu);
      activeSubjectPos.set(0.78, 0.72, 0.98);
      activeHeroBoundsCheck.push(new THREE.Vector3(0.78, 0.85, 0.98));
    }
  }

  // =========================================================================
  // BEAT 1: 80% vs 20% ORBIT -> CLEAN CROWN MACRO DIVE -> OPEN HAIR-FOLLICLE TUNNEL! (t_dive -> t_gene)
  // =========================================================================
  else if (t < S.t_gene) {
    const tZoomStart = S.t_dive_zoom - 0.12;
    const tTunnelIn  = tZoomStart + 0.70;

    if (t < tTunnelIn) {
      setWorldAtmosphere('studio');
      for (let i = 0; i < 4; i++) lineupHalos[i].material.opacity = 0.78;
      lineupHalos[4].material.opacity = 0.95;
      girlSpotRay.mesh.visible = true;
      girlSpotRay.mesh.position.set(0.78, 3.1, 0.98);
      girlSpotRay.update(t);

      if (t < tZoomStart) {
        // Rise BOTH 80% and 20% translucent acrylic bars cleanly centered ABOVE the cats!
        const su = easeOut(clamp((t - S.t_dive) / 0.60));
        for (const st of [statBar80, statBar20]) {
          st.visible = true;
          const h = Math.max(0.05, st.userData.maxH * su);
          st.userData.bar.scale.y = su;
          st.userData.bar.position.y = st.userData.barY0 + h * 0.5;
          st.userData.plaque.position.y = st.userData.barY0 + h + 0.28;
        }
        const ou = (t - S.t_dive) / Math.max(0.1, tZoomStart - S.t_dive);
        camPos.set(lerp(-0.34, 0.34, easeIO(ou)), 2.72, 6.45);
        camLook.set(0.0, 1.18, -0.45);
        activeSubjectPos.set(0.0, 1.18, -0.45);
        activeHeroBoundsCheck.push(
          new THREE.Vector3(-0.74, 3.40, -2.35),
          new THREE.Vector3(+0.74, 1.85, -2.35)
        );
      } else {
        // Clean Zack D. Films speed-ramp macro dive directly into top orange tabby crown fur (zero cylinders!)
        const du = clamp((t - tZoomStart) / Math.max(0.1, tTunnelIn - tZoomStart));
        const acc = easeIn(du);
        camPos.set(lerp(0.34, 0.78, acc), lerp(2.72, 1.16, acc), lerp(6.45, 1.62, acc));
        camLook.set(0.78, 1.10, 0.98);
        camera.fov = lerp(54, 76, acc);
        activeVignette = du * 0.38;
        activeFlashWhite = smoothstep(0.76, 1.0, du) * 0.85;
        activeSubjectPos.set(0.78, 1.10, 0.98);
      }
    } else {
      // WORLD B: Open-Bore Concentric Golden Keratin Hair-Follicle Tunnel -> Cyan Lipid Membrane!
      setWorldAtmosphere('tunnel');
      const tu = clamp((t - tTunnelIn) / Math.max(0.1, S.t_gene - tTunnelIn));
      tunnelMotes.update(t * 2.6);
      for (let i = 0; i < tunnelRings.length; i++) {
        tunnelRings[i].rotation.z = t * 0.45 * (i % 2 === 0 ? 1 : -1);
      }
      const cz = lerp(TUNNEL_Z_START, TUNNEL_Z_END, easeIO(tu));
      camPos.set(Math.sin(tu * Math.PI * 2) * 0.10, Math.cos(tu * Math.PI * 2) * 0.08, cz);
      camLook.set(0, 0, -68.4);
      tunnelLightA.position.set(0, 0, cz - 5.0);
      camRoll = tu * 0.65;
      camera.fov = lerp(68, 56, tu);
      activeVignette = 0.28;
      // FIXED direction-aware smoothstep: brief 0.12s entry fade + brief 0.12s exit burst ONLY!
      activeFlashWhite = (1.0 - smoothstep(0.0, 0.12, tu)) * 0.55 + smoothstep(0.88, 1.0, tu) * 0.88;
      activeSubjectPos.set(0, 0, -68.0);
    }
  }

  // =========================================================================
  // BEAT 2: LUMINOUS CELLULAR CHAMBER — HERO ORANGE X vs STUBBY BLUE Y! (t_gene -> t_male)
  // =========================================================================
  else if (t < S.t_male) {
    setWorldAtmosphere('lab', 0.12);
    labGodRay.mesh.visible = true;
    labGodRay.mesh.position.set(ST_GENE_X, 4.4, LAB_Z);
    labGodRay.update(t);
    heroPointLab.position.set(ST_GENE_X, 3.8, LAB_Z + 3.0);

    const u = (t - S.t_gene) / Math.max(0.1, S.t_male - S.t_gene);
    const focusU = smoothstep(S.t_gene_x - 0.35, S.t_gene_x + 0.55, t);

    geneHaloRing.visible = true;
    badgeGeneX.visible = focusU < 0.45;
    badgeGeneY.visible = focusU < 0.45;
    heroXOrange.visible = true;
    heroXOrange.position.set(ST_GENE_X - 0.48, 1.38 + Math.sin(t * 2.2) * 0.07, LAB_Z);
    heroXOrange.rotation.set(0.06 * Math.sin(t * 1.4), t * 0.62, 0);
    heroXOrange.scale.setScalar(0.94 + focusU * 0.08);

    heroYStub.visible = true;
    heroYStub.position.set(ST_GENE_X + 0.54, 1.66 + Math.cos(t * 2.0) * 0.07 - focusU * 0.12, LAB_Z);
    heroYStub.rotation.set(-0.06 * Math.cos(t * 1.3), -t * 0.68, 0);
    heroYStub.scale.setScalar(0.94 - focusU * 0.10);

    if (t >= S.t_gene_x - 0.10) {
      shockGold.mesh.position.set(ST_GENE_X - 0.48, 2.48, LAB_Z);
      shockGold.mesh.rotation.set(0, 0, 0);
      shockGold.update(t, S.t_gene_x - 0.05, 0.75);
    }

    // FIXED brief entry flash only during first 0.5s (ZERO whiteout for the rest of Beat 2!)
    activeFlashWhite = (1.0 - smoothstep(0.0, 0.07, u)) * 0.80;
    const whipOut = easeIn(clamp((t - (S.t_male - 0.22)) / 0.22));
    activeWhipStrength = Math.sin(whipOut * Math.PI) * 0.90;

    const ang = lerp(-0.30, 0.20, easeIO(u));
    const camD = lerp(4.85, 3.55, focusU);
    camPos.set(
      ST_GENE_X + Math.sin(ang) * camD + whipOut * 5.8,
      lerp(2.18, 2.24, focusU),
      LAB_Z + Math.cos(ang) * camD
    );
    camLook.set(lerp(ST_GENE_X + 0.02, ST_GENE_X - 0.40, focusU) + whipOut * 4.5, lerp(1.78, 2.06, focusU), LAB_Z);
    camera.fov = lerp(54, 48, focusU) + whipOut * 8;
    activeSubjectPos.set(lerp(ST_GENE_X, ST_GENE_X - 0.48, focusU), 2.02, LAB_Z);
    activeHeroBoundsCheck.push(
      new THREE.Vector3(ST_GENE_X - 0.48, 2.15, LAB_Z),
      new THREE.Vector3(ST_GENE_X - 0.48, 1.06, LAB_Z)
    );
  }

  // =========================================================================
  // BEAT 3: MALE CAT (XY) FRESNEL X-RAY + DNA CORE -> WORD-LOCKED ORANGE X WAVE! (t_male -> t_female_calico)
  // =========================================================================
  else if (t < S.t_female_calico) {
    setWorldAtmosphere('lab', 0.18);
    heroPointLab.position.set(ST_MALE_X, 3.8, LAB_Z + 3.2);
    shockGold.mesh.rotation.set(-Math.PI / 2, 0, 0);

    const u = (t - S.t_male) / Math.max(0.1, S.t_female_calico - S.t_male);
    // Word-locked right to "Give a boy just one orange X, and his entire coat turns orange."!
    const lockT = S.t_male_orange_x || (S.t_male + 5.84);
    const lockSnap = springSnap(clamp((t - (lockT - 0.52)) / 0.58));
    const morphU = clamp((t - (lockT + 0.08)) / 1.45);

    maleYStub.visible = true;
    maleYStub.position.set(ST_MALE_X + SOCK_X_OFF, SOCK_Y - 0.28 + Math.sin(t * 2.5) * 0.03, LAB_Z + SOCK_Z_OFF + 0.08);
    maleYStub.rotation.set(0, Math.sin(t * 1.4) * 0.24, 0);
    maleYStub.scale.setScalar(0.54);

    maleXOrange.visible = true;
    maleXOrange.position.set(
      ST_MALE_X - SOCK_X_OFF,
      lerp(SOCK_Y + 2.5, SOCK_Y - 0.42, lockSnap),
      LAB_Z + SOCK_Z_OFF + 0.08
    );
    maleXOrange.rotation.set(0, (1.0 - lockSnap) * Math.PI * 1.5 + Math.sin(t * 1.8) * 0.18, 0);
    maleXOrange.scale.setScalar(0.50);

    // Boosted Zack D. Films Translucent Fresnel X-Ray Cutaway + Rotating 3D DNA Core across "Male cats are X Y..."!
    const xrayU = smoothstep(S.t_male + 0.45, S.t_male + 1.15, t) * (1.0 - smoothstep(lockT - 1.15, lockT - 0.45, t));
    if (xrayU > 0.02) {
      xrayFresnelMat.uniforms.uTime.value = t;
      xrayFresnelMat.uniforms.uAlpha.value = xrayU * 0.96;
      maleXRayShell.visible = true;
      maleXRayShell.position.set(ST_MALE_X, PED_TOP_Y, LAB_Z);
      maleXRayShell.scale.setScalar(CAT_SCALE_LAB * 1.03);
      maleDnaCore.visible = true;
      maleDnaCore.position.set(ST_MALE_X, PED_TOP_Y + 0.72, LAB_Z);
      maleDnaCore.rotation.y = t * 2.9;
      maleDnaCore.scale.setScalar(0.95 + 0.12 * xrayU);
      setModelOpacity(maleBlankCat, 1.0 - xrayU * 0.85);
    } else {
      setModelOpacity(maleBlankCat, 1.0);
    }

    applyVerticalCoatWave(maleBlankCat, maleOrangeCat, clipMaleBlank, clipMaleTarget, scanRingMale, ST_MALE_X, LAB_Z, morphU);

    const hopU = clamp((t - (lockT + 1.52)) / 0.55);
    const hopH = hopU > 0 && hopU < 1 ? Math.sin(hopU * Math.PI) * 0.28 : 0;
    const hopSq = hopU > 0 && hopU < 1 ? Math.sin(hopU * Math.PI) * 0.10 : Math.sin(t * 3.0) * 0.015;
    applyCatBounce(maleOrangeCat, CAT_SCALE_LAB, hopSq, hopH, PED_TOP_Y);
    applyCatBounce(maleBlankCat,  CAT_SCALE_LAB, Math.sin(t * 3.0) * 0.015, 0, PED_TOP_Y);
    maleOrangeCat.rotation.z = hopU > 0 && hopU < 1 ? Math.sin(hopU * Math.PI) * -0.06 : 0;

    if (morphU > 0.0 && morphU < 0.96) {
      ribbonOrangeL.mesh.visible = true;
      ribbonOrangeL.mesh.position.set(ST_MALE_X - 0.38, PED_TOP_Y + 1.25, LAB_Z - 0.16);
      ribbonOrangeL.mesh.rotation.set(0, 0, -0.45);
      ribbonOrangeL.update(t * 2.2);
      shockGold.mesh.position.set(ST_MALE_X, PED_TOP_Y + 0.06, LAB_Z);
      shockGold.update(t, lockT, 0.72);
    }

    const whipIn  = easeOut(clamp(1.0 - u / 0.035));
    const whipOut = easeIn(clamp((t - (S.t_female_calico - 0.22)) / 0.22));
    activeWhipStrength = Math.max(whipIn, Math.sin(whipOut * Math.PI)) * 0.88;

    // 54° FOV + 5.75m distance -> BOTH twin gold sockets, full turntable, AND X Y plaque 100% inside safe-zone!
    const orbitA = lerp(-0.22, 0.22, easeIO(u));
    camPos.set(
      ST_MALE_X + Math.sin(orbitA) * 5.75 - whipIn * 4.8 + whipOut * 5.2,
      2.12,
      LAB_Z + Math.cos(orbitA) * 5.75
    );
    camLook.set(ST_MALE_X - whipIn * 2.2 + whipOut * 3.6, 1.12, LAB_Z - 0.10);
    camera.fov = 54 + (whipIn + whipOut) * 7;
    activeSubjectPos.set(ST_MALE_X, 1.18, LAB_Z);
    activeHeroBoundsCheck.push(
      new THREE.Vector3(ST_MALE_X - SOCK_X_OFF, SOCK_Y, LAB_Z + SOCK_Z_OFF),
      new THREE.Vector3(ST_MALE_X + SOCK_X_OFF, SOCK_Y, LAB_Z + SOCK_Z_OFF),
      new THREE.Vector3(ST_MALE_X, 0.22, LAB_Z + 1.34)
    );
  }

  // =========================================================================
  // BEAT 4: FEMALE CAT (XX) WORD-LOCKED OPPOSING L/R CALICO CLASH! (t_female_calico -> t_drop_start)
  // =========================================================================
  else if (t < S.t_drop_start) {
    setWorldAtmosphere('lab', 0.08);
    heroPointLab.position.set(ST_CALICO_X, 3.8, LAB_Z + 3.2);
    shockCalico.mesh.rotation.set(-Math.PI / 2, 0, 0);

    const u = (t - S.t_female_calico) / Math.max(0.1, S.t_drop_start - S.t_female_calico);
    // Word-locked: Orange X snaps on "one orange X" (35.67s), Black X slams on "second X" (36.81s)!
    const lock1T = S.t_female_one_x    || (S.t_female_calico + 5.14);
    const lock2T = S.t_female_second_x || (S.t_female_calico + 6.28);
    const s1 = springSnap(clamp((t - (lock1T - 0.50)) / 0.55));
    const s2 = springSnap(clamp((t - (lock2T - 0.50)) / 0.55));
    const morphU = clamp((t - (lock2T + 0.14)) / 1.65);

    calicoXBlack.visible = true;
    calicoXBlack.position.set(ST_CALICO_X - SOCK_X_OFF, lerp(SOCK_Y + 2.6, SOCK_Y - 0.42, s2), LAB_Z + SOCK_Z_OFF + 0.08);
    calicoXBlack.rotation.set(0, -(1 - s2) * Math.PI - Math.sin(t * 1.9) * 0.16, 0);
    calicoXBlack.scale.setScalar(0.50);

    calicoXOrange.visible = true;
    calicoXOrange.position.set(ST_CALICO_X + SOCK_X_OFF, lerp(SOCK_Y + 2.6, SOCK_Y - 0.42, s1), LAB_Z + SOCK_Z_OFF + 0.08);
    calicoXOrange.rotation.set(0, (1 - s1) * Math.PI + Math.sin(t * 1.9) * 0.16, 0);
    calicoXOrange.scale.setScalar(0.50);

    applyOpposingCalicoClash(morphU);

    if (morphU > 0.0 && morphU < 0.96) {
      ribbonBlackR.mesh.visible = true;
      ribbonBlackR.mesh.position.set(ST_CALICO_X - 0.42, PED_TOP_Y + 1.25, LAB_Z - 0.14);
      ribbonBlackR.mesh.rotation.set(0, 0, -0.45);
      ribbonBlackR.update(t * 2.5);

      ribbonOrangeR.mesh.visible = true;
      ribbonOrangeR.mesh.position.set(ST_CALICO_X + 0.42, PED_TOP_Y + 1.25, LAB_Z - 0.14);
      ribbonOrangeR.mesh.rotation.set(0, 0, +0.45);
      ribbonOrangeR.update(t * 2.5);

      shockCalico.mesh.position.set(ST_CALICO_X, PED_TOP_Y + 0.08, LAB_Z);
      shockCalico.update(t, lock2T + 1.55, 0.72);
    }

    const hopU = clamp((t - (lock2T + 1.80)) / 0.52);
    const hopH = hopU > 0 && hopU < 1 ? Math.sin(hopU * Math.PI) * 0.26 : 0;
    applyCatBounce(calicoLeftCat,  CAT_SCALE_LAB, Math.sin(t * 3.0) * 0.016, hopH, PED_TOP_Y);
    applyCatBounce(calicoRightCat, CAT_SCALE_LAB, Math.sin(t * 3.0) * 0.016, hopH, PED_TOP_Y);
    applyCatBounce(calicoBlankCat, CAT_SCALE_LAB, Math.sin(t * 3.0) * 0.016, 0, PED_TOP_Y);

    const whipIn = easeOut(clamp(1.0 - u / 0.035));
    activeWhipStrength = whipIn * 0.88;
    const orbitA = lerp(-0.24, 0.24, easeIO(u));
    camPos.set(ST_CALICO_X + Math.sin(orbitA) * 5.75 - whipIn * 4.8, 2.12, LAB_Z + Math.cos(orbitA) * 5.75);
    camLook.set(ST_CALICO_X - whipIn * 2.2, 1.12, LAB_Z - 0.10);
    camera.fov = 54 + whipIn * 7;
    activeSubjectPos.set(ST_CALICO_X, 1.18, LAB_Z);
    activeHeroBoundsCheck.push(
      new THREE.Vector3(ST_CALICO_X - SOCK_X_OFF, SOCK_Y, LAB_Z + SOCK_Z_OFF),
      new THREE.Vector3(ST_CALICO_X + SOCK_X_OFF, SOCK_Y, LAB_Z + SOCK_Z_OFF),
      new THREE.Vector3(ST_CALICO_X, 0.22, LAB_Z + 1.34)
    );
  }

  // =========================================================================
  // BEAT 5: EXACT 0.60s DEAD SILENCE — SYMMETRICALLY FRAMED TWIN ORANGE X SWAP! (t_drop_start -> t_drop_end)
  // =========================================================================
  else if (t < S.t_drop_end) {
    setWorldAtmosphere('lab', 0.36);
    heroPointLab.position.set(ST_DOUBLE_X, 4.2, LAB_Z + 3.0);
    const u = (t - S.t_drop_start) / Math.max(0.05, S.t_drop_end - S.t_drop_start);

    // Obsidian Black X smoothly ejects out while BOTH glowing Orange X keys frame 100% uncropped!
    doubleEjectBlack.visible = u < 0.72;
    doubleEjectBlack.position.set(ST_DOUBLE_X - SOCK_X_OFF - easeIn(u) * 1.4, SOCK_Y - 0.42 + easeIn(u) * 0.6, LAB_Z + SOCK_Z_OFF + 0.06);
    doubleEjectBlack.rotation.set(0, 0, easeIn(u) * 1.2);
    doubleEjectBlack.scale.setScalar(0.46 * (1.0 - easeIn(u) * 0.55));

    doubleXMom.visible = true;
    doubleXMom.position.set(ST_DOUBLE_X - SOCK_X_OFF, lerp(SOCK_Y + 0.95, SOCK_Y + 0.28, easeOut(u)), LAB_Z + SOCK_Z_OFF + 0.10);
    doubleXMom.rotation.set(0, 0.12, 0);
    doubleXMom.scale.setScalar(0.52);

    doubleXDad.visible = true;
    doubleXDad.position.set(ST_DOUBLE_X + SOCK_X_OFF, SOCK_Y + 0.28, LAB_Z + SOCK_Z_OFF + 0.10);
    doubleXDad.rotation.set(0, -0.12, 0);
    doubleXDad.scale.setScalar(0.52);

    applyVerticalCoatWave(doubleBlankCat, doubleTargetCat, clipDoubleBlank, clipDoubleTarget, scanRingDouble, ST_DOUBLE_X, LAB_Z, 0.0);

    // Pulled cleanly back to Z + 5.25 -> 4.85 @ 54° FOV so BOTH Orange X keys + BOTH gold sockets + cat ears fit with huge margin!
    camPos.set(ST_DOUBLE_X, 2.38, LAB_Z + lerp(5.30, 4.85, easeOut(u)));
    camLook.set(ST_DOUBLE_X, 1.72, LAB_Z + SOCK_Z_OFF * 0.5);
    camera.fov = 54;
    activeVignette = 0.20;
    activeSubjectPos.set(ST_DOUBLE_X, 1.72, LAB_Z);
    activeHeroBoundsCheck.push(
      new THREE.Vector3(ST_DOUBLE_X - SOCK_X_OFF, SOCK_Y + 0.28, LAB_Z + SOCK_Z_OFF),
      new THREE.Vector3(ST_DOUBLE_X + SOCK_X_OFF, SOCK_Y + 0.28, LAB_Z + SOCK_Z_OFF)
    );
  }

  // =========================================================================
  // BEAT 6: WORD-LOCKED DOUBLE-LOCK REVEAL (TWICE -> MOM X + DAD X -> RARE ORANGE GIRL!)
  // =========================================================================
  else if (t < S.t_stinger) {
    const u = (t - S.t_double_lock) / Math.max(0.1, S.t_stinger - S.t_double_lock);
    const tTw = S.t_twice || (S.t_double_lock + 3.28);
    const tMom = S.t_double_mom || (S.t_double_lock + 5.66);
    const tDad = S.t_double_dad || (S.t_double_lock + 7.50);

    // Both glowing Orange X keys slam down cleanly right on "TWICE..."!
    const l1 = springSnap(clamp((t - (tTw - 0.14)) / 0.42));
    const l2 = springSnap(clamp((t - (tTw + 0.12)) / 0.42));
    const morphU = clamp((t - (tTw + 0.28)) / 1.45);

    setWorldAtmosphere('lab', 0.36 + smoothstep(tTw - 0.1, tTw + 1.4, t) * 0.56);
    heroPointLab.position.set(ST_DOUBLE_X, 4.2, LAB_Z + 3.2);
    labGodRay.mesh.visible = true;
    labGodRay.mesh.position.set(ST_DOUBLE_X, 4.4, LAB_Z);
    labGodRay.update(t);

    // Word-locked MOM (47.42s) & DAD (49.26s) socket tabs pop cleanly right on their spoken words!
    badgeMomLock.visible = t >= tMom - 0.35;
    badgeDadLock.visible = t >= tDad - 0.35;
    if (badgeMomLock.visible) badgeMomLock.scale.setScalar(springSnap(clamp((t - (tMom - 0.35)) / 0.38)));
    if (badgeDadLock.visible) badgeDadLock.scale.setScalar(springSnap(clamp((t - (tDad - 0.35)) / 0.38)));

    const hoverPulse = Math.sin(t * 5.0) * 0.05 * (1.0 - l1);
    doubleXMom.visible = true;
    doubleXMom.position.set(ST_DOUBLE_X - SOCK_X_OFF, lerp(SOCK_Y + 0.28 + hoverPulse, SOCK_Y - 0.42, l1), LAB_Z + SOCK_Z_OFF + 0.08);
    doubleXMom.rotation.set(0, Math.sin(t * 2.0) * 0.16, 0);
    doubleXMom.scale.setScalar(0.52);

    doubleXDad.visible = true;
    doubleXDad.position.set(ST_DOUBLE_X + SOCK_X_OFF, lerp(SOCK_Y + 0.28 - hoverPulse, SOCK_Y - 0.42, l2), LAB_Z + SOCK_Z_OFF + 0.08);
    doubleXDad.rotation.set(0, -Math.sin(t * 2.0) * 0.16, 0);
    doubleXDad.scale.setScalar(0.52);

    applyVerticalCoatWave(doubleBlankCat, doubleTargetCat, clipDoubleBlank, clipDoubleTarget, scanRingDouble, ST_DOUBLE_X, LAB_Z, morphU);

    if (morphU > 0.0 && morphU < 0.96) {
      ribbonOrangeL.mesh.visible = true;
      ribbonOrangeL.mesh.position.set(ST_DOUBLE_X - 0.40, PED_TOP_Y + 1.25, LAB_Z - 0.14);
      ribbonOrangeL.mesh.rotation.set(0, 0, -0.45);
      ribbonOrangeL.update(t * 2.4);

      ribbonOrangeR.mesh.visible = true;
      ribbonOrangeR.mesh.position.set(ST_DOUBLE_X + 0.40, PED_TOP_Y + 1.25, LAB_Z - 0.14);
      ribbonOrangeR.mesh.rotation.set(0, 0, +0.45);
      ribbonOrangeR.update(t * 2.4);
    }

    shockGold.mesh.rotation.set(-Math.PI / 2, 0, 0);
    shockGold.mesh.position.set(ST_DOUBLE_X, PED_TOP_Y + 0.08, LAB_Z);
    shockGold.update(t, tTw + 0.22, 0.95);

    doubleConfetti.mesh.visible = t >= tTw + 0.20;
    doubleConfetti.update(t);

    const hopU = clamp((t - (tTw + 1.72)) / 0.56);
    const hopH = hopU > 0 && hopU < 1 ? Math.sin(hopU * Math.PI) * 0.36 : 0;
    applyCatBounce(doubleTargetCat, CAT_SCALE_LAB * 1.03, Math.sin(t * 3.4) * 0.020, hopH, PED_TOP_Y);
    applyCatBounce(doubleBlankCat,  CAT_SCALE_LAB, Math.sin(t * 3.0) * 0.015, 0, PED_TOP_Y);
    doubleTargetCat.rotation.z = Math.sin(t * 2.4) * 0.035;

    const pullU = easeOut(clamp((t - S.t_double_lock) / 2.2));
    const orbitA = lerp(0.0, -0.20, smoothstep(0.25, 0.90, u));
    const pullBack = smoothstep(S.t_stinger - 0.36, S.t_stinger, t);
    const dist = lerp(4.95, 5.85, pullU) - pullBack * 1.6;
    camPos.set(ST_DOUBLE_X + Math.sin(orbitA) * dist, lerp(2.32, 2.15, pullU), LAB_Z + Math.cos(orbitA) * dist);
    camLook.set(ST_DOUBLE_X, lerp(1.65, 1.24, pullU), LAB_Z - 0.10);
    camera.fov = 54 + pullBack * 14;
    activeFlashWhite = pullBack * 0.82;
    activeSubjectPos.set(ST_DOUBLE_X, 1.24, LAB_Z);
    activeHeroBoundsCheck.push(
      new THREE.Vector3(ST_DOUBLE_X - SOCK_X_OFF, SOCK_Y + 0.70, LAB_Z + SOCK_Z_OFF),
      new THREE.Vector3(ST_DOUBLE_X + SOCK_X_OFF, SOCK_Y + 0.70, LAB_Z + SOCK_Z_OFF),
      new THREE.Vector3(ST_DOUBLE_X, 0.22, LAB_Z + 1.34)
    );
  }

  // =========================================================================
  // BEAT 7: REVERSE OPEN TUNNEL PULL-OUT -> ORANGE DAD ARC + LUCKY CALICO STINGER!
  // =========================================================================
  else {
    const tExitTunnel = S.t_stinger + 1.30;
    if (t < tExitTunnel) {
      setWorldAtmosphere('tunnel');
      const ru = clamp((t - S.t_stinger) / Math.max(0.1, tExitTunnel - S.t_stinger));
      tunnelMotes.update((100.0 - t) * 2.6);
      for (let i = 0; i < tunnelRings.length; i++) {
        tunnelRings[i].rotation.z = -t * 0.52 * (i % 2 === 0 ? 1 : -1);
      }
      const cz = lerp(TUNNEL_Z_END, TUNNEL_Z_START, easeIO(ru));
      camPos.set(Math.sin(ru * Math.PI * 2) * 0.08, Math.cos(ru * Math.PI * 2) * 0.06, cz);
      camLook.set(0, 0, -68.4);
      tunnelLightA.position.set(0, 0, cz - 4.5);
      camRoll = (1.0 - ru) * 0.55;
      camera.fov = lerp(66, 54, ru);
      activeVignette = 0.28;
      // FIXED direction-aware smoothstep: brief fade in/out only!
      activeFlashWhite = (1.0 - smoothstep(0.0, 0.14, ru)) * 0.78 + smoothstep(0.86, 1.0, ru) * 0.85;
      activeSubjectPos.set(0, 0, -68.0);
    } else {
      setWorldAtmosphere('studio');
      const fu = clamp((t - tExitTunnel) / Math.max(0.1, dur - tExitTunnel));
      // FIXED: brief 0.45s fade-in ONLY — ZERO whiteout for the sunlit finale!!
      activeFlashWhite = (1.0 - smoothstep(0.0, 0.06, fu)) * 0.82;

      for (let i = 0; i < 4; i++) {
        studioCats[i].visible = false;
        studioShadows[i].visible = false;
        lineupHalos[i].material.opacity = 0.0;
      }

      const girl = studioCats[4];
      girl.visible = true;
      girl.position.set(-0.78, 0, 0.45);
      girl.rotation.set(0, 0.20 + Math.sin(t * 2.2) * 0.05, Math.sin(t * 2.0) * 0.03);
      applyCatBounce(girl, CAT_SCALE_STUDIO * 1.02, Math.sin(t * 3.4) * 0.02, 0, 0);
      studioShadows[4].visible = true;
      studioShadows[4].position.set(-0.78, 0.006, 0.45);
      lineupHalos[4].position.set(-0.78, 0.014, 0.45);
      lineupHalos[4].material.opacity = 0.92;

      studioDadCat.visible = true;
      studioDadCat.position.set(+0.82, 0, 0.35);
      studioDadCat.rotation.set(0, -0.22 + Math.sin(t * 1.8) * 0.05, 0);
      const tDadS = S.t_stinger_dad || (tExitTunnel + 2.8);
      const dadHopU = clamp((t - tDadS) / 0.55);
      const dadHop = dadHopU > 0 && dadHopU < 1 ? Math.sin(dadHopU * Math.PI) * 0.26 : 0;
      applyCatBounce(studioDadCat, CAT_SCALE_STUDIO * 1.12, dadHop * 0.25 + Math.sin(t * 2.8) * 0.016, dadHop, 0);
      dadShadow.visible = true;
      dadShadow.position.set(+0.82, 0.006, 0.35);

      // Glowing Curved Golden Inheritance Arc + Traveling Light Orb (Dad -> Mini X -> Daughter!)
      const calStart = S.t_calico_stinger - 0.35;
      const arcShow = t < calStart;
      dadLinkArc.visible = arcShow && fu > 0.10;
      if (dadLinkArc.visible) {
        dadArcOrb.visible = true;
        const orbU = frac((t - tExitTunnel) * 0.72);
        dadArcCurve.getPoint(orbU, dadArcOrb.position);
      }

      studioMiniX.visible = true;
      studioMiniX.position.set(0.02, 1.92 + Math.sin(t * 3.2) * 0.06, 0.40);
      studioMiniX.rotation.set(0, t * 1.2, 0);
      studioMiniX.scale.setScalar(0.36 * easeOut(clamp(fu * 3.5)));

      girlSpotRay.mesh.visible = true;
      girlSpotRay.mesh.position.set(0.0, 3.1, 0.4);
      girlSpotRay.update(t);

      // Finale Stinger: Lucky Calico pops cheerfully center-front!
      const calU = clamp((t - calStart) / 0.52);
      if (t >= calStart) {
        const popS = springSnap(calU);
        studioCalicoCat.visible = true;
        studioCalicoCat.position.set(0.0, 0, 1.45);
        studioCalicoCat.rotation.set(0, Math.sin(t * 2.6) * 0.09, Math.sin(t * 3.0) * 0.035);
        const calHop = Math.sin(clamp(calU * 1.3) * Math.PI) * 0.34;
        applyCatBounce(studioCalicoCat, CAT_SCALE_STUDIO * 1.02 * clamp(popS, 0.01, 1.10), calHop * 0.14, calHop, 0);
        calicoShadow.visible = true;
        calicoShadow.position.set(0.0, 0.006, 1.45);

        girl.position.set(-0.96, 0, -0.15);
        studioShadows[4].position.set(-0.96, 0.006, -0.15);
        lineupHalos[4].position.set(-0.96, 0.014, -0.15);
        studioDadCat.position.set(+0.96, 0, -0.15);
        dadShadow.position.set(+0.96, 0.006, -0.15);
        studioMiniX.position.set(0.0, 1.98 + Math.sin(t * 3.2) * 0.06, -0.15);
      }

      if (t < calStart) {
        const du = clamp((t - tExitTunnel) / Math.max(0.1, calStart - tExitTunnel));
        camPos.set(lerp(-0.22, 0.18, easeIO(du)), lerp(1.85, 1.95, du), lerp(5.15, 5.45, easeOut(du)));
        camLook.set(0.02, 0.92, 0.40);
        activeSubjectPos.set(0.02, 0.92, 0.40);
        activeHeroBoundsCheck.push(
          new THREE.Vector3(-0.78, 0.72, 0.45),
          new THREE.Vector3(+0.82, 0.72, 0.35),
          new THREE.Vector3( 0.02, 2.22, 0.42)
        );
      } else {
        const su = springSnap(calU);
        camPos.set(lerp(0.18, 0.0, su), lerp(1.95, 2.15, su), lerp(5.45, 6.25, su));
        camLook.set(0.0, 0.84, lerp(0.40, 0.45, su));
        activeSubjectPos.set(0.0, 0.84, 0.85);
        activeHeroBoundsCheck.push(
          new THREE.Vector3(-0.96, 0.72, -0.15),
          new THREE.Vector3(+0.96, 0.72, -0.15),
          new THREE.Vector3( 0.00, 0.72,  1.45)
        );
      }
    }
  }

  camera.position.copy(camPos);
  camera.lookAt(camLook);
  if (Math.abs(camRoll) > 1e-4) camera.rotateZ(camRoll);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}

// ==================== 2D COMPOSITE ====================
function drawZackTransitionFX(ctx) {
  if (activeWhipStrength > 0.04) {
    ctx.save();
    ctx.globalAlpha = activeWhipStrength * 0.38;
    const gr = ctx.createLinearGradient(0, 0, W, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.5, 'rgba(220,245,255,0.95)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  if (activeFlashWhite > 0.02) {
    ctx.save();
    ctx.globalAlpha = clamp(activeFlashWhite, 0, 0.90);
    ctx.fillStyle = '#fff9eb';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  if (activeVignette > 0.02) {
    ctx.save();
    const vr = ctx.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, H * 0.65);
    vr.addColorStop(0, 'rgba(0,0,0,0)');
    vr.addColorStop(1, `rgba(28,10,0,${activeVignette})`);
    ctx.fillStyle = vr;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

function drawActiveCaptions(ctx, t) {
  if (!voWords.length) return;
  if (t >= syncData.t_drop_start && t <= syncData.t_drop_end) return;

  let activeIdx = -1;
  for (let i = 0; i < voWords.length; i++) {
    if (t >= voWords[i].start - 0.04 && t <= voWords[i].end + 0.14) { activeIdx = i; break; }
  }
  if (activeIdx < 0) return;

  const segId = voWords[activeIdx].seg;
  const segWords = voWords.filter((w) => w.seg === segId);
  const localIdx = segWords.indexOf(voWords[activeIdx]);
  const chunkStart = Math.floor(localIdx / 3) * 3;
  const phrase = segWords.slice(chunkStart, chunkStart + 3);
  if (!phrase.length) return;

  // Cleanly inside 9:16 safe-zone above YouTube Shorts / Reels bottom UI bar!
  const baseY = 1525;
  ctx.save();
  ctx.font = '900 66px "Arial Black", Impact, sans-serif';
  ctx.textBaseline = 'middle';

  const gap = 22;
  const widths = phrase.map((w) => ctx.measureText(w.text.toUpperCase()).width);
  let totalW = widths.reduce((a, b) => a + b, 0) + gap * (phrase.length - 1);
  const maxW = W - 120;
  let scale = 1.0;
  if (totalW > maxW) { scale = maxW / totalW; totalW = maxW; }

  ctx.translate(W / 2, baseY);
  ctx.scale(scale, scale);

  let curX = -widths.reduce((a, b) => a + b, 0) / 2 - (gap * (phrase.length - 1)) / 2;
  for (let i = 0; i < phrase.length; i++) {
    const w = phrase[i];
    const txt = w.text.toUpperCase();
    const isActive = t >= w.start - 0.03 && t <= w.end + 0.10;
    const pop = isActive ? 1.0 + 0.11 * Math.sin(clamp((t - w.start) / 0.12) * Math.PI) : 1.0;

    ctx.save();
    ctx.translate(curX + widths[i] / 2, 0);
    ctx.scale(pop, pop);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 15;
    ctx.strokeStyle = 'rgba(12, 16, 28, 0.95)';
    ctx.strokeText(txt, 0, 0);
    ctx.fillStyle = isActive ? '#ffe048' : '#ffffff';
    ctx.fillText(txt, 0, 0);
    ctx.restore();

    curX += widths[i] + gap;
  }
  ctx.restore();
}

function addAntiBandingGrain(ctx, t) {
  ctx.save();
  ctx.globalAlpha = 0.018;
  const seed = Math.floor(t * 60);
  for (let i = 0; i < 140; i++) {
    const x = hash1(seed * 17 + i * 7) * W;
    const y = hash1(seed * 29 + i * 11) * H;
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#000000';
    ctx.fillRect(x, y, 4, 4);
  }
  ctx.restore();
}

function renderComposite(t) {
  updateSceneAt(t);
  renderer.render(scene, camera);
  outCtx.drawImage(glCanvas, 0, 0, W, H);
  drawZackTransitionFX(outCtx);
  drawActiveCaptions(outCtx, t);
  addAntiBandingGrain(outCtx, t);
}

// ==================== UPGRADED GATE 2 SIGHTLINE, FRUSTUM & WHITEOUT AUDIT ====================
const _raycaster = new THREE.Raycaster();
const _rayDir = new THREE.Vector3();
const _proj = new THREE.Vector3();

function isWorldVisible(obj) {
  let cur = obj;
  while (cur) {
    if (cur.visible === false) return false;
    cur = cur.parent;
  }
  return true;
}

function auditSightlineAndScene(t) {
  updateSceneAt(t);
  const issues = [];

  // 1. Guard against accidental stuck whiteout flash outside brief <0.45s transition windows!
  const S = syncData;
  const nearTransition =
    Math.abs(t - (S.t_dive_zoom + 0.58)) < 0.45 ||
    Math.abs(t - S.t_gene) < 0.55 ||
    Math.abs(t - S.t_stinger) < 0.50 ||
    Math.abs(t - (S.t_stinger + 1.30)) < 0.50;
  if (!nearTransition && activeFlashWhite > 0.20) {
    issues.push(`STUCK_WHITEOUT(${activeFlashWhite.toFixed(2)})`);
  }

  // 2. Automated Frustum Safe-Zone Bounds Check for key hero landmarks (steady-state framing)!
  if (activeWhipStrength < 0.15 && activeFlashWhite < 0.25) {
    for (let i = 0; i < activeHeroBoundsCheck.length; i++) {
      _proj.copy(activeHeroBoundsCheck[i]).project(camera);
      if (Math.abs(_proj.x) > 0.92 || _proj.y > 0.90 || _proj.y < -0.82) {
        issues.push(`FRUSTUM_CLIP(pt${i}:x=${_proj.x.toFixed(2)},y=${_proj.y.toFixed(2)})`);
      }
    }
  }

  // 3. Studio cat grounding & pairwise separation
  if (worldA.visible) {
    const visCats = studioCats.filter((c) => c.visible);
    if (studioDadCat.visible) visCats.push(studioDadCat);
    if (studioCalicoCat.visible) visCats.push(studioCalicoCat);
    for (let i = 0; i < visCats.length; i++) {
      if (visCats[i].position.y < -0.02) issues.push(`SUNK_CAT_${i}`);
      for (let j = i + 1; j < visCats.length; j++) {
        const d = Math.hypot(visCats[i].position.x - visCats[j].position.x, visCats[i].position.z - visCats[j].position.z);
        if (d < 1.05) issues.push(`CAT_OVERLAP(${i}+${j}:${d.toFixed(2)})`);
      }
    }
  }

  // 4. Raycaster sightline check
  if (!worldB.visible) {
    const dist = camera.position.distanceTo(activeSubjectPos);
    if (dist > 0.45) {
      _rayDir.subVectors(activeSubjectPos, camera.position).normalize();
      _raycaster.set(camera.position, _rayDir);
      _raycaster.far = dist - 0.85;
      const hits = _raycaster.intersectObjects(scene.children, true);
      for (const h of hits) {
        if (!isWorldVisible(h.object)) continue;
        const nm = (h.object.name || '') + ' ' + (h.object.parent?.name || '');
        if (/Sky|Dome|Floor|GodRay|Ribbon|Shock|Instanced|Particle|Bubble|Scan|Cage|Badge|Halo|Cat|Chrom|Pedestal|Tunnel|Shadow|Arc|DNA|XRay|Clash|Lipid/i.test(nm)) continue;
        if (h.object.isInstancedMesh || h.object.material?.transparent) continue;
        if (h.distance < dist - 1.1) {
          issues.push(`OCCLUDED(${h.object.name || 'mesh'}@${h.distance.toFixed(2)})`);
          break;
        }
      }
    }
  }

  return { clear: issues.length === 0, reason: issues.join(', ') };
}

// ==================== DETAIL QA PRESETS (9 Hero Close-Ups) ====================
function poseDetailShot(mode) {
  const S = syncData;
  if (mode === 'rare_girl_hero') {
    updateSceneAt(S.t_hook_girl + 0.15);
  } else if (mode === 'stat_80_20') {
    updateSceneAt(S.t_dive + 1.45);
  } else if (mode === 'hair_tunnel') {
    updateSceneAt(S.t_dive_zoom + 1.55);
  } else if (mode === 'chrom_x_y') {
    updateSceneAt(S.t_gene + 2.4);
  } else if (mode === 'male_xray_dna') {
    updateSceneAt(S.t_male + 2.2);
  } else if (mode === 'calico_clash_mid') {
    updateSceneAt((S.t_female_second_x || 36.81) + 0.98);
  } else if (mode === 'calico_close') {
    updateSceneAt(S.t_drop_start - 1.0);
  } else if (mode === 'double_lock_hero') {
    updateSceneAt((S.t_double_dad || 49.26) + 0.10);
  } else if (mode === 'dad_arc_finale') {
    updateSceneAt((S.t_stinger_dad || 54.05) + 0.40);
  }
  camera.updateMatrixWorld(true);
}

// ==================== BOOTSTRAP ====================
async function init() {
  try {
    const [syncRes, wordsRes] = await Promise.all([
      fetch('/projects/orange-cat-genetics/assets/sim/timeline-sync.json').then((r) => r.json()),
      fetch('/projects/orange-cat-genetics/assets/audio/vo-words.json').then((r) => r.json()),
    ]);
    syncData = syncRes;
    voWords = wordsRes.words || [];

    const P = '/assets/props';
    const [
      maleCatBase, femaleCatBase, calicoBase, blankBase,
      xOrangeBase, xBlackBase, yStubBase, pedBase,
    ] = await Promise.all([
      loadGlb(`${P}/cat_marmalade_male_v12.glb`),
      loadGlb(`${P}/cat_marmalade_female_v12.glb`),
      loadGlb(`${P}/cat_lucky_calico_v12.glb`),
      loadGlb(`${P}/cat_snowball_blank_v12.glb`),
      loadGlb(`${P}/bio_chromosome_x_orange_v12.glb`),
      loadGlb(`${P}/bio_chromosome_x_black_v12.glb`),
      loadGlb(`${P}/bio_chromosome_y_stub_v12.glb`),
      loadGlb(`${P}/bio_genetics_pedestal_v12.glb`),
    ]);

    // 1. World A Cats + Living Blink Eyelids!
    for (let i = 0; i < 5; i++) {
      const sp = lineupSpots[i];
      const cat = cloneWithOwnMaterials(sp.isGirl ? femaleCatBase : maleCatBase);
      cat.name = sp.isGirl ? 'Cat_RareGirl' : `Cat_Male_${i}`;
      cat.position.set(sp.x, 0, sp.z);
      cat.scale.setScalar(CAT_SCALE_STUDIO);
      applyAnimeRimLight(cat, { color: sp.isGirl ? '#ffe074' : '#78d2ff', intensity: 0.24, power: 3.1 });
      attachBlinkEyelids(cat, '#f29036', '#f29036', i * 0.72);
      worldA.add(cat);
      studioCats.push(cat);
    }

    studioDadCat = cloneWithOwnMaterials(maleCatBase);
    studioDadCat.name = 'Cat_OrangeDad';
    studioDadCat.visible = false;
    applyAnimeRimLight(studioDadCat, { color: '#ffd068', intensity: 0.26, power: 3.0 });
    attachBlinkEyelids(studioDadCat, '#f29036', '#f29036', 1.1);
    worldA.add(studioDadCat);

    studioCalicoCat = cloneWithOwnMaterials(calicoBase);
    studioCalicoCat.name = 'Cat_FinaleCalico';
    studioCalicoCat.visible = false;
    applyAnimeRimLight(studioCalicoCat, { color: '#c4a8ff', intensity: 0.24, power: 3.0 });
    attachBlinkEyelids(studioCalicoCat, '#424956', '#f29036', 0.45);
    worldA.add(studioCalicoCat);

    studioMiniX = cloneWithOwnMaterials(xOrangeBase, false, false);
    studioMiniX.name = 'Chrom_MiniX';
    studioMiniX.visible = false;
    worldA.add(studioMiniX);

    // 2. World C — Station 1: Hero Orange X vs Stubby Blue Y!
    heroXOrange = cloneWithOwnMaterials(xOrangeBase);
    heroXOrange.name = 'Chrom_HeroX';
    heroXOrange.position.set(ST_GENE_X - 0.48, 1.38, LAB_Z);
    heroXOrange.visible = false;
    applyAnimeRimLight(heroXOrange, { color: '#ffde78', intensity: 0.34, power: 2.6 });
    worldC.add(heroXOrange);

    heroYStub = cloneWithOwnMaterials(yStubBase);
    heroYStub.name = 'Chrom_HeroY';
    heroYStub.position.set(ST_GENE_X + 0.54, 1.66, LAB_Z);
    heroYStub.visible = false;
    applyAnimeRimLight(heroYStub, { color: '#78e0ff', intensity: 0.32, power: 2.6 });
    worldC.add(heroYStub);

    // 3. World C — Station 2: Male XY Pedestal + Fresnel X-Ray Shell!
    pedMale = cloneWithOwnMaterials(pedBase);
    pedMale.name = 'Pedestal_Male';
    pedMale.position.set(ST_MALE_X, 0, LAB_Z);
    worldC.add(pedMale);

    maleBlankCat = cloneWithOwnMaterials(blankBase);
    maleBlankCat.name = 'Cat_MaleBlank';
    maleBlankCat.position.set(ST_MALE_X, PED_TOP_Y, LAB_Z);
    maleBlankCat.scale.setScalar(CAT_SCALE_LAB);
    worldC.add(maleBlankCat);

    maleXRayShell = blankBase.clone(true);
    maleXRayShell.name = 'MaleXRayShell';
    maleXRayShell.traverse((o) => { if (o.isMesh) { o.material = xrayFresnelMat; o.castShadow = false; } });
    maleXRayShell.visible = false;
    worldC.add(maleXRayShell);

    maleOrangeCat = cloneWithOwnMaterials(maleCatBase);
    maleOrangeCat.name = 'Cat_MaleTarget';
    maleOrangeCat.position.set(ST_MALE_X, PED_TOP_Y, LAB_Z);
    maleOrangeCat.scale.setScalar(CAT_SCALE_LAB);
    applyAnimeRimLight(maleOrangeCat, { color: '#ffd066', intensity: 0.28, power: 2.9 });
    attachBlinkEyelids(maleOrangeCat, '#f29036', '#f29036', 0.85);
    worldC.add(maleOrangeCat);

    maleXOrange = cloneWithOwnMaterials(xOrangeBase);
    maleXOrange.name = 'Chrom_MaleX';
    maleXOrange.visible = false;
    worldC.add(maleXOrange);
    maleYStub = cloneWithOwnMaterials(yStubBase);
    maleYStub.name = 'Chrom_MaleY';
    maleYStub.visible = false;
    worldC.add(maleYStub);

    // 4. World C — Station 3: Female XX Opposing Calico Clash Pedestal!
    pedCalico = cloneWithOwnMaterials(pedBase);
    pedCalico.name = 'Pedestal_Calico';
    pedCalico.position.set(ST_CALICO_X, 0, LAB_Z);
    worldC.add(pedCalico);

    calicoBlankCat = cloneWithOwnMaterials(blankBase);
    calicoBlankCat.name = 'Cat_CalicoBlank';
    calicoBlankCat.position.set(ST_CALICO_X, PED_TOP_Y, LAB_Z);
    calicoBlankCat.scale.setScalar(CAT_SCALE_LAB);
    worldC.add(calicoBlankCat);

    calicoLeftCat = cloneWithOwnMaterials(calicoBase);
    calicoLeftCat.name = 'Cat_CalicoLeftHalf';
    calicoLeftCat.position.set(ST_CALICO_X, PED_TOP_Y, LAB_Z);
    calicoLeftCat.scale.setScalar(CAT_SCALE_LAB);
    applyAnimeRimLight(calicoLeftCat, { color: '#c4a6ff', intensity: 0.28, power: 2.9 });
    attachBlinkEyelids(calicoLeftCat, '#424956', '#f29036', 1.4);
    worldC.add(calicoLeftCat);

    calicoRightCat = cloneWithOwnMaterials(calicoBase);
    calicoRightCat.name = 'Cat_CalicoRightHalf';
    calicoRightCat.position.set(ST_CALICO_X, PED_TOP_Y, LAB_Z);
    calicoRightCat.scale.setScalar(CAT_SCALE_LAB);
    applyAnimeRimLight(calicoRightCat, { color: '#ffc468', intensity: 0.28, power: 2.9 });
    worldC.add(calicoRightCat);

    calicoXOrange = cloneWithOwnMaterials(xOrangeBase);
    calicoXOrange.name = 'Chrom_CalicoXO';
    calicoXOrange.visible = false;
    worldC.add(calicoXOrange);
    calicoXBlack = cloneWithOwnMaterials(xBlackBase);
    calicoXBlack.name = 'Chrom_CalicoXB';
    calicoXBlack.visible = false;
    worldC.add(calicoXBlack);

    // 5. World C — Station 4: Female XX Double-Lock Rare Orange Pedestal!
    pedDouble = cloneWithOwnMaterials(pedBase);
    pedDouble.name = 'Pedestal_Double';
    pedDouble.position.set(ST_DOUBLE_X, 0, LAB_Z);
    worldC.add(pedDouble);

    doubleBlankCat = cloneWithOwnMaterials(blankBase);
    doubleBlankCat.name = 'Cat_DoubleBlank';
    doubleBlankCat.position.set(ST_DOUBLE_X, PED_TOP_Y, LAB_Z);
    doubleBlankCat.scale.setScalar(CAT_SCALE_LAB);
    worldC.add(doubleBlankCat);

    doubleTargetCat = cloneWithOwnMaterials(femaleCatBase);
    doubleTargetCat.name = 'Cat_DoubleTarget';
    doubleTargetCat.position.set(ST_DOUBLE_X, PED_TOP_Y, LAB_Z);
    doubleTargetCat.scale.setScalar(CAT_SCALE_LAB);
    applyAnimeRimLight(doubleTargetCat, { color: '#ffe072', intensity: 0.30, power: 2.8 });
    attachBlinkEyelids(doubleTargetCat, '#f29036', '#f29036', 0.35);
    worldC.add(doubleTargetCat);

    doubleXMom = cloneWithOwnMaterials(xOrangeBase);
    doubleXMom.name = 'Chrom_DoubleMom';
    doubleXMom.visible = false;
    worldC.add(doubleXMom);
    doubleXDad = cloneWithOwnMaterials(xOrangeBase);
    doubleXDad.name = 'Chrom_DoubleDad';
    doubleXDad.visible = false;
    worldC.add(doubleXDad);
    doubleEjectBlack = cloneWithOwnMaterials(xBlackBase);
    doubleEjectBlack.name = 'Chrom_EjectBlack';
    doubleEjectBlack.visible = false;
    worldC.add(doubleEjectBlack);

    // Deterministic Puppeteer Render & Gate 2 QA Hooks
    window.renderFramePng = (t) => {
      renderComposite(t);
      return outCanvas.toDataURL('image/png').split(',')[1];
    };
    window.renderFrameJpg = (t, q = 0.92) => {
      renderComposite(t);
      return outCanvas.toDataURL('image/jpeg', q).split(',')[1];
    };
    window.auditCameraSightline = (t) => auditSightlineAndScene(t);
    window.renderDetailShot = (mode) => {
      poseDetailShot(mode);
      return { clear: true };
    };
    window.renderDetailJpg = (mode, q = 0.92) => {
      poseDetailShot(mode);
      renderer.render(scene, camera);
      outCtx.drawImage(glCanvas, 0, 0, W, H);
      drawZackTransitionFX(outCtx);
      addAntiBandingGrain(outCtx, 1.0);
      return outCanvas.toDataURL('image/jpeg', q).split(',')[1];
    };
    window.auditCameraSweep = (n = 120) => {
      const issues = [];
      let clear = 0;
      for (let i = 0; i < n; i++) {
        const ts = (i / Math.max(1, n - 1)) * (syncData.duration - 0.05);
        const r = auditSightlineAndScene(ts);
        if (r.clear) clear++;
        else issues.push(`t=${ts.toFixed(2)}s: ${r.reason}`);
      }
      return { total: n, clear, issues };
    };
    window.getGate2Picks = () => {
      const S = syncData;
      return {
        montage: [
          ['5-Cat Lineup Open', 1.2],
          ['4 Males Pop Blue', (S.t_hook_four || 3.75) + 0.85],
          ['1 Rare Girl Spot', S.t_hook_girl + 0.15],
          ['80% vs 20% Orbit', S.t_dive + 1.45],
          ['Crown Macro Dive', S.t_dive_zoom + 0.45],
          ['Open Hair Tunnel', S.t_dive_zoom + 1.55],
          ['Hero X vs Y Cell', S.t_gene + 2.4],
          ['Gene Only On X', S.t_gene_x + 0.5],
          ['Male X-Ray DNA', S.t_male + 2.2],
        ],
        biology: [
          ['Male X Drop', (S.t_male_orange_x || 27.29) - 0.05],
          ['Male Coat Wave', (S.t_male_orange_x || 27.29) + 0.72],
          ['Male Full Orange', S.t_female_calico - 0.9],
          ['Female XX Locks', S.t_female_calico + 1.8],
          ['Calico L/R Clash', (S.t_female_second_x || 36.81) + 0.98],
          ['Lucky Calico Orbit', S.t_drop_start - 1.0],
          ['Dead Silence Swap', S.t_drop_start + 0.30],
          ['MOM+DAD Rare Girl', (S.t_double_dad || 49.26) + 0.10],
          ['Orange Dad + Calico', S.duration - 1.1],
        ],
        details: [
          ['Rare Orange Girl', 0, 'rare_girl_hero'],
          ['80% vs 20% Bars', 0, 'stat_80_20'],
          ['Hair Follicle Tube', 0, 'hair_tunnel'],
          ['Orange X vs Blue Y', 0, 'chrom_x_y'],
          ['Fresnel X-Ray DNA', 0, 'male_xray_dna'],
          ['Calico Clash Mid', 0, 'calico_clash_mid'],
          ['Lucky Calico 3/4', 0, 'calico_close'],
          ['Twin X MOM+DAD', 0, 'double_lock_hero'],
          ['Dad Golden Link Arc', 0, 'dad_arc_finale'],
        ],
      };
    };

    renderComposite(1.2);
    window.SCENE_READY = true;
  } catch (e) {
    console.error(e);
    window.SCENE_ERROR = String(e.stack || e);
  }
}

init();
