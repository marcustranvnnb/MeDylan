'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Crosshair,
  Heart,
  Lightbulb,
  Lock,
  Map as MapIcon,
  Pause,
  Play,
  RotateCcw,
  Save,
  Shield,
  ShoppingBag,
  Split,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import type { Difficulty, GameCompletionResponse } from '@/lib/supabase/types';
import { getThemeConfig } from '@/lib/themes';
import {
  DIFFICULTIES,
  formatStr,
  getDifficultyLabel,
  getTranslations,
} from '@/lib/i18n';
import { playSound } from '@/lib/audio';
import { GameHeader } from '@/design/game-ui/GameHeader';
import { DifficultyBar } from '@/design/game-ui/DifficultyBar';
import { ResumeBanner } from '@/design/game-ui/ResumeBanner';
import { Modal } from '@/design/primitives/Modal';
import {
  activateShield,
  BB_HEIGHT,
  BB_WIDTH,
  BRICK_CAMPAIGN_LEVELS,
  BRICK_UPGRADES,
  calculateBrickRewards,
  computeBrickBreakerHint,
  createBrickBreakerState,
  fireLaser,
  launchBall,
  stepBrickBreaker,
  triggerSplitBall,
  type BrickBreakerHint,
  type BrickBreakerState,
} from '@/lib/games/brickBreakerEngine';

const FREE_HINTS = 2;
const HINT_COST = 10;

interface BrickSnapshot {
  state: BrickBreakerState;
  hintsUsed: number;
}

export function BrickBreakerGame() {
  const {
    theme,
    locale,
    coins,
    progressMap,
    saveGameState,
    completeGame,
    buyUpgrade,
    payForHint,
  } = useApp();
  const t = getTranslations(locale);
  const tbr = t.games['brick-breaker'];
  const themeCfg = getThemeConfig(theme);

  const prog = progressMap['brick-breaker'];
  const highestUnlocked = Math.min(15, prog?.highest_level ?? 1);
  const levelStars = prog?.level_stars ?? {};
  const upgrades = useMemo(() => prog?.upgrades ?? {}, [prog?.upgrades]);

  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [gameState, setGameState] = useState<BrickBreakerState>(() =>
    createBrickBreakerState('campaign', 1, 'easy', {})
  );
  const [paused, setPaused] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hint, setHint] = useState<BrickBreakerHint | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [shopError, setShopError] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState(false);
  const [dismissedResume, setDismissedResume] = useState(false);
  const [completionInfo, setCompletionInfo] = useState<{
    coinsEarned: number;
    xpEarned: number;
    stars: number;
    res: GameCompletionResponse;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(gameState);
  const pausedRef = useRef(paused);
  const hintRef = useRef(hint);
  const hintsUsedRef = useRef(hintsUsed);
  const themeCfgRef = useRef(themeCfg);

  useEffect(() => {
    pausedRef.current = paused;
    hintRef.current = hint;
    hintsUsedRef.current = hintsUsed;
    themeCfgRef.current = themeCfg;
  }, [paused, hint, hintsUsed, themeCfg]);

  const keysRef = useRef<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  });
  const pointerTargetXRef = useRef<number | undefined>(undefined);
  const submittedRef = useRef(false);
  const initializedRef = useRef(false);

  const resumeCandidate = useMemo(() => {
    if (dismissedResume) return null;
    const saved = prog?.saved_state as BrickSnapshot | null | undefined;
    if (saved && saved.state && Array.isArray(saved.state.bricks)) {
      return saved;
    }
    return null;
  }, [dismissedResume, prog?.saved_state]);

  const startRun = useCallback(
    (mode: 'campaign' | 'endless', levelNum: number, diff: Difficulty, dismiss = true) => {
      const fresh = createBrickBreakerState(mode, levelNum, diff, upgrades);
      stateRef.current = fresh;
      setDifficulty(diff);
      setGameState(fresh);
      setPaused(false);
      setHint(null);
      setHintsUsed(0);
      setCompletionInfo(null);
      if (dismiss) setDismissedResume(true);
      submittedRef.current = false;
    },
    [upgrades]
  );

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    const targetLevel = Math.min(15, prog?.highest_level ?? 1);
    const initialDiff = prog?.saved_difficulty ?? 'easy';
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      startRun('campaign', targetLevel, initialDiff, false);
    });
    return () => {
      active = false;
    };
  }, [prog?.highest_level, prog?.saved_difficulty, startRun]);

  const finishRun = useCallback(
    async (finalState: BrickBreakerState) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      const rewards = calculateBrickRewards(finalState);
      if (finalState.status === 'won') {
        playSound('win');
      } else {
        playSound('lose');
      }
      const res = await completeGame({
        gameId: 'brick-breaker',
        mode: finalState.mode,
        difficulty: finalState.difficulty,
        levelNumber: finalState.levelNumber,
        score: finalState.score,
        durationSeconds: Math.round(finalState.elapsed),
        result:
          finalState.status === 'won'
            ? 'won'
            : finalState.mode === 'endless' && finalState.score > 0
            ? 'completed'
            : 'lost',
        hintsUsed: hintsUsedRef.current,
        coinsEarned: rewards.coins,
        xpEarned: rewards.xp,
        stars: rewards.stars,
        metadata: {
          bricksDestroyed: finalState.bricksDestroyed,
          wave: finalState.wave,
        },
      });
      setCompletionInfo({
        coinsEarned: rewards.coins,
        xpEarned: rewards.xp,
        stars: rewards.stars,
        res,
      });
    },
    [completeGame]
  );

  const handleLaunch = useCallback(() => {
    const cur = stateRef.current;
    if (cur.status !== 'playing' || pausedRef.current) return;
    const launched = launchBall(cur);
    if (launched !== cur) {
      playSound('bounce');
      stateRef.current = launched;
      setGameState(launched);
      setHint(null);
    }
  }, []);

  const handleLaser = useCallback(() => {
    const cur = stateRef.current;
    if (pausedRef.current) return;
    const res = fireLaser(cur);
    if (res.fired) {
      playSound('click');
      stateRef.current = res.state;
      setGameState(res.state);
    }
  }, []);

  const handleSplit = useCallback(() => {
    const cur = stateRef.current;
    if (pausedRef.current) return;
    const res = triggerSplitBall(cur);
    if (res.triggered) {
      playSound('combo');
      stateRef.current = res.state;
      setGameState(res.state);
    }
  }, []);

  const handleShield = useCallback(() => {
    const cur = stateRef.current;
    if (pausedRef.current) return;
    const res = activateShield(cur);
    if (res.activated) {
      playSound('upgrade');
      stateRef.current = res.state;
      setGameState(res.state);
    }
  }, []);

  const handleRequestHint = useCallback(async () => {
    const cur = stateRef.current;
    if (cur.status !== 'playing') return;
    if (hintsUsedRef.current >= FREE_HINTS) {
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
    const best = computeBrickBreakerHint(cur);
    if (best) {
      playSound('hint');
      hintRef.current = best;
      setHint(best);
      setHintsUsed((h) => h + 1);
    }
  }, [coins, payForHint]);

  const handleSaveSnapshot = async () => {
    const cur = stateRef.current;
    if (cur.status !== 'playing') return;
    const snap: BrickSnapshot = {
      state: cur,
      hintsUsed: hintsUsedRef.current,
    };
    await saveGameState(
      'brick-breaker',
      difficulty,
      cur.levelNumber,
      snap as unknown as Record<string, unknown>
    );
    playSound('click');
    setSaveToast(true);
    window.setTimeout(() => setSaveToast(false), 2000);
  };

  const handleBuyUpgrade = async (
    key: 'paddleWidth' | 'ballPower' | 'laserCannon' | 'multiBallCore' | 'shieldLives',
    cost: number,
    maxLevel: number
  ) => {
    setShopError(null);
    if (coins < cost) {
      playSound('error');
      setShopError(t.common.notEnoughCoins);
      return;
    }
    try {
      const res = await buyUpgrade('brick-breaker', key, cost, maxLevel);
      playSound('upgrade');
      const cur = stateRef.current;
      if (
        cur.status === 'playing' &&
        cur.score === 0 &&
        cur.balls.every((b) => b.attached)
      ) {
        const upgraded = createBrickBreakerState(
          cur.mode,
          cur.levelNumber,
          difficulty,
          res.upgrades
        );
        stateRef.current = upgraded;
        setGameState(upgraded);
      }
    } catch (err) {
      playSound('error');
      setShopError(err instanceof Error ? err.message : t.common.notEnoughCoins);
    }
  };

  // Keyboard controls
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        keysRef.current.left = true;
        pointerTargetXRef.current = undefined;
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        keysRef.current.right = true;
        pointerTargetXRef.current = undefined;
      } else if (e.key === ' ') {
        e.preventDefault();
        handleLaunch();
      } else if (e.key.toLowerCase() === 'q') {
        handleLaser();
      } else if (e.key.toLowerCase() === 'e') {
        handleSplit();
      } else if (e.key.toLowerCase() === 'w') {
        handleShield();
      } else if (e.key.toLowerCase() === 'h') {
        void handleRequestHint();
      } else if (e.key.toLowerCase() === 'p') {
        setPaused((p) => !p);
      }
    }
    function onKeyUp(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        keysRef.current.left = false;
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        keysRef.current.right = false;
      }
    }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleLaser, handleLaunch, handleRequestHint, handleShield, handleSplit]);

  // Animation loop (physics + render)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let hudSyncAcc = 0;

    const renderFrame = (s: BrickBreakerState) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== BB_WIDTH * dpr || canvas.height !== BB_HEIGHT * dpr) {
        canvas.width = BB_WIDTH * dpr;
        canvas.height = BB_HEIGHT * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const palette = themeCfgRef.current.canvas;

      // BG
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, BB_WIDTH, BB_HEIGHT);

      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1;
      for (let x = 60; x < BB_WIDTH; x += 60) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, BB_HEIGHT);
        ctx.stroke();
      }
      for (let y = 60; y < BB_HEIGHT; y += 60) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(BB_WIDTH, y);
        ctx.stroke();
      }

      // Shield barrier
      if (s.shieldUntil > s.elapsed) {
        ctx.save();
        ctx.strokeStyle = palette.success;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(8, BB_HEIGHT - 8);
        ctx.lineTo(BB_WIDTH - 8, BB_HEIGHT - 8);
        ctx.stroke();
        ctx.restore();
      }

      // Bricks
      const curHint = hintRef.current;
      for (const b of s.bricks) {
        ctx.save();
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 5);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, 4);

        if (b.kind === 'steel') {
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 2;
          ctx.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
        }

        if (b.kind === 'tnt' || b.kind === 'coin' || b.kind === 'boss' || b.maxHp > 1) {
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const label =
            b.kind === 'tnt'
              ? 'TNT'
              : b.kind === 'coin'
              ? '★'
              : b.kind === 'steel'
              ? '■'
              : `${b.hp}`;
          ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 1);
        }

        if (curHint && curHint.targetBrickId === b.id) {
          ctx.strokeStyle = palette.hint;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4, 6);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Tactical Hint Trajectory
      if (curHint && curHint.points.length >= 2) {
        ctx.save();
        ctx.strokeStyle = palette.hint;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.moveTo(curHint.points[0].x, curHint.points[0].y);
        for (let i = 1; i < curHint.points.length; i++) {
          ctx.lineTo(curHint.points[i].x, curHint.points[i].y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Falling capsules
      const capLabels: Record<string, { text: string; bg: string }> = {
        multi: { text: '2x', bg: '#a855f7' },
        wide: { text: 'W+', bg: '#38bdf8' },
        fire: { text: 'FIRE', bg: '#ef4444' },
        laser: { text: 'LAS', bg: '#facc15' },
        slow: { text: 'SLO', bg: '#34d399' },
        life: { text: '+1', bg: '#fb7185' },
      };
      for (const cap of s.capsules) {
        const meta = capLabels[cap.type] ?? { text: '+', bg: '#fff' };
        ctx.save();
        ctx.fillStyle = meta.bg;
        ctx.beginPath();
        ctx.roundRect(cap.x - 16, cap.y - 9, 32, 18, 9);
        ctx.fill();
        ctx.fillStyle = '#090e1c';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(meta.text, cap.x, cap.y + 0.5);
        ctx.restore();
      }

      // Lasers
      ctx.fillStyle = '#fde047';
      for (const l of s.lasers) {
        ctx.fillRect(l.x - 2, l.y - 10, 4, 14);
      }

      // Paddle
      const paddleY = BB_HEIGHT - 30;
      ctx.save();
      ctx.fillStyle = palette.paddle;
      ctx.beginPath();
      ctx.roundRect(s.paddleX, paddleY, s.paddleW, s.paddleH, 7);
      ctx.fill();
      if (s.laserAmmo > 0) {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(s.paddleX + 8, paddleY - 4, 4, 5);
        ctx.fillRect(s.paddleX + s.paddleW - 12, paddleY - 4, 4, 5);
      }
      ctx.restore();

      // Balls
      for (const ball of s.balls) {
        const isFire = ball.fireUntil > s.elapsed;
        ctx.save();
        ctx.fillStyle = isFire ? '#fb923c' : palette.ball;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fill();
        if (isFire) {
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();
      }
    };

    const tick = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;

      const cur = stateRef.current;
      if (cur.status === 'playing' && !pausedRef.current) {
        const moveDir: -1 | 0 | 1 =
          keysRef.current.left && !keysRef.current.right
            ? -1
            : keysRef.current.right && !keysRef.current.left
            ? 1
            : 0;

        const stepped = stepBrickBreaker(cur, dt, {
          targetPaddleX: pointerTargetXRef.current,
          moveDir,
        });
        stateRef.current = stepped.state;

        if (stepped.events.brickBroken) playSound('break');
        else if (stepped.events.bounced) playSound('bounce');
        if (stepped.events.lostLife) playSound('error');

        if (stepped.state.status !== 'playing') {
          setGameState(stepped.state);
          void finishRun(stepped.state);
        } else {
          hudSyncAcc += dt;
          if (hudSyncAcc >= 0.08) {
            hudSyncAcc = 0;
            setGameState(stepped.state);
          }
        }
      }

      renderFrame(stateRef.current);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [finishRun]);

  const handleCanvasPointer = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = BB_WIDTH / rect.width;
    pointerTargetXRef.current = (clientX - rect.left) * scaleX;
  };

  const levelDef =
    BRICK_CAMPAIGN_LEVELS[
      Math.max(0, Math.min(14, gameState.levelNumber - 1))
    ];
  const freeHintsLeft = Math.max(0, FREE_HINTS - hintsUsed);

  return (
    <div className="space-y-6">
      <GameHeader
        title={tbr.name}
        description={tbr.shortDesc}
        backLabel={t.common.backToGallery}
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                startRun('campaign', Math.min(15, highestUnlocked), difficulty);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                gameState.mode === 'campaign'
                  ? 'medylan-btn-primary'
                  : 'medylan-btn-secondary'
              }`}
            >
              {t.common.campaign} (1–15)
            </button>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                startRun('endless', 1, difficulty);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                gameState.mode === 'endless'
                  ? 'medylan-btn-primary'
                  : 'medylan-btn-secondary'
              }`}
            >
              {t.common.endless}
            </button>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setShowMap(true);
              }}
              className="medylan-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
            >
              <MapIcon className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              <span>{t.common.level}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                setShopError(null);
                setShowShop(true);
              }}
              className="medylan-btn-secondary inline-flex items-center gap-1.5 border-[var(--warning)]/50 px-3 py-1.5 text-xs text-[var(--warning)]"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>{t.common.upgrades}</span>
            </button>
          </>
        }
      />

      <DifficultyBar
        current={difficulty}
        options={DIFFICULTIES.map((d) => ({
          id: d,
          label: getDifficultyLabel(d, locale),
        }))}
        onSelect={(d) => {
          playSound('click');
          startRun(gameState.mode, gameState.levelNumber, d);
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
          details={`${
            resumeCandidate.state.mode === 'campaign'
              ? `${t.common.level} ${resumeCandidate.state.levelNumber}`
              : t.common.endless
          } • ${t.common.score}: ${resumeCandidate.state.score}`}
          resumeLabel={t.common.resume}
          discardLabel={t.common.discardSave}
          onResume={() => {
            playSound('click');
            setDifficulty(resumeCandidate.state.difficulty);
            stateRef.current = resumeCandidate.state;
            setGameState(resumeCandidate.state);
            setHintsUsed(resumeCandidate.hintsUsed ?? 0);
            setDismissedResume(true);
            submittedRef.current = false;
          }}
          onDiscard={() => {
            setDismissedResume(true);
            void saveGameState('brick-breaker', difficulty, 1, null);
          }}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,740px)_1fr]">
        <div className="medylan-card relative p-3 sm:p-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="font-extrabold text-[var(--accent-primary)]">
              {gameState.mode === 'campaign'
                ? `${t.common.level} ${gameState.levelNumber}: ${
                    locale === 'vi' ? levelDef.nameVi : levelDef.nameEn
                  }`
                : `${t.common.endless} • Wave ${gameState.wave}`}
            </div>
            <div className="flex items-center gap-3 font-mono font-bold">
              <span>
                {t.common.score}: {gameState.score}
              </span>
              <span className="flex items-center gap-1 text-[var(--danger)]">
                <Heart className="h-3.5 w-3.5 fill-current" />
                {gameState.lives}
              </span>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-xl border border-[var(--border-strong)]">
            <canvas
              ref={canvasRef}
              onPointerMove={(e) => handleCanvasPointer(e.clientX)}
              onPointerDown={(e) => {
                handleCanvasPointer(e.clientX);
                handleLaunch();
              }}
              className="block aspect-[720/520] w-full cursor-pointer touch-none"
            />

            {gameState.status === 'playing' &&
              gameState.balls.some((b) => b.attached) &&
              !paused && (
                <div className="pointer-events-none absolute bottom-14 left-1/2 -translate-x-1/2 rounded-full bg-black/65 px-4 py-1 text-xs font-bold text-white backdrop-blur-sm">
                  {tbr.launchHint}
                </div>
              )}

            {paused && gameState.status === 'playing' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 backdrop-blur-sm">
                <p className="mb-3 text-lg font-extrabold text-white">{t.common.pause}</p>
                <button
                  type="button"
                  onClick={() => setPaused(false)}
                  className="medylan-btn-primary inline-flex items-center gap-2 px-5 py-2 text-sm"
                >
                  <Play className="h-4 w-4" />
                  <span>{t.common.unpause}</span>
                </button>
              </div>
            )}

            {gameState.status !== 'playing' && completionInfo && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 p-5 text-center backdrop-blur-sm">
                {gameState.status === 'won' ? (
                  <CheckCircle2 className="mb-2 h-11 w-11 text-[var(--success)]" />
                ) : (
                  <Trophy className="mb-2 h-11 w-11 text-[var(--danger)]" />
                )}
                <h2 className="text-xl font-extrabold text-white">
                  {gameState.status === 'won'
                    ? t.common.levelComplete
                    : t.common.gameOver}
                </h2>
                {completionInfo.stars > 0 && (
                  <div className="mt-2 flex gap-1">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`h-5 w-5 ${
                          s <= completionInfo.stars
                            ? 'fill-[var(--warning)] text-[var(--warning)]'
                            : 'text-slate-500'
                        }`}
                      />
                    ))}
                  </div>
                )}
                <p className="mt-2 font-mono text-sm text-[var(--accent-primary)]">
                  {t.common.score}: {gameState.score}
                </p>
                <div className="mt-2 flex items-center gap-4 text-xs font-bold">
                  <span className="text-[var(--warning)]">
                    +{completionInfo.coinsEarned} {t.nav.coins}
                  </span>
                  <span className="text-[var(--success)]">
                    +{completionInfo.xpEarned} XP
                  </span>
                </div>
                <div className="mt-4 flex gap-2">
                  {gameState.mode === 'campaign' &&
                    gameState.status === 'won' &&
                    gameState.levelNumber < 15 && (
                      <button
                        type="button"
                        onClick={() =>
                          startRun('campaign', gameState.levelNumber + 1, difficulty)
                        }
                        className="medylan-btn-primary px-4 py-2 text-sm"
                      >
                        {t.common.nextLevel}
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={() =>
                      startRun(gameState.mode, gameState.levelNumber, difficulty)
                    }
                    className="medylan-btn-secondary px-4 py-2 text-sm"
                  >
                    {t.common.restart}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Active Skills, Hint, Controls */}
        <div className="space-y-4">
          <div className="medylan-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                {tbr.skills}
              </h2>
              <button
                type="button"
                onClick={() => setShowShop(true)}
                className="text-xs font-bold text-[var(--accent-primary)] hover:underline"
              >
                + {t.common.upgrades}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1">
              <button
                type="button"
                disabled={gameState.laserAmmo <= 0 || gameState.status !== 'playing'}
                onClick={handleLaser}
                className="medylan-btn-secondary flex items-center justify-between px-3.5 py-2.5 text-xs"
              >
                <span className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-[var(--warning)]" />
                  <span>{tbr.skillLaser}</span>
                </span>
                <span className="font-mono font-bold">{gameState.laserAmmo}</span>
              </button>

              <button
                type="button"
                disabled={gameState.splitCharges <= 0 || gameState.status !== 'playing'}
                onClick={handleSplit}
                className="medylan-btn-secondary flex items-center justify-between px-3.5 py-2.5 text-xs"
              >
                <span className="flex items-center gap-2">
                  <Split className="h-4 w-4 text-[var(--accent-primary)]" />
                  <span>{tbr.skillSplit}</span>
                </span>
                <span className="font-mono font-bold">{gameState.splitCharges}</span>
              </button>

              <button
                type="button"
                disabled={gameState.shieldCharges <= 0 || gameState.status !== 'playing'}
                onClick={handleShield}
                className="medylan-btn-secondary flex items-center justify-between px-3.5 py-2.5 text-xs"
              >
                <span className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-[var(--success)]" />
                  <span>{tbr.skillShield}</span>
                </span>
                <span className="font-mono font-bold">{gameState.shieldCharges}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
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
                onClick={() => setPaused((p) => !p)}
                disabled={gameState.status !== 'playing'}
                className="medylan-btn-secondary flex items-center justify-center gap-1.5 py-2.5 text-xs"
              >
                {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                <span>{paused ? t.common.unpause : t.common.pause}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => startRun(gameState.mode, gameState.levelNumber, difficulty)}
              className="medylan-btn-secondary flex w-full items-center justify-center gap-1.5 py-2 text-xs"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t.common.restart}</span>
            </button>

            {hint && (
              <div className="rounded-xl border border-[var(--warning)]/40 bg-[var(--bg-surface)] p-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--warning)]">
                  <Crosshair className="h-3.5 w-3.5" />
                </span>{' '}
                {tbr.hintMsg}
              </div>
            )}

            <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
              {tbr.controls}
            </p>
          </div>
        </div>
      </div>

      {/* Campaign Level Map Modal */}
      <Modal
        open={showMap}
        onClose={() => setShowMap(false)}
        title={tbr.levelMapTitle}
        maxWidthClass="max-w-2xl"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {BRICK_CAMPAIGN_LEVELS.map((lvl) => {
            const unlocked = lvl.level <= highestUnlocked;
            const stars = levelStars[String(lvl.level)] ?? 0;
            return (
              <button
                key={lvl.level}
                type="button"
                disabled={!unlocked}
                onClick={() => {
                  playSound('click');
                  startRun('campaign', lvl.level, difficulty);
                  setShowMap(false);
                }}
                className={`rounded-xl border p-3 text-left transition ${
                  !unlocked
                    ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)] opacity-50 cursor-not-allowed'
                    : gameState.levelNumber === lvl.level &&
                      gameState.mode === 'campaign'
                    ? 'border-[var(--accent-primary)] bg-[var(--bg-card-elevated)] ring-1 ring-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card-elevated)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-extrabold text-[var(--accent-primary)]">
                    #{lvl.level}
                  </span>
                  {!unlocked ? (
                    <Lock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  ) : (
                    <div className="flex gap-0.5">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`h-3.5 w-3.5 ${
                            s <= stars
                              ? 'fill-[var(--warning)] text-[var(--warning)]'
                              : 'text-[var(--text-muted)]'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
                <p className="mt-1 truncate text-xs font-bold">
                  {locale === 'vi' ? lvl.nameVi : lvl.nameEn}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  +{lvl.coinReward} {t.nav.coins}
                </p>
              </button>
            );
          })}
        </div>
      </Modal>

      {/* Hangar Upgrade Shop Modal */}
      <Modal
        open={showShop}
        onClose={() => setShowShop(false)}
        title={tbr.upgradeShopTitle}
        subtitle={
          <p className="flex items-center gap-1.5 text-xs font-bold text-[var(--warning)]">
            <Coins className="h-3.5 w-3.5" /> {coins.toLocaleString()} {t.nav.coins}
          </p>
        }
      >
        {shopError && (
          <div className="mb-3 rounded-xl bg-[var(--danger)]/15 px-3 py-2 text-xs font-bold text-[var(--danger)]">
            {shopError}
          </div>
        )}

        <div className="space-y-3">
          {BRICK_UPGRADES.map((u) => {
            const lv = upgrades[u.key] ?? 0;
            const isMax = lv >= u.maxLevel;
            const nextCost = isMax ? 0 : u.costs[lv];
            return (
              <div
                key={u.key}
                className="medylan-card-elevated flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold">
                      {tbr.upgradeNames[u.key]}
                    </span>
                    <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--accent-primary)]">
                      Lv {lv}/{u.maxLevel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {tbr.upgradeDescs[u.key]}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isMax || coins < nextCost}
                  onClick={() => void handleBuyUpgrade(u.key, nextCost, u.maxLevel)}
                  className="medylan-btn-primary shrink-0 px-3.5 py-2 text-xs"
                >
                  {isMax
                    ? t.common.maxed
                    : formatStr(t.common.upgradeBtn, { cost: nextCost })}
                </button>
              </div>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
