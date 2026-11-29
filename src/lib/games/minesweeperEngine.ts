import type { Difficulty } from '@/lib/supabase/types';

export interface MinesweeperCell {
  isMine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacentMines: number;
  exploded?: boolean;
}

export interface MinesweeperConfig {
  rows: number;
  cols: number;
  mines: number;
  scoreMult: number;
  targetSec: number;
}

export const MINESWEEPER_CONFIG: Record<Difficulty, MinesweeperConfig> = {
  easy: { rows: 9, cols: 9, mines: 10, scoreMult: 1, targetSec: 120 },
  medium: { rows: 12, cols: 12, mines: 24, scoreMult: 1.35, targetSec: 240 },
  hard: { rows: 16, cols: 16, mines: 45, scoreMult: 1.75, targetSec: 420 },
  expert: { rows: 16, cols: 16, mines: 62, scoreMult: 2.25, targetSec: 540 },
};

export interface MinesweeperState {
  difficulty: Difficulty;
  rows: number;
  cols: number;
  minesTotal: number;
  grid: MinesweeperCell[][];
  minesPlaced: boolean;
  flagsUsed: number;
  revealedCount: number;
  safeTotal: number;
  status: 'playing' | 'won' | 'lost';
}

export interface MinesweeperHint {
  row: number;
  col: number;
  action: 'reveal' | 'flag';
  strategy: 'safe' | 'mine' | 'guess';
}

function cloneGrid(grid: MinesweeperCell[][]): MinesweeperCell[][] {
  return grid.map((row) => row.map((cell) => ({ ...cell })));
}

function getNeighbors(rows: number, cols: number, r: number, c: number): [number, number][] {
  const list: [number, number][] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
        list.push([nr, nc]);
      }
    }
  }
  return list;
}

export function createMinesweeperState(difficulty: Difficulty): MinesweeperState {
  const cfg = MINESWEEPER_CONFIG[difficulty];
  const grid: MinesweeperCell[][] = Array.from({ length: cfg.rows }, () =>
    Array.from({ length: cfg.cols }, () => ({
      isMine: false,
      revealed: false,
      flagged: false,
      adjacentMines: 0,
    }))
  );

  return {
    difficulty,
    rows: cfg.rows,
    cols: cfg.cols,
    minesTotal: cfg.mines,
    grid,
    minesPlaced: false,
    flagsUsed: 0,
    revealedCount: 0,
    safeTotal: cfg.rows * cfg.cols - cfg.mines,
    status: 'playing',
  };
}

function placeMinesAvoiding(
  grid: MinesweeperCell[][],
  rows: number,
  cols: number,
  minesTotal: number,
  safeR: number,
  safeC: number
): MinesweeperCell[][] {
  const next = cloneGrid(grid);
  const safeZone = new Set<string>();
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const nr = safeR + dr;
      const nc = safeC + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
        safeZone.add(`${nr},${nc}`);
      }
    }
  }

  const candidates: [number, number][] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!safeZone.has(`${r},${c}`)) {
        candidates.push([r, c]);
      }
    }
  }

  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  for (let i = 0; i < Math.min(minesTotal, candidates.length); i++) {
    const [mr, mc] = candidates[i];
    next[mr][mc].isMine = true;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (next[r][c].isMine) continue;
      let count = 0;
      for (const [nr, nc] of getNeighbors(rows, cols, r, c)) {
        if (next[nr][nc].isMine) count += 1;
      }
      next[r][c].adjacentMines = count;
    }
  }

  return next;
}

function revealFlood(
  grid: MinesweeperCell[][],
  rows: number,
  cols: number,
  startR: number,
  startC: number
): { newlyRevealed: number; hitMine: boolean } {
  const startCell = grid[startR]?.[startC];
  if (!startCell || startCell.revealed || startCell.flagged) {
    return { newlyRevealed: 0, hitMine: false };
  }

  if (startCell.isMine) {
    startCell.revealed = true;
    startCell.exploded = true;
    return { newlyRevealed: 0, hitMine: true };
  }

  const queue: [number, number][] = [[startR, startC]];
  let newlyRevealed = 0;

  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    const cell = grid[r][c];
    if (cell.revealed || cell.flagged || cell.isMine) continue;
    cell.revealed = true;
    newlyRevealed += 1;

    if (cell.adjacentMines === 0) {
      for (const [nr, nc] of getNeighbors(rows, cols, r, c)) {
        const nb = grid[nr][nc];
        if (!nb.revealed && !nb.flagged && !nb.isMine) {
          queue.push([nr, nc]);
        }
      }
    }
  }

  return { newlyRevealed, hitMine: false };
}

function finalizeOutcome(
  grid: MinesweeperCell[][],
  rows: number,
  cols: number,
  revealedCount: number,
  safeTotal: number,
  hitMine: boolean,
  flagsUsed: number
): { status: 'playing' | 'won' | 'lost'; flagsUsed: number } {
  if (hitMine) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c].isMine) {
          grid[r][c].revealed = true;
        }
      }
    }
    return { status: 'lost', flagsUsed };
  }

  if (revealedCount >= safeTotal) {
    let nextFlags = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c].isMine) {
          grid[r][c].flagged = true;
          nextFlags += 1;
        }
      }
    }
    return { status: 'won', flagsUsed: nextFlags };
  }

  return { status: 'playing', flagsUsed };
}

export function revealCell(
  state: MinesweeperState,
  row: number,
  col: number
): { state: MinesweeperState; changed: boolean } {
  if (state.status !== 'playing') return { state, changed: false };
  const target = state.grid[row]?.[col];
  if (!target || target.revealed || target.flagged) {
    return { state, changed: false };
  }

  const nextGrid = state.minesPlaced
    ? cloneGrid(state.grid)
    : placeMinesAvoiding(state.grid, state.rows, state.cols, state.minesTotal, row, col);

  const flood = revealFlood(nextGrid, state.rows, state.cols, row, col);
  const revealedCount = state.revealedCount + flood.newlyRevealed;
  const outcome = finalizeOutcome(
    nextGrid,
    state.rows,
    state.cols,
    revealedCount,
    state.safeTotal,
    flood.hitMine,
    state.flagsUsed
  );

  return {
    state: {
      ...state,
      grid: nextGrid,
      minesPlaced: true,
      revealedCount,
      flagsUsed: outcome.flagsUsed,
      status: outcome.status,
    },
    changed: true,
  };
}

export function toggleFlag(
  state: MinesweeperState,
  row: number,
  col: number
): { state: MinesweeperState; changed: boolean } {
  if (state.status !== 'playing') return { state, changed: false };
  const target = state.grid[row]?.[col];
  if (!target || target.revealed) return { state, changed: false };

  const nextGrid = cloneGrid(state.grid);
  const nextFlag = !nextGrid[row][col].flagged;
  nextGrid[row][col].flagged = nextFlag;

  return {
    state: {
      ...state,
      grid: nextGrid,
      flagsUsed: state.flagsUsed + (nextFlag ? 1 : -1),
    },
    changed: true,
  };
}

export function chordReveal(
  state: MinesweeperState,
  row: number,
  col: number
): { state: MinesweeperState; changed: boolean } {
  if (state.status !== 'playing' || !state.minesPlaced) {
    return { state, changed: false };
  }
  const center = state.grid[row]?.[col];
  if (!center || !center.revealed || center.adjacentMines <= 0) {
    return { state, changed: false };
  }

  const neighbors = getNeighbors(state.rows, state.cols, row, col);
  let flagCount = 0;
  for (const [nr, nc] of neighbors) {
    if (state.grid[nr][nc].flagged) flagCount += 1;
  }
  if (flagCount !== center.adjacentMines) {
    return { state, changed: false };
  }

  const nextGrid = cloneGrid(state.grid);
  let added = 0;
  let hitMine = false;
  let anyChanged = false;

  for (const [nr, nc] of neighbors) {
    const nb = nextGrid[nr][nc];
    if (!nb.revealed && !nb.flagged) {
      anyChanged = true;
      const flood = revealFlood(nextGrid, state.rows, state.cols, nr, nc);
      added += flood.newlyRevealed;
      if (flood.hitMine) hitMine = true;
    }
  }

  if (!anyChanged) return { state, changed: false };

  const revealedCount = state.revealedCount + added;
  const outcome = finalizeOutcome(
    nextGrid,
    state.rows,
    state.cols,
    revealedCount,
    state.safeTotal,
    hitMine,
    state.flagsUsed
  );

  return {
    state: {
      ...state,
      grid: nextGrid,
      revealedCount,
      flagsUsed: outcome.flagsUsed,
      status: outcome.status,
    },
    changed: true,
  };
}

export function getMinesweeperHint(state: MinesweeperState): MinesweeperHint | null {
  if (state.status !== 'playing') return null;

  if (!state.minesPlaced) {
    return {
      row: Math.floor(state.rows / 2),
      col: Math.floor(state.cols / 2),
      action: 'reveal',
      strategy: 'safe',
    };
  }

  // 1. Deterministic single-cell frontier deduction
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      const cell = state.grid[r][c];
      if (!cell.revealed || cell.adjacentMines <= 0) continue;

      const neighbors = getNeighbors(state.rows, state.cols, r, c);
      let flagged = 0;
      const hidden: [number, number][] = [];

      for (const [nr, nc] of neighbors) {
        if (state.grid[nr][nc].flagged) flagged += 1;
        else if (!state.grid[nr][nc].revealed) hidden.push([nr, nc]);
      }

      if (hidden.length === 0) continue;

      if (flagged === cell.adjacentMines) {
        return {
          row: hidden[0][0],
          col: hidden[0][1],
          action: 'reveal',
          strategy: 'safe',
        };
      }

      if (flagged + hidden.length === cell.adjacentMines) {
        return {
          row: hidden[0][0],
          col: hidden[0][1],
          action: 'flag',
          strategy: 'mine',
        };
      }
    }
  }

  // 2. Fallback: safest unrevealed non-mine cell (preferring frontier zero-cells first)
  let fallback: [number, number] | null = null;
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      const cell = state.grid[r][c];
      if (!cell.revealed && !cell.flagged && !cell.isMine) {
        if (cell.adjacentMines === 0) {
          return { row: r, col: c, action: 'reveal', strategy: 'guess' };
        }
        if (!fallback) fallback = [r, c];
      }
    }
  }

  return fallback
    ? { row: fallback[0], col: fallback[1], action: 'reveal', strategy: 'guess' }
    : null;
}

export function calculateMinesweeperRewards(
  difficulty: Difficulty,
  durationSeconds: number,
  hintsUsed: number,
  won: boolean
): { score: number; coins: number; xp: number } {
  const cfg = MINESWEEPER_CONFIG[difficulty];
  if (!won) {
    return { score: 0, coins: 6, xp: 12 };
  }
  const baseByDiff: Record<Difficulty, number> = {
    easy: 900,
    medium: 1650,
    hard: 2800,
    expert: 4200,
  };
  const coinsByDiff: Record<Difficulty, number> = {
    easy: 28,
    medium: 45,
    hard: 75,
    expert: 115,
  };

  const speedBonus = Math.max(0, (cfg.targetSec - durationSeconds) * 4);
  const penalty = hintsUsed * 150;
  const score = Math.max(200, Math.round(baseByDiff[difficulty] + speedBonus - penalty));
  const coins = Math.max(12, coinsByDiff[difficulty] - hintsUsed * 4);
  const xp = Math.max(30, Math.round(score / 14));
  return { score, coins, xp };
}
