// ============================================================================
// Three.js 4-Pillar GLSL Shader Library for 'Carry My Bags (Part 1)'
// High-Quality 56-Shot Expanded Cut (direction.md compliant):
//   - Pillar 2: Filmic Grade + Cavity Micro-AO + Exact 2-Frame B&W Manga Impact
//               (contour-preserving Sobel ink + crisp high-contrast silhouettes)
//   - Pillar 3: Dual-Phase Flow Maps (Restrained DungeonGate, Splash-Reactive
//               Water/Puddle, Center-Locked InkMountain Tunnel, Panel-Cropped
//               GlitchSystemWindow, Multi-Tongue FlameAura, ClothWind)
//   - Pillar 4: Fresnel-Softened Volumetric God Rays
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
// 1. POST-PROCESS SHADER: Crevice Micro-AO + Cinematic Grade + 2-Frame Impact
// ----------------------------------------------------------------------------
export const CinematicGradeAOShader = {
  uniforms: {
    tDiffuse:      { value: null },
    uResolution:   { value: new THREE.Vector2(1080, 1920) },
    uAOStrength:   { value: 0.30 },
    uVignette:     { value: 0.28 },
    uWarmth:       { value: 0.0 },
    uBlurAmount:   { value: 0.0 },
    uImpactFlash:  { value: 0.0 },   // 1.0 on frame 1 (white-ink), 2.0 on frame 2 (inverted black-ink)!
    uWhiteFade:    { value: 0.0 },
    uBlackFade:    { value: 0.0 },
    uTime:         { value: 0.0 },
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

      // Smooth focus rack blur (Scene 06A wake-up)
      if (uBlurAmount > 0.004) {
        float r = uBlurAmount * 7.5;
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

      // 4-tap Screen-Space Crevice AO
      float lC = luma(col);
      float lN = luma(texture2D(tDiffuse, vUv + vec2(0.0,  2.0) * px).rgb);
      float lS = luma(texture2D(tDiffuse, vUv + vec2(0.0, -2.0) * px).rgb);
      float lE = luma(texture2D(tDiffuse, vUv + vec2( 2.0, 0.0) * px).rgb);
      float lW = luma(texture2D(tDiffuse, vUv + vec2(-2.0, 0.0) * px).rgb);
      float avgN = 0.25 * (lN + lS + lE + lW);
      float cavity = clamp((avgN - lC) * 2.2, 0.0, 1.0);
      col *= (1.0 - cavity * uAOStrength);

      // Subtle split-tone grade
      vec3 coldTint = vec3(0.89, 0.94, 1.07);
      vec3 warmTint = vec3(1.07, 0.97, 0.87);
      vec3 grade = mix(vec3(1.0), uWarmth >= 0.0 ? warmTint : coldTint, abs(uWarmth) * 0.60);
      col *= grade;

      // Soft cinema vignette
      vec2 d = (vUv - 0.5) * vec2(1.0, 1.12);
      float vig = 1.0 - smoothstep(0.35, 0.88, length(d)) * uVignette;
      col *= vig;

      // EXACT 2-FRAME B&W MANGA IMPACT ART (direction.md: reserved strictly for 11C & 13D!)
      // Preserves clean opposite-value contours on BOTH frames (frame 1 normal B&W, frame 2 inverted B&W)!
      if (uImpactFlash > 0.5) {
        float lum = luma(col);
        float edge = clamp((abs(lN - lS) + abs(lE - lW)) * 5.2, 0.0, 1.0);
        float bw = smoothstep(0.19, 0.34, lum);
        // Keep sharp contours visible on both graphic frames
        bw = mix(bw, 1.0 - bw, smoothstep(0.32, 0.68, edge));
        vec2 p = vUv - 0.5;
        float ang = atan(p.y, p.x);
        float rays = step(0.80, fract(sin(floor(ang * 48.0) * 91.7) * 43758.5));
        float radialMask = smoothstep(0.20, 0.52, length(p));
        float manga = mix(bw, 1.0 - bw, rays * radialMask * 0.45);
        // Frame 2 (uImpactFlash > 1.5) flips value polarity for razor-sharp 2-frame impact pop!
        if (uImpactFlash > 1.5) manga = 1.0 - manga;
        col = vec3(manga);
      }

      col = mix(col, vec3(0.95, 0.97, 1.0), clamp(uWhiteFade, 0.0, 1.0));
      col = mix(col, vec3(0.0), clamp(uBlackFade, 0.0, 1.0));

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

// ----------------------------------------------------------------------------
// 2. PILLAR 3: RESTRAINED DUNGEON GATE FLOW-MAP SHADER (Rich Vortex, ZERO Whiteout!)
// ----------------------------------------------------------------------------
export function createDungeonGateMaterial(coreColor = 0x36a8e8, rimColor = 0x0b2c7a) {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uCoreColor: { value: new THREE.Color(coreColor) },
      uRimColor:  { value: new THREE.Color(rimColor) },
      uIntensity: { value: 0.60 }, // restrained so hair & eye detail stay crisp in front of gate!
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying float vRipple;
      void main() {
        vUv = uv;
        vec2 c = uv - 0.5;
        float r = length(c);
        float wave = sin(r * 22.0 - uTime * 3.8) * 0.12 * (1.0 - smoothstep(0.32, 0.50, r));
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
        float mask = 1.0 - smoothstep(0.36, 0.50, r);
        if (mask <= 0.002) discard;

        vec2 tang = vec2(-c.y, c.x) / max(r, 0.04);
        vec2 flow = tang * 0.58 - normalize(c + 1e-4) * 0.34;
        float ph0 = fract(uTime * 0.30);
        float ph1 = fract(uTime * 0.30 + 0.5);
        float blend = abs(2.0 * ph0 - 1.0);

        float n0 = fbm(vUv * 5.6 - flow * ph0 * 2.2);
        float n1 = fbm(vUv * 5.6 - flow * ph1 * 2.2);
        float swirl = mix(n0, n1, blend);

        float ring = smoothstep(0.28, 0.45, r) * (1.0 - smoothstep(0.45, 0.50, r));
        float darkCenter = smoothstep(0.0, 0.30, r);
        vec3 col = mix(uRimColor * 0.45, uCoreColor, clamp(swirl * 1.15 * darkCenter + vRipple, 0.0, 1.0));
        col += uCoreColor * ring * 0.95;
        gl_FragColor = vec4(col * uIntensity, mask * (0.76 + swirl * 0.22));
      }
    `,
  });
}

// ----------------------------------------------------------------------------
// 3. PILLAR 3: WATER / PUDDLE / MOONLIT POND FLOW-MAP & SPLASH RIPPLE SHADER
// ----------------------------------------------------------------------------
export function createWaterFlowMaterial(baseColor = 0x0a1826, specColor = 0x5ab8f0) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime:       { value: 0 },
      uBaseColor:  { value: new THREE.Color(baseColor) },
      uSpecColor:  { value: new THREE.Color(specColor) },
      uRedGlow:    { value: 0.0 },
      uRippleAmp:  { value: 1.0 },
      uSplashAge:  { value: -1.0 }, // >= 0 triggers expanding impact ring from boot stomp at 0.300s!
      uAlpha:      { value: 0.72 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uRippleAmp;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float d = length(uv - 0.5);
        pos.z += sin(d * 28.0 - uTime * 3.4) * 0.02 * uRippleAmp * (1.0 - d);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uBaseColor;
      uniform vec3 uSpecColor;
      uniform float uRedGlow;
      uniform float uRippleAmp;
      uniform float uSplashAge;
      uniform float uAlpha;
      varying vec2 vUv;
      ${NOISE_GLSL}
      void main() {
        vec2 flow = vec2(0.14, 0.10);
        float p0 = fract(uTime * 0.22);
        float p1 = fract(uTime * 0.22 + 0.5);
        float b = abs(2.0 * p0 - 1.0);
        float n0 = fbm(vUv * 8.0 - flow * p0 * 2.0);
        float n1 = fbm(vUv * 8.0 - flow * p1 * 2.0);
        float surf = mix(n0, n1, b);

        float r1 = length(vUv - vec2(0.5, 0.5));
        float ring1 = pow(max(0.0, sin(r1 * 34.0 - uTime * 4.4)), 6.0) * exp(-r1 * 5.0) * uRippleAmp;
        // Expanding boot splash ring in Shot 01A (0.300s+)
        float splashRing = 0.0;
        if (uSplashAge >= 0.0 && uSplashAge < 1.6) {
          float rad = 0.04 + uSplashAge * 0.36;
          float dR = abs(r1 - rad);
          splashRing = exp(-dR * 38.0) * (1.0 - uSplashAge / 1.6) * 1.4;
          float rad2 = max(0.0, rad - 0.08);
          splashRing += exp(-abs(r1 - rad2) * 44.0) * (1.0 - uSplashAge / 1.6) * 0.7;
        }

        vec3 col = mix(uBaseColor * 0.72, uSpecColor * 0.65, smoothstep(0.40, 0.80, surf));
        col += uSpecColor * (ring1 * 0.55 + splashRing * 0.90);
        col += vec3(0.95, 0.14, 0.18) * uRedGlow * (0.24 + 0.52 * smoothstep(0.3, 0.7, surf) + ring1 * 0.65);
        float edgeFade = 1.0 - smoothstep(0.36, 0.50, r1);
        gl_FragColor = vec4(col, uAlpha * edgeFade);
      }
    `,
  });
}

// ----------------------------------------------------------------------------
// 4. PILLAR 3: OVERHEAD INK-SWIRL TUNNEL (Shot 05B — Fixed Center, Clean Blackout!)
// ----------------------------------------------------------------------------
export function createInkMountainPortalMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 }, // 0 -> narrowing cyan seam ring, 0.5 -> ink ridges swallowing shell, 1 -> black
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

        // Fixed-center spiraling cyan seam that narrows smoothly until it vanishes at uProgress=1!
        float swirlA = ang + uProgress * 4.5 + 0.35 / max(r, 0.08);
        float tun = fbm(vec2(swirlA * 3.0, 1.2 / max(r, 0.09) - uTime * 2.8));
        float seamR = mix(0.42, 0.015, smoothstep(0.0, 0.92, uProgress));
        float cyanRing = exp(-abs(r - seamR) * 28.0) * (1.0 - smoothstep(0.88, 1.0, uProgress));

        vec3 tunnelCol = mix(vec3(0.02, 0.05, 0.12), vec3(0.18, 0.62, 0.88), smoothstep(0.35, 0.82, tun) * (1.0 - uProgress * 0.7));
        tunnelCol += vec3(0.32, 0.86, 1.0) * cyanRing * 1.15;

        // Rising ink-wash ridges closing inward from edges
        vec2 q = vec2(fbm(vUv * 4.2 + vec2(uTime * 0.2, 0.0)), fbm(vUv * 4.2 + vec2(3.1, -uTime * 0.18)));
        float ink = fbm(vUv * 5.2 + q * 2.0);
        float inkCover = smoothstep(0.58 - uProgress * 0.55, 0.18 - uProgress * 0.20, r + (ink - 0.5) * 0.25);
        vec3 col = mix(vec3(0.01, 0.015, 0.025), tunnelCol, inkCover);
        col *= (1.0 - smoothstep(0.90, 0.99, uProgress));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

// ----------------------------------------------------------------------------
// 5. PILLAR 3: GLITCHING RED SYSTEM WINDOW SHADER (Scene 08 — Cropped to Panel!)
// ----------------------------------------------------------------------------
export function createGlitchWindowMaterial(tex) {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    uniforms: {
      uMap:    { value: tex },
      uTime:   { value: 0 },
      uGlitch: { value: 0.25 },
      uFlash:  { value: 0.0 },
      uOpacity:{ value: 0.94 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uGlitch;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float jitter = sin(uv.y * 36.0 + uTime * 34.0) * 0.025 * uGlitch;
        pos.x += jitter;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uTime;
      uniform float uGlitch;
      uniform float uFlash;
      uniform float uOpacity;
      varying vec2 vUv;
      ${NOISE_GLSL}
      void main() {
        float row = floor(vUv.y * 28.0);
        float tear = (hash21(vec2(row, floor(uTime * 14.0))) - 0.5) * 0.10 * uGlitch;
        float burst = step(0.76, hash21(vec2(row * 1.7, floor(uTime * 10.0))));
        vec2 uv = clamp(vUv + vec2(tear * burst, 0.0), vec2(0.002), vec2(0.998));

        float ca = 0.009 * (0.3 + uGlitch * 1.4);
        float r = texture2D(uMap, clamp(uv + vec2(ca, 0.0), 0.0, 1.0)).r;
        float g = texture2D(uMap, uv).g;
        float b = texture2D(uMap, clamp(uv - vec2(ca, 0.0), 0.0, 1.0)).b;
        float a = texture2D(uMap, uv).a;

        float scan = 0.88 + 0.12 * sin(vUv.y * 220.0);
        // Restrained exposure so padlock icon stays crisp & never clips pure white!
        vec3 col = vec3(r, g, b) * scan * (0.95 + uFlash * 0.55);
        col += vec3(0.85, 0.12, 0.14) * uFlash * 0.35;
        gl_FragColor = vec4(col, a * uOpacity);
      }
    `,
  });
}

// ----------------------------------------------------------------------------
// 6. PILLAR 3: SCULPTED FLAME TONGUE SHADER (Palm Flame / Fist Flame / Fires)
// ----------------------------------------------------------------------------
export function createFlameAuraMaterial(innerHex = 0xffe48c, outerHex = 0xff420a) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime:  { value: 0 },
      uInner: { value: new THREE.Color(innerHex) },
      uOuter: { value: new THREE.Color(outerHex) },
      uPower: { value: 0.85 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPower;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float sway = sin(pos.y * 4.5 - uTime * 10.5 + pos.x * 3.0) * 0.14 * uv.y * uPower;
        pos.x += sway;
        pos.z += cos(pos.y * 3.8 - uTime * 9.0) * 0.10 * uv.y * uPower;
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
        float ang = vUv.x * 6.2831853;
        vec2 p = vec2(cos(ang) * 1.8, sin(ang) * 1.8) + vec2(0.0, vUv.y * 3.8 - uTime * 4.2);
        float n = fbm(p);
        float taper = pow(max(0.0, 1.0 - vUv.y), 1.55);
        float flame = smoothstep(0.34, 0.84, n * 0.75 + taper * 0.62);
        float edge = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.68, 1.0, vUv.y));
        float alpha = flame * edge * 0.78 * uPower;
        if (alpha < 0.015) discard;
        vec3 col = mix(uOuter, uInner, smoothstep(0.52, 0.94, flame * taper + 0.18));
        gl_FragColor = vec4(col * (1.05 + uPower * 0.25), alpha);
      }
    `,
  });
}

// ----------------------------------------------------------------------------
// 7. PILLAR 4: VOLUMETRIC GOD RAYS (Fresnel-Softened Dust-Turbulence Beams)
// ----------------------------------------------------------------------------
export function createGodRayMaterial(hexColor = 0xffdca0, opacity = 0.20) {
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
        float facing = pow(abs(dot(normalize(vNormalV), normalize(vViewDir))), 1.9);
        float vFade = smoothstep(0.0, 0.26, vUv.y) * pow(1.0 - vUv.y, 1.55);
        float streaks = 0.65 + 0.35 * fbm(vec2(vUv.x * 12.0, vUv.y * 2.2 - uTime * 0.22));
        float a = facing * vFade * streaks * uOpacity;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor * 1.15, a);
      }
    `,
  });
}

// ----------------------------------------------------------------------------
// 8. PILLAR 3: VERTEX CLOTH WIND DISPLACEMENT HOOK (Coats, Sashes & War Banners)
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
