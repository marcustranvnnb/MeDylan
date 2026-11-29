import type { Difficulty } from '@/lib/supabase/types';

export const BLOCK_GRID_SIZE = 8;

export type BlockCellKind = 'empty' | 'filled' | 'stone' | 'ice' | 'gem';

export interface BlockCell {
  kind: BlockCellKind;
  hp: number;
  color: string;
}

export interface BlockPiece {
  id: string;
  shape: number[][];
  color: string;
}

export interface BlockCampaignLevel {
  level: number;
  nameVi: string;
  nameEn: string;
  targetScore: number;
  targetLines: number;
  targetGems: number;
  targetIce: number;
  maxMoves: number;
  coinReward: number;
  obstacles: { r: number; c: number; kind: 'stone' | 'ice' | 'gem'; hp?: number }[];
}

export interface BlockUpgradeDef {
  key: 'hammer' | 'rotate' | 'bomb' | 'reroll' | 'coinBoost';
  costs: [number, number, number, number, number];
  maxLevel: number;
}

export interface BlockSkillCharges {
  hammer: number;
  rotate: number;
  bomb: number;
  reroll: number;
}

export interface BlockBlastState {
  mode: 'campaign' | 'endless';
  difficulty: Difficulty;
  levelNumber: number;
  grid: BlockCell[][];
  tray: (BlockPiece | null)[];
  score: number;
  combo: number;
  movesUsed: number;
  maxMoves: number | null;
  linesCleared: number;
  gemsCollected: number;
  iceMelted: number;
  targetScore: number;
  targetLines: number;
  targetGems: number;
  targetIce: number;
  charges: BlockSkillCharges;
  status: 'playing' | 'won' | 'lost';
}

export interface BlockHint {
  trayIndex: number;
  row: number;
  col: number;
  cells: { r: number; c: number }[];
  linesWillClear: number;
}

export const BLOCK_UPGRADES: BlockUpgradeDef[] = [
  { key: 'hammer', costs: [60, 110, 180, 260, 360], maxLevel: 5 },
  { key: 'rotate', costs: [50, 95, 150, 220, 300], maxLevel: 5 },
  { key: 'bomb', costs: [90, 160, 250, 360, 500], maxLevel: 5 },
  { key: 'reroll', costs: [55, 100, 160, 230, 320], maxLevel: 5 },
  { key: 'coinBoost', costs: [80, 150, 240, 350, 480], maxLevel: 5 },
];

const PIECE_COLORS = [
  '#22d3ee',
  '#a855f7',
  '#f43f5e',
  '#fb923c',
  '#34d399',
  '#facc15',
  '#60a5fa',
];

const SIMPLE_SHAPES: number[][][] = [
  [[1]],
  [[1, 1]],
  [[1], [1]],
  [[1, 1, 1]],
  [[1], [1], [1]],
  [
    [1, 1],
    [1, 1],
  ],
  [
    [1, 0],
    [1, 1],
  ],
  [
    [0, 1],
    [1, 1],
  ],
  [
    [1, 1],
    [1, 0],
  ],
  [
    [1, 1],
    [0, 1],
  ],
];

const MEDIUM_SHAPES: number[][][] = [
  [[1, 1, 1, 1]],
  [[1], [1], [1], [1]],
  [
    [1, 1, 1],
    [0, 1, 0],
  ],
  [
    [0, 1, 0],
    [1, 1, 1],
  ],
  [
    [1, 0],
    [1, 1],
    [1, 0],
  ],
  [
    [0, 1],
    [1, 1],
    [0, 1],
  ],
  [
    [1, 1, 0],
    [0, 1, 1],
  ],
  [
    [0, 1, 1],
    [1, 1, 0],
  ],
  [
    [1, 0, 0],
    [1, 1, 1],
  ],
  [
    [0, 0, 1],
    [1, 1, 1],
  ],
];

const HEAVY_SHAPES: number[][][] = [
  [[1, 1, 1, 1, 1]],
  [[1], [1], [1], [1], [1]],
  [
    [1, 1, 1],
    [1, 1, 1],
  ],
  [
    [1, 1],
    [1, 1],
    [1, 1],
  ],
  [
    [1, 1, 1],
    [1, 1, 1],
    [1, 1, 1],
  ],
  [
    [1, 0, 0],
    [1, 0, 0],
    [1, 1, 1],
  ],
  [
    [0, 0, 1],
    [0, 0, 1],
    [1, 1, 1],
  ],
  [
    [1, 1, 1],
    [1, 0, 0],
    [1, 0, 0],
  ],
  [
    [1, 1, 1],
    [0, 0, 1],
    [0, 0, 1],
  ],
];

export const BLOCK_CAMPAIGN_LEVELS: BlockCampaignLevel[] = [
  {
    level: 1,
    nameVi: 'Khởi Động Lưới Vuông',
    nameEn: 'Grid Awakening',
    targetScore: 220,
    targetLines: 3,
    targetGems: 2,
    targetIce: 0,
    maxMoves: 24,
    coinReward: 35,
    obstacles: [
      { r: 3, c: 2, kind: 'gem' },
      { r: 4, c: 5, kind: 'gem' },
    ],
  },
  {
    level: 2,
    nameVi: 'Mỏ Ngọc Sơ Khai',
    nameEn: 'Gemstone Vein',
    targetScore: 300,
    targetLines: 3,
    targetGems: 4,
    targetIce: 0,
    maxMoves: 25,
    coinReward: 40,
    obstacles: [
      { r: 2, c: 2, kind: 'gem' },
      { r: 2, c: 5, kind: 'gem' },
      { r: 5, c: 2, kind: 'gem' },
      { r: 5, c: 5, kind: 'gem' },
    ],
  },
  {
    level: 3,
    nameVi: 'Phá Băng Đầu Mùa',
    nameEn: 'First Frost',
    targetScore: 340,
    targetLines: 4,
    targetGems: 0,
    targetIce: 4,
    maxMoves: 26,
    coinReward: 45,
    obstacles: [
      { r: 3, c: 3, kind: 'ice', hp: 1 },
      { r: 3, c: 4, kind: 'ice', hp: 1 },
      { r: 4, c: 3, kind: 'ice', hp: 1 },
      { r: 4, c: 4, kind: 'ice', hp: 1 },
    ],
  },
  {
    level: 4,
    nameVi: 'Cổng Đá Cổ',
    nameEn: 'Stone Gate',
    targetScore: 420,
    targetLines: 4,
    targetGems: 4,
    targetIce: 2,
    maxMoves: 26,
    coinReward: 50,
    obstacles: [
      { r: 1, c: 1, kind: 'stone' },
      { r: 6, c: 6, kind: 'stone' },
      { r: 2, c: 4, kind: 'gem' },
      { r: 4, c: 2, kind: 'gem' },
      { r: 5, c: 4, kind: 'gem' },
      { r: 3, c: 5, kind: 'gem' },
      { r: 3, c: 3, kind: 'ice', hp: 1 },
      { r: 4, c: 4, kind: 'ice', hp: 1 },
    ],
  },
  {
    level: 5,
    nameVi: 'Giao Lộ Băng Giá',
    nameEn: 'Frozen Crossroads',
    targetScore: 520,
    targetLines: 5,
    targetGems: 3,
    targetIce: 6,
    maxMoves: 28,
    coinReward: 60,
    obstacles: [
      { r: 0, c: 0, kind: 'stone' },
      { r: 7, c: 7, kind: 'stone' },
      { r: 2, c: 3, kind: 'ice', hp: 1 },
      { r: 2, c: 4, kind: 'ice', hp: 1 },
      { r: 3, c: 2, kind: 'ice', hp: 1 },
      { r: 4, c: 5, kind: 'ice', hp: 1 },
      { r: 5, c: 3, kind: 'ice', hp: 1 },
      { r: 5, c: 4, kind: 'ice', hp: 1 },
      { r: 3, c: 4, kind: 'gem' },
      { r: 4, c: 3, kind: 'gem' },
      { r: 1, c: 6, kind: 'gem' },
    ],
  },
  {
    level: 6,
    nameVi: 'Tháp Kim Cương',
    nameEn: 'Diamond Spire',
    targetScore: 600,
    targetLines: 5,
    targetGems: 5,
    targetIce: 4,
    maxMoves: 28,
    coinReward: 65,
    obstacles: [
      { r: 1, c: 3, kind: 'gem' },
      { r: 2, c: 2, kind: 'ice', hp: 1 },
      { r: 2, c: 5, kind: 'ice', hp: 1 },
      { r: 3, c: 1, kind: 'gem' },
      { r: 3, c: 6, kind: 'gem' },
      { r: 4, c: 3, kind: 'stone' },
      { r: 4, c: 4, kind: 'stone' },
      { r: 5, c: 2, kind: 'ice', hp: 1 },
      { r: 5, c: 5, kind: 'ice', hp: 1 },
      { r: 6, c: 3, kind: 'gem' },
      { r: 6, c: 4, kind: 'gem' },
    ],
  },
  {
    level: 7,
    nameVi: 'Băng Kép Hai Lớp',
    nameEn: 'Double Glacier',
    targetScore: 680,
    targetLines: 6,
    targetGems: 2,
    targetIce: 6,
    maxMoves: 30,
    coinReward: 70,
    obstacles: [
      { r: 2, c: 2, kind: 'ice', hp: 2 },
      { r: 2, c: 5, kind: 'ice', hp: 2 },
      { r: 3, c: 3, kind: 'ice', hp: 1 },
      { r: 4, c: 4, kind: 'ice', hp: 1 },
      { r: 5, c: 2, kind: 'ice', hp: 2 },
      { r: 5, c: 5, kind: 'ice', hp: 2 },
      { r: 3, c: 5, kind: 'gem' },
      { r: 4, c: 2, kind: 'gem' },
    ],
  },
  {
    level: 8,
    nameVi: 'Tường Thành Đá Tảng',
    nameEn: 'Monolith Bastion',
    targetScore: 760,
    targetLines: 6,
    targetGems: 5,
    targetIce: 4,
    maxMoves: 30,
    coinReward: 80,
    obstacles: [
      { r: 1, c: 2, kind: 'stone' },
      { r: 1, c: 5, kind: 'stone' },
      { r: 6, c: 2, kind: 'stone' },
      { r: 6, c: 5, kind: 'stone' },
      { r: 2, c: 3, kind: 'gem' },
      { r: 2, c: 4, kind: 'gem' },
      { r: 5, c: 3, kind: 'gem' },
      { r: 5, c: 4, kind: 'gem' },
      { r: 3, c: 3, kind: 'ice', hp: 1 },
      { r: 3, c: 4, kind: 'ice', hp: 1 },
      { r: 4, c: 3, kind: 'ice', hp: 1 },
      { r: 4, c: 4, kind: 'ice', hp: 1 },
      { r: 0, c: 4, kind: 'gem' },
    ],
  },
  {
    level: 9,
    nameVi: 'Mê Cung Pha Lê',
    nameEn: 'Crystal Labyrinth',
    targetScore: 860,
    targetLines: 7,
    targetGems: 6,
    targetIce: 4,
    maxMoves: 30,
    coinReward: 90,
    obstacles: [
      { r: 1, c: 1, kind: 'gem' },
      { r: 1, c: 6, kind: 'gem' },
      { r: 2, c: 3, kind: 'stone' },
      { r: 3, c: 5, kind: 'stone' },
      { r: 4, c: 2, kind: 'stone' },
      { r: 5, c: 4, kind: 'stone' },
      { r: 2, c: 4, kind: 'ice', hp: 2 },
      { r: 3, c: 2, kind: 'ice', hp: 1 },
      { r: 4, c: 5, kind: 'ice', hp: 1 },
      { r: 5, c: 3, kind: 'ice', hp: 2 },
      { r: 3, c: 3, kind: 'gem' },
      { r: 4, c: 4, kind: 'gem' },
      { r: 6, c: 1, kind: 'gem' },
      { r: 6, c: 6, kind: 'gem' },
    ],
  },
  {
    level: 10,
    nameVi: 'Hầm Ngục Ngọc Lục Bảo',
    nameEn: 'Emerald Vault',
    targetScore: 980,
    targetLines: 8,
    targetGems: 6,
    targetIce: 6,
    maxMoves: 32,
    coinReward: 105,
    obstacles: [
      { r: 0, c: 3, kind: 'stone' },
      { r: 0, c: 4, kind: 'stone' },
      { r: 7, c: 3, kind: 'stone' },
      { r: 7, c: 4, kind: 'stone' },
      { r: 2, c: 2, kind: 'ice', hp: 2 },
      { r: 2, c: 5, kind: 'ice', hp: 2 },
      { r: 5, c: 2, kind: 'ice', hp: 2 },
      { r: 5, c: 5, kind: 'ice', hp: 2 },
      { r: 3, c: 1, kind: 'ice', hp: 1 },
      { r: 4, c: 6, kind: 'ice', hp: 1 },
      { r: 1, c: 2, kind: 'gem' },
      { r: 1, c: 5, kind: 'gem' },
      { r: 3, c: 4, kind: 'gem' },
      { r: 4, c: 3, kind: 'gem' },
      { r: 6, c: 2, kind: 'gem' },
      { r: 6, c: 5, kind: 'gem' },
    ],
  },
  {
    level: 11,
    nameVi: 'Vành Đai Băng Thép',
    nameEn: 'Permafrost Ring',
    targetScore: 1080,
    targetLines: 8,
    targetGems: 5,
    targetIce: 8,
    maxMoves: 32,
    coinReward: 115,
    obstacles: [
      { r: 2, c: 2, kind: 'ice', hp: 2 },
      { r: 2, c: 3, kind: 'ice', hp: 1 },
      { r: 2, c: 4, kind: 'ice', hp: 1 },
      { r: 2, c: 5, kind: 'ice', hp: 2 },
      { r: 5, c: 2, kind: 'ice', hp: 2 },
      { r: 5, c: 3, kind: 'ice', hp: 1 },
      { r: 5, c: 4, kind: 'ice', hp: 1 },
      { r: 5, c: 5, kind: 'ice', hp: 2 },
      { r: 3, c: 3, kind: 'gem' },
      { r: 3, c: 4, kind: 'gem' },
      { r: 4, c: 3, kind: 'gem' },
      { r: 4, c: 4, kind: 'gem' },
      { r: 1, c: 4, kind: 'gem' },
      { r: 3, c: 1, kind: 'stone' },
      { r: 4, c: 6, kind: 'stone' },
    ],
  },
  {
    level: 12,
    nameVi: 'Tứ Trụ Khối Vuông',
    nameEn: 'Four Pillars',
    targetScore: 1180,
    targetLines: 9,
    targetGems: 6,
    targetIce: 6,
    maxMoves: 33,
    coinReward: 125,
    obstacles: [
      { r: 1, c: 1, kind: 'stone' },
      { r: 1, c: 6, kind: 'stone' },
      { r: 6, c: 1, kind: 'stone' },
      { r: 6, c: 6, kind: 'stone' },
      { r: 2, c: 2, kind: 'gem' },
      { r: 2, c: 5, kind: 'gem' },
      { r: 5, c: 2, kind: 'gem' },
      { r: 5, c: 5, kind: 'gem' },
      { r: 3, c: 4, kind: 'gem' },
      { r: 4, c: 3, kind: 'gem' },
      { r: 2, c: 3, kind: 'ice', hp: 2 },
      { r: 2, c: 4, kind: 'ice', hp: 2 },
      { r: 5, c: 3, kind: 'ice', hp: 2 },
      { r: 5, c: 4, kind: 'ice', hp: 2 },
      { r: 3, c: 2, kind: 'ice', hp: 1 },
      { r: 4, c: 5, kind: 'ice', hp: 1 },
    ],
  },
  {
    level: 13,
    nameVi: 'Cơn Bão Combo',
    nameEn: 'Combo Tempest',
    targetScore: 1320,
    targetLines: 10,
    targetGems: 6,
    targetIce: 6,
    maxMoves: 34,
    coinReward: 140,
    obstacles: [
      { r: 0, c: 2, kind: 'gem' },
      { r: 0, c: 5, kind: 'gem' },
      { r: 7, c: 2, kind: 'gem' },
      { r: 7, c: 5, kind: 'gem' },
      { r: 3, c: 3, kind: 'ice', hp: 2 },
      { r: 3, c: 4, kind: 'ice', hp: 2 },
      { r: 4, c: 3, kind: 'ice', hp: 2 },
      { r: 4, c: 4, kind: 'ice', hp: 2 },
      { r: 2, c: 1, kind: 'ice', hp: 1 },
      { r: 5, c: 6, kind: 'ice', hp: 1 },
      { r: 2, c: 6, kind: 'stone' },
      { r: 5, c: 1, kind: 'stone' },
      { r: 3, c: 0, kind: 'gem' },
      { r: 4, c: 7, kind: 'gem' },
    ],
  },
  {
    level: 14,
    nameVi: 'Pháo Đài Hoàng Kim',
    nameEn: 'Golden Citadel',
    targetScore: 1480,
    targetLines: 11,
    targetGems: 8,
    targetIce: 6,
    maxMoves: 35,
    coinReward: 160,
    obstacles: [
      { r: 1, c: 3, kind: 'stone' },
      { r: 1, c: 4, kind: 'stone' },
      { r: 6, c: 3, kind: 'stone' },
      { r: 6, c: 4, kind: 'stone' },
      { r: 2, c: 2, kind: 'gem' },
      { r: 2, c: 5, kind: 'gem' },
      { r: 5, c: 2, kind: 'gem' },
      { r: 5, c: 5, kind: 'gem' },
      { r: 3, c: 1, kind: 'gem' },
      { r: 3, c: 6, kind: 'gem' },
      { r: 4, c: 1, kind: 'gem' },
      { r: 4, c: 6, kind: 'gem' },
      { r: 3, c: 3, kind: 'ice', hp: 2 },
      { r: 3, c: 4, kind: 'ice', hp: 2 },
      { r: 4, c: 3, kind: 'ice', hp: 2 },
      { r: 4, c: 4, kind: 'ice', hp: 2 },
      { r: 0, c: 0, kind: 'ice', hp: 1 },
      { r: 7, c: 7, kind: 'ice', hp: 1 },
    ],
  },
  {
    level: 15,
    nameVi: 'Lõi Vô Cực MeDylan',
    nameEn: 'MeDylan Apex Core',
    targetScore: 1700,
    targetLines: 12,
    targetGems: 8,
    targetIce: 8,
    maxMoves: 36,
    coinReward: 200,
    obstacles: [
      { r: 0, c: 0, kind: 'stone' },
      { r: 0, c: 7, kind: 'stone' },
      { r: 7, c: 0, kind: 'stone' },
      { r: 7, c: 7, kind: 'stone' },
      { r: 2, c: 2, kind: 'ice', hp: 2 },
      { r: 2, c: 5, kind: 'ice', hp: 2 },
      { r: 5, c: 2, kind: 'ice', hp: 2 },
      { r: 5, c: 5, kind: 'ice', hp: 2 },
      { r: 3, c: 2, kind: 'ice', hp: 2 },
      { r: 3, c: 5, kind: 'ice', hp: 2 },
      { r: 4, c: 2, kind: 'ice', hp: 2 },
      { r: 4, c: 5, kind: 'ice', hp: 2 },
      { r: 1, c: 3, kind: 'gem' },
      { r: 1, c: 4, kind: 'gem' },
      { r: 3, c: 3, kind: 'gem' },
      { r: 3, c: 4, kind: 'gem' },
      { r: 4, c: 3, kind: 'gem' },
      { r: 4, c: 4, kind: 'gem' },
      { r: 6, c: 3, kind: 'gem' },
      { r: 6, c: 4, kind: 'gem' },
    ],
  },
];

function emptyCell(): BlockCell {
  return { kind: 'empty', hp: 0, color: '' };
}

function createEmptyGrid(): BlockCell[][] {
  return Array.from({ length: BLOCK_GRID_SIZE }, () =>
    Array.from({ length: BLOCK_GRID_SIZE }, emptyCell)
  );
}

function cloneGrid(grid: BlockCell[][]): BlockCell[][] {
  return grid.map((row) => row.map((cell) => ({ ...cell })));
}

function pickRandomShape(difficulty: Difficulty): number[][] {
  const r = Math.random();
  if (difficulty === 'easy') {
    if (r < 0.62) return SIMPLE_SHAPES[Math.floor(Math.random() * SIMPLE_SHAPES.length)];
    if (r < 0.9) return MEDIUM_SHAPES[Math.floor(Math.random() * MEDIUM_SHAPES.length)];
    return HEAVY_SHAPES[Math.floor(Math.random() * HEAVY_SHAPES.length)];
  }
  if (difficulty === 'medium') {
    if (r < 0.44) return SIMPLE_SHAPES[Math.floor(Math.random() * SIMPLE_SHAPES.length)];
    if (r < 0.82) return MEDIUM_SHAPES[Math.floor(Math.random() * MEDIUM_SHAPES.length)];
    return HEAVY_SHAPES[Math.floor(Math.random() * HEAVY_SHAPES.length)];
  }
  if (difficulty === 'hard') {
    if (r < 0.3) return SIMPLE_SHAPES[Math.floor(Math.random() * SIMPLE_SHAPES.length)];
    if (r < 0.72) return MEDIUM_SHAPES[Math.floor(Math.random() * MEDIUM_SHAPES.length)];
    return HEAVY_SHAPES[Math.floor(Math.random() * HEAVY_SHAPES.length)];
  }
  if (r < 0.22) return SIMPLE_SHAPES[Math.floor(Math.random() * SIMPLE_SHAPES.length)];
  if (r < 0.64) return MEDIUM_SHAPES[Math.floor(Math.random() * MEDIUM_SHAPES.length)];
  return HEAVY_SHAPES[Math.floor(Math.random() * HEAVY_SHAPES.length)];
}

export function canPlaceBlock(
  grid: BlockCell[][],
  shape: number[][],
  row: number,
  col: number
): boolean {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const gr = row + r;
      const gc = col + c;
      if (
        gr < 0 ||
        gr >= BLOCK_GRID_SIZE ||
        gc < 0 ||
        gc >= BLOCK_GRID_SIZE ||
        grid[gr][gc].kind !== 'empty'
      ) {
        return false;
      }
    }
  }
  return true;
}

function canPieceFitAnywhere(grid: BlockCell[][], shape: number[][]): boolean {
  for (let r = 0; r < BLOCK_GRID_SIZE; r++) {
    for (let c = 0; c < BLOCK_GRID_SIZE; c++) {
      if (canPlaceBlock(grid, shape, r, c)) return true;
    }
  }
  return false;
}

export function generateTray(
  grid: BlockCell[][],
  difficulty: Difficulty,
  ensureFittable = true
): (BlockPiece | null)[] {
  const tray: BlockPiece[] = [];
  for (let i = 0; i < 3; i++) {
    let shape = pickRandomShape(difficulty);
    if (ensureFittable && i === 0 && !canPieceFitAnywhere(grid, shape)) {
      const candidates = [...SIMPLE_SHAPES, ...MEDIUM_SHAPES].filter((s) =>
        canPieceFitAnywhere(grid, s)
      );
      if (candidates.length > 0) {
        shape = candidates[Math.floor(Math.random() * candidates.length)];
      }
    }
    tray.push({
      id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      shape: shape.map((row) => [...row]),
      color: PIECE_COLORS[Math.floor(Math.random() * PIECE_COLORS.length)],
    });
  }
  return tray;
}

export function hasAnyValidMove(
  grid: BlockCell[][],
  tray: (BlockPiece | null)[]
): boolean {
  for (const piece of tray) {
    if (piece && canPieceFitAnywhere(grid, piece.shape)) {
      return true;
    }
  }
  return false;
}

export function rotateShape90(shape: number[][]): number[][] {
  const rows = shape.length;
  const cols = shape[0].length;
  const rotated = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      rotated[c][rows - 1 - r] = shape[r][c];
    }
  }
  return rotated;
}

function makeCharges(upgrades: Record<string, number>): BlockSkillCharges {
  return {
    hammer: upgrades.hammer ?? 0,
    rotate: upgrades.rotate ?? 0,
    bomb: upgrades.bomb ?? 0,
    reroll: upgrades.reroll ?? 0,
  };
}

export function createCampaignState(
  levelNumber: number,
  difficulty: Difficulty,
  upgrades: Record<string, number>
): BlockBlastState {
  const def =
    BLOCK_CAMPAIGN_LEVELS[
      Math.max(0, Math.min(BLOCK_CAMPAIGN_LEVELS.length - 1, levelNumber - 1))
    ];
  const grid = createEmptyGrid();

  for (const obs of def.obstacles) {
    if (obs.kind === 'stone') {
      grid[obs.r][obs.c] = { kind: 'stone', hp: 1, color: '#64748b' };
    } else if (obs.kind === 'ice') {
      grid[obs.r][obs.c] = {
        kind: 'ice',
        hp: obs.hp ?? 1,
        color: (obs.hp ?? 1) > 1 ? '#38bdf8' : '#7dd3fc',
      };
    } else if (obs.kind === 'gem') {
      grid[obs.r][obs.c] = { kind: 'gem', hp: 1, color: '#fbbf24' };
    }
  }

  const moveMod =
    difficulty === 'easy'
      ? 4
      : difficulty === 'medium'
      ? 0
      : difficulty === 'hard'
      ? -2
      : -3;

  return {
    mode: 'campaign',
    difficulty,
    levelNumber: def.level,
    grid,
    tray: generateTray(grid, difficulty, true),
    score: 0,
    combo: 0,
    movesUsed: 0,
    maxMoves: Math.max(14, def.maxMoves + moveMod),
    linesCleared: 0,
    gemsCollected: 0,
    iceMelted: 0,
    targetScore: def.targetScore,
    targetLines: def.targetLines,
    targetGems: def.targetGems,
    targetIce: def.targetIce,
    charges: makeCharges(upgrades),
    status: 'playing',
  };
}

export function createEndlessState(
  difficulty: Difficulty,
  upgrades: Record<string, number>
): BlockBlastState {
  const grid = createEmptyGrid();
  if (difficulty === 'hard' || difficulty === 'expert') {
    const count = difficulty === 'expert' ? 4 : 2;
    for (let i = 0; i < count; i++) {
      const r = 1 + Math.floor(Math.random() * 6);
      const c = 1 + Math.floor(Math.random() * 6);
      if (grid[r][c].kind === 'empty') {
        grid[r][c] = { kind: 'ice', hp: 1, color: '#7dd3fc' };
      }
    }
  }
  return {
    mode: 'endless',
    difficulty,
    levelNumber: 1,
    grid,
    tray: generateTray(grid, difficulty, true),
    score: 0,
    combo: 0,
    movesUsed: 0,
    maxMoves: null,
    linesCleared: 0,
    gemsCollected: 0,
    iceMelted: 0,
    targetScore: 0,
    targetLines: 0,
    targetGems: 0,
    targetIce: 0,
    charges: makeCharges(upgrades),
    status: 'playing',
  };
}

function checkCampaignWin(state: BlockBlastState): boolean {
  if (state.mode !== 'campaign') return false;
  return (
    state.score >= state.targetScore &&
    state.linesCleared >= state.targetLines &&
    state.gemsCollected >= state.targetGems &&
    state.iceMelted >= state.targetIce
  );
}

function clearCompletedLines(grid: BlockCell[][]): {
  grid: BlockCell[][];
  clearedLines: number;
  gemsCollected: number;
  iceMelted: number;
  clearedCells: number;
} {
  const fullRows: number[] = [];
  const fullCols: number[] = [];

  for (let r = 0; r < BLOCK_GRID_SIZE; r++) {
    if (grid[r].every((cell) => cell.kind !== 'empty')) {
      fullRows.push(r);
    }
  }
  for (let c = 0; c < BLOCK_GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < BLOCK_GRID_SIZE; r++) {
      if (grid[r][c].kind === 'empty') {
        full = false;
        break;
      }
    }
    if (full) fullCols.push(c);
  }

  const clearedSet = new Set<string>();
  for (const r of fullRows) {
    for (let c = 0; c < BLOCK_GRID_SIZE; c++) clearedSet.add(`${r},${c}`);
  }
  for (const c of fullCols) {
    for (let r = 0; r < BLOCK_GRID_SIZE; r++) clearedSet.add(`${r},${c}`);
  }

  let gemsCollected = 0;
  let iceMelted = 0;
  let clearedCells = 0;

  const next = cloneGrid(grid);
  for (const key of clearedSet) {
    const [r, c] = key.split(',').map(Number);
    const cell = next[r][c];
    if (cell.kind === 'filled') {
      next[r][c] = emptyCell();
      clearedCells += 1;
    } else if (cell.kind === 'gem') {
      next[r][c] = emptyCell();
      gemsCollected += 1;
      clearedCells += 1;
    } else if (cell.kind === 'ice') {
      const nextHp = cell.hp - 1;
      if (nextHp <= 0) {
        next[r][c] = emptyCell();
        iceMelted += 1;
        clearedCells += 1;
      } else {
        next[r][c] = { ...cell, hp: nextHp, color: '#7dd3fc' };
      }
    }
    // Note: 'stone' remains until broken with Hammer or Bomb 3x3!
  }

  return {
    grid: next,
    clearedLines: fullRows.length + fullCols.length,
    gemsCollected,
    iceMelted,
    clearedCells,
  };
}

export function getPreviewClearedLines(
  grid: BlockCell[][],
  shape: number[][],
  row: number,
  col: number
): { rows: number[]; cols: number[] } {
  if (!canPlaceBlock(grid, shape, row, col)) return { rows: [], cols: [] };
  const temp = cloneGrid(grid);
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c]) {
        temp[row + r][col + c] = { kind: 'filled', hp: 1, color: '#fff' };
      }
    }
  }
  const rows: number[] = [];
  const cols: number[] = [];
  for (let r = 0; r < BLOCK_GRID_SIZE; r++) {
    if (temp[r].every((cell) => cell.kind !== 'empty')) rows.push(r);
  }
  for (let c = 0; c < BLOCK_GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < BLOCK_GRID_SIZE; r++) {
      if (temp[r][c].kind === 'empty') {
        full = false;
        break;
      }
    }
    if (full) cols.push(c);
  }
  return { rows, cols };
}

export function placeBlock(
  state: BlockBlastState,
  trayIndex: number,
  row: number,
  col: number
): { state: BlockBlastState; placed: boolean; clearedLines: number } {
  if (state.status !== 'playing') return { state, placed: false, clearedLines: 0 };
  const piece = state.tray[trayIndex];
  if (!piece || !canPlaceBlock(state.grid, piece.shape, row, col)) {
    return { state, placed: false, clearedLines: 0 };
  }

  const nextGrid = cloneGrid(state.grid);
  let placedBlocks = 0;
  for (let r = 0; r < piece.shape.length; r++) {
    for (let c = 0; c < piece.shape[r].length; c++) {
      if (piece.shape[r][c]) {
        nextGrid[row + r][col + c] = {
          kind: 'filled',
          hp: 1,
          color: piece.color,
        };
        placedBlocks += 1;
      }
    }
  }

  const clearRes = clearCompletedLines(nextGrid);
  const diffMult =
    state.difficulty === 'easy'
      ? 1
      : state.difficulty === 'medium'
      ? 1.25
      : state.difficulty === 'hard'
      ? 1.6
      : 2;

  const nextCombo = clearRes.clearedLines > 0 ? state.combo + 1 : 0;
  const lineBonus =
    clearRes.clearedLines > 0
      ? clearRes.clearedLines * clearRes.clearedLines * 45 +
        nextCombo * 25 +
        clearRes.gemsCollected * 60 +
        clearRes.iceMelted * 40
      : 0;
  const gainedScore = Math.round((placedBlocks * 6 + lineBonus) * diffMult);

  let nextTray = state.tray.map((item, idx) => (idx === trayIndex ? null : item));
  if (nextTray.every((item) => item === null)) {
    nextTray = generateTray(clearRes.grid, state.difficulty, true);
  }

  const nextState: BlockBlastState = {
    ...state,
    grid: clearRes.grid,
    tray: nextTray,
    score: state.score + gainedScore,
    combo: nextCombo,
    movesUsed: state.movesUsed + 1,
    linesCleared: state.linesCleared + clearRes.clearedLines,
    gemsCollected: state.gemsCollected + clearRes.gemsCollected,
    iceMelted: state.iceMelted + clearRes.iceMelted,
  };

  if (checkCampaignWin(nextState)) {
    nextState.status = 'won';
  } else if (
    nextState.maxMoves !== null &&
    nextState.movesUsed >= nextState.maxMoves
  ) {
    nextState.status = 'lost';
  } else if (!hasAnyValidMove(nextState.grid, nextState.tray)) {
    // Player can still survive if they have reroll/hammer/bomb charges, otherwise lost!
    const hasRescueCharge =
      nextState.charges.reroll > 0 ||
      nextState.charges.hammer > 0 ||
      nextState.charges.bomb > 0;
    if (!hasRescueCharge) {
      nextState.status = 'lost';
    }
  }

  return { state: nextState, placed: true, clearedLines: clearRes.clearedLines };
}

export function applyHammer(
  state: BlockBlastState,
  row: number,
  col: number
): { state: BlockBlastState; applied: boolean } {
  if (state.status !== 'playing' || state.charges.hammer <= 0) {
    return { state, applied: false };
  }
  const target = state.grid[row]?.[col];
  if (!target || target.kind === 'empty') {
    return { state, applied: false };
  }

  const nextGrid = cloneGrid(state.grid);
  let gems = state.gemsCollected;
  let ice = state.iceMelted;
  if (target.kind === 'gem') gems += 1;
  if (target.kind === 'ice') ice += 1;
  nextGrid[row][col] = emptyCell();

  const nextState: BlockBlastState = {
    ...state,
    grid: nextGrid,
    score: state.score + 35,
    gemsCollected: gems,
    iceMelted: ice,
    charges: { ...state.charges, hammer: state.charges.hammer - 1 },
  };

  if (checkCampaignWin(nextState)) {
    nextState.status = 'won';
  }
  return { state: nextState, applied: true };
}

export function applyBomb(
  state: BlockBlastState,
  row: number,
  col: number
): { state: BlockBlastState; applied: boolean } {
  if (state.status !== 'playing' || state.charges.bomb <= 0) {
    return { state, applied: false };
  }

  const nextGrid = cloneGrid(state.grid);
  let blasted = 0;
  let gems = state.gemsCollected;
  let ice = state.iceMelted;

  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const nr = row + dr;
      const nc = col + dc;
      if (nr < 0 || nr >= BLOCK_GRID_SIZE || nc < 0 || nc >= BLOCK_GRID_SIZE) continue;
      const cell = nextGrid[nr][nc];
      if (cell.kind !== 'empty') {
        blasted += 1;
        if (cell.kind === 'gem') gems += 1;
        if (cell.kind === 'ice') ice += 1;
        nextGrid[nr][nc] = emptyCell();
      }
    }
  }

  if (blasted === 0) return { state, applied: false };

  const nextState: BlockBlastState = {
    ...state,
    grid: nextGrid,
    score: state.score + blasted * 25,
    gemsCollected: gems,
    iceMelted: ice,
    charges: { ...state.charges, bomb: state.charges.bomb - 1 },
  };

  if (checkCampaignWin(nextState)) {
    nextState.status = 'won';
  }
  return { state: nextState, applied: true };
}

export function applyRotatePiece(
  state: BlockBlastState,
  trayIndex: number
): { state: BlockBlastState; applied: boolean } {
  if (state.status !== 'playing' || state.charges.rotate <= 0) {
    return { state, applied: false };
  }
  const piece = state.tray[trayIndex];
  if (!piece) return { state, applied: false };

  const rotated = rotateShape90(piece.shape);
  const nextTray = state.tray.map((item, idx) =>
    idx === trayIndex && item ? { ...item, shape: rotated } : item
  );

  return {
    state: {
      ...state,
      tray: nextTray,
      charges: { ...state.charges, rotate: state.charges.rotate - 1 },
    },
    applied: true,
  };
}

export function applyReroll(state: BlockBlastState): {
  state: BlockBlastState;
  applied: boolean;
} {
  if (state.status !== 'playing' || state.charges.reroll <= 0) {
    return { state, applied: false };
  }

  const nextTray = generateTray(state.grid, state.difficulty, true);
  return {
    state: {
      ...state,
      tray: nextTray,
      charges: { ...state.charges, reroll: state.charges.reroll - 1 },
    },
    applied: true,
  };
}

export function computeBestBlockMove(state: BlockBlastState): BlockHint | null {
  let bestEval = -Infinity;
  let bestHint: BlockHint | null = null;

  for (let t = 0; t < state.tray.length; t++) {
    const piece = state.tray[t];
    if (!piece) continue;

    for (let r = 0; r < BLOCK_GRID_SIZE; r++) {
      for (let c = 0; c < BLOCK_GRID_SIZE; c++) {
        if (!canPlaceBlock(state.grid, piece.shape, r, c)) continue;

        const simGrid = cloneGrid(state.grid);
        const cells: { r: number; c: number }[] = [];
        for (let pr = 0; pr < piece.shape.length; pr++) {
          for (let pc = 0; pc < piece.shape[pr].length; pc++) {
            if (piece.shape[pr][pc]) {
              simGrid[r + pr][c + pc] = {
                kind: 'filled',
                hp: 1,
                color: piece.color,
              };
              cells.push({ r: r + pr, c: c + pc });
            }
          }
        }

        const clearRes = clearCompletedLines(simGrid);
        let empties = 0;
        for (let gr = 0; gr < BLOCK_GRID_SIZE; gr++) {
          for (let gc = 0; gc < BLOCK_GRID_SIZE; gc++) {
            if (clearRes.grid[gr][gc].kind === 'empty') empties += 1;
          }
        }

        // Count adjacent matches to encourage tidy clusters
        let neighborScore = 0;
        for (const cell of cells) {
          if (cell.r > 0 && state.grid[cell.r - 1][cell.c].kind !== 'empty') neighborScore += 1;
          if (cell.r < 7 && state.grid[cell.r + 1][cell.c].kind !== 'empty') neighborScore += 1;
          if (cell.c > 0 && state.grid[cell.r][cell.c - 1].kind !== 'empty') neighborScore += 1;
          if (cell.c < 7 && state.grid[cell.r][cell.c + 1].kind !== 'empty') neighborScore += 1;
        }

        const evalScore =
          clearRes.clearedLines * clearRes.clearedLines * 70 +
          clearRes.gemsCollected * 110 +
          clearRes.iceMelted * 80 +
          empties * 1.1 +
          neighborScore * 2.5 +
          cells.length * 2;

        if (evalScore > bestEval) {
          bestEval = evalScore;
          bestHint = {
            trayIndex: t,
            row: r,
            col: c,
            cells,
            linesWillClear: clearRes.clearedLines,
          };
        }
      }
    }
  }

  return bestHint;
}

export function calculateBlockRewards(
  state: BlockBlastState,
  upgrades: Record<string, number>
): { coins: number; xp: number; stars: number } {
  const coinBoostLv = upgrades.coinBoost ?? 0;
  const mult = 1 + coinBoostLv * 0.2;

  let baseCoins = Math.round(state.score / 38);
  let stars = 0;
  if (state.mode === 'campaign') {
    const def =
      BLOCK_CAMPAIGN_LEVELS[
        Math.max(0, Math.min(BLOCK_CAMPAIGN_LEVELS.length - 1, state.levelNumber - 1))
      ];
    if (state.status === 'won') {
      baseCoins = def.coinReward + Math.round(state.score / 70);
      const remainingMoves = (state.maxMoves ?? 25) - state.movesUsed;
      stars = remainingMoves >= 7 ? 3 : remainingMoves >= 3 ? 2 : 1;
    } else {
      baseCoins = Math.max(8, Math.round(state.score / 55));
    }
  }

  const coins = Math.max(8, Math.min(500, Math.round(baseCoins * mult)));
  const xp = Math.max(20, Math.round(state.score / 10) + (state.status === 'won' ? 60 : 0));
  return { coins, xp, stars };
}
