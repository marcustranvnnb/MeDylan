'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Save,
  Trophy,
} from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import type { Difficulty, GameCompletionResponse } from '@/lib/supabase/types';
import { getThemeConfig } from '@/lib/themes';
import {
  DIFFICULTIES,
  formatDuration,
  formatStr,
  getDifficultyLabel,
  getTranslations,
} from '@/lib/i18n';
import { playSound } from '@/lib/audio';
import { GameHeader } from '@/design/game-ui/GameHeader';
import { DifficultyBar } from '@/design/game-ui/DifficultyBar';
import { ResumeBanner } from '@/design/game-ui/ResumeBanner';
import { HintBanner } from '@/design/game-ui/HintBanner';
import {
  calculateTetrisRewards,
  canPlace,
  computeBestTetrisMove,
  createBag,
  createTetrisBoard,
  getGhostY,
  getPieceMatrix,
  lockAndClearLines,
  spawnPiece,
  TETRIS_COLS,
  TETRIS_DIFFICULTIES,
  TETRIS_ROWS,
  TETROMINO_COLORS,
  tryRotate,
  type ActivePiece,
  type TetrisHint,
  type TetrominoType,
} from '@/lib/games/tetrisEngine';

const CELL_SIZE = 30;
const CANVAS_W = TETRIS_COLS * CELL_SIZE;
const CANVAS_H = TETRIS_ROWS * CELL_SIZE;
const FREE_HINTS = 2;
const HINT_COST = 10;

interface TetrisSnapshot {
  difficulty: Difficulty;
  board: (string | null)[][];
  active: ActivePiece;
  holdPiece: TetrominoType | null;
  queue: TetrominoType[];
  score: number;
  lines: number;
  level: number;
  elapsed: number;
  hintsUsed: number;
}

function PiecePreview({ type }: { type: TetrominoType | null }) {
  if (!type) {
    return (
      <div className="flex h-14 items-center justify-center text-[11px] text-[var(--text-muted)]">
        —
      </div>
    );
  }
  const matrix = getPieceMatrix(type, 0);
  const color = TETROMINO_COLORS[type];
  return (
    <div className="flex h-14 items-center justify-center">
      <div
        className="grid gap-0.5"
        style={{
          gridTemplateColumns: `repeat(${matrix[0].length}, 12px)`,
        }}
      >
        {matrix.flatMap((row, r) =>
          row.map((val, c) => (
            <span
              key={`${r}-${c}`}
              className="h-3 w-3 rounded-[3px]"
              style={{
                backgroundColor: val ? color : 'transparent',
                boxShadow: val ? 'inset 0 1px 0 rgba(255,255,255,0.35)' : undefined,
              }}
            />
          ))
        )}
      </div>
    </div>
  );
}

export function TetrisGame() {
  const {
    theme,
    locale,
    coins,
    progressMap,
    saveGameState,
    completeGame,
    payForHint,
  } = useApp();
  const t = getTranslations(locale);
  const tt = t.games.tetris;
  const themeCfg = getThemeConfig(theme);

  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [board, setBoard] = useState<(string | null)[][]>(() =>
    createTetrisBoard('easy')
  );
  const [active, setActive] = useState<ActivePiece>(() => spawnPiece('T'));
  const [holdPiece, setHoldPiece] = useState<TetrominoType | null>(null);
  const [holdUsed, setHoldUsed] = useState(false);
  const [queue, setQueue] = useState<TetrominoType[]>([]);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [level, setLevel] = useState(1);
  const [elapsed, setElapsed] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hint, setHint] = useState<TetrisHint | null>(null);
  const [paused, setPaused] = useState(false);
  const [status, setStatus] = useState<'loading' | 'playing' | 'lost'>('loading');
  const [dismissedResume, setDismissedResume] = useState(false);
  const [saveToast, setSaveToast] = useState(false);
  const [completionInfo, setCompletionInfo] = useState<{
    coinsEarned: number;
    xpEarned: number;
    res: GameCompletionResponse;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const submittedRef = useRef(false);

  const resumeCandidate = useMemo(() => {
    if (dismissedResume) return null;
    const saved = progressMap.tetris?.saved_state as TetrisSnapshot | null | undefined;
    if (saved && Array.isArray(saved.board) && saved.active) {
      return saved;
    }
    return null;
  }, [dismissedResume, progressMap.tetris?.saved_state]);

  const stateRef = useRef({
    board,
    active,
    holdPiece,
    holdUsed,
    queue,
    score,
    lines,
    level,
    elapsed,
    hintsUsed,
    difficulty,
    paused,
    status,
  });

  useEffect(() => {
    stateRef.current = {
      board,
      active,
      holdPiece,
      holdUsed,
      queue,
      score,
      lines,
      level,
      elapsed,
      hintsUsed,
      difficulty,
      paused,
      status,
    };
  });

  const ensureQueue = useCallback((cur: TetrominoType[]) => {
    const next = [...cur];
    while (next.length < 5) {
      next.push(...createBag());
    }
    return next;
  }, []);

  const startNewGame = useCallback(
    (diff: Difficulty, dismiss = true) => {
      const bag = ensureQueue(createBag());
      const first = bag.shift()!;
      const freshBoard = createTetrisBoard(diff);
      setDifficulty(diff);
      setBoard(freshBoard);
      setActive(spawnPiece(first));
      setHoldPiece(null);
      setHoldUsed(false);
      setQueue(bag);
      setScore(0);
      setLines(0);
      setLevel(1);
      setElapsed(0);
      setHintsUsed(0);
      setHint(null);
      setPaused(false);
      setCompletionInfo(null);
      if (dismiss) setDismissedResume(true);
      setStatus('playing');
      submittedRef.current = false;
    },
    [ensureQueue]
  );

  useEffect(() => {
    if (status !== 'loading') return;
    let activeMount = true;
    void Promise.resolve().then(() => {
      if (!activeMount) return;
      startNewGame(progressMap.tetris?.saved_difficulty ?? 'easy', false);
    });
    return () => {
      activeMount = false;
    };
  }, [progressMap.tetris?.saved_difficulty, startNewGame, status]);

  const handleResumeSaved = useCallback(() => {
    if (!resumeCandidate) return;
    playSound('click');
    setDifficulty(resumeCandidate.difficulty);
    setBoard(resumeCandidate.board);
    setActive(resumeCandidate.active);
    setHoldPiece(resumeCandidate.holdPiece ?? null);
    setHoldUsed(false);
    setQueue(ensureQueue(resumeCandidate.queue ?? []));
    setScore(resumeCandidate.score ?? 0);
    setLines(resumeCandidate.lines ?? 0);
    setLevel(resumeCandidate.level ?? 1);
    setElapsed(resumeCandidate.elapsed ?? 0);
    setHintsUsed(resumeCandidate.hintsUsed ?? 0);
    setHint(null);
    setPaused(false);
    setCompletionInfo(null);
    setDismissedResume(true);
    setStatus('playing');
    submittedRef.current = false;
  }, [ensureQueue, resumeCandidate]);

  const finalizeGameOver = useCallback(
    async (finalScore: number, finalLines: number, finalLevel: number) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setStatus('lost');
      playSound('lose');
      const cur = stateRef.current;
      const rewards = calculateTetrisRewards(cur.difficulty, finalScore, finalLines);
      const res = await completeGame({
        gameId: 'tetris',
        mode: 'classic',
        difficulty: cur.difficulty,
        levelNumber: finalLevel,
        score: finalScore,
        durationSeconds: cur.elapsed,
        result: finalScore > 0 ? 'completed' : 'lost',
        hintsUsed: cur.hintsUsed,
        coinsEarned: rewards.coins,
        xpEarned: rewards.xp,
        metadata: { lines: finalLines, level: finalLevel },
      });
      setCompletionInfo({
        coinsEarned: rewards.coins,
        xpEarned: rewards.xp,
        res,
      });
    },
    [completeGame]
  );

  const lockPieceNow = useCallback(
    (pieceToLock: ActivePiece, dropBonus = 0) => {
      const cur = stateRef.current;
      const locked = lockAndClearLines(cur.board, pieceToLock);
      const mult = TETRIS_DIFFICULTIES[cur.difficulty].scoreMult;
      const lineScores = [0, 100, 300, 500, 800];
      const gained = Math.round(
        ((lineScores[locked.clearedLines] ?? 800) * cur.level + dropBonus) * mult
      );
      const nextScore = cur.score + gained;
      const nextLines = cur.lines + locked.clearedLines;
      const nextLevel = 1 + Math.floor(nextLines / 10);

      if (locked.clearedLines >= 3) {
        playSound('combo');
      } else if (locked.clearedLines > 0) {
        playSound('clear');
      } else {
        playSound('click');
      }

      const nextQueue = ensureQueue(cur.queue);
      const nextType = nextQueue.shift()!;
      const nextActive = spawnPiece(nextType);

      setBoard(locked.board);
      setScore(nextScore);
      setLines(nextLines);
      setLevel(nextLevel);
      setQueue(nextQueue);
      setHoldUsed(false);
      setHint(null);

      if (!canPlace(locked.board, nextActive.type, nextActive.x, nextActive.y, nextActive.rotation)) {
        setActive(nextActive);
        void finalizeGameOver(nextScore, nextLines, nextLevel);
      } else {
        setActive(nextActive);
      }
    },
    [ensureQueue, finalizeGameOver]
  );

  const moveHorizontal = useCallback((dx: number) => {
    const cur = stateRef.current;
    if (cur.status !== 'playing' || cur.paused) return;
    if (canPlace(cur.board, cur.active.type, cur.active.x + dx, cur.active.y, cur.active.rotation)) {
      setActive({ ...cur.active, x: cur.active.x + dx });
    }
  }, []);

  const stepDown = useCallback(
    (softDrop = false) => {
      const cur = stateRef.current;
      if (cur.status !== 'playing' || cur.paused) return;
      if (canPlace(cur.board, cur.active.type, cur.active.x, cur.active.y + 1, cur.active.rotation)) {
        setActive({ ...cur.active, y: cur.active.y + 1 });
        if (softDrop) {
          setScore((s) => s + 1);
        }
      } else {
        lockPieceNow(cur.active);
      }
    },
    [lockPieceNow]
  );

  const hardDrop = useCallback(() => {
    const cur = stateRef.current;
    if (cur.status !== 'playing' || cur.paused) return;
    const ghostY = getGhostY(cur.board, cur.active);
    const dist = Math.max(0, ghostY - cur.active.y);
    lockPieceNow({ ...cur.active, y: ghostY }, dist * 2);
  }, [lockPieceNow]);

  const rotateActive = useCallback((dir: 1 | -1) => {
    const cur = stateRef.current;
    if (cur.status !== 'playing' || cur.paused) return;
    const rotated = tryRotate(cur.board, cur.active, dir);
    if (rotated) {
      playSound('bounce');
      setActive(rotated);
    }
  }, []);

  const triggerHold = useCallback(() => {
    const cur = stateRef.current;
    if (cur.status !== 'playing' || cur.paused || cur.holdUsed) return;
    playSound('click');
    const currentType = cur.active.type;
    if (cur.holdPiece) {
      const swapped = spawnPiece(cur.holdPiece);
      if (canPlace(cur.board, swapped.type, swapped.x, swapped.y, swapped.rotation)) {
        setHoldPiece(currentType);
        setActive(swapped);
        setHoldUsed(true);
        setHint(null);
      }
    } else {
      const nextQueue = ensureQueue(cur.queue);
      const nextType = nextQueue.shift()!;
      setHoldPiece(currentType);
      setActive(spawnPiece(nextType));
      setQueue(nextQueue);
      setHoldUsed(true);
      setHint(null);
    }
  }, [ensureQueue]);

  const requestHint = useCallback(async () => {
    const cur = stateRef.current;
    if (cur.status !== 'playing' || cur.paused) return;
    if (cur.hintsUsed >= FREE_HINTS) {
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
    const best = computeBestTetrisMove(cur.board, cur.active.type);
    if (best) {
      playSound('hint');
      setHint(best);
      setHintsUsed((h) => h + 1);
    }
  }, [coins, payForHint]);

  const handleSaveSnapshot = useCallback(async () => {
    const cur = stateRef.current;
    if (cur.status !== 'playing') return;
    const snap: TetrisSnapshot = {
      difficulty: cur.difficulty,
      board: cur.board,
      active: cur.active,
      holdPiece: cur.holdPiece,
      queue: cur.queue,
      score: cur.score,
      lines: cur.lines,
      level: cur.level,
      elapsed: cur.elapsed,
      hintsUsed: cur.hintsUsed,
    };
    await saveGameState(
      'tetris',
      cur.difficulty,
      cur.level,
      snap as unknown as Record<string, unknown>
    );
    playSound('click');
    setSaveToast(true);
    window.setTimeout(() => setSaveToast(false), 2000);
  }, [saveGameState]);

  // Gravity drop loop
  useEffect(() => {
    if (status !== 'playing' || paused) return;
    const cfg = TETRIS_DIFFICULTIES[difficulty];
    const interval = Math.max(
      cfg.minIntervalMs,
      cfg.baseIntervalMs - (level - 1) * cfg.speedStepMs
    );
    const id = window.setInterval(() => {
      stepDown(false);
    }, interval);
    return () => window.clearInterval(id);
  }, [difficulty, level, paused, status, stepDown]);

  // Elapsed timer
  useEffect(() => {
    if (status !== 'playing' || paused) return;
    const id = window.setInterval(() => {
      setElapsed((e) => e + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [paused, status]);

  // Keyboard bindings
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (stateRef.current.status !== 'playing') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        moveHorizontal(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        moveHorizontal(1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        stepDown(true);
      } else if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'x') {
        e.preventDefault();
        rotateActive(1);
      } else if (e.key.toLowerCase() === 'z') {
        e.preventDefault();
        rotateActive(-1);
      } else if (e.key === ' ') {
        e.preventDefault();
        hardDrop();
      } else if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        triggerHold();
      } else if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        void requestHint();
      } else if (e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hardDrop, moveHorizontal, requestHint, rotateActive, stepDown, triggerHold]);

  // Canvas render
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = CANVAS_W * dpr;
    canvas.height = CANVAS_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Background
    ctx.fillStyle = themeCfg.canvas.bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Grid lines
    ctx.strokeStyle = themeCfg.canvas.grid;
    ctx.lineWidth = 1;
    for (let c = 1; c < TETRIS_COLS; c++) {
      ctx.beginPath();
      ctx.moveTo(c * CELL_SIZE, 0);
      ctx.lineTo(c * CELL_SIZE, CANVAS_H);
      ctx.stroke();
    }
    for (let r = 1; r < TETRIS_ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * CELL_SIZE);
      ctx.lineTo(CANVAS_W, r * CELL_SIZE);
      ctx.stroke();
    }

    const drawCell = (c: number, r: number, color: string, alpha = 1) => {
      if (r < 0) return;
      const x = c * CELL_SIZE + 1.5;
      const y = r * CELL_SIZE + 1.5;
      const size = CELL_SIZE - 3;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, y, size, size, 5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(x + 2, y + 2, size - 4, 4);
      ctx.restore();
    };

    // Locked blocks
    for (let r = 0; r < TETRIS_ROWS; r++) {
      for (let c = 0; c < TETRIS_COLS; c++) {
        const cell = board[r][c];
        if (cell) drawCell(c, r, cell);
      }
    }

    // AI Hint cells
    if (hint && status === 'playing') {
      ctx.save();
      ctx.strokeStyle = themeCfg.canvas.hint;
      ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
      ctx.lineWidth = 2;
      for (const cell of hint.cells) {
        if (cell.r >= 0) {
          const x = cell.c * CELL_SIZE + 2;
          const y = cell.r * CELL_SIZE + 2;
          ctx.beginPath();
          ctx.roundRect(x, y, CELL_SIZE - 4, CELL_SIZE - 4, 5);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Ghost piece
    if (status === 'playing') {
      const ghostY = getGhostY(board, active);
      const matrix = getPieceMatrix(active.type, active.rotation);
      const color = TETROMINO_COLORS[active.type];
      for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[r].length; c++) {
          if (matrix[r][c]) {
            const gr = ghostY + r;
            const gc = active.x + c;
            if (gr >= 0) {
              ctx.save();
              ctx.strokeStyle = color;
              ctx.globalAlpha = 0.4;
              ctx.lineWidth = 1.5;
              ctx.strokeRect(
                gc * CELL_SIZE + 3,
                gr * CELL_SIZE + 3,
                CELL_SIZE - 6,
                CELL_SIZE - 6
              );
              ctx.restore();
            }
          }
        }
      }

      // Active piece
      for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[r].length; c++) {
          if (matrix[r][c]) {
            drawCell(active.x + c, active.y + r, color, 1);
          }
        }
      }
    }
  }, [active, board, hint, status, themeCfg]);

  const freeHintsLeft = Math.max(0, FREE_HINTS - hintsUsed);

  return (
    <div className="space-y-6">
      <GameHeader
        title={tt.name}
        description={tt.shortDesc}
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
      />

      {resumeCandidate && (
        <ResumeBanner
          title={t.common.savedGamesTitle}
          details={`${getDifficultyLabel(resumeCandidate.difficulty, locale)} • ${t.common.score}: ${resumeCandidate.score}`}
          resumeLabel={t.common.resume}
          discardLabel={t.common.discardSave}
          onResume={handleResumeSaved}
          onDiscard={() => {
            setDismissedResume(true);
            void saveGameState('tetris', difficulty, 1, null);
          }}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-[200px_auto_1fr] lg:items-start">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          <div className="medylan-card p-4">
            <div className="mb-1 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {tt.hold}
            </div>
            <PiecePreview type={holdPiece} />
          </div>

          <div className="medylan-card p-4 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-muted)]">{t.common.score}</span>
              <span className="font-mono font-bold text-[var(--accent-primary)]">
                {score.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-muted)]">{t.common.lines}</span>
              <span className="font-mono font-bold">{lines}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-muted)]">{tt.speed}</span>
              <span className="font-mono font-bold">Lv {level}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-muted)]">{t.common.time}</span>
              <span className="font-mono font-bold">{formatDuration(elapsed)}</span>
            </div>
            <div className="flex justify-between text-xs border-t border-[var(--border-subtle)] pt-2">
              <span className="text-[var(--text-muted)]">{t.common.bestScore}</span>
              <span className="font-mono font-bold text-[var(--warning)]">
                {(progressMap.tetris?.best_score ?? 0).toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <div className="medylan-card relative mx-auto p-3 sm:p-4">
          <canvas
            ref={canvasRef}
            style={{ width: 280, height: 560 }}
            className="block rounded-xl border border-[var(--border-strong)] sm:h-[600px] sm:w-[300px]"
          />

          {paused && status === 'playing' && (
            <div className="absolute inset-3 flex flex-col items-center justify-center rounded-xl bg-black/70 backdrop-blur-sm">
              <p className="mb-3 text-lg font-extrabold text-white">{t.common.pause}</p>
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="medylan-btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm"
              >
                <Play className="h-4 w-4" />
                <span>{t.common.unpause}</span>
              </button>
            </div>
          )}

          {status === 'lost' && completionInfo && (
            <div className="absolute inset-3 flex flex-col items-center justify-center rounded-xl bg-black/80 p-5 text-center backdrop-blur-sm">
              <Trophy className="mb-2 h-10 w-10 text-[var(--warning)]" />
              <h2 className="text-xl font-extrabold text-white">{t.common.gameOver}</h2>
              <p className="mt-1 font-mono text-sm text-[var(--accent-primary)]">
                {t.common.score}: {score.toLocaleString()}
              </p>
              <div className="mt-3 flex items-center gap-3 text-xs font-bold">
                <span className="text-[var(--warning)]">
                  +{completionInfo.coinsEarned} {t.nav.coins}
                </span>
                <span className="text-[var(--success)]">
                  +{completionInfo.xpEarned} XP
                </span>
              </div>
              {completionInfo.res.is_new_record && (
                <span className="mt-2 rounded-full bg-[var(--warning)]/20 px-3 py-0.5 text-xs font-bold text-[var(--warning)]">
                  ★ {t.common.newRecord}
                </span>
              )}
              <button
                type="button"
                onClick={() => startNewGame(difficulty)}
                className="medylan-btn-primary mt-4 px-5 py-2 text-sm"
              >
                {t.common.restart}
              </button>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="medylan-card p-4">
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {tt.next}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {queue.slice(0, 3).map((qType, idx) => (
                <div
                  key={`${qType}-${idx}`}
                  className="rounded-xl bg-[var(--bg-surface)] p-1.5"
                >
                  <PiecePreview type={qType} />
                </div>
              ))}
            </div>
          </div>

          <div className="medylan-card p-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void requestHint()}
                disabled={status !== 'playing' || paused}
                className="medylan-btn-secondary flex items-center justify-center gap-1.5 border-[var(--warning)]/50 px-3 py-2 text-xs text-[var(--warning)]"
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
                disabled={status !== 'playing'}
                className="medylan-btn-secondary flex items-center justify-center gap-1.5 px-3 py-2 text-xs"
              >
                {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                <span>{paused ? t.common.unpause : t.common.pause}</span>
              </button>

              <button
                type="button"
                onClick={handleSaveSnapshot}
                disabled={status !== 'playing'}
                className="medylan-btn-secondary flex items-center justify-center gap-1.5 px-3 py-2 text-xs"
              >
                <Save className="h-4 w-4" />
                <span>{saveToast ? '✓ Saved' : t.common.saveAndExit}</span>
              </button>

              <button
                type="button"
                onClick={() => startNewGame(difficulty)}
                className="medylan-btn-secondary flex items-center justify-center gap-1.5 px-3 py-2 text-xs"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{t.common.newGame}</span>
              </button>
            </div>

            {hint && (
              <HintBanner
                message={formatStr(tt.aiHintMsg, {
                  col: hint.x + 1,
                  lines: hint.clearedLines,
                })}
              />
            )}

            {/* Touch / On-screen arcade controls */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={triggerHold}
                className="medylan-btn-secondary py-2.5 text-xs font-bold"
              >
                Hold
              </button>
              <button
                type="button"
                onClick={() => rotateActive(1)}
                className="medylan-btn-secondary flex items-center justify-center py-2.5"
                aria-label="Rotate"
              >
                <RotateCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={hardDrop}
                className="medylan-btn-primary flex items-center justify-center py-2.5 text-xs"
                aria-label="Hard Drop"
              >
                <ArrowUp className="h-4 w-4 rotate-180" />
                <span className="ml-1">Drop</span>
              </button>
              <button
                type="button"
                onClick={() => moveHorizontal(-1)}
                className="medylan-btn-secondary flex items-center justify-center py-3"
                aria-label="Move Left"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => stepDown(true)}
                className="medylan-btn-secondary flex items-center justify-center py-3"
                aria-label="Soft Drop"
              >
                <ArrowDown className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => moveHorizontal(1)}
                className="medylan-btn-secondary flex items-center justify-center py-3"
                aria-label="Move Right"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>

            <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
              {tt.controls}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
