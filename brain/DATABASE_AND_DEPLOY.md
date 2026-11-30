# Database & Vercel Deployment Guide

## 1. Supabase Schema (`xaabwaieqdvebjiudhxf`)

### Tables (all RLS-enabled)
- `public.profiles`: `id` (FK `auth.users`), `username`, `display_name`, `avatar_url`, `theme`, `locale`, `coins` (default 150), `total_xp`. Publicly readable (no PII email).
- `public.game_sessions`: Match log (`game_id`, `mode`, `difficulty`, `level_number`, `score`, `duration_seconds`, `result`, `hints_used`, `coins_earned`, `metadata`).
- `public.game_progress`: Per-user per-game `highest_level`, `level_stars`, `upgrades`, and mid-game `saved_state` JSONB snapshot.
- `public.leaderboard_records`: Per-user per-game per-difficulty best score & fastest time.

### Atomic RPCs
- `public.record_game_completion(...)`: Inserts session, updates `game_progress`, updates `leaderboard_records` (win-only for `sudoku`, `minesweeper`, `memory-match`; score > 0 for `tetris`, `block-blast`, `brick-breaker`, `2048`), awards Coins & XP.
- `public.spend_coins_for_upgrade(...)`: Locks profile & progress rows, validates balance/max level, increments upgrade level.
- `public.spend_coins_for_hint(...)`: Locks profile row and deducts hint cost.

### Migrations Applied
1. `0001_init_medylan_schema.sql`: Base tables, indexes, RLS, triggers, RPCs.
2. `0002_revoke_handle_new_user_exec.sql`: Hardens trigger function permissions.
3. `0003_add_three_new_games.sql`: Expands `game_id` CHECK constraints and `record_game_completion` to support `2048`, `minesweeper`, and `memory-match`.

## 2. Vercel Deployment Checklist

1. **Configuration Files**:
   - `vercel.json`: `{ "$schema": "https://openapi.vercel.sh/vercel.json", "framework": "nextjs", "regions": ["sin1"] }`
   - `next.config.ts`: `cacheComponents: true`, `partialPrefetching: true`, `reactStrictMode: true`, `poweredByHeader: false`, security headers (including HSTS `Strict-Transport-Security`), and hardened `HttpOnly`/`SameSite=Lax`/`Secure` cookies (`src/lib/security/cookies.ts`, `/api/consent`, `src/lib/supabase/proxy.ts`).
   - SEO & Fallbacks: `src/app/robots.ts`, `src/app/sitemap.ts`, `src/app/manifest.ts`, `src/app/loading.tsx`, `src/app/not-found.tsx`, `src/app/error.tsx`.
2. **Environment Variables on Vercel Project Settings** (Production & Preview):
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://xaabwaieqdvebjiudhxf.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = *(from `.env.local`)*
   - `NEXT_PUBLIC_SITE_URL` = `https://medylan-beta.vercel.app` (optional; falls back to `VERCEL_URL`)
3. **Supabase Auth Redirect URLs**:
   - Add `https://medylan-beta.vercel.app/**` and `https://medylan-*.vercel.app/**` to **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**.
4. **Deploy Command**:
   ```bash
   npx vercel --prod
   ```
   Or connect the Git repository to Vercel for automatic preview & production deployments.
