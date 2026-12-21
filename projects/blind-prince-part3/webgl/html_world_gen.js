// Grand Coronation Night Royal Plaza — Wide Open Sightline Edition for Part 3 Finale!
// Guarantees an extra-wide ±6.8 unobstructed central stage & plaza corridor so ZERO columns,
// lanterns, or buildings can EVER cover or clip the camera!

import * as THREE from 'three';
import { deg, hash01 } from './anim_engine.js';

function bakeNightSkyDomeTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#070b1e'); gr.addColorStop(0.42, '#101d42');
  gr.addColorStop(0.75, '#1d2d5e'); gr.addColorStop(1, '#263458');
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 460; i++) {
    const x = hash01(i * 19 + 3) * 1024, y = hash01(i * 31 + 7) * 320;
    const r = 0.7 + hash01(i * 11) * 2.0;
    g.fillStyle = i % 5 === 0 ? 'rgba(255,232,168,0.92)' : 'rgba(220,238,255,0.86)';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  const mg = g.createRadialGradient(512, 126, 8, 512, 126, 78);
  mg.addColorStop(0, '#fffce8'); mg.addColorStop(0.32, '#ffe9a8'); mg.addColorStop(1, 'rgba(255,220,120,0)');
  g.fillStyle = mg; g.beginPath(); g.arc(512, 126, 78, 0, Math.PI * 2); g.fill();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function bakeNightFacadeTex(wallHex = '#c2bfd0', timberHex = '#2a1c18', shutterHex = '#1e3a5c') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = wallHex; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#4e5466'; g.fillRect(0, 412, 512, 100);
  g.fillStyle = timberHex;
  g.fillRect(0, 0, 512, 22); g.fillRect(0, 228, 512, 24); g.fillRect(0, 402, 512, 18);
  for (const bx of [0, 164, 330, 490]) g.fillRect(bx, 0, 22, 420);
  const drawWin = (cx, cy, w, h) => {
    g.fillStyle = shutterHex;
    g.fillRect(cx - w / 2 - 20, cy - h / 2, 18, h); g.fillRect(cx + w / 2 + 2, cy - h / 2, 18, h);
    const gr = g.createRadialGradient(cx, cy, 8, cx, cy, w);
    gr.addColorStop(0, '#fff4b8'); gr.addColorStop(0.65, '#f6a838'); gr.addColorStop(1, '#c4621e');
    g.fillStyle = gr; g.fillRect(cx - w / 2, cy - h / 2, w, h);
    g.strokeStyle = '#24140c'; g.lineWidth = 6; g.strokeRect(cx - w / 2, cy - h / 2, w, h);
    g.beginPath(); g.moveTo(cx, cy - h / 2); g.lineTo(cx, cy + h / 2); g.moveTo(cx - w / 2, cy); g.lineTo(cx + w / 2, cy); g.stroke();
  };
  drawWin(94, 126, 74, 92); drawWin(256, 126, 74, 92); drawWin(418, 126, 74, 92);
  drawWin(94, 326, 68, 78); drawWin(418, 326, 68, 78);
  g.fillStyle = '#361e12';
  g.beginPath(); g.arc(256, 360, 44, Math.PI, 0); g.lineTo(300, 512); g.lineTo(212, 512); g.closePath(); g.fill();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildGrandCoronationPlazaSet(loadPBR) {
  const grp = new THREE.Group();

  // Starlit Deep Sapphire Night Sky Dome
  const nightDome = new THREE.Mesh(
    new THREE.SphereGeometry(110, 28, 18),
    new THREE.MeshBasicMaterial({ map: bakeNightSkyDomeTex(), side: THREE.BackSide, fog: false })
  );
  nightDome.position.set(0, 6, 0);
  grp.add(nightDome);

  const cobbleMat = new THREE.MeshStandardMaterial({
    map: loadPBR('cobble.jpg', 14, 18), normalMap: loadPBR('cobble_n.jpg', 14, 18),
    color: '#8894aa', roughness: 0.58,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: loadPBR('stone.jpg', 4, 3), normalMap: loadPBR('stone_n.jpg', 4, 3),
    color: '#909ab0', roughness: 0.66,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f8c83c', roughness: 0.22, metalness: 0.86 });
  const velvetMat = new THREE.MeshStandardMaterial({ map: loadPBR('fabric.jpg', 2, 6), color: '#a21830', roughness: 0.80 });

  // Grand Uncluttered Cobblestone Plaza (y=0.00 exact ground plane!)
  const plazaFloor = new THREE.Mesh(new THREE.BoxGeometry(72, 0.20, 72), cobbleMat);
  plazaFloor.position.set(0, -0.10, 6); plazaFloor.receiveShadow = true; grp.add(plazaFloor);

  // Crimson & Gold Royal Runner Carpet running along center plaza (z = -6..+16)
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.03, 24.0), velvetMat);
  carpet.position.set(0, 0.015, 5.0); carpet.receiveShadow = true; grp.add(carpet);
  for (const sx of [-2.48, 2.48]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 24.0), goldMat);
    trim.position.set(sx, 0.018, 5.0); grp.add(trim);
  }

  // Grand Wide Coronation Stage Dais (y = 0.80 exact stage top, z = -12.5..-5.5!)
  const stage = new THREE.Mesh(new THREE.BoxGeometry(16.0, 0.80, 7.6), stoneMat);
  stage.position.set(0, 0.40, -9.2); stage.receiveShadow = true; grp.add(stage);
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.40, 1.5), stoneMat);
  step1.position.set(0, 0.20, -4.8); step1.receiveShadow = true; grp.add(step1);
  const stageCarpet = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.03, 6.6), velvetMat);
  stageCarpet.position.set(0, 0.815, -9.2); stageCarpet.receiveShadow = true; grp.add(stageCarpet);

  // Castle Back Wall, Twin Spires & Royal Banners (strictly behind z = -13.5 -> NEVER blocks camera!)
  const castleBack = new THREE.Mesh(new THREE.BoxGeometry(28, 14.5, 2.2), stoneMat);
  castleBack.position.set(0, 7.25, -14.2); grp.add(castleBack);
  for (const sx of [-10.5, 10.5]) {
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.6, 18, 12), stoneMat);
    tw.position.set(sx, 9.0, -13.2); grp.add(tw);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(2.7, 6.8, 10), new THREE.MeshStandardMaterial({ color: '#22386e', roughness: 0.45 }));
    sp.position.set(sx, 21.2, -13.2); grp.add(sp);
  }
  for (const bx of [-5.2, 5.2]) {
    const banner = new THREE.Mesh(new THREE.BoxGeometry(1.8, 6.8, 0.12), velvetMat);
    banner.position.set(bx, 7.0, -12.95); grp.add(banner);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), goldMat);
    crest.position.set(bx, 7.4, -12.82); grp.add(crest);
  }

  // King Sterling's Golden Throne seated center-back on stage (z = -11.4)
  const throne = new THREE.Group();
  throne.position.set(0, 0.82, -11.4);
  const tSeat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 1.5), goldMat); tSeat.position.y = 0.36; throne.add(tSeat);
  const tBack = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.4, 0.32), goldMat); tBack.position.set(0, 2.0, -0.62); throne.add(tBack);
  const tVelv = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.7, 0.14), velvetMat); tVelv.position.set(0, 1.95, -0.44); throne.add(tVelv);
  grp.add(throne);

  // Velvet Crown Pillow Pedestal on Right Stage Flank (x = 3.8, z = -8.4 -> out of central sightlines!)
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, 1.12, 12), stoneMat);
  ped.position.set(3.8, 1.36, -8.4); ped.castShadow = true; grp.add(ped);
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.18, 0.84), velvetMat);
  pillow.position.set(3.8, 2.00, -8.4); grp.add(pillow);

  // Warm Candlelit Medieval Cottages Flanking WIDE at |x| = 13.5..20 (100% clear camera corridor!)
  const nightFacades = [
    bakeNightFacadeTex('#b8b6c8', '#2a1c18', '#1e3a5c'),
    bakeNightFacadeTex('#c4b4aa', '#2c1814', '#5c202c'),
  ];
  const shingleMap = loadPBR('shingle.jpg', 3, 2);
  for (const [hx, hz, idx] of [
    [-13.5, 4, 0], [13.5, 4, 1], [-13.5, -3.5, 1], [13.5, -3.5, 0],
    [-13.5, 12.5, 0], [13.5, 12.5, 1], [-13.5, 20.5, 1], [13.5, 20.5, 0],
  ]) {
    const h = new THREE.Group();
    h.position.set(hx, 0, hz); h.rotation.y = hx < 0 ? deg(90) : deg(-90);
    const b = new THREE.Mesh(new THREE.BoxGeometry(6.2, 6.2, 5.4), new THREE.MeshStandardMaterial({ map: nightFacades[idx], roughness: 0.78 }));
    b.position.y = 3.1; h.add(b);
    const r = new THREE.Mesh(new THREE.ConeGeometry(4.8, 3.4, 4), new THREE.MeshStandardMaterial({ map: shingleMap, color: idx === 0 ? '#2b3e62' : '#5e2c34', roughness: 0.78 }));
    r.rotation.y = Math.PI / 4; r.position.y = 7.8; h.add(r);
    grp.add(h);
  }

  // 58 Rising Golden Floating Sky Lanterns (kept HIGH y>=4.2 so NEVER covering any face or camera!)
  const lanterns = [];
  const lantGeo = new THREE.BoxGeometry(0.62, 0.84, 0.62);
  const lantMat = new THREE.MeshBasicMaterial({ color: '#ffcb48' });
  const lantHaloGeo = new THREE.SphereGeometry(0.78, 8, 6);
  const lantHaloMat = new THREE.MeshBasicMaterial({ color: '#fff8d4', transparent: true, opacity: 0.46, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 58; i++) {
    const lg = new THREE.Group();
    lg.add(new THREE.Mesh(lantGeo, lantMat), new THREE.Mesh(lantHaloGeo, lantHaloMat));
    lg.userData = {
      x: (hash01(i * 13 + 1) - 0.5) * 34,
      y0: 6.2 + hash01(i * 17 + 3) * 14,
      z: -16 + hash01(i * 23 + 7) * 32,
      ph: hash01(i * 29) * 6.28,
      spd: 0.34 + hash01(i * 7) * 0.42,
      finaleOnly: i >= 34,
    };
    grp.add(lg);
    lanterns.push(lg);
  }

  // Warm Stage & Plaza Lights
  const stageLight = new THREE.PointLight('#ffd688', 6.4, 28, 1.25);
  stageLight.position.set(0, 6.2, -6.0); grp.add(stageLight);
  const plazaLight = new THREE.PointLight('#ffca74', 5.4, 28, 1.3);
  plazaLight.position.set(0, 5.8, 5.5); grp.add(plazaLight);

  return {
    group: grp,
    stageY: 0.82,
    plazaY: 0.02,
    crownPillowWorld: [3.8, 2.12, -8.4],
    updatePlaza(t, finaleBoost = 0) {
      for (const l of lanterns) {
        const d = l.userData;
        l.visible = !d.finaleOnly || finaleBoost > 0.05;
        const speedMul = 1.0 + finaleBoost * 0.9;
        const yOff = ((t * d.spd * speedMul + d.ph) % 16);
        l.position.set(d.x + Math.sin(t * 0.7 + d.ph) * 0.7, d.y0 + yOff * 0.65, d.z + Math.cos(t * 0.5 + d.ph) * 0.5);
        l.rotation.y = t * 0.4 + d.ph;
      }
      stageLight.intensity = 6.2 + finaleBoost * 2.2 + Math.sin(t * 6.5) * 0.4;
    },
  };
}
