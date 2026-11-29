import { memo } from 'react';
import type { ThemeId } from '@/design/tokens/themes';

const BACKDROP_STYLES: Record<ThemeId, { background: string; pattern?: string; patternSize?: string; patternOpacity?: number; mask?: string }> = {
  'midnight-arcade': {
    background:
      'radial-gradient(640px circle at 24% 8%, rgba(34, 211, 238, 0.14), transparent 65%), radial-gradient(720px circle at 82% 88%, rgba(168, 85, 247, 0.14), transparent 65%)',
    pattern: 'radial-gradient(rgba(148,163,184,0.3) 1px, transparent 1px)',
    patternSize: '28px 28px',
    patternOpacity: 0.2,
  },
  'cozy-paper': {
    background:
      'radial-gradient(560px circle at 76% 10%, rgba(254, 215, 170, 0.38), transparent 65%), radial-gradient(560px circle at 22% 86%, rgba(153, 246, 228, 0.28), transparent 65%)',
    pattern: 'radial-gradient(rgba(30,41,59,0.12) 1px, transparent 1px)',
    patternSize: '22px 22px',
    patternOpacity: 0.4,
  },
  'synthwave-sunset': {
    background:
      'radial-gradient(760px 420px at 50% 6%, rgba(244, 63, 94, 0.22), rgba(251, 146, 60, 0.12) 45%, transparent 72%)',
    pattern:
      'linear-gradient(to right, rgba(244,63,94,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(251,146,60,0.28) 1px, transparent 1px)',
    patternSize: '44px 44px',
    patternOpacity: 0.22,
    mask: 'linear-gradient(to top, black 10%, transparent 75%)',
  },
  'forest-zen': {
    background:
      'radial-gradient(680px circle at 35% 10%, rgba(52, 211, 153, 0.14), transparent 65%), radial-gradient(540px circle at 78% 88%, rgba(234, 179, 8, 0.1), transparent 65%)',
  },
  'deep-ocean': {
    background:
      'radial-gradient(700px circle at 68% 8%, rgba(56, 189, 248, 0.15), transparent 65%), radial-gradient(620px circle at 24% 85%, rgba(45, 212, 191, 0.12), transparent 65%)',
  },
};

export const ThemeBackdropVisual = memo(function ThemeBackdropVisual({
  theme,
}: {
  theme: ThemeId;
}) {
  const cfg = BACKDROP_STYLES[theme] ?? BACKDROP_STYLES['midnight-arcade'];

  return (
    <div
      aria-hidden="true"
      style={{ contain: 'strict', background: cfg.background }}
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {cfg.pattern && (
        <div
          className="absolute inset-0"
          style={{
            opacity: cfg.patternOpacity ?? 0.25,
            backgroundImage: cfg.pattern,
            backgroundSize: cfg.patternSize ?? '28px 28px',
            maskImage: cfg.mask,
            WebkitMaskImage: cfg.mask,
          }}
        />
      )}
    </div>
  );
});
