import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'MeDylan — Puzzle & Arcade Game Gallery',
    short_name: 'MeDylan',
    description:
      '7 puzzle and arcade games with 5 visual themes, smart hints, leaderboards, and cloud sync.',
    start_url: '/',
    display: 'standalone',
    background_color: '#070b18',
    theme_color: '#22d3ee',
    icons: [
      {
        src: '/favicon.ico',
        sizes: 'any',
        type: 'image/x-icon',
      },
    ],
  };
}
