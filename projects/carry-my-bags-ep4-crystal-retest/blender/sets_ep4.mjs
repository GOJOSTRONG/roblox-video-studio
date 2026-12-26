// ============================================================================
// Episode 4: The Shattered Crystal — Brand-New Sunlit White-Marble Guild Hall
// + Midnight Capsule Apartment Sets (`sets_ep4.mjs`)
// ============================================================================
// Set 1 (`Guild hall`):
//   - Sunlit Ivory-White Marble floor & flanking colonnade (`X = ±11.2m`, leaving
//     the entire 20m-wide center hall 100% open for unobstructed duel cameras!)
//   - Grand Swinging Oak-and-Gold Entrance Doors (`Z = +20.0`) with dawn god rays
//   - Royal Crimson & Gold Carpet Runner (`Z = -10..+20`)
//   - Polished Marble Appraisal Counter (`X = -7.8, Z = +8.5, Y_top = 1.48m`)
//   - Gilded 3-Step Awakening Crystal Dais (`X = 0, Z = -5.5, Y_top = 0.54m`)
//   - Diegetic floating Scanner Readouts (`retest_e12.png` & `retest_err.png`)
//   - Breakable Marble Balustrade (`Balustrade_Intact` vs `Balustrade_Sheared`)
//   - Grand Sweeping Rear Stairs + Upper Chairman Inspection Balcony (`Y = 6.20m`)
// Set 2 (`Apartment`):
//   - Enclosed dark midnight apartment (`Y_ceil = 9.2m`, zero sky leak)
//   - Glowing red `00:00` digital wall clock + Master Tom hologram light cone
// ============================================================================
import * as T from 'three';

const EP4_PBR = '/projects/carry-my-bags-ep4-crystal-retest/assets/textures/pbr';
const EP4_DECAL = '/projects/carry-my-bags-ep4-crystal-retest/assets/textures/decals';
const EP2_PBR = '/projects/carry-my-bags-ep2/assets/textures/pbr';

function withAO(geo) {
  if (!geo.attributes.uv2 && geo.attributes.uv) geo.setAttribute('uv2', geo.attributes.uv);
  return geo;
}

class PBRLib {
  constructor(texLoader) {
    this.loader = texLoader;
    this.cache = new Map();
  }
  get(basePath, name, repX = 4, repY = 4, extra = {}) {
    const key = `${basePath}/${name}_${repX}_${repY}_${JSON.stringify(extra)}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const load = (sfx, isCol) => {
      const t = this.loader.load(`${basePath}/${name}_${sfx}.png`);
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(repX, repY);
      if (isCol) t.colorSpace = T.SRGBColorSpace;
      return t;
    };
    const m = new T.MeshStandardMaterial({
      name: `PBR_${name}`,
      map: load('col', true),
      normalMap: load('nrm', false),
      normalScale: new T.Vector2(extra.nrm ?? 1.15, extra.nrm ?? 1.15),
      roughnessMap: load('rgh', false),
      roughness: extra.roughness ?? 0.55,
      metalness: extra.metalness ?? 0.08,
      aoMap: load('ao', false),
      aoMapIntensity: extra.ao ?? 0.72,
      color: extra.color ?? 0xffffff,
      emissive: extra.emissive ?? 0x000000,
      emissiveIntensity: extra.emissiveIntensity ?? 0.0,
    });
    this.cache.set(key, m);
    return m;
  }
}

function addBox(parent, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0, name = '') {
  const m = new T.Mesh(withAO(new T.BoxGeometry(w, h, d)), mat);
  if (name) m.name = name;
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addCyl(parent, rt, rb, h, segs, mat, x, y, z, rx = 0, ry = 0, rz = 0, name = '') {
  const m = new T.Mesh(withAO(new T.CylinderGeometry(rt, rb, h, segs)), mat);
  if (name) m.name = name;
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function makeDecalPanel(texLoader, decalFile, w, h, name, opacity = 0.94) {
  const tex = texLoader.load(`${EP4_DECAL}/${decalFile}`);
  tex.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshBasicMaterial({
    name,
    map: tex,
    color: 0xffffff,
    transparent: true,
    opacity,
    side: T.DoubleSide,
  });
  mat.userData.shader = 'panel';
  const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
  m.name = name;
  return { mesh: m, mat };
}

function makeAmbientParticles(count, colorHex, size, area, name) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(count * 3), 3));
  const mat = new T.PointsMaterial({ color: colorHex, size, transparent: true, opacity: 0.78 });
  const pts = new T.Points(geo, mat);
  pts.name = name;
  pts.userData = { area, count };
  return pts;
}

export const DAIS_CENTER = Object.freeze({ x: 0.0, y: 0.54, z: -5.5 });
export const COUNTER_TOP = Object.freeze({ x: -7.5, y: 1.48, z: 8.5 });
export const BALCONY_DECK_Y = 6.20;

export function buildAllSetsEp4(scene, texLoader) {
  const pbr = new PBRLib(texLoader);
  const sets = {};
  const refs = { pillars: [] };

  // ==========================================================================
  // SET 1: Sunlit White-Marble & Gold Hunter Guild Hall (`Guild hall`)
  // ==========================================================================
  {
    const g = new T.Group();
    g.name = 'Guild hall';
    g.visible = false;
    scene.add(g);
    sets[1] = g;

    const mMarble = pbr.get(EP4_PBR, 'guild_white_marble', 9, 11, { roughness: 0.30, nrm: 0.95 });
    const mMarbleWall = pbr.get(EP4_PBR, 'guild_white_marble', 5, 3, { roughness: 0.42, nrm: 1.0, color: 0xf4efe6 });
    const mGold = pbr.get(EP4_PBR, 'guild_gold_trim', 2, 2, { roughness: 0.24, metalness: 0.88, nrm: 1.1 });
    const mCarpet = pbr.get(EP4_PBR, 'royal_crimson_carpet', 1, 8, { roughness: 0.86, nrm: 1.1 });
    const mOak = new T.MeshStandardMaterial({ color: 0x4c2e1e, roughness: 0.58, metalness: 0.08 });
    const mWarmWin = new T.MeshStandardMaterial({
      name: 'GuildSunWindow',
      color: 0xfff0cc,
      emissive: 0xffd288,
      emissiveIntensity: 2.2,
      roughness: 0.15,
    });
    const mCeil = new T.MeshStandardMaterial({ color: 0xe6dfd2, roughness: 0.72 });
    const mDarkStone = new T.MeshStandardMaterial({ color: 0x323848, roughness: 0.48, metalness: 0.32 });

    // Main Polished White-Marble Floor (Y = 0.0000!)
    const floor = new T.Mesh(withAO(new T.PlaneGeometry(36, 44)), mMarble);
    floor.rotation.x = -Math.PI * 0.5;
    floor.position.set(0, 0, 2);
    floor.receiveShadow = true;
    g.add(floor);

    // Royal Crimson & Gold Carpet Runner (`Z = -9.5..+20.0`, Y = +0.02)
    const carpet = new T.Mesh(withAO(new T.BoxGeometry(5.6, 0.04, 29.5)), mCarpet);
    carpet.position.set(0, 0.02, 5.25);
    carpet.receiveShadow = true;
    g.add(carpet);

    // Enclosed Vaulted Ceiling & Coffered Gold Beams (zero outdoor sky leak!)
    addBox(g, 36, 0.6, 44, mCeil, 0, 18.8, 2);
    for (let bz = -14; bz <= 18; bz += 8) {
      addBox(g, 34, 0.7, 0.85, mMarbleWall, 0, 18.2, bz);
      addBox(g, 34, 0.18, 0.96, mGold, 0, 17.8, bz);
    }

    // Rear Wall behind Balcony (`Z = -17.5`) + Front Entrance Wall (`Z = +20.2`) with Grand Doorway Opening!
    addBox(g, 36, 19.0, 1.0, mMarbleWall, 0, 9.5, -17.5);
    addBox(g, 14.0, 19.0, 1.0, mMarbleWall, -11.0, 9.5, 20.2);
    addBox(g, 14.0, 19.0, 1.0, mMarbleWall,  11.0, 9.5, 20.2);
    addBox(g, 9.2, 8.6, 1.2, mMarbleWall, 0, 14.7, 20.2);
    // Gold doorway arch lintel
    addBox(g, 9.2, 0.55, 1.45, mGold, 0, 10.5, 20.1);
    // Bright outdoor morning dawn backdrop plane right outside open doors (`Z = +23.5`)!
    const dawnBackdrop = new T.Mesh(new T.PlaneGeometry(14, 13), mWarmWin);
    dawnBackdrop.position.set(0, 6.2, 23.2);
    dawnBackdrop.rotation.y = Math.PI;
    g.add(dawnBackdrop);

    // SWINGING GRAND GUILD DOUBLE DOORS (pivoted cleanly at X = ±4.1, Z = +20.0!)
    const doorL = new T.Group();
    doorL.name = 'GuildDoor_L';
    doorL.position.set(-4.1, 0, 20.0);
    addBox(doorL, 4.05, 10.2, 0.34, mOak, 2.025, 5.1, 0);
    addBox(doorL, 3.65, 9.6, 0.40, mGold, 2.025, 5.1, 0);
    addBox(doorL, 3.25, 8.8, 0.44, mOak, 2.025, 5.1, 0);
    addBox(doorL, 0.24, 1.4, 0.54, mGold, 3.65, 4.2, 0);
    g.add(doorL);
    refs.doorL = doorL;

    const doorR = new T.Group();
    doorR.name = 'GuildDoor_R';
    doorR.position.set(4.1, 0, 20.0);
    addBox(doorR, 4.05, 10.2, 0.34, mOak, -2.025, 5.1, 0);
    addBox(doorR, 3.65, 9.6, 0.40, mGold, -2.025, 5.1, 0);
    addBox(doorR, 3.25, 8.8, 0.44, mOak, -2.025, 5.1, 0);
    addBox(doorR, 0.24, 1.4, 0.54, mGold, -3.65, 4.2, 0);
    g.add(doorR);
    refs.doorR = doorR;
    // Register swung-open oak door leaf zones so NO camera can ever back behind an open door panel!
    refs.pillars.push({ x: -3.4, z: 17.9, r: 2.1 }, { x: 3.4, z: 17.9, r: 2.1 });

    // East & West Sunlit Arched Window Walls (`X = ±16.0`)
    for (const side of [-1, 1]) {
      addBox(g, 1.0, 19.0, 44.0, mMarbleWall, side * 16.4, 9.5, 2.0);
      for (const wz of [-10, -2, 6, 14]) {
        const win = new T.Mesh(new T.PlaneGeometry(4.4, 9.2), mWarmWin);
        win.position.set(side * 15.82, 9.8, wz);
        win.rotation.y = side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
        g.add(win);
        // Gold arched window frame pillars
        addBox(g, 0.28, 9.6, 0.32, mGold, side * 15.72, 9.8, wz - 2.25);
        addBox(g, 0.28, 9.6, 0.32, mGold, side * 15.72, 9.8, wz + 2.25);
        addBox(g, 0.30, 0.35, 4.85, mGold, side * 15.72, 14.5, wz);
        addBox(g, 0.30, 0.35, 4.85, mGold, side * 15.72, 5.1, wz);
      }
    }

    // Flanking White-Marble Colonnade Pillars (`X = ±11.2`, keeping 20m center hall wide open!)
    for (const side of [-1, 1]) {
      for (const pz of [-10, -2, 6, 14]) {
        const px = side * 11.2;
        addBox(g, 2.3, 0.72, 2.3, mMarbleWall, px, 0.36, pz);
        addBox(g, 2.4, 0.18, 2.4, mGold, px, 0.78, pz);
        addCyl(g, 0.86, 0.96, 16.6, 16, mMarbleWall, px, 9.1, pz);
        addBox(g, 2.4, 0.45, 2.4, mGold, px, 17.5, pz);
        refs.pillars.push({ x: px, z: pz, r: 1.05 });
      }
    }

    // Polished Marble Appraisal Counter (`X = -7.8, Z = +8.5`, exact top Y = 1.48m!)
    const cnt = new T.Group();
    cnt.name = 'AppraisalCounter';
    addBox(cnt, 1.85, 1.34, 6.2, mMarbleWall, -7.8, 0.67, 8.5);
    addBox(cnt, 2.10, 0.14, 6.5, mMarble, -7.8, 1.41, 8.5);
    addBox(cnt, 2.16, 0.08, 6.56, mGold, -7.8, 1.32, 8.5);
    addBox(cnt, 0.14, 1.12, 5.6, mGold, -6.86, 0.66, 8.5);
    g.add(cnt);
    refs.pillars.push({ x: -7.8, z: 8.5, r: 1.45 });

    // Gilded 3-Step Awakening Crystal Dais (`X = 0, Z = -5.5`, exact deck top Y = 0.54m!)
    const dais = new T.Group();
    dais.name = 'CrystalDais';
    dais.position.set(DAIS_CENTER.x, 0, DAIS_CENTER.z);
    addCyl(dais, 5.35, 5.50, 0.18, 24, mMarble, 0, 0.09, 0);
    addCyl(dais, 4.90, 5.02, 0.18, 24, mMarble, 0, 0.27, 0);
    addCyl(dais, 4.45, 4.55, 0.18, 24, mMarble, 0, 0.45, 0);
    // Gold inlaid step trims
    addCyl(dais, 5.38, 5.38, 0.05, 24, mGold, 0, 0.17, 0);
    addCyl(dais, 4.93, 4.93, 0.05, 24, mGold, 0, 0.35, 0);
    addCyl(dais, 4.48, 4.48, 0.05, 24, mGold, 0, 0.53, 0);
    g.add(dais);

    // Diegetic Floating Scanner Readouts positioned cleanly ABOVE Gary's 5.3m crown (`Y = 6.08m`)!
    const e12Panel = makeDecalPanel(texLoader, 'retest_e12.png', 2.85, 1.78, 'RetestReadout_E12', 0.96);
    e12Panel.mesh.position.set(0.28, 6.08, -4.65);
    e12Panel.mesh.visible = false;
    g.add(e12Panel.mesh);
    refs.e12Panel = e12Panel;

    const errPanel = makeDecalPanel(texLoader, 'retest_err.png', 2.95, 1.85, 'RetestReadout_ERR', 0.98);
    errPanel.mesh.position.set(0.28, 6.08, -4.65);
    errPanel.mesh.visible = false;
    g.add(errPanel.mesh);
    refs.errPanel = errPanel;

    // SWAPPABLE MARBLE BALUSTRADE RAIL (`X = -5.8, Z = +1.8`) — sheared in half by Kael's Sc 10 Cyclone Sweep!
    const railIntact = new T.Group();
    railIntact.name = 'Balustrade_Intact';
    railIntact.position.set(-5.8, 0, 1.8);
    addBox(railIntact, 0.52, 0.22, 4.4, mMarbleWall, 0, 0.11, 0);
    addBox(railIntact, 0.56, 0.20, 4.5, mMarble, 0, 1.56, 0);
    addBox(railIntact, 0.60, 0.08, 4.54, mGold, 0, 1.66, 0);
    for (const bz of [-1.7, -0.85, 0, 0.85, 1.7]) {
      addCyl(railIntact, 0.14, 0.16, 1.32, 10, mMarbleWall, 0, 0.86, bz);
    }
    g.add(railIntact);
    refs.railIntact = railIntact;

    const railSheared = new T.Group();
    railSheared.name = 'Balustrade_Sheared';
    railSheared.position.set(-5.8, 0, 1.8);
    railSheared.visible = false;
    addBox(railSheared, 0.52, 0.22, 4.4, mMarbleWall, 0, 0.11, 0);
    // Clean diagonal laser/halberd shear leaving broken jagged stubs + fallen top cap!
    addBox(railSheared, 0.56, 0.20, 1.65, mMarble, 0, 1.56, -1.35);
    addBox(railSheared, 0.56, 0.20, 1.85, mMarble, -0.95, 0.26, 1.45, 0.14, 0.42, -0.35);
    for (const bz of [-1.7, -0.85]) addCyl(railSheared, 0.14, 0.16, 1.32, 10, mMarbleWall, 0, 0.86, bz);
    for (const bz of [0.0, 0.85, 1.7]) addCyl(railSheared, 0.15, 0.16, 0.52, 10, mDarkStone, 0, 0.42, bz);
    g.add(railSheared);
    refs.railSheared = railSheared;

    // GRAND REAR STAIRS & UPPER CHAIRMAN INSPECTION BALCONY (`Z = -13.6, Y = 6.20m`)!
    const balc = new T.Group();
    balc.name = 'ChairmanBalcony';
    // Balcony supporting wall & gilded arch underpass
    addBox(balc, 22.0, 6.2, 4.2, mMarbleWall, 0, 3.1, -14.8);
    addBox(balc, 22.6, 0.45, 5.4, mMarble, 0, BALCONY_DECK_Y - 0.22, -14.2);
    addBox(balc, 22.8, 0.18, 5.5, mGold, 0, BALCONY_DECK_Y - 0.46, -14.2);
    // Balcony front rail (`Z = -11.65`, Y = 6.20..7.55) — low enough so Chairman's chest, tablet & face stay 100% clear!
    addBox(balc, 22.4, 0.18, 0.36, mMarble, 0, BALCONY_DECK_Y + 1.24, -11.65);
    addBox(balc, 22.5, 0.08, 0.40, mGold, 0, BALCONY_DECK_Y + 1.34, -11.65);
    for (let bx = -10.0; bx <= 10.0; bx += 2.0) {
      addCyl(balc, 0.11, 0.13, 1.18, 8, mMarbleWall, bx, BALCONY_DECK_Y + 0.62, -11.65);
    }
    // Flanking Grand Marble Stairs descending forward from Balcony (`X = ±8.2`, `Z = -11.8..-7.0`)!
    for (const side of [-1, 1]) {
      for (let st = 0; st < 10; st++) {
        const sy = (st + 1) * 0.58;
        const sz = -7.2 - st * 0.54;
        addBox(balc, 3.6, 0.58, 0.64, mMarble, side * 8.4, sy - 0.29, sz);
        addBox(balc, 3.66, 0.06, 0.66, mGold, side * 8.4, sy - 0.02, sz);
      }
    }
    g.add(balc);

    // Subtle Golden Sunrise Light Shafts high near the arched doorway & East windows (never fogs character faces!)
    const raysGrp = new T.Group();
    raysGrp.name = 'GuildDawnRays';
    const mRay = new T.MeshBasicMaterial({ name: 'GuildRayMat', color: 0xffd288, transparent: true, opacity: 0.10, side: T.DoubleSide });
    mRay.userData.shader = 'rays';
    for (const [rx, ry, rz, rt, rb, rh, rotX, rotZ] of [
      [-2.8, 12.2, 18.2, 1.0, 2.6, 14, -0.45, -0.18],
      [ 2.8, 12.2, 18.2, 1.0, 2.6, 14, -0.45,  0.18],
      [11.5, 11.4,  4.0, 1.1, 3.2, 18,  0.04,  0.62],
      [11.5, 11.4, -4.0, 1.1, 3.2, 18,  0.04,  0.62],
    ]) {
      const beam = new T.Mesh(new T.CylinderGeometry(rt, rb, rh, 14, 1, true), mRay);
      beam.position.set(rx, ry, rz);
      beam.rotation.set(rotX, 0, rotZ);
      raysGrp.add(beam);
    }
    g.add(raysGrp);
    refs.dawnRays = raysGrp;
    refs.dawnRayMat = mRay;

    // 14 Ballistic White-Marble Floor & Rail Debris Chunks (Sc 09 Qi surge & Sc 10 rail shear!)
    refs.marbleDebris = [];
    for (let i = 0; i < 14; i++) {
      const sh = new T.Mesh(new T.DodecahedronGeometry(0.20 + (i % 4) * 0.07, 0), mMarbleWall);
      sh.name = `MarbleDebris_${i}`;
      sh.visible = false;
      sh.castShadow = true;
      sh.userData = {
        ang: (i / 14) * Math.PI * 2 + (i % 3) * 0.3,
        spd: 4.5 + (i % 5) * 1.6,
        vy: 4.6 + (i % 4) * 1.8,
      };
      g.add(sh);
      refs.marbleDebris.push(sh);
    }

    // Ambient Sunlit Golden Dust Motes & Falling Rose-Gold Mount Hua Petals!
    refs.guildDust = makeAmbientParticles(80, 0xffe4a8, 0.14, { x: 24, y: 14, z: 30 }, 'GuildSunMotes');
    g.add(refs.guildDust);
    refs.plumPetals = makeAmbientParticles(96, 0xff6294, 0.24, { x: 22, y: 14, z: 24 }, 'PlumPetals');
    refs.plumPetals.visible = false;
    g.add(refs.plumPetals);
  }

  // ==========================================================================
  // SET 2: Midnight Apartment (`Apartment`) — Sc 15–16 Cliffhanger Epilogue
  // ==========================================================================
  {
    const g = new T.Group();
    g.name = 'Apartment';
    g.visible = false;
    scene.add(g);
    sets[2] = g;

    const mWood = pbr.get(EP2_PBR, 'apt_wood', 4, 4, { roughness: 0.62, nrm: 1.15 });
    const mWall = pbr.get(EP2_PBR, 'apt_plaster', 3, 2, { roughness: 0.90, nrm: 1.0, color: 0x262c38 });
    const mCeil = new T.MeshStandardMaterial({ color: 0x12161e, roughness: 0.95 });
    const mTrim = new T.MeshStandardMaterial({ color: 0x1e222c, roughness: 0.65, metalness: 0.28 });
    const mRug = new T.MeshStandardMaterial({ color: 0x242834, roughness: 0.96 });

    const fl = new T.Mesh(withAO(new T.PlaneGeometry(18, 18)), mWood);
    fl.rotation.x = -Math.PI * 0.5;
    fl.receiveShadow = true;
    g.add(fl);
    addBox(g, 18, 0.4, 18, mCeil, 0, 9.2, 0, 0, 0, 0, 'Apt_Ceiling');
    addBox(g, 18, 9.4, 0.5, mWall, 0, 4.7, -7.2, 0, 0, 0, 'Apt_BackWall');
    addBox(g, 0.5, 9.4, 18, mWall, -8.2, 4.7, 0, 0, 0, 0, 'Apt_LeftWall');
    addBox(g, 0.5, 9.4, 18, mWall,  8.2, 4.7, 0, 0, 0, 0, 'Apt_RightWall');
    addBox(g, 18, 9.4, 0.5, mWall, 0, 4.7,  9.0, 0, 0, 0, 'Apt_FrontWall');
    addBox(g, 5.6, 0.04, 6.4, mRug, 0.0, 0.02, 0.2);
    addBox(g, 3.6, 0.18, 1.8, mTrim, -5.2, 2.45, -5.4);
    addBox(g, 0.16, 2.4, 1.6, mTrim, -6.8, 1.2, -5.4);
    addBox(g, 0.16, 2.4, 1.6, mTrim, -3.6, 1.2, -5.4);

    // Crisp Glowing Red `00:00` Digital LED Wall Clock mounted on back wall (`Z = -6.86`)!
    addBox(g, 2.85, 1.40, 0.16, mTrim, 3.3, 5.3, -6.92, 0, 0, 0, 'WallClockFrame');
    const clockPanel = makeDecalPanel(texLoader, 'clock_0000.png', 2.65, 1.26, 'WallClock_0000', 0.98);
    clockPanel.mesh.position.set(3.3, 5.3, -6.80);
    g.add(clockPanel.mesh);
    refs.clockPanel = clockPanel;

    // Crisp translucent Cyan-Gold Master Tom Hologram Projector Beam (subtle opacity so Tom's face stays razor sharp!)
    const mHoloBeam = new T.MeshBasicMaterial({ name: 'HoloConeMat', color: 0x3ce0ff, transparent: true, opacity: 0.14, side: T.DoubleSide });
    mHoloBeam.userData.shader = 'rays';
    const holoBeam = new T.Mesh(new T.CylinderGeometry(1.55, 0.50, 5.2, 20, 1, true), mHoloBeam);
    holoBeam.name = 'HoloProjectorCone';
    holoBeam.position.set(0.0, 3.45, -0.45);
    holoBeam.visible = false;
    g.add(holoBeam);
    refs.holoBeam = holoBeam;
    refs.holoBeamMat = mHoloBeam;
  }

  return { sets, refs };
}
