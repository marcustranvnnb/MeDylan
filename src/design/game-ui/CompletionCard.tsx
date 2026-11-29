'use client';

import { CheckCircle2, Coins, Star, Trophy } from 'lucide-react';

export function CompletionCard({
  isVictory,
  title,
  subtitle,
  scoreLabel,
  score,
  coinsLabel,
  coinsEarned,
  xpEarned,
  newRecordLabel,
  isNewRecord,
  stars = 0,
  restartLabel,
  onRestart,
  primaryActionLabel,
  onPrimaryAction,
}: {
  isVictory: boolean;
  title: string;
  subtitle?: string;
  scoreLabel: string;
  score: number;
  coinsLabel: string;
  coinsEarned: number;
  xpEarned: number;
  newRecordLabel?: string;
  isNewRecord?: boolean;
  stars?: number;
  restartLabel: string;
  onRestart: () => void;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
}) {
  return (
    <div className="medylan-card border-[var(--border-strong)] p-5 space-y-3 md-pop">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          {isVictory ? (
            <CheckCircle2 className="h-7 w-7 shrink-0 text-[var(--success)]" />
          ) : (
            <Trophy className="h-7 w-7 shrink-0 text-[var(--danger)]" />
          )}
          <div>
            <h2 className="text-lg font-extrabold">{title}</h2>
            {subtitle && (
              <p className="text-xs text-[var(--text-muted)]">{subtitle}</p>
            )}
          </div>
        </div>

        {stars > 0 && (
          <div className="flex gap-1">
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`h-5 w-5 ${
                  s <= stars
                    ? 'fill-[var(--warning)] text-[var(--warning)]'
                    : 'text-[var(--text-muted)]'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-xl bg-[var(--bg-surface)] p-3 text-center">
        <div>
          <div className="text-[11px] text-[var(--text-muted)]">{scoreLabel}</div>
          <div className="font-mono text-base font-extrabold text-[var(--accent-primary)]">
            {score.toLocaleString()}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-[var(--text-muted)]">{coinsLabel}</div>
          <div className="flex items-center justify-center gap-1 font-mono text-base font-extrabold text-[var(--warning)]">
            <Coins className="h-4 w-4" />+{coinsEarned}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-[var(--text-muted)]">XP</div>
          <div className="font-mono text-base font-extrabold text-[var(--success)]">
            +{xpEarned}
          </div>
        </div>
      </div>

      {isNewRecord && newRecordLabel && (
        <div className="rounded-lg bg-[var(--warning)]/15 px-3 py-1.5 text-center text-xs font-bold text-[var(--warning)]">
          ★ {newRecordLabel}
        </div>
      )}

      <div className="flex gap-2">
        {primaryActionLabel && onPrimaryAction && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="medylan-btn-primary flex-1 py-2.5 text-sm"
          >
            {primaryActionLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onRestart}
          className={`${
            primaryActionLabel ? 'medylan-btn-secondary flex-1' : 'medylan-btn-primary w-full'
          } py-2.5 text-sm`}
        >
          {restartLabel}
        </button>
      </div>
    </div>
  );
}
