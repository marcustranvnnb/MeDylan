'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Clock,
  Coins,
  Gamepad2,
  History as HistoryIcon,
  Play,
  Star,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import type {
  Difficulty,
  GameId,
  GameResult,
  GameSession,
} from '@/lib/supabase/types';
import { fetchPlayHistory } from '@/lib/storage/gameStorage';
import {
  DIFFICULTIES,
  formatDuration,
  formatStr,
  getDifficultyLabel,
  getGameName,
  getResultLabel,
  getTranslations,
} from '@/lib/i18n';
import { GAME_REGISTRY } from '@/lib/gameRegistry';
import { playSound } from '@/lib/audio';

const ALL_RESULTS: GameResult[] = ['won', 'completed', 'lost', 'abandoned'];

export function HistoryView() {
  const { user, locale, progressMap, saveGameState } = useApp();
  const t = getTranslations(locale);
  const th = t.history;

  const [gameFilter, setGameFilter] = useState<GameId | 'all'>('all');
  const [diffFilter, setDiffFilter] = useState<Difficulty | 'all'>('all');
  const [resultFilter, setResultFilter] = useState<GameResult | 'all'>('all');
  const [sessions, setSessions] = useState<GameSession[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  const queryKey = `${user?.id ?? 'guest'}:${gameFilter}:${diffFilter}:${resultFilter}`;
  const loading = loadedKey !== queryKey;

  useEffect(() => {
    let active = true;
    fetchPlayHistory(user?.id ?? null, {
      gameId: gameFilter,
      difficulty: diffFilter,
      result: resultFilter,
    }).then((rows) => {
      if (active) {
        setSessions(rows);
        setLoadedKey(queryKey);
      }
    });
    return () => {
      active = false;
    };
  }, [diffFilter, gameFilter, queryKey, resultFilter, user]);

  const totalMatches = Object.values(progressMap).reduce(
    (sum, p) => sum + (p?.total_games ?? 0),
    0
  );
  const totalWins = Object.values(progressMap).reduce(
    (sum, p) => sum + (p?.total_wins ?? 0),
    0
  );
  const winRate =
    totalMatches > 0 ? Math.round((totalWins / totalMatches) * 100) : 0;
  const totalCoinsFromSessions = sessions.reduce(
    (sum, s) => sum + (s.coins_earned ?? 0),
    0
  );
  const bestCampaignLevel = Math.max(
    progressMap['block-blast']?.highest_level ?? 1,
    progressMap['brick-breaker']?.highest_level ?? 1
  );

  const activeSaves = GAME_REGISTRY.filter(
    (g) =>
      progressMap[g.id]?.saved_state !== null &&
      progressMap[g.id]?.saved_state !== undefined
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
          <HistoryIcon className="h-7 w-7 text-[var(--accent-primary)]" />
          <span>{th.title}</span>
        </h1>
        <p className="mt-1 text-xs text-[var(--text-muted)] sm:text-sm">
          {th.subtitle}
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="medylan-card p-4">
          <div className="text-xs text-[var(--text-muted)]">{th.totalMatches}</div>
          <div className="mt-1 font-mono text-2xl font-extrabold text-[var(--accent-primary)]">
            {totalMatches}
          </div>
        </div>
        <div className="medylan-card p-4">
          <div className="text-xs text-[var(--text-muted)]">{th.winRate}</div>
          <div className="mt-1 font-mono text-2xl font-extrabold text-[var(--success)]">
            {winRate}%
          </div>
        </div>
        <div className="medylan-card p-4">
          <div className="text-xs text-[var(--text-muted)]">{th.coinsEarnedTotal}</div>
          <div className="mt-1 flex items-center gap-1.5 font-mono text-2xl font-extrabold text-[var(--warning)]">
            <Coins className="h-5 w-5" />
            {totalCoinsFromSessions.toLocaleString()}
          </div>
        </div>
        <div className="medylan-card p-4">
          <div className="text-xs text-[var(--text-muted)]">{th.highestCampaign}</div>
          <div className="mt-1 font-mono text-2xl font-extrabold text-[var(--accent-secondary)]">
            Lv {Math.min(15, bestCampaignLevel)}/15
          </div>
        </div>
      </div>

      {/* Saved Games */}
      {activeSaves.length > 0 && (
        <div className="medylan-card p-5 space-y-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
            {t.common.savedGamesTitle}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {activeSaves.map((g) => {
              const p = progressMap[g.id];
              return (
                <div
                  key={g.id}
                  className="medylan-card-elevated flex items-center justify-between gap-3 p-3.5"
                >
                  <div>
                    <div className="text-sm font-bold">{getGameName(g.id, locale)}</div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {p.saved_difficulty
                        ? getDifficultyLabel(p.saved_difficulty, locale)
                        : ''}{' '}
                      {p.saved_level ? `• ${t.common.level} ${p.saved_level}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={g.href}
                      className="medylan-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-xs"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>{t.common.resume}</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => void saveGameState(g.id, 'easy', 1, null)}
                      title={t.common.discardSave}
                      className="medylan-btn-secondary p-1.5 text-[var(--danger)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Per-Game Progression */}
      <div className="space-y-3">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
          {th.progressOverview}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {GAME_REGISTRY.map((g) => {
            const p = progressMap[g.id];
            const totalStars = Object.values(p?.level_stars ?? {}).reduce(
              (a, b) => a + b,
              0
            );
            const totalUpgrades = Object.values(p?.upgrades ?? {}).reduce(
              (a, b) => a + b,
              0
            );
            const isCampaign = g.isCampaign;

            return (
              <Link
                key={g.id}
                href={g.href}
                className="medylan-card p-4 space-y-2.5 transition hover:border-[var(--border-strong)]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold">
                    {getGameName(g.id, locale)}
                  </span>
                  <Gamepad2 className="h-4 w-4 text-[var(--accent-primary)]" />
                </div>
                <div className="flex justify-between text-xs text-[var(--text-secondary)]">
                  <span>{t.common.bestScore}</span>
                  <strong className="font-mono text-[var(--accent-primary)]">
                    {(p?.best_score ?? 0).toLocaleString()}
                  </strong>
                </div>
                <div className="flex justify-between text-xs text-[var(--text-secondary)]">
                  <span>{th.totalMatches}</span>
                  <strong className="font-mono">
                    {formatStr(th.winsCount, {
                      wins: p?.total_wins ?? 0,
                      total: p?.total_games ?? 0,
                    })}
                  </strong>
                </div>
                {isCampaign && (
                  <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-xs">
                    <span className="font-mono font-bold text-[var(--warning)] inline-flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-current" />
                      {totalStars}/45
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {formatStr(th.upgradesCount, { n: totalUpgrades })}
                    </span>
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Filters & Match Log */}
      <div className="medylan-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-extrabold">{th.sessionLog}</h2>
          <div className="flex flex-wrap gap-2">
            <select
              value={gameFilter}
              onChange={(e) => {
                playSound('click');
                setGameFilter(e.target.value as GameId | 'all');
              }}
              className="medylan-input px-3 py-1.5 text-xs font-semibold"
              aria-label={th.filterGame}
            >
              <option value="all">
                {th.filterGame}: {th.all}
              </option>
              {GAME_REGISTRY.map((g) => (
                <option key={g.id} value={g.id}>
                  {getGameName(g.id, locale)}
                </option>
              ))}
            </select>

            <select
              value={diffFilter}
              onChange={(e) => {
                playSound('click');
                setDiffFilter(e.target.value as Difficulty | 'all');
              }}
              className="medylan-input px-3 py-1.5 text-xs font-semibold"
              aria-label={th.filterDiff}
            >
              <option value="all">
                {th.filterDiff}: {th.all}
              </option>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {getDifficultyLabel(d, locale)}
                </option>
              ))}
            </select>

            <select
              value={resultFilter}
              onChange={(e) => {
                playSound('click');
                setResultFilter(e.target.value as GameResult | 'all');
              }}
              className="medylan-input px-3 py-1.5 text-xs font-semibold"
              aria-label={th.filterResult}
            >
              <option value="all">
                {th.filterResult}: {th.all}
              </option>
              {ALL_RESULTS.map((r) => (
                <option key={r} value={r}>
                  {getResultLabel(r, locale)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--text-muted)]">
            {t.common.loading}
          </div>
        ) : sessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl bg-[var(--bg-surface)] p-8 text-center">
            <Trophy className="h-8 w-8 text-[var(--text-muted)]" />
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">
              {th.noSessions}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[var(--border-subtle)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="py-2.5 pr-4">Game</th>
                  <th className="py-2.5 pr-4">{t.common.difficulty}</th>
                  <th className="py-2.5 pr-4">{t.common.level}</th>
                  <th className="py-2.5 pr-4">{t.common.status}</th>
                  <th className="py-2.5 pr-4 text-right">{t.common.score}</th>
                  <th className="py-2.5 pr-4 text-right">{t.common.time}</th>
                  <th className="py-2.5 text-right">{t.nav.coins}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {sessions.map((s) => (
                  <tr key={s.id} className="md-list-virtual hover:bg-[var(--bg-surface)]/40">
                    <td className="py-3 pr-4 font-bold">
                      {getGameName(s.game_id, locale)}
                    </td>
                    <td className="py-3 pr-4 text-[var(--text-secondary)]">
                      {getDifficultyLabel(s.difficulty, locale)}
                    </td>
                    <td className="py-3 pr-4 font-mono">
                      {s.mode === 'campaign' ? `Lv ${s.level_number}` : t.common[s.mode]}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          s.result === 'won' || s.result === 'completed'
                            ? 'bg-[var(--success)]/15 text-[var(--success)]'
                            : 'bg-[var(--danger)]/15 text-[var(--danger)]'
                        }`}
                      >
                        {getResultLabel(s.result, locale)}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-right font-mono font-bold text-[var(--accent-primary)]">
                      {s.score.toLocaleString()}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDuration(s.duration_seconds)}
                      </span>
                    </td>
                    <td className="py-3 text-right font-mono font-bold text-[var(--warning)]">
                      +{s.coins_earned}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
