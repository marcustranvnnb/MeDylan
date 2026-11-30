'use client';

import { useEffect, useState } from 'react';
import { Heart, Sparkles, Star, X } from 'lucide-react';
import { BrandMark } from '@/design/artwork/BrandMark';

export interface MomDylanIntroCopy {
  badge: string;
  title: string;
  subtitle: string;
  tagline: string;
  enterBtn: string;
  skipBtn: string;
  replayBtn: string;
}

interface MomDylanIntroProps {
  open: boolean;
  copy: MomDylanIntroCopy;
  autoCloseMs?: number;
  onClose: () => void;
}

const FLOATING_ACCENTS = [
  { top: '12%', left: '14%', delay: '0s', kind: 'sparkle' },
  { top: '18%', right: '16%', delay: '0.7s', kind: 'heart' },
  { bottom: '18%', left: '18%', delay: '1.4s', kind: 'star' },
  { bottom: '16%', right: '14%', delay: '2.1s', kind: 'sparkle' },
  { top: '48%', left: '8%', delay: '1.1s', kind: 'heart' },
  { top: '44%', right: '9%', delay: '1.8s', kind: 'star' },
] as const;

export function MomDylanIntro({
  open,
  copy,
  autoCloseMs,
  onClose,
}: MomDylanIntroProps) {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !autoCloseMs || paused) return;
    const timer = window.setTimeout(onClose, autoCloseMs);
    return () => window.clearTimeout(timer);
  }, [open, autoCloseMs, paused, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="medylan-intro-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="medylan-card-elevated relative w-full max-w-xl overflow-hidden px-6 py-8 sm:px-10 sm:py-10 text-center"
        style={{
          background:
            'radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--accent-primary) 22%, transparent), transparent 62%), var(--bg-card)',
        }}
        onClick={(event) => event.stopPropagation()}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={copy.skipBtn}
          className="absolute right-4 top-4 rounded-xl p-2 text-[var(--text-muted)] transition hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {FLOATING_ACCENTS.map((item, idx) => {
            const Icon =
              item.kind === 'heart'
                ? Heart
                : item.kind === 'star'
                  ? Star
                  : Sparkles;
            return (
              <span
                key={idx}
                className="md-float-up absolute text-[var(--accent-primary)]/45"
                style={{
                  top: 'top' in item ? item.top : undefined,
                  bottom: 'bottom' in item ? item.bottom : undefined,
                  left: 'left' in item ? item.left : undefined,
                  right: 'right' in item ? item.right : undefined,
                  animationDelay: item.delay,
                }}
              >
                <Icon className="h-5 w-5" />
              </span>
            );
          })}
        </div>

        <div className="relative z-10 flex flex-col items-center gap-4">
          <div
            className="md-fade-slide-up relative flex h-20 w-20 items-center justify-center rounded-3xl border border-[var(--border-subtle)] shadow-lg"
            style={{
              background:
                'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
              boxShadow: 'var(--shadow-glow)',
            }}
          >
            <BrandMark className="h-10 w-10 text-white" />
            <span className="absolute -bottom-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--accent-secondary)] shadow">
              <Heart className="h-3.5 w-3.5 fill-current" />
            </span>
          </div>

          <span
            className="medylan-badge md-fade-slide-up"
            style={{ animationDelay: '90ms' }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {copy.badge}
          </span>

          <h2
            id="medylan-intro-title"
            className="md-fade-slide-up md-shimmer-text text-3xl font-extrabold tracking-tight sm:text-4xl"
            style={{ animationDelay: '160ms' }}
          >
            {copy.title}
          </h2>

          <p
            className="md-fade-slide-up max-w-md text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base"
            style={{ animationDelay: '230ms' }}
          >
            {copy.subtitle}
          </p>

          <p
            className="md-fade-slide-up rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card-elevated)] px-4 py-2.5 text-xs font-medium italic text-[var(--text-muted)] sm:text-sm"
            style={{ animationDelay: '300ms' }}
          >
            &ldquo;{copy.tagline}&rdquo;
          </p>

          <div
            className="md-fade-slide-up flex flex-wrap items-center justify-center gap-3 pt-2"
            style={{ animationDelay: '370ms' }}
          >
            <button
              type="button"
              onClick={onClose}
              autoFocus
              className="medylan-btn-primary inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold"
            >
              <Sparkles className="h-4 w-4" />
              {copy.enterBtn}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="medylan-btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium"
            >
              {copy.skipBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
