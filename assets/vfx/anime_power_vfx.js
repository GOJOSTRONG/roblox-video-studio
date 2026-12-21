// =============================================================================
// ANIME-ROBLOX POWER AURA, DIMENSIONAL VORTEX PORTAL & BLOOM-GLOW VFX LIBRARY
// =============================================================================
// Inspired by viral "In This Town" Anime-Roblox Power Shorts (ref: dJiDdRuP96g).
// Engineered for deterministic time-stepped rendering (`update(t)`) AND blazing
// CPU SwiftShader speed (zero heavy multi-pass bloom overhead — authentic Roblox
// Future-Lighting + cel-shaded GLSL flames + additive white-core halos!).
//
// Exports:
//   - AURA_PRESETS: { crimson, cyan, gold, violet }
//   - createPowerAuraVFX(opts)       -> Raging cel-flame aura + runic floor ring
//                                       + vertical neon streaks + floating shards + light
//   - createDimensionalPortalVFX(opts) -> Giant swirling GLSL plasma vortex portal
//                                       + orbiting energy streaks + strong rim light
//   - createGlowSprite(color, size, opacity) -> Zero-cost additive Roblox bloom halo
//   - createCeilingLightPanel(w, d, color)   -> Hallway fluorescent panel + volumetric glow
//   - renderImpactCaption(ctx, W, H, text, opts) -> Punchy centered NoahRants 1-2 word caption
// =============================================================================

import * as THREE from 'three';

export const AURA_PRESETS = {
  crimson: {
    outer: '#26030a',
    main:  '#ff1838',
    hot:   '#ff8aa0',
    core:  '#ffffff',
    ring:  '#ff3868',
    light: '#ff2848',
  },
  cyan: {
    outer: '#03162a',
    main:  '#00c8ff',
    hot:   '#8cf0ff',
    core:  '#ffffff',
    ring:  '#2ce0ff',
    light: '#18ccff',
  },
  gold: {
    outer: '#281402',
    main:  '#ffaa00',
    hot:   '#ffe666',
    core:  '#ffffff',
    ring:  '#ffcc22',
    light: '#ffb81c',
  },
  violet: {
    outer: '#140328',
    main:  '#b422ff',
    hot:   '#ee98ff',
    core:  '#ffffff',
    ring:  '#d448ff',
    light: '#b838ff',
  },
};

// -----------------------------------------------------------------------------
// Shared Procedural Glow Textures (cached once per color/type)
// -----------------------------------------------------------------------------

function makeRadialGlowTex(innerHex, outerHex) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(128, 128, 2, 128, 128, 126);
  grad.addColorStop(0.0, '#ffffff');
  grad.addColorStop(0.22, innerHex);
  grad.addColorStop(0.55, outerHex);
  grad.addColorStop(1.0, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStreakTex(coreHex, haloHex) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  // Vertical elongated energy needle (white-hot core + saturated neon halo)
  const gx = g.createLinearGradient(0, 0, 64, 0);
  gx.addColorStop(0.0, 'rgba(0,0,0,0)');
  gx.addColorStop(0.28, haloHex);
  gx.addColorStop(0.45, coreHex);
  gx.addColorStop(0.50, '#ffffff');
  gx.addColorStop(0.55, coreHex);
  gx.addColorStop(0.72, haloHex);
  gx.addColorStop(1.0, 'rgba(0,0,0,0)');
  g.fillStyle = gx;
  g.fillRect(0, 0, 64, 256);

  // Soft taper at top & bottom ends
  g.globalCompositeOperation = 'destination-in';
  const gy = g.createLinearGradient(0, 0, 0, 256);
  gy.addColorStop(0.0, 'rgba(0,0,0,0)');
  gy.addColorStop(0.18, 'rgba(255,255,255,1)');
  gy.addColorStop(0.82, 'rgba(255,255,255,1)');
  gy.addColorStop(1.0, 'rgba(0,0,0,0)');
  g.fillStyle = gy;
  g.fillRect(0, 0, 64, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMagicFloorRingTex(ringHex, hotHex) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  const cx = 256, cy = 256;

  // Soft inner floor illumination pool
  const bg = g.createRadialGradient(cx, cy, 12, cx, cy, 248);
  bg.addColorStop(0.0, 'rgba(255,255,255,0.42)');
  bg.addColorStop(0.35, ringHex + '66');
  bg.addColorStop(0.75, ringHex + '30');
  bg.addColorStop(1.0, 'rgba(0,0,0,0)');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 512);

  // Outer glowing neon ring (double-stroke white-hot core + colored bloom!)
  const strokeGlow = (fn, w, col) => {
    g.save();
    g.strokeStyle = col;
    g.lineWidth = w;
    g.shadowColor = ringHex;
    g.shadowBlur = 18;
    fn();
    g.restore();
  };

  strokeGlow(() => { g.beginPath(); g.arc(cx, cy, 224, 0, Math.PI * 2); g.stroke(); }, 10, ringHex);
  strokeGlow(() => { g.beginPath(); g.arc(cx, cy, 224, 0, Math.PI * 2); g.stroke(); }, 4, '#ffffff');
  strokeGlow(() => { g.beginPath(); g.arc(cx, cy, 186, 0, Math.PI * 2); g.stroke(); }, 7, hotHex);
  strokeGlow(() => { g.beginPath(); g.arc(cx, cy, 186, 0, Math.PI * 2); g.stroke(); }, 2.5, '#ffffff');
  strokeGlow(() => { g.beginPath(); g.arc(cx, cy, 152, 0, Math.PI * 2); g.stroke(); }, 3.5, ringHex);

  // 24 crisp power-meter tick segments between outer & inner rings (exact thumb_max.jpg look!)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = 194, r1 = 216;
    g.strokeStyle = i % 2 === 0 ? '#ffffff' : hotHex;
    g.lineWidth = i % 3 === 0 ? 5 : 3;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    g.stroke();
  }

  // 8 subtle geometric rune brackets around inner ring
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2 + 0.08;
    const a1 = a0 + 0.24;
    g.strokeStyle = '#ffffff';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(cx, cy, 168, a0, a1);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// -----------------------------------------------------------------------------
// 1. CEL-SHADED ANIME FLAME AURA SHADER (exact thumb_max.jpg flame tongues!)
// -----------------------------------------------------------------------------

const FLAME_VERT = /* glsl */ `
  varying vec2 vUv;
  varying float vElev;
  uniform float uTime;
  uniform float uSway;
  void main() {
    vUv = uv;
    vElev = uv.y;
    vec3 p = position;
    // Dynamic anime flame flutter flaring slightly outward as heat rises
    float wave = sin(uv.y * 8.0 - uTime * 9.0 + position.x * 2.5) * uSway * uv.y;
    float wave2 = cos(uv.y * 11.0 - uTime * 11.5 + position.z * 2.5) * uSway * 0.7 * uv.y;
    p.x += wave;
    p.z += wave2;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const FLAME_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying float vElev;
  uniform float uTime;
  uniform float uSeed;
  uniform float uIntensity;
  uniform vec3 uOuterCol;
  uniform vec3 uMainCol;
  uniform vec3 uHotCol;
  uniform vec3 uCoreCol;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.54;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.08 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    // Seamless-friendly swirling rising flame coordinates
    vec2 q = vec2(vUv.x * 6.5 + uSeed, vUv.y * 3.1 - uTime * 2.35);
    float warp = fbm(q * 1.15 + vec2(0.0, -uTime * 1.1));
    float n = fbm(q + vec2((warp - 0.5) * 1.45, (warp - 0.5) * 0.75));

    // Eroded flame silhouette: strong at base, splits into sharp licking tongues near top!
    float baseMask = smoothstep(0.0, 0.10, vElev);
    float topErode = 1.0 - smoothstep(0.28, 0.98, vElev);
    float flame = n * 0.85 + topErode * 0.62 - vElev * 0.34;

    // Punch anime dark-smoke cutouts inside flame sheets (exact thumb_max.jpg style!)
    float holes = smoothstep(0.32, 0.58, fbm(q * 2.1 + vec2(3.4, -uTime * 1.6)));
    flame -= holes * 0.14 * vElev;

    // Sharp anime cel-shading bands!
    float alphaOuter = smoothstep(0.39, 0.44, flame) * baseMask;
    float bandMain   = smoothstep(0.46, 0.52, flame);
    float bandHot    = smoothstep(0.68, 0.74, flame);
    float bandCore   = smoothstep(0.84, 0.90, flame) * (1.0 - vElev * 0.45);

    vec3 col = mix(uOuterCol, uMainCol, bandMain);
    col = mix(col, uHotCol, bandHot);
    col = mix(col, uCoreCol, bandCore);

    float alpha = alphaOuter * 0.88 * uIntensity;
    if (alpha < 0.02) discard;
    gl_FragColor = vec4(col * (1.0 + bandHot * 0.45), alpha);
  }
`;

export function createPowerAuraVFX(opts = {}) {
  const preset = AURA_PRESETS[opts.preset || 'crimson'] || AURA_PRESETS.crimson;
  const radius = opts.radius ?? 1.75;
  const height = opts.height ?? 4.65;
  const group = new THREE.Group();
  group.name = opts.name || 'AnimePowerAuraVFX';

  const makeFlameMat = (seed, sway, additive = true) => new THREE.ShaderMaterial({
    vertexShader: FLAME_VERT,
    fragmentShader: FLAME_FRAG,
    uniforms: {
      uTime:      { value: 0 },
      uSeed:      { value: seed },
      uSway:      { value: sway },
      uIntensity: { value: 1.0 },
      uOuterCol:  { value: new THREE.Color(preset.outer) },
      uMainCol:   { value: new THREE.Color(preset.main) },
      uHotCol:    { value: new THREE.Color(preset.hot) },
      uCoreCol:   { value: new THREE.Color(preset.core) },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });

  const flameMats = [];

  // Layer 1: Dark-edged outer smoky anime silhouette shell (NormalBlending gives dark crimson-black depth!)
  const darkShellMat = makeFlameMat(1.3, 0.16, false);
  flameMats.push(darkShellMat);
  const outerShell = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.58, radius * 1.18, height * 1.06, 28, 12, true),
    darkShellMat,
  );
  outerShell.position.y = height * 0.52;
  group.add(outerShell);

  // Layer 2: Blazing main additive cel-flame shell wrapping character
  const midShellMat = makeFlameMat(5.7, 0.12, true);
  flameMats.push(midShellMat);
  const midShell = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.45, radius * 0.96, height * 0.98, 28, 12, true),
    midShellMat,
  );
  midShell.position.y = height * 0.48;
  group.add(midShell);

  // Layer 3: Wide sweeping anime wing-curtains behind & flanking shoulders (gives HUGE iconic thumb_max.jpg flare!)
  const wingGeo = new THREE.PlaneGeometry(radius * 2.55, height * 1.12, 8, 12);
  const wingPositions = wingGeo.attributes.position;
  for (let i = 0; i < wingPositions.count; i++) {
    const x = wingPositions.getX(i);
    const y = wingPositions.getY(i);
    // Curve gently forward around sides like an enveloping anime aura wall
    wingPositions.setZ(i, (x * x) * 0.12 - Math.max(0, y) * 0.04);
  }
  wingGeo.computeVertexNormals();

  const wingBackMat = makeFlameMat(11.2, 0.18, true);
  const wingDarkMat = makeFlameMat(17.9, 0.22, false);
  flameMats.push(wingBackMat, wingDarkMat);

  const wingDark = new THREE.Mesh(wingGeo, wingDarkMat);
  wingDark.position.set(0, height * 0.54, -0.58);
  group.add(wingDark);

  const wingBack = new THREE.Mesh(wingGeo, wingBackMat);
  wingBack.position.set(0, height * 0.54, -0.44);
  group.add(wingBack);

  // Layer 4: Glowing Concentric Geometric Magic Floor Ring (exact thumb_max.jpg floor circle!)
  const ringTex = makeMagicFloorRingTex(preset.ring, preset.hot);
  const floorRing = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2.9, radius * 2.9),
    new THREE.MeshBasicMaterial({
      map: ringTex, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    }),
  );
  floorRing.rotation.x = -Math.PI / 2;
  floorRing.position.y = 0.025;
  group.add(floorRing);

  // Layer 5: 20 Razor-Sharp Vertical Rising White-Core Neon Energy Streaks (exact thumb_max.jpg laser streaks!)
  const streakTex = makeStreakTex(preset.hot, preset.main);
  const streakMat = new THREE.MeshBasicMaterial({
    map: streakTex, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const streaks = [];
  const streakGeo = new THREE.PlaneGeometry(0.18, 1.35);
  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2 + (i % 3) * 0.21;
    const dist = radius * (0.42 + ((i * 37) % 100) / 100 * 0.72);
    const mesh = new THREE.Mesh(streakGeo, streakMat);
    const cross = new THREE.Mesh(streakGeo, streakMat);
    cross.rotation.y = Math.PI / 2;
    mesh.add(cross);
    const sH = 0.65 + ((i * 53) % 100) / 100 * 1.15;
    mesh.scale.set(0.8 + ((i * 19) % 10) * 0.06, sH, 1);
    group.add(mesh);
    streaks.push({
      mesh, ang, dist,
      phase: (i * 0.173) % 1.0,
      speed: 0.75 + ((i * 29) % 10) * 0.09,
    });
  }

  // Layer 6: 14 Floating Dark Ground Debris Shards levitating inside the aura!
  const shardMat = new THREE.MeshStandardMaterial({ color: '#1b1822', roughness: 0.75, metalness: 0.15 });
  const shardGeo = new THREE.DodecahedronGeometry(0.085, 0);
  const shards = [];
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(shardGeo, shardMat);
    const ang = (i / 14) * Math.PI * 2 + 0.3;
    const dist = radius * (0.68 + ((i * 41) % 100) / 100 * 0.50);
    m.scale.setScalar(0.65 + ((i * 23) % 10) * 0.08);
    group.add(m);
    shards.push({
      mesh: m, ang, dist,
      phase: (i * 0.21) % 1.0,
      speed: 0.28 + ((i * 13) % 7) * 0.05,
    });
  }

  // Layer 7: Soft Radial Bloom Aura Halo + Real Dynamic Colored PointLight!
  const bloomHalo = createGlowSprite(preset.main, radius * 3.2, 0.42);
  bloomHalo.position.set(0, height * 0.44, -0.2);
  group.add(bloomHalo);

  const auraLight = new THREE.PointLight(preset.light, opts.lightIntensity ?? 12.0, 14.0, 1.4);
  auraLight.position.set(0, 2.2, 0.75);
  group.add(auraLight);

  function update(t, intensity = 1.0) {
    group.visible = intensity > 0.01;
    if (!group.visible) return;
    const pulse = 0.92 + 0.08 * Math.sin(t * 14.0);
    for (const fm of flameMats) {
      fm.uniforms.uTime.value = t;
      fm.uniforms.uIntensity.value = intensity;
    }
    floorRing.rotation.z = t * 0.65;
    floorRing.material.opacity = Math.min(1, intensity * 0.95);
    bloomHalo.material.opacity = 0.38 * intensity * pulse;
    auraLight.intensity = (opts.lightIntensity ?? 12.0) * intensity * pulse;

    for (const s of streaks) {
      const p = (t * s.speed + s.phase) % 1.0;
      const y = 0.35 + p * (height * 1.12);
      s.mesh.position.set(Math.cos(s.ang) * s.dist, y, Math.sin(s.ang) * s.dist);
      const env = Math.sin(p * Math.PI);
      s.mesh.scale.y = (0.55 + env * 1.15) * intensity;
    }

    for (const sh of shards) {
      const p = (t * sh.speed + sh.phase) % 1.0;
      sh.mesh.position.set(
        Math.cos(sh.ang + t * 0.4) * sh.dist,
        0.15 + p * (height * 0.72),
        Math.sin(sh.ang + t * 0.4) * sh.dist,
      );
      sh.mesh.rotation.set(t * 2.2 + sh.phase * 6, t * 1.7, t * 1.1);
      sh.mesh.visible = intensity > 0.2;
    }
  }

  return { group, update, light: auraLight };
}

// -----------------------------------------------------------------------------
// 2. SWIRLING DIMENSIONAL ENERGY VORTEX PORTAL (exact hq2.jpg cyan spiral!)
// -----------------------------------------------------------------------------

const PORTAL_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PORTAL_FRAG = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uDeepCol;
  uniform vec3 uMidCol;
  uniform vec3 uCoreCol;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x),
               mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;

    float ang = atan(p.y, p.x);
    // Hypnotic swirling polar spiral arms (exact hq2.jpg vortex!)
    float spiral = ang + 5.2 * pow(max(0.0, 1.0 - r), 1.35) - uTime * 3.2;
    float arms1 = 0.5 + 0.5 * sin(spiral * 4.0 + noise(vec2(r * 6.0, ang * 2.0 - uTime)) * 2.8);
    float arms2 = 0.5 + 0.5 * cos(spiral * 7.0 - uTime * 2.0);
    float swirl = mix(arms1, arms2, 0.35);

    // Blazing white-hot electric outer vortex ring around r = 0.66..0.82!
    float ringBand = exp(-pow((r - 0.72) / 0.13, 2.0));
    float innerVortex = smoothstep(0.06, 0.72, r) * (1.0 - smoothstep(0.76, 1.0, r));
    float outerHalo = exp(-pow((r - 0.76) / 0.20, 2.0)) * 0.75;

    float energy = innerVortex * (0.45 + 0.75 * swirl) + ringBand * (0.95 + 0.45 * arms1);
    vec3 col = mix(uDeepCol, uMidCol, clamp(energy * 0.95, 0.0, 1.0));
    col = mix(col, uCoreCol, smoothstep(0.72, 1.25, energy + ringBand * 0.65));

    // Deep dark cosmic swirl center transitioning smoothly into blinding cyan rim
    float centerMask = smoothstep(0.0, 0.18, r);
    float alpha = clamp((innerVortex * 0.88 + outerHalo + (1.0 - centerMask) * 0.75) * uIntensity, 0.0, 1.0);
    alpha *= (1.0 - smoothstep(0.86, 1.0, r));
    gl_FragColor = vec4(col * 1.35, alpha);
  }
`;

export function createDimensionalPortalVFX(opts = {}) {
  const preset = AURA_PRESETS[opts.preset || 'cyan'] || AURA_PRESETS.cyan;
  const radius = opts.radius ?? 3.6;
  const group = new THREE.Group();
  group.name = opts.name || 'DimensionalPortalVFX';

  const portalMat = new THREE.ShaderMaterial({
    vertexShader: PORTAL_VERT,
    fragmentShader: PORTAL_FRAG,
    uniforms: {
      uTime:      { value: 0 },
      uIntensity: { value: 1.0 },
      uDeepCol:   { value: new THREE.Color(preset.outer) },
      uMidCol:    { value: new THREE.Color(preset.main) },
      uCoreCol:   { value: new THREE.Color(preset.core) },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  // Dark cosmic core backing disc so portal center has deep rich contrast against bright skies/fog!
  const coreBack = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.74, 40),
    new THREE.MeshBasicMaterial({ color: preset.outer, transparent: true, opacity: 0.78, depthWrite: false, side: THREE.DoubleSide }),
  );
  coreBack.position.z = -0.04;
  group.add(coreBack);

  const disc = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.15, radius * 2.15), portalMat);
  group.add(disc);

  // Giant additive atmospheric bloom halo behind the portal
  const halo = createGlowSprite(preset.main, radius * 2.8, 0.58);
  halo.position.z = -0.10;
  group.add(halo);

  // 18 Flying curved energy streaks bursting forward & rising around portal (exact hq2.jpg right-side sparks!)
  const sparkTex = makeStreakTex(preset.hot, preset.main);
  const sparkMat = new THREE.MeshBasicMaterial({
    map: sparkTex, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const sparks = [];
  const sparkGeo = new THREE.PlaneGeometry(0.16, 1.45);
  for (let i = 0; i < 18; i++) {
    const m = new THREE.Mesh(sparkGeo, sparkMat);
    const ang = (i / 18) * Math.PI * 2;
    const dist = radius * (0.62 + ((i * 29) % 100) / 100 * 0.45);
    group.add(m);
    sparks.push({
      mesh: m, ang, dist,
      zOff: 0.35 + ((i * 47) % 100) / 100 * 2.6,
      phase: (i * 0.19) % 1.0,
      speed: 0.65 + ((i * 17) % 9) * 0.08,
    });
  }

  // Intense cyan rim PointLight flooding foreground Commander pauldrons & hair!
  const portalLight = new THREE.PointLight(preset.light, opts.lightIntensity ?? 18.0, 20.0, 1.3);
  portalLight.position.set(0, 0.2, 1.2);
  group.add(portalLight);

  function update(t, intensity = 1.0) {
    group.visible = intensity > 0.01;
    if (!group.visible) return;
    portalMat.uniforms.uTime.value = t;
    portalMat.uniforms.uIntensity.value = intensity;
    const pulse = 0.94 + 0.06 * Math.sin(t * 9.0);
    halo.material.opacity = 0.55 * intensity * pulse;
    portalLight.intensity = (opts.lightIntensity ?? 18.0) * intensity * pulse;

    for (const sp of sparks) {
      const p = (t * sp.speed + sp.phase) % 1.0;
      const a = sp.ang + t * 0.65;
      sp.mesh.position.set(
        Math.cos(a) * sp.dist,
        Math.sin(a) * sp.dist + (p - 0.5) * 1.4,
        sp.zOff * p,
      );
      sp.mesh.rotation.z = a + 0.22;
      sp.mesh.scale.set(0.9, (0.5 + Math.sin(p * Math.PI) * 1.1) * intensity, 1);
    }
  }

  return { group, update, light: portalLight };
}

// -----------------------------------------------------------------------------
// 3. ZERO-COST SWIFT-SHADER BLOOM HALOS & HALLWAY FLUORESCENT PANELS
// -----------------------------------------------------------------------------

export function createGlowSprite(colorHex = '#48d8ff', size = 2.5, opacity = 0.55) {
  const tex = makeRadialGlowTex(colorHex, colorHex + '55');
  const mat = new THREE.SpriteMaterial({
    map: tex, color: '#ffffff', transparent: true, opacity,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const spr = new THREE.Sprite(mat);
  spr.scale.set(size, size, 1);
  return spr;
}

export function createCeilingLightPanel(w = 2.6, d = 1.15, glowColor = '#d8ecff') {
  const grp = new THREE.Group();
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.08, d),
    new THREE.MeshBasicMaterial({ color: '#ffffff' }),
  );
  grp.add(panel);
  // Soft additive bloom sheath underneath ceiling light (exact thumb_max.jpg & hq3.jpg!)
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 1.65, d * 2.1),
    new THREE.MeshBasicMaterial({
      map: makeRadialGlowTex('#ffffff', glowColor + '66'),
      transparent: true, opacity: 0.45, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    }),
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = -0.06;
  grp.add(halo);
  return grp;
}

// -----------------------------------------------------------------------------
// 4. NOAHRANTS PUNCHY CENTERED 1-2 WORD IMPACT CAPTIONS
// -----------------------------------------------------------------------------

export function renderImpactCaption(ctx, W, H, text, opts = {}) {
  if (!text) return;
  const y = opts.y ?? H * 0.69;
  const fontSize = opts.fontSize ?? Math.round(W * 0.078);
  const fill = opts.fill || '#ffffff';
  ctx.save();
  ctx.font = `900 ${fontSize}px "Arial Black", "Impact", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  ctx.strokeStyle = '#07080d';
  ctx.lineWidth = Math.round(fontSize * 0.22);
  ctx.strokeText(text, W / 2, y);
  ctx.shadowBlur = 0;
  ctx.fillStyle = fill;
  ctx.fillText(text, W / 2, y);
  ctx.restore();
}
