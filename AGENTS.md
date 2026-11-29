<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## MeDylan Living Brain Protocol

1. **Start at [`brain/INDEX.md`](./brain/INDEX.md)** instead of scanning the entire source tree. It maps every layer, game engine, design primitive, and Supabase migration.
2. **Respect layer boundaries**:
   - `src/design/` has zero imports from `src/lib/games/*` or `src/lib/supabase/*`.
   - `src/lib/games/` has zero React, DOM, or Supabase imports.
   - `src/lib/gameRegistry.ts` is the single source of truth for all registered games.
3. **Track every change**: Run `npm run brain:sync` after modifying files to update `brain/MANIFEST.json` and `brain/TRACKER.md`.
4. **Verify before finishing**: Run `npm run verify` (`brain:sync`, `typecheck`, `lint`, `test:engines`, and `build`).
