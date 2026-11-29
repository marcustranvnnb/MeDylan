import assert from 'node:assert/strict';
import {
  calculateSudokuScore,
  cloneBoard,
  generateSudoku,
  getConflicts,
  getSudokuHint,
  isSudokuSolved,
} from '../src/lib/games/sudokuEngine';
import {
  calculateTetrisRewards,
  canPlace,
  computeBestTetrisMove,
  createBag,
  createTetrisBoard,
  lockAndClearLines,
  spawnPiece,
  TETRIS_COLS,
  TETRIS_ROWS,
  tryRotate,
} from '../src/lib/games/tetrisEngine';
import {
  applyBomb,
  applyHammer,
  applyReroll,
  applyRotatePiece,
  BLOCK_CAMPAIGN_LEVELS,
  BLOCK_GRID_SIZE,
  calculateBlockRewards,
  canPlaceBlock,
  computeBestBlockMove,
  createCampaignState,
  placeBlock,
} from '../src/lib/games/blockBlastEngine';
import {
  activateShield,
  BRICK_CAMPAIGN_LEVELS,
  calculateBrickRewards,
  computeBrickBreakerHint,
  createBrickBreakerState,
  fireLaser,
  launchBall,
  stepBrickBreaker,
  triggerSplitBall,
} from '../src/lib/games/brickBreakerEngine';
import {
  calculate2048Rewards,
  canMove2048,
  computeBest2048Move,
  continue2048Endless,
  create2048State,
  getMaxTile2048,
  slide2048,
} from '../src/lib/games/game2048Engine';
import {
  calculateMinesweeperRewards,
  chordReveal,
  createMinesweeperState,
  getMinesweeperHint,
  MINESWEEPER_CONFIG,
  revealCell,
  toggleFlag,
} from '../src/lib/games/minesweeperEngine';
import {
  calculateMemoryRewards,
  createMemoryMatchState,
  flipMemoryCard,
  getMemoryHint,
  MEMORY_CONFIG,
  resolveMismatch,
} from '../src/lib/games/memoryMatchEngine';

// 1. Sudoku Tests
for (const diff of ['easy', 'medium', 'hard', 'expert'] as const) {
  const { puzzle, solution } = generateSudoku(diff);
  assert.equal(puzzle.length, 9);
  assert.equal(solution.length, 9);
  assert.equal(getConflicts(solution).size, 0, `Solution conflicts on ${diff}`);
  assert.ok(isSudokuSolved(solution, solution), `Solution valid on ${diff}`);

  let clues = 0;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      assert.ok(solution[r][c] >= 1 && solution[r][c] <= 9);
      if (puzzle[r][c] !== 0) {
        clues += 1;
        assert.equal(puzzle[r][c], solution[r][c]);
      }
    }
  }
  assert.ok(clues >= 20 && clues <= 45, `Unexpected clue count ${clues} on ${diff}`);

  const hint = getSudokuHint(puzzle, solution);
  assert.ok(hint !== null, `Hint missing on ${diff}`);
  assert.equal(hint!.value, solution[hint!.row][hint!.col]);

  const wrongBoard = cloneBoard(puzzle);
  wrongBoard[hint!.row][hint!.col] = (hint!.value % 9) + 1;
  const fixHint = getSudokuHint(wrongBoard, solution);
  assert.equal(fixHint?.strategy, 'fixMistake');
}
const sScore = calculateSudokuScore('hard', 250, 1, 1);
assert.ok(sScore.score > 0 && sScore.coins >= 15 && sScore.xp > 0);
console.log('✓ Sudoku engine tests passed');

// 2. Tetris Tests
const bag = createBag();
assert.equal(bag.length, 7);
assert.equal(new Set(bag).size, 7);

const expertBoard = createTetrisBoard('expert');
assert.equal(expertBoard.length, TETRIS_ROWS);
assert.equal(expertBoard[0].length, TETRIS_COLS);
assert.ok(expertBoard[TETRIS_ROWS - 1].some((c) => c !== null));

const cleanBoard = createTetrisBoard('easy');
for (let c = 0; c < TETRIS_COLS - 1; c++) {
  cleanBoard[TETRIS_ROWS - 1][c] = '#22d3ee';
}
const tPiece = spawnPiece('T');
const wallPiece = { ...tPiece, x: 0, rotation: 1 };
const kicked = tryRotate(cleanBoard, wallPiece, 1);
assert.ok(kicked !== null, 'SRS wall kick should succeed');

const fillI = { type: 'I' as const, rotation: 1, x: 7, y: TETRIS_ROWS - 4 };
const cleared = lockAndClearLines(cleanBoard, fillI);
assert.ok(cleared.board.length === TETRIS_ROWS);

const hintBoard = createTetrisBoard('easy');
const bestTetris = computeBestTetrisMove(hintBoard, 'T');
assert.ok(bestTetris !== null && bestTetris.cells.length === 4);
assert.ok(canPlace(hintBoard, 'T', bestTetris!.x, bestTetris!.y, bestTetris!.rotation));
const tRewards = calculateTetrisRewards('medium', 2400, 12);
assert.ok(tRewards.coins > 0 && tRewards.xp > 0);
console.log('✓ Tetris engine tests passed');

// 3. Block Blast Tests
assert.equal(BLOCK_CAMPAIGN_LEVELS.length, 15);
for (const lvl of BLOCK_CAMPAIGN_LEVELS) {
  const st = createCampaignState(lvl.level, 'medium', {
    hammer: 2,
    rotate: 2,
    bomb: 2,
    reroll: 2,
    coinBoost: 1,
  });
  assert.equal(st.grid.length, BLOCK_GRID_SIZE);
  assert.equal(st.charges.hammer, 2);
  assert.equal(st.charges.bomb, 2);
}

const bbState = createCampaignState(1, 'easy', {
  hammer: 2,
  rotate: 2,
  bomb: 2,
  reroll: 2,
  coinBoost: 2,
});
// Fill row 0 except col 0 and place a 1x1 block to verify line clear
for (let c = 1; c < BLOCK_GRID_SIZE; c++) {
  bbState.grid[0][c] = { kind: 'filled', hp: 1, color: '#22d3ee' };
}
bbState.tray[0] = { id: 'unit', shape: [[1]], color: '#fb923c' };
const placedRes = placeBlock(bbState, 0, 0, 0);
assert.equal(placedRes.placed, true);
assert.equal(placedRes.clearedLines, 1);
assert.equal(placedRes.state.linesCleared, 1);

const hamRes = applyHammer(bbState, 3, 2);
assert.equal(hamRes.applied, true);
assert.equal(hamRes.state.gemsCollected, 1);
assert.equal(hamRes.state.charges.hammer, 1);

const bombRes = applyBomb(bbState, 4, 5);
assert.equal(bombRes.applied, true);
assert.equal(bombRes.state.gemsCollected, 1);

const rotRes = applyRotatePiece(bbState, 1);
assert.equal(rotRes.applied, true);
assert.equal(rotRes.state.charges.rotate, 1);

const rerollRes = applyReroll(bbState);
assert.equal(rerollRes.applied, true);
assert.equal(rerollRes.state.charges.reroll, 1);

const blockHint = computeBestBlockMove(bbState);
assert.ok(blockHint !== null);
assert.ok(
  canPlaceBlock(
    bbState.grid,
    bbState.tray[blockHint!.trayIndex]!.shape,
    blockHint!.row,
    blockHint!.col
  )
);
const bRewards = calculateBlockRewards({ ...placedRes.state, status: 'won' }, { coinBoost: 2 });
assert.ok(bRewards.coins > 0 && bRewards.stars >= 1);
console.log('✓ Block Puzzle Campaign engine tests passed');

// 4. Brick Breaker Tests
assert.equal(BRICK_CAMPAIGN_LEVELS.length, 15);
const baseBrickState = createBrickBreakerState('campaign', 1, 'easy', {});
const upgradedBrickState = createBrickBreakerState('campaign', 5, 'medium', {
  paddleWidth: 4,
  ballPower: 4,
  laserCannon: 3,
  multiBallCore: 3,
  shieldLives: 4,
});
assert.ok(upgradedBrickState.basePaddleW > baseBrickState.basePaddleW);
assert.equal(upgradedBrickState.ballDamage, 3);
assert.equal(upgradedBrickState.laserAmmo, 9);
assert.equal(upgradedBrickState.balls.length, 2);
assert.equal(upgradedBrickState.shieldCharges, 2);

const launched = launchBall(upgradedBrickState);
assert.ok(launched.balls.every((b) => !b.attached));

const laserRes = fireLaser(launched);
assert.equal(laserRes.fired, true);
assert.equal(laserRes.state.lasers.length, 2);

const splitRes = triggerSplitBall(laserRes.state);
assert.equal(splitRes.triggered, true);
assert.ok(splitRes.state.balls.length >= 4);

const shieldRes = activateShield(splitRes.state);
assert.equal(shieldRes.activated, true);
assert.ok(shieldRes.state.shieldUntil > shieldRes.state.elapsed);

let simState = shieldRes.state;
for (let i = 0; i < 60; i++) {
  simState = stepBrickBreaker(simState, 0.016, { moveDir: 1 }).state;
}
assert.ok(simState.elapsed > 0.5);

const brHint = computeBrickBreakerHint(upgradedBrickState);
assert.ok(brHint !== null && brHint.points.length >= 2);
const brRewards = calculateBrickRewards({ ...simState, status: 'won' });
assert.ok(brRewards.coins > 0 && brRewards.stars >= 1);
console.log('✓ Brick Breaker Campaign engine tests passed');

// 5. 2048 Fusion Tests
const s2048 = create2048State('medium');
assert.equal(s2048.targetTile, 2048);
const nonZeroInitial = s2048.grid.flat().filter((v) => v > 0).length;
assert.equal(nonZeroInitial, 2);

const mergeTestState = {
  ...s2048,
  grid: [
    [2, 2, 0, 0],
    [4, 0, 4, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
};
const slidLeft = slide2048(mergeTestState, 'left');
assert.equal(slidLeft.moved, true);
assert.equal(slidLeft.mergedCount, 2);
assert.equal(slidLeft.state.grid[0][0], 4);
assert.equal(slidLeft.state.grid[1][0], 8);
assert.ok(canMove2048(slidLeft.state.grid));
assert.ok(getMaxTile2048(slidLeft.state.grid) >= 8);

const winTestState = {
  ...s2048,
  targetTile: 2048,
  grid: [
    [1024, 1024, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
};
const wonSlide = slide2048(winTestState, 'left');
assert.equal(wonSlide.state.status, 'won');
assert.equal(wonSlide.state.hasReachedTarget, true);
const endlessCont = continue2048Endless(wonSlide.state);
assert.equal(endlessCont.status, 'playing');
assert.equal(endlessCont.continueAfterWin, true);

const hint2048 = computeBest2048Move(mergeTestState.grid);
assert.ok(hint2048 !== null);
const rew2048 = calculate2048Rewards('hard', 12000, 2048, true);
assert.ok(rew2048.coins > 0 && rew2048.xp > 0);
console.log('✓ 2048 Fusion engine tests passed');

// 6. Minesweeper Tests
for (const diff of ['easy', 'medium', 'hard', 'expert'] as const) {
  const ms = createMinesweeperState(diff);
  assert.equal(ms.rows, MINESWEEPER_CONFIG[diff].rows);
  assert.equal(ms.cols, MINESWEEPER_CONFIG[diff].cols);
  assert.equal(ms.minesTotal, MINESWEEPER_CONFIG[diff].mines);

  const first = revealCell(ms, 4, 4);
  assert.equal(first.changed, true);
  assert.equal(first.state.minesPlaced, true);
  assert.notEqual(first.state.status, 'lost');

  // Verify 3x3 safe zone around first click (4,4)
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      assert.equal(first.state.grid[4 + dr][4 + dc].isMine, false);
    }
  }
}

const msBoard = createMinesweeperState('easy');
const msAfterFirst = revealCell(msBoard, 0, 0).state;
const msHint = getMinesweeperHint(msAfterFirst);
assert.ok(msHint !== null);
const msFlagged = toggleFlag(msAfterFirst, 8, 8);
assert.equal(msFlagged.changed, true);
assert.equal(msFlagged.state.flagsUsed, 1);

// Deterministic chord reveal test on controlled 3x3 board
const customGrid = createMinesweeperState('easy');
customGrid.minesPlaced = true;
customGrid.grid[0][0].isMine = true;
customGrid.grid[0][0].flagged = true;
customGrid.flagsUsed = 1;
customGrid.grid[0][1].adjacentMines = 1;
customGrid.grid[0][1].revealed = true;
customGrid.revealedCount = 1;
const chordRes = chordReveal(customGrid, 0, 1);
assert.equal(chordRes.changed, true);
assert.equal(chordRes.state.grid[1][0].revealed, true);

const msRew = calculateMinesweeperRewards('medium', 95, 1, true);
assert.ok(msRew.score > 0 && msRew.coins >= 12 && msRew.xp > 0);
console.log('✓ Minesweeper Tactical engine tests passed');

// 7. Memory Matrix Tests
for (const diff of ['easy', 'medium', 'hard', 'expert'] as const) {
  const mm = createMemoryMatchState(diff);
  assert.equal(mm.cards.length, MEMORY_CONFIG[diff].pairs * 2);
}

const mmState = createMemoryMatchState('easy');
const mmHint = getMemoryHint(mmState);
assert.ok(mmHint !== null);
const [idxA, idxB] = mmHint!.indices;
assert.equal(mmState.cards[idxA].symbolId, mmState.cards[idxB].symbolId);

const f1 = flipMemoryCard(mmState, idxA);
assert.equal(f1.outcome, 'first');
const f2 = flipMemoryCard(f1.state, idxB);
assert.equal(f2.outcome, 'match');
assert.equal(f2.state.matchedPairs, 1);
assert.equal(f2.state.combo, 1);

// Force mismatch test
const diffIdx = f2.state.cards.findIndex(
  (c, i) => !c.matched && i !== idxA && i !== idxB
);
const mismatchPairIdx = f2.state.cards.findIndex(
  (c, i) => !c.matched && i !== diffIdx && c.symbolId !== f2.state.cards[diffIdx].symbolId
);
const m1 = flipMemoryCard(f2.state, diffIdx);
const m2 = flipMemoryCard(m1.state, mismatchPairIdx);
assert.equal(m2.outcome, 'mismatch');
assert.equal(m2.state.combo, 0);
const resolved = resolveMismatch(m2.state);
assert.equal(resolved.openIndices.length, 0);
assert.equal(resolved.cards[diffIdx].flipped, false);

const mmRew = calculateMemoryRewards('hard', 1500, 14, 48, 4, 0);
assert.ok(mmRew.finalScore > 0 && mmRew.coins >= 14 && mmRew.xp > 0);
console.log('✓ Memory Matrix 3D engine tests passed');
