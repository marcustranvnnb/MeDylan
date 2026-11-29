'use client';

import { useApp } from '@/components/AppProviders';
import { ThemeBackdropVisual } from '@/design/backdrop/ThemeBackdrop';

export function ThemeBackdrop() {
  const { theme } = useApp();
  return <ThemeBackdropVisual theme={theme} />;
}
