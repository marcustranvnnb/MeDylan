'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Coins,
  Gamepad2,
  History,
  LogIn,
  LogOut,
  Menu,
  Trophy,
  User as UserIcon,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';
import { BrandMark } from '@/design/artwork/BrandMark';
import { getTranslations } from '@/lib/i18n';
import { playSound } from '@/lib/audio';

export function Navbar() {
  const pathname = usePathname();
  const {
    user,
    profile,
    coins,
    locale,
    setLocale,
    soundEnabled,
    setSoundEnabled,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = getTranslations(locale);

  const navLinks = [
    { href: '/', label: t.nav.gallery, icon: Gamepad2 },
    { href: '/leaderboard', label: t.nav.leaderboard, icon: Trophy },
    { href: '/history', label: t.nav.history, icon: History },
  ];

  const displayName =
    profile?.display_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Player';

  return (
    <header className="medylan-glass sticky top-0 z-40">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 group"
            onClick={() => playSound('click')}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] text-[var(--accent-contrast)] shadow-md transition-transform group-hover:scale-105">
              <BrandMark className="h-5 w-5 fill-current" />
            </span>
            <div className="leading-tight">
              <span className="block text-base font-extrabold tracking-tight text-[var(--text-primary)]">
                MeDylan
              </span>
              <span className="hidden text-[10px] font-medium text-[var(--text-muted)] sm:block">
                {t.brandTagline}
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive =
                link.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => playSound('click')}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[var(--bg-card-elevated)] text-[var(--accent-primary)] ring-1 ring-[var(--border-strong)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-bold text-[var(--warning)] sm:text-sm"
            title={t.nav.coins}
          >
            <Coins className="h-4 w-4" />
            <span className="font-mono">{coins.toLocaleString()}</span>
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playSound('click');
            }}
            aria-label={soundEnabled ? t.nav.soundOn : t.nav.soundOff}
            title={soundEnabled ? t.nav.soundOn : t.nav.soundOff}
            className="medylan-btn-secondary hidden p-2 sm:inline-flex"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-[var(--accent-primary)]" />
            ) : (
              <VolumeX className="h-4 w-4 text-[var(--text-muted)]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playSound('click');
              setLocale(locale === 'vi' ? 'en' : 'vi');
            }}
            className="medylan-btn-secondary px-2.5 py-1.5 text-xs font-bold tracking-wide"
            title="Switch Language (VI/EN)"
          >
            {locale === 'vi' ? 'VI' : 'EN'}
          </button>

          <ThemeSwitcher />

          {user ? (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Link
                href="/profile"
                onClick={() => playSound('click')}
                className="medylan-btn-secondary flex items-center gap-2 px-3 py-1.5 text-sm"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[11px] font-bold text-[var(--accent-contrast)]">
                  {displayName.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-28 truncate">{displayName}</span>
              </Link>
              <form action="/auth/signout" method="post">
                <button
                  type="submit"
                  title={t.nav.signOut}
                  className="medylan-btn-secondary p-2 text-[var(--text-muted)] hover:text-[var(--danger)]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </form>
            </div>
          ) : (
            <Link
              href="/auth/login"
              onClick={() => playSound('click')}
              className="medylan-btn-primary hidden items-center gap-1.5 px-3.5 py-1.5 text-xs sm:inline-flex sm:text-sm"
            >
              <LogIn className="h-4 w-4" />
              <span>{t.nav.login}</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="medylan-btn-secondary p-2 lg:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 lg:hidden">
          <div className="flex flex-col gap-1.5">
            {navLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-card)]"
                >
                  <Icon className="h-4 w-4 text-[var(--accent-primary)]" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
            <div className="mt-2 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className="medylan-btn-secondary flex items-center gap-2 px-3 py-2 text-xs"
              >
                {soundEnabled ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
                <span>{soundEnabled ? t.nav.soundOn : t.nav.soundOff}</span>
              </button>
              {user ? (
                <div className="flex items-center gap-2">
                  <Link
                    href="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="medylan-btn-secondary flex items-center gap-1.5 px-3 py-2 text-xs"
                  >
                    <UserIcon className="h-4 w-4" />
                    <span>{t.nav.profile}</span>
                  </Link>
                  <form action="/auth/signout" method="post">
                    <button
                      type="submit"
                      className="medylan-btn-secondary px-3 py-2 text-xs text-[var(--danger)]"
                    >
                      {t.nav.signOut}
                    </button>
                  </form>
                </div>
              ) : (
                <Link
                  href="/auth/login"
                  onClick={() => setMobileOpen(false)}
                  className="medylan-btn-primary flex items-center gap-1.5 px-4 py-2 text-xs"
                >
                  <LogIn className="h-4 w-4" />
                  <span>{t.nav.login}</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
