// ============================================================================
// Carry My Bags — Episode 2: Mount Hua (171.0s / 5,130 frames @ 30 fps)
// Unified Option B (Blender 5.3 Cycles) x Option A (Articulated R15 + AI Icons
// + 180Hz Sword Clash + Authored 4-Move Counterattack + Ep 1 Continuity)
// ============================================================================
import * as THREE from 'three';
import { createR15Rig } from '../../../assets/engine/r15_rig.js';
import { solvePairedBladeClash } from '../../../assets/engine/sword_clash.js';
import { buildAllEp2Sets } from './sets.js';
import { buildSystemUI } from './system_ui.js';
import { createDuelFX, applyR15Duel, DUEL_FIRST, DUEL_LAST } from './r15_duel.js';

const { sin, cos, PI, min, max, abs } = Math;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, lo = 0, hi = 1) => min(hi, max(lo, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const seg = (t, a, b) => smooth((t - a) / max(1e-5, b - a));
const pulse = (t, c, w) => Math.exp(-(((t - c) / max(1e-4, w)) ** 2));

function setFace(rig, expr) {
  rig._curFace = expr;
}

function plantStanding(rig, x, z, yaw, opts = {}) {
  const floorY = opts.floorY || 0.0;
  const stride = opts.stride || 0.48;
  const depth = opts.depth || 0.0;
  const cy = cos(yaw), sy = sin(yaw);
  const lx = x + (-stride * cy + depth * sy);
  const lz = z + (stride * sy + depth * cy);
  const rx = x + (stride * cy - depth * sy);
  const rz = z + (-stride * sy - depth * cy);
  const fL = V(lx, floorY, lz);
  const fR = V(rx, floorY, rz);
  rig.groundPelvisToFeet(fL, fR, floorY);
  rig.solveLegIK('L', fL, { floorY, footYaw: yaw - (opts.toeOut || 0.08) });
  rig.solveLegIK('R', fR, { floorY, footYaw: yaw + (opts.toeOut || 0.08) });
}

function applyWalkCycle(rig, t, x, z, yaw, speed = 2.6, floorY = 0.0, leanFwd = 0.08) {
  const cyc = t * speed * PI;
  const stepL = max(0, sin(cyc));
  const stepR = max(0, sin(cyc + PI));
  const swingL = cos(cyc) * 0.56;
  const swingR = -cos(cyc) * 0.56;
  const bob = abs(sin(cyc)) * 0.09;

  rig.resetPose();
  rig.root.position.set(x, floorY, z);
  rig.root.rotation.set(0, yaw, 0);
  rig.bones.lowerTorso.position.y = 2.04 - 0.06 + bob;
  rig.bones.upperTorso.rotation.set(leanFwd, cos(cyc) * 0.08, 0);
  rig.bones.upperArmL.rotation.set(swingR * 0.72, 0, -0.14);
  rig.bones.lowerArmL.rotation.set(-0.32 - 0.16 * stepR, 0, 0);
  rig.bones.upperArmR.rotation.set(swingL * 0.72, 0, 0.14);
  rig.bones.lowerArmR.rotation.set(-0.32 - 0.16 * stepL, 0, 0);
  rig.applyHairSpring([
    { pitch: 0.16 + 0.06 * sin(cyc * 2), yaw: cos(cyc) * 0.06, roll: 0 },
    { pitch: 0.24 + 0.08 * sin(cyc * 2 - 0.6), yaw: cos(cyc) * 0.10, roll: 0 },
    { pitch: 0.32 + 0.10 * sin(cyc * 2 - 1.2), yaw: cos(cyc) * 0.14, roll: 0 },
  ]);

  const fwd = V(sin(yaw), 0, cos(yaw));
  const right = V(cos(yaw), 0, -sin(yaw));
  const fL = V(x, floorY + stepL * 0.34, z).addScaledVector(right, -0.44).addScaledVector(fwd, swingL);
  const fR = V(x, floorY + stepR * 0.34, z).addScaledVector(right, 0.44).addScaledVector(fwd, swingR);
  rig.groundPelvisToFeet(fL, fR, floorY);
  rig.solveLegIK('L', fL, { floorY, footYaw: yaw, footPitch: -stepL * 0.22 });
  rig.solveLegIK('R', fR, { floorY, footYaw: yaw, footPitch: -stepR * 0.22 });
}

function applyBreathingPose(rig, t, x, z, yaw, opts = {}) {
  const floorY = opts.floorY || 0.0;
  const breath = sin(t * 2.2 + (opts.phase || 0)) * 0.025;
  rig.resetPose();
  rig.root.position.set(x, floorY, z);
  rig.root.rotation.set(0, yaw, 0);
  rig.bones.lowerTorso.position.y = 2.04 - (opts.crouch || 0.04) + breath;
  rig.bones.upperTorso.rotation.set(opts.lean || 0.04, opts.twist || 0, opts.bank || 0);
  rig.bones.head.rotation.set(opts.headPitch || 0, opts.headYaw || 0, opts.headRoll || 0);
  rig.bones.upperArmL.rotation.set(...(opts.armL || [0.06, 0, -0.14]));
  rig.bones.lowerArmL.rotation.set(...(opts.elbowL || [-0.26, 0, 0]));
  rig.bones.upperArmR.rotation.set(...(opts.armR || [0.06, 0, 0.14]));
  rig.bones.lowerArmR.rotation.set(...(opts.elbowR || [-0.26, 0, 0]));
  if (opts.handL) rig.bones.handL.rotation.set(...opts.handL);
  if (opts.handR) rig.bones.handR.rotation.set(...opts.handR);
  const w = opts.wind !== undefined ? opts.wind : 0.18;
  rig.applyHairSpring([
    { pitch: w + 0.05 * sin(t * 3.2), yaw: 0.08 * sin(t * 2.1), roll: 0 },
    { pitch: w * 1.45 + 0.08 * sin(t * 3.2 - 0.7), yaw: 0.12 * sin(t * 2.1 - 0.5), roll: 0 },
    { pitch: w * 1.90 + 0.10 * sin(t * 3.2 - 1.4), yaw: 0.16 * sin(t * 2.1 - 1.0), roll: 0 },
  ]);
  plantStanding(rig, x, z, yaw, { floorY, stride: opts.stride || 0.48, depth: opts.depth || 0.0 });
}

export async function createPart2Scene({ loadGLB, loadTex }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9ab8d8);
  const camera = new THREE.PerspectiveCamera(56, 1080 / 1920, 0.05, 220);

  // Studio 3-point + accent lighting rig (exported directly to Blender 5.3!)
  const hemiLight = new THREE.HemisphereLight(0xdce8ff, 0x3b3230, 0.92);
  const keyLight = new THREE.DirectionalLight(0xffe6c2, 2.15);
  keyLight.position.set(14, 22, 16);
  const rimLight = new THREE.DirectionalLight(0xa4d2ff, 1.55);
  rimLight.position.set(-14, 16, -16);
  const warmPoint = new THREE.PointLight(0xff9b42, 1.4, 30);
  warmPoint.position.set(-5, 4.5, -4);
  const coldPoint = new THREE.PointLight(0x38bdf8, 1.2, 26);
  coldPoint.position.set(5, 4.5, 4);
  const accentPoint = new THREE.PointLight(0xffd24a, 0.0, 24);
  accentPoint.position.set(0, 4.0, 0);
  scene.add(hemiLight, keyLight, rimLight, warmPoint, coldPoint, accentPoint);

  const gradePass = { uniforms: { uBlackFade: { value: 0 }, uImpactFlash: { value: 0 } } };
  const windUniforms = { uWindStrength: { value: 0.35 } };

  // Load AI-generated icons, decals & textures
  const tex = {
    bladeEmblem: loadTex('textures/icons/blade_sect_emblem.png'),
    stoneSeal: loadTex('textures/icons/plum_blossom_stone_seal.png'),
    rewardQiIcon: loadTex('textures/icons/reward_qi_carryover_icon.png'),
    redGateCrest: loadTex('textures/icons/red_gate_warning_crest.png'),
    plumCrest: loadTex('textures/icons/plum_blossom_crest.png'),
    plumPetal: loadTex('textures/vfx/plum_petal_flake.png'),
    scrollHua: loadTex('textures/decals/scroll_calligraphy_hua.png'),
  };

  // Load sculpted props & socketed weapons
  const PROPS = {
    stone_lantern: await loadGLB('stone_lantern_hua'),
    dragon_brazier: await loadGLB('dragon_brazier'),
    incense_censer: await loadGLB('incense_censer'),
    cliff_posts: await loadGLB('cliff_training_posts'),
    plum_tree: await loadGLB('plum_tree_sculpted'),
    mount_hua_jian: await loadGLB('mount_hua_jian'),
    wooden_jian: await loadGLB('wooden_jian'),
    tom_wooden_jian: await loadGLB('wooden_jian'),
    blade_sabre: await loadGLB('blade_general_sabre'),
    soldier_sabre: await loadGLB('blade_general_sabre'),
    game_capsule: await loadGLB('game_capsule'),
  };

  // Build all 6 Mount Hua + Earth sets
  const { SETS, REFS } = buildAllEp2Sets(scene, { PROPS, tex });

  // Build native 3D extruded typography + AI-icon System UI
  const UI = buildSystemUI(scene, tex);
  REFS.UI = UI;

  // Load full articulated R15 Cast (reusing Ep 1 heroes + 4 new Ep 2 rigs!)
  const garyMurim = createR15Rig(await loadGLB('gary_murim_r15'), 'GaryMurim');
  const garyEarth = createR15Rig(await loadGLB('gary_earth_r15'), 'GaryEarth');
  const masterTom = createR15Rig(await loadGLB('master_tom_r15'), 'MasterTom');
  const bladeGeneral = createR15Rig(await loadGLB('blade_general_r15'), 'BladeGeneral');
  const elderA = createR15Rig(await loadGLB('mount_hua_elder_r15'), 'MountHuaElderA');
  const elderB = createR15Rig(await loadGLB('mount_hua_elder_r15'), 'MountHuaElderB');
  const discipleA = createR15Rig(await loadGLB('mount_hua_disciple_r15'), 'MountHuaDiscipleA');
  const discipleB = createR15Rig(await loadGLB('mount_hua_disciple_r15'), 'MountHuaDiscipleB');
  const soldierVanguard = createR15Rig(await loadGLB('blade_soldier_r15'), 'BladeSoldierA');

  const CHARS = {
    gary_murim: garyMurim,
    gary_earth: garyEarth,
    master_tom: masterTom,
    blade_general: bladeGeneral,
    elder_a: elderA,
    elder_b: elderB,
    disciple_a: discipleA,
    disciple_b: discipleB,
    soldier_vanguard: soldierVanguard,
  };
  for (const r of Object.values(CHARS)) {
    r.root.visible = false;
    scene.add(r.root);
  }

  // Attach socketed martial weapons directly into R15 wrapped grip hands!
  garyMurim.attachWeapon('R', PROPS.mount_hua_jian);
  masterTom.attachWeapon('R', PROPS.tom_wooden_jian);
  bladeGeneral.attachWeapon('R', PROPS.blade_sabre);
  soldierVanguard.attachWeapon('R', PROPS.soldier_sabre);
  PROPS.mount_hua_jian.visible = false;
  PROPS.tom_wooden_jian.visible = false;
  PROPS.blade_sabre.visible = false;
  PROPS.soldier_sabre.visible = false;

  // Standalone thrown wooden sword for Sc 06 barehanded catch!
  const thrownWood = PROPS.wooden_jian;
  thrownWood.name = 'ThrownWoodenSword';
  thrownWood.visible = false;
  scene.add(thrownWood);

  // 18 metallic spinning blade shards for Sc 14 barehanded greatsword shatter!
  const shardRoot = new THREE.Group();
  shardRoot.name = 'ShatterShards_Root';
  const mShardSteel = new THREE.MeshStandardMaterial({
    color: 0xd8e4f0, roughness: 0.22, metalness: 0.92, emissive: 0xffb84d, emissiveIntensity: 0.65, name: 'ShardSteelMat',
  });
  const shards = [];
  for (let i = 0; i < 18; i++) {
    const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.18 + (i % 3) * 0.07, 0), mShardSteel);
    sh.scale.set(0.45, 1.85, 0.25);
    sh.name = `Shard_${i}`;
    sh.visible = false;
    shardRoot.add(sh);
    shards.push(sh);
  }
  scene.add(shardRoot);
  REFS.shards = shards;

  // Blazing golden Qi Palm Flame & Sword Clash Spark FX
  const mPalmFire = new THREE.MeshStandardMaterial({
    color: 0xffd244, emissive: 0xffaa22, emissiveIntensity: 4.0, transparent: true, opacity: 0.92, name: 'PalmQiFlameMat',
  });
  mPalmFire.userData.shader = 'flame';
  const palmFlame1 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.15, 10), mPalmFire);
  palmFlame1.name = 'PalmQiFlame';
  palmFlame1.visible = false;
  scene.add(palmFlame1);

  const mClashSpark = new THREE.MeshStandardMaterial({
    color: 0xfff0a6, emissive: 0xffcc38, emissiveIntensity: 4.6, transparent: true, opacity: 0.95, name: 'ClashSparkMat',
  });
  mClashSpark.userData.shader = 'flat';
  const clashSpark = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), mClashSpark);
  clashSpark.name = 'SwordClashSpark';
  clashSpark.visible = false;
  scene.add(clashSpark);

  // Full R15 4-Move Counterattack VFX rig
  const duelFX = createDuelFX(scene);

  function setActiveSet(idx) {
    for (const [k, s] of Object.entries(SETS)) s.visible = Number(k) === idx;
  }

  function setMood({ bg, hemi, hemiI, key, keyI, keyPos, rim, rimI, warm, warmI, warmPos, cold, coldI, coldPos }) {
    scene.background.setHex(bg);
    hemiLight.color.setHex(hemi);
    hemiLight.intensity = hemiI;
    keyLight.color.setHex(key);
    keyLight.intensity = keyI;
    if (keyPos) keyLight.position.set(...keyPos);
    rimLight.color.setHex(rim);
    rimLight.intensity = rimI;
    warmPoint.color.setHex(warm || 0xff9a44);
    warmPoint.intensity = warmI || 0;
    if (warmPos) warmPoint.position.set(...warmPos);
    coldPoint.color.setHex(cold || 0x38bdf8);
    coldPoint.intensity = coldI || 0;
    if (coldPos) coldPoint.position.set(...coldPos);
  }

  function setCam(ex, ey, ez, tx, ty, tz, fov = 56, roll = 0) {
    camera.position.set(ex, ey, ez);
    camera.lookAt(tx, ty, tz);
    camera.rotateZ(roll);
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }

  // =========================================================================
  // MASTER STATELESS 5,130-FRAME TIMELINE EVALUATOR (ZERO STUTTER!)
  // =========================================================================
  function applyTimeline(t, f = Math.round(t * 30)) {
    // Reset dynamic visibility & effects cleanly every frame (zero state leakage!)
    for (const r of Object.values(CHARS)) r.root.visible = false;
    PROPS.mount_hua_jian.visible = false;
    PROPS.tom_wooden_jian.visible = false;
    PROPS.blade_sabre.visible = false;
    PROPS.soldier_sabre.visible = false;
    thrownWood.visible = false;
    palmFlame1.visible = false;
    clashSpark.visible = false;
    duelFX.root.visible = false;
    UI.questPanel.root.visible = false;
    UI.rankESeal.root.visible = false;
    UI.redGateAlert.root.visible = false;
    UI.part3Card.visible = false;
    UI.vortex.root.visible = false;
    REFS.splitPetal.group.visible = false;
    for (const sh of shards) sh.visible = false;
    for (const r of REFS.qiRings) r.material.opacity = 0;
    for (const g of REFS.graniteGrooves) g.material.opacity = 0;
    REFS.boulder.seam.material.opacity = 0;
    REFS.boulder.left.position.set(-0.68, 1.275, 0);
    REFS.boulder.left.rotation.set(0, 0, 0);
    REFS.boulder.right.position.set(0.68, 1.275, 0);
    REFS.boulder.right.rotation.set(0, 0, 0);
    REFS.gateDoors.left.rotation.y = 0;
    REFS.gateDoors.right.rotation.y = 0;
    REFS.rainWindowMat.emissiveIntensity = 0;
    accentPoint.intensity = 0;
    gradePass.uniforms.uBlackFade.value = 0;
    gradePass.uniforms.uImpactFlash.value = 0;
    windUniforms.uWindStrength.value = 0.35;

    // Gentle living torch flame flicker on all 6 Grand Gate dragon braziers
    REFS.brazierFlames.forEach((fl, i) => {
      const s = 0.88 + 0.16 * sin(t * 14 + i * 1.7);
      fl.scale.set(0.92 + 0.08 * cos(t * 11 + i), s, 0.92 + 0.08 * sin(t * 13 + i));
    });

    // =======================================================================
    // ACT I (0.0 - 33.0s): EP 1 CLIFFHANGER -> LOCKED QUEST -> COURTYARD -> STEPS
    // =======================================================================
    if (t < 15.0) {
      // SC 01-02: Sunlit Mount Hua Terrace (Direct Frame-1 Continuity from Ep 1!)
      setActiveSet(1);
      setMood({
        bg: 0x9ec2e6, hemi: 0xeaf2ff, hemiI: 1.05, key: 0xffe4b8, keyI: 2.35, keyPos: [14, 24, 16],
        rim: 0x7dd3fc, rimI: 1.45, warm: 0xffb347, warmI: 1.1, warmPos: [-5.5, 4.2, -7.2],
        cold: 0x22d3ee, coldI: 2.2, coldPos: [1.8, 4.4, 1.6],
      });

      // Gary blazing golden eyes ready to grind; Master Tom frozen wide-eyed shocked!
      garyMurim.root.visible = true;
      masterTom.root.visible = true;
      setFace(garyMurim, t < 8.4 ? 'gary_eyes_gold' : (t < 12.2 ? 'hero_stoic' : 'gary_eyes_gold'));
      setFace(masterTom, 'master_tom_shock');

      if (t < 5.0) {
        // 01A (0.0-2.4s): Exact Ep 1 finale continuity — shocked Master Tom + blazing Gary + overhead neon-blue ????
        applyBreathingPose(garyMurim, t, -1.55, 1.0, 0.28, {
          armR: [-0.72, 0.18, 0.22], elbowR: [-0.88, 0, 0], armL: [0.16, 0, -0.18], lean: 0.06, wind: 0.24,
        });
        applyBreathingPose(masterTom, t, 1.85, 0.3, -0.45, {
          armL: [-0.45, 0, -0.32], elbowL: [-0.65, 0, 0], armR: [-0.35, 0, 0.28], lean: -0.06, headYaw: -0.18,
        });
        UI.updateQuestPanel(t, 'locked');
        if (t < 2.4) {
          // Float panel cleanly ABOVE both heads so Tom's shocked face & Gary's golden eyes are 100% clear!
          UI.questPanel.root.position.set(0.15, 6.75 + 0.08 * sin(t * 2.6), 0.6);
          UI.questPanel.root.rotation.set(0, 0, 0);
          UI.questPanel.root.scale.setScalar(0.64);
          const p = seg(t, 0, 2.4);
          setCam(0.2 - 0.3 * p, 4.65, 11.4 - 1.1 * p, 0.15, 4.65, 0.6, 54);
        } else {
          // 01B (2.4-5.0s): Pure unobstructed hero close-up on Gary's blazing golden eyes with neon-blue glow on cheek!
          UI.questPanel.root.visible = false;
          const p = seg(t, 2.4, 5.0);
          setCam(-0.8 - 0.3 * p, 4.75, 6.4 - 0.9 * p, -1.55, 4.65, 1.0, 46);
        }
      } else if (t < 8.4) {
        // 02A (5.0-8.4s): Full 9:16-safe close-up on trapped Quest Panel (X LOGOUT: LOCKED + flickering blue ????)
        const p = seg(t, 5.0, 8.4);
        applyBreathingPose(garyMurim, t, -2.6, 0.2, 0.45, { armR: [-0.95, 0.22, 0.12], elbowR: [-0.65, 0, 0] });
        masterTom.root.visible = false;
        UI.updateQuestPanel(t, 'locked');
        UI.questPanel.root.position.set(0.15, 4.35 + 0.06 * sin(t * 3.0), 2.2);
        UI.questPanel.root.rotation.set(0, 0, 0);
        UI.questPanel.root.scale.setScalar(0.76);
        setCam(0.15, 4.35, 9.6 - 0.8 * p, 0.15, 4.35, 2.2, 52);
      } else if (t < 12.2) {
        // 02B (8.4-12.2s): Clean front-3/4 shot showing BOTH Gary's shocked face & gleaming Bronze Mirror beside him!
        const p = seg(t, 8.4, 12.2);
        masterTom.root.visible = false;
        applyBreathingPose(garyMurim, t, -1.65, 2.85, -1.15, {
          armR: [-0.72, 0.20, 0.12], elbowR: [-0.85, 0, 0], headPitch: 0.04,
        });
        setCam(-3.9 + 0.35 * p, 4.15, 7.6 - 0.7 * p, -2.85, 3.85, 2.2, 50);
      } else {
        // 02C (12.2-15.0s): Gary clenches fists — golden eyes ignite with grinder resolve!
        const p = seg(t, 12.2, 15.0);
        const clench = seg(t, 12.6, 13.4);
        masterTom.root.visible = false;
        applyBreathingPose(garyMurim, t, 0, 1.4, 0.0, {
          armL: [-0.68 * clench, 0.18 * clench, -0.18], elbowL: [-1.15 * clench, 0, 0],
          armR: [-0.68 * clench, -0.18 * clench, 0.18], elbowR: [-1.15 * clench, 0, 0],
          lean: 0.08 * clench, crouch: 0.08 * clench, wind: 0.34,
        });
        accentPoint.color.setHex(0xffc938);
        accentPoint.position.set(0, 4.6, 2.4);
        accentPoint.intensity = 2.6 * clench;
        setCam(0.8 - 0.8 * p, 4.15 + 0.3 * p, 6.6 - 1.5 * p, 0, 4.35, 1.4, 48);
      }
    } else if (t < 23.0) {
      // SC 03: Vermilion Courtyard Mockery & Stone Shove!
      setActiveSet(2);
      setMood({
        bg: 0xbad4ee, hemi: 0xf4f4ff, hemiI: 1.0, key: 0xffe8c6, keyI: 2.3, keyPos: [16, 26, 12],
        rim: 0xffcaa4, rimI: 1.2, warm: 0xffa852, warmI: 0.9, warmPos: [0, 5, -6],
      });
      garyMurim.root.visible = true;
      elderA.root.visible = true;
      elderB.root.visible = true;
      discipleA.root.visible = true;
      discipleB.root.visible = true;
      setFace(elderA, 'elder_sneer');
      setFace(elderB, 'elder_sneer');
      setFace(discipleA, 'disciple_mock');
      setFace(discipleB, 'disciple_mock');
      setFace(garyMurim, t < 18.8 ? 'hero_stoic' : 'hero_grit');

      // Elders sneering from elevated balcony gallery (Y = 3.60)
      applyBreathingPose(elderA, t, -2.4, -10.4, 0.18, { floorY: 3.6, armR: [-0.55, 0.2, 0.25], headPitch: 0.22 });
      applyBreathingPose(elderB, t, 2.2, -10.4, -0.18, { floorY: 3.6, armL: [-0.45, -0.2, -0.25], headPitch: 0.22 });
      applyBreathingPose(discipleB, t, 3.4, -2.2, -0.62, { armR: [-0.4, 0, 0.2], headYaw: -0.15 });

      const shove = seg(t, 17.4, 18.05);
      const recover = seg(t, 18.5, 20.0);
      const gX = -0.3 - 1.55 * shove + 0.35 * recover;
      const gZ = 1.6 - 0.35 * shove;
      applyBreathingPose(discipleA, t, 1.35 - 0.72 * shove, 1.55, -PI * 0.5, {
        armL: [-1.25 * shove, 0, -0.14], armR: [-1.25 * shove, 0, 0.14],
        elbowL: [-0.25 + 0.2 * shove, 0, 0], elbowR: [-0.25 + 0.2 * shove, 0, 0], lean: 0.24 * shove,
      });
      applyBreathingPose(garyMurim, t, gX, gZ, 0.55 + 0.45 * recover, {
        lean: -0.22 * shove * (1 - recover) + 0.08 * recover,
        crouch: 0.34 * shove * (1 - recover) + 0.06,
        armL: [-0.55 * shove, 0, -0.35], armR: [-0.45, 0, 0.24],
        stride: 0.52 + 0.22 * shove,
      });

      if (t < 17.5) {
        const p = seg(t, 15.0, 17.5);
        setCam(0.4 - 0.6 * p, 3.8 + 0.6 * p, 9.8 - 1.2 * p, -0.2, 4.2, -4.5, 58);
      } else if (t < 20.2) {
        const p = seg(t, 17.5, 20.2);
        const jolt = 0.14 * pulse(t, 17.92, 0.12) * sin(t * 75);
        setCam(-0.6 + jolt, 3.4, 7.6 - 1.0 * p, gX + 0.4, 3.4, 1.4, 54);
      } else {
        const p = seg(t, 20.2, 23.0);
        setCam(gX + 1.8 - 0.4 * p, 4.15, gZ + 4.4 - 0.9 * p, gX, 4.25, gZ, 46);
      }
    } else if (t < 33.0) {
      // SC 04: 1,000 Misty Steps & Forgotten Shrine (AI 5-Petal Stone Seal!)
      setActiveSet(3);
      setMood({
        bg: 0x3b486b, hemi: 0x8ea4d6, hemiI: 0.86, key: 0xffb676, keyI: 1.65, keyPos: [-12, 18, 14],
        rim: 0x90c8ff, rimI: 1.5, warm: 0xffae4a, warmI: 2.2, warmPos: [0, 3.5, -4.5],
      });
      garyMurim.root.visible = true;
      setFace(garyMurim, 'hero_stoic');
      REFS.stoneSealMat.emissiveIntensity = 0.35 + 0.55 * seg(t, 27.6, 31.5);

      if (t < 27.6) {
        // 04A: Climbing mist steps past glowing AI lattice stone lanterns!
        const p = seg(t, 23.0, 27.6);
        const walkZ = 15.6 - p * 8.2;
        const stepY = -max(0, (walkZ - 11.4) / 1.35) * 0.48;
        applyWalkCycle(garyMurim, t, 0, walkZ, PI, 2.3, stepY, 0.12);
        setCam(4.8 - 1.2 * p, stepY + 3.6 + 1.2 * p, walkZ - 5.2, 0, stepY + 3.4, walkZ - 0.8, 56);
      } else {
        // 04B: High-wide arrival framing ENTIRE glowing AI 5-Petal Stone Seal, Gary & Sweeper Tom!
        const p = seg(t, 27.6, 33.0);
        const stopU = seg(t, 27.6, 29.5);
        const gZ = 5.6 - stopU * 1.9;
        if (stopU < 0.95) applyWalkCycle(garyMurim, t, -1.2, gZ, PI, 2.2, 0, 0.08);
        else applyBreathingPose(garyMurim, t, -1.2, 3.7, PI, { headPitch: 0.16 });
        masterTom.root.visible = true;
        setFace(masterTom, 'master_wise');
        applyBreathingPose(masterTom, t, 1.4, -2.2, -0.35, { armR: [-0.4, 0, 0.2] });
        setCam(5.4 - 1.2 * p, 5.4 - 0.7 * p, 9.6 - 1.1 * p, 0.0, 1.9, -0.2, 56);
      }

    // =======================================================================
    // ACT II (33.0 - 83.0s): MASTER TOM SWEEP -> CATCH -> QI -> CLIFF -> SQUARE
    // =======================================================================
    } else if (t < 43.0) {
      // SC 05: Master Tom's Granite-Carving Sweep (Clue 2!)
      setActiveSet(3);
      setMood({
        bg: 0x354264, hemi: 0x8ea4d6, hemiI: 0.88, key: 0xffbe7a, keyI: 1.75, keyPos: [12, 18, 14],
        rim: 0x90d0ff, rimI: 1.55, warm: 0xffb24c, warmI: 2.2, warmPos: [-4, 3.5, -3],
      });
      garyMurim.root.visible = true;
      masterTom.root.visible = true;
      PROPS.tom_wooden_jian.visible = true;
      setFace(garyMurim, 'hero_stoic');
      setFace(masterTom, t < 40.6 ? 'master_wise' : 'tom_smirk');

      const sw1 = seg(t, 35.8, 36.6);
      const sw2 = seg(t, 40.2, 41.0);
      const sweepYaw = -0.6 + 1.4 * sw1 - 1.2 * sw2;
      applyBreathingPose(masterTom, t, -0.4, -1.8, 0.25 + 0.35 * sin(t * 1.6), {
        twist: sweepYaw * 0.65,
        armR: [-0.85 - 0.4 * sin(t * 2.4), 0.35 * sweepYaw, 0.28],
        elbowR: [-0.45, 0, 0],
        armL: [0.18, 0, -0.22],
      });
      applyBreathingPose(garyMurim, t, 0.4, 4.4, PI, { armL: [0.05, 0, -0.14], armR: [0.05, 0, 0.14] });

      // Razor incandescent granite grooves light up cleanly on Tom's two sweeps!
      REFS.graniteGrooves[0].material.opacity = 0.92 * seg(t, 36.35, 36.65);
      REFS.graniteGrooves[1].material.opacity = 0.92 * seg(t, 36.50, 36.85);
      REFS.graniteGrooves[2].material.opacity = 0.95 * seg(t, 40.75, 41.05);

      if (t < 37.6) {
        const p = seg(t, 33.0, 37.6);
        setCam(5.4 - 1.2 * p, 3.2, 2.2 - 0.6 * p, -0.4, 2.5, -1.2, 54);
      } else if (t < 40.6) {
        const p = seg(t, 37.6, 40.6);
        setCam(-3.8 + 1.2 * p, 1.35, 3.4 - 0.5 * p, -0.2, 0.9, 0.4, 52);
      } else {
        const p = seg(t, 40.6, 43.0);
        setCam(1.6 - 0.4 * p, 4.35, 2.4 - 0.6 * p, -0.4, 4.35, -1.8, 44);
      }
    } else if (t < 55.0) {
      // SC 06: Wooden Blade Test -> SILENCE #1 (47.45-48.00) -> Barehanded Catch!
      setActiveSet(3);
      setMood({
        bg: 0x263150, hemi: 0x7c98d4, hemiI: 0.85, key: 0xdbeafe, keyI: 1.8, keyPos: [10, 20, 14],
        rim: 0x7dd3fc, rimI: 1.85, warm: 0xffa642, warmI: 2.4, warmPos: [-4.5, 3.5, -3.5],
      });
      garyMurim.root.visible = true;
      masterTom.root.visible = true;
      const flick = seg(t, 45.6, 46.2);
      const flight = seg(t, 46.15, 48.0);
      const caught = t >= 48.0;
      const catchSnap = seg(t, 48.0, 48.22);

      setFace(garyMurim, caught ? 'gary_eyes_gold' : 'hero_stoic');
      setFace(masterTom, t < 50.4 ? 'tom_battle' : 'tom_smirk');

      applyBreathingPose(masterTom, t, 0, -3.2, 0.0, {
        armR: [-1.45 * flick, 0, 0.22], elbowR: [-0.25, 0, 0], twist: -0.42 * flick,
      });
      applyBreathingPose(garyMurim, t, 0, 3.2, PI, {
        crouch: 0.14 * catchSnap,
        armL: [-1.26 * (0.2 + 0.8 * catchSnap), 0.34 * catchSnap, -0.22 + 0.38 * catchSnap],
        elbowL: [-0.62, 0, 0],
        armR: [-1.26 * (0.2 + 0.8 * catchSnap), -0.34 * catchSnap, 0.22 - 0.38 * catchSnap],
        elbowR: [-0.62, 0, 0],
      });

      // Thrown wooden sword flies straight from Tom (-3.2) so blade tip (+3.65z) locks right between Gary's clamped palms (z=2.35)!
      if (t < 46.15) {
        PROPS.tom_wooden_jian.visible = true;
      } else {
        thrownWood.visible = true;
        const swordZ = -4.2 + flight * 3.15;
        thrownWood.position.set(0, 3.52, swordZ);
        thrownWood.rotation.set(0, 0, caught ? 0 : flight * 10.0);
      }
      if (t >= 48.0 && t < 48.45) {
        clashSpark.visible = true;
        clashSpark.position.set(0, 3.45, 2.45);
        clashSpark.scale.setScalar(1.25 * (1 - (t - 48.0) / 0.45));
      }

      if (t < 47.45) {
        const p = seg(t, 43.0, 47.45);
        setCam(6.2 - 1.4 * p, 3.9, 1.4 + 1.8 * p, 0, 3.6, 0.2, 54);
      } else if (t < 48.0) {
        // 06B (Silence #1): Macro tension freeze — tip inches from Gary's calm eyes!
        const p = seg(t, 47.45, 48.0);
        setCam(2.35 - 0.2 * p, 4.15, 2.75, 0, 4.05, 3.1, 40);
      } else if (t < 50.4) {
        // 06C: CLAP! Clean side-3/4 hero frame showing Gary's face & BOTH palms clamping the wooden blade!
        const p = seg(t, 48.0, 50.4);
        const jolt = 0.14 * pulse(t, 48.06, 0.09) * sin(t * 80);
        setCam(6.2 + jolt, 4.05, 1.4 - 0.5 * p, 0, 3.7, 2.45, 50);
      } else {
        // 06D: Master Tom grins proudly! "Good—the spoiled prince is gone. Now train."
        const p = seg(t, 50.4, 55.0);
        setCam(1.3 - 0.4 * p, 4.35, 1.1 - 0.6 * p, 0, 4.35, -3.2, 44);
      }
    } else if (t < 63.0) {
      // SC 07: Midnight Cultivation atop the glowing AI 5-Petal Stone Seal!
      setActiveSet(3);
      const glowBuild = seg(t, 55.0, 61.5);
      setMood({
        bg: 0x0e1428, hemi: 0x3e548a, hemiI: 0.72, key: 0x9ab8ff, keyI: 1.25, keyPos: [-10, 18, 12],
        rim: 0xffcc4d, rimI: 1.85 * (0.4 + 0.6 * glowBuild), warm: 0xffb838, warmI: 1.8 + 2.8 * glowBuild, warmPos: [0, 2.4, 0.2],
      });
      garyMurim.root.visible = true;
      setFace(garyMurim, t < 59.5 ? 'hero_cultivate' : 'gary_eyes_gold');

      // Seated cross-legged lotus meditation pose right on the 5-petal seal!
      garyMurim.resetPose();
      garyMurim.root.position.set(0, 0, 0.2);
      garyMurim.root.rotation.set(0, 0, 0);
      garyMurim.bones.lowerTorso.position.y = 0.78 + 0.04 * sin(t * 2.4);
      garyMurim.bones.upperTorso.rotation.set(0.04, 0, 0);
      garyMurim.bones.upperLegL.rotation.set(-1.38, 0.68, -0.42);
      garyMurim.bones.lowerLegL.rotation.set(1.88, 0, 0);
      garyMurim.bones.upperLegR.rotation.set(-1.38, -0.68, 0.42);
      garyMurim.bones.lowerLegR.rotation.set(1.88, 0, 0);
      garyMurim.bones.upperArmL.rotation.set(-0.42, 0.22, -0.32);
      garyMurim.bones.lowerArmL.rotation.set(-0.92, 0, 0);
      garyMurim.bones.upperArmR.rotation.set(-0.42, -0.22, 0.32);
      garyMurim.bones.lowerArmR.rotation.set(-0.92, 0, 0);
      garyMurim.applyHairSpring([
        { pitch: 0.22 + 0.16 * glowBuild, yaw: 0.08 * sin(t * 3), roll: 0 },
        { pitch: 0.36 + 0.22 * glowBuild, yaw: 0.12 * sin(t * 3 - 0.6), roll: 0 },
        { pitch: 0.50 + 0.28 * glowBuild, yaw: 0.16 * sin(t * 3 - 1.2), roll: 0 },
      ]);

      REFS.stoneSealMat.emissiveIntensity = 0.5 + 2.2 * glowBuild;
      REFS.qiRings.forEach((ring, i) => {
        const u = ((t * 0.55 + i * 0.33) % 1.0);
        ring.scale.setScalar(0.65 + u * 1.65);
        ring.rotation.z = t * (i % 2 ? -0.9 : 0.9);
        ring.material.opacity = glowBuild * (1 - u) * 0.88;
      });

      if (t < 58.9) {
        const p = seg(t, 55.0, 58.9);
        setCam(4.8 * cos(p * 0.55), 3.4 + 0.8 * p, 6.2 * cos(p * 0.25), 0, 2.0, 0.2, 54);
      } else {
        const p = seg(t, 58.9, 63.0);
        setCam(1.2 - 1.2 * p, 3.15, 5.2 - 1.3 * p, 0, 2.85, 0.2, 46);
      }
    } else if (t < 74.0) {
      // SC 08: 3-Time Training Peaks — Dawn Sword Drills -> Rain Cliff Posts (sword_clash.js!) -> Sunset Boulder Split!
      setActiveSet(4);
      garyMurim.root.visible = true;
      setFace(garyMurim, 'gary_gold_grit');

      if (t < 66.2) {
        // 08A (Pink Dawn): Plum-Blossom Sword Slash Forms!
        setMood({
          bg: 0xe6a8b8, hemi: 0xffdbe8, hemiI: 1.0, key: 0xffc694, keyI: 2.2, keyPos: [16, 14, 10],
          rim: 0xff8cb0, rimI: 1.6,
        });
        REFS.cliffPosts.visible = true;
        REFS.boulder.group.visible = false;
        PROPS.mount_hua_jian.visible = true;
        const p = seg(t, 63.0, 66.2);
        const cyc = (t - 63.0) * 2.2;
        applyBreathingPose(garyMurim, t, -0.4 + 0.8 * sin(cyc), 3.6, 0.25 * cos(cyc), {
          twist: 0.72 * sin(cyc * 1.4),
          lean: 0.16,
          crouch: 0.22,
          armR: [-1.45 + 0.95 * sin(cyc * 2.2), 0.35 * cos(cyc * 2.2), 0.28],
          elbowR: [-0.35, 0, 0],
          armL: [-0.65, 0.35, -0.35],
          wind: 0.42,
        });
        setCam(4.8 - 1.4 * p, 3.6, 8.6 - 1.2 * p, 0, 3.2, 3.4, 54);
      } else if (t < 71.5) {
        // 08B-08C (Storm-Slate Rain): Cliff Posts Steel Sparring with 180Hz `solvePairedBladeClash`!
        setMood({
          bg: 0x2a364c, hemi: 0x7c96ba, hemiI: 0.88, key: 0xb8d4f4, keyI: 1.75, keyPos: [-12, 20, 14],
          rim: 0x62d4ff, rimI: 1.85, accent: 0xffcc44,
        });
        REFS.cliffPosts.visible = true;
        REFS.boulder.group.visible = false;
        masterTom.root.visible = true;
        PROPS.mount_hua_jian.visible = true;
        PROPS.tom_wooden_jian.visible = true;
        setFace(masterTom, 'tom_battle');

        // Stand grounded atop two tall cliff training posts (Post 1: X=-2.2, Z=-0.1, Y=2.75 | Post 2: X=2.1, Z=0.1, Y=3.55)
        const clashWave = clamp(pulse(t, 66.45, 0.32) + pulse(t, 67.65, 0.32) + pulse(t, 69.10, 0.35));
        applyBreathingPose(garyMurim, t, -2.2, -0.1, PI * 0.48, {
          floorY: 2.75, crouch: 0.18, lean: 0.14, twist: 0.25 * clashWave,
          armR: [-1.25, 0.2, 0.2], elbowR: [-0.45, 0, 0], stride: 0.28, wind: 0.55,
        });
        applyBreathingPose(masterTom, t, 2.1, 0.1, -PI * 0.52, {
          floorY: 3.55, crouch: 0.18, lean: 0.12, twist: -0.25 * clashWave,
          armR: [-1.25, -0.2, 0.2], elbowR: [-0.45, 0, 0], stride: 0.28, wind: 0.55,
        });

        // Physical blade-to-blade steel clash solver from assets/engine/sword_clash.js!
        const clashPt = [0.0, 6.25 + 0.35 * sin(t * 4.2), 0.05];
        solvePairedBladeClash(garyMurim, masterTom, {
          contactPos: clashPt,
          dirA: [0.76, 0.55, 0.14],
          dirB: [-0.74, -0.45, 0.18],
          lenA: 3.85,
          lenB: 3.55,
          alongA: 2.35,
          alongB: 2.15,
          blend: 0.55 + 0.45 * clashWave,
          twoHandA: 0.45,
        });
        if (clashWave > 0.38) {
          clashSpark.visible = true;
          clashSpark.position.set(...clashPt);
          clashSpark.scale.setScalar(0.85 * clashWave);
          accentPoint.color.setHex(0xffd24a);
          accentPoint.position.set(...clashPt);
          accentPoint.intensity = 4.2 * clashWave;
        }
        const p = seg(t, 66.2, 71.5);
        setCam(0.4 - 1.8 * p, 6.4 + 0.4 * sin(p * PI), 9.6 - 1.2 * p, 0, 5.6, 0, 56);
      } else {
        // 08D (Crimson Sunset): Bare Qi Palm Splits Granite Boulder Clean in Two!
        setMood({
          bg: 0xc25b48, hemi: 0xffb896, hemiI: 0.95, key: 0xff9248, keyI: 2.45, keyPos: [-16, 12, 8],
          rim: 0xffd268, rimI: 1.9,
        });
        REFS.cliffPosts.visible = false;
        REFS.boulder.group.visible = true;
        const strike = seg(t, 71.5, 71.82);
        const split = seg(t, 71.80, 72.75);
        applyBreathingPose(garyMurim, t, 0, 4.45 - 0.65 * strike, PI, {
          crouch: 0.24 * strike, lean: 0.22 * strike, twist: -0.48 * strike,
          armR: [-1.48 * strike, -0.15, 0.08], elbowR: [-0.12, 0, 0],
          armL: [0.35, 0.22, -0.22], elbowL: [-1.1, 0, 0], wind: 0.45,
        });
        if (t >= 71.65) {
          palmFlame1.visible = true;
          garyMurim.root.updateMatrixWorld(true);
          palmFlame1.position.copy(garyMurim.bones.handR.getWorldPosition(V()));
          palmFlame1.scale.setScalar(0.95 + 0.5 * pulse(t, 71.82, 0.14));
        }
        if (f === 2154 || f === 2155) gradePass.uniforms.uImpactFlash.value = f === 2154 ? 1.0 : 2.0;
        REFS.boulder.seam.material.opacity = clamp(pulse(t, 71.82, 0.35) * 1.4);
        REFS.boulder.left.position.set(-0.68 - 1.15 * split, 1.275, -0.25 * split);
        REFS.boulder.left.rotation.set(0, 0.12 * split, 0.26 * split);
        REFS.boulder.right.position.set(0.68 + 1.15 * split, 1.275, -0.25 * split);
        REFS.boulder.right.rotation.set(0, -0.12 * split, -0.26 * split);
        const p = seg(t, 71.5, 74.0);
        const jolt = 0.20 * pulse(t, 71.84, 0.12) * sin(t * 78);
        setCam(7.6 - 0.9 * p + jolt, 3.8, 7.8 - 0.6 * p, 0, 2.7, 2.9, 56);
      }
    } else if (t < 83.0) {
      // SC 09: Courtyard Return — Calm Gold-Eyed Swordsman & Clue 3 Split Plum Petal!
      setActiveSet(2);
      setMood({
        bg: 0xb6d6f2, hemi: 0xf4f6ff, hemiI: 1.05, key: 0xffecc8, keyI: 2.35, keyPos: [14, 26, 14],
        rim: 0xaad8ff, rimI: 1.35,
      });
      garyMurim.root.visible = true;
      elderA.root.visible = true;
      elderB.root.visible = true;
      PROPS.mount_hua_jian.visible = true;
      const shocked = t >= 77.6;
      setFace(garyMurim, 'gary_eyes_gold');
      setFace(elderA, shocked ? 'elder_shock' : 'elder_sneer');
      setFace(elderB, shocked ? 'elder_shock' : 'elder_sneer');

      const walkZ = 8.4 - seg(t, 74.0, 81.8) * 18.5;
      applyWalkCycle(garyMurim, t, 0, walkZ, PI, 2.1, 0, 0.04);
      applyBreathingPose(elderA, t, -2.35, 1.2, 0.72, { headYaw: shocked ? -0.25 : 0.1 });
      applyBreathingPose(elderB, t, 2.35, 1.2, -0.72, { headYaw: shocked ? 0.25 : -0.1 });

      // Clue 3: Drifting AI plum blossom petal slices cleanly into 2 halves right between shocked elders!
      if (t >= 78.6) {
        const sp = seg(t, 80.15, 81.8);
        REFS.splitPetal.group.visible = true;
        REFS.splitPetal.group.position.set(0, 4.35 - (t - 78.6) * 0.14, 1.6);
        REFS.splitPetal.left.position.set(-0.02 - 0.46 * sp, -0.14 * sp, 0);
        REFS.splitPetal.left.rotation.z = 0.45 * sp;
        REFS.splitPetal.right.position.set(0.02 + 0.46 * sp, -0.16 * sp, 0);
        REFS.splitPetal.right.rotation.z = -0.45 * sp;
      }

      if (t < 77.2) {
        const p = seg(t, 74.0, 77.2);
        setCam(2.8 - 0.8 * p, 3.9, walkZ - 5.2, 0, 3.8, walkZ, 50);
      } else if (t < 80.1) {
        const p = seg(t, 77.2, 80.1);
        setCam(0.2, 4.25, 6.8 - 0.8 * p, 0.0, 4.15, 1.2, 52);
      } else {
        const p = seg(t, 80.1, 83.0);
        setCam(0.0, 4.15, 7.2 - 0.7 * p, 0, 4.05, 1.4, 52);
      }

    // =======================================================================
    // ACT III (83.0 - 144.0s): WAR OF 1,000 BLADES + R15 DUEL + SHATTER!
    // =======================================================================
    } else if (t < 144.0) {
      setActiveSet(5);
      setMood({
        bg: 0x3b2a34, hemi: 0x92788a, hemiI: 0.85, key: 0xff9b62, keyI: 2.15, keyPos: [-16, 20, 14],
        rim: 0xff6244, rimI: 1.75, warm: 0xff7b28, warmI: 2.8, warmPos: [0, 4.5, -5.0],
      });

      // Animate armies smoothly across war phases
      const chargeU = seg(t, 121.0, 126.0);
      const fleeU = seg(t, 138.8, 143.8);
      REFS.huaRanks.forEach(({ row, baseZ }) => {
        row.position.z = baseZ + chargeU * 14.5;
      });
      REFS.bladeRanks.forEach(({ row, baseZ }) => {
        // Keep near enemy rows clear during frames 3414..3569 duel lane!
        const duelClear = (f >= DUEL_FIRST && f <= DUEL_LAST) ? 8.5 : 0.0;
        row.position.z = baseZ + duelClear + fleeU * 18.0;
      });

      // Open Grand Gate doors cleanly at t = 104.8..107.4s!
      const doorOpen = seg(t, 104.8, 107.4);
      REFS.gateDoors.left.rotation.y = -doorOpen * 1.72;
      REFS.gateDoors.right.rotation.y = doorOpen * 1.72;

      if (t < 92.0) {
        // SC 10: Sweeping Aerial Crane over Grand Gate, Dragon Braziers & 1,000 Blade Sect Invaders!
        bladeGeneral.root.visible = true;
        PROPS.blade_sabre.visible = true;
        setFace(bladeGeneral, 'general_arrogant');
        applyBreathingPose(bladeGeneral, t, 0, 11.5, PI, { armR: [-0.42, 0, 0.24], wind: 0.45 });
        if (t < 87.5) {
          const p = seg(t, 83.0, 87.5);
          setCam(10.5 - 6.0 * p, 14.5 - 4.2 * p, -4.0 + 6.5 * p, 0, 2.2, 16.5, 62);
        } else {
          const p = seg(t, 87.5, 92.0);
          setCam(-7.5 + 3.5 * p, 8.2 - 1.6 * p, 8.0 + 2.5 * p, 0, 2.8, 18.5, 60);
        }
      } else if (t < 101.0) {
        // SC 11: Horned Blade General Greatsword Slam into Granite!
        bladeGeneral.root.visible = true;
        PROPS.blade_sabre.visible = true;
        setFace(bladeGeneral, 'general_arrogant');
        const raise = seg(t, 92.5, 93.6);
        const slam = seg(t, 93.6, 94.02);
        applyBreathingPose(bladeGeneral, t, 0, 9.8, PI, {
          crouch: 0.28 * slam,
          lean: -0.18 * raise + 0.34 * slam,
          armR: [-2.45 * raise + 1.55 * slam, 0.15, 0.18],
          elbowR: [-0.32, 0, 0],
          armL: [-1.15 * raise + 0.65 * slam, -0.25, -0.22],
          wind: 0.50,
        });
        if (t >= 93.98 && t < 94.55) {
          clashSpark.visible = true;
          clashSpark.position.set(0, 0.4, 7.6);
          clashSpark.scale.setScalar(1.6 * (1 - (t - 93.98) / 0.57));
        }
        if (t < 95.5) {
          const p = seg(t, 92.0, 95.5);
          const jolt = 0.22 * pulse(t, 94.02, 0.14) * sin(t * 75);
          setCam(4.8 - 1.2 * p + jolt, 3.6 - 0.5 * p, 3.6 + 0.8 * p, 0, 3.8, 9.8, 52);
        } else {
          const p = seg(t, 95.5, 101.0);
          setCam(-2.6 + 1.4 * p, 4.4, 4.2 + 0.8 * p, 0, 4.5, 9.8, 46);
        }
      } else if (t < 111.0) {
        // SC 12: 200 Defenders Tremble -> Red Gate Swings Wide -> Master Tom Left, Gary Right!
        garyMurim.root.visible = true;
        masterTom.root.visible = true;
        discipleA.root.visible = true;
        discipleB.root.visible = true;
        PROPS.mount_hua_jian.visible = true;
        PROPS.tom_wooden_jian.visible = true;
        setFace(garyMurim, 'gary_gold_grit');
        setFace(masterTom, 'tom_battle');
        setFace(discipleA, 'disciple_shock');
        setFace(discipleB, 'disciple_shock');

        const stepOut = seg(t, 105.2, 109.2);
        const heroZ = -10.8 + stepOut * 6.8;
        if (stepOut > 0.02 && stepOut < 0.96) {
          applyWalkCycle(masterTom, t, -2.05, heroZ, 0, 2.2, 0, 0.06);
          applyWalkCycle(garyMurim, t + 0.3, 2.05, heroZ, 0, 2.2, 0, 0.06);
        } else {
          applyBreathingPose(masterTom, t, -2.05, heroZ, 0, { armR: [-0.55, 0, 0.24], wind: 0.45 });
          applyBreathingPose(garyMurim, t, 2.05, heroZ, 0, { armR: [-0.55, 0, 0.24], wind: 0.45 });
        }
        applyBreathingPose(discipleA, t, -4.6, -12.2, 0.12, { armR: [-0.4, 0, 0.2] });
        applyBreathingPose(discipleB, t, 4.6, -12.2, -0.12, { armR: [-0.4, 0, 0.2] });

        if (t < 105.5) {
          const p = seg(t, 101.0, 105.5);
          setCam(0.2, 3.9, -4.5 + 1.8 * p, 0, 3.8, -10.5, 56);
        } else {
          const p = seg(t, 105.5, 111.0);
          setCam(0.0, 3.4 + 0.6 * p, 4.8 - 1.8 * p, 0, 3.6, heroZ, 54);
        }
      } else if (t < 113.8) {
        // SC 13A (111.0-113.8s): Initial Physical Steel Clash (`solvePairedBladeClash`)!
        garyMurim.root.visible = true;
        masterTom.root.visible = true;
        soldierVanguard.root.visible = true;
        PROPS.mount_hua_jian.visible = true;
        PROPS.tom_wooden_jian.visible = true;
        PROPS.soldier_sabre.visible = true;
        setFace(garyMurim, 'gary_gold_grit');
        setFace(masterTom, 'tom_battle');
        setFace(soldierVanguard, 'soldier_fierce');

        const cl = clamp(pulse(t, 111.35, 0.35) + pulse(t, 112.60, 0.35));
        applyBreathingPose(garyMurim, t, -1.5, 0.5, PI * 0.42, { crouch: 0.22, lean: 0.16, armR: [-1.2, 0.2, 0.2], wind: 0.55 });
        applyBreathingPose(soldierVanguard, t, 1.8, 0.8, -PI * 0.55, { crouch: 0.20, lean: 0.16, armR: [-1.2, -0.2, 0.2], wind: 0.55 });
        applyBreathingPose(masterTom, t, -5.2, -1.8, 0.4, { armR: [-1.35, 0.3, 0.3], twist: 0.45 * sin(t * 6) });
        const pt = [0.2, 3.65, 0.65];
        solvePairedBladeClash(garyMurim, soldierVanguard, {
          contactPos: pt, dirA: [0.76, 0.45, 0.12], dirB: [-0.74, -0.36, 0.18],
          lenA: 3.85, lenB: 4.15, alongA: 2.25, alongB: 2.35, blend: 0.65 + 0.35 * cl, twoHandA: 0.4,
        });
        if (cl > 0.35) {
          clashSpark.visible = true;
          clashSpark.position.set(...pt);
          clashSpark.scale.setScalar(1.05 * cl);
          accentPoint.color.setHex(0xffd24a);
          accentPoint.position.set(...pt);
          accentPoint.intensity = 4.6 * cl;
        }
        const p = seg(t, 111.0, 113.8);
        setCam(2.4 - 1.6 * p, 3.8, 7.6 - 1.2 * p, 0.2, 3.4, 0.6, 54);
      } else if (f >= DUEL_FIRST && f <= DUEL_LAST) {
        // SC 13B-13E (113.8-119.0s, frames 3414..3569): FULL R15 4-MOVE COUNTERATTACK (`fight-score.mjs`)!
        applyR15Duel(f, { gary: garyMurim, enemy: soldierVanguard, fx: duelFX, camera, gradePass, setFace });
        camera.updateProjectionMatrix();
      } else if (t < 126.0) {
        // SC 13F-13G (119.0-126.0s): Stunned Mount Hua Defenders Roar & Charge Behind Gary!
        garyMurim.root.visible = true;
        discipleA.root.visible = true;
        discipleB.root.visible = true;
        PROPS.mount_hua_jian.visible = true;
        const roar = t >= 121.2;
        setFace(garyMurim, 'gary_gold_grit');
        setFace(discipleA, roar ? 'hero_grit' : 'disciple_shock');
        setFace(discipleB, roar ? 'hero_grit' : 'disciple_shock');
        applyBreathingPose(garyMurim, t, 0, 4.2, 0, { armR: [-0.58, 0, 0.22], wind: 0.50 });
        if (!roar) {
          applyBreathingPose(discipleA, t, -2.4, -7.8, 0.14, { armR: [-0.35, 0, 0.2] });
          applyBreathingPose(discipleB, t, 2.4, -7.8, -0.14, { armR: [-0.35, 0, 0.2] });
          const p = seg(t, 119.0, 121.2);
          setCam(0.4, 4.1, -2.4 - 0.8 * p, 0, 4.0, -7.8, 48);
        } else {
          const p = seg(t, 121.2, 126.0);
          applyWalkCycle(discipleA, t, -2.6, -6.5 + p * 8.5, 0, 3.6, 0, 0.18);
          applyWalkCycle(discipleB, t + 0.25, 2.6, -6.5 + p * 8.5, 0, 3.6, 0, 0.18);
          setCam(6.8 - 2.4 * p, 5.4 - 0.8 * p, 10.4 - 1.5 * p, 0, 3.2, 0.8, 58);
        }
      } else {
        // SC 14 (126.0-144.0s): General's Overhead Cleave -> SILENCE #2 (133.35-134.00) -> BAREHANDED SHATTER & QI PALM!
        garyMurim.root.visible = true;
        bladeGeneral.root.visible = true;
        const leapU = seg(t, 126.5, 131.6);
        const swingU = seg(t, 131.7, 133.35);
        const shattered = t >= 134.0;
        const shatterT = max(0, t - 134.0);
        const palmStrike = seg(t, 135.7, 136.12);
        const launchU = seg(t, 136.10, 139.2);

        setFace(garyMurim, shattered ? 'gary_eyes_gold' : 'hero_stoic');
        setFace(bladeGeneral, shattered ? 'general_horrified_r15' : 'general_arrogant');

        // Gary stands ROCK-SOLID at Z=2.0 — ZERO step back!
        const guardRaise = seg(t, 131.8, 133.35);
        applyBreathingPose(garyMurim, t, 0, 2.0, 0.0, {
          crouch: 0.16 * guardRaise + 0.14 * palmStrike,
          lean: 0.08 * guardRaise + 0.18 * palmStrike,
          twist: -0.45 * palmStrike,
          armL: [-2.18 * guardRaise * (1 - palmStrike) + 0.15 * palmStrike, 0.12, -0.18],
          elbowL: [-0.24, 0, 0],
          armR: [-1.52 * palmStrike + 0.12 * (1 - palmStrike), -0.18 * palmStrike, 0.22],
          elbowR: [-0.14 * palmStrike - 0.35 * (1 - palmStrike), 0, 0],
          wind: 0.55,
        });

        // Towering Blade General leaps in, cleaves downward, freezes at Gary's bare palm, then blasts backward!
        const genZ = (11.5 - leapU * 6.5) + launchU * 14.5;
        const genY = 3.8 * sin(leapU * PI) + 3.4 * sin(launchU * PI);
        applyBreathingPose(bladeGeneral, t, 0, genZ, PI, {
          floorY: genY,
          lean: -0.25 * (1 - swingU) + 0.38 * swingU - 1.15 * launchU,
          armR: [-2.75 + 1.65 * swingU, 0.12, 0.16],
          elbowR: [-0.22, 0, 0],
          armL: [-2.55 + 1.55 * swingU, -0.12, -0.16],
          wind: 0.60,
        });
        if (launchU > 0.02) bladeGeneral.root.rotation.set(-1.15 * launchU, PI, 0.45 * launchU);
        PROPS.blade_sabre.visible = !shattered;

        // 2-Frame B&W Manga Impact Flash on exact barehanded shatter (f=4020, 4021)!
        if (f === 4020 || f === 4021) gradePass.uniforms.uImpactFlash.value = f === 4020 ? 1.0 : 2.0;

        // 18 spinning metallic blade shards exploding outward past the General's horrified face!
        if (shattered && shatterT < 2.6) {
          shards.forEach((sh, idx) => {
            sh.visible = true;
            const ang = (idx / 18) * PI * 2 + 0.3;
            const spd = 2.8 + (idx % 4) * 1.4;
            const vy = 3.2 + (idx % 3) * 1.6;
            sh.position.set(
              cos(ang) * spd * shatterT,
              max(0.08, 4.35 + vy * shatterT - 4.8 * shatterT * shatterT),
              3.2 + sin(ang) * spd * shatterT
            );
            sh.rotation.set(shatterT * (7 + idx), shatterT * (9 + idx * 0.5), shatterT * 6);
          });
        }

        // Blazing Qi Palm Flame launching the General through his banners!
        if (t >= 135.5 && t < 139.0) {
          palmFlame1.visible = true;
          garyMurim.root.updateMatrixWorld(true);
          palmFlame1.position.copy(garyMurim.bones.handR.getWorldPosition(V()));
          palmFlame1.scale.setScalar(1.25 + 0.7 * pulse(t, 136.12, 0.22));
          accentPoint.color.setHex(0xffc436);
          accentPoint.position.copy(palmFlame1.position);
          accentPoint.intensity = 5.4 * pulse(t, 136.12, 0.45);
        }

        // Topple invading Blade Sect banners as the General crashes backward!
        REFS.bladeBanners.forEach((bg, idx) => {
          const hitB = seg(t, 137.2 + idx * 0.18, 138.6 + idx * 0.18);
          bg.rotation.x = hitB * 1.38;
          bg.rotation.z = (idx % 2 ? 1 : -1) * hitB * 0.42;
        });

        if (t < 131.7) {
          const p = seg(t, 126.0, 131.7);
          setCam(5.8 - 1.2 * p, 3.2 + 2.4 * sin(leapU * PI), 6.2 - 1.4 * p, 0, 3.6 + 1.8 * sin(leapU * PI), genZ, 56);
        } else if (t < 133.35) {
          const p = seg(t, 131.7, 133.35);
          setCam(-4.2, 3.6 + 0.5 * p, 4.2, 0, 4.2, 3.2, 50);
        } else if (t < 134.0) {
          // 14C (Silence #2): Dead silence profile — heavy blade locked on Gary's bare palm!
          const p = seg(t, 133.35, 134.0);
          setCam(-3.4 + 0.25 * p, 4.25, 2.85, 0, 4.25, 2.85, 42);
        } else if (t < 136.0) {
          // 14D: Dramatic wide hero profile showing Gary's bare palm, 18 flying steel shards & General's horrified face!
          const p = seg(t, 134.0, 136.0);
          const jolt = 0.22 * pulse(t, 134.06, 0.12) * sin(t * 82);
          setCam(7.4 - 0.8 * p + jolt, 4.35, 3.1 + 0.5 * p, 0, 4.05, 3.6, 56);
        } else if (t < 139.2) {
          // 14E: Blazing Qi palm launches General across the plaza!
          const p = seg(t, 136.0, 139.2);
          setCam(7.2 - 1.4 * p, 4.2 + 1.0 * p, 5.2 + 3.8 * p, 0, 3.8, 3.5 + 8.5 * p, 58);
        } else {
          // 14F: 1,000 invaders break & flee downhill!
          const p = seg(t, 139.2, 144.0);
          setCam(8.5 - 3.5 * p, 9.2 - 1.6 * p, 2.0 + 4.0 * p, 0, 2.6, 18.0 + 6.0 * p, 62);
        }
      }

    // =======================================================================
    // ACT IV (144.0 - 171.0s): SUNRISE REWARD DECODE -> VORTEX -> 11:47 EARTH!
    // =======================================================================
    } else if (t < 158.45) {
      // SC 15 & SC 16A: Golden Sunrise at Mount Hua Gate -> REWARD: ???? Decodes -> Cyan Vortex!
      setActiveSet(5);
      setMood({
        bg: 0xf0b878, hemi: 0xffe4bc, hemiI: 1.15, key: 0xffd284, keyI: 2.65, keyPos: [18, 16, 12],
        rim: 0xffe8a6, rimI: 1.9, warm: 0xffc852, warmI: 2.2, warmPos: [0, 5.0, 2.0],
      });
      REFS.gateDoors.left.rotation.y = -1.72;
      REFS.gateDoors.right.rotation.y = 1.72;
      REFS.bladeRanks.forEach(({ row }) => { row.position.z = 55; }); // invaders routed!
      garyMurim.root.visible = true;
      masterTom.root.visible = true;
      setFace(garyMurim, 'hero_soften');
      setFace(masterTom, 'tom_smirk');

      if (t < 149.2) {
        // 15A-15B: Flickering neon-blue REWARD: ???? DECODES into blazing gold PLUM BLOSSOM QI (100% inside 9:16 margins!)
        const decoded = t >= 146.45;
        applyBreathingPose(garyMurim, t, -1.65, 1.8, 0.22, { headPitch: -0.18, wind: 0.25 });
        applyBreathingPose(masterTom, t, 2.05, 1.4, -0.35, { headPitch: -0.12, wind: 0.25 });
        UI.updateQuestPanel(t, decoded ? 'decoded' : 'locked');
        UI.questPanel.root.position.set(0, 5.25 + 0.08 * sin(t * 2.4), 2.8);
        UI.questPanel.root.rotation.set(0, 0, 0);
        UI.questPanel.root.scale.setScalar(decoded ? 0.78 + 0.06 * pulse(t, 146.5, 0.25) : 0.74);
        if (t >= 146.45 && t < 147.0) {
          clashSpark.visible = true;
          clashSpark.position.set(0, 5.25, 2.95);
          clashSpark.scale.setScalar(1.4 * (1 - (t - 146.45) / 0.55));
        }
        const p = seg(t, 144.0, 149.2);
        setCam(0.2 - 0.2 * p, 5.05, 10.6 - 0.9 * p, 0, 5.05, 2.8, 54);
      } else if (t < 154.0) {
        // 15C: Quiet sunlit farewell bow to Master Tom!
        const p = seg(t, 149.2, 154.0);
        const bow = seg(t, 149.8, 150.9) * (1 - 0.25 * seg(t, 152.8, 154.0));
        applyBreathingPose(garyMurim, t, -1.65, 2.2, 1.28, {
          lean: 0.56 * bow, headPitch: 0.34 * bow,
          armL: [-0.88 * bow, 0.44 * bow, -0.12], elbowL: [-0.95 * bow, 0, 0],
          armR: [-0.88 * bow, -0.44 * bow, 0.12], elbowR: [-0.95 * bow, 0, 0],
        });
        applyBreathingPose(masterTom, t, 1.85, 2.2, -1.28, {
          armR: [-0.45, 0.12, 0.25], headPitch: 0.06,
        });
        setCam(0.2, 3.85, 8.4 - 1.1 * p, 0.1, 3.65, 2.2, 48);
      } else {
        // 16A (154.0-158.45s): Gary taps Logout and plunges into roaring Cyan Vortex!
        const p = seg(t, 154.0, 158.45);
        masterTom.root.visible = false;
        const plunge = seg(t, 155.4, 158.3);
        UI.vortex.root.visible = true;
        UI.vortex.root.position.set(0, 4.2, -1.8);
        UI.vortex.root.scale.setScalar(0.25 + 1.15 * seg(t, 154.0, 155.5));
        UI.vortex.disc.rotation.z = t * 4.2;
        UI.vortex.ring.rotation.z = -t * 2.8;
        applyBreathingPose(garyMurim, t, 0, 3.4 - plunge * 5.4, PI, {
          floorY: 1.4 * sin(plunge * PI),
          lean: 0.42 * plunge,
          armR: [-1.45, 0, 0.15],
          wind: 0.85,
        });
        coldPoint.color.setHex(0x22d3ee);
        coldPoint.position.set(0, 4.2, 0);
        coldPoint.intensity = 4.6;
        setCam(2.8 - 2.6 * p, 4.2, 9.2 - 4.8 * p, 0, 4.0, -1.4, 56 + 10 * plunge);
      }
    } else if (t < 159.0) {
      // 16B (SILENCE #3: 158.45-159.00s): Clean black smash-cut silence to Earth!
      setActiveSet(6);
      setMood({ bg: 0x05070c, hemi: 0x111827, hemiI: 0.15, key: 0x3b82f6, keyI: 0.2, rim: 0x1e293b, rimI: 0.2 });
      gradePass.uniforms.uBlackFade.value = 1.0;
      setCam(0, 4.0, 8.0, 0, 3.5, 0, 52);
    } else {
      // SC 16C-16D (159.0-171.0s): Earth 11:47 Dark Apartment -> Palm Flame + Cracking Pure `E` -> Red Gate Sirens -> PART 3!
      setActiveSet(6);
      const sirenPhase = seg(t, 163.6, 165.0);
      const sirenFlash = sirenPhase * (0.5 + 0.5 * sin(t * 11.5));
      setMood({
        bg: 0x0a0d16, hemi: 0x2a3652, hemiI: 0.55, key: 0x6488c4, keyI: 0.85, keyPos: [-6, 10, 8],
        rim: 0xff2236, rimI: 0.4 + 2.8 * sirenFlash,
        warm: 0xffbe38, warmI: 2.6, warmPos: [1.1, 3.9, 1.4],
        cold: 0x22d3ee, coldI: 1.2, coldPos: [-3.2, 2.6, -2.0],
      });
      REFS.rainWindowMat.emissiveIntensity = 0.2 + 3.2 * sirenFlash;

      // Blonde-haired Earth Gary wakes at 11:47!
      garyEarth.root.visible = true;
      const headTurn = seg(t, 164.8, 165.6);
      setFace(garyEarth, t < 164.8 ? 'hero_stoic' : 'gary_eyes_gold');
      applyBreathingPose(garyEarth, t, 0.2, 0.4, 0.12, {
        armR: [-1.18, -0.18, 0.26], elbowR: [-0.52, 0, 0],
        armL: [0.12, 0, -0.16],
        headYaw: -0.68 * headTurn,
        wind: 0.12,
      });

      // Golden Mount Hua Qi flame curls above his real-world palm!
      garyEarth.root.updateMatrixWorld(true);
      const rPalm = garyEarth.bones.handR.getWorldPosition(V());
      palmFlame1.visible = true;
      palmFlame1.position.copy(rPalm).add(V(0, 0.42, 0.08));
      palmFlame1.scale.setScalar(0.68 + 0.12 * sin(t * 12));

      // Pure container-less floating `E` rank seal CRACKS with golden Qi fissures at t = 161.20s!
      if (t < 164.8) {
        const crackU = seg(t, 161.20, 162.8);
        UI.rankESeal.root.visible = true;
        UI.rankESeal.root.position.set(1.55, 4.55 + 0.06 * sin(t * 3.0), 1.35);
        UI.rankESeal.root.rotation.set(0, -0.14, 0);
        UI.rankESeal.root.scale.setScalar(0.76);
        const shakeE = crackU > 0 && crackU < 0.7 ? 0.06 * sin(t * 95) : 0;
        UI.rankESeal.letter.position.set(shakeE, 0, 0);
        UI.rankESeal.cracks.forEach((cr) => {
          cr.visible = t >= 161.20;
          if (cr.visible) cr.scale.setScalar(0.35 + 0.82 * crackU);
        });
      }

      // Red Gate A-Rank Warning Crest pulses cleanly upper-right beside blazing-eyed Gary in 16D (zero cheek overlap!)
      if (t >= 164.8 && t < 168.4) {
        UI.redGateAlert.root.visible = true;
        UI.redGateAlert.root.position.set(2.15, 5.45, -0.3);
        UI.redGateAlert.root.rotation.set(0, -0.18, 0);
        UI.redGateAlert.root.scale.setScalar(0.46 + 0.03 * sin(t * 10));
        accentPoint.color.setHex(0xff1426);
        accentPoint.position.set(3.2, 5.0, 0.8);
        accentPoint.intensity = 4.6 * sirenFlash;
      }

      if (t < 164.8) {
        // 16C: 11:47 Room, Golden Palm Flame & Cracking Container-less `E` centered cleanly inside 9:16!
        const p = seg(t, 159.0, 164.8);
        setCam(0.75 - 0.25 * p, 4.35, 8.6 - 0.9 * p, 0.75, 4.25, 0.6, 54);
      } else if (t < 168.4) {
        // 16D: Gary's FULL blazing golden-eyed face left + Red Gate A-Rank Crest cleanly framed upper-right!
        const p = seg(t, 164.8, 168.4);
        setCam(0.55 + 0.20 * p, 4.65, 8.6 - 0.8 * p, 0.85, 4.55, 0.2, 54);
      } else {
        // 16D-b (168.4-171.0s): Crisp dark fade + TO BE CONTINUED — PART 3!
        const p = seg(t, 168.4, 171.0);
        garyEarth.root.visible = false;
        palmFlame1.visible = false;
        UI.part3Card.visible = true;
        UI.part3Card.position.set(0, 4.5, 1.0);
        UI.part3Card.scale.setScalar(0.92 + 0.08 * p);
        setMood({ bg: 0x05070e, hemi: 0x182032, hemiI: 0.3, key: 0xffd268, keyI: 0.4, rim: 0x22d3ee, rimI: 0.4 });
        setCam(0, 4.5, 7.2 - 0.4 * p, 0, 4.5, 1.0, 46);
      }
    }
  }

  return {
    scene,
    camera,
    CHARS,
    PROPS,
    SETS,
    REFS,
    palmFlame1,
    clashSpark,
    duelFX,
    shardRoot,
    thrownWood,
    UI,
    hemiLight,
    keyLight,
    rimLight,
    warmPoint,
    coldPoint,
    accentPoint,
    gradePass,
    windUniforms,
    applyTimeline,
  };
}
