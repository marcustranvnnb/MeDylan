'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Crown,
  Flame,
  Gem,
  Heart,
  Lightbulb,
  Rocket,
  RotateCcw,
  Save,
  Shield,
  Snowflake,
  Sparkles,
  Star,
  Trophy,
  Zap,
  type LucideIcon,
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
  calculateMemoryRewards,
  createMemoryMatchState,
  flipMemoryCard,
  getMemoryHint,
  MEMORY_CONFIG,
  resolveMismatch,
  type MemoryHint,
  type MemoryMatchState,
} from '@/lib/games/memoryMatchEngine';
import { GameHeader } from '@/design/game-ui/GameHeader';
import { DifficultyBar } from '@/design/game-ui/DifficultyBar';
import { ResumeBanner } from '@/design/game-ui/ResumeBanner';
import { HintBanner } from '@/design/game-ui/HintBanner';
import { CompletionCard } from '@/design/game-ui/CompletionCard';
import { StatTile } from '@/design/primitives/StatTile';

const FREE_HINTS = 2;
const HINT_COST = 10;

interface MemorySnapshot {
  state: MemoryMatchState;
  elapsed: number;
  hintsUsed: number;
}

const SYMBOL_ICONS: Record<string, LucideIcon> = {
  gem: Gem,
  flame: Flame,
  zap: Zap,
  crown: Crown,
  rocket: Rocket,
  heart: Heart,
  star: Star,
  shield: Shield,
  compass: Compass,
  snowflake: Snowflake,
  trophy: Trophy,
  sparkles: Sparkles,
};

export function MemoryMatchGame() {
  const {
    locale,
    coins,
    progressMap,
    saveGameState,
    completeGame,
    payForHint,
  } = useApp();
  const t = getTranslations(locale);
  const tmm = t.games['memory-match'];

  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [gameState, setGameState] = useState<MemoryMatchState>(() =>
    createMemoryMatchState('easy')
  );
  const [peekLeft, setPeekLeft] = useState<number>(MEMORY_CONFIG.easy.peekSeconds);
  const [elapsed, setElapsed] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hint, setHint] = useState<MemoryHint | null>(null);
  const [dismissedResume, setDismissedResume] = useState(false);
  const [saveToast, setSaveToast] = useState(false);
  const [completionInfo, setCompletionInfo] = useState<{
    score: number;
    coinsEarned: number;
    xpEarned: number;
    res: GameCompletionResponse;
  } | null>(null);

  const mismatchTimerRef = useRef<number | null>(null);
  const submittedRef = useRef(false);

  const resumeCandidate = useMemo(() => {
    if (dismissedResume) return null;
    const saved = progressMap['memory-match']?.saved_state as
      | MemorySnapshot
      | null
      | undefined;
    if (saved && saved.state && Array.isArray(saved.state.cards)) {
      return saved;
    }
    return null;
  }, [dismissedResume, progressMap]);

  const clearMismatchTimer = () => {
    if (mismatchTimerRef.current !== null) {
      window.clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
  };

  const startNewGame = useCallback((diff: Difficulty, dismiss = true) => {
    clearMismatchTimer();
    setDifficulty(diff);
    setGameState(createMemoryMatchState(diff));
    setPeekLeft(MEMORY_CONFIG[diff].peekSeconds);
    setElapsed(0);
    setHintsUsed(0);
    setHint(null);
    setCompletionInfo(null);
    if (dismiss) setDismissedResume(true);
    submittedRef.current = false;
  }, []);

  useEffect(() => () => clearMismatchTimer(), []);

  // Initial peek countdown
  useEffect(() => {
    if (peekLeft <= 0 || gameState.status !== 'playing') return;
    const id = window.setTimeout(() => {
      setPeekLeft((p) => Math.max(0, p - 1));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [gameState.status, peekLeft]);

  // Active play timer (after peek finishes)
  useEffect(() => {
    if (peekLeft > 0 || gameState.status !== 'playing') return;
    const id = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(id);
  }, [gameState.status, peekLeft]);

  const finishGame = useCallback(
    async (finalState: MemoryMatchState, finalHints: number) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      playSound('win');
      const rewards = calculateMemoryRewards(
        finalState.difficulty,
        finalState.score,
        finalState.moves,
        elapsed,
        finalState.maxCombo,
        finalHints
      );
      const res = await completeGame({
        gameId: 'memory-match',
        mode: 'classic',
        difficulty: finalState.difficulty,
        levelNumber: 1,
        score: rewards.finalScore,
        durationSeconds: elapsed,
        result: 'won',
        hintsUsed: finalHints,
        coinsEarned: rewards.coins,
        xpEarned: rewards.xp,
        metadata: {
          moves: finalState.moves,
          maxCombo: finalState.maxCombo,
        },
      });
      setCompletionInfo({
        score: rewards.finalScore,
        coinsEarned: rewards.coins,
        xpEarned: rewards.xp,
        res,
      });
    },
    [completeGame, elapsed]
  );

  const handleCardClick = useCallback(
    (index: number) => {
      if (peekLeft > 0 || gameState.status !== 'playing') return;
      const res = flipMemoryCard(gameState, index);
      if (!res.flipped) return;

      setGameState(res.state);
      if (res.outcome === 'first') {
        playSound('click');
      } else if (res.outcome === 'match') {
        setHint(null);
        playSound(res.state.combo >= 2 ? 'combo' : 'clear');
        if (res.state.status === 'won') {
          void finishGame(res.state, hintsUsed);
        }
      } else if (res.outcome === 'mismatch') {
        playSound('error');
        clearMismatchTimer();
        mismatchTimerRef.current = window.setTimeout(() => {
          setGameState((prev) => resolveMismatch(prev));
          mismatchTimerRef.current = null;
        }, 650);
      }
    },
    [finishGame, gameState, hintsUsed, peekLeft]
  );

  const handleRequestHint = useCallback(async () => {
    if (peekLeft > 0 || gameState.status !== 'playing') return;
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
    const nextHint = getMemoryHint(gameState);
    if (nextHint) {
      playSound('hint');
      setHint(nextHint);
      setHintsUsed((h) => h + 1);
    }
  }, [coins, gameState, hintsUsed, payForHint, peekLeft]);

  const handleSaveSnapshot = async () => {
    if (gameState.status !== 'playing') return;
    const cleanState =
      gameState.openIndices.length === 2 ? resolveMismatch(gameState) : gameState;
    const snap: MemorySnapshot = {
      state: cleanState,
      elapsed,
      hintsUsed,
    };
    await saveGameState(
      'memory-match',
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
      if (e.key.toLowerCase() === 'h' && gameState.status === 'playing') {
        void handleRequestHint();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState.status, handleRequestHint]);

  const accuracy =
    gameState.moves > 0
      ? Math.round((gameState.matchedPairs / gameState.moves) * 100)
      : 100;
  const freeHintsLeft = Math.max(0, FREE_HINTS - hintsUsed);
  const hintSet = useMemo(() => new Set(hint?.indices ?? []), [hint]);

  return (
    <div className="space-y-6">
      <GameHeader
        title={tmm.name}
        description={tmm.shortDesc}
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
            disabled={gameState.status !== 'playing' || peekLeft > 0}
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
          details={`${getDifficultyLabel(resumeCandidate.state.difficulty, locale)} • ${resumeCandidate.state.matchedPairs}/${resumeCandidate.state.totalPairs}`}
          resumeLabel={t.common.resume}
          discardLabel={t.common.discardSave}
          onResume={() => {
            clearMismatchTimer();
            playSound('click');
            setDifficulty(resumeCandidate.state.difficulty);
            setGameState(resumeCandidate.state);
            setPeekLeft(0);
            setElapsed(resumeCandidate.elapsed ?? 0);
            setHintsUsed(resumeCandidate.hintsUsed ?? 0);
            setDismissedResume(true);
            submittedRef.current = false;
          }}
          onDiscard={() => {
            setDismissedResume(true);
            void saveGameState('memory-match', difficulty, 1, null);
          }}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,640px)_1fr]">
        <div className="medylan-card p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="font-mono font-bold text-[var(--accent-primary)]">
              {peekLeft > 0
                ? formatStr(tmm.peekCountdown, { s: peekLeft })
                : `${tmm.pairs}: ${gameState.matchedPairs}/${gameState.totalPairs}`}
            </span>
            <span className="font-mono text-xs text-[var(--text-muted)]">
              {t.common.time}: {formatDuration(elapsed)} • {t.common.moves}:{' '}
              {gameState.moves}
            </span>
          </div>

          <div
            className="mx-auto grid gap-2.5 sm:gap-3"
            style={{
              gridTemplateColumns: `repeat(${gameState.cols}, minmax(0, 1fr))`,
            }}
          >
            {gameState.cards.map((card, idx) => {
              const isOpen = peekLeft > 0 || card.flipped || card.matched;
              const isHinted = hintSet.has(idx) && !card.matched;
              const Icon = SYMBOL_ICONS[card.symbolId] ?? Sparkles;

              return (
                <button
                  key={`${card.id}-${idx}`}
                  type="button"
                  onClick={() => handleCardClick(idx)}
                  disabled={peekLeft > 0 || card.matched}
                  className="md-card-3d aspect-[4/5] w-full cursor-pointer select-none"
                  aria-label={`Card ${idx + 1}`}
                >
                  <div className={`md-card-inner ${isOpen ? 'is-flipped' : ''}`}>
                    {/* Card Back */}
                    <div
                      className={`md-card-face flex items-center justify-center rounded-xl border bg-[var(--bg-card-elevated)] transition ${
                        isHinted
                          ? 'border-[var(--warning)] ring-2 ring-[var(--warning)] animate-pulse'
                          : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span className="h-6 w-6 rounded-lg bg-gradient-to-br from-[var(--accent-primary)]/30 to-[var(--accent-secondary)]/30" />
                    </div>

                    {/* Card Front */}
                    <div
                      className={`md-card-face md-card-back flex items-center justify-center rounded-xl border-2 ${
                        card.matched
                          ? 'border-[var(--success)] bg-[var(--bg-surface)]'
                          : 'border-[var(--accent-primary)] bg-[var(--bg-card)]'
                      }`}
                    >
                      <Icon
                        className="h-7 w-7 sm:h-9 sm:w-9"
                        style={{ color: card.color }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <StatTile
              label={t.common.score}
              value={gameState.score.toLocaleString()}
              tone="accent"
            />
            <StatTile
              label={tmm.combo}
              value={`×${Math.max(1, gameState.combo)}`}
              tone="warning"
            />
            <StatTile
              label={tmm.accuracy}
              value={`${accuracy}%`}
              tone="success"
            />
          </div>

          <div className="medylan-card p-5 space-y-3">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>{t.common.bestScore}</span>
              <span className="inline-flex items-center gap-1 font-mono font-bold text-[var(--warning)]">
                <Trophy className="h-3.5 w-3.5" />
                {(progressMap['memory-match']?.best_score ?? 0).toLocaleString()}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void handleRequestHint()}
                disabled={peekLeft > 0 || gameState.status !== 'playing'}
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

            {hint && <HintBanner message={tmm.hintMsg} />}

            <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
              {tmm.controls}
            </p>
          </div>

          {completionInfo && (
            <CompletionCard
              isVictory
              title={t.common.victory}
              subtitle={`${getDifficultyLabel(difficulty, locale)} • ${formatDuration(elapsed)} • Max Combo ×${Math.max(1, gameState.maxCombo)}`}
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
