// ============================================================================
// 12 Bespoke Sakuga Combat GLSL Shaders & Post-Processing — Episode 10
// (Gary vs Briggs Warehouse Fight — 40-VM Ultra 60 FPS)
// ============================================================================
// Pure deterministic f(t) shaders (bit-identical across all 40 GHA VMs!).
// Covers EVERY effect from Super Cube (vdi6paK_6hY):
//   1. VioletForearmAuraShader     (Briggs violet->magenta forearm & leg charge)
//   2. LaserSliceBeamShader        (Magenta-white two-finger bottle beam slice)
//   3. SmearSlashArcShader         (3D punch/kick/Wing-Chun hand smear trails)
//   4. PaintSplashRibbonShader     (Act 3 white paint bucket splash arc)
//   5. DustWaveConeShader          (Act 3 blinding sand wave & Act 5 shock cone)
//   6. ShockwaveImpactRingShader   (Concentric crimson/white/gold impact rings)
//   7. CrimsonLaserWhipShader      (Act 4 glowing red puppet tether string)
//   8. EmeraldCrescentBladeShader  (Act 4 giant neon-emerald crescent slashes)
//   9. EmeraldCubeEdgeShader       (Dark sliced concrete cubes with glowing rims)
//  10. GoldenDustTornadoShader     (Act 5 colossal swirling golden dust vortex)
//  11. RadialSpeedLineDomeShader   (Act 5 fiery sunset anime radial speed lines)
//  12. SakugaGradeImpactPostShader (Golden/Dark-Teal/Solarized-Violet LUT +
//                                   2-Frame B&W Impact Flash + Chroma Shake + AO)
// ============================================================================
import * as THREE from 'three';

const NOISE_GLSL = /* glsl */ `
float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 41.3);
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
float fbm3(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 3; i++) {
    v += a * vnoise(p);
    p = rot * p * 2.05 + vec2(11.3, 6.7);
    a *= 0.5;
  }
  return v;
}
`;

// 1. Electric Violet -> Magenta Forearm / Shin Plasma Aura
export function createVioletAuraMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime:    { value: 0 },
      uOpacity: { value: 0 },
      uMagMix:  { value: 0 }, // 0 = electric violet (#b038ff), 1 = hot magenta (#ff2e88)
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vN, vV;
      void main() {
        vUv = uv;
        vec3 p = position;
        float wave = sin(p.y * 12.0 - uTime * 18.0 + p.x * 8.0) * 0.028;
        p += normal * wave;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE_GLSL}
      uniform float uTime, uOpacity, uMagMix;
      varying vec2 vUv;
      varying vec3 vN, vV;
      void main() {
        if (uOpacity < 0.01) discard;
        float ph0 = fract(uTime * 1.8);
        float ph1 = fract(uTime * 1.8 + 0.5);
        float bl = abs(2.0 * ph0 - 1.0);
        float n0 = fbm3(vec2(vUv.x * 6.0, vUv.y * 4.0 - ph0 * 3.0));
        float n1 = fbm3(vec2(vUv.x * 6.0 + 3.1, vUv.y * 4.0 - ph1 * 3.0));
        float fl = mix(n0, n1, bl);
        float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.45);
        float endFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float alpha = clamp((fres * 0.95 + fl * 0.72) * endFade * uOpacity, 0.0, 1.0);
        if (alpha < 0.02) discard;
        vec3 violet = vec3(0.74, 0.22, 1.00);
        vec3 mag    = vec3(1.00, 0.18, 0.58);
        vec3 base = mix(violet, mag, uMagMix);
        vec3 col = mix(base, vec3(1.0, 0.90, 1.0), smoothstep(0.56, 0.88, fl + fres * 0.35));
        gl_FragColor = vec4(col * 2.1, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

// 2. Horizontal Magenta-White Bottle Laser Slice Beam (0:17.5)
export function createLaserSliceMaterial(hexMain = 0xff52d8, hexCore = 0xffffff) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uOpacity: { value: 0 },
      uMain:    { value: new THREE.Color(hexMain) },
      uCore:    { value: new THREE.Color(hexCore) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform vec3 uMain, uCore;
      varying vec2 vUv;
      void main() {
        if (uOpacity < 0.01) discard;
        float dy = abs(vUv.y - 0.5) * 2.0;
        float beam = exp(-dy * 4.5);
        float core = exp(-dy * 14.0);
        float xFade = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
        vec3 col = mix(uMain, uCore, clamp(core * 1.4, 0.0, 1.0)) * 2.4;
        gl_FragColor = vec4(col, clamp(beam * xFade * uOpacity, 0.0, 1.0));
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

// 3. 3D Martial Smear / Slash Arc (Punches, Kicks, Wing Chun Multi-Hand Blurs)
export function createSmearSlashMaterial(mainHex = 0xfff0d4, coreHex = 0xffffff) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime:    { value: 0 },
      uOpacity: { value: 0 },
      uMain:    { value: new THREE.Color(mainHex) },
      uCore:    { value: new THREE.Color(coreHex) },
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
        float streak = fbm3(vec2(vUv.x * 8.0 - uTime * 16.0, vUv.y * 5.0));
        float along = smoothstep(0.0, 0.20, vUv.x) * smoothstep(1.0, 0.10, vUv.x);
        float across = smoothstep(0.12, 0.65, vUv.y) * smoothstep(1.0, 0.80, vUv.y);
        float core = smoothstep(0.55, 0.84, vUv.y) * along;
        float alpha = clamp((across * (0.50 + 0.50 * streak) * along + core * 0.65) * uOpacity, 0.0, 1.0);
        if (alpha < 0.02) discard;
        vec3 col = mix(uMain, uCore, clamp(core * 1.2, 0.0, 1.0)) * 1.85;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

// 4. Opaque Glossy White Paint Splash Ribbon (Act 3 Chair & Paint Bucket Kick 0:35.8)
export function createPaintSplashMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime:     { value: 0 },
      uProgress: { value: 0 },
      uOpacity:  { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE_GLSL}
      uniform float uTime, uProgress, uOpacity;
      varying vec2 vUv;
      void main() {
        if (uOpacity < 0.01) discard;
        float n = fbm3(vec2(vUv.x * 7.0, vUv.y * 5.0 + uProgress * 2.0));
        float wave = smoothstep(0.0, 0.18, vUv.x) * smoothstep(clamp(uProgress * 1.25, 0.05, 1.1), clamp(uProgress * 1.25 - 0.25, 0.0, 1.0), vUv.x);
        float edge = smoothstep(0.28, 0.48, 1.0 - abs(vUv.y - 0.5) * 1.9 + (n - 0.48) * 0.55);
        float a = clamp(wave * edge * uOpacity, 0.0, 1.0);
        if (a < 0.05) discard;
        vec3 col = mix(vec3(0.92, 0.88, 0.84), vec3(1.0, 0.99, 0.97), smoothstep(0.35, 0.75, n));
        gl_FragColor = vec4(col, a);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

// 5. Volumetric Sand-Wave / Supersonic Dust Shock-Cone Material (0:40.5, 1:37.0)
export function createDustWaveMaterial(hexMain = 0xd9a87a, hexLit = 0xffe4be) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime:    { value: 0 },
      uOpacity: { value: 0 },
      uMain:    { value: new THREE.Color(hexMain) },
      uLit:     { value: new THREE.Color(hexLit) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vN, vV;
      void main() {
        vUv = uv;
        vec3 p = position;
        p += normal * (sin(p.x * 5.0 + uTime * 14.0) * cos(p.y * 4.0 - uTime * 11.0) * 0.09);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE_GLSL}
      uniform float uTime, uOpacity;
      uniform vec3 uMain, uLit;
      varying vec2 vUv;
      varying vec3 vN, vV;
      void main() {
        if (uOpacity < 0.01) discard;
        float n = fbm3(vec2(vUv.x * 6.0 - uTime * 4.2, vUv.y * 5.0));
        float soft = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.20, vUv.x);
        float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.2);
        float a = clamp((0.45 + 0.55 * n) * soft * (1.0 - rim * 0.35) * uOpacity, 0.0, 0.92);
        if (a < 0.02) discard;
        vec3 col = mix(uMain, uLit, clamp(n * 0.8 + rim * 0.4, 0.0, 1.0));
        gl_FragColor = vec4(col, a);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

// 6. Concentric Impact Shockwave Ring (Chest Palm 1:05, Cross-Punch 1:29, Jacket Bulge 1:30)
export function createShockwaveRingMaterial(hexColor = 0xff5a2c) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor:   { value: new THREE.Color(hexColor) },
      uOpacity: { value: 0 },
      uRings:   { value: 1.0 }, // 1.0 = single ring, 3.0 = triple concentric rings!
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity, uRings;
      varying vec2 vUv;
      void main() {
        if (uOpacity < 0.01) discard;
        float d = length(vUv - 0.5) * 2.0;
        if (d > 1.0) discard;
        float band = 0.0;
        if (uRings > 2.0) {
          float r1 = smoothstep(0.26, 0.30, d) * smoothstep(0.35, 0.31, d);
          float r2 = smoothstep(0.55, 0.59, d) * smoothstep(0.64, 0.60, d);
          float r3 = smoothstep(0.84, 0.89, d) * smoothstep(0.98, 0.92, d);
          band = max(r1, max(r2, r3));
        } else {
          band = smoothstep(0.84, 0.92, d) * smoothstep(1.0, 0.95, d);
        }
        float a = clamp(band * uOpacity * 0.72, 0.0, 0.72);
        if (a < 0.02) discard;
        gl_FragColor = vec4(mix(uColor, vec3(1.0), band * 0.35) * 1.45, a);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

// 7. Crimson Laser Puppet Whip-Wire (Act 4 1:08.5 – 1:31.5)
export function createCrimsonWhipMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime:    { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime, uOpacity;
      varying vec2 vUv;
      void main() {
        if (uOpacity < 0.01) discard;
        float pulse = 0.82 + 0.18 * sin(vUv.x * 28.0 - uTime * 36.0);
        float core = exp(-abs(vUv.y - 0.5) * 7.0);
        vec3 col = mix(vec3(1.0, 0.06, 0.18), vec3(1.0, 0.92, 0.94), core * 0.85) * (2.6 * pulse);
        gl_FragColor = vec4(col, clamp(uOpacity, 0.0, 1.0));
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

// 8. Giant Neon Emerald Crescent Energy Blade (Act 4 1:12.5 – 1:21.5)
export function createEmeraldBladeMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime:    { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE_GLSL}
      uniform float uTime, uOpacity;
      varying vec2 vUv;
      void main() {
        if (uOpacity < 0.01) discard;
        float n = fbm3(vec2(vUv.x * 5.0 - uTime * 14.0, vUv.y * 4.0));
        float arc = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.14, vUv.x);
        float blade = smoothstep(0.14, 0.72, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        float edgeHot = smoothstep(0.64, 0.90, vUv.y) * arc;
        float a = clamp((blade * (0.58 + 0.32 * n) * arc + edgeHot * 0.72) * uOpacity, 0.0, 0.95);
        if (a < 0.03) discard;
        vec3 col = mix(vec3(0.04, 0.88, 0.54), vec3(0.84, 1.0, 0.94), clamp(edgeHot * 1.15, 0.0, 1.0)) * 1.65;
        gl_FragColor = vec4(col, a);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

// 9. Sliced Concrete Cube Material With Neon Emerald Rim Glow (Act 4 Cube Storm!)
export function createEmeraldCubeMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uEmeraldGlow: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vN, vV, vLocal;
      void main() {
        vLocal = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uEmeraldGlow;
      varying vec3 vN, vV, vLocal;
      void main() {
        float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.75);
        vec3 darkConc = vec3(0.10, 0.14, 0.16);
        vec3 lightDir = normalize(vec3(0.4, 0.8, 0.5));
        float ndl = max(0.25, dot(normalize(vN), lightDir));
        vec3 base = darkConc * ndl;
        vec3 edge = vec3(0.24, 1.0, 0.72) * (fres * 1.85 + 0.16) * uEmeraldGlow;
        gl_FragColor = vec4(base + edge, 1.0);
      }
    `,
  });
}

// 10. Colossal Swirling Golden Dust Tornado Vortex (Act 5 1:23.2 – 1:25.2)
export function createGoldenTornadoMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime:    { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vN, vV;
      void main() {
        vUv = uv;
        vec3 p = position;
        float twist = p.y * 0.56 - uTime * 8.5;
        float ca = cos(twist), sa = sin(twist);
        p.xz = mat2(ca, -sa, sa, ca) * p.xz;
        float flare = 1.0 + pow(clamp(uv.y, 0.0, 1.0), 1.35) * 1.30;
        p.xz *= flare;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE_GLSL}
      uniform float uTime, uOpacity;
      varying vec2 vUv;
      varying vec3 vN, vV;
      void main() {
        if (uOpacity < 0.01) discard;
        float swirl = fbm3(vec2(vUv.x * 10.0 - uTime * 5.8, vUv.y * 5.5 - uTime * 2.8));
        float ribs = 0.5 + 0.5 * sin(vUv.y * 28.0 - vUv.x * 12.0 - uTime * 14.0);
        float band = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
        float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.25);
        float a = clamp((swirl * 0.85 + ribs * 0.28 + rim * 0.30) * band * uOpacity, 0.0, 0.94);
        if (a < 0.04) discard;
        vec3 dustDark = vec3(0.24, 0.13, 0.06);
        vec3 dustMid  = vec3(0.66, 0.42, 0.22);
        vec3 dustGold = vec3(1.00, 0.78, 0.48);
        vec3 col = mix(dustDark, dustMid, smoothstep(0.22, 0.62, swirl * 0.85 + ribs * 0.25));
        col = mix(col, dustGold, smoothstep(0.58, 0.95, rim * 0.75 + swirl * 0.45));
        gl_FragColor = vec4(col, a);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

// 10b. Compact Fresnel Edge-Only Directional Jacket-Back Shock Cone (replaces giant white sphere!)
export function createShockConeMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime:    { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vN, vV;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE_GLSL}
      uniform float uTime, uOpacity;
      varying vec2 vUv;
      varying vec3 vN, vV;
      void main() {
        if (uOpacity < 0.01) discard;
        float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.85);
        float streak = fbm3(vec2(vUv.x * 10.0, vUv.y * 6.0 - uTime * 16.0));
        float tipFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
        float a = clamp((fres * 0.92 + streak * 0.28) * tipFade * uOpacity, 0.0, 0.72);
        if (a < 0.03) discard;
        vec3 col = mix(vec3(1.0, 0.86, 0.62), vec3(1.0, 1.0, 1.0), fres);
        gl_FragColor = vec4(col * 1.18, a);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

// 11. Fiery Sunset Anime Radial Speed-Line Backdrop Dome (Act 5 1:24.5 – 1:28.8)
export function createRadialSpeedDomeMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime:    { value: 0 },
      uOpacity: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE_GLSL}
      uniform float uTime, uOpacity;
      varying vec2 vUv;
      void main() {
        if (uOpacity < 0.01) discard;
        vec2 c = vUv - 0.5;
        float ang = atan(c.y, c.x);
        float dist = length(c);
        float rays = vnoise(vec2(ang * 24.0, dist * 3.0 - uTime * 22.0));
        float sharp = smoothstep(0.32, 0.78, rays);
        vec3 deepOr = vec3(0.86, 0.34, 0.14);
        vec3 hotGold = vec3(1.00, 0.84, 0.52);
        vec3 col = mix(deepOr, hotGold, sharp) * (1.0 + 0.35 * smoothstep(0.55, 0.05, dist));
        gl_FragColor = vec4(col, clamp(uOpacity, 0.0, 1.0));
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

// 12. Master Sakuga Post-Process Pass:
//     Color-Script LUT (Golden Sunset / Dark Teal Emerald / Solarized Violet Invert)
//     + 2-Frame B&W Manga Impact Flashes + Radial Speed Lines + RGB Chroma Hit-Shake + 4-Tap AO
export const SakugaGradeImpactPostShader = {
  uniforms: {
    tDiffuse:       { value: null },
    uResolution:    { value: new THREE.Vector2(1080, 1920) },
    uTime:          { value: 0.0 },
    uAOStrength:    { value: 0.28 },
    uVignette:      { value: 0.24 },
    uSunsetWarm:    { value: 1.0 }, // 1 = golden-hour amber sunset, 0 = dark teal blackout
    uEmeraldMode:   { value: 0.0 }, // 1 = dark cyan-emerald Act 4 look
    uSolarizeViolet:{ value: 0.0 }, // 1 = Act 2 inverted black-and-violet bottle shatter!
    uImpactFlash:   { value: 0.0 }, // 1 = B&W manga impact frame, 2 = inverted B&W impact frame
    uSpeedLines:    { value: 0.0 }, // 0..1 screen-edge anime action speed lines
    uChromaShake:   { value: 0.0 }, // 0..1 RGB chromatic hit-impact aberration
    uFadeBlack:     { value: 0.0 }, // 0..1 finale fade to black
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uTime, uAOStrength, uVignette;
    uniform float uSunsetWarm, uEmeraldMode, uSolarizeViolet;
    uniform float uImpactFlash, uSpeedLines, uChromaShake, uFadeBlack;
    varying vec2 vUv;

    float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

    void main() {
      vec2 px = 1.0 / uResolution;
      vec2 dir = vUv - 0.5;
      float dist = length(dir);

      // Subtle RGB chromatic split on heavy combat impacts
      vec2 caOff = dir * (uChromaShake * 0.018);
      vec3 col;
      col.r = texture2D(tDiffuse, vUv + caOff).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, vUv - caOff).b;

      // Fast 4-tap screen-space luminance cavity AO
      float lC = luma(col);
      float avgN = 0.25 * (
        luma(texture2D(tDiffuse, vUv + vec2(0.0,  2.0) * px).rgb) +
        luma(texture2D(tDiffuse, vUv + vec2(0.0, -2.0) * px).rgb) +
        luma(texture2D(tDiffuse, vUv + vec2( 2.0, 0.0) * px).rgb) +
        luma(texture2D(tDiffuse, vUv + vec2(-2.0, 0.0) * px).rgb)
      );
      col *= (1.0 - clamp((avgN - lC) * 2.2, 0.0, 1.0) * uAOStrength);

      // Aspect-corrected radial coordinates so speed-lines & manga impact rays are circular (ZERO vertical jailbars!)
      float aspect = uResolution.x / max(1.0, uResolution.y);
      vec2 aDir = vec2(dir.x * aspect, dir.y);
      float aDist = length(aDir);
      float aAng = atan(aDir.y, aDir.x);

      // Color-Script Grading: Rich Golden-Hour Amber Contrast vs Deep Dark Teal-Black Emerald
      vec3 sunsetGrade = pow(max(col, vec3(0.0)), vec3(1.05)) * vec3(1.04, 0.92, 0.79);
      vec3 emeraldGrade = pow(max(col, vec3(0.0)), vec3(1.12)) * vec3(0.68, 1.04, 1.00);
      col = mix(col, sunsetGrade, uSunsetWarm);
      col = mix(col, emeraldGrade, uEmeraldMode);

      // Act 2 Signature Solarized Black-and-Violet Bottle Shatter (0:17.6–0:18.5)!
      if (uSolarizeViolet > 0.02) {
        float gx = luma(texture2D(tDiffuse, vUv + vec2(2.0, 0.0) * px).rgb) - luma(texture2D(tDiffuse, vUv - vec2(2.0, 0.0) * px).rgb);
        float gy = luma(texture2D(tDiffuse, vUv + vec2(0.0, 2.0) * px).rgb) - luma(texture2D(tDiffuse, vUv - vec2(0.0, 2.0) * px).rgb);
        float edge = smoothstep(0.06, 0.22, length(vec2(gx, gy)));
        vec3 deepInk = vec3(0.02, 0.005, 0.06);
        vec3 neonViolet = vec3(0.86, 0.22, 1.00);
        vec3 emeraldPop = vec3(0.20, 1.00, 0.56);
        float greenMask = smoothstep(0.10, 0.30, col.g - max(col.r, col.b) * 0.88);
        float starRays = step(0.86, fract(sin(floor(aAng * 42.0) * 91.7) * 43758.5)) * smoothstep(0.08, 0.45, aDist);
        vec3 sol = mix(deepInk, neonViolet, smoothstep(0.32, 0.85, lC) * 0.65 + edge * 0.90 + starRays * 0.22);
        sol = mix(sol, emeraldPop * 1.35, greenMask);
        col = mix(col, sol, uSolarizeViolet);
      }

      // Fine Tapered Anime Edge Speed-Lines (aspect-corrected, never chunky bars!)
      if (uSpeedLines > 0.02) {
        float fine = step(0.88, fract(sin(floor(aAng * 64.0 + uTime * 14.0) * 91.7) * 43758.5));
        float mask = smoothstep(0.20, 0.52, aDist) * fine * uSpeedLines;
        vec3 streakCol = mix(vec3(1.0, 0.88, 0.66), vec3(0.42, 1.0, 0.80), uEmeraldMode);
        col = mix(col, streakCol, clamp(mask * 0.36, 0.0, 0.38));
      }

      // Cinematic Vignette
      vec2 vd = dir * vec2(1.0, 1.08);
      col *= (1.0 - smoothstep(0.34, 0.92, length(vd)) * uVignette);

      // Aspect-Corrected High-Contrast Stark Black-and-White Manga Ink Impact Flash!
      if (uImpactFlash > 0.5) {
        float gx = luma(texture2D(tDiffuse, vUv + vec2(2.5, 0.0) * px).rgb) - luma(texture2D(tDiffuse, vUv - vec2(2.5, 0.0) * px).rgb);
        float gy = luma(texture2D(tDiffuse, vUv + vec2(0.0, 2.5) * px).rgb) - luma(texture2D(tDiffuse, vUv - vec2(0.0, 2.5) * px).rgb);
        float edge = smoothstep(0.09, 0.24, length(vec2(gx, gy)));
        // Stark 3-stop pure-black ink / charcoal / blinding-white posterization!
        float tone = smoothstep(0.22, 0.68, lC);
        float poster = tone < 0.40 ? 0.02 : (tone < 0.68 ? 0.22 : 0.98);
        float rays = step(0.84, fract(sin(floor(aAng * 52.0) * 91.7) * 43758.5)) * smoothstep(0.10, 0.44, aDist);
        float manga = clamp(poster * (1.0 - edge * 0.96) + rays * 0.68, 0.0, 1.0);
        col = uImpactFlash > 1.5 ? vec3(1.0 - manga * 0.94) : vec3(manga);
      }

      col *= (1.0 - clamp(uFadeBlack, 0.0, 1.0));
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};
