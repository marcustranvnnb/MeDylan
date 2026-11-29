import type { MetadataRoute } from 'next';
import { GAME_REGISTRY } from '@/lib/gameRegistry';

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = ['', '/leaderboard', '/history', '/profile', '/auth/login', '/auth/register'];
  const gameRoutes = GAME_REGISTRY.map((g) => g.href);

  return [...staticRoutes, ...gameRoutes].map((route) => ({
    url: `${siteUrl}${route}`,
    changeFrequency: route === '' || route === '/leaderboard' ? 'daily' : 'weekly',
    priority: route === '' ? 1 : route.startsWith('/games/') ? 0.9 : 0.7,
  }));
}
