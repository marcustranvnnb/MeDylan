# MeDylan Games Registry (7 Games)

All 7 games are registered in `src/lib/gameRegistry.ts`, typed in `src/lib/supabase/types.ts`, and validated in `scripts/test-engines.mts`.

| # | Game ID | Route | Category | Engine File | UI Component | Leaderboard Rule |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `sudoku` | `/games/sudoku` | `puzzle` | `src/lib/games/sudokuEngine.ts` | `src/components/games/SudokuGame.tsx` | Win-only (`result = 'won'`) |
| 2 | `tetris` | `/games/tetris` | `arcade` | `src/lib/games/tetrisEngine.ts` | `src/components/games/TetrisGame.tsx` | Score > 0 |
| 3 | `block-blast` | `/games/block-blast` | `campaign` | `src/lib/games/blockBlastEngine.ts` | `src/components/games/BlockBlastGame.tsx` | Score > 0 |
| 4 | `brick-breaker` | `/games/brick-breaker` | `campaign` | `src/lib/games/brickBreakerEngine.ts` | `src/components/games/BrickBreakerGame.tsx` | Score > 0 |
| 5 | `2048` | `/games/2048` | `puzzle` | `src/lib/games/game2048Engine.ts` | `src/components/games/Game2048.tsx` | Score > 0 |
| 6 | `minesweeper` | `/games/minesweeper` | `puzzle` | `src/lib/games/minesweeperEngine.ts` | `src/components/games/MinesweeperGame.tsx` | Win-only (`result = 'won'`) |
| 7 | `memory-match` | `/games/memory-match` | `arcade` | `src/lib/games/memoryMatchEngine.ts` | `src/components/games/MemoryMatchGame.tsx` | Win-only (`result = 'won'`) |

## Per-Game Capabilities Matrix

- **All 7 games** support:
  - 4 Difficulties (`easy`, `medium`, `hard`, `expert`)
  - Smart AI / Logic Hint (2 free hints per match, then Coin fee via `payForHint`)
  - Mid-game Save & Resume snapshot (`saveGameState`)
  - Guest `localStorage` (`medylan:v1:guest`) + Supabase Cloud Sync (`record_game_completion` RPC)
  - Bilingual VI / EN copy & synthesized Web Audio SFX (`src/lib/audio.ts`)

### Detailed Notes on the 3 New Games (v0.2.0)
1. **2048 Fusion (`2048`)**:
   - Targets by difficulty: `1024` (Easy, 5 undos), `2048` (Medium, 3 undos), `2048` (Hard, 2 undos), `4096` (Expert, 1 undo).
   - Evaluates 4 directions for AI hint using empty cells, corner max-tile bonus, monotonicity, smoothness, and merge gain.
   - Reaching target opens choice: **Finish & Claim** or **Continue Endless**.
2. **Tactical Minesweeper (`minesweeper`)**:
   - Grids: `9×9 / 10` (Easy), `12×12 / 24` (Medium), `16×16 / 45` (Hard), `16×16 / 62` (Expert).
   - First click guarantees a 3×3 safe zone before mines are placed; BFS flood-fill on `0` cells; click revealed number to Chord reveal; deterministic frontier deduction hints (safe cell vs. mine flag).
3. **Memory Matrix 3D (`memory-match`)**:
   - Grids: `4×3 / 6 pairs` (Easy), `4×4 / 8 pairs` (Medium), `5×4 / 10 pairs` (Hard), `6×4 / 12 pairs` (Expert).
   - Initial peek countdown (`3–4s`), CSS 3D card flips, consecutive match combo multiplier, accuracy %, and pair-matching hints.
