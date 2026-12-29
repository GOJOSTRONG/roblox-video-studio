// Episode 9 (v12 Flagship Trivia): "Why Almost Every Orange Cat Is a Boy"
// =========================================================================================
// Purrfect Harvest 3D Voxel Cats x Zack D. Films Camera Angles & Transitions (TRUE 60 FPS!)
//   1. 9 Brand-New Blender 5.3.1 Cycles-Baked 1024x1024 PBR GLBs (minY == 0.0000):
//        - cat_marmalade_male_v12.glb, cat_marmalade_female_v12.glb,
//          cat_lucky_calico_v12.glb, cat_snowball_blank_v12.glb
//        - bio_chromosome_x_orange_v12.glb, bio_chromosome_x_black_v12.glb,
//          bio_chromosome_y_stub_v12.glb
//        - bio_hair_follicle_tunnel_v12.glb, bio_genetics_pedestal_v12.glb
//   2. Upgraded Zack D. Films 6-Point Craft Suite:
//        - Translucent Fresnel X-Ray Glass Cutaway + Rotating 3D Double-Helix DNA Core (Male XY)
//        - Opposing Left-vs-Right Calico Clash Morph (Charcoal X^b vs Orange X^O collision!)
//        - Continuous Female Lock Swap (Obsidian X ejects -> Twin Orange X keys hover in silence!)
//        - Macro Fur-Strand Dive Target + Translucent Cellular Lipid Membrane Exit Ring
//        - Living Cat Acting: Soft Contact Shadows, Synchronized Voxel Blinks & Curiosity Tilts
//        - Diegetic MOM / DAD Socket Collars + Curved Golden Dad-to-Daughter Inheritance Arc
//   3. Strict 9:16 Safe-Zone Discipline & Zero Banned On-Screen Text!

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

const camera = new THREE.PerspectiveCamera(50, W / H, 0.08, 160);
camera.position.set(0, 3.2, 6.4);

// ==================== MATH & SPRING HELPERS ====================
const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / Math.max(1e-6, e1 - e0)); return t * t * (3 - 2 * t); };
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
const CAT_SCALE_STUDIO = 0.72;
const CAT_SCALE_LAB    = 0.76;
const PED_TOP_Y        = 0.36;
const SOCK_Y           = 2.02;
const SOCK_Z_OFF       = -0.48;
const SOCK_X_OFF       = 0.92;

const TUNNEL_Z_START   = -38.0;
const TUNNEL_Z_END     = -66.0;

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
heroPointA.position.set(0.92, 3.8, 1.4);
scene.add(heroPointA);

const heroPointLab = new THREE.PointLight('#6ce4ff', 2.8, 18, 1.4);
heroPointLab.position.set(0, 4.2, LAB_Z + 3.2);
scene.add(heroPointLab);

const tunnelLight = new THREE.PointLight('#ffbb44', 4.6, 22, 1.3);
tunnelLight.position.set(0, 0, -52);
scene.add(tunnelLight);

// ==================== SHARED LIVING CAT HELPERS (CONTACT SHADOWS + BLINKS!) ====================
const contactShadowTex = makeCanvasTex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(12, 22, 38, 0.42)');
  gr.addColorStop(0.62, 'rgba(12, 22, 38, 0.18)');
  gr.addColorStop(1, 'rgba(12, 22, 38, 0.0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});

function makeContactShadow(radius = 0.68) {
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
  // Exact local coordinates of Purrfect Harvest voxel eyes in glTF Y-up space!
  // Blender (x = +-0.27, y = -0.594, z = 0.92) -> glTF Y-up (x = +-0.27, y = 0.92, z = +0.625)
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

function makeFloorHalo(colorHex, radius = 0.68) {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(radius - 0.09, radius, 36),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.014;
  return m;
}

const lineupSpots = [
  { x: -1.05, z:  0.95, ry:  0.18, isGirl: false },
  { x: -1.55, z: -0.55, ry:  0.26, isGirl: false },
  { x:  0.00, z: -1.45, ry:  0.00, isGirl: false },
  { x:  1.55, z: -0.55, ry: -0.26, isGirl: false },
  { x:  0.92, z:  1.05, ry: -0.16, isGirl: true  },
];
const lineupHalos = lineupSpots.map((sp) => {
  const h = makeFloorHalo(sp.isGirl ? '#ffbe2e' : '#32a8ff', sp.isGirl ? 0.74 : 0.66);
  h.position.set(sp.x, 0.014, sp.z);
  worldA.add(h);
  return h;
});
const studioShadows = lineupSpots.map((sp) => {
  const s = makeContactShadow(0.68);
  s.position.set(sp.x, 0.006, sp.z);
  worldA.add(s);
  return s;
});
const dadShadow = makeContactShadow(0.76);
const calicoShadow = makeContactShadow(0.68);
dadShadow.visible = calicoShadow.visible = false;
worldA.add(dadShadow, calicoShadow);

// 3D Translucent Acrylic Stat Pillars (80% Male vs 20% Female!)
function makeStatPillar(labelPct, colorHex, maxH) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.08, 0.62),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.22, metalness: 0.15 })
  );
  base.position.y = 0.04;
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, maxH, 0.46),
    new THREE.MeshStandardMaterial({
      color: colorHex, emissive: colorHex, emissiveIntensity: 0.35,
      roughness: 0.16, metalness: 0.18, transparent: true, opacity: 0.88,
    })
  );
  bar.position.y = 0.08 + maxH * 0.5;
  const lblTex = makeCanvasTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = colorHex; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 76px "Arial Black", Impact, sans-serif';
    ctx.fillText(labelPct, w / 2, h / 2);
  });
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.34),
    new THREE.MeshBasicMaterial({ map: lblTex })
  );
  plaque.position.set(0, 0.08 + maxH + 0.24, 0.0);
  g.add(base, bar, plaque);
  g.userData = { bar, plaque, maxH };
  g.visible = false;
  return g;
}
const statBar80 = makeStatPillar('80%', '#2a9dff', 2.40);
statBar80.position.set(-1.35, 0, -2.55);
const statBar20 = makeStatPillar('20%', '#ffae22', 0.68);
statBar20.position.set(+1.35, 0, -2.55);
worldA.add(statBar80, statBar20);

// Macro Orange Keratin Fur-Strand Cluster for seamless Zack D. Films forehead fur dive!
const furTuftGroup = new THREE.Group();
furTuftGroup.name = 'MacroFurTuft';
const furStrandMat = new THREE.MeshStandardMaterial({
  color: '#f59838', emissive: '#c85808', emissiveIntensity: 0.32,
  roughness: 0.28, metalness: 0.12,
});
for (let i = 0; i < 18; i++) {
  const ang = (i / 18) * Math.PI * 2;
  const rad = 0.07 + hash1(i * 11) * 0.14;
  const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.022, 0.38, 8), furStrandMat);
  strand.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad, 0.12);
  strand.rotation.set(Math.PI / 2 + Math.sin(ang) * 0.24, 0, -Math.cos(ang) * 0.24);
  furTuftGroup.add(strand);
}
furTuftGroup.position.set(0.92, 0.94, 1.48);
furTuftGroup.visible = false;
worldA.add(furTuftGroup);

// Glowing Curved 3D Golden Inheritance Arc connecting Orange Dad -> Rare Orange Daughter!
const dadArcCurve = new THREE.QuadraticBezierCurve3(
  new THREE.Vector3(+0.86, 1.25, 0.42),
  new THREE.Vector3( 0.02, 2.28, 0.48),
  new THREE.Vector3(-0.82, 1.18, 0.55)
);
const dadLinkArc = new THREE.Mesh(
  new THREE.TubeGeometry(dadArcCurve, 32, 0.036, 12, false),
  new THREE.MeshBasicMaterial({ color: '#ffcb42', transparent: true, opacity: 0.88 })
);
dadLinkArc.visible = false;
dadLinkArc.name = 'DadInheritanceArc';
worldA.add(dadLinkArc);

const girlSpotRay = createVolumetricGodRay({
  topRadius: 0.34, bottomRadius: 1.55, height: 6.2,
  color: '#ffe078', intensity: 0.34,
  position: [0.92, 3.1, 1.05], rotation: [0, 0, 0],
});
girlSpotRay.mesh.visible = false;
worldA.add(girlSpotRay.mesh);

const studioSparkles = createInstancedParticleField({
  preset: 'dustMotes', count: 95,
  bounds: { x: 8, y: 5, z: 7 }, origin: [0, 2.4, 0],
});
worldA.add(studioSparkles.mesh);

// ==================== WORLD B: MICROSCOPIC ORANGE HAIR-FOLLICLE TUNNEL ====================
const worldB = new THREE.Group();
worldB.name = 'WorldB_HairTunnel';
scene.add(worldB);

const tunnelBackdrop = new THREE.Mesh(
  new THREE.CylinderGeometry(3.8, 3.8, 36, 24, 1, true),
  new THREE.MeshBasicMaterial({ color: '#4d1f04', side: THREE.BackSide })
);
tunnelBackdrop.rotation.x = Math.PI / 2;
tunnelBackdrop.position.set(0, 0, -52);
tunnelBackdrop.name = 'TunnelBack';
worldB.add(tunnelBackdrop);

// Translucent Glowing Cellular Lipid Membrane Ring at the follicle exit!
const lipidMembrane = new THREE.Mesh(
  new THREE.TorusGeometry(2.15, 0.24, 20, 48),
  new THREE.MeshStandardMaterial({
    color: '#6ce8ff', emissive: '#38c8ff', emissiveIntensity: 1.25,
    roughness: 0.14, transparent: true, opacity: 0.86,
  })
);
lipidMembrane.position.set(0, 0, -67.4);
lipidMembrane.name = 'LipidMembraneRing';
worldB.add(lipidMembrane);

const portalAperture = new THREE.Mesh(
  new THREE.CircleGeometry(2.15, 32),
  new THREE.MeshBasicMaterial({ color: '#e6faff', transparent: true, opacity: 0.88 })
);
portalAperture.position.set(0, 0, -68.0);
worldB.add(portalAperture);

const tunnelMotes = createInstancedParticleField({
  preset: 'embers', count: 165,
  bounds: { x: 2.8, y: 2.8, z: 28 }, origin: [0, 0, -52],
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

// Ambient cellular bubbles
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

// Diegetic 3D Floating Acrylic Chromosome & Socket Badges
function makeDiegeticBadge(txt, bgCol, fgCol = '#ffffff', w = 0.62, h = 0.38, fontPx = 90) {
  const tex = makeCanvasTex(256, 160, (g, cw, ch) => {
    g.fillStyle = bgCol;
    g.beginPath(); g.roundRect(8, 8, cw - 16, ch - 16, 26); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.72)'; g.lineWidth = 8; g.stroke();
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
  new THREE.TorusGeometry(1.72, 0.032, 16, 64),
  new THREE.MeshStandardMaterial({ color: '#74e8ff', emissive: '#38d4ff', emissiveIntensity: 1.1, roughness: 0.15 })
);
geneHaloRing.position.set(ST_GENE_X, 2.05, LAB_Z - 0.35);
worldC.add(geneHaloRing);

const badgeGeneX = makeDiegeticBadge('X', '#e87810', '#fff8e0', 0.56, 0.36, 94);
badgeGeneX.position.set(ST_GENE_X - 0.56, 0.86, LAB_Z + 0.15);
const badgeGeneY = makeDiegeticBadge('Y', '#2888e8', '#e6f6ff', 0.56, 0.36, 94);
badgeGeneY.position.set(ST_GENE_X + 0.62, 1.12, LAB_Z + 0.15);
worldC.add(badgeGeneX, badgeGeneY);

const badgeMaleXY   = makeDiegeticBadge('X Y', '#1c78d8', '#ffffff', 0.78, 0.38, 86);
badgeMaleXY.position.set(ST_MALE_X, 0.22, LAB_Z + 1.34);
const badgeCalicoXX = makeDiegeticBadge('X X', '#6a48c8', '#ffffff', 0.78, 0.38, 86);
badgeCalicoXX.position.set(ST_CALICO_X, 0.22, LAB_Z + 1.34);
const badgeDoubleXX = makeDiegeticBadge('X X', '#e88212', '#fff7d4', 0.78, 0.38, 86);
badgeDoubleXX.position.set(ST_DOUBLE_X, 0.22, LAB_Z + 1.34);

// Clean diegetic MOM / DAD socket collars above Station 4's twin locks!
const badgeMomLock = makeDiegeticBadge('MOM', '#e85896', '#ffffff', 0.68, 0.30, 74);
badgeMomLock.position.set(ST_DOUBLE_X - SOCK_X_OFF, SOCK_Y + 0.72, LAB_Z + SOCK_Z_OFF + 0.08);
const badgeDadLock = makeDiegeticBadge('DAD', '#2688e8', '#ffffff', 0.68, 0.30, 74);
badgeDadLock.position.set(ST_DOUBLE_X + SOCK_X_OFF, SOCK_Y + 0.72, LAB_Z + SOCK_Z_OFF + 0.08);
badgeMomLock.visible = badgeDadLock.visible = false;
worldC.add(badgeMaleXY, badgeCalicoXX, badgeDoubleXX, badgeMomLock, badgeDadLock);

// Grounded contact shadows on all 3 lab turntables
for (const px of [ST_MALE_X, ST_CALICO_X, ST_DOUBLE_X]) {
  const s = makeContactShadow(0.72);
  s.position.set(px, PED_TOP_Y + 0.008, LAB_Z);
  worldC.add(s);
}

// TRUE ZACK D. FILMS FRESNEL X-RAY CUTAWAY MATERIAL & ROTATING INTERNAL 3D DOUBLE-HELIX DNA CORE!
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
const dnaMatA = new THREE.MeshBasicMaterial({ color: '#ffae2e' });
const dnaMatB = new THREE.MeshBasicMaterial({ color: '#58e8ff' });
const dnaRungMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
for (let i = 0; i < 12; i++) {
  const ang = i * 0.62;
  const yy = (i - 5.5) * 0.068;
  const r = 0.16;
  const sA = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), dnaMatA);
  sA.position.set(Math.cos(ang) * r, yy, Math.sin(ang) * r);
  const sB = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), dnaMatB);
  sB.position.set(-Math.cos(ang) * r, yy, -Math.sin(ang) * r);
  const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, r * 2, 6), dnaRungMat);
  rung.position.set(0, yy, 0);
  rung.rotation.set(0, -ang, Math.PI / 2);
  maleDnaCore.add(sA, sB, rung);
}
maleDnaCore.position.set(ST_MALE_X, PED_TOP_Y + 0.72, LAB_Z);
maleDnaCore.visible = false;
worldC.add(maleDnaCore);

// Glowing Real-Time 3D Transformation Scan Rings & Opposing Calico Energy Walls!
function makeScanRing(colorHex) {
  const m = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.048, 16, 48),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 })
  );
  m.rotation.x = Math.PI / 2;
  m.visible = false;
  m.name = 'MorphScanRing';
  return m;
}
const scanRingMale   = makeScanRing('#ffaa28');
const scanRingDouble = makeScanRing('#ffdc48');

// Vertical opposing clash energy sheets for Left (Charcoal-Violet X^b) vs Right (Orange X^O) Calico collision!
function makeClashWall(colorHex) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 1.85),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.52, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  m.rotation.y = Math.PI / 2;
  m.visible = false;
  m.name = 'CalicoClashWall';
  return m;
}
const clashWallLeft  = makeClashWall('#8e6aff');
const clashWallRight = makeClashWall('#ff9618');
worldC.add(scanRingMale, scanRingDouble, clashWallLeft, clashWallRight);

// v12 GLSL Shaders & Single-Draw-Call Particle Swarms
const labGodRay = createVolumetricGodRay({
  topRadius: 0.45, bottomRadius: 2.3, height: 7.4,
  color: '#88e8ff', intensity: 0.24,
  position: [ST_GENE_X, 4.4, LAB_Z], rotation: [0, 0, 0],
});
worldC.add(labGodRay.mesh);

const ribbonOrangeL = createEnergyRibbonVFX({ radiusTop: 0.22, radiusBottom: 0.42, height: 1.45, colorA: '#ff9618', colorB: '#fff0a8', opacity: 0.90 });
const ribbonOrangeR = createEnergyRibbonVFX({ radiusTop: 0.22, radiusBottom: 0.42, height: 1.45, colorA: '#ffbe30', colorB: '#ffffff', opacity: 0.90 });
const ribbonBlackR  = createEnergyRibbonVFX({ radiusTop: 0.22, radiusBottom: 0.42, height: 1.45, colorA: '#7a58ff', colorB: '#d8ccff', opacity: 0.88 });
ribbonOrangeL.mesh.visible = ribbonOrangeR.mesh.visible = ribbonBlackR.mesh.visible = false;
worldC.add(ribbonOrangeL.mesh, ribbonOrangeR.mesh, ribbonBlackR.mesh);

const shockGold   = createShockwaveRingVFX({ coreColor: '#fffbe0', edgeColor: '#ffaa20', maxScale: 5.2 });
const shockCalico = createShockwaveRingVFX({ coreColor: '#ffffff', edgeColor: '#b07eff', maxScale: 4.6 });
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

// Clipping planes per station
const clipMaleTarget   = new THREE.Plane(new THREE.Vector3(0,  1, 0), -10);
const clipMaleBlank    = new THREE.Plane(new THREE.Vector3(0, -1, 0),  10);
const clipDoubleTarget = new THREE.Plane(new THREE.Vector3(0,  1, 0), -10);
const clipDoubleBlank  = new THREE.Plane(new THREE.Vector3(0, -1, 0),  10);

// Opposing Left-vs-Right Horizontal Clash Clipping Planes for Station 3 (Lucky Calico!)
const clipCalicoBlankL = new THREE.Plane(new THREE.Vector3( 1, 0, 0), 0); // keeps x >= leftWall
const clipCalicoBlankR = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0); // keeps x <= rightWall
const clipCalicoHalfL  = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0); // keeps x <= leftWall (Charcoal side!)
const clipCalicoHalfR  = new THREE.Plane(new THREE.Vector3( 1, 0, 0), 0); // keeps x >= rightWall (Orange side!)

// ==================== SCENE OBJECT REFERENCES ====================
let syncData = null, voWords = [];
const studioCats = [];
let studioDadCat = null, studioCalicoCat = null, studioMiniX = null;
const tunnelRings = [];

let heroXOrange = null, heroYStub = null;
let pedMale = null, maleBlankCat = null, maleOrangeCat = null, maleXRayShell = null, maleXOrange = null, maleYStub = null;
let pedCalico = null, calicoBlankCat = null, calicoLeftCat = null, calicoRightCat = null, calicoXOrange = null, calicoXBlack = null;
let pedDouble = null, doubleBlankCat = null, doubleTargetCat = null, doubleXMom = null, doubleXDad = null, doubleEjectBlack = null;

// ==================== ACTIVE FRAME STATE ====================
let activeSubjectPos = new THREE.Vector3(0, 1.0, 0);
let activeWhipStrength = 0.0;
let activeFlashWhite = 0.0;
let activeVignette = 0.0;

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
    const waveY = lerp(PED_TOP_Y + 1.82, PED_TOP_Y - 0.04, easeIO(morphU));
    clipTarget.constant = -waveY;
    clipBlank.constant  = +waveY;
    blankObj.visible = true;
    targetObj.visible = true;
    setModelClipPlanes(blankObj, [clipBlank]);
    setModelClipPlanes(targetObj, [clipTarget]);
    if (scanRing) {
      scanRing.visible = true;
      scanRing.position.set(x, waveY, z);
      scanRing.scale.setScalar(0.92 + 0.14 * Math.sin(morphU * Math.PI));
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
    calicoRightCat.visible = false; // single unified full Calico mesh once collision finishes!
    setModelClipPlanes(calicoLeftCat, []);
    clashWallLeft.visible = clashWallRight.visible = false;
  } else {
    // Sweep BOTH sides inward from +-0.68m to center 0.0m so Charcoal & Orange physically collide!
    const halfGap = lerp(0.68, 0.0, easeIO(morphU));
    const leftWall  = ST_CALICO_X - halfGap;
    const rightWall = ST_CALICO_X + halfGap;
    clipCalicoBlankL.constant = -leftWall;   // x >= leftWall
    clipCalicoBlankR.constant = +rightWall;  // x <= rightWall
    clipCalicoHalfL.constant  = +leftWall;   // x <= leftWall (Left Charcoal half!)
    clipCalicoHalfR.constant  = -rightWall;  // x >= rightWall (Right Orange half!)

    calicoBlankCat.visible = true;
    calicoLeftCat.visible  = true;
    calicoRightCat.visible = true;
    setModelClipPlanes(calicoBlankCat, [clipCalicoBlankL, clipCalicoBlankR]);
    setModelClipPlanes(calicoLeftCat,  [clipCalicoHalfL]);
    setModelClipPlanes(calicoRightCat, [clipCalicoHalfR]);

    clashWallLeft.visible = clashWallRight.visible = true;
    clashWallLeft.position.set(leftWall,  PED_TOP_Y + 0.88, LAB_Z);
    clashWallRight.position.set(rightWall, PED_TOP_Y + 0.88, LAB_Z);
  }
}

function setWorldAtmosphere(mode, goldBoost = 0) {
  if (mode === 'studio') {
    scene.background.set('#dfe8f4');
    fog.color.set('#dfe8f4');
    fog.density = 0.0075;
    hemiLight.color.set('#ffffff');
    hemiLight.groundColor.set('#d2dce8');
    hemiLight.intensity = 0.94;
    keyLight.position.set(6.5, 11.5, 8.5);
    keyLight.intensity = 1.24;
    renderer.toneMappingExposure = 0.97;
  } else if (mode === 'tunnel') {
    scene.background.set('#401802');
    fog.color.set('#582406');
    fog.density = 0.026;
    hemiLight.color.set('#ffdf9e');
    hemiLight.groundColor.set('#522004');
    hemiLight.intensity = 0.85;
    keyLight.intensity = 0.70;
    renderer.toneMappingExposure = 1.04;
  } else {
    scene.background.set('#144262');
    fog.color.set('#184c6e');
    fog.density = 0.009;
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

  activeWhipStrength = 0.0;
  activeFlashWhite = 0.0;
  activeVignette = 0.0;
  camera.fov = 50;
  let camRoll = 0.0;

  girlSpotRay.mesh.visible = false;
  statBar80.visible = statBar20.visible = false;
  furTuftGroup.visible = false;
  dadLinkArc.visible = false;
  studioDadCat.visible = studioCalicoCat.visible = studioMiniX.visible = false;
  dadShadow.visible = calicoShadow.visible = false;
  badgeMomLock.visible = badgeDadLock.visible = false;
  maleXRayShell.visible = maleDnaCore.visible = false;
  doubleEjectBlack.visible = false;
  ribbonOrangeL.mesh.visible = ribbonOrangeR.mesh.visible = ribbonBlackR.mesh.visible = false;
  shockGold.mesh.visible = shockCalico.mesh.visible = false;
  scanRingMale.visible = scanRingDouble.visible = false;
  clashWallLeft.visible = clashWallRight.visible = false;
  doubleConfetti.mesh.visible = false;
  labGodRay.mesh.visible = false;

  // Reset studio lineup cats & contact shadows
  for (let i = 0; i < studioCats.length; i++) {
    const sp = lineupSpots[i];
    const cat = studioCats[i];
    cat.visible = true;
    cat.position.set(sp.x, 0, sp.z);
    cat.rotation.set(0, sp.ry + Math.sin(t * 1.8 + i * 1.3) * 0.05, Math.sin(t * 1.4 + i) * 0.025);
    applyCatBounce(cat, CAT_SCALE_STUDIO, Math.sin(t * 3.1 + i * 1.1) * 0.018, 0, 0);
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
  lipidMembrane.rotation.z = t * 0.85;

  let camPos = new THREE.Vector3(0, 2.8, 6.2);
  let camLook = new THREE.Vector3(0, 0.9, 0.0);

  // =========================================================================
  // BEAT 0: SUNLIT 5-CAT LINEUP HOOK (0.0 -> t_dive)
  // =========================================================================
  if (t < S.t_dive) {
    setWorldAtmosphere('studio');

    for (let i = 0; i < 4; i++) {
      const popT = 2.55 + i * 0.42;
      const pu = clamp((t - popT) / 0.45);
      if (t >= popT) {
        lineupHalos[i].material.opacity = smoothstep(0, 0.25, pu) * 0.88;
        const hop = Math.sin(clamp(pu * 1.4) * Math.PI) * 0.32;
        applyCatBounce(studioCats[i], CAT_SCALE_STUDIO, Math.sin(clamp(pu * 1.4) * Math.PI) * 0.10, hop, 0);
      }
    }

    const girlT = S.t_hook_girl - 0.85;
    const gu = clamp((t - girlT) / 0.65);
    if (t >= girlT) {
      lineupHalos[4].material.opacity = smoothstep(0, 0.22, gu) * 0.95;
      const hop = Math.sin(clamp(gu * 1.35) * Math.PI) * 0.40;
      applyCatBounce(studioCats[4], CAT_SCALE_STUDIO * 1.06, Math.sin(clamp(gu * 1.35) * Math.PI) * 0.12, hop, 0);
      studioCats[4].rotation.z = Math.sin(gu * Math.PI) * 0.08;
      girlSpotRay.mesh.visible = true;
      girlSpotRay.mesh.position.set(0.92, 3.1, 1.05);
      girlSpotRay.update(t);
    }

    if (t < girlT) {
      const cu = easeIO(t / Math.max(0.1, girlT));
      camPos.set(lerp(-1.15, 0.25, cu), lerp(4.15, 2.35, cu), lerp(5.45, 5.25, cu));
      camLook.set(0.0, lerp(0.55, 0.82, cu), 0.12);
      activeSubjectPos.set(0.0, 0.85, 0.25);
    } else {
      const zu = springSnap(clamp((t - girlT) / 0.72));
      camPos.set(lerp(0.25, 0.95, zu), lerp(2.35, 1.32, zu), lerp(5.25, 3.05, zu));
      camLook.set(lerp(0.0, 0.92, zu), lerp(0.82, 0.84, zu), lerp(0.12, 1.05, zu));
      camRoll = (1.0 - zu) * 0.06;
      camera.fov = lerp(50, 44, zu);
      activeSubjectPos.set(0.92, 0.85, 1.05);
    }
  }

  // =========================================================================
  // BEAT 1: 80% vs 20% ORBIT -> MACRO FUR-TUFT DIVE -> HAIR FOLLICLE TUNNEL! (t_dive -> t_gene)
  // =========================================================================
  else if (t < S.t_gene) {
    const tZoomStart = S.t_dive_zoom - 0.15;
    const tTunnelIn  = tZoomStart + 0.72;

    if (t < tTunnelIn) {
      setWorldAtmosphere('studio');
      const su = easeOut(clamp((t - S.t_dive) / 0.65));
      for (const st of [statBar80, statBar20]) {
        st.visible = true;
        const h = Math.max(0.05, st.userData.maxH * su);
        st.userData.bar.scale.y = su;
        st.userData.bar.position.y = 0.08 + h * 0.5;
        st.userData.plaque.position.y = 0.08 + h + 0.24;
      }
      for (let i = 0; i < 4; i++) lineupHalos[i].material.opacity = 0.78;
      lineupHalos[4].material.opacity = 0.95;
      girlSpotRay.mesh.visible = true;
      girlSpotRay.mesh.position.set(0.92, 3.1, 1.05);
      girlSpotRay.update(t);

      if (t < tZoomStart) {
        const ou = (t - S.t_dive) / Math.max(0.1, tZoomStart - S.t_dive);
        camPos.set(lerp(-0.65, 0.85, easeIO(ou)), lerp(2.45, 1.95, easeIO(ou)), lerp(5.45, 4.65, easeIO(ou)));
        camLook.set(lerp(0.0, 0.65, ou), lerp(1.05, 0.95, ou), lerp(-0.55, 0.65, ou));
        activeSubjectPos.set(0.0, 1.0, 0.0);
      } else {
        // Speed-ramp macro dive directly into blooming golden fur-strand cluster on forehead!
        const du = clamp((t - tZoomStart) / Math.max(0.1, tTunnelIn - tZoomStart));
        const acc = easeIn(du);
        furTuftGroup.visible = du > 0.25;
        furTuftGroup.scale.setScalar(0.35 + du * 1.15);
        furTuftGroup.rotation.z = du * 0.6;
        camPos.set(lerp(0.85, 0.92, acc), lerp(1.95, 0.95, acc), lerp(4.65, 1.62, acc));
        camLook.set(0.92, 0.94, 1.05);
        camera.fov = lerp(50, 74, acc);
        activeFlashWhite = smoothstep(0.76, 1.0, du) * 0.88;
        activeSubjectPos.set(0.92, 0.94, 1.05);
      }
    } else {
      // WORLD B: Spinning Keratin Hair-Follicle Tunnel -> Lipid Membrane Burst!
      setWorldAtmosphere('tunnel');
      const tu = clamp((t - tTunnelIn) / Math.max(0.1, S.t_gene - tTunnelIn));
      tunnelMotes.update(t * 2.4);
      for (let i = 0; i < tunnelRings.length; i++) {
        tunnelRings[i].rotation.z = t * 0.44 * (i % 2 === 0 ? 1 : -1);
      }
      const cz = lerp(TUNNEL_Z_START, TUNNEL_Z_END + 1.8, easeIO(tu));
      camPos.set(Math.sin(tu * Math.PI * 2) * 0.14, Math.cos(tu * Math.PI * 2) * 0.10, cz);
      camLook.set(0, 0, cz - 10.0);
      tunnelLight.position.set(0, 0, cz - 4.5);
      camRoll = tu * 0.65;
      camera.fov = lerp(70, 56, tu);
      activeVignette = 0.40;
      activeFlashWhite = smoothstep(0.14, 0.0, tu) * 0.45 + smoothstep(0.86, 1.0, tu) * 0.92;
      activeSubjectPos.set(0, 0, cz - 8.0);
    }
  }

  // =========================================================================
  // BEAT 2: CELLULAR CHAMBER — HERO ORANGE X vs TINY BLUE Y! (t_gene -> t_male)
  // =========================================================================
  else if (t < S.t_male) {
    setWorldAtmosphere('lab', 0.12);
    labGodRay.mesh.visible = true;
    labGodRay.mesh.position.set(ST_GENE_X, 4.4, LAB_Z);
    labGodRay.update(t);
    heroPointLab.position.set(ST_GENE_X, 3.8, LAB_Z + 3.0);

    const u = (t - S.t_gene) / Math.max(0.1, S.t_male - S.t_gene);
    const focusU = smoothstep(S.t_gene_x - 0.35, S.t_gene_x + 0.55, t);

    heroXOrange.visible = true;
    heroXOrange.position.set(ST_GENE_X - 0.54, 1.24 + Math.sin(t * 2.2) * 0.08, LAB_Z);
    heroXOrange.rotation.set(0.08 * Math.sin(t * 1.4), t * 0.65, 0);
    heroXOrange.scale.setScalar(1.02 + focusU * 0.14);

    heroYStub.visible = true;
    heroYStub.position.set(ST_GENE_X + 0.64, 1.56 + Math.cos(t * 2.0) * 0.08 - focusU * 0.15, LAB_Z);
    heroYStub.rotation.set(-0.08 * Math.cos(t * 1.3), -t * 0.72, 0);
    heroYStub.scale.setScalar(1.02 - focusU * 0.12);

    if (t >= S.t_gene_x - 0.10) {
      shockGold.mesh.position.set(ST_GENE_X - 0.54, 2.38, LAB_Z);
      shockGold.mesh.rotation.set(0, 0, 0);
      shockGold.update(t, S.t_gene_x - 0.05, 0.75);
    }

    activeFlashWhite = smoothstep(0.12, 0.0, u) * 0.85;
    const whipOut = easeIn(clamp((t - (S.t_male - 0.22)) / 0.22));
    activeWhipStrength = Math.sin(whipOut * Math.PI) * 0.92;

    const ang = lerp(-0.35, 0.22, easeIO(u));
    camPos.set(
      ST_GENE_X + Math.sin(ang) * lerp(4.1, 2.45, focusU) + whipOut * 5.8,
      lerp(2.25, 2.42, focusU),
      LAB_Z + Math.cos(ang) * lerp(4.3, 2.65, focusU)
    );
    camLook.set(lerp(ST_GENE_X + 0.04, ST_GENE_X - 0.44, focusU) + whipOut * 4.5, lerp(1.92, 2.32, focusU), LAB_Z);
    camera.fov = lerp(50, 44, focusU) + whipOut * 9;
    activeSubjectPos.set(lerp(ST_GENE_X, ST_GENE_X - 0.52, focusU), 2.05, LAB_Z);
  }

  // =========================================================================
  // BEAT 3: MALE CAT (XY) FRESNEL X-RAY CUTAWAY + DNA CORE -> 1 ORANGE X COAT WAVE!
  // =========================================================================
  else if (t < S.t_female_calico) {
    setWorldAtmosphere('lab', 0.18);
    heroPointLab.position.set(ST_MALE_X, 3.8, LAB_Z + 3.2);
    shockGold.mesh.rotation.set(-Math.PI / 2, 0, 0);

    const u = (t - S.t_male) / Math.max(0.1, S.t_female_calico - S.t_male);
    const lockT = S.t_male + 3.45;
    const lockSnap = springSnap(clamp((t - (lockT - 0.55)) / 0.65));
    const morphU = clamp((t - (lockT + 0.10)) / 1.45);

    maleYStub.visible = true;
    maleYStub.position.set(ST_MALE_X + SOCK_X_OFF, SOCK_Y - 0.28 + Math.sin(t * 2.5) * 0.03, LAB_Z + SOCK_Z_OFF + 0.08);
    maleYStub.rotation.set(0, Math.sin(t * 1.4) * 0.25, 0);
    maleYStub.scale.setScalar(0.56);

    maleXOrange.visible = true;
    maleXOrange.position.set(
      ST_MALE_X - SOCK_X_OFF,
      lerp(SOCK_Y + 2.6, SOCK_Y - 0.44, lockSnap),
      LAB_Z + SOCK_Z_OFF + 0.08
    );
    maleXOrange.rotation.set(0, (1.0 - lockSnap) * Math.PI * 1.5 + Math.sin(t * 1.8) * 0.18, 0);
    maleXOrange.scale.setScalar(0.52);

    // TRUE ZACK D. FILMS TRANSLUCENT FRESNEL X-RAY CUTAWAY + ROTATING 3D DNA CORE!
    const xrayU = smoothstep(0.06, 0.16, u) * (1.0 - smoothstep(0.30, 0.39, u));
    if (xrayU > 0.02) {
      xrayFresnelMat.uniforms.uTime.value = t;
      xrayFresnelMat.uniforms.uAlpha.value = xrayU * 0.95;
      maleXRayShell.visible = true;
      maleXRayShell.position.set(ST_MALE_X, PED_TOP_Y, LAB_Z);
      maleXRayShell.scale.setScalar(CAT_SCALE_LAB * 1.03);
      maleDnaCore.visible = true;
      maleDnaCore.position.set(ST_MALE_X, PED_TOP_Y + 0.72, LAB_Z);
      maleDnaCore.rotation.y = t * 2.8;
      maleDnaCore.scale.setScalar(0.85 + 0.15 * xrayU);
      setModelOpacity(maleBlankCat, 1.0 - xrayU * 0.72);
    } else {
      setModelOpacity(maleBlankCat, 1.0);
    }

    applyVerticalCoatWave(maleBlankCat, maleOrangeCat, clipMaleBlank, clipMaleTarget, scanRingMale, ST_MALE_X, LAB_Z, morphU);

    const hopU = clamp((t - (lockT + 1.55)) / 0.55);
    const hopH = hopU > 0 && hopU < 1 ? Math.sin(hopU * Math.PI) * 0.30 : 0;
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

    const orbitA = lerp(-0.34, 0.36, easeIO(u));
    camPos.set(
      ST_MALE_X + Math.sin(orbitA) * 4.45 - whipIn * 4.8 + whipOut * 5.2,
      lerp(1.95, 1.72, u),
      LAB_Z + Math.cos(orbitA) * 4.45
    );
    camLook.set(ST_MALE_X - whipIn * 2.2 + whipOut * 3.6, 1.44, LAB_Z - 0.10);
    camera.fov = 50 + (whipIn + whipOut) * 8;
    activeSubjectPos.set(ST_MALE_X, 1.42, LAB_Z);
  }

  // =========================================================================
  // BEAT 4: FEMALE CAT (XX) OPPOSING LEFT-VS-RIGHT CALICO CLASH! (t_female_calico -> t_drop_start)
  // =========================================================================
  else if (t < S.t_drop_start) {
    setWorldAtmosphere('lab', 0.08);
    heroPointLab.position.set(ST_CALICO_X, 3.8, LAB_Z + 3.2);
    shockCalico.mesh.rotation.set(-Math.PI / 2, 0, 0);

    const u = (t - S.t_female_calico) / Math.max(0.1, S.t_drop_start - S.t_female_calico);
    const lock1T = S.t_female_calico + 3.55;
    const lock2T = S.t_female_calico + 4.35;
    const s1 = springSnap(clamp((t - (lock1T - 0.55)) / 0.62));
    const s2 = springSnap(clamp((t - (lock2T - 0.55)) / 0.62));
    const morphU = clamp((t - (lock2T + 0.12)) / 1.45);

    // Note: Lucky Calico's Charcoal side is Left (-X) and Orange side is Right (+X)!
    // Place Obsidian Black X on Left Socket (-0.92) & Orange X on Right Socket (+0.92) so BOTH beams align with her exact coat sides!
    calicoXBlack.visible = true;
    calicoXBlack.position.set(ST_CALICO_X - SOCK_X_OFF, lerp(SOCK_Y + 2.7, SOCK_Y - 0.44, s2), LAB_Z + SOCK_Z_OFF + 0.08);
    calicoXBlack.rotation.set(0, -(1 - s2) * Math.PI - Math.sin(t * 1.9) * 0.16, 0);
    calicoXBlack.scale.setScalar(0.52);

    calicoXOrange.visible = true;
    calicoXOrange.position.set(ST_CALICO_X + SOCK_X_OFF, lerp(SOCK_Y + 2.7, SOCK_Y - 0.44, s1), LAB_Z + SOCK_Z_OFF + 0.08);
    calicoXOrange.rotation.set(0, (1 - s1) * Math.PI + Math.sin(t * 1.9) * 0.16, 0);
    calicoXOrange.scale.setScalar(0.52);

    // OPPOSING LEFT (CHARCOAL) vs RIGHT (ORANGE) ENERGY WALL COLLISION!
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
      shockCalico.update(t, lock2T + 1.35, 0.75);
    }

    const hopU = clamp((t - (lock2T + 1.60)) / 0.55);
    const hopH = hopU > 0 && hopU < 1 ? Math.sin(hopU * Math.PI) * 0.28 : 0;
    applyCatBounce(calicoLeftCat,  CAT_SCALE_LAB, Math.sin(t * 3.0) * 0.016, hopH, PED_TOP_Y);
    applyCatBounce(calicoRightCat, CAT_SCALE_LAB, Math.sin(t * 3.0) * 0.016, hopH, PED_TOP_Y);
    applyCatBounce(calicoBlankCat, CAT_SCALE_LAB, Math.sin(t * 3.0) * 0.016, 0, PED_TOP_Y);

    const whipIn = easeOut(clamp(1.0 - u / 0.035));
    activeWhipStrength = whipIn * 0.88;
    const orbitA = lerp(-0.42, 0.46, easeIO(u));
    const camR = lerp(4.55, 3.92, smoothstep(0.55, 0.90, u));
    camPos.set(ST_CALICO_X + Math.sin(orbitA) * camR - whipIn * 4.8, lerp(1.92, 1.64, u), LAB_Z + Math.cos(orbitA) * camR);
    camLook.set(ST_CALICO_X - whipIn * 2.2, lerp(1.48, 1.28, smoothstep(0.55, 0.92, u)), LAB_Z - 0.10);
    camera.fov = 50 + whipIn * 8;
    activeSubjectPos.set(ST_CALICO_X, 1.38, LAB_Z);
  }

  // =========================================================================
  // BEAT 5: EXACT 0.60s DEAD SILENCE — CONTINUOUS LOCK SWAP TO TWIN ORANGE X! (t_drop_start -> t_drop_end)
  // =========================================================================
  else if (t < S.t_drop_end) {
    setWorldAtmosphere('lab', 0.36);
    heroPointLab.position.set(ST_DOUBLE_X, 4.2, LAB_Z + 2.8);
    const u = (t - S.t_drop_start) / Math.max(0.05, S.t_drop_end - S.t_drop_start);

    // Obsidian Black X visibly ejects out to the left while TWO glowing Orange X keys hover poised!
    doubleEjectBlack.visible = u < 0.78;
    doubleEjectBlack.position.set(ST_DOUBLE_X - SOCK_X_OFF - easeIn(u) * 2.4, SOCK_Y - 0.44 + easeIn(u) * 0.8, LAB_Z + SOCK_Z_OFF + 0.06);
    doubleEjectBlack.rotation.set(0, 0, easeIn(u) * 1.4);
    doubleEjectBlack.scale.setScalar(0.50 * (1.0 - easeIn(u) * 0.5));

    doubleXMom.visible = true;
    doubleXMom.position.set(ST_DOUBLE_X - SOCK_X_OFF, lerp(SOCK_Y + 1.35, SOCK_Y + 0.48, easeOut(u)), LAB_Z + SOCK_Z_OFF + 0.10);
    doubleXMom.rotation.set(0, 0.14, 0);
    doubleXMom.scale.setScalar(0.56);

    doubleXDad.visible = true;
    doubleXDad.position.set(ST_DOUBLE_X + SOCK_X_OFF, SOCK_Y + 0.48, LAB_Z + SOCK_Z_OFF + 0.10);
    doubleXDad.rotation.set(0, -0.14, 0);
    doubleXDad.scale.setScalar(0.56);

    applyVerticalCoatWave(doubleBlankCat, doubleTargetCat, clipDoubleBlank, clipDoubleTarget, scanRingDouble, ST_DOUBLE_X, LAB_Z, 0.0);

    camPos.set(ST_DOUBLE_X, SOCK_Y + 0.82, LAB_Z + lerp(3.55, 2.78, easeOut(u)));
    camLook.set(ST_DOUBLE_X, SOCK_Y + 0.58, LAB_Z + SOCK_Z_OFF);
    camera.fov = lerp(48, 42, u);
    activeVignette = 0.24;
    activeSubjectPos.set(ST_DOUBLE_X, SOCK_Y + 0.58, LAB_Z + SOCK_Z_OFF);
  }

  // =========================================================================
  // BEAT 6: DOUBLE-LOCK REVEAL (MOM X^O + DAD X^O -> RARE ORANGE GIRL!) (t_double_lock -> t_stinger)
  // =========================================================================
  else if (t < S.t_stinger) {
    const u = (t - S.t_double_lock) / Math.max(0.1, S.t_stinger - S.t_double_lock);
    const l1 = springSnap(clamp((t - (S.t_double_lock + 0.06)) / 0.42));
    const l2 = springSnap(clamp((t - (S.t_double_lock + 0.34)) / 0.42));
    const morphU = clamp((t - (S.t_double_lock + 0.55)) / 1.45);

    setWorldAtmosphere('lab', 0.36 + smoothstep(0.05, 0.45, u) * 0.58);
    heroPointLab.position.set(ST_DOUBLE_X, 4.2, LAB_Z + 3.2);
    labGodRay.mesh.visible = true;
    labGodRay.mesh.position.set(ST_DOUBLE_X, 4.4, LAB_Z);
    labGodRay.update(t);

    // Diegetic MOM & DAD socket tabs appear cleanly above the twin locked orange X keys!
    badgeMomLock.visible = u > 0.28;
    badgeDadLock.visible = u > 0.52;
    if (badgeMomLock.visible) badgeMomLock.scale.setScalar(springSnap(clamp((u - 0.28) / 0.14)));
    if (badgeDadLock.visible) badgeDadLock.scale.setScalar(springSnap(clamp((u - 0.52) / 0.14)));

    doubleXMom.visible = true;
    doubleXMom.position.set(ST_DOUBLE_X - SOCK_X_OFF, lerp(SOCK_Y + 0.48, SOCK_Y - 0.44, l1), LAB_Z + SOCK_Z_OFF + 0.08);
    doubleXMom.rotation.set(0, Math.sin(t * 2.0) * 0.16, 0);
    doubleXMom.scale.setScalar(0.55);

    doubleXDad.visible = true;
    doubleXDad.position.set(ST_DOUBLE_X + SOCK_X_OFF, lerp(SOCK_Y + 0.48, SOCK_Y - 0.44, l2), LAB_Z + SOCK_Z_OFF + 0.08);
    doubleXDad.rotation.set(0, -Math.sin(t * 2.0) * 0.16, 0);
    doubleXDad.scale.setScalar(0.55);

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
    shockGold.update(t, S.t_double_lock + 0.48, 0.95);

    doubleConfetti.mesh.visible = u > 0.10;
    doubleConfetti.update(t);

    const hopU = clamp((t - (S.t_double_lock + 2.0)) / 0.60);
    const hopH = hopU > 0 && hopU < 1 ? Math.sin(hopU * Math.PI) * 0.42 : 0;
    applyCatBounce(doubleTargetCat, CAT_SCALE_LAB * 1.04, Math.sin(t * 3.4) * 0.022, hopH, PED_TOP_Y);
    applyCatBounce(doubleBlankCat,  CAT_SCALE_LAB, Math.sin(t * 3.0) * 0.015, 0, PED_TOP_Y);
    doubleTargetCat.rotation.z = Math.sin(t * 2.4) * 0.04;

    const pullU = easeOut(clamp(u / 0.55));
    const orbitA = lerp(0.0, -0.28, smoothstep(0.25, 0.92, u));
    const pullBack = smoothstep(S.t_stinger - 0.40, S.t_stinger, t);
    const dist = lerp(2.85, 4.65, pullU) - pullBack * 1.8;
    camPos.set(ST_DOUBLE_X + Math.sin(orbitA) * dist, lerp(SOCK_Y + 0.68, 1.86, pullU), LAB_Z + Math.cos(orbitA) * dist);
    camLook.set(ST_DOUBLE_X, lerp(SOCK_Y + 0.35, 1.54, pullU), LAB_Z - 0.10);
    camera.fov = lerp(42, 50, pullU) + pullBack * 16;
    activeFlashWhite = pullBack * 0.85;
    activeSubjectPos.set(ST_DOUBLE_X, 1.54, LAB_Z);
  }

  // =========================================================================
  // BEAT 7: REVERSE MACRO PULL-OUT -> GUARANTEED ORANGE DAD ARC & CALICO STINGER! (t_stinger -> end)
  // =========================================================================
  else {
    const tExitTunnel = S.t_stinger + 1.35;
    if (t < tExitTunnel) {
      setWorldAtmosphere('tunnel');
      const ru = clamp((t - S.t_stinger) / Math.max(0.1, tExitTunnel - S.t_stinger));
      tunnelMotes.update((100.0 - t) * 2.4);
      for (let i = 0; i < tunnelRings.length; i++) {
        tunnelRings[i].rotation.z = -t * 0.55 * (i % 2 === 0 ? 1 : -1);
      }
      const cz = lerp(TUNNEL_Z_END + 1.8, TUNNEL_Z_START, easeIO(ru));
      camPos.set(Math.sin(ru * Math.PI * 2) * 0.10, Math.cos(ru * Math.PI * 2) * 0.08, cz);
      camLook.set(0, 0, cz - 10.0);
      tunnelLight.position.set(0, 0, cz - 4.0);
      camRoll = (1.0 - ru) * 0.55;
      camera.fov = lerp(68, 52, ru);
      activeVignette = 0.36;
      activeFlashWhite = smoothstep(0.18, 0.0, ru) * 0.85 + smoothstep(0.84, 1.0, ru) * 0.90;
      activeSubjectPos.set(0, 0, cz - 8.0);
    } else {
      setWorldAtmosphere('studio');
      const fu = clamp((t - tExitTunnel) / Math.max(0.1, dur - tExitTunnel));
      activeFlashWhite = smoothstep(0.10, 0.0, fu) * 0.85;

      for (let i = 0; i < 4; i++) {
        studioCats[i].visible = false;
        studioShadows[i].visible = false;
        lineupHalos[i].material.opacity = 0.0;
      }

      const girl = studioCats[4];
      girl.visible = true;
      girl.position.set(-0.82, 0, 0.55);
      girl.rotation.set(0, 0.22 + Math.sin(t * 2.2) * 0.06, Math.sin(t * 2.0) * 0.035);
      applyCatBounce(girl, CAT_SCALE_STUDIO * 1.02, Math.sin(t * 3.4) * 0.02, 0, 0);
      studioShadows[4].visible = true;
      studioShadows[4].position.set(-0.82, 0.006, 0.55);
      lineupHalos[4].position.set(-0.82, 0.014, 0.55);
      lineupHalos[4].material.opacity = 0.92;

      studioDadCat.visible = true;
      studioDadCat.position.set(+0.86, 0, 0.42);
      studioDadCat.rotation.set(0, -0.24 + Math.sin(t * 1.8) * 0.05, 0);
      const dadHop = smoothstep(0.18, 0.34, fu) * (1.0 - smoothstep(0.34, 0.52, fu));
      applyCatBounce(studioDadCat, CAT_SCALE_STUDIO * 1.14, dadHop * 0.08 + Math.sin(t * 2.8) * 0.016, dadHop * 0.26, 0);
      dadShadow.visible = true;
      dadShadow.position.set(+0.86, 0.006, 0.42);

      // Glowing Curved Golden Inheritance Arc + Mini Orange X linking Orange Dad -> Rare Orange Girl!
      const arcShow = t < S.t_calico_stinger - 0.35;
      dadLinkArc.visible = arcShow && fu > 0.14;
      studioMiniX.visible = true;
      studioMiniX.position.set(0.02, 1.92 + Math.sin(t * 3.2) * 0.06, 0.48);
      studioMiniX.rotation.set(0, t * 1.2, 0);
      studioMiniX.scale.setScalar(0.38 * easeOut(clamp(fu * 3.5)));

      girlSpotRay.mesh.visible = true;
      girlSpotRay.mesh.position.set(0.0, 3.1, 0.5);
      girlSpotRay.update(t);

      // Finale Stinger: Lucky Calico pops cheerfully center-front!
      const calU = clamp((t - (S.t_calico_stinger - 0.35)) / 0.55);
      if (t >= S.t_calico_stinger - 0.35) {
        const popS = springSnap(calU);
        studioCalicoCat.visible = true;
        studioCalicoCat.position.set(0.0, 0, 1.78);
        studioCalicoCat.rotation.set(0, Math.sin(t * 2.6) * 0.10, Math.sin(t * 3.0) * 0.04);
        const calHop = Math.sin(clamp(calU * 1.3) * Math.PI) * 0.38;
        applyCatBounce(studioCalicoCat, CAT_SCALE_STUDIO * 1.02 * clamp(popS, 0.01, 1.12), calHop * 0.14, calHop, 0);
        calicoShadow.visible = true;
        calicoShadow.position.set(0.0, 0.006, 1.78);

        girl.position.set(-1.05, 0, -0.05);
        studioShadows[4].position.set(-1.05, 0.006, -0.05);
        lineupHalos[4].position.set(-1.05, 0.014, -0.05);
        studioDadCat.position.set(+1.05, 0, -0.05);
        dadShadow.position.set(+1.05, 0.006, -0.05);
        studioMiniX.position.set(0.0, 2.02 + Math.sin(t * 3.2) * 0.06, -0.05);
      }

      if (t < S.t_calico_stinger - 0.35) {
        const du = clamp((t - tExitTunnel) / Math.max(0.1, S.t_calico_stinger - 0.35 - tExitTunnel));
        camPos.set(lerp(-0.35, 0.25, easeIO(du)), lerp(1.55, 1.82, du), lerp(3.65, 4.45, easeOut(du)));
        camLook.set(0.02, 1.02, 0.45);
        activeSubjectPos.set(0.02, 1.02, 0.45);
      } else {
        const su = springSnap(calU);
        camPos.set(lerp(0.25, 0.0, su), lerp(1.82, 1.98, su), lerp(4.45, 5.20, su));
        camLook.set(0.0, 0.90, lerp(0.45, 0.95, su));
        activeSubjectPos.set(0.0, 0.90, 1.25);
      }
    }
  }

  camera.position.copy(camPos);
  camera.lookAt(camLook);
  if (Math.abs(camRoll) > 1e-4) camera.rotateZ(camRoll);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}

// ==================== 2D COMPOSITE (ZACK WHIP STREAKS + FLASH + CONTAINER-LESS KARAOKE CAPTIONS) ====================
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
    ctx.globalAlpha = clamp(activeFlashWhite, 0, 0.92);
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

  // Strictly inside 9:16 safe-zone above Shorts/Reels bottom 25% UI bar!
  const baseY = 1485;
  ctx.save();
  ctx.font = '900 68px "Arial Black", Impact, sans-serif';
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

// ==================== GATE 2 SIGHTLINE & GROUNDING AUDIT ====================
const _raycaster = new THREE.Raycaster();
const _rayDir = new THREE.Vector3();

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

  if (camera.position.z > -20) {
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

  const inTunnel = camera.position.z < -25 && camera.position.z > -80;
  if (!inTunnel) {
    const dist = camera.position.distanceTo(activeSubjectPos);
    if (dist > 0.45) {
      _rayDir.subVectors(activeSubjectPos, camera.position).normalize();
      _raycaster.set(camera.position, _rayDir);
      _raycaster.far = dist - 0.85;
      const hits = _raycaster.intersectObjects(scene.children, true);
      for (const h of hits) {
        if (!isWorldVisible(h.object)) continue;
        const nm = (h.object.name || '') + ' ' + (h.object.parent?.name || '');
        if (/Sky|Dome|Floor|GodRay|Ribbon|Shock|Instanced|Particle|Bubble|Scan|Cage|Badge|Halo|Cat|Chrom|Pedestal|Tunnel|Shadow|Fur|Arc|DNA|XRay|Clash|Lipid/i.test(nm)) continue;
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
    updateSceneAt(S.t_hook_girl + 0.2);
  } else if (mode === 'stat_80_20') {
    updateSceneAt(S.t_dive + 1.5);
  } else if (mode === 'hair_tunnel') {
    updateSceneAt(S.t_dive_zoom + 1.55);
  } else if (mode === 'chrom_x_y') {
    updateSceneAt(S.t_gene + 2.4);
  } else if (mode === 'male_xray_dna') {
    updateSceneAt(S.t_male + 2.1);
  } else if (mode === 'calico_clash_mid') {
    updateSceneAt(S.t_female_calico + 5.15);
  } else if (mode === 'calico_close') {
    updateSceneAt(S.t_drop_start - 1.2);
  } else if (mode === 'double_lock_hero') {
    updateSceneAt(S.t_double_lock + 4.8);
  } else if (mode === 'dad_arc_finale') {
    updateSceneAt(S.t_stinger + 3.8);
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
      xOrangeBase, xBlackBase, yStubBase, tunnelBase, pedBase,
    ] = await Promise.all([
      loadGlb(`${P}/cat_marmalade_male_v12.glb`),
      loadGlb(`${P}/cat_marmalade_female_v12.glb`),
      loadGlb(`${P}/cat_lucky_calico_v12.glb`),
      loadGlb(`${P}/cat_snowball_blank_v12.glb`),
      loadGlb(`${P}/bio_chromosome_x_orange_v12.glb`),
      loadGlb(`${P}/bio_chromosome_x_black_v12.glb`),
      loadGlb(`${P}/bio_chromosome_y_stub_v12.glb`),
      loadGlb(`${P}/bio_hair_follicle_tunnel_v12.glb`),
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

    // 2. World B: 4 Chained Hair-Follicle Tunnel Segments centered dead-on Y = 0.0!
    const tBox = new THREE.Box3().setFromObject(tunnelBase);
    const tCenter = tBox.getCenter(new THREE.Vector3());
    for (let i = 0; i < 4; i++) {
      const wrap = new THREE.Group();
      const seg = cloneWithOwnMaterials(tunnelBase, false, false);
      seg.position.set(-tCenter.x, -tCenter.y, -tCenter.z);
      wrap.add(seg);
      wrap.position.set(0, 0, -40.0 - i * 7.2);
      wrap.name = `TunnelRing_${i}`;
      worldB.add(wrap);
      tunnelRings.push(wrap);
    }

    // 3. World C — Station 1: Hero Orange X vs Stubby Blue Y!
    heroXOrange = cloneWithOwnMaterials(xOrangeBase);
    heroXOrange.name = 'Chrom_HeroX';
    applyAnimeRimLight(heroXOrange, { color: '#ffde78', intensity: 0.34, power: 2.6 });
    worldC.add(heroXOrange);

    heroYStub = cloneWithOwnMaterials(yStubBase);
    heroYStub.name = 'Chrom_HeroY';
    applyAnimeRimLight(heroYStub, { color: '#78e0ff', intensity: 0.32, power: 2.6 });
    worldC.add(heroYStub);

    // 4. World C — Station 2: Male XY Pedestal + Fresnel X-Ray Shell!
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
    worldC.add(maleXOrange);
    maleYStub = cloneWithOwnMaterials(yStubBase);
    maleYStub.name = 'Chrom_MaleY';
    worldC.add(maleYStub);

    // 5. World C — Station 3: Female XX Opposing Calico Clash Pedestal!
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
    worldC.add(calicoXOrange);
    calicoXBlack = cloneWithOwnMaterials(xBlackBase);
    calicoXBlack.name = 'Chrom_CalicoXB';
    worldC.add(calicoXBlack);

    // 6. World C — Station 4: Female XX Double-Lock Rare Orange Pedestal!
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
    worldC.add(doubleXMom);
    doubleXDad = cloneWithOwnMaterials(xOrangeBase);
    doubleXDad.name = 'Chrom_DoubleDad';
    worldC.add(doubleXDad);
    doubleEjectBlack = cloneWithOwnMaterials(xBlackBase);
    doubleEjectBlack.name = 'Chrom_EjectBlack';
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
          ['4 Males Pop Blue', 4.4],
          ['1 Rare Girl Spot', S.t_hook_girl + 0.15],
          ['80% vs 20% Orbit', S.t_dive + 1.4],
          ['Macro Fur Dive', S.t_dive_zoom + 0.48],
          ['Hair Tunnel Rush', S.t_dive_zoom + 1.65],
          ['Hero X vs Y Cell', S.t_gene + 2.4],
          ['Gene Only On X', S.t_gene_x + 0.5],
          ['Male X-Ray DNA', S.t_male + 2.1],
        ],
        biology: [
          ['Male X Drop', S.t_male + 3.4],
          ['Male Coat Wave', S.t_male + 4.15],
          ['Male Full Orange', S.t_female_calico - 1.2],
          ['Female XX Locks', S.t_female_calico + 1.8],
          ['Calico L/R Clash', S.t_female_calico + 5.15],
          ['Lucky Calico Orbit', S.t_drop_start - 1.2],
          ['Dead Silence Swap', S.t_drop_start + 0.3],
          ['MOM+DAD Rare Girl', S.t_double_lock + 4.8],
          ['Orange Dad + Calico', S.duration - 1.2],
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
