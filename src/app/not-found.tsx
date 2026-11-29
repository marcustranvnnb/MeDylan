import Link from 'next/link';
import { ArrowLeft, Gamepad2 } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <div className="medylan-card p-8 space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]">
          <Gamepad2 className="h-7 w-7" />
        </div>
        <h1 className="font-mono text-4xl font-extrabold text-[var(--accent-primary)]">
          404
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Trang hoặc trò chơi bạn tìm kiếm không tồn tại / Page not found.
        </p>
        <Link
          href="/"
          className="medylan-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>MeDylan Gallery</span>
        </Link>
      </div>
    </div>
  );
}
