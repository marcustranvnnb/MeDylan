'use client';

import { Sparkles } from 'lucide-react';

export function ResumeBanner({
  title,
  details,
  resumeLabel,
  discardLabel,
  onResume,
  onDiscard,
}: {
  title: string;
  details: string;
  resumeLabel: string;
  discardLabel: string;
  onResume: () => void;
  onDiscard: () => void;
}) {
  return (
    <div className="medylan-card flex flex-wrap items-center justify-between gap-3 border-[var(--accent-primary)] p-4">
      <div className="flex items-center gap-3 text-sm">
        <Sparkles className="h-5 w-5 shrink-0 text-[var(--accent-primary)]" />
        <div>
          <span className="font-bold">{title}: </span>
          <span className="text-[var(--text-secondary)]">{details}</span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onResume}
          className="medylan-btn-primary px-3.5 py-1.5 text-xs"
        >
          {resumeLabel}
        </button>
        <button
          type="button"
          onClick={onDiscard}
          className="medylan-btn-secondary px-3 py-1.5 text-xs"
        >
          {discardLabel}
        </button>
      </div>
    </div>
  );
}
