// Rich Procedural True-3D Storytelling Environments & Props for 'The Empty Bus Stop'
// Zero flat 2D PNG billboards — every landmark & storytelling prop is real beveled 3D geometry
// textured with PBR surface maps & crisp CanvasTextures!

import * as THREE from 'three';
import { deg, hash01 } from './anim_engine.js';

export function makeCanvasSign(lines, {
  w = 1024, h = 512, bg = '#132036', border = '#e8b948',
  colors = ['#ffffff', '#ffd966'], subline = null,
} = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  if (border) {
    g.strokeStyle = border;
    g.lineWidth = Math.max(8, Math.round(h * 0.04));
    g.strokeRect(12, 12, w - 24, h - 24);
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const step = (h - 60) / lines.length;
  lines.forEach((ln, i) => {
    const fs = Math.min(Math.round(step * 0.62), Math.floor((w * 0.86) / Math.max(5, ln.length * 0.56)));
    g.font = `900 ${fs}px "Lilita One", "Arial Black", sans-serif`;
    g.fillStyle = colors[i % colors.length];
    g.fillText(ln, w / 2, 30 + step * (i + 0.5));
  });
  if (subline) {
    g.font = `700 ${Math.round(h * 0.09)}px system-ui, sans-serif`;
    g.fillStyle = '#c8d6ee';
    g.fillText(subline, w / 2, h - Math.round(h * 0.11));
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Wearable 3D Red Knit Scarf loop + fringed tails for Retired Mayor Sterling */
export function buildNeckScarf3D(scarfTex) {
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: scarfTex, color: '#ffffff', roughness: 0.86 });
  const fringeMat = new THREE.MeshStandardMaterial({ color: '#e6b865', roughness: 0.85 });

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.16, 12, 28), mat);
  collar.rotation.x = Math.PI / 2;
  collar.castShadow = true;
  grp.add(collar);

  const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.96, 0.11), mat);
  tailL.position.set(-0.26, -0.52, 0.48);
  tailL.rotation.z = deg(-7);
  tailL.castShadow = true;
  grp.add(tailL);

  const tailR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.10), mat);
  tailR.position.set(0.24, -0.40, 0.50);
  tailR.rotation.z = deg(10);
  tailR.castShadow = true;
  grp.add(tailR);

  for (let i = -2; i <= 2; i++) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 6), fringeMat);
    f.position.set(-0.26 + i * 0.055, -1.04, 0.48);
    grp.add(f);
  }
  return grp;
}

/** Folded 3D Red Knit Scarf resting dry on the bus shelter bench */
export function buildFoldedScarf3D(scarfTex) {
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: scarfTex, color: '#ffffff', roughness: 0.86 });
  const fringeMat = new THREE.MeshStandardMaterial({ color: '#e6b865', roughness: 0.85 });

  const layer1 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 0.72), mat);
  layer1.position.y = 0.08;
  layer1.castShadow = true;
  layer1.receiveShadow = true;
  grp.add(layer1);

  const layer2 = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.15, 0.64), mat);
  layer2.position.set(0.03, 0.22, -0.02);
  layer2.rotation.y = deg(4);
  layer2.castShadow = true;
  grp.add(layer2);

  // Trailing folded end with fringe
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.56), mat);
  flap.position.set(0.56, 0.08, 0.22);
  flap.rotation.y = deg(-18);
  flap.castShadow = true;
  grp.add(flap);

  for (let i = -2; i <= 2; i++) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 6), fringeMat);
    f.rotation.z = Math.PI / 2;
    f.position.set(0.82, 0.06, 0.18 + i * 0.07);
    grp.add(f);
  }
  return grp;
}

/** 3D Rain Umbrella for Gary, Briggs, and Chloe */
export function buildUmbrella3D(colorHex = '#233554') {
  const grp = new THREE.Group();
  const canopyMat = new THREE.MeshStandardMaterial({
    color: colorHex, roughness: 0.35, metalness: 0.08, side: THREE.DoubleSide,
  });
  const shaftMat = new THREE.MeshStandardMaterial({ color: '#2b2f38', roughness: 0.4, metalness: 0.7 });
  const handleMat = new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.65 });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 2.35, 10), shaftMat);
  shaft.position.y = 1.15;
  shaft.castShadow = true;
  grp.add(shaft);

  // Curved umbrella canopy (8-sided hemisphere dome)
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(1.55, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.44),
    canopyMat
  );
  canopy.position.y = 1.48;
  canopy.scale.set(1.0, 0.62, 1.0);
  canopy.castShadow = true;
  grp.add(canopy);

  // Top ferrule spike
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 8), shaftMat);
  tip.position.y = 2.50;
  grp.add(tip);

  // J-hook wooden handle
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.042, 8, 16, Math.PI), handleMat);
  hook.position.set(0.13, 0.0, 0);
  hook.rotation.z = Math.PI;
  grp.add(hook);

  return grp;
}

/**
 * SET 1: Rainy Midnight Route 14 Bus Stop
 * Wet reflective asphalt, sidewalk curb, steel-and-glass shelter, wooden bench,
 * backlit ROUTE 14 • 6:00 PM lightbox, amber streetlamp + volumetric cone,
 * glossy puddles with concentric ripples, folded scarf, untouched commuter snack, misty skyline.
 */
export function buildBusStopSet(loadPBR, scarfTex) {
  const group = new THREE.Group();

  // Wet rain-slicked asphalt street (low roughness for golden lamp & headlight reflection!)
  const roadMat = new THREE.MeshStandardMaterial({
    map: loadPBR('asphalt.jpg', 12, 6),
    normalMap: loadPBR('asphalt_n.jpg', 12, 6),
    color: '#2c3544',
    roughness: 0.22,
    metalness: 0.16,
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(140, 44), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.0, 14.0);
  road.receiveShadow = true;
  group.add(road);

  // Dashed painted road center stripes
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#d4b455', roughness: 0.35 });
  for (let x = -48; x <= 48; x += 8) {
    const st = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.26), stripeMat);
    st.rotation.x = -Math.PI / 2;
    st.position.set(x, 0.015, 9.8);
    group.add(st);
  }

  // Raised concrete curb + tiled wet sidewalk
  const curbMat = new THREE.MeshStandardMaterial({
    map: loadPBR('concrete.jpg', 16, 1),
    color: '#737d8c', roughness: 0.55,
  });
  const curb = new THREE.Mesh(new THREE.BoxGeometry(140, 0.30, 0.55), curbMat);
  curb.position.set(0, 0.15, 3.6);
  curb.receiveShadow = true;
  group.add(curb);

  const walkMat = new THREE.MeshStandardMaterial({
    map: loadPBR('tiles.jpg', 18, 5),
    normalMap: loadPBR('tiles_n.jpg', 18, 5),
    color: '#6e7b8e',
    roughness: 0.28,
    metalness: 0.12,
  });
  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(140, 0.28, 16), walkMat);
  sidewalk.position.set(0, 0.14, -4.4);
  sidewalk.receiveShadow = true;
  group.add(sidewalk);

  // Glossy rain puddles + animated expanding ripple rings!
  const puddleMat = new THREE.MeshStandardMaterial({
    color: '#1b2c48', roughness: 0.04, metalness: 0.72, transparent: true, opacity: 0.85,
  });
  const rippleMat = new THREE.MeshBasicMaterial({
    color: '#a8d2ff', transparent: true, opacity: 0.45, side: THREE.DoubleSide,
  });
  const ripples = [];
  const puddleSpecs = [
    [-2.4, 5.2, 2.2, 1.3],
    [2.6, 5.8, 2.8, 1.5],
    [-0.2, 2.6, 1.5, 0.9],
    [5.8, 4.9, 1.9, 1.1],
  ];
  puddleSpecs.forEach(([px, pz, rx, rz], pi) => {
    const p = new THREE.Mesh(new THREE.CircleGeometry(1, 24), puddleMat);
    p.rotation.x = -Math.PI / 2;
    p.scale.set(rx, rz, 1);
    p.position.set(px, px === -0.2 ? 0.292 : 0.018, pz);
    group.add(p);
    for (let r = 0; r < 3; r++) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.24, 24), rippleMat.clone());
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(
        px + (hash01(pi * 7 + r) - 0.5) * rx * 0.9,
        (px === -0.2 ? 0.298 : 0.025),
        pz + (hash01(pi * 13 + r + 3) - 0.5) * rz * 0.9
      );
      ring.userData = { phase: hash01(pi * 19 + r * 5), speed: 0.85 + hash01(pi + r) * 0.4 };
      group.add(ring);
      ripples.push(ring);
    }
  });

  // 3D Steel & Frosted Glass Bus Shelter
  const shelter = new THREE.Group();
  shelter.position.set(0, 0.28, -1.3);
  const steelMat = new THREE.MeshStandardMaterial({ color: '#273242', roughness: 0.36, metalness: 0.72 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#9fc4e8', roughness: 0.14, metalness: 0.15, transparent: true, opacity: 0.28,
  });

  // 4 vertical steel pillars
  for (const [sx, sz] of [[-3.8, -1.2], [3.8, -1.2], [-3.8, 1.2], [3.8, 1.2]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 4.9, 12), steelMat);
    post.position.set(sx, 2.45, sz);
    post.castShadow = true;
    shelter.add(post);
  }
  // Arched shelter canopy roof
  const roof = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.22, 3.2), steelMat);
  roof.position.set(0, 4.95, 0.05);
  roof.rotation.x = deg(4);
  roof.castShadow = true;
  shelter.add(roof);
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.12, 0.18), new THREE.MeshStandardMaterial({ color: '#eab64d', roughness: 0.35, metalness: 0.4 }));
  roofTrim.position.set(0, 4.86, 1.62);
  shelter.add(roofTrim);

  // Back glass panel + side windbreak panel
  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(7.3, 3.9, 0.08), glassMat);
  backGlass.position.set(0, 2.4, -1.2);
  shelter.add(backGlass);
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.9, 2.2), glassMat);
  sideGlass.position.set(-3.8, 2.4, 0.0);
  shelter.add(sideGlass);

  // Warm illuminated shelter ceiling strip light
  const ceilGlow = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.08, 0.42),
    new THREE.MeshBasicMaterial({ color: '#ffdf9e' })
  );
  ceilGlow.position.set(0, 4.80, 0.0);
  shelter.add(ceilGlow);

  // Backlit ROUTE 14 • 6:00 PM Timetable Lightbox (diegetic world prop!)
  const signTex = makeCanvasSign(['ROUTE 14', '6:00 PM'], {
    bg: '#142642', border: '#f5be4f', colors: ['#ffffff', '#ffd966'], subline: 'DOWNTOWN  •  WARD 4 CLINIC',
  });
  const lightbox = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 1.35, 0.16),
    new THREE.MeshStandardMaterial({
      map: signTex, emissiveMap: signTex, emissive: new THREE.Color('#ffebc2'), emissiveIntensity: 0.65, roughness: 0.25,
    })
  );
  lightbox.position.set(-2.25, 3.25, -1.08);
  shelter.add(lightbox);

  // Weathered Wooden Slatted Bench
  const woodMat = new THREE.MeshStandardMaterial({
    map: loadPBR('planks.jpg', 3, 1),
    normalMap: loadPBR('planks_n.jpg', 3, 1),
    color: '#9c6e46', roughness: 0.72,
  });
  const bench = new THREE.Group();
  bench.position.set(0.55, 0, -0.32);
  for (const bx of [-1.75, 1.75]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.92, 0.88), steelMat);
    leg.position.set(bx, 0.46, 0);
    leg.castShadow = true;
    bench.add(leg);
  }
  for (let i = 0; i < 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.10, 0.28), woodMat);
    slat.position.set(0, 0.96, -0.28 + i * 0.30);
    slat.castShadow = true;
    slat.receiveShadow = true;
    bench.add(slat);
  }
  for (let i = 0; i < 2; i++) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.26, 0.08), woodMat);
    back.position.set(0, 1.38 + i * 0.32, -0.45);
    back.rotation.x = deg(-8);
    back.castShadow = true;
    bench.add(back);
  }
  shelter.add(bench);

  // Tall steel ROUTE 14 curb bus-stop sign pole
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 5.4, 12), steelMat);
  pole.position.set(4.5, 2.7, 3.8);
  pole.castShadow = true;
  shelter.add(pole);
  const poleSignTex = makeCanvasSign(['BUS STOP', 'ROUTE 14'], {
    w: 512, h: 512, bg: '#1d4c8c', border: '#ffffff', colors: ['#ffd966', '#ffffff'],
  });
  const poleSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 1.15, 0.10),
    new THREE.MeshStandardMaterial({ map: poleSignTex, emissiveMap: poleSignTex, emissive: '#a8cbff', emissiveIntensity: 0.35 })
  );
  poleSign.position.set(4.5, 4.95, 3.8);
  shelter.add(poleSign);

  group.add(shelter);

  // Vintage Cast-Iron Streetlamp + Warm Volumetric Amber Cone
  const lampGrp = new THREE.Group();
  lampGrp.position.set(-5.6, 0.28, 2.5);
  const lPost = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 7.6, 12), steelMat);
  lPost.position.y = 3.8; lPost.castShadow = true; lampGrp.add(lPost);
  const lArm = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.12), steelMat);
  lArm.position.set(0.95, 7.45, 0); lampGrp.add(lArm);
  const lBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 12),
    new THREE.MeshBasicMaterial({ color: '#ffe19e' })
  );
  lBulb.position.set(1.85, 7.22, 0); lampGrp.add(lBulb);
  const lCone = new THREE.Mesh(
    new THREE.ConeGeometry(4.4, 7.6, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#ffbe66', transparent: true, opacity: 0.11,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    })
  );
  lCone.position.set(1.85, 3.45, 0);
  lampGrp.add(lCone);
  group.add(lampGrp);

  // Folded Dry Red Knit Scarf sitting on the bus bench!
  const benchScarf = buildFoldedScarf3D(scarfTex);
  benchScarf.position.set(-0.35, 1.30, -1.62);
  group.add(benchScarf);

  // Untouched commuter food dish (Clue 1!) beside the bench leg
  const snackGrp = new THREE.Group();
  snackGrp.position.set(2.35, 0.28, 0.45);
  const dish = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.34, 0.16, 20),
    new THREE.MeshStandardMaterial({ color: '#dce6f2', roughness: 0.22 })
  );
  dish.position.y = 0.08; dish.castShadow = true; snackGrp.add(dish);
  const food = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.30, 0.10, 16),
    new THREE.MeshStandardMaterial({ color: '#c48358', roughness: 0.78 })
  );
  food.position.y = 0.15; snackGrp.add(food);
  group.add(snackGrp);

  // Distant atmospheric city buildings with warm lit windows & misty silhouettes
  const bldgMat = new THREE.MeshStandardMaterial({ color: '#121d30', roughness: 0.9 });
  const winGlowMat = new THREE.MeshBasicMaterial({ color: '#ffcf7d' });
  const winDimMat = new THREE.MeshBasicMaterial({ color: '#39557a' });
  for (let i = 0; i < 14; i++) {
    const bx = -42 + i * 6.6 + (hash01(i * 3) - 0.5) * 1.4;
    const bh = 9 + hash01(i * 7 + 1) * 14;
    const bw = 4.2 + hash01(i * 11) * 2.2;
    const bz = -18 - hash01(i * 5) * 14;
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 5.0), bldgMat);
    bldg.position.set(bx, bh / 2, bz);
    group.add(bldg);
    for (let wy = 2.4; wy < bh - 1.5; wy += 2.2) {
      for (let wx = -bw * 0.3; wx <= bw * 0.31; wx += bw * 0.3) {
        if (hash01(i * 31 + wy * 7 + wx) > 0.48) {
          const w = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.9), hash01(i + wy) > 0.35 ? winGlowMat : winDimMat);
          w.position.set(bx + wx, wy, bz + 2.52);
          group.add(w);
        }
      }
    }
  }

  return {
    group,
    benchScarf,
    snackGrp,
    lampCone: lCone,
    updateRipples(t) {
      for (const r of ripples) {
        const u = ((t * r.userData.speed + r.userData.phase) % 1.0 + 1.0) % 1.0;
        const sc = 0.3 + u * 2.1;
        r.scale.set(sc, sc, 1);
        r.material.opacity = (1 - u) * 0.42;
      }
    },
  };
}

/** Animated Beveled 3D City Bus ('ROUTE 14') with Sweeping Headlights & Sliding Doors */
export function buildCityBus3D() {
  const bus = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#27496d', roughness: 0.34, metalness: 0.25 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#e8e2d5', roughness: 0.42 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#181e28', roughness: 0.65 });
  const winGlow = new THREE.MeshStandardMaterial({
    color: '#ffe2a6', emissive: '#ffcf78', emissiveIntensity: 0.85, roughness: 0.15,
  });

  // Main bus lower & upper body (length along X = 14.5, width Z = 3.8, height Y = 4.6)
  const lower = new THREE.Mesh(new THREE.BoxGeometry(14.4, 2.0, 3.8), bodyMat);
  lower.position.set(0, 1.85, 0); lower.castShadow = true; bus.add(lower);

  const upper = new THREE.Mesh(new THREE.BoxGeometry(14.2, 2.3, 3.72), creamMat);
  upper.position.set(0, 3.95, 0); upper.castShadow = true; bus.add(upper);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.35, 3.55), bodyMat);
  roof.position.set(0, 5.18, 0); bus.add(roof);

  // Illuminated interior passenger windows along the curbside (-Z side faces bus shelter!)
  for (let wx = -5.0; wx <= 3.0; wx += 2.3) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.55), winGlow);
    win.position.set(wx, 3.88, -1.87);
    win.rotation.y = Math.PI;
    bus.add(win);
  }

  // Front windshield & glowing ROUTE 14 LED destination header (+X is front of bus!)
  const fWin = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.75), winGlow);
  fWin.position.set(7.12, 3.65, 0); fWin.rotation.y = Math.PI / 2; bus.add(fWin);

  const ledTex = makeCanvasSign(['ROUTE 14'], { w: 512, h: 160, bg: '#10141c', border: null, colors: ['#ffbe3b'] });
  const led = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.62),
    new THREE.MeshBasicMaterial({ map: ledTex })
  );
  led.position.set(7.13, 4.82, 0); led.rotation.y = Math.PI / 2; bus.add(led);

  // Side doorway bay (at x = +4.9, curbside z = -1.88) — glowing empty interior + 2 sliding doors!
  const doorInterior = new THREE.Mesh(
    new THREE.PlaneGeometry(1.95, 3.45),
    new THREE.MeshBasicMaterial({ color: '#ffd894', side: THREE.DoubleSide })
  );
  doorInterior.position.set(4.95, 2.68, -1.83);
  doorInterior.rotation.y = Math.PI;
  bus.add(doorInterior);

  const doorMat = new THREE.MeshStandardMaterial({ color: '#21344d', roughness: 0.32, metalness: 0.35 });
  const doorL = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.42, 0.10), doorMat);
  const doorR = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.42, 0.10), doorMat);
  doorL.position.set(4.48, 2.68, -1.89);
  doorR.position.set(5.42, 2.68, -1.89);
  bus.add(doorL, doorR);

  // Glowing yellow headlights + sweeping volumetric headlight cones (+X)
  const hlMat = new THREE.MeshBasicMaterial({ color: '#fff2b8' });
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#ffe89c', transparent: true, opacity: 0.15,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  for (const hz of [-1.25, 1.25]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.56), hlMat);
    hl.position.set(7.22, 1.55, hz);
    bus.add(hl);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(2.4, 11.5, 20, 1, true), beamMat);
    beam.rotation.z = Math.PI / 2;
    beam.position.set(12.9, 1.35, hz);
    bus.add(beam);
  }

  // Glowing crimson tail lights (-X)
  const tailMat = new THREE.MeshBasicMaterial({ color: '#ff2b3a' });
  const tailGlowMat = new THREE.MeshBasicMaterial({
    color: '#ff2b3a', transparent: true, opacity: 0.24,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  for (const tz of [-1.25, 1.25]) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.46, 0.52), tailMat);
    tl.position.set(-7.22, 1.65, tz);
    bus.add(tl);
    const tg = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 10), tailGlowMat);
    tg.position.set(-7.45, 1.65, tz);
    bus.add(tg);
  }

  // 4 Rotating Wheels
  const wheels = [];
  const wGeo = new THREE.CylinderGeometry(0.85, 0.85, 0.52, 18);
  for (const [wx, wz] of [[-4.4, -1.85], [-4.4, 1.85], [4.0, -1.85], [4.0, 1.85]]) {
    const w = new THREE.Mesh(wGeo, darkMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.85, wz);
    w.castShadow = true;
    bus.add(w);
    wheels.push(w);
  }

  return {
    root: bus,
    setDoors(openAmt) {
      doorL.position.x = 4.48 - openAmt * 0.86;
      doorR.position.x = 5.42 + openAmt * 0.86;
    },
    setWheelSpin(distX) {
      for (const w of wheels) w.rotation.y = -distX / 0.85;
    },
  };
}

/**
 * SET 2: Cozy Dim Winter Apartment (Flashback Set — b03..b05 + pause1)
 * Wood planks, brick wall, frosted mullioned window, glowing coil space heater,
 * Milo's corner rug, wooden table with last tuna tin + ceramic bowl + dry bread plate +
 * steaming mug + keys + readable WARD 4 — 6:00 PM clinic paper slip, and wooden entryway door!
 */
export function buildApartmentSet(loadPBR) {
  const grp = new THREE.Group();
  grp.position.set(80, 0, 0); // Isolated cleanly in world space from Bus Stop Set!

  const floorMat = new THREE.MeshStandardMaterial({
    map: loadPBR('planks.jpg', 6, 6), normalMap: loadPBR('planks_n.jpg', 6, 6),
    color: '#8f6440', roughness: 0.72,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 22), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; grp.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({
    map: loadPBR('brick.jpg', 4, 2), normalMap: loadPBR('brick_n.jpg', 4, 2),
    color: '#8b7462', roughness: 0.88,
  });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 11, 0.5), wallMat);
  backWall.position.set(0, 5.5, -5.5); backWall.receiveShadow = true; grp.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 11, 22), wallMat);
  leftWall.position.set(-8.5, 5.5, 2.0); leftWall.receiveShadow = true; grp.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 11, 22), wallMat);
  rightWall.position.set(8.5, 5.5, 2.0); rightWall.receiveShadow = true; grp.add(rightWall);

  // Frosted Mullioned Winter Window on Back Wall (blue moonlight streaming in!)
  const winFrameMat = new THREE.MeshStandardMaterial({ color: '#453226', roughness: 0.78 });
  const winPaneMat = new THREE.MeshBasicMaterial({ color: '#5c82b8' });
  const winPane = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.6), winPaneMat);
  winPane.position.set(-2.4, 5.2, -5.2); grp.add(winPane);
  for (const [fx, fy, fw, fh] of [
    [-2.4, 7.05, 4.7, 0.22], [-2.4, 3.35, 4.7, 0.22],
    [-4.65, 5.2, 0.22, 3.8], [-0.15, 5.2, 0.22, 3.8],
    [-2.4, 5.2, 0.14, 3.6], [-2.4, 5.2, 4.4, 0.14],
  ]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.20), winFrameMat);
    bar.position.set(fx, fy, -5.16); grp.add(bar);
  }

  // Wooden Entryway Door + Brass Handle (Far Right Back Wall — open floor in front for Pause 1!)
  const doorMat = new THREE.MeshStandardMaterial({
    map: loadPBR('wood.jpg', 1, 2), color: '#6b472d', roughness: 0.74,
  });
  const door = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.4, 0.22), doorMat);
  door.position.set(5.4, 3.2, -5.18); door.receiveShadow = true; grp.add(door);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#eab64d', roughness: 0.25, metalness: 0.8 })
  );
  knob.position.set(4.25, 3.0, -5.0); grp.add(knob);

  // Glowing Coiled Space Heater (Hero Prop!) warming Milo's left corner
  const heaterGrp = new THREE.Group();
  heaterGrp.position.set(-5.4, 0, -3.6);
  heaterGrp.rotation.y = deg(28);
  const hBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 1.35, 0.65),
    new THREE.MeshStandardMaterial({ color: '#404652', roughness: 0.55, metalness: 0.45 })
  );
  hBody.position.y = 0.72; hBody.castShadow = true; heaterGrp.add(hBody);
  const coilMat = new THREE.MeshBasicMaterial({ color: '#ff7d26' });
  const coils = [];
  for (let cy of [0.46, 0.74, 1.02]) {
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.18, 10), coilMat);
    coil.rotation.z = Math.PI / 2;
    coil.position.set(0, cy, 0.31);
    heaterGrp.add(coil);
    coils.push(coil);
  }
  const heaterLight = new THREE.PointLight('#ff8230', 5.8, 18, 1.4);
  heaterLight.position.set(0, 0.9, 1.2);
  heaterGrp.add(heaterLight);
  grp.add(heaterGrp);

  // Plush Cozy Corner Rug + Milo's Ceramic Tuna Bowl by the Heater (clear of table!)
  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(2.0, 2.05, 0.08, 28),
    new THREE.MeshStandardMaterial({ map: loadPBR('fabric.jpg', 2, 2), color: '#b8764a', roughness: 0.92 })
  );
  rug.position.set(-3.4, 0.04, -2.0); rug.receiveShadow = true; grp.add(rug);

  const miloBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.34, 0.20, 20),
    new THREE.MeshStandardMaterial({ color: '#eef4fa', roughness: 0.22 })
  );
  miloBowl.position.set(-2.35, 0.10, -1.65); miloBowl.castShadow = true; grp.add(miloBowl);
  const tunaScoop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.30, 0.10, 16),
    new THREE.MeshStandardMaterial({ color: '#e69b8a', roughness: 0.65 })
  );
  tunaScoop.position.set(-2.35, 0.19, -1.65); grp.add(tunaScoop);

  // Wooden Kitchen Table (Center — scaled cleanly to 0.56x characters!)
  const tbl = new THREE.Group();
  tbl.position.set(0.6, 0, -2.5);
  const tblMat = new THREE.MeshStandardMaterial({ map: loadPBR('wood.jpg', 2, 2), color: '#7a5234', roughness: 0.68 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.15, 1.9), tblMat);
  top.position.y = 1.48; top.castShadow = true; top.receiveShadow = true; tbl.add(top);
  for (const [lx, lz] of [[-1.38, -0.76], [1.38, -0.76], [-1.38, 0.76], [1.38, 0.76]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.44, 0.15), tblMat);
    leg.position.set(lx, 0.72, lz); leg.castShadow = true; tbl.add(leg);
  }
  // Open Metallic Tuna Tin
  const tinMat = new THREE.MeshStandardMaterial({ color: '#bcc6d4', roughness: 0.25, metalness: 0.85 });
  const tin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.20, 18), tinMat);
  tin.position.set(-0.98, 1.66, 0.15); tbl.add(tin);
  const tinLid = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.03, 18), tinMat);
  tinLid.position.set(-0.98, 1.84, -0.06); tinLid.rotation.x = deg(64); tbl.add(tinLid);

  // Sterling's Plain Dry Bread Plate
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.38, 0.06, 20),
    new THREE.MeshStandardMaterial({ color: '#e6e2da', roughness: 0.32 })
  );
  plate.position.set(-0.05, 1.59, 0.20); tbl.add(plate);
  const bread = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.12, 0.46),
    new THREE.MeshStandardMaterial({ color: '#d4a36a', roughness: 0.88 })
  );
  bread.position.set(-0.05, 1.67, 0.20); bread.rotation.y = deg(12); tbl.add(bread);

  // Chipped Ceramic Mug
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.14, 0.30, 16),
    new THREE.MeshStandardMaterial({ color: '#58789c', roughness: 0.35 })
  );
  mug.position.set(0.62, 1.70, -0.32); tbl.add(mug);

  // CLUE 2: Crisp Diegetic WARD 4 — 6:00 PM Clinic Appointment Slip!
  const slipTex = makeCanvasSign(['CLINIC SLIP', 'WARD 4 • 6:00 PM'], {
    w: 512, h: 320, bg: '#f7f3e8', border: '#c43b46', colors: ['#b82c38', '#1d2738'], subline: 'PATIENT: STERLING',
  });
  const clinicSlip = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.03, 0.70),
    new THREE.MeshStandardMaterial({ map: slipTex, roughness: 0.75 })
  );
  clinicSlip.position.set(0.92, 1.58, 0.34);
  clinicSlip.rotation.y = deg(-14);
  tbl.add(clinicSlip);

  grp.add(tbl);

  // Warm overhead apartment tungsten bulb light
  const aptLight = new THREE.PointLight('#ffd294', 4.4, 24, 1.3);
  aptLight.position.set(0.5, 7.2, 0.5);
  grp.add(aptLight);

  return {
    group: grp,
    clinicSlip,
    heaterLight,
    aptLight,
    updateHeater(t) {
      heaterLight.intensity = 4.6 + Math.sin(t * 7.5) * 0.45 + Math.sin(t * 13.0) * 0.22;
    },
  };
}

/** 650 GPU-Instanced Falling 3D Rain Streaks (100% deterministic f(t), zero GC per frame) */
export function buildRainSystem3D(count = 650) {
  const geo = new THREE.CylinderGeometry(0.011, 0.011, 1.15, 4);
  const mat = new THREE.MeshBasicMaterial({
    color: '#b8d8ff', transparent: true, opacity: 0.34, depthWrite: false,
  });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.frustumCulled = false;

  const seeds = [];
  for (let i = 0; i < count; i++) {
    seeds.push({
      x: (hash01(i * 3 + 1) - 0.5) * 34,
      y0: hash01(i * 5 + 2) * 18,
      z: -6 + hash01(i * 7 + 3) * 24,
      speed: 14.5 + hash01(i * 11 + 4) * 6.5,
      scaleY: 0.75 + hash01(i * 13 + 5) * 0.7,
    });
  }

  const dummy = new THREE.Object3D();
  return {
    mesh: inst,
    update(t, opacity = 0.34, originX = 0) {
      inst.visible = opacity > 0.01;
      if (!inst.visible) return;
      mat.opacity = opacity;
      for (let i = 0; i < count; i++) {
        const s = seeds[i];
        const y = ((s.y0 - t * s.speed) % 18 + 18) % 18;
        const xDrift = -y * 0.08;
        dummy.position.set(originX + s.x + xDrift, y, s.z);
        dummy.rotation.set(0, 0, deg(-6));
        dummy.scale.set(1, s.scaleY, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    },
  };
}
