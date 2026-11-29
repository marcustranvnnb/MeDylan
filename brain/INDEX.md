# MeDylan Living Brain — Index

> **Read this folder first.** Any AI agent or developer can understand the entire MeDylan codebase, locate exact files, enforce design/code separation, and track changes without re-reading the full source tree.

## Quick Knowledge Map

| Document | Purpose |
| --- | --- |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | 4-layer architecture (`design`, `engine`, `data`, `ui/routes`) & Next.js 16 performance patterns |
| [GAMES_REGISTRY.md](./GAMES_REGISTRY.md) | All 7 games (routes, engines, difficulties, hints, scoring, campaign/upgrades) |
| [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) | 5 themes, CSS tokens, GPU backdrop, artworks, and reusable UI primitives |
| [DATABASE_AND_DEPLOY.md](./DATABASE_AND_DEPLOY.md) | Supabase schema, RLS, RPCs, migrations `0001`–`0003`, and Vercel deployment checklist |
| [TRACKER.md](./TRACKER.md) | Auto-generated SHA-256 hash manifest & chronological change log (`MANIFEST.json`) |
| [CHANGELOG.md](./CHANGELOG.md) | High-level release milestones |

## Task-to-File Routing Table

| Task | Open These Files |
| --- | --- |
| Change colors, 5 themes, CSS cards, buttons | `src/design/tokens/themes.css`, `src/design/tokens/components.css`, `src/design/tokens/themes.ts` |
| Edit shared game header, difficulty bar, modal, completion card | `src/design/game-ui/*`, `src/design/primitives/*` |
| Update SVG artwork or brand logo | `src/design/artwork/GameArtwork.tsx`, `src/design/artwork/BrandMark.tsx` |
| Add/modify a game's metadata, route, or leaderboard rule | `src/lib/gameRegistry.ts`, `src/lib/supabase/types.ts`, `src/lib/i18n.ts` |
| Change game rules, AI hints, or reward formulas | `src/lib/games/<game>Engine.ts` |
| Change a game's UI or controls | `src/components/games/<Game>.tsx` + `src/app/games/<slug>/page.tsx` |
| Modify guest `localStorage` or Supabase RPC calls | `src/lib/storage/gameStorage.ts`, `src/components/AppProviders.tsx` |
| Modify DB schema or leaderboard SQL | `supabase/migrations/*` |

## Essential Commands

```bash
npm run dev          # Local Next.js dev server (webpack)
npm run typecheck    # TypeScript strict check (tsc --noEmit)
npm run lint         # ESLint check
npm run test:engines # Unit tests for all 7 pure game engines
npm run brain:sync   # Recompute SHA-256 hashes & update brain/MANIFEST.json + brain/TRACKER.md
npm run verify       # Full check: brain:sync + typecheck + lint + test:engines + build
```

## Non-Negotiable Guardrails

1. **`src/design/` must stay pure UI**: zero imports from `src/lib/games/*` or `src/lib/supabase/*`.
2. **`src/lib/games/*` must stay pure TypeScript**: zero React, DOM, or Supabase imports so engines run headlessly in `npm run test:engines`.
3. **Register new games in `src/lib/gameRegistry.ts`** (single source of truth for Home, Leaderboard, History, Storage, and Sitemap).
4. **Always run `npm run brain:sync`** after adding, removing, or editing files so `brain/TRACKER.md` stays accurate.
