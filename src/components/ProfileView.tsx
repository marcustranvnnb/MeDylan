'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Award,
  Check,
  CheckCircle2,
  Coins,
  Globe,
  LogIn,
  LogOut,
  Palette,
  ShieldCheck,
  UploadCloud,
  User as UserIcon,
} from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import { THEMES } from '@/lib/themes';
import { getTranslations } from '@/lib/i18n';
import { playSound } from '@/lib/audio';

export function ProfileView() {
  const searchParams = useSearchParams();
  const {
    user,
    profile,
    loadingAuth,
    theme,
    setTheme,
    locale,
    setLocale,
    coins,
    totalXp,
    hasGuestSync,
    syncGuestProgress,
    updateProfileInfo,
  } = useApp();
  const t = getTranslations(locale);
  const tp = t.profile;

  const [displayNameDraft, setDisplayNameDraft] = useState<string | null>(null);
  const [usernameDraft, setUsernameDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [saveErr, setSaveErr] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncOk, setSyncOk] = useState(false);

  const justVerified = searchParams.get('verified') === '1';
  const displayName = displayNameDraft ?? profile?.display_name ?? '';
  const username = usernameDraft ?? profile?.username ?? '';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMsg(null);
    setSaveErr(null);

    const cleanUsername = username.trim().toLowerCase() || null;
    const res = await updateProfileInfo({
      display_name: displayName.trim() || 'Player',
      username: cleanUsername,
    });

    setSaving(false);
    if (res.error) {
      playSound('error');
      setSaveErr(res.error);
    } else {
      playSound('clear');
      setDisplayNameDraft(null);
      setUsernameDraft(null);
      setSaveMsg(tp.savedSuccess);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
          <UserIcon className="h-7 w-7 text-[var(--accent-primary)]" />
          <span>{tp.title}</span>
        </h1>
        <p className="mt-1 text-xs text-[var(--text-muted)] sm:text-sm">
          {tp.subtitle}
        </p>
      </div>

      {justVerified && (
        <div className="medylan-card flex items-center gap-2.5 border-[var(--success)] p-4 text-sm font-bold text-[var(--success)]">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{t.auth.verifiedBanner}</span>
        </div>
      )}

      {user && hasGuestSync && (
        <div className="medylan-card flex flex-wrap items-center justify-between gap-3 border-[var(--accent-primary)] p-4">
          <div className="flex items-center gap-2.5">
            <UploadCloud className="h-5 w-5 text-[var(--accent-primary)]" />
            <div>
              <p className="text-sm font-bold">{t.common.syncBannerTitle}</p>
              <p className="text-xs text-[var(--text-muted)]">{t.common.syncBannerDesc}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={syncing}
            onClick={async () => {
              setSyncing(true);
              const ok = await syncGuestProgress();
              setSyncing(false);
              if (ok) {
                playSound('upgrade');
                setSyncOk(true);
              }
            }}
            className="medylan-btn-primary px-4 py-2 text-xs"
          >
            {syncing ? t.common.loading : t.common.syncBtn}
          </button>
        </div>
      )}

      {syncOk && (
        <div className="medylan-card flex items-center gap-2 border-[var(--success)] p-3 text-xs font-bold text-[var(--success)]">
          <CheckCircle2 className="h-4 w-4" />
          <span>{t.common.syncSuccess}</span>
        </div>
      )}

      {/* Account Card */}
      <div className="medylan-card p-6 space-y-5">
        {loadingAuth ? (
          <p className="text-sm text-[var(--text-muted)]">{t.common.loading}</p>
        ) : user ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-lg font-extrabold">
                    {profile?.display_name ?? user.email}
                  </span>
                  {user.email_confirmed_at ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--success)]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--success)]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {tp.verifiedEmail}
                    </span>
                  ) : (
                    <span className="rounded-full bg-[var(--warning)]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--warning)]">
                      {tp.unverifiedEmail}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--text-muted)]">{user.email}</p>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="flex items-center gap-1 font-mono text-base font-extrabold text-[var(--warning)]">
                    <Coins className="h-4 w-4" />
                    {coins.toLocaleString()}
                  </div>
                  <div className="flex items-center justify-end gap-1 font-mono text-xs text-[var(--success)]">
                    <Award className="h-3.5 w-3.5" />
                    {totalXp.toLocaleString()} XP
                  </div>
                </div>
                <form action="/auth/signout" method="post">
                  <button
                    type="submit"
                    className="medylan-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs text-[var(--danger)]"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{t.nav.signOut}</span>
                  </button>
                </form>
              </div>
            </div>

            <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profDisplayName"
                  className="mb-1 block text-xs font-bold text-[var(--text-secondary)]"
                >
                  {t.auth.displayName}
                </label>
                <input
                  id="profDisplayName"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayNameDraft(e.target.value)}
                  className="medylan-input w-full px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="profUsername"
                  className="mb-1 block text-xs font-bold text-[var(--text-secondary)]"
                >
                  {tp.username}
                </label>
                <input
                  id="profUsername"
                  type="text"
                  value={username}
                  onChange={(e) => setUsernameDraft(e.target.value)}
                  placeholder="dylan_arcade"
                  className="medylan-input w-full px-3.5 py-2 text-sm"
                />
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {tp.usernameHint}
                </p>
              </div>

              <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="medylan-btn-primary px-5 py-2 text-sm"
                >
                  {saving ? t.common.loading : tp.saveProfile}
                </button>
                {saveMsg && (
                  <span className="text-xs font-bold text-[var(--success)]">
                    {saveMsg}
                  </span>
                )}
                {saveErr && (
                  <span className="text-xs font-bold text-[var(--danger)]">
                    {saveErr}
                  </span>
                )}
              </div>
            </form>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-base font-extrabold">{tp.guestMode}</div>
              <p className="text-xs text-[var(--text-muted)] sm:text-sm">
                {tp.guestPrompt}
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                href="/auth/login"
                className="medylan-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm"
              >
                <LogIn className="h-4 w-4" />
                <span>{t.nav.login}</span>
              </Link>
              <Link
                href="/auth/register"
                className="medylan-btn-primary px-4 py-2 text-xs sm:text-sm"
              >
                {t.nav.register}
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* 5-Theme Selector */}
      <div className="medylan-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Palette className="h-5 w-5 text-[var(--accent-primary)]" />
          <h2 className="text-base font-extrabold">{tp.themeSection}</h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {THEMES.map((item) => {
            const active = item.id === theme;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playSound('click');
                  setTheme(item.id);
                }}
                className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--bg-card-elevated)] ring-2 ring-[var(--accent-primary)]/40'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">
                    {locale === 'vi' ? item.nameVi : item.nameEn}
                  </span>
                  {active && (
                    <Check className="h-4 w-4 text-[var(--accent-primary)]" />
                  )}
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {locale === 'vi' ? item.descVi : item.descEn}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  {item.swatches.map((hex, i) => (
                    <span
                      key={i}
                      className="h-4 w-8 rounded-md border border-white/20"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Language Selector */}
      <div className="medylan-card flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="flex items-center gap-2.5">
          <Globe className="h-5 w-5 text-[var(--accent-primary)]" />
          <h2 className="text-base font-extrabold">{tp.languageSection}</h2>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setLocale('vi');
            }}
            className={`rounded-xl px-4 py-2 text-xs font-bold ${
              locale === 'vi' ? 'medylan-btn-primary' : 'medylan-btn-secondary'
            }`}
          >
            Tiếng Việt (VI)
          </button>
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setLocale('en');
            }}
            className={`rounded-xl px-4 py-2 text-xs font-bold ${
              locale === 'en' ? 'medylan-btn-primary' : 'medylan-btn-secondary'
            }`}
          >
            English (EN)
          </button>
        </div>
      </div>
    </div>
  );
}
