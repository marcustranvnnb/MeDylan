import type { Difficulty } from '@/lib/supabase/types';

export interface MemorySymbolDef {
  id: string;
  color: string;
}

export const MEMORY_SYMBOLS: MemorySymbolDef[] = [
  { id: 'gem', color: '#22d3ee' },
  { id: 'flame', color: '#fb923c' },
  { id: 'zap', color: '#facc15' },
  { id: 'crown', color: '#f43f5e' },
  { id: 'rocket', color: '#60a5fa' },
  { id: 'heart', color: '#ec4899' },
  { id: 'star', color: '#fbbf24' },
  { id: 'shield', color: '#34d399' },
  { id: 'compass', color: '#2dd4bf' },
  { id: 'snowflake', color: '#7dd3fc' },
  { id: 'trophy', color: '#a855f7' },
  { id: 'sparkles', color: '#c084fc' },
];

export interface MemoryDifficultyConfig {
  rows: number;
  cols: number;
  pairs: number;
  peekSeconds: number;
  scoreMult: number;
}

export const MEMORY_CONFIG: Record<Difficulty, MemoryDifficultyConfig> = {
  easy: { rows: 3, cols: 4, pairs: 6, peekSeconds: 3, scoreMult: 1 },
  medium: { rows: 4, cols: 4, pairs: 8, peekSeconds: 3, scoreMult: 1.3 },
  hard: { rows: 4, cols: 5, pairs: 10, peekSeconds: 4, scoreMult: 1.65 },
  expert: { rows: 4, cols: 6, pairs: 12, peekSeconds: 4, scoreMult: 2.1 },
};

export interface MemoryCard {
  id: number;
  symbolId: string;
  color: string;
  flipped: boolean;
  matched: boolean;
}

export interface MemoryMatchState {
  difficulty: Difficulty;
  rows: number;
  cols: number;
  totalPairs: number;
  cards: MemoryCard[];
  openIndices: number[];
  matchedPairs: number;
  moves: number;
  combo: number;
  maxCombo: number;
  score: number;
  status: 'playing' | 'won';
}

export interface MemoryHint {
  indices: [number, number];
}

export function createMemoryMatchState(difficulty: Difficulty): MemoryMatchState {
  const cfg = MEMORY_CONFIG[difficulty];
  const selectedSymbols = MEMORY_SYMBOLS.slice(0, cfg.pairs);
  const deck: { symbolId: string; color: string }[] = [];

  for (const sym of selectedSymbols) {
    deck.push({ symbolId: sym.id, color: sym.color });
    deck.push({ symbolId: sym.id, color: sym.color });
  }

  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  const cards: MemoryCard[] = deck.map((item, idx) => ({
    id: idx,
    symbolId: item.symbolId,
    color: item.color,
    flipped: false,
    matched: false,
  }));

  return {
    difficulty,
    rows: cfg.rows,
    cols: cfg.cols,
    totalPairs: cfg.pairs,
    cards,
    openIndices: [],
    matchedPairs: 0,
    moves: 0,
    combo: 0,
    maxCombo: 0,
    score: 0,
    status: 'playing',
  };
}

export function flipMemoryCard(
  state: MemoryMatchState,
  index: number
): {
  state: MemoryMatchState;
  flipped: boolean;
  outcome: 'none' | 'first' | 'match' | 'mismatch';
} {
  if (state.status !== 'playing' || state.openIndices.length >= 2) {
    return { state, flipped: false, outcome: 'none' };
  }
  const target = state.cards[index];
  if (!target || target.flipped || target.matched) {
    return { state, flipped: false, outcome: 'none' };
  }

  const nextCards = state.cards.map((c, idx) =>
    idx === index ? { ...c, flipped: true } : { ...c }
  );
  const nextOpen = [...state.openIndices, index];

  if (nextOpen.length < 2) {
    return {
      state: { ...state, cards: nextCards, openIndices: nextOpen },
      flipped: true,
      outcome: 'first',
    };
  }

  const [aIdx, bIdx] = nextOpen;
  const cardA = nextCards[aIdx];
  const cardB = nextCards[bIdx];
  const nextMoves = state.moves + 1;

  if (cardA.symbolId === cardB.symbolId) {
    nextCards[aIdx] = { ...cardA, matched: true, flipped: true };
    nextCards[bIdx] = { ...cardB, matched: true, flipped: true };

    const nextCombo = state.combo + 1;
    const nextMaxCombo = Math.max(state.maxCombo, nextCombo);
    const nextMatched = state.matchedPairs + 1;
    const mult = MEMORY_CONFIG[state.difficulty].scoreMult;
    const gain = Math.round((120 + nextCombo * 45) * mult);
    const nextStatus = nextMatched >= state.totalPairs ? 'won' : 'playing';

    return {
      state: {
        ...state,
        cards: nextCards,
        openIndices: [],
        matchedPairs: nextMatched,
        moves: nextMoves,
        combo: nextCombo,
        maxCombo: nextMaxCombo,
        score: state.score + gain,
        status: nextStatus,
      },
      flipped: true,
      outcome: 'match',
    };
  }

  return {
    state: {
      ...state,
      cards: nextCards,
      openIndices: nextOpen,
      moves: nextMoves,
      combo: 0,
    },
    flipped: true,
    outcome: 'mismatch',
  };
}

export function resolveMismatch(state: MemoryMatchState): MemoryMatchState {
  if (state.openIndices.length !== 2) return state;
  const openSet = new Set(state.openIndices);
  return {
    ...state,
    cards: state.cards.map((c, idx) =>
      openSet.has(idx) && !c.matched ? { ...c, flipped: false } : c
    ),
    openIndices: [],
  };
}

export function getMemoryHint(state: MemoryMatchState): MemoryHint | null {
  if (state.status !== 'playing') return null;

  if (state.openIndices.length === 1) {
    const firstIdx = state.openIndices[0];
    const firstSym = state.cards[firstIdx]?.symbolId;
    const twinIdx = state.cards.findIndex(
      (c, idx) => idx !== firstIdx && !c.matched && c.symbolId === firstSym
    );
    if (twinIdx >= 0) {
      return { indices: [firstIdx, twinIdx] };
    }
  }

  const seen = new Map<string, number>();
  for (let i = 0; i < state.cards.length; i++) {
    const c = state.cards[i];
    if (c.matched) continue;
    const prev = seen.get(c.symbolId);
    if (prev !== undefined) {
      return { indices: [prev, i] };
    }
    seen.set(c.symbolId, i);
  }

  return null;
}

export function calculateMemoryRewards(
  difficulty: Difficulty,
  score: number,
  moves: number,
  durationSeconds: number,
  maxCombo: number,
  hintsUsed: number
): { finalScore: number; coins: number; xp: number } {
  const cfg = MEMORY_CONFIG[difficulty];
  const perfectMoves = cfg.pairs;
  const efficiencyBonus = Math.max(0, (perfectMoves * 2 - moves) * 45);
  const speedBonus = Math.max(0, (cfg.pairs * 12 - durationSeconds) * 8);
  const penalty = hintsUsed * 120;

  const finalScore = Math.max(
    250,
    Math.round(score + efficiencyBonus + speedBonus + maxCombo * 30 - penalty)
  );
  const coins = Math.max(
    14,
    Math.min(280, Math.round(22 * cfg.scoreMult + maxCombo * 3 - hintsUsed * 4))
  );
  const xp = Math.max(25, Math.round(finalScore / 15));
  return { finalScore, coins, xp };
}
