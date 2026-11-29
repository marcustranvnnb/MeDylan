import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { GameSkeleton } from '@/design/game-ui/GameSkeleton';

export const metadata: Metadata = {
  title: 'Tetris Arcade',
  description:
    'Play SRS Tetris on MeDylan with Hold slot, Ghost guide, 4 speed tiers, and AI best-move hints.',
};

const TetrisGame = dynamic(
  () => import('@/components/games/TetrisGame').then((m) => m.TetrisGame),
  { loading: () => <GameSkeleton /> }
);

export default function TetrisPage() {
  return <TetrisGame />;
}
