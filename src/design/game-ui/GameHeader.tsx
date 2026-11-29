import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';

export function GameHeader({
  title,
  description,
  backLabel,
  backHref = '/',
  actions,
}: {
  title: string;
  description: string;
  backLabel: string;
  backHref?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Link
          href={backHref}
          className="medylan-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{backLabel}</span>
        </Link>
        <div>
          <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
            {title}
          </h1>
          <p className="text-xs text-[var(--text-muted)]">{description}</p>
        </div>
      </div>

      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
