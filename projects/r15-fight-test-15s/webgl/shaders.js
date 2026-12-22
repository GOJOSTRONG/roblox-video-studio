// ============================================================================
// Shaders for R15 60fps Combat Showcase (Cinematic Grade + AO + Impact Flash + Slash Ribbon)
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
    uVignette:    { value: 0.22 },
    uWarmth:      { value: 0.08 },
    uImpactFlash: { value: 0.0 },
    uTime:        { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uAOStrength, uVignette, uWarmth, uImpactFlash, uTime;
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
      vec3 grade = mix(vec3(1.0), vec3(1.06, 0.98, 0.90), uWarmth);
      col *= grade;
      vec2 d = (vUv - 0.5) * vec2(1.0, 1.12);
      col *= (1.0 - smoothstep(0.38, 0.90, length(d)) * uVignette);

      if (uImpactFlash > 0.5) {
        float gx = luma(texture2D(tDiffuse, vUv + vec2(2.0, 0.0) * px).rgb) - luma(texture2D(tDiffuse, vUv - vec2(2.0, 0.0) * px).rgb);
        float gy = luma(texture2D(tDiffuse, vUv + vec2(0.0, 2.0) * px).rgb) - luma(texture2D(tDiffuse, vUv - vec2(0.0, 2.0) * px).rgb);
        float edge = smoothstep(0.06, 0.20, length(vec2(gx, gy)));
        float bw = step(0.42, lC);
        vec2 sc = vUv - vec2(0.50, 0.48);
        float ang = atan(sc.y, sc.x);
        float dist = length(sc);
        float rays = step(0.82, fract(sin(floor(ang * 32.0) * 91.7) * 43758.5)) * smoothstep(0.14, 0.44, dist);
        float ink = max(bw * 0.88, max(edge, rays));
        col = uImpactFlash > 1.5 ? vec3(1.0 - ink) : vec3(ink);
      }
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export function createSlashArcMaterial(mainHex = 0x52e0ff, coreHex = 0xffffff) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.0 },
      uMain: { value: new THREE.Color(mainHex) },
      uCore: { value: new THREE.Color(coreHex) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE_GLSL}
      uniform float uTime, uOpacity;
      uniform vec3 uMain, uCore;
      varying vec2 vUv;
      void main() {
        if (uOpacity < 0.01) discard;
        float n = fbm(vec2(vUv.x * 6.0 - uTime * 8.0, vUv.y * 4.0));
        float trail = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.14, vUv.x);
        float edge = smoothstep(0.16, 0.68, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float core = smoothstep(0.54, 0.84, vUv.y) * trail;
        float alpha = (edge * (0.55 + 0.45 * n) * trail + core * 0.6) * uOpacity;
        if (alpha < 0.02) discard;
        vec3 col = mix(uMain, uCore, clamp(core * 1.15, 0.0, 1.0));
        gl_FragColor = vec4(col * 1.75, clamp(alpha, 0.0, 1.0));
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

export function createShockRingMaterial(hex = 0x8be4ff) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(hex) },
      uOpacity: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        if (uOpacity < 0.01) discard;
        float d = length(vUv - 0.5) * 2.0;
        float ring = smoothstep(0.60, 0.82, d) * smoothstep(1.0, 0.86, d);
        float alpha = ring * uOpacity;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(uColor * 1.9, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}
