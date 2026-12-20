// Articulated Multi-Part Beveled 3D Ginger Tabby Cat ("Milo")
// Built for expressive emotional close-ups: independent head tilt, perk/droop ears,
// 3-segment lag tail, 4 articulated paws, breathing chest, neck/mouth red scarf mounts,
// and crisp 512x512 modular face expression swaps!

import * as THREE from 'three';
import { breathe, clamp, deg, lerp } from './anim_engine.js';

function makeRoundedBox(w, h, d, r = 0.08) {
  const shape = new THREE.Shape();
  const hw = w / 2 - r, hh = h / 2 - r;
  shape.moveTo(-hw, -hh - r);
  shape.lineTo(hw, -hh - r);
  shape.quadraticCurveTo(hw + r, -hh - r, hw + r, -hh);
  shape.lineTo(hw + r, hh);
  shape.quadraticCurveTo(hw + r, hh + r, hw, hh + r);
  shape.lineTo(-hw, hh + r);
  shape.quadraticCurveTo(-hw - r, hh + r, -hw - r, hh);
  shape.lineTo(-hw - r, -hh);
  shape.quadraticCurveTo(-hw - r, -hh - r, -hw, -hh - r);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, d - r * 2),
    bevelEnabled: true,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

export class CatRig3D {
  constructor(texLoader, faceBaseUrl, furTex, scarfTex) {
    this.root = new THREE.Group();
    this.faceCache = new Map();
    this.texLoader = texLoader;
    this.faceBaseUrl = faceBaseUrl;
    this.curFace = '';

    this.furMat = new THREE.MeshStandardMaterial({
      map: furTex,
      color: '#f5a152',
      roughness: 0.78,
      metalness: 0.02,
    });
    this.creamMat = new THREE.MeshStandardMaterial({
      color: '#fae6cc',
      roughness: 0.82,
    });
    this.pinkInnerMat = new THREE.MeshStandardMaterial({
      color: '#f2a4b0',
      roughness: 0.72,
    });
    this.scarfMat = new THREE.MeshStandardMaterial({
      map: scarfTex,
      color: '#df3140',
      roughness: 0.88,
      metalness: 0.0,
    });
    this.collarMat = new THREE.MeshStandardMaterial({ color: '#4c2c1d', roughness: 0.55 });
    this.tagMat = new THREE.MeshStandardMaterial({ color: '#f2c14e', roughness: 0.28, metalness: 0.75 });

    // Body pivot (controls sit / walk / crouch / curl height & pitch)
    this.bodyPivot = new THREE.Group();
    this.bodyPivot.position.set(0, 0.52, 0);
    this.root.add(this.bodyPivot);

    // Torso (beveled chunky-cute cat body)
    this.torso = new THREE.Mesh(makeRoundedBox(0.76, 0.62, 1.06, 0.12), this.furMat);
    this.torso.castShadow = true;
    this.torso.receiveShadow = true;
    this.bodyPivot.add(this.torso);

    // Soft cream chest fluff bib
    const chestFluff = new THREE.Mesh(makeRoundedBox(0.50, 0.42, 0.24, 0.09), this.creamMat);
    chestFluff.position.set(0, -0.06, 0.48);
    chestFluff.castShadow = true;
    this.bodyPivot.add(chestFluff);

    // Tiny leather collar + golden name tag
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 10, 24), this.collarMat);
    collar.rotation.x = Math.PI / 2 - 0.18;
    collar.position.set(0, 0.20, 0.36);
    this.bodyPivot.add(collar);
    const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.025, 16), this.tagMat);
    tag.rotation.x = Math.PI / 2;
    tag.position.set(0, 0.12, 0.68);
    this.bodyPivot.add(tag);

    // Wrapped Neck Scarf (visible when Arthur wraps his red scarf around Milo in b05/pause1/b06!)
    this.neckScarf = new THREE.Group();
    const wrapRing = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.12, 14, 28), this.scarfMat);
    wrapRing.rotation.x = Math.PI / 2 - 0.12;
    wrapRing.castShadow = true;
    this.neckScarf.add(wrapRing);
    const wrapTail1 = new THREE.Mesh(makeRoundedBox(0.24, 0.46, 0.09, 0.03), this.scarfMat);
    wrapTail1.position.set(0.18, -0.22, 0.36);
    wrapTail1.rotation.z = deg(-14);
    wrapTail1.castShadow = true;
    this.neckScarf.add(wrapTail1);
    const wrapTail2 = new THREE.Mesh(makeRoundedBox(0.22, 0.36, 0.08, 0.03), this.scarfMat);
    wrapTail2.position.set(-0.08, -0.20, 0.38);
    wrapTail2.rotation.z = deg(16);
    wrapTail2.castShadow = true;
    this.neckScarf.add(wrapTail2);
    this.neckScarf.position.set(0, 0.22, 0.32);
    this.neckScarf.visible = false;
    this.bodyPivot.add(this.neckScarf);

    // Articulated Head Pivot
    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, 0.38, 0.44);
    this.bodyPivot.add(this.headPivot);

    const headBox = new THREE.Mesh(makeRoundedBox(0.86, 0.74, 0.76, 0.13), this.furMat);
    headBox.position.set(0, 0.24, 0.08);
    headBox.castShadow = true;
    headBox.receiveShadow = true;
    this.headPivot.add(headBox);

    // Front Face Plane (swappable 512x512 emotional face textures)
    this.faceMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.62,
      metalness: 0.0,
    });
    this.facePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.66), this.faceMat);
    this.facePlane.position.set(0, 0.23, 0.468);
    this.headPivot.add(this.facePlane);

    // Articulated Ears (Left & Right — independent perk / sad droop!)
    const buildEar = (side) => {
      const piv = new THREE.Group();
      piv.position.set(side * 0.29, 0.56, 0.06);
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.34, 4), this.furMat);
      outer.rotation.y = Math.PI / 4;
      outer.position.set(0, 0.14, 0);
      outer.castShadow = true;
      piv.add(outer);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 4), this.pinkInnerMat);
      inner.rotation.y = Math.PI / 4;
      inner.position.set(0, 0.12, 0.065);
      piv.add(inner);
      return piv;
    };
    this.earL = buildEar(-1);
    this.earR = buildEar(1);
    this.headPivot.add(this.earL, this.earR);

    // Mouth-Held Red Scarf (visible when Milo carries Arthur's scarf to the curb in b07/b08!)
    this.mouthScarf = new THREE.Group();
    const knot = new THREE.Mesh(makeRoundedBox(0.32, 0.14, 0.18, 0.04), this.scarfMat);
    knot.castShadow = true;
    this.mouthScarf.add(knot);
    const drapeL = new THREE.Mesh(makeRoundedBox(0.24, 0.66, 0.09, 0.03), this.scarfMat);
    drapeL.position.set(-0.14, -0.34, 0.02);
    drapeL.rotation.z = deg(-12);
    drapeL.castShadow = true;
    this.mouthScarf.add(drapeL);
    const drapeR = new THREE.Mesh(makeRoundedBox(0.22, 0.56, 0.09, 0.03), this.scarfMat);
    drapeR.position.set(0.16, -0.30, -0.02);
    drapeR.rotation.z = deg(16);
    drapeR.castShadow = true;
    this.mouthScarf.add(drapeR);
    this.mouthScarf.position.set(0, 0.03, 0.52);
    this.mouthScarf.visible = false;
    this.headPivot.add(this.mouthScarf);

    // 4 Articulated Paws with white mittens
    const buildPaw = (px, pz) => {
      const piv = new THREE.Group();
      piv.position.set(px, -0.18, pz);
      const leg = new THREE.Mesh(makeRoundedBox(0.21, 0.36, 0.22, 0.05), this.furMat);
      leg.position.set(0, -0.15, 0);
      leg.castShadow = true;
      piv.add(leg);
      const sock = new THREE.Mesh(makeRoundedBox(0.22, 0.12, 0.26, 0.04), this.creamMat);
      sock.position.set(0, -0.31, 0.03);
      sock.castShadow = true;
      piv.add(sock);
      return piv;
    };
    this.pawFL = buildPaw(-0.24, 0.34);
    this.pawFR = buildPaw(0.24, 0.34);
    this.pawBL = buildPaw(-0.24, -0.34);
    this.pawBR = buildPaw(0.24, -0.34);
    this.bodyPivot.add(this.pawFL, this.pawFR, this.pawBL, this.pawBR);

    // 3-Segment Articulated Tail (hierarchical lag sway!)
    this.tail1 = new THREE.Group();
    this.tail1.position.set(0, 0.08, -0.52);
    const t1m = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.10, 0.38, 10), this.furMat);
    t1m.rotation.x = Math.PI / 2;
    t1m.position.set(0, 0, -0.18);
    t1m.castShadow = true;
    this.tail1.add(t1m);
    this.bodyPivot.add(this.tail1);

    this.tail2 = new THREE.Group();
    this.tail2.position.set(0, 0, -0.35);
    const t2m = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.36, 10), this.furMat);
    t2m.rotation.x = Math.PI / 2;
    t2m.position.set(0, 0, -0.17);
    t2m.castShadow = true;
    this.tail2.add(t2m);
    this.tail1.add(this.tail2);

    this.tail3 = new THREE.Group();
    this.tail3.position.set(0, 0, -0.33);
    const t3m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), this.creamMat);
    t3m.scale.set(0.95, 0.95, 1.55);
    t3m.position.set(0, 0, -0.12);
    t3m.castShadow = true;
    this.tail3.add(t3m);
    this.tail2.add(this.tail3);
  }

  preloadFaces(exprList) {
    for (const expr of exprList) {
      const tex = this.texLoader.load(`${this.faceBaseUrl}/milo_face_${expr}.png`);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.faceCache.set(expr, tex);
    }
    this.setFace('happy');
  }

  setFace(expr) {
    if (this.curFace === expr) return;
    const tex = this.faceCache.get(expr);
    if (!tex) return;
    this.curFace = expr;
    this.faceMat.map = tex;
    this.faceMat.needsUpdate = true;
  }

  /**
   * Smooth deterministic full-body pose & secondary animation.
   * sitAmt: 0=standing/walking, 1=sitting upright, curlAmt: 0..1=curled sleeping
   * earDroop: 0=perked alert, 1=sad lowered droop
   */
  pose(t, {
    x = 0, y = 0, z = 0, yaw = 0, scale = 1.0,
    sitAmt = 0.0, curlAmt = 0.0,
    headPitch = 0, headYaw = 0, headRoll = 0,
    earDroop = 0.0, tailMood = 0.5, tailLift = 0.35,
    walkSpeed = 0.0, walkPhase = 0.0,
    neckScarf = false, mouthScarf = false,
    shiver = 0.0, breathRate = 2.6,
  } = {}) {
    this.root.position.set(x, y, z);
    this.root.rotation.set(0, yaw, 0);
    this.root.scale.setScalar(scale);

    // Subtle organic breathing + optional cold shiver
    const br = breathe(t, breathRate, 0.025);
    const shivX = shiver > 0 ? Math.sin(t * 34) * 0.018 * shiver : 0;
    const baseY = lerp(lerp(0.52, 0.44, sitAmt), 0.24, curlAmt);
    this.bodyPivot.position.set(shivX, baseY + br * 0.45, 0);
    this.bodyPivot.rotation.set(
      lerp(lerp(0, deg(-26), sitAmt), deg(6), curlAmt),
      lerp(0, deg(18), curlAmt),
      0
    );
    this.torso.scale.set(1 + br * 0.65, 1 + br * 0.85, lerp(1, 0.88, curlAmt));

    // Head compensates body sit angle + smooth secondary drift
    const headBasePitch = lerp(lerp(0, deg(24), sitAmt), deg(14), curlAmt);
    this.headPivot.position.set(0, lerp(0.38, 0.22, curlAmt), lerp(0.44, 0.38, curlAmt));
    this.headPivot.rotation.set(
      headBasePitch + headPitch + Math.sin(t * 1.1) * 0.02,
      headYaw + Math.sin(t * 0.75) * 0.03,
      headRoll
    );

    // Expressive Ears: 0=perked alert, 1=sad sideways/backward droop
    const d = clamp(earDroop);
    const twitch = (t % 5.4 < 0.14) ? Math.sin(((t % 5.4) / 0.14) * Math.PI) * 0.18 : 0;
    this.earL.rotation.set(lerp(deg(4), deg(-28), d), 0, lerp(deg(10), deg(58), d) + twitch);
    this.earR.rotation.set(lerp(deg(4), deg(-28), d), 0, lerp(deg(-10), deg(-58), d));

    // Paws: walking stride / sitting / curled tuck
    const stride = walkSpeed > 0.01 ? Math.sin(walkPhase) * 0.55 * clamp(walkSpeed) : 0;
    const fSit = lerp(0, deg(26), sitAmt);
    const bSit = lerp(0, deg(-48), sitAmt);
    this.pawFL.rotation.x = lerp(fSit + stride, deg(68), curlAmt);
    this.pawFR.rotation.x = lerp(fSit - stride, deg(68), curlAmt);
    this.pawBL.rotation.x = lerp(bSit - stride, deg(-72), curlAmt);
    this.pawBR.rotation.x = lerp(bSit + stride, deg(-72), curlAmt);

    // 3-Segment Lagging Tail Wave
    const wFreq = lerp(1.3, 3.2, clamp(tailMood));
    const wAmp = lerp(0.14, 0.34, clamp(tailMood)) * (1 - curlAmt * 0.65);
    const liftBase = lerp(deg(-16), deg(48), clamp(tailLift));
    this.tail1.rotation.set(lerp(liftBase, deg(-6), curlAmt), lerp(Math.sin(t * wFreq) * wAmp, deg(48), curlAmt), 0);
    this.tail2.rotation.set(lerp(deg(14) * tailLift, deg(4), curlAmt), lerp(Math.sin((t - 0.10) * wFreq) * wAmp * 1.15, deg(44), curlAmt), 0);
    this.tail3.rotation.set(lerp(deg(18) * tailLift, deg(6), curlAmt), lerp(Math.sin((t - 0.20) * wFreq) * wAmp * 1.25, deg(38), curlAmt), 0);

    // Scarf attachments
    this.neckScarf.visible = neckScarf;
    this.mouthScarf.visible = mouthScarf;
    if (mouthScarf) {
      this.mouthScarf.rotation.z = Math.sin(t * 2.4) * 0.05;
    }
  }
}
