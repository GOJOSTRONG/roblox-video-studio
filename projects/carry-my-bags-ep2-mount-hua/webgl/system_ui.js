// ============================================================================
// Native 3D Extruded Typography & AI-Icon System HUD Panels (Full Native FPS!)
// ============================================================================
// Zero 15fps Canvas2D quantization! Every panel uses high-res AI icon meshes
// + native Blender extruded 3D LilitaOne typography (`userData.typeLine`) with
// real-time 30fps neon-cyan/deep-blue emission flickering, container-less pure
// cracking `E` rank seal, Red Gate alert crest, and Part 3 title card!
// ============================================================================
import * as THREE from 'three';

function typeNode(name, label, width, height, colorArr, power, x = 0, y = 0, z = 0.04) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, y, z);
  g.userData.typeLine = { label, width, height, color: colorArr, power };
  return g;
}

function glowMat(hex, opacity = 0.92, power = 1.8, name = 'GlowMat') {
  const m = new THREE.MeshStandardMaterial({
    color: hex,
    emissive: hex,
    emissiveIntensity: power,
    roughness: 0.25,
    metalness: 0.1,
    transparent: opacity < 0.99,
    opacity,
    side: THREE.DoubleSide,
    name,
  });
  m.userData.shader = 'flat';
  return m;
}

export function buildSystemUI(scene, tex) {
  const ui = {};

  // =========================================================================
  // 1. TRAPPED QUEST PANEL (Portrait-Safe 9:16 Dimensions — Zero Edge Clip!)
  // =========================================================================
  const qp = new THREE.Group();
  qp.name = 'QuestPanel_Root';
  const mBacking = new THREE.MeshStandardMaterial({
    color: 0x040b18,
    emissive: 0x030c1e,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.35,
    transparent: true,
    opacity: 0.90,
    name: 'QuestPanelGlass',
  });
  const backing = new THREE.Mesh(new THREE.BoxGeometry(3.65, 3.45, 0.08), mBacking);
  backing.name = 'QuestPanelBacking';
  qp.add(backing);

  // Glowing perimeter rails (flicker cyan <-> deep blue in Sc 01-02, turn gold in Sc 15!)
  const mBorder = glowMat(0x22d3ee, 0.96, 2.8, 'QuestBorderMat');
  const bTop = new THREE.Mesh(new THREE.BoxGeometry(3.77, 0.09, 0.11), mBorder);
  bTop.position.set(0, 1.74, 0); bTop.name = 'BorderTop'; qp.add(bTop);
  const bBot = new THREE.Mesh(new THREE.BoxGeometry(3.77, 0.09, 0.11), mBorder);
  bBot.position.set(0, -1.74, 0); bBot.name = 'BorderBot'; qp.add(bBot);
  const bL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 3.56, 0.11), mBorder);
  bL.position.set(-1.84, 0, 0); bL.name = 'BorderL'; qp.add(bL);
  const bR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 3.56, 0.11), mBorder);
  bR.position.set(1.84, 0, 0); bR.name = 'BorderR'; qp.add(bR);

  // Header & Quest objective (sleek 9:16 margins — 100% readable!)
  qp.add(typeNode('QP_Title', 'SYSTEM QUEST', 3.05, 0.31, [0.35, 0.94, 1.0], 2.5, 0, 1.32, 0.06));
  qp.add(typeNode('QP_Goal', 'SURVIVE MOUNT HUA', 3.15, 0.25, [0.92, 0.96, 1.0], 1.4, 0, 0.84, 0.06));

  // --- LOCKED MODE GROUP (Sc 01-02: Ep 1 Finale Continuation!) ---
  const lockedGrp = new THREE.Group();
  lockedGrp.name = 'QP_LockedState';
  lockedGrp.add(typeNode('QP_LogoutLocked', 'X LOGOUT: LOCKED', 3.05, 0.27, [1.0, 0.18, 0.24], 3.2, 0, 0.30, 0.06));
  lockedGrp.add(typeNode('QP_RewardLabel', 'REWARD:', 1.95, 0.24, [0.76, 0.92, 1.0], 1.6, 0, -0.22, 0.06));

  // Dual-layer alternating 30fps BLAZING NEON-CYAN <-> DEEP ELECTRIC BLUE "????" on dark obsidian!
  const qMarksCyan = typeNode('QP_QMarks_Cyan', '????', 2.45, 0.72, [0.02, 0.96, 1.0], 5.2, 0, -0.96, 0.08);
  const qMarksBlue = typeNode('QP_QMarks_Blue', '????', 2.45, 0.72, [0.06, 0.28, 1.0], 5.4, 0.03, -0.96, 0.075);
  lockedGrp.add(qMarksCyan);
  lockedGrp.add(qMarksBlue);

  // Subtle dark-blue thin glow underline (NO opaque box washing out the neon ????)
  const mRewardBar = glowMat(0x0ea5e9, 0.85, 3.2, 'RewardFlickerHalo');
  const rewardHalo = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.06, 0.04), mRewardBar);
  rewardHalo.position.set(0, -1.44, 0.06);
  rewardHalo.name = 'RewardFlickerPlane';
  lockedGrp.add(rewardHalo);
  qp.add(lockedGrp);

  // --- DECODED GOLD MODE GROUP (Sc 15 Payoff: AI Plum-Blossom Qi Core Centered!) ---
  const decodedGrp = new THREE.Group();
  decodedGrp.name = 'QP_DecodedState';
  decodedGrp.add(typeNode('QP_LogoutUnlocked', 'LOGOUT: UNLOCKED', 3.15, 0.27, [1.0, 0.84, 0.24], 3.4, 0, 0.36, 0.06));
  // AI-generated Decoded Plum-Blossom Qi Core Icon centered prominently!
  const mQiIcon = new THREE.MeshStandardMaterial({
    map: tex.rewardQiIcon,
    color: 0xffffff,
    emissive: 0xffffff,
    emissiveIntensity: 1.15,
    transparent: true,
    roughness: 0.2,
    name: 'RewardQiIconMat',
  });
  mQiIcon.userData.shader = 'panel';
  const qiIconMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.12), mQiIcon);
  qiIconMesh.position.set(0, -0.34, 0.07);
  qiIconMesh.name = 'RewardQiIconMesh';
  decodedGrp.add(qiIconMesh);
  decodedGrp.add(typeNode('QP_DecodedTitle', 'PLUM BLOSSOM QI', 3.05, 0.25, [1.0, 0.84, 0.28], 3.2, 0, -1.08, 0.07));
  decodedGrp.add(typeNode('QP_DecodedSub', 'REAL-WORLD CARRYOVER', 3.10, 0.20, [0.36, 0.94, 1.0], 2.4, 0, -1.42, 0.07));
  decodedGrp.visible = false;
  qp.add(decodedGrp);

  qp.visible = false;
  scene.add(qp);
  ui.questPanel = {
    root: qp,
    borderMat: mBorder,
    rewardHaloMat: mRewardBar,
    lockedGrp,
    decodedGrp,
    qMarksCyan,
    qMarksBlue,
    qiIconMesh,
  };

  // =========================================================================
  // 2. PURE CONTAINER-LESS CRACKING `E` RANK SEAL (Sc 16 Earth 11:47!)
  // =========================================================================
  const eRoot = new THREE.Group();
  eRoot.name = 'PureRankE_Root';
  // ZERO box/card container — pure floating 3D metallic-slate letter `E` so golden cracks POP!
  const eLetter = typeNode('PureRankE_Letter', 'E', 1.6, 1.45, [0.42, 0.48, 0.58], 0.85, 0, 0, 0);
  eRoot.add(eLetter);
  // 6 blazing golden fracture shards / lightning cracks bursting across the E at t=161.20s!
  const mCrack = glowMat(0xffd244, 0.96, 4.8, 'RankECrackMat');
  const cracks = [];
  const crackSpecs = [
    [-0.18, 0.22, 0.62, 0.95], [0.14, -0.14, -0.48, 0.85],
    [-0.08, -0.32, 0.82, 0.72], [0.24, 0.36, -0.76, 0.78],
    [0.02, 0.04, 0.18, 1.15], [-0.30, -0.02, -1.08, 0.68],
  ];
  crackSpecs.forEach(([cx, cy, rz, len], i) => {
    const cr = new THREE.Mesh(new THREE.BoxGeometry(0.055, len, 0.06), mCrack);
    cr.position.set(cx, cy, 0.06);
    cr.rotation.z = rz;
    cr.name = `RankECrack_${i}`;
    cr.visible = false;
    eRoot.add(cr);
    cracks.push(cr);
  });
  eRoot.visible = false;
  scene.add(eRoot);
  ui.rankESeal = { root: eRoot, letter: eLetter, cracks, crackMat: mCrack };

  // =========================================================================
  // 3. A-RANK RED GATE WARNING CREST (Sc 16 164.8s Window Sirens!)
  // =========================================================================
  const rg = new THREE.Group();
  rg.name = 'RedGateWarning_Root';
  const mRedCrest = new THREE.MeshStandardMaterial({
    map: tex.redGateCrest,
    color: 0xffffff,
    emissive: 0xff2836,
    emissiveIntensity: 1.8,
    transparent: true,
    roughness: 0.25,
    name: 'RedGateCrestMat',
  });
  mRedCrest.userData.shader = 'panel';
  const rgIcon = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), mRedCrest);
  rgIcon.position.set(0, 0.55, 0);
  rgIcon.name = 'RedGateCrestIcon';
  rg.add(rgIcon);
  rg.add(typeNode('RG_Label', 'RED GATE — RANK A', 3.4, 0.36, [1.0, 0.18, 0.24], 4.2, 0, -0.92, 0.05));
  rg.visible = false;
  scene.add(rg);
  ui.redGateAlert = { root: rg, icon: rgIcon, mat: mRedCrest };

  // =========================================================================
  // 4. TO BE CONTINUED — PART 3 TITLE CARD (Sc 16 168.4–171.0s)
  // =========================================================================
  const p3 = new THREE.Group();
  p3.name = 'Part3Card_Root';
  p3.add(typeNode('P3_Sub', 'TO BE CONTINUED', 3.4, 0.36, [0.92, 0.96, 1.0], 2.4, 0, 0.42, 0));
  p3.add(typeNode('P3_Main', 'PART 3', 3.0, 0.92, [1.0, 0.78, 0.24], 4.2, 0, -0.34, 0));
  p3.visible = false;
  scene.add(p3);
  ui.part3Card = p3;

  // =========================================================================
  // 5. CYAN DIMENSIONAL LOGOUT VORTEX PORTAL (Sc 16 154–158.45s)
  // =========================================================================
  const vRoot = new THREE.Group();
  vRoot.name = 'CyanVortex_Root';
  const mVortex = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x18b8ff,
    emissiveIntensity: 2.8,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    name: 'CyanVortexMat',
  });
  mVortex.userData.shader = 'gate';
  const vDisc = new THREE.Mesh(new THREE.CircleGeometry(4.4, 48), mVortex);
  vDisc.name = 'CyanVortexDisc';
  vRoot.add(vDisc);
  const vRing = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.18, 12, 48), glowMat(0x52ecff, 0.95, 3.8, 'VortexRimMat'));
  vRing.name = 'CyanVortexRim';
  vRoot.add(vRing);
  vRoot.visible = false;
  scene.add(vRoot);
  ui.vortex = { root: vRoot, disc: vDisc, ring: vRing };

  /**
   * Stateless full-30fps Quest Panel neon-cyan <-> deep-blue electrical flicker updater!
   */
  ui.updateQuestPanel = (t, mode = 'locked') => {
    qp.visible = true;
    if (mode === 'locked') {
      lockedGrp.visible = true;
      decodedGrp.visible = false;
      // Full native 30fps neon-cyan (#22d3ee) <-> electric deep-blue (#1d4ed8) flicker!
      const flick = 0.5 + 0.5 * Math.sin(t * 28.0 + 0.7 * Math.sin(t * 63.0));
      const isCyan = flick > 0.46;
      qMarksCyan.visible = isCyan;
      qMarksBlue.visible = !isCyan;
      // Subtle glitch micro-offset on electric transitions
      const jitterX = (flick > 0.42 && flick < 0.54) ? 0.045 * Math.sin(t * 140.0) : 0.0;
      qMarksCyan.position.x = jitterX;
      qMarksBlue.position.x = -jitterX;
      mBorder.color.setRGB(0.08 + 0.08 * flick, 0.36 + 0.50 * flick, 0.98);
      mBorder.emissive.copy(mBorder.color);
      mBorder.emissiveIntensity = 2.4 + 1.4 * flick;
      mRewardBar.color.copy(mBorder.color);
      mRewardBar.emissive.copy(mBorder.color);
      mRewardBar.opacity = 0.32 + 0.30 * flick;
    } else {
      lockedGrp.visible = false;
      decodedGrp.visible = true;
      const pulse = 0.5 + 0.5 * Math.sin(t * 6.5);
      mBorder.color.setRGB(1.0, 0.78 + 0.10 * pulse, 0.24);
      mBorder.emissive.copy(mBorder.color);
      mBorder.emissiveIntensity = 3.2 + 0.8 * pulse;
      qiIconMesh.rotation.z = Math.sin(t * 2.2) * 0.08;
    }
  };

  return ui;
}
