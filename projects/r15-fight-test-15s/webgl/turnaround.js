// ============================================================================
// Character Turnaround & Expression/Grip Studio QA Presets (18 Stills)
// ============================================================================
// Renders Front, Side, Back, 3/4, Side-by-Side Build Comparison, Expressions
// (blink, angry, strain, hit), Two-Handed Hilt Grips, and Hair Spring Stress
// BEFORE animating the 15s duel!
// ============================================================================

export const TURNAROUND_SHEET_1 = [
  { id: 'blue_front',   label: 'Blue Front (Eyes Clear)' },
  { id: 'blue_side',    label: 'Blue Side (Layered Locks)' },
  { id: 'blue_back',    label: 'Blue Back (Solid Cap)' },
  { id: 'blue_34',      label: 'Blue 3/4 Upright + Rim' },
  { id: 'red_front',    label: 'Red Front (Swept + Broad)' },
  { id: 'red_side',     label: 'Red Side (High Ponytail)' },
  { id: 'red_back',     label: 'Red Back (Clasp + Tail)' },
  { id: 'red_34',       label: 'Red 3/4 Low Aggressive' },
  { id: 'compare_both', label: 'Blue Lean vs Red Broad' },
];

export const TURNAROUND_SHEET_2 = [
  { id: 'expr_blue_blink',  label: 'Blue Blink 3/4' },
  { id: 'expr_blue_angry',  label: 'Blue Angry 3/4' },
  { id: 'expr_blue_strain', label: 'Blue Strain 3/4' },
  { id: 'expr_blue_hit',    label: 'Blue Hit 3/4' },
  { id: 'expr_red_angry',   label: 'Red Angry 3/4' },
  { id: 'expr_red_strain',  label: 'Red Strain 3/4' },
  { id: 'expr_red_hit',     label: 'Red Hit 3/4' },
  { id: 'grip_blue_2h',     label: 'Blue Two-Handed Grip' },
  { id: 'grip_red_2h',      label: 'Red Two-Handed Grip' },
];

const BLUE_UPRIGHT = {
  pelvisOffset: [0, -0.14, 0],
  pelvisRot: [0.04, -0.10, 0],
  waistRot: [0.05, 0.14, 0],
  neckRot: [0, 0, 0],
  headRot: [-0.03, 0, 0],
  upperArmL: [-0.48, 0.22, -0.28],
  lowerArmL: [-1.06, 0, 0.14],
  handL: [0.10, 0, 0],
  upperArmR: [-0.74, -0.20, 0.22],
  lowerArmR: [-0.88, 0, -0.14],
  handR: [0.22, -0.14, -0.10],
};

const RED_AGGRESSIVE = {
  pelvisOffset: [0, -0.36, 0],
  pelvisRot: [0.14, 0.16, 0],
  waistRot: [0.18, -0.20, 0],
  neckRot: [-0.06, 0, 0],
  headRot: [-0.14, 0, 0],
  upperArmL: [-0.62, -0.18, -0.44],
  lowerArmL: [-1.08, 0, 0.14],
  handL: [0.10, 0, 0],
  upperArmR: [-0.84, -0.34, 0.44],
  lowerArmR: [-0.94, 0, -0.20],
  handR: [0.24, -0.12, -0.20],
};

const TWO_HAND_OVERHEAD = {
  pelvisOffset: [0, -0.22, 0],
  pelvisRot: [0.06, -0.12, 0],
  waistRot: [0.08, 0.16, 0],
  headRot: [-0.06, -0.16, 0],
  // Right hand crosses squarely in front of sternum so BOTH wrapped fists clamp cleanly on the hilt!
  upperArmR: [-1.28, 0.56, 0.24],
  lowerArmR: [-0.94, 0, -0.26],
  handR: [0.36, 0.34, -0.46],
  upperArmL: [-1.10, 0.30, -0.20],
  lowerArmL: [-0.90, 0, 0.20],
  handL: [0.10, 0, 0],
};

/**
 * Configure scene, characters, expressions, grips & studio camera for a
 * turnaround QA still. Pure stateless setup.
 */
export function applyTurnaroundPreset(presetId, { azure, crimson, camera, arena, hideVfx }) {
  if (hideVfx) hideVfx();
  azure.resetPose();
  crimson.resetPose();
  azure.root.visible = true;
  crimson.root.visible = true;
  azure.setExpression('neutral');
  crimson.setExpression('angry');

  const plantCharacter = (rig, cx, cz, yaw, spreadX, spreadZ, pose, twoHand = false) => {
    rig.root.position.set(cx, 0, cz);
    rig.root.rotation.set(0, yaw, 0);
    rig.applyFK(pose);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const toW = (lx, lz) => ({ x: cx + lx * cy + lz * sy, y: 0, z: cz - lx * sy + lz * cy });
    const fL = toW(-spreadX, spreadZ);
    const fR = toW(+spreadX, -spreadZ);
    rig.groundPelvisToFeet(fL, fR, 0.0);
    rig.solveLegIK('L', fL, { floorY: 0, footYaw: yaw - 0.10 });
    rig.solveLegIK('R', fR, { floorY: 0, footYaw: yaw + 0.14 });
    if (twoHand) rig.solveTwoHandGrip(1.0);
    rig.enforceFloorGuard(0.0);
  };

  // Hide plinth during clean turnaround inspection
  if (arena && arena.launchPlinth) arena.launchPlinth.visible = false;

  const setCam = (px, py, pz, lx, ly, lz, fov = 44) => {
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.up.set(0, 1, 0);
    camera.position.set(px, py, pz);
    camera.lookAt(lx, ly, lz);
    camera.updateMatrixWorld(true);
  };

  switch (presetId) {
    case 'blue_front':
      crimson.root.visible = false;
      plantCharacter(azure, 0, 0, 0, 0.48, 0.16, BLUE_UPRIGHT);
      setCam(0.0, 3.3, 8.6, 0.0, 3.0, 0.0, 44);
      break;
    case 'blue_side':
      crimson.root.visible = false;
      plantCharacter(azure, 0, 0, Math.PI * 0.5, 0.48, 0.18, BLUE_UPRIGHT);
      setCam(0.0, 3.3, 8.6, 0.0, 3.0, 0.0, 44);
      break;
    case 'blue_back':
      crimson.root.visible = false;
      plantCharacter(azure, 0, 0, Math.PI, 0.48, 0.16, BLUE_UPRIGHT);
      setCam(0.0, 3.4, 8.4, 0.0, 3.1, 0.0, 44);
      break;
    case 'blue_34':
      crimson.root.visible = false;
      plantCharacter(azure, 0, 0, 0.52, 0.48, 0.24, { ...BLUE_UPRIGHT, headRot: [-0.04, -0.22, 0] });
      setCam(0.0, 3.2, 8.8, 0.0, 2.9, 0.0, 44);
      break;

    case 'red_front':
      azure.root.visible = false;
      plantCharacter(crimson, 0, 0, 0, 0.62, 0.26, RED_AGGRESSIVE);
      setCam(0.0, 3.1, 8.8, 0.0, 2.8, 0.0, 44);
      break;
    case 'red_side':
      azure.root.visible = false;
      plantCharacter(crimson, 0, 0, -Math.PI * 0.5, 0.62, 0.28, RED_AGGRESSIVE);
      setCam(0.0, 3.1, 8.8, 0.0, 2.8, 0.0, 44);
      break;
    case 'red_back':
      azure.root.visible = false;
      plantCharacter(crimson, 0, 0, Math.PI, 0.62, 0.24, RED_AGGRESSIVE);
      setCam(0.0, 3.2, 8.8, 0.0, 2.9, 0.0, 44);
      break;
    case 'red_34':
      azure.root.visible = false;
      plantCharacter(crimson, 0, 0, -0.54, 0.62, 0.30, { ...RED_AGGRESSIVE, headRot: [-0.14, 0.22, 0] });
      setCam(0.0, 3.0, 9.0, 0.0, 2.7, 0.0, 44);
      break;

    case 'compare_both':
      plantCharacter(azure, -1.75, 0, 0.44, 0.46, 0.22, { ...BLUE_UPRIGHT, headRot: [-0.03, -0.22, 0] });
      plantCharacter(crimson, +1.75, 0, -0.44, 0.62, 0.32, { ...RED_AGGRESSIVE, headRot: [-0.14, 0.22, 0] });
      setCam(0.0, 3.1, 10.6, 0.0, 2.8, 0.0, 46);
      break;

    // Sheet 2: Close-up expressions + Two-Handed Hilt Grips!
    case 'expr_blue_blink':
    case 'expr_blue_angry':
    case 'expr_blue_strain':
    case 'expr_blue_hit': {
      const expr = presetId.replace('expr_blue_', '');
      crimson.root.visible = false;
      azure.setExpression(expr);
      plantCharacter(azure, 0, 0, 0.38, 0.46, 0.18, { ...BLUE_UPRIGHT, headRot: [-0.04, -0.14, 0] });
      setCam(0.0, 4.75, 4.3, 0.0, 4.55, 0.0, 40);
      break;
    }
    case 'expr_red_angry':
    case 'expr_red_strain':
    case 'expr_red_hit': {
      const expr = presetId.replace('expr_red_', '');
      azure.root.visible = false;
      crimson.setExpression(expr);
      plantCharacter(crimson, 0, 0, -0.38, 0.60, 0.26, { ...RED_AGGRESSIVE, headRot: [-0.10, 0.14, 0] });
      setCam(0.0, 4.50, 4.4, 0.0, 4.30, 0.0, 40);
      break;
    }
    case 'grip_blue_2h':
      crimson.root.visible = false;
      azure.setExpression('angry');
      plantCharacter(azure, 0, 0, 0.48, 0.50, 0.26, TWO_HAND_OVERHEAD, true);
      setCam(0.6, 3.4, 5.8, 0.2, 3.0, 0.2, 42);
      break;
    case 'grip_red_2h':
      azure.root.visible = false;
      crimson.setExpression('angry');
      plantCharacter(crimson, 0, 0, -0.48, 0.62, 0.32, {
        ...TWO_HAND_OVERHEAD,
        pelvisOffset: [0, -0.36, 0],
        waistRot: [0.16, -0.22, 0],
        headRot: [-0.12, 0.18, 0],
      }, true);
      setCam(-0.6, 3.2, 6.2, -0.1, 2.8, 0.2, 42);
      break;
  }
}
