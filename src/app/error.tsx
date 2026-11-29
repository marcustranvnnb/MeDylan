'use client';

import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <div className="medylan-card p-8 space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--danger)]/15 text-[var(--danger)]">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-extrabold">Đã xảy ra lỗi / Something went wrong</h1>
        <p className="text-xs text-[var(--text-muted)] break-words">
          {error.message || 'Unexpected application error'}
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="medylan-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Thử lại / Retry</span>
          </button>
          <Link href="/" className="medylan-btn-secondary px-4 py-2 text-xs">
            Gallery
          </Link>
        </div>
      </div>
    </div>
  );
}
