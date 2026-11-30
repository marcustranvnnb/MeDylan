import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AppProviders } from '@/components/AppProviders';
import { ThemeBackdrop } from '@/components/ThemeBackdrop';
import { Navbar } from '@/components/Navbar';
import { MomDylanIntroController } from '@/components/MomDylanIntroController';
import { CookieConsent } from '@/components/CookieConsent';

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'MeDylan — Puzzle & Arcade Game Gallery',
    template: '%s | MeDylan',
  },
  description:
    'MeDylan game gallery featuring Sudoku, Tetris, Block Puzzle Campaign, Brick Breaker Campaign, 2048 Fusion, Tactical Minesweeper & 3D Memory Matrix with smart hints, leaderboards, and Supabase sync.',
  openGraph: {
    type: 'website',
    title: 'MeDylan — Puzzle & Arcade Game Gallery',
    description:
      '7 puzzle & arcade games with 5 themes, AI hints, upgrades, and cloud leaderboards.',
    siteName: 'MeDylan',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MeDylan — Puzzle & Arcade Game Gallery',
    description:
      '7 puzzle & arcade games with 5 themes, AI hints, upgrades, and cloud leaderboards.',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#070b18' },
    { media: '(prefers-color-scheme: light)', color: '#faf6ef' },
  ],
  width: 'device-width',
  initialScale: 1,
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('medylan:theme');
    var valid = ['midnight-arcade','cozy-paper','synthwave-sunset','forest-zen','deep-ocean'];
    if (saved && valid.indexOf(saved) !== -1) {
      document.documentElement.dataset.theme = saved;
    }
    var loc = localStorage.getItem('medylan:locale');
    if (loc === 'en' || loc === 'vi') {
      document.documentElement.lang = loc;
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      data-theme="midnight-arcade"
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap"
        />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <AppProviders>
          <ThemeBackdrop />
          <Navbar />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
            {children}
          </main>
          <footer className="border-t border-[var(--border-subtle)] py-5 text-center text-xs text-[var(--text-muted)]">
            MeDylan Arcade &amp; Puzzle Gallery • Sudoku • Tetris • Block Puzzle • Brick Breaker • 2048 • Minesweeper • Memory Matrix
          </footer>
          <MomDylanIntroController />
          <CookieConsent />
        </AppProviders>
      </body>
    </html>
  );
}
