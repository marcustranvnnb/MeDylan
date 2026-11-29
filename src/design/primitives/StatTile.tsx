import type { ReactNode } from 'react';

export type StatTone = 'accent' | 'warning' | 'success' | 'danger' | 'neutral';

const TONE_CLASS: Record<StatTone, string> = {
  accent: 'text-[var(--accent-primary)]',
  warning: 'text-[var(--warning)]',
  success: 'text-[var(--success)]',
  danger: 'text-[var(--danger)]',
  neutral: 'text-[var(--text-primary)]',
};

export function StatTile({
  label,
  value,
  icon,
  tone = 'neutral',
  elevated = true,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  tone?: StatTone;
  elevated?: boolean;
}) {
  return (
    <div className={elevated ? 'medylan-card-elevated p-3.5' : 'medylan-card p-4'}>
      <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
        {icon}
        <span>{label}</span>
      </div>
      <div className={`mt-1 font-mono text-xl font-extrabold ${TONE_CLASS[tone]}`}>
        {value}
      </div>
    </div>
  );
}
