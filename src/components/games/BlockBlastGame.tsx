'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bomb,
  CheckCircle2,
  Coins,
  Gem,
  Hammer,
  Lightbulb,
  Lock,
  Map as MapIcon,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Save,
  ShoppingBag,
  Snowflake,
  Star,
  Trophy,
} from 'lucide-react';
import { useApp } from '@/components/AppProviders';
import type { Difficulty, GameCompletionResponse } from '@/lib/supabase/types';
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
import { HintBanner } from '@/design/game-ui/HintBanner';
import { Modal } from '@/design/primitives/Modal';
import {
  applyBomb,
  applyHammer,
  applyReroll,
  applyRotatePiece,
  BLOCK_CAMPAIGN_LEVELS,
  BLOCK_GRID_SIZE,
  BLOCK_UPGRADES,
  calculateBlockRewards,
  canPlaceBlock,
  computeBestBlockMove,
  createCampaignState,
  createEndlessState,
  getPreviewClearedLines,
  placeBlock,
  type BlockBlastState,
  type BlockHint,
  type BlockPiece,
} from '@/lib/games/blockBlastEngine';

const FREE_HINTS = 2;
const HINT_COST = 10;

interface BlockSnapshot {
  state: BlockBlastState;
  elapsed: number;
  hintsUsed: number;
}

function createPlaceholderState(): BlockBlastState {
  return {
    mode: 'campaign',
    difficulty: 'easy',
    levelNumber: 1,
    grid: Array.from({ length: BLOCK_GRID_SIZE }, () =>
      Array.from({ length: BLOCK_GRID_SIZE }, () => ({
        kind: 'empty' as const,
        hp: 0,
        color: '',
      }))
    ),
    tray: [null, null, null],
    score: 0,
    combo: 0,
    movesUsed: 0,
    maxMoves: 24,
    linesCleared: 0,
    gemsCollected: 0,
    iceMelted: 0,
    targetScore: 220,
    targetLines: 3,
    targetGems: 2,
    targetIce: 0,
    charges: { hammer: 0, rotate: 0, bomb: 0, reroll: 0 },
    status: 'playing',
  };
}

export function BlockBlastGame() {
  const {
    locale,
    coins,
    progressMap,
    saveGameState,
    completeGame,
    buyUpgrade,
    payForHint,
  } = useApp();
  const t = getTranslations(locale);
  const tb = t.games['block-blast'];

  const prog = progressMap['block-blast'];
  const highestUnlocked = Math.min(15, prog?.highest_level ?? 1);
  const levelStars = prog?.level_stars ?? {};
  const upgrades = useMemo(() => prog?.upgrades ?? {}, [prog?.upgrades]);

  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [gameState, setGameState] = useState<BlockBlastState>(createPlaceholderState);
  const [selectedTrayIdx, setSelectedTrayIdx] = useState<number | null>(null);
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);
  const [armedSkill, setArmedSkill] = useState<'hammer' | 'bomb' | 'rotate' | null>(null);
  const [hint, setHint] = useState<BlockHint | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [showShop, setShowShop] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [shopError, setShopError] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState(false);
  const [dismissedResume, setDismissedResume] = useState(false);
  const [completionInfo, setCompletionInfo] = useState<{
    coinsEarned: number;
    xpEarned: number;
    stars: number;
    res: GameCompletionResponse;
  } | null>(null);
  const [dragState, setDragState] = useState<{
    trayIndex: number;
    piece: BlockPiece;
    x: number;
    y: number;
  } | null>(null);

  const gridRef = useRef<HTMLDivElement>(null);
  const submittedRef = useRef(false);
  const initializedRef = useRef(false);

  const resumeCandidate = useMemo(() => {
    if (dismissedResume) return null;
    const saved = prog?.saved_state as BlockSnapshot | null | undefined;
    if (saved && saved.state && Array.isArray(saved.state.grid)) {
      return saved;
    }
    return null;
  }, [dismissedResume, prog?.saved_state]);

  const startRun = useCallback(
    (mode: 'campaign' | 'endless', levelNum: number, diff: Difficulty, dismiss = true) => {
      const next =
        mode === 'campaign'
          ? createCampaignState(levelNum, diff, upgrades)
          : createEndlessState(diff, upgrades);
      setDifficulty(diff);
      setGameState(next);
      setSelectedTrayIdx(null);
      setHoverCell(null);
      setArmedSkill(null);
      setHint(null);
      setHintsUsed(0);
      setElapsed(0);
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

  useEffect(() => {
    if (gameState.status !== 'playing') return;
    const id = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(id);
  }, [gameState.status]);

  const finishRun = useCallback(
    async (finalState: BlockBlastState, finalHints: number) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      const rewards = calculateBlockRewards(finalState, upgrades);
      if (finalState.status === 'won') {
        playSound('win');
      } else {
        playSound('lose');
      }
      const res = await completeGame({
        gameId: 'block-blast',
        mode: finalState.mode,
        difficulty: finalState.difficulty,
        levelNumber: finalState.levelNumber,
        score: finalState.score,
        durationSeconds: elapsed,
        result:
          finalState.status === 'won'
            ? 'won'
            : finalState.mode === 'endless' && finalState.score > 0
            ? 'completed'
            : 'lost',
        hintsUsed: finalHints,
        coinsEarned: rewards.coins,
        xpEarned: rewards.xp,
        stars: rewards.stars,
        metadata: {
          linesCleared: finalState.linesCleared,
          gemsCollected: finalState.gemsCollected,
          iceMelted: finalState.iceMelted,
        },
      });
      setCompletionInfo({
        coinsEarned: rewards.coins,
        xpEarned: rewards.xp,
        stars: rewards.stars,
        res,
      });
    },
    [completeGame, elapsed, upgrades]
  );

  const commitState = useCallback(
    (nextState: BlockBlastState, currentHints = hintsUsed) => {
      setGameState(nextState);
      if (nextState.status !== 'playing') {
        void finishRun(nextState, currentHints);
      }
    },
    [finishRun, hintsUsed]
  );

  const handleGridCellAction = useCallback(
    (r: number, c: number) => {
      if (gameState.status !== 'playing') return;

      if (armedSkill === 'hammer') {
        const res = applyHammer(gameState, r, c);
        if (res.applied) {
          playSound('break');
          setArmedSkill(null);
          setHint(null);
          commitState(res.state);
        } else {
          playSound('error');
        }
        return;
      }

      if (armedSkill === 'bomb') {
        const res = applyBomb(gameState, r, c);
        if (res.applied) {
          playSound('combo');
          setArmedSkill(null);
          setHint(null);
          commitState(res.state);
        } else {
          playSound('error');
        }
        return;
      }

      if (selectedTrayIdx !== null) {
        const res = placeBlock(gameState, selectedTrayIdx, r, c);
        if (res.placed) {
          if (res.clearedLines >= 2) playSound('combo');
          else if (res.clearedLines === 1) playSound('clear');
          else playSound('click');
          setSelectedTrayIdx(null);
          setHoverCell(null);
          setHint(null);
          commitState(res.state);
        } else {
          playSound('error');
        }
      }
    },
    [armedSkill, commitState, gameState, selectedTrayIdx]
  );

  // Pointer Drag-and-Drop over 8x8 grid
  const getCellFromPointer = useCallback(
    (clientX: number, clientY: number, piece: BlockPiece): [number, number] | null => {
      const el = gridRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return null;
      }
      const cellW = rect.width / BLOCK_GRID_SIZE;
      const cellH = rect.height / BLOCK_GRID_SIZE;
      const shapeRows = piece.shape.length;
      const shapeCols = piece.shape[0].length;
      const exactCol = (clientX - rect.left) / cellW - shapeCols / 2 + 0.5;
      const exactRow = (clientY - rect.top) / cellH - shapeRows / 2 + 0.5;
      return [Math.round(exactRow), Math.round(exactCol)];
    },
    []
  );

  useEffect(() => {
    if (!dragState) return;
    function onMove(e: PointerEvent) {
      setDragState((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY } : null));
      if (dragState) {
        const cell = getCellFromPointer(e.clientX, e.clientY, dragState.piece);
        setHoverCell(cell);
      }
    }
    function onUp(e: PointerEvent) {
      if (dragState) {
        const cell = getCellFromPointer(e.clientX, e.clientY, dragState.piece);
        if (cell) {
          const res = placeBlock(gameState, dragState.trayIndex, cell[0], cell[1]);
          if (res.placed) {
            if (res.clearedLines >= 2) playSound('combo');
            else if (res.clearedLines === 1) playSound('clear');
            else playSound('click');
            setSelectedTrayIdx(null);
            setHint(null);
            commitState(res.state);
          }
        }
      }
      setDragState(null);
      setHoverCell(null);
    }
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [commitState, dragState, gameState, getCellFromPointer]);

  const handleTrayPieceClick = useCallback(
    (idx: number) => {
      if (gameState.status !== 'playing' || !gameState.tray[idx]) return;
      if (armedSkill === 'rotate') {
        const res = applyRotatePiece(gameState, idx);
        if (res.applied) {
          playSound('bounce');
          setArmedSkill(null);
          setHint(null);
          commitState(res.state);
        }
        return;
      }
      playSound('click');
      setArmedSkill(null);
      setSelectedTrayIdx((prev) => (prev === idx ? null : idx));
    },
    [armedSkill, commitState, gameState]
  );

  const handleReroll = useCallback(() => {
    const res = applyReroll(gameState);
    if (res.applied) {
      playSound('bounce');
      setSelectedTrayIdx(null);
      setArmedSkill(null);
      setHint(null);
      commitState(res.state);
    } else {
      playSound('error');
    }
  }, [commitState, gameState]);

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
    const best = computeBestBlockMove(gameState);
    if (best) {
      playSound('hint');
      setHint(best);
      setSelectedTrayIdx(best.trayIndex);
      setHintsUsed((h) => h + 1);
    }
  }, [coins, gameState, hintsUsed, payForHint]);

  const handleBuyUpgrade = async (
    key: 'hammer' | 'rotate' | 'bomb' | 'reroll' | 'coinBoost',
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
      const res = await buyUpgrade('block-blast', key, cost, maxLevel);
      playSound('upgrade');
      setGameState((prev) =>
        prev.movesUsed === 0 && prev.status === 'playing'
          ? {
              ...prev,
              charges: {
                hammer: Math.max(prev.charges.hammer, res.upgrades.hammer ?? 0),
                rotate: Math.max(prev.charges.rotate, res.upgrades.rotate ?? 0),
                bomb: Math.max(prev.charges.bomb, res.upgrades.bomb ?? 0),
                reroll: Math.max(prev.charges.reroll, res.upgrades.reroll ?? 0),
              },
            }
          : prev
      );
    } catch (err) {
      playSound('error');
      setShopError(err instanceof Error ? err.message : t.common.notEnoughCoins);
    }
  };

  const handleSaveSnapshot = async () => {
    if (gameState.status !== 'playing') return;
    const snap: BlockSnapshot = {
      state: gameState,
      elapsed,
      hintsUsed,
    };
    await saveGameState(
      'block-blast',
      difficulty,
      gameState.levelNumber,
      snap as unknown as Record<string, unknown>
    );
    playSound('click');
    setSaveToast(true);
    window.setTimeout(() => setSaveToast(false), 2000);
  };

  const activeTrayIdx = dragState ? dragState.trayIndex : selectedTrayIdx;
  const activePiece = activeTrayIdx !== null ? gameState.tray[activeTrayIdx] : null;

  const previewInfo = useMemo(() => {
    if (!activePiece || !hoverCell || armedSkill) {
      return {
        valid: false,
        cells: new Set<string>(),
        clearRows: new Set<number>(),
        clearCols: new Set<number>(),
      };
    }
    const [hr, hc] = hoverCell;
    const valid = canPlaceBlock(gameState.grid, activePiece.shape, hr, hc);
    const cells = new Set<string>();
    for (let r = 0; r < activePiece.shape.length; r++) {
      for (let c = 0; c < activePiece.shape[r].length; c++) {
        if (activePiece.shape[r][c]) {
          cells.add(`${hr + r},${hc + c}`);
        }
      }
    }
    const clears = valid
      ? getPreviewClearedLines(gameState.grid, activePiece.shape, hr, hc)
      : { rows: [], cols: [] };
    return {
      valid,
      cells,
      clearRows: new Set(clears.rows),
      clearCols: new Set(clears.cols),
    };
  }, [activePiece, armedSkill, gameState.grid, hoverCell]);

  const hintCellsSet = useMemo(() => {
    const s = new Set<string>();
    hint?.cells.forEach(({ r, c }) => s.add(`${r},${c}`));
    return s;
  }, [hint]);

  const levelDef =
    BLOCK_CAMPAIGN_LEVELS[
      Math.max(0, Math.min(14, gameState.levelNumber - 1))
    ];
  const freeHintsLeft = Math.max(0, FREE_HINTS - hintsUsed);

  return (
    <div className="space-y-6">
      <GameHeader
        title={tb.name}
        description={tb.shortDesc}
        backLabel={t.common.backToGallery}
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                playSound('click');
                startRun('campaign', Math.min(15, highestUnlocked), difficulty);
              }}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl ${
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
              className={`px-3 py-1.5 text-xs font-bold rounded-xl ${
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
            setGameState(resumeCandidate.state);
            setElapsed(resumeCandidate.elapsed ?? 0);
            setHintsUsed(resumeCandidate.hintsUsed ?? 0);
            setDismissedResume(true);
            submittedRef.current = false;
          }}
          onDiscard={() => {
            setDismissedResume(true);
            void saveGameState('block-blast', difficulty, 1, null);
          }}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,520px)_1fr]">
        {/* Left: 8x8 Grid + Tray */}
        <div className="space-y-4">
          <div className="medylan-card p-3 sm:p-5">
            <div className="mb-3 flex items-center justify-between text-xs sm:text-sm">
              <div>
                <span className="font-extrabold text-[var(--accent-primary)]">
                  {gameState.mode === 'campaign'
                    ? `${t.common.level} ${gameState.levelNumber}: ${
                        locale === 'vi' ? levelDef.nameVi : levelDef.nameEn
                      }`
                    : t.common.endless}
                </span>
              </div>
              <div className="flex items-center gap-3 font-mono font-bold">
                <span>
                  {t.common.score}: {gameState.score}
                </span>
                {gameState.maxMoves !== null && (
                  <span
                    className={
                      gameState.maxMoves - gameState.movesUsed <= 5
                        ? 'text-[var(--danger)]'
                        : 'text-[var(--text-secondary)]'
                    }
                  >
                    {t.common.moves}: {Math.max(0, gameState.maxMoves - gameState.movesUsed)}
                  </span>
                )}
              </div>
            </div>

            {armedSkill && (
              <div className="mb-3 flex items-center justify-between rounded-xl bg-[var(--warning)]/15 px-3 py-2 text-xs font-bold text-[var(--warning)]">
                <span>
                  {armedSkill === 'rotate'
                    ? tb.skillRotatePrompt
                    : formatStr(tb.skillActive, {
                        skill: tb.upgradeNames[armedSkill],
                      })}
                </span>
                <button
                  type="button"
                  onClick={() => setArmedSkill(null)}
                  className="underline"
                >
                  {t.common.cancel}
                </button>
              </div>
            )}

            <div
              ref={gridRef}
              onMouseLeave={() => setHoverCell(null)}
              className="mx-auto grid aspect-square w-full max-w-[440px] grid-cols-8 gap-1.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2.5 select-none touch-none"
            >
              {gameState.grid.map((row, r) =>
                row.map((cell, c) => {
                  const key = `${r},${c}`;
                  const isPreview = previewInfo.cells.has(key);
                  const isLineClear =
                    previewInfo.clearRows.has(r) || previewInfo.clearCols.has(c);
                  const isHint = hintCellsSet.has(key);

                  let bgStyle: string | undefined;
                  if (cell.kind !== 'empty') {
                    bgStyle = cell.color;
                  } else if (isPreview) {
                    bgStyle = previewInfo.valid
                      ? 'color-mix(in srgb, var(--accent-primary) 55%, transparent)'
                      : 'color-mix(in srgb, var(--danger) 45%, transparent)';
                  } else if (isHint) {
                    bgStyle = 'rgba(251, 191, 36, 0.25)';
                  }

                  return (
                    <button
                      key={key}
                      type="button"
                      onMouseEnter={() => setHoverCell([r, c])}
                      onClick={() => handleGridCellAction(r, c)}
                      className={`relative flex aspect-square items-center justify-center rounded-lg border transition-transform ${
                        cell.kind === 'empty'
                          ? 'border-[var(--border-subtle)] bg-[var(--bg-card)]'
                          : 'border-white/25 shadow-inner'
                      } ${isLineClear ? 'ring-2 ring-[var(--warning)] brightness-125' : ''} ${
                        isHint ? 'ring-2 ring-[var(--warning)] animate-pulse' : ''
                      } ${
                        armedSkill === 'hammer' || armedSkill === 'bomb'
                          ? 'hover:ring-2 hover:ring-[var(--danger)] cursor-crosshair'
                          : ''
                      }`}
                      style={bgStyle ? { backgroundColor: bgStyle } : undefined}
                    >
                      {cell.kind === 'gem' && (
                        <Gem className="h-4 w-4 text-white drop-shadow sm:h-5 sm:w-5" />
                      )}
                      {cell.kind === 'ice' && (
                        <div className="flex flex-col items-center">
                          <Snowflake className="h-4 w-4 text-white drop-shadow" />
                          {cell.hp > 1 && (
                            <span className="text-[9px] font-extrabold leading-none text-white">
                              {cell.hp}
                            </span>
                          )}
                        </div>
                      )}
                      {cell.kind === 'stone' && (
                        <div className="h-3/4 w-3/4 rounded border-2 border-slate-300/40 bg-slate-600/70" />
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* Tray */}
            <div className="mt-4">
              <p className="mb-2 text-center text-xs font-medium text-[var(--text-muted)]">
                {tb.tray}
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {gameState.tray.map((piece, idx) => {
                  const isSelected = selectedTrayIdx === idx;
                  const isHintPiece = hint?.trayIndex === idx;
                  return (
                    <div
                      key={piece ? piece.id : `empty-${idx}`}
                      onPointerDown={(e) => {
                        if (!piece || gameState.status !== 'playing' || armedSkill) return;
                        e.preventDefault();
                        setDragState({
                          trayIndex: idx,
                          piece,
                          x: e.clientX,
                          y: e.clientY,
                        });
                        setSelectedTrayIdx(idx);
                      }}
                      onClick={() => handleTrayPieceClick(idx)}
                      className={`flex h-24 cursor-pointer items-center justify-center rounded-xl border p-2 transition select-none touch-none ${
                        !piece
                          ? 'border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)]/40'
                          : isSelected
                          ? 'border-[var(--accent-primary)] bg-[var(--bg-card-elevated)] ring-2 ring-[var(--accent-primary)]/40'
                          : isHintPiece
                          ? 'border-[var(--warning)] bg-[var(--bg-card-elevated)] ring-2 ring-[var(--warning)]/60'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {piece && (
                        <div
                          className="grid gap-1"
                          style={{
                            gridTemplateColumns: `repeat(${piece.shape[0].length}, 14px)`,
                          }}
                        >
                          {piece.shape.flatMap((row, pr) =>
                            row.map((val, pc) => (
                              <span
                                key={`${pr}-${pc}`}
                                className="h-3.5 w-3.5 rounded-[3px]"
                                style={{
                                  backgroundColor: val ? piece.color : 'transparent',
                                  boxShadow: val
                                    ? 'inset 0 1px 0 rgba(255,255,255,0.35)'
                                    : undefined,
                                }}
                              />
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Goals, Active Skills, Hint & Result */}
        <div className="space-y-4">
          {gameState.mode === 'campaign' && (
            <div className="medylan-card p-5 space-y-3">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                {tb.goals}
              </h2>
              <div className="grid grid-cols-2 gap-2.5 text-xs sm:text-sm">
                <div className="medylan-card-elevated flex items-center justify-between p-3">
                  <span>{t.common.score}</span>
                  <span
                    className={`font-mono font-bold ${
                      gameState.score >= gameState.targetScore
                        ? 'text-[var(--success)]'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {gameState.score}/{gameState.targetScore}
                  </span>
                </div>
                <div className="medylan-card-elevated flex items-center justify-between p-3">
                  <span>{t.common.lines}</span>
                  <span
                    className={`font-mono font-bold ${
                      gameState.linesCleared >= gameState.targetLines
                        ? 'text-[var(--success)]'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {gameState.linesCleared}/{gameState.targetLines}
                  </span>
                </div>
                {gameState.targetGems > 0 && (
                  <div className="medylan-card-elevated flex items-center justify-between p-3">
                    <span className="flex items-center gap-1.5">
                      <Gem className="h-4 w-4 text-[var(--warning)]" /> Gems
                    </span>
                    <span
                      className={`font-mono font-bold ${
                        gameState.gemsCollected >= gameState.targetGems
                          ? 'text-[var(--success)]'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {gameState.gemsCollected}/{gameState.targetGems}
                    </span>
                  </div>
                )}
                {gameState.targetIce > 0 && (
                  <div className="medylan-card-elevated flex items-center justify-between p-3">
                    <span className="flex items-center gap-1.5">
                      <Snowflake className="h-4 w-4 text-sky-400" /> Ice
                    </span>
                    <span
                      className={`font-mono font-bold ${
                        gameState.iceMelted >= gameState.targetIce
                          ? 'text-[var(--success)]'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {gameState.iceMelted}/{gameState.targetIce}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Active Skills & Hint */}
          <div className="medylan-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                {tb.skills}
              </h2>
              <button
                type="button"
                onClick={() => setShowShop(true)}
                className="text-xs font-bold text-[var(--accent-primary)] hover:underline"
              >
                + {t.common.upgrades}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={gameState.charges.hammer <= 0 || gameState.status !== 'playing'}
                onClick={() => {
                  playSound('click');
                  setArmedSkill((s) => (s === 'hammer' ? null : 'hammer'));
                }}
                className={`flex items-center justify-between px-3 py-2.5 text-xs ${
                  armedSkill === 'hammer' ? 'medylan-btn-primary' : 'medylan-btn-secondary'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Hammer className="h-4 w-4" />
                  {tb.upgradeNames.hammer}
                </span>
                <span className="font-mono font-bold">{gameState.charges.hammer}</span>
              </button>

              <button
                type="button"
                disabled={gameState.charges.rotate <= 0 || gameState.status !== 'playing'}
                onClick={() => {
                  playSound('click');
                  setArmedSkill((s) => (s === 'rotate' ? null : 'rotate'));
                }}
                className={`flex items-center justify-between px-3 py-2.5 text-xs ${
                  armedSkill === 'rotate' ? 'medylan-btn-primary' : 'medylan-btn-secondary'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <RotateCw className="h-4 w-4" />
                  {tb.upgradeNames.rotate}
                </span>
                <span className="font-mono font-bold">{gameState.charges.rotate}</span>
              </button>

              <button
                type="button"
                disabled={gameState.charges.bomb <= 0 || gameState.status !== 'playing'}
                onClick={() => {
                  playSound('click');
                  setArmedSkill((s) => (s === 'bomb' ? null : 'bomb'));
                }}
                className={`flex items-center justify-between px-3 py-2.5 text-xs ${
                  armedSkill === 'bomb' ? 'medylan-btn-primary' : 'medylan-btn-secondary'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Bomb className="h-4 w-4" />
                  {tb.upgradeNames.bomb}
                </span>
                <span className="font-mono font-bold">{gameState.charges.bomb}</span>
              </button>

              <button
                type="button"
                disabled={gameState.charges.reroll <= 0 || gameState.status !== 'playing'}
                onClick={handleReroll}
                className="medylan-btn-secondary flex items-center justify-between px-3 py-2.5 text-xs"
              >
                <span className="flex items-center gap-1.5">
                  <RefreshCw className="h-4 w-4" />
                  {tb.upgradeNames.reroll}
                </span>
                <span className="font-mono font-bold">{gameState.charges.reroll}</span>
              </button>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => void handleRequestHint()}
                disabled={gameState.status !== 'playing'}
                className="medylan-btn-secondary flex flex-1 items-center justify-center gap-1.5 border-[var(--warning)]/50 py-2.5 text-xs text-[var(--warning)]"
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
                onClick={() => startRun(gameState.mode, gameState.levelNumber, difficulty)}
                className="medylan-btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{t.common.restart}</span>
              </button>
            </div>

            {hint && (
              <HintBanner
                message={formatStr(tb.hintMsg, {
                  piece: hint.trayIndex + 1,
                  r: hint.row + 1,
                  c: hint.col + 1,
                  lines: hint.linesWillClear,
                })}
              />
            )}
          </div>

          {gameState.status !== 'playing' && completionInfo && (
            <div className="medylan-card border-[var(--border-strong)] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  {gameState.status === 'won' ? (
                    <CheckCircle2 className="h-7 w-7 text-[var(--success)]" />
                  ) : (
                    <Trophy className="h-7 w-7 text-[var(--danger)]" />
                  )}
                  <div>
                    <h3 className="text-lg font-extrabold">
                      {gameState.status === 'won'
                        ? t.common.levelComplete
                        : t.common.gameOver}
                    </h3>
                    {gameState.status === 'lost' && (
                      <p className="text-xs text-[var(--text-muted)]">{tb.noMovesLeft}</p>
                    )}
                  </div>
                </div>

                {completionInfo.stars > 0 && (
                  <div className="flex gap-1">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`h-5 w-5 ${
                          s <= completionInfo.stars
                            ? 'fill-[var(--warning)] text-[var(--warning)]'
                            : 'text-[var(--text-muted)]'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[var(--bg-surface)] p-3 text-center">
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">{t.common.score}</div>
                  <div className="font-mono text-base font-extrabold text-[var(--accent-primary)]">
                    {gameState.score}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">{t.nav.coins}</div>
                  <div className="font-mono text-base font-extrabold text-[var(--warning)]">
                    +{completionInfo.coinsEarned}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">XP</div>
                  <div className="font-mono text-base font-extrabold text-[var(--success)]">
                    +{completionInfo.xpEarned}
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                {gameState.mode === 'campaign' &&
                  gameState.status === 'won' &&
                  gameState.levelNumber < 15 && (
                    <button
                      type="button"
                      onClick={() =>
                        startRun('campaign', gameState.levelNumber + 1, difficulty)
                      }
                      className="medylan-btn-primary flex-1 py-2.5 text-sm"
                    >
                      {t.common.nextLevel}
                    </button>
                  )}
                <button
                  type="button"
                  onClick={() =>
                    startRun(gameState.mode, gameState.levelNumber, difficulty)
                  }
                  className="medylan-btn-secondary flex-1 py-2.5 text-sm"
                >
                  {t.common.restart}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Dragging ghost */}
      {dragState && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 opacity-90"
          style={{ left: dragState.x, top: dragState.y }}
        >
          <div
            className="grid gap-1"
            style={{
              gridTemplateColumns: `repeat(${dragState.piece.shape[0].length}, 26px)`,
            }}
          >
            {dragState.piece.shape.flatMap((row, pr) =>
              row.map((val, pc) => (
                <span
                  key={`${pr}-${pc}`}
                  className="h-6.5 w-6.5 rounded-md"
                  style={{
                    backgroundColor: val ? dragState.piece.color : 'transparent',
                    boxShadow: val ? '0 4px 10px rgba(0,0,0,0.45)' : undefined,
                  }}
                />
              ))
            )}
          </div>
        </div>
      )}

      {/* Campaign Level Map Modal */}
      <Modal
        open={showMap}
        onClose={() => setShowMap(false)}
        title={tb.levelMapTitle}
        maxWidthClass="max-w-2xl"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {BLOCK_CAMPAIGN_LEVELS.map((lvl) => {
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

      {/* Upgrade Shop Modal */}
      <Modal
        open={showShop}
        onClose={() => setShowShop(false)}
        title={tb.upgradeShopTitle}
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
          {BLOCK_UPGRADES.map((u) => {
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
                      {tb.upgradeNames[u.key]}
                    </span>
                    <span className="rounded bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--accent-primary)]">
                      Lv {lv}/{u.maxLevel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {tb.upgradeDescs[u.key]}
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
