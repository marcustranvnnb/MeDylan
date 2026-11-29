import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { GameSkeleton } from '@/design/game-ui/GameSkeleton';

export const metadata: Metadata = {
  title: 'Tactical Minesweeper',
  description:
    'Play Tactical Minesweeper on MeDylan across 4 grid sizes with safe first-click zones, chord reveals, and logical deduction hints.',
};

const MinesweeperGame = dynamic(
  () => import('@/components/games/MinesweeperGame').then((m) => m.MinesweeperGame),
  { loading: () => <GameSkeleton /> }
);

export default function MinesweeperPage() {
  return <MinesweeperGame />;
}
