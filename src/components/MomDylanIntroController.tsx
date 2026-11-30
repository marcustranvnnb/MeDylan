'use client';

import { useCallback, useEffect, useState } from 'react';
import { useApp } from '@/components/AppProviders';
import { MomDylanIntro } from '@/design/intro/MomDylanIntro';
import { getTranslations } from '@/lib/i18n';
import { playSound } from '@/lib/audio';

const INTRO_STORAGE_KEY = 'medylan_mom_intro_seen';

export function MomDylanIntroController() {
  const { locale } = useApp();
  const t = getTranslations(locale);
  const [open, setOpen] = useState(false);
  const [isReplay, setIsReplay] = useState(false);

  useEffect(() => {
    let introTimer: number | undefined;
    try {
      const seen = window.localStorage.getItem(INTRO_STORAGE_KEY);
      if (!seen) {
        introTimer = window.setTimeout(() => {
          setIsReplay(false);
          setOpen(true);
        }, 120);
      }
    } catch {
      // Ignore storage access errors in private browsing modes.
    }

    const handleOpen = () => {
      setIsReplay(true);
      setOpen(true);
      playSound('upgrade');
    };

    window.addEventListener('medylan:open-intro', handleOpen);
    return () => {
      if (introTimer !== undefined) {
        window.clearTimeout(introTimer);
      }
      window.removeEventListener('medylan:open-intro', handleOpen);
    };
  }, []);

  const handleClose = useCallback(() => {
    playSound('click');
    try {
      window.localStorage.setItem(INTRO_STORAGE_KEY, '1');
    } catch {
      // Ignore storage access errors.
    }
    setOpen(false);
  }, []);

  return (
    <MomDylanIntro
      open={open}
      copy={t.intro}
      autoCloseMs={isReplay ? undefined : 7500}
      onClose={handleClose}
    />
  );
}
