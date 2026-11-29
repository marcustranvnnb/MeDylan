import type { Difficulty } from '@/lib/supabase/types';

export const GRID_2048_SIZE = 4;

export type Direction2048 = 'up' | 'down' | 'left' | 'right';

export interface Difficulty2048Config {
  targetTile: number;
  maxUndos: number;
  fourChance: number;
  scoreMult: number;
}

export const DIFFICULTY_2048_CONFIG: Record<Difficulty, Difficulty2048Config> = {
  easy: { targetTile: 1024, maxUndos: 5, fourChance: 0.08, scoreMult: 1 },
  medium: { targetTile: 2048, maxUndos: 3, fourChance: 0.12, scoreMult: 1.25 },
  hard: { targetTile: 2048, maxUndos: 2, fourChance: 0.2, scoreMult: 1.55 },
  expert: { targetTile: 4096, maxUndos: 1, fourChance: 0.25, scoreMult: 2 },
};

export interface Game2048State {
  difficulty: Difficulty;
  grid: number[][];
  score: number;
  moves: number;
  targetTile: number;
  hasReachedTarget: boolean;
  continueAfterWin: boolean;
  undosLeft: number;
  status: 'playing' | 'won' | 'lost';
}

export interface Game2048Hint {
  direction: Direction2048;
  projectedGain: number;
  emptyAfter: number;
}

function cloneGrid(grid: number[][]): number[][] {
  return grid.map((row) => [...row]);
}

function createEmptyGrid(): number[][] {
  return Array.from({ length: GRID_2048_SIZE }, () =>
    Array(GRID_2048_SIZE).fill(0)
  );
}

function getEmptyCells(grid: number[][]): [number, number][] {
  const cells: [number, number][] = [];
  for (let r = 0; r < GRID_2048_SIZE; r++) {
    for (let c = 0; c < GRID_2048_SIZE; c++) {
      if (grid[r][c] === 0) cells.push([r, c]);
    }
  }
  return cells;
}

function spawnTile(grid: number[][], fourChance: number): number[][] {
  const empty = getEmptyCells(grid);
  if (empty.length === 0) return grid;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const next = cloneGrid(grid);
  next[r][c] = Math.random() < fourChance ? 4 : 2;
  return next;
}

export function getMaxTile2048(grid: number[][]): number {
  let max = 0;
  for (let r = 0; r < GRID_2048_SIZE; r++) {
    for (let c = 0; c < GRID_2048_SIZE; c++) {
      if (grid[r][c] > max) max = grid[r][c];
    }
  }
  return max;
}

export function create2048State(difficulty: Difficulty): Game2048State {
  const cfg = DIFFICULTY_2048_CONFIG[difficulty];
  let grid = createEmptyGrid();
  grid = spawnTile(grid, cfg.fourChance);
  grid = spawnTile(grid, cfg.fourChance);

  return {
    difficulty,
    grid,
    score: 0,
    moves: 0,
    targetTile: cfg.targetTile,
    hasReachedTarget: false,
    continueAfterWin: false,
    undosLeft: cfg.maxUndos,
    status: 'playing',
  };
}

function slideLineLeft(line: number[]): {
  line: number[];
  gain: number;
  mergedCount: number;
} {
  const compact = line.filter((v) => v !== 0);
  const out: number[] = [];
  let gain = 0;
  let mergedCount = 0;

  for (let i = 0; i < compact.length; i++) {
    if (i + 1 < compact.length && compact[i] === compact[i + 1]) {
      const merged = compact[i] * 2;
      out.push(merged);
      gain += merged;
      mergedCount += 1;
      i += 1;
    } else {
      out.push(compact[i]);
    }
  }

  while (out.length < GRID_2048_SIZE) {
    out.push(0);
  }
  return { line: out, gain, mergedCount };
}

function applyDirectionToGrid(
  grid: number[][],
  dir: Direction2048
): {
  grid: number[][];
  moved: boolean;
  gain: number;
  mergedCount: number;
} {
  const next = createEmptyGrid();
  let moved = false;
  let totalGain = 0;
  let totalMerges = 0;

  for (let i = 0; i < GRID_2048_SIZE; i++) {
    const line: number[] = [];
    for (let j = 0; j < GRID_2048_SIZE; j++) {
      if (dir === 'left') line.push(grid[i][j]);
      else if (dir === 'right') line.push(grid[i][GRID_2048_SIZE - 1 - j]);
      else if (dir === 'up') line.push(grid[j][i]);
      else line.push(grid[GRID_2048_SIZE - 1 - j][i]);
    }

    const res = slideLineLeft(line);
    totalGain += res.gain;
    totalMerges += res.mergedCount;

    for (let j = 0; j < GRID_2048_SIZE; j++) {
      const val = res.line[j];
      let targetR = i;
      let targetC = j;
      if (dir === 'right') {
        targetC = GRID_2048_SIZE - 1 - j;
      } else if (dir === 'up') {
        targetR = j;
        targetC = i;
      } else if (dir === 'down') {
        targetR = GRID_2048_SIZE - 1 - j;
        targetC = i;
      }
      next[targetR][targetC] = val;
      if (val !== grid[targetR][targetC]) {
        moved = true;
      }
    }
  }

  return { grid: next, moved, gain: totalGain, mergedCount: totalMerges };
}

export function canMove2048(grid: number[][]): boolean {
  for (let r = 0; r < GRID_2048_SIZE; r++) {
    for (let c = 0; c < GRID_2048_SIZE; c++) {
      const val = grid[r][c];
      if (val === 0) return true;
      if (r + 1 < GRID_2048_SIZE && grid[r + 1][c] === val) return true;
      if (c + 1 < GRID_2048_SIZE && grid[r][c + 1] === val) return true;
    }
  }
  return false;
}

export function slide2048(
  state: Game2048State,
  dir: Direction2048
): {
  state: Game2048State;
  moved: boolean;
  gainedScore: number;
  mergedCount: number;
} {
  if (state.status !== 'playing') {
    return { state, moved: false, gainedScore: 0, mergedCount: 0 };
  }

  const res = applyDirectionToGrid(state.grid, dir);
  if (!res.moved) {
    return { state, moved: false, gainedScore: 0, mergedCount: 0 };
  }

  const cfg = DIFFICULTY_2048_CONFIG[state.difficulty];
  const withSpawn = spawnTile(res.grid, cfg.fourChance);
  const gainedScore = Math.round(res.gain * cfg.scoreMult);
  const nextScore = state.score + gainedScore;
  const maxTile = getMaxTile2048(withSpawn);
  const reachedNow = !state.hasReachedTarget && maxTile >= state.targetTile;
  const hasReachedTarget = state.hasReachedTarget || reachedNow;

  let status: Game2048State['status'] = 'playing';
  if (reachedNow && !state.continueAfterWin) {
    status = 'won';
  } else if (!canMove2048(withSpawn)) {
    status = 'lost';
  }

  return {
    state: {
      ...state,
      grid: withSpawn,
      score: nextScore,
      moves: state.moves + 1,
      hasReachedTarget,
      status,
    },
    moved: true,
    gainedScore,
    mergedCount: res.mergedCount,
  };
}

export function continue2048Endless(state: Game2048State): Game2048State {
  return {
    ...state,
    continueAfterWin: true,
    status: canMove2048(state.grid) ? 'playing' : 'lost',
  };
}

function evaluateGrid2048(grid: number[][], mergeGain: number): number {
  const emptyCount = getEmptyCells(grid).length;
  const maxTile = getMaxTile2048(grid);

  const cornerMaxBonus =
    grid[0][0] === maxTile ||
    grid[0][3] === maxTile ||
    grid[3][0] === maxTile ||
    grid[3][3] === maxTile
      ? 240
      : 0;

  let monotonicity = 0;
  for (let r = 0; r < GRID_2048_SIZE; r++) {
    let inc = 0;
    let dec = 0;
    for (let c = 0; c < GRID_2048_SIZE - 1; c++) {
      const a = grid[r][c] ? Math.log2(grid[r][c]) : 0;
      const b = grid[r][c + 1] ? Math.log2(grid[r][c + 1]) : 0;
      if (a <= b) inc += b - a;
      else dec += a - b;
    }
    monotonicity -= Math.min(inc, dec);
  }
  for (let c = 0; c < GRID_2048_SIZE; c++) {
    let inc = 0;
    let dec = 0;
    for (let r = 0; r < GRID_2048_SIZE - 1; r++) {
      const a = grid[r][c] ? Math.log2(grid[r][c]) : 0;
      const b = grid[r + 1][c] ? Math.log2(grid[r + 1][c]) : 0;
      if (a <= b) inc += b - a;
      else dec += a - b;
    }
    monotonicity -= Math.min(inc, dec);
  }

  let smoothness = 0;
  for (let r = 0; r < GRID_2048_SIZE; r++) {
    for (let c = 0; c < GRID_2048_SIZE; c++) {
      if (grid[r][c] === 0) continue;
      const v = Math.log2(grid[r][c]);
      if (c + 1 < GRID_2048_SIZE && grid[r][c + 1] > 0) {
        smoothness -= Math.abs(v - Math.log2(grid[r][c + 1]));
      }
      if (r + 1 < GRID_2048_SIZE && grid[r + 1][c] > 0) {
        smoothness -= Math.abs(v - Math.log2(grid[r + 1][c]));
      }
    }
  }

  return (
    emptyCount * 32 +
    mergeGain * 1.35 +
    cornerMaxBonus +
    monotonicity * 16 +
    smoothness * 10
  );
}

export function computeBest2048Move(grid: number[][]): Game2048Hint | null {
  const dirs: Direction2048[] = ['up', 'left', 'right', 'down'];
  let bestScore = -Infinity;
  let bestHint: Game2048Hint | null = null;

  for (const dir of dirs) {
    const res = applyDirectionToGrid(grid, dir);
    if (!res.moved) continue;
    const score = evaluateGrid2048(res.grid, res.gain);
    if (score > bestScore) {
      bestScore = score;
      bestHint = {
        direction: dir,
        projectedGain: res.gain,
        emptyAfter: getEmptyCells(res.grid).length,
      };
    }
  }

  return bestHint;
}

export function calculate2048Rewards(
  difficulty: Difficulty,
  score: number,
  maxTile: number,
  wonTarget: boolean
): { coins: number; xp: number } {
  const mult = DIFFICULTY_2048_CONFIG[difficulty].scoreMult;
  const tileBonus = maxTile >= 2048 ? 35 : maxTile >= 1024 ? 20 : maxTile >= 512 ? 10 : 0;
  const winBonus = wonTarget ? 25 : 0;
  const coins = Math.min(
    450,
    Math.max(8, Math.round((score / 180 + tileBonus + winBonus) * mult))
  );
  const xp = Math.min(1000, Math.max(20, Math.round(score / 16 + tileBonus * 2 + winBonus * 2)));
  return { coins, xp };
}
