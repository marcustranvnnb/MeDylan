import type { Difficulty } from '@/lib/supabase/types';

export interface SudokuHint {
  row: number;
  col: number;
  value: number;
  strategy: 'fixMistake' | 'nakedSingle' | 'hiddenSingle' | 'reveal';
  highlightPeers: [number, number][];
}

const CLUES_BY_DIFFICULTY: Record<Difficulty, number> = {
  easy: 42,
  medium: 34,
  hard: 27,
  expert: 23,
};

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function cloneBoard(board: number[][]): number[][] {
  return board.map((row) => [...row]);
}

export function isValidPlacement(
  board: number[][],
  row: number,
  col: number,
  num: number
): boolean {
  for (let i = 0; i < 9; i++) {
    if (i !== col && board[row][i] === num) return false;
    if (i !== row && board[i][col] === num) return false;
  }
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let r = br; r < br + 3; r++) {
    for (let c = bc; c < bc + 3; c++) {
      if ((r !== row || c !== col) && board[r][c] === num) return false;
    }
  }
  return true;
}

export function getCandidates(board: number[][], row: number, col: number): number[] {
  if (board[row][col] !== 0) return [];
  const used = new Set<number>();
  for (let i = 0; i < 9; i++) {
    if (board[row][i] !== 0) used.add(board[row][i]);
    if (board[i][col] !== 0) used.add(board[i][col]);
  }
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let r = br; r < br + 3; r++) {
    for (let c = bc; c < bc + 3; c++) {
      if (board[r][c] !== 0) used.add(board[r][c]);
    }
  }
  const res: number[] = [];
  for (let n = 1; n <= 9; n++) {
    if (!used.has(n)) res.push(n);
  }
  return res;
}

function solveRandom(board: number[][]): boolean {
  let bestCell: [number, number] | null = null;
  let bestCands: number[] = [];

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] === 0) {
        const cands = getCandidates(board, r, c);
        if (cands.length === 0) return false;
        if (!bestCell || cands.length < bestCands.length) {
          bestCell = [r, c];
          bestCands = cands;
          if (cands.length === 1) break;
        }
      }
    }
    if (bestCell && bestCands.length === 1) break;
  }

  if (!bestCell) return true;

  const [row, col] = bestCell;
  for (const num of shuffle(bestCands)) {
    board[row][col] = num;
    if (solveRandom(board)) return true;
    board[row][col] = 0;
  }
  return false;
}

function countSolutions(
  board: number[][],
  limit: number,
  budget: { steps: number }
): number {
  if (budget.steps <= 0) return limit;
  budget.steps -= 1;

  let bestCell: [number, number] | null = null;
  let bestCands: number[] = [];

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] === 0) {
        const cands = getCandidates(board, r, c);
        if (cands.length === 0) return 0;
        if (!bestCell || cands.length < bestCands.length) {
          bestCell = [r, c];
          bestCands = cands;
          if (cands.length === 1) break;
        }
      }
    }
    if (bestCell && bestCands.length === 1) break;
  }

  if (!bestCell) return 1;

  const [row, col] = bestCell;
  let count = 0;
  for (const num of bestCands) {
    board[row][col] = num;
    count += countSolutions(board, limit - count, budget);
    board[row][col] = 0;
    if (count >= limit) break;
  }
  return count;
}

export function generateSudoku(difficulty: Difficulty): {
  puzzle: number[][];
  solution: number[][];
} {
  const solution = Array.from({ length: 9 }, () => Array(9).fill(0));

  // Fill diagonal 3x3 boxes independently first for fast varied seeds
  for (let box = 0; box < 9; box += 3) {
    const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    let idx = 0;
    for (let r = box; r < box + 3; r++) {
      for (let c = box; c < box + 3; c++) {
        solution[r][c] = nums[idx++];
      }
    }
  }
  solveRandom(solution);

  const puzzle = cloneBoard(solution);
  const targetClues = CLUES_BY_DIFFICULTY[difficulty];
  const positions = shuffle(
    Array.from({ length: 81 }, (_, idx) => [Math.floor(idx / 9), idx % 9] as [number, number])
  );

  let clues = 81;
  for (const [r, c] of positions) {
    if (clues <= targetClues) break;
    const backup = puzzle[r][c];
    if (backup === 0) continue;

    puzzle[r][c] = 0;
    const checkCopy = cloneBoard(puzzle);
    const sols = countSolutions(checkCopy, 2, { steps: 1800 });
    if (sols === 1) {
      clues -= 1;
    } else {
      puzzle[r][c] = backup;
    }
  }

  return { puzzle, solution };
}

export function getConflicts(board: number[][]): Set<string> {
  const conflicts = new Set<string>();

  for (let r = 0; r < 9; r++) {
    const seen = new Map<number, [number, number][]>();
    for (let c = 0; c < 9; c++) {
      const val = board[r][c];
      if (val === 0) continue;
      const list = seen.get(val) ?? [];
      list.push([r, c]);
      seen.set(val, list);
    }
    for (const cells of seen.values()) {
      if (cells.length > 1) {
        cells.forEach(([cr, cc]) => conflicts.add(`${cr},${cc}`));
      }
    }
  }

  for (let c = 0; c < 9; c++) {
    const seen = new Map<number, [number, number][]>();
    for (let r = 0; r < 9; r++) {
      const val = board[r][c];
      if (val === 0) continue;
      const list = seen.get(val) ?? [];
      list.push([r, c]);
      seen.set(val, list);
    }
    for (const cells of seen.values()) {
      if (cells.length > 1) {
        cells.forEach(([cr, cc]) => conflicts.add(`${cr},${cc}`));
      }
    }
  }

  for (let br = 0; br < 9; br += 3) {
    for (let bc = 0; bc < 9; bc += 3) {
      const seen = new Map<number, [number, number][]>();
      for (let r = br; r < br + 3; r++) {
        for (let c = bc; c < bc + 3; c++) {
          const val = board[r][c];
          if (val === 0) continue;
          const list = seen.get(val) ?? [];
          list.push([r, c]);
          seen.set(val, list);
        }
      }
      for (const cells of seen.values()) {
        if (cells.length > 1) {
          cells.forEach(([cr, cc]) => conflicts.add(`${cr},${cc}`));
        }
      }
    }
  }

  return conflicts;
}

export function isSudokuSolved(board: number[][], solution: number[][]): boolean {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] === 0 || board[r][c] !== solution[r][c]) {
        return false;
      }
    }
  }
  return true;
}

function getPeerCoords(row: number, col: number): [number, number][] {
  const peers: [number, number][] = [];
  const seen = new Set<string>();
  const add = (r: number, c: number) => {
    const k = `${r},${c}`;
    if ((r !== row || c !== col) && !seen.has(k)) {
      seen.add(k);
      peers.push([r, c]);
    }
  };
  for (let i = 0; i < 9; i++) {
    add(row, i);
    add(i, col);
  }
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let r = br; r < br + 3; r++) {
    for (let c = bc; c < bc + 3; c++) {
      add(r, c);
    }
  }
  return peers;
}

export function getSudokuHint(
  board: number[][],
  solution: number[][]
): SudokuHint | null {
  // 1. Flag incorrect player cell first
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] !== 0 && board[r][c] !== solution[r][c]) {
        return {
          row: r,
          col: c,
          value: solution[r][c],
          strategy: 'fixMistake',
          highlightPeers: getPeerCoords(r, c),
        };
      }
    }
  }

  // 2. Naked Single
  let fewestCell: { r: number; c: number; cands: number[] } | null = null;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] === 0) {
        const cands = getCandidates(board, r, c);
        if (cands.length === 1) {
          return {
            row: r,
            col: c,
            value: cands[0],
            strategy: 'nakedSingle',
            highlightPeers: getPeerCoords(r, c),
          };
        }
        if (cands.length > 0 && (!fewestCell || cands.length < fewestCell.cands.length)) {
          fewestCell = { r, c, cands };
        }
      }
    }
  }

  // 3. Hidden Single in rows, cols, boxes
  for (let r = 0; r < 9; r++) {
    for (let d = 1; d <= 9; d++) {
      const spots: number[] = [];
      for (let c = 0; c < 9; c++) {
        if (board[r][c] === 0 && getCandidates(board, r, c).includes(d)) {
          spots.push(c);
        }
      }
      if (spots.length === 1) {
        return {
          row: r,
          col: spots[0],
          value: d,
          strategy: 'hiddenSingle',
          highlightPeers: getPeerCoords(r, spots[0]),
        };
      }
    }
  }

  for (let c = 0; c < 9; c++) {
    for (let d = 1; d <= 9; d++) {
      const spots: number[] = [];
      for (let r = 0; r < 9; r++) {
        if (board[r][c] === 0 && getCandidates(board, r, c).includes(d)) {
          spots.push(r);
        }
      }
      if (spots.length === 1) {
        return {
          row: spots[0],
          col: c,
          value: d,
          strategy: 'hiddenSingle',
          highlightPeers: getPeerCoords(spots[0], c),
        };
      }
    }
  }

  for (let br = 0; br < 9; br += 3) {
    for (let bc = 0; bc < 9; bc += 3) {
      for (let d = 1; d <= 9; d++) {
        const spots: [number, number][] = [];
        for (let r = br; r < br + 3; r++) {
          for (let c = bc; c < bc + 3; c++) {
            if (board[r][c] === 0 && getCandidates(board, r, c).includes(d)) {
              spots.push([r, c]);
            }
          }
        }
        if (spots.length === 1) {
          return {
            row: spots[0][0],
            col: spots[0][1],
            value: d,
            strategy: 'hiddenSingle',
            highlightPeers: getPeerCoords(spots[0][0], spots[0][1]),
          };
        }
      }
    }
  }

  // 4. Fallback reveal on fewest-candidate empty cell
  if (fewestCell) {
    return {
      row: fewestCell.r,
      col: fewestCell.c,
      value: solution[fewestCell.r][fewestCell.c],
      strategy: 'reveal',
      highlightPeers: getPeerCoords(fewestCell.r, fewestCell.c),
    };
  }

  return null;
}

export function calculateSudokuScore(
  difficulty: Difficulty,
  durationSeconds: number,
  mistakes: number,
  hintsUsed: number
): { score: number; coins: number; xp: number } {
  const baseByDiff: Record<Difficulty, number> = {
    easy: 1200,
    medium: 2000,
    hard: 3200,
    expert: 4800,
  };
  const targetSecByDiff: Record<Difficulty, number> = {
    easy: 360,
    medium: 600,
    hard: 900,
    expert: 1200,
  };
  const coinsByDiff: Record<Difficulty, number> = {
    easy: 30,
    medium: 45,
    hard: 70,
    expert: 110,
  };

  const base = baseByDiff[difficulty];
  const timeBonus = Math.max(0, (targetSecByDiff[difficulty] - durationSeconds) * 2);
  const penalty = mistakes * 140 + hintsUsed * 180;
  const score = Math.max(250, Math.round(base + timeBonus - penalty));
  const coins = Math.max(15, coinsByDiff[difficulty] - hintsUsed * 4);
  const xp = Math.max(30, Math.round(score / 12));

  return { score, coins, xp };
}
