import type { GameId, GameProgress } from '@/lib/supabase/types';

export type GameCategory = 'puzzle' | 'arcade' | 'campaign';

export interface GameMetaSpec {
  id: GameId;
  href: string;
  category: GameCategory;
  accent: string;
  isCampaign: boolean;
  campaignLevels: number;
  winOnlyLeaderboard: boolean;
}

export const GAME_REGISTRY: GameMetaSpec[] = [
  {
    id: 'sudoku',
    href: '/games/sudoku',
    category: 'puzzle',
    accent: 'from-cyan-500/25 to-blue-600/20',
    isCampaign: false,
    campaignLevels: 0,
    winOnlyLeaderboard: true,
  },
  {
    id: 'tetris',
    href: '/games/tetris',
    category: 'arcade',
    accent: 'from-violet-500/25 to-fuchsia-600/20',
    isCampaign: false,
    campaignLevels: 0,
    winOnlyLeaderboard: false,
  },
  {
    id: 'block-blast',
    href: '/games/block-blast',
    category: 'campaign',
    accent: 'from-amber-500/25 to-orange-600/20',
    isCampaign: true,
    campaignLevels: 15,
    winOnlyLeaderboard: false,
  },
  {
    id: 'brick-breaker',
    href: '/games/brick-breaker',
    category: 'campaign',
    accent: 'from-rose-500/25 to-pink-600/20',
    isCampaign: true,
    campaignLevels: 15,
    winOnlyLeaderboard: false,
  },
  {
    id: '2048',
    href: '/games/2048',
    category: 'puzzle',
    accent: 'from-sky-500/25 to-indigo-600/20',
    isCampaign: false,
    campaignLevels: 0,
    winOnlyLeaderboard: false,
  },
  {
    id: 'minesweeper',
    href: '/games/minesweeper',
    category: 'puzzle',
    accent: 'from-emerald-500/25 to-teal-600/20',
    isCampaign: false,
    campaignLevels: 0,
    winOnlyLeaderboard: true,
  },
  {
    id: 'memory-match',
    href: '/games/memory-match',
    category: 'arcade',
    accent: 'from-fuchsia-500/25 to-purple-600/20',
    isCampaign: false,
    campaignLevels: 0,
    winOnlyLeaderboard: true,
  },
];

export const ALL_GAME_IDS: GameId[] = GAME_REGISTRY.map((g) => g.id);

export const GAME_BY_ID: Record<GameId, GameMetaSpec> = GAME_REGISTRY.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<GameId, GameMetaSpec>
);

export function makeDefaultGameProgress(gameId: GameId): GameProgress {
  return {
    game_id: gameId,
    highest_level: 1,
    level_stars: {},
    upgrades: {},
    saved_state: null,
    saved_difficulty: null,
    saved_level: null,
    total_games: 0,
    total_wins: 0,
    best_score: 0,
  };
}

export function createDefaultProgressMap(): Record<GameId, GameProgress> {
  return ALL_GAME_IDS.reduce((acc, gid) => {
    acc[gid] = makeDefaultGameProgress(gid);
    return acc;
  }, {} as Record<GameId, GameProgress>);
}
