#!/usr/bin/env node
/**
 * Deterministic BlockSpin Match Simulator (Node.js)
 * Runs the ported GOJOSTRONG/Tetris-Battle-APK engine once and writes
 * projects/blockspin-town/assets/sim/matches-timeline.json containing:
 *   1. sim_cat_quarter    — King Tuna 1-paw drop clearing 1 lucky row (+$0.25!)
 *   2. sim_gary_losses    — Clumsy Gary vs NEO MASTER AI getting buried ($0.01!)
 *   3. sim_tournament_1v1 — Full ~28s 1v1 Gary vs Briggs showdown:
 *        - Phase 1 (~10.5s): Briggs dominates, pushes Gary to red DANGER! line
 *        - Phase 2 (~17.5s): Gary flips to NEO MASTER + SRS T-Spin mode,
 *          executes 3 chronological slow-mo ramps (T-SPIN DOUBLE -> B2B QUAD -> K.O.!)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createRng, BlockSpinPlayer, AIPlayer, canFit, Tetromino,
} from './engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJ_DIR = path.resolve(__dirname, '..', '..');
const SIM_DIR = path.join(PROJ_DIR, 'assets', 'sim');
fs.mkdirSync(SIM_DIR, { recursive: true });

class AIDriver {
  constructor(player, profile, rng) {
    this.player = player;
    this.ai = new AIPlayer(profile, rng);
    this.moveTimer = 0;
    this.dropTimer = 0;
    this.state = 'STEER';
    this.target = null;
    this.lastPiece = null;
    this.rotFails = 0;
    this.moveFails = 0;
    this.lifeMs = 0;
  }

  setProfile(profile, rng) {
    this.ai = new AIPlayer(profile, rng);
    this.target = null;
  }

  tick(dtMs, simTime, onEvent) {
    const pl = this.player;
    if (pl.isGameOver || !pl.currentPiece) return null;
    if (pl.currentPiece !== this.lastPiece || !this.target) {
      this.lastPiece = pl.currentPiece;
      this.target = this.ai.findBestMove(pl.board, pl.currentPiece, new Tetromino(pl.queue[0]));
      this.state = 'STEER';
      this.moveTimer = 0;
      this.dropTimer = 0;
      this.rotFails = 0;
      this.moveFails = 0;
      this.lifeMs = 0;
    }

    this.lifeMs += dtMs;
    if (this.lifeMs > 950) return this.performHardDrop(simTime, onEvent);

    if (this.state === 'STEER') {
      this.moveTimer += dtMs;
      if (this.moveTimer < this.ai.config.moveDelayMs) return null;
      this.moveTimer = 0;

      const p = pl.currentPiece;
      if (p.rotationIndex !== this.target.targetRotation) {
        const nextRot = (p.rotationIndex + 1) % 4;
        if (canFit(pl.board, new Tetromino(p.type, p.x, p.y, nextRot))) {
          p.rotationIndex = nextRot;
          onEvent('rotate', simTime);
        } else if (++this.rotFails >= 2) {
          this.target.targetRotation = p.rotationIndex;
        }
        return null;
      }

      if (p.x < this.target.targetX) {
        if (canFit(pl.board, new Tetromino(p.type, p.x + 1, p.y, p.rotationIndex))) {
          p.x++; onEvent('move', simTime);
        } else if (++this.moveFails >= 2) {
          this.state = 'DROP'; this.dropTimer = 0;
        }
        return null;
      }
      if (p.x > this.target.targetX) {
        if (canFit(pl.board, new Tetromino(p.type, p.x - 1, p.y, p.rotationIndex))) {
          p.x--; onEvent('move', simTime);
        } else if (++this.moveFails >= 2) {
          this.state = 'DROP'; this.dropTimer = 0;
        }
        return null;
      }
      this.state = 'DROP';
      this.dropTimer = 0;
    }

    if (this.state === 'DROP') {
      this.dropTimer += dtMs;
      if (this.dropTimer >= this.ai.config.dropDelayMs) {
        return this.performHardDrop(simTime, onEvent);
      }
    }
    return null;
  }

  performHardDrop(simTime, onEvent) {
    const pl = this.player;
    const p = pl.currentPiece;
    while (canFit(pl.board, new Tetromino(p.type, p.x, p.y + 1, p.rotationIndex))) p.y++;
    let wasRot = false, kickIdx = 0;
    if (this.target && this.target.tspinKick) {
      const tk = this.target.tspinKick;
      if (canFit(pl.board, new Tetromino(p.type, tk.kickX, tk.kickY, tk.nextRot))) {
        p.x = tk.kickX; p.y = tk.kickY; p.rotationIndex = tk.nextRot;
        wasRot = true; kickIdx = tk.kickIndex;
        onEvent('rotate', simTime);
      }
    }
    onEvent('harddrop', simTime);
    const res = pl.lockCurrentPiece(simTime, wasRot, kickIdx);
    this.target = null;
    return res;
  }
}

function simulateCatQuarter() {
  const rng = createRng(101);
  const p = new BlockSpinPlayer(rng, ['O', 'I', 'T', 'L', 'J']);
  p.board.grid[19] = [4, 4, 6, 6, 0, 0, 7, 7, 5, 5];
  p.board.grid[18] = [0, 0, 6, 0, 0, 0, 0, 7, 0, 0];
  p.currentPiece = new Tetromino('O', 4, 2, 0);

  const frames = [], events = [];
  for (let f = 0; f < 105; f++) {
    const t = f / 30;
    if (f === 30) {
      p.currentPiece.y = 18;
      events.push({ type: 'harddrop', t });
      p.lockCurrentPiece(t, false, 0);
      p.dollars = 0.25;
      p.lastBanner = { text: '+$0.25!', subtext: 'PAW CLEAR', color: '#4cff8f', t };
      events.push({ type: 'clear1', t });
      events.push({ type: 'quarter_clink', t: t + 0.08 });
    } else if (f < 30 && f % 6 === 0 && p.currentPiece.y < 8) {
      p.currentPiece.y++;
    }
    frames.push({ t: +t.toFixed(4), p1: p.snapshot() });
  }
  return { duration: 3.5, fps: 30, frames, events };
}

function simulateGaryLosses() {
  const rng1 = createRng(2026);
  const rng2 = createRng(9001);
  const gary = new BlockSpinPlayer(rng1);
  const bot = new BlockSpinPlayer(rng2);
  gary.dollars = 0.01;
  bot.dollars = 99999;
  const messy = [
    '0000000000', '0000000000', '0000000000', '0000000000',
    '0000000000', '0000000000', '0000000000', '0000000000',
    '0000000000', '0000000000', '0000000000', '0011005000',
    '0221045500', '0220344507', '6203340777', '6633011107',
    '8888088888', '8888088888', '8888088888', '8888088888',
  ];
  for (let y = 0; y < 20; y++) for (let x = 0; x < 10; x++) gary.board.grid[y][x] = messy[y].charCodeAt(x) - 48;

  const dGary = new AIDriver(gary, 'clumsy', rng1);
  const dBot = new AIDriver(bot, 'expert', rng2);
  const frames = [], events = [];
  const dt = 1000 / 30;
  let bolts = [];

  for (let f = 0; f < 240; f++) {
    const t = f / 30;
    const rG = dGary.tick(dt, t, (ev) => { if (ev === 'harddrop') events.push({ type: 'harddrop', side: 1, t }); });
    const rB = dBot.tick(dt, t, () => {});
    if (rB && rB.cleared > 0) {
      const atk = Math.max(2, rB.attack || 2);
      gary.incomingGarbage += atk;
      bot.linesSent += atk;
      bolts.push({ from: 2, to: 1, count: atk, t0: t, dur: 0.42, color: '#ff2344' });
      events.push({ type: 'garbage_out', side: 2, count: atk, t });
    }
    if (rG && rG.cleared === 0 && gary.incomingGarbage > 0) {
      const add = Math.min(3, gary.incomingGarbage);
      gary.incomingGarbage -= add;
      gary.addGarbageLines(add, 3);
      events.push({ type: 'garbage_in', side: 1, count: add, t });
    }
    if (f === 190 && !gary.isGameOver) {
      gary.addGarbageLines(5, 7);
      gary.isGameOver = true;
      events.push({ type: 'ko', side: 1, t });
    }
    bolts = bolts.filter((b) => t - b.t0 < b.dur);
    frames.push({ t: +t.toFixed(4), p1: gary.snapshot(), p2: bot.snapshot(), bolts: bolts.map((b) => ({ ...b })) });
  }
  return { duration: 8.0, fps: 30, frames, events };
}

function simulateTournament1v1() {
  const rngG = createRng(7777);
  const rngB = createRng(4242);
  const gary = new BlockSpinPlayer(rngG);
  const briggs = new BlockSpinPlayer(rngB);
  gary.dollars = 0.01;
  briggs.dollars = 25000;

  // Briggs starts with clean right-well stack ready to fire combos immediately!
  for (let y = 14; y < 20; y++) {
    for (let x = 0; x < 9; x++) briggs.board.grid[y][x] = ((x + y) % 6) + 1;
    briggs.board.grid[y][9] = 0;
  }
  briggs.queue.unshift('I', 'L', 'J', 'T', 'I', 'O', 'S', 'I', 'J', 'L');

  // Gary starts with shaky stack in Phase 1
  for (let y = 16; y < 20; y++) {
    for (let x = 0; x < 10; x++) gary.board.grid[y][x] = (x === 4 || (y === 16 && x > 6)) ? 0 : (((x * 3 + y) % 7) + 1);
  }

  const dGary = new AIDriver(gary, 'easy', rngG);
  const dBriggs = new AIDriver(briggs, 'expert', rngB);

  const rawFrames = [];
  const rawEvents = [];
  let bolts = [];
  const simFps = 60;
  const dt = 1000 / simFps;

  // Phase 1: 0 .. 9.6s (Briggs dominates, Gary pushed to red DANGER!)
  // Phase 2: 9.6s .. 21.8s (Gary awakens NEO MASTER -> blazing rally -> T-Spin Double -> B2B Quad -> K.O.!)
  const SWITCH_SIM_T = 9.6;
  const TSPIN_WINDOW_T = 13.6;
  const QUAD_WINDOW_T = 17.0;
  const KO_WINDOW_T = 20.6;

  let switched = false;
  let tspinSetup = false;
  let tspinDone = false;
  let quadSetup = false;
  let quadDone = false;
  let koDone = false;
  const slomoMarks = [];

  for (let f = 0; f < simFps * 25; f++) {
    const st = f / simFps;

    // Awakening switch -> Gary flips to blazing NEO MASTER speed!
    if (!switched && st >= SWITCH_SIM_T) {
      switched = true;
      dGary.setProfile('godly', rngG);
      dBriggs.setProfile('hard', rngB);
      gary.incomingGarbage = Math.max(gary.incomingGarbage, 5);
      rawEvents.push({ type: 'awaken', side: 1, simT: st });
    }

    // Slow-Mo #1: Sculpt clean SRS T-Spin Double pocket right as narrator hits "T-Spin Double!"
    if (switched && !tspinSetup && st >= TSPIN_WINDOW_T) {
      tspinSetup = true;
      const baseRow = 13;
      for (let y = 0; y < baseRow; y++) gary.board.grid[y].fill(0);
      const patExact = [
        '0000055000', // TR overhang at col 5 -> genuine 3-corner SRS T-Spin!
        '6440005221', // cols 3,4,5 open -> T-bar completes row!
        '4477077221', // col 4 open -> T-stem completes row!
        '1122334450', // col 9 right-well ready below!
        '2233445560',
        '3344556670',
        '4455667710',
      ];
      for (let k = 0; k < patExact.length && baseRow + k < 20; k++) {
        for (let x = 0; x < 10; x++) gary.board.grid[baseRow + k][x] = patExact[k].charCodeAt(x) - 48;
      }
      gary.incomingGarbage = Math.max(gary.incomingGarbage, 6);
      gary.currentPiece = new Tetromino('T', 3, 0, 0);
      gary.queue.unshift('J', 'L', 'S', 'Z');
      dGary.target = null;
      dGary.lastPiece = null;
      dGary.lifeMs = 0;
    }

    // Slow-Mo #2: Sculpt clean 4-row col-9 Quad well at bottom rows 16..19 right on "Back-to-back Quad!"
    if (switched && !quadSetup && st >= QUAD_WINDOW_T) {
      quadSetup = true;
      for (let r = 0; r < 16; r++) gary.board.grid[r][9] = 0;
      for (let r = 16; r < 20; r++) {
        for (let c = 0; c < 9; c++) gary.board.grid[r][c] = ((r * 3 + c) % 6) + 1;
        gary.board.grid[r][9] = 0;
      }
      gary.b2b = true;
      gary.currentPiece = new Tetromino('I', 3, 0, 0);
      gary.queue.unshift('T', 'L', 'J', 'I');
      dGary.target = null;
      dGary.lastPiece = null;
      dGary.lifeMs = 0;
    }

    // Keep Gary alive at intense red DANGER! during Phase 1 (never prematurely game-over before reveal!)
    if (!switched) {
      if (gary.isGameOver || gary.board.maxHeight() >= 15) {
        gary.isGameOver = false;
        for (let r = 0; r < 6; r++) gary.board.grid[r].fill(0);
        if (gary.currentPiece && gary.currentPiece.y < 0) gary.currentPiece.y = 0;
      }
    }
    // Keep Gary alive & Briggs surviving under pressure until KO_WINDOW_T so all 3 slow-mos land cleanly!
    if (switched && !koDone) {
      if (gary.isGameOver || gary.board.maxHeight() >= 16) {
        gary.isGameOver = false;
        for (let r = 0; r < 6; r++) gary.board.grid[r].fill(0);
      }
      if (st < KO_WINDOW_T - 0.6 && (briggs.isGameOver || briggs.board.maxHeight() >= 14)) {
        briggs.isGameOver = false;
        for (let r = 0; r < 7; r++) briggs.board.grid[r].fill(0);
        briggs.incomingGarbage = Math.min(briggs.incomingGarbage, 4);
      }
    }

    const rG = dGary.tick(dt, st, (ev) => rawEvents.push({ type: ev, side: 1, simT: st }));
    const rB = dBriggs.tick(dt, st, (ev) => rawEvents.push({ type: ev, side: 2, simT: st }));

    const handleResult = (side, res) => {
      if (!res) return;
      const attacker = side === 1 ? gary : briggs;
      const defender = side === 1 ? briggs : gary;
      if (res.cleared > 0) {
        let atk = res.attack;
        if (side === 2 && !switched) atk = Math.max(2, atk);
        if (side === 1 && switched) atk = Math.max(atk, res.cleared >= 4 ? 5 : (res.tspin.isTSpin ? 5 : atk));

        if (res.tspin.isTSpin) {
          rawEvents.push({ type: 'tspin', side, lines: res.cleared, simT: st });
          if (side === 1 && switched && !tspinDone) {
            tspinDone = true;
            slomoMarks.push({ simT: st, pre: 0.30, post: 0.30, label: 'T-SPIN DOUBLE!', focusSide: 1 });
          }
        } else {
          rawEvents.push({ type: `clear${Math.min(4, res.cleared)}`, side, simT: st });
          if (side === 1 && switched && tspinDone && !quadDone && res.cleared === 4 && st >= QUAD_WINDOW_T - 0.5) {
            quadDone = true;
            slomoMarks.push({ simT: st, pre: 0.28, post: 0.30, label: 'B2B QUAD!', focusSide: 1 });
          }
        }
        if (res.combo >= 1) rawEvents.push({ type: 'combo', side, combo: res.combo, simT: st });

        if (attacker.incomingGarbage > 0 && atk > 0) {
          const canceled = Math.min(attacker.incomingGarbage, atk);
          attacker.incomingGarbage -= canceled;
          atk -= canceled;
          if (canceled > 0) rawEvents.push({ type: 'cancel', side, count: canceled, simT: st });
        }
        if (atk > 0) {
          defender.incomingGarbage += atk;
          attacker.linesSent += atk;
          bolts.push({
            from: side, to: side === 1 ? 2 : 1, count: atk, t0: st, dur: 0.48,
            color: side === 1 ? '#00f5ff' : '#ff2a6d',
          });
          rawEvents.push({ type: 'garbage_out', side, count: atk, simT: st });
        }
        if (side === 1 && switched) {
          gary.dollars = Math.min(96500, Math.round(gary.dollars + atk * 6200 + res.cleared * 2600));
        }
      } else if (attacker.incomingGarbage > 0) {
        let cap = 5;
        if (side === 1 && !switched) cap = Math.min(3, Math.max(0, 14 - attacker.board.maxHeight()));
        if (side === 2 && st < KO_WINDOW_T - 0.4) cap = Math.min(3, Math.max(0, 13 - attacker.board.maxHeight()));
        const ins = Math.min(attacker.incomingGarbage, cap);
        if (ins > 0) {
          attacker.incomingGarbage -= ins;
          attacker.addGarbageLines(ins, side === 1 ? 4 : ((f % 7) + 1));
          rawEvents.push({ type: 'garbage_in', side, count: ins, simT: st });
        }
      }
    };

    handleResult(1, rG);
    handleResult(2, rB);

    // Final climactic slow-mo K.O. Slam!
    if (switched && !koDone && (st >= KO_WINDOW_T || (st >= KO_WINDOW_T - 0.6 && briggs.isGameOver))) {
      if (!briggs.isGameOver) {
        bolts.push({ from: 1, to: 2, count: 8, t0: st - 0.16, dur: 0.48, color: '#00f5ff' });
        briggs.addGarbageLines(Math.max(5, 20 - briggs.board.maxHeight()), 2);
        briggs.isGameOver = true;
      }
      koDone = true;
      gary.kos = 1;
      gary.dollars = 100000;
      gary.lastBanner = { text: 'VICTORY!', subtext: '+$100,000', color: '#4cff8f', t: st };
      slomoMarks.push({ simT: st, pre: 0.30, post: 0.35, label: 'K.O.!', focusSide: 1, isKO: true });
      rawEvents.push({ type: 'ko', side: 2, simT: st });
    }

    bolts = bolts.filter((b) => st - b.t0 < b.dur);
    rawFrames.push({
      simT: +st.toFixed(4),
      p1: gary.snapshot(),
      p2: briggs.snapshot(),
      bolts: bolts.map((b) => ({ ...b })),
    });
    if (koDone && st >= slomoMarks[slomoMarks.length - 1].simT + 1.2) break;
  }

  slomoMarks.sort((a, b) => a.simT - b.simT);

  // Build smooth 1.0x -> 0.20x -> 1.0x video-time warp curve!
  const simTotal = rawFrames[rawFrames.length - 1].simT;
  const warpTable = [];
  let vTime = 0;
  const stepSim = 1 / 60;
  for (let st = 0; st <= simTotal + 1e-6; st += stepSim) {
    let speed = 1.0;
    let activeSlomo = null;
    let flash = 0;
    for (const m of slomoMarks) {
      if (st >= m.simT - m.pre && st <= m.simT + m.post) {
        const dist = Math.abs(st - m.simT);
        const span = st < m.simT ? m.pre : m.post;
        const u = Math.min(1, dist / Math.max(0.01, span));
        const s = 0.20 + 0.80 * Math.pow(u, 1.75);
        if (s < speed) { speed = s; activeSlomo = m; }
      }
      if (Math.abs(st - m.simT) <= 0.025) flash = 1;
    }
    warpTable.push({
      vt: +vTime.toFixed(4),
      st: +st.toFixed(4),
      speed: +speed.toFixed(3),
      flash,
      slomoLabel: activeSlomo ? activeSlomo.label : '',
      focusSide: activeSlomo ? activeSlomo.focusSide : 0,
    });
    vTime += stepSim / speed;
  }

  const simToVideo = (targetSt) => {
    for (let i = 1; i < warpTable.length; i++) {
      if (warpTable[i].st >= targetSt) {
        const a = warpTable[i - 1], b = warpTable[i];
        const frac = (targetSt - a.st) / Math.max(1e-6, b.st - a.st);
        return a.vt + frac * (b.vt - a.vt);
      }
    }
    return vTime;
  };

  const warpedEvents = rawEvents.map((e) => ({ ...e, matchVt: +simToVideo(e.simT).toFixed(4) }));
  for (const m of slomoMarks) {
    warpedEvents.push({ type: 'slomo_in', label: m.label, simT: m.simT, matchVt: +simToVideo(m.simT - m.pre).toFixed(4) });
    warpedEvents.push({ type: 'slomo_peak', label: m.label, simT: m.simT, matchVt: +simToVideo(m.simT).toFixed(4) });
    warpedEvents.push({ type: 'slomo_out', label: m.label, simT: m.simT, matchVt: +simToVideo(m.simT + m.post).toFixed(4) });
  }
  warpedEvents.sort((a, b) => a.matchVt - b.matchVt);

  const warpedFrames = [];
  for (let vf = 0; vf <= Math.ceil(vTime * 30); vf++) {
    const vt = vf / 30;
    let lo = 0, hi = warpTable.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (warpTable[mid].vt < vt) lo = mid + 1; else hi = mid;
    }
    const w = warpTable[lo];
    const rf = rawFrames[Math.min(rawFrames.length - 1, Math.round(w.st * simFps))];
    warpedFrames.push({
      vt: +vt.toFixed(4),
      simT: w.st,
      speed: w.speed,
      flash: w.flash,
      slomoLabel: w.slomoLabel,
      focusSide: w.focusSide,
      p1: rf.p1,
      p2: rf.p2,
      bolts: rf.bolts,
    });
  }

  return {
    duration: +vTime.toFixed(3),
    switchMatchVt: +simToVideo(SWITCH_SIM_T).toFixed(3),
    koMatchVt: +simToVideo(slomoMarks[slomoMarks.length - 1].simT).toFixed(3),
    fps: 30,
    slomoMarks: slomoMarks.map((m) => ({ ...m, matchVt: +simToVideo(m.simT).toFixed(3) })),
    frames: warpedFrames,
    events: warpedEvents,
  };
}

const catSim = simulateCatQuarter();
const lossesSim = simulateGaryLosses();
const tourneySim = simulateTournament1v1();

const out = {
  generated: new Date().toISOString(),
  catQuarter: catSim,
  garyLosses: lossesSim,
  tournament1v1: tourneySim,
};

const outPath = path.join(SIM_DIR, 'matches-timeline.json');
fs.writeFileSync(outPath, JSON.stringify(out));
console.log('[OK] Simulated deterministic BlockSpin matches ->', outPath);
console.log(`  catQuarter:    ${catSim.frames.length} frames (${catSim.duration}s), events=${catSim.events.length}`);
console.log(`  garyLosses:    ${lossesSim.frames.length} frames (${lossesSim.duration}s), events=${lossesSim.events.length}`);
console.log(`  tournament1v1: ${tourneySim.frames.length} frames (${tourneySim.duration}s), switchVt=${tourneySim.switchMatchVt}s, koVt=${tourneySim.koMatchVt}s, slomos=${tourneySim.slomoMarks.length}`);
for (const m of tourneySim.slomoMarks) {
  console.log(`    [SLOMO] ${m.label} @ matchVt=${m.matchVt}s (simT=${m.simT.toFixed(2)}s)`);
}
