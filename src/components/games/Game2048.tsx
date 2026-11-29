'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Lightbulb,
  RotateCcw,
  Save,
  Sparkles,
  Trophy,
  Undo2,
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
  calculate2048Rewards,
  computeBest2048Move,
  continue2048Endless,
  create2048State,
  getMaxTile2048,
  slide2048,
  type Direction2048,
  type Game2048Hint,
  type Game2048State,
} from '@/lib/games/game2048Engine';
import { GameHeader } from '@/design/game-ui/GameHeader';
import { DifficultyBar } from '@/design/game-ui/DifficultyBar';
import { ResumeBanner } from '@/design/game-ui/ResumeBanner';
import { HintBanner } from '@/design/game-ui/HintBanner';
import { CompletionCard } from '@/design/game-ui/CompletionCard';
import { StatTile } from '@/design/primitives/StatTile';

const FREE_HINTS = 2;
const HINT_COST = 10;

interface Snapshot2048 {
  state: Game2048State;
  elapsed: number;
  hintsUsed: number;
}

function getTileStyle(val: number): { bg: string; text: string; size: string } {
  const styles: Record<number, { bg: string; text: string; size: string }> = {
    2: { bg: '#e2e8f0', text: '#0f172a', size: 'text-2xl sm:text-3xl' },
    4: { bg: '#fde68a', text: '#0f172a', size: 'text-2xl sm:text-3xl' },
    8: { bg: '#fdba74', text: '#0f172a', size: 'text-2xl sm:text-3xl' },
    16: { bg: '#fb923c', text: '#090e1c', size: 'text-2xl sm:text-3xl' },
    32: { bg: '#f87171', text: '#ffffff', size: 'text-2xl sm:text-3xl' },
    64: { bg: '#ef4444', text: '#ffffff', size: 'text-2xl sm:text-3xl' },
    128: { bg: '#38bdf8', text: '#06131f', size: 'text-xl sm:text-2xl' },
    256: { bg: '#22d3ee', text: '#06131f', size: 'text-xl sm:text-2xl' },
    512: { bg: '#a855f7', text: '#ffffff', size: 'text-xl sm:text-2xl' },
    1024: { bg: '#ec4899', text: '#ffffff', size: 'text-lg sm:text-xl' },
    2048: { bg: '#facc15', text: '#090e1c', size: 'text-lg sm:text-xl' },
  };
  return (
    styles[val] ?? {
      bg: '#34d399',
      text: '#052e16',
      size: 'text-base sm:text-lg',
    }
  );
}

export function Game2048() {
  const {
    locale,
    coins,
    progressMap,
    saveGameState,
    completeGame,
    payForHint,
  } = useApp();
  const t = getTranslations(locale);
  const tg = t.games['2048'];

  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [gameState, setGameState] = useState<Game2048State>(() =>
    create2048State('easy')
  );
  const [undoStack, setUndoStack] = useState<Game2048State[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hint, setHint] = useState<Game2048Hint | null>(null);
  const [dismissedResume, setDismissedResume] = useState(false);
  const [saveToast, setSaveToast] = useState(false);
  const [completionInfo, setCompletionInfo] = useState<{
    coinsEarned: number;
    xpEarned: number;
    res: GameCompletionResponse;
  } | null>(null);

  const submittedRef = useRef(false);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const resumeCandidate = useMemo(() => {
    if (dismissedResume) return null;
    const saved = progressMap['2048']?.saved_state as Snapshot2048 | null | undefined;
    if (saved && saved.state && Array.isArray(saved.state.grid)) {
      return saved;
    }
    return null;
  }, [dismissedResume, progressMap]);

  const startNewGame = useCallback((diff: Difficulty, dismiss = true) => {
    setDifficulty(diff);
    setGameState(create2048State(diff));
    setUndoStack([]);
    setElapsed(0);
    setHintsUsed(0);
    setHint(null);
    setCompletionInfo(null);
    if (dismiss) setDismissedResume(true);
    submittedRef.current = false;
  }, []);

  useEffect(() => {
    if (gameState.status !== 'playing') return;
    const id = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(id);
  }, [gameState.status]);

  const finalizeGame = useCallback(
    async (finalState: Game2048State, finalHints: number, forceWin = false) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      const maxTile = getMaxTile2048(finalState.grid);
      const wonTarget = forceWin || finalState.hasReachedTarget;
      const rewards = calculate2048Rewards(
        finalState.difficulty,
        finalState.score,
        maxTile,
        wonTarget
      );
      playSound(wonTarget ? 'win' : 'lose');

      const res = await completeGame({
        gameId: '2048',
        mode: 'classic',
        difficulty: finalState.difficulty,
        levelNumber: Math.max(1, Math.round(Math.log2(Math.max(2, maxTile)))),
        score: finalState.score,
        durationSeconds: elapsed,
        result: wonTarget ? 'won' : finalState.score > 0 ? 'completed' : 'lost',
        hintsUsed: finalHints,
        coinsEarned: rewards.coins,
        xpEarned: rewards.xp,
        metadata: { maxTile, moves: finalState.moves },
      });
      setCompletionInfo({
        coinsEarned: rewards.coins,
        xpEarned: rewards.xp,
        res,
      });
    },
    [completeGame, elapsed]
  );

  const handleMove = useCallback(
    (dir: Direction2048) => {
      if (gameState.status !== 'playing') return;
      const res = slide2048(gameState, dir);
      if (!res.moved) return;

      setUndoStack((prev) => [...prev.slice(-9), gameState]);
      setGameState(res.state);
      setHint(null);

      if (res.mergedCount >= 2) playSound('combo');
      else if (res.mergedCount === 1) playSound('clear');
      else playSound('click');

      if (res.state.status === 'won') {
        playSound('win');
      } else if (res.state.status === 'lost') {
        void finalizeGame(res.state, hintsUsed);
      }
    },
    [finalizeGame, gameState, hintsUsed]
  );

  const handleUndo = useCallback(() => {
    if (
      gameState.status !== 'playing' ||
      gameState.undosLeft <= 0 ||
      undoStack.length === 0
    ) {
      return;
    }
    playSound('click');
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setGameState({
      ...previous,
      undosLeft: gameState.undosLeft - 1,
    });
    setHint(null);
  }, [gameState.status, gameState.undosLeft, undoStack]);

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
    const best = computeBest2048Move(gameState.grid);
    if (best) {
      playSound('hint');
      setHint(best);
      setHintsUsed((h) => h + 1);
    }
  }, [coins, gameState.grid, gameState.status, hintsUsed, payForHint]);

  const handleSaveSnapshot = async () => {
    if (gameState.status !== 'playing') return;
    const snap: Snapshot2048 = {
      state: gameState,
      elapsed,
      hintsUsed,
    };
    await saveGameState(
      '2048',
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
      const k = e.key.toLowerCase();
      if (e.key === 'ArrowUp' || k === 'w') {
        e.preventDefault();
        handleMove('up');
      } else if (e.key === 'ArrowDown' || k === 's') {
        e.preventDefault();
        handleMove('down');
      } else if (e.key === 'ArrowLeft' || k === 'a') {
        e.preventDefault();
        handleMove('left');
      } else if (e.key === 'ArrowRight' || k === 'd') {
        e.preventDefault();
        handleMove('right');
      } else if (k === 'z') {
        handleUndo();
      } else if (k === 'h') {
        void handleRequestHint();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState.status, handleMove, handleRequestHint, handleUndo]);

  const maxTile = getMaxTile2048(gameState.grid);
  const freeHintsLeft = Math.max(0, FREE_HINTS - hintsUsed);

  const dirLabels: Record<Direction2048, string> = {
    up: tg.dirUp,
    down: tg.dirDown,
    left: tg.dirLeft,
    right: tg.dirRight,
  };

  return (
    <div className="space-y-6">
      <GameHeader
        title={tg.name}
        description={tg.shortDesc}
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
          details={`${getDifficultyLabel(resumeCandidate.state.difficulty, locale)} • ${t.common.score}: ${resumeCandidate.state.score}`}
          resumeLabel={t.common.resume}
          discardLabel={t.common.discardSave}
          onResume={() => {
            playSound('click');
            setDifficulty(resumeCandidate.state.difficulty);
            setGameState(resumeCandidate.state);
            setElapsed(resumeCandidate.elapsed ?? 0);
            setHintsUsed(resumeCandidate.hintsUsed ?? 0);
            setUndoStack([]);
            setDismissedResume(true);
            submittedRef.current = false;
          }}
          onDiscard={() => {
            setDismissedResume(true);
            void saveGameState('2048', difficulty, 1, null);
          }}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,480px)_1fr]">
        <div className="medylan-card relative p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between text-xs sm:text-sm">
            <span className="medylan-badge">
              {tg.targetTile}: {gameState.targetTile}
            </span>
            <span className="font-mono text-xs text-[var(--text-muted)]">
              {t.common.time}: {formatDuration(elapsed)} • {t.common.moves}:{' '}
              {gameState.moves}
            </span>
          </div>

          <div
            onPointerDown={(e) => {
              swipeStartRef.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerUp={(e) => {
              const start = swipeStartRef.current;
              swipeStartRef.current = null;
              if (!start) return;
              const dx = e.clientX - start.x;
              const dy = e.clientY - start.y;
              if (Math.hypot(dx, dy) < 28) return;
              if (Math.abs(dx) > Math.abs(dy)) {
                handleMove(dx > 0 ? 'right' : 'left');
              } else {
                handleMove(dy > 0 ? 'down' : 'up');
              }
            }}
            className="mx-auto grid aspect-square w-full max-w-[420px] grid-cols-4 gap-2.5 rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 select-none touch-none"
          >
            {gameState.grid.flatMap((row, r) =>
              row.map((val, c) => {
                const st = getTileStyle(val);
                return (
                  <div
                    key={`${r}-${c}-${val}`}
                    className={`flex aspect-square items-center justify-center rounded-xl font-mono font-extrabold shadow-inner transition-colors ${
                      val > 0 ? 'md-pop shadow-md' : 'bg-[var(--bg-card)]/70'
                    } ${st.size}`}
                    style={
                      val > 0
                        ? { backgroundColor: st.bg, color: st.text }
                        : undefined
                    }
                  >
                    {val > 0 ? val : ''}
                  </div>
                );
              })
            )}
          </div>

          {gameState.status === 'won' && !completionInfo && (
            <div className="mt-4 rounded-2xl border border-[var(--success)]/50 bg-[var(--bg-surface)] p-4 text-center space-y-3">
              <div className="flex items-center justify-center gap-2 text-[var(--success)]">
                <Sparkles className="h-5 w-5" />
                <h3 className="text-base font-extrabold">
                  {formatStr(tg.targetReachedTitle, { target: gameState.targetTile })}
                </h3>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                {tg.targetReachedDesc}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setGameState((prev) => continue2048Endless(prev));
                  }}
                  className="medylan-btn-secondary flex-1 py-2 text-xs font-bold"
                >
                  {tg.continuePlaying}
                </button>
                <button
                  type="button"
                  onClick={() => void finalizeGame(gameState, hintsUsed, true)}
                  className="medylan-btn-primary flex-1 py-2 text-xs"
                >
                  {tg.finishClaim}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <StatTile
              label={t.common.score}
              value={gameState.score.toLocaleString()}
              tone="accent"
            />
            <StatTile label={tg.maxTile} value={maxTile} tone="warning" />
            <StatTile
              label={t.common.bestScore}
              value={(progressMap['2048']?.best_score ?? 0).toLocaleString()}
              icon={<Trophy className="h-3.5 w-3.5 text-[var(--success)]" />}
              tone="success"
            />
          </div>

          <div className="medylan-card p-5 space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleUndo}
                disabled={
                  gameState.status !== 'playing' ||
                  gameState.undosLeft <= 0 ||
                  undoStack.length === 0
                }
                className="medylan-btn-secondary flex flex-col items-center justify-center gap-1 py-2.5 text-xs"
              >
                <Undo2 className="h-4 w-4" />
                <span>
                  {tg.undo} ({gameState.undosLeft})
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleRequestHint()}
                disabled={gameState.status !== 'playing'}
                className="medylan-btn-secondary flex flex-col items-center justify-center gap-1 border-[var(--warning)]/50 py-2.5 text-xs text-[var(--warning)]"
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
                className="medylan-btn-secondary flex flex-col items-center justify-center gap-1 py-2.5 text-xs"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{t.common.newGame}</span>
              </button>
            </div>

            {hint && (
              <HintBanner
                message={formatStr(tg.hintMsg, {
                  dir: dirLabels[hint.direction],
                  gain: hint.projectedGain,
                  empty: hint.emptyAfter,
                })}
                applyLabel={t.common.applyHint}
                onApply={() => handleMove(hint.direction)}
              />
            )}

            {/* Touch / On-screen D-Pad */}
            <div className="mx-auto grid w-48 grid-cols-3 gap-2 pt-1">
              <div />
              <button
                type="button"
                onClick={() => handleMove('up')}
                aria-label={tg.dirUp}
                className="medylan-btn-secondary flex items-center justify-center py-3"
              >
                <ArrowUp className="h-5 w-5" />
              </button>
              <div />
              <button
                type="button"
                onClick={() => handleMove('left')}
                aria-label={tg.dirLeft}
                className="medylan-btn-secondary flex items-center justify-center py-3"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => handleMove('down')}
                aria-label={tg.dirDown}
                className="medylan-btn-secondary flex items-center justify-center py-3"
              >
                <ArrowDown className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => handleMove('right')}
                aria-label={tg.dirRight}
                className="medylan-btn-secondary flex items-center justify-center py-3"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>

            <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
              {tg.controls}
            </p>
          </div>

          {completionInfo && (
            <CompletionCard
              isVictory={gameState.hasReachedTarget}
              title={
                gameState.hasReachedTarget ? t.common.victory : t.common.gameOver
              }
              subtitle={`${getDifficultyLabel(difficulty, locale)} • ${formatDuration(elapsed)} • ${tg.maxTile}: ${maxTile}`}
              scoreLabel={t.common.score}
              score={gameState.score}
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
