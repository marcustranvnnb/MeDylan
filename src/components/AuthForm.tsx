'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, CheckCircle2, Mail, RefreshCw } from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { useApp } from '@/components/AppProviders';
import { formatStr, getTranslations } from '@/lib/i18n';
import { playSound } from '@/lib/audio';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale, refreshData } = useApp();
  const t = getTranslations(locale);
  const ta = t.auth;

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [verificationPendingEmail, setVerificationPendingEmail] = useState<string | null>(
    null
  );
  const [showResendOnLogin, setShowResendOnLogin] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const urlError = searchParams.get('error');
  const displayedError = errorMsg ?? (urlError ? decodeURIComponent(urlError) : null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = window.setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendCooldown]);

  const handleResendVerification = async (targetEmail: string) => {
    if (!targetEmail || resendCooldown > 0 || !isSupabaseConfigured()) return;
    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: targetEmail.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/profile?verified=1`,
        },
      });
      if (error) {
        setErrorMsg(error.message);
      } else {
        playSound('hint');
        setInfoMsg(ta.resentOk);
        setResendCooldown(60);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleOAuth = async () => {
    if (!isSupabaseConfigured()) return;
    playSound('click');
    setLoading(true);
    setErrorMsg(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/profile`,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });
      if (error) {
        if (
          error.message.toLowerCase().includes('provider') ||
          error.message.toLowerCase().includes('unsupported')
        ) {
          setErrorMsg(ta.googleNotConfigured);
        } else {
          setErrorMsg(error.message);
        }
        setLoading(false);
      }
    } catch {
      setErrorMsg(ta.googleNotConfigured);
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured()) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setShowResendOnLogin(false);

    if (password.length < 6) {
      setErrorMsg(ta.passwordTooShort);
      return;
    }

    if (mode === 'register' && password !== confirmPassword) {
      setErrorMsg(ta.passwordMismatch);
      return;
    }

    setLoading(true);
    const supabase = createClient();

    try {
      if (mode === 'register') {
        const cleanEmail = email.trim();
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: displayName.trim() || cleanEmail.split('@')[0],
            },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/profile?verified=1`,
          },
        });

        if (error) {
          setErrorMsg(error.message);
          playSound('error');
        } else if (
          data.user &&
          Array.isArray(data.user.identities) &&
          data.user.identities.length === 0
        ) {
          setErrorMsg(ta.alreadyRegistered);
          playSound('error');
        } else if (data.session) {
          await refreshData();
          playSound('win');
          router.push('/profile');
        } else {
          playSound('hint');
          setVerificationPendingEmail(cleanEmail);
          setResendCooldown(60);
        }
      } else {
        const cleanEmail = email.trim();
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) {
          playSound('error');
          if (error.message.toLowerCase().includes('email not confirmed')) {
            setErrorMsg(ta.unconfirmedNotice);
            setShowResendOnLogin(true);
          } else {
            setErrorMsg(error.message);
          }
        } else {
          await refreshData();
          playSound('clear');
          router.push('/profile');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  if (verificationPendingEmail) {
    return (
      <div className="mx-auto max-w-md py-6">
        <div className="medylan-card p-6 sm:p-8 text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]">
            <Mail className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-extrabold">{ta.verifyTitle}</h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            {formatStr(ta.verifyDesc, { email: verificationPendingEmail })}
          </p>

          {infoMsg && (
            <div className="flex items-center justify-center gap-2 rounded-xl bg-[var(--success)]/15 p-3 text-xs font-bold text-[var(--success)]">
              <CheckCircle2 className="h-4 w-4" />
              <span>{infoMsg}</span>
            </div>
          )}

          {displayedError && (
            <div className="flex items-center justify-center gap-2 rounded-xl bg-[var(--danger)]/15 p-3 text-xs font-bold text-[var(--danger)]">
              <AlertCircle className="h-4 w-4" />
              <span>{displayedError}</span>
            </div>
          )}

          <button
            type="button"
            disabled={loading || resendCooldown > 0}
            onClick={() => void handleResendVerification(verificationPendingEmail)}
            className="medylan-btn-secondary flex w-full items-center justify-center gap-2 py-2.5 text-sm"
          >
            <RefreshCw className="h-4 w-4" />
            <span>
              {resendCooldown > 0
                ? formatStr(ta.resendCooldown, { s: resendCooldown })
                : ta.resendBtn}
            </span>
          </button>

          <Link
            href="/auth/login"
            className="block pt-2 text-xs font-bold text-[var(--accent-primary)] hover:underline"
          >
            {ta.goLogin} →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md py-4 sm:py-8">
      <div className="medylan-card p-6 sm:p-8 space-y-5">
        <div className="space-y-1.5 text-center">
          <h1 className="text-2xl font-extrabold tracking-tight">
            {mode === 'login' ? ta.loginTitle : ta.registerTitle}
          </h1>
          <p className="text-xs leading-relaxed text-[var(--text-muted)] sm:text-sm">
            {mode === 'login' ? ta.loginSubtitle : ta.registerSubtitle}
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void handleGoogleOAuth()}
          className="medylan-btn-secondary flex w-full items-center justify-center gap-2.5 py-2.5 text-sm"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4">
            <path
              fill="#EA4335"
              d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.9C6.2 7.2 8.9 5 12 5z"
            />
            <path
              fill="#4285F4"
              d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
            />
            <path
              fill="#FBBC05"
              d="M5.3 14.7c-.2-.8-.4-1.7-.4-2.7s.2-1.9.4-2.7L1.6 6.4C.6 8.3 0 10.1 0 12s.6 3.7 1.6 5.6l3.7-2.9z"
            />
            <path
              fill="#34A853"
              d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.9C3.5 20.4 7.4 23 12 23z"
            />
          </svg>
          <span>{ta.googleBtn}</span>
        </button>

        <div className="relative flex items-center justify-center">
          <span className="h-px w-full bg-[var(--border-subtle)]" />
          <span className="bg-[var(--bg-card)] px-3 text-xs font-semibold text-[var(--text-muted)]">
            {ta.orDivider}
          </span>
          <span className="h-px w-full bg-[var(--border-subtle)]" />
        </div>

        {displayedError && (
          <div className="space-y-2 rounded-xl bg-[var(--danger)]/15 p-3 text-xs font-semibold text-[var(--danger)]">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{displayedError}</span>
            </div>
            {showResendOnLogin && email && (
              <button
                type="button"
                disabled={resendCooldown > 0}
                onClick={() => void handleResendVerification(email)}
                className="underline font-bold"
              >
                {resendCooldown > 0
                  ? formatStr(ta.resendCooldown, { s: resendCooldown })
                  : ta.resendBtn}
              </button>
            )}
          </div>
        )}

        {infoMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-[var(--success)]/15 p-3 text-xs font-bold text-[var(--success)]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{infoMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div>
              <label
                htmlFor="displayName"
                className="mb-1 block text-xs font-bold text-[var(--text-secondary)]"
              >
                {ta.displayName}
              </label>
              <input
                id="displayName"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={ta.displayNamePlaceholder}
                className="medylan-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="mb-1 block text-xs font-bold text-[var(--text-secondary)]"
            >
              {ta.email}
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={ta.emailPlaceholder}
              className="medylan-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1 block text-xs font-bold text-[var(--text-secondary)]"
            >
              {ta.password}
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="medylan-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label
                htmlFor="confirmPassword"
                className="mb-1 block text-xs font-bold text-[var(--text-secondary)]"
              >
                {ta.confirmPassword}
              </label>
              <input
                id="confirmPassword"
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="medylan-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="medylan-btn-primary w-full py-2.5 text-sm"
          >
            {loading
              ? t.common.loading
              : mode === 'login'
              ? ta.signInBtn
              : ta.signUpBtn}
          </button>
        </form>

        <div className="border-t border-[var(--border-subtle)] pt-4 text-center text-xs text-[var(--text-muted)]">
          {mode === 'login' ? (
            <>
              {ta.noAccount}{' '}
              <Link
                href="/auth/register"
                className="font-bold text-[var(--accent-primary)] hover:underline"
              >
                {ta.goRegister}
              </Link>
            </>
          ) : (
            <>
              {ta.hasAccount}{' '}
              <Link
                href="/auth/login"
                className="font-bold text-[var(--accent-primary)] hover:underline"
              >
                {ta.goLogin}
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
