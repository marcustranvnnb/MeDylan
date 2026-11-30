'use client';

import { useCallback, useEffect, useState } from 'react';
import { useApp } from '@/components/AppProviders';
import { CookieConsentBanner } from '@/design/primitives/CookieConsentBanner';
import { getTranslations } from '@/lib/i18n';
import { playSound } from '@/lib/audio';
import type { CookieConsentChoice } from '@/lib/security/cookies';

const CONSENT_STORAGE_KEY = 'medylan_cookie_consent';

export function CookieConsent() {
  const { locale } = useApp();
  const t = getTranslations(locale);
  const [visible, setVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    try {
      const cached = window.localStorage.getItem(CONSENT_STORAGE_KEY);
      if (cached === 'all' || cached === 'essential') {
        return;
      }
    } catch {
      // Fall through to server check.
    }

    fetch('/api/consent', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { choice?: CookieConsentChoice | null } | null) => {
        if (!active) return;
        if (data?.choice === 'all' || data?.choice === 'essential') {
          try {
            window.localStorage.setItem(CONSENT_STORAGE_KEY, data.choice);
          } catch {
            // Ignore storage access errors.
          }
          setVisible(false);
        } else {
          setVisible(true);
        }
      })
      .catch(() => {
        if (active) setVisible(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const submitChoice = useCallback(async (choice: CookieConsentChoice) => {
    setSaving(true);
    playSound('click');
    try {
      await fetch('/api/consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ choice }),
      });
    } catch {
      // Keep local choice even if network fails transiently.
    } finally {
      try {
        window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
      } catch {
        // Ignore storage access errors.
      }
      setSaving(false);
      setVisible(false);
    }
  }, []);

  return (
    <CookieConsentBanner
      visible={visible}
      saving={saving}
      copy={t.cookies}
      onAcceptAll={() => void submitChoice('all')}
      onEssentialOnly={() => void submitChoice('essential')}
    />
  );
}
