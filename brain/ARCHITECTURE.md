# MeDylan Architecture & Performance Separation

MeDylan uses a strict **4-layer architecture** so visual design, game logic, persistence, and routing evolve independently without coupling or bundle bloat.

## 1. The 4 Layers

```
src/app/ (Routes, Metadata, Dynamic Imports, SEO)
   └── src/components/ (Stateful Views & Game Shells)
          ├── src/design/ (Pure Design System: Tokens, Artworks, Backdrop, Primitives)
          └── src/lib/
                 ├── games/ (Pure TypeScript Game Engines — 0 DOM/React)
                 ├── storage/ + supabase/ (Guest localStorage + Cloud RPCs)
                 ├── gameRegistry.ts (Single Source of Truth for 7 games)
                 └── i18n.ts, audio.ts (Bilingual VI/EN & Web Audio synth)
```

### Dependency Rules
- `src/design/**` → may import `react`, `next/link`, `lucide-react` ONLY. **Never** import `@/lib/games/*`, `@/lib/supabase/*`, or `@/components/AppProviders`.
- `src/lib/games/**` → may import TypeScript types (`@/lib/supabase/types`) ONLY. **Never** import React or `window`/`document`.
- `src/components/games/**` → bridges `src/lib/games/*` + `src/design/game-ui/*` + `useApp()` from `AppProviders`.
- `src/app/games/*/page.tsx` → Server Components that export Next.js `metadata` and lazily load the client game component via `next/dynamic` with `<GameSkeleton />`.

## 2. Performance Optimizations

1. **Route-Level Code Splitting (`next/dynamic`)**:
   - Every `/games/*` page dynamically imports its game component so visiting the gallery or Sudoku never downloads Brick Breaker canvas physics or 2048/Minesweeper logic.
2. **GPU-Friendly Backdrop (`src/design/backdrop/ThemeBackdrop.tsx`)**:
   - Uses pure CSS `radial-gradient(...)` + `contain: strict` wrapped in `React.memo`, eliminating expensive full-viewport `blur-3xl` compositing layers.
3. **No Giant Barrel Files**:
   - `src/design/` primitives are imported directly by file path (e.g., `@/design/game-ui/GameHeader`), ensuring minimal per-route JS chunks.
4. **Virtualized Long Lists (`.md-list-virtual`)**:
   - Leaderboard and History table rows use `content-visibility: auto; contain-intrinsic-size: 56px;` so large match histories stay fast to scroll.
5. **Next.js 16 Configuration (`next.config.ts`)**:
   - `cacheComponents: true` + `partialPrefetching: true` for instant static shells + `<Activity>` state preservation.
   - `reactStrictMode: true`, `poweredByHeader: false`, and strict security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).
6. **Zero-Network Font Loading**:
   - Uses preconnect + Google Fonts stylesheet `<link>` in `src/app/layout.tsx` instead of `next/font/google` so offline/CI builds never fail on font fetches.
