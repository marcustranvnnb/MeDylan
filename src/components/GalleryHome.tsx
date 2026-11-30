'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Coins,
  Gamepad2,
  Heart,
  Palette,
  Play,
  Sparkles,
  Trophy,
  UploadCloud,
} from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import type { GameId, LeaderboardEntry } from '@/lib/supabase/types';
import { GAME_REGISTRY, type GameCategory } from '@/lib/gameRegistry';
import { fetchLeaderboard } from '@/lib/storage/gameStorage';
import { getThemeConfig } from '@/lib/themes';
import {
  formatDuration,
  formatStr,
  getDifficultyLabel,
  getGameName,
  getTranslations,
} from '@/lib/i18n';
import { playSound } from '@/lib/audio';
import { GameArtwork } from '@/design/artwork/GameArtwork';
import { StatTile } from '@/design/primitives/StatTile';

export function GalleryHome() {
  const {
    user,
    locale,
    theme,
    coins,
    totalXp,
    progressMap,
    hasGuestSync,
    syncGuestProgress,
  } = useApp();
  const t = getTranslations(locale);
  const themeCfg = getThemeConfig(theme);

  const [categoryFilter, setCategoryFilter] = useState<'all' | GameCategory>('all');
  const [topEntries, setTopEntries] = useState<LeaderboardEntry[]>([]);
  const [previewGame, setPreviewGame] = useState<GameId>('sudoku');
  const [syncing, setSyncing] = useState(false);
  const [syncedMsg, setSyncedMsg] = useState(false);

  useEffect(() => {
    let active = true;
    fetchLeaderboard(previewGame, 'easy', 5).then((rows) => {
      if (active) setTopEntries(rows);
    });
    return () => {
      active = false;
    };
  }, [previewGame]);

  const totalGames = Object.values(progressMap).reduce(
    (sum, p) => sum + (p?.total_games ?? 0),
    0
  );

  const savedGames = GAME_REGISTRY.filter(
    (g) => progressMap[g.id]?.saved_state !== null && progressMap[g.id]?.saved_state !== undefined
  );

  const filteredGames =
    categoryFilter === 'all'
      ? GAME_REGISTRY
      : GAME_REGISTRY.filter((g) => g.category === categoryFilter);

  const categories: ('all' | GameCategory)[] = ['all', 'puzzle', 'arcade', 'campaign'];

  return (
    <div className="space-y-8">
      {/* Guest or Sync Banner */}
      {!user ? (
        <div className="medylan-card flex flex-wrap items-center justify-between gap-3 border-[var(--border-strong)] px-4 py-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5 text-[var(--text-secondary)]">
            <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
            <span>{t.common.guestBanner}</span>
          </div>
          <Link
            href="/auth/register"
            onClick={() => playSound('click')}
            className="medylan-btn-primary shrink-0 px-3.5 py-1.5 text-xs"
          >
            {t.nav.register}
          </Link>
        </div>
      ) : hasGuestSync ? (
        <div className="medylan-card flex flex-wrap items-center justify-between gap-3 border-[var(--accent-primary)] px-4 py-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <UploadCloud className="h-5 w-5 shrink-0 text-[var(--accent-primary)]" />
            <div>
              <p className="font-bold">{t.common.syncBannerTitle}</p>
              <p className="text-xs text-[var(--text-muted)]">{t.common.syncBannerDesc}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={syncing}
            onClick={async () => {
              setSyncing(true);
              const ok = await syncGuestProgress();
              setSyncing(false);
              if (ok) {
                playSound('upgrade');
                setSyncedMsg(true);
              }
            }}
            className="medylan-btn-primary px-4 py-2 text-xs"
          >
            {syncing ? t.common.loading : t.common.syncBtn}
          </button>
        </div>
      ) : syncedMsg ? (
        <div className="medylan-card flex items-center gap-2 border-[var(--success)] px-4 py-3 text-xs font-bold text-[var(--success)]">
          <CheckCircle2 className="h-4 w-4" />
          <span>{t.common.syncSuccess}</span>
        </div>
      ) : null}

      {/* Hero Section */}
      <section className="medylan-card relative overflow-hidden p-6 sm:p-8 lg:p-10">
        <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1 text-[11px] font-bold tracking-wider text-[var(--accent-primary)]">
              <Gamepad2 className="h-3.5 w-3.5" />
              {t.home.heroBadge}
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
              {t.home.heroTitle}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {t.home.heroSubtitle}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/games/block-blast"
                onClick={() => playSound('click')}
                className="medylan-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{t.games['block-blast'].name}</span>
              </Link>
              <Link
                href="/leaderboard"
                onClick={() => playSound('click')}
                className="medylan-btn-secondary inline-flex items-center gap-2 px-5 py-2.5 text-sm"
              >
                <Trophy className="h-4 w-4 text-[var(--warning)]" />
                <span>{t.nav.leaderboard}</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  window.dispatchEvent(new CustomEvent('medylan:open-intro'));
                }}
                className="medylan-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm"
              >
                <Heart className="h-4 w-4 text-[var(--accent-secondary)]" />
                <span>{t.intro.replayBtn}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 lg:w-72">
            <StatTile
              label={t.nav.coins}
              value={coins.toLocaleString()}
              icon={<Coins className="h-3.5 w-3.5 text-[var(--warning)]" />}
              tone="warning"
            />
            <StatTile
              label={t.home.totalXp}
              value={totalXp.toLocaleString()}
              icon={<Award className="h-3.5 w-3.5 text-[var(--success)]" />}
              tone="success"
            />
            <StatTile label={t.home.totalGames} value={totalGames} tone="accent" />
            <div className="medylan-card-elevated p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                <Palette className="h-3.5 w-3.5 text-[var(--accent-secondary)]" />
                <span>{t.home.currentTheme}</span>
              </div>
              <div className="mt-1 truncate text-xs font-bold text-[var(--text-primary)]">
                {locale === 'vi' ? themeCfg.nameVi : themeCfg.nameEn}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Saved Games Strip */}
      {savedGames.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
            {t.common.savedGamesTitle}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {savedGames.map((card) => {
              const p = progressMap[card.id];
              return (
                <Link
                  key={card.id}
                  href={card.href}
                  onClick={() => playSound('click')}
                  className="medylan-card-elevated flex items-center justify-between gap-3 p-3.5 transition hover:border-[var(--accent-primary)]"
                >
                  <div>
                    <div className="text-sm font-bold">{getGameName(card.id, locale)}</div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {p.saved_difficulty
                        ? getDifficultyLabel(p.saved_difficulty, locale)
                        : ''}{' '}
                      {p.saved_level ? `• ${t.common.level} ${p.saved_level}` : ''}
                    </div>
                  </div>
                  <span className="medylan-btn-primary px-3 py-1.5 text-xs">
                    {t.common.resume}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              playSound('click');
              setCategoryFilter(cat);
            }}
            className={`rounded-xl px-4 py-1.5 text-xs font-bold transition ${
              categoryFilter === cat ? 'medylan-btn-primary' : 'medylan-btn-secondary'
            }`}
          >
            {t.home.categories[cat]}
          </button>
        ))}
      </div>

      {/* Game Cards */}
      <section className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filteredGames.map((card) => {
          const gameMeta = t.games[card.id];
          const prog = progressMap[card.id];
          const hasSave = prog?.saved_state !== null && prog?.saved_state !== undefined;
          const campaignLevel = Math.min(card.campaignLevels || 15, prog?.highest_level ?? 1);
          const campaignPct = card.isCampaign
            ? Math.round((campaignLevel / card.campaignLevels) * 100)
            : 0;

          return (
            <div
              key={card.id}
              className="medylan-card group relative flex flex-col justify-between overflow-hidden p-6 transition hover:border-[var(--border-strong)]"
            >
              <div
                className={`pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-br ${card.accent} opacity-75`}
              />

              <div className="relative flex items-start justify-between gap-4">
                <div className="space-y-2">
                  <span className="inline-block rounded-full bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent-primary)]">
                    {gameMeta.badge}
                  </span>
                  <h2 className="text-xl font-extrabold tracking-tight">
                    {gameMeta.name}
                  </h2>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                    {gameMeta.shortDesc}
                  </p>
                </div>
                <div className="shrink-0 text-[var(--accent-primary)] transition-transform group-hover:scale-105">
                  <GameArtwork gameId={card.id} />
                </div>
              </div>

              <div className="relative mt-6 space-y-3 border-t border-[var(--border-subtle)] pt-4">
                {card.isCampaign && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[var(--text-muted)]">
                        {t.home.campaignProgress}
                      </span>
                      <span className="font-mono font-bold text-[var(--accent-primary)]">
                        {formatStr(t.home.levelsCount, { current: campaignLevel })}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-surface)]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-secondary)]"
                        style={{ width: `${campaignPct}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-4 text-xs text-[var(--text-muted)]">
                    <span>
                      {t.common.bestScore}:{' '}
                      <strong className="font-mono text-[var(--text-primary)]">
                        {(prog?.best_score ?? 0).toLocaleString()}
                      </strong>
                    </span>
                    <span>
                      {t.home.totalGames}:{' '}
                      <strong className="font-mono text-[var(--text-primary)]">
                        {prog?.total_games ?? 0}
                      </strong>
                    </span>
                  </div>

                  <Link
                    href={card.href}
                    onClick={() => playSound('click')}
                    className="medylan-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm"
                  >
                    <span>{hasSave ? t.common.resume : t.common.playNow}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Top Leaderboard Preview */}
      <section className="medylan-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-[var(--warning)]" />
            <h2 className="text-lg font-extrabold">{t.home.topPlayersTitle}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {GAME_REGISTRY.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  playSound('click');
                  setPreviewGame(g.id);
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                  previewGame === g.id
                    ? 'medylan-btn-primary'
                    : 'medylan-btn-secondary'
                }`}
              >
                {getGameName(g.id, locale)}
              </button>
            ))}
            <Link
              href="/leaderboard"
              className="ml-2 text-xs font-bold text-[var(--accent-primary)] hover:underline"
            >
              {t.home.viewFullLeaderboard} →
            </Link>
          </div>
        </div>

        {topEntries.length === 0 ? (
          <p className="rounded-xl bg-[var(--bg-surface)] p-4 text-center text-xs text-[var(--text-muted)]">
            {t.leaderboard.empty}
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {topEntries.map((entry, idx) => (
              <div
                key={entry.id}
                className="medylan-card-elevated flex items-center justify-between p-3"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[var(--warning)]">
                    #{idx + 1} • {getDifficultyLabel(entry.difficulty, locale)}
                  </div>
                  <div className="truncate text-sm font-bold">
                    {entry.profile?.display_name ?? 'Player'}
                  </div>
                </div>
                <div className="text-right font-mono">
                  <div className="text-sm font-extrabold text-[var(--accent-primary)]">
                    {entry.best_score.toLocaleString()}
                  </div>
                  {entry.best_time_seconds !== null && (
                    <div className="text-[10px] text-[var(--text-muted)]">
                      {formatDuration(entry.best_time_seconds)}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
