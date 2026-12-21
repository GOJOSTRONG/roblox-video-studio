// ============================================================================
// Three.js 4-Pillar GLSL Shader Library for 'Carry My Bags (Part 1)'
//   - Pillar 2: Filmic Color Grade + Vignette + Restrained Post Bloom Companion
//   - Pillar 3: True Dual-Phase Flow Maps & Vertex/UV Displacement Shaders
//               (DungeonGateFlow, WaterPondFlow, InkMountainPortal,
//                GlitchSystemWindow, FlameAuraFlow, ClothWindDisplacement)
//   - Pillar 4: Dual-Layer Screen-Space Crevice AO, Volumetric God Rays,
//               and Elseworld-Style 2-Frame High-Contrast B&W Impact Flash
// ============================================================================
import * as THREE from 'three';

const NOISE_GLSL = /* glsl */ `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = rot * p * 2.04 + vec2(13.1, 7.7);
    a *= 0.5;
  }
  return v;
}
`;

// ----------------------------------------------------------------------------
// 1. POST-PROCESS SHADER: Crevice Micro-AO + Cinematic Grade + Impact Flash
// ----------------------------------------------------------------------------
export const CinematicGradeAOShader = {
  uniforms: {
    tDiffuse:     { value: null },
    uResolution:  { value: new THREE.Vector2(720, 1280) },
    uAOStrength:  { value: 0.34 },
    uVignette:    { value: 0.32 },
    uWarmth:      { value: 0.0 },     // -1 cold blue, +1 golden warm
    uBlurAmount:  { value: 0.0 },     // Scene 6 waking blur-to-sharp rack!
    uImpactFlash: { value: 0.0 },     // 1.0 -> Elseworld 2-frame B&W manga flash!
    uWhiteFade:   { value: 0.0 },     // Scene 5 light swallow
    uBlackFade:   { value: 0.0 },     // Hard blackout
    uTime:        { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uAOStrength;
    uniform float uVignette;
    uniform float uWarmth;
    uniform float uBlurAmount;
    uniform float uImpactFlash;
    uniform float uWhiteFade;
    uniform float uBlackFade;
    uniform float uTime;
    varying vec2 vUv;

    float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

    void main() {
      vec2 px = 1.0 / uResolution;
      vec4 base = texture2D(tDiffuse, vUv);
      vec3 col = base.rgb;

      // Optional waking-up focus blur (Scene 6)
      if (uBlurAmount > 0.005) {
        float r = uBlurAmount * 6.5;
        vec3 acc = col * 0.24;
        acc += texture2D(tDiffuse, vUv + vec2( r,  0.0) * px).rgb * 0.14;
        acc += texture2D(tDiffuse, vUv + vec2(-r,  0.0) * px).rgb * 0.14;
        acc += texture2D(tDiffuse, vUv + vec2( 0.0,  r) * px).rgb * 0.14;
        acc += texture2D(tDiffuse, vUv + vec2( 0.0, -r) * px).rgb * 0.14;
        acc += texture2D(tDiffuse, vUv + vec2( r*0.7,  r*0.7) * px).rgb * 0.05;
        acc += texture2D(tDiffuse, vUv + vec2(-r*0.7,  r*0.7) * px).rgb * 0.05;
        acc += texture2D(tDiffuse, vUv + vec2( r*0.7, -r*0.7) * px).rgb * 0.05;
        acc += texture2D(tDiffuse, vUv + vec2(-r*0.7, -r*0.7) * px).rgb * 0.05;
        col = acc;
      }

      // Fast 4-tap Screen-Space Crevice AO & Local Contrast Sharpening
      float lC = luma(col);
      float lN = luma(texture2D(tDiffuse, vUv + vec2(0.0,  2.2) * px).rgb);
      float lS = luma(texture2D(tDiffuse, vUv + vec2(0.0, -2.2) * px).rgb);
      float lE = luma(texture2D(tDiffuse, vUv + vec2( 2.2, 0.0) * px).rgb);
      float lW = luma(texture2D(tDiffuse, vUv + vec2(-2.2, 0.0) * px).rgb);
      float avgN = 0.25 * (lN + lS + lE + lW);
      // Dark concave corners & silhouette edges receive subtle grounding AO
      float cavity = clamp((avgN - lC) * 2.4, 0.0, 1.0);
      col *= (1.0 - cavity * uAOStrength);

      // Cinematic Split-Tone Temperature Grade (cold blue shadows / warm key highlights)
      vec3 coldTint = vec3(0.88, 0.94, 1.08);
      vec3 warmTint = vec3(1.08, 0.97, 0.86);
      vec3 grade = mix(vec3(1.0), uWarmth >= 0.0 ? warmTint : coldTint, abs(uWarmth) * 0.65);
      col *= grade;

      // Subtle cinema vignette focusing the viewer on the single main focal subject
      vec2 d = (vUv - 0.5) * vec2(1.0, 1.12);
      float vig = 1.0 - smoothstep(0.32, 0.86, length(d)) * uVignette;
      col *= vig;

      // Elseworld-style 2-frame high-contrast B&W manga impact frame!
      if (uImpactFlash > 0.01) {
        float lum = luma(col);
        float bw = smoothstep(0.24, 0.34, lum);
        // Radial speed-line ink streaks from screen center
        vec2 p = vUv - 0.5;
        float ang = atan(p.y, p.x);
        float rays = step(0.76, fract(sin(floor(ang * 42.0) * 91.7) * 43758.5));
        float radialMask = smoothstep(0.14, 0.50, length(p));
        vec3 manga = vec3(mix(bw, 1.0 - bw, rays * radialMask * 0.55));
        col = mix(col, manga, uImpactFlash);
      }

      // Light swallow & hard blackout cuts
      col = mix(col, vec3(0.96, 0.98, 1.0), clamp(uWhiteFade, 0.0, 1.0));
      col = mix(col, vec3(0.0), clamp(uBlackFade, 0.0, 1.0));

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

// ----------------------------------------------------------------------------
// 2. PILLAR 3: DUNGEON GATE FLOW-MAP + DISPLACEMENT SHADER (Scene 1 & 13)
// ----------------------------------------------------------------------------
export function createDungeonGateMaterial(coreColor = 0x38c8ff, rimColor = 0x1048b8) {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uCoreColor: { value: new THREE.Color(coreColor) },
      uRimColor:  { value: new THREE.Color(rimColor) },
      uIntensity: { value: 0.88 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying float vRipple;
      void main() {
        vUv = uv;
        vec2 c = uv - 0.5;
        float r = length(c);
        // Radial displacement ripples pulsing across the dungeon gate membrane
        float wave = sin(r * 24.0 - uTime * 4.2) * 0.14 * (1.0 - smoothstep(0.32, 0.50, r));
        vRipple = wave;
        vec3 pos = position + normal * wave;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uCoreColor;
      uniform vec3 uRimColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying float vRipple;
      ${NOISE_GLSL}
      void main() {
        vec2 c = vUv - 0.5;
        float r = length(c);
        float mask = 1.0 - smoothstep(0.38, 0.50, r);
        if (mask <= 0.002) discard;

        // Dual-phase rotational + inward flow-map advection (seamless infinite swirl!)
        vec2 tang = vec2(-c.y, c.x) / max(r, 0.04);
        vec2 flow = tang * 0.55 - normalize(c + 1e-4) * 0.35;
        float ph0 = fract(uTime * 0.32);
        float ph1 = fract(uTime * 0.32 + 0.5);
        float blend = abs(2.0 * ph0 - 1.0);

        float n0 = fbm(vUv * 5.2 - flow * ph0 * 2.2);
        float n1 = fbm(vUv * 5.2 - flow * ph1 * 2.2);
        float swirl = mix(n0, n1, blend);

        float ring = smoothstep(0.24, 0.45, r) * (1.0 - smoothstep(0.44, 0.50, r));
        float core = exp(-r * 5.2);
        vec3 col = mix(uRimColor, uCoreColor, clamp(swirl * 1.25 + core * 0.75 + vRipple * 1.2, 0.0, 1.0));
        col += vec3(0.75, 0.94, 1.0) * (ring * 1.4 + core * 0.9);
        gl_FragColor = vec4(col * uIntensity, mask * (0.78 + swirl * 0.22));
      }
    `,
  });
}

// ----------------------------------------------------------------------------
// 3. PILLAR 3: WATER / PUDDLE / MOONLIT POND FLOW-MAP & RIPPLE SHADER
// ----------------------------------------------------------------------------
export function createWaterFlowMaterial(baseColor = 0x0b1a2a, specColor = 0x6ac8ff) {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Color(baseColor) },
      uSpecColor: { value: new THREE.Color(specColor) },
      uRedGlow:   { value: 0.0 },
      uRippleAmp: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uRippleAmp;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float d = length(uv - 0.5);
        pos.z += sin(d * 30.0 - uTime * 3.6) * 0.03 * uRippleAmp * (1.0 - d);
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uBaseColor;
      uniform vec3 uSpecColor;
      uniform float uRedGlow;
      uniform float uRippleAmp;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      ${NOISE_GLSL}
      void main() {
        vec2 flow = vec2(0.18, 0.12);
        float p0 = fract(uTime * 0.25);
        float p1 = fract(uTime * 0.25 + 0.5);
        float b = abs(2.0 * p0 - 1.0);
        float n0 = fbm(vUv * 8.0 - flow * p0 * 2.0);
        float n1 = fbm(vUv * 8.0 - flow * p1 * 2.0);
        float surf = mix(n0, n1, b);

        // Expanding concentric ripples from puddle splash / pond center
        float r1 = length(vUv - vec2(0.5, 0.5));
        float ring1 = pow(max(0.0, sin(r1 * 38.0 - uTime * 5.2)), 6.0) * exp(-r1 * 4.5) * uRippleAmp;
        float r2 = length(vUv - vec2(0.32, 0.62));
        float ring2 = pow(max(0.0, sin(r2 * 44.0 - uTime * 4.4 + 1.7)), 6.0) * exp(-r2 * 5.5) * uRippleAmp;

        vec3 col = mix(uBaseColor * 0.7, uSpecColor * 0.72, smoothstep(0.38, 0.78, surf));
        col += uSpecColor * (ring1 * 0.65 + ring2 * 0.45);
        // Reflected red system warning glow in Scene 8!
        col += vec3(0.95, 0.14, 0.18) * uRedGlow * (0.28 + 0.55 * smoothstep(0.3, 0.7, surf) + ring1 * 0.7);
        float edgeFade = 1.0 - smoothstep(0.36, 0.50, r1);
        gl_FragColor = vec4(col, 0.88 * edgeFade);
      }
    `,
  });
}

// ----------------------------------------------------------------------------
// 4. PILLAR 3: INK-SWIRL LIGHT TUNNEL FORMING MOUNTAINS (Scene 5 — The Pull)
// ----------------------------------------------------------------------------
export function createInkMountainPortalMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 }, // 0 -> digital blue light tunnel, 1 -> black ink mountain transition
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uProgress;
      varying vec2 vUv;
      ${NOISE_GLSL}
      void main() {
        vec2 c = vUv - 0.5;
        float r = length(c);
        float ang = atan(c.y, c.x);

        // Radial spinning speed tunnel
        float tun = fbm(vec2(ang * 3.5 + uTime * 1.4, 1.4 / max(r, 0.08) - uTime * 3.2));
        vec3 blueTun = mix(vec3(0.03, 0.09, 0.24), vec3(0.35, 0.82, 1.0), smoothstep(0.28, 0.78, tun));
        blueTun += vec3(0.85, 0.96, 1.0) * exp(-r * 4.5) * 1.6;

        // Domain-warped Chinese/Korean wash-ink swirls forming distant mountain silhouettes!
        vec2 q = vec2(fbm(vUv * 4.0 + vec2(uTime * 0.25, 0.0)), fbm(vUv * 4.0 + vec2(3.1, -uTime * 0.2)));
        float ink = fbm(vUv * 5.0 + q * 2.2);
        float ridge1 = 0.34 + 0.14 * sin(vUv.x * 7.2 + 0.4) + 0.08 * fbm(vec2(vUv.x * 9.0, 1.2));
        float ridge2 = 0.24 + 0.10 * sin(vUv.x * 11.5 + 2.3) + 0.06 * fbm(vec2(vUv.x * 14.0, 4.7));
        float mtn1 = smoothstep(ridge1 + 0.02, ridge1 - 0.02, vUv.y);
        float mtn2 = smoothstep(ridge2 + 0.02, ridge2 - 0.02, vUv.y);
        vec3 paper = mix(vec3(0.88, 0.92, 0.96), vec3(0.18, 0.24, 0.34), smoothstep(0.35, 0.80, ink));
        vec3 inkWorld = mix(paper, vec3(0.08, 0.11, 0.18), mtn1 * 0.72);
        inkWorld = mix(inkWorld, vec3(0.02, 0.03, 0.06), mtn2 * 0.92);

        vec3 col = mix(blueTun, inkWorld, smoothstep(0.35, 0.85, uProgress));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

// ----------------------------------------------------------------------------
// 5. PILLAR 3: GLITCHING RED SYSTEM WINDOW SHADER (Scene 8 — No Way Out)
// ----------------------------------------------------------------------------
export function createGlitchWindowMaterial(tex) {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: {
      uMap: { value: tex },
      uTime: { value: 0 },
      uGlitch: { value: 0.4 },
      uFlash:  { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uGlitch;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float jitter = sin(uv.y * 40.0 + uTime * 38.0) * 0.04 * uGlitch;
        pos.x += jitter;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uTime;
      uniform float uGlitch;
      uniform float uFlash;
      varying vec2 vUv;
      ${NOISE_GLSL}
      void main() {
        float row = floor(vUv.y * 28.0);
        float tear = (hash21(vec2(row, floor(uTime * 14.0))) - 0.5) * 0.14 * uGlitch;
        float burst = step(0.74, hash21(vec2(row * 1.7, floor(uTime * 10.0))));
        vec2 uv = vUv + vec2(tear * burst, 0.0);

        // Chromatic RGB split
        float ca = 0.012 * (0.4 + uGlitch * 1.6);
        float r = texture2D(uMap, uv + vec2(ca, 0.0)).r;
        float g = texture2D(uMap, uv).g;
        float b = texture2D(uMap, uv - vec2(ca, 0.0)).b;
        float a = texture2D(uMap, uv).a;

        float scan = 0.86 + 0.14 * sin(vUv.y * 220.0);
        vec3 col = vec3(r, g, b) * scan * (1.25 + uFlash * 1.15);
        col += vec3(1.0, 0.15, 0.18) * uFlash * 0.55;
        gl_FragColor = vec4(col, a * 0.94);
      }
    `,
  });
}

// ----------------------------------------------------------------------------
// 6. PILLAR 3: FLAME AURA FLOW-MAP & HEAT-WAVE DISPLACEMENT (Scenes 9, 11-13)
// ----------------------------------------------------------------------------
export function createFlameAuraMaterial(innerHex = 0xfff0a0, outerHex = 0xff4510) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uInner: { value: new THREE.Color(innerHex) },
      uOuter: { value: new THREE.Color(outerHex) },
      uPower: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPower;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float sway = sin(pos.y * 3.8 - uTime * 9.5 + pos.x * 2.5) * 0.16 * uv.y * uPower;
        pos.x += sway;
        pos.z += cos(pos.y * 3.2 - uTime * 8.2) * 0.12 * uv.y * uPower;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uInner;
      uniform vec3 uOuter;
      uniform float uPower;
      varying vec2 vUv;
      ${NOISE_GLSL}
      void main() {
        // Periodic cylindrical coordinate avoids cylinder back-seam!
        float ang = vUv.x * 6.2831853;
        vec2 p = vec2(cos(ang) * 1.6, sin(ang) * 1.6) + vec2(0.0, vUv.y * 3.4 - uTime * 3.8);
        float n = fbm(p);
        float taper = pow(max(0.0, 1.0 - vUv.y), 1.35);
        float flame = smoothstep(0.28, 0.80, n * 0.72 + taper * 0.68);
        float edge = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.74, 1.0, vUv.y));
        float alpha = flame * edge * 0.85 * uPower;
        if (alpha < 0.01) discard;
        vec3 col = mix(uOuter, uInner, smoothstep(0.45, 0.92, flame * taper + 0.25));
        gl_FragColor = vec4(col * (1.35 + uPower * 0.45), alpha);
      }
    `,
  });
}

// ----------------------------------------------------------------------------
// 7. PILLAR 4: VOLUMETRIC GOD RAYS (Fresnel-Softened Dust-Turbulence Beams)
// ----------------------------------------------------------------------------
export function createGodRayMaterial(hexColor = 0xffdca0, opacity = 0.24) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime:    { value: 0 },
      uColor:   { value: new THREE.Color(hexColor) },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      ${NOISE_GLSL}
      void main() {
        // Soften silhouette edges via view-normal alignment (zero hard geometric cone edges!)
        float facing = pow(abs(dot(normalize(vNormalV), normalize(vViewDir))), 1.75);
        float vFade = smoothstep(0.0, 0.26, vUv.y) * pow(1.0 - vUv.y, 1.45);
        float streaks = 0.65 + 0.35 * fbm(vec2(vUv.x * 12.0, vUv.y * 2.2 - uTime * 0.22));
        float a = facing * vFade * streaks * uOpacity;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor * 1.35, a);
      }
    `,
  });
}

// ----------------------------------------------------------------------------
// 8. PILLAR 3: VERTEX CLOTH WIND DISPLACEMENT HOOK (Coats & War Banners)
// ----------------------------------------------------------------------------
export function applyClothWind(mesh, windState) {
  if (!mesh || !mesh.material) return;
  const mat = mesh.material.clone();
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windState.uWindTime;
    shader.uniforms.uWindStrength = windState.uWindStrength;
    shader.vertexShader =
      `uniform float uWindTime;\nuniform float uWindStrength;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        float wMask = clamp((0.6 - position.y) * 0.85, 0.0, 1.0);
        float gust = sin(uWindTime * 5.2 + position.x * 2.4 + position.y * 1.8) * 0.16 * wMask * uWindStrength;
        transformed.z += gust;
        transformed.x += gust * 0.35;
        `
      );
  };
  mesh.material = mat;
}
