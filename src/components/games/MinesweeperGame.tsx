'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bomb,
  Flag,
  Lightbulb,
  Pickaxe,
  RotateCcw,
  Save,
  Trophy,
} from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import type { Difficulty, GameCompletionResponse } from '@/lib/supabase/types';
import {
  DIFFICULTIES,
  formatDuration,
  formatStr,
  getDifficultyLabel,
  getTranslations,
} from '@/lib/i18n';
import { playSound } from '@/lib/audio';
import {
  calculateMinesweeperRewards,
  chordReveal,
  createMinesweeperState,
  getMinesweeperHint,
  revealCell,
  toggleFlag,
  type MinesweeperHint,
  type MinesweeperState,
} from '@/lib/games/minesweeperEngine';
import { GameHeader } from '@/design/game-ui/GameHeader';
import { DifficultyBar } from '@/design/game-ui/DifficultyBar';
import { ResumeBanner } from '@/design/game-ui/ResumeBanner';
import { HintBanner } from '@/design/game-ui/HintBanner';
import { CompletionCard } from '@/design/game-ui/CompletionCard';
import { StatTile } from '@/design/primitives/StatTile';

const FREE_HINTS = 2;
const HINT_COST = 12;

interface MinesweeperSnapshot {
  state: MinesweeperState;
  elapsed: number;
  hintsUsed: number;
}

const NUMBER_COLOR: Record<number, string> = {
  1: 'text-sky-400',
  2: 'text-emerald-400',
  3: 'text-rose-400',
  4: 'text-indigo-400',
  5: 'text-amber-400',
  6: 'text-teal-400',
  7: 'text-fuchsia-400',
  8: 'text-slate-300',
};

export function MinesweeperGame() {
  const {
    locale,
    coins,
    progressMap,
    saveGameState,
    completeGame,
    payForHint,
  } = useApp();
  const t = getTranslations(locale);
  const tm = t.games.minesweeper;

  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [gameState, setGameState] = useState<MinesweeperState>(() =>
    createMinesweeperState('easy')
  );
  const [flagMode, setFlagMode] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hint, setHint] = useState<MinesweeperHint | null>(null);
  const [dismissedResume, setDismissedResume] = useState(false);
  const [saveToast, setSaveToast] = useState(false);
  const [completionInfo, setCompletionInfo] = useState<{
    score: number;
    coinsEarned: number;
    xpEarned: number;
    res: GameCompletionResponse;
  } | null>(null);

  const submittedRef = useRef(false);

  const resumeCandidate = useMemo(() => {
    if (dismissedResume) return null;
    const saved = progressMap.minesweeper?.saved_state as
      | MinesweeperSnapshot
      | null
      | undefined;
    if (saved && saved.state && Array.isArray(saved.state.grid)) {
      return saved;
    }
    return null;
  }, [dismissedResume, progressMap.minesweeper?.saved_state]);

  const startNewGame = useCallback((diff: Difficulty, dismiss = true) => {
    setDifficulty(diff);
    setGameState(createMinesweeperState(diff));
    setFlagMode(false);
    setElapsed(0);
    setHintsUsed(0);
    setHint(null);
    setCompletionInfo(null);
    if (dismiss) setDismissedResume(true);
    submittedRef.current = false;
  }, []);

  useEffect(() => {
    if (gameState.status !== 'playing' || !gameState.minesPlaced) return;
    const id = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(id);
  }, [gameState.minesPlaced, gameState.status]);

  const finishGame = useCallback(
    async (finalState: MinesweeperState, finalHints: number) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      const won = finalState.status === 'won';
      playSound(won ? 'win' : 'lose');
      const rewards = calculateMinesweeperRewards(
        finalState.difficulty,
        elapsed,
        finalHints,
        won
      );
      const res = await completeGame({
        gameId: 'minesweeper',
        mode: 'classic',
        difficulty: finalState.difficulty,
        levelNumber: 1,
        score: rewards.score,
        durationSeconds: elapsed,
        result: won ? 'won' : 'lost',
        hintsUsed: finalHints,
        coinsEarned: rewards.coins,
        xpEarned: rewards.xp,
        metadata: {
          minesTotal: finalState.minesTotal,
          revealedCount: finalState.revealedCount,
        },
      });
      setCompletionInfo({
        score: rewards.score,
        coinsEarned: rewards.coins,
        xpEarned: rewards.xp,
        res,
      });
    },
    [completeGame, elapsed]
  );

  const commitState = useCallback(
    (next: MinesweeperState, currentHints = hintsUsed) => {
      setGameState(next);
      setHint(null);
      if (next.status !== 'playing') {
        void finishGame(next, currentHints);
      }
    },
    [finishGame, hintsUsed]
  );

  const handleCellClick = useCallback(
    (r: number, c: number) => {
      if (gameState.status !== 'playing') return;
      const cell = gameState.grid[r][c];

      if (cell.revealed) {
        const res = chordReveal(gameState, r, c);
        if (res.changed) {
          playSound(res.state.status === 'lost' ? 'error' : 'clear');
          commitState(res.state);
        }
        return;
      }

      if (flagMode) {
        const res = toggleFlag(gameState, r, c);
        if (res.changed) {
          playSound('click');
          commitState(res.state);
        }
        return;
      }

      const res = revealCell(gameState, r, c);
      if (res.changed) {
        playSound(res.state.status === 'lost' ? 'error' : 'clear');
        commitState(res.state);
      }
    },
    [commitState, flagMode, gameState]
  );

  const handleCellRightClick = useCallback(
    (e: React.MouseEvent, r: number, c: number) => {
      e.preventDefault();
      if (gameState.status !== 'playing') return;
      const res = toggleFlag(gameState, r, c);
      if (res.changed) {
        playSound('click');
        commitState(res.state);
      }
    },
    [commitState, gameState]
  );

  const handleRequestHint = useCallback(async () => {
    if (gameState.status !== 'playing') return;
    if (hintsUsed >= FREE_HINTS) {
      if (coins < HINT_COST) {
        playSound('error');
        return;
      }
      try {
        await payForHint(HINT_COST);
      } catch {
        return;
      }
    }
    const nextHint = getMinesweeperHint(gameState);
    if (nextHint) {
      playSound('hint');
      setHint(nextHint);
      setHintsUsed((h) => h + 1);
    }
  }, [coins, gameState, hintsUsed, payForHint]);

  const applyHint = useCallback(() => {
    if (!hint || gameState.status !== 'playing') return;
    const res =
      hint.action === 'flag'
        ? toggleFlag(gameState, hint.row, hint.col)
        : revealCell(gameState, hint.row, hint.col);
    if (res.changed) {
      playSound(res.state.status === 'lost' ? 'error' : 'clear');
      commitState(res.state);
    }
  }, [commitState, gameState, hint]);

  const handleSaveSnapshot = async () => {
    if (gameState.status !== 'playing') return;
    const snap: MinesweeperSnapshot = {
      state: gameState,
      elapsed,
      hintsUsed,
    };
    await saveGameState(
      'minesweeper',
      difficulty,
      1,
      snap as unknown as Record<string, unknown>
    );
    playSound('click');
    setSaveToast(true);
    window.setTimeout(() => setSaveToast(false), 2000);
  };

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (gameState.status !== 'playing') return;
      if (e.key.toLowerCase() === 'h') {
        void handleRequestHint();
      } else if (e.key.toLowerCase() === 'f') {
        setFlagMode((v) => !v);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState.status, handleRequestHint]);

  const minesRemaining = gameState.minesTotal - gameState.flagsUsed;
  const safeRemaining = Math.max(0, gameState.safeTotal - gameState.revealedCount);
  const freeHintsLeft = Math.max(0, FREE_HINTS - hintsUsed);

  const hintMessage = hint
    ? formatStr(
        hint.strategy === 'mine'
          ? tm.hintMine
          : hint.strategy === 'safe'
          ? tm.hintSafe
          : tm.hintGuess,
        { r: hint.row + 1, c: hint.col + 1 }
      )
    : null;

  return (
    <div className="space-y-6">
      <GameHeader
        title={tm.name}
        description={tm.shortDesc}
        backLabel={t.common.backToGallery}
      />

      <DifficultyBar
        current={difficulty}
        options={DIFFICULTIES.map((d) => ({
          id: d,
          label: getDifficultyLabel(d, locale),
        }))}
        onSelect={(d) => {
          playSound('click');
          startNewGame(d);
        }}
        rightSlot={
          <button
            type="button"
            onClick={handleSaveSnapshot}
            disabled={gameState.status !== 'playing'}
            className="medylan-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saveToast ? '✓ Saved' : t.common.saveAndExit}</span>
          </button>
        }
      />

      {resumeCandidate && (
        <ResumeBanner
          title={t.common.savedGamesTitle}
          details={`${getDifficultyLabel(resumeCandidate.state.difficulty, locale)} • ${formatDuration(resumeCandidate.elapsed ?? 0)}`}
          resumeLabel={t.common.resume}
          discardLabel={t.common.discardSave}
          onResume={() => {
            playSound('click');
            setDifficulty(resumeCandidate.state.difficulty);
            setGameState(resumeCandidate.state);
            setElapsed(resumeCandidate.elapsed ?? 0);
            setHintsUsed(resumeCandidate.hintsUsed ?? 0);
            setDismissedResume(true);
            submittedRef.current = false;
          }}
          onDiscard={() => {
            setDismissedResume(true);
            void saveGameState('minesweeper', difficulty, 1, null);
          }}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,620px)_1fr]">
        <div className="medylan-card p-3 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-bold text-[var(--danger)]">
                {tm.minesLeft}: {minesRemaining}
              </span>
              <span className="rounded-lg bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-bold text-[var(--accent-primary)]">
                {t.common.time}: {formatDuration(elapsed)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                playSound('click');
                setFlagMode((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
                flagMode ? 'medylan-btn-primary' : 'medylan-btn-secondary'
              }`}
            >
              {flagMode ? (
                <>
                  <Flag className="h-3.5 w-3.5" />
                  <span>{tm.flagMode}</span>
                </>
              ) : (
                <>
                  <Pickaxe className="h-3.5 w-3.5" />
                  <span>{tm.revealMode}</span>
                </>
              )}
            </button>
          </div>

          <div
            className="mx-auto grid aspect-square w-full max-w-[540px] gap-1 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 select-none"
            style={{
              gridTemplateColumns: `repeat(${gameState.cols}, minmax(0, 1fr))`,
            }}
          >
            {gameState.grid.flatMap((row, r) =>
              row.map((cell, c) => {
                const isHinted = hint?.row === r && hint?.col === c;
                const cellFont =
                  gameState.cols >= 16 ? 'text-[11px] sm:text-xs' : 'text-xs sm:text-sm';

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => handleCellClick(r, c)}
                    onContextMenu={(e) => handleCellRightClick(e, r, c)}
                    className={`flex aspect-square items-center justify-center rounded-md border font-mono font-extrabold transition ${cellFont} ${
                      cell.exploded
                        ? 'border-[var(--danger)] bg-[var(--danger)] text-white'
                        : cell.revealed
                        ? cell.isMine
                          ? 'border-[var(--danger)]/40 bg-[var(--danger)]/20 text-[var(--danger)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-card-elevated)] hover:border-[var(--border-strong)]'
                    } ${
                      isHinted
                        ? 'ring-2 ring-[var(--warning)] animate-pulse'
                        : ''
                    }`}
                  >
                    {cell.revealed ? (
                      cell.isMine ? (
                        <Bomb className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      ) : cell.adjacentMines > 0 ? (
                        <span className={NUMBER_COLOR[cell.adjacentMines] ?? ''}>
                          {cell.adjacentMines}
                        </span>
                      ) : null
                    ) : cell.flagged ? (
                      <Flag className="h-3.5 w-3.5 fill-[var(--danger)] text-[var(--danger)] sm:h-4 sm:w-4" />
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <StatTile
              label={tm.safeCellsLeft}
              value={safeRemaining}
              tone="accent"
            />
            <StatTile
              label={t.common.bestScore}
              value={(progressMap.minesweeper?.best_score ?? 0).toLocaleString()}
              icon={<Trophy className="h-3.5 w-3.5 text-[var(--warning)]" />}
              tone="warning"
            />
          </div>

          <div className="medylan-card p-5 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void handleRequestHint()}
                disabled={gameState.status !== 'playing'}
                className="medylan-btn-secondary flex items-center justify-center gap-1.5 border-[var(--warning)]/50 py-2.5 text-xs text-[var(--warning)]"
              >
                <Lightbulb className="h-4 w-4" />
                <span>
                  {t.common.hint} (
                  {freeHintsLeft > 0
                    ? `${freeHintsLeft} ${t.common.free}`
                    : formatStr(t.common.costCoins, { n: HINT_COST })}
                  )
                </span>
              </button>

              <button
                type="button"
                onClick={() => startNewGame(difficulty)}
                className="medylan-btn-secondary flex items-center justify-center gap-1.5 py-2.5 text-xs"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{t.common.newGame}</span>
              </button>
            </div>

            {hintMessage && (
              <HintBanner
                message={hintMessage}
                applyLabel={t.common.applyHint}
                onApply={applyHint}
              />
            )}

            <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
              {tm.controls}
            </p>
          </div>

          {completionInfo && (
            <CompletionCard
              isVictory={gameState.status === 'won'}
              title={
                gameState.status === 'won' ? t.common.victory : t.common.gameOver
              }
              subtitle={`${getDifficultyLabel(difficulty, locale)} • ${formatDuration(elapsed)}`}
              scoreLabel={t.common.score}
              score={completionInfo.score}
              coinsLabel={t.nav.coins}
              coinsEarned={completionInfo.coinsEarned}
              xpEarned={completionInfo.xpEarned}
              newRecordLabel={t.common.newRecord}
              isNewRecord={completionInfo.res.is_new_record}
              restartLabel={t.common.restart}
              onRestart={() => startNewGame(difficulty)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
