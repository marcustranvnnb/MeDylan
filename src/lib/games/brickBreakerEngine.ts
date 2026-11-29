import type { Difficulty } from '@/lib/supabase/types';

export const BB_WIDTH = 720;
export const BB_HEIGHT = 520;

export type BrickKind = 'normal' | 'armored' | 'tnt' | 'coin' | 'steel' | 'boss';

export type PowerUpType = 'multi' | 'wide' | 'fire' | 'laser' | 'slow' | 'life';

export interface Brick {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: BrickKind;
  hp: number;
  maxHp: number;
  color: string;
}

export interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  attached: boolean;
  fireUntil: number;
}

export interface FallingCapsule {
  id: number;
  x: number;
  y: number;
  vy: number;
  type: PowerUpType;
}

export interface LaserBolt {
  id: number;
  x: number;
  y: number;
  vy: number;
}

export interface BrickCampaignLevel {
  level: number;
  nameVi: string;
  nameEn: string;
  coinReward: number;
  rows: string[];
}

export interface BrickUpgradeDef {
  key: 'paddleWidth' | 'ballPower' | 'laserCannon' | 'multiBallCore' | 'shieldLives';
  costs: [number, number, number, number, number];
  maxLevel: number;
}

export interface BrickBreakerState {
  mode: 'campaign' | 'endless';
  difficulty: Difficulty;
  levelNumber: number;
  wave: number;
  paddleX: number;
  paddleW: number;
  paddleH: number;
  basePaddleW: number;
  wideUntil: number;
  slowUntil: number;
  shieldUntil: number;
  elapsed: number;
  score: number;
  lives: number;
  maxLives: number;
  combo: number;
  bricksDestroyed: number;
  bonusCoinsCollected: number;
  laserAmmo: number;
  splitCharges: number;
  shieldCharges: number;
  ballDamage: number;
  baseSpeed: number;
  balls: Ball[];
  bricks: Brick[];
  capsules: FallingCapsule[];
  lasers: LaserBolt[];
  status: 'playing' | 'won' | 'lost';
  nextEntityId: number;
}

export interface BrickBreakerHint {
  points: { x: number; y: number }[];
  targetBrickId: number;
}

export const BRICK_UPGRADES: BrickUpgradeDef[] = [
  { key: 'paddleWidth', costs: [60, 120, 190, 280, 400], maxLevel: 5 },
  { key: 'ballPower', costs: [80, 150, 230, 330, 460], maxLevel: 5 },
  { key: 'laserCannon', costs: [90, 170, 260, 370, 500], maxLevel: 5 },
  { key: 'multiBallCore', costs: [85, 160, 250, 360, 480], maxLevel: 5 },
  { key: 'shieldLives', costs: [70, 140, 220, 320, 450], maxLevel: 5 },
];

// Legend: . empty | N normal | C coin | A armored(2) | H heavy armored(3) | T tnt | S steel | B boss(6)
export const BRICK_CAMPAIGN_LEVELS: BrickCampaignLevel[] = [
  {
    level: 1,
    nameVi: 'Tường Cầu Vồng',
    nameEn: 'Rainbow Wall',
    coinReward: 35,
    rows: [
      'NNNNNNNNNN',
      'NNCNNNNCNN',
      'NNNNNNNNNN',
      '..NNNNNN..',
    ],
  },
  {
    level: 2,
    nameVi: 'Tháp Đôi Kho Báu',
    nameEn: 'Twin Coin Towers',
    coinReward: 40,
    rows: [
      'NNN....NNN',
      'NCN.NN.NCN',
      'NNN.AA.NNN',
      'NNN.CC.NNN',
      'NNN....NNN',
    ],
  },
  {
    level: 3,
    nameVi: 'Kho Thuốc Nổ TNT',
    nameEn: 'TNT Powder Vault',
    coinReward: 45,
    rows: [
      '.NNNNNNNN.',
      '.NATNNTAN.',
      '.NNNNNNNN.',
      '..NNCNNN..',
    ],
  },
  {
    level: 4,
    nameVi: 'Cổng Giáp Kiên Cố',
    nameEn: 'Armored Gate',
    coinReward: 55,
    rows: [
      'NNNANNNANN',
      'NNCNNNNNCN',
      'AAANTTNAAA',
      '..NN..NN..',
    ],
  },
  {
    level: 5,
    nameVi: 'Lõi Boss Hộ Vệ',
    nameEn: 'Guardian Core I',
    coinReward: 70,
    rows: [
      'NN.AAAA.NN',
      'NC.TBBN.CN',
      'NN.AAAA.NN',
      '..NNNNNN..',
    ],
  },
  {
    level: 6,
    nameVi: 'Bàn Cờ Phản Xạ',
    nameEn: 'Ricochet Checker',
    coinReward: 75,
    rows: [
      'N.A.C.A.N.',
      '.N.T.T.N.C',
      'A.N.A.N.A.',
      '.C.N.N.C..',
      'S..N..N..S',
    ],
  },
  {
    level: 7,
    nameVi: 'Kim Cương Thép',
    nameEn: 'Steel Diamond',
    coinReward: 85,
    rows: [
      '....CC....',
      '...ANNA...',
      '..ANTBNA..',
      '.SSNNNNSS.',
      '..NNNNNN..',
    ],
  },
  {
    level: 8,
    nameVi: 'Chuỗi Nổ Dây Chuyền',
    nameEn: 'Chain Reaction',
    coinReward: 95,
    rows: [
      'ATNNCCNTTA',
      'NNNNTTNNNN',
      'AA.NNNN.AA',
      'NC.NNNN.CN',
    ],
  },
  {
    level: 9,
    nameVi: 'Cầu Thang Bầu Trời',
    nameEn: 'Sky Staircase',
    coinReward: 105,
    rows: [
      'HH........',
      'NNHH......',
      'CCNNHH....',
      'TTCCNNHH..',
      'NNNNCCNNAA',
    ],
  },
  {
    level: 10,
    nameVi: 'Thành Trì Hai Boss',
    nameEn: 'Twin Core Citadel',
    coinReward: 120,
    rows: [
      'AABNNNNCAA',
      'ATNNTTNNTA',
      'SS.AAAA.SS',
      'NN.CNN..NN',
      '..NNNNNN..',
    ],
  },
  {
    level: 11,
    nameVi: 'Ma Trận Laser',
    nameEn: 'Laser Matrix',
    coinReward: 130,
    rows: [
      'H.C.HH.C.H',
      'N.T.AA.T.N',
      'S.N.CC.N.S',
      'N.A.NN.A.N',
      'NNNNNNNNNN',
    ],
  },
  {
    level: 12,
    nameVi: 'Vành Đai Thiên Thạch',
    nameEn: 'Meteor Ring',
    coinReward: 145,
    rows: [
      '.HHHHHHHH.',
      'HA.CCCC.AH',
      'HT.TBBN.TH',
      'HA.NNNN.AH',
      '.SSNNNNSS.',
    ],
  },
  {
    level: 13,
    nameVi: 'Pháo Đài Thép Nung',
    nameEn: 'Ironclad Bastion',
    coinReward: 160,
    rows: [
      'HNHNHNHNHN',
      'C.T.CC.T.C',
      'AA.HBBA.AA',
      'SS.NNNN.SS',
      'NNNNNNNNNN',
    ],
  },
  {
    level: 14,
    nameVi: 'Tam Giác Hủy Diệt',
    nameEn: 'Apex Triangle',
    coinReward: 180,
    rows: [
      'HHHHHHHHHH',
      '.AATCCTAA.',
      '..NHBBHN..',
      '...NCCN...',
      'S...TT...S',
    ],
  },
  {
    level: 15,
    nameVi: 'Tổng Hành Dinh MeDylan',
    nameEn: 'MeDylan Sovereign Core',
    coinReward: 220,
    rows: [
      'HH.BBBB.HH',
      'CT.HHHH.TC',
      'AA.TTTT.AA',
      'SS.CCCC.SS',
      'NNNNNNNNNN',
    ],
  },
];

const ROW_COLORS = ['#f43f5e', '#fb923c', '#facc15', '#34d399', '#38bdf8', '#a855f7'];

function parseLevelBricks(
  rows: string[],
  difficulty: Difficulty,
  startId: number
): { bricks: Brick[]; nextId: number } {
  const cols = rows[0]?.length ?? 10;
  const marginX = 36;
  const topY = 58;
  const gap = 6;
  const brickW = (BB_WIDTH - marginX * 2 - gap * (cols - 1)) / cols;
  const brickH = 24;
  const extraHp = difficulty === 'hard' || difficulty === 'expert' ? 1 : 0;

  let nextId = startId;
  const bricks: Brick[] = [];

  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      const ch = rows[r][c];
      if (!ch || ch === '.') continue;
      const x = marginX + c * (brickW + gap);
      const y = topY + r * (brickH + gap);

      let kind: BrickKind = 'normal';
      let hp = 1;
      let color = ROW_COLORS[r % ROW_COLORS.length];

      if (ch === 'A') {
        kind = 'armored';
        hp = 2 + extraHp;
        color = '#94a3b8';
      } else if (ch === 'H') {
        kind = 'armored';
        hp = 3 + extraHp;
        color = '#cbd5e1';
      } else if (ch === 'T') {
        kind = 'tnt';
        hp = 1;
        color = '#ef4444';
      } else if (ch === 'C') {
        kind = 'coin';
        hp = 1;
        color = '#fbbf24';
      } else if (ch === 'S') {
        kind = 'steel';
        hp = 999;
        color = '#475569';
      } else if (ch === 'B') {
        kind = 'boss';
        hp = 6 + extraHp * 2;
        color = '#c084fc';
      }

      bricks.push({
        id: nextId++,
        x,
        y,
        w: brickW,
        h: brickH,
        kind,
        hp,
        maxHp: hp,
        color,
      });
    }
  }

  return { bricks, nextId };
}

function generateEndlessWave(
  wave: number,
  difficulty: Difficulty,
  startId: number
): { bricks: Brick[]; nextId: number } {
  const rows: string[] = [];
  const rowCount = Math.min(6, 4 + Math.floor(wave / 2));
  for (let r = 0; r < rowCount; r++) {
    let line = '';
    for (let c = 0; c < 10; c++) {
      const roll = Math.random();
      if (roll < 0.14) line += '.';
      else if (roll < 0.24) line += 'C';
      else if (roll < 0.33) line += 'T';
      else if (roll < 0.52) line += 'A';
      else if (wave >= 3 && roll < 0.6) line += 'H';
      else line += 'N';
    }
    rows.push(line);
  }
  return parseLevelBricks(rows, difficulty, startId);
}

export function createBrickBreakerState(
  mode: 'campaign' | 'endless',
  levelNumber: number,
  difficulty: Difficulty,
  upgrades: Record<string, number>
): BrickBreakerState {
  const paddleLv = upgrades.paddleWidth ?? 0;
  const powerLv = upgrades.ballPower ?? 0;
  const laserLv = upgrades.laserCannon ?? 0;
  const multiLv = upgrades.multiBallCore ?? 0;
  const shieldLv = upgrades.shieldLives ?? 0;

  const basePaddleW = Math.round(108 * (1 + paddleLv * 0.1));
  const ballDamage = 1 + (powerLv >= 2 ? 1 : 0) + (powerLv >= 4 ? 1 : 0);
  const maxLives = 3 + (shieldLv >= 1 ? 1 : 0) + (shieldLv >= 3 ? 1 : 0) + (shieldLv >= 5 ? 1 : 0);
  const shieldCharges = shieldLv >= 4 ? 2 : shieldLv >= 2 ? 1 : 0;
  const laserAmmo = laserLv * 3;
  const splitCharges = multiLv;

  const speedByDiff: Record<Difficulty, number> = {
    easy: 330,
    medium: 390,
    hard: 455,
    expert: 515,
  };
  const baseSpeed = Math.max(300, speedByDiff[difficulty] - powerLv * 6);

  const def =
    BRICK_CAMPAIGN_LEVELS[
      Math.max(0, Math.min(BRICK_CAMPAIGN_LEVELS.length - 1, levelNumber - 1))
    ];
  const parsed =
    mode === 'campaign'
      ? parseLevelBricks(def.rows, difficulty, 1)
      : generateEndlessWave(1, difficulty, 1);

  const paddleX = (BB_WIDTH - basePaddleW) / 2;
  const balls: Ball[] = [
    {
      id: parsed.nextId,
      x: paddleX + basePaddleW / 2,
      y: BB_HEIGHT - 44,
      vx: baseSpeed * 0.42,
      vy: -baseSpeed * 0.9,
      radius: 8,
      attached: true,
      fireUntil: 0,
    },
  ];
  let nextEntityId = parsed.nextId + 1;

  if (multiLv >= 3) {
    balls.push({
      id: nextEntityId++,
      x: paddleX + basePaddleW / 2 + 16,
      y: BB_HEIGHT - 44,
      vx: -baseSpeed * 0.42,
      vy: -baseSpeed * 0.9,
      radius: 8,
      attached: true,
      fireUntil: 0,
    });
  }

  return {
    mode,
    difficulty,
    levelNumber: def.level,
    wave: 1,
    paddleX,
    paddleW: basePaddleW,
    paddleH: 14,
    basePaddleW,
    wideUntil: 0,
    slowUntil: 0,
    shieldUntil: 0,
    elapsed: 0,
    score: 0,
    lives: maxLives,
    maxLives,
    combo: 0,
    bricksDestroyed: 0,
    bonusCoinsCollected: 0,
    laserAmmo,
    splitCharges,
    shieldCharges,
    ballDamage,
    baseSpeed,
    balls,
    bricks: parsed.bricks,
    capsules: [],
    lasers: [],
    status: 'playing',
    nextEntityId,
  };
}

export function launchBall(state: BrickBreakerState): BrickBreakerState {
  const hasAttached = state.balls.some((b) => b.attached);
  if (!hasAttached) return state;

  return {
    ...state,
    balls: state.balls.map((b, idx) =>
      b.attached
        ? {
            ...b,
            attached: false,
            vx: state.baseSpeed * (idx % 2 === 0 ? 0.36 : -0.36),
            vy: -state.baseSpeed * 0.93,
          }
        : b
    ),
  };
}

export function fireLaser(state: BrickBreakerState): {
  state: BrickBreakerState;
  fired: boolean;
} {
  if (state.status !== 'playing' || state.laserAmmo <= 0) {
    return { state, fired: false };
  }
  const leftX = state.paddleX + 10;
  const rightX = state.paddleX + state.paddleW - 10;
  const y = BB_HEIGHT - 40;
  let nid = state.nextEntityId;
  return {
    state: {
      ...state,
      laserAmmo: state.laserAmmo - 1,
      lasers: [
        ...state.lasers,
        { id: nid++, x: leftX, y, vy: -640 },
        { id: nid++, x: rightX, y, vy: -640 },
      ],
      nextEntityId: nid,
    },
    fired: true,
  };
}

export function triggerSplitBall(state: BrickBreakerState): {
  state: BrickBreakerState;
  triggered: boolean;
} {
  if (state.status !== 'playing' || state.splitCharges <= 0 || state.balls.length === 0) {
    return { state, triggered: false };
  }
  const source = state.balls[0];
  let nid = state.nextEntityId;
  const speed = Math.hypot(source.vx, source.vy) || state.baseSpeed;
  const extraBalls: Ball[] = [
    {
      id: nid++,
      x: source.x,
      y: source.y,
      vx: -Math.abs(source.vx) - speed * 0.25,
      vy: -Math.abs(source.vy || speed * 0.8),
      radius: source.radius,
      attached: false,
      fireUntil: source.fireUntil,
    },
    {
      id: nid++,
      x: source.x,
      y: source.y,
      vx: Math.abs(source.vx) + speed * 0.25,
      vy: -Math.abs(source.vy || speed * 0.8),
      radius: source.radius,
      attached: false,
      fireUntil: source.fireUntil,
    },
  ];
  return {
    state: {
      ...state,
      splitCharges: state.splitCharges - 1,
      balls: [...state.balls, ...extraBalls].slice(0, 8),
      nextEntityId: nid,
    },
    triggered: true,
  };
}

export function activateShield(state: BrickBreakerState): {
  state: BrickBreakerState;
  activated: boolean;
} {
  if (state.status !== 'playing' || state.shieldCharges <= 0) {
    return { state, activated: false };
  }
  return {
    state: {
      ...state,
      shieldCharges: state.shieldCharges - 1,
      shieldUntil: state.elapsed + 10,
    },
    activated: true,
  };
}

function maybeSpawnCapsule(
  brick: Brick,
  nextId: number
): FallingCapsule | null {
  const dropChance = brick.kind === 'coin' ? 0.85 : brick.kind === 'boss' ? 1 : 0.22;
  if (Math.random() > dropChance) return null;

  const pool: PowerUpType[] = ['multi', 'wide', 'fire', 'laser', 'slow', 'life'];
  const type =
    brick.kind === 'coin'
      ? pool[Math.floor(Math.random() * 4)]
      : pool[Math.floor(Math.random() * pool.length)];

  return {
    id: nextId,
    x: brick.x + brick.w / 2,
    y: brick.y + brick.h / 2,
    vy: 145,
    type,
  };
}

function damageBrickAndChain(
  bricks: Brick[],
  targetId: number,
  damage: number,
  capsules: FallingCapsule[],
  nextIdRef: { id: number }
): {
  bricks: Brick[];
  scoreGain: number;
  destroyedCount: number;
  coinsBonus: number;
} {
  const map = new Map<number, Brick>();
  bricks.forEach((b) => map.set(b.id, { ...b }));

  const queue: { id: number; dmg: number }[] = [{ id: targetId, dmg: damage }];
  const explodedTnt = new Set<number>();
  let scoreGain = 0;
  let destroyedCount = 0;
  let coinsBonus = 0;

  while (queue.length > 0) {
    const item = queue.shift()!;
    const brick = map.get(item.id);
    if (!brick) continue;
    if (brick.kind === 'steel' && item.dmg < 50) continue;

    brick.hp -= item.dmg;
    if (brick.hp <= 0) {
      map.delete(brick.id);
      destroyedCount += 1;
      scoreGain +=
        brick.kind === 'boss'
          ? 180
          : brick.kind === 'armored'
          ? 70
          : brick.kind === 'tnt'
          ? 65
          : 40;
      if (brick.kind === 'coin') {
        coinsBonus += 5;
      }

      const cap = maybeSpawnCapsule(brick, nextIdRef.id);
      if (cap) {
        nextIdRef.id += 1;
        capsules.push(cap);
      }

      if (brick.kind === 'tnt' && !explodedTnt.has(brick.id)) {
        explodedTnt.add(brick.id);
        const cx = brick.x + brick.w / 2;
        const cy = brick.y + brick.h / 2;
        for (const other of map.values()) {
          const ox = other.x + other.w / 2;
          const oy = other.y + other.h / 2;
          if (Math.hypot(ox - cx, oy - cy) <= 95) {
            queue.push({ id: other.id, dmg: 10 });
          }
        }
      }
    }
  }

  return {
    bricks: Array.from(map.values()),
    scoreGain,
    destroyedCount,
    coinsBonus,
  };
}

export interface StepInput {
  targetPaddleX?: number;
  moveDir?: -1 | 0 | 1;
}

export interface StepEvents {
  bounced: boolean;
  brickBroken: boolean;
  lostLife: boolean;
}

export function stepBrickBreaker(
  prev: BrickBreakerState,
  dtRaw: number,
  input: StepInput = {}
): { state: BrickBreakerState; events: StepEvents } {
  if (prev.status !== 'playing') {
    return {
      state: prev,
      events: { bounced: false, brickBroken: false, lostLife: false },
    };
  }

  const dt = Math.min(0.035, Math.max(0.001, dtRaw));
  const elapsed = prev.elapsed + dt;
  const paddleW =
    prev.wideUntil > elapsed ? Math.round(prev.basePaddleW * 1.38) : prev.basePaddleW;

  let paddleX = prev.paddleX;
  if (typeof input.targetPaddleX === 'number') {
    paddleX = input.targetPaddleX - paddleW / 2;
  } else if (input.moveDir) {
    paddleX += input.moveDir * 520 * dt;
  }
  paddleX = Math.max(8, Math.min(BB_WIDTH - paddleW - 8, paddleX));

  let bricks = prev.bricks.map((b) => ({ ...b }));
  const capsules = prev.capsules.map((c) => ({ ...c }));
  let lasers = prev.lasers.map((l) => ({ ...l }));
  const nextIdRef = { id: prev.nextEntityId };

  let score = prev.score;
  let combo = prev.combo;
  let bricksDestroyed = prev.bricksDestroyed;
  let bonusCoinsCollected = prev.bonusCoinsCollected;
  let lives = prev.lives;
  let wideUntil = prev.wideUntil;
  let slowUntil = prev.slowUntil;
  let laserAmmo = prev.laserAmmo;
  const events: StepEvents = { bounced: false, brickBroken: false, lostLife: false };

  // 1. Update lasers
  const activeLasers: LaserBolt[] = [];
  for (const laser of lasers) {
    laser.y += laser.vy * dt;
    if (laser.y < 10) continue;
    const hit = bricks.find(
      (b) =>
        laser.x >= b.x &&
        laser.x <= b.x + b.w &&
        laser.y >= b.y &&
        laser.y <= b.y + b.h
    );
    if (hit) {
      const dmgRes = damageBrickAndChain(bricks, hit.id, 1, capsules, nextIdRef);
      bricks = dmgRes.bricks;
      score += dmgRes.scoreGain;
      bricksDestroyed += dmgRes.destroyedCount;
      bonusCoinsCollected += dmgRes.coinsBonus;
      if (dmgRes.destroyedCount > 0) events.brickBroken = true;
    } else {
      activeLasers.push(laser);
    }
  }
  lasers = activeLasers;

  // 2. Sub-step balls
  const speedScale = slowUntil > elapsed ? 0.72 : 1;
  const paddleTop = BB_HEIGHT - 30;
  const survivingBalls: Ball[] = [];

  for (const rawBall of prev.balls) {
    const ball = { ...rawBall };
    if (ball.attached) {
      ball.x = paddleX + paddleW / 2;
      ball.y = paddleTop - ball.radius - 1;
      survivingBalls.push(ball);
      continue;
    }

    const stepDist = Math.hypot(ball.vx * dt * speedScale, ball.vy * dt * speedScale);
    const subSteps = Math.max(1, Math.ceil(stepDist / 6));
    const subDt = (dt * speedScale) / subSteps;
    let lost = false;

    for (let s = 0; s < subSteps; s++) {
      ball.x += ball.vx * subDt;
      ball.y += ball.vy * subDt;

      // Wall collisions
      if (ball.x - ball.radius < 0) {
        ball.x = ball.radius;
        ball.vx = Math.abs(ball.vx);
        events.bounced = true;
      } else if (ball.x + ball.radius > BB_WIDTH) {
        ball.x = BB_WIDTH - ball.radius;
        ball.vx = -Math.abs(ball.vx);
        events.bounced = true;
      }
      if (ball.y - ball.radius < 0) {
        ball.y = ball.radius;
        ball.vy = Math.abs(ball.vy);
        events.bounced = true;
      }

      // Shield collision
      if (prev.shieldUntil > elapsed && ball.y + ball.radius >= BB_HEIGHT - 8 && ball.vy > 0) {
        ball.y = BB_HEIGHT - 8 - ball.radius;
        ball.vy = -Math.abs(ball.vy);
        events.bounced = true;
      }

      // Paddle collision
      if (
        ball.vy > 0 &&
        ball.y + ball.radius >= paddleTop &&
        ball.y - ball.radius <= paddleTop + prev.paddleH &&
        ball.x + ball.radius >= paddleX &&
        ball.x - ball.radius <= paddleX + paddleW
      ) {
        const hitRatio = (ball.x - (paddleX + paddleW / 2)) / (paddleW / 2);
        const clamped = Math.max(-0.92, Math.min(0.92, hitRatio));
        const speed = Math.max(prev.baseSpeed * 0.9, Math.hypot(ball.vx, ball.vy));
        const angle = clamped * (Math.PI * 0.36);
        ball.vx = speed * Math.sin(angle);
        ball.vy = -Math.abs(speed * Math.cos(angle));
        ball.y = paddleTop - ball.radius - 1;
        combo = 0;
        events.bounced = true;
      }

      // Brick collisions
      for (let bi = 0; bi < bricks.length; bi++) {
        const b = bricks[bi];
        const closestX = Math.max(b.x, Math.min(ball.x, b.x + b.w));
        const closestY = Math.max(b.y, Math.min(ball.y, b.y + b.h));
        const dx = ball.x - closestX;
        const dy = ball.y - closestY;

        if (dx * dx + dy * dy <= ball.radius * ball.radius) {
          const isFire = ball.fireUntil > elapsed && b.kind !== 'steel';
          if (!isFire) {
            const overlapLeft = ball.x + ball.radius - b.x;
            const overlapRight = b.x + b.w - (ball.x - ball.radius);
            const overlapTop = ball.y + ball.radius - b.y;
            const overlapBottom = b.y + b.h - (ball.y - ball.radius);
            const minX = Math.min(overlapLeft, overlapRight);
            const minY = Math.min(overlapTop, overlapBottom);
            if (minX < minY) {
              ball.vx = -ball.vx;
            } else {
              ball.vy = -ball.vy;
            }
          }

          const dmg = isFire ? 9 : prev.ballDamage;
          const dmgRes = damageBrickAndChain(bricks, b.id, dmg, capsules, nextIdRef);
          bricks = dmgRes.bricks;
          if (dmgRes.destroyedCount > 0) {
            combo += 1;
            score += dmgRes.scoreGain + combo * 8;
            bricksDestroyed += dmgRes.destroyedCount;
            bonusCoinsCollected += dmgRes.coinsBonus;
            events.brickBroken = true;
          } else {
            score += 10;
            events.bounced = true;
          }
          break;
        }
      }

      if (ball.y - ball.radius > BB_HEIGHT + 12) {
        lost = true;
        break;
      }
    }

    if (!lost) {
      survivingBalls.push(ball);
    }
  }

  // 3. Update capsules
  const activeCapsules: FallingCapsule[] = [];
  for (const cap of capsules) {
    cap.y += cap.vy * dt;
    if (
      cap.y + 10 >= paddleTop &&
      cap.y - 10 <= paddleTop + prev.paddleH &&
      cap.x + 14 >= paddleX &&
      cap.x - 14 <= paddleX + paddleW
    ) {
      if (cap.type === 'wide') {
        wideUntil = elapsed + 12;
      } else if (cap.type === 'slow') {
        slowUntil = elapsed + 10;
      } else if (cap.type === 'life') {
        lives = Math.min(prev.maxLives + 1, lives + 1);
      } else if (cap.type === 'laser') {
        laserAmmo += 6;
      } else if (cap.type === 'fire') {
        survivingBalls.forEach((b) => {
          b.fireUntil = elapsed + 8;
        });
      } else if (cap.type === 'multi' && survivingBalls.length > 0) {
        const refBall = survivingBalls[0];
        const spd = Math.hypot(refBall.vx, refBall.vy) || prev.baseSpeed;
        survivingBalls.push({
          id: nextIdRef.id++,
          x: refBall.x,
          y: refBall.y,
          vx: -refBall.vx,
          vy: -Math.abs(refBall.vy || spd * 0.8),
          radius: refBall.radius,
          attached: false,
          fireUntil: refBall.fireUntil,
        });
      }
      score += 35;
      continue;
    }
    if (cap.y < BB_HEIGHT + 24) {
      activeCapsules.push(cap);
    }
  }

  // 4. Check life loss / level completion
  let status: 'playing' | 'won' | 'lost' = prev.status;
  let wave = prev.wave;
  let finalBalls = survivingBalls;

  if (finalBalls.length === 0) {
    lives -= 1;
    events.lostLife = true;
    if (lives <= 0) {
      status = 'lost';
    } else {
      finalBalls = [
        {
          id: nextIdRef.id++,
          x: paddleX + paddleW / 2,
          y: paddleTop - 9,
          vx: prev.baseSpeed * 0.36,
          vy: -prev.baseSpeed * 0.93,
          radius: 8,
          attached: true,
          fireUntil: 0,
        },
      ];
    }
  }

  const remainingBreakable = bricks.filter((b) => b.kind !== 'steel');
  if (status === 'playing' && remainingBreakable.length === 0) {
    if (prev.mode === 'campaign') {
      status = 'won';
      score += lives * 150;
    } else {
      wave += 1;
      const nextWave = generateEndlessWave(wave, prev.difficulty, nextIdRef.id);
      bricks = nextWave.bricks;
      nextIdRef.id = nextWave.nextId;
      score += 300;
      finalBalls = [
        {
          id: nextIdRef.id++,
          x: paddleX + paddleW / 2,
          y: paddleTop - 9,
          vx: prev.baseSpeed * 0.36,
          vy: -prev.baseSpeed * 0.93,
          radius: 8,
          attached: true,
          fireUntil: 0,
        },
      ];
    }
  }

  return {
    state: {
      ...prev,
      elapsed,
      paddleX,
      paddleW,
      wideUntil,
      slowUntil,
      laserAmmo,
      score,
      combo,
      lives,
      wave,
      bricksDestroyed,
      bonusCoinsCollected,
      balls: finalBalls,
      bricks,
      capsules: activeCapsules,
      lasers,
      status,
      nextEntityId: nextIdRef.id,
    },
    events,
  };
}

function segmentIntersectsBrick(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  b: Brick
): boolean {
  const steps = 18;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t;
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      return true;
    }
  }
  return false;
}

export function computeBrickBreakerHint(
  state: BrickBreakerState
): BrickBreakerHint | null {
  const candidates = state.bricks.filter((b) => b.kind !== 'steel');
  if (candidates.length === 0) return null;

  const ranked = [...candidates].sort((a, b) => {
    const priority = (kind: BrickKind) =>
      kind === 'tnt' ? 4 : kind === 'boss' ? 3 : kind === 'coin' ? 2 : 1;
    const pa = priority(a.kind);
    const pb = priority(b.kind);
    if (pa !== pb) return pb - pa;
    return b.y - a.y;
  });

  const originX = state.paddleX + state.paddleW / 2;
  const originY = BB_HEIGHT - 38;
  const steelBricks = state.bricks.filter((b) => b.kind === 'steel');

  for (const target of ranked.slice(0, 6)) {
    const tx = target.x + target.w / 2;
    const ty = target.y + target.h / 2;
    const blocked = steelBricks.some((s) =>
      segmentIntersectsBrick(originX, originY, tx, ty, s)
    );
    if (!blocked) {
      return {
        points: [
          { x: originX, y: originY },
          { x: tx, y: ty },
        ],
        targetBrickId: target.id,
      };
    }

    // Try 1-bounce off left or right wall
    for (const wallX of [8, BB_WIDTH - 8]) {
      const mirroredTx = wallX === 8 ? -tx + 16 : 2 * (BB_WIDTH - 8) - tx;
      const t = (wallX - originX) / (mirroredTx - originX || 1);
      const bounceY = originY + (ty - originY) * t;
      if (bounceY > 40 && bounceY < BB_HEIGHT - 60) {
        const blocked1 = steelBricks.some((s) =>
          segmentIntersectsBrick(originX, originY, wallX, bounceY, s)
        );
        const blocked2 = steelBricks.some((s) =>
          segmentIntersectsBrick(wallX, bounceY, tx, ty, s)
        );
        if (!blocked1 && !blocked2) {
          return {
            points: [
              { x: originX, y: originY },
              { x: wallX, y: bounceY },
              { x: tx, y: ty },
            ],
            targetBrickId: target.id,
          };
        }
      }
    }
  }

  const fallback = ranked[0];
  return {
    points: [
      { x: originX, y: originY },
      { x: fallback.x + fallback.w / 2, y: fallback.y + fallback.h / 2 },
    ],
    targetBrickId: fallback.id,
  };
}

export function calculateBrickRewards(state: BrickBreakerState): {
  coins: number;
  xp: number;
  stars: number;
} {
  let coins = Math.round(state.score / 45) + state.bonusCoinsCollected;
  let stars = 0;

  if (state.mode === 'campaign') {
    const def =
      BRICK_CAMPAIGN_LEVELS[
        Math.max(0, Math.min(BRICK_CAMPAIGN_LEVELS.length - 1, state.levelNumber - 1))
      ];
    if (state.status === 'won') {
      coins = def.coinReward + state.bonusCoinsCollected + state.lives * 5;
      stars = state.lives >= state.maxLives ? 3 : state.lives >= 2 ? 2 : 1;
    } else {
      coins = Math.max(8, Math.round(state.score / 65) + state.bonusCoinsCollected);
    }
  }

  const xp = Math.max(20, Math.round(state.score / 12) + (state.status === 'won' ? 60 : 0));
  return { coins: Math.max(8, Math.min(500, coins)), xp, stars };
}
