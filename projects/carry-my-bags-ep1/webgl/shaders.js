// ============================================================================
// Hybrid Elseworld 4-Pillar + Mount Hua Plum-Blossom GLSL Shader Library (Ep 1)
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
    uAOStrength:  { value: 0.30 },
    uVignette:    { value: 0.26 },
    uWarmth:      { value: 0.0 },
    uBlurAmount:  { value: 0.0 },
    uImpactFlash: { value: 0.0 },
    uWhiteFade:   { value: 0.0 },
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
    uniform float uAOStrength, uVignette, uWarmth, uBlurAmount, uImpactFlash, uWhiteFade, uBlackFade, uTime;
    varying vec2 vUv;
    float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

    void main() {
      vec2 px = 1.0 / uResolution;
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      if (uBlurAmount > 0.004) {
        float r = uBlurAmount * 7.5;
        vec3 acc = col * 0.28;
        acc += texture2D(tDiffuse, vUv + vec2( r,  0.0) * px).rgb * 0.18;
        acc += texture2D(tDiffuse, vUv + vec2(-r,  0.0) * px).rgb * 0.18;
        acc += texture2D(tDiffuse, vUv + vec2( 0.0,  r) * px).rgb * 0.18;
        acc += texture2D(tDiffuse, vUv + vec2( 0.0, -r) * px).rgb * 0.18;
        col = acc;
      }
      float lC = luma(col);
      float avgN = 0.25 * (
        luma(texture2D(tDiffuse, vUv + vec2(0.0,  2.0) * px).rgb) +
        luma(texture2D(tDiffuse, vUv + vec2(0.0, -2.0) * px).rgb) +
        luma(texture2D(tDiffuse, vUv + vec2( 2.0, 0.0) * px).rgb) +
        luma(texture2D(tDiffuse, vUv + vec2(-2.0, 0.0) * px).rgb)
      );
      col *= (1.0 - clamp((avgN - lC) * 2.2, 0.0, 1.0) * uAOStrength);
      vec3 grade = mix(vec3(1.0), uWarmth >= 0.0 ? vec3(1.07, 0.97, 0.87) : vec3(0.89, 0.94, 1.07), abs(uWarmth) * 0.60);
      col *= grade;
      vec2 d = (vUv - 0.5) * vec2(1.0, 1.12);
      col *= (1.0 - smoothstep(0.35, 0.88, length(d)) * uVignette);

      if (uImpactFlash > 0.5) {
        float gx = luma(texture2D(tDiffuse, vUv + vec2(2.0, 0.0) * px).rgb) - luma(texture2D(tDiffuse, vUv - vec2(2.0, 0.0) * px).rgb);
        float gy = luma(texture2D(tDiffuse, vUv + vec2(0.0, 2.0) * px).rgb) - luma(texture2D(tDiffuse, vUv - vec2(0.0, 2.0) * px).rgb);
        float edge = smoothstep(0.06, 0.20, length(vec2(gx, gy)));
        float bw = step(0.40, lC);
        vec2 sc = vUv - vec2(0.50, 0.48);
        float ang = atan(sc.y, sc.x);
        float dist = length(sc);
        float rays = step(0.82, fract(sin(floor(ang * 30.0) * 91.7) * 43758.5)) * smoothstep(0.14, 0.42, dist);
        float ink = max(bw * 0.88, max(edge, rays));
        col = uImpactFlash > 1.5 ? vec3(1.0 - ink) : vec3(ink);
      }
      col = mix(col, vec3(1.0), clamp(uWhiteFade, 0.0, 1.0));
      col = mix(col, vec3(0.0), clamp(uBlackFade, 0.0, 1.0));
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export function createWaterFlowMaterial(baseHex = 0x0b1d2e, hiHex = 0x5cb8f5) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Color(baseHex) },
      uHiColor: { value: new THREE.Color(hiHex) },
      uRedGlow: { value: 0.0 },
      uSplashAge: { value: -1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE_GLSL}
      uniform float uTime, uRedGlow, uSplashAge;
      uniform vec3 uBaseColor, uHiColor;
      varying vec2 vUv;
      void main() {
        float w1 = fbm(vUv * 5.0 + vec2(uTime * 0.14, uTime * 0.10));
        float w2 = fbm(vUv * 9.0 - vec2(uTime * 0.12, -uTime * 0.14));
        float comb = mix(w1, w2, 0.5);
        float rim = smoothstep(0.60, 0.82, comb);
        vec3 col = mix(uBaseColor, uHiColor, rim * 0.48);
        if (uSplashAge >= 0.0 && uSplashAge < 1.6) {
          float dist = length(vUv - vec2(0.54, 0.50));
          float ring = smoothstep(0.04, 0.0, abs(dist - uSplashAge * 0.42)) * (1.0 - uSplashAge / 1.6);
          col += vec3(0.55, 0.85, 1.0) * ring * 0.85;
        }
        if (uRedGlow > 0.01) {
          col += vec3(0.88, 0.14, 0.18) * uRedGlow * (0.28 + 0.55 * rim);
        }
        float edgeMask = smoothstep(0.02, 0.18, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
        gl_FragColor = vec4(col, edgeMask * 0.90);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
}

export function createInkMountainTunnelMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uProgress: { value: 0 } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${NOISE_GLSL}
      uniform float uTime, uProgress;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p), a = atan(p.y, p.x);
        float ridge = fbm(vec2(a * 3.0 + uTime * 0.35, r * 7.5 - uTime * 1.4));
        float mist = fbm(vec2(a * 5.0 - uTime * 0.25, r * 4.5 - uTime * 0.9));
        vec3 inkCol = mix(vec3(0.03, 0.05, 0.09), vec3(0.18, 0.30, 0.44), smoothstep(0.28, 0.72, ridge));
        inkCol += vec3(0.22, 0.68, 0.94) * smoothstep(0.62, 0.88, mist) * 0.42;
        inkCol *= smoothstep(0.03, 0.26, r);
        inkCol *= (1.0 - smoothstep(0.75, 0.98, uProgress));
        gl_FragColor = vec4(inkCol, 0.95);
      }
    `,
    transparent: true, side: THREE.DoubleSide, depthWrite: false,
  });
}

export function createSystemWindowMaterial(tex, glowHex = 0xff2c38) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTex: { value: tex },
      uTime: { value: 0 },
      uGlitch: { value: 0.0 },
      uFlash: { value: 0.0 },
      uGlowCol: { value: new THREE.Color(glowHex) },
    },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${NOISE_GLSL}
      uniform sampler2D uTex;
      uniform float uTime, uGlitch, uFlash;
      uniform vec3 uGlowCol;
      varying vec2 vUv;
      void main() {
        vec2 uv = vUv;
        float band = step(0.84, hash21(vec2(floor(uv.y * 24.0), floor(uTime * 18.0))));
        uv.x += band * uGlitch * 0.04 * (hash21(vec2(uTime, uv.y)) - 0.5);
        vec4 s = texture2D(uTex, clamp(uv, 0.0, 1.0));
        float scan = 0.90 + 0.10 * sin(vUv.y * 150.0 + uTime * 7.0);
        vec3 col = s.rgb * scan + uGlowCol * uFlash * 0.40;
        gl_FragColor = vec4(col, s.a * 0.96);
      }
    `,
    transparent: true, side: THREE.DoubleSide, depthWrite: false,
  });
}

export function createFlameAuraMaterial(innerHex = 0xffe492, outerHex = 0xff4612) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uInner: { value: new THREE.Color(innerHex) }, uOuter: { value: new THREE.Color(outerHex) } },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float taper = pow(max(0.0, 1.0 - uv.y), 0.72);
        pos.x *= 0.35 + 0.65 * taper;
        pos.z *= 0.35 + 0.65 * taper;
        pos.x += sin(uv.y * 8.0 - uTime * 11.0) * 0.08 * uv.y;
        pos.z += cos(uv.y * 7.0 - uTime * 9.5) * 0.07 * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE_GLSL}
      uniform float uTime;
      uniform vec3 uInner, uOuter;
      varying vec2 vUv;
      void main() {
        float n = fbm(vec2(vUv.x * 4.8, vUv.y * 3.6 - uTime * 4.4));
        float mask = smoothstep(0.04, 0.28, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float flame = smoothstep(0.32, 0.78, n + (1.0 - vUv.y) * 0.36) * mask;
        if (flame < 0.04) discard;
        vec3 col = mix(uOuter, uInner, smoothstep(0.34, 0.80, flame));
        gl_FragColor = vec4(col * 1.45, flame * 0.88);
      }
    `,
    transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
  });
}

export function createPlumSwordArcMaterial(mainHex = 0xff6ea8, coreHex = 0xfff0b8) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.0 },
      uMain: { value: new THREE.Color(mainHex) },
      uCore: { value: new THREE.Color(coreHex) },
    },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${NOISE_GLSL}
      uniform float uTime, uOpacity;
      uniform vec3 uMain, uCore;
      varying vec2 vUv;
      void main() {
        if (uOpacity < 0.01) discard;
        float n = fbm(vec2(vUv.x * 6.0 - uTime * 6.0, vUv.y * 4.0));
        float trail = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.15, vUv.x);
        float edge = smoothstep(0.18, 0.65, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
        float a = trail * edge * (0.65 + 0.55 * n) * uOpacity;
        vec3 col = mix(uMain, uCore, smoothstep(0.45, 0.85, vUv.y));
        gl_FragColor = vec4(col * 1.65, a);
      }
    `,
    transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
  });
}

export function createGodRayMaterial(colorHex = 0xffcc72, opacity = 0.20) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(colorHex) }, uOpacity: { value: opacity } },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vNormal, vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE_GLSL}
      uniform float uTime, uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv; varying vec3 vNormal, vViewDir;
      void main() {
        float fresnel = pow(abs(dot(vNormal, vViewDir)), 1.6);
        float fade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float dust = 0.78 + 0.22 * fbm(vec2(vUv.x * 4.0 + uTime * 0.06, vUv.y * 3.0 - uTime * 0.10));
        gl_FragColor = vec4(uColor, fresnel * fade * dust * uOpacity);
      }
    `,
    transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
  });
}

export function applyClothWind(mesh, windUniforms) {
  if (!mesh || !mesh.isMesh || !mesh.material) return;
  mesh.material = mesh.material.clone();
  mesh.material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniforms.uWindTime;
    shader.uniforms.uWindStrength = windUniforms.uWindStrength;
    shader.vertexShader = 'uniform float uWindTime;\nuniform float uWindStrength;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float clothPin = clamp((1.0 - transformed.y) * 0.55, 0.0, 1.0);
       transformed.z += sin(uWindTime * 4.2 + transformed.x * 2.5 + transformed.y * 2.0) * 0.13 * clothPin * uWindStrength;
       transformed.x += cos(uWindTime * 3.4 + transformed.y * 2.8) * 0.05 * clothPin * uWindStrength;`
    );
  };
  mesh.material.needsUpdate = true;
}
