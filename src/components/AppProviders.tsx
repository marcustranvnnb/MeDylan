'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { User } from '@supabase/supabase-js';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type {
  Difficulty,
  GameCompletionPayload,
  GameCompletionResponse,
  GameId,
  GameProgress,
  Locale,
  Profile,
  ThemeId,
} from '@/lib/supabase/types';
import { DEFAULT_THEME, isValidTheme } from '@/lib/themes';
import { createDefaultProgressMap } from '@/lib/gameRegistry';
import { soundEngine } from '@/lib/audio';
import {
  hasGuestDataToSync,
  loadAllProgress,
  purchaseUpgrade,
  readGuestStore,
  recordGameCompletion,
  saveGameStateSnapshot,
  spendHintCoins,
  syncGuestDataToCloud,
  writeGuestStore,
} from '@/lib/storage/gameStorage';

interface AppContextValue {
  user: User | null;
  profile: Profile | null;
  loadingAuth: boolean;
  theme: ThemeId;
  setTheme: (next: ThemeId) => void;
  locale: Locale;
  setLocale: (next: Locale) => void;
  soundEnabled: boolean;
  setSoundEnabled: (next: boolean) => void;
  coins: number;
  totalXp: number;
  progressMap: Record<GameId, GameProgress>;
  hasGuestSync: boolean;
  refreshData: () => Promise<void>;
  saveGameState: (
    gameId: GameId,
    difficulty: Difficulty,
    level: number,
    state: Record<string, unknown> | null
  ) => Promise<void>;
  completeGame: (payload: GameCompletionPayload) => Promise<GameCompletionResponse>;
  buyUpgrade: (
    gameId: GameId,
    upgradeKey: string,
    cost: number,
    maxLevel?: number
  ) => Promise<{ coins: number; upgrades: Record<string, number> }>;
  payForHint: (cost: number) => Promise<number>;
  syncGuestProgress: () => Promise<boolean>;
  updateProfileInfo: (patch: {
    display_name?: string;
    username?: string | null;
  }) => Promise<{ error: string | null }>;
}

const DEFAULT_PROGRESS: Record<GameId, GameProgress> = createDefaultProgressMap();

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [theme, setThemeState] = useState<ThemeId>(DEFAULT_THEME);
  const [locale, setLocaleState] = useState<Locale>('vi');
  const [soundEnabled, setSoundEnabledState] = useState(true);
  const [coins, setCoins] = useState(150);
  const [totalXp, setTotalXp] = useState(0);
  const [progressMap, setProgressMap] =
    useState<Record<GameId, GameProgress>>(DEFAULT_PROGRESS);
  const [hasGuestSync, setHasGuestSync] = useState(false);

  const applyThemeDom = useCallback((next: ThemeId) => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = next;
    }
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('medylan:theme', next);
    }
  }, []);

  const hydrateForUser = useCallback(
    async (nextUser: User | null) => {
      if (!nextUser || !isSupabaseConfigured()) {
        const guest = readGuestStore();
        setProfile(null);
        setCoins(guest.coins);
        setTotalXp(guest.totalXp);
        setProgressMap(guest.progress);
        setHasGuestSync(false);
        return;
      }

      const supabase = createClient();
      try {
        let { data: prof } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', nextUser.id)
          .maybeSingle();

        if (!prof) {
          const fallbackName =
            (nextUser.user_metadata?.full_name as string | undefined) ||
            (nextUser.user_metadata?.name as string | undefined) ||
            nextUser.email?.split('@')[0] ||
            'Player';
          const { data: inserted } = await supabase
            .from('profiles')
            .upsert(
              {
                id: nextUser.id,
                display_name: fallbackName.slice(0, 48),
                avatar_url:
                  (nextUser.user_metadata?.avatar_url as string | undefined) ?? null,
              },
              { onConflict: 'id' }
            )
            .select('*')
            .maybeSingle();
          prof = inserted ?? null;
        }

        if (prof) {
          const typedProf = prof as Profile;
          setProfile(typedProf);
          setCoins(typedProf.coins ?? 150);
          setTotalXp(typedProf.total_xp ?? 0);
          if (isValidTheme(typedProf.theme)) {
            setThemeState(typedProf.theme);
            applyThemeDom(typedProf.theme);
          }
          if (typedProf.locale === 'vi' || typedProf.locale === 'en') {
            setLocaleState(typedProf.locale);
            window.localStorage.setItem('medylan:locale', typedProf.locale);
          }
        }

        const loadedProgress = await loadAllProgress(nextUser.id);
        setProgressMap(loadedProgress);
        setHasGuestSync(hasGuestDataToSync());
      } catch {
        const guest = readGuestStore();
        setProgressMap(guest.progress);
      }
    },
    [applyThemeDom]
  );

  useEffect(() => {
    let active = true;

    void Promise.resolve().then(() => {
      if (!active) return;
      const savedTheme = window.localStorage.getItem('medylan:theme');
      const guest = readGuestStore();
      const initialTheme = isValidTheme(savedTheme)
        ? savedTheme
        : isValidTheme(guest.theme)
        ? guest.theme
        : DEFAULT_THEME;
      setThemeState(initialTheme);
      applyThemeDom(initialTheme);

      const savedLocale = window.localStorage.getItem('medylan:locale');
      const initialLocale: Locale =
        savedLocale === 'en' || savedLocale === 'vi' ? savedLocale : guest.locale;
      setLocaleState(initialLocale);
      document.documentElement.lang = initialLocale;

      const savedSound = window.localStorage.getItem('medylan:sound');
      const initialSound = savedSound !== '0';
      setSoundEnabledState(initialSound);
      soundEngine.setEnabled(initialSound);

      if (!isSupabaseConfigured()) {
        setCoins(guest.coins);
        setTotalXp(guest.totalXp);
        setProgressMap(guest.progress);
        setLoadingAuth(false);
      }
    });

    if (!isSupabaseConfigured()) {
      return () => {
        active = false;
      };
    }

    const supabase = createClient();

    supabase.auth
      .getUser()
      .then(async ({ data }) => {
        if (!active) return;
        const currentUser = data.user ?? null;
        setUser(currentUser);
        await hydrateForUser(currentUser);
        if (active) setLoadingAuth(false);
      })
      .catch(() => {
        if (active) setLoadingAuth(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      await hydrateForUser(nextUser);
      setLoadingAuth(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [applyThemeDom, hydrateForUser]);

  const setTheme = useCallback(
    (next: ThemeId) => {
      setThemeState(next);
      applyThemeDom(next);
      const guest = readGuestStore();
      guest.theme = next;
      writeGuestStore(guest);
      if (user && isSupabaseConfigured()) {
        const supabase = createClient();
        void supabase.from('profiles').update({ theme: next }).eq('id', user.id);
      }
    },
    [applyThemeDom, user]
  );

  const setLocale = useCallback(
    (next: Locale) => {
      setLocaleState(next);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('medylan:locale', next);
        document.documentElement.lang = next;
      }
      const guest = readGuestStore();
      guest.locale = next;
      writeGuestStore(guest);
      if (user && isSupabaseConfigured()) {
        const supabase = createClient();
        void supabase.from('profiles').update({ locale: next }).eq('id', user.id);
      }
    },
    [user]
  );

  const setSoundEnabled = useCallback((next: boolean) => {
    setSoundEnabledState(next);
    soundEngine.setEnabled(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('medylan:sound', next ? '1' : '0');
    }
  }, []);

  const refreshData = useCallback(async () => {
    await hydrateForUser(user);
  }, [hydrateForUser, user]);

  const saveGameState = useCallback(
    async (
      gameId: GameId,
      difficulty: Difficulty,
      level: number,
      state: Record<string, unknown> | null
    ) => {
      await saveGameStateSnapshot(gameId, difficulty, level, state, user?.id ?? null);
      setProgressMap((prev) => ({
        ...prev,
        [gameId]: {
          ...prev[gameId],
          saved_state: state,
          saved_difficulty: state ? difficulty : null,
          saved_level: state ? level : null,
        },
      }));
    },
    [user]
  );

  const completeGame = useCallback(
    async (payload: GameCompletionPayload): Promise<GameCompletionResponse> => {
      const res = await recordGameCompletion(payload, user?.id ?? null);
      setCoins(res.coins);
      setTotalXp(res.total_xp);
      const refreshed = await loadAllProgress(user?.id ?? null);
      setProgressMap(refreshed);
      return res;
    },
    [user]
  );

  const buyUpgrade = useCallback(
    async (
      gameId: GameId,
      upgradeKey: string,
      cost: number,
      maxLevel = 5
    ): Promise<{ coins: number; upgrades: Record<string, number> }> => {
      const res = await purchaseUpgrade(
        gameId,
        upgradeKey,
        cost,
        maxLevel,
        user?.id ?? null
      );
      setCoins(res.coins);
      setProgressMap((prev) => ({
        ...prev,
        [gameId]: {
          ...prev[gameId],
          upgrades: res.upgrades,
        },
      }));
      return res;
    },
    [user]
  );

  const payForHint = useCallback(
    async (cost: number): Promise<number> => {
      const res = await spendHintCoins(cost, user?.id ?? null);
      setCoins(res.coins);
      return res.coins;
    },
    [user]
  );

  const syncGuestProgress = useCallback(async (): Promise<boolean> => {
    if (!user) return false;
    const ok = await syncGuestDataToCloud(user.id);
    if (ok) {
      await hydrateForUser(user);
      setHasGuestSync(false);
    }
    return ok;
  }, [hydrateForUser, user]);

  const updateProfileInfo = useCallback(
    async (patch: { display_name?: string; username?: string | null }) => {
      if (!user || !isSupabaseConfigured()) {
        return { error: 'Not signed in' };
      }
      const supabase = createClient();
      const { data, error } = await supabase
        .from('profiles')
        .update(patch)
        .eq('id', user.id)
        .select('*')
        .maybeSingle();

      if (error) {
        return { error: error.message };
      }
      if (data) {
        setProfile(data as Profile);
      }
      return { error: null };
    },
    [user]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      user,
      profile,
      loadingAuth,
      theme,
      setTheme,
      locale,
      setLocale,
      soundEnabled,
      setSoundEnabled,
      coins,
      totalXp,
      progressMap,
      hasGuestSync,
      refreshData,
      saveGameState,
      completeGame,
      buyUpgrade,
      payForHint,
      syncGuestProgress,
      updateProfileInfo,
    }),
    [
      user,
      profile,
      loadingAuth,
      theme,
      setTheme,
      locale,
      setLocale,
      soundEnabled,
      setSoundEnabled,
      coins,
      totalXp,
      progressMap,
      hasGuestSync,
      refreshData,
      saveGameState,
      completeGame,
      buyUpgrade,
      payForHint,
      syncGuestProgress,
      updateProfileInfo,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProviders');
  }
  return ctx;
}
