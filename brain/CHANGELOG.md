# MeDylan Changelog

## v0.2.1 — Secure Cookies & "Mẹ của Dylan" Intro
- **Secure Cookie Hardening**:
  - Added `src/lib/security/cookies.ts` (`COOKIE_NAMES`, `hardenCookieOptions`, `getSecureServerCookieOptions`) enforcing `HttpOnly`, `SameSite=Lax`, and production `Secure` attributes.
  - Hardened `@supabase/ssr` cookie handlers in `src/lib/supabase/proxy.ts` and `src/lib/supabase/server.ts`, plus issued `medylan_sec_sid` HttpOnly session guard cookies on requests via `proxy.ts`.
  - Added `GET` and `POST` `/api/consent` (`src/app/api/consent/route.ts`) setting `medylan_consent` (`HttpOnly`, `SameSite=Lax`, `Secure` in production, 180-day TTL).
  - Added `Strict-Transport-Security` (`max-age=63072000; includeSubDomains; preload`) to `next.config.ts` and bilingual `<CookieConsentBanner />` (`src/design/primitives/CookieConsentBanner.tsx`) wired via `src/components/CookieConsent.tsx`.
- **"Mẹ của Dylan" Animated Intro**:
  - Added `.md-float-up`, `.md-fade-slide-up`, and `.md-shimmer-text` keyframes in `src/design/tokens/themes.css` (respecting `prefers-reduced-motion`).
  - Added pure UI `<MomDylanIntro />` (`src/design/intro/MomDylanIntro.tsx`) and `<MomDylanIntroController />` (`src/components/MomDylanIntroController.tsx`) with first-visit auto-open, `localStorage` persistence, and hero replay button in `src/components/GalleryHome.tsx`.

## v0.2.0 — Living Brain, Design Separation, 3 New Games & Vercel Readiness
- **Living Brain (`brain/`)**: Added structured architecture docs, game registry specs, database/deploy guide, and automated `scripts/sync-brain.mts` (`npm run brain:sync`) tracking SHA-256 hashes, line counts, exports, and diffs in `brain/MANIFEST.json` and `brain/TRACKER.md`.
- **Design System Isolation (`src/design/`)**: Separated CSS tokens (`themes.css`, `components.css`), theme definitions (`themes.ts`), GPU-optimized `ThemeBackdropVisual`, `BrandMark`, 7 `GameArtwork` SVGs, and reusable UI primitives (`Modal`, `StatTile`, `GameHeader`, `DifficultyBar`, `ResumeBanner`, `HintBanner`, `CompletionCard`, `GameSkeleton`).
- **3 New Playable Games**:
  - **2048 Fusion** (`/games/2048`) with 4 target difficulties, undo stack, swipe/keyboard controls, and AI heuristic direction hints.
  - **Tactical Minesweeper** (`/games/minesweeper`) with safe 3×3 first-click placement, BFS flood fill, chord reveals, flag mode, and frontier deduction hints.
  - **Memory Matrix 3D** (`/games/memory-match`) with 3D flip cards, initial peek countdown, combo multipliers, accuracy tracking, and pair hints.
- **Performance & Vercel Readiness**:
  - Added `next/dynamic` code splitting with `<GameSkeleton />` on all 7 `/games/*` routes.
  - Replaced expensive `blur-3xl` backdrop layers with `radial-gradient` + `contain: strict` and added `content-visibility: auto` on table rows.
  - Added `vercel.json` (`sin1`), security headers in `next.config.ts`, `robots.ts`, `sitemap.ts`, `manifest.ts`, `loading.tsx`, `not-found.tsx`, and `error.tsx`.
  - Applied Supabase migration `0003_add_three_new_games.sql` to `xaabwaieqdvebjiudhxf`.

## v0.1.0 — Initial 4-Game Gallery
- Launched Sudoku Logic, Tetris SRS, Block Puzzle Campaign (15 levels + upgrades), and Brick Breaker Campaign (15 levels + upgrades) with 5 themes, VI/EN i18n, Guest localStorage + Supabase Auth/DB sync.
