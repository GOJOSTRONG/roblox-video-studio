# Deterministic Three.js 3D Scenes for HyperFrames (`hf-seek`)

Use this pattern when rendering 3D scenes via **HyperFrames** (headless Chromium + WebGL/Three.js on `video-cloud` or desktop).

## Core Contract

1. **Zero `requestAnimationFrame` loops.** Render strictly inside `window.addEventListener("hf-seek", (e) => renderAt(e.detail.time))`.
2. **Pre-simulate physics/particles once at load** with a seeded PRNG (`mulberry32`), or compute positions algebraically from `t`.
3. **Register async setup** on `window.__hf.buildReady["scene-3d"]` (texture loads, `renderer.compileAsync(...)`) so HyperFrames waits before capturing frame 0.
4. **Always clamp divisions and bloom thresholds** so NaN pixels never black out a frame.

## Minimal Deterministic Scene Template (`compositions/scene-3d.html`)

```html
<template>
  <style>
    #root { position: absolute; inset: 0; overflow: hidden; }
    #c3d { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  </style>
  <div id="root" data-composition-id="scene-3d" data-width="1080" data-height="1920">
    <canvas id="c3d"></canvas>
  </div>
  <script type="module">
    import * as THREE from "./lib/three.module.min.js";

    function mulberry32(seed) {
      return function () {
        let t = (seed += 0x6d2b79f5);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    const canvas = document.getElementById("c3d");
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(1080, 1920, false);
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1020);
    scene.fog = new THREE.FogExp2(0x0b1020, 0.055);

    const camera = new THREE.PerspectiveCamera(48, 1080 / 1920, 0.1, 100);

    // 3-Point Cinema Lighting
    const hemi = new THREE.HemisphereLight(0x9be7ff, 0x1e293b, 0.75);
    const key = new THREE.DirectionalLight(0xfff1cc, 1.8);
    key.position.set(5, 9, -4);
    key.castShadow = true;
    const rim = new THREE.DirectionalLight(0xef4444, 0.9);
    rim.position.set(-4, 3, 6);
    scene.add(hemi, key, rim);

    // Grounded hero + shadow catcher
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const hero = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.5, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.45, metalness: 0.15 })
    );
    hero.castShadow = true;
    scene.add(hero);

    // Pre-seeded particles
    const rng = mulberry32(42);
    const embers = Array.from({ length: 40 }, () => ({
      x: (rng() - 0.5) * 10,
      z: rng() * 10 - 2,
      y0: rng() * 6,
      speed: 0.6 + rng() * 1.2,
    }));

    function renderAt(t) {
      const p = Math.min(1, Math.max(0, t / 6.0));
      // Smooth dolly-in camera
      camera.position.set(Math.sin(p * 1.4) * 2.2, 2.8 - p * 0.6, -7.2 + p * 2.4);
      camera.lookAt(0, 1.2, 0);
      hero.position.y = 0.75 + Math.abs(Math.sin(t * 3.5)) * 0.45;
      hero.rotation.y = t * 0.8;
      renderer.render(scene, camera);
    }

    window.__hf = window.__hf || {};
    window.__hf.buildReady = window.__hf.buildReady || {};
    window.__hf.buildReady["scene-3d"] = Promise.resolve().then(() => renderAt(0));

    window.addEventListener("hf-seek", (e) => renderAt(e.detail.time));
    window.__timelines = window.__timelines || {};
    window.__timelines["scene-3d"] = gsap.timeline({ paused: true });
  </script>
</template>
```
