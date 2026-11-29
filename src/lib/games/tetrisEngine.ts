import type { Difficulty } from '@/lib/supabase/types';

export const TETRIS_COLS = 10;
export const TETRIS_ROWS = 20;

export type TetrominoType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

export interface ActivePiece {
  type: TetrominoType;
  rotation: number; // 0..3
  x: number;
  y: number;
}

export interface TetrisHint {
  rotation: number;
  x: number;
  y: number;
  clearedLines: number;
  cells: { r: number; c: number }[];
}

export interface TetrisDifficultyConfig {
  baseIntervalMs: number;
  minIntervalMs: number;
  speedStepMs: number;
  scoreMult: number;
  garbageRows: number;
}

export const TETRIS_DIFFICULTIES: Record<Difficulty, TetrisDifficultyConfig> = {
  easy: {
    baseIntervalMs: 850,
    minIntervalMs: 190,
    speedStepMs: 42,
    scoreMult: 1,
    garbageRows: 0,
  },
  medium: {
    baseIntervalMs: 650,
    minIntervalMs: 135,
    speedStepMs: 50,
    scoreMult: 1.3,
    garbageRows: 0,
  },
  hard: {
    baseIntervalMs: 470,
    minIntervalMs: 95,
    speedStepMs: 54,
    scoreMult: 1.65,
    garbageRows: 0,
  },
  expert: {
    baseIntervalMs: 330,
    minIntervalMs: 75,
    speedStepMs: 44,
    scoreMult: 2.1,
    garbageRows: 3,
  },
};

export const TETROMINO_COLORS: Record<TetrominoType, string> = {
  I: '#22d3ee',
  O: '#facc15',
  T: '#c084fc',
  S: '#34d399',
  Z: '#fb7185',
  J: '#60a5fa',
  L: '#fb923c',
};

const BASE_MATRICES: Record<TetrominoType, number[][]> = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [0, 1, 1, 0],
    [0, 1, 1, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

function rotateCW(matrix: number[][]): number[][] {
  const n = matrix.length;
  const res = Array.from({ length: n }, () => Array(n).fill(0));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      res[c][n - 1 - r] = matrix[r][c];
    }
  }
  return res;
}

const ROTATION_CACHE: Record<TetrominoType, number[][][]> = {
  I: [],
  O: [],
  T: [],
  S: [],
  Z: [],
  J: [],
  L: [],
};

(['I', 'O', 'T', 'S', 'Z', 'J', 'L'] as TetrominoType[]).forEach((type) => {
  let cur = BASE_MATRICES[type];
  for (let rot = 0; rot < 4; rot++) {
    ROTATION_CACHE[type].push(cur);
    cur = rotateCW(cur);
  }
});

// Standard SRS kick offsets (dx, dy where +y is down)
const JLSTZ_KICKS: Record<string, [number, number][]> = {
  '0>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '1>0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '1>2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '2>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '2>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '3>2': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '3>0': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '0>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
};

const I_KICKS: Record<string, [number, number][]> = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  '2>1': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '3>2': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '0>3': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
};

export function getPieceMatrix(type: TetrominoType, rotation: number): number[][] {
  const norm = ((rotation % 4) + 4) % 4;
  return ROTATION_CACHE[type][norm];
}

export function createBag(): TetrominoType[] {
  const bag: TetrominoType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

export function createTetrisBoard(difficulty: Difficulty): (string | null)[][] {
  const board: (string | null)[][] = Array.from({ length: TETRIS_ROWS }, () =>
    Array(TETRIS_COLS).fill(null)
  );
  const garbageRows = TETRIS_DIFFICULTIES[difficulty].garbageRows;
  for (let offset = 0; offset < garbageRows; offset++) {
    const r = TETRIS_ROWS - 1 - offset;
    const holeA = Math.floor(Math.random() * TETRIS_COLS);
    const holeB = (holeA + 3 + Math.floor(Math.random() * 4)) % TETRIS_COLS;
    for (let c = 0; c < TETRIS_COLS; c++) {
      if (c !== holeA && c !== holeB && Math.random() < 0.72) {
        board[r][c] = '#64748b';
      }
    }
  }
  return board;
}

export function spawnPiece(type: TetrominoType): ActivePiece {
  return {
    type,
    rotation: 0,
    x: type === 'O' ? 3 : type === 'I' ? 3 : 3,
    y: 0,
  };
}

export function canPlace(
  board: (string | null)[][],
  type: TetrominoType,
  x: number,
  y: number,
  rotation: number
): boolean {
  const matrix = getPieceMatrix(type, rotation);
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue;
      const bx = x + c;
      const by = y + r;
      if (bx < 0 || bx >= TETRIS_COLS || by >= TETRIS_ROWS) return false;
      if (by >= 0 && board[by][bx] !== null) return false;
    }
  }
  return true;
}

export function tryRotate(
  board: (string | null)[][],
  piece: ActivePiece,
  dir: 1 | -1
): ActivePiece | null {
  if (piece.type === 'O') return piece;
  const from = ((piece.rotation % 4) + 4) % 4;
  const to = (from + dir + 4) % 4;
  const key = `${from}>${to}`;
  const kicks = piece.type === 'I' ? I_KICKS[key] : JLSTZ_KICKS[key];
  for (const [dx, dy] of kicks) {
    if (canPlace(board, piece.type, piece.x + dx, piece.y + dy, to)) {
      return {
        ...piece,
        x: piece.x + dx,
        y: piece.y + dy,
        rotation: to,
      };
    }
  }
  return null;
}

export function getGhostY(board: (string | null)[][], piece: ActivePiece): number {
  let y = piece.y;
  while (canPlace(board, piece.type, piece.x, y + 1, piece.rotation)) {
    y += 1;
  }
  return y;
}

export function lockAndClearLines(
  board: (string | null)[][],
  piece: ActivePiece
): {
  board: (string | null)[][];
  clearedLines: number;
  clearedRowIndices: number[];
} {
  const next = board.map((row) => [...row]);
  const matrix = getPieceMatrix(piece.type, piece.rotation);
  const color = TETROMINO_COLORS[piece.type];

  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue;
      const by = piece.y + r;
      const bx = piece.x + c;
      if (by >= 0 && by < TETRIS_ROWS && bx >= 0 && bx < TETRIS_COLS) {
        next[by][bx] = color;
      }
    }
  }

  const clearedRowIndices: number[] = [];
  const remaining: (string | null)[][] = [];
  for (let r = 0; r < TETRIS_ROWS; r++) {
    if (next[r].every((cell) => cell !== null)) {
      clearedRowIndices.push(r);
    } else {
      remaining.push(next[r]);
    }
  }

  while (remaining.length < TETRIS_ROWS) {
    remaining.unshift(Array(TETRIS_COLS).fill(null));
  }

  return {
    board: remaining,
    clearedLines: clearedRowIndices.length,
    clearedRowIndices,
  };
}

export function computeBestTetrisMove(
  board: (string | null)[][],
  pieceType: TetrominoType
): TetrisHint | null {
  let bestScore = -Infinity;
  let bestHint: TetrisHint | null = null;

  const maxRot = pieceType === 'O' ? 1 : 4;
  for (let rot = 0; rot < maxRot; rot++) {
    for (let x = -2; x <= TETRIS_COLS; x++) {
      if (!canPlace(board, pieceType, x, 0, rot)) continue;
      const y = getGhostY(board, { type: pieceType, rotation: rot, x, y: 0 });
      const { board: after, clearedLines } = lockAndClearLines(board, {
        type: pieceType,
        rotation: rot,
        x,
        y,
      });

      const heights = Array(TETRIS_COLS).fill(0);
      let holes = 0;
      for (let c = 0; c < TETRIS_COLS; c++) {
        let seenBlock = false;
        for (let r = 0; r < TETRIS_ROWS; r++) {
          if (after[r][c] !== null) {
            if (!seenBlock) {
              heights[c] = TETRIS_ROWS - r;
              seenBlock = true;
            }
          } else if (seenBlock) {
            holes += 1;
          }
        }
      }

      const aggregateHeight = heights.reduce((a, b) => a + b, 0);
      let bumpiness = 0;
      for (let c = 0; c < TETRIS_COLS - 1; c++) {
        bumpiness += Math.abs(heights[c] - heights[c + 1]);
      }
      const maxHeight = Math.max(...heights);

      const heuristic =
        clearedLines * clearedLines * 42 +
        clearedLines * 8 -
        aggregateHeight * 0.51 -
        holes * 5.2 -
        bumpiness * 0.24 -
        maxHeight * 0.28;

      if (heuristic > bestScore) {
        bestScore = heuristic;
        const matrix = getPieceMatrix(pieceType, rot);
        const cells: { r: number; c: number }[] = [];
        for (let r = 0; r < matrix.length; r++) {
          for (let c = 0; c < matrix[r].length; c++) {
            if (matrix[r][c]) {
              cells.push({ r: y + r, c: x + c });
            }
          }
        }
        bestHint = {
          rotation: rot,
          x,
          y,
          clearedLines,
          cells,
        };
      }
    }
  }

  return bestHint;
}

export function calculateTetrisRewards(
  difficulty: Difficulty,
  score: number,
  lines: number
): { coins: number; xp: number } {
  const mult = TETRIS_DIFFICULTIES[difficulty].scoreMult;
  const coins = Math.min(350, Math.max(5, Math.round((score / 110 + lines * 2) * mult)));
  const xp = Math.min(900, Math.max(15, Math.round(score / 18 + lines * 6)));
  return { coins, xp };
}
