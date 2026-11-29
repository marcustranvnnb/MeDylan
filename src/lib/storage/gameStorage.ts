'use client';

import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type {
  Difficulty,
  GameCompletionPayload,
  GameCompletionResponse,
  GameId,
  GameProgress,
  GameResult,
  GameSession,
  LeaderboardEntry,
  Locale,
  ThemeId,
} from '@/lib/supabase/types';

import {
  ALL_GAME_IDS,
  GAME_BY_ID,
  createDefaultProgressMap,
  makeDefaultGameProgress,
} from '@/lib/gameRegistry';

const GUEST_STORAGE_KEY = 'medylan:v1:guest';

export interface GuestStore {
  coins: number;
  totalXp: number;
  theme: ThemeId;
  locale: Locale;
  progress: Record<GameId, GameProgress>;
  sessions: GameSession[];
  leaderboard: Record<string, LeaderboardEntry>;
  syncedToAccount?: boolean;
}

function createInitialGuestStore(): GuestStore {
  return {
    coins: 150,
    totalXp: 0,
    theme: 'midnight-arcade',
    locale: 'vi',
    progress: createDefaultProgressMap(),
    sessions: [],
    leaderboard: {},
    syncedToAccount: false,
  };
}

export function readGuestStore(): GuestStore {
  if (typeof window === 'undefined') {
    return createInitialGuestStore();
  }
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return createInitialGuestStore();
    const parsed = JSON.parse(raw) as Partial<GuestStore>;
    const base = createInitialGuestStore();
    const mergedProgress = createDefaultProgressMap();
    for (const gid of ALL_GAME_IDS) {
      mergedProgress[gid] = {
        ...base.progress[gid],
        ...(parsed.progress?.[gid] ?? {}),
      };
    }
    return {
      coins: typeof parsed.coins === 'number' ? parsed.coins : base.coins,
      totalXp: typeof parsed.totalXp === 'number' ? parsed.totalXp : base.totalXp,
      theme: parsed.theme ?? base.theme,
      locale: parsed.locale ?? base.locale,
      progress: mergedProgress,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      leaderboard: parsed.leaderboard ?? {},
      syncedToAccount: Boolean(parsed.syncedToAccount),
    };
  } catch {
    return createInitialGuestStore();
  }
}

export function writeGuestStore(store: GuestStore) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota errors
  }
}

export function hasGuestDataToSync(): boolean {
  const store = readGuestStore();
  if (store.syncedToAccount) return false;
  if (store.sessions.length > 0) return true;
  return ALL_GAME_IDS.some((gid) => {
    const p = store.progress[gid];
    return (
      p.total_games > 0 ||
      p.highest_level > 1 ||
      Object.keys(p.upgrades).length > 0 ||
      p.saved_state !== null
    );
  });
}

export async function loadAllProgress(
  userId: string | null
): Promise<Record<GameId, GameProgress>> {
  const guest = readGuestStore();
  const base = createDefaultProgressMap();
  for (const gid of ALL_GAME_IDS) {
    base[gid] = { ...base[gid], ...guest.progress[gid] };
  }

  if (!userId || !isSupabaseConfigured()) {
    return base;
  }

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('game_progress')
      .select('*')
      .eq('user_id', userId);

    if (error || !data) {
      return base;
    }

    const result = createDefaultProgressMap();

    for (const row of data) {
      const gid = row.game_id as GameId;
      if (ALL_GAME_IDS.includes(gid)) {
        result[gid] = {
          ...makeDefaultGameProgress(gid),
          ...(row as GameProgress),
          level_stars: (row.level_stars as Record<string, number>) ?? {},
          upgrades: (row.upgrades as Record<string, number>) ?? {},
        };
      }
    }
    return result;
  } catch {
    return base;
  }
}

export async function loadGameProgress(
  gameId: GameId,
  userId: string | null
): Promise<GameProgress> {
  const all = await loadAllProgress(userId);
  return all[gameId];
}

export async function saveGameStateSnapshot(
  gameId: GameId,
  difficulty: Difficulty,
  level: number,
  savedState: Record<string, unknown> | null,
  userId: string | null
): Promise<void> {
  if (!userId || !isSupabaseConfigured()) {
    const store = readGuestStore();
    store.progress[gameId] = {
      ...store.progress[gameId],
      saved_state: savedState,
      saved_difficulty: savedState ? difficulty : null,
      saved_level: savedState ? level : null,
      updated_at: new Date().toISOString(),
    };
    writeGuestStore(store);
    return;
  }

  try {
    const supabase = createClient();
    await supabase.from('game_progress').upsert(
      {
        user_id: userId,
        game_id: gameId,
        saved_state: savedState,
        saved_difficulty: savedState ? difficulty : null,
        saved_level: savedState ? level : null,
      },
      { onConflict: 'user_id,game_id' }
    );
  } catch {
    // Fallback quietly
  }
}

export async function recordGameCompletion(
  payload: GameCompletionPayload,
  userId: string | null
): Promise<GameCompletionResponse> {
  const isWin = payload.result === 'won' || payload.result === 'completed';

  if (!userId || !isSupabaseConfigured()) {
    const store = readGuestStore();
    const prev = store.progress[payload.gameId] ?? makeDefaultGameProgress(payload.gameId);

    const nextHighest =
      payload.mode === 'campaign' && isWin
        ? Math.max(prev.highest_level, payload.levelNumber + 1)
        : Math.max(prev.highest_level, payload.levelNumber);

    const nextStars = { ...prev.level_stars };
    if (payload.mode === 'campaign' && (payload.stars ?? 0) > 0) {
      const k = String(payload.levelNumber);
      nextStars[k] = Math.max(nextStars[k] ?? 0, payload.stars ?? 0);
    }

    const nextBest = Math.max(prev.best_score, payload.score);
    const shouldClearSave =
      payload.result === 'won' ||
      payload.result === 'lost' ||
      payload.result === 'completed';

    store.progress[payload.gameId] = {
      ...prev,
      highest_level: nextHighest,
      level_stars: nextStars,
      total_games: prev.total_games + 1,
      total_wins: prev.total_wins + (isWin ? 1 : 0),
      best_score: nextBest,
      saved_state: shouldClearSave ? null : prev.saved_state,
      saved_difficulty: shouldClearSave ? null : prev.saved_difficulty,
      saved_level: shouldClearSave ? null : prev.saved_level,
      updated_at: new Date().toISOString(),
    };

    const session: GameSession = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      game_id: payload.gameId,
      mode: payload.mode,
      difficulty: payload.difficulty,
      level_number: payload.levelNumber,
      score: payload.score,
      duration_seconds: payload.durationSeconds,
      result: payload.result,
      hints_used: payload.hintsUsed,
      coins_earned: payload.coinsEarned,
      metadata: payload.metadata ?? {},
      played_at: new Date().toISOString(),
    };
    store.sessions = [session, ...store.sessions].slice(0, 100);

    let isNewRecord = false;
    const winOnly = GAME_BY_ID[payload.gameId]?.winOnlyLeaderboard ?? false;
    const lbEligible =
      (!winOnly && payload.score > 0) ||
      (winOnly && payload.result === 'won' && payload.score > 0);
    if (lbEligible) {
      const lbKey = `${payload.gameId}:${payload.difficulty}`;
      const existing = store.leaderboard[lbKey];
      if (
        !existing ||
        payload.score > existing.best_score ||
        (payload.score === existing.best_score &&
          payload.durationSeconds < (existing.best_time_seconds ?? Number.MAX_SAFE_INTEGER))
      ) {
        isNewRecord = true;
        store.leaderboard[lbKey] = {
          id: lbKey,
          user_id: 'guest',
          game_id: payload.gameId,
          difficulty: payload.difficulty,
          best_score: payload.score,
          best_time_seconds: payload.durationSeconds,
          highest_level: nextHighest,
          hints_used: payload.hintsUsed,
          achieved_at: new Date().toISOString(),
        };
      }
    }

    store.coins += Math.max(0, payload.coinsEarned);
    store.totalXp += Math.max(0, payload.xpEarned);
    store.syncedToAccount = false;
    writeGuestStore(store);

    return {
      coins: store.coins,
      total_xp: store.totalXp,
      best_score: nextBest,
      is_new_record: isNewRecord,
      highest_level: nextHighest,
      level_stars: nextStars,
    };
  }

  const supabase = createClient();
  const { data, error } = await supabase.rpc('record_game_completion', {
    p_game_id: payload.gameId,
    p_mode: payload.mode,
    p_difficulty: payload.difficulty,
    p_level_number: payload.levelNumber,
    p_score: payload.score,
    p_duration_seconds: payload.durationSeconds,
    p_result: payload.result,
    p_hints_used: payload.hintsUsed,
    p_coins_earned: payload.coinsEarned,
    p_xp_earned: payload.xpEarned,
    p_stars: payload.stars ?? 0,
    p_metadata: payload.metadata ?? {},
  });

  if (error || !data) {
    throw new Error(error?.message ?? 'Failed to record game completion');
  }

  return data as GameCompletionResponse;
}

export async function purchaseUpgrade(
  gameId: GameId,
  upgradeKey: string,
  cost: number,
  maxLevel: number,
  userId: string | null
): Promise<{ coins: number; upgrades: Record<string, number> }> {
  if (!userId || !isSupabaseConfigured()) {
    const store = readGuestStore();
    if (store.coins < cost) {
      throw new Error('Insufficient coins');
    }
    const prev = store.progress[gameId] ?? makeDefaultGameProgress(gameId);
    const current = prev.upgrades[upgradeKey] ?? 0;
    if (current >= maxLevel) {
      throw new Error('Max upgrade level reached');
    }
    const nextUpgrades = { ...prev.upgrades, [upgradeKey]: current + 1 };
    store.coins -= cost;
    store.progress[gameId] = {
      ...prev,
      upgrades: nextUpgrades,
      updated_at: new Date().toISOString(),
    };
    store.syncedToAccount = false;
    writeGuestStore(store);
    return { coins: store.coins, upgrades: nextUpgrades };
  }

  const supabase = createClient();
  const { data, error } = await supabase.rpc('spend_coins_for_upgrade', {
    p_game_id: gameId,
    p_upgrade_key: upgradeKey,
    p_cost: cost,
    p_max_level: maxLevel,
  });

  if (error || !data) {
    throw new Error(error?.message ?? 'Upgrade failed');
  }

  return data as { coins: number; upgrades: Record<string, number> };
}

export async function spendHintCoins(
  cost: number,
  userId: string | null
): Promise<{ coins: number }> {
  if (cost <= 0) {
    return { coins: readGuestStore().coins };
  }

  if (!userId || !isSupabaseConfigured()) {
    const store = readGuestStore();
    if (store.coins < cost) {
      throw new Error('Insufficient coins');
    }
    store.coins -= cost;
    writeGuestStore(store);
    return { coins: store.coins };
  }

  const supabase = createClient();
  const { data, error } = await supabase.rpc('spend_coins_for_hint', {
    p_cost: cost,
  });

  if (error || !data) {
    throw new Error(error?.message ?? 'Insufficient coins');
  }

  return data as { coins: number };
}

export async function fetchPlayHistory(
  userId: string | null,
  filters?: {
    gameId?: GameId | 'all';
    difficulty?: Difficulty | 'all';
    result?: GameResult | 'all';
  }
): Promise<GameSession[]> {
  if (!userId || !isSupabaseConfigured()) {
    const store = readGuestStore();
    return store.sessions.filter((s) => {
      if (filters?.gameId && filters.gameId !== 'all' && s.game_id !== filters.gameId) {
        return false;
      }
      if (
        filters?.difficulty &&
        filters.difficulty !== 'all' &&
        s.difficulty !== filters.difficulty
      ) {
        return false;
      }
      if (filters?.result && filters.result !== 'all' && s.result !== filters.result) {
        return false;
      }
      return true;
    });
  }

  try {
    const supabase = createClient();
    let query = supabase
      .from('game_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('played_at', { ascending: false })
      .limit(100);

    if (filters?.gameId && filters.gameId !== 'all') {
      query = query.eq('game_id', filters.gameId);
    }
    if (filters?.difficulty && filters.difficulty !== 'all') {
      query = query.eq('difficulty', filters.difficulty);
    }
    if (filters?.result && filters.result !== 'all') {
      query = query.eq('result', filters.result);
    }

    const { data, error } = await query;
    if (error || !data) return [];
    return data as GameSession[];
  } catch {
    return [];
  }
}

export async function fetchLeaderboard(
  gameId: GameId,
  difficulty: Difficulty,
  limit = 50
): Promise<LeaderboardEntry[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('leaderboard_records')
      .select(
        'id, user_id, game_id, difficulty, best_score, best_time_seconds, highest_level, hints_used, achieved_at, profile:profiles(display_name, username, avatar_url)'
      )
      .eq('game_id', gameId)
      .eq('difficulty', difficulty)
      .order('best_score', { ascending: false })
      .order('best_time_seconds', { ascending: true, nullsFirst: false })
      .limit(limit);

    if (error || !data) return [];

    return data.map((row) => {
      const rawProfile = Array.isArray(row.profile) ? row.profile[0] : row.profile;
      return {
        id: row.id,
        user_id: row.user_id,
        game_id: row.game_id as GameId,
        difficulty: row.difficulty as Difficulty,
        best_score: row.best_score,
        best_time_seconds: row.best_time_seconds,
        highest_level: row.highest_level,
        hints_used: row.hints_used,
        achieved_at: row.achieved_at,
        profile: rawProfile ?? null,
      };
    });
  } catch {
    return [];
  }
}

export async function syncGuestDataToCloud(userId: string): Promise<boolean> {
  if (!userId || !isSupabaseConfigured()) return false;
  const store = readGuestStore();
  if (store.syncedToAccount) return false;

  const supabase = createClient();

  try {
    // 1. Sync sessions up (limit to recent 25 to keep fast)
    if (store.sessions.length > 0) {
      const rows = store.sessions.slice(0, 25).map((s) => ({
        user_id: userId,
        game_id: s.game_id,
        mode: s.mode,
        difficulty: s.difficulty,
        level_number: s.level_number,
        score: s.score,
        duration_seconds: s.duration_seconds,
        result: s.result,
        hints_used: s.hints_used,
        coins_earned: s.coins_earned,
        metadata: s.metadata ?? {},
        played_at: s.played_at,
      }));
      await supabase.from('game_sessions').insert(rows);
    }

    // 2. Merge game_progress
    const { data: existingProg } = await supabase
      .from('game_progress')
      .select('*')
      .eq('user_id', userId);

    const existingMap = new Map<string, GameProgress>();
    for (const row of existingProg ?? []) {
      existingMap.set(row.game_id, row as GameProgress);
    }

    for (const gid of ALL_GAME_IDS) {
      const localP = store.progress[gid];
      const cloudP = existingMap.get(gid);
      if (
        localP.total_games === 0 &&
        localP.highest_level <= 1 &&
        Object.keys(localP.upgrades).length === 0 &&
        !localP.saved_state
      ) {
        continue;
      }

      const mergedStars: Record<string, number> = { ...(cloudP?.level_stars ?? {}) };
      for (const [k, v] of Object.entries(localP.level_stars)) {
        mergedStars[k] = Math.max(mergedStars[k] ?? 0, v);
      }

      const mergedUpgrades: Record<string, number> = { ...(cloudP?.upgrades ?? {}) };
      for (const [k, v] of Object.entries(localP.upgrades)) {
        mergedUpgrades[k] = Math.max(mergedUpgrades[k] ?? 0, v);
      }

      await supabase.from('game_progress').upsert(
        {
          user_id: userId,
          game_id: gid,
          highest_level: Math.max(cloudP?.highest_level ?? 1, localP.highest_level),
          level_stars: mergedStars,
          upgrades: mergedUpgrades,
          saved_state: cloudP?.saved_state ?? localP.saved_state,
          saved_difficulty: cloudP?.saved_difficulty ?? localP.saved_difficulty,
          saved_level: cloudP?.saved_level ?? localP.saved_level,
          total_games: (cloudP?.total_games ?? 0) + localP.total_games,
          total_wins: (cloudP?.total_wins ?? 0) + localP.total_wins,
          best_score: Math.max(cloudP?.best_score ?? 0, localP.best_score),
        },
        { onConflict: 'user_id,game_id' }
      );
    }

    // 3. Merge guest leaderboard bests
    for (const lb of Object.values(store.leaderboard)) {
      const { data: cloudLb } = await supabase
        .from('leaderboard_records')
        .select('*')
        .eq('user_id', userId)
        .eq('game_id', lb.game_id)
        .eq('difficulty', lb.difficulty)
        .maybeSingle();

      if (
        !cloudLb ||
        lb.best_score > cloudLb.best_score ||
        (lb.best_score === cloudLb.best_score &&
          (lb.best_time_seconds ?? Number.MAX_SAFE_INTEGER) <
          (cloudLb.best_time_seconds ?? Number.MAX_SAFE_INTEGER))
      ) {
        await supabase.from('leaderboard_records').upsert(
          {
            user_id: userId,
            game_id: lb.game_id,
            difficulty: lb.difficulty,
            best_score: lb.best_score,
            best_time_seconds: lb.best_time_seconds,
            highest_level: Math.max(cloudLb?.highest_level ?? 1, lb.highest_level),
            hints_used: lb.hints_used,
            achieved_at: lb.achieved_at,
          },
          { onConflict: 'user_id,game_id,difficulty' }
        );
      }
    }

    // 4. Add net XP & earned guest coins (above starting 150)
    const netGuestCoins = Math.max(0, store.coins - 150);
    if (netGuestCoins > 0 || store.totalXp > 0) {
      const { data: prof } = await supabase
        .from('profiles')
        .select('coins, total_xp')
        .eq('id', userId)
        .maybeSingle();

      if (prof) {
        await supabase
          .from('profiles')
          .update({
            coins: (prof.coins ?? 150) + netGuestCoins,
            total_xp: (prof.total_xp ?? 0) + store.totalXp,
          })
          .eq('id', userId);
      }
    }

    store.syncedToAccount = true;
    store.sessions = [];
    store.coins = 150;
    store.totalXp = 0;
    writeGuestStore(store);
    return true;
  } catch {
    return false;
  }
}
