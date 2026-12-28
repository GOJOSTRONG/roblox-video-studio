// ============================================================================
// v12 Three.js GLSL Shader & Single-Draw-Call InstancedMesh VFX Library
// ============================================================================
// Engineered for:
//   - Three.js r175+ (strict SRGBColorSpace vs linear PBR, RoomEnvironment IBL)
//   - 100% deterministic stateless f(t) evaluation across 20 parallel CI VMs
//   - Fast CPU SwiftShader rendering (zero 64-tap stalls, 1 draw call per swarm)
//   - Clean explicit .dispose() lifecycle on every builder
// ============================================================================

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const frac = (x) => x - Math.floor(x);
const hash1 = (n) => frac(Math.sin(n * 127.1 + 311.7) * 43758.5453123);

// ============================================================================
// 1. Studio IBL Reflections (Makes Baked PBR Metals Gleam!)
// ============================================================================

export function setupStudioIBL(renderer, scene, opts = {}) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  if ('environmentIntensity' in scene) {
    scene.environmentIntensity = opts.intensity ?? 0.85;
  }
  pmrem.dispose();
  return {
    envTex,
    dispose() {
      if (scene.environment === envTex) scene.environment = null;
      envTex.dispose();
    },
  };
}

// ============================================================================
// 2. Stylized Anime Fresnel Rim-Light Injection (MeshStandardMaterial hook)
// ============================================================================

export function applyAnimeRimLight(target, opts = {}) {
  const color = new THREE.Color(opts.color ?? '#88ccff');
  const intensity = opts.intensity ?? 0.55;
  const power = opts.power ?? 2.8;
  const uniforms = {
    uRimColor: { value: color },
    uRimIntensity: { value: intensity },
    uRimPower: { value: power },
  };

  const patchMat = (mat) => {
    if (!mat || !mat.isMeshStandardMaterial || mat.userData.__v12RimPatched) return;
    mat.userData.__v12RimPatched = true;
    const prevCompile = mat.onBeforeCompile;
    mat.onBeforeCompile = (shader) => {
      if (prevCompile) prevCompile(shader);
      shader.uniforms.uRimColor = uniforms.uRimColor;
      shader.uniforms.uRimIntensity = uniforms.uRimIntensity;
      shader.uniforms.uRimPower = uniforms.uRimPower;

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform vec3 uRimColor;
          uniform float uRimIntensity;
          uniform float uRimPower;`
        )
        .replace(
          '#include <dithering_fragment>',
          `{
            vec3 rimN = normalize(normal);
            vec3 rimV = normalize(vViewPosition);
            float rimF = pow(clamp(1.0 - abs(dot(rimN, rimV)), 0.0, 1.0), uRimPower);
            gl_FragColor.rgb += uRimColor * rimF * uRimIntensity;
          }
          #include <dithering_fragment>`
        );
    };
    mat.customProgramCacheKey = () => `v12_anime_rim_${power.toFixed(1)}`;
    mat.needsUpdate = true;
  };

  if (target && target.isMaterial) {
    patchMat(target);
  } else if (target && target.traverse) {
    target.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      if (Array.isArray(o.material)) o.material.forEach(patchMat);
      else patchMat(o.material);
    });
  }

  return {
    uniforms,
    setRim(hexColor, newIntensity) {
      if (hexColor !== undefined) uniforms.uRimColor.value.set(hexColor);
      if (newIntensity !== undefined) uniforms.uRimIntensity.value = newIntensity;
    },
  };
}

// ============================================================================
// 3. Rain-Streak Glass Window Shader (Emotional Night / Cafe Scenes)
// ============================================================================

export function createRainGlassMaterial(opts = {}) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uTint: { value: new THREE.Color(opts.tint ?? '#1b2d4a') },
      uHighlight: { value: new THREE.Color(opts.highlight ?? '#9bd6ff') },
      uOpacity: { value: opts.opacity ?? 0.58 },
      uDensity: { value: opts.density ?? 18.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uTint;
      uniform vec3 uHighlight;
      uniform float uOpacity;
      uniform float uDensity;
      varying vec2 vUv;

      float h21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float rainLayer(vec2 uv, float t, float scale) {
        vec2 aspect = vec2(scale * 1.4, scale * 0.35);
        vec2 st = uv * aspect;
        st.y += t * 0.55;
        vec2 id = floor(st);
        vec2 gv = fract(st) - 0.5;
        float rnd = h21(id);
        float dropY = sin(t * (1.2 + rnd * 1.6) + rnd * 6.2831) * 0.32;
        float dropX = (rnd - 0.5) * 0.55;
        vec2 d = gv - vec2(dropX, dropY);
        float bead = smoothstep(0.16, 0.03, length(d * vec2(1.0, 2.2)));
        float trail = smoothstep(0.06, 0.01, abs(gv.x - dropX)) * smoothstep(-0.48, dropY, gv.y) * step(gv.y, dropY) * 0.45;
        return max(bead, trail);
      }

      void main() {
        float r1 = rainLayer(vUv, uTime, uDensity);
        float r2 = rainLayer(vUv + vec2(0.37, 0.19), uTime * 0.78, uDensity * 1.55) * 0.65;
        float wet = clamp(r1 + r2, 0.0, 1.0);
        // Subtle window condensation gradient at edges
        float edgeFog = smoothstep(0.25, 0.85, length((vUv - 0.5) * 1.6)) * 0.28;
        vec3 col = mix(uTint, uHighlight, wet * 0.78 + edgeFog * 0.25);
        float alpha = clamp(uOpacity * (0.42 + edgeFog + wet * 0.58), 0.0, 0.95);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  return {
    material: mat,
    update(t) {
      mat.uniforms.uTime.value = t;
    },
    dispose() {
      mat.dispose();
    },
  };
}

// ============================================================================
// 4. Fresnel-Softened Volumetric God Ray Shaft (Zero Hard Cone Edges!)
// ============================================================================

export function createVolumetricGodRay(opts = {}) {
  const topR = opts.topRadius ?? 0.45;
  const botR = opts.bottomRadius ?? 1.85;
  const height = opts.height ?? 6.5;
  const geo = new THREE.CylinderGeometry(topR, botR, height, 28, 1, true);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(opts.color ?? '#ffe29c') },
      uIntensity: { value: opts.intensity ?? 0.34 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewDir;

      void main() {
        float fresnel = pow(abs(dot(normalize(vNormalV), normalize(vViewDir))), 1.85);
        float verticalFade = smoothstep(0.0, 0.38, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float rays = 0.72 + 0.28 * sin(vUv.x * 37.699 + uTime * 0.45) * sin(vUv.y * 9.0 - uTime * 0.85);
        float alpha = fresnel * verticalFade * rays * uIntensity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  if (opts.position) mesh.position.set(...opts.position);
  if (opts.rotation) mesh.rotation.set(...opts.rotation);

  return {
    mesh,
    update(t) {
      mat.uniforms.uTime.value = t;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

// ============================================================================
// 5. Radial Impact Shockwave Ring VFX (Triggered Deterministically at t0)
// ============================================================================

export function createShockwaveRingVFX(opts = {}) {
  const geo = new THREE.PlaneGeometry(2.0, 2.0, 1, 1);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uProgress: { value: 0 },
      uCoreColor: { value: new THREE.Color(opts.coreColor ?? '#ffffff') },
      uEdgeColor: { value: new THREE.Color(opts.edgeColor ?? '#38d8ff') },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uProgress;
      uniform vec3 uCoreColor;
      uniform vec3 uEdgeColor;
      varying vec2 vUv;

      void main() {
        float r = length(vUv);
        float rad = mix(0.08, 0.92, 1.0 - pow(1.0 - uProgress, 3.0));
        float width = mix(0.18, 0.04, uProgress);
        float ring = smoothstep(width, 0.0, abs(r - rad));
        float outerGlow = smoothstep(width * 2.4, 0.0, abs(r - rad)) * 0.45;
        float fade = (1.0 - uProgress) * smoothstep(0.0, 0.08, uProgress);
        vec3 col = mix(uEdgeColor, uCoreColor, ring);
        float alpha = (ring + outerGlow) * fade;
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  const maxScale = opts.maxScale ?? 4.2;

  return {
    mesh,
    update(t, t0, dur = 0.45) {
      const u = (t - t0) / Math.max(1e-4, dur);
      if (u <= 0 || u >= 1) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      mat.uniforms.uProgress.value = u;
      const s = 0.4 + maxScale * (1.0 - Math.pow(1.0 - u, 2.5));
      mesh.scale.set(s, s, 1);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

// ============================================================================
// 6. Dual-Phase Flow Energy Ribbon / Anime Slash VFX (Zero UV Seam!)
// ============================================================================

export function createEnergyRibbonVFX(opts = {}) {
  const geo = new THREE.CylinderGeometry(
    opts.radiusTop ?? 1.15,
    opts.radiusBottom ?? 1.45,
    opts.height ?? 0.55,
    36,
    1,
    true
  );
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(opts.colorA ?? '#28d8ff') },
      uColorB: { value: new THREE.Color(opts.colorB ?? '#ffffff') },
      uOpacity: { value: opts.opacity ?? 0.85 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uOpacity;
      varying vec2 vUv;

      float wavePattern(vec2 uv, float phase) {
        float ang = uv.x * 6.2831853;
        float n1 = sin(ang * 4.0 + phase * 6.2831853 + uv.y * 5.0);
        float n2 = cos(ang * 7.0 - phase * 6.2831853 * 2.0 + uv.y * 8.0);
        return 0.5 + 0.3 * n1 + 0.2 * n2;
      }

      void main() {
        // Dual-phase flow advection: seamless infinite loop!
        float ph0 = fract(uTime * 1.15);
        float ph1 = fract(uTime * 1.15 + 0.5);
        float blend = abs(2.0 * ph0 - 1.0);
        float f = mix(wavePattern(vUv, ph0), wavePattern(vUv, ph1), blend);
        float edgeMask = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        float core = smoothstep(0.58, 0.92, f);
        vec3 col = mix(uColorA, uColorB, core);
        gl_FragColor = vec4(col, edgeMask * smoothstep(0.28, 0.82, f) * uOpacity);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  return {
    mesh,
    update(t) {
      mat.uniforms.uTime.value = t;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

// ============================================================================
// 7. Procedural Dissolve / Glitch Burn Material (uProgress: 0 -> 1)
// ============================================================================

export function createDissolveMaterial(opts = {}) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: {
      uProgress: { value: 0 },
      uBaseColor: { value: new THREE.Color(opts.baseColor ?? '#34405a') },
      uEdgeColor: { value: new THREE.Color(opts.edgeColor ?? '#ff6228') },
      uScale: { value: opts.scale ?? 7.5 },
    },
    vertexShader: `
      varying vec3 vPos;
      varying vec3 vNormal;
      void main() {
        vPos = position;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uProgress;
      uniform vec3 uBaseColor;
      uniform vec3 uEdgeColor;
      uniform float uScale;
      varying vec3 vPos;
      varying vec3 vNormal;

      float hash3(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      float noise3(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash3(i + vec3(0,0,0)), hash3(i + vec3(1,0,0)), f.x),
              mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x),
              mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }

      void main() {
        float n = noise3(vPos * uScale) * 0.7 + noise3(vPos * uScale * 2.3) * 0.3;
        if (n < uProgress) discard;
        float edge = 1.0 - smoothstep(0.0, 0.09, n - uProgress);
        float lit = 0.45 + 0.55 * max(0.0, dot(normalize(vNormal), normalize(vec3(0.4, 0.8, 0.5))));
        vec3 col = mix(uBaseColor * lit, uEdgeColor * 1.9, edge);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  return {
    material: mat,
    setProgress(u) {
      mat.uniforms.uProgress.value = clamp(u, 0, 1);
    },
    dispose() {
      mat.dispose();
    },
  };
}

// ============================================================================
// 8. Single-Draw-Call InstancedMesh 3D Particle Field (Deterministic f(t))
// ============================================================================

const PARTICLE_PRESETS = {
  rain:      { geo: [0.012, 0.42, 0.012], color: '#9ed4ff', emissive: '#4ea2ff', fallSpeed: 10.5, drift: 0.35, spin: 0.0, opacity: 0.62 },
  dustMotes: { geo: [0.028, 0.028, 0.028], color: '#fff0c4', emissive: '#ffd875', fallSpeed: -0.25, drift: 0.45, spin: 0.9, opacity: 0.72 },
  embers:    { geo: [0.032, 0.048, 0.016], color: '#ff8828', emissive: '#ff4810', fallSpeed: -1.85, drift: 0.85, spin: 3.4, opacity: 0.92 },
  confetti:  { geo: [0.075, 0.045, 0.008], color: '#ffffff', emissive: '#383838', fallSpeed: 1.55, drift: 0.95, spin: 4.8, opacity: 0.95, multicolor: ['#ff477e', '#ffd166', '#06d6a0', '#118ab2', '#c77dff'] },
  cashBills: { geo: [0.18, 0.008, 0.085],  color: '#66cc78', emissive: '#1e5e2e', fallSpeed: 1.80, drift: 0.75, spin: 3.1, opacity: 0.98 },
  sakura:    { geo: [0.062, 0.010, 0.045], color: '#ffb8d2', emissive: '#ff7aa8', fallSpeed: 0.88, drift: 1.15, spin: 2.6, opacity: 0.90 },
};

export function createInstancedParticleField(opts = {}) {
  const preset = PARTICLE_PRESETS[opts.preset ?? 'dustMotes'] || PARTICLE_PRESETS.dustMotes;
  const count = opts.count ?? 140;
  const bounds = opts.bounds ?? { x: 8.0, y: 7.0, z: 8.0 };
  const origin = opts.origin ?? [0, 3.5, 0];

  const [gx, gy, gz] = preset.geo;
  const geo = new THREE.BoxGeometry(gx, gy, gz);
  const mat = new THREE.MeshStandardMaterial({
    color: preset.color,
    emissive: preset.emissive,
    emissiveIntensity: 0.65,
    roughness: 0.45,
    metalness: 0.05,
    transparent: preset.opacity < 0.97,
    opacity: preset.opacity,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;

  const seeds = [];
  const tmpColor = new THREE.Color();
  for (let i = 0; i < count; i++) {
    seeds.push({
      x0: (hash1(i * 11 + 1) - 0.5) * bounds.x,
      y0: hash1(i * 17 + 3) * bounds.y,
      z0: (hash1(i * 23 + 7) - 0.5) * bounds.z,
      sp: 0.72 + hash1(i * 31 + 5) * 0.56,
      ph: hash1(i * 41 + 9) * Math.PI * 2,
      sc: 0.68 + hash1(i * 53 + 2) * 0.65,
    });
    if (preset.multicolor) {
      tmpColor.set(preset.multicolor[i % preset.multicolor.length]);
      mesh.setColorAt(i, tmpColor);
    }
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  const dummy = new THREE.Object3D();

  return {
    mesh,
    update(t) {
      for (let i = 0; i < count; i++) {
        const s = seeds[i];
        const yRaw = s.y0 - t * preset.fallSpeed * s.sp;
        const yMod = ((yRaw % bounds.y) + bounds.y) % bounds.y;
        const x = origin[0] + s.x0 + Math.sin(t * 1.4 * s.sp + s.ph) * preset.drift;
        const y = origin[1] - bounds.y * 0.5 + yMod;
        const z = origin[2] + s.z0 + Math.cos(t * 1.1 * s.sp + s.ph) * preset.drift * 0.75;

        dummy.position.set(x, y, z);
        if (preset.spin > 0) {
          dummy.rotation.set(
            t * preset.spin * s.sp + s.ph,
            t * preset.spin * 0.7 + s.ph * 1.3,
            Math.sin(t * 2.2 + s.ph) * 0.8
          );
        } else {
          dummy.rotation.set(0, 0, -0.06); // sleek rain tilt
        }
        dummy.scale.setScalar(s.sc);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
