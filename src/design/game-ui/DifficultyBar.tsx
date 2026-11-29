'use client';

import type { ReactNode } from 'react';

export type DifficultyKey = 'easy' | 'medium' | 'hard' | 'expert';

export function DifficultyBar({
  current,
  options,
  onSelect,
  rightSlot,
}: {
  current: DifficultyKey;
  options: { id: DifficultyKey; label: string }[];
  onSelect: (diff: DifficultyKey) => void;
  rightSlot?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onSelect(opt.id)}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              current === opt.id ? 'medylan-btn-primary' : 'medylan-btn-secondary'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
      {rightSlot}
    </div>
  );
}
