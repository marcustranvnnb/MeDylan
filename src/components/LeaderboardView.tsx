'use client';

import { useEffect, useState } from 'react';
import { Award, Medal, Trophy } from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import type { Difficulty, GameId, LeaderboardEntry } from '@/lib/supabase/types';
import { fetchLeaderboard } from '@/lib/storage/gameStorage';
import {
  DIFFICULTIES,
  formatDuration,
  getDifficultyLabel,
  getGameName,
  getTranslations,
} from '@/lib/i18n';
import { ALL_GAME_IDS } from '@/lib/gameRegistry';
import { playSound } from '@/lib/audio';

export function LeaderboardView() {
  const { user, locale } = useApp();
  const t = getTranslations(locale);
  const tl = t.leaderboard;

  const [gameId, setGameId] = useState<GameId>('sudoku');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  const queryKey = `${gameId}:${difficulty}`;
  const loading = loadedKey !== queryKey;

  useEffect(() => {
    let active = true;
    fetchLeaderboard(gameId, difficulty, 50).then((rows) => {
      if (active) {
        setEntries(rows);
        setLoadedKey(queryKey);
      }
    });
    return () => {
      active = false;
    };
  }, [gameId, difficulty, queryKey]);

  const userRankIdx = user
    ? entries.findIndex((entry) => entry.user_id === user.id)
    : -1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
            <Trophy className="h-7 w-7 text-[var(--warning)]" />
            <span>{tl.title}</span>
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)] sm:text-sm">
            {tl.subtitle}
          </p>
        </div>

        {user && (
          <div className="medylan-card-elevated px-4 py-2.5 text-xs">
            <span className="text-[var(--text-muted)]">{tl.yourRank}: </span>
            <strong className="font-mono text-sm text-[var(--accent-primary)]">
              {userRankIdx >= 0 ? `#${userRankIdx + 1}` : tl.unranked}
            </strong>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="medylan-card p-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          {ALL_GAME_IDS.map((gid) => (
            <button
              key={gid}
              type="button"
              onClick={() => {
                playSound('click');
                setGameId(gid);
              }}
              className={`rounded-xl px-4 py-2 text-xs font-bold sm:text-sm ${
                gameId === gid ? 'medylan-btn-primary' : 'medylan-btn-secondary'
              }`}
            >
              {getGameName(gid, locale)}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
          <span className="mr-1 text-xs font-bold text-[var(--text-muted)]">
            {t.common.difficulty}:
          </span>
          {DIFFICULTIES.map((diff) => (
            <button
              key={diff}
              type="button"
              onClick={() => {
                playSound('click');
                setDifficulty(diff);
              }}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                difficulty === diff
                  ? 'medylan-btn-primary'
                  : 'medylan-btn-secondary'
              }`}
            >
              {getDifficultyLabel(diff, locale)}
            </button>
          ))}
        </div>
      </div>

      {/* Top 3 Podium */}
      {!loading && entries.length > 0 && (
        <div className="grid gap-4 md:grid-cols-3">
          {entries.slice(0, 3).map((entry, idx) => {
            const medalColors = [
              'text-amber-400 border-amber-400/50',
              'text-slate-300 border-slate-300/40',
              'text-orange-400 border-orange-400/40',
            ];
            const isMe = user?.id === entry.user_id;
            return (
              <div
                key={entry.id}
                className={`medylan-card relative overflow-hidden p-5 ${
                  medalColors[idx] ?? ''
                } ${isMe ? 'ring-2 ring-[var(--accent-primary)]' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-lg font-extrabold">
                    <Medal className="h-5 w-5" />#{idx + 1}
                  </span>
                  {isMe && (
                    <span className="rounded-full bg-[var(--accent-primary)] px-2.5 py-0.5 text-[10px] font-extrabold text-[var(--accent-contrast)]">
                      {tl.youBadge}
                    </span>
                  )}
                </div>
                <div className="mt-3 text-lg font-extrabold truncate text-[var(--text-primary)]">
                  {entry.profile?.display_name ?? 'Player'}
                </div>
                {entry.profile?.username && (
                  <div className="text-xs text-[var(--text-muted)]">
                    @{entry.profile.username}
                  </div>
                )}
                <div className="mt-4 flex items-end justify-between border-t border-[var(--border-subtle)] pt-3">
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {tl.bestScore}
                    </div>
                    <div className="font-mono text-xl font-extrabold text-[var(--accent-primary)]">
                      {entry.best_score.toLocaleString()}
                    </div>
                  </div>
                  <div className="text-right font-mono text-xs text-[var(--text-secondary)]">
                    {entry.best_time_seconds !== null && (
                      <div>{formatDuration(entry.best_time_seconds)}</div>
                    )}
                    <div>
                      {t.common.level} {entry.highest_level}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Ranked Table */}
      <div className="medylan-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--text-muted)]">
            {t.common.loading}
          </div>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
            <Award className="h-9 w-9 text-[var(--text-muted)]" />
            <p className="text-sm text-[var(--text-muted)]">{tl.empty}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3">{tl.rank}</th>
                  <th className="px-4 py-3">{tl.player}</th>
                  <th className="px-4 py-3 text-right">{tl.bestScore}</th>
                  <th className="px-4 py-3 text-right">{tl.bestTime}</th>
                  <th className="px-4 py-3 text-right">{tl.highestLevel}</th>
                  <th className="px-4 py-3 text-right">{tl.hints}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {entries.map((entry, idx) => {
                  const isMe = user?.id === entry.user_id;
                  return (
                    <tr
                      key={entry.id}
                      className={`md-list-virtual ${
                        isMe
                          ? 'bg-[color-mix(in_srgb,var(--accent-primary)_12%,transparent)]'
                          : 'hover:bg-[var(--bg-surface)]/50'
                      }`}
                    >
                      <td className="px-4 py-3 font-mono font-bold">#{idx + 1}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--bg-card-elevated)] text-xs font-bold text-[var(--accent-primary)]">
                            {(entry.profile?.display_name ?? 'P')
                              .charAt(0)
                              .toUpperCase()}
                          </span>
                          <div>
                            <span className="font-bold">
                              {entry.profile?.display_name ?? 'Player'}
                            </span>
                            {isMe && (
                              <span className="ml-2 rounded-full bg-[var(--accent-primary)] px-2 py-0.5 text-[10px] font-extrabold text-[var(--accent-contrast)]">
                                {tl.youBadge}
                              </span>
                            )}
                            {entry.profile?.username && (
                              <div className="text-[11px] text-[var(--text-muted)]">
                                @{entry.profile.username}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-extrabold text-[var(--accent-primary)]">
                        {entry.best_score.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[var(--text-secondary)]">
                        {entry.best_time_seconds !== null
                          ? formatDuration(entry.best_time_seconds)
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono">
                        {entry.highest_level}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[var(--text-muted)]">
                        {entry.hints_used}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
