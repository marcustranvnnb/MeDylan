'use client';

import { Lightbulb } from 'lucide-react';

export function HintBanner({
  message,
  applyLabel,
  onApply,
}: {
  message: string;
  applyLabel?: string;
  onApply?: () => void;
}) {
  return (
    <div className="rounded-xl border border-[var(--warning)]/40 bg-[var(--bg-surface)] p-3.5 text-xs sm:text-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2 text-[var(--text-primary)]">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" />
          <span>{message}</span>
        </div>
        {onApply && applyLabel && (
          <button
            type="button"
            onClick={onApply}
            className="medylan-btn-primary shrink-0 px-3 py-1.5 text-xs"
          >
            {applyLabel}
          </button>
        )}
      </div>
    </div>
  );
}
