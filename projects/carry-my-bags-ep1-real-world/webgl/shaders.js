// ============================================================================
// Elseworld 4-Pillar + Anime Holographic System GLSL Shader Library (Ep 1 R15)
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
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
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

export const CinematicGradeAOShader = {
  uniforms: {
    tDiffuse:     { value: null },
    uResolution:  { value: new THREE.Vector2(1080, 1920) },
    uAOStrength:  { value: 0.28 },
    uVignette:    { value: 0.24 },
    uWarmth:      { value: 0.0 },
    uImpactFlash: { value: 0.0 },
    uBlackFade:   { value: 0.0 },
    uTime:        { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uAOStrength, uVignette, uWarmth, uImpactFlash, uBlackFade, uTime;
    varying vec2 vUv;
    float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

    void main() {
      vec2 px = 1.0 / uResolution;
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      float lC = luma(col);
      float avgN = 0.25 * (
        luma(texture2D(tDiffuse, vUv + vec2(0.0,  2.0) * px).rgb) +
        luma(texture2D(tDiffuse, vUv + vec2(0.0, -2.0) * px).rgb) +
        luma(texture2D(tDiffuse, vUv + vec2( 2.0, 0.0) * px).rgb) +
        luma(texture2D(tDiffuse, vUv + vec2(-2.0, 0.0) * px).rgb)
      );
      col *= (1.0 - clamp((avgN - lC) * 2.1, 0.0, 1.0) * uAOStrength);
      vec3 grade = mix(vec3(1.0), uWarmth >= 0.0 ? vec3(1.08, 0.97, 0.86) : vec3(0.89, 0.95, 1.08), abs(uWarmth) * 0.58);
      col *= grade;
      vec2 d = (vUv - 0.5) * vec2(1.0, 1.12);
      col *= (1.0 - smoothstep(0.36, 0.90, length(d)) * uVignette);

      if (uImpactFlash > 0.5) {
        float gx = luma(texture2D(tDiffuse, vUv + vec2(2.0, 0.0) * px).rgb) - luma(texture2D(tDiffuse, vUv - vec2(2.0, 0.0) * px).rgb);
        float gy = luma(texture2D(tDiffuse, vUv + vec2(0.0, 2.0) * px).rgb) - luma(texture2D(tDiffuse, vUv - vec2(0.0, 2.0) * px).rgb);
        float edge = smoothstep(0.05, 0.19, length(vec2(gx, gy)));
        float bw = step(0.38, lC);
        vec2 sc = vUv - vec2(0.50, 0.48);
        float ang = atan(sc.y, sc.x);
        float dist = length(sc);
        float rays = step(0.80, fract(sin(floor(ang * 32.0) * 91.7) * 43758.5)) * smoothstep(0.14, 0.42, dist);
        float ink = max(bw * 0.88, max(edge, rays));
        col = uImpactFlash > 1.5 ? vec3(1.0 - ink) : vec3(ink);
      }
      col = mix(col, vec3(0.0), clamp(uBlackFade, 0.0, 1.0));
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export function createInkMountainTunnelMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uProgress: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE_GLSL}
      uniform float uTime, uProgress;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float ang = atan(p.y, p.x);
        float swirl = fbm(vec2(ang * 2.8 + uTime * 1.4, r * 3.8 - uTime * 2.6));
        float streaks = smoothstep(0.45, 0.88, sin(ang * 14.0 + r * 7.0 - uTime * 5.0) * 0.5 + 0.5);
        vec3 ink = vec3(0.02, 0.04, 0.09);
        vec3 cyan = vec3(0.12, 0.72, 0.96);
        vec3 crimson = vec3(0.88, 0.18, 0.34);
        vec3 col = mix(ink, mix(cyan, crimson, clamp(uProgress * 0.75, 0.0, 1.0)), swirl * 0.65 + streaks * 0.35 * smoothstep(0.12, 0.85, r));
        col *= smoothstep(0.06, 0.45, r);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
}

export function createGodRayMaterial(colorHex = 0xffe4a8, opacity = 0.22) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV, vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE_GLSL}
      uniform float uTime, uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormalV, vViewDir;
      void main() {
        float fres = pow(abs(dot(vNormalV, vViewDir)), 1.75);
        float vFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.20, vUv.y);
        float dust = 0.78 + 0.22 * fbm(vec2(vUv.x * 6.0, vUv.y * 4.0 - uTime * 0.35));
        gl_FragColor = vec4(uColor * 1.25, fres * vFade * dust * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

export function createPuddleMaterial(baseHex = 0x0b1f38, hiHex = 0x45ccff) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Color(baseHex) },
      uHiColor: { value: new THREE.Color(hiHex) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE_GLSL}
      uniform float uTime;
      uniform vec3 uBaseColor, uHiColor;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - 0.5;
        float dist = length(c);
        float r1 = sin(dist * 34.0 - uTime * 7.5) * 0.5 + 0.5;
        float n = fbm(vUv * 7.0 + vec2(uTime * 0.2, -uTime * 0.16));
        float spec = smoothstep(0.54, 0.85, mix(n, r1, 0.35));
        vec3 col = mix(uBaseColor, uHiColor, spec * 0.72);
        float mask = smoothstep(0.50, 0.32, dist);
        gl_FragColor = vec4(col, mask * 0.82);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
}

export function createHoloPanelMaterial(tex) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: tex },
      uTime: { value: 0 },
      uGlitch: { value: 0 },
      uOpacity: { value: 1.0 },
      uGlow: { value: 1.18 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uTime, uGlitch, uOpacity, uGlow;
      varying vec2 vUv;
      void main() {
        vec2 uv = vUv;
        float tear = 0.0;
        if (uGlitch > 0.01) {
          float band = floor(uv.y * 18.0);
          float rnd = fract(sin(band * 127.1 + floor(uTime * 22.0) * 311.7) * 43758.5);
          tear = (rnd - 0.5) * 0.08 * uGlitch * step(0.62, rnd);
          uv.x += tear;
        }
        float rgbOff = 0.006 * uGlitch;
        vec4 sR = texture2D(uMap, uv + vec2(rgbOff, 0.0));
        vec4 sG = texture2D(uMap, uv);
        vec4 sB = texture2D(uMap, uv - vec2(rgbOff, 0.0));
        vec3 col = vec3(sR.r, sG.g, sB.b) * uGlow;
        float a = max(sG.a, max(sR.a, sB.a)) * uOpacity;
        if (a < 0.01) discard;
        // Subtle animated holographic scanline & color-preserving sheen (zero white washout on pure letters!)
        float scan = 0.96 + 0.04 * sin(uv.y * 190.0 - uTime * 9.0);
        float sweep = exp(-pow((uv.x + uv.y * 0.45 - fract(uTime * 0.32) * 1.8 + 0.25) * 5.0, 2.0)) * 0.16 * smoothstep(0.35, 0.95, sG.a);
        col = col * scan + col * sweep;
        gl_FragColor = vec4(col, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}
