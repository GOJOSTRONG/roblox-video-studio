// Pure-GLB v10 Crisp Blocky Cast Turnaround, Hair Macro, Shoe Macro & Deep-Bend QA
// Loads assets/characters/{gary,briggs,pearl,tom}_v10.glb directly via GLTFLoader +
// bindV9ArticulatedRig() to verify 1-piece solid blocky torso (ZERO waist cuts, ZERO SkinnedMesh),
// hidden flush-mating blocky elbow/knee joints, sculpted 3D shoes, and cleaner layered hair!

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { bindV9ArticulatedRig } from '/assets/engine/v12_acting_rig.js';

const W = 720;
const H = 720;
const outCanvas = document.getElementById('out');
const outCtx = outCanvas.getContext('2d');

const glCanvas = document.createElement('canvas');
glCanvas.width = W;
glCanvas.height = H;

const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#cfd8e8');

// Studio IBL so metallic gold buckles, velvet heels & hair sheen render accurately!
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

const camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 80);

const hemi = new THREE.HemisphereLight('#ffffff', '#7e8ba4', 0.95);
scene.add(hemi);

const key = new THREE.DirectionalLight('#fff6e8', 1.85);
key.position.set(4.5, 8.5, 6.0);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.camera.near = 1;
key.shadow.camera.far = 25;
key.shadow.camera.left = -4;
key.shadow.camera.right = 4;
key.shadow.camera.top = 6;
key.shadow.camera.bottom = -2;
key.shadow.bias = -0.0005;
key.shadow.normalBias = 0.04;
scene.add(key);

const fill = new THREE.DirectionalLight('#c4dcff', 0.80);
fill.position.set(-5.0, 4.5, 4.0);
scene.add(fill);

const rim = new THREE.DirectionalLight('#ffe4b8', 1.05);
rim.position.set(-1.5, 6.0, -6.5);
scene.add(rim);

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(4.4, 48),
  new THREE.MeshStandardMaterial({ color: '#dce3f0', roughness: 0.72, metalness: 0.04 }),
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = 0.0;
floor.receiveShadow = true;
scene.add(floor);

const grid = new THREE.GridHelper(6.0, 12, '#7c8ba6', '#b6c2d6');
grid.position.y = 0.002;
scene.add(grid);

const CAST = [
  { id: 'gary',   file: '/assets/characters/gary_v10.glb' },
  { id: 'briggs', file: '/assets/characters/briggs_v10.glb' },
  { id: 'pearl',  file: '/assets/characters/pearl_v10.glb' },
  { id: 'tom',    file: '/assets/characters/tom_v10.glb' },
];

const loaded = {};

async function init() {
  const loader = new GLTFLoader();
  for (const c of CAST) {
    const gltf = await loader.loadAsync(c.file);
    const model = gltf.scene;
    model.visible = false;
    let hiddenHinges = 0;
    model.traverse((o) => {
      if (o.isMesh) {
        const isHinge = /HiddenHinge/i.test(o.name || '');
        o.castShadow = !isHinge;
        o.receiveShadow = true;
        if (isHinge) hiddenHinges++;
      }
    });
    scene.add(model);

    const rig = bindV9ArticulatedRig(model, { scale: 1.0 });
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);

    loaded[c.id] = {
      meta: c,
      root: model,
      rig,
      hiddenHinges,
      minY: box.min.y,
      maxY: box.max.y,
    };
  }
  window.CAST_STATS = Object.fromEntries(
    Object.entries(loaded).map(([k, v]) => [k, {
      minY: +v.minY.toFixed(4),
      maxY: +v.maxY.toFixed(3),
      solidTorso: Boolean(v.rig.bones.torsoSolid),
      hiddenHinges: v.hiddenHinges,
    }]),
  );
  window.SCENE_READY = true;
}

function applyNeutralStance(rig) {
  rig.resetPose();
  const b = rig.bones;
  if (b.shoulderL) b.shoulderL.rotation.set(0, 0, 0.08);
  if (b.shoulderR) b.shoulderR.rotation.set(0, 0, -0.08);
  rig.enforceFloorGuard(0.0);
}

function applyDeepBendStressPose(rig) {
  rig.resetPose();
  const b = rig.bones;
  // Stress-test ALL continuous skinned bend zones:
  // Spine twist/lean (LowerTorso + UpperTorso), 85-deg bent elbows, 75-deg bent knees!
  if (b.pelvis)     b.pelvis.rotation.set(0.06, -0.18, 0.04);
  if (b.lowerTorso) b.lowerTorso.rotation.set(0.16, 0.14, 0.05);
  if (b.upperTorso) b.upperTorso.rotation.set(0.18, 0.22, -0.04);
  if (b.head)       b.head.rotation.set(-0.18, -0.24, 0.04);
  if (b.shoulderL)  b.shoulderL.rotation.set(-0.85, 0.12, 0.28);
  if (b.elbowL)     b.elbowL.rotation.set(-1.45, 0, 0);          // ~83 deg elbow bend!
  if (b.shoulderR)  b.shoulderR.rotation.set(0.55, -0.12, -0.22);
  if (b.elbowR)     b.elbowR.rotation.set(-1.35, 0, 0);          // ~77 deg elbow bend!
  if (b.hipL)       b.hipL.rotation.set(-0.78, 0, 0.06);
  if (b.kneeL)      b.kneeL.rotation.set(1.22, 0, 0);            // ~70 deg knee bend!
  if (b.ankleL)     b.ankleL.rotation.set(-0.35, 0, 0);
  if (b.hipR)       b.hipR.rotation.set(0.42, 0, -0.06);
  if (b.kneeR)      b.kneeR.rotation.set(0.58, 0, 0);
  if (b.ankleR)     b.ankleR.rotation.set(-0.15, 0, 0);
  rig.enforceFloorGuard(0.0);
}

window.renderShotJpg = (charId, shotKind, quality = 0.94) => {
  for (const [k, v] of Object.entries(loaded)) v.root.visible = (k === charId);
  const entry = loaded[charId];
  applyNeutralStance(entry.rig);

  let pos = [0, 4.7, 5.0];
  let look = [0, 4.5, 0];

  if (shotKind === 'front_head') {
    pos = [0.0, 4.92, 4.35];
    look = [0.0, 4.78, 0.0];
  } else if (shotKind === 'hero_34') {
    pos = [4.75, 3.35, 10.2];
    look = [0.0, 2.75, 0.0];
  } else if (shotKind === 'hair_side_top') {
    pos = [3.65, 5.55, 2.25];
    look = [0.0, 4.90, -0.05];
  } else if (shotKind === 'shoe_macro') {
    pos = [2.15, 0.85, 2.85];
    look = [0.0, 0.42, 0.15];
  } else if (shotKind === 'torso_macro') {
    pos = [1.45, 3.15, 4.65];
    look = [0.0, 2.95, 0.0];
  } else if (shotKind === 'bend_stress') {
    applyDeepBendStressPose(entry.rig);
    pos = [4.55, 3.15, 8.85];
    look = [0.0, 2.55, 0.0];
  }

  camera.position.set(...pos);
  camera.lookAt(...look);
  renderer.render(scene, camera);

  outCtx.drawImage(glCanvas, 0, 0);
  return outCanvas.toDataURL('image/jpeg', quality).split(',')[1];
};

init().catch((err) => {
  console.error(err);
  window.SCENE_ERROR = String(err && err.stack ? err.stack : err);
});
