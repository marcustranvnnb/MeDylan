# MeDylan Design System (`src/design/`)

`src/design/` owns all visual tokens, CSS utilities, theme palettes, SVG artworks, and reusable UI primitives. It has **zero** dependencies on game engines or Supabase.

## 1. Visual Tokens & Styles

- `src/design/tokens/themes.css`:
  - Defines 5 complete theme palettes via `[data-theme="..."]`:
    1. `midnight-arcade` (dark, cyan + violet)
    2. `cozy-paper` (light, burnt orange + teal)
    3. `synthwave-sunset` (dark, rose + coral)
    4. `forest-zen` (dark, emerald + gold)
    5. `deep-ocean` (dark, sky + seafoam)
  - Shared tokens: `--bg-base`, `--bg-surface`, `--bg-card`, `--bg-card-elevated`, `--border-subtle`, `--border-strong`, `--text-primary`, `--text-secondary`, `--text-muted`, `--accent-primary`, `--accent-secondary`, `--accent-contrast`, `--success`, `--warning`, `--danger`, `--canvas-bg`, `--grid-line`, `--radius-card`, `--radius-control`, `--shadow-card`, `--shadow-glow`, `--surface-glass`.
  - Animations & perf utilities: `.md-pop`, `.md-card-3d`, `.md-card-inner`, `.md-card-face`, `.md-card-back`, `.md-list-virtual`.
- `src/design/tokens/components.css`:
  - `.medylan-card`, `.medylan-card-elevated`, `.medylan-glass`, `.medylan-badge`, `.medylan-btn-primary`, `.medylan-btn-secondary`, `.medylan-input`, plus `prefers-reduced-motion` safeguards.
- `src/design/tokens/themes.ts`:
  - Exports `ThemeId`, `ThemeConfig`, `THEMES`, `DEFAULT_THEME`, `isValidTheme`, `getThemeConfig` (including canvas palettes for Tetris & Brick Breaker). Re-exported by `src/lib/themes.ts`.

## 2. Artwork & Backdrop

- `src/design/backdrop/ThemeBackdrop.tsx`: Memoized `ThemeBackdropVisual` using GPU-composited `radial-gradient`s and `contain: strict`.
- `src/design/artwork/BrandMark.tsx`: Memoized MeDylan geometric brand mark.
- `src/design/artwork/GameArtwork.tsx`: Memoized bespoke SVG illustrations for all 7 games (`sudoku`, `tetris`, `block-blast`, `brick-breaker`, `2048`, `minesweeper`, `memory-match`).

## 3. Primitives & Game UI Shells

- `src/design/primitives/Modal.tsx`: Accessible `role="dialog"` overlay with Escape key & backdrop dismiss.
- `src/design/primitives/StatTile.tsx`: Uniform KPI/stat box with semantic tone (`accent`, `warning`, `success`, `danger`, `neutral`).
- `src/design/game-ui/GameHeader.tsx`: Standard top header (Back button, title, description, optional action buttons).
- `src/design/game-ui/DifficultyBar.tsx`: 4-difficulty pill switcher + optional right-side action slot.
- `src/design/game-ui/ResumeBanner.tsx`: Saved-game resume/discard banner.
- `src/design/game-ui/HintBanner.tsx`: Smart-hint callout with optional one-click Apply action.
- `src/design/game-ui/CompletionCard.tsx`: End-of-game rewards summary (Score, Coins, XP, New Record, optional 1–3 stars).
- `src/design/game-ui/GameSkeleton.tsx`: Route-transition loading placeholder for `next/dynamic`.
