'use client';

import { ShieldCheck } from 'lucide-react';

export interface CookieConsentCopy {
  badge: string;
  title: string;
  description: string;
  acceptAll: string;
  essentialOnly: string;
}

interface CookieConsentBannerProps {
  visible: boolean;
  saving?: boolean;
  copy: CookieConsentCopy;
  onAcceptAll: () => void;
  onEssentialOnly: () => void;
}

export function CookieConsentBanner({
  visible,
  saving = false,
  copy,
  onAcceptAll,
  onEssentialOnly,
}: CookieConsentBannerProps) {
  if (!visible) return null;

  return (
    <aside
      role="region"
      aria-label={copy.title}
      className="fixed bottom-4 left-4 right-4 z-40 sm:left-auto sm:right-6 sm:bottom-6 sm:max-w-md"
    >
      <div className="medylan-card-elevated md-fade-slide-up p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <span className="medylan-badge text-[10px]">{copy.badge}</span>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              {copy.title}
            </h3>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {copy.description}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={onAcceptAll}
                className="medylan-btn-primary px-3.5 py-1.5 text-xs font-semibold disabled:opacity-60"
              >
                {copy.acceptAll}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={onEssentialOnly}
                className="medylan-btn-secondary px-3 py-1.5 text-xs font-medium disabled:opacity-60"
              >
                {copy.essentialOnly}
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
