/**
 * Deterministic BlockSpin Simulation Engine
 * Ported faithfully from GOJOSTRONG/Tetris-Battle-APK (shapes.ts, Board.ts,
 * Tetromino.ts, LineClearing.ts, TSpin.ts, Game.ts, AIPlayer.ts, AIGame.ts)
 * with seeded PRNG, dual-AI 1v1 simulation, and SRS T-Spin targeting for NEO MASTER.
 */

export const PIECE_TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
export const TYPE_TO_ID = { I: 1, O: 2, T: 3, S: 4, Z: 5, J: 6, L: 7 };
export const ID_TO_COLOR = {
  1: '#00f5ff',
  2: '#ffeb3b',
  3: '#bf36f4',
  4: '#00e676',
  5: '#ff1744',
  6: '#2979ff',
  7: '#ff9100',
  8: '#737f96', // Garbage block
};

export const COLORS = {
  I: '#00f5ff',
  O: '#ffeb3b',
  T: '#bf36f4',
  S: '#00e676',
  Z: '#ff1744',
  J: '#2979ff',
  L: '#ff9100',
};

export const SHAPES = {
  I: [
    [[0, 0], [0, 1], [0, 2], [0, 3]],
    [[0, 2], [1, 2], [2, 2], [3, 2]],
    [[2, 0], [2, 1], [2, 2], [2, 3]],
    [[0, 1], [1, 1], [2, 1], [3, 1]],
  ],
  O: [
    [[0, 0], [0, 1], [1, 0], [1, 1]],
    [[0, 0], [0, 1], [1, 0], [1, 1]],
    [[0, 0], [0, 1], [1, 0], [1, 1]],
    [[0, 0], [0, 1], [1, 0], [1, 1]],
  ],
  T: [
    [[0, 1], [1, 0], [1, 1], [1, 2]],
    [[0, 1], [1, 1], [1, 2], [2, 1]],
    [[1, 0], [1, 1], [1, 2], [2, 1]],
    [[0, 1], [1, 0], [1, 1], [2, 1]],
  ],
  S: [
    [[0, 1], [0, 2], [1, 0], [1, 1]],
    [[0, 1], [1, 1], [1, 2], [2, 2]],
    [[1, 1], [1, 2], [2, 0], [2, 1]],
    [[0, 0], [1, 0], [1, 1], [2, 1]],
  ],
  Z: [
    [[0, 0], [0, 1], [1, 1], [1, 2]],
    [[0, 2], [1, 1], [1, 2], [2, 1]],
    [[1, 0], [1, 1], [2, 1], [2, 2]],
    [[0, 1], [1, 0], [1, 1], [2, 0]],
  ],
  J: [
    [[0, 0], [1, 0], [1, 1], [1, 2]],
    [[0, 1], [0, 2], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [1, 2], [2, 2]],
    [[0, 1], [1, 1], [2, 0], [2, 1]],
  ],
  L: [
    [[0, 2], [1, 0], [1, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [2, 2]],
    [[1, 0], [1, 1], [1, 2], [2, 0]],
    [[0, 0], [0, 1], [1, 1], [2, 1]],
  ],
};

export const SRS_KICKS_JLSTZ = {
  '0->1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '1->0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '1->2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '2->1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '2->3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '3->2': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '3->0': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '0->3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
};

export const SRS_KICKS_I = {
  '0->1': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '1->0': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '1->2': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  '2->1': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '2->3': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '3->2': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '3->0': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '0->3': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
};

export function getWallKicks(type, fromRot, toRot) {
  if (type === 'O') return [[0, 0]];
  const key = `${fromRot}->${toRot}`;
  return (type === 'I' ? SRS_KICKS_I[key] : SRS_KICKS_JLSTZ[key]) || [[0, 0]];
}

export function createRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Board {
  constructor(width = 10, height = 20) {
    this.width = width;
    this.height = height;
    this.grid = Array.from({ length: height }, () => new Array(width).fill(0));
  }
  clone() {
    const b = new Board(this.width, this.height);
    b.grid = this.grid.map((r) => [...r]);
    return b;
  }
  isValidPosition(x, y) {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }
  isCellEmpty(x, y) {
    return this.isValidPosition(x, y) && this.grid[y][x] === 0;
  }
  setCell(x, y, v) {
    if (!this.isValidPosition(x, y)) return false;
    this.grid[y][x] = v;
    return true;
  }
  maxHeight() {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.grid[y][x] !== 0) return this.height - y;
      }
    }
    return 0;
  }
}

export class Tetromino {
  constructor(type, x = 3, y = 0, rotationIndex = 0) {
    this.type = type;
    this.x = x;
    this.y = y;
    this.rotationIndex = rotationIndex;
    this.color = COLORS[type] || '#ffffff';
  }
  getBlocks() {
    const sh = SHAPES[this.type][this.rotationIndex];
    return sh.map(([r, c]) => ({ x: this.x + c, y: this.y + r }));
  }
  move(dx, dy) { this.x += dx; this.y += dy; }
  rotate() { this.rotationIndex = (this.rotationIndex + 1) % 4; }
  clone() { return new Tetromino(this.type, this.x, this.y, this.rotationIndex); }
}

export function canFit(board, piece) {
  return piece.getBlocks().every((b) => {
    if (b.x < 0 || b.x >= board.width || b.y >= board.height) return false;
    if (b.y < 0) return true;
    return board.isCellEmpty(b.x, b.y);
  });
}

export function findCompleteLines(board) {
  const out = [];
  for (let y = board.height - 1; y >= 0; y--) {
    if (board.grid[y].every((c) => c !== 0)) out.push(y);
  }
  return out;
}

export function clearLines(board, rows) {
  if (!rows.length) return;
  const set = new Set(rows);
  const kept = [];
  for (let y = 0; y < board.height; y++) {
    if (!set.has(y)) kept.push([...board.grid[y]]);
  }
  while (kept.length < board.height) kept.unshift(new Array(board.width).fill(0));
  board.grid = kept;
}

export function detectTSpin(board, piece, lastWasRotate, kickIndex, linesCleared) {
  if (!lastWasRotate || linesCleared <= 0) {
    return { isTSpin: false, isMini: false, name: '' };
  }
  if (piece.type === 'T') {
    const cx = piece.x + 1, cy = piece.y + 1;
    const corners = [
      { x: cx - 1, y: cy - 1 }, { x: cx + 1, y: cy - 1 },
      { x: cx + 1, y: cy + 1 }, { x: cx - 1, y: cy + 1 },
    ];
    const occ = corners.map((p) => {
      if (p.x < 0 || p.x >= board.width || p.y >= board.height) return true;
      if (p.y < 0) return false;
      return !board.isCellEmpty(p.x, p.y);
    });
    if (occ.filter(Boolean).length < 3) return { isTSpin: false, isMini: false, name: '' };
    const fronts = [
      [0, 1], [1, 2], [2, 3], [3, 0],
    ][piece.rotationIndex];
    const fOcc = (occ[fronts[0]] ? 1 : 0) + (occ[fronts[1]] ? 1 : 0);
    const isMini = fOcc < 2 && kickIndex !== 4;
    const suffix = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'QUAD'][linesCleared] || `${linesCleared}L`;
    return {
      isTSpin: true,
      isMini,
      name: isMini ? `T-SPIN MINI ${suffix}` : `T-SPIN ${suffix}`,
    };
  }
  return { isTSpin: false, isMini: false, name: '' };
}

// =============================================================================
// AI PLAYER — Verbatim Dellacherie + 2-Ply Lookahead + T-Spin & Clumsy Profiles
// =============================================================================

export const AI_PROFILES = {
  cat_paw: {
    label: 'KING TUNA',
    moveDelayMs: 165,
    dropDelayMs: 260,
    mistakeChance: 0.45,
    useLookahead: false,
    seekTSpin: false,
  },
  clumsy: {
    label: 'GARY',
    moveDelayMs: 78,
    dropDelayMs: 95,
    mistakeChance: 0.78,
    useLookahead: false,
    seekTSpin: false,
  },
  easy: {
    label: 'ROOKIE',
    moveDelayMs: 68,
    dropDelayMs: 95,
    mistakeChance: 0.24,
    useLookahead: false,
    seekTSpin: false,
  },
  hard: {
    label: 'PRO',
    moveDelayMs: 32,
    dropDelayMs: 36,
    mistakeChance: 0.0,
    useLookahead: true,
    seekTSpin: false,
  },
  expert: {
    label: 'BOT',
    moveDelayMs: 24,
    dropDelayMs: 26,
    mistakeChance: 0.0,
    useLookahead: true,
    seekTSpin: false,
  },
  godly: {
    label: 'CHAMPION',
    moveDelayMs: 14,
    dropDelayMs: 12,
    mistakeChance: 0.0,
    useLookahead: true,
    seekTSpin: true,
  },
};

export class AIPlayer {
  constructor(profile = 'expert', rng = Math.random) {
    this.profile = profile;
    this.config = AI_PROFILES[profile] || AI_PROFILES.expert;
    this.rng = rng;
  }

  evaluatePlacement(board, piece, isTSpinClear = false) {
    const blocks = piece.getBlocks();
    const avgY = blocks.reduce((s, b) => s + b.y, 0) / blocks.length;
    const landingHeight = board.height - avgY;

    const tmp = board.clone();
    for (const b of blocks) {
      if (tmp.isValidPosition(b.x, b.y)) tmp.setCell(b.x, b.y, TYPE_TO_ID[piece.type] || 1);
    }

    const complete = findCompleteLines(tmp);
    const linesCleared = complete.length;
    if (linesCleared > 0) clearLines(tmp, complete);

    const heights = new Array(tmp.width).fill(0);
    for (let x = 0; x < tmp.width; x++) {
      for (let y = 0; y < tmp.height; y++) {
        if (!tmp.isCellEmpty(x, y)) {
          heights[x] = tmp.height - y;
          break;
        }
      }
    }
    const aggH = heights.reduce((a, b) => a + b, 0);
    const maxH = Math.max(...heights);

    let lineBonus = 0;
    if (isTSpinClear && linesCleared >= 2) lineBonus = 6200 + linesCleared * 1100;
    else if (linesCleared === 4) lineBonus = 4800;
    else if (linesCleared === 3) lineBonus = 1900;
    else if (linesCleared === 2) lineBonus = 850;
    else if (linesCleared === 1) lineBonus = 360;

    let rowTrans = 0;
    for (let y = 0; y < tmp.height; y++) {
      if (tmp.isCellEmpty(0, y)) rowTrans++;
      for (let x = 0; x < tmp.width - 1; x++) {
        if (tmp.isCellEmpty(x, y) !== tmp.isCellEmpty(x + 1, y)) rowTrans++;
      }
      if (tmp.isCellEmpty(tmp.width - 1, y)) rowTrans++;
    }

    let colTrans = 0;
    for (let x = 0; x < tmp.width; x++) {
      let seen = false;
      for (let y = 0; y < tmp.height - 1; y++) {
        const c1 = !tmp.isCellEmpty(x, y);
        const c2 = !tmp.isCellEmpty(x, y + 1);
        if (c1) seen = true;
        if (seen && c1 !== c2) colTrans++;
      }
      if (tmp.isCellEmpty(x, tmp.height - 1)) colTrans++;
    }

    let holes = 0, blockedHoles = 0;
    for (let x = 0; x < tmp.width; x++) {
      let seen = false, above = 0;
      for (let y = 0; y < tmp.height; y++) {
        if (!tmp.isCellEmpty(x, y)) { seen = true; above++; }
        else if (seen) { holes++; blockedHoles += above; }
      }
    }

    let rowReady = 0;
    for (let y = 0; y < tmp.height; y++) {
      let filled = 0;
      for (let x = 0; x < tmp.width; x++) if (!tmp.isCellEmpty(x, y)) filled++;
      if (filled === tmp.width - 1) rowReady += 36;
      else if (filled === tmp.width - 2) rowReady += 12;
    }

    // Well column 9 bonus for Quad builds
    let wellBonus = 0;
    const wCol = tmp.width - 1;
    const wellDepth = heights[wCol - 1] - heights[wCol];
    if (wellDepth >= 2 && wellDepth <= 5 && heights[wCol] <= 12) wellBonus += wellDepth * 22;

    let intWell = 0;
    for (let x = 1; x < tmp.width - 1; x++) {
      const d = Math.min(heights[x - 1], heights[x + 1]) - heights[x];
      if (d >= 2) intWell += d * 45;
    }

    let bump = 0;
    for (let x = 0; x < tmp.width - 2; x++) bump += Math.abs(heights[x] - heights[x + 1]);
    const dangerPen = maxH > 13 ? (maxH - 13) * 55 : 0;

    return (
      lineBonus + rowReady + wellBonus
      - landingHeight * 4.5
      - rowTrans * 3.5
      - colTrans * 8.5
      - holes * 75.0
      - blockedHoles * 8.0
      - intWell
      - bump * 2.0
      - aggH * 0.40
      - dangerPen
    );
  }

  generateMoves(board, piece) {
    const moves = [];
    const rots = piece.type === 'O' ? 1 : 4;
    for (let rot = 0; rot < rots; rot++) {
      for (let x = -2; x <= board.width + 1; x++) {
        const test = new Tetromino(piece.type, x, 0, rot);
        if (!canFit(board, test)) {
          test.y = -1;
          if (!canFit(board, test)) continue;
        }
        while (canFit(board, new Tetromino(piece.type, test.x, test.y + 1, rot))) test.y++;
        const sc = this.evaluatePlacement(board, test, false);
        moves.push({ targetRotation: rot, targetX: x, score: sc, tspinKick: null });

        // Optional SRS T-Spin tuck search for godly profile!
        if (this.config.seekTSpin && piece.type === 'T') {
          for (const dir of [1, 3]) {
            const nextRot = (rot + dir) % 4;
            const kicks = getWallKicks('T', rot, nextRot);
            for (let ki = 0; ki < kicks.length; ki++) {
              const [kx, ky] = kicks[ki];
              const spun = new Tetromino('T', test.x + kx, test.y + ky, nextRot);
              if (!canFit(board, spun)) continue;
              // Must rest on ground
              if (canFit(board, new Tetromino('T', spun.x, spun.y + 1, nextRot))) continue;
              const tmp = board.clone();
              for (const b of spun.getBlocks()) if (tmp.isValidPosition(b.x, b.y)) tmp.setCell(b.x, b.y, 3);
              const cl = findCompleteLines(tmp).length;
              if (cl >= 1) {
                const res = detectTSpin(board, spun, true, ki, cl);
                if (res.isTSpin && !res.isMini) {
                  const tsc = this.evaluatePlacement(board, spun, true);
                  moves.push({
                    targetRotation: rot,
                    targetX: x,
                    score: tsc,
                    tspinKick: { nextRot, kickX: spun.x, kickY: spun.y, kickIndex: ki },
                  });
                }
              }
              break; // First valid SRS kick is what real rotation executes
            }
          }
        }
      }
    }
    moves.sort((a, b) => b.score - a.score);
    return moves;
  }

  findBestMove(board, piece, nextPiece) {
    const moves = this.generateMoves(board, piece);
    if (!moves.length) return { targetRotation: 0, targetX: piece.x, score: -9999, tspinKick: null };

    if (this.profile === 'clumsy') {
      // Deliberately pick awkward bad placements most of the time so Gary clearly plays badly!
      if (this.rng() < this.config.mistakeChance && moves.length > 4) {
        const idx = Math.min(moves.length - 1, Math.floor(moves.length * (0.55 + this.rng() * 0.35)));
        return moves[idx];
      }
      return moves[Math.min(2, moves.length - 1)];
    }

    if (this.config.useLookahead && nextPiece && moves.length > 1) {
      const top = moves.slice(0, Math.min(3, moves.length));
      for (const m of top) {
        if (m.tspinKick) continue; // T-Spin already evaluated strongly
        const tmp = board.clone();
        const tp = new Tetromino(piece.type, m.targetX, 0, m.targetRotation);
        if (!canFit(tmp, tp)) tp.y = -1;
        while (canFit(tmp, new Tetromino(piece.type, tp.x, tp.y + 1, m.targetRotation))) tp.y++;
        for (const b of tp.getBlocks()) if (tmp.isValidPosition(b.x, b.y)) tmp.setCell(b.x, b.y, TYPE_TO_ID[piece.type]);
        const cl = findCompleteLines(tmp);
        if (cl.length) clearLines(tmp, cl);
        const nxt = this.generateMoves(tmp, nextPiece);
        if (nxt.length) m.score = m.score * 0.72 + nxt[0].score * 0.28;
      }
      top.sort((a, b) => b.score - a.score);
      return top[0];
    }

    if (this.config.mistakeChance > 0 && this.rng() < this.config.mistakeChance && moves.length > 3) {
      return moves[Math.floor(this.rng() * 3)];
    }
    return moves[0];
  }
}

export class BlockSpinPlayer {
  constructor(rng, fixedQueue = null) {
    this.rng = rng;
    this.board = new Board(10, 20);
    this.bag = [];
    this.queue = [];
    if (fixedQueue) this.queue.push(...fixedQueue);
    this.refillQueue();
    this.currentPiece = null;
    this.heldPiece = null;
    this.score = 0;
    this.linesCleared = 0;
    this.combo = -1;
    this.b2b = false;
    this.isGameOver = false;
    this.incomingGarbage = 0;
    this.linesSent = 0;
    this.kos = 0;
    this.dollars = 0;
    this.lastBanner = null;
    this.lastClearEffect = null;
    this.spawnNext();
  }

  refillQueue() {
    while (this.queue.length < 7) {
      const b = [...PIECE_TYPES];
      for (let i = b.length - 1; i > 0; i--) {
        const j = Math.floor(this.rng() * (i + 1));
        [b[i], b[j]] = [b[j], b[i]];
      }
      this.queue.push(...b);
    }
  }

  spawnNext() {
    this.refillQueue();
    const type = this.queue.shift();
    this.refillQueue();
    const p = new Tetromino(type, 3, 0, 0);
    if (!canFit(this.board, p)) {
      p.y = -1;
      if (!canFit(this.board, p)) {
        this.isGameOver = true;
      }
    }
    this.currentPiece = p;
  }

  getGhostY() {
    if (!this.currentPiece) return 0;
    const g = this.currentPiece.clone();
    while (canFit(this.board, new Tetromino(g.type, g.x, g.y + 1, g.rotationIndex))) g.y++;
    return g.y;
  }

  /**
   * Verbatim GOJOSTRONG/Tetris-Battle-APK DuoGame.ts addGarbageLine(player) mechanics:
   * - Checks if row 0 already has occupied blocks -> pushing them off ceiling causes real Game Over!
   * - Shifts rows up 1, inserts bottom garbage row (value 8) with 1 random open hole.
   * - Nudges active piece up at most 1 row if colliding; if still blocked, real Game Over!
   */
  addGarbageLines(count, holeCol = null) {
    for (let i = 0; i < count; i++) {
      if (this.isGameOver) return;
      let topRowOccupied = false;
      for (let x = 0; x < this.board.width; x++) {
        if (this.board.grid[0][x] > 0) { topRowOccupied = true; break; }
      }
      const col = holeCol !== null ? holeCol : Math.floor(this.rng() * this.board.width);
      this.board.grid.shift();
      const row = new Array(this.board.width).fill(8);
      row[col] = 0;
      this.board.grid.push(row);
      if (topRowOccupied) {
        this.isGameOver = true;
        return;
      }
      if (this.currentPiece && !canFit(this.board, this.currentPiece)) {
        this.currentPiece.y -= 1;
        if (!canFit(this.board, this.currentPiece) || !canFit(this.board, new Tetromino(this.currentPiece.type, this.currentPiece.x, this.currentPiece.y + 1, this.currentPiece.rotationIndex))) {
          this.isGameOver = true;
          return;
        }
      }
    }
  }

  lockCurrentPiece(simTime, lastWasRotate = false, kickIndex = 0) {
    const p = this.currentPiece;
    const id = TYPE_TO_ID[p.type] || 1;
    let topped = false;
    for (const b of p.getBlocks()) {
      if (b.y < 0) topped = true;
      else if (this.board.isValidPosition(b.x, b.y)) this.board.setCell(b.x, b.y, id);
    }
    const rows = findCompleteLines(this.board);
    const cleared = rows.length;
    const tspin = detectTSpin(this.board, p, lastWasRotate, kickIndex, cleared);
    if (cleared > 0) clearLines(this.board, rows);

    let attack = 0;
    let banner = null;
    if (cleared > 0) {
      this.linesCleared += cleared;
      this.combo += 1;
      // Exact GOJOSTRONG/Tetris-Battle-APK DuoGame.ts getGarbageLines() + SRS T-Spin table
      const difficult = cleared === 4 || (tspin.isTSpin && !tspin.isMini);
      const b2bBonus = difficult && this.b2b ? 1 : 0;
      let baseAttack = 0;
      if (tspin.isTSpin && !tspin.isMini) {
        baseAttack = cleared * 2 + b2bBonus;
        banner = { text: tspin.name, subtext: b2bBonus ? 'BACK-TO-BACK!' : `+${baseAttack} LINES`, color: '#d56bff', t: simTime };
      } else if (cleared === 4) {
        baseAttack = 4 + b2bBonus;
        banner = { text: b2bBonus ? 'B2B QUAD!' : 'QUAD!', subtext: `+${baseAttack} LINES`, color: '#00f5ff', t: simTime };
      } else if (cleared === 3) {
        baseAttack = 2;
        banner = { text: 'TRIPLE!', subtext: this.combo > 0 ? `${this.combo} COMBO` : '+2 LINES', color: '#ffb74d', t: simTime };
      } else if (cleared === 2) {
        baseAttack = 1;
        banner = this.combo >= 1
          ? { text: `${this.combo} COMBO!`, subtext: 'DOUBLE', color: '#81c784', t: simTime }
          : { text: 'DOUBLE', subtext: '+1 LINE', color: '#81c784', t: simTime };
      }
      let comboBonus = 0;
      if (this.combo >= 8) comboBonus = 4;
      else if (this.combo >= 6) comboBonus = 3;
      else if (this.combo >= 4) comboBonus = 2;
      else if (this.combo >= 2) comboBonus = 1;
      else if (this.combo === 1 && cleared >= 1) comboBonus = 1;
      attack = baseAttack + comboBonus;
      if (!banner && comboBonus > 0) {
        banner = { text: `${this.combo} COMBO!`, subtext: `+${attack} LINES`, color: '#4dd0e1', t: simTime };
      }
      this.b2b = difficult;
      this.score += (tspin.isTSpin ? 1200 : [0, 100, 300, 500, 800][cleared] || 800) + Math.max(0, this.combo) * 150;
      this.lastClearEffect = {
        rows,
        count: cleared,
        color: tspin.isTSpin ? '#d56bff' : (cleared === 4 ? '#00f5ff' : (cleared === 3 ? '#ffb74d' : '#fff176')),
        t: simTime,
      };
      if (banner) this.lastBanner = banner;
    } else {
      this.combo = -1;
    }

    if (topped) this.isGameOver = true;
    else this.spawnNext();

    return { cleared, attack, tspin, rows, banner, combo: Math.max(0, this.combo) };
  }

  snapshot() {
    return {
      grid: this.board.grid.map((r) => r.join('')).join('|'),
      piece: this.currentPiece ? [this.currentPiece.type, this.currentPiece.x, this.currentPiece.y, this.currentPiece.rotationIndex] : null,
      ghostY: this.getGhostY(),
      hold: this.heldPiece,
      next: this.queue.slice(0, 3),
      inc: this.incomingGarbage,
      sent: this.linesSent,
      score: this.score,
      lines: this.linesCleared,
      kos: this.kos,
      dollars: this.dollars,
      over: this.isGameOver,
      danger: this.board.maxHeight() >= 14,
      banner: this.lastBanner,
      clearFx: this.lastClearEffect,
    };
  }
}
