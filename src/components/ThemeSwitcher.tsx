'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import { THEMES, getThemeConfig } from '@/lib/themes';
import { getTranslations } from '@/lib/i18n';
import { playSound } from '@/lib/audio';

export function ThemeSwitcher() {
  const { theme, setTheme, locale } = useApp();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const t = getTranslations(locale);
  const active = getThemeConfig(theme);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          playSound('click');
          setOpen((v) => !v);
        }}
        aria-label={t.nav.theme}
        aria-expanded={open}
        className="medylan-btn-secondary flex items-center gap-2 px-3 py-1.5 text-xs sm:text-sm"
      >
        <Palette className="h-4 w-4 text-[var(--accent-primary)]" />
        <span className="hidden md:inline">
          {locale === 'vi' ? active.nameVi : active.nameEn}
        </span>
        <span className="flex items-center gap-1">
          {active.swatches.map((hex, idx) => (
            <span
              key={idx}
              className="h-2.5 w-2.5 rounded-full border border-white/25"
              style={{ backgroundColor: hex }}
            />
          ))}
        </span>
      </button>

      {open && (
        <div
          className="medylan-card absolute right-0 z-50 mt-2 w-72 p-3 shadow-2xl"
          role="menu"
        >
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {t.nav.theme}
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">5 Themes</span>
          </div>
          <div className="space-y-1.5">
            {THEMES.map((item) => {
              const selected = item.id === theme;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setTheme(item.id);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition ${
                    selected
                      ? 'bg-[var(--bg-card-elevated)] ring-1 ring-[var(--accent-primary)]'
                      : 'hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {locale === 'vi' ? item.nameVi : item.nameEn}
                      </span>
                      <span className="rounded px-1.5 py-0.5 text-[10px] font-medium uppercase bg-[var(--bg-surface)] text-[var(--text-muted)]">
                        {item.isDark ? 'Dark' : 'Light'}
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">
                      {locale === 'vi' ? item.descVi : item.descEn}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {item.swatches.map((hex, i) => (
                      <span
                        key={i}
                        className="h-3.5 w-3.5 rounded-full border border-white/25"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                    {selected && (
                      <Check className="ml-1 h-4 w-4 text-[var(--accent-primary)]" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
