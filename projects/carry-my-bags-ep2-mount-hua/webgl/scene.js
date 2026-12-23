// ============================================================================
// Carry My Bags — Episode 2: Mount Hua (Ultra 60 FPS Director's Cut — 113 Shots!)
// ============================================================================
// 176.0s @ 60 fps (10,560 frames) | 113 dynamic anime editorial cuts
// Features:
//   - Recreated war-armored R15 Blade Sect soldiers & armored Mount Hua guards
//   - Animated war-armored background siege armies (marching, chanting, charging!)
//   - 26-sprite reusable eye & mouth expression library (blinking, mocking laughs,
//     smirks, cold glares, battle shouts, impact winces, disbelief & horror!)
//   - Expanded story explaining why Mount Hua looks down on Prince Liu's blocked
//     meridians AND why Gary smiles & grinds because HERE he can grow stronger!
//   - True 60fps 4-move counterattack + 180Hz physical sword_clash.js clashes!
// ============================================================================
import * as THREE from 'three';
import { createR15Rig } from '../../../assets/engine/r15_rig.js';
import { solvePairedBladeClash } from '../../../assets/engine/sword_clash.js';
import { buildAllEp2Sets } from './sets.js';
import { buildSystemUI } from './system_ui.js';
import { createDuelFX, applyR15Duel60, DUEL_START_SEC, DUEL_END_SEC } from './r15_duel.js';

const { sin, cos, PI, min, max, abs } = Math;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, lo = 0, hi = 1) => min(hi, max(lo, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const seg = (t, a, b) => smooth((t - a) / max(1e-5, b - a));
const pulse = (t, c, w) => Math.exp(-(((t - c) / max(1e-4, w)) ** 2));

function setFace(rig, expr) {
  rig._curFace = expr;
}

// Natural periodic anime eye blink (115ms closed every ~3.4s)
function blinkExpr(t, openFace, blinkFace, period = 3.4, offset = 0.0) {
  const cyc = (t + offset) % period;
  return cyc > period - 0.12 ? blinkFace : openFace;
}

// Animated mocking laugh mouth open/close synced to real laughing audio!
function laughExpr(t, sneerFace, laughFace, freq = 4.6, offset = 0.0) {
  return sin(t * freq + offset) > -0.15 ? laughFace : sneerFace;
}

function plantStanding(rig, x, z, yaw, opts = {}) {
  const floorY = opts.floorY || 0.0;
  const stride = opts.stride || 0.48;
  const depth = opts.depth || 0.0;
  const cy = cos(yaw), sy = sin(yaw);
  const fL = V(x + (-stride * cy + depth * sy), floorY, z + (stride * sy + depth * cy));
  const fR = V(x + (stride * cy - depth * sy), floorY, z + (-stride * sy - depth * cy));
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

export async function createPart2Scene({ loadGLB, loadTex, shots = [] }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9ab8d8);
  const camera = new THREE.PerspectiveCamera(54, 1080 / 1920, 0.05, 240);

  const hemiLight = new THREE.HemisphereLight(0xdce8ff, 0x3b3230, 0.92);
  const keyLight = new THREE.DirectionalLight(0xffe6c2, 2.25);
  keyLight.position.set(14, 22, 16);
  const rimLight = new THREE.DirectionalLight(0xa4d2ff, 1.60);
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

  const tex = {
    bladeEmblem: loadTex('textures/icons/blade_sect_emblem.png'),
    stoneSeal: loadTex('textures/icons/plum_blossom_stone_seal.png'),
    rewardQiIcon: loadTex('textures/icons/reward_qi_carryover_icon.png'),
    redGateCrest: loadTex('textures/icons/red_gate_warning_crest.png'),
    plumCrest: loadTex('textures/icons/plum_blossom_crest.png'),
    plumPetal: loadTex('textures/vfx/plum_petal_flake.png'),
    scrollHua: loadTex('textures/decals/scroll_calligraphy_hua.png'),
  };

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
    soldier_sabre_a: await loadGLB('blade_general_sabre'),
    soldier_sabre_b: await loadGLB('blade_general_sabre'),
    guard_jian_a: await loadGLB('mount_hua_jian'),
    guard_jian_b: await loadGLB('mount_hua_jian'),
    game_capsule: await loadGLB('game_capsule'),
  };

  const { SETS, REFS } = buildAllEp2Sets(scene, { PROPS, tex });
  const UI = buildSystemUI(scene, tex);
  REFS.UI = UI;

  // Full Articulated War-Armored R15 Cast (11 Named R15 Characters!)
  const garyMurim = createR15Rig(await loadGLB('gary_murim_r15'), 'GaryMurim');
  const garyEarth = createR15Rig(await loadGLB('gary_earth_r15'), 'GaryEarth');
  const masterTom = createR15Rig(await loadGLB('master_tom_r15'), 'MasterTom');
  const bladeGeneral = createR15Rig(await loadGLB('blade_general_r15'), 'BladeGeneral');
  const elderA = createR15Rig(await loadGLB('mount_hua_elder_r15'), 'MountHuaElderA');
  const elderB = createR15Rig(await loadGLB('mount_hua_elder_r15'), 'MountHuaElderB');
  const guardA = createR15Rig(await loadGLB('mount_hua_guard_r15'), 'MountHuaGuardA');
  const guardB = createR15Rig(await loadGLB('mount_hua_guard_r15'), 'MountHuaGuardB');
  const discipleA = createR15Rig(await loadGLB('mount_hua_disciple_r15'), 'MountHuaDiscipleA');
  const discipleB = createR15Rig(await loadGLB('mount_hua_disciple_r15'), 'MountHuaDiscipleB');
  const soldierA = createR15Rig(await loadGLB('blade_soldier_r15'), 'BladeSoldierA');
  const soldierB = createR15Rig(await loadGLB('blade_soldier_r15'), 'BladeSoldierB');

  const CHARS = {
    gary_murim: garyMurim,
    gary_earth: garyEarth,
    master_tom: masterTom,
    blade_general: bladeGeneral,
    elder_a: elderA,
    elder_b: elderB,
    guard_a: guardA,
    guard_b: guardB,
    disciple_a: discipleA,
    disciple_b: discipleB,
    soldier_a: soldierA,
    soldier_b: soldierB,
  };
  for (const r of Object.values(CHARS)) {
    r.root.visible = false;
    scene.add(r.root);
  }

  garyMurim.attachWeapon('R', PROPS.mount_hua_jian);
  masterTom.attachWeapon('R', PROPS.tom_wooden_jian);
  bladeGeneral.attachWeapon('R', PROPS.blade_sabre);
  soldierA.attachWeapon('R', PROPS.soldier_sabre_a);
  soldierB.attachWeapon('R', PROPS.soldier_sabre_b);
  guardA.attachWeapon('R', PROPS.guard_jian_a);
  guardB.attachWeapon('R', PROPS.guard_jian_b);
  for (const w of [PROPS.mount_hua_jian, PROPS.tom_wooden_jian, PROPS.blade_sabre, PROPS.soldier_sabre_a, PROPS.soldier_sabre_b, PROPS.guard_jian_a, PROPS.guard_jian_b]) {
    w.visible = false;
  }

  const thrownWood = PROPS.wooden_jian;
  thrownWood.name = 'ThrownWoodenSword';
  thrownWood.visible = false;
  scene.add(thrownWood);

  // 18 spinning metallic greatsword shatter shards
  const shardRoot = new THREE.Group();
  shardRoot.name = 'ShatterShards_Root';
  const mShardSteel = new THREE.MeshStandardMaterial({
    color: 0xd8e4f0, roughness: 0.20, metalness: 0.94, emissive: 0xffb84d, emissiveIntensity: 0.72, name: 'ShardSteelMat',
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

  function setCam(ex, ey, ez, tx, ty, tz, fov = 54, roll = 0) {
    camera.position.set(ex, ey, ez);
    camera.lookAt(tx, ty, tz);
    camera.rotateZ(roll);
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }

  // Find active shot cleanly from the 113-shot editorial table (guarantees 0 mid-shot pops!)
  function getShot(t) {
    for (let i = shots.length - 1; i >= 0; i--) {
      if (t >= shots[i].start - 1e-6) {
        const sh = shots[i];
        const p = seg(t, sh.start, sh.end);
        return { id: sh.id, p, start: sh.start, end: sh.end };
      }
    }
    return { id: '01A', p: 0, start: 0, end: 1.3 };
  }

  // Animate all 182 armored war soldiers via fast merged ranks (marching bob, battle-chant raised blades, charge/retreat!)
  function animateWarArmies(t, chargeU, fleeU, chantPulse, duelClear) {
    REFS.huaRanks.forEach(({ row, armRank, phase, baseZ, baseY }) => {
      const bob = chargeU > 0.01 ? abs(sin(t * 9.5 + phase)) * 0.22 : sin(t * 2.4 + phase) * 0.03;
      row.position.set(0, baseY + bob, baseZ + chargeU * 14.5);
      row.rotation.y = 0;
      armRank.rotation.x = -0.25 - 1.15 * chantPulse - 0.55 * chargeU + 0.14 * sin(t * 6.0 + phase);
    });
    REFS.bladeRanks.forEach(({ row, armRank, phase, baseZ, baseY }) => {
      const march = (fleeU > 0.02 || t < 96.0) ? abs(sin(t * 8.2 + phase)) * 0.18 : sin(t * 2.6 + phase) * 0.04;
      row.position.set(0, baseY + march, baseZ + duelClear + fleeU * 18.0);
      row.rotation.y = fleeU > 0.08 ? 0.0 : PI;
      armRank.rotation.x = -0.30 - 1.20 * chantPulse + 0.22 * sin(t * 5.2 + phase);
    });
  }

  // =========================================================================
  // MASTER STATELESS 60 FPS TIMELINE EVALUATOR (10,560 FRAMES, 113 SHOTS!)
  // =========================================================================
  function applyTimeline(t, f = Math.round(t * 60)) {
    for (const r of Object.values(CHARS)) r.root.visible = false;
    for (const w of [PROPS.mount_hua_jian, PROPS.tom_wooden_jian, PROPS.blade_sabre, PROPS.soldier_sabre_a, PROPS.soldier_sabre_b, PROPS.guard_jian_a, PROPS.guard_jian_b]) {
      w.visible = false;
    }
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

    REFS.brazierFlames.forEach((fl, i) => {
      const s = 0.88 + 0.16 * sin(t * 14 + i * 1.7);
      fl.scale.set(0.92 + 0.08 * cos(t * 11 + i), s, 0.92 + 0.08 * sin(t * 13 + i));
    });

    const S = getShot(t);
    const { id, p } = S;

    // =======================================================================
    // ACT I (0.0 - 36.0s): EP1 CONTINUATION -> LOCKED QUEST -> GUARDS & WHY HE GRINDS -> STEPS
    // =======================================================================
    if (t < 15.0) {
      setActiveSet(1);
      setMood({
        bg: 0x9ec2e6, hemi: 0xeaf2ff, hemiI: 1.05, key: 0xffe4b8, keyI: 2.35, keyPos: [14, 24, 16],
        rim: 0x7dd3fc, rimI: 1.45, warm: 0xffb347, warmI: 1.1, warmPos: [-5.5, 4.2, -7.2],
        cold: 0x22d3ee, coldI: 2.2, coldPos: [1.8, 4.4, 1.6],
      });
      garyMurim.root.visible = true;
      masterTom.root.visible = t < 5.0;

      if (t < 5.0) {
        // SC 01 (01A-01D): 4 snappy Ep 1 continuation cuts!
        setFace(garyMurim, blinkExpr(t, t > 3.8 ? 'gary_gold_smirk' : 'gary_eyes_gold', 'gary_gold_blink', 2.8, 0.5));
        setFace(masterTom, 'master_tom_shock');
        applyBreathingPose(garyMurim, t, -1.55, 1.0, 0.28, {
          armR: [-0.72, 0.18, 0.22], elbowR: [-0.88, 0, 0], armL: [0.16, 0, -0.18], lean: 0.06, wind: 0.24,
        });
        applyBreathingPose(masterTom, t, 1.85, 0.3, -0.45, {
          armL: [-0.45, 0, -0.32], elbowL: [-0.65, 0, 0], armR: [-0.35, 0, 0.28], lean: -0.06, headYaw: -0.18,
        });
        UI.updateQuestPanel(t, 'locked');
        UI.questPanel.root.position.set(0.15, 6.75 + 0.08 * sin(t * 2.6), 0.6);
        UI.questPanel.root.rotation.set(0, 0, 0);
        UI.questPanel.root.scale.setScalar(0.64);

        if (id === '01A') setCam(0.2 - 0.3 * p, 4.65, 11.4 - 0.8 * p, 0.15, 4.65, 0.6, 54);
        else if (id === '01B') { UI.questPanel.root.visible = false; setCam(1.9 - 0.2 * p, 4.55, 5.2 - 0.6 * p, 1.85, 4.55, 0.3, 44); } // Shocked Master Tom macro!
        else if (id === '01C') { UI.questPanel.root.visible = false; setCam(-0.8 - 0.3 * p, 4.75, 6.2 - 0.9 * p, -1.55, 4.65, 1.0, 45); } // Blazing Gold Eyes macro!
        else setCam(0.15, 6.65, 7.6 - 0.8 * p, 0.15, 6.65, 0.6, 48); // Tight push on neon-blue REWARD: ????
      } else if (t < 8.4) {
        // SC 02A-02B: Trapped Quest Panel -> Gary taps locked logout & frowns
        setFace(garyMurim, id === '02A' ? 'gary_eyes_gold' : 'gary_cold_glare');
        applyBreathingPose(garyMurim, t, -2.5, 0.2, 0.45, { armR: [-0.95, 0.22, 0.12], elbowR: [-0.65, 0, 0] });
        UI.updateQuestPanel(t, 'locked');
        UI.questPanel.root.position.set(0.15, 4.35 + 0.06 * sin(t * 3.0), 2.2);
        UI.questPanel.root.rotation.set(0, 0, 0);
        UI.questPanel.root.scale.setScalar(0.76);
        if (id === '02A') setCam(0.15, 4.35, 9.5 - 0.6 * p, 0.15, 4.35, 2.2, 52);
        else setCam(-1.4, 4.35, 7.6 - 0.8 * p, -1.1, 4.35, 1.2, 50);
      } else if (t < 12.0) {
        // SC 02C-02D: Bronze Mirror Reflection Reveal (Third Prince Liu!)
        setFace(garyMurim, id === '02C' ? 'gary_disbelief' : blinkExpr(t, 'gary_cold_glare', 'gary_blink', 3.0));
        applyBreathingPose(garyMurim, t, -1.65, 2.85, -1.15, { armR: [-0.72, 0.20, 0.12], elbowR: [-0.85, 0, 0] });
        if (id === '02C') setCam(-3.9 + 0.35 * p, 4.15, 7.6 - 0.6 * p, -2.85, 3.85, 2.2, 50);
        else setCam(-2.6, 4.35, 6.2 - 0.7 * p, -1.65, 4.35, 2.85, 44); // Reaction close-up on Gary's face!
      } else {
        // SC 02E-02F: Fist Clench & Blazing Resolve
        const clench = seg(t, 12.2, 13.2);
        setFace(garyMurim, id === '02E' ? 'gary_cold_glare' : 'gary_eyes_gold');
        applyBreathingPose(garyMurim, t, 0, 1.4, 0.0, {
          armL: [-0.68 * clench, 0.18 * clench, -0.18], elbowL: [-1.15 * clench, 0, 0],
          armR: [-0.68 * clench, -0.18 * clench, 0.18], elbowR: [-1.15 * clench, 0, 0],
          lean: 0.08 * clench, crouch: 0.08 * clench, wind: 0.34,
        });
        accentPoint.color.setHex(0xffc938); accentPoint.position.set(0, 4.6, 2.4); accentPoint.intensity = 2.6 * clench;
        if (id === '02E') setCam(1.2 - 0.6 * p, 2.85, 5.2 - 0.5 * p, 0, 2.85, 1.4, 46); // Tight clenching fists insert!
        else setCam(0.4 - 0.4 * p, 4.45, 5.8 - 1.0 * p, 0, 4.45, 1.4, 44); // Golden eyes flare!
      }
    } else if (t < 27.0) {
      // SC 03 (03A-03H, 8 shots!): VERMILION COURTYARD — ARMORED GUARDS SHOVE + LAUGHING ELDERS + WHY GARY SMILES!
      setActiveSet(2);
      setMood({
        bg: 0xbad4ee, hemi: 0xf4f4ff, hemiI: 1.0, key: 0xffe8c6, keyI: 2.35, keyPos: [16, 26, 12],
        rim: 0xffcaa4, rimI: 1.25, warm: 0xffa852, warmI: 0.9, warmPos: [0, 5, -6],
      });
      garyMurim.root.visible = true;
      elderA.root.visible = true;
      elderB.root.visible = true;
      guardA.root.visible = true;
      guardB.root.visible = true;
      discipleA.root.visible = true;
      PROPS.guard_jian_a.visible = true;
      PROPS.guard_jian_b.visible = true;

      // Expressive mocking laughter on elders & armored guards!
      const isLaughTime = t >= 17.6 && t < 22.4;
      setFace(elderA, isLaughTime ? laughExpr(t, 'elder_sneer', 'elder_laugh_mock', 5.2, 0.0) : 'elder_sneer');
      setFace(elderB, isLaughTime ? laughExpr(t, 'elder_sneer', 'elder_laugh_mock', 5.2, 1.4) : 'elder_sneer');
      setFace(guardA, isLaughTime ? laughExpr(t, 'guard_scowl', 'guard_laugh_mock', 4.8, 0.6) : 'guard_scowl');
      setFace(guardB, isLaughTime ? laughExpr(t, 'guard_scowl', 'guard_laugh_mock', 4.8, 2.1) : 'guard_scowl');
      setFace(discipleA, 'disciple_mock');

      // Gary's emotional arc: wince on shove -> cold glare -> confident smirk -> golden eyes ready to grind!
      if (t < 16.3) setFace(garyMurim, 'gary_cold_glare');
      else if (t < 17.5) setFace(garyMurim, 'gary_wince_strain');
      else if (t < 21.5) setFace(garyMurim, 'gary_cold_glare');
      else if (t < 24.0) setFace(garyMurim, 'gary_calm_smirk');
      else setFace(garyMurim, 'gary_gold_smirk');

      applyBreathingPose(elderA, t, -1.65, -10.4, 0.14, { floorY: 3.6, armR: [-0.55 - 0.15 * sin(t * 7), 0.2, 0.25], headPitch: 0.18 });
      applyBreathingPose(elderB, t, 1.65, -10.4, -0.14, { floorY: 3.6, armL: [-0.45 - 0.15 * cos(t * 7), -0.2, -0.25], headPitch: 0.18 });
      applyBreathingPose(discipleA, t, 3.9, -2.6, -0.68, { armR: [-0.45, 0, 0.2] });

      const shove = seg(t, 16.0, 16.65);
      const recover = seg(t, 17.4, 19.2);
      const gX = -0.2 - 1.75 * shove + 0.45 * recover;
      const gZ = 1.6 - 0.35 * shove;

      // Armored Guard A shoves Gary hard; Armored Guard B flanks with blade drawn!
      applyBreathingPose(guardA, t, 1.55 - 0.72 * shove, 1.55, -PI * 0.5, {
        armL: [-1.32 * shove, 0, -0.14], armR: [-0.45, 0, 0.22],
        elbowL: [-0.25 + 0.2 * shove, 0, 0], lean: 0.24 * shove,
      });
      applyBreathingPose(guardB, t, -3.9, -0.8, 0.72, { armR: [-0.55, 0, 0.22], armL: [-0.3, 0, -0.18] });
      const smileTurn = seg(t, 24.8, 25.6);
      applyBreathingPose(garyMurim, t, gX, gZ, 0.55 + 0.45 * recover - 0.72 * smileTurn, {
        lean: -0.24 * shove * (1 - recover) + 0.06 * recover,
        crouch: 0.36 * shove * (1 - recover) + 0.05,
        armL: [-0.55 * shove, 0, -0.35], armR: [-0.45, 0, 0.24],
        stride: 0.52 + 0.24 * shove,
      });

      if (id === '03A') setCam(0.4 - 0.6 * p, 3.8 + 0.4 * p, 10.2 - 0.9 * p, -0.2, 4.0, -3.5, 58);
      else if (id === '03B') { const j = 0.16 * pulse(t, 16.48, 0.10) * sin(t * 78); setCam(-0.4 + j, 3.4, 7.6 - 0.8 * p, gX + 0.5, 3.3, 1.4, 54); } // Guard shove impact!
      else if (id === '03C') setCam(-0.2, 8.1, -1.4 - 0.6 * p, 0.0, 7.8, -10.4, 54); // Both mocking elders roaring with laughter on balcony!
      else if (id === '03D') setCam(-1.4, 4.35, 4.8 - 0.6 * p, 0.85, 4.25, 1.55, 46); // Armored Guard A laughing close-up!
      else if (id === '03E') setCam(gX + 2.2, 2.2, gZ + 4.4 - 0.6 * p, gX, 2.6, gZ, 50); // Low angle Gary rising from stone!
      else if (id === '03F') setCam(gX + 1.5 - 0.3 * p, 4.25, gZ + 4.2 - 0.7 * p, gX, 4.3, gZ, 44); // Gary calm smirk — "Yet Gary smiled"!
      else if (id === '03G') setCam(gX - 2.4, 3.9, gZ + 4.6 - 0.6 * p, 0, 4.2, -2.0, 56); // Wide framing Gary vs armored guards!
      else setCam(gX + 0.45 - 0.15 * p, 4.45, gZ + 4.9 - 0.5 * p, gX, 4.35, gZ, 46); // Unobstructed golden-eyed grind smile dead-center!
    } else if (t < 36.0) {
      // SC 04 (04A-04F, 6 shots): 1,000 Mist Steps & Forgotten Shrine AI 5-Petal Stone Seal!
      setActiveSet(3);
      setMood({
        bg: 0x3b486b, hemi: 0x8ea4d6, hemiI: 0.88, key: 0xffb676, keyI: 1.70, keyPos: [-12, 18, 14],
        rim: 0x90c8ff, rimI: 1.55, warm: 0xffae4a, warmI: 2.3, warmPos: [0, 3.5, -4.5],
      });
      garyMurim.root.visible = true;
      setFace(garyMurim, blinkExpr(t, 'gary_cold_glare', 'gary_blink', 3.2));
      REFS.stoneSealMat.emissiveIntensity = 0.38 + 0.65 * seg(t, 31.8, 35.6);

      if (t < 31.8) {
        const climbU = seg(t, 27.0, 31.8);
        const walkZ = 15.8 - climbU * 8.6;
        const stepY = -max(0, (walkZ - 11.4) / 1.35) * 0.48;
        applyWalkCycle(garyMurim, t, 0, walkZ, PI, 2.3, stepY, 0.12);
        if (id === '04A') setCam(5.4 - 0.9 * p, stepY + 4.4, walkZ - 5.8, 0, stepY + 3.4, walkZ, 56);
        else if (id === '04B') setCam(-2.8, stepY + 1.8, walkZ - 3.6, 0, stepY + 1.2, walkZ, 48); // Climbing boot footwork insert!
        else setCam(3.2 - 0.6 * p, stepY + 4.2, walkZ - 4.4, 0, stepY + 4.1, walkZ, 48); // Determined climber face!
      } else {
        const stopU = seg(t, 31.8, 33.4);
        const gZ = 5.4 - stopU * 1.7;
        if (stopU < 0.95) applyWalkCycle(garyMurim, t, -1.2, gZ, PI, 2.2, 0, 0.08);
        else applyBreathingPose(garyMurim, t, -1.2, 3.7, PI, { headPitch: 0.16 });
        masterTom.root.visible = true;
        setFace(masterTom, blinkExpr(t, 'tom_narrow_eyes', 'tom_blink', 3.5));
        applyBreathingPose(masterTom, t, 1.4, -2.2, -0.35, { armR: [-0.4, 0, 0.2] });
        if (id === '04D') setCam(5.4 - 0.9 * p, 5.4 - 0.4 * p, 9.6 - 0.9 * p, 0, 1.9, -0.2, 56);
        else if (id === '04E') setCam(2.4, 5.6, 3.4 - 0.4 * p, 0, 0.05, 0.2, 52); // Unobstructed hero macro on glowing AI 5-Petal Stone Seal!
        else setCam(-2.2, 4.4, 2.4 - 0.5 * p, 1.4, 4.3, -2.2, 46); // Spotting Master Tom waiting!
      }

    // =======================================================================
    // ACT II (36.0 - 87.0s): TOM SWEEP -> CATCH -> QI -> CLIFF -> COURTYARD
    // =======================================================================
    } else if (t < 46.0) {
      // SC 05 (05A-05F, 6 shots): Master Tom's Granite-Slicing Sweep!
      setActiveSet(3);
      setMood({
        bg: 0x354264, hemi: 0x8ea4d6, hemiI: 0.88, key: 0xffbe7a, keyI: 1.75, keyPos: [12, 18, 14],
        rim: 0x90d0ff, rimI: 1.55, warm: 0xffb24c, warmI: 2.2, warmPos: [-4, 3.5, -3],
      });
      garyMurim.root.visible = true;
      masterTom.root.visible = true;
      PROPS.tom_wooden_jian.visible = true;
      setFace(garyMurim, t > 42.8 ? 'gary_eyes_gold' : 'gary_cold_glare');
      setFace(masterTom, t < 42.8 ? 'tom_narrow_eyes' : 'tom_smirk');

      const sw1 = seg(t, 38.8, 39.6);
      const sw2 = seg(t, 43.0, 43.8);
      const sweepYaw = -0.6 + 1.4 * sw1 - 1.2 * sw2;
      applyBreathingPose(masterTom, t, -0.4, -1.8, 0.25 + 0.35 * sin(t * 1.6), {
        twist: sweepYaw * 0.65, armR: [-0.85 - 0.4 * sin(t * 2.4), 0.35 * sweepYaw, 0.28], elbowR: [-0.45, 0, 0], armL: [0.18, 0, -0.22],
      });
      applyBreathingPose(garyMurim, t, 0.4, 4.4, PI);
      REFS.graniteGrooves[0].material.opacity = 0.92 * seg(t, 39.25, 39.60);
      REFS.graniteGrooves[1].material.opacity = 0.92 * seg(t, 39.40, 39.75);
      REFS.graniteGrooves[2].material.opacity = 0.95 * seg(t, 43.45, 43.80);

      if (id === '05A') setCam(5.4 - 0.8 * p, 3.3, 2.2 - 0.4 * p, -0.4, 2.5, -1.2, 54);
      else if (id === '05B') setCam(-4.2 + 0.6 * p, 3.6, 1.4, -0.4, 3.0, -1.8, 50);
      else if (id === '05C') setCam(-3.6 + 0.8 * p, 1.35, 3.2 - 0.4 * p, -0.2, 0.6, 0.5, 48); // Glowing granite sword grooves macro!
      else if (id === '05D') setCam(2.8, 4.35, 0.8 - 0.4 * p, 0.4, 4.35, 4.4, 46); // Gary watching intently!
      else if (id === '05E') setCam(4.6 - 0.8 * p, 2.4, 2.6, -0.4, 1.6, -0.4, 52); // Second granite carve!
      else setCam(1.5 - 0.3 * p, 4.35, 2.2 - 0.5 * p, -0.4, 4.35, -1.8, 42); // Tom razor smirk!
    } else if (t < 58.0) {
      // SC 06 (06A-06H, 8 shots): Wooden Blade Test -> SILENCE #1 -> Barehanded Catch + Tom Hearty Laugh!
      setActiveSet(3);
      setMood({
        bg: 0x263150, hemi: 0x7c98d4, hemiI: 0.85, key: 0xdbeafe, keyI: 1.85, keyPos: [10, 20, 14],
        rim: 0x7dd3fc, rimI: 1.9, warm: 0xffa642, warmI: 2.4, warmPos: [-4.5, 3.5, -3.5],
      });
      garyMurim.root.visible = true;
      masterTom.root.visible = true;
      const flick = seg(t, 48.8, 49.4);
      const flight = seg(t, 49.15, 51.0);
      const caught = t >= 51.0;
      const catchSnap = seg(t, 51.0, 51.22);

      setFace(garyMurim, caught ? 'gary_eyes_gold' : 'gary_cold_glare');
      setFace(masterTom, t < 52.6 ? 'tom_battle' : (t < 56.2 ? laughExpr(t, 'tom_smirk', 'tom_laugh_hearty', 5.0) : 'tom_proud_smile'));

      applyBreathingPose(masterTom, t, 0, -3.2, 0.0, { armR: [-1.45 * flick, 0, 0.22], elbowR: [-0.25, 0, 0], twist: -0.42 * flick });
      applyBreathingPose(garyMurim, t, 0, 3.2, PI, {
        crouch: 0.14 * catchSnap,
        armL: [-1.26 * (0.2 + 0.8 * catchSnap), 0.34 * catchSnap, -0.22 + 0.38 * catchSnap], elbowL: [-0.62, 0, 0],
        armR: [-1.26 * (0.2 + 0.8 * catchSnap), -0.34 * catchSnap, 0.22 - 0.38 * catchSnap], elbowR: [-0.62, 0, 0],
      });

      if (t < 49.15) PROPS.tom_wooden_jian.visible = true;
      else {
        thrownWood.visible = true;
        thrownWood.position.set(0, 3.52, -4.2 + flight * 3.15);
        thrownWood.rotation.set(0, 0, caught ? 0 : flight * 10.0);
      }
      if (t >= 51.0 && t < 51.45) {
        clashSpark.visible = true; clashSpark.position.set(0, 3.52, 2.45);
        clashSpark.scale.setScalar(1.25 * (1 - (t - 51.0) / 0.45));
      }

      if (id === '06A') setCam(6.2 - 0.8 * p, 3.9, 0.2, 0, 3.6, -1.2, 54);
      else if (id === '06B') setCam(2.8, 4.2, 1.2 - 0.4 * p, 0, 4.1, -3.2, 46); // Tom cocking wooden blade!
      else if (id === '06C') setCam(5.4, 3.7, 0.6 + 1.8 * p, 0, 3.5, -0.6 + 2.4 * p, 52); // Tracking flying sword!
      else if (id === '06D') setCam(2.35 - 0.2 * p, 4.15, 2.75, 0, 4.05, 3.1, 40); // Silence #1 freeze!
      else if (id === '06E') { const j = 0.16 * pulse(t, 51.06, 0.08) * sin(t * 80); setCam(6.2 + j, 4.05, 1.4 - 0.4 * p, 0, 3.65, 2.45, 50); } // CLAP barehand catch!
      else if (id === '06F') setCam(-2.6, 4.35, 1.2, 0, 4.35, 3.2, 42); // Gary's blazing eyes!
      else if (id === '06G') setCam(1.4 - 0.3 * p, 4.4, 0.9 - 0.5 * p, 0, 4.4, -3.2, 42); // Tom barking a hearty laugh!
      else setCam(5.6, 3.9, 1.6 - 0.6 * p, 0, 3.6, 0.0, 56); // Two-shot "Now train!"
    } else if (t < 66.0) {
      // SC 07 (07A-07F, 6 shots): Breaking Blocked Meridians + Midnight Golden Qi Rings!
      setActiveSet(3);
      const glowBuild = seg(t, 58.0, 64.5);
      setMood({
        bg: 0x0e1428, hemi: 0x3e548a, hemiI: 0.72, key: 0x9ab8ff, keyI: 1.25, keyPos: [-10, 18, 12],
        rim: 0xffcc4d, rimI: 1.9 * (0.4 + 0.6 * glowBuild), warm: 0xffb838, warmI: 1.8 + 3.0 * glowBuild, warmPos: [0, 2.4, 0.2],
      });
      garyMurim.root.visible = true;
      setFace(garyMurim, t < 60.8 ? 'gary_wince_strain' : (t < 63.6 ? 'hero_cultivate' : 'gary_eyes_gold'));

      garyMurim.resetPose();
      garyMurim.root.position.set(0, 0, 0.2);
      garyMurim.bones.lowerTorso.position.y = 0.78 + 0.04 * sin(t * 2.4);
      garyMurim.bones.upperTorso.rotation.set(0.04, 0, 0);
      garyMurim.bones.upperLegL.rotation.set(-1.38, 0.68, -0.42); garyMurim.bones.lowerLegL.rotation.set(1.88, 0, 0);
      garyMurim.bones.upperLegR.rotation.set(-1.38, -0.68, 0.42); garyMurim.bones.lowerLegR.rotation.set(1.88, 0, 0);
      garyMurim.bones.upperArmL.rotation.set(-0.42, 0.22, -0.32); garyMurim.bones.lowerArmL.rotation.set(-0.92, 0, 0);
      garyMurim.bones.upperArmR.rotation.set(-0.42, -0.22, 0.32); garyMurim.bones.lowerArmR.rotation.set(-0.92, 0, 0);
      garyMurim.applyHairSpring([
        { pitch: 0.22 + 0.16 * glowBuild, yaw: 0.08 * sin(t * 3), roll: 0 },
        { pitch: 0.36 + 0.22 * glowBuild, yaw: 0.12 * sin(t * 3 - 0.6), roll: 0 },
        { pitch: 0.50 + 0.28 * glowBuild, yaw: 0.16 * sin(t * 3 - 1.2), roll: 0 },
      ]);
      REFS.stoneSealMat.emissiveIntensity = 0.5 + 2.4 * glowBuild;
      REFS.qiRings.forEach((ring, i) => {
        const u = ((t * 0.55 + i * 0.33) % 1.0);
        ring.scale.setScalar(0.65 + u * 1.65);
        ring.rotation.z = t * (i % 2 ? -0.9 : 0.9);
        ring.material.opacity = glowBuild * (1 - u) * 0.90;
      });
      if (f >= 3648 && f <= 3651) gradePass.uniforms.uImpactFlash.value = f < 3650 ? 1.0 : 2.0; // Meridian breakthrough flash!

      if (id === '07A') setCam(5.4, 3.8, 6.2 - 0.8 * p, 0, 2.0, 0.2, 54);
      else if (id === '07B') setCam(1.2, 3.0, 4.4 - 0.5 * p, 0, 2.9, 0.2, 42); // Gary gritting/straining through blocked meridians!
      else if (id === '07C') setCam(0, 5.2, 4.2, 0, 0.6, 0.2, 52); // High angle golden rings erupting from AI seal!
      else if (id === '07D') setCam(-4.6, 2.4, 4.8 - 0.6 * p, 0, 2.2, 0.2, 50);
      else if (id === '07E') setCam(0.6 - 0.6 * p, 3.05, 4.6 - 0.8 * p, 0, 2.95, 0.2, 42); // Eyes snapping open pure GOLD!
      else setCam(4.8 - 0.8 * p, 4.2, 6.8, 0, 2.2, 0.2, 56);
    } else if (t < 78.0) {
      // SC 08 (08A-08I, 9 shots!): Dawn Sword Forms -> 3-Angle Rain Cliff Posts Clashes -> Sunset Boulder Split!
      setActiveSet(4);
      garyMurim.root.visible = true;
      if (t < 69.2) {
        setMood({ bg: 0xe6a8b8, hemi: 0xffdbe8, hemiI: 1.0, key: 0xffc694, keyI: 2.25, keyPos: [16, 14, 10], rim: 0xff8cb0, rimI: 1.65 });
        REFS.cliffPosts.visible = true; REFS.boulder.group.visible = false; PROPS.mount_hua_jian.visible = true;
        setFace(garyMurim, id === '08B' ? 'gary_gold_battle_shout' : 'gary_gold_grit');
        const cyc = (t - 66.0) * 2.4;
        applyBreathingPose(garyMurim, t, -0.4 + 0.8 * sin(cyc), 3.6, 0.25 * cos(cyc), {
          twist: 0.72 * sin(cyc * 1.4), lean: 0.16, crouch: 0.22,
          armR: [-1.45 + 0.95 * sin(cyc * 2.2), 0.35 * cos(cyc * 2.2), 0.28], elbowR: [-0.35, 0, 0], armL: [-0.65, 0.35, -0.35], wind: 0.42,
        });
        if (id === '08A') setCam(4.8 - 0.9 * p, 3.6, 8.6 - 0.8 * p, 0, 3.2, 3.4, 54);
        else setCam(-3.6 + 0.8 * p, 4.1, 7.2 - 0.6 * p, 0, 3.8, 3.5, 48);
      } else if (t < 74.8) {
        setMood({ bg: 0x2a364c, hemi: 0x7c96ba, hemiI: 0.88, key: 0xb8d4f4, keyI: 1.80, keyPos: [-12, 20, 14], rim: 0x62d4ff, rimI: 1.9 });
        REFS.cliffPosts.visible = true; REFS.boulder.group.visible = false;
        masterTom.root.visible = true; PROPS.mount_hua_jian.visible = true; PROPS.tom_wooden_jian.visible = true;
        const clashWave = clamp(pulse(t, 69.55, 0.32) + pulse(t, 71.95, 0.32) + pulse(t, 73.25, 0.35));
        setFace(garyMurim, clashWave > 0.45 ? 'gary_gold_battle_shout' : 'gary_gold_grit');
        setFace(masterTom, clashWave > 0.45 ? 'tom_battle_shout' : 'tom_battle');

        applyBreathingPose(garyMurim, t, -2.2, -0.1, PI * 0.48, { floorY: 2.75, crouch: 0.18, lean: 0.14, twist: 0.25 * clashWave, armR: [-1.25, 0.2, 0.2], stride: 0.28, wind: 0.55 });
        applyBreathingPose(masterTom, t, 2.1, 0.1, -PI * 0.52, { floorY: 3.55, crouch: 0.18, lean: 0.12, twist: -0.25 * clashWave, armR: [-1.25, -0.2, 0.2], stride: 0.28, wind: 0.55 });
        const clashPt = [0.0, 6.25 + 0.35 * sin(t * 4.2), 0.05];
        solvePairedBladeClash(garyMurim, masterTom, {
          contactPos: clashPt, dirA: [0.76, 0.55, 0.14], dirB: [-0.74, -0.45, 0.18],
          lenA: 3.85, lenB: 3.55, alongA: 2.35, alongB: 2.15, blend: 0.55 + 0.45 * clashWave, twoHandA: 0.45,
        });
        if (clashWave > 0.38) {
          clashSpark.visible = true; clashSpark.position.set(...clashPt); clashSpark.scale.setScalar(0.95 * clashWave);
          accentPoint.color.setHex(0xffd24a); accentPoint.position.set(...clashPt); accentPoint.intensity = 4.6 * clashWave;
        }
        if (id === '08C') setCam(0.4 - 0.8 * p, 6.4, 9.6 - 0.6 * p, 0, 5.6, 0, 56);
        else if (id === '08D') setCam(-4.8, 7.6, 5.6 - 0.5 * p, 0.4, 6.4, 0, 48); // High angled steel clash!
        else if (id === '08E') setCam(4.8, 4.6, 5.8 - 0.5 * p, -0.4, 6.2, 0, 50); // Low upward post clash!
        else setCam(0.0, 6.8, 6.6 - 0.6 * p, 0, 6.3, 0, 44); // Tight steel sparks close-up!
      } else {
        setMood({ bg: 0xc25b48, hemi: 0xffb896, hemiI: 0.95, key: 0xff9248, keyI: 2.45, keyPos: [-16, 12, 8], rim: 0xffd268, rimI: 1.9 });
        REFS.cliffPosts.visible = false; REFS.boulder.group.visible = true;
        const strike = seg(t, 75.4, 75.82);
        const split = seg(t, 75.80, 76.9);
        setFace(garyMurim, t > 75.5 && t < 76.6 ? 'gary_gold_battle_shout' : 'gary_eyes_gold');
        applyBreathingPose(garyMurim, t, 0, 4.45 - 0.65 * strike, PI, {
          crouch: 0.24 * strike, lean: 0.22 * strike, twist: -0.48 * strike,
          armR: [-1.48 * strike, -0.15, 0.08], elbowR: [-0.12, 0, 0], armL: [0.35, 0.22, -0.22], elbowL: [-1.1, 0, 0], wind: 0.45,
        });
        if (t >= 75.5) {
          palmFlame1.visible = true; garyMurim.root.updateMatrixWorld(true);
          palmFlame1.position.copy(garyMurim.bones.handR.getWorldPosition(V()));
          palmFlame1.scale.setScalar(0.95 + 0.55 * pulse(t, 75.82, 0.14));
        }
        if (f >= 4548 && f <= 4551) gradePass.uniforms.uImpactFlash.value = f < 4550 ? 1.0 : 2.0;
        REFS.boulder.seam.material.opacity = clamp(pulse(t, 75.82, 0.35) * 1.4);
        REFS.boulder.left.position.set(-0.68 - 1.25 * split, 1.275, -0.25 * split);
        REFS.boulder.left.rotation.set(0, 0.12 * split, 0.28 * split);
        REFS.boulder.right.position.set(0.68 + 1.25 * split, 1.275, -0.25 * split);
        REFS.boulder.right.rotation.set(0, -0.12 * split, -0.28 * split);
        const jolt = 0.20 * pulse(t, 75.84, 0.12) * sin(t * 78);
        if (id === '08G') setCam(3.2, 4.2, 7.6 - 0.5 * p, 0, 3.8, 4.0, 48); // Wind-up face & glowing palm!
        else if (id === '08H') setCam(7.6 - 0.5 * p + jolt, 3.8, 7.8 - 0.4 * p, 0, 2.7, 2.9, 56); // Full-body sunset boulder impact!
        else setCam(0.2, 3.2, 7.8 - 0.6 * p, 0, 2.2, 2.2, 54); // Clean front view of both split halves!
      }
    } else if (t < 87.0) {
      // SC 09 (09A-09F, 6 shots): Courtyard Return — Armored Guards & Elders Freeze + Split Petal!
      setActiveSet(2);
      setMood({ bg: 0xb6d6f2, hemi: 0xf4f6ff, hemiI: 1.05, key: 0xffecc8, keyI: 2.35, keyPos: [14, 26, 14], rim: 0xaad8ff, rimI: 1.35 });
      garyMurim.root.visible = true;
      elderA.root.visible = true; elderB.root.visible = true;
      guardA.root.visible = true; guardB.root.visible = true;
      PROPS.mount_hua_jian.visible = true; PROPS.guard_jian_a.visible = true; PROPS.guard_jian_b.visible = true;

      const shocked = t >= 81.2;
      const terrified = t >= 84.1;
      setFace(garyMurim, 'gary_gold_smirk');
      setFace(elderA, terrified ? 'elder_terrified' : (shocked ? 'elder_shock' : laughExpr(t, 'elder_sneer', 'elder_laugh_mock', 4.8)));
      setFace(elderB, terrified ? 'elder_terrified' : (shocked ? 'elder_shock' : laughExpr(t, 'elder_sneer', 'elder_laugh_mock', 4.8, 1.2)));
      setFace(guardA, shocked ? 'guard_shock' : laughExpr(t, 'guard_scowl', 'guard_laugh_mock', 4.6));
      setFace(guardB, shocked ? 'guard_shock' : 'guard_scowl');

      const walkZ = 8.6 - seg(t, 78.0, 85.8) * 18.8;
      applyWalkCycle(garyMurim, t, 0, walkZ, PI, 2.1, 0, 0.04);
      applyBreathingPose(elderA, t, -2.35, 1.2, 0.72, { headYaw: shocked ? -0.25 : 0.1 });
      applyBreathingPose(elderB, t, 2.35, 1.2, -0.72, { headYaw: shocked ? 0.25 : -0.1 });
      applyBreathingPose(guardA, t, -3.6, 4.2, 0.85, { armR: [-0.4, 0, 0.2] });
      applyBreathingPose(guardB, t, 3.6, 4.2, -0.85, { armR: [-0.4, 0, 0.2] });

      if (t >= 82.6) {
        const sp = seg(t, 84.08, 85.8);
        REFS.splitPetal.group.visible = true;
        REFS.splitPetal.group.position.set(0, 4.35 - (t - 82.6) * 0.14, 1.6);
        REFS.splitPetal.left.position.set(-0.02 - 0.48 * sp, -0.14 * sp, 0); REFS.splitPetal.left.rotation.z = 0.48 * sp;
        REFS.splitPetal.right.position.set(0.02 + 0.48 * sp, -0.16 * sp, 0); REFS.splitPetal.right.rotation.z = -0.48 * sp;
      }

      if (id === '09A') setCam(2.8 - 0.6 * p, 3.9, walkZ - 5.2, 0, 3.8, walkZ, 50);
      else if (id === '09B') setCam(0.2, 4.3, 8.6 - 0.5 * p, -2.2, 4.2, 4.2, 48); // Guard laughing -> freezing!
      else if (id === '09C') setCam(-2.6, 4.3, walkZ - 4.4, 0, 4.2, walkZ, 44); // Gary calm gold smirk gliding past!
      else if (id === '09D') setCam(0.2, 4.25, 6.8 - 0.6 * p, 0, 4.15, 1.2, 52); // Elders frozen wide-eyed!
      else if (id === '09E') setCam(0.0, 4.25, 6.2 - 0.8 * p, 0, 4.15, 1.6, 46); // Hero AI plum petal slicing in two!
      else setCam(-1.8, 4.3, 5.8 - 0.5 * p, -2.35, 4.3, 1.2, 42); // Elder terrified jaw-drop!

    // =======================================================================
    // ACT III (87.0 - 149.0s): WAR-ARMORED 1,000 BLADES + 60FPS 4-MOVE DUEL + SHATTER!
    // =======================================================================
    } else if (t < 149.0) {
      setActiveSet(5);
      setMood({
        bg: 0x3b2a34, hemi: 0x92788a, hemiI: 0.85, key: 0xff9b62, keyI: 2.20, keyPos: [-16, 20, 14],
        rim: 0xff6244, rimI: 1.80, warm: 0xff7b28, warmI: 2.9, warmPos: [0, 4.5, -5.0],
      });

      const chargeU = seg(t, 127.2, 131.0);
      const fleeU = seg(t, 144.2, 148.8);
      const chantPulse = clamp(pulse(t, 92.4, 0.8) + pulse(t, 102.8, 0.8) + pulse(t, 127.6, 1.2));
      const duelClear = (t >= DUEL_START_SEC && t < DUEL_END_SEC) ? 8.5 : 0.0;
      animateWarArmies(t, chargeU, fleeU, chantPulse, duelClear);

      const doorOpen = seg(t, 107.6, 110.2);
      REFS.gateDoors.left.rotation.y = -doorOpen * 1.72;
      REFS.gateDoors.right.rotation.y = doorOpen * 1.72;

      if (t < 96.0) {
        // SC 10 (10A-10F, 6 shots): War Horns & 1,000 War-Armored Blade Sect March!
        bladeGeneral.root.visible = true; soldierA.root.visible = true; soldierB.root.visible = true;
        PROPS.blade_sabre.visible = true; PROPS.soldier_sabre_a.visible = true; PROPS.soldier_sabre_b.visible = true;
        setFace(bladeGeneral, 'general_arrogant');
        setFace(soldierA, 'soldier_fierce'); setFace(soldierB, 'soldier_fierce');
        applyBreathingPose(bladeGeneral, t, 0, 11.5, PI, { armR: [-0.42, 0, 0.24], wind: 0.45 });
        applyWalkCycle(soldierA, t, -2.8, 12.8 - seg(t, 87, 96) * 2.2, PI, 2.2);
        applyWalkCycle(soldierB, t + 0.35, 2.8, 12.8 - seg(t, 87, 96) * 2.2, PI, 2.2);
        if (id === '10A') setCam(10.5 - 3.0 * p, 14.5 - 2.0 * p, -4.0 + 3.0 * p, 0, 2.2, 16.5, 62);
        else if (id === '10B') setCam(-5.2, 4.6, 6.2, -2.8, 4.1, 11.8, 48); // Hero showcase of recreated war-armored Blade Soldier!
        else if (id === '10C') setCam(6.2, 5.2, 6.8 - 1.2 * p, 0, 4.4, 11.5, 52); // Armored vanguard marching!
        else if (id === '10D') setCam(-7.5 + 2.5 * p, 8.2, 8.0 + 2.0 * p, 0, 2.8, 18.5, 60); // Armored war-chant wave!
        else if (id === '10E') setCam(8.4, 4.4, -3.5, 7.6, 3.8, -6.2, 52); // Roaring dragon brazier & Mount Hua gate!
        else setCam(0.0, 6.2, 3.2 + 1.5 * p, 0, 3.6, 14.0, 58);
      } else if (t < 105.0) {
        // SC 11 (11A-11F, 6 shots): Horned General Greatsword Stone Slam & War Roar!
        bladeGeneral.root.visible = true; soldierA.root.visible = true; soldierB.root.visible = true;
        PROPS.blade_sabre.visible = true; PROPS.soldier_sabre_a.visible = true; PROPS.soldier_sabre_b.visible = true;
        const raise = seg(t, 96.4, 97.3);
        const slam = seg(t, 97.3, 97.62);
        setFace(bladeGeneral, (t > 97.4 && t < 99.6) || t > 102.2 ? 'general_roar_battle' : 'general_arrogant');
        setFace(soldierA, 'soldier_fierce'); setFace(soldierB, 'soldier_fierce');
        applyBreathingPose(bladeGeneral, t, 0, 9.8, PI, {
          crouch: 0.28 * slam, lean: -0.18 * raise + 0.34 * slam,
          armR: [-2.45 * raise + 1.55 * slam, 0.15, 0.18], elbowR: [-0.32, 0, 0], armL: [-1.15 * raise + 0.65 * slam, -0.25, -0.22], wind: 0.52,
        });
        applyBreathingPose(soldierA, t, -3.4, 11.6, PI, { armR: [-0.85 - 0.5 * chantPulse, 0, 0.22] });
        applyBreathingPose(soldierB, t, 3.4, 11.6, PI, { armR: [-0.85 - 0.5 * chantPulse, 0, 0.22] });
        if (t >= 97.58 && t < 98.25) { clashSpark.visible = true; clashSpark.position.set(0, 0.4, 7.6); clashSpark.scale.setScalar(1.65 * (1 - (t - 97.58) / 0.67)); }
        const jolt = 0.22 * pulse(t, 97.62, 0.12) * sin(t * 75);
        if (id === '11A') setCam(4.8 - 0.8 * p, 3.8, 3.8, 0, 4.0, 9.8, 52);
        else if (id === '11B') setCam(3.6 + jolt, 2.2, 4.2, 0, 1.4, 8.2, 54); // Greatsword stone slam impact!
        else if (id === '11C') setCam(-2.2 + 0.6 * p, 4.7, 5.2 - 0.5 * p, 0, 4.7, 9.8, 42); // General battle roar close-up!
        else if (id === '11D') setCam(5.2, 4.4, 5.6, -2.0, 4.1, 11.2, 50); // Armored soldiers flanking!
        else if (id === '11E') setCam(1.8 - 0.6 * p, 4.6, 4.8 - 0.4 * p, 0, 4.6, 9.8, 44); // "Break their gate!" roar!
        else setCam(0.0, 6.4, 2.4, 0, 4.0, 11.5, 58);
      } else if (t < 115.0) {
        // SC 12 (12A-12F, 6 shots): Trembling Armored Guards -> Red Gate Groans Open -> Steel Unsheathe!
        garyMurim.root.visible = true; masterTom.root.visible = true;
        guardA.root.visible = true; guardB.root.visible = true;
        discipleA.root.visible = true; discipleB.root.visible = true;
        PROPS.mount_hua_jian.visible = true; PROPS.tom_wooden_jian.visible = true;
        PROPS.guard_jian_a.visible = true; PROPS.guard_jian_b.visible = true;
        setFace(garyMurim, 'gary_gold_grit'); setFace(masterTom, 'tom_battle');
        setFace(guardA, 'guard_shock'); setFace(guardB, 'guard_shock');
        setFace(discipleA, 'disciple_shock'); setFace(discipleB, 'disciple_shock');

        const stepOut = seg(t, 109.0, 113.4);
        const heroZ = -10.8 + stepOut * 6.8;
        if (stepOut > 0.02 && stepOut < 0.96) {
          applyWalkCycle(masterTom, t, -2.05, heroZ, 0, 2.2, 0, 0.06);
          applyWalkCycle(garyMurim, t + 0.3, 2.05, heroZ, 0, 2.2, 0, 0.06);
        } else {
          applyBreathingPose(masterTom, t, -2.05, heroZ, 0, { armR: [-0.55, 0, 0.24], wind: 0.45 });
          applyBreathingPose(garyMurim, t, 2.05, heroZ, 0, { armR: [-0.55, 0, 0.24], wind: 0.45 });
        }
        applyBreathingPose(guardA, t, -4.4, -12.0, 0.14, { armR: [-0.45, 0, 0.2] });
        applyBreathingPose(guardB, t, 4.4, -12.0, -0.14, { armR: [-0.45, 0, 0.2] });
        applyBreathingPose(discipleA, t, -6.2, -13.2, 0.18);
        applyBreathingPose(discipleB, t, 6.2, -13.2, -0.18);

        if (id === '12A') setCam(0.2, 4.1, -6.8, -3.2, 4.1, -12.0, 50); // Armored guards trembling behind red doors!
        else if (id === '12B') setCam(0.0, 4.0, -3.5, 0, 4.2, -9.5, 56); // Wide red gate!
        else if (id === '12C') setCam(0.0, 3.8, -2.4 + 0.8 * p, 0, 4.0, -9.5, 54); // Massive doors groaning open!
        else if (id === '12D') setCam(2.8, 3.6, heroZ + 4.4 - 0.5 * p, 2.05, 3.8, heroZ, 44); // Gary unsheathing plum steel!
        else if (id === '12E') setCam(-2.8, 4.2, heroZ + 4.2 - 0.5 * p, -2.05, 4.2, heroZ, 44); // Master Tom stepping forward!
        else setCam(0.0, 3.5 + 0.4 * p, 4.6 - 1.2 * p, 0, 3.6, heroZ, 54); // Iconic two-shot Master Tom left, Gary right!
      } else if (t < DUEL_START_SEC) {
        // SC 13A-13C (115.0-118.8s): Multi-Fighter Steel & Armor Clashes (`solvePairedBladeClash`!)
        garyMurim.root.visible = true; masterTom.root.visible = true;
        soldierA.root.visible = true; soldierB.root.visible = true;
        PROPS.mount_hua_jian.visible = true; PROPS.tom_wooden_jian.visible = true;
        PROPS.soldier_sabre_a.visible = true; PROPS.soldier_sabre_b.visible = true;
        const cl = clamp(pulse(t, 115.25, 0.35) + pulse(t, 116.45, 0.35) + pulse(t, 117.65, 0.35));
        setFace(garyMurim, cl > 0.45 ? 'gary_gold_battle_shout' : 'gary_gold_grit');
        setFace(masterTom, 'tom_battle_shout');
        setFace(soldierA, cl > 0.45 ? 'soldier_shock_recoil' : 'soldier_fierce');
        setFace(soldierB, 'soldier_shock_recoil');

        applyBreathingPose(garyMurim, t, -1.5, 0.5, PI * 0.42, { crouch: 0.22, lean: 0.16, armR: [-1.2, 0.2, 0.2], wind: 0.55 });
        applyBreathingPose(soldierA, t, 1.8, 0.8, -PI * 0.55, { crouch: 0.20, lean: 0.16, armR: [-1.2, -0.2, 0.2], wind: 0.55 });
        applyBreathingPose(masterTom, t, -5.0, -1.4, 0.55, { armR: [-1.45, 0.3, 0.3], twist: 0.55 * sin(t * 7) });
        applyBreathingPose(soldierB, t, -2.6, -2.4, -2.4, { lean: -0.28 * sin(t * 7), armR: [-0.9, 0, 0.3] });
        const pt = [0.2, 3.65, 0.65];
        solvePairedBladeClash(garyMurim, soldierA, {
          contactPos: pt, dirA: [0.76, 0.45, 0.12], dirB: [-0.74, -0.36, 0.18],
          lenA: 3.85, lenB: 4.15, alongA: 2.25, alongB: 2.35, blend: 0.65 + 0.35 * cl, twoHandA: 0.4,
        });
        if (cl > 0.35) { clashSpark.visible = true; clashSpark.position.set(...pt); clashSpark.scale.setScalar(1.15 * cl); accentPoint.color.setHex(0xffd24a); accentPoint.position.set(...pt); accentPoint.intensity = 4.8 * cl; }
        if (id === '13A') setCam(2.6 - 0.8 * p, 3.8, 7.6 - 0.6 * p, 0.2, 3.4, 0.6, 54);
        else if (id === '13B') setCam(-4.6, 4.2, 4.2, -3.8, 3.6, -1.8, 50); // Master Tom carving armored flank!
        else setCam(-2.4 + 0.6 * p, 4.2, 5.4 - 0.6 * p, 0.2, 3.7, 0.6, 46); // Close steel clash sparks!
      } else if (t < DUEL_END_SEC) {
        // SC 13D-13H (118.80-124.00s): TRUE 60 FPS 4-MOVE R15 COUNTERATTACK!
        applyR15Duel60(t, { gary: garyMurim, enemy: soldierA, fx: duelFX, camera, gradePass, setFace });
        camera.updateProjectionMatrix();
      } else if (t < 131.0) {
        // SC 13I-13L (124.0-131.0s): Shocked Armored Guards & Defenders Roar & Charge!
        garyMurim.root.visible = true; guardA.root.visible = true; guardB.root.visible = true;
        discipleA.root.visible = true; discipleB.root.visible = true;
        PROPS.mount_hua_jian.visible = true; PROPS.guard_jian_a.visible = true; PROPS.guard_jian_b.visible = true;
        const roar = t >= 127.2;
        setFace(garyMurim, 'gary_gold_grit');
        setFace(guardA, roar ? 'disciple_roar' : 'guard_shock');
        setFace(guardB, roar ? 'disciple_roar' : 'guard_shock');
        setFace(discipleA, roar ? 'disciple_roar' : 'disciple_shock');
        setFace(discipleB, roar ? 'disciple_roar' : 'disciple_shock');
        applyBreathingPose(garyMurim, t, 0, 4.2, 0, { armR: [-0.58, 0, 0.22], wind: 0.50 });
        if (!roar) {
          applyBreathingPose(guardA, t, -2.4, -7.8, 0.14, { armR: [-0.35, 0, 0.2] });
          applyBreathingPose(guardB, t, 2.4, -7.8, -0.14, { armR: [-0.35, 0, 0.2] });
          applyBreathingPose(discipleA, t, -4.6, -9.2, 0.16);
          applyBreathingPose(discipleB, t, 4.6, -9.2, -0.16);
          if (id === '13I') setCam(0.4, 4.2, -2.2 - 0.6 * p, 0, 4.1, -7.8, 48); // Armored guards wide-eyed!
          else setCam(-3.2 + 0.8 * p, 3.8, 8.6 - 0.6 * p, 0, 3.8, 4.2, 48); // Hero low angle on Gary standing undefeated!
        } else {
          const chU = seg(t, 127.2, 131.0);
          applyWalkCycle(guardA, t, -2.6, -6.5 + chU * 9.5, 0, 3.8, 0, 0.18);
          applyWalkCycle(guardB, t + 0.25, 2.6, -6.5 + chU * 9.5, 0, 3.8, 0, 0.18);
          applyWalkCycle(discipleA, t + 0.1, -5.0, -8.5 + chU * 9.5, 0, 3.8, 0, 0.18);
          applyWalkCycle(discipleB, t + 0.35, 5.0, -8.5 + chU * 9.5, 0, 3.8, 0, 0.18);
          if (id === '13K') setCam(0.0, 4.4, 2.4, -2.2, 4.2, -3.5 + chU * 5.0, 50); // Armored guards battle roar!
          else setCam(7.2 - 2.2 * p, 5.6 - 0.8 * p, 10.6 - 1.5 * p, 0, 3.2, 1.2, 58); // Entire armored mountain charging!
        }
      } else {
        // SC 14 (131.0-149.0s, 10 shots!): General Leap -> SILENCE #2 -> 4-Frame B&W Shatter (18 Shards) -> Qi Palm Launch!
        garyMurim.root.visible = true; bladeGeneral.root.visible = true;
        const leapU = seg(t, 131.5, 136.8);
        const swingU = seg(t, 136.9, 138.35);
        const shattered = t >= 139.0;
        const shatterT = max(0, t - 139.0);
        const palmStrike = seg(t, 141.6, 142.02);
        const launchU = seg(t, 142.0, 145.2);

        setFace(garyMurim, t >= 141.5 && t < 143.2 ? 'gary_gold_battle_shout' : (shattered ? 'gary_eyes_gold' : 'gary_cold_glare'));
        setFace(bladeGeneral, shattered ? 'general_horrified_r15' : (t > 135.0 ? 'general_roar_battle' : 'general_arrogant'));

        const guardRaise = seg(t, 136.9, 138.35);
        applyBreathingPose(garyMurim, t, 0, 2.0, 0.0, {
          crouch: 0.16 * guardRaise + 0.14 * palmStrike, lean: 0.08 * guardRaise + 0.18 * palmStrike, twist: -0.45 * palmStrike,
          armL: [-2.18 * guardRaise * (1 - palmStrike) + 0.15 * palmStrike, 0.12, -0.18], elbowL: [-0.24, 0, 0],
          armR: [-1.52 * palmStrike + 0.12 * (1 - palmStrike), -0.18 * palmStrike, 0.22], elbowR: [-0.14 * palmStrike - 0.35 * (1 - palmStrike), 0, 0], wind: 0.55,
        });

        const genZ = (11.5 - leapU * 6.5) + launchU * 14.5;
        const genY = 3.8 * sin(leapU * PI) + 3.4 * sin(launchU * PI);
        applyBreathingPose(bladeGeneral, t, 0, genZ, PI, {
          floorY: genY, lean: -0.25 * (1 - swingU) + 0.38 * swingU - 1.15 * launchU,
          armR: [-2.75 + 1.65 * swingU, 0.12, 0.16], elbowR: [-0.22, 0, 0], armL: [-2.55 + 1.55 * swingU, -0.12, -0.16], wind: 0.60,
        });
        if (launchU > 0.02) bladeGeneral.root.rotation.set(-1.15 * launchU, PI, 0.45 * launchU);
        PROPS.blade_sabre.visible = !shattered;

        // Crisp 4-frame (66ms @ 60fps) B&W Manga Impact Flash on exact shatter!
        if (f >= 8340 && f <= 8343) gradePass.uniforms.uImpactFlash.value = f < 8342 ? 1.0 : 2.0;

        if (shattered && shatterT < 2.8) {
          shards.forEach((sh, idx) => {
            sh.visible = true;
            const ang = (idx / 18) * PI * 2 + 0.3;
            const spd = 2.8 + (idx % 4) * 1.4;
            const vy = 3.2 + (idx % 3) * 1.6;
            sh.position.set(cos(ang) * spd * shatterT, max(0.08, 4.35 + vy * shatterT - 4.8 * shatterT * shatterT), 3.2 + sin(ang) * spd * shatterT);
            sh.rotation.set(shatterT * (7 + idx), shatterT * (9 + idx * 0.5), shatterT * 6);
          });
        }
        if (t >= 141.4 && t < 144.8) {
          palmFlame1.visible = true; garyMurim.root.updateMatrixWorld(true);
          palmFlame1.position.copy(garyMurim.bones.handR.getWorldPosition(V()));
          palmFlame1.scale.setScalar(1.30 + 0.72 * pulse(t, 142.02, 0.22));
          accentPoint.color.setHex(0xffc436); accentPoint.position.copy(palmFlame1.position); accentPoint.intensity = 5.6 * pulse(t, 142.02, 0.45);
        }
        REFS.bladeBanners.forEach((bg, idx) => {
          const hitB = seg(t, 143.0 + idx * 0.18, 144.4 + idx * 0.18);
          bg.rotation.x = hitB * 1.38; bg.rotation.z = (idx % 2 ? 1 : -1) * hitB * 0.42;
        });

        const jolt = 0.22 * pulse(t, 139.06, 0.12) * sin(t * 82);
        if (id === '14A') setCam(5.8 - 0.8 * p, 3.2 + 2.0 * sin(leapU * PI), 6.2 - 0.8 * p, 0, 3.8 + 1.5 * sin(leapU * PI), genZ, 56);
        else if (id === '14B') setCam(-4.6, 5.2, genZ - 4.2, 0, 4.4 + genY * 0.6, genZ, 50); // Mid-air armored warlord cleave!
        else if (id === '14C') setCam(2.8, 4.3, 5.6, 0, 4.3, 2.0, 44); // Gary calm eyes looking straight up!
        else if (id === '14D') setCam(-4.4, 3.8 + 0.4 * p, 4.2, 0, 4.2, 3.2, 50); // Descending greatsword!
        else if (id === '14E') setCam(-3.4 + 0.25 * p, 4.25, 2.85, 0, 4.25, 2.85, 42); // Silence #2 freeze on bare palm!
        else if (id === '14F') setCam(8.4 - 0.6 * p + jolt, 4.45, 3.4 + 0.4 * p, 0, 4.10, 3.4, 58); // 18 steel shards shatter!
        else if (id === '14G') setCam(2.85 - 0.2 * p, 5.05, 1.05 + 0.2 * p, 0, 4.95, 5.0, 52); // Unobstructed horrified Blade General + horns dead-center!
        else if (id === '14H') setCam(7.4 - 1.2 * p, 4.2 + 0.8 * p, 5.2 + 3.4 * p, 0, 3.8, 3.5 + 8.0 * p, 58); // Blazing Qi palm launches General!
        else if (id === '14I') setCam(-6.8, 3.6, 11.2, 0, 3.2, 13.0, 56); // General crashing through banners!
        else setCam(8.5 - 3.2 * p, 9.2 - 1.5 * p, 2.0 + 3.8 * p, 0, 2.6, 18.0 + 6.0 * p, 62); // 1,000 armored invaders fleeing!
      }

    // =======================================================================
    // ACT IV (149.0 - 176.0s): SUNRISE DECODE -> VORTEX -> 11:47 SHATTERING E -> PART 3!
    // =======================================================================
    } else if (t < 163.45) {
      setActiveSet(5);
      setMood({
        bg: 0xf0b878, hemi: 0xffe4bc, hemiI: 1.15, key: 0xffd284, keyI: 2.65, keyPos: [18, 16, 12],
        rim: 0xffe8a6, rimI: 1.9, warm: 0xffc852, warmI: 2.2, warmPos: [0, 5.0, 2.0],
      });
      REFS.gateDoors.left.rotation.y = -1.72; REFS.gateDoors.right.rotation.y = 1.72;
      REFS.bladeRanks.forEach(({ row }) => { row.position.z = 55; });
      garyMurim.root.visible = true;
      masterTom.root.visible = t < 159.0;

      if (t < 153.4) {
        const decoded = t >= 151.45;
        setFace(garyMurim, decoded ? 'gary_gold_smirk' : 'gary_eyes_gold');
        setFace(masterTom, 'tom_proud_smile');
        applyBreathingPose(garyMurim, t, -1.65, 1.8, 0.22, { headPitch: -0.18, wind: 0.25 });
        applyBreathingPose(masterTom, t, 2.05, 1.4, -0.35, { headPitch: -0.12, wind: 0.25 });
        UI.updateQuestPanel(t, decoded ? 'decoded' : 'locked');
        UI.questPanel.root.position.set(0, 5.25 + 0.08 * sin(t * 2.4), 2.8);
        UI.questPanel.root.rotation.set(0, 0, 0);
        UI.questPanel.root.scale.setScalar(decoded ? 0.78 + 0.06 * pulse(t, 151.5, 0.25) : 0.74);
        if (t >= 151.45 && t < 152.05) { clashSpark.visible = true; clashSpark.position.set(0, 5.25, 2.95); clashSpark.scale.setScalar(1.45 * (1 - (t - 151.45) / 0.6)); }
        if (id === '15A') setCam(0.4, 5.2, 11.4 - 0.6 * p, 0, 5.1, 2.8, 56);
        else if (id === '15B') setCam(0.0, 5.25, 10.2 - 0.5 * p, 0, 5.25, 2.8, 52);
        else setCam(0.0, 5.25, 9.8 - 0.6 * p, 0, 5.25, 2.8, 52); // Golden AI Qi Core decode reveal!
      } else if (t < 159.0) {
        setFace(garyMurim, blinkExpr(t, 'hero_soften', 'gary_blink', 3.4));
        setFace(masterTom, blinkExpr(t, 'tom_proud_smile', 'tom_blink', 3.4, 1.0));
        const bow = seg(t, 154.0, 155.2) * (1 - 0.22 * seg(t, 157.8, 159.0));
        applyBreathingPose(garyMurim, t, -1.65, 2.2, 1.28, {
          lean: 0.56 * bow, headPitch: 0.34 * bow,
          armL: [-0.88 * bow, 0.44 * bow, -0.12], elbowL: [-0.95 * bow, 0, 0],
          armR: [-0.88 * bow, -0.44 * bow, 0.12], elbowR: [-0.95 * bow, 0, 0],
        });
        applyBreathingPose(masterTom, t, 1.85, 2.2, -1.28, { armR: [-0.45, 0.12, 0.25], headPitch: 0.06 });
        if (id === '15D') setCam(0.2, 3.85, 8.6 - 0.6 * p, 0.1, 3.65, 2.2, 48); // Deep martial bow!
        else if (id === '15E') setCam(-0.8, 4.35, 5.6 - 0.4 * p, 1.85, 4.35, 2.2, 42); // Proud smiling Master Tom close-up!
        else setCam(0.2, 4.0, 8.8 - 0.5 * p, 0.1, 3.8, 2.2, 50);
      } else {
        // SC 16A-16C (159.0-163.45s): Cyan Vortex Plunge!
        setFace(garyMurim, 'gary_eyes_gold');
        const plunge = seg(t, 160.4, 163.3);
        UI.vortex.root.visible = true; UI.vortex.root.position.set(0, 4.2, -1.8);
        UI.vortex.root.scale.setScalar(0.25 + 1.15 * seg(t, 159.0, 160.5));
        UI.vortex.disc.rotation.z = t * 4.4; UI.vortex.ring.rotation.z = -t * 3.0;
        applyBreathingPose(garyMurim, t, 0, 3.4 - plunge * 5.4, PI, { floorY: 1.4 * sin(plunge * PI), lean: 0.42 * plunge, armR: [-1.45, 0, 0.15], wind: 0.85 });
        coldPoint.color.setHex(0x22d3ee); coldPoint.position.set(0, 4.2, 0); coldPoint.intensity = 4.6;
        if (id === '16A') setCam(2.8 - 0.8 * p, 4.2, 9.2 - 1.2 * p, 0, 4.0, -1.4, 56);
        else if (id === '16B') setCam(1.2 - 0.8 * p, 4.3, 7.2 - 1.6 * p, 0, 4.1, -1.6, 58);
        else setCam(0.2, 4.2, 5.2 - 1.6 * p, 0, 4.2, -1.8, 62 + 6 * p);
      }
    } else if (t < 164.0) {
      // 16D (SILENCE #3: 163.45-164.00s): Clean black smash cut to Earth!
      setActiveSet(6);
      setMood({ bg: 0x05070c, hemi: 0x111827, hemiI: 0.15, key: 0x3b82f6, keyI: 0.2, rim: 0x1e293b, rimI: 0.2 });
      gradePass.uniforms.uBlackFade.value = 1.0;
      setCam(0, 4.0, 8.0, 0, 3.5, 0, 52);
    } else {
      // SC 16E-16H (164.0-176.0s): 11:47 Dark Room -> Palm Flame -> Shattering Pure `E` -> Red Gate -> PART 3!
      setActiveSet(6);
      const sirenPhase = seg(t, 168.4, 169.6);
      const sirenFlash = sirenPhase * (0.5 + 0.5 * sin(t * 11.5));
      setMood({
        bg: 0x0a0d16, hemi: 0x2a3652, hemiI: 0.55, key: 0x6488c4, keyI: 0.85, keyPos: [-6, 10, 8],
        rim: 0xff2236, rimI: 0.4 + 2.8 * sirenFlash,
        warm: 0xffbe38, warmI: 2.6, warmPos: [1.1, 3.9, 1.4],
        cold: 0x22d3ee, coldI: 1.2, coldPos: [-3.2, 2.6, -2.0],
      });
      REFS.rainWindowMat.emissiveIntensity = 0.2 + 3.2 * sirenFlash;

      garyEarth.root.visible = t < 173.2;
      const headTurn = seg(t, 169.4, 170.2);
      setFace(garyEarth, t < 169.4 ? blinkExpr(t, 'gary_cold_glare', 'gary_blink', 3.0) : (t > 171.6 ? 'gary_gold_smirk' : 'gary_eyes_gold'));
      applyBreathingPose(garyEarth, t, 0.2, 0.4, 0.12, {
        armR: [-1.18, -0.18, 0.26], elbowR: [-0.52, 0, 0], armL: [0.12, 0, -0.16], headYaw: -0.68 * headTurn, wind: 0.12,
      });

      garyEarth.root.updateMatrixWorld(true);
      const rPalm = garyEarth.bones.handR.getWorldPosition(V());
      palmFlame1.visible = t < 173.2;
      palmFlame1.position.copy(rPalm).add(V(0, 0.42, 0.08));
      palmFlame1.scale.setScalar(0.68 + 0.12 * sin(t * 12));

      if (t < 169.4) {
        const crackU = seg(t, 166.20, 167.8);
        UI.rankESeal.root.visible = true;
        UI.rankESeal.root.position.set(1.55, 4.55 + 0.06 * sin(t * 3.0), 1.35);
        UI.rankESeal.root.rotation.set(0, -0.14, 0);
        UI.rankESeal.root.scale.setScalar(0.76);
        UI.rankESeal.letter.position.set(crackU > 0 && crackU < 0.7 ? 0.06 * sin(t * 95) : 0, 0, 0);
        UI.rankESeal.cracks.forEach((cr) => { cr.visible = t >= 166.20; if (cr.visible) cr.scale.setScalar(0.35 + 0.85 * crackU); });
      }
      if (t >= 169.4 && t < 173.2) {
        UI.redGateAlert.root.visible = true;
        UI.redGateAlert.root.position.set(2.15, 5.45, -0.3);
        UI.redGateAlert.root.rotation.set(0, -0.18, 0);
        UI.redGateAlert.root.scale.setScalar(0.46 + 0.03 * sin(t * 10));
        accentPoint.color.setHex(0xff1426); accentPoint.position.set(3.2, 5.0, 0.8); accentPoint.intensity = 4.6 * sirenFlash;
      }

      if (id === '16E') setCam(0.75 - 0.2 * p, 4.35, 8.6 - 0.6 * p, 0.75, 4.25, 0.6, 54);
      else if (id === '16F') setCam(0.95, 4.45, 7.6 - 0.6 * p, 0.95, 4.40, 0.9, 50); // Shattering pure container-less E!
      else if (id === '16G') setCam(0.55 + 0.20 * p, 4.65, 8.6 - 0.7 * p, 0.85, 4.55, 0.2, 54); // Blazing eyes + Red Gate crest!
      else {
        UI.part3Card.visible = true;
        UI.part3Card.position.set(0, 4.5, 1.0);
        UI.part3Card.scale.setScalar(0.92 + 0.08 * p);
        setMood({ bg: 0x05070e, hemi: 0x182032, hemiI: 0.3, key: 0xffd268, keyI: 0.4, rim: 0x22d3ee, rimI: 0.4 });
        setCam(0, 4.5, 7.2 - 0.4 * p, 0, 4.5, 1.0, 46);
      }
    }
  }

  return {
    scene, camera, CHARS, PROPS, SETS, REFS,
    palmFlame1, clashSpark, duelFX, shardRoot, thrownWood, UI,
    hemiLight, keyLight, rimLight, warmPoint, coldPoint, accentPoint,
    gradePass, windUniforms, applyTimeline,
  };
}
