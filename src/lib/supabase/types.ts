import type { ThemeId } from '@/design/tokens/themes';

export type { ThemeId };

export type GameId =
  | 'sudoku'
  | 'tetris'
  | 'block-blast'
  | 'brick-breaker'
  | '2048'
  | 'minesweeper'
  | 'memory-match';

export type GameMode = 'classic' | 'campaign' | 'endless';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

export type Locale = 'vi' | 'en';

export type GameResult = 'won' | 'lost' | 'completed' | 'abandoned';

export interface Profile {
  id: string;
  username: string | null;
  display_name: string;
  avatar_url: string | null;
  theme: ThemeId;
  locale: Locale;
  coins: number;
  total_xp: number;
  created_at?: string;
  updated_at?: string;
}

export interface GameSession {
  id: string | number;
  user_id?: string;
  game_id: GameId;
  mode: GameMode;
  difficulty: Difficulty;
  level_number: number;
  score: number;
  duration_seconds: number;
  result: GameResult;
  hints_used: number;
  coins_earned: number;
  metadata?: Record<string, unknown>;
  played_at: string;
}

export interface GameProgress {
  id?: string | number;
  user_id?: string;
  game_id: GameId;
  highest_level: number;
  level_stars: Record<string, number>;
  upgrades: Record<string, number>;
  saved_state: Record<string, unknown> | null;
  saved_difficulty: Difficulty | null;
  saved_level: number | null;
  total_games: number;
  total_wins: number;
  best_score: number;
  updated_at?: string;
}

export interface LeaderboardEntry {
  id: string | number;
  user_id: string;
  game_id: GameId;
  difficulty: Difficulty;
  best_score: number;
  best_time_seconds: number | null;
  highest_level: number;
  hints_used: number;
  achieved_at: string;
  profile?: {
    display_name: string;
    username: string | null;
    avatar_url: string | null;
  } | null;
}

export interface GameCompletionPayload {
  gameId: GameId;
  mode: GameMode;
  difficulty: Difficulty;
  levelNumber: number;
  score: number;
  durationSeconds: number;
  result: GameResult;
  hintsUsed: number;
  coinsEarned: number;
  xpEarned: number;
  stars?: number;
  metadata?: Record<string, unknown>;
}

export interface GameCompletionResponse {
  coins: number;
  total_xp: number;
  best_score: number;
  is_new_record: boolean;
  highest_level: number;
  level_stars: Record<string, number>;
}
