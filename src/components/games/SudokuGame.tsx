'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Eraser,
  Lightbulb,
  Pencil,
  RotateCcw,
  Save,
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
import { GameHeader } from '@/design/game-ui/GameHeader';
import { DifficultyBar } from '@/design/game-ui/DifficultyBar';
import { ResumeBanner } from '@/design/game-ui/ResumeBanner';
import { HintBanner } from '@/design/game-ui/HintBanner';
import { CompletionCard } from '@/design/game-ui/CompletionCard';
import {
  calculateSudokuScore,
  cloneBoard,
  generateSudoku,
  getConflicts,
  getSudokuHint,
  isSudokuSolved,
  type SudokuHint,
} from '@/lib/games/sudokuEngine';

interface SudokuSnapshot {
  difficulty: Difficulty;
  puzzle: number[][];
  solution: number[][];
  board: number[][];
  notes: number[][][];
  elapsed: number;
  mistakes: number;
  hintsUsed: number;
}

const MAX_MISTAKES = 5;
const FREE_HINTS = 2;
const HINT_COIN_COST = 15;

function createEmptyNotes(): number[][][] {
  return Array.from({ length: 9 }, () =>
    Array.from({ length: 9 }, () => [])
  );
}

export function SudokuGame() {
  const { locale, coins, progressMap, saveGameState, completeGame, payForHint } =
    useApp();
  const t = getTranslations(locale);
  const ts = t.games.sudoku;

  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [puzzle, setPuzzle] = useState<number[][]>(() => Array.from({ length: 9 }, () => Array(9).fill(0)));
  const [solution, setSolution] = useState<number[][]>(() => Array.from({ length: 9 }, () => Array(9).fill(0)));
  const [board, setBoard] = useState<number[][]>(() => Array.from({ length: 9 }, () => Array(9).fill(0)));
  const [notes, setNotes] = useState<number[][][]>(createEmptyNotes);
  const [history, setHistory] = useState<{ board: number[][]; notes: number[][][] }[]>([]);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [notesMode, setNotesMode] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [activeHint, setActiveHint] = useState<SudokuHint | null>(null);
  const [hintNotice, setHintNotice] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'playing' | 'won' | 'lost'>('loading');
  const [completionInfo, setCompletionInfo] = useState<{
    score: number;
    coinsEarned: number;
    xpEarned: number;
    res: GameCompletionResponse;
  } | null>(null);
  const [dismissedResume, setDismissedResume] = useState(false);
  const [saveToast, setSaveToast] = useState(false);

  const submittedRef = useRef(false);

  const resumeCandidate = useMemo(() => {
    if (dismissedResume) return null;
    const saved = progressMap.sudoku?.saved_state as SudokuSnapshot | null | undefined;
    if (
      saved &&
      Array.isArray(saved.board) &&
      saved.board.length === 9 &&
      Array.isArray(saved.solution) &&
      saved.solution.length === 9
    ) {
      return saved;
    }
    return null;
  }, [dismissedResume, progressMap.sudoku?.saved_state]);

  const startNewGame = useCallback((diff: Difficulty, dismiss = true) => {
    const generated = generateSudoku(diff);
    setDifficulty(diff);
    setPuzzle(generated.puzzle);
    setSolution(generated.solution);
    setBoard(cloneBoard(generated.puzzle));
    setNotes(createEmptyNotes());
    setHistory([]);
    setSelected([0, 0]);
    setElapsed(0);
    setMistakes(0);
    setHintsUsed(0);
    setActiveHint(null);
    setHintNotice(null);
    setCompletionInfo(null);
    if (dismiss) setDismissedResume(true);
    setStatus('playing');
    submittedRef.current = false;
  }, []);

  // Initialize board on mount
  useEffect(() => {
    if (status !== 'loading') return;
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      startNewGame(progressMap.sudoku?.saved_difficulty ?? 'easy', false);
    });
    return () => {
      active = false;
    };
  }, [progressMap.sudoku?.saved_difficulty, startNewGame, status]);

  const handleResumeSaved = useCallback(() => {
    if (!resumeCandidate) return;
    playSound('click');
    setDifficulty(resumeCandidate.difficulty);
    setPuzzle(resumeCandidate.puzzle);
    setSolution(resumeCandidate.solution);
    setBoard(resumeCandidate.board);
    setNotes(resumeCandidate.notes ?? createEmptyNotes());
    setHistory([]);
    setElapsed(resumeCandidate.elapsed ?? 0);
    setMistakes(resumeCandidate.mistakes ?? 0);
    setHintsUsed(resumeCandidate.hintsUsed ?? 0);
    setActiveHint(null);
    setHintNotice(null);
    setCompletionInfo(null);
    setDismissedResume(true);
    setStatus('playing');
    submittedRef.current = false;
  }, [resumeCandidate]);

  // Timer
  useEffect(() => {
    if (status !== 'playing') return;
    const id = window.setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  const conflicts = useMemo(() => getConflicts(board), [board]);

  const remainingDigits = useMemo(() => {
    const counts = Array(10).fill(0);
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const val = board[r][c];
        if (val >= 1 && val <= 9 && val === solution[r][c]) {
          counts[val] += 1;
        }
      }
    }
    return counts.map((cnt) => Math.max(0, 9 - cnt));
  }, [board, solution]);

  const finishGame = useCallback(
    async (outcome: 'won' | 'lost', finalMistakes: number, finalHints: number) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setStatus(outcome);
      if (outcome === 'won') {
        playSound('win');
        const rewards = calculateSudokuScore(
          difficulty,
          elapsed,
          finalMistakes,
          finalHints
        );
        const res = await completeGame({
          gameId: 'sudoku',
          mode: 'classic',
          difficulty,
          levelNumber: 1,
          score: rewards.score,
          durationSeconds: elapsed,
          result: 'won',
          hintsUsed: finalHints,
          coinsEarned: rewards.coins,
          xpEarned: rewards.xp,
          metadata: { mistakes: finalMistakes },
        });
        setCompletionInfo({
          score: rewards.score,
          coinsEarned: rewards.coins,
          xpEarned: rewards.xp,
          res,
        });
      } else {
        playSound('lose');
        const res = await completeGame({
          gameId: 'sudoku',
          mode: 'classic',
          difficulty,
          levelNumber: 1,
          score: 0,
          durationSeconds: elapsed,
          result: 'lost',
          hintsUsed: finalHints,
          coinsEarned: 5,
          xpEarned: 10,
          metadata: { mistakes: finalMistakes },
        });
        setCompletionInfo({
          score: 0,
          coinsEarned: 5,
          xpEarned: 10,
          res,
        });
      }
    },
    [completeGame, difficulty, elapsed]
  );

  const placeNumber = useCallback(
    (num: number) => {
      if (status !== 'playing' || !selected) return;
      const [r, c] = selected;
      if (puzzle[r][c] !== 0) return;

      setHistory((prev) => [
        ...prev.slice(-24),
        {
          board: cloneBoard(board),
          notes: notes.map((row) => row.map((cell) => [...cell])),
        },
      ]);

      if (notesMode && num !== 0) {
        playSound('click');
        setNotes((prev) =>
          prev.map((row, ri) =>
            row.map((cell, ci) => {
              if (ri !== r || ci !== c) return cell;
              return cell.includes(num)
                ? cell.filter((x) => x !== num)
                : [...cell, num].sort((a, b) => a - b);
            })
          )
        );
        return;
      }

      const nextBoard = cloneBoard(board);
      nextBoard[r][c] = num;
      const nextNotes = notes.map((row, ri) =>
        row.map((cell, ci) => (ri === r && ci === c ? [] : [...cell]))
      );

      // Clear matching pencil notes in peers when placing valid digit
      let nextMistakes = mistakes;
      if (num !== 0) {
        if (num !== solution[r][c]) {
          nextMistakes += 1;
          setMistakes(nextMistakes);
          playSound('error');
        } else {
          playSound('clear');
          const br = Math.floor(r / 3) * 3;
          const bc = Math.floor(c / 3) * 3;
          for (let i = 0; i < 9; i++) {
            nextNotes[r][i] = nextNotes[r][i].filter((x) => x !== num);
            nextNotes[i][c] = nextNotes[i][c].filter((x) => x !== num);
          }
          for (let rr = br; rr < br + 3; rr++) {
            for (let cc = bc; cc < bc + 3; cc++) {
              nextNotes[rr][cc] = nextNotes[rr][cc].filter((x) => x !== num);
            }
          }
        }
      } else {
        playSound('click');
      }

      setBoard(nextBoard);
      setNotes(nextNotes);
      setActiveHint(null);
      setHintNotice(null);

      if (nextMistakes >= MAX_MISTAKES) {
        void finishGame('lost', nextMistakes, hintsUsed);
      } else if (isSudokuSolved(nextBoard, solution)) {
        void finishGame('won', nextMistakes, hintsUsed);
      }
    },
    [
      board,
      finishGame,
      hintsUsed,
      mistakes,
      notes,
      notesMode,
      puzzle,
      selected,
      solution,
      status,
    ]
  );

  const handleUndo = useCallback(() => {
    if (status !== 'playing' || history.length === 0) return;
    playSound('click');
    const last = history[history.length - 1];
    setBoard(last.board);
    setNotes(last.notes);
    setHistory((prev) => prev.slice(0, -1));
  }, [history, status]);

  const handleRequestHint = useCallback(async () => {
    if (status !== 'playing') return;
    const hint = getSudokuHint(board, solution);
    if (!hint) {
      setHintNotice(ts.noHintsNeeded);
      return;
    }

    const isFree = hintsUsed < FREE_HINTS;
    if (!isFree) {
      if (coins < HINT_COIN_COST) {
        playSound('error');
        setHintNotice(t.common.notEnoughCoins);
        return;
      }
      try {
        await payForHint(HINT_COIN_COST);
      } catch {
        setHintNotice(t.common.notEnoughCoins);
        return;
      }
    }

    playSound('hint');
    setHintsUsed((prev) => prev + 1);
    setActiveHint(hint);
    setSelected([hint.row, hint.col]);

    const params = { r: hint.row + 1, c: hint.col + 1, v: hint.value };
    if (hint.strategy === 'fixMistake') {
      setHintNotice(formatStr(ts.hintMistake, params));
    } else if (hint.strategy === 'nakedSingle') {
      setHintNotice(formatStr(ts.hintNakedSingle, params));
    } else if (hint.strategy === 'hiddenSingle') {
      setHintNotice(formatStr(ts.hintHiddenSingle, params));
    } else {
      setHintNotice(formatStr(ts.hintReveal, params));
    }
  }, [board, coins, hintsUsed, payForHint, solution, status, t.common.notEnoughCoins, ts]);

  const applyActiveHint = useCallback(() => {
    if (!activeHint || status !== 'playing') return;
    setSelected([activeHint.row, activeHint.col]);
    const nextBoard = cloneBoard(board);
    nextBoard[activeHint.row][activeHint.col] = activeHint.value;
    setBoard(nextBoard);
    setActiveHint(null);
    setHintNotice(null);
    playSound('clear');

    if (isSudokuSolved(nextBoard, solution)) {
      void finishGame('won', mistakes, hintsUsed);
    }
  }, [activeHint, board, finishGame, hintsUsed, mistakes, solution, status]);

  const handleSaveSnapshot = useCallback(async () => {
    if (status !== 'playing') return;
    const snapshot: SudokuSnapshot = {
      difficulty,
      puzzle,
      solution,
      board,
      notes,
      elapsed,
      mistakes,
      hintsUsed,
    };
    await saveGameState(
      'sudoku',
      difficulty,
      1,
      snapshot as unknown as Record<string, unknown>
    );
    playSound('click');
    setSaveToast(true);
    window.setTimeout(() => setSaveToast(false), 2200);
  }, [
    board,
    difficulty,
    elapsed,
    hintsUsed,
    mistakes,
    notes,
    puzzle,
    saveGameState,
    solution,
    status,
  ]);

  // Auto-save every 8 moves while playing
  useEffect(() => {
    if (status !== 'playing' || history.length === 0 || history.length % 5 !== 0) return;
    const snapshot: SudokuSnapshot = {
      difficulty,
      puzzle,
      solution,
      board,
      notes,
      elapsed,
      mistakes,
      hintsUsed,
    };
    void saveGameState(
      'sudoku',
      difficulty,
      1,
      snapshot as unknown as Record<string, unknown>
    );
  }, [
    board,
    difficulty,
    elapsed,
    hintsUsed,
    history.length,
    mistakes,
    notes,
    puzzle,
    saveGameState,
    solution,
    status,
  ]);

  // Keyboard support
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (status !== 'playing') return;
      if (e.key >= '1' && e.key <= '9') {
        placeNumber(Number(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        placeNumber(0);
      } else if (e.key.toLowerCase() === 'n') {
        setNotesMode((v) => !v);
      } else if (e.key.toLowerCase() === 'h') {
        void handleRequestHint();
      } else if (e.key.toLowerCase() === 'z') {
        handleUndo();
      } else if (selected && e.key.startsWith('Arrow')) {
        e.preventDefault();
        const [r, c] = selected;
        if (e.key === 'ArrowUp') setSelected([(r + 8) % 9, c]);
        if (e.key === 'ArrowDown') setSelected([(r + 1) % 9, c]);
        if (e.key === 'ArrowLeft') setSelected([r, (c + 8) % 9]);
        if (e.key === 'ArrowRight') setSelected([r, (c + 1) % 9]);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRequestHint, handleUndo, placeNumber, selected, status]);

  const hintPeersSet = useMemo(() => {
    const s = new Set<string>();
    if (activeHint) {
      activeHint.highlightPeers.forEach(([r, c]) => s.add(`${r},${c}`));
    }
    return s;
  }, [activeHint]);

  const selectedValue = selected ? board[selected[0]][selected[1]] : 0;
  const freeHintsLeft = Math.max(0, FREE_HINTS - hintsUsed);

  return (
    <div className="space-y-6">
      <GameHeader
        title={ts.name}
        description={ts.shortDesc}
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
          details={`${getDifficultyLabel(resumeCandidate.difficulty, locale)} • ${formatDuration(resumeCandidate.elapsed ?? 0)}`}
          resumeLabel={t.common.resume}
          discardLabel={t.common.discardSave}
          onResume={handleResumeSaved}
          onDiscard={() => {
            setDismissedResume(true);
            void saveGameState('sudoku', difficulty, 1, null);
          }}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,540px)_1fr]">
        <div className="medylan-card p-3 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="flex items-center gap-3">
              <span className="rounded-lg bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-bold text-[var(--accent-primary)]">
                {t.common.time}: {formatDuration(elapsed)}
              </span>
              <span
                className={`rounded-lg bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-bold ${
                  mistakes >= MAX_MISTAKES - 1
                    ? 'text-[var(--danger)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {ts.mistakes}: {mistakes}/{MAX_MISTAKES}
              </span>
            </div>
            <button
              type="button"
              onClick={handleSaveSnapshot}
              className="medylan-btn-secondary inline-flex items-center gap-1.5 px-3 py-1 text-xs"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saveToast ? '✓' : t.common.saveAndExit}</span>
            </button>
          </div>

          <div
            className="mx-auto grid aspect-square w-full max-w-[490px] grid-cols-9 overflow-hidden rounded-xl border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] select-none"
            role="grid"
            aria-label="Sudoku 9x9 Grid"
          >
            {board.map((row, r) =>
              row.map((val, c) => {
                const isGiven = puzzle[r][c] !== 0;
                const isSelected = selected?.[0] === r && selected?.[1] === c;
                const isPeer =
                  selected &&
                  (selected[0] === r ||
                    selected[1] === c ||
                    (Math.floor(selected[0] / 3) === Math.floor(r / 3) &&
                      Math.floor(selected[1] / 3) === Math.floor(c / 3)));
                const isSameVal = selectedValue !== 0 && val === selectedValue;
                const hasConflict =
                  conflicts.has(`${r},${c}`) ||
                  (!isGiven && val !== 0 && val !== solution[r][c]);
                const isHintTarget =
                  activeHint?.row === r && activeHint?.col === c;
                const isHintPeer = hintPeersSet.has(`${r},${c}`);

                const cellNotes = notes[r][c];
                const thickRight = c === 2 || c === 5;
                const thickBottom = r === 2 || r === 5;

                let bgClass = 'bg-[var(--bg-card)]';
                if (isSelected) {
                  bgClass =
                    'bg-[color-mix(in_srgb,var(--accent-primary)_26%,var(--bg-card))]';
                } else if (isHintTarget) {
                  bgClass =
                    'bg-[color-mix(in_srgb,var(--warning)_28%,var(--bg-card))]';
                } else if (hasConflict) {
                  bgClass =
                    'bg-[color-mix(in_srgb,var(--danger)_22%,var(--bg-card))]';
                } else if (isSameVal) {
                  bgClass =
                    'bg-[color-mix(in_srgb,var(--accent-secondary)_20%,var(--bg-card))]';
                } else if (isHintPeer) {
                  bgClass =
                    'bg-[color-mix(in_srgb,var(--warning)_10%,var(--bg-card))]';
                } else if (isPeer) {
                  bgClass = 'bg-[var(--bg-card-elevated)]';
                }

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => setSelected([r, c])}
                    className={`relative flex aspect-square items-center justify-center border-[var(--border-subtle)] border-r border-b font-mono text-lg font-bold transition sm:text-xl ${bgClass} ${
                      thickRight ? 'border-r-2 border-r-[var(--border-strong)]' : ''
                    } ${
                      thickBottom ? 'border-b-2 border-b-[var(--border-strong)]' : ''
                    } ${
                      isHintTarget ? 'ring-2 ring-inset ring-[var(--warning)]' : ''
                    } ${
                      hasConflict
                        ? 'text-[var(--danger)]'
                        : isGiven
                        ? 'text-[var(--text-primary)]'
                        : 'text-[var(--accent-primary)]'
                    }`}
                  >
                    {val !== 0 ? (
                      <span>{val}</span>
                    ) : cellNotes.length > 0 ? (
                      <div className="grid h-full w-full grid-cols-3 grid-rows-3 p-0.5 text-[9px] leading-none text-[var(--text-muted)] sm:text-[10px]">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                          <span
                            key={n}
                            className="flex items-center justify-center"
                          >
                            {cellNotes.includes(n) ? n : ''}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="medylan-card p-5 space-y-4">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length === 0 || status !== 'playing'}
                className="medylan-btn-secondary flex flex-col items-center justify-center gap-1 py-2.5 text-xs"
              >
                <Undo2 className="h-4 w-4" />
                <span>{ts.undo}</span>
              </button>

              <button
                type="button"
                onClick={() => placeNumber(0)}
                disabled={status !== 'playing'}
                className="medylan-btn-secondary flex flex-col items-center justify-center gap-1 py-2.5 text-xs"
              >
                <Eraser className="h-4 w-4" />
                <span>{ts.erase}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  setNotesMode((v) => !v);
                }}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-2.5 text-xs font-bold transition ${
                  notesMode ? 'medylan-btn-primary' : 'medylan-btn-secondary'
                }`}
              >
                <Pencil className="h-4 w-4" />
                <span>{ts.notes}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleRequestHint()}
                disabled={status !== 'playing'}
                className="medylan-btn-secondary flex flex-col items-center justify-center gap-1 border-[var(--warning)]/50 py-2.5 text-xs text-[var(--warning)]"
              >
                <Lightbulb className="h-4 w-4" />
                <span>
                  {t.common.hint}{' '}
                  <em className="not-italic opacity-80">
                    (
                    {freeHintsLeft > 0
                      ? `${freeHintsLeft} ${t.common.free}`
                      : formatStr(t.common.costCoins, { n: HINT_COIN_COST })}
                    )
                  </em>
                </span>
              </button>
            </div>

            {hintNotice && (
              <HintBanner
                message={hintNotice}
                applyLabel={activeHint ? t.common.applyHint : undefined}
                onApply={activeHint ? applyActiveHint : undefined}
              />
            )}

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                1 – 9 ({ts.remaining})
              </p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-9 lg:grid-cols-3">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
                  const left = remainingDigits[num];
                  return (
                    <button
                      key={num}
                      type="button"
                      disabled={status !== 'playing' || (left === 0 && !notesMode)}
                      onClick={() => placeNumber(num)}
                      className="medylan-btn-secondary flex items-center justify-between px-3 py-2.5 font-mono text-base font-bold"
                    >
                      <span>{num}</span>
                      <span className="text-[11px] font-medium text-[var(--text-muted)]">
                        {left}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
              <div className="text-xs text-[var(--text-muted)]">
                {t.common.bestScore}:{' '}
                <span className="font-mono font-bold text-[var(--text-primary)]">
                  {progressMap.sudoku?.best_score ?? 0}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  playSound('click');
                  startNewGame(difficulty);
                }}
                className="medylan-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t.common.newGame}</span>
              </button>
            </div>
          </div>

          {(status === 'won' || status === 'lost') && completionInfo && (
            <CompletionCard
              isVictory={status === 'won'}
              title={status === 'won' ? t.common.victory : t.common.gameOver}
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
